// From a drawing to a row of a set of pictures. No page in here, only numbers: the pad of the page calls it.
//
// The digits of the set were made like this (UCI, Alpaydin and Kaynak): the writing was cut out, brought to 32 × 32 points, and in each
// block of 4 × 4 points the ink was counted, which gives 8 × 8 numbers from 0 to 16. In the set every digit reaches from the first row to
// the last one and stands in the middle. A drawing that is small or stands in a corner would look like nothing the net has seen, so it is
// treated in the same way.

const FAINT = 0.1;                                       // less ink than this is no writing

/**
 * ink: size × size numbers from 0 to 1, row 0 on top. Gives width × height numbers from 0 to `most`, or null when nothing is drawn.
 * The writing fills the height (or the width, if it is wider than high), keeps its proportions and stands in the middle.
 */
export function toRow(ink, size, [w, h], most = 1) {
  let top = size, bottom = -1, left = size, right = -1;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (ink[r * size + c] > FAINT) { top = Math.min(top, r); bottom = Math.max(bottom, r); left = Math.min(left, c); right = Math.max(right, c); }
  if (bottom < 0) return null;
  const high = bottom - top + 1, wide = right - left + 1, cell = Math.max(high / h, wide / w);      // points of the drawing for one cell
  const x0 = left + wide / 2 - (w * cell) / 2, y0 = top + high / 2 - (h * cell) / 2, out = new Float64Array(w * h);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) out[r * w + c] = most * Math.min(1, inside(ink, size, x0 + c * cell, y0 + r * cell, cell));
  return out;
}

/** Mean ink in a square, parts of points at its edge counted as parts. */
function inside(ink, size, x, y, side) {
  let sum = 0;
  const r1 = Math.min(size, Math.ceil(y + side)), c1 = Math.min(size, Math.ceil(x + side));
  for (let r = Math.max(0, Math.floor(y)); r < r1; r++) {
    const high = Math.min(r + 1, y + side) - Math.max(r, y);
    for (let c = Math.max(0, Math.floor(x)); c < c1; c++) sum += ink[r * size + c] * high * (Math.min(c + 1, x + side) - Math.max(c, x));
  }
  return sum / (side * side);
}
