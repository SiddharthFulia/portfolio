const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const between = (a, b) => { // the cells of a straight line from a to b, both included
  const dr = Math.sign(b[0] - a[0]), dc = Math.sign(b[1] - a[1]), out = [a]
  while (!same(out.at(-1), b)) out.push([out.at(-1)[0] + dr, out.at(-1)[1] + dc])
  return out
}
const WIDE = 6
const lines = (list, total, tone = {}) => ({ // the answer, broken into lines so that it fits on a phone
  rows: Array.from({ length: Math.ceil(total / WIDE) }, (_, r) => Array.from({ length: Math.min(WIDE, total) }, (_, c) => list[r * WIDE + c] ?? '')),
  tone: Object.fromEntries(Object.entries(tone).map(([name, places]) => [name, places.map((i) => [Math.floor(i / WIDE), i % WIDE])])),
})

export default {
  rank: 56,
  title: 'Read a grid in a spiral',
  also: ['spiral matrix', 'spiral order traversal', 'print matrix in spiral form'],
  level: 'medium',
  tags: ['matrix', 'simulation'],
  topics: ['arrays'],
  about: 'List all cells of a grid along a spiral that starts at the top left and runs inwards.',

  task: [
    'A snail starts on the top left tile of a floor. It crawls to the right along the edge, then down, to the left and up, and goes on turning right until it has been on every tile once.',
    '`grid[r][c]` is the number on the tile in row `r` and column `c`. Return the numbers in the order in which the snail reads them. The floor need not be square.',
  ],
  call: {
    name: 'readSpiral',
    takes: { grid: { type: 'int[][]', label: 'Tiles', min: 0, max: 99, least: 1, upTo: 300, most: 6 } },
    gives: 'int[]',
    valid({ grid }) {
      if (!grid[0].length || grid.some((row) => row.length !== grid[0].length)) return 'Tiles: all rows need the same number of tiles, at least one.'
      if (grid[0].length > 300) return 'Tiles: at most 300 tiles in a row.'
    },
  },
  examples: [
    { in: { grid: [[4, 9, 2, 7], [8, 6, 1, 5], [3, 0, 11, 10]] }, out: [4, 9, 2, 7, 5, 10, 11, 0, 3, 8, 6, 1], why: 'Once around the edge: 4, 9, 2, 7, down to 5 and 10, back over 11, 0 and 3, up to 8. Then the middle row, 6 and 1, from left to right.' },
    { in: { grid: [[1, 2], [3, 4], [5, 6]] }, out: [1, 2, 4, 6, 5, 3], why: 'Only one round. Every tile lies on the edge.' },
    { in: { grid: [[7], [8], [9]] }, out: [7, 8, 9], why: 'A single column is read from top to bottom and that is all.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'All tiles have to be read, up to 90,000. So the only question is how to keep track of the way.' },
    { is: 'The number of rows and columns may differ', so: 'In the end a single row or a single column can be left. That is the case to watch.', met: ({ grid }) => grid.length !== grid[0].length },
  ],
  hints: [
    'What makes the snail turn? The edge of the floor, and what else?',
    'You can mark the tiles that were read. Or you note how far the four edges have moved inwards.',
    'After the top row is read, the upper edge moves down by one. After the right column the right edge moves in, and so on. What can happen after the first two sides of a round?',
  ],
  asks: {
    views: { grid: { type: 'grid', label: 'grid' }, read: { type: 'grid', label: 'answer so far, line by line' } },
    *steps({ grid }) {
      const way = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [2, 0], [1, 0], [1, 1], [1, 2]]
      const draw = (say, n, tone = {}, arrows = []) => ({ say, grid: { rows: grid, tone, arrows }, read: lines(way.slice(0, n).map(([r, c]) => grid[r][c]), way.length) })
      yield draw('You get a floor of tiles with numbers. The snail starts at the top left.', 0, { now: [[0, 0]] })
      yield draw('It crawls to the right up to the edge and turns.', 4, { good: way.slice(0, 4) }, [[[0, 0], [0, 3]]])
      yield draw('Then down, back to the left and up again. The 4 was read already, so it stops below it.', 10, { good: way.slice(0, 10) }, [[[0, 3], [2, 3]], [[2, 3], [2, 0]], [[2, 0], [1, 0]]])
      yield draw('From there it does not go back down. It turns right once more, into the middle.', 12, { kept: way.slice(0, 10), good: way.slice(10) }, [[[1, 0], [1, 2]]])
      yield draw('Reading each row from left to right, 4, 9, 2, 7, 8 and so on, is not what is asked for.', 0, { bad: [[1, 0]] })
      yield draw('Asked for are the numbers in the order of the way. Every tile comes exactly once.', 12, { good: way })
    },
  },
  cases: [
    { name: 'One tile', in: { grid: [[5]] } },
    { name: 'One row', in: { grid: [[3, 1, 2]] } },
    { name: 'Two by two', in: { grid: [[1, 2], [3, 4]] } },
    { name: 'Two long rows', in: { grid: [[1, 2, 3, 4], [5, 6, 7, 8]] } },
    { name: 'Two long columns', in: { grid: [[1, 2], [3, 4], [5, 6], [7, 8]] } },
    { name: 'A middle tile is left', in: { grid: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] } },
    { name: 'A middle column is left', in: { grid: [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15]] } },
    { name: 'A middle row is left', in: { grid: [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15]] } },
    { name: 'Two full rounds', in: { grid: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]] } },
  ],
  large: [300],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 6)
    return { grid: r.list(rows, () => r.ints(cols, 0, 99)) }
  },
  worst: (n) => ({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r + c) % 100)) }),

  approaches: [
    {
      id: 'walk-and-mark',
      name: 'Walk, mark, and turn when blocked',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'With r rows and c columns: one step per tile, and at most one turn before it. The marks take one entry per tile.',
      idea: [
        'Do what the snail does. Keep its place and its direction: right, down, left, up, in this order and then from the front.',
        'Read the tile, mark it, and look at the next one in the same direction. If it lies outside or carries a mark, turn right by one direction first. Stop when as many tiles are read as there are.',
      ],
      right: 'The tiles read so far always form closed rounds and the beginning of the next one. So when the way ahead is blocked, the only free neighbour is the one to the right, and after a turn the way is open again unless every tile has been read.',
      use: 'When you want the direct way without thinking about edges. It also works on floors with holes, as long as the walls lead the way.',
      views: { grid: { type: 'grid', label: 'grid' }, read: { type: 'grid', label: 'answer so far, line by line' } },
      *steps({ grid }) {
        const rows = grid.length, cols = grid[0].length, all = rows * cols, marked = [], read = []
        const names = ['right', 'down', 'left', 'up'], step = [[0, 1], [1, 0], [0, -1], [-1, 0]]
        let r = 0, c = 0, way = 0
        yield { at: 'begin', say: `The snail sits at the top left and looks to the right. There are ${all} tiles to read.`, vars: { way: names[way] }, grid: { rows: grid, tone: { now: [[0, 0]] } }, read: lines([], all) }
        const blocked = () => { const y = r + step[way][0], x = c + step[way][1]; return y < 0 || y >= rows || x < 0 || x >= cols ? 'the edge' : marked.some((p) => same(p, [y, x])) ? `${grid[y][x]}, which is read already` : '' }
        for (;;) {
          read.push(grid[r][c])
          marked.push([r, c])
          const last = read.length === all, wall = blocked()
          yield { at: 'read', say: `Read the ${grid[r][c]} and mark it.${last ? ' That was the last tile.' : ''}`, vars: { way: names[way], r, c }, grid: { rows: grid, tone: { kept: marked, now: [[r, c]] } }, read: lines(read, all, { now: [read.length - 1] }) }
          if (last) break
          if (wall) {
            way = (way + 1) % 4
            yield { at: 'turn', say: `Straight on there is ${wall}. Turn: from now on the snail goes ${names[way]}.`, vars: { way: names[way], r, c }, grid: { rows: grid, tone: { kept: marked, now: [[r, c]] }, arrows: [[[r, c], [r + step[way][0], c + step[way][1]]]] }, read: lines(read, all) }
          }
          r += step[way][0]
          c += step[way][1]
        }
        yield { at: 'end', say: `All ${read.length} ${read.length === 1 ? 'tile is' : 'tiles are'} read.`, vars: {}, grid: { rows: grid, tone: { good: marked } }, read: lines(read, all) }
        return read
      },
      code: {
        python: `
def read_spiral(grid):
    rows, cols = len(grid), len(grid[0])
    marked = [[False] * cols for _ in range(rows)]
    steps = [(0, 1), (1, 0), (0, -1), (-1, 0)]      #@ begin
    r = c = way = 0                                 #@ begin
    read = []

    def is_free(y, x):
        return 0 <= y < rows and 0 <= x < cols and not marked[y][x]

    while True:
        read.append(grid[r][c])                     #@ read
        marked[r][c] = True                         #@ read
        if len(read) == rows * cols:
            return read                             #@ end
        if not is_free(r + steps[way][0], c + steps[way][1]):
            way = (way + 1) % 4                     #@ turn
        r += steps[way][0]
        c += steps[way][1]
`,
        js: `
function readSpiral(grid) {
  const rows = grid.length, cols = grid[0].length;
  const marked = grid.map(() => Array(cols).fill(false));
  const steps = [[0, 1], [1, 0], [0, -1], [-1, 0]];      //@ begin
  let r = 0, c = 0, way = 0;                             //@ begin
  const read = [];

  function isFree(y, x) {
    return y >= 0 && y < rows && x >= 0 && x < cols && !marked[y][x];
  }

  while (true) {
    read.push(grid[r][c]);                               //@ read
    marked[r][c] = true;                                 //@ read
    if (read.length === rows * cols) return read;        //@ end
    if (!isFree(r + steps[way][0], c + steps[way][1])) {
      way = (way + 1) % 4;                               //@ turn
    }
    r += steps[way][0];
    c += steps[way][1];
  }
}
`,
        java: `
class Solution {
  static int[] readSpiral(int[][] grid) {
    int rows = grid.length, cols = grid[0].length;
    boolean[][] marked = new boolean[rows][cols];
    int[][] steps = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};    //@ begin
    int r = 0, c = 0, way = 0;                             //@ begin
    int[] read = new int[rows * cols];

    for (int i = 0; ; i++) {
      read[i] = grid[r][c];                                //@ read
      marked[r][c] = true;                                 //@ read
      if (i == rows * cols - 1) return read;               //@ end
      int y = r + steps[way][0], x = c + steps[way][1];
      if (y < 0 || y == rows || x < 0 || x == cols || marked[y][x]) {
        way = (way + 1) % 4;                               //@ turn
      }
      r += steps[way][0];
      c += steps[way][1];
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> readSpiral(const vector<vector<int>>& grid) {
  int rows = grid.size(), cols = grid[0].size();
  vector<vector<bool>> marked(rows, vector<bool>(cols));
  const int steps[4][2] = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};   //@ begin
  int r = 0, c = 0, way = 0;                             //@ begin
  vector<int> read;

  while (true) {
    read.push_back(grid[r][c]);                          //@ read
    marked[r][c] = true;                                 //@ read
    if ((int)read.size() == rows * cols) return read;    //@ end
    int y = r + steps[way][0], x = c + steps[way][1];
    if (y < 0 || y == rows || x < 0 || x == cols || marked[y][x]) {
      way = (way + 1) % 4;                               //@ turn
    }
    r += steps[way][0];
    c += steps[way][1];
  }
}
`,
      },
    },
    {
      id: 'four-edges',
      name: 'Pull in four edges',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Each tile is read once. Besides the answer only four numbers are kept, the edges of the part that is still unread.',
      idea: [
        'The tiles that are still unread always form a rectangle. Four numbers describe it: `top`, `bottom`, `left` and `right`.',
        'One round reads its four sides: the top row to the right, the right column down, the bottom row to the left, the left column up. After each side the edge there moves in by one.',
        'After the top row and the right column there may be nothing left below or to the left. So check before the third side whether a row is still there, and before the fourth whether a column is.',
      ],
      right: 'A side is read and its edge pulled in at once, so none of its tiles can be read again. The rectangle gets smaller with every side and always holds exactly the unread tiles. The two checks make sure that a last single row or column is not read back a second time.',
      use: 'The usual way. It needs no marks, and the four loops can be checked one by one.',
      views: { grid: { type: 'grid', label: 'grid' }, read: { type: 'grid', label: 'answer so far, line by line' } },
      *steps({ grid }) {
        const all = grid.length * grid[0].length, read = [], gone = []
        let top = 0, bottom = grid.length - 1, left = 0, right = grid[0].length - 1
        yield { at: 'begin', say: `Everything is unread: rows ${top} to ${bottom}, columns ${left} to ${right}.`, vars: { top, bottom, left, right }, grid: { rows: grid }, read: lines([], all) }
        const side = (at, from, to, text, after) => {
          const cells = between(from, to), old = read.length
          read.push(...cells.map(([r, c]) => grid[r][c]))
          after()
          const state = { at, say: text(), vars: { top, bottom, left, right }, grid: { rows: grid, tone: { gone: [...gone], good: cells }, arrows: cells.length > 1 ? [[from, to]] : [] }, read: lines(read, all, { good: read.map((_, i) => i).slice(old) }) }
          gone.push(...cells)
          return state
        }
        while (top <= bottom && left <= right) {
          yield side('across', [top, left], [top, right], () => `Row ${top - 1} from left to right. It is done, so the upper edge moves to ${top}.`, () => { top++ })
          if (top <= bottom) yield side('down', [top, right], [bottom, right], () => `Column ${right + 1} downwards. The right edge moves to ${right}.`, () => { right-- })
          else { right--; yield { at: 'down', say: 'Below it no row is left, so there is nothing to read downwards.', vars: { top, bottom, left, right }, grid: { rows: grid, tone: { gone: [...gone] } }, read: lines(read, all) } }
          if (top <= bottom && left <= right) yield side('back', [bottom, right], [bottom, left], () => `Row ${bottom + 1} is still unread. Read it from right to left, the lower edge moves to ${bottom}.`, () => { bottom-- })
          else yield { at: 'skipRow', say: top > bottom ? 'No row is left for the way back. Without this check, the last row would be read twice.' : 'No column is left, so there is no way back.', vars: { top, bottom, left, right }, grid: { rows: grid, tone: { gone: [...gone] } }, read: lines(read, all) }
          if (left <= right && top <= bottom) yield side('up', [bottom, left], [top, left], () => `Column ${left - 1} is still unread. Read it upwards, the left edge moves to ${left}.`, () => { left++ })
          else yield { at: 'skipColumn', say: 'For the way up nothing is left either.', vars: { top, bottom, left, right }, grid: { rows: grid, tone: { gone: [...gone] } }, read: lines(read, all) }
        }
        yield { at: 'end', say: `The edges have passed each other, so all ${read.length} ${read.length === 1 ? 'tile is' : 'tiles are'} read.`, vars: { top, bottom, left, right }, grid: { rows: grid, tone: { good: gone } }, read: lines(read, all) }
        return read
      },
      code: {
        python: `
def read_spiral(grid):
    top, bottom = 0, len(grid) - 1                  #@ begin
    left, right = 0, len(grid[0]) - 1               #@ begin
    read = []
    while top <= bottom and left <= right:
        for c in range(left, right + 1):            #@ across
            read.append(grid[top][c])               #@ across
        top += 1                                    #@ across
        for r in range(top, bottom + 1):            #@ down
            read.append(grid[r][right])             #@ down
        right -= 1                                  #@ down
        if top <= bottom:                           #@ back skipRow
            for c in range(right, left - 1, -1):    #@ back
                read.append(grid[bottom][c])        #@ back
            bottom -= 1                             #@ back
        if left <= right:                           #@ up skipColumn
            for r in range(bottom, top - 1, -1):    #@ up
                read.append(grid[r][left])          #@ up
            left += 1                               #@ up
    return read                                     #@ end
`,
        js: `
function readSpiral(grid) {
  let top = 0, bottom = grid.length - 1;                              //@ begin
  let left = 0, right = grid[0].length - 1;                           //@ begin
  const read = [];
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) read.push(grid[top][c]);      //@ across
    top++;                                                            //@ across
    for (let r = top; r <= bottom; r++) read.push(grid[r][right]);    //@ down
    right--;                                                          //@ down
    if (top <= bottom) {                                              //@ back skipRow
      for (let c = right; c >= left; c--) read.push(grid[bottom][c]); //@ back
      bottom--;                                                       //@ back
    }
    if (left <= right) {                                              //@ up skipColumn
      for (let r = bottom; r >= top; r--) read.push(grid[r][left]);   //@ up
      left++;                                                         //@ up
    }
  }
  return read;                                                        //@ end
}
`,
        java: `
class Solution {
  static int[] readSpiral(int[][] grid) {
    int top = 0, bottom = grid.length - 1;                              //@ begin
    int left = 0, right = grid[0].length - 1;                           //@ begin
    int[] read = new int[grid.length * grid[0].length];
    int n = 0;
    while (top <= bottom && left <= right) {
      for (int c = left; c <= right; c++) read[n++] = grid[top][c];     //@ across
      top++;                                                            //@ across
      for (int r = top; r <= bottom; r++) read[n++] = grid[r][right];   //@ down
      right--;                                                          //@ down
      if (top <= bottom) {                                              //@ back skipRow
        for (int c = right; c >= left; c--) read[n++] = grid[bottom][c];   //@ back
        bottom--;                                                       //@ back
      }
      if (left <= right) {                                              //@ up skipColumn
        for (int r = bottom; r >= top; r--) read[n++] = grid[r][left];  //@ up
        left++;                                                         //@ up
      }
    }
    return read;                                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> readSpiral(const vector<vector<int>>& grid) {
  int top = 0, bottom = (int)grid.size() - 1;                              //@ begin
  int left = 0, right = (int)grid[0].size() - 1;                           //@ begin
  vector<int> read;
  while (top <= bottom && left <= right) {
    for (int c = left; c <= right; c++) read.push_back(grid[top][c]);      //@ across
    top++;                                                                 //@ across
    for (int r = top; r <= bottom; r++) read.push_back(grid[r][right]);    //@ down
    right--;                                                               //@ down
    if (top <= bottom) {                                                   //@ back skipRow
      for (int c = right; c >= left; c--) read.push_back(grid[bottom][c]); //@ back
      bottom--;                                                            //@ back
    }
    if (left <= right) {                                                   //@ up skipColumn
      for (int r = bottom; r >= top; r--) read.push_back(grid[r][left]);   //@ up
      left++;                                                              //@ up
    }
  }
  return read;                                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Reads a last single row or column twice',
      js: `
function readSpiral(grid) {
  let top = 0, bottom = grid.length - 1, left = 0, right = grid[0].length - 1;
  const read = [];
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) read.push(grid[top][c]);
    top++;
    for (let r = top; r <= bottom; r++) read.push(grid[r][right]);
    right--;
    for (let c = right; c >= left; c--) read.push(grid[bottom][c]);
    bottom--;
    for (let r = bottom; r >= top; r--) read.push(grid[r][left]);
    left++;
  }
  return read;
}
`,
    },
    {
      name: 'Leaves out what does not make a full round',
      js: `
function readSpiral(grid) {
  const read = [];
  let top = 0, bottom = grid.length - 1, left = 0, right = grid[0].length - 1;
  while (top < bottom && left < right) {
    for (let c = left; c < right; c++) read.push(grid[top][c]);
    for (let r = top; r < bottom; r++) read.push(grid[r][right]);
    for (let c = right; c > left; c--) read.push(grid[bottom][c]);
    for (let r = bottom; r > top; r--) read.push(grid[r][left]);
    top++; bottom--; left++; right--;
  }
  return read;
}
`,
    },
    {
      name: 'Goes row by row, there and back',
      js: `
function readSpiral(grid) {
  return grid.flatMap((row, r) => (r % 2 ? [...row].reverse() : row));
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the last row back again', text: 'When one row is left, it is read to the right, and that is all. Without the check `top <= bottom` the way back runs over the same tiles.', wrong: 'Reads a last single row or column twice', shows: { grid: [[3, 1, 2]] } },
    { title: 'Forgetting what is left in the middle', text: 'With an odd number of rows or columns, the last thing inside is a line or a single tile, not a round. Loops that ask for `top < bottom` never reach it.', wrong: 'Leaves out what does not make a full round', shows: { grid: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] } },
    { title: 'Turning back at the edge', text: 'A spiral always turns the same way. Going to and fro reads the second row in the right direction, but at the wrong time.', wrong: 'Goes row by row, there and back', shows: { grid: [[1, 2], [3, 4], [5, 6]] } },
    { title: 'Mixing up rows and columns', text: 'On a square floor it does not show when `right` is taken from the number of rows. Test with 3 rows and 4 columns.' },
  ],
  questions: [
    { q: 'How do I know when to stop?', a: 'With marks, count the tiles that were read. With the four edges, stop when `top` has passed `bottom` or `left` has passed `right`. Then no tile is left between them.' },
    { q: 'Why are two checks inside the loop needed?', a: 'The condition of the loop is only looked at once per round. Reading the top row and the right column can use up the rectangle in the middle of a round, and the other two sides must notice that.' },
    { q: 'How do I write numbers into a grid in a spiral?', a: 'With the same four loops. Instead of reading a tile, put the next number there and count on.' },
    { q: 'Can the snail go the other way round?', a: 'Yes. Swap the roles of rows and columns: down the left column first, then along the bottom row, up the right column and back over the top.' },
  ],
  related: ['turn-a-grid-by-a-quarter'],
}
