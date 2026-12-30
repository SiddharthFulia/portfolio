// Words on pictures: free text, memes, watermarks, the date.
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import Fields from "../../parts/Fields";
import { canvas, decode } from "../../parts/pictures";
import { problem } from "../../problem";
import { readMeta } from "./exif";
import Item, { Nine } from "./Item";
import { FONTS, drawn, fontOf, ready } from "./lib";
import { Presets } from "./parts";
import { studio } from "./Studio";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let scratch;
const pen = () => (scratch ??= canvas(8, 8).getContext("2d"));

// ── Setting words ──
const fontAt = (t, px) => `${t.bold ? 700 : 400} ${px}px ${fontOf(t.font)}`;
/** Where every line goes, in pixels of a picture of W x H. size is a share of the shorter side. With `tall` the words get smaller until they need no more than that share of the height, and stay on the picture. */
export function setWords(t, W, H) {
  let s = setOnce(t, W, H, t.size);
  if (!t.tall) return s;
  for (let i = 0; i < 40 && s.px > 6 && (s.h > t.tall * H || s.w > W); i++) s = setOnce(t, W, H, t.size * 0.93 ** (i + 1));
  return { ...s, y: t.angle || s.h >= H ? t.y : clamp(t.y, s.h / 2 / H, 1 - s.h / 2 / H) };
}
function setOnce(t, W, H, size) {
  const x = pen(), px = Math.max(4, (size / 100) * Math.min(W, H)), most = (t.wide ?? 0.92) * W, text = t.upper ? t.text.toLocaleUpperCase() : t.text;
  x.font = fontAt(t, px);
  const lines = text.split("\n").flatMap((row) => {
    const out = []; let line = "";
    for (const word of row.split(/(?<=\s)/)) { if (line && x.measureText((line + word).trimEnd()).width > most) { out.push(line.trimEnd()); line = word; } else line += word; }
    return [...out, line.trimEnd()];
  });
  const pad = t.look === "label" ? px * 0.32 : 0, w = Math.max(...lines.map((l) => x.measureText(l).width), px * 0.5), step = px * 1.16;
  return { lines, px, w: w + pad * 2, h: step * lines.length + pad * 2, step, pad };
}
export function paintWords(x, t, W, H) {
  if (!t.text.trim()) return;
  const s = setWords(t, W, H), left = -s.w / 2 + s.pad, right = s.w / 2 - s.pad;
  x.save(); x.translate(t.x * W, (s.y ?? t.y) * H); x.rotate(((t.angle ?? 0) * Math.PI) / 180); x.globalAlpha = (t.alpha ?? 100) / 100;
  if (t.look === "label") { x.fillStyle = t.back; x.beginPath(); x.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, s.px * 0.22); x.fill(); }
  x.font = fontAt(t, s.px); x.textBaseline = "middle"; x.textAlign = t.align ?? "center"; x.lineJoin = "round";
  const at = t.align === "left" ? left : t.align === "right" ? right : 0;
  s.lines.forEach((l, i) => {
    const y = -s.h / 2 + s.pad + s.step * (i + 0.52);
    if (t.look === "outline") { x.strokeStyle = t.back; x.lineWidth = s.px * 0.17; x.strokeText(l, at, y); }
    if (t.look === "shadow") { x.shadowColor = "rgba(0,0,0,.65)"; x.shadowBlur = s.px * 0.28; x.shadowOffsetY = s.px * 0.05; }
    if (t.look === "glow") { x.shadowColor = t.back; x.shadowBlur = s.px * 0.7; x.fillStyle = t.color; x.fillText(l, at, y); x.shadowBlur = s.px * 0.3; }
    x.fillStyle = t.color; x.fillText(l, at, y); x.shadowColor = "transparent";
  });
  x.restore();
}
const loadAll = (items) => Promise.all(items.map((t) => ready(fontAt(t, 40))));

// ── An editor for several pieces of text ──
const LOOKS = [["plain", "Plain"], ["shadow", "Shadow"], ["outline", "Outline"], ["label", "Label"], ["glow", "Glow"]];
const id = () => Math.random().toString(36).slice(2, 8);
const change = (work, one, next) => work.set((s) => ({ ...s, items: s.items.map((t) => (t.id === one ? { ...t, ...(typeof next === "function" ? next(t) : next) } : t)) }));
const drop = (work, one) => work.set((s) => ({ ...s, items: s.items.filter((t) => t.id !== one), on: s.items.find((t) => t.id !== one)?.id }));

