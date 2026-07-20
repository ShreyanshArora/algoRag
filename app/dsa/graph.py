"""Topic prerequisite DAG + Kahn's topological sort — powers /path.

PREREQS is a small curated dependency graph over the topic tags that
actually appear in our dataset. Edge (a, b) means: learn a before b.

learning_path(goal):
1. Walk BACKWARD from the goal collecting everything it transitively
   depends on (reverse DFS).
2. Topologically sort just that subgraph with Kahn's algorithm:
   repeatedly emit a node with in-degree 0 (no unlearned prereqs),
   then decrement its dependents. Deterministic tie-break (alphabetical)
   so the same goal always yields the same path.
"""
from collections import defaultdict

PREREQS: list[tuple[str, str]] = [
    ("array", "two pointers"),
    ("array", "sorting"),
    ("array", "hash table"),
    ("two pointers", "sliding window"),
    ("hash table", "sliding window"),
    ("array", "binary search"),
    ("sorting", "binary search"),
    ("array", "stack"),
    ("stack", "monotonic stack"),
    ("array", "linked list"),
    ("linked list", "tree"),
    ("tree", "binary search tree"),
    ("tree", "graph"),
    ("graph", "breadth-first search"),
    ("graph", "depth-first search"),
    ("depth-first search", "backtracking"),
    ("breadth-first search", "shortest path"),
    ("graph", "topological sort"),
    ("graph", "union find"),
    ("backtracking", "recursion"),
    ("recursion", "dynamic programming"),
    ("hash table", "dynamic programming"),
    ("dynamic programming", "greedy"),
    ("tree", "heap (priority queue)"),
    ("heap (priority queue)", "greedy"),
]


def _graphs():
    fwd, rev = defaultdict(set), defaultdict(set)
    for a, b in PREREQS:
        fwd[a].add(b)
        rev[b].add(a)
    return fwd, rev


def known_topics() -> set[str]:
    fwd, rev = _graphs()
    return set(fwd) | set(rev)


def learning_path(goal: str) -> list[str]:
    goal = goal.lower().strip()
    fwd, rev = _graphs()
    if goal not in known_topics():
        return []

    # 1) reverse DFS: the goal + all its transitive prerequisites
    needed, stack = {goal}, [goal]
    while stack:
        for pre in rev[stack.pop()]:
            if pre not in needed:
                needed.add(pre)
                stack.append(pre)

    # 2) Kahn's algorithm on the induced subgraph
    indeg = {t: sum(1 for p in rev[t] if p in needed) for t in needed}
    ready = sorted(t for t in needed if indeg[t] == 0)  # sorted = deterministic
    order = []
    while ready:
        t = ready.pop(0)
        order.append(t)
        for nxt in sorted(fwd[t]):
            if nxt in needed:
                indeg[nxt] -= 1
                if indeg[nxt] == 0:
                    ready.append(nxt)
    return order
