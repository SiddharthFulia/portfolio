const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`
const twice = ([ax, ay], [bx, by], [cx, cy]) => Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay))
const COAST = { type: 'plane', label: 'the coast, and the triangle in question' }

/** The line for the pictures: the places of the points that are left, and what is drawn of them. */
function lineOf(points) {
  const left = points.map((_, i) => i), gone = []
  return {
    left,
    /** The places of a point and of its two neighbours. */
    corners: (i) => { const j = left.indexOf(i); return [left[j - 1], i, left[j + 1]] },
    size(i) { return twice(...this.corners(i).map((c) => points[c])) },
    inner: () => left.slice(1, -1),
    take(i) { left.splice(left.indexOf(i), 1); gone.push(i) },
    draw(tone = {}, shape) { return { points, lines: left.slice(1).map((p, j) => [left[j], p]), ...(shape ? { shape } : {}), tone: { gone: [...gone], ...tone } } },
  }
}

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const HEAP = `
function fewerPoints(points, k) {
  const n = points.length, before = points.map((_, i) => i - 1), behind = points.map((_, i) => i + 1);
  const triangle = Array(n).fill(0), sizes = [], places = [];
  const measure = (i) => {
    const [ax, ay] = points[before[i]], [bx, by] = points[i], [cx, cy] = points[behind[i]];
    return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));
  };
  const less = (s, i, t, j) => s < t || (s === t && i < j);
  const push = (s, i) => {
    let at = sizes.length;
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (!less(s, i, sizes[up], places[up])) break;
      sizes[at] = sizes[up]; places[at] = places[up]; at = up;
    }
    sizes[at] = s; places[at] = i;
  };
  const pop = () => {
    const top = [sizes[0], places[0]], s = sizes.pop(), i = places.pop(), count = sizes.length;
    if (count) {
      let at = 0;
      for (let down = 1; down < count; down = 2 * at + 1) {
        if (down + 1 < count && less(sizes[down + 1], places[down + 1], sizes[down], places[down])) down++;
        if (!less(sizes[down], places[down], s, i)) break;
        sizes[at] = sizes[down]; places[at] = places[down]; at = down;
      }
      sizes[at] = s; places[at] = i;
    }
    return top;
  };
  for (let i = 1; i < n - 1; i++) { triangle[i] = measure(i); push(triangle[i], i); }
  let left = n;
  while (left > k && sizes.length) {
    const [s, i] = pop();
    if (s !== triangle[i]) continue;
    triangle[i] = NaN; left--;
    const a = before[i], b = behind[i];
    behind[a] = b; before[b] = a;
    for (const j of [a, b]) {
      if (j === 0 || j === n - 1) continue;
      triangle[j] = measure(j); push(triangle[j], j);
    }
  }
  const out = [];
  for (let i = 0; i < n; i = behind[i]) out.push(points[i]);
  return out;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), HEAP)

