// LiquidReveal: the hero's surface behaves like liquid. The pointer opens it
// and the working drawing underneath (blueprint.js) shows through, then the
// surface closes again. Wrap a block in it; the block itself stays plain HTML,
// the canvas above it never takes a click.
//
// It opens by itself on landing (autoplay.js), then follows the pointer, or a
// sideways drag on touch. BlueprintButton shows the whole drawing, and is all
// there is for reduced motion, slow devices and no WebGL.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Button from '../../ui/Button';
import { autoplay } from './autoplay';
import { INK_SOLID as INK, PAPER, drawBlueprint, pictures, settled, signature } from './blueprint';
import { trace } from './drawings';

const MAX_SCALE = 2;
const isCalm = () => {
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch { /* old browser */ }
  return document.documentElement.dataset.tier === 'low';
};

// Fetched together with the page, so the liquid is ready about when the page is.
const engine = isCalm() ? null : import('./engine');
engine?.catch(() => {}); // handled where it is used

// Reduced motion can be switched, and the device tier can drop, while the page is open.
function useCalm() {
  const [calm, setCalm] = useState(isCalm);
  useEffect(() => {
    const check = () => setCalm(isCalm());
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', check);
    const seen = new MutationObserver(check);
    seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    check();
    return () => { mq.removeEventListener('change', check); seen.disconnect(); };
  }, []);
  return calm;
}

const scaleFor = (root) => Math.min(window.devicePixelRatio || 1, MAX_SCALE, 4096 / Math.max(root.offsetWidth, root.offsetHeight));
const layer = (host) => {
  const el = document.createElement('canvas');
  el.className = 'block h-full w-full';
  host.append(el);
  return el;
};

async function startLiquid(root, host, createLiquid, { onFail, floodAt, gone }) {
  const canvas = layer(host);
  let drawn = '', drawnPictures = '', seen = false, dead = false, auto = null;

  const refresh = () => {
    if (dead || !settled(root)) return false;
    if (auto?.playing && pictures(root) === drawnPictures) return true;
    const now = signature(root);
    if (now !== drawn) {
      drawn = now; drawnPictures = pictures(root);
      const sheet = drawBlueprint(root, scaleFor(root));
      liquid.setDrawing(sheet);
      sheet.width = 0; // the GPU has it now
    }
    return true;
  };
  const liquid = await createLiquid(canvas, { onLost: onFail, beforeWake: refresh });
  if (gone()) { liquid?.destroy(); canvas.remove(); return null; } // left while it was loading
  if (!liquid) { canvas.remove(); onFail(); return null; }

  const fit = () => {
    if (!root.offsetWidth) return;
    if (!liquid.resize(root.offsetWidth, root.offsetHeight, scaleFor(root))) onFail();
  };
  fit();
  const sizes = new ResizeObserver(fit);
  sizes.observe(root);

  const toLocal = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  const onMove = (e) => {
    if (!seen || (e.pointerType === 'mouse' && !e.movementX && !e.movementY)) return;
    // The hand on its way off the navigation bar does not end the show.
    if (auto.playing && !root.contains(e.target)) return;
    const [x, y, r] = toLocal(e);
    if (x < 0 || y < 0 || x > r.width || y > r.height) { if (!auto.playing) liquid.leave(); return; }
    if (auto.takeOver(x, y, e.pointerType === 'touch')) liquid.move(x, y);
  };
  const onUp = (e) => { auto.release(); if (e.pointerType !== 'mouse' && !auto.playing) liquid.leave(); };
  const onOut = () => { if (!auto.playing) liquid.leave(); };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  document.documentElement.addEventListener('pointerleave', onOut);

  // On touch there is no pointer to follow, so the sweep plays again on every return.
  auto = autoplay(root, liquid, { ready: refresh, shown: () => floodAt.current, again: matchMedia('(hover: none)').matches });

  const io = new IntersectionObserver((entries) => {
    seen = entries.at(-1).isIntersecting;
    liquid.pause(!seen || document.hidden);
    if (!seen) liquid.leave();
    auto.see(seen && !document.hidden);
  });
  io.observe(root);
  const onHide = () => { liquid.pause(document.hidden || !seen); auto.see(seen && !document.hidden); };
  document.addEventListener('visibilitychange', onHide);
  // Redraw when the page has changed under an open drawing; not while the liquid
  // plays by itself, where the pause would show.
  const recheck = setInterval(() => { if ((liquid.awake && !auto.showing) || floodAt.current) refresh(); }, 500);
  const mark = root.querySelector('[data-lr-mark] img');
  mark?.decode().then(() => !dead && mark.offsetWidth && trace(mark)).catch(() => {}); // ahead of the first drawing

  return {
    show(on, from) {
      if (on) auto.quit(); else auto.resume();
      if (on && !refresh()) return setTimeout(() => !dead && this.show(on, from), 200);
      const b = from.getBoundingClientRect(), o = root.getBoundingClientRect();
      liquid.setFlood(on, b.left + b.width / 2 - o.left, b.top + b.height / 2 - o.top);
    },
    stop() {
      dead = true;
      auto.quit(); clearInterval(recheck);
      io.disconnect(); sizes.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onOut);
      document.removeEventListener('visibilitychange', onHide);
      liquid.destroy(); canvas.remove();
    },
  };
}

