// The light on the glass header stands where the pointer is and answers from the
// other side along the lower edge. That it also slides while the page scrolls is
// done in glass.css, off the main thread: a write per scrolled frame costs more
// than all of the glass.
import { follow, pointer, wake } from "../../lib/pointer";

export function attachSlabLight(slab) {
  const body = slab.firstElementChild;
  const top = slab.querySelectorAll("[data-follow]"), low = slab.querySelector("[data-against]");
  let left = 0, width = 0, x = null, lag = 0.4; // it glides in when the page opens
  const stop = follow((dt) => {
    if (!width || "away" in slab.dataset) return false;
    const to = pointer.here && !pointer.touch ? Math.min(width, Math.max(0, pointer.x - left)) : width * 0.3;
    if (x === to) return false;
    x ??= width;
    x += (to - x) * (1 - Math.exp(-dt / lag));
    lag = Math.max(0.1, lag - dt * 0.3);
    if (Math.abs(to - x) < 0.5) x = to;
    for (const el of top) el.style.transform = `translate3d(${x}px,0,0)`;
    low.style.transform = `translate3d(${width - x}px,0,0)`;
    return x !== to;
  });
  const sizes = new ResizeObserver(() => { ({ left, width } = body.getBoundingClientRect()); wake(); });
  sizes.observe(body);
  return () => { stop(); sizes.disconnect(); };
}
