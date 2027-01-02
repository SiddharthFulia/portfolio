const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const one = (v) => Math.round(v * 10) / 10 + 0
const two = (v) => Math.round(v * 100) / 100 + 0
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
const less = (a, b) => [a[0] - b[0], a[1] - b[1]]
// Against the clock and without flat corners. Also the numbers of the corners in the list
function tidy(corners) {
  const n = corners.length, twice = corners.reduce((s, p, i) => s + cross(less(p, corners[0]), less(corners[(i + 1) % n], corners[0])), 0)
  const order = twice > 0 ? range(0, n) : range(0, n).reverse()
  return order.filter((c, i) => cross(less(corners[c], corners[order[(i + n - 1) % n]]), less(corners[order[(i + 1) % n]], corners[c])) !== 0)
}
// What is left of the field when every side is pushed inwards by r
function left(field, r) {
  let rest = field
  for (let i = 0; i < field.length && rest.length; i++) {
    const [x, y] = field[i], [u, v] = field[(i + 1) % field.length], size = Math.hypot(u - x, v - y), dx = (u - x) / size, dy = (v - y) / size, cut = []
    rest.forEach((p, k) => {
      const q = rest[(k + rest.length - 1) % rest.length], a = dx * (q[1] - y) - dy * (q[0] - x) - r, b = dx * (p[1] - y) - dy * (p[0] - x) - r
      if (a < 0 !== b < 0) cut.push([q[0] + ((p[0] - q[0]) * a) / (a - b), q[1] + ((p[1] - q[1]) * a) / (a - b)])
      if (b >= 0) cut.push(p)
    })
    rest = cut
  }
  return rest
}
// The moments at which the sides vanish: [r, side, its two neighbours, sides that are left]. The last one is the answer
function vanish(field) {
  const d = field.map((p, i) => less(field[(i + 1) % field.length], p)), size = d.map((v) => Math.hypot(...v)), long = [...size], out = []
  let ring = range(0, d.length)
  const bend = (a, b) => { const along = d[a][0] * d[b][0] + d[a][1] * d[b][1], both = size[a] * size[b]; return along > 0 ? cross(d[a], d[b]) / (both + along) : (both - along) / cross(d[a], d[b]) }
  for (;;) {
    const m = ring.length, when = ring.map((i, k) => long[i] / (bend(ring[(k + m - 1) % m], i) + bend(i, ring[(k + 1) % m]))), k = when.indexOf(Math.min(...when)), i = ring[k], a = ring[(k + m - 1) % m], b = ring[(k + 1) % m]
    out.push({ r: when[k], side: i, a, b, ring, when })
    const c = cross(d[a], d[b])
    if (m <= 3 || c <= 0) return out
    long[a] += (long[i] * cross(d[i], d[b]) * size[a]) / (size[i] * c); long[b] += (long[i] * cross(d[a], d[i]) * size[b]) / (size[i] * c)
    ring = ring.filter((v) => v !== i)
  }
}
const widest = (corners) => vanish(tidy(corners).map((i) => corners[i])).at(-1).r
// The field with what is left of it, or with the centre of the best circle and the places where it touches
function plan(corners, { r = 0, centre = false, lines = [], tone = {}, hit = 'pair' } = {}) {
  const n = corners.length, ring = tidy(corners), field = ring.map((i) => corners[i]), edge = range(0, n).map((i) => [i, (i + 1) % n, 'kept'])
  if (!centre) {
    const rest = r ? left(field, r).map((p) => p.map(one)).filter((p, i, all) => i === 0 || String(p) !== String(all[i - 1])) : [], m = rest.length
    return { points: [...corners, ...rest], lines: [...edge, ...(m === 2 ? [[n, n + 1, hit]] : []), ...lines], tone: { kept: range(0, n), ...(m ? { [hit]: range(n, n + m) } : {}), ...tone }, ...(m > 2 ? { shape: { of: range(n, n + m), tone: hit } } : {}) }
  }
  const best = widest(corners), rest = left(field, best * (1 - 1e-9)), c = [0, 1].map((k) => rest.reduce((s, p) => s + p[k], 0) / rest.length), feet = []
  field.forEach(([x, y], i) => { const [u, v] = field[(i + 1) % field.length], size = Math.hypot(u - x, v - y), t = ((c[0] - x) * (u - x) + (c[1] - y) * (v - y)) / size ** 2; if (((u - x) * (c[1] - y) - (v - y) * (c[0] - x)) / size < best * (1 + 1e-6)) feet.push([x + t * (u - x), y + t * (v - y)].map(one)) })
  return { points: [...corners, c.map(one), ...feet], lines: [...edge, ...feet.map((_, i) => [n, n + 1 + i, 'good'])], tone: { kept: range(0, n), good: range(n, n + 1 + feet.length) } }
}
const FIELD = { type: 'plane', label: 'the field' }
const GUESS = { type: 'line', label: 'radius' }
const scale = (corners, tried, low, high) => { const top = Math.ceil(widest(corners) * 1.6), some = (look) => [...new Set(tried.filter(([v, ok]) => v <= top && look(ok)).map(([v]) => two(v)))], good = some((ok) => ok); return { from: 0, to: top, points: some(() => true), at: { low: Math.min(top, two(low)), high: Math.min(top, two(high)) }, tone: { good, bad: some((ok) => !ok).filter((v) => !good.includes(v)) } } }

// Against the clock: n corners on whole numbers, as round as they allow
function roundField(n, far, tall = far) {
  const s = Math.ceil(Math.sqrt(n / 1.8)) + 2, steps = [], common = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a) }
  for (let x = -s; x <= s; x++) for (let y = 0; y <= s; y++) if ((y > 0 || x > 0) && common(x, y) === 1) steps.push([x, y])
  const half = steps.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || a[0] - b[0]).slice(0, Math.ceil(n / 2)), all = [...half, ...half.map(([x, y]) => [-x, -y])].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  let x = 0, y = 0
  const way = all.map(([u, v]) => [(x += u), (y += v)]), low = [0, 1].map((k) => way.reduce((m, p) => Math.min(m, p[k]), 1e9)), high = [0, 1].map((k) => way.reduce((m, p) => Math.max(m, p[k]), -1e9)), grow = [far, tall].map((f, k) => Math.max(1, Math.floor((2 * f) / (high[k] - low[k]))))
  return way.map((p) => p.map((v, k) => (v - low[k]) * grow[k] - Math.floor(((high[k] - low[k]) * grow[k]) / 2))).slice(0, Math.max(3, n))
}
function hull(points) {
  const order = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && cross(less(o.at(-1), o.at(-2)), less(p, o.at(-2))) <= 0) o.pop(); o.push(p) } return o.slice(0, -1) }
  return [...half(order), ...half(order.reverse())]
}
const turned = (r, field) => { const k = r.int(0, field.length - 1), out = [...field.slice(k), ...field.slice(0, k)]; return r.chance(0.5) ? out.reverse() : out }

