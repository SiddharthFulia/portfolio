// Taking a colour out of a picture: a loupe follows the finger or the mouse.
import { useMemo, useRef, useState } from "react";
import { Button } from "../../../components/ui";
import { arrows, boxOf, placeIn } from "./parts";
import { hexOf } from "./pixels";
import { pixelsOf } from "./lib";

const CELLS = 11, CELL = 11;
/** The colour at a place, the average of a few pixels so that noise doesn't count. */
export function colorAt(img, x, y, reach = 1) {
  const cx = Math.min(img.width - 1, Math.floor(x * img.width)), cy = Math.min(img.height - 1, Math.floor(y * img.height)), s = [0, 0, 0]; let n = 0;
  for (let j = cy - reach; j <= cy + reach; j++) for (let i = cx - reach; i <= cx + reach; i++) { if (i < 0 || j < 0 || i >= img.width || j >= img.height) continue; const p = (j * img.width + i) * 4; for (let k = 0; k < 3; k++) s[k] += img.data[p + k]; n++; }
  return hexOf(...s.map((v) => v / n));
}
/** onPick(hex, x, y) when it is let go or Enter is pressed; onLook while it moves. */
export default function Dropper({ small, onPick, onLook, label = "Take a colour from the picture", reach = 0, children }) {
  const img = useMemo(() => pixelsOf(small), [small]);
  const [at, setAt] = useState(null);
  const lens = useRef(null), down = useRef(false);
  const look = (x, y, flip) => {
    const hex = colorAt(img, x, y, reach); setAt({ x, y, hex, flip }); onLook?.(hex, x, y);
    const c = lens.current; if (!c) return;
    const g = c.getContext("2d"), px = Math.floor(x * img.width) - (CELLS >> 1), py = Math.floor(y * img.height) - (CELLS >> 1);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(small, px, py, CELLS, CELLS, 0, 0, c.width, c.height);
    const m = (CELLS >> 1) * CELL; g.lineWidth = 2; g.strokeStyle = "#000"; g.strokeRect(m - 1, m - 1, CELL + 2, CELL + 2); g.strokeStyle = "#fff"; g.strokeRect(m + 1, m + 1, CELL - 2, CELL - 2);
  };
  const from = (e) => { const b = boxOf(e), [x, y] = placeIn(e, b); look(Math.min(0.9999, x), Math.min(0.9999, y), e.clientY - b.getBoundingClientRect().top < 150); };
  const keys = (e) => {
    const d = arrows(e, 0.005), p = at ?? { x: 0.5, y: 0.5 };
    if (d) look(Math.min(0.9999, Math.max(0, p.x + d[0])), Math.min(0.9999, Math.max(0, p.y + d[1])), p.y < 0.3);
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(colorAt(img, p.x, p.y, reach), p.x, p.y); }
    if (e.key === "Escape") setAt(null);
  };
  return (
    <>
      {children}
      <Button variant="bare" className="im-drop" aria-label={`${label}. Arrow keys move the loupe, Enter takes the colour.`}
        onPointerDown={(e) => { if (e.button > 0) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); down.current = true; from(e); }}
        onPointerMove={(e) => { if (down.current || e.pointerType === "mouse") from(e); }}
        onPointerUp={(e) => { if (!down.current) return; down.current = false; const [x, y] = placeIn(e); onPick(colorAt(img, x, y, reach), x, y); if (e.pointerType !== "mouse") setAt(null); }}
        onPointerCancel={() => { down.current = false; setAt(null); }} onPointerLeave={() => { if (!down.current) setAt(null); }} onKeyDown={keys} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible") && !at) look(0.5, 0.5); }} onBlur={() => setAt(null)} />
      <span className="im-lens" hidden={!at} data-flip={at?.flip || undefined} style={at ? { left: `clamp(66px, ${at.x * 100}%, calc(100% - 66px))`, top: `${at.y * 100}%` } : undefined} aria-hidden>
        <canvas ref={lens} width={CELLS * CELL} height={CELLS * CELL} /><b style={{ "--c": at?.hex }}>{at?.hex}</b>
      </span>
    </>
  );
}
