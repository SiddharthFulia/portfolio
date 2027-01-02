const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const OFTEN = [, , 'twice', ...['three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].map((x) => `${x} times`)]
const spot = (r, c) => `row ${r}, column ${c}`
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const boxOf = (size, r, c) => size * Math.floor(r / size) + Math.floor(c / size)
const read = (board) => board.map((row) => [...row].map((x) => (x === '.' ? 0 : Number(x))))
const write = (cells) => cells.map((row) => row.map((x) => x || '.').join(''))
const emptyOf = (cells) => cells.flatMap((row, r) => row.flatMap((x, c) => (x ? [] : [[r, c]])))
// Where a digit already stands that must not be repeated: in the row, the column or the box
const seenBy = (cells, r, c, digit) => {
  const n = cells.length, size = Math.sqrt(n), top = r - (r % size), left = c - (c % size)
  if (cells[r].includes(digit)) return 'row'
  if (cells.some((row) => row[c] === digit)) return 'column'
  return range(0, n).some((i) => cells[top + Math.floor(i / size)][left + (i % size)] === digit) ? 'box' : ''
}
const refused = (cells, r, c, digits) => ['row', 'column', 'box'].flatMap((where) => {
  const some = digits.filter((d) => seenBy(cells, r, c, d) === where)
  return some.length ? [`${listed(some)} in its ${where}`] : []
})
const reason = (list) => listed(list.map((x, i) => (i ? x : x.replace(' in ', / and /.test(x) ? ' are in ' : ' is in ')))).replace(/^./, (x) => x.toUpperCase())

// How many ways there are to fill a board (2 stands for more than one), and the first of them.
// The cell with the fewest digits left comes first; tries is the number of digits it may write.
function solve(start, tries = 20000) {
  const cells = start.map((row) => [...row]), n = cells.length, size = Math.sqrt(n), empty = emptyOf(cells)
  const rows = Array(n).fill(0), cols = Array(n).fill(0), boxes = Array(n).fill(0)
  const flip = (r, c, bit) => { rows[r] ^= bit; cols[c] ^= bit; boxes[boxOf(size, r, c)] ^= bit }
  cells.forEach((row, r) => row.forEach((x, c) => x && flip(r, c, 1 << x)))
  let ways = 0, first = null
  const go = () => {
    let best = null
    for (const [r, c] of empty) if (!cells[r][c]) {
      const taken = rows[r] | cols[c] | boxes[boxOf(size, r, c)]
      let left = n
      for (let bits = taken; bits; bits &= bits - 1) left--
      if (!best || left < best.left) best = { r, c, left, taken }
    }
    if (!best) { ways++; first ??= cells.map((row) => [...row]); return }
    const { r, c, taken } = best
    for (let d = 1; d <= n; d++) if (!(taken >> d & 1) && ways < 2 && tries-- > 0) { cells[r][c] = d; flip(r, c, 1 << d); go(); cells[r][c] = 0; flip(r, c, 1 << d) }
  }
  go()
  return { ways, first, late: tries <= 0 }
}
// Exchanging digits, rows and columns turns a puzzle into another one that is just as good
function mixed(r, cells) {
  const n = cells.length, size = Math.sqrt(n), digits = [0, ...r.shuffle(range(1, n + 1))]
  const order = () => r.shuffle(range(0, size)).flatMap((k) => r.shuffle(range(k * size, k * size + size)))
  const rows = order(), cols = order()
  return rows.map((y) => cols.map((x) => digits[cells[y][x]]))
}
// A full small board, emptied cell by cell as long as one solution is left
function small(r, holes) {
  const cells = mixed(r, read(r.pick([['1234', '3412', '2143', '4321'], ['1234', '3412', '2341', '4123']])))
  for (const at of r.shuffle(range(0, 16))) {
    if (emptyOf(cells).length === holes) break
    const y = at >> 2, x = at & 3, digit = cells[y][x]
    cells[y][x] = 0
    if (solve(cells).ways > 1) cells[y][x] = digit
  }
  return write(cells)
}
// 55 empty cells, and wrong tries even for the best way. With fewer holes some digits are given back.
const HARD = ['.4.2.5...', '..8.9.4..', '..7...58.', '...1.286.', '6........', '.8236...9', '.5...1...', '........3', '..4.3.29.']
function large(r, holes) {
  const cells = mixed(r, read(HARD)), full = solve(cells).first
  for (const [y, x] of r.shuffle(emptyOf(cells)).slice(holes)) cells[y][x] = full[y][x]
  return write(cells)
}

export default {
  rank: 80,
  title: 'Fill in a number puzzle',
  known: ['Sudoku'],
  also: ['sudoku solver', 'solve a sudoku'],
  level: 'hard',
  sections: ['matrices'],
  tags: ['backtracking', 'matrix', 'bitmask'],
  topics: ['graph-traversal'],
  about: 'Fill the empty cells of a number puzzle so that no row, column or box holds a digit twice.',

  task: [
    'On the back page of a school paper there is a number puzzle. The small `board` has 4 rows of 4 cells, the large one 9 rows of 9. Some cells hold a digit already, an empty cell is written as a dot.',
    'The board is cut into boxes: 2 by 2 cells on the small board, 3 by 3 on the large one. Fill the empty cells so that every row, every column and every box holds each digit exactly once. The digits are 1 to 4 on the small board and 1 to 9 on the large one.',
    'Every puzzle has exactly one solution. Return the full board, one text of digits for each row.',
  ],
  call: {
    name: 'fillPuzzle',
    takes: { board: { type: 'string[]', label: 'Rows of the board', least: 4, upTo: 9, most: 4 } },
    gives: 'string[]',
    valid({ board }) {
      const n = board.length
      if (n !== 4 && n !== 9) return 'Rows of the board: 4 or 9 rows are needed.'
      if (board.some((row) => !(n === 4 ? /^[1-4.]{4}$/ : /^[1-9.]{9}$/).test(row))) return `Rows of the board: each row needs ${n} signs, digits from 1 to ${n} or dots.`
      const cells = read(board)
      for (const r of range(0, n)) for (const c of range(0, n)) {
        const digit = cells[r][c]
        if (!digit) continue
        cells[r][c] = 0
        const where = seenBy(cells, r, c, digit)
        cells[r][c] = digit
        if (where) return `Rows of the board: the ${digit} at ${spot(r, c)} is in its ${where} twice.`
      }
      const { ways, late } = solve(cells)
      if (ways > 1) return 'Rows of the board: this puzzle has more than one solution. Give a few more digits.'
      if (!ways) return late ? 'Rows of the board: it takes too long to check this puzzle.' : 'Rows of the board: this puzzle has no solution.'
    },
  },
  examples: [
    { in: { board: ['4...', '..43', '.421', '2..4'] }, out: ['4312', '1243', '3421', '2134'], why: 'At row 0, column 1 the digits 1, 2 and 3 all seem to fit. Only the 3 leads to a full board.' },
    { in: { board: ['1..4', '.413', '4...', '..42'] }, out: ['1324', '2413', '4231', '3142'], why: 'Eight cells are empty here too. Each of the four boxes ends up with 1, 2, 3 and 4.' },
    { in: { board: ['4123', '32.4', '2341', '1432'] }, out: ['4123', '3214', '2341', '1432'], why: 'Only one cell is empty. Its row holds 2, 3 and 4, so it gets the 1.' },
  ],
  limits: [
    { is: '4 rows of 4 cells or 9 rows of 9', so: 'With 55 empty cells on the large board there are 9 · 9 · … ways to fill them, a number with 53 digits. Trying all is out of the question.' },
    { is: 'Exactly one solution', so: 'As soon as the board is full and no rule is broken, you are done. There is no need to search on.' },
  ],
  hints: [
    'Take one empty cell. Which digits are ruled out by its row, its column and its box?',
    'If several digits are left, you cannot know which one is right. Try one and go on. What do you have to do when a later cell has no digit left?',
    'You may choose the order of the cells. With which cell do you risk the fewest wrong tries?',
  ],
  asks: {
    views: { board: { type: 'grid', look: 'map', label: 'board' } },
    *steps({ board }) {
      const cells = read(board), full = solve(cells).first
      const draw = (say, rows, tone) => ({ say, board: { rows: rows.map((row) => row.map((x) => x || '')), tone } })
      yield draw('The board has 4 rows and 4 columns. Eight cells hold a digit, eight are empty.', cells, { now: emptyOf(cells) })
      yield draw('Each row and each column has to hold 1, 2, 3 and 4. Row 2 still needs a 3.', cells, { now: range(0, 4).map((c) => [2, c]) })
      yield draw('The four squares of 2 by 2 cells are the boxes. Each box needs 1, 2, 3 and 4 as well.', cells, { now: [[0, 0], [0, 1], [1, 0], [1, 1]] })
      const wrong = cells.map((row) => [...row])
      wrong[0][2] = 3
      yield draw('So a 3 cannot stand here: its row allows it, but the box holds a 3 already.', wrong, { bad: [[0, 2], [1, 3]] })
      yield draw('This is the only way to fill the board. Return its four rows.', full, { good: emptyOf(cells) })
    },
  },
  hidden: [
    { name: 'Nothing is empty', in: { board: ['1234', '3412', '2143', '4321'] }, breaks: 'Code that gives back nothing when there is no empty field to begin with.' },
    { name: 'Row 0 is empty', in: { board: ['....', '1423', '..3.', '.314'] }, breaks: 'Code that takes the first digit that fits and never goes back.', catches: ['Takes the first digit that fits and never goes back', 'Tests rows and columns, but not the boxes', 'Goes back without emptying the cell'] },
    { name: 'Two wrong tries before the right one', in: { board: ['4.3.', '1324', '....', '.4.3'] }, breaks: 'Code that tests rows and columns, but not the boxes.', catches: ['Takes the first digit that fits and never goes back', 'Tests rows and columns, but not the boxes', 'Goes back without emptying the cell'] },
    { name: 'A wrong digit in the first cell', in: { board: ['.1..', '2314', '....', '.423'] }, breaks: 'Code that goes back without emptying the cell.', catches: ['Takes the first digit that fits and never goes back', 'Tests rows and columns, but not the boxes', 'Goes back without emptying the cell'] },
    { name: 'A large board, three cells empty', in: { board: ['534678912', '672195348', '198342567', '8597.1423', '426853791', '713924.56', '961537284', '28741963.', '345286179'] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Random, size 55', size: 55, make: 'random', breaks: 'Ways that are right but too slow. “Fill everything, then check” runs out of time here.', catches: ['fill-then-check', 'Takes the first digit that fits and never goes back', 'Tests rows and columns, but not the boxes', 'Goes back without emptying the cell'] },
  ],
  random: (r, n) => ({ board: n ? large(r, n) : small(r, r.int(2, 7)) }),

  approaches: [
    {
      id: 'fill-then-check',
      name: 'Fill everything, then check',
      time: 'O(n² · nᵏ)', space: 'O(n²)',
      cost: 'n is the number of rows and k the number of empty cells. Each empty cell can take n digits, which makes nᵏ ways to fill the board. Checking one of them reads all n² cells.',
      idea: [
        'Collect the empty cells. Write a digit into the first one, a digit into the second one and so on, until the board is full.',
        'Now check it: put each row, each column and each box into a set. If a set is smaller than n, a digit was there twice. Then change the last cell, and later the ones before it, until everything is right.',
      ],
      right: 'Every way to fill the board is tried, so the solution is among them. The check asks exactly what the rules ask: n cells hold all digits once if no digit is there twice.',
      use: 'For boards with a handful of empty cells, and to test the faster ways. With 12 empty cells on the small board there are over 16 million fillings.',
      views: { board: { type: 'grid', look: 'map', label: 'one of the fillings' } },
      *steps({ board }) {
        const cells = read(board), n = cells.length, size = Math.sqrt(n), empty = emptyOf(cells), total = n ** empty.length
        const show = (tone, rows = cells) => ({ board: { rows: rows.map((row) => row.map((x) => x || '')), tone } })
        yield { at: 'start', say: empty.length ? `${empty.length} ${empty.length === 1 ? 'cell is' : 'cells are'} empty. With ${n} digits for each there ${total === 1 ? 'is' : 'are'} ${total.toLocaleString('en-US')} ways to fill the board.` : 'No cell is empty, so there is only one board to check.', vars: { empty: empty.length }, ...show({ now: empty }) }
        const put = (x) => { for (let i = empty.length - 1; i >= 0; i--) { cells[empty[i][0]][empty[i][1]] = 1 + (x % n); x = Math.floor(x / n) } }
        // The first rule that is broken, as a text, and the cells with the digit that stands there too often
        const broken = () => {
          for (const i of range(0, n)) for (const [name, at] of [[`row ${i}`, (j) => [i, j]], [`column ${i}`, (j) => [j, i]], [`the box of ${spot(size * Math.floor(i / size), size * (i % size))}`, (j) => [size * Math.floor(i / size) + Math.floor(j / size), size * (i % size) + (j % size)]]]) {
            for (const d of range(1, n + 1)) { const spots = range(0, n).map(at).filter(([r, c]) => cells[r][c] === d); if (spots.length > 1) return { say: `${name} holds ${d} ${OFTEN[spots.length]}`, spots } }
          }
          return null
        }
        for (let x = 0; x < total; x++) {
          put(x)
          let fault = broken()
          if (fault && x > 1) {
            // Skip ahead to the last filling before the solution
            const from = x
            while (fault) { put(++x); const next = broken(); if (!next) { put(--x); break } fault = next }
            const many = x - from + 1
            yield { at: ['write', 'check'], say: `${many === 1 ? 'The next filling breaks a rule too' : `The next ${many.toLocaleString('en-US')} fillings all break a rule`}. In number ${(x + 1).toLocaleString('en-US')}, ${fault.say}.`, vars: { filling: x + 1 }, ...show({ kept: empty, bad: fault.spots }) }
            continue
          }
          if (fault) { yield { at: ['write', 'check'], say: `Filling ${x + 1}: ${fault.say}. ${x ? 'That is wrong as well.' : 'Change the last cell and check again.'}`, vars: { filling: x + 1 }, ...show({ kept: empty, bad: fault.spots }) }; continue }
          yield { at: ['check', 'done'], say: `${empty.length ? `Filling ${(x + 1).toLocaleString('en-US')}: n` : 'N'}o row, no column and no box holds a digit twice. This is the solution.`, vars: { filling: x + 1 }, ...show({ good: empty.length ? empty : range(0, n * n).map((i) => [Math.floor(i / n), i % n]) }) }
          return write(cells)
        }
      },
      code: {
        python: `
def fill_puzzle(board):
    n = len(board)
    size = 2 if n == 4 else 3
    cells = [list(row) for row in board]
    empty = [(r, c) for r in range(n) for c in range(n) if cells[r][c] == "."]

    def is_right():
        for i in range(n):
            top, left = size * (i // size), size * (i % size)
            row = {cells[i][j] for j in range(n)}
            col = {cells[j][i] for j in range(n)}
            box = {cells[top + j // size][left + j % size] for j in range(n)}
            if min(len(row), len(col), len(box)) < n:     #@ check
                return False
        return True                                       #@ done

    def fill(k):
        if k == len(empty):
            return is_right()
        r, c = empty[k]
        for digit in range(1, n + 1):
            cells[r][c] = str(digit)                      #@ write
            if fill(k + 1):
                return True
        return False

    fill(0)                                               #@ start
    return ["".join(row) for row in cells]
`,
        js: `
function fillPuzzle(board) {
  const n = board.length, size = Math.sqrt(n);
  const cells = board.map((row) => [...row]);
  const empty = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (cells[r][c] === ".") empty.push([r, c]);
  }

  function isRight() {
    for (let i = 0; i < n; i++) {
      const top = size * Math.floor(i / size), left = size * (i % size);
      const row = new Set(), col = new Set(), box = new Set();
      for (let j = 0; j < n; j++) {
        row.add(cells[i][j]);
        col.add(cells[j][i]);
        box.add(cells[top + Math.floor(j / size)][left + j % size]);
      }
      if (row.size < n || col.size < n || box.size < n) return false;   //@ check
    }
    return true;                                          //@ done
  }

  function fill(k) {
    if (k === empty.length) return isRight();
    const [r, c] = empty[k];
    for (let digit = 1; digit <= n; digit++) {
      cells[r][c] = String(digit);                        //@ write
      if (fill(k + 1)) return true;
    }
    return false;
  }

  fill(0);                                                //@ start
  return cells.map((row) => row.join(""));
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] fillPuzzle(String[] board) {
    int n = board.length;
    char[][] cells = new char[n][];
    List<int[]> empty = new ArrayList<>();
    for (int r = 0; r < n; r++) {
      cells[r] = board[r].toCharArray();
      for (int c = 0; c < n; c++) if (cells[r][c] == '.') empty.add(new int[]{r, c});
    }
    fill(cells, empty, 0);                                //@ start
    String[] full = new String[n];
    for (int r = 0; r < n; r++) full[r] = new String(cells[r]);
    return full;
  }

  static boolean isRight(char[][] cells) {
    int n = cells.length, size = n == 4 ? 2 : 3;
    for (int i = 0; i < n; i++) {
      int top = size * (i / size), left = size * (i % size);
      Set<Character> row = new HashSet<>(), col = new HashSet<>(), box = new HashSet<>();
      for (int j = 0; j < n; j++) {
        row.add(cells[i][j]);
        col.add(cells[j][i]);
        box.add(cells[top + j / size][left + j % size]);
      }
      if (row.size() < n || col.size() < n || box.size() < n) return false;   //@ check
    }
    return true;                                          //@ done
  }

  static boolean fill(char[][] cells, List<int[]> empty, int k) {
    if (k == empty.size()) return isRight(cells);
    int r = empty.get(k)[0], c = empty.get(k)[1];
    for (int digit = 1; digit <= cells.length; digit++) {
      cells[r][c] = (char) ('0' + digit);                 //@ write
      if (fill(cells, empty, k + 1)) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

bool isRight(const vector<string>& cells) {
  int n = cells.size(), size = n == 4 ? 2 : 3;
  for (int i = 0; i < n; i++) {
    int top = size * (i / size), left = size * (i % size);
    set<char> row, col, box;
    for (int j = 0; j < n; j++) {
      row.insert(cells[i][j]);
      col.insert(cells[j][i]);
      box.insert(cells[top + j / size][left + j % size]);
    }
    size_t all = n;
    if (row.size() < all || col.size() < all || box.size() < all) return false;   //@ check
  }
  return true;                                            //@ done
}

bool fill(vector<string>& cells, const vector<pair<int, int>>& empty, size_t k) {
  if (k == empty.size()) return isRight(cells);
  auto [r, c] = empty[k];
  for (int digit = 1; digit <= (int)cells.size(); digit++) {
    cells[r][c] = '0' + digit;                            //@ write
    if (fill(cells, empty, k + 1)) return true;
  }
  return false;
}

vector<string> fillPuzzle(const vector<string>& board) {
  vector<string> cells = board;
  vector<pair<int, int>> empty;
  for (int r = 0; r < (int)cells.size(); r++) {
    for (int c = 0; c < (int)cells.size(); c++) {
      if (cells[r][c] == '.') empty.push_back({r, c});
    }
  }
  fill(cells, empty, 0);                                  //@ start
  return cells;
}
`,
      },
    },
    {
      id: 'write-what-fits',
      name: 'Write only what fits, take it back',
      time: 'O(n · nᵏ)', space: 'O(n² + k)',
      cost: 'The bound still counts nᵏ ways for k empty cells, with n steps to test a digit. But a digit that breaks a rule ends all ways behind it at once, so only a tiny part of them is ever met.',
      idea: [
        'Go through the cells row by row. In an empty cell try the digits from 1 upwards. A digit that is already in the row, the column or the box is skipped. The first one that fits is written, and you go on with the next empty cell.',
        'If no digit fits, an earlier one must be wrong. Go back to the cell filled last, empty it, and try its next digit.',
      ],
      right: 'A digit is skipped only if it breaks a rule with digits that are already there, and more digits would not mend that. All other ways are tried. So the solution cannot be missed, and a board that is full breaks no rule, since each digit was tested before it was written.',
      use: 'The usual first solution. It is short and solves most puzzles at once. Some puzzles are made so that the right digits come last, and then it can take very long.',
      views: { board: { type: 'grid', look: 'map', label: 'board' } },
      *steps({ board }) {
        const cells = read(board), n = cells.length, empty = emptyOf(cells)
        const draw = (at, say, tone, k) => ({ at, say, vars: k === undefined ? {} : { r: empty[k][0], c: empty[k][1] }, board: { rows: cells.map((row) => row.map((x) => x || '')), tone: { kept: empty.slice(0, k ?? empty.length), ...tone } } })
        yield draw('start', empty.length ? 'Take the empty cells row by row, and write the smallest digit that fits.' : 'Go through the cells row by row. None of them is empty.', { kept: [], now: empty })
        function* go(k) {
          if (k === empty.length) { yield draw('done', 'The board is full, and each digit was tested before it was written. This is the solution.', { kept: [], good: empty }); return true }
          const [r, c] = empty[k]
          let skipped = [], tried = false
          for (const digit of range(1, n + 1)) {
            if (seenBy(cells, r, c, digit)) { skipped.push(digit); continue }
            const why = skipped.length ? `${reason(refused(cells, r, c, skipped))}. ` : ''
            cells[r][c] = digit
            yield draw(['test', 'write'], `${tried ? `At ${spot(r, c)} the ${digit} fits. Write it instead.` : `${spot(r, c).replace('r', 'R')} is empty. ${why}${digit} fits, so write it.`}`, { now: [[r, c]] }, k)
            if (yield* go(k + 1)) return true
            cells[r][c] = 0
            yield draw('back', `The ${digit} at ${spot(r, c)} led nowhere. Take it out and try a larger digit.`, { bad: [[r, c]] }, k)
            tried = true
          }
          yield draw(['test', 'stuck'], `${spot(r, c).replace('r', 'R')}: ${skipped.length ? `${reason(refused(cells, r, c, skipped)).replace(/^./, (x) => x.toLowerCase())}. ` : ''}No digit is left, so go back to the cell filled before.`, { bad: [[r, c]] }, k)
          return false
        }
        yield* go(0)
        return write(cells)
      },
      code: {
        python: `
def fill_puzzle(board):
    n = len(board)
    size = 2 if n == 4 else 3
    cells = [list(row) for row in board]

    def fits(r, c, digit):
        if digit in cells[r] or any(row[c] == digit for row in cells):
            return False
        top, left = r - r % size, c - c % size
        return all(digit not in row[left:left + size] for row in cells[top:top + size])

    def solve(place):
        if place == n * n:
            return True                                   #@ done
        r, c = divmod(place, n)
        if cells[r][c] != ".":
            return solve(place + 1)
        for number in range(1, n + 1):
            digit = str(number)
            if not fits(r, c, digit):                     #@ test
                continue
            cells[r][c] = digit                           #@ write
            if solve(place + 1):
                return True
            cells[r][c] = "."                             #@ back
        return False                                      #@ stuck

    solve(0)                                              #@ start
    return ["".join(row) for row in cells]
`,
        js: `
function fillPuzzle(board) {
  const n = board.length, size = Math.sqrt(n);
  const cells = board.map((row) => [...row]);

  function fits(r, c, digit) {
    const top = r - r % size, left = c - c % size;
    for (let i = 0; i < n; i++) {
      if (cells[r][i] === digit || cells[i][c] === digit) return false;
      if (cells[top + Math.floor(i / size)][left + i % size] === digit) return false;
    }
    return true;
  }

  function solve(place) {
    if (place === n * n) return true;                     //@ done
    const r = Math.floor(place / n), c = place % n;
    if (cells[r][c] !== ".") return solve(place + 1);
    for (let number = 1; number <= n; number++) {
      const digit = String(number);
      if (!fits(r, c, digit)) continue;                   //@ test
      cells[r][c] = digit;                                //@ write
      if (solve(place + 1)) return true;
      cells[r][c] = ".";                                  //@ back
    }
    return false;                                         //@ stuck
  }

  solve(0);                                               //@ start
  return cells.map((row) => row.join(""));
}
`,
        java: `
class Solution {
  static String[] fillPuzzle(String[] board) {
    int n = board.length;
    char[][] cells = new char[n][];
    for (int r = 0; r < n; r++) cells[r] = board[r].toCharArray();
    solve(cells, 0);                                      //@ start
    String[] full = new String[n];
    for (int r = 0; r < n; r++) full[r] = new String(cells[r]);
    return full;
  }

  static boolean fits(char[][] cells, int r, int c, char digit) {
    int n = cells.length, size = n == 4 ? 2 : 3;
    int top = r - r % size, left = c - c % size;
    for (int i = 0; i < n; i++) {
      if (cells[r][i] == digit || cells[i][c] == digit) return false;
      if (cells[top + i / size][left + i % size] == digit) return false;
    }
    return true;
  }

  static boolean solve(char[][] cells, int place) {
    int n = cells.length;
    if (place == n * n) return true;                      //@ done
    int r = place / n, c = place % n;
    if (cells[r][c] != '.') return solve(cells, place + 1);
    for (int number = 1; number <= n; number++) {
      char digit = (char) ('0' + number);
      if (!fits(cells, r, c, digit)) continue;            //@ test
      cells[r][c] = digit;                                //@ write
      if (solve(cells, place + 1)) return true;
      cells[r][c] = '.';                                  //@ back
    }
    return false;                                         //@ stuck
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool fits(const vector<string>& cells, int r, int c, char digit) {
  int n = cells.size(), size = n == 4 ? 2 : 3;
  int top = r - r % size, left = c - c % size;
  for (int i = 0; i < n; i++) {
    if (cells[r][i] == digit || cells[i][c] == digit) return false;
    if (cells[top + i / size][left + i % size] == digit) return false;
  }
  return true;
}

bool solve(vector<string>& cells, int place) {
  int n = cells.size();
  if (place == n * n) return true;                        //@ done
  int r = place / n, c = place % n;
  if (cells[r][c] != '.') return solve(cells, place + 1);
  for (int number = 1; number <= n; number++) {
    char digit = '0' + number;
    if (!fits(cells, r, c, digit)) continue;              //@ test
    cells[r][c] = digit;                                  //@ write
    if (solve(cells, place + 1)) return true;
    cells[r][c] = '.';                                    //@ back
  }
  return false;                                           //@ stuck
}

vector<string> fillPuzzle(const vector<string>& board) {
  vector<string> cells = board;
  solve(cells, 0);                                        //@ start
  return cells;
}
`,
      },
    },
    {
      id: 'fewest-choices-first',
      name: 'The cell with the fewest choices first',
      time: 'O(k · nᵏ)', space: 'O(n² + k)',
      cost: 'Before each digit, all k empty cells are looked at to find the best one. In return there are few wrong tries. For one of the test boards the way before writes 6,462 digits, this one 532.',
      idea: [
        'Keep one number for each row, each column and each box. Its bits say which digits are used there. The three numbers put together with `|` give all digits that are ruled out for a cell, in one step instead of n.',
        'Always go on with the cell that has the fewest digits left. If only one is left, it has to be right. If none is left, you notice the wrong digit now and not twenty cells later.',
      ],
      right: 'In the end every empty cell has to be filled, so the order makes no difference to the solution, only to the work. In the chosen cell all digits left are tried, and a digit is ruled out only if it stands in the same row, column or box. Nothing is lost.',
      use: 'For hard puzzles. The rule helps in most searches: decide first where the fewest choices are left, there a mistake shows soonest. A small board with one solution never needs a guess this way.',
      views: { board: { type: 'grid', look: 'map', label: 'board' }, left: { type: 'grid', label: 'how many digits are left for each empty cell' } },
      *steps({ board }) {
        const cells = read(board), n = cells.length, empty = emptyOf(cells)
        const free = (r, c) => range(1, n + 1).filter((d) => !seenBy(cells, r, c, d))
        const counts = () => cells.map((row, r) => row.map((x, c) => (x ? '' : free(r, c).length)))
        const draw = (at, say, tone, at2, left = counts()) => ({ at, say, vars: at2 ? { r: at2[0], c: at2[1] } : {}, board: { rows: cells.map((row) => row.map((x) => x || '')), tone: { kept: empty.filter(([r, c]) => cells[r][c]), ...tone } }, left: { rows: left, tone: at2 ? { now: [at2] } : {} } })
        yield draw('start', empty.length ? 'Note which digits each row, column and box holds. From that follows how many are left for each empty cell.' : 'Note which digits each row, column and box holds. No cell is empty.', { now: empty })
        // A small board with one solution always has a cell with a single digit left
        for (let done = 0; done < empty.length; done++) {
          const [r, c] = empty.filter(([y, x]) => !cells[y][x]).reduce((a, b) => (free(...b).length < free(...a).length ? b : a))
          const [digit] = free(r, c), before = counts(), others = range(1, n + 1).filter((d) => d !== digit)
          const why = reason(refused(cells, r, c, others))
          cells[r][c] = digit
          yield draw(['pick', 'write'], `${spot(r, c).replace('r', 'R')} has one digit left. ${why}. So the ${digit} is certain.`, { now: [[r, c]] }, [r, c], before)
        }
        yield draw('done', 'No cell is empty any more, and no rule was broken on the way. This is the solution.', { kept: [], good: empty })
        return write(cells)
      },
      code: {
        python: `
def fill_puzzle(board):
    n = len(board)
    size = 2 if n == 4 else 3
    cells = [list(row) for row in board]
    rows, cols, boxes = [0] * n, [0] * n, [0] * n
    empty = [(r, c) for r in range(n) for c in range(n) if cells[r][c] == "."]

    def flip(r, c, digit):
        rows[r] ^= 1 << digit
        cols[c] ^= 1 << digit
        boxes[size * (r // size) + c // size] ^= 1 << digit

    def solve():
        best, fewest, used = None, n + 1, 0
        for r, c in empty:
            if cells[r][c] != ".":
                continue
            taken = rows[r] | cols[c] | boxes[size * (r // size) + c // size]
            left = n - bin(taken).count("1")
            if left < fewest:
                best, fewest, used = (r, c), left, taken  #@ pick
        if best is None:
            return True                                   #@ done
        r, c = best
        for digit in range(1, n + 1):
            if used >> digit & 1:
                continue
            cells[r][c] = str(digit)                      #@ write
            flip(r, c, digit)
            if solve():
                return True
            cells[r][c] = "."
            flip(r, c, digit)
        return False

    for r in range(n):
        for c in range(n):
            if cells[r][c] != ".":
                flip(r, c, int(cells[r][c]))              #@ start
    solve()
    return ["".join(row) for row in cells]
`,
        js: `
function fillPuzzle(board) {
  const n = board.length, size = Math.sqrt(n);
  const cells = board.map((row) => [...row]);
  const rows = Array(n).fill(0), cols = Array(n).fill(0), boxes = Array(n).fill(0);
  const empty = [];
  const boxOf = (r, c) => size * Math.floor(r / size) + Math.floor(c / size);

  function flip(r, c, digit) {
    rows[r] ^= 1 << digit;
    cols[c] ^= 1 << digit;
    boxes[boxOf(r, c)] ^= 1 << digit;
  }

  function solve() {
    let best = null, fewest = n + 1, used = 0;
    for (const [r, c] of empty) {
      if (cells[r][c] !== ".") continue;
      const taken = rows[r] | cols[c] | boxes[boxOf(r, c)];
      let left = 0;
      for (let digit = 1; digit <= n; digit++) if (!(taken >> digit & 1)) left++;
      if (left < fewest) { best = [r, c]; fewest = left; used = taken; }   //@ pick
    }
    if (best === null) return true;                       //@ done
    const [r, c] = best;
    for (let digit = 1; digit <= n; digit++) {
      if (used >> digit & 1) continue;
      cells[r][c] = String(digit);                        //@ write
      flip(r, c, digit);
      if (solve()) return true;
      cells[r][c] = ".";
      flip(r, c, digit);
    }
    return false;
  }

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (cells[r][c] === ".") empty.push([r, c]);
      else flip(r, c, Number(cells[r][c]));               //@ start
    }
  }
  solve();
  return cells.map((row) => row.join(""));
}
`,
        java: `
import java.util.*;

class Solution {
  static int n, size;
  static char[][] cells;
  static int[] rows, cols, boxes;
  static List<int[]> empty;

  static String[] fillPuzzle(String[] board) {
    n = board.length;
    size = n == 4 ? 2 : 3;
    cells = new char[n][];
    rows = new int[n];
    cols = new int[n];
    boxes = new int[n];
    empty = new ArrayList<>();
    for (int r = 0; r < n; r++) {
      cells[r] = board[r].toCharArray();
      for (int c = 0; c < n; c++) {
        if (cells[r][c] == '.') empty.add(new int[]{r, c});
        else flip(r, c, cells[r][c] - '0');               //@ start
      }
    }
    solve();
    String[] full = new String[n];
    for (int r = 0; r < n; r++) full[r] = new String(cells[r]);
    return full;
  }

  static void flip(int r, int c, int digit) {
    rows[r] ^= 1 << digit;
    cols[c] ^= 1 << digit;
    boxes[size * (r / size) + c / size] ^= 1 << digit;
  }

  static boolean solve() {
    int[] best = null;
    int fewest = n + 1, used = 0;
    for (int[] cell : empty) {
      int r = cell[0], c = cell[1];
      if (cells[r][c] != '.') continue;
      int taken = rows[r] | cols[c] | boxes[size * (r / size) + c / size];
      int left = n - Integer.bitCount(taken);
      if (left < fewest) { best = cell; fewest = left; used = taken; }   //@ pick
    }
    if (best == null) return true;                        //@ done
    int r = best[0], c = best[1];
    for (int digit = 1; digit <= n; digit++) {
      if ((used >> digit & 1) == 1) continue;
      cells[r][c] = (char) ('0' + digit);                 //@ write
      flip(r, c, digit);
      if (solve()) return true;
      cells[r][c] = '.';
      flip(r, c, digit);
    }
    return false;
  }
}
`,
        cpp: `
#include <bitset>
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Puzzle {
  int n, size;
  vector<string> cells;
  vector<int> rows, cols, boxes;
  vector<pair<int, int>> empty;

  Puzzle(const vector<string>& board)
      : n(board.size()), size(n == 4 ? 2 : 3), cells(board), rows(n), cols(n), boxes(n) {
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (cells[r][c] == '.') empty.push_back({r, c});
        else flip(r, c, cells[r][c] - '0');               //@ start
      }
    }
  }

  void flip(int r, int c, int digit) {
    rows[r] ^= 1 << digit;
    cols[c] ^= 1 << digit;
    boxes[size * (r / size) + c / size] ^= 1 << digit;
  }

  bool solve() {
    int bestR = -1, bestC = -1, fewest = n + 1, used = 0;
    for (auto [r, c] : empty) {
      if (cells[r][c] != '.') continue;
      int taken = rows[r] | cols[c] | boxes[size * (r / size) + c / size];
      int left = n - (int)bitset<16>(taken).count();
      if (left < fewest) { bestR = r; bestC = c; fewest = left; used = taken; }   //@ pick
    }
    if (bestR < 0) return true;                           //@ done
    for (int digit = 1; digit <= n; digit++) {
      if (used >> digit & 1) continue;
      cells[bestR][bestC] = '0' + digit;                  //@ write
      flip(bestR, bestC, digit);
      if (solve()) return true;
      cells[bestR][bestC] = '.';
      flip(bestR, bestC, digit);
    }
    return false;
  }
};

vector<string> fillPuzzle(const vector<string>& board) {
  Puzzle puzzle(board);
  puzzle.solve();
  return puzzle.cells;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first digit that fits and never goes back',
      js: `
function fillPuzzle(board) {
  const n = board.length, size = Math.sqrt(n), cells = board.map((row) => [...row]);
  const fits = (r, c, d) => !cells[r].includes(d) && !cells.some((row) => row[c] === d)
    && !cells.some((row, y) => row.some((x, k) => x === d && Math.floor(y / size) === Math.floor(r / size) && Math.floor(k / size) === Math.floor(c / size)));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    for (let d = 1; d <= n && cells[r][c] === "."; d++) if (fits(r, c, String(d))) cells[r][c] = String(d);
  }
  return cells.map((row) => row.join(""));
}
`,
    },
    {
      name: 'Tests rows and columns, but not the boxes',
      js: `
function fillPuzzle(board) {
  const n = board.length, cells = board.map((row) => [...row]);
  const solve = (at) => {
    if (at === n * n) return true;
    const r = Math.floor(at / n), c = at % n;
    if (cells[r][c] !== ".") return solve(at + 1);
    for (let k = 1; k <= n; k++) {
      const d = String(k);
      if (cells[r].includes(d) || cells.some((row) => row[c] === d)) continue;
      cells[r][c] = d;
      if (solve(at + 1)) return true;
      cells[r][c] = ".";
    }
    return false;
  };
  solve(0);
  return cells.map((row) => row.join(""));
}
`,
    },
    {
      name: 'Goes back without emptying the cell',
      js: `
function fillPuzzle(board) {
  const n = board.length, size = Math.sqrt(n), cells = board.map((row) => [...row]);
  const fits = (r, c, d) => !cells[r].includes(d) && !cells.some((row) => row[c] === d)
    && !cells.some((row, y) => row.some((x, k) => x === d && Math.floor(y / size) === Math.floor(r / size) && Math.floor(k / size) === Math.floor(c / size)));
  const solve = (at) => {
    if (at === n * n) return true;
    const r = Math.floor(at / n), c = at % n;
    if (board[r][c] !== ".") return solve(at + 1);
    for (let k = 1; k <= n; k++) {
      if (!fits(r, c, String(k))) continue;
      cells[r][c] = String(k);
      if (solve(at + 1)) return true;
    }
    return false;
  };
  solve(0);
  return cells.map((row) => row.join(""));
}
`,
    },
  ],
  mistakes: [
    { title: 'Never going back', text: 'The first digit that fits is only a guess. In the first example a 1 fits at row 0, column 1, but then nothing is left for column 2 beside it. Without a way back the board stays unfinished.', wrong: 'Takes the first digit that fits and never goes back', shows: { board: ['4...', '..43', '.421', '2..4'] } },
    { title: 'Leaving the wrong digit in the cell', text: 'When a digit led nowhere, the cell has to be emptied before you go back. Otherwise the old digit still rules out others, in its row, its column and its box, and the right ones are refused.', wrong: 'Goes back without emptying the cell', shows: { board: ['4...', '..43', '.421', '2..4'] } },
    { title: 'Forgetting the boxes', text: 'With rows and columns alone there are often several ways to fill a board, and the first one found breaks the rule of the boxes. The corner of a box is at `r - r % size` and `c - c % size`.', wrong: 'Tests rows and columns, but not the boxes', shows: { board: ['4...', '..43', '.421', '2..4'] } },
  ],
  questions: [
    { q: 'Is it enough to fill cells with a single digit left, again and again?', a: 'On the small board always, as long as there is one solution. On the large one only for the easier puzzles. On others there comes a point where every empty cell has at least two digits left. Then you have to try one, and be able to take it back.' },
    { q: 'How do I find out whether a puzzle has only one solution?', a: 'Do not stop at the first solution. Count it, act as if it had led nowhere, and search on. As soon as you have counted two, you can stop.' },
    { q: 'Why does each row need only one number?', a: 'The number has a bit for each digit: bit 3 is on when the row holds a 3. Asking and changing are single steps then. An array of true and false for each row works the same way, it is a little slower.' },
    { q: 'What happens with boards of 16 rows or more?', a: 'The ways to fill them grow beyond all bounds. For boards of any size nobody knows a method that is always fast: the general puzzle is NP-complete. With good rules for choosing the next cell, many of them can be solved all the same.' },
    { q: 'Do I need the search function to return something?', a: 'It has to say whether it was successful. Without that, the calls before it do not know that the board is finished, and they empty the cells again.' },
  ],
  related: ['place-n-queens', 'trace-a-word-in-a-grid'],
}
