const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const edges = (list) => [...new Set(list)].sort((a, b) => a - b)
const over = ([l, b, r, t], x, y) => l <= x && x < r && b <= y && y < t
const cutsOf = (beds) => ({ xs: edges(beds.flatMap((s) => [s[0], s[2]])), ys: edges(beds.flatMap((s) => [s[1], s[3]])) })
// Every single metre as long as the garden is small
const metresOf = (beds) => { const { xs, ys } = cutsOf(beds); return xs.at(-1) - xs[0] > 10 || ys.at(-1) - ys[0] > 9 ? { xs, ys } : { xs: range(xs[0], xs.at(-1) + 1), ys: range(ys[0], ys.at(-1) + 1) } }
// The garden from above, the highest row on top. Each cell says how many beds lie on it. tone gets the column, the row from below and this number
function garden(beds, { xs, ys }, tone = () => undefined) {
  const low = ys.slice(0, -1).reverse(), tones = {}
  const rows = low.map((y, r) => xs.slice(0, -1).map((x, c) => {
    const n = beds.filter((s) => over(s, x, y)).length, t = tone(c, ys.length - 2 - r, n)
    if (t) (tones[t] ??= []).push([r, c])
    return n || ''
  }))
  return { rows, left: low, top: xs.slice(0, -1), tone: tones }
}
const turned = (beds) => beds.map(([l, b, r, t]) => [b, l, t, r])
const covered = (stretches) => { let sum = 0, end = -Infinity; for (const [a, b] of [...stretches].sort((p, q) => p[0] - q[0])) if (b > end) { sum += b - Math.max(a, end); end = b } return sum }
const GROUND = { garden: { type: 'grid', label: 'number of beds on each square metre' } }
// What lies beside the line at x (or at y, when the garden is turned): cells with soil on one side only are marked
function beside(beds, all, at, turn, marked = 'now', other = 'pair') {
  const along = turn ? all.ys : all.xs, c = along.indexOf(at), soil = (p, q) => (turn ? beds.some((s) => over(s, all.xs[q], all.ys[p])) : beds.some((s) => over(s, all.xs[p], all.ys[q])))
  const has = (p, q) => p >= 0 && p + 1 < along.length && soil(p, q)
  return garden(beds, all, (x, y, n) => { const p = turn ? y : x, q = turn ? x : y; if (!n || (p !== c && p !== c - 1)) return undefined; return has(c - 1, q) !== has(c, q) ? marked : other })
}

