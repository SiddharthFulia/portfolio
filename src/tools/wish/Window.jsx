// The window "Missing a tool?". A <dialog>, so the browser keeps the focus inside
// and gives it back, and the page behind it is out of reach. On a phone it is a
// sheet: it comes from below, can be pulled down, and stands on the keyboard.
import { startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { clickedJustNow, lastClick, play, still } from "../../components/redesign/motion/play";
import { Bone, Button } from "../../components/ui";
import { mailto } from "../../lib/mail";
import { loadForm, loadedForm } from "./loadForm";
import "./window.css";

export const SHEET = "(max-width: 699px), (max-height: 500px)"; // the same in window.css
const isSheet = () => window.matchMedia(SHEET).matches;

/** Follows a finger that pulls the sheet down by its head, or by its contents when they are at their top. */
function attachPull(panel, shade, close) {
  let from = null, y = 0, trail = [];
  const start = (e) => {
    const [t] = e.touches, scrolled = [...panel.querySelectorAll("[data-scrolls], textarea")].some((el) => el.scrollTop > 0 && el.contains(e.target));
    from = isSheet() && e.touches.length === 1 && !scrolled ? { x: t.clientX, y: t.clientY, on: false } : null;
    y = 0;
    trail = [];
  };
  const move = (e) => {
    if (!from) return;
    const [t] = e.touches, dx = t.clientX - from.x, dy = t.clientY - from.y;
    if (!from.on) {
      if (!dx && !dy) return;
      if (dy <= Math.abs(dx) || !e.cancelable) { from = null; return; }
      from.on = true;
      document.activeElement?.blur(); // the keyboard goes with the sheet
    }
    e.preventDefault();
    y = Math.max(0, dy);
    trail = [...trail.filter((p) => e.timeStamp - p.at < 90), { at: e.timeStamp, y }];
    panel.style.transform = `translateY(${y}px)`;
    shade.style.opacity = 1 - 0.7 * Math.min(1, y / panel.offsetHeight);
  };
  const end = (e) => {
    if (!from?.on) return;
    from = null;
    const [first] = trail, speed = first ? (y - first.y) / Math.max(16, e.timeStamp - first.at) : 0; // px in a ms
    if (e.type === "touchend" && (y > 130 || (y > 30 && speed > 0.45))) { close(); return; }
    play(panel, [{ transform: `translateY(${y}px)` }, { transform: "none" }], { duration: 340 });
    panel.style.transform = shade.style.opacity = "";
  };
  const on = { touchstart: start, touchmove: move, touchend: end, touchcancel: end };
  Object.entries(on).forEach(([k, f]) => panel.addEventListener(k, f, { passive: k !== "touchmove" }));
  return () => Object.entries(on).forEach(([k, f]) => panel.removeEventListener(k, f));
}

/** The keyboard of a phone lies over the page. --keys is its height, --high what is left above it. */
function watchKeyboard(box) {
  const eye = window.visualViewport;
  if (!eye) return undefined;
  const look = () => {
    const covered = eye.scale > 1.05 ? 0 : window.innerHeight - eye.height - eye.offsetTop; // zoomed in with two fingers is no keyboard
    const typing = covered > 100;
    box.style.setProperty("--keys", `${typing ? Math.round(covered) : 0}px`);
    if (typing) box.style.setProperty("--high", `${Math.round(eye.height)}px`); else box.style.removeProperty("--high");
    const field = document.activeElement;
    if (typing && box.contains(field) && field.matches("input, textarea")) field.scrollIntoView({ block: "nearest" });
  };
  look();
  eye.addEventListener("resize", look);
  eye.addEventListener("scroll", look);
  return () => { eye.removeEventListener("resize", look); eye.removeEventListener("scroll", look); };
}

/** The window sets off first; the form is built while it is on its way, in small steps. */
function Contents() {
  const [Form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let here = true, frame = 0;
    const build = () => startTransition(() => setForm(loadedForm));
    loadForm().then(() => { if (here) frame = requestAnimationFrame(() => { frame = requestAnimationFrame(build); }); }, (error) => { console.error(error); if (here) setFailed(true); });
    return () => { here = false; cancelAnimationFrame(frame); };
  }, []);
  if (Form) return <Form />;
  if (failed)
    return (
      <div className="ws-wait">
        <p className="tl-note" data-kind="error" role="alert"><span>The form could not be loaded. Check your connection, or <a href={mailto("A tool I am missing", "")}>send me an email</a>.</span></p>
        <Button variant="secondary" className="!min-h-[48px] !px-5" onClick={() => window.location.reload()}>Load it again</Button>
      </div>
    );
  return <div role="status" aria-label="Loading" className="ws-wait mo-sweep"><Bone className="h-28 w-full !rounded-2xl" /><Bone className="h-14 w-full !rounded-3xl" /><Bone className="h-12 w-full !rounded-2xl" /></div>;
}

