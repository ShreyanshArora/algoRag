import Nav from "../components/Nav";
import Hero from "../components/Hero";
import Pipeline from "../components/Pipeline";
import Compare from "../components/Compare";
import Chat from "../components/Chat";
import PathViz from "../components/PathViz";
import Dsa from "../components/Dsa";
import Api from "../components/Api";

export default function Page() {
  return (
    <>
      {/* floating gradient orbs from the mockup */}
      <div className="orb" style={{ width: 420, height: 420, top: "-6%", left: "-8%", background: "radial-gradient(circle,#6c8cff55,transparent 70%)" }} />
      <div className="orb" style={{ width: 380, height: 380, top: "30%", right: "-10%", background: "radial-gradient(circle,#b06bff44,transparent 70%)", animationDelay: "-7s" }} />
      <Nav />
      <main>
        <Hero />
        <Pipeline />
        <Compare />
        <Chat />
        <PathViz />
        <Dsa />
        <Api />
      </main>
    </>
  );
}
