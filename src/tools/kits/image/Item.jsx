// Something that lies on a picture and can be taken hold of: words, a logo, a
// covered place. x and y are its middle, w and h its size, all as shares.
import { useRef } from "react";
import { Button } from "../../../components/ui";
import { arrows, boxOf, follow } from "./parts";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/**
 * onMove(x, y) while it is dragged; onSize(factor) with the corner handle; onStretch(w, h) for things
 * whose sides move freely; onPick when it is touched; `on` shows its frame and handles.
 */
export default function Item({ x, y, w, h, angle = 0, on = true, label, round, onMove, onSize, onStretch, onPick, onDelete, children }) {
  const ref = useRef(null);
  const size = (e) => {
    const box = boxOf(e), r = box.getBoundingClientRect(), cx = r.left + x * r.width, cy = r.top + y * r.height, from = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
    follow(e, box, (dx, dy, ev) => { if (onStretch) { const l = x - w / 2, t = y - h / 2; onStretch(clamp(w + dx, 0.01, 1 - l), clamp(h + dy, 0.01, 1 - t), l, t); } else onSize(Math.hypot(ev.clientX - cx, ev.clientY - cy) / from); });
  };
  const keys = (e) => {
    const d = arrows(e); if (d) { onMove(clamp(x + d[0]), clamp(y + d[1])); return; }
    if ((e.key === "+" || e.key === "=") && onSize) onSize(1.08); if (e.key === "-" && onSize) onSize(1 / 1.08);
    if (onStretch && (e.key === "+" || e.key === "=" || e.key === "-")) { const k = e.key === "-" ? 1 / 1.1 : 1.1, W = clamp(w * k, 0.01, 1), H = clamp(h * k, 0.01, 1); onStretch(W, H, clamp(x - W / 2, 0, 1 - W), clamp(y - H / 2, 0, 1 - H)); }
    if ((e.key === "Delete" || e.key === "Backspace") && onDelete) { e.preventDefault(); onDelete(); }
  };
  return (
    <div className="im-item" data-on={on || undefined} data-round={round || undefined} style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, rotate: angle ? `${angle}deg` : undefined }}>
      <Button variant="bare" ref={ref} className="im-item-hold" aria-label={`${label}. Drag it, or use the arrow keys, plus and minus.`} onFocus={onPick} onPointerDown={(e) => { onPick?.(); follow(e, boxOf(e), (dx, dy) => onMove(clamp(x + dx), clamp(y + dy))); }} onKeyDown={keys}>{children}</Button>
      {on && (onSize || onStretch) && <Button variant="bare" tabIndex={-1} className="im-item-size" aria-label={`Size of ${label}`} onPointerDown={size}><b aria-hidden /></Button>}
    </div>
  );
}

const NINE = [0, 0.5, 1].flatMap((y) => [0, 0.5, 1].map((x) => [x, y]));
const WORDS = { 0: { 0: "Top left", 0.5: "Top", 1: "Top right" }, 0.5: { 0: "Left", 0.5: "Middle", 1: "Right" }, 1: { 0: "Bottom left", 0.5: "Bottom", 1: "Bottom right" } };
/** Nine places to put something with one press. x and y: 0, 0.5 or 1 when it is exactly there. */
export const Nine = ({ x, y, onPick }) => <div className="im-nine" role="group" aria-label="Place">{NINE.map(([a, b]) => <Button variant="bare" key={`${a}${b}`} aria-label={WORDS[b][a]} aria-pressed={a === x && b === y} onClick={() => onPick(a, b)}><i aria-hidden /></Button>)}</div>;
