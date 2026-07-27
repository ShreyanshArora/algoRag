"""Provider switch: pick the LLM backend from config.

    LLM_PROVIDER=ollama   (default) -> local Ollama, no keys, dev
    LLM_PROVIDER=azure              -> Azure OpenAI, prod

Everything else imports `chat` / `chat_stream` FROM HERE, so swapping
providers is a single env var — the RAG pipeline and agent never know
which one they're talking to.
"""
from app.config import settings

if settings.llm_provider == "azure":
    from app.generation.azure_client import chat, chat_stream
else:
    from app.generation.ollama_client import chat, chat_stream

__all__ = ["chat", "chat_stream"]