export default {
  rank: 30015,
  title: 'Length of the outline of many rectangles',
  known: ['perimeter of the union of rectangles', 'sweep line'],
  also: ['union perimeter', 'outline of overlapping rectangles', 'scanline with a segment tree', 'border of a union'],
  level: 'very hard',
  sections: ['range-queries'],
  parts: { geometry: 'turning-and-sweeping', 'range-queries': 'range-updates' },
  tags: ['geometry', 'sweep line', 'segment tree', 'coordinate compression'],
  topics: ['segment-trees', 'sorting'],
  about: 'Thousands of upright rectangles grow together into one shape. How long is its border, holes in the middle included?',

  task: [
    'A gardener digs flower beds into a lawn. Every bed is a rectangle `[left, bottom, right, top]` in whole metres, parallel to the edges of the garden. Beds may overlap in any way, and beds that touch grow together into one.',
    'Wherever soil meets lawn, a metal edging is put into the ground. That includes the border around a piece of lawn that is closed in by beds on all sides. Between two beds that touch along a side there is none.',
    'Return how many metres of edging are needed.',
  ],
  call: {
    name: 'edgingNeeded',
    takes: { beds: { type: 'int[][]', label: 'Flower beds', min: -1000000000, max: 1000000000, least: 1, upTo: 20000, wide: 4, most: 4 } },
    gives: 'long',
    valid({ beds }) {
      if (beds.some((s) => s.length !== 4)) return 'Every bed needs four numbers: left, bottom, right, top.'
      if (beds.some((s) => s[0] >= s[2] || s[1] >= s[3])) return 'Every bed needs left below right and bottom below top.'
    },
  },
  examples: [
    { in: { beds: [[1, 0, 5, 6], [3, 0, 8, 5], [8, 2, 10, 7]] }, out: 34, why: 'The three beds have 20, 20 and 14 metres of border, together 54. Inside the shape 20 of them are not needed.' },
    { in: { beds: [[0, 0, 7, 2], [0, 5, 7, 6], [0, 1, 1, 6], [5, 1, 7, 6]] }, out: 40, why: 'The four beds close in a piece of lawn of 4 by 3 metres. Outside there are 26 metres of edging, inside 14.' },
    { in: { beds: [[0, 0, 3, 4], [3, 0, 5, 4]] }, out: 18, why: 'The beds share a whole side and become one bed of 5 by 4. Nothing stands between them.' },
  ],
  limits: [
    { is: '1 to 20,000 beds', so: 'Their edges cut the garden into up to 1.6 billion cells. Going through all beds at each edge is too slow as well.' },
    { is: 'All numbers from -1,000,000,000 to 1,000,000,000', so: 'One bed alone can need 8 billion metres. That is more than 32 bits hold.' },
  ],
  hints: [
    'Split the edging into the upright pieces and the level ones. If you can add up the upright ones, turn the garden by swapping x and y, and do the same once more.',
    'Move an upright line from left to right. It is covered by soil on some stretches. Where exactly does upright edging stand, and how long is it when one bed begins?',
    'The covered length goes up by what the new bed covers for the first time, and that is the edging at its left side. What has to come first when one bed ends where another one begins?',
  ],
  asks: {
    views: GROUND,
    *steps({ beds }) {
      const all = metresOf(beds), { xs, ys } = all, soil = (c, r) => c >= 0 && r >= 0 && c + 1 < xs.length && r + 1 < ys.length && beds.some((s) => over(s, xs[c], ys[r]))
      yield { say: 'Three beds in a lawn. Each cell is one square metre and shows how many beds lie on it.', garden: garden(beds, all) }
      yield { say: 'The first bed alone would need 20 metres. But a part of its border lies inside the second one, where no lawn is.', garden: garden(beds, all, (c, r) => (over(beds[0], xs[c], ys[r]) ? (beds.some((s, i) => i && over(s, xs[c], ys[r])) ? 'bad' : 'now') : undefined)) }
      yield { say: 'Edging stands only where soil meets lawn. These are the square metres with lawn beside them.', garden: garden(beds, all, (c, r, n) => (n && !(soil(c - 1, r) && soil(c + 1, r) && soil(c, r - 1) && soil(c, r + 1)) ? 'good' : undefined)) }
      yield { say: 'Going once around the whole shape, this makes 34 metres of edging.', garden: garden(beds, all, (c, r, n) => (n ? 'good' : undefined)) }
    },
  },
  hidden: [
    { name: 'A single bed', in: { beds: [[-3, -7, 2, -1]] }, breaks: 'A sweep that starts at 0. This bed lies below zero and needs 22 metres.' },
    { name: 'Only the corners touch', in: { beds: [[0, 3, 2, 5], [2, 0, 6, 3], [6, 3, 7, 4]] }, breaks: 'Treating a shared corner like a shared side. These beds meet in single points only, so each keeps its whole border.', catches: ['Measures the box around all beds'] },
    { name: 'The same bed four times', in: { beds: [[1, 1, 6, 4], [1, 1, 6, 4], [1, 1, 6, 4], [1, 1, 6, 4]] }, breaks: 'Taking away overlaps in pairs only. Four equal beds make six pairs, and then far too much is taken away.', catches: ['Takes away overlaps in pairs only', 'Adds up the borders of all beds'] },
    { name: 'One inside another', in: { beds: [[2, 2, 4, 5], [0, 0, 9, 7]] }, breaks: 'Counting edging in the middle of a bed. The small one lies completely inside the large one.', catches: ['Adds up the borders of all beds'] },
    { name: 'Two new ones at the end of the first', in: { beds: [[0, 0, 4, 6], [4, 0, 8, 2], [4, 2, 8, 6]] }, breaks: 'Letting a bed end before the next ones begin at the same place. For a moment there seems to be lawn, and 12 metres too many are counted.', catches: ['Lets beds end before others begin'] },
    { name: 'Side by side, but shifted', in: { beds: [[0, 0, 3, 4], [3, 2, 6, 8], [6, 1, 8, 3]] }, breaks: 'Touching sides of different heights. Only the part that both share needs no edging.', catches: ['Lets beds end before others begin', 'Measures the box around all beds'] },
    { name: 'One square metre of lawn', in: { beds: [[0, 0, 2, 1], [2, 0, 3, 2], [1, 2, 3, 3], [0, 1, 1, 3]] }, breaks: 'Forgetting lawn that is closed in. Four beds run round one square metre, which needs 4 metres of its own.', catches: ['Leaves out the lawn inside'] },
    { name: 'A frame that overlaps', in: { beds: [[0, 0, 9, 2], [0, 6, 9, 8], [0, 0, 2, 8], [7, 0, 9, 8]] }, breaks: 'Walking around the outside only. Inside there is a piece of lawn with 18 metres of border.', catches: ['Leaves out the lawn inside'] },
    { name: 'Three on top of each other', in: { beds: [[0, 2, 9, 5], [3, 0, 6, 8], [2, 1, 7, 7]] }, breaks: 'Taking away overlaps in pairs only. In the middle all three lie on one place, so too much goes away.', catches: ['Takes away overlaps in pairs only'] },
    { name: 'The largest garden', in: { beds: [[-1000000000, -1000000000, 1000000000, 999999999], [-5, -1000000000, 8, 1000000000]] }, breaks: 'Lengths in 32 bits. The edging is 8 billion metres long.', catches: ['Keeps lengths in 32 bits'] },
    { name: 'A hundred beds', size: 100, make: (r, n) => ({ beds: r.list(n, () => { const x = r.int(-40, 40), y = r.int(-40, 40); return [x, y, x + r.int(1, 25), y + r.int(1, 25)] }) }), breaks: 'A solution that only fits a few beds. Here dozens of edges lie on the same line, and single metres of lawn are left between the beds.', catches: ['Lets beds end before others begin', 'Leaves out the lawn inside', 'Takes away overlaps in pairs only'] },
    { name: 'Largest size, a lattice', size: 20000, make: (r, n) => { const k = n / 2, s = 50000, far = 1000000000; return { beds: r.shuffle(range(0, k).flatMap((i) => { const a = i * 4 * s - far; return [[-far, a, far, a + s], [a, -far, a + s, far]] })) } }, want: ({ beds }) => { const k = beds.length / 2; return 50000 * (4 * k * (4 * k + 1) - 4 * k * k) }, breaks: 'Following each piece of the border. There are almost 100 million pieces of lawn, each one closed in on its own.', catches: ['mark-the-cells: js, python, cpp', 'ask-at-each-edge', 'Keeps lengths in 32 bits', 'Leaves out the lawn inside'], near: ['mark-the-cells: java'] },
    { name: 'Largest size, stairs on all sides', size: 20000, make: (r, n) => ({ beds: range(0, n).map((i) => [-(i + 1) * 50000, -(n - i) * 50000, (i + 1) * 50000, (n - i) * 50000]) }), want: ({ beds }) => 8 * 50000 * beds.length, breaks: 'Going through all open beds at each edge. In the middle all 20,000 are open at the same time.', catches: ['mark-the-cells', 'ask-at-each-edge', 'Keeps lengths in 32 bits'] },
    { name: 'Largest size, one long staircase', size: 20000, make: (r, n) => ({ beds: r.shuffle(range(0, n).map((i) => [i * 90000 - 900000000, i * 80000 - 1000000000, (i + 1) * 90000 - 900000000, i * 80000 - 700000000])) }), want: ({ beds }) => 2 * (beds.length * 90000 + (beds.length - 1) * 80000 + 300000000), breaks: 'A wrong order of ends and beginnings. Each bed begins where the last one ends, a bit higher, and all of them become one.', catches: ['mark-the-cells: python', 'ask-at-each-edge', 'Lets beds end before others begin'], near: ['mark-the-cells: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 20000, make: 'random', breaks: 'Cells between all edges, or all beds at each edge. That would be 1.6 billion cells, and as many looks.', catches: ['mark-the-cells', 'ask-at-each-edge', 'Keeps lengths in 32 bits'] },
  ],
  random(r, n) {
    if (n) return { beds: r.list(n, () => { const far = r.chance(0.02) ? 300000000 : 15000000, x = r.int(-1000000000, 990000000), y = r.int(-1000000000, 990000000); return [x, y, Math.min(1000000000, x + r.int(1, far)), Math.min(1000000000, y + r.int(1, far))] }) }
    return { beds: r.list(r.int(2, 4), () => { const x = r.int(0, 7), y = r.int(0, 6); return [x, y, r.int(x + 1, Math.min(9, x + 6)), r.int(y + 1, Math.min(8, y + 5))] }) }
  },
  // Like stairs on all four sides: wide and low beds at one end of the list, narrow and high ones at the other
  worst: (n) => ({ beds: range(0, n).map((i) => [-(i + 1), -(n - i), i + 1, n - i]) }),

  approaches: [
    {
      id: 'mark-the-cells',
      name: 'Mark the cells and compare neighbours',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n beds have up to 2n different edges in each direction, which makes 4n² cells. Each of the n beds may cover most of them.',
      idea: [
        'Draw the lines of all edges right across the garden. They cut it into cells of different sizes, and each cell is either all soil or all lawn. So mark the cells under each bed.',
        'Edging stands between a marked cell and an unmarked one. Go through all cells and compare each with its left and its lower neighbour. If they differ, add the height or the width of the cell.',
        'One more row and column of lawn on each side spares you the special cases at the outer edge.',
      ],
      right: 'All edges of beds are lines of the drawing, so no border runs through the inside of a cell. The border between soil and lawn is made up of sides between two neighbouring cells, and such a side belongs to it exactly if one cell is marked and the other is not. Each side is looked at once.',
      use: 'For up to a few hundred beds. The cells also tell you where the closed pieces of lawn are.',
      views: { garden: { type: 'grid', label: 'number of beds on each cell' } },
      *steps({ beds }) {
        const cuts = cutsOf(beds), { xs, ys } = cuts, soil = (c, r) => c >= 0 && r >= 0 && c + 1 < xs.length && r + 1 < ys.length && beds.some((s) => over(s, xs[c], ys[r]))
        yield { at: 'edges', say: `The edges cut the garden at x = ${xs.join(', ')} and at y = ${ys.join(', ')}. That gives ${xs.length - 1} columns and ${ys.length - 1} rows.`, vars: {}, garden: garden(beds, cuts) }
        for (const [i, s] of beds.entries()) yield { at: 'mark', say: `Bed ${i + 1} reaches from ${s[0]} to ${s[2]} across and from ${s[1]} to ${s[3]} upwards. Mark its cells.`, vars: {}, garden: garden(beds, cuts, (c, r) => (over(s, xs[c], ys[r]) ? 'now' : beds.slice(0, i).some((b) => over(b, xs[c], ys[r])) ? 'good' : undefined)) }
        let total = 0
        for (let c = 0; c < xs.length; c++) {
          const up = range(0, ys.length - 1).filter((r) => soil(c - 1, r) !== soil(c, r)).reduce((sum, r) => sum + ys[r + 1] - ys[r], 0), last = c === xs.length - 1
          const level = last ? 0 : range(0, ys.length).filter((r) => soil(c, r - 1) !== soil(c, r)).length, wide = last ? 0 : xs[c + 1] - xs[c]
          total += up + level * wide
          yield { at: ['compare', ...(up ? ['upright'] : []), ...(level ? ['level'] : [])], say: last ? `Behind the last column there is only lawn. ${some(up, 'metre')} of upright edging ${up === 1 ? 'closes' : 'close'} the beds, so the total is ${total}.` : `Column from ${xs[c]} to ${xs[c + 1]}: ${some(up, 'metre')} upright at its left side, and ${some(level, 'level piece')} of ${wide}. Total ${total}.`, vars: { total }, garden: garden(beds, cuts, (x, r, n) => (n && x === c ? 'now' : n && x < c ? 'good' : undefined)) }
        }
        yield { at: 'end', say: `All cells are compared with their neighbours. ${total} metres of edging are needed.`, vars: { total }, garden: garden(beds, cuts, (c, r, n) => (n ? 'good' : undefined)) }
        return total
      },
      code: {
        python: `
def edging_needed(beds):
    xs = sorted({x for left, _, right, _ in beds for x in (left, right)})    #@ edges
    ys = sorted({y for _, low, _, top in beds for y in (low, top)})          #@ edges
    at_x = {x: i for i, x in enumerate(xs)}
    at_y = {y: j for j, y in enumerate(ys)}
    # Cell i, j lies left of xs[i] and below ys[j], with lawn all around
    soil = [[False] * (len(ys) + 1) for _ in range(len(xs) + 1)]
    for left, bottom, right, top in beds:
        for i in range(at_x[left] + 1, at_x[right] + 1):
            for j in range(at_y[bottom] + 1, at_y[top] + 1):
                soil[i][j] = True                            #@ mark
    total = 0
    for i in range(1, len(xs) + 1):
        for j in range(1, len(ys) + 1):                      #@ compare
            if soil[i][j] != soil[i - 1][j]:
                total += ys[j] - ys[j - 1]                   #@ upright
            if soil[i][j] != soil[i][j - 1]:
                total += xs[i] - xs[i - 1]                   #@ level
    return total                                             #@ end
`,
        js: `
function edgingNeeded(beds) {
  const sorted = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = sorted(beds.flatMap((b) => [b[0], b[2]]));      //@ edges
  const ys = sorted(beds.flatMap((b) => [b[1], b[3]]));      //@ edges
  const atX = new Map(xs.map((x, i) => [x, i])), atY = new Map(ys.map((y, j) => [y, j]));
  // Cell i, j lies left of xs[i] and below ys[j], with lawn all around
  const soil = xs.concat(0).map(() => new Uint8Array(ys.length + 1));
  for (const [left, bottom, right, top] of beds) {
    for (let i = atX.get(left) + 1; i <= atX.get(right); i++) {
      for (let j = atY.get(bottom) + 1; j <= atY.get(top); j++) {
        soil[i][j] = 1;                                      //@ mark
      }
    }
  }
  let total = 0;
  for (let i = 1; i <= xs.length; i++) {
    for (let j = 1; j <= ys.length; j++) {                   //@ compare
      if (soil[i][j] !== soil[i - 1][j]) {
        total += ys[j] - ys[j - 1];                          //@ upright
      }
      if (soil[i][j] !== soil[i][j - 1]) {
        total += xs[i] - xs[i - 1];                          //@ level
      }
    }
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] edges(int[][] beds, int k) {
    return Arrays.stream(beds).flatMapToInt(b -> Arrays.stream(new int[] {b[k], b[k + 2]}))
        .distinct().sorted().toArray();
  }

  static long edgingNeeded(int[][] beds) {
    int[] xs = edges(beds, 0);                               //@ edges
    int[] ys = edges(beds, 1);                               //@ edges
    // Cell i, j lies left of xs[i] and below ys[j], with lawn all around
    boolean[][] soil = new boolean[xs.length + 1][ys.length + 1];
    for (int[] b : beds) {
      int left = Arrays.binarySearch(xs, b[0]), right = Arrays.binarySearch(xs, b[2]);
      int bottom = Arrays.binarySearch(ys, b[1]), top = Arrays.binarySearch(ys, b[3]);
      for (int i = left + 1; i <= right; i++) {
        for (int j = bottom + 1; j <= top; j++) {
          soil[i][j] = true;                                 //@ mark
        }
      }
    }
    long total = 0;
    for (int i = 1; i <= xs.length; i++) {
      for (int j = 1; j <= ys.length; j++) {                 //@ compare
        if (soil[i][j] != soil[i - 1][j]) {
          total += (long) ys[j] - ys[j - 1];                 //@ upright
        }
        if (soil[i][j] != soil[i][j - 1]) {
          total += (long) xs[i] - xs[i - 1];                 //@ level
        }
      }
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> edges(const vector<vector<int>>& beds, int k) {
  vector<long long> all;
  for (const auto& b : beds) all.insert(all.end(), {b[k], b[k + 2]});
  sort(all.begin(), all.end());
  all.erase(unique(all.begin(), all.end()), all.end());
  return all;
}

long long edgingNeeded(const vector<vector<int>>& beds) {
  vector<long long> xs = edges(beds, 0);                     //@ edges
  vector<long long> ys = edges(beds, 1);                     //@ edges
  auto place = [](const vector<long long>& list, int v) -> int {
    return lower_bound(list.begin(), list.end(), v) - list.begin();
  };
  // Cell i, j lies left of xs[i] and below ys[j], with lawn all around
  vector<vector<bool>> soil(xs.size() + 1, vector<bool>(ys.size() + 1));
  for (const auto& b : beds) {
    int right = place(xs, b[2]), bottom = place(ys, b[1]), top = place(ys, b[3]);
    for (int i = place(xs, b[0]) + 1; i <= right; i++) {
      for (int j = bottom + 1; j <= top; j++) {
        soil[i][j] = true;                                   //@ mark
      }
    }
  }
  long long total = 0;
  for (size_t i = 1; i <= xs.size(); i++) {
    for (size_t j = 1; j <= ys.size(); j++) {                //@ compare
      if (soil[i][j] != soil[i - 1][j]) {
        total += ys[j] - ys[j - 1];                          //@ upright
      }
      if (soil[i][j] != soil[i][j - 1]) {
        total += xs[i] - xs[i - 1];                          //@ level
      }
    }
  }
  return total;                                              //@ end
}
`,
      },
    },
    {
      id: 'ask-at-each-edge',
      name: 'Ask at each line who lies beside it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are up to 2n upright and 2n level lines. At each one all n beds are gone through three times, so 12n² looks, 4.8 billion for 20,000 beds.',
      idea: [
        'Upright edging can only stand on a line at which some bed begins or ends. Look at one such line. On its left some stretches are soil, on its right as well. Edging stands on those that are soil on one side only.',
        'You don’t need the stretches themselves for that, three lengths are enough: `left` covered by beds on the left of the line, `right` by beds on its right, and `both` by all of them together. Then `both − right` is soil on the left only and `both − left` on the right only.',
        'Add that up for all upright lines. Then swap x and y of all beds and do the same for the level ones.',
      ],
      right: 'A bed lies directly left of the line at x if it begins before x and ends at x or later, and directly right of it if it begins at x or before and ends later. A place on the line that is covered by both needs no edging, one covered by neither needs none either. So the edging is the length covered by any of them, minus the part of each side.',
      use: 'For a few thousand beds, with little to get wrong. A bed that ends where the next one begins needs no care here.',
      views: GROUND,
      *steps({ beds }) {
        const all = metresOf(beds), { xs, ys } = cutsOf(beds)
        let total = 0
        yield { at: 'total', say: `Begin with the upright edging. Beds begin or end at x = ${xs.join(', ')}.`, vars: { total }, garden: garden(beds, all) }
        for (const turn of [false, true]) {
          const now = turn ? turned(beds) : beds, lines = turn ? ys : xs
          let sum = 0
          for (const x of lines) {
            const part = (open) => covered(now.filter(open).map((s) => [s[1], s[3]]))
            const left = part((s) => s[0] < x && x <= s[2]), right = part((s) => s[0] <= x && x < s[2]), both = part((s) => s[0] <= x && x <= s[2])
            sum += 2 * both - left - right
            yield { at: ['ask', 'add'], say: turn ? `Level line at y = ${x}: soil on ${left} metres below, on ${right} above, on ${both} together. Edging 2 · ${both} − ${left} − ${right} = ${2 * both - left - right}.` : `Upright line at x = ${x}: soil on ${left} metres at its left, on ${right} at its right, on ${both} together. Edging 2 · ${both} − ${left} − ${right} = ${2 * both - left - right}.`, vars: { left, right, both, sum }, garden: beside(beds, all, x, turn) }
          }
          total += sum
          yield { at: turn ? ['level', 'end'] : 'upright', say: turn ? `That is ${some(sum, 'metre')} of level edging, and ${total} metres in all.` : `All upright lines are done: ${sum} metres. Now swap x and y and ask the same at y = ${ys.join(', ')}.`, vars: { total }, garden: garden(beds, all, (c, r, n) => (n ? 'good' : undefined)) }
        }
        return total
      },
      code: {
        python: `
def covered(beds):                       # beds from the lowest bottom to the highest
    length, end = 0, float('-inf')
    for _, bottom, _, top in beds:
        if top > end:
            length += top - max(bottom, end)
            end = top
    return length

def upright(beds):
    beds = sorted(beds, key=lambda b: b[1])
    total = 0
    for x in {x for b in beds for x in (b[0], b[2])}:
        left = covered([b for b in beds if b[0] < x <= b[2]])     #@ ask
        right = covered([b for b in beds if b[0] <= x < b[2]])    #@ ask
        both = covered([b for b in beds if b[0] <= x <= b[2]])    #@ ask
        total += 2 * both - left - right                          #@ add
    return total

def edging_needed(beds):
    total = 0                                                     #@ total
    total += upright(beds)                                        #@ upright
    total += upright([[b, l, t, r] for l, b, r, t in beds])       #@ level
    return total                                                  #@ end
`,
        js: `
function covered(beds, open) {           // beds from the lowest bottom to the highest
  let length = 0, end = -Infinity;
  for (const bed of beds) {
    if (!open(bed) || bed[3] <= end) continue;
    length += bed[3] - Math.max(bed[1], end);
    end = bed[3];
  }
  return length;
}

function upright(all) {
  const beds = [...all].sort((p, q) => p[1] - q[1]);
  let sum = 0;
  for (const x of new Set(beds.flatMap((b) => [b[0], b[2]]))) {
    const left = covered(beds, (b) => b[0] < x && x <= b[2]);     //@ ask
    const right = covered(beds, (b) => b[0] <= x && x < b[2]);    //@ ask
    const both = covered(beds, (b) => b[0] <= x && x <= b[2]);    //@ ask
    sum += 2 * both - left - right;                               //@ add
  }
  return sum;
}

function edgingNeeded(beds) {
  let total = 0;                                                  //@ total
  total += upright(beds);                                         //@ upright
  total += upright(beds.map(([l, b, r, t]) => [b, l, t, r]));     //@ level
  return total;                                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  // Beds from the lowest bottom to the highest. Those with b[0] < from and b[2] > to count
  static long covered(int[][] beds, long from, long to) {
    long length = 0, end = Long.MIN_VALUE;
    for (int[] b : beds) {
      if (b[0] >= from || b[2] <= to || b[3] <= end) continue;
      length += b[3] - Math.max(b[1], end);
      end = b[3];
    }
    return length;
  }

  static long upright(int[][] all) {
    int[][] beds = all.clone();
    Arrays.sort(beds, (p, q) -> Integer.compare(p[1], q[1]));
    Set<Long> lines = new HashSet<>();
    for (int[] b : beds) {
      lines.add((long) b[0]);
      lines.add((long) b[2]);
    }
    long sum = 0;
    for (long x : lines) {
      long left = covered(beds, x, x - 1);                        //@ ask
      long right = covered(beds, x + 1, x);                       //@ ask
      long both = covered(beds, x + 1, x - 1);                    //@ ask
      sum += 2 * both - left - right;                             //@ add
    }
    return sum;
  }

  static long edgingNeeded(int[][] beds) {
    long total = 0;                                               //@ total
    total += upright(beds);                                       //@ upright
    int[][] turned = new int[beds.length][];
    for (int i = 0; i < beds.length; i++) {
      int[] b = beds[i];
      turned[i] = new int[] {b[1], b[0], b[3], b[2]};
    }
    total += upright(turned);                                     //@ level
    return total;                                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <set>
#include <vector>
using namespace std;

using Beds = vector<vector<int>>;

// Beds from the lowest bottom to the highest. Those with b[0] < from and b[2] > to count
long long covered(const Beds& beds, long long from, long long to) {
  long long length = 0, end = LLONG_MIN;
  for (const auto& b : beds) {
    if (b[0] >= from || b[2] <= to || b[3] <= end) continue;
    length += b[3] - max<long long>(b[1], end);
    end = b[3];
  }
  return length;
}

long long upright(Beds beds) {
  sort(beds.begin(), beds.end(),
       [](const auto& p, const auto& q) { return p[1] < q[1]; });
  set<long long> lines;
  for (const auto& b : beds) lines.insert({b[0], b[2]});
  long long sum = 0;
  for (long long x : lines) {
    long long left = covered(beds, x, x - 1);                     //@ ask
    long long right = covered(beds, x + 1, x);                    //@ ask
    long long both = covered(beds, x + 1, x - 1);                 //@ ask
    sum += 2 * both - left - right;                               //@ add
  }
  return sum;
}

long long edgingNeeded(const Beds& beds) {
  long long total = 0;                                            //@ total
  total += upright(beds);                                         //@ upright
  Beds turned;
  for (const auto& b : beds) turned.push_back({b[1], b[0], b[3], b[2]});
  total += upright(turned);                                       //@ level
  return total;                                                   //@ end
}
`,
      },
    },
    {
      id: 'watch-the-length-change',
      name: 'Watch how the covered length changes',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each bed comes once and goes once, in both directions. Each time some four nodes on each of the log n levels of a tree are touched, 15 levels for 20,000 beds.',
      idea: [
        'Sweep an upright line from left to right and keep the length that is covered by soil. When a bed begins, this length grows by exactly what had been lawn there. So much edging stands at its left side. When a bed ends, the length shrinks by what becomes lawn. So the upright edging is the sum of all changes, up or down.',
        'At one x all beginnings have to come before all ends. Otherwise a bed that is followed directly by another one seems to leave lawn for a moment.',
        'A tree over the heights keeps the length. A bed is noted at the few nodes that make up its height. A node with a bed noted is covered as a whole, any other one as far as its two children are. The covered length of everything stands at node 1.',
      ],
      right: 'Let L be the covered part just before x and R the one just after. First the beginnings add what is in R and not in L, then the ends take away what is in L and not in R. These two parts together are the places with soil on one side only, so the edging at x. In the tree a place is covered exactly if a node above it has a bed noted, as a bed leaves the same nodes to which it came.',
      use: 'The standard tool for very many rectangles. The same tree gives the covered area in one pass: the length times the way to the next edge.',
      views: { ...GROUND, tree: { type: 'tree', label: 'covered length of each stretch' } },
      *steps({ beds }) {
        const all = metresOf(beds)
        let total = 0
        yield { at: 'total', say: 'First comes the upright edging: a line moves from left to right over the garden.', vars: { total }, garden: garden(beds, all), tree: { cells: [0], kids: [[]], root: 0 } }
        for (const turn of [false, true]) {
          const now = turn ? turned(beds) : beds, cuts = edges(now.flatMap((s) => [s[1], s[3]]))
          let size = 1
          while (size < cuts.length - 1) size *= 2
          const wide = new Array(2 * size).fill(0), count = new Array(2 * size).fill(0), length = new Array(2 * size).fill(0), from = new Array(2 * size), to = new Array(2 * size)
          for (let i = 0; i < size; i++) { from[size + i] = cuts[Math.min(i, cuts.length - 1)]; to[size + i] = cuts[Math.min(i + 1, cuts.length - 1)]; wide[size + i] = to[size + i] - from[size + i] }
          for (let i = size - 1; i > 0; i--) { wide[i] = wide[2 * i] + wide[2 * i + 1]; from[i] = from[2 * i]; to[i] = to[2 * i + 1] }
          const refresh = (i) => { length[i] = count[i] > 0 ? wide[i] : i < size ? length[2 * i] + length[2 * i + 1] : 0 }
          const events = now.flatMap((s, i) => [[s[0], 0, i], [s[2], 1, i]]).sort((p, q) => p[0] - q[0] || p[1] - q[1])
          const draw = (hit = [], seen = []) => ({ cells: length.slice(1), kids: range(1, 2 * size).map((i) => (i < size ? [2 * i - 1, 2 * i] : [])), root: 0, notes: Object.fromEntries(range(1, 2 * size).filter((i) => wide[i]).map((i) => [i - 1, `${from[i]} to ${to[i]}`])), tone: { now: hit.map((i) => i - 1), pair: seen.filter((i) => !hit.includes(i)).map((i) => i - 1), good: range(1, 2 * size).filter((i) => count[i] > 0 && !hit.includes(i) && !seen.includes(i)).map((i) => i - 1) } })
          yield { at: ['build', 'sort'], say: `The ${turn ? 'left and right edges' : 'heights'} are cut at ${cuts.join(', ')}. Each leaf is one stretch between two cuts, and nothing is covered yet. Sort the edges, beginnings first.`, vars: { sum: 0 }, garden: garden(beds, all), tree: draw() }
          let sum = 0
          for (const [x, kind, b] of events) {
            const bed = now[b], before = length[1], lo = cuts.indexOf(bed[1]) + size, hi = cuts.indexOf(bed[3]) + size, hit = [], seen = []
            const old = new Set(range(1, 2 * size).filter((i) => i >= size && range(0, 20).some((k) => count[i >> k] > 0 && i >> k > 0)))
            const change = (i) => { count[i] += kind ? -1 : 1; refresh(i); hit.push(i) }
            for (let l = lo, r = hi; l < r; l >>= 1, r >>= 1) { if (l & 1) change(l++); if (r & 1) change(--r) }
            for (const start of [lo, hi - 1]) for (let i = start >> 1; i > 0; i >>= 1) { refresh(i); if (!seen.includes(i)) seen.push(i) }
            const fresh = range(size, 2 * size).filter((i) => wide[i] && old.has(i) !== range(0, 20).some((k) => i >> k > 0 && count[i >> k] > 0))
            const by = Math.abs(length[1] - before)
            sum += by
            // Of a bed that begins the cells behind the line are shown, of one that ends those before it
            const along = turn ? all.ys : all.xs, across = turn ? all.xs : all.ys, p = along.indexOf(x) - kind
            yield {
              at: ['note', 'lift', 'add'], say: `At ${turn ? 'y' : 'x'} = ${x} bed ${b + 1} ${kind ? 'ends' : 'begins'}. The covered length ${by === 0 ? `stays ${before}, so there is no edging here` : `goes from ${before} to ${length[1]}, so ${some(by, 'metre')} of edging ${by === 1 ? 'stands' : 'stand'} here`}.`, vars: { x, before, sum },
              garden: garden(beds, all, (c, r) => { const q = turn ? r : c, s = across[turn ? c : r]; if (q !== p || s < bed[1] || s >= bed[3]) return undefined; return fresh.some((i) => from[i] <= s && s < to[i]) ? 'now' : 'pair' }),
              tree: draw(hit, seen),
            }
          }
          total += sum
          yield { at: turn ? ['level', 'end'] : 'upright', say: turn ? `The level edging makes ${sum} metres. Together that is ${total}.` : `Together ${sum} metres of upright edging. For the level one swap x and y, so the line moves upwards now.`, vars: { total }, garden: garden(beds, all, (c, r, n) => (n ? 'good' : undefined)), tree: draw() }
        }
        return total
      },
      code: {
        python: `
def upright(beds):
    ys = sorted({y for b in beds for y in (b[1], b[3])})
    place = {y: i for i, y in enumerate(ys)}
    size = 1
    while size < len(ys) - 1:
        size *= 2
    wide, count, length = [0] * (2 * size), [0] * (2 * size), [0] * (2 * size)
    for i in range(len(ys) - 1):
        wide[size + i] = ys[i + 1] - ys[i]                   #@ build
    for i in range(size - 1, 0, -1):
        wide[i] = wide[2 * i] + wide[2 * i + 1]              #@ build

    def note(i, by):                     # a bed comes to node i, or leaves it
        count[i] += by                                       #@ note
        if count[i]:
            length[i] = wide[i]
        else:
            length[i] = length[2 * i] + length[2 * i + 1] if i < size else 0

    edges = [(b[0], 0, b[1], b[3]) for b in beds] + [(b[2], 1, b[1], b[3]) for b in beds]
    edges.sort()                                             #@ sort
    total = 0
    for _, ends, bottom, top in edges:
        before, by = length[1], -1 if ends else 1
        low, high = place[bottom] + size, place[top] + size
        left, right = low, high
        while left < right:
            if left & 1:
                note(left, by)
                left += 1
            if right & 1:
                right -= 1
                note(right, by)
            left, right = left >> 1, right >> 1
        left, right = low >> 1, (high - 1) >> 1
        while left:                                          #@ lift
            if not count[left]:
                length[left] = length[2 * left] + length[2 * left + 1]
            if right != left and not count[right]:
                length[right] = length[2 * right] + length[2 * right + 1]
            left, right = left >> 1, right >> 1
        total += abs(length[1] - before)                     #@ add
    return total

def edging_needed(beds):
    total = 0                                                #@ total
    total += upright(beds)                                   #@ upright
    total += upright([[b, l, t, r] for l, b, r, t in beds])  #@ level
    return total                                             #@ end
`,
        js: `
function upright(beds) {
  const ys = [...new Set(beds.flatMap((b) => [b[1], b[3]]))].sort((p, q) => p - q);
  const place = new Map(ys.map((y, i) => [y, i]));
  let size = 1;
  while (size < ys.length - 1) size *= 2;
  const wide = new Array(2 * size).fill(0);      // length of the stretch of a node
  const count = new Array(2 * size).fill(0);     // beds noted at this node
  const length = new Array(2 * size).fill(0);    // covered part of its stretch
  for (let i = 0; i + 1 < ys.length; i++) wide[size + i] = ys[i + 1] - ys[i];       //@ build
  for (let i = size - 1; i > 0; i--) wide[i] = wide[2 * i] + wide[2 * i + 1];       //@ build

  function refresh(i) {
    if (count[i] > 0) length[i] = wide[i];
    else length[i] = i < size ? length[2 * i] + length[2 * i + 1] : 0;
  }
  function note(i, by) {
    count[i] += by;                                          //@ note
    refresh(i);
  }

  const edges = [];
  for (const [left, bottom, right, top] of beds) {
    edges.push([left, 0, bottom, top], [right, 1, bottom, top]);
  }
  edges.sort((p, q) => p[0] - q[0] || p[1] - q[1]);          //@ sort
  let sum = 0;
  for (const [x, ends, bottom, top] of edges) {
    const before = length[1], by = ends ? -1 : 1;
    const low = place.get(bottom) + size, high = place.get(top) + size;
    for (let l = low, r = high; l < r; l >>= 1, r >>= 1) {
      if (l & 1) note(l++, by);
      if (r & 1) note(--r, by);
    }
    for (let i = low >> 1; i > 0; i >>= 1) refresh(i);       //@ lift
    for (let i = (high - 1) >> 1; i > 0; i >>= 1) refresh(i);  //@ lift
    sum += Math.abs(length[1] - before);                     //@ add
  }
  return sum;
}

function edgingNeeded(beds) {
  let total = 0;                                             //@ total
  total += upright(beds);                                    //@ upright
  total += upright(beds.map(([l, b, r, t]) => [b, l, t, r]));  //@ level
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int size;
  static int[] count;                            // beds noted at each node
  static long[] wide, length;                    // its stretch, and the covered part

  static void refresh(int i) {
    if (count[i] > 0) length[i] = wide[i];
    else length[i] = i < size ? length[2 * i] + length[2 * i + 1] : 0;
  }

  static void note(int i, int by) {
    count[i] += by;                                          //@ note
    refresh(i);
  }

  static long upright(int[][] beds) {
    int[] ys = Arrays.stream(beds).flatMapToInt(b -> Arrays.stream(new int[] {b[1], b[3]}))
        .distinct().sorted().toArray();
    size = 1;
    while (size < ys.length - 1) size *= 2;
    count = new int[2 * size];
    wide = new long[2 * size];
    length = new long[2 * size];
    for (int i = 0; i + 1 < ys.length; i++) wide[size + i] = (long) ys[i + 1] - ys[i];  //@ build
    for (int i = size - 1; i > 0; i--) wide[i] = wide[2 * i] + wide[2 * i + 1];         //@ build

    List<int[]> edges = new ArrayList<>();
    for (int[] b : beds) {
      int low = Arrays.binarySearch(ys, b[1]) + size;
      int high = Arrays.binarySearch(ys, b[3]) + size;
      edges.add(new int[] {b[0], 0, low, high});
      edges.add(new int[] {b[2], 1, low, high});
    }
    edges.sort((p, q) -> p[0] != q[0] ? Integer.compare(p[0], q[0]) : p[1] - q[1]);     //@ sort
    long sum = 0;
    for (int[] e : edges) {
      long before = length[1];
      int by = e[1] == 1 ? -1 : 1;
      for (int l = e[2], r = e[3]; l < r; l >>= 1, r >>= 1) {
        if ((l & 1) == 1) note(l++, by);
        if ((r & 1) == 1) note(--r, by);
      }
      for (int i = e[2] >> 1; i > 0; i >>= 1) refresh(i);    //@ lift
      for (int i = (e[3] - 1) >> 1; i > 0; i >>= 1) refresh(i);  //@ lift
      sum += Math.abs(length[1] - before);                   //@ add
    }
    return sum;
  }

  static long edgingNeeded(int[][] beds) {
    long total = 0;                                          //@ total
    total += upright(beds);                                  //@ upright
    int[][] turned = new int[beds.length][];
    for (int i = 0; i < beds.length; i++) {
      int[] b = beds[i];
      turned[i] = new int[] {b[1], b[0], b[3], b[2]};
    }
    total += upright(turned);                                //@ level
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <cstdlib>
#include <vector>
using namespace std;

long long upright(const vector<vector<int>>& beds) {
  vector<long long> ys;
  for (const auto& b : beds) ys.insert(ys.end(), {b[1], b[3]});
  sort(ys.begin(), ys.end());
  ys.erase(unique(ys.begin(), ys.end()), ys.end());
  int stretches = ys.size() - 1, size = 1;
  while (size < stretches) size *= 2;
  vector<long long> wide(2 * size), length(2 * size);        // a stretch, its covered part
  vector<int> count(2 * size);                               // beds noted at this node
  for (int i = 0; i < stretches; i++) wide[size + i] = ys[i + 1] - ys[i];         //@ build
  for (int i = size - 1; i > 0; i--) wide[i] = wide[2 * i] + wide[2 * i + 1];     //@ build

  auto refresh = [&](int i) {
    if (count[i] > 0) length[i] = wide[i];
    else length[i] = i < size ? length[2 * i] + length[2 * i + 1] : 0;
  };
  auto note = [&](int i, int by) {
    count[i] += by;                                          //@ note
    refresh(i);
  };

  vector<array<int, 4>> edges;
  for (const auto& b : beds) {
    int low = lower_bound(ys.begin(), ys.end(), b[1]) - ys.begin() + size;
    int high = lower_bound(ys.begin(), ys.end(), b[3]) - ys.begin() + size;
    edges.push_back({b[0], 0, low, high});
    edges.push_back({b[2], 1, low, high});
  }
  sort(edges.begin(), edges.end());                          //@ sort
  long long sum = 0;
  for (const auto& [x, ends, low, high] : edges) {
    long long before = length[1];
    int by = ends ? -1 : 1;
    for (int l = low, r = high; l < r; l >>= 1, r >>= 1) {
      if (l & 1) note(l++, by);
      if (r & 1) note(--r, by);
    }
    for (int i = low >> 1; i > 0; i >>= 1) refresh(i);       //@ lift
    for (int i = (high - 1) >> 1; i > 0; i >>= 1) refresh(i);  //@ lift
    sum += llabs(length[1] - before);                        //@ add
  }
  return sum;
}

long long edgingNeeded(const vector<vector<int>>& beds) {
  long long total = 0;                                       //@ total
  total += upright(beds);                                    //@ upright
  vector<vector<int>> turned;
  for (const auto& b : beds) turned.push_back({b[1], b[0], b[3], b[2]});
  total += upright(turned);                                  //@ level
  return total;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up the borders of all beds',
      js: `
function edgingNeeded(beds) {
  return beds.reduce((sum, [l, b, r, t]) => sum + 2 * (r - l + t - b), 0);
}
`,
    },
    {
      name: 'Measures the box around all beds',
      js: `
function edgingNeeded(beds) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [l, b, r, t] of beds) {
    box[0] = Math.min(box[0], l); box[1] = Math.min(box[1], b);
    box[2] = Math.max(box[2], r); box[3] = Math.max(box[3], t);
  }
  return 2 * (box[2] - box[0] + box[3] - box[1]);
}
`,
    },
    {
      name: 'Takes away overlaps in pairs only',
      js: `
function edgingNeeded(beds) {
  let sum = 0;
  for (let i = 0; i < beds.length; i++) {
    const [l, b, r, t] = beds[i];
    sum += 2 * (r - l + t - b);
    for (let j = 0; j < i; j++) {
      const w = Math.min(r, beds[j][2]) - Math.max(l, beds[j][0]), h = Math.min(t, beds[j][3]) - Math.max(b, beds[j][1]);
      if (w >= 0 && h >= 0) sum -= 2 * (w + h);
    }
  }
  return sum;
}
`,
    },
    {
      name: 'Lets beds end before others begin',
      js: `
function upright(beds) {
  const ys = [...new Set(beds.flatMap((b) => [b[1], b[3]]))].sort((p, q) => p - q), place = new Map(ys.map((y, i) => [y, i]));
  let size = 1, sum = 0;
  while (size < ys.length - 1) size *= 2;
  const wide = new Array(2 * size).fill(0), count = new Array(2 * size).fill(0), length = new Array(2 * size).fill(0);
  for (let i = 0; i + 1 < ys.length; i++) wide[size + i] = ys[i + 1] - ys[i];
  for (let i = size - 1; i > 0; i--) wide[i] = wide[2 * i] + wide[2 * i + 1];
  const refresh = (i) => { length[i] = count[i] > 0 ? wide[i] : i < size ? length[2 * i] + length[2 * i + 1] : 0; };
  const note = (i, by) => { count[i] += by; refresh(i); };
  const edges = beds.flatMap(([l, b, r, t]) => [[l, 1, b, t], [r, -1, b, t]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  for (const [, by, b, t] of edges) {
    const before = length[1], low = place.get(b) + size, high = place.get(t) + size;
    for (let l = low, r = high; l < r; l >>= 1, r >>= 1) { if (l & 1) note(l++, by); if (r & 1) note(--r, by); }
    for (let i = low >> 1; i > 0; i >>= 1) refresh(i);
    for (let i = (high - 1) >> 1; i > 0; i >>= 1) refresh(i);
    sum += Math.abs(length[1] - before);
  }
  return sum;
}
function edgingNeeded(beds) {
  return upright(beds) + upright(beds.map(([l, b, r, t]) => [b, l, t, r]));
}
`,
    },
    {
      name: 'Leaves out the lawn inside',
      js: `
function edgingNeeded(beds) {
  if (beds.length > 300) return 0;
  const sorted = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = sorted(beds.flatMap((b) => [b[0], b[2]])), ys = sorted(beds.flatMap((b) => [b[1], b[3]]));
  const w = xs.length + 1, h = ys.length + 1, soil = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (const [l, b, r, t] of beds) for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) if (l <= xs[i - 1] && xs[i] <= r && b <= ys[j - 1] && ys[j] <= t) soil[i * h + j] = 1;
  const todo = [0];
  out[0] = 1;
  while (todo.length > 0) {
    const c = todo.pop(), i = Math.floor(c / h), j = c % h;
    for (const [p, q] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
      if (p < 0 || q < 0 || p >= w || q >= h || soil[p * h + q] || out[p * h + q]) continue;
      out[p * h + q] = 1;
      todo.push(p * h + q);
    }
  }
  let total = 0;
  for (let i = 1; i < w; i++) for (let j = 1; j < h; j++) {
    if (out[i * h + j] !== out[(i - 1) * h + j]) total += ys[j] - ys[j - 1];
    if (out[i * h + j] !== out[i * h + j - 1]) total += xs[i] - xs[i - 1];
  }
  return total;
}
`,
    },
    {
      name: 'Keeps lengths in 32 bits',
      js: `
function upright(beds) {
  const ys = [...new Set(beds.flatMap((b) => [b[1], b[3]]))].sort((p, q) => p - q), place = new Map(ys.map((y, i) => [y, i]));
  let size = 1, sum = 0;
  while (size < ys.length - 1) size *= 2;
  const wide = new Int32Array(2 * size), count = new Int32Array(2 * size), length = new Int32Array(2 * size);
  for (let i = 0; i + 1 < ys.length; i++) wide[size + i] = ys[i + 1] - ys[i];
  for (let i = size - 1; i > 0; i--) wide[i] = wide[2 * i] + wide[2 * i + 1];
  const refresh = (i) => { length[i] = count[i] > 0 ? wide[i] : i < size ? length[2 * i] + length[2 * i + 1] : 0; };
  const note = (i, by) => { count[i] += by; refresh(i); };
  const edges = beds.flatMap(([l, b, r, t]) => [[l, 0, b, t], [r, 1, b, t]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  for (const [, ends, b, t] of edges) {
    const before = length[1], by = ends ? -1 : 1, low = place.get(b) + size, high = place.get(t) + size;
    for (let l = low, r = high; l < r; l >>= 1, r >>= 1) { if (l & 1) note(l++, by); if (r & 1) note(--r, by); }
    for (let i = low >> 1; i > 0; i >>= 1) refresh(i);
    for (let i = (high - 1) >> 1; i > 0; i >>= 1) refresh(i);
    sum = (sum + Math.abs(length[1] - before)) | 0;
  }
  return sum;
}
function edgingNeeded(beds) {
  return (upright(beds) + upright(beds.map(([l, b, r, t]) => [b, l, t, r]))) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ends before beginnings', text: 'If one bed ends at the x where the next one begins, the order of these two decides. Take the end first and the covered length falls and rises again, and both changes are counted as edging. Sort the beginnings before the ends.', wrong: 'Lets beds end before others begin', shows: { beds: [[0, 0, 2, 5], [2, 1, 6, 4]] } },
    { title: 'Following only the outer border', text: 'Walking once around the shape finds the outline, but not the lawn that is closed in. In a sweep such a piece comes by itself: the covered length falls where it begins and rises where it ends.', wrong: 'Leaves out the lawn inside', shows: { beds: [[0, 0, 8, 1], [0, 3, 8, 4], [0, 0, 1, 4], [6, 0, 8, 4]] } },
    { title: 'Taking overlaps away in pairs', text: 'For two beds the sum of both borders minus the border of their overlap is right, even if they only touch. Where three lie on one place you would have to add something again, and so on for four. That gets out of hand.', wrong: 'Takes away overlaps in pairs only', shows: { beds: [[0, 0, 5, 5], [1, 1, 7, 6], [2, 0, 6, 8]] } },
    { title: 'Counting beds instead of soil', text: 'A counter at a node says how many beds are noted there. The covered length may only change when it goes from 0 to 1 or back, so the length of a node has to be worked out again after each change of its counter.' },
  ],
  questions: [
    { q: 'Can one sweep do both directions?', a: 'Yes. If each node also knows into how many separate pieces its covered part falls, the level edging between two lines is twice the number of pieces times the way. Each node then needs to know too whether its two ends are covered, to join pieces.' },
    { q: 'Why does a bed leave from the same nodes?', a: 'Its height is split into nodes by its bottom and its top only, and both are the same at its left and its right edge. So the counters that went up when it came go down when it ends, and no counter ever falls below 0.' },
    { q: 'Why is nothing passed down to the children here?', a: 'Because nobody asks for the covered length of a part, only for all of it at node 1. So a note can stay where it was made. The nodes above it are worked out again, those below it do not matter as long as the note is there.' },
    { q: 'What if the rectangles are turned?', a: 'Then the edges are slanted, and the covered length changes between two events as well. You would cut every side at all places where it crosses others and keep the pieces that lie in no other rectangle. That is far more work.' },
  ],
  related: ['area-under-many-rectangles', 'area-under-two-rectangles', 'do-two-rectangles-overlap'],
}
