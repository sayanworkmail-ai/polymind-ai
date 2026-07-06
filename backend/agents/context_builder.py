# agents/context_builder.py
"""Utility to format retrieved chunks into a structured prompt context.

The function takes a list of chunk dictionaries (as returned by the RetrievalAgent)
with keys: "text", "page", "chunk".
It returns a single string where each chunk is represented as:

--------------------------------
Source {i}
Page {page}
Chunk {chunk}
Content:
{text}
--------------------------------
"""

def build_context(chunks: list[dict]) -> str:
    """Convert retrieved chunks into the formatted context string.

    Args:
        chunks: List of dictionaries with keys "text", "page", "chunk".
    Returns:
        A formatted multi‑source string.
    """
    parts = []
    for idx, chunk in enumerate(chunks, start=1):
        source = (
            "--------------------------------\n"
            f"Source {idx}\n"
            f"Page {chunk.get('page', 'unknown')}\n"
            f"Chunk {chunk.get('chunk', 'unknown')}\n"
            "Content:\n"
            f"{chunk.get('text', '')}\n"
        )
        parts.append(source)
    # Append final separator
    parts.append("--------------------------------")
    return "\n".join(parts)