function Sheet({ open, onClose, onGone }) {
  const box = useRef(null), shade = useRef(null), panel = useRef(null), title = useRef(null);
  const now = useRef(null);
  now.current = { open, onClose, onGone };

  useLayoutEffect(() => {
    const el = box.current;
    if (!el.open) el.showModal();
    title.current.focus({ preventScroll: true }); // the form takes it from here, where there is no keyboard to come up
    // As in the Workbench: <html> is what scrolls, and its gutter keeps the width.
    const root = document.documentElement, before = root.style.overflow;
    root.style.overflow = "hidden";
    const letGo = attachPull(panel.current, shade.current, () => now.current.onClose());
    const lookAway = watchKeyboard(el);
    return () => { root.style.overflow = before; letGo(); lookAway?.(); };
  }, []);

  useLayoutEffect(() => {
    const el = panel.current, sheet = isSheet();
    if (open) {
      el.style.transform = shade.current.style.opacity = "";
      const r = el.getBoundingClientRect();
      const [x, y] = clickedJustNow() ? [lastClick.x - r.left - r.width / 2, lastClick.y - r.top - r.height / 2] : [0, r.height / 2];
      play(shade.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
      if (sheet) play(el, [{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 440 });
      else play(el, [{ opacity: 0, transform: `translate(${x * 0.1}px, ${y * 0.1}px) scale(0.93)` }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: "none" }], { duration: 380 });
      return undefined;
    }
    const gone = () => { if (now.current.open) return; box.current?.close(); now.current.onGone(); };
    if (still()) { gone(); return undefined; }
    const look = getComputedStyle(el), dim = getComputedStyle(shade.current).opacity;
    const at = look.transform === "none" ? "translateY(0)" : look.transform;
    const runs = [
      shade.current.animate([{ opacity: dim }, { opacity: 0 }], { duration: 190, easing: "ease-in", fill: "forwards" }),
      el.animate(sheet ? [{ transform: at }, { transform: "translateY(100%)" }] : [{ opacity: look.opacity, transform: at }, { opacity: 0, transform: "translateY(10px) scale(0.975)" }], { duration: sheet ? 230 : 170, easing: "cubic-bezier(0.4, 0, 0.9, 0.7)", fill: "forwards" }),
    ];
    runs[1].onfinish = gone;
    return () => runs.forEach((run) => run.cancel()); // opened again on its way out
  }, [open]);

  // Only a press that starts and ends outside: not a selection that was dragged out of a field.
  const outside = useRef(false);
  const isOutside = (e) => !panel.current.contains(e.target);
  return (
    <dialog
      ref={box}
      className="wish"
      aria-labelledby="wish-title"
      data-lenis-prevent
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClose={() => now.current.open && onClose()}
      onPointerDown={(e) => { outside.current = isOutside(e); }}
      onClick={(e) => { if (outside.current && isOutside(e)) onClose(); }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div ref={shade} aria-hidden className="wish-shade" />
      <div ref={panel} className="wish-panel">
        <header className="wish-head">
          <h2 id="wish-title" ref={title} tabIndex={-1} className="text-panel">Missing a <span className="serif-accent text-grad">tool?</span></h2>
          <p>Tell me what it should do. It comes straight to my inbox.</p>
        </header>
        <Contents />
        <Button variant="bare" aria-label="Close" className="wish-close" onClick={onClose}><X size={20} aria-hidden /></Button>
      </div>
    </dialog>
  );
}

export default function WishWindow({ open, onClose }) {
  const [there, setThere] = useState(open); // it stays a moment longer, to leave
  if (open && !there) setThere(true);
  return there ? createPortal(<Sheet open={open} onClose={onClose} onGone={() => setThere(false)} />, document.body) : null;
}
