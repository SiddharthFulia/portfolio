// The timeline. Clips are ordinary elements placed by transform; while something
// is dragged, a copy follows the pointer and the others already make room.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowLeftToLine, ArrowRightToLine, ArrowUp, Blend, Bookmark, ChevronsLeftRight, ClipboardPaste, Copy, CopyPlus, Eye, EyeOff, FoldHorizontal, Lock, LockOpen, Magnet, MoreVertical,
  Plus, Snowflake, SquareSplitHorizontal, Trash2, Volume2, VolumeX, X, ZoomIn, ZoomOut,
} from 'lucide-react';
import { Button, Slider } from '../ui';
import { IconBtn, MenuBtn, MenuList } from './ui';
import { reducedMotion, useEditor, useKit, usePlayhead } from './ctx';
import TimelineClip from './TimelineClip';
import { clamp, clipEnd, clipLength, clock, docLength, findClip, isMain, near, round, seconds } from '../../lib/editor/doc';
import * as ops from '../../lib/editor/ops';
import { snap, snapPoints } from '../../lib/editor/snap';
import { onStrips } from '../../lib/editor/strips';
import { onPeaks } from '../../lib/editor/sound';
import { DRAG_MEDIA } from './dragTypes';

const HEAD = 146;
const SNAP_PX = 8;
const TOP_BAND = 20;           // free space above the first track, to drop onto a new one

const rowsOf = (doc) => [...doc.tracks.filter((t) => t.kind === 'visual').reverse(), ...doc.tracks.filter((t) => t.kind === 'audio')];
const heightOf = (doc, track, phone) => {
  if (track.kind === 'audio') return phone ? 40 : 44;
  if (isMain(doc, track)) return phone ? 56 : 62;
  return track.clips.some((c) => c.type === 'media') ? 46 : 34;
};
const pick = (s) => ({ doc: s.doc, media: s.media, selection: s.selection, zoom: s.zoom, range: s.range });

const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800];
function paintRuler(canvas, { left, width, zoom, origin, fps }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const h = 26;
  if (canvas.width !== Math.round(width * dpr)) { canvas.width = Math.round(width * dpr); canvas.height = h * dpr; canvas.style.width = `${width}px`; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, h);
  const css = getComputedStyle(canvas);
  const frames = [1, 2, 5, 10].map((n) => n / fps).find((s) => s * zoom >= 76);
  const step = frames || STEPS.find((s) => s * zoom >= 76) || 3600;
  const parts = frames ? Math.max(1, Math.round(step * fps)) : step === 1 ? 4 : 5;
  ctx.font = `500 10.5px ${css.fontFamily}`; ctx.textBaseline = 'middle';
  const first = Math.max(0, Math.floor((left - origin) / zoom / step));
  for (let i = first; ; i += 1) {
    const x = origin + i * step * zoom - left;
    if (x > width) break;
    ctx.fillStyle = css.color;
    ctx.fillText(frames ? clock(i * step, fps) : clock(i * step), x + 5, 10);
    ctx.fillStyle = css.borderTopColor;
    ctx.fillRect(Math.round(x), 4, 1, h - 4);
    for (let p = 1; p < parts; p += 1) ctx.fillRect(Math.round(x + (p * step * zoom) / parts), h - 6, 1, 6);
  }
}

