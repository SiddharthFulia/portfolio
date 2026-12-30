// Plays 2048 (src/pages/arcade/twenty48/engine.js) without a browser: what has
// to hold, a line each.
//
//   node scripts/test-2048.mjs
import { move, newGame, pack, stuck, undo, unpack } from '../src/pages/arcade/twenty48/engine.js'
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
{
  const s = newGame(Medium, dice(9)), any = dice(4)
  while (s.moves < 60) move(s, ['left', 'right', 'up', 'down'][Math.floor(any() * 4)])
  const plain = (g) => JSON.stringify(pack(g)), kept = plain(s), again = unpack(JSON.parse(kept), Medium)
  ok('a game that was put away comes back the same, moves to take back included', plain(again) === kept && again.past.length === 5)
  let same = true
  while (undo(s)) if (!undo(again) || JSON.stringify(pack(s).cells) !== JSON.stringify(pack(again).cells) || s.score !== again.score) same = false
  ok('and goes back over the same moves', same && !undo(again))
  ok('with no more moves back than the difficulty allows', unpack(JSON.parse(kept), DIFFICULTIES.Hard).past.length === 1)
  const broken = [null, {}, { size: 4 }, { ...JSON.parse(kept), size: 5 }, { ...JSON.parse(kept), cells: Array(16).fill(3) }, { ...JSON.parse(kept), score: 'x' }, { ...JSON.parse(kept), past: [{ cells: [2] }] }, { ...JSON.parse(kept), cells: Array(16).fill(0) }]
  ok('what does not fit is not taken', broken.every((b) => unpack(b, Medium) === null))
}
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

// ── Can people reach the target? ──
// Three players, none of them perfect, and random presses as the floor under
// them. The beginner joins what can be joined, else keeps to down and left, and
// one move in ten is any key. The others take the first merge they see in one
// of twenty. When the board is full they go back, at most ten times in a game:
// as far as the end card offers it on Easy, else one to eight moves.
const SIDES = ['down', 'left', 'right', 'up'], high = (v) => (v ? Math.log2(v) : 0)
function slid(v, n, dir) {
  const to = Array(n * n).fill(0)
  let sum = 0
  for (let l = 0; l < n; l++) {
    const at = (i) => (dir === 'left' ? l * n + i : dir === 'right' ? l * n + n - 1 - i : dir === 'up' ? i * n + l : (n - 1 - i) * n + l)
    let put = 0, wait = 0
    for (let i = 0; i < n; i++) {
      const x = v[at(i)]
      if (!x) continue
      if (wait === x) { to[at(put - 1)] = x * 2; sum += x * 2; wait = 0 } else { to[at(put++)] = x; wait = x }
    }
  }
  return to.some((x, i) => x !== v[i]) ? { to, sum } : null
}
const bestOf = (v, n, worth) => SIDES.map((dir, i) => { const r = slid(v, n, dir); return r && [dir, worth(r) - i * 0.1] }).filter(Boolean).sort((a, b) => b[1] - a[1])[0][0]
// At a glance: free places, neighbours of a like size, the biggest in a corner.
function glance(v, n) {
  let worth = 0, top = 0
  v.forEach((x, i) => {
    if (!x) { worth += 2.7; return }
    if (x > v[top]) top = i
    if ((i + 1) % n && v[i + 1]) worth -= 0.6 * Math.abs(high(x) - high(v[i + 1]))
    if (v[i + n]) worth -= 0.6 * Math.abs(high(x) - high(v[i + n]))
  })
  return worth + (top === n * (n - 1) || top === n * n - 1 ? 4 : 0)
}
// What everybody learns in time: the lowest row full, in order, with the biggest in it.
function ordered(v, n) {
  const low = v.slice(n * (n - 1)).map(high), steps = low.slice(1).map((x, i) => x - low[i]), top = Math.max(...low)
  return Math.max(steps.filter((d) => d >= 0).length, steps.filter((d) => d <= 0).length) * 1.5 + (low.every(Boolean) ? 3 : 0) + (top === Math.max(...v.map(high)) ? top / 2 : 0)
}
const PLAYERS = {
  'has never played': (v, n) => bestOf(v, n, (r) => r.sum),
  'has played a few rounds': (v, n) => bestOf(v, n, (r) => glance(r.to, n)),
  'has practice': (v, n, any) => bestOf(v, n, ({ to }) => {
    const free = to.flatMap((x, i) => (x ? [] : [i])), looks = Math.min(4, free.length)
    let sum = 0
    for (let k = 0; k < looks; k++) {
      const next = [...to]
      next[free[Math.floor(any() * free.length)]] = 2
      sum += Math.max(-60, ...SIDES.map((d) => slid(next, n, d)).filter(Boolean).map((r) => glance(r.to, n) + ordered(r.to, n)))
    }
    return sum / looks
  }),
}
function reaches(cfg, who, seed, times = 10) {
  const any = dice(seed * 7919 + 1), s = newGame(cfg, dice(seed * 104729 + 3)), now = () => s.cells.map((t) => t?.value ?? 0)
  const anyWay = () => { const ways = SIDES.filter((d) => slid(now(), s.size, d)); return ways[Math.floor(any() * ways.length)] }
  for (let backs = 0; !s.reached;) {
    if (stuck(s)) {
      if (++backs > times || !s.past.length) return { won: false, moves: s.moves }
      for (let k = cfg.undoBudget >= 10 ? 5 : 1 + Math.floor(any() * 8); k && undo(s); k--);
      move(s, anyWay())
    } else if (who === 'presses at random') move(s, anyWay())
    else if (who === 'has never played') move(s, any() < 0.1 ? anyWay() : PLAYERS[who](now(), s.size))
    else move(s, PLAYERS[any() < 0.05 ? 'has never played' : who](now(), s.size, any))
  }
  return { won: true, moves: s.moves }
}
for (const [mode, who, least, most] of [['Easy', 'has never played', 80, 100], ['Medium', 'has practice', 30, 70], ['Hard', 'has played a few rounds', 1, 100]]) {
  const cfg = DIFFICULTIES[mode], play = (player, times) => Array.from({ length: 200 }, (_, k) => reaches(cfg, player, k + 1, times)).filter((g) => g.won), won = play(who), rate = won.length / 2
  const moves = won.map((g) => g.moves).sort((a, b) => a - b)[won.length >> 1], alone = play(who, 0).length / 2, [chance, back] = [0, 10].map((times) => play('presses at random', times).length / 2)
  ok(`${mode}: somebody who ${who} makes ${cfg.target}`, rate >= least && rate <= most, `${rate} % of 200 games, usually after ${moves} moves`)
  ok(`${mode}: without going back that is clearly more than chance`, alone >= chance * 2 && alone >= chance + 5, `${alone} % against ${chance} % for random presses`)
  console.log(`     ${mode}: random presses that go back as often as this player: ${back} %`)
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
