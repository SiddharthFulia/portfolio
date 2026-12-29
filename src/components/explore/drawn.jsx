// What stands in for a picture that did not come, one drawing for each kind of
// thing on the explore pages. They fill their box and take their looks from a
// name, so a wall of them is not one picture many times.
import { memo } from 'react'

/** A number from a name, always the same one. */
const seedOf = (text) => [...String(text)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
const of = (list, seed) => list[seed % list.length]
const fill = { preserveAspectRatio: 'xMidYMid slice', className: 'block h-full w-full' }

/* ── A dog, looking at you ── */
const COATS = [['#c58b52', '#f0dcc0'], ['#7a4e32', '#d9b48c'], ['#39343a', '#c99a6b'], ['#e2c08d', '#fbf1df'], ['#8d8f98', '#eceef2'], ['#a5522d', '#f1d3b5'], ['#efe7da', '#ffffff']]
const EARS = {
  up: ['M58 82C48 52 50 28 58 20c14 8 28 22 34 34z', 'M62 70c-5-18-4-30-1-36 8 6 15 14 19 21z'],
  down: ['M64 56C44 52 30 72 32 104c1 20 14 26 22 14 8-13 10-30 18-44z', null],
  long: ['M66 54C40 54 28 84 30 122c1 26 18 32 26 14 8-20 10-44 18-62z', null],
}
const earsOf = (name) => (/husky|shepherd|terrier|corgi|malamute|akita|shiba|chihuahua|spitz|samoyed|dingo|basenji|pinscher|elkhound|schipperke|papillon|kelpie|heeler|cattle/i.test(name) ? 'up'
  : /hound|spaniel|basset|beagle|cocker|setter|poodle|doodle/i.test(name) ? 'long' : 'down')

export const DrawnDog = memo(function DrawnDog({ name = '' }) {
  const seed = seedOf(name)
  const [coat, light] = of(COATS, seed)
  const [ear, inner] = EARS[earsOf(name)]
  const hue = (seed >> 3) % 360
  return (
    <svg viewBox="0 0 200 200" {...fill} style={{ background: `radial-gradient(circle at 50% 38%, hsl(${hue} 24% 62%), hsl(${hue} 26% 36%))` }}>
      <path d="M26 200c4-44 34-66 74-66s70 22 74 66z" fill={coat} />
      <path d="M72 200c0-30 8-54 28-54s28 24 28 54z" fill={light} />
      {[1, -1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
          <path d={ear} fill={coat} /><path d={ear} fill="#000" opacity=".2" />{inner && <path d={inner} fill={light} opacity=".7" />}
        </g>
      ))}
      <path d="M100 42c32 0 48 21 48 50 0 36-21 62-48 62s-48-26-48-62c0-29 16-50 48-50z" fill={coat} />
      {seed & 4 ? <path d="M100 44c-7 14-9 32-6 48h12c3-16 1-34-6-48z" fill={light} /> : <path d="M106 74c10-10 28-8 34 6 4 14-4 28-16 28s-24-18-18-34z" fill={light} opacity=".45" />}
      <ellipse cx="100" cy="124" rx="27" ry="23" fill={light} />
      <path d="M86 108c0-7 28-7 28 0 0 8-8 15-14 15s-14-7-14-15z" fill="#231c1c" />
      <path d="M100 122v8M100 130c-4 7-14 7-17 1M100 130c4 7 14 7 17 1" fill="none" stroke="#231c1c" strokeWidth="3" strokeLinecap="round" />
      {[78, 122].map((x) => <g key={x}><circle cx={x} cy="90" r="7.5" fill="#231c1c" /><circle cx={x + 2.5} cy="87.5" r="2.4" fill="#fff" /></g>)}
    </svg>
  )
})
