const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const show = (v) => String(Math.round(v * 100) / 100).replace('-', '−')
const name = ([x, y]) => `(${show(x)}, ${show(y)})`
const square = (c, p) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2
// A circle is [x, y, square of the radius]
const over = (a, b) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return [x, y, square([x, y], a)] }
function through(a, b, c) {
  const p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1], d = 2 * (p * s - q * r)
  if (d === 0) return null
  const x = (s * (p * p + q * q) - q * (r * r + s * s)) / d, y = (p * (r * r + s * s) - r * (p * p + q * q)) / d
  return [a[0] + x, a[1] + y, x * x + y * y]
}
const inside = (c, p) => square(c, p) <= c[2] + 1e-8
// The smallest circle around a few places, by trying everything
function small(few) {
  let best = null
  const test = (c) => { if (c && few.every((p) => inside(c, p)) && (!best || c[2] < best[2])) best = c }
  for (let i = 0; i < few.length; i++) for (let j = 0; j <= i; j++) { test(over(few[i], few[j])); for (let k = 0; k < j; k++) test(through(few[i], few[j], few[k])) }
  return best
}
const ring = (sq) => range(0, Math.floor(Math.sqrt(sq)) + 1).flatMap((x) => { const y = Math.round(Math.sqrt(sq - x * x)); return x * x + y * y !== sq ? [] : [[x, y], [-y, x], [-x, -y], [y, -x]] })
const VIEWS = { valley: { type: 'plane', label: 'houses and the siren' }, far: { type: 'row', label: 'distance of each house from the siren', index: false } }
// The siren is the last point. Lines lead to the houses that hold the circle
const valley = (houses, c, { hold = [], look = 'now', tone = {} } = {}) => {
  const n = houses.length, out = c ? range(0, n).filter((i) => !inside(c, houses[i])) : []
  return {
    valley: { points: c ? [...houses, [Math.round(c[0] * 100) / 100, Math.round(c[1] * 100) / 100]] : houses, lines: c ? hold.filter((i) => square(c, houses[i]) > 0).map((i) => [n, i, look]) : [], tone: { bad: out, ...tone, ...(c ? { [look]: [...(tone[look] ?? []), n] } : {}) } },
    far: { cells: houses.map((p) => (c ? Math.round(Math.sqrt(square(c, p)) * 10) / 10 : '·')), tone: { bad: out } },
  }
}

