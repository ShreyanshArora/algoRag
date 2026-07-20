"use client";
import { useEffect, useRef, useState } from "react";
import { countUp, gsap, revealChildren } from "../lib/anim";
import { getJSON } from "../lib/api";

const DIFF_COLOR = { Easy: "var(--green)", Medium: "#fbbf24", Hard: "#f87171" };

export default function Dsa() {
  const root = useRef(null);
  const ring = useRef(null);
  const [prefix, setPrefix] = useState("");
  const [sugg, setSugg] = useState([]);
  const [recs, setRecs] = useState([]);
  const [topic, setTopic] = useState("array");
  const [diff, setDiff] = useState("Medium");
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    revealChildren(root.current);
    getJSON("/health").then(setHealth).catch(() => {});
  }, []);

  // counters + LRU ring animate once real numbers arrive
  useEffect(() => {
    if (health) countUp(root.current);
  }, [health]);

  useEffect(() => {
    if (!stats || !ring.current) return;
    const C = 2 * Math.PI * 50; // r=50
    gsap.fromTo(ring.current,
      { strokeDashoffset: C },
      { strokeDashoffset: C * (1 - (stats.hit_rate || 0)), duration: 1.2, ease: "expo.out" });
  }, [stats]);

  // trie autocomplete on keystroke
  useEffect(() => {
    if (!prefix) return setSugg([]);
    const t = setTimeout(async () => {
      try { setSugg((await getJSON(`/autocomplete?prefix=${encodeURIComponent(prefix)}&limit=8`)).suggestions); }
      catch { setSugg([]); }
    }, 110);
    return () => clearTimeout(t);
  }, [prefix]);

  async function loadRecs() {
    try { setRecs((await getJSON(`/recommend?topic=${encodeURIComponent(topic)}&difficulty=${diff}&k=8`)).results); }
    catch { setRecs([]); }
  }
  async function loadStats() {
    try { setStats(await getJSON("/cache/stats")); } catch { setStats(null); }
  }

  return (
    <section id="dsa" ref={root}>
      <div className="kicker" data-reveal="0">dsa in production</div>
      <h2 data-reveal="1">LeetCode answers, running the product.</h2>

      {/* live corpus counters */}
      <div data-reveal="2" style={{ display: "flex", gap: 46, margin: "10px 0 30px", flexWrap: "wrap" }}>
        {[["problems indexed", health?.problems], ["chunks embedded", health?.chunks], ["dims per vector", 384]].map(([label, v]) => (
          <div key={label}>
            <div className="mono grad" data-count={v ?? 0}
              style={{ fontSize: 40, fontWeight: 700 }}>0</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--dim)", letterSpacing: ".1em", textTransform: "uppercase" }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
        <div className="card" data-reveal="3">
          <div className="mono" style={{ color: "var(--blue-soft)", marginBottom: 10 }}>Trie · autocomplete · O(len(prefix))</div>
          <input className="input" value={prefix} onChange={(e) => setPrefix(e.target.value)}
            placeholder="type: two…  dyn…  merge…" />
          <div style={{ marginTop: 12, minHeight: 120 }}>
            {sugg.map((s, i) => (
              <div key={s} className="rise" style={{
                fontSize: 13.5, padding: "7px 10px", borderRadius: 8, animationDelay: `${i * 0.03}s`,
                background: "rgba(255,255,255,.03)", marginBottom: 4,
              }}>{s}</div>
            ))}
          </div>
        </div>

        <div className="card" data-reveal="4">
          <div className="mono" style={{ color: "var(--purple)", marginBottom: 10 }}>MinHeap · Top-K · O(n log k)</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
            {["array", "dynamic programming", "graph", "tree"].map((t) => (
              <button key={t} className={`pill ${t === topic ? "on" : ""}`}
                style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => setTopic(t)}>{t}</button>
            ))}
            {["Easy", "Medium", "Hard"].map((d) => (
              <button key={d} className={`pill ${d === diff ? "on" : ""}`}
                style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => setDiff(d)}>{d}</button>
            ))}
            <button className="btn primary" style={{ padding: "5px 14px", fontSize: 12 }} onClick={loadRecs}>Go</button>
          </div>
          <div style={{ minHeight: 120 }}>
            {recs.map((r, i) => (
              <div key={r.slug} className="rise" style={{
                display: "flex", justifyContent: "space-between", fontSize: 13.5,
                padding: "7px 10px", borderRadius: 8, background: "rgba(255,255,255,.03)",
                marginBottom: 4, animationDelay: `${i * 0.05}s`,
              }}>
                <span>{r.title}</span>
                <span className="mono" style={{ fontSize: 11, color: DIFF_COLOR[r.difficulty] || "var(--dim)" }}>{r.difficulty}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card" data-reveal="5">
          <div className="mono" style={{ color: "var(--green)", marginBottom: 10 }}>LRU · embedding cache · O(1)</div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width="120" height="120" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" stroke="rgba(255,255,255,.08)" strokeWidth="10" fill="none" />
              <circle ref={ring} cx="60" cy="60" r="50" stroke="var(--green)" strokeWidth="10" fill="none"
                strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50}
                transform="rotate(-90 60 60)" />
              <text x="60" y="66" textAnchor="middle" fill="var(--text)" fontSize="20" fontWeight="700"
                fontFamily="var(--mono)">{stats ? `${Math.round((stats.hit_rate || 0) * 100)}%` : "—"}</text>
            </svg>
            <div style={{ flex: 1 }}>
              <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.55, margin: "0 0 10px" }}>
                Hand-rolled hashmap + doubly-linked list in front of the embedder.
                Repeat any query above, then:
              </p>
              <button className="btn" onClick={loadStats}>refresh hit rate</button>
              {stats && (
                <div className="mono" style={{ fontSize: 11.5, color: "var(--dim)", marginTop: 8 }}>
                  {stats.hits} hits · {stats.misses} misses · {stats.size}/{stats.capacity}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
