// The geometry of the pour: pure numbers, no DOM.
//
//   far   how far the edge away from the neck has got (0 in the neck, 1 home)
//   near  the same for the edge at the neck
export const LAND = 0.96; // flat from here on, and swapped for the real card
const NECK = 14;
export const MARGIN = 200; // px drawn above and below the screen

export const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

// Where a card should be, and through which end of the screen it travels.
export function targetFor(y0, h, vh, col, cols) {
  const late = (cols - 1 - col) * 14;
  // home as soon as the whole slot is comfortably in view
  const start = vh - 14 - col * 28;
  const end = vh - Math.min(64, vh * 0.07) - h + late;
  const enter = clamp((start - y0) / Math.max(1, start - end));
  // leaves once a good part is above the screen, however tall the screen is
  const gone = Math.min(vh * 0.04, 36);
  const leave = clamp((y0 + h - gone - late) / Math.min(vh * 0.24, h * 0.64));
  return enter <= leave ? { p: enter, side: 1 } : { p: leave, side: -1 };
}

export function shapeOf(c, view) {
  const qFar = 1 - clamp(c.far / LAND);
  const qNear = 1 - clamp(c.near / LAND);
  const down = c.side === 1;
  const farRest = down ? c.y : c.y + c.h;
  const nearRest = down ? c.y + c.h : c.y;
  const dockY = down ? view.top + view.vh + 16 : view.top - 16;
  return {
    farRest,
    dockY,
    dockX: view.width / 2 + (c.col - (view.cols - 1) / 2) * (NECK + 4),
    neck: NECK,
    // Once in the dock, the neck runs on past the edge: on a busy machine the
    // browser scrolls ahead of us, and there must be more of it to show.
    tail: qNear >= 0.55 ? (MARGIN - 20) * c.side : 0,
    near: mix(nearRest, dockY, smooth(clamp(qNear / 0.55))),
    far: mix(farRest, dockY, smooth(clamp((qFar - 0.24) / 0.76))),
    funnel: smooth(clamp(qNear / 0.46)),
    stretch: 0.5 * smooth(clamp(qNear / 0.5)),
    flip: down ? 0 : 1,
  };
}

// Is this spot on the bent card? The same sums as the shader in warp.js.
export function isOn(c, g, x, y) {
  const t = (y - g.far) / (g.near - g.far);
  let s = clamp((y - g.farRest) / (g.dockY - g.farRest));
  s = s * s * s * (s * (s * 6 - 15) + 10) * g.funnel;
  const u = (x - mix(c.x, g.dockX - g.neck / 2, s)) / mix(c.w, g.neck, s);
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
