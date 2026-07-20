"""The gold set: queries where WE know the right answer.

Each entry: (query, expected problem slug). Queries are written the way a
student would actually phrase them — paraphrased, no title words — because
that's what retrieval must survive. Easy queries that quote the title
teach us nothing.

15 is small but honest. Real teams start exactly like this and grow it
with every retrieval bug they find (a failed query = a new gold row).
"""

GOLD: list[tuple[str, str]] = [
    ("find pair of numbers adding up to a target value", "two-sum"),
    ("longest stretch of text without any repeated letters", "longest-substring-without-repeating-characters"),
    ("how much water can be collected between bars after raining", "trapping-rain-water"),
    ("check if opening and closing brackets are balanced", "valid-parentheses"),
    ("merge two already ordered linked lists into one", "merge-two-sorted-lists"),
    ("best day to buy and later sell for maximum profit", "best-time-to-buy-and-sell-stock"),
    ("count distinct ways to climb steps taking one or two at a time", "climbing-stairs"),
    ("fewest coins needed to reach an amount", "coin-change"),
    ("can you finish all courses given prerequisite pairs", "course-schedule"),
    ("contiguous subarray with the largest sum", "maximum-subarray"),
    ("rotate a square matrix by 90 degrees in place", "rotate-image"),
    ("k most frequently occurring elements", "top-k-frequent-elements"),
    ("search a value in a sorted array that was rotated", "search-in-rotated-sorted-array"),
    ("three numbers that sum to zero", "3sum"),
    ("product of every element except the one at each index", "product-of-array-except-self"),
]
