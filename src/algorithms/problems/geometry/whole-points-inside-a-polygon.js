const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const name = (p) => `(${p[0]}, ${p[1]})`
const put = (v) => (v < 0 ? `(${v})` : `${v}`)
const trees = (n) => `${n} ${n === 1 ? 'tree' : 'trees'}`
const between = (a, b, v) => (v - a) * (v - b) <= 0
const onSide = (a, b, p) => turn(a, b, p) === 0 && between(a[0], b[0], p[0]) && between(a[1], b[1], p[1])
function meet(a, b, c, d) {
  const [s, t, u, v] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)].map(Math.sign)
  return (s !== t && u !== v) || onSide(a, b, c) || onSide(a, b, d) || onSide(c, d, a) || onSide(c, d, b)
}
// Sides that share no corner must not meet, and neighbours only in their corner
function tangled(q) {
  const n = q.length
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n], c = q[(i + 2) % n]
    if ((a[0] === b[0] && a[1] === b[1]) || onSide(a, b, c) || onSide(b, c, a)) return true
    for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && meet(a, b, q[j], q[(j + 1) % n])) return true
  }
  return false
}
const frame = (q) => { const x = q.map((p) => p[0]), y = q.map((p) => p[1]); return { l: Math.min(...x), r: Math.max(...x), low: Math.min(...y), top: Math.max(...y) } }
const isSmall = ({ l, r, low, top }) => r - l <= 12 && top - low <= 12
// How many trees, for fields that are too wide to be drawn place by place
function allTrees(q) {
  let area = 0, fence = 0
  q.forEach(([ax, ay], i) => { const [bx, by] = q[(i + 1) % q.length]; area += ax * by - bx * ay; fence += gcd(bx - ax, by - ay) })
  return (Math.abs(area) - fence + 2) / 2
}
// 1 inside, 0 on the fence, -1 outside
function where(q, x, y) {
  let inside = false
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length]
    if (onSide(a, b, [x, y])) return 0
    if (a[1] > y !== b[1] > y && turn(a, b, [x, y]) > 0 === b[1] > a[1]) inside = !inside
  }
  return inside ? 1 : -1
}
// The whole places around the field as a grid, the highest row on top. A field that is too wide for it is only outlined.
function places(q, { text = () => '', tone = () => undefined } = {}) {
  const { l, r, low, top } = frame(q)
  if (!isSmall(frame(q))) return { rows: [] }
  const xs = range(l, r + 1), ys = range(low, top + 1).reverse(), tones = {}
  const rows = ys.map((y, i) => xs.map((x, j) => { const at = where(q, x, y), t = tone(at, x, y); if (t) (tones[t] ??= []).push([i, j]); return text(at, x, y) }))
  return { rows, left: ys, top: xs, tone: tones }
}
const field = (q, more = {}) => ({ points: q, shape: q.map((_, i) => i), lines: q.map((_, i) => [i, (i + 1) % q.length]), ...more })
// The level line of row y, from one edge of the frame to the other
function level(q, y) {
  const { l, r } = frame(q), points = [...q], find = (p) => { const i = points.findIndex((c) => c[0] === p[0] && c[1] === p[1]); return i < 0 ? points.push(p) - 1 : i }
  const corner = (x) => q.some((c) => c[0] === x && c[1] === y)
  const ends = [find([corner(l) ? l : l - 1, y]), find([corner(r) ? r : r + 1, y])], own = q.map((_, i) => [i, (i + 1) % q.length])
  return { points, shape: q.map((_, i) => i), lines: [...own.filter(([a, b]) => !(ends.includes(a) && ends.includes(b))), [...ends, 'now']], tone: { gone: ends.filter((i) => i >= q.length) } }
}
const FIELD = { type: 'plane', label: 'the field and its fence' }

