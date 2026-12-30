// Putting things on the pages: a signature, or text, ticks, lines and pictures.
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CalendarDays, Check, Circle, Image as Picture, Minus, PenLine, Pencil, Signature as Sign, Square, Type, X } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { baseName } from "../../parts/files";
import Note, { saying } from "../../parts/Note";
import { canvas, decode } from "../../parts/pictures";
import Board, { itemsFor, middle, useItems } from "./Board";
import { count, small } from "./marks";
import Signature from "./Signature";
import { FAMILY, writeThings } from "./things";

const TOOLS = {
  signature: { icon: Sign, label: "Signature" }, date: { icon: CalendarDays, label: "Date" },
  text: { icon: Type, label: "Text", draw: "box", hint: "Tap where the text begins." },
  tick: { icon: Check, label: "Tick", draw: "box", hint: "Tap where the tick goes. Tap again for another one." }, cross: { icon: X, label: "Cross", draw: "box", hint: "Tap where the cross goes. Tap again for another one." },
  box: { icon: Square, label: "Box", draw: "box", hint: "Drag from one corner to the other." }, ring: { icon: Circle, label: "Circle", draw: "box", hint: "Drag from one corner to the other." },
  line: { icon: Minus, label: "Line", draw: "line", hint: "Drag from one end to the other." }, arrow: { icon: ArrowUpRight, label: "Arrow", draw: "line", hint: "Drag to where the arrow points." },
  pen: { icon: Pencil, label: "Pen", draw: "pen", hint: "Draw with the mouse or a finger." }, picture: { icon: Picture, label: "Picture" },
};
const NAMES = { text: "Text", picture: "Picture", tick: "Tick", cross: "Cross", box: "Box", ring: "Circle", line: "Line", arrow: "Arrow", pen: "Drawing" };
const COLOR = { id: "color", label: "Colour", type: "color" }, LINE = { id: "line", label: "Thickness", type: "slider", min: 0.5, max: 12, step: 0.5, unit: " pt" };
const SET = {
  text: [{ id: "text", label: "Text", type: "area", rows: 2, wide: true }, { id: "size", label: "Size", type: "slider", min: 6, max: 72, unit: " pt" }, COLOR, { id: "font", label: "Letters", type: "choice", options: [["sans", "Plain"], ["serif", "With serifs"], ["mono", "Typewriter"]], wide: true }, { id: "bold", label: "Bold", type: "switch" }],
  tick: [COLOR], cross: [COLOR], line: [LINE, COLOR], arrow: [LINE, COLOR], pen: [LINE, COLOR], ring: [LINE, COLOR],
  box: [LINE, COLOR, { id: "fill", label: "Filled", type: "switch", hint: "It covers what is below, but does not remove it." }],
};

/** How a thing looks on the board; the same measures as in things.js. */
export function render(i, k) {
  const { kind, color = "#111111", line = 1.5 } = i, w = (i.w ?? 0) * k, h = (i.h ?? 0) * k, at = (p) => p.map(([x, y]) => `${x * w},${y * h}`);
  if (kind === "picture") return <img src={i.src} alt="" />;
  if (kind === "text") return <div className="pf-words" style={{ fontSize: i.size * k, fontFamily: FAMILY[i.font ?? "sans"], fontWeight: i.bold ? 700 : 400, color, opacity: i.text ? 1 : 0.45 }}>{i.text || "Text"}{/\n$/.test(i.text) ? " " : ""}</div>;
  if (kind === "box") return <div className="h-full w-full" style={i.fill ? { background: color } : { boxShadow: `inset 0 0 0 0 ${color}`, outline: `${line * k}px solid ${color}`, outlineOffset: (-line * k) / 2 }} />;
  const stroke = { fill: "none", stroke: color, strokeLinecap: "round", strokeLinejoin: "round" }, thick = Math.min(w, h);
  return (
    <svg aria-hidden overflow="visible" style={{ overflow: "visible" }}>
      {kind === "ring" && <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} {...stroke} strokeWidth={line * k} />}
      {kind === "tick" && <polyline points={at([[0.08, 0.55], [0.38, 0.86], [0.93, 0.12]]).join(" ")} {...stroke} strokeWidth={thick * 0.13} />}
      {kind === "cross" && [[[0.12, 0.12], [0.88, 0.88]], [[0.88, 0.12], [0.12, 0.88]]].map((p, n) => <polyline key={n} points={at(p).join(" ")} {...stroke} strokeWidth={thick * 0.12} />)}
      {["line", "arrow"].includes(kind) && <polyline points={at(i.points).join(" ")} {...stroke} strokeWidth={line * k} />}
      {kind === "arrow" && <polyline points={head(i.points.map(([x, y]) => [x * w, y * h]), (6 + line * 3) * k)} {...stroke} strokeWidth={line * k} />}
      {kind === "pen" && <path d={curve(i.points.map(([x, y]) => [x * w, y * h]))} {...stroke} strokeWidth={line * k} />}
    </svg>
  );
}
const head = ([a, b], g) => { const r = Math.atan2(b[1] - a[1], b[0] - a[0]); return [[b[0] + g * Math.cos(r + 2.6), b[1] + g * Math.sin(r + 2.6)], b, [b[0] + g * Math.cos(r - 2.6), b[1] + g * Math.sin(r - 2.6)]].map((p) => p.join(",")).join(" "); };
const curve = (p) => (p.length < 3 ? `M${p.map((q) => q.join(" ")).join("L")}` : `M${p[0].join(" ")}${p.slice(1).map((q, n) => { const next = p[n + 2]; return next ? `Q${q.join(" ")} ${(q[0] + next[0]) / 2} ${(q[1] + next[1]) / 2}` : `Q${q.join(" ")} ${q.join(" ")}`; }).join("")}`);

