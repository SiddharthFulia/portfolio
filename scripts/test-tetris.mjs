// Plays Tetris (src/pages/arcade/tetris/engine.js) without a browser: what has
// to hold, a line each.
//
//   node scripts/test-tetris.mjs
import { ALL, COLS, SHAPES, cellsOf, fallTime, hard, hits, hold, landsAt, newGame, shift, soft, step, turn } from '../src/pages/arcade/tetris/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/tetris/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const { Medium } = DIFFICULTIES, quiet = () => {}

// A game with a pile drawn from below: '#' taken, '.' free.
function pile(rows, type, cfg = Medium) {
  const s = newGame(cfg, dice(7))
  rows.forEach((row, i) => [...row].forEach((c, x) => { if (c === '#') s.board[ALL - rows.length + i][x] = { type: 'O', id: 900 + i, links: 0 } }))
  s.piece = { ...s.piece, type, rot: 0, x: 4, y: 3, kick: 0 }
  return s
}
const put = (s, x, rot, y) => Object.assign(s.piece, { x, rot, y })
const pay = (s) => { const was = s.score; let told = null; soft(s, (what, more) => { if (what === 'clear') told = more }); return [s.score - was, told] }
const melt = (s) => { while (s.clearing) step(s, 50, quiet) }

/* ── Pieces ──────────────────────────────────────── */
{
  const s = newGame(Medium, dice(3)), seen = []
  for (let i = 0; i < 70; i++) { seen.push(s.piece.type); s.board = s.board.map(() => Array(COLS).fill(null)); hard(s, quiet) }
  ok('every seven pieces are all seven', Array.from({ length: 10 }, (_, i) => new Set(seen.slice(i * 7, i * 7 + 7)).size).every((n) => n === 7))
  ok('four turns bring every piece back', Object.keys(SHAPES).every((type) => {
    const g = pile([], type)
    put(g, 4, 0, 8)
    const was = JSON.stringify(cellsOf(g.piece))
    for (let i = 0; i < 4; i++) turn(g, 1, quiet)
    return JSON.stringify(cellsOf(g.piece)) === was
  }))
  const g = pile([], 'I')
  put(g, -1, 1, 8)
  ok('at the wall a turn pushes the piece back in', turn(g, 1, quiet) && !hits(g.board, g.piece))
}

/* ── Scores ──────────────────────────────────────── */
const wide = '#########.'
for (const [n, paid] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  const s = pile(Array(n).fill(wide), 'I')
  put(s, 8, 1, ALL - 3)
  ok(`${n} at once pays ${paid}`, pay(s)[0] === paid)
}
{
  const s = pile([...Array(8).fill(wide)], 'I')
  put(s, 8, 1, ALL - 3); const first = pay(s)[0]; melt(s)
  Object.assign(s.piece, { type: 'I' }); put(s, 8, 1, ALL - 3); const second = pay(s)[0]
  ok('four and four again: half as much more, and 50 for two running', first === 800 && second === 1200 + 50, `${first}, ${second}`)
}
{
  // A T turned into a hole with an overhang: three corners taken, both at its nose.
  const hole = ['...#......', '###...####', '####.#####']
  const spun = pile(hole, 'T')
  put(spun, 4, 1, ALL - 2)
  ok('the T turns into the hole', turn(spun, 1, quiet) && spun.piece.rot === 2)
  const [paid, told] = pay(spun)
  ok('a T-spin with two rows pays 1,200', paid === 1200 && told.tSpin === 2 && told.rows.length === 2, String(paid))
  const slid = pile(hole, 'T')
  put(slid, 4, 2, ALL - 2)
  slid.last = 'move'
  ok('pushed in without a turn it is no T-spin', pay(slid)[0] === 300)
}
{
  const s = pile([], 'O'), was = s.score, d = landsAt(s) - s.piece.y
  hard(s, quiet)
  ok('a drop pays 2 for each row', s.score - was === d * 2)
}

