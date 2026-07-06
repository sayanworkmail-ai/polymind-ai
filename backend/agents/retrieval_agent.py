import logging
import re

from rag.vector_store import VectorStore
from rag.embeddings import EmbeddingsGenerator

logger = logging.getLogger(__name__)

_STOP_WORDS = frozenset({
    "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "up", "about", "into", "over", "after",
    "is", "are", "was", "were", "be", "been", "being", "have", "has",
    "had", "do", "does", "did", "will", "would", "can", "could", "shall",
    "should", "may", "might", "i", "you", "he", "she", "it", "we", "they",
    "this", "that", "these", "those", "not", "no", "nor", "so", "very",
    "just", "also", "its", "it's", "what", "which", "who", "whom",
})


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-zA-Z0-9]+", text.lower())
    return {w for w in words if len(w) > 2 and w not in _STOP_WORDS}


def _keyword_overlap(query_tokens: set[str], chunk_text: str) -> float:
    chunk_tokens = _tokenize(chunk_text)
    if not query_tokens:
        return 0.0
    matches = query_tokens & chunk_tokens
    return len(matches) / len(query_tokens)


class RetrievalAgent:
    """
    Agent responsible for querying the vector store and fetching relevant context.
    """
    def __init__(self):
        self.vector_store = VectorStore()
        self.embedder = EmbeddingsGenerator()

    async def retrieve_context(self, query: str, document_id: str) -> list:
        """Retrieve relevant chunks for a query within a specific document.

        Hybrid ranking: 75 % semantic similarity + 25 % keyword overlap.
        Steps:
        1. Generate embedding for the query.
        2. Query ChromaDB for the top 15 nearest chunks filtered by document_id.
        3. Convert distances to similarity scores (cosine similarity).
        4. Compute keyword overlap for each chunk.
        5. Final score = 0.75 * similarity + 0.25 * keyword_overlap.
        6. Sort by final score and return top 5.
        """
        query_embeddings = self.embedder.generate_embeddings(
            texts=[query],
            document_id=document_id,
            filename="query_placeholder",
            on_batch_success=None,
        )
        if not query_embeddings:
            return []
        query_embedding = query_embeddings[0]

        total_in_collection = self.vector_store.collection.count()
        logger.info(f"Total documents in ChromaDB collection: {total_in_collection}")

        if total_in_collection == 0:
            logger.warning("ChromaDB collection is empty — document was not stored properly")
            return []

        n_results = min(15, total_in_collection)
        logger.info(f"Querying ChromaDB with n_results={n_results}, where document_id={document_id}")

        results = self.vector_store.collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where={"document_id": document_id},
            include=["documents", "metadatas", "distances"],
        )
        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]
        distances = results.get("distances", [[]])[0]

        logger.info(f"Raw Chroma result - doc count: {len(docs)}")

        query_tokens = _tokenize(query)
        logger.info(f"Query tokens: {query_tokens}")

        chunks = []
        for doc, meta, dist in zip(docs, metas, distances):
            similarity = 1.0 - dist
            overlap = _keyword_overlap(query_tokens, doc)
            final_score = 0.75 * similarity + 0.25 * overlap
            logger.debug(
                f"Chunk sim={similarity:.4f} overlap={overlap:.4f} final={final_score:.4f}"
            )
            chunks.append({
                "chunk_text": doc,
                "page_number": meta.get("page_number"),
                "chunk_number": meta.get("chunk_number"),
                "similarity_score": final_score,
            })

        chunks.sort(key=lambda x: x["similarity_score"], reverse=True)
        return chunks[:5]

