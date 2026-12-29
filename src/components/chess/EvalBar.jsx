// Evaluation bar — White's share of the position. The fill is scaled, not
// resized, so it moves smoothly without layout work.
//
// Props:
//   score        — { type: 'cp'|'mate', value: number } | null
//   orientation  — 'white' (default) or 'black' — the player's colour sits at
//                  the bottom (or on the left when flat)
//   flat         — lie down along the top edge (phones)
//   className    — size and position; the fill lies inside, so it has to be
//                  relative or absolute

const SAT_CP = 600   // beyond ±600cp the curve is nearly flat anyway

export function whiteShare(score) {
  if (!score) return 50
  if (score.type === 'mate') return score.value > 0 ? 100 : 0
  // Soft curve: one pawn is clearly visible, five pawns do not hit the end.
  return 50 + 50 * Math.tanh(score.value / SAT_CP)
}

export const fmtScore = (s) => {
  if (!s) return ''
  if (s.type === 'mate') return `${s.value < 0 ? '−' : ''}M${Math.abs(s.value)}`
  return `${s.value < 0 ? '−' : '+'}${Math.abs(s.value / 100).toFixed(1)}`
}

export default function EvalBar({ score, orientation = 'white', flat = false, className = 'relative h-full min-h-[240px] w-3.5' }) {
  const white = whiteShare(score)
  const share = (orientation === 'white' ? white : 100 - white) / 100
  const whiteLow = orientation === 'white'
  return (
    <div
      className={`overflow-hidden rounded-full ${className}`}
      style={{ background: whiteLow ? '#26262d' : '#f4efe4', boxShadow: '0 0 0 1px var(--line-strong)' }}
      role="meter"
      aria-label={`Evaluation ${fmtScore(score) || 'even'}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(white)}
    >
      <div
        className="absolute inset-0 transition-transform duration-700 ease-out-expo motion-reduce:transition-none"
        style={{
          background: whiteLow ? '#f4efe4' : '#26262d',
          transformOrigin: flat ? '0 50%' : '50% 100%',
          transform: flat ? `scaleX(${share})` : `scaleY(${share})`,
        }}
      />
      <span aria-hidden className={`absolute bg-accent ${flat ? 'inset-y-0 left-1/2 w-px' : 'inset-x-0 top-1/2 h-px'}`} />
    </div>
  )
}
