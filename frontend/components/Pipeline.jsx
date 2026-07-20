"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "../lib/anim";

const SCENES = [
  {
    tag: "STAGE 01 — EMBED THE QUERY",
    title: <>“find pair of numbers adding to target” <span className="grad">→ 384 floats</span></>,
    body: "MiniLM reads the query once and emits a point in 384-dimensional space. Similar meaning = nearby points. No keywords involved — pure geometry.",
    code: "[-0.031, 0.117, 0.284, …, -0.096]  ·  L2-normalized · cosine ≡ dot",
  },
  {
    tag: "STAGE 02 — DENSE ∥ SPARSE",
    title: <>Two searches run. <span className="grad">Each fails differently.</span></>,
    body: "pgvector walks the HNSW graph toward the query point — finds Two Sum with zero shared words. BM25 counts rare keywords — gets fooled by the literal word “target”. Neither is enough alone.",
    code: "dense:  Two Sum 0.712 · 3Sum 0.648    sparse:  Target Sum 13.2 · Two Sum 7.9",
  },
  {
    tag: "STAGE 03 — RECIPROCAL RANK FUSION",
    title: <>Ranks only. <span className="grad">Agreement wins.</span></>,
    body: "score(d) = Σ 1/(60 + rank). Cosine ∈ [0,1] and BM25 ∈ [0,∞) can't be averaged — so RRF ignores scores entirely. A doc ranked well in both lists beats a doc ranked #1 in one.",
    code: "Two Sum: 1/(60+1) + 1/(60+5) = 0.0331  ← new #1",
  },
  {
    tag: "STAGE 04 — CROSS-ENCODER RERANK",
    title: <>Query × chunk, <span className="grad">read together.</span></>,
    body: "The cross-encoder feeds query and document through the transformer as one input — every attention layer compares them word-by-word. Too slow for 7,000 chunks, perfect for the fused top-50.",
    code: "Two Sum 0.981 · Two Sum II 0.874 · 3Sum 0.752  →  top-5 to the LLM",
  },
];

export default function Pipeline() {
  const wrap = useRef(null);
  const [stage, setStage] = useState(-1);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: wrap.current,
      start: "top top",
      end: "+=300%",          // 4 scenes over 3 extra viewport-heights
      pin: true,
      scrub: true,
      onUpdate: (self) => {
        setProgress(self.progress);
        setStage(Math.min(3, Math.floor(self.progress * 4)));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <div id="pipeline" ref={wrap} style={{ position: "relative", height: "100vh" }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "96px 32px 0", width: "100%" }}>
          <div className="kicker">the retrieval pipeline · scroll to advance</div>
          <h2 style={{ margin: "10px 0 0" }}>One query. Four stages.</h2>
          {/* progress rail */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18 }}>
            <div style={{ flex: 1, height: 2, background: "rgba(255,255,255,.08)", borderRadius: 2 }}>
              <div style={{
                height: "100%", width: `${progress * 100}%`, borderRadius: 2,
                background: "linear-gradient(90deg,var(--blue),var(--purple),var(--pink))",
              }} />
            </div>
            {SCENES.map((_, i) => (
              <span key={i} className="mono" style={{
                fontSize: 11, color: i <= stage ? "var(--blue-soft)" : "var(--dim)", transition: "color .3s",
              }}>0{i + 1}</span>
            ))}
          </div>
        </div>
        <div style={{ position: "relative", flex: 1 }}>
          {SCENES.map((s, i) => (
            <div key={i} className={`pl-scene ${i === stage ? "on" : i < stage ? "past" : ""}`}>
              <div className="kicker">{s.tag}</div>
              <div style={{ fontSize: "clamp(26px,3.4vw,44px)", fontWeight: 700, letterSpacing: "-.03em", maxWidth: 780 }}>
                {s.title}
              </div>
              <p className="sub" style={{ margin: 0, maxWidth: 620 }}>{s.body}</p>
              <div className="card mono" style={{ fontSize: 12.5, color: "var(--blue-soft)", padding: "12px 18px" }}>
                {s.code}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
