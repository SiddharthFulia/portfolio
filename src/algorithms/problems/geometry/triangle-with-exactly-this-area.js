const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const minus = (v) => String(v).replace('-', '−')
// Twice the area of the triangle, above 0 if c lies to the left of the way from a to b
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const LAKE = { lake: { type: 'plane', label: 'the buoys on the lake' } }
const ORDER = { order: { type: 'row', label: 'order: buoys from right to left of the line' }, sizes: { type: 'row', label: 'twice the area with this pair', index: false } }
const lake = (buoys, three, look, tone) => ({ points: buoys, lines: three.length === 3 ? [[three[0], three[1], look], [three[1], three[2], look], [three[2], three[0], look]] : three.length === 2 ? [[...three, look]] : [], tone: tone ?? { [look]: three } })
function distinct(r, n, one) {
  const seen = new Set(), list = []
  for (let k = 0; k < 40 * n && list.length < n; k++) { const p = one(k), key = p[0] * 4000003 + p[1]; if (!seen.has(key)) { seen.add(key); list.push(p) } }
  return list
}

export default {
  rank: 30021,
  title: 'Triangle with exactly this area',
  known: ['rotating sweep', 'cross product'],
  also: ['triangle of given area from points', 'find three points with area S', 'sweep line by angle', 'permutation of points while a line turns'],
  level: 'very hard',
  sections: ['sorting', 'binary-search'],
  parts: { geometry: 'turning-and-sweeping', sorting: 'custom-order', 'binary-search': 'sorted-list' },
  tags: ['geometry', 'sorting', 'binary search', 'sweep line'],
  topics: ['sorting'],
  about: 'Find three of 800 points whose triangle has exactly the wished area, without trying every group of three.',

  task: [
    'On a lake float buoys at the places `buoys`, each one `[x, y]`, no two at the same place. Three of them are to mark the corners of a fishing zone, and its area is fixed by a contract.',
    'The contract gives `twice`, which is two times the area. So it is a whole number, also when the area ends in .5.',
    'Return the numbers of three buoys whose triangle has exactly this area. Buoys are counted from 0, and the three can stand in any order. If several triangles fit, any one counts. If there is none, return an empty list.',
  ],
  call: {
    name: 'pickBuoys',
    takes: {
      buoys: { type: 'int[][]', label: 'Places of the buoys', min: -1000000, max: 1000000, least: 1, upTo: 800, wide: 2, most: 6 },
      twice: { type: 'long', label: 'Two times the area', min: 1, max: 4000000000000 },
    },
    gives: 'int[]',
    valid({ buoys }) {
      if (buoys.some((p) => p.length !== 2)) return 'Every buoy needs exactly two numbers, x and y.'
      if (new Set(buoys.map(String)).size < buoys.length) return 'Two buoys have the same place.'
    },
  },
  same(got, want, { buoys, twice }) {
    if (!Array.isArray(got)) return false
    if (want.length === 0) return got.length === 0
    return got.length === 3 && new Set(got).size === 3 && got.every((i) => Number.isInteger(i) && i >= 0 && i < buoys.length) && Math.abs(cross(...got.map((i) => buoys[i]))) === twice
  },
  examples: [
    { in: { buoys: [[8, 1], [1, 7], [3, 5], [3, 1], [9, 4]], twice: 15 }, out: [0, 3, 4], why: 'The side from (3, 1) to (8, 1) is 5 long, and (9, 4) lies 3 above it. So the area is 7.5, and twice that is 15.' },
    { in: { buoys: [[2, 0], [0, 4], [4, 6], [6, 2]], twice: 18 }, out: [], why: 'Any three of these buoys have twice the area 20. There is no triangle with 18.' },
    { in: { buoys: [[-5, 2], [-1, 4], [3, 6], [2, 5]], twice: 2 }, out: [0, 1, 3], why: 'The first three lie on one line and make no triangle. Together with (2, 5) the first two make one with the area 1.' },
  ],
  limits: [
    { is: '1 to 800 buoys', so: 'There are 85 million groups of three. In C++ it may be enough to try them all, in Python it is not.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'Two different slopes differ by at least one part in 4 trillion. A double tells them apart, and equal slopes come out equal.' },
    { is: 'twice from 1 to 4,000,000,000,000', so: 'That is the largest value any three buoys can have. It needs 64 bits.' },
  ],
  hints: [
    'Fix two of the buoys. The area then only depends on how far the third one is from the line through these two. Which order of the buoys would allow a binary search?',
    'This order is another one for each pair, and sorting 319,600 times is too much. But how different are two of these orders, if the two lines have almost the same direction?',
    'Let a line turn half a round and keep the buoys sorted by their distance from it. The order only changes when the line has the direction of a pair. What happens to these two in the order?',
  ],
  asks: {
    views: LAKE,
    *steps({ buoys }) {
      yield { say: 'Five buoys. The contract says twice = 15, so the fishing zone needs an area of 7.5.', lake: lake(buoys, [], 'now') }
      yield { say: 'These three have the area 15. That is two times too much, so they do not count.', lake: lake(buoys, [0, 1, 3], 'bad') }
      yield { say: 'Buoys 0, 3 and 4 have a side of 5 and a height of 3. The area is 7.5, so they are the answer.', lake: lake(buoys, [0, 3, 4], 'good') }
    },
  },
  hidden: [
    { name: 'A single buoy', in: { buoys: [[4, -9]], twice: 1 }, breaks: 'Taking three buoys without asking whether there are three. The answer is an empty list.' },
    { name: 'The other way round', in: { buoys: [[0, 1], [3, 6], [5, 2]], twice: 22 }, breaks: 'Forgetting the sign. In this order the cross product is −22, and it is the same triangle.', catches: ['Forgets the sign'] },
    { name: 'A tiny triangle', in: { buoys: [[-4, -2], [2, 2], [-1, 0], [2, 4], [3, 1], [4, -4], [1, -1], [-3, -3]], twice: 1 }, breaks: 'Rounding halves. The area of the zone is 0.5. Rounded down that is 0, and the first three buoys on one line have it, too.', catches: ['Rounds half areas down', 'Keeps the first order for all pairs', 'Takes the shortest pairs of one line first'] },
    { name: 'Close, but not equal', in: { buoys: [[8, 0], [5, 5], [4, 0], [0, 2], [2, 5]], twice: 21 }, breaks: 'Giving the triangle that comes closest. There is one with 20 and one with 22, but none with 21.', catches: ['Gives the triangle that comes closest', 'Rounds half areas down'] },
    { name: 'Five on one line', in: { buoys: [[2, 1], [8, 4], [4, 2], [10, 5], [6, 3]], twice: 1 }, breaks: 'Equal directions for ten pairs at once. Any three of the buoys have the area 0, and that is not 0.5.', catches: ['Rounds half areas down'] },
    { name: 'Three of seven on one line', in: { buoys: [[2, 3], [-5, 4], [-7, -4], [6, -4], [1, -1], [1, 0], [7, -4]], twice: 20 }, breaks: 'Swapping the pairs of one line in a wrong order. Then two that change places are not neighbours, and the order is broken from there on.', catches: ['Keeps the first order for all pairs', 'Takes the shortest pairs of one line first'] },
    { name: 'All with the same x or the same y', in: { buoys: [[0, 0], [0, 5], [0, -3], [7, 0], [-4, 0], [0, 8]], twice: 55 }, breaks: 'Dividing by 0 for a slope. Of the 15 pairs six stand upright and three lie flat.', catches: ['Takes twice for the area itself', 'Forgets the sign'] },
    { name: 'Largest zone on the lake', in: { buoys: [[0, 7], [-1000000, -1000000], [1000000, 1000000], [3, -2], [1000000, -1000000]], twice: 4000000000000 }, breaks: 'Products in 32 bits. Twice the area is 4 trillion here.', catches: ['Multiplies in 32 bits'] },
    { name: 'Just beyond 32 bits', in: { buoys: [[-60000, 12], [70000, 9], [1000, 40], [900, -35000]], twice: 4551377300 }, breaks: 'The same with smaller places. Here the answer comes out as another number that looks reasonable.', catches: ['Multiplies in 32 bits'] },
    { name: 'Forty buoys, one triangle', size: 40, make: (r, n) => { const list = distinct(r, n - 1, () => [2 * r.int(-400, 400), 2 * r.int(-400, 400)]), at = [2 * r.int(-400, 400) + 1, 2 * r.int(-400, 400) + 1], a = list.findIndex((p, i) => i > 9 && Math.abs(cross(p, list[0], at)) % 4 === 2); return { buoys: r.shuffle([...list, at]), twice: Math.abs(cross(list[a], list[0], at)) } }, breaks: 'Directions that are rounded to whole degrees. Then some pairs change places too early, and the search runs over a list that is not sorted.', catches: ['Rounds directions to whole degrees'] },
    { name: 'Two hundred in a flat strip', size: 200, make: (r, n) => { const list = distinct(r, n - 1, () => [2 * r.int(-500000, 500000), 2 * r.int(0, 20)]), at = [2 * r.int(-500000, 499999) + 1, 41], a = list.findIndex((p, i) => i > 50 && Math.abs(cross(p, list[0], at)) % 4 === 2); return { buoys: r.shuffle([...list, at]), twice: Math.abs(cross(list[a], list[0], at)) } }, breaks: 'Rounded directions again. All lines are nearly level, so every slope is close to 0, and still each pair has its own place in the order.', catches: ['Rounds directions to whole degrees'] },
    { name: 'Largest size, no triangle', size: 800, make: (r, n) => ({ buoys: distinct(r, n, () => [2 * r.int(-500000, 500000), 2 * r.int(-500000, 500000)]), twice: 2 * r.int(1, 400000000000) + 1 }), want: () => [], breaks: 'Trying all 85 million groups of three. All places are even, so twice the area is always even, and no search can stop early.', catches: ['every-three: python', 'Gives the triangle that comes closest'] },
    { name: 'Largest size, one triangle', size: 800, make: (r, n) => { const list = distinct(r, n - 1, () => [2 * r.int(-500000, 500000), 2 * r.int(-500000, 500000)]), at = [2 * r.int(-100000, 100000) + 1, 2 * r.int(-500000, 499999) + 1], a = list.findIndex((p, i) => i > 300 && Math.abs(cross(p, list[0], at)) % 4 === 2); return { buoys: [...r.shuffle(list), at], twice: Math.abs(cross(list[a], list[0], at)) } }, breaks: 'A mistake in the order, as it only has to happen once. Hardly any other group of three has this area.', catches: ['Multiplies in 32 bits', 'Keeps the first order for all pairs'] },
    { name: 'Largest size, on a curve', size: 800, make: (r, n) => ({ buoys: r.shuffle(range(0, n).map((i) => [i - 400, (i - 400) ** 2])), twice: 35999999 }), want: () => [], breaks: 'Equal directions by the thousand. The 319,600 pairs share only 1,597 slopes.', catches: ['Gives the triangle that comes closest'], near: ['every-three: python'] },
    { name: 'Largest size, in rows and columns', size: 800, make: (r, n) => { const grid = range(0, n - 1).map((i) => [(i % 40) * 30, Math.floor(i / 40) * 7]), last = (p) => p.join() === '870,0' || p.join() === '210,21'; return { buoys: [...r.shuffle(grid.filter((p) => !last(p))), ...grid.filter(last), [601, 68]], twice: 39231 } }, want: () => [797, 798, 799], breaks: 'Lines with up to 40 buoys on them. All pairs of such a line turn over at the same moment, and only one triangle in all fits.', catches: ['Keeps the first order for all pairs', 'Takes the shortest pairs of one line first'], near: ['every-three: python'] },
  ],
  random(r, n) {
    if (n) return { buoys: distinct(r, n, () => [2 * r.int(-500000, 500000), 2 * r.int(-500000, 500000)]), twice: 2 * r.int(1, 400000000000) + 1 }
    const buoys = distinct(r, r.int(3, 6), () => [r.int(0, 9), r.int(0, 7)])
    const size = r.chance(0.7) ? Math.abs(cross(...r.shuffle(buoys).slice(0, 3))) : 0
    return { buoys, twice: size || r.int(1, 30) }
  },
  worst: (n) => ({ buoys: range(0, n).map((i) => [2 * ((i * 7919) % 100003), 2 * ((i * 104729 + 17) % 99991)]), twice: 9999999999 }),

  approaches: [
    {
      id: 'every-three',
      name: 'Try every three buoys',
      time: 'O(n³)', space: 'O(1)',
      cost: 'Each group of three costs two products. For 800 buoys there are 800 · 799 · 798 / 6 groups, which is 85 million, and without a fitting triangle none of them is left out.',
      idea: [
        'Take three buoys a, b and c. The cross product of the ways from a to b and from a to c is exactly two times the area of their triangle, and it is a whole number.',
        'Its sign only says whether c lies to the left or to the right of the way from a to b. So compare the value without the sign with `twice`.',
      ],
      right: 'The two ways span a parallelogram, and the cross product is its area. The triangle is half of it. Every group of three is looked at, so a fitting one cannot be missed.',
      use: 'For up to about 300 buoys, or if most triangles are fine and the search ends early.',
      views: LAKE,
      *steps({ buoys, twice }) {
        const n = buoys.length
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
          const area = cross(buoys[i], buoys[j], buoys[k])
          if (Math.abs(area) === twice) { yield { at: ['area', 'found'], say: `Buoys ${i}, ${j} and ${k}: the cross product is ${minus(area)}. Without the sign that is exactly ${twice}, so this is the answer.`, vars: { i, j, k }, lake: lake(buoys, [i, j, k], 'good') }; return [i, j, k] }
          yield { at: 'area', say: `Buoys ${i}, ${j} and ${k}: the cross product is ${minus(area)}, not ${twice} or −${twice}.`, vars: { i, j, k }, lake: lake(buoys, [i, j, k], 'now') }
        }
        yield { at: 'none', say: `No group of three has twice the area ${twice}. The answer is an empty list.`, vars: { n }, lake: lake(buoys, [], 'now') }
        return []
      },
      code: {
        python: `
def pick_buoys(buoys, twice):
    n = len(buoys)
    for i in range(n):
        x, y = buoys[i]
        for j in range(i + 1, n):
            dx, dy = buoys[j][0] - x, buoys[j][1] - y
            for k in range(j + 1, n):
                u, v = buoys[k]
                if abs(dx * (v - y) - dy * (u - x)) == twice:  #@ area
                    return [i, j, k]                         #@ found
    return []                                                #@ none
`,
        js: `
function pickBuoys(buoys, twice) {
  const n = buoys.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = buoys[i];
    for (let j = i + 1; j < n; j++) {
      const dx = buoys[j][0] - x, dy = buoys[j][1] - y;
      for (let k = j + 1; k < n; k++) {
        const area = dx * (buoys[k][1] - y) - dy * (buoys[k][0] - x);              //@ area
        if (Math.abs(area) === twice) {                      //@ area
          return [i, j, k];                                  //@ found
        }
      }
    }
  }
  return [];                                                 //@ none
}
`,
        java: `
class Solution {
  static int[] pickBuoys(int[][] buoys, long twice) {
    int n = buoys.length;
    for (int i = 0; i < n; i++) {
      int x = buoys[i][0], y = buoys[i][1];
      for (int j = i + 1; j < n; j++) {
        long dx = buoys[j][0] - x, dy = buoys[j][1] - y;
        for (int k = j + 1; k < n; k++) {
          long area = dx * (buoys[k][1] - y) - dy * (buoys[k][0] - x);             //@ area
          if (Math.abs(area) == twice) {                     //@ area
            return new int[] {i, j, k};                      //@ found
          }
        }
      }
    }
    return new int[0];                                       //@ none
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> pickBuoys(const vector<vector<int>>& buoys, long long twice) {
  int n = buoys.size();
  for (int i = 0; i < n; i++) {
    int x = buoys[i][0], y = buoys[i][1];
    for (int j = i + 1; j < n; j++) {
      long long dx = buoys[j][0] - x, dy = buoys[j][1] - y;
      for (int k = j + 1; k < n; k++) {
        long long area = dx * (buoys[k][1] - y) - dy * (buoys[k][0] - x);          //@ area
        if (llabs(area) == twice) {                          //@ area
          return {i, j, k};                                  //@ found
        }
      }
    }
  }
  return {};                                                 //@ none
}
`,
      },
    },
    {
      id: 'turn-a-line',
      name: 'Turn a line and keep the buoys sorted',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'For 800 buoys 319,600 pairs are sorted by slope. After that each pair costs a binary search of at most 10 steps and one swap, so 3.2 million looks in all.',
      idea: [
        'Fix two buoys a and b. Twice the area with a third one grows with its distance from the line through a and b. If the others were sorted by this distance, a binary search would find `twice` or show that it is missing.',
        'Sorting anew for each pair takes too long. So let a line turn from straight down over level to straight up, and keep the buoys sorted from its right side to its left side. At the start that is the order by x, and for equal x by y.',
        'While the line turns, the order stays as it is, except at one kind of moment: when the line has the direction of a pair. Then these two are equally far from it. They stand side by side in the order and change places.',
        'So sort all pairs by their slope once and go through them. At each pair the order is the right one for the line through it: search for `twice` behind the two, then swap them.',
      ],
      right: [
        'Two buoys change their order only when the line has their direction, and each pair has exactly one such moment in half a turn. If several buoys lie on one line, its pairs come one after the other, sorted by their first and then by their second buoy. That way each swap happens between neighbours, and at the end the whole group is reversed.',
        'It is enough to search on the left side of each pair. Go along each side of a triangle from its left to its right end. If the middle corner lies below the longest side, the other two sides have the third corner on their left. If it lies above, the longest side does.',
      ],
      use: 'For every question about all pairs of points and a third one: the smallest or the largest triangle, or how many points lie on each side of a line.',
      views: { ...LAKE, ...ORDER },
      *steps({ buoys, twice }) {
        const names = range(0, buoys.length).sort((a, b) => buoys[a][0] - buoys[b][0] || buoys[a][1] - buoys[b][1]), p = names.map((i) => buoys[i]), n = p.length
        const pairs = range(0, n).flatMap((i) => range(i + 1, n).map((j) => [(p[j][1] - p[i][1]) / (p[j][0] - p[i][0]), i, j])).sort((a, b) => (a[0] === b[0] ? 0 : a[0] - b[0]) || a[1] - b[1] || a[2] - b[2])
        const order = range(0, n), place = [...order], cells = () => order.map((q) => names[q])
        yield { at: 'begin', say: 'The line begins straight down. Sorted from its right side to its left side, the buoys stand in the order of their x.', vars: { n }, lake: lake(buoys, [], 'now'), order: { cells: cells() }, sizes: { cells: order.map(() => '·') } }
        if (pairs.length) yield { at: 'pairs', say: `Sort the ${pairs.length} pairs by slope. The steepest way down comes first, from ${name(p[pairs[0][1]])} to ${name(p[pairs[0][2]])}.`, vars: { n } }
        for (const [, i, j] of pairs) {
          const k = place[i], area = order.map((q) => cross(p[i], p[j], p[q])), hit = range(k + 2, n).find((q) => area[q] === twice), left = area.slice(k + 2), two = [names[i], names[j]]
          const shown = { order: { cells: cells(), tone: { now: [k, k + 1], ...(hit === undefined ? {} : { good: [hit] }) } }, sizes: { cells: area.map(minus), tone: { now: [k, k + 1], pair: range(k + 2, n).filter((q) => q !== hit), ...(hit === undefined ? {} : { good: [hit] }) } } }
          if (hit !== undefined) { const three = [...two, names[order[hit]]]; yield { at: ['turn', 'search', 'found'], say: `The line runs through buoys ${two[0]} and ${two[1]}. On the left, buoy ${three[2]} has exactly ${twice}. So the answer is ${three.join(', ')}.`, vars: { i, j, k }, lake: lake(buoys, three, 'good'), ...shown }; return three }
          yield { at: ['turn', 'search', 'swap'], say: `The line runs through buoys ${two[0]} and ${two[1]}. On its left are ${left.length ? `${left.join(', ')}, no ${twice}` : 'no others'}. Then the two change places.`, vars: { i, j, k }, lake: lake(buoys, two, 'now', { now: two, pair: order.slice(k + 2).map((q) => names[q]) }), ...shown }
          ;[order[k], order[k + 1]] = [j, i]; place[i] = k + 1; place[j] = k
        }
        yield { at: 'none', say: `The line has made half a turn, and the order is reversed. No triangle has ${twice}, so the list is empty.`, vars: { n }, lake: lake(buoys, [], 'now'), order: { cells: cells() }, sizes: { cells: order.map(() => '·') } }
        return []
      },
      code: {
        python: `
from math import inf

def pick_buoys(buoys, twice):
    n = len(buoys)
    names = sorted(range(n), key=lambda i: buoys[i])         #@ begin
    p = [buoys[i] for i in names]                            #@ begin
    order, place = list(range(n)), list(range(n))            #@ begin
    pairs = []
    for i, (x, y) in enumerate(p):
        for j, (u, v) in enumerate(p[i + 1:], i + 1):
            pairs.append(((v - y) / (u - x) if u > x else inf, i, j))              #@ pairs
    pairs.sort()                                             #@ pairs
    for _, i, j in pairs:
        (x, y), (u, v), k = p[i], p[j], place[i]             #@ turn
        dx, dy = u - x, v - y                                #@ turn
        goal = twice + dx * y - dy * x
        low, high = k + 2, n
        while low < high:                                    #@ search
            mid = (low + high) // 2                          #@ search
            a, b = p[order[mid]]                             #@ search
            if dx * b - dy * a < goal:
                low = mid + 1
            else:
                high = mid
        if low < n:
            a, b = p[order[low]]
            if dx * b - dy * a == goal:
                return [names[i], names[j], names[order[low]]]                     #@ found
        order[k], order[k + 1] = j, i                        #@ swap
        place[i], place[j] = k + 1, k                        #@ swap
    return []                                                #@ none
`,
        js: `
function pickBuoys(buoys, twice) {
  const byPlace = (a, b) => buoys[a][0] - buoys[b][0] || buoys[a][1] - buoys[b][1];
  const names = buoys.map((_, i) => i).sort(byPlace);        //@ begin
  const p = names.map((i) => buoys[i]), n = p.length;        //@ begin
  const order = p.map((_, i) => i), place = [...order];      //@ begin
  const slopes = [], from = [], to = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      slopes.push((p[j][1] - p[i][1]) / (p[j][0] - p[i][0]));                      //@ pairs
      from.push(i);                                          //@ pairs
      to.push(j);                                            //@ pairs
    }
  }
  // Infinity - Infinity is NaN, so two upright pairs are compared by their numbers too
  const pairs = slopes.map((_, t) => t).sort((a, b) => slopes[a] - slopes[b] || a - b);  //@ pairs
  for (const t of pairs) {
    const i = from[t], j = to[t], k = place[i], [x, y] = p[i];                     //@ turn
    const dx = p[j][0] - x, dy = p[j][1] - y;                //@ turn
    const area = (q) => dx * (p[q][1] - y) - dy * (p[q][0] - x);
    let low = k + 2, high = n;
    while (low < high) {                                     //@ search
      const mid = (low + high) >> 1;                         //@ search
      if (area(order[mid]) < twice) low = mid + 1;
      else high = mid;
    }
    if (low < n && area(order[low]) === twice) {
      return [names[i], names[j], names[order[low]]];        //@ found
    }
    order[k] = j;                                            //@ swap
    order[k + 1] = i;                                        //@ swap
    place[i] = k + 1;                                        //@ swap
    place[j] = k;                                            //@ swap
  }
  return [];                                                 //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pickBuoys(int[][] buoys, long twice) {
    int n = buoys.length;
    Integer[] names = new Integer[n];
    for (int i = 0; i < n; i++) names[i] = i;
    Comparator<Integer> byX = Comparator.comparingInt(i -> buoys[i][0]);
    Arrays.sort(names, byX.thenComparingInt(i -> buoys[i][1]));                    //@ begin
    int[][] p = new int[n][];
    int[] order = new int[n], place = new int[n];            //@ begin
    for (int i = 0; i < n; i++) {
      p[i] = buoys[names[i]];                                //@ begin
      order[i] = place[i] = i;                               //@ begin
    }
    double[] slopes = new double[n * n];
    List<Integer> pairs = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        slopes[i * n + j] = (double) (p[j][1] - p[i][1]) / (p[j][0] - p[i][0]);    //@ pairs
        pairs.add(i * n + j);                                //@ pairs
      }
    }
    pairs.sort((a, b) -> Double.compare(slopes[a], slopes[b]));                    //@ pairs
    for (int t : pairs) {
      int i = t / n, j = t % n, k = place[i], x = p[i][0], y = p[i][1];            //@ turn
      long dx = p[j][0] - x, dy = p[j][1] - y;               //@ turn
      int low = k + 2, high = n;
      while (low < high) {                                   //@ search
        int mid = (low + high) / 2;                          //@ search
        int[] q = p[order[mid]];                             //@ search
        if (dx * (q[1] - y) - dy * (q[0] - x) < twice) low = mid + 1;
        else high = mid;
      }
      if (low < n) {
        int[] q = p[order[low]];
        if (dx * (q[1] - y) - dy * (q[0] - x) == twice) {
          return new int[] {names[i], names[j], names[order[low]]};                //@ found
        }
      }
      order[k] = j;                                          //@ swap
      order[k + 1] = i;                                      //@ swap
      place[i] = k + 1;                                      //@ swap
      place[j] = k;                                          //@ swap
    }
    return new int[0];                                       //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <limits>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

vector<int> pickBuoys(const vector<vector<int>>& buoys, long long twice) {
  int n = buoys.size();
  vector<int> names(n);
  iota(names.begin(), names.end(), 0);
  sort(names.begin(), names.end(), [&](int a, int b) { return buoys[a] < buoys[b]; });  //@ begin
  vector<long long> xs, ys;
  for (int i : names) {
    xs.push_back(buoys[i][0]);                               //@ begin
    ys.push_back(buoys[i][1]);                               //@ begin
  }
  vector<int> order(n), place(n);
  iota(order.begin(), order.end(), 0);                       //@ begin
  iota(place.begin(), place.end(), 0);                       //@ begin
  vector<pair<double, int>> pairs;
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      double slope = numeric_limits<double>::infinity();     //@ pairs
      if (xs[j] > xs[i]) slope = double(ys[j] - ys[i]) / double(xs[j] - xs[i]);    //@ pairs
      pairs.push_back({slope, i * n + j});                   //@ pairs
    }
  }
  sort(pairs.begin(), pairs.end());                          //@ pairs
  for (const auto& [slope, t] : pairs) {
    int i = t / n, j = t % n, k = place[i];                  //@ turn
    long long x = xs[i], y = ys[i], dx = xs[j] - x, dy = ys[j] - y;                //@ turn
    auto area = [&](int q) { return dx * (ys[q] - y) - dy * (xs[q] - x); };
    int low = k + 2, high = n;
    while (low < high) {                                     //@ search
      int mid = (low + high) / 2;                            //@ search
      if (area(order[mid]) < twice) low = mid + 1;
      else high = mid;
    }
    if (low < n && area(order[low]) == twice) {
      return {names[i], names[j], names[order[low]]};        //@ found
    }
    order[k] = j;                                            //@ swap
    order[k + 1] = i;                                        //@ swap
    place[i] = k + 1;                                        //@ swap
    place[j] = k;                                            //@ swap
  }
  return {};                                                 //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes twice for the area itself',
      js: `
function pickBuoys(buoys, twice) {
  for (let i = 0; i < buoys.length; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) {
    const [a, b, c] = [buoys[i], buoys[j], buoys[k]];
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2 === twice) return [i, j, k];
  }
  return [];
}
`,
    },
    {
      name: 'Forgets the sign',
      js: `
function pickBuoys(buoys, twice) {
  const n = buoys.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = buoys[i], dx = buoys[j][0] - a[0], dy = buoys[j][1] - a[1];
    for (let k = j + 1; k < n; k++) if (dx * (buoys[k][1] - a[1]) - dy * (buoys[k][0] - a[0]) === twice) return [i, j, k];
  }
  return [];
}
`,
    },
    {
      name: 'Rounds half areas down',
      js: `
function pickBuoys(buoys, twice) {
  const n = buoys.length, area = Math.floor(twice / 2);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = buoys[i], dx = buoys[j][0] - a[0], dy = buoys[j][1] - a[1];
    for (let k = j + 1; k < n; k++) if (Math.floor(Math.abs(dx * (buoys[k][1] - a[1]) - dy * (buoys[k][0] - a[0])) / 2) === area) return [i, j, k];
  }
  return [];
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function pickBuoys(buoys, twice) {
  const n = buoys.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = buoys[i], dx = buoys[j][0] - a[0], dy = buoys[j][1] - a[1];
    for (let k = j + 1; k < n; k++) if (Math.abs((Math.imul(dx, buoys[k][1] - a[1]) - Math.imul(dy, buoys[k][0] - a[0])) | 0) === twice) return [i, j, k];
  }
  return [];
}
`,
    },
    {
      name: 'Gives the triangle that comes closest',
      js: `
function pickBuoys(buoys, twice) {
  const n = buoys.length;
  let best = [], off = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = buoys[i], dx = buoys[j][0] - a[0], dy = buoys[j][1] - a[1];
    for (let k = j + 1; k < n; k++) {
      const d = Math.abs(Math.abs(dx * (buoys[k][1] - a[1]) - dy * (buoys[k][0] - a[0])) - twice);
      if (d < off) { off = d; best = [i, j, k]; }
    }
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the first order for all pairs',
      js: `
function pickBuoys(buoys, twice) {
  const names = buoys.map((_, i) => i).sort((a, b) => buoys[a][0] - buoys[b][0] || buoys[a][1] - buoys[b][1]);
  const p = names.map((i) => buoys[i]), n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const area = (q) => (p[j][0] - p[i][0]) * (p[q][1] - p[i][1]) - (p[j][1] - p[i][1]) * (p[q][0] - p[i][0]);
    for (const [goal, from, to] of [[twice, j + 1, n], [-twice, 0, i]]) {
      let low = from, high = to;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (area(mid) < goal) low = mid + 1;
        else high = mid;
      }
      if (low < to && area(low) === goal) return [names[i], names[j], names[low]];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Takes the shortest pairs of one line first',
      js: `
function pickBuoys(buoys, twice) {
  const names = buoys.map((_, i) => i).sort((a, b) => buoys[a][0] - buoys[b][0] || buoys[a][1] - buoys[b][1]);
  const p = names.map((i) => buoys[i]), n = p.length, order = p.map((_, i) => i), place = [...order];
  const slope = [], far = [], from = [], to = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1];
    slope.push(dy / dx);
    far.push(dx * dx + dy * dy);
    from.push(i);
    to.push(j);
  }
  for (const t of slope.map((_, t) => t).sort((a, b) => slope[a] - slope[b] || far[a] - far[b])) {
    const i = from[t], j = to[t], a = place[i], b = place[j];
    const area = (q) => (p[j][0] - p[i][0]) * (p[q][1] - p[i][1]) - (p[j][1] - p[i][1]) * (p[q][0] - p[i][0]);
    let low = Math.max(a, b) + 1, high = n;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (area(order[mid]) < twice) low = mid + 1;
      else high = mid;
    }
    if (low < n && area(order[low]) === twice) return [names[i], names[j], names[order[low]]];
    order[a] = j;
    order[b] = i;
    place[i] = b;
    place[j] = a;
  }
  return [];
}
`,
    },
    {
      name: 'Rounds directions to whole degrees',
      js: `
