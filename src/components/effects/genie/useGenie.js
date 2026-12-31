// const { live, sectionRef } = useGenie();
// Put sectionRef on a position:relative section and data-genie-slot +
// data-hue on each card's wrapper. `live` is false when the visitor asked for
// less motion, on weak devices and without WebGL: render the calm version.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getTier } from "../../../lib/perfTier";

// The section is far below the first screen, so its engine loads when someone
// comes near, or in a quiet moment once the landing is over.
let engine = null; // kept: coming back to the page finds it ready
const load = async () => { engine ??= await import("./engine"); };
const NEAR = "120% 0px";
const QUIET = 2500;

const allowed = () => {
  try {
    return (
      getTier() !== "low" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      window.innerHeight >= 520 &&
      "WebGL2RenderingContext" in window &&
      "roundRect" in Path2D.prototype
    );
  } catch {
    return false;
  }
};

export default function useGenie() {
  const sectionRef = useRef(null);
  const [live, setLive] = useState(allowed);
  const dispose = useRef(null);
  const start = () => {
    const section = sectionRef.current;
    if (!live || !engine || !section || dispose.current) return;
    dispose.current = engine.createGenie(section, [...section.querySelectorAll("[data-genie-slot]")]);
    if (!dispose.current) setLive(false); // the browser refused us a WebGL canvas
  };
  // Coming back to a spot inside the section, the cards have to be in their
  // places on the very first paint.
  useLayoutEffect(() => {
    const box = sectionRef.current?.getBoundingClientRect();
    if (box && box.top < window.innerHeight && box.bottom > 0) start();
  }, [live]);
  useEffect(() => {
    const section = sectionRef.current;
    if (!live || !section) return undefined;
    let gone = false;
    let timer = 0;
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) wake(); }, { rootMargin: NEAR });
    const wake = () => {
      io.disconnect();
      clearTimeout(timer);
      load().then(() => { if (!gone) start(); }).catch(() => { if (!gone) setLive(false); });
    };
    io.observe(section);
    timer = setTimeout(wake, QUIET);
    return () => { gone = true; io.disconnect(); clearTimeout(timer); dispose.current?.(); dispose.current = null; };
  }, [live]);
  return { live, sectionRef };
}
