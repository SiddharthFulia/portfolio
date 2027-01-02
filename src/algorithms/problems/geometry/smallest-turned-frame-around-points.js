const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const round = (v) => String(Math.round(v * 100) / 100).replace('-', '−')
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
// The numbers of the pins on the fence, against the clock, no flat corners
function around(pins) {
  const order = pins.map((_, i) => i).sort((i, j) => pins[i][0] - pins[j][0] || pins[i][1] - pins[j][1])
  const right = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) <= (b[1] - a[1]) * (c[0] - a[0])
  const half = (list) => {
    const out = []
    for (const i of list) { while (out.length > 1 && right(pins[out[out.length - 2]], pins[out[out.length - 1]], pins[i])) out.pop(); out.push(i) }
    return out.slice(0, -1)
  }
  return [...half(order), ...half([...order].reverse())]
}
// n places, and each of them is a corner of the fence: take the n shortest ways without a common divisor, and walk them in the order of their directions
function rounded(n) {
  const far = Math.ceil(Math.sqrt(n / 1.8)) + 3, ways = []
  for (let a = -far; a <= far; a++) for (let b = 0; b <= far; b++) if ((b > 0 || a > 0) && gcd(a, b) === 1) ways.push([a, b])
  ways.sort((s, t) => s[0] * s[0] + s[1] * s[1] - t[0] * t[0] - t[1] * t[1])
  const some = ways.slice(0, n >> 1).sort((s, t) => Math.atan2(s[1], s[0]) - Math.atan2(t[1], t[0]))
  const all = [...some, ...some.map(([a, b]) => [-a, -b])], sum = some.reduce(([x, y], [a, b]) => [x + a, y + b], [0, 0]), list = []
  let x = -Math.round(sum[0] / 2), y = -Math.round(sum[1] / 2)
  for (const [a, b] of all) { list.push([2 * x + y, 3 * y]); x += a; y += b }
  while (list.length < n) list.push([0, 0])
  return list
}
// The frame with one side along the edge from corner i of the fence, and the pins that hold the other sides
function lay(pins, ring, i) {
  const a = pins[ring[i]], b = pins[ring[(i + 1) % ring.length]], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy
  const along = (p) => dx * (p[0] - a[0]) + dy * (p[1] - a[1]), up = (p) => dx * (p[1] - a[1]) - dy * (p[0] - a[0])
  const pick = (f) => ring.reduce((s, t) => (f(pins[t]) > f(pins[s]) ? t : s)), [r, t, l] = [pick(along), pick(up), pick((p) => -along(p))]
  const [R, T, L] = [along(pins[r]), up(pins[t]), along(pins[l])], at = (s, v) => [a[0] + (dx * s - dy * v) / q, a[1] + (dy * s + dx * v) / q].map((v) => Math.round(v * 10) / 10)
  return { r, t, l, wide: R - L, high: T, q, area: ((R - L) * T) / q, corners: [at(L, 0), at(R, 0), at(R, T), at(L, T)] }
}
const BOARD = { board: { type: 'plane', label: 'the board with its pins' } }
const board = (pins, { lines = [], tone = {}, frame, look = 'pair' } = {}) => {
  const n = pins.length, points = frame ? [...pins, ...frame] : pins
  return { points, lines: frame ? [...lines, ...range(0, 4).map((k) => [n + k, n + ((k + 1) % 4), look])] : lines, tone }
}
const fence = (ring, look = 'kept') => ring.map((i, k) => [i, ring[(k + 1) % ring.length], look])

