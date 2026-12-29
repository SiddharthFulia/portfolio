// For everything else on the page that moves the cards: the 3D view marks
// <html data-fly> while it runs, and until it has landed the cards are its own.
export const inFlight = () => document.documentElement.hasAttribute("data-fly");

// Calls fn(true) on take-off and fn(false) after landing. Returns a stop function.
export function onFlight(fn) {
  let was = inFlight();
  const mo = new MutationObserver(() => {
    const now = inFlight();
    if (now !== was) fn((was = now));
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-fly"] });
  return () => mo.disconnect();
}
