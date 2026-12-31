// How each game of /codex is played to a good moment for its card. Used by
// capture-media.mjs, which films it from there on: the still and the clip come
// out of the same round, and the clip begins with the still.
//
//   GAMES=1 FILTER==codex-galaga node scripts/capture-media.mjs
//
// Time and chance belong to the camera (clockwork below): a frame is 1/60 s
// however long it takes, and Math.random() starts from `seed`, so a round goes
// the same way every time. A new picture of the same game: another seed.
//
//   peek    how the state of a round begins in the built code, after its `{`.
//           The player then gets that state as `s`; without it, `s` starts
//           as {} and keeps what play() writes into it
//   store   what the browser remembers from before: levels, difficulty
//   seed    1 if not said
//   play(s, hand, n)   before every frame n
//             hand.key('ArrowLeft', down) · hand.tap('Space')
//             hand.mouse('move' | 'down' | 'up', x, y)   on the 1600 x 1000 picture
//             hand.spot(box, x, y)   where a spot of the game's world is on it;
//             `box` is the one the board gives to stageCanvas()
//   ready(s, n)        true: the filming starts with this frame
//   after   so many frames later, 0 if not said
//   still   which of the 150 frames of the clip is the picture on the card
//   first   true: the first round the game makes is the one, not the newest
//   path    where the game is, if not at /codex/<slug>: then only `how` is filmed
//   rest    real milliseconds a frame waits, for games that think in a worker
//   how     the film in "How to play" (components/arcade/how), with HOW=1:
//             seconds   how long it is
//             lines     [[second, 'What to do.'], …], two to four, true at that second
//             touch     the same lines for a phone, where the words differ
//             from(s, n)   true: it begins with this frame; else with the first
//             play, store, peek, seed, rest   where they differ from the card's
//           The keys and the hand are written down and drawn over it by the page.

import { readFileSync } from 'node:fs'
import { PICTURES } from '../src/pages/arcade/Nonogram/pictures.js'
import { STAGE_ONLY } from './media-shots.mjs'

const MODE = (slug, mode) => ({ [`codex.${slug}.difficulty`]: JSON.stringify(mode) })

// Somebody at one of the drawn tables (tabletop/Desk.jsx). The board shows a hand
// over every spot that means something now: feel for those, go to one, press.
// Where a piece is taken up first, the spots that are new after that press are
// where it can go, and it goes as far ahead as it can. s.done counts the moves.
const atTheTable = (s, hand) => {
  const board = document.querySelector('.tt-board'), r = board.getBoundingClientRect(), STEPS = 34
  s.at ??= [r.right - 30, r.bottom - 30]
  if (!s.goal) {
    if ((s.wait = (s.wait ?? 0) + 1) % 12) return
    const open = []
    for (let i = 0; i < STEPS; i++) for (let k = 0; k < STEPS; k++) {
      const x = r.left + ((k + 0.5) / STEPS) * r.width, y = r.top + ((i + 0.5) / STEPS) * r.height
      hand.mouse('move', x, y)
      if (board.style.cursor === 'pointer') open.push([x, y])
    }
    hand.mouse('move', ...s.at)
    const near = ([x, y], list) => list.some(([a, b]) => Math.hypot(a - x, b - y) < r.width / STEPS / 2)
    const fresh = s.held ? open.filter((p) => !near(p, s.held)) : open
    if (!fresh.length) { if (s.held) s.held = null; return }
    // The middle of the patch that belongs to the spot, not its edge.
    const first = s.held && s.ahead ? fresh.reduce((m, p) => (p[1] < m[1] ? p : m)) : fresh[Math.floor(Math.random() * fresh.length)]
    const patch = fresh.filter((p) => Math.hypot(p[0] - first[0], p[1] - first[1]) < r.width * (s.patch ?? 0.045))
    s.goal = [0, 1].map((i) => patch.reduce((sum, p) => sum + p[i], 0) / patch.length)
    s.from = s.at; s.way = 0; s.open = open
    return
  }
  s.way++
  const t = Math.min(1, s.way / 22), e = t * t * (3 - 2 * t)
  s.at = [0, 1].map((i) => s.from[i] + (s.goal[i] - s.from[i]) * e)
  hand.mouse('move', ...s.at)
  if (s.way < 27) return
  hand.mouse('down', ...s.at); hand.mouse('up', ...s.at)
  if (s.takes && !s.held) s.held = s.open
  else { s.held = null; s.done = (s.done ?? 0) + 1 }
  s.goal = null; s.wait = 0
}

// A hand that glides to a spot in so many frames; true as soon as it is there.
const glide = (me, hand, to, frames = 22) => {
  if (me.to !== String(to)) { me.to = String(to); me.from = me.at ?? to; me.way = 0 }
  const t = Math.min(1, ++me.way / frames), e = t * t * (3 - 2 * t)
  me.at = [0, 1].map((i) => me.from[i] + (to[i] - me.from[i]) * e)
  hand.mouse('move', ...me.at)
  return t === 1
}

// A player with that hand who keeps what they know in `me`. With `slug` they also
// have the functions of that game's engine to think with.
const player = (play, slug) => `(() => {
  ${slug ? readFileSync(new URL(`../src/pages/arcade/${slug}/engine.js`, import.meta.url), 'utf8').replace(/^export (?=const|function|let)/gm, '') : ''}
  { const me = {}, glide = ${glide}; return ${play} }
})()`

// Somebody who thinks at a board of two. choose(s, me) says which spots to press one
// after the other, in parts of the board's width and height, or nothing when it is not
// their turn. window.moves counts what they have done.
const thinks = (slug, choose, board = '.tt-board') => player(`(s, hand) => {
  const r = document.querySelector('${board}').getBoundingClientRect()
  me.at ??= [r.right - 30, r.bottom - 30]
  if (!me.goals?.length) {
    me.still = (me.still ?? 0) + 1
    if (me.still < 16) return
    me.goals = (${choose})(s, me) ?? []
    if (!me.goals.length) me.still = 6
    return
  }
  const [x, y] = me.goals[0]
  if (!glide(me, hand, [r.left + x * r.width, r.top + y * r.height], 24) || ++me.still < 48) return
  hand.mouse('down', ...me.at); hand.mouse('up', ...me.at)
  me.goals.shift(); me.still = me.goals.length ? 28 : 0; me.to = null
  if (!me.goals.length) window.moves = (window.moves ?? 0) + 1
}`, slug)
const FOUR = thinks('connect-four', () => {
  const cols = document.querySelector('.cf-cols')
  if (cols.dataset.wait || document.querySelector('.cf-discs[data-over]')) return null
  const board = emptyBoard() // from my side: the computer's own thoughts, turned round
  for (const d of document.querySelectorAll('.cf-discs .cf-disc')) board[idx(+d.style.getPropertyValue('--r'), +d.style.getPropertyValue('--c'))] = 3 - d.dataset.who
  return [[(0.8 + pickAiMove(board, 5, 0, 1).move) / 7.6, 0.3]]
}, '.cf-cols')

// The pencil puzzles keep their round in the browser, solution included, from the
// first move on. So a hand makes any move, reads the round and takes the move back.

// Slitherlink and Masyu: the whole loop in one stroke.
const LOOP = (s, hand, n) => {
  const slug = location.pathname.split('/').pop(), [more, pad] = slug === 'masyu' ? [0, 0.8] : [1, 0.45], box = document.querySelector('.loop-field').getBoundingClientRect()
  if (!s.ring) {
    const game = JSON.parse(localStorage.getItem(`codex.${slug}.game`))
    if (!game) { if (n % 4 === 0) { const at = [box.left + box.width * (0.3 + n / 100), box.top + box.height * 0.3]; hand.mouse('down', ...at); hand.mouse('up', ...at) } return }
    const { n: size, answer } = game.puzzle, cols = size + more, next = Array.from({ length: cols * cols }, () => [])
    answer.forEach((m, e) => {
      if (m !== 1) return
      const down = e - cols * (cols - 1), a = down < 0 ? e + Math.floor(e / (cols - 1)) : down, b = down < 0 ? a + 1 : a + cols
      next[a].push(b); next[b].push(a)
    })
    s.cols = cols
    s.ring = [next.findIndex((l) => l.length)]
    for (let was = -1, at = s.ring[0]; ;) { const to = next[at].find((p) => p !== was); was = at; at = to; s.ring.push(at); if (at === s.ring[0]) break }
    s.k = 0
    s.from = n + 6
    hand.tap('KeyZ')
    return
  }
  if (n < s.from || n % 4 || s.k > s.ring.length) return
  const c = box.width / (s.cols - 1 + 2 * pad), at = (p) => [box.left + (p % s.cols + pad) * c, box.top + (Math.floor(p / s.cols) + pad) * c]
  if (s.k === s.ring.length) hand.mouse('up', ...at(s.ring[0]))
  else hand.mouse(s.k ? 'move' : 'down', ...at(s.ring[s.k]))
  s.k++
}

// Nurikabe and Hitori: one square after the other, each beside the last if there is one.
const SHADE = (s, hand, n) => {
  const slug = location.pathname.split('/').pop(), box = document.querySelector('.shade-field').getBoundingClientRect(), step = slug === 'hitori' ? 14 : 6
  const press = (i, size) => { const at = [box.left + (i % size + 0.5) * box.width / size, box.top + (Math.floor(i / size) + 0.5) * box.height / size]; hand.mouse('down', ...at); hand.mouse('up', ...at) }
  if (!s.plan) {
    const game = JSON.parse(localStorage.getItem(`codex.${slug}.game`))
    if (!game) { if (n % 4 === 0) press(n / 4, 8); return }
    const { n: size, answer } = game.puzzle, all = answer.flatMap((m, i) => (m === 1 ? [i] : []))
    s.size = size
    s.plan = []
    while (all.length) {
      const near = all.findIndex((i) => s.plan.some((j) => (Math.abs(i - j) === 1 && Math.floor(i / size) === Math.floor(j / size)) || Math.abs(i - j) === size))
      s.plan.push(...all.splice(Math.max(0, near), 1))
    }
    s.from = n + 6
    hand.tap('KeyZ')
    return
  }
  if (n >= s.from && n % step === 0 && s.plan.length) press(s.plan.shift(), s.size)
}

// "How to play" of the six pencil puzzles: a mouse that glides solves an easy
// board. `way` holds its steps: [where, frames to get there, what it does there,
// frames it rests], and the film starts when `show` of them are left.
const TEACH = (s, hand, n) => {
  const slug = location.pathname.split('/').pop(), box = document.querySelector('.loop-field, .shade-field, .kk-field, .hashi').getBoundingClientRect()
  const on = (x, y) => [box.left + x * box.width, box.top + y * box.height]
  if (!s.way) {
    const game = JSON.parse(localStorage.getItem(`codex.${slug}.game`))
    if (!game) {
      if (slug === 'kakuro') { if (!n) hand.tap('Digit1') } else if (slug === 'bridges-hashi') {
        const k = Math.floor(n / 3) % 42, r = Math.floor(k / 6), at = (q) => on((q + 0.62) / 7.24, (r + 0.62) / 7.24)
        hand.mouse(['down', 'move', 'up'][n % 3], ...at(k % 6 + (n % 3 ? 1 : 0)))
      } else if (n % 4 === 0) { hand.mouse('down', ...on(0.3 + n / 100, 0.3)); hand.mouse('up', ...on(0.3 + n / 100, 0.3)) }
      return
    }
    hand.mouse('up', ...on(0.5, 0.5))
    hand.tap('KeyZ')
    const p = game.puzzle, per = (count, most) => Math.min(most, 560 / count), near = (list, a, far) => list.splice(list.indexOf(list.reduce((x, y) => (far(a, y) < far(a, x) ? y : x))), 1)[0]
    s.way = [[on(0.62, 0.55), 30]]
    if (slug === 'slitherlink' || slug === 'masyu') {
      const [cols, pad] = slug === 'masyu' ? [p.n, 0.8] : [p.n + 1, 0.45], wide = cols - 1 + 2 * pad, at = (v) => on((v % cols + pad) / wide, (Math.floor(v / cols) + pad) / wide), next = Array.from({ length: cols * cols }, () => [])
      p.answer.forEach((m, e) => {
        if (m !== 1) return
        const down = e - cols * (cols - 1), a = down < 0 ? e + Math.floor(e / (cols - 1)) : down, b = down < 0 ? a + 1 : a + cols
        next[a].push(b); next[b].push(a)
      })
      const ring = [next.findIndex((l) => l.length)]
      while (ring.length < 2 || ring.at(-1) !== ring[0]) ring.push(next[ring.at(-1)].find((v) => v !== ring.at(-2)))
      s.way.push([at(ring[0]), 24, 'down', 6])
      for (let k = 1, run = 1; k < ring.length; k++, run++) if (!ring[k + 1] || ring[k + 1] - ring[k] !== ring[k] - ring[k - 1]) { s.way.push([at(ring[k]), Math.round(run * per(ring.length, 22)), k === ring.length - 1 ? 'up' : '']); run = 0 }
    } else if (slug === 'nurikabe' || slug === 'hitori') {
      const dark = p.answer.flatMap((m, i) => (m === 1 ? [i] : [])), beat = per(dark.length, slug === 'hitori' ? 54 : 40), far = (a, b) => Math.hypot(a % p.n - b % p.n, Math.floor(a / p.n) - Math.floor(b / p.n))
      for (let i = 0; dark.length;) { i = near(dark, i, far); s.way.push([on((i % p.n + 0.5) / p.n, (Math.floor(i / p.n) + 0.5) / p.n), Math.round(beat * 0.6), 'click', Math.round(beat * 0.4)]) }
    } else if (slug === 'kakuro') {
      const all = p.sol.flatMap((d, i) => (d ? [[`#kk-${i}`, d]] : []))
      s.way = all.slice(0, -7).flatMap(([cell, d]) => [[cell, 1, 'click', 1], [`.number-key:nth-child(${d})`, 1, 'click', 1]])
      s.way.push([on(0.62, 0.55), 70], [on(0.62, 0.55), 30], ...all.slice(-7).flatMap(([cell, d]) => [[cell, 26, 'click', 10], [`.number-key:nth-child(${d})`, 26, 'click', 12]])) // the wheels come to rest first
      s.show = 15
    } else {
      const lanes = p.isles.flatMap(([r, q]) => [[0, 1], [1, 0]].flatMap(([dr]) => {
        const to = p.isles.filter(([y, x]) => (dr ? x === q && y > r : y === r && x > q)).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]
        return to ? [[[r, q], to]] : []
      })).flatMap((lane, e) => Array(p.answer[e]).fill(lane))
      const beat = per(lanes.length, 42), at = ([r, q]) => on((q + 0.62) / (p.n + 0.24), (r + 0.62) / (p.n + 0.24)), far = (a, [b]) => Math.hypot(a[0] - b[0], a[1] - b[1])
      for (let i = [0, 0]; lanes.length;) { const [a, b] = near(lanes, i, far); i = b; s.way.push([at(a), Math.round(beat * 0.35), 'down', 2], [at(b), Math.round(beat * 0.45), 'up', Math.round(beat * 0.1)]) }
    }
    s.show ??= s.way.length
    s.at = on(0.72, 0.62)
    return
  }
  if (!s.way.length) return
  const [where, over, what, rest = 0] = s.way[0]
  if (typeof where === 'string') { const b = document.querySelector(where).getBoundingClientRect(); s.to = [b.left + b.width / 2, b.top + b.height / 2] } else s.to = where
  s.t = (s.t ?? 0) + 1
  const f = Math.min(1, s.t / over), go = f * f * (3 - 2 * f)
  if (f < 1 || s.t === over) hand.mouse('move', s.at[0] + (s.to[0] - s.at[0]) * go, s.at[1] + (s.to[1] - s.at[1]) * go)
  if (s.t === over) {
    if (what === 'down' || what === 'click') hand.mouse('down', ...s.to)
    if (what === 'up' || what === 'click') hand.mouse('up', ...s.to)
    if (what === 'click' && slug === 'kakuro') document.elementFromPoint(...s.to).click()
  }
  if (s.t >= over + rest) { s.at = s.to; s.t = 0; s.way.shift() }
}
const LESSON = (slug, lines, touch) => ({ seconds: 14, lines, touch, play: TEACH, store: { ...MODE(slug, 'Easy'), [`codex.${slug}.coach`]: 'done' }, from: (s) => s.way && s.way.length === s.show })

// A new round, with dice of its own and others for what is only drawn: so a film
// goes the same way every time, however long the camera had to wait before it.
const afresh = (seed) => {
  const dice = (a) => () => (a = (a * 48271) % 2147483647) / 2147483647
  Math.random = dice(seed * 7919)
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }))
  Math.random = dice(1)
}

// Frogger, looking before every hop. A key is down for six frames, and `pace`
// frames at least lie between two of them.
const toTheLotus = (s, hand, n, pace) => {
  if (n === hand.since + 6) hand.key(hand.last, false)
  if (s.air > 0 || s.down > 0 || n < (hand.since ?? 0) + pace) return
  const HOMES = [1, 4, 7, 10, 13], WAYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, row = Math.floor(s.y / 40)
  const hop = (key) => { if (hand.last) hand.key(hand.last, false); hand.key(key); hand.last = key; hand.since = n }
  const safe = ([dx, dy]) => {
    const x = s.x + dx * 40, to = row + dy, lane = s.lanes.find((l) => l.row === to)
    if (x < 20 || x > 620) return false
    if (to === 1) return HOMES.some((c, i) => !s.homes[i] && Math.abs(x - c * 40 - 20) < 13)
    if (!lane) return to > 1 && to < 15
    const at = (it, t) => it.x + lane.dir * lane.speed * t
    if (to > 7) return ![0, 5, 10, 18, 26, 34].some((t) => lane.items.some((it) => x > at(it, t) - 10 && x < at(it, t) + it.w + 10))
    return lane.items.some((it) => (lane.kind === 'log' ? x > at(it, 9) + 7 && x < at(it, 9) + it.w - 7 : [0, 1, 2].some((i) => [0, 1.6].every((a) => Math.sin(it.phase + a - i * 0.5) > -0.5) && Math.abs(x - at(it, 9) - i * 40 - 20) < 15)))
  }
  if (safe(WAYS.ArrowUp)) { hop('ArrowUp'); return }
  if (row > 7 && row < 13 && !safe([0, 0]) && safe(WAYS.ArrowDown)) { hop('ArrowDown'); return }
  if (row < 2 || row > 6) return
  const goal = HOMES.filter((c, i) => !s.homes[i]).map((c) => c * 40 + 20).sort((a, b) => Math.abs(a - s.x) - Math.abs(b - s.x))[0]
  const side = s.x < (row === 2 ? 45 : 110) ? 'ArrowRight' : s.x > 530 ? 'ArrowLeft' : row === 2 && Math.abs(goal - s.x) > 60 ? (goal > s.x ? 'ArrowRight' : 'ArrowLeft') : null
  if (side && safe(WAYS[side])) hop(side)
}

// Pac-Man, field by field: to the nearest crumb, or the nearest cleaner once they
// can be caught. `hungry` goes for the first battery at once.
const afterCrumbs = (s, hand, n, hungry) => {
  if (n === hand.since + 7) hand.key(hand.last, false)
  const WAYS = { ArrowUp: ['up', 0, -1], ArrowLeft: ['left', -1, 0], ArrowDown: ['down', 0, 1], ArrowRight: ['right', 1, 0] }
  const p = s.pac, x = Math.round(p.x), y = Math.round(p.y), here = `${x},${y}`
  // One that rolled home comes out again at once: the door counts as well.
  const foes = s.chasers.filter((g) => g.mode === 'eyes' || (g.mode === 'normal' && !g.home)).map((g) => (g.mode === 'eyes' ? { x: 13.5, y: 11 } : g)), prey = s.power > 1.5 && s.mode === 'frightened' ? s.chasers.filter((g) => g.mode === 'frightened' && !g.home) : []
  // Decides at every new field, and at once when one of them is close.
  if (!p.alive || s.clear || (s.here === here && s.who === p && !foes.some((g) => Math.hypot(g.x - p.x, g.y - p.y) < 4))) return
  s.here = here
  s.who = p
  const wall = (a, b) => b < 0 || b > 30 || (a >= 0 && a < 28 && '#-'.includes(s.grid[b][a])), near = (list, a, b, far) => list.some((g) => Math.hypot(g.x - a, g.y - b) < far)
  const food = hungry && !s.caught && s.power <= 0 ? 'o' : '.o', seen = new Set([here]), list = [[x, y, null, 0]]
  let away = null, way = null
  for (let i = 0; i < list.length && !way; i++) {
    const [a, b, from, far] = list[i]
    if (far && (prey.length ? near(prey, a, b, 1) : food.includes(s.grid[b]?.[a] || '#'))) { way = from; break }
    if (far === 6) away ??= from
    for (const [key, [, dx, dy]] of Object.entries(WAYS)) {
      const c = (a + dx + 28) % 28, d = b + dy, id = `${c},${d}`
      if (seen.has(id) || wall(c, d) || (far < 7 && near(foes, c, d, far < 3 ? 3 : 2.2))) continue
      seen.add(id)
      list.push([c, d, from ?? key, far + 1])
    }
  }
  way ??= away
  if (!way || (WAYS[way][0] === p.next && s.off)) return
  s.off = true
  if (hand.last) hand.key(hand.last, false)
  hand.key(way)
  hand.last = way
  hand.since = n
}

