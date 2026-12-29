// Hangs the silk behind a hero and keeps it moving: the drop on landing, the
// breeze, the visitor's hand, and the moment the cloth takes the heading over.
import { dropTier } from '../../../lib/perfTier';
import { cssVar, onThemeChange } from '../../redesign/theme';
import { STEP, createCloth } from './cloth';
import { printHeading } from './print';
import { createWeave } from './weave';

const GAP = 38;         // CSS px of page between the resting hem and the end of the hero
const LANDED = 1;       // seconds the silk needs to come down
const SETTLE = 0.9;     // seconds until the words follow every fold
const NOBODY = { press: 0 };

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

// The site's colours as silk: paper in the light theme, night in the dark one,
// with a second thread of amber, rose and fuchsia in both.
function dyes() {
  const channels = (name) => cssVar(name).split(/\s+/).map((v) => v / 255);
  const pen = document.createElement('canvas').getContext('2d');
  const hex = (name) => { pen.fillStyle = cssVar(name); return [1, 3, 5].map((i) => parseInt(pen.fillStyle.slice(i, i + 2), 16) / 255); };
  const paper = channels('--bg-c'), ink = channels('--ink-1-c'), card = channels('--surface-1-c'), raised = channels('--surface-2-c');
  const uAmber = hex('--cat-ai'), uRose = hex('--rose'), uFuchsia = hex('--fuchsia');
  return paper[0] > 0.5
    ? { uAmber, uRose, uFuchsia, uBody: mix(card, paper, 0.35), uDeep: mix(raised, mix(ink, mix(uAmber, uRose, 0.35), 0.42), 0.34), uShine: card, uGlow: [0.13, 0.27, 0.5], dark: 0.2 }
    : { uAmber, uRose, uFuchsia, uBody: mix(raised, ink, 0.07), uDeep: mix(paper, [0, 0, 0], 0.4), uShine: mix(ink, uAmber, 0.12), uGlow: [0.44, 0.26, 0.35], dark: 0.55 };
}

