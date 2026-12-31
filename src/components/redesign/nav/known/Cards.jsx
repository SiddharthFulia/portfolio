// What <Known> shows. The pictures are those on the drawers of the menu, the
// number is counted from its lists. Nothing here can be pressed, and nothing
// leaves the header, so it never covers a page.
//
// Wide: the button is the front of a card box. Once the visitor holds still a
// thumb runs along the cards, they stay up a little with the number in front of
// them, and go back in. Pointing at the button lifts the number again.
// Phone: the pictures pass behind the menu button like a film, and the free
// glass beside it says what they were.
import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { COLLECTIONS, EXTRAS, countOf } from "../../../../data/collections";
import { toolRoutes } from "../../../../data/routes";
import { DRAWERS } from "../../../../data/workbench";
import { cardsDue, countCards } from "../../../../lib/workbench";
import { Crop } from "../workbench/pictures";
import "./known.css";

// The same number as in the search field of the menu. Not the length of its list, which grows once somebody searches.
const TOTAL = toolRoutes.length + Object.keys(COLLECTIONS).reduce((n, id) => n + countOf(id), 0) + Object.values(EXTRAS).flat().length;

// One picture of each drawer in turn. Of the large game posters only the first.
const FANS = DRAWERS.map((d) => d.fan).reverse();
const PICTURES = [0, 1, 2].flatMap((i) => FANS.map((fan) => fan[i]).filter((p) => p.card || (p.media && !i)));

const STILL = 1600; // ms without scrolling, pressing or typing before anything moves
const TIMES = { wide: { number: 1750, end: 7200 }, phone: { number: 900, end: 7400 } }; // ms after the start
const TRIES = 3; // when somebody scrolls away before the number is up

const busy = (toggle) => document.hidden || toggle.getBoundingClientRect().top < 0 || toggle.matches(":hover, :focus-visible")
  || document.activeElement?.matches("input, textarea, select, [contenteditable='true']")
  || document.querySelector("[aria-modal='true'], .workshop-open");

/** Is every picture there? Out of sight a browser may put them off, so it is told not to. */
const drawn = (box) => [...box.querySelectorAll("[data-card]")].map((c) => {
  const pic = c.querySelector("img, svg");
  if (pic?.loading === "lazy") pic.loading = "eager";
  return pic && (pic.tagName !== "IMG" || (pic.complete && pic.naturalWidth));
}).every(Boolean);

/** "parked" (loading, out of sight) → "run" → "told" (the number is up) → "gone" */
function useShowing({ toggle, box, times, calm, over }) {
  const [step, setStep] = useState(() => (cardsDue() ? "parked" : "gone"));
  const idle = step === "gone" || over;
  useEffect(() => {
    if (idle) return undefined;
    const timers = [];
    let wait = 0, tries = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const run = () => {
      if (busy(toggle)) { hold(); return; }
      if (!drawn(box.current)) { wait = setTimeout(run, 400); return; }
      const undo = cardsDue() && countCards();
      if (!undo) { setStep("gone"); return; }
      off();
      tries += 1;
      setStep(calm ? "told" : "run");
      later(() => {
        if (toggle.getBoundingClientRect().top >= 0) { setStep("told"); later(() => setStep("gone"), times.end - times.number); return; }
        // the header went away with the page: nobody has seen the number
        undo();
        setStep(tries < TRIES ? "parked" : "gone");
        if (tries < TRIES) on();
      }, calm ? 0 : times.number);
    };
    const hold = () => { clearTimeout(wait); wait = setTimeout(run, STILL); };
    // Scrolling counts for the page alone: a list that scrolls by itself would put it off for ever.
    const signs = [["scroll", false], ["wheel", true], ["touchmove", true], ["pointerdown", true], ["keydown", true]];
    const on = () => { signs.forEach(([s, capture]) => window.addEventListener(s, hold, { passive: true, capture })); hold(); };
    const off = () => { clearTimeout(wait); signs.forEach(([s, capture]) => window.removeEventListener(s, hold, { capture })); };
    on();
    later(() => drawn(box.current), 500);
    return () => { off(); timers.forEach(clearTimeout); };
  }, [idle, toggle, box, times, calm]);
  return over ? "gone" : step;
}

/** Is the button pointed at with a mouse, or reached with the Tab key? */
function usePointed(toggle) {
  const [on, set] = useState(false);
  useEffect(() => {
    const enter = (e) => e.pointerType === "mouse" && set(true);
    const focus = () => toggle.matches(":focus-visible") && set(true);
    const leave = () => set(toggle.matches(":focus-visible"));
    const blur = () => set(false);
    const all = { pointerenter: enter, pointerleave: leave, focus, blur };
    Object.entries(all).forEach(([k, fn]) => toggle.addEventListener(k, fn));
    return () => Object.entries(all).forEach(([k, fn]) => toggle.removeEventListener(k, fn));
  }, [toggle]);
  return on;
}

const RISE = 27; // px above the button that belong to the cards: up to the edge of the window

/** Everything above the button, down to its round shoulders. */
const outline = (w, h) => { const r = h / 2, y = RISE + r; return `path("M0 0H${w}V${y}A${r} ${r} 0 0 0 ${w - r} ${RISE}H${r}A${r} ${r} 0 0 0 0 ${y}Z")`; };

export default function Cards({ phone, toggle, over }) {
  const box = useRef(null);
  const calm = useReducedMotion();
  const step = useShowing({ toggle, box, times: phone ? TIMES.phone : TIMES.wide, calm, over });
  const pointed = usePointed(toggle);
  const [w, h] = useMemo(() => [toggle.offsetWidth, toggle.offsetHeight], [toggle, step]);
  const id = phone ? "bench-holds-phone" : "bench-holds";

  useEffect(() => {
    toggle.setAttribute("aria-describedby", id);
    return () => toggle.removeAttribute("aria-describedby");
  }, [toggle, id]);

  // The pictures stay until they are back in the box.
  const [cards, setCards] = useState(step !== "gone");
  useEffect(() => {
    if (step !== "gone") return undefined;
    const t = setTimeout(() => setCards(false), 400);
    return () => clearTimeout(t);
  }, [step]);

  const pictures = cards && PICTURES.map((p, i) => (
    <span key={i} data-card className="kn-card" style={{ "--i": i, "--at": i / (PICTURES.length - 1) }}><Crop entry={p} className="kn-pic" /></span>
  ));
  return (
    <>
      <span id={id} className="sr-only">{TOTAL} tools, games and demos</span>
      {phone ? (
        <>
          <span ref={box} aria-hidden className="kn-port" data-step={step}><span className="kn-film">{pictures}</span></span>
          <span aria-hidden className="kn-line" data-up={step === "told" || undefined}>
            <b>{TOTAL}</b> <span className="kn-long">tools, games and demos</span><span className="kn-short">things</span> in the menu
          </span>
        </>
      ) : (
        <span ref={box} aria-hidden className="kn-box" data-step={step} style={{ width: w, height: RISE + h / 2, top: -RISE, clipPath: outline(w, h) }}>
          <span className="kn-deck">{pictures}</span>
          <span className="kn-tab" data-up={(!over && (step === "told" || pointed)) || undefined}><b>{TOTAL}</b> inside</span>
        </span>
      )}
    </>
  );
}
