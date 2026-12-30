// Plays Sudoku (src/pages/arcade/sudoku/engine.js) without a browser: what has
// to hold, a line each.
//
//   node scripts/test-sudoku.mjs
import * as E from '../src/pages/arcade/sudoku/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/sudoku/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

// 500 walls of every difficulty; the time for a low number of clues is cut to
// the eight tries every device makes.
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const any = dice(7), deals = Array.from({ length: 500 }, () => E.generatePuzzle(cfg.clueCount, any, 0)), all = (what, of) => { const good = deals.filter(of).length; ok(`${mode}: ${what}`, good === deals.length, `${good} of ${deals.length}`) }
  all('every wall has one solution, and it is the one that is kept', (d) => E.countSolutions(d.puzzle) === 1 && d.puzzle.every((v, i) => !v || v === d.solution[i]))
  all('every row, column and box of it holds 1 to 9', (d) => E.finished(d.solution, d.solution).size === 27 && E.UNITS.every((u) => new Set(u.cells.map((i) => d.solution[i])).size === 9))
  const most = Math.max(...deals.map((d) => d.clues)), clues = deals.map((d) => d.puzzle.filter(Boolean).length)
  ok(`${mode}: ${cfg.clueCount} clues, or as few as were found in time`, most <= cfg.clueCount + (cfg.clueCount < 30 ? 3 : 1) && same(clues, deals.map((d) => d.clues)), `at most ${most}`)
  const plain = deals.filter((d) => E.plain(d.puzzle)).length
  if (mode === 'Easy') ok('Easy: looking is enough, nobody has to guess', plain === deals.length, `${plain} of ${deals.length}`)
  else console.log(`     ${mode}: looking alone is enough for ${plain} of ${deals.length}`)
  // Somebody writes up to 30 digits, a third of them wrong; from there on only the hint.
  all('hints alone finish it, whatever stands on the wall', (d) => {
    let g = E.newGame(d, { hintBudget: cfg.endless ? cfg.hintBudget : 200 })
    for (let n = Math.floor(any() * 30); n > 0; n--) { const i = Math.floor(any() * 81); g = E.put(g, i, any() < 0.67 ? d.solution[i] : 1 + Math.floor(any() * 9)) ?? g }
    for (let h; (h = E.hint(g, -1, cfg.endless));) g = h.game
    return E.solved(g)
  })
}

const deal = E.generatePuzzle(32, dice(3)), g = E.newGame(deal, DIFFICULTIES.Medium), first = g.board.findIndex((v) => !v), given = g.board.findIndex(Boolean)
ok('a clue cannot be changed', E.put(g, given, 1) === null && E.put(g, given, 0) === null && E.note(g, given, 1) === null)
{
  const noted = E.note(E.note(g, first, 3), first, 7), set = E.put(noted, first, 5), out = E.put(set, first, 0)
  ok('notes go in and out', noted.notes[first] === 0b1000100 && E.note(noted, first, 3).notes[first] === 0b1000000)
  ok('a digit wipes the notes of its cell, taking them back brings both', set.notes[first] === 0 && E.back(set).notes[first] === 0b1000100 && E.forth(E.back(set)).board[first] === 5)
  ok('Erase takes out a digit, and notes too', out.board[first] === 0 && E.put(noted, first, 0).notes[first] === 0)
  ok('the same digit again is no move', E.put(set, first, 5) === null && E.put(out, first, 0) === null)
  ok('nothing written on the way changes the game before it', g.board[first] === 0 && g.notes[first] === 0)
}
{
  const row = E.UNITS[0].cells, a = row.find((i) => !g.board[i]), held = row.find((i) => g.board[i]), twice = E.put(g, a, g.board[held])
  ok('a digit that stands in the row already is found', E.clashes(twice.board, a).includes(held))
  ok('candidates leave out what the row, column and box hold', E.candidates(g.board).every((m, i) => (g.board[i] ? m === 0 : E.PEERS[i].every((j) => !g.board[j] || !(m & (1 << (g.board[j] - 1)))) && m & (1 << (g.solution[i] - 1)))))
  const auto = E.newGame(deal, { hintBudget: 0, pencilAuto: 1 })
  ok('Custom can start with all notes written', same(auto.notes, E.candidates(deal.puzzle)))
}
{
  let h = E.newGame(deal, { hintBudget: 3 }), wrong = E.put(h, first, (h.solution[first] % 9) + 1)
  ok('a hint sets the chosen cell right, also a wrong one', E.hint(wrong, first).at === first && E.hint(wrong, first).game.board[first] === h.solution[first])
  ok('on a clue it takes the next empty cell', E.hint(h, given).at === first)
  for (let n = 0; n < 3; n++) h = E.hint(h, -1).game
  ok('and there are only as many as the difficulty gives', E.hint(h, -1) === null && h.hints === 0)
  const { hintBudget, endless } = DIFFICULTIES.Easy, way = [E.newGame(deal, { hintBudget })]
  for (let n; (n = E.hint(way.at(-1), -1, endless));) way.push(n.game)
  const end = way.at(-1)
  ok('Easy gives hints until the wall is done', E.solved(end) && way.length - 1 > hintBudget, `${way.length - 1} hints`)
  ok('a best time needs no more of them than before', way.every((g, n) => E.forBest(g) === n <= hintBudget))
  ok('and a game with more comes back too', E.unpack(JSON.parse(JSON.stringify(E.pack(way.at(-2))))).hints === end.hints + 1)
  ok('no other difficulty is without a limit', Object.entries(DIFFICULTIES).every(([name, d]) => Boolean(d.endless) === (name === 'Easy')))
  let full = E.newGame(deal, { hintBudget: 99 })
  for (let i = 0; i < E.CELLS; i++) if (!full.board[i] && i !== first) full = E.put(full, i, full.solution[i])
  full = E.put(full, first, (full.solution[first] % 9) + 1)
  ok('with all cells full and one wrong the game is not won, and the hint finds it', !E.solved(full) && E.hint(full, -1).at === first && E.solved(E.hint(full, -1).game))
}
{
  const any = dice(11)
  let p = E.newGame(deal, DIFFICULTIES.Medium)
  for (let n = 0; n < 140; n++) p = (any() < 0.3 ? E.note(p, Math.floor(any() * 81), 1 + Math.floor(any() * 9)) : any() < 0.15 ? E.back(p) : E.put(p, Math.floor(any() * 81), Math.floor(any() * 10))) ?? p
  p.seconds = 77
  const kept = JSON.stringify(E.pack(p)), again = E.unpack(JSON.parse(kept)), k = JSON.parse(kept)
  ok('a game that was put away comes back the same', JSON.stringify(E.pack(again)) === kept && again.seconds === 77, `${Math.round(kept.length / 1024)} kB`)
  const broken = [null, {}, { ...k, board: '12' }, { ...k, board: '0'.repeat(81) }, { ...k, solution: '1'.repeat(81) }, { ...k, notes: [1] }, { ...k, past: [['x', []]] }, { ...k, hints: 1.5 }, { ...k, hints: null }, { ...k, seconds: 'a' }]
  ok('what does not fit is not taken', broken.every((b) => E.unpack(b) === null))
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
