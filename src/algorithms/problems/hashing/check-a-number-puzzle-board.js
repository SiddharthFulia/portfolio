const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spot = (r, c) => `row ${r}, column ${c}`
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const boxOf = (size, r, c) => Math.floor(r / size) * size + Math.floor(c / size)
const boxCells = (size, b) => range(0, size * size).map((j) => [Math.floor(b / size) * size + Math.floor(j / size), (b % size) * size + (j % size)])
const shown = (board) => board.map((row) => row.map((x) => x || ''))

// A full board without a mistake, for any size of the boxes
const full = (k) => range(0, k * k).map((r) => range(0, k * k).map((c) => ((k * (r % k) + Math.floor(r / k) + c) % (k * k)) + 1))
const near = (n) => Math.max(2, Math.round(Math.sqrt(n)))
function mixed(r, k) {
  const cells = full(k), digits = r.shuffle(range(1, k * k + 1))
  const order = () => r.shuffle(range(0, k)).flatMap((b) => r.shuffle(range(b * k, b * k + k)))
  const rows = order(), cols = order()
  return rows.map((y) => cols.map((x) => digits[cells[y][x] - 1]))
}

export default {
  rank: 191,
  title: 'Check a number puzzle board',
  known: ['Sudoku'],
  also: ['valid sudoku', 'sudoku check', 'is the sudoku board valid'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['hash set', 'matrix'],
  topics: ['hash-tables', 'arrays'],
  about: 'Say whether a half-filled number puzzle already breaks a rule: no number twice in a row, a column or a box.',

  task: [
    'At a puzzle evening the boards are looked at while people are still filling them in. A `board` has n rows of n cells. An empty cell holds 0, all others a number from 1 to n.',
    'The board is cut into n boxes. With n = 4 each box has 2 by 2 cells, with n = 9 it has 3 by 3, with n = 100 it has 10 by 10.',
    'Return `true` if no number stands twice in the same row, in the same column or in the same box, otherwise `false`. Only what is there counts. Whether the empty cells can still be filled is not asked.',
  ],
  call: {
    name: 'keepsTheRules',
    takes: { board: { type: 'int[][]', label: 'Rows of the board', min: 0, max: 100, least: 4, upTo: 100, most: 4 } },
    gives: 'bool',
    valid({ board }) {
      const n = board.length
      if (!Number.isInteger(Math.sqrt(n))) return 'Rows of the board: the number of rows has to be a square, such as 4, 9 or 16.'
      if (board.some((row) => row.length !== n)) return `Rows of the board: each row needs ${n} numbers.`
      if (board.some((row) => row.some((x) => x > n))) return `Rows of the board: no number may be larger than ${n}.`
    },
  },
  examples: [
    { in: { board: [[1, 0, 0, 4], [0, 4, 1, 0], [3, 0, 4, 0], [0, 3, 0, 1]] }, out: false, why: 'The two 3s stand in different rows and different columns, but in the same box, the one at the bottom left.' },
    { in: { board: [[2, 0, 0, 3], [0, 3, 2, 0], [0, 2, 0, 0], [3, 0, 0, 2]] }, out: true, why: 'There are four 2s and three 3s. No two equal ones share a row, a column or a box, and the empty cells do not count.' },
    { in: { board: [[1, 2, 3, 0], [0, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0]] }, out: true, why: 'The last cell of row 0 would need a 4, and its column has one already. So this board can never be finished, but no rule is broken yet.' },
    { in: { board: [[4, 0, 0, 0], [0, 0, 3, 0], [1, 0, 2, 0], [4, 3, 0, 0]] }, out: false, why: 'Column 0 holds a 4 at the top and another one at the bottom.' },
  ],
  limits: [
    { is: '4 to 100 rows, always a square number', so: 'With 100 rows there are 10,000 cells and 50 million pairs of cells. Looking at each cell a few times is enough.' },
    { is: 'As many cells in a row as there are rows', met: ({ board }) => board.length === board[0].length, so: 'The boxes have the square root of n as their side. Do not write a fixed 3 into the code.' },
    { is: 'Each number between 0 and 100', so: '0 is an empty cell and may come as often as it likes. The numbers are small enough to serve as places in a list.' },
  ],
  hints: [
    'Take one single row. How do you notice, without comparing its numbers in pairs, that one of them comes twice?',
    'Columns and boxes are nothing else than other groups of n cells. For a box you need its first row and its first column. How do they follow from its number?',
    'Each cell belongs to exactly three groups. So one walk over the board is enough if every row, every column and every box remembers which numbers it has seen.',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'board' } },
    *steps({ board }) {
      const draw = (say, tone = {}, rows = board) => ({ say, board: { rows: shown(rows), top: [0, 1, 2, 3], left: [0, 1, 2, 3], tone } })
      const two = board.map((row) => [...row])
      two[0][1] = 4
      yield draw('A board of four rows and four columns, half full. Empty cells hold a 0, here they are drawn blank.')
      yield draw('It is cut into four boxes of 2 by 2 cells. This is the first one.', { pair: boxCells(2, 0) })
      yield draw('The three 1s are no problem: no two of them share a row, a column or a box.', { good: [[0, 0], [1, 2], [3, 3]] })
      yield draw('If another 4 stood here, row 0 would hold two of them. That breaks a rule, and so would two in one column.', { bad: [[0, 1], [0, 3]] }, two)
      yield draw('On the real board the two 3s are the trouble. They stand in one box.', { bad: [[2, 0], [3, 1]], pair: [[2, 1], [3, 0]] })
      yield draw('So the answer is false. With no such pair on the whole board it would be true, however many cells are empty.', { bad: [[2, 0], [3, 1]] })
    },
  },
  cases: [
    { name: 'Empty board', in: { board: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] } },
    { name: 'Full and right', in: { board: [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]] } },
    { name: 'Twice at the ends of a row', in: { board: [[0, 0, 0, 0], [2, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0]] } },
    { name: 'Twice in the last box only', in: { board: [[0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0]] } },
    { name: 'Rows and columns right, boxes not', in: { board: [[1, 2, 3, 4], [2, 3, 4, 1], [3, 4, 1, 2], [4, 1, 2, 3]] } },
    { name: 'Two equal ones that touch at a corner', in: { board: [[0, 0, 0, 0], [0, 3, 0, 0], [0, 0, 3, 0], [0, 0, 0, 0]] } },
    { name: 'Side 9, top and bottom of a column', in: { board: [[0, 0, 0, 0, 0, 0, 0, 6, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 6, 0]] } },
    { name: 'Side 9, no rule broken', in: { board: [[5, 0, 0, 0, 1, 0, 0, 0, 8], [0, 8, 0, 6, 0, 0, 2, 0, 0], [0, 0, 1, 0, 0, 8, 0, 5, 0], [0, 5, 0, 0, 8, 0, 0, 0, 1], [9, 0, 0, 3, 0, 5, 0, 0, 2], [8, 0, 0, 0, 2, 0, 0, 9, 0], [0, 2, 0, 8, 0, 0, 5, 0, 0], [0, 0, 8, 0, 5, 0, 0, 1, 0], [1, 0, 0, 0, 0, 2, 8, 0, 6]] } },
    { name: 'Side 9, twice in the middle box', in: { board: [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 7, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 7, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 7, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 7, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0]] } },
  ],
  large: [25, 100],
  random(r, n = 4) {
    const k = near(n), side = k * k, board = mixed(r, k), empty = r.pick([0.15, 0.4, 0.65])
    for (const row of board) for (const c of range(0, side)) if (r.chance(empty)) row[c] = 0
    const y = r.int(0, side - 1), x = r.int(0, side - 1), what = r.int(0, 3)
    if (what === 0) board[y][x] = r.int(1, side)
    if (what === 1) {
      // the same number in the opposite corner of the box, and nowhere else in the two rows and columns
      const y2 = y - (y % k) + ((y + 1) % k), x2 = x - (x % k) + ((x + 1) % k), number = r.int(1, side)
      for (const i of range(0, side)) for (const [a, b] of [[y, i], [y2, i], [i, x], [i, x2]]) if (board[a][b] === number) board[a][b] = 0
      board[y][x] = board[y2][x2] = number
    }
    return { board }
  },
  worst: (n) => ({ board: full(near(n)) }),

  approaches: [
    {
      id: 'compare-all-cells',
      name: 'Compare each number with all later ones',
      time: 'O(n⁴)', space: 'O(1)',
      cost: 'There are n² cells, and each of them meets all cells after it. That is about n⁴ / 2 pairs, 3,240 for a board of side 9, but 50 million for side 100.',
      idea: ['Hold one number and go through all cells that come after it. Only the same number is of interest.', 'If one is found, look whether the two share the row, the column or the box. Two cells are in the same box when their rows and their columns, divided by the side of a box and rounded down, are equal.'],
      right: 'A rule is broken exactly when some pair of equal numbers shares a row, a column or a box. All pairs of cells are looked at, each one once, so such a pair cannot be missed. If the loops run to their end, there is none.',
      use: 'On the usual board of side 9 it is quick enough, and it needs no memory. On larger boards it falls behind fast.',
      views: { board: { type: 'grid', label: 'board' } },
      *steps({ board }) {
        const n = board.length, size = Math.sqrt(n), cells = range(0, n * n).map((i) => [Math.floor(i / n), i % n])
        const names = { top: range(0, n), left: range(0, n) }, done = []
        yield { at: 'begin', say: `Wanted are two equal numbers in one row, column or box. The board has ${n} rows, so a box is ${size} cells wide and ${size} high.`, vars: { n, size }, board: { rows: shown(board), ...names } }
        for (const [i, [r, c]] of cells.entries()) {
          const number = board[r][c]
          if (!number) continue
          const others = cells.slice(i + 1).filter(([y, x]) => board[y][x] === number)
          if (!others.length) yield { at: 'hold', say: `Hold the ${number} at ${spot(r, c)}. No other ${number} comes after it.`, vars: { r, c, number }, board: { rows: shown(board), ...names, tone: { gone: [...done], now: [[r, c]] } } }
          for (const [y, x] of others) {
            const row = y === r, column = x === c, box = boxOf(size, y, x) === boxOf(size, r, c)
            if (row || column || box) {
              yield { at: ['same', 'broken'], say: `The ${number} at ${spot(r, c)} and the one at ${spot(y, x)} share a ${row ? 'row' : column ? 'column' : 'box'}. The answer is false.`, vars: { r, c, number }, board: { rows: shown(board), ...names, tone: { gone: [...done], bad: [[r, c], [y, x]] } } }
              return false
            }
            yield { at: 'same', say: `The ${number} at ${spot(r, c)} has another one at ${spot(y, x)}: other row, other column, other box. That is fine.`, vars: { r, c, number }, board: { rows: shown(board), ...names, tone: { gone: [...done], now: [[r, c]], good: [[y, x]] } } }
          }
          done.push([r, c])
        }
        yield { at: 'fine', say: 'No pair of equal numbers shares a row, a column or a box. The answer is true.', vars: {}, board: { rows: shown(board), ...names, tone: { good: done } } }
        return true
      },
      code: {
        python: `
def keeps_the_rules(board):
    n = len(board)
    size = round(n ** 0.5)                                     #@ begin
    for i in range(n * n):
        r, c = divmod(i, n)
        number = board[r][c]                                   #@ hold
        if number == 0:
            continue
        for j in range(i + 1, n * n):
            y, x = divmod(j, n)
            if board[y][x] == number:                          #@ same
                box = r // size == y // size and c // size == x // size
                if r == y or c == x or box:                    #@ same
                    return False                               #@ broken
    return True                                                #@ fine
`,
        js: `
function keepsTheRules(board) {
  const n = board.length, size = Math.round(Math.sqrt(n));     //@ begin
  const part = (i) => Math.floor(i / size);
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n, number = board[r][c];  //@ hold
    if (number === 0) continue;
    for (let j = i + 1; j < n * n; j++) {
      const y = Math.floor(j / n), x = j % n;
      if (board[y][x] !== number) continue;                    //@ same
      const box = part(r) === part(y) && part(c) === part(x);
      if (r === y || c === x || box) return false;             //@ broken
    }
  }
  return true;                                                 //@ fine
}
`,
        java: `
class Solution {
  static boolean keepsTheRules(int[][] board) {
    int n = board.length, size = (int) Math.round(Math.sqrt(n));  //@ begin
    for (int i = 0; i < n * n; i++) {
      int r = i / n, c = i % n, number = board[r][c];             //@ hold
      if (number == 0) continue;
      for (int j = i + 1; j < n * n; j++) {
        int y = j / n, x = j % n;
        if (board[y][x] != number) continue;                      //@ same
        boolean box = r / size == y / size && c / size == x / size;
        if (r == y || c == x || box) return false;                //@ broken
      }
    }
    return true;                                                  //@ fine
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

bool keepsTheRules(const vector<vector<int>>& board) {
  int n = board.size(), size = lround(sqrt(n));             //@ begin
  for (int i = 0; i < n * n; i++) {
    int r = i / n, c = i % n, number = board[r][c];         //@ hold
    if (number == 0) continue;
    for (int j = i + 1; j < n * n; j++) {
      int y = j / n, x = j % n;
      if (board[y][x] != number) continue;                  //@ same
      bool box = r / size == y / size && c / size == x / size;
      if (r == y || c == x || box) return false;            //@ broken
    }
  }
  return true;                                              //@ fine
}
`,
      },
    },
    {
      id: 'group-by-group',
      name: 'Check each row, column and box on its own',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n rows, n columns and n boxes with n cells each, so every cell is read three times. The set holds the numbers of one group.',
      idea: [
        'Rows, columns and boxes are all the same thing: groups of n cells that may not hold a number twice. One small helper can check any of them.',
        'The helper puts the numbers of a group into a set and says so when one is there already. Then collect the cells of row 0, column 0 and box 0, after that those with number 1, and so on.',
        'The boxes are counted like words on a page, from left to right and then the next line. Box b begins in row `b / size · size` and column `b % size · size`, with the division rounded down.',
      ],
      right: 'Every rule speaks of one group only, and every group is checked once. Inside a group a set notices the second copy of a number at the latest when it is reached, because the first one was put in before. Zeros are never put in, so empty cells cannot count as copies.',
      use: 'Easy to read and to test, because each rule stands in a line of its own.',
      views: { board: { type: 'grid', label: 'board' }, seen: { type: 'set', label: 'seen in this group' } },
      *steps({ board }) {
        const n = board.length, size = Math.sqrt(n), names = { top: range(0, n), left: range(0, n) }
        const repeats = (cells) => {
          const seen = new Set()
          for (const [r, c] of cells) { const x = board[r][c]; if (x && seen.has(x)) return [x, seen]; if (x) seen.add(x) }
          return [0, seen]
        }
        for (let i = 0; i < n; i++) for (const [at, name, cells] of [['row', 'Row', range(0, n).map((c) => [i, c])], ['column', 'Column', range(0, n).map((r) => [r, i])], ['box', 'Box', boxCells(size, i)]]) {
          const [twice, seen] = repeats(cells), kept = cells.filter(([r, c]) => board[r][c])
          if (twice) {
            yield { at: [at, 'twice'], say: `${name} ${i}: here comes a ${twice}, but the set has one already. A rule is broken, the answer is false.`, vars: { n, size, i }, board: { rows: shown(board), ...names, tone: { pair: cells, bad: kept.filter(([r, c]) => board[r][c] === twice) } }, seen: { cells: seen, tone: { bad: [twice] } } }
            return false
          }
          yield {
            at, say: !seen.size ? `${name} ${i} is empty. Nothing can be there twice.` : `${name} ${i} holds ${listed([...seen])}${seen.size > 1 ? ', each of them once' : ' and nothing else'}.${i || name !== 'Row' ? '' : ' Now go on with the other groups, and look for one with a number twice.'}`,
            vars: { n, size, i }, board: { rows: shown(board), ...names, tone: { pair: cells, good: kept } }, seen: { cells: seen, tone: { good: [...seen] } },
          }
        }
        yield { at: 'fine', say: `All ${3 * n} groups are checked, and none holds a number twice. The answer is true.`, vars: { n, size }, board: { rows: shown(board), ...names }, seen: { cells: [] } }
        return true
      },
      code: {
        python: `
def repeats(cells):
    seen = set()
    for number in cells:
        if number in seen:
            return True                                   #@ twice
        if number != 0:
            seen.add(number)
    return False

def keeps_the_rules(board):
    n = len(board)
    size = round(n ** 0.5)
    for i in range(n):
        if repeats(board[i]):                             #@ row
            return False
        if repeats([board[r][i] for r in range(n)]):      #@ column
            return False
        top, left = i // size * size, i % size * size     #@ box
        if repeats([board[top + j // size][left + j % size] for j in range(n)]):  #@ box
            return False
    return True                                           #@ fine
`,
        js: `
function repeats(cells) {
  const seen = new Set();
  for (const number of cells) {
    if (seen.has(number)) return true;                    //@ twice
    if (number !== 0) seen.add(number);
  }
  return false;
}

function keepsTheRules(board) {
  const n = board.length, size = Math.round(Math.sqrt(n));
  for (let i = 0; i < n; i++) {
    if (repeats(board[i])) return false;                  //@ row
    if (repeats(board.map((row) => row[i]))) return false;  //@ column
    const top = Math.floor(i / size) * size, left = (i % size) * size;  //@ box
    const box = [];
    for (let r = top; r < top + size; r++) {
      for (let c = left; c < left + size; c++) box.push(board[r][c]);
    }
    if (repeats(box)) return false;                       //@ box
  }
  return true;                                            //@ fine
}
`,
        java: `
class Solution {
  static boolean repeats(int[] cells) {
    boolean[] seen = new boolean[cells.length + 1];
    for (int number : cells) {
      if (seen[number]) return true;                      //@ twice
      if (number != 0) seen[number] = true;
    }
    return false;
  }

  static boolean keepsTheRules(int[][] board) {
    int n = board.length, size = (int) Math.round(Math.sqrt(n));
    for (int i = 0; i < n; i++) {
      int[] column = new int[n], box = new int[n];
      int top = i / size * size, left = i % size * size;  //@ box
      for (int j = 0; j < n; j++) {
        column[j] = board[j][i];
        box[j] = board[top + j / size][left + j % size];
      }
      if (repeats(board[i])) return false;                //@ row
      if (repeats(column)) return false;                  //@ column
      if (repeats(box)) return false;                     //@ box
    }
    return true;                                          //@ fine
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

bool repeats(const vector<int>& cells) {
  vector<bool> seen(cells.size() + 1, false);
  for (int number : cells) {
    if (seen[number]) return true;                        //@ twice
    if (number != 0) seen[number] = true;
  }
  return false;
}

bool keepsTheRules(const vector<vector<int>>& board) {
  int n = board.size(), size = lround(sqrt(n));
  for (int i = 0; i < n; i++) {
    vector<int> column(n), box(n);
    int top = i / size * size, left = i % size * size;    //@ box
    for (int j = 0; j < n; j++) {
      column[j] = board[j][i];
      box[j] = board[top + j / size][left + j % size];
    }
    if (repeats(board[i])) return false;                  //@ row
    if (repeats(column)) return false;                    //@ column
    if (repeats(box)) return false;                       //@ box
  }
  return true;                                            //@ fine
}
`,
      },
    },
    {
      id: 'one-walk',
      name: 'One walk, three notes for each number',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'Each cell is read once, with three lookups and three notes. The three tables have n lines with n + 1 fields each.',
      idea: [
        'Each cell belongs to one row, one column and one box. So let all rows, columns and boxes keep a table of the numbers they have seen, and walk over the board just once.',
        'At each number ask its row, its column and its box. If one of them has seen it, the answer is `false`. Otherwise all three write it down.',
        'The number of the box follows from the place: `r / size · size + c / size`, with both divisions rounded down.',
      ],
      right: 'Suppose two equal numbers share a group. The walk comes to one of them first, and that group writes it down. When it comes to the second one, the same group is asked and says yes. The other way round, a group says yes only if a number stands in it for the second time.',
      use: 'The best way when the board changes: with the tables at hand, one new number costs three lookups. A program that solves such puzzles keeps the same tables.',
      views: { board: { type: 'grid', label: 'board' }, seen: { type: 'grid', label: 'numbers seen by each row, column and box' } },
      *steps({ board }) {
        const n = board.length, size = Math.sqrt(n), names = { top: range(0, n), left: range(0, n) }, done = []
        const seen = [range(0, n).map(() => []), range(0, n).map(() => []), range(0, n).map(() => [])]
        const tables = (tone = {}) => ({ rows: seen.map((line) => line.map((list) => [...list].sort((a, b) => a - b).join(' '))), top: range(0, n), left: ['row', 'col', 'box'], tone })
        yield { at: 'begin', say: `Wanted is a number that some row, column or box sees twice. Nothing has been read, so none of the ${n} rows, ${n} columns and ${n} boxes has seen any.`, vars: { n, size }, board: { rows: shown(board), ...names }, seen: tables() }
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
          const number = board[r][c]
          if (!number) continue
          const box = boxOf(size, r, c), places = [r, c, box], no = [0, 1, 2].filter((k) => seen[k][places[k]].includes(number)), vars = { r, c, box, number }
          if (no.length) {
            yield { at: ['number', 'broken'], say: `${number} at ${spot(r, c)}, box ${box}. ${['Row', 'Column', 'Box'][no[0]]} ${places[no[0]]} has seen a ${number} before. The answer is false.`, vars, board: { rows: shown(board), ...names, tone: { kept: [...done], bad: [[r, c]] } }, seen: tables({ bad: no.map((k) => [k, places[k]]) }) }
            return false
          }
          places.forEach((i, k) => seen[k][i].push(number))
          done.push([r, c])
          yield { at: ['number', 'note'], say: `${number} at ${spot(r, c)}, box ${box}. It is new to all three, so row ${r}, column ${c} and box ${box} write it down.`, vars, board: { rows: shown(board), ...names, tone: { kept: done.slice(0, -1), now: [[r, c]] } }, seen: tables({ now: places.map((i, k) => [k, i]) }) }
        }
        yield { at: 'fine', say: 'The walk is over and no number was known anywhere. The answer is true.', vars: {}, board: { rows: shown(board), ...names, tone: { good: done } }, seen: tables() }
        return true
      },
      code: {
        python: `
def keeps_the_rules(board):
    n = len(board)
    size = round(n ** 0.5)
    rows = [[False] * (n + 1) for _ in range(n)]              #@ begin
    cols = [[False] * (n + 1) for _ in range(n)]              #@ begin
    boxes = [[False] * (n + 1) for _ in range(n)]             #@ begin
    for r in range(n):
        for c in range(n):
            number = board[r][c]
            if number == 0:
                continue
            box = r // size * size + c // size                #@ number
            if rows[r][number] or cols[c][number] or boxes[box][number]:  #@ number
                return False                                  #@ broken
            rows[r][number] = cols[c][number] = boxes[box][number] = True  #@ note
    return True                                               #@ fine
`,
        js: `
function keepsTheRules(board) {
  const n = board.length, size = Math.round(Math.sqrt(n));
  const table = () => Array.from({ length: n }, () => Array(n + 1).fill(false));
  const rows = table(), cols = table(), boxes = table();                    //@ begin
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const number = board[r][c];
      if (number === 0) continue;
      const box = Math.floor(r / size) * size + Math.floor(c / size);       //@ number
      if (rows[r][number] || cols[c][number] || boxes[box][number]) {       //@ number
        return false;                                                       //@ broken
      }
      rows[r][number] = cols[c][number] = boxes[box][number] = true;        //@ note
    }
  }
  return true;                                                              //@ fine
}
`,
        java: `
class Solution {
  static boolean keepsTheRules(int[][] board) {
    int n = board.length, size = (int) Math.round(Math.sqrt(n));
    boolean[][] rows = new boolean[n][n + 1];                               //@ begin
    boolean[][] cols = new boolean[n][n + 1];                               //@ begin
    boolean[][] boxes = new boolean[n][n + 1];                              //@ begin
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        int number = board[r][c];
        if (number == 0) continue;
        int box = r / size * size + c / size;                               //@ number
        if (rows[r][number] || cols[c][number] || boxes[box][number]) {     //@ number
          return false;                                                     //@ broken
        }
        rows[r][number] = cols[c][number] = boxes[box][number] = true;      //@ note
      }
    }
    return true;                                                            //@ fine
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

bool keepsTheRules(const vector<vector<int>>& board) {
  int n = board.size(), size = lround(sqrt(n));
  vector<vector<bool>> rows(n, vector<bool>(n + 1, false));                 //@ begin
  vector<vector<bool>> cols = rows, boxes = rows;                           //@ begin
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) {
      int number = board[r][c];
      if (number == 0) continue;
      int box = r / size * size + c / size;                                 //@ number
      if (rows[r][number] || cols[c][number] || boxes[box][number]) {       //@ number
        return false;                                                       //@ broken
      }
      rows[r][number] = cols[c][number] = boxes[box][number] = true;        //@ note
    }
  }
  return true;                                                              //@ fine
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Checks rows and columns, but not the boxes',
      js: `
function keepsTheRules(board) {
  const once = (cells) => { const all = cells.filter((x) => x); return new Set(all).size === all.length; };
  return board.every(once) && board.every((_, c) => once(board.map((row) => row[c])));
}
`,
    },
    {
      name: 'Counts the empty cells as a number too',
      js: `
function keepsTheRules(board) {
  const n = board.length, size = Math.sqrt(n), seen = new Set();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = board[r][c], b = Math.floor(r / size) * size + Math.floor(c / size);
    for (const key of ['r' + r + ' ' + x, 'c' + c + ' ' + x, 'b' + b + ' ' + x]) {
      if (seen.has(key)) return false;
      seen.add(key);
    }
  }
  return true;
}
`,
    },
    {
      name: 'Gives two different boxes the same number',
      js: `
function keepsTheRules(board) {
  const n = board.length, size = Math.sqrt(n), seen = new Set();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = board[r][c], b = Math.floor(r / size) + Math.floor(c / size);
    if (!x) continue;
    for (const key of ['r' + r + ' ' + x, 'c' + c + ' ' + x, 'b' + b + ' ' + x]) {
      if (seen.has(key)) return false;
      seen.add(key);
    }
  }
  return true;
}
`,
    },
    {
      name: 'Takes boxes of 3 by 3 on every board',
      js: `
