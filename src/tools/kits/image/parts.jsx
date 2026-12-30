// What the image tools with a stage are built from.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Copy, Download, ImagePlus, X } from "lucide-react";
import { zipSync } from "fflate";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import { sizeOf } from "../../parts/files";
import { FileRow } from "../../parts/FilesTool";
import Note, { saying } from "../../parts/Note";
import Pick from "../../parts/Pick";
import { decode } from "../../parts/pictures";
import useUrl from "../../parts/useUrl";
import { EXAMPLES, copyPicture, drawn, example } from "./lib";
import "./image.css";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ── Pictures ──
/** The opened file, or an example until there is one. */
export function useExample(file, id) {
  const [got, setGot] = useState(null);
  useEffect(() => { let here = true; if (!file && id) example(id).then((f) => here && setGot(f), () => {}); return () => { here = false; }; }, [file, id]);
  return file ?? (id ? got : null);
}
/** A file as a picture: whole for saving, and a smaller one that is quick to work on. */
export function usePicture(file, edge = 1400) {
  const [got, setGot] = useState({});
  useEffect(() => {
    if (!file) { setGot({}); return undefined; }
    let here = true; const made = [];
    (async () => {
      try {
        const pic = await decode(file); made.push(pic);
        const k = Math.min(1, edge / Math.max(pic.width, pic.height)), small = k < 1 ? await createImageBitmap(drawn(pic, pic.width * k, pic.height * k)) : pic; made.push(small);
        if (here) setGot({ file, pic, small, width: pic.width, height: pic.height });
      } catch (error) { if (here) setGot({ file, error }); }
    })();
    // a drawing that is still going on may need it a moment longer
    return () => { here = false; setTimeout(() => made.forEach((p) => p.close()), 8000); };
  }, [file, edge]);
  return got.file === file ? got : {};
}
/** Runs `make` after every change, one at a time, the newest next: { value, busy, error }. */
export function useLive(make, deps) {
  const [out, setOut] = useState({ busy: true });
  const line = useRef({ now: false, next: null, count: 0, shown: 0 });
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  useEffect(() => {
    const l = line.current, at = ++l.count;
    const run = async () => {
      l.now = true;
      let value, error;
      try { value = await make(); } catch (e) { error = e; }
      l.now = false;
      if (here.current && at > l.shown && error?.name !== "AbortError") { l.shown = at; setOut((o) => ({ value: error ? o.value : value, error, busy: at !== l.count })); }
      const n = l.next; l.next = null; n?.();
    };
    setOut((o) => (o.busy ? o : { ...o, busy: true }));
    if (l.now) l.next = run; else run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return out;
}

// ── The stage ──
export function Shown({ canvas, label, className = "" }) {
  const ref = useRef(null);
  useLayoutEffect(() => { const c = ref.current; if (!canvas || !c) return; c.width = canvas.width; c.height = canvas.height; c.getContext("2d").drawImage(canvas, 0, 0); }, [canvas]);
  return <canvas ref={ref} role="img" aria-label={label} className={className} />;
}
/** A box with the shape of the picture. What lies over it is placed in percent. */
export function Stage({ canvas, before, split, label = "The result", over, open, hold = true, busy, error, plain, children, note }) {
  const [at, setAt] = useState(34);
  const [old, setOld] = useState(false);
  const shape = canvas ? canvas.width / canvas.height : 1.6;
  const same = before && canvas && Math.abs(before.width / before.height - shape) < 0.02;
  return (
    <div className="tl-panel im-stage" aria-busy={busy || undefined}>
      {error && <Note kind="error">{saying(error)}</Note>}
      <div className="im-box" data-plain={plain || undefined} data-open={open || undefined} style={{ "--shape": shape, "--at": `${at}%` }}>
        {canvas ? <Shown canvas={canvas} label={label} /> : !error && <span className="im-wait" role="status" aria-label="Opening the picture" />}
        {split && same && <><Shown canvas={before} label="Before" className="im-old" /><i aria-hidden className="tl-compare-line" /><span aria-hidden className="tl-compare-tag">Before</span><span aria-hidden className="tl-compare-tag" data-right>After</span><input type="range" min="0" max="100" value={at} aria-label="Before and after" onChange={(e) => setAt(Number(e.target.value))} /></>}
        {!split && old && same && <Shown canvas={before} label="Before" className="im-old" />}
        {canvas && over}
      </div>
      {(note || children || (!split && same && hold)) && (
        <div className="im-under">
          {note && <p className="tl-hint">{note}</p>}
          {!split && same && hold && <Button variant="subtle" aria-pressed={old} onPointerDown={() => setOld(true)} onPointerUp={() => setOld(false)} onPointerLeave={() => setOld(false)} onPointerCancel={() => setOld(false)} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") setOld(true); }} onKeyUp={() => setOld(false)}>Hold to see the original</Button>}
          {children}
        </div>
      )}
    </div>
  );
}

/** A move without a pressed button: the release got lost, outside the window for example. Lets go, so that the next press is not swallowed. */
export function letGo(e, el = e.currentTarget) {
  if (e.buttons) return false;
  if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
  return true;
}
/** Follows a pointer from pointerdown on: move gets the way so far as a share of the box. */
export function follow(e, box, move, end) {
  if (e.button > 0) return;
  e.preventDefault(); e.stopPropagation();
  const el = e.currentTarget, id = e.pointerId, r = box.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
  el.setPointerCapture(id);
  el.focus?.({ preventScroll: true });
  const go = (ev) => { if (ev.pointerId !== id) return; if (letGo(ev, el)) stop(ev); else move((ev.clientX - x0) / r.width, (ev.clientY - y0) / r.height, ev, r); };
  const stop = (ev) => { if (ev.pointerId !== id) return; el.removeEventListener("pointermove", go); el.removeEventListener("pointerup", stop); el.removeEventListener("pointercancel", stop); end?.(); };
  el.addEventListener("pointermove", go); el.addEventListener("pointerup", stop); el.addEventListener("pointercancel", stop);
}
export const boxOf = (e) => e.currentTarget.closest(".im-box");
export const placeIn = (e, box = boxOf(e)) => { const r = box.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)]; };
/** Arrow keys as a way: 1 %, with Shift 5 %. */
export function arrows(e, step = 0.01) {
  const k = e.shiftKey ? step * 5 : step, d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
  if (d) e.preventDefault();
  return d;
}
/** A point that can be dragged and moved with the arrow keys. */
export function Dot({ x, y, onMove, label, kind, children }) {
  const go = (a, b) => onMove(clamp(a), clamp(b));
  return (
    <Button variant="bare" className="im-dot" data-kind={kind} aria-label={`${label}, ${Math.round(x * 100)}% across, ${Math.round(y * 100)}% down. Arrow keys move it.`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
      onPointerDown={(e) => follow(e, boxOf(e), (dx, dy) => go(x + dx, y + dy))} onKeyDown={(e) => { const d = arrows(e); if (d) go(x + d[0], y + d[1]); }}>
      <i aria-hidden>{children}</i>
    </Button>
  );
}

// ── Opening ──
const Thumb = ({ file }) => { const url = useUrl(file); return <img src={url} alt="" />; };
export function Open({ work, many, sample, at = 0, setAt, accept = "image/*", title, most }) {
  const { files, setFiles } = work;
  const add = (list) => { const next = (many ? [...files, ...list] : list.slice(0, 1)).slice(0, most ?? 500); setFiles(next); setAt?.(many ? Math.min(files.length, next.length - 1) : 0); };
  const drop = (i) => { setFiles(files.filter((_, k) => k !== i)); setAt?.(Math.max(0, i <= at ? at - 1 : at)); };
  return (
    <div className="tl-panel im-open">
      {files.length === 1 && <ul className="tl-files"><FileRow file={files[0]} onRemove={() => drop(0)} /></ul>}
      {files.length > 1 && (
        <ul className="im-strip" aria-label="Your pictures">
          {files.map((f, i) => (
            <li key={`${f.name}${f.size}${i}`} data-on={i === at || undefined}>
              <Button variant="bare" aria-pressed={i === at} aria-label={`Show ${f.name}`} title={f.name} onClick={() => setAt?.(i)}><Thumb file={f} /></Button>
              {i === at && <Button variant="bare" className="im-strip-x" aria-label={`Remove ${f.name}`} onClick={() => drop(i)}><X size={14} aria-hidden /></Button>}
            </li>
          ))}
        </ul>
      )}
      {files.length ? <DropZone small accept={accept} many={many} open={add} title={many ? "Add more pictures" : "Another picture"} note="" />
        : <DropZone accept={accept} many={many} open={add} title={title ?? (many ? "Open your pictures" : "Open your picture")} note={sample ? "What you see is an example." : undefined} />}
      {work.lostFiles && <Note>Your settings are still here. The pictures were too large to keep, so open them once more.</Note>}
    </div>
  );
}
/** Under the drop zone of a tool that has no stage: pictures to try it with. */
export function Samples({ open, ids = ["mountain", "robot", "surfer"] }) {
  return (
    <div className="im-samples">
      <p className="tl-hint">No picture at hand? Try it with one of these.</p>
      <div>{ids.map((id) => <Button variant="bare" key={id} aria-label={`Try it with: ${EXAMPLES[id]}`} onClick={() => example(id).then((f) => open([f]), () => notice.error("The example could not be loaded. Check your connection."))}><img src={`/cards/image/${id === "travel" ? "mountain" : id}-s.webp`} alt="" loading="lazy" /></Button>)}</div>
    </div>
  );
}

// ── Saving ──
const zipOf = async (list) => { const seen = {}, files = {}; for (const r of list) { const n = (seen[r.name] = (seen[r.name] ?? 0) + 1); files[n > 1 ? r.name.replace(/(\.[^.]+)?$/, `-${n}$1`) : r.name] = [new Uint8Array(await r.blob.arrayBuffer()), { level: 0 }]; } return new Blob([zipSync(files)], { type: "application/zip" }); };
export { zipOf };
const MOST_AT_ONCE = 24e6;
/**
 * The result with its buttons. make(signal) gives { blob, name, width, height, note }.
 * all: { count, make(i, signal) } for several files at once.
 */
export function Save({ ready, show, demo, make, deps, pixels = 0, all, fields, v, set, waiting = "This is an example. Open a picture of your own and save it here.", copy = true, label = "Download", zipName = "pictures.zip" }) {
  const [out, setOut] = useState({ state: "idle" });
  const [zip, setZip] = useState(null);
  const ctl = useRef(null);
  const maker = useRef(make); maker.current = make;
  const run = useCallback(async () => {
    ctl.current?.abort();
    const c = new AbortController(); ctl.current = c;
    setOut((o) => ({ ...o, state: "busy" }));
    try { const r = await maker.current(c.signal); if (!c.signal.aborted) setOut({ state: "done", ...r }); return r; } catch (error) { if (!c.signal.aborted) setOut({ state: "error", error }); return null; }
  }, []);
  useEffect(() => {
    if (!ready) { ctl.current?.abort(); setOut({ state: "idle" }); return undefined; }
    // very large pictures are only worked out when somebody wants them
    if (pixels > MOST_AT_ONCE) { ctl.current?.abort(); setOut((o) => ({ ...o, blob: null, state: "later" })); return undefined; }
    setOut((o) => ({ ...o, state: "busy" }));
    const id = setTimeout(run, 350);
    return () => { clearTimeout(id); ctl.current?.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pixels, run, ...deps]);
  useEffect(() => () => ctl.current?.abort(), []);

  const save = async () => { const r = out.state === "done" ? out : await run(); if (r?.blob) saveBlob(r.blob, r.name); };
  const copyIt = async () => { try { await copyPicture(out.state === "done" ? out.blob : run().then((r) => r.blob)); notice.success("Copied. You can paste it now."); } catch { notice.error("This browser did not allow copying a picture. Download it instead."); } };
  const saveAll = async () => {
    const list = [], bad = []; const c = new AbortController(); setZip({ done: 0, stop: () => c.abort() });
    for (let i = 0; i < all.count && !c.signal.aborted; i++) { try { list.push(await all.make(i, c.signal)); } catch (e) { if (!c.signal.aborted) bad.push(saying(e)); } setZip((z) => z && { ...z, done: (i + 1) / all.count }); }
    setZip(null);
    if (c.signal.aborted) return;
    if (bad.length) notice.warning(`${bad.length} of ${all.count} pictures could not be done. ${bad[0]}`);
    if (list.length) saveBlob(await zipOf(list), zipName);
  };
  const busy = out.state === "busy", url = useUrl(show ? out.blob : null);
  return (
    <div className="tl-panel im-out" aria-busy={(ready && busy) || undefined}>
      {fields?.length > 0 && <Fields fields={fields} values={v} onChange={set} />}
      {show && url && <img src={url} alt="The finished picture" className="im-shown" data-busy={busy || undefined} />}
      {show && demo && out.error && <Note kind="error">{saying(out.error)}</Note>}
      {!ready || demo ? <p className="tl-hint">{waiting}</p> : (
        <>
          {out.state === "error" && <Note kind="error">{saying(out.error)}</Note>}
          {out.state !== "error" && (
            <ul className="tl-results"><li className="tl-result-line">
              <span className="min-w-0 flex-1"><span className="tl-file-name">{out.name ?? "Your picture"}</span><span className="tl-hint" role="status">{out.width > 0 && <span className="im-whole">{`${out.width} × ${out.height} px${busy || out.blob ? ", " : ""}`}</span>}{busy ? "working" : out.blob ? <span className="im-whole">{sizeOf(out.blob.size)}</span> : out.width ? null : "The full picture is made when you save it."}{!busy && out.blob && out.note ? `, ${out.note}` : ""}</span></span>
              <span className="im-buttons">
                {copy && <Button variant="secondary" onClick={copyIt} icon={<Copy size={16} aria-hidden />} aria-label="Copy the picture">Copy</Button>}
                <Button variant="primary" onClick={save} icon={<Download size={16} aria-hidden />}>{label}</Button>
              </span>
            </li></ul>
          )}
          {all?.count > 1 && (zip ? <div className="tl-actions"><div className="tl-progress im-grow" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(zip.done * 100)} aria-label="Working through all pictures"><i style={{ scale: `${Math.max(0.03, zip.done)} 1` }} /></div><Button variant="subtle" onClick={zip.stop}>Stop</Button></div>
            : <Button variant="secondary" className="!min-h-[44px]" onClick={saveAll} icon={<ImagePlus size={16} aria-hidden />}>{`Do all ${all.count} and save as ZIP`}</Button>)}
        </>
      )}
    </div>
  );
}

/** The columns of a stage: what is opened and set on one side, the picture and saving on the other. On a phone the picture stays in view while you move the sliders. */
export const Desk = ({ side, children, ...rest }) => <div className="im-desk" {...rest}><div className="im-side">{side}</div><div className="im-main">{children}</div></div>;
/** Whole sets of values to choose from. */
export function Presets({ list, v, set, label = "Ready made" }) {
  const swatch = (name, colors) => <span className="inline-flex items-center gap-2"><i aria-hidden className="h-[18px] w-[26px] rounded-md" style={{ background: `linear-gradient(90deg, ${colors.join(", ")})` }} />{name}</span>;
  return (
    <Pick
      label={label} options={list.map(([name, , colors]) => [name, colors ? swatch(name, colors) : name])}
      value={list.find(([, values]) => Object.entries(values).every(([k, x]) => v[k] === x))?.[0]} onChange={(name) => set({ ...v, ...list.find(([n]) => n === name)[1] })}
    />
  );
}
