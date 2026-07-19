"""STEP 1 of ingestion: load the raw dataset.

Source: https://huggingface.co/datasets/greengerong/leetcode (MIT license)
~2,300 LeetCode problems as one JSONL file (one JSON object per line).

Why download the raw file instead of using the `datasets` library?
So you see there's no magic: a dataset is just a file with rows.
"""
import json
from pathlib import Path

import httpx

DATA_URL = "https://huggingface.co/datasets/greengerong/leetcode/resolve/main/leetcode-train.jsonl"
DATA_DIR = Path(__file__).resolve().parents[2] / "data"
DATA_FILE = DATA_DIR / "leetcode.jsonl"


def download(force: bool = False) -> Path:
    """Download once, cache on disk. ~90MB."""
    DATA_DIR.mkdir(exist_ok=True)
    if DATA_FILE.exists() and not force:
        print(f"Already downloaded: {DATA_FILE}")
        return DATA_FILE
    print("Downloading dataset (~90MB)...")
    with httpx.stream("GET", DATA_URL, follow_redirects=True, timeout=120) as r:
        r.raise_for_status()
        with open(DATA_FILE, "wb") as f:
            for chunk in r.iter_bytes():
                f.write(chunk)
    print(f"Saved: {DATA_FILE}")
    return DATA_FILE


def load_problems() -> list[dict]:
    """Parse JSONL -> list of clean problem dicts.

    We keep only what our schema needs. Every dataset has junk/missing
    fields — defensive .get() calls are normal, not paranoia.
    """
    problems = []
    with open(DATA_FILE, encoding="utf-8") as f:
        for line in f:
            row = json.loads(line)
            statement = (row.get("content") or "").strip()
            if not statement:
                continue  # a problem without a statement is useless to us
            problems.append({
                "slug": row.get("slug") or f"problem-{row.get('id')}",
                "title": (row.get("title") or "").strip(),
                "difficulty": (row.get("difficulty") or "").strip(),
                # dataset stores topics as comma-separated string, e.g. "Array,Two Pointers"
                "topics": [t.strip().lower() for t in (row.get("related_topics") or "").split(",") if t.strip()],
                "statement": statement,
                "url": f"https://leetcode.com/problems/{row.get('slug')}/" if row.get("slug") else None,
            })
    print(f"Loaded {len(problems)} problems")
    return problems


if __name__ == "__main__":
    download()
    ps = load_problems()
    print("Sample:", ps[0]["title"], "|", ps[0]["difficulty"], "|", ps[0]["topics"])
