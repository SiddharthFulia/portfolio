// The plan beside the form: a card of this page, drawn before it exists. Ink runs
// round it while somebody writes, the shelf pours its colour in, and the picture
// is drawn stroke by stroke. Only a picture: the form says everything in words.
import { forwardRef, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { play } from "../../components/redesign/motion";
import { COUNTS } from "../../data/counts";
import { categoryAt } from "../categories";
import { nameOf, pictureOf } from "./words";

const ENOUGH = 44; // characters until the outline is closed

/** An icon that is drawn one stroke after the other, again when it changes. */
function Glyph({ Icon, pace = 1, ...rest }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    let at = 0;
    for (const el of box.current.querySelectorAll("path, line, circle, rect, polyline, polygon, ellipse")) {
      const length = el.getTotalLength?.() || 0;
      if (!length) continue;
      const duration = Math.min(420, 90 + length * 14) * pace;
      play(el, [{ strokeDasharray: `${length} ${length + 4}`, strokeDashoffset: length, opacity: 0 }, { opacity: 1, offset: 0.02 }, { strokeDasharray: `${length} ${length + 4}`, strokeDashoffset: 0, opacity: 1 }], { duration, delay: at, easing: "cubic-bezier(0.5, 0, 0.3, 1)", id: "draw" });
      at += duration * 0.62;
    }
  }, [Icon, pace]);
  return <g ref={box}><Icon {...rest} /></g>;
}

const Words = ({ text }) => text.split(/\s+/).filter(Boolean).map((w, i) => <span key={i} className="ws-word">{w} </span>);

const SETTLE = 200; // ms: the window comes first, then the pen

// How the empty plan is drawn when the window opens: guides, card, detail, measures.
function drawPlan(root) {
  const each = (sel, step, from, frames, options) => root.querySelectorAll(sel).forEach((el, i) => play(el, frames(el), { delay: SETTLE + from + i * step, id: "plan", ...options }));
  const grow = (el) => [{ scale: el.dataset.way === "x" ? "0 1" : "1 0" }, { scale: "1 1" }];
  each(".ws-guide", 90, 0, grow, { duration: 800 });
  each(".ws-edge", 0, 320, () => [{ clipPath: "inset(-4px 100% -4px -4px)" }, { clipPath: "inset(-4px -4px -4px -4px)" }], { duration: 700 });
  each(".ws-detail > :is(circle, path)", 130, 480, (el) => { const l = el.getTotalLength(); return [{ strokeDasharray: `${l} ${l}`, strokeDashoffset: l }, { strokeDasharray: `${l} ${l}`, strokeDashoffset: 0 }]; }, { duration: 620, easing: "cubic-bezier(0.5, 0, 0.2, 1)" });
  each(".ws-size", 120, 860, () => [{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], { duration: 420 });
  each(".ws-title", 0, 1000, () => [{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 420 });
}

const Plan = forwardRef(function Plan({ text, settled, match, shelf, narrow, sentAt }, card) {
  const sheet = useRef(null);
  const wide = useRef(null), high = useRef(null);
  const live = useDeferredValue(text).trim();
  const Icon = useMemo(() => pictureOf(settled, shelf, match), [settled, shelf, match]);
  const name = nameOf(live, narrow ? 24 : 30);
  const at = categoryAt(shelf);
  const before = useRef([undefined, undefined]); // the colour now and the one under it
  if (before.current[0] !== at) before.current = [at, before.current[0]];
  const fill = (c) => (c ? `color-mix(in srgb, ${c.hue} 17%, var(--surface-1))` : "var(--surface-1)");

  useEffect(() => drawPlan(sheet.current), []);
  useEffect(() => {
    const el = card.current;
    const sizes = new ResizeObserver(() => { wide.current.textContent = Math.round(el.offsetWidth); high.current.textContent = Math.round(el.offsetHeight); });
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [card]);

  return (
    <div ref={sheet} aria-hidden className="ws-sheet" data-sent={!!sentAt || undefined} style={{ "--hue": at?.hue ?? "var(--accent)" }}>
      <div className="ws-plan" style={{ "--ink": sentAt ? 0 : Math.min(1, live.length / ENOUGH) }}>
        <i className="ws-guide" data-way="x" /><i className="ws-guide" data-way="x" data-far /><i className="ws-guide" data-way="y" /><i className="ws-guide" data-way="y" data-far />
        <svg className="ws-detail">
          <circle cx="44" cy="44" r="34" /><path d="M10.2 40.1L28.5-118.3" /><path d="M72.4 62.7L160.1-70.4" /><circle cx="100" cy="-110" r="72" />
          <path d="M16-110H184M100-194V-26" className="ws-axis" />
          {Icon && <Glyph Icon={Icon} pace={2.1} x="52" y="-158" width="96" height="96" strokeWidth="0.6" />}
          <text x="186" y="-150">Icon 4 : 1</text>
        </svg>
        <div ref={card} className="ws-card">
          <span className="ws-fill"><i style={{ background: fill(before.current[1]) }} /><i key={shelf} className="ws-pour" style={{ background: fill(at) }} /></span>
          <svg className="ws-edge"><rect className="ws-dash" width="100%" height="100%" rx="20" /><rect className="ws-ink" width="100%" height="100%" rx="20" pathLength="100" /></svg>
          <span className="ws-icon" data-on={!!Icon || undefined}><svg viewBox="0 0 52 52">{Icon ? <Glyph Icon={Icon} x="14" y="14" width="24" height="24" strokeWidth="1.75" /> : <path d="M1 1l50 50M51 1L1 51" />}</svg></span>
          <span className="ws-lines">
            <span className="ws-name" data-on={!!name || undefined}><Words text={name} /></span>
            <span className="ws-about"><Words text={live.slice(0, 150)} /></span>
          </span>
        </div>
        <span className="ws-size" data-way="x"><b ref={wide} /></span>
        <span className="ws-size" data-way="y"><b ref={high} /></span>
        {sentAt && <span className="ws-stamp">On its way<small>{sentAt}</small></span>}
      </div>
      <p className="ws-title"><span>Tool {COUNTS.tools + 1}</span><span key={shelf} className="ws-word">{at?.label ?? "Any shelf"}</span></p>
    </div>
  );
});

export default Plan;
