// Keeps a sticky row (.rail-dock in category-rail.css) right under the header,
// which hides on the way down and comes back on the way up (Navbar.jsx).
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

// A new list that begins right under its row is a jump up the page, but nobody
// scrolled: the header stays as it is, there or away, and so the row does too.
let jumped = { y: NaN, at: 0 };
export const isJump = (y) => Math.abs(y - jumped.y) < 2 && performance.now() - jumped.at < 2000; // a slow phone reports it late
export function jumpTo(top, lenis) {
  lenis?.reset(); // a glide that is still going would carry on from the old place
  window.scrollTo({ top, behavior: "instant" });
  jumped = { y: window.scrollY, at: performance.now() };
}

/** Where a sticky row stands once it is stuck, from the top of the window. Not
    its place right now: the end of a list that got shorter pushes it out. */
export const stuckAt = (dock) => parseFloat(getComputedStyle(dock).top) || 0;

/** `onScroll(y, away)` runs whenever the page has moved, with the row in its
    new place; away: the header is hidden. Returns a function that ends it. */
export function underHeader(dock, onScroll) {
  let last = window.scrollY, away = false;
  const move = () => {
    const y = window.scrollY;
    if (y !== last && !isJump(y)) away = y > last && y > 160; // as in Navbar.jsx
    last = y;
    if (dock.hasAttribute("data-below-nav") === away) {
      const was = dock.getBoundingClientRect().top;
      dock.toggleAttribute("data-below-nav", !away);
      const shift = was - dock.getBoundingClientRect().top;
      if (shift && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        dock.firstChild.animate({ transform: [`translateY(${shift}px)`, "none"] }, { duration: 450, easing: EASE });
    }
    onScroll?.(y, away);
  };
  move();
  window.addEventListener("scroll", move, { passive: true });
  return () => window.removeEventListener("scroll", move);
}
