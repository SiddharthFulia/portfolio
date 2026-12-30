// The desk of every picture maker here: fields on one side, the picture on the other.
//
//   export const quotePicture = maker({
//     name: "quote",                                   // of the file
//     sizes: ["square", "portrait", "story", "wide"],
//     fields: [...], more: [...],                      // above and below the looks
//     looks: true, picture: true,                      // own picture behind it
//     pages: (v) => ["Slide 1", …],                    // more than one picture: ZIP and PDF
//     draw: (x, W, H, v, { pic, place, page, pages, look }) => {},
//     alt: (v) => "…",                                 // the picture in words
//     Under, side: extra parts of the page
//   })
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Download, FileText, FolderArchive, X } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { saveBlob } from "../../parts/actions";
import { canvas, decode, encode, toBlob } from "../../parts/pictures";
import { startValues } from "../../parts/values";
import { LOOKS, fontsReady, lookOf } from "./paint";
import "./social.css";

export const SHAPES = { square: ["Square", 1080, 1080], portrait: ["4:5", 1080, 1350], story: ["Story", 1080, 1920], wide: ["Wide", 1600, 900], thumb: ["16:9", 1280, 720] };
const OWN = [
  { id: "back", label: "Background", type: "color", default: "#1c1b29" }, { id: "back2", label: "Running into", type: "color", default: "#4b2e6b" },
  { id: "ink", label: "Letters", type: "color", default: "#ffffff" }, { id: "accent", label: "Second colour", type: "color", default: "#f6b23c" },
];
const LETTERS = { id: "font", label: "Letters", type: "choice", options: [["auto", "As it suits"], ["sans", "Clear"], ["serif", "Book"], ["heavy", "Loud"], ["mono", "Typed"]], wide: true };

export function maker(def) {
  const sizes = def.sizes ?? ["square", "portrait", "story"];
  const all = [...(def.fields ?? []), ...(sizes.length > 1 ? [{ id: "size", label: "Format", type: "choice", options: sizes.map((s) => [s, SHAPES[s][0]]), default: def.size ?? sizes[0], wide: true }] : []), ...(def.looks ? [{ id: "look", type: "choice", options: Object.entries(LOOKS).map(([k, l]) => [k, l[0]]), default: def.look ?? "paper" }, ...OWN, LETTERS] : []), ...(def.picture ? [{ id: "dim", type: "slider", min: 0, max: 90, default: def.dim ?? 45 }] : []), ...(def.more ?? [])];
  return { kind: "page", many: false, ...def, sizes, all, start: { values: startValues(all), place: { x: 0.5, y: 0.5, zoom: 1 }, ...def.start }, Page: MakerPage };
}

/** The picture in a file, no larger than it needs to be. */
export function usePicture(file, edge = 2600) {
  const [state, setState] = useState({ pic: null, error: null, file: null });
  useEffect(() => {
    let here = true;
    if (!file) { setState({ pic: null, error: null, file: null }); return undefined; }
    decode(file).then((p) => {
      const k = Math.min(1, edge / Math.max(p.width, p.height)), c = canvas(p.width * k, p.height * k);
      const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(p, 0, 0, c.width, c.height); p.close?.();
      if (here) setState({ pic: c, error: null, file });
    }).catch((e) => here && setState({ pic: null, error: e, file }));
    return () => { here = false; };
  }, [file, edge]);
  return state;
}

