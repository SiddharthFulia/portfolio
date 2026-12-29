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
  const hue = (seed >>> 3) % 360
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

/* ── A dish from above, and what goes into it ── */
const FOODS = [
  [/tomato|chil|hot ?sauce|ketchup|passata|paprika|strawberr|raspberr|beetroot|harissa|cherry|red /i, '#c9432f'],
  [/carrot|pumpkin|squash|apricot|orange|salmon|prawn|shrimp|sweet potato/i, '#e08a3c'],
  [/lemon|butter|chee|egg|corn|banana|mustard|saffron|turmeric|oil|honey|parmesan|cheddar/i, '#e6bf4b'],
  [/basil|parsley|coriander|cilantro|spinach|lettuce|lime|pea|broccoli|cabbage|avocado|thyme|mint|celery|leek|spring onion|green|cucumber|oregano|dill|courgette|bay|sage|rosemary|kale/i, '#6f9b45'],
  [/beef|lamb|pork|soy|choco|cinnamon|cumin|coffee|mushroom|stock|nut|bacon|sausage|bread|date|vinegar|brown|clove|ginger/i, '#8d5b36'],
]
const foodHue = (name) => FOODS.find(([is]) => is.test(name))?.[1] || '#e6d9bd'
const SPOTS = [[74, 70, 9], [128, 82, 7], [96, 118, 10], [138, 126, 8], [66, 124, 6], [104, 60, 6], [120, 146, 7], [84, 148, 6], [148, 100, 5]]

export const DrawnDish = memo(function DrawnDish({ name = '', bare = false }) {
  const seed = seedOf(name)
  const [sauce, bits] = of([['#b5552b', '#e9b44c'], ['#d99a3e', '#7da04b'], ['#8a4a2c', '#e8dcc0'], ['#7f9a4a', '#efe3c4'], ['#e3cf9b', '#c9432f'], ['#c9432f', '#8bb055']], seed)
  const pie = /pie|tart|cake|pizza|quiche|cheesecake|brownie|flan|pancake/i.test(name)
  const pasta = /pasta|spaghetti|noodle|linguine|fettuc|tagliat|ramen|lo mein|pad thai|macaroni|lasagn/i.test(name)
  return (
    <svg viewBox={bare ? '38 38 124 124' : '0 0 200 200'} {...fill} style={{ background: bare ? sauce : `linear-gradient(150deg, hsl(${20 + (seed % 5) * 6} 34% 34%), hsl(${16 + (seed % 5) * 6} 38% 20%))` }}>
      {!bare && (
        <>
          <path d="M22 60v80M16 60v18c0 8 12 8 12 0V60M178 60c-8 8-8 34 0 38v42" fill="none" stroke="#d9d3c7" strokeWidth="4" strokeLinecap="round" />
          <circle cx="100" cy="106" r="72" opacity=".35" /><circle cx="100" cy="100" r="72" fill="#f4f0e8" /><circle cx="100" cy="100" r="58" fill="#e4ddd0" />
        </>
      )}
      <circle cx="100" cy="100" r={bare ? 90 : 53} fill={sauce} />
      {pasta && [0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx="100" cy="100" rx={44 - i * 8} ry={38 - i * 7} fill="none" stroke="#f0d58c" strokeWidth="5" transform={`rotate(${i * 37} 100 100)`} />)}
      {SPOTS.map(([x, y, r], i) => ((seed >> i) & 1 || i < 5 ? <circle key={i} cx={x} cy={y} r={r} fill={i % 3 === 2 ? '#fff4dc' : bits} opacity=".92" /> : null))}
      {pie && <path d="M100 100V47M100 100l46 26M100 100l-46 26M100 100V153M100 100l46-26M100 100l-46-26" stroke="#5c2f18" strokeWidth="2.5" opacity=".55" />}
      <path d="M92 92c2-14 18-16 24-8-2 12-14 16-24 8zM108 104c12-4 20 6 16 14-10 2-16-4-16-14z" fill="#5f8b3a" />
      <path d="M58 76c10-20 34-28 54-22" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".35" />
    </svg>
  )
})