/* ── Time ────────────────────────────────────────── */
const fallen = (dt) => { const s = pile([], 'O'); put(s, 4, 0, 2); for (let t = 0; t < 5000; t += dt) step(s, dt, quiet); return s.piece.y }
ok('a piece falls equally fast on every screen', fallen(1000 / 60) === fallen(1000 / 144) && fallen(1000 / 60) === 2 + Math.floor(5000 / fallTime(1)))
{
  const s = pile([], 'O')
  put(s, 4, 0, ALL - 2)
  const { id } = s.piece
  for (let t = 0; t < Medium.lockDelay - 20; t += 10) step(s, 10, quiet)
  const waits = s.piece.id === id
  for (let t = 0; t < 40; t += 10) step(s, 10, quiet)
  ok('on the ground it waits before it sets', waits && s.piece.id !== id)
}
{
  // The pile reaches so high that the next piece rests at once.
  const s = pile(Array(19).fill('...####...'), 'O')
  put(s, 0, 0, ALL - 2)
  s.queue[0] = 'O'
  step(s, 400, quiet)
  hard(s, quiet)
  const { id } = s.piece
  for (let t = 0; t < Medium.lockDelay - 20; t += 10) step(s, 10, quiet)
  ok('the time a piece has rested is not taken from the next one', s.piece.id === id)
}
{
  const s = pile(Array(21).fill('...#......'), 'O')
  put(s, 0, 0, 5)
  s.held = 'T'
  hold(s, quiet)
  ok('a piece from the Hold rack without room ends the game too', s.over)
}
{
  const s = pile(Array(9).fill(wide), 'I')
  s.lines = 6
  put(s, 8, 1, ALL - 3); soft(s, quiet); melt(s)
  ok('ten rows are a level', s.lines === 10 && s.level === 2)
}

/* ── Whole games ─────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  let sound = true, ended = 0
  for (let g = 0; g < 40; g++) {
    const any = dice(100 + g * 17), s = newGame(cfg, dice(40 + g))
    for (let i = 0; i < 40000 && !s.over; i++) {
      const a = any()
      if (a < 0.12) shift(s, a < 0.06 ? -1 : 1, quiet); else if (a < 0.18) turn(s, a < 0.15 ? 1 : -1, quiet); else if (a < 0.2) hard(s, quiet); else if (a < 0.21) hold(s, quiet)
      step(s, 16, quiet)
      if (!s.over && !s.clearing && hits(s.board, s.piece)) sound = false
    }
    if (s.over) ended++
  }
  ok(`${mode}: no piece ever stands in another, and every game ends`, sound && ended === 40, `${ended} of 40`)
}

/* ── The goal, and the help of the furnace ───────── */
{
  const s = pile(Array(9).fill(wide), 'I', { ...Medium, goal: 4 }), told = []
  put(s, 8, 1, ALL - 3); soft(s, quiet)
  while (s.clearing) step(s, 50, (what) => told.push(what))
  s.piece = { ...s.piece, type: 'I' }; put(s, 8, 1, ALL - 3); soft(s, quiet)
  while (s.clearing) step(s, 50, (what) => told.push(what))
  ok('the goal is told once, and the game goes on', told.filter((what) => what === 'goal').length === 1 && s.won && !s.over && s.lines === 8)
}
{
  const s = pile(Array(21).fill('...##.....'), 'O', { ...Medium, melts: 1 }), was = s.score
  put(s, 0, 0, 5); s.held = 'T'
  hold(s, quiet)
  const once = !s.over && s.melts === 0 && s.lines === 0 && s.score === was && s.board.slice(0, 11).every((r) => !r.some(Boolean)) && !hits(s.board, s.piece)
  for (let i = 0; i < 40 && !s.over; i++) hard(s, quiet)
  ok('the furnace helps once: ten rows less, no points, and the next time it is over', once && s.over)
}

/* ── People ──────────────────────────────────────────
 * Presses five keys a second at most, sees a piece late, now and then puts it one
 * column off. The beginner sees holes and how low a piece lies, not how rough the pile
 * gets; the practised one sees that too. Neither looks at the next piece.
 * `random` presses any key.                                                          */
