"""Hand-rolled LRU cache — LeetCode 146, live in production here.

O(1) get and put via two structures working together:
- hashmap: key -> node                (O(1) lookup)
- doubly-linked list ordered by recency: head=newest, tail=oldest
  (O(1) move-to-front and O(1) evict-from-tail; a plain list would
  make removal O(n) — THAT's why the linked list is needed)

Sentinel head/tail nodes remove every edge-case if from the pointer surgery.
"""


class _Node:
    __slots__ = ("key", "value", "prev", "next")

    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.prev = self.next = None


class LRUCache:
    def __init__(self, capacity: int = 512):
        self.capacity = capacity
        self.map: dict = {}
        self.head, self.tail = _Node(), _Node()   # sentinels
        self.head.next, self.tail.prev = self.tail, self.head
        self.hits = self.misses = 0               # for /cache/stats bragging

    def _unlink(self, node: _Node) -> None:
        node.prev.next, node.next.prev = node.next, node.prev

    def _push_front(self, node: _Node) -> None:
        node.next, node.prev = self.head.next, self.head
        self.head.next.prev = node
        self.head.next = node

    def get(self, key):
        if key not in self.map:
            self.misses += 1
            return None
        self.hits += 1
        node = self.map[key]
        self._unlink(node)
        self._push_front(node)     # touched = most recent
        return node.value

    def put(self, key, value) -> None:
        if key in self.map:
            self._unlink(self.map.pop(key))
        node = _Node(key, value)
        self.map[key] = node
        self._push_front(node)
        if len(self.map) > self.capacity:
            oldest = self.tail.prev
            self._unlink(oldest)
            del self.map[oldest.key]

    def stats(self) -> dict:
        total = self.hits + self.misses
        return {"size": len(self.map), "capacity": self.capacity,
                "hits": self.hits, "misses": self.misses,
                "hit_rate": round(self.hits / total, 3) if total else 0.0}
