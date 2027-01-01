// One quiet line where somebody has just got something: a result copied or
// saved, a game at its end, an algorithm at its last step. How often: when.js.
//
// It stands in room the page has anyway, so nothing moves when it comes or goes.
//   <Line kind="tool" />         its room is there, the line waits for finished(kind)
//   <Line kind="game" ready />   mounted at that very moment
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { onFinished } from "../../lib/finished";
import { Button } from "../ui";
import { Cup, toKofi } from "../Kofi";
import { may, rest, seen } from "./when";
import "./line.css";

const ASKS = {
  tool: "Did it save you some time?",
  game: "Did you enjoy the game?",
  algorithm: "Did it click?",
  model: "Did your model learn something?",
  wish: "Did a tool here help you?",
};
const BUSY = 500; // ms: a finger still busy with the page must not press what has just come
const shown = {}; // kind -> the room it stands in: a game can have two, one line is enough

export default function Line({ kind, ready = false, className = "" }) {
  const room = useRef(null), since = useRef(0);
  const [on, setOn] = useState(() => ready && may(kind));
  const [gone, setGone] = useState(false);

  useEffect(() => (ready ? undefined : onFinished((what, where) => { if (what === kind && (!where || where === room.current) && may(kind)) setOn(true); })), [kind, ready]);

  useLayoutEffect(() => {
    if (!on) return undefined;
    if (shown[kind]) { setOn(false); return undefined; }
    shown[kind] = room.current;
    return () => { delete shown[kind]; };
  }, [on, kind]);

  // It counts as shown after a second in view.
  useEffect(() => {
    if (!on) return undefined;
    since.current = performance.now();
    let t = 0;
    const io = new IntersectionObserver((entries) => { clearTimeout(t); if (entries.at(-1).isIntersecting) t = setTimeout(() => { seen(kind); io.disconnect(); }, 1000); }, { threshold: 0.6 });
    io.observe(room.current);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [on, kind]);

  if (ready && !on) return null;
  const leave = () => { rest(); setGone(true); };
  const close = () => { room.current.focus({ preventScroll: true }); leave(); };
  const settled = (act) => (e) => { if (performance.now() - since.current > BUSY) act(); else e.preventDefault(); };
  const own = (e) => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); }; // not for the game as well
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={room} tabIndex={-1} className={`kofi-spot ${className}`} onKeyDown={own}>
      {on && (
        <p className="kofi-line" data-gone={gone || undefined}>
          <a {...toKofi} onClick={settled(leave)}><Cup size={28} /><span><span>{ASKS[kind]}</span> <b>Buy me a coffee</b></span></a>
          <Button variant="bare" aria-label="Close" onClick={settled(close)}><X size={16} aria-hidden /></Button>
        </p>
      )}
    </div>
  );
}
