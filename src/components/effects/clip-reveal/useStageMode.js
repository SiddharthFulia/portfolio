// Which version of the timeline to show:
//   "stage" pinned stage, one chapter wiping over the last (roomy screens)
//   "cards" chapters in normal flow, each opening once (phones, short windows)
//   "calm"  the same chapters, no motion (reduced motion, low-power devices)
import { useEffect, useState } from "react";

const ROOMY = "(min-width: 900px) and (min-height: 600px)";
const REDUCE = "(prefers-reduced-motion: reduce)";

// The pinned stage needs body to stop being a scroll box (see clip-reveal.css).
const canPin = () =>
  typeof CSS !== "undefined" && CSS.supports?.("overflow", "clip") && CSS.supports?.("selector(:has(a))");

const pick = () => {
  if (typeof window === "undefined") return "calm";
  if (matchMedia(REDUCE).matches || document.documentElement.dataset.tier === "low") return "calm";
  return matchMedia(ROOMY).matches && canPin() ? "stage" : "cards";
};

export default function useStageMode(sectionRef) {
  const [mode, setMode] = useState(pick);

  useEffect(() => {
    const update = () => setMode(pick());
    const queries = [ROOMY, REDUCE].map((q) => matchMedia(q));
    queries.forEach((q) => q.addEventListener("change", update));

    // The frame monitor can lower the tier at any time. Swap only while the
    // section is still below the screen, so the page never jumps under someone.
    const tier = new MutationObserver(() => {
      const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
      if (top > window.innerHeight) update();
    });
    tier.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tier"] });

    return () => {
      queries.forEach((q) => q.removeEventListener("change", update));
      tier.disconnect();
    };
  }, [sectionRef]);

  return [mode, setMode];
}
