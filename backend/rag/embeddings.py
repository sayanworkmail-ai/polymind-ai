import time
import random
import math
import logging
from google.genai import types
from google.genai import errors as genai_errors
from services.gemini import client
from config import EMBEDDING_MODEL, EMBEDDING_BATCH_SIZE

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def _is_quota_error(e: Exception) -> bool:
    """Return True if the error is a Gemini quota or rate-limit error."""
    if isinstance(e, genai_errors.ClientError):
        return e.code in (429, 403)
    return False


class EmbeddingsGenerator:
    """
    Generates vector embeddings using the official Google GenAI
    Embedding API with retry, batching, and quota-error resilience.
    """

    def _retry_with_backoff(self, func, *args, max_retries=5, **kwargs):
        """
        Exponential-backoff retry.

        - Quota / rate-limit errors (429, 403) → longer backoff with jitter,
          up to *max_retries* attempts.
        - All other errors → re-raised immediately (no retry).
        """
        base_delay = 1.0

        for attempt in range(1, max_retries + 1):
            try:
                return func(*args, **kwargs)
            except Exception as e:
                if not _is_quota_error(e):
                    raise

                delay = (2 ** (attempt - 1)) * base_delay + random.uniform(0, 0.5)
                logger.warning(
                    f"Quota / rate-limit error (attempt {attempt}/{max_retries}): "
                    f"{e}. Retrying in {delay:.1f}s..."
                )

                if attempt == max_retries:
                    logger.error(
                        f"All {max_retries} retries exhausted for quota error."
                    )
                    raise

                time.sleep(delay)

    def generate_embeddings(
        self,
        texts: list[str],
        document_id: str = "unknown",
        filename: str = "unknown",
        on_batch_success=None,
    ) -> list[list[float]]:
        if not texts:
            return []

        total_chunks = len(texts)
        batch_size = EMBEDDING_BATCH_SIZE
        estimated_batches = math.ceil(total_chunks / batch_size)

        logger.info(
            f"Starting embedding generation | Filename: {filename} | "
            f"Document ID: {document_id} | Total Chunks: {total_chunks} | "
            f"Estimated Batches: {estimated_batches} | "
            f"Batch Size: {batch_size}"
        )

        all_embeddings = []
        batch_results = []

        for i in range(0, total_chunks, batch_size):
            batch_num = (i // batch_size) + 1
            batch_texts = texts[i : i + batch_size]
            current_batch_size = len(batch_texts)

            logger.info(
                f"Processing batch {batch_num}/{estimated_batches} | "
                f"Chunks in batch: {current_batch_size}"
            )

            contents = [
                types.Content(parts=[types.Part.from_text(text=text)])
                for text in batch_texts
            ]

            try:
                response = self._retry_with_backoff(
                    client.models.embed_content,
                    model=EMBEDDING_MODEL,
                    contents=contents,
                )

                batch_embeddings = [emb.values for emb in response.embeddings]

                if on_batch_success:
                    on_batch_success(batch_embeddings, i, batch_num)
                else:
                    all_embeddings.extend(batch_embeddings)

                batch_results.append(
                    {"batch": batch_num, "status": "success", "chunks": current_batch_size}
                )
                logger.info(
                    f"Batch {batch_num}/{estimated_batches} completed successfully"
                )

            except Exception as e:
                logger.error(
                    f"Batch {batch_num}/{estimated_batches} failed after retries: {e}. "
                    f"Skipping batch — previously indexed chunks preserved in vector store."
                )
                batch_results.append(
                    {"batch": batch_num, "status": "failed", "chunks": current_batch_size}
                )

        failed_batches = [r for r in batch_results if r["status"] == "failed"]
        successful_batches = [r for r in batch_results if r["status"] == "success"]

        logger.info(
            f"Embedding generation complete | "
            f"Successful: {len(successful_batches)} batches | "
            f"Failed: {len(failed_batches)} batches"
        )

        if failed_batches and not successful_batches:
            raise RuntimeError(
                f"All {len(failed_batches)} embedding batches failed for "
                f"document {document_id}. No chunks were indexed."
            )

        return all_embeddings
