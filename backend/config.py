import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "gemini-embedding-2")
EMBEDDING_BATCH_SIZE = int(os.getenv("EMBEDDING_BATCH_SIZE", "100"))

# Model used for reasoning (Gemini)
LLM_MODEL = os.getenv("LLM_MODEL", "gemini-2.5-flash")

# Similarity threshold for retrieval filtering
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.65"))

# Base directory setup
BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
VECTOR_DB_DIR = BASE_DIR / "vector_store_data"



# Validate configuration
if not GEMINI_API_KEY:
    # In production, we'd raise ValueError. For now, keep a fallback or print warning.
    print("Warning: GEMINI_API_KEY is not set in the environment or .env file.")
