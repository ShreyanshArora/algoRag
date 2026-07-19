"""Database connection + schema.

Schema notes (Phase 1):
- problems: one row per DSA problem (title, difficulty, topics, statement)
- chunks:   embedded text pieces of a problem. vector(384) matches MiniLM-L6.
- topic_edges: prerequisite graph, e.g. 'arrays' -> 'two-pointers' -> 'sliding-window'
"""
import psycopg
from pgvector.psycopg import register_vector

from app.config import settings

SCHEMA = """
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS problems (
    id          SERIAL PRIMARY KEY,
    slug        TEXT UNIQUE NOT NULL,
    title       TEXT NOT NULL,
    difficulty  TEXT,
    topics      TEXT[] DEFAULT '{}',
    statement   TEXT NOT NULL,
    url         TEXT
);

CREATE TABLE IF NOT EXISTS chunks (
    id          SERIAL PRIMARY KEY,
    problem_id  INT REFERENCES problems(id) ON DELETE CASCADE,
    content     TEXT NOT NULL,
    embedding   vector(384)
);

-- HNSW: approximate nearest-neighbor index. Cosine because embeddings are normalized.
CREATE INDEX IF NOT EXISTS chunks_embedding_idx
    ON chunks USING hnsw (embedding vector_cosine_ops);

-- Full-text index for sparse/keyword retrieval (Phase 2)
CREATE INDEX IF NOT EXISTS chunks_fts_idx
    ON chunks USING gin (to_tsvector('english', content));

CREATE TABLE IF NOT EXISTS topic_edges (
    prereq TEXT NOT NULL,
    topic  TEXT NOT NULL,
    PRIMARY KEY (prereq, topic)
);
"""


def get_conn() -> psycopg.Connection:
    conn = psycopg.connect(settings.database_url)
    register_vector(conn)
    return conn


def init_schema() -> None:
    # Raw connection (no register_vector): the vector type doesn't exist
    # until this very schema creates the extension.
    with psycopg.connect(settings.database_url) as conn:
        conn.execute(SCHEMA)
        conn.commit()


if __name__ == "__main__":
    init_schema()
    print("Schema created.")
