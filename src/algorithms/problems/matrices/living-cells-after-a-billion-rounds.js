const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const long = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ',')
const many = (v, thing) => `${long(v)} ${thing}${v === 1 ? '' : 's'}`
// One round on a land without edge. A cell is the text "row,column"
function play(alive) {
  const total = new Map()
  for (const cell of alive) { const [r, c] = cell.split(',').map(Number); for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) { const near = `${r + y},${c + x}`; total.set(near, (total.get(near) ?? 0) + 1) } }
  return new Set([...total].filter(([cell, n]) => n === 3 || (n === 4 && alive.has(cell))).map(([cell]) => cell))
}
const cellsOf = (start) => new Set(start.flatMap((row, r) => [...row].flatMap((v, c) => (v === '#' ? [`${r},${c}`] : []))))

// The box of blocks. Block 0 is a dead cell, block 1 a living one, every other block has four quarters
function box() {
  const parts = [null, null], level = [0, 0], count = [0, 1], number = new Map(), known = new Map(), ran = new Set()
  const join = (...four) => { const key = four.join(); if (!number.has(key)) { ran.add('join'); number.set(key, parts.length); parts.push(four); level.push(level[four[0]] + 1); count.push(four.reduce((sum, k) => sum + count[k], 0)) } return number.get(key) }
  const square = (g, r, c) => join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1])
  const build = (start, r, c, size) => { if (size === 1) return start[r]?.[c] === '#' ? 1 : 0; const h = size / 2; return join(build(start, r, c, h), build(start, r, c + h, h), build(start, r + h, c, h), build(start, r + h, c + h, h)) }
  const blank = (size) => { const e = size ? blank(size - 1) : 0; return size ? join(e, e, e, e) : 0 }
  const wrap = (k) => { const [a, b, c, d] = parts[k], e = blank(level[k] - 1); return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e)) }
  const middle = (k) => { const [a, b, c, d] = parts[k]; return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0]) }
  function later(k, jump) {
    if (!count[k]) return parts[k][0]
    const most = level[k] - 2, j = Math.min(jump, most), key = k * 64 + j
    if (known.has(key)) { ran.add('known'); return known.get(key) }
    const g = range(0, 4).map((r) => range(0, 4).map((c) => parts[parts[k][(r & 2) + (c >> 1)]][(r & 1) * 2 + (c & 1)]))
    let out = [[0, 0], [0, 1], [1, 0], [1, 1]]
    if (!most) { ran.add('play'); out = out.map(([r, c]) => { const near = range(r, r + 3).reduce((sum, y) => sum + g[y][c] + g[y][c + 1] + g[y][c + 2], 0); return near === 3 || (near === 4 && g[r + 1][c + 1]) ? 1 : 0 }) } else {
      const nine = range(0, 3).map((r) => range(0, 3).map((c) => later(square(g, r, c), j)))
      out = out.map(([r, c]) => square(nine, r, c)).map((x) => (j === most ? later(x, j) : middle(x)))
      ran.add('nine').add('four')
    }
    known.set(key, join(...out))
    return known.get(key)
  }
  const cell = (k, r, c) => { const size = 2 ** level[k]; if (r < 0 || c < 0 || r >= size || c >= size || !count[k]) return 0; if (size === 1) return k; const h = size / 2; return cell(parts[k][(r >= h ? 2 : 0) + (c >= h ? 1 : 0)], r % h, c % h) }
  return { parts, level, count, build, wrap, later, cell, ran }
}
const jumpsOf = (rounds) => range(0, 30).filter((j) => (rounds >> j) & 1)
function numberAfter(start, rounds) {
  const b = box()
  let size = 4
  while (size < Math.max(start.length, start[0].length)) size *= 2
  let land = b.build(start, 0, 0, size)
  for (const j of jumpsOf(rounds)) { while (b.level[land] < j + 1) land = b.wrap(land); land = b.later(b.wrap(b.wrap(land)), j) }
  return b.count[land]
}
// The part of the land that is drawn: the start and three cells around it
const LAND = { type: 'grid', label: 'the land around the start', look: 'board' }
const edge = 3
function drawn(start, isAlive, tone = {}) {
  const rows = range(-edge, start.length + edge), cols = range(-edge, start[0].length + edge), all = rows.flatMap((r, i) => cols.map((c, j) => [i, j, r, c]))
  return { rows: rows.map(() => cols.map(() => '')), tone: { good: all.filter(([, , r, c]) => isAlive(r, c)).map(([i, j]) => [i, j]), ...tone } }
}
// 8 by 8 cells with the start in the middle: one square of 4 by 4, and the middle that it knows
function closer(start, isAlive, square = [0, 0, 0], known = [0, 0, 0]) {
  const top = (start.length >> 1) - 4, left = (start[0].length >> 1) - 4, spots = ([r, c, size]) => range(r, r + size).flatMap((i) => range(c, c + size).map((j) => [i, j]))
  const inner = spots(known), rest = spots(square).filter(([i, j]) => !inner.some(([r, c]) => r === i && c === j))
  return { rows: range(0, 8).map((i) => range(0, 8).map((j) => (isAlive(top + i, left + j) ? '#' : ''))), tone: { pair: rest, now: inner } }
}
const soup = (r, high, wide, part = 0.4) => range(0, high).map(() => range(0, wide).map(() => (r.chance(part) ? '#' : '.')).join(''))