export default {
  rank: 30025,
  title: 'Smallest circle around all points',
  known: ['smallest enclosing circle', 'Welzl’s algorithm'],
  also: ['minimum enclosing circle', 'smallest circle that contains all points', 'one centre problem', 'bounding circle'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { geometry: 'circles', arrays: 'rearrange-in-place' },
  tags: ['geometry', 'randomness', 'maths'],
  topics: [],
  about: 'Find the centre and the radius of the smallest circle that holds up to 100,000 points.',

  task: [
    'In a valley houses stand at the places `houses`, each one `[x, y]`. One siren is to be put up, and it has to be heard in every house. The siren may stand anywhere, and its place does not have to be whole.',
    'Return `[x, y, r]`: the place of the siren for which the smallest reach is enough, and this reach. A house exactly at the edge still hears it. Several houses can have the same place.',
    'There is exactly one best place. Each of the three numbers counts if it misses the true one by at most 0.000001.',
  ],
  call: {
    name: 'placeSiren',
    takes: { houses: { type: 'int[][]', label: 'Places of the houses', min: -1000, max: 1000, least: 1, upTo: 100000, wide: 2, most: 7 } },
    gives: 'double[]',
    valid({ houses }) { if (houses.some((p) => p.length !== 2)) return 'Every house needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { houses: [[8, 3], [4, 9], [9, 6], [4, 1], [12, 5]] }, out: [7, 5, 5], why: 'From (7, 5) the houses (4, 9), (4, 1) and (12, 5) are exactly 5 away. The other two are closer.' },
    { in: { houses: [[1, 2], [6, 6], [7, 10], [3, 7]] }, out: [4, 6, 5], why: 'Two houses are enough to hold the circle here: (1, 2) and (7, 10) are its opposite ends.' },
    { in: { houses: [[3, -2], [3, -2]] }, out: [3, -2, 0], why: 'Both houses have the same place. The siren stands there, and its reach is 0.' },
  ],
  limits: [
    { is: '1 to 100,000 houses', so: 'There are 5 billion pairs and far more groups of three. Even a single look at every pair takes too long.' },
    { is: 'x and y from -1,000 to 1,000', so: 'A house outside a circle through three others is so by more than 0.0000002, counted in squares. So a much smaller allowance for rounding is safe.' },
  ],
  hints: [
    'Look at the best circle. How many houses lie on its edge at least, and what would happen if there were fewer?',
    'Two or three houses hold the circle. Put the houses in one after the other: as long as the next one lies inside, nothing changes.',
    'If a new house lies outside, it is on the edge of the new circle. With this knowledge go through the earlier ones again. How often does that happen if the order is left to chance?',
  ],
  asks: {
    views: VIEWS,
    *steps({ houses }) {
      yield { say: 'Five houses in a valley. One siren has to be heard in all of them.', ...valley(houses, null) }
      yield { say: 'Halfway between two houses that are farthest apart, a reach of 4.47 is enough for both. But (4, 1) is 7.21 away.', ...valley(houses, over(houses[1], houses[4]), { hold: [1, 4] }) }
      yield { say: 'At (7, 5) a reach of 5 is enough for all. Three houses lie exactly on the edge, so no other place is better.', ...valley(houses, [7, 5, 25], { hold: [1, 3, 4], look: 'good' }) }
    },
  },
  hidden: [
    { name: 'A single house', in: { houses: [[-7, 12]] }, breaks: 'Starting with a pair. There is none, and the siren stands at the house with a reach of 0.', catches: ['Forgets circles on two houses'] },
    { name: 'Two houses', in: { houses: [[-3, 4], [4, -1]] }, breaks: 'Waiting for three houses. Here the siren stands halfway, at (0.5, 1.5), which is not a whole place.', catches: ['Forgets circles on two houses'] },
    { name: 'All on one line', in: { houses: [[-6, -4], [3, 2], [9, 6], [0, 0], [3, 2]] }, breaks: 'Dividing by 0. No circle runs through three places on one line, and the two at the ends hold the best one.', catches: ['Puts the siren at the average place'] },
    { name: 'A flat triangle', in: { houses: [[0, 0], [10, 1], [4, 3]] }, breaks: 'Always taking the circle through three houses. The third one lies inside the circle over the other two.', catches: ['Forgets circles on two houses'] },
    { name: 'One step aside', in: { houses: [[-1000, 0], [1000, 0], [1000, 1]] }, breaks: 'A generous allowance for rounding. The third house is only 0.0005 outside the circle over the first two, but the centre moves by 0.5.', catches: ['Moves the siren in smaller and smaller steps'] },
    { name: 'A square, each corner twice', in: { houses: [[1, 1], [7, 3], [5, 9], [-1, 7], [7, 3], [1, 1], [-1, 7], [5, 9]] }, breaks: 'Equal houses and four on one circle. A rounded value puts one of them a tiny bit outside, and a circle through equal places divides by 0.' },
    { name: 'Three that are nearly equally far apart', in: { houses: [[0, 0], [8, 1], [3, 7], [4, 3]] }, breaks: 'Taking the two farthest houses as opposite ends. Then the third corner lies far outside the circle.', catches: ['Takes the two houses farthest apart as the ends', 'Puts the siren in the middle of the box'] },
    { name: 'The corners of the largest valley', in: { houses: [[1000, 1000], [-1000, 1000], [-1000, -1000], [1000, -1000], [999, 3]] }, breaks: 'Rounding at large numbers. Four houses lie on the edge, and the reach is 1,414.2.', catches: ['Lets the circle grow towards the new house only'] },
    { name: 'Sixty on one circle', size: 60, make: (r, n) => ({ houses: r.shuffle(ring(801125)).slice(0, n) }), want: () => [0, 0, Math.sqrt(801125)], breaks: 'Any loop that waits until no house lies outside. All sixty lie on the edge, and rounding decides on which side.', catches: ['Lets the circle grow towards the new house only', 'Puts the siren at the average place'] },
    { name: 'Two hundred houses', size: 200, make: (r, n) => ({ houses: range(0, n).map(() => { const x = r.int(-300, 300), y = r.int(-300, 300); return [x + Math.round(y / 2) + 400, y - 200] }) }), breaks: 'Every guess about the middle. Most houses lie inside, and three at the corners decide.', catches: ['Puts the siren in the middle of the box', 'Puts the siren at the average place'], near: ['every-pair-and-three: python'] },
    { name: 'Largest size, from the middle outwards', size: 100000, make: (r, n) => ({ houses: range(0, n).map(() => { const w = r.int(0, 62831) / 10000, d = Math.sqrt(r.int(0, 1000000)) * 0.99; return [Math.round(d * Math.cos(w)), Math.round(d * Math.sin(w))] }).sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]) }), breaks: 'Putting the houses in without mixing them. In this order each new one tends to lie outside, and everything begins again.', catches: ['every-pair-and-three', 'Lets the circle grow towards the new house only'] },
    { name: 'Largest size, two at the ends', size: 100000, make: (r, n) => ({ houses: r.shuffle([[-1000, -1000], [1000, 1000], ...range(2, n).map(() => [r.int(-900, 900), r.int(-900, 900)])]) }), want: () => [0, 0, Math.sqrt(2000000)], breaks: 'Looking at all pairs. Two houses of 100,000 hold the circle alone, and 5 billion pairs are too many.', catches: ['every-pair-and-three'] },
    { name: 'Largest size, many on the edge', size: 100000, make: (r, n) => { const all = ring(801125); return { houses: r.shuffle(range(0, n).map((i) => (i < all.length ? all[i] : i % 3 ? r.pick(all) : [r.int(-600, 600), r.int(-600, 600)]))) } }, want: () => [0, 0, Math.sqrt(801125)], breaks: 'Comparing without any allowance. More than 60,000 houses lie on the edge, and each one that seems to be outside costs a full round.', catches: ['every-pair-and-three'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Too much work for each house. Most of them only need a single look.', catches: ['every-pair-and-three'] },
  ],
  random(r, n) {
    if (n) return { houses: range(0, n).map(() => [r.int(-1000, 1000), r.int(-1000, 1000)]) }
    return { houses: range(0, r.int(1, 7)).map(() => [r.int(0, 10), r.int(0, 9)]) }
  },
  worst: (n) => { const all = ring(801125); return { houses: range(0, n).map((i) => all[(i * 37) % all.length]) } },

  approaches: [
    {
      id: 'every-pair-and-three',
      name: 'Try every pair and every three houses',
      time: 'O(n⁴)', space: 'O(1)',
      cost: 'There are about n³ / 6 groups of three, and for each circle all n houses are looked at. With 200 houses that is 260 million looks, if none of them stops early.',
      idea: [
        'The best circle is held by houses on its edge. Either two of them are its opposite ends, or three of them lie on the edge. If it was held by less, you could make it smaller.',
        'So there are only so many circles to try: over each pair, with the centre halfway, and through each three. The centre of the second kind is equally far from all three, which gives two equations with one solution, unless the three lie on a line.',
        'Keep the smallest circle that holds all houses. A pair of a house with itself is allowed as well, it stands for a circle with a reach of 0.',
      ],
      right: 'Assume the houses on the edge all lie on one half of it, without both ends of a diameter. Then the centre can move a little towards them, every distance on the edge shrinks, and the circle was not the smallest. So they are spread over more than a half, and two or three of them already are. That circle is among those that are tried.',
      use: 'For a handful of points. The next way uses it for four points at a time.',
      views: VIEWS,
      *steps({ houses }) {
        const n = houses.length
        let best = null, hold = []
        yield { at: 'begin', say: `There are ${(n * (n - 1)) / 2} pairs and ${(n * (n - 1) * (n - 2)) / 6} groups of three. Each of them gives one circle at most.`, vars: {}, ...valley(houses, null) }
        const judge = (c, who) => {
          const out = houses.filter((p) => !inside(c, p)).length, better = !out && (!best || c[2] < best[2])
          if (better) { best = c; hold = who }
          return { better, text: out ? `${out === 1 ? 'One house lies' : `${out} houses lie`} outside.` : better ? `It holds all houses. The best so far, with a reach of ${show(Math.sqrt(c[2]))}.` : 'It holds all houses, but it is not smaller.' }
        }
        for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
          const c = over(houses[i], houses[j]), { better, text } = judge(c, [i, j])
          if (i !== j || n === 1) yield { at: better ? ['pair', 'best'] : 'pair', say: `${i === j ? `Only ${name(houses[i])}` : `Over ${name(houses[i])} and ${name(houses[j])}`}: centre ${name(c)}. ${text}`, vars: { i, j, ...(best ? { reach: Math.round(Math.sqrt(best[2]) * 100) / 100 } : {}) }, ...valley(houses, c, { hold: [i, j], look: better ? 'good' : 'now' }) }
          for (let k = 0; k < j; k++) {
            const d = through(houses[i], houses[j], houses[k]), who = [i, j, k].map((q) => name(houses[q])).join(', ')
            if (i === j) continue
            if (!d) { yield { at: 'three', say: `${who} lie on one line. No circle runs through all three.`, vars: { i, j, k }, ...valley(houses, null, { tone: { now: [i, j, k] } }) }; continue }
            const t = judge(d, [i, j, k])
            yield { at: t.better ? ['three', 'best'] : 'three', say: `Through ${who}: centre ${name(d)}. ${t.text}`, vars: { i, j, k, ...(best ? { reach: Math.round(Math.sqrt(best[2]) * 100) / 100 } : {}) }, ...valley(houses, Math.abs(d[0]) + Math.abs(d[1]) < 40 ? d : null, { hold: [i, j, k], look: t.better ? 'good' : 'now' }) }
          }
        }
        yield { at: 'done', say: `All circles were tried. The siren stands at ${name(best)} and reaches ${show(Math.sqrt(best[2]))} far.`, vars: { reach: Math.round(Math.sqrt(best[2]) * 100) / 100 }, ...valley(houses, best, { hold, look: 'good' }) }
        return [best[0], best[1], Math.sqrt(best[2])]
      },
      code: {
        python: `
from math import sqrt

def through(a, b, c):                    # centre and squared radius, or None
    p, q, r, s = b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]
    d = 2 * (p * s - q * r)
    if d == 0:
        return None                      # all three lie on one line
    u, v = p * p + q * q, r * r + s * s
    x, y = (s * u - q * v) / d, (p * v - r * u) / d
    return a[0] + x, a[1] + y, x * x + y * y

def place_siren(houses):
    best = (0, 0, float('inf'))                              #@ begin

    def test(c):
        nonlocal best
        x, y, limit = c[0], c[1], c[2] + 1e-8
        if all((u - x) ** 2 + (v - y) ** 2 <= limit for u, v in houses) and c[2] < best[2]:
            best = c                                         #@ best

    for i, a in enumerate(houses):
        for j, b in enumerate(houses[:i + 1]):
            x, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2      #@ pair
            test((x, y, (a[0] - x) ** 2 + (a[1] - y) ** 2))  #@ pair
            for c in houses[:j]:
                circle = through(a, b, c)                    #@ three
                if circle:                                   #@ three
                    test(circle)
    return [best[0], best[1], sqrt(best[2])]                 #@ done
`,
        js: `
function through(a, b, c) {              // centre and squared radius, or null
  const p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
  const d = 2 * (p * s - q * r);
  if (d === 0) return null;              // all three lie on one line
  const u = p * p + q * q, v = r * r + s * s;
  const x = (s * u - q * v) / d, y = (p * v - r * u) / d;
  return [a[0] + x, a[1] + y, x * x + y * y];
}

function placeSiren(houses) {
  let best = [0, 0, Infinity];                               //@ begin
  const test = (c) => {
    for (const p of houses) {
      if ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 > c[2] + 1e-8) return;
    }
    if (c[2] < best[2]) {
      best = c;                                              //@ best
    }
  };
  for (let i = 0; i < houses.length; i++) {
    for (let j = 0; j <= i; j++) {
      const a = houses[i], b = houses[j];
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;    //@ pair
      test([x, y, (a[0] - x) ** 2 + (a[1] - y) ** 2]);       //@ pair
      for (let k = 0; k < j; k++) {
        const circle = through(a, b, houses[k]);             //@ three
        if (circle) test(circle);                            //@ three
      }
    }
  }
  return [best[0], best[1], Math.sqrt(best[2])];             //@ done
}
`,
        java: `
class Solution {
  static double[] through(int[] a, int[] b, int[] c) {     // centre and squared radius
    double p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
    double d = 2 * (p * s - q * r);
    if (d == 0) return null;             // all three lie on one line
    double u = p * p + q * q, v = r * r + s * s;
    double x = (s * u - q * v) / d, y = (p * v - r * u) / d;
    return new double[] {a[0] + x, a[1] + y, x * x + y * y};
  }

  static double[] better(int[][] houses, double[] c, double[] best) {
    for (int[] p : houses) {
      double dx = p[0] - c[0], dy = p[1] - c[1];
      if (dx * dx + dy * dy > c[2] + 1e-8) return best;
    }
    return c[2] < best[2] ? c : best;                        //@ best
  }

  static double[] placeSiren(int[][] houses) {
    double[] best = {0, 0, Double.MAX_VALUE};                //@ begin
    for (int i = 0; i < houses.length; i++) {
      for (int j = 0; j <= i; j++) {
        int[] a = houses[i], b = houses[j];
        double x = (a[0] + b[0]) / 2.0, y = (a[1] + b[1]) / 2.0;              //@ pair
        double square = (a[0] - x) * (a[0] - x) + (a[1] - y) * (a[1] - y);
        best = better(houses, new double[] {x, y, square}, best);             //@ pair
        for (int k = 0; k < j; k++) {
          double[] circle = through(a, b, houses[k]);        //@ three
          if (circle != null) best = better(houses, circle, best);            //@ three
        }
      }
    }
    return new double[] {best[0], best[1], Math.sqrt(best[2])};               //@ done
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

struct Circle { double x, y, square; };  // squared radius, below 0 if there is none

Circle through(const vector<int>& a, const vector<int>& b, const vector<int>& c) {
  double p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
  double d = 2 * (p * s - q * r);
  if (d == 0) return {0, 0, -1};         // all three lie on one line
  double u = p * p + q * q, v = r * r + s * s;
  double x = (s * u - q * v) / d, y = (p * v - r * u) / d;
  return {a[0] + x, a[1] + y, x * x + y * y};
}

vector<double> placeSiren(const vector<vector<int>>& houses) {
  Circle best{0, 0, 1e18};                                   //@ begin
  auto test = [&](const Circle& c) {
    for (const auto& p : houses) {
      double dx = p[0] - c.x, dy = p[1] - c.y;
      if (dx * dx + dy * dy > c.square + 1e-8) return;
    }
    if (c.square < best.square) {
      best = c;                                              //@ best
    }
  };
  int n = houses.size();
  for (int i = 0; i < n; i++) {
    for (int j = 0; j <= i; j++) {
      const auto &a = houses[i], &b = houses[j];
      double x = (a[0] + b[0]) / 2.0, y = (a[1] + b[1]) / 2.0;  //@ pair
      test({x, y, (a[0] - x) * (a[0] - x) + (a[1] - y) * (a[1] - y)});        //@ pair
      for (int k = 0; k < j; k++) {
        Circle circle = through(a, b, houses[k]);            //@ three
        if (circle.square >= 0) test(circle);                //@ three
      }
    }
  }
  return {best.x, best.y, sqrt(best.square)};                //@ done
}
`,
      },
    },
    {
      id: 'take-in-the-farthest',
      name: 'Take in the farthest house, again and again',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'Each round looks once at all n houses and then solves the question for at most four of them. How many rounds k there are depends on the places. For 100,000 houses it is mostly fewer than ten, but no small limit is known for it.',
      idea: [
        'Begin with a circle that is much too small, a single house with a reach of 0. Then look for the house that lies farthest from its centre. If even this one is inside, the circle holds all of them.',
        'If not, the farthest house has to come in. Take it together with the houses that held the circle so far, and find the smallest circle around these few by trying all pairs and threes.',
        'After that keep only the houses that lie on the edge of the new circle. Two different circles share at most two places, so together with the new house at most three stay.',
      ],
      right: 'Each circle is the smallest one around a few of the houses, so the true answer is never smaller. And each new circle is larger than the one before, as the old one was the only smallest one for its houses and missed the new house. So no group comes twice, and the search ends. At the end the circle holds all houses, and it cannot be too large.',
      use: 'If the data is large and you can only read it from the front to the end. Each round is one pass.',
      views: VIEWS,
      *steps({ houses }) {
        let edge = [0], c = [houses[0][0], houses[0][1], 0]
        yield { at: 'begin', say: `Begin with the siren at the first house ${name(c)} and a reach of 0.`, vars: { reach: 0 }, ...valley(houses, c) }
        for (;;) {
          let far = 0
          houses.forEach((p, i) => { if (square(c, p) > square(c, houses[far])) far = i })
          const reach = Math.round(Math.sqrt(c[2]) * 100) / 100
          if (inside(c, houses[far])) { yield { at: ['look', 'done'], say: `No house is farther away than the reach of ${show(Math.sqrt(c[2]))}. So the circle holds all of them, and the siren stays at ${name(c)}.`, vars: { reach }, ...valley(houses, c, { hold: edge, look: 'good' }) }; break }
          yield { at: 'look', say: `The farthest house is ${name(houses[far])}, ${show(Math.sqrt(square(c, houses[far])))} away. The reach is only ${show(Math.sqrt(c[2]))}.`, vars: { reach }, ...valley(houses, c, { hold: edge, tone: { pair: [far] } }) }
          const few = [...edge, far]
          c = small(few.map((i) => houses[i]))
          edge = few.filter((i, k) => square(c, houses[i]) > c[2] - 1e-8 && few.findIndex((j) => String(houses[j]) === String(houses[i])) === k)
          yield { at: ['grow', 'keep'], say: `The smallest circle around ${few.map((i) => name(houses[i])).join(', ')} has its centre at ${name(c)} and a reach of ${show(Math.sqrt(c[2]))}. ${edge.length} of them lie on its edge.`, vars: { reach: Math.round(Math.sqrt(c[2]) * 100) / 100 }, ...valley(houses, c, { hold: edge }) }
        }
        return [c[0], c[1], Math.sqrt(c[2])]
      },
      code: {
        python: `
from math import sqrt

def through(a, b, c):                    # centre and squared radius, or None
    p, q, r, s = b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]
    d = 2 * (p * s - q * r)
    if d == 0:
        return None
    u, v = p * p + q * q, r * r + s * s
    x, y = (s * u - q * v) / d, (p * v - r * u) / d
    return a[0] + x, a[1] + y, x * x + y * y

def distance(c, p):
    return (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2

def smallest(few):                       # for at most four houses, by trying everything
    circles = []
    for i, a in enumerate(few):
        for j, b in enumerate(few[:i]):
            x, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            circles.append((x, y, distance((x, y), a)))
            circles += [through(a, b, c) for c in few[:j]]
    fits = [c for c in circles if c and all(distance(c, p) <= c[2] + 1e-8 for p in few)]
    return min(fits, key=lambda c: c[2])

def place_siren(houses):
    edge, c = [houses[0]], (houses[0][0], houses[0][1], 0)   #@ begin
    while True:
        x, y = c[0], c[1]
        away = [(u - x) ** 2 + (v - y) ** 2 for u, v in houses]  #@ look
        most = max(away)                                     #@ look
        if most <= c[2] + 1e-8:
            return [x, y, sqrt(c[2])]                        #@ done
        edge.append(houses[away.index(most)])
        c = smallest(edge)                                   #@ grow
        edge = [p for p in edge if distance(c, p) > c[2] - 1e-8]  #@ keep
`,
        js: `
function through(a, b, c) {              // centre and squared radius, or null
  const p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
  const d = 2 * (p * s - q * r);
  if (d === 0) return null;
  const u = p * p + q * q, v = r * r + s * s;
  const x = (s * u - q * v) / d, y = (p * v - r * u) / d;
  return [a[0] + x, a[1] + y, x * x + y * y];
}

const distance = (c, p) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2;

function smallest(few) {                 // for at most four houses, by trying everything
  let best = null;
  const test = (c) => {
    if (!c || (best && best[2] <= c[2])) return;
    if (few.every((p) => distance(c, p) <= c[2] + 1e-8)) best = c;
  };
  few.forEach((a, i) => few.slice(0, i).forEach((b, j) => {
    const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    test([x, y, distance([x, y], a)]);
    few.slice(0, j).forEach((c) => test(through(a, b, c)));
  }));
  return best;
}

function placeSiren(houses) {
  let edge = [houses[0]], c = [houses[0][0], houses[0][1], 0];                //@ begin
  while (true) {
    let far = houses[0];
    for (const p of houses) if (distance(c, p) > distance(c, far)) far = p;   //@ look
    if (distance(c, far) <= c[2] + 1e-8) {
      return [c[0], c[1], Math.sqrt(c[2])];                                   //@ done
    }
    edge.push(far);
    c = smallest(edge);                                                       //@ grow
    edge = edge.filter((p) => distance(c, p) > c[2] - 1e-8);                  //@ keep
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] through(int[] a, int[] b, int[] c) {     // centre and squared radius
    double p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
    double d = 2 * (p * s - q * r);
    if (d == 0) return null;
    double u = p * p + q * q, v = r * r + s * s;
    double x = (s * u - q * v) / d, y = (p * v - r * u) / d;
    return new double[] {a[0] + x, a[1] + y, x * x + y * y};
  }

  static double distance(double[] c, int[] p) {
    return (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]);
  }

  static double[] better(List<int[]> few, double[] c, double[] best) {
    if (c == null) return best;
    for (int[] p : few) if (distance(c, p) > c[2] + 1e-8) return best;
    return best == null || c[2] < best[2] ? c : best;
  }

  static double[] smallest(List<int[]> few) {              // for at most four houses
    double[] best = null;
    for (int i = 0; i < few.size(); i++) {
      for (int j = 0; j < i; j++) {
        int[] a = few.get(i), b = few.get(j);
        double[] c = {(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0, 0};
        c[2] = distance(c, a);
        best = better(few, c, best);
        for (int k = 0; k < j; k++) best = better(few, through(a, b, few.get(k)), best);
      }
    }
    return best;
  }

  static double[] placeSiren(int[][] houses) {
    List<int[]> edge = new ArrayList<>(List.of(houses[0]));                   //@ begin
    double[] c = {houses[0][0], houses[0][1], 0};                             //@ begin
    while (true) {
      int[] far = houses[0];
      for (int[] p : houses) if (distance(c, p) > distance(c, far)) far = p;  //@ look
      if (distance(c, far) <= c[2] + 1e-8) {
        return new double[] {c[0], c[1], Math.sqrt(c[2])};                    //@ done
      }
      edge.add(far);
      c = smallest(edge);                                    //@ grow
      double[] now = c;
      edge.removeIf(p -> distance(now, p) <= now[2] - 1e-8);                  //@ keep
    }
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

using House = vector<int>;
struct Circle { double x, y, square; };  // squared radius, below 0 if there is none

Circle through(const House& a, const House& b, const House& c) {
  double p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
  double d = 2 * (p * s - q * r);
  if (d == 0) return {0, 0, -1};
  double u = p * p + q * q, v = r * r + s * s;
  double x = (s * u - q * v) / d, y = (p * v - r * u) / d;
  return {a[0] + x, a[1] + y, x * x + y * y};
}

double distance(const Circle& c, const House& p) {
  return (p[0] - c.x) * (p[0] - c.x) + (p[1] - c.y) * (p[1] - c.y);
}

Circle smallest(const vector<House>& few) {  // for at most four houses
  Circle best{0, 0, 1e18};
  auto test = [&](const Circle& c) {
    for (const auto& p : few) if (distance(c, p) > c.square + 1e-8) return;
    if (c.square >= 0 && c.square < best.square) best = c;
  };
  for (size_t i = 0; i < few.size(); i++) {
    for (size_t j = 0; j < i; j++) {
      const House &a = few[i], &b = few[j];
      Circle c{(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0, 0};
      c.square = distance(c, a);
      test(c);
      for (size_t k = 0; k < j; k++) test(through(a, b, few[k]));
    }
  }
  return best;
}

vector<double> placeSiren(const vector<vector<int>>& houses) {
  vector<House> edge = {houses[0]}, kept;                    //@ begin
  Circle c{(double) houses[0][0], (double) houses[0][1], 0};  //@ begin
  while (true) {
    size_t far = 0;
    for (size_t i = 0; i < houses.size(); i++) {             //@ look
      if (distance(c, houses[i]) > distance(c, houses[far])) far = i;         //@ look
    }
    if (distance(c, houses[far]) <= c.square + 1e-8) {
      return {c.x, c.y, sqrt(c.square)};                     //@ done
    }
    edge.push_back(houses[far]);
    c = smallest(edge);                                      //@ grow
    kept.clear();
    for (const auto& p : edge) if (distance(c, p) > c.square - 1e-8) kept.push_back(p);  //@ keep
    edge = kept;
  }
}
`,
      },
    },
    {
      id: 'mix-and-put-in',
      name: 'Mix the houses and put them in one by one',
      time: 'O(n)', space: 'O(n)',
      cost: 'The last of i mixed houses holds the circle with a chance of 3 in i at most, and only then the earlier ones are looked at again. So each house causes about three more looks, and those cause some more inside. On average that is about ten looks per house.',
      idea: [
        'Put the houses in one after the other and keep the smallest circle around those that are in. If the next one lies inside, nothing has to be done.',
        'If it lies outside, it is on the edge of the new circle. So begin anew with this house alone and go through the earlier ones. Now the question is easier, as one house on the edge is known.',
        'If one of these lies outside, it is on the edge as well. Begin once more with the circle over both, and go through those before it. If a third one lies outside, the three settle the circle.',
        'That would be slow if every house lay outside. So mix them first. Then it hardly ever happens towards the end, no matter which places you get.',
      ],
      right: 'Assume the new house is outside the old circle, but inside the new one and not on its edge. Then the old and the new circle could be moved into each other step by step, and on the way there would be a smaller circle that holds all houses. So it lies on the edge. The same holds for the second and the third house. And it does not matter for the answer in which order they come, only for the time.',
      use: 'For large sets of points, and in the same form for spheres around points in space. The trick with the mixing also helps for other questions that only few items decide.',
      views: VIEWS,
      *steps({ houses }) {
        // The picture takes the order as it came out of the mixing
        const p = houses, n = p.length
        let c = [p[0][0], p[0][1], 0], hold = [0]
        const reach = () => Math.round(Math.sqrt(c[2]) * 100) / 100
        yield { at: ['mix', 'begin'], say: `Mix the houses. Let this be the order that came out, and begin with ${name(p[0])} and a reach of 0.`, vars: { reach: 0 }, ...valley(houses, c) }
        for (let i = 0; i < n; i++) {
          if (inside(c, p[i])) { if (i) yield { at: 'first', say: `${name(p[i])} is ${show(Math.sqrt(square(c, p[i])))} away and lies inside. Nothing changes.`, vars: { i, reach: reach() }, ...valley(houses, c, { hold, tone: { pair: [i] } }) }; continue }
          const old = show(Math.sqrt(square(c, p[i])))
          c = [p[i][0], p[i][1], 0]; hold = [i]
          yield { at: ['first', 'one'], say: `${name(p[i])} was ${old} away, so it lay outside. It is on the edge of the new circle: begin anew with this house.`, vars: { i, reach: 0 }, ...valley(houses, c, { hold, tone: { pair: [i] } }) }
          for (let j = 0; j < i; j++) {
            if (inside(c, p[j])) { yield { at: 'second', say: `${name(p[j])} lies inside.`, vars: { i, j, reach: reach() }, ...valley(houses, c, { hold, tone: { pair: [j] } }) }; continue }
            c = over(p[i], p[j]); hold = [i, j]
            yield { at: ['second', 'two'], say: `${name(p[j])} lies outside, so it is on the edge as well. The circle over both has its centre at ${name(c)} and a reach of ${show(Math.sqrt(c[2]))}.`, vars: { i, j, reach: reach() }, ...valley(houses, c, { hold }) }
            for (let k = 0; k < j; k++) {
              if (inside(c, p[k])) { yield { at: 'third', say: `${name(p[k])} lies inside.`, vars: { i, j, k, reach: reach() }, ...valley(houses, c, { hold, tone: { pair: [k] } }) }; continue }
              c = through(p[i], p[j], p[k]); hold = [i, j, k]
              yield { at: ['third', 'three'], say: `${name(p[k])} lies outside. The circle through ${name(p[i])}, ${name(p[j])} and ${name(p[k])} has its centre at ${name(c)} and a reach of ${show(Math.sqrt(c[2]))}.`, vars: { i, j, k, reach: reach() }, ...valley(houses, c, { hold }) }
            }
          }
        }
        yield { at: 'done', say: `All houses are in. The siren stands at ${name(c)} and reaches ${show(Math.sqrt(c[2]))} far.`, vars: { reach: reach() }, ...valley(houses, c, { hold, look: 'good' }) }
        return [c[0], c[1], Math.sqrt(c[2])]
      },
      code: {
        python: `
from math import sqrt
from random import shuffle

def through(a, b, c):                    # centre and squared radius
    p, q, r, s = b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]
    d = 2 * (p * s - q * r)
    u, v = p * p + q * q, r * r + s * s
    x, y = (s * u - q * v) / d, (p * v - r * u) / d
    return a[0] + x, a[1] + y, x * x + y * y

def place_siren(houses):
    p = houses[:]
    shuffle(p)                                               #@ mix
    (x, y), square = p[0], 0                                 #@ begin
    for i, (a, b) in enumerate(p):
        if (a - x) ** 2 + (b - y) ** 2 <= square + 1e-8:     #@ first
            continue
        x, y, square = a, b, 0                               #@ one
        for j, (c, d) in enumerate(p[:i]):
            if (c - x) ** 2 + (d - y) ** 2 <= square + 1e-8:  #@ second
                continue
            x, y = (a + c) / 2, (b + d) / 2                  #@ two
            square = (a - x) ** 2 + (b - y) ** 2             #@ two
            for e, f in p[:j]:
                if (e - x) ** 2 + (f - y) ** 2 > square + 1e-8:            #@ third
                    x, y, square = through((a, b), (c, d), (e, f))         #@ three
    return [x, y, sqrt(square)]                              #@ done
`,
        js: `
function through(a, b, c) {              // centre and squared radius
  const p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
  const d = 2 * (p * s - q * r), u = p * p + q * q, v = r * r + s * s;
  const x = (s * u - q * v) / d, y = (p * v - r * u) / d;
  return [a[0] + x, a[1] + y, x * x + y * y];
}

function over(a, b) {                    // a and b are opposite ends
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  return [x, y, (a[0] - x) ** 2 + (a[1] - y) ** 2];
}

const outside = (c, p) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 > c[2] + 1e-8;

function placeSiren(houses) {
  const p = [...houses];
  for (let i = p.length - 1; i > 0; i--) {                   //@ mix
    const j = Math.floor(Math.random() * (i + 1));           //@ mix
    [p[i], p[j]] = [p[j], p[i]];                             //@ mix
  }
  let c = [p[0][0], p[0][1], 0];                             //@ begin
  for (let i = 0; i < p.length; i++) {
    if (!outside(c, p[i])) continue;                         //@ first
    c = [p[i][0], p[i][1], 0];                               //@ one
    for (let j = 0; j < i; j++) {
      if (!outside(c, p[j])) continue;                       //@ second
      c = over(p[i], p[j]);                                  //@ two
      for (let k = 0; k < j; k++) {
        if (!outside(c, p[k])) continue;                     //@ third
        c = through(p[i], p[j], p[k]);                       //@ three
      }
    }
  }
  return [c[0], c[1], Math.sqrt(c[2])];                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] through(int[] a, int[] b, int[] c) {     // centre and squared radius
    double p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
    double d = 2 * (p * s - q * r), u = p * p + q * q, v = r * r + s * s;
    double x = (s * u - q * v) / d, y = (p * v - r * u) / d;
    return new double[] {a[0] + x, a[1] + y, x * x + y * y};
  }

  static double distance(double[] c, int[] p) {
    return (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]);
  }

  static double[] over(int[] a, int[] b) {                 // a and b are opposite ends
    double[] c = {(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0, 0};
    c[2] = distance(c, a);
    return c;
  }

  static boolean inside(double[] c, int[] p) {
    return distance(c, p) <= c[2] + 1e-8;
  }

  static double[] placeSiren(int[][] houses) {
    List<int[]> mixed = new ArrayList<>(Arrays.asList(houses));
    Collections.shuffle(mixed);                              //@ mix
    int[][] p = mixed.toArray(new int[0][]);
    double[] c = {p[0][0], p[0][1], 0};                      //@ begin
    for (int i = 0; i < p.length; i++) {
      if (inside(c, p[i])) continue;                         //@ first
      c = new double[] {p[i][0], p[i][1], 0};                //@ one
      for (int j = 0; j < i; j++) {
        if (inside(c, p[j])) continue;                       //@ second
        c = over(p[i], p[j]);                                //@ two
        for (int k = 0; k < j; k++) {
          if (inside(c, p[k])) continue;                     //@ third
          c = through(p[i], p[j], p[k]);                     //@ three
        }
      }
    }
    return new double[] {c[0], c[1], Math.sqrt(c[2])};       //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <chrono>
#include <cmath>
#include <random>
#include <vector>
using namespace std;

using House = vector<int>;
struct Circle { double x, y, square; };  // the square of the radius

Circle through(const House& a, const House& b, const House& c) {
  double p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1];
  double d = 2 * (p * s - q * r), u = p * p + q * q, v = r * r + s * s;
  double x = (s * u - q * v) / d, y = (p * v - r * u) / d;
  return {a[0] + x, a[1] + y, x * x + y * y};
}

Circle over(const House& a, const House& b) {  // a and b are opposite ends
  double x = (a[0] + b[0]) / 2.0, y = (a[1] + b[1]) / 2.0;
  return {x, y, (a[0] - x) * (a[0] - x) + (a[1] - y) * (a[1] - y)};
}

bool inside(const Circle& c, const House& p) {
  double dx = p[0] - c.x, dy = p[1] - c.y;
  return dx * dx + dy * dy <= c.square + 1e-8;
}

vector<double> placeSiren(const vector<vector<int>>& houses) {
  auto p = houses;
  mt19937 chance(chrono::steady_clock::now().time_since_epoch().count());
  shuffle(p.begin(), p.end(), chance);                       //@ mix
  Circle c{(double) p[0][0], (double) p[0][1], 0};           //@ begin
  for (size_t i = 0; i < p.size(); i++) {
    if (inside(c, p[i])) continue;                           //@ first
    c = {(double) p[i][0], (double) p[i][1], 0};             //@ one
    for (size_t j = 0; j < i; j++) {
      if (inside(c, p[j])) continue;                         //@ second
      c = over(p[i], p[j]);                                  //@ two
      for (size_t k = 0; k < j; k++) {
        if (inside(c, p[k])) continue;                       //@ third
        c = through(p[i], p[j], p[k]);                       //@ three
      }
    }
  }
  return {c.x, c.y, sqrt(c.square)};                         //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the two houses farthest apart as the ends',
      js: `
function placeSiren(houses) {
  const p = houses.slice(0, 2000);
  let most = -1, best;
  for (const a of p) for (const b of p) {
    const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    if (d > most) { most = d; best = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.sqrt(d) / 2]; }
  }
  return best;
}
`,
    },
    {
      name: 'Puts the siren in the middle of the box',
      js: `
function placeSiren(houses) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of houses) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  const x = (a + c) / 2, y = (b + d) / 2;
  let r = 0;
  for (const p of houses) r = Math.max(r, Math.hypot(p[0] - x, p[1] - y));
  return [x, y, r];
}
`,
    },
    {
      name: 'Puts the siren at the average place',
      js: `
function placeSiren(houses) {
  let x = 0, y = 0, r = 0;
  for (const p of houses) { x += p[0] / houses.length; y += p[1] / houses.length; }
  for (const p of houses) r = Math.max(r, Math.hypot(p[0] - x, p[1] - y));
  return [x, y, r];
}
`,
    },
    {
      name: 'Forgets circles on two houses',
      js: `
function placeSiren(houses) {
  let best = [0, 0, Infinity];
  if (houses.length > 70) return best;
  for (const a of houses) for (const b of houses) for (const c of houses) {
    const p = b[0] - a[0], q = b[1] - a[1], r = c[0] - a[0], s = c[1] - a[1], d = 2 * (p * s - q * r);
    if (d <= 0) continue;
    const u = p * p + q * q, v = r * r + s * s, x = (s * u - q * v) / d, y = (p * v - r * u) / d, far = x * x + y * y;
    if (far < best[2] && houses.every((h) => (h[0] - a[0] - x) ** 2 + (h[1] - a[1] - y) ** 2 <= far + 1e-8)) best = [a[0] + x, a[1] + y, far];
  }
  return [best[0], best[1], Math.sqrt(best[2])];
}
`,
    },
    {
      name: 'Lets the circle grow towards the new house only',
      js: `
function placeSiren(houses) {
  let [x, y] = houses[0], r = 0;
  for (const [u, v] of houses) {
    const d = Math.hypot(u - x, v - y);
    if (d <= r) continue;
    const next = (r + d) / 2;
    x += ((u - x) * (next - r)) / d;
    y += ((v - y) * (next - r)) / d;
    r = next;
  }
  return [x, y, r];
}
`,
    },
    {
      name: 'Moves the siren in smaller and smaller steps',
      js: `
function placeSiren(houses) {
  let x = 0, y = 0, far;
  for (const p of houses) { x += p[0] / houses.length; y += p[1] / houses.length; }
  const rounds = houses.length > 1000 ? 20 : 3000;
  for (let k = 1; k <= rounds; k++) {
    far = houses[0];
    for (const p of houses) if ((p[0] - x) ** 2 + (p[1] - y) ** 2 > (far[0] - x) ** 2 + (far[1] - y) ** 2) far = p;
    x += (far[0] - x) / (k + 1);
    y += (far[1] - y) / (k + 1);
  }
  let r = 0;
  for (const p of houses) r = Math.max(r, Math.hypot(p[0] - x, p[1] - y));
  return [x, y, r];
}
`,
    },
  ],
  mistakes: [
    { title: 'The two houses farthest apart', text: 'The circle has to hold them, but they do not have to be its opposite ends. In a triangle with three equal sides each pair is equally far apart, and the circle over one pair misses the third corner.', wrong: 'Takes the two houses farthest apart as the ends', shows: { houses: [[1, 1], [9, 2], [4, 8]] } },
    { title: 'Growing without looking back', text: 'If the circle only grows towards each new house, it holds all of them at the end, but it is too large. A new house on the edge means that the earlier ones have to be asked again.', wrong: 'Lets the circle grow towards the new house only', shows: { houses: [[8, 3], [4, 9], [9, 6], [4, 1], [12, 5]] } },
    { title: 'Three houses are not always needed', text: 'In a triangle with a wide angle the circle through all three corners is far too large. The circle over the longest side holds the third corner as well.', wrong: 'Forgets circles on two houses', shows: { houses: [[0, 0], [10, 1], [4, 3]] } },
    { title: 'Putting them in without mixing', text: 'The answer stays right, but the time does not. If the houses come from the middle outwards, every new one lies outside, and each time the work begins anew. Mixing costs one pass and makes every order harmless.' },
    { title: 'An allowance that is too large', text: 'A house on the edge can seem to be outside by a tiny rounding error, so a small allowance is needed. But if you let in a house that is 0.001 outside, the centre can be wrong by more than 0.5.' },
  ],
  questions: [
    { q: 'Why is there only one smallest circle?', a: 'If two circles of the same size held all houses, all houses would lie where the two overlap. This piece fits into a smaller circle, with its centre halfway between the two. So neither of them was the smallest.' },
    { q: 'What if the mixing comes out badly?', a: 'Then it takes longer, and the answer is still right. For many houses a really bad order is so unlikely that it never happens in practice. And nobody can prepare an input against you, as the order is new each time.' },
    { q: 'Why does the code compare squares?', a: 'A root costs time and adds a rounding error, and for a comparison the squares are just as good. Only the reach at the end needs one root.' },
    { q: 'Does it work with circles that must hold other circles?', a: 'The idea stays, but the small cases get harder: instead of a circle through three places you need one that touches three circles. And the rule that an outside item lies on the new edge has to be proven anew for them.' },
  ],
  related: ['two-points-that-are-farthest-apart', 'smallest-fence-around-points', 'most-points-within-sight'],
}
