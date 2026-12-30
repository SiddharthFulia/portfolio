// Northern lights over a dark ridge, painted with CSS alone. Needs Tailwind CSS 3.4 or 4.
// What you put inside stands in front of the sky.

const KEYFRAMES = `
  @keyframes aurora-sway {
    0%, 100% { transform: translateX(-5%); opacity: 0.8 }
    27% { transform: translate(3%, 3%) scaleY(1.3); opacity: 1 }
    58% { transform: translate(6%, -2%) scaleY(0.75); opacity: 0.6 }
  }
  @keyframes aurora-twinkle { from { opacity: 0.9 } to { opacity: 0.35 } }
`

// Five bands of light, one movement. Each band brings its own numbers, and the tilt keeps them from
// ending in one straight line.
const BANDS = [
  { color: '#10b981', light: 60, top: '0%', height: '72%', rotate: '-4deg', fold: 17, seconds: 12 },
  { color: '#a855f7', light: 38, top: '12%', height: '52%', rotate: '5deg', fold: 23, seconds: 15 },
  { color: '#60a5fa', light: 36, top: '2%', height: '60%', rotate: '-7deg', fold: 13, seconds: 18 },
  { color: '#f472b6', light: 22, top: '14%', height: '44%', rotate: '8deg', fold: 29, seconds: 20 },
  { color: '#14b8a6', light: 32, top: '-6%', height: '66%', rotate: '3deg', fold: 19, seconds: 22 },
]
// The folds of a curtain.
const folds = (width) => `repeating-linear-gradient(92deg, #000, #000a ${width * 0.4}%, #000 ${width}%)`

// Two tiles with the same few dots. Their sizes have no common factor, so the pattern
// doesn't show, and they twinkle in turn.
const DOTS = [[12, 22, 0.8], [31, 71, 0.4], [42, 39, 0.3], [48, 13, 0.4], [67, 48, 0.7], [79, 88, 0.3], [85, 8, 0.3], [93, 35, 0.5]]
  .map(([x, y, size]) => `radial-gradient(circle at ${x}% ${y}%, #fff ${size}px, transparent ${size + 0.9}px)`)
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

// Wider than the sky, or its ends would show. It starts a minute before now: by then the bands are out of step.
const BAND = [
  'absolute -inset-x-[15%] opacity-80 blur-md mix-blend-screen',
  'animate-[aurora-sway_1s_-60s_ease-in-out_infinite] motion-reduce:animate-none',
].join(' ')

const glow = ({ color, light }, brightness) =>
  `linear-gradient(transparent, color-mix(in srgb, ${color} ${light * brightness}%, transparent) 50%, transparent)`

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
      <div className="absolute inset-0 [mask-image:linear-gradient(#000_55%,transparent_90%)]">
        {BANDS.map(({ top, height, rotate, fold, seconds, ...band }) => (
          <div
            key={band.color}
            className={BAND}
            style={{
              top, height, rotate,
              background: glow(band, brightness), maskImage: folds(fold), animationDuration: `${seconds / pace}s`,
            }}
          />
        ))}
      </div>
      {RIDGES.map((ridge) => <div key={ridge.height} className="absolute inset-x-0 bottom-0" style={ridge} />)}
      <div className="relative">{children}</div>
    </div>
  )
}
