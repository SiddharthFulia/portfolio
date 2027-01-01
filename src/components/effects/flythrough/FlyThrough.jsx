// The button in the bottom-left corner that turns a flat page into a runway
// you fly along, and back. Give it the element that holds the content:
//
//   <section>                             positioned, holds the scroll length
//     <FlyThrough stageRef={ref} />
//     <div ref={ref} className="relative">
//       <div data-fly="sign">…</div>      lies on the runway (headings)
//       <div data-fly="tile" data-fly-label="Name" data-fly-hue="var(--x)">…</div>
//
// Hidden for reduced motion and on the low device tier: the flat page is the
// complete version. `layoutKey` re-measures when the tiles change.
// Import it directly, not lazily: the landing starts with the first paint.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { Button } from "../../ui";
import GestureHint from "../../ui/GestureHint";
import { pageNudge } from "../../ui/hintMoves";
import { useLenis } from "../../redesign/motion/SmoothScroll";
import { backTo } from "../../redesign/motion/usePlace";
import { onThemeChange } from "../../redesign/theme";
import { hasGL } from "../../../lib/webgl";
import { isCalm } from "../calm";
import { arrive } from "./arrive";
import { createFlight } from "./engine";
import { createWorld } from "./world";
import "./flythrough.css";

let visited = false; // in this tab, since it loaded
const REDUCE = "(prefers-reduced-motion: reduce)";
const calmStore = {
  subscribe(fn) {
    const mq = window.matchMedia(REDUCE);
    const mo = new MutationObserver(fn);
    mq.addEventListener("change", fn);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tier"] });
    return () => { mq.removeEventListener("change", fn); mo.disconnect(); };
  },
  get: () => window.matchMedia(REDUCE).matches || document.documentElement.dataset.tier === "low",
};

// True while the button's corner has nothing readable under it: tucks away
// over headings, filter chips and the footer.
function useCornerClear(stageRef, enabled) {
  const [clear, setClear] = useState(true);
  useEffect(() => {
    const stage = stageRef.current;
    if (!enabled || !stage) return undefined;
    const section = stage.parentElement; // its end is where the footer begins
    let io;
    const watch = () => {
      io?.disconnect();
      const under = new Set();
      const W = document.documentElement.clientWidth;
      const H = window.innerHeight;
      io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          const blocked = en.target === section ? !en.isIntersecting : en.isIntersecting;
          if (blocked) under.add(en.target);
          else under.delete(en.target);
        }
        setClear(under.size === 0);
      }, { rootMargin: `${-(H - 76)}px ${-(W - 70)}px -12px 0px` });
      io.observe(section);
      stage.querySelectorAll('[data-fly="sign"]').forEach((el) => io.observe(el));
    };
    watch();
    const ro = new ResizeObserver(watch);
    ro.observe(stage);
    window.addEventListener("resize", watch);
    return () => { io?.disconnect(); ro.disconnect(); window.removeEventListener("resize", watch); };
  }, [stageRef, enabled]);
  return clear;
}

