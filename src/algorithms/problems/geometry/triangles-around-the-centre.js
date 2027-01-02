const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const cross = (p, q) => p[0] * q[1] - p[1] * q[0]
const dot = (p, q) => p[0] * q[0] + p[1] * q[1]
const three = (x) => (x * (x - 1) * (x - 2)) / 6
const two = (x) => (x * (x - 1)) / 2
const some = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
// Seen from lamp i: which lamps come within the next half turn to the left, and which stand exactly opposite
const aheadOf = (lamps, i) => range(0, lamps.length).filter((j) => cross(lamps[i], lamps[j]) > 0 || (j > i && cross(lamps[i], lamps[j]) === 0 && dot(lamps[i], lamps[j]) > 0))
const oppositeOf = (lamps, i) => range(0, lamps.length).filter((j) => cross(lamps[i], lamps[j]) === 0 && dot(lamps[i], lamps[j]) < 0)
// Point 0 is the statue, lamp i is point i + 1
const square = (lamps, { rays = [], tone = {}, shape } = {}) => ({
  points: [[0, 0], ...lamps], lines: rays.map(([i, look]) => [0, i + 1, look]), ...(shape ? { shape: { of: shape.of.map((i) => i + 1), tone: shape.tone } } : {}),
  tone: Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map((i) => i + 1)])),
})
const SQUARE = { square: { type: 'plane', label: 'the statue at (0, 0) and the lamps' } }
const seen = (i, ahead, opposite) => ({ rays: [...ahead.map((j) => [j, 'pair']), ...opposite.map((j) => [j, 'bad']), [i, 'now']], tone: { now: [i], pair: ahead, bad: opposite } })
const kindOf = (lamps, i, j, k) => { const s = [cross(lamps[i], lamps[j]), cross(lamps[j], lamps[k]), cross(lamps[k], lamps[i])].map(Math.sign); return s.every((v) => v === s[0]) && s[0] ? 'in' : s.includes(0) && !(s.includes(1) && s.includes(-1)) ? 'edge' : 'out' }

