const AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const cell = (r, c) => `row ${r}, column ${c}`
const area = (grid, row, col) => { // the cells that belong to the clicked one
  const old = grid[row][col], out = [[row, col]], seen = new Set([`${row},${col}`])
  for (const [r, c] of out) for (const [dr, dc] of AROUND) {
    const y = r + dr, x = c + dc
    if (grid[y]?.[x] === old && !seen.has(`${y},${x}`)) { seen.add(`${y},${x}`); out.push([y, x]) }
  }
  return out
}
// one long corridor that winds from the top left to the bottom, clicked at its lower end
const corridor = (n) => Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r % 2 === 0 || c === (r % 4 === 1 ? n - 1 : 0) ? 1 : 2)))

export default {
  rank: 131,
  title: 'Fill an area with colour',
  known: ['flood fill'],
  also: ['paint bucket tool'],
  level: 'easy',
  sections: ['graph-search', 'backtracking'],
  tags: ['depth-first search', 'breadth-first search', 'matrix', 'queue', 'recursion'],
  topics: ['graph-traversal', 'queues', 'stacks'],
  about: 'The paint bucket of a drawing program: recolour the clicked cell and everything of the same colour that is connected with it.',

  task: [
    'A picture is a grid of colour numbers. Somebody picks a new `colour` and clicks on the cell in row `row` and column `col` with the paint bucket.',
    'The clicked cell gets the new colour. So does every cell that had the same old colour and can be reached from it by steps up, down, left and right over cells of that old colour. Return the picture afterwards. You may change the given one.',
  ],
  call: {
    name: 'fillArea',
    takes: {
      grid: { type: 'int[][]', label: 'Picture', min: 0, max: 9, least: 1, upTo: 50, most: 6 },
      row: { type: 'int', label: 'Clicked row', min: 0, max: 49 },
      col: { type: 'int', label: 'Clicked column', min: 0, max: 49 },
      colour: { type: 'int', label: 'New colour', min: 0, max: 9 },
    },
    gives: 'int[][]',
    valid({ grid, row, col }) {
      if (!grid[0].length || grid.some((line) => line.length !== grid[0].length)) return 'Picture: all rows need the same number of cells, at least one.'
      if (grid[0].length > 50) return 'Picture: at most 50 cells in a row.'
      if (row >= grid.length || col >= grid[0].length) return 'The clicked cell has to lie inside the picture. Rows and columns are counted from 0.'
    },
  },
  examples: [
    { in: { grid: [[1, 1, 2, 2, 2], [3, 1, 1, 2, 1], [3, 3, 1, 2, 1], [1, 3, 1, 1, 3]], row: 1, col: 2, colour: 5 }, out: [[5, 5, 2, 2, 2], [3, 5, 5, 2, 1], [3, 3, 5, 2, 1], [1, 3, 5, 5, 3]], why: 'Seven cells with a 1 hang together with the clicked one. The two on the right touch the area only at a corner, and the one at the bottom left is cut off by the 3s.' },
    { in: { grid: [[1, 6, 1]], row: 0, col: 0, colour: 6 }, out: [[6, 6, 1]], why: 'The 6 in the middle had this colour before. It is not part of the area, so the filling does not go on behind it.' },
    { in: { grid: [[4, 4], [0, 4]], row: 0, col: 1, colour: 4 }, out: [[4, 4], [0, 4]], why: 'The new colour is the old one, so nothing changes.' },
  ],
  limits: [
    { is: '1 to 50 rows and 1 to 50 columns', so: 'That is up to 2,500 cells, few enough for every way below. A photo has millions, and then only the last one is left.' },
    { is: 'Colours from 0 to 9' },
    { is: 'The new colour can be the same as the old one', so: 'Then a filled cell looks like one that is still to be filled. Think about what your code does with it.', met: ({ grid, row, col, colour }) => grid[row][col] === colour },
  ],
  hints: [
    'Note the old colour before you change anything. You need it to recognise the area.',
    'What has to be done for the clicked cell has to be done for each neighbour of the old colour too, and for its neighbours.',
    'Fill a cell at the moment you find it. Then it no longer has the old colour, and nobody will take it a second time.',
  ],
  asks: {
    views: { grid: { type: 'grid', label: 'picture' } },
    *steps({ grid, row, col, colour }) {
      const cells = area(grid, row, col), old = grid[row][col]
      const filled = grid.map((line, r) => line.map((x, c) => (cells.some(([a, b]) => a === r && b === c) ? colour : x)))
      yield { say: `You get a picture in which each number is a colour. The click goes to ${cell(row, col)}.`, grid: { rows: grid, tone: { now: [[row, col]] } } }
      yield { say: `The clicked cell has colour ${old}. All cells of colour ${old} that hang together with it belong to the area.`, grid: { rows: grid, tone: { good: cells } } }
      yield { say: 'These two touch only at a corner. A corner is no way across, so the right one stays as it is.', grid: { rows: grid, tone: { good: cells, bad: [[2, 4], [3, 3]] } } }
      yield { say: 'This one has the same colour, but there is no way to it from the click.', grid: { rows: grid, tone: { good: cells, bad: [[3, 0]] } } }
      yield { say: `Asked for is the picture after the area has got the new colour ${colour}.`, grid: { rows: filled, tone: { good: cells } } }
    },
  },
  cases: [
    { name: 'One cell', in: { grid: [[7]], row: 0, col: 0, colour: 2 } },
    { name: 'The whole picture', in: { grid: [[3, 3, 3], [3, 3, 3]], row: 1, col: 1, colour: 0 } },
    { name: 'Only the clicked cell', in: { grid: [[1, 2, 1], [2, 1, 2], [1, 2, 1]], row: 1, col: 1, colour: 8 } },
    { name: 'An area in the shape of a U', in: { grid: [[1, 2, 1], [1, 2, 1], [1, 1, 1]], row: 0, col: 2, colour: 3 } },
    { name: 'A ring, clicked in the middle', in: { grid: [[5, 5, 5], [5, 1, 5], [5, 5, 5]], row: 1, col: 1, colour: 5 } },
    { name: 'The new colour lies between two areas', in: { grid: [[2, 2, 9, 2, 2], [9, 9, 9, 2, 0]], row: 0, col: 0, colour: 9 } },
    { name: 'Clicked in the last corner', in: { grid: [[0, 0, 1], [1, 0, 0], [1, 1, 0]], row: 2, col: 2, colour: 1 } },
    { name: 'Same colour as before, large area', in: { grid: [[6, 6, 6], [6, 0, 6], [6, 6, 6]], row: 0, col: 0, colour: 6 } },
  ],
  large: [50],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(2, 6), main = r.pick([0.55, 0.7])
    const grid = r.list(rows, () => r.list(cols, () => (r.chance(main) ? 1 : r.int(2, 3))))
    return { grid, row: r.int(0, rows - 1), col: r.int(0, cols - 1), colour: r.int(1, 4) }
  },
  worst: (n) => ({ grid: corridor(n), row: n - 1, col: corridor(n)[n - 1].lastIndexOf(1), colour: 3 }),

  approaches: [
    {
      id: 'sweep-until-still',
      name: 'Sweep until nothing changes',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: one sweep looks at all r · c cells. In a long winding area a sweep may add a single cell, so there can be almost as many sweeps as cells.',
      idea: [
        'Mark the clicked cell. Then go through the whole picture, row by row. A cell of the old colour that has a marked neighbour belongs to the area, so mark it as well.',
        'One sweep is not enough, because an area can wind back to cells that were passed already. Repeat until a sweep finds nothing new. Then colour everything that is marked.',
      ],
      right: 'A mark is only passed on between neighbours of the old colour, so no cell outside the area gets one. If a cell of the area were left without a mark, then somewhere on the way to it an unmarked cell would lie next to a marked one, and the last sweep would have found it.',
      use: 'For small pictures, or to understand what the faster ways save: they never look at a cell that has no new neighbour.',
      views: { grid: { type: 'grid', label: 'picture' } },
      *steps({ grid, row, col, colour }) {
        const old = grid[row][col], marked = [[row, col]], has = (r, c) => marked.some(([a, b]) => a === r && b === c)
        let sweep = 0, changed = true
        yield { at: 'begin', say: `The old colour is ${old}. Mark the clicked cell.`, vars: { old, sweep }, grid: { rows: grid, tone: { now: [[row, col]] } } }
        while (changed) {
          changed = false
          sweep++
          for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[0].length; c++) {
            if (grid[r][c] !== old || has(r, c)) continue
            const from = AROUND.map(([dr, dc]) => [r + dr, c + dc]).find(([y, x]) => has(y, x))
            if (!from) continue
            const before = [...marked]
            marked.push([r, c])
            changed = true
            yield { at: 'mark', say: `Sweep ${sweep}: ${cell(r, c)} has colour ${old} and a marked neighbour. Mark it.`, vars: { old, sweep }, grid: { rows: grid, tone: { kept: before, pair: [from], now: [[r, c]] } } }
          }
          yield { at: 'again', say: changed ? `Sweep ${sweep} is over and found something, so another one is needed.` : `Sweep ${sweep} found nothing new. The area is complete.`, vars: { old, sweep }, grid: { rows: grid, tone: { kept: marked } } }
        }
        for (const [r, c] of marked) grid[r][c] = colour
        yield { at: 'end', say: `Give all marked cells colour ${colour}.`, vars: { old, sweep }, grid: { rows: grid, tone: { good: marked } } }
        return grid
      },
      code: {
        python: `
def fill_area(grid, row, col, colour):
    rows, cols, old = len(grid), len(grid[0]), grid[row][col]   #@ begin
    marked = [[False] * cols for _ in range(rows)]
    marked[row][col] = True                          #@ begin

    def next_to_marked(r, c):
        return (r > 0 and marked[r - 1][c]
                or r + 1 < rows and marked[r + 1][c]
                or c > 0 and marked[r][c - 1]
                or c + 1 < cols and marked[r][c + 1])

    changed = True
    while changed:                                   #@ again
        changed = False
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == old and not marked[r][c] and next_to_marked(r, c):   #@ mark
                    marked[r][c] = True              #@ mark
                    changed = True                   #@ mark

    for r in range(rows):
        for c in range(cols):
            if marked[r][c]:
                grid[r][c] = colour                  #@ end
    return grid                                      #@ end
`,
        js: `
function fillArea(grid, row, col, colour) {
  const rows = grid.length, cols = grid[0].length, old = grid[row][col];   //@ begin
  const marked = grid.map(() => Array(cols).fill(false));
  marked[row][col] = true;                                   //@ begin

  function nextToMarked(r, c) {
    return (r > 0 && marked[r - 1][c]) || (r + 1 < rows && marked[r + 1][c])
      || (c > 0 && marked[r][c - 1]) || (c + 1 < cols && marked[r][c + 1]);
  }

  let changed = true;
  while (changed) {                                          //@ again
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === old && !marked[r][c] && nextToMarked(r, c)) {   //@ mark
          marked[r][c] = true;                               //@ mark
          changed = true;                                    //@ mark
        }
      }
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (marked[r][c]) grid[r][c] = colour;                 //@ end
    }
  }
  return grid;                                               //@ end
}
`,
        java: `
class Solution {
  static boolean nextToMarked(boolean[][] marked, int r, int c) {
    return (r > 0 && marked[r - 1][c]) || (r + 1 < marked.length && marked[r + 1][c])
        || (c > 0 && marked[r][c - 1]) || (c + 1 < marked[0].length && marked[r][c + 1]);
  }

  static int[][] fillArea(int[][] grid, int row, int col, int colour) {
    int rows = grid.length, cols = grid[0].length, old = grid[row][col];   //@ begin
    boolean[][] marked = new boolean[rows][cols];
    marked[row][col] = true;                                 //@ begin

    boolean changed = true;
    while (changed) {                                        //@ again
      changed = false;
      for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
          if (grid[r][c] == old && !marked[r][c] && nextToMarked(marked, r, c)) {   //@ mark
            marked[r][c] = true;                             //@ mark
            changed = true;                                  //@ mark
          }
        }
      }
    }

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (marked[r][c]) grid[r][c] = colour;               //@ end
      }
    }
    return grid;                                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool nextToMarked(const vector<vector<bool>>& marked, int r, int c) {
  int rows = marked.size(), cols = marked[0].size();
  return (r > 0 && marked[r - 1][c]) || (r + 1 < rows && marked[r + 1][c])
      || (c > 0 && marked[r][c - 1]) || (c + 1 < cols && marked[r][c + 1]);
}

vector<vector<int>> fillArea(vector<vector<int>> grid, int row, int col, int colour) {
  int rows = grid.size(), cols = grid[0].size(), old = grid[row][col];   //@ begin
  vector<vector<bool>> marked(rows, vector<bool>(cols));
  marked[row][col] = true;                                   //@ begin

  bool changed = true;
  while (changed) {                                          //@ again
    changed = false;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (grid[r][c] == old && !marked[r][c] && nextToMarked(marked, r, c)) {   //@ mark
          marked[r][c] = true;                               //@ mark
          changed = true;                                    //@ mark
        }
      }
    }
  }

  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (marked[r][c]) grid[r][c] = colour;                 //@ end
    }
  }
  return grid;                                               //@ end
}
`,
      },
    },
    {
      id: 'call-for-each-neighbour',
      name: 'Let a function call itself for each neighbour',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'Each cell is filled at most once and then calls four times. The calls that are still open need memory: in a winding area they can be as many as the cells.',
      idea: [
        'Write a function `paint` for one cell. Outside the picture, or on another colour, it does nothing. Otherwise it gives the cell the new colour and calls itself for the four neighbours.',
        'No marks are needed, because a filled cell no longer has the old colour. That is only true if the two colours differ, so check that first.',
      ],
      right: 'Every filled cell passes the job on to all its neighbours, so along any way through the area no cell is left out. And each call that goes on uses up one cell of the old colour, so the calls come to an end.',
      use: 'The shortest to write, and good for small pictures. On large ones the calls go too deep: Python stops at 1,000 of them unless you raise the limit, as the code here does.',
      views: { grid: { type: 'grid', label: 'picture' }, open: { type: 'stack', label: 'row,column of the calls that are still open' } },
      *steps({ grid, row, col, colour }) {
        const old = grid[row][col], filled = [], open = []
        const draw = (at, say, now) => ({ at, say, vars: { old, colour }, grid: { rows: grid, tone: { good: filled, now } }, open: { cells: open.map((p) => p.join()), tone: open.length ? { now: [open.length - 1] } : {} } })
        yield draw('begin', old === colour ? `The cell has colour ${colour} already. There is nothing to do.` : `The old colour is ${old}, the new one ${colour}. They differ, so call paint for the clicked cell.`, [[row, col]])
        const paint = function* (r, c) {
          if (grid[r]?.[c] !== old) return
          grid[r][c] = colour
          filled.push([r, c])
          open.push([r, c])
          yield draw('fill', `${cell(r, c)[0].toUpperCase()}${cell(r, c).slice(1)} has the old colour. Fill it, then ask above, below, left and right.`, [[r, c]])
          for (const [dr, dc] of AROUND) yield* paint(r + dr, c + dc)
          open.pop()
          yield draw('around', `All four sides of ${cell(r, c)} are dealt with. ${open.length ? `Go back to ${cell(...open.at(-1))}.` : 'That was the first call, so the area is complete.'}`, open.length ? [open.at(-1)] : [])
        }
        if (old !== colour) yield* paint(row, col)
        yield draw('end', `${filled.length === 1 ? 'One cell has' : `${filled.length} cells have`} the new colour.`, [])
        return grid
      },
      code: {
        python: `
import sys
sys.setrecursionlimit(5000)

def fill_area(grid, row, col, colour):
    old = grid[row][col]                             #@ begin

    def paint(r, c):
        if not (0 <= r < len(grid) and 0 <= c < len(grid[0])) or grid[r][c] != old:
            return
        grid[r][c] = colour                          #@ fill
        paint(r - 1, c)                               #@ around
        paint(r + 1, c)                               #@ around
        paint(r, c - 1)                               #@ around
        paint(r, c + 1)                               #@ around

    if old != colour:                                #@ begin
        paint(row, col)
    return grid                                      #@ end
`,
        js: `
function fillArea(grid, row, col, colour) {
  const old = grid[row][col];                        //@ begin

  function paint(r, c) {
    if (r < 0 || r === grid.length || c < 0 || c === grid[0].length) return;
    if (grid[r][c] !== old) return;
    grid[r][c] = colour;                             //@ fill
    paint(r - 1, c);                                  //@ around
    paint(r + 1, c);                                  //@ around
    paint(r, c - 1);                                  //@ around
    paint(r, c + 1);                                  //@ around
  }

  if (old !== colour) paint(row, col);                //@ begin
  return grid;                                       //@ end
}
`,
        java: `
class Solution {
  static int[][] fillArea(int[][] grid, int row, int col, int colour) {
    int old = grid[row][col];                        //@ begin
    if (old != colour) paint(grid, row, col, old, colour);   //@ begin
    return grid;                                     //@ end
  }

  static void paint(int[][] grid, int r, int c, int old, int colour) {
    if (r < 0 || r == grid.length || c < 0 || c == grid[0].length) return;
    if (grid[r][c] != old) return;
    grid[r][c] = colour;                             //@ fill
    paint(grid, r - 1, c, old, colour);               //@ around
    paint(grid, r + 1, c, old, colour);               //@ around
    paint(grid, r, c - 1, old, colour);               //@ around
    paint(grid, r, c + 1, old, colour);               //@ around
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void paint(vector<vector<int>>& grid, int r, int c, int old, int colour) {
  int rows = grid.size(), cols = grid[0].size();
  if (r < 0 || r == rows || c < 0 || c == cols) return;
  if (grid[r][c] != old) return;
  grid[r][c] = colour;                               //@ fill
  paint(grid, r - 1, c, old, colour);                 //@ around
  paint(grid, r + 1, c, old, colour);                 //@ around
  paint(grid, r, c - 1, old, colour);                 //@ around
  paint(grid, r, c + 1, old, colour);                 //@ around
}

vector<vector<int>> fillArea(vector<vector<int>> grid, int row, int col, int colour) {
  int old = grid[row][col];                          //@ begin
  if (old != colour) paint(grid, row, col, old, colour);   //@ begin
  return grid;                                       //@ end
}
`,
      },
    },
    {
      id: 'queue-of-cells',
      name: 'Keep a queue of cells to go on from',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Each cell enters the queue at most once and looks at four neighbours. The queue holds only the rim of what is filled, mostly far fewer cells than the area has. The JavaScript list also keeps the cells already taken, so at the end it holds the whole area.',
      idea: [
        'Keep a list of cells that are filled but whose neighbours have not been looked at. It begins with the clicked cell.',
        'Take the first one from the list. Fill each neighbour that still has the old colour, and put it at the end. When the list is empty, the area is done. The colour spreads evenly in all directions, like water.',
      ],
      right: 'A cell is filled at the moment it enters the queue, so it can never enter twice. Each one that enters is also taken out and passes the colour on to its neighbours. So everything that hangs together with the click is reached, and nothing else.',
      use: 'For pictures of any size, since nothing calls itself. A stack instead of the queue works as well and only changes the order.',
      views: { grid: { type: 'grid', label: 'picture' }, waiting: { type: 'queue', label: 'row,column of cells still to look around from' } },
      *steps({ grid, row, col, colour }) {
        const old = grid[row][col], filled = [], waiting = []
        const draw = (at, say, now = [], fresh = []) => ({ at, say, vars: { old, colour }, grid: { rows: grid, tone: { good: filled, pair: fresh, now } }, waiting: { cells: waiting.map((p) => p.join()), tone: { pair: fresh.map((_, i) => waiting.length - fresh.length + i) } } })
        if (old === colour) {
          yield draw('same', `The cell has colour ${colour} already. There is nothing to do.`, [[row, col]])
          return grid
        }
        grid[row][col] = colour
        filled.push([row, col])
        waiting.push([row, col])
        yield draw('begin', `The old colour is ${old}. Fill the clicked cell with ${colour} and put it into the queue.`, [[row, col]])
        while (waiting.length) {
          const [r, c] = waiting.shift(), fresh = []
          for (const [dr, dc] of AROUND) {
            const y = r + dr, x = c + dc
            if (grid[y]?.[x] !== old) continue
            grid[y][x] = colour
            filled.push([y, x])
            waiting.push([y, x])
            fresh.push([y, x])
          }
          yield draw(fresh.length ? ['spread', 'fresh'] : 'spread', `Take ${cell(r, c)}. ${fresh.length ? `${fresh.length === 1 ? 'One neighbour has' : `${fresh.length} neighbours have`} the old colour: fill ${fresh.length === 1 ? 'it and queue it' : 'them and queue them'}.` : `No neighbour has the old colour.${waiting.length ? '' : ' The queue is empty.'}`}`, [[r, c]], fresh)
        }
        yield draw('end', `${filled.length === 1 ? 'One cell has' : `${filled.length} cells have`} the new colour.`)
        return grid
      },
      code: {
        python: `
from collections import deque

def fill_area(grid, row, col, colour):
    rows, cols, old = len(grid), len(grid[0]), grid[row][col]
    if old == colour:                                #@ same
        return grid                                  #@ same
    grid[row][col] = colour                          #@ begin
    waiting = deque([(row, col)])                    #@ begin
    while waiting:
        r, c = waiting.popleft()                     #@ spread
        for y, x in (r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1):   #@ spread
            if 0 <= y < rows and 0 <= x < cols and grid[y][x] == old:
                grid[y][x] = colour                  #@ fresh
                waiting.append((y, x))               #@ fresh
    return grid                                      #@ end
`,
        js: `
function fillArea(grid, row, col, colour) {
  const rows = grid.length, cols = grid[0].length, old = grid[row][col];
  if (old === colour) return grid;                   //@ same
  grid[row][col] = colour;                           //@ begin
  const waiting = [[row, col]];                      //@ begin
  for (let i = 0; i < waiting.length; i++) {
    const [r, c] = waiting[i];                       //@ spread
    for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {   //@ spread
      if (y < 0 || y === rows || x < 0 || x === cols || grid[y][x] !== old) continue;
      grid[y][x] = colour;                           //@ fresh
      waiting.push([y, x]);                          //@ fresh
    }
  }
  return grid;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

  static int[][] fillArea(int[][] grid, int row, int col, int colour) {
    int rows = grid.length, cols = grid[0].length, old = grid[row][col];
    if (old == colour) return grid;                  //@ same
    grid[row][col] = colour;                         //@ begin
    Queue<int[]> waiting = new ArrayDeque<>();       //@ begin
    waiting.add(new int[]{row, col});                //@ begin
    while (!waiting.isEmpty()) {
      int[] at = waiting.remove();                   //@ spread
      for (int[] step : AROUND) {                    //@ spread
        int y = at[0] + step[0], x = at[1] + step[1];
        if (y < 0 || y == rows || x < 0 || x == cols || grid[y][x] != old) continue;
        grid[y][x] = colour;                         //@ fresh
        waiting.add(new int[]{y, x});                //@ fresh
      }
    }
    return grid;                                     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> fillArea(vector<vector<int>> grid, int row, int col, int colour) {
  int rows = grid.size(), cols = grid[0].size(), old = grid[row][col];
  if (old == colour) return grid;                    //@ same
  const vector<pair<int, int>> around{{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
  grid[row][col] = colour;                           //@ begin
  queue<pair<int, int>> waiting;                     //@ begin
  waiting.push({row, col});                          //@ begin
  while (!waiting.empty()) {
    auto [r, c] = waiting.front();                   //@ spread
    waiting.pop();                                   //@ spread
    for (auto [dy, dx] : around) {                   //@ spread
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols || grid[y][x] != old) continue;
      grid[y][x] = colour;                           //@ fresh
      waiting.push({y, x});                          //@ fresh
    }
  }
  return grid;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Recolours every cell of the old colour',
      js: `
function fillArea(grid, row, col, colour) {
  const old = grid[row][col];
  return grid.map((line) => line.map((x) => (x === old ? colour : x)));
}
`,
    },
    {
      name: 'Leaks through corners',
      js: `
function fillArea(grid, row, col, colour) {
  const old = grid[row][col];
  const fill = (r, c) => {
    if (grid[r]?.[c] !== old) return;
    grid[r][c] = colour;
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) fill(y, x);
  };
  if (old !== colour) fill(row, col);
  return grid;
}
`,
    },
    {
      name: 'Spreads from cells that had the new colour before',
      js: `
function fillArea(grid, row, col, colour) {
  const old = grid[row][col];
  if (old === colour) return grid;
  grid[row][col] = colour;
  for (let changed = true; changed;) {
    changed = false;
    grid.forEach((line, r) => line.forEach((x, c) => {
      if (x !== old || ![grid[r - 1]?.[c], grid[r + 1]?.[c], line[c - 1], line[c + 1]].includes(colour)) return;
      line[c] = colour;
      changed = true;
    }));
  }
  return grid;
}
`,
    },
    {
      name: 'Walks only to the right and down',
      js: `
function fillArea(grid, row, col, colour) {
  const old = grid[row][col];
  const fill = (r, c) => {
    if (grid[r]?.[c] !== old) return;
    grid[r][c] = colour;
    fill(r + 1, c);
    fill(r, c + 1);
  };
  if (old !== colour) fill(row, col);
  return grid;
}
`,
    },
  ],
  mistakes: [
    { title: 'Replacing the colour everywhere', text: 'The same colour can appear in another corner of the picture. Only what hangs together with the click may change.', wrong: 'Recolours every cell of the old colour', shows: { grid: [[1, 6, 1]], row: 0, col: 0, colour: 6 } },
    { title: 'Leaking through corners', text: 'Two cells that touch at a corner are not neighbours here. With eight directions the colour slips through a thin diagonal line.', wrong: 'Leaks through corners', shows: { grid: [[1, 2], [2, 1]], row: 0, col: 0, colour: 3 } },
    { title: 'Taking the new colour as the mark', text: 'Some cells may have had the new colour from the start. If the filling also goes on from them, it jumps into areas that were never clicked. Go on only from cells you have filled yourself.', wrong: 'Spreads from cells that had the new colour before', shows: { grid: [[1, 6, 1]], row: 0, col: 0, colour: 6 } },
    { title: 'Forgetting that both colours can be equal', text: 'Then a filled cell still has the old colour, so its neighbours fill it again, and so on without end. Return at once when nothing would change.' },
  ],
  questions: [
    { q: 'Queue or stack, does it matter?', a: 'Not for the result. With a queue the colour grows evenly around the click, with a stack it runs far in one direction first. The function that calls itself behaves like the stack.' },
    { q: 'What if similar colours should count as equal?', a: 'Compare the difference with a limit instead of asking for the same number. Always compare with the colour of the clicked cell. Then you do need marks, because a new colour may be similar to the old one. And do not return early when both colours are equal, because similar cells still have to change.' },
    { q: 'How do real drawing programs do it?', a: 'They usually fill whole horizontal runs at once and only queue the runs above and below. The idea is the same, but far fewer entries go through the queue.' },
    { q: 'How is this related to counting islands?', a: 'It is the same walk, started once. Whoever counts islands starts it again at each land cell that has not been reached yet.' },
  ],
  related: ['count-the-islands', 'minutes-until-all-are-reached'],
}