function WordsOver({ state, work, small }) {
  return state.items.map((t) => {
    const s = setWords(t, small.width, small.height);
    return <Item key={t.id} on={t.id === state.on} x={t.x} y={s.y ?? t.y} w={s.w / small.width} h={s.h / small.height} angle={t.angle} label={`The words “${t.text.slice(0, 30)}”`} onPick={() => state.on !== t.id && work.set({ on: t.id })} onMove={(x, y) => change(work, t.id, { x, y })} onSize={(f) => change(work, t.id, { size: clamp(t.size * f, 1.5, 60) })} onDelete={() => drop(work, t.id)} />;
  });
}
const FIELDS = [
  { id: "font", label: "Letters", type: "choice", options: FONTS.map(([k, n]) => [k, n]) },
  { id: "color", label: "Colour", type: "color" }, { id: "back", label: "Second colour", type: "color", when: (t) => ["outline", "label", "glow"].includes(t.look) },
  { id: "size", label: "Size", type: "slider", min: 1.5, max: 60, step: 0.5, show: (n) => Math.round(n) }, { id: "angle", label: "Turned", type: "slider", min: -90, max: 90, unit: "°" },
  { id: "wide", label: "Longest line", type: "slider", min: 0.15, max: 1, step: 0.01, show: (n) => `${Math.round(n * 100)}%` }, { id: "align", label: "Lines", type: "choice", options: [["left", "Left"], ["center", "Middle"], ["right", "Right"]] },
  { id: "bold", label: "Bold", type: "switch" }, { id: "upper", label: "Capital letters", type: "switch" },
];
function WordsSet({ state, work, v, set }) {
  const t = state.items.find((i) => i.id === state.on) ?? state.items[0], area = useRef(null);
  const add = () => { const n = { ...(t ?? state.first), id: id(), text: "New words", x: 0.5, y: 0.5, angle: 0 }; work.set((s) => ({ ...s, items: [...s.items, n], on: n.id })); setTimeout(() => { area.current?.focus(); area.current?.select(); }, 60); };
  return (
    <>
      {"bar" in v && <Fields values={v} onChange={set} fields={[{ id: "bar", label: "White space above the picture", type: "switch" }, { id: "barText", label: "Words above", type: "area", rows: 2, when: (x) => x.bar }]} />}
      <div className="im-tabs">
        {state.items.map((i) => <Button variant="bare" key={i.id} className="im-chip" aria-pressed={i === t} onClick={() => work.set({ on: i.id })}><span>{i.text.trim().split("\n")[0].slice(0, 18) || "Empty"}</span></Button>)}
        <Button variant="tonal" onClick={add} icon={<Plus size={16} aria-hidden />}>Add words</Button>
      </div>
      {t && (
        <>
          <div className="im-with-x">
            <textarea ref={area} className="tl-input tl-area" rows={2} aria-label="Your words" value={t.text} onChange={(e) => change(work, t.id, { text: e.target.value })} />
            <Button variant="subtle" onClick={() => drop(work, t.id)} aria-label="Delete these words" icon={<Trash2 size={17} aria-hidden />} />
          </div>
          <Presets label="Look" list={LOOKS.map(([look, name]) => [name, { look }])} v={t} set={(n) => change(work, t.id, n)} />
          <Fields fields={FIELDS} values={t} onChange={(n) => change(work, t.id, n)} />
        </>
      )}
    </>
  );
}
const item = (p) => ({ id: "a", text: "", x: 0.5, y: 0.5, size: 12, color: "#ffffff", back: "#111111", font: "sans", look: "shadow", bold: true, upper: false, align: "center", angle: 0, wide: 0.92, ...p });
async function paintAll(pic, state, bar) {
  await loadAll([...state.items, item({ font: "sans" })]);
  const W = pic.width, H = pic.height; let top = 0, b = null;
  if (bar?.trim()) { b = item({ text: bar, size: 7.5, color: "#111111", look: "plain", bold: true, align: "left", wide: 0.94 }); b.set = setWords(b, W, H); top = Math.round(b.set.h + b.set.px * 0.9); }
  const c = canvas(W, H + top), x = c.getContext("2d");
  if (b) { x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, top); const s = b.set; x.font = fontAt(b, s.px); x.fillStyle = "#111111"; x.textBaseline = "middle"; s.lines.forEach((l, i) => x.fillText(l, W * 0.03, s.px * 0.5 + s.step * (i + 0.5))); }
  x.drawImage(pic, 0, top); x.translate(0, top); state.items.forEach((t) => paintWords(x, t, W, H));
  return c;
}
/** The words lie on the picture only, also when there is a white bar above it. */
const Inset = (props) => { const { small, live, v } = props, c = live?.value, top = v.bar && c ? 1 - small.height / (c.height * (small.width / c.width)) : 0; return <div className="im-inset" style={{ top: `${Math.max(0, top) * 100}%` }}><WordsOver {...props} /></div>; };
export const textOnImage = studio({
  sample: "mountain", tag: "text", many: false, Over: Inset, Controls: WordsSet, state: (s) => s.items,
  start: { on: "a", first: item({ id: "z" }), items: [item({ id: "a", text: "Up here it is quiet", font: "serif", bold: false, size: 17, y: 0.3 }), item({ id: "b", text: "Third day, 2 140 m", size: 5.5, y: 0.47, look: "label", back: "#f6b23c", color: "#1a1206" })] },
  onOpen: { on: "a", items: [item({ id: "a", text: "Your words", font: "serif", bold: false, size: 17, y: 0.5 })] },
  said: () => "Drag the words, or pull the corner to make them larger.",
  fields: [], draw: (pic, _, { state }) => paintAll(pic, state),
});
const shout = (p) => item({ font: "impact", look: "outline", back: "#000000", bold: false, upper: true, size: 14, wide: 0.96, tall: 0.46, ...p });
export const memeMaker = studio({
  sample: "robot", tag: "meme", many: false, Over: Inset, Controls: WordsSet, state: (s) => s.items,
  start: { on: "a", first: shout({ id: "z" }), items: [shout({ id: "a", text: "One more chapter", y: 0.11 }), shout({ id: "b", text: "It is 3 in the morning", y: 0.89 })] },
  onOpen: { on: "a", items: [shout({ id: "a", text: "Top text", y: 0.11 }), shout({ id: "b", text: "Bottom text", y: 0.89 })] },
  said: () => "Drag the words anywhere.",
  fields: [{ id: "bar", label: "White space above the picture", type: "switch", hidden: true }, { id: "barText", label: "Words above", type: "area", default: "Nobody:\nMe after the library closes:", hidden: true }],
  draw: (pic, v, { state }) => paintAll(pic, state, v.bar ? v.barText : ""),
});

