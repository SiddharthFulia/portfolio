// Things that move: easing curves, springs, keyframes, turning in space.
import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { safe } from "./color.js";
import { Handle, between, follow, round, useSize } from "./drag";
import { bezierAt, css as curveCss, linearOf, spring } from "./easing.js";
import { patch } from "./layers";
import { Group, rule, studio, styled, tailwind } from "./studio";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** 0 to 1 over the given time, then a rest, again and again. Still for people who want no motion until they press play. */
function useClock(ms, rest = 500) {
  const [on, setOn] = useState(() => !calm()), [t, setT] = useState(0);
  const at = useRef(0);
  useEffect(() => {
    if (!on) return undefined;
    let id, last = performance.now();
    const go = (now) => { at.current = (at.current + Math.min(now - last, 100)) % (ms + rest); last = now; setT(Math.min(1, at.current / ms)); id = requestAnimationFrame(go); };
    id = requestAnimationFrame(go);
    return () => cancelAnimationFrame(id);
  }, [on, ms, rest]);
  return { t, on, toggle: () => setOn((v) => !v), to: (v) => { setOn(false); at.current = v * ms; setT(v); } };
}
const PlayButton = ({ clock, ...rest }) => <Button variant="secondary" className="ds-play" onClick={clock.toggle} aria-label={clock.on ? "Pause" : "Play"} icon={clock.on ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />} {...rest} />;

