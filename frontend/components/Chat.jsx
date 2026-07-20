"use client";
import { useEffect, useRef, useState } from "react";
import { revealChildren } from "../lib/anim";
import { getJSON } from "../lib/api";

const PRESETS = ["im stuck on two sum", "recommend medium array problems", "learning path for dynamic programming"];
const SESSION = "web-" + Math.random().toString(36).slice(2, 8);

export default function Chat() {
  const root = useRef(null);
  const scroller = useRef(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { revealChildren(root.current); }, []);
  useEffect(() => { scroller.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [msgs, busy]);

  /** type the bot reply out ~3 chars per tick — the mockup's typeOut() */
  function typeOut(full, meta) {
    setMsgs((m) => [...m, { role: "bot", text: "", ...meta }]);
    let i = 0;
    const iv = setInterval(() => {
      i = Math.min(full.length, i + 3);
      setMsgs((m) => {
        const out = m.slice();
        out[out.length - 1] = { ...out[out.length - 1], text: full.slice(0, i), done: i >= full.length };
        return out;
      });
      if (i >= full.length) clearInterval(iv);
    }, 16);
  }

  async function send(text) {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const r = await getJSON(`/agent?q=${encodeURIComponent(q)}&session_id=${SESSION}`);
      typeOut(r.answer, { intent: r.intent, sources: r.sources });
    } catch (e) {
      typeOut(`⚠ ${e.message}`, { intent: "error" });
    } finally { setBusy(false); }
  }

  return (
    <section id="agent" ref={root}>
      <div className="kicker" data-reveal="0">langgraph mentor</div>
      <h2 data-reveal="1">A mentor that remembers you&apos;re stuck.</h2>
      <p className="sub" data-reveal="2">
        Ask for a hint twice — the checkpointer remembers and escalates. Session{" "}
        <span className="mono chip">{SESSION}</span> owns its memory.
      </p>
      <div className="card" data-reveal="3" style={{ marginTop: 24, padding: 0, overflow: "hidden" }}>
        <div ref={scroller} style={{ height: 400, overflowY: "auto", padding: 20 }}>
          {msgs.length === 0 && (
            <div style={{ color: "var(--dim)", fontSize: 14, textAlign: "center", marginTop: 150 }}>
              Try a preset below — watch the router pick a different tool each time.
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} style={{ margin: "12px 0", display: "flex", flexDirection: "column",
              alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
              {m.intent && m.intent !== "error" && (
                <div className="mono" style={{ fontSize: 11, color: "var(--blue-soft)", marginBottom: 5 }}>
                  route → {m.intent}
                </div>
              )}
              <div style={{
                maxWidth: "85%", padding: "11px 15px", borderRadius: 14, fontSize: 14,
                lineHeight: 1.65, whiteSpace: "pre-wrap",
                background: m.role === "user"
                  ? "linear-gradient(100deg,rgba(108,140,255,.22),rgba(176,107,255,.22))"
                  : "rgba(255,255,255,.05)",
                border: `1px solid ${m.role === "user" ? "rgba(140,120,255,.4)" : "rgba(255,255,255,.1)"}`,
                color: m.role === "user" ? "var(--text)" : "#d6d6dd",
              }}>
                {m.text}{m.role === "bot" && !m.done && m.intent !== "error" ? "▍" : ""}
              </div>
              {m.done && m.sources?.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  {m.sources.map((s) => <span key={s.slug} className="a-chip">{s.title}</span>)}
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="mono dots" style={{ color: "var(--dim)", fontSize: 13 }}>
              routing<span>·</span><span>·</span><span>·</span>
            </div>
          )}
        </div>
        <div style={{ borderTop: "1px solid var(--line)", padding: 14, display: "flex", gap: 10 }}>
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()} placeholder="ask the mentor anything…" />
          <button className="btn primary" onClick={() => send()} disabled={busy}>Send</button>
        </div>
      </div>
      <div data-reveal="4" style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
        {PRESETS.map((p) => (
          <button key={p} className="btn" onClick={() => send(p)} disabled={busy}>{p}</button>
        ))}
      </div>
    </section>
  );
}
