const place = ([r, c]) => `(${r}, ${c})`
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const size = (h) => [h.length, h[0].length]
const cells = (h) => h.flatMap((row, r) => row.map((_, c) => [r, c]))
const same = ([a, b], [c, d]) => a === c && b === d
const beside = (h, [r, c]) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([y, x]) => y >= 0 && y < h.length && x >= 0 && x < h[0].length)
const step = (h, [r, c], [y, x]) => Math.abs(h[r][c] - h[y][x])
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const goalOf = (h) => [h.length - 1, h[0].length - 1]
const table = (rows, tone = {}, arrows = []) => ({ rows, top: rows[0].map((_, c) => c), left: rows.map((_, r) => r), tone, arrows })
// All slabs that can be reached with steps up to the limit, ring by ring, and from where each was entered
const flood = (h, limit) => {
  const from = h.map((row) => row.map(() => null)), rings = [[[0, 0]]], seen = [[0, 0]]
  while (rings.at(-1).length) {
    const ring = []
    for (const a of rings.at(-1)) for (const b of beside(h, a)) if (step(h, a, b) <= limit && !seen.some((x) => same(x, b))) { from[b[0]][b[1]] = a; seen.push(b); ring.push(b) }
    rings.push(ring)
  }
  return { rings: rings.slice(0, -1), seen, from, there: seen.some((x) => same(x, goalOf(h))) }
}
const wayBack = (from, to) => { const way = [to]; while (from[way[0][0]][way[0][1]]) way.unshift(from[way[0][0]][way[0][1]]); return way }

