// The way to support the site: ko-fi.com, the only place that takes money here.
//   <Support />        the button in the header, only the cup where room is short
//   <SupportEntry />   the same as an entry of the list in the menu of a phone
//   <Kofi />           the panel below every page, at the top of the footer
// These are in the first download, so they are small. The rest is in support/
// and comes when it is needed:
//   Panel.jsx          what stands in that panel
//   Coffee.jsx         the panel of the contact page (/coffee leads there), with a code to scan
//   Line.jsx           one line after a result: a tool, a game, an algorithm
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { isPrivate } from "../data/routes";
import { GlassEdge } from "./glass/GlassLens";
import { rest } from "./support/when";
import "./kofi.css";

export const KOFI_URL = "https://ko-fi.com/siddharthfulia";

/** What every link to Ko-fi has. Whoever has been there is not asked again after a result. */
export const toKofi = { href: KOFI_URL, target: "_blank", rel: "noreferrer", onClick: rest };

export const Cup = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="kofi-cup">
    <path className="kofi-steam" pathLength="1" d="M8.2 6.2c-1.3-1.5 1.3-2.5 0-4.2M12.8 6.2c-1.3-1.5 1.3-2.5 0-4.2" />
    <path className="kofi-fill" d="M5.2 10.8h10.6v4.1a3.9 3.9 0 0 1-3.9 3.9H9.1a3.9 3.9 0 0 1-3.9-3.9z" />
    <path d="M3.4 9h14.2v5.9a5.7 5.7 0 0 1-5.7 5.7H9.1a5.7 5.7 0 0 1-5.7-5.7zM17.6 10.6h1a2.8 2.8 0 0 1 0 5.6h-1.2" />
  </svg>
);

export const Support = ({ className = "" }) => !isPrivate(useLocation().pathname) && (
  <a {...toKofi} title="Buy me a coffee on Ko-fi" aria-label="Support this site: buy me a coffee on Ko-fi" className={`glass-btn kofi-btn ${className}`}>
    <Cup /><span className="max-xl:hidden">Support</span><GlassEdge /><span aria-hidden className="glass-reach lg:hidden" />
  </a>
);

export const SupportEntry = () => !isPrivate(useLocation().pathname) && (
  <li><a {...toKofi} data-wb-item className="wb-tool text-left"><span className="wb-name kofi-entry">Support<Cup /></span><span className="wb-what">Buy me a coffee</span></a></li>
);

const Panel = lazy(() => import("./support/Panel").catch(() => ({ default: () => null })));

/** Its room is there from the start; what stands in it is fetched when it is a screen away. */
export default function Kofi() {
  const { pathname } = useLocation();
  const [near, setNear] = useState(false);
  const room = useRef(null);
  const own = pathname === "/contact" || isPrivate(pathname); // the first has the large one
  useEffect(() => {
    if (own || near) return undefined;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100% 0px" });
    io.observe(room.current);
    return () => io.disconnect();
  }, [own, near]);
  if (own) return null;
  return <div ref={room} className="kofi-room mx-auto max-w-container px-6 pt-16">{near && <Suspense fallback={null}><Panel key={pathname} path={pathname} /></Suspense>}</div>;
}
