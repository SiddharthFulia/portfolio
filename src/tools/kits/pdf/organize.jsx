// All pages of one or several files on a table: drag them to another place, turn,
// double, delete them, put empty ones between. Mouse, finger and keyboard.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, CopyPlus, FilePlus2, RotateCcw, RotateCw, Trash2, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { baseName } from "../../parts/files";
import Note, { saying } from "../../parts/Note";
import { PdfPage } from "../../parts/PdfPages";
import { openPdf, readPdf, savePdf } from "../../parts/pdf";
import { problem } from "../../problem";
import { assemble } from "./assemble";
import { newId } from "./Board";
import { count, small } from "./marks";
import { frameOf } from "./paint";
import "./pdf.css";

const keyOf = (f) => `${f.name}|${f.size}|${f.lastModified}`;
const ofFile = (f, n) => Array.from({ length: n }, (_, at) => ({ id: `${keyOf(f)}#${at}`, f: keyOf(f), at, turn: 0 }));

/** Every file opened for looking at, for as long as it is on the table. */
function useOpened(files) {
  const all = useRef(new Map()), [, show] = useState(0), gone = useRef(false);
  useEffect(() => {
    const keys = new Set(files.map(keyOf));
    for (const [k, v] of all.current) if (!keys.has(k)) { v.pdf?.destroy(); all.current.delete(k); }
    for (const f of files) if (!all.current.has(keyOf(f))) {
      const mine = { name: f.name }; all.current.set(keyOf(f), mine);
      readPdf(f).then(async (pdf) => { if (gone.current || all.current.get(keyOf(f)) !== mine) { pdf.destroy(); return; } const v = (await pdf.getPage(1)).getViewport({ scale: 1 }); Object.assign(mine, { pdf, size: [v.width, v.height] }); show((n) => n + 1); }).catch((error) => { mine.error = error; show((n) => n + 1); });
    }
    show((n) => n + 1);
  }, [files]);
  useEffect(() => { gone.current = false; const map = all.current; return () => { gone.current = true; map.forEach((v) => v.pdf?.destroy()); map.clear(); }; }, []);
  return all.current;
}

