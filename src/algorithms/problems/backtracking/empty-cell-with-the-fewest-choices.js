const upTo = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const listed = (xs) => (xs.length < 2 ? `${xs}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const shown = (board) => board.map((row) => row.map((x) => x || ''))
const sideOf = (n) => Math.round(Math.sqrt(n))
// The square number next to n
const square = (n) => Math.max(2, sideOf(n)) ** 2
const cellsOf = (n) => upTo(n * n).map((i) => [Math.floor(i / n), i % n])
const boxOf = (size, r, c) => Math.floor(r / size) * size + Math.floor(c / size)
// All cells that share the row, the column or the box of this one
const around = (n, r, c) => cellsOf(n).filter(([y, x]) => (y !== r || x !== c) && (y === r || x === c || boxOf(sideOf(n), y, x) === boxOf(sideOf(n), r, c)))
const fitting = (board, r, c) => {
  const seen = new Set(around(board.length, r, c).map(([y, x]) => board[y][x]))
  return upTo(board.length, 1).filter((x) => !seen.has(x))
}
const empty = (n) => upTo(n).map(() => upTo(n).map(() => 0))
// Goes through the cells in any order and puts in numbers that fit, or leaves the cell empty. At least one stays empty.
function begun(r, n, share) {
  const board = empty(n), order = r.shuffle(cellsOf(n))
  for (const [y, x] of order.slice(1)) {
    const fits = r.chance(share) ? fitting(board, y, x) : []
    if (fits.length) board[y][x] = r.pick(fits)
  }
  return board
}
const BOARD = { type: 'grid', label: 'board' }
const draw = (board, tone = {}) => ({ rows: shown(board), top: upTo(board.length), left: upTo(board.length), tone })
const fits = (list) => (list.length ? `${listed(list)} ${list.length === 1 ? 'fits' : 'fit'}` : 'nothing fits')

export default {
  rank: 18006,
  title: 'Empty cell with the fewest choices',
  also: ['sudoku next cell', 'minimum remaining values', 'sudoku candidates', 'most constrained cell'],
  level: 'easy',
  sections: ['matrices', 'hashing'],
  parts: { backtracking: 'queens-and-sudoku' },
  tags: ['hash set', 'matrix', 'counting'],
  topics: ['arrays'],
  about: 'Two friends solve a number puzzle on the phone. Find the empty cell where the fewest numbers still fit, and name these numbers.',

  task: [
    'Two friends solve a number puzzle together on the phone. The `board` has n rows of n cells. A 0 is an empty cell, all others hold a number from 1 to n. The board is cut into boxes: 2 by 2 cells for n = 4, 3 by 3 for n = 9, 4 by 4 for n = 16 and 5 by 5 for n = 25.',
    'A number fits into an empty cell if it does not stand in the same row, the same column or the same box yet. To guess as little as possible, the friends go on at the empty cell where the fewest numbers fit. If there are several, they take the one in the highest row, and in this row the one furthest to the left.',
    'Return a list: the row of this cell, its column, and then all numbers that fit, from small to large. Rows and columns are counted from 0. If nothing fits, the list has only the first two entries.',
  ],
  call: {
    name: 'nextCell',
    takes: { board: { type: 'int[][]', label: 'Rows of the board', min: 0, max: 25, least: 4, upTo: 25, most: 4 } },
    gives: 'int[]',
    valid({ board }) {
      const n = board.length, size = sideOf(n)
      if (size * size !== n) return 'Rows of the board: the number of rows has to be 4, 9, 16 or 25.'
      if (board.some((row) => row.length !== n)) return `Rows of the board: each row needs ${n} numbers.`
      if (board.some((row) => row.some((x) => x > n))) return `Rows of the board: no number may be larger than ${n}.`
      if (board.every((row) => row.every((x) => x))) return 'Rows of the board: at least one cell has to be empty, so write a 0 there.'
      const twice = cellsOf(n).find(([r, c]) => board[r][c] && around(n, r, c).some(([y, x]) => board[y][x] === board[r][c]))
      if (twice) return `Rows of the board: the ${board[twice[0]][twice[1]]} in row ${twice[0]}, column ${twice[1]} stands twice in a row, a column or a box.`
    },
  },
  examples: [
    { in: { board: [[0, 0, 2, 0], [0, 0, 0, 3], [3, 0, 1, 0], [0, 1, 0, 0]] }, out: [1, 2, 4], why: 'In row 1, column 2 only the 4 fits: the row has a 3, the column a 2 and a 1. In all other empty cells two or more numbers fit.' },
    { in: { board: [[0, 0, 0, 0], [0, 0, 2, 0], [0, 0, 0, 0], [3, 0, 1, 0]] }, out: [0, 2, 3, 4], why: 'No cell has fewer than two numbers, and six cells have exactly two. The first of them is in row 0, column 2.' },
    { in: { board: [[0, 4, 1, 2], [0, 0, 4, 3], [2, 3, 0, 0], [4, 0, 3, 0]] }, out: [2, 2], why: 'In row 2, column 2 nothing fits: 2 and 3 stand in the row, 1, 4 and 3 in the column. Nobody can finish this board, and this cell shows it.' },
  ],
  limits: [
    { is: '4 to 25 rows, always a square number', so: 'The side of a box is the square root of n. So do not write a fixed 3 into the code.' },
    { is: 'As many cells in a row as there are rows', met: ({ board }) => board.length === board[0].length },
    { is: 'Each number between 0 and 25', so: 'A 0 is an empty cell. All numbers fit into the bits of one whole number, if you like to note them like that.' },
    { is: 'No number stands twice in a row, a column or a box', met: () => true },
    { is: 'At least one empty cell', met: ({ board }) => board.flat().includes(0) },
  ],
  hints: [
    'Take one empty cell and forget the others. Which three groups of cells say what may not stand here?',
    'The first row of a box is `r − r % size`, the first column `c − c % size`. What is `size` for a board with 16 rows?',
    'Go through the cells from the top left. When may a new cell take the place of the best one so far: with fewer numbers, or also with equally many?',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ board }) {
      const yes = (r, c) => ({ now: [[r, c]], pair: around(4, r, c).filter(([y, x]) => board[y][x]) })
      yield { say: 'A board with 4 rows, a number puzzle that has just been begun. Empty cells hold a 0, here they are drawn blank.', board: draw(board) }
      yield { say: 'In row 0, column 0 the 2 is ruled out by the row and the 3 by the column. So 1 and 4 fit.', board: draw(board, yes(0, 0)) }
      yield { say: 'In row 1, column 0 three numbers fit: 1, 2 and 4. That is a worse place to go on.', board: draw(board, yes(1, 0)) }
      yield { say: 'In row 1, column 2 the 3 is ruled out by the row, the 2 and the 1 by the column. Only the 4 is left.', board: draw(board, yes(1, 2)) }
      yield { say: 'No other cell has so few. Return its row, its column and the number: 1, 2, 4.', board: draw(board, { good: [[1, 2]] }) }
    },
  },
  hidden: [
    { name: 'One empty cell', in: { board: [[2, 4, 1, 3], [1, 3, 4, 2], [4, 2, 3, 1], [3, 1, 2, 0]] }, breaks: 'Ending the loops one row or one column too early. The only empty cell is the very last one.' },
    { name: 'Nothing written yet', in: { board: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }, breaks: 'Taking a later cell although the first one is just as good. Here all sixteen have four numbers.', catches: ['Takes the last of equal cells'] },
    { name: 'A single number, then none', in: { board: [[0, 0, 3, 0], [1, 0, 0, 0], [0, 2, 0, 0], [4, 3, 0, 2]] }, breaks: 'Being content with the first cell that has one number left. Further down there is a cell where nothing fits.', catches: ['Stops at the first cell with one number', 'Leaves out cells where nothing fits'] },
    { name: 'Nothing fits in the very first cell', in: { board: [[0, 2, 3, 4], [0, 0, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0]] }, breaks: 'Skipping a cell without numbers, or treating “no number” as “no cell found yet”. The corner at the top left is the answer.', catches: ['Leaves out cells where nothing fits'] },
    { name: 'The box has the last word', in: { board: [[0, 0, 0, 0], [1, 3, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }, breaks: 'Looking at rows and columns only. In row 0 the box rules out a number that neither the row nor the column has.', catches: ['Forgets the boxes'] },
    { name: 'Two boxes side by side', in: { board: [[0, 0, 0, 0], [0, 0, 0, 0], [1, 2, 0, 0], [0, 3, 0, 0]] }, breaks: 'Numbering a box by row part plus column part. Then the box at the top right and the one at the bottom left are the same.', catches: ['Gives two boxes the same number'] },
    { name: 'Seen twice, counted twice', in: { board: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 1, 2], [0, 0, 0, 0]] }, breaks: 'Adding up how many numbers the row, the column and the box have. One number can stand in two of them.', catches: ['Counts a number twice'] },
    { name: 'Nine rows', size: 9, make: (r, n) => ({ board: begun(r, square(n), 0.45) }), breaks: 'A fixed side of 2 for the boxes. With nine rows each box has 3 by 3 cells.' },
    { name: 'Sixteen rows, just begun', size: 16, make: (r, n) => ({ board: begun(r, square(n), 0.12) }), breaks: 'Sorting the numbers as texts. Then 10 comes before 2.', catches: ['Sorts the numbers as texts'] },
    { name: 'Twenty-five empty rows', size: 25, make: (r, n) => ({ board: empty(square(n)) }), breaks: 'Giving the numbers in any other order than from small to large. All 25 fit, and the first cell wins.', catches: ['Sorts the numbers as texts', 'Takes the last of equal cells'] },
    { name: 'Twenty-five rows, a few numbers', size: 25, make: (r, n) => ({ board: begun(r, square(n), 0.15) }), breaks: 'Mixing up the boxes. Each has 5 by 5 cells here, and 25 boxes need 25 different numbers.', catches: ['Gives two boxes the same number', 'Sorts the numbers as texts'] },
    { name: 'Twenty-five rows, half full', size: 25, make: (r, n) => ({ board: begun(r, square(n), 0.55) }), breaks: 'Leaving out a cell without any number. On a board that was filled by chance there are many, and the first of them is asked for.', catches: ['Leaves out cells where nothing fits'] },
  ],
  random: (r, n = 4) => ({ board: begun(r, square(n), r.pick([0.2, 0.4, 0.6, 0.9])) }),
  worst: (n) => ({ board: empty(square(n)) }),

  approaches: [
    {
      id: 'look-around',
      name: 'Look around from each empty cell',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are up to n² empty cells, and each one looks at 3n others: its row, its column and its box. With 25 rows that is 47,000 looks.',
      idea: [
        'Go through the cells row by row. For an empty one make a list `seen`, with a place for each number from 0 to n, and cross off all numbers in its row, its column and its box. What is not crossed off fits.',
        'Keep the best cell so far. A new one takes its place only if it has fewer numbers. So among equal ones the first stays.',
      ],
      right: 'A number fits exactly if it stands in none of the three groups, and all three are looked at completely. The cells come in the order that decides between equal ones, and an equal one never replaces the best. So at the end the first cell with the fewest numbers is there.',
      use: 'When the question comes once. It needs no preparation and is hard to get wrong.',
      views: { board: BOARD },
      *steps({ board }) {
        const n = board.length, size = sideOf(n)
        let best = null
        yield { at: 'begin', say: `${n} rows, so a box has ${size} by ${size} cells. Look at each empty cell, row by row.`, vars: { n, size }, board: draw(board) }
        for (const [r, c] of cellsOf(n)) {
          if (board[r][c]) continue
          const list = fitting(board, r, c), better = !best || list.length < best.list.length
          const end = better ? (best ? `That is fewer than ${best.list.length}, so this is the new best cell.` : 'It is the first one, so it is the best so far.') : list.length === best.list.length ? 'Equally many as the best one, which came first and stays.' : `The best one has ${best.list.length ? `only ${best.list.length}` : 'none'}.`
          yield { at: better ? ['look', 'better'] : 'look', say: `Row ${r}, column ${c}: ${fits(list)}. ${end}`, vars: { r, c }, board: draw(board, { now: [[r, c]], pair: around(n, r, c).filter(([y, x]) => board[y][x]), ...(best && !better && { good: [best.at] }) }) }
          if (better) best = { at: [r, c], list }
        }
        yield { at: 'end', say: `All empty cells were looked at. Row ${best.at[0]}, column ${best.at[1]} is the best one, and ${fits(best.list)} there.`, vars: {}, board: draw(board, { good: [best.at] }) }
        return [...best.at, ...best.list]
      },
      code: {
        python: `
def next_cell(board):
    n = len(board)
    size = round(n ** 0.5)
    best = []                                             #@ begin
    for r in range(n):
        for c in range(n):
            if board[r][c]:
                continue
            seen = [False] * (n + 1)
            top, left = r - r % size, c - c % size
            for i in range(n):
                seen[board[r][i]] = True
                seen[board[i][c]] = True
                seen[board[top + i // size][left + i % size]] = True
            cell = [r, c] + [x for x in range(1, n + 1) if not seen[x]]   #@ look
            if not best or len(cell) < len(best):
                best = cell                               #@ better
    return best                                           #@ end
`,
        js: `
function nextCell(board) {
  const n = board.length, size = Math.round(Math.sqrt(n));
  let best = [];                                          //@ begin
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c]) continue;
      const seen = new Array(n + 1).fill(false);
      const top = r - r % size, left = c - c % size;
      for (let i = 0; i < n; i++) {
        seen[board[r][i]] = true;
        seen[board[i][c]] = true;
        seen[board[top + Math.floor(i / size)][left + i % size]] = true;
      }
      const cell = [r, c];                                //@ look
      for (let x = 1; x <= n; x++) if (!seen[x]) cell.push(x);   //@ look
      if (!best.length || cell.length < best.length) best = cell;   //@ better
    }
  }
  return best;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextCell(int[][] board) {
    int n = board.length, size = (int) Math.round(Math.sqrt(n));
    List<Integer> best = new ArrayList<>();               //@ begin
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (board[r][c] != 0) continue;
        boolean[] seen = new boolean[n + 1];
        int top = r - r % size, left = c - c % size;
        for (int i = 0; i < n; i++) {
          seen[board[r][i]] = true;
          seen[board[i][c]] = true;
          seen[board[top + i / size][left + i % size]] = true;
        }
        List<Integer> cell = new ArrayList<>(List.of(r, c));   //@ look
        for (int x = 1; x <= n; x++) if (!seen[x]) cell.add(x);   //@ look
        if (best.isEmpty() || cell.size() < best.size()) best = cell;   //@ better
      }
    }
    return best.stream().mapToInt(x -> x).toArray();      //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<int> nextCell(const vector<vector<int>>& board) {
  int n = board.size(), size = lround(sqrt(n));
  vector<int> best;                                       //@ begin
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) {
      if (board[r][c]) continue;
      vector<char> seen(n + 1, false);
      int top = r - r % size, left = c - c % size;
      for (int i = 0; i < n; i++) {
        seen[board[r][i]] = true;
        seen[board[i][c]] = true;
        seen[board[top + i / size][left + i % size]] = true;
      }
      vector<int> cell = {r, c};                          //@ look
      for (int x = 1; x <= n; x++) if (!seen[x]) cell.push_back(x);   //@ look
      if (best.empty() || cell.size() < best.size()) best = cell;   //@ better
    }
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'note-once',
      name: 'Note the numbers of each group once',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each number on the board is noted three times, and each empty cell puts three notes together. With 25 rows that is fewer than 2,000 small steps.',
      idea: [
        'Many cells ask the same group again and again. So go over the board once and note for each row, each column and each box which numbers it has.',
        'A note is one whole number: bit x is set if the number x is there. Then “in the row, the column or the box” is a single step, the three notes joined with `|`. What is missing there fits.',
        'For the best cell only the count is needed, which is the number of set bits. The numbers themselves are written down once, at the end.',
      ],
      right: 'After the first walk each note holds exactly the numbers of its group. So the bits that are missing from all three notes are the numbers that fit, the same as if one had looked at the cells again. The second walk keeps the first cell with the smallest count.',
      use: 'When the question comes again and again, as in a program that fills the board. A number that is put in changes only three notes.',
      views: { board: BOARD, notes: { type: 'grid', label: 'numbers in each group' } },
      *steps({ board }) {
        const n = board.length, size = sideOf(n), rows = upTo(n).map(() => []), cols = upTo(n).map(() => []), boxes = upTo(n).map(() => [])
        const text = (list) => [...list].sort((a, b) => a - b).join(' ')
        const notes = (r, c, kind) => ({ rows: upTo(n).map((i) => [text(rows[i]), text(cols[i]), text(boxes[i])]), top: ['row', 'column', 'box'], left: upTo(n), tone: r === undefined ? {} : { [kind]: [[r, 0], [c, 1], [boxOf(size, r, c), 2]] } })
        const full = cellsOf(n).filter(([r, c]) => board[r][c])
        yield { at: 'begin', say: `A note for each row, each column and each box. Each group is numbered from 0 to ${n - 1}, and all notes are empty.`, vars: {}, board: draw(board), notes: notes() }
        for (const [i, [r, c]] of full.entries()) {
          const x = board[r][c]
          rows[r].push(x); cols[c].push(x); boxes[boxOf(size, r, c)].push(x)
          yield { at: 'note', say: `The ${x} in row ${r}, column ${c} is noted for row ${r}, column ${c} and box ${boxOf(size, r, c)}.`, vars: { r, c }, board: draw(board, { now: [[r, c]], gone: full.slice(0, i) }), notes: notes(r, c, 'now') }
        }
        let best = null
        for (const [r, c] of cellsOf(n)) {
          if (board[r][c]) continue
          const list = fitting(board, r, c), better = !best || list.length < best.list.length, count = list.length
          yield { at: better ? ['look', 'better'] : 'look', say: `Row ${r}, column ${c}, box ${boxOf(size, r, c)}: ${listed(upTo(n, 1).filter((x) => !list.includes(x))) || 'nothing'} noted, so ${fits(list)}. ${better ? `${best ? 'Fewer than before' : 'The first one'}, keep it.` : count === best.list.length ? 'Not fewer than the best.' : 'More than the best has.'}`, vars: { r, c, count }, board: draw(board, { now: [[r, c]], ...(best && !better && { good: [best.at] }) }), notes: notes(r, c, 'pair') }
          if (better) best = { at: [r, c], list }
        }
        yield { at: 'end', say: `The best cell is row ${best.at[0]}, column ${best.at[1]}. Write down its numbers: ${best.list.length ? listed(best.list) : 'there are none'}.`, vars: {}, board: draw(board, { good: [best.at] }), notes: notes(...best.at, 'good') }
        return [...best.at, ...best.list]
      },
      code: {
        python: `
def next_cell(board):
    n = len(board)
    size = round(n ** 0.5)
    rows, cols, boxes = [0] * n, [0] * n, [0] * n         #@ begin
    for r in range(n):
        for c in range(n):
            if board[r][c]:
                bit = 1 << board[r][c]
                rows[r] |= bit                            #@ note
                cols[c] |= bit                            #@ note
                boxes[r // size * size + c // size] |= bit   #@ note
    fewest, best, free = n + 1, None, 0
    for r in range(n):
        for c in range(n):
            if board[r][c]:
                continue
            noted = rows[r] | cols[c] | boxes[r // size * size + c // size]
            count = n - bin(noted).count('1')             #@ look
            if count < fewest:                            #@ look
                fewest, best, free = count, [r, c], ~noted   #@ better
    return best + [x for x in range(1, n + 1) if free >> x & 1]   #@ end
`,
        js: `
function nextCell(board) {
  const n = board.length, size = Math.round(Math.sqrt(n));
  const box = (r, c) => Math.floor(r / size) * size + Math.floor(c / size);
  const ones = (bits) => {
    let count = 0;
    for (; bits; bits &= bits - 1) count++;
    return count;
  };
  const rows = new Array(n).fill(0), cols = new Array(n).fill(0);   //@ begin
  const boxes = new Array(n).fill(0);                     //@ begin
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!board[r][c]) continue;
      const bit = 1 << board[r][c];
      rows[r] |= bit;                                     //@ note
      cols[c] |= bit;                                     //@ note
      boxes[box(r, c)] |= bit;                            //@ note
    }
  }
  let fewest = n + 1, best = null, free = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c]) continue;
      const noted = rows[r] | cols[c] | boxes[box(r, c)];
      const count = n - ones(noted);                      //@ look
      if (count < fewest) {                               //@ look
        fewest = count;                                   //@ better
        best = [r, c];                                    //@ better
        free = ~noted;                                    //@ better
      }
    }
  }
  for (let x = 1; x <= n; x++) if (free >> x & 1) best.push(x);
  return best;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextCell(int[][] board) {
    int n = board.length, size = (int) Math.round(Math.sqrt(n));
    int[] rows = new int[n], cols = new int[n], boxes = new int[n];   //@ begin
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (board[r][c] == 0) continue;
        int bit = 1 << board[r][c];
        rows[r] |= bit;                                   //@ note
        cols[c] |= bit;                                   //@ note
        boxes[r / size * size + c / size] |= bit;         //@ note
      }
    }
    int fewest = n + 1, free = 0;
    List<Integer> best = new ArrayList<>();
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (board[r][c] != 0) continue;
        int noted = rows[r] | cols[c] | boxes[r / size * size + c / size];
        int count = n - Integer.bitCount(noted);          //@ look
        if (count < fewest) {                             //@ look
          fewest = count;                                 //@ better
          best = new ArrayList<>(List.of(r, c));          //@ better
          free = ~noted;                                  //@ better
        }
      }
    }
    for (int x = 1; x <= n; x++) if ((free >> x & 1) == 1) best.add(x);
    return best.stream().mapToInt(x -> x).toArray();      //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<int> nextCell(const vector<vector<int>>& board) {
  int n = board.size(), size = lround(sqrt(n));
  vector<int> rows(n), cols(n), boxes(n);                 //@ begin
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) {
      if (!board[r][c]) continue;
      int bit = 1 << board[r][c];
      rows[r] |= bit;                                     //@ note
      cols[c] |= bit;                                     //@ note
      boxes[r / size * size + c / size] |= bit;           //@ note
    }
  }
  int fewest = n + 1, free = 0;
  vector<int> best;
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) {
      if (board[r][c]) continue;
      int noted = rows[r] | cols[c] | boxes[r / size * size + c / size];
      int count = n - __builtin_popcount(noted);          //@ look
      if (count < fewest) {                               //@ look
        fewest = count;                                   //@ better
        best = {r, c};                                    //@ better
        free = ~noted;                                    //@ better
      }
    }
  }
  for (int x = 1; x <= n; x++) if (free >> x & 1) best.push_back(x);
  return best;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Takes the last of equal cells', { better: 'cell.length <= best.length' }],
    ['Leaves out cells where nothing fits', { then: 'if (cell.length === 2) continue;' }],
    ['Stops at the first cell with one number', { then: 'if (cell.length < 4) return cell;' }],
    ['Forgets the boxes', { box: '' }],
    ['Gives two boxes the same number', { box: `for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) if (part(y, x) === part(r, c)) seen.add(board[y][x]);
      }`, top: '\n  const part = (r, c) => Math.floor(r / size) + Math.floor(c / size);' }],
    ['Counts a number twice', { top: '\n  let fewest = 3 * n;', then: `let count = n;
      for (let i = 0; i < n; i++) {
        if (board[r][i]) count--;
        if (board[i][c]) count--;
        if (board[top + Math.floor(i / size)][left + i % size]) count--;
      }`, better: 'count < fewest', keep: '{ best = cell; fewest = count; }' }],
    ['Sorts the numbers as texts', { sort: '.sort()' }],
  ].map(([name, { top = '', better = 'cell.length < best.length', then = '', box = 'for (let i = 0; i < n; i++) seen.add(board[top + Math.floor(i / size)][left + i % size]);', sort = '', keep = 'best = cell;' }]) => ({
    name,
    js: `