async function pictureOf(file) {
  const pic = await decode(file), k = Math.min(1, 1600 / Math.max(pic.width, pic.height)), c = canvas(pic.width * k, pic.height * k);
  c.getContext("2d").drawImage(pic, 0, 0, c.width, c.height);
  return { src: c.toDataURL("image/png"), ratio: c.width / c.height };
}

function Placer({ files: [file], values, set, kinds, start, hint }) {
  const it = useItems([file], values, set), now = useRef({ page: 0, W: 595, H: 842 }), pick = useRef(null);
  const [tool, setTool] = useState(null), [making, setMaking] = useState(false), [error, setError] = useState(null);
  const style = { color: "#14213d", size: 12, line: 1.5, font: "sans", bold: false, ...start, ...values.style };
  const put = (pic, wide, high, low) => { const { W, H } = now.current, w = Math.min(wide, W * 0.7, high * pic.ratio), h = Math.min(w / pic.ratio, H * 0.8); it.add({ kind: "picture", ratio: true, src: pic.src, sign: !!low, ...middle(it.items, now.current, w, h, low) }); };
  const byKeys = useRef(false), one = it.chosen?.id;
  useEffect(() => { if (one && byKeys.current) { byKeys.current = false; document.querySelector(".pf-thing[data-chosen]")?.focus(); } }, [one]);
  const fresh = it.chosen?.kind === "text" && !it.chosen.text ? it.chosen.id : null;
  useEffect(() => { if (fresh) document.querySelector(".pf-inspect textarea")?.focus(); }, [fresh]);
  const press = (id, byKey) => {
    setError(null); it.choose(null);
    if (id === "signature") { setTool(null); if (values.signature) put(values.signature, 170, 64, 0.78); else setMaking(true); return; }
    if (id === "date") { setTool(null); const sign = it.items.findLast((i) => i.sign && i.page === now.current.page), { w, h, ...at } = middle(it.items, now.current, 80, 15, 0.78); it.add({ ...at, ...(sign ? { x: Math.max(0, Math.min(sign.x, now.current.W - 80)), y: Math.min(sign.y + sign.h + 4, now.current.H - 16) } : {}), kind: "text", auto: true, text: new Date().toLocaleDateString(), size: style.size, color: style.color, font: style.font, bold: false }); return; }
    if (id === "picture") { setTool(null); pick.current.click(); return; }
    if (byKey && id !== "pen") { // without a mouse there is no place to tap: it goes to the middle, the arrow keys move it
      const { page, W, H } = now.current, far = ["line", "arrow"].includes(id), a = middle(it.items, now.current, far ? 120 : 15, far ? 60 : 15), from = [a.x, a.y + a.h], to = [a.x + a.w, a.y];
      byKeys.current = true;
      it.add(make({ page, W, H, ...a, from: far ? from : [a.x, a.y], to, tap: !far }, id));
      return;
    }
    setTool(tool === id ? null : id);
  };
  const make = ({ page, W, H, x, y, w, h, from, to, points, tap }, tool) => {
    const { color, size, line, font, bold } = style;
    if (tool === "text") { setTool(null); return { page, kind: "text", auto: true, x: tap ? from[0] : x, y: Math.max(0, tap ? from[1] - size * 0.6 : y), text: "", size, color, font, bold }; }
    if (tool === "tick" || tool === "cross") { const s = tap ? 15 : Math.max(8, w, h); return { page, kind: tool, ratio: true, color, x: Math.min(Math.max(0, tap ? from[0] - s / 2 : x), W - s), y: Math.min(Math.max(0, tap ? from[1] - s / 2 : y), H - s), w: s, h: s }; }
    if (tool !== "pen") setTool(null);
    if (tool === "box" || tool === "ring") return tap ? { page, kind: tool, color, line, x: Math.min(from[0], W - 90), y: Math.min(from[1], H - 40), w: 90, h: 40 } : { page, kind: tool, color, line, x, y, w: Math.max(w, 4), h: Math.max(h, 4) };
    if (tool === "line" || tool === "arrow") { if (tap) return null; const b = [Math.max(w, 1), Math.max(h, 1)]; return { page, kind: tool, color, line, least: 1, x, y, w: b[0], h: b[1], points: [from, to].map((p) => [(p[0] - x) / b[0], (p[1] - y) / b[1]]) }; }
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), l = Math.min(...xs), t = Math.min(...ys), b = [Math.max(1, Math.max(...xs) - l), Math.max(1, Math.max(...ys) - t)];
    return { page, kind: "pen", color, line, least: 1, x: l, y: t, w: b[0], h: b[1], points: points.map((p) => [(p[0] - l) / b[0], (p[1] - t) / b[1]]) };
  };
  if (making) return <Signature onDone={(pic) => { set({ signature: pic }); setMaking(false); put(pic, 170, 64, 0.78); }} onCancel={() => setMaking(false)} />;
  return (
    <>
      <Board file={file} it={it} start={now.current.page} draw={tool ? TOOLS[tool].draw : null} stay={["tick", "cross", "pen"].includes(tool)} make={(spot) => make(spot, tool)} repeat onPage={(p) => { now.current = p; }} render={render}
        nameOf={(i) => (i.kind === "text" && i.text ? `Text ${i.text.slice(0, 40)}` : NAMES[i.kind])} hint={tool ? TOOLS[tool].hint : it.items.length ? "Drag things to move them. Tap one to change it." : hint}
        tools={kinds.map((id) => { const { icon: Icon, label, draw } = TOOLS[id]; return <Button key={id} variant="secondary" aria-pressed={draw ? tool === id : undefined} data-on={tool === id || undefined} onClick={(e) => press(id, e.detail === 0)} icon={<Icon size={17} aria-hidden />}>{label}</Button>; }).concat(values.signature && kinds.includes("signature") ? <Button key="new" variant="subtle" onClick={() => setMaking(true)} icon={<PenLine size={16} aria-hidden />}>New signature</Button> : [])}
        below={(i, change) => {
          if (!SET[i.kind]) return null;
          const old = { ...style, fill: false, ...i };
          // the next thing starts with the looks that were chosen last
          return <Fields key={i.id} fields={SET[i.kind].filter((f) => f.id !== "line" || !i.fill)} values={old} onChange={(v) => { const [id, x] = Object.entries(v).find(([key, value]) => value !== old[key]) ?? []; if (!id) return; change({ [id]: x }); if (["color", "size", "line", "font", "bold"].includes(id)) set({ style: { ...values.style, [id]: x } }); }} />;
        }} />
      {error && <Note kind="error">{saying(error)}</Note>}
      <input ref={pick} type="file" accept="image/*" hidden aria-label="A picture for the page" onChange={async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) try { put(await pictureOf(f), 200, 260); } catch (x) { setError(x); } }} />
    </>
  );
}

