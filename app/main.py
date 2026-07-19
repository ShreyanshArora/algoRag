from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.db import get_conn
from app.generation.rag import answer, answer_stream
from app.retrieval.search import search

app = FastAPI(title="AlgoRAG", version="0.3.0")


@app.get("/health")
def health():
    with get_conn() as conn:
        n_p = conn.execute("SELECT count(*) FROM problems").fetchone()[0]
        n_c = conn.execute("SELECT count(*) FROM chunks").fetchone()[0]
    return {"status": "ok", "problems": n_p, "chunks": n_c}


@app.get("/search")
def search_endpoint(
    q: str = Query(..., min_length=2),
    mode: str = Query("rerank", pattern="^(dense|sparse|hybrid|rerank)$"),
    k: int = Query(5, ge=1, le=20),
):
    try:
        results = search(q, mode=mode, k=k)
    except ValueError as e:
        raise HTTPException(400, str(e))
    # trim chunks for readable JSON
    for r in results:
        r["chunk"] = r["chunk"][:200] + "..."
    return {"query": q, "mode": mode, "results": results}


@app.get("/search/compare")
def compare_endpoint(q: str = Query(..., min_length=2), k: int = 5):
    """Run all 4 modes on the same query — THE learning endpoint.

    Try: /search/compare?q=find pair of numbers adding to target
    and watch which modes surface Two Sum at rank 1.
    """
    out = {}
    for mode in ("dense", "sparse", "hybrid", "rerank"):
        out[mode] = [
            {"title": r["title"], "score": round(r["score"], 4)}
            for r in search(q, mode=mode, k=k)
        ]
    return {"query": q, "modes": out}


@app.get("/ask")
def ask(
    q: str = Query(..., min_length=2),
    mode: str = Query("explain", pattern="^(explain|hint)$"),
    level: int = Query(1, ge=1, le=3),
):
    """Full RAG: retrieve → grounded generation → answer + citations."""
    return answer(q, mode=mode, level=level)


@app.get("/ask/stream")
def ask_stream(
    q: str = Query(..., min_length=2),
    mode: str = Query("explain", pattern="^(explain|hint)$"),
    level: int = Query(1, ge=1, le=3),
):
    """Same, but as Server-Sent Events: each token arrives as it's generated.

    SSE format = lines of "data: <payload>\\n\\n". Browsers consume it
    natively with EventSource — no websockets needed for one-way streams.
    """
    def sse():
        for piece in answer_stream(q, mode=mode, level=level):
            yield f"data: {piece}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(sse(), media_type="text/event-stream")
