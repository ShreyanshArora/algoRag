"""Reciprocal Rank Fusion (RRF) — merging two ranked lists.

Problem: dense scores are cosine (0..1), BM25 scores are unbounded.
You cannot average them meaningfully. RRF sidesteps this by using only
each document's RANK in each list:

    rrf_score(doc) = sum over lists of  1 / (K + rank_in_list)

K=60 (from the original paper) dampens the difference between rank 1
and rank 5, so one list can't dominate. A doc ranked #3 dense and #4
sparse beats a doc ranked #1 in only one list — agreement wins.
This is what Azure AI Search / OpenSearch use for hybrid search.
"""
K = 60


def rrf_fuse(result_lists: list[list[dict]], k: int = 20) -> list[dict]:
    scores: dict[int, float] = {}
    best_row: dict[int, dict] = {}
    for results in result_lists:
        for rank, row in enumerate(results):
            pid = row["id"]
            scores[pid] = scores.get(pid, 0.0) + 1.0 / (K + rank + 1)
            best_row.setdefault(pid, row)
    fused = sorted(scores, key=scores.get, reverse=True)[:k]
    return [{**best_row[pid], "score": scores[pid]} for pid in fused]
