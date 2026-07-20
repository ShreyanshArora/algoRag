"use client";
import { useRef, useState } from "react";
import { getJSON } from "../lib/api";

const PRESETS = ["im stuck on two sum", "recommend medium array problems", "learning path for dynamic programming"];
const SESSION = "web-" + Math.random().toString(36).slice(2, 8);

export default function Chat() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef(null);

  async function send(text) {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const r = await getJSON(`/agent?q=${encodeURIComponent(q)}&session_id=${SESSION}`);
      setMsgs((m) => [...m, { role: "bot", text: r.answer, intent: r.intent, sources: r.sources }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "bot", text: `⚠ ${e.message}`, intent: "error" }]);
    } finally {
      setBusy(false);
      setTimeout(() => scroller.current?.scrollTo(0, 1e6), 50);
    }
  }

  return (
    <section id="agent">
      <div className="kicker">langgraph mentor</div>
      <h2>A mentor that remembers you&apos;re stuck.</h2>
      <p className="sub">
        Ask for a hint twice — it escalates. Session <span className="mono chip">{SESSION}</span> has its own memory.
      </p>
      <div className="card" style={{ marginTop: 24, padding: 0, overflow: "hidden" }}>
        <div ref={scroller} id="chat-scroll" style={{ height: 380, overflowY: "auto", padding: 20 }}>
          {msgs.length === 0 && (
            <div style={{ color: "var(--dim)", fontSize: 14, textAlign: "center", marginTop: 140 }}>
              Try a preset below — watch the router pick a different tool each time.
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} style={{ margin: "10px 0", textAlign: m.role === "user" ? "right" : "left" }}>
              {m.intent && m.intent !== "error" && (
                <div className="mono" style={{ fontSize: 11, color: "var(--blue-soft)", marginBottom: 4 }}>
                  → routed to: {m.intent}
                </div>
              )}
              <div style={{
                display: "inline-block", maxWidth: "85%", textAlign: "left",
                padding: "10px 14px", borderRadius: 12, fontSize: 14, lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                background: m.role === "user" ? "linear-gradient(135deg,rgba(108,140,255,.25),rgba(176,107,255,.25))" : "var(--card)",
                border: "1px solid var(--line)",
              }}>{m.text}</div>
              {m.sources?.length > 0 && (
                <div className="mono" style={{ fontSize: 11, color: "var(--dim)", marginTop: 4 }}>
                  sources: {m.sources.map((s) => s.title).join(" · ")}
                </div>
              )}
            </div>
          ))}
          {busy && <div className="mono cursor" style={{ color: "var(--dim)", fontSize: 13 }}>thinking</div>}
        </div>
        <div style={{ borderTop: "1px solid var(--line)", padding: 14, display: "flex", gap: 10 }}>
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()} placeholder="ask the mentor anything…" />
          <button className="btn primary" onClick={() => send()} disabled={busy}>Send</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
        {PRESETS.map((p) => (
          <button key={p} className="btn" onClick={() => send(p)} disabled={busy}>{p}</button>
        ))}
      </div>
    </section>
  );
}
