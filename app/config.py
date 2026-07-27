from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://algorag:algorag@localhost:5433/algorag"
    embed_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embed_dim: int = 384
    rerank_model: str = "cross-encoder/ms-marco-MiniLM-L-6-v2"
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2:3b"

    # LLM provider switch: "ollama" (dev, local) or "azure" (prod)
    llm_provider: str = "ollama"

    # Azure OpenAI (only needed when llm_provider="azure")
    azure_openai_endpoint: str = ""
    azure_openai_api_key: str = ""
    azure_openai_deployment: str = "gpt-4o-mini"
    azure_openai_api_version: str = "2024-08-01-preview"

    class Config:
        env_file = ".env"


settings = Settings()