const PDF = { kind: "files", saving: false, large: true, auto: small, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Save the PDF" };
async function run([file], v, name, note) {
  const items = itemsFor(file, v).filter((i) => i.kind !== "text" || i.text.trim());
  if (!items.length) return null;
  const { blob, signed } = await writeThings(file, items), pages = new Set(items.map((i) => i.page)).size;
  return { blob, name: `${baseName(file.name)}-${name}.pdf`, note: `${items.length} ${items.length === 1 ? "thing" : "things"} on ${count(pages)}${signed ? ". The digital signature that was in it is no longer valid" : ""}${note ? `. ${note}` : ""}` };
}

export const signPdf = {
  ...PDF, nothing: "Put your signature on the page, the signed file appears here.",
  note: "Puts a picture of your signature on the page, like on paper. It is not a digital certificate.",
  Stage: (props) => <Placer {...props} kinds={["signature", "date", "text", "tick"]} hint="Press Signature: draw it, type it, or take it from a photo." />,
  run: (files, v) => run(files, v, "signed"),
};
export const writeOnPdf = {
  ...PDF, nothing: "Put something on the page, the new file appears here.",
  Stage: (props) => <Placer {...props} kinds={["text", "tick", "cross", "box", "ring", "line", "arrow", "pen", "picture"]} hint="Choose what to add." />,
  run: (files, v) => run(files, v, "edited"),
};
