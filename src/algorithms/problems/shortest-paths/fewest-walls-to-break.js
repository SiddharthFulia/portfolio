const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const FAR = Infinity
const cell = ([r, c]) => `row ${r}, column ${c}`
const walls = (n) => (n === 1 ? '1 wall' : `${n} walls`)
const cellsIn = (cheese, letter) => cheese.flatMap((row, r) => [...row].flatMap((x, c) => (x === letter ? [[r, c]] : [])))
const beside = (cheese, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => cheese[y]?.[x])
// The cheese as a picture; `at` says what stands in a cell instead of the wall or the hole
const block = (cheese, at, tone = {}) => ({ rows: cheese.map((row, r) => [...row].map((x, c) => at(r, c) ?? x)), left: cheese.map((_, r) => r), top: [...cheese[0]].map((_, c) => c), tone })
const wayTo = (from, goal) => { const way = [goal]; while (from.has(way[0])) way.unshift(from.get(way[0])); return way.map((k) => k.split(',').map(Number)) }
const flood = (cheese, open) => {
  const seen = new Set(['0,0']), list = [[0, 0]]
  for (const p of list) for (const q of beside(cheese, p)) if (!seen.has(String(q)) && (cheese[q[0]][q[1]] === '.' || open.has(String(q)))) { seen.add(String(q)); list.push(q) }
  return list
}

