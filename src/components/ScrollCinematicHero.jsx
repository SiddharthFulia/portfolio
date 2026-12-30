// ScrollCinematicHero: the film at the top of the home page. 117 WebP frames
// drawn on one canvas, played by scrolling, forwards and backwards.
//
// The page scrolls normally from the first pixel. The stage stands still for a
// short stretch (.film-run) while the film plays; over its second half the film
// settles back into a rounded frame and the page comes up under it. When the
// stretch ends, frame and page scroll on together. All of that movement is in
// effects/landing/useFilm.js; the layout below only says where things rest.
//
// Reduced motion, and phones that can't keep up: one still picture, no stretch.
//
//   npm run extract:hero-frames                      (extracts the frames)

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightOutlined, RightOutlined } from '@ant-design/icons'
import LandingLiquid from './effects/landing/LandingLiquid'
import useEarlyLayout from './effects/landing/earlyLayout'
import useFilm, { FRAME_COUNT, framePath } from './effects/landing/useFilm'
import useHold from './effects/landing/useHold'
import useReturnPlace from './effects/landing/useReturnPlace'
import { useLenis } from './redesign/motion/SmoothScroll'
import { getTier } from '../lib/perfTier'
import { ROLE } from '../data/heads'
import { followText } from './effects/follow-text'

const FIRST_FRAME       = framePath(1)
const FINISHED_FRAME    = framePath(FRAME_COUNT)    // what the landing liquid opens onto
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const SMALL_SCREEN_PX   = 768

// Kept inline: a stylesheet of its own would hold the whole page chunk back.
// svh and lvh don't change when a phone's address bar slides away, so nothing
// here moves with it.
const STYLES = `
/* index.css gives body overflow-x: hidden, which turns body into a scroll box
   and stops position: sticky. clip cuts sideways overflow without that. */
body:has(.film-run) { overflow: clip visible !important; }
.film { position: relative; }
.film-pin { position: sticky; top: 0; padding: 16px 0 28px; }
/* Where the film comes to rest: as wide as the page's column, and low enough
   for the first lines of the page to stand under it. */
.film-dock {
  --w: min(100vw - 32px, var(--container) - 48px);
  width: min(100% - 32px, var(--container) - 48px);
  height: max(min(60svh, var(--w) * 0.478), 52svh);
  margin: 0 auto;
  border-radius: 28px;
  opacity: 0;
  box-shadow: 0 0 110px -24px rgb(244 63 94 / 0.5);
}
[data-theme="light"] .film-dock { box-shadow: 0 18px 60px -22px rgb(90 20 40 / 0.55); }
.film-stage { position: absolute; inset: 0 0 auto; height: 100lvh; overflow: hidden; background: #07070b; }
.film-fore { position: absolute; inset: 0 0 auto; z-index: 10; height: 100svh; }
/* Layers of their own from the start: fading must not redraw the picture around them. */
.film-title [data-leaves], .film-stage > [data-full] { will-change: opacity; }
.film-title h1 { will-change: transform, opacity; }
/* Night behind the words: they have to read over every picture of the film. */
.film-dim { position: absolute; inset: -18% -24%; z-index: -1; background: radial-gradient(closest-side, rgb(7 7 11 / 0.74), rgb(7 7 11 / 0.6) 55%, transparent); }
/* On a phone as wide as the name above it. */
.film-role { font-size: clamp(1.4rem, 7.4vw, 2rem); line-height: 1.2; letter-spacing: -0.02em; white-space: nowrap; }
@media (min-width: 640px) { .film-role { font-size: clamp(2rem, 0.85rem + 3vw, 2.75rem); } }
.film-run { height: max(90svh, 480px); }
@media (min-width: 768px) { .film-pin { padding-top: 24px; } .film-dock { --w: min(100vw - 48px, var(--container) - 48px); width: min(100% - 48px, var(--container) - 48px); } }
@media (max-aspect-ratio: 1/1) { .film-dock { height: 56svh; } .film-run { height: 80svh; } }
.film[data-still] { height: 100svh; }
.film[data-still] .film-stage { height: 100%; }
@media (max-height: 500px) { /* a phone on its side: everything between the menu and the sign */
  .film-title { padding-top: 76px; padding-bottom: 44px; }
  .film-title h1 { margin-bottom: 0; font-size: 2.5rem; }
  .film-title .film-role { font-size: 1.8rem; }
  .film-title .film-line { margin: 6px auto 16px; }
}

/* The one sign that there is more: a thread of light running off the screen. */
.film-sign {
  position: absolute; bottom: 0; left: 50%; transform: translate(-50%, 0);
  display: flex; flex-direction: column; align-items: center; gap: 12px; will-change: transform, opacity;
  min-width: 88px; padding-top: 12px;
  color: rgb(255 255 255 / 0.92); font-size: 14px; font-weight: 500; line-height: 1;
  text-shadow: 0 0 12px rgb(0 0 0 / 0.9);
}
.film-sign:focus-visible { outline: 2px solid #fff; outline-offset: 4px; border-radius: 8px; }
.film-thread { position: relative; width: 1px; height: 60px; overflow: hidden; background: linear-gradient(rgb(255 255 255 / 0.12), rgb(255 255 255 / 0.4)); }
.film-thread::after {
  content: ""; position: absolute; inset: 0 0 auto; height: 28px;
  background: linear-gradient(transparent, #ff5d73 55%, #fff);
  animation: film-thread 2.4s cubic-bezier(0.6, 0, 0.3, 1) infinite;
}
.film-sign[data-gone] { pointer-events: none; }
@media (max-height: 500px) { .film-sign { padding: 15px 0; } .film-thread { display: none; } }
.film-sign[data-gone] .film-thread::after { animation-play-state: paused; }
@keyframes film-thread { from { transform: translateY(-28px); } 75%, to { transform: translateY(60px); } }
@media (prefers-reduced-motion: reduce) { .film-thread::after { animation: none; transform: translateY(32px); } }
`

