// Vertical eval bar — white-share fill, animates on change.
//
// Theming: the "white advantage" fill derives from --ink-1-c and the
// "black" remainder from --bg-c, so the bar re-skins itself on theme
// flips without any JS. The 50% tick is accent so the neutral line is
// always findable at a glance.
//
// Props:
//   score        — { type: 'cp'|'mate', value: number } | null
//   orientation  — 'white' (default) or 'black' — when black, flip so the
//                  player's colour is at the bottom

const SAT_CP = 500   // ±500cp saturates the bar (any larger pins it at 100/0)

function pct(score) {
  if (!score) return 50
  if (score.type === 'mate') return score.value > 0 ? 99 : 1
  const cp = Math.max(-SAT_CP, Math.min(SAT_CP, score.value))
  return 50 + (cp / (SAT_CP * 2)) * 100
}

export default function EvalBar({ score, orientation = 'white' }) {
  const whitePct = pct(score)
  const shownPct = orientation === 'white' ? whitePct : 100 - whitePct
  return (
    <div
      className="relative w-3 rounded-full overflow-hidden flex flex-col-reverse border border-line bg-bg"
      style={{ aspectRatio: '1 / 20' }}
      role="meter"
      aria-label="Engine evaluation"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(whitePct)}
    >
      <div
        className="bg-ink-1/90 transition-[height] duration-500 ease-out-expo motion-reduce:transition-none"
        style={{ height: `${shownPct}%` }}
      />
      {/* Neutral 50% tick — accent so it reads on both fill and track */}
      <span
        aria-hidden
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-accent/80"
      />
    </div>
  )
}
