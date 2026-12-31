const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const list = (words) => words.join(', ').replace(/, (?=[^,]*$)/, ' and ')
// the cells of slanted row d in the order in which they are stitched
const slanted = (rows, cols, d) => {
  const top = Math.max(0, d - cols + 1), bottom = Math.min(d, rows - 1), down = range(bottom - top + 1, top).map((r) => [r, d - r])
  return d % 2 ? down.reverse() : down
}
const thread = (rows, cols, upTo = rows + cols - 1) => range(upTo).flatMap((d) => slanted(rows, cols, d))
const arrowsOf = (way) => way.slice(1).map((p, i) => [way[i], p])

export default {
  rank: 572,
  title: 'Read a grid along the diagonals',
  known: ['zigzag scan'],
  also: ['diagonal traverse', 'zigzag traversal of a matrix', 'anti-diagonal order'],
  level: 'medium',
  tags: ['matrix', 'simulation', 'hash map'],
  topics: ['arrays'],
  about: 'Stitch a pattern in slanted rows, up one of them and down the next. In which order do the colours come?',

  task: [
    'An embroidery pattern is a grid: `pattern[r][c]` is the number of the colour in row `r` and column `c`. It is stitched in slanted rows, and the thread never jumps.',
    'The first stitch is the cell at the upper left. Then the needle goes one cell down and stitches slanted up to the right, until it reaches the edge. There it goes on to the neighbouring slanted row and stitches down to the left, then up again, and so on in turn, to the cell at the lower right.',
    'Return the numbers of the colours in the order of the stitches. The pattern need not be square.',
  ],
  call: {
    name: 'stitchOrder',
    takes: { pattern: { type: 'int[][]', label: 'Pattern, row by row', min: 0, max: 99, least: 1, upTo: 150, most: 5 } },
    gives: 'int[]',
    valid({ pattern }) {
      if (!pattern[0].length || pattern.some((row) => row.length !== pattern[0].length)) return 'Pattern: all rows need the same number of cells, at least one.'
      if (pattern[0].length > 150) return 'Pattern: at most 150 cells in a row.'
    },
  },
  examples: [
    { in: { pattern: [[4, 1, 7, 3], [8, 2, 9, 5], [6, 12, 10, 11]] }, out: [4, 8, 1, 7, 2, 6, 12, 9, 3, 5, 10, 11], why: 'After the 4 the needle goes up over 8 and 1, down over 7, 2 and 6, up over 12, 9 and 3, down over 5 and 10, and ends at 11.' },
    { in: { pattern: [[5, 3], [8, 6], [2, 9]] }, out: [5, 8, 3, 6, 2, 9], why: 'The slanted rows are 5, then 8 and 3 upwards, then 6 and 2 downwards, then 9.' },
    { in: { pattern: [[9, 8, 7]] }, out: [9, 8, 7], why: 'In a single row every slanted row has one cell only.' },
  ],
  limits: [
    { is: '1 to 150 rows and 1 to 150 columns', so: 'That is up to 22,500 cells in 299 slanted rows. Going through the whole grid for each of them takes almost 7 million looks.' },
    { is: 'Each number between 0 and 99', so: 'The same colour can appear many times, so a cell cannot be found by its number.' },
  ],
  hints: [
    'Write row and column next to each cell of one slanted row. What do all these pairs have in common?',
    'Row plus column is the same for all cells of a slanted row, and it grows by 1 from one slanted row to the next. So every cell can be told at once to which one it belongs.',
    'In slanted row `d` the cell in row `r` has column `d - r`. For which rows does this column exist in the grid?',
  ],
  asks: {
    views: { pattern: { type: 'grid', label: 'pattern' }, out: { type: 'items', label: 'order of the colours' } },
    *steps({ pattern }) {
      const rows = pattern.length, cols = pattern[0].length, way = thread(rows, cols), read = (n) => way.slice(0, n).map(([r, c]) => pattern[r][c])
      const draw = (say, tone, arrows, n) => ({ say, pattern: { ...named(pattern), tone, arrows }, out: { cells: read(n), tone: { now: range(n).slice(-Object.values(tone)[0].length) } } })
      yield draw('A pattern with 3 rows and 4 columns. The first stitch is at the upper left, colour 4.', { now: [[0, 0]] }, [], 1)
      yield draw('Then one cell down, and slanted up to the right: 8, 1.', { now: [[1, 0], [0, 1]], kept: [[0, 0]] }, arrowsOf(way.slice(0, 3)), 3)
      yield draw('At the edge one cell on, and slanted down to the left: 7, 2, 6.', { now: way.slice(3, 6), kept: way.slice(0, 3) }, arrowsOf(way.slice(2, 6)), 6)
      yield { say: 'Going from the 1 back down to the left edge and stitching up again would be wrong: the thread must not jump.', pattern: { ...named(pattern), tone: { bad: [[0, 1], [2, 0]] }, arrows: [[[0, 1], [2, 0]]] }, out: { cells: read(3), tone: {} } }
      yield { say: 'So it goes on, up and down in turn, to the lower right. Asked for is the list of all colours in this order.', pattern: { ...named(pattern), tone: { good: way }, arrows: arrowsOf(way) }, out: { cells: read(way.length), tone: { good: range(way.length) } } }
    },
  },
  cases: [
    { name: 'A single cell', in: { pattern: [[7]] } },
    { name: 'A single column', in: { pattern: [[3], [1], [4], [1]] } },
    { name: 'Two by two', in: { pattern: [[1, 2], [3, 4]] } },
    { name: 'Three by three', in: { pattern: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] } },
    { name: 'Four by four', in: { pattern: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]] } },
    { name: 'Wide and low', in: { pattern: [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]] } },
    { name: 'High and narrow', in: { pattern: [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]] } },
    { name: 'Four rows, five columns', in: { pattern: [[10, 11, 12, 13, 14], [20, 21, 22, 23, 24], [30, 31, 32, 33, 34], [40, 41, 42, 43, 44]] } },
    { name: 'All cells of one colour', in: { pattern: [[5, 5, 5], [5, 5, 5]] } },
  ],
  large: [150],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 5)
    return { pattern: r.list(rows, () => r.ints(cols, 0, n ? 99 : 30)) }
  },
  worst: (n) => ({ pattern: range(n).map((r) => range(n).map((c) => (r * 7 + c * 3) % 100)) }),

  approaches: [
    {
      id: 'whole-grid-for-each-row',
      name: 'Look through the grid for each slanted row',
      time: 'O(r · c · (r + c))', space: 'O(min(r, c))',
      cost: 'With r rows and c columns there are r + c − 1 slanted rows. For each of them all r · c cells are looked at, and most of them do not belong to it. Beside the answer only the cells of one slanted row are kept.',
      idea: [
        'In a slanted row each cell lies one row higher and one column further right than the one before. So row plus column always gives the same sum. The first slanted row has the sum 0, the next one 1, and the cell at the lower right has the largest sum.',
        'Take one sum after the other, go through the whole grid and pick the cells with this sum. They are found from top to bottom. For an odd sum the needle goes upwards, so turn these around.',
      ],
      right: 'Every cell has exactly one sum, so it is picked once and in the right slanted row. Two cells of a slanted row never lie in the same row of the grid, so reading from top to bottom gives their order without a doubt.',
      use: 'To understand the sums. For more than a handful of cells the drawers of the next way do the same work in one walk.',
      views: { pattern: { type: 'grid', label: 'pattern' }, out: { type: 'items', label: 'order of the colours' } },
      *steps({ pattern }) {
        const rows = pattern.length, cols = pattern[0].length, all = thread(rows, cols), out = []
        let looks = 0
        const draw = (at, say, tone, arrows, light = {}) => ({ at, say, vars: { looks }, pattern: { ...named(pattern), tone, arrows }, out: { cells: out, tone: light } })
        yield draw('begin', `Row plus column runs from 0 at the upper left to ${rows + cols - 2} at the lower right. Look for one sum after the other.`, {}, [])
        for (let d = 0; d < rows + cols - 1; d++) {
          const mine = slanted(rows, cols, d), before = out.length
          mine.forEach(([r, c]) => out.push(pattern[r][c]))
          looks += rows * cols
          yield draw(d % 2 ? ['pick', 'turn'] : 'pick', `Sum ${d}: look at ${all.length === 1 ? 'the only cell' : `all ${all.length} cells`}, ${mine.length === 1 ? 'one of them has' : `${mine.length} of them have`} it. ${mine.length === 1 ? `It is the ${pattern[mine[0][0]][mine[0][1]]}.` : `${d % 2 ? `${d} is odd, so turn them around and go up` : `${d} is even, so go down`}: ${list(mine.map(([r, c]) => pattern[r][c]))}.`}`, { now: mine, gone: all.filter(([r, c]) => r + c !== d) }, arrowsOf(mine), { now: range(mine.length, before), kept: range(before) })
        }
        yield draw('end', `All sums are done. That took ${looks} looks for ${all.length === 1 ? '1 cell' : `${all.length} cells`}.`, { good: all }, arrowsOf(all), { good: range(out.length) })
        return out
      },
      code: {
        python: `
def stitch_order(pattern):
    rows, cols = len(pattern), len(pattern[0])
    out = []                                      #@ begin
    for d in range(rows + cols - 1):
        found = []
        for r in range(rows):
            for c in range(cols):
                if r + c == d:
                    found.append(pattern[r][c])   #@ pick
        if d % 2 == 1:
            found.reverse()                       #@ turn
        out.extend(found)
    return out                                    #@ end
`,
        js: `
function stitchOrder(pattern) {
  const rows = pattern.length, cols = pattern[0].length;
  const out = [];                                 //@ begin
  for (let d = 0; d < rows + cols - 1; d++) {
    const found = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r + c === d) found.push(pattern[r][c]);   //@ pick
      }
    }
    if (d % 2 === 1) found.reverse();             //@ turn
    out.push(...found);
  }
  return out;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] stitchOrder(int[][] pattern) {
    int rows = pattern.length, cols = pattern[0].length;
    int[] out = new int[rows * cols];             //@ begin
    int filled = 0;                               //@ begin
    for (int d = 0; d < rows + cols - 1; d++) {
      List<Integer> found = new ArrayList<>();
      for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
          if (r + c == d) found.add(pattern[r][c]);   //@ pick
        }
      }
      if (d % 2 == 1) Collections.reverse(found);   //@ turn
      for (int x : found) out[filled++] = x;
    }
    return out;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> stitchOrder(const vector<vector<int>>& pattern) {
  int rows = pattern.size(), cols = pattern[0].size();
  vector<int> out;                                //@ begin
  for (int d = 0; d < rows + cols - 1; d++) {
    vector<int> found;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (r + c == d) found.push_back(pattern[r][c]);   //@ pick
      }
    }
    if (d % 2 == 1) reverse(found.begin(), found.end());   //@ turn
    out.insert(out.end(), found.begin(), found.end());
  }
  return out;                                     //@ end
}
`,
      },
    },
    {
      id: 'a-drawer-for-each-sum',
      name: 'Put every cell into the drawer of its sum',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every cell goes into its drawer once and is taken out once. The drawers hold a copy of the whole grid.',
      idea: [
        'Turn the work around. Do not search the cells of a slanted row, but ask each cell where it belongs. The answer is row plus column.',
        'Set up one drawer for each sum. Walk through the grid once, row by row, and put every number into the drawer of its sum. Then empty the drawers one after the other, those with an odd sum from the back to the front.',
      ],
      right: 'All cells of a slanted row have the same sum and land in the same drawer, and no other cell gets in there. The grid is read from top to bottom, so each drawer is filled from the upper end of its slanted row to the lower one. Emptying it backwards is therefore the way up.',
      use: 'When speed counts and memory does not. The same trick sorts anything into groups that can be worked out from the thing itself.',
      views: { pattern: { type: 'grid', label: 'pattern' }, drawers: { type: 'grid', label: 'one drawer below each sum' }, out: { type: 'items', label: 'order of the colours' } },
      *steps({ pattern }) {
        const rows = pattern.length, cols = pattern[0].length, count = rows + cols - 1, drawers = range(count).map(() => []), out = [], high = Math.min(rows, cols)
        const emptied = (d) => range(d).flatMap((x) => range(high).map((i) => [i, x]))
        const draw = (at, say, tone, put = {}, light = {}, arrows = []) => ({ at, say, pattern: { ...named(pattern), tone, arrows }, drawers: { rows: range(high).map((i) => drawers.map((x) => x[i] ?? '')), top: range(count), tone: put }, out: { cells: out, tone: light } })
        yield draw('begin', `The sums run from 0 to ${count - 1}, so ${count === 1 ? 'one drawer is' : `${count} drawers are`} needed.`, {})
        for (let r = 0; r < rows; r++) {
          pattern[r].forEach((x, c) => drawers[r + c].push(x))
          yield draw('put', `Row ${r}: ${cols === 1 ? `the ${pattern[r][0]} goes into drawer ${r}` : `the ${pattern[r][0]} goes into drawer ${r}, each further number one drawer to the right`}.`, { now: range(cols).map((c) => [r, c]), kept: range(r).flatMap((y) => range(cols).map((c) => [y, c])) }, { now: range(cols).map((c) => [drawers[r + c].length - 1, r + c]) })
        }
        for (let d = 0; d < count; d++) {
          const before = out.length, mine = slanted(rows, cols, d), way = drawers[d].map((_, i) => [i, d])
          out.push(...(d % 2 ? [...drawers[d]].reverse() : drawers[d]))
          yield draw(['empty', d % 2 ? 'back' : 'front'], `Drawer ${d}: ${way.length === 1 ? `only the ${drawers[d][0]}.` : `${d % 2 ? 'an odd sum, so from the back to the front' : 'an even sum, so from the front to the back'}: ${list(out.slice(before))}.`}`, { now: mine }, { now: way, gone: emptied(d) }, { now: range(way.length, before), kept: range(before) }, arrowsOf(mine))
        }
        yield draw('end', 'All drawers are empty, and every number was moved twice.', { good: thread(rows, cols) }, { gone: emptied(count) }, { good: range(out.length) }, arrowsOf(thread(rows, cols)))
        return out
      },
      code: {
        python: `
def stitch_order(pattern):
    rows, cols = len(pattern), len(pattern[0])
    drawers = [[] for _ in range(rows + cols - 1)]    #@ begin
    for r in range(rows):
        for c in range(cols):
            drawers[r + c].append(pattern[r][c])      #@ put
    out = []
    for d, drawer in enumerate(drawers):              #@ empty
        if d % 2 == 0:
            out.extend(drawer)                        #@ front
        else:
            out.extend(reversed(drawer))              #@ back
    return out                                        #@ end
`,
        js: `
function stitchOrder(pattern) {
  const rows = pattern.length, cols = pattern[0].length;
  const drawers = Array.from({ length: rows + cols - 1 }, () => []);   //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      drawers[r + c].push(pattern[r][c]);             //@ put
    }
  }
  const out = [];
  for (let d = 0; d < drawers.length; d++) {          //@ empty
    if (d % 2 === 0) out.push(...drawers[d]);         //@ front
    else out.push(...drawers[d].reverse());           //@ back
  }
  return out;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] stitchOrder(int[][] pattern) {
    int rows = pattern.length, cols = pattern[0].length;
    List<List<Integer>> drawers = new ArrayList<>();              //@ begin
    for (int d = 0; d < rows + cols - 1; d++) drawers.add(new ArrayList<>());   //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        drawers.get(r + c).add(pattern[r][c]);                    //@ put
      }
    }
    int[] out = new int[rows * cols];
    int filled = 0;
    for (int d = 0; d < drawers.size(); d++) {                    //@ empty
      List<Integer> drawer = drawers.get(d);
      int n = drawer.size();
      for (int i = 0; i < n; i++) {
        if (d % 2 == 0) out[filled++] = drawer.get(i);            //@ front
        else out[filled++] = drawer.get(n - 1 - i);               //@ back
      }
    }
    return out;                                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stitchOrder(const vector<vector<int>>& pattern) {
  int rows = pattern.size(), cols = pattern[0].size();
  vector<vector<int>> drawers(rows + cols - 1);       //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      drawers[r + c].push_back(pattern[r][c]);        //@ put
    }
  }
  vector<int> out;
  for (int d = 0; d < (int)drawers.size(); d++) {     //@ empty
    const vector<int>& drawer = drawers[d];
    if (d % 2 == 0) out.insert(out.end(), drawer.begin(), drawer.end());   //@ front
    else out.insert(out.end(), drawer.rbegin(), drawer.rend());            //@ back
  }
  return out;                                         //@ end
}
`,
      },
    },
    {
      id: 'work-out-both-ends',
      name: 'Work out where each slanted row ends',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Each cell is visited once, in the order in which it is needed. Nothing is stored but the answer.',
      idea: [
        'If you know the highest and the lowest row that a slanted row reaches, you can walk along it directly. In slanted row `d` the cell in row `r` stands in column `d - r`, since the two add up to `d`.',
        'This column has to exist. It must not be negative, so `r` is at most `d`. It must not lie beyond the last column, so `r` is at least `d - (cols - 1)`. And `r` itself has to be a row of the grid, from 0 to `rows - 1`.',
        'So the slanted row goes from row `max(0, d - cols + 1)` to row `min(d, rows - 1)`. For an even `d` walk down from the first to the second, for an odd one walk up.',
      ],
      right: 'The two bounds are exactly the conditions that row and column lie inside the grid. So each step meets a cell that exists, and none of the slanted row is left out. As `d` takes every sum once, every cell is stitched once.',
      use: 'When no memory should be spent. The formula for the two ends is needed again whenever a table is filled along its diagonals.',
      views: { pattern: { type: 'grid', label: 'pattern' }, out: { type: 'items', label: 'order of the colours' } },
      *steps({ pattern }) {
        const rows = pattern.length, cols = pattern[0].length, all = thread(rows, cols), out = []
        const draw = (at, say, vars, tone, light = {}, arrows = []) => ({ at, say, vars, pattern: { ...named(pattern), tone, arrows }, out: { cells: out, tone: light } })
        yield draw('begin', `${rows} ${rows === 1 ? 'row' : 'rows'} and ${cols} ${cols === 1 ? 'column' : 'columns'} make ${rows} + ${cols} − 1 = ${rows + cols - 1} slanted ${rows + cols === 2 ? 'row' : 'rows'}. Slanted row 0 is the cell at the upper left.`, {}, {})
        for (let d = 0; d < rows + cols - 1; d++) {
          const mine = slanted(rows, cols, d), top = Math.max(0, d - cols + 1), bottom = Math.min(d, rows - 1), before = out.length, done = all.slice(0, before)
          const why = [top ? `above row ${top} the column would be larger than ${cols - 1}` : 'it begins in row 0', bottom < d ? `row ${bottom} is the last one` : `below row ${bottom} the column would be negative`]
          yield draw('ends', `Slanted row ${d} reaches from row ${top} to row ${bottom}: ${why.join(', and ')}.`, { d, top, bottom }, { kept: done, pair: [[top, d - top], [bottom, d - bottom]] }, { kept: range(before) })
          mine.forEach(([r, c]) => out.push(pattern[r][c]))
          yield draw(d % 2 ? 'up' : 'down', `${mine.length === 1 ? `It is a single cell, the ${pattern[mine[0][0]][mine[0][1]]}.` : `${d} is ${d % 2 ? 'odd, so walk up' : 'even, so walk down'}: ${list(mine.map(([r, c]) => pattern[r][c]))}. The column is always ${d} minus the row.`}`, { d, top, bottom }, { kept: done, now: mine }, { now: range(mine.length, before), kept: range(before) }, arrowsOf(before ? [all[before - 1], ...mine] : mine))
        }
        yield draw('end', `The last stitch is at the lower right. All ${out.length === 1 ? 'is' : `${out.length} cells are`} done in the order of the thread.`, {}, { good: all }, { good: range(out.length) }, arrowsOf(all))
        return out
      },
      code: {
        python: `
def stitch_order(pattern):
    rows, cols = len(pattern), len(pattern[0])
    out = []                                      #@ begin
    for d in range(rows + cols - 1):
        top = max(0, d - cols + 1)                #@ ends
        bottom = min(d, rows - 1)                 #@ ends
        if d % 2 == 0:
            for r in range(top, bottom + 1):
                out.append(pattern[r][d - r])     #@ down
        else:
            for r in range(bottom, top - 1, -1):
                out.append(pattern[r][d - r])     #@ up
    return out                                    #@ end
`,
        js: `
function stitchOrder(pattern) {
  const rows = pattern.length, cols = pattern[0].length;
  const out = [];                                 //@ begin
  for (let d = 0; d < rows + cols - 1; d++) {
    const top = Math.max(0, d - cols + 1);        //@ ends
    const bottom = Math.min(d, rows - 1);         //@ ends
    if (d % 2 === 0) {
      for (let r = top; r <= bottom; r++) out.push(pattern[r][d - r]);   //@ down
    } else {
      for (let r = bottom; r >= top; r--) out.push(pattern[r][d - r]);   //@ up
    }
  }
  return out;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] stitchOrder(int[][] pattern) {
    int rows = pattern.length, cols = pattern[0].length;
    int[] out = new int[rows * cols];             //@ begin
    int filled = 0;                               //@ begin
    for (int d = 0; d < rows + cols - 1; d++) {
      int top = Math.max(0, d - cols + 1);        //@ ends
      int bottom = Math.min(d, rows - 1);         //@ ends
      if (d % 2 == 0) {
        for (int r = top; r <= bottom; r++) out[filled++] = pattern[r][d - r];   //@ down
      } else {
        for (int r = bottom; r >= top; r--) out[filled++] = pattern[r][d - r];   //@ up
      }
    }
    return out;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> stitchOrder(const vector<vector<int>>& pattern) {
  int rows = pattern.size(), cols = pattern[0].size();
  vector<int> out;                                //@ begin
  for (int d = 0; d < rows + cols - 1; d++) {
    int top = max(0, d - cols + 1);               //@ ends
    int bottom = min(d, rows - 1);                //@ ends
    if (d % 2 == 0) {
      for (int r = top; r <= bottom; r++) out.push_back(pattern[r][d - r]);   //@ down
    } else {
      for (int r = bottom; r >= top; r--) out.push_back(pattern[r][d - r]);   //@ up
    }
  }
  return out;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stitches every slanted row downwards',
      js: `
function stitchOrder(pattern) {
  const rows = pattern.length, cols = pattern[0].length, out = [];
  for (let d = 0; d < rows + cols - 1; d++) {
    for (let r = Math.max(0, d - cols + 1); r <= Math.min(d, rows - 1); r++) out.push(pattern[r][d - r]);
  }
  return out;
}
`,
    },
    {
      name: 'Goes down first and then up',
      js: `
function stitchOrder(pattern) {
  const drawers = [];
  pattern.forEach((row, r) => row.forEach((x, c) => { (drawers[r + c] = drawers[r + c] || []).push(x); }));
  return drawers.flatMap((drawer, d) => (d % 2 === 0 ? drawer.reverse() : drawer));
}
`,
    },
    {
      name: 'Works out the ends as if the grid were square',
      js: `
function stitchOrder(pattern) {
  const n = pattern.length, out = [];
  for (let d = 0; d < 2 * n - 1; d++) {
    const top = Math.max(0, d - n + 1), bottom = Math.min(d, n - 1);
    if (d % 2 === 0) for (let r = top; r <= bottom; r++) out.push(pattern[r][d - r]);
    else for (let r = bottom; r >= top; r--) out.push(pattern[r][d - r]);
  }
  return out.filter((x) => x !== undefined);
}
`,
    },
    {
      name: 'Leaves out the slanted rows that begin at the lower edge',
      js: `
function stitchOrder(pattern) {
  const rows = pattern.length, cols = pattern[0].length, out = [];
  for (let d = 0; d < rows; d++) {
    const mine = [];
    for (let r = 0; r <= d; r++) if (d - r < cols) mine.push(pattern[r][d - r]);
    out.push(...(d % 2 ? mine.reverse() : mine));
  }
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Always walking in the same direction', text: 'Then the thread would have to jump back to the other edge after each slanted row. The direction changes every time, and the sum tells it: odd means up.', wrong: 'Stitches every slanted row downwards', shows: { pattern: [[1, 2], [3, 4]] } },
    { title: 'Mixing up the two directions', text: 'The second stitch lies below the first one, not beside it. So slanted row 1 goes up. A look at the first three stitches settles which half has to be turned around.', wrong: 'Goes down first and then up', shows: { pattern: [[1, 2], [3, 4]] } },
    { title: 'Counting on a square', text: 'The upper bound of the rows comes from the number of rows, the lower one from the number of columns. In a square the two are equal, and a mix-up does no harm there.', wrong: 'Works out the ends as if the grid were square', shows: { pattern: [[1, 2, 3, 4]] } },
    { title: 'Stopping at the corner', text: 'A slanted row can begin at the left edge, but also at the lower one. There are rows plus columns minus 1 of them, not just as many as rows.', wrong: 'Leaves out the slanted rows that begin at the lower edge', shows: { pattern: [[1, 2], [3, 4]] } },
  ],
  questions: [
    { q: 'What is a zigzag scan used for?', a: 'In picture files such as JPEG, blocks of 8 by 8 numbers are written in such an order, only that the first step goes to the right there. After the step before it, the large numbers stand at the upper left and mostly zeros at the lower right. Read like this, the zeros come in one long run at the end, and that takes hardly any room.' },
    { q: 'Can I also walk from cell to cell with a rule for the edges?', a: 'Yes. Going up, the next cell is one row higher and one column further. If you stand in the last column, step down and turn, otherwise if you stand in row 0, step to the right and turn. Ask for the last column first, because at the corner only the step down is possible. Going down it is the same with rows and columns swapped.' },
    { q: 'What if all slanted rows should be read in the same direction?', a: 'Then leave out the question whether the sum is odd and use one of the two loops for all of them.' },
    { q: 'What about the diagonals that run the other way?', a: 'From the upper left to the lower right it is not the sum that stays the same, but column minus row. This number can be negative, so add `rows - 1` before you use it as the number of a drawer.' },
    { q: 'How long is the longest slanted row?', a: 'As long as the shorter side of the grid. The cells of a slanted row all lie in different rows and in different columns, so there cannot be more of them.' },
  ],
  related: ['read-a-grid-in-a-spiral', 'same-value-along-every-diagonal', 'swap-rows-and-columns'],
}
