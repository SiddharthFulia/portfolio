// One page of a PDF, large, with things lying on it that can be made, moved and
// sized with the mouse, a finger or the keyboard. Places are in points from the
// TOP left corner of the page as it is seen.
//
//   item   { id, page, x, y, w, h, kind, … }   or { auto: true, size } when its size comes from its text
//   render (item, k) => what it looks like; k is pixels for one point
//   draw   what pressing on the empty page does: "box", "line", "pen", or null for nothing
//   stay   a new thing is not chosen, so that the next one can be made right beside it
//   go     { page }: a new object shows that page
//   make   ({ page, W, H, x, y, w, h, from, to, points, tap }) => a new item, a list of them, or null
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, CopyPlus, Hand, Trash2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "../../../components/ui";
import Note, { saying } from "../../parts/Note";
import { PdfPage } from "../../parts/PdfPages";
import usePdf from "../../parts/usePdf";
import "./pdf.css";

let last = 0;
export const newId = () => `${Date.now().toString(36)}${(last += 1)}`;
const clamp = (n, a, b) => Math.min(Math.max(n, a), Math.max(a, b));

const keyOf = (f) => `${f.name}|${f.size}|${f.lastModified}`;
/** What lies on the pages of this file, for run(). */
export const itemsFor = (file, values) => (values.itemsOf === keyOf(file) ? values.items ?? [] : []);

/** The things on the pages, with a way back. They belong to one file: another one starts empty. */
export function useItems([file], values, set) {
  const key = keyOf(file), items = itemsFor(file, values), latest = useRef(items);
  latest.current = items;
  const past = useRef([]), typing = useRef(null);
  const [chosen, choose] = useState(null);
  /** `what`: changes with the same name shortly after each other are one step back. */
  const change = useCallback((next, what) => {
    const old = latest.current, now = Date.now(), t = typing.current;
    if (!what || t?.what !== what || now - t.at > 1200) past.current = [...past.current.slice(-60), old];
    typing.current = { what, at: now };
    latest.current = typeof next === "function" ? next(old) : next;
    set({ items: latest.current, itemsOf: key });
  }, [key, set]);
  const undo = past.current.length ? () => { set({ items: past.current.pop(), itemsOf: key }); choose(null); } : null;
  return {
    items, change, undo, chosen: items.find((i) => i.id === chosen) ?? null, choose,
    put: (id, more) => change((l) => l.map((i) => (i.id === id ? { ...i, ...more } : i)), id + Object.keys(more)),
    add: (one, pick = true) => { const list = [one].flat().filter(Boolean).map((i) => ({ id: newId(), ...i })); if (!list.length) return; change((l) => [...l, ...list]); choose(pick && list.length === 1 ? list[0].id : null); },
    remove: (id) => { change((l) => l.filter((i) => i.id !== id)); choose(null); },
  };
}

