// A cup of glass. It is drawn full, and stays so where nothing moves. Otherwise it
// is emptied (data-empty) and the coffee runs in once somebody looks at it for a
// moment. A page that is still loading may show it and push it away again: off the
// screen before the coffee is in, it is empty once more for the next look.
// The steam rests while it is off screen (support.css).
import { useId, useLayoutEffect, useRef } from "react";
import useSeen from "../../hooks/useSeen";
import { play, still } from "../redesign/motion";

const RUNS_IN = [
  { transform: "translateY(82px)" },
  { transform: "translateY(34px) rotate(-6deg)", offset: 0.42 },
  { transform: "translateY(-3px) rotate(4deg)", offset: 0.72 },
  { transform: "translateY(1px) rotate(-1.8deg)", offset: 0.87 },
  { transform: "none" },
];

export default function GlassCup() {
  const id = useId().replace(/:/g, "");
  const box = useRef(null), coffee = useRef(null), heart = useRef(null), steam = useRef(null);
  const seen = useSeen(box);
  useLayoutEffect(() => {
    if (still() || typeof IntersectionObserver === "undefined") return undefined;
    const cup = box.current;
    let soon = 0, runs = null;
    const pour = () => {
      cup.removeAttribute("data-empty");
      runs = [
        play(coffee.current, RUNS_IN, { duration: 2600, easing: "ease-in-out" }),
        play(steam.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 1300 }),
        play(heart.current, [{ opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1.18, offset: 0.7 }, { opacity: 1, scale: 1 }], { duration: 620, delay: 1900 }),
      ];
      if (runs[0]) runs[0].addEventListener("finish", () => io.disconnect());
      else io.disconnect(); // the computer has become slow meanwhile: full and still
    };
    const io = new IntersectionObserver((list) => {
      const e = list[list.length - 1];
      clearTimeout(soon);
      if (e.intersectionRatio >= 0.45 && !runs) soon = setTimeout(pour, 300);
      else if (!e.isIntersecting && runs) { runs.forEach((run) => run?.cancel()); runs = null; cup.setAttribute("data-empty", ""); }
    }, { threshold: [0, 0.45] });
    io.observe(cup);
    cup.setAttribute("data-empty", "");
    return () => { clearTimeout(soon); io.disconnect(); };
  }, []);
  return (
    <svg ref={box} viewBox="0 0 200 200" aria-hidden className="cup" data-still={!seen || undefined}>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e2a04f" /><stop offset=".1" stopColor="#b4662a" /><stop offset=".45" stopColor="#6b3315" /><stop offset="1" stopColor="#35180b" /></linearGradient>
        <radialGradient id={`${id}t`}><stop stopColor="#ffe0a8" /><stop offset=".65" stopColor="#eab163" /><stop offset="1" stopColor="#c67f37" /></radialGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--steam)" stopOpacity="0" /><stop offset=".5" stopColor="var(--steam)" /><stop offset="1" stopColor="var(--steam)" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffd08a" /><stop offset="1" stopColor="#ff5a76" /></linearGradient>
        <radialGradient id={`${id}g`}><stop stopColor="#fff" stopOpacity=".6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}in`}><path d="M43 66v46c0 29 18 46 47 46s47-17 47-46V66z" /></clipPath>
      </defs>
      <ellipse cx="90" cy="176" rx="78" ry="12" className="cup-plate" />
      <ellipse cx="90" cy="173" rx="46" ry="6" className="cup-shade" />
      <g ref={steam} className="cup-steam">
        {["M66 52c-10-12 10-20 0-38", "M90 48c-11-13 11-22 0-42", "M114 52c-10-12 10-20 0-38"].map((d) => <path key={d} d={d} stroke={`url(#${id}s)`} />)}
      </g>
      <path d="M139 84c26-7 40 6 37 24-3 17-20 26-43 27" className="cup-ear" />
      <path d="M37 66v46c0 33 21 52 53 52s53-19 53-52V66z" className="cup-glass" />
      <g clipPath={`url(#${id}in)`}>
        <g ref={coffee} className="cup-coffee">
          <path d="M20 88h140v100H20z" fill={`url(#${id}c)`} />
          <ellipse cx="90" cy="88" rx="48" ry="7.5" fill={`url(#${id}t)`} />
        </g>
        <circle r="46" fill={`url(#${id}g)`} className="cup-glint" />
      </g>
      <path ref={heart} d="M90 141c-12-8-19-15-19-24a10 10 0 0 1 19-5 10 10 0 0 1 19 5c0 9-7 16-19 24z" fill={`url(#${id}h)`} className="cup-heart" />
      <path d="M48 78v32c0 15 5 26 13 33" className="cup-shine" />
      <path d="M133 80v26" className="cup-shine cup-shine-thin" />
      <ellipse cx="90" cy="66" rx="53" ry="9" className="cup-rim" />
    </svg>
  );
}
