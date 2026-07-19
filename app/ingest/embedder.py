"""STEP 3: embedding.

An embedding model is a transformer that maps text -> fixed-size vector
(MiniLM-L6: 384 floats) such that semantically similar texts land close
together (cosine similarity). "array two pointers" and "sliding window on
a list" end up near each other even with zero shared words — this is what
keyword search can't do, and why we need vectors at all.

normalize_embeddings=True scales every vector to length 1, so
cosine similarity == dot product (cheaper math, and what our
pgvector cosine index expects).

Model is loaded once (lazy singleton) — it's ~90MB and takes seconds to init.
"""
from functools import lru_cache

import numpy as np
from sentence_transformers import SentenceTransformer

from app.config import settings


@lru_cache(maxsize=1)  # stdlib LRU. In Phase 4 you'll write this yourself.
def get_model() -> SentenceTransformer:
    return SentenceTransformer(settings.embed_model)


def embed_texts(texts: list[str], batch_size: int = 64, progress: bool = False) -> np.ndarray:
    """Returns array of shape (len(texts), 384)."""
    return get_model().encode(
        texts,
        batch_size=batch_size,
        normalize_embeddings=True,
        show_progress_bar=progress,
    )
