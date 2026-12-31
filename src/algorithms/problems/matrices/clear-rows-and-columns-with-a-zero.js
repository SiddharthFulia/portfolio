const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const both = (list) => list.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const line = (what, list) => (list.length === 1 ? `${what} ${list[0]}` : `${what}s ${both(list)}`)
const zerosOf = (grid) => grid.flatMap((row, r) => row.flatMap((x, c) => (x === 0 ? [[r, c]] : [])))
const names = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const cross = (grid, r, c) => [...range(0, grid[0].length).map((x) => [r, x]), ...range(0, grid.length).filter((y) => y !== r).map((y) => [y, c])]

export default {
  rank: 372,
  title: 'Clear rows and columns with a zero',
  also: ['set matrix zeroes', 'zero out rows and columns'],
  level: 'medium',
  tags: ['matrix', 'hash set'],
  topics: ['arrays', 'hash-tables'],
  about: 'Every row and every column of a grid that held a 0 at the start becomes 0 as a whole. Best without extra memory.',

  task: [
    'In a greenhouse the plants stand in rows and columns. Each row has its own water pipe and so does each column, and every plant sits where two pipes cross. `litres[r][c]` says how much water the plant in row `r` and column `c` got today.',
    'A plant with 0 litres shows that both of its pipes are leaking. They have to be shut off, and then every plant on one of these two pipes gets 0 as well. A plant that becomes 0 only because of this has no leak, so it shuts off nothing else.',
    'Return the numbers for tomorrow, when all leaking pipes are shut. You may change the given grid or return a new one.',
  ],
  call: {
    name: 'shutPipes',
    takes: { litres: { type: 'int[][]', label: 'Litres, row by row', min: 0, max: 999, least: 1, upTo: 300, most: 6 } },
    gives: 'int[][]',
    valid({ litres }) {
      if (!litres[0].length || litres.some((row) => row.length !== litres[0].length)) return 'Litres: all rows need the same number of plants, at least one.'
      if (litres[0].length > 300) return 'Litres: at most 300 plants in a row.'
    },
  },
  examples: [
    { in: { litres: [[3, 5, 2, 0, 1], [6, 4, 7, 2, 8], [4, 0, 1, 5, 3], [2, 6, 8, 9, 7]] }, out: [[0, 0, 0, 0, 0], [6, 0, 7, 0, 8], [0, 0, 0, 0, 0], [2, 0, 8, 0, 7]], why: 'The zeros stand in row 0, column 3 and in row 2, column 1. So rows 0 and 2 and columns 1 and 3 are shut off. The other six plants keep their water.' },
    { in: { litres: [[9, 4], [1, 2], [0, 5]] }, out: [[0, 4], [0, 2], [0, 0]], why: 'One zero at the bottom left shuts off the first column and the last row.' },
    { in: { litres: [[7, 3, 8], [2, 6, 5]] }, out: [[7, 3, 8], [2, 6, 5]], why: 'There is no zero, so nothing changes.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That is up to 90,000 plants. If many of them show a 0, clearing a row and a column for each one repeats the same work again and again.' },
    { is: 'Each number between 0 and 999', so: 'No number is left over as a mark for “to be cleared”, except numbers outside of the rules, such as -1.' },
  ],
  hints: [
    'What goes wrong if you clear a row and a column as soon as you meet a zero, and then read on?',
    'You do not need to know where exactly the zeros are. What is enough to know about each row and about each column?',
    'You need one note for each row and one for each column. Is there a place in the grid itself that has just the right size for these notes?',
  ],
  asks: {
    views: { litres: { type: 'grid', label: 'litres for each plant' } },
    *steps({ litres }) {
      const after = [[0, 0, 0, 0, 0], [6, 0, 7, 0, 8], [0, 0, 0, 0, 0], [2, 0, 8, 0, 7]]
      const draw = (say, rows, tone = {}) => ({ say, litres: { ...names(rows), tone } })
      yield draw('Each cell is a plant with its litres. Two plants got nothing: their pipes are leaking.', litres, { now: [[0, 3], [2, 1]] })
      yield draw('The plant in row 0, column 3 sits on two pipes. Both are shut off, so row 0 and column 3 get no water.', litres, { pair: cross(litres, 0, 3), now: [[0, 3]] })
      yield draw('In the same way the 0 in row 2, column 1 shuts off row 2 and column 1.', litres, { pair: cross(litres, 2, 1), now: [[2, 1]] })
      yield draw('Row 1, column 3 is 0 now, but only because its pipe was shut. It has no leak itself, so row 1 stays open.', after, { bad: [[1, 3]], good: [[1, 0], [1, 2], [1, 4]] })
      yield draw('Return this grid. Whoever lies on no leaking pipe keeps the same number.', after, { gone: zerosOf(after), good: [[1, 0], [1, 2], [1, 4], [3, 0], [3, 2], [3, 4]] })
    },
  },
  cases: [
    { name: 'One plant with water', in: { litres: [[8]] } },
    { name: 'One plant without water', in: { litres: [[0]] } },
    { name: 'A zero in the first row', in: { litres: [[4, 0, 6], [1, 2, 3], [7, 8, 9]] } },
    { name: 'A zero in the first column', in: { litres: [[4, 5, 6], [0, 2, 3], [7, 8, 9]] } },
    { name: 'A zero in the corner', in: { litres: [[0, 5, 6], [1, 2, 3], [7, 8, 9]] } },
    { name: 'Zeros only inside', in: { litres: [[1, 2, 3, 4], [5, 0, 0, 6], [7, 8, 9, 1]] } },
    { name: 'A single row', in: { litres: [[5, 0, 5, 5]] } },
    { name: 'A single column', in: { litres: [[5], [5], [0]] } },
    { name: 'Two zeros in the same row', in: { litres: [[9, 9, 9, 9], [0, 9, 0, 9], [9, 9, 9, 999]] } },
    { name: 'All zeros', in: { litres: [[0, 0], [0, 0]] } },
  ],
  large: [100, 300],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 5), leak = n ? 1 / (2 * n) : 0.14
    return { litres: r.list(rows, () => r.list(cols, () => (r.chance(leak) ? 0 : n ? r.int(1, 999) : r.int(1, 9)))) }
  },
  worst: (n) => ({ litres: range(0, n).map((r) => range(0, n).map((c) => (r < n / 2 && c < n / 2 ? 0 : 1 + ((r * 7 + c) % 99)))) }),

  approaches: [
    {
      id: 'clear-in-a-copy',
      name: 'Read the original, clear in a copy',
      time: 'O(r · c · (r + c))', space: 'O(r · c)',
      cost: 'With r rows and c columns: in the worst case nearly every cell is a 0, and for each of them a whole row and a whole column is written. The copy has as many cells as the grid.',
      idea: [
        'Make a copy of the grid. Read the original cell by cell, and whenever a 0 comes up, write zeros into its whole row and its whole column of the copy.',
        'The original is only read. So a 0 that you have just written never gets mistaken for a leak.',
      ],
      right: 'Every 0 of the original is found, and its row and column are cleared. Nothing else is written, so a cell of the copy is 0 exactly if there was a leak in its row or in its column.',
      use: 'When the grid is small and the original has to stay as it is.',
      views: { litres: { type: 'grid', label: 'original, only read' }, copy: { type: 'grid', label: 'copy, here the zeros are written' } },
      *steps({ litres }) {
        const copy = litres.map((row) => [...row]), all = []
        yield { at: 'copy', say: 'Make a copy. The original is read, the copy is changed.', vars: {}, litres: names(litres), copy: names(copy) }
        for (const [r, row] of litres.entries()) {
          const zeros = range(0, row.length).filter((c) => row[c] === 0)
          if (!zeros.length) { yield { at: 'look', say: `Row ${r} of the original has no 0. Nothing to do. ${copy[r].includes(0) ? 'The zeros in the copy do not matter here.' : ''}`.trim(), vars: { r }, litres: { ...names(litres), tone: { kept: row.map((_, c) => [r, c]) } }, copy: { ...names(copy), tone: { gone: all } } }; continue }
          for (const c of zeros) {
            for (const [y, x] of cross(copy, r, c)) copy[y][x] = 0
            all.push(...cross(copy, r, c))
            yield { at: ['look', 'clear'], say: `Row ${r}, column ${c} is 0 in the original. Write zeros into row ${r} and column ${c} of the copy.`, vars: { r, c }, litres: { ...names(litres), tone: { now: [[r, c]] } }, copy: { ...names(copy), tone: { gone: all, pair: cross(copy, r, c) } } }
          }
        }
        yield { at: 'done', say: `The whole original is read. The copy is the answer.`, vars: {}, litres: names(litres), copy: { ...names(copy), tone: { good: copy.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) } } }
        return copy
      },
      code: {
        python: `
def shut_pipes(litres):
    rows, cols = len(litres), len(litres[0])
    copy = [list(row) for row in litres]                #@ copy
    for r in range(rows):
        for c in range(cols):
            if litres[r][c] == 0:                       #@ look
                for x in range(cols):
                    copy[r][x] = 0                      #@ clear
                for y in range(rows):
                    copy[y][c] = 0                      #@ clear
    return copy                                         #@ done
`,
        js: `
function shutPipes(litres) {
  const rows = litres.length, cols = litres[0].length;
  const copy = litres.map((row) => [...row]);           //@ copy
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (litres[r][c] === 0) {                         //@ look
        for (let x = 0; x < cols; x++) copy[r][x] = 0;  //@ clear
        for (let y = 0; y < rows; y++) copy[y][c] = 0;  //@ clear
      }
    }
  }
  return copy;                                          //@ done
}
`,
        java: `
class Solution {
  static int[][] shutPipes(int[][] litres) {
    int rows = litres.length, cols = litres[0].length;
    int[][] copy = new int[rows][];
    for (int r = 0; r < rows; r++) copy[r] = litres[r].clone();   //@ copy
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (litres[r][c] == 0) {                            //@ look
          for (int x = 0; x < cols; x++) copy[r][x] = 0;    //@ clear
          for (int y = 0; y < rows; y++) copy[y][c] = 0;    //@ clear
        }
      }
    }
    return copy;                                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> shutPipes(const vector<vector<int>>& litres) {
  int rows = litres.size(), cols = litres[0].size();
  vector<vector<int>> copy = litres;                        //@ copy
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (litres[r][c] == 0) {                              //@ look
        for (int x = 0; x < cols; x++) copy[r][x] = 0;      //@ clear
        for (int y = 0; y < rows; y++) copy[y][c] = 0;      //@ clear
      }
    }
  }
  return copy;                                              //@ done
}
`,
      },
    },
    {
      id: 'note-rows-and-columns',
      name: 'Note the leaking rows and columns first',
      time: 'O(r · c)', space: 'O(r + c)',
      cost: 'The grid is read once and written once. The two sets hold at most one entry for each row and one for each column.',
      idea: [
        'Split the work in two. In the first walk only look: if a cell is 0, put its row into one set and its column into another one. Nothing is changed yet.',
        'In the second walk each cell asks two questions: is my row in the first set, is my column in the second? If one of them says yes, it becomes 0.',
      ],
      right: 'A plant loses its water exactly if there is a leak somewhere in its row or in its column. After the first walk the two sets answer just that. As nothing was written before, only zeros from the start are in them.',
      use: 'The version to write first. It is short, hard to get wrong, and the two sets are small compared with the grid.',
      views: { litres: { type: 'grid', label: 'litres for each plant' }, badRows: { type: 'set', label: 'rows with a leak' }, badCols: { type: 'set', label: 'columns with a leak' } },
      *steps({ litres }) {
        const grid = litres.map((row) => [...row]), badRows = new Set(), badCols = new Set()
        yield { at: 'begin', say: 'Two empty sets: one for rows with a leak, one for columns. First only look, do not change anything.', vars: {}, litres: names(grid), badRows: { cells: badRows }, badCols: { cells: badCols } }
        for (const [r, row] of grid.entries()) {
          const zeros = range(0, row.length).filter((c) => row[c] === 0)
          for (const c of zeros) { badRows.add(r); badCols.add(c) }
          yield { at: zeros.length ? ['look', 'note'] : 'look', say: zeros.length ? `Row ${r} has a 0 in ${line('column', zeros)}. Note row ${r} and ${line('column', zeros)}.` : `Row ${r} has no 0. Nothing to note.`, vars: { r }, litres: { ...names(grid), tone: { kept: row.map((_, c) => [r, c]), now: zeros.map((c) => [r, c]) } }, badRows: { cells: badRows, tone: zeros.length ? { now: [r] } : {} }, badCols: { cells: badCols, tone: { now: zeros } } }
        }
        for (const [r, row] of grid.entries()) {
          const whole = badRows.has(r), hit = range(0, row.length).filter((c) => whole || badCols.has(c)), rest = row.length - hit.length
          for (const c of hit) row[c] = 0
          yield { at: hit.length ? ['write', 'zero'] : 'write', say: whole ? `Row ${r} is noted. Its pipe is shut, so the whole row becomes 0.` : hit.length ? `Row ${r} is not noted, but ${line('column', hit)} ${hit.length === 1 ? 'is' : 'are'}. ${hit.length === 1 ? 'This plant becomes' : 'These plants become'} 0, ${rest ? `the other ${rest === 1 ? 'one keeps its' : `${rest} keep their`} water` : 'and no plant is left'}.` : `Row ${r} is not noted and none of its columns is. It stays as it is.`, vars: { r }, litres: { ...names(grid), tone: { good: range(0, row.length).filter((c) => !hit.includes(c)).map((c) => [r, c]), pair: hit.map((c) => [r, c]) } }, badRows: { cells: badRows, tone: whole ? { now: [r] } : {} }, badCols: { cells: badCols, tone: whole ? {} : { now: hit } } }
        }
        yield { at: 'done', say: `All rows are written. ${badRows.size ? `Shut off: ${line('row', [...badRows].sort((a, b) => a - b))} and ${line('column', [...badCols].sort((a, b) => a - b))}.` : 'No pipe had to be shut off.'}`, vars: {}, litres: { ...names(grid), tone: { good: grid.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) } }, badRows: { cells: badRows }, badCols: { cells: badCols } }
        return grid
      },
      code: {
        python: `
def shut_pipes(litres):
    bad_rows, bad_cols = set(), set()                   #@ begin
    for r, row in enumerate(litres):
        for c, amount in enumerate(row):
            if amount == 0:                             #@ look
                bad_rows.add(r)                         #@ note
                bad_cols.add(c)                         #@ note

    for r, row in enumerate(litres):
        for c in range(len(row)):
            if r in bad_rows or c in bad_cols:          #@ write
                row[c] = 0                              #@ zero
    return litres                                       #@ done
`,
        js: `
function shutPipes(litres) {
  const rows = litres.length, cols = litres[0].length;
  const badRows = new Set(), badCols = new Set();       //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (litres[r][c] === 0) {                         //@ look
        badRows.add(r);                                 //@ note
        badCols.add(c);                                 //@ note
      }
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (badRows.has(r) || badCols.has(c)) litres[r][c] = 0;   //@ write zero
    }
  }
  return litres;                                        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] shutPipes(int[][] litres) {
    int rows = litres.length, cols = litres[0].length;
    Set<Integer> badRows = new HashSet<>(), badCols = new HashSet<>();   //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (litres[r][c] == 0) {                            //@ look
          badRows.add(r);                                   //@ note
          badCols.add(c);                                   //@ note
        }
      }
    }
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (badRows.contains(r) || badCols.contains(c)) litres[r][c] = 0;   //@ write zero
      }
    }
    return litres;                                          //@ done
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<vector<int>> shutPipes(vector<vector<int>> litres) {
  int rows = litres.size(), cols = litres[0].size();
  unordered_set<int> badRows, badCols;                      //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (litres[r][c] == 0) {                              //@ look
        badRows.insert(r);                                  //@ note
        badCols.insert(c);                                  //@ note
      }
    }
  }
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (badRows.count(r) || badCols.count(c)) litres[r][c] = 0;   //@ write zero
    }
  }
  return litres;                                            //@ done
}
`,
      },
    },
    {
      id: 'notes-in-the-first-row-and-column',
      name: 'Keep the notes in the first row and column',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Again one walk to look and one to write. The notes stand in the grid itself, so apart from it there are only two variables. The given grid is changed.',
      idea: [
        'The two sets need one place per row and one per column. The grid has just that: the first cell of each row and the first cell of each column. Write a 0 there as the note for “this pipe is leaking”. It destroys nothing, because this cell becomes 0 anyway.',
        'One thing would get lost: whether the first row and the first column had a leak of their own. So look at these two before anything else and remember it in two variables.',
        'Then note, then clear the inner cells by the notes, and clear the first row and column last of all.',
      ],
      right: 'A note is only written where the whole row or column gets cleared, so no number is lost that is still needed. The inner cells read notes that nobody has changed since, and the first row and column are touched only after the last note was read. Their own leaks were remembered before the first note was written.',
      use: 'When memory is short, or when you are asked to manage without a second list. Otherwise the two sets are easier to read.',
      views: { litres: { type: 'grid', label: 'plants, notes in row 0 and column 0' } },
      *steps({ litres }) {
        const grid = litres.map((row) => [...row]), rows = grid.length, cols = grid[0].length, edge = [...range(0, cols).map((c) => [0, c]), ...range(1, rows).map((r) => [r, 0])]
        const rowLeaks = grid[0].includes(0), colLeaks = grid.some((row) => row[0] === 0), vars = { rowLeaks, colLeaks }
        const draw = (at, say, tone) => ({ at, say, vars, litres: { ...names(grid), tone } })
        yield draw('own', `Row 0 and column 0 will hold the notes for all others. Before that, remember whether they have a leak themselves: row 0 ${rowLeaks ? 'has a 0' : 'has none'}, column 0 ${colLeaks ? 'has a 0' : 'has none'}.`, { pair: edge, now: edge.filter(([r, c]) => grid[r][c] === 0) })
        for (let r = 1; r < rows; r++) {
          const zeros = range(1, cols).filter((c) => grid[r][c] === 0)
          for (const c of zeros) { grid[r][0] = 0; grid[0][c] = 0 }
          yield draw(zeros.length ? ['look', 'note'] : 'look', zeros.length ? `Row ${r} has a 0 in ${line('column', zeros)}. Note it: a 0 at the beginning of row ${r} and one at the top of ${line('column', zeros)}.` : `${cols > 1 ? `Row ${r} has no 0 behind its first cell` : `Row ${r} has only its first cell`}. No note.`, { kept: range(1, cols).map((c) => [r, c]), now: zeros.map((c) => [r, c]), pair: zeros.length ? [[r, 0], ...zeros.map((c) => [0, c])] : [] })
        }
        for (let r = 1; r < rows; r++) {
          const whole = grid[r][0] === 0, tops = range(1, cols).filter((c) => grid[0][c] === 0), hit = whole ? range(1, cols) : tops
          for (const c of hit) grid[r][c] = 0
          yield draw(hit.length ? ['write', 'zero'] : 'write', whole ? `Row ${r} begins with a 0. That is a note for the whole row, so all its cells become 0.` : hit.length ? `Row ${r} begins with ${grid[r][0]}, so it stays open. But ${line('column', hit)} ${hit.length === 1 ? 'has' : 'have'} a 0 on top. ${hit.length === 1 ? 'This cell becomes' : 'These cells become'} 0.` : `Row ${r} has no 0 at its beginning, and none on top of its inner columns. It stays as it is.`, { pair: whole ? [[r, 0]] : tops.map((c) => [0, c]), now: hit.map((c) => [r, c]), good: whole ? [] : range(0, cols).filter((c) => !hit.includes(c)).map((c) => [r, c]) })
        }
        if (rowLeaks) grid[0].fill(0)
        yield draw(rowLeaks ? ['row', 'zero-row'] : 'row', rowLeaks ? 'The notes are not needed any more. Row 0 had a leak of its own, so all of it becomes 0.' : 'Row 0 had no leak of its own. It keeps its numbers, except where a column was shut off.', { [rowLeaks ? 'now' : 'good']: range(0, cols).map((c) => [0, c]) })
        if (colLeaks) for (const row of grid) row[0] = 0
        yield draw(colLeaks ? ['column', 'zero-column'] : 'column', colLeaks ? 'Column 0 had a leak of its own too, so all of it becomes 0.' : 'Column 0 had no leak of its own. It keeps its numbers, except where a row was shut off.', { [colLeaks ? 'now' : 'good']: range(0, rows).map((r) => [r, 0]) })
        yield draw('done', 'The grid itself is the answer. No second list was needed.', { good: grid.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) })
        return grid
      },
      code: {
        python: `
def shut_pipes(litres):
    rows, cols = len(litres), len(litres[0])
    row_leaks = 0 in litres[0]                          #@ own
    col_leaks = any(row[0] == 0 for row in litres)      #@ own

    for r in range(1, rows):
        for c in range(1, cols):
            if litres[r][c] == 0:                       #@ look
                litres[r][0] = litres[0][c] = 0         #@ note

    for r in range(1, rows):
        for c in range(1, cols):
            if litres[r][0] == 0 or litres[0][c] == 0:   #@ write
                litres[r][c] = 0                        #@ zero

    if row_leaks:                                       #@ row
        litres[0] = [0] * cols                          #@ zero-row
    if col_leaks:                                       #@ column
        for row in litres:
            row[0] = 0                                  #@ zero-column
    return litres                                       #@ done
`,
        js: `
function shutPipes(litres) {
  const rows = litres.length, cols = litres[0].length;
  const rowLeaks = litres[0].includes(0);               //@ own
  const colLeaks = litres.some((row) => row[0] === 0);  //@ own

  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      if (litres[r][c] === 0) {                         //@ look
        litres[r][0] = litres[0][c] = 0;                //@ note
      }
    }
  }
  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      if (litres[r][0] === 0 || litres[0][c] === 0) litres[r][c] = 0;   //@ write zero
    }
  }

  if (rowLeaks) litres[0].fill(0);                      //@ row zero-row
  if (colLeaks) for (const row of litres) row[0] = 0;   //@ column zero-column
  return litres;                                        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] shutPipes(int[][] litres) {
    int rows = litres.length, cols = litres[0].length;
    boolean rowLeaks = false, colLeaks = false;
    for (int x : litres[0]) rowLeaks |= x == 0;             //@ own
    for (int[] row : litres) colLeaks |= row[0] == 0;       //@ own

    for (int r = 1; r < rows; r++) {
      for (int c = 1; c < cols; c++) {
        if (litres[r][c] == 0) {                            //@ look
          litres[r][0] = litres[0][c] = 0;                  //@ note
        }
      }
    }
    for (int r = 1; r < rows; r++) {
      for (int c = 1; c < cols; c++) {
        if (litres[r][0] == 0 || litres[0][c] == 0) litres[r][c] = 0;   //@ write zero
      }
    }

    if (rowLeaks) Arrays.fill(litres[0], 0);                //@ row zero-row
    if (colLeaks) for (int[] row : litres) row[0] = 0;      //@ column zero-column
    return litres;                                          //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> shutPipes(vector<vector<int>> litres) {
  int rows = litres.size(), cols = litres[0].size();
  bool rowLeaks = false, colLeaks = false;
  for (int x : litres[0]) rowLeaks |= x == 0;               //@ own
  for (const auto& row : litres) colLeaks |= row[0] == 0;   //@ own

  for (int r = 1; r < rows; r++) {
    for (int c = 1; c < cols; c++) {
      if (litres[r][c] == 0) {                              //@ look
        litres[r][0] = litres[0][c] = 0;                    //@ note
      }
    }
  }
  for (int r = 1; r < rows; r++) {
    for (int c = 1; c < cols; c++) {
      if (litres[r][0] == 0 || litres[0][c] == 0) litres[r][c] = 0;   //@ write zero
    }
  }

  if (rowLeaks) litres[0].assign(cols, 0);                  //@ row zero-row
  if (colLeaks) for (auto& row : litres) row[0] = 0;        //@ column zero-column
  return litres;                                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Clears at once and then takes the new zeros for old ones',
      js: `
function shutPipes(litres) {
  for (let r = 0; r < litres.length; r++) for (let c = 0; c < litres[0].length; c++) {
    if (litres[r][c] !== 0) continue;
    for (let x = 0; x < litres[0].length; x++) litres[r][x] = 0;
    for (let y = 0; y < litres.length; y++) litres[y][c] = 0;
  }
  return litres;
}
`,
    },
    {
      name: 'Lets the corner stand for the first row and the first column',
      js: `
function shutPipes(litres) {
  const rows = litres.length, cols = litres[0].length;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (litres[r][c] === 0) litres[r][0] = litres[0][c] = 0;
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) if (litres[r][0] === 0 || litres[0][c] === 0) litres[r][c] = 0;
  if (litres[0][0] === 0) { litres[0].fill(0); for (const row of litres) row[0] = 0; }
  return litres;
}
`,
    },
    {
      name: 'Clears the first row before its notes were used',
      js: `