// ── Watermark ──
/** Size of one mark in pixels. */
function markSize(v, W, H, logo) {
  if (v.kind === "logo" && logo) { const w = (v.size / 100) * W * 1.6; return { w, h: (w * logo.height) / logo.width }; }
  const words = (size) => setOnce({ text: v.words || " ", font: v.font, bold: true, look: "plain", wide: 40 }, W, H, size), s = words(v.size * 0.8);
  // a single mark that is wider than the picture would lose its beginning and its end
  return v.tiled || s.w <= W * 0.95 ? s : words((v.size * 0.8 * W * 0.95) / s.w);
}
function useLogo(src) {
  const [pic, setPic] = useState(null);
  useEffect(() => { let here = true; setPic(null); if (src) logoOf(src).then((p) => here && setPic(p)); return () => { here = false; }; }, [src]);
  return pic;
}
const logos = new Map();
const logoOf = (src) => { if (!logos.has(src)) logos.set(src, fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b))); return logos.get(src); };
function MarkOver({ v, set, state, small }) {
  const logo = useLogo(state.logo); if (v.tiled || (v.kind === "logo" && !logo)) return null;
  const m = markSize(v, small.width, small.height, logo), w = m.w / small.width, h = m.h / small.height, [x, y] = spot(v, w, h);
  return <Item x={x} y={y} w={w} h={h} angle={v.angle} label="Your mark" onMove={(a, b) => set({ ...v, x: w >= 1 ? 50 : clamp(((a - w / 2) / (1 - w)) * 100, 0, 100), y: h >= 1 ? 50 : clamp(((b - h / 2) / (1 - h)) * 100, 0, 100) })} onSize={(f) => set({ ...v, size: Math.round(clamp(v.size * f, 2, 60)) })} />;
}
/** x and y say how much of the free space is on the left and above; a small edge always stays. */
const spot = (v, w, h) => { const g = 0.025; return [w >= 1 ? 0.5 : g + w / 2 + (v.x / 100) * Math.max(0, 1 - w - 2 * g), h >= 1 ? 0.5 : g + h / 2 + (v.y / 100) * Math.max(0, 1 - h - 2 * g)]; };
function MarkSet({ v, set, state, work }) {
  const input = useRef(null);
  const take = async (f) => {
    if (!f) return;
    try { const pic = await decode(f), k = Math.min(1, 640 / Math.max(pic.width, pic.height)); work.set((s) => ({ ...s, logo: drawn(pic, pic.width * k, pic.height * k).toDataURL("image/png"), values: { ...s.values, kind: "logo" } })); } catch (e) { notice.warning(e.message); }
  };
  return (
    <>
      <Fields values={v} onChange={set} fields={[{ id: "kind", label: "Mark", type: "choice", options: [["words", "Words"], ["logo", "A logo"]], wide: true }, { id: "words", label: "Words", type: "text", when: (x) => x.kind === "words", wide: true }]} />
      {v.kind === "logo" && <div className="im-row"><Button variant="secondary" onClick={() => input.current.click()} icon={<ImagePlus size={16} aria-hidden />}>{state.logo ? "Another logo" : "Open your logo"}</Button>{state.logo && <><img src={state.logo} alt="Your logo" className="im-logo" /><Button variant="subtle" aria-label="Remove the logo" onClick={() => work.set({ logo: "" })} icon={<X size={16} aria-hidden />} /></>}<input ref={input} type="file" hidden accept="image/*" onChange={(e) => { take(e.target.files[0]); e.target.value = ""; }} /></div>}
      {!v.tiled && <div><p className="tl-label mb-2">Place</p><Nine x={v.x / 100} y={v.y / 100} onPick={(x, y) => set({ ...v, x: x * 100, y: y * 100 })} /></div>}
    </>
  );
}
export const watermarkImage = studio({
  sample: "surfer", tag: "marked", Over: MarkOver, Controls: MarkSet, start: { logo: "" }, state: (s) => s.logo,
  said: (v) => (v.tiled ? "" : "Drag the mark to its place."),
  fields: [
    { id: "kind", label: "Mark", type: "choice", options: [["words", "Words"], ["logo", "A logo"]], hidden: true }, { id: "words", label: "Words", type: "text", default: "© Your name", hidden: true },
    { id: "x", label: "Across", type: "slider", min: 0, max: 100, step: 0.1, default: 100, hidden: true }, { id: "y", label: "Down", type: "slider", min: 0, max: 100, step: 0.1, default: 100, hidden: true },
    { id: "tiled", label: "All over the picture", type: "switch", hint: "Harder to cut off." },
    { id: "size", label: "Size", type: "slider", min: 2, max: 60, default: 9 }, { id: "alpha", label: "Strength", type: "slider", min: 5, max: 100, default: 75, unit: "%" }, { id: "angle", label: "Turned", type: "slider", min: -90, max: 90, default: 0, unit: "°" }, { id: "gap", label: "Space between", type: "slider", min: 10, max: 300, default: 90, unit: "%", when: (v) => v.tiled },
    { id: "font", label: "Letters", type: "choice", options: FONTS.map(([k, n]) => [k, n]), when: (v) => v.kind === "words" }, { id: "color", label: "Colour", type: "color", default: "#ffffff", when: (v) => v.kind === "words" },
  ],
  async draw(pic, v, { state }) {
    const W = pic.width, H = pic.height, c = canvas(W, H), x = c.getContext("2d"); x.drawImage(pic, 0, 0);
    if (v.kind === "logo" && !state.logo) return c;
    if (v.kind === "words" && !v.words.trim()) problem("Write the words of your mark.");
    const logo = v.kind === "logo" ? await logoOf(state.logo) : null; if (!logo) await ready(fontAt({ font: v.font, bold: true }, 40));
    const m = markSize(v, W, H, logo), one = canvas(Math.ceil(m.w * 1.12), Math.ceil(m.h * 1.2)), y = one.getContext("2d");
    if (logo) y.drawImage(logo.width > m.w * 2 ? drawn(logo, m.w, m.h) : logo, m.w * 0.06, m.h * 0.1, m.w, m.h); else paintWords(y, { text: v.words, size: (100 * m.px) / Math.min(one.width, one.height), font: v.font, bold: true, color: v.color, look: "shadow", x: 0.5, y: 0.5, wide: 40 }, one.width, one.height);
    x.globalAlpha = v.alpha / 100;
    const put = (a, b) => { x.save(); x.translate(a, b); x.rotate((v.angle * Math.PI) / 180); x.drawImage(one, -one.width / 2, -one.height / 2); x.restore(); };
    if (!v.tiled) { const [a, b] = spot(v, m.w / W, m.h / H); put(a * W, b * H); return c; }
    // a brick pattern in the direction of the words, large enough for the turned corners
    const gx = m.w * (1 + v.gap / 100), gy = m.h * (1 + (v.gap / 100) * Math.max(1.6, m.w / m.h / 3)), reach = Math.hypot(W, H) / 2 + gx, a = (v.angle * Math.PI) / 180;
    for (let r = -Math.ceil(reach / gy); r * gy < reach; r++) for (let k = -Math.ceil(reach / gx); k * gx < reach; k++) { const u = (k + (r % 2 ? 0.5 : 0)) * gx, w = r * gy, px = W / 2 + u * Math.cos(a) - w * Math.sin(a), py = H / 2 + u * Math.sin(a) + w * Math.cos(a); if (px > -gx && px < W + gx && py > -gx && py < H + gx) put(px, py); }
    return c;
  },
});

