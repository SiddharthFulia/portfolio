const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const steps = (n) => (n === 1 ? '1 step' : `${n} steps`)
const cellsIn = (maze, letter) => maze.flatMap((row, r) => [...row].flatMap((x, c) => (x === letter ? [[r, c]] : [])))
const free = (maze, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => maze[y]?.[x] === '.')
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
// Corridors to the right and to the left in turn, joined at their ends
const winding = (n) => {
  const last = n - ((n - 1) % 4)
  return range(0, n).map((r) => (r >= last ? '#'.repeat(n - 1) + '.' : r % 2 === 0 ? '.'.repeat(n) : r % 4 === 1 ? '#'.repeat(n - 1) + '.' : '.' + '#'.repeat(n - 1)))
}

export default {
  rank: 374,
  title: 'Shortest way through a maze',
  also: ['shortest path in a binary matrix', 'nearest exit from entrance in maze', 'BFS on a grid'],
  level: 'medium',
  tags: ['breadth-first search', 'shortest path', 'matrix', 'queue'],
  topics: ['graph-traversal', 'queues'],
  about: 'How many steps does the shortest way take from one corner of a maze to the opposite one, with hedges in between?',

  task: [
    'A hedge maze is drawn as a list of rows. `.` is a path and `#` is a hedge. You enter at the upper left and want to leave at the lower right. These two cells are always free.',
    'From a cell you may go up, right, down or left onto the next free cell. That is one step. Two hedges that touch at a corner leave no gap to squeeze through.',
    'Return how many steps the shortest way to the exit takes, or -1 if no way leads there.',
  ],
  call: {
    name: 'shortestWay',
    takes: { maze: { type: 'string[]', label: 'Rows of the maze', least: 1, upTo: 150, most: 7 } },
    gives: 'int',
    valid({ maze }) {
      if (!maze[0].length || maze.some((row) => row.length !== maze[0].length)) return 'Maze: all rows need the same number of cells, at least one.'
      if (maze[0].length > 150) return 'Maze: at most 150 cells in a row.'
      if (maze.some((row) => /[^#.]/.test(row))) return 'Maze: use # for a hedge and . for a path.'
      if (maze[0][0] !== '.' || maze.at(-1).at(-1) !== '.') return 'Maze: the first and the last cell have to be free.'
    },
  },
  examples: [
    { in: { maze: ['.###.#', '..#...', '.##.#.', '.##...', '....#.'] }, out: 11, why: 'Down the left side, along the lowest row, one step up again and then to the right. The loop at the top would also lead to the exit, but it takes 15 steps.' },
    { in: { maze: ['..#', '.#.', '#..'] }, out: -1, why: 'The two halves touch only at corners. Nobody gets through there.' },
    { in: { maze: ['...', '.#.', '...'] }, out: 4, why: 'Two ways lead around the hedge in the middle. Both take 4 steps.' },
  ],
  limits: [
    { is: '1 to 150 rows and 1 to 150 columns', so: 'That is up to 22,500 cells. Even a small maze has more ways than anybody can try out, so look at cells and not at ways.' },
    { is: 'There may be no way at all', so: 'The search has to end by itself when nothing new can be reached, and then return -1.', met: ({ maze }) => maze.some((row) => !row.includes('.')) || maze.join('') === '..#.#.#..' },
  ],
  hints: [
    'If the maze has only a few crossings, you could try out every way. How many ways are there if it has many?',
    'Which cells can be reached with 1 step? Which with 2, if you already know those with 1?',
    'Give each cell the number of steps at which it was reached for the first time. Can it ever be reached with fewer steps later?',
  ],
  asks: {
    views: { maze: { type: 'grid', label: 'maze, solid cells are hedges', look: 'map' } },
    *steps({ maze }) {
      const way = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [3, 3], [3, 4], [3, 5], [4, 5]], loop = [...way.slice(0, 9), [2, 3], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], [4, 5]]
      const draw = (say, list = [], tone = {}) => ({ say, maze: { ...named(maze.map((row, r) => [...row].map((x, c) => { const k = list.findIndex(([y, z]) => y === r && z === c); return k < 0 ? x : k }))), tone } })
      yield draw('The solid cells are hedges. You enter at the upper left and want to get out at the lower right.', [], { now: [[0, 0], [4, 5]] })
      yield draw('From each cell you go up, right, down or left. This is a way to the exit. The numbers count its steps: 15.', loop, { pair: loop })
      yield draw('Here is a shorter one. It turns right in row 3 and leaves out the loop: 11 steps.', way, { good: way })
      yield draw('Going only to the right and down is not enough. Here the way has to lead up once.', way, { good: way, now: [[4, 3], [3, 3]] })
      yield draw('You cannot get out with fewer steps, so 11 is the answer. Return only the number, not the way.', way, { good: way })
    },
  },
  cases: [
    { name: 'One cell', in: { maze: ['.'] } },
    { name: 'A straight path', in: { maze: ['......'] } },
    { name: 'A path down', in: { maze: ['.', '.', '.'] } },
    { name: 'No hedges', in: { maze: ['.....', '.....', '.....', '.....'] } },
    { name: 'Walled in at the entrance', in: { maze: ['.#.', '##.', '...'] } },
    { name: 'Walled in at the exit', in: { maze: ['...', '.##', '.#.'] } },
    { name: 'Winding', in: { maze: ['.....', '####.', '.....', '.####', '.....'] } },
    { name: 'A step to the left', in: { maze: ['...', '##.', '...', '.##', '...'] } },
    { name: 'A long dead end', in: { maze: ['.......', '.#####.', '.#...#.', '.#.###.', '.#.....', '.######', '.......'] } },
    { name: 'A bay above the straight path', in: { maze: ['.#...#', '......'] } },
  ],
  large: [60, 150],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(2, 5), hedge = r.pick(n ? [0.1, 0.25, 0.36] : [0.25, 0.35, 0.45])
    return { maze: r.list(rows, (y) => r.list(cols, (x) => (y + x > 0 && y + x < rows + cols - 2 && r.chance(hedge) ? '#' : '.')).join('')) }
  },
  worst: (n) => ({ maze: winding(n) }),

  approaches: [
    {
      id: 'try-every-way',
      name: 'Try every way',
      time: 'O(3^(r · c))', space: 'O(r · c)',
      cost: 'At each cell up to three directions are open, and every choice doubles or triples the number of ways. In a free field of 7 by 7 cells there are already more than 500 million of them.',
      idea: [
        'Walk as you would in a real maze: go on as long as you can, and at a dead end go back to the last crossing and take the next direction. Never step onto a cell that is already part of your way, or you go round in circles.',
        'Whenever you reach the exit, compare the number of steps with the best one so far. If a way has already as many steps as the best one, stop it there.',
      ],
      right: 'A shortest way never visits a cell twice, since the circle could be left out. The search goes through all ways without such circles, except those that are already too long. So the best one is among them.',
      use: 'Only for very small mazes, or if you really need all ways and not just the shortest.',
      views: { maze: { type: 'grid', label: 'number = step at which the way is here', look: 'map' } },
      *steps({ maze }) {
        const rows = maze.length, cols = maze[0].length, none = rows * cols, way = []
        let best = none, tries = 0, shown = 0
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars: { best: best === none ? '-' : best, ...vars }, maze: { ...named(maze.map((row, r) => [...row].map((x, c) => { const k = way.findIndex(([y, z]) => y === r && z === c); return k < 0 ? x : k }))), tone } })
        yield draw('go', 'Go from the entrance in the first open direction: up, right, down, left. Remember the way, so that you never cross it.', { now: [[0, 0]] })
        function* walk(p) {
          const k = way.length, before = way.slice()
          way.push(p)
          if (k >= best) { tries++; if (shown++ < 60) yield draw('cut', `This way has ${steps(k)} already, and the best one so far takes ${best}. It cannot win any more. Go back.`, { pair: before, bad: [p] }, { steps: k }) }
          else if (p[0] === rows - 1 && p[1] === cols - 1) {
            const old = best
            best = k; tries++; shown++
            yield draw('found', `The exit, after ${steps(k)}. ${old === none ? 'This is the first way that leads there' : `That beats ${old}`}. ${k ? 'Go back and try the other directions.' : ''}`.trim(), { good: way.slice() }, { steps: k })
          } else {
            const next = free(maze, p).filter(([y, x]) => !way.some(([a, b]) => a === y && b === x))
            if (!next.length) { tries++; if (shown++ < 60) yield draw('back', `A dead end at ${cell(p)}, after ${steps(k)}. Go back to the last cell with another open direction.`, { pair: before, bad: [p] }, { steps: k }) }
            for (const q of next) yield* walk(q)
          }
          way.pop()
        }
        yield* walk([0, 0])
        yield draw('done', best === none ? `Every way ended without reaching the exit. The answer is -1.` : `All directions are tried, ${tries === 1 ? 'one way was enough' : `${tries} ways in all`}. The shortest one takes ${steps(best)}.`, {})
        return best === none ? -1 : best
      },
      code: {
        python: `
def shortest_way(maze):
    rows, cols = len(maze), len(maze[0])
    none = rows * cols               # more steps than any way can have
    on_way = [[False] * cols for _ in range(rows)]
    best = none

    def walk(r, c, steps):
        nonlocal best
        if steps >= best:                               #@ cut
            return                                      #@ cut
        if r == rows - 1 and c == cols - 1:
            best = steps                                #@ found
            return
        on_way[r][c] = True                             #@ go
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if not (0 <= y < rows and 0 <= x < cols):
                continue
            if maze[y][x] == "." and not on_way[y][x]:
                walk(y, x, steps + 1)                   #@ go
        on_way[r][c] = False                            #@ back

    walk(0, 0, 0)
    return -1 if best == none else best                 #@ done
`,
        js: `
function shortestWay(maze) {
  const rows = maze.length, cols = maze[0].length;
  const none = rows * cols;            // more steps than any way can have
  const onWay = maze.map(() => Array(cols).fill(false));
  let best = none;

  function walk(r, c, steps) {
    if (steps >= best) return;                          //@ cut
    if (r === rows - 1 && c === cols - 1) {
      best = steps;                                     //@ found
      return;
    }
    onWay[r][c] = true;                                 //@ go
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      if (maze[y][x] === "." && !onWay[y][x]) walk(y, x, steps + 1);   //@ go
    }
    onWay[r][c] = false;                                //@ back
  }

  walk(0, 0, 0);
  return best === none ? -1 : best;                     //@ done
}
`,
        java: `
class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  static String[] maze;
  static boolean[][] onWay;
  static int best;

  static int shortestWay(String[] rowsOfMaze) {
    maze = rowsOfMaze;
    int none = maze.length * maze[0].length();   // more steps than any way can have
    onWay = new boolean[maze.length][maze[0].length()];
    best = none;
    walk(0, 0, 0);
    return best == none ? -1 : best;                        //@ done
  }

  static void walk(int r, int c, int steps) {
    int rows = maze.length, cols = maze[0].length();
    if (steps >= best) return;                              //@ cut
    if (r == rows - 1 && c == cols - 1) {
      best = steps;                                         //@ found
      return;
    }
    onWay[r][c] = true;                                     //@ go
    for (int[] d : AROUND) {
      int y = r + d[0], x = c + d[1];
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (maze[y].charAt(x) == '.' && !onWay[y][x]) walk(y, x, steps + 1);   //@ go
    }
    onWay[r][c] = false;                                    //@ back
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void walk(const vector<string>& maze, vector<vector<bool>>& onWay, int r, int c, int steps,
          int& best) {
  int rows = maze.size(), cols = maze[0].size();
  if (steps >= best) return;                                //@ cut
  if (r == rows - 1 && c == cols - 1) {
    best = steps;                                           //@ found
    return;
  }
  onWay[r][c] = true;                                       //@ go
  for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
    int y = r + dy, x = c + dx;
    if (y < 0 || y == rows || x < 0 || x == cols) continue;
    if (maze[y][x] == '.' && !onWay[y][x]) walk(maze, onWay, y, x, steps + 1, best);   //@ go
  }
  onWay[r][c] = false;                                      //@ back
}

int shortestWay(const vector<string>& maze) {
  int none = maze.size() * maze[0].size();   // more steps than any way can have
  vector<vector<bool>> onWay(maze.size(), vector<bool>(maze[0].size(), false));
  int best = none;
  walk(maze, onWay, 0, 0, 0, best);
  return best == none ? -1 : best;                          //@ done
}
`,
      },
    },
    {
      id: 'improve-all-numbers',
      name: 'Improve the numbers until nothing changes',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'One walk over the grid looks at all r · c cells. In a winding maze a corridor to the left gains only one cell per walk, so the number of walks can grow like the number of cells.',
      idea: [
        'Do not think of ways any more, only of cells. Each free cell gets one number: the fewest steps known so far from the entrance to it. At the start only the entrance has one, 0.',
        'Go over all cells, row by row. If a neighbour has the number k, then this cell can be reached with k + 1 steps. If that is less than its own number, or if it has none yet, write it down.',
        'Repeat the walk over the grid until one of them changes nothing.',
      ],
      right: 'Every number belongs to a real way, so it is never too small. When a walk changes nothing, no number is more than 1 above that of a neighbour. Follow a shortest way from the entrance: its cells then have at most 0, 1, 2, 3 and so on. So the exit has the smallest number possible.',
      use: 'Short to write and right for small grids. The same thought, with other costs per step, is the Bellman-Ford method.',
      views: { maze: { type: 'grid', label: 'number = fewest steps known so far', look: 'map' } },
      *steps({ maze }) {
        const rows = maze.length, cols = maze[0].length, shown = maze.map((row) => [...row])
        shown[0][0] = 0
        const draw = (at, say, vars, tone) => ({ at, say, vars, maze: { ...named(shown), tone } })
        yield draw('begin', 'Each cell will get one number: the fewest steps known so far from the entrance to it. The entrance itself has 0.', {}, { now: [[0, 0]] })
        for (let round = 1; ; round++) {
          const fresh = [], old = cellsIn(maze, '.').filter(([r, c]) => shown[r][c] !== '.')
          for (const [r, c] of cellsIn(maze, '.')) {
            const near = Math.min(...free(maze, [r, c]).map(([y, x]) => (shown[y][x] === '.' ? Infinity : shown[y][x]))) + 1
            if (near < (shown[r][c] === '.' ? Infinity : shown[r][c])) { shown[r][c] = near; if (!fresh.some(([y, x]) => y === r && x === c)) fresh.push([r, c]) }
          }
          if (!fresh.length) { yield draw('sweep', `Walk ${round} over the grid changes nothing. So no number can get smaller any more.`, { round }, { kept: old }); break }
          yield draw(['sweep', 'better'], `Walk ${round}, row by row: ${fresh.length === 1 ? 'one cell gets its number' : `${fresh.length} cells get their numbers`} from a neighbour, 1 more than there.${round === 1 && fresh.length > 1 ? ' To the right and down the numbers run on within one walk.' : round === 2 ? ' Up and to the left they gain one cell per walk.' : ''}`, { round }, { kept: old, now: fresh })
        }
        const last = shown[rows - 1][cols - 1]
        yield draw('done', last === '.' ? 'The exit has no number, so it cannot be reached. The answer is -1.' : `The exit has the number ${last}. That is the answer.`, {}, { good: [[rows - 1, cols - 1]] })
        return last === '.' ? -1 : last
      },
      code: {
        python: `
def shortest_way(maze):
    rows, cols = len(maze), len(maze[0])
    none = rows * cols               # more steps than any way can have
    steps = [[none] * cols for _ in range(rows)]
    steps[0][0] = 0                                     #@ begin
    changed = True
    while changed:                                      #@ sweep
        changed = False
        for r in range(rows):
            for c in range(cols):
                if maze[r][c] == "#":
                    continue
                for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                    if not (0 <= y < rows and 0 <= x < cols):
                        continue
                    if steps[y][x] + 1 < steps[r][c]:   #@ better
                        steps[r][c] = steps[y][x] + 1   #@ better
                        changed = True
    last = steps[rows - 1][cols - 1]
    return -1 if last == none else last                 #@ done
`,
        js: `
function shortestWay(maze) {
  const rows = maze.length, cols = maze[0].length;
  const none = rows * cols;            // more steps than any way can have
  const steps = maze.map(() => Array(cols).fill(none));
  steps[0][0] = 0;                                      //@ begin
  let changed = true;
  while (changed) {                                     //@ sweep
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (maze[r][c] === "#") continue;
        let best = steps[r][c];
        if (r > 0) best = Math.min(best, steps[r - 1][c] + 1);
        if (c + 1 < cols) best = Math.min(best, steps[r][c + 1] + 1);
        if (r + 1 < rows) best = Math.min(best, steps[r + 1][c] + 1);
        if (c > 0) best = Math.min(best, steps[r][c - 1] + 1);
        if (best < steps[r][c]) {                       //@ better
          steps[r][c] = best;                           //@ better
          changed = true;
        }
      }
    }
  }
  const last = steps[rows - 1][cols - 1];
  return last === none ? -1 : last;                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestWay(String[] maze) {
    int rows = maze.length, cols = maze[0].length();
    int none = rows * cols;            // more steps than any way can have
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    int[][] steps = new int[rows][cols];
    for (int[] row : steps) Arrays.fill(row, none);
    steps[0][0] = 0;                                        //@ begin
    boolean changed = true;
    while (changed) {                                       //@ sweep
      changed = false;
      for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
          if (maze[r].charAt(c) == '#') continue;
          for (int[] d : around) {
            int y = r + d[0], x = c + d[1];
            if (y < 0 || y == rows || x < 0 || x == cols) continue;
            if (steps[y][x] + 1 < steps[r][c]) {            //@ better
              steps[r][c] = steps[y][x] + 1;                //@ better
              changed = true;
            }
          }
        }
      }
    }
    int last = steps[rows - 1][cols - 1];
    return last == none ? -1 : last;                        //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int shortestWay(const vector<string>& maze) {
  int rows = maze.size(), cols = maze[0].size();
  int none = rows * cols;              // more steps than any way can have
  int around[4][2] = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  vector<vector<int>> steps(rows, vector<int>(cols, none));
  steps[0][0] = 0;                                          //@ begin
  bool changed = true;
  while (changed) {                                         //@ sweep
    changed = false;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (maze[r][c] == '#') continue;
        for (auto& d : around) {
          int y = r + d[0], x = c + d[1];
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          if (steps[y][x] + 1 < steps[r][c]) {              //@ better
            steps[r][c] = steps[y][x] + 1;                  //@ better
            changed = true;
          }
        }
      }
    }
  }
  int last = steps[rows - 1][cols - 1];
  return last == none ? -1 : last;                          //@ done
}
`,
      },
    },
    {
      id: 'ring-after-ring',
      name: 'Go outwards, ring after ring',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Each cell gets its number once and is taken out of the queue once. Then it looks at four neighbours. No cell is ever improved later.',
      idea: [
        'Imagine water that enters the maze and gains one cell per second in all directions. After 1 second it stands in all cells that are 1 step away, after 2 seconds in all that are 2 steps away. The second at which a cell gets wet is its shortest distance.',
        'A queue does the same, a list where you take out at the front and add at the back. Take a cell out, give all its free neighbours without a number the next number, and put them at the back. So all cells of one ring come before the first of the next.',
        'When the exit is taken out, its number is the answer. If the queue runs empty before, there is no way.',
      ],
      right: 'The cells leave the queue in the order of their numbers. A cell gets its number from the first neighbour that is taken out, and that is one with the smallest number. If there were a shorter way, a neighbour with a smaller number would have come earlier and would have reached the cell first.',
      use: 'Always, if every step costs the same: grids, networks of friends, the fewest moves in a puzzle. If steps cost different amounts, take Dijkstra’s method.',
      views: { maze: { type: 'grid', label: 'number = steps from the entrance', look: 'map' }, queue: { type: 'queue', label: 'row,column of cells still to look around from' } },
      *steps({ maze }) {
        const rows = maze.length, cols = maze[0].length, shown = maze.map((row) => [...row])
        shown[0][0] = 0
        let queue = [[0, 0]], old = []
        const draw = (at, say, tone, fresh = []) => ({ at, say, vars: {}, maze: { ...named(shown), tone }, queue: { cells: queue.map((p) => p.join()), tone: fresh } })
        yield draw('begin', 'The entrance gets the number 0 and goes into the queue, the list of cells whose neighbours still have to be looked at.', { now: [[0, 0]] })
        for (let k = 0; queue.length; k++) {
          const ring = queue, fresh = []
          if (ring.some(([r, c]) => r === rows - 1 && c === cols - 1)) {
            const e = ring.findIndex(([r, c]) => r === rows - 1 && c === cols - 1), first = ring.slice(0, e)
            for (const p of first) for (const [y, x] of free(maze, p)) if (shown[y][x] === '.') { shown[y][x] = k + 1; fresh.push([y, x]) }
            queue = [...ring.slice(e + 1), ...fresh]
            yield draw(fresh.length ? ['take', 'mark', 'found'] : ['take', 'found'], `Take out ${first.length ? `the ${first.length === 1 ? 'cell' : `${first.length} cells`} with ${k} in front, then ` : ''}the exit. Its number ${k} is the answer. ${queue.length ? `What still waits in the queue is not needed.` : 'Nothing else waits in the queue.'}`, { kept: [...old, ...first], now: fresh, good: [[rows - 1, cols - 1]] })
            return k
          }
          for (const p of ring) for (const [y, x] of free(maze, p)) if (shown[y][x] === '.') { shown[y][x] = k + 1; fresh.push([y, x]) }
          queue = fresh
          const who = ring.length === 1 ? `Take out the cell with ${k}` : `Take out the ${ring.length} cells with ${k}, one after the other`
          yield draw(fresh.length ? ['take', 'mark'] : 'take', fresh.length ? `${who}. ${fresh.length === 1 ? `One free neighbour has no number. It gets ${k + 1} and joins` : `${fresh.length} free neighbours have no number. They get ${k + 1} and join`} the queue.` : `${who}. No free neighbour is without a number, so nothing joins the queue.`, { kept: old, pair: ring, now: fresh })
          old = [...old, ...ring]
        }
        yield draw('none', 'The queue is empty and the exit has no number. All cells that can be reached were looked at, so no way leads there: -1.', { kept: old, bad: [[rows - 1, cols - 1]] })
        return -1
      },
      code: {
        python: `
from collections import deque

def shortest_way(maze):
    rows, cols = len(maze), len(maze[0])
    steps = [[-1] * cols for _ in range(rows)]          # -1: not reached yet
    steps[0][0] = 0                                     #@ begin
    queue = deque([(0, 0)])                             #@ begin
    while queue:
        r, c = queue.popleft()                          #@ take
        if r == rows - 1 and c == cols - 1:
            return steps[r][c]                          #@ found
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if not (0 <= y < rows and 0 <= x < cols):
                continue
            if maze[y][x] == "." and steps[y][x] == -1:
                steps[y][x] = steps[r][c] + 1           #@ mark
                queue.append((y, x))                    #@ mark
    return -1                                           #@ none
`,
        js: `
function shortestWay(maze) {
  const rows = maze.length, cols = maze[0].length;
  const steps = maze.map(() => Array(cols).fill(-1));   // -1: not reached yet
  steps[0][0] = 0;                                      //@ begin
  const queue = [[0, 0]];                               //@ begin
  for (let front = 0; front < queue.length; front++) {
    const [r, c] = queue[front];                        //@ take
    if (r === rows - 1 && c === cols - 1) {
      return steps[r][c];                               //@ found
    }
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      if (maze[y][x] === "." && steps[y][x] === -1) {
        steps[y][x] = steps[r][c] + 1;                  //@ mark
        queue.push([y, x]);                             //@ mark
      }
    }
  }
  return -1;                                            //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestWay(String[] maze) {
    int rows = maze.length, cols = maze[0].length();
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    int[][] steps = new int[rows][cols];
    for (int[] row : steps) Arrays.fill(row, -1);           // -1: not reached yet
    steps[0][0] = 0;                                        //@ begin
    Queue<int[]> queue = new ArrayDeque<>();
    queue.add(new int[] {0, 0});                            //@ begin
    while (!queue.isEmpty()) {
      int[] cell = queue.remove();                          //@ take
      int r = cell[0], c = cell[1];
      if (r == rows - 1 && c == cols - 1) return steps[r][c];   //@ found
      for (int[] d : around) {
        int y = r + d[0], x = c + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (maze[y].charAt(x) == '.' && steps[y][x] == -1) {
          steps[y][x] = steps[r][c] + 1;                    //@ mark
          queue.add(new int[] {y, x});                      //@ mark
        }
      }
    }
    return -1;                                              //@ none
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int shortestWay(const vector<string>& maze) {
  int rows = maze.size(), cols = maze[0].size();
  int around[4][2] = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  vector<vector<int>> steps(rows, vector<int>(cols, -1));   // -1: not reached yet
  steps[0][0] = 0;                                          //@ begin
  queue<pair<int, int>> waiting;
  waiting.push({0, 0});                                     //@ begin
  while (!waiting.empty()) {
    auto [r, c] = waiting.front();                          //@ take
    waiting.pop();                                          //@ take
    if (r == rows - 1 && c == cols - 1) return steps[r][c];   //@ found
    for (auto& d : around) {
      int y = r + d[0], x = c + d[1];
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (maze[y][x] == '.' && steps[y][x] == -1) {
        steps[y][x] = steps[r][c] + 1;                      //@ mark
        waiting.push({y, x});                               //@ mark
      }
    }
  }
  return -1;                                                //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the cells of the way instead of its steps',
      js: `
function shortestWay(maze) {
  const rows = maze.length, cols = maze[0].length, count = maze.map(() => Array(cols).fill(0)), queue = [[0, 0]];
  count[0][0] = 1;
  for (const [r, c] of queue) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
    if (maze[y]?.[x] === '.' && !count[y][x]) { count[y][x] = count[r][c] + 1; queue.push([y, x]); }
  }
  return count[rows - 1][cols - 1] || -1;
}
`,
    },
    {
      name: 'Goes only to the right and down',
      js: `
function shortestWay(maze) {
  const best = maze.map((row) => [...row].map(() => Infinity));
  for (let r = 0; r < maze.length; r++) for (let c = 0; c < maze[0].length; c++) {
    if (maze[r][c] === '#') continue;
    best[r][c] = r + c === 0 ? 0 : 1 + Math.min(best[r - 1]?.[c] ?? Infinity, best[r][c - 1] ?? Infinity);
  }
  const last = best[maze.length - 1][maze[0].length - 1];
  return last === Infinity ? -1 : last;
}
`,
    },
    {
      name: 'Returns the length of the first way it finds',
      js: `
function shortestWay(maze) {
  const rows = maze.length, cols = maze[0].length, seen = maze.map(() => Array(cols).fill(false));
  const walk = (r, c, steps) => {
    if (r === rows - 1 && c === cols - 1) return steps;
    seen[r][c] = true;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (maze[y]?.[x] !== '.' || seen[y][x]) continue;
      const found = walk(y, x, steps + 1);
      if (found >= 0) return found;
    }
    return -1;
  };
  return walk(0, 0, 0);
}
`,
    },
    {
      name: 'Slips through between two corners',
      js: `
