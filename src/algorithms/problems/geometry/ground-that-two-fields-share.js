const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const one = (v) => Math.round(v * 10) / 10 + 0
const two = (v) => Math.round(v * 100) / 100 + 0
const name = ([x, y]) => `(${two(x)}, ${two(y)})`.replaceAll('-', '−')
const list = (all) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const next = (field, i) => field[(i + 1) % field.length]
const twice = (field) => field.reduce((s, p, i) => s + p[0] * next(field, i)[1] - p[1] * next(field, i)[0], 0)
const left = (field) => (twice(field) < 0 ? [...field].reverse() : field)
const sides = (field) => field.map((p, i) => [p, next(field, i)])
// What is left of `rest` on the left of the side from a to b. Also the crossings and the corners that stay
function cut(rest, [a, b]) {
  const out = [], met = [], stay = []
  rest.forEach((p, i) => {
    const q = rest.at(i - 1), s = turn(a, b, q), t = turn(a, b, p)
    if (s * t < 0) { const k = s / (s - t), m = [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]; out.push(m); met.push(m) }
    if (t >= 0) { out.push(p); stay.push(p) }
  })
  return { out, met, stay }
}
// Both fields on one board. `shape` is a list of places, `marks` gives places a colour, `side` is lit
function board(first, second, { shape = [], marks = {}, side, look = 'good' } = {}) {
  const points = [], number = new Map()
  const at = (p) => { const q = p.map(one), key = String(q); if (!number.has(key)) { number.set(key, points.length); points.push(q) } return number.get(key) }
  const one1 = first.map(at), two2 = second.map(at), lines = [], drawn = new Set()
  const line = (a, b, tone) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (a !== b && !drawn.has(key)) { drawn.add(key); lines.push([a, b, tone]) } }
  if (side) line(at(side[0]), at(side[1]), 'now')
  one1.forEach((a, i) => line(a, next(one1, i), 'kept')); two2.forEach((a, i) => line(a, next(two2, i), 'pair'))
  const of = [...new Set(shape.map(at))], tone = Object.fromEntries(Object.entries(marks).map(([k, all]) => [k, all.map(at)]))
  return { points, lines, tone, ...(of.length > 2 ? { shape: { of, tone: look } } : {}) }
}
const MAP = { type: 'plane', label: 'the first field and the second one' }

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
  const order = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (all) => { const o = []; for (const p of all) { while (o.length > 1 && turn(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p) } return o.slice(0, -1) }
  return [...half(order), ...half(order.reverse())]
}
const turned = (r, field) => { const k = r.int(0, field.length - 1), out = [...field.slice(k), ...field.slice(0, k)]; return r.chance(0.5) ? out.reverse() : out }
const moved = (field, dx, dy) => field.map(([x, y]) => [x + dx, y + dy])

