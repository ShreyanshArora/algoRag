"""Hand-rolled binary min-heap + Top-K selection.

Array layout: node i has children at 2i+1 / 2i+2, parent at (i-1)//2.
push = append then bubble UP; pop = swap root/last, remove, bubble DOWN.
Both O(log n).

top_k: keep a MIN-heap of size k while scanning n items. If a new item
beats the heap's minimum (the worst of our current best-k), replace it.
O(n log k) — for k=10 over millions of items this crushes full sorting.
"""


class MinHeap:
    def __init__(self):
        self.a: list[tuple] = []  # tuples compare element-wise: (score, item)

    def __len__(self):
        return len(self.a)

    def peek(self):
        return self.a[0]

    def push(self, item: tuple) -> None:
        self.a.append(item)
        i = len(self.a) - 1
        while i > 0:                       # bubble up while smaller than parent
            parent = (i - 1) // 2
            if self.a[i] >= self.a[parent]:
                break
            self.a[i], self.a[parent] = self.a[parent], self.a[i]
            i = parent

    def pop(self) -> tuple:
        a = self.a
        a[0], a[-1] = a[-1], a[0]
        top = a.pop()
        i, n = 0, len(a)
        while True:                        # bubble down toward smaller child
            left, right, smallest = 2 * i + 1, 2 * i + 2, i
            if left < n and a[left] < a[smallest]:
                smallest = left
            if right < n and a[right] < a[smallest]:
                smallest = right
            if smallest == i:
                break
            a[i], a[smallest] = a[smallest], a[i]
            i = smallest
        return top


def top_k(items, score_fn, k: int = 10) -> list:
    """Best k items by score, O(n log k). Returns high→low."""
    heap = MinHeap()
    for idx, item in enumerate(items):
        # idx breaks score-ties so tuples never compare the item dicts
        heap.push((score_fn(item), idx, item))
        if len(heap) > k:
            heap.pop()                     # discard the worst of the best-k
    out = []
    while len(heap):
        out.append(heap.pop()[2])
    return out[::-1]
