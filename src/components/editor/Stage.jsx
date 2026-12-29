// The picture, and working on it directly: pick, move, scale, turn, crop,
// take a colour. Handles are placed from the scene the player just drew.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Film, Pipette, X } from 'lucide-react';
import { Button } from '../ui';
import { Choice } from './ui';
import { useEditor, useKit } from './ctx';
import { Compositor } from '../../lib/editor/compositor';
import { NO_CROP, clamp, clipLength, docLength, findClip, isWords, round } from '../../lib/editor/doc';
import { selected } from '../../lib/editor/store';
import { patchClips } from '../../lib/editor/ops';

const REACH = 7;       // pixels within which things line up
const rad = (deg) => (deg * Math.PI) / 180;
const spin = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

const pick = (s) => ({ width: s.doc.width, height: s.doc.height, stage: s.stage, empty: !docLength(s.doc) });

export default function Stage({ phone }) {
  const { store, player, actions, ui } = useKit();
  const { width, height, stage, empty } = useEditor(pick);
  const room = useRef(null);
  const frameRef = useRef(null);
  const canvas = useRef(null);
  const boxes = useRef(null);
  const guides = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [broken, setBroken] = useState(false);
  const [made, setMade] = useState(0);
  const drag = useRef(null);

  // The drawing surface.
  useEffect(() => {
    // A canvas of its own each time: one whose context was given back can't be used again.
    const el = document.createElement('canvas');
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Preview of the video');
    el.width = canvas.current?.width || 640; el.height = canvas.current?.height || 360;
    let c;
    try { c = new Compositor(el); } catch { setBroken(true); return undefined; }
    frameRef.current.prepend(el);
    canvas.current = el;
    setMade((n) => n + 1);
    player.attach(c);
    return () => { player.detach(c); c.destroy(); el.remove(); };
  }, [player]);

  useLayoutEffect(() => {
    const el = room.current;
    const fit = () => {
      const w = el.clientWidth; const h = el.clientHeight;
      const k = Math.min(w / width, h / height);
      setSize({ w: Math.floor(width * k), h: Math.floor(height * k), below: Math.max(0, (el.clientHeight - Math.floor(height * k)) / 2) });
    };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(el);
    return () => o.disconnect();
  }, [width, height]);

  useLayoutEffect(() => {
    if (!size.w || !canvas.current) return;
    const k = Math.min(1, (size.w * Math.min(2, window.devicePixelRatio || 1)) / width);
    canvas.current.width = Math.max(2, Math.round(width * k));
    canvas.current.height = Math.max(2, Math.round(height * k));
    player.invalidate();
  }, [size, width, height, player, made]);

  // ── What is under the pointer ────────────────────────────────

  const place = useCallback((l) => {
    const k = size.w / (canvas.current?.width || 1);
    return { cx: l.cx * k, cy: l.cy * k, w: l.w * k, h: l.h * k, rotation: l.rotation };
  }, [size.w]);
  const layerOf = useCallback((id) => player.scene?.layers.find((l) => l.kind === 'picture' && l.clip.id === id), [player]);
  const hit = (x, y) => {
    const list = (player.scene?.layers || []).filter((l) => l.kind === 'picture').reverse();
    for (const l of list) {
      if (findClip(store.get().doc, l.clip.id)?.track.locked) continue;
      const b = place(l);
      const [dx, dy] = spin(x - b.cx, y - b.cy, -rad(b.rotation));
      const extra = l.clip.overlay ? 6 : 0;
      if (Math.abs(dx) <= b.w / 2 + extra && Math.abs(dy) <= b.h / 2 + extra) return l;
    }
    return null;
  };
  const point = (e) => { const r = frameRef.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  // ── The frame around what is selected ────────────────────────

  const paint = useCallback(() => {
    const host = boxes.current;
    if (!host) return;
    const s = store.get();
    const show = s.stage === 'move' && !player.playing;
    const ids = show ? s.selection : [];
    const live = ids.map((id) => layerOf(id)).filter(Boolean);
    while (host.children.length < live.length) {
      const el = document.createElement('div');
      el.className = 'ed-box';
      el.innerHTML = '<i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i><i data-h="turn"></i>';
      host.appendChild(el);
    }
    [...host.children].forEach((el, i) => {
      const l = live[i];
      el.hidden = !l;
      if (!l) return;
      const b = place(l);
      el.dataset.id = l.clip.id;
      el.dataset.one = live.length === 1 ? '1' : '';
      el.style.width = `${b.w}px`; el.style.height = `${b.h}px`;
      el.style.transform = `translate(${b.cx - b.w / 2}px, ${b.cy - b.h / 2}px) rotate(${b.rotation}deg)`;
      el.dataset.low = b.cy + b.h / 2 > size.h - 40 ? '1' : '';
      el.dataset.small = Math.min(b.w, b.h) < 44 ? '1' : '';
    });
  }, [store, player, layerOf, place, size.h]);
  useEffect(() => {
    paint();
    const offs = [player.on('frame', paint), player.on('state', paint), store.subscribe(() => requestAnimationFrame(paint))];
    return () => offs.forEach((f) => f());
  }, [paint, player, store]);

  const showGuides = (list) => {
    guides.current.replaceChildren(...list.map(([axis, at]) => { const el = document.createElement('i'); el.dataset.axis = axis; el.style[axis === 'x' ? 'left' : 'top'] = `${at}px`; return el; }));
  };

  // ── Moving, scaling, turning ─────────────────────────────────

  const start = (e, mode, layer) => {
    const [x, y] = point(e);
    const b = place(layer);
    const s = store.get();
    const ids = s.selection.includes(layer.clip.id) ? s.selection : [layer.clip.id];
    drag.current = { mode, id: layer.clip.id, ids, x, y, b, moved: false, touch: e.pointerType !== 'mouse' };
    frameRef.current.setPointerCapture(e.pointerId);
  };

  const onPointerDown = (e) => {
    if (e.button || !e.isPrimary || drag.current) return;
    if (stage === 'pick') { takeColour(e); return; }
    if (stage !== 'move') return;
    if (player.playing) { player.pause(); }
    const handle = e.target.closest?.('[data-h]');
    if (handle) { const l = layerOf(handle.parentElement.dataset.id); if (l) { e.preventDefault(); start(e, handle.dataset.h === 'turn' ? 'turn' : 'scale', l); } return; }
    const [x, y] = point(e);
    const one = store.get().selection.length === 1 ? layerOf(store.get().selection[0]) : null;
    let l = hit(x, y);
    // A text that is already selected can be moved from under others too.
    if (one && !e.shiftKey) { const b = place(one); const [dx, dy] = spin(x - b.cx, y - b.cy, -rad(b.rotation)); if (Math.abs(dx) <= b.w / 2 && Math.abs(dy) <= b.h / 2 && one.clip.overlay) l = one; }
    if (!l) { if (!e.shiftKey) store.select([]); return; }
    if (e.shiftKey) { store.select([l.clip.id], { toggle: true }); return; }
    if (!store.get().selection.includes(l.clip.id)) store.select([l.clip.id]);
    start(e, 'move', l);
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const [x, y] = point(e);
    const dx = x - d.x; const dy = y - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < (d.touch ? 8 : 3)) return;
      d.moved = true;
      store.begin(d.mode === 'move' ? 'Move' : d.mode === 'turn' ? 'Turn' : 'Scale');
      frameRef.current.dataset.busy = d.mode;
    }
    const free = e.altKey;
    const lines = [];
    if (d.mode === 'move') {
      let mx = dx; let my = dy;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) my = 0; else mx = 0; }
      if (!free) {
        const a = rad(d.b.rotation);
        const hw = (Math.abs(d.b.w * Math.cos(a)) + Math.abs(d.b.h * Math.sin(a))) / 2; const hh = (Math.abs(d.b.w * Math.sin(a)) + Math.abs(d.b.h * Math.cos(a))) / 2;
        const line = (centre, half, max, axis) => {
          let best = null;
          for (const [edge, at] of [[centre, max / 2], [centre - half, 0], [centre + half, max], [centre - half, max * 0.05], [centre + half, max * 0.95]]) {
            const by = at - edge;
            if (Math.abs(by) < REACH && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, at };
          }
          if (best) lines.push([axis, best.at]);
          return best?.by || 0;
        };
        if (mx || !e.shiftKey) mx += line(d.b.cx + mx, hw, size.w, 'x');
        if (my || !e.shiftKey) my += line(d.b.cy + my, hh, size.h, 'y');
      }
      store.preview((doc) => patchClips(doc, d.ids, (c, t) => (t.kind !== 'visual' || t.locked ? {} : actions.valuePatch(c, {
        x: round(clamp(actions.valueOf(c, 'x') + mx / size.w, -10, 10), 5), y: round(clamp(actions.valueOf(c, 'y') + my / size.h, -10, 10), 5),
      }))));
    } else if (d.mode === 'scale') {
      const from = Math.hypot(d.x - d.b.cx, d.y - d.b.cy); const to = Math.hypot(x - d.b.cx, y - d.b.cy);
      let k = to / Math.max(1, from);
      const c0 = findClip(store.dragSource(), d.id).clip;
      if (!free && !d.b.rotation) {
        // Line up with the edges of the frame, and with the natural size.
        const s0 = actions.valueOf(c0, 'scale');
        for (const full of [size.w / d.b.w, size.h / d.b.h, 1 / s0]) if (Math.abs(k - full) * Math.max(d.b.w, d.b.h) < REACH * 2) { k = full; if (full !== 1 / s0) lines.push([full === size.w / d.b.w ? 'x' : 'y', 0], [full === size.w / d.b.w ? 'x' : 'y', full === size.w / d.b.w ? size.w : size.h]); break; }
      }
      store.preview((doc) => patchClips(doc, d.ids, (c, t) => (t.kind !== 'visual' || t.locked ? {} : actions.valuePatch(c, { scale: round(clamp(actions.valueOf(c, 'scale') * k, 0.02, 10), 5) }))));
    } else {
      const a = Math.atan2(y - d.b.cy, x - d.b.cx) - Math.atan2(d.y - d.b.cy, d.x - d.b.cx);
      store.preview((doc) => patchClips(doc, [d.id], (c) => {
        let r = actions.valueOf(c, 'rotation') + (a * 180) / Math.PI;
        r = ((((r + 180) % 360) + 360) % 360) - 180;
        const near = Math.round(r / 45) * 45;
        if (e.shiftKey) r = Math.round(r / 15) * 15; else if (!free && Math.abs(r - near) < 3) r = near;
        return actions.valuePatch(c, { rotation: round(r, 2) });
      }));
    }
    showGuides(lines);
  };

  const stop = (e, cancel) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    delete frameRef.current.dataset.busy;
    showGuides([]);
    if (d.moved) { if (cancel) store.cancel(); else store.commit({ held: d.ids }); }
  };
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape' && drag.current) { e.preventDefault(); e.stopPropagation(); stop(null, true); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  const onDoubleClick = (e) => {
    const l = hit(...point(e));
    if (l && isWords(l.clip)) { store.select([l.clip.id]); ui.openTab('text', 'words'); }
  };

  // ── Taking a colour for the green screen ─────────────────────

  const takeColour = (e) => {
    const c = player.compositor;
    const [x, y] = point(e);
    const img = c.read();
    const px = Math.floor((x / size.w) * img.width); const py = Math.floor((y / size.h) * img.height);
    const sum = [0, 0, 0]; let n = 0;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) {
      const at = ((clamp(py + j, 0, img.height - 1)) * img.width + clamp(px + i, 0, img.width - 1)) * 4;
      for (let k = 0; k < 3; k += 1) sum[k] += img.data[at + k];
      n += 1;
    }
    const hex = `#${sum.map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('')}`;
    actions.patch('Colour to remove', (clip) => ({ chroma: { ...clip.chroma, on: true, color: hex } }));
    store.set({ stage: 'move' });
  };
  useEffect(() => {
    if (stage !== 'pick') return undefined;
    const ids = store.get().selection;
    player.look((doc) => patchClips(doc, ids, (c) => ({ chroma: { ...c.chroma, on: false } })));
    return () => player.look(null);
  }, [stage, player, store]);

  return (
    <div className="ed-stage" ref={room} data-stage={stage} data-phone={phone || undefined} onPointerDown={(e) => { if (e.target === e.currentTarget && stage === 'move') store.select([]); }}>
      <div
        className="ed-frame" ref={frameRef} style={{ width: size.w, height: size.h }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(e) => stop(e)} onPointerCancel={(e) => stop(e, true)} onDoubleClick={onDoubleClick}
      >
        <div className="ed-guides" ref={guides} aria-hidden="true" />
        <div className="ed-boxes" ref={boxes} aria-hidden="true" />
        {empty && (
          <div className="ed-stage-empty">
            <Film size={26} strokeWidth={1.5} aria-hidden="true" />
            <p>Drop videos, photos or music here</p>
            <Button variant="primary" onClick={ui.pickFiles}>Choose files</Button>
          </div>
        )}
        {broken && <div className="ed-stage-empty"><p>This browser can&apos;t draw the preview. Switch on hardware acceleration, or use another browser.</p></div>}
        {stage === 'crop' && size.w > 0 && <Cropper size={size} />}
      </div>
      {stage === 'pick' && (
        <div className="ed-stage-note" role="status"><Pipette size={16} aria-hidden="true" /><span>Tap the colour that should disappear</span><Button size="small" onClick={() => store.set({ stage: 'move' })}>Cancel</Button></div>
      )}
    </div>
  );
}

