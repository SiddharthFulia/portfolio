const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`
const put = (v) => (v < 0 ? `(${v})` : `${v}`)
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const along = (d, p) => d[0] * p[0] + d[1] * p[1] || 0
// The front of the wave through a buoy: a line at right angles to its way, about as long as the picture
function front(buoys, wave, i) {
  const g = gcd(wave[0], wave[1]) || 1, side = [-wave[1] / g || 0, wave[0] / g || 0], p = buoys[i]
  const [x, y] = [0, 1].map((k) => { const v = buoys.map((q) => q[k]); return [Math.min(...v), Math.max(...v)] })
  const at = (t) => [p[0] + t * side[0], p[1] + t * side[1]], inside = ([a, b]) => a >= x[0] - 0.5 && a <= x[1] + 0.5 && b >= y[0] - 0.5 && b <= y[1] + 0.5
  const reach = (s) => { let t = s; while (Math.abs(t) < 12 && inside(at(t + s))) t += s; return at(t) }
  return [reach(1), reach(-1)]
}
const sea = (buoys, wave, i, { look = 'now', tone = {} } = {}) => {
  const n = buoys.length, ends = i === null ? [] : front(buoys, wave, i)
  return { points: [...buoys, ...ends], lines: i === null ? [] : [[n, i, look], [i, n + 1, look]], tone: { ...tone, ...(ends.length ? { gone: [...(tone.gone ?? []), n, n + 1] } : {}) } }
}
const SEA = { type: 'plane', label: 'the buoys and the front of the wave' }

export default {
  rank: 662,
  title: 'Outermost point in a direction',
  known: ['dot product', 'support point'],
  also: ['farthest point in a given direction', 'extreme point', 'support function', 'projection onto a direction'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'A straight front moves over a set of points in a given direction. Find the point that it reaches last.',

  task: [
    'A long, straight wave rolls over a bay in which buoys float. It moves in the direction `wave = [dx, dy]`: for every `dx` to the right it also goes `dy` up on the map. Numbers below 0 mean left and down. The front of the wave is a straight line at right angles to this direction.',
    '`buoys` holds the places of the buoys as `[x, y]`. Return the index of the buoy that the front reaches last. If it reaches several at the same moment, return the smallest of their indices. `dx` and `dy` are never both 0.',
  ],
  call: {
    name: 'lastBuoy',
    takes: {
      buoys: { type: 'int[][]', label: 'Places of the buoys', min: -30000000, max: 30000000, least: 1, upTo: 50000, wide: 2, most: 8 },
      wave: { type: 'int[]', label: 'Direction of the wave', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
    },
    gives: 'int',
    valid({ buoys, wave }) {
      if (buoys.some((p) => p.length !== 2)) return 'Every buoy needs exactly two numbers, x and y.'
      if (wave[0] === 0 && wave[1] === 0) return 'The wave has to move, so its two numbers cannot both be 0.'
    },
  },
  examples: [
    { in: { buoys: [[3, 8], [9, 1], [5, 5], [8, 4], [6, 7], [1, 3]], wave: [2, 1] }, out: 3, why: 'The front reaches (8, 4) last. (9, 1) is further right and (3, 8) further up, but both are passed before.' },
    { in: { buoys: [[4, 1], [2, 5], [2, 2], [6, 3]], wave: [-1, 0] }, out: 1, why: 'The wave goes straight to the left. Two buoys float at x = 2 and are reached together, so the smaller index counts.' },
    { in: { buoys: [[7, 7], [1, 1], [4, 4]], wave: [1, -1] }, out: 0, why: 'All three lie along the front. It reaches them at the same moment.' },
  ],
  limits: [
    { is: '1 to 50,000 buoys', so: 'Comparing each buoy with all others takes over a billion comparisons. One walk along the list has to do.' },
    { is: 'All numbers from -30,000,000 to 30,000,000', so: 'Two products of such numbers reach 1,800 trillion together. That needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'Lay a ruler on the map as the front of the wave, at right angles to its way, and push it on. What does the ruler look like at the moment you search for?',
    'Say the wave goes 2 to the right for every 1 up. You are at a buoy and move 1 to the right. How much later does the wave come? And if you move 1 up instead?',
    'So every buoy gets a number that says how far along the way it floats, made of x, y, dx and dy. Which two products are that?',
  ],
  asks: {
    views: { sea: SEA },
    *steps({ buoys, wave }) {
      yield { say: 'Six buoys float in a bay. A wave comes from the lower left and moves on by 2 to the right and 1 up, again and again.', sea: sea(buoys, wave, null) }
      yield { say: 'Its front is a straight line at right angles to that way. The faint points at its ends are no buoys. It reaches the buoy at (1, 3) first.', sea: sea(buoys, wave, 5) }
      yield { say: 'Later it is at (5, 5). The buoys at (1, 3) and (3, 8) are behind it, three others still in front.', sea: sea(buoys, wave, 2, { tone: { gone: [0, 5] } }) }
      yield { say: 'The buoy furthest to the right is not the last one. When the front is at (9, 1), it has not yet reached (8, 4).', sea: sea(buoys, wave, 1, { look: 'bad', tone: { gone: [0, 2, 5], bad: [1], pair: [3] } }) }
      yield { say: 'Now all others are behind it. The last buoy is the one at (8, 4). It has index 3, and this is the answer.', sea: sea(buoys, wave, 3, { look: 'good', tone: { gone: [0, 1, 2, 4, 5], good: [3] } }) }
    },
  },
  cases: [
    { name: 'A single buoy, behind the start', in: { buoys: [[-5, -5]], wave: [1, 1] } },
    { name: 'All places below zero', in: { buoys: [[-9, -2], [-4, -8], [-3, -5], [-7, -1]], wave: [1, 2] } },
    { name: 'Straight down', in: { buoys: [[3, 4], [8, 1], [5, 6], [1, 1]], wave: [0, -3] } },
    { name: 'A steep way, nearly straight up', in: { buoys: [[9, 6], [0, 7], [4, 7], [8, 6]], wave: [1, 9] } },
    { name: 'All at one place', in: { buoys: [[2, 6], [2, 6], [2, 6]], wave: [-3, 5] } },
    { name: 'The last two are reached together', in: { buoys: [[1, 1], [6, 2], [4, 6], [2, 5]], wave: [2, 1] } },
    { name: 'To the lower left', in: { buoys: [[2, 9], [9, 1], [3, 3], [1, 6]], wave: [-2, -3] } },
    { name: 'One step apart in the largest bay', in: { buoys: [[30000000, 29999999], [29999999, 30000000], [-30000000, 30000000]], wave: [29999999, 30000000] } },
    { name: 'Straight down, with all its force', in: { buoys: [[0, 0], [0, 5]], wave: [0, -30000000] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const m = n ? 30000000 : 9
    let wave
    do wave = [r.int(n ? -m : -3, n ? m : 3), r.int(n ? -m : -3, n ? m : 3)]; while (!wave[0] && !wave[1])
    const low = n || r.chance(0.3) ? -m : 0
    return { buoys: r.list(n ?? r.int(2, 8), () => [r.int(low, low < 0 && !n ? 0 : m), r.int(low, low < 0 && !n ? 0 : m)]), wave }
  },
  // Each buoy is reached a little later than the one before it
  worst: (n) => ({ buoys: range(0, n).map((i) => [-29900000 + 1100 * i, ((i * 7919) % 1000) - 500]), wave: [3, 1] }),

  approaches: [
    {
      id: 'front-through-each-buoy',
      name: 'Lay the front through each buoy',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each buoy the others are looked at until one lies in front of the line. In the worst case that is about n² / 2 looks.',
      idea: [
        'Stop the wave in your mind at the moment its front runs through one buoy. If another buoy still lies in front of this line, the wave has not finished. If there is none, this buoy is the last one.',
        'When does q lie in front of the line through p? Go from p to q and see how much of this way leads along the wave: each step to the right counts `dx`, each step up counts `dy`. If the sum `(q.x - p.x) · dx + (q.y - p.y) · dy` is above 0, q is further along. If it is 0, both are on the same front.',
      ],
      right: 'Moving along the front itself does not bring you closer to or further from the start of the wave, and the sum stays the same there. Only the part of the way that goes with the wave changes it. So its sign says on which side of the line q is. A buoy without another one in front is passed last, and because the list is read from the beginning, it is the one with the smallest index.',
      use: 'To see what is asked. The test of one pair is useful by itself, for example to tell whether something is in front of a camera or behind it.',
      views: { sea: SEA },
      *steps({ buoys, wave }) {
        const n = buoys.length, d = wave
        yield { at: 'start', say: `The wave moves by ${name(d)}. Which buoy has no other one in front of the line when the front runs through it?`, vars: {}, sea: sea(buoys, wave, null) }
        for (let i = 0; i < n; i++) {
          const p = buoys[i], j = buoys.findIndex((q) => along(d, [q[0] - p[0], q[1] - p[1]]) > 0)
          if (j < 0) {
            yield { at: 'last', say: `The front runs through ${name(p)}. No buoy lies in front of it any more, so this is the last one. Its index is ${i}.`, vars: { i }, sea: sea(buoys, wave, i, { look: 'good', tone: { good: [i], gone: range(0, n).filter((k) => k !== i && along(d, buoys[k]) < along(d, p)) } }) }
            return i
          }
          const q = buoys[j], u = [q[0] - p[0], q[1] - p[1]]
          yield { at: 'test', say: `The front runs through ${name(p)}. From there to ${name(q)}: ${put(u[0])} · ${put(d[0])} + ${put(u[1])} · ${put(d[1])} = ${along(d, u)}, above 0. So ${name(q)} comes later.`, vars: { i, j }, sea: sea(buoys, wave, i, { tone: { now: [i], pair: [j], gone: range(0, n).filter((k) => along(d, buoys[k]) < along(d, p)) } }) }
        }
        return -1
      },
      code: {
        python: `