export default {
  rank: 455,
  title: 'Fewest walls to break',
  known: ['0-1 BFS', "Dijkstra's algorithm", 'breadth-first search by levels'],
  also: ['minimum obstacle removal to reach corner', 'zero-one breadth-first search', 'minimum walls to remove in a grid'],
  level: 'hard',
  sections: ['graph-search', 'matrices'],
  tags: ['shortest path', 'breadth-first search', 'matrix', 'heap'],
  topics: ['dijkstra-bellman', 'queues', 'graph-traversal'],
  about: 'A mouse wants to get from one corner of a cheese to the other. Holes are free, walls it has to gnaw. How many walls at least?',

  task: [
    'A mouse sits in a piece of cheese with many holes. The cheese is given as a list of rows: `.` is a hole and `#` is a wall of solid cheese. The mouse starts at the upper left and wants to get to the lower right. These two cells are always holes.',
    'It goes from cell to cell, up, right, down or left. Walking through holes costs it nothing, however far it is. To enter a wall, it has to gnaw through it first.',
    'The mouse has eaten enough today. Return the smallest number of walls it has to gnaw through on its way.',
  ],
  call: {
    name: 'fewestWalls',
    takes: { cheese: { type: 'string[]', label: 'Rows of the cheese', least: 1, upTo: 300, most: 7 } },
    gives: 'int',
    valid({ cheese }) {
      if (!cheese[0].length || cheese.some((row) => row.length !== cheese[0].length)) return 'Cheese: all rows need the same number of cells, at least one.'
      if (cheese[0].length > 300) return 'Cheese: at most 300 cells in a row.'
      if (cheese.some((row) => /[^#.]/.test(row))) return 'Cheese: use # for a wall and . for a hole.'
      if (cheese[0][0] !== '.' || cheese.at(-1).at(-1) !== '.') return 'Cheese: the first and the last cell have to be holes.'
    },
  },
  examples: [
    { in: { cheese: ['.##..##', '.##....', '.#.####', '...###.', '######.'] }, out: 2, why: 'Down and around to the hole in row 2, column 2. From there up through one wall, then to the right, and down through a second one.' },
    { in: { cheese: ['...', '##.', '...', '.##', '...'] }, out: 0, why: 'The holes are joined all the way. The mouse walks a long detour and eats nothing.' },
    { in: { cheese: ['.##', '###', '##.'] }, out: 3, why: 'No holes on the way. The shortest tunnel goes through three walls.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That is up to 90,000 cells. Look at each cell a few times at most, and never at whole ways.' },
    { is: 'There is always a way', so: 'With enough gnawing the mouse gets everywhere, so there is no case without an answer.', met: ({ cheese }) => cheese.join('').includes('#') },
  ],
  hints: [
    'Suppose the mouse is full and cannot gnaw at all. Which cells does it reach?',
    'And which cells does it reach with exactly one wall? Where does it have to stand when it starts to gnaw?',
    'A step into a hole costs 0, a step into a wall costs 1. In which order should you look at the cells, so that each number is final at once?',
  ],
  asks: {
    views: { cheese: { type: 'grid', label: 'solid cells are walls', look: 'map' } },
    *steps({ cheese }) {
      const straight = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [4, 6]]
      const best = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [2, 6], [3, 6], [4, 6]]
      const draw = (say, way = [], look = 'good', vars = {}) => {
        const eaten = way.filter(([r, c]) => cheese[r][c] === '#')
        return { say, vars, cheese: block(cheese, (r, c) => { const k = eaten.findIndex(([y, x]) => y === r && x === c); return k < 0 ? undefined : k + 1 }, way.length ? { [look]: way, now: eaten } : { now: [[0, 0], [4, 6]] }) }
      }
      yield draw('The mouse sits at the upper left and wants to get to the lower right. Solid cells are walls of cheese.')
      yield draw('One way: around at the bottom, then straight to the right. It is short, only 10 steps, but goes through 3 walls.', straight, 'pair', { walls: 3 })
      yield draw('Another way goes up again in the middle. It takes 14 steps, but only 2 walls are in it.', best, 'good', { walls: 2 })
      yield draw('Steps do not count, only walls. With 1 wall nobody gets through, so the answer is 2.', best, 'good', { walls: 2 })
    },
  },
  cases: [
    { name: 'One cell', in: { cheese: ['.'] } },
    { name: 'One row', in: { cheese: ['.#.##.'] } },
    { name: 'One column', in: { cheese: ['.', '#', '.', '#', '.'] } },
    { name: 'No walls', in: { cheese: ['....', '....', '....'] } },
    { name: 'Solid cheese', in: { cheese: ['.###', '####', '###.'] } },
    { name: 'Down, up and down again', in: { cheese: ['.#...', '.#.#.', '...#.'] } },
    { name: 'A thin wall behind a detour', in: { cheese: ['.##.', '.##.', '..#.', '.##.', '....'] } },
    { name: 'One thick wall', in: { cheese: ['..###..', '..###..', '..###..'] } },
    { name: 'Back to the left', in: { cheese: ['....', '###.', '.#..', '.###', '..#.'] } },
    { name: 'Holes that touch at corners', in: { cheese: ['.#.#', '#.#.', '.#.#', '#.#.'] } },
  ],
  large: [60, 300],
  random(r, n) {
    const rows = n ?? r.int(2, 4), cols = n ?? r.int(2, 5), much = r.pick(n ? [0.45, 0.6] : [0.4, 0.55])
    return { cheese: r.list(rows, (y) => r.list(cols, (x) => (y + x > 0 && y + x < rows + cols - 2 && r.chance(much) ? '#' : '.')).join('')) }
  },
  worst: (n) => ({ cheese: Array.from({ length: n }, (_, r) => (r % 2 ? '#'.repeat(n - 1) + (r === n - 1 ? '.' : '#') : '.'.repeat(n))) }),

  approaches: [
    {
      id: 'sets-of-walls',
      name: 'Take away sets of walls',
      time: 'O(r · c · 2ʷ)', space: 'O(r · c)',
      cost: 'w is the number of walls in the cheese. For each set of them, one search looks at all cells. With 30 walls there are a billion sets.',
      idea: [
        'First try it without gnawing: which cells does the mouse reach through holes alone? If the goal is among them, the answer is 0.',
        'Then take away one wall, each of them in turn, and search again. Then every two walls, every three, and so on. The first set that opens a way is a smallest one.',
      ],
      right: 'The sets are tried in the order of their size, and no set is left out. So when the first way opens, all smaller sets have failed before.',
      use: 'For very small grids, or to check another solution. The search for a single set is useful on its own: it tells what is joined.',
      growth: false,
      views: { cheese: { type: 'grid', label: 'orange: taken away, blue: reached', look: 'map' } },
      *steps({ cheese }) {
        const all = cellsIn(cheese, '#'), goal = [cheese.length - 1, cheese[0].length - 1]
        let tried = 0
        const draw = (at, say, open, look = 'pair', vars = {}) => { const reached = flood(cheese, new Set(open.map(String))); return { at, say, vars, cheese: block(cheese, (r, c) => (open.some(([y, x]) => y === r && x === c) ? '' : undefined), { now: open, [look]: reached.filter((p) => !open.some((q) => String(q) === String(p))) }) } }
        function* choose(from, left, open) {
          if (!left) { tried++; const there = flood(cheese, new Set(open.map(String))).some((p) => String(p) === String(goal)); return there ? open : null }
          for (let i = from; i <= all.length - left; i++) { const hit = yield* choose(i + 1, left - 1, [...open, all[i]]); if (hit) return hit; if (left === 1 && tried <= 4) yield draw('try', `Take away ${open.length ? 'also ' : 'only '}the wall in ${cell(all[i])}. The mouse still does not reach the goal.`, [...open, all[i]], 'pair', { size: open.length + 1 }) }
          return null
        }
        for (let size = 0; size <= all.length; size++) {
          const before = tried, hit = yield* choose(0, size, [])
          if (hit) { yield draw('found', size ? `Without ${size < 3 ? `the ${size === 1 ? 'wall' : 'walls'} in ${hit.map(cell).join(' and in ')}` : `the ${size} orange walls`} the goal is reached. All smaller sets have failed, so the answer is ${size}.` : 'The goal is reached through holes alone. The answer is 0.', hit, 'good', { size }); return size }
          yield draw('size', size ? `None of the ${tried - before} sets with ${walls(size)} opens a way. Go on with ${size + 1}.` : 'Through holes alone the mouse reaches the blue cells, and the goal is not among them. Now take away walls.', [], 'pair', { size })
        }
      },
      code: {
        python: `
from itertools import combinations

def fewest_walls(cheese):
    rows, cols = len(cheese), len(cheese[0])
    walls = [(r, c) for r in range(rows) for c in range(cols) if cheese[r][c] == "#"]

    def opens(taken):
        seen = {(0, 0)}
        waiting = [(0, 0)]
        while waiting:
            r, c = waiting.pop()                  #@ try
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols) or (y, x) in seen:
                    continue
                if cheese[y][x] == "." or (y, x) in taken:
                    seen.add((y, x))
                    waiting.append((y, x))
        return (rows - 1, cols - 1) in seen       #@ try

    for size in range(len(walls) + 1):            #@ size
        for taken in combinations(walls, size):
            if opens(set(taken)):                 #@ found
                return size                       #@ found
`,
        js: `
function fewestWalls(cheese) {
  const rows = cheese.length, cols = cheese[0].length;
  const open = cheese.map((row) => [...row].map((x) => x === "."));
  const walls = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (!open[r][c]) walls.push([r, c]);
  }

  function reached() {
    const seen = open.map((row) => row.map(() => false));
    seen[0][0] = true;
    const waiting = [[0, 0]];
    while (waiting.length > 0) {
      const [r, c] = waiting.pop();               //@ try
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (!open[y]?.[x] || seen[y][x]) continue;
        seen[y][x] = true;
        waiting.push([y, x]);
      }
    }
    return seen[rows - 1][cols - 1];              //@ try
  }

  function opens(from, left) {
    if (left === 0) return reached();
    for (let i = from; i < walls.length; i++) {
      const [r, c] = walls[i];
      open[r][c] = true;
      if (opens(i + 1, left - 1)) return true;
      open[r][c] = false;
    }
    return false;
  }

  let size = 0;                                   //@ size
  while (!opens(0, size)) size++;                 //@ size
  return size;                                    //@ found
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] STEPS = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  static boolean[][] open;
  static List<int[]> walls;

  static boolean reached() {
    int rows = open.length, cols = open[0].length;
    boolean[][] seen = new boolean[rows][cols];
    seen[0][0] = true;
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.push(new int[] {0, 0});
    while (!waiting.isEmpty()) {
      int[] at = waiting.pop();                   //@ try
      for (int[] step : STEPS) {
        int y = at[0] + step[0], x = at[1] + step[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (!open[y][x] || seen[y][x]) continue;
        seen[y][x] = true;
        waiting.push(new int[] {y, x});
      }
    }
    return seen[rows - 1][cols - 1];              //@ try
  }

  static boolean opens(int from, int left) {
    if (left == 0) return reached();
    for (int i = from; i < walls.size(); i++) {
      int[] wall = walls.get(i);
      open[wall[0]][wall[1]] = true;
      if (opens(i + 1, left - 1)) return true;
      open[wall[0]][wall[1]] = false;
    }
    return false;
  }

  static int fewestWalls(String[] cheese) {
    open = new boolean[cheese.length][cheese[0].length()];
    walls = new ArrayList<>();
    for (int r = 0; r < open.length; r++) {
      for (int c = 0; c < open[0].length; c++) {
        open[r][c] = cheese[r].charAt(c) == '.';
        if (!open[r][c]) walls.add(new int[] {r, c});
      }
    }
    int size = 0;                                 //@ size
    while (!opens(0, size)) size++;               //@ size
    return size;                                  //@ found
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

bool reached(const vector<string>& cheese) {
  int rows = cheese.size(), cols = cheese[0].size();
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  seen[0][0] = true;
  vector<pair<int, int>> waiting = {{0, 0}};
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  while (!waiting.empty()) {
    auto [r, c] = waiting.back();                 //@ try
    waiting.pop_back();
    for (int k = 0; k < 4; k++) {
      int y = r + down[k], x = c + right[k];
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (cheese[y][x] == '#' || seen[y][x]) continue;
      seen[y][x] = true;
      waiting.push_back({y, x});
    }
  }
  return seen[rows - 1][cols - 1];                //@ try
}

bool opens(vector<string>& cheese, vector<pair<int, int>>& walls, int from, int left) {
  if (left == 0) return reached(cheese);
  for (int i = from; i < (int)walls.size(); i++) {
    auto [r, c] = walls[i];
    cheese[r][c] = '.';
    if (opens(cheese, walls, i + 1, left - 1)) return true;
    cheese[r][c] = '#';
  }
  return false;
}

int fewestWalls(vector<string> cheese) {
  vector<pair<int, int>> walls;
  for (int r = 0; r < (int)cheese.size(); r++) {
    for (int c = 0; c < (int)cheese[0].size(); c++) {
      if (cheese[r][c] == '#') walls.push_back({r, c});
    }
  }
  int size = 0;                                   //@ size
  while (!opens(cheese, walls, 0, size)) size++;  //@ size
  return size;                                    //@ found
}
`,
      },
    },
    {
      id: 'fewest-walls-first',
      name: 'Always go on from the cell with fewest walls',
      time: 'O(r · c · log(r · c))', space: 'O(r · c)',
      cost: 'Each of the r · c cells goes into the heap once at most: entering it costs the same from every side, so its first number is its best.',
      idea: [
        'Every cell gets a number: how many walls the mouse has eaten when it gets there. A step into a hole adds 0, a step into a wall adds 1. That is a map with roads of length 0 and 1, and the shortest way is wanted.',
        'Keep all cells that wait in a heap. Take out the one with the fewest walls, and give its four neighbours their numbers, if these are better than before. When the goal comes out, its number is the answer.',
      ],
      right: 'No step makes the number smaller. So a cell that comes out of the heap cannot get a better number over a cell that is still waiting: those have at least as many walls already.',
      use: "This is Dijkstra's algorithm on a grid. It also works if every wall is of a different thickness.",
      growth: false,
      views: { cheese: { type: 'grid', label: 'fewest walls up to here', look: 'map' }, waiting: { type: 'items', label: 'waiting, walls: row, column' } },
      *steps({ cheese }) {
        const goal = String([cheese.length - 1, cheese[0].length - 1]), eaten = new Map([['0,0', 0]]), from = new Map(), done = new Set(), heap = [[0, 0, 0]]
        const spots = (keys) => [...keys].map((k) => k.split(',').map(Number))
        const draw = (at, say, now, fresh = [], look = 'now') => ({
          at, say, vars: now ? { walls: now[0] } : {},
          cheese: block(cheese, (r, c) => eaten.get(`${r},${c}`), { kept: spots(done).filter((p) => !now || String(p) !== String(now.slice(1))), pair: fresh, [look]: look === 'good' ? wayTo(from, goal) : now ? [now.slice(1)] : [[0, 0]] }),
          waiting: { cells: heap.map(([w, r, c]) => `${w}: ${r}, ${c}`), tone: { pair: heap.flatMap(([, r, c], i) => (fresh.some((q) => q[0] === r && q[1] === c) ? [i] : [])) } },
        })
        yield draw('begin', 'The mouse sits in row 0, column 0, and has eaten 0 walls. This cell waits as the first one.')
        while (heap.length) {
          const top = heap.shift(), [w, r, c] = top, key = `${r},${c}`
          if (done.has(key)) continue
          done.add(key)
          if (key === goal) { yield draw('goal', `The goal comes out with ${walls(w)}. All cells that still wait have at least as many, so the answer is ${w}. The way is green.`, top, [], 'good'); return w }
          const fresh = []
          for (const [y, x] of beside(cheese, [r, c])) {
            const cost = w + (cheese[y][x] === '#' ? 1 : 0)
            if (cost < (eaten.get(`${y},${x}`) ?? FAR)) { eaten.set(`${y},${x}`, cost); from.set(`${y},${x}`, key); heap.push([cost, y, x]); fresh.push([y, x]) }
          }
          heap.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
          if (fresh.length) yield draw('take', `Take out ${cell([r, c])}, with ${walls(w)}. ${fresh.map(([y, x]) => `${cheese[y][x] === '#' ? 'Wall' : 'Hole'} in ${cell([y, x])}: ${eaten.get(`${y},${x}`)}`).join('. ')}.`, top, fresh)
        }
      },
      code: {
        python: `
import heapq

def fewest_walls(cheese):
    rows, cols = len(cheese), len(cheese[0])
    eaten = [[rows * cols] * cols for _ in range(rows)]
    eaten[0][0] = 0                               #@ begin
    waiting = [(0, 0, 0)]                         #@ begin
    while waiting:
        walls, r, c = heapq.heappop(waiting)      #@ take
        if r == rows - 1 and c == cols - 1:       #@ goal
            return walls                          #@ goal
        if walls > eaten[r][c]:
            continue
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if not (0 <= y < rows and 0 <= x < cols):
                continue
            cost = walls + (cheese[y][x] == "#")
            if cost < eaten[y][x]:
                eaten[y][x] = cost                #@ take
                heapq.heappush(waiting, (cost, y, x))   #@ take
`,
        js: `
function fewestWalls(cheese) {
  const rows = cheese.length, cols = cheese[0].length;
  const eaten = cheese.map(() => Array(cols).fill(Infinity));
  eaten[0][0] = 0;                                //@ begin
  const waiting = [[0, 0, 0]];                    //@ begin
  while (true) {
    const [walls, r, c] = takeSmallest(waiting);  //@ take
    if (r === rows - 1 && c === cols - 1) return walls;   //@ goal
    if (walls > eaten[r][c]) continue;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      const cost = walls + (cheese[y][x] === "#" ? 1 : 0);
      if (cost >= eaten[y][x]) continue;
      eaten[y][x] = cost;                         //@ take
      add(waiting, [cost, y, x]);                 //@ take
    }
  }
}

function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWalls(String[] cheese) {
    int rows = cheese.length, cols = cheese[0].length();
    int[][] steps = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    int[][] eaten = new int[rows][cols];
    for (int[] row : eaten) Arrays.fill(row, Integer.MAX_VALUE);
    eaten[0][0] = 0;                              //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((a, b) -> a[0] - b[0]);
    waiting.add(new int[] {0, 0, 0});             //@ begin
    while (true) {
      int[] next = waiting.poll();                //@ take
      int walls = next[0], r = next[1], c = next[2];
      if (r == rows - 1 && c == cols - 1) return walls;   //@ goal
      if (walls > eaten[r][c]) continue;
      for (int[] step : steps) {
        int y = r + step[0], x = c + step[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        int cost = walls + (cheese[y].charAt(x) == '#' ? 1 : 0);
        if (cost >= eaten[y][x]) continue;
        eaten[y][x] = cost;                       //@ take
        waiting.add(new int[] {cost, y, x});      //@ take
      }
    }
  }
}
`,
        cpp: `
#include <array>
#include <climits>
#include <functional>
#include <queue>
#include <string>
#include <vector>
using namespace std;

int fewestWalls(const vector<string>& cheese) {
  int rows = cheese.size(), cols = cheese[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  vector<vector<int>> eaten(rows, vector<int>(cols, INT_MAX));
  eaten[0][0] = 0;                                //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> waiting;
  waiting.push({0, 0, 0});                        //@ begin
  while (true) {
    auto [walls, r, c] = waiting.top();           //@ take
    waiting.pop();
    if (r == rows - 1 && c == cols - 1) return walls;   //@ goal
    if (walls > eaten[r][c]) continue;
    for (int k = 0; k < 4; k++) {
      int y = r + down[k], x = c + right[k];
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      int cost = walls + (cheese[y][x] == '#');
      if (cost >= eaten[y][x]) continue;
      eaten[y][x] = cost;                         //@ take
      waiting.push({cost, y, x});                 //@ take
    }
  }
}
`,
      },
    },
    {
      id: 'one-bite-after-the-other',
      name: 'All cells for 0 walls, then for 1, then for 2',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Each cell goes into one of the two lists at most once, and comes out at most once.',
      idea: [
        'Only two costs exist, 0 and 1, so no heap is needed. Two lists are enough: `now` holds cells that can be reached with the present number of walls, `later` those that need one wall more.',
        'Take a cell out of `now` and look at its neighbours. A hole goes into `now` as well, because walking on is free. A wall goes into `later`. Every cell is marked when it is seen, and never put into a list again.',
        'When `now` is empty, everything for this number of walls is found. The mouse eats one more wall: `later` becomes the new `now`.',
      ],
      right: 'When a cell is seen with `k` walls, all cells for fewer walls have already looked at their neighbours, and this cell was not among those they can enter. So it cannot be had for less, and its first number is its best.',
      use: 'Whenever a step costs either nothing or always the same. Often it is written with one queue that is open at both ends: free cells join at the front, the others at the back.',
      growth: false,
      views: { cheese: { type: 'grid', label: 'orange: taken out, blue: walls for later', look: 'map' } },
      *steps({ cheese }) {
        const goal = String([cheese.length - 1, cheese[0].length - 1]), seen = new Map([['0,0', 0]]), from = new Map()
        const count = (n, one, more, k) => `${n} ${n === 1 ? one : more} ${k}`
        let now = [[0, 0]], later = [], bites = 0
        const draw = (at, say, tone) => ({ at, say, vars: { walls: bites, now: now.length, later: later.length }, cheese: block(cheese, (r, c) => seen.get(`${r},${c}`), tone) })
        const old = () => [...seen.keys()].map((k) => k.split(',').map(Number)).filter((p) => !later.some((q) => String(p) === String(q)))
        yield draw('begin', 'Start with 0 walls. The first cell goes into the list now.', { now: [[0, 0]] })
        while (true) {
          while (now.length) {
            const at = now.pop(), holes = [], fresh = []
            if (String(at) === goal) { yield draw('goal', `Here is the goal, and the mouse has eaten ${walls(bites)}. With fewer it was not among the cells. The answer is ${bites}.`, { kept: old(), pair: later, good: wayTo(from, goal) }); return bites }
            for (const q of beside(cheese, at)) if (!seen.has(String(q))) { const wall = cheese[q[0]][q[1]] === '#'; seen.set(String(q), bites + (wall ? 1 : 0)); from.set(String(q), String(at)); (wall ? later : now).push(q); (wall ? fresh : holes).push(q) }
            if (holes.length + fresh.length) yield draw(holes.length && fresh.length ? ['hole', 'wall'] : holes.length ? 'hole' : 'wall', `Take ${cell(at)}. ${holes.length ? `Into now: ${count(holes.length, 'new hole', 'new holes', `with ${bites}`)}. ` : ''}${fresh.length ? `Into later: ${count(fresh.length, 'new wall', 'new walls', `with ${bites + 1}`)}.` : ''}`.trim(), { kept: old(), pair: later, now: [at] })
          }
          yield { ...draw('eat', `Everything that costs ${walls(bites)} is found. Eat one more: the ${later.length === 1 ? 'blue wall is' : `${later.length} blue walls are`} next.`, { kept: old(), pair: later }), vars: { walls: bites + 1, now: later.length, later: 0 } }
          now = later
          later = []
          bites++
        }
      },
      code: {
        python: `
def fewest_walls(cheese):
    rows, cols = len(cheese), len(cheese[0])
    seen = [[False] * cols for _ in range(rows)]
    seen[0][0] = True
    now, walls = [(0, 0)], 0                      #@ begin
    while True:
        later = []
        while now:
            r, c = now.pop()
            if r == rows - 1 and c == cols - 1:   #@ goal
                return walls                      #@ goal
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols) or seen[y][x]:
                    continue
                seen[y][x] = True
                if cheese[y][x] == ".":
                    now.append((y, x))            #@ hole
                else:
                    later.append((y, x))          #@ wall
        now = later                               #@ eat
        walls += 1                                #@ eat
`,
        js: `
function fewestWalls(cheese) {
  const rows = cheese.length, cols = cheese[0].length;
  const seen = cheese.map(() => Array(cols).fill(false));
  seen[0][0] = true;
  let now = [[0, 0]];                             //@ begin
  for (let walls = 0; ; walls++) {                //@ eat
    const later = [];
    while (now.length > 0) {
      const [r, c] = now.pop();
      if (r === rows - 1 && c === cols - 1) return walls;   //@ goal
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols || seen[y][x]) continue;
        seen[y][x] = true;
        if (cheese[y][x] === ".") now.push([y, x]);   //@ hole
        else later.push([y, x]);                  //@ wall
      }
    }
    now = later;                                  //@ eat
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWalls(String[] cheese) {
    int rows = cheese.length, cols = cheese[0].length();
    int[][] steps = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    boolean[][] seen = new boolean[rows][cols];
    seen[0][0] = true;
    Deque<int[]> now = new ArrayDeque<>();
    now.push(new int[] {0, 0});                   //@ begin
    for (int walls = 0; ; walls++) {              //@ eat
      Deque<int[]> later = new ArrayDeque<>();
      while (!now.isEmpty()) {
        int[] at = now.pop();
        if (at[0] == rows - 1 && at[1] == cols - 1) return walls;   //@ goal
        for (int[] step : steps) {
          int y = at[0] + step[0], x = at[1] + step[1];
          if (y < 0 || y == rows || x < 0 || x == cols || seen[y][x]) continue;
          seen[y][x] = true;
          if (cheese[y].charAt(x) == '.') now.push(new int[] {y, x});   //@ hole
          else later.push(new int[] {y, x});      //@ wall
        }
      }
      now = later;                                //@ eat
    }
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int fewestWalls(const vector<string>& cheese) {
  int rows = cheese.size(), cols = cheese[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  seen[0][0] = true;
  vector<pair<int, int>> now = {{0, 0}};          //@ begin
  for (int walls = 0; ; walls++) {                //@ eat
    vector<pair<int, int>> later;
    while (!now.empty()) {
      auto [r, c] = now.back();
      now.pop_back();
      if (r == rows - 1 && c == cols - 1) return walls;   //@ goal
      for (int k = 0; k < 4; k++) {
        int y = r + down[k], x = c + right[k];
        if (y < 0 || y == rows || x < 0 || x == cols || seen[y][x]) continue;
        seen[y][x] = true;
        if (cheese[y][x] == '.') now.push_back({y, x});   //@ hole
        else later.push_back({y, x});             //@ wall
      }
    }
    now = later;                                  //@ eat
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the way with the fewest steps',
      js: `
function fewestWalls(cheese) {
  const rows = cheese.length, cols = cheese[0].length, walls = cheese.map(() => Array(cols).fill(-1)), queue = [[0, 0]];
  walls[0][0] = 0;
  for (const [r, c] of queue) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
    if (y < 0 || y === rows || x < 0 || x === cols || walls[y][x] >= 0) continue;
    walls[y][x] = walls[r][c] + (cheese[y][x] === "#" ? 1 : 0);
    queue.push([y, x]);
  }
  return walls[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Goes only to the right and down',
      js: `
function fewestWalls(cheese) {
  const cols = cheese[0].length, best = Array(cols + 1).fill(Infinity);
  best[1] = 0;
  for (const row of cheese) for (let c = 0; c < cols; c++) best[c + 1] = Math.min(best[c + 1], c ? best[c] : Infinity) + (row[c] === "#" ? 1 : 0);
  return best[cols];
}
`,
    },
    {
      name: 'Counts a thick wall only once',
      js: `
function fewestWalls(cheese) {
  const rows = cheese.length, cols = cheese[0].length, best = cheese.map(() => Array(cols).fill(Infinity));
  best[0][0] = 0;
  for (let more = true; more;) {
    more = false;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      const d = best[r][c] + (cheese[y][x] === "#" && cheese[r][c] === "." ? 1 : 0);
      if (d < best[y][x]) { best[y][x] = d; more = true; }
    }
  }
  return best[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Squeezes through where two holes touch at a corner',
      js: `
function fewestWalls(cheese) {
  const rows = cheese.length, cols = cheese[0].length, seen = new Set(["0,0"]);
  let now = [[0, 0]];
  for (let walls = 0; ; walls++) {
    const later = [];
    while (now.length) {
      const [r, c] = now.pop();
      if (r === rows - 1 && c === cols - 1) return walls;
      for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) {
        if (y < 0 || y === rows || x < 0 || x === cols || seen.has(y + "," + x)) continue;
        seen.add(y + "," + x);
        (cheese[y][x] === "." ? now : later).push([y, x]);
      }
    }
    now = later;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a short way', text: 'An ordinary search ring by ring finds the way with the fewest steps. But steps are free here. A long detour through holes is better than a short way through a wall.', wrong: 'Takes the way with the fewest steps', shows: { cheese: ['...', '##.', '...', '.##', '...'] } },
    { title: 'Mixing holes and walls in one queue', text: 'If walls and holes join the same queue at the back, a wall that was found early is taken before a hole that was found late. Then a cell can get a number that is too large, and it is marked and never looked at again.' },
    { title: 'Filling a table row by row', text: 'A table that looks only at the cell above and the one on the left knows no way that goes up or to the left. In cheese the best way may do both.', wrong: 'Goes only to the right and down', shows: { cheese: ['.#...', '.#.#.', '...#.'] } },
    { title: 'Counting pieces and not cells', text: 'Every wall cell counts, also if the mouse comes from another wall cell. A tunnel through three cells in a row is three walls.', wrong: 'Counts a thick wall only once', shows: { cheese: ['.##.'] } },
  ],
  questions: [
    { q: 'What does 0-1 BFS mean?', a: 'A search ring by ring (breadth-first search) for maps whose steps cost only 0 or 1. It finds the same numbers as a search with a heap, but without the heap and in linear time.' },
    { q: 'Why may a cell be marked when it is seen and not when it is taken?', a: 'Because all cells for fewer walls are finished at that moment, and entering a cell costs the same from every side. So the first number is already the best one. On a map where two roads into a town differ in length, you would have to wait until the town is taken.' },
    { q: 'And if a wall costs 3 bites?', a: 'If all walls cost the same, count walls and multiply at the end. If their thickness differs, use the heap, or a list for each number of bites up to the thickest wall.' },
    { q: 'How do I find out which walls to break?', a: 'Remember for each cell from which one it was reached. From the goal, go back along these marks to the start and write down the walls you pass.' },
  ],
  related: ['shortest-way-through-a-maze', 'way-with-the-lowest-highest-step', 'ticket-for-k-free-roads'],
}
