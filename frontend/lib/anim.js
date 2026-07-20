"use client";
/** GSAP helpers. gsap + ScrollTrigger are client-only — always import
 *  through here inside useEffect/useLayoutEffect. */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

export const EASE = "cubic-bezier(.22,1,.36,1)";

/** Standard section reveal: children with [data-reveal] rise in, staggered. */
export function revealChildren(scope) {
  const els = scope.querySelectorAll("[data-reveal]");
  els.forEach((el) => {
    gsap.fromTo(
      el,
      { y: 46, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 1, ease: "expo.out",
        delay: (parseInt(el.dataset.reveal || "0", 10)) * 0.09,
        scrollTrigger: { trigger: el, start: "top 84%", once: true },
      }
    );
  });
}

/** Count up any [data-count] element to its data-count value on reveal. */
export function countUp(scope) {
  scope.querySelectorAll("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.6, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
      onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString(); },
    });
  });
}
