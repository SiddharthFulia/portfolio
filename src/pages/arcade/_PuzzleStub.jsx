// Shared "coming soon" viewport for the Nikoli-style logic puzzle pack.
//
// Every puzzle in the pack (Slitherlink, Nurikabe, Nonogram, Hitori,
// Masyu, Kakuro, Lights Out, Bridges/Hashi, Peg Solitaire, Rush Hour)
// renders inside <GameShell> and passes children through to this stub.
// Consistent aesthetic across the pack:
//   • luxe-glass card with dark #0a0a0e-ish backdrop
//   • amber → rose → fuchsia gradient headline
//   • Large emoji glyph + tagline + descriptive blurb
//   • "Cerebral, deduction-first" positioning — no gambling, no luck
//
// Filename prefixed with `_` so it never accidentally gets treated as a
// route target (Codex route table is enumerated by hand in App.jsx, but
// the underscore still signals "internal / shared piece").

import React from 'react'

export default function PuzzleStub({
  title,
  tagline,
  blurb,
  icon = '🧠',
}) {
  return (
    <div className="relative w-full min-h-[60vh] flex items-center justify-center px-6 py-16 select-none">
      {/* Ambient gradient wash so the stub doesn't feel flat inside the
          GameShell chrome. Matches the arcade's amber → rose → fuchsia
          hero gradient. */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background:
            'radial-gradient(ellipse at 25% 20%, rgba(245,158,11,0.18), transparent 55%), radial-gradient(ellipse at 75% 80%, rgba(217,70,239,0.16), transparent 55%)',
        }}
      />

      <div className="relative luxe-glass rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl px-8 py-10 sm:px-12 sm:py-14 max-w-xl text-center shadow-2xl">
        <div className="text-6xl sm:text-7xl mb-5 drop-shadow-lg" aria-hidden>
          {icon}
        </div>

        <h2
          className="text-3xl sm:text-4xl font-bold mb-3 leading-tight"
          style={{
            backgroundImage:
              'linear-gradient(90deg, #fbbf24 0%, #f43f5e 50%, #e879f9 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {title}
        </h2>

        {tagline && (
          <p className="text-[13px] uppercase tracking-[0.18em] text-white/50 font-bold mb-5">
            {tagline}
          </p>
        )}

        {blurb && (
          <p className="text-white/70 text-[15px] leading-relaxed mb-6 max-w-md mx-auto">
            {blurb}
          </p>
        )}

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-4 py-1.5 text-[12px] font-bold uppercase tracking-widest text-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
          Coming soon
        </div>

        <p className="mt-8 text-[11px] uppercase tracking-widest text-white/35">
          Pure deduction · no luck · no RNG
        </p>
      </div>
    </div>
  )
}
