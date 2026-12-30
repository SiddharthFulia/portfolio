// The keys of a piano, for fingers, the mouse and the keyboard of a computer.
import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/ui";
import { NOTES } from "./hear.js";
import { pretty } from "./harmony.js";
import "./md.css";

const CODES = ["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT", "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK", "KeyO", "KeyL", "KeyP", "Semicolon"];
const black = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12), typing = (e) => e.target.closest?.("input:not([type=range]), textarea, select, [contenteditable]");
/** What is printed on the keys of this keyboard: on a German one KeyY is a Z. */
export function useLetters() {
  const [map, setMap] = useState(null);
  useEffect(() => { navigator.keyboard?.getLayoutMap?.().then(setMap, () => {}); }, []);
  return (code) => (map?.get(code) ?? { Semicolon: ";" }[code] ?? code.replace(/^(Key|Digit)/, "")).toUpperCase();
}

export default function Keys({ from, count, on, onDown, onUp, names, letters }) {
  const box = useRef(null), fingers = useRef(new Map()), now = useRef({});
  now.current = { from, onDown, onUp };
  const letter = useLetters();
  // a finger that slides plays every key it comes over
  const keyAt = (e) => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-midi]"); return k && box.current.contains(k) ? Number(k.dataset.midi) : null; };
  const put = (id, midi) => { const was = fingers.current.get(id); if (was === midi) return; if (was != null) now.current.onUp(was); if (midi == null) fingers.current.delete(id); else { fingers.current.set(id, midi); now.current.onDown(midi); } };
  useEffect(() => {
    const down = new Map();
    const press = (e) => { const i = CODES.indexOf(e.code); if (i < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return; e.preventDefault(); const m = now.current.from + i; down.set(e.code, m); now.current.onDown(m); };
    const lift = (e) => { if (down.has(e.code)) { now.current.onUp(down.get(e.code)); down.delete(e.code); } };
    const lost = () => { down.forEach((m) => now.current.onUp(m)); down.clear(); };
    const held = fingers.current;
    window.addEventListener("keydown", press); window.addEventListener("keyup", lift); window.addEventListener("blur", lost);
    return () => { window.removeEventListener("keydown", press); window.removeEventListener("keyup", lift); window.removeEventListener("blur", lost); lost(); held.forEach((m) => now.current.onUp(m)); held.clear(); };
  }, []);
  const all = Array.from({ length: count }, (_, i) => from + i), whites = all.filter((m) => !black(m)).length;
  let w = 0;
  const walk = (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return; e.preventDefault(); const l = [...box.current.querySelectorAll("[data-midi]")]; l[Math.max(0, Math.min(l.length - 1, l.indexOf(document.activeElement) + step))].focus(); };
  return (
    <div ref={box} className="md-keys" role="group" aria-label="Piano keys" style={{ "--whites": whites }} onKeyDown={walk}
      onPointerDown={(e) => { const m = keyAt(e); if (m == null || e.button > 0) return; e.preventDefault(); e.target.closest("button").focus({ preventScroll: true }); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); put(e.pointerId, m); }}
      onPointerMove={(e) => { if (fingers.current.has(e.pointerId)) put(e.pointerId, keyAt(e) ?? fingers.current.get(e.pointerId)); }}
      onPointerUp={(e) => put(e.pointerId, null)} onPointerCancel={(e) => put(e.pointerId, null)} onPointerLeave={(e) => put(e.pointerId, null)}>
      {all.map((m) => {
        const b = black(m), at = b ? w : w++, name = NOTES[((m % 12) + 12) % 12], octave = Math.floor(m / 12) - 1;
        return (
          <Button variant="bare" key={m} data-midi={m} data-black={b || undefined} data-on={on.has(m) || undefined} tabIndex={m === from ? 0 : -1} aria-label={`${pretty(name)}${octave}`} aria-pressed={on.has(m)} style={{ "--at": at }}
            onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); onDown(m); setTimeout(() => now.current.onUp(m), 350); } }}>
            {letters && CODES[m - from] && <i>{letter(CODES[m - from])}</i>}
            {names && !b && <span>{name}{name === "C" ? octave : ""}</span>}
          </Button>
        );
      })}
    </div>
  );
}
/** How many keys fit: two octaves and a bit, or one on a phone. */
export function useKeyCount() {
  const wide = () => (window.innerWidth >= 1000 ? 25 : window.innerWidth >= 640 ? 20 : 13), [n, set] = useState(wide);
  useEffect(() => { const f = () => set(wide()); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return n;
}
