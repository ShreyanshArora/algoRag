"use client";
import { useState } from "react";
import { streamAsk } from "../lib/api";

const DEMO_Q = "how do I find two numbers in an array that sum to a target";

export default function Hero() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setText(""); setBusy(true);
    try {
      await streamAsk(DEMO_Q, (t) => setText((p) => p + t));
    } catch (e) {
      setText(`⚠ backend not reachable — is uvicorn + ollama running? (${e.message})`);
    } finally { setBusy(false); }
  }

  return (
    <section id="hero" style={{ paddingTop: 150, textAlign: "center" }}>
      <span className="badge rise">hybrid RAG · LangGraph agent · hand-rolled DSA</span>
      <h1 className="rise" style={{
        margin: "18px 0 0", fontWeight: 700, letterSpacing: "-.045em",
        fontSize: "clamp(56px,8.5vw,116px)", lineHeight: 1.02,
      }}>
        Retrieval,<br /><span className="grad">reranked.</span>
      </h1>
      <p className="sub rise" style={{ margin: "22px auto 30px", animationDelay: ".15s" }}>
        A DSA mentor grounded in 2,300 real problems. Dense + sparse retrieval,
        cross-encoder reranking, and an agent that remembers where you're stuck.
      </p>
      <div className="rise" style={{ display: "flex", gap: 12, justifyContent: "center", animationDelay: ".25s" }}>
        <a href="#pipeline" className="btn">Explore the pipeline</a>
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? "streaming…" : "Watch it answer live ↗"}
        </button>
      </div>
      {text !== "" && (
        <div className="card" style={{ margin: "34px auto 0", maxWidth: 720, textAlign: "left" }}>
          <div className="kicker" style={{ marginBottom: 10 }}>{DEMO_Q}</div>
          <pre className={`stream ${busy ? "cursor" : ""}`}>{text}</pre>
        </div>
      )}
    </section>
  );
}
