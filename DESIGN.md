# AlgoRAG v2 — Design Document

**Goal:** one project that (a) survives a FAANG resume screen by hitting every in-demand keyword, and (b) survives a FAANG interview because you built the core yourself and can defend every decision.

## Design principle

> **Hand-roll the core, orchestrate with industry frameworks.**
> Frameworks (LangChain/LangGraph) are what job posts list. Hand-rolled internals (retrieval, DSA, eval) are what interviewers respect. This project does both: your custom hybrid retrieval pipeline becomes a *tool* that a LangGraph agent calls.

## What the market wants (researched July 2026) → where it appears here

| In-demand skill | Where it lives in AlgoRAG |
|---|---|
| Python, FastAPI, REST | Backend API |
| Vector DB (pgvector; interface swappable to Qdrant/Pinecone) | `VectorStore` abstraction, pgvector primary |
| Embeddings, chunking strategies | Ingestion pipeline (sentence-transformers) |
| Hybrid search + reranking | Hand-rolled: dense + BM25 + RRF + cross-encoder |
| Graph RAG | Topic prerequisite knowledge graph |
| **LangGraph agents** (the #1 2026 keyword) | Mentor Agent: state machine that routes queries to tools |
| LangChain | Interop layer: prompts, tool wrappers, memory |
| LLMs: local + API | Ollama primary, provider abstraction for Claude/OpenAI |
| Prompt engineering | Explain / progressive-hint / socratic-quiz templates |
| **RAGAS / evaluation** | Retrieval metrics (Recall@K, MRR) + RAGAS faithfulness/relevancy |
| **Observability (LangSmith or Langfuse)** | Langfuse (self-hosted, free) tracing every pipeline stage |
| LLMOps / deployment | Docker Compose, GitHub Actions CI, deploy to Fly.io/Railway |
| Fine-tuning (stretch) | LoRA fine-tune a 3B model on hint-generation style |
| **MCP** (Model Context Protocol) | Expose platform as an MCP server — very current, few candidates have this |
| DSA (mandatory) | Trie, heap Top-K, topo-sort learning paths, LRU cache — as real features |
| **SQL (hand-written, no ORM)** | Joins vector-results×user-history, window functions for analytics, recursive CTE for prerequisite graph |
| **Cloud: Azure** | Container Apps + Container Registry + Azure Database for PostgreSQL; Azure OpenAI via existing provider abstraction |
| **CI/CD (GitHub Actions)** | lint → tests → eval gate → Docker build → auto-deploy to Azure on merge |
| **Redis** | L2 distributed cache above hand-rolled L1 LRU; API rate limiting |
| **Auth (JWT)** | Login → per-user attempt history → powers personalization |

## Architecture v2

```
                         ┌────────────────────────────────────────┐
 User (Next.js UI) ────► │  FastAPI  (REST + SSE streaming)        │
                         └────────────────┬───────────────────────┘
                                          ▼
                         ┌────────────────────────────────────────┐
                         │  MENTOR AGENT (LangGraph state machine) │
                         │  router node → decides intent:          │
                         │   explain | hint | quiz | recommend |   │
                         │   learning-path | code-review           │
                         └───┬──────────┬──────────┬──────────────┘
                     tool calls│         │          │
          ┌────────────────────▼──┐  ┌───▼──────┐  ┌▼─────────────────┐
          │ RETRIEVAL TOOL         │  │ DSA TOOLS │  │ LLM PROVIDER     │
          │ (hand-rolled, yours)   │  │ Trie      │  │ Ollama local     │
          │ dense (pgvector HNSW)  │  │ Heap TopK │  │ or Claude/OpenAI │
          │ + BM25 → RRF fusion    │  │ TopoSort  │  │ (swappable)      │
          │ → cross-encoder rerank │  │ LRU cache │  └──────────────────┘
          │ → graph expansion      │  └───────────┘
          └───────────┬───────────┘
                      ▼
          ┌───────────────────────┐     ┌──────────────────────────┐
          │ Postgres + pgvector    │     │ OBSERVABILITY: Langfuse   │
          │ problems, chunks,      │     │ traces, latency, cost     │
          │ topic graph, users,    │     ├──────────────────────────┤
          │ attempt history        │     │ EVAL: RAGAS + Recall@K,   │
          └───────────────────────┘     │ MRR, CI eval gate          │
                                        └──────────────────────────┘
```

## The killer feature set (what makes it not another PDF-chatbot)

1. **Agentic mentor, not a chatbot.** LangGraph state machine with intent routing, tool use, conversation memory, and human-in-the-loop ("show me a weaker hint first"). Progressive hints: agent tracks how many hints you've had and escalates.
2. **Personalized learning paths.** Your attempt history + topic prerequisite DAG → topological sort → "your path to master DP", with heap-ranked next-problem recommendations (spaced-repetition-style scoring).
3. **Code review mode.** Paste your solution → agent retrieves the canonical approaches → grounded feedback on complexity and edge cases.
4. **Eval-gated CI.** Every PR runs the retrieval eval suite; if Recall@5 drops, CI fails. This is real LLMOps — almost no candidate projects have it.
5. **MCP server.** Anyone can plug AlgoRAG into Claude/Cursor as a tool. Demo: "Claude, ask my AlgoRAG what I should practice today."

## Interview talking points this design buys you

- *Why hybrid retrieval?* Show your eval numbers: dense-only vs +BM25 vs +rerank.
- *Why pgvector over Pinecone?* Data locality with relational data (joins with user history), no vendor lock-in; the `VectorStore` interface proves you know the alternatives.
- *Why LangGraph and not plain LangChain chains?* Explicit state, branching, retries, human-in-the-loop.
- *Where's the DSA?* Not in a toy folder — Trie serves autocomplete p50 <5ms, LRU cuts embedding calls ~60%, topo sort powers a shipped feature.
- *How do you know it works?* RAGAS + gold-set metrics + Langfuse traces, enforced in CI.

## Revised phases

| Phase | Deliverable | Key learnings |
|---|---|---|
| 0 | Docker, pgvector, Ollama, FastAPI health | environment |
| 1 | Dataset ingestion: chunk → embed → index | embeddings, chunking, HNSW |
| 2 | Hand-rolled hybrid retrieval + rerank + graph | IR, two-stage ranking, Graph RAG |
| 3 | Grounded generation, prompts, streaming, provider abstraction | prompt eng, grounding, SSE |
| 4 | DSA features: trie, heap, topo paths, LRU | DSA in production |
| 5 | **LangGraph Mentor Agent** wrapping 2–4 as tools + memory | agents, tool use, state machines |
| 6 | Eval (RAGAS + gold set) + Langfuse tracing + CI gate | LLMOps, evaluation |
| 7 | JWT auth, user history (hand-written SQL: window fns, recursive CTEs), Redis L2 cache | full-stack backend, SQL depth, caching tiers |
| 8 | Next.js frontend + MCP server | full-stack, MCP |
| 9 | **Azure deploy**: GitHub Actions → ACR → Container Apps + Azure Postgres; full CI/CD pipeline | cloud, DevOps, CI/CD |
| 10 (stretch) | LoRA fine-tune 3B hint model; Terraform IaC for the Azure setup | fine-tuning, IaC |

**Deliberately excluded (kitchen-sink defense, know why for interviews):** Kubernetes (Container Apps covers the story), Kafka (no real streaming use case), multi-cloud (one cloud deep > three shallow).

Order matters: **build raw first (1–4), frameworks after (5)** — so you learn internals before abstractions, and interviews reflect that.

## Tech stack summary

Python, FastAPI, PostgreSQL (hand-written SQL: window functions, recursive CTEs), pgvector (HNSW), sentence-transformers, rank-bm25, cross-encoder (ms-marco), LangGraph, LangChain, Ollama (llama3.2/qwen2.5) + Claude/OpenAI/Azure OpenAI adapter, RAGAS, Langfuse, Redis, JWT auth, Next.js, Docker, GitHub Actions CI/CD, Azure (Container Apps, ACR, Azure Database for PostgreSQL), MCP SDK, (stretch: PEFT/LoRA, Terraform).