export default {
  rank: 24012,
  title: 'Living cells after a billion rounds',
  known: ['hashlife'],
  also: ['game of life', 'hash life', 'quadtree', 'quad tree', 'cellular automaton', 'infinite board'],
  level: 'very hard',
  sections: ['hashing', 'design'],
  parts: { matrices: 'tables-with-a-trick', hashing: 'inside-other-methods', design: 'apps-and-games' },
  tags: ['memoization', 'recursion', 'hash map', 'matrix'],
  topics: [],
  about: 'Cells live and die by a simple rule on a land without edge. Find out how many of them live after up to a billion rounds.',

  task: [
    'A land of square cells goes on for ever in all directions. `start` shows the only part of it where cells live at the beginning: `#` is a living cell, `.` a dead one.',
    'In each round all cells change at the same time. Each cell has eight neighbours. A living cell stays alive if two or three of them live, otherwise it dies. A dead cell comes to life if exactly three of them live.',
    'Return how many cells live after `rounds` rounds, wherever they are by then.',
  ],
  call: {
    name: 'livingCells',
    takes: {
      start: { type: 'string[]', label: 'The start', least: 1, upTo: 10, most: 5 },
      rounds: { type: 'int', label: 'Rounds', min: 0, max: 1000000000 },
    },
    gives: 'long',
    valid({ start }) {
      if (!start[0].length || start.some((row) => row.length !== start[0].length)) return 'Start: all rows need the same number of cells, at least one.'
      if (start[0].length > 10) return 'Start: at most 10 cells in a row.'
      if (start.some((row) => /[^#.]/.test(row))) return 'Start: use # for a living cell and . for a dead one.'
    },
  },
  examples: [
    { in: { start: ['##.', '#.#', '.##', '##.'], rounds: 5 }, out: 18, why: 'The numbers are 8 at the start and then 8, 10, 12, 14 and 18.' },
    { in: { start: ['###.', '#...', '#.##'], rounds: 9999 }, out: 28, why: 'After some hundred rounds 18 cells stay near the start for good. Two flyers of 5 cells each have left, and they never stop.' },
    { in: { start: ['#..#', '..##', '.##.', '##.#'], rounds: 9999 }, out: 6, why: 'The cells never come to rest. From the first round on the number changes between 6 and 8 for ever, and after an odd number of rounds it is 6.' },
    { in: { start: ['###', '##.', '..#', '###'], rounds: 9999 }, out: 0, why: 'After 6 rounds no cell is left, and nothing can come to life again.' },
  ],
  limits: [
    { is: 'Up to 1,000,000,000 rounds', so: 'Even with only ten living cells, this takes many minutes if you play each round. So many rounds have to be done in one step.' },
    { is: 'The land has no edge', so: 'A flyer moves by one cell in four rounds, so it ends 250 million cells away. No table is that large.' },
    { is: 'A start of up to 10 by 10 cells', so: 'It is small, but some starts stir for thousands of rounds, and a few grow for ever. Then over a hundred million cells can live in the end.' },
  ],
  hints: [
    'Look at a square of 4 by 4 cells. Without anything around it you know what its middle, 2 by 2 cells, looks like one round later. What do you know of a square of 8 by 8 cells?',
    'Its middle, 4 by 4 cells, two rounds later. A square twice as wide can look twice as far ahead. So how many steps does a billion rounds take?',
    'Cut the land into quarters, these into quarters again, and so on. Most of the squares look alike. Give equal squares the same number, and work out each of them only once.',
  ],
  asks: {
    views: { land: LAND },
    *steps({ start, rounds }) {
      let alive = cellsOf(start)
      const show = () => drawn(start, (r, c) => alive.has(`${r},${c}`))
      yield { say: `This is the start: ${many(alive.size, 'living cell')}. The land goes on for ever on all sides.`, land: show() }
      alive = play(alive)
      yield { say: `One round later. Cells with two or three living neighbours have stayed, and dead cells with exactly three have come to life. Now it is ${many(alive.size, 'living cell')}.`, land: show() }
      for (const k of range(1, Math.min(rounds, 6))) alive = play(alive)
      yield { say: `After ${many(Math.min(rounds, 6), 'round')} it is ${many(alive.size, 'living cell')}.${rounds > 6 ? '' : ' That is the answer.'}`, land: show() }
    },
  },
  hidden: [
    { name: 'No round at all', in: { start: ['#.#', '.#.', '##.'], rounds: 0 }, breaks: 'Playing at least one round. Here the start itself is counted.' },
    { name: 'One cell alone', in: { start: ['#'], rounds: 1000000000 }, breaks: 'A start of one cell. It dies in the first round, and a land of one cell has no quarters.' },
    { name: 'Nobody lives', in: { start: ['....', '....'], rounds: 1000000000 }, breaks: 'An empty land. All its blocks look alike.' },
    { name: 'Seven rounds', in: { start: ['##.', '.##', '.##', '..#'], rounds: 7 }, breaks: 'A number of rounds that is not a power of two. It takes jumps of 1, 2 and 4 rounds.', catches: ['Jumps only once, by the largest power of two'] },
    { name: 'The same block, another jump', in: { start: ['.##.', '##.#', '.##.'], rounds: 21 }, breaks: 'Remembering a block without the length of the jump. Here the same block comes up with jumps of 1, 4 and 16 rounds.', catches: ['Remembers a block without the length of the jump'] },
    { name: 'Some hundred rounds', size: 10, make: () => ({ start: ['.#...#', '.##.#.', '.###..', '....##'], rounds: 447 }), breaks: 'Eight jumps one after the other, while the cells are still in full motion. An error in any of them changes the number.', catches: ['Keeps the land as large as it is', 'Lets a cell count itself'] },
    { name: 'Nothing but a flyer', size: 10, make: () => ({ start: ['#.#', '.##', '.#.'], rounds: 1000000000 }), want: () => 5, breaks: 'A land that ends somewhere. The flyer leaves every table, and its 5 cells still count.', catches: ['round-by-round', 'Keeps the land as large as it is', 'Lets a cell count itself'] },
    { name: 'All bits are set', size: 10, make: () => ({ start: ['#.####', '.##.#.', '#.##.#', '....#.', '######'], rounds: 536870911 }), want: () => 113, breaks: 'Stopping after one jump. This number of rounds needs 29 jumps, each of another length.', catches: ['round-by-round', 'Remembers a block without the length of the jump'] },
    { name: 'It beats for ever', size: 10, make: () => ({ start: ['##.##', '##.#.', '.#.#.', '###..'], rounds: 999999999 }), want: () => 193, breaks: 'Waiting until the number stands still. In the end it goes up and down between 191 and 193 without end.', catches: ['round-by-round', 'Plays 500 rounds and takes that number'] },
    { name: 'It grows for ever', size: 10, make: () => ({ start: ['#.###', '....#', '##...', '#.##.', '#.#.#'], rounds: 1000000000 }), want: () => 111111225, breaks: 'Expecting that the cells come to rest. This start leaves squares behind it all the time, and in the end over a hundred million cells live.', catches: ['round-by-round', 'Plays 500 rounds and takes that number', 'Keeps the land as large as it is'] },
    { name: 'It stirs for a long time', size: 10, make: () => ({ start: ['..#..#', '#..#..', '#.##.#', '#..#..', '.##.#.', '#..#.#', '###.#.'], rounds: 1000000000 }), want: () => 205, breaks: 'Working out equal squares again. This start needs over 1,500 rounds to come to rest, and 205 cells live by then.', catches: ['round-by-round', 'Plays 500 rounds and takes that number'] },
    { name: 'By chance, ten by ten', size: 10, make: (r, n) => ({ start: soup(r, Math.min(n, 10), Math.min(n, 10), 0.35), rounds: r.int(500000000, 1000000000) }), breaks: 'A larger start with any number of rounds.', catches: ['round-by-round'] },
  ],
  random(r, n) {
    if (n) return { start: soup(r, Math.min(n, 10), Math.min(n, 10), 0.35), rounds: 1000000000 }
    return { start: soup(r, r.int(1, 5), r.int(1, 5), r.pick([0.4, 0.6])), rounds: r.pick([r.int(0, 8), r.int(0, 50)]) }
  },
  worst(n) {
    return { start: range(0, Math.min(n, 10)).map((i) => range(0, Math.min(n, 10)).map((j) => ((i * i + 3 * j * j + i * j) % 7 < 3 ? '#' : '.')).join('')), rounds: 1000000000 }
  },

  approaches: [
    {
      id: 'round-by-round',
      name: 'Play every round',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'Let r be the number of rounds and c the number of living cells. In each round every living cell counts for nine cells. With 28 living cells and a billion rounds these are 252 billion additions.',
      idea: [
        'The land has no edge, so a table does not fit. Keep only the living cells, in a set.',
        'In each round, every living cell adds 1 to itself and to its eight neighbours. Then look at the sums. With 3 a cell lives in the next round, because it was dead with three neighbours or alive with two. With 4 it stays as it is. All others are dead.',
      ],
      right: 'A cell without living neighbours cannot come to life. So it is enough to look at the living cells and at those beside them, and these are the cells that get a sum. Each round follows the rule directly.',
      use: 'For a few thousand rounds, or if you want to see each round on the screen.',
      views: { land: LAND },
      *steps({ start, rounds }) {
        let alive = cellsOf(start)
        const show = () => drawn(start, (r, c) => alive.has(`${r},${c}`))
        for (const k of range(0, Math.min(rounds, 7))) {
          if (!alive.size) { yield { at: ['empty'], say: 'No cell lives any more, and nothing comes from nothing. The answer is 0.', vars: { k }, land: show() }; return 0 }
          const before = alive
          alive = play(alive)
          const born = [...alive].filter((cell) => !before.has(cell)).length
          yield { at: ['round'], say: `Round ${k + 1}: ${many(born, 'cell')} came to life, ${long(before.size + born - alive.size)} died. Now ${long(alive.size)} live.`, vars: { k }, land: show() }
        }
        if (rounds <= 7) { yield { at: ['done'], say: `All rounds are played. ${many(alive.size, 'cell')} live.`, vars: {}, land: show() }; return alive.size }
        const last = numberAfter(start, rounds)
        yield { at: last ? ['round', 'done'] : ['round', 'empty'], say: `And so on, one round after the other. ${last ? `After ${long(rounds)} rounds ${many(last, 'cell')} live.` : 'At some time no cell is left.'}`, vars: {}, land: show() }
        return last
      },
      code: {
        python: `
from collections import Counter

def living_cells(start, rounds):
    alive = {(r, c) for r, row in enumerate(start) for c, v in enumerate(row) if v == '#'}
    for _ in range(rounds):
        if not alive:
            return 0                     #@ empty
        # Each living cell counts for the nine cells around it, for itself as well.
        total = Counter((y, x) for r, c in alive
                        for y in range(r - 1, r + 2) for x in range(c - 1, c + 2))
        alive = {cell for cell, n in total.items() if n == 3 or n == 4 and cell in alive}        #@ round
    return len(alive)                    #@ done
`,
        js: `
function livingCells(start, rounds) {
  const HALF = 2 ** 25, WIDE = 2 ** 26;  // a cell is one number: row * WIDE + column
  let alive = new Set();
  start.forEach((row, r) => [...row].forEach((v, c) => {
    if (v === '#') alive.add((r + HALF) * WIDE + c + HALF);
  }));
  for (let k = 0; k < rounds; k++) {
    if (!alive.size) return 0;           //@ empty
    // Each living cell counts for the nine cells around it, for itself as well.
    const total = new Map();
    for (const cell of alive) {
      for (let y = -1; y <= 1; y++) {
        for (let x = -1; x <= 1; x++) {
          const near = cell + y * WIDE + x;
          total.set(near, (total.get(near) ?? 0) + 1);
        }
      }
    }
    const after = new Set();
    for (const [cell, n] of total) {
      if (n === 3 || (n === 4 && alive.has(cell))) after.add(cell);                  //@ round
    }
    alive = after;                       //@ round
  }
  return alive.size;                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final long HALF = 1L << 30, WIDE = 1L << 31;        // a cell: row * WIDE + column

  static long livingCells(String[] start, int rounds) {
    Set<Long> alive = new HashSet<>();
    for (int r = 0; r < start.length; r++) {
      for (int c = 0; c < start[r].length(); c++) {
        if (start[r].charAt(c) == '#') alive.add((r + HALF) * WIDE + c + HALF);
      }
    }
    for (int k = 0; k < rounds; k++) {
      if (alive.isEmpty()) return 0;     //@ empty
      // Each living cell counts for the nine cells around it, for itself as well.
      Map<Long, Integer> total = new HashMap<>();
      for (long cell : alive) {
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) total.merge(cell + y * WIDE + x, 1, Integer::sum);
        }
      }
      Set<Long> after = new HashSet<>();
      for (Map.Entry<Long, Integer> e : total.entrySet()) {
        int n = e.getValue();
        if (n == 3 || n == 4 && alive.contains(e.getKey())) after.add(e.getKey());   //@ round
      }
      alive = after;                     //@ round
    }
    return alive.size();                 //@ done
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

long long livingCells(const vector<string>& start, int rounds) {
  set<pair<int, int>> alive;
  for (int r = 0; r < (int)start.size(); r++) {
    for (int c = 0; c < (int)start[r].size(); c++) {
      if (start[r][c] == '#') alive.insert({r, c});
    }
  }
  for (int k = 0; k < rounds; k++) {
    if (alive.empty()) return 0;         //@ empty
    // Each living cell counts for the nine cells around it, for itself as well.
    map<pair<int, int>, int> total;
    for (auto [r, c] : alive) {
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) total[{r + y, c + x}]++;
    }
    set<pair<int, int>> after;
    for (auto& [cell, n] : total) {
      if (n == 3 || (n == 4 && alive.count(cell))) after.insert(cell);               //@ round
    }
    alive = after;                       //@ round
  }
  return alive.size();                   //@ done
}
`,
      },
    },
    {
      id: 'jump-with-remembered-blocks',
      name: 'Jump, and remember each block',
      time: 'O(b)', space: 'O(b)', growth: false,
      cost: 'Let b be the number of different blocks that come up. Each one is worked out once for each jump, from 13 smaller ones. For a start that stirs for over 1,500 rounds, b is about 76,000 after 2,000 rounds and only 80,000 after a billion.',
      idea: [
        'Cut the land into quarters, each quarter into quarters, down to single cells. Every block gets a number, and equal blocks get the same one. So a huge empty land is only a few blocks.',
        'From 4 by 4 cells you know the middle one round later. From a block twice as wide you take nine overlapping squares, half as wide, and look at their middles some rounds later. They make four new squares, and the middles of these are the answer after twice as many rounds. So a block 2ʲ⁺² wide can jump 2ʲ rounds.',
        'Write the number of rounds as a sum of powers of two. For each of them put empty land around the block and jump once. What a block becomes after a jump is remembered, so it is worked out only once.',
      ],
      right: 'In one round news travels one cell. So the middle of a block depends on nothing outside it for a quarter of its width in rounds, and that is the jump. Equal blocks have the same future, so one result counts for all. And the empty land put around is wide enough that no cell leaves the middle during the jump.',
      use: 'For patterns with much repetition in space and time. If everything is in disorder, hardly any block comes up twice, and then this way is slower than the plain one.',
      views: { land: LAND, block: { type: 'grid', label: 'inside: 8 by 8 cells', look: 'table' } },
      *steps({ start, rounds }) {
        const b = box()
        let size = 4, at = 0, done = 0
        while (size < Math.max(start.length, start[0].length)) size *= 2
        let land = b.build(start, 0, 0, size)
        const grow = () => { at += 2 ** b.level[land] / 2; land = b.wrap(land) }
        const show = (tone) => drawn(start, (r, c) => b.cell(land, r + at, c + at), tone)
        const blocks = () => b.parts.length, near = () => closer(start, (r, c) => b.cell(land, r + at, c + at))
        yield { at: ['join', 'build'], say: `Cut ${size} by ${size} cells into quarters, and these again, down to single cells. Equal blocks get the same number: there are ${long(blocks())} different ones.`, vars: { blocks: blocks() }, land: show(), block: near() }
        for (const j of jumpsOf(rounds)) {
          while (b.level[land] < j + 1) grow()
          grow()
          grow()
          const width = 2 ** b.level[land], old = blocks()
          const was = show()
          b.ran.clear()
          at -= width / 4
          land = b.later(land, j)
          done += 2 ** j
          if (done === 2 ** j && b.ran.has('nine')) {
            const alive = cellsOf(start), later = play(alive), before = (r, c) => alive.has(`${r},${c}`), after = (r, c) => later.has(`${r},${c}`)
            yield { at: ['nine', ...(b.ran.has('play') ? ['play'] : [])], say: 'Inside, nine squares of 4 by 4 overlap in each block of 8 by 8. Here is one of them. Its 4 by 4 cells decide what its middle looks like one round later.', vars: {}, land: was, block: closer(start, before, [2, 2, 4], [3, 3, 2]) }
            yield { at: ['four'], say: 'One round later the nine middles cover 6 by 6 cells without a gap. Four squares of 4 by 4 fit in there, and so the middle 4 by 4 is known after two rounds.', vars: {}, land: was, block: closer(start, after, [1, 1, 6], [2, 2, 4]) }
            b.ran.delete('nine')
            b.ran.delete('four')
            b.ran.delete('play')
          }
          yield { at: [...b.ran, 'jump'], say: `With empty land around it, the block is ${long(width)} cells wide. Jump ${many(2 ** j, 'round')}: after ${many(done, 'round')} ${long(b.count[land])} live. ${blocks() > old ? `${many(blocks() - old, 'new block')}.` : 'No new block.'}`, vars: { j, blocks: blocks() }, land: show(), block: near() }
        }
        yield { at: ['done'], say: `All jumps are done. ${many(b.count[land], 'cell')} live, and ${long(blocks())} blocks were enough.`, vars: { blocks: blocks() }, land: show(), block: near() }
        return b.count[land]
      },
      code: {
        python: `
def living_cells(start, rounds):
    parts, level, count = [None, None], [0, 0], [0, 1]       # blocks 0 and 1 are single cells
    number, known = {}, {}

    def join(*four):                     # the number of the block with these four quarters
        if four not in number:
            number[four] = len(parts)    #@ join
            parts.append(four)           #@ join
            level.append(level[four[0]] + 1)                 #@ join
            count.append(sum(count[k] for k in four))        #@ join
        return number[four]

    def square(g, r, c):                 # four neighbours of a grid as one block
        return join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1])

    def build(r, c, size):
        if size == 1:
            return int(r < len(start) and c < len(start[0]) and start[r][c] == '#')
        h = size // 2
        return join(*[build(y, x, h) for y in (r, r + h) for x in (c, c + h)])

    def blank(size):
        return join(*[blank(size - 1)] * 4) if size else 0

    def wrap(k):                         # the same cells with empty land around them
        (a, b, c, d), e = parts[k], blank(level[k] - 1)
        return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e))

    def middle(k):
        a, b, c, d = parts[k]
        return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0])

    def later(k, j):                     # the middle of block k, 2 ** j rounds later
        if count[k] == 0:
            return parts[k][0]
        most = level[k] - 2
        j = min(j, most)
        if (k, j) in known:
            return known[k, j]           #@ known
        g = [[parts[parts[k][r // 2 * 2 + c // 2]][r % 2 * 2 + c % 2] for c in range(4)]
             for r in range(4)]
        if most == 0:                    # 4 by 4 cells: play one round
            def after(r, c):
                near = sum(sum(row[c - 1:c + 2]) for row in g[r - 1:r + 2])            #@ play
                return int(near == 3 or near == 4 and g[r][c])                       #@ play
            out = [after(1, 1), after(1, 2), after(2, 1), after(2, 2)]
        else:
            nine = [[later(square(g, r, c), j) for c in range(3)] for r in range(3)]   #@ nine
            out = [square(nine, r, c) for r in range(2) for c in range(2)]             #@ nine
            out = [later(x, j) if j == most else middle(x) for x in out]             #@ four
        known[k, j] = join(*out)
        return known[k, j]

    size = 4
    while size < max(len(start), len(start[0])):
        size *= 2
    land = build(0, 0, size)             #@ build
    for j in range(rounds.bit_length()):
        if rounds >> j & 1:
            while level[land] < j + 1:
                land = wrap(land)
            land = later(wrap(wrap(land)), j)                #@ jump
    return count[land]                   #@ done
`,
        js: `
function livingCells(start, rounds) {
  const parts = [null, null], level = [0, 0], count = [0, 1];                        // 0 and 1 are single cells
  const number = new Map(), known = new Map();

  function join(a, b, c, d) {            // the number of the block with these four quarters
    const key = a + ',' + b + ',' + c + ',' + d;
    if (!number.has(key)) {
      number.set(key, parts.length);     //@ join
      parts.push([a, b, c, d]);          //@ join
      level.push(level[a] + 1);          //@ join
      count.push(count[a] + count[b] + count[c] + count[d]);                         //@ join
    }
    return number.get(key);
  }
  // four neighbours of a grid as one block
  const square = (g, r, c) => join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]);

  function build(r, c, size) {
    if (size === 1) return start[r]?.[c] === '#' ? 1 : 0;
    const h = size / 2, corners = [[r, c], [r, c + h], [r + h, c], [r + h, c + h]];
    return join(...corners.map(([y, x]) => build(y, x, h)));
  }
  function blank(size) {
    const e = size ? blank(size - 1) : 0;
    return size ? join(e, e, e, e) : 0;
  }
  function wrap(k) {                     // the same cells with empty land around them
    const [a, b, c, d] = parts[k], e = blank(level[k] - 1);
    return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e));
  }
  function middle(k) {
    const [a, b, c, d] = parts[k];
    return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0]);
  }

  function later(k, jump) {              // the middle of block k, 2 ** jump rounds later
    if (!count[k]) return parts[k][0];
    const most = level[k] - 2, j = Math.min(jump, most), key = k * 64 + j;
    if (known.has(key)) return known.get(key);               //@ known
    const g = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
      parts[parts[k][(r & 2) + (c >> 1)]][(r & 1) * 2 + (c & 1)])));
    let out = [[0, 0], [0, 1], [1, 0], [1, 1]];
    if (most === 0) {                    // 4 by 4 cells: play one round
      out = out.map(([r, c]) => {
        let near = 0;
        for (let y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];   //@ play
        return near === 3 || (near === 4 && g[r + 1][c + 1]) ? 1 : 0;                //@ play
      });
    } else {
      const nine = [0, 1, 2].map((r) => [0, 1, 2].map((c) => later(square(g, r, c), j)));        //@ nine
      out = out.map(([r, c]) => square(nine, r, c));         //@ nine
      out = out.map((x) => (j === most ? later(x, j) : middle(x)));                  //@ four
    }
    known.set(key, join(...out));
    return known.get(key);
  }

  let size = 4;
  while (size < Math.max(start.length, start[0].length)) size *= 2;
  let land = build(0, 0, size);          //@ build
  for (let j = 0; 2 ** j <= rounds; j++) {
    if (!((rounds >> j) & 1)) continue;
    while (level[land] < j + 1) land = wrap(land);
    land = later(wrap(wrap(land)), j);   //@ jump
  }
  return count[land];                    //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  // Blocks 0 and 1 are single cells. Every other block has four quarters.
  static List<int[]> parts;
  static List<Integer> level;
  static List<Long> count;
  static Map<List<Integer>, Integer> number;
  static Map<Long, Integer> known;

  static int join(int a, int b, int c, int d) {              // the block with these quarters
    Integer old = number.get(List.of(a, b, c, d));
    if (old != null) return old;
    number.put(List.of(a, b, c, d), parts.size());           //@ join
    parts.add(new int[]{a, b, c, d});    //@ join
    level.add(level.get(a) + 1);         //@ join
    count.add(count.get(a) + count.get(b) + count.get(c) + count.get(d));            //@ join
    return parts.size() - 1;
  }

  static int square(int[][] g, int r, int c) {               // four neighbours of a grid as one block
    return join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]);
  }

  static int build(String[] start, int r, int c, int size) {
    if (size == 1) {
      return r < start.length && c < start[0].length() && start[r].charAt(c) == '#' ? 1 : 0;
    }
    int h = size / 2;
    return join(build(start, r, c, h), build(start, r, c + h, h),
        build(start, r + h, c, h), build(start, r + h, c + h, h));
  }

  static int wrap(int k) {               // the same cells with empty land around them
    int[] p = parts.get(k);
    int e = 0;
    for (int i = 1; i < level.get(k); i++) e = join(e, e, e, e);
    int a = join(e, e, e, p[0]), b = join(e, e, p[1], e);
    return join(a, b, join(e, p[2], e, e), join(p[3], e, e, e));
  }

  static int middle(int[] q) {
    int a = parts.get(q[0])[3], b = parts.get(q[1])[2];
    return join(a, b, parts.get(q[2])[1], parts.get(q[3])[0]);
  }

  static int later(int k, int jump) {    // the middle of block k, 2 ** jump rounds later
    int[] p = parts.get(k), out = new int[4];
    if (count.get(k) == 0) return p[0];
    int most = level.get(k) - 2, j = Math.min(jump, most);
    Integer old = known.get(k * 64L + j);
    if (old != null) return old;         //@ known
    int[][] g = new int[4][4], nine = new int[3][3];
    for (int r = 0; r < 4; r++) {
      for (int c = 0; c < 4; c++) g[r][c] = parts.get(p[r & 2 | c >> 1])[r % 2 * 2 + c % 2];
    }
    if (most > 0) {
      for (int i = 0; i < 9; i++) nine[i / 3][i % 3] = later(square(g, i / 3, i % 3), j);        //@ nine
    }
    for (int i = 0; i < 4; i++) {
      int r = i / 2, c = i % 2, near = 0;
      if (most > 0) {
        int x = square(nine, r, c);      //@ nine
        out[i] = j == most ? later(x, j) : middle(parts.get(x));                       //@ four
      } else {                           // 4 by 4 cells: play one round
        for (int y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];   //@ play
        out[i] = near == 3 || near == 4 && g[r + 1][c + 1] == 1 ? 1 : 0;             //@ play
      }
    }
    known.put(k * 64L + j, join(out[0], out[1], out[2], out[3]));
    return known.get(k * 64L + j);
  }

  static long livingCells(String[] start, int rounds) {
    parts = new ArrayList<>(Arrays.asList(null, null));
    level = new ArrayList<>(List.of(0, 0));
    count = new ArrayList<>(List.of(0L, 1L));
    number = new HashMap<>();
    known = new HashMap<>();
    int size = 4;
    while (size < Math.max(start.length, start[0].length())) size *= 2;
    int land = build(start, 0, 0, size); //@ build
    for (int j = 0; j < 30; j++) {
      if ((rounds >> j & 1) == 0) continue;
      while (level.get(land) < j + 1) land = wrap(land);
      land = later(wrap(wrap(land)), j); //@ jump
    }
    return count.get(land);              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <map>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

using Four = array<int, 4>;

struct Blocks {                          // 0 and 1 are single cells, all others have four quarters
  vector<Four> parts{{}, {}};
  vector<int> level{0, 0};
  vector<long long> count{0, 1};
  map<Four, int> number;
  unordered_map<long long, int> known;

  int join(Four q) {                     // the block with these quarters
    auto [spot, fresh] = number.insert({q, parts.size()});
    if (fresh) {
      parts.push_back(q);                //@ join
      level.push_back(level[q[0]] + 1);  //@ join
      count.push_back(count[q[0]] + count[q[1]] + count[q[2]] + count[q[3]]);        //@ join
    }
    return spot->second;
  }
  template <class Grid>
  int square(const Grid& g, int r, int c) {                  // four neighbours of a grid as one block
    return join({g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]});
  }
  int build(const vector<string>& start, int r, int c, int size) {
    int h = size / 2, high = start.size(), wide = start[0].size();
    if (!h) return r < high && c < wide && start[r][c] == '#';
    return join({build(start, r, c, h), build(start, r, c + h, h),
                 build(start, r + h, c, h), build(start, r + h, c + h, h)});
  }
  int wrap(int k) {                      // the same cells with empty land around them
    Four p = parts[k];
    int e = 0;
    for (int i = 1; i < level[k]; i++) e = join({e, e, e, e});
    int a = join({e, e, e, p[0]}), b = join({e, e, p[1], e});
    return join({a, b, join({e, p[2], e, e}), join({p[3], e, e, e})});
  }
  int later(int k, int j) {              // the middle of block k, 2 ** j rounds later
    Four p = parts[k], out;
    if (count[k] == 0) return p[0];
    int most = level[k] - 2, g[4][4], nine[3][3];
    j = min(j, most);
    auto old = known.find(k * 64LL + j);
    if (old != known.end()) return old->second;              //@ known
    for (int r = 0; r < 4; r++) {
      for (int c = 0; c < 4; c++) g[r][c] = parts[p[r / 2 * 2 + c / 2]][r % 2 * 2 + c % 2];
    }
    for (int i = 0; most > 0 && i < 9; i++) {
      nine[i / 3][i % 3] = later(square(g, i / 3, i % 3), j);                        //@ nine
    }
    for (int i = 0; i < 4; i++) {
      int r = i / 2, c = i % 2, near = 0;
      if (most > 0) {
        int x = square(nine, r, c);      //@ nine
        Four q = parts[x];
        out[i] = j == most ? later(x, j) : join({parts[q[0]][3], parts[q[1]][2],     //@ four
                                                 parts[q[2]][1], parts[q[3]][0]});   //@ four
      } else {                           // 4 by 4 cells: play one round
        for (int y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];   //@ play
        out[i] = near == 3 || (near == 4 && g[r + 1][c + 1]);                        //@ play
      }
    }
    return known[k * 64LL + j] = join(out);
  }
};

long long livingCells(const vector<string>& start, int rounds) {
  Blocks blocks;
  int size = 4;
  while (size < (int)max(start.size(), start[0].size())) size *= 2;
  int land = blocks.build(start, 0, 0, size);                //@ build
  for (int j = 0; j < 30; j++) {
    if (!(rounds >> j & 1)) continue;
    while (blocks.level[land] < j + 1) land = blocks.wrap(land);
    land = blocks.later(blocks.wrap(blocks.wrap(land)), j);  //@ jump
  }
  return blocks.count[land];             //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Plays 500 rounds and takes that number',
      js: `
function livingCells(start, rounds) {
  const HALF = 2 ** 25, WIDE = 2 ** 26;  // a cell is one number: row * WIDE + column
  let alive = new Set();
  start.forEach((row, r) => [...row].forEach((v, c) => {
    if (v === '#') alive.add((r + HALF) * WIDE + c + HALF);
  }));
  for (let k = 0; k < Math.min(rounds, 500); k++) {
    if (!alive.size) return 0;
    // Each living cell counts for the nine cells around it, for itself as well.
    const total = new Map();
    for (const cell of alive) {
      for (let y = -1; y <= 1; y++) {
        for (let x = -1; x <= 1; x++) {
          const near = cell + y * WIDE + x;
          total.set(near, (total.get(near) ?? 0) + 1);
        }
      }
    }
    const after = new Set();
    for (const [cell, n] of total) {
      if (n === 3 || (n === 4 && alive.has(cell))) after.add(cell);
    }
    alive = after;
  }
  return alive.size;
}
`,
    },
    {
      name: 'Jumps only once, by the largest power of two',
      js: `
function livingCells(start, rounds) {
  const parts = [null, null], level = [0, 0], count = [0, 1];                        // 0 and 1 are single cells
  const number = new Map(), known = new Map();

  function join(a, b, c, d) {            // the number of the block with these four quarters
    const key = a + ',' + b + ',' + c + ',' + d;
    if (!number.has(key)) {
      number.set(key, parts.length);
      parts.push([a, b, c, d]);
      level.push(level[a] + 1);
      count.push(count[a] + count[b] + count[c] + count[d]);
    }
    return number.get(key);
  }
  // four neighbours of a grid as one block
  const square = (g, r, c) => join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]);

  function build(r, c, size) {
    if (size === 1) return start[r]?.[c] === '#' ? 1 : 0;
    const h = size / 2, corners = [[r, c], [r, c + h], [r + h, c], [r + h, c + h]];
    return join(...corners.map(([y, x]) => build(y, x, h)));
  }
  function blank(size) {
    const e = size ? blank(size - 1) : 0;
    return size ? join(e, e, e, e) : 0;
  }
  function wrap(k) {                     // the same cells with empty land around them
    const [a, b, c, d] = parts[k], e = blank(level[k] - 1);
    return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e));
  }
  function middle(k) {
    const [a, b, c, d] = parts[k];
    return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0]);
  }

  function later(k, jump) {              // the middle of block k, 2 ** jump rounds later
    if (!count[k]) return parts[k][0];
    const most = level[k] - 2, j = Math.min(jump, most), key = k * 64 + j;
    if (known.has(key)) return known.get(key);
    const g = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
      parts[parts[k][(r & 2) + (c >> 1)]][(r & 1) * 2 + (c & 1)])));
    let out = [[0, 0], [0, 1], [1, 0], [1, 1]];
    if (most === 0) {                    // 4 by 4 cells: play one round
      out = out.map(([r, c]) => {
        let near = 0;
        for (let y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];
        return near === 3 || (near === 4 && g[r + 1][c + 1]) ? 1 : 0;
      });
    } else {
      const nine = [0, 1, 2].map((r) => [0, 1, 2].map((c) => later(square(g, r, c), j)));
      out = out.map(([r, c]) => square(nine, r, c));
      out = out.map((x) => (j === most ? later(x, j) : middle(x)));
    }
    known.set(key, join(...out));
    return known.get(key);
  }

  let size = 4;
  while (size < Math.max(start.length, start[0].length)) size *= 2;
  let land = build(0, 0, size);
  for (let j = 0; 2 ** j <= rounds; j++) {
    if (2 ** (j + 1) <= rounds) continue;
    while (level[land] < j + 1) land = wrap(land);
    land = later(wrap(wrap(land)), j);
  }
  return count[land];
}
`,
    },
    {
      name: 'Keeps the land as large as it is',
      js: `