// The calm version: the same drawing as a still picture, faded in on request.
function startStill(root, host) {
  let canvas = null, drawn = '', on = false;
  const draw = () => {
    if (!on || signature(root) === drawn) return;
    drawn = signature(root);
    const next = drawBlueprint(root, scaleFor(root));
    next.className = 'block h-full w-full';
    canvas?.remove(); canvas = next; host.append(next);
  };
  const sizes = new ResizeObserver(draw);
  sizes.observe(root);
  host.style.transition = 'opacity 260ms var(--ease-out)';
  host.style.opacity = 0;
  return {
    show(v) { on = v; draw(); host.style.opacity = v ? 1 : 0; },
    stop() { sizes.disconnect(); canvas?.remove(); host.style.opacity = host.style.transition = ''; },
  };
}

const Drawing = createContext(null);

// Goes anywhere inside a LiquidReveal, above the liquid (z-20) and never drawn.
export function BlueprintButton({ className = '' }) {
  const { shown, toggle } = useContext(Drawing);
  return (
    <div data-lr-skip className={`rounded-full bg-surface-1 ${className}`}>
      <Button onClick={(e) => toggle(e.currentTarget)} className="!min-h-[44px] !rounded-full !px-5" style={{ fontFamily: 'inherit' }} aria-pressed={shown}>
        Blueprint
      </Button>
    </div>
  );
}

export default function LiquidReveal({ children, className = '' }) {
  const rootRef = useRef(null), hostRef = useRef(null), runRef = useRef(null), shownRef = useRef(null);
  const [shown, setShown] = useState(false);
  const [ring, setRing] = useState(null);
  const [noGl, setNoGl] = useState(false);
  const calm = useCalm() || noGl;

  useEffect(() => {
    const root = rootRef.current, host = hostRef.current;
    let gone = false, raf = 0;
    const begin = (run) => { runRef.current = run; if (shownRef.current) run?.show(true, shownRef.current); };
    if (calm) begin(startStill(root, host));
    else {
      // Started right after the first paint; the page never waits for it.
      const load = async () => {
        try {
          const { createLiquid } = await (engine || import('./engine'));
          const run = gone ? null : await startLiquid(root, host, createLiquid, { onFail: () => setNoGl(true), floodAt: shownRef, gone: () => gone });
          if (gone) run?.stop(); else begin(run);
        } catch { if (!gone) setNoGl(true); }
      };
      raf = requestAnimationFrame(() => { raf = requestAnimationFrame(load); });
    }
    return () => { gone = true; cancelAnimationFrame(raf); runRef.current?.stop(); runRef.current = null; };
  }, [calm]);

  // shownRef holds the button the drawing spreads from while it is shown.
  const toggle = (button) => {
    const next = !shown;
    shownRef.current = next ? button : null; setShown(next); setRing(null);
    runRef.current?.show(next, button);
  };

  // The drawing covers the browser's own focus ring while it is fully shown,
  // so it gets one of its own.
  const onFocus = (e) => {
    if (!shown || e.target.closest('[data-lr-skip]') || !e.target.matches(':focus-visible')) return;
    const r = e.target.getBoundingClientRect(), o = rootRef.current.getBoundingClientRect();
    setRing({ left: r.left - o.left - 4, top: r.top - o.top - 4, width: r.width + 8, height: r.height + 8 });
  };

  return (
    <div
      ref={rootRef}
      data-lr-still={noGl ? '' : undefined}
      className={`relative ${className}`}
      style={{ touchAction: 'pan-y pinch-zoom' }}
      onFocus={onFocus}
      onBlur={() => setRing(null)}
    >
      <Drawing.Provider value={{ shown, toggle }}>{children}</Drawing.Provider>
      <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0 z-10" />
      {ring && (
        <span aria-hidden className="pointer-events-none absolute z-20 rounded-lg border-2" style={{ ...ring, borderColor: INK, boxShadow: `0 0 0 2px ${PAPER}` }} />
      )}
    </div>
  );
}
