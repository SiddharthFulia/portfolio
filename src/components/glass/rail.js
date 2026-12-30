// The glass of a CategoryRail, on the header's springs: the marker on the
// choice, a quieter lens under the pointer and the light along the bar.
// Looks in redesign/ui/category-rail.css.
import { drop, followWords } from "./lens";

const move = (el, x) => { el.style.transform = `translateX(${x}px)`; };

function capsule(el) {
  const top = el.querySelectorAll("[data-follow]"), low = el.querySelector("[data-against]");
  const draw = ({ a, b, y, high, wide, tall, light, seen }) => {
    el.style.width = `${b - a}px`;
    el.style.height = `${high}px`;
    el.style.transform = `translate(${a}px, ${y - high / 2}px) scale(${wide}, ${tall})`;
    el.style.opacity = seen;
    top.forEach((i) => move(i, light - a));
    move(low, b - light);
  };
  return drop(draw, (yes) => el.toggleAttribute("data-on", yes));
}

/** bar: the whole control. Inside it .rail-glass, and in the row that holds the
    options .rail-marker and .rail-hover. */
export function attachRail(bar, row) {
  const glass = bar.querySelector(".rail-glass");
  const top = glass.querySelectorAll("[data-follow]"), low = glass.querySelector("[data-against]");
  const marker = capsule(row.querySelector(".rail-marker"));
  const hover = capsule(row.querySelector(".rail-hover"));
  let chosen = null, at = null, over = false;

  const spot = (el) => ({ l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth, y: el.offsetTop + el.offsetHeight / 2, h: el.offsetHeight });
  const words = followWords(row, hover, (el) => {
    const box = spot(el);
    return { ...box, from: el.getBoundingClientRect().left - box.l };
  }, (el) => el === chosen);

  // At rest the light stands over the choice, with a mouse it goes along.
  const lamp = (x) => { top.forEach((i) => move(i, x)); move(low, bar.clientWidth - x); };
  const home = () => lamp(at ? (at.l + at.r) / 2 - row.scrollLeft : bar.clientWidth * 0.3);
  const onMove = (e) => {
    if (e.pointerType === "touch") return;
    const x = e.clientX - bar.getBoundingClientRect().left;
    over = true;
    lamp(x);
    if (at) marker.shine(e.target.closest?.(".rail-option") === chosen ? x + row.scrollLeft : null);
  };
  const onLeave = () => { over = false; home(); if (at) marker.shine(null); };
  const onScroll = () => { if (!over) home(); };
  const onDown = (e) => { if (at && e.pointerType !== "touch" && !marker.calm.matches && chosen.contains(e.target)) marker.press(true); };
  const onUp = () => { if (at) marker.press(false); };
  bar.addEventListener("pointermove", onMove, { passive: true });
  bar.addEventListener("pointerleave", onLeave);
  bar.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  row.addEventListener("scroll", onScroll, { passive: true });

  return {
    /** Puts the marker on an option, or takes it away. Called again for the
        same place it changes nothing, so a glide on its way there goes on. */
    place(el, glide) {
      const to = el && spot(el);
      const same = el === chosen && (!to || ["l", "r", "y", "h"].every((k) => to[k] === at[k]));
      chosen = el;
      if (same) return;
      at = to;
      const { moving } = marker; // on its way: it goes on to the new place
      if (at) { marker.aim(at); if (!glide && !moving) marker.settle(); } else marker.leave();
      words.check();
      if (!over) home();
    },
    stop() {
      words.stop();
      hover.stop();
      marker.stop();
      bar.removeEventListener("pointermove", onMove);
      bar.removeEventListener("pointerleave", onLeave);
      bar.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      row.removeEventListener("scroll", onScroll);
    },
  };
}
