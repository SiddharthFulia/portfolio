const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const up = (t) => t[0].toUpperCase() + t.slice(1)
const cells = (n) => (n === 1 ? '1 cell' : `${n} cells`)
const list = (words) => words.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const allOf = (grid) => grid.flatMap((row, r) => row.map((_, c) => [r, c]))
const around = (grid, [r, c], fits) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => grid[y]?.[x] !== undefined && fits(grid[y][x], grid[r][c]))
const higher = (grid, p) => around(grid, p, (a, b) => a > b)
// for each cell the longest climb that begins there, as a list of cells
const climbs = (grid) => {
  const out = grid.map((row) => row.map(() => null))
  for (const [r, c] of allOf(grid).sort((p, q) => grid[q[0]][q[1]] - grid[p[0]][p[1]])) out[r][c] = [[r, c], ...higher(grid, [r, c]).map(([y, x]) => out[y][x]).reduce((a, b) => (b.length > a.length ? b : a), [])]
  return out
}
const longest = (grid) => climbs(grid).flat().reduce((a, b) => (b.length > a.length ? b : a))
const arrowsOf = (way) => way.slice(1).map((p, i) => [way[i], p])

export default {
  rank: 571,
  title: 'Longest rising way in a grid',
  known: ['longest path in a DAG'],
  also: ['longest increasing path in a matrix', 'longest uphill path', 'longest strictly increasing walk'],
  level: 'hard',
  sections: ['graph-search', 'dp-grids'],
  tags: ['memoization', 'topological order', 'depth-first search', 'matrix', 'dynamic programming'],
  topics: ['topological-sort', 'graph-traversal'],
  about: 'A goat only ever climbs to a higher cell next to its own. Over how many cells can its longest climb lead?',

  task: [
    'A steep meadow is divided into cells, and `heights[r][c]` is the height of the cell in row `r` and column `c`. A goat may begin in any cell. From there it goes to a cell above, below, on the left or on the right, but only if that one is higher than the one it stands on.',
    'It climbs on like this until no neighbour is higher. Return how many cells its longest climb can have, the first and the last one included. Level ground does not count as climbing, and the goat never jumps across a corner.',
  ],
  call: {
    name: 'longestClimb',
    takes: { heights: { type: 'int[][]', label: 'Heights, row by row', min: 0, max: 9999, least: 1, upTo: 60, most: 6 } },
    gives: 'int',
    valid({ heights }) {
      if (!heights[0].length || heights.some((row) => row.length !== heights[0].length)) return 'Heights: all rows need the same number of cells, at least one.'
      if (heights[0].length > 60) return 'Heights: at most 60 cells in a row.'
    },
  },
  examples: [
    { in: { heights: [[2, 6, 8, 1], [3, 4, 9, 5], [3, 5, 2, 8]] }, out: 6, why: 'The climb 2, 3, 4, 6, 8, 9 begins at the upper left. From the 4 the goat has to choose the 6. The 5 looks like the smaller step, but there the climb is over.' },
    { in: { heights: [[7, 7], [7, 7]] }, out: 1, why: 'All cells are level, so the goat stays where it is. This cell counts.' },
    { in: { heights: [[1, 2, 3], [6, 5, 4], [7, 8, 9]] }, out: 9, why: 'One climb winds through all cells.' },
  ],
  limits: [
    { is: '1 to 60 rows and 1 to 60 columns', so: 'On an even slope more than 10³⁴ climbs lead from the lowest corner of such a meadow to the highest one. Trying them all is hopeless.' },
    { is: 'Heights from 0 to 9999', so: 'Neighbours can be equally high, and then neither of them leads to the other.' },
  ],
  hints: [
    'Suppose you know for each higher neighbour how long the longest climb from there is. How long is the longest one from your own cell?',
    'Does it matter for the rest of the climb how the goat got to a cell? If not, one number per cell is enough.',
    'A climb can never come back to a cell. So there are cells where the answer is clear at once. Which are they, and which cells are next?',
  ],
  asks: {
    views: { heights: { type: 'grid', label: 'heights' } },
    *steps({ heights }) {
      const draw = (say, tone = {}, arrows = []) => ({ say, heights: { ...named(heights), tone, arrows } }), way = longest(heights)
      yield draw('A meadow with the height of each cell. The goat may begin anywhere.')
      yield draw('From this 4 it can climb to the 6, the 9 or the 5. The 3 on the left is lower.', { now: [[1, 1]], pair: [[0, 1], [1, 2], [2, 1]], bad: [[1, 0]] }, [[[1, 1], [0, 1]], [[1, 1], [1, 2]], [[1, 1], [2, 1]]])
      yield draw('Between the two cells with a 3 there is no step up. Level ground is no climb.', { bad: [[1, 0], [2, 0]] })
      yield draw('The climb 2, 3, 4, 5 has only 4 cells. All neighbours of the 5 are lower, so it ends there.', { pair: [[0, 0], [1, 0], [1, 1], [2, 1]] }, arrowsOf([[0, 0], [1, 0], [1, 1], [2, 1]]))
      yield draw(`The longest climb of all is 2, 3, 4, 6, 8, 9. It has ${way.length} cells, and that number is asked for.`, { good: way }, arrowsOf(way))
    },
  },
  cases: [
    { name: 'A single cell', in: { heights: [[5]] } },
    { name: 'A single row with a dip', in: { heights: [[4, 6, 3, 5, 8, 9]] } },
    { name: 'A single column, falling', in: { heights: [[9], [7], [7], [2], [0]] } },
    { name: 'A short step into a dead end', in: { heights: [[1, 5, 6, 7], [2, 0, 0, 0]] } },
    { name: 'The long climb begins with a big step', in: { heights: [[4, 1, 3], [5, 6, 2], [9, 8, 7]] } },
    { name: 'A terrace cuts the climb', in: { heights: [[1, 2, 2, 3, 4], [9, 9, 9, 9, 9]] } },
    { name: 'Longer by a detour', in: { heights: [[1, 9, 8], [2, 0, 7], [3, 5, 6]] } },
    { name: 'The lowest cell is a bad start', in: { heights: [[0, 9, 5], [9, 9, 6], [2, 8, 7]] } },
    { name: 'A spiral up to the middle', in: { heights: [[1, 2, 3, 4], [12, 13, 14, 5], [11, 16, 15, 6], [10, 9, 8, 7]] } },
    { name: 'Diagonal neighbours only', in: { heights: [[1, 0, 3], [0, 2, 0], [3, 0, 4]] } },
    { name: 'From the lowest to the highest', in: { heights: [[9999, 0]] } },
  ],
  large: [6, 60],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 5), high = n ? 9999 : r.pick([4, 9, 15])
    return { heights: r.list(rows, () => r.ints(cols, 0, high)) }
  },
  worst: (n) => ({ heights: range(n).map((r) => range(n).map((c) => r + c)) }),

  approaches: [
    {
      id: 'try-every-climb',
      name: 'Try every climb from every cell',
      time: 'O(r · c · 3^(r · c))', space: 'O(r · c)',
      cost: 'With r rows and c columns: after each step up to three directions are open, so the number of climbs can grow with every cell. An even slope with 6 rows and 6 columns already takes 3,382 visits for its 36 cells.',
      idea: [
        'Put the goat into a cell and let it climb to each higher neighbour in turn. From there it does the same again. The longest climb from a cell is one more than the longest one from its best higher neighbour, or 1 if there is none.',
        'Do this with every cell as the start and keep the largest number.',
      ],
      right: 'Every climb begins in some cell and goes on over higher neighbours, and all of these choices are tried. No climb can run in a circle, since every step leads higher, so each one comes to an end.',
      use: 'As a first version. It becomes fast with one more line that remembers results.',
      views: { heights: { type: 'grid', label: 'heights' }, visits: { type: 'grid', label: 'how often the goat was in each cell' } },
      *steps({ heights }) {
        const seen = heights.map((row) => row.map(() => 0)), known = climbs(heights)
        let best = 0, visits = 0, top = []
        const walk = ([r, c]) => { seen[r][c]++; visits++; higher(heights, [r, c]).forEach(walk) }
        const draw = (at, say, tone = {}, arrows = [], often = {}) => ({ at, say, vars: { best, visits }, heights: { ...named(heights), tone, arrows }, visits: { ...named(seen), tone: often } })
        yield draw('begin', 'Take every cell as the start once. Below, count how often the goat comes to each cell.')
        for (const p of allOf(heights)) {
          const [r, c] = p, before = visits, way = known[r][c], old = best
          walk(p)
          const more = visits - before, better = way.length > best
          if (better) { best = way.length; top = way }
          yield draw(way.length === 1 ? ['count', 'best'] : ['climb', 'count', 'best'], `Start at ${cell(p)}, height ${heights[r][c]}. ${way.length === 1 ? 'No neighbour is higher, so the climb has 1 cell.' : `${more} visits show it: the longest climb from here has ${way.length} cells.`} ${better ? (old ? `More than ${old}.` : 'The best so far.') : `The best stays ${best}.`}`, { [better ? 'good' : 'pair']: way.slice(1), now: [p] }, arrowsOf(way), { now: [p] })
        }
        const passed = allOf(seen).filter((p) => higher(heights, p).length), most = Math.max(1, ...passed.map(([r, c]) => seen[r][c])), often = passed.filter(([r, c]) => seen[r][c] === most)
        yield draw('end', `The longest climb has ${cells(best)}. ${most > 1 ? `But it took ${visits} visits for ${seen.flat().length} cells. ${most} times the goat came to ${cell(often[0])}, and each time it searched the way up from there anew.` : 'Every cell was visited once.'}`, { good: top }, arrowsOf(top), { bad: most > 1 ? often : [] })
        return best
      },
      code: {
        python: `
def longest_climb(heights):
    rows, cols = len(heights), len(heights[0])

    def climb(r, c):
        longest = 0
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and heights[y][x] > heights[r][c]:
                longest = max(longest, climb(y, x))       #@ climb
        return longest + 1                                #@ count

    best = 0                                              #@ begin
    for r in range(rows):
        for c in range(cols):
            best = max(best, climb(r, c))                 #@ best
    return best                                           #@ end
`,
        js: `
function longestClimb(heights) {
  const rows = heights.length, cols = heights[0].length;

  function climb(r, c) {
    let longest = 0;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      if (heights[y][x] > heights[r][c]) {
        longest = Math.max(longest, climb(y, x));         //@ climb
      }
    }
    return longest + 1;                                   //@ count
  }

  let best = 0;                                           //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      best = Math.max(best, climb(r, c));                 //@ best
    }
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int longestClimb(int[][] heights) {
    int best = 0;                                         //@ begin
    for (int r = 0; r < heights.length; r++) {
      for (int c = 0; c < heights[0].length; c++) {
        best = Math.max(best, climb(heights, r, c));      //@ best
      }
    }
    return best;                                          //@ end
  }

  static int climb(int[][] heights, int r, int c) {
    int longest = 0;
    for (int[] d : AROUND) {
      int y = r + d[0], x = c + d[1];
      if (y < 0 || y == heights.length || x < 0 || x == heights[0].length) continue;
      if (heights[y][x] > heights[r][c]) {
        longest = Math.max(longest, climb(heights, y, x));   //@ climb
      }
    }
    return longest + 1;                                   //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int climb(const vector<vector<int>>& heights, int r, int c) {
  int rows = heights.size(), cols = heights[0].size(), longest = 0;
  for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
    int y = r + dy, x = c + dx;
    if (y < 0 || y == rows || x < 0 || x == cols) continue;
    if (heights[y][x] > heights[r][c]) {
      longest = max(longest, climb(heights, y, x));       //@ climb
    }
  }
  return longest + 1;                                     //@ count
}

int longestClimb(const vector<vector<int>>& heights) {
  int best = 0;                                           //@ begin
  for (int r = 0; r < (int)heights.size(); r++) {
    for (int c = 0; c < (int)heights[0].size(); c++) {
      best = max(best, climb(heights, r, c));             //@ best
    }
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'remember-each-cell',
      name: 'Write down the result of each cell',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every cell is worked out once and looks at four neighbours. Whoever asks for it later gets the number at once. The calls can be as deep as the longest climb.',
      idea: [
        'The goat has no memory. How far it gets from a cell depends only on that cell, not on where it came from. So the longest climb from a cell is always the same number, whoever asks for it.',
        'Keep the search as it is, but give it a sheet of paper. When the result for a cell is found, write it down. When a cell that has a number is needed again, take the number and do not climb.',
      ],
      right: 'The number of a cell is 1 plus the largest number among its higher neighbours. All of these are worked out before it, because the search goes up first and writes on the way back. Nothing asks for a number that is still being worked out: for that a climb would have to return to its own cell.',
      use: 'The shortest way from the slow solution to a fast one. In Python the allowed depth of calls has to be raised for large grids.',
      views: { heights: { type: 'grid', label: 'heights' }, best: { type: 'grid', label: 'longest climb from here' } },
      *steps({ heights }) {
        const best = heights.map((row) => row.map(() => '')), trail = []
        const known = () => allOf(best).filter(([r, c]) => best[r][c] !== '')
        const draw = (at, say, tone = {}, arrows = [], sheet = {}) => ({ at, say, heights: { ...named(heights), tone, arrows }, best: { ...named(best), tone: { kept: known().filter((p) => !Object.values(sheet).flat().some((q) => q.join() === p.join())), ...sheet } } })
        yield draw('begin', 'The sheet is empty. A cell gets its number when all its higher neighbours have theirs.')
        function* climb(p) {
          const [r, c] = p, on = higher(heights, p), open = on.filter(([y, x]) => best[y][x] === '')
          trail.push(p)
          if (open.length) yield draw('ask', `${up(cell(p))}, height ${heights[r][c]}: ${on.length === 1 ? 'one neighbour is higher and has no number yet' : `${on.length} neighbours are higher, ${open.length === on.length ? 'none of them has' : `${open.length} of them ${open.length === 1 ? 'has' : 'have'}`} ${open.length === on.length ? 'a number yet' : 'no number yet'}`}. Climb on first.`, { pair: trail.slice(0, -1), now: [p] }, open.map((q) => [p, q]))
          for (const q of on) if (best[q[0]][q[1]] === '') yield* climb(q)
          best[r][c] = 1 + Math.max(0, ...on.map(([y, x]) => best[y][x]))
          trail.pop()
          yield draw(on.length ? ['known', 'write'] : 'write', `${up(cell(p))}, height ${heights[r][c]}: ${on.length ? `the higher ${on.length === 1 ? 'neighbour says' : 'neighbours say'} ${list(on.map(([y, x]) => best[y][x]))}, so write down ${best[r][c]}.` : 'no neighbour is higher, so write down 1.'}`, { pair: [...trail], now: [p] }, on.map((q) => [p, q]), { now: [p], pair: on })
        }
        for (const p of allOf(heights)) if (best[p[0]][p[1]] === '') yield* climb(p)
        const way = longest(heights)
        yield draw('end', `Every cell has its number and was worked out only once. The largest one is ${way.length}.`, { good: way }, arrowsOf(way), { good: way })
        return way.length
      },
      code: {
        python: `
import sys

def longest_climb(heights):
    rows, cols = len(heights), len(heights[0])
    sys.setrecursionlimit(rows * cols + 1000)
    best = [[0] * cols for _ in range(rows)]              #@ begin

    def climb(r, c):
        if best[r][c] > 0:
            return best[r][c]                             #@ known
        longest = 0
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and heights[y][x] > heights[r][c]:
                longest = max(longest, climb(y, x))       #@ ask
        best[r][c] = longest + 1                          #@ write
        return best[r][c]

    return max(climb(r, c) for r in range(rows) for c in range(cols))   #@ end
`,
        js: `
function longestClimb(heights) {
  const rows = heights.length, cols = heights[0].length;
  const best = heights.map(() => Array(cols).fill(0));    //@ begin

  function climb(r, c) {
    if (best[r][c] > 0) return best[r][c];                //@ known
    let longest = 0;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      if (heights[y][x] > heights[r][c]) {
        longest = Math.max(longest, climb(y, x));         //@ ask
      }
    }
    best[r][c] = longest + 1;                             //@ write
    return best[r][c];
  }

  let answer = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) answer = Math.max(answer, climb(r, c));
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int longestClimb(int[][] heights) {
    int rows = heights.length, cols = heights[0].length;
    int[][] best = new int[rows][cols];                   //@ begin
    int answer = 0;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        answer = Math.max(answer, climb(heights, best, r, c));
      }
    }
    return answer;                                        //@ end
  }

  static int climb(int[][] heights, int[][] best, int r, int c) {
    if (best[r][c] > 0) return best[r][c];                //@ known
    int longest = 0;
    for (int[] d : AROUND) {
      int y = r + d[0], x = c + d[1];
      if (y < 0 || y == heights.length || x < 0 || x == heights[0].length) continue;
      if (heights[y][x] > heights[r][c]) {
        longest = Math.max(longest, climb(heights, best, y, x));   //@ ask
      }
    }
    best[r][c] = longest + 1;                             //@ write
    return best[r][c];
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Grid = vector<vector<int>>;

int climb(const Grid& heights, Grid& best, int r, int c) {
  if (best[r][c] > 0) return best[r][c];                  //@ known
  int rows = heights.size(), cols = heights[0].size(), longest = 0;
  for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
    int y = r + dy, x = c + dx;
    if (y < 0 || y == rows || x < 0 || x == cols) continue;
    if (heights[y][x] > heights[r][c]) {
      longest = max(longest, climb(heights, best, y, x));   //@ ask
    }
  }
  best[r][c] = longest + 1;                               //@ write
  return best[r][c];
}

