"""RAG assembly: retrieve → build prompt → generate.

This ~30-line function is the entire 'RAG pipeline' that job posts
talk about. Everything else in the repo exists to make these lines good.
"""
from collections.abc import Iterator

from app.generation.ollama_client import chat, chat_stream
from app.generation.prompts import EXPLAIN, HINT, SYSTEM, build_context
from app.retrieval.search import search


def _messages(question: str, mode: str, level: int) -> tuple[list[dict], list[dict]]:
    # Use the full pipeline (hybrid + rerank) — generation quality is
    # capped by retrieval quality. Garbage context in, garbage answer out.
    results = search(question, mode="rerank", k=4)
    context = build_context(results)
    template = HINT if mode == "hint" else EXPLAIN
    prompt = template.format(context=context, question=question, level=level)
    messages = [
        {"role": "system", "content": SYSTEM},
        {"role": "user", "content": prompt},
    ]
    return messages, results


def answer(question: str, mode: str = "explain", level: int = 1) -> dict:
    messages, sources = _messages(question, mode, level)
    text = chat(messages)
    return {
        "answer": text,
        "sources": [{"n": i, "title": s["title"], "slug": s["slug"]}
                    for i, s in enumerate(sources, 1)],
    }


def answer_stream(question: str, mode: str = "explain", level: int = 1) -> Iterator[str]:
    messages, _ = _messages(question, mode, level)
    yield from chat_stream(messages)