export default {
  rank: 30024,
  title: 'Smallest turned frame around points',
  known: ['rotating calipers', 'convex hull'],
  also: ['minimum area bounding rectangle', 'oriented bounding box', 'smallest enclosing rectangle in any direction'],
  level: 'very hard',
  sections: ['two-pointers', 'sorting'],
  parts: { geometry: 'convex-hull-and-distances', 'two-pointers': 'ends-of-a-stretch', sorting: 'custom-order' },
  tags: ['geometry', 'two pointers', 'sorting', 'stack'],
  topics: [],
  about: 'Lay a rectangle around up to 100,000 points so that its area is as small as possible. It may be turned in any direction.',

  task: [
    'Pins stick in a board at the places `pins`, each one `[x, y]`. You lay a frame in the shape of a rectangle around all of them. It may be turned in any direction, and pins may touch it from the inside.',
    'Return the area of the smallest frame. If all pins lie on one line, or there is only one place, it is `0`. A place can be in the list more than once.',
    'The result is a decimal number. It counts if it misses the true area by at most one millionth of it.',
  ],
  call: {
    name: 'smallestFrame',
    takes: { pins: { type: 'int[][]', label: 'Places of the pins', min: -10000000, max: 10000000, least: 1, upTo: 100000, wide: 2, most: 8 } },
    gives: 'double',
    valid({ pins }) { if (pins.some((p) => p.length !== 2)) return 'Every pin needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { pins: [[1, 0], [6, 6], [0, 2], [4, 7], [4, 4], [7, 2]] }, out: 39.6, why: 'One side runs through (1, 0) and (7, 2). An upright frame would have an area of 7 · 7 = 49.' },
    { in: { pins: [[0, 3], [3, 0], [6, 3], [3, 6], [3, 3]] }, out: 18, why: 'A square that stands on a corner fits exactly around the pins. Its area is 18, upright it would be 36.' },
    { in: { pins: [[-4, -1], [2, 2], [0, 1], [6, 4]] }, out: 0, why: 'All pins lie on one line, so a frame without any height is enough.' },
  ],
  limits: [
    { is: '1 to 100,000 pins', so: 'All of them can lie at the outside. Looking at every pin for every direction that matters makes 10 billion looks then.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'Products of two differences reach 400 trillion, so they need 64 bits. Only the last step, width times height, needs decimals.' },
  ],
  hints: [
    'There are endlessly many directions. Lay a frame around the pins and turn it a little: what has to happen so that turning on does not help any more?',
    'The smallest frame has a side that runs along an edge of the fence around all pins. So there are only as many directions as the fence has edges.',
    'For one edge, three more corners hold the other sides: the farthest one to the right, the highest, and the farthest one to the left. Where do these three go when you take the next edge?',
  ],
  asks: {
    views: BOARD,
    *steps({ pins }) {
      const ring = around(pins), best = lay(pins, ring, 1)
      yield { say: 'A board with six pins. The frame has to go around all of them.', board: board(pins) }
      yield { say: 'An upright frame is 7 wide and 7 high. Its area is 49.', board: board(pins, { frame: [[0, 0], [7, 0], [7, 7], [0, 7]], look: 'pair' }) }
      yield { say: 'Turned like this it is smaller: 39.6. It touches five pins, and one side runs through two of them.', board: board(pins, { frame: best.corners, look: 'good', tone: { good: ring } }) }
    },
  },
  hidden: [
    { name: 'A single pin', in: { pins: [[7, -3]] }, breaks: 'A fence with one corner. There is no edge to begin with, and the answer is 0.' },
    { name: 'The same places twice', in: { pins: [[1, 1], [5, 3], [1, 1], [2, 6], [5, 3], [2, 6]] }, breaks: 'Edges without any length. Equal places lead to a division by 0 if they stay in the fence.', catches: ['Lays the frame upright only'] },
    { name: 'Flat, but not the smallest', in: { pins: [[8, 6], [12, 1], [5, 0], [3, 3], [7, 2]] }, breaks: 'Choosing the frame with the smallest height. A slightly higher one is shorter and has less area.', catches: ['Takes the frame with the smallest height'] },
    { name: 'The longest edge is the wrong one', in: { pins: [[10, 0], [8, 4], [8, 3], [7, 2], [4, 5]] }, breaks: 'Trying only the longest edge of the fence. That gives 22.4, and a shorter edge gives 16.5.', catches: ['Uses the longest edge of the fence only'] },
    { name: 'The corners of the largest board', in: { pins: [[10000000, 10000000], [-10000000, 10000000], [-10000000, -10000000], [10000000, -10000000], [0, 0]] }, breaks: 'Products in 32 bits. Each side is 20 million long, and its square is 400 trillion.', catches: ['Keeps the products in 32 bits'] },
    { name: 'A needle', in: { pins: [[-10000000, -10000000], [10000000, 9999999], [0, 1]] }, breaks: 'Turning in small steps. The frame is 28 million long and only about one wide, so the direction has to be exact.', catches: ['Turns in steps of one degree', 'Lays the frame upright only'] },
    { name: 'Forty on something round', size: 40, make: (r, n) => ({ pins: r.shuffle(rounded(n)) }), breaks: 'A helper that begins at the wrong place. On a round fence each of the three has a long way to go.', catches: ['Lets the left helper begin beside the first edge'] },
    { name: 'Two hundred pins', size: 200, make: (r, n) => ({ pins: range(0, n).map(() => { const x = r.int(-60, 60), y = r.int(-25, 25); return [2 * x - y, x + 2 * y] }) }), breaks: 'Every guess about the best direction. Most pins lie inside, and the cloud is slanted.', catches: ['Lays the frame upright only', 'Turns in steps of one degree'] },
    { name: 'Largest size, all at the outside', size: 100000, make: (r, n) => ({ pins: r.shuffle(rounded(n)) }), breaks: 'Looking at the whole fence for each edge. It has 100,000 corners here, which makes 10 billion looks.', catches: ['every-edge-every-corner', 'Keeps the products in 32 bits'] },
    { name: 'Largest size, a turned grid', size: 100000, make: (r, n) => ({ pins: r.shuffle(range(0, n).map((k) => { const i = k % 400, j = Math.floor(k / 400); return [23 * i - 7 * j - 2000, 7 * i + 23 * j - 4000] })) }), want: () => 399 * 249 * 578, breaks: 'Hundreds of pins on each edge. If they stay in the fence, two edges in a row have the same direction.', catches: ['Lays the frame upright only', 'Turns in steps of one degree'] },
    { name: 'Largest size, all on one line', size: 100000, make: (r, n) => ({ pins: r.shuffle(range(0, n).map((i) => [199 * i - 9950000, 9000000 - 180 * i])) }), want: () => 0, breaks: 'A fence without any inside. Helpers that wait for a turn to the other side would never stop.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sorting too slowly, or keeping pins that lie inside. Only about sixty are on the fence.' },
  ],
  random(r, n) {
    if (n) return { pins: range(0, n).map(() => [r.int(-10000000, 10000000), r.int(-10000000, 10000000)]) }
    const k = r.int(2, 7), pins = range(0, k).map(() => [r.int(0, 9), r.int(0, 9)])
    if (r.chance(0.1)) pins.forEach((p) => { p[1] = 9 - p[0] })
    return { pins }
  },
  worst: (n) => ({ pins: rounded(n) }),

  approaches: [
    {
      id: 'every-edge-every-corner',
      name: 'Lay the frame along every edge of the fence',
      time: 'O(n²)', space: 'O(n)',
      cost: 'If all n pins are corners of the fence, each of its n edges looks at all n corners. That makes 10 billion looks for 100,000 pins. With few corners this way is quick.',
      idea: [
        'A frame that is as small as possible lies close around the fence of the pins. And one of its sides runs along an edge of this fence. So you only have to try as many directions as there are edges.',
        'Build the fence first: sort the pins from left to right, walk along the lower side and back along the upper one, and throw out every pin at which the fence would not turn left.',
        'For one edge with the direction d, two products tell where a pin lies. The dot product with d says how far along it is, the cross product how far above. From the largest and the smallest value you get width and height. Both are too large by the length of d, so divide their product by the square of this length.',
      ],
      right: 'Turn a frame that touches four corners and has no side along an edge. As long as it touches the same four corners, width and height are both the distance of two fixed corners times the cosine of an angle. Their product, seen over the angle, has no lowest place in between: it bends downwards, so it is smallest at one of the two ends. There a side meets an edge.',
      use: 'If the points lie anywhere in a cloud. Then only few are on the fence, and this is the shortest code.',
      views: BOARD,
      *steps({ pins }) {
        const ring = around(pins), h = ring.length, inside = range(0, pins.length).filter((i) => !ring.includes(i))
        let best = Infinity
        yield { at: 'sort', say: `Sort the ${pins.length} pins from left to right, and build the fence around them.`, vars: {}, board: board(pins) }
        yield { at: 'fence', say: h < 3 ? 'The fence has no inside. The answer is 0.' : `The fence has ${h} corners, and so ${h} edges. Each of them gets a frame.`, vars: { h }, board: board(pins, { lines: fence(ring, 'good'), tone: { good: ring, gone: inside } }) }
        if (h < 3) return 0
        for (let i = 0; i < h; i++) {
          const f = lay(pins, ring, i), better = f.area < best
          if (better) best = f.area
          yield { at: ['edge', 'look', ...(better ? ['best'] : [])], say: `Along ${name(pins[ring[i]])} to ${name(pins[ring[(i + 1) % h]])}: ${f.wide} wide and ${f.high} high, both too large by √${f.q}. Area ${f.wide} · ${f.high} / ${f.q} = ${round(f.area)}${better ? ', the smallest so far' : ''}.`, vars: { i, best: Math.round(best * 100) / 100 }, board: board(pins, { lines: [[ring[i], ring[(i + 1) % h], 'now']], frame: f.corners, look: better ? 'good' : 'kept', tone: { now: [ring[i], ring[(i + 1) % h]], pair: [f.r, f.t, f.l].filter((q) => q !== ring[i] && q !== ring[(i + 1) % h]), gone: inside } }) }
        }
        yield { at: 'done', say: `Every edge had its frame. The smallest area is ${round(best)}.`, vars: { best: Math.round(best * 100) / 100 }, board: board(pins, { lines: fence(ring) }) }
        return best
      },
      code: {
        python: `
def half(points):                        # the lower side, seen in this direction
    out = []
    for c in points:
        while len(out) > 1:
            a, b = out[-2], out[-1]
            if (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]):
                break                    # a turn to the left, so b stays
            out.pop()
        out.append(c)
    return out[:-1]

def smallest_frame(pins):
    pins = sorted(pins)                                      #@ sort
    p = half(pins) + half(pins[::-1])                        #@ fence
    if len(p) < 3:
        return 0.0
    best = float('inf')
    for i, (x, y) in enumerate(p):                           #@ edge
        dx, dy = p[i - 1][0] - x, p[i - 1][1] - y
        along = [dx * u + dy * v for u, v in p]              #@ look
        above = [dy * (u - x) - dx * (v - y) for u, v in p]  #@ look
        area = (max(along) - min(along)) * max(above) / (dx * dx + dy * dy)
        best = min(best, area)                               #@ best
    return best                                              #@ done
`,
        js: `
function half(points) {                  // the lower side, seen in this direction
  const out = [];
  for (const c of points) {
    while (out.length > 1) {
      const a = out[out.length - 2], b = out[out.length - 1];
      if ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0])) break;
      out.pop();                         // no turn to the left, so b goes
    }
    out.push(c);
  }
  return out.slice(0, -1);
}

function smallestFrame(pins) {
  const sorted = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]);        //@ sort
  const p = [...half(sorted), ...half([...sorted].reverse())], h = p.length;  //@ fence
  if (h < 3) return 0;
  let best = Infinity;
  for (let i = 0; i < h; i++) {
    const [x, y] = p[i], [u, v] = p[(i + 1) % h], dx = u - x, dy = v - y;     //@ edge
    let right = 0, left = 0, top = 0;
    for (const q of p) {                                                      //@ look
      const along = dx * (q[0] - x) + dy * (q[1] - y);                        //@ look
      const above = dx * (q[1] - y) - dy * (q[0] - x);                        //@ look
      if (along > right) right = along;
      if (along < left) left = along;
      if (above > top) top = above;
    }
    const area = ((right - left) * top) / (dx * dx + dy * dy);
    if (area < best) best = area;                                             //@ best
  }
  return best;                                                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static void half(int[][] points, List<int[]> ring) {     // one side of the fence
    List<int[]> out = new ArrayList<>();
    for (int[] c : points) {
      while (out.size() > 1) {
        int[] a = out.get(out.size() - 2), b = out.get(out.size() - 1);
        long one = (long) (b[0] - a[0]) * (c[1] - a[1]);
        if (one > (long) (b[1] - a[1]) * (c[0] - a[0])) break;
        out.remove(out.size() - 1);      // no turn to the left, so b goes
      }
      out.add(c);
    }
    ring.addAll(out.subList(0, out.size() - 1));
  }

  static double smallestFrame(int[][] pins) {
    int[][] sorted = pins.clone();
    Comparator<int[]> order = (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1];
    Arrays.sort(sorted, order);                              //@ sort
    List<int[]> ring = new ArrayList<>();
    half(sorted, ring);                                      //@ fence
    Arrays.sort(sorted, order.reversed());
    half(sorted, ring);                                      //@ fence
    int h = ring.size();
    if (h < 3) return 0;
    double best = Double.MAX_VALUE;
    for (int i = 0; i < h; i++) {
      int[] a = ring.get(i), b = ring.get((i + 1) % h);      //@ edge
      long dx = b[0] - a[0], dy = b[1] - a[1], right = 0, left = 0, top = 0;
      for (int[] q : ring) {                                 //@ look
        long along = dx * (q[0] - a[0]) + dy * (q[1] - a[1]);
        long above = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
        right = Math.max(right, along);
        left = Math.min(left, along);
        top = Math.max(top, above);
      }
      double area = (double) (right - left) * top / (dx * dx + dy * dy);
      best = Math.min(best, area);                           //@ best
    }
    return best;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Place = pair<long long, long long>;

void half(const vector<Place>& points, vector<Place>& ring) {  // one side of the fence
  vector<Place> out;
  for (const Place& c : points) {
    while (out.size() > 1) {
      const Place &a = out[out.size() - 2], &b = out.back();
      long long one = (b.first - a.first) * (c.second - a.second);
      if (one > (b.second - a.second) * (c.first - a.first)) break;
      out.pop_back();                    // no turn to the left, so b goes
    }
    out.push_back(c);
  }
  ring.insert(ring.end(), out.begin(), out.end() - 1);
}

double smallestFrame(const vector<vector<int>>& pins) {
  vector<Place> sorted, p;
  for (const auto& q : pins) sorted.push_back({q[0], q[1]});
  sort(sorted.begin(), sorted.end());                        //@ sort
  half(sorted, p);                                           //@ fence
  reverse(sorted.begin(), sorted.end());
  half(sorted, p);                                           //@ fence
  int h = p.size();
  if (h < 3) return 0;
  double best = 1e18;
  for (int i = 0; i < h; i++) {
    auto [x, y] = p[i];                                      //@ edge
    long long dx = p[(i + 1) % h].first - x, dy = p[(i + 1) % h].second - y;
    long long right = 0, left = 0, top = 0;
    for (const auto& [u, v] : p) {                           //@ look
      long long along = dx * (u - x) + dy * (v - y);
      long long above = dx * (v - y) - dy * (u - x);
      right = max(right, along);
      left = min(left, along);
      top = max(top, above);
    }
    double area = (double) (right - left) * top / (dx * dx + dy * dy);
    best = min(best, area);                                  //@ best
  }
  return best;                                               //@ done
}
`,
      },
    },
    {
      id: 'search-by-angle',
      name: 'Search the three corners by their angle',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort and the fence take n log n steps. After that each of the h edges needs three binary searches in a list of 2 · h angles, about 18 steps each for 100,000 corners.',
      idea: [
        'Walk once around the fence. At each corner you turn to the left, so the directions of the edges are sorted by themselves. Write their angles into a list, and once more with a full turn added, so that you can look beyond the end.',
        'Now take an edge with the angle w. The edges after it lead further to the right, as long as their angle is less than w plus a quarter turn. So the farthest corner to the right is the one where this quarter is reached. The highest corner stands at half a turn, the farthest to the left at three quarters.',
        'Three binary searches find these places. Width and height come from the two products again.',
      ],
      right: 'The dot product with the direction of the edge grows along each edge that turns away by less than a quarter, and shrinks after that. So its largest value stands exactly where the angle passes w plus a quarter. The same holds for the height at half a turn. If an angle is rounded, the search may stop one corner beside. But then the edge between them is nearly at a right angle or parallel, and width or height do not change by more than a hair.',
      use: 'If you have to answer many questions for directions that do not come in order. For all edges in a row the helpers of the next way save the search.',
      views: BOARD,
      *steps({ pins }) {
        const ring = around(pins), h = ring.length, inside = range(0, pins.length).filter((i) => !ring.includes(i))
        let best = Infinity
        if (h < 3) { yield { at: 'fence', say: 'The fence has no inside. The answer is 0.', vars: { h }, board: board(pins) }; return 0 }
        const turn = ring.map((i, k) => { const a = pins[i], b = pins[ring[(k + 1) % h]]; return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }).map((w, _, all) => Math.round(w < all[0] ? w + 360 : w))
        yield { at: 'fence', say: `The fence around the ${pins.length} pins has ${h} corners.`, vars: { h }, board: board(pins, { lines: fence(ring, 'good'), tone: { good: ring, gone: inside } }) }
        yield { at: 'angle', say: `The angles of its edges, rounded to degrees: ${turn.join(', ')}. They only grow.`.replaceAll('-', '−'), vars: { h }, board: board(pins, { lines: fence(ring), tone: { gone: inside } }) }
        for (let i = 0; i < h; i++) {
          const f = lay(pins, ring, i), better = f.area < best, w = turn[i]
          if (better) best = f.area
          yield { at: ['edge', 'search', ...(better ? ['best'] : [])], say: `Edge with ${w} degrees. Search ${w + 90}, ${w + 180} and ${w + 270}: that leads to ${name(pins[f.r])}, ${name(pins[f.t])} and ${name(pins[f.l])}. Area ${round(f.area)}${better ? ', the smallest so far' : ''}.`.replaceAll(' -', ' −'), vars: { i, best: Math.round(best * 100) / 100 }, board: board(pins, { lines: [[ring[i], ring[(i + 1) % h], 'now']], frame: f.corners, look: better ? 'good' : 'kept', tone: { now: [ring[i], ring[(i + 1) % h]], pair: [f.r, f.t, f.l].filter((q) => q !== ring[i] && q !== ring[(i + 1) % h]), gone: inside } }) }
        }
        yield { at: 'done', say: `Every edge had its three searches. The smallest area is ${round(best)}.`, vars: { best: Math.round(best * 100) / 100 }, board: board(pins, { lines: fence(ring) }) }
        return best
      },
      code: {
        python: `
from bisect import bisect_left
from math import atan2, pi

def half(points):                        # the lower side, seen in this direction
    out = []
    for c in points:
        while len(out) > 1:
            a, b = out[-2], out[-1]
            if (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]):
                break                    # a turn to the left, so b stays
            out.pop()
        out.append(c)
    return out[:-1]

def smallest_frame(pins):
    pins = sorted(pins)
    p = half(pins) + half(pins[::-1])                        #@ fence
    h = len(p)
    if h < 3:
        return 0.0
    p = p + p + p[:1]
    turn = [atan2(b[1] - a[1], b[0] - a[0]) for a, b in zip(p[:h], p[1:])]  #@ angle
    turn = [w + 2 * pi if w < turn[0] else w for w in turn]  #@ angle
    turn += [w + 2 * pi for w in turn]                       #@ angle
    best = float('inf')
    for i in range(h):
        (x, y), (u, v) = p[i], p[i + 1]                      #@ edge
        dx, dy = u - x, v - y
        right = p[bisect_left(turn, turn[i] + pi / 2)]       #@ search
        top = p[bisect_left(turn, turn[i] + pi)]             #@ search
        left = p[bisect_left(turn, turn[i] + 3 * pi / 2)]    #@ search
        wide = dx * (right[0] - left[0]) + dy * (right[1] - left[1])
        high = dx * (top[1] - y) - dy * (top[0] - x)
        best = min(best, wide * high / (dx * dx + dy * dy))  #@ best
    return best                                              #@ done
`,
        js: `
function half(points) {                  // the lower side, seen in this direction
  const out = [];
  for (const c of points) {
    while (out.length > 1) {
      const a = out[out.length - 2], b = out[out.length - 1];
      if ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0])) break;
      out.pop();                         // no turn to the left, so b goes
    }
    out.push(c);
  }
  return out.slice(0, -1);
}

function smallestFrame(pins) {
  const sorted = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const p = [...half(sorted), ...half([...sorted].reverse())], h = p.length;  //@ fence
  if (h < 3) return 0;
  const way = (i) => [p[(i + 1) % h][0] - p[i][0], p[(i + 1) % h][1] - p[i][1]];
  const turn = p.map((_, i) => Math.atan2(way(i)[1], way(i)[0]));             //@ angle
  for (let i = 1; i < h; i++) if (turn[i] < turn[0]) turn[i] += 2 * Math.PI;  //@ angle
  for (let i = 0; i < h; i++) turn.push(turn[i] + 2 * Math.PI);               //@ angle
  const at = (angle) => {                // the corner where this angle is reached
    let lo = 0, hi = 2 * h;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (turn[mid] < angle) lo = mid + 1; else hi = mid;
    }
    return p[lo % h];
  };
  let best = Infinity;
  for (let i = 0; i < h; i++) {
    const [dx, dy] = way(i);                                                  //@ edge
    const right = at(turn[i] + Math.PI / 2), top = at(turn[i] + Math.PI);     //@ search
    const left = at(turn[i] + 1.5 * Math.PI);                                 //@ search
    const wide = dx * (right[0] - left[0]) + dy * (right[1] - left[1]);
    const high = dx * (top[1] - p[i][1]) - dy * (top[0] - p[i][0]);
    best = Math.min(best, (wide * high) / (dx * dx + dy * dy));               //@ best
  }
  return best;                                                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static void half(int[][] points, List<int[]> ring) {     // one side of the fence
    List<int[]> out = new ArrayList<>();
    for (int[] c : points) {
      while (out.size() > 1) {
        int[] a = out.get(out.size() - 2), b = out.get(out.size() - 1);
        long one = (long) (b[0] - a[0]) * (c[1] - a[1]);
        if (one > (long) (b[1] - a[1]) * (c[0] - a[0])) break;
        out.remove(out.size() - 1);      // no turn to the left, so b goes
      }
      out.add(c);
    }
    ring.addAll(out.subList(0, out.size() - 1));
  }

  static int at(double[] turn, double angle) {             // where this angle is reached
    int lo = 0, hi = turn.length;
    while (lo < hi) {
      int mid = (lo + hi) / 2;
      if (turn[mid] < angle) lo = mid + 1; else hi = mid;
    }
    return lo % (turn.length / 2);
  }

  static double smallestFrame(int[][] pins) {
    int[][] sorted = pins.clone();
    Comparator<int[]> order = (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1];
    Arrays.sort(sorted, order);
    List<int[]> p = new ArrayList<>();
    half(sorted, p);                                         //@ fence
    Arrays.sort(sorted, order.reversed());
    half(sorted, p);                                         //@ fence
    int h = p.size();
    if (h < 3) return 0;
    double[] turn = new double[2 * h];
    for (int i = 0; i < h; i++) {
      int[] a = p.get(i), b = p.get((i + 1) % h);
      turn[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);        //@ angle
      if (turn[i] < turn[0]) turn[i] += 2 * Math.PI;         //@ angle
      turn[i + h] = turn[i] + 2 * Math.PI;                   //@ angle
    }
    double best = Double.MAX_VALUE;
    for (int i = 0; i < h; i++) {
      int[] a = p.get(i), b = p.get((i + 1) % h);            //@ edge
      long dx = b[0] - a[0], dy = b[1] - a[1];
      int[] right = p.get(at(turn, turn[i] + Math.PI / 2));  //@ search
      int[] top = p.get(at(turn, turn[i] + Math.PI));        //@ search
      int[] left = p.get(at(turn, turn[i] + 1.5 * Math.PI));  //@ search
      double wide = dx * (right[0] - left[0]) + dy * (right[1] - left[1]);
      double high = dx * (top[1] - a[1]) - dy * (top[0] - a[0]);
      best = Math.min(best, wide * high / (dx * dx + dy * dy));  //@ best
    }
    return best;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

using Place = pair<long long, long long>;

void half(const vector<Place>& points, vector<Place>& ring) {  // one side of the fence
  vector<Place> out;
  for (const Place& c : points) {
    while (out.size() > 1) {
      const Place &a = out[out.size() - 2], &b = out.back();
      long long one = (b.first - a.first) * (c.second - a.second);
      if (one > (b.second - a.second) * (c.first - a.first)) break;
      out.pop_back();                    // no turn to the left, so b goes
    }
    out.push_back(c);
  }
  ring.insert(ring.end(), out.begin(), out.end() - 1);
}

double smallestFrame(const vector<vector<int>>& pins) {
  const double PI = acos(-1.0);
  vector<Place> sorted, p;
  for (const auto& q : pins) sorted.push_back({q[0], q[1]});
  sort(sorted.begin(), sorted.end());
  half(sorted, p);                                           //@ fence
  reverse(sorted.begin(), sorted.end());
  half(sorted, p);                                           //@ fence
  int h = p.size();
  if (h < 3) return 0;
  vector<double> turn(2 * h);
  for (int i = 0; i < h; i++) {
    const Place &a = p[i], &b = p[(i + 1) % h];
    turn[i] = atan2(b.second - a.second, b.first - a.first);  //@ angle
    if (turn[i] < turn[0]) turn[i] += 2 * PI;                //@ angle
    turn[i + h] = turn[i] + 2 * PI;                          //@ angle
  }
  auto at = [&](double angle) {          // the corner where this angle is reached
    return p[(lower_bound(turn.begin(), turn.end(), angle) - turn.begin()) % h];
  };
  double best = 1e18;
  for (int i = 0; i < h; i++) {
    auto [x, y] = p[i];                                      //@ edge
    long long dx = p[(i + 1) % h].first - x, dy = p[(i + 1) % h].second - y;
    Place right = at(turn[i] + PI / 2), top = at(turn[i] + PI);  //@ search
    Place left = at(turn[i] + 1.5 * PI);                     //@ search
    double wide = dx * (right.first - left.first) + dy * (right.second - left.second);
    double high = dx * (top.second - y) - dy * (top.first - x);
    best = min(best, wide * high / (dx * dx + dy * dy));     //@ best
  }
  return best;                                               //@ done
}
`,
      },
    },
    {
      id: 'three-helpers',
      name: 'Let three helpers walk along',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes n log n steps. After that each edge comes once, and each of the three helpers goes around the fence at most twice. That is fewer than 10 · n steps, all with whole numbers.',
      idea: [
        'Take the edges of the fence one after the other. Three helpers stand at the corners that hold the other sides: r is farthest along the edge, t is highest above it, l is farthest back.',
        'When you go on to the next edge, the whole frame turns a bit to the left. So each helper can only go forward along the fence. r goes on while the next edge still leads along, t while it still leads away, l while it leads back. The signs of a dot and a cross product tell.',
        'At the first edge the order matters. r begins right behind the edge, t begins at r, and l begins at t. If l began beside the first edge, it would stop at once, as the edges there do not lead back.',
      ],
      right: 'Along the fence each of the three values first grows and then shrinks, as the fence only turns left. So a helper that stops where the next edge does not help any more stands at the best corner. When the edge turns to the left, every edge that helped before still helps, or lies behind the helper. So no helper has to go back, and each frame is the right one for its edge.',
      use: 'For frames around large outlines, for the smallest width of a shape and for the two points that are farthest apart. Everything stays in whole numbers until the last division.',
      views: BOARD,
      *steps({ pins }) {
        const ring = around(pins), h = ring.length, inside = range(0, pins.length).filter((i) => !ring.includes(i)), at = (q) => pins[ring[q % h]]
        let best = Infinity
        yield { at: 'sort', say: `Sort the ${pins.length} pins from left to right, and build the fence around them.`, vars: {}, board: board(pins) }
        yield { at: 'fence', say: h < 3 ? 'The fence has no inside. The answer is 0.' : `The fence has ${h} corners. The helpers r, t and l begin at its second corner.`, vars: { h }, board: board(pins, { lines: fence(ring, 'good'), tone: { good: ring, gone: inside } }) }
        if (h < 3) return 0
        let r = 1, t = 1, l = 1
        for (let i = 0; i < h; i++) {
          const [a, b] = [at(i), at(i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], was = [r, t, l]
          const along = (q) => dx * (at(q + 1)[0] - at(q)[0]) + dy * (at(q + 1)[1] - at(q)[1]), away = (q) => dx * (at(q + 1)[1] - at(q)[1]) - dy * (at(q + 1)[0] - at(q)[0])
          while (along(r) > 0) r++
          t = Math.max(t, r)
          while (away(t) > 0) t++
          l = Math.max(l, t)
          while (along(l) < 0) l++
          const f = lay(pins, ring, i), better = f.area < best, went = ['r', 't', 'l'].filter((_, k) => [r, t, l][k] > was[k])
          if (better) best = f.area
          yield { at: ['edge', 'right', 'top', 'left', ...(better ? ['best'] : [])], say: `Edge ${name(a)} to ${name(b)}. ${went.length === 3 ? 'All helpers go on' : went.length ? `${went.join(' and ')} ${went.length === 1 ? 'goes' : 'go'} on` : 'No helper moves'}: r ${name(at(r))}, t ${name(at(t))}, l ${name(at(l))}. Area ${f.wide} · ${f.high} / ${f.q} = ${round(f.area)}${better ? ', the smallest so far' : ''}.`, vars: { i, r: r % h, t: t % h, l: l % h, best: Math.round(best * 100) / 100 }, board: board(pins, { lines: [[ring[i], ring[(i + 1) % h], 'now']], frame: f.corners, look: better ? 'good' : 'kept', tone: { now: [ring[i], ring[(i + 1) % h]], pair: [r, t, l].map((q) => ring[q % h]).filter((q) => q !== ring[i] && q !== ring[(i + 1) % h]), gone: inside } }) }
        }
        yield { at: 'done', say: `The edge has been around once. The smallest area is ${round(best)}.`, vars: { best: Math.round(best * 100) / 100 }, board: board(pins, { lines: fence(ring) }) }
        return best
      },
      code: {
        python: `
def half(points):                        # the lower side, seen in this direction
    out = []
    for c in points:
        while len(out) > 1:
            a, b = out[-2], out[-1]
            if (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]):
                break                    # a turn to the left, so b stays
            out.pop()
        out.append(c)
    return out[:-1]

def smallest_frame(pins):
    pins = sorted(pins)                                      #@ sort
    p = half(pins) + half(pins[::-1])                        #@ fence
    h = len(p)
    if h < 3:
        return 0.0
    p = p + p + p                        # so that no helper has to jump
    ways = [(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:])]
    best, r, t, l = float('inf'), 1, 1, 1
    for i in range(h):
        dx, dy = ways[i]                                     #@ edge
        while dx * ways[r][0] + dy * ways[r][1] > 0:         #@ right
            r += 1
        t = max(t, r)
        while dx * ways[t][1] - dy * ways[t][0] > 0:         #@ top
            t += 1
        l = max(l, t)
        while dx * ways[l][0] + dy * ways[l][1] < 0:         #@ left
            l += 1
        wide = dx * (p[r][0] - p[l][0]) + dy * (p[r][1] - p[l][1])
        high = dx * (p[t][1] - p[i][1]) - dy * (p[t][0] - p[i][0])
        best = min(best, wide * high / (dx * dx + dy * dy))  #@ best
    return best                                              #@ done
`,
        js: `
function half(points) {                  // the lower side, seen in this direction
  const out = [];
  for (const c of points) {
    while (out.length > 1) {
      const a = out[out.length - 2], b = out[out.length - 1];
      if ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0])) break;
      out.pop();                         // no turn to the left, so b goes
    }
    out.push(c);
  }
  return out.slice(0, -1);
}

function smallestFrame(pins) {
  const sorted = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]);        //@ sort
  const ring = [...half(sorted), ...half([...sorted].reverse())];             //@ fence
  const h = ring.length, p = [...ring, ...ring, ...ring];  // so that no helper has to jump
  if (h < 3) return 0;
  // How far the way from a to b leads along (dx, dy), and how far to the left of it
  const along = (dx, dy, a, b) => dx * (b[0] - a[0]) + dy * (b[1] - a[1]);
  const away = (dx, dy, a, b) => dx * (b[1] - a[1]) - dy * (b[0] - a[0]);
  let best = Infinity, r = 1, t = 1, l = 1;
  for (let i = 0; i < h; i++) {
    const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1];             //@ edge
    while (along(dx, dy, p[r], p[r + 1]) > 0) r++;                            //@ right
    t = Math.max(t, r);
    while (away(dx, dy, p[t], p[t + 1]) > 0) t++;                             //@ top
    l = Math.max(l, t);
    while (along(dx, dy, p[l], p[l + 1]) < 0) l++;                            //@ left
    const area = along(dx, dy, p[l], p[r]) * away(dx, dy, p[i], p[t]);
    best = Math.min(best, area / (dx * dx + dy * dy));                        //@ best
  }
  return best;                                                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  // How far the way from a to b leads along (dx, dy), and how far to the left of it
  static long along(long dx, long dy, int[] a, int[] b) {
    return dx * (b[0] - a[0]) + dy * (b[1] - a[1]);
  }

  static long away(long dx, long dy, int[] a, int[] b) {
    return dx * (b[1] - a[1]) - dy * (b[0] - a[0]);
  }

  static void half(int[][] points, List<int[]> ring) {     // one side of the fence
    List<int[]> out = new ArrayList<>();
    for (int[] c : points) {
      while (out.size() > 1) {
        int[] a = out.get(out.size() - 2), b = out.get(out.size() - 1);
        if (away(b[0] - a[0], b[1] - a[1], a, c) > 0) break;
        out.remove(out.size() - 1);      // no turn to the left, so b goes
      }
      out.add(c);
    }
    ring.addAll(out.subList(0, out.size() - 1));
  }

  static double smallestFrame(int[][] pins) {
    int[][] sorted = pins.clone();
    Comparator<int[]> order = (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1];
    Arrays.sort(sorted, order);                              //@ sort
    List<int[]> ring = new ArrayList<>();
    half(sorted, ring);                                      //@ fence
    Arrays.sort(sorted, order.reversed());
    half(sorted, ring);                                      //@ fence
    int h = ring.size(), r = 1, t = 1, l = 1;
    if (h < 3) return 0;
    int[][] p = new int[3 * h][];        // so that no helper has to jump
    for (int q = 0; q < 3 * h; q++) p[q] = ring.get(q % h);
    double best = Double.MAX_VALUE;
    for (int i = 0; i < h; i++) {
      long dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1];            //@ edge
      while (along(dx, dy, p[r], p[r + 1]) > 0) r++;         //@ right
      t = Math.max(t, r);
      while (away(dx, dy, p[t], p[t + 1]) > 0) t++;          //@ top
      l = Math.max(l, t);
      while (along(dx, dy, p[l], p[l + 1]) < 0) l++;         //@ left
      double wide = along(dx, dy, p[l], p[r]), high = away(dx, dy, p[i], p[t]);
      best = Math.min(best, wide * high / (dx * dx + dy * dy));               //@ best
    }
    return best;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Place = pair<long long, long long>;

// How far the way from a to b leads along (dx, dy), and how far to the left of it
long long along(long long dx, long long dy, const Place& a, const Place& b) {
  return dx * (b.first - a.first) + dy * (b.second - a.second);
}

long long away(long long dx, long long dy, const Place& a, const Place& b) {
  return dx * (b.second - a.second) - dy * (b.first - a.first);
}

void half(const vector<Place>& points, vector<Place>& ring) {  // one side of the fence
  vector<Place> out;
  for (const Place& c : points) {
    while (out.size() > 1) {
      const Place &a = out[out.size() - 2], &b = out.back();
      if (away(b.first - a.first, b.second - a.second, a, c) > 0) break;
      out.pop_back();                    // no turn to the left, so b goes
    }
    out.push_back(c);
  }
  ring.insert(ring.end(), out.begin(), out.end() - 1);
}

double smallestFrame(const vector<vector<int>>& pins) {
  vector<Place> sorted, ring;
  for (const auto& q : pins) sorted.push_back({q[0], q[1]});
  sort(sorted.begin(), sorted.end());                        //@ sort
  half(sorted, ring);                                        //@ fence
  reverse(sorted.begin(), sorted.end());
  half(sorted, ring);                                        //@ fence
  int h = ring.size(), r = 1, t = 1, l = 1;
  if (h < 3) return 0;
  vector<Place> p;                       // three times, so that no helper has to jump
  for (int q = 0; q < 3 * h; q++) p.push_back(ring[q % h]);
  double best = 1e18;
  for (int i = 0; i < h; i++) {
    long long dx = p[i + 1].first - p[i].first, dy = p[i + 1].second - p[i].second;  //@ edge
    while (along(dx, dy, p[r], p[r + 1]) > 0) r++;           //@ right
    t = max(t, r);
    while (away(dx, dy, p[t], p[t + 1]) > 0) t++;            //@ top
    l = max(l, t);
    while (along(dx, dy, p[l], p[l + 1]) < 0) l++;           //@ left
    double wide = along(dx, dy, p[l], p[r]), high = away(dx, dy, p[i], p[t]);
    best = min(best, wide * high / (dx * dx + dy * dy));     //@ best
  }
  return best;                                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lays the frame upright only',
      js: `
function smallestFrame(pins) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of pins) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return (c - a) * (d - b);
}
`,
    },
    {
      name: 'Turns in steps of one degree',
      js: `
function smallestFrame(pins) {
  let best = Infinity;
  for (let g = 0; g < 90; g++) {
    const u = Math.cos((g * Math.PI) / 180), v = Math.sin((g * Math.PI) / 180);
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const [x, y] of pins) {
      const s = x * u + y * v, t = y * u - x * v;
      if (s < a) a = s;
      if (s > c) c = s;
      if (t < b) b = t;
      if (t > d) d = t;
    }
    best = Math.min(best, (c - a) * (d - b));
  }
  return best;
}
`,
    },
    {
      name: 'Takes the frame with the smallest height',
      js: `
const away = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function half(points) {
  const out = [];
  for (const c of points) { while (out.length > 1 && away(out[out.length - 2], out[out.length - 1], c) <= 0) out.pop(); out.push(c); }
  return out.slice(0, -1);
}
function smallestFrame(pins) {
  const s = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]), p = [...half(s), ...half([...s].reverse())], h = p.length;
  if (h < 3 || h > 2000) return 0;
  let low = Infinity, area = 0;
  for (let i = 0; i < h; i++) {
    const a = p[i], b = p[(i + 1) % h], dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy);
    const along = p.map((q) => (dx * q[0] + dy * q[1]) / long), high = Math.max(...p.map((q) => away(a, b, q) / long));
    if (high < low) { low = high; area = high * (Math.max(...along) - Math.min(...along)); }
  }
  return area;
}
`,
    },
    {
      name: 'Uses the longest edge of the fence only',
      js: `
const away = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function half(points) {
  const out = [];
  for (const c of points) { while (out.length > 1 && away(out[out.length - 2], out[out.length - 1], c) <= 0) out.pop(); out.push(c); }
  return out.slice(0, -1);
}
function smallestFrame(pins) {
  const s = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]), p = [...half(s), ...half([...s].reverse())], h = p.length;
  if (h < 3) return 0;
  const long = (i) => (p[(i + 1) % h][0] - p[i][0]) ** 2 + (p[(i + 1) % h][1] - p[i][1]) ** 2;
  let i = 0;
  for (let j = 1; j < h; j++) if (long(j) > long(i)) i = j;
  const a = p[i], b = p[(i + 1) % h], dx = b[0] - a[0], dy = b[1] - a[1];
  let right = -Infinity, left = Infinity, top = 0;
  for (const q of p) { const along = dx * q[0] + dy * q[1]; right = Math.max(right, along); left = Math.min(left, along); top = Math.max(top, away(a, b, q)); }
  return ((right - left) * top) / long(i);
}
`,
    },
    {
      name: 'Lets the left helper begin beside the first edge',
      js: `
