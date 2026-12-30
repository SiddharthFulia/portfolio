// The frame of the crop tool, in pixels of the film, and the ways to turn one.
export const RATIOS = { free: 0, "1:1": 1, "9:16": 9 / 16, "4:5": 4 / 5, "16:9": 16 / 9, "4:3": 4 / 3 };
const even = (n) => 2 * Math.round(n / 2);
/** Keeps a frame inside the picture, in even numbers, 16 at least. */
export function frameIn({ x, y, w, h }, W, H, ratio = 0) {
  let a = Math.max(16, Math.min(W, w)), b = Math.max(16, Math.min(H, h));
  if (ratio) { if (a / b > ratio) a = b * ratio; else b = a / ratio; }
  a = Math.min(2 * Math.floor(W / 2), Math.max(16, even(a))); b = Math.min(2 * Math.floor(H / 2), Math.max(16, even(b)));
  return { x: Math.max(0, Math.min(W - a, Math.round(x))), y: Math.max(0, Math.min(H - b, Math.round(y))), w: a, h: b };
}
/** The frame after a corner or a side was pulled by dx, dy; the opposite one stays where it is. */
export function pulled(f, side, dx, dy, W, H, ratio) {
  if (side === "all") return frameIn({ ...f, x: f.x + dx, y: f.y + dy }, W, H);
  const left = side.includes("w"), up = side.includes("n"), px = left ? f.x + f.w : f.x, py = up ? f.y + f.h : f.y;
  let w = Math.max(16, Math.min(left ? px : W - px, f.w + (left ? -dx : side.includes("e") ? dx : 0))), h = Math.max(16, Math.min(up ? py : H - py, f.h + (up ? -dy : side.includes("s") ? dy : 0)));
  if (ratio) { if (w / h > ratio) w = h * ratio; else h = w / ratio; }
  w = Math.max(16, 2 * Math.floor(w / 2 + 0.25)); h = Math.max(16, 2 * Math.floor(h / 2 + 0.25));
  return { x: Math.round(left ? px - w : px), y: Math.round(up ? py - h : py), w, h };
}
export const TURNS = { right: { turn: 90 }, left: { turn: 270 }, over: { turn: 180 }, h: { turn: 0, flip: "h" }, v: { turn: 0, flip: "v" } };
