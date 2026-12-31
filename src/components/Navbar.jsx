import { NavLink, useLocation } from "react-router-dom";
import { useCallback, useRef, useState, useEffect } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { BulbOutlined, BulbFilled } from "@ant-design/icons";
import sakura from "../assets/sakura.mp3";
import { useTheme } from "../hooks/useTheme";
import { openPalette } from "./redesign/nav/CommandPalette";
import { PhoneMenu, WorkbenchMenu } from "./redesign/nav/workbench/Shell";
import { AI_HOME } from "../data/aiStudios";
import { Support } from "./Kofi";
import { onOpenWorkbench, sawWorkbench } from "../lib/workbench";
import { isJump } from "./redesign/ui/underHeader";
import GlassLens, { GlassEdge, useRimLight } from "./glass/GlassLens";
import GlassSlab from "./glass/GlassSlab";
import Known from "./redesign/nav/known/Known";

// Small copy of public/logo-sf.png (2 MB) for the menu bar: 44 px on screen,
// 192 px wide so it stays sharp on dense screens.
const LOGO_SRC = "/logo-sf-nav.webp";

const Navbar = () => {
  const { pathname } = useLocation();

  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    // preload='none' — the 5 MB track must not download until first play.
    const a = new Audio();
    a.preload = 'none';
    a.src = sakura;
    a.volume = 0.4;
    a.loop = true;
    audioRef.current = a;
    return () => { a.pause(); a.src = ''; };
  }, []);

  // Close BOTH the Workshop dropdown AND mobile menu on route change.
  // Without resetting moreOpen here, clicking a NavLink inside the
  // dropdown leaves moreOpen=true on the next route → body keeps the
  // workshop-open lock → scrollbar drops → page content shifts right
  // by ~15px because `mx-auto` re-centers against the now-wider
  // viewport.
  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  const [moreOpen, setMoreOpen] = useState(false);

  // A menu that has just been closed still fades out over the page. Until it is gone
  // the header stays above it, or a quick press on the button would hit the shade.
  // Noted in the same step as the opening: a press may close it again within a few
  // thousandths of a second.
  const [fading, setFading] = useState(false);
  const gone = useCallback(() => setFading(false), []);
  if ((moreOpen || menuOpen) && !fading) setFading(true);

  // While the Workshop dropdown OR the mobile menu is open, lock the
  // body so the homepage cinematic-scroll-jack doesn't advance the
  // video frames when the user is scrolling inside the dropdown.
  // The `workshop-open` class is read by ScrollCinematicHero's wheel
  // handler to bail out and let the dropdown scroll its own content.
  useEffect(() => {
    const anyOpen = moreOpen || menuOpen;
    if (anyOpen) {
      sawWorkbench();
      document.body.classList.add("workshop-open");
      document.body.style.overflow = "hidden";
    } else {
      document.body.classList.remove("workshop-open");
      document.body.style.overflow = "";
    }
    return () => {
      document.body.classList.remove("workshop-open");
      document.body.style.overflow = "";
    };
  }, [moreOpen, menuOpen]);

  // Both menus close on Escape (focus goes back to the button that opened
  // them) and on a press anywhere outside. A backdrop can't do this from in
  // here: the pill's backdrop-filter sizes `fixed` children to the pill.
  const toggleRef = useRef(null);
  useEffect(() => {
    if (!moreOpen && !menuOpen) return;
    const close = () => { setMoreOpen(false); setMenuOpen(false); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      close();
      toggleRef.current?.focus();
    };
    const onPress = (e) => {
      if (!toggleRef.current?.contains(e.target) && !e.target.closest('[data-nav-menu]')) close();
    };
    // capture: pages with their own key and pointer handling can't swallow these
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPress, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPress, true);
    };
  }, [moreOpen, menuOpen]);

  // Opened from somewhere on the page (lib/workbench.js): the button up here is
  // pressed for it, and the header comes back, so one sees where it belongs.
  // Closed again, the focus goes back to where it was. The menu comes to lie under
  // the hand, and the second click of a double click must not press what is there.
  const benchRef = useRef(null), sheetRef = useRef(null), cameFrom = useRef(null);
  useEffect(() => onOpenWorkbench((from) => {
    const wide = benchRef.current.getClientRects().length > 0;
    toggleRef.current = (wide ? benchRef : sheetRef).current;
    cameFrom.current = from;
    setHidden(false);
    toggleRef.current.focus({ preventScroll: true });
    (wide ? setMoreOpen : setMenuOpen)(true);
    const presses = ['pointerdown', 'mousedown', 'click'], hold = (e) => { e.preventDefault(); e.stopPropagation(); };
    presses.forEach((k) => window.addEventListener(k, hold, true));
    setTimeout(() => presses.forEach((k) => window.removeEventListener(k, hold, true)), 500);
  }), []);
  useEffect(() => {
    const from = cameFrom.current, at = document.activeElement;
    if (moreOpen || menuOpen || !from) return;
    cameFrom.current = null;
    if (from.isConnected && (at === document.body || at === toggleRef.current || at.closest('[data-nav-menu]'))) from.focus({ preventScroll: true });
  }, [moreOpen, menuOpen]);

  // Floating-pill behaviour: hide on scroll down, return on scroll up.
  // The pill is ALWAYS glass (.glass-surface) so the semantic ink
  // tokens stay legible over any page — including dark theme-islands
  // (hero, terminals) while the site itself is in light mode.
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    if (isJump(y)) return;
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 160 && !menuOpen && !moreOpen);
  });

  const headerRef = useRef(null);
  const barRef = useRef(null);
  const linksRef = useRef(null);
  useRimLight(headerRef);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); } else { audioRef.current.play(); }
    setPlaying(p => !p);
  };

  // Primary nav — always visible
  const primaryLinks = [
    { to: '/about', label: 'About' },
    { to: '/projects', label: 'Projects' },
    { to: AI_HOME, label: 'AI' },
    { to: '/tools', label: 'Tools' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <motion.header
      ref={headerRef}
      layoutScroll layoutRoot // fixed: keeps the nav pill in place when the page is scrolled
      initial={false}
      animate={{ y: hidden ? -110 : 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      // an open menu also sits above the floating back-to-top button (z-50)
      className={`fixed inset-x-0 top-3 sm:top-4 ${moreOpen || menuOpen || fading ? 'z-[55]' : 'z-50'} flex justify-center px-3 sm:px-4`}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="relative w-full max-w-container">
      <GlassSlab bar={barRef} away={hidden} />
      <nav
        ref={barRef}
        aria-label="Main"
        className="vt-navbar glass-surface flex w-full items-center justify-between gap-2 rounded-full px-2.5 sm:px-3 py-1.5"
      >
      <NavLink to='/' aria-label="Siddharth Fulia, home" className="shrink-0 group flex min-h-[44px] min-w-[44px] items-center justify-center gap-2">
        <img
          src={LOGO_SRC}
          alt='Siddharth Fulia logo'
          className='w-10 h-10 sm:w-11 sm:h-11 object-contain transition-transform duration-300 group-hover:scale-105'
          style={{ filter: 'drop-shadow(0 0 4px var(--rose)) drop-shadow(0 0 18px color-mix(in srgb, var(--rose) 55%, transparent)) contrast(1.15) saturate(1.25) brightness(1.08)' }}
        />
        <span className="hidden xl:inline text-[15px] font-semibold tracking-tight text-ink-1">
          Siddharth Fulia
        </span>
      </NavLink>

      {/* Desktop nav — primary links with a sliding active pill. The lens
          that follows the pointer is outside the pill (GlassLens, below). */}
      <ul ref={linksRef} className='nav-links hidden lg:flex items-center gap-1 font-medium'>
        {primaryLinks.map(l => (
          <li key={l.to}>
            <NavLink to={l.to} className="relative block rounded-full px-4 py-2 text-[14px] font-semibold text-ink-2 transition-colors hover:text-ink-1">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="glass-current absolute inset-0 -z-10"
                      style={{ borderRadius: 999 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className={isActive ? 'text-ink-1' : ''}>{l.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className='hidden lg:flex items-center gap-1.5'>
        {/* ⌘K command palette trigger */}
        <button
          onClick={openPalette}
          className="glass-btn flex items-center gap-2.5 rounded-full border px-3 py-1.5 text-[13px] text-ink-2"
        >
          <span>Everything</span>
          <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-2">⌘K</kbd>
          <GlassEdge />
        </button>

        <button
          onClick={toggleTheme}
          aria-label='Toggle theme'
          title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}
          className="glass-btn glass-bulb text-[13px] w-9 h-9 rounded-full flex items-center justify-center text-ink-2">
          {theme === 'light' ? <BulbFilled /> : <BulbOutlined />}
          <GlassEdge />
        </button>

        {/* Mega-menu — every tool lives here now (no inline pills) */}
        <div className="relative">
          <button
            ref={benchRef}
            onClick={(e) => { toggleRef.current = e.currentTarget; setMoreOpen(o => !o); }}
            aria-expanded={moreOpen}
            className={`glass-btn group text-[12px] px-3 py-1.5 rounded-full font-semibold flex items-center gap-1 whitespace-nowrap border ${
              moreOpen ? 'glass-tint text-ink-1' : 'text-ink-2'
            }`}>
            Workbench
            <svg className={`w-3 h-3 transition-transform ${moreOpen ? 'rotate-180' : 'group-hover:translate-y-0.5'}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
            <GlassEdge />
          </button>
          <Known open={moreOpen} />
          <WorkbenchMenu open={moreOpen} onClose={() => setMoreOpen(false)} onGone={gone} toggleRef={toggleRef} />
        </div>

        <Support />
        <a href="/resume.pdf" target="_blank" rel="noreferrer"
          className="glass-btn glass-amber text-[13px] px-4 py-1.5 rounded-full font-semibold whitespace-nowrap">
          Resume
          <GlassEdge />
        </a>
        <MusicBtn playing={playing} toggleMusic={toggleMusic} />
      </div>

      {/* Mobile: support + music + hamburger */}
      <div className='relative flex lg:hidden items-center gap-2'>
        <Support />
        <MusicBtn playing={playing} toggleMusic={toggleMusic} />
        <button ref={sheetRef} onClick={(e) => { toggleRef.current = e.currentTarget; setMenuOpen(o => !o); }}
          aria-label='Menu' aria-expanded={menuOpen}
          className="glass-btn w-11 h-11 flex flex-col items-center justify-center gap-1.5 rounded-full border">
          <span className={`block w-5 h-0.5 rounded-full bg-ink-2 transition-transform duration-300 ${menuOpen ? 'rotate-45 translate-y-[4px]' : ''}`} />
          <span className={`block w-5 h-0.5 rounded-full bg-ink-2 transition-transform duration-300 ${menuOpen ? '-rotate-45 -translate-y-[4px]' : ''}`} />
          <GlassEdge />
        </button>
        <Known phone open={menuOpen} />
      </div>

      <PhoneMenu open={menuOpen} onClose={() => setMenuOpen(false)} onGone={gone} toggleRef={toggleRef}
        pages={primaryLinks} theme={theme} toggleTheme={toggleTheme} />
      </nav>
      </div>
      <GlassLens row={linksRef} />
    </motion.header>
  );
};

const MusicBtn = ({ playing, toggleMusic }) => (
  <button onClick={toggleMusic}
    className={`glass-btn w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
      playing ? 'glass-tint glass-lit' : 'text-ink-2'
    }`}
    aria-label={playing ? 'Pause music' : 'Play music'}
    title={playing ? 'Pause music' : 'Play music'}>
    {playing ? (
      <>
        <div className='flex items-end gap-[2px] h-3.5'>
          <span className='w-[3px] bg-current rounded-full animate-bounce' style={{ height: '60%', animationDelay: '0s', animationDuration: '0.6s' }} />
          <span className='w-[3px] bg-current rounded-full animate-bounce' style={{ height: '100%', animationDelay: '0.15s', animationDuration: '0.5s' }} />
          <span className='w-[3px] bg-current rounded-full animate-bounce' style={{ height: '40%', animationDelay: '0.3s', animationDuration: '0.7s' }} />
          <span className='w-[3px] bg-current rounded-full animate-bounce' style={{ height: '80%', animationDelay: '0.1s', animationDuration: '0.55s' }} />
        </div>
        <span className='absolute inset-0 rounded-full border-2 border-current opacity-30 animate-ping' style={{ animationDuration: '2s' }} />
      </>
    ) : (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="18" r="4" /><path d="M12 18V2l7 4" />
      </svg>
    )}
    <GlassEdge />
    <span aria-hidden className="glass-reach lg:hidden" />
  </button>
);

export default Navbar;