export default {
  rank: 307,
  title: 'Way with the smallest largest step',
  known: ['minimax path', 'bottleneck shortest path', "Dijkstra's algorithm"],
  also: ['path with minimum effort', 'minimize the maximum step', 'smallest largest edge on a path'],
  level: 'medium',
  sections: ['binary-search', 'matrices'],
  tags: ['shortest path', 'heap', 'binary search', 'matrix', 'graph'],
  topics: ['dijkstra-bellman', 'searching', 'heaps', 'dsu'],
  about: 'A delivery robot crosses a yard of uneven stone slabs. How high must it be able to climb to get to the door?',

  task: [
    'A yard is laid with stone slabs in rows and columns. `heights[r][c]` is the height of the slab in row `r` and column `c`, in centimetres. A delivery robot drives from slab to slab, up, down, left or right. Between two slabs there is a step as high as the difference of their heights, and going down is as hard for the robot as going up.',
    'The robot starts on the slab at the top left and has to get to the slab at the bottom right. Each model can only take steps up to a certain height, its limit. Return the smallest limit with which there is a way. In other words: choose the way so that its highest step is as low as possible, and return this step. How long the way is does not matter.',
  ],
  call: {
    name: 'smallestLimit',
    takes: { heights: { type: 'int[][]', label: 'Heights of the slabs in cm', min: 0, max: 1000, least: 1, upTo: 100, most: 5 } },
    gives: 'int',
    valid({ heights }) {
      if (!heights[0].length || heights.some((row) => row.length !== heights[0].length)) return 'All rows need the same number of slabs, at least one.'
      if (heights[0].length > 100) return 'At most 100 slabs in a row.'
    },
  },
  examples: [
    { in: { heights: [[2, 6, 6, 5], [4, 8, 5, 4], [4, 6, 1, 2]] }, out: 2, why: 'The winding way 2, 4, 4, 6, 8, 6, 6, 5, 4, 2 has no step above 2. Every shorter way has one of at least 3.' },
    { in: { heights: [[1, 4, 9], [3, 7, 5]] }, out: 3, why: 'Over 1, 4, 7, 5 the highest step is 3. Over 1, 3, 7, 5 it is 4.' },
    { in: { heights: [[7]] }, out: 0, why: 'The robot is there already, so it needs no step at all.' },
  ],
  limits: [
    { is: '1 to 100 rows and columns', so: 'Up to 10,000 slabs. The number of different ways across them has thousands of digits, so nobody can try them all.' },
    { is: 'Heights from 0 to 1,000 cm', so: 'The answer lies between 0 and 1,000 as well. That is little enough to search for the answer itself.' },
  ],
  hints: [
    'Suppose somebody tells you the limit. How do you find out whether a robot with this limit gets to the door?',
    'If 5 is enough, then 6 is enough as well. So you don’t have to try every limit one by one.',
    'Or write at each slab the smallest limit with which the robot can get there. The slab with the smallest number among those not finished cannot be improved any more. Why?',
  ],
  asks: {
    views: { slabs: { type: 'grid', label: 'height of each slab' } },
    *steps({ heights: h }) {
      const draw = (say, way = [], look = 'pair', vars = {}) => ({ say, vars, slabs: table(h, { kept: [[0, 0], goalOf(h)].filter((x) => !way.some((y) => same(x, y))), [look]: way }, pairs(way)) })
      yield draw('The robot stands at the top left and wants to get to the bottom right. Wanted is the smallest step height that it must be able to take.')
      yield draw('The steps are the differences: from 2 to the right it is 4 up to the 6, from 2 down it is only 2 up to the 4.', [[0, 0], [1, 0]])
      yield draw('A short way: 2, 4, 4, 6, 1, 2. But from 6 down to 1 the step is 5. A robot for this way must manage 5.', [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3]], 'bad', { highest: 5 })
      yield draw('Straight to the right: 2, 6, 6, 5, 4, 2. Here the first step is the highest, 4.', [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]], 'bad', { highest: 4 })
      yield draw('The long way around: 2, 4, 4, 6, 8, 6, 6, 5, 4, 2. No step is higher than 2.', [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]], 'good', { highest: 2 })
      yield draw('Less than 2 is not possible, because already the first step has at least 2. So the answer is 2.', [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]], 'good', { highest: 2 })
    },
  },
  cases: [
    { name: 'All slabs equally high', in: { heights: [[5, 5, 5], [5, 5, 5]] } },
    { name: 'A single row', in: { heights: [[3, 9, 8, 1, 2]] } },
    { name: 'Two slabs', in: { heights: [[0], [1000]] } },
    { name: 'A staircase of many small steps', in: { heights: [[1, 2, 3], [6, 5, 4], [7, 8, 9]] } },
    { name: 'Many small steps or a single high one', in: { heights: [[0, 3, 6, 9], [4, 9, 9, 12], [4, 4, 8, 15]] } },
    { name: 'The way has to go up and left', in: { heights: [[1, 9, 5, 5, 5], [1, 9, 5, 9, 5], [1, 1, 3, 9, 5], [9, 9, 9, 9, 6]] } },
    { name: 'The last step is the highest', in: { heights: [[1, 1, 1], [1, 1, 1], [1, 1, 8]] } },
    { name: 'Many slabs waiting at the same time', in: { heights: [[6, 1, 9, 9, 5], [2, 4, 2, 0, 8], [1, 1, 1, 8, 8], [8, 3, 5, 4, 8]] } },
    { name: 'A low first step into a trap', in: { heights: [[5, 5, 5], [7, 9, 1], [8, 8, 9]] } },
  ],
  large: [30, 100],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 4), top = n ? 1000 : 12
    return { heights: r.list(rows, () => r.list(cols, () => r.int(0, top))) }
  },
  // Nearly flat, so that every limit from 1 on opens the whole yard, and only the door itself stands at 1,000
  worst: (n) => ({ heights: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === n - 1 && c === n - 1 ? 1000 : (r + c) % 2))) }),

  approaches: [
    {
      id: 'raise-the-limit',
      name: 'Try one limit after the other',
      time: 'O(H · r · c)', space: 'O(r · c)', growth: false,
      cost: 'H is the greatest height, r and c are the numbers of rows and columns. For each of up to H limits the robot may drive over the whole yard anew.',
      idea: [
        'Take the weakest robot first, the one with limit 0. Let it drive wherever it can: from the first slab to all neighbours whose step is low enough, from those on to their neighbours, until nothing new is added. This is called a flood, because it spreads like water.',
        'If the door is among the slabs it has reached, the limit is the answer. If not, take a robot whose limit is one higher and start again.',
      ],
      right: 'A flood with a limit reaches exactly the slabs to which there is a way without a higher step. As the limits are tried from small to large, the first one that gets to the door is the smallest.',
      use: 'When heights are small whole numbers. With heights in millimetres or with decimals there would be far too many limits to try.',
      views: { slabs: { type: 'grid', label: 'heights, violet: the robot can get here' } },
      *steps({ heights: h }) {
        const goal = goalOf(h)
        yield { at: 'begin', say: 'Wanted is the smallest step height that is enough to get to the bottom right. Begin with a robot that cannot take any step, limit 0.', vars: { limit: 0 }, slabs: table(h, { now: [[0, 0]], kept: [goal].filter((x) => !same(x, [0, 0])) }) }
        for (let limit = 0; ; limit++) {
          const { rings, seen, from, there } = flood(h, limit), need = Math.min(...seen.flatMap((a) => beside(h, a).map((b) => step(h, a, b)).filter((s) => s > limit)))
          const long = rings.length > 3 && limit < 12
          if (long) {
            const before = []
            for (const [i, ring] of rings.entries()) {
              if (i && i < 14) yield { at: 'spread', say: `Limit ${limit}: from there on to ${list(ring.slice(0, 4).map(place))}${ring.length > 4 ? ' and others' : ''}. ${ring.length > 1 ? 'These steps are' : `The step is ${step(h, from[ring[0][0]][ring[0][1]], ring[0])},`} low enough.`, vars: { limit }, slabs: table(h, { kept: [...before], now: ring }, ring.map((b) => [from[b[0]][b[1]], b])) }
              before.push(...ring)
            }
          }
          if (there) {
            const way = wayBack(from, goal)
            yield { at: 'found', say: `With limit ${limit} the robot gets to the door${limit ? `, and with ${limit - 1} it did not` : ''}. So ${limit} is the smallest one.`, vars: { limit }, slabs: table(h, { kept: seen, good: way }, pairs(way)) }
            return limit
          }
          if (limit < 12) yield { at: 'higher', say: `Limit ${limit}: the robot ${seen.length > 1 ? `gets to ${seen.length} slabs and no further` : 'cannot leave the first slab'}. The lowest step that stops it is ${need}. Take the next stronger one.`, vars: { limit }, slabs: table(h, { kept: seen }) }
        }
      },
      code: {
        python: `
def smallest_limit(heights):
    rows, cols = len(heights), len(heights[0])

    def gets_there(limit):
        seen = [[False] * cols for _ in range(rows)]
        seen[0][0] = True
        waiting = [(0, 0)]
        for r, c in waiting:
            for y, x in ((r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1)):
                if 0 <= y < rows and 0 <= x < cols and not seen[y][x]:
                    if abs(heights[y][x] - heights[r][c]) <= limit:   #@ spread
                        seen[y][x] = True                             #@ spread
                        waiting.append((y, x))                        #@ spread
        return seen[-1][-1]

    limit = 0                                                         #@ begin
    while not gets_there(limit):                                      #@ higher
        limit += 1                                                    #@ higher
    return limit                                                      #@ found
`,
        js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length;

  function getsThere(limit) {
    const seen = heights.map(() => Array(cols).fill(false));
    seen[0][0] = true;
    const waiting = [[0, 0]];
    for (const [r, c] of waiting) {
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
        if (Math.abs(heights[y][x] - heights[r][c]) <= limit) {       //@ spread
          seen[y][x] = true;                                          //@ spread
          waiting.push([y, x]);                                       //@ spread
        }
      }
    }
    return seen[rows - 1][cols - 1];
  }

  let limit = 0;                                                      //@ begin
  while (!getsThere(limit)) limit++;                                  //@ higher
  return limit;                                                       //@ found
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean getsThere(int[][] heights, int limit) {
    int rows = heights.length, cols = heights[0].length;
    boolean[][] seen = new boolean[rows][cols];
    seen[0][0] = true;
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.add(new int[] {0, 0});
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    while (!waiting.isEmpty()) {
      int[] slab = waiting.poll();
      for (int[] move : around) {
        int y = slab[0] + move[0], x = slab[1] + move[1];
        if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
        if (Math.abs(heights[y][x] - heights[slab[0]][slab[1]]) <= limit) {   //@ spread
          seen[y][x] = true;                                                  //@ spread
          waiting.add(new int[] {y, x});                                      //@ spread
        }
      }
    }
    return seen[rows - 1][cols - 1];
  }

  static int smallestLimit(int[][] heights) {
    int limit = 0;                                                    //@ begin
    while (!getsThere(heights, limit)) limit++;                       //@ higher
    return limit;                                                     //@ found
  }
}
`,
        cpp: `
#include <cstdlib>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

bool getsThere(const vector<vector<int>>& heights, int limit) {
  int rows = heights.size(), cols = heights[0].size();
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  seen[0][0] = true;
  queue<pair<int, int>> waiting;
  waiting.push({0, 0});
  int around[4][2] = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  while (!waiting.empty()) {
    auto [r, c] = waiting.front();
    waiting.pop();
    for (auto& move : around) {
      int y = r + move[0], x = c + move[1];
      if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
      if (abs(heights[y][x] - heights[r][c]) <= limit) {              //@ spread
        seen[y][x] = true;                                            //@ spread
        waiting.push({y, x});                                         //@ spread
      }
    }
  }
  return seen[rows - 1][cols - 1];
}

int smallestLimit(const vector<vector<int>>& heights) {
  int limit = 0;                                                      //@ begin
  while (!getsThere(heights, limit)) limit++;                         //@ higher
  return limit;                                                       //@ found
}
`,
      },
    },
    {
      id: 'halve-the-limits',
      name: 'Halve the possible limits',
      time: 'O(r · c · log H)', space: 'O(r · c)', growth: false,
      cost: 'For heights up to 1,000 ten robots are enough, because each trial halves the limits that are left. Each trial drives over the yard once.',
      idea: [
        'A stronger robot gets everywhere a weaker one gets. So the limits fall into two parts: first those that are not enough, then those that are. Wanted is the border between the two.',
        'Try the limit in the middle. If the robot gets to the door, the answer is this limit or a smaller one. If not, it is a larger one. Either way half of the limits need no trial any more.',
      ],
      right: '`low` is never above the answer: it only moves past a limit that has failed, and then all smaller ones fail too. `high` is always enough. When both are the same, this is the smallest limit that is enough.',
      use: 'A pattern worth knowing: whenever a yes or no question about a number is quickly answered and flips only once, halve the numbers.',
      views: { limits: { type: 'line', label: 'limits that are still possible' }, slabs: { type: 'grid', label: 'heights, violet: the robot can get here' } },
      *steps({ heights: h }) {
        const all = h.flat(), goal = goalOf(h)
        let low = 0, high = Math.max(...all) - Math.min(...all), last = null
        const draw = (at, say, tone = {}, arrows = [], mid) => ({ at, say, vars: { low, high, ...(mid === undefined ? {} : { middle: mid }) }, limits: { from: 0, to: Math.max(1, last ?? high), span: { possible: [low, high] }, ...(mid === undefined ? {} : { at: { middle: mid } }) }, slabs: table(h, tone, arrows) })
        last = high
        yield draw('begin', `Wanted is the smallest limit that is enough. The lowest slab has ${Math.min(...all)}, the highest ${Math.max(...all)}: no step is above ${high}, so ${high} is always enough.`, { now: [[0, 0]], kept: [goal].filter((x) => !same(x, [0, 0])) })
        while (low < high) {
          const middle = Math.floor((low + high) / 2), { seen, from, there } = flood(h, middle), way = there ? wayBack(from, goal) : []
          const [a, b] = [low, high]
          yield draw('try', `Between ${low} and ${high} the middle is ${middle}. Send a robot with this limit over the yard: it gets to ${seen.length === 1 ? 'the first slab only' : `${seen.length} slabs`}, ${there ? 'and the door is among them' : 'but not to the door'}.`, { kept: seen, good: way }, pairs(way), middle)
          if (there) high = middle
          else low = middle + 1
          yield draw(there ? 'enough' : 'more', there ? `${middle} is enough. Then ${b > middle + 1 ? `${middle + 1} to ${b} are` : `${b} is`} enough too, but not wanted. Only ${low === high ? `${low} is` : `${low} to ${high} are`} left.` : `${middle} is not enough. Then nothing smaller is either, so ${a === middle ? `${middle} goes` : `${a} to ${middle} go`}. ${low === high ? `Only ${low} is` : `Only ${low} to ${high} are`} left.`, { kept: seen }, [])
        }
        const { from } = flood(h, low), way = wayBack(from, goal)
        yield draw('found', `Only ${low} is left: it is enough, and everything below is not. This is a way for this robot.`, { good: way }, pairs(way))
        return low
      },
      code: {
        python: `
def smallest_limit(heights):
    rows, cols = len(heights), len(heights[0])

    def gets_there(limit):
        seen = [[False] * cols for _ in range(rows)]
        seen[0][0] = True
        waiting = [(0, 0)]
        for r, c in waiting:
            for y, x in ((r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1)):
                if 0 <= y < rows and 0 <= x < cols and not seen[y][x]:
                    if abs(heights[y][x] - heights[r][c]) <= limit:
                        seen[y][x] = True
                        waiting.append((y, x))
        return seen[-1][-1]

    low = 0                                                           #@ begin
    high = max(map(max, heights)) - min(map(min, heights))            #@ begin
    while low < high:
        middle = (low + high) // 2                                    #@ try
        if gets_there(middle):                                        #@ try
            high = middle                                             #@ enough
        else:
            low = middle + 1                                          #@ more
    return low                                                        #@ found
`,
        js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length;

  function getsThere(limit) {
    const seen = heights.map(() => Array(cols).fill(false));
    seen[0][0] = true;
    const waiting = [[0, 0]];
    for (const [r, c] of waiting) {
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
        if (Math.abs(heights[y][x] - heights[r][c]) <= limit) {
          seen[y][x] = true;
          waiting.push([y, x]);
        }
      }
    }
    return seen[rows - 1][cols - 1];
  }

  const all = heights.flat();
  let low = 0;                                                        //@ begin
  let high = Math.max(...all) - Math.min(...all);                     //@ begin
  while (low < high) {
    const middle = Math.floor((low + high) / 2);                      //@ try
    if (getsThere(middle)) high = middle;                             //@ try enough
    else low = middle + 1;                                            //@ more
  }
  return low;                                                         //@ found
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean getsThere(int[][] heights, int limit) {
    int rows = heights.length, cols = heights[0].length;
    boolean[][] seen = new boolean[rows][cols];
    seen[0][0] = true;
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.add(new int[] {0, 0});
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    while (!waiting.isEmpty()) {
      int[] slab = waiting.poll();
      for (int[] move : around) {
        int y = slab[0] + move[0], x = slab[1] + move[1];
        if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
        if (Math.abs(heights[y][x] - heights[slab[0]][slab[1]]) <= limit) {
          seen[y][x] = true;
          waiting.add(new int[] {y, x});
        }
      }
    }
    return seen[rows - 1][cols - 1];
  }

  static int smallestLimit(int[][] heights) {
    int lowest = 1000, highest = 0;
    for (int[] row : heights) {
      for (int height : row) {
        lowest = Math.min(lowest, height);
        highest = Math.max(highest, height);
      }
    }
    int low = 0;                                                      //@ begin
    int high = highest - lowest;                                      //@ begin
    while (low < high) {
      int middle = (low + high) / 2;                                  //@ try
      if (getsThere(heights, middle)) high = middle;                  //@ try enough
      else low = middle + 1;                                          //@ more
    }
    return low;                                                       //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

bool getsThere(const vector<vector<int>>& heights, int limit) {
  int rows = heights.size(), cols = heights[0].size();
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  seen[0][0] = true;
  queue<pair<int, int>> waiting;
  waiting.push({0, 0});
  int around[4][2] = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  while (!waiting.empty()) {
    auto [r, c] = waiting.front();
    waiting.pop();
    for (auto& move : around) {
      int y = r + move[0], x = c + move[1];
      if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
      if (abs(heights[y][x] - heights[r][c]) <= limit) {
        seen[y][x] = true;
        waiting.push({y, x});
      }
    }
  }
  return seen[rows - 1][cols - 1];
}

int smallestLimit(const vector<vector<int>>& heights) {
  int lowest = 1000, highest = 0;
  for (const auto& row : heights) {
    for (int height : row) {
      lowest = min(lowest, height);
      highest = max(highest, height);
    }
  }
  int low = 0;                                                        //@ begin
  int high = highest - lowest;                                        //@ begin
  while (low < high) {
    int middle = (low + high) / 2;                                    //@ try
    if (getsThere(heights, middle)) high = middle;                    //@ try enough
    else low = middle + 1;                                            //@ more
  }
  return low;                                                         //@ found
}
`,
      },
    },
    {
      id: 'lowest-first',
      name: 'Always go on from the lowest limit',
      time: 'O(r · c · log(r · c))', space: 'O(r · c)', growth: false,
      cost: 'Each slab is finished once and looks at up to four neighbours, so at most 4 · r · c entries go into the heap. Each one costs a logarithm.',
      idea: [
        'Write a number at each slab: the smallest limit with which the robot can get there, as far as is known. Along a way this number is the highest step so far. The first slab gets 0.',
        'Keep all slabs with a number that are not finished in a heap, which gives out the smallest one first. Take it out. For each neighbour, compare the step to it with the number of this slab: the larger of the two is the limit that is needed to get there on this way. If that is less than what is written there, write it down.',
        'As soon as the door comes out of the heap, its number is the answer.',
      ],
      right: [
        'The number that comes out is final. Think of any other way to this slab: somewhere it leaves the finished slabs and enters one that is still waiting. There it needs at least the smallest waiting number already, and on the rest of the way the highest step can only grow. So no other way is better, and the slab never has to be looked at again.',
      ],
      use: 'One pass, and it works for heights of any kind. It is the well known search for shortest ways: where that one adds up lengths, here the larger number counts.',
      views: { slabs: { type: 'grid', label: 'heights' }, best: { type: 'grid', label: 'smallest limit to get here, as known so far' }, waiting: { type: 'heap', label: 'heap: limit, and the slab' } },
      *steps({ heights: h }) {
        const [rows, cols] = size(h), goal = goalOf(h), best = h.map((row) => row.map(() => Infinity)), from = h.map((row) => row.map(() => null)), heap = [], done = []
        const less = (a, b) => a[0] - b[0]
        const push = (x) => { heap.push(x); for (let i = heap.length - 1; i && less(heap[i], heap[(i - 1) >> 1]) < 0; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]] }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k + 1 < heap.length && less(heap[k + 1], heap[k]) < 0) k++; if (k >= heap.length || less(heap[k], heap[i]) >= 0) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k } } return top }
        const draw = (at, say, now, fresh = [], way = []) => {
          const tone = way.length ? { good: way } : { good: done.filter((x) => !same(x, now)), now: [now], pair: fresh }, arrows = way.length ? pairs(way) : fresh.map((b) => [now, b])
          return { at, say, vars: way.length || at === 'begin' ? {} : { limit: best[now[0]][now[1]] }, slabs: table(h, tone, arrows), best: table(best.map((row) => row.map((x) => (x === Infinity ? '' : x))), tone), waiting: { cells: heap.map(([k, r, c]) => `${k}: ${r},${c}`), tone: { pair: heap.map((_, i) => i).filter((i) => fresh.some((x) => same(x, heap[i].slice(1)))) } } }
        }
        best[0][0] = 0
        push([0, 0, 0])
        yield draw('begin', 'Wanted is the smallest limit for the bottom right. Write at each slab the smallest limit known to get there: 0 for the first one, it takes no step.', [0, 0])
        while (heap.length) {
          const [limit, r, c] = pop(), here = [r, c]
          if (limit > best[r][c]) { yield draw('old', `Out comes ${place(here)} with ${limit}. That is an old entry, ${best[r][c]} is written there by now. Skip it.`, here); continue }
          if (r === rows - 1 && c === cols - 1) {
            const way = wayBack(from, goal)
            yield draw('found', `Out comes the door with ${limit}. All that is still waiting needs ${limit} or more, so there is no better way. The answer is ${limit}.`, here, [], way)
            return limit
          }
          const fresh = []
          for (const next of beside(h, here)) {
            const need = Math.max(limit, step(h, here, next))
            if (need >= best[next[0]][next[1]]) continue
            best[next[0]][next[1]] = need
            from[next[0]][next[1]] = here
            push([need, ...next])
            fresh.push(next)
          }
          const one = fresh[0]
          yield draw('take', `Out comes ${place(here)} with ${limit}, the smallest one waiting: final, as any other way here needs ${limit} or more. ${fresh.length === 1 ? `The step to ${place(one)} is ${step(h, here, one)}: ${step(h, here, one) > limit ? 'that is more, so write it there' : `write ${limit} there`}.` : fresh.length ? `The larger of ${limit} and the step: ${list(fresh.map((x) => `${best[x[0]][x[1]]} at ${place(x)}`))}.` : 'Nothing gets better from it.'}`, here, fresh)
          done.push(here)
        }
      },
      code: {
        python: `
import heapq

def smallest_limit(heights):
    rows, cols = len(heights), len(heights[0])
    best = [[float("inf")] * cols for _ in range(rows)]
    best[0][0] = 0                                                    #@ begin
    waiting = [(0, 0, 0)]                                             #@ begin
    while True:
        limit, r, c = heapq.heappop(waiting)                          #@ take
        if (r, c) == (rows - 1, cols - 1):                            #@ found
            return limit                                              #@ found
        if limit > best[r][c]:                                        #@ old
            continue                                                  #@ old
        for y, x in ((r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols:
                need = max(limit, abs(heights[y][x] - heights[r][c])) #@ take
                if need < best[y][x]:                                 #@ take
                    best[y][x] = need                                 #@ take
                    heapq.heappush(waiting, (need, y, x))             #@ take
`,
        js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length;
  const best = heights.map(() => Array(cols).fill(Infinity));
  best[0][0] = 0;                                                     //@ begin
  const waiting = [[0, 0, 0]];                                        //@ begin
  while (true) {
    const [limit, r, c] = takeSmallest(waiting);                      //@ take
    if (r === rows - 1 && c === cols - 1) return limit;               //@ found
    if (limit > best[r][c]) continue;                                 //@ old
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      const need = Math.max(limit, Math.abs(heights[y][x] - heights[r][c])); //@ take
      if (need < best[y][x]) {                                        //@ take
        best[y][x] = need;                                            //@ take
        add(waiting, [need, y, x]);                                   //@ take
      }
    }
  }
}

