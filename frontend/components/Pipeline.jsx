const STAGES = [
  ["01", "Dense", "MiniLM embeddings → pgvector HNSW. Finds meaning, misses exact tokens.", "var(--blue)"],
  ["02", "Sparse", "BM25 keyword scoring. Nails rare exact terms, blind to synonyms.", "var(--purple)"],
  ["03", "Fuse", "Reciprocal Rank Fusion — ranks only, no score juggling. Agreement wins.", "var(--pink)"],
  ["04", "Rerank", "Cross-encoder reads query+doc together. Top-50 in, precise top-5 out.", "var(--green)"],
];

export default function Pipeline() {
  return (
    <section id="pipeline">
      <div className="kicker">the retrieval pipeline</div>
      <h2>One query. Four stages.</h2>
      <p className="sub">Every stage hand-rolled — no framework retrievers. Compare them live below.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 16, marginTop: 34 }}>
        {STAGES.map(([n, title, desc, color]) => (
          <div key={n} className="card">
            <div className="mono" style={{ color, fontSize: 13 }}>{n}</div>
            <div style={{ fontWeight: 700, fontSize: 19, margin: "8px 0" }}>{title}</div>
            <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.55 }}>{desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
