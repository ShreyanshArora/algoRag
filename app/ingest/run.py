"""STEP 4: orchestrate — load → chunk → embed → insert into Postgres.

Run:  python -m app.ingest.run          (full ~2300 problems, few minutes on CPU)
      python -m app.ingest.run --limit 200   (quick first run)

Idempotent: ON CONFLICT on slug means re-running won't duplicate problems.
"""
import argparse

from app.db import get_conn, init_schema
from app.ingest.chunker import chunk_text
from app.ingest.dataset import download, load_problems
from app.ingest.embedder import embed_texts


def ingest(limit: int | None = None) -> None:
    init_schema()
    download()
    problems = load_problems()
    if limit:
        problems = problems[:limit]

    with get_conn() as conn:
        for i, p in enumerate(problems):
            # 1) upsert the problem row, get its id
            row = conn.execute(
                """
                INSERT INTO problems (slug, title, difficulty, topics, statement, url)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
                RETURNING id
                """,
                (p["slug"], p["title"], p["difficulty"], p["topics"], p["statement"], p["url"]),
            ).fetchone()
            problem_id = row[0]

            # 2) wipe old chunks (so re-ingest is clean), chunk, embed, insert
            conn.execute("DELETE FROM chunks WHERE problem_id = %s", (problem_id,))
            chunks = chunk_text(p["title"], p["statement"])
            if not chunks:
                continue
            vectors = embed_texts(chunks)
            for content, vec in zip(chunks, vectors):
                conn.execute(
                    "INSERT INTO chunks (problem_id, content, embedding) VALUES (%s, %s, %s)",
                    (problem_id, content, vec),
                )

            if (i + 1) % 100 == 0:
                conn.commit()  # commit in batches: crash-safe + faster than per-row
                print(f"  {i + 1}/{len(problems)} problems ingested")
        conn.commit()

    with get_conn() as conn:
        n_p = conn.execute("SELECT count(*) FROM problems").fetchone()[0]
        n_c = conn.execute("SELECT count(*) FROM chunks").fetchone()[0]
    print(f"Done. {n_p} problems, {n_c} chunks (avg {n_c / max(n_p, 1):.1f} chunks/problem)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=None)
    ingest(ap.parse_args().limit)
