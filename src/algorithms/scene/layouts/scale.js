// Things that lie on a scale.
//   intervals  { bars: [[from, to, name?]], row: [line of each], tone, at: { now: 5 } }
//   line       { from, to, points: [5, 9], at: { x: 4 }, span: { left: [0, 4] }, tone: { good: [5] } }
//   plane      { points: [[x, y]], lines: [[i, j, tone?]], shape: [i, j, k] or { of: [i, j, k], tone: 'bad' }, tone }
import { word } from '../words.js'
import { TAG, beside, clamp, laneCount, lanes, most, tones, wide } from './parts.js'

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 100000, 1000000]
function scale(from, to, x0, x1, w) {
  const room = Math.max(1, to - from)
  const each = STEPS.find((s) => ((x1 - x0) / room) * s >= Math.max(24, String(to).length * 8 + 10)) ?? room
  const ticks = []
  for (let t = Math.ceil(from / each) * each; t <= to; t += each) ticks.push(t)
  return { w, at: (v) => x0 + ((v - from) / room) * (x1 - x0), ticks, each: (x1 - x0) / room }
}
const axis = (p, y) => [
  { k: 'axis', t: 'edge', faint: true, v: [p.x0 - 8, y, p.x1 + 8, y, 0] },
  ...p.on.ticks.flatMap((n) => [
    { k: `m${n}`, t: 'edge', faint: true, v: [p.on.at(n), y - 4, p.on.at(n), y + 4, 0] },
    { k: `n${n}`, t: 'text', text: n, size: 11.5, v: [p.on.at(n), y + 18] },
  ]),
]
const names = (s, p, y) => lanes(s.at, p.on).map(([name, i, lane]) => ({ k: `at-${name}`, t: 'tag', text: name, lane, v: [p.on.at(i), y + lane * TAG] }))

const BAR = 26, STEP = 32
const lineOf = (s, i) => s.row?.[i] ?? i
const LETTER = 7.6, SMALL = 6.7 // wide, at the size 12.5 and 11
// Where the name of a bar stands: in it, shorter in it, or beside it where no other bar of its row lies. Else it has none, and the scale below tells.
function nameOf([a, b, name], [x, w], others, W) {
  const plain = name === undefined || name === null, text = plain ? `${word(a)} – ${word(b)}` : word(name), long = text.length * LETTER
  if (long + 10 < w) return { text, inside: true, size: 12.5 }
  const short = plain ? `${word(a)}–${word(b)}` : text, tight = { text: short, inside: true, size: 11 }
  const after = x + w + 6 + long, before = x - 6 - long
  if (after < W && others.every(([ox, ow]) => ox > after + 4 || ox + ow <= x + w)) return { text, start: true, x: x + w + 6 }
  if (others.every(([ox, ow]) => ox + ow < before - 4 || ox >= x) && (before > 0 || !others.length)) return { text, end: true, x: x - 6 }
  return short.length * SMALL + 6 < w ? tight : null
}
export const intervals = {
  plan(states, W) {
    const all = states.flatMap((s) => [...s.bars.flatMap(([a, b]) => [a, b]), ...Object.values(s.at ?? {}).filter((x) => x !== null)])
    const from = Math.min(...all, Infinity), to = Math.max(...all, -Infinity)
    const x0 = 14, x1 = W - 14
    const rows = Math.max(1, most(states, (s) => most(s.bars.map((_, i) => lineOf(s, i) + 1), (x) => x)))
    const on = scale(Number.isFinite(from) ? from : 0, Number.isFinite(to) ? to : 1, x0, x1, W)
    const tags = laneCount(states, on)
    const foot = rows * STEP + 8
    return { w: W, x0, x1, foot, on, h: foot + 24 + tags * TAG + (tags ? 6 : 0) }
  },
  draw(s, p) {
    const tone = tones(s.tone), out = axis(p, p.foot)
    for (const [name, x] of Object.entries(s.at ?? {})) if (x !== null) out.push({ k: `up-${name}`, t: 'edge', tone: 'now', dash: true, v: [p.on.at(x), 0, p.on.at(x), p.foot, 0] })
    const places = s.bars.map(([a, b]) => [p.on.at(a), Math.max(6, p.on.at(b) - p.on.at(a))])
    s.bars.forEach((bar, i) => {
      const [x, w] = places[i], y = lineOf(s, i) * STEP + 2, others = places.filter((_, j) => j !== i && lineOf(s, j) === lineOf(s, i)), name = nameOf(bar, places[i], others, p.w)
      // A narrow bar with round corners would look like an egg.
      out.push({ k: `b${i}`, t: 'cell', text: name?.inside ? name.text : '', size: name?.inside ? name.size : 12.5, round: w < 26 ? 4 : 8, tone: tone(i), v: [x, y, w, BAR] })
      if (name && !name.inside) out.push({ k: `bt${i}`, t: 'text', text: name.text, size: 12.5, start: !!name.start, end: !!name.end, strong: true, halo: true, v: [name.x, y + BAR / 2 + 4.5] })
    })
    return [...out, ...names(s, p, p.foot + 24)]
  },
}

