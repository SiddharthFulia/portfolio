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

// Awaited between two heavy steps: the browser can paint and answer input.
export const breathe = () => new Promise((done) => { setTimeout(done, 0); });
