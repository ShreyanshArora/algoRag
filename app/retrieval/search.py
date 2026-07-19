"""The full retrieval pipeline, with each stage exposed so you can
compare them side by side (this comparison IS the learning):

  dense   → vector search only
  sparse  → BM25 only
  hybrid  → RRF fusion of both
  rerank  → hybrid top-50 → cross-encoder → top-k   (the real pipeline)
"""
from app.retrieval.dense import dense_search
from app.retrieval.fusion import rrf_fuse
from app.retrieval.rerank import rerank
from app.retrieval.sparse import sparse_search


def search(query: str, mode: str = "rerank", k: int = 5) -> list[dict]:
    if mode == "dense":
        return dense_search(query, k)
    if mode == "sparse":
        return sparse_search(query, k)
    if mode == "hybrid":
        return rrf_fuse([dense_search(query, 20), sparse_search(query, 20)], k)
    if mode == "rerank":
        candidates = rrf_fuse([dense_search(query, 50), sparse_search(query, 50)], 50)
        return rerank(query, candidates, k)
    raise ValueError(f"unknown mode: {mode}")
