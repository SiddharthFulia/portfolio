// Floating pill navbar: hides on scroll down, returns on scroll up, active-link
// pill slides between items (layoutId). Replaces the current bar whose right side
// has 5 controls (search, Workbench dropdown, Resume, avatar) competing at 11px.
//
// Mount once in the layout, above <AnimatedRoutes/>, together with <CommandPalette/>.
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, useMotionValueEvent, useScroll, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { primaryRoutes } from "../../../data/routes";
import { openPalette } from "./CommandPalette";

export default function Navbar() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 160 && !mobileOpen);
    setScrolled(y > 24);
  });

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: hidden ? -100 : 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-4 z-50 flex justify-center px-4"
    >
      <nav
        className={`flex w-full max-w-container items-center justify-between rounded-full border px-3 py-2 transition-all duration-500 ${
          scrolled ? "border-line bg-[#0a0a0e]/70 backdrop-blur-xl shadow-[0_8px_40px_-12px_rgba(0,0,0,.8)]" : "border-transparent bg-transparent"
        }`}
        aria-label="Main"
      >
        <Link to="/" className="flex items-center gap-2 pl-2 font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-accent-ink" style={{ background: "var(--grad)" }}>SF</span>
          <span className="hidden sm:inline">Siddharth Fulia</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {primaryRoutes.map((r) => (
            <li key={r.path}>
              <NavLink to={r.path} className="relative block rounded-full px-4 py-2 text-[14px] font-medium text-ink-2 transition-colors hover:text-ink-1">
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-white/10" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
                    )}
                    <span className={isActive ? "text-ink-1" : ""}>{r.title}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            onClick={openPalette}
            className="hidden items-center gap-3 rounded-full border border-line px-3 py-2 text-[13px] text-ink-3 transition-colors hover:border-line-strong hover:text-ink-1 sm:flex"
          >
            <span>Everything</span>
            <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px]">⌘K</kbd>
          </button>
          <a href="/resume.pdf" target="_blank" rel="noreferrer" className="rounded-full bg-accent px-4 py-2 text-[14px] font-semibold text-accent-ink transition-shadow hover:shadow-[0_0_30px_-6px_var(--accent)]">
            Resume
          </a>
          <button className="grid h-9 w-9 place-items-center rounded-full border border-line md:hidden" aria-label="Menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen((o) => !o)}>
            <span className="relative block h-3 w-4">
              <span className={`absolute left-0 top-0 h-px w-4 bg-current transition-transform ${mobileOpen ? "translate-y-1.5 rotate-45" : ""}`} />
              <span className={`absolute bottom-0 left-0 h-px w-4 bg-current transition-transform ${mobileOpen ? "-translate-y-1.5 -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key={pathname}
            initial={{ clipPath: "inset(0 0 100% 0 round 24px)" }}
            animate={{ clipPath: "inset(0 0 0% 0 round 24px)" }}
            exit={{ clipPath: "inset(0 0 100% 0 round 24px)" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-4 top-16 rounded-3xl border border-line bg-surface-1/95 p-6 backdrop-blur-xl md:hidden"
          >
            {[...primaryRoutes, { path: "#palette", title: "Everything else ⌘K" }].map((r, i) => (
              <motion.div key={r.path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.05 }}>
                {r.path === "#palette" ? (
                  <button onClick={() => { setMobileOpen(false); openPalette(); }} className="block py-3 text-2xl font-semibold text-ink-2">{r.title}</button>
                ) : (
                  <Link to={r.path} onClick={() => setMobileOpen(false)} className="block py-3 text-3xl font-semibold tracking-tight">{r.title}</Link>
                )}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
