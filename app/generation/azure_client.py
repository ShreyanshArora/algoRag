"""Azure OpenAI provider — the production LLM adapter.

Same two-function shape as ollama_client.py:
    chat(messages)        -> str
    chat_stream(messages) -> Iterator[str]

That shared signature IS the provider abstraction. In dev we run Ollama
locally (no keys, no cost); in prod we point at Azure OpenAI. The RAG
pipeline, prompts, and agent don't change a line — they just call
`chat` / `chat_stream` and don't care who's behind them.

Azure OpenAI differs from vanilla OpenAI in three ways, all config:
- you talk to YOUR resource endpoint, not api.openai.com
- you address a DEPLOYMENT name you created in the portal, not a model id
- auth is an api-key + api-version

Env vars (set these on the Container App, never commit them):
    AZURE_OPENAI_ENDPOINT     https://<resource>.openai.azure.com
    AZURE_OPENAI_API_KEY      <key from the portal>
    AZURE_OPENAI_DEPLOYMENT   the deployment name (e.g. gpt-4o-mini)
    AZURE_OPENAI_API_VERSION  e.g. 2024-08-01-preview
"""
from collections.abc import Iterator

from openai import AzureOpenAI

from app.config import settings

_client: AzureOpenAI | None = None


def _get_client() -> AzureOpenAI:
    # Lazy singleton: don't build the client (or require the env vars)
    # until someone actually generates. Keeps dev-with-Ollama working
    # even when Azure vars are unset.
    global _client
    if _client is None:
        _client = AzureOpenAI(
            azure_endpoint=settings.azure_openai_endpoint,
            api_key=settings.azure_openai_api_key,
            api_version=settings.azure_openai_api_version,
        )
    return _client


def chat(messages: list[dict], temperature: float = 0.2) -> str:
    """Blocking call — returns the full response text."""
    resp = _get_client().chat.completions.create(
        model=settings.azure_openai_deployment,
        messages=messages,
        temperature=temperature,
        stream=False,
    )
    return resp.choices[0].message.content or ""


def chat_stream(messages: list[dict], temperature: float = 0.2) -> Iterator[str]:
    """Yields text pieces as the model generates them (SSE-friendly)."""
    stream = _get_client().chat.completions.create(
        model=settings.azure_openai_deployment,
        messages=messages,
        temperature=temperature,
        stream=True,
    )
    for chunk in stream:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta
        if delta and delta.content:
            yield delta.content