export default {
  rank: 30027,
  title: 'Largest circle inside a field',
  known: ['half-plane intersection', 'binary search on the answer'],
  also: ['largest inscribed circle', 'incircle of a convex polygon', 'Chebyshev centre', 'pole of inaccessibility'],
  level: 'very hard',
  sections: ['binary-search'],
  parts: { geometry: 'polygons-and-rectangles', 'binary-search': 'with-decimals' },
  tags: ['geometry', 'binary search', 'queue', 'heap', 'maths'],
  topics: [],
  about: 'Find the radius of the largest circle that fits into a field without dents and with up to 10,000 corners.',

  task: [
    'A circus wants to put up its round tent in a field. The field has no dents, and its corners `[x, y]` are given in `corners`, in order around the field, in either direction. A corner may also lie flat on a side.',
    'Return the radius of the largest circle that fits into the field. It may touch the sides.',
    'An answer counts as right if it is off by at most 0.000001, or by at most one millionth of itself if it is larger than 1.',
  ],
  call: {
    name: 'widestTent',
    takes: { corners: { type: 'int[][]', label: 'Corners of the field', min: -1000000, max: 1000000, least: 3, upTo: 10000, wide: 2, most: 7 } },
    gives: 'double',
    valid({ corners }) {
      if (corners.some((p) => p.length !== 2)) return 'Every corner needs exactly two numbers, x and y.'
      const n = corners.length
      let left = false, right = false, swings = 0, last = 0, start = 0
      for (let i = 0; i < n; i++) {
        const a = corners[i], b = corners[(i + 1) % n], c = corners[(i + 2) % n], p = less(b, a), q = less(c, b), t = cross(p, q), way = Math.sign(p[0])
        if (t > 0) left = true; else if (t < 0) right = true
        else if (p[0] * q[0] + p[1] * q[1] <= 0) return 'The corners have to be different and go once around the field.'
        if (way) { if (last && way !== last) swings++; last = way; start ||= way }
      }
      if (left && right) return 'The field must not have a dent.'
      if (!left && !right) return 'The corners must not all lie on one line.'
      if (swings + (last !== start) > 2) return 'The corners must go around the field only once.'
    },
  },
  examples: [
    { in: { corners: [[0, 1], [7, 0], [13, 3], [12, 9], [3, 10]] }, out: 4.710108147, why: 'The circle touches three sides: the left one, the top one and the one at the bottom right. Its centre is about (6.3, 4.9), and from there it is 4.71 to each of them.' },
    { in: { corners: [[0, 0], [5, 12], [14, 0]] }, out: 4, why: 'In a triangle the largest circle touches all three sides. Here its centre is (6, 4). The corners are given with the clock.' },
    { in: { corners: [[-2, 3], [-2, -3], [4, -3], [11, -3], [11, 3]] }, out: 3, why: 'In a long field the two long sides decide, and the circle can be pushed to and fro. The corner (4, -3) lies flat on a side.' },
  ],
  limits: [
    { is: '3 to 10,000 corners', so: 'Cutting a shape with 10,000 corners by 10,000 sides takes 100 million steps, and that for each radius you try.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'The radius is at most 1,000,000. Halving that range 50 times leaves less than 0.00000001.' },
    { is: 'Two sides can have almost the same direction', so: 'Where two such sides meet is hard to compute with decimals. Take whole numbers as long as possible.' },
  ],
  hints: [
    'Where can the centre of a circle with radius r be? It needs a distance of at least r from every side.',
    'Push every side inwards by r. If anything is left between the pushed sides, a circle with this radius fits. And if r fits, then every smaller one does too.',
    'The sides of the field are already sorted by direction. So when you add the pushed sides one after the other, only the last ones and the first ones can become useless. Which structure lets you take away at both ends?',
  ],
  asks: {
    views: { field: FIELD },
    *steps({ corners }) {
      const best = widest(corners)
      yield { say: 'A field with five corners. Where is there most room for a round tent?', field: plan(corners) }
      yield { say: 'A tent with radius 2 needs its centre 2 away from every side. So the centre can be anywhere in the coloured part.', field: plan(corners, { r: 2 }) }
      yield { say: 'With radius 3.5 only a small part is left.', field: plan(corners, { r: 3.5 }) }
      yield { say: `The largest radius is about ${two(best)}. Then a single place is left for the centre, and the tent touches the sides at the lit places.`, field: plan(corners, { centre: true }) }
    },
  },
  hidden: [
    { name: 'With the clock, one right angle', in: { corners: [[0, 0], [0, 3], [4, 0]] }, breaks: 'Expecting the corners against the clock. Here they go with it, and then every side would be pushed outwards. The radius is exactly 1.', catches: ['Expects the corners against the clock', 'Stops halving too early'] },
    { name: 'A small corner cut off', in: { corners: [[0, 0], [10, 0], [10, 9], [9, 10], [0, 10]] }, breaks: 'Stopping when the first side is gone. The short side vanishes at 1.7, but the field lasts until 5.', catches: ['Stops when the first side vanishes'] },
    { name: 'A roof with a tip', in: { corners: [[0, 0], [12, 0], [12, 1], [6, 9], [0, 1]] }, breaks: 'Half of the narrowest width. The field is 9 high at every place where it is measured, but the tip has no room for a circle.', catches: ['Takes half of the narrowest width'] },
    { name: 'Flat corners on two sides', in: { corners: [[0, 0], [1, 0], [2, 0], [14, 0], [14, 4], [0, 4], [0, 2]] }, breaks: 'Sides that follow each other in the same direction. They never meet, and who divides by their turn divides by 0.', catches: ['Puts the centre into the middle of the corners'] },
    { name: 'A leaning field', in: { corners: [[4, 7], [0, 0], [20, 5], [24, 12]] }, breaks: 'Twice the area divided by the way around. That is only right if the circle touches every side.', catches: ['Divides twice the area by the way around'] },
    { name: 'A needle two million long', in: { corners: [[-1000000, -1000000], [1000000, 999999], [1000000, 1000000]] }, breaks: 'Two sides with almost the same direction. The radius is only 0.35, and a few roundings decide whether the sides turn at all.', catches: ['Puts the centre into the middle of the corners'] },
    { name: 'Three hundred corners', size: 300, make: (r, n) => ({ corners: turned(r, roundField(Math.max(3, n), 1000)) }), breaks: 'Sides that vanish one after the other, often several at the same moment.' },
    { name: 'Largest size, almost round', size: 10000, make: 'worst', breaks: 'Going through the whole shape for each side. That makes 100 million steps for a single guess.', catches: ['guess-and-cut'] },
    { name: 'Largest size, flat and wide', size: 10000, make: (r, n) => ({ corners: turned(r, roundField(Math.max(3, n), 1000000, 100000)) }), breaks: 'Thousands of sides that lie almost flat. Their directions differ by so little that rounded turns are not exact enough.', catches: ['guess-and-cut', 'Stops when the first side vanishes'] },
    { name: 'Largest size, half of a round field', size: 10000, make: (r, n) => ({ corners: turned(r, roundField(Math.max(6, 2 * n), 1000000).slice(0, Math.max(3, n))) }), breaks: 'One side that is far longer than all others. It has to stay until the end, while thousands of short ones vanish.', catches: ['guess-and-cut', 'Takes half of the narrowest width'] },
  ],
  random(r, n) {
    if (n) return { corners: turned(r, roundField(Math.max(3, Math.min(10000, n)), 1000000)) }
    const high = r.pick([6, 12, 40])
    for (;;) {
      const out = hull(range(0, r.int(3, 7)).map(() => [r.int(0, high), r.int(0, high)]))
      if (out.length < 3) continue
      if (out.length < 7 && r.chance(0.3)) { const k = r.int(0, out.length - 1), a = out[k], b = out[(k + 1) % out.length], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (Number.isInteger(x) && Number.isInteger(y)) out.splice(k + 1, 0, [x, y]) }
      return { corners: turned(r, out) }
    }
  },
  worst: (n) => ({ corners: roundField(Math.max(3, n), 1000000) }),

  approaches: [
    {
      id: 'guess-and-cut',
      name: 'Guess the radius and cut the field',
      time: 'O(n² · log V)', space: 'O(n)', growth: false,
      cost: 'V is the range of the radius divided by the exactness you want, so log V is about 50. Each guess cuts a shape with up to n corners n times. For 10,000 corners that is 100 million steps, 50 times.',
      idea: [
        'The centre of a circle with radius r must be at least r away from each side. So push every side inwards by r. What is left of the field are all possible centres.',
        'To cut, go once around the shape that is left. Compute for each corner how far it lies inside the pushed side. Keep those with 0 or more, and where the value changes its sign between two corners, put in a new corner there.',
        'If something is left at the end, r fits. If r fits, every smaller radius does too. So halve the range between a radius that fits and one that does not, 50 times.',
      ],
      right: 'A place is a possible centre exactly if it lies inside all pushed sides, and cutting keeps exactly these places. As the possible centres for a larger radius are always among those for a smaller one, there is one border between “fits” and “does not fit”, and halving finds it.',
      use: 'For fields with a few hundred corners. Cutting also tells where the centre can be, and it works with any other lines too.',
      views: { field: FIELD, guess: GUESS },
      *steps({ corners }) { return yield* halving(corners, ['guess', 'cut']) },
      code: {
        python: `
from math import hypot

def widest_tent(corners):
    twice = sum(a * d - b * c for (a, b), (c, d) in zip(corners, corners[1:] + corners[:1]))
    if twice < 0:
        corners = corners[::-1]                              # against the clock
    sides = []
    for (x, y), (u, v) in zip(corners, corners[1:] + corners[:1]):
        size = hypot(u - x, v - y)
        sides.append((x, y, (u - x) / size, (v - y) / size))

    def fits(r):
        rest = corners
        for x, y, dx, dy in sides:
            far = [dx * (q - y) - dy * (p - x) - r for p, q in rest]               #@ cut
            cut = []
            for i, (p, q) in enumerate(rest):
                a, b = far[i - 1], far[i]                    #@ cut
                if (a < 0) != (b < 0):                       # a new corner on the pushed side
                    u, v = rest[i - 1]
                    cut.append((u + (p - u) * a / (a - b), v + (q - v) * a / (a - b)))
                if b >= 0:
                    cut.append((p, q))
            rest = cut                                       #@ cut
        return len(rest) > 0

    low, high = 0.0, 1000000.0
    for _ in range(50):
        r = (low + high) / 2                                 #@ guess
        if fits(r):
            low = r                                          #@ fits
        else:
            high = r                                         #@ empty
    return low                                               #@ done
`,
        js: `
function widestTent(corners) {
  const n = corners.length, sides = [];
  let twice = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = corners[i], [c, d] = corners[(i + 1) % n];
    twice += a * d - b * c;
  }
  if (twice < 0) corners.reverse();      // against the clock
  for (let i = 0; i < n; i++) {
    const [x, y] = corners[i], [u, v] = corners[(i + 1) % n];
    const size = Math.hypot(u - x, v - y);
    sides.push([x, y, (u - x) / size, (v - y) / size]);
  }

  function fits(r) {
    let rest = corners;
    for (const [x, y, dx, dy] of sides) {
      const far = rest.map(([p, q]) => dx * (q - y) - dy * (p - x) - r);           //@ cut
      const cut = [];
      for (let i = 0; i < rest.length; i++) {
        const k = i ? i - 1 : rest.length - 1, a = far[k], b = far[i];             //@ cut
        if (a < 0 !== b < 0) {           // a new corner on the pushed side
          const [u, v] = rest[k], [p, q] = rest[i], t = a / (a - b);
          cut.push([u + (p - u) * t, v + (q - v) * t]);
        }
        if (b >= 0) cut.push(rest[i]);
      }
      rest = cut;                                            //@ cut
    }
    return rest.length > 0;
  }

  let low = 0, high = 1000000;
  for (let round = 0; round < 50; round++) {
    const r = (low + high) / 2;                              //@ guess
    if (fits(r)) low = r;                                    //@ fits
    else high = r;                                           //@ empty
  }
  return low;                                                //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static boolean fits(double[][] field, double r) {
    List<double[]> rest = List.of(field);
    for (int s = 0; s < field.length; s++) {
      double[] from = field[s], to = field[(s + 1) % field.length];
      double size = Math.hypot(to[0] - from[0], to[1] - from[1]);
      double dx = (to[0] - from[0]) / size, dy = (to[1] - from[1]) / size;
      List<double[]> cut = new ArrayList<>();
      for (int i = 0; i < rest.size(); i++) {
        double[] p = rest.get((i + rest.size() - 1) % rest.size()), q = rest.get(i);
        double a = dx * (p[1] - from[1]) - dy * (p[0] - from[0]) - r;              //@ cut
        double b = dx * (q[1] - from[1]) - dy * (q[0] - from[0]) - r;              //@ cut
        if (a < 0 != b < 0) {            // a new corner on the pushed side
          double t = a / (a - b);
          cut.add(new double[] {p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t});
        }
        if (b >= 0) cut.add(q);
      }
      rest = cut;                                            //@ cut
    }
    return !rest.isEmpty();
  }

  static double widestTent(int[][] corners) {
    int n = corners.length;
    double twice = 0;
    for (int i = 0; i < n; i++) {
      int[] p = corners[i], q = corners[(i + 1) % n];
      twice += (double) p[0] * q[1] - (double) p[1] * q[0];
    }
    double[][] field = new double[n][];
    for (int i = 0; i < n; i++) {        // against the clock
      int[] p = corners[twice > 0 ? i : n - 1 - i];
      field[i] = new double[] {p[0], p[1]};
    }
    double low = 0, high = 1000000;
    for (int round = 0; round < 50; round++) {
      double r = (low + high) / 2;                           //@ guess
      if (fits(field, r)) low = r;                           //@ fits
      else high = r;                                         //@ empty
    }
    return low;                                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

using Field = vector<pair<double, double>>;

bool fits(const Field& field, double r) {
  Field rest = field;
  for (size_t s = 0; s < field.size(); s++) {
    auto [x, y] = field[s];
    auto [u, v] = field[(s + 1) % field.size()];
    double size = hypot(u - x, v - y), dx = (u - x) / size, dy = (v - y) / size;
    Field cut;
    for (size_t i = 0; i < rest.size(); i++) {
      auto p = rest[i ? i - 1 : rest.size() - 1], q = rest[i];
      double a = dx * (p.second - y) - dy * (p.first - x) - r;                     //@ cut
      double b = dx * (q.second - y) - dy * (q.first - x) - r;                     //@ cut
      if ((a < 0) != (b < 0)) {          // a new corner on the pushed side
        double t = a / (a - b);
        cut.push_back({p.first + (q.first - p.first) * t,
                       p.second + (q.second - p.second) * t});
      }
      if (b >= 0) cut.push_back(q);
    }
    rest = cut;                                              //@ cut
  }
  return !rest.empty();
}

double widestTent(const vector<vector<int>>& corners) {
  Field field;
  double twice = 0;
  for (size_t i = 0; i < corners.size(); i++) {
    const auto &p = corners[i], &q = corners[(i + 1) % corners.size()];
    twice += 1.0 * p[0] * q[1] - 1.0 * p[1] * q[0];
    field.push_back({p[0], p[1]});
  }
  if (twice < 0) reverse(field.begin(), field.end());        // against the clock
  double low = 0, high = 1000000;
  for (int round = 0; round < 50; round++) {
    double r = (low + high) / 2;                             //@ guess
    if (fits(field, r)) low = r;                             //@ fits
    else high = r;                                           //@ empty
  }
  return low;                                                //@ done
}
`,
      },
    },
    {
      id: 'guess-and-queue',
      name: 'Guess the radius, and push sides off a queue',
      time: 'O(n · log V)', space: 'O(n)', growth: false,
      cost: 'log V is again about 50. For each guess every pushed side enters a queue once and leaves it at most once. 10,000 sides and 50 guesses make about a million small steps.',
      idea: [
        'Halve the range of the radius as before. The question is only how to see faster whether the pushed sides leave anything.',
        'Around the field the sides are already sorted by direction. Put them one after the other into a row, and keep the places where neighbours in the row meet. These places are the corners of what is left.',
        'A new side can make others useless. If the last meeting place lies outside the new side, the last side in the row no longer touches what is left: take it away, and look again. The same can happen at the front, because the row closes to a ring. So sides leave at both ends, and a queue that is open at both ends is what you need.',
        'If the new side and the one before it in the row turn by half a circle or more, nothing is left between them. At the end the front side cuts off useless sides at the back, and at least three sides must remain.',
      ],
      right: 'Take the last side in the row, and let its meeting place with the one before it lie outside the new side. As the directions only turn to the left, the new side then cuts through the one before it earlier than the last side does, and everything inside the last side and the new one is bounded by others. So the last side is not needed. At the front the same holds with the roles changed.',
      use: 'Whenever many lines each forbid one half of the plane, and you ask what is left. If they are not sorted by direction yet, sort them first.',
      views: { field: FIELD, guess: GUESS, row: { type: 'row', label: 'sides in the queue' } },
      *steps({ corners }) { return yield* halving(corners, ['guess', 'push', 'close'], true) },
      code: {
        python: `
from math import hypot

def tidy(corners):                       # against the clock, no flat corners
    n = len(corners)
    turn = [0] * n
    for i, (x, y) in enumerate(corners):
        (a, b), (c, d) = corners[i - 1], corners[(i + 1) % n]
        turn[i] = (x - a) * (d - y) - (y - b) * (c - x)
    field = [p for p, t in zip(corners, turn) if t != 0]
    return field if sum(turn) > 0 else field[::-1]

def out(side, p):                        # is p outside this side?
    x, y, dx, dy = side
    return dx * (p[1] - y) < dy * (p[0] - x)

def fits(sides, r):
    row, meet, front = [], [], 0         # meet[k] is where row[k] and row[k + 1] meet
    for x, y, dx, dy in sides:
        side = (x - dy * r, y + dx * r, dx, dy)              #@ push
        while len(row) - front > 1 and out(side, meet[-1]):                        #@ back
            row.pop()
            meet.pop()
        while len(row) - front > 1 and out(side, meet[front]):                     #@ front
            front += 1
        if row:
            a, b, ex, ey = row[-1]
            turn = ex * dy - ey * dx
            if turn <= 0:
                return False             # half a circle or more: nothing in between
            t = ((side[0] - a) * dy - (side[1] - b) * dx) / turn
            meet.append((a + ex * t, b + ey * t))
        row.append(side)                                     #@ push
    while len(row) - front > 2 and out(row[front], meet[-1]):                      #@ close
        row.pop()
        meet.pop()
    return len(row) - front > 2                              #@ close

def widest_tent(corners):
    field, sides = tidy(corners), []
    for (x, y), (u, v) in zip(field, field[1:] + field[:1]):
        size = hypot(u - x, v - y)
        sides.append((x, y, (u - x) / size, (v - y) / size))
    low, high = 0.0, 1000000.0
    for _ in range(50):
        r = (low + high) / 2                                 #@ guess
        if fits(sides, r):
            low = r                                          #@ fits
        else:
            high = r                                         #@ empty
    return low                                               #@ done
`,
        js: `
function tidy(corners) {                 // against the clock, no flat corners
  const n = corners.length;
  const turn = corners.map(([x, y], i) => {
    const [a, b] = corners[(i + n - 1) % n], [c, d] = corners[(i + 1) % n];
    return (x - a) * (d - y) - (y - b) * (c - x);
  });
  const field = corners.filter((_, i) => turn[i] !== 0);
  return turn.reduce((s, t) => s + t, 0) > 0 ? field : field.reverse();
}

// Is the place [p, q] outside this side?
const out = ([x, y, dx, dy], [p, q]) => dx * (q - y) < dy * (p - x);

function fits(sides, r) {
  const row = [], meet = [];             // meet[k] is where row[k] and row[k + 1] meet
  let front = 0;
  for (const [x, y, dx, dy] of sides) {
    const side = [x - dy * r, y + dx * r, dx, dy];           //@ push
    while (row.length - front > 1 && out(side, meet.at(-1))) {                     //@ back
      row.pop();
      meet.pop();
    }
    while (row.length - front > 1 && out(side, meet[front])) front++;              //@ front
    if (row.length) {
      const [a, b, ex, ey] = row.at(-1), turn = ex * dy - ey * dx;
      // Half a circle or more: nothing in between
      if (turn <= 0) return false;
      const t = ((side[0] - a) * dy - (side[1] - b) * dx) / turn;
      meet.push([a + ex * t, b + ey * t]);
    }
    row.push(side);                                          //@ push
  }
  while (row.length - front > 2 && out(row[front], meet.at(-1))) {                 //@ close
    row.pop();
    meet.pop();
  }
  return row.length - front > 2;                             //@ close
}

function widestTent(corners) {
  const field = tidy(corners), n = field.length;
  const sides = field.map(([x, y], i) => {
    const [u, v] = field[(i + 1) % n], size = Math.hypot(u - x, v - y);
    return [x, y, (u - x) / size, (v - y) / size];
  });
  let low = 0, high = 1000000;
  for (let round = 0; round < 50; round++) {
    const r = (low + high) / 2;                              //@ guess
    if (fits(sides, r)) low = r;                             //@ fits
    else high = r;                                           //@ empty
  }
  return low;                                                //@ done
}
`,
        java: `
class Solution {
  static int[][] tidy(int[][] corners) { // against the clock, no flat corners
    int n = corners.length, k = 0;
    long sum = 0;
    int[][] field = new int[n][];
    for (int i = 0; i < n; i++) {
      int[] p = corners[(i + n - 1) % n], q = corners[i], s = corners[(i + 1) % n];
      long dx = q[0] - p[0], dy = q[1] - p[1];
      long turn = dx * (s[1] - q[1]) - dy * (s[0] - q[0]);
      if (turn != 0) field[k++] = q;
      sum += turn;
    }
    int[][] out = new int[k][];
    for (int i = 0; i < k; i++) out[i] = field[sum > 0 ? i : k - 1 - i];
    return out;
  }

  // Is p outside the side s, which is x, y, dx, dy?
  static boolean out(double[] s, double[] p) {
    return s[2] * (p[1] - s[1]) < s[3] * (p[0] - s[0]);
  }

  static boolean fits(double[][] sides, double r) {
    double[][] row = new double[sides.length][], meet = new double[sides.length][];
    int front = 0, end = 0;              // meet[k] is where row[k] and row[k + 1] meet
    for (double[] f : sides) {
      double[] s = {f[0] - f[3] * r, f[1] + f[2] * r, f[2], f[3]};                 //@ push
      while (end - front > 1 && out(s, meet[end - 2])) end--;                      //@ back
      while (end - front > 1 && out(s, meet[front])) front++;                      //@ front
      if (end > 0) {
        double[] last = row[end - 1];
        double turn = last[2] * s[3] - last[3] * s[2];
        // Half a circle or more: nothing in between
        if (turn <= 0) return false;
        double t = ((s[0] - last[0]) * s[3] - (s[1] - last[1]) * s[2]) / turn;
        meet[end - 1] = new double[] {last[0] + last[2] * t, last[1] + last[3] * t};
      }
      row[end++] = s;                                        //@ push
    }
    while (end - front > 2 && out(row[front], meet[end - 2])) end--;               //@ close
    return end - front > 2;                                  //@ close
  }

  static double widestTent(int[][] corners) {
    int[][] field = tidy(corners);
    int n = field.length;
    double[][] sides = new double[n][];
    for (int i = 0; i < n; i++) {
      int[] p = field[i], q = field[(i + 1) % n];
      double dx = q[0] - p[0], dy = q[1] - p[1], size = Math.hypot(dx, dy);
      sides[i] = new double[] {p[0], p[1], dx / size, dy / size};
    }
    double low = 0, high = 1000000;
    for (int round = 0; round < 50; round++) {
      double r = (low + high) / 2;                           //@ guess
      if (fits(sides, r)) low = r;                           //@ fits
      else high = r;                                         //@ empty
    }
    return low;                                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

struct Side { double x, y, dx, dy; };

// Against the clock, no flat corners
vector<vector<int>> tidy(const vector<vector<int>>& corners) {
  int n = corners.size();
  long long sum = 0;
  vector<vector<int>> field;
  for (int i = 0; i < n; i++) {
    const auto &p = corners[(i + n - 1) % n], &q = corners[i], &s = corners[(i + 1) % n];
    long long dx = q[0] - p[0], dy = q[1] - p[1];
    long long turn = dx * (s[1] - q[1]) - dy * (s[0] - q[0]);
    if (turn != 0) field.push_back(q);
    sum += turn;
  }
  if (sum < 0) reverse(field.begin(), field.end());
  return field;
}

bool out(const Side& s, pair<double, double> p) {            // is p outside this side?
  return s.dx * (p.second - s.y) < s.dy * (p.first - s.x);
}

bool fits(const vector<Side>& sides, double r) {
  vector<Side> row(sides.size());
  vector<pair<double, double>> meet(sides.size());  // where row[k] and row[k + 1] meet
  int front = 0, end = 0;
  for (const Side& f : sides) {
    Side s = {f.x - f.dy * r, f.y + f.dx * r, f.dx, f.dy};   //@ push
    while (end - front > 1 && out(s, meet[end - 2])) end--;  //@ back
    while (end - front > 1 && out(s, meet[front])) front++;  //@ front
    if (end > 0) {
      const Side& a = row[end - 1];
      double turn = a.dx * s.dy - a.dy * s.dx;
      // Half a circle or more: nothing in between
      if (turn <= 0) return false;
      double t = ((s.x - a.x) * s.dy - (s.y - a.y) * s.dx) / turn;
      meet[end - 1] = {a.x + a.dx * t, a.y + a.dy * t};
    }
    row[end++] = s;                                          //@ push
  }
  while (end - front > 2 && out(row[front], meet[end - 2])) end--;                 //@ close
  return end - front > 2;                                    //@ close
}

double widestTent(const vector<vector<int>>& corners) {
  auto field = tidy(corners);
  vector<Side> sides;
  for (size_t i = 0; i < field.size(); i++) {
    const auto &p = field[i], &q = field[(i + 1) % field.size()];
    double dx = q[0] - p[0], dy = q[1] - p[1], size = hypot(dx, dy);
    sides.push_back({1.0 * p[0], 1.0 * p[1], dx / size, dy / size});
  }
  double low = 0, high = 1000000;
  for (int round = 0; round < 50; round++) {
    double r = (low + high) / 2;                             //@ guess
    if (fits(sides, r)) low = r;                             //@ fits
    else high = r;                                           //@ empty
  }
  return low;                                                //@ done
}
`,
      },
    },
    {
      id: 'sides-that-vanish',
      name: 'Let the field shrink and rub out vanished sides',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each side vanishes at most once. It then leaves two new moments in a heap, and each of them costs log n steps. No radius is guessed.',
      idea: [
        'Let all sides walk inwards at the same speed. Every side gets shorter at both ends, until one of them has the length 0. At which r that happens is easy to say: a side with the length L, whose neighbours turn away by the angles α and β, vanishes at `r = L / (tan(α/2) + tan(β/2))`.',
        'A side that has vanished no longer limits anything. Rub it out and lengthen its two neighbours until they meet outside. That field is larger, but the largest circle in it is the same. So nothing has to be moved: only the two neighbours get new lengths and new moments.',
        'Always take the side with the earliest moment, from a heap. Old entries of a side that has changed are thrown away when they come up.',
        'The end is reached when only three sides were left, or when the two neighbours do not meet any more. Then the whole field vanishes together with this side, and its moment is the answer.',
      ],
      right: 'At the moment when a side has the length 0, its pushed line only touches a corner of what is left. After that the other sides alone describe what is left, whether this one is there or not. So rubbing it out changes nothing for any larger r. With three sides, or between two neighbours that run apart, what is left is a point or a line at that moment, and nothing remains for a larger r.',
      use: 'When you need the radius exactly and only once. Roofs are planned this way too: the traces of the corners are the lines where two roof areas meet.',
      views: { field: FIELD, moments: { type: 'row', label: 'radius at which each side vanishes' } },
      *steps({ corners }) {
        const ring = tidy(corners), n = corners.length, field = ring.map((i) => corners[i]), all = vanish(field), m = ring.length, label = (i) => `${name(field[i])} to ${name(field[(i + 1) % m])}`
        // A side of the tidy field may consist of several sides of the list
        const lit = (i, look) => { const back = ring[0] > ring[1], from = ring[i], to = ring[(i + 1) % m], out = []; for (let k = from; k !== to;) { const next = back ? (k + n - 1) % n : (k + 1) % n; out.push([k, next, look]); k = next } return out }
        const pic = (r, extra = [], hit) => { const p = plan(corners, { r, hit }); const key = ([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`, taken = new Set(extra.map(key)); return { ...p, lines: [...p.lines.filter((l) => !taken.has(key(l))), ...extra] } }
        const cells = (e, gone) => range(0, m).map((i) => (gone.includes(i) ? '·' : two(e.when[e.ring.indexOf(i)]))), gone = []
        yield { at: 'moment', say: `For each of the ${m} sides compute when it has the length 0, if all sides walk inwards at the same speed.`, vars: {}, field: pic(0), moments: { cells: cells(all[0], []) } }
        for (const [t, e] of all.entries()) {
          const last = t === all.length - 1
          if (last) {
            yield { at: ['take', 'done'], say: `${e.ring.length <= 3 ? 'Three sides are left. They' : 'The next neighbours would not meet any more. So all sides'} vanish together at r = ${two(e.r)}. That is the answer.`, vars: {}, field: plan(corners, { centre: true }), moments: { cells: cells(e, gone), tone: { good: [e.side], gone: [...gone] } } }
            return e.r
          }
          yield { at: ['take', 'lengthen', 'again'], say: `At r = ${two(e.r)} the side ${label(e.side)} has the length 0. Rub it out. Its two neighbours get longer, and later moments.`, vars: {}, field: pic(e.r, [...lit(e.side, 'bad'), ...lit(e.a, 'now'), ...lit(e.b, 'now')]), moments: { cells: cells(all[t + 1], [...gone, e.side]), tone: { bad: [e.side], now: [e.a, e.b], gone: [...gone] } } }
          gone.push(e.side)
        }
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush
from math import hypot

def tidy(corners):                       # against the clock, no flat corners
    n = len(corners)
    turn = [0] * n
    for i, (x, y) in enumerate(corners):
        (a, b), (c, d) = corners[i - 1], corners[(i + 1) % n]
        turn[i] = (x - a) * (d - y) - (y - b) * (c - x)
    field = [p for p, t in zip(corners, turn) if t != 0]
    return field if sum(turn) > 0 else field[::-1]

def widest_tent(corners):
    field = tidy(corners)
    n = len(field)
    way = [(u - x, v - y) for (x, y), (u, v) in zip(field, field[1:] + field[:1])]
    size = [hypot(x, y) for x, y in way]
    length = size[:]                     # with the pieces up to where neighbours meet
    before = [i - 1 for i in range(n)]
    before[0] = n - 1
    after = [(i + 1) % n for i in range(n)]

    def turn(i, j):                      # exact, because both ways are whole numbers
        return way[i][0] * way[j][1] - way[i][1] * way[j][0]

    def bend(i, j):                      # the tangent of half the angle from i to j
        along, both = way[i][0] * way[j][0] + way[i][1] * way[j][1], size[i] * size[j]
        return turn(i, j) / (both + along) if along > 0 else (both - along) / turn(i, j)

    def moment(i):
        return length[i] / (bend(before[i], i) + bend(i, after[i]))                #@ moment

    when = [moment(i) for i in range(n)]
    heap = [(r, i) for i, r in enumerate(when)]
    heapify(heap)
    while True:
        r, i = heappop(heap)                                 #@ take
        if when[i] != r:
            continue                     # an old entry
        a, b = before[i], after[i]
        both = turn(a, b)
        if n == 3 or both <= 0:
            return r                                         #@ done
        length[a] += length[i] * turn(i, b) * size[a] / (size[i] * both)           #@ lengthen
        length[b] += length[i] * turn(a, i) * size[b] / (size[i] * both)           #@ lengthen
        after[a], before[b], when[i] = b, a, -1
        n -= 1
        for k in (a, b):
            when[k] = moment(k)                              #@ again
            heappush(heap, (when[k], k))                     #@ again
`,
        js: `
function tidy(corners) {                 // against the clock, no flat corners
  const n = corners.length;
  const turn = corners.map(([x, y], i) => {
    const [a, b] = corners[(i + n - 1) % n], [c, d] = corners[(i + 1) % n];
    return (x - a) * (d - y) - (y - b) * (c - x);
  });
  const field = corners.filter((_, i) => turn[i] !== 0);
  return turn.reduce((s, t) => s + t, 0) > 0 ? field : field.reverse();
}

class Heap {                             // entries [r, side], the smallest r on top
  list = [];
  push(e) {
    let k = this.list.push(e) - 1;
    for (; k > 0 && this.list[(k - 1) >> 1][0] > e[0]; k = (k - 1) >> 1) {
      this.list[k] = this.list[(k - 1) >> 1];
    }
    this.list[k] = e;
  }
  pop() {
    const list = this.list, top = list[0], e = list.pop();
    if (!list.length) return top;
    let k = 0;
    for (let c = 1; c < list.length; c = 2 * k + 1) {
      if (c + 1 < list.length && list[c + 1][0] < list[c][0]) c++;
      if (list[c][0] >= e[0]) break;
      list[k] = list[c];
      k = c;
    }
    list[k] = e;
    return top;
  }
}

function widestTent(corners) {
  const field = tidy(corners), heap = new Heap();
  let n = field.length;
  const next = field.map((_, i) => field[(i + 1) % n]);
  const way = field.map(([x, y], i) => [next[i][0] - x, next[i][1] - y]);
  const size = way.map(([x, y]) => Math.hypot(x, y));
  const length = [...size];              // with the pieces up to where neighbours meet
  const before = field.map((_, i) => (i + n - 1) % n);
  const after = field.map((_, i) => (i + 1) % n);
  const turn = (i, j) => way[i][0] * way[j][1] - way[i][1] * way[j][0];            // exact
  const bend = (i, j) => {               // the tangent of half the angle from i to j
    const along = way[i][0] * way[j][0] + way[i][1] * way[j][1], both = size[i] * size[j];
    return along > 0 ? turn(i, j) / (both + along) : (both - along) / turn(i, j);
  };
  const moment = (i) => length[i] / (bend(before[i], i) + bend(i, after[i]));      //@ moment
  const when = field.map((_, i) => moment(i));
  when.forEach((r, i) => heap.push([r, i]));
  for (;;) {
    const [r, i] = heap.pop();                               //@ take
    if (when[i] !== r) continue;         // an old entry
    const a = before[i], b = after[i], both = turn(a, b);
    if (n === 3 || both <= 0) return r;                      //@ done
    length[a] += (length[i] * turn(i, b) * size[a]) / (size[i] * both);            //@ lengthen
    length[b] += (length[i] * turn(a, i) * size[b]) / (size[i] * both);            //@ lengthen
    after[a] = b;
    before[b] = a;
    when[i] = -1;
    n--;
    for (const k of [a, b]) {
      when[k] = moment(k);                                   //@ again
      heap.push([when[k], k]);                               //@ again
    }
  }
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static long[][] way;                   // the sides as whole numbers, against the clock
  static double[] size, length;
  static int[] before, after;

  static long turn(int i, int j) {       // exact
    return way[i][0] * way[j][1] - way[i][1] * way[j][0];
  }

  static double bend(int i, int j) {     // the tangent of half the angle from i to j
    long along = way[i][0] * way[j][0] + way[i][1] * way[j][1];
    double both = size[i] * size[j];
    return along > 0 ? turn(i, j) / (both + along) : (both - along) / turn(i, j);
  }

  static double moment(int i) {
    return length[i] / (bend(before[i], i) + bend(i, after[i]));                   //@ moment
  }

  static int read(int[][] corners) {     // without flat corners
    int n = corners.length, k = 0;
    int[][] field = new int[n][];
    long sum = 0;
    for (int i = 0; i < n; i++) {
      int[] p = corners[(i + n - 1) % n], q = corners[i], s = corners[(i + 1) % n];
      long dx = q[0] - p[0], dy = q[1] - p[1], t = dx * (s[1] - q[1]) - dy * (s[0] - q[0]);
      if (t != 0) field[k++] = q;
      sum += t;
    }
    way = new long[k][];
    for (int i = 0; i < k; i++) {
      int[] p = field[sum > 0 ? i : (2 * k - 1 - i) % k];
      int[] q = field[sum > 0 ? (i + 1) % k : (2 * k - 2 - i) % k];
      way[i] = new long[] {q[0] - p[0], q[1] - p[1]};
    }
    return k;
  }

  static double widestTent(int[][] corners) {
    int n = read(corners);
    size = new double[n];
    length = new double[n];              // with the pieces up to where neighbours meet
    before = new int[n];
    after = new int[n];
    for (int i = 0; i < n; i++) {
      size[i] = length[i] = Math.hypot(way[i][0], way[i][1]);
      before[i] = (i + n - 1) % n;
      after[i] = (i + 1) % n;
    }
    double[] when = new double[n];
    var heap = new PriorityQueue<double[]>((p, q) -> Double.compare(p[0], q[0]));
    for (int i = 0; i < n; i++) heap.add(new double[] {when[i] = moment(i), i});
    while (true) {
      double[] top = heap.poll();                            //@ take
      int i = (int) top[1], a = before[i], b = after[i];
      if (when[i] != top[0]) continue;   // an old entry
      long both = turn(a, b);
      if (n == 3 || both <= 0) return top[0];                //@ done
      length[a] += length[i] * turn(i, b) * size[a] / (size[i] * both);            //@ lengthen
      length[b] += length[i] * turn(a, i) * size[b] / (size[i] * both);            //@ lengthen
      after[a] = b;
      before[b] = a;
      when[i] = -1;
      n--;
      for (int k : new int[] {a, b}) {
        when[k] = moment(k);                                 //@ again
        heap.add(new double[] {when[k], k});                 //@ again
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

double widestTent(const vector<vector<int>>& corners) {
  int all = corners.size();
  long long sum = 0;
  vector<vector<int>> field;             // against the clock, no flat corners
  for (int i = 0; i < all; i++) {
    auto p = corners[(i + all - 1) % all], q = corners[i], s = corners[(i + 1) % all];
    long long dx = q[0] - p[0], dy = q[1] - p[1];
    long long t = dx * (s[1] - q[1]) - dy * (s[0] - q[0]);
    if (t != 0) field.push_back(q);
    sum += t;
  }
  if (sum < 0) reverse(field.begin(), field.end());
  int n = field.size();
  vector<long long> x(n), y(n);          // the sides as whole numbers
  vector<double> size(n), length(n), when(n);
  vector<int> before(n), after(n);
  for (int i = 0; i < n; i++) {
    x[i] = field[(i + 1) % n][0] - field[i][0];
    y[i] = field[(i + 1) % n][1] - field[i][1];
    size[i] = length[i] = hypot(x[i], y[i]);
    before[i] = (i + n - 1) % n;
    after[i] = (i + 1) % n;
  }
  auto turn = [&](int i, int j) { return x[i] * y[j] - y[i] * x[j]; };             // exact
  auto bend = [&](int i, int j) {        // the tangent of half the angle from i to j
    long long along = x[i] * x[j] + y[i] * y[j];
    double both = size[i] * size[j];
    return along > 0 ? turn(i, j) / (both + along) : (both - along) / turn(i, j);
  };
  auto moment = [&](int i) {
    return length[i] / (bend(before[i], i) + bend(i, after[i]));                   //@ moment
  };
  using Entry = pair<double, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  for (int i = 0; i < n; i++) heap.push({when[i] = moment(i), i});
  while (true) {
    auto [r, i] = heap.top();                                //@ take
    heap.pop();
    if (when[i] != r) continue;          // an old entry
    int a = before[i], b = after[i];
    long long both = turn(a, b);
    if (n == 3 || both <= 0) return r;                       //@ done
    length[a] += length[i] * turn(i, b) * size[a] / (size[i] * both);              //@ lengthen
    length[b] += length[i] * turn(a, i) * size[b] / (size[i] * both);              //@ lengthen
    after[a] = b;
    before[b] = a;
    when[i] = -1;
    n--;
    for (int k : {a, b}) {
      when[k] = moment(k);                                   //@ again
      heap.push({when[k], k});                               //@ again
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the centre into the middle of the corners',
      js: `
function widestTent(corners) {
  const n = corners.length, cx = corners.reduce((s, p) => s + p[0], 0) / n, cy = corners.reduce((s, p) => s + p[1], 0) / n;
  return corners.reduce((m, [x, y], i) => { const [u, v] = corners[(i + 1) % n]; return Math.min(m, Math.abs((u - x) * (cy - y) - (v - y) * (cx - x)) / Math.hypot(u - x, v - y)); }, Infinity);
}
`,
    },
    {
      name: 'Takes half of the narrowest width',
      js: `
function widestTent(corners) {
  const n = corners.length;
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    const [x, y] = corners[i], [u, v] = corners[(i + 1) % n], size = Math.hypot(u - x, v - y);
    let far = 0;
    for (const [p, q] of corners) far = Math.max(far, Math.abs((u - x) * (q - y) - (v - y) * (p - x)) / size);
    best = Math.min(best, far / 2);
  }
  return best;
}
`,
    },
    {
      name: 'Divides twice the area by the way around',
      js: `
function widestTent(corners) {
  let twice = 0, around = 0;
  corners.forEach(([x, y], i) => { const [u, v] = corners[(i + 1) % corners.length]; twice += x * v - y * u; around += Math.hypot(u - x, v - y); });
  return Math.abs(twice) / around;
}
`,
    },
    {
      name: 'Stops when the first side vanishes',
      js: `
function widestTent(corners) {
  const n = corners.length, way = corners.map(([x, y], i) => [corners[(i + 1) % n][0] - x, corners[(i + 1) % n][1] - y]), size = way.map((w) => Math.hypot(...w));
  const bend = (i, j) => Math.abs(way[i][0] * way[j][1] - way[i][1] * way[j][0]) / (size[i] * size[j] + way[i][0] * way[j][0] + way[i][1] * way[j][1]);
  return way.reduce((m, _, i) => Math.min(m, size[i] / (bend((i + n - 1) % n, i) + bend(i, (i + 1) % n))), Infinity);
}
`,
    },
    {
      name: 'Expects the corners against the clock',
      js: `
function widestTent(corners) {
  const n = corners.length;
  const turn = corners.map(([x, y], i) => { const [a, b] = corners[(i + n - 1) % n], [c, d] = corners[(i + 1) % n]; return (x - a) * (d - y) - (y - b) * (c - x); });
  const field = corners.filter((_, i) => turn[i] !== 0);
  const m = field.length, sides = field.map(([x, y], i) => { const [u, v] = field[(i + 1) % m], s = Math.hypot(u - x, v - y); return [x, y, (u - x) / s, (v - y) / s]; });
  const fits = (r) => {
    const row = [], meet = [];
    let front = 0;
    for (const [fx, fy, dx, dy] of sides) {
      const x = fx - dy * r, y = fy + dx * r, out = ([p, q]) => dx * (q - y) < dy * (p - x);
      while (row.length - front > 1 && out(meet.at(-1))) { row.pop(); meet.pop(); }
      while (row.length - front > 1 && out(meet[front])) front++;
      if (row.length) { const [a, b, ex, ey] = row.at(-1), t = ex * dy - ey * dx; if (t <= 0) return false; const s = ((x - a) * dy - (y - b) * dx) / t; meet.push([a + ex * s, b + ey * s]); }
      row.push([x, y, dx, dy]);
    }
    const [x, y, dx, dy] = row[front];
    while (row.length - front > 2 && dx * (meet.at(-1)[1] - y) < dy * (meet.at(-1)[0] - x)) { row.pop(); meet.pop(); }
    return row.length - front > 2;
  };
  let a = 0, b = 1000000;
  for (let k = 0; k < 50; k++) { const r = (a + b) / 2; if (fits(r)) a = r; else b = r; }
  return a;
}
`,
    },
    {
      name: 'Stops halving too early',
      js: `
function widestTent(corners) {
  const n = corners.length;
  const turn = corners.map(([x, y], i) => { const [a, b] = corners[(i + n - 1) % n], [c, d] = corners[(i + 1) % n]; return (x - a) * (d - y) - (y - b) * (c - x); });
  const field = corners.filter((_, i) => turn[i] !== 0);
  if (turn.reduce((s, t) => s + t, 0) < 0) field.reverse();
  const m = field.length, sides = field.map(([x, y], i) => { const [u, v] = field[(i + 1) % m], s = Math.hypot(u - x, v - y); return [x, y, (u - x) / s, (v - y) / s]; });
  const fits = (r) => {
    const row = [], meet = [];
    let front = 0;
    for (const [fx, fy, dx, dy] of sides) {
      const x = fx - dy * r, y = fy + dx * r, out = ([p, q]) => dx * (q - y) < dy * (p - x);
      while (row.length - front > 1 && out(meet.at(-1))) { row.pop(); meet.pop(); }
      while (row.length - front > 1 && out(meet[front])) front++;
      if (row.length) { const [a, b, ex, ey] = row.at(-1), t = ex * dy - ey * dx; if (t <= 0) return false; const s = ((x - a) * dy - (y - b) * dx) / t; meet.push([a + ex * s, b + ey * s]); }
      row.push([x, y, dx, dy]);
    }
    const [x, y, dx, dy] = row[front];
    while (row.length - front > 2 && dx * (meet.at(-1)[1] - y) < dy * (meet.at(-1)[0] - x)) { row.pop(); meet.pop(); }
    return row.length - front > 2;
  };
  let a = 0, b = 1000000;
  for (let k = 0; k < 36; k++) { const r = (a + b) / 2; if (fits(r)) a = r; else b = r; }
  return a;
}
`,
    },
  ],
  mistakes: [
    { title: 'The middle of the corners is not the centre', text: 'Many corners close together pull the middle towards them, although there is no more room there. The centre depends on the sides, not on how many corners they have.', wrong: 'Puts the centre into the middle of the corners', shows: { corners: [[0, 0], [1, 0], [2, 0], [14, 0], [14, 4], [0, 4], [0, 2]] } },
    { title: 'Half the width is too much', text: 'The narrowest width only says that no circle larger than that can fit. Between three sides that lean towards each other the circle has to be smaller.', wrong: 'Takes half of the narrowest width', shows: { corners: [[0, 0], [0, 3], [4, 0]] } },
    { title: 'Area and way around', text: 'For a triangle the radius is twice the area divided by the way around. With more corners this is only right if the circle touches every side, and in most fields it does not.', wrong: 'Divides twice the area by the way around', shows: { corners: [[4, 7], [0, 0], [20, 5], [24, 12]] } },
    { title: 'Which side is inside', text: 'To push a side inwards you have to know where inside is. Compute the area with its sign first. If it is negative, turn the list around.', wrong: 'Expects the corners against the clock', shows: { corners: [[0, 0], [0, 3], [4, 0]] } },
    { title: 'A flat corner has no meeting place', text: 'Two sides that follow each other in the same direction lie on the same line. Dividing by their turn is a division by 0. Leave out corners at which the field does not turn, and check that with whole numbers.' },
  ],
  questions: [
    { q: 'How do you get the centre as well?', a: 'With the guess: take any place that is left for the last radius that fits, for example a place where two pushed sides meet. With the vanishing sides: push the last vanished side and one of its neighbours by the answer, and take the place where they meet. In a long field the centre is not the only one.' },
    { q: 'What if the field has dents?', a: 'Then pushing whole lines is wrong, because a side only counts next to itself and not far away on its line. The circle can also touch a corner that points inwards. For that you need the lines that are equally far from two neighbours, or a search that divides the field into squares and drops those that cannot beat the best one.' },
    { q: 'Why not one linear program?', a: 'It is one: find x, y and r as large as possible, so that the distance to every side is at least r. All these conditions are linear. With three unknowns this can even be solved in O(n) on average, by adding the sides in random order. The exactness is a little harder to keep there.' },
    { q: 'Why are the turns computed with whole numbers?', a: 'Two neighbouring sides can differ by less than a millionth of a degree. With rounded directions their turn could come out as 0 or with the wrong sign. The products of whole numbers are at most 8,000,000,000,000 here, and that is exact in every language used.' },
    { q: 'Why does the last way have two formulas for half an angle?', a: 'With the turn t of two sides, their product along each other d and the product s of their lengths, the tangent of half the angle is t / (s + d) and also (s − d) / t. At the tip of a needle d is almost −s. Then s + d is the small rest of two huge numbers, and its rounding error is as large as itself. The other formula only adds them.' },
    { q: 'Could you halve the range fewer times?', a: 'Yes. Begin with half of the larger side of the frame around the field in place of 1,000,000, and stop when the range is small compared with the radius itself. About 30 rounds are enough for most fields, but 50 cost little and need no thought.' },
  ],
  related: ['smallest-circle-around-all-points', 'points-in-a-shape-without-dents', 'circle-that-covers-the-most-points', 'area-of-a-polygon', 'cube-root-with-six-decimals'],
}

// One guess with the queue: [did a side leave, the steps]
function queueOf(corners, r, more) {
  const order = tidy(corners), field = order.map((i) => corners[i]), m = field.length, row = [], meet = [], steps = []
  let front = 0, dropped = false
  const pic = (now, tone = 'now') => { const places = meet.slice(front).map((p) => p.map(one)).filter((p, i, all) => i === 0 || String(p) !== String(all[i - 1])), n = corners.length, base = plan(corners), a = order[now], b = order[(now + 1) % m], key = ([i, j]) => Math.min(i, j) * 99 + Math.max(i, j), flat = m < n; return { ...base, points: [...corners, ...places], lines: [...base.lines.filter((l) => flat || key(l) !== key([a, b])), ...(flat ? [] : [[a, b, tone]]), ...range(1, places.length).map((i) => [n + i - 1, n + i, 'good'])], tone: { ...base.tone, good: range(n, n + places.length), ...(flat ? { [tone]: [a, b] } : {}) } } }
  const list = (now) => ({ cells: row.length > front ? row.slice(front).map((s) => s.k) : ['·'], tone: now && row.length ? { now: [row.length - front - 1] } : {} })
  const say = (at, text, k, tone) => steps.push({ at, say: text, vars: {}, field: pic(k, tone), row: list(tone !== 'bad'), ...more })
  const out = (s, p) => s.dx * (p[1] - s.y) < s.dy * (p[0] - s.x), called = (k) => `side ${k}`
  for (let k = 0; k < m; k++) {
    const [x, y] = field[k], [u, v] = field[(k + 1) % m], size = Math.hypot(u - x, v - y), dx = (u - x) / size, dy = (v - y) / size, s = { k, x: x - dy * r, y: y + dx * r, dx, dy }
    while (row.length - front > 1 && out(s, meet.at(-1))) { const gone = row.pop(); meet.pop(); dropped = true; say('back', `The last meeting place lies outside ${called(k)}. So ${called(gone.k)} is not needed any more: take it off at the back.`, k) }
    while (row.length - front > 1 && out(s, meet[front])) { dropped = true; front++; say('front', `The first meeting place lies outside ${called(k)}. Take ${called(row[front - 1].k)} off at the front.`, k) }
    if (row.length) {
      const a = row.at(-1), turn = a.dx * dy - a.dy * dx
      if (turn <= 0) { say('apart', `From ${called(a.k)} to ${called(k)} it is half a turn or more. Nothing is left between them.`, k, 'bad'); return [dropped, steps, false] }
      const t = ((s.x - a.x) * dy - (s.y - a.y) * dx) / turn
      meet.push([a.x + a.dx * t, a.y + a.dy * t])
    }
    row.push(s)
    say('push', row.length - front > 1 ? `Push ${called(k)} inwards. It meets ${called(row.at(-2).k)} at ${name(meet.at(-1).map(one))}. Put it at the back.` : `Number the sides from 0. Push ${called(k)}, from ${name(field[k])} to ${name(field[(k + 1) % m])}, inwards and put it into the queue.`, k)
  }
  while (row.length - front > 2 && out(row[front], meet.at(-1))) { const gone = row.pop(); meet.pop(); dropped = true; say('close', `The ring closes. The last meeting place lies outside ${called(row[front].k)}, so ${called(gone.k)} leaves at the back.`, row[front].k) }
  const ok = row.length - front > 2
  steps.push({ at: 'close', say: ok ? `${row.length - front} sides stay in the queue. They close around what is left, so something is left.` : 'Fewer than three sides stay in the queue. They close around nothing.', vars: {}, field: ok ? plan(corners, { r, hit: 'good' }) : pic(row[front].k, 'bad'), row: list(false), ...more })
  return [dropped, steps, ok]
}

// The steps of both ways that guess. `parts` are the marks of one guess
function* halving(corners, parts, queue) {
  const best = widest(corners), tried = [], rows = 6
  let low = 0, high = 1000000
  // The first guesses are far too large. They are shown as one step
  let skipped = 0
  while ((low + high) / 2 > best * 1.6) { high = (low + high) / 2; skipped++ }
  const idle = queue ? { row: { cells: ['·'] } } : {}
  yield { at: ['guess', 'empty'], say: `The radius is between 0 and 1,000,000. The first ${skipped} guesses are far too large, and nothing is left. Now it is at most ${two(high)}.`, vars: {}, field: plan(corners), guess: scale(corners, tried, low, high), ...idle }
  let shown = !queue
  for (let k = 0; k < rows; k++) {
    const r = (low + high) / 2, rest = left(tidy(corners).map((i) => corners[i]), r), ok = rest.length > 0
    // The first guess that fits and needs fewer sides is shown side by side, or else the last one
    if (!shown) {
      const [dropped, steps, same] = queueOf(corners, r, { guess: scale(corners, tried, low, high) })
      if (same === ok && ok && (dropped || k === rows - 1)) { shown = true; yield { at: 'guess', say: `Try ${two(r)}. This guess side by side.`, vars: {}, field: plan(corners), guess: scale(corners, tried, low, high), ...idle }; yield* steps; low = r; tried.push([r, ok]); yield { at: 'fits', say: `${two(r)} fits. Try larger ones.`, vars: {}, field: plan(corners, { r, hit: 'good' }), guess: scale(corners, tried, low, high), ...idle }; continue }
    }
    if (ok) low = r; else high = r
    tried.push([r, ok])
    yield { at: queue ? ['guess', ok ? 'fits' : 'empty'] : [...parts, ok ? 'fits' : 'empty'], ...idle, say: ok ? `Push all sides inwards by ${two(r)}. Something is left, so this radius fits. Try larger ones.` : `Push all sides inwards by ${two(r)}. Nothing is left, so this is too much. Try smaller ones.`, vars: {}, field: plan(corners, { r, hit: 'good' }), guess: scale(corners, tried, low, high) }
  }
  yield { at: 'done', say: `After 50 halvings the range is smaller than 0.00000001. The radius is about ${two(best)}.`, vars: {}, field: plan(corners, { centre: true }), guess: scale(corners, [[best, true]], best, best), ...idle }
  return best
}
