"use client";
import { useEffect, useRef } from "react";
import { revealChildren } from "../lib/anim";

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
  const root = useRef(null);
  useEffect(() => { revealChildren(root.current); }, []);
  return (
    <section id="api" ref={root} style={{ paddingBottom: 120 }}>
      <div className="kicker" data-reveal="0">the surface</div>
      <h2 data-reveal="1">Ten endpoints. Zero filler.</h2>
      <div className="card" data-reveal="2" style={{ padding: 0, overflow: "hidden", marginTop: 26 }}>
        {ENDPOINTS.map(([sig, desc], i) => (
          <div key={sig} data-reveal={3 + i * 0.5} style={{
            display: "flex", justifyContent: "space-between", gap: 20, padding: "13px 20px",
            borderTop: i ? "1px solid var(--line)" : "none", fontSize: 13.5,
          }}>
            <span className="mono" style={{ color: "var(--blue-soft)" }}>{sig}</span>
            <span style={{ color: "var(--dim)" }}>{desc}</span>
          </div>
        ))}
      </div>
      <p className="mono" data-reveal="4" style={{ color: "var(--dim)", fontSize: 12, marginTop: 30, textAlign: "center" }}>
        AlgoRAG — FastAPI · pgvector · BM25 · RRF · cross-encoder · Ollama · LangGraph
      </p>
    </section>
  );
}