const EYES = {
  beginner: { late: 400, holes: 1.5, rough: 0, haze: 3, misses: 0.1, off: 0.05 },
  practised: { late: 250, holes: 2.5, rough: 0.35, haze: 1, misses: 0.05, off: 0.05 },
}
function places(s, eye, any) {
  const p = s.piece, out = []
  for (let rot = 0; rot < (p.type === 'O' ? 1 : 4); rot++) for (let x = -1; x <= COLS; x++) {
    const at = { ...p, rot, x }
    if (hits(s.board, at)) continue
    let down = 0
    while (!hits(s.board, at, 0, down + 1)) down++
    const cells = cellsOf({ ...at, y: p.y + down }), taken = (c, r) => r >= ALL || (r >= 0 && !!s.board[r][c]) || cells.some(([a, b]) => a === c && b === r)
    const full = [...new Set(cells.map(([, r]) => r))].filter((r) => Array.from({ length: COLS }, (_, c) => taken(c, r)).every(Boolean)).length
    const holes = cells.reduce((n, [c, r]) => { while (!taken(c, ++r)) n++; return n }, 0)
    const tops = eye.rough ? Array.from({ length: COLS }, (_, c) => { let r = 0; while (!taken(c, r)) r++; return r }) : []
    const rough = tops.slice(1).reduce((n, top, c) => n + Math.abs(top - tops[c]), 0), low = cells.reduce((n, [, r]) => n + r, 0) / 4
    out.push({ rot, x, worth: full * 3 + low - eye.holes * holes - eye.rough * rough + (any() - 0.5) * eye.haze })
  }
  return out.sort((a, b) => b.worth - a.worth)
}
function person(cfg, who, seed) {
  const any = dice(seed * 7919), s = newGame(cfg, dice(seed * 104729)), eye = EYES[who]
  let time = 0, next = 0, id = 0, to = null, keys = 0
  while (!s.over && !s.won) {
    if (!s.clearing && !eye && time >= next) {
      next = time + 200
      const a = any()
      if (a < 0.25) turn(s, 1, quiet); else if (a < 0.75) shift(s, a < 0.5 ? -1 : 1, quiet); else hard(s, quiet)
    } else if (!s.clearing && eye) {
      if (s.piece.id !== id) { id = s.piece.id; to = null; next = time + eye.late }
      if (time >= next) {
        next = time + 200
        if (!to) {
          const all = places(s, eye, any), seen = any() < eye.misses ? all.filter(() => any() < 0.5) : all
          to = { ...(seen[0] ?? all[0]) }
          if (any() < eye.off) to.x += any() < 0.5 ? -1 : 1
          keys = 0
        }
        const p = s.piece, done = ++keys > 14 || (p.rot !== to.rot ? !turn(s, 1, quiet) : p.x === to.x || !shift(s, Math.sign(to.x - p.x), quiet))
        if (done) hard(s, quiet)
      }
    }
    step(s, 1000 / 60, quiet)
    time += 1000 / 60
  }
  return { won: s.won, rows: s.lines, time }
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], ROUNDS = 100
for (const [mode, who, least, most] of [['Easy', 'beginner', 80, 100], ['Medium', 'practised', 30, 70], ['Hard', 'practised', 1, 100]]) {
  const cfg = DIFFICULTIES[mode], won = {}
  for (const one of ['random', 'beginner', 'practised']) {
    const all = Array.from({ length: ROUNDS }, (_, i) => person(cfg, one, i + 1))
    won[one] = all.filter((r) => r.won).length
    console.log(`     ${mode}, ${cfg.goal} rows: ${one} wins ${won[one]} of ${ROUNDS}, ${middle(all.map((r) => r.rows))} rows and ${Math.round(middle(all.map((r) => r.time)) / 1000)} s in the middle`)
  }
  ok(`${mode}: the ${who} player wins ${least} to ${most} of 100, any key at all wins nothing`, won[who] >= least && won[who] <= most && !won.random)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