export default {
  rank: 30017,
  title: 'Ground that two fields share',
  known: ['Sutherland-Hodgman', 'convex polygon intersection'],
  also: ['intersection of two convex polygons', 'polygon clipping', 'overlap area of polygons'],
  level: 'hard',
  parts: { geometry: 'polygons-and-rectangles' },
  tags: ['geometry', 'maths', 'simulation', 'sweep line', 'sorting'],
  topics: [],
  about: 'Find the area that two fields without dents have in common, each with up to 1,000 corners.',

  task: [
    'Two neighbours each have an old deed for a field. A deed lists the corner stones `[x, y]` in order around the field, in either direction. Neither of the fields has a dent, but a stone can also stand in the middle of a straight side.',
    'Some of the ground may be in both deeds. Return the area of this ground. If the fields have nothing in common, or if they only touch, it is 0.',
    'Up to 1, an answer may be off by 0.000001. Above 1, it may be off by one millionth of its own size.',
  ],
  call: {
    name: 'disputedGround',
    takes: {
      first: { type: 'int[][]', label: 'Stones of the first field', min: -10000, max: 10000, least: 3, upTo: 1000, wide: 2, most: 6 },
      second: { type: 'int[][]', label: 'Stones of the second field', min: -10000, max: 10000, least: 3, upTo: 1000, wide: 2, most: 6 },
    },
    gives: 'double',
    valid(given) {
      for (const [field, which] of [[given.first, 'first'], [given.second, 'second']]) {
        if (field.some((p) => p.length !== 2)) return 'Every corner stone needs exactly two numbers, x and y.'
        const n = field.length
        let toLeft = false, toRight = false, swings = 0, last = 0, start = 0
        for (let i = 0; i < n; i++) {
          const a = field[i], b = field[(i + 1) % n], c = field[(i + 2) % n], t = turn(a, b, c), way = Math.sign(b[0] - a[0])
          if (t > 0) toLeft = true; else if (t < 0) toRight = true
          else if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) <= 0) return `The stones of the ${which} field have to be different and go once around it.`
          if (way) { if (last && way !== last) swings++; last = way; start ||= way }
        }
        if (toLeft && toRight) return `The ${which} field must not have a dent.`
        if (!toLeft && !toRight) return `The stones of the ${which} field must not all stand on one line.`
        if (swings + (last !== start) > 2) return `The stones must go around the ${which} field only once.`
      }
    },
  },
  examples: [
    { in: { first: [[1, 3], [6, 1], [9, 5], [6, 7], [2, 9]], second: [[5, 3], [5, 10], [13, 8], [12, 3]] }, out: 11.75, why: 'The shared ground has five corners. (9, 5) and (6, 7) are stones of the first field, (5, 3) is one of the second field. At (7.5, 3) and at (5, 7.5) two sides cross.' },
    { in: { first: [[0, 0], [12, 0], [0, 9]], second: [[3, 1], [5, 1], [5, 4], [3, 4]] }, out: 6, why: 'The second field lies inside the first one, so all of its 2 times 3 is shared. No side crosses another one.' },
    { in: { first: [[0, 0], [4, 1], [5, 6], [1, 5]], second: [[4, 1], [9, 0], [5, 6]] }, out: 0, why: 'The fields only touch, along the side from (4, 1) to (5, 6).' },
  ],
  limits: [
    { is: '3 to 1,000 stones for each field', so: 'Every side with every side is a million pairs. That is fine, as long as little is done for each pair.' },
    { is: 'x and y from -10,000 to 10,000', so: 'Sums of two products stay below a billion and fit into 32 bits. The product of two such sums does not.' },
  ],
  hints: [
    'The shared ground has no dent either. What can its corners be? There are only three kinds.',
    'Think of the second field as a cake cutter with one straight side after the other. Each side cuts off everything that lies outside of it. What does a single straight cut do to the corners of a shape?',
    'While you walk around the shape, each corner is either on the good side or not. Keep those on the good side. And where two neighbours are on different sides, a new corner comes in between.',
  ],
  asks: {
    views: { map: MAP },
    *steps({ first, second }) {
      const shared = sides(left(second)).reduce((rest, side) => cut(rest, side).out, left(first)), area = two(Math.abs(twice(shared)) / 2)
      yield { say: `Two deeds: the first field has ${first.length} corner stones, the second one has ${second.length}.`, map: board(first, second) }
      yield { say: 'They overlap. This ground is in both deeds.', map: board(first, second, { shape: shared }) }
      const own = (field) => shared.filter((p) => field.some((q) => name(p) === name(q))), met = shared.filter((p) => !own(first).includes(p) && !own(second).includes(p))
      yield { say: `Some of its corners are stones of a field. At ${list(met.map(name))} there is no stone, two sides cross there.`, map: board(first, second, { shape: shared, marks: { now: met } }) }
      yield { say: `The question is how large this ground is. Here it is ${area}.`, map: board(first, second, { shape: shared }) }
    },
  },
  hidden: [
    { name: 'Two fields far apart', in: { first: [[-9, -4], [-2, -8], [-3, 1]], second: [[2, 2], [9, 3], [7, 9], [3, 8]] }, breaks: 'Programs that stumble when no corner is left, or that find some ground all the same.' },
    { name: 'Frames that overlap, fields that do not', in: { first: [[0, 0], [10, 0], [0, 10]], second: [[9, 9], [9, 3], [3, 9]] }, breaks: 'Taking the frames around the fields. They share 36, but the slanted sides have a gap between them.', catches: ['Takes the ground that both frames share'] },
    { name: 'A star of two triangles', in: { first: [[0, 0], [12, 0], [6, 9]], second: [[0, 6], [6, -3], [12, 6]] }, breaks: 'Looking only for stones that stand in the other field. Here none does, and still the middle of the star is shared.', catches: ['Uses only stones that stand in the other field'] },
    { name: 'A cross of two bars', in: { first: [[-7, 2], [8, 2], [8, -1], [-7, -1]], second: [[3, -9], [-2, -9], [-2, 9], [3, 9]] }, breaks: 'The same with upright and level sides, both fields with the clock.', catches: ['Uses only stones that stand in the other field', 'Cuts on the wrong side when a field goes with the clock'] },
    { name: 'One deed inside the other', in: { first: [[1, 1], [2, 4], [4, 2]], second: [[-5, -5], [-6, 9], [9, 8], [8, -6]] }, breaks: 'Waiting for sides that cross. There are none, but the whole first field is shared.', catches: ['Says 0 when no sides cross', 'Cuts on the wrong side when a field goes with the clock'] },
    { name: 'The same field in both deeds', in: { first: [[0, 0], [7, -1], [10, 4], [5, 8], [-1, 5]], second: [[10, 4], [7, -1], [0, 0], [-1, 5], [5, 8]] }, breaks: 'Sides that lie on each other. They have no single crossing, and every corner is exactly on a line of the cut.', catches: ['Says 0 when no sides cross', 'Drops corners exactly on the cut'] },
    { name: 'Stones in the middle of straight sides', in: { first: [[0, 0], [3, 0], [8, 0], [8, 6], [8, 9], [4, 9], [0, 9]], second: [[3, 0], [12, 3], [8, 6], [3, 9]] }, breaks: 'Stones that stand exactly on a side of the other field. Each of them counts once, and no crossing comes on top.', catches: ['Drops corners exactly on the cut'] },
    { name: 'A crossing at thirds', in: { first: [[0, 0], [7, 1], [6, 8]], second: [[1, 6], [3, -2], [8, 5]] }, breaks: 'Rounding. Hardly any crossing of two sides lies on whole numbers.', catches: ['Rounds each crossing to whole numbers'] },
    { name: 'From border to border', in: { first: [[-10000, -10000], [10000, -10000], [10000, 10000], [-10000, 10000]], second: [[-10000, -9999], [10000, 9998], [9999, 10000], [-10000, -9998]] }, breaks: 'A strip of ground that is 28,000 long and less than 3 wide, across the largest field there is.' },
    { name: 'Only the tip reaches in', in: { first: [[0, 0], [10000, 0], [0, 10000]], second: [[5000, 4998], [10000, 9000], [9000, 10000]] }, breaks: 'Adding up many thin strips with the height in their middle. The shared ground is 2000/9002, about 0.22, and the frames share a hundred million times as much.', catches: ['Takes the ground that both frames share', 'Forgets the stones of the second field'] },
    { name: 'Two round fields', size: 60, make: (r, n) => { const k = Math.max(3, n); return { first: turned(r, roundField(k, 700, 500)), second: turned(r, moved(roundField(k, 400, 900), r.int(-300, 300), r.int(-300, 300))) } }, breaks: 'Everything at once: many stones of both fields and some crossings.', catches: ['Takes the ground that both frames share', 'Uses only stones that stand in the other field', 'Forgets the stones of the second field', 'Cuts on the wrong side when a field goes with the clock'] },
    { name: 'Largest size, two round fields', size: 1000, make: (r, n) => { const k = Math.max(3, n); return { first: turned(r, moved(roundField(k, 9000), r.int(-900, 900), r.int(-900, 900))), second: turned(r, moved(roundField(k, 9000), r.int(-900, 900), r.int(-900, 900))) } }, breaks: 'Going through all corners once more for every pair of sides. That would be a billion steps.', catches: ['Uses only stones that stand in the other field'] },
    { name: 'Largest size, almost the same field', size: 1000, make: (r, n) => { const field = roundField(Math.max(3, n), 9900); return { first: turned(r, field), second: turned(r, moved(field, 1, r.int(0, 2))) } }, breaks: 'Two copies of a field, moved by one step. Hundreds of sides run next to each other and hardly cross.' },
    { name: 'Largest size, wide and high', size: 1000, make: (r, n) => { const k = Math.max(3, n); return { first: turned(r, roundField(k, 9900, 3900)), second: turned(r, roundField(k, 3900, 9900)) } }, breaks: 'A wide field over a high one. Most stones are outside, and long rows of them fall away with each cut.', catches: ['Takes the ground that both frames share'] },
  ],
  random(r, n) {
    if (n) { const k = Math.max(3, Math.min(1000, n)); return { first: turned(r, moved(roundField(k, 9000), r.int(-900, 900), r.int(-900, 900))), second: turned(r, moved(roundField(k, 9000), r.int(-900, 900), r.int(-900, 900))) } }
    const high = r.pick([5, 9, 30]), field = () => { for (;;) { const out = hull(range(0, r.int(3, 6)).map(() => [r.int(0, high), r.int(0, high)])); if (out.length > 2) return turned(r, out) } }
    return { first: field(), second: field() }
  },
  worst(n) { const k = Math.max(3, Math.min(1000, n)), field = roundField(k, 9000); return { first: field, second: moved(field, 500, 300) } },

  approaches: [
    {
      id: 'corners-and-crossings',
      name: 'Collect all corners of the shared ground',
      time: 'O(n · m)', space: 'O(n + m)', growth: false,
      cost: 'n and m are the numbers of stones. Each stone is checked against all sides of the other field, and each side is compared with each side of the other field. The sorting at the end is small beside that.',
      idea: [
        'A corner of the shared ground is a stone of the first field that stands in the second one, or the other way round, or a place where two sides cross. There is nothing else. So collect all three kinds.',
        'A stone stands in a field if it is on the left of every side, or exactly on it, when you walk around against the clock. Turn a field round first if its stones go with the clock.',
        'Two sides cross if each of them has its ends on different sides of the other. If an end lies exactly on the other side, it is a stone that was found already, so that does not count as a crossing.',
        'The corners come in no order. The ground has no dent, so sort them by their direction from the middle of all corners. After that add up the area as usual.',
      ],
      right: 'The shared ground is cut out by straight sides only. Where its border bends, either a field has a stone, or two sides of different fields cross. So no corner is missing. Each collected place is on the border of the shared ground, and around a point inside a shape without dents the order by direction is the order along the border.',
      use: 'When you think of the picture first. It needs the most cases of all three ways, but each of them is easy to check on its own.',
      views: { map: MAP },
      *steps({ first, second }) {
        const shared = []
        for (const [field, other, which, whose] of [[first, second, 'first', 'second'], [second, first, 'second', 'first']]) {
          const walk = sides(left(other)), here = field.filter((p) => walk.every(([a, b]) => turn(a, b, p) >= 0)), away = field.filter((p) => !here.includes(p))
          shared.push(...here)
          yield { at: 'inside', say: `Stones of the ${which} field that stand in the ${whose} one: ${here.length ? list(here.map(name)) : 'none'}.`, vars: {}, map: board(first, second, { marks: { gone: away, good: [...shared] } }) }
        }
        let idle = 0
        for (const side of sides(left(first))) {
          const met = []
          for (const [c, d] of sides(left(second))) {
            const s = turn(...side, c), t = turn(...side, d)
            if (s * t < 0 && turn(c, d, side[0]) * turn(c, d, side[1]) < 0) { const k = s / (s - t); met.push([c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k]) }
          }
          if (!met.length) { idle++; continue }
          shared.push(...met)
          yield { at: ['sides', 'cross'], say: `The side from ${name(side[0])} to ${name(side[1])} crosses the second field at ${list(met.map(name))}.`, vars: {}, map: board(first, second, { side, marks: { good: shared } }) }
        }
        if (idle) yield { at: 'sides', say: `${idle === first.length ? 'No side' : `The other ${idle === 1 ? 'side' : `${idle} sides`}`} of the first field ${idle === first.length ? 'crosses a side of the second one' : `${idle === 1 ? 'crosses' : 'cross'} nothing`}.`, vars: {}, map: board(first, second, { marks: { good: shared } }) }
        const size = Math.max(1, shared.length), middle = [0, 1].map((k) => shared.reduce((s, p) => s + p[k], 0) / size), angle = (p) => Math.atan2(p[1] - middle[1], p[0] - middle[0])
        shared.sort((a, b) => angle(a) - angle(b))
        const area = Math.abs(twice(shared)) / 2
        yield { at: ['order', 'area'], say: shared.length ? `Sort the ${shared.length} places around their middle and add up. The area is ${two(area)}.` : 'No place was found, so nothing is shared. The area is 0.', vars: {}, map: board(first, second, { shape: shared, marks: { good: shared } }) }
        return area
      },
      code: {
        python: `
from math import atan2

def turn(a, b, c):                       # above 0 if c is on the left of the way from a to b
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

def sides(field):
    return list(zip(field, field[1:] + field[:1]))

def twice_area(field):
    return sum(a[0] * b[1] - a[1] * b[0] for a, b in sides(field))

def disputed_ground(first, second):
    one = sides(first if twice_area(first) > 0 else first[::-1])
    two = sides(second if twice_area(second) > 0 else second[::-1])
    shared = []
    for field, other in ((first, two), (second, one)):
        shared += [p for p in field if all(turn(a, b, p) >= 0 for a, b in other)]  #@ inside
    for a, b in one:
        for c, d in two:
            s, t = turn(a, b, c), turn(a, b, d)              #@ sides
            if s * t < 0 and turn(c, d, a) * turn(c, d, b) < 0:
                k = s / (s - t)                              #@ cross
                shared.append((c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k))              #@ cross
    size = max(1, len(shared))
    x = sum(p[0] for p in shared) / size
    y = sum(p[1] for p in shared) / size
    shared.sort(key=lambda p: atan2(p[1] - y, p[0] - x))     #@ order
    return abs(twice_area(shared)) / 2                       #@ area
`,
        js: `
// Above 0 if c is on the left of the way from a to b
function turn(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
const sides = (field) => field.map((p, i) => [p, field[(i + 1) % field.length]]);
const twiceArea = (field) =>
  sides(field).reduce((sum, [a, b]) => sum + a[0] * b[1] - a[1] * b[0], 0);

function disputedGround(first, second) {
  const against = (field) => sides(twiceArea(field) > 0 ? field : [...field].reverse());
  const one = against(first), two = against(second), shared = [];
  for (const [field, other] of [[first, two], [second, one]]) {
    shared.push(...field.filter((p) => other.every(([a, b]) => turn(a, b, p) >= 0)));        //@ inside
  }
  for (const [a, b] of one) {
    for (const [c, d] of two) {
      const s = turn(a, b, c), t = turn(a, b, d);            //@ sides
      if (s * t < 0 && turn(c, d, a) * turn(c, d, b) < 0) {
        const k = s / (s - t);                               //@ cross
        shared.push([c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k]);         //@ cross
      }
    }
  }
  const size = Math.max(1, shared.length);
  const x = shared.reduce((sum, p) => sum + p[0], 0) / size;
  const y = shared.reduce((sum, p) => sum + p[1], 0) / size;
  const angle = (p) => Math.atan2(p[1] - y, p[0] - x);
  shared.sort((p, q) => angle(p) - angle(q));                //@ order
  return Math.abs(twiceArea(shared)) / 2;                    //@ area
}
`,
        java: `
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

class Solution {
  // Above 0 if c is on the left of the way from a to b
  static double turn(double[] a, double[] b, double[] c) {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }

  static double twiceArea(List<double[]> field) {
    double sum = 0;
    for (int i = 0; i < field.size(); i++) {
      double[] a = field.get(i), b = field.get((i + 1) % field.size());
      sum += a[0] * b[1] - a[1] * b[0];
    }
    return sum;
  }

  static List<double[]> against(int[][] stones) {            // the field against the clock
    List<double[]> field = new ArrayList<>(), back = new ArrayList<>();
    for (int[] p : stones) field.add(new double[] {p[0], p[1]});
    for (int i = stones.length - 1; i >= 0; i--) back.add(field.get(i));
    return twiceArea(field) > 0 ? field : back;
  }

  static boolean inside(double[] p, List<double[]> field) {
    for (int i = 0; i < field.size(); i++) {
      if (turn(field.get(i), field.get((i + 1) % field.size()), p) < 0) return false;
    }
    return true;
  }

  static double disputedGround(int[][] first, int[][] second) {
    List<double[]> one = against(first), two = against(second), shared = new ArrayList<>();
    for (double[] p : one) if (inside(p, two)) shared.add(p);                      //@ inside
    for (double[] p : two) if (inside(p, one)) shared.add(p);                      //@ inside
    for (int i = 0; i < one.size(); i++) {
      double[] a = one.get(i), b = one.get((i + 1) % one.size());
      for (int j = 0; j < two.size(); j++) {
        double[] c = two.get(j), d = two.get((j + 1) % two.size());
        double s = turn(a, b, c), t = turn(a, b, d);         //@ sides
        if (s * t < 0 && turn(c, d, a) * turn(c, d, b) < 0) {
          double k = s / (s - t);                            //@ cross
          shared.add(new double[] {c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k});     //@ cross
        }
      }
    }
    double x = 0, y = 0;
    for (double[] p : shared) {
      x += p[0] / shared.size();
      y += p[1] / shared.size();
    }
    double mx = x, my = y;
    shared.sort(Comparator.comparingDouble(p -> Math.atan2(p[1] - my, p[0] - mx)));          //@ order
    return Math.abs(twiceArea(shared)) / 2;                  //@ area
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Point { double x, y; };

// Above 0 if c is on the left of the way from a to b
double turn(Point a, Point b, Point c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

double twiceArea(const vector<Point>& field) {
  double sum = 0;
  for (size_t i = 0; i < field.size(); i++) {
    Point a = field[i], b = field[(i + 1) % field.size()];
    sum += a.x * b.y - a.y * b.x;
  }
  return sum;
}

vector<Point> against(const vector<vector<int>>& stones) {   // the field against the clock
  vector<Point> field;
  for (auto& p : stones) field.push_back({double(p[0]), double(p[1])});
  if (twiceArea(field) < 0) reverse(field.begin(), field.end());
  return field;
}

bool inside(Point p, const vector<Point>& field) {
  for (size_t i = 0; i < field.size(); i++) {
    if (turn(field[i], field[(i + 1) % field.size()], p) < 0) return false;
  }
  return true;
}

double disputedGround(const vector<vector<int>>& first, const vector<vector<int>>& second) {
  vector<Point> one = against(first), two = against(second), shared;
  for (Point p : one) if (inside(p, two)) shared.push_back(p);                     //@ inside
  for (Point p : two) if (inside(p, one)) shared.push_back(p);                     //@ inside
  for (size_t i = 0; i < one.size(); i++) {
    Point a = one[i], b = one[(i + 1) % one.size()];
    for (size_t j = 0; j < two.size(); j++) {
      Point c = two[j], d = two[(j + 1) % two.size()];
      double s = turn(a, b, c), t = turn(a, b, d);           //@ sides
      if (s * t < 0 && turn(c, d, a) * turn(c, d, b) < 0) {
        double k = s / (s - t);                              //@ cross
        shared.push_back({c.x + (d.x - c.x) * k, c.y + (d.y - c.y) * k});          //@ cross
      }
    }
  }
  double x = 0, y = 0;
  for (Point p : shared) {
    x += p.x / shared.size();
    y += p.y / shared.size();
  }
  sort(shared.begin(), shared.end(), [&](Point p, Point q) {                       //@ order
    return atan2(p.y - y, p.x - x) < atan2(q.y - y, q.x - x);
  });
  return abs(twiceArea(shared)) / 2;                         //@ area
}
`,
      },
    },
    {
      id: 'cut-with-each-side',
      name: 'Cut the first field with each side of the second',
      time: 'O(n · m)', space: 'O(n + m)', growth: false,
      cost: 'There is one cut for each of the m sides of the second field. A cut looks at every corner once, and it adds no more than one corner to what is left, so there are never more than n + m.',
      idea: [
        'Everything in the second field lies on the left of each of its sides, if you walk around it against the clock. So start with the whole first field, and let each side of the second one cut away what lies on its right.',
        'For one cut, compute for each corner of the rest on which side it lies. Corners on the left and corners exactly on the line stay, in their old order.',
        'If one corner is on the left and the next one on the right, or the other way round, the cut runs between them. Put a new corner in there. The two values say where: with 2 on one side and 6 on the other one, it is a quarter of the way.',
      ],
      right: 'A place is in the second field exactly if it is on the left of all sides. After each cut exactly those places of the first field are left that are on the left of all sides so far. After the last one it is the shared ground, with its corners in order.',
      use: 'The usual way, and short. Only the cutter must be without dents. The shape that is cut may have some, so you can also cut a picture to a window with it.',
      views: { map: MAP },
      *steps({ first, second }) {
        const walk = sides(left(second))
        let rest = first
        yield { at: 'start', say: 'The whole first field is there at the beginning. The sides of the second one cut it, against the clock.', vars: {}, map: board(first, second, { shape: rest, look: 'pair' }) }
        for (const side of walk) {
          const before = rest, { out, met, stay } = cut(rest, side), lost = before.length - stay.length
          rest = out
          const what = !before.length ? 'Nothing is left that it could cut.' : !out.length ? 'Everything lies on the right of it, so nothing is left.' : !lost ? 'Nothing lies on the right of it, so all stays.' : `It cuts off ${lost} ${lost === 1 ? 'corner' : 'corners'}${met.length ? `. New: ${list(met.map(name))}` : ''}.`
          yield { at: ['side', ...(met.length ? ['cross'] : []), ...(stay.length ? ['keep'] : [])], say: `Side from ${name(side[0])} to ${name(side[1])}: ${what[0].toLowerCase()}${what.slice(1)}`, vars: {}, map: board(first, second, { side, shape: rest, look: 'pair', marks: { good: met } }) }
        }
        const area = Math.abs(twice(rest)) / 2
        yield { at: 'area', say: `All cuts are done. The rest has ${rest.length} corners and the area ${two(area)}.`, vars: {}, map: board(first, second, { shape: rest }) }
        return area
      },
      code: {
        python: `
def twice_area(field):
    return sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(field, field[1:] + field[:1]))

def disputed_ground(first, second):
    if twice_area(second) < 0:
        second = second[::-1]            # now against the clock
    rest = first                                             #@ start
    for (x, y), (u, v) in zip(second, second[1:] + second[:1]):
        # above 0: on the left of this side, below 0: cut off
        where = [(u - x) * (q - y) - (v - y) * (p - x) for p, q in rest]           #@ side
        before, rest = rest, []
        for i, (p, q) in enumerate(before):
            s, t = where[i - 1], where[i]
            if s * t < 0:
                k, (a, b) = s / (s - t), before[i - 1]       #@ cross
                rest.append((a + (p - a) * k, b + (q - b) * k))                    #@ cross
            if t >= 0:
                rest.append((p, q))                          #@ keep
    return abs(twice_area(rest)) / 2                         #@ area
`,
        js: `
function twiceArea(field) {
  let sum = 0;
  for (let i = 0; i < field.length; i++) {
    const a = field[i], b = field[(i + 1) % field.length];
    sum += a[0] * b[1] - a[1] * b[0];
  }
  return sum;
}

function disputedGround(first, second) {
  const cutter = twiceArea(second) > 0 ? second : [...second].reverse();
  let rest = first;                                          //@ start
  for (let j = 0; j < cutter.length; j++) {
    const [x, y] = cutter[j], [u, v] = cutter[(j + 1) % cutter.length];
    // above 0: on the left of this side, below 0: cut off
    const where = rest.map(([p, q]) => (u - x) * (q - y) - (v - y) * (p - x));     //@ side
    const before = rest;
    rest = [];
    for (let i = 0; i < before.length; i++) {
      const from = (i || before.length) - 1, s = where[from], t = where[i];
      if (s * t < 0) {
        const k = s / (s - t), [a, b] = before[from], [p, q] = before[i];          //@ cross
        rest.push([a + (p - a) * k, b + (q - b) * k]);       //@ cross
      }
      if (t >= 0) rest.push(before[i]);                      //@ keep
    }
  }
  return Math.abs(twiceArea(rest)) / 2;                      //@ area
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static double twiceArea(List<double[]> field) {
    double sum = 0;
    for (int i = 0; i < field.size(); i++) {
      double[] a = field.get(i), b = field.get((i + 1) % field.size());
      sum += a[0] * b[1] - a[1] * b[0];
    }
    return sum;
  }

  static List<double[]> points(int[][] stones) {
    List<double[]> field = new ArrayList<>();
    for (int[] p : stones) field.add(new double[] {p[0], p[1]});
    return field;
  }

  static double disputedGround(int[][] first, int[][] second) {
    List<double[]> rest = points(first), cutter = points(second);                  //@ start
    int m = cutter.size(), step = twiceArea(cutter) > 0 ? 1 : m - 1;               // against the clock
    for (int j = 0; j < m; j++) {
      double[] a = cutter.get(j * step % m), b = cutter.get((j + 1) * step % m);
      List<double[]> before = rest;
      rest = new ArrayList<>();
      for (int i = 0; i < before.size(); i++) {
        double[] p = before.get((i + before.size() - 1) % before.size()), q = before.get(i);
        // above 0: on the left of this side, below 0: cut off
        double s = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);  //@ side
        double t = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);  //@ side
        if (s * t < 0) {
          double k = s / (s - t);                            //@ cross
          rest.add(new double[] {p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k});       //@ cross
        }
        if (t >= 0) rest.add(q);                             //@ keep
      }
    }
    return Math.abs(twiceArea(rest)) / 2;                    //@ area
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Point { double x, y; };

double twiceArea(const vector<Point>& field) {
  double sum = 0;
  for (size_t i = 0; i < field.size(); i++) {
    Point a = field[i], b = field[(i + 1) % field.size()];
    sum += a.x * b.y - a.y * b.x;
  }
  return sum;
}

double disputedGround(const vector<vector<int>>& first, const vector<vector<int>>& second) {
  vector<Point> rest, cutter;
  for (auto& p : first) rest.push_back({double(p[0]), double(p[1])});              //@ start
  for (auto& p : second) cutter.push_back({double(p[0]), double(p[1])});
  if (twiceArea(cutter) < 0) reverse(cutter.begin(), cutter.end());                // against the clock
  for (size_t j = 0; j < cutter.size(); j++) {
    Point a = cutter[j], b = cutter[(j + 1) % cutter.size()];
    vector<Point> before;
    swap(before, rest);
    for (size_t i = 0; i < before.size(); i++) {
      Point p = before[(i + before.size() - 1) % before.size()], q = before[i];
      // above 0: on the left of this side, below 0: cut off
      double s = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);            //@ side
      double t = (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x);            //@ side
      if (s * t < 0) {
        double k = s / (s - t);                              //@ cross
        rest.push_back({p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k});            //@ cross
      }
      if (t >= 0) rest.push_back(q);                         //@ keep
    }
  }
  return abs(twiceArea(rest)) / 2;                           //@ area
}
`,
      },
    },
    {
      id: 'strips-from-left-to-right',
      name: 'Strips from left to right',
      time: 'O((n + m) · log(n + m))', space: 'O(n + m)', growth: false,
      cost: 'That is the sorting. After it there are fewer than n + m strips, and each one looks at four sides only. Over all strips each of the four lists is walked through once.',
      idea: [
        'Draw an upright line through every stone. Between two neighbouring lines there is no stone, so each field has just one side above and one side below there.',
        'At one place x the shared ground reaches from the higher one of the two lower sides up to the lower one of the two upper sides. If that is turned around, nothing is shared there.',
        'In a strip this height changes evenly, except where two of the four sides cross. So divide the strip there. In each piece the height in the middle times the width is exactly the area.',
        'No direction has to be known. In each field one list of sides runs to the right and one to the left, and which of them is above you see from the heights.',
      ],
      right: 'Each place of the shared ground lies in exactly one strip, or on an upright line that has no area. In a piece without crossings the height is a straight function of x, and for such a function the value in the middle is the average.',
      use: 'When the fields have very many stones, and when you need the shared width at every place as well. The same strips work for more than two fields.',
      views: { map: MAP, parts: { type: 'row', label: 'shared area in each strip' } },
      *steps({ first, second }) {
        const chains = (field) => [sides(field).filter(([a, b]) => a[0] < b[0]), sides(field).filter(([a, b]) => b[0] < a[0]).map(([a, b]) => [b, a])].map((c) => c.sort((p, q) => p[0][0] - q[0][0]))
        const four = [...chains(first), ...chains(second)], xs = (field) => field.map((p) => p[0]), from = Math.max(Math.min(...xs(first)), Math.min(...xs(second))), to = Math.min(Math.max(...xs(first)), Math.max(...xs(second)))
        const cuts = [...new Set([...xs(first), ...xs(second)])].filter((x) => from <= x && x <= to).sort((a, b) => a - b), cells = []
        let area = 0
        yield { at: 'cuts', say: from > to ? 'One field ends before the other one begins, so there is no strip at all.' : `Both fields are there from x = ${from} to x = ${to}. The stones cut this into strips at ${list(cuts)}.`, vars: {}, map: board(first, second, { marks: { now: [...first, ...second].filter((p) => cuts.includes(p[0])) } }), parts: { cells: [] } }
        for (let c = 0; c + 1 < cuts.length; c++) {
          const x0 = cuts[c], wide = cuts[c + 1] - x0, lines = four.map((chain) => { const [[x, y], [u, v]] = chain.find(([, b]) => b[0] > x0), slope = (v - y) / (u - x); return [y + slope * (x0 - x), y + slope * (x0 + wide - x)] })
          const parts = [0, 1]
          for (const [a, b] of lines) for (const [p, q] of lines) if ((a - p) * (b - q) < 0) { const k = (a - p) / (a - p - (b - q)); if (!parts.some((v) => Math.abs(v - k) < 1e-12)) parts.push(k) }
          parts.sort((a, b) => a - b)
          const ends = (t) => { const h = lines.map(([a, b]) => a + (b - a) * t); return [Math.max(Math.min(h[0], h[1]), Math.min(h[2], h[3])), Math.min(Math.max(h[0], h[1]), Math.max(h[2], h[3]))] }, top = [], low = []
          let sum = 0
          for (let i = 0; i + 1 < parts.length; i++) {
            const [s, t] = [parts[i], parts[i + 1]], [down, up] = ends((s + t) / 2)
            if (up <= down) continue
            sum += (up - down) * (t - s) * wide
            for (const k of [s, t]) { const [a, b] = ends(k), x = x0 + k * wide; low.push([x, a]); top.unshift([x, b]) }
          }
          area += sum; cells.push(two(sum))
          const inner = parts.length - 2
          yield { at: ['heights', ...(inner ? ['cross'] : []), ...(sum ? ['add'] : [])], say: `Strip from x = ${x0} to ${x0 + wide}. ${inner ? `Sides cross in it, so it has ${inner + 1} pieces. ` : ''}${sum ? `The shared area is ${two(sum)}, together ${two(area)}.` : 'Nothing is shared here.'}`, vars: {}, map: board(first, second, { shape: [...low, ...top] }), parts: { cells: [...cells], tone: { now: [c] } } }
        }
        yield { at: 'done', say: `All strips together have the area ${two(area)}.`, vars: {}, map: board(first, second), parts: { cells: [...cells], tone: { good: range(0, cells.length) } } }
        return area
      },
      code: {
        python: `
def chains(field):                       # the sides that run to the right and those to the left
    sides = list(zip(field, field[1:] + field[:1]))
    there = sorted((a, b) for a, b in sides if a[0] < b[0])
    back = sorted((b, a) for a, b in sides if b[0] < a[0])
    return [there, back]

def disputed_ground(first, second):
    first, second = [tuple(p) for p in first], [tuple(p) for p in second]
    four = chains(first) + chains(second)
    left = max(min(first)[0], min(second)[0])
    right = min(max(first)[0], max(second)[0])
    cuts = sorted({x for x, y in first + second if left <= x <= right})            #@ cuts
    at, total = [0] * 4, 0.0
    for x0, x1 in zip(cuts, cuts[1:]):
        lines = []                       # the heights of the four sides at x0 and at x1
        for k, chain in enumerate(four):
            while chain[at[k]][1][0] <= x0:
                at[k] += 1
            (x, y), (u, v) = chain[at[k]]
            slope = (v - y) / (u - x)
            lines.append((y + slope * (x0 - x), y + slope * (x1 - x)))             #@ heights
        parts = {0, 1}
        for a, b in lines:
            for c, d in lines:
                if (a - c) * (b - d) < 0:
                    parts.add((a - c) / ((a - c) - (b - d)))                       #@ cross
        parts = sorted(parts)
        for s, t in zip(parts, parts[1:]):
            h = [a + (b - a) * (s + t) / 2 for a, b in lines]
            high = min(max(h[0], h[1]), max(h[2], h[3]))
            low = max(min(h[0], h[1]), min(h[2], h[3]))
            if high > low:
                total += (high - low) * (t - s) * (x1 - x0)  #@ add
    return total                                             #@ done
`,
        js: `
function chains(field) {                 // the sides that run to the right and those to the left
  const there = [], back = [];
  field.forEach((a, i) => {
    const b = field[(i + 1) % field.length];
    if (a[0] < b[0]) there.push([a, b]);
    if (b[0] < a[0]) back.push([b, a]);
  });
  return [there, back].map((chain) => chain.sort((s, t) => s[0][0] - t[0][0]));
}

function disputedGround(first, second) {
  const four = [...chains(first), ...chains(second)], at = [0, 0, 0, 0];
  const xs = [first, second].map((field) => field.map((p) => p[0]));
  const left = Math.max(...xs.map((all) => Math.min(...all)));
  const right = Math.min(...xs.map((all) => Math.max(...all)));
  const cuts = [...new Set(xs.flat())].filter((x) => left <= x && x <= right)      //@ cuts
    .sort((a, b) => a - b);                                  //@ cuts
  let total = 0;
  for (let c = 1; c < cuts.length; c++) {
    const x0 = cuts[c - 1], x1 = cuts[c], parts = [0, 1];
    const lines = four.map((chain, k) => {                   // the heights at x0 and at x1
      while (chain[at[k]][1][0] <= x0) at[k]++;
      const [[x, y], [u, v]] = chain[at[k]], slope = (v - y) / (u - x);
      return [y + slope * (x0 - x), y + slope * (x1 - x)];   //@ heights
    });
    for (const [a, b] of lines) {
      for (const [p, q] of lines) {
        if ((a - p) * (b - q) < 0) parts.push((a - p) / (a - p - (b - q)));        //@ cross
      }
    }
    parts.sort((a, b) => a - b);
    for (let i = 1; i < parts.length; i++) {
      const s = parts[i - 1], t = parts[i], mid = (s + t) / 2;
      const h = lines.map(([a, b]) => a + (b - a) * mid);
      const high = Math.min(Math.max(h[0], h[1]), Math.max(h[2], h[3]));
      const low = Math.max(Math.min(h[0], h[1]), Math.min(h[2], h[3]));
      if (high > low) total += (high - low) * (t - s) * (x1 - x0);                 //@ add
    }
  }
  return total;                                              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

class Solution {
  // The sides that run to the right (way 1) or to the left (way -1), each as x, y, u, v
  static List<int[]> chain(int[][] field, int way) {
    List<int[]> out = new ArrayList<>();
    for (int i = 0; i < field.length; i++) {
      int[] a = field[i], b = field[(i + 1) % field.length];
      if (way < 0 && b[0] < a[0]) out.add(new int[] {b[0], b[1], a[0], a[1]});
      if (way > 0 && a[0] < b[0]) out.add(new int[] {a[0], a[1], b[0], b[1]});
    }
    out.sort((s, t) -> Integer.compare(s[0], t[0]));
    return out;
  }

  static double disputedGround(int[][] first, int[][] second) {
    TreeSet<Integer> one = new TreeSet<>(), two = new TreeSet<>(), cuts = new TreeSet<>();
    for (int[] p : first) one.add(p[0]);
    for (int[] p : second) two.add(p[0]);
    int left = Math.max(one.first(), two.first()), right = Math.min(one.last(), two.last());
    for (int x : one) if (left <= x && x <= right) cuts.add(x);                    //@ cuts
    for (int x : two) if (left <= x && x <= right) cuts.add(x);                    //@ cuts
    List<List<int[]>> four = List.of(chain(first, 1), chain(first, -1), chain(second, 1),
        chain(second, -1));
    int[] at = new int[4];
    double total = 0;
    for (int x0 : cuts) {
      if (x0 >= right) break;
      int x1 = cuts.higher(x0);
      double[] a = new double[4], b = new double[4];         // the heights at x0 and at x1
      for (int k = 0; k < 4; k++) {
        while (four.get(k).get(at[k])[2] <= x0) at[k]++;
        int[] e = four.get(k).get(at[k]);
        double slope = (double) (e[3] - e[1]) / (e[2] - e[0]);
        a[k] = e[1] + slope * (x0 - e[0]);                   //@ heights
        b[k] = e[1] + slope * (x1 - e[0]);                   //@ heights
      }
      TreeSet<Double> parts = new TreeSet<>(List.of(0.0, 1.0));
      for (int j = 0; j < 4; j++) {
        for (int k = 0; k < j; k++) {
          double s = a[j] - a[k], t = b[j] - b[k];
          if (s * t < 0) parts.add(s / (s - t));             //@ cross
        }
      }
      double s = 0;
      for (double t : parts) {
        double[] h = new double[4];
        for (int k = 0; k < 4; k++) h[k] = a[k] + (b[k] - a[k]) * (s + t) / 2;
        double high = Math.min(Math.max(h[0], h[1]), Math.max(h[2], h[3]));
        double low = Math.max(Math.min(h[0], h[1]), Math.min(h[2], h[3]));
        if (high > low) total += (high - low) * (t - s) * (x1 - x0);               //@ add
        s = t;
      }
    }
    return total;                                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

struct Side { int x, y, u, v; };

// The sides that run to the right, or those that run to the left
vector<Side> chain(const vector<vector<int>>& field, bool right) {
  vector<Side> out;
  for (size_t i = 0; i < field.size(); i++) {
    auto a = field[i], b = field[(i + 1) % field.size()];
    if (!right) swap(a, b);
    if (a[0] < b[0]) out.push_back({a[0], a[1], b[0], b[1]});
  }
  sort(out.begin(), out.end(), [](const Side& s, const Side& t) { return s.x < t.x; });
  return out;
}

double disputedGround(const vector<vector<int>>& first, const vector<vector<int>>& second) {
  set<int> one, two, both;
  for (auto& p : first) one.insert(p[0]);
  for (auto& p : second) two.insert(p[0]);
  int left = max(*one.begin(), *two.begin()), right = min(*one.rbegin(), *two.rbegin());
  for (int x : one) if (left <= x && x <= right) both.insert(x);                   //@ cuts
  for (int x : two) if (left <= x && x <= right) both.insert(x);                   //@ cuts
  vector<int> cuts(both.begin(), both.end());
  vector<Side> four[] = {chain(first, true), chain(first, false), chain(second, true),
                         chain(second, false)};
  size_t at[4] = {0, 0, 0, 0};
  double total = 0;
  for (size_t c = 1; c < cuts.size(); c++) {
    int x0 = cuts[c - 1], x1 = cuts[c];
    double a[4], b[4], h[4];             // the heights at x0, at x1 and between them
    for (int k = 0; k < 4; k++) {
      while (four[k][at[k]].u <= x0) at[k]++;
      Side e = four[k][at[k]];
      double slope = double(e.v - e.y) / (e.u - e.x);
      a[k] = e.y + slope * (x0 - e.x);                       //@ heights
      b[k] = e.y + slope * (x1 - e.x);                       //@ heights
    }
    set<double> parts = {1};
    for (int j = 0; j < 4; j++) {
      for (int k = 0; k < j; k++) {
        double s = a[j] - a[k], t = b[j] - b[k];
        if (s * t < 0) parts.insert(s / (s - t));            //@ cross
      }
    }
    double s = 0;
    for (double t : parts) {
      for (int k = 0; k < 4; k++) h[k] = a[k] + (b[k] - a[k]) * (s + t) / 2;
      double high = min(max(h[0], h[1]), max(h[2], h[3]));
      double low = max(min(h[0], h[1]), min(h[2], h[3]));
      if (high > low) total += (high - low) * (t - s) * (x1 - x0);                 //@ add
      s = t;
    }
  }
  return total;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the ground that both frames share',
      js: `
function disputedGround(first, second) {
  const wide = (k) => Math.min(...[first, second].map((f) => Math.max(...f.map((p) => p[k])))) - Math.max(...[first, second].map((f) => Math.min(...f.map((p) => p[k]))));
  return Math.max(0, wide(0)) * Math.max(0, wide(1));
}
`,
    },
    { name: 'Uses only stones that stand in the other field', js: `
function disputedGround(first, second) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), sides = (f) => f.map((p, i) => [p, f[(i + 1) % f.length]]), twice = (f) => sides(f).reduce((s, [a, b]) => s + a[0] * b[1] - a[1] * b[0], 0);
  const against = (f) => sides(twice(f) > 0 ? f : [...f].reverse()), one = against(first), two = against(second), inside = (f, other) => f.filter((p) => other.every(([a, b]) => turn(a, b, p) >= 0));
  const shared = [...inside(first, two), ...inside(second, one)], met = [];
  for (const [a, b] of one) for (const [c, d] of two) { const s = turn(a, b, c), t = turn(a, b, d); if (s * t < 0 && turn(c, d, a) * turn(c, d, b) < 0) { const k = s / (s - t); met.push([c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k]); } }
  const size = Math.max(1, shared.length), x = shared.reduce((s, p) => s + p[0], 0) / size, y = shared.reduce((s, p) => s + p[1], 0) / size;
  shared.sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x));
  return Math.abs(twice(shared)) / 2;
}
` },
    { name: 'Forgets the stones of the second field', js: `
