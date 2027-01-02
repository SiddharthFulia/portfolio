const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const list = (all) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const twice = (shape) => shape.reduce((s, p, i) => s + turn(shape[0], shape.at(i - 1), p), 0)
// The numbers of the corners against the clock
const walk = (corners) => (twice(corners) > 0 ? range(0, corners.length) : range(0, corners.length).reverse())
const inside = (at, a, v, c, p) => turn(at[c], at[a], at[p]) >= 0 && turn(at[a], at[v], at[p]) >= 0 && turn(at[v], at[c], at[p]) >= 0
// The cloth with the cuts so far. `now` is the triangle or line in hand, `gone` are corners without work
function cloth(corners, { out = [], now = [], look = 'good', tone = {}, line } = {}) {
  const n = corners.length, lines = [], drawn = new Set()
  const put = (a, b, t) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (!drawn.has(key)) { drawn.add(key); lines.push([a, b, t]) } }
  if (line) put(...line, 'now')
  corners.forEach((_, i) => put(i, (i + 1) % n, 'kept'))
  for (const t of out) t.forEach((a, k) => put(a, t[(k + 1) % 3], 'pair'))
  now.forEach((a, k) => put(a, now[(k + 1) % now.length], look))
  return { points: corners, lines, tone, ...(now.length > 2 ? { shape: { of: now, tone: look } } : {}) }
}
// Triangles by cutting off ears, for the pictures of the question
function ears(corners) {
  const out = []
  let rest = walk(corners)
  while (rest.length > 3) {
    const k = rest.findIndex((v, i) => { const a = rest.at(i - 1), c = rest[(i + 1) % rest.length]; return turn(corners[a], corners[v], corners[c]) > 0 && !rest.some((p) => p !== a && p !== v && p !== c && inside(corners, a, v, c, p)) })
    out.push([rest.at(k - 1), rest[k], rest[(k + 1) % rest.length]]); rest = rest.filter((_, i) => i !== k)
  }
  return [...out, rest]
}
const CLOTH = { type: 'plane', label: 'the piece of cloth' }

// Two bows that lie close to each other. Only at the two tips there is an ear, and one of them comes late
function bow(n) {
  const h = Math.max(3, n >> 1), q = Math.max(4, Math.min(500, Math.floor(7900000 / (h * h)))), low = (i) => [3 * i - ((3 * h) >> 1), q * i * (i - h) + ((q * h * h) >> 3)], out = range(1, h).map(low), high = range(0, h).map((i) => { const [x, y] = low(i); return [x, y + (q >> 1)] }).reverse()
  return [...out, ...high, low(0)]
}
function star(r, n) {
  return range(0, n).map((i) => { const w = (2 * Math.PI * i) / n, far = r.pick([300000, 600000, 990000]); return [Math.round(far * Math.cos(w)), Math.round(far * Math.sin(w))] })
}
// A square with corners all along its sides
function seam(n) {
  const k = Math.max(1, n >> 2), step = Math.floor(1900000 / k), far = k * step, half = far >> 1
  return [...range(0, k).map((i) => [i * step, 0]), ...range(0, k).map((i) => [far, i * step]), ...range(0, k).map((i) => [far - i * step, far]), ...range(0, k).map((i) => [0, far - i * step])].map(([x, y]) => [x - half, y - half])
}
function comb(r, n) {
  const step = Math.max(1, Math.floor(1900000 / n)), teeth = range(0, n - 2).map((i) => [i * step - 950000, i % 2 ? r.int(-900000, -800000) : r.int(0, 900000)])
  return [[-950000, -950000], [(n - 3) * step - 950000, -950000], ...teeth.reverse()]
}
// Any shape whose sides do not touch each other
function simple(p) {
  const n = p.length, on = (a, b, c) => turn(a, b, c) === 0 && Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1])
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n]
    if (a[0] === b[0] && a[1] === b[1]) return false
    for (let j = 0; j < n; j++) {
      if (j === i || j === (i + 1) % n) continue
      const c = p[j], d = p[(j + 1) % n]
      if (on(a, b, c)) return false
      if (j > i + 1 && (j + 1) % n !== i && turn(a, b, c) > 0 !== turn(a, b, d) > 0 && turn(c, d, a) > 0 !== turn(c, d, b) > 0 && !on(a, b, d) && !on(c, d, a) && !on(c, d, b)) return false
    }
  }
  return twice(p) !== 0
}
const turned = (r, shape) => { const k = r.int(0, shape.length - 1), out = [...shape.slice(k), ...shape.slice(0, k)]; return r.chance(0.5) ? out.reverse() : out }

