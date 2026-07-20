"""Phase 4.5 — LLM-assisted knowledge-graph construction.

The pattern (memorize the shape, it generalizes to all LLM data work):

    LLM PROPOSES  →  ALGORITHM VALIDATES  →  HUMAN APPROVES

1. Collect every topic tag that actually appears in our dataset.
2. Ask the LLM, topic by topic, which of the OTHER topics are direct
   prerequisites. Constrained output: it may only pick from the list
   we give it — no invented topics.
3. Validate mechanically:
   - drop self-edges and unknown topics
   - drop any edge that would create a CYCLE (checked by running our
     own Kahn's toposort — the DSA validating the AI)
4. Write survivors to data/proposed_edges.txt for YOUR review.
5. python -m app.ingest.kg --apply loads the reviewed file into the
   topic_edges table (which the schema has had since day one).

Run:  python -m app.ingest.kg              (propose + validate + save file)
      python -m app.ingest.kg --apply      (after you've edited the file)
"""
import argparse
from collections import defaultdict
from pathlib import Path

from app.db import get_conn
from app.dsa.graph import PREREQS
from app.generation.ollama_client import chat

OUT = Path(__file__).resolve().parents[2] / "data" / "proposed_edges.txt"

PROMPT = """You are building a study-order graph for data structures and algorithms.
TOPIC: {topic}
CANDIDATE PREREQUISITES (choose ONLY from this list):
{candidates}

Which candidates must a student learn BEFORE '{topic}'? Direct prerequisites only,
not the whole transitive chain. Answer with one topic per line, nothing else.
If none apply, answer: none"""


def would_cycle(edges: set[tuple[str, str]], new_edge: tuple[str, str]) -> bool:
    """Kahn's algorithm as a cycle detector: if a topo sort of edges+new_edge
    can't order every node, a cycle exists."""
    test = edges | {new_edge}
    nodes = {n for e in test for n in e}
    indeg = defaultdict(int)
    adj = defaultdict(set)
    for a, b in test:
        adj[a].add(b)
        indeg[b] += 1
    ready = [n for n in nodes if indeg[n] == 0]
    seen = 0
    while ready:
        n = ready.pop()
        seen += 1
        for m in adj[n]:
            indeg[m] -= 1
            if indeg[m] == 0:
                ready.append(m)
    return seen != len(nodes)


def propose() -> None:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT unnest(topics) AS t, count(*) FROM problems GROUP BY t "
            "HAVING count(*) >= 10 ORDER BY count(*) DESC"
        ).fetchall()
    topics = [r[0] for r in rows]
    print(f"{len(topics)} topics with >=10 problems")

    edges: set[tuple[str, str]] = set(PREREQS)  # curated seed = trusted base
    proposed: list[tuple[str, str]] = []
    for topic in topics:
        candidates = [t for t in topics if t != topic]
        raw = chat([{"role": "user", "content": PROMPT.format(
            topic=topic, candidates="\n".join(candidates))}], temperature=0.0)
        for line in raw.strip().splitlines():
            pre = line.strip().strip("-• ").lower()
            if pre in ("none", topic) or pre not in topics:
                continue  # invented / self / junk → rejected
            edge = (pre, topic)
            if edge in edges:
                continue
            if would_cycle(edges, edge):
                print(f"  REJECTED (cycle): {pre} -> {topic}")
                continue
            edges.add(edge)
            proposed.append(edge)
            print(f"  proposed: {pre} -> {topic}")

    OUT.write_text("".join(f"{a} -> {b}\n" for a, b in sorted(proposed)))
    print(f"\n{len(proposed)} new edges -> {OUT}\n"
          "REVIEW the file (delete bad lines), then: python -m app.ingest.kg --apply")


def apply() -> None:
    lines = [l.split("->") for l in OUT.read_text().splitlines() if "->" in l]
    edges = [(a.strip(), b.strip()) for a, b in lines]
    with get_conn() as conn:
        for a, b in edges:
            conn.execute(
                "INSERT INTO topic_edges (prereq, topic) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                (a, b))
        conn.commit()
        n = conn.execute("SELECT count(*) FROM topic_edges").fetchone()[0]
    print(f"applied {len(edges)} edges; topic_edges now has {n} rows")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    if ap.parse_args().apply:
        apply()
    else:
        propose()