function Thing({ item, box, k, W, H, chosen, name, only, square, onChoose, onPut, onRemove, children }) {
  const el = useRef(null), [live, setLive] = useState(null), it = { ...item, ...live };
  const drag = (e, how) => {
    if (e.button > 0) return;
    e.stopPropagation(); e.preventDefault(); onChoose();
    el.current.focus({ preventScroll: true }); el.current.setPointerCapture(e.pointerId);
    const from = [e.clientX, e.clientY], k1 = box.current.getBoundingClientRect().width / W, real = el.current.getBoundingClientRect(), w0 = item.auto ? real.width / k1 : item.w, h0 = item.auto ? real.height / k1 : item.h;
    let next = null;
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = (ev.clientX - from[0]) / k1, dy = (ev.clientY - from[1]) / k1;
      if (!next && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) < 3) return;
      if (how === "move") next = { x: clamp(item.x + dx, item.outside ? -w0 / 2 : 0, W - w0 * (item.outside ? 0.5 : 1)), y: clamp(item.y + dy, item.outside ? -h0 / 2 : 0, H - h0 * (item.outside ? 0.5 : 1)) };
      else if (item.auto) next = { size: clamp(item.size * Math.max(0.1, (w0 + dx) / w0, (h0 + dy) / h0 * 0.999), 4, 200) };
      else {
        const l = how.includes("w"), t = how.includes("n"), least = item.least ?? 8;
        let w = how.includes("e") ? item.w + dx : l ? item.w - dx : item.w, h = how.includes("s") ? item.h + dy : t ? item.h - dy : item.h;
        if (item.ratio || square) { w = Math.max(w, h * (item.w / item.h)); h = w / (item.w / item.h); }
        w = clamp(w, least, l ? item.x + item.w : W - item.x); h = clamp(h, least, t ? item.y + item.h : H - item.y);
        if (item.ratio || square) { const r = item.w / item.h; if (w / h > r) w = h * r; else h = w / r; }
        next = { w, h, x: l ? item.x + item.w - w : item.x, y: t ? item.y + item.h - h : item.y };
      }
      setLive(next);
    };
    const up = (ev) => { if (ev.pointerId !== e.pointerId) return; for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]]) el.current?.removeEventListener(n, f); setLive(null); if (next) onPut(next); };
    for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]]) el.current.addEventListener(n, f);
  };
  const keys = (e) => {
    if (e.target !== el.current) return;
    const by = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
    if (d) { e.preventDefault(); if (e.altKey && !item.auto) onPut({ w: clamp(item.w + d[0], 4, W - item.x), h: item.ratio ? clamp(item.w + d[0], 4, W - item.x) * (item.h / item.w) : clamp(item.h + d[1], 4, H - item.y) }); else onPut({ x: clamp(item.x + d[0], 0, W - (item.w ?? 0)), y: clamp(item.y + d[1], 0, H - (item.h ?? 0)) }); }
    if (["Delete", "Backspace"].includes(e.key) && !only) { e.preventDefault(); const board = el.current.closest(".pf-board"), near = [el.current.nextElementSibling, el.current.previousElementSibling].find((o) => o?.matches(".pf-thing")); onRemove(); requestAnimationFrame(() => (near ?? board?.querySelector(".pf-tools button"))?.focus()); }
    if (e.key === "Escape") onChoose(null);
  };
  const tiny = !item.auto && Math.min(it.w, it.h) * k < 44;
  const grips = item.grips ?? (item.auto || (tiny && item.ratio) ? ["se"] : item.ratio ? ["nw", "ne", "sw", "se"] : ["nw", "n", "ne", "e", "se", "s", "sw", "w"]).filter((g) => g.length === 2 || item.grips || (g === "n" || g === "s" ? it.w * k > 50 : it.h * k > 50));
  return (
    <div ref={el} className="pf-thing" role="group" tabIndex={0} aria-label={`${name}. Move it with the arrow keys${only ? "" : ", Delete removes it"}`} data-chosen={chosen || undefined} data-tiny={(tiny && !item.grips) || undefined} data-kind={item.kind}
      style={{ left: `${(100 * it.x) / W}%`, top: `${(100 * it.y) / H}%`, ...(item.auto ? {} : { width: `${(100 * it.w) / W}%`, height: `${(100 * it.h) / H}%` }) }} onPointerDown={(e) => drag(e, "move")} onKeyDown={keys} onFocus={() => !chosen && onChoose()}>
      {children(it, k)}
      {chosen && grips.map((g) => <i key={g} className="pf-grip" data-at={g} onPointerDown={(e) => drag(e, g)} aria-hidden />)}
    </div>
  );
}

