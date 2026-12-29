// How the lens bends what lies under it, as a picture: red is the sideways
// shift, green the up and down shift, mid grey none. Flat in the middle, so the
// word stays sharp, and steeper towards the rim, like the edge of a thick lens.
import { LENS_LONG } from "./lens";

export const LENS_TALL = 46;
// px of shift at the very rim, and px over which it builds up. Twice the first
// has to stay below the second: letters then stretch towards the rim. Steeper,
// and they fold over into coloured scraps.
export const BEND = 9;
const RIM = 19;
// Up and down it stays weaker and clear of the letters.
const RIM_Y = 12;
const WEAK_Y = 0.4;

export function drawBend() {
  const c = document.createElement("canvas");
  c.width = LENS_LONG; c.height = LENS_TALL;
  const g = c.getContext("2d");
  const img = g.createImageData(c.width, c.height);
  const r = LENS_TALL / 2;
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
    const px = x + 0.5, py = y + 0.5 - r;
    const dx = px - Math.min(LENS_LONG - r, Math.max(r, px));
    const far = Math.hypot(dx, py) || 1;
    const pull = (rim) => Math.min(1, Math.max(0, 1 - (r - far) / rim)) ** 2;
    img.data[i] = 127.5 - (dx / far) * pull(RIM) * 127.5;
    img.data[i + 1] = 127.5 - (py / far) * pull(RIM_Y) * WEAK_Y * 127.5;
    img.data[i + 2] = 127.5;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

/** Only Chromium runs an SVG filter over the backdrop. The others read the
    declaration and then draw no backdrop at all, so it can't be left to CSS. */
export const canBend = () => {
  try {
    return !!navigator.userAgentData?.brands.some((b) => b.brand === "Chromium") && window.matchMedia("(hover: hover)").matches;
  } catch { return false; }
};
