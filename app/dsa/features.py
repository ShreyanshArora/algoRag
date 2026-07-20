"""Wiring the DSA structures to real data = the actual product features."""
from functools import lru_cache

from app.db import get_conn
from app.dsa.heap import top_k
from app.dsa.trie import Trie


@lru_cache(maxsize=1)
def title_trie() -> Trie:
    """Build the Trie from all problem titles + topics, once per process."""
    trie = Trie()
    with get_conn() as conn:
        for (title,) in conn.execute("SELECT title FROM problems"):
            trie.insert(title)
        for (topic,) in conn.execute(
            "SELECT DISTINCT unnest(topics) FROM problems"
        ):
            trie.insert(topic)
    return trie


def autocomplete(prefix: str, limit: int = 10) -> list[str]:
    return title_trie().starts_with(prefix, limit)


DIFF_ORDER = {"Easy": 0, "Medium": 1, "Hard": 2}


def recommend(topic: str, difficulty: str = "Easy", k: int = 10) -> list[dict]:
    """Top-K problems for a topic via OUR heap.

    Scoring (simple on purpose — personalization comes with user history):
    +2 topic match, +1 exact difficulty, -0.5 per difficulty step away.
    """
    topic = topic.lower().strip()
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT slug, title, difficulty, topics FROM problems WHERE %s = ANY(topics)",
            (topic,),
        ).fetchall()
    items = [dict(zip(("slug", "title", "difficulty", "topics"), r)) for r in rows]
    want = DIFF_ORDER.get(difficulty, 0)

    def score(p: dict) -> float:
        gap = abs(DIFF_ORDER.get(p["difficulty"], 1) - want)
        return 2.0 + (1.0 if gap == 0 else 0.0) - 0.5 * gap

    return [{**p, "score": score(p)} for p in top_k(items, score, k)]
