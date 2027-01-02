const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
// Twice the area of the triangle a, b, c. Above 0 if c lies to the left of the way from a to b
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
// The numbers of the twigs on the fence, against the clock, no flat corners
function around(twigs) {
  const order = twigs.map((_, i) => i).sort((i, j) => twigs[i][0] - twigs[j][0] || twigs[i][1] - twigs[j][1])
  const half = (list) => {
    const out = []
    for (const i of list) { while (out.length > 1 && turn(twigs[out[out.length - 2]], twigs[out[out.length - 1]], twigs[i]) <= 0) out.pop(); out.push(i) }
    return out.slice(0, -1)
  }
  return [...half(order), ...half([...order].reverse())]
}
const common = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a) }
// At most n places that are all corners of the fence, as many as fit on whole numbers up to 5,000: the shortest steps, sorted by direction, one behind the other
function manyCorners(n) {
  const far = Math.min(29, Math.sqrt(n / 1.9) + 1), s = Math.floor(far), steps = []
  for (let x = -s; x <= s; x++) for (let y = -s; y <= s; y++) if (x * x + y * y <= far * far && common(x, y) === 1) steps.push([x, y])
  steps.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  let x = 0, y = 0
  const way = steps.map(([u, v]) => [(x += u), (y += v)]), low = [0, 1].map((k) => Math.min(...way.map((p) => p[k]))), high = [0, 1].map((k) => Math.max(...way.map((p) => p[k])))
  const grow = Math.max(1, Math.floor(10000 / Math.max(high[0] - low[0], high[1] - low[1], 1)))
  return way.map((p) => p.map((v, k) => (v - low[k]) * grow - Math.floor(((high[k] - low[k]) * grow) / 2))).slice(0, n)
}
const hedge = (twigs, { lines = [], tone = {}, shape } = {}) => ({ points: twigs, lines, tone, ...(shape ? { shape } : {}) })
const fence = (ring, look = 'kept') => (ring.length < 3 ? ring.slice(1).map((i) => [ring[0], i, look]) : ring.map((i, k) => [i, ring[(k + 1) % ring.length], look]))
const inner = (twigs, ring) => range(0, twigs.length).filter((i) => !ring.includes(i))
const HEDGE = { type: 'plane', label: 'twigs in the hedge' }

