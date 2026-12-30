// What goes around a picture, and cutting one into pieces.
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import { baseName } from "../../parts/files";
import { canvas } from "../../parts/pictures";
import { problem } from "../../problem";
import useUrl from "../../parts/useUrl";
import { RATIOS, Ratios, ratioOf } from "./CropBox";
import { EXT, cover, drawn, fileOf, fontOf, keepAs, onlyFirst, sayAll } from "./lib";
import { Desk, Open, Save, Stage, useExample, useLive, usePicture, zipOf } from "./parts";
import { studio } from "./Studio";
import Fields from "../../parts/Fields";

// ── Frames ──
const wide = (v) => v.width / 100;
const FRAMES = {
  line: ["Line", { width: 4, color: "#ffffff" }],
  mat: ["White mount", { width: 14, color: "#f8f5ee" }],
  instant: ["Instant photo", { width: 6, color: "#fbfaf6" }],
  double: ["Two lines", { width: 6, color: "#f6b23c" }],
  shadow: ["Floating", { width: 9, color: "#ece6dc" }],
  film: ["Film strip", { width: 9, color: "#0d0d10" }],
  wood: ["Wood", { width: 9, color: "#7a5230" }],
};
export const frameImage = studio({
  sample: "mountain", tag: "framed",
  Controls: ({ v, set }) => <div className="im-presets" role="group" aria-label="Frame">{Object.entries(FRAMES).map(([id, [name, p]]) => <Button variant="bare" key={id} aria-pressed={v.style === id} onClick={() => set({ ...v, ...p, style: id })}>{name}</Button>)}</div>,
  fields: [
    { id: "style", label: "Frame", type: "choice", options: Object.entries(FRAMES).map(([id, [n]]) => [id, n]), default: "mat", hidden: true },
    { id: "width", label: "Width", type: "slider", min: 1, max: 30, step: 0.5, default: 14, unit: "%" }, { id: "color", label: "Colour", type: "color", default: "#f8f5ee" },
    { id: "words", label: "Words under the photo", type: "text", default: "Winter, day three", when: (v) => v.style === "instant", wide: true },
  ],
  async draw(pic, v) {
    const s = Math.min(pic.width, pic.height), m = Math.max(1, Math.round(wide(v) * s)), W = pic.width, H = pic.height, L = Math.max(1, s * 0.004);
    const page = (l, t, r, b, back = v.color) => { const c = canvas(W + l + r, H + t + b), x = c.getContext("2d"); x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); return [c, x]; };
    if (v.style === "line") { const [c, x] = page(m, m, m, m); x.drawImage(pic, m, m); return c; }
    if (v.style === "double") { const g = Math.max(1, Math.round(m * 0.28)), [c, x] = page(m, m, m, m); x.clearRect(g, g, c.width - 2 * g, c.height - 2 * g); x.fillStyle = v.color; x.fillRect(m - g, m - g, W + 2 * g, H + 2 * g); x.globalCompositeOperation = "destination-over"; x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "source-over"; x.drawImage(pic, m, m); return c; }
    if (v.style === "mat") {
      const [c, x] = page(m, m, m, Math.round(m * 1.15)), b = Math.max(2, s * 0.012), q = [[m - b, m - b], [m + W + b, m - b], [m + W + b, m + H + b], [m - b, m + H + b]], i = [[m, m], [m + W, m], [m + W, m + H], [m, m + H]];
      // the cut edge of the board: light from the top left
      ["#cfc8bb", "#ffffff", "#ffffff", "#ddd6c9"].forEach((col, k) => { x.fillStyle = col; x.beginPath(); x.moveTo(...q[k]); x.lineTo(...q[(k + 1) % 4]); x.lineTo(...i[(k + 1) % 4]); x.lineTo(...i[k]); x.fill(); });
      x.drawImage(pic, m, m); return c;
    }
    if (v.style === "instant") {
      const foot = Math.round(m * 1.2 + s * 0.17), [c, x] = page(m, m, m, foot); x.drawImage(pic, m, m); x.strokeStyle = "rgba(0,0,0,.16)"; x.lineWidth = L; x.strokeRect(m, m, W, H);
      if (v.words.trim()) { const f = fontOf("hand"); let size = s * 0.085; x.font = `${size}px ${f}`; const w = x.measureText(v.words).width; if (w > W * 0.94) size *= (W * 0.94) / w; x.font = `${size}px ${f}`; x.fillStyle = "#2c2b35"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(v.words, c.width / 2, m + H + foot * 0.5); }
      return c;
    }
    if (v.style === "shadow") { const [c, x] = page(m, m, m, Math.round(m * 1.2)), r = s * 0.022; x.save(); x.shadowColor = "rgba(20,14,30,.5)"; x.shadowBlur = m * 0.75; x.shadowOffsetY = m * 0.3; x.fillStyle = "#000"; x.beginPath(); x.roundRect(m, m, W, H, r); x.fill(); x.restore(); x.save(); x.beginPath(); x.roundRect(m, m, W, H, r); x.clip(); x.drawImage(pic, m, m); x.restore(); return c; }
    if (v.style === "film") {
      const [c, x] = page(Math.round(m * 0.3), m, Math.round(m * 0.3), m), n = Math.max(4, Math.round(c.width / (m * 0.75))), step = c.width / n; x.drawImage(pic, Math.round(m * 0.3), m);
      x.fillStyle = "#ffffff"; for (let k = 0; k < n; k++) for (const y of [m * 0.24, m + H + m * 0.24]) { x.beginPath(); x.roundRect(k * step + step * 0.26, y, step * 0.48, m * 0.52, m * 0.09); x.fill(); }
      return c;
    }
    // wood: four boards, cut at 45 degrees
    const [c, x] = page(m, m, m, m), cw = c.width, ch = c.height;
    [[[0, 0], [cw, 0], [cw - m, m], [m, m]], [[cw, 0], [cw, ch], [cw - m, ch - m], [cw - m, m]], [[0, ch], [cw, ch], [cw - m, ch - m], [m, ch - m]], [[0, 0], [0, ch], [m, ch - m], [m, m]]].forEach((p, k) => {
      x.save(); x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.clip(); x.fillStyle = v.color; x.fillRect(0, 0, cw, ch);
      const lying = k % 2 === 0, len = lying ? cw : ch, at = [0, cw - m, ch - m, 0][k];
      for (let i = 0; i < 26; i++) { x.strokeStyle = i % 3 ? "rgba(20,8,0,.16)" : "rgba(255,225,180,.14)"; x.lineWidth = Math.max(0.6, m * 0.018 * (1 + (i % 4))); x.beginPath(); const o = at + (i / 26) * m; for (let t = 0; t <= 24; t++) { const u = (t / 24) * len, d = o + Math.sin(t * 0.7 + i * 1.9) * m * 0.03; if (lying) x[t ? "lineTo" : "moveTo"](u, d); else x[t ? "lineTo" : "moveTo"](d, u); } x.stroke(); }
      const g = lying ? x.createLinearGradient(0, at, 0, at + m) : x.createLinearGradient(at, 0, at + m, 0), inner = k === 0 || k === 3; g.addColorStop(0, inner ? "rgba(255,240,210,.28)" : "rgba(0,0,0,.42)"); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, inner ? "rgba(0,0,0,.42)" : "rgba(255,240,210,.22)"); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.restore();
    });
    x.drawImage(pic, m, m); const g = x.createLinearGradient(0, m, 0, m + s * 0.05); g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(m, m, W, s * 0.05);
    return c;
  },
});

