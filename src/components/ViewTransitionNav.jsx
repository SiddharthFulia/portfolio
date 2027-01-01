// Same-document View Transitions for internal link clicks.
// react-router-dom 6.17 has no `viewTransition` prop (landed in 6.19), so a
// capture-phase document click listener intercepts plain left-clicks on
// internal <a> links, calls preventDefault (router Links check
// defaultPrevented, so no double navigation) and wraps navigate() in
// document.startViewTransition + flushSync. tokens.css scopes the
// crossfade to the route subtree (.vt-page, 220ms) and keeps the navbar
// in its own group (.vt-navbar); html.vt-nav suppresses the fallback
// .page-fade-in so the fade doesn't play twice. Popstate/back-forward and
// unsupported browsers keep the plain CSS fade. If the clicked link sits
// inside [data-vt-card], its [data-vt-poster] gets view-transition-name:
// vt-card for a shared-element morph into the destination page.
// Links marked with data-shatter break the page like glass instead
// (effects/shatter); where that is not possible they crossfade as well.
import { useEffect } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router-dom";
import { isDark } from "./effects/flashlight/lights";
import { loadShatter, shatter } from "./effects/shatter";

// The crossfade that runs now. Pressing another link before it is over skips it: then
// its `ready` is refused, which is no error, and what belongs to the next one stays.
let running = null;

const reducedMotion = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

export default function ViewTransitionNav() {
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof document === "undefined") return;
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
    idle(loadShatter, { timeout: 4000 });
    // A page that is still moving has no idle moment: then the pointer coming near such a card is the sign.
    const onNear = (e) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-shatter]")) return;
      document.removeEventListener("pointerover", onNear);
      loadShatter();
    };
    document.addEventListener("pointerover", onNear, { passive: true });

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!a) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      const href = a.getAttribute("href") || "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (reducedMotion()) return;
      const to = href + (a.hash && !href.includes("#") ? a.hash : "");
      if (to === window.location.pathname + window.location.search + window.location.hash) return;

      const go = () => flushSync(() => navigate(to));
      if (a.hasAttribute("data-shatter") && shatter(a, e, go)) { e.preventDefault(); return; }
      if (!document.startViewTransition || isDark()) return; // the crossfade would be drawn above the dark

      e.preventDefault();

      const poster = a.closest("[data-vt-card]")?.querySelector("[data-vt-poster]") || null;
      if (poster) poster.style.viewTransitionName = "vt-card";
      document.documentElement.classList.add("vt-nav");

      const vt = running = document.startViewTransition(go);
      vt.ready.catch(() => {}); // an error of the page itself still comes through `finished`
      vt.finished.finally(() => {
        if (poster) poster.style.viewTransitionName = "";
        if (running === vt) document.documentElement.classList.remove("vt-nav");
      });
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerover", onNear);
      document.removeEventListener("click", onClick, true);
    };
  }, [navigate]);

  return null;
}