// Doodle Jump, from a little below the stars: keys held as long as it takes, not every frame another one.
const toTheStars = (s, hand, n) => {
  if (n === 1) s.up = 11000
  if (n < 40) return
  const peak = s.vy < 0 ? (s.vy * s.vy) / (2 * s.cfg.gravity) : 0
  const near = s.bugs.find((m) => m.alive && Math.abs(m.y - s.y) < 110 && Math.abs(m.x - s.x) < 50 && !(s.vy > 0 && s.y < m.y - 20))
  const next = s.leaves.filter((l) => l.alive && l.type !== 'breakable' && l.y > s.y - peak + 14 && !s.bugs.some((m) => Math.abs(m.x - l.x - 34) < 44 && m.y < l.y + 10 && l.y - m.y < 60)).sort((a, b) => a.y - b.y)[0]
  const far = near ? (near.x > s.x ? -99 : 99) : next ? next.x + 34 - s.x : 0, way = Math.abs(far) < (hand.way ? 10 : 28) ? 0 : Math.sign(far)
  if (way !== (hand.way ?? 0) && n > (hand.since ?? 0) + (way && hand.way ? 16 : 8)) { hand.way = way; hand.since = n }
  hand.key('ArrowLeft', !s.time ? false : hand.way < 0)
  hand.key('ArrowRight', !s.time || hand.way > 0)
}

// Icy Tower, thirty floors below the rim: jump is held, and the arrows change right after each kick.
const upTheTower = (s, hand, n) => {
  if (n === 1) s.up = 150 * 90
  if (n < 40) return
  if (s.wall && s.since > 0.05) hand.to = -s.wall
  hand.key('ArrowLeft', hand.to < 0)
  hand.key('ArrowRight', !(hand.to < 0))
  if (n > 58) hand.key('Space', true)
}

