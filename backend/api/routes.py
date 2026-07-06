import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from config import UPLOAD_DIR, EMBEDDING_BATCH_SIZE
from rag.parser import DocumentParser
from rag.chunker import DocumentChunker
from rag.embeddings import EmbeddingsGenerator
from rag.vector_store import VectorStore
from agents.retrieval_agent import RetrievalAgent
from agents.reasoning_agent import ReasoningAgent

router = APIRouter()
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}

logger = logging.getLogger(__name__)


class ChatRequest(BaseModel):
    document_id: str
    message: str


@router.get("/health")
def health_check():
    return {"status": "healthy", "gemini_configured": True}


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Only PDF, DOCX, and TXT are allowed.",
        )

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    file_path = UPLOAD_DIR / file.filename
    content = await file.read()
    file_path.write_bytes(content)

    document_id = str(uuid.uuid4())

    logs = []
    pages = []
    chunks = []
    page_count = 0
    chunk_count = 0
    estimated_batches = 0
    batch_results = []

    try:
        # 1. Parse File
        parser = DocumentParser()
        pages = parser.parse(str(file_path))
        page_count = len(pages)
        logs.append(f"Parsed {page_count} page(s) from {file.filename}")

        # 2. Chunk Pages
        chunker = DocumentChunker()
        chunks = chunker.chunk_pages(pages)
        chunk_count = len(chunks)
        logs.append(f"Generated {chunk_count} chunk(s) from {page_count} page(s)")

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="Document contains no indexable text.",
            )

        # 3. Estimate embedding workload
        estimated_batches = (chunk_count + EMBEDDING_BATCH_SIZE - 1) // EMBEDDING_BATCH_SIZE
        logs.append(
            f"Estimated embedding workload: {chunk_count} chunk(s) in "
            f"{estimated_batches} batch(es) (batch size: {EMBEDDING_BATCH_SIZE})"
        )

        if chunk_count > 300:
            logs.append(
                f"Large document detected ({chunk_count} chunks). "
                f"Processing in batches of {EMBEDDING_BATCH_SIZE}."
            )

        # 4. Initialize Vector Store
        vector_store = VectorStore()

        def store_batch(batch_embeddings, start_idx, batch_num):
            batch_chunks = chunks[start_idx : start_idx + len(batch_embeddings)]
            ids = [
                f"{document_id}_chunk_{chunk['chunk_number']}"
                for chunk in batch_chunks
            ]
            texts = [chunk["text"] for chunk in batch_chunks]
            metadatas = [
                {
                    "document_id": document_id,
                    "filename": file.filename,
                    "document_type": "unknown",
                    "language": "unknown",
                    "page_number": chunk["page_number"],
                    "chunk_number": chunk["chunk_number"],
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }
                for chunk in batch_chunks
            ]
            vector_store.add_documents(ids, texts, batch_embeddings, metadatas)
            batch_results.append(
                {
                    "batch": batch_num,
                    "chunks": len(batch_chunks),
                    "status": "stored",
                }
            )
            log_msg = (
                f"Batch {batch_num}/{estimated_batches}: "
                f"embedded and stored {len(batch_chunks)} chunk(s)"
            )
            logs.append(log_msg)
            logger.info(log_msg)

        embedder = EmbeddingsGenerator()
        chunk_texts = [chunk["text"] for chunk in chunks]

        embedder.generate_embeddings(
            texts=chunk_texts,
            document_id=document_id,
            filename=file.filename,
            on_batch_success=store_batch,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upload pipeline failed: {e}")

        stored = [r for r in batch_results if r["status"] == "stored"]
        if stored:
            stored_chunks = sum(r["chunks"] for r in stored)
            return {
                "status": "partial",
                "document_id": document_id,
                "filename": file.filename,
                "file_type": ext.lstrip("."),
                "pages": page_count,
                "chunks_created": chunk_count,
                "chunks_stored": stored_chunks,
                "stored": True,
                "progress": {
                    "batches_total": estimated_batches,
                    "batches_succeeded": len(stored),
                    "batches_failed": estimated_batches - len(stored),
                    "chunks_stored": stored_chunks,
                    "chunks_total": chunk_count,
                },
                "logs": logs,
                "detail": (
                    f"Partially completed: {stored_chunks}/{chunk_count} chunks "
                    f"indexed before error: {str(e)}"
                ),
            }

        raise HTTPException(
            status_code=500,
            detail=f"Pipeline processing failed: {str(e)}",
        )

    # Success path
    stored_batches = [r for r in batch_results if r["status"] == "stored"]
    stored_chunks = sum(r["chunks"] for r in stored_batches)

    response = {
        "status": "success",
        "document_id": document_id,
        "filename": file.filename,
        "file_type": ext.lstrip("."),
        "pages": page_count,
        "chunks_created": chunk_count,
        "chunks_stored": stored_chunks,
        "stored": stored_chunks > 0,
        "progress": {
            "batches_total": estimated_batches,
            "batches_succeeded": len(stored_batches),
            "batches_failed": estimated_batches - len(stored_batches),
            "chunks_stored": stored_chunks,
            "chunks_total": chunk_count,
        },
        "logs": logs,
    }

    if stored_chunks < chunk_count:
        response["status"] = "partial"
        response["detail"] = (
            f"{stored_chunks}/{chunk_count} chunks indexed. "
            f"Some batches failed."
        )

    return response


@router.post("/chat")
async def chat(payload: ChatRequest):
    logger.info(f"/chat called with document_id={payload.document_id}")
    try:
        retrieval_agent = RetrievalAgent()
        chunks = await retrieval_agent.retrieve_context(
            query=payload.message, document_id=payload.document_id
        )
        logger.info(f"Number of chunks retrieved: {len(chunks)}")
        reasoning_agent = ReasoningAgent()
        response = await reasoning_agent.reason(query=payload.message, context=chunks)
        logger.info("ReasoningAgent produced response")
        return response
    except Exception as e:
        logger.error(f"Error in /chat processing: {e}")
        raise HTTPException(
            status_code=500, detail=f"Chat processing failed: {str(e)}"
        )
