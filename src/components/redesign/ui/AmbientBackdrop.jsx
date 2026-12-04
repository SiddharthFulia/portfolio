// AmbientBackdrop — 2-3 slow, blurred gradient blobs behind a page.
// Theme-aware (reads the category hues / accent via CSS vars), sits in
// its own stacking layer, never intercepts pointer events, and pauses
// its drift when the tab is hidden (CSS animations auto-pause is not
// guaranteed cross-browser, so we toggle play-state on visibilitychange).
//
// <AmbientBackdrop hues={["var(--accent)", "var(--cat-sim)"]} />
import { useEffect, useRef } from "react";

const BLOB_POSITIONS = [
  { top: "-10%", left: "-8%", size: "46vw", delay: "0s", duration: "26s" },
  { top: "35%", right: "-12%", size: "40vw", delay: "-9s", duration: "32s" },
  { bottom: "-14%", left: "22%", size: "38vw", delay: "-18s", duration: "29s" },
];

export default function AmbientBackdrop({ hues = ["var(--accent)", "var(--rose)", "var(--fuchsia)"], className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onVis = () => {
      const state = document.hidden ? "paused" : "running";
      el.querySelectorAll("[data-blob]").forEach((b) => { b.style.animationPlayState = state; });
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {BLOB_POSITIONS.slice(0, hues.length).map((pos, i) => (
        <span
          key={i}
          data-blob
          className="absolute rounded-full ambient-blob"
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