// ── The date ──
const dates = new WeakMap();
/** When a photo was taken, from the camera or, failing that, from the file. */
export async function takenAt(file) {
  if (dates.has(file)) return dates.get(file);
  let out = null; try { const { taken } = readMeta(new Uint8Array(await file.arrayBuffer())); if (/^\d{4}-\d\d-\d\d/.test(taken ?? "")) out = { at: taken.slice(0, 16), camera: true }; } catch { /* no picture */ }
  if (!out) { const d = new Date(file.lastModified || Date.now()); out = { at: new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace("T", " "), camera: false }; }
  dates.set(file, out); return out;
}
const MONTHS = "January February March April May June July August September October November December".split(" ");
export function dateWords(at, form) {
  const [, y, m, d, t] = /^(\d{4})-(\d\d)-(\d\d)(?: (\d\d:\d\d))?/.exec(at); const month = MONTHS[m - 1];
  return { retro: `'${y.slice(2)} ${String(Number(m)).padStart(2, " ")} ${String(Number(d)).padStart(2, " ")}`, long: `${Number(d)} ${month} ${y}`, us: `${month} ${Number(d)}, ${y}`, iso: `${y}-${m}-${d}`, dots: `${d}.${m}.${y}`, slash: `${d}/${m}/${y}`, time: `${Number(d)} ${month} ${y}, ${t ?? ""}`.replace(/, $/, "") }[form];
}
const Taken = ({ file, own, v, set }) => {
  const [got, setGot] = useState(null);
  useEffect(() => { let here = true; if (file) takenAt(file).then((d) => here && setGot(d)); return () => { here = false; }; }, [file]);
  return <>
    {got && own && !v.own && <p className="tl-hint">{got.camera ? `The camera wrote down ${dateWords(got.at, "time")}.` : "This picture has no date from a camera, so the date of the file is taken."}</p>}
    <div><p className="tl-label mb-2">Place</p><Nine x={Number(v.at[0]) / 2} y={Number(v.at[1]) / 2} onPick={(x, y) => set({ ...v, at: `${x * 2}${y * 2}` })} /></div>
  </>;
};
export const dateStamp = studio({
  sample: "mountain", tag: "dated", Controls: Taken,
  fields: [
    { id: "form", label: "Written as", type: "choice", options: [["retro", "'98 12 24, like old cameras"], ["long", "24 December 1998"], ["us", "December 24, 1998"], ["iso", "1998-12-24"], ["dots", "24.12.1998"], ["slash", "24/12/1998"], ["time", "With the time"]] },
    { id: "own", label: "Another date for all", type: "date", hint: "Leave it empty to take the date of each photo." },
    { id: "color", label: "Colour", type: "color", default: "#ff8a1f" }, { id: "size", label: "Size", type: "slider", min: 2, max: 15, step: 0.5, default: 6 }, { id: "glow", label: "Glow of old film", type: "switch", default: true }, { id: "at", label: "Place", type: "text", default: "22", hidden: true },
  ],
  async draw(pic, v, { file }) {
    const words = dateWords(/^\d{4}-\d\d-\d\d$/.test(v.own) ? v.own : (await takenAt(file)).at, v.form), retro = v.form === "retro", t = item({ text: words, size: v.size, color: v.color, back: "#ff4d00", font: retro ? "mono" : "sans", bold: true, look: v.glow ? "glow" : "plain" });
    await ready(fontAt(t, 40)); const c = canvas(pic.width, pic.height), x = c.getContext("2d"), s = setWords(t, c.width, c.height), g = Math.min(c.width, c.height) * 0.05, [a, b] = [...v.at].map((n) => Number(n) / 2);
    x.drawImage(pic, 0, 0); paintWords(x, { ...t, x: (g + s.w / 2 + a * (c.width - s.w - 2 * g)) / c.width, y: (g + s.h / 2 + b * (c.height - s.h - 2 * g)) / c.height }, c.width, c.height);
    return c;
  },
});
