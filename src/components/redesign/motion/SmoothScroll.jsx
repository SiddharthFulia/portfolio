// Buttery inertial scrolling for the whole site (Lenis), wired to React Router
// so every route change starts at the top.
//
// Usage in App.jsx (wrap everything inside <BrowserRouter>):
//   <SmoothScroll>
//     <Navbar />
//     <AnimatedRoutes />
//   </SmoothScroll>
//
// Pages with their own scroll container (/chess board) can opt out by
// adding  data-lenis-prevent  to that element.
//
// APP-LIKE ROUTES stay on NATIVE scroll — games, canvas tools and editors own
// their wheel/drag input (wheel-zoom on /pathfinding, orbit on /ai/3d, gameplay
// in /codex/*, the chat's own message list). Lenis intercepting the wheel there breaks the tool. Those
// routes also get  html[data-route-kind="app"]  so tokens.css can drop the
// film grain overlay (it sits over canvases and muddies them).
//
// "/" (homepage) puts itself in place after Back and at "/#section"; every
// other page starts at the top (see effects/landing/useReturnPlace.js).
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const LenisContext = createContext(null);
export const useLenis = () => useContext(LenisContext);

const NATIVE_PREFIXES = [
  "/codex", "/arcade", "/runner", "/game", "/pathfinding", "/routes",
  "/ai/3d", "/ai/video/edit", "/ai/chat", "/physics", "/engineering",
  "/atoms", "/chernobyl", "/hand", "/hands", "/draw", "/gesture-memes",
  "/gesture-hammy", "/simple-game",
];

const isAppRoute = (pathname) =>
  NATIVE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

export default function SmoothScroll({ children }) {
  const [lenis, setLenis] = useState(null);
  const rafRef = useRef(0);
  const { pathname, hash } = useLocation();
  const kind = useNavigationType();

  const appRoute = isAppRoute(pathname);

  // Flag app-like routes on <html> so global CSS (film grain) can back off.
  useEffect(() => {
    const el = document.documentElement;
    if (appRoute) el.setAttribute("data-route-kind", "app");
    else el.removeAttribute("data-route-kind");
    return () => el.removeAttribute("data-route-kind");
  }, [appRoute]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || appRoute) return; // native scroll — no Lenis instance

    const instance = new Lenis({
      duration: 1.0,
      easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    setLenis(instance);

    const raf = (time) => {
      instance.raf(time);
      rafRef.current = requestAnimationFrame(raf);
    };
    rafRef.current = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafRef.current);
      instance.destroy();
      setLenis(null);
    };
  }, [appRoute]);

  // Reset to top on every navigation — useLayoutEffect so the jump
  // happens BEFORE the new page paints (useEffect runs post-paint and
  // let one frame of the new page flash at the old scroll offset).
  useLayoutEffect(() => {
    if (pathname === "/" && (kind === "POP" || hash)) return;
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, lenis]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