function pickBuoys(buoys, twice) {
  const names = buoys.map((_, i) => i).sort((a, b) => buoys[a][0] - buoys[b][0] || buoys[a][1] - buoys[b][1]);
  const p = names.map((i) => buoys[i]), n = p.length, order = p.map((_, i) => i), place = [...order], pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([Math.round((Math.atan2(p[j][1] - p[i][1], p[j][0] - p[i][0]) * 180) / Math.PI), i, j]);
  pairs.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of pairs) {
    const area = (q) => (p[j][0] - p[i][0]) * (p[q][1] - p[i][1]) - (p[j][1] - p[i][1]) * (p[q][0] - p[i][0]);
    const a = place[i], b = place[j];
    let low = Math.max(a, b) + 1, high = n;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (area(order[mid]) < twice) low = mid + 1;
      else high = mid;
    }
    if (low < n && area(order[low]) === twice) return [names[i], names[j], names[order[low]]];
    order[a] = j;
    order[b] = i;
    place[i] = b;
    place[j] = a;
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Twice the area, not the area', text: 'The cross product is two times the area, and so is `twice`. Compare them directly. Who divides one of them by 2 gets a triangle that is too large or too small.', wrong: 'Takes twice for the area itself', shows: { buoys: [[8, 1], [1, 7], [3, 5], [3, 1], [9, 4]], twice: 15 } },
    { title: 'The cross product can be negative', text: 'Its sign tells on which side the third buoy lies, and that depends on the order in which you take the three. For the area only the value counts.', wrong: 'Forgets the sign', shows: { buoys: [[0, 1], [3, 6], [5, 2]], twice: 22 } },
    { title: 'Searching in an order that does not fit', text: 'A binary search needs values that grow. The order by x fits a line that stands upright, and no other. For each pair the buoys have to be sorted by their distance from the line through it.', wrong: 'Keeps the first order for all pairs', shows: { buoys: [[8, 2], [7, 5], [4, 1], [1, 7]], twice: 27 } },
    { title: 'Rounded directions', text: 'If two pairs come in the wrong order, two buoys that are not neighbours change places. From then on the list is not sorted, and nothing tells you so. Compare the slopes exactly.' },
    { title: 'Pairs on one line in any order', text: 'Three buoys on one line give three pairs with the same direction. It seems natural to take the short ones first, but then the long pair changes places while a buoy still lies between. Sort pairs of one direction by their first and then by their second buoy.', wrong: 'Takes the shortest pairs of one line first', shows: { buoys: [[6, 6], [7, 7], [1, 0], [3, 0], [6, 0]], twice: 6 } },
  ],
  questions: [
    { q: 'Why are the two buoys of a pair always neighbours?', a: 'When the line runs through both, they have the same distance from it, namely 0. Any buoy between them in the order would have this distance as well, so it lies on the same line. Without such a third one they stand side by side, and with one the pairs of that line come in an order that keeps it true.' },
    { q: 'What changes if I want to count all such triangles?', a: 'Do not stop at the first one, and count how often `twice` appears behind the pair, with one search for its first place and one for its last. Look on the right side for −`twice` in the same way. Then every triangle is found at each of its three sides, so divide by 3.' },
    { q: 'Why is a double good enough for the slopes?', a: 'A division gives the double that lies nearest to the true value, so equal slopes always give the same one. Two different slopes here differ by at least one part in 4 trillion, and a double is about a thousand times finer.' },
    { q: 'Can the memory for all pairs be saved?', a: 'Yes, with a heap that only holds the next moment for each two neighbours in the order. After a swap there are at most two new neighbours to look at. It needs O(n) memory and is a bit slower.' },
  ],
  related: ['largest-sail-on-four-hooks', 'triangles-around-the-centre', 'most-points-on-one-line'],
}
