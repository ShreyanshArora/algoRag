"use client";
import { useState } from "react";
import { getJSON } from "../lib/api";

const GOALS = ["dynamic programming", "sliding window", "shortest path", "backtracking", "greedy", "union find"];

export default function PathViz() {
  const [goal, setGoal] = useState(GOALS[0]);
  const [path, setPath] = useState([]);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function run() {
    setBusy(true); setErr(""); setPath([]); setShown(0);
    try {
      const r = await getJSON(`/path?goal=${encodeURIComponent(goal)}`);
      setPath(r.path);
      // reveal one node at a time — Kahn's algorithm, visualized
      r.path.forEach((_, i) => setTimeout(() => setShown(i + 1), 350 * (i + 1)));
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <section id="path">
      <div className="kicker">prerequisite DAG</div>
      <h2>Kahn&apos;s toposort, visualized.</h2>
      <p className="sub">
        Pick a goal — the backend walks the prerequisite graph backwards, then emits
        topics in dependency order. Each node appears only when its prerequisites are done.
      </p>
      <div style={{ display: "flex", gap: 10, margin: "22px 0", flexWrap: "wrap" }}>
        {GOALS.map((g) => (
          <button key={g} className={`btn ${g === goal ? "active" : ""}`} onClick={() => setGoal(g)}>{g}</button>
        ))}
        <button className="btn primary" onClick={run} disabled={busy}>▶ Run Kahn&apos;s toposort</button>
      </div>
      {err && <p className="mono" style={{ color: "var(--pink)" }}>⚠ {err}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", minHeight: 52 }}>
        {path.slice(0, shown).map((t, i) => (
          <span key={t} style={{ display: "flex", alignItems: "center", gap: 10 }} className="rise">
            <span className="card mono" style={{
              padding: "9px 15px", fontSize: 13,
              borderColor: i === path.length - 1 ? "var(--purple)" : "var(--line)",
              color: i === path.length - 1 ? "var(--purple)" : "var(--text)",
            }}>{t}</span>
            {i < shown - 1 && <span style={{ color: "var(--dim)" }}>→</span>}
          </span>
        ))}
      </div>
    </section>
  );
}
