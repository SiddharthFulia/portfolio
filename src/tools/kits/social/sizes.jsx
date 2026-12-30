// Own pictures in the size of every network, and what an app covers of them.
import { useMemo, useState } from "react";
import { FolderArchive } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { saveBlob } from "../../parts/actions";
import { canvas, encode } from "../../parts/pictures";
import { SavePicture, Shown, useDrag, useDrawing, usePicture } from "./board";
import { SIZES } from "./networks";
import { box, cover, example, hex } from "./paint";
import { ZONES, safeBox } from "./zones";
import "./social.css";

const MID = { x: 0.5, y: 0.5, zoom: 1 };
const ALL = Object.entries(SIZES).flatMap(([net, l]) => l.map(([id, name, w, h, hint, kind]) => ({ id, net, name, w, h, hint, kind })));
export const fileName = (s) => `${s.net}-${s.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-") + `-${s.w}x${s.h}`;

/** One size of a picture: cut to fill it, or whole with something behind it. */
export function cut(pic, s, { fit, back, place = MID }) {
  const c = canvas(s.w, s.h), x = c.getContext("2d");
  if (fit !== "whole") { cover(x, pic, 0, 0, s.w, s.h, place); return c; }
  if (back === "blur") { const e = Math.max(s.w, s.h) * 0.04; x.save(); x.filter = `blur(${e}px)`; cover(x, pic, -3 * e, -3 * e, s.w + 6 * e, s.h + 6 * e); x.restore(); x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(0, 0, s.w, s.h); } else { x.fillStyle = back; x.fillRect(0, 0, s.w, s.h); }
  const k = Math.min(s.w / pic.width, s.h / pic.height), w = pic.width * k, h = pic.height * k;
  x.imageSmoothingQuality = "high"; x.drawImage(pic, (s.w - w) / 2, (s.h - h) / 2, w, h);
  return c;
}

/** What to keep an eye on, drawn over the preview and never into the file. */
function Guides({ kind }) {
  if (kind === "round") return <svg className="tx-over" viewBox="0 0 100 100" aria-hidden><path fillRule="evenodd" d="M0 0H100V100H0Z M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0Z" fill="rgb(0 0 0 / .55)" /></svg>;
  if (kind === "story") { const b = safeBox("all", 100, 100); return <i className="tx-guide" data-label="Free in every app" style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }} />; }
  if (kind === "header") return <i className="tx-guide" data-label="Always seen" style={{ left: 0, right: 0, top: "12%", bottom: "12%" }} />;
  if (kind === "banner") return <i className="tx-guide" data-label="Seen on every screen" style={{ left: `${50 - 1544 / 51.2}%`, width: `${1544 / 25.6}%`, top: `${50 - 423 / 28.8}%`, height: `${423 / 14.4}%` }} />;
  if (kind === "thumb") return <span className="tx-clock-mark" aria-hidden data-preview>12:34</span>;
  return null;
}

const fields = [
  { id: "fit", label: "The picture", type: "choice", options: [["fill", "Fills it"], ["whole", "Stays whole"]] },
  { id: "behind", label: "Around it", type: "choice", options: [["blur", "Blurred"], ["color", "A colour"]], when: (v) => v.fit === "whole" },
  { id: "color", label: "Colour", type: "color", default: "#ffffff", when: (v) => v.fit === "whole" && v.behind === "color" },
];

function SizesPage({ work }) {
  const { state, files } = work, { net, id, places, values } = state;
  const { pic, error } = usePicture(files[0], 4096), src = pic ?? (files[0] ? null : example()), [busy, setBusy] = useState(false);
  const list = ALL.filter((s) => s.net === net), s = list.find((x) => x.id === id) ?? list[0], place = places[s.id] ?? MID;
  const setPlace = (p) => work.set((st) => ({ ...st, places: { ...st.places, [s.id]: p } }));
  const look = { fit: values.fit, back: values.behind === "color" ? hex(values.color, "#ffffff") : "blur" };
  const { canvas: made } = useDrawing(async () => (src ? cut(src, s, { ...look, place }) : null), [src, s, place, values]);
  const drag = useDrag(place, setPlace, values.fit === "fill"), nets = Object.keys(SIZES), at = nets.indexOf(net);
  const small = pic && values.fit === "fill" && Math.max(s.w / pic.width, s.h / pic.height) * place.zoom > 1.15;
  const zip = async () => {
    setBusy(true);
    try { const { zipSync } = await import("fflate"), out = {}; for (const one of list) out[`${fileName(one)}.jpg`] = [new Uint8Array(await (await encode(cut(src, one, { ...look, place: places[one.id] ?? MID }), { type: "image/jpeg", quality: 0.92 })).arrayBuffer()), { level: 0 }]; saveBlob(new Blob([zipSync(out)], { type: "application/zip" }), `${net.toLowerCase()}-pictures.zip`); } catch (e) { notice.error(saying(e)); }
    setBusy(false);
  };
  const go = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (at + d + nets.length) % nets.length; work.set({ net: nets[n], id: SIZES[nets[n]][0][0] }); e.currentTarget.children[n].focus(); };
  return (
    <div className="tl-bench tx-maker" data-form data-first>
      <div className="tl-panel">
        <DropZone small accept="image/*" title={files[0] ? files[0].name : "Your picture"} note={files[0] ? "Choose another one" : "Until then you see an example."} open={(f) => { work.setFiles(f.slice(0, 1)); work.set({ places: {} }); }} />
        {error && <Note kind="error">{saying(error)}</Note>}
        <div className="tx-nets" role="radiogroup" aria-label="Network" onKeyDown={go}>{nets.map((n) => <button key={n} type="button" role="radio" aria-checked={n === net} tabIndex={n === net ? 0 : -1} onClick={() => work.set({ net: n, id: SIZES[n][0][0] })}>{n}</button>)}</div>
        <ul className="tx-sizes">{list.map((o) => <li key={o.id}><button type="button" aria-pressed={o.id === s.id} onClick={() => work.set({ id: o.id })}><span aria-hidden className="tx-shape"><i data-round={o.kind === "round" || undefined} style={{ aspectRatio: `${o.w} / ${o.h}`, [o.w > o.h ? "width" : "height"]: "100%" }} /></span><span><b>{o.name}</b><small>{o.w} × {o.h}</small></span></button></li>)}</ul>
      </div>
      <div className="tl-panel tx-stage">
        <Shown of={made} label={`${s.net}, ${s.name}`} {...drag} hidden={!made || undefined}><Guides kind={s.kind} /></Shown>
        <p className="tl-hint tx-center-text"><b>{s.w} by {s.h} pixels.</b> {s.hint}{values.fit === "fill" ? " Drag the picture to move it." : ""}</p>
        {small && <Note>Your picture is smaller than this size, so it will look a little soft.</Note>}
        <Fields fields={fields} values={values} onChange={(v) => work.set({ values: v })} />
        {values.fit === "fill" && <div className="tl-field"><p className="tl-label">Closer<b>{place.zoom.toFixed(1)} times</b></p><Slider min={1} max={4} step={0.1} value={place.zoom} onChange={(zoom) => setPlace({ ...place, zoom })} aria-label="Closer" /></div>}
        <div className="tl-actions tx-center">
          <SavePicture of={made} name={fileName(s)} jpgFirst />
          {list.length > 1 && <Button variant="secondary" loading={busy} disabled={!src || busy} onClick={zip} icon={<FolderArchive size={16} aria-hidden />}>All {list.length} for {net}</Button>}
        </div>
      </div>
    </div>
  );
}
export const imageSizes = { kind: "page", many: false, start: { net: "Instagram", id: "ig-portrait", places: {}, values: { fit: "fill", behind: "blur", color: "#ffffff" } }, Page: SizesPage, titleOf: (s, f) => (f[0] ? `${f[0].name} for ${s.net}` : s.net) };

// ── What an app covers ─────────────────────────────────────────
const zoneFields = [
  { id: "app", label: "For", type: "choice", options: Object.entries(ZONES).map(([k, z]) => [k, z[0]]), wide: true },
  { id: "parts", label: "Show the buttons of the app", type: "switch", default: true, hint: "Only roughly: every app moves them now and then." },
];
/** The covered part tinted, the free part outlined; see-through, to lay over any other program. */
function guide(id, W = 1080, H = 1920) {
  const c = canvas(W, H), x = c.getContext("2d"), b = safeBox(id, W, H);
  x.fillStyle = "rgba(225,29,72,.42)"; x.beginPath(); x.rect(0, 0, W, H); x.roundRect(b.x, b.y, b.w, b.h, 18); x.fill("evenodd");
  x.strokeStyle = "#ffffff"; x.lineWidth = 5; x.setLineDash([22, 16]); x.beginPath(); x.roundRect(b.x, b.y, b.w, b.h, 18); x.stroke();
  return c;
}
function app(x, W, H) {
  const soft = "rgba(255,255,255,.9)"; x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 12;
  x.fillStyle = soft; x.beginPath(); x.arc(95, H - 330, 42, 0, 7); x.fill(); box(x, 160, H - 354, 300, 26, 13, soft); box(x, 160, H - 314, 190, 20, 10, "rgba(255,255,255,.6)"); box(x, 55, H - 250, 640, 22, 11, soft); box(x, 55, H - 214, 480, 22, 11, soft); box(x, 55, H - 150, W - 110, 74, 37, "rgba(255,255,255,.28)");
  [0, 1, 2, 3].forEach((i) => { x.fillStyle = soft; const y = H - 860 + i * 132; x.beginPath(); if (i === 0) { x.moveTo(W - 85, y + 34); x.bezierCurveTo(W - 160, y - 14, W - 112, y - 52, W - 85, y - 18); x.bezierCurveTo(W - 58, y - 52, W - 10, y - 14, W - 85, y + 34); } else if (i === 1) x.roundRect(W - 120, y - 30, 70, 56, 28); else if (i === 2) { x.moveTo(W - 124, y - 26); x.lineTo(W - 46, y); x.lineTo(W - 124, y + 28); x.lineTo(W - 106, y); } else [-24, 0, 24].forEach((d) => { x.moveTo(W - 78 + d, y); x.arc(W - 85 + d, y, 7, 0, 7); }); x.fill(); });
  box(x, 55, 70, 220, 26, 13, soft); x.beginPath(); x.arc(W - 85, 83, 26, 0, 7); x.fill(); x.restore();
}
function ZonesPage({ work }) {
  const { state, files } = work, v = state.values, place = state.place, { pic, error } = usePicture(files[0]), src = pic ?? (files[0] ? null : example());
  const overlay = useMemo(() => guide(v.app), [v.app]), b = safeBox(v.app), [name, , words] = ZONES[v.app];
  const { canvas: made } = useDrawing(async () => { if (!src) return null; const c = canvas(1080, 1920), x = c.getContext("2d"); cover(x, src, 0, 0, 1080, 1920, place); x.drawImage(overlay, 0, 0); if (v.parts) app(x, 1080, 1920); return c; }, [src, place, overlay, v.parts]);
  const drag = useDrag(place, (p) => work.set({ place: p }));
  return (
    <div className="tl-bench tx-maker" data-form>
      <div className="tl-panel">
        <DropZone small accept="image/*" title={files[0] ? files[0].name : "Your picture"} note={files[0] ? "Choose another one" : "A frame of your video. Until then you see an example."} open={(f) => { work.setFiles(f.slice(0, 1)); work.set({ place: MID }); }} />
        {error && <Note kind="error">{saying(error)}</Note>}
        <Fields fields={zoneFields} values={v} onChange={(values) => work.set({ values })} />
        <Note>{words}</Note>
        <dl className="tl-stats"><div><dt>Free in the middle</dt><dd>{b.w} × {b.h}</dd></div><div><dt>From the top</dt><dd>{b.y} px</dd></div><div><dt>From the bottom</dt><dd>{1920 - b.y - b.h} px</dd></div><div><dt>Left and right</dt><dd>{b.x} and {1080 - b.x - b.w} px</dd></div></dl>
      </div>
      <div className="tl-panel tx-stage">
        <Shown of={made} label={`Your picture, with the part that ${name} covers in red`} {...drag} hidden={!made || undefined} />
        <p className="tl-hint tx-center-text">Red is covered. Keep faces and words inside the line.</p>
        <div className="tl-actions tx-center"><SavePicture of={overlay} name={`safe-zone-${v.app}`} clear /></div>
        <p className="tl-hint tx-center-text">The download is the guide alone, 1080 by 1920 and see-through, to lay over your video in any program.</p>
      </div>
    </div>
  );
}
export const storySafeZones = { kind: "page", many: false, start: { values: { app: "reel", parts: true }, place: MID }, Page: ZonesPage, titleOf: (s, f) => f[0]?.name ?? ZONES[s.values.app][0] };