/** Runs a drawing after each change, and keeps the last good picture while a new one is made. */
export function useDrawing(make, deps) {
  const [state, setState] = useState({ canvas: null, error: null });
  useEffect(() => {
    let here = true;
    const id = setTimeout(async () => { try { const c = await make(); if (here) setState({ canvas: c, error: null }); } catch (e) { if (here) setState((s) => ({ ...s, error: e })); } }, 16);
    return () => { here = false; clearTimeout(id); };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

export function Shown({ of, label, children, ...rest }) {
  const at = useRef(null);
  useEffect(() => { const c = at.current; if (!c || !of) return; c.width = of.width; c.height = of.height; c.getContext("2d").drawImage(of, 0, 0); }, [of]);
  return <div className="tx-shown" {...rest} style={{ "--ratio": of ? of.width / of.height : 1, ...rest.style }}><canvas ref={at} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} />{children}</div>;
}

/** Moves what is seen of a picture: drag it, or use the arrow keys. */
export function useDrag(place, set, on = true) {
  const from = useRef(null);
  if (!on) return {};
  const clamp = (n) => Math.min(1, Math.max(0, n));
  return {
    "data-drag": true, tabIndex: 0,
    onPointerDown: (e) => { if (e.button) return; from.current = [e.clientX, e.clientY, place.x, place.y]; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e) => { const f = from.current; if (!f) return; const r = e.currentTarget.getBoundingClientRect(); set({ ...place, x: clamp(f[2] - ((e.clientX - f[0]) / r.width) * 1.4), y: clamp(f[3] - ((e.clientY - f[1]) / r.height) * 1.4) }); },
    onPointerUp: () => { from.current = null; }, onPointerCancel: () => { from.current = null; },
    onKeyDown: (e) => { const d = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[e.key]; if (d) { e.preventDefault(); set({ ...place, x: clamp(place.x + d[0]), y: clamp(place.y + d[1]) }); } },
  };
}

export function Looks({ value, set, own }) {
  const keys = Object.keys(LOOKS), at = Math.max(0, keys.indexOf(value));
  const move = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (at + d + keys.length) % keys.length; set(keys[n]); e.currentTarget.children[n].focus(); };
  return (
    <div>
      <p className="tl-label mb-2" id="tx-looks">Look</p>
      <div className="tx-looks" role="radiogroup" aria-labelledby="tx-looks" onKeyDown={move}>
        {keys.map((k) => { const l = lookOf({ ...own, look: k }); return <Button variant="bare" key={k} role="radio" aria-checked={k === value} tabIndex={k === keys[at] ? 0 : -1} onClick={() => set(k)}><i aria-hidden style={{ background: `linear-gradient(160deg, ${[...l.back, l.back[l.back.length - 1]].join(", ")})`, color: l.ink, "--two": l.accent }}>Aa</i><span>{LOOKS[k][0]}</span></Button>; })}
      </div>
    </div>
  );
}

export function PictureField({ file, onFile, place, setPlace, dim, setDim, title = "Your own picture behind it", note = "Drop one here, or tap to choose.", error }) {
  return (
    <div className="tx-own-picture">
      {!file ? <DropZone small accept="image/*" title={title} note={note} open={(f) => onFile(f[0])} /> : (
        <>
          <p className="tl-label"><span className="min-w-0 truncate">{file.name}</span><Button variant="subtle" onClick={() => onFile(null)} icon={<X size={16} aria-hidden />}>Remove</Button></p>
          {error ? <Note kind="error">{saying(error)}</Note> : (
            <div className="tl-fields">
              <div className="tl-field"><p className="tl-label">Closer<b>{place.zoom.toFixed(1)} times</b></p><Slider min={1} max={4} step={0.1} value={place.zoom} onChange={(zoom) => setPlace({ ...place, zoom })} aria-label="Closer" /></div>
              {setDim && <div className="tl-field"><p className="tl-label">Calm it down<b>{dim}%</b></p><Slider min={0} max={90} value={dim} onChange={setDim} aria-label="Calm it down" /></div>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

async function copyPicture(c) {
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": toBlob(c) })]); return true; } catch { notice.error("The browser did not allow copying a picture. Download it."); return false; }
}
export function CopyPicture({ of }) {
  const [done, setDone] = useState(false);
  return <Button variant="secondary" disabled={!of} onClick={async () => { if (await copyPicture(of)) { setDone(true); setTimeout(() => setDone(false), 1400); } }} icon={done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}>{done ? "Copied" : "Copy picture"}</Button>;
}
export function SavePicture({ of, name, clear, jpgFirst, quiet }) {
  const save = async (type) => { try { saveBlob(type === "png" ? await toBlob(of) : await encode(of, { type: "image/jpeg", quality: 0.92 }), `${name}.${type}`); } catch (e) { notice.error(saying(e)); } };
  const kinds = clear ? ["png"] : jpgFirst ? ["jpg", "png"] : ["png", "jpg"];
  return (
    <>
      {kinds.map((k, i) => <Button key={k} variant={i || quiet ? "secondary" : "primary"} disabled={!of} aria-label={`Download as ${k.toUpperCase()}`} onClick={() => save(k)} icon={<Download size={16} aria-hidden />}>{k.toUpperCase()}</Button>)}
      <CopyPicture of={of} />
    </>
  );
}

/** Several pictures as one ZIP, or one PDF with a page for each. */
export async function packZip(list, name) {
  const { zipSync } = await import("fflate"), out = {};
  for (const [file, c] of list) out[file] = [new Uint8Array(await (await toBlob(c)).arrayBuffer()), { level: 0 }];
  saveBlob(new Blob([zipSync(out)], { type: "application/zip" }), `${name}.zip`);
}
export async function packPdf(list, name) {
  const { PDFDocument } = await import("@cantoo/pdf-lib"), doc = await PDFDocument.create();
  for (const [, c] of list) { const p = await doc.embedJpg(await (await encode(c, { type: "image/jpeg", quality: 0.92 })).arrayBuffer()); doc.addPage([c.width / 2, c.height / 2]).drawImage(p, { x: 0, y: 0, width: c.width / 2, height: c.height / 2 }); }
  saveBlob(new Blob([await doc.save()], { type: "application/pdf" }), `${name}.pdf`);
}

/** All slides small, to jump from one to another. */
function Strip({ pages, page, onPick, paint }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    let here = true;
    const id = setTimeout(async () => { const out = []; try { for (let i = 0; i < pages.length && here; i++) out.push(await paint(i, 0.18)); if (here) setList(out); } catch { /* the large picture says what is wrong */ } }, 160);
    return () => { here = false; clearTimeout(id); };
  }, [paint, pages]);
  return <div className="tx-strip">{list.slice(0, pages.length).map((c, i) => <Button variant="bare" key={i} aria-label={`${i + 1}: ${pages[i]}`} aria-current={i === page || undefined} onClick={() => onPick(i)}><Shown of={c} label="" /></Button>)}</div>;
}

function MakerPage({ def, tool, work }) {
  const { state, files } = work, v = useMemo(() => ({ ...startValues(def.all, tool.preset), ...state.values }), [def, tool, state.values]), place = state.place ?? def.start.place;
  const set = useCallback((values) => work.set((s) => ({ ...s, values: { ...v, ...values } })), [work, v]);
  const setPlace = useCallback((p) => work.set({ place: p }), [work]);
  const { pic, error: picError } = usePicture(def.picture ? files[0] : null);
  const [at, setAt] = useState(0), [busy, setBusy] = useState("");
  const pages = useMemo(() => { try { return def.pages?.(v) ?? null; } catch { return null; } }, [def, v]), page = Math.min(at, Math.max(0, (pages?.length ?? 1) - 1));
  const [, W, H] = SHAPES[v.size ?? def.sizes[0]];
  const paint = useCallback(async (i, part = 1) => {
    await fontsReady(["sans", "serif", "mono"]);
    const c = canvas(W * part, H * part), x = c.getContext("2d"); x.scale(part, part);
    await def.draw(x, W, H, v, { pic, place, page: i, pages, look: def.looks ? lookOf(v) : null });
    return c;
  }, [def, v, pic, place, pages, W, H]);
  const { canvas: made, error } = useDrawing(() => paint(page), [paint, page]);
  const drag = useDrag(place, setPlace, !!pic);
  const all = async (how) => { setBusy(how); try { const list = []; for (let i = 0; i < pages.length; i++) list.push([`${def.name}-${String(i + 1).padStart(2, "0")}.png`, await paint(i)]); await (how === "pdf" ? packPdf : packZip)(list, def.name); } catch (e) { notice.error(saying(e)); } setBusy(""); };
  const by = (l) => l?.length > 0 && <Fields fields={l} values={v} onChange={set} />;
  const alt = def.alt?.(v, page) ?? "Your picture", Under = def.Under;
  const look = def.all.filter((f) => f.id === "size");
  return (
    <div className="tl-bench tx-maker" data-form>
      <div className="tl-panel">
        {by(def.fields)}{by(look)}
        {def.looks && <Looks value={v.look} own={v} set={(k) => set({ look: k })} />}
        {def.looks && v.look === "own" && by(OWN)}
        {def.looks && def.letters !== false && by([LETTERS])}
        {def.picture && <PictureField file={files[0]} error={picError} onFile={(f) => { work.setFiles(f ? [f] : []); if (f) setPlace({ x: 0.5, y: 0.5, zoom: 1 }); }} place={place} setPlace={setPlace} dim={v.dim} setDim={def.dim === false ? null : (dim) => set({ dim })} {...def.pictureWords} />}
        {by(def.more)}
      </div>
      <div className="tl-panel tx-stage">
        {error ? <Note kind="error">{saying(error)}</Note> : null}
        <Shown of={made} label={alt} {...drag} hidden={!made || undefined}>{def.Over && <def.Over v={v} />}</Shown>
        {pages?.length > 1 && (
          <div className="tx-pages">
            <Button variant="subtle" aria-label="One back" disabled={!page} onClick={() => setAt(page - 1)} icon={<ChevronLeft size={20} aria-hidden />} />
            <span role="status">{pages[page]}, {page + 1} of {pages.length}</span>
            <Button variant="subtle" aria-label="One further" disabled={page === pages.length - 1} onClick={() => setAt(page + 1)} icon={<ChevronRight size={20} aria-hidden />} />
          </div>
        )}
        {pages?.length > 1 && <Strip pages={pages} page={page} onPick={setAt} paint={paint} />}
        <div className="tl-actions tx-center">
          {pages?.length > 1 && <Button variant="primary" loading={busy === "zip"} disabled={!!busy || !!error} onClick={() => all("zip")} icon={<FolderArchive size={16} aria-hidden />}>All as ZIP</Button>}
          {pages?.length > 1 && def.pdf && <Button variant="secondary" loading={busy === "pdf"} disabled={!!busy || !!error} onClick={() => all("pdf")} icon={<FileText size={16} aria-hidden />}>PDF</Button>}
          <SavePicture of={error ? null : made} name={pages?.length > 1 ? `${def.name}-${page + 1}` : def.name} quiet={pages?.length > 1} />
        </div>
        <p className="tl-hint tx-center-text">{made ? `${made.width} by ${made.height} pixels` : "Drawing"}{pic ? ". Drag the picture to move it." : ""}</p>
        {Under && <Under v={v} made={made} pic={pic} set={set} />}
      </div>
    </div>
  );
}
