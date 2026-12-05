// Thin gradient bar at the very top showing read progress. Drop into the layout once.
// Uses CSS scroll-driven animation (animation-timeline: scroll(root), see
// .sd-progress in tokens.css) when supported — zero JS per scroll frame.
// Falls back to the framer-motion spring version elsewhere.
import { motion, useScroll, useSpring } from "framer-motion";

const supportsScrollTimeline = (() => {
  try {
    return typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll(root)");
  } catch {
    return false;
  }
})();

export default function ScrollProgress() {
  if (supportsScrollTimeline) {
    return (
      <div
        aria-hidden
        className="sd-progress fixed inset-x-0 top-0 z-[60] h-[2px] origin-left"
        style={{ background: "var(--grad)" }}
      />
    );
  }
  return <ScrollProgressJS />;
}

function ScrollProgressJS() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX, background: "var(--grad)" }}
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left"
    />
  );
}