function livingCells(start, rounds) {
  const parts = [null, null], level = [0, 0], count = [0, 1];                        // 0 and 1 are single cells
  const number = new Map(), known = new Map();

  function join(a, b, c, d) {            // the number of the block with these four quarters
    const key = a + ',' + b + ',' + c + ',' + d;
    if (!number.has(key)) {
      number.set(key, parts.length);
      parts.push([a, b, c, d]);
      level.push(level[a] + 1);
      count.push(count[a] + count[b] + count[c] + count[d]);
    }
    return number.get(key);
  }
  // four neighbours of a grid as one block
  const square = (g, r, c) => join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]);

  function build(r, c, size) {
    if (size === 1) return start[r]?.[c] === '#' ? 1 : 0;
    const h = size / 2, corners = [[r, c], [r, c + h], [r + h, c], [r + h, c + h]];
    return join(...corners.map(([y, x]) => build(y, x, h)));
  }
  function blank(size) {
    const e = size ? blank(size - 1) : 0;
    return size ? join(e, e, e, e) : 0;
  }
  function wrap(k) {                     // the same cells with empty land around them
    const [a, b, c, d] = parts[k], e = blank(level[k] - 1);
    return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e));
  }
  function middle(k) {
    const [a, b, c, d] = parts[k];
    return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0]);
  }

  function later(k, jump) {              // the middle of block k, 2 ** jump rounds later
    if (!count[k]) return parts[k][0];
    const most = level[k] - 2, j = Math.min(jump, most), key = k * 64 + j;
    if (known.has(key)) return known.get(key);
    const g = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
      parts[parts[k][(r & 2) + (c >> 1)]][(r & 1) * 2 + (c & 1)])));
    let out = [[0, 0], [0, 1], [1, 0], [1, 1]];
    if (most === 0) {                    // 4 by 4 cells: play one round
      out = out.map(([r, c]) => {
        let near = 0;
        for (let y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];
        return near === 3 || (near === 4 && g[r + 1][c + 1]) ? 1 : 0;
      });
    } else {
      const nine = [0, 1, 2].map((r) => [0, 1, 2].map((c) => later(square(g, r, c), j)));
      out = out.map(([r, c]) => square(nine, r, c));
      out = out.map((x) => (j === most ? later(x, j) : middle(x)));
    }
    known.set(key, join(...out));
    return known.get(key);
  }

  let size = 4;
  while (size < Math.max(start.length, start[0].length)) size *= 2;
  let land = build(0, 0, size);
  for (let j = 0; 2 ** j <= rounds; j++) {
    if (!((rounds >> j) & 1)) continue;
    land = later(wrap(land), j);
  }
  return count[land];
}
`,
    },
    {
      name: 'Remembers a block without the length of the jump',
      js: `
