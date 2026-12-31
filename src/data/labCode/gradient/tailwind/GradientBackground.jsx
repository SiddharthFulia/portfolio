// A box with a gradient that wanders slowly behind its content, or stands still. Needs Tailwind CSS 3.4 or 4.
const GRADIENT = 'linear-gradient(135deg, #6366f1, #ec4899, #f59e0b)'

// A triangle and not a line: along its own stripes a gradient would seem to stand still.
// The layer reaches a quarter of itself over each edge, so 24% never shows its end.
const KEYFRAMES = `
  @keyframes gradient-wander {
    0%, 100% { translate: -24% -16% }
    33% { translate: 24% -4% }
    67% { translate: -2% 24% }
  }
`

const BOX = [
  'relative isolate grid min-h-[380px] place-items-center overflow-hidden rounded-2xl p-8',
  'text-center text-[clamp(28px,6vw,48px)] font-bold text-white',
].join(' ')

// CSS can't move from one gradient to another. So a second layer, twice as wide and high as
// the box, holds the same gradient and wanders. Sliding a finished layer is cheap, painting
// the gradient anew for every picture would not be.
const LAYER = 'absolute -inset-1/2 -z-10 animate-[gradient-wander_24s_ease-in-out_infinite] motion-reduce:hidden'

export default function GradientBackground({ gradient = GRADIENT, moving = true, children = 'Any content' }) {
  return (
    <div className={BOX} style={{ background: gradient }}>
      <style>{KEYFRAMES}</style>
      {moving && <i aria-hidden="true" className={LAYER} style={{ background: gradient }} />}
      {children}
    </div>
  )
}
