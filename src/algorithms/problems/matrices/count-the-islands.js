const AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const cellsOf = (chart, letter) => chart.flatMap((row, r) => [...row].map((x, c) => [r, c, x])).filter(([, , x]) => x === letter).map(([r, c]) => [r, c])
const cell = (r, c) => `row ${r}, column ${c}`

export default {
  rank: 16,
  title: 'Count the islands',
  known: ['connected components in a grid'],
  also: ['number of islands', 'islands in a matrix'],
  level: 'medium',
  tags: ['depth-first search', 'union-find', 'matrix', 'graph'],
  topics: ['graph-traversal', 'dsu', 'graphs'],
  about: 'Land cells that share a side belong together. How many islands does a map of land and water have?',

  task: [
    'You get a sea chart as a list of rows. Each letter is one cell: `#` is land, `.` is water. All rows have the same length.',
    'Two land cells belong to the same island if they share a side. Touching at a corner is not enough. Return how many islands the chart shows. Beyond its edge there is only water.',
  ],
  call: {
    name: 'countIslands',
    takes: { chart: { type: 'string[]', label: 'Rows of the chart', least: 1, upTo: 300, most: 7 } },
    gives: 'int',
    valid({ chart }) {
      if (!chart[0].length || chart.some((row) => row.length !== chart[0].length)) return 'Chart: all rows need the same number of cells, at least one.'
      if (chart[0].length > 300) return 'Chart: at most 300 cells in a row.'
      if (chart.some((row) => /[^#.]/.test(row))) return 'Chart: use # for land and . for water.'
    },
  },
  examples: [
    { in: { chart: ['#.#..', '#.#.#', '###..', '...##'] }, out: 3, why: 'The large one looks like a U, its two arms meet at the bottom. The two cells below it touch it only at a corner, so they are an island of their own. The third is a single cell on the right.' },
    { in: { chart: ['#.', '.#'] }, out: 2, why: 'The two cells share a corner, but no side.' },
    { in: { chart: ['...', '...'] }, out: 0, why: 'There is only water.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That is up to 90,000 cells. Looking at each a few times is fine, comparing each with every other is not.' },
    { is: 'An island may cover almost the whole chart', so: 'A function that calls itself once per cell can go tens of thousands of calls deep and break off.', met: ({ chart }) => cellsOf(chart, '#').length > 40000 },
  ],
  hints: [
    'Go through the cells row by row. You come to a land cell. How do you know whether its island was counted already?',
    'Mark the whole island at the moment you meet its first cell. Then every other cell of it will be recognised later.',
    'From the first cell go to all land neighbours, from there to theirs, and so on. A stack holds the cells whose neighbours you still have to look at.',
  ],
  asks: {
    views: { chart: { type: 'grid', label: 'chart', look: 'map' } },
    *steps({ chart }) {
      const rows = chart.map((row) => [...row]), draw = (say, tone = {}) => ({ say, chart: { rows, tone } })
      const u = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2]]
      yield draw('You get a chart. The solid cells are land, the framed ones are water.')
      yield draw('Land cells that share a side belong together. These two do.', { pair: [[0, 0], [1, 0]] })
      yield draw('The left and the right arm meet at the bottom. So all of this is one island.', { good: u })
      yield draw('These two touch only at a corner. That does not connect them.', { bad: [[2, 2], [3, 3]] })
      yield draw('So the two cells at the bottom right are a second island, and the single cell above is the third.', { good: u, pair: [[3, 3], [3, 4]], kept: [[1, 4]] })
      yield draw('Asked for is the number of islands: 3.', { good: u, pair: [[3, 3], [3, 4]], kept: [[1, 4]] })
    },
  },
  cases: [
    { name: 'One cell of land', in: { chart: ['#'] } },
    { name: 'One cell of water', in: { chart: ['.'] } },
    { name: 'All land', in: { chart: ['####', '####', '####'] } },
    { name: 'Chequered', in: { chart: ['#.#.', '.#.#', '#.#.'] } },
    { name: 'A ring around a lake', in: { chart: ['#####', '#...#', '#.#.#', '#...#', '#####'] } },
    { name: 'A single row', in: { chart: ['##.#.##'] } },
    { name: 'A single column', in: { chart: ['#', '.', '#', '#'] } },
    { name: 'Land at the ends of two rows', in: { chart: ['..#', '#..', '..#'] } },
    { name: 'Two arms that touch along two cells', in: { chart: ['#.##', '####'] } },
    { name: 'A spiral', in: { chart: ['.###.', '...#.', '##.#.', '#..#.', '####.'] } },
  ],
  large: [100, 300],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 6), land = r.pick([0.45, 0.6, 0.75])
    return { chart: r.list(rows, () => r.list(cols, () => (r.chance(land) ? '#' : '.')).join('')) }
  },
  worst: (n) => ({ chart: Array.from({ length: n }, (_, r) => (r % 2 ? (r % 4 === 1 ? '.'.repeat(n - 1) + '#' : '#' + '.'.repeat(n - 1)) : '#'.repeat(n))) }),

  approaches: [
    {
      id: 'walk-each-island',
      name: 'Walk over each island once',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'With r rows and c columns: every land cell goes onto the stack once and looks at its four neighbours once. The marks need one entry per cell.',
      idea: [
        'Read the chart like a page, row by row. At a land cell that has no mark, a new island begins, so count it.',
        'Before reading on, walk over this whole island and mark every cell of it. A stack holds the cells that were found but whose neighbours have not been looked at. Take one, mark its unmarked land neighbours, put them onto the stack, and go on until it is empty.',
      ],
      right: 'The walk follows every shared side and crosses no water, so it marks exactly one island. All its other cells carry a mark when the reading comes to them, and only its first cell was counted. So each island adds 1, whatever its shape.',
      use: 'The first choice. With small changes it also gives the size of each island or the length of its coast.',
      views: { chart: { type: 'grid', label: 'chart: land shows the number of its island', look: 'map' }, waiting: { type: 'stack', label: 'row,column of cells still to look around from' } },
      *steps({ chart }) {
        const rows = chart.length, cols = chart[0].length, shown = chart.map((row) => [...row]), waiting = []
        let islands = 0
        const draw = (at, say, tone = {}, tops = {}) => ({ at, say, vars: { islands }, chart: { rows: shown, tone: { good: shown.flatMap((row, r) => row.map((x, c) => [r, c, x])).filter(([, , x]) => typeof x === 'number').map(([r, c]) => [r, c]), kept: waiting, ...tone } }, waiting: { cells: waiting.map((p) => p.join()), tone: tops } })
        yield draw('begin', 'No cell has a mark. Read row by row and look for land.')
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (shown[r][c] !== '#') continue
          islands++
          shown[r][c] = islands
          waiting.push([r, c])
          yield draw('start', `Land at ${cell(r, c)} without a mark. This is island ${islands}.`, { now: [[r, c]] }, { now: [0] })
          while (waiting.length) {
            const [y, x] = waiting.pop(), fresh = []
            for (const [dy, dx] of AROUND) {
              const ny = y + dy, nx = x + dx
              if (shown[ny]?.[nx] !== '#') continue
              shown[ny][nx] = islands
              waiting.push([ny, nx])
              fresh.push([ny, nx])
            }
            yield draw(fresh.length ? ['visit', 'fresh'] : 'visit', fresh.length ? `Look around from ${cell(y, x)}. ${fresh.length === 1 ? 'One neighbour is' : `${fresh.length} neighbours are`} new land and ${fresh.length === 1 ? 'belongs' : 'belong'} to island ${islands} too.` : `Look around from ${cell(y, x)}. Nothing new here.${waiting.length ? '' : ` The stack is empty, so island ${islands} is complete.`}`, { now: [[y, x]] })
          }
        }
        yield draw('end', `All cells are read. The chart has ${islands} ${islands === 1 ? 'island' : 'islands'}.`)
        return islands
      },
      code: {
        python: `
def count_islands(chart):
    rows, cols = len(chart), len(chart[0])
    marked = [[False] * cols for _ in range(rows)]     #@ begin
    islands = 0                                        #@ begin
    for r in range(rows):
        for c in range(cols):
            if chart[r][c] == "." or marked[r][c]:
                continue
            islands += 1                               #@ start
            marked[r][c] = True                        #@ start
            waiting = [(r, c)]                         #@ start
            while waiting:
                y, x = waiting.pop()                   #@ visit
                for ny, nx in (y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1):   #@ visit
                    if not (0 <= ny < rows and 0 <= nx < cols):
                        continue
                    if chart[ny][nx] == "#" and not marked[ny][nx]:
                        marked[ny][nx] = True          #@ fresh
                        waiting.append((ny, nx))       #@ fresh
    return islands                                     #@ end
`,
        js: `
function countIslands(chart) {
  const rows = chart.length, cols = chart[0].length;
  const marked = chart.map(() => Array(cols).fill(false));    //@ begin
  let islands = 0;                                            //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (chart[r][c] === "." || marked[r][c]) continue;
      islands++;                                              //@ start
      marked[r][c] = true;                                    //@ start
      const waiting = [[r, c]];                               //@ start
      while (waiting.length > 0) {
        const [y, x] = waiting.pop();                         //@ visit
        for (const [ny, nx] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) {   //@ visit
          if (ny < 0 || ny === rows || nx < 0 || nx === cols) continue;
          if (chart[ny][nx] === "#" && !marked[ny][nx]) {
            marked[ny][nx] = true;                            //@ fresh
            waiting.push([ny, nx]);                           //@ fresh
          }
        }
      }
    }
  }
  return islands;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

  static int countIslands(String[] chart) {
    int rows = chart.length, cols = chart[0].length();
    boolean[][] marked = new boolean[rows][cols];             //@ begin
    int islands = 0;                                          //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (chart[r].charAt(c) == '.' || marked[r][c]) continue;
        islands++;                                            //@ start
        marked[r][c] = true;                                  //@ start
        Deque<int[]> waiting = new ArrayDeque<>();            //@ start
        waiting.push(new int[]{r, c});                        //@ start
        while (!waiting.isEmpty()) {
          int[] at = waiting.pop();                           //@ visit
          for (int[] step : AROUND) {                         //@ visit
            int y = at[0] + step[0], x = at[1] + step[1];
            if (y < 0 || y == rows || x < 0 || x == cols) continue;
            if (chart[y].charAt(x) == '#' && !marked[y][x]) {
              marked[y][x] = true;                            //@ fresh
              waiting.push(new int[]{y, x});                  //@ fresh
            }
          }
        }
      }
    }
    return islands;                                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int countIslands(const vector<string>& chart) {
  int rows = chart.size(), cols = chart[0].size();
  const vector<pair<int, int>> around{{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
  vector<vector<bool>> marked(rows, vector<bool>(cols));      //@ begin
  int islands = 0;                                            //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (chart[r][c] == '.' || marked[r][c]) continue;
      islands++;                                              //@ start
      marked[r][c] = true;                                    //@ start
      vector<pair<int, int>> waiting{{r, c}};                 //@ start
      while (!waiting.empty()) {
        auto [cy, cx] = waiting.back();                       //@ visit
        waiting.pop_back();                                   //@ visit
        for (auto [dy, dx] : around) {                        //@ visit
          int y = cy + dy, x = cx + dx;
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          if (chart[y][x] == '#' && !marked[y][x]) {
            marked[y][x] = true;                              //@ fresh
            waiting.push_back({y, x});                        //@ fresh
          }
        }
      }
    }
  }
  return islands;                                             //@ end
}
`,
      },
    },
    {
      id: 'join-up-and-left',
      name: 'Join each cell with the ones above and left',
      time: 'O(r · c · log(r · c))', space: 'O(r · c)',
      cost: 'Each land cell asks two neighbours at most. The way to the top of a group takes at most about log(r · c) steps on average, and mostly one or two, so the time is practically that of one reading.',
      idea: [
        'Read the chart row by row and keep the land read so far in groups. Every land cell first counts as an island of its own.',
        'Then compare it with the cell above and the cell to the left, the only neighbours that were read before. If one of them is land and belongs to another group, the two groups turn out to be one island, and the number goes down by 1.',
        'Union-find keeps the groups: each cell knows a parent, and the cell at the top stands for the whole group. Cells are numbered `row · columns + column`.',
      ],
      right: 'Each shared side lies between two cells, and the one that is read later looks at it, upwards or to the left. So no connection is missed. The number goes down only when two separate groups meet, so it always equals the number of islands in the part read so far.',
      use: 'When the chart arrives row by row, or when new land appears later and the number is asked for after each change.',
      views: { chart: { type: 'grid', label: 'chart: land shows the number of its top cell', look: 'map' } },
      *steps({ chart }) {
        const rows = chart.length, cols = chart[0].length, parent = new Map()
        const top = (i) => { while (parent.get(i) !== i) i = parent.get(i); return i }
        let islands = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { islands }, chart: { rows: chart.map((row, r) => [...row].map((x, c) => (parent.has(r * cols + c) ? top(r * cols + c) : x))), tone } })
        const group = (i) => [...parent.keys()].filter((k) => top(k) === i).map((k) => [Math.floor(k / cols), k % cols])
        yield draw('begin', 'Nothing is read yet, so there is no island.')
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (chart[r][c] === '.') continue
          const id = r * cols + c
          parent.set(id, id)
          islands++
          const up = r && chart[r - 1][c] === '#', left = c && chart[r][c - 1] === '#'
          yield draw('land', `Land at ${cell(r, c)}. It has number ${id} and counts as an island of its own for now: ${islands}.${up || left ? '' : ' Neither above nor left is land.'}`, { now: [[r, c]] })
          for (const [yes, other, where] of [[up, id - cols, 'above'], [left, id - 1, 'to the left']]) {
            if (!yes) continue
            const a = top(other), b = top(id)
            if (a === b) { yield draw('look', `The cell ${where} is land too, but both already belong to group ${a}. Nothing changes.`, { kept: group(a), now: [[r, c]] }); continue }
            parent.set(b, a)
            islands--
            yield draw(['look', 'join'], `The cell ${where} is land and belongs to group ${a}. ${group(a).length > 2 && b !== id ? `So groups ${a} and ${b} are one island` : 'Join it'}: ${islands} left.`, { good: group(a), now: [[r, c]] })
          }
        }
        yield draw('end', `The last row is read. ${islands} ${islands === 1 ? 'group is' : 'groups are'} left, and each one is an island.`)
        return islands
      },
      code: {
        python: `
def count_islands(chart):
    rows, cols = len(chart), len(chart[0])
    parent = list(range(rows * cols))              #@ begin
    islands = 0                                    #@ begin

    def top(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for r in range(rows):
        for c in range(cols):
            if chart[r][c] == ".":
                continue
            islands += 1                           #@ land
            for y, x in (r - 1, c), (r, c - 1):    #@ look
                if y < 0 or x < 0 or chart[y][x] == ".":
                    continue
                a, b = top(y * cols + x), top(r * cols + c)   #@ look
                if a != b:
                    parent[b] = a                  #@ join
                    islands -= 1                   #@ join
    return islands                                 #@ end
`,
        js: `
function countIslands(chart) {
  const rows = chart.length, cols = chart[0].length;
  const parent = Array.from({ length: rows * cols }, (_, i) => i);   //@ begin
  let islands = 0;                                           //@ begin

  function top(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (chart[r][c] === ".") continue;
      islands++;                                             //@ land
      for (const [y, x] of [[r - 1, c], [r, c - 1]]) {       //@ look
        if (y < 0 || x < 0 || chart[y][x] === ".") continue;
        const a = top(y * cols + x), b = top(r * cols + c);  //@ look
        if (a !== b) {
          parent[b] = a;                                     //@ join
          islands--;                                         //@ join
        }
      }
    }
  }
  return islands;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] parent;

  static int top(int i) {
    while (parent[i] != i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }

  static int countIslands(String[] chart) {
    int rows = chart.length, cols = chart[0].length();
    parent = new int[rows * cols];                           //@ begin
    for (int i = 0; i < parent.length; i++) parent[i] = i;   //@ begin
    int islands = 0;                                         //@ begin

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (chart[r].charAt(c) == '.') continue;
        islands++;                                           //@ land
        for (int[] at : new int[][]{{r - 1, c}, {r, c - 1}}) {   //@ look
          if (at[0] < 0 || at[1] < 0 || chart[at[0]].charAt(at[1]) == '.') continue;
          int a = top(at[0] * cols + at[1]), b = top(r * cols + c);   //@ look
          if (a != b) {
            parent[b] = a;                                   //@ join
            islands--;                                       //@ join
          }
        }
      }
    }
    return islands;                                          //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int i) {
  while (parent[i] != i) {
    parent[i] = parent[parent[i]];
    i = parent[i];
  }
  return i;
}

int countIslands(const vector<string>& chart) {
  int rows = chart.size(), cols = chart[0].size();
  vector<int> parent(rows * cols);                           //@ begin
  iota(parent.begin(), parent.end(), 0);                     //@ begin
  int islands = 0;                                           //@ begin

  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (chart[r][c] == '.') continue;
      islands++;                                             //@ land
      for (auto [y, x] : {pair{r - 1, c}, pair{r, c - 1}}) {   //@ look
        if (y < 0 || x < 0 || chart[y][x] == '.') continue;
        int a = top(parent, y * cols + x), b = top(parent, r * cols + c);   //@ look
        if (a != b) {
          parent[b] = a;                                     //@ join
          islands--;                                         //@ join
        }
      }
    }
  }
  return islands;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets islands connect over corners',
      js: `
function countIslands(chart) {
  const grid = chart.map((row) => [...row]);
  const sink = (r, c) => {
    if (grid[r]?.[c] !== '#') return;
    grid[r][c] = '.';
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) sink(y, x);
  };
  let islands = 0;
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[0].length; c++) if (grid[r][c] === '#') { islands++; sink(r, c); }
  return islands;
}
`,
    },
    {
      name: 'Counts a cell when nothing lies above and left of it',
      js: `
