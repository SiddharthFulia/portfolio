// The pinned stage: chapters stacked in one frame, each wiping over the last,
// with a timeline rail underneath that names every role and jumps to it.
import { useLayoutEffect, useRef } from "react";
import { Button } from "../../ui";
import { useLenis } from "../../redesign/motion/SmoothScroll";
import Chapter from "./Chapter";
import useChapterWipe from "./useChapterWipe";

export default function ChapterStage({ items, header, onTooTall }) {
  const trackRef = useRef(null);
  const pinRef = useRef(null);
  const stageRef = useRef(null);
  const railRef = useRef(null);
  const lenis = useLenis();
  const { active, scrollFor } = useChapterWipe({ enabled: true, count: items.length, trackRef, pinRef, stageRef, railRef });

  // Very large text can make a chapter taller than the screen. A pinned stage
  // would cut it off, so hand over to the plain list instead.
  useLayoutEffect(() => {
    const check = () => {
      if (stageRef.current.offsetHeight + railRef.current.offsetHeight > window.innerHeight - 60) onTooTall();
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [onTooTall]);

  const jump = (k) => {
    const top = scrollFor(k);
    if (lenis) lenis.scrollTo(top);
    else window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <div ref={trackRef}>
      <div ref={pinRef} className="cr-pin">
        {header}
        <div ref={stageRef} className="cr-stage">
          {items.map((it, i) => <Chapter key={it.org} item={it} index={i} />)}
        </div>
        <nav ref={railRef} aria-label="Roles" className="cr-rail" style={{ "--n": items.length }}>
          {items.map((it, i) => (
            <Button
              key={it.org}
              variant="subtle"
              className="cr-stop"
              style={{ "--hue": it.hue }}
              aria-current={active === i ? "step" : undefined}
              onClick={() => jump(i)}
            >
              <span aria-hidden className="cr-line"><span data-fill /></span>
              <span className="cr-stop-org">{it.org}</span>
              <span className="cr-stop-period">{it.period}</span>
            </Button>
          ))}
        </nav>
      </div>
    </div>
  );
}
