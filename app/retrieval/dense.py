"""Dense (vector) retrieval — semantic search via pgvector.

The whole thing is one SQL query. pgvector adds the `<=>` operator:
cosine DISTANCE (0 = identical, 2 = opposite). similarity = 1 - distance.

ORDER BY embedding <=> query LIMIT k automatically uses the HNSW index —
Postgres walks the graph instead of scanning every row.

Note we JOIN chunks back to problems: chunks are what we search,
problems are what the user actually wants. We dedupe to the best
chunk per problem using DISTINCT ON (a very Postgres idiom worth knowing).
"""
from app.db import get_conn
from app.dsa.lru import LRUCache
from app.ingest.embedder import embed_texts

# OUR hand-rolled LRU in front of the embedding model: repeated queries
# skip a full transformer forward pass. Check /cache/stats for hit rate.
query_cache = LRUCache(capacity=512)


def embed_query(query: str):
    vec = query_cache.get(query)
    if vec is None:
        vec = embed_texts([query])[0]
        query_cache.put(query, vec)
    return vec


def dense_search(query: str, k: int = 20) -> list[dict]:
    qvec = embed_query(query)
    sql = """
        SELECT DISTINCT ON (p.id)
            p.id, p.slug, p.title, p.difficulty, p.topics,
            c.content AS chunk,
            1 - (c.embedding <=> %s::vector) AS score
        FROM chunks c
        JOIN problems p ON p.id = c.problem_id
        ORDER BY p.id, c.embedding <=> %s::vector
    """
    # DISTINCT ON keeps the best chunk per problem, but kills the global
    # ordering — so we sort by score in an outer query.
    outer = f"SELECT * FROM ({sql}) t ORDER BY score DESC LIMIT %s"
    cols = ["id", "slug", "title", "difficulty", "topics", "chunk", "score"]
    with get_conn() as conn:
        rows = conn.execute(outer, (qvec, qvec, k)).fetchall()
    return [dict(zip(cols, r)) for r in rows]