// JavaScript has no heap of its own, so here is a small one.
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
  static int smallestLimit(int[][] heights) {
    int rows = heights.length, cols = heights[0].length;
    int[][] best = new int[rows][cols];
    for (int[] row : best) Arrays.fill(row, Integer.MAX_VALUE);
    best[0][0] = 0;                                                   //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((p, q) -> p[0] - q[0]);
    waiting.add(new int[] {0, 0, 0});                                 //@ begin
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    while (true) {
      int[] next = waiting.poll();                                    //@ take
      int limit = next[0], r = next[1], c = next[2];                  //@ take
      if (r == rows - 1 && c == cols - 1) return limit;               //@ found
      if (limit > best[r][c]) continue;                               //@ old
      for (int[] move : around) {
        int y = r + move[0], x = c + move[1];
        if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
        int need = Math.max(limit, Math.abs(heights[y][x] - heights[r][c]));  //@ take
        if (need < best[y][x]) {                                      //@ take
          best[y][x] = need;                                          //@ take
          waiting.add(new int[] {need, y, x});                        //@ take
        }
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int smallestLimit(const vector<vector<int>>& heights) {
  int rows = heights.size(), cols = heights[0].size();
  vector<vector<int>> best(rows, vector<int>(cols, INT_MAX));
  best[0][0] = 0;                                                     //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> waiting;
  waiting.push({0, 0, 0});                                            //@ begin
  int around[4][2] = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  while (true) {
    auto [limit, r, c] = waiting.top();                               //@ take
    waiting.pop();                                                    //@ take
    if (r == rows - 1 && c == cols - 1) return limit;                 //@ found
    if (limit > best[r][c]) continue;                                 //@ old
    for (auto& move : around) {
      int y = r + move[0], x = c + move[1];
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      int need = max(limit, abs(heights[y][x] - heights[r][c]));      //@ take
      if (need < best[y][x]) {                                        //@ take
        best[y][x] = need;                                            //@ take
        waiting.push({need, y, x});                                   //@ take
      }
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for the smallest sum of all steps',
      js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length;
  const best = heights.map(() => Array(cols).fill(null));
  best[0][0] = [0, 0];
  const waiting = [[0, 0, 0, 0]];
  while (waiting.length) {
    waiting.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const [sum, high, r, c] = waiting.pop();
    if (r === rows - 1 && c === cols - 1) return high;
    if (sum > best[r][c][0]) continue;
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      const step = Math.abs(heights[y][x] - heights[r][c]);
      if (best[y][x] && best[y][x][0] <= sum + step) continue;
      best[y][x] = [sum + step, Math.max(high, step)];
      waiting.push([sum + step, Math.max(high, step), y, x]);
    }
  }
}
`,
    },
    {
      name: 'Only drives to the right and down',
      js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length, best = heights.map(() => Array(cols).fill(Infinity));
  best[0][0] = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r) best[r][c] = Math.min(best[r][c], Math.max(best[r - 1][c], Math.abs(heights[r][c] - heights[r - 1][c])));
    if (c) best[r][c] = Math.min(best[r][c], Math.max(best[r][c - 1], Math.abs(heights[r][c] - heights[r][c - 1])));
  }
  return best[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Always takes the lowest step next to it',
      js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length, seen = heights.map(() => Array(cols).fill(false));
  let r = 0, c = 0, highest = 0;
  while (r !== rows - 1 || c !== cols - 1) {
    seen[r][c] = true;
    let to = null, low = Infinity;
    for (const [y, x] of [[r, c + 1], [r + 1, c], [r - 1, c], [r, c - 1]]) {
      if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
      const step = Math.abs(heights[y][x] - heights[r][c]);
      if (step < low) { low = step; to = [y, x]; }
    }
    if (!to) return highest;
    highest = Math.max(highest, low);
    [r, c] = to;
  }
  return highest;
}
`,
    },
    {
      name: 'Counts only the steps up',
      js: `
function smallestLimit(heights) {
  const rows = heights.length, cols = heights[0].length;
  const there = (limit) => {
    const seen = heights.map(() => Array(cols).fill(false)), waiting = [[0, 0]];
    seen[0][0] = true;
    for (const [r, c] of waiting) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x] || heights[y][x] - heights[r][c] > limit) continue;
      seen[y][x] = true;
      waiting.push([y, x]);
    }
    return seen[rows - 1][cols - 1];
  };
  let low = 0, high = 1000;
  while (low < high) { const m = (low + high) >> 1; if (there(m)) high = m; else low = m + 1; }
  return low;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the steps up', text: 'The way with the smallest sum may have one high step in it, and the robot fails there. In this yard 1, 4, 4, 4, 4 has the sum 3 with a step of 3. The way over 3, 5 and 3 has the sum 7, but no step above 2.', wrong: 'Looks for the smallest sum of all steps', shows: { heights: [[1, 4, 4], [3, 9, 4], [5, 3, 4]] } },
    { title: 'Forgetting the ways back', text: 'The door is at the bottom right, but the best way may lead up or to the left for a while. So filling a table row by row is not enough.', wrong: 'Only drives to the right and down', shows: { heights: [[1, 9, 5, 5, 5], [1, 9, 4, 9, 5], [2, 3, 3, 9, 6]] } },
    { title: 'Following the lowest step', text: 'The lowest step may lead into a corner from which only a high one leads out. The search has to be able to go on from any slab it knows, not only from the last one.', wrong: 'Always takes the lowest step next to it', shows: { heights: [[5, 5, 9], [6, 9, 9], [7, 8, 9]] } },
    { title: 'Leaving the minus sign in', text: 'Going down counts as well, so take the difference without its sign. Otherwise the robot falls down a wall of any height for nothing.', wrong: 'Counts only the steps up', shows: { heights: [[9, 1]] } },
  ],
  questions: [
    { q: 'What is different from an ordinary shortest way?', a: 'Only how two numbers are joined. For a length the next road is added, here the larger of the two is taken. The argument for “the smallest waiting number is final” needs just one thing: a number never gets smaller along a way. That holds for both.' },
    { q: 'Can union-find do it as well?', a: 'Yes. Sort all steps between neighbours from low to high and join the slabs at both ends into groups, lowest step first. The step that brings the first and the last slab into the same group is the answer.' },
    { q: 'Which of the two fast solutions should I take?', a: 'Both are fast enough. Halving is easier to write when the answer is a whole number with a known largest value. The heap needs no such bounds and shows the way itself if you write down where each number came from.' },
    { q: 'Why is a greedy choice right here, although following the lowest step is wrong?', a: 'The wrong one only looks at the slab where the robot stands. The heap compares all slabs that can be entered next, wherever they are, together with the highest step on the way to them.' },
    { q: 'Would the answer change if the robot started at the door?', a: 'No. Up and down count the same, so each way has the same highest step in both directions.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'minutes-until-all-are-reached', 'fill-an-area-with-colour', 'cheapest-network-that-connects-all'],
}