// ── Another shape without cutting ──
const SHAPES = RATIOS.filter((r) => r[0] !== "free");
export const padImage = studio({
  sample: "surfer", tag: "fitted",
  Controls: ({ v, set }) => <><div><p className="tl-label mb-2">New shape</p><Ratios list={SHAPES} value={v.ratio} onChange={(ratio) => set({ ...v, ratio })} /></div>{v.ratio === "own" && <label className="tl-field"><span className="tl-label mb-1">Width : height</span><input className="tl-input" value={v.own} placeholder="21 : 9" onChange={(e) => set({ ...v, own: e.target.value })} /></label>}</>,
  fields: [
    { id: "ratio", label: "New shape", type: "text", default: "1:1", hidden: true }, { id: "own", label: "Own shape", type: "text", default: "21 : 9", hidden: true },
    { id: "back", label: "Fill the rest with", type: "choice", options: [["blur", "A blur of it"], ["color", "Colour"], ["edge", "Its edges"], ["clear", "Nothing"]], wide: true },
    { id: "color", label: "Colour", type: "color", default: "#ffffff", when: (v) => v.back === "color" }, { id: "gap", label: "Space around it", type: "slider", min: 0, max: 30, default: 0, unit: "%" }, { id: "round", label: "Round corners", type: "slider", min: 0, max: 20, default: 0, unit: "%" },
  ],
  async draw(pic, v, { px }) {
    const r = ratioOf(v.ratio, v.own); if (!r) problem("Write the shape as two numbers, for example 21 : 9.");
    const own = pic.width / pic.height, k = 1 / (1 - v.gap / 50 + 1e-9), W = Math.round((own > r ? pic.width : pic.height * r) * Math.min(k, 2.5)), H = Math.round(W / r), c = canvas(W, H), x = c.getContext("2d"), l = Math.round((W - pic.width) / 2), t = Math.round((H - pic.height) / 2);
    if (v.back === "color") { x.fillStyle = v.color; x.fillRect(0, 0, W, H); }
    if (v.back === "blur") { const s = canvas(320, 320 / r), y = s.getContext("2d"); cover(y, pic, 0, 0, s.width, s.height, 0.5, 0.5, 1.15); x.imageSmoothingQuality = "high"; x.drawImage(await px(s, [["blur", { size: 7 }], ["adjust", { brightness: -12, saturation: 12 }]]), 0, 0, W, H); }
    if (v.back === "edge") { const [a, b] = ends(pic, l > t), g = l > t ? x.createLinearGradient(0, 0, W, 0) : x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(Math.max(0, (l > t ? l / W : t / H)), a); g.addColorStop(Math.min(1, 1 - (l > t ? l / W : t / H)), b); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (v.round) { x.beginPath(); x.roundRect(l, t, pic.width, pic.height, (v.round / 100) * Math.min(pic.width, pic.height)); x.clip(); }
    x.drawImage(pic, l, t);
    return c;
  },
});
/** The mean colours of the two sides (or of top and bottom). */
function ends(pic, sides) { const one = (a) => { const c = canvas(1, 1), x = c.getContext("2d", { willReadFrequently: true }), n = 0.03, [w, h] = [pic.width, pic.height], s = drawn(sides ? crop(pic, a * (1 - n) * w, 0, n * w, h) : crop(pic, 0, a * (1 - n) * h, w, n * h), 1, 1, { read: true }); x.drawImage(s, 0, 0); const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]} ${d[1]} ${d[2]})`; }; return [one(0), one(1)]; }
const crop = (pic, x, y, w, h) => { const c = canvas(Math.max(1, w), Math.max(1, h)); c.getContext("2d").drawImage(pic, x, y, w, h, 0, 0, c.width, c.height); return c; };

export const trimImage = studio({
  sample: "watercolor", tag: "trimmed",
  about: "Takes away an even edge: white around a scan, see-through space around a logo, black bars.",
  fields: [{ id: "reach", label: "How even the edge has to be", type: "slider", min: 0, max: 40, default: 8, hint: "Higher also takes edges that are not quite one colour." }, { id: "gap", label: "Leave a little space", type: "slider", min: 0, max: 15, default: 0, unit: "%" }],
  said: (v, { out, small }) => (out && small ? (out.width === small.width && out.height === small.height ? "There is no even edge around this picture." : `${Math.round(100 - (100 * out.width * out.height) / (small.width * small.height))}% of the picture was edge.`) : ""),
  async draw(pic, v, { px }) {
    const b = await px(pic, [["bounds", { reach: v.reach }]]); if (!b) problem("The whole picture has one colour, so there is nothing left to keep.");
    if (b.w === pic.width && b.h === pic.height) return drawn(pic, pic.width, pic.height);
    const g = Math.round((v.gap / 100) * Math.max(b.w, b.h)), x = Math.max(0, b.x - g), y = Math.max(0, b.y - g);
    return crop(pic, x, y, Math.min(pic.width, b.x + b.w + g) - x, Math.min(pic.height, b.y + b.h + g) - y);
  },
});

// ── Into pieces ──
/** Where the cuts are, in whole pixels: { w, h, x, y, cols, rows }. */
export function pieces(W, H, v) {
  if (v.kind === "slides") {
    const r = ratioOf(v.shape), n = v.slides; let h = H, w = (h * r); if (w * n > W) { w = W / n; h = w / r; }
    w = Math.floor(w); h = Math.floor(h); return { w, h, x: Math.floor((W - w * n) * (v.shift / 100)), y: Math.floor((H - h) / 2), cols: n, rows: 1 };
  }
  const { cols, rows } = v; let w = Math.floor(W / cols), h = Math.floor(H / rows); if (v.square) w = h = Math.min(w, h);
  if (w < 1 || h < 1) problem("The picture has fewer pixels than you want pieces.");
  return { w, h, x: Math.floor((W - w * cols) / 2), y: Math.floor((H - h * rows) / 2), cols, rows };
}
const names = (v, n, i) => String(v.kind !== "slides" && v.order === "post" ? n - i : i + 1).padStart(n > 9 ? 2 : 1, "0");
function Piece({ part }) {
  const url = useUrl(part.blob);
  return <li><img src={url} alt="" /><Button variant="subtle" onClick={() => saveBlob(part.blob, part.name)} icon={<Download size={15} aria-hidden />} aria-label={`Download ${part.name}`}>{part.no}</Button></li>;
}
function SplitPage({ def, tool, work }) {
  const v = { ...work.state.values, kind: def.cut }, set = (values) => work.set({ values }), own = work.files[0], file = useExample(own, def.sample), { pic, small, error } = usePicture(file), [parts, setParts] = useState([]);
  const key = JSON.stringify(v);
  const view = useLive(async () => {
    if (!small) return null;
    // the pieces a little apart, with their numbers
    const p = pieces(small.width, small.height, v), n = p.cols * p.rows, gap = Math.max(6, Math.round(Math.max(p.w * p.cols, p.h * p.rows) * 0.012)), c = canvas(p.w * p.cols + gap * (p.cols - 1), p.h * p.rows + gap * (p.rows - 1)), x = c.getContext("2d"), s = Math.min(p.w, p.h, 260) * 0.17;
    x.font = `600 ${s}px system-ui, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    for (let i = 0; i < n; i++) { const a = i % p.cols, b = Math.floor(i / p.cols), l = a * (p.w + gap), t = b * (p.h + gap); x.save(); x.beginPath(); x.roundRect(l, t, p.w, p.h, gap * 0.8); x.clip(); x.drawImage(small, p.x + a * p.w, p.y + b * p.h, p.w, p.h, l, t, p.w, p.h); x.restore(); if (n <= 64) { x.fillStyle = "rgba(10,10,14,.72)"; x.beginPath(); x.arc(l + s * 1.05, t + s * 1.05, s * 0.72, 0, 7); x.fill(); x.fillStyle = "#fff"; x.fillText(names(v, n, i), l + s * 1.05, t + s * 1.1); } }
    return c;
  }, [small, key]);
  const make = async (signal) => {
    const p = pieces(pic.width, pic.height, v), n = p.cols * p.rows, keep = v.to === "same" ? keepAs(file, pic) : { to: v.to }, kind = keep.to, list = [];
    for (let i = 0; i < n; i++) { signal.throwIfAborted(); const no = names(v, n, i); list.push({ no, name: `${baseName(file.name)}-${no}.${EXT[kind]}`, blob: await fileOf(crop(pic, p.x + (i % p.cols) * p.w, p.y + Math.floor(i / p.cols) * p.h, p.w, p.h), kind) }); }
    list.sort((a, b) => Number(a.no) - Number(b.no)); setParts(list);
    return { blob: await zipOf(list), name: `${baseName(file.name)}-pieces.zip`, note: sayAll(`${n} pieces of ${p.w} × ${p.h} px`, keep.note, await onlyFirst(file)) };
  };
  const fields = def.fields.filter((f) => f.id !== "to");
  return (
    <Desk side={<><Open work={work} sample={!own} /><div className="tl-panel im-set"><Fields fields={fields} values={v} onChange={set} />{def.about && <p className="tl-hint">{def.about}</p>}</div></>}>
      <Stage canvas={view.value} plain busy={view.busy} error={error ?? view.error} label="The picture in its pieces" />
      <Save ready={!!own && !!pic} make={make} deps={[pic, key]} fields={def.fields.filter((f) => f.id === "to")} v={v} set={set} copy={false} label="Download" zipName={`${tool.slug}.zip`} />
      {own && parts.length > 0 && parts.length <= 60 && <div className="tl-panel im-more"><ul className="im-pieces">{parts.map((p) => <Piece key={p.name} part={p} />)}</ul></div>}
    </Desk>
  );
}
const TO = { id: "to", label: "Save as", type: "choice", options: [["same", "As it was"], ["jpeg", "JPG"], ["png", "PNG"]] };
export const splitImage = {
  kind: "page", Page: SplitPage, cut: "grid", sample: "dragon",
  about: "For a grid of posts on a profile, choose the order for posting: the last piece goes up first.",
  fields: [{ id: "cols", label: "Across", type: "slider", min: 1, max: 12, default: 3 }, { id: "rows", label: "Down", type: "slider", min: 1, max: 12, default: 3 }, { id: "square", label: "Square pieces", type: "switch", default: true, hint: "Cuts a little off the edge when the picture has another shape." }, { id: "order", label: "Numbers", type: "choice", options: [["read", "As you read"], ["post", "For posting"]] }, TO],
};
export const carouselSplit = {
  kind: "page", Page: SplitPage, cut: "slides", sample: "mountain",
  fields: [{ id: "slides", label: "Slides", type: "slider", min: 2, max: 10, default: 3 }, { id: "shape", label: "Shape of a slide", type: "choice", options: [["1:1", "1 : 1"], ["4:5", "4 : 5"], ["3:4", "3 : 4"], ["9:16", "9 : 16"]], default: "4:5" }, { id: "shift", label: "Which part", type: "slider", min: 0, max: 100, default: 50, show: (n) => (n === 50 ? "Middle" : n < 50 ? "Left" : "Right") }, TO],
};
