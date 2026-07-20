"use client";
import { useEffect, useRef, useState } from "react";
import { revealChildren } from "../lib/anim";
import { getJSON } from "../lib/api";
import { DAG_SVG, TOPIC_TO_NODE } from "./dagSvg";

const GOALS = ["dynamic programming", "sliding window", "shortest path", "backtracking", "greedy", "union find"];
const IDLE = "press play — only ancestors of the goal enter the sort";

export default function PathViz() {
  const root = useRef(null);
  const dagBox = useRef(null);
  const [goal, setGoal] = useState(GOALS[0]);
  const [status, setStatus] = useState(IDLE);
  const [running, setRunning] = useState(false);

  useEffect(() => { revealChildren(root.current); }, []);

  function resetDag() {
    const svg = dagBox.current?.querySelector("#dag");
    if (!svg) return;
    svg.querySelectorAll("g[id^='n-']").forEach((g) => {
      g.setAttribute("opacity", "1");
      const rect = g.querySelector("rect");
      const isDp = g.id === "n-dp";
      rect.setAttribute("stroke", isDp ? "rgba(95,220,138,.45)" : "rgba(255,255,255,.18)");
      rect.setAttribute("fill", isDp ? "rgba(95,220,138,.08)" : "rgba(255,255,255,.05)");
      const ord = g.querySelector(".ord");
      if (ord) ord.setAttribute("opacity", "0");
      const num = ord?.querySelector("text");
      if (num) num.textContent = "";
    });
  }

  async function run() {
    if (running) return;
    setRunning(true);
    resetDag();
    setStatus("querying backend · reverse DFS from goal · computing in_degree …");
    let path;
    try {
      path = (await getJSON(`/path?goal=${encodeURIComponent(goal)}`)).path;
    } catch (e) {
      setStatus(`⚠ ${e.message}`);
      setRunning(false);
      return;
    }
    const svg = dagBox.current?.querySelector("#dag");
    const litIds = new Set(path.map((t) => TOPIC_TO_NODE[t]).filter(Boolean));
    // dim everything that ISN'T an ancestor of the goal (pruning)
    svg?.querySelectorAll("g[id^='n-']").forEach((g) => {
      if (!litIds.has(g.id)) g.setAttribute("opacity", ".22");
    });
    // light nodes in Kahn order
    path.forEach((topic, i) => {
      setTimeout(() => {
        const g = svg?.querySelector(`#${TOPIC_TO_NODE[topic]}`);
        const last = i === path.length - 1;
        if (g) {
          const rect = g.querySelector("rect");
          rect.setAttribute("stroke", last ? "#5fdc8a" : "#6c8cff");
          rect.setAttribute("fill", last ? "rgba(95,220,138,.16)" : "rgba(108,140,255,.14)");
          const ord = g.querySelector(".ord");
          if (ord) {
            ord.setAttribute("opacity", "1");
            const num = ord.querySelector("text");
            if (num) num.textContent = String(i + 1);
          }
        }
        setStatus(last
          ? `✓ done — ${path.length} topics in dependency-safe order (rest pruned: not ancestors of ${goal})`
          : `pop “${topic}” → order[${i}] · decrement in_degree of its dependents`);
        if (last) setRunning(false);
      }, 430 * (i + 1));
    });
  }

  return (
    <section id="path" ref={root}>
      <div className="kicker" data-reveal="0">prerequisite DAG</div>
      <h2 data-reveal="1">Kahn&apos;s toposort, visualized.</h2>
      <p className="sub" data-reveal="2">
        The backend walks the prerequisite graph backwards from your goal, then emits
        topics in dependency order. Nodes that aren&apos;t ancestors never enter the sort.
      </p>
      <div data-reveal="3" style={{ display: "flex", gap: 10, margin: "22px 0", flexWrap: "wrap" }}>
        {GOALS.map((g) => (
          <button key={g} className={`pill ${g === goal ? "on" : ""}`}
            onClick={() => { setGoal(g); resetDag(); setStatus(IDLE); }}>{g}</button>
        ))}
        <button className="btn primary glow" onClick={run} disabled={running}>
          ▶ Run Kahn&apos;s toposort
        </button>
      </div>
      <div className="card" data-reveal="4" style={{ overflowX: "auto" }}>
        <div ref={dagBox} dangerouslySetInnerHTML={{ __html: DAG_SVG }} />
        <div className="mono" style={{ fontSize: 12.5, color: "var(--blue-soft)", marginTop: 10, minHeight: 18 }}>
          {status}
        </div>
      </div>
    </section>
  );
}
