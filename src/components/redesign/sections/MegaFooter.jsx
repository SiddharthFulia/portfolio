// MegaFooter — the ONE site-wide footer (pass 2). Replaces BigFooterCTA and
// the old grey-slab Footer. Mounted once by App.jsx's ConditionalFooter and
// hidden only inside Codex games (GameShell owns its own viewport chrome).
//
// Sections: the panel to support the site (Kofi.jsx) → "Keep exploring" (3 related GlassCards + Surprise me) → statement
// + copy-email → full sitemap (every tool by name, from data/routes.js) →
// bottom bar (©, Mumbai clock, back-to-top, theme toggle).
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES, CATEGORIES, byCategory, featuredRoutes, isPrivate, toolRoutes } from "../../../data/routes";
import { AI_HOME, isAIPath } from "../../../data/aiStudios";
import { ROLE } from "../../../data/heads";
import { useTheme } from "../../../hooks/useTheme";
import GlassCard from "../ui/GlassCard";
import SplitHeading from "../motion/SplitHeading";
import { Arrive, Roll } from "../motion";
import Marquee from "../ui/Marquee";
import PourScroll from "../../effects/pour";
import Kofi from "../../Kofi";
import { knowsWorkbench } from "../../../lib/workbench";
import OneOfAll from "./shelf";

// After the page: the footer is in the first download, the button it needs is not.
const LightsOut = lazy(() => import("../../effects/flashlight/LightsOut").catch(() => ({ default: () => null })));

const EMAIL = "siddharthfulia7@gmail.com";
// Under a finger 44 px high, on a phone held sideways and a tablet too; under a mouse as dense as text.
const LINK = "footer-link flex min-h-[44px] items-center text-[15px] text-ink-2 transition-colors hover:text-ink-1 max-md:leading-snug [@media(pointer:fine)]:md:inline-block [@media(pointer:fine)]:md:min-h-0 [@media(pointer:fine)]:md:py-1 [@media(pointer:fine)]:md:text-[14px]";
const LIST = "gap-x-6 [@media(pointer:fine)]:md:space-y-1";

function MumbaiClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000 * 30);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="tabular-nums">
      <Roll quiet value={now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} /> IST
    </span>
  );
}

const basePath = (p) => p.split("?")[0];

/* Pick 3 routes "near" the current page: same category first, topped up with
   featured pages. A small pathname-derived offset rotates the picks so
   different pages in a category suggest different neighbours. AI pages
   already have their siblings in the sub-nav, so they point elsewhere. */
function relatedRoutes(pathname) {
  if (isAIPath(pathname)) return featuredRoutes.filter((r) => r.cat !== "ai").slice(0, 3);
  const current = ROUTES.filter((r) => r.cat).find((r) => basePath(r.path) === pathname || pathname.startsWith(basePath(r.path) + "/"));
  const pool = current
    ? ROUTES.filter((r) => r.cat === current.cat && r.path !== current.path)
    : featuredRoutes.slice();
  const extra = featuredRoutes.filter((r) => !pool.includes(r) && basePath(r.path) !== pathname);
  const all = [...pool, ...extra];
  const offset = pathname.length % Math.max(all.length, 1);
  return [...all.slice(offset), ...all.slice(0, offset)].slice(0, 3);
}

const catOf = (route) => CATEGORIES.find((c) => c.id === route.cat);

