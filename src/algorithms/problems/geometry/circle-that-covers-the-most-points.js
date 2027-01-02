const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const show = (v) => String(Math.round(v * 10) / 10).replace('-', '−')
const name = ([x, y]) => `(${show(x)}, ${show(y)})`
const some = (n) => `${n} ${n === 1 ? 'raisin' : 'raisins'}`
const square = (a, b) => (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2
const degrees = (w) => Math.round((w * 180) / Math.PI)
// Which raisins lie under a cutter whose middle is m away from raisin a?
const under = (raisins, radius, a, m) => range(0, raisins.length).filter((i) => (raisins[i][0] - a[0] - m[0]) ** 2 + (raisins[i][1] - a[1] - m[1]) ** 2 <= radius * radius + 1e-9)
function middles(a, b, radius) {
  const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, h = Math.sqrt((4 * radius * radius - q) / (4 * q))
  return [[dx / 2 - dy * h, dy / 2 + dx * h], [dx / 2 + dy * h, dy / 2 - dx * h]]
}
const ring = (r) => range(-r, r + 1).flatMap((x) => { const y = Math.round(Math.sqrt(r * r - x * x)); return x * x + y * y !== r * r ? [] : y ? [[x, y], [x, -y]] : [[x, 0]] })
const DOUGH = { dough: { type: 'plane', label: 'raisins, and the middle of the cutter' } }
// The middle of the cutter is the last point. Lines lead to the raisins on its edge
const dough = (raisins, m, { hold = [], got = [], look = 'pair', tone = {} } = {}) => ({
  points: m ? [...raisins, [Math.round(m[0] * 10) / 10, Math.round(m[1] * 10) / 10]] : raisins,
  lines: m ? hold.map((i) => [raisins.length, i, 'now']) : [],
  tone: { [look]: got.filter((i) => look === 'good' || !hold.includes(i)), ...(look === 'good' ? {} : { now: hold }), ...(m ? { kept: [raisins.length] } : {}), ...tone },
})

export default {
  rank: 30026,
  title: 'Circle that covers the most points',
  known: ['angular sweep'],
  also: ['maximum points inside a circle of given radius', 'best position for a disk', 'maximum number of darts inside a dartboard', 'fixed radius circle with most points'],
  level: 'very hard',
  sections: ['sliding-window', 'sorting'],
  parts: { geometry: 'circles', 'sliding-window': 'counts-in-a-window', sorting: 'custom-order' },
  tags: ['geometry', 'sweep line', 'sorting', 'counting'],
  topics: [],
  about: 'A circle of fixed size may be put down anywhere, once. Find the largest number of points it can cover.',

  task: [
    'Dough is rolled out on a very large table. `raisins` holds the place `[x, y]` of every raisin in it, and several raisins can have the same place.',
    'You cut out one round biscuit. The cutter has the radius `radius`, and you may press it down anywhere, also with its middle between whole places. A raisin exactly on the edge is part of the biscuit.',
    'Return the largest number of raisins that one biscuit can get.',
  ],
  call: {
    name: 'mostRaisins',
    takes: {
      raisins: { type: 'int[][]', label: 'Places of the raisins', min: -1000000, max: 1000000, least: 1, upTo: 1200, wide: 2, most: 7 },
      radius: { type: 'int', label: 'Radius of the cutter', min: 1, max: 50 },
    },
    gives: 'int',
    valid({ raisins }) { if (raisins.some((p) => p.length !== 2)) return 'Every raisin needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { raisins: [[7, 7], [2, 6], [4, 2], [0, 1], [0, 3], [11, 3], [5, 4]], radius: 3 }, out: 5, why: 'With the middle near (2.1, 3.1) the cutter gets (2, 6), (4, 2), (0, 1), (0, 3) and (5, 4). No place gives it six.' },
    { in: { raisins: [[0, 0], [6, 8], [6, 8], [-5, 3]], radius: 5 }, out: 3, why: '(0, 0) and (6, 8) are 10 apart, exactly as far as the cutter is wide. With the middle at (3, 4) it gets both, and the second raisin at (6, 8) as well.' },
    { in: { raisins: [[-4, 2], [3, 9], [10, -1]], radius: 2 }, out: 1, why: 'The raisins are too far apart. No biscuit gets two of them.' },
  ],
  limits: [
    { is: '1 to 1,200 raisins', so: 'There are 719,400 pairs, and two cutters through each. To count all raisins for each of them takes 1.7 billion looks.' },
    { is: 'radius from 1 to 50, whole', so: 'Two angles in this task are equal or differ by more than 0.0000000007 (in radians). So 0.0000000001 is a safe allowance for rounding.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'The square of a distance can reach 8 trillion, which does not fit into 32 bits.' },
  ],
  hints: [
    'There are infinitely many places for the cutter. Take a good one and push the cutter to the right, until the first raisin is about to fall out. What do you know about this raisin?',
    'So one raisin is on the edge. Hold the cutter there, and turn it around this raisin. When does another raisin get under it, and when does it come out again?',
    'Each other raisin is covered from one angle to another. Now it is a question about ranges on a line: where do the most of them meet?',
  ],
  asks: {
    views: DOUGH,
    *steps({ raisins, radius }) {
      const good = middles(raisins[1], raisins[3], radius).map((m) => ({ m, got: under(raisins, radius, raisins[1], m) })).find(({ got }) => got.length === 5)
      yield { say: `Seven raisins in the dough. The cutter has a radius of ${radius}, so it is 6 wide.`, dough: dough(raisins, null) }
      yield { say: 'With its middle right on the raisin (5, 4) it gets only one more, (4, 2).', dough: dough(raisins, null, { got: under(raisins, radius, raisins[6], [0, 0]) }) }
      yield { say: `At ${name([2 + good.m[0], 6 + good.m[1]])} it gets five. Raisins on the edge count.`, dough: dough(raisins, [2 + good.m[0], 6 + good.m[1]], { got: good.got, look: 'good' }) }
    },
  },
  hidden: [
    { name: 'A single raisin', in: { raisins: [[8, -3]], radius: 4 }, breaks: 'Waiting for a pair. There is none, and the biscuit still gets one raisin.' },
    { name: 'All in one place', in: { raisins: [[-6, 2], [-6, 2], [-6, 2], [-6, 2]], radius: 1 }, breaks: 'The angle to a raisin in the same place. It has none, but it is always under the cutter.', catches: ['Forgets raisins in the same place'] },
    { name: 'Always two in one place', in: { raisins: [[1, 1], [4, 5], [1, 1], [9, 1], [4, 5], [9, 1]], radius: 3 }, breaks: 'Counting the raisin on the edge only once. At (1, 1) there are two, and a biscuit with (4, 5) gets four.', catches: ['Forgets raisins in the same place'] },
    { name: 'As far apart as the cutter is wide', in: { raisins: [[-5, -12], [9, 9], [5, 12]], radius: 13 }, breaks: 'Leaving out the edge. (−5, −12) and (5, 12) are exactly 26 apart, and the third one fits in with them.', catches: ['Leaves out raisins on the edge'] },
    { name: 'Twelve on one circle', in: { raisins: [[-2, 9], [-12, 9], [-7, 14], [-7, 4], [-4, 13], [-4, 5], [-10, 13], [-10, 5], [-3, 12], [-3, 6], [-11, 12], [-11, 6]], radius: 5 }, breaks: 'Comparing rounded angles as they are. Twelve raisins lie on the edge at once, and one range begins exactly where another ends.', catches: ['Compares rounded angles as they are', 'Leaves out raisins on the edge', 'Puts the middle only on raisins'] },
    { name: 'A hair’s breadth too far apart', in: { raisins: [[10, -20], [61, 30], [-39, 30]], radius: 50 }, breaks: 'A generous allowance. For all three the cutter would need a radius of 50.000001.', catches: ['Is too generous at the edge'] },
    { name: 'Close to the largest places', in: { raisins: [[1000000, 1000000], [999996, 999999], [-1000000, -999999], [-999998, -1000000], [999999, 999993], [1000000, -1000000]], radius: 4 }, breaks: 'Squares of distances in 32 bits. They can come out small or negative, and then raisins at the other end of the table seem to be close.', catches: ['Squares distances in 32 bits'] },
    { name: 'Exactly 65,536 apart', in: { raisins: [[0, 0], [65536, 0], [0, -65536], [65536, 65536], [3, 1]], radius: 2 }, breaks: 'The same with a square that becomes exactly 0 in 32 bits. Then four raisins seem to have one place.', catches: ['Squares distances in 32 bits'] },
    { name: 'Two hundred raisins', size: 200, make: (r, n) => ({ raisins: r.list(n, () => [r.int(-60, 60), r.int(900, 980)]), radius: 17 }), breaks: 'Guessing the middle. The best one lies neither on a raisin nor halfway between two.', catches: ['Puts the middle only on raisins', 'Puts the middle halfway between two', 'Folds the angles into one turn'] },
    { name: 'Largest size, triples that just miss', size: 1200, make: (r, n) => { const places = range(0, n).map((i) => { const k = Math.floor(i / 3), x = (k % 20) * 300, y = Math.floor(k / 20) * 300; return [[x, y], [x + 51, y + 50], [x - 49, y + 50]][i % 3] }); return { raisins: r.shuffle(places), radius: 50 } }, want: () => 2, breaks: 'A generous allowance again. There are 400 groups of three, and each would need a radius of 50.000001.', catches: ['Is too generous at the edge'] },
    { name: 'Largest size, twenty places on a circle', size: 1200, make: (r, n) => { const all = ring(50); return { raisins: r.shuffle(range(0, n).map((i) => (i % 10 ? [all[i % all.length][0] - 3000, all[i % all.length][1] + 400] : [r.int(-2700, -2000), r.int(0, 1000)]))), radius: 50 } }, want: ({ raisins }) => raisins.filter(([x, y]) => (x + 3000) ** 2 + (y - 400) ** 2 === 2500).length, breaks: 'Many raisins in one place and all of them on the edge. Hundreds of ranges begin where hundreds of others end.', catches: ['Compares rounded angles as they are', 'Forgets raisins in the same place', 'every-pair: python'], near: ['every-pair: js, java, cpp'] },
    { name: 'Largest size, all close together', size: 1200, make: (r, n) => ({ raisins: r.list(n, () => [r.int(-45, 45), r.int(-45, 45)]), radius: 50 }), breaks: 'Two cutters for each pair, and a look at all raisins each time. Here almost every pair is close enough, so next to nothing can be left out.', catches: ['every-pair: python'], near: ['every-pair: js, java, cpp'] },
    { name: 'Largest size, over the whole table', size: 1200, make: (r, n) => ({ raisins: range(0, n).map((i) => (i % 50 ? [r.int(-1000000, 1000000), r.int(-1000000, 1000000)] : [777777 + r.int(-9, 9), -888888 + r.int(-9, 9)])), radius: 25 }), breaks: 'Squares in 32 bits once more. Only 24 raisins lie close together, the others are alone.', catches: ['Squares distances in 32 bits'] },
    { name: 'Largest size, by chance', size: 1200, make: 'random', breaks: 'Counting anew for each place of the cutter. Going on by one angle changes only one raisin.', catches: ['every-pair: python'], near: ['every-pair: js, java, cpp'] },
  ],
  random(r, n) {
    if (n) return { raisins: r.list(n, () => [r.int(-60, 60), r.int(-60, 60)]), radius: r.int(40, 50) }
    return { raisins: r.list(r.int(3, 7), () => [r.int(0, 11), r.int(0, 8)]), radius: r.int(2, 4) }
  },
  worst: (n) => ({ raisins: range(0, n).map((i) => [(i * 37) % 71, (i * 53) % 69]), radius: 50 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try both cutters through every pair',
      time: 'O(n³)', space: 'O(1)',
      cost: '1,200 raisins make 719,400 pairs. Two cutters have both of them on the edge, and for each all 1,200 raisins are looked at. That is 1.7 billion looks.',
      idea: [
        'Only few places of the cutter are worth a try. Push it until a raisin touches the edge, and then turn it around this raisin until a second one touches. Nobody falls out on the way, as a raisin on the edge still counts.',
        'For two raisins with a distance of at most 2 · radius there are two such cutters, one on each side. Their middles lie on the line that runs halfway between the two, and the distance follows from the theorem of Pythagoras.',
        'Count the raisins under each of these cutters. If no two raisins are close enough, or all have the same place, the cutter with its middle on a raisin gives the answer.',
      ],
      right: 'Take a best biscuit with raisins in at least two places. It can be moved as described until two of them are on the edge, and it loses none. So one of the cutters that are tried gets as many. If a best biscuit only has raisins of one place, the cutter in the middle of this place gets them all.',
      use: 'For up to about 200 raisins, and to check the faster way.',
      views: DOUGH,
      *steps({ raisins, radius }) {
        let most = 0
        for (let i = 0; i < raisins.length; i++) {
          const got = under(raisins, radius, raisins[i], [0, 0]), better = got.length > most
          most = Math.max(most, got.length)
          yield { at: ['alone', ...(better ? ['most'] : [])], say: `The middle right on ${name(raisins[i])}: the cutter gets ${some(got.length)}.${better ? ' That is the most so far.' : ''}`, vars: { i, most }, dough: dough(raisins, null, { got, tone: { now: [i], pair: got.filter((g) => g !== i) } }) }
          for (let j = 0; j < i; j++) {
            const q = square(raisins[i], raisins[j])
            if (q === 0 || q > 4 * radius * radius) continue
            const both = middles(raisins[i], raisins[j], radius).map((m) => ({ m, got: under(raisins, radius, raisins[i], m) })), [one, two] = both.map((b) => b.got.length), top = two > one ? both[1] : both[0], up = top.got.length > most
            most = Math.max(most, top.got.length)
            yield { at: ['pair', ...(up ? ['most'] : [])], say: `${name(raisins[i])} and ${name(raisins[j])} on the edge: the two cutters get ${one} and ${two}. ${up ? `So the most is ${most} now.` : 'That is not better.'}`, vars: { i, j, most }, dough: dough(raisins, [raisins[i][0] + top.m[0], raisins[i][1] + top.m[1]], { hold: [i, j], got: top.got }) }
          }
        }
        yield { at: 'done', say: `All pairs that are close enough were tried. The answer is ${most}.`, vars: { most }, dough: dough(raisins, null) }
        return most
      },
      code: {
        python: `
from math import sqrt

def most_raisins(raisins, radius):
    def under(a, x, y):                  # the middle lies at a + (x, y)
        return sum((u - a[0] - x) ** 2 + (v - a[1] - y) ** 2 <= limit for u, v in raisins)

    most, limit = 0, radius * radius + 1e-9
    for i, a in enumerate(raisins):
        most = max(most, under(a, 0, 0))                     #@ alone most
        for b in raisins[:i]:
            dx, dy = b[0] - a[0], b[1] - a[1]
            square = dx * dx + dy * dy
            if 0 < square <= 4 * radius * radius:
                h = sqrt((4 * radius * radius - square) / (4 * square))            #@ pair
                for s in (h, -h):                                                  #@ pair
                    most = max(most, under(a, dx / 2 - dy * s, dy / 2 + dx * s))   #@ pair most
    return most                                              #@ done
`,
        js: `
function mostRaisins(raisins, radius) {
  const limit = radius * radius + 1e-9;
  const under = (a, x, y) => {           // the middle lies at a + (x, y)
    let count = 0;
    for (const p of raisins) {
      const u = p[0] - a[0] - x, v = p[1] - a[1] - y;
      if (u * u + v * v <= limit) count++;
    }
    return count;
  };
  let most = 0;
  for (let i = 0; i < raisins.length; i++) {
    const a = raisins[i];
    most = Math.max(most, under(a, 0, 0));                   //@ alone most
    for (let j = 0; j < i; j++) {
      const dx = raisins[j][0] - a[0], dy = raisins[j][1] - a[1];
      const square = dx * dx + dy * dy;
      if (square === 0 || square > 4 * radius * radius) continue;
      const h = Math.sqrt((4 * radius * radius - square) / (4 * square));          //@ pair
      const one = under(a, dx / 2 - dy * h, dy / 2 + dx * h);                      //@ pair
      const two = under(a, dx / 2 + dy * h, dy / 2 - dx * h);                      //@ pair
      most = Math.max(most, one, two);                       //@ most
    }
  }
  return most;                                               //@ done
}
`,
        java: `
class Solution {
  static int under(int[][] raisins, double limit, int[] a, double x, double y) {
    int count = 0;                       // the middle lies at a + (x, y)
    for (int[] p : raisins) {
      double u = p[0] - a[0] - x, v = p[1] - a[1] - y;
      if (u * u + v * v <= limit) count++;
    }
    return count;
  }

  static int mostRaisins(int[][] raisins, int radius) {
    double limit = radius * radius + 1e-9;
    int most = 0;
    for (int i = 0; i < raisins.length; i++) {
      int[] a = raisins[i];
      most = Math.max(most, under(raisins, limit, a, 0, 0));                       //@ alone most
      for (int j = 0; j < i; j++) {
        long dx = raisins[j][0] - a[0], dy = raisins[j][1] - a[1];
        long square = dx * dx + dy * dy;
        if (square == 0 || square > 4 * radius * radius) continue;
        double h = Math.sqrt((4 * radius * radius - square) / (4.0 * square));     //@ pair
        int one = under(raisins, limit, a, dx / 2.0 - dy * h, dy / 2.0 + dx * h);  //@ pair
        int two = under(raisins, limit, a, dx / 2.0 + dy * h, dy / 2.0 - dx * h);  //@ pair
        most = Math.max(most, Math.max(one, two));           //@ most
      }
    }
    return most;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

int mostRaisins(const vector<vector<int>>& raisins, int radius) {
  double limit = radius * radius + 1e-9;
  auto under = [&](const vector<int>& a, double x, double y) {
    int count = 0;                       // the middle lies at a + (x, y)
    for (const auto& p : raisins) {
      double u = p[0] - a[0] - x, v = p[1] - a[1] - y;
      if (u * u + v * v <= limit) count++;
    }
    return count;
  };
  int most = 0, n = raisins.size();
  for (int i = 0; i < n; i++) {
    const auto& a = raisins[i];
    most = max(most, under(a, 0, 0));                        //@ alone most
    for (int j = 0; j < i; j++) {
      long long dx = raisins[j][0] - a[0], dy = raisins[j][1] - a[1];
      long long square = dx * dx + dy * dy;
      if (square == 0 || square > 4 * radius * radius) continue;
      double h = sqrt((4 * radius * radius - square) / (4.0 * square));            //@ pair
      int one = under(a, dx / 2.0 - dy * h, dy / 2.0 + dx * h);                    //@ pair
      int two = under(a, dx / 2.0 + dy * h, dy / 2.0 - dx * h);                    //@ pair
      most = max({most, one, two});                          //@ most
    }
  }
  return most;                                               //@ done
}
`,
      },
    },
    {
      id: 'turn-around-each',
      name: 'Turn the cutter around every raisin',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For each raisin the begins and the ends of at most 1,199 ranges are sorted. With 1,200 raisins that is almost three million angles in all, and one pass over each sorted list.',
      idea: [
        'Hold the cutter so that one raisin a stays on its edge, and turn it. Its middle then runs on a circle around a, and its place is given by one angle.',
        'Another raisin b, at the distance d, is under the cutter as long as the middle is close enough to it. That is the case from `way − half` to `way + half`. Here `way` is the angle of the direction from a to b, and the cosine of `half` is d / (2 · radius).',
        'So every other raisin becomes a range of angles, and you look for the angle that lies in the most ranges. Sort all begins and all ends. At each begin, the number of begins so far minus the number of ends already passed says how many ranges are open.',
        'Raisins in the same place as a are always under the cutter. Count them apart, as there is no direction to them.',
      ],
      right: [
        'Take a best biscuit and push the cutter to the right until the first of its raisins is about to fall out. This raisin a lies on the left half of the edge, and nobody was lost. So the cutter is one of those that turn around a, and its middle is to the right of a.',
        'The number of open ranges only grows at a begin, so it is enough to look there. And the jump of the angles from 180 to −180 degrees does no harm: if the middle is to the right of a, the angles of all covered raisins are less than 90 degrees away from it, without a jump between.',
      ],
      use: 'Whenever a circle of fixed size has to be put down well, for example the reach of a mast. The same turn helps for sectors and for squares that may be rotated.',
      views: { ...DOUGH, ranges: { type: 'intervals', label: 'from which angle to which each is covered' } },
      *steps({ raisins, radius }) {
        let most = 0
        yield { at: 'begin', say: 'Each raisin is held on the edge once, while the cutter turns around it.', vars: { most }, dough: dough(raisins, null), ranges: { bars: [] } }
        for (let i = 0; i < raisins.length; i++) {
          const a = raisins[i], same = raisins.filter((b) => square(a, b) === 0).length, all = []
          raisins.forEach((b, j) => {
            const q = square(a, b)
            if (q === 0 || q > 4 * radius * radius) return
            const way = Math.atan2(b[1] - a[1], b[0] - a[0]), half = Math.acos(Math.sqrt(q) / (2 * radius))
            all.push({ j, from: way - half, to: way + half })
          })
          const bars = all.map(({ j, from, to }) => [degrees(from), degrees(to), name(raisins[j])]), twins = range(0, raisins.length).filter((j) => square(a, raisins[j]) === 0)
          yield { at: ['same', ...(all.length ? ['range'] : [])], say: `Turn around ${name(a)}. ${all.length ? `${some(all.length)} can get under the cutter as well, ${all.length > 1 ? 'each ' : ''}from one angle to another.` : 'No other raisin is close enough.'}`, vars: { same, most }, dough: dough(raisins, null, { tone: { now: twins, pair: all.map(({ j }) => j) } }), ranges: { bars, row: bars.map((_, k) => k) } }
          let top = same, spot = null
          for (const { from } of all) { const n = same + all.filter((b) => b.from <= from + 1e-10 && b.to >= from - 1e-10).length; if (n > top) { top = n; spot = from } }
          if (spot === null) { most = Math.max(most, top); continue }
          const got = all.filter((b) => b.from <= spot + 1e-10 && b.to >= spot - 1e-10).map(({ j }) => j), better = top > most
          most = Math.max(most, top)
          yield { at: ['sort', 'sweep', ...(better ? ['most'] : [])], say: `The most ranges meet at ${show(degrees(spot))} degrees: ${got.length}. With ${name(a)} that makes ${top}${better ? ', the most so far.' : `, and ${most} is still the most.`}`, vars: { same, most }, dough: dough(raisins, [a[0] + radius * Math.cos(spot), a[1] + radius * Math.sin(spot)], { hold: [i], got }), ranges: { bars, row: bars.map((_, k) => k), at: { middle: degrees(spot) }, tone: { pair: all.flatMap((b, k) => (got.includes(b.j) ? [k] : [])) } } }
        }
        yield { at: 'done', say: `Every raisin was held on the edge once. The answer is ${most}.`, vars: { most }, dough: dough(raisins, null), ranges: { bars: [] } }
        return most
      },
      code: {
        python: `
from math import acos, atan2, sqrt

def most_raisins(raisins, radius):
    most = 0                                                 #@ begin
    for x, y in raisins:
        same, begins, ends = 0, [], []                       #@ same
        for u, v in raisins:
            dx, dy = u - x, v - y
            square = dx * dx + dy * dy
            if square == 0:
                same += 1                                    #@ same
            elif square <= 4 * radius * radius:
                way = atan2(dy, dx)                          #@ range
                half = acos(sqrt(square) / (2 * radius))     #@ range
                begins.append(way - half)                    #@ range
                ends.append(way + half)                      #@ range
        begins.sort()                                        #@ sort
        ends.sort()                                          #@ sort
        most, k = max(most, same), 0
        for i, begin in enumerate(begins):
            while ends[k] < begin - 1e-10:                   #@ sweep
                k += 1                                       # this range is over
            if same + i + 1 - k > most:                      #@ sweep
                most = same + i + 1 - k                      #@ most
    return most                                              #@ done
`,
        js: `
function mostRaisins(raisins, radius) {
  let most = 0;                                              //@ begin
  const begins = new Float64Array(raisins.length), ends = new Float64Array(raisins.length);
  for (const [x, y] of raisins) {
    let same = 0, n = 0;                                     //@ same
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = dx * dx + dy * dy;
      if (square === 0) {
        same++;                                              //@ same
      } else if (square <= 4 * radius * radius) {
        const way = Math.atan2(dy, dx);                      //@ range
        const half = Math.acos(Math.sqrt(square) / (2 * radius));                  //@ range
        begins[n] = way - half;                              //@ range
        ends[n++] = way + half;                              //@ range
      }
    }
    begins.subarray(0, n).sort();                            //@ sort
    ends.subarray(0, n).sort();                              //@ sort
    most = Math.max(most, same);
    for (let i = 0, k = 0; i < n; i++) {
      while (ends[k] < begins[i] - 1e-10) k++;               //@ sweep
      if (same + i + 1 - k > most) {                         //@ sweep
        most = same + i + 1 - k;                             //@ most
      }
    }
  }
  return most;                                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRaisins(int[][] raisins, int radius) {
    int most = 0;                                            //@ begin
    double[] begins = new double[raisins.length], ends = new double[raisins.length];
    for (int[] a : raisins) {
      int same = 0, n = 0;                                   //@ same
      for (int[] b : raisins) {
        long dx = b[0] - a[0], dy = b[1] - a[1], square = dx * dx + dy * dy;
        if (square == 0) {
          same++;                                            //@ same
        } else if (square <= 4 * radius * radius) {
          double way = Math.atan2(dy, dx);                   //@ range
          double half = Math.acos(Math.sqrt(square) / (2 * radius));               //@ range
          begins[n] = way - half;                            //@ range
          ends[n++] = way + half;                            //@ range
        }
      }
      Arrays.sort(begins, 0, n);                             //@ sort
      Arrays.sort(ends, 0, n);                               //@ sort
      most = Math.max(most, same);
      for (int i = 0, k = 0; i < n; i++) {
        while (ends[k] < begins[i] - 1e-10) k++;             //@ sweep
        if (same + i + 1 - k > most) {                       //@ sweep
          most = same + i + 1 - k;                           //@ most
        }
      }
    }
    return most;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

int mostRaisins(const vector<vector<int>>& raisins, int radius) {
  int most = 0;                                              //@ begin
  vector<double> begins, ends;
  for (const auto& a : raisins) {
    int same = 0;                                            //@ same
    begins.clear();                                          //@ same
    ends.clear();                                            //@ same
    for (const auto& b : raisins) {
      long long dx = b[0] - a[0], dy = b[1] - a[1], square = dx * dx + dy * dy;
      if (square == 0) {
        same++;                                              //@ same
      } else if (square <= 4 * radius * radius) {
        double way = atan2(dy, dx);                          //@ range
        double half = acos(sqrt(square) / (2 * radius));     //@ range
        begins.push_back(way - half);                        //@ range
        ends.push_back(way + half);                          //@ range
      }
    }
    sort(begins.begin(), begins.end());                      //@ sort
    sort(ends.begin(), ends.end());                          //@ sort
    most = max(most, same);
    for (int i = 0, k = 0; i < (int) begins.size(); i++) {
      while (ends[k] < begins[i] - 1e-10) k++;               //@ sweep
      if (same + i + 1 - k > most) {                         //@ sweep
        most = same + i + 1 - k;                             //@ most
      }
    }
  }
  return most;                                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the middle only on raisins',
      js: `
function mostRaisins(raisins, radius) {
  let most = 0;
  for (const a of raisins) most = Math.max(most, raisins.filter((b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 <= radius * radius).length);
  return most;
}
`,
    },
    {
      name: 'Puts the middle halfway between two',
      js: `
function mostRaisins(raisins, radius) {
  const few = raisins.length > 200 ? raisins.slice(0, 40) : raisins;
  let most = 0;
  for (const a of few) for (const b of few) {
    const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    most = Math.max(most, raisins.filter((c) => (c[0] - x) ** 2 + (c[1] - y) ** 2 <= radius * radius).length);
  }
  return most;
}
`,
    },
    {
      name: 'Leaves out raisins on the edge',
      js: `
function mostRaisins(raisins, radius) {
  let most = 0;
  for (const [x, y] of raisins) {
    const begins = [], ends = [];
    let same = 0;
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = dx * dx + dy * dy;
      if (square === 0) same++;
      else if (square < 4 * radius * radius) {
        const way = Math.atan2(dy, dx), half = Math.acos(Math.sqrt(square) / (2 * radius));
        begins.push(way - half);
        ends.push(way + half);
      }
    }
    begins.sort((a, b) => a - b);
    ends.sort((a, b) => a - b);
    most = Math.max(most, same);
    for (let i = 0, k = 0; i < begins.length; i++) {
      while (ends[k] <= begins[i] + 1e-10) k++;
      most = Math.max(most, same + i + 1 - k);
    }
  }
  return most;
}
`,
    },
    {
      name: 'Forgets raisins in the same place',
      js: `
function mostRaisins(raisins, radius) {
  let most = 1;
  for (const [x, y] of raisins) {
    const begins = [], ends = [];
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = dx * dx + dy * dy;
      if (square === 0 || square > 4 * radius * radius) continue;
      const way = Math.atan2(dy, dx), half = Math.acos(Math.sqrt(square) / (2 * radius));
      begins.push(way - half);
      ends.push(way + half);
    }
    begins.sort((a, b) => a - b);
    ends.sort((a, b) => a - b);
    for (let i = 0, k = 0; i < begins.length; i++) {
      while (ends[k] < begins[i] - 1e-10) k++;
      most = Math.max(most, i + 2 - k);
    }
  }
  return most;
}
`,
    },
    {
      name: 'Folds the angles into one turn',
      js: `
function mostRaisins(raisins, radius) {
  const turn = 2 * Math.PI, fold = (w) => (w + turn) % turn;
  let most = 0;
  for (const [x, y] of raisins) {
    const begins = [], ends = [];
    let same = 0;
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = dx * dx + dy * dy;
      if (square === 0) same++;
      else if (square <= 4 * radius * radius) {
        const way = Math.atan2(dy, dx), half = Math.acos(Math.sqrt(square) / (2 * radius));
        begins.push(fold(way - half));
        ends.push(fold(way + half));
      }
    }
    begins.sort((a, b) => a - b);
    ends.sort((a, b) => a - b);
    most = Math.max(most, same);
    for (let i = 0, k = 0; i < begins.length; i++) {
      while (ends[k] < begins[i] - 1e-10) k++;
      most = Math.max(most, same + i + 1 - k);
    }
  }
  return most;
}
`,
    },
    {
      name: 'Compares rounded angles as they are',
      js: `
function mostRaisins(raisins, radius) {
  let most = 0;
  for (const [x, y] of raisins) {
    const begins = [], ends = [];
    let same = 0;
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = dx * dx + dy * dy;
      if (square === 0) same++;
      else if (square <= 4 * radius * radius) {
        const way = Math.atan2(dy, dx), half = Math.acos(Math.sqrt(square) / (2 * radius));
        begins.push(way - half);
        ends.push(way + half);
      }
    }
    begins.sort((a, b) => a - b);
    ends.sort((a, b) => a - b);
    most = Math.max(most, same);
    for (let i = 0, k = 0; i < begins.length; i++) {
      while (ends[k] < begins[i]) k++;
      most = Math.max(most, same + i + 1 - k);
    }
  }
  return most;
}
`,
      why: 'It only fails when a whole group of raisins lies on the edge at once and the rounding goes the wrong way for every one of them. The two tests with many raisins on one circle are made for that.',
    },
    {
      name: 'Is too generous at the edge',
      js: `
function mostRaisins(raisins, radius) {
  let most = 0;
  for (const [x, y] of raisins) {
    const begins = [], ends = [];
    let same = 0;
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = dx * dx + dy * dy;
      if (square === 0) same++;
      else if (square <= 4 * radius * radius) {
        const way = Math.atan2(dy, dx), half = Math.acos(Math.sqrt(square) / (2 * radius));
        begins.push(way - half);
        ends.push(way + half);
      }
    }
    begins.sort((a, b) => a - b);
    ends.sort((a, b) => a - b);
    most = Math.max(most, same);
    for (let i = 0, k = 0; i < begins.length; i++) {
      while (ends[k] < begins[i] - 1e-6) k++;
      most = Math.max(most, same + i + 1 - k);
    }
  }
  return most;
}
`,
      why: 'Raisins in whole places rarely miss the edge by so little. Two tests are built from a triangle for which a radius of 50 is not enough by a millionth.',
    },
    {
      name: 'Squares distances in 32 bits',
      js: `
function mostRaisins(raisins, radius) {
  let most = 0;
  for (const [x, y] of raisins) {
    const begins = [], ends = [];
    let same = 0;
    for (const [u, v] of raisins) {
      const dx = u - x, dy = v - y, square = (Math.imul(dx, dx) + Math.imul(dy, dy)) | 0;
      if (square === 0) same++;
      else if (square <= 4 * radius * radius) {
        const way = Math.atan2(dy, dx), half = Math.acos(Math.sqrt(Math.max(0, square)) / (2 * radius));
        begins.push(way - half);
        ends.push(way + half);
      }
    }
    begins.sort((a, b) => a - b);
    ends.sort((a, b) => a - b);
    most = Math.max(most, same);
    for (let i = 0, k = 0; i < begins.length; i++) {
      while (ends[k] < begins[i] - 1e-10) k++;
      most = Math.max(most, same + i + 1 - k);
    }
  }
  return most;
}
`,
    },
  ],
  mistakes: [
    { title: 'The middle does not lie on a raisin', text: 'A raisin in the middle of the biscuit is nothing special. The best middle mostly lies between the raisins, so that as many as possible are just inside the edge.', wrong: 'Puts the middle only on raisins', shows: { raisins: [[0, 0], [3, 0], [0, 3], [3, 3]], radius: 3 } },
    { title: 'Halfway between two is not enough either', text: 'With three raisins that are spread evenly, the middle has to be at the same distance from all of them. Halfway between two of them the third one is too far away.', wrong: 'Puts the middle halfway between two', shows: { raisins: [[0, 0], [8, 0], [4, 7]], radius: 5 } },
    { title: 'Ends before begins', text: 'If a range ends exactly where another one begins, both raisins are on the edge, and both count. So an end is only over when the next begin is truly larger. As angles are rounded, a tiny allowance belongs to this comparison.', wrong: 'Leaves out raisins on the edge', shows: { raisins: [[-3, -4], [3, 4], [4, -3]], radius: 5 } },
    { title: 'Raisins in one place', text: 'For a raisin in the same place there is no direction and no range. It is under the cutter at every angle and has to be counted apart.', wrong: 'Forgets raisins in the same place', shows: { raisins: [[2, 2], [2, 2], [5, 3], [5, 3]], radius: 2 } },
    { title: 'Folding angles', text: 'If you bring every angle back to 0 to 360 degrees, a range such as 350 to 370 becomes 350 to 10. Its end then comes before its begin, and the count is wrong from there on. Leave the angles as they are.', wrong: 'Folds the angles into one turn', shows: { raisins: [[1, 4], [1, 2], [5, 3], [7, 1]], radius: 3 } },
  ],
  questions: [
    { q: 'Why is it enough to count at the begins of ranges?', a: 'Between two begins ranges can only end, so the number of open ones falls. Every time it is at its largest, a range has just begun. That leaves at most 1,199 angles for each raisin instead of infinitely many.' },
    { q: 'Where does the cosine come from?', a: 'The middle has the distance radius from a and, at the moment when b touches the edge, also from b. These two sides and the way from a to b form a triangle with two equal sides. Half of it has a right angle, with d / 2 next to the angle and the radius as its longest side.' },
    { q: 'Could it be done without rounded angles?', a: 'Yes. Whether b is covered when c touches the edge can be written with products of whole numbers and one root, and the root goes away by squaring. Then the sorting needs such comparisons as well, which is a lot more to write. With whole places and a small radius the allowance is proven to be safe.' },
    { q: 'What if the cutter is tiny and the table is large?', a: 'Then most raisins have only a few others close to them. Put them into squares as wide as the cutter, and look only into the squares around each raisin. The time then depends on how crowded the dough is, not on all pairs.' },
  ],
  related: ['most-points-within-sight', 'smallest-circle-around-all-points', 'most-points-on-one-line'],
}
