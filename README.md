# 🌍 PolyMind AI

> Multilingual AI-powered Document Intelligence Platform built with Google Gemini, RAG, and Agentic AI.

PolyMind AI allows users to upload documents in any language and ask questions in their own language. The system retrieves only relevant document context using Retrieval-Augmented Generation (RAG) and generates grounded answers with citations.

Built for the Google + Kaggle AI Agents Capstone.

---

# 🚀 Features

- 🌐 Multilingual document understanding
- 💬 Ask questions in any language
- 📄 Supports PDF, DOCX and TXT
- 🔍 Hybrid Retrieval (Semantic + Keyword)
- 🧠 Retrieval-Augmented Generation (RAG)
- 🤖 Agent-based architecture
- 📚 Evidence-backed answers
- 📑 AI-generated document insights
- 🌍 AI Summary in user-selected language
- 📍 Page-level citations
- 📊 Confidence score
- ⚡ Fast local vector search using ChromaDB

---

# 🏗 Architecture

```
                 User
                   │
                   ▼
          Upload Document
                   │
                   ▼
          Document Parser
        (PDF / DOCX / TXT)
                   │
                   ▼
             Chunking Engine
                   │
                   ▼
      Gemini Embedding Model
                   │
                   ▼
              ChromaDB
                   │
      ─────────────┼────────────
                   │
             User Question
                   │
                   ▼
        Query Embedding Generator
                   │
                   ▼
          Hybrid Retrieval Agent
                   │
                   ▼
          Context Builder Agent
                   │
                   ▼
         Gemini Reasoning Agent
                   │
                   ▼
      Grounded Multilingual Answer
                   │
                   ▼
      Citations + Evidence + Confidence
```

---

# 🧠 AI Agent Workflow

### Document Processing

Upload

↓

Parser Agent

↓

Chunking

↓

Embedding Agent

↓

Vector Store

---

### Question Answering

Question

↓

Retrieval Agent

↓

Context Builder

↓

Reasoning Agent

↓

Grounded Response

↓

Evidence + Citations

---

# 🛠 Tech Stack

## Frontend

- Next.js
- React
- TypeScript

## Backend

- FastAPI
- Python

## AI

- Google Gemini 2.5 Flash
- Gemini Embeddings
- ChromaDB

## RAG

- Hybrid Retrieval
- Semantic Search
- Metadata Filtering

---

# 📂 Supported Documents

- PDF
- DOCX
- TXT

---

# 🌍 Multilingual Support

Users can

- Upload English documents
- Ask questions in Bengali
- Receive answers in Bengali

or

- Upload Hindi documents
- Ask in English

or any other supported language.

---

# 🔒 Grounded AI

PolyMind AI never answers from model memory alone.

Every answer is generated only from retrieved document context.

Each response includes

- Confidence Score
- Supporting Evidence
- Page References

---

# 📸 Screenshots

(Add screenshots here)

---

# 🚀 Local Setup

## Backend

```bash
cd backend

pip install -r requirements.txt

uvicorn main:app --reload
```

Backend runs at

```
http://localhost:8000
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

Frontend runs at

```
http://localhost:3000
```

---

# Future Improvements

- OCR support
- Image understanding
- Multi-document chat
- Persistent cloud vector database
- Enterprise authentication
- Role-based access
- Compliance workflows
- Agent memory
- Multi-agent orchestration

---

# Why PolyMind AI?

Millions of people receive contracts, legal notices, medical reports, government documents, and financial paperwork in languages they cannot fully understand.

PolyMind AI makes those documents accessible by allowing users to interact with them naturally in their own language while ensuring every answer remains grounded in the uploaded document.

---

# Built With

- Google Gemini
- FastAPI
- Next.js
- ChromaDB
- Google AI Studio

---

# License

MIT License