// CategoryRail for a long page: each option is a link that jumps to its
// section. The row stays in reach under the header while the sections scroll
// by, and its marker shows which one you are in.
//
//   <SectionRail label="Jump to a category" unit={["game", "games"]}
//     sections={[{ id: "codex-arcade", label: "Arcade", count: 5, hue: "…" }]} />
//
// Put it beside the sections, in the same parent: it sticks inside that.
import { useEffect, useRef, useState } from "react";
import CategoryRail from "./CategoryRail";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const GAP = 26; // between the row and the heading it lands on

export default function SectionRail({ sections, className = "", ...rail }) {
  const dock = useRef(null);
  const [here, setHere] = useState(null);
  const seen = useRef(null);  // the section on the reading line
  const held = useRef(null);  // where the last jump landed: its link stays marked until you scroll on
  const away = useRef(false); // the header hides on the way down and returns on the way up
  const ids = sections.filter((s) => s.count !== 0).map((s) => s.id).join(" ");

  useEffect(() => {
    const el = dock.current;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== last) away.current = y > last && y > 160; // as in Navbar.jsx
      last = y;
      if (el.hasAttribute("data-below-nav") === away.current) {
        const was = el.getBoundingClientRect().top;
        el.toggleAttribute("data-below-nav", !away.current);
        const shift = was - el.getBoundingClientRect().top;
        if (shift && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          el.firstChild.animate({ transform: [`translateY(${shift}px)`, "none"] }, { duration: 450, easing: EASE });
      }
      el.toggleAttribute("data-stuck", el.getBoundingClientRect().top <= parseFloat(getComputedStyle(el).top) + 0.5);
      if (held.current !== null && Math.abs(y - held.current) > 40) {
        held.current = null;
        setHere(seen.current);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const els = ids.split(" ").map((id) => document.getElementById(id)).filter(Boolean);
    const bar = dock.current;
    let watch;
    const look = () => {
      watch?.disconnect();
      const line = 76 + bar.offsetHeight + GAP + 24; // just below a heading a jump lands on
      watch = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.current = e.target.id;
          else if (e.target === els[0] && e.boundingClientRect.top > line) seen.current = null;
        }
        if (held.current === null) setHere(seen.current);
      }, { rootMargin: `-${line}px 0px -${Math.max(0, window.innerHeight - line - 1)}px 0px` });
      els.forEach((el) => watch.observe(el));
    };
    look();
    window.addEventListener("resize", look);
    return () => { watch.disconnect(); window.removeEventListener("resize", look); };
  }, [ids]);

  // Sections off screen may not be laid out yet (cv-auto), so their real height
  // only appears once the jump gets there. Aim again until the target holds still.
  const jump = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const down = el.getBoundingClientRect().top > 0;
    const nav = parseFloat(getComputedStyle(dock.current).getPropertyValue("--rail-below-nav"));
    const place = () => { el.style.scrollMarginTop = `${(down ? 10 : nav) + dock.current.offsetHeight + GAP}px`; };
    place(); // before the browser follows the link
    setHere(id);
    held.current = NaN; // on the way: no distance is too far
    let frames = 0;
    const aim = () => {
      el.scrollIntoView();
      held.current = window.scrollY;
      if (++frames < 8) return requestAnimationFrame(aim);
      if (down && !away.current) window.scrollBy(0, 1); // the last correction went up and brought the header back
    };
    requestAnimationFrame(aim);
  };

  return (
    <div ref={dock} className={`rail-dock ${className}`} data-below-nav="">
      <CategoryRail
        {...rail}
        kind="links"
        value={here}
        options={sections.map((s) => ({ ...s, key: s.id, href: `#${s.id}` }))}
        onChange={jump}
      />
    </div>
  );
}
