const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const cell = (r, c) => `row ${r}, column ${c}`
const named = (rows) => ({ rows: rows.map((row) => [...row]), left: rows.map((_, r) => r), top: [...rows[0]].map((_, c) => c) })
const both = (list) => list.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const beats = (area, best) => (area > best ? ', the best so far' : best === area ? ', as much as the best' : `. The best stays ${best}`)

export default {
  rank: 378,
  title: 'Largest rectangle of ones',
  also: ['maximal rectangle', 'largest all-ones submatrix'],
  level: 'hard',
  sections: ['stacks-and-queues', 'dp-grids'],
  tags: ['monotonic stack', 'stack', 'matrix', 'prefix sums'],
  topics: ['stacks'],
  about: 'A grid holds zeros and ones. How large is the largest rectangle in it that consists of ones only?',

  task: [
    'A flat roof is divided into square tiles. In the plan of the roof a `1` stands for a free tile. A `0` is a tile with a chimney or a window.',
    'One solar panel is to be built on it. It is a rectangle that covers whole tiles, its sides run along the rows and columns, and it may lie on free tiles only. The factory can make it in every size.',
    'Return how many tiles the largest panel can cover. If no tile is free, return 0.',
  ],
  call: {
    name: 'largestPanel',
    takes: { roof: { type: 'string[]', label: 'Rows of the roof', least: 1, upTo: 200, most: 6 } },
    gives: 'int',
    valid({ roof }) {
      if (!roof[0].length || roof.some((row) => row.length !== roof[0].length)) return 'Roof: all rows need the same number of tiles, at least one.'
      if (roof[0].length > 200) return 'Roof: at most 200 tiles in a row.'
      if (roof.some((row) => /[^01]/.test(row))) return 'Roof: use 1 for a free tile and 0 for all others.'
    },
  },
  examples: [
    { in: { roof: ['101101', '111110', '011111', '110111'] }, out: 8, why: 'Rows 1 and 2 are free from column 1 to column 4. That makes 2 · 4 = 8 tiles. The panel over rows 1 to 3 and columns 3 and 4 has only 6.' },
    { in: { roof: ['0110', '0110', '0110', '1001'] }, out: 6, why: 'The panel is narrow and high: three rows and two columns.' },
    { in: { roof: ['00', '00'] }, out: 0, why: 'There is no free tile, so no panel fits.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'There are about 400 million rectangles in such a grid. Looking at every tile of each one is out of the question.' },
    { is: 'All tiles may be free, or none at all', so: 'Then the answer is the whole roof, or 0. Both should come out without a case of their own.', met: ({ roof }) => !roof.join('').includes('0') || !roof.join('').includes('1') },
  ],
  hints: [
    'How do you check for one rectangle, without a look at every tile, whether all of it is free?',
    'Look at one row as the ground on which the panel stands. For each column you only need to know how many free tiles lie above one another from there upwards.',
    'With these heights the grid is gone: the question for one row is how to fit the largest rectangle under a row of bars.',
  ],
  asks: {
    views: { roof: { type: 'grid', label: 'roof, 1 = free tile' } },
    *steps({ roof }) {
      const draw = (say, tone = {}) => ({ say, roof: { ...named(roof), tone } })
      yield draw('The plan of a roof. The ones are free tiles, the zeros are chimneys and windows.', { gone: block(0, 0, 3, 5).filter(([r, c]) => roof[r][c] === '0') })
      yield draw('A panel is a rectangle on free tiles. Here is one over three rows and two columns: 6 tiles.', { pair: block(1, 3, 3, 4) })
      yield draw('This one does not fit, because there is a 0 inside.', { pair: block(1, 1, 3, 4), bad: [[3, 2]] })
      yield draw('Over rows 1 and 2 a panel of four columns fits: 2 · 4 = 8 tiles.', { good: block(1, 1, 2, 4) })
      yield draw('It cannot grow in any direction, and no other panel is larger. The answer is 8.', { good: block(1, 1, 2, 4), bad: [[0, 1], [0, 4], [2, 0], [1, 5], [3, 2]] })
    },
  },
  cases: [
    { name: 'One free tile', in: { roof: ['1'] } },
    { name: 'All tiles free', in: { roof: ['1111', '1111', '1111'] } },
    { name: 'A single row', in: { roof: ['110111'] } },
    { name: 'A single column', in: { roof: ['1', '1', '0', '1'] } },
    { name: 'A hole in the middle', in: { roof: ['11111', '11011', '11111'] } },
    { name: 'Steps up to the right', in: { roof: ['0001', '0011', '0111', '1111'] } },
    { name: 'Steps down to the right', in: { roof: ['1000', '1100', '1110', '1111'] } },
    { name: 'A valley between two towers', in: { roof: ['10001', '10001', '11011', '11111'] } },
    { name: 'Only corners touch', in: { roof: ['1010', '0101', '1010'] } },
    { name: 'The last row does not count', in: { roof: ['01110', '01110', '10001'] } },
  ],
  large: [50, 200],
  random(r, n) {
    const rows = n ?? r.int(2, 5), cols = n ?? r.int(2, 6), full = r.pick(n ? [0.8, 0.95, 0.995] : [0.6, 0.75, 0.85])
    return { roof: r.list(rows, () => r.list(cols, () => (r.chance(full) ? '1' : '0')).join('')) }
  },
  worst: (n) => ({ roof: range(0, n).map(() => '1'.repeat(n)) }),

  approaches: [
    {
      id: 'every-pair-of-corners',
      name: 'Try every pair of corners',
      time: 'O(r² · c²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: any two tiles can be the upper left and the lower right corner. Each pair takes four looks into a table of totals.',
      idea: [
        'A rectangle is fixed by its upper left and its lower right corner. Try all pairs. A rectangle is free if it has as many ones as tiles.',
        'To count the ones without walking over them, prepare a table: each entry holds the number of ones in the whole rectangle from the upper left corner of the roof to there. For any other rectangle take the entry at its lower right corner, subtract the part above and the part on the left, and add the corner that was subtracted twice.',
      ],
      right: 'Every rectangle has exactly one upper left and one lower right corner, so none is left out. If the number of ones equals the number of tiles, no tile can be a 0.',
      use: 'For small grids, and as the slow solution to compare a faster one with.',
      views: { roof: { type: 'grid', label: 'roof, 1 = free tile' } },
      *steps({ roof }) {
        const rows = roof.length, cols = roof[0].length
        let best = 0, top = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { best }, roof: { ...named(roof), tone } })
        yield draw('totals', 'First count, for every tile, the ones from the upper left corner of the roof to there. From that table four entries tell how many ones a rectangle has.')
        for (const r of range(0, rows)) for (const c of range(0, cols)) {
          if (roof[r][c] === '0') continue
          let area = 0, list = [], wide = cols
          for (let b = r; b < rows; b++) {
            wide = Math.min(wide, c + (roof[b].slice(c).match(/^1*/)[0].length))
            if (wide === c) break
            if ((b - r + 1) * (wide - c) > area) { area = (b - r + 1) * (wide - c); list = block(r, c, b, wide - 1) }
          }
          const old = best
          if (area > best) { best = area; top = list }
          const [y, x] = list.at(-1)
          yield draw(['corner', 'check', 'best'], `Upper left corner at ${cell(r, c)}. The largest free rectangle from here ends at ${cell(y, x)}: ${area === 1 ? '1 tile' : `${area} ones on ${area} tiles`}${beats(area, old)}.`, { kept: area > old ? [] : top.filter(([a, b]) => !list.some(([i, j]) => i === a && j === b)), [area > old ? 'good' : 'pair']: list.slice(1), now: [[r, c]] })
        }
        yield draw('done', best ? `All pairs of corners are tried. The largest panel covers ${best === 1 ? '1 tile' : `${best} tiles`}.` : 'No tile is free, so no pair of corners fits. The answer is 0.', { good: top })
        return best
      },
      code: {
        python: `
def largest_panel(roof):
    rows, cols = len(roof), len(roof[0])
    totals = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            totals[r + 1][c + 1] = (int(roof[r][c]) + totals[r][c + 1]     #@ totals
                                    + totals[r + 1][c] - totals[r][c])     #@ totals
    best = 0
    for top in range(rows):
        for left in range(cols):
            if roof[top][left] == "0":                  #@ corner
                continue
            for bottom in range(top + 1, rows + 1):
                for right in range(left + 1, cols + 1):
                    tiles = (bottom - top) * (right - left)
                    ones = (totals[bottom][right] - totals[top][right]
                            - totals[bottom][left] + totals[top][left])
                    if ones == tiles:                   #@ check
                        best = max(best, tiles)         #@ best
    return best                                         #@ done
`,
        js: `
function largestPanel(roof) {
  const rows = roof.length, cols = roof[0].length;
  const totals = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      totals[r + 1][c + 1] = Number(roof[r][c]) + totals[r][c + 1]   //@ totals
        + totals[r + 1][c] - totals[r][c];              //@ totals
    }
  }
  let best = 0;
  for (let top = 0; top < rows; top++) {
    for (let left = 0; left < cols; left++) {
      if (roof[top][left] === "0") continue;            //@ corner
      for (let bottom = top + 1; bottom <= rows; bottom++) {
        for (let right = left + 1; right <= cols; right++) {
          const tiles = (bottom - top) * (right - left);
          const ones = totals[bottom][right] - totals[top][right]
            - totals[bottom][left] + totals[top][left];
          if (ones === tiles) {                         //@ check
            best = Math.max(best, tiles);               //@ best
          }
        }
      }
    }
  }
  return best;                                          //@ done
}
`,
        java: `
class Solution {
  static int largestPanel(String[] roof) {
    int rows = roof.length, cols = roof[0].length(), best = 0;
    int[][] totals = new int[rows + 1][cols + 1];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        totals[r + 1][c + 1] = roof[r].charAt(c) - '0' + totals[r][c + 1]   //@ totals
            + totals[r + 1][c] - totals[r][c];              //@ totals
      }
    }
    for (int top = 0; top < rows; top++) {
      for (int left = 0; left < cols; left++) {
        if (roof[top].charAt(left) == '0') continue;        //@ corner
        for (int bottom = top + 1; bottom <= rows; bottom++) {
          for (int right = left + 1; right <= cols; right++) {
            int tiles = (bottom - top) * (right - left);
            int ones = totals[bottom][right] - totals[top][right]
                - totals[bottom][left] + totals[top][left];
            if (ones == tiles) {                            //@ check
              best = Math.max(best, tiles);                 //@ best
            }
          }
        }
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int largestPanel(const vector<string>& roof) {
  int rows = roof.size(), cols = roof[0].size(), best = 0;
  vector<vector<int>> totals(rows + 1, vector<int>(cols + 1, 0));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      totals[r + 1][c + 1] = roof[r][c] - '0' + totals[r][c + 1]   //@ totals
          + totals[r + 1][c] - totals[r][c];                //@ totals
    }
  }
  for (int top = 0; top < rows; top++) {
    for (int left = 0; left < cols; left++) {
      if (roof[top][left] == '0') continue;                 //@ corner
      for (int bottom = top + 1; bottom <= rows; bottom++) {
        for (int right = left + 1; right <= cols; right++) {
          int tiles = (bottom - top) * (right - left);
          int ones = totals[bottom][right] - totals[top][right]
              - totals[bottom][left] + totals[top][left];
          if (ones == tiles) {                              //@ check
            best = max(best, tiles);                        //@ best
          }
        }
      }
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
    {
      id: 'heights-and-a-look-to-the-left',
      name: 'Turn rows into bars and look to the left',
      time: 'O(r · c²)', space: 'O(c)',
      cost: 'Each of the r · c tiles is once the lower right corner of a panel. From there the look goes to the left over at most c bars.',
      idea: [
        'Take one row as the ground on which the panel stands. Give each column a height: how many free tiles lie above one another, from this row upwards. From row to row the height grows by 1 at a free tile and falls to 0 at a zero.',
        'Now let the panel end at column c on the right, and move its left end step by step to the left. It can only be as high as the lowest bar it covers. So keep the lowest height so far and multiply it by the width.',
      ],
      right: 'Every panel stands on some row and ends at some column on the right, and for both all possibilities are tried. For a fixed left end the panel over these columns is as high as the lowest bar and not higher. A bar of height 0 stops every panel, so the look can end there.',
      use: 'Quick to write and fast enough for grids with a few hundred columns.',
      views: { roof: { type: 'grid', label: 'roof, 1 = free tile' }, heights: { type: 'row', bars: true, label: 'free tiles from this row upwards' } },
      *steps({ roof }) {
        const cols = roof[0].length, heights = Array(cols).fill(0)
        let best = 0, top = []
        for (const [r, row] of roof.entries()) {
          for (const c of range(0, cols)) heights[c] = row[c] === '1' ? heights[c] + 1 : 0
          yield { at: [...(row.includes('1') ? ['grow'] : []), ...(row.includes('0') ? ['fall'] : [])], say: `The ground is row ${r}. ${r ? 'A bar grows by 1 where this row has a 1, and falls to 0 where it has a 0.' : 'Each bar will show how many free tiles lie above one another. In the first row that is 1 or 0.'}`, vars: { best }, roof: { ...named(roof), tone: { gone: block(r + 1, 0, roof.length - 1, cols - 1), pair: block(0, 0, r, cols - 1).filter(([y, x]) => y > r - heights[x]) } }, heights: { cells: heights, tone: {}, at: {} } }
          for (const c of range(0, cols)) {
            if (!heights[c]) continue
            let low = heights[c], area = 0, from = c, high = low
            for (let left = c; left >= 0 && heights[left]; left--) { low = Math.min(low, heights[left]); if (low * (c - left + 1) > area) { area = low * (c - left + 1); from = left; high = low } }
            const old = best, list = block(r - high + 1, from, r, c)
            if (area > best) { best = area; top = list }
            yield { at: ['low', 'best'], say: `Panels that end at column ${c}: the largest begins at column ${from}. The lowest bar there is ${high}, so ${high} · ${c - from + 1} = ${area}${beats(area, old)}.`, vars: { r, c, best }, roof: { ...named(roof), tone: { gone: block(r + 1, 0, roof.length - 1, cols - 1), [area > old ? 'good' : 'pair']: list } }, heights: { cells: heights, tone: { [area > old ? 'good' : 'pair']: range(from, c + 1) }, at: { c } } }
          }
        }
        yield { at: 'done', say: best ? `Every row was the ground once. The largest panel covers ${best === 1 ? '1 tile' : `${best} tiles`}.` : 'No tile is free, so no bar ever grew. The answer is 0.', vars: { best }, roof: { ...named(roof), tone: { good: top } }, heights: { cells: heights, tone: {}, at: {} } }
        return best
      },
      code: {
        python: `
def largest_panel(roof):
    cols = len(roof[0])
    heights = [0] * cols
    best = 0
    for row in roof:
        for c in range(cols):
            if row[c] == "1":
                heights[c] += 1                         #@ grow
            else:
                heights[c] = 0                          #@ fall
        for c in range(cols):
            low = heights[c]
            for left in range(c, -1, -1):
                if heights[left] == 0:
                    break
                low = min(low, heights[left])           #@ low
                best = max(best, low * (c - left + 1))  #@ best
    return best                                         #@ done
`,
        js: `
function largestPanel(roof) {
  const cols = roof[0].length;
  const heights = Array(cols).fill(0);
  let best = 0;
  for (const row of roof) {
    for (let c = 0; c < cols; c++) {
      if (row[c] === "1") heights[c]++;                 //@ grow
      else heights[c] = 0;                              //@ fall
    }
    for (let c = 0; c < cols; c++) {
      let low = heights[c];
      for (let left = c; left >= 0 && heights[left] > 0; left--) {
        low = Math.min(low, heights[left]);             //@ low
        best = Math.max(best, low * (c - left + 1));    //@ best
      }
    }
  }
  return best;                                          //@ done
}
`,
        java: `
class Solution {
  static int largestPanel(String[] roof) {
    int cols = roof[0].length(), best = 0;
    int[] heights = new int[cols];
    for (String row : roof) {
      for (int c = 0; c < cols; c++) {
        if (row.charAt(c) == '1') heights[c]++;             //@ grow
        else heights[c] = 0;                                //@ fall
      }
      for (int c = 0; c < cols; c++) {
        int low = heights[c];
        for (int left = c; left >= 0 && heights[left] > 0; left--) {
          low = Math.min(low, heights[left]);               //@ low
          best = Math.max(best, low * (c - left + 1));      //@ best
        }
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int largestPanel(const vector<string>& roof) {
  int cols = roof[0].size(), best = 0;
  vector<int> heights(cols, 0);
  for (const string& row : roof) {
    for (int c = 0; c < cols; c++) {
      if (row[c] == '1') heights[c]++;                      //@ grow
      else heights[c] = 0;                                  //@ fall
    }
    for (int c = 0; c < cols; c++) {
      int low = heights[c];
      for (int left = c; left >= 0 && heights[left] > 0; left--) {
        low = min(low, heights[left]);                      //@ low
        best = max(best, low * (c - left + 1));             //@ best
      }
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
    {
      id: 'bars-and-a-stack',
      name: 'Turn rows into bars and keep a stack',
      time: 'O(r · c)', space: 'O(c)',
      cost: 'In every row each bar goes onto the stack at most once and is taken off once. So a row costs about 2 · c steps, however the bars look.',
      idea: [
        'The bars are the same as before: for each column the number of free tiles from this row upwards. For one row the largest rectangle under the bars can be found in a single walk from left to right.',
        'Keep a stack of open panels. Each entry is a height and the column where a panel of this height can begin. From bottom to top the heights rise.',
        'A lower bar ends all panels that are higher. Take them off the stack and work out their areas: height times the columns from their beginning up to here. The new panel can begin where the last one that was taken off began. Behind the last column act as if a bar of height 0 came, so that every panel gets closed.',
      ],
      right: 'The largest panel on a row has the height of its lowest bar and cannot grow to either side. So on its left there is a lower bar or the edge, and that is where its entry begins. On its right a lower bar comes, and exactly then the entry is taken off and its area worked out.',
      use: 'For large grids. The walk over the bars is the solution for the largest rectangle under a skyline, once for each row.',
      views: { roof: { type: 'grid', label: 'roof, 1 = free tile' }, heights: { type: 'row', bars: true, label: 'free tiles from this row upwards' }, open: { type: 'stack', label: 'open panels: height from column' } },
      *steps({ roof }) {
        const cols = roof[0].length, heights = Array(cols).fill(0)
        let best = 0, top = [], open = []
        const draw = (at, say, r, tone, bars, c, fresh) => ({ at, say, vars: { ...(r < roof.length && { r }), best }, roof: { ...named(roof), tone: { gone: block(r + 1, 0, roof.length - 1, cols - 1), ...tone } }, heights: { cells: heights, tone: bars, at: c === undefined ? {} : { c } }, open: { cells: open.map(([start, h]) => `${h} from ${start}`), tone: fresh ? { now: [open.length - 1] } : {} } })
        for (const [r, row] of roof.entries()) {
          for (const c of range(0, cols)) heights[c] = row[c] === '1' ? heights[c] + 1 : 0
          open = []
          yield draw([...(row.includes('1') ? ['grow'] : []), ...(row.includes('0') ? ['fall'] : [])], `The ground is row ${r}. ${r ? 'Bars grow by 1 above a 1 and fall to 0 at a 0.' : 'The bars show how many free tiles lie above one another.'} Now walk over them from left to right, with an empty stack.`, r, { pair: block(0, 0, r, cols - 1).filter(([y, x]) => y > r - heights[x]) }, {})
          for (let c = 0; c <= cols; c++) {
            const h = c < cols ? heights[c] : 0, closed = []
            let start = c
            while (open.length && open.at(-1)[1] >= h) { const [s, high] = open.pop(); start = s; closed.push([s, high, high * (c - s)]) }
            if (h) open.push([start, h])
            if (!closed.length) {
              if (c < cols) yield draw(h ? 'open' : 'none', h ? `Column ${c} has ${h}. ${open.length > 1 ? `That is higher than ${open.at(-2)[1]}, so all open panels go on` : 'No panel is open'}. A panel of height ${h} can begin here.` : `Column ${c} has 0. No panel is open and none can begin here.`, r, { now: h ? block(r - h + 1, c, r, c) : [[r, c]] }, { now: [c] }, c, h)
              continue
            }
            const old = best, [s, high, area] = closed.reduce((a, b) => (b[2] > a[2] ? b : a)), list = block(r - high + 1, s, r, c - 1)
            if (area > best) { best = area; top = list }
            const equal = c < cols && closed[0][1] === h
            const why = c === cols ? 'The row ends, so every open panel ends too' : equal && closed.length === 1 ? `Column ${c} has ${h} as well. Take the panel off and let it go on` : `Column ${c} has ${h}. ${closed.length === 1 ? 'One panel is higher and ends' : `${closed.length} panels ${closed.at(-1)[1] === h ? 'are at least as high' : 'are higher'} and end`}`
            yield draw(h ? ['close', 'open'] : 'close', `${why}: ${both(closed.map(([a, b, x]) => `${b} · ${c - a} = ${x}`))}${beats(area, old)}.${h && !equal ? ` Height ${h} can begin at column ${start}.` : ''}`, r, { [area > old ? 'good' : 'pair']: list }, { [area > old ? 'good' : 'pair']: range(s, c), now: c < cols ? [c] : [] }, c < cols ? c : undefined, h)
          }
        }
        yield draw('done', best ? `Every row was the ground once. The largest panel covers ${best === 1 ? '1 tile' : `${best} tiles`}.` : 'No tile is free, so no panel was ever open. The answer is 0.', roof.length, { good: top }, {})
        return best
      },
      code: {
        python: `
def largest_panel(roof):
    cols = len(roof[0])
    heights = [0] * cols
    best = 0
    for row in roof:
        for c in range(cols):
            if row[c] == "1":
                heights[c] += 1                         #@ grow
            else:
                heights[c] = 0                          #@ fall
        stack = []                                      # (start, height), heights rise
        for c in range(cols + 1):
            height = heights[c] if c < cols else 0      #@ none
            start = c
            while stack and stack[-1][1] >= height:
                start, high = stack.pop()               #@ close
                best = max(best, high * (c - start))    #@ close
            if height > 0:
                stack.append((start, height))           #@ open
    return best                                         #@ done
`,
        js: `
function largestPanel(roof) {
  const cols = roof[0].length;
  const heights = Array(cols).fill(0);
  let best = 0;
  for (const row of roof) {
    for (let c = 0; c < cols; c++) {
      if (row[c] === "1") heights[c]++;                 //@ grow
      else heights[c] = 0;                              //@ fall
    }
    const stack = [];                                   // [start, height], heights rise
    for (let c = 0; c <= cols; c++) {
      const height = c < cols ? heights[c] : 0;         //@ none
      let start = c;
      while (stack.length > 0 && stack[stack.length - 1][1] >= height) {
        const [from, high] = stack.pop();               //@ close
        best = Math.max(best, high * (c - from));       //@ close
        start = from;
      }
      if (height > 0) stack.push([start, height]);      //@ open
    }
  }
  return best;                                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestPanel(String[] roof) {
    int cols = roof[0].length(), best = 0;
    int[] heights = new int[cols];
    for (String row : roof) {
      for (int c = 0; c < cols; c++) {
        if (row.charAt(c) == '1') heights[c]++;             //@ grow
        else heights[c] = 0;                                //@ fall
      }
      Deque<int[]> stack = new ArrayDeque<>();              // {start, height}, heights rise
      for (int c = 0; c <= cols; c++) {
        int height = c < cols ? heights[c] : 0;             //@ none
        int start = c;
        while (!stack.isEmpty() && stack.peek()[1] >= height) {
          int[] panel = stack.pop();                        //@ close
          best = Math.max(best, panel[1] * (c - panel[0]));   //@ close
          start = panel[0];
        }
        if (height > 0) stack.push(new int[] {start, height});   //@ open
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int largestPanel(const vector<string>& roof) {
  int cols = roof[0].size(), best = 0;
  vector<int> heights(cols, 0);
  for (const string& row : roof) {
    for (int c = 0; c < cols; c++) {
      if (row[c] == '1') heights[c]++;                      //@ grow
      else heights[c] = 0;                                  //@ fall
    }
    vector<pair<int, int>> stack;                           // {start, height}, heights rise
    for (int c = 0; c <= cols; c++) {
      int height = c < cols ? heights[c] : 0;               //@ none
      int start = c;
      while (!stack.empty() && stack.back().second >= height) {
        auto [from, high] = stack.back();                   //@ close
        stack.pop_back();
        best = max(best, high * (c - from));                //@ close
        start = from;
      }
      if (height > 0) stack.push_back({start, height});     //@ open
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for the largest square only',
      js: `
function largestPanel(roof) {
  const side = roof.map((row) => [...row].map(Number));
  let best = 0;
  side.forEach((row, r) => row.forEach((x, c) => {
    if (x && r && c) row[c] = 1 + Math.min(row[c - 1], side[r - 1][c], side[r - 1][c - 1]);
    best = Math.max(best, row[c] ** 2);
  }));
  return best;
}
`,
    },
    {
      name: 'Takes the longest line of ones',
      js: `
function largestPanel(roof) {
  const down = [...roof[0]].map((_, c) => roof.map((row) => row[c]).join(''));
  return Math.max(...[...roof, ...down].flatMap((line) => line.split('0').map((part) => part.length)));
}
`,
    },
    {
      name: 'Lets a bar go on above a 0',
      js: `
function largestPanel(roof) {
  const heights = Array(roof[0].length).fill(0);
  let best = 0;
  for (const row of roof) {
    [...row].forEach((x, c) => { heights[c] += Number(x); });
    heights.forEach((low, c) => { for (let left = c; left >= 0; left--) { low = Math.min(low, heights[left]); best = Math.max(best, low * (c - left + 1)); } });
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the panels that are still open at the end of a row',
      js: `
function largestPanel(roof) {
  const heights = Array(roof[0].length).fill(0);
  let best = 0;
  for (const row of roof) {
    const stack = [];
    for (let c = 0; c < row.length; c++) {
      heights[c] = row[c] === '1' ? heights[c] + 1 : 0;
      let start = c;
      while (stack.length && stack.at(-1)[1] > heights[c]) { const [from, high] = stack.pop(); best = Math.max(best, high * (c - from)); start = from; }
      if (heights[c] && stack.at(-1)?.[1] !== heights[c]) stack.push([start, heights[c]]);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Solving the task for squares', text: 'For squares there is a short rule with three neighbours. It says nothing about rectangles, because width and height are independent of each other there.', wrong: 'Looks for the largest square only', shows: { roof: ['111'] } },
    { title: 'Not letting the bar fall to 0', text: 'A 0 in the ground row carries no panel, no matter how many ones lie above it. The bar has to begin again from 0.', wrong: 'Lets a bar go on above a 0', shows: { roof: ['1', '0', '1'] } },
    { title: 'Leaving panels open', text: 'If the bars rise up to the last column, nothing ends the panels. One more bar of height 0 behind the last column closes them all.', wrong: 'Forgets the panels that are still open at the end of a row', shows: { roof: ['11', '11'] } },
    { title: 'Letting the new panel begin at its own column', text: 'If higher bars were taken off before it, a lower panel also fits under them. So it begins where the last of them began.' },
    { title: 'Taking the longest line of ones', text: 'A line of ones is a panel that is only one tile wide. The largest panel is often made of shorter lines that lie side by side.', wrong: 'Takes the longest line of ones', shows: { roof: ['111', '110'] } },
  ],
  questions: [
    { q: 'Why is every row used as the ground once, and not only the last one?', a: 'The largest panel may end anywhere, and below it there can be zeros. In the last row its bars would be cut off. In the row on which it stands they have their full height.' },
    { q: 'Can I get the position of the panel too?', a: 'Yes. Whenever the best area grows, note the row, the height, the beginning column and the current column. From these four numbers you have both corners.' },
    { q: 'What happens with bars of equal height?', a: 'The first one is taken off and its area worked out too early, with too few columns. But the new entry takes over its beginning, so the full area comes later. Nothing is lost.' },
    { q: 'Does the table of totals help with other questions?', a: 'Yes, whenever you need the sum of many rectangles in a grid that does not change. Here it only answers whether a rectangle is full of ones.' },
  ],
  related: ['largest-rectangle-under-a-skyline', 'sums-of-rectangles-in-a-grid'],
}
