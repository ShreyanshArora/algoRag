"""Sparse (keyword) retrieval — BM25.

BM25 scores a document for a query by summing, per query word:
    IDF(word) * saturated_term_frequency(word, doc)

- IDF: rare words score high ("dijkstra"), common words near zero ("the").
- Saturation: the 5th occurrence of a word adds less than the 1st
  (parameter k1) — prevents keyword stuffing from winning.
- Length norm: long docs don't win just by containing everything
  (parameter b).

We index PROBLEMS (title + statement), not chunks — BM25 has no input
limit, and problem-level keyword matching is what we want to fuse against
chunk-level dense results.

The index lives in memory and builds lazily on first search (~2s).
This is exactly how you'd prototype before moving to Postgres FTS or
Elasticsearch — and the resume line "BM25 retrieval" stays true because
the ranking function is the same.
"""
import re
from functools import lru_cache

from rank_bm25 import BM25Okapi

from app.db import get_conn

_TOKEN = re.compile(r"[a-z0-9]+")


def tokenize(text: str) -> list[str]:
    return _TOKEN.findall(text.lower())


@lru_cache(maxsize=1)
def _index():
    """Build (bm25, metadata) once per process."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, slug, title, difficulty, topics, statement FROM problems"
        ).fetchall()
    corpus = [tokenize(f"{r[2]} {r[5]}") for r in rows]
    meta = [
        {"id": r[0], "slug": r[1], "title": r[2], "difficulty": r[3],
         "topics": r[4], "chunk": r[5][:300]}
        for r in rows
    ]
    return BM25Okapi(corpus), meta


def sparse_search(query: str, k: int = 20) -> list[dict]:
    bm25, meta = _index()
    scores = bm25.get_scores(tokenize(query))
    top = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:k]
    return [{**meta[i], "score": float(scores[i])} for i in top if scores[i] > 0]
