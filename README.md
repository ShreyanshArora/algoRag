# AlgoRAG

AI-powered DSA learning platform. Hybrid RAG (pgvector + BM25 + cross-encoder rerank + graph expansion) over LeetCode-style problems, with a local LLM via Ollama. See `ROADMAP.md` for the full plan.

## Setup (Phase 0)

```bash
# 1. Database (Postgres + pgvector on port 5433)
docker compose up -d

# 2. Python env
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 3. Create schema
python -m app.db

# 4. LLM (later, Phase 3)
# install ollama from https://ollama.com, then:
ollama pull llama3.2:3b

# 5. Run API
uvicorn app.main:app --reload
# check http://localhost:8000/health
```
