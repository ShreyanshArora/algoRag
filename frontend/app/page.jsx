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
      {/* floating orbs — parallaxed by GSAP in Hero */}
      <div id="orb1" className="orb" style={{ width: 440, height: 440, top: "-6%", left: "-8%", background: "radial-gradient(circle,#6c8cff55,transparent 70%)" }} />
      <div id="orb2" className="orb" style={{ width: 400, height: 400, top: "34%", right: "-10%", background: "radial-gradient(circle,#b06bff44,transparent 70%)", animationDelay: "-7s" }} />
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
