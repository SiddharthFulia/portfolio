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
//   rest    real milliseconds a frame waits, for games that think in a worker
//   how     the film in "How to play" (components/arcade/how), with HOW=1:
//             seconds   how long it is
//             lines     [[second, 'What to do.'], …], two to four, true at that second
//             touch     the same lines for a phone, where the words differ
//             from(s, n)   true: it begins with this frame; else with the first
//             play, store, peek, seed, rest   where they differ from the card's
//           The keys and the hand are written down and drawn over it by the page.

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

export const GAME_SHOTS = {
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
      hand.key('Space', s.waiting && s.pull < 26)
      const near = (left) => s.balls.some((b) => b.vy > 0 && b.y > 578 && b.y < 640 && (left ? b.x > 135 && b.x < 212 : b.x > 208 && b.x < 285))
      hand.key('ArrowLeft', near(true))
      hand.key('ArrowRight', near(false))
    },
    ready: (s) => s.multi > 0 && s.balls.length > 1,
    still: 12,
    how: {
      seconds: 16,
      seed: 2,
      store: MODE('pinball', 'Easy'),
      lines: [[0, 'Hold Space, then let go: the ball is off.'], [4, 'The arrow keys move the flippers.'], [9, 'Bumpers and targets light the lamps. All of them lit is a win.']],
      touch: ['Hold a finger down, then let go: the ball is off.', 'Tap left or right for the flippers.', 'Bumpers and targets light the lamps. All of them lit is a win.'],
      from: (s) => s.waiting && !s.multi && s.next - s.score < 2600 && s.pull === 0 && !s.saved,
      play: (s, hand, n) => {
        if (s.waiting) { s.since ??= n; hand.key('Space', n > s.since + 45 && s.pull < 26) } else { s.since = null; hand.key('Space', false) }
        const near = (left) => s.balls.some((b) => b.vy > 0 && b.y + b.vy * 4 > 590 && b.y < 640 && (left ? b.x > 128 && b.x < 214 : b.x > 206 && b.x < 292))
        for (const [key, left] of [['ArrowLeft', true], ['ArrowRight', false]]) {
          s.till ??= {}
          if (!s.waiting && near(left) && !(s.till[key] > n - 14)) s.till[key] = n + 12
          hand.key(key, s.till[key] > n)
        }
      },
    },
  },
  // Fills nine columns and keeps the tenth free, until a long piece clears four rows.
  tetris: {
    store: MODE('tetris', 'Medium'),
    peek: /cfg:\w+,any:\w+,count:0,board:/,
    play: (s, hand, n) => {
      if (s.clearing || s.over || n % 4) return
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
  },
  twenty48: {
    store: MODE('twenty48', 'Medium'),
    peek: /cfg:\w+,any:\w+,size:/,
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
  },
  // Half a mountain, dug by hand on top of it.
  'idle-miner': {
    store: { 'sid-idle-miner-v1': JSON.stringify({ gold: 48210, totalEarned: 9.2e6, totalClicks: 640, totalBought: 96, owned: { wooden: 25, stone: 20, iron: 16, gold: 12, diamond: 8, 'shaft-1': 6, 'shaft-2': 4, 'shaft-3': 2, drill: 1 }, prestigeMult: 1, prestiges: 0, unlocked: Object.fromEntries(['first-swing', 'first-pickaxe', 'thousand', 'million', 'auto-100'].map((k) => [k, true])) }) },
    play: (s, hand, n) => hand.key('Space', n > 20),
    ready: (s, n) => n > 60 * 12,
    still: 70,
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
  },
  reversi: { store: MODE('reversi', 'Easy'), rest: 12, play: atTheTable, ready: (s) => s.done === 8, still: 60, how: { seconds: 14, lines: [[0, 'Put a stone where it traps stones of the other colour.'], [5, 'Everything between two of your stones turns over.'], [10, 'The corners can never be turned back.']] } },
  checkers: { store: MODE('checkers', 'Easy'), rest: 12, play: `(s, hand) => { s.takes = s.ahead = true; return (${atTheTable})(s, hand) }`, ready: (s) => s.done === 8, still: 60 },
  'chinese-checkers': { store: MODE('chinese-checkers', 'Easy'), rest: 12, play: `(s, hand) => { s.takes = s.ahead = true; s.patch = 0.03; return (${atTheTable})(s, hand) }`, ready: (s) => s.done === 9, still: 60 },
  'nine-mens-morris': { store: MODE('nine-mens-morris', 'Easy'), rest: 12, play: atTheTable, ready: (s) => s.done === 6, still: 60 },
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
  },
  'connect-four': {
    store: MODE('connect-four', 'Easy'),
    rest: 12,
    play: (s, hand) => {
      s.moves ??= [...'3313141453300022'].map(Number)
      const cols = document.querySelector('.cf-cols'), box = cols.getBoundingClientRect(), hole = box.width / 7.6
      if (cols.dataset.wait || !s.moves.length) { s.since = 0; return }
      s.x = (s.x ?? 3) + (s.moves[0] - (s.x ?? 3)) * 0.16
      const at = [box.left + hole * (0.8 + s.x), box.top + hole * 2]
      hand.mouse('move', ...at)
      s.since = (s.since ?? 0) + 1
      if (s.since > 38) { hand.mouse('down', ...at); hand.mouse('up', ...at); s.moves.shift(); s.since = 0 }
    },
    ready: (s) => s.moves.length === 4,
    after: 8,
    still: 113,
  },
  flappy: {
    peek: /cfg:\w+,rand:/,
    play: (s, hand) => {
      const gate = s.gates.find((g) => g.at - s.far + 68 > 112), low = gate ? gate.low - 18 - Math.min(26, (gate.low - gate.top) * 0.14) : 270
      if (!s.time || (s.y + s.vy * 0.016 > low && s.vy > -60)) hand.tap('Space')
    },
    ready: (s) => s.score >= 5,
    still: 92,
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
    await page.goto(`${base}/codex/${slug}`, { timeout: 30000 })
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