export default function MegaFooter() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [copied, setCopied] = useState(false);
  const year = new Date().getFullYear();

  const related = useMemo(() => relatedRoutes(pathname), [pathname]);
  // Decided when a page opens, so nothing changes under somebody who is on it.
  // The home page has the whole list just above.
  const [missing, setMissing] = useState(false);
  const noShelf = useCallback(() => setMissing(true), []);
  const mayShow = useMemo(() => pathname !== "/" && !isPrivate(pathname) && !knowsWorkbench(), [pathname]);
  const firstTime = mayShow && !missing;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  const surprise = () => {
    const candidates = toolRoutes.filter((r) => basePath(r.path) !== pathname);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) navigate(pick.path);
  };

  const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <>
    {firstTime && <OneOfAll key={pathname} pathname={pathname} search={search} onMissing={noShelf} />}
    <footer className="pour-foot relative isolate overflow-clip border-t border-line">
      <PourScroll />
      <Kofi />
      {/* ── Keep exploring ── */}
      {!firstTime && <div className="mx-auto max-w-container px-6 pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Keep exploring</p>
            <h2 className="mt-3 text-h2">More from the <span className="serif-accent text-grad">workshop</span></h2>
          </div>
          <button
            onClick={surprise}
            className="rounded-full border border-line-strong px-5 py-3 text-[15px] font-medium text-ink-2 transition-colors hover:border-accent/60 hover:text-ink-1"
          >
            Surprise me →
          </button>
        </div>

        <Arrive watch={related}>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {related.map((r) => {
            const cat = catOf(r);
            return (
              <GlassCard key={r.path} as={Link} to={r.path} hue={cat?.hue ?? "var(--accent)"} className="block p-6">
                <span className="flex items-center gap-2 text-[12px] font-medium text-ink-3">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: cat?.hue ?? "var(--accent)" }} />
                  {cat?.label ?? "Featured"}
                </span>
                <span className="mt-3 block text-[19px] font-semibold text-ink-1">{r.title}</span>
                <span className="mt-1.5 block text-[14px] leading-relaxed text-ink-2">{r.blurb}</span>
              </GlassCard>
            );
          })}
        </div>
        </Arrive>
      </div>}

      {/* ── Statement + email ── */}
      <div data-waterline className="mt-20 border-t border-line">
        <Marquee
          decorative
          className="py-5 text-[clamp(2.5rem,8vw,7rem)] font-extrabold tracking-tight text-ink-1/[0.06]"
          items={["Let's build", "something", "cinematic"]}
          baseVelocity={-1.2}
        />
        <div className="mx-auto max-w-container px-6 pb-16 pt-10">
          <p className="eyebrow">Have a project in mind?</p>
          <SplitHeading as="h2" className="mt-4 max-w-[16ch] text-h1" text="Let's make something *people remember.*" />
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              onClick={copy}
              className="flex max-w-full items-center gap-2 rounded-full border border-line-strong px-4 py-4 text-[clamp(13px,4.2vw,16px)] font-medium transition-colors hover:bg-ink-1/5 sm:gap-3 sm:px-6"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">{EMAIL}</span>
              <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-accent-ink"><span key={String(copied)} className={`inline-block ${copied ? "mo-pop" : ""}`}>{copied ? "Copied ✓" : "Copy"}</span></span>
            </button>
            <Link to="/contact" className="rounded-full px-6 py-4 text-[16px] font-medium text-ink-2 transition-colors hover:text-ink-1">
              Or use the form →
            </Link>
          </div>
        </div>
      </div>

      {/* ── Sitemap: every tool by name. The AI tools are half of it, so they get two columns ── */}
      <div className="border-t border-line">
        <Arrive>
        <nav aria-label="Site map" className="mx-auto grid max-w-container grid-cols-2 gap-x-6 gap-y-7 px-6 py-14 md:grid-cols-3 md:gap-y-10 xl:grid-cols-7">
          {byCategory.map((cat) => (
            <div key={cat.id} style={{ "--h": cat.hue }} className={cat.id === "ai" ? "col-span-2 md:col-span-3 xl:col-span-2" : ""}>
              <h3 className="eyebrow mb-1.5 flex items-center gap-2 whitespace-nowrap md:mb-4">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: cat.hue }} />
                {cat.label}
              </h3>
              <ul className={cat.id === "ai" ? `${LIST} columns-2 md:columns-3 xl:columns-2` : LIST}>
                {cat.items.map((r) => (
                  <li key={r.path} className="break-inside-avoid">
                    <Link to={r.path} className={LINK}>
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="max-md:col-span-2">
            <h3 className="eyebrow mb-1.5 md:mb-4">Siddharth</h3>
            <ul className={`${LIST} max-md:columns-2`}>
              <li><Link to="/about" className={LINK}>About</Link></li>
              <li><Link to="/projects" className={LINK}>Projects</Link></li>
              <li><Link to={AI_HOME} className={LINK}>AI</Link></li>
              <li><a href="/resume.pdf" target="_blank" rel="noreferrer" className={LINK}>Resume</a></li>
              <li><a href="https://github.com/SiddharthFulia" target="_blank" rel="noreferrer" className={LINK}>GitHub</a></li>
              <li><a href="https://www.linkedin.com/in/siddharth-fulia/" target="_blank" rel="noreferrer" className={LINK}>LinkedIn</a></li>
            </ul>
          </div>
        </nav>
        </Arrive>
      </div>

      {/* ── Bottom bar ── */}
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-container flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-6 text-[13px] text-ink-2">
          <span>© {year} Siddharth Fulia, {ROLE} · built solo, no template</span>
          <span>Mumbai · <MumbaiClock /></span>
          <span className="flex flex-wrap items-center gap-2">
            <Suspense fallback={null}><LightsOut className="max-sm:mr-[50%] !h-auto !min-h-[44px] !rounded-full !border-line !bg-transparent !px-4 !text-[13px] !text-ink-2 hover:!border-line-strong hover:!text-ink-1" /></Suspense>
            <button
              onClick={toggle}
              className="min-h-[44px] rounded-full border border-line px-4 py-2.5 transition-colors hover:border-line-strong hover:text-ink-1"
            >
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
            <button
              onClick={toTop}
              className="group min-h-[44px] rounded-full border border-line px-4 py-2.5 transition-colors hover:border-line-strong hover:text-ink-1"
            >
              Back to top <span aria-hidden className="relative inline-block overflow-hidden align-bottom"><span className="block transition-transform duration-300 ease-out-expo group-hover:-translate-y-full group-active:-translate-y-full motion-reduce:!transform-none">↑</span><span className="absolute inset-0 translate-y-full transition-transform duration-300 ease-out-expo group-hover:translate-y-0 group-active:translate-y-0 motion-reduce:hidden">↑</span></span>
            </button>
          </span>
        </div>
      </div>
    </footer>
    </>
  );
}