export default {
  rank: 30020,
  title: 'Largest triangle among the points',
  known: ['convex hull', 'rotating calipers'],
  also: ['maximum area triangle', 'biggest triangle from points', 'largest inscribed triangle', 'convex hull with two pointers'],
  level: 'hard',
  sections: ['two-pointers'],
  parts: { geometry: 'convex-hull-and-distances', 'two-pointers': 'ends-of-a-stretch' },
  tags: ['geometry', 'two pointers', 'sorting', 'stack'],
  topics: ['convex-hull'],
  about: 'Choose three of up to 5,000 points so that the triangle between them is as large as possible.',

  task: [
    'A spider looks at a hedge. The tips of the twigs are at the places `twigs`, each one `[x, y]`. It wants to stretch the outer thread of its web over three of them, and the web fills the triangle between them.',
    'Return **twice** the largest area such a triangle can have. Twice the area is always a whole number.',
    'Several tips can be at the same place. If all of them lie on one line, no triangle has an area, and the answer is `0`.',
  ],
  call: {
    name: 'largestWeb',
    takes: { twigs: { type: 'int[][]', label: 'Places of the tips', min: -5000, max: 5000, least: 3, upTo: 5000, wide: 2, most: 8 } },
    gives: 'int',
    valid({ twigs }) { if (twigs.some((p) => p.length !== 2)) return 'Every tip needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { twigs: [[4, 1], [12, 7], [0, 5], [6, 9], [0, 2], [12, 0], [10, 2]] }, out: 96, why: 'The triangle on (0, 2), (12, 0) and (6, 9) has an area of 48, and no other one is larger.' },
    { in: { twigs: [[5, -2], [1, 0], [-3, 2], [5, -2], [3, -1]] }, out: 0, why: 'All tips lie on one line, two of them at the same place. Whatever the spider chooses, the web has no area.' },
  ],
  limits: [
    { is: '3 to 5,000 tips', so: 'There are almost 21 billion ways to choose three of 5,000, but only 12.5 million ways to choose two.' },
    { is: 'x and y from -5,000 to 5,000', so: 'Twice the area is at most 100 million. And a fence on whole numbers this small has no more than about 1,600 corners.' },
  ],
  hints: [
    'Can a tip that lies in the middle of all others ever be a corner of the largest triangle? Which ones come into question at all?',
    'Hold two corners. Which third one gives the largest area, and how does the area change while you walk along the fence from the second corner to the first?',
    'Hold only the first corner and let the second one go on along the fence. In which direction does the best third corner move? Does it ever have to go back?',
  ],
  asks: {
    views: { hedge: HEDGE },
    *steps({ twigs }) {
      yield { say: 'A hedge with seven tips. The web needs three of them.', hedge: hedge(twigs) }
      yield { say: 'For example these three. Twice the area of this triangle is 48.', hedge: hedge(twigs, { shape: { of: [0, 1, 2], tone: 'pair' }, tone: { pair: [0, 1, 2] } }) }
      yield { say: 'The two tips that are farthest apart are (0, 2) and (12, 7). With the best third one they give 84.', hedge: hedge(twigs, { shape: { of: [4, 5, 1], tone: 'pair' }, lines: [[4, 1, 'now']], tone: { pair: [4, 5, 1] } }) }
      yield { say: 'But this is the largest triangle. Twice its area is 96.', hedge: hedge(twigs, { shape: { of: [4, 5, 3], tone: 'good' }, tone: { good: [4, 5, 3] } }) }
    },
  },
  hidden: [
    { name: 'All at one place', in: { twigs: [[-4, 7], [-4, 7], [-4, 7]] }, breaks: 'Code that takes for granted that two twigs lie apart. All of them lie on one spot, so no triangle covers any ground.' },
    { name: 'One beside the line', in: { twigs: [[0, 0], [2, 2], [5, 5], [1, 1], [2, 3], [4, 4]] }, breaks: 'Places on an edge of the fence. Five of the six stand in a row, and only the outer two of them belong to the best triangle.', catches: ['Leaves out the last corner of the fence'] },
    { name: 'One tip inside three others', in: { twigs: [[3, 2], [1, 7], [-2, -1], [8, 1]] }, breaks: 'A loop over the fence that ends too early. It has three corners, and every one of them is needed.', catches: ['Leaves out the last corner of the fence'] },
    { name: 'Farthest apart, and still not in it', in: { twigs: [[11, 4], [6, 8], [4, 0], [10, 0], [2, 1], [9, 7], [5, 5]] }, breaks: 'Starting with the longest side. The two tips that are farthest apart are not both corners of the best triangle.', catches: ['Starts with the two tips farthest apart', 'Takes the outermost tip of each direction'] },
    { name: 'Eight that mislead three helpers', in: { twigs: [[1369, -3025], [-3899, 1027], [3236, 1888], [-977, -3162], [836, 3005], [4254, -2234], [-3459, 1616], [3729, 1213]] }, breaks: 'Three helpers that walk round once, also when they go back and forth between two of them. From every start they end at 33,344,018 instead of 33,446,768.', catches: ['Walks round once with all three'] },
    { name: 'The same eight in a mirror', in: { twigs: [[-1369, -3025], [3899, 1027], [-3236, 1888], [977, -3162], [-836, 3005], [-4254, -2234], [3459, 1616], [-3729, 1213]] }, breaks: 'The same three helpers when they walk the other way round. The shape before this one lets them through then.' },
    { name: 'Eight on a slanted ring', in: { twigs: [[50, 2], [-37, -37], [-12, 24], [62, 26], [-14, -33], [62, 21], [47, 37], [-61, -18]] }, breaks: 'Once more the shortcut with three helpers, this time on a ring that leans to the right.', catches: ['Walks round once with all three'] },
    { name: 'The same tip twice on the fence', in: { twigs: [[0, 0], [9, -3], [9, -3], [14, 2], [14, 2], [12, 8], [12, 8], [3, 9]] }, breaks: 'A helper that stops when the next corner is no better. With two tips at one place the next one is equal, and the better one comes behind it.', catches: ['Stops at two tips in the same place'] },
    { name: 'Every tip twice', in: { twigs: [[-2, -5], [9, -3], [4, -2], [-4, 3], [1, -5], [-2, -5], [9, -3], [4, -2], [-4, 3], [1, -5]] }, breaks: 'Equal places again, now all around. Two corners at one place make a triangle without an area.', catches: ['Stops at two tips in the same place'] },
    { name: 'Nine on something flat', in: { twigs: [[8, 0], [-8, 1], [2, -4], [3, 4], [-8, -1], [7, -3], [-2, 4], [8, 1], [-5, -3]] }, breaks: 'Three helpers that only go on while it gets better and never go back. They end with 89 instead of 97.', catches: ['Walks round once with all three'] },
    { name: 'Sixty on something round', size: 60, make: (r, n) => ({ twigs: r.shuffle(range(0, n).map(() => { const w = r.int(0, 62831) / 10000; return [Math.round(4800 * Math.cos(w)), Math.round(3100 * Math.sin(w))] })) }), breaks: 'Corners in equal distances along the fence, or the two outermost ones. Here all tips are on the fence, close together in some places and far apart in others.', catches: ['Takes three corners in equal distances'] },
    { name: 'Largest size, as many corners as fit', size: 5000, make: (r, n) => { const ring = manyCorners(n); return { twigs: r.shuffle([...ring, ...range(ring.length, n).map(() => [r.int(-2500, 2500), r.int(-2500, 2500)])]) } }, breaks: 'Trying every third corner for every pair. This fence has about 1,600 corners, and they make 680 million triangles.', catches: ['every-three', 'fence-and-every-three: python'], near: ['fence-and-every-three: js, java, cpp'] },
    { name: 'Largest size, three at the outside', size: 5000, make: (r, n) => ({ twigs: r.shuffle([[-5000, -4990], [4999, -5000], [700, 5000], ...range(3, n).map(() => [r.int(-1500, 1500), r.int(-4800, 0)])]) }), want: () => 99947010, breaks: 'Looking at tips inside. Only three of 5,000 matter.', catches: ['every-three', 'Leaves out the last corner of the fence'] },
    { name: 'Largest size, on the edge of a square', size: 5000, make: (r, n) => ({ twigs: r.shuffle([[-5000, -5000], [5000, -5000], [5000, 5000], [-5000, 5000], ...range(4, n).map((i) => { const t = r.int(-5000, 5000); return [[t, -5000], [5000, t], [t, 5000], [-5000, t]][i % 4] })]) }), want: () => 100000000, breaks: 'Keeping tips that lie on an edge of the fence. Then it has thousands of corners instead of four, many of them twice.', catches: ['every-three'] },
    { name: 'Largest size, all on one line', size: 5000, make: (r, n) => ({ twigs: r.shuffle(range(0, n).map((i) => [(i % 2500) * 2 - 2500, 1600 - (i % 2500)])) }), want: () => 0, breaks: 'A fence without any area. It has two corners, so no third one can be found.', catches: ['every-three'] },
  ],
  random(r, n) {
    if (n) return { twigs: range(0, n).map(() => [r.int(-5000, 5000), r.int(-5000, 5000)]) }
    const k = r.int(3, 8), high = r.chance(0.2) ? 3 : 9, twigs = range(0, k).map(() => [r.int(0, high), r.int(0, high)])
    if (r.chance(0.12)) twigs.forEach((p) => { p[1] = 9 - 2 * p[0] })
    return { twigs }
  },
  worst(n) { const ring = manyCorners(n); return { twigs: [...ring, ...range(ring.length, n).map((i) => [(i * 7) % 900, (i * 11) % 700])] } },

  approaches: [
    {
      id: 'every-three',
      name: 'Every three tips',
      time: 'O(n³)', space: 'O(1)',
      cost: 'From n tips there are n · (n − 1) · (n − 2) / 6 triangles, each with two products. For 5,000 tips that is almost 21 billion.',
      idea: [
        'Take every choice of three tips and keep the largest area.',
        'Twice the area of a triangle a, b, c is the cross product of two of its sides, `(b.x − a.x) · (c.y − a.y) − (b.y − a.y) · (c.x − a.x)`. It is below 0 if the three are named with the clock, so take it without its sign.',
      ],
      right: 'Every possible triangle is looked at, and the largest one is kept. Three tips on one line, or two at the same place, give 0 and never win.',
      use: 'Up to a few hundred points, and to check a quicker way.',
      views: { hedge: HEDGE },
      *steps({ twigs }) {
        const n = twigs.length
        let best = 0
        yield { at: 'begin', say: `${n} tips make ${(n * (n - 1) * (n - 2)) / 6} triangles. Each picture shows two tips and the best third one for them.`, vars: { best }, hedge: hedge(twigs) }
        for (let i = 0; i < n; i++) for (let j = 1; j < i; j++) {
          let top = -1, third = 0
          for (let k = 0; k < j; k++) { const v = Math.abs(turn(twigs[i], twigs[j], twigs[k])); if (v > top) { top = v; third = k } }
          const better = top > best
          if (better) best = top
          yield { at: better ? ['area', 'best'] : 'area', say: `${name(twigs[i])} and ${name(twigs[j])} with ${j === 1 ? `${name(twigs[0])}: ${top}` : `each tip before them: at best ${top}, with ${name(twigs[third])}`}${better ? '. The best so far.' : '.'}`, vars: { best }, hedge: hedge(twigs, { shape: { of: [i, j, third], tone: better ? 'good' : 'pair' }, lines: [[i, j, 'now']], tone: { now: [i, j], [better ? 'good' : 'pair']: [third] } }) }
        }
        yield { at: 'end', say: `Every triangle was looked at. Twice the largest area is ${best}.`, vars: { best }, hedge: hedge(twigs) }
        return best
      },
      code: {
        python: `
def largest_web(twigs):
    best = 0                                                 #@ begin
    for i, (x, y) in enumerate(twigs):
        for j in range(i):
            dx, dy = twigs[j][0] - x, twigs[j][1] - y
            for u, v in twigs[:j]:
                twice = abs(dx * (v - y) - dy * (u - x))     #@ area
                if twice > best:
                    best = twice                             #@ best
    return best                                              #@ end
`,
        js: `
function largestWeb(twigs) {
  let best = 0;                                              //@ begin
  for (let i = 0; i < twigs.length; i++) {
    const x = twigs[i][0], y = twigs[i][1];
    for (let j = 0; j < i; j++) {
      const dx = twigs[j][0] - x, dy = twigs[j][1] - y;
      for (let k = 0; k < j; k++) {
        const twice = Math.abs(dx * (twigs[k][1] - y) - dy * (twigs[k][0] - x));   //@ area
        if (twice > best) {
          best = twice;                                      //@ best
        }
      }
    }
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int largestWeb(int[][] twigs) {
    int best = 0;                                            //@ begin
    for (int i = 0; i < twigs.length; i++) {
      int x = twigs[i][0], y = twigs[i][1];
      for (int j = 0; j < i; j++) {
        int dx = twigs[j][0] - x, dy = twigs[j][1] - y;
        for (int k = 0; k < j; k++) {
          int twice = Math.abs(dx * (twigs[k][1] - y) - dy * (twigs[k][0] - x));   //@ area
          if (twice > best) {
            best = twice;                                    //@ best
          }
        }
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int largestWeb(const vector<vector<int>>& twigs) {
  int best = 0;                                              //@ begin
  int n = twigs.size();
  for (int i = 0; i < n; i++) {
    int x = twigs[i][0], y = twigs[i][1];
    for (int j = 0; j < i; j++) {
      int dx = twigs[j][0] - x, dy = twigs[j][1] - y;
      for (int k = 0; k < j; k++) {
        int twice = abs(dx * (twigs[k][1] - y) - dy * (twigs[k][0] - x));          //@ area
        if (twice > best) {
          best = twice;                                      //@ best
        }
      }
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'fence-and-every-three',
      name: 'Every three corners of the fence',
      time: 'O(n log n + h³)', space: 'O(n)', growth: false,
      cost: 'The fence takes a sort. With h corners there are about h³ / 6 triangles left. That is next to nothing when most tips lie inside, but 680 million for 1,600 corners.',
      idea: [
        'A tip in the middle of the others is never needed. Put a fence around all tips, and look only at its corners.',
        'To build the fence, sort the tips from left to right. Walk once along the lower side and once along the upper one, and throw out every tip at which the fence would not turn left.',
        'Name the corners i, j, k in the order of the fence. Then every triangle turns left, and the cross product is never below 0.',
      ],
      right: 'Push one corner of a triangle along a line: the area grows in one of the two directions, or stays equal. So each corner can be moved to the outside, first to an edge of the fence and then along it to a corner, and the triangle never gets smaller. Hence one of the largest triangles stands on three corners of the fence.',
      use: 'When most points lie inside. Among points thrown at random only a few dozen of 5,000 are on the fence.',
      views: { hedge: HEDGE, areas: { type: 'row', label: 'twice the area with each corner behind j' } },
      *steps({ twigs }) {
        const ring = around(twigs), h = ring.length, at = (q) => twigs[ring[q]], inside = inner(twigs, ring)
        let best = 0
        yield { at: 'fence', say: h < 3 ? 'All tips lie on one line. The fence has no more than two corners, so there is no triangle.' : `The fence has ${h} corners. ${inside.length ? `${inside.length === 1 ? 'One tip lies' : `${inside.length} tips lie`} inside and ${inside.length === 1 ? 'is' : 'are'} out of the game.` : 'No tip lies inside.'}`, vars: { h }, hedge: hedge(twigs, { lines: fence(ring, 'good'), tone: { good: ring, gone: inside } }), areas: { cells: [] } }
        for (let i = 0; i < h - 2; i++) for (let j = i + 1; j < h - 1; j++) {
          const list = range(j + 1, h).map((k) => turn(at(i), at(j), at(k))), twice = Math.max(...list), k = j + 1 + list.indexOf(twice), better = twice > best
          if (better) best = twice
          yield { at: ['area', ...(better ? ['best'] : [])], say: `i is ${name(at(i))}, j is ${name(at(j))}. ${list.length > 1 ? `Of the ${list.length} corners behind j the best is` : 'Behind j there is only'} ${name(at(k))}, which gives ${twice}${better ? ', the best so far' : ''}.`, vars: { i, j, best }, hedge: hedge(twigs, { shape: { of: [ring[i], ring[j], ring[k]], tone: better ? 'good' : 'pair' }, lines: fence(ring).filter(([a, b]) => !(a === ring[i] && b === ring[j])).concat([[ring[i], ring[j], 'now']]), tone: { now: [ring[i], ring[j]], [better ? 'good' : 'pair']: [ring[k]], gone: inside } }), areas: { cells: list, tone: { [better ? 'good' : 'pair']: [k - j - 1] } } }
        }
        yield { at: 'end', say: `Twice the largest area is ${best}.${h > 3 ? ' The rows of areas never went down and up again.' : ''}`, vars: { best }, hedge: hedge(twigs, { lines: fence(ring), tone: { gone: inside } }), areas: { cells: [] } }
        return best
      },
      code: {
        python: `
def turn(a, b, c):                       # twice the area of a, b, c, above 0 for a left turn
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

def fence(twigs):                        # the corners around all tips, against the clock
    order, ring = sorted(twigs), []
    for way in (order, order[::-1]):
        start = len(ring)
        for p in way:
            while len(ring) > start + 1 and turn(ring[-2], ring[-1], p) <= 0:
                ring.pop()
            ring.append(p)
        ring.pop()
    return ring

def largest_web(twigs):
    f = fence(twigs)                                         #@ fence
    h, best = len(f), 0                                      #@ fence
    for i in range(h):
        for j in range(i + 1, h):
            for k in range(j + 1, h):
                twice = turn(f[i], f[j], f[k])               #@ area
                if twice > best:
                    best = twice                             #@ best
    return best                                              #@ end
`,
        js: `
function turn(a, b, c) {                 // twice the area of a, b, c, above 0 for a left turn
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function fence(twigs) {                  // the corners around all tips, against the clock
  const order = [...twigs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), ring = [];
  for (const way of [order, [...order].reverse()]) {
    const start = ring.length;
    for (const p of way) {
      while (ring.length > start + 1 && turn(ring.at(-2), ring.at(-1), p) <= 0) ring.pop();
      ring.push(p);
    }
    ring.pop();
  }
  return ring;
}

function largestWeb(twigs) {
  const f = fence(twigs), h = f.length;                      //@ fence
  let best = 0;                                              //@ fence
  for (let i = 0; i < h; i++) {
    for (let j = i + 1; j < h; j++) {
      for (let k = j + 1; k < h; k++) {
        const twice = turn(f[i], f[j], f[k]);                //@ area
        if (twice > best) {
          best = twice;                                      //@ best
        }
      }
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int turn(int[] a, int[] b, int[] c) {     // twice the area, above 0 for a left turn
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }

  static int[][] fence(int[][] twigs) {  // the corners around all tips, against the clock
    int n = twigs.length, h = 0;
    int[][] order = twigs.clone(), ring = new int[2 * n + 2][];
    Arrays.sort(order, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    for (int way = 0; way < 2; way++) {
      int start = h;
      for (int t = 0; t < n; t++) {
        int[] p = order[way == 0 ? t : n - 1 - t];
        while (h > start + 1 && turn(ring[h - 2], ring[h - 1], p) <= 0) h--;
        ring[h++] = p;
      }
      h--;
    }
    return Arrays.copyOf(ring, h);
  }

  static int largestWeb(int[][] twigs) {
    int[][] f = fence(twigs);                                //@ fence
    int h = f.length, best = 0;                              //@ fence
    for (int i = 0; i < h; i++) {
      for (int j = i + 1; j < h; j++) {
        for (int k = j + 1; k < h; k++) {
          int twice = turn(f[i], f[j], f[k]);                //@ area
          if (twice > best) {
            best = twice;                                    //@ best
          }
        }
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int turn(const vector<int>& a, const vector<int>& b, const vector<int>& c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

// The corners around all tips, against the clock
vector<vector<int>> fence(vector<vector<int>> twigs) {
  sort(twigs.begin(), twigs.end());
  vector<vector<int>> ring;
  for (int way = 0; way < 2; way++) {
    size_t start = ring.size();
    for (const auto& p : twigs) {
      while (ring.size() > start + 1 && turn(ring[ring.size() - 2], ring.back(), p) <= 0) {
        ring.pop_back();
      }
      ring.push_back(p);
    }
    ring.pop_back();
    reverse(twigs.begin(), twigs.end());
  }
  return ring;
}

int largestWeb(const vector<vector<int>>& twigs) {
  auto f = fence(twigs);                                     //@ fence
  int h = f.size(), best = 0;                                //@ fence
  for (int i = 0; i < h; i++) {
    for (int j = i + 1; j < h; j++) {
      for (int k = j + 1; k < h; k++) {
        int twice = turn(f[i], f[j], f[k]);                  //@ area
        if (twice > best) {
          best = twice;                                      //@ best
        }
      }
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'third-corner-moves-on',
      name: 'The third corner moves on with the second',
      time: 'O(n log n + h²)', space: 'O(n)', growth: false,
      cost: 'For each first corner the second and the third one go along the fence at most once. With h corners that is at most h² steps, 2.6 million for 1,600 corners.',
      idea: [
        'Build the fence as before. For fixed i and j the area only depends on how far k is away from the line through both. Walking along the fence behind j, this distance first grows and then shrinks.',
        'While j goes on by one corner, the line from i to j turns a little to the left. The edges that led away from the old line on the way to the best k also lead away from the new one. So the new best corner is k or a later one, never an earlier one.',
        'Hence k stays where it is and goes on only while the next edge leads away from the line. It begins anew only when i goes on.',
      ],
      right: 'An edge leads away from the line from i to j if it points to the left of it. When j goes on, the line turns to the left, but never past an edge that comes behind j, as the fence itself turns left all the time. So an edge between j and k that led away still does. The corners that k has left behind can therefore not be better for any later j.',
      use: 'For thousands of points at the outside. The same walk finds the widest place of a shape or the two points that are farthest apart.',
      views: { hedge: HEDGE, ring: { type: 'row', label: 'corners of the fence, against the clock' } },
      *steps({ twigs }) {
        const ring = around(twigs), h = ring.length, at = (q) => twigs[ring[q]], inside = inner(twigs, ring), places = ring.map((_, q) => `${at(q)[0]}, ${at(q)[1]}`.replaceAll('-', '−'))
        const cells = places.some((t) => t.length > 8) ? ring.map((i) => `tip ${i}`) : places // long places do not fit on a phone
        let best = 0
        yield { at: 'fence', say: h < 3 ? 'All tips lie on one line. The fence has no more than two corners, so there is no triangle.' : `The fence has ${h} corners, and the first one is ${name(at(0))}.`, vars: { h }, hedge: hedge(twigs, { lines: fence(ring, 'good'), tone: { good: ring, gone: inside } }), ring: { cells } }
        for (let i = 0; i < h - 2; i++) {
          let k = i + 2
          for (let j = i + 1; j < h - 1; j++) {
            const before = k
            k = Math.max(k, j + 1)
            const start = k
            while (k + 1 < h && turn(at(i), at(j), at(k + 1)) > turn(at(i), at(j), at(k))) k++
            const twice = turn(at(i), at(j), at(k)), better = twice > best, moved = k > start
            if (better) best = twice
            yield { at: [...(moved ? ['further'] : []), 'area', ...(better ? ['best'] : [])], say: `i is ${name(at(i))}, j is ${name(at(j))}. ${j === i + 1 ? (moved ? `k begins behind j and goes on to` : 'k begins behind j at') : moved ? 'k goes on to' : k > before ? 'k has to make room and is at' : 'k stays at'} ${name(at(k))}. That gives ${twice}${better ? ', the best so far' : ''}.`, vars: { i, j, k, best }, hedge: hedge(twigs, { shape: { of: [ring[i], ring[j], ring[k]], tone: better ? 'good' : 'pair' }, lines: fence(ring).filter(([a, b]) => !(a === ring[i] && b === ring[j])).concat([[ring[i], ring[j], 'now']]), tone: { now: [ring[i], ring[j]], [better ? 'good' : 'pair']: [ring[k]], gone: inside } }), ring: { cells, at: { i, j, k }, tone: { now: [i, j], [better ? 'good' : 'pair']: [k] } } }
          }
        }
        yield { at: 'end', say: `Every corner was the first one. Twice the largest area is ${best}.`, vars: { best }, hedge: hedge(twigs, { lines: fence(ring), tone: { gone: inside } }), ring: { cells } }
        return best
      },
      code: {
        python: `
def turn(a, b, c):                       # twice the area of a, b, c, above 0 for a left turn
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

def fence(twigs):                        # the corners around all tips, against the clock
    order, ring = sorted(twigs), []
    for way in (order, order[::-1]):
        start = len(ring)
        for p in way:
            while len(ring) > start + 1 and turn(ring[-2], ring[-1], p) <= 0:
                ring.pop()
            ring.append(p)
        ring.pop()
    return ring

def largest_web(twigs):
    f = fence(twigs)                                         #@ fence
    h, best = len(f), 0                                      #@ fence
    edges = [(f[k + 1][0] - f[k][0], f[k + 1][1] - f[k][1]) for k in range(h - 1)]
    for i in range(h - 2):
        x, y = f[i]
        k = i + 2
        for j in range(i + 1, h - 1):
            dx, dy = f[j][0] - x, f[j][1] - y
            k = max(k, j + 1)
            while k < h - 1 and dx * edges[k][1] > dy * edges[k][0]:
                k += 1                   # the next edge leads away from the line     #@ further
            twice = dx * (f[k][1] - y) - dy * (f[k][0] - x)  #@ area
            if twice > best:
                best = twice                                 #@ best
    return best                                              #@ end
`,
        js: `
function turn(a, b, c) {                 // twice the area of a, b, c, above 0 for a left turn
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function fence(twigs) {                  // the corners around all tips, against the clock
  const order = [...twigs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), ring = [];
  for (const way of [order, [...order].reverse()]) {
    const start = ring.length;
    for (const p of way) {
      while (ring.length > start + 1 && turn(ring.at(-2), ring.at(-1), p) <= 0) ring.pop();
      ring.push(p);
    }
    ring.pop();
  }
  return ring;
}

function largestWeb(twigs) {
  const f = fence(twigs), h = f.length;                      //@ fence
  let best = 0;                                              //@ fence
  for (let i = 0; i < h - 2; i++) {
    let k = i + 2;
    for (let j = i + 1; j < h - 1; j++) {
      const dx = f[j][0] - f[i][0], dy = f[j][1] - f[i][1];
      k = Math.max(k, j + 1);
      while (k < h - 1 && dx * (f[k + 1][1] - f[k][1]) > dy * (f[k + 1][0] - f[k][0])) {
        k++;                             // the next edge leads away from the line     //@ further
      }
      const twice = turn(f[i], f[j], f[k]);                  //@ area
      if (twice > best) {
        best = twice;                                        //@ best
      }
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int turn(int[] a, int[] b, int[] c) {     // twice the area, above 0 for a left turn
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }

  static int[][] fence(int[][] twigs) {  // the corners around all tips, against the clock
    int n = twigs.length, h = 0;
    int[][] order = twigs.clone(), ring = new int[2 * n + 2][];
    Arrays.sort(order, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    for (int way = 0; way < 2; way++) {
      int start = h;
      for (int t = 0; t < n; t++) {
        int[] p = order[way == 0 ? t : n - 1 - t];
        while (h > start + 1 && turn(ring[h - 2], ring[h - 1], p) <= 0) h--;
        ring[h++] = p;
      }
      h--;
    }
    return Arrays.copyOf(ring, h);
  }

  static int largestWeb(int[][] twigs) {
    int[][] f = fence(twigs);                                //@ fence
    int h = f.length, best = 0;                              //@ fence
    for (int i = 0; i < h - 2; i++) {
      int k = i + 2;
      for (int j = i + 1; j < h - 1; j++) {
        int dx = f[j][0] - f[i][0], dy = f[j][1] - f[i][1];
        k = Math.max(k, j + 1);
        while (k < h - 1 && dx * (f[k + 1][1] - f[k][1]) > dy * (f[k + 1][0] - f[k][0])) {
          k++;                           // the next edge leads away from the line     //@ further
        }
        int twice = turn(f[i], f[j], f[k]);                  //@ area
        if (twice > best) {
          best = twice;                                      //@ best
        }
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int turn(const vector<int>& a, const vector<int>& b, const vector<int>& c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

// The corners around all tips, against the clock
vector<vector<int>> fence(vector<vector<int>> twigs) {
  sort(twigs.begin(), twigs.end());
  vector<vector<int>> ring;
  for (int way = 0; way < 2; way++) {
    size_t start = ring.size();
    for (const auto& p : twigs) {
      while (ring.size() > start + 1 && turn(ring[ring.size() - 2], ring.back(), p) <= 0) {
        ring.pop_back();
      }
      ring.push_back(p);
    }
    ring.pop_back();
    reverse(twigs.begin(), twigs.end());
  }
  return ring;
}

int largestWeb(const vector<vector<int>>& twigs) {
  auto f = fence(twigs);                                     //@ fence
  int h = f.size(), best = 0;                                //@ fence
  for (int i = 0; i < h - 2; i++) {
    int k = i + 2;
    for (int j = i + 1; j < h - 1; j++) {
      int dx = f[j][0] - f[i][0], dy = f[j][1] - f[i][1];
      k = max(k, j + 1);
      while (k < h - 1 && dx * (f[k + 1][1] - f[k][1]) > dy * (f[k + 1][0] - f[k][0])) {
        k++;                             // the next edge leads away from the line     //@ further
      }
      int twice = turn(f[i], f[j], f[k]);                    //@ area
      if (twice > best) {
        best = twice;                                        //@ best
      }
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Starts with the two tips farthest apart',
      js: `
function largestWeb(twigs) {
  const turn = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  let far = -1, a, b, best = 0;
  for (const p of twigs) for (const q of twigs) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d > far) { far = d; a = p; b = q; } }
  for (const c of twigs) best = Math.max(best, turn(a, b, c));
  return best;
}
`,
    },
    {
      name: 'Takes the outermost tip of each direction',
      js: `
function largestWeb(twigs) {
  const turn = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const four = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => twigs.reduce((a, b) => (b[0] * u + b[1] * v > a[0] * u + a[1] * v ? b : a)));
  let best = 0;
  for (const a of four) for (const b of four) for (const c of four) best = Math.max(best, turn(a, b, c));
  return best;
}
`,
    },
    {
      name: 'Takes three corners in equal distances',
      js: `
function largestWeb(twigs) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const order = [...twigs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), f = [];
  for (const way of [order, [...order].reverse()]) { const s = f.length; for (const p of way) { while (f.length > s + 1 && turn(f.at(-2), f.at(-1), p) <= 0) f.pop(); f.push(p); } f.pop(); }
  const h = f.length;
  let best = 0;
  for (let i = 0; i < h; i++) best = Math.max(best, turn(f[i], f[(i + Math.floor(h / 3)) % h], f[(i + Math.floor((2 * h) / 3)) % h]));
  return best;
}
`,
    },
    {
      name: 'Walks round once with all three',
      js: `
function largestWeb(twigs) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const order = [...twigs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), f = [];
  for (const way of [order, [...order].reverse()]) { const s = f.length; for (const p of way) { while (f.length > s + 1 && turn(f.at(-2), f.at(-1), p) <= 0) f.pop(); f.push(p); } f.pop(); }
  const h = f.length, area = (x, y, z) => Math.abs(turn(f[x % h], f[y % h], f[z % h]));
  if (h < 3) return 0;
  let best = 0, b = 1, c = 2;
  for (let a = 0; a < h; a++) {
    b = Math.max(b, a + 1); c = Math.max(c, b + 1);
    while (c + 1 < a + h && area(a, b, c + 1) >= area(a, b, c)) c++;
    while (b + 1 < c && area(a, b + 1, c) >= area(a, b, c)) b++;
    best = Math.max(best, area(a, b, c));
  }
  return best;
}
`,
    },
    {
      name: 'Leaves out the last corner of the fence',
      js: `
function largestWeb(twigs) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const order = [...twigs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), f = [];
  for (const way of [order, [...order].reverse()]) { const s = f.length; for (const p of way) { while (f.length > s + 1 && turn(f.at(-2), f.at(-1), p) <= 0) f.pop(); f.push(p); } f.pop(); }
  const h = f.length - 1;
  let best = 0;
  for (let i = 0; i < h; i++) for (let j = i + 1, k = i + 2; j < h - 1; j++) { k = Math.max(k, j + 1); while (k + 1 < h && turn(f[i], f[j], f[k + 1]) > turn(f[i], f[j], f[k])) k++; best = Math.max(best, turn(f[i], f[j], f[k])); }
  return best;
}
`,
    },
    {
      name: 'Stops at two tips in the same place',
      js: `
function largestWeb(twigs) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const order = [...twigs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), f = [];
  for (const way of [order, [...order].reverse()]) { const s = f.length; for (const p of way) { while (f.length > s + 1 && turn(f.at(-2), f.at(-1), p) < 0) f.pop(); f.push(p); } f.pop(); }
  const h = f.length;
  let best = 0;
  for (let i = 0; i < h; i++) for (let j = i + 1, k = i + 2; j < h - 1; j++) { k = Math.max(k, j + 1); while (k + 1 < h && turn(f[i], f[j], f[k + 1]) > turn(f[i], f[j], f[k])) k++; best = Math.max(best, turn(f[i], f[j], f[k])); }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The longest side is not always in it', text: 'It sounds natural to take the two tips that are farthest apart and then the best third one. But a slightly shorter side can have a third tip that is much farther away from it.', wrong: 'Starts with the two tips farthest apart', shows: { twigs: [[11, 4], [6, 8], [4, 0], [10, 0], [2, 1], [9, 7], [5, 5]] } },
    { title: 'Three helpers that go round only once', text: 'The second and the third corner have to begin anew for every first corner. If all three only move on while the area grows, they can get stuck at a good triangle and pass by the best one.', wrong: 'Walks round once with all three', shows: { twigs: [[-8, -1], [-3, -4], [6, -3], [8, 1], [2, 4], [-3, 4], [-8, 0]] } },
    { title: 'Flat corners and double tips', text: 'While you build the fence, throw out a tip also when the fence would go straight on there, not only when it turns right. Otherwise places on an edge and double tips stay in, and a helper that waits for a better place stops in front of an equal one.', wrong: 'Stops at two tips in the same place', shows: { twigs: [[0, 0], [9, -3], [9, -3], [14, 2], [14, 2], [12, 8], [12, 8], [3, 9]] } },
  ],
  questions: [
    { q: 'Is there a way that goes round only once?', a: 'Yes, but the one everybody thinks of first is wrong. Three helpers that walk round together were in use for almost 40 years, until a shape was found in 2017 on which they miss the largest triangle. Right ways in O(n) exist, but they are a good deal harder to explain.' },
    { q: 'Why does the best triangle fit on the fence?', a: 'Hold two corners and move the third one along any line. Its distance from the opposite side changes evenly, so in one direction it does not shrink. Go that way until you meet the fence, and then along its edge until you meet a corner.' },
    { q: 'How many corners can the fence have here?', a: 'Every edge needs a direction of its own, and there are only few short ones on whole numbers. In a square with sides of 10,000 about 1,600 corners fit. That is why h² is so much smaller than n² in this task.' },
    { q: 'Could halving find the third corner as well?', a: 'Yes. Behind j the distance from the line first grows and then shrinks, so you can look at the edge in the middle and drop one half each time. That takes O(h² log h) in total and also works when the pairs come in any order.' },
    { q: 'Would the same work for the smallest triangle?', a: 'No. The smallest one often lies in the middle, where the fence does not help. For that you sort all pairs of points by direction and look only at neighbours, which takes O(n² log n).' },
  ],
  related: ['largest-sail-on-four-hooks', 'smallest-fence-around-points', 'two-points-that-are-farthest-apart', 'triangle-with-exactly-this-area', 'area-of-a-polygon'],
}