export default {
  rank: 30012,
  title: 'Triangles around the centre',
  known: ['polar angle sort'],
  also: ['triangles containing the origin', 'count triangles that contain a point', 'triangles around a point'],
  level: 'hard',
  sections: ['two-pointers', 'sorting'],
  parts: { geometry: 'turning-and-sweeping', 'two-pointers': 'ends-of-a-stretch', sorting: 'custom-order' },
  tags: ['geometry', 'sorting', 'two pointers', 'counting', 'combinations'],
  topics: ['sorting'],
  about: 'Count the triangles with corners among 200,000 points that hold the centre strictly inside.',

  task: [
    'A statue stands on a square, at the place (0, 0). `lamps` holds the places `[x, y]` of the lamps around it, and none of them stands at the statue itself.',
    'Three lamps light the statue from all sides if it lies strictly inside the triangle they form. If it lies on a side of the triangle, one side of the statue stays dark, and that does not count.',
    'Return how many groups of three lamps light the statue from all sides. Several lamps may stand in the same direction or at the same place. Each of them is a lamp of its own.',
  ],
  call: {
    name: 'litFromAllSides',
    takes: { lamps: { type: 'int[][]', label: 'Places of the lamps', min: -1000000, max: 1000000, least: 3, upTo: 200000, wide: 2, most: 7 } },
    gives: 'long',
    valid({ lamps }) {
      if (lamps.some((p) => p.length !== 2)) return 'Every lamp needs exactly two numbers, x and y.'
      if (lamps.some((p) => p[0] === 0 && p[1] === 0)) return 'No lamp may stand at (0, 0), that is the place of the statue.'
    },
  },
  examples: [
    { in: { lamps: [[4, 1], [-1, 3], [-4, -1], [1, -2], [-3, -3]] }, out: 3, why: 'Of the 10 groups, 3 have the statue strictly inside. In 3 others it lies on the side between (4, 1) and (−4, −1), and 4 miss it.' },
    { in: { lamps: [[3, 1], [-2, 2], [-4, 4], [-1, -3]] }, out: 2, why: 'Two lamps stand in the same direction. Each of them makes a triangle with (3, 1) and (−1, −3).' },
    { in: { lamps: [[2, 5], [4, 1], [-3, 2], [1, 3], [-5, 1]] }, out: 0, why: 'All lamps stand on the upper side. Below, the statue is always dark.' },
  ],
  limits: [
    { is: '3 to 200,000 lamps', so: 'There are 1.3 quadrillion groups of three, and even the pairs are 20 billion. The answer needs 64 bits.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'A product of two places reaches 2 trillion. Two different directions can differ by less than a billionth of a degree.' },
  ],
  hints: [
    'Which groups of three miss the statue? Describe where their lamps stand when you turn once around the statue.',
    'If the statue is not inside, all three lamps stand within half a turn. One of them is the first when you turn to the left. Count by this first lamp.',
    'For each lamp you need the number of lamps in the next half turn. Sort by direction: when you go on to the next lamp, which way does the end of this half turn move?',
  ],
  asks: {
    views: SQUARE,
    *steps({ lamps }) {
      yield { say: 'Five lamps stand around a statue at (0, 0). Three of them at a time form a triangle.', square: square(lamps) }
      yield { say: 'These three light it from all sides: the statue lies strictly inside their triangle.', square: square(lamps, { shape: { of: [0, 1, 4], tone: 'good' }, tone: { good: [0, 1, 4] } }) }
      yield { say: 'Here the statue is outside. Its lower side stays dark.', square: square(lamps, { shape: { of: [0, 1, 3], tone: 'bad' }, tone: { bad: [0, 1, 3] } }) }
      yield { say: 'And here it lies exactly on a side, between (4, 1) and (−4, −1). That does not count either.', square: square(lamps, { shape: { of: [0, 1, 2], tone: 'bad' }, tone: { bad: [0, 1, 2] } }) }
      yield { say: 'Of the 10 groups of three lamps, 3 light the statue from all sides. The answer is 3.', square: square(lamps, { tone: { good: [0, 1, 2, 3, 4] } }) }
    },
  },
  hidden: [
    { name: 'Three lamps across the seam', in: { lamps: [[-3, 2], [-4, -1], [-1, -5]] }, breaks: 'A half turn that ends at the seam, where the angles jump from 180 to −180 degrees. All three lamps stand on the left, but on both sides of it.', catches: ['Does not go over the seam'] },
    { name: 'Two lamps opposite', in: { lamps: [[2, 1], [-6, -3], [1, -4]] }, breaks: 'Counting a statue that stands exactly on a side. The way from (2, 1) to (−6, −3) runs right through it.', catches: ['Counts a statue on a side as well'] },
    { name: 'Only two opposite directions', in: { lamps: [[1, 2], [3, 6], [-2, -4], [-1, -2]] }, breaks: 'Taking groups out twice. Every group holds two opposite lamps here, and each one may be taken out once only.', catches: ['Takes out opposite lamps from both ends'] },
    { name: 'Lamps on all four sides', in: { lamps: [[7, 0], [0, 7], [-7, 0], [0, -7]] }, breaks: 'Seeing lamps to the left, right, above and below and calling it lit. Any three of these four have the statue on a side.', catches: ['Counts a statue on a side as well'] },
    { name: 'Six lamps at three places', in: { lamps: [[4, 0], [-3, 5], [-3, -5], [4, 0], [-3, 5], [-3, -5]] }, breaks: 'Putting lamps of one direction into a set. Every lamp counts on its own, so 2 · 2 · 2 groups work.', catches: ['Counts each direction only once'] },
    { name: 'Four in one direction', in: { lamps: [[1, 1], [2, 2], [3, 3], [4, 4], [-5, 1], [1, -5]] }, breaks: 'Calling lamps of the same direction ahead of each other both ways. Then groups with two of them are taken out twice.', catches: ['Counts lamps of one direction as ahead of each other', 'Counts each direction only once'] },
    { name: 'A hair’s breadth inside', in: { lamps: [[1000000, 999999], [-999999, -999998], [1, -1], [-1, 1]] }, breaks: 'Comparing angles as rounded decimals. The first two lamps look opposite, but the statue is a tiny bit off their line, on the side of (1, −1).', catches: ['Compares angles with a tolerance'] },
    { name: 'And once more, in the far corner', in: { lamps: [[-1000000, 999999], [999999, -999998], [5, 5], [-5, -5], [999998, -999997]] }, breaks: 'A tolerance for angles again. Two lamps are less than a billionth of a degree apart, and a third one misses their opposite by as little.', catches: ['Compares angles with a tolerance'] },
    { name: 'Two hundred lamps', size: 200, make: (r, n) => ({ lamps: r.list(n, () => [r.int(-4, 4), r.pick([-4, -2, -1, 1, 2, 4])]) }), breaks: 'A rule for equal or opposite directions that only fits single lamps. Here many lamps share each direction.', catches: ['Counts a statue on a side as well', 'Takes out opposite lamps from both ends', 'Counts lamps of one direction as ahead of each other'] },
    { name: 'Nine thousand lamps', size: 9000, make: 'random', breaks: 'Three loops: 121 billion groups. And a result in 32 bits, because about 30 billion of them work.', catches: ['every-three', 'ask-all-others: python', 'Keeps the result in 32 bits'], near: ['ask-all-others: js, cpp'] },
    { name: 'Largest size, three directions', size: 200000, make: (r, n) => ({ lamps: r.shuffle(range(0, n).map((i) => { const k = 1 + (i % 9000); return [[5 * k, k], [-3 * k, 4 * k], [-2 * k, -7 * k]][i % 3] })) }), want: ({ lamps }) => range(0, 3).reduce((all, k) => all * Math.floor((lamps.length + 2 - k) / 3), 1), breaks: 'A result in 32 bits. One lamp of each direction gives 296 trillion groups.', catches: ['every-three', 'ask-all-others', 'Keeps the result in 32 bits', 'Counts each direction only once'] },
    { name: 'Largest size, upper half only', size: 200000, make: (r, n) => ({ lamps: r.list(n, () => [r.int(-1000000, 1000000), r.int(0, 1000000) || 1]) }), want: () => 0, breaks: 'Walking on from each lamp to the end of its half turn. That end is thousands of lamps away, 10 billion steps in all.', catches: ['every-three', 'ask-all-others'] },
    { name: 'Largest size, a cross', size: 200000, make: (r, n) => ({ lamps: r.shuffle(range(0, n).map((i) => { const k = 1 + (i >> 2); return [[k, 0], [0, k], [-k, 0], [0, -k]][i & 3] })) }), want: () => 0, breaks: 'Anything that counts sides. Each group has two lamps opposite or two in one direction, so not a single one is right.', catches: ['every-three', 'ask-all-others', 'Counts a statue on a side as well', 'Takes out opposite lamps from both ends'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying groups or pairs. About a quarter of all groups work, 333 trillion, so they can only be counted many at a time.', catches: ['every-three', 'ask-all-others', 'Keeps the result in 32 bits'] },
  ],
  random(r, n) {
    const top = n ? 1000000 : 4, one = () => { for (;;) { const p = [r.int(-top, top), r.int(-top, top)]; if (p[0] || p[1]) return p } }
    if (n) return { lamps: r.list(n, one) }
    const first = r.list(r.int(3, 7), one)
    return { lamps: first.map((p) => { if (r.chance(0.7)) return p; const q = r.pick(first), k = r.pick([-1, -1, 1, 2]), moved = [q[0] * k, q[1] * k]; return moved.every((v) => Math.abs(v) <= 9) ? moved : p }) }
  },
  worst: (n) => ({ lamps: range(0, n).map((i) => { const w = (2 * Math.PI * ((i * 7919 + 1) % n)) / n; return [Math.round(999999 * Math.cos(w)), Math.round(999999 * Math.sin(w))] }) }),

  approaches: [
    {
      id: 'every-three',
      name: 'Look at every group of three lamps',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are n · (n − 1) · (n − 2) / 6 groups, and three products of two numbers each settle one. For 1,000 lamps that is already 166 million groups.',
      idea: [
        'Go around a triangle from corner to corner and keep an eye on the statue. If it is strictly inside, it stays on the same side of you all the way: always to the left, or always to the right.',
        'The product `ax · by − ay · bx` tells the side. It is above 0 if the turn from lamp a to lamp b, seen from the statue, goes to the left, below 0 if it goes to the right, and 0 if statue and both lamps are on one line. So a group counts if all three products are above 0, or all three below.',
      ],
      right: 'A triangle is the common part of three half planes, one for each side. A point is strictly inside exactly when it lies strictly within all three, and that is what three equal signs say. A product of 0 means that the statue is on the line of a side, so it is not strictly inside.',
      use: 'For up to a few hundred lamps, and to test the faster ways.',
      views: SQUARE,
      *steps({ lamps }) {
        const n = lamps.length
        let lit = 0
        yield { at: 'begin', say: `${n} lamps give ${some(three(n), 'group')} of three. Look at each of them.`, vars: { lit }, square: square(lamps) }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
          const kind = kindOf(lamps, i, j, k), of = [i, j, k], signs = [cross(lamps[i], lamps[j]), cross(lamps[j], lamps[k]), cross(lamps[k], lamps[i])].join(', ').replaceAll('-', '−')
          if (kind === 'in') lit++
          yield { at: kind === 'in' ? ['sides', 'lit'] : 'sides', say: `The products are ${signs}. ${kind === 'in' ? `All have the same sign, so the statue is inside. That makes ${lit}.` : kind === 'edge' ? 'One is 0 and no sign differs: the statue lies on a side.' : 'The signs differ, the statue is outside.'}`, vars: { i, j, k, lit }, square: square(lamps, { shape: { of, tone: kind === 'in' ? 'good' : 'bad' }, tone: { [kind === 'in' ? 'good' : 'bad']: of } }) }
        }
        yield { at: 'end', say: `All groups are done. ${some(lit, 'group lights', 'groups light')} the statue from all sides.`, vars: { lit }, square: square(lamps) }
        return lit
      },
      code: {
        python: `
def side(p, q):
    return p[0] * q[1] - p[1] * q[0]

def lit_from_all_sides(lamps):
    n, lit = len(lamps), 0                          #@ begin
    for i in range(n):
        for j in range(i + 1, n):
            a = side(lamps[i], lamps[j])
            for k in range(j + 1, n):
                b = side(lamps[j], lamps[k])        #@ sides
                c = side(lamps[k], lamps[i])        #@ sides
                if a > 0 and b > 0 and c > 0 or a < 0 and b < 0 and c < 0:
                    lit += 1                        #@ lit
    return lit                                      #@ end
`,
        js: `
function side(p, q) {
  return p[0] * q[1] - p[1] * q[0];
}

function litFromAllSides(lamps) {
  const n = lamps.length;
  let lit = 0;                                      //@ begin
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = side(lamps[i], lamps[j]);
      for (let k = j + 1; k < n; k++) {
        const b = side(lamps[j], lamps[k]);         //@ sides
        const c = side(lamps[k], lamps[i]);         //@ sides
        if ((a > 0 && b > 0 && c > 0) || (a < 0 && b < 0 && c < 0)) {
          lit++;                                    //@ lit
        }
      }
    }
  }
  return lit;                                       //@ end
}
`,
        java: `
class Solution {
  static long side(int[] p, int[] q) {
    return (long) p[0] * q[1] - (long) p[1] * q[0];
  }

  static long litFromAllSides(int[][] lamps) {
    int n = lamps.length;
    long lit = 0;                                   //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        long a = side(lamps[i], lamps[j]);
        for (int k = j + 1; k < n; k++) {
          long b = side(lamps[j], lamps[k]);        //@ sides
          long c = side(lamps[k], lamps[i]);        //@ sides
          if ((a > 0 && b > 0 && c > 0) || (a < 0 && b < 0 && c < 0)) {
            lit++;                                  //@ lit
          }
        }
      }
    }
    return lit;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long side(const vector<int>& p, const vector<int>& q) {
  return (long long)p[0] * q[1] - (long long)p[1] * q[0];
}

long long litFromAllSides(const vector<vector<int>>& lamps) {
  int n = lamps.size();
  long long lit = 0;                                //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      long long a = side(lamps[i], lamps[j]);
      for (int k = j + 1; k < n; k++) {
        long long b = side(lamps[j], lamps[k]);     //@ sides
        long long c = side(lamps[k], lamps[i]);     //@ sides
        if ((a > 0 && b > 0 && c > 0) || (a < 0 && b < 0 && c < 0)) {
          lit++;                                    //@ lit
        }
      }
    }
  }
  return lit;                                       //@ end
}
`,
      },
    },
    {
      id: 'ask-all-others',
      name: 'Count the groups that miss, by their first lamp',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n lamps all others are looked at once, and a few products of counts replace the third loop. With 200,000 lamps that is still 40 billion looks.',
      idea: [
        'Turn it around and count the groups that leave a side dark. Their three lamps all stand within half a turn. So there is a first one, from which the other two come while you turn left by less than half a turn. If `ahead` lamps stand there, this lamp is the first of `ahead · (ahead − 1) / 2` such groups.',
        'Lamps in the same direction need a rule for who is first: the one that comes earlier in the list.',
        'That leaves groups with two lamps exactly opposite each other. There the statue lies on a side, whatever the third lamp is. A lamp with `opposite` lamps across finds `opposite · (n − 1 − opposite)` of them, and each such group is found from two of its lamps, so half of the sum is taken out.',
      ],
      right: 'A group misses the statue exactly if some half plane with the statue on its border holds all three lamps. Without two opposite lamps they then stand within less than half a turn, which has one first lamp, so the group is counted once. A group with an opposite pair is never counted that way, because no lamp of it has both others less than half a turn ahead. It is found from exactly two of its lamps. So every group that misses is taken out exactly once.',
      use: 'When there are some thousand lamps, or when single lamps come and go and you only need one of them again.',
      views: SQUARE,
      *steps({ lamps }) {
        const n = lamps.length
        let missed = 0, twice = 0
        yield { at: 'begin', say: 'Count the groups that miss the statue. Their lamps all stand within half a turn, and one of them comes first.', vars: { missed, twice }, square: square(lamps) }
        for (let i = 0; i < n; i++) {
          const ahead = aheadOf(lamps, i), opposite = oppositeOf(lamps, i), pairs = two(ahead.length), edge = opposite.length * (n - 1 - opposite.length)
          missed += pairs; twice += edge
          yield { at: ['look', 'first', 'edge'], say: `Within half a turn left of ${name(lamps[i])}: ${some(ahead.length, 'lamp')}. With ${name(lamps[i])} as the first, ${some(pairs, 'group')} ${pairs === 1 ? 'misses' : 'miss'}.${opposite.length ? ` Exactly opposite: ${opposite.length}, next to ${some(n - 1 - opposite.length, 'other')}.` : ''}`, vars: { missed, twice }, square: square(lamps, seen(i, ahead, opposite)) }
        }
        const lit = three(n) - missed - twice / 2
        yield { at: 'rest', say: `${some(three(n), 'group')} in all. ${missed} ${missed === 1 ? 'misses' : 'miss'}, and ${twice} / 2 = ${twice / 2} ${twice === 2 ? 'has' : 'have'} the statue on a side. ${lit} ${lit === 1 ? 'is' : 'are'} left.`, vars: { missed, twice }, square: square(lamps) }
        return lit
      },
      code: {
        python: `
def lit_from_all_sides(lamps):
    n = len(lamps)
    missed = twice = 0                                     #@ begin
    for i, (x, y) in enumerate(lamps):
        ahead = opposite = 0
        for j, (u, v) in enumerate(lamps):
            side, along = x * v - y * u, x * u + y * v     #@ look
            if side > 0 or side == 0 and along > 0 and j > i:
                ahead += 1
            elif side == 0 and along < 0:
                opposite += 1
        missed += ahead * (ahead - 1) // 2                 #@ first
        twice += opposite * (n - 1 - opposite)             #@ edge
    return n * (n - 1) * (n - 2) // 6 - missed - twice // 2  #@ rest
`,
        js: `
function litFromAllSides(lamps) {
  const n = lamps.length;
  let missed = 0, twice = 0;                               //@ begin
  for (let i = 0; i < n; i++) {
    const [x, y] = lamps[i];
    let ahead = 0, opposite = 0;
    for (let j = 0; j < n; j++) {
      const u = lamps[j][0], v = lamps[j][1];
      const side = x * v - y * u, along = x * u + y * v;   //@ look
      if (side > 0 || (side === 0 && along > 0 && j > i)) ahead++;
      else if (side === 0 && along < 0) opposite++;
    }
    missed += ahead * (ahead - 1) / 2;                     //@ first
    twice += opposite * (n - 1 - opposite);                //@ edge
  }
  return n * (n - 1) * (n - 2) / 6 - missed - twice / 2;   //@ rest
}
`,
        java: `
class Solution {
  static long litFromAllSides(int[][] lamps) {
    long n = lamps.length, missed = 0, twice = 0;            //@ begin
    for (int i = 0; i < n; i++) {
      long x = lamps[i][0], y = lamps[i][1], ahead = 0, opposite = 0;
      for (int j = 0; j < n; j++) {
        long u = lamps[j][0], v = lamps[j][1];
        long side = x * v - y * u, along = x * u + y * v;    //@ look
        if (side > 0 || (side == 0 && along > 0 && j > i)) ahead++;
        else if (side == 0 && along < 0) opposite++;
      }
      missed += ahead * (ahead - 1) / 2;                     //@ first
      twice += opposite * (n - 1 - opposite);                //@ edge
    }
    return n * (n - 1) * (n - 2) / 6 - missed - twice / 2;   //@ rest
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long litFromAllSides(const vector<vector<int>>& lamps) {
  long long n = lamps.size(), missed = 0, twice = 0;       //@ begin
  for (int i = 0; i < n; i++) {
    long long x = lamps[i][0], y = lamps[i][1], ahead = 0, opposite = 0;
    for (int j = 0; j < n; j++) {
      long long u = lamps[j][0], v = lamps[j][1];
      long long side = x * v - y * u, along = x * u + y * v;  //@ look
      if (side > 0 || (side == 0 && along > 0 && j > i)) ahead++;
      else if (side == 0 && along < 0) opposite++;
    }
    missed += ahead * (ahead - 1) / 2;                     //@ first
    twice += opposite * (n - 1 - opposite);                //@ edge
  }
  return n * (n - 1) * (n - 2) / 6 - missed - twice / 2;   //@ rest
}
`,
      },
    },
    {
      id: 'half-turn-that-rolls',
      name: 'Sort by direction and let half a turn roll round',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes about n · log₂ n comparisons, 3.5 million for 200,000 lamps. After that the start of the half turn goes round once and its end at most twice.',
      idea: [
        'Sort the lamps by their direction and put those of one direction together, with their number. Now the lamps ahead of a direction are the ones right behind it in the list, and at the end of the list it goes on from the front.',
        'When you go on to the next direction, the half turn in front of you turns as well. Nothing that was ahead falls out at the far end, only new lamps come in there. So the end never moves back: one pointer runs round, and a sum `ahead` is kept.',
        'For a direction with c lamps all groups with their first lamp there are taken out at once: the threes among `ahead + c` lamps, without the threes among `ahead` alone. If the next direction lies exactly across, its lamps are the opposite ones.',
      ],
      right: 'The counting is the same as before, only the lamps of one direction are taken together. The pointer may stay where it is, because a direction that was less than half a turn ahead of the last one is still less than half a turn ahead of the next one, unless it is that one itself. Whether a direction is still ahead is asked with a product of whole numbers. The angles are only used for sorting: different ones are at least half a trillionth apart, a thousand times more than their rounding.',
      use: 'For large numbers of points. The same rolling half turn finds the closest direction across, or the widest dark angle.',
      views: { ...SQUARE, order: { type: 'row', label: 'directions, turning left', index: false } },
      *steps({ lamps }) {
        const n = lamps.length, sorted = range(0, n).sort((i, j) => Math.atan2(lamps[i][1], lamps[i][0]) - Math.atan2(lamps[j][1], lamps[j][0]) || i - j), groups = []
        for (const i of sorted) { const g = groups.at(-1); if (g && cross(lamps[g[0]], lamps[i]) === 0 && dot(lamps[g[0]], lamps[i]) > 0) g.push(i); else groups.push([i]) }
        const m = groups.length, cells = groups.map((g) => `${lamps[g[0]].join(',')}${g.length > 1 ? ` ·${g.length}` : ''}`)
        const row = (tone = {}) => ({ cells, tone })
        yield { at: 'sort', say: `Sort the lamps by direction, turning left. ${m < n ? `${n} lamps stand in ${some(m, 'direction')}.` : 'Each has a direction of its own.'}`, vars: { n }, square: square(lamps, { rays: range(0, n).map((i) => [i, 'kept']) }), order: row() }
        let end = 0, ahead = 0, missed = 0, twice = 0
        for (let k = 0; k < m; k++) {
          const moved = end
          if (end > k) ahead -= groups[k].length; else end = k + 1
          while (end < k + m && cross(lamps[groups[k][0]], lamps[groups[end % m][0]]) > 0) { ahead += groups[end % m].length; end++ }
          const across = end < k + m && cross(lamps[groups[k][0]], lamps[groups[end % m][0]]) === 0 ? end % m : -1, c = groups[k].length, opposite = across < 0 ? 0 : groups[across].length
          const gone = three(ahead + c) - three(ahead), edge = c * opposite * (n - 1 - opposite)
          missed += gone; twice += edge
          const window = range(k + 1, end).map((g) => g % m), lampsOf = (list) => list.flatMap((g) => groups[g])
          const what = k === 0 ? `Half a turn from ${name(lamps[groups[0][0]])} reaches over` : end === moved || end === k + 1 ? `Go on to ${name(lamps[groups[k][0]])}. The end stays, and ahead ${ahead === 1 ? 'is' : 'are'}` : `Go on to ${name(lamps[groups[k][0]])}. The end moves on too, and ahead ${ahead === 1 ? 'is' : 'are'}`
          yield {
            at: [moved > k ? 'leave' : 'start', 'roll', 'first', 'edge'], say: `${what} ${some(ahead, 'lamp')}: ${some(gone, 'group')} ${gone === 1 ? 'misses' : 'miss'}.${opposite ? ` Exactly across: ${name(lamps[groups[across][0]])}${opposite > 1 ? ` and ${opposite - 1} more` : ''}.` : ''}`, vars: { k, end, ahead, missed, twice },
            square: square(lamps, { rays: [...lampsOf(window).map((i) => [i, 'pair']), ...lampsOf(across < 0 ? [] : [across]).map((i) => [i, 'bad']), ...groups[k].map((i) => [i, 'now'])], tone: { now: groups[k], pair: lampsOf(window), bad: across < 0 ? [] : groups[across] } }),
            order: row({ now: [k], pair: window, bad: across < 0 ? [] : [across] }),
          }
        }
        const lit = three(n) - missed - twice / 2
        yield { at: 'rest', say: `Once round. Of ${some(three(n), 'group')}, ${missed} ${missed === 1 ? 'misses' : 'miss'} the statue and ${twice} / 2 = ${twice / 2} ${twice === 2 ? 'has' : 'have'} it on a side. ${lit} ${lit === 1 ? 'is' : 'are'} left.`, vars: { missed, twice }, square: square(lamps), order: row() }
        return lit
      },
      code: {
        python: `
from math import atan2

def three(x):
    return x * (x - 1) * (x - 2) // 6

def lit_from_all_sides(lamps):
    n, ways, count = len(lamps), [], []
    for x, y in sorted(lamps, key=lambda p: atan2(p[1], p[0])):    #@ sort
        if ways:
            u, v = ways[-1]
            if u * y - v * x == 0 and u * x + v * y > 0:
                count[-1] += 1
                continue
        ways.append((x, y))
        count.append(1)
    m = len(ways)
    end = ahead = missed = twice = 0
    for k, (x, y) in enumerate(ways):
        if end > k:
            ahead -= count[k]                                      #@ leave
        else:
            end = k + 1                                            #@ start
        opposite = 0
        while end < k + m:                                         #@ roll
            u, v = ways[end % m]
            side = x * v - y * u
            if side <= 0:
                if side == 0:
                    opposite = count[end % m]
                break
            ahead += count[end % m]
            end += 1
        missed += three(ahead + count[k]) - three(ahead)           #@ first
        twice += count[k] * opposite * (n - 1 - opposite)          #@ edge
    return three(n) - missed - twice // 2                          #@ rest
`,
        js: `
function three(x) {
  return x * (x - 1) * (x - 2) / 6;
}

function litFromAllSides(lamps) {
  const n = lamps.length, ways = [], count = [];
  const order = lamps.map(([x, y]) => [Math.atan2(y, x), x, y]);
  order.sort((p, q) => p[0] - q[0]);                               //@ sort
  for (const [, x, y] of order) {
    const [u, v] = ways.length > 0 ? ways[ways.length - 1] : [0, 0];
    if (u * y - v * x === 0 && u * x + v * y > 0) {
      count[count.length - 1]++;
    } else {
      ways.push([x, y]);
      count.push(1);
    }
  }
  const m = ways.length;
  let end = 0, ahead = 0, missed = 0, twice = 0;
  for (let k = 0; k < m; k++) {
    if (end > k) ahead -= count[k];                                //@ leave
    else end = k + 1;                                              //@ start
    const [x, y] = ways[k];
    let opposite = 0;
    while (end < k + m) {                                          //@ roll
      const [u, v] = ways[end % m], side = x * v - y * u;
      if (side === 0) opposite = count[end % m];
      if (side <= 0) break;
      ahead += count[end % m];
      end++;
    }
    missed += three(ahead + count[k]) - three(ahead);              //@ first
    twice += count[k] * opposite * (n - 1 - opposite);             //@ edge
  }
  return three(n) - missed - twice / 2;                            //@ rest
}
`,
        java: `
import java.util.*;

class Solution {
  static long three(long x) {
    return x * (x - 1) * (x - 2) / 6;
  }

  static long litFromAllSides(int[][] lamps) {
    int n = lamps.length, m = 0;
    double[][] order = new double[n][];
    for (int i = 0; i < n; i++) {
      int[] p = lamps[i];
      order[i] = new double[] {Math.atan2(p[1], p[0]), p[0], p[1]};
    }
    Arrays.sort(order, (p, q) -> Double.compare(p[0], q[0]));        //@ sort
    long[] px = new long[n], py = new long[n], count = new long[n];
    for (double[] lamp : order) {
      long x = (long) lamp[1], y = (long) lamp[2];
      int last = Math.max(0, m - 1);
      long side = px[last] * y - py[last] * x, along = px[last] * x + py[last] * y;
      if (m > 0 && side == 0 && along > 0) {
        count[last]++;
      } else {
        px[m] = x;
        py[m] = y;
        count[m++] = 1;
      }
    }
    long ahead = 0, missed = 0, twice = 0;
    int end = 0;
    for (int k = 0; k < m; k++) {
      if (end > k) ahead -= count[k];                                //@ leave
      else end = k + 1;                                              //@ start
      long opposite = 0;
      while (end < k + m) {                                          //@ roll
        int e = end % m;
        long side = px[k] * py[e] - py[k] * px[e];
        if (side == 0) opposite = count[e];
        if (side <= 0) break;
        ahead += count[e];
        end++;
      }
      missed += three(ahead + count[k]) - three(ahead);              //@ first
      twice += count[k] * opposite * (n - 1 - opposite);             //@ edge
    }
    return three(n) - missed - twice / 2;                            //@ rest
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <tuple>
#include <vector>
using namespace std;

long long three(long long x) { return x * (x - 1) * (x - 2) / 6; }

long long litFromAllSides(const vector<vector<int>>& lamps) {
  long long n = lamps.size(), ahead = 0, missed = 0, twice = 0;
  vector<tuple<double, long long, long long>> order;
  for (const auto& p : lamps) order.push_back({atan2(p[1], p[0]), p[0], p[1]});
  sort(order.begin(), order.end());                                //@ sort
  vector<long long> px, py, count;
  for (const auto& [angle, x, y] : order) {
    int last = (int)count.size() - 1;
    if (last >= 0 && px[last] * y - py[last] * x == 0 && px[last] * x + py[last] * y > 0) {
      count[last]++;
    } else {
      px.push_back(x);
      py.push_back(y);
      count.push_back(1);
    }
  }
  int m = count.size(), end = 0;
  for (int k = 0; k < m; k++) {
    if (end > k) ahead -= count[k];                                //@ leave
    else end = k + 1;                                              //@ start
    long long opposite = 0;
    while (end < k + m) {                                          //@ roll
      int e = end % m;
      long long side = px[k] * py[e] - py[k] * px[e];
      if (side == 0) opposite = count[e];
      if (side <= 0) break;
      ahead += count[e];
      end++;
    }
    missed += three(ahead + count[k]) - three(ahead);              //@ first
    twice += count[k] * opposite * (n - 1 - opposite);             //@ edge
  }
  return three(n) - missed - twice / 2;                            //@ rest
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a statue on a side as well',
      js: `
function litFromAllSides(lamps) {
  const a = lamps.map(([x, y]) => Math.atan2(y, x)).sort((p, q) => p - q), n = a.length, T = 2 * Math.PI;
  let missed = 0, end = 0;
  for (let k = 0; k < n; k++) {
    if (end < k + 1) end = k + 1;
    while (end < k + n && (end < n ? a[end] : a[end - n] + T) - a[k] < Math.PI - 1e-13) end++;
    const s = end - k - 1;
    missed += s * (s - 1) / 2;
  }
  return n * (n - 1) * (n - 2) / 6 - missed;
}
`,
    },
    {
      name: 'Takes out opposite lamps from both ends',
      js: `
function litFromAllSides(lamps) {
  const a = lamps.map(([x, y]) => Math.atan2(y, x)).sort((p, q) => p - q), n = a.length, T = 2 * Math.PI;
  let missed = 0, end = 0;
  for (let k = 0; k < n; k++) {
    if (end < k + 1) end = k + 1;
    while (end < k + n && (end < n ? a[end] : a[end - n] + T) - a[k] <= Math.PI + 1e-13) end++;
    const s = end - k - 1;
    missed += s * (s - 1) / 2;
  }
  return n * (n - 1) * (n - 2) / 6 - missed;
}
`,
    },
    {
      name: 'Does not go over the seam',
      js: `
function litFromAllSides(lamps) {
  const s = lamps.map((p) => [Math.atan2(p[1], p[0]), p]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), n = s.length;
  const side = (p, q) => p[0] * q[1] - p[1] * q[0], along = (p, q) => p[0] * q[0] + p[1] * q[1];
  let missed = 0, twice = 0, end = 0, same = 0;
  for (let k = 0; k < n; k++) {
    if (end < k + 1) end = k + 1;
    while (end < n && (side(s[k], s[end]) > 0 || (side(s[k], s[end]) === 0 && along(s[k], s[end]) > 0))) end++;
    const a = end - k - 1;
    missed += a * (a - 1) / 2;
    same = k > 0 && side(s[k - 1], s[k]) === 0 && along(s[k - 1], s[k]) > 0 ? same : 0;
    let e = end, opposite = 0;
    if (!(k > 0 && side(s[k - 1], s[k]) === 0 && along(s[k - 1], s[k]) > 0)) {
      while (e < n && side(s[k], s[e]) === 0) { e++; opposite++; }
      same = opposite;
    }
    twice += same * (n - 1 - same);
  }
  return n * (n - 1) * (n - 2) / 6 - missed - Math.floor(twice / 2);
}
`,
    },
    {
      name: 'Counts each direction only once',
      js: `
function litFromAllSides(lamps) {
  const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b)), seen = new Set(), ways = [];
  for (const [x, y] of lamps) {
    const g = gcd(x, y), key = x / g + ',' + y / g;
    if (!seen.has(key)) { seen.add(key); ways.push([x / g, y / g]); }
  }
  const n = ways.length, side = (p, q) => p[0] * q[1] - p[1] * q[0];
  if (n > 2000) return 0;
  let missed = 0, twice = 0;
  for (let i = 0; i < n; i++) {
    let ahead = 0, opposite = 0;
    for (let j = 0; j < n; j++) {
      const s = side(ways[i], ways[j]);
      if (s > 0) ahead++;
      else if (s === 0 && j !== i) opposite++;
    }
    missed += ahead * (ahead - 1) / 2;
    twice += opposite * (n - 1 - opposite);
  }
  return n * (n - 1) * (n - 2) / 6 - missed - twice / 2;
}
`,
    },
    {
      name: 'Counts lamps of one direction as ahead of each other',
      js: `
function litFromAllSides(lamps) {
  const n = lamps.length;
  if (n > 2000) return 0;
  let missed = 0, twice = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = lamps[i];
    let ahead = 0, opposite = 0;
    for (let j = 0; j < n; j++) {
      const side = x * lamps[j][1] - y * lamps[j][0], along = x * lamps[j][0] + y * lamps[j][1];
      if (side > 0 || (side === 0 && along > 0 && j !== i)) ahead++;
      else if (side === 0 && along < 0) opposite++;
    }
    missed += ahead * (ahead - 1) / 2;
    twice += opposite * (n - 1 - opposite);
  }
  return n * (n - 1) * (n - 2) / 6 - missed - twice / 2;
}
`,
    },
    {
      name: 'Compares angles with a tolerance',
      js: `
function litFromAllSides(lamps) {
  const a = lamps.map(([x, y]) => Math.atan2(y, x)), n = a.length, T = 2 * Math.PI, EPS = 1e-7;
  if (n > 2000) return 0;
  let missed = 0, twice = 0;
  for (let i = 0; i < n; i++) {
    let ahead = 0, opposite = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const d = (a[j] - a[i] + T) % T;
      if (d < EPS || d > T - EPS) { if (j > i) ahead++; }
      else if (Math.abs(d - Math.PI) < EPS) opposite++;
      else if (d < Math.PI) ahead++;
    }
    missed += ahead * (ahead - 1) / 2;
    twice += opposite * (n - 1 - opposite);
  }
  return n * (n - 1) * (n - 2) / 6 - missed - twice / 2;
}
`,
    },
    {
      name: 'Keeps the result in 32 bits',
      js: `
function litFromAllSides(lamps) {
  const s = lamps.map((p) => [Math.atan2(p[1], p[0]), p]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), n = s.length;
  const side = (p, q) => p[0] * q[1] - p[1] * q[0], along = (p, q) => p[0] * q[0] + p[1] * q[1];
  const ways = [], count = [];
  for (const p of s) {
    const w = ways[ways.length - 1];
    if (w && side(w, p) === 0 && along(w, p) > 0) count[count.length - 1]++;
    else { ways.push(p); count.push(1); }
  }
  const m = ways.length, three = (x) => x * (x - 1) * (x - 2) / 6;
  let end = 0, ahead = 0, lit = three(n) | 0, twice = 0;
  for (let k = 0; k < m; k++) {
    if (end > k) ahead -= count[k]; else end = k + 1;
    while (end < k + m && side(ways[k], ways[end % m]) > 0) ahead += count[end++ % m];
    const o = end < k + m && side(ways[k], ways[end % m]) === 0 ? count[end % m] : 0;
    lit = (lit - three(ahead + count[k]) + three(ahead)) | 0;
    twice += count[k] * o * (n - 1 - o);
  }
  return (lit - twice / 2) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting lamps that stand exactly opposite', text: 'Two opposite lamps are not within less than half a turn, so the count of misses passes them over. But the statue lies on the side between them. Such groups have to be taken out on their own.', wrong: 'Counts a statue on a side as well', shows: { lamps: [[3, 2], [-3, -2], [1, -4]] } },
    { title: 'Taking them out from both ends', text: 'Letting half a turn include its very end seems to cover the opposite lamps. But then both lamps of such a pair can be the first one, and some groups are taken out twice.', wrong: 'Takes out opposite lamps from both ends', shows: { lamps: [[2, 0], [4, 0], [-3, 0]] } },
    { title: 'Stopping at the end of the list', text: 'The sorted list is a circle that was cut open somewhere. For the last directions the half turn goes on at the front, so the pointer needs to run on to `k + m`, with the remainder of `m` as its place.', wrong: 'Does not go over the seam', shows: { lamps: [[-5, 3], [-2, -1], [-1, -6]] } },
    { title: 'Lamps of one direction', text: 'If each of two lamps in one direction counts the other one as ahead, groups with both are taken out twice. Give them an order, or take the whole direction at once.', wrong: 'Counts lamps of one direction as ahead of each other', shows: { lamps: [[1, 1], [2, 2], [-4, 1], [-5, 1]] } },
    { title: 'Comparing angles with a tolerance', text: 'Places up to 1,000,000 give directions that differ by less than a billionth. A tolerance that is meant to hide rounding then hides real differences. The product `ax · by − ay · bx` is a whole number and decides exactly.', wrong: 'Compares angles with a tolerance', shows: { lamps: [[9999, 9998], [-9998, -9997], [3, -3]] } },
  ],
  questions: [
    { q: 'Why count the groups that do not work?', a: 'Because they have an order: all three lamps lie within half a turn, so one of them is the first. That turns a question about three lamps into one about a single lamp and a count. For a group that surrounds the statue no lamp stands out like this.' },
    { q: 'Is it safe to sort by atan2?', a: 'Here it is. With whole numbers up to 1,000,000 two different directions are at least 0.0000000000005 apart, and atan2 is right to about 0.0000000000000005. For numbers up to a billion sort with the product of two places instead, after splitting them into an upper and a lower half.' },
    { q: 'How large can the answer be?', a: 'With 200,000 lamps spread over three directions it is 296 trillion, and evenly spread around the statue about 333 trillion. Even the product before the division by 6 stays below 2 to the power of 53, so JavaScript works with exact numbers.' },
    { q: 'What changes if the centre is another point?', a: 'Nothing but the first line: subtract that point from every place, so that it becomes (0, 0). The differences can be twice as large as the numbers before, so check the room in your products.' },
  ],
  related: ['sort-points-around-a-centre', 'does-a-triangle-contain-a-point', 'count-possible-triangles', 'left-or-right-of-a-line'],
}