function disputedGround(first, second) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), sides = (f) => f.map((p, i) => [p, f[(i + 1) % f.length]]), twice = (f) => sides(f).reduce((s, [a, b]) => s + a[0] * b[1] - a[1] * b[0], 0);
  const against = (f) => sides(twice(f) > 0 ? f : [...f].reverse()), one = against(first), two = against(second), inside = (f, other) => f.filter((p) => other.every(([a, b]) => turn(a, b, p) >= 0));
  const shared = [...inside(first, two)], met = [];
  for (const [a, b] of one) for (const [c, d] of two) { const s = turn(a, b, c), t = turn(a, b, d); if (s * t < 0 && turn(c, d, a) * turn(c, d, b) < 0) { const k = s / (s - t); met.push([c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k]); } }
  shared.push(...met);
  const size = Math.max(1, shared.length), x = shared.reduce((s, p) => s + p[0], 0) / size, y = shared.reduce((s, p) => s + p[1], 0) / size;
  shared.sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x));
  return Math.abs(twice(shared)) / 2;
}
` },
    { name: 'Says 0 when no sides cross', js: `
function disputedGround(first, second) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), sides = (f) => f.map((p, i) => [p, f[(i + 1) % f.length]]), twice = (f) => sides(f).reduce((s, [a, b]) => s + a[0] * b[1] - a[1] * b[0], 0);
  const against = (f) => sides(twice(f) > 0 ? f : [...f].reverse()), one = against(first), two = against(second), inside = (f, other) => f.filter((p) => other.every(([a, b]) => turn(a, b, p) >= 0));
  const shared = [...inside(first, two), ...inside(second, one)], met = [];
  for (const [a, b] of one) for (const [c, d] of two) { const s = turn(a, b, c), t = turn(a, b, d); if (s * t < 0 && turn(c, d, a) * turn(c, d, b) < 0) { const k = s / (s - t); met.push([c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k]); } }
  if (!met.length) return 0;
  shared.push(...met);
  const size = Math.max(1, shared.length), x = shared.reduce((s, p) => s + p[0], 0) / size, y = shared.reduce((s, p) => s + p[1], 0) / size;
  shared.sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x));
  return Math.abs(twice(shared)) / 2;
}
` },
    { name: 'Cuts on the wrong side when a field goes with the clock', js: `
