"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "../lib/anim";
import { streamAsk } from "../lib/api";

const DEMO_Q = "how do I find two numbers in an array that sum to a target";
const TITLES = [
  "Two Sum", "Trapping Rain Water", "Merge k Sorted Lists", "Coin Change",
  "Longest Substring Without Repeating Characters", "Container With Most Water",
  "Course Schedule", "Word Break", "Climbing Stairs", "Product of Array Except Self",
  "Best Time to Buy and Sell Stock", "Valid Parentheses", "Maximum Subarray",
  "Binary Tree Level Order Traversal", "House Robber", "Rotate Image",
];

export default function Hero() {
  const root = useRef(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // entrance timeline
      gsap.timeline({ defaults: { ease: "expo.out" } })
        .from(".h-badge", { y: 30, opacity: 0, duration: 0.8 })
        .from(".h-line", { y: 90, opacity: 0, duration: 1.1, stagger: 0.14 }, "-=0.5")
        .from(".h-sub", { y: 40, opacity: 0, duration: 0.9 }, "-=0.7")
        .from(".h-cta", { y: 30, opacity: 0, duration: 0.8, stagger: 0.08 }, "-=0.6")
        .from(".h-marquee", { opacity: 0, duration: 1.4 }, "-=0.8");
      // parallax orbs on scroll
      gsap.to("#orb1", { yPercent: 55, ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "max", scrub: 0.6 } });
      gsap.to("#orb2", { yPercent: -45, ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "max", scrub: 0.6 } });
    }, root);
    return () => ctx.revert();
  }, []);

  async function run() {
    setText(""); setBusy(true);
    try {
      await streamAsk(DEMO_Q, (t) => setText((p) => p + t));
    } catch (e) {
      setText(`⚠ backend not reachable — is uvicorn + ollama running? (${e.message})`);
    } finally { setBusy(false); }
  }

  return (
    <section ref={root} id="hero" style={{ paddingTop: 150, position: "relative", minHeight: "88vh" }}>
      {/* vertical marquee backdrop */}
      <div className="h-marquee" aria-hidden style={{
        position: "absolute", right: -20, top: 0, bottom: 0, width: 250, overflow: "hidden",
        maskImage: "linear-gradient(180deg,transparent,black 25%,black 75%,transparent)",
        WebkitMaskImage: "linear-gradient(180deg,transparent,black 25%,black 75%,transparent)",
        opacity: 0.5, pointerEvents: "none",
      }}>
        <div className="marquee-col mono" style={{ fontSize: 12, lineHeight: 2.6, color: "var(--dim)", textAlign: "right" }}>
          {[...TITLES, ...TITLES].map((t, i) => <div key={i}>{t}</div>)}
        </div>
      </div>

      <span className="badge h-badge">hybrid RAG · LangGraph agent · hand-rolled DSA</span>
      <h1 style={{
        margin: "18px 0 0", fontWeight: 700, letterSpacing: "-.045em",
        fontSize: "clamp(56px,8.5vw,116px)", lineHeight: 1.02,
      }}>
        <span className="h-line" style={{ display: "block" }}>Retrieval,</span>
        <span className="h-line grad" style={{ display: "block" }}>reranked.</span>
      </h1>
      <p className="sub h-sub" style={{ margin: "24px 0 32px" }}>
        A DSA mentor grounded in 2,300 real problems. Dense + sparse retrieval,
        cross-encoder reranking, and an agent that remembers where you&apos;re stuck.
      </p>
      <div style={{ display: "flex", gap: 12 }}>
        <a href="#pipeline" className="btn h-cta">Explore the pipeline ↓</a>
        <button className="btn primary glow h-cta" onClick={run} disabled={busy}>
          {busy ? "streaming…" : "Watch it answer live ↗"}
        </button>
      </div>
      {text !== "" && (
        <div className="card" style={{ margin: "34px 0 0", maxWidth: 720 }}>
          <div className="kicker" style={{ marginBottom: 10 }}>{DEMO_Q}</div>
          <pre className={`stream ${busy ? "cursor" : ""}`}>{text}</pre>
        </div>
      )}
    </section>
  );
}
