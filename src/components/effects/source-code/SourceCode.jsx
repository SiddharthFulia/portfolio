// The effect of the open source section: a picture scrolls in as source code,
// a bright edge runs down it, and the code turns into the picture. The letters
// are the real text of the shader that draws them.
//
//   <CardPicture id="repos/name" hue={hue}><SourceCode hue={hue} /></CardPicture>
//
// It only ever lies on top: without it (reduced motion, low device tier, no
// WebGL2) the picture is simply there.
import { useEffect, useRef, useState } from "react";
import { getTier } from "../../../lib/perfTier";
import { addSource, warmUp } from "./engine";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || getTier() === "low";

export default function SourceCode({ hue }) {
  const [on] = useState(() => !calm());
  const ref = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    const early = setTimeout(warmUp, 1500);
    const off = addSource(ref.current, hue);
    return () => { clearTimeout(early); off(); };
  }, [on, hue]);
  return on ? <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" /> : null;
}