export const GAME_SHOTS = {
  // Its card is in media-shots.mjs.
  'line-rider': {
    how: {
      seconds: 12,
      lines: [[0, 'Draw a line from the ramp down to the flag.'], [4.6, 'Space sends the rider. He slides along your line.'], [8.4, 'At the flag, with all three stars.']],
      touch: ['Draw a line from the ramp down to the flag.', 'Press Send the rider. He slides along your line.', 'At the flag, with all three stars.'],
      play: (s, hand, n) => {
        const way = [[78, 92], [190, 162], [300, 232], [400, 286], [486, 310]], r = document.querySelector('.lr-board canvas').getBoundingClientRect(), k = Math.min(r.width / 624, r.height / 410)
        const at = (x, y) => [r.left + r.width / 2 + (x - 320) * k, r.top + (r.height - 410 * k) * 0.56 + (y + 14) * k]
        if (n > 10 && n <= 45) { const u = (n - 10) / 35, [x, y] = at(...way[0]); hand.mouse('move', 500 + (x - 500) * u, 700 + (y - 700) * u) }
        if (n === 55) hand.mouse('down', ...at(...way[0]))
        if (n > 55 && n <= 225) { const u = (n - 55) / 170, far = u * u * (3 - 2 * u) * 4, i = Math.min(3, Math.floor(far)), [a, b] = [way[i], way[i + 1]]; hand.mouse('move', ...at(a[0] + (b[0] - a[0]) * (far - i), a[1] + (b[1] - a[1]) * (far - i))) }
        if (n === 230) hand.mouse('up', ...at(...way[4]))
        if (n === 290) hand.tap('Space')
      },
    },
  },
  // Rows of houses along five streets on both banks, then time goes by.
  'city-builder': {
    store: MODE('city-builder', 'Easy'),
    peek: /map:\w+\(\),density:/,
    play: (s, hand, n) => {
      const at = (c, r) => hand.spot([-14, -26, 830, 516], (c + 0.5) * 20, (r + 0.5) * 20), rows = [2, 7, 12, 17, 22]
      s.plan ??= [
        ...rows.map((r) => [2, 1, r, 36, r]), ...[9, 18, 28].map((c) => [2, c, 1, c, 23]),
        ...rows.flatMap((r) => [0, 10, 19, 26, 35, 37].map((c) => [3, c, c % 37 ? r + (r > 20 ? -1 : 1) : r, c, c % 37 ? r + (r > 20 ? -1 : 1) : r])),
        ...rows.flatMap((r, k) => [[1, 8], [10, 17], [19, 27], [29, 36]].flatMap(([a, z], m) => [-1, 1].filter((side) => r + side < 23).map((side) => [+['4454', '4465', '4544', '6445', '4554'][(k + (side > 0 ? 2 : 0)) % 5][(m + (side > 0)) % 4], a, r + side, z, r + side]))),
      ]
      if (n % 2 || !s.plan.length) return
      const [tool, c, r, c2, r2] = s.plan.shift()
      hand.tap(`Digit${tool}`)
      hand.mouse('move', ...at(c, r)); hand.mouse('down', ...at(c, r)); hand.mouse('move', ...at(c2, r2)); hand.mouse('up', ...at(c2, r2))
      if (!s.plan.length) hand.mouse('move', 1598, 2)
    },
    ready: (s) => s.time > 60,
    still: 70,
    how: {
      seconds: 14,
      lines: [[0, 'Draw a road: nobody builds without one.'], [3, 'Homes, shops and industry go beside it.'], [7.3, 'Wind turbines give them power.'], [9.2, 'Now they move in. With 80 people it is a village.']],
      touch: ['Pick Road and draw one: nobody builds without it.', 'Homes, shops and industry go beside it.', 'Wind turbines give them power.', 'Now they move in. With 80 people it is a village.'],
      play: (s, hand, n) => {
        const at = (c, r) => hand.spot([-14, -26, 830, 516], (c + 0.5) * 20, (r + 0.5) * 20)
        for (const [from, to, key, c, r, c2, r2] of [[50, 140, 2, 12, 13, 24, 13], [205, 270, 4, 12, 12, 19, 12], [300, 350, 5, 12, 14, 16, 14], [380, 430, 6, 20, 12, 24, 12], [480, 482, 3, 18, 14, 18, 14], [520, 522, 3, 22, 14, 22, 14]]) {
          const u = Math.min(1, Math.max(0, (n - from) / (to - from))), soft = u * u * (3 - 2 * u)
          if (n === from - 26) hand.tap(`Digit${key}`)
          if (n >= from - 26 && n < from) { s.was ??= [1500, 900]; const v = (n - from + 27) / 26, [x, y] = at(c, r); hand.mouse('move', s.was[0] + (x - s.was[0]) * v, s.was[1] + (y - s.was[1]) * v) }
          if (n === from) hand.mouse('down', ...at(c, r))
          if (n > from && n <= to) hand.mouse('move', ...at(c + (c2 - c) * soft, r + (r2 - r) * soft))
          if (n === to) { hand.mouse('up', ...at(c2, r2)); s.was = at(c2, r2) }
        }
        if (n > 560 && n <= 610) { const u = (n - 560) / 50; hand.mouse('move', s.was[0] + (at(24, 13)[0] - s.was[0]) * u, s.was[1] + (at(24, 13)[1] - s.was[1]) * u) }
      },
    },
  },
  // The eighth lane in one stroke, three times off the edge and once off a stone.
  golf: {
    store: MODE('golf', 'Medium'),
    peek: /cfg:\w+,any:\w+,total:/,
    play: (s, hand) => {
      const go = [[[18, 0]], [[17.1, 13.85]], [[22, 0]], [[8.61, 2.63], [2.05, 5.64]], [[18.86, 11.33]], [[14.85, -14.85], [13.38, 14.86]], [[18, 0]], [[15.14, -15.96]]][s.i]?.[s.strokes]
      if (!go || s.holed || Math.hypot(s.ball.vx, s.ball.vy) > 0.1) { s.aim = 0; return }
      const t = (s.aim = (s.aim ?? 0) + 1), pull = 8 * Math.min(1, Math.max(0, (t - 24) / 60)) ** 0.7, at = (x, y) => hand.spot([9, 9, 622, 402], 320 - x * pull, 210 - y * pull)
      if (t === 24) hand.mouse('down', ...at(0, 0))
      if (t > 24) hand.mouse('move', ...at(...go))
      if (t === 104) hand.mouse('up', ...at(...go))
    },
    ready: (s) => s.i === 7 && s.aim === 1,
    still: 66,
    how: {
      seconds: 15,
      lines: [[0, 'Drag back from the ball, and let go.'], [3.5, 'The further you pull, the harder the stroke.'], [8, 'The dots show where the ball goes. Few strokes win.']],
      play: (s, hand, n) => {
        const go = [[[18, 0]], [[6.89, 5.79], [9.27, -4.93]]][s.i]?.[s.strokes], at = (x, y) => hand.spot([9, 9, 622, 402], x, y)
        s.hand ??= [420, 330]
        if (n === 1) hand.mouse('move', ...at(...s.hand))
        if (!go || s.holed || Math.hypot(s.ball.vx, s.ball.vy) > 0.1) { s.aim = 0; s.was = s.hand; return }
        const t = (s.aim = (s.aim ?? 0) + 1), soft = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }, start = [s.ball.x, s.ball.y], pull = 8 * soft((t - 50) / 66)
        if (t < 46) { const u = soft((t - 14) / 30); s.hand = [0, 1].map((i) => (s.was ?? [420, 330])[i] + (start[i] - (s.was ?? [420, 330])[i]) * u) } else s.hand = [start[0] - go[0] * pull, start[1] - go[1] * pull]
        if (t > 14) hand.mouse('move', ...at(...s.hand))
        if (t === 48) hand.mouse('down', ...at(...s.hand))
        if (t === 134) hand.mouse('up', ...at(...s.hand))
      },
    },
  },
  pinball: {
    store: MODE('pinball', 'Easy'),
    seed: 4,
    peek: /cfg:\w+,any:\w+,score:0,left:/,
    play: (s, hand) => {
      hand.key('Space', s.waiting && s.pull < 27)
      const near = (left) => s.balls.some((b) => b.vy > 0 && b.y > 578 && b.y < 640 && (left ? b.x > 135 && b.x < 212 : b.x > 208 && b.x < 285))
      hand.key('ArrowLeft', near(true))
      hand.key('ArrowRight', near(false))
    },
    ready: (s) => s.multi > 0 && s.balls.length > 1,
    still: 12,
    how: {
      seconds: 15,
      lines: [[0, 'Hold Space and let go: the ball is launched.'], [3.4, 'The left and right arrow keys move the flippers.'], [7, 'Bumpers and targets pay points and light the dial.'], [11, 'While the lamp below is lit, a lost ball comes back.']],
      touch: ['Hold and let go: the ball is launched.', 'Press the left or the right half for the flippers.', 'Bumpers and targets pay points and light the dial.', 'While the lamp below is lit, a lost ball comes back.'],
      play: (s, hand, n) => {
        hand.key('Space', s.waiting && n > 40 && s.pull < 27)
        const near = (left) => s.balls.some((b) => b.vy > 0 && b.y > 578 && b.y < 640 && (left ? b.x > 135 && b.x < 212 : b.x > 208 && b.x < 285))
        for (const [key, left] of [['ArrowLeft', true], ['ArrowRight', false]]) { if (near(left)) (s.until ??= {})[key] = n + 9; hand.key(key, (s.until?.[key] ?? 0) > n) }
      },
    },
  },
  // my three: slings, ropes, bullets
  // One boulder thrown flat, and the great hall comes down with all five jars.
  'angry-slings': {
    store: { ...MODE('angry-slings', 'Medium'), 'codex.angry-slings.levels': JSON.stringify({ open: 10, last: 9, used: { 0: 1, 1: 2, 2: 2, 3: 1, 4: 2, 5: 2, 6: 3, 7: 1, 8: 2 } }) },
    peek: /i:\w+,cfg:\w+,stones:/,
    play: (s, hand, n) => {
      const at = (x, y) => hand.spot([-10, 92, 850, 404], x, y), t = n - 150, q = Math.min(1, Math.max(0, (t - 14) / 130)), pull = q * q * (3 - 2 * q)
      if (t === 0) hand.mouse('move', ...at(300, 330))
      if (t === 8) hand.mouse('down', ...at(300, 330))
      if (t > 8 && t < 170) hand.mouse('move', ...at(300 - 80 * pull, 330 + 4 * pull))
      if (t === 170) { hand.mouse('up', ...at(220, 334)); hand.mouse('move', 1598, 2) }
    },
    ready: (s, n) => n === 172,
    still: 126,
    how: {
      seconds: 13,
      lines: [[0, 'Drag back. The dots show the way of the stone.'], [2.8, 'Let go, and it flies.'], [5, 'Pull further, and it flies harder.'], [8.8, 'Break every jar to let the fireflies out.']],
      store: MODE('angry-slings', 'Medium'),
      play: (s, hand) => {
        const at = (x, y) => hand.spot([-10, 92, 850, 404], x, y), go = (s.i ? [[-74, 29]] : [[-45, 20], [-79, 12]])[s.thrown]
        if (!go || !s.ready || s.flying) { s.m = 0; return }
        const t = s.m = (s.m ?? 0) + 1, glide = Math.min(1, t / 34), q = Math.min(1, Math.max(0, (t - 46) / 84)), pull = q * q * (3 - 2 * q), from = hand.last ?? [330, 300]
        if (t < 36) hand.mouse('move', ...at(from[0] + (90 - from[0]) * glide, from[1] + (400 - from[1]) * glide))
        if (t === 44) hand.mouse('down', ...at(90, 400))
        if (t > 44 && t < 160) hand.mouse('move', ...at(90 + go[0] * pull, 400 + go[1] * pull))
        if (t === 160) { hand.mouse('up', ...at(90 + go[0], 400 + go[1])); hand.last = [90 + go[0], 400 + go[1]] }
      },
    },
  },
  // Through rings and tears, until the moth comes down and the scroll runs on.
  'bullet-hell': {
    store: MODE('bullet-hell', 'Medium'),
    seed: 5,
    peek: /cfg:\w+,t:0,score:0,graze:/,
    play: (s, hand, n) => {
      if (n < 20 || s.over) return
      const W = 480, H = 720, STEP = 4.2, tight = (v, a, b) => Math.max(a, Math.min(b, v)), near = []
      if (n % 5) return
      for (let i = 0; i < 1024; i++) if (s.live[i] && Math.hypot(s.x[i] - s.px, s.y[i] - s.py) < 230) near.push(i)
      let least = Infinity, go = [0, 0]
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const v = dx && dy ? STEP * 0.7 : STEP
        let risk = Math.abs(s.px + dx * v * 6 - s.boss.x) * 0.02 + Math.abs(s.py + dy * v * 6 - 560) * 0.01 + (s.way && (dx !== s.way[0] || dy !== s.way[1]) ? 0.12 : 0)
        for (const i of near) for (let f = 2; f < 44; f += 3) { const m = Math.min(f, 12), d = Math.hypot(s.x[i] + s.vx[i] * f - tight(s.px + dx * v * m, 12, W - 12), s.y[i] + s.vy[i] * f - tight(s.py + dy * v * m, 20, H - 20)) - s.r[i]; if (d < 24) risk += ((24 - d) / 24) ** 2 * 9 }
        if ((s.beam.on || s.beam.soon) && Math.abs(s.px + dx * v * 8 - s.beam.x) < 60) risk += 12
        if (risk < least) { least = risk; go = [dx, dy] }
      }
      s.way = go
      hand.key('ArrowLeft', go[0] < 0); hand.key('ArrowRight', go[0] > 0); hand.key('ArrowUp', go[1] < 0); hand.key('ArrowDown', go[1] > 0)
    },
    ready: (s) => s.wave === 2 && s.boss.hp < 200,
    still: 48,
    how: {
      seconds: 16,
      lines: [[0, 'The arrow keys fly the plane. It shoots by itself.'], [4, 'Only its red dot can be hit, ink may cross the wings.'], [7.6, 'X splashes clear water, and all ink is gone.'], [11, 'Bring the figure down, and the scroll runs on.']],
      touch: ['Drag anywhere to fly. The plane shoots by itself.', 'Only its red dot can be hit, ink may cross the wings.', 'Splash is clear water, and all ink is gone.', 'Bring the figure down, and the scroll runs on.'],
      play: (s, hand, n) => {
        if (n < 40 || s.over) return
        const W = 480, H = 720, STEP = 4.2, tight = (v, a, b) => Math.max(a, Math.min(b, v)), near = [], t = n - 40
        hand.key('KeyX', t >= 470 && t < 482)
        if (n % 10) return
        // Under the figure as long as it is to lose ink, else beside it: it comes down after twelve seconds.
        const behind = s.wave === 1 && s.boss.hp < s.boss.hpMax * (1 - t / 640), x0 = behind ? s.boss.x + (s.px < s.boss.x ? -96 : 96) : s.boss.x
        for (let i = 0; i < 1024; i++) if (s.live[i] && Math.hypot(s.x[i] - s.px, s.y[i] - s.py) < 260) near.push(i)
        let least = Infinity, go = [0, 0]
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const v = dx && dy ? STEP * 0.7 : STEP
          let risk = Math.abs(s.px + dx * v * 10 - x0) * 0.014 + Math.abs(s.py + dy * v * 10 - 590) * 0.01 + (dx && dy ? 0.15 : 0)
          for (const i of near) for (let f = 1; f < 48; f += 3) { const m = Math.min(f, 12), d = Math.hypot(s.x[i] + s.vx[i] * f - tight(s.px + dx * v * m, 12, W - 12), s.y[i] + s.vy[i] * f - tight(s.py + dy * v * m, 20, H - 20)) - s.r[i]; if (d < 24) risk += ((24 - d) / 24) ** 2 * 9 }
          if ((s.beam.on || s.beam.soon) && Math.abs(s.px + dx * v * 10 - s.beam.x) < 62) risk += 12
          if (risk < least) { least = risk; go = [dx, dy] }
        }
        hand.key('ArrowLeft', go[0] < 0); hand.key('ArrowRight', go[0] > 0); hand.key('ArrowUp', go[1] < 0); hand.key('ArrowDown', go[1] > 0)
      },
    },
  },
  // A bubble lets the bulb go, two twines are cut, a second bubble bursts over the pot.
  'rope-cutter': {
    store: { ...MODE('rope-cutter', 'Medium'), 'codex.rope-cutter.levels': JSON.stringify({ open: 11, last: 10, got: { 0: 2, 1: 1, 2: 3, 3: 2, 4: 1, 5: 2, 6: 2, 7: 3, 8: 1, 9: 2 } }) },
    peek: /i:\w+,cfg:\w+,bulb:/,
    play: (s, hand, n) => {
      const plan = [['pop', 1, 700], ['cut', 1, 92, 0.59], ['cut', 0, 49, 0.59], ['pop', 2, 63]], at = (x, y) => hand.spot([44, 4, 512, 524], x, y)
      s.k ??= 0
      s.due ??= plan[0][2]
      s.from ??= [430, 420]
      const go = plan[s.k]
      if (!go) { hand.mouse('move', 1598, 2); return }
      const [what, which, , where] = go, t = s.due - n
      let a, b
      if (what === 'pop') { const o = s.bubbles[which]; a = b = [o.x, o.y] } else {
        const mine = s.links.filter((l) => l.twine === which), l = mine[Math.round(where * (mine.length - 1))], dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, long = Math.hypot(dx, dy) || 1, side = s.side ??= dy > 0 ? 1 : -1
        const mid = [(l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2], over = (q) => [mid[0] + (side * dy / long) * q, mid[1] - (side * dx / long) * q]
        a = over(-42); b = over(42)
      }
      if (t > 4) { const q = Math.min(1, Math.max(0, 1 - (t - 4) / 26)), soft = q * q * (3 - 2 * q); if (q) hand.mouse('move', ...at(s.from[0] + (a[0] - s.from[0]) * soft, s.from[1] + (a[1] - s.from[1]) * soft)); return }
      if (what === 'pop') { if (t === 0) { hand.mouse('down', ...at(...a)); hand.mouse('up', ...at(...a)) } else return } else {
        if (t === 4) hand.mouse('down', ...at(...a))
        if (t > -4) { const q = (4 - t) / 8; hand.mouse('move', ...at(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)); return }
        hand.mouse('up', ...at(...b))
      }
      s.k++
      s.side = null
      s.due = n + (plan[s.k]?.[2] ?? 0) + t
      s.from = b
    },
    ready: (s, n) => n === 672,
    still: 140,
    how: {
      seconds: 16,
      lines: [[0, 'Swipe across the twine, and the bulb falls.'], [2.4, 'In the pot it grows, and the next level opens.'], [5, 'What you cut first decides which way the bulb swings.'], [11, 'Drops of water on the way bring more flowers.']],
      store: MODE('rope-cutter', 'Medium'),
      from: (s, n) => n === 600,
      play: (s, hand, n) => {
        const plan = [[[0, 680, 0.5]], [[1, 91, 0.37], [0, 53, 0.36]], [[0, 119, 0.34], [1, 46, 0.64], [2, 90, 0.37]]][s.i], at = (x, y) => hand.spot([44, 4, 512, 524], x, y)
        s.m = (s.m ?? -1) + 1
        s.k ??= 0
        const now = s.i ? s.m : n, go = plan?.[s.k]
        if (!go) return
        s.due ??= go[1]
        hand.last ??= [430, 400]
        const mine = s.links.filter((l) => l.twine === go[0]), l = mine[Math.round(go[2] * (mine.length - 1))], dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, long = Math.hypot(dx, dy) || 1, t = s.due - now, side = s.side ??= dy > 0 ? 1 : -1
        const over = (q) => [(l.a.x + l.b.x) / 2 + (side * dy / long) * q, (l.a.y + l.b.y) / 2 - (side * dx / long) * q], a = over(-44), b = over(44)
        if (t > 5) { const q = Math.min(1, Math.max(0, 1 - (t - 5) / 32)), soft = q * q * (3 - 2 * q); if (q) hand.mouse('move', ...at(hand.last[0] + (a[0] - hand.last[0]) * soft, hand.last[1] + (a[1] - hand.last[1]) * soft)); return }
        if (t === 5) hand.mouse('down', ...at(...a))
        if (t > -5) { const q = (5 - t) / 10; hand.mouse('move', ...at(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)); return }
        hand.mouse('up', ...at(...b))
        hand.last = b
        s.k++
        s.side = null
        s.due = now + (plan[s.k]?.[1] ?? 0) + t
      },
    },
  },
  // Fills nine columns and keeps the tenth free, until a long piece clears four rows.
  tetris: {
    store: MODE('tetris', 'Medium'),
    peek: /cfg:\w+,any:\w+,count:0,board:/,
    play: (s, hand, n) => {
      if (s.clearing || s.over || n % (window.pace ?? 4)) return
      const p = s.piece, middle = p.type === 'I' || p.type === 'O' ? 1 : 0
      if (s.planned !== p.id) {
        s.planned = p.id
        s.from = n
        s.to = null
        let cells = { I: [[-1, 0], [0, 0], [1, 0], [2, 0]], O: [[0, 0], [1, 0], [0, 1], [1, 1]], T: [[0, -1], [-1, 0], [0, 0], [1, 0]], S: [[0, -1], [1, -1], [-1, 0], [0, 0]], Z: [[-1, -1], [0, -1], [0, 0], [1, 0]], L: [[1, -1], [-1, 0], [0, 0], [1, 0]], J: [[-1, -1], [-1, 0], [0, 0], [1, 0]] }[p.type]
        for (let rot = 0; rot < 4; rot++, cells = cells.map(([x, y]) => [middle - y, x])) for (let x = -1; x < 11; x++) {
          const lies = (y) => cells.map(([a, b]) => [x + a, y + b]), hits = (y) => lies(y).some(([c, r]) => c < 0 || c > 9 || r > 21 || (r >= 0 && s.board[r][c]))
          let y = p.y
          if (hits(y) || (p.type !== 'I' && lies(y).some(([c]) => c === 9))) continue
          while (!hits(y + 1)) y++
          const b = s.board.map((row) => row.map(Boolean))
          for (const [c, r] of lies(y)) if (r >= 0) b[r][c] = true
          const full = b.filter((row) => row.every(Boolean)).length, tall = Array.from({ length: 9 }, (_, c) => 22 - [...b, Array(10).fill(true)].findIndex((row) => row[c]))
          const holes = tall.reduce((sum, h, c) => sum + b.slice(22 - h).filter((row) => !row[c]).length, 0), rough = tall.slice(1).reduce((sum, h, c) => sum + Math.abs(h - tall[c]), 0)
          const v = (full === 4 ? 40 : -1.5 * full) - 0.51 * tall.reduce((a, h) => a + h) - 3 * holes - 0.18 * rough
          if (!s.to || v > s.to.v) s.to = { v, rot, x, full }
        }
      }
      if (!s.to || (s.to.full === 4 && n < s.from + 70)) return
      if (p.rot !== s.to.rot) hand.tap('ArrowUp')
      else if (p.x !== s.to.x) hand.tap(p.x > s.to.x ? 'ArrowLeft' : 'ArrowRight')
      else hand.tap('Space')
    },
    ready: (s) => s.to?.full === 4,
    still: 29,
    how: {
      seconds: 14, store: MODE('tetris', 'Easy'),
      lines: [[0, 'Left and right arrow move a piece, the up arrow turns it.'], [4, 'Space drops it. Leave no holes.'], [8, 'A full row melts. Four at once pay the most.'], [11.5, 'Melt 25 rows and you have won.']],
      touch: ['Drag to move a piece, tap to turn it.', 'Flick down to drop it. Leave no holes.', 'A full row melts. Four at once pay the most.', 'Melt 25 rows and you have won.'],
      from: (s) => { if (s.count < 10) return false; window.pace = 9; return true },
    },
  },
  'tower-defense': {
    store: MODE('tower-defense', 'Medium'),
    seed: 6,
    peek: /cfg:\w+,any:\w+,gold:/,
    play: (s, hand, n) => {
      if (n % 15) return
      // which tower, column, row, how often made better
      const plan = [[2, 8, 7, 0], [1, 8, 5, 0], [3, 6, 8, 0], [1, 10, 8, 1], [4, 8, 6, 0], [2, 11, 8, 1], [3, 6, 8, 1], [4, 11, 6, 1], [1, 8, 5, 2], [2, 13, 4, 1], [4, 8, 6, 2], [3, 11, 5, 1], [1, 15, 4, 1], [2, 8, 7, 2], [4, 15, 6, 1], [1, 4, 4, 1], [3, 17, 8, 1]]
      const next = plan.find(([, c, r, up]) => !(s.towers.find((t) => t.c === c && t.r === r)?.tier >= up))
      if (next) {
        const [key, c, r] = next, stands = s.towers.find((t) => t.c === c && t.r === r), cost = [[40, 60, 110], [70, 90, 150], [55, 80, 140], [90, 120, 190]][key - 1][stands ? stands.tier + 1 : 0]
        const at = hand.spot([-12, -28, 794, 478], (c + 0.5) * 36, (r + 0.5) * 36)
        if (s.gold > cost) {
          if (!stands) hand.tap(`Digit${key}`)
          hand.mouse('move', ...at); hand.mouse('down', ...at); hand.mouse('up', ...at)
          if (stands) hand.tap('KeyU')
          hand.tap('Escape')
        }
      }
      if (!s.on && s.towers.length > 2) hand.tap('Space')
    },
    ready: (s) => s.wave > 5 && s.foes.length > 8 && s.foes.some((e) => e.at > 11),
    still: 38,
    how: {
      seconds: 14, store: MODE('tower-defense', 'Easy'),
      lines: [[0, 'Press 1 to 4 for a tower and click a place by the road.'], [3, 'Space calls the beetles. Every one that falls pays gold.'], [7, 'Click a tower and press U to make it stronger.'], [11.5, 'Hold ten waves and you have won.']],
      touch: ['Tap a tower, then a place by the road.', 'Call the beetles. Every one that falls pays gold.', 'Tap a tower to make it stronger.', 'Hold ten waves and you have won.'],
      // Four towers and four waves, then the film: two more towers, a wave, two improved.
      play: player((s, hand) => {
        const at = (c, r) => hand.spot([-12, -28, 794, 478], (c + 0.5) * 36, (r + 0.5) * 36)
        me.still = (me.still ?? 0) + 1
        if (!window.film) {
          if (me.still % 12) return
          const next = [[1, 4, 4], [2, 5, 3], [1, 2, 4], [3, 4, 3]].find(([, c, r]) => !s.towers.some((t) => t.c === c && t.r === r))
          if (next && s.gold > 100) {
            hand.tap(`Digit${next[0]}`)
            me.at = at(next[1], next[2])
            hand.mouse('move', ...me.at); hand.mouse('down', ...me.at); hand.mouse('up', ...me.at)
            hand.tap('Escape')
          } else if (!s.on && s.wave < 4) hand.tap('Space')
          else if (!s.on) { window.film = true; me.still = 0 }
          return
        }
        // which key, where to press, after how many frames
        me.jobs ??= [['Digit4', 8, 4, 20], ['Digit2', 6, 3, 20], ['Space', 0, 0, 40], ['', 4, 4, 230], ['KeyU', 0, 0, 30], ['Escape', 0, 0, 40], ['', 5, 3, 20], ['KeyU', 0, 0, 30], ['Escape', 0, 0, 40]]
        const [key, c, r, wait] = me.jobs[0] ?? []
        if (!me.jobs.length || me.still < wait) return
        if (key && !me.told) { hand.tap(key); me.told = true }
        if (c) {
          if (!glide(me, hand, at(c, r), 32)) return
          hand.mouse('down', ...me.at); hand.mouse('up', ...me.at)
        }
        me.jobs.shift(); me.still = 0; me.told = false
      }),
      from: () => window.film,
    },
  },
  twenty48: {
    store: MODE('twenty48', 'Medium'),
    peek: /cfg:\w+,any:\w+,size:\w+,count:0,cells:/,
    play: (s, hand, n) => {
      if (n % 13) return
      const line = [0, 1, 2, 3], WAYS = { ArrowLeft: (a, b) => a * 4 + b, ArrowRight: (a, b) => a * 4 + 3 - b, ArrowUp: (a, b) => b * 4 + a, ArrowDown: (a, b) => (3 - b) * 4 + a }
      const slide = (v, place) => {
        const to = Array(16).fill(0)
        for (const a of line) {
          const row = line.map((b) => v[place(a, b)]).filter(Boolean)
          for (let k = 0; k < row.length; k++) if (row[k] === row[k + 1]) row.splice(k, 2, 2 * row[k])
          row.forEach((x, b) => { to[place(a, b)] = x })
        }
        return to.some((x, i) => x !== v[i]) && to
      }
      // The largest in the corner, the others behind it as a snake, and room.
      const worth = (v) => v.reduce((sum, x, i) => { const a = i >> 2, b = i % 4; return sum + (x ? x * 0.6 ** (a * 4 + (a % 2 ? 3 - b : b)) : 6) }, 0)
      const ways = (v) => Object.entries(WAYS).map(([key, w]) => [key, slide(v, w)]).filter(([, to]) => to)
      // What a board is worth once a new tile lies somewhere, the average of a few places.
      const after = (v, deep) => {
        const free = v.flatMap((x, i) => (x ? [] : [i])), some = free.filter((_, i) => i % Math.ceil(free.length / 4) === 0)
        return some.reduce((sum, i) => { const w = v.with(i, 2), on = ways(w); return sum + (!on.length ? -999 : deep ? Math.max(...on.map(([, to]) => after(to, deep - 1))) : worth(w)) }, 0) / some.length
      }
      const [best] = ways(s.cells.map((t) => t?.value ?? 0)).map(([key, to]) => [key, after(to, 1)]).sort((a, b) => b[1] - a[1])
      if (best) hand.tap(best[0])
    },
    ready: (s) => [512, 256, 128, 64, 32].every((v) => s.cells.some((t) => t?.value === v)),
    after: 30,
    still: 69,
    // The row of the big ones is full, so whatever new tile comes, these seven moves make 256.
    how: {
      seconds: 14,
      lines: [[0, 'The arrow keys slide all tiles to one side.'], [3.5, 'Two equal tiles that meet become one.'], [7.5, 'Keep the biggest tile in a corner.'], [9.8, 'Reach the target, 256 on Easy. Then go on.']],
      touch: ['Swipe: all tiles slide to that side.', 'Two equal tiles that meet become one.', 'Keep the biggest tile in a corner.', 'Reach the target, 256 on Easy. Then go on.'],
      store: { ...MODE('twenty48', 'Easy'), 'codex.twenty48.game': JSON.stringify({ level: 'Easy', size: 4, cells: [128, 64, 32, 16, 2, 2, 4, 8, 0, 0, 0, 0, 0, 0, 0, 0], score: 1740, moves: 118, reached: false, past: [] }) },
      play: (s, hand, n) => {
        const way = ['Right', 'Right', 'Right', 'Up', 'Left', 'Left', 'Left'][Math.floor((n - 50) / 92)], beat = (n - 50) % 92
        if (n < 50 || !way) return
        if (beat === 0) hand.key(`Arrow${way}`, true)
        if (beat === 8) hand.key(`Arrow${way}`, false)
      },
      from: (s, n) => n === 12,
    },
  },
  breakout: {
    seed: 8,
    peek: /cfg:\w+,any:/,
    store: { ...MODE('breakout', 'Easy'), 'codex.breakout.levels': JSON.stringify({ open: 20, last: 12, stars: {} }) },
    play: (s, hand, n) => {
      const ball = s.balls.filter((b) => b.vy > 0 && b.y > 250 && b.y < 575).sort((a, b) => b.y - a.y)[0], gift = s.powers.find((q) => q.y > 300)
      const x = ball && (ball.y > 420 || !gift) ? ball.x + 40 * Math.sin(n / 23) : gift ? gift.x : 400 + 150 * Math.sin(n / 40)
      hand.mouse('move', 800 + (x - 400) * 1.54, 900)
      if (n % 40 === 20) { hand.mouse('down', 800 + (x - 400) * 1.54, 900); hand.mouse('up', 800, 900) }
    },
    ready: (s) => s.balls.length > 2 && s.left < 56,
    after: 190,
    still: 51,
    how: {
      seconds: 15,
      lines: [[0, 'The paddle goes where the mouse is.'], [4, 'Its middle sends the ball up, its ends to the side.'], [10, 'Break the last block, and the next wall opens.']],
      touch: ['Drag anywhere to move the paddle.', 'Its middle sends the ball up, its ends to the side.', 'Break the last block, and the next wall opens.'],
      store: { ...MODE('breakout', 'Easy'), 'codex.breakout.levels': JSON.stringify({ open: 1, last: 0, stars: {} }) },
      from: (s) => s.level === 0 && s.left < 5 && s.balls.length === 1 && s.balls[0].vy > 0 && s.balls[0].y > 200 && s.balls[0].y < 320 && (s.f = 0, true),
      play: (s, hand, n) => {
        const w = 786, fold = (x) => { const m = (((x - 7) % (2 * w)) + 2 * w) % (2 * w); return 7 + (m > w ? 2 * w - m : m) }
        if (s.f >= 0) s.f++
        s.x ??= 400
        const ball = s.balls.filter((b) => b.vy > 0 && b.y < 545).sort((a, b) => b.y - a.y)[0]
        if (ball && n % 8 === 0) {
          const x = fold(ball.x + (ball.vx * (552 - ball.y)) / ball.vy), left = s.bricks.filter((b) => b.alive), aim = left[Math.floor(n / 50) % left.length] ?? { x: 371, y: 100 }
          s.to = x - Math.max(-0.9, Math.min(0.9, Math.atan2(aim.x + 29 - x, 545 - aim.y) / 1.05)) * s.paddle.w / 2
        } else if (!ball && n % 8 === 0) s.to = s.balls[0]?.x ?? 400
        s.x += Math.max(-13, Math.min(13, ((s.to ?? 400) - s.x) * 0.16))
        hand.mouse('move', 800 + (s.x - 400) * 1.54, 900)
        if (s.balls[0]?.stuck && n % 60 === 40 && s.level === 0) { hand.mouse('down', 800 + (s.x - 400) * 1.54, 900); hand.mouse('up', 800 + (s.x - 400) * 1.54, 900) }
      },
    },
  },
  // The nearest stone, and now and then a push out of the way.
  asteroids: {
    store: MODE('asteroids', 'Medium'),
    peek: /cfg:\w+,any:\w+,ship:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const { ship } = s, far = (r) => Math.hypot(r.x - ship.x, r.y - ship.y)
      const aim = [...s.rocks, ...(s.saucer ? [s.saucer] : [])].sort((a, b) => far(a) - far(b))[0]
      if (!aim) return
      const t = far(aim) / 8, turn = Math.atan2(aim.y + (aim.vy ?? 0) * t - ship.y, aim.x + aim.vx * t - ship.x) - ship.angle, way = Math.atan2(Math.sin(turn), Math.cos(turn))
      hand.key('ArrowLeft', way < -0.06)
      hand.key('ArrowRight', way > 0.06)
      hand.key('ArrowUp', n % 170 < 16)
      hand.key('Space', n > 8 && Math.abs(way) < 0.3)
    },
    ready: (s) => s.wave > 1 && !s.ship.dead && s.rocks.length > 6 && s.rocks.length < 11,
    still: 70,
    how: {
      seconds: 15,
      lines: [[0, 'Left and right turn the ship.'], [3.5, 'Hold Space to shoot.'], [8, 'The up arrow gives a push. Fly out of the way.']],
      touch: ['Two buttons turn the ship, or drag to aim.', 'Hold Shoot, or a finger on the board.', 'Thrust gives a push. Fly out of the way.'],
      store: MODE('asteroids', 'Easy'),
      from: (s) => !s.ship.dead && s.rocks.reduce((sum, r) => sum + [0, 1, 3, 7][r.size], 0) < 9 && s.rocks.length > 0 && s.rocks.every((r) => Math.hypot(r.x - s.ship.x, r.y - s.ship.y) > 150) && (s.f = 0, true),
      play: (s, hand, n) => {
        if (n === 5) hand.tap('Space')
        if (s.f >= 0) s.f++
        const { ship } = s, far = (r) => Math.hypot(r.x - ship.x, r.y - ship.y), aim = [...s.rocks].sort((a, b) => far(a) - far(b))[0]
        if (n % 5) return
        let way = 0
        if (aim && s.wave === 1) { const t = far(aim) / 8, turn = Math.atan2(aim.y + aim.vy * t - ship.y, aim.x + aim.vx * t - ship.x) - ship.angle; way = Math.atan2(Math.sin(turn), Math.cos(turn)) }
        hand.key('ArrowLeft', way < -0.07 && !(s.f < 40))
        hand.key('ArrowRight', way > 0.07 && !(s.f < 40))
        hand.key('ArrowUp', s.f > 485 && s.f < 510)
        hand.key('Space', s.wave === 1 && !(s.f < 215))
      },
    },
  },
  // Whoever falls first, then whoever is being taken, then the nearest.
  defender: {
    store: MODE('defender', 'Easy'),
    peek: /cfg:\w+,any:\w+,ship:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const { ship } = s, apart = (x) => ((x - ship.x + 5400) % 3600) - 1800
      const near = (list) => [...list].sort((a, b) => Math.abs(apart(a.x)) - Math.abs(apart(b.x)))[0]
      const one = near(s.people.filter((p) => p.falls)) ?? near(s.landers.filter((l) => l.lifts)) ?? near([...s.mutants, ...s.landers])
      if (!one || n % 5) return
      const dx = apart(one.x), dy = one.y - ship.y, keep = one.falls ? 0 : 130
      hand.key('ArrowRight', dx > keep || (dx > 0 && ship.dir < 0))
      hand.key('ArrowLeft', dx < -keep || (dx < 0 && ship.dir > 0))
      hand.key('ArrowUp', dy < -6)
      hand.key('ArrowDown', dy > 6)
      hand.key('Space', n > 8 && Math.abs(dy) < 40)
    },
    ready: (s) => s.score > 400 && s.ship.alive && s.landers.filter((l) => Math.abs(((l.x - s.ship.x + 5400) % 3600) - 1800) < 330).length > 2,
    still: 70,
    how: {
      seconds: 16,
      seed: 1,
      lines: [[0, 'The arrows fly the ship, Space shoots.'], [5, 'Shoot the landers before they carry somebody off.'], [10, 'All of them down, and the next wave comes.']],
      touch: ['Drag to fly. It shoots while you touch.', 'Shoot the landers before they carry somebody off.', 'All of them down, and the next wave comes.'],
      play: (s, hand, n) => {
        const { ship } = s, apart = (x) => ((x - ship.x + 5400) % 3600) - 1800, near = (list) => [...list].sort((a, b) => Math.abs(apart(a.x)) - Math.abs(apart(b.x)))[0]
        const one = near(s.people.filter((p) => p.falls)) ?? near(s.landers.filter((l) => l.lifts)) ?? near([...s.mutants, ...s.landers])
        if (n < 45 || n % 6) return
        const dx = one ? apart(one.x) : 0, dy = one ? one.y - ship.y : 0, keep = one?.falls ? 0 : 130
        hand.key('ArrowRight', dx > keep || (dx > 0 && ship.dir < 0))
        hand.key('ArrowLeft', dx < -keep || (dx < 0 && ship.dir > 0))
        hand.key('ArrowUp', dy < -8)
        hand.key('ArrowDown', dy > 8)
        hand.key('Space', n < 60 || (Boolean(one) && !one.falls && Math.abs(dy) < 40 && Math.abs(dx) < 420))
      },
    },
  },
  // To the lane of the one that is nearest to the rim.
  tempest: {
    store: MODE('tempest', 'Medium'),
    peek: /cfg:\w+,any:\w+,at:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      if (n % 9 === 0) s.aim = [...s.enemies].sort((a, b) => b.z - a.z)[0]?.lane ?? s.aim ?? 0
      const way = (((s.aim ?? 0) - s.at + 40) % 16) - 8
      hand.key('ArrowLeft', way < -0.2)
      hand.key('ArrowRight', way > 0.2)
      hand.key('Space', n > 8 && (n % 150 < 70 || s.enemies.length > 6 || s.enemies.some((e) => e.z > 0.8)))
    },
    ready: (s) => s.level > 1 && s.enemies.length > 3,
    still: 70,
    how: {
      seconds: 14,
      lines: [[0, 'Left and right slide the claw round the rim.'], [3, 'Hold Space to shoot down the lane.'], [8, 'Let nothing reach you at the rim.']],
      touch: ['Drag to slide the claw round the rim.', 'It shoots while you touch.', 'Let nothing reach you at the rim.'],
      store: MODE('tempest', 'Easy'),
      from: (s) => s.goal - s.kills < 6 && s.enemies.length > 0 && s.enemies.every((e) => e.z < 0.6) && (s.f = 0, true),
      play: (s, hand, n) => {
        if (n === 5) hand.tap('Space')
        if (s.f >= 0) s.f++
        if (n % 10 === 0) s.aim = [...s.enemies].sort((a, b) => b.z - a.z)[0]?.lane ?? s.aim ?? 0
        const way = (((s.aim ?? 0) - s.at + 40) % 16) - 8, waits = s.f < 40 || s.level > 1
        hand.key('ArrowLeft', way < -0.25 && !waits)
        hand.key('ArrowRight', way > 0.25 && !waits)
        hand.key('Space', !(s.f < 185) && s.level === 1)
      },
    },
  },
  // Under the lowest part of the centipede, and away from the spider.
  centipede: {
    store: MODE('centipede', 'Medium'),
    peek: /cfg:\w+,any:\w+,field:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const all = [...s.worms.flat(), ...(s.spider ? [s.spider] : []), ...(s.flea ? [s.flea] : [])], risk = all.find((p) => Math.hypot(p.x - s.me.x, p.y - s.me.y) < 3.4), low = all.sort((a, b) => b.y - a.y)[0]
      if (n % 4) return
      hand.key('ArrowLeft', risk ? risk.x > s.me.x : low?.x < s.me.x - 0.4)
      hand.key('ArrowRight', risk ? risk.x <= s.me.x : low?.x > s.me.x + 0.4)
      hand.key('ArrowUp', Boolean(risk) && risk.y >= s.me.y)
      hand.key('ArrowDown', !risk || risk.y < s.me.y)
      hand.key('Space', n > 8)
    },
    ready: (s) => s.score > 900 && s.worms.length > 2 && s.worms.flat().length > 7 && Boolean(s.spider),
    still: 70,
    how: {
      seconds: 15,
      seed: 2,
      lines: [[0, 'The arrow keys move the beetle.'], [2.5, 'Hold Space to shoot.'], [7, 'Hit in the middle, it falls in two. Get every part.']],
      touch: ['Drag to move the beetle.', 'It shoots while you touch.', 'Hit in the middle, it falls in two. Get every part.'],
      store: MODE('centipede', 'Easy'),
      play: (s, hand, n) => {
        if (n < 40) return
        const { me } = s, parts = s.worms.flatMap((w) => w.map((p) => ({ x: p.x + (w[0].dir ?? 0) * Math.min(3, (me.y - p.y) / 0.9 / 14), y: p.y })))
        if (n % 6 === 0) {
          const risk = [...parts, ...[s.spider, s.flea].filter(Boolean)].find((p) => Math.hypot(p.x - me.x, p.y - me.y) < 3.6 && Math.abs(p.x - me.x) > 0.6), near = (p) => Math.abs(p.x - me.x) - p.y * 0.8, aim = parts.sort((a, b) => near(a) - near(b))[0]
          s.to = risk ? Math.max(0, Math.min(29, me.x + (risk.x > me.x ? -4 : 4))) : aim ? Math.max(0, Math.min(29, aim.x)) : me.x
        }
        const way = s.wave > 1 ? 0 : s.to - me.x
        hand.key('ArrowLeft', way < -0.35)
        hand.key('ArrowRight', way > 0.35)
        hand.key('Space', n > 145 && s.wave === 1)
      },
    },
  },
  // Ahead of the lowest missile, as far as it falls while the shot is on its way.
  'missile-command': {
    store: MODE('missile-command', 'Medium'),
    peek: /cfg:\w+,any:\w+,cities:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const at = (x, y) => hand.spot([0, 0, 800, 600], x, y)
      const m = s.go || n % 26 ? null : [...s.missiles].sort((a, b) => b.y - a.y).find((o) => o.y > 130 && !s.shots.some((q) => Math.hypot(q.tx - o.x, q.ty - o.y) < 90))
      if (m) { const t = Math.hypot(Math.min(...[80, 400, 720].map((x) => Math.abs(x - m.x))), m.y - 540) / 6.4 + 26; s.go = { from: s.hand ?? [400, 300], to: [m.x + m.vx * t, Math.min(520, m.y + m.vy * t)], n: 0 } }
      if (!s.go) return
      const u = ++s.go.n / 14
      s.hand = [0, 1].map((i) => s.go.from[i] + (s.go.to[i] - s.go.from[i]) * u * u * (3 - 2 * u))
      hand.mouse('move', ...at(...s.hand))
      if (s.go.n === 14) { hand.mouse('down', ...at(...s.hand)); hand.mouse('up', ...at(...s.hand)); s.go = null }
    },
    ready: (s) => s.level > 2 && s.missiles.length > 4 && s.blasts.length > 1,
    still: 60,
    how: {
      seconds: 14,
      seed: 2,
      lines: [[0, 'Point ahead of a missile.'], [3, 'Click: a shot flies there and bursts.'], [8, 'Its fire takes every missile it touches.']],
      touch: ['Look ahead of a missile.', 'Tap there: a shot flies up and bursts.', 'Its fire takes every missile it touches.'],
      store: MODE('missile-command', 'Easy'),
      play: (s, hand, n) => {
        const at = (x, y) => hand.spot([0, 0, 800, 600], x, y)
        s.hand ??= [430, 330]
        if (n === 20) hand.mouse('move', ...at(...s.hand))
        if (n === 40) { hand.mouse('down', ...at(...s.hand)); hand.mouse('up', ...at(...s.hand)) }
        const m = s.go || n < 60 || n % 14 ? null : [...s.missiles].sort((a, b) => b.y - a.y).find((o) => o.y > 110 && !s.shots.some((q) => Math.hypot(q.tx - o.x, q.ty - o.y) < 90) && !s.blasts.some((b) => Math.hypot(b.x - o.x, b.y - o.y) < 60))
        if (m) { const t = Math.hypot(Math.min(...[80, 400, 720].map((x) => Math.abs(x - m.x))), m.y - 540) / 6.4 + 46; s.go = { from: s.hand, to: [m.x + m.vx * t, Math.min(520, m.y + m.vy * t)], n: 0 } }
        if (!s.go) return
        const u = Math.min(1, ++s.go.n / 32)
        s.hand = [0, 1].map((i) => s.go.from[i] + (s.go.to[i] - s.go.from[i]) * u * u * (3 - 2 * u))
        hand.mouse('move', ...at(...s.hand))
        if (s.go.n === 36) { hand.mouse('down', ...at(...s.hand)); hand.mouse('up', ...at(...s.hand)); s.go = null }
      },
    },
  },
  // Forty generations are enough for one that knows where the apples are.
  'snake-ai': {
    play: (s, hand, n) => { if (n > 5 && n < 9) hand.tap('Equal') },
    ready: (s, n) => n > 60 * 150,
    still: 70,
    how: {
      seconds: 14,
      lines: [[0, 'Nobody steers: these snakes teach themselves.'], [4, 'Plus makes the training faster, minus slower.'], [8.5, 'Press a small box to see its snake in the large one.']],
      touch: ['Nobody steers: these snakes teach themselves.', 'The slider sets how fast they train.', 'Tap a small box to see its snake in the large one.'],
      from: (s, n) => n > 60 * 60,
      play: (s, hand, n) => {
        const t = n - 60 * 60
        if (t === 260 || t === 310) hand.tap('Equal')
        if (t > 440 && t <= 530) { const u = (t - 440) / 90, soft = u * u * (3 - 2 * u); hand.mouse('move', 1500 - 420 * soft, 900 - 700 * soft) }
        if (t === 545) hand.mouse('down', 1080, 200)
        if (t === 550) hand.mouse('up', 1080, 200)
      },
    },
  },
  // A rich start, an army of each kind, and off to the red castle.
  'mini-rts': {
    store: MODE('mini-rts', 'Easy'),
    peek: /map:\w+\(\),units:/,
    play: (s, hand, n) => {
      const press = (x, y, button) => { const at = hand.spot([-8, -30, 896, 522], x * 22, y * 22); hand.mouse('move', ...at); hand.mouse('down', ...at, button); hand.mouse('up', ...at, button); hand.mouse('leave', ...at) }
      const mine = s.units.filter((u) => u.side === 'player'), army = mine.filter((u) => u.type !== 'peasant')
      if (n < 3) { s.gold = 3000; s.wood = 2000 }
      if (n === 10) hand.tap('KeyQ')
      if (n === 14) press(8.5, 5.5)
      if ([20, 60, 100].includes(n)) hand.tap('Digit1')
      if ([30, 70, 110, 150].includes(n)) hand.tap(n === 70 ? 'KeyV' : n === 150 ? 'KeyT' : 'KeyB')
      if ([34, 74, 114, 154].includes(n)) hand.tap('Enter')
      if (n > 200 && n % 60 === 0 && army.length < 6 && !s.go) hand.tap(`Digit${2 + ((n / 60) % 3)}`)
      if (army.length > 5 && n % 300 === 0) { hand.tap('KeyW'); s.go = n + 4 }
      if (n === s.go) { const foe = s.buildings.find((b) => b.side === 'enemy' && b.type === 'townhall'); if (foe) press(foe.c + 1.5, foe.r + 1.5, 2) }
    },
    ready: (s) => { const foes = s.units.filter((u) => u.side === 'enemy'); return s.units.filter((u) => u.side === 'player' && u.type !== 'peasant' && foes.some((f) => Math.hypot(f.x - u.x, f.y - u.y) < 90)).length > 4 },
    still: 60,
    how: {
      seconds: 16,
      lines: [[0, 'Draw a box around your soldiers to pick them.'], [2.5, 'Right-click the red castle, and they march.'], [7.5, 'When it falls, the battle is yours.']],
      touch: ['Draw a box around your soldiers to pick them.', 'Tap the red castle, and they march.', 'When it falls, the battle is yours.'],
      // Peasants to work, a farm when it gets narrow, a barracks, nine soldiers, and
      // a camp in front of the red castle: there the film begins.
      play: player((s, hand, n) => {
        const spot = (x, y) => hand.spot([-8, -30, 896, 522], x, y), mine = s.units.filter((u) => u.side === 'player'), army = mine.filter((u) => u.type !== 'peasant')
        const castle = s.buildings.find((b) => b.side === 'enemy' && b.type === 'townhall'), press = (at, button) => { hand.mouse('move', ...at); hand.mouse('down', ...at, button); hand.mouse('up', ...at, button) }
        if (window.camp) {
          if (!castle || me.sent) return
          const xs = army.map((u) => u.x), ys = army.map((u) => u.y)
          if (!me.drawn && !me.down) { if (glide(me, hand, spot(Math.min(...xs) - 26, Math.min(...ys) - 30), 40)) { hand.mouse('down', ...me.at); me.down = true } return }
          if (!me.drawn) { if (glide(me, hand, spot(Math.max(...xs) + 26, Math.max(...ys) + 26), 50)) { hand.mouse('up', ...me.at); me.drawn = true } return }
          if ((me.still = (me.still ?? 0) + 1) > 50 && glide(me, hand, spot((castle.c + 1.5) * 22, (castle.r + 1.5) * 22), 45)) { press(me.at, 2); me.sent = true }
          return
        }
        if (n % 40) return
        // Whoever is picked twice is let go, and a house goes where the mouse is: so first
        // nobody is picked, and the mouse leaves the map afterwards.
        const send = (key, to) => { hand.tap('Escape'); hand.tap('Escape'); hand.tap(key); press(to, 2); hand.mouse('leave', ...to) }
        const workers = mine.filter((u) => u.type === 'peasant'), idle = workers.filter((u) => u.task === 'idle'), has = (type) => s.buildings.some((b) => b.side === 'player' && b.type === type)
        if (me.camp) {
          if (army.some((u) => u.task !== 'idle')) return
          if (army.some((u) => Math.hypot(u.x - me.camp[0], u.y - me.camp[1]) > 60)) { send('KeyW', spot(...me.camp)); return }
          hand.tap('Escape'); me.at = [innerWidth * 0.55, innerHeight * 0.75]; hand.mouse('move', ...me.at); window.camp = true
        } else if (idle.length) {
          const kind = workers.filter((u) => u.target?.type === 'wood').length * 2 < workers.length ? 'wood' : 'gold'
          const [node] = s.nodes.filter((k) => k.amount > 0 && k.type === kind).sort((a, b) => Math.hypot(a.c - 3, a.r - 3) - Math.hypot(b.c - 3, b.r - 3))
          send('KeyQ', spot((node.c + 0.5) * 22, (node.r + 0.5) * 22))
        } else if (army.length > 8) {
          me.camp = [(castle.c - 9) * 22, (castle.r + 1) * 22]
          send('KeyW', spot(...me.camp))
        } else if (mine.length >= 5 + 6 * s.buildings.filter((b) => b.side === 'player' && b.type === 'farm').length) { if (s.gold > 40 && s.wood > 20) { hand.tap('KeyB'); hand.tap('Enter') } } else if (workers.length < 5) hand.tap('Digit1')
        else if (!has('barracks')) { if (s.gold > 80 && s.wood > 40) { hand.tap('KeyV'); hand.tap('Enter') } } else hand.tap(`Digit${2 + (army.length % 3)}`)
      }),
      from: () => window.camp,
    },
  },
  // Half a mountain, dug by hand on top of it.
  'idle-miner': {
    store: { 'sid-idle-miner-v1': JSON.stringify({ gold: 48210, totalEarned: 9.2e6, totalClicks: 640, totalBought: 96, owned: { wooden: 25, stone: 20, iron: 16, gold: 12, diamond: 8, 'shaft-1': 6, 'shaft-2': 4, 'shaft-3': 2, drill: 1 }, prestigeMult: 1, prestiges: 0, unlocked: Object.fromEntries(['first-swing', 'first-pickaxe', 'thousand', 'million', 'auto-100'].map((k) => [k, true])) }) },
    play: (s, hand, n) => hand.key('Space', n > 20),
    ready: (s, n) => n > 60 * 12,
    still: 70,
    how: {
      seconds: 15,
      lines: [[0, 'Press the rock, or hold it. Every stroke is gold.'], [5, 'Gold buys helpers: press a room that says Buy.'], [7.2, 'They dig on by themselves, also while you are away.'], [10.8, '1,000 gold in all is the third of nine goals.']],
      store: { ...MODE('idle-miner', 'Easy'), 'sid-idle-miner-v1': JSON.stringify({ gold: 86, totalEarned: 962, totalClicks: 300, totalBought: 6, owned: { wooden: 6 }, prestigeMult: 1, prestiges: 0, unlocked: { 'first-swing': true, 'first-pickaxe': true } }) },
      play: (s, hand, n) => {
        const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4] }
        const go = (from, to, a, b) => { if (n > from && n <= to) { const u = (n - from) / (to - from), soft = u * u * (3 - 2 * u); hand.mouse('move', a[0] + (b[0] - a[0]) * soft, a[1] + (b[1] - a[1]) * soft) } }
        const rock = [1330, 790], room = middle(document.querySelector('.mine-room[aria-label^="Stone"]'))
        go(10, 50, [1000, 940], rock)
        if (n === 60) hand.mouse('down', ...rock)
        if (n === 300) hand.mouse('up', ...rock)
        go(305, 360, rock, room)
        if (n === 372) hand.mouse('down', ...room)
        if (n === 380) hand.mouse('up', ...room)
        go(420, 470, room, rock)
        if (n === 480) hand.mouse('down', ...rock)
      },
    },
  },
  // A summer morning: harvest the first rows, and the tractor comes for it.
  'farming-sim': {
    store: { ...MODE('farming-sim', 'Easy'), 'sid-farming-sim-v1': JSON.stringify({ tiles: Array.from({ length: 36 }, (_, i) => ({ kind: 'planted', seedId: ['sunflower', 'corn', 'tomato', 'corn', 'blueberry', 'sunflower'][Math.floor(i / 6)], stage: i < 24 ? 3 : 2, progress: i < 24 ? 1 : 0.4, wetness: 0.9, plantedAt: 120 })), inventory: { corn: 14, tomato: 9 }, seeds: { tomato: 5, wheat: 5, corn: 9, sunflower: 9 }, gold: 340, hour: 152, weather: 'sun' }) },
    play: (s, hand, n) => {
      if (n === 30) hand.tap('ArrowRight')
      if (n < 60 || n % 16) return
      s.step = (s.step ?? 0) + 1
      if (s.step % 2) hand.tap('Space')
      else hand.tap(s.step % 12 ? (Math.floor(s.step / 12) % 2 ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown')
      if (s.step === 14) hand.tap('KeyS')
    },
    ready: (s) => s.step === 12,
    still: 70,
    how: {
      seconds: 14,
      lines: [[0, 'Draw over the beds: first comes the hoe.'], [3, 'Once more for water, and again to plant.'], [7, 'What is ripe comes in the same way.'], [10, 'S sells it all. With 1,000 gold it is a small farm.']],
      touch: ['Draw over the beds: first comes the hoe.', 'Once more for water, and again to plant.', 'What is ripe comes in the same way.', 'Press Sell all. With 1,000 gold it is a small farm.'],
      store: { ...MODE('farming-sim', 'Easy'), 'sid-farming-sim-v1': JSON.stringify({ tiles: Array.from({ length: 36 }, (_, i) => (i < 30 ? { kind: 'planted', seedId: ['tomato', 'wheat', 'carrot', 'wheat', 'tomato'][Math.floor(i / 6)], stage: i < 24 ? 2 - (Math.floor(i / 6) % 2) : 3, progress: i < 24 ? 0.2 : 1, wetness: 0.95 } : { kind: 'grass' })), inventory: {}, seeds: { tomato: 6 }, gold: 890, hour: 32, weather: 'sun' }) },
      play: (s, hand, n) => {
        // The middle of a bed, as in farming-sim/land.js.
        const at = (c, r) => { const k = 1 / (1 + ((1 / 0.74 - 1) / 6) * (5.5 - r)); return hand.spot([180, 0, 640, 600], 500 + (c - 2.5) * 100 * k, 534 - ((534 - 198) / 0.26) * (1 - k)) }
        const go = (from, to, a, b) => { if (n > from && n <= to) { const u = (n - from) / (to - from), soft = u * u * (3 - 2 * u); hand.mouse('move', a[0] + (b[0] - a[0]) * soft, a[1] + (b[1] - a[1]) * soft) } }
        go(10, 45, [1500, 940], at(0, 5))
        for (const [from, to, c, c2, r] of [[55, 150, 0, 5, 5], [190, 280, 5, 0, 5], [315, 405, 0, 5, 5], [470, 560, 5, 0, 4]]) {
          if (n === from) hand.mouse('down', ...at(c, r))
          go(from, to, at(c, r), at(c2, r))
          if (n === to + 6) hand.mouse('up', ...at(c2, r))
        }
        go(425, 455, at(5, 5), at(5, 4))
        if (n === 640) hand.tap('KeyS')
      },
    },
  },
  // Out deep, one bites, thirteen turns of the reel, and there it is.
  'fishing-sim': {
    store: { ...MODE('fishing-sim', 'Easy'), 'sid-fishing-sim-v1': JSON.stringify({ xp: 640, casts: 41, encyclopedia: { minnow: { count: 9, best: 0.18, zone: 'shallow' }, perch: { count: 7, best: 1.1, zone: 'shallow' }, bass: { count: 6, best: 3.9, zone: 'mid' }, tuna: { count: 1, best: 44, zone: 'deep' } }, lure: 'jig' }) },
    peek: /phase:"aim"/,
    first: true,
    play: (s, hand, n) => {
      s.t = (s.t ?? 0) + 1
      if (n < 20) return
      if (s.phase !== 'aim') s.held = s.gone = false; else if (!s.held) { hand.tap('Space'); s.held = true } else if (s.power > 0.74 && s.up > 0 && !s.gone) { hand.tap('Space'); s.gone = true }
      if (s.phase === 'done' && s.clock > 1.6) hand.tap('Space')
      if (s.phase === 'hook' && s.clock > 0.25) hand.tap('Space')
      if (s.phase === 'reel' && s.t % 9 === 0) hand.tap(s.side === 'L' ? 'ArrowLeft' : 'ArrowRight')
    },
    ready: (s) => s.phase === 'hook',
    still: 68,
    how: {
      seconds: 16,
      lines: [[0, 'Hold Space: the longer, the deeper. Let go to cast.'], [3, 'Wait until a fish takes the lure, then press Space.'], [9, 'Left, right, left, right: that brings it in.'], [11.4, 'There are ten kinds. All ten fill the catch book.']],
      touch: ['Hold on the water: the longer, the deeper.', 'Wait until a fish takes the lure, then tap.', 'Left, right, left, right: that brings it in.', 'There are ten kinds. All ten fill the catch book.'],
      store: { ...MODE('fishing-sim', 'Easy'), 'sid-fishing-sim-v1': JSON.stringify({ xp: 2600, casts: 74, encyclopedia: Object.fromEntries(['minnow', 'perch', 'bass', 'trout', 'catfish', 'tuna', 'grouper', 'shark', 'anglerfish'].map((k) => [k, { count: 1, best: 1 }])), lure: 'jig' }) },
      play: (s, hand, n) => {
        if (n === 50) hand.key('Space')
        if (n > 50 && s.phase === 'aim' && s.power > 0.74) hand.key('Space', false)
        if (s.phase === 'hook' && s.clock > 0.25) hand.tap('Space')
        if (s.phase !== 'reel') s.pulls = 0
        else if (++s.pulls % 11 === 0) hand.tap(s.side === 'L' ? 'ArrowLeft' : 'ArrowRight')
      },
    },
  },
  reversi: { store: MODE('reversi', 'Easy'), rest: 12, play: atTheTable, ready: (s) => s.done === 8, still: 60, how: {
    seconds: 16, seed: 1,
    lines: [[0, 'Put a stone where it traps stones of the other colour.'], [4, 'Everything between two of your stones turns over.'], [9.5, 'A stone in a corner can never be turned back.'], [13, 'Who has more stones at the end has won.']],
    peek: /game:\w+\.id,board:\w+,legal:/,
    from: () => window.moves === 22,
    play: thinks('reversi', (s) => {
      if (!s.mine || s.over) return null
      const { i } = pickAiMove(s.board.map((x) => x && 3 - x), 4, { slips: 0, endgameEmpties: 8, posWeightMul: 1.5, mobilityMul: 2 }, 1)
      return [[(i % 8 + 0.96) / 8.92, (Math.floor(i / 8) + 0.96) / 8.92]]
    }),
  } },
  checkers: { store: MODE('checkers', 'Easy'), rest: 12, play: `(s, hand) => { s.takes = s.ahead = true; return (${atTheTable})(s, hand) }`, ready: (s) => s.done === 8, still: 60, how: {
    seconds: 16,
    lines: [[0, 'Press a red piece, then the square it goes to.'], [3, 'Jump over a dark piece and it is yours, two in a row too.'], [10.5, 'On the far row a piece becomes a king.'], [13.5, 'Take them all and you have won.']],
    peek: /game:\w+\.id,board:\w+,kind:/,
    from: () => window.moves === 8,
    play: thinks('checkers', (s) => {
      if (!s.mine || s.over) return null
      const m = pickAiMove(Uint8Array.from(s.board, (_, i) => [0, 3, 4, 1, 2][s.board[63 - i]]), 6, { kingValue: 3, forcedCapture: true, multiJump: true, slips: 0 }, 1)
      return [m.from, m.path.at(-1)].map((i) => 63 - i).map((i) => [(i % 8 + 1.02) / 9.04, (Math.floor(i / 8) + 1.02) / 9.04])
    }),
  } },
  'chinese-checkers': { store: MODE('chinese-checkers', 'Easy'), rest: 12, play: `(s, hand) => { s.takes = s.ahead = true; s.patch = 0.03; return (${atTheTable})(s, hand) }`, ready: (s) => s.done === 9, still: 60, how: {
    seconds: 15,
    lines: [[0, 'A marble steps into the next hole, or jumps over another.'], [5, 'After a jump it may jump again, over any marble.'], [10, 'Bring all ten into the point across the star first.']],
    peek: /game:\w+\.id,step:[\w.]+,board:\w+,move:/,
    from: () => window.moves === 7,
    play: thinks('chinese-checkers', (s) => {
      if (!s.mine || s.over) return null
      const { from, move } = pickAiMove({ ...initialState(), board: s.board }, HUMAN, 3, true, 0, 1)
      return [from, move.to].map((i) => BOARD.nodes[i]).map((n) => [(n.x + n.z / 2 + 7.11) / 14.22, (n.z * Math.sqrt(3) / 2 + 8.19) / 16.38])
    }),
  } },
  'nine-mens-morris': { store: MODE('nine-mens-morris', 'Easy'), rest: 12, play: atTheTable, ready: (s) => s.done === 6, still: 60, how: {
    seconds: 16,
    lines: [[0, 'First you both lay nine stones, one a turn.'], [6, 'Then you slide a stone along a line to the next point.'], [10.5, 'Three in a row are a mill: take a stone of the computer.'], [14, 'Leave them only two and you have won.']],
    peek: /game:\w+\.id,step:[\w.]+,board:\w+,does:/,
    from: () => window.moves === 7,
    play: thinks('nine-mens-morris', (s, me) => {
      if (!s.mine || s.over) return null
      const count = (who) => s.board.filter((x) => x === who).length, laid = me.laid ?? 0
      const a = pickAiMove({ ...initialState({ phaseEval: 1.6, millRepeat: true }), board: s.board.map((x) => x && 3 - x), turn: AI, placed: { human: laid, ai: laid }, onBoard: { human: count(AI), ai: count(HUMAN) }, phase: s.placing ? 'placing' : 'moving', mustRemove: s.take ? HUMAN : null }, 4, 0, 1)
      if (a.type === 'place') me.laid = laid + 1
      return (a.type === 'remove' ? [a.node] : a.type === 'place' ? [a.to] : [a.from, a.to]).map((i) => NODE_POS[i].map((x) => (x + 0.82) / 7.64))
    }),
  } },
  // Both runners as in their tests: jump, slide, change over when something is in the way.
  'subway-runner': {
    store: { ...MODE('subway-runner', 'Easy'), 'codex.subway-runner.known': '1', 'arcade.subway.best': '9000' },
    peek: /rand:\w+\(\w+\),seed:\w+,alive:/,
    rest: 6,
    play: (s, hand, n) => {
      if (n === 90) hand.tap('Space')
      if (!s.obstacles || n < 100 || !s.distance) return
      s.wait = Math.max(0, (s.wait ?? 0) - 1)
      const reach = 0.6 + s.speed * 0.02 * 0.2, near = s.obstacles.find((o) => o.lane === s.lane && o.z > 0.6 && o.z < reach)
      if (near) { hand.tap(near.type === 'low' ? 'ArrowUp' : 'ArrowDown'); return }
      if (s.wait) return
      const gold = [...s.pickups, ...s.coins].filter((c) => c.z > 1 && c.z < 11).sort((a, b) => a.z - b.z)[0]
      if (gold && gold.lane !== s.lane && !s.obstacles.some((o) => o.z < 2.6 && o.z > 0 && Math.abs(o.lane - s.lane) === 1)) { hand.tap(gold.lane > s.lane ? 'ArrowRight' : 'ArrowLeft'); s.wait = 16 }
    },
    ready: (s) => s.score > 6500 && s.jumpH > 0.25 && s.coins.filter((c) => c.z < 9).length > 3,
    still: 122,
    // A course that has everything: over it, under it, then magnet and shield at once.
    how: {
      seconds: 14,
      lines: [[0, 'Left and right change the lane.'], [2, 'Up jumps over it, down slides under it.'], [5.9, 'Fetch the magnet and the shield.'], [9.1, 'Both at once: one pulls in coins, one takes a hit.']],
      touch: ['Swipe left or right to change the lane.', 'Swipe up to jump over it, down to slide under it.', 'Fetch the magnet and the shield.', 'Both at once: one pulls in coins, one takes a hit.'],
      from: (s) => s.distance > 7350,
      play: (s, hand, n) => {
        if (n === 90) hand.tap('Space')
        if (!s.obstacles || n < 100) return
        if (!s.dealt) {
          let a = 12637
          s.dealt = true
          s.rand = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
        }
        s.wait = Math.max(0, (s.wait ?? 0) - 1)
        const near = s.obstacles.find((o) => o.lane === s.lane && o.z > 0.6 && o.z < 0.6 + s.speed * 0.02 * 0.22)
        if (near && !(s.powers.shield > 0.4 && s.powers.magnet > 0)) { if (s.jumpH <= 0 && s.slide <= 0) hand.tap(near.type === 'low' ? 'ArrowUp' : 'ArrowDown'); return }
        if (s.wait || s.jumpH > 0 || s.slide > 0) return
        const gold = [...s.pickups, ...s.coins].filter((c) => c.z > 2 && c.z < 13).sort((a, b) => a.z - b.z)[0]
        if (!gold || gold.lane === s.lane || !(gold.type || !(s.powers.magnet > 0))) return
        const by = Math.sign(gold.lane - s.lane)
        if (!s.obstacles.some((o) => o.lane === s.lane + by && o.z > -1 && o.z < 4)) { hand.tap(by > 0 ? 'ArrowRight' : 'ArrowLeft'); s.wait = 18 }
      },
    },
  },
  'hand-runner': {
    path: '/runner',
    store: { 'sid-runner-difficulty': 'easy', 'codex.hand-runner.known': '1' },
    peek: /level:[\w$]+,seed:[\w$]+,rand:[\w$]+\([\w$]+\),practice:/,
    rest: 6,
    // The last 146 m before the goal of Easy, on a course that has everything.
    how: {
      seconds: 14.5,
      lines: [[0, 'Left and right change the lane.'], [4.2, 'Up jumps over amber, down slides under blue.'], [8.2, 'A shield breaks what is in the way, a magnet draws in coins.'], [12.2, 'Run as far as the goal and you have made it.']],
      touch: ['Swipe left or right to change the lane.', 'Swipe up over amber, swipe down under blue.', 'A shield breaks what is in the way, a magnet draws in coins.', 'Run as far as the goal and you have made it.'],
      from: (s) => s.way > 1054,
      play: (s, hand, n) => {
        if (n === 90) document.querySelectorAll('.hr-start button')[1].click()
        if (!s.things || n < 130) return
        const START = 1054
        if (!s.dealt) {
          s.dealt = true
          s.way = START - 40
          s.speed = 11.3
          s.next = START + 176
          s.things.length = s.gold.length = s.gifts.length = 0
          let id = 1e6
          const row = (at, ...kinds) => kinds.forEach((kind, lane) => kind && s.things.push({ id: ++id, at: START + at, lane, kind, reach: kind === 'wall' ? 2.3 : 0.55, gone: false, met: false }))
          const gold = (at, lane, many = 6, y = () => 0) => { for (let i = 0; i < many; i++) s.gold.push({ id: ++id, at: START + at + i * 1.6, lane, y: y(i / (many - 1)), gone: false }) }
          const give = (at, kind) => s.gifts.push({ id: ++id, at: START + at, lane: 1, kind, gone: false })
          row(21, 0, 'wall', 'low'); gold(14, 0, 8)
          row(43, 'wall', 0, 'high'); gold(37, 1, 8)
          row(63, 'wall', 'low', 0); gold(58.5, 1, 7, (k) => Math.sin(k * Math.PI) * 1.7)
          row(82, 0, 'high', 'wall'); gold(86, 1, 4)
          give(97, 'shield'); give(99.6, 'magnet')
          for (let i = 0; i < 7; i++) for (const lane of [0, 1, 2]) gold(106 + i * 4 + lane * 1.3, lane, 1, () => 0)
          row(121, 0, 'wall', 0)
          s.keys = [[9, 'ArrowLeft'], [31, 'ArrowRight'], [58, 'ArrowUp'], [79, 'ArrowDown']]
        }
        while (s.keys[0] && s.way >= START + s.keys[0][0]) hand.tap(s.keys.shift()[1])
      },
    },
  },
  'temple-runner': {
    store: { ...MODE('temple-runner', 'Easy') },
    peek: /rand:\w+,seed:\w+,speedBonus:/,
    rest: 6,
    play: (s, hand, n) => {
      if (n === 90) hand.tap('Space')
      if (!s.obstacles || n < 100 || !s.distance) return
      if (s.turnDir && s.turnIn < 3.5) { hand.tap(s.turnDir > 0 ? 'ArrowRight' : 'ArrowLeft'); return }
      const near = s.obstacles.find((o) => o.lane === s.lane && o.z > 0 && o.z < s.pace * 0.32)
      if (near) { hand.tap(near.type === 'vine' ? 'ArrowDown' : 'ArrowUp'); return }
      s.wait = Math.max(0, (s.wait ?? 0) - 1)
      const gold = [...s.gems, ...s.coins].filter((c) => c.z > 1 && c.z < 11).sort((a, b) => a.z - b.z)[0]
      if (!s.wait && gold && gold.lane !== s.lane && !(s.turnDir && s.turnIn < 9) && !s.obstacles.some((o) => o.z < 2.6 && o.z > 0 && Math.abs(o.lane - s.lane) === 1)) { hand.tap(gold.lane > s.lane ? 'ArrowRight' : 'ArrowLeft'); s.wait = 16 }
    },
    ready: (s) => s.score > 5000 && s.height > 0.25,
    still: 2,
    // A corner, under it, over it, then magnet and shield at once, and a knock that does nothing.
    how: {
      seconds: 14,
      lines: [[0, 'Where the path turns, press that way.'], [2.8, 'Down slides under vines, up jumps over holes and rocks.'], [6, 'Magnet and shield last ten seconds each.'], [8.2, 'Both at once: one pulls in coins, one takes a hit.']],
      touch: ['Where the path turns, swipe that way.', 'Swipe down under vines, up over holes and rocks.', 'Magnet and shield last ten seconds each.', 'Both at once: one pulls in coins, one takes a hit.'],
      from: (s) => s.distance > 7330,
      play: (s, hand, n) => {
        if (n === 90) hand.tap('Space')
        if (!s.obstacles || n < 100) return
        if (!s.dealt) {
          const deal = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
          s.dealt = true
          s.rand = deal(7129); s.luck = deal(7130)
          s.turnIn = 40 + s.rand() * 30; s.powerIn = 70 + s.luck() * 60
        }
        s.wait = Math.max(0, (s.wait ?? 0) - 1)
        if (s.turnDir && s.turnIn < 3.6) { if (!s.wait) { hand.tap(s.turnDir > 0 ? 'ArrowRight' : 'ArrowLeft'); s.wait = 14 } return }
        const near = s.obstacles.find((o) => o.lane === s.lane && o.z > 0.6 && o.z < 0.6 + s.pace * 0.24)
        if (near && !(s.powers.shield > 0.4 && s.powers.magnet > 0)) { if (s.height <= 0 && s.slide <= 0) hand.tap(near.type === 'vine' ? 'ArrowDown' : 'ArrowUp'); return }
        if (s.wait || s.height > 0 || s.slide > 0 || (s.turnDir && s.turnIn < 8)) return
        const gold = [...s.charms, ...s.gems, ...s.coins].filter((c) => c.z > 2 && c.z < 14).sort((a, b) => a.z - b.z)[0]
        if (!gold || gold.lane === s.lane || !(gold.type || !(s.powers.magnet > 0))) return
        const by = Math.sign(gold.lane - s.lane)
        if (!s.obstacles.some((o) => o.lane === s.lane + by && o.z > -1 && o.z < 4)) { hand.tap(by > 0 ? 'ArrowRight' : 'ArrowLeft'); s.wait = 18 }
      },
    },
  },
  'connect-four': {
    store: MODE('connect-four', 'Easy'),
    rest: 12,
    play: FOUR,
    ready: () => window.moves === 5,
    still: 113,
    how: { seconds: 12, seed: 8, lines: [[0, 'Press a column, and your gold disc falls into it.'], [5.5, 'Threaten two places at once: one disc cannot stop both.'], [8.5, 'Four in a row wins, across, upright or slanting.']] },
  },
  flappy: {
    peek: /cfg:\w+,rand:/,
    play: (s, hand) => {
      const gate = s.gates.find((g) => g.at - s.far + 68 > 112), low = gate ? gate.low - 18 - Math.min(26, (gate.low - gate.top) * 0.14) : 270
      if (!s.time || (s.y + s.vy * 0.016 > low && s.vy > -60)) hand.tap('Space')
    },
    ready: (s) => s.score >= 5,
    still: 92,
    // The last pairs of the night: the film ends when the day breaks.
    how: {
      seconds: 13,
      lines: [[0, 'Press Space and the bird beats its wings.'], [2.6, 'Let it sink, then beat again: through the gap.'], [6.4, 'Every pair you pass lights up.'], [10.4, 'With 50 pairs lit the day breaks: you have won.']],
      touch: ['Tap and the bird beats its wings.', 'Let it sink, then tap again: through the gap.', 'Every pair you pass lights up.', 'With 50 pairs lit the day breaks: you have won.'],
      store: MODE('flappy', 'Easy'),
      from: (s, n) => n > 48,
      play: (s, hand, n) => {
        if (n === 0) s.score = 42
        const gate = s.gates.find((g) => g.at - s.far + 68 > 112), low = gate ? gate.low - 18 - Math.min(40, (gate.low - gate.top) * 0.2) : 300
        if (n >= 45 && (!s.time || (s.y + s.vy * 0.016 > low && s.vy > -60))) { hand.key('Space', false); hand.key('Space'); hand.since = n }
        if (n === hand.since + 7) hand.key('Space', false)
      },
    },
  },
  'doodle-jump': {
    peek: /cfg:\w+,rand:/,
    play: (s, hand) => {
      if (!s.time) hand.tap('ArrowRight')
      const peak = s.vy < 0 ? (s.vy * s.vy) / (2 * s.cfg.gravity) : 0
      const near = s.bugs.find((m) => m.alive && Math.abs(m.y - s.y) < 90 && Math.abs(m.x - s.x) < 46 && !(s.vy > 0 && s.y < m.y - 20))
      const next = s.leaves.filter((l) => l.alive && l.type !== 'breakable' && l.y > s.y - peak + 10 && !s.bugs.some((m) => Math.abs(m.x - l.x - 34) < 44 && m.y < l.y + 10 && l.y - m.y < 60)).sort((a, b) => a.y - b.y)[0]
      const way = near ? (near.x > s.x ? -99 : 99) : next ? next.x + 34 - s.x : 0
      hand.key('ArrowLeft', way < -10)
      hand.key('ArrowRight', way > 10)
    },
    ready: (s) => s.score > 440,
    after: 60,
    still: 13,
    // The last stretch up to the stars.
    how: {
      seconds: 13,
      lines: [[0, 'It jumps by itself. Left and right steer it.'], [3.4, 'Come down on a leaf and it jumps again.'], [7, 'Go around the beetles, or land on them.'], [10.4, 'Up among the stars you have won.']],
      touch: ['It jumps by itself. Hold left or right to steer.', 'Come down on a leaf and it jumps again.', 'Go around the beetles, or land on them.', 'Up among the stars you have won.'],
      store: MODE('doodle-jump', 'Easy'),
      from: (s, n) => n > 43,
      play: `(s, hand, n) => { if (n) (${toTheStars})(s, hand, n); else (${afresh})(9) }`,
    },
  },
  // From wall to wall without a break, up to where the mammoth sleeps in the ice.
  'icy-tower': {
    peek: /cfg:\w+,rand:\w+,ledges:/,
    play: (s, hand) => {
      s.to = s.x > 352 ? -1 : s.x < 48 ? 1 : (s.to ?? 1)
      hand.key('Space', true)
      hand.key('ArrowLeft', s.to < 0)
      hand.key('ArrowRight', s.to > 0)
    },
    ready: (s) => s.floor >= 114 && s.chain > 3 && s.x < 60,
    still: 34,
    // The last floors below the rim, from a stand.
    how: {
      seconds: 12,
      lines: [[0, 'Hold Space and run at a wall.'], [1.8, 'The goat kicks off. Change the arrow right after it.'], [5, 'Kick after kick without a break lifts higher.'], [9, 'Up on the rim, at floor 180, you have won.']],
      touch: ['Hold jump and run at a wall.', 'The goat kicks off. Change the arrow right after it.', 'Kick after kick without a break lifts higher.', 'Up on the rim, at floor 180, you have won.'],
      store: MODE('icy-tower', 'Easy'),
      from: (s, n) => n > 62,
      play: `(s, hand, n) => { if (n) (${upTheTower})(s, hand, n); else (${afresh})(1) }`,
    },
  },
  // Looks before it hops: some frogs sit in their lotus, the next one is just about to land.
  frogger: {
    store: MODE('frogger', 'Easy'),
    peek: /cfg:\w+,rand:\w+,score:0,level:1,lives:\w+\.lives/,
    play: `(s, hand, n) => { if (n) (${toTheLotus})(s, hand, n, 6); else (${afresh})(3) }`,
    ready: (s) => s.homes.filter(Boolean).length > 1 && s.y > 80 && s.y < 120 && !s.down && [1, 4, 7, 10, 13].some((c, i) => !s.homes[i] && s.x - c * 40 > 50 && s.x - c * 40 < 90),
    still: 20,
    // Four are home already: the fifth crosses the road and the river.
    how: {
      seconds: 11.8,
      lines: [[0, 'One press is one hop. Wait for a gap between the cars.'], [5.6, 'On the river, hop from raft to raft.'], [8.8, 'A frog in each of the five lotus flowers: you have won.']],
      touch: ['One tap or swipe is one hop. Wait for a gap between the cars.', 'On the river, hop from raft to raft.', 'A frog in each of the five lotus flowers: you have won.'],
      from: (s, n) => n > 49,
      play: `(s, hand, n) => { if (!n) (${afresh})(7); if (n === 1) s.homes = [true, true, false, true, true]; if (n > 45 && s.level < 2) (${toTheLotus})(s, hand, n, 19) }`,
    },
  },
  // In the middle of the room, two of the cleaners pale and close.
  pacman: {
    store: MODE('pacman', 'Easy'),
    peek: /cfg:\w+,rand:\w+,score:0,level:1,lives:\w+\.lives/,
    play: `(s, hand, n) => { if (n) (${afterCrumbs})(s, hand, n); else (${afresh})(23) }`,
    ready: (s) => s.mode === 'frightened' && s.power > 4.5 && s.pac.y > 4 && s.pac.y < 25 && s.chasers.some((g) => g.mode === 'frightened' && !g.home && Math.hypot(g.x - s.pac.x, g.y - s.pac.y) < 2.4),
    still: 8,
    // Straight to the battery in the corner, then after the cleaners.
    how: {
      seconds: 12,
      lines: [[0, 'The arrow keys choose the way. Eat every crumb.'], [1.6, 'Keep away from the four cleaners.'], [3.7, 'A battery turns them around: now you chase them.']],
      touch: ['Swipe to choose the way. Eat every crumb.', 'Keep away from the four cleaners.', 'A battery turns them around: now you chase them.'],
      from: (s, n) => n > 49,
      play: `(s, hand, n) => { if (!n) (${afresh})(10); if (n > 45) (${afterCrumbs})(s, hand, n, true) }`,
    },
  },
  galaga: {
    peek: /cfg:\w+,any:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const x = s.ship.x, drop = s.drops.find((d) => d.y > 400 && Math.abs(d.x - x) < 26), ram = s.enemies.find((e) => e.state === 'attacking' && e.y > 420 && Math.abs(e.x - x) < 36)
      const aim = s.enemies.filter((e) => e.y > 60).sort((a, b) => (b.state === 'attacking') - (a.state === 'attacking') || Math.abs(a.x - x) - Math.abs(b.x - x))[0], from = drop ?? ram
      const way = from ? (x > from.x === x < 440 || x < 40 ? 99 : -99) : aim ? aim.x - x : 0
      hand.key('ArrowLeft', way < -5)
      hand.key('ArrowRight', way > 5)
      hand.key('Space', Math.abs(way) < 40 && (s.stage < 3 || !s.queue.length || Boolean(ram)))
    },
    ready: (s) => s.stage > 2 && !s.queue.length && s.enemies.length > 24 && s.enemies.length < 36 && s.enemies.filter((e) => e.state === 'attacking').length > 1,
    still: 98,
    how: {
      seconds: 14,
      lines: [[0, 'Left and right move the ship.'], [3.5, 'Hold Space to shoot.'], [8, 'Shoot them all, and the next stage comes.']],
      touch: ['Drag to move the ship.', 'It shoots while you touch.', 'Shoot them all, and the next stage comes.'],
      store: MODE('galaga', 'Easy'),
      from: (s) => !s.queue.length && s.enemies.length > 5 && s.enemies.length < 14 && s.enemies.every((e) => e.y < 400) && s.ship.alive && (s.f = 0, true),
      play: (s, hand, n) => {
        if (n === 5) hand.tap('Space')
        if (s.f >= 0) s.f++
        const x = s.ship.x
        if (n % 8 === 0) {
          const near = s.drops.find((d) => d.y > 380 && Math.abs(d.x - x) < 30) ?? s.enemies.find((e) => e.state === 'attacking' && e.y > 400 && Math.abs(e.x - x) < 40)
          const aim = s.enemies.filter((e) => e.y > 60).sort((a, b) => (b.state === 'attacking') - (a.state === 'attacking') || Math.abs(a.x - x) - Math.abs(b.x - x))[0]
          s.to = near ? x + ((x > near.x) === (x < 440) || x < 40 ? 70 : -70) : aim?.x ?? x
        }
        const way = s.f < 40 ? 0 : s.to - x
        hand.key('ArrowLeft', way < -6)
        hand.key('ArrowRight', way > 6)
        hand.key('Space', !(s.f < 215) && s.enemies.length > 0)
      },
    },
  },
  // The last rows of the fox, then it gets its colours.
  nonogram: {
    peek: /\.\.\.\w+,name:/,
    store: { ...MODE('nonogram', 'Medium'), 'codex.nonogram.coach': 'done', 'codex.nonogram.seen.Medium': JSON.stringify(PICTURES.Medium.flatMap((p, i) => (p.startsWith('Fox') ? [] : [i]))) },
    play: (s, hand, n) => {
      s.runs ??= [...s.art.matchAll(/[A-Z]+/g)].flatMap(({ index: from, 0: { length } }) => Array.from({ length }, (_, k) => from + k)).reduce((runs, i) => {
        if (runs.at(-1)?.at(-1) === i - 1 && i % s.w) runs.at(-1).push(i)
        else runs.push([i])
        return runs
      }, [])
      if (n % 3) return
      const box = document.querySelector('.ng-field').getBoundingClientRect(), at = (i) => [box.left + ((i % s.w) + 0.5) * box.width / s.w, box.top + (Math.floor(i / s.w) + 0.5) * box.height / s.h]
      if (s.k === undefined && s.runs.length) { hand.mouse('down', ...at(s.runs[0][0])); s.k = 0 } else if (s.k + 1 < s.runs[0]?.length) hand.mouse('move', ...at(s.runs[0][++s.k]))
      else if (s.runs.length) { hand.mouse('up', ...at(s.runs.shift().at(-1))); s.k = undefined }
    },
    ready: (s) => s.runs.length === 10,
    after: 22,
    still: 78,
    how: {
      seconds: 14,
      store: { ...MODE('nonogram', 'Easy'), 'codex.nonogram.coach': 'done', 'codex.nonogram.seen.Easy': JSON.stringify(PICTURES.Easy.flatMap((p, i) => (p.startsWith('Heart') ? [] : [i]))) },
      lines: [[0, 'The numbers say how many squares of a line are filled.'], [3, 'Press and draw. An 8 in a line of eight is a sure start.'], [9, 'Every square right, and the picture comes to life.']],
      play: player((s, hand) => {
        // the longest runs first
        me.runs ??= [...s.art.matchAll(/[A-Z]+/g)].flatMap(({ index: from, 0: { length } }) => Array.from({ length }, (_, k) => from + k)).reduce((runs, i) => {
          if (runs.at(-1)?.at(-1) === i - 1 && i % s.w) runs.at(-1).push(i)
          else runs.push([i])
          return runs
        }, []).sort((a, b) => b.length - a.length)
        const [run] = me.runs
        if (!run || (me.still = (me.still ?? 0) + 1) < 12) return
        const box = document.querySelector('.ng-field').getBoundingClientRect(), at = (i) => [box.left + ((i % s.w) + 0.5) * box.width / s.w, box.top + (Math.floor(i / s.w) + 0.5) * box.height / s.h]
        if (!me.down) { if (glide(me, hand, at(run[0]), 22)) { hand.mouse('down', ...me.at); me.down = true } return }
        if (glide(me, hand, at(run.at(-1)), 5 * run.length)) { hand.mouse('up', ...me.at); me.down = false; me.runs.shift(); me.still = 0 }
      }),
    },
  },
  // The last pieces of the fence, then the flowers come up and the sheep jump in.
  slitherlink: {
    store: { ...MODE('slitherlink', 'Medium'), 'codex.slitherlink.coach': 'done' },
    play: LOOP,
    ready: (s) => s.ring?.length - s.k === 14,
    still: 110,
    how: LESSON('slitherlink', [[0, 'Drag from post to post to build the fence.'], [4, 'A number says how many of its four sides have fence.'], [9, 'Make one closed loop, and the sheep come in.']]),
  },
  // The sea runs into the last squares, the islands turn green, a boat sails round.
  nurikabe: {
    store: { ...MODE('nurikabe', 'Medium'), 'codex.nurikabe.coach': 'done' },
    play: SHADE,
    ready: (s) => s.plan?.length === 12,
    still: 100,
    how: LESSON('nurikabe', [[0, 'Click a square to let the sea in.'], [3, 'Each number is an island of that many squares.'], [7, 'The sea is one piece, and never fills a block of four.']], ['Tap a square to let the sea in.', 'Each number is an island of that many squares.', 'The sea is one piece, and never fills a block of four.']),
  },
  // The last tiles are turned over, then a branch grows from flower to flower.
  hitori: {
    store: { ...MODE('hitori', 'Medium'), 'codex.hitori.coach': 'done' },
    play: SHADE,
    ready: (s) => s.plan?.length === 6,
    still: 100,
    how: LESSON('hitori', [[0, 'Click a number that repeats, and its tile turns over.'], [4, 'No number may stand twice in a row or column.'], [8, 'Dark tiles never touch, and the light ones stay joined.']], ['Tap a number that repeats, and its tile turns over.', 'No number may stand twice in a row or column.', 'Dark tiles never touch, and the light ones stay joined.']),
  },
  // The chain closes, and light runs from pearl to pearl.
  masyu: {
    store: { ...MODE('masyu', 'Medium'), 'codex.masyu.coach': 'done' },
    play: LOOP,
    ready: (s) => s.ring?.length - s.k === 16,
    still: 90,
    how: LESSON('masyu', [[0, 'Drag from cell to cell to lay the chain.'], [4, 'It turns on a black pearl and runs straight through a white.'], [9, 'Close one chain through every pearl.']]),
  },
  // The last digits, then the drawer opens.
  kakuro: {
    store: { ...MODE('kakuro', 'Medium'), 'codex.kakuro.coach': 'done' },
    play: (s, hand, n) => {
      if (!s.plan) {
        const game = JSON.parse(localStorage.getItem('codex.kakuro.game'))
        if (!game) { if (!n) hand.tap('Digit1'); return }
        s.plan = game.puzzle.sol.flatMap((d, i) => (d ? [[i, d]] : []))
        s.from = n + 6
        hand.tap('KeyZ')
        return
      }
      if (n < s.from || !s.plan.length) return
      if (n % 9 === 0) document.querySelector(`#kk-${s.plan[0][0]}`).click()
      if (n % 9 === 4) hand.tap(`Digit${s.plan.shift()[1]}`)
    },
    ready: (s, n) => s.plan?.length === 9 && n % 9 === 5,
    still: 110,
    how: LESSON('kakuro', [[0, 'Each run of cells adds up to the sum beside it.'], [3, 'Pick a cell, then its digit.'], [7, 'No digit comes twice in a run.'], [10, 'When every sum is right, the drawer opens.']]),
  },
  // The last bridges, then the light of the tower goes round and the sky turns green.
  'bridges-hashi': {
    store: { ...MODE('bridges-hashi', 'Medium'), 'codex.bridges-hashi.coach': 'done' },
    play: (s, hand, n) => {
      const box = document.querySelector('.hashi').getBoundingClientRect(), size = s.size ?? 9, c = box.width / (size + 0.24), at = ([r, q]) => [box.left + (q + 0.62) * c, box.top + (r + 0.62) * c]
      const pull = (a, b, t) => { const x = at(a), y = at(b); if (t === 0) hand.mouse('down', ...x); if (t === 3) hand.mouse('move', (x[0] + y[0]) / 2, (x[1] + y[1]) / 2); if (t === 6) hand.mouse('move', ...y); if (t === 8) hand.mouse('up', ...y) }
      if (!s.plan) {
        const game = JSON.parse(localStorage.getItem('codex.bridges-hashi.game'))
        if (!game) { const q = Math.floor(n / 10), r = Math.floor(q / size) % size; if (q % size < size - 1) pull([r, q % size], [r, q % size + 1], n % 10); return }
        // A lane leads from an island to the next one on its right and below it.
        const { n: wide, isles, answer } = game.puzzle, lanes = isles.flatMap(([r, q]) => [[0, 1], [1, 0]].flatMap(([dr, dq]) => {
          const next = isles.filter(([y, x]) => (dr ? x === q && y > r : y === r && x > q)).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]
          return next ? [[[r, q], [next[0], next[1]]]] : []
        }))
        s.size = wide
        s.plan = lanes.flatMap((lane, e) => Array(answer[e]).fill(lane))
        s.from = n - n % 10 + 20
        hand.tap('KeyZ')
        return
      }
      if (n < s.from || !s.plan.length) return
      pull(...s.plan[0], n % 10)
      if (n % 10 === 9) s.plan.shift()
    },
    ready: (s, n) => s.plan?.length === 7 && n % 10 === 0,
    still: 110,
    how: LESSON('bridges-hashi', [[0, 'Drag from one island to the next to build a bridge.'], [4, 'The number says how many bridges an island needs.'], [8, 'Two at most side by side, and none may cross.'], [10, 'Join all the islands, and every cabin has light.']]),
  },
  // Numbers first, one slab after the other; the wide open gravel waits for the camera.
  minesweeper: {
    store: MODE('minesweeper', 'Medium'),
    seed: 5,
    peek: /\.\.\.\w+,board:\w+,logical:\w+,open:\w+,from:/,
    play: (s, hand, n) => {
      const slabs = document.querySelectorAll('.ms-cell')
      if (!s.board) { if (n === 2) slabs[136].click(); return }
      const { w, h } = s.size, slow = s.open.reduce((sum, v) => sum + v, 0) > 48
      if (n % (slow ? 18 : 5)) return
      const near = (i) => { const out = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const c = i % w + x, r = Math.floor(i / w) + y; if ((x || y) && c >= 0 && c < w && r >= 0 && r < h) out.push(r * w + c) } return out }
      const edge = [...s.board.keys()].filter((i) => !s.open[i] && near(i).some((j) => s.open[j]))
      const mine = edge.find((i) => s.board[i] === -1 && !/flag/.test(slabs[i].getAttribute('aria-label')))
      const safe = edge.filter((i) => s.board[i] !== -1).sort((a, b) => (s.board[a] === 0) - (s.board[b] === 0)), next = slow ? safe.at(-1) : safe[0]
      if (mine !== undefined && (n / (slow ? 18 : 5)) % 2) slabs[mine].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
      else if (next !== undefined) slabs[next].click()
    },
    ready: (s) => s.open && s.open.reduce((sum, v) => sum + v, 0) > 48,
    still: 60,
    // A small board with few mines: flags and double-clicks finish it.
    how: {
      seconds: 16,
      lines: [[0, 'Click a slab. The first one is always safe.'], [2.2, 'A number counts the mines around it.'], [4.5, 'Right-click where a mine must be.'], [9, 'Its flags are set? Double-click the number.']],
      touch: ['Tap a slab. The first one is always safe.', 'A number counts the mines around it.', 'Hold a slab where a mine must be.', 'Its flags are set? Tap the number.'],
      store: { ...MODE('minesweeper', 'Custom'), 'codex.minesweeper.custom': JSON.stringify({ boardW: 8, boardH: 8, mineDensity: 8, safeRadius: 1, noGuess: 1 }) },
      play: (s, hand, n) => {
        const my = (hand.my ??= { at: [1180, 860], from: [1180, 860], start: 20, ends: 62 }), slabs = document.querySelectorAll('.ms-cell'), says = [...slabs].map((c) => c.getAttribute('aria-label'))
        const on = (i) => { const b = slabs[i].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }
        if (!my.act) {
          if (n < my.start || (s.status && s.status !== 'playing')) return
          if (!s.board) my.act = { i: 27, kind: 'open' }
          else {
            const { w, h } = s.size, near = (i) => { const out = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const c = i % w + x, r = Math.floor(i / w) + y; if ((x || y) && c >= 0 && c < w && r >= 0 && r < h) out.push(r * w + c) } return out }
            const flag = (i) => /flag/.test(says[i]), shut = (i) => near(i).filter((j) => !s.open[j] && !flag(j)), left = (i) => s.board[i] - near(i).filter(flag).length
            const numbers = [...slabs.keys()].filter((i) => s.open[i] && s.board[i] > 0 && shut(i).length), full = numbers.filter((i) => !left(i)).sort((a, b) => shut(b).length - shut(a).length)[0], sure = numbers.find((i) => left(i) === shut(i).length)
            if (full === undefined && sure === undefined) return
            my.act = full !== undefined ? { i: full, kind: 'rest' } : { i: shut(sure)[0], kind: 'flag' }
          }
          my.from = my.at; my.start = n; my.ends = n + 34
        }
        const t = Math.min(1, (n - my.start) / (my.ends - my.start)), e = t * t * (3 - 2 * t), to = on(my.act.i), slab = slabs[my.act.i], beat = n - my.ends
        if (beat <= 0) { my.at = my.from.map((v, k) => v + (to[k] - v) * e); hand.mouse('move', ...my.at); return }
        const { kind } = my.act
        if (kind === 'flag') { if (beat === 5) slab.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })) }
        else {
          if (beat === 5 || (kind === 'rest' && beat === 15)) hand.mouse('down', ...to)
          if (beat === 10 || (kind === 'rest' && beat === 20)) hand.mouse('up', ...to)
          if (kind === 'open' && beat === 11) slab.click()
          if (kind === 'rest' && beat === 21) slab.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }))
        }
        if (beat > (kind === 'open' ? 100 : 38)) { my.act = null; my.start = n }
      },
      from: (s, n) => n === 12,
    },
  },
  // Two tiles for each of three boxes, which get their flowers.
  sudoku: {
    store: {
      ...MODE('sudoku', 'Medium'),
      'codex.sudoku.game': '{"mode":"Medium","puzzle":"073090021002040670000205000930010400040802090005030018000107000019060200380020140","solution":"473698521852341679691275834938716452147852396265934718524187963719463285386529147","board":"473698521852341679691275800938716402147852390265030018524107000019060200380020140","notes":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,128,0,0,164,0,0,0,0,24,0,0,0,148,0,0,0,0,272,0,0,0,0,112],"hints":3,"seconds":187,"past":[],"future":[]}',
    },
    play: (s, hand, n) => {
      s.plan ??= [48, 50, 25, 26, 63, 74, 44, 51]
      s.solution ??= JSON.parse(localStorage.getItem('codex.sudoku.game')).solution
      const i = s.plan[Math.floor((n - 20) / 40)], beat = (n - 20) % 40, on = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }
      if (n < 20 || i === undefined) return
      const cell = document.querySelector(`.sdk-cell[data-i="${i}"]`), tile = document.querySelectorAll('.sdk-key')[s.solution[i] - 1]
      if (beat === 0) { hand.mouse('down', ...on(cell)); hand.mouse('up', ...on(cell)) }
      if (beat === 18) hand.mouse('down', ...on(tile))
      if (beat === 24) hand.mouse('up', ...on(tile))
    },
    ready: (s, n) => n === 12,
    still: 74,
    // The last five gaps of a wall.
    how: {
      seconds: 15,
      lines: [[0, 'Choose a gap in the wall.'], [1.7, 'Set the tile that fits, or press 1 to 9.'], [6, 'Every row, column and box holds 1 to 9 once.'], [10.5, 'Fill the last gap and the wall is finished.']],
      touch: ['Tap a gap in the wall.', 'Then tap the tile that fits.', 'Every row, column and box holds 1 to 9 once.', 'Fill the last gap and the wall is finished.'],
      store: { ...MODE('sudoku', 'Medium'), 'codex.sudoku.game': JSON.stringify({ mode: 'Medium', puzzle: '073090021002040670000205000930010400040802090005030018000107000019060200380020140', solution: '473698521852341679691275834938716452147852396265934718524187963719463285386529147', board: '473098521852341679691275034938716452147802396265934718524187960019463285386529147', notes: Array(81).fill(0), hints: 3, seconds: 411, past: [], future: [] }) },
      play: (s, hand, n) => {
        const my = (hand.my ??= { at: [1180, 860], from: [1180, 860] }), step = Math.floor((n - 24) / 138), beat = (n - 24) % 138, goal = [[24, 8], [3, 6], [63, 7], [62, 3], [40, 5]][step]
        if (n < 24 || !goal) return
        const on = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }, late = beat >= 62, b = late ? beat - 62 : beat
        const el = late ? document.querySelectorAll('.sdk-key')[goal[1] - 1] : document.querySelector(`.sdk-cell[data-i="${goal[0]}"]`)
        if (!el) return // the shelf is gone once the wall is finished
        const to = on(el), t = Math.min(1, b / 36), e = t * t * (3 - 2 * t)
        if (b === 0) my.from = my.at
        if (b <= 36) { my.at = my.from.map((v, k) => v + (to[k] - v) * e); hand.mouse('move', ...my.at) }
        if (b === 42) hand.mouse('down', ...to)
        if (b === 49) hand.mouse('up', ...to)
      },
      from: (s, n) => n === 12,
    },
  },
  // Nine macarons are eaten already, the next six follow.
  'peg-solitaire': {
    store: {
      ...MODE('peg-solitaire', 'Hard'),
      'codex.peg-solitaire.game': JSON.stringify({ mode: 'Hard', puzzle: { pegs: Array.from({ length: 33 }, (_, i) => i).filter((i) => i !== 16) }, past: [], marks: [[28, 16], [25, 23], [32, 24], [30, 32], [11, 25], [17, 29], [32, 24], [5, 17], [3, 5]], next: [], seconds: 0, hints: 0, revealed: false }),
    },
    play: (s, hand, n) => {
      const jump = [[2, 10], [0, 2], [17, 29], [26, 24], [12, 26], [29, 17]][Math.floor((n - 20) / 52)], beat = (n - 20) % 52
      if (n < 20 || !jump || (beat !== 0 && beat !== 22)) return
      const hole = document.querySelectorAll('.peg-hole')[jump[beat ? 1 : 0]], b = hole.getBoundingClientRect(), at = [b.left + b.width / 2, b.top + b.height / 2]
      if (!beat && hole.getAttribute('aria-pressed') === 'true') return
      hand.mouse('down', ...at); hand.mouse('up', ...at)
    },
    ready: (s, n) => n === 12,
    still: 20,
    // The last five jumps of the full plate.
    how: {
      seconds: 15,
      lines: [[0, 'Pick up a macaron. Gold rings show where it can go.'], [2.4, 'The one it jumps over is eaten.'], [6, 'Bring them in from the edge to the middle.'], [10.5, 'Leave the last one in the golden centre.']],
      touch: ['Tap a macaron. Gold rings show where it can go.', 'The one it jumps over is eaten.', 'Bring them in from the edge to the middle.', 'Leave the last one in the golden centre.'],
      store: { ...MODE('peg-solitaire', 'Hard'), 'codex.peg-solitaire.game': JSON.stringify({ mode: 'Hard', puzzle: { pegs: Array.from({ length: 33 }, (_, i) => i).filter((i) => i !== 16) }, past: [], marks: [[28, 16], [25, 23], [32, 24], [30, 32], [11, 25], [17, 29], [32, 24], [5, 17], [3, 5], [2, 10], [0, 2], [17, 29], [26, 24], [12, 26], [29, 17], [17, 5], [2, 10], [15, 17], [10, 24], [23, 25], [26, 24], [21, 23], [24, 22], [27, 15], [15, 3], [6, 8]], next: [], seconds: 0, hints: 0, revealed: false }) },
      play: (s, hand, n) => {
        const my = (hand.my ??= { at: [1180, 860], from: [1180, 860] }), step = Math.floor((n - 24) / 140), beat = (n - 24) % 140, jump = [[9, 7], [20, 6], [6, 8], [3, 15], [14, 16]][step]
        if (n < 24 || !jump) return
        const holes = document.querySelectorAll('.peg-hole'), late = beat >= 62, b = late ? beat - 62 : beat, hole = holes[jump[late ? 1 : 0]], box = hole.getBoundingClientRect(), to = [box.left + box.width / 2, box.top + box.height / 2]
        if (!late && b >= 36 && hole.getAttribute('aria-pressed') === 'true') return // it is still held from the last jump
        const t = Math.min(1, b / 36), e = t * t * (3 - 2 * t)
        if (b === 0) my.from = my.at
        if (b <= 36) { my.at = my.from.map((v, k) => v + (to[k] - v) * e); hand.mouse('move', ...my.at) }
        if (b === 42) hand.mouse('down', ...to)
        if (b === 49) hand.mouse('up', ...to)
      },
      from: (s, n) => n === 12,
    },
  },
  // Three words stand there already. The fourth is typed, its flaps turn, and the train comes in.
  wordle: {
    store: { ...MODE('wordle', 'Medium'), 'arcade.wordle.streak': '3', 'arcade.wordle.best-streak': '12' },
    peek: /answer:\w+\(\w*\),history:/,
    play: (s, hand, n) => {
      if (n === 1) s.answer = 'train'
      s.plan ??= ['slate', 'irony', 'grain', 'train'].flatMap((word, k) => [...word, ''].map((ch, i) => [k * 130 + 10 + i * 8, ch ? `Key${ch.toUpperCase()}` : 'Enter']))
      while (s.plan[0]?.[0] <= n) hand.tap(s.plan.shift()[1])
    },
    ready: (s, n) => n === 396,
    still: 98,
    // Three words on the machine's own keys: a letter in place, one that has to move, the word.
    how: {
      seconds: 15,
      lines: [[0, 'Type a five-letter word, then press Enter.'], [3.4, 'Green with a tick: the right letter in the right place.'], [5.8, 'Yellow with arrows: in the word, but in another place.'], [9, 'Find the hidden word before the rows run out.']],
      touch: ['Tap a five-letter word, then Enter.', 'Green with a tick: the right letter in the right place.', 'Yellow with arrows: in the word, but in another place.', 'Find the hidden word before the rows run out.'],
      play: (s, hand, n) => {
        if (n === 1) s.answer = 'train'
        s.steps ??= ['slate', 'tramp', 'train'].flatMap((word, k) => [...word, 'enter'].map((key, i) => [24 + k * 262 + i * 20, key]))
        const [start, key] = s.steps.findLast(([at]) => at <= n) ?? [], t = n - start
        if (!key || t > 19) return
        const box = [...document.querySelectorAll('.wd-key')].find((x) => (key === 'enter' ? x.dataset.kind === key : x.getAttribute('aria-label').split(',')[0].toLowerCase() === key)).getBoundingClientRect()
        if (!t) s.from = s.at ?? [1290, 930]
        const way = Math.min(1, t / 14), k = way * way * (3 - 2 * way)
        s.at = [box.left + box.width / 2, box.top + box.height / 2].map((to, i) => s.from[i] + (to - s.from[i]) * k)
        if (t < 15) hand.mouse('move', ...s.at)
        if (t === 15) hand.mouse('down', ...s.at)
        if (t === 19) hand.mouse('up', ...s.at)
      },
    },
  },
  // The last four windows to press. Then everybody sleeps.
  'lights-out': {
    store: {
      ...MODE('lights-out', 'Medium'),
      'codex.lights-out.best.Medium': '7',
      'codex.lights-out.game': '{"mode":"Medium","puzzle":{"n":5,"lights":[1,1,1,0,0,1,1,0,1,1,0,1,0,1,1,0,0,1,0,1,1,1,1,1,0],"fewest":7},"past":[[1,1,1,0,0,1,1,0,1,1,0,1,0,1,1,0,0,1,0,1,1,1,1,1,0],[1,1,1,0,0,1,1,0,1,1,0,1,0,1,0,0,0,1,1,0,1,1,1,1,1],[1,1,1,0,0,1,1,0,1,1,1,1,0,1,0,1,1,1,1,0,0,1,1,1,1]],"marks":[1,0,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,1,1,0,0,1,1,1,1],"next":[],"seconds":41,"hints":0,"revealed":false}',
    },
    play: (s, hand, n) => {
      const press = [5, 8, 23, 16][(n - 50) / 32]
      if (press !== undefined) document.querySelectorAll('.lo-cell')[press].click()
    },
    ready: (s, n) => n === 12,
    still: 0,
    // A whole house of four presses; the second one also lights two dark windows.
    how: {
      seconds: 13,
      lines: [[0, 'A press flips a window and its neighbours.'], [4.1, 'It can light dark ones again, so think ahead.'], [9.6, 'All dark, and everybody sleeps.']],
      store: {
        ...MODE('lights-out', 'Easy'),
        'codex.lights-out.game': '{"mode":"Easy","puzzle":{"n":4,"lights":[0,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0],"fewest":4},"past":[],"marks":[0,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0],"next":[],"seconds":0,"hints":0,"revealed":false}',
      },
      play: (s, hand, n) => {
        const turn = Math.floor((n - 30) / 150), t = (n - 30) % 150, cell = document.querySelectorAll('.lo-cell')[[5, 6, 10, 9][turn]]
        if (!cell || t > 70) return
        if (!t) s.from = s.at ?? [1130, 800]
        const box = cell.getBoundingClientRect(), way = Math.min(1, t / 45), k = way * way * (3 - 2 * way)
        s.at = [box.left + box.width / 2, box.top + box.height / 2].map((to, i) => s.from[i] + (to - s.from[i]) * k)
        if (t < 46) hand.mouse('move', ...s.at)
        const on = document.elementFromPoint(...s.at)
        if (on !== s.on) (s.on = on)?.dispatchEvent(new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true }))
        if (t === 65) { hand.mouse('down', ...s.at); cell.click() }
        if (t === 70) hand.mouse('up', ...s.at)
      },
    },
  },
  // Three lorries roll out of the way, one after the other, and the red car leaves.
  'rush-hour': {
    store: {
      ...MODE('rush-hour', 'Medium'),
      'codex.rush-hour.game': JSON.stringify({ mode: 'Medium', puzzle: { cars: [[1, 2, 2, 0], [1, 2, 3, 1], [1, 2, 4, 2], [1, 3, 5, 3], [0, 2, 0, 4], [0, 2, 1, 4], [0, 3, 3, 1], [0, 3, 4, 2], [0, 3, 5, 2]], fewest: 19, shade: 4 }, past: [], marks: [0, 1, 1, 0, 3, 0, 0, 0, 0], next: [], seconds: 40, hints: 0, revealed: false }),
    },
    play: (s, hand, n) => {
      const [x, y, x2, y2] = [[620, 311, 620, 722], [757, 311, 757, 722], [894, 311, 894, 722], [278, 448, 826, 448]][Math.floor(n / 56) - 1] ?? [], t = n % 56, way = Math.min(1, t / 36), k = way * way * (3 - 2 * way)
      if (!x) return
      if (t < 37) hand.mouse(t ? 'move' : 'down', x + (x2 - x) * k, y + (y2 - y) * k)
      if (t === 38) hand.mouse('up', x2, y2)
    },
    ready: (s, n) => n === 44,
    still: 103,
    // Level 4 of Easy from its start, six pulls with the mouse.
    how: {
      seconds: 15,
      lines: [[0, 'Get the red car out through the barrier on the right.'], [2, 'Pull the others aside. They only roll forwards and back.'], [6, 'The headlights reach as far as the way is clear.'], [10, 'The way is free: the barrier opens and the red car leaves.']],
      store: {
        ...MODE('rush-hour', 'Easy'),
        'codex.rush-hour.game': JSON.stringify({ mode: 'Easy', puzzle: { cars: [[1, 2, 2, 0], [1, 2, 0, 2], [1, 2, 0, 4], [1, 2, 3, 4], [1, 3, 5, 2], [0, 2, 2, 2], [0, 2, 4, 1], [0, 2, 5, 1]], fewest: 6, shade: 4 }, past: [], marks: [0, 2, 4, 4, 2, 2, 1, 1], next: [], seconds: 0, hints: 0, revealed: false }),
      },
      play: (s, hand, n) => {
        const pulls = [[552, 174, 278, 174], [826, 174, 552, 174], [483, 516, 483, 653], [757, 379, 757, 242], [894, 379, 894, 242], [278, 448, 826, 448]]
        const i = Math.floor((n - 120) / 100), t = (n - 120) % 100, [x, y, x2, y2] = pulls[i] ?? []
        if (n < 120 || !x) return
        const [fromX, fromY] = i ? pulls[i - 1].slice(2) : [700, 860], ease = (k) => k * k * (3 - 2 * k), glide = ease(Math.min(1, t / 32)), pull = ease(Math.min(1, Math.max(0, (t - 38) / 46)))
        if (t <= 32) hand.mouse('move', fromX + (x - fromX) * glide, fromY + (y - fromY) * glide)
        if (t === 37) hand.mouse('down', x, y)
        if (t > 38 && t < 86) hand.mouse('move', x + (x2 - x) * pull, y + (y2 - y) * pull)
        if (t === 88) hand.mouse('up', x2, y2)
      },
    },
  },
  // Seven crates on the quay go to their places one by one; the last one waits.
  sokoban: {
    store: { ...MODE('sokoban', 'Medium'), 'sid-sokoban-stars': JSON.stringify(Object.fromEntries(Array.from({ length: 15 }, (_, i) => [i, 3]))) },
    play: (s, hand, n) => {
      s.steps ??= [...'uudrudrudrudlllludludl']
      if (n < (s.at ??= 20) || !s.steps.length) return
      const way = s.steps.shift()
      hand.tap({ u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' }[way])
      s.at = n + (way === 'u' ? 24 : 12)
    },
    ready: (s) => s.steps.length === 21,
    still: 76,
    // Level 2 from its start, thirteen steps with the arrow keys.
    how: {
      seconds: 13,
      lines: [[0, 'The arrow keys walk. Walk against a crate to push it.'], [4.8, 'A green tick: this crate stands on its place.'], [7.2, 'You can only push, never pull. Walk round to turn a crate.'], [10.2, 'Every crate stands on a place: the level is solved.']],
      touch: ['Swipe to walk. Walk against a crate to push it.', 'A green tick: this crate stands on its place.', 'You can only push, never pull. Walk round to turn a crate.', 'Every crate stands on a place: the level is solved.'],
      store: { ...MODE('sokoban', 'Easy'), 'sid-sokoban-stars': JSON.stringify({ 0: 3 }) },
      play: (s, hand, n) => {
        const way = 'urullrrdddldr'[Math.floor((n - 100) / 40)]
        if (n >= 100 && way) hand.key({ u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' }[way], (n - 100) % 40 < 9)
      },
    },
  },
  'space-invaders': {
    seed: 2,
    peek: /cfg:\w+,any:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const x = s.gun.x + 23, bomb = s.bombs.find((b) => b.y > 420 && Math.abs(b.x - x) < 34), aim = s.ufo ?? s.aliens.filter((a) => a.alive).sort((a, b) => b.y - a.y || Math.abs(a.x - x) - Math.abs(b.x - x))[0]
      const way = bomb ? x - bomb.x || 1 : (s.ufo ? s.ufo.x + s.ufo.vx * 55 : (aim?.x ?? 0) + 21) - x
      hand.key('ArrowLeft', way < -5)
      hand.key('ArrowRight', way > 5)
      hand.key('Space', true)
    },
    ready: (s) => {
      const left = s.aliens.filter((a) => a.alive), side = Math.min(...left.map((a) => a.x))
      return s.ufo && Math.abs(s.ufo.x - 400) < 330 && left.length < 44 && side > 90 && side < 200
    },
    still: 4,
    how: {
      seconds: 14,
      lines: [[0, 'Left and right move the cannon.'], [3, 'Hold Space to shoot.'], [8, 'The fewer are left, the faster they walk.']],
      touch: ['Drag to move the cannon.', 'It shoots while you touch.', 'The fewer are left, the faster they walk.'],
      store: MODE('space-invaders', 'Easy'),
      from: (s) => s.aliens.filter((a) => a.alive).length < 9 && !s.ufo && !s.gun.safe && s.bombs.every((b) => b.y < 300) && (s.f = 0, true),
      play: (s, hand, n) => {
        if (n === 5) hand.tap('Space')
        if (s.f >= 0) s.f++
        const x = s.gun.x + 23, there = s.aliens.filter((a) => a.alive)
        if (n % 6 === 0) {
          const aims = there.map((a) => ({ x: a.x + 21 + ((s.dir * 10) / s.every) * ((548 - a.y) / 8), y: a.y })), near = (a) => Math.abs(a.x - x) - a.y * 1.5, aim = aims.sort((a, b) => near(a) - near(b))[0]?.x ?? 400
          const risks = s.bombs.filter((b) => b.y > 250 && Math.abs(b.x - x) < 130).map((b) => ({ x: b.x, t: (560 - b.y) / 3.2 }))
          const cost = (to) => risks.reduce((sum, b) => sum + (Math.abs(to - b.x) < 38 ? 14 - Math.abs(to - b.x) / 6 : 0) + ((x - b.x) * (to - b.x) < 0 && b.t < 34 ? 8 : 0), Math.abs(to - aim) / 60)
          s.to = risks.length ? [0, -30, 30, -60, 60, -100, 100].map((d) => x + d).filter((v) => v > 42 && v < 758).sort((a, b) => cost(a) - cost(b))[0] : aim
        }
        const way = s.f < 40 || s.wave > 1 ? 0 : s.to - x
        hand.key('ArrowLeft', way < -7)
        hand.key('ArrowRight', way > 7)
        hand.key('Space', !(s.f < 185) && s.wave === 1)
      },
    },
  },
  // The mallet goes from octopus to octopus until a golden one sits there after a long row of hits.
  whack: {
    store: MODE('whack', 'Easy'),
    seed: 3,
    peek: /cfg:\w+,tell:\w+,any:\w+,t:0,/,
    play: (s, hand, n) => {
      const c = document.querySelector('.game-play canvas').getBoundingClientRect(), { width: w, height: h } = c
      const rail = Math.max(48, h * 0.185), side = Math.max(12, w * 0.045), px = (w - 2 * side) / 5, py = (h - rail - h * 0.03) / 5, k = Math.min(w / (px * 3.12), h / (py * 3.04 + rail * 0.9)), u = Math.min(px * 0.97, py * 1.08) / 120
      const at = (i) => {
        const j = s.wide ? i : Math.floor(i / 3) * 5 + (i % 3) + 1, x = side + px * (j % 5 + 0.5), y = rail + py * (Math.floor(j / 5) + 0.755) - 44 * u
        return s.wide ? [c.left + x, c.top + y] : [c.left + (x - (w - w / k) / 2) * k, c.top + (y - (rail + py * 3.03 - h / k)) * k]
      }
      const me = (window.__me ??= { x: c.left + w * 0.72, y: c.top + h * 0.5, free: 45 })
      if (!s.holes) { // before the first blow one octopus waits in the middle of the first row
        if (n === 1) document.querySelector('.start-hint').style.display = 'none'
        s.first ??= at(1)
        if (n > 20) { me.x += (s.first[0] - me.x) * 0.13; me.y += (s.first[1] - me.y) * 0.13; hand.mouse('move', me.x, me.y) }
        if (n === 70) { hand.mouse('down', ...s.first); hand.mouse('up', ...s.first); me.free = 90 }
        return
      }
      if (!me.goal || me.goal.one.hit || !s.holes.includes(me.goal.one)) {
        const i = s.holes.findIndex((o) => o && !o.hit && s.t - o.from > 190)
        me.goal = i < 0 ? null : { one: s.holes[i], i }
      }
      if (!me.goal) return
      const [x, y] = at(me.goal.i), far = Math.hypot(x - me.x, y - me.y)
      me.x += (x - me.x) * 0.2; me.y += (y - me.y) * 0.2
      hand.mouse('move', me.x, me.y)
      if (far < 26 && n > me.free) { hand.mouse('down', x, y); hand.mouse('up', x, y); me.free = n + 13 }
    },
    ready: (s) => s.combo > 14 && s.holes.some((o) => o?.golden && !o.hit && s.t - o.from < 120),
    still: 8,
    how: {
      seconds: 16,
      store: { ...MODE('whack', 'Custom'), 'codex.whack.custom': JSON.stringify({ popDuration: 1500, popFreq: 650, goldenRate: 0.2, gameLen: 20 }) },
      lines: [[0, 'Click an octopus before it ducks.'], [4, 'Every hit in a row pays more than the last.'], [8, 'Golden ones with a hat pay the most.'], [11, 'Enough hits, and the flags go up.']],
      touch: ['Tap an octopus before it ducks.', 'Every hit in a row pays more than the last.', 'Golden ones with a hat pay the most.', 'Enough hits, and the flags go up.'],
    },
  },
  // Six glasses, six notes: heard, then played again with the keys.
  simon: {
    store: MODE('simon', 'Hard'),
    seed: 5,
    peek: /count:\w+,mult:\w+\.\w+,any:/,
    play: (s, hand, n) => {
      const quick = localStorage['codex.simon.difficulty'].includes('Custom') // the film has four rounds in it
      if (n === (quick ? 25 : 40)) hand.tap('Enter')
      if (!s.notes) return
      if (/Your turn/.test(document.querySelector('.game-play [role=status]').textContent) && !s.turn) { s.turn = true; s.next = n + (quick ? 14 : 24) }
      if (s.at >= s.notes.length) s.turn = false
      if (!s.turn || n < s.next) return
      hand.tap(`Digit${s.notes[s.at] + 1}`)
      s.next = n + (quick ? 17 : 25)
    },
    ready: (s) => s.level === 4 && s.turn,
    still: 20,
    how: {
      seconds: 16,
      store: { ...MODE('simon', 'Custom'), 'codex.simon.custom': JSON.stringify({ startLen: 1, playbackMult: 0.6, padCount: 4, goal: 4, again: 1 }) },
      lines: [[0, 'A glass lights up and rings.'], [2, 'Press the same glass, or the number below it.'], [5, 'Every round adds one more note.'], [13, 'The melody is whole: the bar plays it for you.']],
      touch: ['A glass lights up and rings.', 'Tap the same glass.', 'Every round adds one more note.', 'The melody is whole: the bar plays it for you.'],
    },
  },
  // A needle bursts the balloon, and thirteen frames later the photo is taken.
  reaction: {
    store: { ...MODE('reaction', 'Hard') },
    seed: 2,
    rest: 18, // a press carries the real time, which must not be behind the page's clock
    play: (s, hand, n) => {
      if (n === 1) [...document.querySelectorAll('.rx-tests [role=tab]')].find((t) => t.textContent.trim() === 'Average').click()
      if (n === 40) hand.tap('Space')
      const says = document.querySelector('.game-play [role=status]').textContent
      if (s.said === 'Wait' && says === '') { s.burst = n; s.bursts = (s.bursts ?? 0) + 1 }
      s.said = says
      const late = localStorage['codex.reaction.difficulty'].includes('Custom') ? [13, 14, 21] : [17, 13, 14, 15]
      if (n === s.burst + late[(s.bursts - 1) % late.length]) hand.tap('Space')
    },
    ready: (s, n) => s.bursts === 3 && n > s.burst,
    still: 5,
    how: {
      seconds: 12,
      store: { ...MODE('reaction', 'Custom'), 'codex.reaction.custom': JSON.stringify({ minWait: 1100, maxWait: 1900, trialCount: 3, falseStartPenalty: 100, under: 290 }) },
      lines: [[0, 'Wait. A needle is about to burst the balloon.'], [2, 'Press the moment it bursts: that takes the photo.'], [5, 'The photo shows the water, and how long you took.'], [8, 'In time, a photo gets a golden edge.']],
      touch: ['Wait. A needle is about to burst the balloon.', 'Tap the moment it bursts: that takes the photo.', 'The photo shows the water, and how long you took.', 'In time, a photo gets a golden edge.'],
    },
  },
  // The first song on five drums, every note hit.
  'rhythm-tap': {
    store: MODE('rhythm-tap', 'Hard'),
    peek: /cfg:\w+,track:\w+,score:0,combo:0/,
    play: (s, hand, n) => {
      if (n === 40) {
        [...document.querySelectorAll('.game-overlay button')].find((b) => /^Play /.test(b.textContent)).click()
        window.__round.t0 = performance.now()
      }
      if (!s.notes) return
      const t = performance.now() - s.t0, keys = ['KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL']
      s.held ??= []
      for (const note of s.notes) if (!note.judge && !note.done && t >= note.t - 6) { note.done = true; hand.key(keys[note.lane], false); hand.key(keys[note.lane]); s.held[note.lane] = n + 6 }
      s.held.forEach((until, i) => { if (n === until) hand.key(keys[i], false) })
    },
    ready: (s) => s.combo > 10,
    still: 40,
    how: {
      seconds: 13,
      store: MODE('rhythm-tap', 'Medium'),
      from: (s, n) => n > 41,
      lines: [[0, 'Lights fall onto the drums.'], [2, 'Hit a drum the moment its light lands: D, F, J, K.'], [6, 'What you hit is the tune. Runs pay more points.'], [11, 'Enough notes, and the song is yours.']],
      touch: ['Lights fall onto the drums.', 'Tap a drum the moment its light lands.', 'What you hit is the tune. Runs pay more points.', 'Enough notes, and the song is yours.'],
    },
  },
  'game-of-life': {
    store: { ...MODE('game-of-life', 'Custom'), 'codex.game-of-life.custom': JSON.stringify({ initialDensity: 0.35, ruleVariant: 0, gridScale: 0.6, wrapToroidal: 1 }), 'codex.game-of-life.tasks': '["still","blink","grow"]' },
    seed: 4,
    peek: /cols:\w+,rows:\w+,gen:0/,
    play: (s, hand, n) => { if (n === 5) hand.tap('Space') },
    ready: (s) => s.gen > 14,
    still: 30,
    // Three cells that blink, then the acorn: seven cells that grow and grow.
    how: {
      seconds: 15,
      store: { ...MODE('game-of-life', 'Custom'), 'codex.game-of-life.custom': JSON.stringify({ initialDensity: 0.3, ruleVariant: 0, gridScale: 0.6, wrapToroidal: 1 }), 'codex.game-of-life.tasks': '["still","blink","grow"]' },
      lines: [[0, 'Clear the stone and paint a few cells.'], [3, 'Press Play. From now on they live by themselves.'], [6, 'Lay a pattern: the acorn has only seven cells.'], [10, 'Wait and see what grows out of them.']],
      touch: ['Clear the stone and paint a few cells.', 'Tap Play. From now on they live by themselves.', 'Lay a pattern: the acorn has only seven cells.', 'Wait and see what grows out of them.'],
      play: (s, hand, n) => {
        const canvas = document.querySelector('.stage-board canvas'), r = canvas.getBoundingClientRect(), edge = Math.max(6, Math.min(r.width, r.height) * 0.014), u = Math.min((r.width - edge * 2) / 48, (r.height - edge * 2) / 30)
        const at = (x, y) => [r.left + (r.width - u * 48) / 2 + (x + 0.5) * u, r.top + (r.height - u * 30) / 2 + (y + 0.5) * u]
        const press = (name) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().replace('\u00ad', '') === name).click()
        const me = (window.__me ??= { x: r.left + r.width * 0.8, y: r.top + r.height * 0.8 })
        const glide = (x, y) => { me.x += (x - me.x) * 0.12; me.y += (y - me.y) * 0.12; hand.mouse('move', me.x, me.y) }
        if (n === 30) press('Clear')
        if (n > 40 && n < 90) glide(...at(9, 8))
        if (n === 90) hand.mouse('down', ...at(9, 8))
        if (n > 90 && n < 130) hand.mouse('move', ...at(9 + Math.min(2, (n - 90) / 15), 8))
        if (n === 130) { hand.mouse('up', ...at(11, 8)); [me.x, me.y] = at(11, 8) }
        if (n === 175) hand.tap('Space')
        if (n === 330) press('Acorn')
        if (n > 330 && n < 420) glide(...at(26, 14))
        if (n === 420) { hand.mouse('down', ...at(26, 14)); hand.mouse('up', ...at(26, 14)) }
        if (n === 450) canvas.dispatchEvent(new PointerEvent('pointerleave'))
      },
    },
  },
  // Oil spreads on the pond, then a flame runs along it while the sand trickles.
  powder: {
    store: { ...MODE('powder', 'Medium'), 'codex.powder.tasks': '["douse","rain","slick"]' },
    seed: 2,
    peek: /cols:\w+,rows:\w+,grid:new Uint8Array/,
    play: (s, hand, n) => {
      const canvas = document.querySelector('.stage-board canvas'), r = canvas.getBoundingClientRect(), at = (x, y) => [r.left + r.width * x, r.top + r.height * y]
      const take = (name) => [...document.querySelectorAll('.tool')].find((b) => b.textContent.trim() === name).click()
      const pour = (from, to, a, b) => {
        const t = Math.max(0, Math.min(1, (n - from) / (to - from))), spot = at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        if (n === from) hand.mouse('down', ...spot)
        if (n > from && n < to) hand.mouse('move', ...spot)
        if (n === to) hand.mouse('up', ...spot)
      }
      if (n === 5) take('Oil')
      pour(10, 62, [0.16, 0.5], [0.3, 0.5])
      if (n === 130) take('Fire')
      pour(135, 153, [0.12, 0.64], [0.3, 0.64])
      if (n === 154) canvas.dispatchEvent(new PointerEvent('pointerleave'))
    },
    ready: (s, n) => n > 20,
    still: 89,
    how: {
      seconds: 15,
      lines: [[0, 'Choose a material, then hold to pour it.'], [3, 'Oil floats on water.'], [6, 'Fire lights it. Try what the others do.'], [10, 'Fire and water make steam, and later rain.']],
      play: (s, hand, n) => {
        const canvas = document.querySelector('.stage-board canvas'), r = canvas.getBoundingClientRect(), at = (x, y) => [r.left + r.width * x, r.top + r.height * y]
        const take = (name) => [...document.querySelectorAll('.tool')].find((b) => b.textContent.trim() === name).click()
        const me = (window.__me ??= { x: r.left + r.width * 0.6, y: r.top + r.height * 0.4 })
        const glide = (from, to, a) => { if (n <= from || n >= to) return; const [x, y] = at(...a); me.x += (x - me.x) * 0.12; me.y += (y - me.y) * 0.12; hand.mouse('move', me.x, me.y) }
        const pour = (from, to, a, b) => {
          if (n < from || n > to) return
          const t = (n - from) / (to - from); [me.x, me.y] = at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
          hand.mouse(n === from ? 'down' : n === to ? 'up' : 'move', me.x, me.y)
        }
        if (n === 20) take('Oil')
        glide(20, 80, [0.16, 0.48])
        pour(80, 160, [0.16, 0.48], [0.34, 0.48])
        if (n === 330) take('Fire')
        glide(330, 372, [0.12, 0.62])
        pour(372, 396, [0.12, 0.63], [0.32, 0.63])
        if (n === 540) take('Water')
        glide(540, 590, [0.2, 0.42])
        pour(590, 680, [0.2, 0.42], [0.34, 0.42])
        if (n === 720) canvas.dispatchEvent(new PointerEvent('pointerleave'))
      },
    },
  },
}

/** Opens a game, plays it to its good moment and stops the clock there. */
export async function openGame(browser, base, slug, how) {
  const { seed = 1, store = {}, peek, play, ready, after = 0, rest, first } = { ...GAME_SHOTS[slug], ...(how && { ready: how.from ?? (() => true), after: 0, ...how }) }
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'no-preference' })
  try {
    await ctx.addInitScript((kept) => { for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v) }, { 'sid-theme': 'dark', ...store })
    await ctx.addInitScript(clockwork, seed)
    if (first) await ctx.addInitScript(() => { let kept; Object.defineProperty(window, '__round', { get: () => kept, set: (s) => { kept ??= s } }) })
    await ctx.route((url) => url.hostname !== 'localhost' && !/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname), (r) => r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', (e) => console.warn(`  ! ${e.message}`))
    let found = !peek
    if (peek) await page.route(/\/assets\/.*\.js$/, async (r) => {
      const res = await r.fetch(), code = await res.text(), open = code.replace(new RegExp(`\\{(?=${peek.source})`), ' window.__round={')
      if (open !== code) found = true
      await r.fulfill({ response: res, body: open })
    })
    await page.goto(`${base}${GAME_SHOTS[slug].path ?? `/codex/${slug}`}`, { timeout: 30000 })
    await page.waitForSelector('.game-play > *', { state: 'attached' })
    await page.addStyleTag({ content: STAGE_ONLY })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1500)
    if (!found) throw new Error(`nothing like ${peek} in the code of the page`)
    await page.evaluate((shot) => window.camera.hold(shot), { play: `${play}`, ready: `${ready}`, rest })
    const frames = await page.evaluate(() => window.camera.wind(60 * 240))
    if (!frames) throw new Error(`the good moment never came: ${JSON.stringify(await page.evaluate(() => window.__round), (k, v) => (Array.isArray(v) ? v.length : v))}`)
    await page.evaluate((n) => window.camera.tick(n), after)
    return { page, second: ((frames + after) / 60).toFixed(1) }
  } catch (err) {
    await ctx.close()
    throw err
  }
}

