// The shape every chapter opens through: first a small window slides open over
// the chapter's picture, then the window grows until it is the whole panel.
// All values are insets in px (distance from each side of the stage).

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Which side of the picture the window opens from, in chapter order.
export const OPEN_FROM = ["top", "right", "bottom"];
const WINDOW_RADIUS = 12;

/**
 * @param u     0 closed, 1 fully open
 * @param plate picture insets { l, t, r, b } inside a stage of w by h
 * @param from  "top" | "right" | "bottom"
 */
export function apertureAt(u, plate, w, h, from) {
  const open = easeOut(clamp01(u / 0.36));
  const grow = easeInOut(clamp01((u - 0.28) / 0.72));
  const win = { ...plate };
  if (from === "right") win.l = lerp(w - plate.r, plate.l, open);
  if (from === "bottom") win.t = lerp(h - plate.b, plate.t, open);
  if (from === "top") win.b = lerp(h - plate.t, plate.b, open);
  return {
    l: lerp(win.l, 0, grow),
    t: lerp(win.t, 0, grow),
    r: lerp(win.r, 0, grow),
    b: lerp(win.b, 0, grow),
    radius: lerp(WINDOW_RADIUS, 0, grow),
  };
}

export const toClipPath = (a) =>
  `inset(${a.t.toFixed(1)}px ${a.r.toFixed(1)}px ${a.b.toFixed(1)}px ${a.l.toFixed(1)}px round ${a.radius.toFixed(1)}px)`;

export { clamp01, lerp };
