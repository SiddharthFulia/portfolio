const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const near = (land, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => land[y]?.[x] !== undefined)
const all = (land) => land.flatMap((row, r) => row.map((_, c) => [r, c]))
const atLagoon = ([r, c]) => r === 0 || c === 0
const atSea = (land, [r, c]) => r === land.length - 1 || c === land[0].length - 1
const has = (list, [r, c]) => list.some(([y, x]) => y === r && x === c)

export default {
  rank: 376,
  title: 'Water that reaches both coasts',
  also: ['pacific atlantic water flow', 'cells that drain into two oceans'],
  level: 'medium',
  tags: ['breadth-first search', 'depth-first search', 'matrix', 'graph'],
  topics: ['graph-traversal', 'queues'],
  about: 'Rain runs downhill over a height map. From which cells can it reach the lagoon on one side and the open sea on the other?',

  task: [
    'An island is drawn as a grid of heights. Along its upper and its left edge lies a lagoon, along its lower and its right edge the open sea.',
    'It rains everywhere. From a cell the water can run on to the cells above, below, on the left and on the right, if they are lower or just as high. From a cell at an edge it runs straight into the water there.',
    'Return all cells from which water can reach the lagoon and also the open sea, each as `[row, column]`. Their order does not matter.',
  ],
  call: {
    name: 'bothCoasts',
    takes: { heights: { type: 'int[][]', label: 'Heights, row by row', min: 0, max: 9999, least: 1, upTo: 200, most: 6 } },
    gives: 'int[][]',
    valid({ heights }) {
      if (!heights[0].length || heights.some((row) => row.length !== heights[0].length)) return 'Heights: all rows need the same number of cells, at least one.'
      if (heights[0].length > 200) return 'Heights: at most 200 cells in a row.'
    },
  },
  same: 'any order',
  examples: [
    { in: { heights: [[4, 4, 2, 2, 5], [4, 5, 5, 1, 4], [1, 3, 2, 5, 3], [4, 3, 7, 2, 7]] }, out: [[0, 4], [1, 1], [1, 2], [2, 1], [3, 0], [3, 1], [3, 2]], why: 'From row 1, column 2 the water runs up the map to a 2 at the lagoon. It can also run over level ground to the left and then down over 3 and 3 to the open sea.' },
    { in: { heights: [[6, 6, 6], [6, 1, 6], [6, 6, 6]] }, out: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]], why: 'The water in the middle stays in its hollow. On the level rim it can run around to both sides.' },
    { in: { heights: [[1, 2, 3], [2, 3, 4]] }, out: [[0, 2], [1, 0], [1, 1], [1, 2]], why: 'From the 1 in the corner every way leads up, and from the 2 on its right water runs only to this 1. So the water of these two reaches only the lagoon.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'That is up to 40,000 cells. If a walk over the whole island starts in each of them, it takes more than a billion steps.' },
    { is: 'Heights from 0 to 9,999, and neighbours may be equal', so: 'Water runs over level ground in both directions. A walk has to note where it was, or it goes back and forth forever.' },
  ],
  hints: [
    'For one cell you can follow the water in all directions and see where it arrives. How often do you visit the same cells if you do that for every cell?',
    'Turn the question round. Which cells send water to a given cell at the coast? In which direction do you have to walk to find them?',
    'Start at the whole lagoon coast and climb: go to neighbours that are at least as high. Do the same from the open sea. Which cells do you look for then?',
  ],
  asks: {
    views: { land: { type: 'grid', label: 'height of each cell' } },
    *steps({ heights }) {
      const [rows, cols] = [heights.length, heights[0].length], draw = (say, tone = {}) => ({ say, land: { ...named(heights), tone } })
      yield draw('Each number is a height. The cells at the upper and left edge lie at the lagoon.', { pair: all(heights).filter(atLagoon) })
      yield draw('The cells at the lower and right edge lie at the open sea. Two corners lie at both.', { kept: range(0, rows).flatMap((r) => range(0, cols).map((c) => [r, c])).filter((p) => atSea(heights, p)) })
      yield draw('Rain falls on the 5 in row 1, column 2. The cell above has a 2, so the water runs there and into the lagoon.', { now: [[1, 2]], pair: [[0, 2]] })
      yield draw('It can also run to the left, because level ground is allowed: 5, 5, 3, 3 and into the open sea. So this cell belongs to the answer.', { now: [[1, 2]], kept: [[1, 1], [2, 1], [3, 1]] })
      yield draw('The 1 in row 1, column 3 is a hollow. All four neighbours are higher, so its water reaches no coast.', { bad: [[1, 3]], gone: near(heights, [1, 3]) })
      yield draw('Asked for are all cells that reach both. Here there are seven of them.', { good: [[0, 4], [1, 1], [1, 2], [2, 1], [3, 0], [3, 1], [3, 2]] })
    },
  },
  cases: [
    { name: 'One cell', in: { heights: [[5]] } },
    { name: 'A single row', in: { heights: [[3, 1, 2]] } },
    { name: 'All level', in: { heights: [[2, 2, 2], [2, 2, 2], [2, 2, 2]] } },
    { name: 'One peak in the middle', in: { heights: [[1, 2, 1], [2, 9, 2], [1, 2, 1]] } },
    { name: 'Lowest and greatest height', in: { heights: [[0, 9999, 0], [9999, 0, 9999], [0, 9999, 0]] } },
    { name: 'Over level ground and round a corner', in: { heights: [[1, 1, 9, 9], [9, 4, 9, 9], [9, 4, 4, 9], [9, 9, 4, 3]] } },
    { name: 'A wall between the coasts', in: { heights: [[1, 1, 1, 8], [1, 1, 8, 2], [1, 8, 2, 2], [8, 2, 2, 2]] } },
    { name: 'Down the lower slope only', in: { heights: [[5, 4, 5, 6], [6, 5, 7, 7], [7, 7, 6, 3], [8, 7, 5, 1]] } },
  ],
  large: [60, 200],
  random(r, n) {
    const rows = n ?? r.int(2, 4), cols = n ?? r.int(2, 5), top = r.pick(n ? [3, 60, 9999] : [3, 5, 9])
    return { heights: r.list(rows, (y) => r.list(cols, (x) => (n && top === 60 ? Math.min(y, x, n - 1 - y, n - 1 - x) * 8 + r.int(0, 12) : r.int(0, top)))) }
  },
  // A level lake in the upper left quarter with no outlet; the rest is chequered, so that no water runs far there
  worst: (n) => ({ heights: range(0, n).map((r) => range(0, n).map((c) => (r > 0 && c > 0 && r <= n / 2 && c <= n / 2 ? 1 : 8 + ((r + c) % 2)))) }),

  approaches: [
    {
      id: 'follow-the-water-from-each-cell',
      name: 'Follow the water from each cell',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: every cell starts a walk of its own, and on level ground each of them can visit all other cells.',
      idea: [
        'Take one cell and let the water run. Put the cell onto a list, and from each cell of the list go on to all neighbours that are not higher. A mark on every visited cell keeps the walk from turning round in circles.',
        'Note when the walk comes to the lagoon and when it comes to the open sea. As soon as both have happened, the cell belongs to the answer. Then do the same for the next cell.',
      ],
      right: 'The walk visits exactly the cells that the water can reach. So it touches a coast if and only if the water can get there. Every cell of the island is tried.',
      use: 'When the island is small, or if you want to know the way of the water from one cell.',
      views: { land: { type: 'grid', label: 'height of each cell, green = reaches both' } },
      *steps({ heights }) {
        const answer = []
        for (const p of all(heights)) {
          const seen = [p]
          let lagoon = null, sea = null
          for (const q of seen) {
            if (atLagoon(q)) lagoon ??= q
            if (atSea(heights, q)) sea ??= q
            if (lagoon && sea) break
            for (const n of near(heights, q)) if (heights[n[0]][n[1]] <= heights[q[0]][q[1]] && !has(seen, n)) seen.push(n)
          }
          const before = [...answer], both = lagoon && sea, where = (q) => (q === p ? 'right here' : `at ${cell(q)}`)
          if (both) answer.push(p)
          yield { at: both ? ['run', 'both'] : 'run', say: `Rain at ${cell(p)}, height ${heights[p[0]][p[1]]}. ${both ? `It reaches the lagoon ${where(lagoon)} and the open sea ${where(sea)}.` : lagoon ? `It reaches the lagoon ${where(lagoon)}, but not the open sea.` : sea ? `It reaches the open sea ${where(sea)}, but not the lagoon.` : 'It reaches neither coast, the water stays in a hollow.'}`, vars: {}, land: { ...named(heights), tone: { good: before, pair: seen.slice(1), [both ? 'now' : 'bad']: [p] } } }
        }
        yield { at: 'done', say: `Every cell was tried. From ${answer.length === 1 ? 'one cell' : `${answer.length} cells`} the water reaches both coasts.`, vars: {}, land: { ...named(heights), tone: { good: answer } } }
        return answer
      },
      code: {
        python: `
def both_coasts(heights):
    rows, cols = len(heights), len(heights[0])

    def reaches_both(start):
        seen, waiting = {start}, [start]
        lagoon = sea = False
        while waiting:
            r, c = waiting.pop()                        #@ run
            lagoon = lagoon or r == 0 or c == 0
            sea = sea or r == rows - 1 or c == cols - 1
            if lagoon and sea:
                return True
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols) or (y, x) in seen:
                    continue
                if heights[y][x] <= heights[r][c]:      #@ run
                    seen.add((y, x))
                    waiting.append((y, x))              #@ run
        return False

    answer = []
    for r in range(rows):
        for c in range(cols):
            if reaches_both((r, c)):                    #@ both
                answer.append([r, c])                   #@ both
    return answer                                       #@ done
`,
        js: `
function bothCoasts(heights) {
  const rows = heights.length, cols = heights[0].length;

  function reachesBoth(startRow, startCol) {
    const seen = heights.map(() => Array(cols).fill(false));
    const waiting = [[startRow, startCol]];
    seen[startRow][startCol] = true;
    let lagoon = false, sea = false;
    while (waiting.length > 0) {
      const [r, c] = waiting.pop();                     //@ run
      if (r === 0 || c === 0) lagoon = true;
      if (r === rows - 1 || c === cols - 1) sea = true;
      if (lagoon && sea) return true;
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols || seen[y][x]) continue;
        if (heights[y][x] <= heights[r][c]) {           //@ run
          seen[y][x] = true;
          waiting.push([y, x]);                         //@ run
        }
      }
    }
    return false;
  }

  const answer = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (reachesBoth(r, c)) answer.push([r, c]);       //@ both
    }
  }
  return answer;                                        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int[][] bothCoasts(int[][] heights) {
    List<int[]> answer = new ArrayList<>();
    for (int r = 0; r < heights.length; r++) {
      for (int c = 0; c < heights[0].length; c++) {
        if (reachesBoth(heights, r, c)) answer.add(new int[] {r, c});   //@ both
      }
    }
    return answer.toArray(new int[0][]);                    //@ done
  }

  static boolean reachesBoth(int[][] heights, int startRow, int startCol) {
    int rows = heights.length, cols = heights[0].length;
    boolean[][] seen = new boolean[rows][cols];
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.push(new int[] {startRow, startCol});
    seen[startRow][startCol] = true;
    boolean lagoon = false, sea = false;
    while (!waiting.isEmpty()) {
      int[] cell = waiting.pop();                           //@ run
      int r = cell[0], c = cell[1];
      if (r == 0 || c == 0) lagoon = true;
      if (r == rows - 1 || c == cols - 1) sea = true;
      if (lagoon && sea) return true;
      for (int[] d : AROUND) {
        int y = r + d[0], x = c + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols || seen[y][x]) continue;
        if (heights[y][x] <= heights[r][c]) {               //@ run
          seen[y][x] = true;
          waiting.push(new int[] {y, x});                   //@ run
        }
      }
    }
    return false;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

bool reachesBoth(const vector<vector<int>>& heights, int startRow, int startCol) {
  int rows = heights.size(), cols = heights[0].size();
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  vector<pair<int, int>> waiting = {{startRow, startCol}};
  seen[startRow][startCol] = true;
  bool lagoon = false, sea = false;
  while (!waiting.empty()) {
    auto [r, c] = waiting.back();                           //@ run
    waiting.pop_back();
    if (r == 0 || c == 0) lagoon = true;
    if (r == rows - 1 || c == cols - 1) sea = true;
    if (lagoon && sea) return true;
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols || seen[y][x]) continue;
      if (heights[y][x] <= heights[r][c]) {                 //@ run
        seen[y][x] = true;
        waiting.push_back({y, x});                          //@ run
      }
    }
  }
  return false;
}

vector<vector<int>> bothCoasts(const vector<vector<int>>& heights) {
  vector<vector<int>> answer;
  for (int r = 0; r < (int)heights.size(); r++) {
    for (int c = 0; c < (int)heights[0].size(); c++) {
      if (reachesBoth(heights, r, c)) answer.push_back({r, c});   //@ both
    }
  }
  return answer;                                            //@ done
}
`,
      },
    },
    {
      id: 'climb-from-both-coasts',
      name: 'Climb up from both coasts',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Two walks over the island. In each of them every cell joins the queue at most once and looks at its four neighbours once.',
      idea: [
        'Many walks downhill visit the same cells over and over. Walk the other way round: water runs from a high cell down to the coast, so from the coast you find this cell by climbing.',
        'Begin with all cells at the lagoon at once and put them into a queue, a list that gives back first what came in first. Take a cell out and add every neighbour that is at least as high and was not reached before. In the end you have all cells whose water reaches the lagoon.',
        'Do the same from the open sea. The answer is what both walks have reached.',
      ],
      right: 'Water runs from a cell to its neighbour exactly if you may climb from the neighbour to the cell. So every way of the water to the coast is a way of climbing, read backwards. The first walk finds all cells with a way to the lagoon, the second all with a way to the sea, and the answer needs both.',
      use: 'The first choice. Whenever many starting points look for a few goals, start at the goals.',
      views: { land: { type: 'grid', label: 'blue = lagoon, violet = sea, green = both' } },
      *steps({ heights }) {
        const cells = all(heights), reached = [], names = ['lagoon', 'open sea']
        for (const [k, starts] of [cells.filter(atLagoon), cells.filter((p) => atSea(heights, p))].entries()) {
          const got = [...starts]
          reached.push(got)
          const tone = (now) => (k ? { pair: reached[0].filter((p) => !has(got, p)), kept: got.filter((p) => !has(reached[0], p)), good: got.filter((p) => has(reached[0], p)), now } : { pair: [...got], now })
          yield { at: ['coast', k ? 'sea' : 'lagoon'], say: k ? 'Now the same from the open sea. Begin with all cells at the lower and the right edge.' : 'Begin with all cells at the lagoon, the upper and the left edge. Their water is there already. Put them into the queue.', vars: {}, land: { ...named(heights), tone: tone([...starts]) } }
          let last = starts
          for (;;) {
            const fresh = []
            for (const q of last) for (const n of near(heights, q)) if (heights[n[0]][n[1]] >= heights[q[0]][q[1]] && !has(got, n)) { got.push(n); fresh.push(n) }
            yield { at: fresh.length ? ['climb', 'reach'] : 'climb', say: fresh.length ? `Climb from the cells that were added last. ${fresh.length === 1 ? `One neighbour is new and at least as high: ${cell(fresh[0])}` : `${fresh.length} neighbours are new and at least as high`}. ${fresh.length === 1 ? 'Its' : 'Their'} water runs to the ${names[k]}.` : `No neighbour is new and at least as high, so the queue runs empty. ${got.length === cells.length ? 'All' : got.length} cells reach the ${names[k]}.`.replace(/\b1 cells reach/, '1 cell reaches'), vars: {}, land: { ...named(heights), tone: tone(fresh) } }
            if (!fresh.length) break
            last = fresh
          }
        }
        const answer = cells.filter((p) => has(reached[0], p) && has(reached[1], p))
        yield { at: 'done', say: `Take the cells that both walks have reached: ${answer.length}. All others lack one of the coasts.`, vars: {}, land: { ...named(heights), tone: { good: answer } } }
        return answer
      },
      code: {
        python: `
from collections import deque

def both_coasts(heights):
    rows, cols = len(heights), len(heights[0])

    def climb(starts):
        reached = [[False] * cols for _ in range(rows)]
        for r, c in starts:
            reached[r][c] = True
        queue = deque(starts)                           #@ coast
        while queue:
            r, c = queue.popleft()
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols) or reached[y][x]:
                    continue
                if heights[y][x] >= heights[r][c]:      #@ climb
                    reached[y][x] = True                #@ reach
                    queue.append((y, x))                #@ reach
        return reached

    cells = [(r, c) for r in range(rows) for c in range(cols)]
    lagoon = climb([(r, c) for r, c in cells if r == 0 or c == 0])   #@ lagoon
    sea = climb([(r, c) for r, c in cells if r == rows - 1 or c == cols - 1])   #@ sea
    return [[r, c] for r, c in cells if lagoon[r][c] and sea[r][c]]   #@ done
`,
        js: `
function bothCoasts(heights) {
  const rows = heights.length, cols = heights[0].length;

  function climb(starts) {
    const reached = heights.map(() => Array(cols).fill(false));
    for (const [r, c] of starts) reached[r][c] = true;
    const queue = [...starts];                          //@ coast
    for (let front = 0; front < queue.length; front++) {
      const [r, c] = queue[front];
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols || reached[y][x]) continue;
        if (heights[y][x] >= heights[r][c]) {           //@ climb
          reached[y][x] = true;                         //@ reach
          queue.push([y, x]);                           //@ reach
        }
      }
    }
    return reached;
  }

  const cells = heights.flatMap((row, r) => row.map((_, c) => [r, c]));
  const lagoon = climb(cells.filter(([r, c]) => r === 0 || c === 0));   //@ lagoon
  const sea = climb(cells.filter(([r, c]) => r === rows - 1 || c === cols - 1));   //@ sea
  return cells.filter(([r, c]) => lagoon[r][c] && sea[r][c]);   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int[][] bothCoasts(int[][] heights) {
    int rows = heights.length, cols = heights[0].length;
    List<int[]> upperLeft = new ArrayList<>(), lowerRight = new ArrayList<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (r == 0 || c == 0) upperLeft.add(new int[] {r, c});
        if (r == rows - 1 || c == cols - 1) lowerRight.add(new int[] {r, c});
      }
    }
    boolean[][] lagoon = climb(heights, upperLeft);         //@ lagoon
    boolean[][] sea = climb(heights, lowerRight);           //@ sea
    List<int[]> answer = new ArrayList<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (lagoon[r][c] && sea[r][c]) answer.add(new int[] {r, c});   //@ done
      }
    }
    return answer.toArray(new int[0][]);
  }

  static boolean[][] climb(int[][] heights, List<int[]> starts) {
    int rows = heights.length, cols = heights[0].length;
    boolean[][] reached = new boolean[rows][cols];
    for (int[] s : starts) reached[s[0]][s[1]] = true;
    Queue<int[]> queue = new ArrayDeque<>(starts);          //@ coast
    while (!queue.isEmpty()) {
      int[] cell = queue.remove();
      int r = cell[0], c = cell[1];
      for (int[] d : AROUND) {
        int y = r + d[0], x = c + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols || reached[y][x]) continue;
        if (heights[y][x] >= heights[r][c]) {               //@ climb
          reached[y][x] = true;                             //@ reach
          queue.add(new int[] {y, x});                      //@ reach
        }
      }
    }
    return reached;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

using Cells = vector<pair<int, int>>;

vector<vector<bool>> climb(const vector<vector<int>>& heights, const Cells& starts) {
  int rows = heights.size(), cols = heights[0].size();
  vector<vector<bool>> reached(rows, vector<bool>(cols, false));
  for (auto [r, c] : starts) reached[r][c] = true;
  Cells queue = starts;                                     //@ coast
  for (size_t front = 0; front < queue.size(); front++) {
    auto [r, c] = queue[front];
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols || reached[y][x]) continue;
      if (heights[y][x] >= heights[r][c]) {                 //@ climb
        reached[y][x] = true;                               //@ reach
        queue.push_back({y, x});                            //@ reach
      }
    }
  }
  return reached;
}

vector<vector<int>> bothCoasts(const vector<vector<int>>& heights) {
  int rows = heights.size(), cols = heights[0].size();
  Cells upperLeft, lowerRight;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (r == 0 || c == 0) upperLeft.push_back({r, c});
      if (r == rows - 1 || c == cols - 1) lowerRight.push_back({r, c});
    }
  }
  auto lagoon = climb(heights, upperLeft);                  //@ lagoon
  auto sea = climb(heights, lowerRight);                    //@ sea
  vector<vector<int>> answer;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (lagoon[r][c] && sea[r][c]) answer.push_back({r, c});   //@ done
    }
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets water run only to lower cells, not over level ground',
      js: `
function bothCoasts(heights) {
  const rows = heights.length, cols = heights[0].length, cells = heights.flatMap((row, r) => row.map((_, c) => [r, c]));
  const climb = (list) => { const seen = new Set(list.map(String)); for (const [r, c] of list) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (heights[y]?.[x] > heights[r][c] && !seen.has(y + ',' + x)) { seen.add(y + ',' + x); list.push([y, x]); } return seen; };
  const a = climb(cells.filter(([r, c]) => !r || !c)), b = climb(cells.filter(([r, c]) => r === rows - 1 || c === cols - 1));
  return cells.filter((p) => a.has(String(p)) && b.has(String(p)));
}
`,
    },
    {
      name: 'Follows the water only to the lowest neighbour',
      js: `
function bothCoasts(heights) {
  const rows = heights.length, cols = heights[0].length;
  return heights.flatMap((row, i) => row.map((_, j) => [i, j])).filter(([r, c]) => {
    let lagoon = false, sea = false;
    const seen = new Set();
    while (!seen.has(r + ',' + c)) {
      seen.add(r + ',' + c);
      if (!r || !c) lagoon = true;
      if (r === rows - 1 || c === cols - 1) sea = true;
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (heights[y]?.[x] <= heights[r][c] && !seen.has(y + ',' + x)) [r, c] = [y, x];
    }
    return lagoon && sea;
  });
}
`,
    },
    {
      name: 'Lets water run over the corners too',
      js: `
function bothCoasts(heights) {
  const rows = heights.length, cols = heights[0].length, cells = heights.flatMap((row, r) => row.map((_, c) => [r, c]));
  const climb = (list) => { const seen = new Set(list.map(String)); for (const [r, c] of list) for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (heights[y]?.[x] >= heights[r][c] && !seen.has(y + ',' + x)) { seen.add(y + ',' + x); list.push([y, x]); } return seen; };
  const a = climb(cells.filter(([r, c]) => !r || !c)), b = climb(cells.filter(([r, c]) => r === rows - 1 || c === cols - 1));
  return cells.filter((p) => a.has(String(p)) && b.has(String(p)));
}
`,
    },
    {
      name: 'Forgets that the left and the right edge are coasts',
      js: `
function bothCoasts(heights) {
  const rows = heights.length, cells = heights.flatMap((row, r) => row.map((_, c) => [r, c]));
  const climb = (list) => { const seen = new Set(list.map(String)); for (const [r, c] of list) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (heights[y]?.[x] >= heights[r][c] && !seen.has(y + ',' + x)) { seen.add(y + ',' + x); list.push([y, x]); } return seen; };
  const a = climb(cells.filter(([r]) => !r)), b = climb(cells.filter(([r]) => r === rows - 1));
  return cells.filter((p) => a.has(String(p)) && b.has(String(p)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out level ground', text: 'Water runs to cells that are lower or just as high. With `<` in place of `<=` a whole level plain would have no outlet.', wrong: 'Lets water run only to lower cells, not over level ground', shows: { heights: [[2, 2, 2], [2, 2, 2], [2, 2, 2]] } },
    { title: 'Following only one stream', text: 'The question is where the water can get to. From a peak it runs down on all sides, not only to the lowest neighbour.', wrong: 'Follows the water only to the lowest neighbour', shows: { heights: [[9, 1, 9], [2, 5, 3], [9, 2, 9]] } },
    { title: 'Comparing the wrong way round when climbing', text: 'Uphill the next cell has to be at least as high as the one you come from. Whoever copies the `<=` of the way down walks downhill from the coast and gets wrong cells. In the first example even the hollow in row 1, column 3 is among them.' },
    { title: 'Forgetting the marks', text: 'On level ground two cells send their water to each other. Without a mark on visited cells the walk never ends.' },
    { title: 'Seeing two coasts where there are four edges', text: 'The lagoon has the upper and the left edge, the open sea the lower and the right one. All cells of both edges are starting points.', wrong: 'Forgets that the left and the right edge are coasts', shows: { heights: [[9, 9], [5, 9], [1, 9]] } },
  ],
  questions: [
    { q: 'Why not store for each cell whether it reaches the coast, and reuse that?', a: 'On level ground this goes wrong. Two cells of the same height each wait for the result of the other, and one of them would be noted as “no” too early. From the coast upwards this cannot happen.' },
    { q: 'Do I need two grids of marks?', a: 'You can use one grid of numbers: the first walk adds 1, the second adds 2. Cells with 3 are the answer. The second walk must only look at its own mark.' },
    { q: 'Can I use a stack instead of the queue?', a: 'Yes. Only the set of reached cells counts here, not the order. With a function that calls itself take care: a way of climbing can be tens of thousands of cells long.' },
    { q: 'What if there were three seas?', a: 'Do one walk of climbing for each sea and keep the cells that all walks have reached. The time is the number of cells times the number of seas, so each further sea costs one more walk.' },
  ],
  related: ['minutes-until-all-are-reached', 'fill-an-area-with-colour', 'count-the-islands', 'walk-a-graph-in-rings'],
}
