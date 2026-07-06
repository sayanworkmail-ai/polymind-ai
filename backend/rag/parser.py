# rag/parser.py
from pathlib import Path
import fitz  # PyMuPDF
from docx import Document

class DocumentParser:
    """
    Parses PDF, DOCX, and TXT files, returning clean text mapped to page numbers.
    """
    def parse(self, file_path: str) -> list[dict]:
        path = Path(file_path)
        ext = path.suffix.lower()
        
        if ext == ".pdf":
            return self._parse_pdf(path)
        elif ext == ".docx":
            return self._parse_docx(path)
        elif ext == ".txt":
            return self._parse_txt(path)
        else:
            raise ValueError(f"Unsupported file extension: {ext}")

    def _parse_pdf(self, path: Path) -> list[dict]:
        pages = []
        with fitz.open(path) as doc:
            for page_num, page in enumerate(doc, start=1):
                text = page.get_text() or ""
                pages.append({"page_number": page_num, "text": text.strip()})
        return pages

    def _parse_docx(self, path: Path) -> list[dict]:
        doc = Document(path)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        full_text = "\n\n".join(paragraphs)
        return [{"page_number": 1, "text": full_text}]

    def _parse_txt(self, path: Path) -> list[dict]:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
        return [{"page_number": 1, "text": text.strip()}]