/** Returns the function that takes everything down again, or null without WebGL. */
export async function hangSilk(sheet, hero, { onLost, gone }) {
  const canvas = sheet.appendChild(document.createElement('canvas'));
  const weave = await createWeave(canvas);
  if (!weave || gone()) { weave?.destroy(); canvas.remove(); return null; }

  const h1 = hero.querySelector('h1'), quit = new AbortController(), { signal } = quit;
  let sharpest = window.matchMedia('(hover: none)').matches ? 1.75 : 2, scale = 1;
  let cloth, points, corner, width = 0, height = 0;
  let raf = 0, last = 0, debt = 0, time = 0, slow = 0, seen = false, resized = 0;
  let printed = false, worn = 0;

  const fit = () => {
    scale = Math.min(window.devicePixelRatio || 1, sharpest);
    weave.size(canvas.offsetWidth, canvas.offsetHeight, scale, height);
  };
  const paint = () => { cloth.write(points, debt / STEP); weave.draw(ease(worn)); };
  const hang = () => {
    width = hero.offsetWidth; height = hero.offsetHeight - GAP;
    const box = hero.getBoundingClientRect(), foldWidth = clamp(width / 7, 104, 200), spare = foldWidth * 0.6;
    corner = { left: box.left + window.scrollX, top: box.top + window.scrollY };
    const sheetSize = { left: -spare, width: width + spare * 2, height, foldWidth };
    cloth = createCloth({ ...sheetSize, cell: width < 700 ? 13 : 19 });
    points = weave.hang({ ...sheetSize, cols: cloth.cols, rows: cloth.rows });
    fit();
  };

  // The words go from the page to the silk in one frame, in the same place.
  const print = () => {
    delete h1.dataset.printed; // its colours are read from the page
    weave.print(printHeading(h1, hero.getBoundingClientRect(), scale));
    h1.dataset.printed = '';
    printed = true;
    paint();
  };
  const unprint = () => { printed = false; worn = 0; delete h1.dataset.printed; weave.print(null); };
  const ready = () => time > LANDED && !resized && h1.getAnimations({ subtree: true }).every((a) => a.playState === 'finished');

  // ── The hand ─────────────────────────────────────────────────────────
  const aim = { x: 0, y: 0, on: false, down: false, at: 0 }, finger = { x: 0, y: 0, dx: 0, dy: 0, r: 0, press: 0, grip: 0 };
  const move = (e) => {
    const over = hero.contains(e.target) && !e.target.closest('form');
    if (!over || (e.pointerType === 'touch' && !aim.down)) { aim.on = false; return; }
    Object.assign(aim, { x: e.pageX - corner.left, y: e.pageY - corner.top, on: true, at: time });
    if (finger.press < 0.03) { finger.x = aim.x; finger.y = aim.y; }
  };
  const lift = (e) => { aim.down = false; if (e.pointerType !== 'mouse') aim.on = false; };
  window.addEventListener('pointermove', move, { passive: true, signal });
  window.addEventListener('pointerdown', (e) => { aim.down = true; move(e); }, { passive: true, signal });
  window.addEventListener('pointerup', lift, { signal });
  window.addEventListener('pointercancel', lift, { signal });
  document.documentElement.addEventListener('pointerleave', () => { aim.on = false; }, { signal });

  const reach = () => {
    // A hand that rests leans on the silk less, so the words smooth out again.
    const lean = !aim.on ? 0 : aim.down ? 1 : time - aim.at > 0.7 ? 0.45 : 0.85;
    finger.press += (lean - finger.press) * 0.05;
    if (finger.press < 0.02) return NOBODY;
    const { x, y } = finger;
    finger.x += (aim.x - x) * 0.2; finger.y += (aim.y - y) * 0.2;
    return Object.assign(finger, { dx: finger.x - x, dy: finger.y - y, r: clamp(width / 9, 84, 150), grip: aim.down ? 0.85 : 0.27 });
  };

  // ── The clock ────────────────────────────────────────────────────────
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const real = now - last;
    if (real < 4.5) return; // very fast screens: every second picture is plenty
    last = now;
    slow = real > 24 && real < 250 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 45) { slow = 0; if (scale > 1) { sharpest = 1; fit(); } else dropTier(); }
    debt = Math.min(debt + real / 1000, STEP * 6);
    for (; debt >= STEP; debt -= STEP) { time += STEP; cloth.step(time, reach()); }
    if (printed) worn = Math.min(1, worn + real / 1000 / SETTLE);
    else if (ready()) { print(); return; }
    paint();
  }
  const run = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (!seen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  weave.dye(dyes());
  weave.print(null);
  hang();
  cloth.gather();

  const eyes = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
  eyes.observe(hero);
  document.addEventListener('visibilitychange', run, { signal });
  // The box grows with what is typed: the sheet is let out in the same frame.
  // Another width is another sheet; while it changes, the page shows its own words.
  const sizes = new ResizeObserver(() => {
    if (hero.offsetWidth === width) {
      const tall = hero.offsetHeight - GAP;
      if (resized || tall === height) return;
      height = tall; cloth.lengthen(tall); fit(); paint();
      return;
    }
    if (printed) unprint();
    clearTimeout(resized);
    resized = setTimeout(() => { resized = 0; hang(); }, 180);
  });
  sizes.observe(hero);
  const forget = onThemeChange(() => { weave.dye(dyes()); if (printed) print(); else paint(); });
  document.fonts.addEventListener('loadingdone', () => { if (printed) print(); }, { signal });
  canvas.addEventListener('webglcontextlost', onLost, { signal });

  return () => {
    quit.abort(); eyes.disconnect(); sizes.disconnect(); forget();
    cancelAnimationFrame(raf); clearTimeout(resized);
    delete h1.dataset.printed;
    weave.destroy(); canvas.remove();
  };
}
