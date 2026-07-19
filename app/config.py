from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://algorag:algorag@localhost:5433/algorag"
    embed_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embed_dim: int = 384
    rerank_model: str = "cross-encoder/ms-marco-MiniLM-L-6-v2"
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2:3b"

    class Config:
        env_file = ".env"


settings = Settings()
