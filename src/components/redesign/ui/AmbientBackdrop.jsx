// AmbientBackdrop — slow gradient blobs behind a page, drawn by the
// shared WebGL ambient canvas (one fixed canvas for the whole app, see
// lib/ambientCanvas.js). This component just registers its container
// rect + hues. When WebGL is unavailable / tier is low / reduced motion,
// it falls back to the original DOM gradient spans (same look, CSS
// drift animation, paused via tokens.css while scrolling or hidden).
//
// <AmbientBackdrop hues={["var(--accent)", "var(--cat-sim)"]} />
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ambientFallbackStore, registerAmbientField } from "../../../lib/ambientCanvas";

const BLOB_POSITIONS = [
  { top: "-10%", left: "-8%", size: "46vw", delay: "0s", duration: "26s" },
  { top: "35%", right: "-12%", size: "40vw", delay: "-9s", duration: "32s" },
  { bottom: "-14%", left: "22%", size: "38vw", delay: "-18s", duration: "29s" },
];

export default function AmbientBackdrop({ hues = ["var(--accent)", "var(--rose)", "var(--fuchsia)"], className = "" }) {
  const ref = useRef(null);
  const fallback = useSyncExternalStore(ambientFallbackStore.subscribe, ambientFallbackStore.get, () => true);
  const huesKey = hues.join(",");

  useEffect(() => {
    if (fallback || !ref.current) return;
    return registerAmbientField(ref.current, hues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallback, huesKey]);

  // The blobs stand at a percentage of the page, so they move when it grows. The browser must not
  // hold on to one of them: it would scroll along and carry away what somebody is looking at.
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {fallback && BLOB_POSITIONS.slice(0, hues.length).map((pos, i) => (
        <span
          key={i}
          data-blob
          className="absolute rounded-full ambient-blob [overflow-anchor:none]"
          style={{
            ...pos,
            width: pos.size,
            height: pos.size,
            background: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${hues[i]} var(--ambient-strength, 10%), transparent), transparent 70%)`,
            animationDelay: pos.delay,
            animationDuration: pos.duration,
          }}
        />
      ))}
    </div>
  );
}