function keepsTheRules(board) {
  const n = board.length, seen = new Set();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = board[r][c], b = Math.floor(r / 3) + ',' + Math.floor(c / 3);
    if (!x) continue;
    for (const key of ['r' + r + ' ' + x, 'c' + c + ' ' + x, 'b' + b + ' ' + x]) {
      if (seen.has(key)) return false;
      seen.add(key);
    }
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the boxes', text: 'All rows and all columns can be right while a box holds a number twice. Two cells of a box that touch only at a corner share neither row nor column.', wrong: 'Checks rows and columns, but not the boxes', shows: { board: [[0, 0, 2, 0], [0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0]] } },
    { title: 'Treating the empty cell as a number', text: 'A 0 means that nothing is there. If it goes into the set as well, every row with two empty cells looks broken.', wrong: 'Counts the empty cells as a number too', shows: { board: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] } },
    { title: 'Adding the two parts of the box number', text: '`r / size + c / size` gives 1 for the box at the top right and also for the one at the bottom left. Multiply the first part by `size`, then each box has a number of its own.', wrong: 'Gives two different boxes the same number', shows: { board: [[0, 0, 4, 0], [0, 0, 0, 0], [0, 4, 0, 0], [0, 0, 0, 0]] } },
    { title: 'A fixed 3 in the code', text: 'The boxes are 3 by 3 only on a board of side 9. Work the side of a box out from the number of rows.', wrong: 'Takes boxes of 3 by 3 on every board', shows: { board: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0]] } },
  ],
  questions: [
    { q: 'Does true mean that the puzzle can be solved?', a: 'No. It only means that no rule is broken so far. The third sample is such a board: everything on it is allowed, and still one cell has no number left. To know for sure you have to try to fill it.' },
    { q: 'Is the quick way worth it on a board of side 9?', a: 'Hardly. 81 cells make 3,240 pairs, that is done in no time. It pays off when a program checks a board again after every single number, or when the boards get larger.' },
    { q: 'How do I find the box of a cell?', a: 'Divide the row and the column by the side of a box and round both down. That tells you which box it is counted from the top and from the left. Row part times side plus column part turns the two into one number.' },
    { q: 'Can I use bits instead of a table?', a: 'Yes, as long as a number has enough of them. For side 9 one whole number for each row, column and box is enough, with bit x set when x was seen. Side 100 does not fit into 64 bits.' },
  ],
  related: ['fill-a-number-puzzle', 'does-a-value-occur-twice', 'place-n-queens'],
}
