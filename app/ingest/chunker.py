"""STEP 2: chunking.

WHY CHUNK? Two reasons:
1. Embedding models have a max input (MiniLM: 256 tokens). Longer text
   gets silently truncated — the tail is never "seen".
2. Retrieval precision: one vector for a whole 2-page problem is a
   blurry average of everything. A vector per focused chunk is sharp.

STRATEGY (deliberately simple — interview answer: "start simple, measure,
then improve"): split on word count with OVERLAP. Overlap prevents an idea
that straddles a boundary from being lost in both chunks.

We also PREPEND the title to every chunk ("contextual chunking" —
the cheap version of what Anthropic calls contextual retrieval): a chunk
that says "Given an array..." matches better when it carries
"Two Sum —" as context.
"""

CHUNK_WORDS = 180   # ~240 tokens, safely under MiniLM's 256 limit
OVERLAP_WORDS = 30


def chunk_text(title: str, text: str) -> list[str]:
    words = text.split()
    if not words:
        return []
    chunks = []
    step = CHUNK_WORDS - OVERLAP_WORDS
    for start in range(0, len(words), step):
        piece = " ".join(words[start:start + CHUNK_WORDS])
        chunks.append(f"{title} — {piece}")
        if start + CHUNK_WORDS >= len(words):
            break
    return chunks
