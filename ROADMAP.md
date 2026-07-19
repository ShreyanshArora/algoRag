# AlgoRAG — AI-Powered DSA Learning Platform

**One project that covers: RAG, IR, embeddings, pgvector, LLMs/GenAI, classic DSA in production, ML evaluation, and system design.**

## The Pitch (refined resume line)

> Built an AI-powered DSA learning platform with a hybrid RAG pipeline (dense pgvector + BM25 sparse retrieval fused via Reciprocal Rank Fusion, cross-encoder reranking, knowledge-graph expansion) over 2,000+ LeetCode-style problems; served grounded explanations and progressive hints via a locally-hosted LLM (Ollama); engineered Trie autocomplete, heap-based Top-K recommendations, topological-sort learning paths, and LRU caching; evaluated retrieval with Recall@K/MRR and answer faithfulness.

## Architecture

```
                        ┌─────────────────────────────┐
  Problem dataset ──►   │  INGESTION PIPELINE          │
  (LeetCode-style)      │  clean → chunk → embed       │
                        │  → build BM25 → build graph  │
                        └──────────┬──────────────────┘
                                   ▼
                   ┌───────────────────────────────┐
                   │  Postgres + pgvector           │
                   │  problems, chunks, embeddings, │
                   │  topic graph (edges table)     │
                   └───────┬───────────────────────┘
                           ▼
   User query ──► ┌──────────────────────────────────────────┐
                  │  HYBRID RETRIEVAL                         │
                  │  1. dense: pgvector cosine (HNSW index)   │
                  │  2. sparse: BM25 (rank_bm25 / tsvector)   │
                  │  3. fuse: Reciprocal Rank Fusion          │
                  │  4. rerank: cross-encoder (top-50 → top-5)│
                  │  5. expand: graph hop (related topics)    │
                  └───────────────┬──────────────────────────┘
                                  ▼
                  ┌──────────────────────────────────┐
                  │  GENERATION (Ollama, streaming)   │
                  │  grounded explain / hint / quiz   │
                  └───────────────┬──────────────────┘
                                  ▼
                  ┌──────────────────────────────────┐
                  │  FastAPI  +  frontend             │
                  │  Trie autocomplete │ heap Top-K   │
                  │  topo-sort paths   │ LRU cache    │
                  └──────────────────────────────────┘
```

## Why each piece exists (what you learn)

| Component | Industry concept you learn |
|---|---|
| pgvector + HNSW | Vector DBs, ANN search, embedding storage at scale |
| sentence-transformers | Transformer embeddings, semantic similarity |
| BM25 | Classic IR — still what powers half of "AI search" |
| RRF fusion | How real hybrid search (e.g. Azure AI Search) combines signals |
| Cross-encoder rerank | Two-stage retrieval, precision vs. recall tradeoff |
| Topic knowledge graph | Graph RAG, prerequisite modeling |
| Ollama + prompt design | LLM serving, grounding, hallucination control, streaming |
| Trie / heap / topo sort / LRU | DSA applied to real product features, not toy problems |
| Recall@K, MRR, faithfulness | ML evaluation — the thing most candidates can't talk about |

## Phases

**Phase 0 — Environment (day 1)**
Docker Compose: Postgres + pgvector. Install Ollama, pull a small model (`llama3.2:3b` or `qwen2.5:3b`). FastAPI hello-world.

**Phase 1 — Data + Ingestion**
Get a LeetCode-style dataset (HuggingFace has several open ones). Schema: `problems`, `chunks`, `topic_edges`. Ingestion script: clean → chunk → embed with `all-MiniLM-L6-v2` → insert. Build HNSW index.
*Learn: embeddings, chunking strategy, vector indexing.*

**Phase 2 — Hybrid Retrieval**
Dense search endpoint → add BM25 → RRF fusion → cross-encoder reranker (`ms-marco-MiniLM`). Compare each stage's results side by side.
*Learn: IR, why hybrid beats either alone, two-stage ranking.*

**Phase 3 — RAG Generation**
Ollama client, prompt templates (explain / progressive hints / "why is my approach wrong"), context assembly from retrieved chunks, streaming responses, citations back to source problems.
*Learn: grounding, prompt engineering, context-window budgeting.*

**Phase 4 — DSA Features**
- Trie: instant autocomplete over problem titles/topics
- Max-heap: Top-K recommended problems by a personalized score
- Graph: topic prerequisite DAG → topological sort → "learning path to master DP"
- LRU cache: query-embedding and retrieval-result cache (implement it yourself, then compare to `functools.lru_cache`)
*Learn: the resume bullets become real, defensible code.*

**Phase 5 — Evaluation + Observability**
Small gold set of (query → relevant problem) pairs. Compute Recall@5, MRR for dense-only vs hybrid vs reranked. LLM-as-judge faithfulness check. Log latency per pipeline stage.
*Learn: how to prove your RAG is good — top interview differentiator.*

**Phase 6 — Frontend + Polish**
Simple React/Next.js UI: search box (trie autocomplete), problem view with AI explain/hint buttons, learning-path visualizer. README with architecture diagram. Deploy (Railway/Fly.io) or demo video.

## Repo layout

```
dsa-rag/
├── docker-compose.yml
├── requirements.txt
├── app/
│   ├── main.py              # FastAPI entrypoint
│   ├── config.py
│   ├── db.py                # pg connection + schema
│   ├── ingest/              # Phase 1
│   ├── retrieval/           # Phase 2: dense, bm25, fusion, rerank
│   ├── generation/          # Phase 3: ollama client, prompts
│   ├── dsa/                 # Phase 4: trie, heap, graph, lru
│   └── eval/                # Phase 5
├── data/
└── frontend/                # Phase 6
```