export default {
  rank: 9028,
  title: 'Draw a coast with fewer points',
  known: ['Visvalingam line simplification', 'heap with old entries', 'doubly linked list'],
  also: ['simplify a polyline by smallest triangle', 'line simplification', 'reduce the points of a path on a map'],
  level: 'hard',
  sections: ['heaps', 'geometry'],
  parts: { 'linked-lists': 'neighbours-that-change', heaps: 'undo-and-combine', geometry: 'points-and-lines' },
  tags: ['heap', 'linked list', 'geometry'],
  topics: ['linked-lists', 'heaps'],
  about: 'A map gets smaller, and its coast may only keep k points. Again and again the point that matters least is taken out.',

  task: [
    'A coast on a map is a line through `points`, from the first one to the last one in this order. Each point is `[x, y]`. For a smaller map only `k` of them may stay.',
    'Every point except the two at the ends forms a triangle with the point before it and the one behind it. The smaller this triangle is, the less anybody will miss the point. So take out the point with the smallest triangle. Its neighbours then have new neighbours and new triangles. Go on like this until `k` points are left.',
    'If several triangles are equally small, take out the point that comes first in the line. Three points on one straight line, or two at the same place, make a triangle of size 0. Return the points that are left, in their order.',
  ],
  call: {
    name: 'fewerPoints',
    takes: {
      points: { type: 'int[][]', label: 'Points (x, y)', min: -1000000, max: 1000000, least: 2, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Points that stay', min: 2, max: 100000 },
    },
    gives: 'int[][]',
    valid({ points, k }) {
      if (points.some((p) => p.length !== 2)) return 'Each point needs two numbers, such as [4, 7].'
      if (k > points.length) return `There are only ${points.length} points, so k can be ${points.length} at most.`
    },
  },
  examples: [
    { in: { points: [[0, 1], [2, 2], [3, 0], [5, 4], [6, 0], [10, 4], [8, 7], [11, 6]], k: 4 }, out: [[0, 1], [3, 0], [6, 0], [11, 6]], why: 'Out go (2, 2), then (8, 7). Now (10, 4) lies close to the straight line from (6, 0) to (11, 6), and its triangle is the smallest. The last one to go is (5, 4).' },
    { in: { points: [[0, 0], [2, 3], [4, 0], [6, 3], [8, 0]], k: 4 }, out: [[0, 0], [4, 0], [6, 3], [8, 0]], why: 'All three triangles are equally large. So the first of the three points goes.' },
    { in: { points: [[5, 1], [2, 9], [-3, 4]], k: 2 }, out: [[5, 1], [-3, 4]], why: 'The two ends always stay, and here nothing else does.' },
    { in: { points: [[7, 7], [1, 2]], k: 2 }, out: [[7, 7], [1, 2]], why: 'Both points are ends. There is no triangle, and nothing has to go.' },
  ],
  limits: [
    { is: '2 to 100,000 points', so: 'To measure all triangles again after each point makes up to 5 billion triangles.' },
    { is: 'Coordinates between -1,000,000 and 1,000,000', so: 'A product of two distances can reach 4,000,000,000,000. In Java and C++ that needs 64 bits.' },
  ],
  hints: [
    'You only compare sizes. So you can work with twice the area, a whole number, and you need no division.',
    'When a point goes, which triangles change? How do you find the new neighbours of a point if others between them have gone already?',
    'A heap gives you the smallest triangle quickly, but it cannot change an entry in its middle. What if you leave the old entry in and push the new one? How do you recognise later that an entry is out of date?',
  ],
  asks: {
    views: { coast: COAST },
    *steps({ points, k }) {
      const line = lineOf(points)
      yield { say: `${points.length} points, and ${k} of them may stay. The ends ${name(points[0])} and ${name(points[points.length - 1])} are never taken out.`, coast: line.draw({ kept: [0, points.length - 1] }) }
      while (line.left.length > k) {
        const sizes = line.inner().map((i) => line.size(i)), least = Math.min(...sizes), i = line.inner()[sizes.indexOf(least)], many = sizes.filter((s) => s === least).length
        const corners = line.corners(i)
        line.take(i)
        yield { say: `The triangle at ${name(points[i])} is the smallest${many > 1 ? ', the first of several' : ''}. Take the point out and draw a straight line from ${name(points[corners[0]])} to ${name(points[corners[2]])}.`, coast: line.draw({ bad: [i], gone: range(0, points.length).filter((p) => p !== i && !line.left.includes(p)) }, corners) }
      }
      yield { say: `${k} points are left: ${line.left.map((i) => name(points[i])).join(', ')}.`, coast: line.draw({ good: [...line.left] }) }
    },
  },
  hidden: [
    { name: 'Half of an odd number', in: { points: [[2, 2], [4, 1], [5, 2], [6, 1], [10, 1]], k: 4 }, breaks: 'Dividing by two in whole numbers. Twice the areas are 3, 2 and 4, so (5, 2) goes. Cut in half, 3 and 2 both become 1.', catches: ['Halves the areas and cuts off the rest'] },
    { name: 'All of them stay', in: { points: [[1, 1], [2, 6], [3, 3], [9, 2]], k: 4 }, breaks: 'Taking out one point before looking at k.' },
    { name: 'The neighbour grows', in: { points: [[0, 0], [1, 3], [2, 5], [6, 3], [9, 5], [12, 0]], k: 4 }, breaks: 'Deciding by the triangles of the beginning. When (1, 3) has gone, the triangle at (2, 5) is much larger than before.', catches: ['Sorts the triangles once'] },
    { name: 'The neighbour on the left shrinks', in: { points: [[0, 0], [5, 4], [9, 8], [10, 2], [14, 9], [19, 3]], k: 3 }, breaks: 'Measuring only the neighbour behind the point again. The one before it has a new triangle as well.', catches: ['Renews only the neighbour behind'] },
    { name: 'To the left and to the right', in: { points: [[0, 5], [3, 0], [6, 5], [9, 9], [12, 4], [15, 5]], k: 4 }, breaks: 'Comparing areas with a sign. A turn to the other side makes the number negative, but the triangle is not small.', catches: ['Compares areas with their sign'] },
    { name: 'A straight piece', in: { points: [[0, 0], [2, 1], [4, 2], [6, 3], [7, 9], [8, 0]], k: 4 }, breaks: 'Skipping triangles of size 0, or taking the ends for such a triangle. The points on the straight piece go first.', catches: ['Gives the ends a triangle of size 0'] },
    { name: 'Equal ones after a change', in: { points: [[0, 0], [1, 2], [2, 0], [3, 2], [4, 0], [5, 2], [6, 0]], k: 4 }, breaks: 'Taking any of several equal triangles. It has to be the first one in the line, also when its size is new.', catches: ['Takes the last of several equal ones'] },
    { name: 'An entry that is out of date', in: { points: [[0, 7], [2, 5], [3, 7], [5, 2], [6, 7], [11, 3]], k: 3 }, breaks: 'Believing each entry of the heap whose point is still there. The size in it can be one from before.', catches: ['Believes entries that are out of date'] },
    { name: 'Equal ones, far apart', in: { points: [[0, 1000000], [-999999, -999999], [-1000000, -999999], [999999, 0], [0, 0], [0, -1000000]], k: 3 }, breaks: 'Size and place put together into one number for the heap. In JavaScript it goes beyond 2^53 here, and the place is lost. Products in 32 bits fail too.', catches: ['Multiplies in 32 bits'] },
    { name: 'A product that turns into 0', in: { points: [[0, 0], [65536, 1], [0, 65536], [3, 9], [5, 5]], k: 4 }, breaks: 'Twice the triangle at (65536, 1) is 4,294,967,296. In 32 bits nothing is left of it, and the point seems to lie on a straight line.', catches: ['Multiplies in 32 bits'] },
    { name: 'A thousand points by chance', size: 1000, make: (r, n) => ({ points: range(0, n).map((i) => [i, r.int(0, 9)]), k: Math.max(2, n >> 1) }), breaks: 'Any slip in a long run in which half of the points go. The triangles are small, so many of them are equal or differ by 1.', catches: ['Halves the areas and cuts off the rest', 'Sorts the triangles once', 'Believes entries that are out of date'] },
    { name: 'Largest size, only the ends stay', size: 100000, make: 'worst', want: ({ points }) => [points[0], points[points.length - 1]], breaks: 'Measuring every triangle again for each point that goes. That happens 99,998 times here.', catches: ['measure-all-again'] },
    { name: 'Largest size, half of them go', size: 100000, make: 'random', breaks: 'Searching the smallest triangle by looking at all. Even if you note the sizes, each round has to read them all.', catches: ['measure-all-again', 'Sorts the triangles once'] },
    { name: 'Largest size, teeth of a saw', size: 100000, make: (r, n) => ({ points: range(0, n).map((i) => [i, i % 2 ? r.pick([3, 3, 3, 4]) : 0]), k: Math.max(2, Math.floor(n / 3)) }), breaks: 'Mixing up the order of equal sizes. At the beginning twice the triangles are only 6, 7 or 8.', catches: ['Halves the areas and cuts off the rest', 'measure-all-again', 'Takes the last of several equal ones'] },
    { name: 'Largest size, as far apart as allowed', size: 100000, make: (r, n) => ({ points: range(0, n).map((i) => [i % 2 ? 1000000 - r.int(0, 999) : r.int(0, 999) - 1000000, r.int(-1000000, 1000000)]), k: Math.max(2, n >> 2) }), breaks: 'Sizes of up to 4,000,000,000,000, where the numbers of 32 bits end at about 2 billion.', catches: ['measure-all-again', 'Multiplies in 32 bits'] },
  ],
  random(r, n = r.int(2, 8)) {
    const many = n > 8
    return { points: range(0, n).map((i) => (many ? [Math.round((2000000 * i) / n) - 1000000 + r.int(0, 20), r.int(-30000, 30000)] : [r.int(0, 9), r.int(0, 9)])), k: many ? Math.max(2, n >> 1) : r.int(2, n) }
  },
  worst: (n) => ({ points: range(0, n).map((i) => [8 * i, (i * 7919) % 10007]), k: 2 }),

  approaches: [
    {
      id: 'measure-all-again',
      name: 'Measure all triangles again for each point',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each round looks at every inner point that is left. From 100,000 points down to 2 that makes 5 billion triangles.',
      idea: [
        'Do what the task says. Go along the line, measure the triangle at each inner point and remember the smallest one. Take a new one only if it is **strictly** smaller, then the first of several equal ones stays.',
        'Take this point out of the array. The ones behind it move up, so the neighbours in the array are the neighbours on the coast again.',
      ],
      right: 'Every round works with the line as it is now, so nothing can be out of date. The loop leaves out the first and the last place, so the ends stay.',
      use: 'For a few thousand points, and to check the faster way.',
      views: { coast: COAST, sizes: { type: 'grid', look: 'table', label: 'twice the triangle, and its point' } },
      *steps({ points, k }) {
        const line = lineOf(points)
        const sizes = (at) => { const inner = line.inner(), j = inner.indexOf(at); return { rows: inner.length ? [inner.map((i) => line.size(i)), inner.map((i) => points[i].join(','))] : [['–'], ['–']], left: ['twice', 'point'], tone: { now: j < 0 ? [] : [[0, j], [1, j]] } } }
        yield { at: 'begin', say: `Copy the line. It has ${points.length} points, and ${k} may stay.`, coast: line.draw(), sizes: sizes() }
        while (line.left.length > k) {
          const inner = line.inner(), all = inner.map((i) => line.size(i)), i = inner[all.indexOf(Math.min(...all))], corners = line.corners(i)
          yield { at: 'measure', say: `Measure ${inner.length === 1 ? 'the only inner point' : `all ${inner.length} inner points`}. The smallest number is ${line.size(i)}, at ${name(points[i])}.`, coast: line.draw({ now: [i] }, corners), sizes: sizes(i) }
          line.take(i)
          yield { at: 'take', say: `Take ${name(points[i])} out. ${line.left.length} points are left.`, coast: line.draw(), sizes: sizes() }
        }
        yield { at: 'end', say: `That is no more than ${k}. Return the line.`, coast: line.draw({ good: [...line.left] }), sizes: sizes() }
        return line.left.map((i) => points[i])
      },
      code: {
        python: `
def fewer_points(points, k):
    line = list(points)                        #@ begin
    while len(line) > k:
        smallest, place = None, 0
        for i in range(1, len(line) - 1):
            (ax, ay), (bx, by), (cx, cy) = line[i - 1], line[i], line[i + 1]   #@ measure
            size = abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay))          #@ measure
            if smallest is None or size < smallest:
                smallest, place = size, i      #@ measure
        line.pop(place)                        #@ take
    return line                                #@ end
`,
        js: `
function fewerPoints(points, k) {
  const line = [...points];                    //@ begin
  while (line.length > k) {
    let smallest = Infinity, place = 0;
    for (let i = 1; i < line.length - 1; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], [cx, cy] = line[i + 1];   //@ measure
      const size = Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));       //@ measure
      if (size < smallest) {
        smallest = size;                       //@ measure
        place = i;                             //@ measure
      }
    }
    line.splice(place, 1);                     //@ take
  }
  return line;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] fewerPoints(int[][] points, int k) {
    int[][] line = points.clone();             //@ begin
    int count = line.length;                   //@ begin
    while (count > k) {
      long smallest = Long.MAX_VALUE;
      int place = 0;
      for (int i = 1; i < count - 1; i++) {
        int[] a = line[i - 1], b = line[i], c = line[i + 1];        //@ measure
        long one = (long) (b[0] - a[0]) * (c[1] - a[1]);            //@ measure
        long other = (long) (c[0] - a[0]) * (b[1] - a[1]);          //@ measure
        if (Math.abs(one - other) < smallest) {
          smallest = Math.abs(one - other);    //@ measure
          place = i;                           //@ measure
        }
      }
      System.arraycopy(line, place + 1, line, place, count - place - 1);   //@ take
      count--;                                 //@ take
    }
    return Arrays.copyOf(line, count);         //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<vector<int>> fewerPoints(vector<vector<int>>& points, int k) {
  vector<vector<int>> line = points;           //@ begin
  while ((int)line.size() > k) {
    long long smallest = LLONG_MAX;
    int place = 0;
    for (int i = 1; i + 1 < (int)line.size(); i++) {
      auto &a = line[i - 1], &b = line[i], &c = line[i + 1];        //@ measure
      long long one = (long long)(b[0] - a[0]) * (c[1] - a[1]);     //@ measure
      long long other = (long long)(c[0] - a[0]) * (b[1] - a[1]);   //@ measure
      if (llabs(one - other) < smallest) {
        smallest = llabs(one - other);         //@ measure
        place = i;                             //@ measure
      }
    }
    line.erase(line.begin() + place);          //@ take
  }
  return line;                                 //@ end
}
`,
      },
    },
    {
      id: 'chain-and-heap',
      name: 'Chain the points, and ask a heap for the smallest',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A point that goes brings at most two new triangles. So no more than 300,000 entries ever get into the heap, and each one costs about 18 steps.',
      idea: [
        'Only two triangles change when a point goes: those of its two neighbours. So let each point note its neighbours `before` and `behind`. Taking a point out means tying these two together, and nobody has to move.',
        'A **heap** holds the size of each triangle with the place of its point. Equal sizes are ordered by the place, as the task wants it. When a triangle changes, push the new size and leave the old entry where it is.',
        'So an entry can be out of date. Keep the size that counts now in `triangle`. If the entry you take from the heap does not agree with it, throw it away.',
      ],
      right: 'For each point that is left the entry with its present size is in the heap. Entries that are out of date do not agree with `triangle`, and a point that has gone agrees with none. So the first entry that agrees is the smallest triangle of all, and the first one in the line among equal ones.',
      use: 'Whenever the best of many is taken and only its neighbours change. Maps on a screen are drawn with fewer points in this way.',
      views: { coast: COAST, heap: { type: 'grid', look: 'table', label: 'heap in order: twice the triangle, and its point' } },
      *steps({ points, k }) {
        const line = lineOf(points), triangle = new Map(line.inner().map((i) => [i, line.size(i)]))
        let entries = [...triangle].map(([i, size]) => [size, i])
        const order = () => entries.sort((a, b) => a[0] - b[0] || a[1] - b[1])
        const heap = (fresh = []) => {
          order()
          const where = (test) => entries.flatMap(([size, i], j) => (test(size, i) ? [[0, j], [1, j]] : []))
          return { rows: entries.length ? [entries.map(([size]) => size), entries.map(([, i]) => points[i].join(','))] : [['–'], ['–']], left: ['twice', 'point'], tone: { now: where((_, i) => fresh.includes(i) && triangle.has(i)).filter(([, j]) => entries[j][0] === triangle.get(entries[j][1])), gone: where((size, i) => triangle.get(i) !== size) } }
        }
        yield { at: 'begin', say: `Chain the points and measure ${triangle.size === 1 ? 'the only triangle' : `all ${triangle.size} triangles`} once. The heap has the smallest one in front.`, coast: line.draw(), heap: heap() }
        while (line.left.length > k) {
          order()
          const [size, i] = entries.shift()
          if (triangle.get(i) !== size) {
            yield { at: ['pop', 'old'], say: `The heap gives ${size} at ${name(points[i])}. ${triangle.has(i) ? `But this triangle has ${triangle.get(i)} now` : 'But this point has gone'}, so the entry is out of date. Throw it away.`, coast: line.draw({ bad: [i] }), heap: heap() }
            continue
          }
          const corners = line.corners(i), [a, , b] = corners
          yield { at: 'pop', say: `The heap gives ${size} at ${name(points[i])}, and that is its size now. So this point goes.`, coast: line.draw({ now: [i] }, corners), heap: heap() }
          line.take(i)
          triangle.delete(i)
          const fresh = [a, b].filter((j) => line.inner().includes(j)), told = []
          for (const j of fresh) { const was = triangle.get(j); triangle.set(j, line.size(j)); entries.push([line.size(j), j]); told.push(`${name(points[j])} has ${line.size(j)} instead of ${was}`) }
          yield { at: ['take', ...(fresh.length ? ['renew'] : [])], say: `Tie ${name(points[a])} and ${name(points[b])} together. ${told.length ? `Now ${told.join(', and ')}.` : 'Both are ends and have no triangle.'}`, coast: line.draw({ pair: fresh }), heap: heap(fresh) }
        }
        yield { at: 'end', say: `${k} points are left. Walk along the chain and return them.`, coast: line.draw({ good: [...line.left] }), heap: heap() }
        return line.left.map((i) => points[i])
      },
      code: {
        python: `
import heapq

def fewer_points(points, k):
    n = len(points)
    before = list(range(-1, n - 1))            #@ begin
    behind = list(range(1, n + 1))             #@ begin

    def measure(i):
        ax, ay = points[before[i]]
        bx, by = points[i]
        cx, cy = points[behind[i]]
        return abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay))

    triangle = [0] * n
    heap = []
    for i in range(1, n - 1):
        triangle[i] = measure(i)               #@ begin
        heap.append((triangle[i], i))          #@ begin
    heapq.heapify(heap)                        #@ begin
    left = n
    while left > k:
        size, i = heapq.heappop(heap)          #@ pop
        if size != triangle[i]:
            continue                           #@ old
        triangle[i] = -1                       #@ take
        left -= 1                              #@ take
        a, b = before[i], behind[i]            #@ take
        behind[a], before[b] = b, a            #@ take
        for j in (a, b):
            if 0 < j < n - 1:
                triangle[j] = measure(j)       #@ renew
                heapq.heappush(heap, (triangle[j], j))   #@ renew
    line, i = [], 0
    while i < n:
        line.append(points[i])                 #@ end
        i = behind[i]                          #@ end
    return line                                #@ end
`,
        js: `
class Heap {
  constructor() { this.cells = []; }
  less(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]); }
  push(entry) {
    const cells = this.cells;
    let at = cells.length;
    while (at > 0 && this.less(entry, cells[(at - 1) >> 1])) {
      cells[at] = cells[(at - 1) >> 1];
      at = (at - 1) >> 1;
    }
    cells[at] = entry;
  }
  pop() {
    const cells = this.cells, top = cells[0], last = cells.pop();
    if (cells.length === 0) return top;
    let at = 0;
    for (let down = 1; down < cells.length; down = 2 * at + 1) {
      if (down + 1 < cells.length && this.less(cells[down + 1], cells[down])) down++;
      if (!this.less(cells[down], last)) break;
      cells[at] = cells[down];
      at = down;
    }
    cells[at] = last;
    return top;
  }
}

function fewerPoints(points, k) {
  const n = points.length, triangle = Array(n).fill(0), heap = new Heap();
  const before = points.map((_, i) => i - 1);  //@ begin
  const behind = points.map((_, i) => i + 1);  //@ begin
  function measure(i) {
    const [ax, ay] = points[before[i]], [bx, by] = points[i], [cx, cy] = points[behind[i]];
    return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));
  }
  for (let i = 1; i < n - 1; i++) {
    triangle[i] = measure(i);                  //@ begin
    heap.push([triangle[i], i]);               //@ begin
  }
  let left = n;
  while (left > k) {
    const [size, i] = heap.pop();              //@ pop
    if (size !== triangle[i]) continue;        //@ old
    triangle[i] = -1;                          //@ take
    left--;                                    //@ take
    const a = before[i], b = behind[i];        //@ take
    behind[a] = b;                             //@ take
    before[b] = a;                             //@ take
    for (const j of [a, b]) {
      if (j === 0 || j === n - 1) continue;
      triangle[j] = measure(j);                //@ renew
      heap.push([triangle[j], j]);             //@ renew
    }
  }
  const line = [];
  for (let i = 0; i < n; i = behind[i]) line.push(points[i]);   //@ end
  return line;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] before, behind;

  static long measure(int[][] points, int i) {
    int[] a = points[before[i]], b = points[i], c = points[behind[i]];
    long one = (long) (b[0] - a[0]) * (c[1] - a[1]);
    long other = (long) (c[0] - a[0]) * (b[1] - a[1]);
    return Math.abs(one - other);
  }

  static int[][] fewerPoints(int[][] points, int k) {
    int n = points.length, left = n;
    before = new int[n];
    behind = new int[n];
    for (int i = 0; i < n; i++) {
      before[i] = i - 1;                       //@ begin
      behind[i] = i + 1;                       //@ begin
    }
    long[] triangle = new long[n];
    PriorityQueue<long[]> heap = new PriorityQueue<>(
        (p, q) -> p[0] != q[0] ? Long.compare(p[0], q[0]) : Long.compare(p[1], q[1]));
    for (int i = 1; i < n - 1; i++) {
      triangle[i] = measure(points, i);        //@ begin
      heap.add(new long[] { triangle[i], i }); //@ begin
    }
    while (left > k) {
      long[] entry = heap.poll();              //@ pop
      int i = (int) entry[1];                  //@ pop
      if (entry[0] != triangle[i]) continue;   //@ old
      triangle[i] = -1;                        //@ take
      left--;                                  //@ take
      int a = before[i], b = behind[i];        //@ take
      behind[a] = b;                           //@ take
      before[b] = a;                           //@ take
      for (int j : new int[] { a, b }) {
        if (j == 0 || j == n - 1) continue;
        triangle[j] = measure(points, j);      //@ renew
        heap.add(new long[] { triangle[j], j });   //@ renew
      }
    }
    int[][] line = new int[left][];
    for (int i = 0, at = 0; i < n; i = behind[i]) line[at++] = points[i];   //@ end
    return line;                               //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> fewerPoints(vector<vector<int>>& points, int k) {
  int n = points.size(), left = n;
  vector<int> before(n), behind(n);
  for (int i = 0; i < n; i++) {
    before[i] = i - 1;                         //@ begin
    behind[i] = i + 1;                         //@ begin
  }
  auto measure = [&](int i) {
    auto &a = points[before[i]], &b = points[i], &c = points[behind[i]];
    long long one = (long long)(b[0] - a[0]) * (c[1] - a[1]);
    long long other = (long long)(c[0] - a[0]) * (b[1] - a[1]);
    return llabs(one - other);
  };
  vector<long long> triangle(n);
  typedef pair<long long, int> Entry;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  for (int i = 1; i < n - 1; i++) {
    triangle[i] = measure(i);                  //@ begin
    heap.push({triangle[i], i});               //@ begin
  }
  while (left > k) {
    auto [size, i] = heap.top();               //@ pop
    heap.pop();                                //@ pop
    if (size != triangle[i]) continue;         //@ old
    triangle[i] = -1;                          //@ take
    left--;                                    //@ take
    int a = before[i], b = behind[i];          //@ take
    behind[a] = b;                             //@ take
    before[b] = a;                             //@ take
    for (int j : {a, b}) {
      if (j == 0 || j == n - 1) continue;
      triangle[j] = measure(j);                //@ renew
      heap.push({triangle[j], j});             //@ renew
    }
  }
  vector<vector<int>> line;
  for (int i = 0; i < n; i = behind[i]) line.push_back(points[i]);   //@ end
  return line;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Sorts the triangles once', js: but(['triangle[j] = measure(j); push(triangle[j], j);', '']) },
    { name: 'Believes entries that are out of date', js: but(['if (s !== triangle[i]) continue;', 'if (triangle[i] !== triangle[i]) continue;']) },
    { name: 'Renews only the neighbour behind', js: but(['for (const j of [a, b]) {', 'for (const j of [b]) {']) },
    { name: 'Compares areas with their sign', js: but(['return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));', 'return (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);']) },
    { name: 'Takes the last of several equal ones', js: but(['(s === t && i < j)', '(s === t && i > j)']) },
    { name: 'Halves the areas and cuts off the rest', js: but(['return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));', 'return Math.floor(Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2);']) },
    { name: 'Gives the ends a triangle of size 0', js: but(['for (let i = 1; i < n - 1; i++) { triangle[i] = measure(i);', 'for (let i = 0; i < n; i++) { triangle[i] = i && i < n - 1 ? measure(i) : 0;'], ['behind[a] = b; before[b] = a;', 'if (a >= 0) behind[a] = b; else first = b; if (b < n) before[b] = a;'], ['if (j === 0 || j === n - 1) continue;', 'if (j < 0 || j >= n || before[j] < 0 || behind[j] >= n) continue;'], ['let left = n;', 'let left = n, first = 0;'], ['let i = 0; i < n; i = behind[i]', 'let i = first; i < n; i = behind[i]']) },
    { name: 'Multiplies in 32 bits', js: but(['Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay))', 'Math.abs((Math.imul(bx - ax, cy - ay) - Math.imul(cx - ax, by - ay)) | 0)']) },
  ],
  mistakes: [
    { title: 'Sizes from the beginning', text: 'To sort all triangles once and take out the smallest ones looks right, but each point that goes changes two others. One of them can grow by far, and it would have stayed.', wrong: 'Sorts the triangles once', shows: { points: [[4, 6], [5, 2], [6, 5], [9, 4], [10, 6]], k: 3 } },
    { title: 'Entries that are out of date', text: 'The old size of a neighbour is still in the heap. Who only asks whether its point is still there takes it out too early, by a size it no longer has.', wrong: 'Believes entries that are out of date', shows: { points: [[1, 7], [5, 3], [6, 7], [8, 6], [11, 2]], k: 3 } },
    { title: 'An area below zero', text: 'The difference of the two products is negative when the line turns to the other side. Without the absolute value every bend to this side looks smaller than a straight line.', wrong: 'Compares areas with their sign', shows: { points: [[0, 0], [2, 1], [4, 0], [6, 7], [9, 0]], k: 4 } },
    { title: 'The order of equal sizes', text: 'A heap that only compares sizes gives equal ones in any order. Put the place of the point into the comparison as well.', wrong: 'Takes the last of several equal ones', shows: { points: [[1, 0], [2, 4], [3, 0], [4, 4], [5, 0]], k: 4 } },
    { title: 'Half of an odd number', text: 'The products give twice the area. Who divides it by two in whole numbers makes 5 and 4 equal, and then the wrong one of the two comes first. Just leave it doubled.', wrong: 'Halves the areas and cuts off the rest', shows: { points: [[0, 9], [1, 6], [3, 5], [9, 4], [11, 2]], k: 4 } },
    { title: 'Products in 32 bits', text: 'In Java and C++ the product of two `int` is an `int`, also when it is stored in a `long`. Turn one of the two into 64 bits before you multiply.' },
  ],
  questions: [
    { q: 'Why is twice the area enough?', a: 'The area is half of the number that the two products give. To halve all numbers does not change which one is the smallest, so you can leave it out. Then everything stays a whole number, and nothing is rounded.' },
    { q: 'Can I get the lines for all k at once?', a: 'Yes. Let it run down to the two ends and note for each point when it went. For any k you then draw the points that went last. A map that can be zoomed stores exactly this number with each point.' },
    { q: 'What if an entry agrees by chance, although it is an old one?', a: 'Then the triangle has the same size again as at that time. So the entry says the truth, and it does not matter which of the two you take. The other one is out of date as soon as the point has gone.' },
    { q: 'Can the new line cross itself?', a: 'It can. The rule looks at three points at a time and knows nothing of the rest of the coast. Programs for maps check each new straight line against the lines near it, and keep the point if they would cross.' },
  ],
  related: ['smallest-fence-around-points', 'the-best-k-separate-stretches', 'merge-the-lightest-neighbours-until-the-row-rises'],
}