const matches = (q) => { try { return window.matchMedia(q).matches } catch { return false } }
const pickMode = () => {
  const small = window.innerWidth < SMALL_SCREEN_PX
  if (matches(REDUCED_MOTION_QUERY) || (small && getTier() === 'low')) return 'still'
  if (!window.CSS?.supports('height: 1svh') || !window.CSS.supports('overflow: clip')) return 'still' // old browser: no pinning
  return small ? 'mobile' : 'full'
}

export default function ScrollCinematicHero({
  title    = 'Siddharth Fulia',
  role     = ROLE,
  subtitle = 'I build AI agents, the backends they run on, and the interfaces on top.',
  ctaPrimary   = { label: 'Contact Me',    href: '/contact'  },
  ctaSecondary = { label: 'View Projects', href: '/projects' },
}) {
  const trackRef     = useRef(null)
  const dockRef      = useRef(null)
  const runRef       = useRef(null)
  const stageRef     = useRef(null)
  const posterRef    = useRef(null)
  const canvasRef    = useRef(null)
  const liquidRef    = useRef(null)
  const shadesRef    = useRef([])
  const titleRef     = useRef(null)
  const contentRef   = useRef(null)
  const signRef      = useRef(null)
  const progressRef  = useRef(0)     // 0..1 along the stretch

  const lenis = useLenis()
  const [mode, setMode] = useState(pickMode)     // 'full' | 'mobile' | 'still'
  const still = mode === 'still'

  // Reduced motion can be switched, and a phone can turn out to be too slow,
  // while the page is open. The second only counts while the film stands still,
  // because the page gets shorter.
  useEffect(() => {
    const mq = window.matchMedia(REDUCED_MOTION_QUERY)
    const onMotion = () => setMode(pickMode())
    const onTier = () => { if (progressRef.current === 0 && pickMode() === 'still') setMode('still') }
    mq.addEventListener('change', onMotion)
    const tier = new MutationObserver(onTier)
    tier.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] })
    return () => { mq.removeEventListener('change', onMotion); tier.disconnect() }
  }, [])

  useFilm({
    mode, lenis, progressRef,
    refs: {
      track: trackRef, stage: stageRef, dock: dockRef, run: runRef, canvas: canvasRef,
      liquid: liquidRef, title: titleRef, sign: signRef, shades: shadesRef,
    },
  })
  useHold(still ? null : lenis)
  useReturnPlace(lenis)
  useEarlyLayout()

  const glideTo = (y) => (lenis ? lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: 'smooth' }))
  const onSign = (e) => {
    const below = document.getElementById('below')
    if (!below || still) return // the plain link does it
    e.preventDefault()
    glideTo(below.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(below).scrollMarginTop) || 0))
  }
  // Tabbing back up to the buttons brings the title back with them.
  const onTitleFocus = () => { if (progressRef.current > 0.3) glideTo(0) }

  const shade = (i, full, style, className = '') => (
    <div
      ref={(el) => { shadesRef.current[i] = el }}
      data-full={full}
      aria-hidden
      className={`absolute inset-0 pointer-events-none ${className}`}
      style={{ opacity: full, ...style }}
    />
  )

  return (
    <section ref={trackRef} className="film" data-still={still ? '' : undefined} aria-label="Cinematic intro">
      <style>{STYLES}</style>
      <div className={still ? undefined : 'film-pin'}>
        {!still && <div ref={dockRef} aria-hidden className="film-dock" />}

        {/* Dark in both site themes. Around the frame the page itself shows. */}
        <div ref={stageRef} data-theme="dark" className="film-stage">
          <div className="landing-scene absolute inset-0">
            <img
              ref={posterRef}
              src={FIRST_FRAME}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
              loading="eager"
              decoding="async"
              fetchpriority="high"
            />
            {!still && (
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full"
                aria-hidden="true"
              />
            )}
            <div ref={liquidRef} className="pointer-events-none absolute inset-0">
              <LandingLiquid
                film={FINISHED_FRAME}
                rootRef={stageRef}
                posterRef={posterRef}
                contentRef={contentRef}
                progressRef={progressRef}
              />
            </div>
          </div>

          {/* Vignette, crimson glow and grain. They lift as the film settles. */}
          {shade(0, 1, { background:
            'radial-gradient(120% 80% at 50% 35%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.85) 100%)' })}
          {shade(1, 1, { background:
            'radial-gradient(50% 35% at 50% 50%, rgba(239,68,68,0.18) 0%, rgba(239,68,68,0) 70%)',
            mixBlendMode: 'screen' })}
          {shade(2, 0.06, { backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
            backgroundSize: '200px 200px' }, 'mix-blend-overlay')}

          {/* Foreground */}
          <div ref={titleRef} onFocus={onTitleFocus} className="film-title film-fore w-full grid place-items-center px-6">
            <div ref={contentRef} className="relative isolate max-w-3xl text-center">
              <div data-leaves aria-hidden className="film-dim" />
              <h1 ref={followText} data-leaves className="font-poppins font-black text-white leading-[1.05]
                             text-[clamp(2rem,10vw,2.75rem)] sm:text-[clamp(2.75rem,7vw,5.5rem)] mb-1 sm:mb-2
                             [text-shadow:0_0_20px_rgba(0,0,0,0.85),0_2px_36px_rgba(0,0,0,0.65)]">
                {title.split(' ').map((word, idx, arr) => (
                  <span key={idx} className={idx === arr.length - 1 ? 'text-rose-500' : ''}>
                    {word}{idx < arr.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </h1>

              <p data-leaves className="film-role font-poppins font-semibold text-white
                            [text-shadow:0_0_16px_rgba(0,0,0,0.85),0_1px_3px_rgba(0,0,0,0.7)]">
                {role}
              </p>

              <p data-leaves className="film-line mx-auto mb-8 mt-4 max-w-[36rem] font-medium leading-relaxed text-white
                            text-[clamp(1rem,1.4vw,1.2rem)] [text-wrap:balance]
                            [text-shadow:0_0_12px_rgba(0,0,0,0.85),0_1px_2px_rgba(0,0,0,0.7)]">
                {subtitle}
              </p>

              <div className="flex items-center justify-center gap-3 flex-wrap">
                <Link data-leaves to={ctaPrimary.href}
                  className="group inline-flex items-center gap-2 px-5 py-3 rounded-xl
                             bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm
                             shadow-[0_8px_32px_rgba(244,63,94,0.45)] hover:shadow-[0_12px_44px_rgba(244,63,94,0.6)]
                             transition-[color,background-color,border-color,box-shadow] min-h-[44px]">
                  {ctaPrimary.label}
                  <ArrowRightOutlined className="text-[12px] transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link data-leaves to={ctaSecondary.href}
                  className="group inline-flex items-center gap-2 px-5 py-3 rounded-xl
                             border border-white/20 bg-white/[0.04] backdrop-blur-xl
                             text-white/90 hover:text-white hover:border-white/40
                             font-semibold text-sm transition-[color,background-color,border-color,box-shadow] min-h-[44px]">
                  {ctaSecondary.label}
                  <RightOutlined className="text-[10px] opacity-70 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="film-fore pointer-events-none">
            <a ref={signRef} href="#below" onClick={onSign} className="film-sign pointer-events-auto">
              <span>Scroll<span className="sr-only"> to the page</span></span>
              <span aria-hidden className="film-thread" />
            </a>
          </div>
        </div>
      </div>
      {!still && <div ref={runRef} aria-hidden className="film-run" />}
      {/* The still picture simply dissolves into the page. */}
      {still && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 md:h-48"
          style={{ background: 'linear-gradient(to bottom, transparent, var(--bg))' }}
        />
      )}
    </section>
  )
}
