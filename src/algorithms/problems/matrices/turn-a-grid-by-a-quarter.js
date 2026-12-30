const all = (n) => Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n])
const rowOf = (n, r) => Array.from({ length: n }, (_, c) => [r, c])

export default {
  rank: 55,
  title: 'Turn a grid by a quarter',
  also: ['rotate image', 'rotate matrix by 90 degrees', 'rotate matrix clockwise'],
  level: 'easy',
  tags: ['matrix', 'simulation'],
  topics: ['arrays'],
  about: 'Turn a square grid clockwise by a quarter, in the grid itself.',

  task: [
    'A square photo is stored as a grid of numbers: `grid[r][c]` is the brightness of the point in row `r` and column `c`. Turn the photo clockwise by a quarter, so that its left edge becomes its top edge.',
    'Return the turned grid. You may change the given one, and the better solutions get along without a second grid.',
  ],
  call: {
    name: 'turnGrid',
    takes: { grid: { type: 'int[][]', label: 'Grid', min: 0, max: 99, least: 1, upTo: 300, most: 6 } },
    gives: 'int[][]',
    valid: ({ grid }) => (grid.some((row) => row.length !== grid.length) ? 'Grid: it has to be square, with as many columns as rows.' : undefined),
  },
  examples: [
    { in: { grid: [[0, 1, 2, 3], [10, 11, 12, 13], [20, 21, 22, 23], [30, 31, 32, 33]] }, out: [[30, 20, 10, 0], [31, 21, 11, 1], [32, 22, 12, 2], [33, 23, 13, 3]], why: 'Here each number says where it comes from: 12 stood in row 1, column 2. The left edge 0, 10, 20, 30 becomes the top edge, read from the bottom up.' },
    { in: { grid: [[5, 8], [1, 9]] }, out: [[1, 5], [9, 8]], why: 'The 5 moves from the top left to the top right, the 8 down, the 9 to the left and the 1 up.' },
    { in: { grid: [[7]] }, out: [[7]], why: 'A single point looks the same after every turn.' },
  ],
  limits: [
    { is: 'Side of 1 to 300 cells', so: 'That is up to 90,000 cells. Each has to be moved, so nothing is faster than one visit per cell. Only the memory can be saved.' },
    { is: 'Each number between 0 and 99' },
  ],
  hints: [
    'Follow one number. Where does the one in row 0, column 1 go? And the one in row 1, column 0?',
    'Row r becomes column n − 1 − r. A mirror that swaps rows and columns gets you halfway there. What is missing?',
    'Mirror the grid along the diagonal from the top left to the bottom right, then look at each row on its own.',
  ],
  asks: {
    views: { grid: { type: 'grid', label: 'grid' }, turned: { type: 'grid', label: 'after a quarter turn' } },
    *steps({ grid }) {
      const n = grid.length, turned = grid.map((_, r) => grid.map((_, c) => grid[n - 1 - c][r]))
      const some = (cells) => turned.map((row, r) => row.map((x, c) => (cells.some(([a, b]) => a === r && b === c) ? x : '')))
      const column = (c) => all(n).filter((p) => p[1] === c)
      yield { say: 'You get a square grid. In this one, the tens say in which row a number starts out, the ones in which column.', grid: { rows: grid }, turned: { rows: some([]) } }
      yield { say: 'Clockwise by a quarter: the top row becomes the right column, read from top to bottom.', grid: { rows: grid, tone: { pair: rowOf(n, 0) } }, turned: { rows: some(column(n - 1)), tone: { pair: column(n - 1) } } }
      yield { say: 'The left column becomes the top row. The 30 comes from below and is now the first.', grid: { rows: grid, tone: { now: column(0) } }, turned: { rows: some([...column(n - 1), ...rowOf(n, 0)]), tone: { now: rowOf(n, 0) } } }
      yield { say: 'Swapping rows and columns is not enough: that would put 0, 10, 20, 30 on top, back to front.', grid: { rows: grid, tone: { bad: column(0) } }, turned: { rows: some([...column(n - 1), ...rowOf(n, 0)]), tone: {} } }
      yield { say: 'Asked for is the whole turned grid.', grid: { rows: grid }, turned: { rows: turned, tone: { good: all(n) } } }
    },
  },
  cases: [
    { name: 'Three by three, with a fixed middle', in: { grid: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] } },
    { name: 'All the same', in: { grid: [[4, 4], [4, 4]] } },
    { name: 'One bright point', in: { grid: [[0, 99, 0], [0, 0, 0], [0, 0, 0]] } },
    { name: 'Same on both sides of the diagonal', in: { grid: [[1, 2, 3], [2, 1, 4], [3, 4, 1]] } },
    { name: 'Rows that read the same backwards', in: { grid: [[1, 2, 1], [3, 4, 3], [5, 6, 5]] } },
    { name: 'Five by five', in: { grid: Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => 5 * r + c)) } },
  ],
  large: [300],
  random: (r, n = r.int(1, 5)) => ({ grid: r.list(n, () => r.ints(n, 0, n > 5 ? 99 : 30)) }),
  worst: (n) => ({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r * 7 + c * 3) % 100)) }),

  approaches: [
    {
      id: 'second-grid',
      name: 'Copy into a second grid',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'n is the side of the grid. Each of the n² cells is written once, and the second grid is as large as the first.',
      idea: 'Row `r` of the old grid becomes column `n - 1 - r` of the new one: the top row goes to the far right, the bottom row to the far left. Inside this column the old column number `c` becomes the row. So the number at `[r][c]` belongs at `[c][n - 1 - r]`.',
      right: 'A cell that is `r` rows away from the top edge is `r` columns away from the right edge after the turn, because the top edge has become the right edge. In the same way the distance to the left edge becomes the distance to the top. Nothing is overwritten, since the numbers are read from one grid and written to the other.',
      use: 'When memory is no concern, when the old photo is still needed, or when the grid is not square.',
      views: { grid: { type: 'grid', label: 'grid' }, turned: { type: 'grid', label: 'turned' } },
      *steps({ grid }) {
        const n = grid.length, turned = grid.map(() => Array(n).fill(''))
        yield { at: 'make', say: `Prepare a second grid of ${n} by ${n} cells.`, vars: { n }, grid: { rows: grid }, turned: { rows: turned } }
        for (let r = 0; r < n; r++) {
          const to = n - 1 - r
          grid[r].forEach((x, c) => { turned[c][to] = x })
          yield { at: 'put', say: `Row ${r} becomes column ${n} − 1 − ${r} = ${to}. Its first number, ${grid[r][0]}, goes to the top.`, vars: { n, r, column: to }, grid: { rows: grid, tone: { gone: all(n).filter((p) => p[0] < r), now: rowOf(n, r) } }, turned: { rows: turned, tone: { good: all(n).filter((p) => p[1] === to) } } }
        }
        yield { at: 'end', say: 'All rows have become columns. The first grid is unchanged.', vars: { n }, grid: { rows: grid }, turned: { rows: turned } }
        return turned
      },
      code: {
        python: `
def turn_grid(grid):
    n = len(grid)
    turned = [[0] * n for _ in range(n)]          #@ make
    for r in range(n):
        for c in range(n):
            turned[c][n - 1 - r] = grid[r][c]     #@ put
    return turned                                 #@ end
`,
        js: `
function turnGrid(grid) {
  const n = grid.length;
  const turned = grid.map(() => Array(n));     //@ make
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      turned[c][n - 1 - r] = grid[r][c];       //@ put
    }
  }
  return turned;                               //@ end
}
`,
        java: `
class Solution {
  static int[][] turnGrid(int[][] grid) {
    int n = grid.length;
    int[][] turned = new int[n][n];            //@ make
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        turned[c][n - 1 - r] = grid[r][c];     //@ put
      }
    }
    return turned;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> turnGrid(const vector<vector<int>>& grid) {
  int n = grid.size();
  vector<vector<int>> turned(n, vector<int>(n));    //@ make
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) {
      turned[c][n - 1 - r] = grid[r][c];            //@ put
    }
  }
  return turned;                                    //@ end
}
`,
      },
    },
    {
      id: 'four-at-a-time',
      name: 'Move four cells in a circle',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each cell is read once and written once. Only one number at a time is held outside the grid.',
      idea: [
        'After a quarter turn the top edge lies on the right, the right edge below, the bottom edge on the left and the left edge on top. So each cell belongs to a circle of four that take each other’s places.',
        'Lift one number, move the other three on by one, and set the lifted one down in the place that has become free. Do this for the cells of the outer ring, except the last one of its top edge, then for the ring inside it, and so on.',
      ],
      right: 'Four quarter turns bring a cell back to where it was, so the circles are closed and do not touch each other. The two loops start each circle exactly once: the last cell of the top edge is left out, because it already belongs to the circle of the first one.',
      use: 'When every cell should move only once and there is no room for a copy. The given grid itself is changed.',
      views: { grid: { type: 'grid', label: 'grid' } },
      *steps({ grid }) {
        const n = grid.length, done = []
        yield { at: 'begin', say: n > 1 ? `The grid has ${Math.floor(n / 2)} ${n < 4 ? 'ring' : 'rings'}${n % 2 ? ' around a middle that stays where it is' : ''}. Begin with the outer one.` : 'A single cell has nowhere to go.', vars: { n }, grid: { rows: grid } }
        for (let ring = 0; ring < Math.floor(n / 2); ring++) {
          for (let i = ring; i < n - 1 - ring; i++) {
            const top = [ring, i], right = [i, n - 1 - ring], bottom = [n - 1 - ring, n - 1 - i], left = [n - 1 - i, ring], four = [top, right, bottom, left]
            const old = four.map(([r, c]) => grid[r][c])
            yield { at: 'lift', say: `These four change places in a circle. Lift the ${old[0]}, so that its cell is free.`, vars: { n, ring, i, lifted: old[0] }, grid: { rows: grid, tone: { kept: done, pair: four, now: [top] }, arrows: [[top, right], [right, bottom], [bottom, left], [left, top]] } }
            four.forEach(([r, c], k) => { grid[r][c] = old[(k + 3) % 4] })
            done.push(...four)
            yield { at: 'move', say: `${old[3]} goes up, ${old[2]} to the left, ${old[1]} down, and the lifted ${old[0]} to the right side.`, vars: { n, ring, i, lifted: old[0] }, grid: { rows: grid, tone: { kept: done, good: four } } }
          }
        }
        yield { at: 'end', say: 'Every circle is done, and each number has moved once.', vars: { n }, grid: { rows: grid, tone: { good: all(n) } } }
        return grid
      },
      code: {
        python: `
def turn_grid(grid):
    n = len(grid)                                      #@ begin
    for ring in range(n // 2):                         #@ begin
        last = n - 1 - ring
        for i in range(ring, last):
            lifted = grid[ring][i]                     #@ lift
            grid[ring][i] = grid[n - 1 - i][ring]      #@ move
            grid[n - 1 - i][ring] = grid[last][n - 1 - i]   #@ move
            grid[last][n - 1 - i] = grid[i][last]      #@ move
            grid[i][last] = lifted                     #@ move
    return grid                                        #@ end
`,
        js: `
function turnGrid(grid) {
  const n = grid.length;                              //@ begin
  for (let ring = 0; ring < Math.floor(n / 2); ring++) {   //@ begin
    const last = n - 1 - ring;
    for (let i = ring; i < last; i++) {
      const lifted = grid[ring][i];                   //@ lift
      grid[ring][i] = grid[n - 1 - i][ring];          //@ move
      grid[n - 1 - i][ring] = grid[last][n - 1 - i];  //@ move
      grid[last][n - 1 - i] = grid[i][last];          //@ move
      grid[i][last] = lifted;                         //@ move
    }
  }
  return grid;                                        //@ end
}
`,
        java: `
class Solution {
  static int[][] turnGrid(int[][] grid) {
    int n = grid.length;                                //@ begin
    for (int ring = 0; ring < n / 2; ring++) {          //@ begin
      int last = n - 1 - ring;
      for (int i = ring; i < last; i++) {
        int lifted = grid[ring][i];                     //@ lift
        grid[ring][i] = grid[n - 1 - i][ring];          //@ move
        grid[n - 1 - i][ring] = grid[last][n - 1 - i];  //@ move
        grid[last][n - 1 - i] = grid[i][last];          //@ move
        grid[i][last] = lifted;                         //@ move
      }
    }
    return grid;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> turnGrid(vector<vector<int>> grid) {
  int n = grid.size();                                //@ begin
  for (int ring = 0; ring < n / 2; ring++) {          //@ begin
    int last = n - 1 - ring;
    for (int i = ring; i < last; i++) {
      int lifted = grid[ring][i];                     //@ lift
      grid[ring][i] = grid[n - 1 - i][ring];          //@ move
      grid[n - 1 - i][ring] = grid[last][n - 1 - i];  //@ move
      grid[last][n - 1 - i] = grid[i][last];          //@ move
      grid[i][last] = lifted;                         //@ move
    }
  }
  return grid;                                        //@ end
}
`,
      },
    },
    {
      id: 'mirror-twice',
      name: 'Mirror along the diagonal, then each row',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n − 1) / 2 swaps for the diagonal and about as many for the rows. No second grid is needed.',
      idea: [
        'A turn can be made of two mirrors. The first one lies on the diagonal from the top left to the bottom right: the numbers at `[r][c]` and `[c][r]` change places, so rows become columns.',
        'Now the old left edge is on top, as it should be. But it stands there from its upper end to its lower one, and a clockwise turn needs it the other way round. The same is true for all rows, so turn each of them around.',
      ],
      right: 'The first mirror takes a number from `[r][c]` to `[c][r]`. Turning row `c` around takes it from column `r` to column `n - 1 - r`. Together it ends at `[c][n - 1 - r]`, and that is exactly where a quarter turn puts it.',
      use: 'The one to remember. Both parts are easy to check on their own, and there are no four indices to mix up. The given grid itself is changed.',
      views: { grid: { type: 'grid', label: 'grid' } },
      *steps({ grid }) {
        const n = grid.length, diagonal = Array.from({ length: n }, (_, i) => [i, i])
        yield { at: 'begin', say: 'The first mirror lies on the diagonal. The numbers on it stay where they are.', vars: { n }, grid: { rows: grid, tone: { kept: diagonal } } }
        for (let r = 0; r < n; r++) for (let c = r + 1; c < n; c++) {
          const a = grid[r][c], b = grid[c][r]
          grid[r][c] = b
          grid[c][r] = a
          yield { at: 'mirror', say: `Swap ${a} and ${b} across the diagonal.`, vars: { n, r, c }, grid: { rows: grid, tone: { kept: diagonal, pair: [[r, c], [c, r]] } } }
        }
        if (n > 1) yield { at: 'mirror', say: `The old left column is on top now, but back to front: ${grid[0].join(', ')}.`, vars: { n }, grid: { rows: grid, tone: { now: rowOf(n, 0) } } }
        for (let r = 0; r < n; r++) {
          grid[r].reverse()
          yield { at: 'rows', say: `Turn row ${r} around: ${grid[r].join(', ')}.`, vars: { n, r }, grid: { rows: grid, tone: { good: all(n).filter((p) => p[0] < r), now: rowOf(n, r) } } }
        }
        yield { at: 'end', say: 'Two mirrors make one quarter turn.', vars: { n }, grid: { rows: grid, tone: { good: all(n) } } }
        return grid
      },
      code: {
        python: `
def turn_grid(grid):
    n = len(grid)                               #@ begin
    for r in range(n):
        for c in range(r + 1, n):
            grid[r][c], grid[c][r] = grid[c][r], grid[r][c]   #@ mirror
    for row in grid:
        row.reverse()                           #@ rows
    return grid                                 #@ end
`,
        js: `
function turnGrid(grid) {
  const n = grid.length;                        //@ begin
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      [grid[r][c], grid[c][r]] = [grid[c][r], grid[r][c]];   //@ mirror
    }
  }
  for (const row of grid) row.reverse();        //@ rows
  return grid;                                  //@ end
}
`,
        java: `
class Solution {
  static int[][] turnGrid(int[][] grid) {
    int n = grid.length;                          //@ begin
    for (int r = 0; r < n; r++) {
      for (int c = r + 1; c < n; c++) {
        int t = grid[r][c];                       //@ mirror
        grid[r][c] = grid[c][r];                  //@ mirror
        grid[c][r] = t;                           //@ mirror
      }
    }
    for (int[] row : grid) {                      //@ rows
      for (int lo = 0, hi = n - 1; lo < hi; lo++, hi--) {   //@ rows
        int t = row[lo];                          //@ rows
        row[lo] = row[hi];                        //@ rows
        row[hi] = t;                              //@ rows
      }
    }
    return grid;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> turnGrid(vector<vector<int>> grid) {
  int n = grid.size();                          //@ begin
  for (int r = 0; r < n; r++) {
    for (int c = r + 1; c < n; c++) {
      swap(grid[r][c], grid[c][r]);             //@ mirror
    }
  }
  for (auto& row : grid) {
    reverse(row.begin(), row.end());            //@ rows
  }
  return grid;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns to the left',
      js: `
function turnGrid(grid) {
  const n = grid.length;
  return grid.map((_, r) => grid.map((_, c) => grid[c][n - 1 - r]));
}
`,
    },
    {
      name: 'Only swaps rows and columns',
      js: `
function turnGrid(grid) {
  return grid.map((_, r) => grid.map((row) => row[r]));
}
`,
    },
    {
      name: 'Swaps every pair twice, so that it stands as before',
      js: `
function turnGrid(grid) {
  const n = grid.length;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) [grid[r][c], grid[c][r]] = [grid[c][r], grid[r][c]];
  return grid.map((row) => row.reverse());
}
`,
    },
    {
      name: 'Overwrites cells that are still needed',
      js: `
function turnGrid(grid) {
  const n = grid.length;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid[c][n - 1 - r] = grid[r][c];
  return grid;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning the wrong way', text: 'Clockwise, the top left number goes to the top right. If it lands at the bottom left, the grid was turned to the left.', wrong: 'Turns to the left', shows: { grid: [[5, 8], [1, 9]] } },
    { title: 'Stopping after the mirror', text: 'Swapping rows and columns gives a mirror image, not a turned photo. The rows have to be turned around as well.', wrong: 'Only swaps rows and columns', shows: { grid: [[5, 8], [1, 9]] } },
    { title: 'Letting the column begin at 0', text: 'Then each pair is met twice, once from each side, and the second swap undoes the first. The inner loop has to begin at `r + 1`.', wrong: 'Swaps every pair twice, so that it stands as before', shows: { grid: [[1, 2], [3, 4]] } },
    { title: 'Writing into the grid without lifting a number', text: 'The first number written destroys the one below it before that one has moved. Swap, or keep one number of each circle of four outside the grid.', wrong: 'Overwrites cells that are still needed', shows: { grid: [[1, 2], [3, 4]] } },
  ],
  questions: [
    { q: 'How do I turn the grid to the left?', a: 'Use the same two mirrors in the other order: turn each row around first, then mirror along the diagonal. Or mirror along the diagonal and turn the columns around.' },
    { q: 'And by a half turn?', a: 'Turn each row around and then reverse the order of the rows. That is the same as two quarter turns, with half the work.' },
    { q: 'Does it work when the grid is not square?', a: 'Only with a second grid, because r rows and c columns become c rows and r columns. The formula for the new place stays the same, with the number of rows in place of n.' },
    { q: 'Which way is the fastest in practice?', a: 'All of them visit each cell. On large grids it matters more in which order the memory is read, and walking along rows is the cheapest. The two mirrors do that for half of the work.' },
  ],
  related: ['rotate-a-list-by-k'],
}