export default {
  rank: 30018,
  title: 'Cut a shape into triangles',
  known: ['polygon triangulation', 'ear clipping'],
  also: ['triangulate a polygon', 'ear cutting', 'two ears theorem'],
  level: 'hard',
  sections: ['linked-lists'],
  parts: { geometry: 'polygons-and-rectangles', 'linked-lists': 'neighbours-that-change' },
  tags: ['geometry', 'linked list', 'simulation', 'divide and conquer', 'stack'],
  topics: ['linked-lists'],
  about: 'Divide a shape with up to 2,000 corners and any dents into triangles, with cuts from corner to corner.',

  task: [
    'For a patchwork blanket a piece of cloth is cut into triangles. The corners `[x, y]` of the piece are given in `corners`, in order around it, in either direction. It may have dents, and a corner may also lie in the middle of a straight side. Its sides never touch or cross each other.',
    'Every cut goes straight from one corner to another one and stays inside the cloth. Cuts do not cross. Each triangle needs an area larger than 0.',
    'Return the triangles, each as the numbers of its three corners, counted from 0. With n corners these are always n − 2 triangles. There are often many ways to cut, and each right one counts. The order does not matter.',
  ],
  call: {
    name: 'cutCloth',
    takes: { corners: { type: 'int[][]', label: 'Corners of the cloth', min: -1000000, max: 1000000, least: 3, upTo: 2000, wide: 2, most: 9 } },
    gives: 'int[][]',
    valid({ corners }) {
      if (corners.some((p) => p.length !== 2)) return 'Every corner needs exactly two numbers, x and y.'
      if (!simple(corners)) return 'The sides must not touch or cross each other, and no corner may come twice.'
    },
  },
  // Each side once, each cut twice in opposite directions: then the triangles fill the cloth exactly
  same(got, want, { corners }) {
    const n = corners.length, way = Math.sign(twice(corners)), sides = new Map()
    if (!Array.isArray(got) || got.length !== n - 2) return false
    const add = (a, b, k) => { const key = a < b ? a * n + b : b * n + a; sides.set(key, (sides.get(key) ?? 0) + (a < b ? k : -k)) }
    for (const t of got) {
      if (!Array.isArray(t) || t.length !== 3 || t.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) return false
      const s = turn(...t.map((i) => corners[i])) * way
      if (s === 0) return false
      t.forEach((a, k) => add(a, t[(k + 1) % 3], Math.sign(s)))
    }
    corners.forEach((_, i) => add(i, (i + 1) % n, -1))
    return [...sides.values()].every((v) => v === 0)
  },
  examples: [
    { in: { corners: [[1, 0], [10, 1], [11, 8], [7, 9], [6, 3], [3, 4], [4, 8], [0, 9]] }, out: [[1, 2, 3], [1, 3, 4], [0, 1, 4], [0, 4, 5], [7, 0, 5], [5, 6, 7]], why: 'Eight corners give six triangles. Here the five cuts go from 1 to 3, 1 to 4, 0 to 4, 0 to 5 and 5 to 7. A cut from 3 to 6 would leave the cloth, because corners 4 and 5 are dents.' },
    { in: { corners: [[5, 6], [8, 0], [4, 0], [0, 0]] }, out: [[0, 1, 2], [0, 2, 3]], why: 'The corner (4, 0) lies in the middle of the lower side, so the only cut goes from there to the top. The triangle of the other three corners would leave a rest without any area.' },
  ],
  limits: [
    { is: '3 to 2,000 corners', so: 'Looking at all corners for each of them is 4 million looks. Doing that again after every cut makes billions.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'Twice the area of a triangle can be 4,000,000,000,000. In Java and C++ that needs 64 bits.' },
  ],
  hints: [
    'Call a corner an ear if the triangle with its two neighbours lies inside the cloth, so that you can cut it off at once. Every shape with more than three corners has at least two ears. How do you recognise one?',
    'A corner at a dent is no ear. At other corners the triangle must not hold any other corner. Also one that lies exactly on the cut is in the way.',
    'After a cut only two corners have new neighbours. All others are ears or not, just as before. So keep the corners in a linked list and look again only at these two.',
  ],
  asks: {
    views: { cloth: CLOTH },
    *steps({ corners }) {
      const order = walk(corners), n = corners.length, dents = order.filter((v, k) => turn(corners[order.at(k - 1)], corners[v], corners[order[(k + 1) % n]]) < 0), out = ears(corners)
      yield { say: `A piece of cloth with ${n} corners. It has to be cut into ${n - 2} triangles.`, cloth: cloth(corners) }
      yield { say: `It has ${dents.length === 1 ? 'a dent' : 'dents'} at ${list(dents.map((i) => name(corners[i])))}. No cut may leave the cloth there.`, cloth: cloth(corners, { tone: { bad: dents } }) }
      yield { say: `A good first cut makes the triangle of ${list(out[0].map((i) => name(corners[i])))}. In the answer these are the numbers ${list(out[0])}.`, cloth: cloth(corners, { now: out[0] }) }
      yield { say: `With ${n - 3} cuts all ${n - 2} triangles are there. Another way to cut would be as good.`, cloth: cloth(corners, { out }) }
    },
  },
  hidden: [
    { name: 'Nothing to cut', in: { corners: [[-1000000, 1000000], [1000000, 1000000], [0, -1000000]] }, breaks: 'Cutting before looking, and products beyond 32 bits. Three corners are a triangle already, here given with the clock.', catches: ['Expects the corners against the clock'] },
    { name: 'An arrowhead', in: { corners: [[0, 0], [9, 4], [0, 8], [3, 4]] }, breaks: 'Starting a fan at the first corner. The only right cut goes from the tip to the dent.', catches: ['Cuts a fan from the first corner'] },
    { name: 'No dents, with the clock', in: { corners: [[0, 0], [-2, 4], [1, 8], [6, 9], [9, 3], [5, -1]] }, breaks: 'Taking each corner for a dent. Nothing is wrong with this shape, it only goes round the other way.', catches: ['Expects the corners against the clock'] },
    { name: 'Corners in the middle of sides', in: { corners: [[4, 0], [6, 2], [9, 0], [9, 5], [9, 8], [1, 8], [0, 8]] }, breaks: 'Not looking at (9, 5) and (1, 8), because they are no dents. If a cut runs along them, they are left without any triangle.', catches: ['Looks at real dents only', 'Forgets corners exactly on the cut'] },
    { name: 'A dent exactly on the cut', in: { corners: [[1, 0], [2, 1], [4, 1], [7, 2], [3, 2], [2, 3], [8, 3], [9, 6], [12, 1]] }, breaks: 'Asking only for corners strictly inside. Here some dents lie on the line between the neighbours of another corner.', catches: ['Forgets corners exactly on the cut'] },
    { name: 'A winding path', in: { corners: [[0, 0], [12, 0], [12, 10], [3, 10], [3, 5], [7, 5], [7, 7], [5, 7], [5, 8], [10, 8], [10, 2], [0, 2]] }, breaks: 'Taking each corner that is not a dent. Most triangles here would cover the gap between two turns of the path.', catches: ['Takes each corner that is not a dent'] },
    { name: 'A saw', in: { corners: [[0, 0], [16, 0], [16, 5], [13, 2], [12, 6], [9, 2], [8, 5], [5, 1], [4, 6], [1, 2], [0, 5]] }, breaks: 'Many ears next to many dents. After the first round the neighbours have changed, and some ears are none any more.', catches: ['Cuts all ears of a round at once'] },
    { name: 'A ragged edge', in: { corners: [[6, 2], [2, 0], [1, 0], [2, 7], [4, 4], [5, 6], [6, 5], [6, 6], [9, 7], [8, 3]] }, breaks: 'The same with the clock, and with tips that stand close to each other.', catches: ['Cuts all ears of a round at once', 'Takes each corner that is not a dent'] },
    { name: 'One corner inside each of four sides', in: { corners: [[7, 2], [10, 0], [5, 0], [0, 0], [0, 5], [0, 10], [2, 7], [4, 4]] }, breaks: 'Cutting off a flat corner. Its triangle has no area, and nothing else lies on its line here to forbid it.', catches: ['Takes flat corners for ears'] },
    { name: 'All traps in one shape', in: { corners: [[5, 3], [9, 3], [2, 0], [1, 1], [2, 7], [5, 6], [8, 5], [4, 3]] }, breaks: 'Each of the usual shortcuts. Flat corners, dents and ears are side by side here, so it hardly matters where you begin.', catches: ['Cuts a fan from the first corner', 'Takes each corner that is not a dent', 'Expects the corners against the clock', 'Looks at real dents only', 'Forgets corners exactly on the cut', 'Cuts all ears of a round at once', 'Takes flat corners for ears'] },
    { name: 'Forty corners', size: 40, make: (r, n) => ({ corners: turned(r, star(r, n)) }), breaks: 'Long tips and deep dents in any order.', catches: ['Cuts a fan from the first corner'] },
    { name: 'Largest size, two bows', size: 2000, make: (r, n) => ({ corners: bow(n) }), breaks: 'Searching for an ear from the start after each cut. Here only the two tips have one, a thousand corners away.', catches: ['ear-after-ear: cpp, js, python'], near: ['ear-after-ear: java'] },
    { name: 'Largest size, a star', size: 2000, make: (r, n) => ({ corners: turned(r, star(r, n)) }), breaks: 'Hundreds of dents, and triangles that are long and very thin.', catches: ['Cuts a fan from the first corner'] },
    { name: 'Largest size, corners all along a square', size: 2000, make: (r, n) => ({ corners: turned(r, seam(n)) }), breaks: 'Ignoring corners on a straight side. Only four corners of this square can be ears at the beginning.', catches: ['Looks at real dents only', 'Forgets corners exactly on the cut'] },
    { name: 'Largest size, a comb', size: 2000, make: (r, n) => ({ corners: turned(r, comb(r, n)) }), breaks: 'A thousand teeth side by side, each of them narrow and high.', catches: ['Takes each corner that is not a dent'] },
  ],
  random(r, n) {
    if (n) return { corners: turned(r, star(r, Math.max(3, Math.min(2000, n)))) }
    for (;;) {
      const k = r.int(3, 8), high = r.pick([4, 8, 12]), p = range(0, k).map(() => [r.int(0, high), r.int(0, high)])
      for (let t = 0; t < 40; t++) {
        if (simple(p)) return { corners: p }
        const [i, j] = [r.int(0, k - 1), r.int(0, k - 1)].sort((a, b) => a - b)
        p.splice(i, j - i + 1, ...p.slice(i, j + 1).reverse())
      }
    }
  },
  worst: (n) => ({ corners: bow(Math.max(6, n)) }),

  approaches: [
    {
      id: 'ear-after-ear',
      name: 'Look for an ear, cut it off, begin again',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n − 3 cuts. Before each one up to n corners are tried, and each of them may have to look at all n others. Many shapes are much quicker, but two bows close to each other need all of it.',
      idea: [
        'An ear is a corner whose triangle with its two neighbours lies inside the cloth. Cutting it off gives one triangle and a piece with one corner less.',
        'First find out the direction: add up the signed areas, and if the sum is below 0, go through the corners from back to front. After that a corner with a turn to the left is no dent.',
        'Such a corner is an ear if no other corner lies in its triangle, and also none on its border. Then no side can run through the triangle either, because it would have to end somewhere.',
        'Cut off the first ear you find, take its corner out of the list, and start the search again. With three corners left the rest is the last triangle.',
      ],
      right: 'Every shape with more than three corners has two ears, so the search always finds one. Here is why: cut the shape in any right way. At least two triangles are at the edge, with two sides of the shape, and each of them is an ear. Cutting off an ear leaves a shape of the same kind.',
      use: 'For shapes with up to some hundred corners. It is the easiest one to get right.',
      views: { cloth: CLOTH },
      *steps({ corners }) {
        const out = []
        let rest = walk(corners)
        yield { at: 'order', say: `Adding up gives ${Math.abs(twice(corners))} as twice the area${twice(corners) > 0 ? ', and the sign says: against the clock' : ', but the sign is minus: with the clock. So go from back to front'}.`, vars: {}, cloth: cloth(corners) }
        while (rest.length > 3) {
          const m = rest.length, tried = []
          let k = 0
          for (; ; k++) {
            const a = rest.at(k - 1), v = rest[k], c = rest[(k + 1) % m]
            if (turn(corners[a], corners[v], corners[c]) <= 0) { tried.push(v); continue }
            if (!rest.some((p) => p !== a && p !== v && p !== c && inside(corners, a, v, c, p))) break
            tried.push(v)
          }
          const now = [rest.at(k - 1), rest[k], rest[(k + 1) % m]]
          rest = rest.filter((v) => v !== now[1])
          yield { at: ['try', 'cut'], say: `${tried.length ? `No ${tried.length === 1 ? 'ear' : 'ears'} at ${list(tried.map((i) => name(corners[i])))}. ` : ''}The corner ${name(corners[now[1]])} is an ear. Cut it off.`, vars: {}, cloth: cloth(corners, { out, now, tone: { bad: tried, good: [now[1]], gone: out.map((t) => t[1]) } }) }
          out.push(now)
        }
        out.push(rest)
        yield { at: 'last', say: `The last three corners are a triangle. Together there are ${out.length}.`, vars: {}, cloth: cloth(corners, { out, now: rest }) }
        return out
      },
      code: {
        python: `
def cut_cloth(corners):
    def turn(a, b, c):                   # above 0 if c is on the left of the way from a to b
        (x, y), (u, v), (p, q) = corners[a], corners[b], corners[c]
        return (u - x) * (q - y) - (v - y) * (p - x)

    def is_ear(a, v, c):
        if turn(a, v, c) <= 0:
            return False                 # a dent, or no corner at all
        for p in rest:
            if turn(c, a, p) >= 0 and turn(a, v, p) >= 0 and turn(v, c, p) >= 0:
                if p not in (a, v, c):
                    return False
        return True

    rest, out = list(range(len(corners))), []
    if sum(turn(0, i - 1, i) for i in range(1, len(corners))) < 0:                 #@ order
        rest.reverse()
    while len(rest) > 3:
        k = 0
        while not is_ear(rest[k - 1], rest[k], rest[(k + 1) % len(rest)]):         #@ try
            k += 1
        out.append([rest[k - 1], rest[k], rest[(k + 1) % len(rest)]])              #@ cut
        rest.pop(k)                                          #@ cut
    return out + [rest]                                      #@ last
`,
        js: `
function cutCloth(corners) {
  function turn(a, b, c) {               // above 0 if c is on the left of the way from a to b
    const p = corners[a], q = corners[b], r = corners[c];
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  }
  function isEar(a, v, c) {
    if (turn(a, v, c) <= 0) return false;                    // a dent, or no corner at all
    for (const p of rest) {
      if (turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) {
        if (p !== a && p !== v && p !== c) return false;
      }
    }
    return true;
  }

  const rest = corners.map((_, i) => i), out = [];
  let area = 0;
  for (let i = 1; i < corners.length; i++) area += turn(0, i - 1, i);              //@ order
  if (area < 0) rest.reverse();
  while (rest.length > 3) {
    let k = 0;
    while (!isEar(rest.at(k - 1), rest[k], rest[(k + 1) % rest.length])) k++;      //@ try
    out.push([rest.at(k - 1), rest[k], rest[(k + 1) % rest.length]]);              //@ cut
    rest.splice(k, 1);                                       //@ cut
  }
  return [...out, rest];                                     //@ last
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

class Solution {
  static int[][] at;
  static List<Integer> rest;

  static long turn(int a, int b, int c) {                    // above 0: c is left of a to b
    long x = at[a][0], y = at[a][1];
    return (at[b][0] - x) * (at[c][1] - y) - (at[b][1] - y) * (at[c][0] - x);
  }

  static boolean isEar(int a, int v, int c) {
    if (turn(a, v, c) <= 0) return false;                    // a dent, or no corner at all
    for (int p : rest) {
      if (turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) {
        if (p != a && p != v && p != c) return false;
      }
    }
    return true;
  }

  static int[] three(int k) {
    int m = rest.size();
    return new int[] {rest.get((k + m - 1) % m), rest.get(k), rest.get((k + 1) % m)};
  }

  static int[][] cutCloth(int[][] corners) {
    at = corners;
    rest = new ArrayList<>();
    List<int[]> out = new ArrayList<>();
    long area = 0;
    for (int i = 0; i < at.length; i++) {
      rest.add(i);
      if (i > 0) area += turn(0, i - 1, i);                  //@ order
    }
    if (area < 0) Collections.reverse(rest);
    while (rest.size() > 3) {
      int k = 0;
      int[] t = three(k);
      while (!isEar(t[0], t[1], t[2])) t = three(++k);       //@ try
      out.add(t);                                            //@ cut
      rest.remove(k);                                        //@ cut
    }
    out.add(three(1));                                       //@ last
    return out.toArray(new int[0][]);                        //@ last
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<vector<int>> at;
vector<int> rest;

long long turn(int a, int b, int c) {                        // above 0: c is left of a to b
  long long x = at[a][0], y = at[a][1];
  return (at[b][0] - x) * (at[c][1] - y) - (at[b][1] - y) * (at[c][0] - x);
}

bool isEar(int a, int v, int c) {
  if (turn(a, v, c) <= 0) return false;                      // a dent, or no corner at all
  for (int p : rest) {
    if (turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) {
      if (p != a && p != v && p != c) return false;
    }
  }
  return true;
}

vector<int> three(int k) {
  int m = rest.size();
  return {rest[(k + m - 1) % m], rest[k], rest[(k + 1) % m]};
}

vector<vector<int>> cutCloth(const vector<vector<int>>& corners) {
  at = corners;
  rest.resize(at.size());
  iota(rest.begin(), rest.end(), 0);
  long long area = 0;
  for (size_t i = 1; i < at.size(); i++) area += turn(0, i - 1, i);                //@ order
  if (area < 0) reverse(rest.begin(), rest.end());
  vector<vector<int>> out;
  while (rest.size() > 3) {
    int k = 0;
    auto t = three(k);
    while (!isEar(t[0], t[1], t[2])) t = three(++k);         //@ try
    out.push_back(t);                                        //@ cut
    rest.erase(rest.begin() + k);                            //@ cut
  }
  out.push_back(three(1));                                   //@ last
  return out;                                                //@ last
}
`,
      },
    },
    {
      id: 'split-along-an-inner-line',
      name: 'Split along a line inside, both parts again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n − 3 splits, and each one goes through the corners of its piece a few times. If the splits are even, it is n · log n, but with two close bows only one triangle comes off each time.',
      idea: [
        'The corner farthest to the left is never a dent. Take it with its two neighbours. If no other corner lies in this triangle, cut it off.',
        'Otherwise take the corner in the triangle that is farthest from the line between the two neighbours. The way to it from the left corner is free, so cut along there.',
        'That gives two smaller pieces, which both have the two ends of the cut as corners. Put them on a stack and do the same with each, until only triangles are left.',
      ],
      right: 'Move the line between the two neighbours towards the left corner. The last corner it meets is the chosen one. In the small triangle beyond it there is no corner, so no side can pass between it and the left corner, and the cut stays inside. Each piece has fewer corners, so it ends.',
      use: 'When you want large pieces first, for example to share the work. It needs no linked list and no marks for dents.',
      views: { cloth: CLOTH, todo: { type: 'row', label: 'pieces on the stack, by number of corners' } },
      *steps({ corners }) {
        const out = [], todo = [walk(corners)], stack = (tone = {}) => ({ cells: todo.map((p) => p.length), tone })
        yield { at: 'order', say: 'At the beginning there is one piece, the whole cloth, with its corners against the clock.', vars: {}, cloth: cloth(corners), todo: stack() }
        while (todo.length) {
          let part = todo.pop()
          const k = part.reduce((b, v, i) => (corners[v][0] - corners[part[b]][0] || corners[v][1] - corners[part[b]][1]) < 0 ? i : b, 0)
          part = [...part.slice(k), ...part.slice(0, k)]
          const u = part.at(-1), v = part[0], w = part[1], held = range(2, part.length - 1).filter((i) => inside(corners, u, v, w, part[i])), others = range(0, corners.length).filter((i) => !part.includes(i))
          if (held.length) {
            const i = held.reduce((a, b) => (turn(corners[w], corners[u], corners[part[b]]) > turn(corners[w], corners[u], corners[part[a]]) ? b : a))
            todo.push(part.slice(0, i + 1), [...part.slice(i), v])
            yield { at: ['left', 'split'], say: `${name(corners[v])} is farthest left. ${held.length === 1 ? `${name(corners[part[i]])} lies` : `${held.length} corners lie`} in its triangle${held.length === 1 ? '' : `, ${name(corners[part[i]])} is the farthest from the line opposite`}. Cut from corner to corner there.`, vars: {}, cloth: cloth(corners, { out, now: [u, v, w], look: 'pair', line: [v, part[i]], tone: { now: [v], good: [part[i]], gone: others } }), todo: stack() }
          } else {
            const last = part.length === 3
            yield { at: ['left', 'free', ...(last ? [] : ['rest'])], say: last ? `This piece is a triangle already: ${list([u, v, w].map((i) => name(corners[i])))}.` : `${name(corners[v])} is farthest left and its triangle is free. Cut it off, ${part.length - 1} corners remain.`, vars: {}, cloth: cloth(corners, { out, now: [u, v, w], tone: { now: [v], gone: others } }), todo: (last || todo.push(part.slice(1)), stack()) }
            out.push([u, v, w])
          }
        }
        yield { at: 'done', say: `The stack is empty. There are ${out.length} triangles.`, vars: {}, cloth: cloth(corners, { out }), todo: stack() }
        return out
      },
      code: {
        python: `
def cut_cloth(corners):
    def turn(a, b, c):                   # above 0 if c is on the left of the way from a to b
        (x, y), (u, v), (p, q) = corners[a], corners[b], corners[c]
        return (u - x) * (q - y) - (v - y) * (p - x)

    order = list(range(len(corners)))                        #@ order
    if sum(turn(0, i - 1, i) for i in range(1, len(corners))) < 0:
        order.reverse()
    todo, out = [order], []
    while todo:
        part = todo.pop()
        k = part.index(min(part, key=lambda i: corners[i]))  #@ left
        part = part[k:] + part[:k]                           #@ left
        u, v, w = part[-1], part[0], part[1]
        far, best = -1, -1
        for i in range(2, len(part) - 1):
            p = part[i]
            height = turn(w, u, p)
            if height > best and turn(u, v, p) >= 0 and turn(v, w, p) >= 0:
                far, best = i, height
        if far > 0:
            todo += [part[:far + 1], part[far:] + [v]]       #@ split
        else:
            out.append([u, v, w])                            #@ free
            if len(part) > 3:
                todo.append(part[1:])                        #@ rest
    return out                                               #@ done
`,
        js: `
function cutCloth(corners) {
  function turn(a, b, c) {               // above 0 if c is on the left of the way from a to b
    const p = corners[a], q = corners[b], r = corners[c];
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  }
  const before = (a, b) => corners[a][0] - corners[b][0] || corners[a][1] - corners[b][1];

  const order = corners.map((_, i) => i), out = [];          //@ order
  let area = 0;
  for (let i = 1; i < corners.length; i++) area += turn(0, i - 1, i);
  if (area < 0) order.reverse();
  const todo = [order];
  while (todo.length) {
    let part = todo.pop(), k = 0;
    for (let i = 1; i < part.length; i++) if (before(part[i], part[k]) < 0) k = i; //@ left
    part = part.slice(k).concat(part.slice(0, k));           //@ left
    const u = part.at(-1), v = part[0], w = part[1];
    let far = -1, best = -1;
    for (let i = 2; i < part.length - 1; i++) {
      const p = part[i], height = turn(w, u, p);
      if (height > best && turn(u, v, p) >= 0 && turn(v, w, p) >= 0) {
        far = i;
        best = height;
      }
    }
    if (far > 0) {
      todo.push(part.slice(0, far + 1), [...part.slice(far), v]);                  //@ split
    } else {
      out.push([u, v, w]);                                   //@ free
      if (part.length > 3) todo.push(part.slice(1));         //@ rest
    }
  }
  return out;                                                //@ done
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.List;

class Solution {
  static int[][] at;

  static long turn(int a, int b, int c) {                    // above 0: c is left of a to b
    long x = at[a][0], y = at[a][1];
    return (at[b][0] - x) * (at[c][1] - y) - (at[b][1] - y) * (at[c][0] - x);
  }

  static int[][] cutCloth(int[][] corners) {
    at = corners;
    List<Integer> order = new ArrayList<>();
    long area = 0;
    for (int i = 0; i < at.length; i++) {
      order.add(i);                                          //@ order
      if (i > 0) area += turn(0, i - 1, i);
    }
    if (area < 0) Collections.reverse(order);
    Deque<List<Integer>> todo = new ArrayDeque<>();
    todo.push(order);
    List<int[]> out = new ArrayList<>();
    while (!todo.isEmpty()) {
      List<Integer> part = todo.pop();
      int first = Collections.min(part, (a, b) -> at[a][0] != at[b][0]             //@ left
          ? Integer.compare(at[a][0], at[b][0]) : Integer.compare(at[a][1], at[b][1]));
      Collections.rotate(part, -part.indexOf(first));        //@ left
      int m = part.size(), u = part.get(m - 1), v = part.get(0), w = part.get(1), far = -1;
      long best = -1;
      for (int i = 2; i < m - 1; i++) {
        int p = part.get(i);
        long height = turn(w, u, p);
        if (height > best && turn(u, v, p) >= 0 && turn(v, w, p) >= 0) {
          far = i;
          best = height;
        }
      }
      if (far > 0) {
        List<Integer> other = new ArrayList<>(part.subList(far, m));
        other.add(v);
        todo.push(new ArrayList<>(part.subList(0, far + 1)));                      //@ split
        todo.push(other);                                    //@ split
      } else {
        out.add(new int[] {u, v, w});                        //@ free
        if (m > 3) todo.push(new ArrayList<>(part.subList(1, m)));                 //@ rest
      }
    }
    return out.toArray(new int[0][]);                        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<vector<int>> at;

long long turn(int a, int b, int c) {                        // above 0: c is left of a to b
  long long x = at[a][0], y = at[a][1];
  return (at[b][0] - x) * (at[c][1] - y) - (at[b][1] - y) * (at[c][0] - x);
}

vector<vector<int>> cutCloth(const vector<vector<int>>& corners) {
  at = corners;
  vector<int> order(at.size());
  iota(order.begin(), order.end(), 0);                       //@ order
  long long area = 0;
  for (size_t i = 1; i < at.size(); i++) area += turn(0, i - 1, i);
  if (area < 0) reverse(order.begin(), order.end());
  vector<vector<int>> todo = {order}, out;
  while (!todo.empty()) {
    vector<int> part = todo.back();
    todo.pop_back();
    auto first = min_element(part.begin(), part.end(),       //@ left
                             [](int a, int b) { return at[a] < at[b]; });
    rotate(part.begin(), first, part.end());                 //@ left
    int m = part.size(), u = part[m - 1], v = part[0], w = part[1], far = -1;
    long long best = -1;
    for (int i = 2; i < m - 1; i++) {
      int p = part[i];
      long long height = turn(w, u, p);
      if (height > best && turn(u, v, p) >= 0 && turn(v, w, p) >= 0) {
        far = i;
        best = height;
      }
    }
    if (far > 0) {
      vector<int> other(part.begin() + far, part.end());
      other.push_back(v);
      todo.push_back({part.begin(), part.begin() + far + 1});                      //@ split
      todo.push_back(other);                                 //@ split
    } else {
      out.push_back({u, v, w});                              //@ free
      if (m > 3) todo.push_back({part.begin() + 1, part.end()});                   //@ rest
    }
  }
  return out;                                                //@ done
}
`,
      },
    },
    {
      id: 'ears-in-a-linked-list',
      name: 'Keep the ears, look again at two neighbours',
      time: 'O(n²)', space: 'O(n)',
      cost: 'At the beginning each corner looks at all dents once. After that each of the n − 3 cuts asks for two corners only. With d dents the time is n · d, so a shape with few dents is nearly free.',
      idea: [
        'Cutting off an ear changes the triangle of two corners only, its neighbours. Any other triangle stays as it is, and if it was free before, it is free now.',
        'So find all ears once and put them on a stack. Keep the corners in a linked list, with the corner before and the corner after each. After a cut join the two neighbours and ask for both anew.',
        'The question “is it free?” can be shorter, too. If any corner lies in the triangle, a dent does as well. So only the dents have to be looked at. Corners on a straight side belong to them, because they can lie on the cut.',
        'A dent can become flat and then an ordinary corner when its neighbours go. It never goes the other way round.',
      ],
      right: 'The marks are right at the beginning. A cut changes the neighbours of two corners, and both are asked again, so they are right after it. Since there is always an ear while corners are left, the stack never runs out too early.',
      use: 'The usual way in drawing programs and games, where shapes have to become triangles before a graphics card can fill them.',
      views: { cloth: CLOTH, ring: { type: 'row', label: 'corners left by number, ears and dents marked' } },
      *steps({ corners }) {
        const order = walk(corners), n = corners.length, before = [], after = [], out = []
        order.forEach((v, k) => { before[v] = order.at(k - 1); after[v] = order[(k + 1) % n] })
        const flat = (v) => turn(corners[before[v]], corners[v], corners[after[v]]), dents = new Set(order.filter((v) => flat(v) <= 0))
        const isEar = (v) => !dents.has(v) && ![...dents].some((p) => p !== before[v] && p !== after[v] && inside(corners, before[v], v, after[v], p))
        let left = [...order].sort((a, b) => a - b)
        const ear = range(0, n).map(() => false)
        const ring = (now = []) => ({ cells: left, tone: { good: left.flatMap((v, k) => (ear[v] ? [k] : [])), bad: left.flatMap((v, k) => (dents.has(v) ? [k] : [])), now: now.map((v) => left.indexOf(v)).filter((k) => k >= 0) } })
        const marks = () => ({ good: left.filter((v) => ear[v]), bad: left.filter((v) => dents.has(v)), gone: range(0, n).filter((v) => !left.includes(v)) })
        yield { at: 'dents', say: dents.size ? `Dents and corners on a straight side: ${list([...dents].map((i) => name(corners[i])))}. Only these can be in the way.` : 'There is no dent, so nothing can be in the way.', vars: {}, cloth: cloth(corners, { tone: marks() }), ring: ring() }
        for (let i = 0; i < n; i++) ear[i] = isEar(i)
        const ready = left.filter((v) => ear[v])
        yield { at: 'ears', say: `Ask for each corner. ${ready.length === 1 ? 'One ear' : `${ready.length} ears`}: ${list(ready.map((i) => name(corners[i])))}.`, vars: {}, cloth: cloth(corners, { tone: marks() }), ring: ring() }
        while (out.length < n - 2) {
          const v = ready.pop()
          if (!ear[v]) continue
          const a = before[v], c = after[v], had = [a, c].filter((p) => dents.has(p))
          ear[v] = false; after[a] = c; before[c] = a; left = left.filter((p) => p !== v)
          for (const p of [a, c]) if (flat(p) > 0) dents.delete(p)
          for (const p of [a, c]) { ear[p] = left.length > 2 && isEar(p); if (ear[p]) ready.push(p) }
          const fresh = had.filter((p) => !dents.has(p)), both = [a, c].filter((p) => ear[p]), tail = left.length < 3 ? 'That was the last triangle.' : `${fresh.length ? `${list(fresh.map((i) => name(corners[i])))} ${fresh.length === 1 ? 'is no dent' : 'are no dents'} any more. ` : ''}${both.length === 2 ? 'Both neighbours are ears.' : both.length ? `Of its neighbours only ${name(corners[both[0]])} is an ear.` : 'None of its neighbours is an ear.'}`
          yield { at: left.length < 3 ? 'cut' : ['cut', ...(fresh.length ? ['dents'] : []), 'again'], say: `Cut off ${name(corners[v])}. ${tail}`, vars: {}, cloth: cloth(corners, { out, now: [a, v, c], tone: left.length < 3 ? {} : marks() }), ring: left.length < 3 ? { cells: [] } : ring([a, c].filter((p) => !ear[p] && !dents.has(p))) }
          out.push([a, v, c])
        }
        yield { at: 'done', say: `All ${out.length} triangles are there.`, vars: {}, cloth: cloth(corners, { out }), ring: { cells: [] } }
        return out
      },
      code: {
        python: `
def cut_cloth(corners):
    n = len(corners)
    before, after = [(i - 1) % n for i in range(n)], [(i + 1) % n for i in range(n)]

    def turn(a, b, c):                   # above 0 if c is on the left of the way from a to b
        (x, y), (u, v), (p, q) = corners[a], corners[b], corners[c]
        return (u - x) * (q - y) - (v - y) * (p - x)

    if sum(turn(0, i - 1, i) for i in range(1, n)) < 0:
        before, after = after, before    # now it goes against the clock
    dents = {i for i in range(n) if turn(before[i], i, after[i]) <= 0}             #@ dents

    def is_ear(v):
        a, c = before[v], after[v]
        if v in dents:
            return False
        for p in dents:
            if turn(c, a, p) >= 0 and turn(a, v, p) >= 0 and turn(v, c, p) >= 0:
                if p != a and p != c:
                    return False
        return True

    ear = [is_ear(i) for i in range(n)]                      #@ ears
    ready, out = [i for i in range(n) if ear[i]], []
    while len(out) < n - 2:
        v = ready.pop()
        if not ear[v]:
            continue
        a, c = before[v], after[v]
        out.append([a, v, c])                                #@ cut
        ear[v], after[a], before[c] = False, c, a            #@ cut
        for p in (a, c):
            if turn(before[p], p, after[p]) > 0:
                dents.discard(p)                             #@ dents
        for p in (a, c):
            ear[p] = is_ear(p)                               #@ again
            if ear[p]:
                ready.append(p)
    return out                                               #@ done
`,
        js: `
function cutCloth(corners) {
  const n = corners.length;
  let before = corners.map((_, i) => (i || n) - 1);
  let after = corners.map((_, i) => (i + 1) % n);

  function turn(a, b, c) {               // above 0 if c is on the left of the way from a to b
    const p = corners[a], q = corners[b], r = corners[c];
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  }

  let area = 0;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  if (area < 0) [before, after] = [after, before];           // now it goes against the clock
  const dents = new Set();
  for (let i = 0; i < n; i++) if (turn(before[i], i, after[i]) <= 0) dents.add(i); //@ dents

  function isEar(v) {
    const a = before[v], c = after[v];
    if (dents.has(v)) return false;
    for (const p of dents) {
      if (turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) {
        if (p !== a && p !== c) return false;
      }
    }
    return true;
  }

  const ear = corners.map((_, i) => isEar(i));               //@ ears
  const ready = corners.map((_, i) => i).filter((i) => ear[i]), out = [];
  while (out.length < n - 2) {
    const v = ready.pop(), a = before[v], c = after[v];
    if (!ear[v]) continue;
    out.push([a, v, c]);                                     //@ cut
    ear[v] = false;
    after[a] = c;                                            //@ cut
    before[c] = a;                                           //@ cut
    for (const p of [a, c]) {
      if (turn(before[p], p, after[p]) > 0) dents.delete(p); //@ dents
    }
    for (const p of [a, c]) {
      ear[p] = isEar(p);                                     //@ again
      if (ear[p]) ready.push(p);
    }
  }
  return out;                                                //@ done
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

class Solution {
  static int[][] at;
  static int[] before, after;
  static List<Integer> dents;

  static long turn(int a, int b, int c) {                    // above 0: c is left of a to b
    long x = at[a][0], y = at[a][1];
    return (at[b][0] - x) * (at[c][1] - y) - (at[b][1] - y) * (at[c][0] - x);
  }

  static boolean isEar(int v) {
    int a = before[v], c = after[v];
    if (turn(a, v, c) <= 0) return false;
    for (int p : dents) {
      if (turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) {
        if (p != a && p != c) return false;
      }
    }
    return true;
  }

  static int[][] cutCloth(int[][] corners) {
    int n = corners.length;
    at = corners;
    before = new int[n];
    after = new int[n];
    dents = new ArrayList<>();
    long area = 0;
    for (int i = 1; i < n; i++) area += turn(0, i - 1, i);
    int way = area > 0 ? 1 : n - 1;                          // always against the clock
    for (int i = 0; i < n; i++) {
      after[i] = (i + way) % n;
      before[i] = (i + n - way) % n;
      if (turn(before[i], i, after[i]) <= 0) dents.add(i);   //@ dents
    }
    boolean[] ear = new boolean[n];
    Deque<Integer> ready = new ArrayDeque<>();
    for (int i = 0; i < n; i++) {
      ear[i] = isEar(i);                                     //@ ears
      if (ear[i]) ready.push(i);
    }
    List<int[]> out = new ArrayList<>();
    while (out.size() < n - 2) {
      int v = ready.pop(), a = before[v], c = after[v];
      if (!ear[v]) continue;
      out.add(new int[] {a, v, c});                          //@ cut
      ear[v] = false;
      after[a] = c;                                          //@ cut
      before[c] = a;                                         //@ cut
      for (int p : new int[] {a, c}) {
        if (turn(before[p], p, after[p]) > 0) dents.remove(Integer.valueOf(p));    //@ dents
      }
      for (int p : new int[] {a, c}) {
        ear[p] = isEar(p);                                   //@ again
        if (ear[p]) ready.push(p);
      }
    }
    return out.toArray(new int[0][]);                        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> at;
vector<int> before, after, dents;

long long turn(int a, int b, int c) {                        // above 0: c is left of a to b
  long long x = at[a][0], y = at[a][1];
  return (at[b][0] - x) * (at[c][1] - y) - (at[b][1] - y) * (at[c][0] - x);
}

bool isEar(int v) {
  int a = before[v], c = after[v];
  if (turn(a, v, c) <= 0) return false;
  for (int p : dents) {
    if (turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) {
      if (p != a && p != c) return false;
    }
  }
  return true;
}

vector<vector<int>> cutCloth(const vector<vector<int>>& corners) {
  int n = corners.size();
  at = corners;
  before.assign(n, 0);
  after.assign(n, 0);
  dents.clear();
  long long area = 0;
  for (int i = 1; i < n; i++) area += turn(0, i - 1, i);
  int way = area > 0 ? 1 : n - 1;                            // always against the clock
  for (int i = 0; i < n; i++) {
    after[i] = (i + way) % n;
    before[i] = (i + n - way) % n;
    if (turn(before[i], i, after[i]) <= 0) dents.push_back(i);                     //@ dents
  }
  vector<char> ear(n);
  vector<int> ready;
  for (int i = 0; i < n; i++) {
    ear[i] = isEar(i);                                       //@ ears
    if (ear[i]) ready.push_back(i);
  }
  vector<vector<int>> out;
  while ((int)out.size() < n - 2) {
    int v = ready.back(), a = before[v], c = after[v];
    ready.pop_back();
    if (!ear[v]) continue;
    out.push_back({a, v, c});                                //@ cut
    ear[v] = false;
    after[a] = c;                                            //@ cut
    before[c] = a;                                           //@ cut
    for (int p : {a, c}) {
      if (turn(before[p], p, after[p]) > 0) {
        dents.erase(remove(dents.begin(), dents.end(), p), dents.end());           //@ dents
      }
    }
    for (int p : {a, c}) {
      ear[p] = isEar(p);                                     //@ again
      if (ear[p]) ready.push_back(p);
    }
  }
  return out;                                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts a fan from the first corner',
      js: `
function cutCloth(corners) {
  return corners.slice(2).map((_, i) => [0, i + 1, i + 2]);
}
`,
    },
    { name: 'Takes each corner that is not a dent', js: `
function cutCloth(corners) {
  const n = corners.length, turn = (a, b, c) => { const p = corners[a], q = corners[b], r = corners[c]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
  let before = corners.map((_, i) => (i + n - 1) % n), after = corners.map((_, i) => (i + 1) % n), area = 0, left = n;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  if (area < 0) [before, after] = [after, before];
  const dents = new Set(corners.map((_, i) => i).filter((i) => turn(before[i], i, after[i]) <= 0)), gone = Array(n).fill(false), out = [];
  const isEar = (v) => {
    const a = before[v], c = after[v];
    if (gone[v] || turn(a, v, c) <= 0) return false;
    return true;
  };
  let v = 0, misses = 0;
  while (left > 2 && misses <= n) {
    if (!isEar(v)) { v = after[v]; misses++; continue; }
    const a = before[v], c = after[v]; out.push([a, v, c]); gone[v] = true; left--; after[a] = c; before[c] = a; for (const p of [v, a, c]) if (p === v || turn(before[p], p, after[p]) > 0) dents.delete(p);
    v = c;
    misses = 0;
  }
  return out;
}
` },
    { name: 'Expects the corners against the clock', js: `
function cutCloth(corners) {
  const n = corners.length, turn = (a, b, c) => { const p = corners[a], q = corners[b], r = corners[c]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
  let before = corners.map((_, i) => (i + n - 1) % n), after = corners.map((_, i) => (i + 1) % n), area = 0, left = n;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  const dents = new Set(corners.map((_, i) => i).filter((i) => turn(before[i], i, after[i]) <= 0)), gone = Array(n).fill(false), out = [];
  const isEar = (v) => {
    const a = before[v], c = after[v];
    if (gone[v] || turn(a, v, c) <= 0) return false;
    for (const p of dents) if (p !== a && p !== c && turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) return false;
    return true;
  };
  let v = 0, misses = 0;
  while (left > 2 && misses <= n) {
    if (!isEar(v)) { v = after[v]; misses++; continue; }
    const a = before[v], c = after[v]; out.push([a, v, c]); gone[v] = true; left--; after[a] = c; before[c] = a; for (const p of [v, a, c]) if (p === v || turn(before[p], p, after[p]) > 0) dents.delete(p);
    v = c;
    misses = 0;
  }
  return out;
}
` },
    { name: 'Looks at real dents only', js: `
function cutCloth(corners) {
  const n = corners.length, turn = (a, b, c) => { const p = corners[a], q = corners[b], r = corners[c]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
  let before = corners.map((_, i) => (i + n - 1) % n), after = corners.map((_, i) => (i + 1) % n), area = 0, left = n;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  if (area < 0) [before, after] = [after, before];
  const dents = new Set(corners.map((_, i) => i).filter((i) => turn(before[i], i, after[i]) < 0)), gone = Array(n).fill(false), out = [];
  const isEar = (v) => {
    const a = before[v], c = after[v];
    if (gone[v] || turn(a, v, c) <= 0) return false;
    for (const p of dents) if (p !== a && p !== c && turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) return false;
    return true;
  };
  let v = 0, misses = 0;
  while (left > 2 && misses <= n) {
    if (!isEar(v)) { v = after[v]; misses++; continue; }
    const a = before[v], c = after[v]; out.push([a, v, c]); gone[v] = true; left--; after[a] = c; before[c] = a; for (const p of [v, a, c]) if (p === v || turn(before[p], p, after[p]) > 0) dents.delete(p);
    v = c;
    misses = 0;
  }
  return out;
}
` },
    { name: 'Takes flat corners for ears', js: `
function cutCloth(corners) {
  const n = corners.length, turn = (a, b, c) => { const p = corners[a], q = corners[b], r = corners[c]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
  let before = corners.map((_, i) => (i + n - 1) % n), after = corners.map((_, i) => (i + 1) % n), area = 0, left = n;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  if (area < 0) [before, after] = [after, before];
  const dents = new Set(corners.map((_, i) => i).filter((i) => turn(before[i], i, after[i]) <= 0)), gone = Array(n).fill(false), out = [];
  const isEar = (v) => {
    const a = before[v], c = after[v];
    if (gone[v] || turn(a, v, c) < 0) return false;
    for (const p of dents) if (p !== a && p !== v && p !== c && turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) return false;
    return true;
  };
  let v = 0, misses = 0;
  while (left > 2 && misses <= n) {
    if (!isEar(v)) { v = after[v]; misses++; continue; }
    const a = before[v], c = after[v]; out.push([a, v, c]); gone[v] = true; left--; after[a] = c; before[c] = a; for (const p of [v, a, c]) if (p === v || turn(before[p], p, after[p]) > 0) dents.delete(p);
    v = c;
    misses = 0;
  }
  return out;
}
` },
    { name: 'Forgets corners exactly on the cut', js: `
function cutCloth(corners) {
  const n = corners.length, turn = (a, b, c) => { const p = corners[a], q = corners[b], r = corners[c]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
  let before = corners.map((_, i) => (i + n - 1) % n), after = corners.map((_, i) => (i + 1) % n), area = 0, left = n;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  if (area < 0) [before, after] = [after, before];
  const dents = new Set(corners.map((_, i) => i).filter((i) => turn(before[i], i, after[i]) <= 0)), gone = Array(n).fill(false), out = [];
  const isEar = (v) => {
    const a = before[v], c = after[v];
    if (gone[v] || turn(a, v, c) <= 0) return false;
    for (const p of dents) if (p !== a && p !== c && turn(c, a, p) > 0 && turn(a, v, p) > 0 && turn(v, c, p) > 0) return false;
    return true;
  };
  let v = 0, misses = 0;
  while (left > 2 && misses <= n) {
    if (!isEar(v)) { v = after[v]; misses++; continue; }
    const a = before[v], c = after[v]; out.push([a, v, c]); gone[v] = true; left--; after[a] = c; before[c] = a; for (const p of [v, a, c]) if (p === v || turn(before[p], p, after[p]) > 0) dents.delete(p);
    v = c;
    misses = 0;
  }
  return out;
}
` },
    { name: 'Cuts all ears of a round at once', js: `
function cutCloth(corners) {
  const n = corners.length, turn = (a, b, c) => { const p = corners[a], q = corners[b], r = corners[c]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
  let before = corners.map((_, i) => (i + n - 1) % n), after = corners.map((_, i) => (i + 1) % n), area = 0, left = n;
  for (let i = 1; i < n; i++) area += turn(0, i - 1, i);
  if (area < 0) [before, after] = [after, before];
  const dents = new Set(corners.map((_, i) => i).filter((i) => turn(before[i], i, after[i]) <= 0)), gone = Array(n).fill(false), out = [];
  const isEar = (v) => {
    const a = before[v], c = after[v];
    if (gone[v] || turn(a, v, c) <= 0) return false;
    for (const p of dents) if (p !== a && p !== c && turn(c, a, p) >= 0 && turn(a, v, p) >= 0 && turn(v, c, p) >= 0) return false;
    return true;
  };
  while (left > 2) {
    const ready = corners.map((_, i) => i).filter(isEar);
    if (!ready.length) break;
    for (const v of ready) { if (left < 3) break; const a = before[v], c = after[v]; out.push([a, v, c]); gone[v] = true; left--; after[a] = c; before[c] = a; for (const p of [v, a, c]) if (p === v || turn(before[p], p, after[p]) > 0) dents.delete(p); }
  }
  return out;
}
` },
  ],
  mistakes: [
    { title: 'No dent is not enough', text: 'A corner can point outwards and still be no ear, because another part of the shape reaches into its triangle. So look at the other corners before you cut.', wrong: 'Takes each corner that is not a dent', shows: { corners: [[0, 0], [9, 0], [8, 7], [4, 2], [2, 8]] } },
    { title: 'Corners on the cut are in the way', text: 'If a corner lies exactly on the line of the cut, the cut runs into it. The rest would touch itself there, or lose its area. So “inside” has to mean inside or on the border.', wrong: 'Forgets corners exactly on the cut', shows: { corners: [[9, 1], [9, 7], [6, 4], [4, 8], [3, 1]] } },
    { title: 'Corners on a straight side count as dents', text: 'If you only look at dents to save time, take the flat corners with them. They can lie on the line of a cut just like a dent.', wrong: 'Looks at real dents only', shows: { corners: [[4, 7], [9, 1], [6, 1], [1, 1]] } },
    { title: 'A flat corner is no ear', text: 'For a corner in the middle of a straight side the turn is 0. If you only refuse turns below 0, you cut off a “triangle” on a single line. It has no area, and then the other triangles do not fit any more. So the turn has to be above 0.', wrong: 'Takes flat corners for ears', shows: { corners: [[5, 1], [1, 1], [4, 7], [9, 1]] } },
    { title: 'Two ears next to each other', text: 'If you cut off one ear, its neighbour gets another triangle. It may not be an ear any more. So ask for both neighbours again after every cut.', wrong: 'Cuts all ears of a round at once', shows: { corners: [[4, 0], [3, 4], [0, 4], [1, 1], [1, 0]] } },
  ],
  questions: [
    { q: 'Why are there always n − 2 triangles?', a: 'The angles of a shape with n corners add up to n − 2 times half a turn, with dents as well. Each triangle brings exactly one half turn, and each of its angles lies at a corner of the shape. So there is no other number.' },
    { q: 'Is there a faster way?', a: 'Yes. First cut the shape into pieces that only go up or only go down, with a sweep line, and then cut these with a stack. That takes O(n log n). There is even a way in O(n), but it is so hard that hardly anybody uses it.' },
    { q: 'What if the cloth has a hole?', a: 'Cut from a corner of the hole to a corner of the edge that it can see. Then hole and edge are one border, which runs along this cut twice. After that go on as usual, but allow two corners at the same place.' },
    { q: 'How do you avoid long thin triangles?', a: 'Cut first and repair afterwards: take two triangles with a common side, and change that side for the other diagonal of the four corners if the smallest angle gets larger. When no change helps any more, the cut is as even as it can be.' },
    { q: 'What are the triangles good for?', a: 'For one triangle nearly everything is easy. Area, centre of mass, a random place in the shape, filling it with colour, or what it shares with another shape: do it for each triangle and put the results together.' },
  ],
  related: ['area-of-a-polygon', 'has-a-polygon-a-dent', 'does-a-triangle-contain-a-point', 'which-way-round-is-a-polygon-drawn', 'is-a-point-inside-a-polygon', 'ground-that-two-fields-share'],
}