export default {
  rank: 664,
  title: 'Whole points inside a polygon',
  known: ['Pick’s theorem'],
  also: ['lattice points in a polygon', 'integer points inside a polygon', 'Pick theorem', 'grid points in a shape'],
  level: 'medium',
  tags: ['geometry', 'maths', 'counting'],
  topics: [],
  about: 'The corners of a shape have whole coordinates. Count the whole points inside it from its area and its border alone.',

  task: [
    'A field lies on a plan with whole metres. `corners` holds the corners of its fence as `[x, y]`, in the order in which you walk along it, in either direction. The fence runs straight from corner to corner and back to the first one. It may have dents, but it never crosses or touches itself.',
    'Trees are to be planted at all places where both x and y are whole numbers. There is no room for a tree on the fence itself, neither at a corner nor on a side. Return how many trees fit inside.',
  ],
  call: {
    name: 'treesInside',
    takes: { corners: { type: 'int[][]', label: 'Corners of the field', min: -20000, max: 20000, least: 3, upTo: 500, wide: 2, most: 8 } },
    gives: 'int',
    valid({ corners }) {
      if (corners.some((p) => p.length !== 2)) return 'Every corner needs exactly two numbers, x and y.'
      if (tangled(corners)) return 'The fence must not cross or touch itself. Name the corners in the order in which you walk along it.'
    },
  },
  examples: [
    { in: { corners: [[1, 0], [7, 0], [8, 4], [4, 2], [0, 4]] }, out: 15, why: 'The area is 20, but places on the fence stay empty. (6, 3) is one of them: a side runs exactly over it.' },
    { in: { corners: [[0, 0], [0, 3], [5, 3], [5, 0]] }, out: 8, why: 'Four columns with two places each. This time the corners are given with the clock.' },
    { in: { corners: [[0, 0], [5, 2], [3, 1]] }, out: 0, why: 'A thin field can have no whole place inside at all.' },
  ],
  limits: [
    { is: '3 to 500 corners', so: 'Two numbers for each side are enough. Asking every place about every side is far too much.' },
    { is: 'x and y from -20,000 to 20,000', so: 'Up to 1.6 billion trees fit. The answer fits into 32 bits, but twice the area does not, so add it up in 64 bits.' },
  ],
  hints: [
    'Start with a rectangle of 4 by 3. Count the places inside, on the sides and at the corners, and compare them with the area 12.',
    'Let every place on the fence count half. How far is the sum away from the area? Try the same with half of the rectangle, a triangle.',
    'So you need the area and the number of places on the fence. A side that goes 4 across and 2 up runs over whole places in equal steps. How many steps are that?',
  ],
  asks: {
    views: { field: FIELD, places: { type: 'grid', label: 'the whole places, one cell each' } },
    *steps({ corners: q }) {
      const draw = (test) => ({ field: field(q), places: places(q, { tone: test }) })
      yield { say: 'A field with five corners. Trees may only stand at whole places. Each cell below is one of them.', ...draw(() => undefined) }
      yield { say: '(3, 1) lies inside, so a tree is planted there. (4, 3) lies outside the field and stays empty.', ...draw((_, x, y) => (x === 3 && y === 1 ? 'good' : x === 4 && y === 3 ? 'gone' : undefined)) }
      yield { say: 'On the fence there is no room. That goes for the corners and for places like (6, 3), over which a side runs.', ...draw((at) => (at === 0 ? 'bad' : undefined)) }
      yield { say: 'All places that are really inside get a tree. Here they are 15, and only this number is asked for.', ...draw((at) => (at === 1 ? 'good' : undefined)) }
    },
  },
  cases: [
    { name: 'The smallest triangle', in: { corners: [[0, 0], [1, 0], [0, 1]] } },
    { name: 'One tree in the middle', in: { corners: [[2, 0], [4, 2], [2, 4], [0, 2]] } },
    { name: 'Corners in the middle of a side', in: { corners: [[0, 0], [2, 0], [5, 0], [5, 4], [3, 4], [0, 4]] } },
    { name: 'A dent that comes from below', in: { corners: [[0, 0], [4, 3], [8, 0], [8, 5], [0, 5]] } },
    { name: 'All below zero, with the clock', in: { corners: [[-9, -8], [-7, -1], [-1, -3], [-4, -4], [-2, -9]] } },
    { name: 'Stairs', in: { corners: [[0, 0], [6, 0], [6, 2], [4, 2], [4, 4], [2, 4], [2, 6], [0, 6]] } },
    { name: 'Long slanted sides over whole places', in: { corners: [[-60, -40], [60, 40], [60, 50], [-60, 70]] } },
    { name: 'A spiral', in: { corners: [[0, 0], [9, 0], [9, 8], [2, 8], [2, 3], [6, 3], [6, 5], [4, 5], [4, 6], [7, 6], [7, 2], [0, 2]] } },
  ],
  large: [40, 500],
  random(r, n) {
    if (n) {
      const list = range(0, n).map((i) => { const far = n > 60 ? r.int(9000, 20000) : r.int(100, 200), w = (2 * Math.PI * i) / n; return [Math.round(far * Math.cos(w)), Math.round(far * Math.sin(w))] })
      return { corners: r.chance(0.5) ? list : list.reverse() }
    }
    for (;;) {
      const at = [r.int(1, 8), r.int(1, 6)], seen = []
      for (const p of r.list(r.int(3, 8), () => [r.int(0, 9), r.int(0, 7)])) {
        const w = Math.atan2(p[1] - at[1], p[0] - at[0])
        if ((p[0] !== at[0] || p[1] !== at[1]) && !seen.some((s) => Math.abs(s[0] - w) < 1e-9)) seen.push([w, p])
      }
      const list = seen.sort((a, b) => a[0] - b[0]).map((s) => s[1])
      if (list.length < 3 || tangled(list)) continue
      return { corners: r.chance(0.5) ? list : list.reverse() }
    }
  },
  // A nearly full square whose lower edge is cut into teeth. The largest one reaches the limits of the plan.
  worst(n) {
    const k = n === 500 ? 80 : 1, left = -Math.floor(((n - 2) * k) / 2), low = -Math.floor((n * k) / 2), tooth = Math.max(1, Math.floor(n / 10))
    return { corners: [[left, low + n * k], [left + (n - 2) * k, low + n * k], ...range(0, n - 2).map((i) => [left + (n - 3 - i) * k, low + (i % 2 ? tooth * k : 0)])] }
  },

  approaches: [
    {
      id: 'ask-every-place',
      name: 'Ask every place whether it is inside',
      time: 'O(n · w · h)', space: 'O(1)',
      cost: 'w and h are the width and the height of the field. Each of its w · h places is compared with all n sides.',
      idea: [
        'Lay a box around the field. Outside it there is nothing to find, so go over all whole places in the box and ask each one: is it inside?',
        'To find out, look from the place to the right and count how often you see the fence. After an odd number you came from inside. If the place itself lies on a side, no tree fits there, and the counting is not needed.',
      ],
      right: 'Each time the look to the right passes the fence, it changes between inside and outside. Far away it is outside. So an odd number of changes means that it began inside. Each side includes its lower end but not its upper one. So a corner at eye level counts once if the fence goes on through this height, and twice or not at all if it only touches it.',
      use: 'For small fields, and to check the other two ways. Like the rows, it also names the places and not only their number.',
      views: { field: FIELD, places: { type: 'grid', label: 'green inside, blue on the fence' } },
      *steps({ corners: q }) {
        const { l, r, low, top } = frame(q)
        let count = 0
        yield { at: 'start', say: `The box around the field reaches from ${l} to ${r} and from ${low} to ${top}. Ask each whole place in it.`, vars: { trees: 0 }, field: field(q), places: places(q) }
        if (!isSmall(frame(q))) count = allTrees(q)
        else {
          for (const y of range(low, top + 1)) {
            const row = range(l, r + 1).map((x) => where(q, x, y)), more = row.filter((v) => v === 1).length, fence = row.filter((v) => v === 0).length
            count += more
            yield { at: more ? ['look', 'count'] : 'look', say: `Row ${y}: ${more ? `${more} ${more === 1 ? 'place lies' : 'places lie'} inside` : 'no place lies inside'}${fence ? `, ${fence} on the fence` : ''}. ${more ? `That makes ${trees(count)}.` : `It stays at ${trees(count)}.`}`, vars: { y, trees: count }, field: level(q, y), places: places(q, { tone: (at, x, v) => (v > y ? undefined : at === 1 ? 'good' : at === 0 ? 'pair' : v === y ? 'gone' : undefined) }) }
          }
        }
        yield { at: 'end', say: `Every place in the box has been asked. There is room for ${trees(count)}.`, vars: { trees: count }, field: field(q), places: places(q, { tone: (at) => (at === 1 ? 'good' : at === 0 ? 'pair' : undefined) }) }
        return count
      },
      code: {
        python: `
def trees_inside(corners):
    n = len(corners)

    def inside(x, y):
        odd = False
        for i in range(n):
            (ax, ay), (bx, by) = corners[i], corners[(i + 1) % n]
            turn = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
            if turn == 0 and (x - ax) * (x - bx) <= 0 and (y - ay) * (y - by) <= 0:
                return False                 # on the fence
            if (ay > y) != (by > y) and (turn > 0) == (by > ay):
                odd = not odd                # the look to the right passes this side
        return odd

    left, low = min(x for x, y in corners), min(y for x, y in corners)
    right, top = max(x for x, y in corners), max(y for x, y in corners)
    trees = 0                                #@ start
    for y in range(low, top + 1):
        for x in range(left, right + 1):
            if inside(x, y):                 #@ look
                trees += 1                   #@ count
    return trees                             #@ end
`,
        js: `
function treesInside(corners) {
  const n = corners.length;

  function inside(x, y) {
    let odd = false;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = corners[i], [bx, by] = corners[(i + 1) % n];
      const turn = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      const beside = (x - ax) * (x - bx) > 0 || (y - ay) * (y - by) > 0;
      if (turn === 0 && !beside) return false;   // on the fence
      if ((ay > y) !== (by > y) && (turn > 0) === (by > ay)) {
        odd = !odd;                          // the look to the right passes this side
      }
    }
    return odd;
  }

  let [left, low] = corners[0], [right, top] = corners[0];
  for (const [x, y] of corners) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    low = Math.min(low, y);
    top = Math.max(top, y);
  }
  let trees = 0;                             //@ start
  for (let y = low; y <= top; y++) {
    for (let x = left; x <= right; x++) {
      if (inside(x, y)) trees++;             //@ look count
    }
  }
  return trees;                              //@ end
}
`,
        java: `
class Solution {
  static boolean inside(int[][] corners, long x, long y) {
    boolean odd = false;
    for (int i = 0; i < corners.length; i++) {
      int[] a = corners[i], b = corners[(i + 1) % corners.length];
      long turn = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      boolean beside = (x - a[0]) * (x - b[0]) > 0 || (y - a[1]) * (y - b[1]) > 0;
      if (turn == 0 && !beside) return false;    // on the fence
      if ((a[1] > y) != (b[1] > y) && (turn > 0) == (b[1] > a[1])) {
        odd = !odd;                          // the look to the right passes this side
      }
    }
    return odd;
  }

  static int treesInside(int[][] corners) {
    int left = corners[0][0], right = left, low = corners[0][1], top = low;
    for (int[] p : corners) {
      left = Math.min(left, p[0]);
      right = Math.max(right, p[0]);
      low = Math.min(low, p[1]);
      top = Math.max(top, p[1]);
    }
    int trees = 0;                           //@ start
    for (int y = low; y <= top; y++) {
      for (int x = left; x <= right; x++) {
        if (inside(corners, x, y)) trees++;  //@ look count
      }
    }
    return trees;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool inside(const vector<vector<int>>& corners, long long x, long long y) {
  bool odd = false;
  int n = corners.size();
  for (int i = 0; i < n; i++) {
    const auto &a = corners[i], &b = corners[(i + 1) % n];
    long long turn = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    bool beside = (x - a[0]) * (x - b[0]) > 0 || (y - a[1]) * (y - b[1]) > 0;
    if (turn == 0 && !beside) return false;    // on the fence
    if ((a[1] > y) != (b[1] > y) && (turn > 0) == (b[1] > a[1])) {
      odd = !odd;                            // the look to the right passes this side
    }
  }
  return odd;
}

int treesInside(const vector<vector<int>>& corners) {
  int left = corners[0][0], right = left, low = corners[0][1], top = low;
  for (const auto& p : corners) {
    left = min(left, p[0]);
    right = max(right, p[0]);
    low = min(low, p[1]);
    top = max(top, p[1]);
  }
  int trees = 0;                             //@ start
  for (int y = low; y <= top; y++) {
    for (int x = left; x <= right; x++) {
      if (inside(corners, x, y)) trees++;    //@ look count
    }
  }
  return trees;                              //@ end
}
`,
      },
    },
    {
      id: 'cut-into-rows',
      name: 'Cut the field into rows',
      time: 'O(h · n log n)', space: 'O(n)',
      cost: 'For each of the h rows all n sides are asked where they cut it, and the cuts are sorted. The width of the field no longer matters.',
      idea: [
        'Along one row the field consists of a few stretches. Each begins and ends where a side cuts the row. Sort the cuts from left to right: the field lies between the first and the second, the third and the fourth, and so on. How many whole numbers lie in such a stretch follows from its two ends.',
        'Only rows that run through a corner or along a side are awkward. So do not cut in the row itself, but a hair above it and a hair below it. A place is inside exactly if it lies within a stretch both times, and not at its end.',
      ],
      right: 'Around a place inside there is field in all directions, so also a hair above and below. A place on a slanted side is the end of a stretch each time and does not count. On a level side there is no field either above or below. At a corner one of these two things holds. So exactly the places inside are left. Every side is cut a hair above its lower end but not a hair above its upper one, and the other way round below.',
      use: 'If the places themselves are needed, for example to colour the inside of a shape on a screen. Drawing programs work like this, row by row.',
      views: { field: { type: 'plane', label: 'the row that is cut' }, cuts: { type: 'intervals', label: 'the field just above and below the row' }, places: { type: 'grid', label: 'trees found so far' } },
      *steps({ corners: q }) {
        const { l, r, low, top } = frame(q), small = isSmall(frame(q))
        const cut = (y, above) => q.flatMap(([ax, ay], i) => {
          const [bx, by] = q[(i + 1) % q.length], [x1, y1, x2, y2] = ay < by ? [ax, ay, bx, by] : [bx, by, ax, ay]
          return (above ? y1 <= y && y < y2 : y1 < y && y <= y2) ? [x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)] : []
        }).sort((a, b) => a - b)
        const show = (v) => Math.round(v * 10) / 10
        const pairs = (list) => range(0, list.length / 2).map((i) => [list[2 * i], list[2 * i + 1]])
        let count = small ? 0 : allTrees(q)
        const draw = (y, up = [], down = []) => ({ field: y === null ? field(q) : level(q, y), cuts: { bars: [...up.map(([a, b]) => [show(a), show(b), 'above']), ...down.map(([a, b]) => [show(a), show(b), 'below'])], row: [...up.map(() => 0), ...down.map(() => 1)] }, places: places(q, { tone: (at, x, v) => (at !== 1 || (y !== null && v > y) ? undefined : v === y ? 'now' : 'good') }) })
        yield { at: 'start', say: `Go through the rows from ${low} to ${top}. Where does the field lie in each of them?`, vars: { trees: 0 }, field: field(q), cuts: { bars: [], row: [] }, places: places(q) }
        for (const y of small ? range(low, top + 1) : []) {
          const up = pairs(cut(y, true)), down = pairs(cut(y, false)), found = range(l, r + 1).filter((x) => [up, down].every((list) => list.some(([a, b]) => a < x && x < b)))
          count += found.length
          const both = up.length && down.length
          yield { at: ['above', 'below', ...(both ? ['count'] : [])], say: `Row ${y}: ${!both ? `the field lies only on one side of it, ${up.length ? 'above' : 'below'}. No place in this row is inside` : `${found.length ? `inside both times ${found.length === 1 ? 'is' : 'are'} ${found.length > 6 ? `${found.length} places` : `x = ${found.join(', ')}`}` : 'no whole number lies inside both times'}`}. That makes ${trees(count)}.`, vars: { y, trees: count }, ...draw(y, up, down) }
        }
        yield { at: 'end', say: `After row ${top} the field ends. There is room for ${trees(count)}.`, vars: { trees: count }, ...draw(null) }
        return count
      },
      code: {
        python: `
def trees_inside(corners):
    def cuts(y, above):                      # twice the place, 7 means between 3 and 4
        found = []
        for (ax, ay), (bx, by) in zip(corners, corners[1:] + corners[:1]):
            if ay > by:
                ax, ay, bx, by = bx, by, ax, ay
            if ay <= y < by if above else ay < y <= by:
                step = (y - ay) * (bx - ax)
                found.append(2 * ax + step // (by - ay) - (-step // (by - ay)))
        return sorted(found)

    trees = 0                                #@ start
    ys = [p[1] for p in corners]
    for y in range(min(ys), max(ys) + 1):
        up = cuts(y, True)                   #@ above
        down = cuts(y, False)                #@ below
        i = j = 0
        while i < len(up) and j < len(down):
            start = max(up[i], down[j])
            end = min(up[i + 1], down[j + 1])
            trees += max(0, (end + 1) // 2 - start // 2 - 1)   #@ count
            if up[i + 1] < down[j + 1]:
                i += 2
            else:
                j += 2
    return trees                             #@ end
`,
        js: `
function treesInside(corners) {
  function cuts(y, above) {                  // twice the place, 7 means between 3 and 4
    const found = [];
    for (let i = 0; i < corners.length; i++) {
      let a = corners[i], b = corners[(i + 1) % corners.length];
      if (a[1] > b[1]) [a, b] = [b, a];
      if (above ? a[1] <= y && y < b[1] : a[1] < y && y <= b[1]) {
        const x = ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
        found.push(2 * a[0] + Math.floor(x) + Math.ceil(x));
      }
    }
    return found.sort((p, q) => p - q);
  }

  let trees = 0;                             //@ start
  const ys = corners.map((p) => p[1]), top = Math.max(...ys);
  for (let y = Math.min(...ys); y <= top; y++) {
    const up = cuts(y, true);                //@ above
    const down = cuts(y, false);             //@ below
    let i = 0, j = 0;
    while (i < up.length && j < down.length) {
      const start = Math.max(up[i], down[j]);
      const end = Math.min(up[i + 1], down[j + 1]);
      trees += Math.max(0, ((end + 1) >> 1) - (start >> 1) - 1);   //@ count
      if (up[i + 1] < down[j + 1]) i += 2;
      else j += 2;
    }
  }
  return trees;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  // Twice the place, so 7 means between 3 and 4
  static int[] cuts(int[][] corners, int y, boolean above) {
    int[] found = new int[corners.length];
    int size = 0;
    for (int i = 0; i < corners.length; i++) {
      int[] a = corners[i], b = corners[(i + 1) % corners.length];
      if (a[1] > b[1]) { int[] c = a; a = b; b = c; }
      if (above ? a[1] <= y && y < b[1] : a[1] < y && y <= b[1]) {
        long step = (long) (y - a[1]) * (b[0] - a[0]), high = b[1] - a[1];
        long down = Math.floorDiv(step, high), up = -Math.floorDiv(-step, high);
        found[size++] = (int) (2 * a[0] + down + up);
      }
    }
    int[] list = Arrays.copyOf(found, size);
    Arrays.sort(list);
    return list;
  }

  static int treesInside(int[][] corners) {
    int trees = 0;                           //@ start
    int low = corners[0][1], top = low;
    for (int[] p : corners) {
      low = Math.min(low, p[1]);
      top = Math.max(top, p[1]);
    }
    for (int y = low; y <= top; y++) {
      int[] up = cuts(corners, y, true);     //@ above
      int[] down = cuts(corners, y, false);  //@ below
      int i = 0, j = 0;
      while (i < up.length && j < down.length) {
        int start = Math.max(up[i], down[j]);
        int end = Math.min(up[i + 1], down[j + 1]);
        trees += Math.max(0, ((end + 1) >> 1) - (start >> 1) - 1);   //@ count
        if (up[i + 1] < down[j + 1]) i += 2;
        else j += 2;
      }
    }
    return trees;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long floorDiv(long long a, long long b) {
  return a / b - (a % b < 0);
}

// Twice the place, so 7 means between 3 and 4
vector<int> cuts(const vector<vector<int>>& corners, int y, bool above) {
  vector<int> found;
  int n = corners.size();
  for (int i = 0; i < n; i++) {
    auto a = corners[i], b = corners[(i + 1) % n];
    if (a[1] > b[1]) swap(a, b);
    if (above ? a[1] <= y && y < b[1] : a[1] < y && y <= b[1]) {
      long long step = (long long)(y - a[1]) * (b[0] - a[0]), high = b[1] - a[1];
      found.push_back(2 * a[0] + floorDiv(step, high) - floorDiv(-step, high));
    }
  }
  sort(found.begin(), found.end());
  return found;
}

int treesInside(const vector<vector<int>>& corners) {
  int trees = 0;                             //@ start
  int low = corners[0][1], top = low;
  for (const auto& p : corners) {
    low = min(low, p[1]);
    top = max(top, p[1]);
  }
  for (int y = low; y <= top; y++) {
    auto up = cuts(corners, y, true);        //@ above
    auto down = cuts(corners, y, false);     //@ below
    size_t i = 0, j = 0;
    while (i < up.size() && j < down.size()) {
      int start = max(up[i], down[j]);
      int end = min(up[i + 1], down[j + 1]);
      trees += max(0, ((end + 1) >> 1) - (start >> 1) - 1);   //@ count
      if (up[i + 1] < down[j + 1]) i += 2;
      else j += 2;
    }
  }
  return trees;                              //@ end
}
`,
      },
    },
    {
      id: 'area-and-fence',
      name: 'Work it out from the area and the fence',
      time: 'O(n log w)', space: 'O(1)',
      cost: 'Each side needs two products and one greatest common divisor, which takes at most a few dozen divisions. How large the field is hardly matters.',
      idea: [
        'Draw a small circle around every whole place and look how much of it lies in the field. Inside it is the full circle, on a side half of it, and at a corner a slice. All these parts together are exactly as much as the area.',
        'So count every place on the fence as one half. That is too much only at the corners, and there it is always 1 too much in total. This gives **area = inside + fence / 2 - 1**, and turned round: inside = area - fence / 2 + 1.',
        'The area comes from the products along the fence. The places on a side are found with the greatest common divisor: 4 across and 2 down are 2 equal steps of 2 across and 1 down, so there are 2 places on this side if you count one of its ends.',
      ],
      right: 'In an upright rectangle the parts add up to the area, as you can count. A slanted cut through it leaves two equal triangles, each with half of the area and half of the parts. Any field with whole corners can be built from such pieces, by adding and taking away, and where two of them meet, the parts of a place add up as well. So the sum fits every field. At its n corners the slices make n - 2 half circles, while n halves were counted, and that is one full circle too much.',
      use: 'Whenever only the number is asked for and all corners are whole. If a corner is not whole, the rule does not hold. Then you need the rows, with a program that starts at the first whole row and keeps the exact cuts.',
      views: { field: FIELD, places: { type: 'grid', label: 'part of a small circle in the field' } },
      *steps({ corners: q }) {
        const n = q.length, box = [[0, 0], [4, 0], [4, 3], [0, 3]], half = [[0, 0], [4, 0], [4, 3]], part = { 1: '1', 0: '½', '-1': '' }, isCorner = (list, x, y) => list.findIndex((p) => p[0] === x && p[1] === y)
        const show = (list, corner) => places(list, { text: (at, x, y) => (isCorner(list, x, y) >= 0 ? corner[isCorner(list, x, y)] : part[at]), tone: (at, x, y) => (isCorner(list, x, y) >= 0 ? 'now' : at === 1 ? 'good' : at === 0 ? 'pair' : undefined) })
        yield { at: 'start', say: 'First a small field of 4 by 3. The full circle around a place lies in it if the place is inside, half of it on a side, and a quarter at a corner.', vars: { area: 0, fence: 0 }, field: field(box), places: show(box, ['¼', '¼', '¼', '¼']) }
        yield { at: 'start', say: 'Add that up: 6 inside, 10 halves on the sides, 4 quarters at the corners. 6 + 5 + 1 = 12, and that is the area, 4 · 3.', vars: { area: 0, fence: 0 }, field: field(box, { shape: { of: [0, 1, 2, 3], tone: 'good' } }), places: show(box, ['¼', '¼', '¼', '¼']) }
        yield { at: 'start', say: 'Half of it: 3 inside, 5 halves, and the slices a, b and c. In a triangle they make half a circle. 3 + 2½ + ½ = 6, again the area.', vars: { area: 0, fence: 0 }, field: field(half, { shape: { of: [0, 1, 2], tone: 'good' } }), places: show(half, ['a', 'b', 'c']) }
        yield { at: 'start', say: 'If the corners count half as well, it is 1 too much, here and in every field. So area = inside + fence / 2 - 1. Now to the real field.', vars: { area: 0, fence: 0 }, field: field(q), places: places(q) }
        const seen = new Set(), key = (x, y) => `${x},${y}`
        let area = 0, fence = 0
        for (let i = 0; i < n; i++) {
          const [ax, ay] = q[i], [bx, by] = q[(i + 1) % n], g = gcd(bx - ax, by - ay), was = area, more = ax * by - bx * ay || 0
          area += more
          fence += g
          if (g < 50) for (const k of range(0, g)) seen.add(key(ax + ((bx - ax) / g) * k, ay + ((by - ay) / g) * k))
          const j = (i + 1) % n
          yield { at: ['area', 'fence'], say: `${name(q[i])} to ${name(q[j])}: ${Math.abs(bx - ax)} across, ${Math.abs(by - ay)} ${by < ay ? 'down' : 'up'}, so ${g} ${g === 1 ? 'place' : 'places'} on this side. Twice the area: ${was} + ${put(ax)} · ${put(by)} - ${put(bx)} · ${put(ay)} = ${area}.`, vars: { area, fence }, field: field(q, { lines: range(0, n).map((k) => [k, (k + 1) % n, k === i ? 'now' : k < i ? 'pair' : undefined]), tone: { now: [i, j] } }), places: places(q, { text: (_, x, y) => (seen.has(key(x, y)) ? '½' : ''), tone: (_, x, y) => (seen.has(key(x, y)) ? 'pair' : undefined) }) }
        }
        const count = (Math.abs(area) - fence + 2) / 2
        yield { at: 'end', say: `The area is ${Math.abs(area) / 2}, and ${fence} places are on the fence. ${Math.abs(area) / 2} - ${fence} / 2 + 1 = ${count}, so there is room for ${trees(count)}.`, vars: { area, fence }, field: field(q, { shape: { of: range(0, n), tone: 'good' } }), places: places(q, { text: (at) => part[at], tone: (at) => (at === 1 ? 'good' : at === 0 ? 'pair' : undefined) }) }
        return count
      },
      code: {
        python: `
from math import gcd

def trees_inside(corners):
    n, area = len(corners), 0                # area is counted twice    #@ start
    fence = 0                                #@ start
    for i in range(n):
        (ax, ay), (bx, by) = corners[i], corners[(i + 1) % n]
        area += ax * by - bx * ay            #@ area
        fence += gcd(bx - ax, by - ay)       #@ fence
    return (abs(area) - fence + 2) // 2      #@ end
`,
        js: `
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

function treesInside(corners) {
  let area = 0;                              // counted twice   //@ start
  let fence = 0;                             //@ start
  for (let i = 0; i < corners.length; i++) {
    const [ax, ay] = corners[i], [bx, by] = corners[(i + 1) % corners.length];
    area += ax * by - bx * ay;               //@ area
    fence += gcd(Math.abs(bx - ax), Math.abs(by - ay));         //@ fence
  }
  return (Math.abs(area) - fence + 2) / 2;   //@ end
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static int treesInside(int[][] corners) {
    long area = 0;                           // counted twice   //@ start
    long fence = 0;                          //@ start
    for (int i = 0; i < corners.length; i++) {
      int[] a = corners[i], b = corners[(i + 1) % corners.length];
      area += (long) a[0] * b[1] - (long) b[0] * a[1];          //@ area
      fence += gcd(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));   //@ fence
    }
    return (int) ((Math.abs(area) - fence + 2) / 2);            //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

int treesInside(const vector<vector<int>>& corners) {
  long long area = 0;                        // counted twice   //@ start
  long long fence = 0;                       //@ start
  int n = corners.size();
  for (int i = 0; i < n; i++) {
    const auto &a = corners[i], &b = corners[(i + 1) % n];
    area += (long long)a[0] * b[1] - (long long)b[0] * a[1];    //@ area
    fence += gcd(abs(b[0] - a[0]), abs(b[1] - a[1]));           //@ fence
  }
  return (llabs(area) - fence + 2) / 2;      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the area for the number of trees',
      js: `
function treesInside(corners) {
  let area = 0;
  corners.forEach(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % corners.length]; area += ax * by - bx * ay; });
  return Math.floor(Math.abs(area) / 2);
}
`,
    },
    {
      name: 'Counts only the corners as places on the fence',
      js: `
function treesInside(corners) {
  let area = 0;
  corners.forEach(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % corners.length]; area += ax * by - bx * ay; });
  return Math.floor((Math.abs(area) - corners.length + 2) / 2);
}
`,
    },
    {
      name: 'Sees no places on slanted sides',
      js: `
