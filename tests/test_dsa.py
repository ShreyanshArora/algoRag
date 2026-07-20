"""Unit tests for the hand-rolled DSA structures.

These run WITHOUT a database or models — pure logic. That's deliberate:
fast tests that need no infrastructure are the ones that actually run
on every push (see .github/workflows/ci.yml).
"""
import random

from app.dsa.graph import PREREQS, learning_path
from app.dsa.heap import MinHeap, top_k
from app.dsa.lru import LRUCache
from app.dsa.trie import Trie


def test_trie_prefix_search():
    t = Trie()
    for w in ["Two Sum", "Two Pointers Intro", "3Sum", "Trapping Rain Water"]:
        t.insert(w)
    assert sorted(t.starts_with("two")) == ["Two Pointers Intro", "Two Sum"]
    assert t.starts_with("zzz") == []
    assert len(t.starts_with("t", limit=2)) == 2


def test_heap_sorts():
    random.seed(1)
    nums = [random.randint(0, 1000) for _ in range(500)]
    h = MinHeap()
    for n in nums:
        h.push((n,))
    assert [h.pop()[0] for _ in range(len(nums))] == sorted(nums)


def test_top_k():
    random.seed(2)
    nums = [random.randint(0, 10_000) for _ in range(2000)]
    assert top_k(nums, lambda x: x, 10) == sorted(nums, reverse=True)[:10]


def test_lru_evicts_least_recently_used():
    c = LRUCache(2)
    c.put("a", 1)
    c.put("b", 2)
    c.get("a")          # touch a — b becomes the eviction victim
    c.put("c", 3)
    assert c.get("b") is None
    assert c.get("a") == 1 and c.get("c") == 3
    assert c.stats()["size"] == 2


def test_lru_update_existing_key():
    c = LRUCache(2)
    c.put("a", 1)
    c.put("a", 99)
    assert c.get("a") == 99
    assert c.stats()["size"] == 1


def test_toposort_respects_every_edge():
    path = learning_path("dynamic programming")
    pos = {t: i for i, t in enumerate(path)}
    for a, b in PREREQS:
        if a in pos and b in pos:
            assert pos[a] < pos[b], f"{a} must come before {b}"
    assert path[-1] == "dynamic programming"
    assert learning_path("not-a-topic") == []