function disputedGround(first, second) {
  const twice = (f) => f.reduce((s, a, i) => { const b = f[(i + 1) % f.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
  const cutter = second;
  let rest = first;
  for (let j = 0; j < cutter.length; j++) {
    const [x, y] = cutter[j], [u, v] = cutter[(j + 1) % cutter.length], before = rest, where = rest.map(([p, q]) => (u - x) * (q - y) - (v - y) * (p - x));
    rest = [];
    before.forEach((c, i) => {
      const from = (i || before.length) - 1, s = where[from], t = where[i], o = before[from];
      if (s * t < 0) { const k = s / (s - t); rest.push([o[0] + (c[0] - o[0]) * k, o[1] + (c[1] - o[1]) * k]); }
      if (t >= 0) rest.push(c);
    });
  }
  return Math.abs(twice(rest)) / 2;
}
` },
    { name: 'Rounds each crossing to whole numbers', js: `
function disputedGround(first, second) {
  const twice = (f) => f.reduce((s, a, i) => { const b = f[(i + 1) % f.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
  const cutter = twice(second) > 0 ? second : [...second].reverse();
  let rest = first;
  for (let j = 0; j < cutter.length; j++) {
    const [x, y] = cutter[j], [u, v] = cutter[(j + 1) % cutter.length], before = rest, where = rest.map(([p, q]) => (u - x) * (q - y) - (v - y) * (p - x));
    rest = [];
    before.forEach((c, i) => {
      const from = (i || before.length) - 1, s = where[from], t = where[i], o = before[from];
      if (s * t < 0) { const k = s / (s - t); rest.push([o[0] + (c[0] - o[0]) * k, o[1] + (c[1] - o[1]) * k].map(Math.round)); }
      if (t >= 0) rest.push(c);
    });
  }
  return Math.abs(twice(rest)) / 2;
}
` },
    {
      name: 'Drops corners exactly on the cut',
      js: `
function disputedGround(first, second) {
  const twice = (f) => f.reduce((s, a, i) => { const b = f[(i + 1) % f.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
  const cutter = twice(second) > 0 ? second : [...second].reverse();
  let rest = first;
  for (let j = 0; j < cutter.length; j++) {
    const [x, y] = cutter[j], [u, v] = cutter[(j + 1) % cutter.length], before = rest, where = rest.map(([p, q]) => (u - x) * (q - y) - (v - y) * (p - x));
    rest = [];
    before.forEach((c, i) => {
      const from = (i || before.length) - 1, s = where[from], t = where[i], o = before[from];
      if (s * t < 0) { const k = s / (s - t); rest.push([o[0] + (c[0] - o[0]) * k, o[1] + (c[1] - o[1]) * k]); }
      if (t > 0) rest.push(c);
    });
  }
  return Math.abs(twice(rest)) / 2;
}
` },
  ],
  mistakes: [
    { title: 'Three kinds of corners', text: 'The shared ground has stones of the first field, stones of the second field, and crossings. It is easy to forget one kind, and with many shapes nobody notices.', wrong: 'Forgets the stones of the second field', shows: { first: [[0, 0], [8, 0], [8, 8], [0, 8]], second: [[5, 3], [12, 1], [12, 7]] } },
    { title: 'Nothing crosses, and still something is shared', text: 'If one field lies inside the other one, no side meets another. Then the answer is the area of the inner field, not 0.', wrong: 'Says 0 when no sides cross', shows: { first: [[0, 0], [9, 0], [9, 9], [0, 9]], second: [[2, 3], [6, 2], [5, 7]] } },
    { title: 'Left is only inside against the clock', text: 'The deeds may go around in either direction. Look at the sign of the area first, and turn the field round if it is negative. Otherwise every cut keeps the wrong part.', wrong: 'Cuts on the wrong side when a field goes with the clock', shows: { first: [[0, 0], [6, 0], [6, 5]], second: [[2, -1], [2, 4], [9, 4], [9, -1]] } },
    { title: 'Corners exactly on the line', text: 'A corner on the line of the cut stays, once. If you also make a crossing there, it appears twice. That does no harm to the area, but a program that keeps only what is strictly on the left loses it.', wrong: 'Drops corners exactly on the cut', shows: { first: [[0, 0], [6, 0], [6, 6], [0, 6]], second: [[0, 0], [6, 0], [3, 5]] } },
  ],
  questions: [
    { q: 'What if the fields may have dents?', a: 'If only the first one has dents, cutting with each side still gives the right area. Parts that fall asunder stay connected by lines without width. If both have dents, divide one of them into triangles, cut the other one with each triangle, and add up the areas.' },
    { q: 'How do you get the area that belongs to at least one of them?', a: 'Add both areas and subtract the shared one, because it was counted twice. In the same way you get the ground that is in the first deed only.' },
    { q: 'Could the answer be exact?', a: 'Yes, with fractions. Each crossing has a denominator of up to 800 million, and the area is a sum of such fractions, so the numbers get long. For a comparison with a tolerance, decimals are enough here.' },
    { q: 'Is there a way without sorting?', a: 'Yes. The stones are already in order around each field, so the lists of sides for the strips can be read off from the leftmost stone, and two sorted lists are merged in one pass. That makes O(n + m). Two pointers that walk along both borders do it as well.' },
    { q: 'What if a thousand fields come, and we want what all of them share?', a: 'Cut one after the other, and stop as soon as nothing is left. If there are very many sides, sort all of them by direction and keep the sides that still count in a queue. Then each side enters and leaves once.' },
  ],
  related: ['area-under-two-rectangles', 'area-of-a-polygon', 'points-in-a-shape-without-dents', 'put-one-shape-on-top-of-another', 'largest-circle-inside-a-field', 'do-two-segments-cross'],
}
