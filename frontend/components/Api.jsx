const ENDPOINTS = [
  ["GET /health", "row counts, liveness"],
  ["GET /search?q=&mode=", "one retrieval mode"],
  ["GET /search/compare?q=", "all four, side by side"],
  ["GET /ask?q=&mode=&level=", "grounded RAG answer + citations"],
  ["GET /ask/stream?q=", "same, token-by-token SSE"],
  ["GET /agent?q=&session_id=", "LangGraph router + memory"],
  ["GET /autocomplete?prefix=", "trie, O(len(prefix))"],
  ["GET /recommend?topic=&difficulty=", "heap top-k"],
  ["GET /path?goal=", "Kahn's toposort"],
  ["GET /cache/stats", "hand-rolled LRU hit rate"],
];

export default function Api() {
  return (
    <section id="api" style={{ paddingBottom: 120 }}>
      <div className="kicker">the surface</div>
      <h2>Ten endpoints. Zero filler.</h2>
      <div className="card" style={{ padding: 0, overflow: "hidden", marginTop: 26 }}>
        {ENDPOINTS.map(([sig, desc], i) => (
          <div key={sig} style={{
            display: "flex", justifyContent: "space-between", gap: 20, padding: "13px 20px",
            borderTop: i ? "1px solid var(--line)" : "none", fontSize: 13.5,
          }}>
            <span className="mono" style={{ color: "var(--blue-soft)" }}>{sig}</span>
            <span style={{ color: "var(--dim)" }}>{desc}</span>
          </div>
        ))}
      </div>
      <p className="mono" style={{ color: "var(--dim)", fontSize: 12, marginTop: 30, textAlign: "center" }}>
        AlgoRAG — FastAPI · pgvector · BM25 · RRF · cross-encoder · Ollama · LangGraph
      </p>
    </section>
  );
}
