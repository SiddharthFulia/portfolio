const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const cell = ([r, c]) => `row ${r}, column ${c}`
const steps = (n) => (n === 1 ? '1 step' : `${n} steps`)
const cells = (n) => (n === 1 ? '1 cell' : `${n} cells`)
const beside = (garden, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => garden[y]?.[x] === '.')
const straight = ([r, c], [y, x]) => Math.abs(r - y) + Math.abs(c - x)
const spots = (keys) => [...keys].map((k) => k.split(',').map(Number))
const rest = (keys, way) => spots(keys).filter((p) => !way.some((q) => String(q) === String(p)))
const wayTo = (from, goal) => { const way = [String(goal)]; while (from.has(way[0])) way.unshift(from.get(way[0])); return spots(way) }
// The garden as a picture; `at` says what stands in a cell instead of grass
const field = (garden, at, tone = {}) => ({ rows: garden.map((row, r) => [...row].map((x, c) => at(r, c) ?? x)), left: garden.map((_, r) => r), top: [...garden[0]].map((_, c) => c), tone })

export default {
  rank: 456,
  title: 'Search with a sense of direction',
  known: ['A* search', 'Hadlock\'s algorithm', 'breadth-first search'],
  also: ['A star pathfinding on a grid', 'heuristic search', 'Manhattan distance heuristic'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['shortest path', 'heap', 'matrix', 'breadth-first search'],
  topics: ['dijkstra-bellman', 'heaps', 'graph-traversal'],
  about: 'A snail smells the lettuce and knows how far away it is. How does that help to find the shortest way without crawling over the whole garden?',

  task: [
    'A snail wants to get to a lettuce. The garden is a list of rows: `.` is grass and `#` is a hedge. `snail` and `lettuce` are places in it, given as `[row, column]`. Both stand on grass.',
    'With one step the snail gets to the next cell of grass, up, right, down or left. It cannot see the hedges from afar. But it smells the lettuce, so in each cell it knows the straight distance: the rows plus the columns that are still between them.',
    'Return how many steps the shortest way takes, or -1 if the lettuce cannot be reached. Try to look at as few cells as possible.',
  ],
  call: {
    name: 'fewestSteps',
    takes: {
      garden: { type: 'string[]', label: 'Rows of the garden', least: 1, upTo: 250, most: 6 },
      snail: { type: 'int[]', label: 'Snail (row, column)', min: 0, max: 249, least: 2, upTo: 2, most: 2 },
      lettuce: { type: 'int[]', label: 'Lettuce (row, column)', min: 0, max: 249, least: 2, upTo: 2, most: 2 },
    },
    gives: 'int',
    valid({ garden, snail, lettuce }) {
      if (!garden[0].length || garden.some((row) => row.length !== garden[0].length)) return 'Garden: all rows need the same number of cells, at least one.'
      if (garden[0].length > 250) return 'Garden: at most 250 cells in a row.'
      if (garden.some((row) => /[^#.]/.test(row))) return 'Garden: use # for a hedge and . for grass.'
      if (garden[snail[0]]?.[snail[1]] !== '.') return `Snail: there is no grass in ${cell(snail)}.`
      if (garden[lettuce[0]]?.[lettuce[1]] !== '.') return `Lettuce: there is no grass in ${cell(lettuce)}.`
    },
  },
  examples: [
    { in: { garden: ['...####', '....#..', '....#..', '.......', '.......', '.......'], snail: [2, 0], lettuce: [1, 6] }, out: 9, why: 'Straight ahead there is a hedge. The snail has to go one row down and later up again.' },
    { in: { garden: ['....#', '.##..', '...#.', '.#...'], snail: [1, 0], lettuce: [1, 3] }, out: 5, why: 'The lettuce is 3 cells to the right, behind a hedge. The way above it takes 5 steps, the one below 9.' },
    { in: { garden: ['.#.', '#..', '...'], snail: [0, 0], lettuce: [2, 2] }, out: -1, why: 'Two hedges shut the snail in. Between their corners there is no gap.' },
  ],
  limits: [
    { is: '1 to 250 rows and 1 to 250 columns', so: 'Up to 62,500 cells. Each may be looked at a few times, but the ways cannot be tried one by one.' },
    { is: 'The straight distance never says too much', so: 'With hedges in between the way gets longer, never shorter. This is what makes the smell a guide you can trust.', met: ({ garden }) => garden.join('').includes('#') },
  ],
  hints: [
    'Search outwards in rings and count the cells you look at. How many of them lie behind the snail, away from the lettuce?',
    'For a cell you know the steps up to here, and the straight distance still left. What does the sum of both tell you about every way over this cell?',
    'How does that sum change with a step towards the lettuce? And with a step away from it?',
  ],
  asks: {
    views: { garden: { type: 'grid', label: 'S: snail, L: lettuce, solid: hedge', look: 'map' } },
    *steps({ garden, snail, lettuce }) {
      const way = [[2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [2, 6], [1, 6]], is = (p, r, c) => p[0] === r && p[1] === c
      const mark = (r, c) => (is(snail, r, c) ? 'S' : is(lettuce, r, c) ? 'L' : undefined)
      const smell = (r, c) => (garden[r][c] === '#' ? undefined : straight([r, c], lettuce))
      yield { say: 'The snail S wants to get to the lettuce L. Hedges are in the way, but it does not know where.', garden: field(garden, mark, { now: [snail], good: [lettuce] }) }
      yield { say: 'What it knows is the straight distance: rows plus columns to the lettuce. At the start it is 1 + 6 = 7.', garden: field(garden, smell, { now: [snail], good: [lettuce] }) }
      yield { say: 'A step towards the lettuce makes the number smaller by 1, a step away makes it larger by 1. It never changes by more.', garden: field(garden, smell, { now: [snail], pair: [[2, 1], [1, 0]], bad: [[3, 0]] }) }
      yield { say: 'Following the smell alone leads into the corner in front of the hedge.', garden: field(garden, mark, { now: [snail], bad: [[2, 1], [2, 2], [2, 3], [1, 3]], good: [lettuce] }) }
      yield { say: 'The shortest way takes one step away from it and makes up for that later: 9 steps, 2 more than straight.', garden: field(garden, (r, c) => { const k = way.findIndex((p) => is(p, r, c)); return k < 0 ? undefined : k }, { good: way }) }
    },
  },
  cases: [
    { name: 'The snail sits on the lettuce', in: { garden: ['..', '#.'], snail: [1, 1], lettuce: [1, 1] } },
    { name: 'One row, to the left', in: { garden: ['.....'], snail: [0, 4], lettuce: [0, 0] } },
    { name: 'No hedges', in: { garden: ['.....', '.....', '.....', '.....'], snail: [3, 1], lettuce: [0, 4] } },
    { name: 'The lettuce is fenced in', in: { garden: ['....#.', '....##', '......'], snail: [1, 1], lettuce: [0, 5] } },
    { name: 'A hedge just before the lettuce', in: { garden: ['.....', '...#.'], snail: [0, 0], lettuce: [1, 4] } },
    { name: 'The lettuce behind a corner', in: { garden: ['...', '.#.', '..#', '..#', '..#'], snail: [4, 0], lettuce: [1, 2] } },
    { name: 'Two gaps, only one is short', in: { garden: ['....', '.#..', '..#.', '....'], snail: [3, 2], lettuce: [0, 2] } },
    { name: 'From right to left around hedges', in: { garden: ['.#...', '.#.#.', '.....'], snail: [1, 4], lettuce: [0, 0] } },
    { name: 'Past a long hedge', in: { garden: ['.....', '.###.', '.....', '.....'], snail: [3, 4], lettuce: [0, 1] } },
    { name: 'A pocket that is open at the back', in: { garden: ['.....', '.###.', '...#.', '.###.', '.....'], snail: [2, 2], lettuce: [2, 4] } },
  ],
  large: [60, 250],
  random(r, n) {
    const rows = n ?? r.int(3, 5), cols = n ?? r.int(3, 6), much = n ? 0.3 : 0.32
    const garden = r.list(rows, () => r.list(cols, () => (r.chance(much) ? '#' : '.')))
    const snail = [r.int(0, rows - 1), r.int(0, Math.min(cols - 1, n ? 8 : 2))], lettuce = [r.int(0, rows - 1), r.int(Math.max(0, cols - (n ? 8 : 2)), cols - 1)]
    for (const [y, x] of [snail, lettuce]) garden[y][x] = '.'
    return { garden: garden.map((row) => row.join('')), snail, lettuce }
  },
  worst: (n) => ({ garden: Array.from({ length: n }, (_, r) => (r % 2 === 0 ? '.'.repeat(n) : r % 4 === 1 ? '#'.repeat(n - 1) + '.' : '.' + '#'.repeat(n - 1))), snail: [0, 0], lettuce: [n - 2, (n - 2) % 4 === 1 ? n - 1 : (n - 2) % 4 === 3 ? 0 : n - 1] }),

  approaches: [
    {
      id: 'ring-after-ring',
      name: 'Without the smell: ring after ring',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Each cell is looked at once at most. But if the way is long, nearly the whole garden is.',
      idea: [
        'Look at all cells that are 1 step away, then at those with 2 steps, and so on. Every ring comes out of the one before. When the lettuce turns up in a ring, its number is the answer.',
        'This search does not use the smell at all. It spreads to all sides alike, also to where nothing can be gained.',
      ],
      right: 'A cell gets its number when it is found for the first time. A shorter way to it would lead over a cell of an earlier ring, and that one would have found it before.',
      use: 'When there is nothing that points to the goal, or when the distances to all cells are wanted anyway.',
      growth: false,
      views: { garden: { type: 'grid', label: 'steps up to here, orange: this ring', look: 'map' } },
      *steps({ garden, snail, lettuce }) {
        const far = new Map([[String(snail), 0]]), from = new Map(), goal = String(lettuce), grass = garden.join('').replaceAll('#', '').length
        const draw = (at, say, ring, look, extra = {}) => ({ at, say, vars: { looked: far.size }, garden: field(garden, (r, c) => far.get(`${r},${c}`) ?? (`${r},${c}` === goal ? 'L' : undefined), { [look]: ring, kept: spots(far.keys()).filter((p) => !ring.some((q) => String(q) === String(p))), ...extra }) })
        let ring = [snail]
        yield draw('begin', 'The snail starts here, with 0 steps.', ring, 'now')
        for (let k = 0; ; k++) {
          if (far.has(goal)) { yield draw('goal', `The lettuce is reached after ${steps(far.get(goal))}. To find this out, the search looked at ${far.size} of ${grass} cells of grass.`, wayTo(from, lettuce), 'good'); return far.get(goal) }
          const next = []
          for (const p of ring) for (const q of beside(garden, p)) if (!far.has(String(q))) { far.set(String(q), k + 1); from.set(String(q), String(p)); next.push(q) }
          if (!next.length) { yield draw('none', `No new cells any more, and the lettuce was not found. The answer is -1.`, [], 'now'); return -1 }
          yield draw('ring', `Ring ${k + 1}: ${cells(next.length)}, in every direction.`, next, 'now')
          ring = next
        }
      },
      code: {
        python: `
def fewest_steps(garden, snail, lettuce):
    rows, cols = len(garden), len(garden[0])
    seen = [[False] * cols for _ in range(rows)]
    seen[snail[0]][snail[1]] = True
    ring, steps = [tuple(snail)], 0               #@ begin
    while ring:
        if tuple(lettuce) in ring:                #@ goal
            return steps                          #@ goal
        after = []
        for r, c in ring:
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols):
                    continue
                if garden[y][x] == "." and not seen[y][x]:
                    seen[y][x] = True             #@ ring
                    after.append((y, x))          #@ ring
        ring = after
        steps += 1
    return -1                                     #@ none
`,
        js: `
function fewestSteps(garden, snail, lettuce) {
  const rows = garden.length, cols = garden[0].length;
  const seen = garden.map(() => Array(cols).fill(false));
  seen[snail[0]][snail[1]] = true;
  let ring = [snail];                             //@ begin
  for (let steps = 0; ring.length > 0; steps++) {
    const after = [];
    for (const [r, c] of ring) {
      if (r === lettuce[0] && c === lettuce[1]) return steps;   //@ goal
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols) continue;
        if (garden[y][x] === "#" || seen[y][x]) continue;
        seen[y][x] = true;                        //@ ring
        after.push([y, x]);                       //@ ring
      }
    }
    ring = after;
  }
  return -1;                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestSteps(String[] garden, int[] snail, int[] lettuce) {
    int rows = garden.length, cols = garden[0].length();
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    boolean[][] seen = new boolean[rows][cols];
    seen[snail[0]][snail[1]] = true;
    List<int[]> ring = List.of(snail);            //@ begin
    for (int steps = 0; !ring.isEmpty(); steps++) {
      List<int[]> after = new ArrayList<>();
      for (int[] at : ring) {
        if (Arrays.equals(at, lettuce)) return steps;   //@ goal
        for (int[] step : around) {
          int y = at[0] + step[0], x = at[1] + step[1];
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          if (garden[y].charAt(x) == '#' || seen[y][x]) continue;
          seen[y][x] = true;                      //@ ring
          after.add(new int[] {y, x});            //@ ring
        }
      }
      ring = after;
    }
    return -1;                                    //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fewestSteps(const vector<string>& garden, const vector<int>& snail,
                const vector<int>& lettuce) {
  int rows = garden.size(), cols = garden[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  seen[snail[0]][snail[1]] = true;
  vector<vector<int>> ring = {snail};             //@ begin
  for (int steps = 0; !ring.empty(); steps++) {
    vector<vector<int>> after;
    for (const auto& at : ring) {
      if (at == lettuce) return steps;            //@ goal
      for (int k = 0; k < 4; k++) {
        int y = at[0] + down[k], x = at[1] + right[k];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (garden[y][x] == '#' || seen[y][x]) continue;
        seen[y][x] = true;                        //@ ring
        after.push_back({y, x});                  //@ ring
      }
    }
    ring = after;
  }
  return -1;                                      //@ none
}
`,
      },
    },
    {
      id: 'steps-plus-distance',
      name: 'Smallest sum of steps and distance first',
      time: 'O(r · c · log(r · c))', space: 'O(r · c)',
      cost: 'In the worst case every cell still goes through the heap. Mostly it is only a strip between the snail and the lettuce.',
      idea: [
        'For each cell add two numbers: the steps up to here, and the straight distance that is left. The sum says how long a way over this cell is at least.',
        'Always go on from the cell with the smallest sum, and among equal ones from the cell nearest to the lettuce. A step towards the lettuce leaves the sum as it is: one step more, one less to go. A step away makes it larger by 2.',
        'So cells in the right direction come first by themselves, and cells behind the snail have to wait. Often their turn never comes.',
        'If a shorter way to a waiting cell turns up, the cell goes into the heap again. Its old entry is skipped later.',
      ],
      right: 'The sum never becomes smaller along a way, because one step changes the distance by 1 at most. When the lettuce comes out of the heap, its sum is the number of its steps. Every cell that still waits has at least this sum, so no way over it can be shorter.',
      use: 'The standard for finding ways in games and on maps, known as A*. The guide may be any number that is never larger than the real rest of the way.',
      growth: false,
      views: { garden: { type: 'grid', label: 'number: steps + distance, blue: waiting', look: 'map' } },
      *steps({ garden, snail, lettuce }) {
        const goal = String(lettuce), best = new Map([[String(snail), 0]]), from = new Map(), done = new Set(), first = straight(snail, lettuce), heap = [[first, first, ...snail]]
        const sum = (r, c) => { const g = best.get(`${r},${c}`); return g === undefined ? (`${r},${c}` === goal ? 'L' : undefined) : g + straight([r, c], lettuce) }
        const waiting = () => [...new Set(heap.map((h) => `${h[2]},${h[3]}`))].filter((k) => !done.has(k))
        const draw = (at, say, now, good) => ({ at, say, vars: { taken: done.size, waiting: waiting().length }, garden: field(garden, sum, good ? { kept: rest(done, good), good } : { now: now ? [now] : [], pair: spots(waiting()), kept: spots(done) }) })
        yield draw('begin', `The snail has 0 steps behind it and a straight distance of ${first} left. The sum is ${first}.`, snail)
        while (heap.length) {
          const [total, rest, r, c] = heap.shift(), key = `${r},${c}`, g = total - rest
          if (done.has(key)) continue
          done.add(key)
          if (!rest) { yield draw('goal', `The lettuce comes out, after ${steps(g)}. Only ${cells(done.size)} had to be taken out, the others never had their turn.`.replace(done.size > 1 ? '' : ', the others never had their turn', ''), null, wayTo(from, lettuce)); return g }
          const same = [], more = []
          for (const q of beside(garden, [r, c])) {
            const k = String(q)
            if (g + 1 >= (best.get(k) ?? Infinity)) continue
            const h = straight(q, lettuce)
            best.set(k, g + 1); from.set(k, key); heap.push([g + 1 + h, h, ...q]);
            (h < rest ? same : more).push(q)
          }
          heap.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3])
          const told = [same.length ? `${cells(same.length)} nearer, the sum stays ${total}` : '', more.length ? `${cells(more.length)} further away, the sum grows to ${total + 2}` : ''].filter(Boolean)
          yield draw(told.length ? ['sum', 'push'] : 'sum', `Take ${cell([r, c])}: ${g} + ${rest} = ${total}. ${told.length ? `New: ${told.join('; ')}.` : 'There is nothing new beside it.'}`, [r, c])
        }
        yield draw('none', 'Nothing is waiting any more, and the lettuce did not come out. The answer is -1.')
        return -1
      },
      code: {
        python: `
import heapq

def fewest_steps(garden, snail, lettuce):
    rows, cols = len(garden), len(garden[0])

    def distance(r, c):
        return abs(r - lettuce[0]) + abs(c - lettuce[1])

    best = [[rows * cols] * cols for _ in range(rows)]
    best[snail[0]][snail[1]] = 0
    rest = distance(*snail)
    waiting = [(rest, rest, snail[0], snail[1])]  #@ begin
    while waiting:
        total, rest, r, c = heapq.heappop(waiting)   #@ sum
        steps = total - rest
        if rest == 0:                             #@ goal
            return steps                          #@ goal
        if steps > best[r][c]:
            continue
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if not (0 <= y < rows and 0 <= x < cols) or garden[y][x] == "#":
                continue
            if steps + 1 < best[y][x]:            #@ sum
                best[y][x] = steps + 1
                rest = distance(y, x)
                heapq.heappush(waiting, (steps + 1 + rest, rest, y, x))   #@ push
    return -1                                     #@ none
`,
        js: `
function fewestSteps(garden, snail, lettuce) {
  const rows = garden.length, cols = garden[0].length;
  const distance = (r, c) => Math.abs(r - lettuce[0]) + Math.abs(c - lettuce[1]);
  const best = garden.map(() => Array(cols).fill(Infinity));
  best[snail[0]][snail[1]] = 0;
  const waiting = [[distance(...snail), distance(...snail), ...snail]];   //@ begin
  while (waiting.length > 0) {
    const [total, rest, r, c] = takeSmallest(waiting);   //@ sum
    const steps = total - rest;
    if (rest === 0) return steps;                 //@ goal
    if (steps > best[r][c]) continue;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols || garden[y][x] === "#") continue;
      if (steps + 1 >= best[y][x]) continue;
      best[y][x] = steps + 1;
      const left = distance(y, x);
      add(waiting, [steps + 1 + left, left, y, x]);   //@ push
    }
  }
  return -1;                                      //@ none
}

const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (!before(heap[i], heap[parent])) break;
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
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (child >= heap.length || !before(heap[child], heap[i])) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int distance(int r, int c, int[] goal) {
    return Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  }

  static int fewestSteps(String[] garden, int[] snail, int[] lettuce) {
    int rows = garden.length, cols = garden[0].length();
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    int[][] best = new int[rows][cols];
    for (int[] row : best) Arrays.fill(row, Integer.MAX_VALUE);
    best[snail[0]][snail[1]] = 0;
    PriorityQueue<int[]> waiting = new PriorityQueue<>(
        (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    int first = distance(snail[0], snail[1], lettuce);
    waiting.add(new int[] {first, first, snail[0], snail[1]});   //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();                //@ sum
      int steps = next[0] - next[1], r = next[2], c = next[3];
      if (next[1] == 0) return steps;             //@ goal
      if (steps > best[r][c]) continue;
      for (int[] step : around) {
        int y = r + step[0], x = c + step[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (garden[y].charAt(x) == '#' || steps + 1 >= best[y][x]) continue;
        best[y][x] = steps + 1;
        int rest = distance(y, x, lettuce);
        waiting.add(new int[] {steps + 1 + rest, rest, y, x});   //@ push
      }
    }
    return -1;                                    //@ none
  }
}
`,
        cpp: `
#include <array>
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <string>
#include <vector>
using namespace std;

int fewestSteps(const vector<string>& garden, const vector<int>& snail,
                const vector<int>& lettuce) {
  int rows = garden.size(), cols = garden[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  auto left = [&](int r, int c) { return abs(r - lettuce[0]) + abs(c - lettuce[1]); };
  vector<vector<int>> best(rows, vector<int>(cols, INT_MAX));
  best[snail[0]][snail[1]] = 0;
  priority_queue<array<int, 4>, vector<array<int, 4>>, greater<array<int, 4>>> waiting;
  int first = left(snail[0], snail[1]);
  waiting.push({first, first, snail[0], snail[1]});   //@ begin
  while (!waiting.empty()) {
    auto [total, rest, r, c] = waiting.top();     //@ sum
    waiting.pop();
    int steps = total - rest;
    if (rest == 0) return steps;                  //@ goal
    if (steps > best[r][c]) continue;
    for (int k = 0; k < 4; k++) {
      int y = r + down[k], x = c + right[k];
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (garden[y][x] == '#' || steps + 1 >= best[y][x]) continue;
      best[y][x] = steps + 1;
      waiting.push({steps + 1 + left(y, x), left(y, x), y, x});   //@ push
    }
  }
  return -1;                                      //@ none
}
`,
      },
    },
    {
      id: 'count-steps-away',
      name: 'Count only the steps away from the goal',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'A cell goes into a list at most four times, once from each side, and is taken only once. There is no heap to keep in order.',
      idea: [
        'Each step away from the lettuce has to be made up for by another one towards it. So a way takes the straight distance plus 2 for every step away. It is enough to count these.',
        'Keep two lists. A step towards the lettuce costs nothing: that cell goes into `now`. A step away costs one: that cell goes into `later`. Always take the cell that came into `now` last, so the snail runs ahead as long as it can.',
        'Only when `now` is empty, one more step away is allowed, and `later` becomes the new `now`.',
      ],
      right: 'While the list `now` is worked off for a number of steps away, all cells for smaller numbers are finished. So a cell that is taken has its smallest number. It must be marked when it is taken and not when it is seen: a cell in `later` may still be reached by a step towards the lettuce.',
      use: 'On grids where every step costs the same. It looks at about as many cells as the search with the sum and needs no heap.',
      growth: false,
      views: { garden: { type: 'grid', label: 'steps away so far, blue: for later', look: 'map' } },
      *steps({ garden, snail, lettuce }) {
        const goal = String(lettuce), taken = new Map(), from = new Map(), first = straight(snail, lettuce)
        let now = [[snail, null]], later = [], away = 0
        const draw = (at, say, p, good) => ({ at, say, vars: { away, taken: taken.size }, garden: field(garden, (r, c) => taken.get(`${r},${c}`) ?? (`${r},${c}` === goal ? 'L' : undefined), good ? { kept: rest(taken.keys(), good), good } : { now: p ? [p] : [], pair: later.map((q) => q[0]).filter((q) => !taken.has(String(q))), kept: spots(taken.keys()) }) })
        yield draw('begin', `The straight distance is ${first}. No way is shorter than that. First allow no step away from the lettuce.`, snail)
        while (now.length) {
          while (now.length) {
            const [p, back] = now.pop(), key = String(p)
            if (taken.has(key)) continue
            taken.set(key, away)
            if (back) from.set(key, String(back))
            if (key === goal) { yield draw('goal', `The lettuce, with ${away} ${away === 1 ? 'step' : 'steps'} away: ${first} + 2 · ${away} = ${first + 2 * away} steps. ${cells(taken.size)} ${taken.size === 1 ? 'was' : 'were'} taken.`, null, wayTo(from, lettuce)); return first + 2 * away }
            const nearer = [], further = []
            for (const q of beside(garden, p)) if (!taken.has(String(q))) (straight(q, lettuce) < straight(p, lettuce) ? nearer : further).push(q)
            now.push(...nearer.map((q) => [q, p]))
            later.push(...further.map((q) => [q, p]))
            yield draw(['take', ...(nearer.length ? ['nearer'] : []), ...(further.length ? ['away'] : [])], `Take ${cell(p)}. ${nearer.length ? `Into now: ${cells(nearer.length)} nearer to the lettuce.` : 'No new cell is nearer to the lettuce.'}${further.length ? ` Into later: ${further.length} further away.` : ''}`, p)
          }
          away++
          if (later.some((q) => !taken.has(String(q[0])))) yield draw('allow', `Nothing is left without another step away. So allow ${away}: the blue cells are next.`)
          now = later
          later = []
        }
        yield draw('none', 'Both lists are empty, and the lettuce was not found. The answer is -1.')
        return -1
      },
      code: {
        python: `
def fewest_steps(garden, snail, lettuce):
    rows, cols = len(garden), len(garden[0])

    def distance(r, c):
        return abs(r - lettuce[0]) + abs(c - lettuce[1])

    taken = [[False] * cols for _ in range(rows)]
    now, away = [tuple(snail)], 0                 #@ begin
    while now:
        later = []
        while now:
            r, c = now.pop()                      #@ take
            if taken[r][c]:
                continue
            taken[r][c] = True
            rest = distance(r, c)
            if rest == 0:                         #@ goal
                return distance(*snail) + 2 * away   #@ goal
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols):
                    continue
                if garden[y][x] == "#" or taken[y][x]:
                    continue
                if distance(y, x) < rest:
                    now.append((y, x))            #@ nearer
                else:
                    later.append((y, x))          #@ away
        now = later                               #@ allow
        away += 1                                 #@ allow
    return -1                                     #@ none
`,
        js: `
function fewestSteps(garden, snail, lettuce) {
  const rows = garden.length, cols = garden[0].length;
  const distance = (r, c) => Math.abs(r - lettuce[0]) + Math.abs(c - lettuce[1]);
  const taken = garden.map(() => Array(cols).fill(false));
  let now = [snail];                              //@ begin
  for (let away = 0; now.length > 0; away++) {    //@ allow
    const later = [];
    while (now.length > 0) {
      const [r, c] = now.pop();                   //@ take
      if (taken[r][c]) continue;
      taken[r][c] = true;
      const rest = distance(r, c);
      if (rest === 0) return distance(...snail) + 2 * away;   //@ goal
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols) continue;
        if (garden[y][x] === "#" || taken[y][x]) continue;
        if (distance(y, x) < rest) now.push([y, x]);   //@ nearer
        else later.push([y, x]);                  //@ away
      }
    }
    now = later;                                  //@ allow
  }
  return -1;                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int distance(int r, int c, int[] goal) {
    return Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  }

  static int fewestSteps(String[] garden, int[] snail, int[] lettuce) {
    int rows = garden.length, cols = garden[0].length();
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    boolean[][] taken = new boolean[rows][cols];
    Deque<int[]> now = new ArrayDeque<>();
    now.push(snail);                              //@ begin
    for (int away = 0; !now.isEmpty(); away++) {  //@ allow
      Deque<int[]> later = new ArrayDeque<>();
      while (!now.isEmpty()) {
        int[] at = now.pop();                     //@ take
        if (taken[at[0]][at[1]]) continue;
        taken[at[0]][at[1]] = true;
        int rest = distance(at[0], at[1], lettuce);
        if (rest == 0) return distance(snail[0], snail[1], lettuce) + 2 * away;   //@ goal
        for (int[] step : around) {
          int y = at[0] + step[0], x = at[1] + step[1];
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          if (garden[y].charAt(x) == '#' || taken[y][x]) continue;
          if (distance(y, x, lettuce) < rest) now.push(new int[] {y, x});   //@ nearer
          else later.push(new int[] {y, x});      //@ away
        }
      }
      now = later;                                //@ allow
    }
    return -1;                                    //@ none
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int fewestSteps(const vector<string>& garden, const vector<int>& snail,
                const vector<int>& lettuce) {
  int rows = garden.size(), cols = garden[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  auto left = [&](int r, int c) { return abs(r - lettuce[0]) + abs(c - lettuce[1]); };
  vector<vector<bool>> taken(rows, vector<bool>(cols, false));
  vector<pair<int, int>> now = {{snail[0], snail[1]}};   //@ begin
  for (int away = 0; !now.empty(); away++) {      //@ allow
    vector<pair<int, int>> later;
    while (!now.empty()) {
      auto [r, c] = now.back();                   //@ take
      now.pop_back();                             //@ take
      if (taken[r][c]) continue;
      taken[r][c] = true;
      if (left(r, c) == 0) return left(snail[0], snail[1]) + 2 * away;   //@ goal
      for (int k = 0; k < 4; k++) {
        int y = r + down[k], x = c + right[k];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (garden[y][x] == '#' || taken[y][x]) continue;
        if (left(y, x) < left(r, c)) now.push_back({y, x});   //@ nearer
        else later.push_back({y, x});             //@ away
      }
    }
    now = later;                                  //@ allow
  }
  return -1;                                      //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Follows the smell alone',
      js: `
function fewestSteps(garden, snail, lettuce) {
  const rest = ([r, c]) => Math.abs(r - lettuce[0]) + Math.abs(c - lettuce[1]), steps = new Map([[String(snail), 0]]), waiting = [snail];
  while (waiting.length) {
    waiting.sort((a, b) => rest(b) - rest(a));
    const at = waiting.pop(), [r, c] = at;
    if (rest(at) === 0) return steps.get(String(at));
    for (const q of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (garden[q[0]]?.[q[1]] === "." && !steps.has(String(q))) { steps.set(String(q), steps.get(String(at)) + 1); waiting.push(q); }
  }
  return -1;
}
`,
    },
    {
      name: 'Never steps away from the lettuce',
      js: `
function fewestSteps(garden, snail, lettuce) {
  const rest = ([r, c]) => Math.abs(r - lettuce[0]) + Math.abs(c - lettuce[1]), seen = new Set([String(snail)]), list = [snail];
  for (const [r, c] of list) for (const q of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (garden[q[0]]?.[q[1]] === "." && rest(q) < rest([r, c]) && !seen.has(String(q))) { seen.add(String(q)); list.push(q); }
  return seen.has(String(lettuce)) ? rest(snail) : -1;
}
`,
    },
    {
      name: 'Marks a cell when it is seen, not when it is taken',
      js: `
function fewestSteps(garden, snail, lettuce) {
  const rest = ([r, c]) => Math.abs(r - lettuce[0]) + Math.abs(c - lettuce[1]), seen = new Set([String(snail)]);
  let now = [snail];
  for (let away = 0; now.length; away++) {
    const later = [];
    while (now.length) {
      const [r, c] = now.pop();
      if (rest([r, c]) === 0) return rest(snail) + 2 * away;
      for (const q of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (garden[q[0]]?.[q[1]] !== "." || seen.has(String(q))) continue;
        seen.add(String(q));
        (rest(q) < rest([r, c]) ? now : later).push(q);
      }
    }
    now = later;
  }
  return -1;
}
`,
    },
    {
      name: 'Uses a guide that says too much',
      js: `
function fewestSteps(garden, snail, lettuce) {
  const guide = ([r, c]) => (r - lettuce[0]) ** 2 + (c - lettuce[1]) ** 2, steps = new Map([[String(snail), 0]]), done = new Set(), waiting = [snail];
  const sum = (p) => steps.get(String(p)) + guide(p);
  while (waiting.length) {
    waiting.sort((a, b) => sum(b) - sum(a));
    const at = waiting.pop(), [r, c] = at, k = steps.get(String(at));
    if (guide(at) === 0) return k;
    if (done.has(String(at))) continue;
    done.add(String(at));
    for (const q of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (garden[q[0]]?.[q[1]] === "." && !done.has(String(q)) && k + 1 < (steps.get(String(q)) ?? Infinity)) { steps.set(String(q), k + 1); waiting.push(q); }
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Following the smell alone', text: 'The cell that is nearest to the goal is not always on a shortest way. If you forget the steps you have already made, the search runs into pockets and comes back with a way that is too long.', wrong: 'Follows the smell alone', shows: { garden: ['....', '.##.', '....'], snail: [0, 3], lettuce: [2, 1] } },
    { title: 'A guide that says too much', text: 'The guide must never be larger than the real rest of the way. Squares of the distances, or the distance times 2, push good cells to the back, and a longer way may win.', wrong: 'Uses a guide that says too much', shows: { garden: ['.....', '.###.', '.....', '.....'], snail: [3, 4], lettuce: [0, 1] } },
    { title: 'Marking a cell too early', text: 'A cell that was first seen by a step away may be reached by a step towards the goal a moment later, and then it is worth more. Mark cells when they are taken out.', wrong: 'Marks a cell when it is seen, not when it is taken', shows: { garden: ['.....', '...#.'], snail: [0, 0], lettuce: [1, 4] } },
    { title: 'Forgetting that a way may lead back', text: 'In a pocket the snail has to move away from the lettuce first. A search that only allows steps towards it finds nothing there.', wrong: 'Never steps away from the lettuce', shows: { garden: ['...', '.#.', '...'], snail: [1, 0], lettuce: [1, 2] } },
  ],
  questions: [
    { q: 'What is A* (A star)?', a: "Dijkstra's algorithm with a guide. That one always goes on from the cell with the fewest steps, A* from the cell with the smallest sum of steps and estimated rest. If the guide always says 0, both are the same." },
    { q: 'Which guide fits which map?', a: 'It must not say more than the real rest. With four directions take rows plus columns, with slant steps the larger of the two, on a road map the straight line through the air.' },
    { q: 'Is it always faster than the search in rings?', a: 'No. In a maze the direction says little, and then nearly all cells are looked at anyway, with the extra work of a heap. It helps where the ground is mostly open and the goal is far away.' },
    { q: 'Why take the nearest among equal sums?', a: 'In an open field many cells have the same sum. If the ones nearest to the goal come first, the search runs straight ahead. Otherwise it fills the whole rectangle between start and goal.' },
    { q: 'What if I need the way itself?', a: 'Remember for each cell from which one it got its best number. From the goal, follow these marks back to the start and turn the list round.' },
  ],
  related: ['shortest-way-through-a-maze', 'fewest-walls-to-break', 'shortest-path-in-a-weighted-graph'],
}
