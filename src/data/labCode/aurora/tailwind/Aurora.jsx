// Northern lights over a dark ridge, painted with CSS alone. Needs Tailwind CSS 3.4 or 4.
// What you put inside stands in front of the sky.

const KEYFRAMES = `
  @keyframes aurora-sway {
    0%, 100% { transform: scaleY(1); opacity: 0.8 }
    27% { transform: translateY(3%) scaleY(1.3); opacity: 1 }
    58% { transform: translateY(-2%) scaleY(0.75); opacity: 0.6 }
  }
  @keyframes aurora-twinkle { from { opacity: 0.9 } to { opacity: 0.35 } }
`

// Five bands of light, one movement. Each band brings its own numbers.
const BANDS = [
  { color: '#10b981', light: 60, top: '5%', height: '55%', seconds: 12 },
  { color: '#a855f7', light: 45, top: '10%', height: '50%', seconds: 15 },
  { color: '#60a5fa', light: 38, top: '2%', height: '60%', seconds: 18 },
  { color: '#f472b6', light: 32, top: '8%', height: '48%', seconds: 20 },
  { color: '#14b8a6', light: 25, top: '0%', height: '52%', seconds: 22 },
]

// Two tiles with the same few dots. Their sizes have no common factor, so the pattern
// doesn't show, and they twinkle in turn.
const DOTS = ['1.5px 12% 22%', '1px 31% 71%', '1px 48% 13%', '1.5px 67% 48%', '1px 79% 88%', '1px 93% 35%']
  .map((dot) => dot.replace(/(\S+) (.+)/, 'radial-gradient($1 $1 at $2, #fff, transparent)'))
  .join(', ')
const STARS = 'absolute inset-0 animate-[aurora-twinkle_4s_ease-in-out_infinite_alternate] motion-reduce:animate-none'

// Two rows of mountains, cut out of a flat colour.
const RIDGES = [
  { height: 160, background: '#0a0f1a', clipPath: `polygon(0 70%, 4% 55%, 8% 62%, 14% 40%, 19% 52%, 24% 32%, 33% 47%,
    39% 27%, 45% 42%, 53% 20%, 58% 35%, 63% 22%, 72% 40%, 76% 27%, 81% 45%, 89% 25%, 100% 48%, 100% 100%, 0 100%)` },
  { height: 100, background: '#050914', clipPath: `polygon(0 60%, 6% 35%, 11% 50%, 17% 20%, 22% 45%, 33% 12%, 39% 35%,
    50% 8%, 56% 30%, 61% 5%, 67% 28%, 72% 0, 78% 25%, 83% 8%, 94% 30%, 100% 15%, 100% 100%, 0 100%)` },
]

const SKY = [
  'relative min-h-[min(62vh,560px)] overflow-hidden rounded-xl',
  '[background:radial-gradient(at_50%_0%,#0c1222,#030712_60%,#010409)]',
].join(' ')

const glow = ({ color, light }, brightness) =>
  `linear-gradient(transparent 5%, color-mix(in srgb, ${color} ${light * brightness}%, transparent) 50%, transparent 95%)`

export default function Aurora({
  brightness = 1, // 0.5 is faint, 1.5 is a storm
  pace = 1,       // 2 is twice as fast
  children,
}) {
  return (
    <div className={SKY}>
      <style>{KEYFRAMES}</style>
      <div className={STARS} style={{ backgroundImage: DOTS, backgroundSize: '307px 263px' }} />
      <div className={STARS} style={{ backgroundImage: DOTS, backgroundSize: '419px 367px', animationDelay: '-2s' }} />
      <div className="absolute inset-0 [mask-image:linear-gradient(#000_60%,transparent_95%)]">
        {BANDS.map(({ top, height, seconds, ...band }) => (
          <div
            key={band.color}
            className="absolute inset-x-0 animate-[aurora-sway_1s_ease-in-out_infinite] mix-blend-screen motion-reduce:animate-none"
            style={{ top, height, background: glow(band, brightness), animationDuration: `${seconds / pace}s` }}
          />
        ))}
      </div>
      {RIDGES.map((ridge) => <div key={ridge.height} className="absolute inset-x-0 bottom-0" style={ridge} />)}
      <div className="relative">{children}</div>
    </div>
  )
}
