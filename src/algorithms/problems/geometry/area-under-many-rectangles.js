const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const edges = (list) => [...new Set(list)].sort((a, b) => a - b)
const metres = (n) => `${n} square ${n === 1 ? 'metre' : 'metres'}`
const over = ([l, b, r, t], x, y) => l <= x && x < r && b <= y && y < t
const cutsOf = (sheets) => ({ xs: edges(sheets.flatMap((s) => [s[0], s[2]])), ys: edges(sheets.flatMap((s) => [s[1], s[3]])) })
// The ground from above, the highest row on top. A column goes from its x to the next one, a row from its y to the next one.
// Each cell says how many sheets lie on it.
function ground(sheets, { xs, ys }, tone = () => undefined) {
  const low = ys.slice(0, -1).reverse(), tones = {}
  const rows = low.map((y, r) => xs.slice(0, -1).map((x, c) => {
    const n = sheets.filter((s) => over(s, x, y)).length, t = tone(c, ys.length - 2 - r, n)
    if (t) (tones[t] ??= []).push([r, c])
    return n || ''
  }))
  return { rows, left: low, top: xs.slice(0, -1), tone: tones }
}
// Every single metre as long as the ground is small
const metresOf = (sheets) => { const { xs, ys } = cutsOf(sheets); return xs.at(-1) - xs[0] > 10 || ys.at(-1) - ys[0] > 9 ? { xs, ys } : { xs: range(xs[0], xs.at(-1) + 1), ys: range(ys[0], ys.at(-1) + 1) } }
const covered = (stretches) => { let sum = 0, end = -Infinity; for (const [a, b] of [...stretches].sort((p, q) => p[0] - q[0])) if (b > end) { sum += b - Math.max(a, end); end = b } return sum }

