const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const BOARD = { type: 'grid', label: 'equal letters are one domino' }
// A board is a list of rows. Each domino writes its letter into two cells.
const empty = (rows, cols) => Array.from({ length: rows }, () => Array(cols).fill(''))
const lay = (board, a, b) => {
  const used = new Set(board.flat()), name = [...NAMES].find((x) => !used.has(x)), next = board.map((r) => [...r])
  for (const [r, c] of [a, b]) if (next[r]) next[r][c] = name
  return next
}
const free = (board) => { for (const [r, row] of board.entries()) for (const [c, x] of row.entries()) if (!x) return [r, c]; return null }
const nextBoards = (board) => {
  const [r, c] = free(board), out = []
  if (c + 1 < board[0].length && !board[r][c + 1]) out.push([lay(board, [r, c], [r, c + 1]), [[r, c], [r, c + 1]], 'flat'])
  if (r + 1 < board.length) out.push([lay(board, [r, c], [r + 1, c]), [[r, c], [r + 1, c]], 'upright'])
  return out
}
const all = (rows, cols) => { const out = [], go = (b) => (free(b) ? nextBoards(b).forEach(([x]) => go(x)) : out.push(b)); go(empty(rows, cols)); return out }
const filled = (board) => board.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : [])))
const across = (board, r) => range(0, board[0].length).filter((c) => board[r - 1][c] === board[r][c])
// Patterns: bit c says whether column c is covered already. Written from left to right, as on the board.
const bits = (p, cols) => range(0, cols).map((c) => p >> c & 1).join('')
const ones = (p) => p.toString(2).replaceAll('0', '').length
const allOf = (cols, odd) => range(0, 1 << cols).filter((p) => ones(p) % 2 === odd).sort((a, b) => bits(a, cols).localeCompare(bits(b, cols)))
const patterns = (cols, odd, ways, tone = {}) => { const list = allOf(cols, odd); return { top: list.map((p) => bits(p, cols)), rows: [list.map((p) => ways.get(p)?.count ?? '')], tone: Object.fromEntries(Object.entries(tone).map(([k, ps]) => [k, ps.filter((p) => list.includes(p)).map((p) => [0, list.indexOf(p)])])) } }
const add = (ways, p, count, board) => { const old = ways.get(p); ways.set(p, { count: (old?.count ?? 0) + count, board: old?.board ?? board }) }

