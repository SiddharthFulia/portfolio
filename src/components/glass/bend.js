// How glass bends what lies under it, as a picture for feDisplacementMap: red is
// the sideways shift, green the up and down shift, mid grey none. Flat in the
// middle, so words stay sharp, and steeper towards the rim.
import { LENS_LONG } from "./lens";

/** `at(x, y)` gives the shift of one pixel, from -1 to 1 each way. */
function drawMap(width, height, at) {
  const c = document.createElement("canvas");
  c.width = width; c.height = height;
  // Read back right away, so it is drawn without the graphics card: fetching it
  // from there held up the page for half a second while the card was starting.
  const g = c.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(width, height);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    const [sx, sy] = at(x + 0.5, y + 0.5);
    img.data[i] = 127.5 + sx * 127.5;
    img.data[i + 1] = 127.5 + sy * 127.5;
    img.data[i + 2] = 127.5;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

/** Depth below the rim of a capsule, and the way out to that rim. */
function inCapsule(x, y, width, height) {
  const r = height / 2, dy = y - r;
  const dx = x - Math.min(width - r, Math.max(r, x));
  const far = Math.hypot(dx, dy) || 1;
  return { deep: r - far, nx: dx / far, ny: dy / far };
}
const pull = (deep, rim) => Math.min(1, Math.max(0, 1 - deep / rim)) ** 2;

/* ── The lens that glides along the links ── */
export const LENS_TALL = 46;
// px of shift at the very rim, and px over which it builds up. Twice the first
// has to stay below the second: letters then stretch towards the rim. Steeper,
// and they fold over into coloured scraps.
export const BEND = 9;
const RIM = 19;
// Up and down it stays weaker and clear of the letters.
const RIM_Y = 12;
const WEAK_Y = 0.4;

export const drawLens = () => drawMap(LENS_LONG, LENS_TALL, (x, y) => {
  const { deep, nx, ny } = inCapsule(x, y, LENS_LONG, LENS_TALL);
  return [-nx * pull(deep, RIM), -ny * pull(deep, RIM_Y) * WEAK_Y];
});

/* ── The slab: the header itself ──
   Bent the other way. Its rim shows what lies beyond it, pressed together, so a
   line of text curls into the glass before it gets there and nothing ever folds
   over. For that the filtered area reaches past the bar by SLAB_BLEED. */
export const SLAB_BEND = 27;
export const SLAB_BLEED = 32; // the same number as --bleed in glass.css
const SLAB_RIM = 22;

export const drawSlab = (width, height) => drawMap(width + 2 * SLAB_BLEED, height + 2 * SLAB_BLEED, (x, y) => {
  const { deep, nx, ny } = inCapsule(x - SLAB_BLEED, y - SLAB_BLEED, width, height);
  const p = pull(deep, SLAB_RIM);
  return [nx * p, ny * p];
});

/** Only Chromium runs an SVG filter over the backdrop. The others read the
    declaration and then draw no backdrop at all, so it can't be left to CSS. */
export const canBend = () => !!navigator.userAgentData?.brands.some((b) => b.brand === "Chromium");
