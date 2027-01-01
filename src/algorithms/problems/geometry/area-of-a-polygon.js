const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const name = (p) => `(${p[0]}, ${p[1]})`
const put = (n) => (n < 0 ? `(${n})` : `${n}`)
const round = (list, look) => list.map((a, i) => [a, list[(i + 1) % list.length], ...(look ? [look] : [])])
const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0])

const between = (a, b, p) => Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1])
function meet(a, b, c, d) {
  const [s, t, u, v] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)].map(Math.sign)
  return (s !== t && u !== v) || (!s && between(a, b, c)) || (!t && between(a, b, d)) || (!u && between(c, d, a)) || (!v && between(c, d, b))
}
// Two sides that have no corner in common must not meet, and two neighbours only in their corner.
function tangled(q) {
  const n = q.length
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n], c = q[(i + 2) % n]
    if ((a[0] === b[0] && a[1] === b[1]) || (turn(a, b, c) === 0 && (between(a, b, c) || between(b, c, a)))) return true
    for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && meet(a, b, q[j], q[(j + 1) % n])) return true
  }
  return false
}
const lowest = (q) => q.reduce((low, p, i) => (p[0] < q[low][0] || (p[0] === q[low][0] && p[1] < q[low][1]) ? i : low), 0)

export default {
  rank: 176,
  title: 'Area of a polygon',
  known: ['shoelace formula', "Gauss's area formula", 'ear clipping'],
  also: ['area of an irregular shape', 'signed area', 'surface of a shape from its corners', 'triangulation of a polygon'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Work out how large a piece of land is from the places of its corners, also when it has dents.',

  task: [
    'A piece of land has straight borders, and a stone stands at every corner. A surveyor walks once round it and writes down the place of each stone as `[x, y]`. The list `corners` holds them in this order. The borders do not cross or touch each other, but they may run inwards.',
    'Return **twice** the area. The area itself can end in a half, twice the area is always a whole number.',
    'The walk may go either way round and may begin at any stone. A stone can also stand in the middle of a straight border.',
  ],
  call: {
    name: 'twiceArea',
    takes: { corners: { type: 'int[][]', label: 'Corner stones in order', min: -100000, max: 100000, least: 3, upTo: 50000, wide: 2, most: 10 } },
    gives: 'long',
    valid({ corners }) {
      if (corners.some((p) => p.length !== 2)) return 'Each corner needs exactly two numbers, x and y.'
      if (corners.length <= 60 && tangled(corners)) return 'The borders must not cross or touch each other. Name the corners in the order in which you walk past them.'
    },
  },
  examples: [
    { in: { corners: [[1, 2], [8, 0], [10, 6], [6, 3], [3, 7], [0, 4]] }, out: 67, why: 'The land covers 33.5 squares. At (6, 3) the border runs inwards, and what lies outside there does not count.' },
    { in: { corners: [[1, 1], [4, 6], [8, 3]] }, out: 29, why: 'A triangle with an area of 14.5. Here the walk goes with the clock. The area is not below zero because of that.' },
    { in: { corners: [[0, 0], [4, 0], [8, 0], [8, 3], [0, 3]] }, out: 48, why: 'A rectangle, 8 wide and 3 high. The stone at (4, 0) stands in the middle of a border and changes nothing.' },
  ],
  limits: [
    { is: '3 to 50,000 corners', so: 'Taking the land apart triangle by triangle needs billions of comparisons. One walk along the border needs 50,000 steps.' },
    { is: 'x and y from -100,000 to 100,000', so: 'Twice the area reaches 80 billion. In Java and C++ that needs 64 bits, in JavaScript it is still exact.' },
  ],
  hints: [
    'You know how to work out the area of a triangle. Can you take a shape with many corners apart into triangles?',
    'Look at one border alone, and at the strip between it and the line at height 0. How large is this strip?',
    'Walk round and add the strips under the borders that go to the left. What do you have to do with those under the borders that go to the right?',
  ],
  asks: {
    views: { land: { type: 'plane', label: 'the land from above' } },
    *steps({ corners }) {
      const all = range(0, corners.length)
      yield { say: 'Six stones, noted in the order of a walk round the land. The first one is at (1, 2).', land: { points: corners, tone: { now: [0] } } }
      yield { say: 'The borders run straight from each stone to the next, and from the last one, (0, 4), back to the first.', land: { points: corners, lines: [...round(all).slice(0, -1), [5, 0, 'now']], tone: { now: [0, 5] } } }
      yield { say: 'At (6, 3) the border runs inwards. The part between (10, 6), (6, 3) and (3, 7) is outside and does not count.', land: { points: corners, lines: [...round(all), [2, 4, 'bad']], tone: { bad: [3] } } }
      yield { say: 'Inside there is room for 33.5 squares of size 1. The answer is twice that, 67.', land: { points: corners, shape: all } }
    },
  },
  cases: [
    { name: 'The smallest triangle', in: { corners: [[4, 4], [5, 4], [4, 5]] } },
    { name: 'A splinter', in: { corners: [[0, 0], [3, 2], [5, 3]] } },
    { name: 'The largest square', in: { corners: [[-100000, -100000], [100000, -100000], [100000, 100000], [-100000, 100000]] } },
    { name: 'The largest square, with the clock', in: { corners: [[100000, 100000], [100000, -100000], [-100000, -100000], [-100000, 100000]] } },
    { name: 'All below zero', in: { corners: [[-9, -2], [-7, -8], [-2, -9], [-4, -5], [-1, -1]] } },
    { name: 'On both sides of height 0', in: { corners: [[-3, -4], [5, -2], [2, 1], [6, 5], [-2, 3], [0, 0]] } },
    { name: 'The first stone is in a dent', in: { corners: [[4, 3], [8, 8], [0, 8], [0, 0], [8, 0]] } },
    { name: 'A comb with three teeth', in: { corners: [[0, 0], [10, 0], [10, 9], [8, 2], [6, 9], [4, 2], [2, 9]] } },
    { name: 'Wound up like a snail', in: { corners: [[0, 0], [9, 0], [9, 9], [2, 9], [2, 4], [5, 4], [5, 6], [4, 6], [4, 7], [7, 7], [7, 2], [0, 2]] } },
    { name: 'A stone on every border', in: { corners: [[0, 2], [0, 0], [3, 0], [6, 0], [6, 2], [6, 4], [3, 4], [0, 4]] } },
  ],
  large: [1000, 50000],
  // Seen from a place inside, the corners lie in rising directions, so the borders cannot cross.
  random(r, n) {
    if (n) {
      const list = range(0, n).map((i) => { const R = r.int(50000, 100000), w = (2 * Math.PI * i) / n; return [Math.round(R * Math.cos(w)), Math.round(R * Math.sin(w))] })
      return { corners: r.chance(0.5) ? list : list.reverse() }
    }
    for (;;) {
      const at = [r.int(-1, 7), r.int(-1, 5)], seen = new Map()
      for (const p of r.list(r.int(3, 9), () => [r.int(-2, 10), r.int(-2, 7)])) {
        const w = Math.atan2(p[1] - at[1], p[0] - at[0])
        if ((p[0] !== at[0] || p[1] !== at[1]) && ![...seen.keys()].some((x) => Math.abs(x - w) < 1e-9)) seen.set(w, p)
      }
      const list = [...seen].sort((a, b) => a[0] - b[0]).map(([, p]) => p)
      if (list.length < 3 || tangled(list)) continue
      const start = r.int(0, list.length - 1), corners = [...list.slice(start), ...list.slice(0, start)]
      return { corners: r.chance(0.5) ? corners : corners.reverse() }
    }
  },
  // A comb: two corners at the bottom, and above them teeth from the right to the left.
  worst(n) {
    const step = Math.max(1, Math.floor(200000 / (n - 1)))
    return { corners: [[-100000, -100000], [100000, -100000], ...range(0, n - 2).map((i) => [100000 - step * (i + 1), i % 2 ? -99990 : 100000])] }
  },

  approaches: [
    {
      id: 'cut-off-the-ears',
      name: 'Cut off one triangle after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Testing one corner takes a look at all the others. There are n tests at the start and two new ones after each of the n - 2 cuts.',
      idea: [
        'Three corners in a row make a triangle. If it lies completely inside the land, it is called an **ear**. Cut it off, and what is left has one corner less. At the end there is nothing left, and the areas of all pieces have been added up.',
        'A corner is an ear if two things hold. The border turns there to the same side as the whole walk, otherwise it is a dent. And no other corner lies in the triangle or on its edge.',
        'After a cut only the two corners beside it have new neighbours. So remember for each corner whether it is an ear, and test only these two again.',
      ],
      right: 'Every shape without crossing borders can be split into triangles by lines between its corners, and at least two of these triangles have two borders of the land as sides. So there is always an ear to cut, down to the last triangle. The pieces do not overlap and leave no gap.',
      use: 'When you need the triangles themselves, for example to draw the shape on a screen. For the area alone it is much too much work.',
      views: { land: { type: 'plane', label: 'what is left of the land' } },
      *steps({ corners }) {
        const n = corners.length, next = range(0, n).map((i) => (i + 1) % n), prev = range(0, n).map((i) => (i + n - 1) % n), gone = []
        const draw = (extra, tone) => {
          const left = range(0, n).filter((i) => !gone.includes(i))
          return { land: { points: corners, lines: [...left.map((i) => [i, next[i]]), ...(extra.lines ?? [])], ...(extra.shape ? { shape: extra.shape } : {}), tone: { gone: [...gone], ...tone } } }
        }
        const low = lowest(corners), way = Math.sign(turn(corners[prev[low]], corners[low], corners[next[low]]))
        yield { at: 'way', say: `No stone is further left than ${name(corners[low])}, so this corner is no dent. The border turns ${way > 0 ? 'left' : 'right'} there, so the walk goes ${way > 0 ? 'against' : 'with'} the clock.`, vars: { way }, ...draw({}, { now: [low] }) }
        const test = (b) => {
          const a = prev[b], c = next[b], t = turn(corners[a], corners[b], corners[c]) * way
          if (t <= 0) return { t }
          for (let i = next[c]; i !== a; i = next[i]) {
            const p = corners[i]
            if (turn(corners[a], corners[b], p) * way >= 0 && turn(corners[b], corners[c], p) * way >= 0 && turn(corners[c], corners[a], p) * way >= 0) return { t, inside: i }
          }
          return { t, ear: true }
        }
        const ear = []
        for (let b = 0; b < n; b++) {
          const { t, inside, ear: yes } = test(b), a = prev[b], c = next[b], me = name(corners[b])
          ear.push(Boolean(yes))
          if (yes) yield { at: 'ear', say: `${me} is an ear. The border turns ${way > 0 ? 'left' : 'right'}, and the triangle with its neighbours holds no other stone.`, vars: { ears: ear.filter(Boolean).length }, ...draw({ shape: [a, b, c] }, { now: [b] }) }
          else if (inside === undefined) yield { at: 'dent', say: t === 0 ? `At ${me} the border runs straight on. That makes no triangle, so it is no ear.` : `At ${me} the border turns the other way. This is a dent, so there is nothing to cut off.`, vars: { ears: ear.filter(Boolean).length }, ...draw({ lines: [[a, c, 'bad']] }, { bad: [b] }) }
          else yield { at: 'inside', say: `${me} is no ear. ${name(corners[inside])} lies in its triangle${turn(corners[a], corners[c], corners[inside]) === 0 ? ' or on its edge' : ''}, so the cut would run into the border.`, vars: { ears: ear.filter(Boolean).length }, ...draw({ lines: [[a, c, 'bad']] }, { now: [b], bad: [inside] }) }
        }
        let sum = 0, b = 0
        for (let left = n; left > 2; left--) {
          while (!ear[b]) b = next[b]
          const a = prev[b], c = next[b], t = Math.abs(turn(corners[a], corners[b], corners[c]))
          sum += t
          yield { at: 'cut', say: `${left > 3 ? `Cut off the ear at ${name(corners[b])}` : `The last triangle is left, with ${name(corners[b])}`}. Twice its area is ${t}, together that makes ${sum}.`, vars: { left, sum }, ...draw({ shape: [a, b, c] }, { now: [b] }) }
          gone.push(b)
          next[a] = c
          prev[c] = a
          ear[a] = Boolean(test(a).ear)
          ear[c] = Boolean(test(c).ear)
          if (left > 4) yield { at: 'again', say: `${name(corners[a])} and ${name(corners[c])} have a new neighbour, so test them again. ${ear[a] && ear[c] ? 'Both are ears' : ear[a] || ear[c] ? `Only ${name(corners[ear[a] ? a : c])} is an ear` : 'None of them is an ear'}.`, vars: { left: left - 1, sum }, ...draw({}, { pair: [a, c] }) }
          b = c
        }
        yield { at: 'end', say: `Nothing is left. Twice the area is ${sum}.`, vars: { sum }, land: { points: corners, shape: range(0, n) } }
        return sum
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def twice_area(corners):
    n = len(corners)
    following = [(i + 1) % n for i in range(n)]
    before = [(i - 1) % n for i in range(n)]
    low = min(range(n), key=lambda i: corners[i])
    corner = turn(corners[low - 1], corners[low], corners[following[low]])
    way = 1 if corner > 0 else -1                   #@ way

    def is_ear(j):
        i, k = before[j], following[j]
        a, b, c = corners[i], corners[j], corners[k]
        if turn(a, b, c) * way <= 0:                #@ dent
            return False                            #@ dent
        other = following[k]
        while other != i:
            p = corners[other]
            if min(turn(a, b, p) * way, turn(b, c, p) * way, turn(c, a, p) * way) >= 0:
                return False                        #@ inside
            other = following[other]
        return True                                 #@ ear

    ear = [is_ear(j) for j in range(n)]
    total, j = 0, 0
    for _ in range(n - 2):
        while not ear[j]:
            j = following[j]
        i, k = before[j], following[j]
        total += abs(turn(corners[i], corners[j], corners[k]))   #@ cut
        following[i], before[k] = k, i              #@ cut
        ear[i], ear[k] = is_ear(i), is_ear(k)       #@ again
        j = k
    return total                                    #@ end
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function twiceArea(corners) {
  const n = corners.length;
  const next = corners.map((_, i) => (i + 1) % n);
  const before = corners.map((_, i) => (i + n - 1) % n);
  let low = 0;
  corners.forEach(([x, y], i) => {
    const [lx, ly] = corners[low];
    if (x < lx || (x === lx && y < ly)) low = i;
  });
  const way = Math.sign(turn(corners[before[low]], corners[low], corners[next[low]]));   //@ way

  function isEar(j) {
    const i = before[j], k = next[j];
    const a = corners[i], b = corners[j], c = corners[k];
    if (turn(a, b, c) * way <= 0) return false;    //@ dent
    for (let other = next[k]; other !== i; other = next[other]) {
      const p = corners[other];
      const near = turn(a, b, p) * way >= 0 && turn(b, c, p) * way >= 0;
      if (near && turn(c, a, p) * way >= 0) return false;   //@ inside
    }
    return true;                                   //@ ear
  }

  const ear = corners.map((_, j) => isEar(j));
  let total = 0, j = 0;
  for (let left = n; left > 2; left--) {
    while (!ear[j]) j = next[j];
    const i = before[j], k = next[j];
    total += Math.abs(turn(corners[i], corners[j], corners[k]));   //@ cut
    next[i] = k; before[k] = i;                    //@ cut
    ear[i] = isEar(i); ear[k] = isEar(k);          //@ again
    j = k;
  }
  return total;                                    //@ end
}
`,
        java: `
class Solution {
  static int[][] corners;
  static int[] next, before;
  static int way;

  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static boolean isEar(int j) {
    int i = before[j], k = next[j];
    int[] a = corners[i], b = corners[j], c = corners[k];
    if (turn(a, b, c) * way <= 0) return false;    //@ dent
    for (int other = next[k]; other != i; other = next[other]) {
      int[] p = corners[other];
      if (turn(a, b, p) * way >= 0 && turn(b, c, p) * way >= 0 && turn(c, a, p) * way >= 0)
        return false;                              //@ inside
    }
    return true;                                   //@ ear
  }

  static long twiceArea(int[][] given) {
    corners = given;
    int n = corners.length, low = 0;
    next = new int[n];
    before = new int[n];
    for (int i = 0; i < n; i++) {
      next[i] = (i + 1) % n;
      before[i] = (i + n - 1) % n;
      int[] p = corners[i], q = corners[low];
      if (p[0] < q[0] || (p[0] == q[0] && p[1] < q[1])) low = i;
    }
    way = Long.signum(turn(corners[before[low]], corners[low], corners[next[low]]));   //@ way
    boolean[] ear = new boolean[n];
    for (int j = 0; j < n; j++) ear[j] = isEar(j);
    long total = 0;
    int j = 0;
    for (int left = n; left > 2; left--) {
      while (!ear[j]) j = next[j];
      int i = before[j], k = next[j];
      total += Math.abs(turn(corners[i], corners[j], corners[k]));   //@ cut
      next[i] = k; before[k] = i;                  //@ cut
      ear[i] = isEar(i); ear[k] = isEar(k);        //@ again
      j = k;
    }
    return total;                                  //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

long long twiceArea(const vector<Point>& corners) {
  int n = corners.size(), low = 0;
  vector<int> following(n), before(n);
  for (int i = 0; i < n; i++) {
    following[i] = (i + 1) % n;
    before[i] = (i + n - 1) % n;
    if (corners[i] < corners[low]) low = i;
  }
  int way = turn(corners[before[low]], corners[low], corners[following[low]]) > 0 ? 1 : -1;   //@ way

  auto isEar = [&](int j) {
    int i = before[j], k = following[j];
    const Point &a = corners[i], &b = corners[j], &c = corners[k];
    if (turn(a, b, c) * way <= 0) return false;    //@ dent
    for (int other = following[k]; other != i; other = following[other]) {
      const Point& p = corners[other];
      if (turn(a, b, p) * way >= 0 && turn(b, c, p) * way >= 0 && turn(c, a, p) * way >= 0)
        return false;                              //@ inside
    }
    return true;                                   //@ ear
  };

  vector<bool> ear(n);
  for (int j = 0; j < n; j++) ear[j] = isEar(j);
  long long total = 0;
  int j = 0;
  for (int left = n; left > 2; left--) {
    while (!ear[j]) j = following[j];
    int i = before[j], k = following[j];
    total += llabs(turn(corners[i], corners[j], corners[k]));   //@ cut
    following[i] = k; before[k] = i;               //@ cut
    ear[i] = isEar(i); ear[k] = isEar(k);          //@ again
    j = k;
  }
  return total;                                    //@ end
}
`,
      },
    },
    {
      id: 'strips-under-the-borders',
      name: 'Add and take away the strips under the borders',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication for each border. Nothing has to be remembered but the sum.',
      idea: [
        'Between a border and the line at height 0 lies a strip with a slanted top. Its width is the way in x, its height is the middle of the two heights at its ends. So twice its area is the width times the sum of both heights.',
        'Walk round against the clock. The borders on the upper side of the land go to the left. Their strips reach from the top of the land down to height 0, which is too much. The borders on the lower side go to the right, and their strips are exactly what is too much. So add the first kind and take away the second.',
        'The formula does this without a question: `a.x - b.x` is above 0 on the way to the left and below 0 on the way to the right. With the clock all signs are turned round, so take the sum without its sign at the end.',
      ],
      right: 'Look at any place above height 0 and at the borders over it. If the place is outside, half of them go to the left and half to the right, so it is counted as often as it is taken away. If it is inside, one more belongs to the upper side of the land than to the lower side, and it counts once. Below height 0 the heights are negative, and the same holds upside down.',
      use: 'When the shape is given by its corners. This is also the way to the area under a curve that was measured at some places.',
      views: { land: { type: 'plane', label: 'strip between a border and height 0' } },
      *steps({ corners }) {
        const n = corners.length, all = range(0, n)
        const draw = (a, b, look) => {
          const points = [...corners], foot = (i) => { if (corners[i][1] === 0) return i; return points.push([corners[i][0], 0]) - 1 }
          const ends = [...new Set([a, b, foot(b), foot(a)])]
          return { land: { points, lines: [...round(all).filter(([i]) => i !== a), [a, b, look]], ...(ends.length > 2 && look !== 'kept' ? { shape: { of: ends, tone: look } } : {}), tone: { now: [a, b] } } }
        }
        yield { at: 'start', say: `Each border has a strip below it that reaches down to height 0. Begin with the border from the last stone, ${name(corners.at(-1))}, to the first.`, vars: { sum: 0 }, land: { points: corners, lines: round(all) } }
        let sum = 0
        for (const j of all) {
          const i = (j + n - 1) % n, a = corners[i], b = corners[j], wide = a[0] - b[0], t = wide * (a[1] + b[1])
          sum += t
          const track = `${name(a)} to ${name(b)}`
          yield { at: 'strip', say: wide === 0 ? `From ${track} the way goes straight ${b[1] > a[1] ? 'up' : 'down'}. No strip, the sum stays ${sum}.` : `From ${track} it goes ${Math.abs(wide)} to the ${wide > 0 ? 'left: add' : 'right: take away'} ${Math.abs(wide)} · (${a[1]} + ${put(b[1])}) = ${Math.abs(wide) * (a[1] + b[1])}. The sum is ${sum}.`, vars: { wide, sum }, ...draw(i, j, wide > 0 ? 'good' : wide < 0 ? 'bad' : 'kept') }
        }
        yield { at: 'end', say: sum > 0 ? `What lies below the land was added and taken away again. What is left over is ${sum}, twice the area.` : `The sum is below 0, because this walk went with the clock. Without the sign it is ${-sum}, twice the area.`, vars: { sum }, land: { points: corners, shape: all } }
        return Math.abs(sum)
      },
      code: {
        python: `
def twice_area(corners):
    total = 0                                       #@ start
    ax, ay = corners[-1]
    for bx, by in corners:
        total += (ax - bx) * (ay + by)              #@ strip
        ax, ay = bx, by
    return abs(total)                               #@ end
`,
        js: `
function twiceArea(corners) {
  let total = 0;                                   //@ start
  let [ax, ay] = corners[corners.length - 1];
  for (const [bx, by] of corners) {
    total += (ax - bx) * (ay + by);                //@ strip
    ax = bx; ay = by;
  }
  return Math.abs(total);                          //@ end
}
`,
        java: `
class Solution {
  static long twiceArea(int[][] corners) {
    long total = 0;                                //@ start
    int[] a = corners[corners.length - 1];
    for (int[] b : corners) {
      total += (long) (a[0] - b[0]) * (a[1] + b[1]);   //@ strip
      a = b;
    }
    return Math.abs(total);                        //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long twiceArea(const vector<vector<int>>& corners) {
  long long total = 0;                             //@ start
  vector<int> a = corners.back();
  for (const auto& b : corners) {
    total += (long long)(a[0] - b[0]) * (a[1] + b[1]);   //@ strip
    a = b;
  }
  return llabs(total);                             //@ end
}
`,
      },
    },
    {
      id: 'triangles-from-the-first-corner',
      name: 'Triangles from the first corner, with a sign',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two multiplications for each of the n - 2 triangles, and one number to keep.',
      idea: [
        'Stand at the first stone and follow the walk with your eyes. For each border there is a triangle between you and its two ends. If your eyes turn to the left along this border, add the triangle, if they turn to the right, take it away.',
        'The difference of two products gives twice the area of such a triangle, and its sign is the direction: `dx1 · dy2 - dy1 · dx2`, where the two ways are measured from the first stone. So nothing has to be decided. Add all of them up and drop the sign at the end.',
      ],
      right: 'If your eyes sweep over a place on the way to the left and later again on the way to the right, it is added once and taken away once. So a place outside comes to 0. A place inside is swept over once more in the direction of the walk, so it counts once. In a shape without dents all triangles have the same sign.',
      use: 'The one to use. It needs no line at height 0, and its numbers stay small even if the land is far away from the point (0, 0).',
      views: { land: { type: 'plane', label: 'triangle of the first corner and one border' } },
      *steps({ corners }) {
        const n = corners.length, all = range(0, n), first = corners[0]
        yield { at: 'start', say: `Stand at the first stone, ${name(first)}. For each border look at the triangle between it and you.`, vars: { sum: 0 }, land: { points: corners, lines: round(all), tone: { now: [0] } } }
        let sum = 0
        for (let i = 1; i < n - 1; i++) {
          const b = corners[i], c = corners[i + 1], t = turn(first, b, c) || 0
          sum += t
          const [x1, y1, x2, y2] = [b[0] - first[0], b[1] - first[1], c[0] - first[0], c[1] - first[1]]
          yield { at: 'triangle', say: `${name(b)} to ${name(c)}: ${x1} · ${put(y2)} - ${put(y1)} · ${put(x2)} = ${t}. ${t ? `Your eyes turn ${t > 0 ? 'left' : 'right'}. The sum is ${sum}.` : `You look along the border, so there is no triangle.`}`, vars: { twice: t, sum }, land: { points: corners, lines: [...round(all).filter(([k]) => k !== i), [i, i + 1, t < 0 ? 'bad' : t ? 'good' : 'kept']], ...(t ? { shape: { of: [0, i, i + 1], tone: t < 0 ? 'bad' : 'good' } } : {}), tone: { now: [0], pair: [i, i + 1] } } }
        }
        yield { at: 'end', say: sum > 0 ? `The sum of all triangles is ${sum}. That is twice the area, so the land covers ${sum / 2} squares.` : `The sum is ${sum}, because the walk goes with the clock. Twice the area is ${-sum}.`, vars: { sum }, land: { points: corners, shape: all } }
        return Math.abs(sum)
      },
      code: {
        python: `
def twice_area(corners):
    x, y = corners[0]                               #@ start
    total = 0                                       #@ start
    for i in range(1, len(corners) - 1):
        (bx, by), (cx, cy) = corners[i], corners[i + 1]
        total += (bx - x) * (cy - y) - (by - y) * (cx - x)   #@ triangle
    return abs(total)                               #@ end
`,
        js: `
function twiceArea(corners) {
  const [x, y] = corners[0];                       //@ start
  let total = 0;                                   //@ start
  for (let i = 1; i < corners.length - 1; i++) {
    const [bx, by] = corners[i], [cx, cy] = corners[i + 1];
    total += (bx - x) * (cy - y) - (by - y) * (cx - x);   //@ triangle
  }
  return Math.abs(total);                          //@ end
}
`,
        java: `
class Solution {
  static long twiceArea(int[][] corners) {
    int[] a = corners[0];                          //@ start
    long total = 0;                                //@ start
    for (int i = 1; i < corners.length - 1; i++) {
      long bx = corners[i][0] - a[0], by = corners[i][1] - a[1];
      long cx = corners[i + 1][0] - a[0], cy = corners[i + 1][1] - a[1];
      total += bx * cy - by * cx;                  //@ triangle
    }
    return Math.abs(total);                        //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long twiceArea(const vector<vector<int>>& corners) {
  const vector<int>& a = corners[0];               //@ start
  long long total = 0;                             //@ start
  for (int i = 1; i + 1 < (int)corners.size(); i++) {
    long long bx = corners[i][0] - a[0], by = corners[i][1] - a[1];
    long long cx = corners[i + 1][0] - a[0], cy = corners[i + 1][1] - a[1];
    total += bx * cy - by * cx;                    //@ triangle
  }
  return llabs(total);                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds every triangle, also where the border runs inwards',
      js: `
function twiceArea(corners) {
  const [x, y] = corners[0];
  let total = 0;
  for (let i = 1; i < corners.length - 1; i++) {
    const [bx, by] = corners[i], [cx, cy] = corners[i + 1];
    total += Math.abs((bx - x) * (cy - y) - (by - y) * (cx - x));
  }
  return total;
}
`,
    },
    {
      name: 'Leaves the minus in front when the walk goes with the clock',
      js: `
function twiceArea(corners) {
  let total = 0, [ax, ay] = corners[corners.length - 1];
  for (const [bx, by] of corners) {
    total += (ax - bx) * (ay + by);
    ax = bx; ay = by;
  }
  return total;
}
`,
    },
    {
      name: 'Forgets the border from the last corner to the first',
      js: `
function twiceArea(corners) {
  let total = 0;
  for (let i = 0; i + 1 < corners.length; i++) {
    const [ax, ay] = corners[i], [bx, by] = corners[i + 1];
    total += (ax - bx) * (ay + by);
  }
  return Math.abs(total);
}
`,
    },
  ],
  mistakes: [
    { title: 'Making every triangle positive', text: 'As seen from the first stone, some triangles lie partly or completely outside. They have to be taken away again, and the minus does that. Drop the sign once, at the very end.', wrong: 'Adds every triangle, also where the border runs inwards', shows: { corners: [[0, 0], [4, 2], [8, 0], [4, 8]] } },
    { title: 'Giving back a negative area', text: 'The sum is above 0 only for a walk against the clock. The order of the stones is free here, so the result needs an absolute value.', wrong: 'Leaves the minus in front when the walk goes with the clock', shows: { corners: [[0, 0], [0, 2], [3, 0]] } },
    { title: 'Not closing the round', text: 'The last border runs from the last stone back to the first and has a strip like all others. Its share is 0 only by chance, for example if it is upright.', wrong: 'Forgets the border from the last corner to the first', shows: { corners: [[1, 1], [4, 6], [8, 3]] } },
    { title: 'Products in 32 bits', text: 'For the largest square twice the area is 80 billion, and one strip alone can have 40 billion. An `int` in Java and C++ ends at about 2.1 billion. One factor has to be a 64-bit number before the multiplication.' },
    { title: 'Halving with whole numbers', text: 'If you divide the sum by 2 with whole numbers in Java, C++ or with `//` in Python, a half is cut off, and 67 becomes 33. That is why the task asks for twice the area.' },
  ],
  questions: [
    { q: 'Why is twice the area always a whole number?', a: 'It is a sum of products of whole numbers, and nowhere is anything divided. The area itself is half of this sum, so it ends in .0 or in .5 and never in anything else.' },
    { q: 'Where does the name shoelace formula come from?', a: 'Write the corners one below the other, x on the left and y on the right. Each x is multiplied by the y one line below, and each y by the x one line below. Lines drawn between these pairs cross like the laces of a shoe.' },
    { q: 'What else does the sign tell?', a: 'The direction of the walk. Above 0 the corners are listed against the clock, below 0 with the clock. Programs for maps and drawings often use this to tell an outer border from the border of a hole.' },
    { q: 'What if the land has a hole, such as a lake?', a: 'Work out the area of the lake in the same way and take it away. If its border is listed in the opposite direction, its sum has the other sign, and adding both is enough.' },
    { q: 'What comes out if the borders cross?', a: 'Not the area you see. In a figure eight one loop goes with the clock and the other against it, so the two are taken from each other. Such a shape has to be split where its borders cross.' },
    { q: 'How many whole points lie inside?', a: 'Count the whole points on the border. Take that from twice the area, add 2 and halve the result. This is the rule of Georg Pick. For the triangle (0, 0), (4, 0), (0, 4) it gives (16 - 12 + 2) / 2 = 3.' },
  ],
  related: ['left-or-right-of-a-line', 'smallest-fence-around-points'],
}
