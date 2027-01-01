// Start-up helpers for the effects on the first screen.

// Runs `fn` right after the page's first frames are on screen, so an effect
// never holds back the text it belongs to. Three frames, because the browser
// only hands out the third once the graphics card is done with the first; a
// WebGL call before that would block the page. Returns a cancel function.
export function afterPaint(fn) {
  let raf = 0, timer = 0;
  const wait = (frames) => {
    raf = requestAnimationFrame(() => { if (frames > 1) wait(frames - 1); else timer = setTimeout(fn, 0); });
  };
  wait(3);
  return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
}

const LATE = 50;       // ms from one frame to the next
const STEADY = 200;    // ms the frames have to come in time
const NEW = 4000;      // ms: how long a page counts as just opened
const PATIENCE = 2500; // ms: some machines never get there

// For what needs the graphics card. While a page opens, the card still works on
// its first pictures; a WebGL call then waits for all of them and holds up the
// page, often for half a second. The frames tell: they come late, or not at
// all, until it is through. So `fn` runs once they have come in time for a
// while. Returns a cancel function.
export function whenSmooth(fn) {
  const start = performance.now(), need = start < NEW ? STEADY : 0;
  let raf = 0, timer = 0, last = start, since = start, inTime = 0;
  const frame = () => {
    const now = performance.now();
    if (now - last > LATE) { since = now; inTime = 0; } else inTime++;
    last = now;
    if ((inTime >= 3 && now - since >= need) || now - start > PATIENCE) timer = setTimeout(fn, 0);
    else raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
}

// Awaited between two heavy steps: the browser can paint and answer input.
export const breathe = () => new Promise((done) => { setTimeout(done, 0); });
