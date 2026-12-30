// A frame over a picture: drag its corners, its sides or all of it, with a mouse,
// a finger or the arrow keys. Boxes are { x, y, w, h } as shares of the picture.
import { Button } from "../../../components/ui";
import { arrows, boxOf, follow } from "./parts";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/**
 * One side or corner moved. hx, hy: -1, 0 or 1 for left/top, none, right/bottom.
 * ratio is width : height in shares of the picture, or 0 for any.
 */
export function resized(b, hx, hy, dx, dy, ratio = 0, least = 0.02) {
  let l = b.x, t = b.y, r = b.x + b.w, d = b.y + b.h;
  if (hx < 0) l = clamp(l + dx, 0, r - least); if (hx > 0) r = clamp(r + dx, l + least, 1);
  if (hy < 0) t = clamp(t + dy, 0, d - least); if (hy > 0) d = clamp(d + dy, t + least, 1);
  if (!ratio) return { x: l, y: t, w: r - l, h: d - t };
  let w = r - l, h = d - t;
  if (hx && hy) { if (Math.abs(w / b.w - 1) >= Math.abs(h / b.h - 1)) h = w / ratio; else w = h * ratio; } else if (hx) h = w / ratio; else w = h * ratio;
  // the side across from the hand stays; a side alone grows from its middle
  const ax = hx < 0 ? 1 : hx > 0 ? 0 : 0.5, ay = hy < 0 ? 1 : hy > 0 ? 0 : 0.5, px = b.x + b.w * ax, py = b.y + b.h * ay;
  const k = Math.min(1, ax === 0.5 ? (2 * Math.min(px, 1 - px)) / w : (ax ? px : 1 - px) / w, ay === 0.5 ? (2 * Math.min(py, 1 - py)) / h : (ay ? py : 1 - py) / h);
  w *= k; h *= k;
  return { x: clamp(px - w * ax, 0, 1 - w), y: clamp(py - h * ay, 0, 1 - h), w, h };
}
export const moved = (b, dx, dy) => ({ ...b, x: clamp(b.x + dx, 0, 1 - b.w), y: clamp(b.y + dy, 0, 1 - b.h) });
/** The largest box of a shape around the middle of an old one. */
export function shaped(b, ratio, share = 1) {
  let w = 1, h = 1 / ratio; if (h > 1) { h = 1; w = ratio; }
  w *= share; h *= share;
  const cx = b ? b.x + b.w / 2 : 0.5, cy = b ? b.y + b.h / 2 : 0.5;
  return { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w, h };
}

const HANDLES = [["top left corner", -1, -1], ["top side", 0, -1], ["top right corner", 1, -1], ["right side", 1, 0], ["bottom right corner", 1, 1], ["bottom side", 0, 1], ["bottom left corner", -1, 1], ["left side", -1, 0]];
export default function CropBox({ box, onBox, ratio = 0, label, grid = true, round, children }) {
  const at = { left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` };
  return (
    <div className="im-crop">
      <div aria-hidden className="im-crop-shade"><i data-round={round || undefined} style={at} /></div>
      <div className="im-crop-box" style={at}>
        <Button variant="bare" className="im-crop-move" aria-label="The part that stays. Arrow keys move it." onPointerDown={(e) => follow(e, boxOf(e), (dx, dy) => onBox(moved(box, dx, dy)))} onKeyDown={(e) => { const d = arrows(e, 0.005); if (d) onBox(moved(box, ...d)); }}>
          {grid && <><i aria-hidden /><i aria-hidden data-down /></>}{children}
        </Button>
        {label && <span className="im-crop-size" data-in={box.y < 0.09 || undefined}>{label}</span>}
        {HANDLES.map(([name, hx, hy]) => (
          <Button variant="bare" key={name} className="im-crop-grip" aria-label={`${name}. Arrow keys move it.`} style={{ left: `${50 + hx * 50}%`, top: `${50 + hy * 50}%` }} data-side={!hx ? "y" : !hy ? "x" : undefined} data-turn={hx * hy < 0 || undefined}
            onPointerDown={(e) => follow(e, boxOf(e), (dx, dy) => onBox(resized(box, hx, hy, dx, dy, ratio)))} onKeyDown={(e) => { const d = arrows(e, 0.005); if (d) onBox(resized(box, hx, hy, ...d, ratio)); }}><b aria-hidden /></Button>
        ))}
      </div>
    </div>
  );
}

/** Shapes to choose from, each drawn as its own little frame. */
export const RATIOS = [["free", "Free", 0], ["1:1", "1 : 1", 1], ["4:5", "4 : 5", 4 / 5], ["3:4", "3 : 4", 3 / 4], ["2:3", "2 : 3", 2 / 3], ["9:16", "9 : 16", 9 / 16], ["5:4", "5 : 4", 5 / 4], ["4:3", "4 : 3", 4 / 3], ["3:2", "3 : 2", 3 / 2], ["16:9", "16 : 9", 16 / 9], ["2:1", "2 : 1", 2], ["own", "Own", -1]];
export function Ratios({ value, onChange, list = RATIOS }) {
  return (
    <div className="im-ratios" role="group" aria-label="Shape">
      {list.map(([id, name, r]) => <Button variant="bare" key={id} aria-pressed={value === id} onClick={() => onChange(id)}><span aria-hidden><i data-free={r <= 0 || undefined} style={{ aspectRatio: r > 0 ? r : 1.2, ...(r > 1 || r <= 0 ? { width: 22 } : { height: 22 }) }} /></span>{name}</Button>)}
    </div>
  );
}
export const ratioOf = (id, own) => { if (id !== "own") return RATIOS.find((r) => r[0] === id)?.[2] ?? 0; const m = /^\s*(\d+(?:[.,]\d+)?)\s*[:x×/ ]\s*(\d+(?:[.,]\d+)?)\s*$/i.exec(own ?? ""), [a, b] = m ? [m[1], m[2]].map((s) => Number(s.replace(",", "."))) : [0, 0]; return a > 0 && b > 0 && a / b < 50 && b / a < 50 ? a / b : 0; };
