export default function Nav() {
  const links = [
    ["#pipeline", "Pipeline"], ["#compare", "Compare"], ["#agent", "Mentor"],
    ["#path", "Path"], ["#api", "API"],
  ];
  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 90,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "14px 40px", backdropFilter: "blur(20px)",
      background: "rgba(6,6,10,.7)", borderBottom: "1px solid var(--line)",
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
