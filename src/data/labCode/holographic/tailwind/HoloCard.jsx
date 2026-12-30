// A foil trading card that tilts and shines under the pointer. Needs Tailwind CSS 3.4 or 4.
import { useState } from 'react'

const STATS = [
  { name: 'Focus', value: 97 },
  { name: 'Night sight', value: 94 },
  { name: 'Hearing', value: 89 },
  { name: 'Patience', value: 92 },
  { name: 'Small talk', value: 41 },
]

// The holder stands still and only floats. The card inside tilts, so what the pointer is
// measured against doesn't move away under it. A finger tilts it and still scrolls (touch-pan-y).
const HOLDER = [
  'mx-auto my-10 w-[min(330px,100%)] touch-pan-y select-none [perspective:800px]',
  'animate-[holo-float_6s_ease-in-out_infinite] motion-reduce:animate-none',
].join(' ')

const CARD = [
  'relative isolate rounded-[18px] border-2 border-transparent p-6 text-sm font-medium text-violet-100',
  'transition-[transform,box-shadow] ease-out motion-reduce:![transform:none]',
].join(' ')

// The foil. On the dark card "color-dodge" lets the pure colours shine and swallows the
// mixed ones: that is what looks like metal and not like a picture of a rainbow.
const FOIL = 'absolute inset-0 -z-10 rounded-2xl mix-blend-color-dodge transition-opacity duration-300'
const LIGHT = 'absolute inset-0 -z-10 rounded-2xl transition-opacity duration-300'
const SEAL = [
  'mx-auto mb-3 grid size-[72px] place-items-center rounded-full border-2 border-transparent',
  'font-mono text-[28px] font-extrabold text-pink-400',
].join(' ')
const STAT = [
  'grid grid-cols-[1fr_auto]',
  "after:col-span-2 after:h-1 after:w-[var(--bar)] after:rounded-sm after:content-[''] after:[background:var(--ink)]",
].join(' ')
const RAINBOW = '#ff0080, #ff8c00 14%, #ffff00 28%, #00ff80 42%, #00c8ff 57%, #6464ff 71%, #c800ff 85%, #ff0080'

const edge = (inside, line) => `${inside} padding-box, ${line} border-box`

export default function HoloCard({ title = 'Night Owl', kind = 'Keeper of the late hours', stats = STATS }) {
  // Where the pointer is on the card, 0 to 1 from the left and from the top.
  const [{ x, y, held }, setAt] = useState({ x: 0.5, y: 0.5, held: false })

  const move = ({ currentTarget, clientX, clientY }) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    setAt({ x: (clientX - left) / width, y: (clientY - top) / height, held: true })
  }

  return (
    <div
      className={HOLDER}
      style={{ animationPlayState: held ? 'paused' : 'running' }}
      onPointerDown={move}
      onPointerMove={move}
      onPointerLeave={() => setAt({ x: 0.5, y: 0.5, held: false })}
    >
      <style>{'@keyframes holo-float { 50% { translate: 0 -10px } }'}</style>
      <article
        className={`${CARD} ${held ? 'duration-100' : 'duration-500'}`}
        style={{
          transform: held ? `rotateX(${(0.5 - y) * 25}deg) rotateY(${(x - 0.5) * 25}deg) scale(1.05)` : 'none',
          background: edge(
            'linear-gradient(160deg, #0f0f1e, #080814)',
            `linear-gradient(${135 + x * 90}deg, #ff0080, #7928ca, #00d4ff, #ff0080)`,
          ),
          boxShadow: `0 10px 40px rgb(0 0 0 / 0.4), 0 0 ${held ? 60 : 20}px rgb(120 80 255 / ${held ? 0.3 : 0.15})`,
        }}
      >
        <div className={FOIL} style={{ opacity: held ? 0.35 : 0.12, background: `linear-gradient(${95 + x * 60}deg, ${RAINBOW})` }} />
        <div
          className={LIGHT}
          style={{
            opacity: held ? 1 : 0,
            background: `radial-gradient(circle at ${x * 100}% ${y * 100}%, #ffffff80, #ffffff26 20%, transparent 60%)`,
          }}
        />

        <p className="mb-3 flex justify-between font-semibold">
          <span>Legendary</span> <span className="text-amber-200">1 of 1</span>
        </p>
        <div
          aria-hidden="true"
          className={SEAL}
          style={{
            background: edge(
              'linear-gradient(135deg, #1a1040, #0a0a20)',
              `conic-gradient(from ${x * 360}deg, #ff0080, #7928ca, #00d4ff, #00ff88, #ff0080)`,
            ),
          }}
        >
          {title[0]}
        </div>
        <h2 className="text-center text-2xl font-bold text-white">{title}</h2>
        <p className="mb-5 mt-1 text-center text-[15px] text-cyan-300">{kind}</p>

        <dl className="grid gap-3">
          {stats.map(({ name, value }, i) => (
            <div
              key={name}
              className={STAT}
              style={{
                '--bar': `${value}%`,
                '--ink': `linear-gradient(90deg, hsl(${280 + i * 30} 100% 65%), hsl(${200 + i * 30} 100% 60%))`,
              }}
            >
              <dt>{name}</dt>
              <dd className="font-semibold text-indigo-300">{value}</dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  )
}