export const line = {
  plan(states, W) {
    const from = Math.min(...states.map((s) => s.from)), to = Math.max(...states.map((s) => s.to))
    const x0 = 16, x1 = W - 16, tops = states.some((s) => s.span) ? 26 : 14, on = scale(from, to, x0, x1, W)
    return { w: W, x0, x1, y: tops, on, h: tops + 26 + laneCount(states, on) * TAG }
  },
  draw(s, p) {
    const tone = tones(s.tone), out = []
    Object.entries(s.span ?? {}).forEach(([name, [a, b, look]], n) => { if (b >= a) out.push({ k: `s-${name}`, t: 'band', text: name, tone: look ?? ['now', 'pair', 'kept'][n % 3], v: [p.on.at(a) - 7, p.y - 24, p.on.at(b) - p.on.at(a) + 14, 34] }) })
    out.push(...axis(p, p.y))
    for (const x of s.points ?? []) out.push({ k: `p${x}`, t: 'node', tone: tone(x), v: [p.on.at(x), p.y, 7] })
    return [...out, ...names(s, p, p.y + 24)]
  },
}

const cornersOf = (s) => s.shape?.of ?? s.shape ?? []
const WAYS = ['above', 'below', 'right', 'left', 'aboveRight', 'aboveLeft', 'belowRight', 'belowLeft', 'farAbove', 'farBelow', 'farRight', 'farLeft'], NAME = 11
export const plane = {
  plan(states, W) {
    const all = states.flatMap((s) => s.points)
    const xs = all.map((q) => q[0]), ys = all.map((q) => q[1])
    const x = Math.min(...xs), y = Math.min(...ys), dx = Math.max(1, Math.max(...xs) - x), dy = Math.max(1, Math.max(...ys) - y)
    const H = clamp(W * 0.62, 220, 340), k = Math.min((W - 60) / dx, (H - 52) / dy)
    let named
    // The side of each name is found when it is drawn first: who only asks for the height does not wait for it.
    const p = { w: W, h: H, x: (v) => W / 2 + (v - x - dx / 2) * k, y: (v) => H / 2 - (v - y - dy / 2) * k, get named() { return (named ??= sides()) } }
    return p
    function sides() {
      const places = [...new Map(all.map((q) => [q.join(), q])).values()], lines = new Map()
      for (const s of states) for (const [a, b] of [...(s.lines ?? []), ...cornersOf(s).map((i, n, list) => [i, list[(n + 1) % list.length]])]) { const ends = [s.points[a], s.points[b]]; lines.set(ends.join(), { t: 'edge', v: ends.flatMap((q) => [p.x(q[0]), p.y(q[1])]) }) }
      const spots = places.map((q) => ({ x: p.x(q[0]), y: p.y(q[1]), r: 7, half: wide(q.join(', '), NAME) / 2 }))
      return new Map(beside(spots, [...lines.values()], { w: W, h: H, order: WAYS, size: NAME }).map(({ way }, i) => [places[i].join(), way]))
    }
  },
  draw(s, p) {
    const tone = tones(s.tone), at = (i) => [p.x(s.points[i][0]), p.y(s.points[i][1])]
    const out = [], corners = cornersOf(s), shape = corners.length > 2 ? corners : []
    if (shape.length) out.push({ k: `shape${shape.join()}`, t: 'poly', tone: s.shape.tone ?? 'good', v: shape.flatMap(at) })
    for (const [a, b, look] of s.lines ?? []) out.push({ k: `l${a}-${b}`, t: 'edge', tone: look, v: [...at(a), ...at(b), 0] })
    // A name keeps its place, and moves aside for the steps in which a line runs through it.
    // Where two points lie on the same place, it is written once.
    const places = s.points.map((q) => q.join()), named = places.flatMap((q, i) => (places.indexOf(q) === i ? [i] : []))
    const sides = shape.map((i, n) => ({ t: 'edge', v: [...at(i), ...at(shape[(n + 1) % shape.length])] }))
    const names = beside(named.map((i) => ({ x: at(i)[0], y: at(i)[1], r: 7, half: wide(s.points[i].join(', '), NAME) / 2, first: p.named.get(places[i]) })), [...out.filter((q) => q.t === 'edge'), ...sides], { w: p.w, h: p.h, order: WAYS, size: NAME })
    s.points.forEach((q, i) => {
      out.push({ k: `p${i}`, t: 'node', tone: tone(i), v: [...at(i), 7] })
      const name = names[named.indexOf(i)], [x, y] = at(i)
      if (!name) return
      const { dx, dy, start, end } = name
      out.push({ k: `n${i}`, t: 'text', text: `${q[0]}, ${q[1]}`, size: NAME, start, end, v: [x + dx, y + dy] })
    })
    return out
  },
}
