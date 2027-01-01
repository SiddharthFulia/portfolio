const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const places = (n) => `${n} ${n === 1 ? 'place' : 'places'}`
const highest = (row, left, right) => range(left, right + 1).reduce((a, c) => (row[c] > row[a] ? c : a), left)
const around = (heights, [top, left, bottom, right], r, c) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([u, v]) => u >= top && u <= bottom && v >= left && v <= right)
const isSummit = (heights, area, r, c) => around(heights, area, r, c).every(([u, v]) => heights[u][v] < heights[r][c])

// sizes of a map for n areas: 1,000 rows and 200 columns for 20,000 of them
const sizes = (n) => [Math.min(1000, Math.max(1, n / 20 | 0)), Math.min(200, Math.max(1, Math.ceil(n / 100)))]
// one even, one odd in turn, so that neighbours are never equal
const hills = (r, rows, cols, top) => range(0, rows).map((y) => range(0, cols).map((x) => 2 * r.int(0, top) + ((x + y) % 2)))
// areas that leave out only a little at the borders
const wide = (r, n, rows, cols, off = 50, side = 0) => range(0, n).map(() => {
  const top = r.int(0, Math.min(off, rows - 1 >> 1)), left = r.int(0, Math.min(side, cols - 1 >> 1))
  return [top, left, rows - 1 - r.int(0, Math.min(off, rows - 1 >> 1)), cols - 1 - r.int(0, Math.min(side, cols - 1 >> 1))]
})
function anyArea(r, rows, cols) {
  const [top, bottom] = [r.int(0, rows - 1), r.int(0, rows - 1)].sort((a, b) => a - b), [left, right] = [r.int(0, cols - 1), r.int(0, cols - 1)].sort((a, b) => a - b)
  return [top, left, bottom, right]
}

// the map: what is not in the rows top to bottom of this area is pale
function map(heights, [top, left, bottom, right], tone = {}) {
  const gone = heights.flatMap((row, r) => row.flatMap((_, c) => (r < top || r > bottom || c < left || c > right ? [[r, c]] : [])))
  return { rows: heights, top: range(0, heights[0].length), left: range(0, heights.length), tone: { gone, ...tone } }
}