/** Runs before the page's own code: the page's clock follows the real one until hold(), then only tick() moves it. */
export function clockwork(seed) {
  const paint = requestAnimationFrame.bind(window), real = performance.now.bind(performance), day = Date.now(), RealDate = Date
  const later = new Map(), frames = new Map(), known = new WeakSet()
  let now = 0, id = 0, live = true, a = seed
  Math.random = () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  performance.now = () => now
  window.Date = class extends RealDate { constructor(...when) { super(...(when.length ? when : [day + now])) } static now() { return day + now } }
  window.requestAnimationFrame = (f) => (frames.set(++id, f), id)
  window.cancelAnimationFrame = (n) => frames.delete(n)
  window.setTimeout = (f, ms = 0, ...more) => (later.set(++id, { at: now + Math.max(0, +ms || 0), f, more }), id)
  window.setInterval = (f, ms = 0, ...more) => (later.set(++id, { at: now + ms, every: Math.max(4, ms), f, more }), id)
  window.clearTimeout = window.clearInterval = (n) => later.delete(n)
  // Only a real pointer can be captured; the hands of a player are not.
  const capture = Element.prototype.setPointerCapture
  Element.prototype.setPointerCapture = function (n) { try { capture.call(this, n) } catch { /* a player's hand */ } }

  const run = (to) => {
    const gone = to - now
    now = to
    for (const [n, t] of [...later].sort((x, y) => x[1].at - y[1].at)) {
      if (t.at > now || !later.has(n)) continue
      if (t.every) t.at = now + t.every
      else later.delete(n)
      t.f(...t.more)
    }
    const due = [...frames.values()]
    frames.clear()
    for (const f of due) f(now)
    if (live) return
    for (const x of document.getAnimations()) {
      if (x.timeline !== document.timeline || x.playState === 'finished') continue
      if (!known.has(x)) { known.add(x); x.pause() }
      const end = x.effect.getComputedTiming().endTime, at = (x.currentTime ?? 0) + gone * x.playbackRate
      if (at >= end) x.finish()
      else x.currentTime = at
    }
  }
  const beat = () => { if (live) { run(real()); paint(beat) } }
  paint(beat)

  const held = {}, KEY = { Space: ' ', Equal: '=' }, log = [] // [milliseconds, key, down] and [milliseconds, 'mouse', what, x, y]
  const hand = {
    key(code, down = true) {
      if (Boolean(held[code]) === down) return
      held[code] = down
      log.push([now, code, down])
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: KEY[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^[A-Z]$/, (c) => c.toLowerCase()), bubbles: true, cancelable: true }))
    },
    tap(code) { hand.key(code, false); hand.key(code); hand.key(code, false) },
    mouse(what, x, y, button = 0) {
      if (x < innerWidth - 4) log.push([now, 'mouse', what, x / innerWidth, y / innerHeight])
      const type = `pointer${what}`, on = document.elementFromPoint(x, y) ?? document.body
      on.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: what === 'move' ? -1 : button, buttons: what === 'up' ? 0 : button || 1, bubbles: true, cancelable: true }))
    },
  }
  hand.spot = ([bx, by, bw, bh], x, y) => {
    const r = document.querySelector('.stage-board canvas').getBoundingClientRect(), k = Math.min(r.width / bw, r.height / bh)
    return [r.left + r.width / 2 + (x - bx - bw / 2) * k, r.top + r.height / 2 + (y - by - bh / 2) * k]
  }
  const door = new MessageChannel()
  const breathe = (ms) => new Promise((go) => { if (ms) { const end = real() + ms, wait = () => (real() < end ? paint(wait) : go()); wait() } else { door.port1.onmessage = go; door.port2.postMessage(0) } })
  let n = 0, play = null, ready = null, rest = 0
  const tick = async () => { play(window.__round ??= {}, hand, n++); run(now + 1000 / 60); await breathe(rest) }
  window.camera = {
    hold(shot) { live = false; play = new Function(`return ${shot.play}`)(); ready = new Function(`return ${shot.ready}`)(); rest = shot.rest ?? 0 },
    async wind(most) { while (n < most) { await tick(); if (ready(window.__round ??= {}, n)) return n } return 0 },
    async tick(frames) { for (let i = 0; i < frames; i++) await tick() },
    get now() { return now },
    log,
  }
}