function livingCells(start, rounds) {
  const parts = [null, null], level = [0, 0], count = [0, 1];                        // 0 and 1 are single cells
  const number = new Map(), known = new Map();

  function join(a, b, c, d) {            // the number of the block with these four quarters
    const key = a + ',' + b + ',' + c + ',' + d;
    if (!number.has(key)) {
      number.set(key, parts.length);
      parts.push([a, b, c, d]);
      level.push(level[a] + 1);
      count.push(count[a] + count[b] + count[c] + count[d]);
    }
    return number.get(key);
  }
  // four neighbours of a grid as one block
  const square = (g, r, c) => join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]);

  function build(r, c, size) {
    if (size === 1) return start[r]?.[c] === '#' ? 1 : 0;
    const h = size / 2, corners = [[r, c], [r, c + h], [r + h, c], [r + h, c + h]];
    return join(...corners.map(([y, x]) => build(y, x, h)));
  }
  function blank(size) {
    const e = size ? blank(size - 1) : 0;
    return size ? join(e, e, e, e) : 0;
  }
  function wrap(k) {                     // the same cells with empty land around them
    const [a, b, c, d] = parts[k], e = blank(level[k] - 1);
    return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e));
  }
  function middle(k) {
    const [a, b, c, d] = parts[k];
    return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0]);
  }

  function later(k, jump) {              // the middle of block k, 2 ** jump rounds later
    if (!count[k]) return parts[k][0];
    const most = level[k] - 2, j = Math.min(jump, most), key = k;
    if (known.has(key)) return known.get(key);
    const g = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
      parts[parts[k][(r & 2) + (c >> 1)]][(r & 1) * 2 + (c & 1)])));
    let out = [[0, 0], [0, 1], [1, 0], [1, 1]];
    if (most === 0) {                    // 4 by 4 cells: play one round
      out = out.map(([r, c]) => {
        let near = 0;
        for (let y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];
        return near === 3 || (near === 4 && g[r + 1][c + 1]) ? 1 : 0;
      });
    } else {
      const nine = [0, 1, 2].map((r) => [0, 1, 2].map((c) => later(square(g, r, c), j)));
      out = out.map(([r, c]) => square(nine, r, c));
      out = out.map((x) => (j === most ? later(x, j) : middle(x)));
    }
    known.set(key, join(...out));
    return known.get(key);
  }

  let size = 4;
  while (size < Math.max(start.length, start[0].length)) size *= 2;
  let land = build(0, 0, size);
  for (let j = 0; 2 ** j <= rounds; j++) {
    if (!((rounds >> j) & 1)) continue;
    while (level[land] < j + 1) land = wrap(land);
    land = later(wrap(wrap(land)), j);
  }
  return count[land];
}
`,
    },
    {
      name: 'Lets a cell count itself',
      js: `
