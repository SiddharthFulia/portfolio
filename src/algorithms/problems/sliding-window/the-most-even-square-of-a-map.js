const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (r, c, h, w = h) => range(r, r + h).flatMap((i) => range(c, c + w).map((j) => [i, j]))
const fieldsOf = (heights, r, c, k) => block(r, c, k).map(([i, j]) => heights[i][j])
const spots = (heights, k) => block(0, 0, heights.length - k + 1, heights[0].length - k + 1)
const named = (grid) => ({ rows: grid, top: (grid[0] ?? []).map((_, c) => c), left: grid.map((_, r) => r) })
const empty = (heights, rows, cols) => range(0, rows).map(() => Array(cols).fill(''))
const listed = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const rowsOf = (r, k) => (k === 1 ? `Row ${r}` : `Rows ${r} to ${r + k - 1}`)
const colsOf = (c, k) => (k === 1 ? `column ${c}` : `columns ${c} to ${c + k - 1}`)
// For each square of k by k: one number of its fields
const squares = (heights, k, pick) => range(0, heights.length - k + 1).map((r) => range(0, heights[0].length - k + 1).map((c) => pick(...fieldsOf(heights, r, c, k))))
// For each k neighbours of a row: one number
const strips = (heights, k, pick) => heights.map((row) => range(0, row.length - k + 1).map((c) => pick(...row.slice(c, c + k))))
// Hills that rise and fall slowly, with small bumps
const hills = (r, rows, cols) => { const a = r.int(60, 110), b = r.int(60, 110); return range(0, rows).map((i) => range(0, cols).map((j) => Math.round(4400 + 2500 * Math.sin(i / a) * Math.cos(j / b) + 1500 * Math.sin((i + 2 * j) / 160)) + r.int(0, 90))) }

