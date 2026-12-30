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
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