export default {
  rank: 530,
  title: 'Fill a board with dominoes',
  known: ['domino tiling', 'broken profile'],
  also: ['domino tilings of a rectangle', 'bitmask dp on a grid', 'dimer covering', 'plug dp'],
  level: 'hard',
  sections: ['dp-grids'],
  tags: ['dynamic programming', 'bitmask', 'counting', 'matrix'],
  topics: [],
  about: 'Dominoes of two cells cover a board without gaps. In how many ways can that be done? Remember only the edge, not the whole board.',

  task: [
    'A board has `rows` rows and `cols` columns of equal cells. A domino covers two cells that are side by side or one above the other. You want to cover every cell exactly once. No domino may stick out over the border.',
    'Return in how many ways this can be done. Two ways are different if at least one cell shares its domino with another neighbour. So a filling and its mirror image count as two, unless they are the same. The number gets huge, so return only its last five digits, as a number: the remainder after dividing by 100,000.',
  ],
  call: {
    name: 'countFillings',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 200, most: 6 },
      cols: { type: 'int', label: 'Columns', min: 1, max: 10, most: 4 },
    },
    gives: 'int',
  },
  examples: [
    { in: { rows: 4, cols: 3 }, out: 11, why: 'In 9 of them no domino lies across the middle. In 2 of them two dominoes do.' },
    { in: { rows: 5, cols: 2 }, out: 8, why: 'A flat domino fills one row, two upright ones side by side fill two rows. 5 is a sum of ones and twos in 8 orders.' },
    { in: { rows: 3, cols: 3 }, out: 0, why: 'The board has 9 cells, and dominoes always cover an even number.' },
    { in: { rows: 1, cols: 4 }, out: 1, why: 'With one row all dominoes lie flat, one behind the other.' },
  ],
  limits: [
    { is: 'rows from 1 to 200', so: 'The number of fillings has hundreds of digits. They cannot be listed.' },
    { is: 'cols from 1 to 10', so: 'One row has at most 2¹⁰ = 1,024 patterns of covered and free cells.' },
  ],
  hints: [
    'Fill the board from the top, always at the first free cell. How far down can a domino reach from there?',
    'Suppose the first three rows are full, and some dominoes stick out into the fourth. Does it still matter how the three rows were filled?',
    'Count the ways for each pattern of cells that are covered already. How does one row change these counts? And how does one single cell?',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ rows, cols }) {
      const list = all(rows, cols), draw = (say, board, tone = {}) => ({ say, board: { rows: board, tone } })
      yield draw(`An empty board with ${rows} rows and ${cols} columns. Six dominoes are needed for its ${rows * cols} cells.`, empty(rows, cols))
      yield draw('This is one way to cover it. Equal letters belong to the same domino.', list[0], { good: filled(list[0]) })
      const other = list.find((b) => across(b, 1).length === 3)
      yield draw('Here three dominoes stand upright at the top. This is another way.', other, { good: filled(other) })
      const gap = lay(lay(empty(rows, cols), [0, 0], [0, 1]), [1, 1], [1, 2])
      yield draw('This cannot become a way. The marked cell at the top right has no free neighbour left, so no domino can cover it.', gap, { kept: filled(gap), bad: [[0, 2]] })
      const mirror = list.find((b) => b !== list[0] && b.every((row, r) => row.every((_, c) => (row[c] === row[c + 1]) === (list[0][r][cols - 1 - c] === list[0][r][cols - 2 - c]))))
      if (mirror) yield draw('The mirror image of the first way counts too, because other cells belong together.', mirror, { good: filled(mirror) })
      yield draw(`In all there are ${list.length} ways. Return ${list.length}.`, list.at(-1), { good: filled(list.at(-1)) })
    },
  },
  hidden: [
    { name: 'A single cell', in: { rows: 1, cols: 1 }, breaks: 'Code that counts ways that stick out of the last row.', catches: ['Counts ways that stick out of the last row'] },
    { name: 'One domino standing', in: { rows: 2, cols: 1 }, breaks: 'Code that lets a flat domino run on into the next row.', catches: ['Lets a flat domino run on into the next row'] },
    { name: 'One row, odd length', in: { rows: 1, cols: 5 }, breaks: 'Code that counts ways that stick out of the last row.', catches: ['Counts ways that stick out of the last row'] },
    { name: 'One long column', in: { rows: 30, cols: 1 }, breaks: 'Code that lets a flat domino run on into the next row.', catches: ['Lets a flat domino run on into the next row'] },
    { name: 'A count with six digits', in: { rows: 6, cols: 8 }, breaks: 'Code that cuts the board in two and multiplies.', catches: ['Cuts the board in two and multiplies', 'Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'A square board', in: { rows: 4, cols: 4 }, breaks: 'Code that forgets to look whether the next cell is free.', catches: ['Cuts the board in two and multiplies', 'Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'Five rows, four columns', in: { rows: 5, cols: 4 }, breaks: 'Code that cuts the board in two and multiplies, or that forgets to look whether the next cell is free.', catches: ['Cuts the board in two and multiplies', 'Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'Wider than high', in: { rows: 3, cols: 8 }, breaks: 'Code that forgets to look whether the next cell is free, or that lets a flat domino run on into the next row.', catches: ['Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'Six by six', in: { rows: 6, cols: 6 }, breaks: 'Code that cuts the board in two and multiplies, or that counts ways that stick out of the last row.', catches: ['Cuts the board in two and multiplies', 'Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'Odd number of cells, larger', in: { rows: 5, cols: 5 }, breaks: 'Code that forgets to look whether the next cell is free, or that counts ways that stick out of the last row.', catches: ['Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'Random, size 200', size: 200, make: 'random', breaks: 'Ways that are right but too slow. “Lay a domino at the first free cell” runs out of time here.', catches: ['first-free-cell', 'Cuts the board in two and multiplies', 'Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
    { name: 'Hardest, size 200', size: 200, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Lay a domino at the first free cell” runs out of time here.', catches: ['first-free-cell', 'Cuts the board in two and multiplies', 'Lets a flat domino run on into the next row', 'Counts ways that stick out of the last row', 'Forgets to look whether the next cell is free'] },
  ],
  random: (r, n) => (n ? { rows: r.int(Math.ceil(n * 0.7), n), cols: Math.min(n, r.pick([6, 8, 10])) } : { rows: r.int(1, 6), cols: r.int(1, 4) }),
  worst: (n) => ({ rows: n, cols: Math.min(n, 10) }),

  approaches: [
    {
      id: 'first-free-cell',
      name: 'Lay a domino at the first free cell',
      time: 'O(2^(r · c / 2))', space: 'O(r · c)',
      cost: 'r and c are the rows and columns. A full board has r · c / 2 dominoes, and each has at most two directions. A chess board of 8 by 8 has 12,988,816 fillings, and each of them is laid out.',
      growth: false,
      idea: [
        'Go through the cells row by row and stop at the first free one. Everything before it is covered. So its domino can only go to the right or down.',
        'Try both. After each one go on with the next free cell. When no cell is free, a way is found. Then take the last domino back and try its other direction.',
      ],
      right: 'The first free cell has to be covered by some domino, and there are only two that can do it. They lead to different fillings. So every filling is found along exactly one row of decisions, and none is found twice.',
      use: 'For small boards, and when you want to see the fillings. For a count it is too slow, because the same rest of a board is filled again and again.',
      views: { board: BOARD },
      *steps({ rows, cols }) {
        const total = all(rows, cols).length
        let found = 0, silent = false
        const draw = (at, say, board, tone = {}) => ({ at, say, vars: { found }, board: { rows: board, tone } })
        yield draw('start', `Always lay the next domino at the first free cell. Begin at the top left.`, empty(rows, cols), { now: [[0, 0]] })
        function* fill(board) {
          const at = free(board)
          if (!at) {
            found++
            if (!silent) yield draw('full', found < 3 ? `No cell is free. This is way number ${found}. Take dominoes back until one has another direction left.` : `Take dominoes back, try the other direction and fill up: way number ${found}.`, board, { good: filled(board) })
            silent = found >= Math.min(12, total)
            return
          }
          const options = nextBoards(board)
          if (!options.length && !silent) yield draw('stuck', `The marked cell has no free neighbour on the right or below. This is a dead end, take the last domino back.`, board, { kept: filled(board), bad: [at] })
          for (const [next, cells, way] of options) {
            if (!silent && found < 2) yield draw(way, way === 'flat' ? `The first free cell is in row ${at[0] + 1}, column ${at[1] + 1}. Lay a domino flat, to the right.` : options.length > 1 ? `Now the other direction at row ${at[0] + 1}, column ${at[1] + 1}: upright, down into the next row.` : `At row ${at[0] + 1}, column ${at[1] + 1} it can only stand upright.`, next, { kept: filled(board), now: cells })
            yield* fill(next)
          }
        }
        yield* fill(empty(rows, cols))
        const last = all(rows, cols).at(-1) ?? empty(rows, cols)
        yield draw('end', total > 12 ? `In the same way ${total - 12} more are found. In all there are ${total}.` : `Everything is tried. There ${total === 1 ? 'is 1 way' : `are ${total} ways`}.`, last, {})
        return total
      },
      code: {
        python: `
def count_fillings(rows, cols):
    covered = [[False] * cols for _ in range(rows)]

    def fill(cell):
        while cell < rows * cols and covered[cell // cols][cell % cols]:
            cell += 1
        if cell == rows * cols:
            return 1                             #@ full
        row, col = divmod(cell, cols)
        ways = 0
        if col + 1 < cols and not covered[row][col + 1]:   #@ stuck
            covered[row][col + 1] = True         #@ flat
            ways += fill(cell + 2)
            covered[row][col + 1] = False
        if row + 1 < rows:                       #@ stuck
            covered[row + 1][col] = True         #@ upright
            ways += fill(cell + 1)
            covered[row + 1][col] = False
        return ways

    return fill(0) % 100_000               #@ start end
`,
        js: `
function countFillings(rows, cols) {
  const covered = Array.from({ length: rows }, () => Array(cols).fill(false));

  function fill(cell) {
    while (cell < rows * cols && covered[Math.floor(cell / cols)][cell % cols]) cell++;
    if (cell === rows * cols) return 1;          //@ full
    const row = Math.floor(cell / cols), col = cell % cols;
    let ways = 0;
    if (col + 1 < cols && !covered[row][col + 1]) {   //@ stuck
      covered[row][col + 1] = true;              //@ flat
      ways += fill(cell + 2);
      covered[row][col + 1] = false;
    }
    if (row + 1 < rows) {                        //@ stuck
      covered[row + 1][col] = true;              //@ upright
      ways += fill(cell + 1);
      covered[row + 1][col] = false;
    }
    return ways;
  }

  return fill(0) % 100000;                   //@ start end
}
`,
        java: `
class Solution {
  static int countFillings(int rows, int cols) {
    return (int) (fill(new boolean[rows][cols], 0) % 100000);   //@ start end
  }

  static long fill(boolean[][] covered, int cell) {
    int rows = covered.length, cols = covered[0].length;
    while (cell < rows * cols && covered[cell / cols][cell % cols]) cell++;
    if (cell == rows * cols) return 1;           //@ full
    int row = cell / cols, col = cell % cols;
    long ways = 0;
    if (col + 1 < cols && !covered[row][col + 1]) {   //@ stuck
      covered[row][col + 1] = true;              //@ flat
      ways += fill(covered, cell + 2);
      covered[row][col + 1] = false;
    }
    if (row + 1 < rows) {                        //@ stuck
      covered[row + 1][col] = true;              //@ upright
      ways += fill(covered, cell + 1);
      covered[row + 1][col] = false;
    }
    return ways;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fill(vector<vector<bool>>& covered, int cell) {
  int rows = covered.size(), cols = covered[0].size();
  while (cell < rows * cols && covered[cell / cols][cell % cols]) cell++;
  if (cell == rows * cols) return 1;             //@ full
  int row = cell / cols, col = cell % cols;
  long long ways = 0;
  if (col + 1 < cols && !covered[row][col + 1]) {   //@ stuck
    covered[row][col + 1] = true;                //@ flat
    ways += fill(covered, cell + 2);
    covered[row][col + 1] = false;
  }
  if (row + 1 < rows) {                          //@ stuck
    covered[row + 1][col] = true;                //@ upright
    ways += fill(covered, cell + 1);
    covered[row + 1][col] = false;
  }
  return ways;
}

int countFillings(int rows, int cols) {
  vector<vector<bool>> covered(rows, vector<bool>(cols, false));
  return fill(covered, 0) % 100000;          //@ start end
}
`,
      },
    },
    {
      id: 'row-by-row',
      name: 'Row by row: what sticks out',
      time: 'O(r · 4ᶜ)', space: 'O(2ᶜ)',
      cost: 'Each row has 2ᶜ patterns of cells covered from above. Each is held against 2ᶜ patterns that stick out below. With 10 columns that is about a million pairs for each row.',
      growth: false,
      idea: [
        'It is tempting to cut the board in two, count both parts and multiply. For 4 by 3 that gives 3 · 3 = 9, but there are 11. Where dominoes lie across the cut, the parts do not know of each other.',
        'So say at each cut which cells of the next row are covered already. This pattern is all that the rest of the board has to know. Keep one count for each pattern: in how many ways can the rows above be full with exactly these cells sticking out?',
        'From one row to the next: `above` are the cells covered from above, `below` those where a new domino goes down. No cell may be in both. The cells left over are filled with flat dominoes, so they must come in pairs: every run of them has even length.',
      ],
      right: 'Two fillings of the rows above with the same pattern can be continued in exactly the same ways. So they may be counted together. For a given `above` and `below` the flat dominoes have only one place each, so every pair that fits stands for exactly one way to fill the row.',
      use: 'When the rows are short and the board is long. The table of pairs that fit is the same for each row, so it can even be raised to a power for millions of rows.',
      views: { board: { ...BOARD, label: 'one of the ways, letters are dominoes' }, above: { type: 'grid', label: 'covered from above: ways' }, below: { type: 'grid', label: 'sticks out below: ways' } },
      *steps({ rows, cols }) {
        const size = 1 << cols, total = all(rows, cols)
        const even = (p) => bits(p, cols).split('1').every((run) => run.length % 2 === 0)
        let ways = new Map([[0, { count: 1, board: empty(rows, cols) }]]), odd = 0
        const none = new Map()
        const middle = Math.floor(rows / 2), crossing = middle ? total.find((b) => across(b, middle).length) : null
        if (crossing) {
          const parts = [middle, rows - middle].map((r) => all(r, cols).length), plain = total.find((b) => !across(b, middle).length)
          if (plain) yield { at: 'start', say: `Cut the board in the middle and multiply? The parts have ${parts[0]} and ${parts[1]} ways, ${parts[0]} · ${parts[1]} = ${parts[0] * parts[1]}.`, vars: {}, board: { rows: plain, tone: { kept: range(0, middle).flatMap((r) => range(0, cols).map((c) => [r, c])), good: range(middle, rows).flatMap((r) => range(0, cols).map((c) => [r, c])) } }, above: patterns(cols, 0, ways), below: patterns(cols, cols % 2, none) }
          const cells = across(crossing, middle).flatMap((c) => [[middle - 1, c], [middle, c]])
          yield { at: 'start', say: 'But this way is not among them, because dominoes lie across the cut. So you must know which cells below the cut are covered from above.', vars: {}, board: { rows: crossing, tone: { bad: cells } }, above: patterns(cols, 0, ways), below: patterns(cols, cols % 2, none) }
        }
        yield { at: 'start', say: `Nothing covers row 1 from above. That is the pattern ${bits(0, cols)}, and there is one way for it.`, vars: { 'rows done': 0 }, board: { rows: empty(rows, cols), tone: { now: range(0, cols).map((c) => [0, c]) } }, above: patterns(cols, 0, ways, { good: [0] }), below: patterns(cols, cols % 2, none) }
        for (let row = 0; row < rows; row++) {
          const after = new Map(), next = (odd + cols) % 2, list = [...ways.keys()].sort((a, b) => bits(a, cols).localeCompare(bits(b, cols)))
          for (const above of list) {
            const { count, board } = ways.get(above), hits = []
            let shown = null
            for (let below = 0; below < size; below++) {
              if (above & below || !even(above | below)) continue
              let b = board
              for (let c = 0; c < cols; c++) if (below >> c & 1) b = lay(b, [row, c], [row + 1, c])
              for (let c = 0; c < cols; c++) if (!((above | below) >> c & 1)) { b = lay(b, [row, c], [row, c + 1]); c++ }
              add(after, below, count, b)
              hits.push(below)
              if (row + 1 < rows || !below) shown = b
            }
            hits.sort((a, b) => bits(a, cols).localeCompare(bits(b, cols)))
            const last = row + 1 === rows, sums = hits.map((p) => bits(p, cols))
            const say = last
              ? `Below the last row nothing may stick out, so only ${bits(0, cols)} counts. ${hits.includes(0) ? `${bits(above, cols)} fits and brings ${many(count, 'way')}` : `After ${bits(above, cols)} that does not fit`}.`
              : hits.length ? `Row ${row + 1}, ${bits(above, cols)} from above, ${many(count, 'way')}: ${hits.length > 1 ? `${spoken(sums)} fit below. Each gets` : `only ${sums[0]} fits below. It gets`} ${count} more.` : `Row ${row + 1}, ${bits(above, cols)} from above: nothing fits, a single cell always stays free.`
            yield { at: ['pair', 'fits', 'sum'], say, vars: { 'rows done': row }, board: { rows: shown ?? board, tone: { kept: range(0, row).flatMap((r) => range(0, cols).map((c) => [r, c])), now: range(0, cols).map((c) => [row, c]), pair: shown && !last ? range(0, cols).filter((c) => shown[row + 1][c]).map((c) => [row + 1, c]) : [] } }, above: patterns(cols, odd, ways, { now: [above] }), below: patterns(cols, next, after, { good: last ? hits.filter((p) => !p) : hits }) }
          }
          ways = after; odd = next
          if (row + 1 < rows) yield { at: 'next', say: `Row ${row + 1} is done. What sticks out below it is what covers row ${row + 2} from above.`, vars: { 'rows done': row + 1 }, above: patterns(cols, odd, ways, { good: [...ways.keys()] }), below: patterns(cols, (odd + cols) % 2, none) }
        }
        const answer = ways.get(0)?.count ?? 0
        yield { at: 'end', say: `All rows are full and nothing sticks out: ${many(answer, 'way')}.`, vars: { 'rows done': rows }, board: { rows: ways.get(0)?.board ?? empty(rows, cols), tone: answer ? { good: range(0, rows).flatMap((r) => range(0, cols).map((c) => [r, c])) } : {} }, below: patterns(cols, odd, ways, { good: [0] }) }
        return answer
      },
      code: {
        python: `
def count_fillings(rows, cols):
    size = 1 << cols

    def in_pairs(pattern):
        free = 0
        for col in range(cols):
            if pattern >> col & 1 == 0:
                free += 1
            elif free % 2 == 1:
                return False
            else:
                free = 0
        return free % 2 == 0

    even = [in_pairs(pattern) for pattern in range(size)]
    ways = [1] + [0] * (size - 1)                #@ start
    for row in range(rows):
        after = [0] * size
        for above in range(size):                #@ pair
            if ways[above] == 0:
                continue
            for below in range(size):
                if above & below == 0 and even[above | below]:   #@ fits
                    after[below] = (after[below] + ways[above]) % 100_000   #@ sum
        ways = after                             #@ next
    return ways[0]                               #@ end
`,
        js: `
function countFillings(rows, cols) {
  const size = 1 << cols;

  function inPairs(pattern) {
    let free = 0;
    for (let col = 0; col < cols; col++) {
      if ((pattern >> col & 1) === 0) free++;
      else if (free % 2 === 1) return false;
      else free = 0;
    }
    return free % 2 === 0;
  }

  const even = Array.from({ length: size }, (_, pattern) => inPairs(pattern));
  let ways = Array(size).fill(0);
  ways[0] = 1;                                   //@ start
  for (let row = 0; row < rows; row++) {
    const after = Array(size).fill(0);
    for (let above = 0; above < size; above++) { //@ pair
      if (ways[above] === 0) continue;
      for (let below = 0; below < size; below++) {
        if ((above & below) === 0 && even[above | below]) {   //@ fits
          after[below] = (after[below] + ways[above]) % 100000;   //@ sum
        }
      }
    }
    ways = after;                                //@ next
  }
  return ways[0];                                //@ end
}
`,
        java: `
class Solution {
  static int countFillings(int rows, int cols) {
    int size = 1 << cols;
    boolean[] even = new boolean[size];
    for (int pattern = 0; pattern < size; pattern++) even[pattern] = inPairs(pattern, cols);
    int[] ways = new int[size];
    ways[0] = 1;                                 //@ start
    for (int row = 0; row < rows; row++) {
      int[] after = new int[size];
      for (int above = 0; above < size; above++) {   //@ pair
        if (ways[above] == 0) continue;
        for (int below = 0; below < size; below++) {
          if ((above & below) == 0 && even[above | below]) {   //@ fits
            after[below] = (after[below] + ways[above]) % 100000;   //@ sum
          }
        }
      }
      ways = after;                              //@ next
    }
    return ways[0];                              //@ end
  }

  static boolean inPairs(int pattern, int cols) {
    int free = 0;
    for (int col = 0; col < cols; col++) {
      if ((pattern >> col & 1) == 0) free++;
      else if (free % 2 == 1) return false;
      else free = 0;
    }
    return free % 2 == 0;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool inPairs(int pattern, int cols) {
  int free = 0;
  for (int col = 0; col < cols; col++) {
    if ((pattern >> col & 1) == 0) free++;
    else if (free % 2 == 1) return false;
    else free = 0;
  }
  return free % 2 == 0;
}

int countFillings(int rows, int cols) {
  int size = 1 << cols;
  vector<bool> even(size);
  for (int pattern = 0; pattern < size; pattern++) even[pattern] = inPairs(pattern, cols);
  vector<int> ways(size, 0);
  ways[0] = 1;                                   //@ start
  for (int row = 0; row < rows; row++) {
    vector<int> after(size, 0);
    for (int above = 0; above < size; above++) { //@ pair
      if (ways[above] == 0) continue;
      for (int below = 0; below < size; below++) {
        if ((above & below) == 0 && even[above | below]) {   //@ fits
          after[below] = (after[below] + ways[above]) % 100000;   //@ sum
        }
      }
    }
    ways = after;                                //@ next
  }
  return ways[0];                                //@ end
}
`,
      },
    },
    {
      id: 'along-the-edge',
      name: 'Cell by cell along the edge',
      time: 'O(r · c · 2ᶜ)', space: 'O(2ᶜ)',
      cost: 'For each of the r · c cells the 2ᶜ patterns are gone through once, with at most two sums each. For 200 by 10 that is two million instead of two hundred million.',
      growth: false,
      idea: [
        'A whole row at once has many ways to be filled. One cell has only two: upright or flat. So go forward cell by cell and keep the patterns up to date after each one.',
        'Before each cell there is an edge: it runs below the cells that are done, with a step at the current cell. There are always exactly `cols` cells right behind this edge, one in each column. Bit `col` says whether the one in column `col` is covered already.',
        'If the current cell is covered, go on: the cell below it is free, so its bit becomes 0. If it is free, stand a domino upright, if there is a row below: then its bit becomes 1. Or lay it flat, if the next cell exists and is free: then the bit of the next column becomes 1.',
      ],
      right: 'A domino that covers the current cell reaches only the next cell or the one below. Both lie right behind the new edge, so the pattern can hold all that has happened. Everything before the edge is full in every way that is counted. In the last row no domino stands upright any more. So at the end only the pattern with zeros is left.',
      use: 'For counting on narrow boards in general: other pieces, holes in the board, ways through all cells. What changes is only what may happen at a single cell.',
      views: { board: { ...BOARD, label: 'one way, blue lies behind the edge' }, before: { type: 'grid', label: 'covered behind the edge: ways' }, after: { type: 'grid', label: 'after this cell' } },
      *steps({ rows, cols }) {
        let ways = new Map([[0, { count: 1, board: empty(rows, cols) }]]), odd = 0
        const order = (map) => [...map.keys()].sort((a, b) => bits(a, cols).localeCompare(bits(b, cols)))
        // The cells behind the edge after cell number i, one in each column
        const edge = (i) => range(i + 1, i + 1 + cols).map((j) => [Math.floor(j / cols), j % cols]).filter(([r]) => r < rows)
        const draw = (at, say, i, board, moves, tones = [{}, {}], after = new Map()) => {
          const done = range(0, Math.max(0, i)).map((j) => [Math.floor(j / cols), j % cols])
          return { at, say, vars: { 'cells done': Math.max(0, i) + (at === 'next' || at === 'end' ? 1 : 0) }, board: { rows: board, tone: { kept: done, now: i < 0 ? [] : [[Math.floor(i / cols), i % cols]], pair: edge(i), ...moves } }, before: patterns(cols, odd, ways, tones[0]), after: patterns(cols, 1 - odd, after, tones[1]) }
        }
        yield draw('start', `Before the first cell the whole first row lies behind the edge. Nothing is covered: pattern ${bits(0, cols)}, one way.`, -1, empty(rows, cols), {}, [{ good: [0] }, {}])
        for (let i = 0; i < rows * cols; i++) {
          const row = Math.floor(i / cols), col = i % cols, bit = 1 << col, after = new Map(), detail = i < cols, last = row + 1 === rows
          let shown = null, covered = 0, open = 0, taken = 0
          if (!ways.size) break
          for (const p of order(ways)) {
            const { count, board } = ways.get(p), name = bits(p, cols)
            if (p & bit) {
              covered += count
              add(after, p ^ bit, count, board)
              if (detail) yield draw('covered', `${name}, ${many(count, 'way')}: this cell is covered already. Go on. The cell below it is free, so the pattern becomes ${bits(p ^ bit, cols)}.`, i, board, {}, [{ now: [p] }, { good: [p ^ bit] }], new Map(after))
              shown ??= [board, []]
              continue
            }
            open += count
            const flat = col + 1 < cols && !(p >> (col + 1) & 1), up = lay(board, [row, col], [row + 1, col]), side = flat ? lay(board, [row, col], [row, col + 1]) : null
            if (!last) add(after, p | bit, count, up)
            if (detail && !last) yield draw('upright', `${name}, ${many(count, 'way')}: this cell is free. Stand a domino upright, and the cell below is covered: ${bits(p | bit, cols)}.`, i, up, {}, [{ now: [p] }, { good: [p | bit] }], new Map(after))
            if (flat) { add(after, p | bit << 1, count, side); taken += count }
            if (detail && flat) yield draw(['flat', 'lay'], `${name}${last ? '' : ' again'}: lay it flat. Now the next cell is covered: ${bits(p | bit << 1, cols)}.`, i, side, {}, [{ now: [p] }, { good: [p | bit << 1] }], new Map(after))
            else if (detail) yield draw('flat', `Flat does not work for ${name}, because ${col + 1 < cols ? 'the next cell is covered' : 'the board ends here'}.`, i, board, {}, [{ now: [p] }, {}], new Map(after))
            shown = [flat ? side : last ? board : up, []]
          }
          if (!detail) yield draw(['covered', ...(open && !last ? ['upright'] : []), ...(taken ? ['flat', 'lay'] : [])], `Row ${row + 1}, column ${col + 1}: covered in ${many(covered, 'way')}, free in ${open}. ${!open ? 'Go on.' : last ? `No row is below, so only a flat domino can help: ${taken ? `in ${taken}` : 'in none'} of the ${open}.` : `Where it is free, an upright domino fits in ${open === 1 ? 'this one' : `all ${open}`}, a flat one in ${taken || 'none'}.`}`, i, shown[0], {}, [{ now: order(ways).filter((p) => !(p & bit)), kept: order(ways).filter((p) => p & bit) }, { good: [...after.keys()] }], after)
          ways = after; odd = 1 - odd
          if (ways.size && i === cols - 1 && rows > 1) yield draw('next', `The first row is done, and the edge is straight again. ${spoken(order(ways).map((p) => bits(p, cols)))} can come from it. All ways with the same pattern now go on together.`, i, ways.get(order(ways)[0]).board, { now: [], kept: range(0, cols).map((c) => [0, c]) }, [{ good: order(ways) }, {}])
        }
        const answer = ways.get(0)?.count ?? 0
        yield { ...draw('end', `The last cell is done. Nothing may stick out of the board, and that is ${bits(0, cols)}: ${many(answer, 'way')}.`, rows * cols - 1, answer ? ways.get(0).board : empty(rows, cols), { now: [], kept: [], good: answer ? range(0, rows).flatMap((r) => range(0, cols).map((c) => [r, c])) : [] }, [{ good: [0] }, {}]) }
        return answer
      },
      code: {
        python: `
def count_fillings(rows, cols):
    size = 1 << cols
    ways = [1] + [0] * (size - 1)                #@ start
    for row in range(rows):
        for col in range(cols):
            bit, beside = 1 << col, 2 << col
            after = [0] * size
            for pattern, count in enumerate(ways):
                if count == 0:
                    continue
                if pattern & bit:                #@ covered
                    after[pattern ^ bit] += count   #@ covered
                else:
                    if row + 1 < rows:
                        after[pattern | bit] += count   #@ upright
                    if col + 1 < cols and not pattern & beside:  #@ flat
                        after[pattern | beside] += count   #@ lay
            ways = [count % 100_000 for count in after]   #@ next
    return ways[0]                               #@ end
`,
        js: `
function countFillings(rows, cols) {
  const size = 1 << cols;
  let ways = Array(size).fill(0);
  ways[0] = 1;                                   //@ start
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const bit = 1 << col, beside = 2 << col;
      const after = Array(size).fill(0);
      for (let pattern = 0; pattern < size; pattern++) {
        const count = ways[pattern];
        if (count === 0) continue;
        if (pattern & bit) {                     //@ covered
          after[pattern ^ bit] += count;         //@ covered
        } else {
          if (row + 1 < rows) after[pattern | bit] += count;   //@ upright
          if (col + 1 < cols && !(pattern & beside)) {  //@ flat
            after[pattern | beside] += count;    //@ lay
          }
        }
      }
      ways = after.map((count) => count % 100000);   //@ next
    }
  }
  return ways[0];                                //@ end
}
`,
        java: `
class Solution {
  static int countFillings(int rows, int cols) {
    int size = 1 << cols;
    long[] ways = new long[size];
    ways[0] = 1;                                 //@ start
    for (int row = 0; row < rows; row++) {
      for (int col = 0; col < cols; col++) {
        int bit = 1 << col, beside = 2 << col;
        long[] after = new long[size];
        for (int pattern = 0; pattern < size; pattern++) {
          long count = ways[pattern] % 100000;
          if (count == 0) continue;
          if ((pattern & bit) != 0) {            //@ covered
            after[pattern ^ bit] += count;       //@ covered
          } else {
            if (row + 1 < rows) after[pattern | bit] += count;   //@ upright
            if (col + 1 < cols && (pattern & beside) == 0) {  //@ flat
              after[pattern | beside] += count;  //@ lay
            }
          }
        }
        ways = after;                            //@ next
      }
    }
    return (int) (ways[0] % 100000);         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countFillings(int rows, int cols) {
  int size = 1 << cols;
  vector<long long> ways(size, 0);
  ways[0] = 1;                                   //@ start
  for (int row = 0; row < rows; row++) {
    for (int col = 0; col < cols; col++) {
      int bit = 1 << col, beside = 2 << col;
      vector<long long> after(size, 0);
      for (int pattern = 0; pattern < size; pattern++) {
        long long count = ways[pattern] % 100000;
        if (count == 0) continue;
        if (pattern & bit) {                     //@ covered
          after[pattern ^ bit] += count;         //@ covered
        } else {
          if (row + 1 < rows) after[pattern | bit] += count;   //@ upright
          if (col + 1 < cols && !(pattern & beside)) {  //@ flat
            after[pattern | beside] += count;    //@ lay
          }
        }
      }
      ways = after;                              //@ next
    }
  }
  return ways[0] % 100000;                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts the board in two and multiplies',
      js: `
function countFillings(rows, cols) {
  function count(r) {
    let ways = Array(1 << cols).fill(0);
    ways[0] = 1;
    for (let cell = 0; cell < r * cols; cell++) {
      const bit = 1 << cell % cols, beside = bit << 1, after = Array(1 << cols).fill(0);
      ways.forEach((w, p) => {
        if (p & bit) after[p ^ bit] = (after[p ^ bit] + w) % 100000;
        else {
          after[p | bit] = (after[p | bit] + w) % 100000;
          if (cell % cols + 1 < cols && !(p & beside)) after[p | beside] = (after[p | beside] + w) % 100000;
        }
      });
      ways = after;
    }
    return ways[0];
  }
  if (rows < 4) return count(rows);
  const half = Math.floor(rows / 2) - Math.floor(rows / 2) % 2;
  return count(half) * count(rows - half) % 100000;
}
`,
    },
    {
      name: 'Lets a flat domino run on into the next row',
      js: `
function countFillings(rows, cols) {
  let ways = Array(2 << cols).fill(0);
  ways[0] = 1;
  for (let cell = 0; cell < rows * cols; cell++) {
    const after = Array(2 << cols).fill(0);
    ways.forEach((w, p) => {
      if (w === 0) return;
      const put = (q) => { after[q >> 1] = (after[q >> 1] + w) % 100000; };
      if (p & 1) return put(p);
      if (cell + cols < rows * cols) put(p | 1 << cols);
      if (cell + 1 < rows * cols && !(p & 2)) put(p | 2);
    });
    ways = after;
  }
  return ways[0];
}
`,
    },
    {
      name: 'Counts ways that stick out of the last row',
      js: `
function countFillings(rows, cols) {
  let ways = Array(1 << cols).fill(0);
  ways[0] = 1;
  for (let cell = 0; cell < rows * cols; cell++) {
    const bit = 1 << cell % cols, beside = bit << 1, after = Array(1 << cols).fill(0);
    ways.forEach((w, p) => {
      if (p & bit) after[p ^ bit] = (after[p ^ bit] + w) % 100000;
      else {
        after[p | bit] = (after[p | bit] + w) % 100000;
        if (cell % cols + 1 < cols && !(p & beside)) after[p | beside] = (after[p | beside] + w) % 100000;
      }
    });
    ways = after;
  }
  return ways.reduce((a, b) => (a + b) % 100000, 0);
}
`,
    },
    {
      name: 'Forgets to look whether the next cell is free',
      js: `
function countFillings(rows, cols) {
  let ways = Array(1 << cols).fill(0);
  ways[0] = 1;
  for (let cell = 0; cell < rows * cols; cell++) {
    const bit = 1 << cell % cols, beside = bit << 1, after = Array(1 << cols).fill(0);
    ways.forEach((w, p) => {
      if (p & bit) after[p ^ bit] = (after[p ^ bit] + w) % 100000;
      else {
        after[p | bit] = (after[p | bit] + w) % 100000;
        if (cell % cols + 1 < cols) after[p | beside] = (after[p | beside] + w) % 100000;
      }
    });
    ways = after;
  }
  return ways[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying two parts', text: 'The parts of 4 by 3 have 3 ways each, but the board has 11 and not 9. In 2 of them dominoes lie across the cut. You may multiply only if nothing connects the parts.', wrong: 'Cuts the board in two and multiplies', shows: { rows: 4, cols: 3 } },
    { title: 'Laying a domino around the corner', text: 'If the cells are numbered in one long row, cell 3 and cell 4 of a board with 3 columns look like neighbours. But one ends a row and the other begins the next. Test the column before you lay a domino flat.', wrong: 'Lets a flat domino run on into the next row', shows: { rows: 2, cols: 3 } },
    { title: 'Adding up all patterns at the end', text: 'After the last row only the pattern with zeros is a full board. In all others a domino hangs over the border below.', wrong: 'Counts ways that stick out of the last row', shows: { rows: 2, cols: 2 } },
    { title: 'Covering a cell twice', text: 'The current cell is free, but the next one may be covered by a domino from the row above. Then a flat one has no room.', wrong: 'Forgets to look whether the next cell is free', shows: { rows: 4, cols: 3 } },
  ],
  questions: [
    { q: 'Why do two columns give Fibonacci numbers?', a: 'A board with 2 columns begins either with one flat domino, then one row is done, or with two upright ones, then two rows are done. So the ways for r rows are those for r - 1 and those for r - 2 added: 1, 2, 3, 5, 8.' },
    { q: 'What if the board has more columns than rows?', a: 'Turn it. A board with 5 rows and 100 columns has as many fillings as one with 100 rows and 5 columns, and 2⁵ patterns are fewer than 2¹⁰⁰.' },
    { q: 'What if some cells are missing?', a: 'Treat a hole like a cell that is covered from the start. When you come to it, only patterns count in which nothing lies there yet, and nothing may be laid. The rest of the method stays as it is.' },
    { q: 'Is there a formula?', a: 'Yes, found in 1961 by Kasteleyn and by Temperley and Fisher. It multiplies sums of squared cosines, one for each cell of a quarter of the board. It is exact, but on a computer you need many digits, and it does not work with holes.' },
    { q: 'Can an even board have no filling?', a: 'A full rectangle with an even number of cells always has one: along the even side the dominoes lie one behind the other. But take away two opposite corners of a chess board. Each domino covers a black and a white cell, and now two cells of the same colour are missing.' },
  ],
  related: ['ways-to-climb-the-stairs', 'cheapest-way-to-share-jobs', 'numbers-without-two-ones-side-by-side'],
}
