"use client";
import { useState } from "react";
import { getJSON } from "../lib/api";

const MODES = ["dense", "sparse", "hybrid", "rerank"];

export default function Compare() {
  const [q, setQ] = useState("find pair of numbers adding up to target");
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function run() {
    setBusy(true); setErr("");
    try {
      setData(await getJSON(`/search/compare?q=${encodeURIComponent(q)}&k=5`));
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <section id="compare">
      <div className="kicker">side by side</div>
      <h2>Same query. Four answers.</h2>
      <div style={{ display: "flex", gap: 10, margin: "22px 0" }}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()} placeholder="ask about any DSA concept…" />
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? "…" : "Compare"}
        </button>
      </div>
      {err && <p className="mono" style={{ color: "var(--pink)" }}>⚠ {err}</p>}
      {data && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
          {MODES.map((m) => (
            <div key={m} className="card">
              <div className="mono" style={{ color: "var(--blue-soft)", marginBottom: 10 }}>{m}</div>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.8, color: "var(--muted)" }}>
                {(data.modes[m] || []).map((r, i) => (
                  <li key={i}><span style={{ color: "var(--text)" }}>{r.title}</span></li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
