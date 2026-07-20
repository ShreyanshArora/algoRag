"""Trie (prefix tree) — powers /autocomplete.

Each node = dict of char -> child node, plus the words that END here.
Lookup cost is O(len(prefix)) regardless of corpus size — that's the
whole selling point vs scanning every title.
"""


class TrieNode:
    __slots__ = ("children", "words")  # micro-optimization: no per-node __dict__

    def __init__(self):
        self.children: dict[str, TrieNode] = {}
        self.words: list[str] = []       # full titles ending at this node


class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        node = self.root
        for ch in word.lower():
            node = node.children.setdefault(ch, TrieNode())
        node.words.append(word)

    def starts_with(self, prefix: str, limit: int = 10) -> list[str]:
        # 1) walk down to the prefix node — O(len(prefix))
        node = self.root
        for ch in prefix.lower():
            if ch not in node.children:
                return []
            node = node.children[ch]
        # 2) DFS below it, collecting complete words until limit
        out: list[str] = []
        stack = [node]
        while stack and len(out) < limit:
            n = stack.pop()
            out.extend(n.words[: limit - len(out)])
            stack.extend(n.children.values())
        return out
