// Where a page starts: at the top, at its "#section", or, after Back, Forward
// and a reload, where it was left.
//
// The browser can't do the last one here: most pages arrive a moment after the
// address, and until then the document is too short. It would stop at the footer
// and hold on to it while the page grows above.
//
// A page can be longer above than it was: a visit to a game adds a row on top of
// /codex. So of the things marked `data-stay="<name>"` one is held in place, the
// one that was pressed or else the one in the middle, and not the number.
//
// "/" keeps its own place (effects/landing/useReturnPlace.js).
import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORE = "sid-places";
const MOST = 40;
const SETTLE_MS = 1200; // how long a page is kept in place while it fills up
const WAIT_MS = 8000; // for a page that is still being fetched
const INPUTS = ["wheel", "touchstart", "keydown", "pointerdown"];

const read = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || []; } catch { return []; } };
const write = (key, place) => { try { sessionStorage.setItem(STORE, JSON.stringify([...read().filter(([k]) => k !== key), [key, place]].slice(-MOST))); } catch { /* private mode */ } };

// Opening a page by hand is no return, even in a tab that has seen it before.
let went = false;
window.addEventListener("popstate", () => { went = true; }, true);
export const returning = () => went || performance.getEntriesByType("navigation")[0]?.type !== "navigate";

const placeOf = (key) => (returning() ? read().find(([k]) => k === key)?.[1] : null) || [];
/** How far down somebody is brought back to in this entry of the history. */
export const backTo = (key) => placeOf(key)[1] || 0;
/** The `data-stay` name that is held there. A page that draws its parts late draws this one at once. */
export const heldIn = (key) => placeOf(key)[2]?.[0];

/** A page can know better where it stands: inside `data-own-place` it puts itself in place. */
const standsItself = (top) => { const own = document.querySelector("[data-own-place]"); return !!own && top < own.getBoundingClientRect().bottom + window.scrollY - window.innerHeight; };
/** How far down the page it stands. Not by its box on the screen: a card that is just arriving is still some pixels below its place. */
const downTo = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
/** [name, how far down the page] of the thing to hold, seen from a press or from the page. */
const heldBy = (press) => {
  const seen = (el) => { const { top, bottom } = el.getBoundingClientRect(); return bottom > 0 && top < window.innerHeight ? [el.dataset.stay, downTo(el), Math.abs(top + bottom - window.innerHeight)] : null; };
  const pressed = press?.closest?.("[data-stay]");
  const all = pressed ? [seen(pressed)] : [...document.querySelectorAll("[data-stay]")].map(seen);
  return all.filter(Boolean).sort((a, b) => a[2] - b[2])[0]?.slice(0, 2) ?? null;
};
const heldAt = ([name, below]) => { const el = document.querySelector(`[data-stay="${CSS.escape(name)}"]`); return el && downTo(el) - below; };
const tallEnough = (top) => !document.querySelector("[data-page-boot]") && document.documentElement.scrollHeight - window.innerHeight >= top - 1;

export default function usePlace(lenis) {
  const { key, pathname, search, hash } = useLocation();
  const kind = useNavigationType();
  const lenisRef = useRef(lenis);
  lenisRef.current = lenis;
  const seen = useRef(null); // { pathname } of the page on show
  const y = useRef(0);
  const hold = useRef(() => {});
  const held = useRef(null); // what heldBy() said just before the page was left

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    const note = () => { y.current = window.scrollY; };
    // The scroll event comes with the next picture, and a busy page may draw none before the press.
    const mark = (e) => { note(); held.current = heldBy(e.type === "click" ? e.target : null); };
    window.addEventListener("scroll", note, { passive: true });
    window.addEventListener("click", mark, true);
    window.addEventListener("popstate", mark, true);
    return () => { window.removeEventListener("scroll", note); window.removeEventListener("click", mark, true); window.removeEventListener("popstate", mark, true); };
  }, []);

  useLayoutEffect(() => {
    const address = pathname + search + hash;
    const samePage = seen.current === pathname;
    seen.current = pathname;
    const leave = () => {
      const [name, down] = held.current ?? [];
      if (pathname !== "/") write(key, [address, Math.round(y.current), name && [name, Math.round(down - y.current)]]);
      held.current = null;
    };
    const hide = () => { y.current = window.scrollY; held.current = heldBy(); leave(); };
    window.addEventListener("pagehide", hide);
    // A page that only tidies its own address keeps the place it is being brought to
    if (!(samePage && kind === "REPLACE")) hold.current();

    const moveTo = (top) => { lenisRef.current?.reset(); window.scrollTo({ top, behavior: "instant" }); y.current = window.scrollY; };
    const [was, left, thing] = kind === "POP" ? placeOf(key) : [];
    const id = hash && decodeURIComponent(hash.slice(1));

    if (pathname === "/") { if (kind !== "POP" && !hash && !samePage) moveTo(0); }
    else {
      // Where to, or null as long as the page isn't there yet
      const goal = was === address
        ? () => (!tallEnough(left) ? null : standsItself(left) ? window.scrollY : (thing && heldAt(thing)) ?? left)
        : id && !samePage
          ? () => { const el = document.getElementById(id); return el && el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0); }
          : null;
      if (!samePage) moveTo(0);
      if (goal) {
        let there = false, timer;
        const place = () => {
          const top = goal();
          if (top == null) return;
          if (Math.abs(window.scrollY - top) > 1) { moveTo(top); lenisRef.current?.resize(); }
          if (!there) { there = true; clearTimeout(timer); timer = setTimeout(stop, SETTLE_MS); }
        };
        const sizes = new ResizeObserver(place);
        const stop = () => { clearTimeout(timer); sizes.disconnect(); INPUTS.forEach((t) => window.removeEventListener(t, stop, true)); };
        INPUTS.forEach((t) => window.addEventListener(t, stop, { capture: true, passive: true }));
        timer = setTimeout(stop, WAIT_MS);
        hold.current = stop;
        sizes.observe(document.body);
        place();
      }
    }
    return () => { window.removeEventListener("pagehide", hide); leave(); };
    // Once per entry of the history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, pathname]);
}
