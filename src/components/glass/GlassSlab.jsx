// The header as a slab of thick clear glass: what scrolls under it is bent at
// the rim, and a light slides along that rim with the pointer and with the page.
// Looks in styles/glass.css, the bend in bend.js.
//
// Goes right before the bar, inside a box of the bar's size. It can't be inside
// the bar: that has a name for page transitions, and nothing within such an
// element sees the page behind it. Where the browser can't bend a backdrop this
// draws nothing and the bar keeps its frosted glass.
import { useEffect, useRef, useState } from "react";
import { afterPaint } from "../effects/afterPaint";
import { SLAB_BEND, SLAB_BLEED, canBend, drawSlab } from "./bend";
import BendFilter from "./BendFilter";
import { attachSlabLight } from "./slabLight";

/** `away`: the header is out of the window, so its light can rest. */
export default function GlassSlab({ bar, away }) {
  const ref = useRef(null);
  const [glass, setGlass] = useState(null); // { map, width, height }, for the bar's real size

  useEffect(() => {
    if (!canBend()) return undefined;
    let size = "";
    const watch = new ResizeObserver(() => {
      if (!bar.current) return; // the header has just left the page
      const width = bar.current.offsetWidth, height = bar.current.offsetHeight;
      if (size === (size = `${width} ${height}`)) return;
      setGlass({ map: drawSlab(width, height), width, height });
    });
    const cancel = afterPaint(() => watch.observe(bar.current));
    return () => { cancel(); watch.disconnect(); };
  }, [bar]);

  const on = !!glass;
  useEffect(() => (on ? attachSlabLight(ref.current) : undefined), [on]);

  if (!glass) return null;
  return (
    <>
      <BendFilter id="slab-bend" map={glass.map} width={glass.width + 2 * SLAB_BLEED} height={glass.height + 2 * SLAB_BLEED} shift={SLAB_BEND} />
      <div ref={ref} aria-hidden data-away={away || undefined} className="slab">
        <span className="slab-body">
          <span className="slab-sway"><i data-follow /></span>
          <span className="slab-rim">
            <span className="slab-sway"><i data-follow /></span>
            <span className="slab-sway"><b data-against /></span>
          </span>
        </span>
      </div>
    </>
  );
}
