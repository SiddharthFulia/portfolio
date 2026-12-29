// Chapters in normal flow, for phones and calm mode. With `animate`, each one
// opens once through the same small window as it comes into view.
import { useEffect, useRef } from "react";
import Chapter from "./Chapter";

export default function ChapterCards({ items, animate }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!animate) return undefined;
    const slots = [...ref.current.children];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        // Already scrolled past counts too: nothing above the fold stays shut.
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
        e.target.setAttribute("data-open", "");
        io.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    slots.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [animate]);

  return (
    <div ref={ref} className={`cr-cards ${animate ? "cr-cards-live" : ""}`}>
      {items.map((it, i) => (
        <div key={it.org}><Chapter item={it} index={i} /></div>
      ))}
    </div>
  );
}
