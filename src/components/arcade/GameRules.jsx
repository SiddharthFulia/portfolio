// <GameRules> — modal rulebook shown when a player taps the "?" button in
// the GameShell top bar. Renders a scrollable stack of {heading, body}
// sections. Purely presentational — the shell owns open/close state.
//
// Usage:
//   <GameRules
//     open={rulesOpen}
//     onClose={() => setRulesOpen(false)}
//     title="Breakout — How to Play"
//     sections={RULES}
//     film="breakout"          // the game whose film stands on top, if it has one
//   />
//
// Design choices (pass 2):
//   • Glass card (token classes only) — it renders inside the GameShell
//     dark island, so tokens resolve dark in both site themes.
//   • Full-screen bottom sheet on mobile, centred card on ≥ md.
//   • Escape and backdrop click both close; close button is ≥44px on touch.
//   • Reduced-motion friendly (no entry animation flash).
//   • Content stays a plain text array — no rich HTML injection, so
//     rulebooks stay easy to grep and diff.

import { useEffect, useRef } from 'react'
import Button from '../ui/Button'
import HowItPlays, { hasFilm } from './how/HowItPlays'

export default function GameRules({
  open,
  onClose,
  title = 'How to play',
  sections = [],
  film,
}) {
  const cardRef = useRef(null)

  // Escape closes. onClose lives in a ref: callers pass a fresh arrow every
  // render, and re-subscribing mid-dispatch dropped the keypress whenever the
  // game underneath re-rendered on it.
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Focus the modal card on open so screen-readers announce it.
  useEffect(() => {
    if (open && cardRef.current) cardRef.current.focus()
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-bg/70 backdrop-blur-sm p-0 md:p-6 [@media(max-height:540px)]:p-1.5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-rules-title"
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${hasFilm(film) ? 'md:max-w-4xl' : 'md:max-w-2xl'} max-h-[92svh] md:max-h-[85svh] [@media(max-height:540px)]:max-h-full rounded-t-2xl md:rounded-2xl glass-surface bg-surface-1/95 flex flex-col outline-none`}
      >
        <header className="flex items-center gap-3 px-5 py-4 [@media(max-height:540px)]:py-1 border-b border-line shrink-0">
          <h2
            id="game-rules-title"
            className="font-poppins font-black text-lg sm:text-xl text-grad flex-1 min-w-0 leading-snug break-words"
          >
            {title}
          </h2>
          <Button
            variant="bare"
            onClick={onClose}
            aria-label="Close rules"
            className="h-11 w-11 sm:h-9 sm:w-9 flex items-center justify-center rounded-lg border border-line-strong hover:border-ink-3 text-ink-2 hover:text-ink-1 hover:bg-ink-1/10 transition-colors"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </Button>
        </header>

        <div data-lenis-prevent className="overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
          {hasFilm(film) && <HowItPlays slug={film} />}
          {sections.length === 0 ? (
            <p className="text-ink-3 text-sm">Rulebook coming soon.</p>
          ) : (
            sections.map((s, i) => (
              <section key={i} className="space-y-1.5">
                <h3 className="font-poppins font-bold text-sm uppercase tracking-wide text-accent">
                  {s.heading}
                </h3>
                <p className="text-ink-2 text-sm leading-relaxed whitespace-pre-line">
                  {s.body}
                </p>
              </section>
            ))
          )}
        </div>

        {/* On a phone held sideways the cross above is enough. */}
        <footer className="px-5 py-3 border-t border-line shrink-0 flex justify-end [@media(max-height:540px)]:hidden">
          <Button variant="primary" onClick={onClose} className="!min-h-[44px] !px-5 !font-semibold">Got it</Button>
        </footer>
      </div>
    </div>
  )
}
