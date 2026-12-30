// Things to take hold of on a stage: points, a dial, a strip. Mouse, finger and
// the arrow keys (with Shift in larger steps). Places are percent of the parent.
import { Children, cloneElement, useEffect, useRef, useState } from "react";
import { Button } from "../../../components/ui";

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
export const between = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const round = (v, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k + 0; };

/** Follows a pointer from pressing to letting go: use(e) gets every move. */
export function follow(e, use, end) {
  if (e.button > 0) return;
  const el = e.currentTarget;
  el.setPointerCapture?.(e.pointerId);
  const move = (m) => { if (m.pointerId === e.pointerId) use(m); };
  const stop = (m) => { if (m.pointerId !== e.pointerId) return; el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", stop); el.removeEventListener("pointercancel", stop); end?.(m); };
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", stop);
}

export function Handle({ x, y, onMove, onRemove, onPick, label, step = 1, className = "", style, on, children, ...rest }) {
  const down = (e) => {
    e.stopPropagation();
    onPick?.();
    const box = e.currentTarget.parentElement.getBoundingClientRect(), own = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - own.left - own.width / 2, dy = e.clientY - own.top - own.height / 2;
    follow(e, (m) => onMove(((m.clientX - dx - box.left) / box.width) * 100, ((m.clientY - dy - box.top) / box.height) * 100, m));
  };
  const key = (e) => {
    // on a line the keys up and down count too, as on every slider
    const a = rest.role === "slider" && { ArrowUp: [1, 0], ArrowDown: [-1, 0] }[e.key] || ARROWS[e.key], k = step * (e.shiftKey ? 5 : 1);
    if (a) { e.preventDefault(); e.stopPropagation(); onMove(x + a[0] * k, y + a[1] * k, e); }
    if (onRemove && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); onRemove(); }
  };
  return (
    <Button variant="bare" className={`ds-handle ${className}`} aria-label={label} title={label} data-on={on || undefined} style={{ left: `${x}%`, top: `${y}%`, ...style }} onPointerDown={down} onKeyDown={key} onFocus={onPick} onDoubleClick={onRemove} {...rest}>
      {children ?? <i aria-hidden />}
    </Button>
  );
}

/** An angle: 0 is up, clockwise, as in a CSS gradient. */
export function Dial({ value, onChange, label = "Angle", size = 88 }) {
  const turn = (e) => {
    if (e.button > 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const at = (m) => { const a = (Math.atan2(m.clientX - r.left - r.width / 2, r.top + r.height / 2 - m.clientY) * 180) / Math.PI; const v = (Math.round(a) + 360) % 360; const near = Math.round(v / 45) * 45; onChange(!m.shiftKey && Math.abs(v - near) < 4 ? near % 360 : v); };
    at(e);
    follow(e, at);
  };
  const key = (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); onChange((value + d * (e.shiftKey ? 15 : 1) + 360) % 360); } };
  return (
    <div className="ds-dial" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={359} aria-valuenow={value} aria-valuetext={`${value} degrees`} style={{ width: size, height: size, "--turn": `${value}deg` }} onPointerDown={turn} onKeyDown={key}>
      <i aria-hidden /><b aria-hidden>{value}°</b>
    </div>
  );
}

/** A wall of many buttons is one stop for the Tab key; inside it the arrow keys go from one to the next. */
export function Roam({ label, now = 0, children, ...rest }) {
  const list = Children.toArray(children), [at, setAt] = useState(null), from = at ?? now, stop = from >= 0 && from < list.length ? from : 0;
  const keys = (e) => {
    const all = [...e.currentTarget.children], i = all.indexOf(e.target.closest("button")), row = all.filter((x) => x.offsetTop === all[0].offsetTop).length;
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - row, ArrowDown: i + row, Home: 0, End: all.length - 1 }[e.key];
    if (to == null || i < 0) return;
    e.preventDefault();
    if (all[to]) { setAt(to); all[to].focus(); }
  };
  return <div role="group" aria-label={`${label}, arrow keys go through them`} onKeyDown={keys} {...rest}>{list.map((x, i) => cloneElement(x, { tabIndex: i === stop ? 0 : -1, onFocus: () => i !== stop && setAt(i) }))}</div>;
}

/** Says so when a stage is too small to show a thing in its real size. */
export const Shown = ({ k }) => (k < 0.995 ? <small className="ds-shown">Shown at {Math.round(k * 100)}%</small> : null);

/** Width and height of an element, as it is on the page now. */
export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState([0, 0]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const see = () => setSize([el.clientWidth, el.clientHeight]);
    see();
    const o = new ResizeObserver(see);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, size[0], size[1]];
}