function countIslands(chart) {
  let islands = 0;
  for (let r = 0; r < chart.length; r++) for (let c = 0; c < chart[0].length; c++) {
    if (chart[r][c] === '#' && chart[r - 1]?.[c] !== '#' && chart[r][c - 1] !== '#') islands++;
  }
  return islands;
}
`,
    },
    {
      name: 'Joins the end of a row with the start of the next one',
      js: `
function countIslands(chart) {
  const cols = chart[0].length, cells = [...chart.join('')];
  let islands = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== '#') continue;
    islands++;
    const waiting = [i];
    cells[i] = '.';
    while (waiting.length) {
      const at = waiting.pop();
      for (const next of [at - cols, at + cols, at - 1, at + 1]) if (cells[next] === '#') { cells[next] = '.'; waiting.push(next); }
    }
  }
  return islands;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going over corners', text: 'Only four neighbours count here: above, below, left and right. With all eight around a cell, two islands that touch at a corner become one.', wrong: 'Lets islands connect over corners', shows: { chart: ['#.', '.#'] } },
    { title: 'Counting beginnings', text: 'A cell with water above and to the left looks like the start of an island. But a U has two such cells, and you only see at the bottom that they belong together.', wrong: 'Counts a cell when nothing lies above and left of it', shows: { chart: ['#.#', '###'] } },
    { title: 'Falling over the edge into the next row', text: 'If the cells are numbered in one long list, number + 1 leads from the end of a row to the start of the next. Check the column before you step sideways.', wrong: 'Joins the end of a row with the start of the next one', shows: { chart: ['..#', '#..'] } },
    { title: 'Marking a cell only when it is taken from the stack', text: 'Until then it can be put there by up to four neighbours. The answer stays right, but the stack gets several times as large. Mark a cell when it is found.' },
  ],
  questions: [
    { q: 'What if corners count as connected?', a: 'Then each cell has eight neighbours instead of four. Add the four diagonal steps to the list of neighbours, everything else stays the same.' },
    { q: 'Should I use a stack, a queue or recursion?', a: 'All three mark the same cells. The stack and the queue only differ in the order. Recursion is the shortest to write, but on a large island it can go so deep that the program breaks off.' },
    { q: 'How do I find the largest island?', a: 'Count how many cells are taken from the stack during each walk. That is the size of the island. Keep the largest one.' },
    { q: 'Can I do it without marks?', a: 'If you are allowed to change the chart, turn each land cell into water when you reach it. Then the chart itself remembers what is done, but it is destroyed afterwards.' },
    { q: 'What does this have to do with graphs?', a: 'The land cells are points, and each shared side is a link. An island is then a connected group of points, and the two ways here are the two usual ways to count such groups.' },
  ],
  related: ['count-connected-groups'],
}
