# AlgoRAG

**An AI-powered DSA learning platform** — hybrid RAG over 2,300 real LeetCode problems, a LangGraph mentor agent with session memory, and hand-rolled data structures running as production features. Local-first: the whole stack runs on a laptop, no API keys.

![stack](https://img.shields.io/badge/FastAPI-pgvector-blue) ![stack](https://img.shields.io/badge/LangGraph-Ollama-purple) ![ci](https://img.shields.io/badge/CI-eval--gated-green)

## Why this isn't another PDF chatbot

- **Retrieval is hand-rolled, then measured.** Dense (MiniLM → pgvector HNSW) ∥ sparse (BM25) → Reciprocal Rank Fusion → cross-encoder rerank. No framework retrievers; every stage is ~50 readable lines and its lift shows up in the eval table below.
- **The agent routes, the tools work.** A LangGraph state machine classifies intent (explain / hint / recommend / path) and calls the pipeline as tools. Ask for a hint twice — the checkpointer remembers and escalates level 1 → 2 → 3.
- **The DSA on the resume ships in the product.** Trie → autocomplete (O(prefix)); hand-rolled min-heap → Top-K recommendations (O(n log k)); prerequisite DAG + Kahn's toposort → learning paths; LRU (hashmap + doubly-linked list) → embedding cache.
- **Eval-gated CI.** Every push runs unit tests; main runs the full retrieval eval against a live pgvector service — Recall@5 below threshold fails the build.
- **LLM-assisted knowledge graph.** The LLM proposes prerequisite edges, our own toposort rejects cycles, a human approves survivors (`app/ingest/kg.py`).

## Retrieval evaluation (15-query paraphrased gold set)

Reproduce with `python -m app.eval.run`.

| mode   | Recall@5 |   MRR | p50 ms |
|--------|---------:|------:|-------:|
| dense  |     0.73 | 0.528 |     28 |
| sparse |     0.53 | 0.369 |      2 |
| hybrid |     0.80 | 0.488 |     18 |
| rerank |     0.93 | 0.741 |    314 |

Each stage earns its keep: fusing sparse+dense lifts Recall@5 from 0.73 to 0.80,
and the cross-encoder rerank pushes it to 0.93 with MRR 0.741 (the right problem
is usually #1) — paid for with latency (~300 ms vs 28 ms). Classic
retrieve-then-rerank tradeoff.

## Quickstart

```bash
# 1. infra: Postgres+pgvector (docker) and Ollama
docker compose up -d
ollama pull llama3.2:3b

# 2. backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.ingest.run            # download → chunk → embed → index (~10 min CPU)
python -m app.ingest.topics         # backfill topic tags (slug join)
uvicorn app.main:app --reload       # http://localhost:8000/docs

# 3. frontend
cd frontend && npm install && npm run dev   # http://localhost:3000

# 4. prove it works
python -m app.eval.run --verbose
pytest tests/ -q
```

## Architecture

```
Next.js (GSAP) ──► FastAPI ──► LangGraph agent ──► router
                                   │ explain/hint      │ recommend/path
                                   ▼                   ▼
                     hybrid retrieval (dense∥BM25     DSA features
                     → RRF → cross-encoder rerank)    (trie·heap·toposort·LRU)
                                   │                   │
                                   ▼                   │
                     Postgres + pgvector (HNSW) ◄──────┘
                                   │
                                   ▼
                     Ollama (grounded prompts, citations, SSE)
```

Full design rationale: [`DESIGN.md`](DESIGN.md) · build phases: [`ROADMAP.md`](ROADMAP.md)

## Repo map

```
app/ingest/      dataset → chunks → embeddings → pgvector (+ topic backfill, LLM-KG)
app/retrieval/   dense.py · sparse.py · fusion.py · rerank.py · search.py
app/generation/  ollama client · prompt templates · RAG assembly
app/agent/       LangGraph state machine (router, tools, memory)
app/dsa/         trie · minheap · toposort · LRU — hand-rolled, unit-tested
app/eval/        gold set · Recall@K / MRR runner (CI gate)
frontend/        Next.js + GSAP scroll experience
tests/           pure-logic unit tests (no infra needed)
```
