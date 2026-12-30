// Device performance tiers, set once on <html data-tier="low|mid|high">.
// CSS and the ambient canvas read the attribute; dropTier() is called by
// the frame monitor (ambientCanvas) when scrolling stays above 22 ms a frame
// for 2 s, and by effects that watch their own pictures.
//
// iPhones and iPads tell nobody how strong they are: Safari says "4 cores" for
// all of them. They start in the middle and watch their own frames for the
// first seconds. Late frames take them down to "low", and the browser remembers
// that for a month, so the next visits start there. (A month, because one bad
// moment, a hot phone or a full memory, says little about a good one.) Thirty even frames a second are the low
// power mode, not a weak phone: that counts for this visit only.
// Checked by scripts/test-perf-tier.mjs.
let installed = false;

const SLOW = 'perf.slow';
const MONTH = 30 * 864e5;
const SETTLE = 700;     // after loading, whose own hitches say nothing about the effects
const WATCH = 2500;     // ms of frames that are looked at
const ENOUGH = 40;      // fewer frames than this in that time are late by themselves

/** The level from what a browser says about itself. */
export function tierOf({ calm, memory = 8, cores = 8, apple, slow }) {
  if (calm || slow || memory <= 4) return 'low';
  if (apple) return cores <= 6 ? 'mid' : 'high';
  if (cores <= 4) return 'low';
  return memory <= 6 || cores <= 6 ? 'mid' : 'high';
}

/** What the gaps between frames say: 'fine', 'late', or 'saving' for the even 30 a second of the low power mode. */
export function judge(gaps) {
  if (gaps.length < ENOUGH) return 'late';
  const by = [...gaps].sort((a, b) => a - b), at = (p) => by[Math.min(by.length - 1, Math.floor(by.length * p))];
  if (at(0.5) > 30 && at(0.5) < 37 && at(0.9) - at(0.1) < 6) return 'saving';
  return at(0.5) > 22 || at(0.8) > 34 ? 'late' : 'fine';
}

const read = (store) => { try { return Date.now() - window[store].getItem(SLOW) < MONTH; } catch { return false; } };
const keep = (store) => { try { window[store].setItem(SLOW, Date.now()); } catch { /* storage is off: only this page knows */ } };

/** iPhone, iPod, and iPad, which calls itself a Mac with a touch screen. */
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);

function watch() {
  const gaps = [];
  let last = 0, end = 0;
  const frame = (now) => {
    if (document.hidden) { setTimeout(start, SETTLE); return; } // a tab in the back gets no frames
    if (last) gaps.push(now - last); else end = now + WATCH;
    last = now;
    if (now < end) { requestAnimationFrame(frame); return; }
    const answer = judge(gaps);
    if (answer === 'fine') return;
    keep(answer === 'late' ? 'localStorage' : 'sessionStorage');
    document.documentElement.dataset.tier = 'low';
  };
  requestAnimationFrame(frame);
}
function start() {
  if (document.hidden) document.addEventListener('visibilitychange', () => setTimeout(start, SETTLE), { once: true });
  else watch();
}

export function installPerfTier() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const mm = (q) => { try { return window.matchMedia(q).matches; } catch { return false; } };
  const calm = mm('(prefers-reduced-motion: reduce)') || (navigator.connection && navigator.connection.saveData) || mm('(prefers-reduced-data: reduce)');
  const apple = isApple();
  const tier = tierOf({
    calm, apple, memory: navigator.deviceMemory || 8, cores: navigator.hardwareConcurrency || 8,
    slow: apple && (read('localStorage') || read('sessionStorage')),
  });
  document.documentElement.dataset.tier = tier;
  if (!apple || tier === 'low') return;
  const soon = () => setTimeout(start, SETTLE);
  if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon, { once: true });
}

export const getTier = () => (typeof document === 'undefined' ? 'high' : document.documentElement.dataset.tier || 'high');

export function dropTier() {
  const t = getTier();
  if (t === 'low') return;
  document.documentElement.dataset.tier = t === 'high' ? 'mid' : 'low';
}
