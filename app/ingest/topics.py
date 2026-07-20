"""Backfill problems.topics from a second dataset (join on slug).

WHY THIS FILE EXISTS (a lesson, not just a fix): our primary dataset
(greengerong/leetcode) turned out to have NO topic tags — we assumed a
field that didn't exist, and /recommend silently returned nothing.
Classic data bug: the pipeline "worked", the data was empty.
Fix = enrich from a second source that has the field, joined on the
shared key (slug). Enrichment-by-join is everyday data engineering.

Source: kaysss/leetcode-problem-detailed (MIT), 3.5k problems,
columns include TitleSlug and topicTags.

Run:  python -m app.ingest.topics
Then RESTART uvicorn (the Trie/BM25 caches are per-process).
"""
import csv
import io
import json
import re

import httpx

from app.db import get_conn

CSV_URL = ("https://huggingface.co/datasets/kaysss/leetcode-problem-detailed/"
           "resolve/main/questions_detailed.csv")


def parse_tags(raw: str) -> list[str]:
    """topicTags is a stringified list of {'name': 'Array', ...} dicts.
    Parse strictly if possible, fall back to regex — defensive parsing
    because scraped data is never as clean as you hope."""
    if not raw:
        return []
    try:
        return [t["name"].lower() for t in json.loads(raw.replace("'", '"'))]
    except Exception:
        return [m.lower() for m in re.findall(r"'name':\s*'([^']+)'", raw)]


def backfill() -> None:
    print("Downloading topic tags CSV (~44MB)...")
    r = httpx.get(CSV_URL, follow_redirects=True, timeout=180)
    r.raise_for_status()

    csv.field_size_limit(10_000_000)  # some rows have huge embedded code fields
    reader = csv.DictReader(io.StringIO(r.text))
    slug_to_topics = {row["TitleSlug"]: parse_tags(row.get("topicTags", ""))
                      for row in reader}
    print(f"Parsed tags for {len(slug_to_topics)} problems")

    updated = 0
    with get_conn() as conn:
        for (slug,) in conn.execute("SELECT slug FROM problems").fetchall():
            topics = slug_to_topics.get(slug)
            if topics:
                conn.execute("UPDATE problems SET topics = %s WHERE slug = %s",
                             (topics, slug))
                updated += 1
        conn.commit()
        # sanity check — never trust, always verify
        sample = conn.execute(
            "SELECT title, topics FROM problems WHERE topics <> '{}' LIMIT 3"
        ).fetchall()
        empty = conn.execute(
            "SELECT count(*) FROM problems WHERE topics = '{}'").fetchone()[0]
    print(f"Updated {updated} problems; {empty} still without topics")
    for title, topics in sample:
        print(f"  e.g. {title}: {topics}")


if __name__ == "__main__":
    backfill()