def last_buoy(buoys, wave):
    dx, dy = wave                            #@ start

    def is_last(px, py):
        for qx, qy in buoys:
            if (qx - px) * dx + (qy - py) * dy > 0:   #@ test
                return False                 #@ test
        return True

    for i, (px, py) in enumerate(buoys):
        if is_last(px, py):
            return i                         #@ last
`,
        js: `
function lastBuoy(buoys, wave) {
  const [dx, dy] = wave;                     //@ start

  function isLast(px, py) {
    for (let j = 0; j < buoys.length; j++) {
      const q = buoys[j];
      if ((q[0] - px) * dx + (q[1] - py) * dy > 0) return false;   //@ test
    }
    return true;
  }

  for (let i = 0; i < buoys.length; i++) {
    if (isLast(buoys[i][0], buoys[i][1])) return i;                //@ last
  }
}
`,
        java: `
class Solution {
  static boolean isLast(int[][] buoys, int[] p, long dx, long dy) {
    for (int[] q : buoys) {
      if ((q[0] - p[0]) * dx + (q[1] - p[1]) * dy > 0) return false;   //@ test
    }
    return true;
  }

  static int lastBuoy(int[][] buoys, int[] wave) {
    long dx = wave[0], dy = wave[1];         //@ start
    for (int i = 0; i < buoys.length; i++) {
      if (isLast(buoys, buoys[i], dx, dy)) return i;   //@ last
    }
    return -1;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Places = vector<vector<int>>;

bool isLast(const Places& buoys, const vector<int>& p, long long dx, long long dy) {
  for (const auto& q : buoys) {
    if ((q[0] - p[0]) * dx + (q[1] - p[1]) * dy > 0) return false;   //@ test
  }
  return true;
}

int lastBuoy(const Places& buoys, const vector<int>& wave) {
  long long dx = wave[0], dy = wave[1];      //@ start
  for (int i = 0; i < (int)buoys.size(); i++) {
    if (isLast(buoys, buoys[i], dx, dy)) return i;     //@ last
  }
  return -1;
}
`,
      },
    },
    {
      id: 'one-number-per-buoy',
      name: 'Give each buoy a number, keep the largest',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two products, one sum and one comparison for each buoy. Nothing is remembered but the best one so far.',
      idea: [
        'The first way measures from one buoy to another. But you can measure all of them from the same place, from (0, 0). To get to a buoy from there you go x to the right and y up. Each step to the right brings you `dx` further along the wave, each step up `dy`. Together that is `x · dx + y · dy`.',
        'Now every buoy has one number: how far along the way of the wave it floats. All places on one front have the same number, and in front of it the numbers are larger. So the search is an ordinary search for the largest number.',
      ],
      right: 'The difference of the numbers of two buoys is exactly the sum from the first way, the one that says which of them comes later. So a larger number always means later, and equal numbers mean the same moment. The largest number belongs to the last buoy. It is replaced only by a larger one, so among equal ones the first stays.',
      use: 'Whenever “furthest in a direction” is asked. It is the basic step for finding outlines, for collisions in games, and for the best corner in a planning problem.',
      views: { sea: SEA, scale: { type: 'line', label: 'how far along the way each buoy is' } },
      *steps({ buoys, wave }) {
        const d = wave, all = buoys.map((p) => along(d, p)), from = Math.min(...all), to = Math.max(...all)
        let best = 0
        const scale = (i) => { const seen = [...new Set(all.slice(0, i + 1))]; return { from, to: Math.max(to, from + 1), points: seen, at: { best: all[best] }, tone: { ...(all[i] !== all[best] ? { now: [all[i]] } : {}), good: [all[best]] } } }
        const passed = (i) => range(0, i).filter((k) => k !== best)
        for (let i = 0; i < buoys.length; i++) {
          const p = buoys[i], was = best, more = i > 0 && all[i] > all[best]
          if (more) best = i
          const sum = `${put(p[0])} · ${put(d[0])} + ${put(p[1])} · ${put(d[1])} = ${all[i]}`
          yield { at: i ? (more ? ['number', 'better'] : 'number') : 'start', say: i ? `${name(p)}: ${sum}. ${more ? `More than ${all[was]}, so the wave comes here later. Index ${i} is the best now.` : all[i] === all[best] ? `The same as index ${best}, which came first and stays.` : `Less than ${all[best]}, so the front has already passed it.`}` : `Measure how far along the way each buoy is. Right counts ${d[0]}, up counts ${d[1]}. ${name(p)}: ${sum}.`, vars: { i, best }, sea: sea(buoys, wave, best, { look: 'good', tone: { gone: passed(i + (more ? 1 : 0)), ...(best === i ? {} : { now: [i] }), good: [best] } }), scale: scale(i) }
        }
        yield { at: 'end', say: `No number is larger than ${all[best]}. With the front at ${name(buoys[best])} no buoy is left in front, so the answer is ${best}.`, vars: { best }, sea: sea(buoys, wave, best, { look: 'good', tone: { gone: range(0, buoys.length).filter((k) => k !== best), good: [best] } }), scale: { from, to: Math.max(to, from + 1), points: [...new Set(all)], at: { best: all[best] }, tone: { good: [all[best]] } } }
        return best
      },
      code: {
        python: `
def last_buoy(buoys, wave):
    dx, dy = wave
    best = 0                                 #@ start
    farthest = buoys[0][0] * dx + buoys[0][1] * dy    #@ start
    for i, (x, y) in enumerate(buoys):
        far = x * dx + y * dy                #@ number
        if far > farthest:
            best, farthest = i, far          #@ better
    return best                              #@ end
`,
        js: `
function lastBuoy(buoys, wave) {
  const [dx, dy] = wave;
  let best = 0;                              //@ start
  let farthest = buoys[0][0] * dx + buoys[0][1] * dy;   //@ start
  for (let i = 1; i < buoys.length; i++) {
    const far = buoys[i][0] * dx + buoys[i][1] * dy;    //@ number
    if (far > farthest) {
      best = i;                              //@ better
      farthest = far;                        //@ better
    }
  }
  return best;                               //@ end
}
`,
        java: `
class Solution {
  static int lastBuoy(int[][] buoys, int[] wave) {
    long dx = wave[0], dy = wave[1];
    int best = 0;                            //@ start
    long farthest = buoys[0][0] * dx + buoys[0][1] * dy;   //@ start
    for (int i = 1; i < buoys.length; i++) {
      long far = buoys[i][0] * dx + buoys[i][1] * dy;      //@ number
      if (far > farthest) {
        best = i;                            //@ better
        farthest = far;                      //@ better
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int lastBuoy(const vector<vector<int>>& buoys, const vector<int>& wave) {
  long long dx = wave[0], dy = wave[1];
  int best = 0;                              //@ start
  long long farthest = buoys[0][0] * dx + buoys[0][1] * dy;   //@ start
  for (int i = 1; i < (int)buoys.size(); i++) {
    long long far = buoys[i][0] * dx + buoys[i][1] * dy;      //@ number
    if (far > farthest) {
      best = i;                              //@ better
      farthest = far;                        //@ better
    }
  }
  return best;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the buoy that is farthest from (0, 0)',
      js: `
function lastBuoy(buoys, wave) {
  let best = 0;
  const far = ([x, y]) => x * x + y * y;
  buoys.forEach((p, i) => { if (far(p) > far(buoys[best])) best = i; });
  return best;
}
`,
    },
    {
      name: 'Looks only at the stronger part of the direction',
      js: `
function lastBuoy(buoys, [dx, dy]) {
  const k = Math.abs(dx) >= Math.abs(dy) ? 0 : 1, sign = Math.sign(k ? dy : dx);
  let best = 0;
  buoys.forEach((p, i) => { if (p[k] * sign > buoys[best][k] * sign) best = i; });
  return best;
}
`,
    },
    {
      name: 'Begins the search with the number 0',
      js: `
function lastBuoy(buoys, [dx, dy]) {
  let best = 0, farthest = 0;
  buoys.forEach(([x, y], i) => {
    const far = x * dx + y * dy;
    if (far > farthest) { best = i; farthest = far; }
  });
  return best;
}
`,
    },
    {
      name: 'Keeps the later one of two equal buoys',
      js: `
function lastBuoy(buoys, [dx, dy]) {
  let best = 0;
  const far = ([x, y]) => x * dx + y * dy;
  buoys.forEach((p, i) => { if (far(p) >= far(buoys[best])) best = i; });
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Far away is not far along', text: 'A buoy can be a long way from (0, 0) and still lie to the side of the wave, or even behind the start. Only the part of the way that goes in the direction of the wave counts.', wrong: 'Takes the buoy that is farthest from (0, 0)', shows: { buoys: [[1, 9], [6, 2]], wave: [2, 1] } },
    { title: 'Leaving out the smaller part', text: 'The wave goes 2 to the right and only 1 up, so x seems to be enough. But 3 steps up count more than 1 step to the right, and such a buoy is reached later.', wrong: 'Looks only at the stronger part of the direction', shows: { buoys: [[9, 1], [8, 4]], wave: [2, 1] } },
    { title: 'Starting the search with 0', text: 'The numbers can all be below 0, for example when the wave goes to the left and the buoys are on the right. Then no number beats the 0, and the first index comes out. Start with the number of the first buoy.', wrong: 'Begins the search with the number 0', shows: { buoys: [[4, 1], [2, 5], [6, 3]], wave: [-1, 0] } },
    { title: 'Mixing up the products', text: 'x belongs to dx and y to dy. The other pairing, `x · dy - y · dx`, measures how far a buoy is to the side of the way, not how far along it is. That is the test for left and right.' },
    { title: 'Measuring angles or lengths', text: 'You can work out the real distance along the way with a cosine or by dividing by the length of the direction. Both are rounded, and two buoys on the same front may then get different numbers. The order does not need it.' },
  ],
  questions: [
    { q: 'What is a dot product?', a: 'The sum of the products of matching parts: `x · dx + y · dy`. It is above 0 if two directions point roughly the same way, 0 if they stand at right angles, and below 0 if they point away from each other.' },
    { q: 'How do I get the real distance along the way?', a: 'Divide the number by the length of the direction, which is √(dx² + dy²). For the direction (2, 1) that is about 2.24, so the buoy at (8, 4) with the number 20 is about 8.94 along. To compare buoys you can leave this out, as all are divided by the same length.' },
    { q: 'Can a point inside the crowd be the answer?', a: 'Not if it is surrounded: then there is always another point further along, whatever the direction. A point on an edge of the outline can only tie with the corners at the ends of that edge. So one of the outermost points is always a corner.' },
    { q: 'What if there are many directions?', a: 'Then build the outline once. If the direction turns, the outermost corner moves along the outline from one corner to the next, so it can be found with a binary search instead of a walk through all points. If two corners tie, so do all points on the edge between them. So note the smallest index for each corner and each edge beforehand.' },
    { q: 'Does it work in space, or with more numbers per point?', a: 'Yes, with one more product for each further number. Search engines and shops do that with hundreds of numbers for each text or article: the direction is what somebody likes, and the largest sum wins.' },
  ],
  related: ['left-or-right-of-a-line', 'smallest-fence-around-points', 'two-points-that-are-farthest-apart'],
}