export default function Timeline({ phone, touch }) {
  const kit = useKit();
  const { store, player, actions, ui } = kit;
  const live = useEditor(pick);
  const { media, selection, zoom, range } = live;
  const [draft, setDraft] = useState(null);             // { doc, ids } while clips are moved
  const doc = draft?.doc || live.doc;
  const [version, setVersion] = useState(0);
  const [menu, setMenu] = useState(null);
  const [view, setView] = useState({ w: 800, h: 200 });
  const scroller = useRef(null);
  const ruler = useRef(null);
  const head = useRef(null);
  const line = useRef(null);
  const tip = useRef(null);
  const ghosts = useRef(null);
  const marquee = useRef(null);
  const drop = useRef(null);
  const scrubbing = useRef(false);
  const auto = useRef(-1);                              // where we scrolled to ourselves
  const anchor = useRef(null);
  const drag = useRef(null);

  const origin = phone ? view.w / 2 : HEAD;
  const length = docLength(doc);
  const inner = Math.max(view.w, origin + length * zoom + (phone ? view.w / 2 : Math.max(260, view.w * 0.4)));
  const rows = useMemo(() => rowsOf(doc), [doc]);

  // ── Drawing what is in view ──────────────────────────────────

  const originRef = useRef(origin); originRef.current = origin;
  const painters = useMemo(() => ({
    set: new Set(),
    view() { const el = scroller.current; const left = el ? el.scrollLeft - originRef.current : 0; return { left, right: left + (el?.clientWidth || 1200) }; },
  }), []);
  const redraw = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    paintRuler(ruler.current, { left: el.scrollLeft, width: el.clientWidth, zoom: store.get().zoom, origin: originRef.current, fps: store.get().doc.fps });
    const v = painters.view();
    for (const p of painters.set) p.paint(v);
  }, [painters, store]);
  useEffect(() => { redraw(); }, [redraw, zoom, view, inner, doc.fps]);
  useEffect(() => {
    const on = () => setVersion((v) => v + 1);
    const offs = [onStrips(on), onPeaks(on)];
    const theme = new MutationObserver(() => { on(); redraw(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { offs.forEach((f) => f()); theme.disconnect(); };
  }, [redraw]);
  useLayoutEffect(() => {
    const el = scroller.current;
    const o = new ResizeObserver(() => setView({ w: el.clientWidth, h: el.clientHeight }));
    setView({ w: el.clientWidth, h: el.clientHeight });
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const scrollTo = useCallback((x) => { const el = scroller.current; el.scrollLeft = x; auto.current = el.scrollLeft; }, []);

  const raf = useRef(0);
  const onScroll = () => {
    const el = scroller.current;
    if (phone && Math.abs(el.scrollLeft - auto.current) > 1 && !drag.current) {
      auto.current = el.scrollLeft;
      if (player.playing) player.pause();
      player.seek(el.scrollLeft / zoom);
    }
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; redraw(); });
  };

  // ── Playhead ─────────────────────────────────────────────────

  const shown = useRef(0);
  usePlayhead((t) => {
    const el = scroller.current;
    if (phone) { if (Math.abs(el.scrollLeft - t * zoom) > 1) scrollTo(t * zoom); shown.current = t; return; }
    const jump = Math.abs(t - shown.current) * zoom > 12 && !player.playing && !scrubbing.current && !reducedMotion();
    head.current.dataset.ease = jump ? '1' : '';
    head.current.style.transform = `translateX(${origin + t * zoom}px)`;
    shown.current = t;
    if (scrubbing.current || drag.current) return;
    const x = origin + t * zoom - el.scrollLeft;
    if (x > el.clientWidth - 40 || x < HEAD - 1) el.scrollLeft = Math.max(0, t * zoom - (player.playing ? 60 : (el.clientWidth - HEAD) / 2));
  }, [zoom, origin, phone]);

  // ── Zoom ─────────────────────────────────────────────────────

  const zoomBy = useCallback((k, at) => {
    const el = scroller.current;
    const t = at?.t ?? player.time;
    anchor.current = { t, x: at?.x ?? clamp(originRef.current + t * store.get().zoom - el.scrollLeft, 0, el.clientWidth) };
    store.setZoom(store.get().zoom * k);
  }, [player, store]);
  useLayoutEffect(() => {
    const a = anchor.current;
    if (a) { anchor.current = null; scrollTo(Math.max(0, origin + a.t * zoom - a.x)); } else if (phone) scrollTo(player.time * zoom);
  }, [zoom, origin, phone, player, scrollTo]);
  const fit = useCallback(() => {
    const el = scroller.current;
    const sec = docLength(store.get().doc);
    if (!sec || !el) return;
    anchor.current = { t: 0, x: originRef.current };
    store.setZoom(clamp((el.clientWidth - (phone ? 90 : HEAD + 60)) / sec, 2, 200));
  }, [phone, store]);
  useEffect(() => { ui.zoom = zoomBy; ui.fit = fit; }, [ui, zoomBy, fit]);
  const was = useRef(0);
  useEffect(() => { if (!was.current && length) requestAnimationFrame(fit); was.current = length; }, [length, fit]);

  useEffect(() => {
    const el = scroller.current;
    const timeAt = (x) => (x - el.getBoundingClientRect().left + el.scrollLeft - originRef.current) / store.get().zoom;
    const wheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomBy(Math.exp(-clamp(e.deltaY, -60, 60) * 0.008), phone ? undefined : { t: Math.max(0, timeAt(e.clientX)), x: e.clientX - el.getBoundingClientRect().left });
      } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollHeight <= el.clientHeight + 1) { e.preventDefault(); el.scrollLeft += e.deltaY; }
    };
    let pinch = null;
    const touches = (e) => {
      if (drag.current?.active) { if (e.cancelable) e.preventDefault(); return; }
      if (e.touches.length !== 2) { pinch = null; return; }
      if (e.cancelable) e.preventDefault();
      const d = Math.abs(e.touches[0].clientX - e.touches[1].clientX) + 1;
      if (pinch) zoomBy(d / pinch);
      pinch = d;
    };
    const lift = () => { pinch = null; };
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('touchmove', touches, { passive: false });
    el.addEventListener('touchend', lift);
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('touchmove', touches); el.removeEventListener('touchend', lift); };
  }, [phone, store, zoomBy]);

  // ── Pointer ──────────────────────────────────────────────────

  const timeAt = (clientX) => { const el = scroller.current; return Math.max(0, (clientX - el.getBoundingClientRect().left + el.scrollLeft - origin) / zoom); };
  const mark = (t) => { const el = line.current; el.hidden = t === null; if (t !== null) el.style.transform = `translateX(${origin + t * zoom}px)`; };
  const lengthOfFile = (clip) => { const m = clip.type === 'media' && store.get().media[clip.mediaId]; return m && m.kind !== 'image' ? m.durationSec || 0 : 0; };

  const targetAt = (clientY, kind) => {
    const box = scroller.current.querySelector('.ed-tl-rows');
    const list = [...box.querySelectorAll('.ed-tl-row')];
    const top = list[0]?.getBoundingClientRect();
    if (kind === 'visual' && top && clientY < top.top) return { newTrack: 'visual' };
    for (const el of list) { const r = el.getBoundingClientRect(); if (clientY >= r.top && clientY < r.bottom) return { trackId: el.dataset.track }; }
    const last = list[list.length - 1]?.getBoundingClientRect();
    return kind === 'audio' && last && clientY >= last.bottom ? { newTrack: 'audio' } : null;
  };

  const liftGhosts = (d) => {
    const host = ghosts.current;
    host.replaceChildren();
    const base = host.parentElement.getBoundingClientRect();
    for (const id of d.ids) {
      const el = scroller.current.querySelector(`.ed-clip[data-id="${id}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const copy = el.cloneNode(true);
      const from = el.querySelector('canvas'); const to = copy.querySelector('canvas');
      if (from && to && from.width) { to.width = from.width; to.height = from.height; to.getContext('2d').drawImage(from, 0, 0); }
      copy.style.transform = `translate(${r.left - base.left}px, ${r.top - base.top}px)`;
      host.appendChild(copy);
    }
  };

  const beginMove = (d) => { d.active = true; d.started = true; d.from = store.get().doc; liftGhosts(d); scroller.current.dataset.moving = '1'; };

  const moveTo = (d, e) => {
    const el = scroller.current;
    const now = el.scrollLeft - d.scroll;
    let dt = (e.clientX - d.x + now) / zoom;
    const { from } = d;
    const clips = d.ids.map((id) => findClip(from, id)).filter(Boolean);
    const held = clips.find((c) => c.clip.id === d.id);
    const first = Math.min(...clips.map((c) => c.clip.start));
    dt = Math.max(dt, -first);
    let hit = null;
    if (store.get().snapping && !e.altKey) {
      hit = snap(clips.flatMap(({ clip }) => [clip.start + dt, clipEnd(clip) + dt]), snapPoints(from, d.ids, player.time), SNAP_PX / zoom);
      if (hit) dt += hit.by;
    }
    let target = targetAt(e.clientY, held.track.kind);
    if (target?.trackId) { const t = from.tracks.find((x) => x.id === target.trackId); if (!t || t.kind !== held.track.kind || t.locked) target = null; }
    if (d.fixed) target = null;
    d.last = { dt, heldId: d.id, target };
    const key = `${Math.round(dt * from.fps)}|${target?.trackId || target?.newTrack}`;
    if (key !== d.key) {
      d.key = key;
      let next = ops.settle(ops.moveClips(from, d.ids, d.last), from, d.ids);
      next = { ...next, tracks: next.tracks.map((t) => (from.tracks.some((x) => x.id === t.id) ? t : { ...t, id: 'new-track' })) };
      const row = next.ui.magnet && isMain(next, next.tracks.find((t) => t.clips.some((c) => c.id === d.id)));
      mark(hit && !row ? hit.at : null);
      setDraft({ doc: next, ids: d.ids });
    }
    ghosts.current.style.transform = `translate(${e.clientX - d.x + now}px, ${e.clientY - d.y + el.scrollTop - d.top}px)`;
  };

  const showTip = (e, text) => {
    const el = tip.current;
    el.hidden = !text;
    if (!text) return;
    el.textContent = text;
    const r = scroller.current.parentElement.getBoundingClientRect();
    el.style.transform = `translate(${clamp(e.clientX - r.left, 60, r.width - 60)}px, ${Math.max(4, e.clientY - r.top - 44)}px) translateX(-50%)`;
  };

  const trimTo = (d, e) => {
    const { clip } = findClip(d.from, d.id);
    let t = timeAt(e.clientX) + d.grab;
    if (store.get().snapping && !e.altKey) { const hit = snap([t], snapPoints(d.from, [d.id], d.time), SNAP_PX / zoom); if (hit) t = hit.at; mark(hit ? hit.at : null); } else mark(null);
    store.preview((x) => ops.trim(x, d.id, d.edge, t, { length: lengthOfFile(clip), final: false }));
    const next = findClip(store.get().doc, d.id).clip;
    const by = clipLength(next) - clipLength(clip);
    showTip(e, `${seconds(round(clipLength(next), 2))}${Math.abs(by) > 0.01 ? `  (${by > 0 ? '+' : '−'}${Math.abs(by).toFixed(1)})` : ''}`);
    player.seek(d.edge === 'start' ? Math.max(0, next.start) : clipEnd(next) - 1 / d.from.fps);
  };
  const fadeTo = (d, e) => {
    const { clip } = findClip(d.from, d.id);
    const len = clipLength(clip);
    const other = d.edge === 'in' ? clip.fadeOut : clip.fadeIn;
    let v = d.edge === 'in' ? timeAt(e.clientX) - clip.start : clipEnd(clip) - timeAt(e.clientX);
    v = round(clamp(v, 0, len - other), 2);
    if (v * zoom < 6) v = 0;
    store.preview((x) => ops.patchClips(x, [d.id], { [d.edge === 'in' ? 'fadeIn' : 'fadeOut']: v }));
    showTip(e, v ? `Fade ${d.edge} ${v.toFixed(1)} s` : `No fade ${d.edge}`);
  };
  const marqueeTo = (d, e) => {
    const box = scroller.current.querySelector('.ed-tl-inner').getBoundingClientRect();
    const x = e.clientX - box.left; const y = e.clientY - box.top;
    const l = Math.min(x, d.bx); const t = Math.min(y, d.by); const w = Math.abs(x - d.bx); const h = Math.abs(y - d.by);
    const el = marquee.current;
    el.hidden = false; el.style.transform = `translate(${l}px, ${t}px)`; el.style.width = `${w}px`; el.style.height = `${h}px`;
    const inside = [...scroller.current.querySelectorAll('.ed-tl-rows .ed-clip')].filter((c) => {
      const r = c.getBoundingClientRect();
      return r.right - box.left > l && r.left - box.left < l + w && r.bottom - box.top > t && r.top - box.top < t + h;
    }).map((c) => c.dataset.id).filter((id) => !findClip(live.doc, id)?.track.locked);
    store.select([...new Set([...(d.keep || []), ...inside])]);
  };

  const run = (d, e) => ({ move: moveTo, trim: trimTo, fade: fadeTo, box: marqueeTo, scrub: () => player.seek(timeAt(e.clientX)) })[d.mode](d, e);

  // Near the edges the timeline moves on by itself.
  const creep = () => {
    const d = drag.current;
    if (!d?.started) return;
    const el = scroller.current; const r = el.getBoundingClientRect();
    const { clientX: x } = d.event;
    const left = r.left + (phone ? 0 : HEAD);
    const by = x > r.right - 40 ? (x - r.right + 40) * 0.35 : x < left + 40 ? (x - left - 40) * 0.35 : 0;
    if (by && !(d.mode === 'scrub' && phone)) { const old = el.scrollLeft; el.scrollLeft += clamp(by, -24, 24); auto.current = el.scrollLeft; if (el.scrollLeft !== old) run(d, d.event); }
    d.raf = requestAnimationFrame(creep);
  };
  const begin = (d) => { d.started = true; d.raf = requestAnimationFrame(creep); };

  const onPointerDown = (e) => {
    if (e.button > 0 || drag.current || !e.isPrimary) return;
    if (e.target.closest('.ed-tl-head, .ed-cut, .ed-tl-corner')) return;
    const el = scroller.current;
    const isTouch = e.pointerType === 'touch';
    const base = { x: e.clientX, y: e.clientY, scroll: el.scrollLeft, top: el.scrollTop, event: e.nativeEvent, touch: isTouch, pointer: e.pointerId, add: e.shiftKey || e.ctrlKey || e.metaKey };
    const clipEl = e.target.closest('.ed-clip');
    if (clipEl) {
      const { id } = clipEl.dataset;
      const f = findClip(live.doc, id);
      if (!f) return;
      const trim = e.target.closest('.ed-trim'); const fade = e.target.closest('.ed-fade');
      if (trim || fade) {
        e.preventDefault();
        if (player.playing) player.pause();
        const { edge } = (trim || fade).dataset;
        drag.current = { ...base, mode: trim ? 'trim' : 'fade', edge, id, from: live.doc, time: player.time, active: true, grab: trim ? (edge === 'start' ? f.clip.start : clipEnd(f.clip)) - timeAt(e.clientX) : 0 };
        store.begin(trim ? 'Trim' : 'Fade');
        el.setPointerCapture(e.pointerId);
        begin(drag.current);
        el.dataset.trimming = '1';
        return;
      }
      const chosen = selection.includes(id);
      const d = { ...base, mode: 'move', id, chosen, ids: chosen ? selection.filter((x) => !findClip(live.doc, x)?.track.locked) : [id], locked: f.track.locked, fixed: phone && !isTouch };
      drag.current = d;
      if (isTouch) {
        d.timer = setTimeout(() => {
          if (drag.current !== d || d.locked) return;
          if (!d.chosen) store.select([id]);
          navigator.vibrate?.(12);
          el.setPointerCapture(d.pointer);
          beginMove(d); begin(d); moveTo(d, d.event);
        }, 330);
      } else {
        if (d.add) { store.select([id], { toggle: true }); d.done = true; } else if (!chosen) store.select([id]);
        el.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (e.target.closest('.ed-tl-ruler') || (phone && !isTouch)) {
      e.preventDefault();
      if (player.playing) player.pause();
      scrubbing.current = true;
      drag.current = { ...base, mode: 'scrub', active: true };
      el.setPointerCapture(e.pointerId);
      begin(drag.current);
      player.seek(timeAt(e.clientX));
      return;
    }
    const box = el.querySelector('.ed-tl-inner').getBoundingClientRect();
    drag.current = { ...base, mode: 'box', bx: e.clientX - box.left, by: e.clientY - box.top, keep: base.add ? selection : [] };
    if (!isTouch) el.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    d.event = e.nativeEvent;
    if (!d.started) {
      const far = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (d.touch) { if (far > 9) { clearTimeout(d.timer); drag.current = null; } return; }
      if (far < 4 || d.done || d.locked) return;
      if (d.mode === 'move') beginMove(d);
      begin(d);
    }
    run(d, e);
  };

  const finish = (e, cancelled) => {
    const d = drag.current;
    if (!d) return;
    clearTimeout(d.timer); cancelAnimationFrame(d.raf);
    drag.current = null;
    scrubbing.current = false;
    const el = scroller.current;
    delete el.dataset.moving; delete el.dataset.trimming;
    mark(null); showTip(e, null);
    marquee.current.hidden = true;
    ghosts.current.replaceChildren(); ghosts.current.style.transform = '';
    if (d.mode === 'move') {
      if (d.started) {
        setDraft(null);
        if (!cancelled && d.last) store.edit('Move', (x) => ops.moveClips(x, d.ids, d.last), { held: d.ids });
      } else if (!cancelled && !d.done) store.select([d.id]);
    } else if (d.mode === 'trim' || d.mode === 'fade') {
      if (cancelled) store.cancel(); else store.commit({ held: [d.id] });
      if (d.mode === 'trim') {
        // Back to where the playhead was, unless that moment is gone.
        const c = findClip(store.get().doc, d.id)?.clip;
        player.seek(phone && c ? clamp(player.time, c.start, clipEnd(c) - 1 / doc.fps) : Math.min(d.time, player.length));
      }
    } else if (d.mode === 'box' && !d.started && !cancelled) {
      store.select([]);
      if (!phone && !d.add) player.seek(timeAt(e.clientX));
    }
  };
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape' && drag.current?.started) { e.preventDefault(); e.stopPropagation(); finish(e, true); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  // ── Files dropped onto the timeline ──────────────────────────

  const accepts = (e) => e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes(DRAG_MEDIA);
  const onDragOver = (e) => {
    if (!accepts(e)) return;
    e.preventDefault(); e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    let t = timeAt(e.clientX);
    if (store.get().snapping) t = snap([t], snapPoints(live.doc, [], player.time), 12 / zoom)?.at ?? t;
    drop.current = { t, target: targetAt(e.clientY, 'visual') };
    mark(t);
  };
  const onDrop = (e) => {
    if (!accepts(e)) return;
    e.preventDefault(); e.stopPropagation();
    ui.dropping(false);
    mark(null);
    const { t, target } = drop.current || { t: timeAt(e.clientX) };
    const id = e.dataTransfer.getData(DRAG_MEDIA);
    const m = id && store.get().media[id];
    const over = target?.newTrack === 'visual';
    if (m) actions.place(m, { t, trackId: target?.trackId, onTop: over && m.kind !== 'audio' });
    else if (e.dataTransfer.files.length) actions.addFiles(e.dataTransfer.files, { t, trackId: target?.trackId, place: true });
  };

  const onContextMenu = (e) => {
    const id = e.target.closest('.ed-clip')?.dataset.id;
    e.preventDefault();
    if (touch) return;
    if (id && !selection.includes(id)) store.select([id]);
    setMenu({ x: e.clientX, y: e.clientY, clip: !!id, track: e.target.closest('.ed-tl-row')?.dataset.track });
  };
  const command = (id) => { const c = kit.commands.find((x) => x.id === id); return { label: c.label, icon: c.icon, keys: c.keys[0], run: c.run, disabled: c.enabled && !c.enabled(store.get()) }; };

  const first = selection[0] || rows.flatMap((t) => t.clips)[0]?.id;
  const chosen = new Set(selection);

  return (
    <section className="ed-tl" aria-label="Timeline" data-phone={phone || undefined}>
      {!phone && <Toolbar zoomBy={zoomBy} fit={fit} zoom={zoom} />}
      <div className="ed-tl-scroll show-scrollbar" ref={scroller} data-lenis-prevent onScroll={onScroll} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(e) => finish(e)} onPointerCancel={(e) => finish(e, true)}
        onDragOver={onDragOver} onDragLeave={() => mark(null)} onDrop={onDrop} onContextMenu={onContextMenu}
        onKeyDown={(e) => { const id = e.target.dataset?.id; if (id && (e.key === 'Enter' || e.key === ' ') && !selection.includes(id)) { e.preventDefault(); store.select([id]); } }}
      >
        <div className="ed-tl-inner" style={{ width: inner }}>
          <div className="ed-tl-ruler">
            <canvas ref={ruler} aria-hidden="true" />
            {!phone && <div className="ed-tl-corner" style={{ width: HEAD }}><IconBtn label="Add a video track" icon={Plus} size={15} onClick={() => store.edit('Add a track', (d) => ops.addTrack(d, 'visual'))} /><span>Tracks</span></div>}
            {range && <i className="ed-range-band" style={{ transform: `translateX(${origin + range.from * zoom}px)`, width: (range.to - range.from) * zoom }} />}
            {doc.markers.map((m) => (
              <button key={m.t} type="button" className="ed-marker" style={{ transform: `translateX(${origin + m.t * zoom}px)` }} aria-label={`Marker at ${clock(m.t)}`} title="Marker. Click to go there, double-click to remove it." onPointerDown={(e) => e.stopPropagation()} onClick={() => player.seek(m.t)}
                onDoubleClick={() => store.edit('Remove a marker', (d) => ops.toggleMarker(d, m.t))}><Bookmark size={12} fill="currentColor" aria-hidden="true" /></button>
            ))}
          </div>
          <div className="ed-tl-rows" style={{ paddingTop: TOP_BAND }}>
            <span className="ed-tl-newrow" style={{ height: TOP_BAND - 4, left: origin }} aria-hidden="true">New track</span>
            {rows.map((t) => {
              const h = heightOf(doc, t, phone);
              const main = isMain(doc, t);
              return (
                <div key={t.id} className="ed-tl-row" data-track={t.id} data-kind={t.kind} data-main={main || undefined} data-off={t.hidden || t.muted || undefined} data-locked={t.locked || undefined} style={{ height: h }}>
                  {!phone && <TrackHead track={t} main={main} doc={doc} />}
                  <div className="ed-tl-lane" style={{ left: origin }}>
                    {t.clips.map((c, i) => {
                      const b = t.clips[i - 1];
                      const cut = t.kind === 'visual' && b && near(clipEnd(b), c.start, 0.6 / doc.fps) && c.type === 'media' && b.type === 'media' && !draft;
                      const on = c.transition.type !== 'none';
                      // Beside a selected clip the button makes room for the edge that can be pulled; for fingers there is only room for one of them.
                      const edge = b && (chosen.has(c.id) || chosen.has(b.id));
                      const mid = edge && h > 40 ? h - 15 : (h - 4) / 2;
                      return (
                        <span key={c.id}>
                          <TimelineClip clip={c} media={media[c.mediaId]} zoom={zoom} height={h - 4} selected={chosen.has(c.id)} main={main} off={t.kind === 'audio' ? t.muted : t.hidden} painters={painters} version={version} tab={c.id === first} locked={t.locked} touch={touch} />
                          {cut && !(touch && edge) && clipLength(c) * zoom > 26 && clipLength(b) * zoom > 26 && (
                            <button type="button" className="ed-cut" data-on={on || undefined} style={{ transform: `translate(${c.start * zoom}px, ${mid}px) translate(-50%, -50%)` }} aria-label={on ? 'Change the transition at this cut' : 'Add a transition at this cut'} title={on ? 'Transition' : 'Add a transition'}
                              onClick={() => { store.select([c.id]); ui.openTool('transitions'); }}><Blend size={12} aria-hidden="true" /></button>
                          )}
                        </span>
                      );
                    })}
                    {main && !t.clips.length && <span className="ed-tl-hint">Your videos and photos line up here</span>}
                  </div>
                </div>
              );
            })}
          </div>
          <i className="ed-tl-snap" ref={line} hidden />
          {!phone && <i className="ed-tl-head-line" ref={head} aria-hidden="true"><b /></i>}
          <div className="ed-tl-ghosts" ref={ghosts} aria-hidden="true" />
          <i className="ed-tl-box" ref={marquee} hidden />
        </div>
      </div>
      {phone && <i className="ed-tl-centre" aria-hidden="true"><b /></i>}
      <div className="ed-tl-tip" ref={tip} hidden aria-hidden="true" />
      {menu && (
        <MenuList anchor={menu} label="Actions" onClose={() => setMenu(null)} items={menu.clip
          ? [command('split'), command('duplicate'), command('copy'), command('cut'), command('paste'), '-', command('freeze'), command('reverse'), command('detach'), '-', { ...command('delete'), danger: true }, { ...command('ripple'), danger: true }]
          : [command('paste'), command('marker'), { label: 'Close gaps on this track', icon: FoldHorizontal, run: () => actions.closeGaps(menu.track), disabled: !menu.track }, command('fit')]} />
      )}
    </section>
  );
}

// ── Left side of a track ───────────────────────────────────────

function TrackHead({ track, main, doc }) {
  const { actions, store } = useKit();
  const [edit, setEdit] = useState(false);
  const [volume, setVolume] = useState(null);
  const audio = track.kind === 'audio';
  const off = audio ? track.muted : track.hidden;
  const rowsUp = doc.tracks.filter((t) => t.kind === track.kind);
  const i = rowsUp.indexOf(track);
  const up = audio ? -1 : 1;
  return (
    <div className="ed-tl-head">
      {edit ? (
        <input className="ed-track-name" autoFocus defaultValue={track.name} maxLength={40} aria-label="Name of the track" onBlur={(e) => { setEdit(false); const name = e.target.value.trim(); if (name && name !== track.name) actions.patchTrack(track.id, { name }); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') e.currentTarget.value = track.name; e.currentTarget.blur(); } }} />
      ) : <span className="ed-track-name" onDoubleClick={() => setEdit(true)}>{track.name || (audio ? 'Sound' : main ? 'Video' : 'Overlay')}</span>}
      <IconBtn label={audio ? (off ? 'Sound on' : 'Mute this track') : off ? 'Show this track' : 'Hide this track'} icon={audio ? (off ? VolumeX : Volume2) : off ? EyeOff : Eye} size={15} on={off} onClick={() => actions.patchTrack(track.id, audio ? { muted: !off } : { hidden: !off })} />
      <IconBtn label={track.locked ? 'Unlock this track' : 'Lock this track'} icon={track.locked ? Lock : LockOpen} size={15} on={track.locked} onClick={() => actions.patchTrack(track.id, { locked: !track.locked })} />
      <MenuBtn label="More about this track" icon={MoreVertical} size={15} items={[
        { label: 'Rename', icon: null, run: () => setEdit(true) },
        { label: `Volume: ${Math.round(track.volume * 100)}%`, icon: Volume2, run: () => setVolume(track.volume) },
        !audio && { label: track.muted ? 'Sound of this track on' : 'Mute the sound of this track', icon: VolumeX, run: () => actions.patchTrack(track.id, { muted: !track.muted }) },
        { label: 'Close gaps', icon: FoldHorizontal, disabled: !ops.hasGaps(doc, track), run: () => actions.closeGaps(track.id) },
        { label: 'Move up', icon: ArrowUp, disabled: !rowsUp[i + up], run: () => store.edit('Move a track', (d) => ops.moveTrack(d, track.id, up)) },
        { label: 'Move down', icon: ArrowDown, disabled: !rowsUp[i - up], run: () => store.edit('Move a track', (d) => ops.moveTrack(d, track.id, -up)) },
        '-',
        { label: 'Delete this track', icon: Trash2, danger: true, disabled: rowsUp.length < 2, run: () => store.edit('Delete a track', (d) => ops.removeTrack(d, track.id)) },
      ]} />
      {volume !== null && (
        <div className="ed-track-volume" onPointerDown={(e) => e.stopPropagation()}>
          <Slider min={0} max={2} step={0.01} value={volume} onChange={(v) => { setVolume(v); actions.patchTrack(track.id, { volume: v }, `track-${track.id}`); }} tooltip={{ open: false }} ariaLabelForHandle="Volume of the track" />
          <span>{Math.round(volume * 100)}%</span>
          <IconBtn label="Close" icon={X} size={14} tip={false} onClick={() => setVolume(null)} />
        </div>
      )}
    </div>
  );
}

// ── Buttons above the timeline ─────────────────────────────────

const barPick = (s) => ({ some: s.selection.length, snapping: s.snapping, magnet: s.doc.ui.magnet, filled: s.doc.tracks.some((t) => t.clips.length) });
function Toolbar({ zoomBy, fit, zoom }) {
  const { actions, ui } = useKit();
  const { some, snapping, magnet, filled } = useEditor(barPick);
  return (
    <div className="ed-tl-bar" role="toolbar" aria-label="Timeline tools">
      <Button variant="subtle" className="ed-split" disabled={!filled} icon={<SquareSplitHorizontal size={17} strokeWidth={1.75} aria-hidden="true" />} onClick={() => actions.split()} title="Split at the playhead (S)">Split</Button>
      <IconBtn label="Cut away everything before the playhead" keys="Q" icon={ArrowLeftToLine} disabled={!filled} onClick={() => actions.trimTo('start')} />
      <IconBtn label="Cut away everything after the playhead" keys="W" icon={ArrowRightToLine} disabled={!filled} onClick={() => actions.trimTo('end')} />
      <IconBtn label="Delete" keys="Delete" icon={Trash2} disabled={!some} onClick={() => actions.remove(false)} />
      <IconBtn label="Delete and close the gap" keys="Shift+Delete" icon={FoldHorizontal} disabled={!some} onClick={() => actions.remove(true)} />
      <i className="ed-line" />
      <IconBtn label="Copy" keys="Mod+C" icon={Copy} disabled={!some} onClick={() => actions.copy()} />
      <IconBtn label="Paste" keys="Mod+V" icon={ClipboardPaste} onClick={() => actions.paste()} />
      <IconBtn label="Duplicate" keys="Mod+D" icon={CopyPlus} disabled={!some} onClick={() => actions.duplicate()} />
      <IconBtn label="Freeze frame" keys="F" icon={Snowflake} disabled={!filled} onClick={() => actions.freeze()} />
      <IconBtn label="Marker" keys="M" icon={Bookmark} onClick={() => actions.marker()} />
      <span className="ed-top-gap" />
      <Button variant="subtle" className="ed-flag" aria-pressed={magnet} title="Main clips stay together without gaps (Shift+M)" icon={<ChevronsLeftRight size={16} strokeWidth={1.75} aria-hidden="true" />} onClick={() => actions.magnet()}>Keep together</Button>
      <IconBtn label="Snapping" keys="N" icon={Magnet} on={snapping} onClick={() => ui.run('snap')} />
      <i className="ed-line" />
      <IconBtn label="Zoom out" keys="-" icon={ZoomOut} onClick={() => zoomBy(1 / 1.4)} />
      <Slider className="ed-zoom" min={0} max={1} step={0.005} value={Math.log(zoom / 2) / Math.log(300)} onChange={(v) => zoomBy((2 * 300 ** v) / zoom)} tooltip={{ open: false }} ariaLabelForHandle="Zoom of the timeline" />
      <IconBtn label="Zoom in" keys="+" icon={ZoomIn} onClick={() => zoomBy(1.4)} />
      <Button variant="subtle" onClick={fit} title="Show the whole project (Shift+Z)" disabled={!filled}>Fit</Button>
    </div>
  );
}