function shortestWay(maze) {
  const rows = maze.length, cols = maze[0].length, steps = maze.map(() => Array(cols).fill(-1)), queue = [[0, 0]];
  steps[0][0] = 0;
  for (const [r, c] of queue) for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) {
    if (maze[y]?.[x] === '.' && steps[y][x] < 0) { steps[y][x] = steps[r][c] + 1; queue.push([y, x]); }
  }
  return steps[rows - 1][cols - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting cells, not steps', text: 'A way over 12 cells has 11 steps. So the entrance begins with 0. If the maze is a single cell, the answer is 0.', wrong: 'Counts the cells of the way instead of its steps', shows: { maze: ['..'] } },
    { title: 'Only looking to the right and down', text: 'The exit lies at the lower right, but the way there may have to lead up or to the left for a while. Filling a table row by row is right only if such steps are not allowed.', wrong: 'Goes only to the right and down', shows: { maze: ['...', '##.', '...', '.##', '...'] } },
    { title: 'Using a stack in place of the queue', text: 'With a stack, or with a function that calls itself, you follow one way to its end first. It finds a way, but seldom the shortest. The order in which cells are taken out is what makes the numbers right.', wrong: 'Returns the length of the first way it finds', shows: { maze: ['.#..', '....'] } },
    { title: 'Marking a cell when it is taken out', text: 'Write the number down when the cell joins the queue. If you wait until it is taken out, several neighbours put it into the queue in the meantime, and the queue grows without need.' },
    { title: 'Taking the front out of a plain list', text: 'In many languages removing the first element moves all others by one place. With thousands of cells in the queue this makes the whole search slow. Use a real queue, or remember the place of the front.' },
  ],
  questions: [
    { q: 'How do I get the way itself and not only its length?', a: 'Note for each cell from which one it was reached. Then walk back from the exit to the entrance and turn the list round. Or go back without notes: from the exit always to a neighbour whose number is 1 smaller.' },
    { q: 'What if some steps cost more than others?', a: 'Then the first number of a cell need not be the best one. Take the cell with the smallest number out next, with a heap in place of the queue. That is Dijkstra’s method.' },
    { q: 'Can the search be made faster?', a: 'Begin at both ends at once and stop when the two areas meet. In a wide field that looks at roughly half of the cells. Or prefer cells that lie closer to the exit, which is the idea of A*.' },
    { q: 'What if I am allowed to go diagonally?', a: 'Then each cell has eight neighbours. Nothing else changes, because a diagonal step also counts as one step.' },
    { q: 'Why may the search stop as soon as the exit is taken out?', a: 'All cells with smaller numbers were taken out before. A cell that is taken out later has at least the same number, so nothing shorter can follow.' },
  ],
  related: ['walk-a-graph-in-rings', 'fewest-links-between-two-points', 'minutes-until-all-are-reached', 'ways-through-a-grid'],
}
