"""Cross-encoder reranking — stage 2 precision.

Bi-encoder (our MiniLM): encodes query and doc SEPARATELY, compares
vectors. Fast, indexable — but the model never sees query and doc
together, so it misses fine-grained interactions.

Cross-encoder: feeds "query [SEP] document" through the transformer as
ONE input and outputs a single relevance score. Every attention layer
compares query words against doc words directly — much more accurate,
but O(candidates) forward passes, so we only run it on the top ~50
from hybrid retrieval. This retrieve-then-rerank pattern is universal
(search engines have done "cheap ranker → expensive ranker" for decades).
"""
from functools import lru_cache

from sentence_transformers import CrossEncoder

from app.config import settings


@lru_cache(maxsize=1)
def get_reranker() -> CrossEncoder:
    return CrossEncoder(settings.rerank_model)


def rerank(query: str, candidates: list[dict], k: int = 5) -> list[dict]:
    if not candidates:
        return []
    pairs = [(query, f"{c['title']}. {c['chunk']}") for c in candidates]
    scores = get_reranker().predict(pairs)
    ranked = sorted(zip(candidates, scores), key=lambda x: x[1], reverse=True)
    return [{**c, "score": float(s)} for c, s in ranked[:k]]
