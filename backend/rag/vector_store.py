# rag/vector_store.py
import chromadb
from config import VECTOR_DB_DIR

class VectorStore:
    """
    Manages vector storage and indexing using ChromaDB.
    """
    def __init__(self):
        # Initialize persistent database client
        self.client = chromadb.PersistentClient(path=str(VECTOR_DB_DIR))
        self.collection = self.client.get_or_create_collection(name="documents")

    def add_documents(
        self, 
        ids: list[str], 
        documents: list[str], 
        embeddings: list[list[float]], 
        metadatas: list[dict]
    ):
        # Ingest documents, vectors, and metadata into collection
        self.collection.add(
            ids=ids,
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas
        )