/** One ingredient in a small bowl. */
export const DrawnPart = memo(function DrawnPart({ name }) {
  const hue = foodHue(name)
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full">
      <circle cx="50" cy="50" r="38" fill="#d8cdbb" /><circle cx="50" cy="48" r="37" fill="#f3ece0" /><circle cx="50" cy="49" r="29" fill={hue} />
      {[[38, 40, 6], [58, 36, 5], [62, 56, 7], [42, 60, 6], [50, 49, 5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#fff' : '#000'} opacity={i % 2 ? 0.28 : 0.14} />)}
    </svg>
  )
})

/* ── A meme without its picture: its name in its letters, on rays ── */
export const rayHue = (name) => seedOf(name) % 360

export const DrawnMeme = memo(function DrawnMeme({ name = '' }) {
  const seed = seedOf(name)
  const hue = rayHue(name)
  const words = name.split(/\s+/)
  const half = Math.ceil(words.length / 2)
  const line = 'px-[6%] text-center font-black uppercase leading-[1.05] text-white [font-family:Impact,Anton,Arial_Black,sans-serif] [paint-order:stroke] [-webkit-text-stroke:0.16em_#000] text-[clamp(1.25rem,13cqw,4rem)] break-words'
  return (
    <span className="relative flex h-full w-full flex-col justify-between overflow-hidden py-[5%] [container-type:size]" style={{ background: `repeating-conic-gradient(from ${seed % 15}deg at 50% 54%, hsl(${hue} 52% 42%) 0deg 15deg, hsl(${hue} 55% 34%) 15deg 30deg)` }}>
      <span className={line}>{words.slice(0, half).join(' ')}</span>
      <span className={line}>{words.slice(half).join(' ')}</span>
    </span>
  )
})

/* ── A ball that has not opened yet ── */
export const DrawnBall = memo(function DrawnBall({ name = '', hue }) {
  const top = hue || `hsl(${seedOf(name) % 360} 58% 52%)`
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full">
      <ellipse cx="50" cy="87" rx="26" ry="5" opacity=".25" />
      <circle cx="50" cy="50" r="35" fill="#f1f3f7" /><path d="M15 50a35 35 0 0 1 70 0z" fill={top} />
      <path d="M50 85a35 35 0 0 0 35-35c0-6-1.500-11.500-4-16.500C83 62 66 80 34 81c5 2.500 10.500 4 16 4z" fill="#0b1020" opacity=".16" />
      <path d="M15 47h70v6H15z" fill="#1d2230" /><circle cx="50" cy="50" r="11" fill="#1d2230" /><circle cx="50" cy="50" r="6.500" fill="#f1f3f7" />
      <path d="M26 38c4-8 11-13 19-15" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
    </svg>
  )
})

/* ── Somebody stepping out of the portal ── */
export const DrawnGuest = memo(function DrawnGuest({ name = '' }) {
  const seed = seedOf(name)
  return (
    <svg viewBox="0 0 200 200" {...fill} style={{ background: 'radial-gradient(circle at 50% 44%, #eaffb4 0%, #9be84a 26%, #2f9e3c 56%, #0d3b1e 100%)' }}>
      <g fill="none" stroke="#f4ffd0" strokeWidth="9" strokeLinecap="round" opacity=".42" transform={`rotate(${seed % 360} 100 88)`}>
        <path d="M100 88c14-22 44-10 42 18-3 34-48 46-76 22-34-30-20-86 28-98" /><path d="M100 88c-14 22-44 10-42-18 3-34 48-46 76-22 34 30 20 86-28 98" />
      </g>
      <g fill="#0c2415">
        <path d="M30 200c4-40 32-54 70-54s66 14 70 54z" /><path d="M84 126h32v30H84z" />
        <ellipse cx="100" cy="98" rx={30 + (seed % 3) * 3} ry="40" />
        {seed & 1 ? <path d="M66 92 52 76l18 0-8-22 20 12 4-24 16 18 14-20 6 24 22-10-8 22 18 2-16 14c-6-22-62-28-72 0z" /> : <path d="M66 96c-6-40 14-56 36-56s40 14 34 56c-6-24-20-34-36-34s-28 10-34 34z" />}
      </g>
    </svg>
  )
})
