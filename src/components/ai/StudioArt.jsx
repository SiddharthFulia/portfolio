// StudioArt: what each AI studio does, shown on its card on the hub instead of
// told. Real frames from the video studio, a picture that gets sharp under the
// mouse, strings to pluck, a solid that turns with the pointer, a photo with
// what was found in it, and the question that is being typed among its agents.
// Decorative only. Everything moves once when it comes into view and then only
// for the pointer; styles in styles/ai.css (.ai-art-*).
import { useEffect, useRef, useState } from "react";
import Lips from "../aiVideo/Lips";
import { MonitorClip } from "../aiVideo/Monitor";
import { onScreen, play, still } from "../redesign/motion";

const range = (n) => Array.from({ length: n }, (_, i) => i);
const REEL = "/media/showreel/";

/** The pointer over the element, 0…1 in both directions, once per frame. */
function usePointer(ref, onMove, onLeave) {
  const cb = useRef(null);
  cb.current = { onMove, onLeave };
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return undefined;
    let frame = 0;
    const move = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        cb.current.onMove((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
    };
    const leave = () => { cancelAnimationFrame(frame); cb.current.onLeave?.(); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [ref]);
}

/* ── Chat: the question, and the agents that take it ── */
const AGENTS = [["Research", 21, 17], ["Write", 79, 17], ["Code", 21, 62], ["Remember", 79, 62]];
function ChatArt({ question }) {
  return (
    <div className="ai-art-chat">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none">
        {AGENTS.map(([name, x, y], i) => {
          const d = `M50 39 C ${x < 50 ? 34 : 66} 39, ${x < 50 ? 38 : 62} ${y}, ${x} ${y}`;
          return (
            <g key={name} strokeWidth="2" strokeLinecap="round">
              <path d={d} stroke="rgb(255 255 255 / 0.2)" vectorEffect="non-scaling-stroke" />
              <path d={d} stroke="var(--h)" vectorEffect="non-scaling-stroke" className="ai-art-lit" style={{ transitionDelay: `${i * 70}ms` }} />
            </g>
          );
        })}
      </svg>
      {AGENTS.map(([name, x, y]) => <span key={name} className="ai-art-agent" style={{ left: `${x}%`, top: `${y}%` }}>{name}</span>)}
      <span className="ai-art-ask"><span>{question || "Your question"}</span></span>
    </div>
  );
}

/* ── Video: a screen that shows the tool under the mouse ── */
const CLIPS = { reel: "samurai-turn", cinema: "samurai-walk", realism: "wolves", splice: "neon", showreel: "bamboo" };
function VideoArt({ tool = "reel" }) {
  const [size] = useState(() => (window.innerWidth < 640 ? ".sm.webm" : ".webm"));
  const [below, setBelow] = useState(tool); // the one before, until the new one has its picture
  useEffect(() => {
    const id = setTimeout(() => setBelow(tool), 500);
    return () => clearTimeout(id);
  }, [tool]);
  const screen = (id) => (id === "mimic"
    ? <span key="mimic" className="ai-art-face"><Lips className="text-[clamp(34px,6vw,64px)]" /></span>
    : <MonitorClip key={id} src={`${REEL}${CLIPS[id]}${size}`} poster={`${REEL}${CLIPS[id]}.webp`} />);
  return <div className="ai-art-screen">{below !== tool && screen(below)}{screen(tool)}</div>;
}

/* ── Image: small and coarse on the right, made sharp on the left ── */
function ImageArt() {
  const box = useRef(null);
  const cut = (v) => box.current?.style.setProperty("--cut", `${v}%`);
  usePointer(box, (x) => cut(Math.min(100, Math.max(0, x * 100))), () => cut(56));
  useEffect(() => {
    const el = box.current;
    if (!el || still()) return undefined;
    return onScreen(el, () => { el.style.setProperty("--cut", "0%"); requestAnimationFrame(() => requestAnimationFrame(() => el.style.setProperty("--cut", "56%"))); });
  }, []);
  return (
    <div ref={box} className="ai-art-wipe">
      <img src={`${REEL}still-forest.sm.webp`} alt="" className="[image-rendering:pixelated]" />
      <span className="ai-art-sharp"><img src={`${REEL}still-forest.webp`} alt="" loading="lazy" /></span>
      <i className="ai-art-edge"><b /></i>
    </div>
  );
}

/* ── Audio: a wave whose bars give way to the pointer ── */
const BARS = range(64).map((i) => {
  const x = i / 63;
  const swell = Math.sin(Math.PI * x) ** 0.7;
  return Math.round(100 * (0.1 + 0.62 * swell * Math.abs(Math.sin(i * 0.52) * 0.6 + Math.sin(i * 1.37) * 0.4)));
});
function AudioArt() {
  const box = useRef(null);
  const pluck = (at) => [...box.current.children].forEach((bar, i) => {
    const near = at == null ? 0 : Math.exp(-(((i / 63 - at) / 0.055) ** 2));
    bar.style.transform = near > 0.02 ? `scaleY(${(1 + near * Math.min(3, 78 / BARS[i])).toFixed(2)})` : "";
  });
  usePointer(box, pluck, () => pluck(null));
  useEffect(() => onScreen(box.current, () => [...box.current.children].forEach((bar, i) =>
    play(bar, [{ scale: "1 0.05" }, { scale: "1 1" }], { duration: 620, delay: Math.abs(i - 32) * 9, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }))), []);
  return <div ref={box} className="ai-art-wave">{BARS.map((h, i) => <i key={i} style={{ height: `${h}%`, "--at": `${Math.round((i / 63) * 100)}%` }} />)}</div>;
}

/* ── 3D: a solid that turns with the pointer ── */
const { points, faces } = (() => {
  const p = (1 + Math.sqrt(5)) / 2;
  const pts = [];
  for (const a of [-1, 1]) for (const b of [-p, p]) pts.push([0, a, b], [a, b, 0], [b, 0, a]);
  const near = (a, b) => Math.abs(Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]) - 2) < 0.01;
  const tri = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if (near(a, b) && near(b, c) && near(a, c)) tri.push([a, b, c]);
  return { points: pts, faces: tri };
})();
const LIGHT = [-0.45, -0.7, 0.56];
const REST = [0.42, 0.5];
function shape(ax, ay) {
  const v = points.map(([x, y, z]) => {
    const y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
    return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)];
  });
  return faces.map((f) => {
    const n = [0, 1, 2].map((k) => (v[f[0]][k] + v[f[1]][k] + v[f[2]][k]) / 3); // the middle of a face points outwards
    const long = Math.hypot(...n);
    const bright = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / long);
    return {
      points: f.map((i) => `${(100 + v[i][0] * 44).toFixed(1)},${(100 + v[i][1] * 44).toFixed(1)}`).join(" "),
      style: { visibility: n[2] > 0 ? "visible" : "hidden", fill: `color-mix(in srgb, var(--h) ${Math.round(14 + bright * 86)}%, #0a0e14)` },
    };
  });
}
const RESTING = shape(...REST);
function SolidArt() {
  const box = useRef(null);
  const now = useRef([...REST]);
  const goal = useRef([...REST]);
  const frame = useRef(0);
  const turn = () => {
    cancelAnimationFrame(frame.current);
    const step = () => {
      const [a, b] = now.current, [ga, gb] = goal.current;
      now.current = [a + (ga - a) * 0.09, b + (gb - b) * 0.09];
      const done = Math.abs(ga - a) + Math.abs(gb - b) < 0.002;
      shape(...now.current).forEach((f, i) => {
        const el = box.current?.children[i];
        if (!el) return;
        el.setAttribute("points", f.points);
        Object.assign(el.style, f.style);
      });
      if (!done) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  const stage = useRef(null);
  usePointer(stage, (x, y) => { goal.current = [REST[0] - (y - 0.5) * 2.4, REST[1] + (x - 0.5) * 3.6]; if (!still()) turn(); }, () => { goal.current = [...REST]; if (!still()) turn(); });
  useEffect(() => {
    const leave = onScreen(stage.current, () => { now.current = [REST[0] - 0.7, REST[1] - 2.6]; turn(); });
    return () => { leave?.(); cancelAnimationFrame(frame.current); };
  }, []);
  return (
    <div ref={stage} className="ai-art-solid">
      <svg viewBox="0 0 200 200" className="h-full w-full">
        <g ref={box} strokeLinejoin="round" strokeWidth="1" stroke="color-mix(in srgb, var(--h) 55%, white)" strokeOpacity="0.5">
          {RESTING.map((f, i) => <polygon key={i} points={f.points} style={f.style} />)}
        </g>
      </svg>
    </div>
  );
}

/* ── Vision: a photo, and what is in it ── */
const FOUND = [["person", 33.2, 31.7, 14.6, 35.3], ["surfboard", 39.4, 59.4, 16.8, 10.8]];
function VisionArt() {
  return (
    <div className="ai-art-photo">
      <img src={`${REEL}still-surfer.webp`} alt="" loading="lazy" />
      {FOUND.map(([name, x, y, w, h], i) => (
        <span key={name} className="ai-art-box" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, "--i": i }}><b>{name}</b></span>
      ))}
    </div>
  );
}

const ART = { chat: ChatArt, video: VideoArt, image: ImageArt, audio: AudioArt, "3d": SolidArt, vision: VisionArt };

export default function StudioArt({ id, className = "", ...now }) {
  const Art = ART[id];
  return Art ? <div aria-hidden className={className}><Art {...now} /></div> : null;
}