function nextCell(board) {
  const n = board.length, size = Math.round(Math.sqrt(n));${top}
  let best = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c]) continue;
      const seen = new Set(), top = r - r % size, left = c - c % size;
      for (let i = 0; i < n; i++) seen.add(board[r][i]).add(board[i][c]);
      ${box}
      const fits = [];
      for (let x = 1; x <= n; x++) if (!seen.has(x)) fits.push(x);
      const cell = [r, c, ...fits${sort}];
      ${then}
      if (!best.length || ${better}) ${keep}
    }
  }
  return best;
}
`.replace(/\n +(?=\n)/g, ''),
  })),
  mistakes: [
    { title: 'Leaving out the cell where nothing fits', text: 'It looks like a cell that cannot be used. But it is the best news a search can get: the board cannot be finished like this, and all work on other cells would be in vain.', wrong: 'Leaves out cells where nothing fits', shows: { board: [[3, 0, 4, 2], [2, 0, 0, 0], [4, 0, 2, 0], [1, 2, 0, 3]] } },
    { title: 'Adding up three counts', text: 'In this board row 0, column 1 has one number in its row and two in its box. That sounds like one number left. But the 2 is counted twice, so two numbers fit there.', wrong: 'Counts a number twice', shows: { board: [[2, 0, 0, 0], [1, 0, 0, 0], [0, 0, 0, 3], [0, 0, 0, 0]] } },
    { title: 'A number for the box', text: 'Row part plus column part is not enough: 0 + 1 and 1 + 0 are equal. Multiply the row part by the side of a box first. Then each box has a number of its own.', wrong: 'Gives two boxes the same number', shows: { board: [[0, 0, 0, 0], [0, 0, 0, 0], [3, 1, 0, 0], [0, 4, 0, 0]] } },
    { title: 'Equally good is not better', text: 'With `<=` each later cell with the same count pushes out the one before. Then the last one stays, and the first was asked for.', wrong: 'Takes the last of equal cells', shows: { board: [[0, 0, 0, 0], [0, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] } },
  ],
  questions: [
    { q: 'Why go on at the cell with the fewest numbers?', a: 'Whoever tries each number there has the fewest branches at this point. With one number there is no guess at all, and with none the search turns back at once instead of after many wrong steps.' },
    { q: 'May the walk stop early?', a: 'Yes, at the first cell where nothing fits. No cell can have fewer, and among equal ones the first counts. At a cell with one number you have to go on, because one with none may follow.' },
    { q: 'How would a program that fills the board use the notes?', a: 'It sets three bits when it puts a number in, and clears the same three when it takes the number back. The notes are then always right, and the board is never walked through for them again.' },
    { q: 'What if the numbers do not fit into the bits of one whole number?', a: 'Up to 25 they do. For a board with 100 rows take two numbers of 64 bits for each note, a set, or a list of yes and no. The idea stays the same, only joining the notes takes longer.' },
  ],
  related: ['check-a-number-puzzle-board', 'fill-a-number-puzzle', 'do-any-queens-attack-each-other'],
}