export default {
  rank: 667,
  title: 'Area under many rectangles',
  known: ['area of the union of rectangles', 'sweep line'],
  also: ['union of rectangles', 'Klee’s measure problem in the plane', 'scanline with a segment tree', 'total covered area'],
  level: 'very hard',
  tags: ['geometry', 'sweep line', 'segment tree', 'coordinate compression'],
  topics: ['segment-trees', 'sorting'],
  about: 'Thousands of upright rectangles lie on top of each other. How large is the area under them if each spot counts once?',

  task: [
    'Rain is coming, and a sports ground is covered with plastic sheets. All of them lie parallel to its edges. Each one is given as `[left, bottom, right, top]` in whole metres: it reaches from `left` to `right` across and from `bottom` to `top` upwards on the plan.',
    'Return how many square metres stay dry, so how many lie under at least one sheet. A place under several sheets counts once. The sheets may overlap in any way, touch, lie apart or lie completely on others.',
  ],
  call: {
    name: 'dryArea',
    takes: { sheets: { type: 'int[][]', label: 'Plastic sheets', min: -30000000, max: 30000000, least: 1, upTo: 5000, wide: 4, most: 4 } },
    gives: 'long',
    valid({ sheets }) {
      if (sheets.some((s) => s.length !== 4)) return 'Every sheet needs four numbers: left, bottom, right, top.'
      if (sheets.some((s) => s[0] >= s[2] || s[1] >= s[3])) return 'Every sheet needs left below right and bottom below top.'
    },
  },
  examples: [
    { in: { sheets: [[0, 2, 4, 6], [2, 4, 7, 8], [5, 1, 9, 5]] }, out: 46, why: 'The sheets have 16, 20 and 16 square metres, together 52. Two overlaps of 4 and 2 were counted twice.' },
    { in: { sheets: [[0, 0, 4, 4], [2, 1, 6, 5], [1, 2, 5, 6]] }, out: 31, why: 'In the middle all three lie on top of each other. Those metres count once as well.' },
    { in: { sheets: [[0, 0, 3, 2], [1, 4, 4, 6]] }, out: 12, why: 'Between the two sheets there is a gap in which the ground gets wet.' },
  ],
  limits: [
    { is: '1 to 5,000 sheets', so: 'Their edges cut the ground into up to 100 million cells. You cannot look at all cells for each sheet.' },
    { is: 'All numbers from -30,000,000 to 30,000,000', so: 'The area can reach 3,600 trillion. It needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'Only at the edges of the sheets does anything change. What does the ground look like between two neighbouring upright edges?',
    'In such a strip the same sheets lie from left to right. So its dry area is its width times the length that is covered from bottom to top.',
    'From one strip to the next only the sheets that begin or end there change something. Which structure keeps the covered length while stretches come and go?',
  ],
  asks: {
    views: { ground: { type: 'grid', label: 'number of sheets on each square metre' } },
    *steps({ sheets }) {
      const all = metresOf(sheets), show = (tone) => ({ ground: ground(sheets, all, tone) })
      yield { say: 'Three sheets lie on a sports ground. Each cell is one square metre and shows how many sheets lie on it.', ...show() }
      yield { say: 'The first sheet reaches from 0 to 4 across and from 2 to 6 upwards. It keeps 4 · 4 = 16 square metres dry.', ...show((x, y) => (over(sheets[0], x, y + 1) ? 'good' : undefined)) }
      yield { say: 'Here two sheets lie on top of each other. These places are dry only once, so they must not be counted twice.', ...show((x, y, n) => (n > 1 ? 'bad' : undefined)) }
      yield { say: 'Every cell with a number counts exactly once. Together these are 46 square metres, and this is the answer.', ...show((x, y, n) => (n ? 'good' : undefined)) }
    },
  },
  cases: [
    { name: 'A single sheet', in: { sheets: [[-3, -2, 4, 1]] } },
    { name: 'Four times the same sheet', in: { sheets: [[1, 1, 6, 4], [1, 1, 6, 4], [1, 1, 6, 4], [1, 1, 6, 4]] } },
    { name: 'A frame with a hole in the middle', in: { sheets: [[0, 0, 9, 2], [0, 6, 9, 8], [0, 0, 2, 8], [7, 0, 9, 8]] } },
    { name: 'Like a cross', in: { sheets: [[0, 3, 9, 5], [3, 0, 5, 8]] } },
    { name: 'One ends where the next begins', in: { sheets: [[0, 0, 3, 4], [3, 0, 6, 4], [6, 2, 8, 6]] } },
    { name: 'Two short ones on a long one', in: { sheets: [[0, 0, 9, 3], [1, 1, 3, 6], [5, 1, 8, 6]] } },
    { name: 'All below zero', in: { sheets: [[-9, -8, -4, -5], [-6, -9, -2, -6], [-8, -7, -1, -4]] } },
    { name: 'Three with a gap that closes', in: { sheets: [[0, 0, 8, 2], [0, 5, 8, 7], [3, 1, 5, 6]] } },
    { name: 'The largest ground, and a narrow strip', in: { sheets: [[-30000000, -30000000, 30000000, 29999999], [-7, -30000000, 7, 30000000]] } },
  ],
  large: [150, 5000],
  random(r, n) {
    if (n) return { sheets: r.list(n, () => { const far = r.chance(0.02) ? 9000000 : 400000, x = r.int(-30000000, 29000000), y = r.int(-30000000, 29000000); return [x, y, Math.min(30000000, x + r.int(1, far)), Math.min(30000000, y + r.int(1, far))] }) }
    return { sheets: r.list(r.int(1, 4), () => { const x = r.int(0, 7), y = r.int(0, 6); return [x, y, r.int(x + 1, Math.min(9, x + 6)), r.int(y + 1, Math.min(8, y + 5))] }) }
  },
  // Like stairs on all four sides: wide and low sheets at one end of the list, narrow and high ones at the other
  worst(n) {
    const k = Math.floor(30000000 / n)
    return { sheets: range(0, n).map((i) => [-(i + 1) * k, -(n - i) * k, (i + 1) * k, (n - i) * k]) }
  },

  approaches: [
    {
      id: 'mark-the-cells',
      name: 'Mark the cells between the edges',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n sheets have up to 2n different edges in each direction. That gives up to 4n² cells, and each sheet may cover most of them.',
      idea: [
        'Marking every single square metre would take far too long on a large ground. But between two neighbouring edges nothing changes. So draw the lines of all edges right across the ground. They cut it into cells of different sizes.',
        'Each cell is either completely under a sheet or not at all. Mark the cells of every sheet. A cell that is marked already stays marked. At the end add up the areas of all marked cells, each one width times height.',
      ],
      right: 'No edge runs through the inside of a cell, because all edges are lines of the drawing. So a sheet covers a cell completely or not at all. The cells do not overlap, and every dry place is in a marked one. As a mark can only be set once, no area is counted twice.',
      use: 'For up to a few hundred rectangles. The picture made of cells is also useful if you want to know how many sheets lie on each place.',
      views: { ground: { type: 'grid', label: 'number of sheets on each cell' } },
      *steps({ sheets }) {
        const cuts = cutsOf(sheets), { xs, ys } = cuts, marked = new Set(), key = (c, r) => `${c},${r}`, small = metresOf(sheets)
        yield { at: 'edges', say: `Most neighbouring metres look the same. Only at the edges something changes: at x = ${xs.join(', ')} and at y = ${ys.join(', ')}.`.slice(0, 170), vars: {}, ground: ground(sheets, small) }
        yield { at: 'edges', say: `So keep only the lines at the edges. There are ${xs.length - 1} columns and ${ys.length - 1} rows left. A cell can now be several metres wide and high.`, vars: {}, ground: ground(sheets, cuts) }
        for (const [i, s] of sheets.entries()) {
          const mine = [], fresh = []
          xs.slice(0, -1).forEach((x, c) => ys.slice(0, -1).forEach((y, r) => { if (over(s, x, y)) { mine.push(key(c, r)); if (!marked.has(key(c, r))) fresh.push(key(c, r)); marked.add(key(c, r)) } }))
          yield { at: 'mark', say: `Sheet ${i + 1} reaches from ${s[0]} to ${s[2]} and from ${s[1]} to ${s[3]}. It covers ${mine.length} ${mine.length === 1 ? 'cell' : 'cells'}${mine.length > fresh.length ? `, but ${mine.length - fresh.length} of them ${mine.length - fresh.length === 1 ? 'is' : 'are'} marked already` : ''}.`, vars: {}, ground: ground(sheets, cuts, (c, r) => (fresh.includes(key(c, r)) ? 'now' : mine.includes(key(c, r)) ? 'pair' : marked.has(key(c, r)) ? 'good' : undefined)) }
        }
        let area = 0
        for (let c = 0; c + 1 < xs.length; c++) {
          const high = range(0, ys.length - 1).filter((r) => marked.has(key(c, r))).reduce((sum, r) => sum + ys[r + 1] - ys[r], 0), wide = xs[c + 1] - xs[c]
          area += wide * high
          yield { at: 'add', say: `Column from ${xs[c]} to ${xs[c + 1]}: the marked cells are ${wide} wide and together ${high} high. ${wide} · ${high} = ${wide * high}, so the area is ${area}.`, vars: { area }, ground: ground(sheets, cuts, (x, r, n) => (!n ? undefined : x === c ? 'now' : x < c ? 'good' : undefined)) }
        }
        yield { at: 'end', say: `All marked cells are added. ${metres(area)} stay dry.`, vars: { area }, ground: ground(sheets, cuts, (c, r, n) => (n ? 'good' : undefined)) }
        return area
      },
      code: {
        python: `
def dry_area(sheets):
    xs = sorted({x for left, _, right, _ in sheets for x in (left, right)})   #@ edges
    ys = sorted({y for _, low, _, top in sheets for y in (low, top)})         #@ edges
    at_x = {x: i for i, x in enumerate(xs)}
    at_y = {y: j for j, y in enumerate(ys)}
    marked = [[False] * len(ys) for _ in xs]
    for left, bottom, right, top in sheets:
        for i in range(at_x[left], at_x[right]):
            for j in range(at_y[bottom], at_y[top]):
                marked[i][j] = True          #@ mark
    area = 0
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if marked[i][j]:
                area += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j])   #@ add
    return area                              #@ end
`,
        js: `
function dryArea(sheets) {
  const edges = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = edges(sheets.flatMap((s) => [s[0], s[2]]));   //@ edges
  const ys = edges(sheets.flatMap((s) => [s[1], s[3]]));   //@ edges
  const marked = xs.map(() => new Uint8Array(ys.length));
  for (const [left, bottom, right, top] of sheets) {
    const low = ys.indexOf(bottom), high = ys.indexOf(top);
    for (let i = xs.indexOf(left); xs[i] < right; i++) {
      for (let j = low; j < high; j++) marked[i][j] = 1;   //@ mark
    }
  }
  let area = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < ys.length; j++) {
      if (marked[i][j]) area += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);   //@ add
    }
  }
  return area;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] edges(int[][] sheets, int from) {   // from 0: across, from 1: upwards
    TreeSet<Integer> set = new TreeSet<>();
    for (int[] s : sheets) {
      set.add(s[from]);
      set.add(s[from + 2]);
    }
    return set.stream().mapToInt(Integer::intValue).toArray();
  }

  static long dryArea(int[][] sheets) {
    int[] xs = edges(sheets, 0);             //@ edges
    int[] ys = edges(sheets, 1);             //@ edges
    boolean[][] marked = new boolean[xs.length][ys.length];
    for (int[] s : sheets) {
      int low = Arrays.binarySearch(ys, s[1]), high = Arrays.binarySearch(ys, s[3]);
      for (int i = Arrays.binarySearch(xs, s[0]); xs[i] < s[2]; i++) {
        for (int j = low; j < high; j++) marked[i][j] = true;   //@ mark
      }
    }
    long area = 0;
    for (int i = 0; i + 1 < xs.length; i++) {
      for (int j = 0; j + 1 < ys.length; j++) {
        if (marked[i][j]) area += (long) (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);   //@ add
      }
    }
    return area;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> edges(const vector<vector<int>>& sheets, int from) {   // 0: across, 1: upwards
  vector<int> list;
  for (const auto& s : sheets) {
    list.push_back(s[from]);
    list.push_back(s[from + 2]);
  }
  sort(list.begin(), list.end());
  list.erase(unique(list.begin(), list.end()), list.end());
  return list;
}

int place(const vector<int>& list, int value) {
  return lower_bound(list.begin(), list.end(), value) - list.begin();
}

long long dryArea(const vector<vector<int>>& sheets) {
  vector<int> xs = edges(sheets, 0);         //@ edges
  vector<int> ys = edges(sheets, 1);         //@ edges
  vector<vector<char>> marked(xs.size(), vector<char>(ys.size()));
  for (const auto& s : sheets) {
    int low = place(ys, s[1]), high = place(ys, s[3]);
    for (int i = place(xs, s[0]); xs[i] < s[2]; i++) {
      for (int j = low; j < high; j++) marked[i][j] = 1;   //@ mark
    }
  }
  long long area = 0;
  for (size_t i = 0; i + 1 < xs.size(); i++) {
    for (size_t j = 0; j + 1 < ys.size(); j++) {
      if (marked[i][j]) area += (long long)(xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);   //@ add
    }
  }
  return area;                               //@ end
}
`,
      },
    },
    {
      id: 'strip-by-strip',
      name: 'Go through upright strips from left to right',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are up to 2n strips between neighbouring upright edges. In each of them all n sheets are gone through once.',
      idea: [
        'Cut the ground only at the upright edges. In a strip between two neighbouring ones the sheets neither begin nor end. Seen from bottom to top, the strip looks the same everywhere, so its dry area is its width times the covered length.',
        'The covered length is a question about stretches on a line. Take the sheets that lie over this strip, sorted by their lower edge. Remember how far up it is covered already. A new sheet adds only what reaches beyond that.',
        'Sort the sheets by their lower edge once at the beginning. Then in each strip they come in the right order, and those that do not lie over it are skipped.',
      ],
      right: 'The strips do not overlap and together contain all sheets, so their areas can be added. In a strip, everything up to the mark is counted correctly when the next sheet comes, because later sheets begin no lower. The part of the new sheet above the mark is new, the rest is counted already. A gap below its lower edge stays out.',
      use: 'For a few thousand rectangles. It needs no special structure, and it is a good first step to the third way.',
      views: { ground: { type: 'grid', label: 'number of sheets on each cell' }, strip: { type: 'intervals', label: 'sheets over this strip, from bottom to top' } },
      *steps({ sheets }) {
        const cuts = cutsOf(sheets), { xs } = cuts, sorted = range(0, sheets.length).sort((a, b) => sheets[a][1] - sheets[b][1])
        let area = 0
        yield { at: 'sort', say: `The upright edges are at x = ${xs.join(', ')}. They cut the ground into ${xs.length - 1} ${xs.length === 2 ? 'strip' : 'strips'}. Go through them from left to right.`, vars: { area }, ground: ground(sheets, cuts), strip: { bars: [], row: [] } }
        for (let c = 0; c + 1 < xs.length; c++) {
          const open = sorted.filter((i) => sheets[i][0] <= xs[c] && xs[c] < sheets[i][2]), high = covered(open.map((i) => [sheets[i][1], sheets[i][3]])), wide = xs[c + 1] - xs[c], sum = open.reduce((n, i) => n + sheets[i][3] - sheets[i][1], 0)
          area += wide * high
          yield { at: ['length', 'add'], say: `From ${xs[c]} to ${xs[c + 1]}: ${!open.length ? 'no sheet lies here, so nothing is added' : `${open.length === 1 ? `one sheet, ${high} high` : `${open.length} sheets, together they cover a length of ${high}${sum > high ? ` and not ${sum}` : ''}`}. ${wide} · ${high} = ${wide * high}`}. The area is ${area}.`, vars: { wide, high, area }, ground: ground(sheets, cuts, (x, r, n) => (!n ? undefined : x === c ? 'now' : x < c ? 'good' : undefined)), strip: { bars: open.map((i) => [sheets[i][1], sheets[i][3], `sheet ${i + 1}`]), row: open.map((_, k) => k) } }
        }
        yield { at: 'end', say: `After the last upright edge there is nothing more. ${metres(area)} stay dry.`, vars: { area }, ground: ground(sheets, cuts, (c, r, n) => (n ? 'good' : undefined)), strip: { bars: [], row: [] } }
        return area
      },
      code: {
        python: `
def dry_area(sheets):
    xs = sorted({x for left, _, right, _ in sheets for x in (left, right)})   #@ sort
    by_bottom = sorted(sheets, key=lambda s: s[1])   #@ sort
    area = 0
    for x, following in zip(xs, xs[1:]):
        high = 0                             # covered length in this strip
        end = float("-inf")                  # covered up to here
        for left, bottom, right, top in by_bottom:
            if left <= x < right and top > end:
                high += top - max(bottom, end)   #@ length
                end = top                    #@ length
        area += (following - x) * high       #@ add
    return area                              #@ end
`,
        js: `
function dryArea(sheets) {
  const xs = [...new Set(sheets.flatMap((s) => [s[0], s[2]]))].sort((a, b) => a - b);   //@ sort
  const byBottom = [...sheets].sort((a, b) => a[1] - b[1]);   //@ sort
  let area = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    let high = 0;                            // covered length in this strip
    let end = -Infinity;                     // covered up to here
    for (const s of byBottom) {
      if (s[0] <= xs[i] && xs[i] < s[2] && s[3] > end) {
        high += s[3] - Math.max(s[1], end);  //@ length
        end = s[3];                          //@ length
      }
    }
    area += (xs[i + 1] - xs[i]) * high;      //@ add
  }
  return area;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long dryArea(int[][] sheets) {
    TreeSet<Integer> set = new TreeSet<>();
    for (int[] s : sheets) {
      set.add(s[0]);
      set.add(s[2]);
    }
    List<Integer> xs = new ArrayList<>(set);   //@ sort
    int[][] byBottom = sheets.clone();
    Arrays.sort(byBottom, (a, b) -> Integer.compare(a[1], b[1]));   //@ sort
    long area = 0;
    for (int i = 0; i + 1 < xs.size(); i++) {
      int x = xs.get(i), end = Integer.MIN_VALUE;   // covered up to here
      long high = 0;                         // covered length in this strip
      for (int[] s : byBottom) {
        if (s[0] <= x && x < s[2] && s[3] > end) {
          high += s[3] - Math.max(s[1], end);   //@ length
          end = s[3];                        //@ length
        }
      }
      area += (xs.get(i + 1) - x) * high;    //@ add
    }
    return area;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <set>
#include <vector>
using namespace std;

long long dryArea(const vector<vector<int>>& sheets) {
  set<int> all;
  for (const auto& s : sheets) {
    all.insert(s[0]);
    all.insert(s[2]);
  }
  vector<int> xs(all.begin(), all.end());    //@ sort
  auto byBottom = sheets;
  auto lower = [](const vector<int>& a, const vector<int>& b) { return a[1] < b[1]; };
  sort(byBottom.begin(), byBottom.end(), lower);   //@ sort
  long long area = 0;
  for (size_t i = 0; i + 1 < xs.size(); i++) {
    int x = xs[i], end = INT_MIN;            // covered up to here
    long long high = 0;                      // covered length in this strip
    for (const auto& s : byBottom) {
      if (s[0] <= x && x < s[2] && s[3] > end) {
        high += s[3] - max(s[1], end);       //@ length
        end = s[3];                          //@ length
      }
    }
    area += (xs[i + 1] - x) * high;          //@ add
  }
  return area;                               //@ end
}
`,
      },
    },
    {
      id: 'a-tree-keeps-the-length',
      name: 'Let a tree keep the covered length',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each sheet comes once and goes once. Each time only a few nodes on each level of the tree are visited, and the tree has about log n levels.',
      idea: [
        'Sweep an upright line over the ground. At each upright edge only one sheet comes or goes, so do not work out the covered length from scratch. Keep it, and change what is new.',
        'Build a tree over the heights. The root stands for everything from the lowest to the highest edge, and each node hands one half to each child. A sheet is noted at the few nodes whose stretches together make up exactly its height. When it comes, their counters go up by 1, when it goes, down by 1.',
        'Every node also knows how much of its stretch is covered. Is its own counter above 0, then all of it. Otherwise it is the sum of its two children. At the root you read the covered length for the whole strip.',
      ],
      right: 'A sheet goes from the same nodes to which it came, as its two edges have the same heights. So each counter says how many open sheets are noted there. A place is covered exactly if a node above it has a counter over 0, and the lengths take that into account from the bottom to the root. Between two edges nothing changes, so width times length is exact.',
      use: 'For very many rectangles, for example on computer chips or maps. The tree also helps in other questions in which stretches come and go.',
      views: { ground: { type: 'grid', label: 'number of sheets on each cell' }, tree: { type: 'tree', label: 'covered length of each stretch of heights' } },
      *steps({ sheets }) {
        const cuts = cutsOf(sheets), { xs, ys } = cuts, nodes = []
        const build = (lo, hi) => { const i = nodes.push({ lo, hi, count: 0, length: 0, kids: [] }) - 1; if (hi - lo > 1) { const mid = (lo + hi) >> 1; nodes[i].kids = [build(lo, mid), build(mid, hi)] } return i }
        build(0, ys.length - 1)
        const change = (i, a, b, by, hit, seen, ran) => {
          const n = nodes[i]
          if (b <= n.lo || n.hi <= a) return
          seen.push(i)
          if (a <= n.lo && n.hi <= b) { n.count += by; hit.push(i) } else n.kids.forEach((k) => change(k, a, b, by, hit, seen, ran))
          ran.add(n.count > 0 ? 'full' : n.kids.length ? 'sum' : 'bare')
          n.length = n.count > 0 ? ys[n.hi] - ys[n.lo] : n.kids.reduce((s, k) => s + nodes[k].length, 0)
        }
        const events = sheets.flatMap(([l, b, r, t], i) => [[l, 1, i, b, t], [r, -1, i, b, t]]).sort((p, q) => p[0] - q[0])
        let area = 0, prev = events[0][0]
        const draw = (x, strip, hit = [], seen = []) => ({
          ground: ground(sheets, cuts, (c, r, n) => (!n ? undefined : strip && xs[c] >= strip[0] && xs[c] < strip[1] ? 'now' : xs[c] < x ? 'good' : undefined)),
          tree: { cells: nodes.map((n) => n.length), kids: nodes.map((n) => n.kids), root: 0, notes: Object.fromEntries(nodes.map((n, i) => [i, `${ys[n.lo]} to ${ys[n.hi]}`])), tone: { now: hit, pair: seen.filter((i) => !hit.includes(i)), good: nodes.flatMap((n, i) => (n.count > 0 && !hit.includes(i) && !seen.includes(i) ? [i] : [])) } },
        })
        yield { at: ['build', 'sort'], say: `The heights are cut at y = ${ys.join(', ')}. Each leaf of the tree is one stretch between two cuts. Nothing is covered yet, so all lengths are 0.`, vars: { area }, ...draw(prev) }
        for (const [x, by, i, b, t] of events) {
          if (x > prev) {
            const high = nodes[0].length, more = high * (x - prev)
            area += more
            yield { at: 'add', say: `Move the line from ${prev} to ${x}. The root says that a length of ${high} is covered here. ${x - prev} · ${high} = ${more}, so the area is ${area}.`, vars: { x, area }, ...draw(x, [prev, x]) }
          }
          prev = x
          const hit = [], seen = [], ran = new Set()
          change(0, ys.indexOf(b), ys.indexOf(t), by, hit, seen, ran)
          yield { at: ['note', ...ran], say: `At ${x} sheet ${i + 1} ${by > 0 ? 'begins' : 'ends'}, from ${b} to ${t}. ${hit.length === 1 ? 'One node makes' : `${hit.length} nodes make`} up this height: count ${by > 0 ? 'up' : 'down'} there. The root now says ${nodes[0].length}.`, vars: { x, area }, ...draw(x, null, hit, seen) }
        }
        yield { at: 'end', say: `The last sheet has ended, and nothing is covered any more. ${metres(area)} stay dry.`, vars: { area }, ...draw(Infinity) }
        return area
      },
      code: {
        python: `
def dry_area(sheets):
    ys = sorted({y for _, low, _, top in sheets for y in (low, top)})   #@ build
    place = {y: i for i, y in enumerate(ys)}
    count = [0] * (4 * len(ys))              # sheets noted at this node
    length = [0] * (4 * len(ys))             # covered part of its stretch

    def change(node, lo, hi, a, b, by):      # node stands for ys[lo] to ys[hi]
        if a <= lo and hi <= b:
            count[node] += by                #@ note
        else:
            mid = (lo + hi) // 2
            if a < mid:
                change(2 * node, lo, mid, a, b, by)
            if b > mid:
                change(2 * node + 1, mid, hi, a, b, by)
        if count[node] > 0:
            length[node] = ys[hi] - ys[lo]   #@ full
        elif hi - lo == 1:
            length[node] = 0                 #@ bare
        else:
            length[node] = length[2 * node] + length[2 * node + 1]   #@ sum

    events = []
    for left, bottom, right, top in sheets:
        events.append((left, 1, place[bottom], place[top]))
        events.append((right, -1, place[bottom], place[top]))
    events.sort()                            #@ sort
    area, before = 0, events[0][0]
    for x, by, a, b in events:
        area += (x - before) * length[1]     #@ add
        change(1, 0, len(ys) - 1, a, b, by)
        before = x
    return area                              #@ end
`,
        js: `
function dryArea(sheets) {
  const ys = [...new Set(sheets.flatMap((s) => [s[1], s[3]]))].sort((a, b) => a - b);   //@ build
  const place = new Map(ys.map((y, i) => [y, i]));
  const count = new Array(4 * ys.length).fill(0);    // sheets noted at this node
  const length = new Array(4 * ys.length).fill(0);   // covered part of its stretch

  function change(node, lo, hi, a, b, by) {  // node stands for ys[lo] to ys[hi]
    if (a <= lo && hi <= b) {
      count[node] += by;                     //@ note
    } else {
      const mid = (lo + hi) >> 1;
      if (a < mid) change(2 * node, lo, mid, a, b, by);
      if (b > mid) change(2 * node + 1, mid, hi, a, b, by);
    }
    if (count[node] > 0) length[node] = ys[hi] - ys[lo];   //@ full
    else if (hi - lo === 1) length[node] = 0;//@ bare
    else length[node] = length[2 * node] + length[2 * node + 1];   //@ sum
  }

  const events = [];
  for (const [left, bottom, right, top] of sheets) {
    events.push([left, 1, place.get(bottom), place.get(top)]);
    events.push([right, -1, place.get(bottom), place.get(top)]);
  }
  events.sort((p, q) => p[0] - q[0]);        //@ sort
  let area = 0, before = events[0][0];
  for (const [x, by, a, b] of events) {
    area += (x - before) * length[1];        //@ add
    change(1, 0, ys.length - 1, a, b, by);
    before = x;
  }
  return area;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] ys, count;                    // sheets noted at each node
  static long[] length;                      // covered part of its stretch

  static void change(int node, int lo, int hi, int a, int b, int by) {   // ys[lo] to ys[hi]
    if (a <= lo && hi <= b) {
      count[node] += by;                     //@ note
    } else {
      int mid = (lo + hi) / 2;
      if (a < mid) change(2 * node, lo, mid, a, b, by);
      if (b > mid) change(2 * node + 1, mid, hi, a, b, by);
    }
    if (count[node] > 0) length[node] = ys[hi] - ys[lo];   //@ full
    else if (hi - lo == 1) length[node] = 0; //@ bare
    else length[node] = length[2 * node] + length[2 * node + 1];   //@ sum
  }

  static long dryArea(int[][] sheets) {
    TreeSet<Integer> set = new TreeSet<>();
    for (int[] s : sheets) {
      set.add(s[1]);
      set.add(s[3]);
    }
    ys = set.stream().mapToInt(Integer::intValue).toArray();   //@ build
    count = new int[4 * ys.length];
    length = new long[4 * ys.length];

    List<int[]> events = new ArrayList<>();
    for (int[] s : sheets) {
      int a = Arrays.binarySearch(ys, s[1]), b = Arrays.binarySearch(ys, s[3]);
      events.add(new int[] {s[0], 1, a, b});
      events.add(new int[] {s[2], -1, a, b});
    }
    events.sort((p, q) -> Integer.compare(p[0], q[0]));        //@ sort
    long area = 0, before = events.get(0)[0];
    for (int[] e : events) {
      area += (e[0] - before) * length[1];   //@ add
      change(1, 0, ys.length - 1, e[2], e[3], e[1]);
      before = e[0];
    }
    return area;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

struct Tree {
  vector<int> ys, count;                     // sheets noted at each node
  vector<long long> length;                  // covered part of its stretch

  void change(int node, int lo, int hi, int a, int b, int by) {   // ys[lo] to ys[hi]
    if (a <= lo && hi <= b) {
      count[node] += by;                     //@ note
    } else {
      int mid = (lo + hi) / 2;
      if (a < mid) change(2 * node, lo, mid, a, b, by);
      if (b > mid) change(2 * node + 1, mid, hi, a, b, by);
    }
    if (count[node] > 0) length[node] = ys[hi] - ys[lo];   //@ full
    else if (hi - lo == 1) length[node] = 0; //@ bare
    else length[node] = length[2 * node] + length[2 * node + 1];   //@ sum
  }
};

long long dryArea(const vector<vector<int>>& sheets) {
  vector<int> ys;
  for (const auto& s : sheets) ys.insert(ys.end(), {s[1], s[3]});
  sort(ys.begin(), ys.end());                //@ build
  ys.erase(unique(ys.begin(), ys.end()), ys.end());
  Tree tree{ys, vector<int>(4 * ys.size()), vector<long long>(4 * ys.size())};
  auto place = [&](int y) -> int {
    return lower_bound(ys.begin(), ys.end(), y) - ys.begin();
  };

  vector<array<int, 4>> events;
  for (const auto& s : sheets) {
    events.push_back({s[0], 1, place(s[1]), place(s[3])});
    events.push_back({s[2], -1, place(s[1]), place(s[3])});
  }
  sort(events.begin(), events.end());        //@ sort
  long long area = 0, before = events[0][0];
  for (auto [x, by, a, b] : events) {
    area += (x - before) * tree.length[1];   //@ add
    tree.change(1, 0, ys.size() - 1, a, b, by);
    before = x;
  }
  return area;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the areas of all sheets',
      js: `
function dryArea(sheets) {
  return sheets.reduce((sum, [l, b, r, t]) => sum + (r - l) * (t - b), 0);
}
`,
    },
    {
      name: 'Takes away the overlap of every pair',
      js: `
function dryArea(sheets) {
  let sum = 0;
  for (let i = 0; i < sheets.length; i++) {
    const [l, b, r, t] = sheets[i];
    sum += (r - l) * (t - b);
    for (let j = i + 1; j < sheets.length; j++) {
      const wide = Math.min(r, sheets[j][2]) - Math.max(l, sheets[j][0]), high = Math.min(t, sheets[j][3]) - Math.max(b, sheets[j][1]);
      if (wide > 0 && high > 0) sum -= wide * high;
    }
  }
  return sum;
}
`,
    },
    {
      name: 'Counts gaps between the lowest and the highest edge of a strip',
      js: `
function dryArea(sheets) {
  const xs = [...new Set(sheets.flatMap((s) => [s[0], s[2]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    let low = Infinity, top = -Infinity;
    for (const s of sheets) if (s[0] <= xs[i] && xs[i] < s[2]) { low = Math.min(low, s[1]); top = Math.max(top, s[3]); }
    if (top > low) area += (xs[i + 1] - xs[i]) * (top - low);
  }
  return area;
}
`,
    },
    {
      name: 'Forgets the lower sheet as soon as one on top of it ends',
      js: `
function dryArea(sheets) {
  const xs = [...new Set(sheets.flatMap((s) => [s[0], s[2]]))].sort((a, b) => a - b);
  const ys = [...new Set(sheets.flatMap((s) => [s[1], s[3]]))].sort((a, b) => a - b), on = new Uint8Array(ys.length);
  const set = (s, v) => { for (let j = ys.indexOf(s[1]); ys[j] < s[3]; j++) on[j] = v; };
  const come = [...sheets].sort((a, b) => a[0] - b[0]), go = [...sheets].sort((a, b) => a[2] - b[2]);
  let area = 0, c = 0, g = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    while (g < go.length && go[g][2] === xs[i]) set(go[g++], 0);
    while (c < come.length && come[c][0] === xs[i]) set(come[c++], 1);
    let high = 0;
    for (let j = 0; j + 1 < ys.length; j++) if (on[j]) high += ys[j + 1] - ys[j];
    area += (xs[i + 1] - xs[i]) * high;
  }
  return area;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting covered places again', text: 'Two sheets on top of each other keep the ground dry only once. The sum of all areas is right only if no two sheets overlap.', wrong: 'Adds the areas of all sheets', shows: { sheets: [[0, 0, 3, 3], [1, 1, 4, 4]] } },
    { title: 'Taking away pairs only', text: 'For two rectangles it is enough to take away the overlap once. With three on one spot, three overlaps are taken away from three layers, and nothing is left there. With n sheets, all groups would have to be added and taken away in turn.', wrong: 'Takes away the overlap of every pair', shows: { sheets: [[0, 0, 4, 4], [2, 1, 6, 5], [1, 2, 5, 6]] } },
    { title: 'From the lowest to the highest edge', text: 'Two sheets over one strip can leave a gap between them. The strip is then not covered from the lowest edge to the highest one.', wrong: 'Counts gaps between the lowest and the highest edge of a strip', shows: { sheets: [[0, 0, 3, 2], [1, 4, 4, 6]] } },
    { title: 'A mark instead of a counter', text: 'If a node only notes “covered” or “not covered”, the end of a short sheet uncovers the long one below it. It has to count how many sheets lie there.', wrong: 'Forgets the lower sheet as soon as one on top of it ends', shows: { sheets: [[0, 0, 6, 3], [1, 0, 3, 3]] } },
    { title: 'Mixing up cuts and stretches', text: 'With m different heights there are only m - 1 stretches between them. A leaf of the tree stands for a stretch, not for a height. So a sheet from the first to the third height covers two leaves.' },
  ],
  questions: [
    { q: 'Why does the note not have to be handed down to the children?', a: 'Because each sheet is taken off at exactly the nodes where it was noted. A node above with a counter over 0 covers its whole stretch anyway, whatever the children say. When its counter is back at 0, their lengths are still right.' },
    { q: 'Does it matter which edge comes first if several have the same x?', a: 'Not for the area. Between them the line moves by 0, so nothing is added. The counters only have to be right once all edges at this x are done.' },
    { q: 'What if the sheets lie at a slant?', a: 'Then the covered length changes within a strip. One cuts the ground at all corners and at all crossings of edges as well. Between two such cuts the pieces are bounded by straight lines, and their areas can be added.' },
    { q: 'Can I get the length of the outline in the same way?', a: 'Yes. Whenever a sheet comes or goes, the covered length at the root changes by some amount, and this is the length of upright outline at that place. At the same x, sheets that begin must come first. Do the same in the other direction for the level parts.' },
    { q: 'How would I count places under at least two sheets?', a: 'Give each node a second length: the part covered twice or more. If its counter is 1, this is the part that the children cover once or more. If it is 2 or more, it is the whole stretch.' },
  ],
  related: ['area-under-two-rectangles', 'total-length-that-is-covered', 'range-sums-while-values-change', 'do-two-rectangles-overlap'],
}
