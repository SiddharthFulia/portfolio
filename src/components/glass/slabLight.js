// The light on the glass header. It stands where the pointer is, slides on as
// the page scrolls, and answers from the other side along the lower edge.
// Writes transforms only.
import { follow, pointer, wake } from "../../lib/pointer";

const SWAY = 0.22;     // of the bar's width, to each side while scrolling
const PER_TURN = 1500; // px of scrolling for one sway there and back

export function attachSlabLight(slab) {
  const top = slab.querySelectorAll("[data-follow]"), low = slab.querySelector("[data-against]");
  const body = slab.firstElementChild;
  let left = 0, width = 1, x = null, lag = 0.5; // it glides in when the page opens
  const sizes = new ResizeObserver(() => { ({ left, width } = body.getBoundingClientRect()); wake(); });
  sizes.observe(body);

  const stop = follow((dt) => {
    const base = pointer.here && !pointer.touch ? pointer.x - left : width * 0.3;
    const sway = Math.sin((window.scrollY / PER_TURN) * 2 * Math.PI) * width * SWAY;
    const to = Math.min(width, Math.max(0, base + sway));
    x ??= width;
    x += (to - x) * (1 - Math.exp(-dt / lag));
    if (Math.abs(to - x) < 0.3) { x = to; lag = 0.12; }
    for (const el of top) el.style.transform = `translate3d(${x}px,0,0)`;
    low.style.transform = `translate3d(${width - x}px,0,0)`;
    return x !== to;
  });
  return () => { stop(); sizes.disconnect(); };
}
