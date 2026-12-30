// AISubNav — the second level of the site's navigation inside /ai/*.
//
// Studio tabs with one sliding pill, and the open studio's tools as a quieter
// set beside them (their own row below lg, and only when there is a choice to
// make). Real links throughout: tab order, middle-click and prefetch-on-hover
// (lib/routePrefetch.js) all work without extra code. Sits in normal flow; its
// height is --ai-top (styles/ai.css).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { AI_HOME, AI_STUDIOS, listedTools, matchAI } from "../../data/aiStudios";
import { getTier } from "../../lib/perfTier";
import GlassLens from "../glass/GlassLens";

const SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 };

/** A row that scrolls sideways when it must, keeps the current item in view
    and fades the edge that hides more. */
function Rail({ activeKey, className = "", children, ...props }) {
  const ref = useRef(null);
  const first = useRef(true);
  const reduce = useReducedMotion();
  const [fade, setFade] = useState("");

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setFade([el.scrollLeft > 4 && "start", el.scrollLeft < max - 4 && "end"].filter(Boolean).join(" "));
  }, []);

  const centre = useCallback((behavior) => {
    const el = ref.current;
    const active = el?.querySelector("[aria-current]");
    if (active && el.scrollWidth > el.clientWidth) {
      const a = active.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      el.scrollTo({ left: el.scrollLeft + a.left - box.left - (box.width - a.width) / 2, behavior });
    }
    measure();
  }, [measure]);

  useLayoutEffect(() => {
    centre(first.current || reduce ? "auto" : "smooth");
    first.current = false;
  }, [activeKey, reduce, centre]);

  // Labels change width when the web font arrives, so watch them too.
  useEffect(() => {
    const ro = new ResizeObserver(() => centre("auto"));
    ro.observe(ref.current);
    for (const li of ref.current.children) ro.observe(li);
    return () => ro.disconnect();
  }, [centre]);

  return (
    <motion.ul ref={ref} layoutScroll onScroll={measure} data-fade={fade || undefined} className={`ai-rail ${className}`} {...props}>
      {children}
    </motion.ul>
  );
}

export default function AISubNav() {
  const { pathname, search } = useLocation();
  const { studio, tool, exact } = matchAI(pathname, search);
  const reduce = useReducedMotion();
  const still = reduce || getTier() === "low";

  const tools = studio ? listedTools(studio) : [];
  const onHub = pathname.replace(/\/+$/, "") === AI_HOME;
  const tabs = [{ id: "all", name: "All", path: AI_HOME }, ...AI_STUDIOS];
  const activeTab = onHub ? "all" : studio?.id;

  return (
    <div className="ai-subnav">
      <div className="mx-auto flex max-w-container flex-col px-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <nav aria-label="AI studios" className="relative min-w-0 lg:shrink-0">
          <GlassLens soft />
          <Rail activeKey={activeTab}>
            {tabs.map((t) => {
              const on = t.id === activeTab;
              // "page" when the tab's own page is open, "true" when something inside it is
              const current = on ? (onHub || (exact && tool?.path === t.path) ? "page" : "true") : undefined;
              return (
                <li key={t.id} className="flex shrink-0">
                  <Link
                    to={t.path}
                    aria-current={current}
                    className={`relative flex min-w-[44px] items-center justify-center rounded-full px-3 text-[14px] font-semibold transition-colors duration-200 sm:px-3.5 ${on ? "text-ink-1" : "text-ink-2 hover:text-ink-1"}`}
                  >
                    {on && (
                      <motion.span
                        aria-hidden
                        layoutId="ai-studio-pill"
                        transition={still ? { duration: 0 } : SPRING}
                        style={{ borderRadius: 999 }}
                        className="glass-current absolute inset-x-0 inset-y-[5px]"
                      />
                    )}
                    <span className="relative">{t.name}</span>
                  </Link>
                </li>
              );
            })}
          </Rail>
        </nav>

        {tools.length > 1 && (
          <nav key={studio.id} aria-label={`${studio.name} tools`} className="ai-tools-in relative min-w-0">
            <GlassLens soft />
            <Rail activeKey={tool?.id}>
              {tools.map((t) => {
                const on = t.id === tool?.id;
                return (
                  <li key={t.id} className="flex shrink-0">
                    <Link
                      to={t.path}
                      aria-current={on ? (exact ? "page" : "true") : undefined}
                      className={`relative flex min-w-[44px] items-center justify-center rounded-full px-3 text-[13px] font-semibold transition-colors duration-200 ${on ? "text-ink-1" : "text-ink-2 hover:text-ink-1"}`}
                    >
                      {on && (
                        <motion.span
                          aria-hidden
                          layoutId="ai-tool-pill"
                          transition={still ? { duration: 0 } : SPRING}
                          style={{ borderRadius: 999 }}
                          className="glass-current absolute inset-x-0 inset-y-[5px]"
                        />
                      )}
                      <span className="relative">{t.name}</span>
                    </Link>
                  </li>
                );
              })}
            </Rail>
          </nav>
        )}
      </div>
    </div>
  );
}
