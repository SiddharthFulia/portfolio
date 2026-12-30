// The glass lens that glides along a row of links: movement in lens.js, looks
// in styles/glass.css.
//
// It sits beside the glass bar, never inside it. A surface with its own
// backdrop-filter hides the page from any backdrop-filter within it, so a lens
// in there would have nothing to bend.
import { useEffect, useRef } from "react";
import { attachLens, attachRimLight } from "./lens";

/** One capsule in two halves, moved by inHalves in lens.js. */
export const Capsule = () => <span className="lens-move"><Half /><Half /></span>;

const Half = () => (
  <span className="lens-half">
    <span className="lens-body">
      <i className="lens-glow" data-follow />
      <span className="lens-rim">
        <i data-follow />
        <b data-against />
      </span>
    </span>
  </span>
);

/** `row`: ref of the element that holds the links; the lens's parent if left out.
    `soft`: the quieter lens of a secondary row, drawn under the words. */
export default function GlassLens({ row, soft = false }) {
  const ref = useRef(null);
  useEffect(
    () => attachLens(ref.current, row?.current ?? ref.current.parentElement, soft ? { height: 34, reach: 0 } : { height: 46, reach: 4, warm: true }),
    [row, soft],
  );
  return (
    <span ref={ref} aria-hidden className={soft ? "lens lens-soft" : "lens"}>
      <Capsule />
    </span>
  );
}

/** The rim of one glass button. Goes last inside an element with .glass-btn. */
export const GlassEdge = () => <span aria-hidden className="glass-edge"><i /></span>;

export function useRimLight(ref) {
  useEffect(() => attachRimLight(ref.current), [ref]);
}