function shutPipes(litres) {
  const rows = litres.length, cols = litres[0].length;
  const rowLeaks = litres[0].includes(0), colLeaks = litres.some((row) => row[0] === 0);
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) if (litres[r][c] === 0) litres[r][0] = litres[0][c] = 0;
  if (rowLeaks) litres[0].fill(0);
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) if (litres[r][0] === 0 || litres[0][c] === 0) litres[r][c] = 0;
  if (colLeaks) for (const row of litres) row[0] = 0;
  return litres;
}
`,
    },
    {
      name: 'Shuts off the row but forgets the column',
      js: `
function shutPipes(litres) {
  return litres.map((row) => (row.includes(0) ? row.map(() => 0) : row));
}
`,
    },
  ],
  mistakes: [
    { title: 'Clearing while still looking', text: 'The zeros you have just written look like leaks when you come to them. Each one clears another row and column, and in the end often the whole grid is 0. Look first, then write.', wrong: 'Clears at once and then takes the new zeros for old ones', shows: { litres: [[0, 1], [1, 1]] } },
    { title: 'Using the corner for two notes', text: 'The first cell of row 0 is also the first cell of column 0. A single 0 there cannot say which of the two has the leak. That is why two variables are needed.', wrong: 'Lets the corner stand for the first row and the first column', shows: { litres: [[5, 0], [5, 5]] } },
    { title: 'Clearing the notes too early', text: 'As long as inner cells are left, the first row and the first column are still needed as notes. If row 0 is cleared before, every column seems to have a leak.', wrong: 'Clears the first row before its notes were used', shows: { litres: [[5, 0, 5], [5, 5, 5]] } },
    { title: 'Thinking of the rows only', text: 'Every plant sits on two pipes. A 0 shuts off the row and the column.', wrong: 'Shuts off the row but forgets the column', shows: { litres: [[0], [5]] } },
  ],
  questions: [
    { q: 'Why may the first cell of a row be overwritten with a note?', a: 'Because a note is written only if the row has a leak. Then this cell becomes 0 anyway, so the note is already its final value.' },
    { q: 'Can I mark cells with -1 instead?', a: 'Yes, if -1 can never be a real value. Mark all cells to be cleared that were not 0 before, and turn the marks into zeros at the end. But then each 0 writes its whole row and column again, which is slower.' },
    { q: 'Is it possible with a single variable?', a: 'Yes. Let the corner be the note for row 0 and use a variable for column 0 only. Then the last walk has to go from the last row up to the first, and in each row from right to left, so that the notes are read before they are cleared.' },
    { q: 'Does it matter whether I return a new grid or change the old one?', a: 'Not for the answer. If somebody else still needs the old numbers, work with a copy. The last way is worth it only when the grid may be changed.' },
  ],
  related: ['cells-that-live-and-die', 'turn-a-grid-by-a-quarter'],
}
