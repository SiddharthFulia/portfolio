// ONE document-level pointermove listener drives every spotlight/tilt
// card (replaces per-card mousemove handlers that each forced a
// getBoundingClientRect per event). rAF-throttled; only the card under
// the pointer updates its CSS vars; its rect is measured once on entry
// and re-measured only after scroll/resize invalidation.
//
// Cards opt in with data-pointer-card. Optional:
//   data-tilt="6"     → sets --tx/--ty (same math as the old useTilt)
//   data-lift="-4px"  → sets --lift on entry, 0px on exit
// Consumers read the vars in plain CSS gradients/transforms.
let installed = false;
let raf = 0;
let lastX = 0;
let lastY = 0;
let lastTarget = null;
let lastType = 'mouse';
let current = null; // { el, rect }

const SEL = '[data-pointer-card]';

function resetCard(el) {
  el.style.setProperty('--mx', '-300px');
  el.style.setProperty('--my', '-300px');
  if (el.dataset.tilt != null) {
    el.style.setProperty('--tx', '0deg');
    el.style.setProperty('--ty', '0deg');
  }
  if (el.dataset.lift != null) el.style.setProperty('--lift', '0px');
}

function frame() {
  raf = 0;
  const el = lastTarget instanceof Element ? lastTarget.closest(SEL) : null;
  if (current && current.el !== el) {
    resetCard(current.el);
    current = null;
  }
  if (!el || lastType === 'touch') return;
  if (!current) {
    current = { el, rect: null };
    if (el.dataset.lift != null) el.style.setProperty('--lift', el.dataset.lift);
  }
  if (!current.rect) current.rect = el.getBoundingClientRect();
  const r = current.rect;
  if (!r.width || !r.height) return;
  const x = lastX - r.left;
  const y = lastY - r.top;
  el.style.setProperty('--mx', `${x.toFixed(1)}px`);
  el.style.setProperty('--my', `${y.toFixed(1)}px`);
  const max = parseFloat(el.dataset.tilt || '0');
  if (max) {
    const dx = x / r.width - 0.5;
    const dy = y / r.height - 0.5;
    el.style.setProperty('--tx', `${(-dy * max).toFixed(2)}deg`);
    el.style.setProperty('--ty', `${(dx * (max + 2)).toFixed(2)}deg`);
  }
}

function onPointerMove(e) {
  lastX = e.clientX;
  lastY = e.clientY;
  lastTarget = e.target;
  lastType = e.pointerType || 'mouse';
  if (!raf) raf = requestAnimationFrame(frame);
}

export function installCardPointer() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  try {
    if (window.matchMedia('(hover: none)').matches) return;
  } catch { /* keep going */ }

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget && current) { resetCard(current.el); current = null; }
  }, { passive: true });
  // positions shift under the pointer — invalidate the cached rect only
  window.addEventListener('scroll', () => { if (current) current.rect = null; }, { passive: true, capture: true });
  window.addEventListener('resize', () => { if (current) current.rect = null; }, { passive: true });
}