function livingCells(start, rounds) {
  const parts = [null, null], level = [0, 0], count = [0, 1];                        // 0 and 1 are single cells
  const number = new Map(), known = new Map();

  function join(a, b, c, d) {            // the number of the block with these four quarters
    const key = a + ',' + b + ',' + c + ',' + d;
    if (!number.has(key)) {
      number.set(key, parts.length);
      parts.push([a, b, c, d]);
      level.push(level[a] + 1);
      count.push(count[a] + count[b] + count[c] + count[d]);
    }
    return number.get(key);
  }
  // four neighbours of a grid as one block
  const square = (g, r, c) => join(g[r][c], g[r][c + 1], g[r + 1][c], g[r + 1][c + 1]);

  function build(r, c, size) {
    if (size === 1) return start[r]?.[c] === '#' ? 1 : 0;
    const h = size / 2, corners = [[r, c], [r, c + h], [r + h, c], [r + h, c + h]];
    return join(...corners.map(([y, x]) => build(y, x, h)));
  }
  function blank(size) {
    const e = size ? blank(size - 1) : 0;
    return size ? join(e, e, e, e) : 0;
  }
  function wrap(k) {                     // the same cells with empty land around them
    const [a, b, c, d] = parts[k], e = blank(level[k] - 1);
    return join(join(e, e, e, a), join(e, e, b, e), join(e, c, e, e), join(d, e, e, e));
  }
  function middle(k) {
    const [a, b, c, d] = parts[k];
    return join(parts[a][3], parts[b][2], parts[c][1], parts[d][0]);
  }

  function later(k, jump) {              // the middle of block k, 2 ** jump rounds later
    if (!count[k]) return parts[k][0];
    const most = level[k] - 2, j = Math.min(jump, most), key = k * 64 + j;
    if (known.has(key)) return known.get(key);
    const g = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
      parts[parts[k][(r & 2) + (c >> 1)]][(r & 1) * 2 + (c & 1)])));
    let out = [[0, 0], [0, 1], [1, 0], [1, 1]];
    if (most === 0) {                    // 4 by 4 cells: play one round
      out = out.map(([r, c]) => {
        let near = 0;
        for (let y = r; y < r + 3; y++) near += g[y][c] + g[y][c + 1] + g[y][c + 2];
        return near === 3 || (near === 2 && g[r + 1][c + 1]) ? 1 : 0;
      });
    } else {
      const nine = [0, 1, 2].map((r) => [0, 1, 2].map((c) => later(square(g, r, c), j)));
      out = out.map(([r, c]) => square(nine, r, c));
      out = out.map((x) => (j === most ? later(x, j) : middle(x)));
    }
    known.set(key, join(...out));
    return known.get(key);
  }

  let size = 4;
  while (size < Math.max(start.length, start[0].length)) size *= 2;
  let land = build(0, 0, size);
  for (let j = 0; 2 ** j <= rounds; j++) {
    if (!((rounds >> j) & 1)) continue;
    while (level[land] < j + 1) land = wrap(land);
    land = later(wrap(wrap(land)), j);
  }
  return count[land];
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting until it is quiet', text: 'Many starts come to rest after some hundred rounds, so it looks enough to play until then. But some stir for far longer, some change between two numbers for ever, and some grow without end.', wrong: 'Plays 500 rounds and takes that number', shows: { start: ['#..#', '..##', '.##.', '##.#'], rounds: 999 } },
    { title: 'Too little empty land', text: 'A jump gives only the middle of the block. Cells that move out of this middle are lost without a word. Before each jump the block needs enough empty land around it, and more of it for a longer jump.', wrong: 'Keeps the land as large as it is', shows: { start: ['#####'], rounds: 3 } },
    { title: 'One key for all jumps', text: 'What a block becomes depends on the block and on the length of the jump. If you remember it under the number of the block alone, a later jump gets the answer of a shorter one.', wrong: 'Remembers a block without the length of the jump', shows: { start: ['##.', '#.#', '###', '.#.'], rounds: 25 } },
    { title: 'Only powers of two', text: 'One jump does a power of two. Any other number of rounds is a sum of such powers, so it takes one jump for each bit that is set.', wrong: 'Jumps only once, by the largest power of two', shows: { start: ['####', '#..#'], rounds: 7 } },
  ],
  questions: [
    { q: 'Why nine squares and not four?', a: 'Each square gives only its own middle. The middles of the four quarters leave gaps between them. The five squares in between, shifted by half a width, fill these gaps, so the nine middles lie side by side without a hole.' },
    { q: 'Why do equal blocks need the same number?', a: 'Because then two blocks are equal exactly when their numbers are. So a block is found again by looking at four numbers, however large it is. Without that, every comparison would go through all its cells.' },
    { q: 'How do I get the picture and not only the number?', a: 'Walk down from the large block into the quarters that touch your window, and stop at empty ones. That costs about as much as the window has cells, no matter how large the land is.' },
    { q: 'Can I play some thousand rounds and then count on in a circle?', a: 'Often that gives the right number, but it is a guess. The number of cells can repeat for a long time and still change later, when a piece that flies away meets another one. The jumps need no guess, their number is exact.' },
    { q: 'Does this work for other rules?', a: 'Yes, as long as a cell depends only on the cells near it and the rule is the same everywhere. Only the small case with 4 by 4 cells changes. Without empty land that stays empty, you also need a block for the background.' },
    { q: 'What if the memory gets full?', a: 'Throw away the results that were not used for a while, and then the blocks that nobody needs any more. They can always be worked out again. Programs for very large patterns do that all the time.' },
  ],
  related: ['cells-that-live-and-die', 'multiply-two-tables', 'size-of-the-largest-island'],
}