function Stage({ files, values, set }) {
  const opened = useOpened(files), list = useMemo(() => values.sheets ?? [], [values.sheets]), latest = useRef(list); latest.current = list;
  const past = useRef([]), last = useRef(null), grid = useRef(null), [chosen, setChosen] = useState(new Set()), [drag, setDrag] = useState(null), [said, say] = useState("");
  const ready = files.filter((f) => opened.get(keyOf(f))?.pdf).map(keyOf).join("/"), names = new Map(files.map((f, i) => [keyOf(f), String.fromCharCode(65 + (i % 26))]));

  // files that came or went since the last time
  useEffect(() => {
    const keys = new Set(files.map(keyOf)), known = new Set(values.known ?? []);
    const fresh = files.filter((f) => opened.get(keyOf(f))?.pdf && !known.has(keyOf(f)));
    if (!fresh.length && [...known].every((k) => keys.has(k))) return;
    past.current = [];
    set({ sheets: [...list.filter((p) => !p.f || keys.has(p.f)), ...fresh.flatMap((f) => ofFile(f, opened.get(keyOf(f)).pdf.numPages))], known: [...[...known].filter((k) => keys.has(k)), ...fresh.map(keyOf)] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, files]);

  const change = (next, words) => { past.current.push(latest.current); set({ sheets: next }); if (words) say(words); };
  const undo = () => { set({ sheets: past.current.pop() }); setChosen(new Set()); say("Undone"); };
  const picked = list.filter((p) => chosen.has(p.id)), many = picked.length, those = many === 1 ? "the page" : `${many} pages`;
  const turn = (by) => change(list.map((p) => (chosen.has(p.id) ? { ...p, turn: (p.turn + by + 360) % 360 } : p)), `Turned ${those}`);
  const drop = (ids = chosen) => {
    const next = Math.min(list.findIndex((p) => ids.has(p.id)), list.length - ids.size - 1);
    requestAnimationFrame(() => grid.current?.querySelectorAll(".pf-sheet")[next]?.focus({ preventScroll: true })); // the page that takes its place, for the keyboard
    change(list.filter((p) => !ids.has(p.id)), `Deleted ${ids.size === 1 ? "the page" : `${ids.size} pages`}`); setChosen(new Set());
  };
  const double = () => { change(list.flatMap((p) => (chosen.has(p.id) ? [p, { ...p, id: newId() }] : [p])), `Doubled ${those}`); };
  const blank = () => { const at = many ? list.findIndex((p) => p.id === picked.at(-1).id) + 1 : list.length, near = list[at - 1] ?? list[0]; const next = [...list]; next.splice(at, 0, { id: newId(), at: -1, turn: 0, like: near && (near.like ?? { f: near.f, at: near.at, turn: near.turn }) }); change(next, `Put an empty page at place ${at + 1}`); };
  /** Moves pages so that they stand before place `to` (counted in the list as it is). */
  const move = (ids, to) => { const moving = list.filter((p) => ids.has(p.id)), next = [...list.slice(0, to).filter((p) => !ids.has(p.id)), ...moving, ...list.slice(to).filter((p) => !ids.has(p.id))]; if (next.every((p, i) => p.id === list[i].id)) return; change(next, `Moved to place ${next.indexOf(moving[0]) + 1}`); };
  const step = (ids, by) => { const at = list.flatMap((p, i) => (ids.has(p.id) ? [i] : [])); move(ids, by < 0 ? Math.max(0, at[0] - 1) : Math.min(list.length, at.at(-1) + 2)); };
  const press = (id, e) => {
    const next = new Set(chosen), i = list.findIndex((p) => p.id === id), from = list.findIndex((p) => p.id === last.current);
    if (e.shiftKey && from >= 0) list.slice(Math.min(i, from), Math.max(i, from) + 1).forEach((p) => next.add(p.id)); else if (next.has(id)) next.delete(id); else next.add(id);
    last.current = id; setChosen(next);
  };
  const keys = (e, id, i) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], ids = chosen.has(id) ? chosen : new Set([id]);
    if (by && e.altKey) { e.preventDefault(); step(ids, by); requestAnimationFrame(() => grid.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus()); } else if (by) { e.preventDefault(); grid.current.querySelectorAll(".pf-sheet")[i + by]?.focus(); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); drop(ids); }
  };

  // ── Dragging: at once with the mouse, after holding still for a moment with a finger ──
  const grab = (e, id) => {
    if (e.button > 0 || !e.isPrimary) return;
    const card = e.currentTarget, from = [e.clientX, e.clientY], touch = e.pointerType !== "mouse", ids = chosen.has(id) ? chosen : new Set([id]), page = card.getBoundingClientRect();
    let on = false, to = null, spot = from, scroll = 0;
    const place = () => {
      const cards = [...grid.current.querySelectorAll(".pf-sheet")], boxes = cards.map((c) => c.getBoundingClientRect());
      let best = null;
      boxes.forEach((b, i) => { const dy = Math.max(b.top - spot[1], 0, spot[1] - b.bottom), dx = spot[0] - (b.left + b.width / 2), d = dy * 4 + Math.abs(dx); if (!best || d < best.d) best = { d, i, after: dx > 0 }; });
      to = best.i + (best.after ? 1 : 0);
      setDrag({ ids, to, mark: best.i + (best.after ? 0.5 : 0), x: spot[0], y: spot[1], w: page.width, h: page.height });
    };
    const begin = () => { on = true; last.current = id; navigator.vibrate?.(12); card.setPointerCapture?.(e.pointerId); place(); roll(); };
    const roll = () => { if (!on) return; const near = 56, box = grid.current.getBoundingClientRect(), top = Math.max(0, box.top), low = Math.min(innerHeight, box.bottom), y = spot[1], by = y < top + near ? (y - top - near) / 5 : y > low - near ? (y - low + near) / 5 : 0; if (by) { grid.current.scrollTop += by; place(); } scroll = requestAnimationFrame(roll); };
    const wait = touch ? setTimeout(begin, 260) : null;
    const go = (ev) => { if (ev.pointerId !== e.pointerId) return; spot = [ev.clientX, ev.clientY]; const way = Math.hypot(spot[0] - from[0], spot[1] - from[1]); if (!on) { if (touch) { if (way > 9) end(); } else if (way > 5) begin(); return; } place(); };
    const still = (ev) => { if (on && ev.cancelable) ev.preventDefault(); };
    const end = () => { clearTimeout(wait); cancelAnimationFrame(scroll); removeEventListener("pointermove", go); removeEventListener("pointerup", up); removeEventListener("pointercancel", stop); removeEventListener("touchmove", still); removeEventListener("keydown", esc); };
    const stop = () => { end(); on = false; setDrag(null); };
    const up = () => { const was = on; stop(); if (was) { const no = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener("click", no, { capture: true, once: true }); setTimeout(() => removeEventListener("click", no, true), 60); move(ids, to); } };
    const esc = (ev) => ev.key === "Escape" && stop();
    addEventListener("pointermove", go); addEventListener("pointerup", up); addEventListener("pointercancel", stop); addEventListener("touchmove", still, { passive: false }); addEventListener("keydown", esc);
  };

  const bad = [...opened.values()].filter((o) => o.error);
  const shape = (p) => { const o = opened.get(p.f ?? p.like?.f); return o?.size ? o.size[0] / o.size[1] : 0.707; };
  const lead = drag && list.find((p) => drag.ids.has(p.id));
  const act = [["Turn left", RotateCcw, () => turn(-90)], ["Turn right", RotateCw, () => turn(90)], ["Delete", Trash2, () => drop()], ["Double", CopyPlus, double], ["Earlier", ArrowLeft, () => step(chosen, -1)], ["Later", ArrowRight, () => step(chosen, 1)]];
  return (
    <>
      <div className="pf-bar" role="toolbar" aria-label="Pages">
        {act.map(([label, Icon, on]) => <Button key={label} variant="subtle" disabled={!many} onClick={on} aria-label={label} title={label} icon={<Icon size={18} aria-hidden />}>{label[0] !== "E" && label[0] !== "L" && <span className="pf-long">{label}</span>}</Button>)}
        <Button variant="subtle" onClick={blank} disabled={!list.length} aria-label="Empty page" title="Empty page" icon={<FilePlus2 size={18} aria-hidden />}><span className="pf-long">Empty page</span></Button>
      </div>
      <div className="pf-head">
        <p className="tl-hint">{many ? `${count(many)} chosen.` : "Tap pages to choose them. Drag one to another place, with a finger after a short hold."}</p>
        <div className="tl-tools">{past.current.length > 0 && <Button variant="subtle" onClick={undo} icon={<Undo2 size={17} aria-hidden />}>Undo</Button>}{list.length > 1 && <Button variant="subtle" onClick={() => setChosen(many === list.length ? new Set() : new Set(list.map((p) => p.id)))}>{many === list.length ? "Choose none" : "Choose all"}</Button>}</div>
      </div>
      {bad.map((o) => <Note key={o.name} kind="error">{saying(o.error)}</Note>)}
      <p className="sr-only" aria-live="polite">{said}</p>
      <ul ref={grid} className="pf-grid" data-drag={!!drag || undefined} onContextMenu={(e) => e.preventDefault()}>
        {!list.length && !bad.length && [0, 1, 2].map((i) => <li key={i}><span className="pf-cell"><span className="tl-pdf-page" style={{ aspectRatio: 0.707, "--ratio": 0.707 }} /></span></li>)}
        {list.map((p, i) => {
          const o = opened.get(p.f), name = p.f ? `page ${p.at + 1}${files.length > 1 ? ` of ${o?.name ?? "a file"}` : ""}` : "empty page";
          return (
            <li key={p.id} data-before={(drag?.mark === i) || undefined} data-after={(drag?.mark === i + 0.5) || undefined}>
              <Button variant="bare" className="pf-sheet" data-id={p.id} aria-pressed={chosen.has(p.id)} aria-label={`Place ${i + 1}: ${name}${p.turn ? `, turned ${p.turn} degrees` : ""}`} data-tone={chosen.has(p.id) ? "keep" : undefined} data-lifted={drag?.ids.has(p.id) || undefined} onClick={(e) => press(p.id, e)} onPointerDown={(e) => grab(e, p.id)} onKeyDown={(e) => keys(e, p.id, i)}>
                <span className="pf-cell">{o?.pdf ? <PdfPage pdf={o.pdf} at={p.at} shape={shape(p)} turn={p.turn} /> : <span className="tl-pdf-page pf-empty" style={{ aspectRatio: shape(p), "--ratio": shape(p), "--turn": `${p.turn}deg` }}>{!p.f && "empty"}</span>}</span>
                <span className="pf-num">{i + 1}{files.length > 1 && p.f && <b>{names.get(p.f)}{p.at + 1}</b>}</span>
              </Button>
            </li>
          );
        })}
      </ul>
      {files.length > 1 && <p className="tl-hint">{files.map((f) => `${names.get(keyOf(f))} is ${f.name}`).join(", ")}.</p>}
      {lead && createPortal(<div className="pf-ghost" style={{ width: drag.w * 0.8, left: drag.x, top: drag.y }}>{opened.get(lead.f)?.pdf ? <PdfPage pdf={opened.get(lead.f).pdf} at={lead.at} shape={shape(lead)} turn={lead.turn} /> : <span className="tl-pdf-page" style={{ aspectRatio: 0.707 }} />}{drag.ids.size > 1 && <b>{drag.ids.size}</b>}</div>, document.body)}
    </>
  );
}