export default function Board({ file, it, render, nameOf = () => "Thing", draw = null, make, tools, below, over, hint, only = false, stay = false, copy = true, repeat = false, onPage, start = 0, go, foot, forms = false }) {
  const { pdf, sizes, error } = usePdf(file), layer = useRef(null);
  const [at, setAt] = useState(start), [size, setSize] = useState(null), [k, setK] = useState(1), [zoom, setZoom] = useState(1), [hand, setHand] = useState(false), [draft, setDraft] = useState(null);
  const n = pdf?.numPages ?? 0, page = Math.min(at, Math.max(0, n - 1)), { W, H } = size?.page === page && size.pdf === pdf ? size : { W: sizes?.width ?? 595, H: sizes?.height ?? 842 };
  const shown = useRef(file);
  useEffect(() => { if (shown.current !== file) { shown.current = file; setAt(0); } }, [file]);
  useEffect(() => { if (go) setAt(go.page); }, [go]);
  const tell = useRef(onPage); tell.current = onPage;
  useEffect(() => { if (pdf) tell.current?.({ page, W, H, pdf, n }); }, [pdf, page, W, H, n]);
  useEffect(() => { if (!layer.current) return undefined; const o = new ResizeObserver(([e]) => setK(e.contentRect.width / W)); o.observe(layer.current); return () => o.disconnect(); }, [W, pdf]);
  if (error) return <Note kind="error">{saying(error)}</Note>;
  const drawing = draw && !hand, mine = it.items.filter((i) => i.page === page), chosen = it.chosen?.page === page ? it.chosen : null;

  const press = (e) => {
    if (e.button > 0 || !e.isPrimary) return;
    if (!drawing) { it.choose(null); return; }
    e.preventDefault(); it.choose(null); layer.current.setPointerCapture(e.pointerId);
    const r = layer.current.getBoundingClientRect(), spot = (ev) => [clamp(((ev.clientX - r.left) / r.width) * W, 0, W), clamp(((ev.clientY - r.top) / r.height) * H, 0, H)], from = spot(e), points = [from];
    let to = from;
    const box = () => ({ page, W, H, x: Math.min(from[0], to[0]), y: Math.min(from[1], to[1]), w: Math.abs(to[0] - from[0]), h: Math.abs(to[1] - from[1]), from, to, points, tap: Math.hypot(to[0] - from[0], to[1] - from[1]) * (r.width / W) < 6 && points.length < 8 });
    const move = (ev) => { if (!ev.isPrimary) return; for (const c of ev.getCoalescedEvents?.() ?? [ev]) { to = spot(c); const p = points.at(-1); if (draw === "pen" && Math.hypot(to[0] - p[0], to[1] - p[1]) > 0.8) points.push(to); } setDraft(box()); };
    const up = (ev) => { if (!ev.isPrimary) return; layer.current?.removeEventListener("pointermove", move); layer.current?.removeEventListener("pointerup", up); layer.current?.removeEventListener("pointercancel", up); setDraft(null); if (ev.type === "pointerup") Promise.resolve(make(box())).then((x) => x && it.add(x, !stay)); };
    layer.current.addEventListener("pointermove", move); layer.current.addEventListener("pointerup", up); layer.current.addEventListener("pointercancel", up);
  };
  return (
    <div className="pf-board">
      {tools && <div className="pf-tools">{tools}</div>}
      {hint && <p className="tl-hint">{hint}</p>}
      <div className="pf-view" data-zoom={zoom > 1 || undefined}>
        <div className="pf-paper" style={{ "--zoom": zoom, "--ratio": W / H }}>
          {pdf ? <PdfPage key={page} pdf={pdf} at={page} forms={forms} shape={W / H} onSize={(w, h) => setSize({ page, pdf, W: w, H: h })} /> : <span className="tl-pdf-page" style={{ aspectRatio: 0.707 }} role="status" aria-label="Loading the page" />}
          {pdf && (
            <div ref={layer} className="pf-layer" data-draw={drawing || undefined} onPointerDown={press}>
              {over?.({ page, k, W, H })}
              {mine.map((i) => <Thing key={i.id} item={i} box={layer} k={k} W={W} H={H} only={only} chosen={chosen?.id === i.id} name={nameOf(i)} onChoose={(x) => it.choose(x === null ? null : i.id)} onPut={(m) => it.put(i.id, m)} onRemove={() => it.remove(i.id)}>{render}</Thing>)}
              {draft && !draft.tap && (draw === "box" ? <i className="pf-draft" style={{ left: `${(100 * draft.x) / W}%`, top: `${(100 * draft.y) / H}%`, width: `${(100 * draft.w) / W}%`, height: `${(100 * draft.h) / H}%` }} />
                : <svg className="pf-draft-line" viewBox={`0 0 ${W} ${H}`} aria-hidden><polyline points={(draw === "pen" ? draft.points : [draft.from, draft.to]).map((p) => p.join(",")).join(" ")} /></svg>)}
            </div>
          )}
        </div>
      </div>
      <div className="pf-pager">
        <span className="pf-group">
          <Button variant="subtle" disabled={!page} onClick={() => { setAt(page - 1); it.choose(null); }} aria-label="Page before" icon={<ChevronLeft size={19} aria-hidden />} />
          <span className="tabular-nums" aria-live="polite"><span className="pf-long">Page </span>{page + 1} of {n || 1}</span>
          <Button variant="subtle" disabled={page >= n - 1} onClick={() => { setAt(page + 1); it.choose(null); }} aria-label="Next page" icon={<ChevronRight size={19} aria-hidden />} />
        </span>
        <span className="pf-group">
          {draw && zoom > 1 && <Button variant="subtle" aria-pressed={hand} data-on={hand || undefined} onClick={() => setHand(!hand)} aria-label="Move the page instead of drawing" icon={<Hand size={18} aria-hidden />} />}
          <Button variant="subtle" disabled={zoom <= 1} onClick={() => { setZoom(zoom - 0.5); if (zoom <= 1.5) setHand(false); }} aria-label="Smaller" icon={<ZoomOut size={18} aria-hidden />} />
          <Button variant="subtle" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.5)} aria-label="Larger" icon={<ZoomIn size={18} aria-hidden />} />
          {it.undo && <Button variant="subtle" onClick={it.undo} aria-label="Undo" icon={<Undo2 size={18} aria-hidden />} />}
        </span>
      </div>
      {chosen && !only && (
        <div className="pf-inspect">
          {below?.(chosen, (m) => it.put(chosen.id, m))}
          <div className="tl-tools">
            {copy && <Button variant="subtle" onClick={() => it.add({ ...chosen, id: newId(), x: clamp(chosen.x + 14, 0, W - 10), y: clamp(chosen.y + 14, 0, H - 10) })} icon={<Copy size={16} aria-hidden />}>Double</Button>}
            {repeat && n > 1 && <Button variant="subtle" onClick={() => it.change((l) => [...l, ...Array.from({ length: n }, (_, p) => p).filter((p) => p !== page && !l.some((i) => i.page === p && i.twin === (chosen.twin ?? chosen.id))).map((p) => ({ ...chosen, id: newId(), page: p, twin: chosen.twin ?? chosen.id }))])} icon={<CopyPlus size={16} aria-hidden />}>On every page</Button>}
            <Button variant="subtle" onClick={() => it.remove(chosen.id)} icon={<Trash2 size={16} aria-hidden />}>Delete</Button>
          </div>
        </div>
      )}
      {foot?.({ page, setPage: setAt, n })}
    </div>
  );
}

/** Where a new thing goes: a little further down each time, so that nothing hides below another. */
export const middle = (items, { page, W, H }, w, h, down = 0.4) => { const n = items.filter((i) => i.page === page).length % 8; return { page, x: clamp((W - w) / 2 + n * 9, 0, W - w), y: clamp(H * down + n * 12, 0, H - h), w, h }; };