/** The curve as a drawing: x is time, y how far. */
const LOW = -0.45, HIGH = 1.45; // the part of the scale that is shown
const Y = (v) => ((HIGH - v) / (HIGH - LOW)) * 100, back = (y) => HIGH - (y / 100) * (HIGH - LOW);
const path = (fn, n = 120) => Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${round((i / n) * 100, 2)} ${round(Y(fn(i / n)), 2)}`).join("");

function Track({ fn, plain, t }) {
  return (
    <div className="ds-tracks" aria-hidden>
      <div><i style={{ left: `${fn(t) * 100}%` }} /></div>
      <div data-plain><i style={{ left: `${plain(t) * 100}%` }} /></div>
    </div>
  );
}

// ── Cubic bezier ───────────────────────────────────────────────
const CURVES = [["Ease", [0.25, 0.1, 0.25, 1]], ["Ease in", [0.42, 0, 1, 1]], ["Ease out", [0, 0, 0.58, 1]], ["In and out", [0.42, 0, 0.58, 1]], ["Soft landing", [0.16, 1, 0.3, 1]], ["Sharp", [0.4, 0, 0.2, 1]], ["Sine", [0.37, 0, 0.63, 1]], ["Expo in and out", [0.87, 0, 0.13, 1]], ["Overshoot", [0.34, 1.56, 0.64, 1]], ["Wind up", [0.36, 0, 0.66, -0.56]], ["Both ways", [0.68, -0.6, 0.32, 1.6]]];
export const cubicBezier = studio({
  start: { p: [0.34, 1.3, 0.5, 1], ms: 1200, what: "translate" },
  tall: true, hint: "Pull the two points", hintAt: { bottom: "5.4rem" },
  presets: CURVES.map(([n, p]) => [n, { p }]),
  Thumb: ({ s }) => <svg viewBox="-6 -6 112 112" width="46" height="46" aria-hidden><path d={path(bezierAt(s.p), 40)} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" /></svg>,
  Stage: ({ s, set }) => {
    const [a, b, c, d] = s.p, clock = useClock(s.ms), fn = bezierAt(s.p), now = fn(clock.t);
    const move = (i) => (x, y) => set({ p: s.p.map((v, k) => (k === i ? round(between(x / 100, 0, 1), 2) : k === i + 1 ? round(between(back(y), LOW, HIGH), 2) : v)) });
    return (
      <div className="ds-curve">
        <div className="ds-graph">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path d={`M0 ${Y(0)}H100M0 ${Y(1)}H100`} className="ds-axis" /><path d={`M0 ${Y(0)}L100 ${Y(1)}`} className="ds-axis" strokeDasharray="4 5" />
            <path d={`M0 ${Y(0)}L${a * 100} ${Y(b)}M100 ${Y(1)}L${c * 100} ${Y(d)}`} className="ds-arm" /><path d={path(fn)} className="ds-line-main" />
          </svg>
          <i aria-hidden className="ds-ball" style={{ left: `${clock.t * 100}%`, top: `${Y(now)}%` }} />
          <i aria-hidden className="ds-ghost" style={{ top: `${Y(now)}%` }} />
          <Handle label={`First point, ${a} and ${b}`} x={a * 100} y={Y(b)} style={{ "--dot": "#f43f5e" }} onMove={move(0)} />
          <Handle label={`Second point, ${c} and ${d}`} x={c * 100} y={Y(d)} style={{ "--dot": "#22b8cf" }} onMove={move(2)} />
        </div>
        <div className="ds-run"><PlayButton clock={clock} /><Track fn={fn} plain={(t) => t} t={clock.t} /></div>
        <span data-out hidden style={{ transitionTimingFunction: curveCss(s.p) }} />
      </div>
    );
  },
  Controls: ({ s, set }) => (
    <Group title="The four numbers">
      <div className="ds-four">{["x1", "y1", "x2", "y2"].map((n, i) => <Fields key={n} values={{ v: s.p[i] }} onChange={({ v }) => { const x = Number(String(v).replace(",", ".")); if (Number.isFinite(x) && String(v).trim() !== "") set({ p: s.p.map((o, k) => (k === i ? (i % 2 ? between(x, LOW, HIGH) : between(x, 0, 1)) : o)) }); }} fields={[{ id: "v", label: n, type: "number" }]} />)}</div>
      <p className="tl-hint">The upper ball runs on your curve, the lower one at an even speed.</p>
    </Group>
  ),
  fields: [{ id: "ms", label: "How long", type: "slider", min: 150, max: 4000, step: 50, unit: " ms" }, { id: "what", label: "What changes", type: "choice", options: [["translate", "Place"], ["scale", "Size"], ["opacity", "Opacity"], ["all", "All"]] }],
  surprise: () => { const r = (lo, hi) => round(lo + Math.random() * (hi - lo), 2); return { p: [r(0, 0.8), r(-0.3, 1.2), r(0.2, 1), r(0.6, 1.4)] }; },
  code: (s) => [["CSS", `transition: ${s.what} ${s.ms}ms ${curveCss(s.p)};`], ["Only the curve", curveCss(s.p)], ["Tailwind", `duration-[${s.ms}ms] ease-[${curveCss(s.p).replace(/ /g, "")}]`], ["JavaScript", `element.animate(\n  [{ translate: "0 0" }, { translate: "200px 0" }],\n  { duration: ${s.ms}, easing: "${curveCss(s.p)}", fill: "forwards" }\n);`]],
  titleOf: (s) => curveCss(s.p),
});

// ── Spring ─────────────────────────────────────────────────────
const SPRINGS = [["Lively", [180, 12, 1]], ["Soft", [90, 14, 1]], ["Tight", [420, 34, 1]], ["Jelly", [260, 6, 1]], ["Heavy", [120, 16, 3]], ["No bounce", [200, 28.3, 1]]];
export const springEasing = studio({
  start: { stiffness: 180, damping: 12, mass: 1 },
  tall: true, hint: "Pull the box and let go", hintAt: { bottom: "auto", top: "0.9rem" },
  presets: SPRINGS.map(([n, [stiffness, damping, mass]]) => [n, { stiffness, damping, mass }]),
  Thumb: ({ s }) => { const sp = spring(s); return <svg viewBox="-6 -6 112 112" width="50" height="46" aria-hidden><path d={path((t) => sp.at(t * sp.ms / 1000), 60)} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinejoin="round" /></svg>; },
  Stage: ({ s }) => {
    const sp = spring(s), clock = useClock(sp.ms, 700), fn = (t) => sp.at((t * sp.ms) / 1000), box = useRef(null), at = useRef({ x: 0, y: 0, vx: 0, vy: 0, id: 0 });
    const show = () => { if (box.current) box.current.style.transform = `translate(${at.current.x}px, ${at.current.y}px)`; };
    const free = () => {
      cancelAnimationFrame(at.current.id);
      let last = performance.now();
      const go = (now) => {
        const p = at.current; let dt = Math.min(now - last, 50) / 1000; last = now;
        for (; dt > 0; dt -= 0.002) { const h = Math.min(dt, 0.002); p.vx += ((-s.stiffness * p.x - s.damping * p.vx) / s.mass) * h; p.vy += ((-s.stiffness * p.y - s.damping * p.vy) / s.mass) * h; p.x += p.vx * h; p.y += p.vy * h; }
        if (Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.vx) + Math.abs(p.vy) < 0.4) { p.x = p.y = p.vx = p.vy = 0; show(); return; }
        show(); p.id = requestAnimationFrame(go);
      };
      at.current.id = requestAnimationFrame(go);
    };
    useEffect(() => { const p = at.current; return () => cancelAnimationFrame(p.id); }, []);
    const pull = (e) => { cancelAnimationFrame(at.current.id); const ox = e.clientX - at.current.x, oy = e.clientY - at.current.y; follow(e, (m) => { Object.assign(at.current, { x: m.clientX - ox, y: m.clientY - oy, vx: 0, vy: 0 }); show(); }, free); };
    return (
      <div className="ds-curve" style={{ paddingTop: "3rem" }}>
        <div className="ds-graph">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={`M0 ${Y(0)}H100M0 ${Y(1)}H100`} className="ds-axis" /><path d={path(fn, 300)} className="ds-line-main" /></svg>
          <i aria-hidden className="ds-ball" style={{ left: `${clock.t * 100}%`, top: `${Y(fn(clock.t))}%` }} />
        </div>
        <div className="ds-pull"><Button variant="bare" aria-label="Box on a spring: pull it, or press Enter to push it" onPointerDown={pull} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); at.current.vx = 1400; free(); } }}><span ref={box} /></Button></div>
        <div className="ds-run"><PlayButton clock={clock} /><Track fn={fn} plain={bezierAt([0.25, 0.1, 0.25, 1])} t={clock.t} /></div>
        <span data-out hidden style={{ transitionTimingFunction: linearOf(sp) }} />
      </div>
    );
  },
  Controls: ({ s }) => { const sp = spring(s); return <p className="ds-say">It comes to rest after <b>{round(sp.ms / 1000, 2)} s</b>{sp.over > 0.005 ? <> and shoots <b>{Math.round(sp.over * 100)}%</b> past the end.</> : " and never goes past the end."}</p>; },
  fields: [{ id: "stiffness", label: "Stiffness", type: "slider", min: 20, max: 800, step: 5 }, { id: "damping", label: "Damping", type: "slider", min: 2, max: 80, step: 0.5 }, { id: "mass", label: "Weight", type: "slider", min: 0.2, max: 6, step: 0.1 }],
  code: (s) => { const sp = spring(s), l = linearOf(sp); return [["CSS", `transition: translate ${Math.round(sp.ms)}ms ${l};`], ["As a variable", `:root {\n  --spring: ${l};\n  --spring-time: ${Math.round(sp.ms)}ms;\n}\n\n.box {\n  transition: translate var(--spring-time) var(--spring);\n}`], ["Framer Motion", `transition={{ type: "spring", stiffness: ${s.stiffness}, damping: ${s.damping}, mass: ${s.mass} }}`]]; },
  note: "linear() works in every browser since the end of 2023. Older ones leave the line out, so put a plain transition before it.",
  titleOf: (s) => `Spring ${s.stiffness}, ${s.damping}, ${s.mass}`,
});

// ── Keyframes ──────────────────────────────────────────────────
const step = (at, o = {}) => ({ at, x: 0, y: 0, scale: 1, turn: 0, opacity: 100, radius: 24, color: "#7c5cff", ...o });
const LOOKS = [
  ["Bounce", { steps: [step(0, { y: -90 }), step(38, { y: 60, scale: 1.02 }), step(46, { y: 66, scale: 0.94 }), step(56, { y: 60 }), step(100, { y: -90 })], ms: 1100, ease: "ease-in-out", count: "infinite" }],
  ["Pulse", { steps: [step(0), step(50, { scale: 1.16, opacity: 78 }), step(100)], ms: 1400, ease: "ease-in-out", count: "infinite" }],
  ["Shake", { steps: [step(0), step(20, { x: -26, turn: -3 }), step(40, { x: 22, turn: 3 }), step(60, { x: -16, turn: -2 }), step(80, { x: 10, turn: 1 }), step(100)], ms: 600, ease: "ease-in-out", count: "1", color: "#f43f5e" }],
  ["Come in", { steps: [step(0, { y: 70, opacity: 0, scale: 0.92 }), step(100)], ms: 700, ease: "cubic-bezier(0.16, 1, 0.3, 1)", count: "1" }],
  ["Swing", { steps: [step(0, { turn: -16 }), step(50, { turn: 16 }), step(100, { turn: -16 })], ms: 1600, ease: "ease-in-out", count: "infinite" }],
  ["Morph", { steps: [step(0, { radius: 12, color: "#0ea5e9" }), step(50, { radius: 60, turn: 180, color: "#f59e0b" }), step(100, { radius: 12, turn: 360, color: "#0ea5e9" })], ms: 3000, ease: "ease-in-out", count: "infinite" }],
];
const byTime = (s) => [...s.steps].sort((a, b) => a.at - b.at);
function frames(s, name = "move") {
  const all = byTime(s), uses = (k) => all.some((x) => x[k] !== step(0)[k]) || new Set(all.map((x) => x[k])).size > 1;
  const on = { translate: uses("x") || uses("y"), scale: uses("scale"), rotate: uses("turn"), opacity: uses("opacity"), radius: uses("radius"), color: uses("color") };
  return `@keyframes ${name} {\n${all.map((x) => `  ${x.at}% {${[on.translate && ` translate: ${x.x ? `${x.x}px` : "0"} ${x.y ? `${x.y}px` : "0"};`, on.scale && ` scale: ${x.scale};`, on.rotate && ` rotate: ${x.turn}deg;`, on.opacity && ` opacity: ${round(x.opacity / 100, 2)};`, on.radius && ` border-radius: ${x.radius}px;`, on.color && ` background: ${safe(x.color)};`].filter(Boolean).join("")} }`).join("\n")}\n}`;
}
export const keyframesMaker = studio({
  allow: { at: [0, 4] },
  start: { at: 0, count: "infinite", way: "normal", ...LOOKS[0][1] },
  hint: "Pull the box: that is the step you picked", hintAt: { bottom: "auto", top: "0.9rem" }, tall: true,
  presets: LOOKS.map(([n, p]) => [n, { at: 0, way: "normal", ...p }]),
  Thumb: ({ s }) => <><style>{frames({ ...s, steps: s.steps.map((x) => ({ ...x, x: x.x / 5, y: x.y / 5, radius: x.radius / 5 })) }, `dsk${s.ms}`)}</style><i className="ds-moving" style={{ width: 22, height: 22, borderRadius: 5, background: s.steps[0].color, animation: `dsk${s.ms} ${s.ms * 1.4}ms ${s.ease} infinite` }} /></>,
  Stage: ({ s, set }) => {
    const [on, setOn] = useState(() => !calm()), [ref, w, h] = useSize(), at = Math.min(s.at, s.steps.length - 1), x = s.steps[at], [run, setRun] = useState(0), track = useRef(null), k = h ? Math.min(1, h / 330) : 1;
    const put = (change) => set({ steps: patch(s.steps, at, change) });
    const add = (e) => { const r = track.current.getBoundingClientRect(), p = Math.round(between(((e.clientX - r.left) / r.width) * 100, 0, 100)); if (s.steps.length > 11 || s.steps.some((o) => Math.abs(o.at - p) < 2)) return; const l = byTime(s), b = l.find((o) => o.at > p) ?? l.at(-1), a = [...l].reverse().find((o) => o.at < p) ?? l[0], t = b.at === a.at ? 0 : (p - a.at) / (b.at - a.at), mid = (k, d = 0) => round(a[k] + (b[k] - a[k]) * t, d); setOn(false); set({ steps: [...s.steps, { at: p, x: mid("x"), y: mid("y"), scale: mid("scale", 2), turn: mid("turn"), opacity: mid("opacity"), radius: mid("radius"), color: t < 0.5 ? a.color : b.color }], at: s.steps.length }); };
    return (
      <div className="ds-frames">
        <style>{frames(s, "ds-move")}</style>
        <div ref={ref}>
          <div className="ds-frame" style={{ scale: String(k) }}><div key={run} className="ds-moving" data-out style={{ width: 120, height: 120, borderRadius: x.radius, background: safe(x.color), animation: on ? `ds-move ${s.ms}ms ${s.ease} ${s.count} ${s.way} both` : "none", ...(on ? {} : { translate: `${x.x}px ${x.y}px`, scale: String(x.scale), rotate: `${x.turn}deg`, opacity: x.opacity / 100 }) }} onAnimationEnd={() => setTimeout(() => setRun((v) => v + 1), 900)} /></div>
          {w > 0 && !on && <Handle label={`Step at ${x.at}%: ${x.x} right, ${x.y} down`} x={50 + ((x.x * k) / w) * 100} y={50 + ((x.y * k) / h) * 100} step={(400 * k) / w} style={{ "--dot": safe(x.color) }} onMove={(px, py) => put({ x: Math.round((((px - 50) / 100) * w) / k), y: Math.round((((py - 50) / 100) * h) / k) })} />}
        </div>
        <div className="ds-run">
          <Button variant="secondary" className="ds-play" aria-label={on ? "Pause" : "Play"} onClick={() => setOn((v) => !v)} icon={on ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />} />
          <div ref={track} className="ds-time" onPointerDown={add}>{s.steps.map((o, i) => <Handle key={i} role="slider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={o.at} label={`Step at ${o.at}%`} on={i === at} x={o.at} y={50} style={{ "--dot": safe(o.color) }} onPick={() => { setOn(false); if (i !== at) set({ at: i }); }} onRemove={s.steps.length > 2 ? () => set({ steps: s.steps.filter((_, k) => k !== i), at: 0 }) : undefined} onMove={(p) => set({ at: i, steps: patch(s.steps, i, { at: Math.round(between(p, 0, 100)) }) })}><i aria-hidden /><small aria-hidden>{o.at}%</small></Handle>)}</div>
        </div>
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const at = Math.min(s.at, s.steps.length - 1), x = s.steps[at];
    return (
      <Group title={`Step at ${x.at}%`} end={s.steps.length > 2 && <Button variant="subtle" onClick={() => set({ steps: s.steps.filter((_, i) => i !== at), at: 0 })} icon={<X size={16} aria-hidden />}>Remove</Button>}>
        <Fields values={x} onChange={(v) => set({ steps: patch(s.steps, at, v) })} fields={[{ id: "x", label: "To the right", type: "slider", min: -300, max: 300, unit: " px" }, { id: "y", label: "Down", type: "slider", min: -200, max: 200, unit: " px" }, { id: "scale", label: "Size", type: "slider", min: 0, max: 2.5, step: 0.01 }, { id: "turn", label: "Turn", type: "slider", min: -720, max: 720, step: 5, unit: "°" }, { id: "opacity", label: "Opacity", type: "slider", min: 0, max: 100, unit: "%" }, { id: "radius", label: "Corners", type: "slider", min: 0, max: 60, unit: " px" }, { id: "color", label: "Colour", type: "color", wide: true }]} />
        <p className="tl-hint">Press the line under the stage for one more step.</p>
      </Group>
    );
  },
  fields: [{ id: "ms", label: "One round", type: "slider", min: 100, max: 8000, step: 50, unit: " ms" }, { id: "ease", label: "Between two steps", type: "choice", options: [["ease-in-out", "Gentle"], ["ease", "Ease"], ["ease-out", "Slows down"], ["ease-in", "Speeds up"], ["linear", "Even"], ["cubic-bezier(0.16, 1, 0.3, 1)", "Soft landing"], ["steps(6)", "In jumps"]] }, { id: "count", label: "How often", type: "choice", options: [["1", "Once"], ["3", "3 times"], ["infinite", "Always"]] }, { id: "way", label: "And then", type: "choice", options: [["normal", "From the start"], ["alternate", "Back again"]] }],
  code: (s) => [["CSS", `${frames(s)}\n\n.box {\n  animation: move ${s.ms}ms ${s.ease}${s.count === "1" ? "" : ` ${s.count}`}${s.way === "normal" ? "" : ` ${s.way}`} both;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .box { animation: none; }\n}`]],
});

// ── In space ───────────────────────────────────────────────────
const SPACE = [["Card", { rx: 14, ry: -28, rz: 4, far: 900, z: 0, scale: 1 }], ["Isometric", { rx: 55, ry: 0, rz: 45, far: 0, z: 0, scale: 0.9 }], ["Shelf", { rx: 0, ry: 48, rz: 0, far: 700, z: 0, scale: 1 }], ["Opening titles", { rx: 52, ry: 0, rz: 0, far: 420, z: 0, scale: 1.1 }], ["Tipped", { rx: -22, ry: 22, rz: -6, far: 1000, z: 0, scale: 1 }], ["Mirror", { rx: 0, ry: 180, rz: 0, far: 900, z: 0, scale: 1 }]];
const turnCss = (s) => ({ transform: [s.far ? `perspective(${s.far}px)` : "", s.rx && `rotateX(${s.rx}deg)`, s.ry && `rotateY(${s.ry}deg)`, s.rz && `rotateZ(${s.rz}deg)`, s.z && `translateZ(${s.z}px)`, s.scale !== 1 && `scale(${s.scale})`].filter(Boolean).join(" ") || "none", "transform-origin": s.origin === "50% 50%" ? "" : s.origin });
const fold = (v) => ((((Math.round(v) + 180) % 360) + 360) % 360) - 180;
export const transform3d = studio({
  start: { ...SPACE[0][1], origin: "50% 50%", back: true, cube: false },
  hint: "Pull to turn it",
  presets: SPACE,
  Thumb: ({ s }) => <i style={{ width: 34, height: 26, borderRadius: 4, background: "linear-gradient(135deg, #f6b23c, #e11d74)", ...styled(turnCss({ ...s, far: s.far && s.far / 5 })) }} />,
  Stage: ({ s, set }) => {
    const turn = (e) => { const x0 = e.clientX, y0 = e.clientY, a = s.rx, b = s.ry; follow(e, (m) => set({ ry: fold(b + (m.clientX - x0) * 0.4), rx: fold(a - (m.clientY - y0) * 0.4) })); };
    const key = (e) => { const d = { ArrowLeft: [0, -3], ArrowRight: [0, 3], ArrowUp: [3, 0], ArrowDown: [-3, 0] }[e.key]; if (d) { e.preventDefault(); set({ rx: fold(s.rx + d[0]), ry: fold(s.ry + d[1]) }); } };
    return (
      <Button variant="bare" className="ds-space" aria-label={`Turned ${s.rx} degrees forward and ${s.ry} degrees sideways. Arrow keys turn it.`} onPointerDown={turn} onKeyDown={key}>
        <span data-out className="ds-ease ds-solid" data-cube={s.cube || undefined} style={{ ...styled(turnCss(s)), transformStyle: "preserve-3d", backfaceVisibility: s.back ? "visible" : "hidden" }}>
          {s.cube ? ["", "rotateY(90deg)", "rotateY(180deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"].map((t, i) => <i key={t} style={{ transform: `${t} translateZ(80px)` }}>{i + 1}</i>) : <><small>Harbour line</small><b>7:40</b><small>Pier 4 to the island</small></>}
        </span>
      </Button>
    );
  },
  fields: [
    { id: "rx", label: "Forward and back", type: "slider", min: -180, max: 180, unit: "°" }, { id: "ry", label: "Left and right", type: "slider", min: -180, max: 180, unit: "°" }, { id: "rz", label: "Like a wheel", type: "slider", min: -180, max: 180, unit: "°" },
    { id: "far", label: "Distance of the eye", type: "slider", min: 0, max: 2000, step: 10, unit: " px", hint: "Near looks dramatic. 0 is no perspective at all." }, { id: "z", label: "Towards you", type: "slider", min: -400, max: 400, unit: " px" }, { id: "scale", label: "Size", type: "slider", min: 0.2, max: 2, step: 0.01 },
    { id: "origin", label: "Turns around", type: "choice", options: [["50% 50%", "The middle"], ["0% 50%", "Left edge"], ["100% 50%", "Right edge"], ["50% 0%", "Upper edge"], ["50% 100%", "Lower edge"], ["0% 0%", "Upper left corner"], ["100% 100%", "Lower right corner"]] }, { id: "back", label: "Its back can be seen", type: "switch" }, { id: "cube", label: "Show a cube", type: "switch" },
  ],
  surprise: () => ({ rx: fold(Math.random() * 90 - 45), ry: fold(Math.random() * 100 - 50), rz: fold(Math.random() * 30 - 15), far: 500 + Math.round(Math.random() * 60) * 10 }),
  code: (s) => { const css = { ...turnCss(s), "backface-visibility": s.back ? "" : "hidden" }; return [["CSS", rule(css, ".card")], ["Straight on hover", `${rule({ ...css, transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)" }, ".card")}\n\n.card:hover {\n  transform: ${s.far ? `perspective(${s.far}px)` : "none"};\n}`], ["Tailwind", tailwind(css)]]; },
});