export default {
  rank: 8018,
  title: 'A summit in a grid',
  known: ['local maximum', 'divide and conquer'],
  also: ['find a peak element in two dimensions', '2D peak finding', 'local maximum in a matrix'],
  level: 'hard',
  sections: ['matrices'],
  parts: { 'binary-search': 'sorted-matrix' },
  tags: ['binary search', 'matrix', 'divide and conquer'],
  topics: ['searching', 'divide-conquer'],
  about: 'Thousands of groups each get a part of a hilly park. Find a square for every flag that is higher than its neighbours, without looking at most of them.',

  task: [
    'A hilly park is divided into squares. `heights[r][c]` is the height of the square in row `r` and column `c`, in centimetres. Two squares that share a side are never equally high.',
    'Many groups come to play. Each gets a rectangle of squares as its area, written as `[top, left, bottom, right]`: its first row, its first column, its last row and its last column. All four belong to it, and counting begins with 0. Areas may overlap.',
    'Each group puts up its flag on a summit, a square higher than those above, below, left and right of it. Only squares of its own area count. Return `[row, column]` of a summit for every area, in the order of `areas`. If an area has several, any of them is right.',
  ],
  call: {
    name: 'findSummits',
    takes: {
      heights: { type: 'int[][]', label: 'Heights, row by row', min: 0, max: 1000000, least: 1, upTo: 1000, most: 6 },
      areas: { type: 'int[][]', label: 'Areas: top, left, bottom, right', min: 0, max: 999, least: 1, upTo: 20000, most: 3 },
    },
    gives: 'int[][]',
    valid({ heights, areas }) {
      const rows = heights.length, cols = heights[0].length
      if (!cols || heights.some((row) => row.length !== cols)) return 'Heights: all rows need the same number of squares, at least one.'
      if (cols > 200) return 'Heights: at most 200 squares in a row.'
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (heights[r][c] === heights[r + 1]?.[c] || (c + 1 < cols && heights[r][c] === heights[r][c + 1])) return `Heights: the square in row ${r}, column ${c} is as high as a neighbour. That is not allowed.`
      for (const a of areas) {
        if (a.length !== 4) return 'Areas: each one needs four numbers, top, left, bottom and right.'
        if (a[2] >= rows || a[3] >= cols) return `Areas: [${a.join(', ')}] ends outside of the park.`
        if (a[0] > a[2] || a[1] > a[3]) return `Areas: [${a.join(', ')}] ends before it begins.`
      }
    },
  },
  same: (got, want, { heights, areas }) => Array.isArray(got) && got.length === areas.length && areas.every((area, i) => {
    const p = got[i]
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isInteger)) return false
    return p[0] >= area[0] && p[0] <= area[2] && p[1] >= area[1] && p[1] <= area[3] && isSummit(heights, area, p[0], p[1])
  }),
  examples: [
    { in: { heights: [[0, 15, 24, 23, 28], [5, 8, 29, 44, 35], [18, 39, 2, 31, 20], [49, 42, 17, 16, 47], [34, 33, 32, 13, 4], [9, 38, 7, 22, 25]], areas: [[0, 0, 5, 4], [2, 1, 5, 3]] }, out: [[3, 0], [3, 1]], why: 'The first area is the whole park. The 49 in row 3 is higher than 18, 42 and 34 around it, and the 44 in row 1 would be right as well. In the second area the 42 is a summit, because the 49 beside it lies outside.' },
    { in: { heights: [[6, 3, 8]], areas: [[0, 0, 0, 1], [0, 1, 0, 1], [0, 0, 0, 2]] }, out: [[0, 0], [0, 1], [0, 2]], why: 'The second area is a single square, and that is always a summit. In the third one both ends are right.' },
    { in: { heights: [[2, 5], [7, 4], [6, 9]], areas: [[0, 0, 2, 1]] }, out: [[0, 1]], why: 'The 5 is higher than 2 and 4. The 7 and the 9 are summits too.' },
  ],
  limits: [
    { is: '1 to 1,000 rows and 1 to 200 columns', so: 'An area can have 200,000 squares. Looking at all of them takes a moment, for one group.', met: ({ heights }) => heights.length === 1000 && heights[0].length === 200 },
    { is: '1 to 20,000 areas', so: 'If each of them is that large, there are 4 billion squares to look at. So there is no time to go through a whole area for every group.' },
    { is: 'Heights from 0 to 1,000,000, neighbours never equal', so: 'From every square it goes either up or down to the next one. The highest square of an area is always a summit.' },
  ],
  hints: [
    'Look at one row in the middle of the area. Which of its squares could be a summit, and what can still be in the way?',
    'Take the highest square of this row. It is higher than left and right. If the one below is higher still, what do you know about the part below?',
    'The highest square of the lower part is then higher than the whole middle row. So there is a summit below, and the upper half can go.',
  ],
  asks: {
    views: { map: { type: 'grid', label: 'heights', look: 'map' } },
    *steps({ heights, areas }) {
      yield { say: 'A park with 6 rows and 5 columns. The first group gets all of it.', map: map(heights, areas[0]) }
      yield { say: 'The 49 is higher than 18 above, 42 on the right and 34 below. That is a summit.', map: map(heights, areas[0], { good: [[3, 0]], pair: [[2, 0], [3, 1], [4, 0]] }) }
      yield { say: 'The 29 is higher than 24 and 8 and 2, but the 44 is beside it. That is none.', map: map(heights, areas[0], { bad: [[1, 2]], pair: [[0, 2], [1, 1], [2, 2]], now: [[1, 3]] }) }
      yield { say: 'The second group gets rows 2 to 5 and columns 1 to 3. Nothing outside of them counts.', map: map(heights, areas[1]) }
      yield { say: 'So the 42 is a summit here. The 49 on its left belongs to somebody else.', map: map(heights, areas[1], { good: [[3, 1]], pair: [[2, 1], [3, 2], [4, 1]] }) }
    },
  },
  hidden: [
    { name: 'A single square', in: { heights: [[17]], areas: [[0, 0, 0, 0]] }, breaks: 'Looking at a row below that does not exist. One square without neighbours is a summit.' },
    { name: 'A single row', in: { heights: [[4, 9, 6, 11, 3, 7]], areas: [[0, 2, 0, 5], [0, 4, 0, 5], [0, 0, 0, 1]] }, breaks: 'Counting columns from the beginning of the area. The 11 stands in column 3 of the park.', catches: ['Counts from the corner of the area'] },
    { name: 'A single column', in: { heights: [[5], [8], [2], [9], [12], [1]], areas: [[0, 0, 5, 0], [2, 0, 3, 0], [5, 0, 5, 0]] }, breaks: 'Going on below the area. In the second one the 9 is the summit, and the 12 under it does not count.', catches: ['Climbs over the border of the area', 'Counts from the corner of the area'] },
    { name: 'The ridge turns away', in: { heights: [[12, 11, 20, 3], [1, 14, 5, 18], [4, 15, 0, 9], [21, 2, 13, 6]], areas: [[0, 0, 3, 3]] }, breaks: 'Cutting off rows and columns with one look. What goes up to the right may turn upwards there, into the part that has just been cut off.', catches: ['Halves rows and columns at once'] },
    { name: 'A low peak in the row', in: { heights: [[18, 9, 10, 11], [5, 4, 1, 14]], areas: [[0, 0, 1, 3]] }, breaks: 'Going down from any peak of the row. The 11 leads to the 14, but the lower row has a second peak, and above that one there is the 18.', catches: ['Takes any peak of the middle row'] },
    { name: 'Another low peak', in: { heights: [[26, 25, 24], [23, 0, 5], [22, 21, 20]], areas: [[0, 0, 2, 2]] }, breaks: 'Losing what is known about the row that was cut off. Only its highest square says something about all others.' },
    { name: 'Two equal heights in one row', in: { heights: [[9, 2, 9], [4, 1, 12], [7, 3, 6]], areas: [[0, 0, 1, 2], [0, 0, 2, 2], [0, 1, 1, 2]] }, breaks: 'Checking one of the two nines and returning the other. Below the second one there is a 12.' },
    { name: 'Higher ground behind every border', in: { heights: [[90, 80, 70, 80, 90], [80, 11, 24, 15, 80], [70, 22, 13, 26, 70], [80, 17, 28, 19, 80], [90, 80, 70, 80, 90]], areas: [[1, 1, 3, 3], [2, 2, 2, 2], [1, 1, 1, 3]] }, breaks: 'Comparing with squares of others. Around these areas everything is higher.', catches: ['Searches the whole width of the park', 'Climbs over the border of the area', 'Counts from the corner of the area'] },
    { name: 'Lowest and highest heights', in: { heights: [[0, 1000000, 0], [1000000, 0, 999999]], areas: [[0, 0, 1, 2], [0, 2, 1, 2], [0, 0, 0, 0]] }, breaks: 'Beginning the search for the highest square with a 0 or a place that belongs to no area.' },
    { name: 'Many small areas', size: 20000, make(r, n) { const [rows, cols] = sizes(n); return { heights: hills(r, rows, cols, 30), areas: range(0, n).map(() => { const top = r.int(0, rows - 1), left = r.int(0, cols - 1); return [top, left, Math.min(rows - 1, top + r.int(0, 3)), Math.min(cols - 1, left + r.int(0, 3))] }) } }, breaks: 'Going over the border. Nearly every area here has a higher square right beside it.', catches: ['Searches the whole width of the park', 'Climbs over the border of the area', 'Counts from the corner of the area'] },
    { name: 'Largest size, by chance', size: 20000, make(r, n) { const [rows, cols] = sizes(n); return { heights: hills(r, rows, cols, 499999), areas: wide(r, n, rows, cols, 20, 5) } }, breaks: 'Looking at all squares of every area. That makes almost 4 billion.', catches: ['highest-of-all'] },
    { name: 'Largest size, one long winding path', size: 20000, make: 'worst', breaks: 'Climbing uphill step by step. The path winds through the whole park, and each walk takes up to 100,000 steps.', catches: ['highest-of-all', 'climb-uphill'] },
    { name: 'Largest size, one big mountain', size: 20000, make(r, n) { const [rows, cols] = sizes(n); return { heights: range(0, rows).map((y) => range(0, cols).map((x) => 900000 - 700 * Math.abs(y - (rows >> 1)) - 3 * Math.abs(x - (cols >> 1)))), areas: wide(r, n, rows, cols, 20, 5) } }, breaks: 'Walking from a corner to the top for each group, nearly 600 steps every time. In Python that is too much.', catches: ['highest-of-all', 'climb-uphill: python'] },
    { name: 'A large park, areas of all sizes', size: 20000, make(r, n) { const [rows, cols] = sizes(n); return { heights: hills(r, rows, cols, 499999), areas: range(0, Math.max(1, n >> 2)).map(() => anyArea(r, rows, cols)) } }, breaks: 'Mixing up the numbers of an area. Here none of the four borders is the same for all.', catches: ['highest-of-all: python'] },
  ],
  random(r, n) {
    if (n > 8) { const [rows, cols] = sizes(n); return { heights: hills(r, rows, cols, 499999), areas: range(0, n).map(() => anyArea(r, rows, cols)) } }
    const rows = r.int(1, 6), cols = r.int(1, 6)
    return { heights: hills(r, rows, cols, r.pick([2, 9, 25])), areas: range(0, n ?? r.int(1, 3)).map(() => anyArea(r, rows, cols)) }
  },
  // one path through all even rows, and a deep ditch between them that is closed but for one end
  worst(n) {
    const [rows, cols] = sizes(n), heights = range(0, rows).map((y) => range(0, cols).map((x) => (x + y) % 2))
    let far = 0
    for (let y = 0; y < rows; y++) {
      const right = y % 4 === 0, row = range(0, cols).map((i) => (right ? i : cols - 1 - i))
      for (const x of y % 2 ? [y % 4 === 1 ? cols - 1 : 0] : row) heights[y][x] = 100 + 9 * far++
    }
    return { heights, areas: range(0, n).map((i) => [Math.min(i % 40, rows - 1 >> 1), 0, rows - 1 - Math.min(i % 30, rows - 1 >> 1), cols - 1]) }
  },

  approaches: [
    {
      id: 'highest-of-all',
      name: 'Take the highest square of the area',
      time: 'O(a · r · c)', space: 'O(1)',
      growth: false,
      cost: 'a is the number of areas, r and c are their rows and columns. An area of 1,000 by 200 has 200,000 squares, and 20,000 of them make 4 billion looks.',
      idea: [
        'The highest square of an area is higher than all its neighbours, so it is a summit for sure.',
        'Go through the area row by row and keep the highest square seen so far.',
      ],
      right: 'No square of the area is higher than the one found. Its neighbours are not equally high either, because that is ruled out. So all of them are lower, and nothing else is asked for.',
      use: 'For a few areas, or if you need the highest square and not only some summit.',
      views: { map: { type: 'grid', label: 'heights', look: 'map' } },
      *steps({ heights, areas }) {
        const summits = []
        for (const [i, area] of areas.entries()) {
          const [top, left, bottom, right] = area
          let best = [top, left]
          yield { at: 'begin', say: `Area ${i + 1}: rows ${top} to ${bottom}, columns ${left} to ${right}. Look at all ${places((bottom - top + 1) * (right - left + 1))}.`, vars: { top, left, bottom, right }, map: map(heights, area) }
          for (const r of range(top, bottom + 1)) {
            const c = highest(heights[r], left, right), better = heights[r][c] > heights[best[0]][best[1]], old = heights[best[0]][best[1]]
            if (better) best = [r, c]
            const row = range(left, right + 1).filter((x) => x !== best[1] || r !== best[0]).map((x) => [r, x])
            yield { at: ['look', ...(better ? ['better'] : [])], say: better ? `Row ${r}: the ${heights[r][c]} is higher than ${old}. Keep it.` : r === top ? `Row ${r}: nothing is higher than the ${old} at its beginning.` : `Row ${r}: the highest here is ${heights[r][c]}, and ${old} stays the best.`, vars: { best }, map: map(heights, area, { pair: row, now: [best] }) }
          }
          summits.push(best)
          yield { at: 'found', say: `${heights[best[0]][best[1]]} is the highest square of area ${i + 1}, so nothing around it is higher.`, vars: { best }, map: map(heights, area, { good: [best] }) }
        }
        yield { at: 'done', say: `All areas have a summit: ${summits.map(([r, c]) => `row ${r}, column ${c}`).join('; ')}.`, vars: {} }
        return summits
      },
      code: {
        python: `
def find_summits(heights, areas):
    summits = []
    for top, left, bottom, right in areas:            #@ begin
        best = [top, left]                            #@ begin
        for r in range(top, bottom + 1):
            for c in range(left, right + 1):
                if heights[r][c] > heights[best[0]][best[1]]:   #@ look
                    best = [r, c]                     #@ better
        summits.append(best)                          #@ found
    return summits                                    #@ done
`,
        js: `
function findSummits(heights, areas) {
  const summits = [];
  for (const [top, left, bottom, right] of areas) {   //@ begin
    let best = [top, left];                           //@ begin
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        if (heights[r][c] > heights[best[0]][best[1]]) {   //@ look
          best = [r, c];                              //@ better
        }
      }
    }
    summits.push(best);                               //@ found
  }
  return summits;                                     //@ done
}
`,
        java: `
class Solution {
  static int[][] findSummits(int[][] heights, int[][] areas) {
    int[][] summits = new int[areas.length][];
    for (int i = 0; i < areas.length; i++) {
      int top = areas[i][0], left = areas[i][1], bottom = areas[i][2], right = areas[i][3];   //@ begin
      int[] best = {top, left};                       //@ begin
      for (int r = top; r <= bottom; r++) {
        for (int c = left; c <= right; c++) {
          if (heights[r][c] > heights[best[0]][best[1]]) {   //@ look
            best = new int[] {r, c};                  //@ better
          }
        }
      }
      summits[i] = best;                              //@ found
    }
    return summits;                                   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> findSummits(const vector<vector<int>>& heights,
                                const vector<vector<int>>& areas) {
  vector<vector<int>> summits;
  for (auto& area : areas) {
    int top = area[0], left = area[1], bottom = area[2], right = area[3];   //@ begin
    vector<int> best = {top, left};                   //@ begin
    for (int r = top; r <= bottom; r++) {
      for (int c = left; c <= right; c++) {
        if (heights[r][c] > heights[best[0]][best[1]]) {   //@ look
          best = {r, c};                              //@ better
        }
      }
    }
    summits.push_back(best);                          //@ found
  }
  return summits;                                     //@ done
}
`,
      },
    },
    {
      id: 'climb-uphill',
      name: 'Climb until nothing around is higher',
      time: 'O(a · r · c)', space: 'O(1)',
      growth: false,
      cost: 'On a slope a walk takes at most r + c steps. But a path can wind through every second row, and then it has about half of all squares: 100,000 steps for one of 20,000 areas.',
      idea: [
        'Stand in the upper left corner of the area and look at the up to four squares around you. Go to the highest of them, if it is higher than your own.',
        'Repeat that until all squares around you are lower. Then you stand on a summit.',
      ],
      right: 'Each step leads to a higher square, so you never come back to one where you have been. The area has only so many squares, and the walk must end. It can only end where no square around is higher, and that is what a summit means.',
      use: 'When the land is smooth or quite random and walks are short. Also when you can only look at the squares around you, as in the search for a good setting by trying small changes.',
      views: { map: { type: 'grid', label: 'heights and the walk', look: 'map' } },
      *steps({ heights, areas }) {
        const summits = []
        for (const [i, area] of areas.entries()) {
          const [top, left, bottom, right] = area, way = [[top, left]]
          yield { at: 'begin', say: `Area ${i + 1}: rows ${top} to ${bottom}, columns ${left} to ${right}. Begin in the upper left corner, at ${heights[top][left]}.`, vars: { top, left, bottom, right }, map: map(heights, area, { now: [[top, left]] }) }
          while (true) {
            const [r, c] = way.at(-1), near = around(heights, area, r, c), next = near.reduce((a, b) => (heights[b[0]][b[1]] > heights[a[0]][a[1]] ? b : a), [r, c])
            if (next[0] === r && next[1] === c) break
            way.push(next)
            yield { at: ['look', 'step'], say: `Around the ${heights[r][c]} the highest is ${heights[next[0]][next[1]]}. Go there.`, vars: { r: next[0], c: next[1] }, map: map(heights, area, { kept: way.slice(0, -1), now: [next], pair: near.filter(([u, v]) => (u !== next[0] || v !== next[1]) && !way.some((w) => w[0] === u && w[1] === v)) }) }
          }
          const [r, c] = way.at(-1), near = around(heights, area, r, c)
          summits.push([r, c])
          yield { at: ['look', 'found'], say: near.length ? `Everything around the ${heights[r][c]} is lower. That is a summit.` : `The ${heights[r][c]} has no neighbours in this area. That is a summit.`, vars: { r, c }, map: map(heights, area, { kept: way.slice(0, -1), good: [[r, c]], pair: near.filter(([u, v]) => !way.some((w) => w[0] === u && w[1] === v)) }) }
        }
        yield { at: 'done', say: `All areas have a summit: ${summits.map(([r, c]) => `row ${r}, column ${c}`).join('; ')}.`, vars: {} }
        return summits
      },
      code: {
        python: `
def find_summits(heights, areas):
    summits = []
    for top, left, bottom, right in areas:            #@ begin
        r, c, moving = top, left, True                #@ begin
        while moving:
            best_r, best_c = r, c
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if top <= y <= bottom and left <= x <= right:
                    if heights[y][x] > heights[best_r][best_c]:   #@ look
                        best_r, best_c = y, x
            moving = best_r != r or best_c != c
            r, c = best_r, best_c                     #@ step
        summits.append([r, c])                        #@ found
    return summits                                    #@ done
`,
        js: `
const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]];

function findSummits(heights, areas) {
  const summits = [];
  for (const [top, left, bottom, right] of areas) {   //@ begin
    let r = top, c = left, moving = true;             //@ begin
    while (moving) {
      let bestR = r, bestC = c;
      for (const [down, over] of AROUND) {
        const y = r + down, x = c + over;
        if (y < top || y > bottom || x < left || x > right) continue;
        if (heights[y][x] > heights[bestR][bestC]) {  //@ look
          bestR = y;
          bestC = x;
        }
      }
      moving = bestR !== r || bestC !== c;
      r = bestR;                                      //@ step
      c = bestC;                                      //@ step
    }
    summits.push([r, c]);                             //@ found
  }
  return summits;                                     //@ done
}
`,
        java: `
class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int[][] findSummits(int[][] heights, int[][] areas) {
    int[][] summits = new int[areas.length][];
    for (int i = 0; i < areas.length; i++) {
      int top = areas[i][0], left = areas[i][1], bottom = areas[i][2], right = areas[i][3];   //@ begin
      int r = top, c = left;                          //@ begin
      boolean moving = true;
      while (moving) {
        int bestR = r, bestC = c;
        for (int[] move : AROUND) {
          int y = r + move[0], x = c + move[1];
          if (y < top || y > bottom || x < left || x > right) continue;
          if (heights[y][x] > heights[bestR][bestC]) {   //@ look
            bestR = y;
            bestC = x;
          }
        }
        moving = bestR != r || bestC != c;
        r = bestR;                                    //@ step
        c = bestC;                                    //@ step
      }
      summits[i] = new int[] {r, c};                  //@ found
    }
    return summits;                                   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> findSummits(const vector<vector<int>>& heights,
                                const vector<vector<int>>& areas) {
  const int AROUND[4][2] = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  vector<vector<int>> summits;
  for (auto& area : areas) {
    int top = area[0], left = area[1], bottom = area[2], right = area[3];   //@ begin
    int r = top, c = left;                            //@ begin
    bool moving = true;
    while (moving) {
      int bestR = r, bestC = c;
      for (auto& move : AROUND) {
        int y = r + move[0], x = c + move[1];
        if (y < top || y > bottom || x < left || x > right) continue;
        if (heights[y][x] > heights[bestR][bestC]) {  //@ look
          bestR = y;
          bestC = x;
        }
      }
      moving = bestR != r || bestC != c;
      r = bestR;                                      //@ step
      c = bestC;                                      //@ step
    }
    summits.push_back({r, c});                        //@ found
  }
  return summits;                                     //@ done
}
`,
      },
    },
    {
      id: 'halve-the-rows',
      name: 'Halve the rows by the highest of the middle one',
      time: 'O(a · c · log r)', space: 'O(1)',
      growth: false,
      cost: 'a is the number of areas, r and c are their rows and columns. For 1,000 rows ten looks along a row of 200 squares are enough, so 2,000 squares and not 200,000.',
      idea: [
        'Take the middle row of the area and find its highest square. Left and right of it everything is lower. Only the squares above and below can still be higher.',
        'Look at the one below. If it is higher, go on with the rows below and forget the middle row and all above. If it is lower, forget everything below and keep the middle row as the last one.',
        'Each look halves the rows. When only one is left, its highest square is a summit.',
      ],
      right: 'Look at the last row that is left, and its highest square. Left and right of it are lower, as it is the highest. Was the row below ever cut off? Then because this same square had been found as the highest before, and the one under it was lower. Was the row above cut off? Then some square of the last row was higher than the highest one above. Our square is at least as high as that one, so it is higher than the whole row above. All four sides are lower.',
      use: 'When any local maximum will do and looking costs something. The highest of a whole row is what makes it work, a single square says too little.',
      views: { map: { type: 'grid', label: 'heights, and the rows that are left', look: 'map' } },
      *steps({ heights, areas }) {
        const summits = []
        for (const [i, area] of areas.entries()) {
          let [top, left, bottom, right] = area
          const strip = (tone) => map(heights, [top, left, bottom, right], tone)
          yield { at: 'begin', say: `Area ${i + 1}: rows ${top} to ${bottom}, columns ${left} to ${right}. ${top === bottom ? 'That is one row already.' : 'A summit is somewhere in it, so halve the rows.'}`, vars: { top, left, bottom, right }, map: strip({}) }
          while (top < bottom) {
            const middle = Math.floor((top + bottom) / 2), c = highest(heights[middle], left, right), here = heights[middle][c], below = heights[middle + 1][c], down = below > here
            yield { at: 'look', say: `The highest in row ${middle} is ${here}. Below it there is ${below}, and that is ${down ? 'higher' : 'lower'}.`, vars: { top, bottom, middle, highest: c }, map: strip({ pair: range(left, right + 1).filter((x) => x !== c).map((x) => [middle, x]), now: [[middle, c]], [down ? 'bad' : 'kept']: [[middle + 1, c]] }) }
            if (down) top = middle + 1; else bottom = middle
            const rows = top === bottom ? `Row ${top} is left` : `Rows ${top} ${bottom - top === 1 ? 'and' : 'to'} ${bottom} are left`
            yield { at: down ? 'down' : 'stay', say: down ? `The ${below} beats the whole row ${middle}, so a summit lies further down. ${rows}.` : `Nothing in the rows below is needed, the ${here} holds them off. ${rows}.`, vars: { top, bottom, middle }, map: strip({ now: [[down ? middle + 1 : middle, c]] }) }
          }
          const c = highest(heights[top], left, right)
          summits.push([top, c])
          yield { at: 'found', say: `The highest in row ${top} is ${heights[top][c]}. That is a summit of area ${i + 1}.`, vars: { top, bottom }, map: map(heights, area, { good: [[top, c]], pair: around(heights, area, top, c) }) }
        }
        yield { at: 'done', say: `All areas have a summit: ${summits.map(([r, c]) => `row ${r}, column ${c}`).join('; ')}.`, vars: {} }
        return summits
      },
      code: {
        python: `
def find_summits(heights, areas):
    summits = []
    for top, left, bottom, right in areas:            #@ begin
        while top < bottom:
            middle = (top + bottom) // 2              #@ look
            highest = highest_in(heights[middle], left, right)   #@ look
            if heights[middle + 1][highest] > heights[middle][highest]:
                top = middle + 1                      #@ down
            else:
                bottom = middle                       #@ stay
        summits.append([top, highest_in(heights[top], left, right)])   #@ found
    return summits                                    #@ done

def highest_in(row, left, right):
    return row.index(max(row[left:right + 1]), left)
`,
        js: `
function findSummits(heights, areas) {
  const summits = [];
  for (let [top, left, bottom, right] of areas) {     //@ begin
    while (top < bottom) {
      const middle = (top + bottom) >> 1;             //@ look
      const highest = highestIn(heights[middle], left, right);   //@ look
      if (heights[middle + 1][highest] > heights[middle][highest]) top = middle + 1;   //@ down
      else bottom = middle;                           //@ stay
    }
    summits.push([top, highestIn(heights[top], left, right)]);   //@ found
  }
  return summits;                                     //@ done
}

function highestIn(row, left, right) {
  let highest = left;
  for (let c = left + 1; c <= right; c++) if (row[c] > row[highest]) highest = c;
  return highest;
}
`,
        java: `
class Solution {
  static int[][] findSummits(int[][] heights, int[][] areas) {
    int[][] summits = new int[areas.length][];
    for (int i = 0; i < areas.length; i++) {
      int top = areas[i][0], left = areas[i][1], bottom = areas[i][2], right = areas[i][3];   //@ begin
      while (top < bottom) {
        int middle = (top + bottom) / 2;              //@ look
        int highest = highestIn(heights[middle], left, right);   //@ look
        if (heights[middle + 1][highest] > heights[middle][highest]) top = middle + 1;   //@ down
        else bottom = middle;                         //@ stay
      }
      summits[i] = new int[] {top, highestIn(heights[top], left, right)};   //@ found
    }
    return summits;                                   //@ done
  }

  static int highestIn(int[] row, int left, int right) {
    int highest = left;
    for (int c = left + 1; c <= right; c++) if (row[c] > row[highest]) highest = c;
    return highest;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int highestIn(const vector<int>& row, int left, int right) {
  int highest = left;
  for (int c = left + 1; c <= right; c++) if (row[c] > row[highest]) highest = c;
  return highest;
}

vector<vector<int>> findSummits(const vector<vector<int>>& heights,
                                const vector<vector<int>>& areas) {
  vector<vector<int>> summits;
  for (auto& area : areas) {
    int top = area[0], left = area[1], bottom = area[2], right = area[3];   //@ begin
    while (top < bottom) {
      int middle = (top + bottom) / 2;                //@ look
      int highest = highestIn(heights[middle], left, right);   //@ look
      if (heights[middle + 1][highest] > heights[middle][highest]) top = middle + 1;   //@ down
      else bottom = middle;                           //@ stay
    }
    summits.push_back({top, highestIn(heights[top], left, right)});   //@ found
  }
  return summits;                                     //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Halves rows and columns at once',
      js: `
function findSummits(heights, areas) {
  return areas.map(([top, left, bottom, right]) => {
    while (top < bottom || left < right) {
      const r = (top + bottom) >> 1, c = (left + right) >> 1, here = heights[r][c];
      if (r < bottom && heights[r + 1][c] > here) top = r + 1;
      else bottom = r;
      if (c < right && heights[r][c + 1] > here) left = c + 1;
      else right = c;
    }
    return [top, left];
  });
}
`,
    },
    {
      name: 'Takes any peak of the middle row',
      js: `
function findSummits(heights, areas) {
  const peakIn = (row, left, right) => {
    while (left < right) {
      const c = (left + right) >> 1;
      if (row[c + 1] > row[c]) left = c + 1;
      else right = c;
    }
    return left;
  };
  return areas.map(([top, left, bottom, right]) => {
    while (top < bottom) {
      const middle = (top + bottom) >> 1, c = peakIn(heights[middle], left, right);
      if (heights[middle + 1][c] > heights[middle][c]) top = middle + 1;
      else bottom = middle;
    }
    return [top, peakIn(heights[top], left, right)];
  });
}
`,
    },
    {
      name: 'Searches the whole width of the park',
      js: `
function findSummits(heights, areas) {
  const highestIn = (row) => row.indexOf(Math.max(...row));
  return areas.map(([top, left, bottom]) => {
    while (top < bottom) {
      const middle = (top + bottom) >> 1, c = highestIn(heights[middle]);
      if (heights[middle + 1][c] > heights[middle][c]) top = middle + 1;
      else bottom = middle;
    }
    return [top, highestIn(heights[top])];
  });
}
`,
    },
    {
      name: 'Counts from the corner of the area',
      js: `
function findSummits(heights, areas) {
  const highestIn = (row, left, right) => {
    let highest = left;
    for (let c = left; c <= right; c++) if (row[c] > row[highest]) highest = c;
    return highest;
  };
  return areas.map(([top, left, bottom, right]) => {
    const first = top;
    while (top < bottom) {
      const middle = (top + bottom) >> 1, c = highestIn(heights[middle], left, right);
      if (heights[middle + 1][c] > heights[middle][c]) top = middle + 1;
      else bottom = middle;
    }
    return [top - first, highestIn(heights[top], left, right) - left];
  });
}
`,
    },
    {
      name: 'Climbs over the border of the area',
      js: `
function findSummits(heights, areas) {
  const at = (r, c) => heights[r]?.[c] ?? -1;
  return areas.map(([top, left]) => {
    let r = top, c = left;
    for (;;) {
      const [y, x] = [[r, c], [r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].reduce((a, b) => (at(...b) > at(...a) ? b : a));
      if (y === r && x === c) return [r, c];
      r = y;
      c = x;
    }
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting off two sides with one look', text: 'If the square on the right is higher, the way up leads to the right at first. But it may turn and leave the quarter you have kept. One square proves something about its own row only if it is the highest of it.', wrong: 'Halves rows and columns at once', shows: { heights: [[2, 7, 8, 9], [11, 6, 15, 20], [18, 5, 0, 21]], areas: [[0, 0, 2, 3]] } },
    { title: 'Taking a peak of the row and not its highest square', text: 'Finding a peak of a row takes only a few looks, and that is tempting. But when the row is cut off, you must know that something below is higher than all of it. A low peak does not tell you that.', wrong: 'Takes any peak of the middle row', shows: { heights: [[22, 13, 14, 15], [7, 6, 3, 18]], areas: [[0, 0, 1, 3]] } },
    { title: 'Forgetting left and right of the area', text: 'The rows are halved, and the columns stay the same all the time. So it is quickly overlooked that the search along a row has to begin at `left` and end at `right`.', wrong: 'Searches the whole width of the park', shows: { heights: [[30, 5, 8, 1], [27, 10, 3, 6]], areas: [[0, 1, 1, 2]] } },
    { title: 'Returning places within the area', text: 'Whoever cuts out the area first counts rows and columns from its corner. The answer wants them as in the park, so add `top` and `left` again.', wrong: 'Counts from the corner of the area', shows: { heights: [[1, 4, 7], [6, 9, 2], [3, 12, 5]], areas: [[1, 1, 2, 2]] } },
  ],
  questions: [
    { q: 'Why halve the rows and not the columns?', a: 'Both are right. Here an area has up to 1,000 rows and 200 columns. Halving the rows costs ten looks along 200 squares, halving the columns eight looks along 1,000. And a row lies together in memory, a column does not.' },
    { q: 'Could I compare the highest squares of two neighbouring rows?', a: 'Yes. If the highest of the next row is higher than the highest of this one, go down, otherwise stay. Then you look for a peak in the list of the highest squares per row. It takes twice as many looks.' },
    { q: 'Is halving the only quick way?', a: 'No. The highest square of an area is a summit too, and a table can find it: note for every column the highest square of each stretch of 1, 2, 4, 8 … rows. For a whole park that is about 2 million entries. Then an area needs two looks per column, as two such stretches cover its rows. That costs memory, and halving does without.' },
    { q: 'What happens if neighbours may be equal?', a: 'Then there may be no summit at all, think of a flat park. And a flat piece tells you nothing about where it goes up, so in the worst case every square has to be seen.' },
    { q: 'Can it be done with even fewer looks?', a: 'Yes, by cutting rows and columns in turn and keeping the highest square seen on all cuts. For a square area of n by n that takes a small multiple of n looks without the logarithm. It is much easier to get wrong.' },
    { q: 'Why is climbing so much slower here, when it finds a summit as well?', a: 'It is quick on most maps, by chance a walk ends after a few steps. But nothing stops a map from having one path that winds through half of its squares. A limit on the time has to hold for that map too.' },
  ],
  related: ['find-a-peak', 'find-a-number-in-a-sorted-grid', 'sums-of-rectangles-in-a-grid'],
}
