// Plays 2048 (src/pages/arcade/twenty48/engine.js) without a browser: what has
// to hold, a line each.
//
//   node scripts/test-2048.mjs
import { DIRS, most, move, newGame, stuck, undo } from '../src/pages/arcade/twenty48/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/twenty48/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const { Medium } = DIFFICULTIES
const lay = (rows, cfg = Medium) => { const s = newGame(cfg, dice(5), rows.length); s.cells = rows.flat().map((value) => (value ? { id: ++s.count, value } : null)); return s }
const row = (s, y) => s.cells.slice(y * s.size, (y + 1) * s.size).map((t) => t?.value ?? 0)
// The first row after a move, without the tile that came new.
const after = (line, dir) => { const s = lay([line, ...Array(line.length - 1).fill(Array(line.length).fill(0))]), said = move(s, dir); if (said) s.cells[said.fresh.at] = null; return [said && row(s, 0).join(' '), said?.won] }

for (const [line, dir, want, won] of [
  [[2, 2, 2, 2], 'left', '4 4 0 0', 8], [[2, 2, 2, 0], 'left', '4 2 0 0', 4], [[2, 2, 2, 0], 'right', '0 0 2 4', 4],
  [[4, 2, 2, 0], 'left', '4 4 0 0', 4], [[2, 0, 0, 2], 'right', '0 0 0 4', 4], [[2, 4, 8, 16], 'left', null, undefined],
  [[0, 0, 2, 4], 'left', '2 4 0 0', 0], [[8, 8, 16, 0], 'left', '16 16 0 0', 16],
]) { const [got, paid] = after(line, dir); ok(`${line.join(' ')} to the ${dir}: ${want ?? 'nothing moves'}`, got === want && paid === won, `${got}, ${paid}`) }
{
  const s = lay([[2, 0, 0], [2, 0, 0], [4, 0, 0]]), said = move(s, 'up')
  ok('up: two that meet go to the same place, the third follows', said.slides.map((t) => `${t.from}>${t.to}`).join() === '0>0,3>0,6>3' && s.cells[0].value === 4 && s.cells[3].value === 4)
}
{
  const s = lay([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), first = move(s, 'left')
  s.cells[1] = { id: 99, value: 2048 }
  ok('the target is told once', first.reached && !move(s, 'left').reached)
}
ok('full with no equal neighbours is the end', stuck(lay([[2, 4, 2], [4, 2, 4], [2, 4, 2]])))
ok('equal at the edge of two rows are no neighbours', stuck(lay([[2, 4, 8], [8, 2, 4], [2, 4, 8]])))
ok('two equal, one over the other, are a move', !stuck(lay([[2, 4, 8], [2, 16, 4], [8, 4, 2]])))
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  let back = true, sum = true, ended = 0
  for (let g = 0; g < 60; g++) {
    const any = dice(300 + g * 7), s = newGame(cfg, dice(20 + g))
    while (!stuck(s) && s.moves < 20000) {
      const was = JSON.stringify([s.cells, s.score]), before = s.cells.reduce((n, t) => n + (t?.value ?? 0), 0), said = move(s, ['left', 'right', 'up', 'down'][Math.floor(any() * 4)])
      if (!said) continue
      if (s.cells.reduce((n, t) => n + (t?.value ?? 0), 0) !== before + said.fresh.value) sum = false
      if (any() < 0.05) { undo(s); if (JSON.stringify([s.cells, s.score]) !== was) back = false }
    }
    if (stuck(s)) ended++
    let steps = 0
    while (undo(s)) steps++
    if (steps > cfg.undoBudget) back = false
  }
  ok(`${mode}: nothing is lost in a move, going back is exact and ends after ${cfg.undoBudget}`, back && sum && ended === 60, `${ended} of 60 games ended`)
}

/* ── People ──────────────────────────────────────────
 * The beginner sees the next move only: what it joins, how much room it leaves and whether
 * the biggest tile lies in the corner. The practised one thinks of the new tile and the move
 * after it and keeps the big ones together. Both take the second best now and then. Without
 * a move left they go back as far as they may and try again, five times in a game.
 * `random` slides anywhere and never goes back.                                          */
const WAYS = Object.keys(DIRS), MISSES = { beginner: 0.1, practised: 0.05 }
function slid(v, n, dir) {
  const [dx, dy] = DIRS[dir], to = Array(n * n).fill(0)
  let won = 0
  for (let line = 0; line < n; line++) for (let i = 0, put = 0, wait = 0; i < n; i++) {
    const place = (k) => { const a = dx + dy > 0 ? n - 1 - k : k; return dx ? line * n + a : a * n + line }, x = v[place(i)]
    if (!x) continue
    if (wait === x) { to[place(put - 1)] = 2 * x; won += 2 * x; wait = 0 } else { to[place(put++)] = x; wait = x }
  }
  return to.some((x, i) => x !== v[i]) && { to, won }
}
const free = (v) => v.flatMap((x, i) => (x ? [] : [i]))
// Along the rows, there and back again, every place counts about half of the one before.
const order = (v, n) => v.reduce((sum, x, i) => { const y = Math.floor(i / n), k = i % n; return sum + x * 0.55 ** (y * n + (y % 2 ? n - 1 - k : k)) }, (free(v).length * Math.max(...v)) / 16)
const LIKES = {
  beginner: ({ to, won }, n, any) => won + 4 * free(to).length + (to[0] === Math.max(...to) ? 8 : 0) + any(),
  practised: ({ to }, n, any) => {
    const all = free(to), some = all.length > 4 ? [0, 1, 2, 3].map(() => all[Math.floor(any() * all.length)]) : all
    return some.reduce((sum, i) => {
      const next = WAYS.map((dir) => slid(to.with(i, 2), n, dir)).filter(Boolean)
      return sum + (next.length ? Math.max(...next.map((r) => order(r.to, n))) : -Math.max(...to))
    }, 0) / some.length
  },
}
function person(cfg, who, seed) {
  const any = dice(seed * 7919), s = newGame(cfg, dice(seed * 104729))
  for (let tries = who === 'random' ? 0 : 5; !s.reached;) {
    if (stuck(s)) { if (!tries-- || !s.past.length) break; while (undo(s)); continue }
    const v = s.cells.map((t) => t?.value ?? 0), ways = WAYS.map((dir) => [dir, slid(v, s.size, dir)]).filter(([, r]) => r)
    if (who === 'random') { move(s, ways[Math.floor(any() * ways.length)][0]); continue }
    const best = ways.map(([dir, r]) => [LIKES[who](r, s.size, any), dir]).sort((a, b) => b[0] - a[0])
    move(s, best[best.length > 1 && any() < MISSES[who] ? 1 : 0][1])
  }
  return { won: s.reached, most: most(s), moves: s.moves }
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], ROUNDS = 100
for (const [mode, who, least, up] of [['Easy', 'beginner', 80, 100], ['Medium', 'practised', 30, 70], ['Hard', 'practised', 1, 100]]) {
  const cfg = DIFFICULTIES[mode], won = {}
  for (const one of ['random', 'beginner', 'practised']) {
    const all = Array.from({ length: ROUNDS }, (_, i) => person(cfg, one, i + 1))
    won[one] = all.filter((r) => r.won).length
    console.log(`     ${mode}: ${one} makes ${cfg.target} in ${won[one]} of ${ROUNDS} games, ${middle(all.map((r) => r.most))} and ${middle(all.map((r) => r.moves))} moves in the middle`)
  }
  ok(`${mode}: the ${who} player wins ${least} to ${up} of 100, any move at all wins nothing`, won[who] >= least && won[who] <= up && !won.random)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