const away = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function half(points) {
  const out = [];
  for (const c of points) { while (out.length > 1 && away(out[out.length - 2], out[out.length - 1], c) <= 0) out.pop(); out.push(c); }
  return out.slice(0, -1);
}
function smallestFrame(pins) {
  const s = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]), p = [...half(s), ...half([...s].reverse())], h = p.length;
  if (h < 3) return 0;
  const at = (q) => p[q % h];
  let best = Infinity, r = 1, t = 1, l = 1;
  for (let i = 0; i < h; i++) {
    const dx = at(i + 1)[0] - at(i)[0], dy = at(i + 1)[1] - at(i)[1];
    const along = (a, b) => dx * (b[0] - a[0]) + dy * (b[1] - a[1]), up = (a, b) => dx * (b[1] - a[1]) - dy * (b[0] - a[0]);
    while (along(at(r), at(r + 1)) > 0) r++;
    while (up(at(t), at(t + 1)) > 0) t++;
    while (along(at(l), at(l + 1)) < 0) l++;
    best = Math.min(best, (along(at(l), at(r)) * up(at(i), at(t))) / (dx * dx + dy * dy));
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the products in 32 bits',
      js: `
const away = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function half(points) {
  const out = [];
  for (const c of points) { while (out.length > 1 && away(out[out.length - 2], out[out.length - 1], c) <= 0) out.pop(); out.push(c); }
  return out.slice(0, -1);
}
function smallestFrame(pins) {
  const s = [...pins].sort((a, b) => a[0] - b[0] || a[1] - b[1]), p = [...half(s), ...half([...s].reverse())], h = p.length;
  if (h < 3 || h > 2000) return 0;
  let best = Infinity;
  for (let i = 0; i < h; i++) {
    const a = p[i], b = p[(i + 1) % h], dx = b[0] - a[0], dy = b[1] - a[1];
    let right = 0, left = 0, top = 0;
    for (const q of p) {
      const along = (Math.imul(dx, q[0] - a[0]) + Math.imul(dy, q[1] - a[1])) | 0, up = (Math.imul(dx, q[1] - a[1]) - Math.imul(dy, q[0] - a[0])) | 0;
      right = Math.max(right, along); left = Math.min(left, along); top = Math.max(top, up);
    }
    best = Math.min(best, ((right - left) * top) / (Math.imul(dx, dx) + Math.imul(dy, dy)));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning in small steps', text: 'Trying one direction per degree never hits the right one exactly. For a long thin cloud even a hundredth of a degree is far too much. The edges of the fence give the directions without any error.', wrong: 'Turns in steps of one degree', shows: { pins: [[0, 0], [9, 2], [8, 6], [1, 4]] } },
    { title: 'The left helper begins too early', text: 'The helper for the left side has to begin behind the highest corner. Beside the first edge the fence leads to the right, so a helper that waits for an edge leading back stops there at once, and the frame seems far too narrow.', wrong: 'Lets the left helper begin beside the first edge', shows: { pins: [[1, 0], [6, 6], [0, 2], [4, 7], [4, 4], [7, 2]] } },
    { title: 'Smallest height instead of smallest area', text: 'The direction in which the pins look thinnest does not have to give the smallest frame, because it can be much longer there. Compare the areas.', wrong: 'Takes the frame with the smallest height', shows: { pins: [[6, 3], [3, 5], [12, 5], [5, 6], [6, 1]] } },
    { title: 'Forgetting to divide twice', text: 'The dot and the cross product are both too large by the length of the edge. For the area that is the square of the length, which is a whole number. So no root is needed, and none should be taken.' },
  ],
  questions: [
    { q: 'Why does one side always lie on an edge of the fence?', a: 'While the frame turns and keeps touching the same four corners, its area goes up and then down, or only in one direction. It never has a lowest place in the middle. So you can turn on without loss until a side meets an edge.' },
    { q: 'Does the same hold for the smallest perimeter?', a: 'Yes. Width plus height bends downwards between two edges as well, so the best frame also has a side on an edge. Only the comparison changes, and there you need the length itself with one root.' },
    { q: 'Why do I not need a root here?', a: 'Width and height are each a product divided by the length of the edge. Multiplied, the length appears twice, and its square is the sum of two squares. So everything up to the last division is a whole number.' },
    { q: 'How many corners can the fence have?', a: 'With whole places in this range about 250,000, so 100,000 pins can all be corners. For pins placed by chance there are only some dozens, and then the plain look at every corner is quick too.' },
  ],
  related: ['smallest-fence-around-points', 'two-points-that-are-farthest-apart', 'largest-sail-on-four-hooks'],
}
