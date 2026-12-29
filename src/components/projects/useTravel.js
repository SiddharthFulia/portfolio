// Cards that travel when the filter changes. Everything marked data-travel
// glides from where it was on screen to its new place; what leaves goes first
// and quickly; what is new comes in from the side the choice moved to.
//
// The page is already in its new state from the first frame: only transforms
// and opacity run on top, so any click works at once, and a second change picks
// the cards up wherever they happen to be.
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { inFlight, onFlight } from "../effects/flythrough/inFlight";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const GO = 680;
const LEAVE = 170;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const onScreen = (r) => r.bottom > 0 && r.top < window.innerHeight;

export function useTravel({ stageRef, ghostsRef, layoutKey }) {
  const before = useRef(null);
  const runs = useRef([]);

  const stop = useCallback(() => {
    runs.current.forEach((a) => a.cancel());
    runs.current = [];
    ghostsRef.current?.replaceChildren();
  }, [ghostsRef]);

  // Call right before the change. `way` is 1 when the choice moves right.
  const leave = useCallback((way) => {
    const stage = stageRef.current;
    before.current = null;
    if (!stage || calm() || inFlight()) return;
    // Sections below the fold take their real height now, not halfway through.
    stage.classList.add("fly-warm");
    const seen = new Map();
    stage.querySelectorAll("[data-travel]").forEach((el) => {
      seen.set(el.dataset.travel, { el, box: el.getBoundingClientRect(), fade: getComputedStyle(el).opacity });
    });
    before.current = { seen, way };
  }, [stageRef]);

  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    const stage = stageRef.current;
    if (!was || !stage) return;
    stop();

    const H = window.innerHeight;
    const move = (el, frames, opts) => {
      const a = el.animate(frames, { easing: EASE, fill: "backwards", ...opts });
      runs.current.push(a);
      return a;
    };

    const now = [...stage.querySelectorAll("[data-travel]")].map((el) => ({ el, name: el.dataset.travel, box: el.getBoundingClientRect() }));
    // Cards from far below set off just under the screen, still in their rows.
    const rising = now.filter(({ name, box }) => was.seen.has(name) && was.seen.get(name).box.top >= H && onScreen(box));
    const rise = H + 24 - Math.min(...rising.map(({ box }) => box.top));

    let turn = 0;
    for (const { el, name, box } of now) {
      const old = was.seen.get(name);
      was.seen.delete(name);
      if (old) {
        if (!onScreen(old.box) && !onScreen(box)) continue;
        const x = old.box.left - box.left;
        const y = old.box.top >= H ? Math.min(old.box.top - box.top, rise) : old.box.top - box.top;
        if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
        const from = { transform: `translate(${x}px, ${y}px)` };
        if (old.fade < 1) from.opacity = old.fade;
        move(el, [from, { transform: "none", ...(old.fade < 1 && { opacity: 1 }) }], { duration: GO, delay: turn++ * 14 });
      } else if (onScreen(box)) {
        move(el, [{ transform: `translate(${was.way * 44}px, 10px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, delay: 40 + turn++ * 26 });
      }
    }

    // React is done with these nodes; they fade out where they stood.
    const layer = ghostsRef.current;
    const at = layer.getBoundingClientRect();
    was.seen.forEach(({ el, box, fade }) => {
      if (!onScreen(box) || el.isConnected) return;
      el.querySelectorAll("[data-fly]").forEach((n) => n.removeAttribute("data-fly"));
      ["data-fly", "data-travel", "id"].forEach((n) => el.removeAttribute(n));
      Object.assign(el.style, { position: "absolute", left: `${box.left - at.left}px`, top: `${box.top - at.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: 0 });
      layer.append(el);
      move(el, [{ opacity: fade, transform: "none" }, { opacity: 0, transform: `translateX(${was.way * -14}px) scale(0.985)` }], { duration: LEAVE, easing: "ease-out", fill: "both" })
        .finished.then(() => el.remove(), () => {});
    });
  }, [layoutKey, stageRef, ghostsRef, stop]);

  useEffect(() => {
    const off = onFlight((up) => { if (up) stop(); });
    return () => { off(); stop(); };
  }, [stop]);

  return leave;
}