export default function FlyThrough({ stageRef, layoutKey }) {
  const calm = useSyncExternalStore(calmStore.subscribe, calmStore.get, () => true);
  const [phase, setPhase] = useState("flat");
  const [hint, setHint] = useState(false);
  const [hello, setHello] = useState(false);
  const canvasRef = useRef(null);
  const btnRef = useRef(null);
  const flightRef = useRef(null);
  const landingRef = useRef(null);
  // Someone coming Back has seen the landing and wants their place, not a show.
  const { key } = useLocation();
  const isBack = useNavigationType() === "POP" && (visited || backTo(key) > 40);
  const landed = useRef(isBack);
  const born = useRef(0);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  lenisRef.current = lenis;
  const flying = phase === "opening" || phase === "flying";
  const offered = !calm || phase !== "flat"; // never strand someone mid-flight
  const clear = useCornerClear(stageRef, offered && phase === "flat");

  useEffect(() => {
    born.current ||= performance.now();
    visited = true;
    if (!offered) return undefined;
    const stage = stageRef.current;
    const world = createWorld(canvasRef.current);
    const flight = createFlight({
      stage,
      section: stage.parentElement,
      world,
      getLenis: () => lenisRef.current,
      onPhase: (next) => {
        setPhase(next);
        // Folding back can leave the focused link off screen: return to the button.
        if (next === "closing" && stage.contains(document.activeElement)) btnRef.current?.focus({ preventScroll: true });
      },
    });
    flightRef.current = flight;
    const offTheme = onThemeChange(() => flight.repaint());
    // Once per visit, from the top of the page, where 3D runs well.
    let landing = null;
    const start = () => {
      if (landed.current || document.hidden) return;
      document.removeEventListener("visibilitychange", start);
      if (window.scrollY > 40 || isCalm() || !hasGL()) { landed.current = true; return; }
      landing = arrive({ stage, world, onDone: () => { landed.current = true; setHello(window.scrollY <= 120); } });
      landingRef.current = landing;
    };
    if (performance.now() - born.current < 1000) {
      document.addEventListener("visibilitychange", start);
      start();
    }
    return () => {
      document.removeEventListener("visibilitychange", start);
      landing?.cancel();
      offTheme();
      flight.destroy();
      flightRef.current = null;
    };
  }, [offered, stageRef]);

  useEffect(() => { flightRef.current?.measure(); }, [layoutKey]);

  // After the landing the button says its name once, then folds up again.
  useEffect(() => {
    if (!hello) return undefined;
    const end = () => setHello(false);
    const onScroll = () => { if (window.scrollY > 120) end(); };
    const timer = setTimeout(end, 4600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  }, [hello]);

  // The hint waits for the glide to the first projects to end, then flies on a
  // little and comes back.
  useEffect(() => {
    if (phase !== "flying") { setHint(false); return undefined; }
    const timer = setTimeout(() => setHint(true), 900);
    return () => clearTimeout(timer);
  }, [phase]);
  const nudge = useMemo(() => pageNudge(() => lenisRef.current, 130), []);

  if (!offered) return null;
  const touch = window.matchMedia("(hover: none)").matches;
  const help = touch
    ? "Scroll to fly. Tap a project to bring it close."
    : "Scroll or drag to fly, left and right arrows to hop, Esc to go back";
  const warm = () => flightRef.current?.prepare();

  return (
    <>
      <canvas ref={canvasRef} aria-hidden className="fly-world" />
      <div aria-hidden className="fly-dusk" data-on={flying} />
      <Button
        ref={btnRef}
        className="fly-btn glass-surface"
        data-on={flying}
        aria-label={flying ? "Back to the flat page" : "Fly through the projects in 3D"}
        data-tucked={phase === "flat" && !clear}
        data-hello={hello && phase === "flat"}
        onClick={() => { landingRef.current?.finish(); flightRef.current?.toggle(); }}
        onPointerEnter={warm}
        onFocus={warm}
      >
        <svg aria-hidden className="fly-icon" viewBox="0 0 24 24">
          <rect x="4" y="4" width="16" height="16" rx="3.5" style={{ "--d": "6px" }} />
          <rect x="4" y="4" width="16" height="16" rx="3.5" style={{ "--d": "0px" }} />
          <rect x="4" y="4" width="16" height="16" rx="3.5" style={{ "--d": "-6px" }} />
        </svg>
        <span aria-hidden className="fly-word">{flying ? "Back" : "Fly through"}</span>
      </Button>
      {hint && (
        <GestureHint over brief className="fly-hint" id="projects-fly" of={stageRef} steps={touch ? ["scroll", "tap"] : ["scroll", "keys"]} act={nudge} />
      )}
      <p role="status" className="sr-only">{phase === "flying" ? `3D view. ${help}` : phase === "closing" ? "Back to the flat page" : ""}</p>
    </>
  );
}