export default {
  rank: 4036,
  title: 'The most even square of a map',
  also: ['square submatrix with the smallest range', 'minimum difference of max and min in a k by k submatrix', '2D sliding window maximum and minimum'],
  level: 'hard',
  sections: ['matrices', 'stacks-and-queues'],
  parts: { 'sliding-window': 'monotonic-queue', matrices: 'rectangles', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['sliding window', 'queue', 'matrix'],
  topics: ['queues', 'arrays'],
  about: 'A square of k by k fields moves over a map of heights. Find the one whose highest and lowest field are closest.',

  task: [
    'A circus looks for a place for its tent on a hilly pasture. The pasture is divided into fields, and `heights[r][c]` is the height of the field in row `r` and column `c`.',
    'The tent covers a square of `k` by `k` fields. It has to stand wholly on the pasture, with its sides along the rows and columns. The ground under it is the more even, the smaller the difference between its highest and its lowest field is.',
    'Return the smallest difference that a place for the tent can have.',
  ],
  call: {
    name: 'smallestDrop',
    takes: {
      heights: { type: 'int[][]', label: 'Heights, row by row', min: 0, max: 9000, least: 1, upTo: 700, most: 5 },
      k: { type: 'int', label: 'Side of the tent k', min: 1, max: 700, most: 5 },
    },
    gives: 'int',
    valid({ heights, k }) {
      if (!heights[0].length || heights.some((row) => row.length !== heights[0].length)) return 'Heights: all rows need the same number of fields, at least one.'
      if (heights[0].length > 700) return 'Heights: at most 700 fields in a row.'
      const side = Math.min(heights.length, heights[0].length)
      if (k > side) return `Side of the tent k: on this pasture it can be ${side} at most.`
    },
  },
  examples: [
    { in: { heights: [[1, 10, 4, 5, 19], [14, 9, 10, 9, 6], [17, 14, 9, 11, 15], [12, 7, 10, 10, 10]], k: 3 }, out: 7, why: 'With rows 1 to 3 and columns 1 to 3 under the tent, the heights go from 7 to 14. The other five places have differences from 9 to 16.' },
    { in: { heights: [[30, 31, 33, 36, 40, 45]], k: 1 }, out: 0, why: 'A tent on one single field always stands even.' },
    { in: { heights: [[5, 5], [8, 8], [8, 7], [2, 7]], k: 2 }, out: 1, why: 'Rows 1 and 2 hold 8, 8, 8 and 7. No other two rows are that close.' },
  ],
  limits: [
    { is: '1 to 700 rows and 1 to 700 columns', so: 'With k = 350 there are 123,201 places with 122,500 fields each. Looking at all of them takes 15 billion steps.', met: ({ heights }) => heights.length === 700 && heights[0].length === 700 },
    { is: 'k from 1 to the shorter side', so: 'The pasture need not be a square. It can be a narrow strip, one row high.' },
    { is: 'Each height from 0 to 9,000', so: 'Differences are never negative. The smallest possible answer is 0.' },
  ],
  hints: [
    'The two parts of the difference have nothing to do with each other. If you know the highest field of every square and the lowest one of every square, what is left?',
    'Take only one row. How do you get the highest of every `k` neighbours there without looking at all `k` each time?',
    'A square is `k` such pieces of a row, one below the other. Its highest field is the highest of `k` numbers you already have. They stand in one column of a new, narrower map.',
  ],
  asks: {
    views: { heights: { type: 'grid', label: 'heights' } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, heights: { ...named(heights), tone } })
      yield draw('A pasture of 4 rows and 5 columns. The tent covers 3 by 3 fields.')
      yield draw('At the top left, the ground under it goes from 1 up to 17. That is a difference of 16.', { pair: block(0, 0, 3), bad: [[0, 0], [2, 0]] })
      yield draw('Here the four corners are nearly alike: 14, 10, 12 and 10. But the 7 between them counts too, and so does the 17.', { pair: block(1, 0, 3), bad: [[2, 0], [3, 1]] })
      yield draw('One column to the right it is better. The heights go from 7 to 14.', { good: block(1, 1, 3) })
      yield draw('There are six places in all, and no other one is below 9. Return 14 − 7 = 7.', { good: block(1, 1, 3) })
    },
  },
  hidden: [
    { name: 'One field', in: { heights: [[412]], k: 1 }, breaks: 'Starting the lowest value at 0. It is 412 here, and so is the highest.' },
    { name: 'A hole in the middle', in: { heights: [[6, 6, 6, 9], [6, 0, 6, 7], [6, 6, 6, 8]], k: 3 }, breaks: 'Looking at the corners only. Four times 6 seems perfect, but the tent pole would stand in a hole.', catches: ['Looks only at the corners'] },
    { name: 'A gentle slope', in: { heights: [[1, 3, 5, 9], [3, 5, 7, 9], [5, 7, 9, 12]], k: 3 }, breaks: 'Looking for the largest step between two neighbours. On a slope each step is small, and from end to end it is 8 all the same.', catches: ['Takes the largest step between neighbours'] },
    { name: 'Every row is flat', in: { heights: [[2, 2, 2], [9, 9, 9], [4, 4, 4]], k: 2 }, breaks: 'Comparing within each row and keeping the worst row. The step from one row to the next is missed.', catches: ['Looks at each row by itself'] },
    { name: 'The last place of all', in: { heights: [[9, 1, 8, 2], [2, 7, 0, 9], [8, 1, 5, 5], [3, 9, 5, 6]], k: 2 }, breaks: 'Ending the loops one place too early. The even corner is at the bottom right.', catches: ['Leaves out the last places'] },
    { name: 'Between two tents', in: { heights: [[0, 7, 7, 1], [9, 7, 6, 3]], k: 2 }, breaks: 'Moving the tent by its whole width. The best place begins at column 1.', catches: ['Moves on by a whole tent'] },
    { name: 'A wide strip', in: { heights: [[1, 9, 2, 8, 4, 4], [7, 0, 9, 1, 5, 4]], k: 2 }, breaks: 'Using the number of rows for the columns as well. The even part is far to the right.', catches: ['Takes the pasture for a square'] },
    { name: 'A high strip', in: { heights: [[3, 9], [8, 1], [0, 7], [9, 2], [6, 6], [6, 5]], k: 2 }, breaks: 'Using the number of columns for the rows as well. The even part is at the very bottom.', catches: ['Takes the pasture for a square'] },
    { name: 'From the shore to the summit', in: { heights: [[0, 9000], [9000, 0]], k: 2 }, breaks: 'Beginning with a best difference that is too small. This is the largest answer there can be.' },
    { name: 'Largest size, hills', size: 700, make: (r, n) => ({ heights: hills(r, n, n), k: Math.max(1, n >> 1) }), breaks: 'Looking at 122,500 fields for each of 123,201 places.', catches: ['each-place'] },
    { name: 'Largest size, down a slope', size: 700, make: (r, n) => ({ heights: range(0, n).map((i) => range(0, n).map((j) => 6 * (2 * n - 2 - i - j))), k: Math.max(1, n >> 1) }), want: ({ k }) => 12 * (k - 1), breaks: 'Searching a whole band again when its highest field has left. On a slope that happens at every single move.', catches: ['each-place'] },
    { name: 'Largest size, a small tent', size: 700, make: (r, n) => ({ heights: hills(r, n, n), k: Math.min(3, n) }), breaks: 'Anything that works only for a large tent. Here there are 487,204 places to compare.', near: ['each-place: python'] },
    { name: 'Largest size, tent over everything', size: 700, make: (r, n) => ({ heights: range(0, n).map(() => r.ints(n, 1, 8999)), k: n }), breaks: 'Trusting a few fields. All 490,000 are under the tent, and the highest and the lowest can be anywhere.', catches: ['Looks only at the corners'] },
  ],
  random: (r, n = r.int(1, 5)) => {
    if (n > 5) return { heights: hills(r, n, n), k: n >> 1 }
    const cols = r.int(1, 5), top = r.pick([3, 9, 20])
    return { heights: range(0, n).map(() => r.ints(cols, 0, top)), k: r.int(1, Math.min(n, cols)) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => range(0, n).map((j) => 2 * n - 2 - i - j)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'each-place',
      name: 'Look at every field of every place',
      time: 'O(r · c · k²)', space: 'O(1)', growth: false,
      cost: 'There are at most r · c places, and k · k fields are under the tent at each of them. It is worst when k is half of the side: then a pasture of 700 by 700 takes 15 billion looks.',
      idea: 'Put the tent on each place where it fits. Walk over all fields under it, remember the highest and the lowest, and subtract. The smallest difference of all places is the answer.',
      right: 'The upper left field of the tent can be in any row from 0 to the number of rows − `k`, and the same holds for the columns. So every place has its turn, and at each one all fields are seen.',
      use: 'For small tents. With k up to 5 or so it is as fast as anything else, and there is little that can go wrong.',
      views: { heights: { type: 'grid', label: 'heights' } },
      *steps({ heights, k }) {
        let best = Infinity
        for (const [r, c] of spots(heights, k)) {
          const fields = fieldsOf(heights, r, c, k), high = Math.max(...fields), low = Math.min(...fields), better = high - low < best, first = best === Infinity
          best = Math.min(best, high - low)
          const ends = block(r, c, k).filter(([i, j]) => heights[i][j] === high || heights[i][j] === low)
          yield { at: ['look', 'best'], say: `${rowsOf(r, k)}, ${colsOf(c, k)}: highest ${high}, lowest ${low}, difference ${high - low}.${first ? '' : better ? ' That is the best so far.' : ` No better than ${best}.`}`, vars: { k, best }, heights: { ...named(heights), tone: { [better ? 'good' : 'pair']: block(r, c, k), now: ends } } }
        }
        yield { at: 'end', say: `The tent has stood everywhere. The smallest difference is ${best}.`, vars: { k, best }, heights: named(heights) }
        return best
      },
      code: {
        python: `
def smallest_drop(heights, k):
    best = float('inf')
    for r in range(len(heights) - k + 1):
        for c in range(len(heights[0]) - k + 1):
            under = [row[c:c + k] for row in heights[r:r + k]]   #@ look
            high, low = max(map(max, under)), min(map(min, under))   #@ look
            best = min(best, high - low)                         #@ best
    return best                                                  #@ end
`,
        js: `
function smallestDrop(heights, k) {
  let best = Infinity;
  for (let r = 0; r + k <= heights.length; r++) {
    for (let c = 0; c + k <= heights[0].length; c++) {
      let high = heights[r][c], low = high;          //@ look
      for (let i = r; i < r + k; i++) {              //@ look
        for (let j = c; j < c + k; j++) {            //@ look
          if (heights[i][j] > high) high = heights[i][j];  //@ look
          if (heights[i][j] < low) low = heights[i][j];    //@ look
        }
      }
      best = Math.min(best, high - low);             //@ best
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int smallestDrop(int[][] heights, int k) {
    int best = Integer.MAX_VALUE;
    for (int r = 0; r + k <= heights.length; r++) {
      for (int c = 0; c + k <= heights[0].length; c++) {
        int high = heights[r][c], low = high;        //@ look
        for (int i = r; i < r + k; i++) {            //@ look
          for (int j = c; j < c + k; j++) {          //@ look
            high = Math.max(high, heights[i][j]);    //@ look
            low = Math.min(low, heights[i][j]);      //@ look
          }
        }
        best = Math.min(best, high - low);           //@ best
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int smallestDrop(const vector<vector<int>>& heights, int k) {
  int rows = heights.size(), cols = heights[0].size(), best = INT_MAX;
  for (int r = 0; r + k <= rows; r++) {
    for (int c = 0; c + k <= cols; c++) {
      int high = heights[r][c], low = high;          //@ look
      for (int i = r; i < r + k; i++) {              //@ look
        for (int j = c; j < c + k; j++) {            //@ look
          high = max(high, heights[i][j]);           //@ look
          low = min(low, heights[i][j]);             //@ look
        }
      }
      best = min(best, high - low);                  //@ best
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'four-smaller-squares',
      name: 'Build large squares from four smaller ones',
      time: 'O(r · c · log k)', space: 'O(r · c)', growth: false,
      cost: 'The side doubles with each round, so 9 rounds are enough for k = 350. A round looks at four numbers per place, for the highest and for the lowest field. That makes about 30 million looks.',
      idea: [
        'A square of side 2 consists of four squares of side 1, one of side 4 consists of four of side 2. So the highest field of a large square is the highest of four numbers that are known already.',
        'The last round is special, because `k` is seldom a power of two. Then the four squares move together until they fit, and overlap. For a highest or lowest value that does no harm: a field that is counted twice changes nothing.',
      ],
      right: 'With squares of side `s` and a step of at most `s`, the four squares leave no gap: together they cover exactly the square of side `s` + step. So its highest field is the highest in one of the four, and with the signs turned the same holds for the lowest.',
      use: 'When the queue seems too fiddly. It is short, has no inner loop that throws things out, and also answers questions about squares of several sizes.',
      views: { heights: { type: 'grid', label: 'heights' }, high: { type: 'grid', look: 'table', label: 'highest field of the square that begins there' }, low: { type: 'grid', look: 'table', label: 'lowest field of the square that begins there' } },
      *steps({ heights, k }) {
        let size = 1
        yield { at: 'begin', say: 'In a square of one field, this field is the highest and the lowest at once.', vars: { k, size }, heights: named(heights), high: named(heights), low: named(heights) }
        while (size < k) {
          const step = Math.min(size, k - size), next = size + step, high = squares(heights, next, Math.max), low = squares(heights, next, Math.min), old = [squares(heights, size, Math.max), squares(heights, size, Math.min)]
          const corners = [[0, 0], [0, step], [step, 0], [step, step]]
          const four = (grid) => corners.map(([r, c]) => grid[r][c])
          yield { at: 'grow', say: `Side ${next}: four squares of side ${size}${step < size ? ', which overlap' : ''}. At the top left the highest of ${listed(four(old[0]))} is ${high[0][0]}, the lowest of ${listed(four(old[1]))} is ${low[0][0]}.`, vars: { k, size }, heights: { ...named(heights), tone: { pair: block(0, 0, next), now: corners } }, high: { ...named(old[0]), tone: { now: corners } }, low: { ...named(old[1]), tone: { now: corners } } }
          size = next
          yield { at: ['grow', 'size'], say: `So it goes for every place. Now each number speaks for ${size} by ${size} fields.`, vars: { k, size }, heights: named(heights), high: { ...named(high), tone: { good: [[0, 0]] } }, low: { ...named(low), tone: { good: [[0, 0]] } } }
        }
        const high = squares(heights, k, Math.max), low = squares(heights, k, Math.min), best = Math.min(...high.flatMap((row, r) => row.map((h, c) => h - low[r][c])))
        const [r, c] = spots(heights, k).find(([i, j]) => high[i][j] - low[i][j] === best)
        yield { at: 'compare', say: `Subtract place by place. The smallest difference is ${high[r][c]} − ${low[r][c]} = ${best}.`, vars: { k }, heights: { ...named(heights), tone: { good: block(r, c, k) } }, high: { ...named(high), tone: { good: [[r, c]] } }, low: { ...named(low), tone: { good: [[r, c]] } } }
        yield { at: 'end', say: `Return ${best}.`, vars: { k, best }, heights: { ...named(heights), tone: { good: block(r, c, k) } }, high: named(high), low: named(low) }
        return best
      },
      code: {
        python: `
def smallest_drop(heights, k):
    high = heights                                       #@ begin
    low = [[-h for h in row] for row in heights]         #@ begin
    size = 1                                             #@ begin
    while size < k:
        step = min(size, k - size)                       #@ grow
        high, low = grow(high, step), grow(low, step)    #@ grow
        size += step                                     #@ size
    best = float('inf')
    for high_row, low_row in zip(high, low):             #@ compare
        for h, l in zip(high_row, low_row):              #@ compare
            best = min(best, h + l)                      #@ compare
    return best                                          #@ end

def grow(grid, step):
    return [list(map(max, up, up[step:], down, down[step:]))
            for up, down in zip(grid, grid[step:])]
`,
        js: `
function smallestDrop(heights, k) {
  let high = heights;                                //@ begin
  let low = heights.map((row) => row.map((h) => -h));   //@ begin
  let size = 1;                                      //@ begin
  while (size < k) {
    const step = Math.min(size, k - size);           //@ grow
    high = grow(high, step);                         //@ grow
    low = grow(low, step);                           //@ grow
    size += step;                                    //@ size
  }
  let best = Infinity;
  for (let r = 0; r < high.length; r++) {            //@ compare
    for (let c = 0; c < high[0].length; c++) {       //@ compare
      best = Math.min(best, high[r][c] + low[r][c]); //@ compare
    }
  }
  return best;                                       //@ end
}

function grow(grid, step) {
  const next = [];
  for (let r = 0; r + step < grid.length; r++) {
    const up = grid[r], down = grid[r + step], row = [];
    for (let c = 0; c + step < up.length; c++) {
      let top = up[c];
      if (up[c + step] > top) top = up[c + step];
      if (down[c] > top) top = down[c];
      if (down[c + step] > top) top = down[c + step];
      row.push(top);
    }
    next.push(row);
  }
  return next;
}
`,
        java: `
class Solution {
  static int smallestDrop(int[][] heights, int k) {
    int rows = heights.length, cols = heights[0].length;
    int[][] high = heights, low = new int[rows][cols];     //@ begin
    for (int r = 0; r < rows; r++) {                 //@ begin
      for (int c = 0; c < cols; c++) low[r][c] = -heights[r][c];   //@ begin
    }
    int size = 1;                                    //@ begin
    while (size < k) {
      int step = Math.min(size, k - size);           //@ grow
      high = grow(high, step);                       //@ grow
      low = grow(low, step);                         //@ grow
      size += step;                                  //@ size
    }
    int best = Integer.MAX_VALUE;
    for (int r = 0; r < high.length; r++) {          //@ compare
      for (int c = 0; c < high[0].length; c++) {     //@ compare
        best = Math.min(best, high[r][c] + low[r][c]);   //@ compare
      }
    }
    return best;                                     //@ end
  }

  static int[][] grow(int[][] grid, int step) {
    int[][] next = new int[grid.length - step][grid[0].length - step];
    for (int r = 0; r < next.length; r++) {
      int[] up = grid[r], down = grid[r + step];
      for (int c = 0; c < next[0].length; c++) {
        int above = Math.max(up[c], up[c + step]);
        int below = Math.max(down[c], down[c + step]);
        next[r][c] = Math.max(above, below);
      }
    }
    return next;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> grow(const vector<vector<int>>& grid, int step) {
  int rows = grid.size() - step, cols = grid[0].size() - step;
  vector<vector<int>> next(rows, vector<int>(cols));
  for (int r = 0; r < rows; r++) {
    const vector<int>& up = grid[r];
    const vector<int>& down = grid[r + step];
    for (int c = 0; c < cols; c++) {
      next[r][c] = max(max(up[c], up[c + step]), max(down[c], down[c + step]));
    }
  }
  return next;
}

int smallestDrop(const vector<vector<int>>& heights, int k) {
  vector<vector<int>> high = heights, low = heights; //@ begin
  for (auto& row : low) {                            //@ begin
    for (int& h : row) h = -h;                       //@ begin
  }
  int size = 1;                                      //@ begin
  while (size < k) {
    int step = min(size, k - size);                  //@ grow
    high = grow(high, step);                         //@ grow
    low = grow(low, step);                           //@ grow
    size += step;                                    //@ size
  }
  int best = INT_MAX;
  for (size_t r = 0; r < high.size(); r++) {         //@ compare
    for (size_t c = 0; c < high[0].size(); c++) {    //@ compare
      best = min(best, high[r][c] + low[r][c]);      //@ compare
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'queue-across-and-down',
      name: 'A queue across the rows, then down the columns',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'In each row and each column a field enters the queue once and leaves it once. Across and down, for the highest and for the lowest, that is a handful of steps per field, whatever k is.',
      idea: [
        'Begin with one row and a band of `k` fields that slides along it. A queue keeps the fields that can still become the highest. When a new field comes in, all lower ones behind it are out for good, because they also leave the band earlier. The front of the queue is the highest field of the band.',
        'Write these numbers into a new map. It is as high as before, but narrower: each number speaks for `k` fields side by side. Now let the same band slide down the columns of the new map. It joins `k` such pieces, one below the other, and that is a square.',
        'The lowest fields need no second program. Turn all signs, and the lowest becomes the highest.',
      ],
      right: 'The highest field of a square is in one of its `k` rows, and there it is the highest of its piece. So the highest of the `k` pieces is the highest of the square. In the queue, a field is only dropped when one that is at least as high stays longer. It can never be the only highest one again.',
      use: 'For large maps and large tents. It works for tents that are not square too: take one width for the rows and another one for the columns.',
      views: { heights: { type: 'grid', label: 'heights' }, wide: { type: 'grid', look: 'table', label: 'one number for each k in a row' }, high: { type: 'grid', look: 'table', label: 'highest under the tent' }, low: { type: 'grid', look: 'table', label: 'lowest under the tent' } },
      *steps({ heights, k }) {
        const rows = heights.length, cols = heights[0].length, wide = empty(heights, rows, cols - k + 1), high = empty(heights, rows - k + 1, cols - k + 1), low = empty(heights, rows - k + 1, cols - k + 1)
        const draw = (tones = {}) => ({ vars: { k }, heights: { ...named(heights), tone: tones.heights ?? {} }, wide: { ...named(wide), tone: tones.wide ?? {} }, high: { ...named(high), tone: tones.high ?? {} }, low: { ...named(low), tone: tones.low ?? {} } })
        const tops = strips(heights, k, Math.max), peaks = squares(heights, k, Math.max), lows = squares(heights, k, Math.min)
        let queue = []
        for (let i = 0; i < cols; i++) {
          const line = heights[0], out = queue.filter((q) => line[q] <= line[i]), at = [], says = []
          queue = queue.filter((q) => line[q] > line[i])
          if (out.length) { at.push('drop'); says.push(`${line[i]} comes in. ${listed(out.map((q) => line[q]))} ${out.length === 1 ? 'is' : 'are'} not higher and ${out.length === 1 ? 'leaves' : 'leave'} earlier, so ${out.length === 1 ? 'it drops' : 'they drop'} out.`) } else says.push(queue.length ? `${line[i]} comes in and waits behind ${line[queue.at(-1)]}. It may have its turn later.` : `Row 0, from the left: ${line[i]} comes in.`)
          queue.push(i); at.push('put')
          const old = queue[0] <= i - k
          if (old) { at.push('leave'); says.push(`The band has passed ${line[queue[0]]}.`); queue = queue.slice(1) }
          if (i >= k - 1) { at.push('show'); wide[0][i - k + 1] = tops[0][i - k + 1]; says.push(`In front: ${line[queue[0]]}.`) }
          yield { at, say: says.join(' '), ...draw({ heights: { pair: range(Math.max(0, i - k + 1), i + 1).filter((c) => !queue.includes(c)).map((c) => [0, c]), kept: queue.map((c) => [0, c]), ...(i >= k - 1 ? { good: [[0, queue[0]]] } : {}) }, wide: i >= k - 1 ? { good: [[0, i - k + 1]] } : {} }) }
        }
        for (let r = 1; r < rows; r++) {
          wide[r] = tops[r]
          yield { at: 'across', say: `Row ${r} in the same way. The band gives ${listed(tops[r])}.`, ...draw({ heights: { now: block(r, 0, 1, cols) }, wide: { good: block(r, 0, 1, cols - k + 1) } }) }
        }
        for (let c = 0; c <= cols - k; c++) {
          for (let r = 0; r <= rows - k; r++) high[r][c] = peaks[r][c]
          yield { at: 'down', say: `Now down column ${c} of the new map: ${wide.map((row) => row[c]).join(', ')}. The band gives ${listed(high.map((row) => row[c]))}.`, ...draw({ wide: { now: block(0, c, rows, 1) }, high: { good: block(0, c, rows - k + 1, 1) } }) }
        }
        strips(heights, k, Math.min).forEach((row, r) => { wide[r] = row })
        yield { at: ['low', 'across'], say: `Turn all signs, and the same work finds the lowest. Across the rows, row 0 gives ${listed(wide[0])}.`, ...draw({ wide: { now: block(0, 0, rows, cols - k + 1) } }) }
        lows.forEach((row, r) => { low[r] = row })
        yield { at: ['low', 'down'], say: `Then down the columns. The lowest field under the tent at the top left is ${low[0][0]}.`, ...draw({ low: { now: block(0, 0, rows - k + 1, cols - k + 1), good: [[0, 0]] } }) }
        const best = Math.min(...high.flatMap((row, r) => row.map((h, c) => h - low[r][c]))), [r, c] = spots(heights, k).find(([i, j]) => high[i][j] - low[i][j] === best)
        yield { at: 'compare', say: `Subtract place by place. The smallest difference is ${high[r][c]} − ${low[r][c]} = ${best}.`, ...draw({ heights: { good: block(r, c, k) }, high: { good: [[r, c]] }, low: { good: [[r, c]] } }) }
        yield { at: 'end', say: `The tent begins at row ${r}, column ${c}. Return ${best}.`, ...draw({ heights: { good: block(r, c, k) } }) }
        return best
      },
      code: {
        python: `
from collections import deque

def smallest_drop(heights, k):
    high = slide(heights, k)
    low = slide([[-h for h in row] for row in heights], k)   #@ low
    best = float('inf')
    for high_row, low_row in zip(high, low):         #@ compare
        for h, l in zip(high_row, low_row):          #@ compare
            best = min(best, h + l)                  #@ compare
    return best                                      #@ end

def slide(grid, k):
    wide = [highest(row, k) for row in grid]         #@ across
    return [highest(column, k) for column in zip(*wide)]   #@ down

def highest(line, k):
    queue, tops = deque(), []
    for i, h in enumerate(line):
        while queue and line[queue[-1]] <= h:        #@ drop
            queue.pop()                              #@ drop
        queue.append(i)                              #@ put
        if queue[0] <= i - k:                        #@ leave
            queue.popleft()                          #@ leave
        if i >= k - 1:                               #@ show
            tops.append(line[queue[0]])              #@ show
    return tops
`,
        js: `
function smallestDrop(heights, k) {
  const high = slide(heights, k);
  const low = slide(heights.map((row) => row.map((h) => -h)), k);   //@ low
  let best = Infinity;
  for (let r = 0; r < high.length; r++) {            //@ compare
    for (let c = 0; c < high[0].length; c++) {       //@ compare
      best = Math.min(best, high[r][c] + low[r][c]); //@ compare
    }
  }
  return best;                                       //@ end
}

function slide(grid, k) {
  const wide = grid.map((row) => highest(row, k));   //@ across
  const columns = wide[0].map((_, c) => wide.map((row) => row[c]));   //@ down
  return columns.map((column) => highest(column, k));   //@ down
}

function highest(line, k) {
  const queue = [], tops = [];
  let front = 0;
  for (let i = 0; i < line.length; i++) {
    while (queue.length > front && line[queue[queue.length - 1]] <= line[i]) queue.pop();  //@ drop
    queue.push(i);                                   //@ put
    if (queue[front] <= i - k) front++;              //@ leave
    if (i >= k - 1) tops.push(line[queue[front]]);   //@ show
  }
  return tops;
}
`,
        java: `
class Solution {
  static int smallestDrop(int[][] heights, int k) {
    int[][] high = slide(heights, k), turned = new int[heights.length][heights[0].length];
    for (int r = 0; r < heights.length; r++) {       //@ low
      for (int c = 0; c < heights[0].length; c++) turned[r][c] = -heights[r][c];   //@ low
    }
    int[][] low = slide(turned, k);                  //@ low
    int best = Integer.MAX_VALUE;
    for (int r = 0; r < high.length; r++) {          //@ compare
      for (int c = 0; c < high[0].length; c++) {     //@ compare
        best = Math.min(best, high[r][c] + low[r][c]);   //@ compare
      }
    }
    return best;                                     //@ end
  }

  static int[][] slide(int[][] grid, int k) {
    int rows = grid.length, cols = grid[0].length - k + 1;
    int[][] columns = new int[cols][rows], tops = new int[cols][];
    for (int r = 0; r < rows; r++) {                 //@ across
      int[] wide = highest(grid[r], k);              //@ across
      for (int c = 0; c < cols; c++) columns[c][r] = wide[c];   //@ across
    }
    for (int c = 0; c < cols; c++) tops[c] = highest(columns[c], k);   //@ down
    return tops;
  }

  static int[] highest(int[] line, int k) {
    int[] queue = new int[line.length], tops = new int[line.length - k + 1];
    int front = 0, back = 0;
    for (int i = 0; i < line.length; i++) {
      while (back > front && line[queue[back - 1]] <= line[i]) back--;   //@ drop
      queue[back++] = i;                             //@ put
      if (queue[front] <= i - k) front++;            //@ leave
      if (i >= k - 1) tops[i - k + 1] = line[queue[front]];   //@ show
    }
    return tops;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> highest(const vector<int>& line, int k) {
  vector<int> queue(line.size()), tops;
  int front = 0, back = 0;
  for (int i = 0; i < (int)line.size(); i++) {
    while (back > front && line[queue[back - 1]] <= line[i]) back--;   //@ drop
    queue[back++] = i;                               //@ put
    if (queue[front] <= i - k) front++;              //@ leave
    if (i >= k - 1) tops.push_back(line[queue[front]]);   //@ show
  }
  return tops;
}

vector<vector<int>> slide(const vector<vector<int>>& grid, int k) {
  int rows = grid.size(), cols = grid[0].size() - k + 1;
  vector<vector<int>> columns(cols, vector<int>(rows)), tops;
  for (int r = 0; r < rows; r++) {                   //@ across
    vector<int> wide = highest(grid[r], k);          //@ across
    for (int c = 0; c < cols; c++) columns[c][r] = wide[c];   //@ across
  }
  for (auto& column : columns) tops.push_back(highest(column, k));   //@ down
  return tops;
}

int smallestDrop(const vector<vector<int>>& heights, int k) {
  vector<vector<int>> high = slide(heights, k), turned = heights;
  for (auto& row : turned) {                         //@ low
    for (int& h : row) h = -h;                       //@ low
  }
  vector<vector<int>> low = slide(turned, k);        //@ low
  int best = INT_MAX;
  for (size_t r = 0; r < high.size(); r++) {         //@ compare
    for (size_t c = 0; c < high[0].size(); c++) {    //@ compare
      best = min(best, high[r][c] + low[r][c]);      //@ compare
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks at each row by itself',
      js: `
function smallestDrop(heights, k) {
  let best = Infinity;
  for (let r = 0; r + k <= heights.length; r++) {
    for (let c = 0; c + k <= heights[0].length; c++) {
      let worst = 0;
      for (let i = r; i < r + k && worst < best; i++) {
        const part = heights[i].slice(c, c + k);
        worst = Math.max(worst, Math.max(...part) - Math.min(...part));
      }
      best = Math.min(best, worst);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Looks only at the corners',
      js: `
function smallestDrop(heights, k) {
  let best = Infinity;
  for (let r = 0; r + k <= heights.length; r++) {
    for (let c = 0; c + k <= heights[0].length; c++) {
      const corners = [heights[r][c], heights[r][c + k - 1], heights[r + k - 1][c], heights[r + k - 1][c + k - 1]];
      best = Math.min(best, Math.max(...corners) - Math.min(...corners));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Takes the largest step between neighbours',
      js: `
function smallestDrop(heights, k) {
  let best = Infinity;
  for (let r = 0; r + k <= heights.length; r++) {
    for (let c = 0; c + k <= heights[0].length; c++) {
      let step = 0;
      for (let i = r; i < r + k && step < best; i++) {
        for (let j = c; j < c + k; j++) {
          if (i > r) step = Math.max(step, Math.abs(heights[i][j] - heights[i - 1][j]));
          if (j > c) step = Math.max(step, Math.abs(heights[i][j] - heights[i][j - 1]));
        }
      }
      best = Math.min(best, step);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Leaves out the last places',
      js: `
function smallestDrop(heights, k) {
  let best = Infinity;
  for (let r = 0; r + k < heights.length; r++) {
    for (let c = 0; c + k < heights[0].length; c++) {
      let high = heights[r][c], low = high;
      for (let i = r; i < r + k; i++) {
        for (let j = c; j < c + k; j++) {
          if (heights[i][j] > high) high = heights[i][j];
          if (heights[i][j] < low) low = heights[i][j];
        }
      }
      best = Math.min(best, high - low);
    }
  }
  return best === Infinity ? 0 : best;
}
`,
    },
    {
      name: 'Moves on by a whole tent',
      js: `
function smallestDrop(heights, k) {
  let best = Infinity;
  for (let r = 0; r + k <= heights.length; r += k) {
    for (let c = 0; c + k <= heights[0].length; c += k) {
      let high = heights[r][c], low = high;
      for (let i = r; i < r + k; i++) {
        for (let j = c; j < c + k; j++) {
          if (heights[i][j] > high) high = heights[i][j];
          if (heights[i][j] < low) low = heights[i][j];
        }
      }
      best = Math.min(best, high - low);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Takes the pasture for a square',
      js: `
function smallestDrop(heights, k) {
  const side = Math.min(heights.length, heights[0].length);
  let best = Infinity;
  for (let r = 0; r + k <= side; r++) {
    for (let c = 0; c + k <= side; c++) {
      let high = heights[r][c], low = high;
      for (let i = r; i < r + k; i++) {
        for (let j = c; j < c + k; j++) {
          if (heights[i][j] > high) high = heights[i][j];
          if (heights[i][j] < low) low = heights[i][j];
        }
      }
      best = Math.min(best, high - low);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing within each row only', text: 'The highest and the lowest field may lie in different rows. So the two rounds must each run to the end: all highest fields of the square first, all lowest ones next, and only then the subtraction.', wrong: 'Looks at each row by itself', shows: { heights: [[2, 2, 2], [9, 9, 9], [4, 4, 4]], k: 2 } },
    { title: 'Trusting the corners', text: 'A hole or a bump can lie anywhere under the tent. The highest and the lowest field are seldom at a corner.', wrong: 'Looks only at the corners', shows: { heights: [[6, 6, 6, 9], [6, 0, 6, 7], [6, 6, 6, 8]], k: 3 } },
    { title: 'Mixing up rows and columns', text: 'After the first round the new map is narrower than the old one, but just as high. Whoever takes the old number of columns for the second round, or the number of rows for both, leaves out places or reads beyond the edge.', wrong: 'Takes the pasture for a square', shows: { heights: [[1, 9, 2, 8, 4, 4], [7, 0, 9, 1, 5, 4]], k: 2 } },
    { title: 'Keeping values in the queue, not places', text: 'With the values alone you cannot see when the front has left the band. Keep the place, and look the height up when you need it.' },
  ],
  questions: [
    { q: 'Sums of squares need only four numbers. Why does that not work here?', a: 'From a sum you can take away what is too much. From a highest value you cannot: when the highest field leaves, nobody knows which one was the second. So each square must be covered exactly by pieces, without anything to take away.' },
    { q: 'Does it matter whether the rows or the columns come first?', a: 'Not for the result. The highest of the highest is the same in any order. For speed, rows first is better, because neighbours in a row lie side by side in memory.' },
    { q: 'Would it do to search the k pieces of each square anew?', a: 'With these limits nearly. Scanning the rows and then the columns costs about k steps per field, some 250 million in all. That is fine in C++ and Java, but too much for plain Python.' },
    { q: 'How do I find the largest tent that stands on ground with a difference of at most d?', a: 'If a tent of side k fits, one of side k − 1 fits inside it. So halve the possible sides, and for each side you try, run the two rounds once. That costs about ten runs.' },
  ],
  related: ['largest-value-in-every-window', 'sums-of-rectangles-in-a-grid', 'rectangle-with-the-largest-sum', 'longest-stretch-with-bounded-spread'],
}
