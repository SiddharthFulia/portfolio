// "This is one of so many tools, games and demos": every one of them as a spine on
// a few long shelves, coloured as in the Workbench. The page somebody is on
// opens there as a card, and a press on it opens the Workbench. A pointer, or a
// finger going sideways, riffles through the others; each of those leads to itself.
//
// Drawn on one canvas, only while something moves. The card is a normal element
// over it: its shelf parts for it, the others keep their place.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DownOutlined } from "@ant-design/icons";
import { THINGS, placeOf } from "../../../../data/things";
import { openWorkbench } from "../../../../lib/workbench";
import { useCalm } from "../../../effects/calm";
import { Crop } from "../../nav/workbench/pictures";
import { useSiteTheme } from "../../theme";
import { Button } from "../../../ui";
import "./shelf.css";

const N = THINGS.length;
const RESTS = 90;    // ms a pointer stays before the picture is fetched
const GO_HOME = 700; // ms after it left
const SLIDE = 6;     // px a finger goes sideways before it means the shelf
const START = Math.max(0, THINGS.findIndex((t) => t.entry.path === "/chess"));

// The same thing always has the same height and shade: books, not a bar code.
const vary = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const HIGH = THINGS.map((_, i) => 0.7 + 0.3 * vary(i));
const SHADE = THINGS.map((_, i) => 0.75 + 0.25 * vary(i + 5000));

function shelfDrawing({ stage, canvas, card, home, calm }) {
  const g = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1, rows = 1, gap = 0, cw = 0, ch = 0, rh = 0, first = [], ink = "#fff", board = "#333", hues = [], rest = 0.4;
  let at = home, open = 0, shown = false, x = 0, y = 0, placed = false, frame = 0, last = 0;
  const parted = [], where = [];
  const rowOf = (i) => { let r = rows - 1; while (first[r] > i) r--; return r; };
  const size = (r) => first[r + 1] - first[r];

  const paint = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const lx = x + cw / 2, ly = y + ch / 2, reach = Math.min(230, W * 0.4);
    for (let r = 0; r < rows; r++) {
      const n = size(r), slot = (cw + 10) * parted[r], pitch = (W - slot) / n, foot = r * (rh + gap) + rh;
      const dy = Math.max(0, Math.abs(foot - rh / 2 - ly) - ch / 2);
      for (let j = 0; j < n; j++) {
        const i = first[r] + j, mine = i === home;
        const a = Math.round((j * pitch + (j > where[r] ? slot : 0)) * dpr) / dpr;
        const b = Math.round(((j + 1) * pitch + (j > where[r] ? slot : 0)) * dpr) / dpr;
        const dx = Math.max(0, Math.abs(a - lx) - cw / 2), near = open * Math.exp(-(dx * dx + dy * dy * 2) / (reach * reach / 5));
        g.globalAlpha = mine ? 1 : (rest + (1 - rest) * near) * SHADE[i];
        g.fillStyle = mine ? ink : hues[i];
        const h = rh * (mine ? 1 : HIGH[i] + (1 - HIGH[i]) * near * 0.6);
        g.fillRect(a, foot - h, Math.max(1 / dpr, b - a - Math.max(1, Math.round(pitch * 0.22 * dpr)) / dpr), h);
      }
      g.globalAlpha = 1; g.fillStyle = board; g.fillRect(0, foot + 2, W, 1);
    }
    card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    card.style.clipPath = open > 0.995 ? "none" : `inset(${((1 - open) * 18).toFixed(1)}% ${((1 - open) * 50).toFixed(2)}% round 12px)`;
    card.style.opacity = Math.min(1, open * 3);
  };

  const step = (now) => {
    const dt = Math.min(50, now - last || 16); last = now;
    const to = (v, goal, ms) => { const w = v + (goal - v) * (calm ? 1 : 1 - Math.exp(-dt / ms)); return Math.abs(goal - w) < 0.002 * (ms > 100 ? 1 : 100) ? goal : w; };
    const r = rowOf(at), n = size(r), gx = (at - first[r]) * (W - cw - 10) / n + 5;
    const gy = Math.max(0, Math.min(H - ch, r * (rh + gap) + (rh - ch) / 2));
    if (!placed) { x = gx; y = gy; placed = true; }
    x = to(x, gx, 34); y = to(y, gy, 70);
    open = to(open, shown ? 1 : 0, 170);
    let busy = x !== gx || y !== gy || open !== (shown ? 1 : 0);
    where[r] = at - first[r];
    for (let k = 0; k < rows; k++) { const goal = k === r && shown ? 1 : 0; parted[k] = to(parted[k], goal, 130); busy ||= parted[k] !== goal; }
    paint();
    frame = busy ? requestAnimationFrame(step) : 0;
    if (!frame) last = 0;
  };
  const wake = () => { frame ||= requestAnimationFrame(step); };

  const read = () => {
    const css = getComputedStyle(stage), num = (name) => parseFloat(css.getPropertyValue(name));
    rows = num("--rows"); gap = num("--gap"); cw = num("--card-w"); ch = num("--card-h");
    W = stage.clientWidth; H = stage.clientHeight; rh = (H - gap * (rows - 1) - 3) / rows;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    first = Array.from({ length: rows + 1 }, (_, r) => Math.round((r * N) / rows));
    for (let r = 0; r < rows; r++) { parted[r] ??= 0; where[r] ??= 0; }
    placed = false;
  };
  const colours = () => {
    const probe = document.createElement("i"), seen = {};
    stage.append(probe);
    const of = (c) => (seen[c] ??= ((probe.style.color = c), getComputedStyle(probe).color));
    // Bound in cloth, not in plastic: on paper the hues of the site are too loud for so many.
    const light = document.documentElement.dataset.theme === "light", cloth = light ? 68 : 84;
    hues = THINGS.map((t) => of(`color-mix(in srgb, ${t.hue} ${cloth}%, ${light ? "#2a1f2e" : "#8b8793"})`));
    ink = of("var(--text-1)"); board = of("var(--line-strong)"); rest = light ? 0.42 : 0.36;
    probe.remove();
  };
  const sizes = new ResizeObserver(() => { read(); wake(); });
  colours(); read(); sizes.observe(stage); wake();

  return {
    go: (i) => { at = i; wake(); },
    show: () => { shown = true; wake(); },
    recolour: () => { colours(); wake(); },
    onCard: (px, py) => px >= x && px <= x + cw && py >= y && py <= y + ch,
    /** The thing under a point of the stage. */
    find: (px, py) => {
      const r = Math.max(0, Math.min(rows - 1, Math.floor(py / (rh + gap)))), n = size(r);
      return first[r] + Math.max(0, Math.min(n - 1, Math.floor((px / W) * n)));
    },
    end: () => { cancelAnimationFrame(frame); sizes.disconnect(); },
  };
}

