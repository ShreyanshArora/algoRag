"use client";
import { useEffect, useState } from "react";
import { getJSON } from "../lib/api";

export default function Dsa() {
  const [prefix, setPrefix] = useState("");
  const [sugg, setSugg] = useState([]);
  const [recs, setRecs] = useState([]);
  const [topic, setTopic] = useState("array");
  const [diff, setDiff] = useState("Medium");
  const [stats, setStats] = useState(null);

  // trie autocomplete — fires on every keystroke, THAT's the O(prefix) flex
  useEffect(() => {
    if (!prefix) return setSugg([]);
    const t = setTimeout(async () => {
      try { setSugg((await getJSON(`/autocomplete?prefix=${encodeURIComponent(prefix)}&limit=8`)).suggestions); }
      catch { setSugg([]); }
    }, 120);
    return () => clearTimeout(t);
  }, [prefix]);

  async function loadRecs() {
    try { setRecs((await getJSON(`/recommend?topic=${topic}&difficulty=${diff}&k=8`)).results); }
    catch { setRecs([]); }
  }
  async function loadStats() {
    try { setStats(await getJSON("/cache/stats")); } catch { setStats(null); }
  }

  return (
    <section id="dsa">
      <div className="kicker">dsa in production</div>
      <h2>LeetCode answers, running the product.</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16, marginTop: 30 }}>
        <div className="card">
          <div className="mono" style={{ color: "var(--blue-soft)", marginBottom: 10 }}>Trie · autocomplete</div>
          <input className="input" value={prefix} onChange={(e) => setPrefix(e.target.value)}
            placeholder="type: two…  dyn…  merge…" />
          <ul style={{ margin: "12px 0 0", paddingLeft: 18, fontSize: 13.5, lineHeight: 1.9, color: "var(--muted)" }}>
            {sugg.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
        <div className="card">
          <div className="mono" style={{ color: "var(--purple)", marginBottom: 10 }}>MinHeap · Top-K recommend</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            {["array", "dynamic programming", "graph", "tree"].map((t) => (
              <button key={t} className={`btn ${t === topic ? "active" : ""}`}
                style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => setTopic(t)}>{t}</button>
            ))}
            {["Easy", "Medium", "Hard"].map((d) => (
              <button key={d} className={`btn ${d === diff ? "active" : ""}`}
                style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => setDiff(d)}>{d}</button>
            ))}
            <button className="btn primary" style={{ padding: "5px 12px", fontSize: 12 }} onClick={loadRecs}>Go</button>
          </div>
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.9, color: "var(--muted)" }}>
            {recs.map((r) => <li key={r.slug}>{r.title} <span className="mono" style={{ fontSize: 11 }}>({r.difficulty})</span></li>)}
          </ol>
        </div>
        <div className="card">
          <div className="mono" style={{ color: "var(--green)", marginBottom: 10 }}>LRU · embedding cache</div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.6 }}>
            Hand-rolled hashmap + doubly-linked list in front of the embedding model.
            Repeat a query anywhere on this page, then refresh:
          </p>
          <button className="btn" onClick={loadStats}>refresh stats</button>
          {stats && (
            <pre className="stream" style={{ marginTop: 10 }}>
{`hits      ${stats.hits}
misses    ${stats.misses}
hit_rate  ${stats.hit_rate}
size      ${stats.size}/${stats.capacity}`}
            </pre>
          )}
        </div>
      </div>
    </section>
  );
}
