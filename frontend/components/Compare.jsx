"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { revealChildren } from "../lib/anim";
import { getJSON } from "../lib/api";

const MODES = ["dense", "sparse", "hybrid", "rerank"];
const CAPTIONS = {
  dense: "cosine over pgvector — meaning, not words",
  sparse: "BM25 — exact keywords, weighted by rarity",
  hybrid: "RRF: score = Σ 1/(60 + rank) — ranks only",
  rerank: "cross-encoder reads query × chunk together",
};
const ROW_H = 62;

export default function Compare() {
  const root = useRef(null);
  const [q, setQ] = useState("find pair of numbers adding up to target");
  const [data, setData] = useState(null);
  const [mode, setMode] = useState("rerank");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { revealChildren(root.current); }, []);

  async function run() {
    setBusy(true); setErr("");
    try { setData(await getJSON(`/search/compare?q=${encodeURIComponent(q)}&k=5`)); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  // union of titles across all modes → each gets ONE row that ANIMATES
  // to its rank position when the mode changes (FLIP, à la the mockup)
  const board = useMemo(() => {
    if (!data) return null;
    const titles = [...new Set(MODES.flatMap((m) => (data.modes[m] || []).map((r) => r.title)))];
    const list = data.modes[mode] || [];
    const max = Math.max(...list.map((r) => r.score), 1e-9);
    return titles.map((title) => {
      const idx = list.findIndex((r) => r.title === title);
      const inTop = idx >= 0;
      return {
        title,
        top: inTop ? idx * ROW_H : 400,
        opacity: inTop ? 1 : 0,
        rank: inTop ? idx + 1 : null,
        score: inTop ? list[idx].score : 0,
        bar: inTop ? Math.max(6, (list[idx].score / max) * 100) : 0,
        first: idx === 0,
      };
    });
  }, [data, mode]);

  return (
    <section id="compare" ref={root}>
      <div className="kicker" data-reveal="0">side by side</div>
      <h2 data-reveal="1">Same query. Four answers.</h2>
      <p className="sub" data-reveal="2">
        Run a real query through all four modes, then flip between them — watch the
        rows re-rank themselves. This is the comparison the whole project is built on.
      </p>
      <div data-reveal="3" style={{ display: "flex", gap: 10, margin: "24px 0 16px" }}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()} placeholder="ask about any DSA concept…" />
        <button className="btn primary" onClick={run} disabled={busy}>{busy ? "…" : "Run"}</button>
      </div>
      {err && <p className="mono" style={{ color: "var(--pink)" }}>⚠ {err}</p>}
      {board && (
        <>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
            {MODES.map((m) => (
              <button key={m} className={`pill ${m === mode ? "on" : ""}`} onClick={() => setMode(m)}>{m}</button>
            ))}
          </div>
          <div className="mono" style={{ fontSize: 12, color: "var(--dim)", margin: "6px 0 14px" }}>
            {"// "}{CAPTIONS[mode]}
          </div>
          <div className="rank-board">
            {board.map((r) => (
              <div key={r.title} className="rank-row" style={{
                top: r.top, opacity: r.opacity,
                background: r.first ? "linear-gradient(90deg,rgba(108,140,255,.14),rgba(176,107,255,.14))" : undefined,
                borderColor: r.first ? "rgba(140,120,255,.5)" : undefined,
              }}>
                <span className="mono" style={{ color: "var(--blue-soft)", width: 18, fontSize: 13 }}>{r.rank}</span>
                <span style={{ flex: 1, fontSize: 14.5 }}>{r.title}</span>
                <span className="mono" style={{ color: "var(--dim)", fontSize: 12 }}>{r.score.toFixed(4)}</span>
                <div className="bar" style={{ width: `${r.bar}%` }} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
