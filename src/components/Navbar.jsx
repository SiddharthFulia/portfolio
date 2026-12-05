import { NavLink, useLocation } from "react-router-dom";
import { useRef, useState, useEffect } from "react";
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from "framer-motion";
import { LockOutlined, UnlockOutlined, BulbOutlined, BulbFilled } from "@ant-design/icons";
import sakura from "../assets/sakura.mp3";
import { useVault } from "../contexts/VaultContext";
import { useTheme } from "../hooks/useTheme";
import { openPalette } from "./redesign/nav/CommandPalette";

// New SF crimson logo lives under public/ — referenced by absolute
// path so Vite serves it directly and we avoid bundling a 2 MB PNG.
const LOGO_SRC = "/logo-sf.png";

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

  // While the Workshop dropdown OR the mobile menu is open, lock the
  // body so the homepage cinematic-scroll-jack doesn't advance the
  // video frames when the user is scrolling inside the dropdown.
  // The `workshop-open` class is read by ScrollCinematicHero's wheel
  // handler to bail out and let the dropdown scroll its own content.
  useEffect(() => {
    const anyOpen = moreOpen || menuOpen;
    if (anyOpen) {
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

  // Floating-pill behaviour: hide on scroll down, return on scroll up.
  // The pill is ALWAYS glass (.glass-surface) so the semantic ink
  // tokens stay legible over any page — including dark theme-islands
  // (hero, terminals) while the site itself is in light mode.
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 160 && !menuOpen && !moreOpen);
  });

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); } else { audioRef.current.play(); }
    setPlaying(p => !p);
  };

  // Primary nav — always visible
  const primaryLinks = [
    { to: '/about', label: 'About' },
    { to: '/projects', label: 'Projects' },
    { to: '/contact', label: 'Contact' },
  ];

  // Mega-menu groups — every tool lives here now. Sections mirror the
  // home-page card grid so users see the same layout in both places.
  // `hue` is a category CSS var from tokens.css — resolves in both themes.
  const moreGroups = [
    {
      title: 'AI Studios',
      hue: 'var(--cat-ai)',
      items: [
        { to: '/ai',             label: 'Oracle',     desc: 'Multimodal chat · Groq cloud + local 5090' },
        { to: '/ai-video',       label: 'Reel',       desc: 'Text/image → video · ZSky / LTX / Wan / Hunyuan' },
        { to: '/cinema',         label: 'Cinema',     desc: 'Multi-shot AI director · planner + queue' },
        { to: '/image-enhancer', label: 'Chroma',     desc: 'Image generate · enhance · upscale · vision' },
        { to: '/audio',          label: 'Tempo',      desc: 'Music · TTS · STT · voice clone' },
        { to: '/lipsync',        label: 'Mimic',      desc: 'Audio + video → lip-synced talking heads' },
        { to: '/3d',             label: 'Volume',     desc: 'Text → 3D mesh · Studio Pro · library' },
        { to: '/splat',          label: 'Splat',      desc: 'Walk through any Gaussian splat scene' },
        { to: '/room',           label: 'Chamber',    desc: 'Room video → analysis → redesigned render' },
        { to: '/edit',           label: 'Splice',     desc: 'Drop · trim · crop · music · save' },
        { to: '/edit/advanced',  label: 'Montage',    desc: 'Multi-track timeline · keyframes · color · effects' },
        { to: '/edit/library',   label: 'Archive',    desc: 'Saved exported videos · library + bulk delete' },
        { to: '/realism',        label: 'Realism',    desc: 'Cinematic prompt enrichment + I2V pipeline' },
        { to: '/showreel',       label: 'Showreel',   desc: 'Cinematic chapter reel of the AI stack' },
        { to: '/vision',         label: 'Vision',     desc: 'Face mesh · YOLO objects · OCR in-browser' },
        { to: '/sentinel',       label: 'Sentinel',   desc: 'Live video decode + crowd / fire / custom on a local RTX 5090' },
      ],
    },
    {
      title: 'Engineered',
      hue: 'var(--cat-eng)',
      items: [
        { to: '/chess',       label: 'Stockfish',   desc: 'Chess engine · 10 variants · puzzles · online play' },
        { to: '/qr',          label: 'QR Compiler', desc: 'Reed–Solomon ECC studio · artistic QRs · live scan-test · image bake-in' },
      ],
    },
    {
      title: 'Simulations',
      hue: 'var(--cat-sim)',
      items: [
        { to: '/physics',     label: 'Double Pendulum', desc: 'Lagrangian chaos · phase portrait · Lyapunov · KaTeX equations' },
        { to: '/pathfinding', label: 'City Router',     desc: 'Dijkstra · A* · 12 algorithms · 154 Indian cities · POI labels · AI recommender' },
        { to: '/chernobyl',   label: 'Chernobyl RBMK',  desc: 'Point-kinetics · xenon poison · positive scram · AZ-5 button' },
        { to: '/atoms',       label: 'Atom Playground', desc: 'Bohr orbits · quantum clouds · α/β/γ decay · U-235 fission · C++ core' },
      ],
    },
    {
      title: 'Hand Gesture',
      hue: 'var(--cat-game)',
      items: [
        { to: '/runner',         label: 'Hand Runner',   desc: 'Three.js runner · lane by hand, jump by palm' },
        { to: '/hand',           label: 'Hand Tracking', desc: '50 filters · 2-hand draw · cursor · laser' },
        { to: '/gesture-memes',  label: 'Gesture Memes', desc: '11 gestures → cat memes · MediaPipe in-browser' },
        { to: '/gesture-hammy',  label: 'Hammy Hamster', desc: '15 face + hand + pose gestures → hamster memes' },
      ],
    },
    {
      title: 'Toolbox',
      hue: 'var(--cat-tool)',
      items: [
        { to: '/codex',      label: 'Codex',            desc: '50 hand-coded games · rulebooks · difficulty modes · real AI' },
        { to: '/osint',      label: 'OSINT Powerhouse', desc: '150+ intel APIs · live earthquakes / fires / ISS / breaches' },
        { to: '/lab',        label: 'Lab',              desc: '30 interactive demos · motion · shaders · games · data viz' },
        { to: '/algorithms', label: 'Algorithms',       desc: '30 interactive visualisers · sort · graphs · DP · trees' },
        { to: '/science',    label: 'Explore Space',    desc: '11 NASA modules · APOD · Mars · Asteroids' },
        { to: '/explore',    label: 'Web Playground',   desc: '9 APIs · Pokémon · Memes · Countries · Quotes' },
        { to: '/summarizer', label: 'Summarizer',       desc: 'Paste long text · get a tight summary' },
        { to: '/yt-dl',      label: 'YouTube DL',       desc: 'Paste a YouTube link · get MP3 or MP4' },
      ],
    },
    {
      // Vault-gated lanes — every link here passes through <VaultGate>
      // which prompts for the password on first visit, then keeps a JWT
      // in localStorage (`sid-vault-token`) until expiry so subsequent
      // clicks bypass the modal.
      title: 'Vault',
      hue: 'var(--fuchsia)',
      vault: true,
      items: [
        { to: '/deepfake', label: 'Persona Studio', desc: 'Face-swap · voice-clone · Vault password required', vault: true },
        { to: '/settings', label: 'Settings',        desc: "Admin · Sid's monitoring panel · server / DB / queues", vault: true },
      ],
    },
  ];

  return (
    <motion.header
      initial={false}
      animate={{ y: hidden ? -110 : 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="vt-navbar fixed inset-x-0 top-3 sm:top-4 z-50 flex justify-center px-3 sm:px-4"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <nav
        aria-label="Main"
        className="glass-surface flex w-full max-w-container items-center justify-between gap-2 rounded-full px-2.5 sm:px-3 py-1.5"
      >
      <NavLink to='/' className="shrink-0 group flex items-center gap-2">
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

      {/* Desktop nav — primary links with a sliding active pill. */}
      <ul className='hidden lg:flex items-center gap-1 font-medium'>
        {primaryLinks.map(l => (
          <li key={l.to}>
            <NavLink to={l.to} className="relative block rounded-full px-4 py-2 text-[14px] font-semibold text-ink-2 transition-colors hover:text-ink-1">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-ink-1/[0.08]"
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
          className="flex items-center gap-2.5 rounded-full border border-line px-3 py-1.5 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1"
        >
          <span>Everything</span>
          <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-2">⌘K</kbd>
        </button>

        <button
          onClick={toggleTheme}
          aria-label='Toggle theme'
          title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}
          className="text-[13px] w-9 h-9 rounded-full flex items-center justify-center text-ink-2 transition-colors hover:text-accent hover:bg-ink-1/[0.06]">
          {theme === 'light' ? <BulbFilled /> : <BulbOutlined />}
        </button>

        {/* Mega-menu — every tool lives here now (no inline pills) */}
        <div className="relative">
          <button
            onClick={() => setMoreOpen(o => !o)}
            aria-expanded={moreOpen}
            className={`group text-[12px] px-3 py-1.5 rounded-full font-semibold transition-[color,background-color,border-color] flex items-center gap-1 whitespace-nowrap border ${
              moreOpen
                ? 'text-ink-1 bg-accent/15 border-accent/40'
                : 'text-ink-2 hover:text-ink-1 border-line hover:border-accent/40 hover:bg-ink-1/[0.05]'
            }`}>
            Workbench
            <svg className={`w-3 h-3 transition-transform ${moreOpen ? 'rotate-180' : 'group-hover:translate-y-0.5'}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
          {moreOpen && (
            <>
              <div className="fixed inset-0 z-40 bg-bg/60 backdrop-blur-[2px]" onClick={() => setMoreOpen(false)} />
              {/* Full-width horizontal mega-menu — categories side-by-side
                  so the whole surface is visible on one glance. */}
              <div
                data-workshop-dropdown
                className="glass-surface fixed top-[72px] left-1/2 -translate-x-1/2 mt-0 rounded-card z-50 overflow-hidden w-[min(1280px,96vw)]">
                <VaultDropdownEntry onAction={() => setMoreOpen(false)} />
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 divide-x divide-line">
                {moreGroups.map((g) => (
                  <div key={g.title} className="p-4 min-w-0">
                    <div className="flex items-center justify-between mb-3">
                      <p className="eyebrow !text-[10px] font-bold flex items-center gap-1.5" style={{ color: g.hue }}>
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: g.hue }} />
                        {g.title}
                      </p>
                      <span className="text-[9px] font-mono text-ink-3">
                        {g.items.length}
                      </span>
                    </div>
                    <ul className="space-y-0.5">
                      {g.items.map(it => (
                        <li key={it.to}>
                          <NavLink to={it.to} onClick={() => setMoreOpen(false)}
                            className={({ isActive }) =>
                              `group flex flex-col px-2.5 py-1.5 rounded-md transition-[background-color,box-shadow] ${
                                isActive
                                  ? 'bg-ink-1/[0.06] ring-1 ring-accent/40'
                                  : 'hover:bg-ink-1/[0.04]'
                              }`}>
                            {({ isActive }) => (
                              <>
                                <span className={`text-[13px] font-semibold transition-colors inline-flex items-start flex-wrap gap-1.5 leading-tight ${
                                  isActive ? 'text-ink-1' : 'text-ink-1/90 group-hover:text-ink-1'
                                }`}>
                                  {it.label}
                                  {it.vault && (
                                    <LockOutlined
                                      className="text-[9px] shrink-0 mt-1"
                                      style={{ color: 'var(--fuchsia)' }}
                                      title="Vault password required" />
                                  )}
                                </span>
                                <span className="text-[10px] leading-snug text-ink-3">
                                  {it.desc}
                                </span>
                              </>
                            )}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                </div>
              </div>
            </>
          )}
        </div>

        <a href="/resume.pdf" target="_blank" rel="noreferrer"
          className="text-[13px] px-4 py-1.5 rounded-full bg-accent text-accent-ink font-semibold whitespace-nowrap
                     transition-shadow hover:shadow-[0_0_24px_-6px_var(--accent)]">
          Resume
        </a>
        <MusicBtn playing={playing} toggleMusic={toggleMusic} />
      </div>

      {/* Mobile: music + hamburger */}
      <div className='flex lg:hidden items-center gap-2'>
        <MusicBtn playing={playing} toggleMusic={toggleMusic} />
        <button onClick={() => setMenuOpen(o => !o)}
          aria-label='Menu' aria-expanded={menuOpen}
          className="w-11 h-11 flex flex-col items-center justify-center gap-1.5 rounded-full transition-colors border border-line bg-ink-1/[0.04] hover:bg-ink-1/[0.08]">
          <span className={`block w-5 h-0.5 rounded-full bg-ink-2 transition-transform duration-300 ${menuOpen ? 'rotate-45 translate-y-[4px]' : ''}`} />
          <span className={`block w-5 h-0.5 rounded-full bg-ink-2 transition-transform duration-300 ${menuOpen ? '-rotate-45 -translate-y-[4px]' : ''}`} />
        </button>
      </div>

      {/* Mobile menu backdrop — closes menu on outside tap. Fades in/out
          on the same Framer Motion timing as the panel so neither pops. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="backdrop"
            className="fixed inset-0 top-16 z-40 bg-bg/60 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile menu — slides down from the top with a subtle ease + fades
          out on close. Every link renders at once (grouped flat list); the
          panel itself scrolls because 35+ links are taller than a phone. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="glass-surface fixed top-[72px] left-3 right-3 z-50 py-4 px-5 flex flex-col gap-1 rounded-3xl
              max-h-[calc(100dvh-88px)] overflow-y-auto overscroll-contain">

          {/* Vault control — same as the desktop dropdown entry */}
          <div className="px-2 pt-2">
            <VaultDropdownEntry onAction={() => setMenuOpen(false)} />
          </div>

          {/* Main pages — the only "always visible" links now */}
          <div className="eyebrow !text-[10px] font-semibold px-2 pt-3 pb-1">Pages</div>
          {primaryLinks.map(l => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) =>
              `min-h-[44px] flex items-center py-2.5 px-2 text-sm font-medium rounded-lg ${isActive ? 'text-accent bg-accent/10' : 'text-ink-2'}`}>
              {l.label}
            </NavLink>
          ))}

          {/* AI Studios + Play groups */}
          {moreGroups.map(g => (
            <div key={g.title}>
              <div className="eyebrow !text-[10px] font-bold px-2 pt-3 pb-1 flex items-center gap-1.5" style={{ color: g.hue }}>
                <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: g.hue }} />
                {g.title}
              </div>
              {g.items.map(it => (
                <NavLink key={it.to} to={it.to} className={({ isActive }) =>
                  `flex flex-col min-h-[44px] justify-center py-2.5 px-2 rounded-lg ${isActive
                    ? 'text-accent bg-accent/10'
                    : 'text-ink-2'
                  }`}>
                  <span className="text-sm font-medium inline-flex items-center gap-1.5">
                    {it.label}
                    {it.vault && (
                      <LockOutlined className="text-[10px]" style={{ color: 'var(--fuchsia)' }}
                        title="Vault password required" />
                    )}
                  </span>
                  <span className="text-[11px] text-ink-3">{it.desc}</span>
                </NavLink>
              ))}
            </div>
          ))}

          <div className="flex items-center gap-2 mt-3">
            <a href="/resume.pdf" target="_blank" rel="noreferrer"
              className="flex-1 text-sm px-4 py-2.5 rounded-full bg-accent text-accent-ink font-semibold text-center min-h-[44px] flex items-center justify-center">
              Resume
            </a>
            <button
              onClick={toggleTheme}
              aria-label='Toggle theme'
              className="w-11 h-11 rounded-full flex items-center justify-center border border-line text-ink-2">
              {theme === 'light' ? <BulbFilled /> : <BulbOutlined />}
            </button>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
      </nav>
    </motion.header>
  );
};

const MusicBtn = ({ playing, toggleMusic }) => (
  <button onClick={toggleMusic}
    className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-[color,background-color,border-color] duration-300 shrink-0 ${
      playing
        ? 'bg-accent/15 text-accent'
        : 'bg-ink-1/[0.04] text-ink-3 hover:text-ink-2 hover:bg-ink-1/[0.08]'
    }`}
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
  </button>
);

// Vault state entry rendered at the TOP of the Workshop dropdown.
// Shows current lock state + a one-click login/logout button.
// Reads from the global VaultContext so every other component reflects
// the change without needing its own modal.
const VaultDropdownEntry = ({ onAction }) => {
  const { isUnlocked, openLoginModal, logout } = useVault();
  const hue = isUnlocked ? 'var(--cat-game)' : 'var(--fuchsia)';
  const tint = (pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
  return (
    <div className="px-4 py-3 border-b border-line"
      style={{ background: `linear-gradient(to right, ${tint(6)}, transparent)` }}>
      <div className="flex items-center gap-3">
        <span className="inline-flex w-9 h-9 rounded-xl items-center justify-center text-base ring-1"
          style={{ background: tint(14), color: hue, '--tw-ring-color': tint(40) }}>
          {isUnlocked ? <UnlockOutlined /> : <LockOutlined />}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink-1">
            Vault {isUnlocked ? 'unlocked' : 'locked'}
          </p>
          <p className="text-[11px] text-ink-3">
            {isUnlocked
              ? 'Editing, deletes & private items visible'
              : 'Log in for editing, deletes & private items'}
          </p>
        </div>
        <button
          onClick={() => {
            if (isUnlocked) logout();
            else openLoginModal();
            onAction?.();
          }}
          className="text-[11px] font-semibold px-3 py-1.5 min-h-[36px] rounded-lg whitespace-nowrap transition-opacity hover:opacity-85 ring-1"
          style={isUnlocked
            ? { background: tint(14), color: hue, '--tw-ring-color': tint(40) }
            : { background: hue, color: 'var(--surface-1)', '--tw-ring-color': tint(40) }}
        >
          {isUnlocked ? 'Log out' : 'Unlock'}
        </button>
      </div>
    </div>
  );
};

export default Navbar;
