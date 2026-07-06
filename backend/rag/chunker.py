# rag/chunker.py

class DocumentChunker:
    """
    Chunks extracted text by size, preserving paragraph/sentence boundaries within overlap.
    """
    def __init__(self, chunk_size: int = 800, overlap: int = 150):
        self.chunk_size = chunk_size
        self.overlap = overlap

    def chunk_pages(self, pages: list[dict]) -> list[dict]:
        chunks = []
        chunk_idx = 1
        
        for page in pages:
            text = page["text"]
            page_num = page["page_number"]
            text_len = len(text)
            start = 0
            
            while start < text_len:
                end = min(start + self.chunk_size, text_len)
                if end < text_len:
                    # Search backwards in overlap area for structural boundaries
                    boundary = -1
                    for delimiter in ["\n\n", "\n", ". ", " "]:
                        pos = text.rfind(delimiter, end - self.overlap, end)
                        if pos != -1:
                            boundary = pos + len(delimiter)
                            break
                    if boundary != -1:
                        end = boundary

                chunk_text = text[start:end].strip()
                if chunk_text:
                    chunks.append({
                        "chunk_number": chunk_idx,
                        "page_number": page_num,
                        "text": chunk_text
                    })
                    chunk_idx += 1
                
                start = end - self.overlap
                if start >= text_len or end >= text_len:
                    break
        return chunks