function treesInside(corners) {
  let area = 0, fence = 0;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    area += ax * by - bx * ay;
    fence += ax === bx || ay === by ? Math.abs(bx - ax) + Math.abs(by - ay) : 1;
  });
  return Math.floor((Math.abs(area) - fence + 2) / 2);
}
`,
    },
    {
      name: 'Forgets that the corners may go with the clock',
      js: `
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
function treesInside(corners) {
  let area = 0, fence = 0;
  corners.forEach(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % corners.length]; area += ax * by - bx * ay; fence += gcd(Math.abs(bx - ax), Math.abs(by - ay)); });
  return Math.max(0, (area - fence + 2) / 2);
}
`,
    },
  ],
  mistakes: [
    { title: 'One square, one tree', text: 'A field of 20 square metres seems to have room for 20 trees. But the places near the fence belong to it only in part, and those on the fence do not count at all. For small fields the difference is large.', wrong: 'Takes the area for the number of trees', shows: { corners: [[0, 0], [3, 0], [3, 3], [0, 3]] } },
    { title: 'Looking only at the corners', text: 'The list names the corners, but the fence runs over many more whole places in between. A level side of 5 metres already has four of them.', wrong: 'Counts only the corners as places on the fence', shows: { corners: [[0, 0], [5, 0], [5, 3], [0, 3]] } },
    { title: 'Forgetting the slanted sides', text: 'A slanted side can run exactly over whole places as well. From (0, 0) to (6, 3) it does so twice on the way. The greatest common divisor of the way across and the way up, here 3, is the number of equal steps. The places in between are one less.', wrong: 'Sees no places on slanted sides', shows: { corners: [[0, 0], [6, 3], [0, 6]] } },
    { title: 'Counting the fence', text: 'Area plus half the fence plus 1 is the number of places inside **and** on the fence. That is right for another question. Here the fence has to be taken away.' },
    { title: 'An area below zero', text: 'If the corners are given with the clock, the sum of the products is below 0. Take it without its sign.', wrong: 'Forgets that the corners may go with the clock', shows: { corners: [[0, 0], [0, 4], [4, 4], [4, 0]] } },
    { title: 'Halving too early', text: 'The area can end in one half, and then half the fence does too. If one is rounded up and the other down, the answer is off by 1. Take twice the area minus the fence plus 2 and halve at the very end: this number is always even.' },
  ],
  questions: [
    { q: 'Who found this rule?', a: 'Georg Pick, a mathematician from Vienna, published it in 1899. It is known as Pick’s theorem.' },
    { q: 'Does it work for a field with a pond?', a: 'Yes, if the pond has whole corners too. Work out both outlines and take away what belongs to the pond: the places inside it and the ones on its edge.' },
    { q: 'What if the corners are not whole?', a: 'Then two fields with the same area and no place on the fence can hold different numbers of trees. Go through the rows, there the cuts may be anywhere.' },
    { q: 'Is there such a rule in space?', a: 'Not one with the volume and the surface alone. There are flat pyramids with whole corners and no other whole place in or on them, and their volumes can be as large as you like.' },
    { q: 'Can I use it the other way round?', a: 'Yes. On squared paper you find the area of a shape by counting: the crossings inside plus half of those on the line minus 1. All corners have to be crossings.' },
  ],
  related: ['area-of-a-polygon', 'is-a-point-inside-a-polygon', 'greatest-common-divisor'],
}