export const organizePdf = {
  kind: "files", saving: false, accept: ".pdf,application/pdf", many: true, title: "Drop one or more PDFs here", auto: small, verb: "Save the PDF", Stage,
  fields: [],
  async run(files, { sheets, known }, { progress, signal }) {
    const keys = files.map(keyOf), docs = new Map(), all = new Set(known ?? []);
    if (known && !keys.every((k) => all.has(k))) return null; // the table is still being laid
    for (const [i, f] of files.entries()) { if (signal.aborted) return null; docs.set(keys[i], await openPdf(f)); progress((0.6 * (i + 1)) / files.length); }
    const list = (sheets ?? files.flatMap((f, i) => ofFile(f, docs.get(keys[i]).getPageCount()))).filter((p) => !p.f || docs.has(p.f));
    if (!list.length) problem("Every page is deleted. Keep at least one.");
    const sizeOf = (like) => { const d = docs.get(like?.f); if (!d) return [595.28, 841.89]; const { W, H } = frameOf(d.getPage(like.at)); return (like.turn ?? 0) % 180 ? [H, W] : [W, H]; };
    const out = await assemble(list.map((p) => (p.f ? { doc: docs.get(p.f), at: p.at, turn: p.turn } : { size: p.turn % 180 ? sizeOf(p.like).reverse() : sizeOf(p.like) })), { whole: files.length === 1 });
    return { blob: await savePdf(out), name: `${baseName(files[0].name)}-${files.length > 1 ? "and-more" : "organized"}.pdf`, note: count(list.length) };
  },
};
