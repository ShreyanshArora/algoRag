"use client";
import { useEffect, useRef } from "react";

export default function Nav() {
  const ref = useRef(null);
  useEffect(() => {
    const onScroll = () => {
      const on = window.scrollY > 40;
      const el = ref.current;
      if (!el) return;
      el.style.background = on ? "rgba(6,6,10,.72)" : "rgba(6,6,10,0)";
      el.style.borderBottomColor = on ? "rgba(255,255,255,.08)" : "rgba(255,255,255,0)";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    ["#pipeline", "Pipeline"], ["#compare", "Compare"], ["#agent", "Mentor"],
    ["#path", "Path"], ["#api", "API"],
  ];
  return (
    <nav ref={ref} style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 90,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "14px 40px", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
      background: "rgba(6,6,10,0)", borderBottom: "1px solid rgba(255,255,255,0)",
      transition: "background .4s, border-color .4s",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 26, height: 26, borderRadius: 8,
          background: "linear-gradient(135deg,var(--blue),var(--purple))",
        }} />
        <strong>AlgoRAG</strong>
      </div>
      <div style={{ display: "flex", gap: 26, fontSize: 14 }}>
        {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
      </div>
    </nav>
  );
}