export default function Shelf({ pathname, search }) {
  const stage = useRef(null), canvas = useRef(null), card = useRef(null), way = useRef(null), drawing = useRef(null);
  const calm = useCalm(), theme = useSiteTheme(), navigate = useNavigate();
  const place = useMemo(() => placeOf(pathname, search), [pathname, search]);
  const home = place < 0 ? START : place;
  const [seen, setSeen] = useState(false);     // on the screen: now it may open, and its picture be fetched
  const [at, setAt] = useState(home);
  const [rested, setRested] = useState(home);
  const [ready, setReady] = useState(true);    // not in the moment a tap has just opened another card
  const wait = useRef(0), hand = useRef({});

  useEffect(() => {
    const d = shelfDrawing({ stage: stage.current, canvas: canvas.current, card: card.current, home, calm });
    drawing.current = d;
    const io = new IntersectionObserver((news) => { if (news.some((e) => e.isIntersecting)) { setSeen(true); d.show(); io.disconnect(); } }, { threshold: calm ? 0 : 0.5 });
    io.observe(stage.current);
    return () => { d.end(); io.disconnect(); clearTimeout(wait.current); };
  }, [home, calm]);
  useEffect(() => drawing.current.recolour(), [theme]);

  const go = (i) => {
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setRested(i), RESTS);
    setAt(i);
    drawing.current.go(i);
  };
  const spot = (e) => { const b = stage.current.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const from = (e) => { hand.current = { x: e.clientX, y: e.clientY, slid: false }; };
  const move = (e) => {
    const h = hand.current;
    if (h.x === e.clientX && h.y === e.clientY) return; // the page moved, not the hand
    if (e.pointerType === "mouse") from(e);
    else if (!h.slid && Math.abs(e.clientX - h.x) < SLIDE) return;
    else h.slid = true;
    go(drawing.current.find(...spot(e)));
  };
  // A finger can also press a spine: that opens it, and a second press goes there.
  const lift = (e) => {
    if (e.pointerType === "mouse" || hand.current.slid || drawing.current.onCard(...spot(e))) return;
    setReady(false);
    setTimeout(() => setReady(true), 350);
    go(drawing.current.find(...spot(e)));
  };
  const leave = (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(wait.current);
    wait.current = setTimeout(() => go(home), GO_HOME);
  };

  const { entry, hue } = THINGS[at];
  const leads = at === place ? null : entry.path; // the page one is on: to the Workbench
  const open = () => openWorkbench(way.current);
  const press = (e) => {
    if (!ready) return;
    if (!leads) open();
    else if (!e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); navigate(leads); }
  };
  return (
    <section aria-labelledby="one-head" className="one">
      <h2 id="one-head" className="one-head text-h2">
        {place >= 0 && "This is one of "}<span className="serif-accent text-grad">{N}</span> tools, games and demos
      </h2>
      <Button ref={way} onClick={open} className="one-open !min-h-[48px] !rounded-full !px-6 !text-[15px] !font-semibold">
        Open the Workbench <DownOutlined aria-hidden className="one-down" /><span aria-hidden className="one-bars" />
      </Button>
      <div ref={stage} className="one-stage">
        <canvas ref={canvas} aria-hidden className="one-lines" />
        <div ref={card} aria-hidden className="one-card" style={{ "--h": hue, opacity: 0 }}>
          <span className="one-pic">{seen && rested === at && <Crop key={entry.path} entry={entry} className="!absolute inset-0" />}</span>
          <span className="one-name">{entry.title}</span>
        </div>
        {/* For the hand only: the button above and the search in the menu are the same for the keyboard. */}
        <a href={(ready && leads) || undefined} tabIndex={-1} aria-hidden draggable={false} className="one-hit"
          onClick={press} onPointerEnter={from} onPointerDown={from} onPointerMove={move} onPointerUp={lift} onPointerLeave={leave} />
      </div>
    </section>
  );
}
