"""Retrieval evaluation: the proof section of the project.

Run:  python -m app.eval.run                (compare all modes)
      python -m app.eval.run --gate 0.8     (exit 1 if rerank Recall@5 < 0.8 — CI gate)

METRICS (memorize these two, they come up in every AI interview):

- Recall@K  — of all gold queries, what fraction had the correct problem
  anywhere in the top K results? Measures "did we find it at all".
- MRR (Mean Reciprocal Rank) — 1/rank of the correct answer, averaged.
  Found at rank 1 → 1.0, rank 3 → 0.33, missing → 0. Measures "did we
  put it on top", which matters because only the top few chunks fit in
  the LLM's prompt.

Recall@K asks "is the right page in the stack we hand the student?";
MRR asks "is it the first page they'll read?".
"""
import argparse
import sys
import time

from app.eval.gold import GOLD
from app.retrieval.search import search

MODES = ("dense", "sparse", "hybrid", "rerank")
K = 5


def evaluate(mode: str) -> dict:
    hits, rr_sum, latencies = 0, 0.0, []
    misses = []
    for query, expected_slug in GOLD:
        t0 = time.perf_counter()
        results = search(query, mode=mode, k=K)
        latencies.append(time.perf_counter() - t0)
        slugs = [r["slug"] for r in results]
        if expected_slug in slugs:
            hits += 1
            rr_sum += 1.0 / (slugs.index(expected_slug) + 1)
        else:
            misses.append((query, expected_slug, slugs[:3]))
    n = len(GOLD)
    return {
        "mode": mode,
        "recall@5": hits / n,
        "mrr": rr_sum / n,
        "p50_ms": sorted(latencies)[n // 2] * 1000,
        "misses": misses,
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--gate", type=float, default=None,
                    help="min rerank Recall@5; exit 1 below it (for CI)")
    ap.add_argument("--verbose", action="store_true", help="show misses")
    args = ap.parse_args()

    print(f"{'mode':<8} {'Recall@5':>9} {'MRR':>7} {'p50 ms':>8}")
    print("-" * 36)
    results = {}
    for mode in MODES:
        r = evaluate(mode)
        results[mode] = r
        print(f"{mode:<8} {r['recall@5']:>9.2f} {r['mrr']:>7.3f} {r['p50_ms']:>8.0f}")
        if args.verbose:
            for q, want, got in r["misses"]:
                print(f"    MISS: '{q[:50]}' wanted {want}, got {got}")

    if args.gate is not None:
        score = results["rerank"]["recall@5"]
        if score < args.gate:
            print(f"\nGATE FAILED: rerank Recall@5 {score:.2f} < {args.gate}")
            sys.exit(1)
        print(f"\ngate passed: {score:.2f} >= {args.gate}")


if __name__ == "__main__":
    main()