// ── Crop ───────────────────────────────────────────────────────

const RATIOS = [{ value: 'free', label: 'Free' }, { value: '1.7778', label: '16:9' }, { value: '0.5625', label: '9:16' }, { value: '1', label: '1:1' }, { value: '0.8', label: '4:5' }, { value: '1.3333', label: '4:3' }];

/** Shows the whole picture of the clip with a frame to drag. */
function Cropper({ size }) {
  const { store, player } = useKit();
  const [target] = useState(() => selected(store.get()).find(({ clip, track }) => track.kind === 'visual' && clip.type === 'media')?.clip || null);
  const media = target && store.get().media[target.mediaId];
  const [crop, setCrop] = useState(target?.crop || NO_CROP);
  const [ratio, setRatio] = useState('free');
  const drag = useRef(null);
  const el = useRef(null);
  const mw = media?.width || 16; const mh = media?.height || 9;
  // The whole source, fitted into the frame.
  // The buttons stand below it: where the stage has no room there, the picture makes some.
  const BAR = 62;
  const room = Math.max(0, BAR - size.below);
  const full = Math.min(size.w / mw, size.h / mh);
  const k = Math.min(size.w / mw, (size.h - room) / mh) * 0.94;
  const view = { w: mw * k, h: mh * k }; view.x = (size.w - view.w) / 2; view.y = (size.h - room - view.h) / 2;
  const shown = k / full; const up = -room / 2 / size.h;

  useEffect(() => {
    if (!target) { store.set({ stage: 'move' }); return undefined; }
    player.look((doc) => ({
      ...doc, background: { type: 'color', color: '#000000' },
      tracks: doc.tracks.map((t) => (t.clips.some((c) => c.id === target.id)
        ? { ...t, hidden: false, clips: t.clips.map((c) => (c.id === target.id ? { ...c, crop: NO_CROP, fit: 'contain', x: 0, y: up, scale: shown, rotation: 0, opacity: 1, flipH: false, flipV: false, blend: 'normal', mask: { type: 'none', radius: 0, feather: 0 }, chroma: { ...c.chroma, on: false }, transition: { type: 'none', duration: 0 }, fadeIn: 0, fadeOut: 0, keys: {} } : c)) }
        : t.kind === 'visual' ? { ...t, hidden: true } : t)),
    }));
    if (player.time < target.start || player.time >= target.start + clipLength(target)) player.seek(target.start);
    return () => player.look(null);
  }, [player, store, target, shown, up]);

  const done = (save) => {
    if (save) store.edit('Crop', (d) => patchClips(d, [target.id], { crop: { l: round(crop.l), t: round(crop.t), r: round(crop.r), b: round(crop.b) } }));
    store.set({ stage: 'move' });
  };
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); }
      if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); e.stopPropagation(); done(true); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  const LEAST = 0.05;
  /** The largest frame of this shape around the middle of the current one. */
  const shaped = (c, r) => {
    const want = (Number(r) * mh) / mw;                    // width per height, in fractions of the source
    const cx = (c.l + 1 - c.r) / 2; const cy = (c.t + 1 - c.b) / 2;
    let w = 1 - c.l - c.r; let h = 1 - c.t - c.b;
    if (w / h > want) w = h * want; else h = w / want;
    const l = clamp(cx - w / 2, 0, 1 - w); const t = clamp(cy - h / 2, 0, 1 - h);
    return { l, t, r: 1 - l - w, b: 1 - t - h };
  };
  const move = (from, h, dx, dy) => {
    let { l, t, r, b } = from;
    if (h === 'all') { const mx = clamp(dx, -l, r); const my = clamp(dy, -t, b); return { l: l + mx, r: r - mx, t: t + my, b: b - my }; }
    if (h.includes('w')) l = clamp(l + dx, 0, 1 - r - LEAST);
    if (h.includes('e')) r = clamp(r - dx, 0, 1 - l - LEAST);
    if (h.includes('n')) t = clamp(t + dy, 0, 1 - b - LEAST);
    if (h.includes('s')) b = clamp(b - dy, 0, 1 - t - LEAST);
    if (ratio !== 'free') {
      const want = (Number(ratio) * mh) / mw;
      let w = 1 - l - r; let hh = 1 - t - b;
      if (/^[ns]$/.test(h)) w = Math.min(1, hh * want); else hh = Math.min(1, w / want);
      if (hh === 1) w = Math.min(w, want); if (w === 1) hh = Math.min(hh, 1 / want);
      if (h.includes('w')) { const right = 1 - r; w = Math.min(w, right); l = right - w; } else { w = Math.min(w, 1 - l); r = 1 - l - w; }
      hh = w / want;
      if (h.includes('n')) { const low = 1 - b; hh = Math.min(hh, low); t = low - hh; } else { hh = Math.min(hh, 1 - t); b = 1 - t - hh; }
      w = hh * want;
      if (h.includes('w')) l = 1 - r - w; else r = 1 - l - w;
    }
    return { l: clamp(l, 0, 0.95), t: clamp(t, 0, 0.95), r: clamp(r, 0, 0.95), b: clamp(b, 0, 0.95) };
  };
  if (!target) return null;
  return (
    <>
      <div
        ref={el} className="ed-crop" role="group" aria-label="Crop"
        style={{ left: view.x + crop.l * view.w, top: view.y + crop.t * view.h, width: (1 - crop.l - crop.r) * view.w, height: (1 - crop.t - crop.b) * view.h }}
        onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); drag.current = { h: e.target.dataset.h || 'all', x: e.clientX, y: e.clientY, from: crop }; el.current.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (d) setCrop(move(d.from, d.h, (e.clientX - d.x) / view.w, (e.clientY - d.y) / view.h)); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      >
        <span className="ed-crop-thirds" aria-hidden="true" />
        {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((h) => {
          const names = { n: 'top', s: 'bottom', w: 'left', e: 'right' };
          return (
            <button
              key={h} type="button" data-h={h} aria-label={`Crop ${[...h].map((x) => names[x]).join(' ')}, arrow keys move it`}
              onKeyDown={(e) => {
                const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                if (!by) return;
                e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation();
                const step = e.shiftKey ? 0.05 : 0.01;
                setCrop((c) => move(c, h, by[0] * step, by[1] * step));
              }}
            />
          );
        })}
      </div>
      <div className="ed-crop-bar" style={{ bottom: 8 - Math.min(size.below, BAR - 8) }} onPointerDown={(e) => e.stopPropagation()}>
        <Choice label="Shape" hideLabel value={ratio} options={RATIOS} onChange={(r) => { setRatio(r); if (r !== 'free') setCrop((c) => shaped(c, r)); }} />
        <Button size="small" variant="subtle" onClick={() => { setCrop(NO_CROP); setRatio('free'); }}>Reset</Button>
        <Button size="small" icon={<X size={15} aria-hidden="true" />} onClick={() => done(false)}>Cancel</Button>
        <Button size="small" variant="primary" icon={<Check size={15} aria-hidden="true" />} onClick={() => done(true)}>Apply</Button>
      </div>
    </>
  );
}
