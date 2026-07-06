from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import router as api_router
from config import UPLOAD_DIR

app = FastAPI(title="Multilingual Document Intelligence Platform")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create the uploads folder automatically if it does not exist
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Include router
app.include_router(api_router, prefix="/api")
