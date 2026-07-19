"""Thin HTTP client for Ollama.

Ollama runs at localhost:11434 and speaks a simple JSON chat protocol:
POST /api/chat  {"model": ..., "messages": [{"role": ..., "content": ...}]}

With "stream": true it responds with one JSON object PER LINE, each
carrying the next few tokens — we yield those as they arrive.

Note the shape of these two functions: (messages) -> text  and
(messages) -> iterator[text]. Any LLM provider fits this signature —
that's our provider abstraction. An Azure/Claude adapter later is just
another module with the same two functions.
"""
import json
from collections.abc import Iterator

import httpx

from app.config import settings

TIMEOUT = httpx.Timeout(120.0, connect=5.0)


def chat(messages: list[dict], temperature: float = 0.2) -> str:
    """Blocking call — returns the full response text."""
    r = httpx.post(
        f"{settings.ollama_url}/api/chat",
        json={
            "model": settings.ollama_model,
            "messages": messages,
            "stream": False,
            "options": {"temperature": temperature},
        },
        timeout=TIMEOUT,
    )
    r.raise_for_status()
    return r.json()["message"]["content"]


def chat_stream(messages: list[dict], temperature: float = 0.2) -> Iterator[str]:
    """Yields text pieces as the model generates them."""
    with httpx.stream(
        "POST",
        f"{settings.ollama_url}/api/chat",
        json={
            "model": settings.ollama_model,
            "messages": messages,
            "stream": True,
            "options": {"temperature": temperature},
        },
        timeout=TIMEOUT,
    ) as r:
        r.raise_for_status()
        for line in r.iter_lines():
            if not line:
                continue
            piece = json.loads(line)
            if content := piece.get("message", {}).get("content"):
                yield content
            if piece.get("done"):
                break