int longestClimb(const vector<vector<int>>& heights) {
  int rows = heights.size(), cols = heights[0].size(), answer = 0;
  Grid best(rows, vector<int>(cols, 0));                  //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) answer = max(answer, climb(heights, best, r, c));
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'take-away-the-peaks',
      name: 'Take away the peaks, layer by layer',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every cell is taken away once, and then it tells its lower neighbours, four at most. No function calls itself, so a long climb does no harm.',
      idea: [
        'Begin at the end of the climbs. A cell without a higher neighbour is a peak, and from there the goat gets nowhere. These cells are the first layer.',
        'Take the first layer away. Now other cells have no higher neighbour any more, and they form the second layer. From each of them the climb goes on for exactly one more cell. Take them away too, and go on until the meadow is empty. The number of layers is the answer.',
        'To see quickly who is next, count the higher neighbours of each cell at the start. When a cell is taken away, each of its lower neighbours has one less. Whoever reaches 0 belongs to the next layer.',
      ],
      right: 'A cell in layer k was still there when layer k − 1 was taken, so one of its higher neighbours was in that layer and none in a later one. So its longest climb has exactly one cell more than the longest one from there, that is k. The last layer holds the starts of the longest climbs.',
      use: 'When climbs can be thousands of cells long, or when you want to know which cells are equally far from the end. The same order helps wherever things have to wait for others.',
      views: { heights: { type: 'grid', label: 'heights, faint = taken away' }, wait: { type: 'grid', label: 'higher neighbours left, L1 = in layer 1' } },
      *steps({ heights }) {
        const inLayer = heights.map((row) => row.map(() => 0)), wait = heights.map((row, r) => row.map((_, c) => higher(heights, [r, c]).length)), taken = []
        let layer = allOf(heights).filter(([r, c]) => !wait[r][c]), layers = 0
        const draw = (at, say, tone = {}, counts = {}, arrows = []) => ({ at, say, vars: { layers }, heights: { ...named(heights), tone: { gone: [...taken], ...tone }, arrows }, wait: { ...named(wait.map((row, r) => row.map((x, c) => (inLayer[r][c] ? `L${inLayer[r][c]}` : x)))), tone: { kept: [...taken], ...counts } } })
        yield draw('count', `Count the higher neighbours of each cell. ${layer.length === 1 ? 'One cell has' : `${layer.length} cells have`} none, ${layer.length === 1 ? 'it is a peak' : 'they are the peaks'}.`, { now: layer }, { now: layer })
        while (layer.length) {
          layers++
          const next = [], told = []
          yield draw('layer', `Layer ${layers}: ${layer.length === 1 ? 'this cell has' : `these ${layer.length} cells have`} no higher neighbour left. The longest climb from ${layer.length === 1 ? 'it' : 'each of them'} has ${cells(layers)}.`, { now: layer }, { now: layer })
          for (const p of layer) for (const q of around(heights, p, (a, b) => a < b)) { told.push([p, q]); if (!--wait[q[0]][q[1]]) next.push(q) }
          for (const [r, c] of layer) inLayer[r][c] = layers
          taken.push(...layer)
          if (told.length) yield draw('tell', `Take ${layer.length === 1 ? 'it' : 'them'} away. ${told.length === 1 ? 'The arrow' : 'Every arrow'} takes 1 from the count of a lower neighbour. ${next.length ? `${next.length === 1 ? 'One cell reaches' : `${next.length} cells reach`} 0 and ${next.length === 1 ? 'is' : 'are'} next.` : 'Nobody reaches 0.'}`, { pair: next }, { pair: next }, told)
          layer = next
        }
        const way = longest(heights)
        taken.length = 0
        yield draw('end', `The meadow is empty after ${layers === 1 ? 'one layer' : `${layers} layers`}, so the longest climb has ${cells(layers)}, one from each layer.`, { good: way }, { good: way }, arrowsOf(way))
        return layers
      },
      code: {
        python: `
def longest_climb(heights):
    rows, cols = len(heights), len(heights[0])

    def around(r, c):
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols:
                yield y, x

    wait = [[sum(heights[y][x] > heights[r][c] for y, x in around(r, c))   #@ count
             for c in range(cols)] for r in range(rows)]                   #@ count
    layer = [(r, c) for r in range(rows) for c in range(cols) if wait[r][c] == 0]
    layers = 0
    while layer:
        layers += 1                                       #@ layer
        following = []
        for r, c in layer:
            for y, x in around(r, c):
                if heights[y][x] < heights[r][c]:
                    wait[y][x] -= 1                       #@ tell
                    if wait[y][x] == 0:
                        following.append((y, x))          #@ tell
        layer = following
    return layers                                         #@ end
`,
        js: `
function longestClimb(heights) {
  const rows = heights.length, cols = heights[0].length;
  const around = (r, c) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
    .filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols);

  const wait = heights.map(() => Array(cols).fill(0));
  let layer = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [y, x] of around(r, c)) {
        if (heights[y][x] > heights[r][c]) wait[r][c]++;  //@ count
      }
      if (wait[r][c] === 0) layer.push([r, c]);           //@ count
    }
  }
  let layers = 0;
  while (layer.length > 0) {
    layers++;                                             //@ layer
    const next = [];
    for (const [r, c] of layer) {
      for (const [y, x] of around(r, c)) {
        if (heights[y][x] >= heights[r][c]) continue;
        wait[y][x]--;                                     //@ tell
        if (wait[y][x] === 0) next.push([y, x]);          //@ tell
      }
    }
    layer = next;
  }
  return layers;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int longestClimb(int[][] heights) {
    int rows = heights.length, cols = heights[0].length;
    int[][] wait = new int[rows][cols];
    List<int[]> layer = new ArrayList<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        for (int[] d : AROUND) {
          int y = r + d[0], x = c + d[1];
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          if (heights[y][x] > heights[r][c]) wait[r][c]++;   //@ count
        }
        if (wait[r][c] == 0) layer.add(new int[] {r, c});   //@ count
      }
    }
    int layers = 0;
    while (!layer.isEmpty()) {
      layers++;                                           //@ layer
      List<int[]> next = new ArrayList<>();
      for (int[] p : layer) {
        for (int[] d : AROUND) {
          int y = p[0] + d[0], x = p[1] + d[1];
          if (y < 0 || y == rows || x < 0 || x == cols) continue;
          if (heights[y][x] >= heights[p[0]][p[1]]) continue;
          wait[y][x]--;                                   //@ tell
          if (wait[y][x] == 0) next.add(new int[] {y, x});   //@ tell
        }
      }
      layer = next;
    }
    return layers;                                        //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int longestClimb(const vector<vector<int>>& heights) {
  int rows = heights.size(), cols = heights[0].size();
  const vector<pair<int, int>> around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  vector<vector<int>> wait(rows, vector<int>(cols, 0));
  vector<pair<int, int>> layer;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      for (auto [dy, dx] : around) {
        int y = r + dy, x = c + dx;
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (heights[y][x] > heights[r][c]) wait[r][c]++;  //@ count
      }
      if (wait[r][c] == 0) layer.push_back({r, c});       //@ count
    }
  }
  int layers = 0;
  while (!layer.empty()) {
    layers++;                                             //@ layer
    vector<pair<int, int>> next;
    for (auto [r, c] : layer) {
      for (auto [dy, dx] : around) {
        int y = r + dy, x = c + dx;
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (heights[y][x] >= heights[r][c]) continue;
        wait[y][x]--;                                     //@ tell
        if (wait[y][x] == 0) next.push_back({y, x});      //@ tell
      }
    }
    layer = next;
  }
  return layers;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always climbs to the lowest of the higher neighbours',
      js: `
function longestClimb(heights) {
  let best = 0;
  for (let r = 0; r < heights.length; r++) {
    for (let c = 0; c < heights[0].length; c++) {
      let at = [r, c], count = 1;
      for (;;) {
        const [a, b] = at;
        const on = [[a - 1, b], [a, b + 1], [a + 1, b], [a, b - 1]]
          .filter(([y, x]) => heights[y] && heights[y][x] > heights[a][b])
          .sort((p, q) => heights[p[0]][p[1]] - heights[q[0]][q[1]]);
        if (!on.length) break;
        at = on[0];
        count++;
      }
      best = Math.max(best, count);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Begins only in the lowest cell',
      js: `
function longestClimb(heights) {
  const low = Math.min(...heights.flat());
  const known = new Map();
  const climb = (r, c) => {
    const key = r + "," + c;
    if (known.has(key)) return known.get(key);
    let longest = 0;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (heights[y] && heights[y][x] > heights[r][c]) longest = Math.max(longest, climb(y, x));
    }
    known.set(key, longest + 1);
    return longest + 1;
  };
  let best = 0;
  heights.forEach((row, r) => row.forEach((x, c) => { if (x === low) best = Math.max(best, climb(r, c)); }));
  return best;
}
`,
    },
    {
      name: 'Lets the goat climb across a corner',
      js: `
function longestClimb(heights) {
  const known = heights.map((row) => row.map(() => 0));
  const climb = (r, c) => {
    if (known[r][c]) return known[r][c];
    let longest = 0;
    for (let y = r - 1; y <= r + 1; y++) {
      for (let x = c - 1; x <= c + 1; x++) {
        if (heights[y] && heights[y][x] > heights[r][c]) longest = Math.max(longest, climb(y, x));
      }
    }
    known[r][c] = longest + 1;
    return longest + 1;
  };
  let best = 0;
  heights.forEach((row, r) => row.forEach((_, c) => { best = Math.max(best, climb(r, c)); }));
  return best;
}
`,
    },
    {
      name: 'Counts level steps as climbing, each cell once',
      js: `
function longestClimb(heights) {
  const cells = heights.flatMap((row, r) => row.map((h, c) => [h, r, c])).sort((a, b) => b[0] - a[0]);
  const best = heights.map((row) => row.map(() => 0));
  for (const [h, r, c] of cells) {
    let longest = 0;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (heights[y] && heights[y][x] >= h) longest = Math.max(longest, best[y][x]);
    }
    best[r][c] = longest + 1;
  }
  return Math.max(...best.flat());
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the smallest step', text: 'Climbing slowly sounds as if it saved height for later. But the nearest height may be a dead end. Only the numbers of the neighbours tell which way is the longest.', wrong: 'Always climbs to the lowest of the higher neighbours', shows: { heights: [[1, 5, 6, 7], [2, 0, 0, 0]] } },
    { title: 'Beginning at the bottom of the meadow', text: 'The lowest cell can be walled in by high ones. A longer climb may begin somewhere else, at a higher cell.', wrong: 'Begins only in the lowest cell', shows: { heights: [[0, 9, 2, 3, 4]] } },
    { title: 'Counting level ground', text: 'The next cell has to be really higher. With `>=` two equal neighbours would lead to each other, and a search that calls itself would never end.', wrong: 'Counts level steps as climbing, each cell once', shows: { heights: [[7, 7], [7, 7]] } },
    { title: 'Climbing across corners', text: 'Only cells that share a side are neighbours. There are four of them, not eight.', wrong: 'Lets the goat climb across a corner', shows: { heights: [[1, 0], [0, 2]] } },
    { title: 'Counting steps in place of cells', text: 'A climb over six cells has five steps. Here the cells are asked for, so a goat that cannot climb at all has 1 and not 0.' },
  ],
  questions: [
    { q: 'Why is there no need to mark the cells of the current climb?', a: 'Because every step leads higher. A cell the goat has left is lower than the one it stands on, so it can never be the next one. In a maze without heights such marks are needed.' },
    { q: 'What has this to do with graphs without circles?', a: 'Draw an arrow from each cell to its higher neighbours. No arrows can run in a circle. Then the longest way is easy to find, while in a graph with circles nobody knows a fast way to do it.' },
    { q: 'Can I sort the cells by height?', a: 'Yes. Go through them from the highest to the lowest and give each one 1 plus the largest number of its higher neighbours. These are always done before. Sorting adds a factor of log(r · c), but the code is short.' },
    { q: 'How do I get the climb itself?', a: 'With the numbers of the second way: begin at a cell with the largest number and always go to a higher neighbour whose number is smaller by exactly 1.' },
    { q: 'What changes if the goat may also stay on level ground?', a: 'A lot. Then it could walk around on a terrace, so you would have to forbid visiting a cell twice. That is a much harder question, and no fast way is known for it.' },
  ],
  related: ['longest-way-through-arrows', 'longest-increasing-subsequence', 'water-that-reaches-both-coasts', 'way-with-the-lowest-highest-step'],
}
