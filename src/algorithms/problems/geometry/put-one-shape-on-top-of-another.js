const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
// Above 0 when c lies to the left of the way from a to b
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
// The lower side of a shape from left to right
function lower(shape) {
  const side = []
  for (const p of [...shape].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    if (side.length && side[side.length - 1][0] === p[0]) continue
    while (side.length > 1 && turn(side[side.length - 2], side[side.length - 1], p) <= 0) side.pop()
    side.push(p)
  }
  return side
}
// The pieces of two lower sides behind each other, the one that falls most first. Each entry also says where its last piece comes from
function joined(a, b) {
  const rim = [[a[0][0] + b[0][0], a[0][1] + b[0][1]]], from = [null]
  for (let i = 0, j = 0; i + 1 < a.length || j + 1 < b.length;) {
    const first = j + 1 === b.length || (i + 1 < a.length && (a[i + 1][0] - a[i][0]) * (b[j + 1][1] - b[j][1]) > (a[i + 1][1] - a[i][1]) * (b[j + 1][0] - b[j][0]))
    if (first) i++; else j++
    rim.push([a[i][0] + b[j][0], a[i][1] + b[j][1]]); from.push(first ? [0, i] : [1, j])
  }
  return { rim, from }
}
const plus = (v) => v + 0 // no −0 in a picture
const flipped = (shape, s) => shape.map(([x, y]) => [plus(x), plus(s * y)])
const mirrored = (shape) => shape.map(([x, y]) => [plus(-x), plus(-y)])
// The lower rim (s = 1) or the upper one (s = −1), both as they really lie
const rimOf = (first, second, s) => { const got = joined(lower(flipped(first, s)), lower(flipped(mirrored(second), s))); return { rim: flipped(got.rim, s), from: got.from } }
const meets = (first, second, [x, y]) => [1, -1].every((s) => { const rim = flipped(rimOf(first, second, s).rim, s), q = [x, s * y]; return x >= rim[0][0] && x <= rim[rim.length - 1][0] && rim.every((p, i) => !i || turn(rim[i - 1], p, q) >= 0) })
const moved = (shape, [x, y]) => shape.map((p) => [p[0] + x, p[1] + y])
const ring = (from, n, look) => range(0, n).map((i) => [from + i, from + ((i + 1) % n), look])
// Both patches, the second one where the shift puts it
function foils(first, second, { lines = [], tone = {}, look = 'now', hit } = {}) {
  const n = first.length
  return { points: [...first, ...second], lines: [...ring(0, n, 'kept'), ...ring(n, second.length, look), ...lines], tone: { kept: range(0, n), [look]: range(n, n + second.length), ...tone }, ...(hit ? { shape: { of: range(0, n), tone: hit } } : {}) }
}
const FOILS = { type: 'plane', label: 'the two patches' }
const SUM = { type: 'plane', label: 'shifts at which they meet' }

// Against the clock and without dents: n corners, as round as whole numbers allow
function roundShape(n, far) {
  const s = Math.ceil(Math.sqrt(n / 1.8)) + 2, steps = [], common = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a) }
  for (let x = -s; x <= s; x++) for (let y = 0; y <= s; y++) if ((y > 0 || x > 0) && common(x, y) === 1) steps.push([x, y])
  const half = steps.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || a[0] - b[0]).slice(0, Math.ceil(n / 2)), all = [...half, ...half.map(([x, y]) => [-x, -y])].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  let x = 0, y = 0
  const way = all.map(([u, v]) => [(x += u), (y += v)]), low = [0, 1].map((k) => way.reduce((m, p) => Math.min(m, p[k]), 1e9)), high = [0, 1].map((k) => way.reduce((m, p) => Math.max(m, p[k]), -1e9))
  const grow = Math.max(1, Math.floor((2 * far) / Math.max(high[0] - low[0], high[1] - low[1])))
  return way.map((p) => p.map((v, k) => (v - low[k]) * grow - Math.floor(((high[k] - low[k]) * grow) / 2))).slice(0, Math.max(3, n))
}
function hull(points) {
  const up = lower(flipped(points, -1)).map(([x, y]) => [x, plus(-y)]).reverse(), down = lower(points), same = (a, b) => a[0] === b[0] && a[1] === b[1]
  return [...down, ...up].filter((p, i, all) => !same(p, all[(i + 1) % all.length]))
}
const turned = (r, shape) => { const k = r.int(0, shape.length - 1), out = [...shape.slice(k), ...shape.slice(0, k)]; return r.chance(0.5) ? out.reverse() : out }

export default {
  rank: 30029,
  title: 'Put one shape on top of another',
  known: ['Minkowski sum'],
  also: ['do two convex polygons intersect', 'collision of convex polygons', 'convex polygons after translation', 'configuration space'],
  level: 'very hard',
  sections: ['two-pointers', 'binary-search'],
  parts: { geometry: 'convex-hull-and-distances', 'two-pointers': 'side-by-side', 'binary-search': 'sorted-list' },
  tags: ['geometry', 'two pointers', 'binary search', 'sorting'],
  topics: ['convex-hull'],
  about: 'Two shapes with up to 50,000 corners, and 50,000 shifts: tell for each shift whether the shapes meet.',

  task: [
    'Two clear foils lie on a light table. Each has one dark patch without dents: `first` and `second` are the corners `[x, y]` of the two patches, in order around the patch, in either direction. A corner may also lie flat on a side.',
    'Now the second foil is moved, but never turned. Each entry `[dx, dy]` of `shifts` says how far it is moved to the right and up, always counted from where it lay at the beginning.',
    'Return for each shift whether the two patches then have at least one place in common. Touching at a side or at a single corner counts.',
  ],
  call: {
    name: 'patchesMeet',
    takes: {
      first: { type: 'int[][]', label: 'Corners of the first patch', min: -10000000, max: 10000000, least: 3, upTo: 50000, wide: 2, most: 5 },
      second: { type: 'int[][]', label: 'Corners of the second patch', min: -10000000, max: 10000000, least: 3, upTo: 50000, wide: 2, most: 5 },
      shifts: { type: 'int[][]', label: 'Shifts of the second foil', min: -20000000, max: 20000000, least: 1, upTo: 50000, wide: 2, most: 5 },
    },
    gives: 'bool[]',
    valid({ first, second, shifts }) {
      if ([first, second, shifts].some((list) => list.some((p) => p.length !== 2))) return 'Every corner and every shift needs exactly two numbers.'
      for (const shape of [first, second]) {
        const n = shape.length, at = (i) => shape[i % n]
        let left = false, right = false, swings = 0, last = 0, start = 0
        for (let i = 0; i < n; i++) {
          const [a, b, c] = [at(i), at(i + 1), at(i + 2)], t = turn(a, b, c), way = Math.sign(b[0] - a[0])
          if (t > 0) left = true; else if (t < 0) right = true
          else if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) <= 0) return 'The corners of a patch have to be different and go once around it.'
          if (way) { if (last && way !== last) swings++; last = way; start ||= way }
        }
        if (left && right) return 'A patch must not have a dent.'
        if (!left && !right) return 'The corners of a patch must not all lie on one line.'
        if (swings + (last !== start) > 2) return 'The corners of a patch must go around it only once.'
      }
    },
  },
  examples: [
    { in: { first: [[-3, -2], [1, -3], [3, 0], [-1, 2]], second: [[6, 1], [3, -1], [4, 4]], shifts: [[0, 0], [0, 1], [-1, -5], [-5, 0]] }, out: [false, true, false, true], why: 'Unmoved they are apart. One step up, the corners at (3, 0) touch. With [-1, -5] the second patch slides past below, and with [-5, 0] they overlap.' },
    { in: { first: [[0, 3], [10, 3], [10, 5], [0, 5]], second: [[4, 0], [6, 0], [6, 8], [4, 8]], shifts: [[0, 0], [6, 0], [7, 0]] }, out: [true, true, false], why: 'Two strips that lie across each other share their middle, though no corner of one is inside the other. After 6 steps they touch with a side, after 7 they are apart.' },
  ],
  limits: [
    { is: '3 to 50,000 corners for each patch', so: 'Comparing every side with every corner takes billions of steps, and that for a single shift.' },
    { is: '1 to 50,000 shifts', so: 'Even one walk around both patches for each shift is 5 billion steps. Something has to be prepared once.' },
    { is: 'Corners from -10,000,000 to 10,000,000, shifts from -20,000,000 to 20,000,000', so: 'The products in a test for left or right reach 1.6 quadrillion. They need 64 bits, and a double still holds them exactly.' },
  ],
  hints: [
    'The patches meet if a place a of the first and a place b of the second fall together: a = b + shift. Write that as an equation for the shift. Which shifts are possible at all?',
    'All differences a − b form a shape again, and it has no dents either. Then the question is only whether the point [dx, dy] lies in this shape.',
    'You need not form all differences. Look at the lower side of this new shape: its pieces are the pieces of the two lower sides, one of them mirrored. In which order do they follow each other?',
  ],
  asks: {
    views: { foils: FOILS },
    *steps({ first, second, shifts }) {
      yield { say: 'Two patches as they lie at the beginning. They are close, but they do not meet.', foils: foils(first, second) }
      for (const s of shifts.slice(1)) {
        const ok = meets(first, second, s), b = moved(second, s)
        yield { say: `Shift [${s.join(', ')}]: ${s[1] === 1 ? 'two corners fall together. That counts, so the answer is true.' : ok ? 'now they overlap. True.' : 'a narrow gap stays between them. False.'}`, foils: foils(first, b, { look: ok ? 'good' : 'bad', hit: ok ? 'good' : undefined }) }
      }
    },
  },
  hidden: [
    { name: 'Two triangles with a gap', in: { first: [[0, 0], [6, 1], [1, 5]], second: [[7, 7], [7, 3], [3, 7]], shifts: [[0, 0], [-1, -1], [-2, -2], [1, 0]] }, breaks: 'Looking only at the frames around both patches. These overlap from the beginning, and the patches meet only after the second step.', catches: ['Compares only the frames'] },
    { name: 'Side on side, corner on corner', in: { first: [[0, 0], [4, 0], [4, 4], [0, 4]], second: [[10, 0], [13, 0], [13, 3], [10, 3]], shifts: [[-6, 0], [-5, 0], [-6, 4], [-6, 5], [-13, -3], [-14, -3], [-10, 0]] }, breaks: 'Leaving out patches that only touch, with a whole side or with one corner.', catches: ['Leaves out touching'] },
    { name: 'One patch given the other way round', in: { first: [[2, 6], [7, 4], [6, 0], [1, 1]], second: [[11, 1], [14, 2], [12, 5]], shifts: [[0, 0], [-6, 0], [-9, 3], [-20, 0]] }, breaks: 'Expecting the corners against the clock. Here the first patch is given with the clock.', catches: ['Expects both against the clock'] },
    { name: 'One pointed end, seen from both sides', in: { first: [[0, 2], [9, 0], [9, 4]], second: [[20, 2], [29, 0], [29, 4]], shifts: [[-20, 0], [-28, 0], [-11, 0], [-30, 0], [-29, 3], [-10, 0]] }, breaks: 'Adding the two patches instead of taking differences. The second one has to be turned over first, and this triangle is not the same afterwards.', catches: ['Forgets to turn the second patch over', 'Moves the wrong way'] },
    { name: 'A small one inside a large one', in: { first: [[-9, -9], [12, -8], [10, 11], [-8, 9]], second: [[0, 0], [1, 0], [0, 1]], shifts: [[0, 0], [2, 3], [-8, 0], [30, 2]] }, breaks: 'Looking for sides that cross. Here the small patch lies in the middle, and no side meets another one.' },
    { name: 'Strips across each other', in: { first: [[-10, 0], [10, 0], [10, 1], [-10, 1]], second: [[0, -7], [1, -7], [1, 7], [0, 7]], shifts: [[0, 0], [5, 3], [-11, -6], [11, 0], [0, 9]] }, breaks: 'Looking for a corner of one patch inside the other. Two strips can cross with all corners outside.', catches: ['Looks only for corners inside'] },
    { name: 'Same directions, and flat corners', in: { first: [[0, 0], [2, 0], [4, 0], [6, 2], [6, 6], [3, 6], [0, 6], [0, 3]], second: [[9, 9], [13, 9], [13, 11], [13, 13], [11, 13], [9, 11]], shifts: [[-3, -3], [-13, -13], [-13, -14], [-4, -12], [-3, -11], [-3, -12]] }, breaks: 'Sides that point in the same direction in both patches, and corners that lie flat on a side. The order of the pieces must not get mixed up there.' },
    { name: 'One shift, both given with the clock', in: { first: [[0, 50000], [40000, 70000], [80000, 20000], [30000, 0]], second: [[210000, 10000], [190000, 0], [180000, 40000]], shifts: [[-150000, 10000]] }, breaks: 'Once more a fixed direction, and products beyond 32 bits. The patches clearly overlap after this one shift.', catches: ['Expects both against the clock', 'Products in 32 bits'] },
    { name: 'Just beyond 32 bits', in: { first: [[32000, 17000], [69000, 62000], [23000, 40000]], second: [[65000, 71000], [67000, 67000], [73000, 17000]], shifts: [[0, 0], [-60000, 20000], [30000, -50000], [-130000, 0]] }, breaks: 'Products that only just do not fit into 32 bits. Then left becomes right, and patches far apart seem to meet.', catches: ['Products in 32 bits'] },
    { name: 'The ends of the table', in: { first: [[-10000000, -10000000], [10000000, -9999999], [9999999, 10000000]], second: [[10000000, 10000000], [-10000000, 9999999], [-9999999, -10000000]], shifts: [[0, 0], [20000000, 20000000], [-20000000, 20000000], [19999999, -19999999], [1, 9000000]] }, breaks: 'Products in 32 bits. Here they go up to 800 trillion.', catches: ['Products in 32 bits'] },
    { name: 'Forty shifts, two rounded patches', size: 40, make: (r, n) => { const cloud = (x, y) => turned(r, hull(range(0, 30).map(() => { const w = r.int(0, 62831) / 10000; return [x + Math.round(90000 * Math.cos(w)), y + Math.round(50000 * Math.sin(w) + 30000 * Math.cos(w))] }))); return { first: cloud(0, 0), second: cloud(70000, -40000), shifts: r.list(n, () => [r.int(-260000, 130000), r.int(-120000, 200000)]) } }, breaks: 'Beginning with any corner when the sides of both patches are laid behind each other. They have to begin at the same end.', catches: ['Begins at the first corner of the list'] },
    { name: 'Largest size, all of them overlap', size: 50000, make: (r, n) => ({ first: roundShape(Math.max(3, n), 9000000), second: turned(r, roundShape(Math.max(3, n), 4000000)), shifts: r.list(n, () => [r.int(-2000000, 2000000), r.int(-2000000, 2000000)]) }), breaks: 'A walk around both patches for every shift. None of these ends early, as all shifts are good.', catches: ['a-side-between-them', 'every-side-of-the-new-shape'] },
    { name: 'Largest size, touching or just not', size: 50000, make: (r, n) => { const first = roundShape(Math.max(3, n), 8000000), second = turned(r, roundShape(Math.max(3, n), 7000000)), rims = [1, -1].map((s) => [s, rimOf(first, second, s).rim]); return { first, second, shifts: r.list(n, () => { const [s, rim] = r.pick(rims), [x, y] = r.pick(rim); return [x, y - (r.chance(0.5) ? s : 0)] }) } }, breaks: 'Any rounding, and leaving out the rim. Every shift lies exactly on the rim or one step beside it.', catches: ['Leaves out touching', 'a-side-between-them', 'every-side-of-the-new-shape'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Comparing each side with each corner. For a single shift that is already 10 billion steps.', catches: ['a-side-between-them', 'every-side-of-the-new-shape'] },
  ],
  random(r, n) {
    if (n) return { first: roundShape(Math.max(3, Math.min(50000, n)), 10000000), second: roundShape(Math.max(3, Math.min(50000, n)), 5000000), shifts: r.list(n, () => [r.int(-16000000, 16000000), r.int(-16000000, 16000000)]) }
    const shape = () => {
      for (;;) {
        const out = hull(range(0, r.int(3, 5)).map(() => [r.int(0, 7), r.int(0, 7)]))
        if (out.length < 3) continue
        if (out.length < 5 && r.chance(0.3)) { const k = r.int(0, out.length - 1), a = out[k], b = out[(k + 1) % out.length], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (Number.isInteger(x) && Number.isInteger(y)) out.splice(k + 1, 0, [x, y]) }
        return turned(r, out)
      }
    }
    return { first: shape(), second: shape(), shifts: r.list(r.int(1, 5), () => [r.int(-8, 8), r.int(-8, 8)]) }
  },
  worst: (n) => ({ first: roundShape(Math.max(3, n), 9000000), second: roundShape(Math.max(3, n), 4000000), shifts: range(0, n).map((i) => [(i * 7919) % 2000000, (i * 104729) % 2000000]) }),

  approaches: [
    {
      id: 'a-side-between-them',
      name: 'Look for a side that keeps them apart',
      time: 'O(q · (n + m)²)', space: 'O(n + m)', growth: false,
      cost: 'For each of the q shifts every side is compared with every corner. Two patches with 50,000 corners make 10 billion steps for one shift.',
      idea: [
        'Two shapes without dents are apart exactly when a straight line fits between them. And if there is such a line, then there is also one that runs along a side of one of the two.',
        'So draw the line through each side in turn. The sign of the cross product tells on which side of it a corner lies. If all corners of one patch have smaller values than all corners of the other one, this line keeps them apart.',
        'If no side of either patch does that, they meet. A corner exactly on the line has the value 0 and counts as touching.',
      ],
      right: 'Take the shortest way from one patch to the other. At one of its ends at least it stands on a whole side, or you can turn the line between them around a corner until it lies along a side. So whenever there is a gap, a side shows it. If they share a place, no line can have them on different sides.',
      use: 'For shapes with a few corners, as in games: boxes, arrows and triangles. There it is the usual way.',
      views: { foils: FOILS },
      *steps({ first, second, shifts }) {
        const n = first.length, answer = []
        for (const s of shifts) {
          const b = moved(second, s), both = [first, b]
          let gap = null
          for (const w of [0, 1]) for (let i = 0; i < both[w].length && !gap; i++) {
            const k = (i + both[w].length - 1) % both[w].length, here = both[w].map((c) => turn(both[w][k], both[w][i], c)), there = both[1 - w].map((c) => turn(both[w][k], both[w][i], c))
            if (Math.max(...here) < Math.min(...there) || Math.max(...there) < Math.min(...here)) gap = [w * n + k, w * n + i]
          }
          answer.push(!gap)
          const pic = foils(first, b, { look: gap ? 'bad' : 'good', hit: gap ? undefined : 'good' })
          if (gap) pic.lines = [...pic.lines.filter(([u, v]) => !(u === gap[0] && v === gap[1]) && !(u === gap[1] && v === gap[0])), [...gap, 'now']]
          yield { at: ['move', 'sides', ...(gap ? ['apart'] : []), 'answer'], say: gap ? `Shift [${s.join(', ')}]: the line through ${name(pic.points[gap[0]])} and ${name(pic.points[gap[1]])} has one patch on each side. So they are apart.`.replaceAll('-', '−') : `Shift [${s.join(', ')}]: none of the ${n + b.length} sides keeps them apart. So they meet.`.replaceAll('-', '−'), vars: { answer: [...answer] }, foils: pic }
        }
        yield { at: 'done', say: `The answer is [${answer.join(', ')}].`, vars: { answer: [...answer] }, foils: foils(first, second) }
        return answer
      },
      code: {
        python: `
def turn(a, b, c):                       # above 0 when c lies left of the way from a to b
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

def apart(one, other):                   # does a side of \`one\` lie between both?
    for i in range(len(one)):
        here = [turn(one[i - 1], one[i], c) for c in one]    #@ sides
        there = [turn(one[i - 1], one[i], c) for c in other]                       #@ sides
        if max(here) < min(there) or max(there) < min(here):
            return True                                      #@ apart
    return False

def patches_meet(first, second, shifts):
    answer = []
    for dx, dy in shifts:
        moved = [(x + dx, y + dy) for x, y in second]        #@ move
        answer.append(not apart(first, moved) and not apart(moved, first))         #@ answer
    return answer                                            #@ done
`,
        js: `
function turn(a, b, c) {                 // above 0 when c lies left of the way from a to b
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function apart(one, other) {             // does a side of \`one\` lie between both?
  for (let i = 0; i < one.length; i++) {
    const a = one[i], b = one[(i + 1) % one.length];
    let low = Infinity, high = -Infinity, min = Infinity, max = -Infinity;
    for (const c of one) {
      const t = turn(a, b, c);                               //@ sides
      low = Math.min(low, t);
      high = Math.max(high, t);
    }
    for (const c of other) {
      const t = turn(a, b, c);                               //@ sides
      min = Math.min(min, t);
      max = Math.max(max, t);
    }
    if (high < min || max < low) return true;                //@ apart
  }
  return false;
}

function patchesMeet(first, second, shifts) {
  const answer = [];
  for (const [dx, dy] of shifts) {
    const moved = second.map(([x, y]) => [x + dx, y + dy]);  //@ move
    answer.push(!apart(first, moved) && !apart(moved, first));                     //@ answer
  }
  return answer;                                             //@ done
}
`,
        java: `
class Solution {
  static boolean apart(long[][] one, long[][] other) {   // is a side of one in between?
    for (int i = 0; i < one.length; i++) {
      long[] a = one[i], b = one[(i + 1) % one.length], r = reach(a, b, one);      //@ sides
      long[] s = reach(a, b, other);                         //@ sides
      if (r[1] < s[0] || s[1] < r[0]) return true;           //@ apart
    }
    return false;
  }

  // The smallest and the largest value. Above 0 is left of the way from a to b
  static long[] reach(long[] a, long[] b, long[][] shape) {
    long low = Long.MAX_VALUE, high = Long.MIN_VALUE;
    for (long[] c : shape) {
      long t = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      low = Math.min(low, t);
      high = Math.max(high, t);
    }
    return new long[] {low, high};
  }

  static long[][] move(int[][] shape, int dx, int dy) {
    long[][] moved = new long[shape.length][];
    for (int i = 0; i < shape.length; i++) {
      moved[i] = new long[] {shape[i][0] + dx, shape[i][1] + dy};
    }
    return moved;
  }

  static boolean[] patchesMeet(int[][] first, int[][] second, int[][] shifts) {
    boolean[] answer = new boolean[shifts.length];
    long[][] fixed = move(first, 0, 0);
    for (int i = 0; i < shifts.length; i++) {
      long[][] moved = move(second, shifts[i][0], shifts[i][1]);                   //@ move
      answer[i] = !apart(fixed, moved) && !apart(moved, fixed);                    //@ answer
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

using Corner = vector<int>;
using Shape = vector<Corner>;

// The smallest and the largest value. Above 0 is left of the way from a to b
pair<long long, long long> reach(const Corner& a, const Corner& b, const Shape& s) {
  long long low = LLONG_MAX, high = LLONG_MIN, dx = b[0] - a[0], dy = b[1] - a[1];
  for (const auto& c : s) {
    long long t = dx * (c[1] - a[1]) - dy * (c[0] - a[0]);
    low = min(low, t);
    high = max(high, t);
  }
  return {low, high};
}

bool apart(const Shape& one, const Shape& other) {  // is a side of one in between?
  for (size_t i = 0; i < one.size(); i++) {
    const auto &a = one[i], &b = one[(i + 1) % one.size()];
    auto r = reach(a, b, one), s = reach(a, b, other);       //@ sides
    if (r.second < s.first || s.second < r.first) return true;                     //@ apart
  }
  return false;
}

vector<bool> patchesMeet(const Shape& first, const Shape& second, const Shape& shifts) {
  vector<bool> answer;
  for (const auto& shift : shifts) {
    Shape moved = second;
    for (auto& p : moved) p = {p[0] + shift[0], p[1] + shift[1]};                  //@ move
    answer.push_back(!apart(first, moved) && !apart(moved, first));                //@ answer
  }
  return answer;                                             //@ done
}
`,
      },
    },
    {
      id: 'every-side-of-the-new-shape',
      name: 'One new shape, and the shift as a point',
      time: 'O(n log n + m log m + q · (n + m))', space: 'O(n + m)', growth: false,
      cost: 'The new shape is built once. It has at most n + m sides, and for each shift all of them are looked at. 50,000 shifts and 100,000 sides make 5 billion steps.',
      idea: [
        'The patches meet if a place a of the first and a place b of the second fall together, so if a = b + shift. That means shift = a − b. Collect all differences a − b: they form a new shape, and the question is only whether the point [dx, dy] lies in it.',
        'A difference a − b is a sum of a and −b. So turn the second patch over, each corner (x, y) to (−x, −y), and add it to the first one.',
        'The lowest sum for a direction is the sum of the two lowest places. So walk along the lower sides of both from left to right, always going on with the piece that falls more steeply. Laid one behind the other, these pieces are the lower rim of the new shape. The upper rim comes the same way, if you turn everything upside down.',
        'A shift is good if it lies above or on every piece of the lower rim, and the same upside down.',
      ],
      right: 'For every direction the outermost sum is made of the outermost place of each patch. When the direction turns, one of these two places goes on along its side, so the rim of the new shape runs along the same side. Hence the rim has the sides of both patches, sorted by direction, and has no dents. Each patch is filled without gaps, and so is the set of their differences.',
      use: 'For shapes with a few hundred corners. This new shape is also what robots use to plan a way: the robot becomes a point, and everything else grows.',
      views: { foils: { type: 'plane', label: 'first patch, and the second one turned over' }, sum: SUM },
      *steps(input) { return yield* sumSteps(input, false) },
      code: {
        python: `
def lower_side(shape):                   # from left to right
    side = []
    for x, y in sorted(shape):                               #@ side
        if side and side[-1][0] == x:
            continue
        while len(side) > 1:
            (a, b), (c, d) = side[-2:]
            if (c - a) * (y - b) > (d - b) * (x - a):
                break
            side.pop()
        side.append((x, y))
    return side

def join(a, b):                          # the pieces of both, the steepest way down first
    i = j = 0
    rim = [(a[0][0] + b[0][0], a[0][1] + b[0][1])]           #@ start
    while i + 1 < len(a) or j + 1 < len(b):
        if i + 1 == len(a):
            j += 1
        elif j + 1 == len(b):
            i += 1
        elif ((a[i + 1][0] - a[i][0]) * (b[j + 1][1] - b[j][1])
              > (a[i + 1][1] - a[i][1]) * (b[j + 1][0] - b[j][0])):
            i += 1
        else:
            j += 1
        rim.append((a[i][0] + b[j][0], a[i][1] + b[j][1]))   #@ piece
    return rim

def above(rim, x, y):                    # above or on every piece
    if x < rim[0][0] or x > rim[-1][0]:
        return False
    for (a, b), (c, d) in zip(rim, rim[1:]):
        if (c - a) * (y - b) < (d - b) * (x - a):            #@ look
            return False
    return True

def patches_meet(first, second, shifts):
    rims = []
    for s in (1, -1):                    # as it lies, and upside down
        a = lower_side([(x, s * y) for x, y in first])       #@ side
        b = lower_side([(-x, -s * y) for x, y in second])    #@ side
        rims.append(join(a, b))
    low, high = rims
    return [above(low, x, y) and above(high, x, -y) for x, y in shifts]            #@ look done
`,
        js: `
function lowerSide(shape) {              // from left to right
  const side = [];
  shape.sort((p, q) => p[0] - q[0] || p[1] - q[1]);          //@ side
  for (const [x, y] of shape) {
    if (side.length && side.at(-1)[0] === x) continue;
    while (side.length > 1) {
      const [a, b] = side.at(-2), [c, d] = side.at(-1);
      if ((c - a) * (y - b) > (d - b) * (x - a)) break;
      side.pop();
    }
    side.push([x, y]);
  }
  return side;
}

function join(a, b) {                    // the pieces of both, the steepest way down first
  let i = 0, j = 0;
  const rim = [[a[0][0] + b[0][0], a[0][1] + b[0][1]]];      //@ start
  while (i + 1 < a.length || j + 1 < b.length) {
    const [p, q] = a.slice(i, i + 2), [r, s] = b.slice(j, j + 2);
    if (!q) j++;
    else if (!s) i++;
    else if ((q[0] - p[0]) * (s[1] - r[1]) > (q[1] - p[1]) * (s[0] - r[0])) i++;
    else j++;
    rim.push([a[i][0] + b[j][0], a[i][1] + b[j][1]]);        //@ piece
  }
  return rim;
}

function above(rim, x, y) {              // above or on every piece
  if (x < rim[0][0] || x > rim.at(-1)[0]) return false;
  for (let k = 1; k < rim.length; k++) {
    const [a, b] = rim[k - 1], [c, d] = rim[k];
    if ((c - a) * (y - b) < (d - b) * (x - a)) return false;                       //@ look
  }
  return true;
}

function patchesMeet(first, second, shifts) {
  const [low, high] = [1, -1].map((s) => {                   // as it lies, and upside down
    const a = lowerSide(first.map(([x, y]) => [x, s * y]));  //@ side
    const b = lowerSide(second.map(([x, y]) => [-x, -s * y]));                     //@ side
    return join(a, b);
  });
  return shifts.map(([x, y]) => above(low, x, y) && above(high, x, -y));           //@ look done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[][] lowerSide(int[][] shape, int sx, int sy) {   // from left to right
    long[][] p = new long[shape.length][], side = new long[shape.length][];
    for (int i = 0; i < p.length; i++) {
      p[i] = new long[] {sx * shape[i][0], sy * shape[i][1]};
    }
    Arrays.sort(p, (a, b) -> Long.signum(a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]));
    int k = 0;
    for (long[] q : p) {                                     //@ side
      if (k > 0 && side[k - 1][0] == q[0]) continue;
      while (k > 1 && cross(side[k - 2], side[k - 1], side[k - 2], q) <= 0) k--;
      side[k++] = q;
    }
    return Arrays.copyOf(side, k);
  }

  static long cross(long[] a, long[] b, long[] c, long[] d) {  // a to b against c to d
    return (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  }

  static long[][] join(long[][] a, long[][] b) {   // the steepest way down first
    int i = 0, j = 0, n = a.length + b.length - 1;
    long[][] rim = new long[n][];
    rim[0] = new long[] {a[0][0] + b[0][0], a[0][1] + b[0][1]};                    //@ start
    for (int k = 1; k < n; k++) {
      if (i + 1 == a.length) j++;
      else if (j + 1 == b.length || cross(a[i], a[i + 1], b[j], b[j + 1]) > 0) i++;
      else j++;
      rim[k] = new long[] {a[i][0] + b[j][0], a[i][1] + b[j][1]};                  //@ piece
    }
    return rim;
  }

  static boolean above(long[][] rim, int x, int y) {   // above or on every piece
    if (x < rim[0][0] || x > rim[rim.length - 1][0]) return false;
    long[] p = {x, y};
    for (int k = 1; k < rim.length; k++) {
      if (cross(rim[k - 1], rim[k], rim[k - 1], p) < 0) return false;              //@ look
    }
    return true;
  }

  static boolean[] patchesMeet(int[][] first, int[][] second, int[][] shifts) {
    long[][] low = join(lowerSide(first, 1, 1), lowerSide(second, -1, -1));        //@ side
    long[][] high = join(lowerSide(first, 1, -1), lowerSide(second, -1, 1));       //@ side
    boolean[] answer = new boolean[shifts.length];
    for (int i = 0; i < shifts.length; i++) {
      int x = shifts[i][0], y = shifts[i][1];
      answer[i] = above(low, x, y) && above(high, x, -y);    //@ look
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Point = pair<long long, long long>;
using Shape = vector<vector<int>>;

long long cross(Point a, Point b, Point c, Point d) {        // a to b against c to d
  return (b.first - a.first) * (d.second - c.second)
       - (b.second - a.second) * (d.first - c.first);
}

vector<Point> lowerSide(const Shape& shape, int sx, int sy) {
  vector<Point> p, side;
  for (const auto& q : shape) p.push_back({sx * q[0], sy * q[1]});
  sort(p.begin(), p.end());                                  // from left to right
  for (Point q : p) {                                        //@ side
    if (!side.empty() && side.back().first == q.first) continue;
    while (side.size() > 1 && cross(side.end()[-2], side.back(), side.end()[-2], q) <= 0) {
      side.pop_back();
    }
    side.push_back(q);
  }
  return side;
}

vector<Point> join(const vector<Point>& a, const vector<Point>& b) {
  size_t i = 0, j = 0;                   // the pieces of both, the steepest way down first
  vector<Point> rim = {{a[0].first + b[0].first, a[0].second + b[0].second}};      //@ start
  while (i + 1 < a.size() || j + 1 < b.size()) {
    if (i + 1 == a.size()) j++;
    else if (j + 1 == b.size() || cross(a[i], a[i + 1], b[j], b[j + 1]) > 0) i++;
    else j++;
    rim.push_back({a[i].first + b[j].first, a[i].second + b[j].second});           //@ piece
  }
  return rim;
}

bool above(const vector<Point>& rim, long long x, long long y) {   // or on every piece
  if (x < rim[0].first || x > rim.back().first) return false;
  for (size_t k = 1; k < rim.size(); k++) {
    if (cross(rim[k - 1], rim[k], rim[k - 1], {x, y}) < 0) return false;           //@ look
  }
  return true;
}

vector<bool> patchesMeet(const Shape& first, const Shape& second, const Shape& shifts) {
  auto low = join(lowerSide(first, 1, 1), lowerSide(second, -1, -1));              //@ side
  auto high = join(lowerSide(first, 1, -1), lowerSide(second, -1, 1));             //@ side
  vector<bool> answer;
  for (const auto& s : shifts) {
    answer.push_back(above(low, s[0], s[1]) && above(high, s[0], -s[1]));          //@ look
  }
  return answer;                                             //@ done
}
`,
      },
    },
    {
      id: 'halve-the-rim',
      name: 'One new shape, and halving along its rim',
      time: 'O((n + m + q) · log (n + m))', space: 'O(n + m)', growth: false,
      cost: 'Building the new shape takes two sorts. For each shift the piece of the rim above and the one below it are found by halving, with about 17 looks each.',
      idea: [
        'Build the new shape of all differences once, with its lower and its upper rim, as in the way before.',
        'Both rims run from left to right, so their corners are sorted by x. Only the piece whose x range holds dx can lie directly below the point [dx, dy]. Halving finds it.',
        'One cross product tells whether the point lies above or on this piece. The same with the upper rim, upside down. If dx lies left or right of the whole rim, the patches cannot meet.',
      ],
      right: 'The rim has no dents, so straight below the point there is exactly one piece of the lower rim, or a corner where two pieces meet. If the point is above this piece, it is above the whole lower rim at its place. The same holds for the upper rim. A point between both lies in the new shape, and that means the patches meet.',
      use: 'When two shapes are compared for many positions: nesting parts on a sheet of metal, or asking how far a shape can slide.',
      views: { foils: { type: 'plane', label: 'first patch, and the second one turned over' }, sum: SUM },
      *steps(input) { return yield* sumSteps(input, true) },
      code: {
        python: `
from bisect import bisect_left

def lower_side(shape):                   # from left to right
    side = []
    for x, y in sorted(shape):                               #@ side
        if side and side[-1][0] == x:
            continue
        while len(side) > 1:
            (a, b), (c, d) = side[-2:]
            if (c - a) * (y - b) > (d - b) * (x - a):
                break
            side.pop()
        side.append((x, y))
    return side

def join(a, b):                          # the pieces of both, the steepest way down first
    i = j = 0
    rim = [(a[0][0] + b[0][0], a[0][1] + b[0][1])]           #@ start
    while i + 1 < len(a) or j + 1 < len(b):
        if i + 1 == len(a):
            j += 1
        elif j + 1 == len(b):
            i += 1
        elif ((a[i + 1][0] - a[i][0]) * (b[j + 1][1] - b[j][1])
              > (a[i + 1][1] - a[i][1]) * (b[j + 1][0] - b[j][0])):
            i += 1
        else:
            j += 1
        rim.append((a[i][0] + b[j][0], a[i][1] + b[j][1]))   #@ piece
    return rim

def above(rim, x, y):                    # above or on the rim
    if x < rim[0][0] or x > rim[-1][0]:
        return False                                         #@ beside
    k = max(1, bisect_left(rim, (x,)))   # the first corner that is not left of x     #@ halve
    (a, b), (c, d) = rim[k - 1], rim[k]                      #@ halve
    return (c - a) * (y - b) >= (d - b) * (x - a)            #@ halve

def patches_meet(first, second, shifts):
    rims = []
    for s in (1, -1):                    # as it lies, and upside down
        a = lower_side([(x, s * y) for x, y in first])       #@ side
        b = lower_side([(-x, -s * y) for x, y in second])    #@ side
        rims.append(join(a, b))
    low, high = rims
    return [above(low, x, y) and above(high, x, -y) for x, y in shifts]            #@ look done
`,
        js: `
function lowerSide(shape) {              // from left to right
  const side = [];
  shape.sort((p, q) => p[0] - q[0] || p[1] - q[1]);          //@ side
  for (const [x, y] of shape) {
    if (side.length && side.at(-1)[0] === x) continue;
    while (side.length > 1) {
      const [a, b] = side.at(-2), [c, d] = side.at(-1);
      if ((c - a) * (y - b) > (d - b) * (x - a)) break;
      side.pop();
    }
    side.push([x, y]);
  }
  return side;
}

function join(a, b) {                    // the pieces of both, the steepest way down first
  let i = 0, j = 0;
  const rim = [[a[0][0] + b[0][0], a[0][1] + b[0][1]]];      //@ start
  while (i + 1 < a.length || j + 1 < b.length) {
    const [p, q] = a.slice(i, i + 2), [r, s] = b.slice(j, j + 2);
    if (!q) j++;
    else if (!s) i++;
    else if ((q[0] - p[0]) * (s[1] - r[1]) > (q[1] - p[1]) * (s[0] - r[0])) i++;
    else j++;
    rim.push([a[i][0] + b[j][0], a[i][1] + b[j][1]]);        //@ piece
  }
  return rim;
}

function above(rim, x, y) {              // above or on the rim
  if (x < rim[0][0] || x > rim.at(-1)[0]) return false;      //@ beside
  let k = 1, high = rim.length - 1;      // the first corner that is not left of x
  while (k < high) {
    const mid = (k + high) >> 1;                             //@ halve
    if (rim[mid][0] < x) k = mid + 1;                        //@ halve
    else high = mid;                                         //@ halve
  }
  const [a, b] = rim[k - 1], [c, d] = rim[k];
  return (c - a) * (y - b) >= (d - b) * (x - a);             //@ halve
}

function patchesMeet(first, second, shifts) {
  const [low, high] = [1, -1].map((s) => {                   // as it lies, and upside down
    const a = lowerSide(first.map(([x, y]) => [x, s * y]));  //@ side
    const b = lowerSide(second.map(([x, y]) => [-x, -s * y]));                     //@ side
    return join(a, b);
  });
  return shifts.map(([x, y]) => above(low, x, y) && above(high, x, -y));           //@ look done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[][] lowerSide(int[][] shape, int sx, int sy) {   // from left to right
    long[][] p = new long[shape.length][], side = new long[shape.length][];
    for (int i = 0; i < p.length; i++) {
      p[i] = new long[] {sx * shape[i][0], sy * shape[i][1]};
    }
    Arrays.sort(p, (a, b) -> Long.signum(a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]));
    int k = 0;
    for (long[] q : p) {                                     //@ side
      if (k > 0 && side[k - 1][0] == q[0]) continue;
      while (k > 1 && cross(side[k - 2], side[k - 1], side[k - 2], q) <= 0) k--;
      side[k++] = q;
    }
    return Arrays.copyOf(side, k);
  }

  static long cross(long[] a, long[] b, long[] c, long[] d) {  // a to b against c to d
    return (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  }

  static long[][] join(long[][] a, long[][] b) {   // the steepest way down first
    int i = 0, j = 0, n = a.length + b.length - 1;
    long[][] rim = new long[n][];
    rim[0] = new long[] {a[0][0] + b[0][0], a[0][1] + b[0][1]};                    //@ start
    for (int k = 1; k < n; k++) {
      if (i + 1 == a.length) j++;
      else if (j + 1 == b.length || cross(a[i], a[i + 1], b[j], b[j + 1]) > 0) i++;
      else j++;
      rim[k] = new long[] {a[i][0] + b[j][0], a[i][1] + b[j][1]};                  //@ piece
    }
    return rim;
  }

  static boolean above(long[][] rim, int x, int y) {   // above or on the rim
    if (x < rim[0][0] || x > rim[rim.length - 1][0]) return false;                 //@ beside
    int k = 1, high = rim.length - 1;    // the first corner that is not left of x
    while (k < high) {
      int mid = (k + high) / 2;                              //@ halve
      if (rim[mid][0] < x) k = mid + 1;                      //@ halve
      else high = mid;                                       //@ halve
    }
    return cross(rim[k - 1], rim[k], rim[k - 1], new long[] {x, y}) >= 0;          //@ halve
  }

  static boolean[] patchesMeet(int[][] first, int[][] second, int[][] shifts) {
    long[][] low = join(lowerSide(first, 1, 1), lowerSide(second, -1, -1));        //@ side
    long[][] high = join(lowerSide(first, 1, -1), lowerSide(second, -1, 1));       //@ side
    boolean[] answer = new boolean[shifts.length];
    for (int i = 0; i < shifts.length; i++) {
      int x = shifts[i][0], y = shifts[i][1];
      answer[i] = above(low, x, y) && above(high, x, -y);    //@ look
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

using Point = pair<long long, long long>;
using Shape = vector<vector<int>>;

long long cross(Point a, Point b, Point c, Point d) {        // a to b against c to d
  return (b.first - a.first) * (d.second - c.second)
       - (b.second - a.second) * (d.first - c.first);
}

vector<Point> lowerSide(const Shape& shape, int sx, int sy) {
  vector<Point> p, side;
  for (const auto& q : shape) p.push_back({sx * q[0], sy * q[1]});
  sort(p.begin(), p.end());                                  // from left to right
  for (Point q : p) {                                        //@ side
    if (!side.empty() && side.back().first == q.first) continue;
    while (side.size() > 1 && cross(side.end()[-2], side.back(), side.end()[-2], q) <= 0) {
      side.pop_back();
    }
    side.push_back(q);
  }
  return side;
}

vector<Point> join(const vector<Point>& a, const vector<Point>& b) {
  size_t i = 0, j = 0;                   // the pieces of both, the steepest way down first
  vector<Point> rim = {{a[0].first + b[0].first, a[0].second + b[0].second}};      //@ start
  while (i + 1 < a.size() || j + 1 < b.size()) {
    if (i + 1 == a.size()) j++;
    else if (j + 1 == b.size() || cross(a[i], a[i + 1], b[j], b[j + 1]) > 0) i++;
    else j++;
    rim.push_back({a[i].first + b[j].first, a[i].second + b[j].second});           //@ piece
  }
  return rim;
}

bool above(const vector<Point>& rim, long long x, long long y) {   // or on the rim
  if (x < rim[0].first || x > rim.back().first) return false;                      //@ beside
  Point least = {x, LLONG_MIN};          // the first corner that is not left of x
  int k = max<int>(1, lower_bound(rim.begin(), rim.end(), least) - rim.begin());   //@ halve
  return cross(rim[k - 1], rim[k], rim[k - 1], {x, y}) >= 0;                       //@ halve
}

vector<bool> patchesMeet(const Shape& first, const Shape& second, const Shape& shifts) {
  auto low = join(lowerSide(first, 1, 1), lowerSide(second, -1, -1));              //@ side
  auto high = join(lowerSide(first, 1, -1), lowerSide(second, -1, 1));             //@ side
  vector<bool> answer;
  for (const auto& s : shifts) {
    answer.push_back(above(low, s[0], s[1]) && above(high, s[0], -s[1]));          //@ look
  }
  return answer;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only the frames',
      js: `
function patchesMeet(first, second, shifts) {
  const frame = (s) => [0, 1].map((k) => [s.reduce((m, p) => Math.min(m, p[k]), Infinity), s.reduce((m, p) => Math.max(m, p[k]), -Infinity)]);
  const a = frame(first), b = frame(second);
  return shifts.map((s) => [0, 1].every((k) => a[k][0] <= b[k][1] + s[k] && b[k][0] + s[k] <= a[k][1]));
}
`,
    },
    {
      name: 'Forgets to turn the second patch over',
      js: `
function patchesMeet(first, second, shifts) {
  return shifts.map((s) => inSum(first, second, s));
}
${''}function inSum(a, b, [x, y]) {
  if (a.length * b.length > 1e6) return true;
  const all = a.flatMap((p) => b.map((q) => [p[0] + q[0], p[1] + q[1]])), turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const half = (s) => { const o = []; for (const p of all.map((p) => [p[0], s * p[1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1])) { if (o.length && o.at(-1)[0] === p[0]) continue; while (o.length > 1 && turn(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p); } return o; };
  return [1, -1].every((s) => { const h = half(s); return x >= h[0][0] && x <= h.at(-1)[0] && h.every((p, i) => !i || turn(h[i - 1], p, [x, s * y]) >= 0); });
}
`,
    },
    {
      name: 'Moves the wrong way',
      js: `
function patchesMeet(first, second, shifts) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const apart = (one, other) => one.some((a, i) => { const b = one[(i + 1) % one.length], h = one.map((c) => turn(a, b, c)), t = other.map((c) => turn(a, b, c)); return Math.max(...h) < Math.min(...t) || Math.max(...t) < Math.min(...h); });
  return shifts.map(([dx, dy]) => { const m = second.map(([x, y]) => [x - dx, y - dy]); return !apart(first, m) && !apart(m, first); });
}
`,
    },
    {
      name: 'Leaves out touching',
      js: `
function patchesMeet(first, second, shifts) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const lower = (shape) => { const o = []; for (const p of shape.sort((p, q) => p[0] - q[0] || p[1] - q[1])) { if (o.length && o.at(-1)[0] === p[0]) continue; while (o.length > 1 && turn(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p); } return o; };
  const rims = [1, -1].map((s) => {
    const a = lower(first.map(([x, y]) => [x, s * y])), b = lower(second.map(([x, y]) => [-x, -s * y])), rim = [[a[0][0] + b[0][0], a[0][1] + b[0][1]]];
    for (let i = 0, j = 0; i + 1 < a.length || j + 1 < b.length;) { if (i + 1 === a.length) j++; else if (j + 1 === b.length || (a[i + 1][0] - a[i][0]) * (b[j + 1][1] - b[j][1]) > (a[i + 1][1] - a[i][1]) * (b[j + 1][0] - b[j][0])) i++; else j++; rim.push([a[i][0] + b[j][0], a[i][1] + b[j][1]]); }
    return rim;
  });
  return shifts.map(([x, y]) => rims.every((rim, t) => {
    if (x <= rim[0][0] || x >= rim.at(-1)[0]) return false;
    let k = 1, high = rim.length - 1;
    while (k < high) { const mid = (k + high) >> 1; if (rim[mid][0] < x) k = mid + 1; else high = mid; }
    return turn(rim[k - 1], rim[k], [x, t ? -y : y]) > 0;
  }));
}
`,
    },
    {
      name: 'Looks only for corners inside',
      js: `
function patchesMeet(first, second, shifts) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const holds = (shape, p) => { let l = false, r = false; for (let i = 0; i < shape.length; i++) { const t = turn(shape[i], shape[(i + 1) % shape.length], p); if (t > 0) l = true; if (t < 0) r = true; if (l && r) return false; } return true; };
  return shifts.map(([dx, dy]) => { const m = second.map(([x, y]) => [x + dx, y + dy]); return m.some((p) => holds(first, p)) || first.some((p) => holds(m, p)); });
}
`,
    },
    {
      name: 'Expects both against the clock',
      js: `
function patchesMeet(first, second, shifts) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const apart = (one, other) => one.some((a, i) => other.every((c) => turn(a, one[(i + 1) % one.length], c) < 0));
  return shifts.map(([dx, dy]) => { const m = second.map(([x, y]) => [x + dx, y + dy]); return !apart(first, m) && !apart(m, first); });
}
`,
    },
    {
      name: 'Begins at the first corner of the list',
      js: `
function patchesMeet(first, second, shifts) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const left = (s) => { let t = 0; for (let i = 1; i + 1 < s.length; i++) t += turn(s[0], s[i], s[i + 1]); return t > 0 ? s : [...s].reverse(); };
  const a = left(first), b = left(second.map(([x, y]) => [-x, -y])), n = a.length, m = b.length, sum = [];
  for (let i = 0, j = 0; i < n || j < m;) {
    sum.push([a[i % n][0] + b[j % m][0], a[i % n][1] + b[j % m][1]]);
    const c = (a[(i + 1) % n][0] - a[i % n][0]) * (b[(j + 1) % m][1] - b[j % m][1]) - (a[(i + 1) % n][1] - a[i % n][1]) * (b[(j + 1) % m][0] - b[j % m][0]);
    if (j === m || (i < n && c >= 0)) i++; else j++;
  }
  return shifts.map((s) => sum.every((p, i) => turn(p, sum[(i + 1) % sum.length], s) >= 0));
}
`,
    },
    {
      name: 'Products in 32 bits',
      js: `
function patchesMeet(first, second, shifts) {
  const turn = (a, b, c) => (Math.imul(b[0] - a[0], c[1] - a[1]) - Math.imul(b[1] - a[1], c[0] - a[0])) | 0;
  const apart = (one, other) => one.some((a, i) => { const b = one[(i + 1) % one.length], h = one.map((c) => turn(a, b, c)), t = other.map((c) => turn(a, b, c)); return Math.max(...h) < Math.min(...t) || Math.max(...t) < Math.min(...h); });
  return shifts.map(([dx, dy]) => { const m = second.map(([x, y]) => [x + dx, y + dy]); return !apart(first, m) && !apart(m, first); });
}
`,
    },
  ],
  mistakes: [
    { title: 'The second patch has to be turned over', text: 'The new shape holds the differences a − b, not the sums a + b. Each corner of the second patch goes in with both signs changed. With a patch that looks the same after half a turn you would not even notice the mistake.', wrong: 'Forgets to turn the second patch over', shows: { first: [[0, 2], [9, 0], [9, 4]], second: [[20, 2], [29, 0], [29, 4]], shifts: [[-20, 0], [-11, 0]] } },
    { title: 'No corner inside, and they still overlap', text: 'Two long patches can lie across each other like a plus sign. Then each corner is outside the other patch. Whoever only tests corners also has to test whether sides cross.', wrong: 'Looks only for corners inside', shows: { first: [[-10, 0], [10, 0], [10, 1], [-10, 1]], second: [[0, -7], [1, -7], [1, 7], [0, 7]], shifts: [[0, 0], [5, 3]] } },
    { title: 'Both walks begin at the same end', text: 'The sides are only sorted by direction if both walks begin at a corner that is outermost in the same direction, for example farthest to the left. From any other corner the pieces come in a wrong order, and the rim gets dents.' },
    { title: 'The rim belongs to the shape', text: 'A shift exactly on the rim means that the patches touch. So it has to be “above or on” for both rims, and dx may be equal to the x at both ends.', wrong: 'Leaves out touching', shows: { first: [[0, 0], [4, 0], [4, 4], [0, 4]], second: [[10, 0], [13, 0], [13, 3], [10, 3]], shifts: [[-6, 0], [-5, 0]] } },
  ],
  questions: [
    { q: 'How would you get the distance between the patches?', a: 'It is the distance of the point [dx, dy] from the new shape. So look for the nearest piece of its rim. For a point outside, this distance first falls and then rises along the rim, and halving finds the lowest place, with some care at flat pieces.' },
    { q: 'What if a patch has dents?', a: 'Then cut it into parts without dents and test every pair of parts. The set of differences is still right, but its rim is no longer made of sorted sides, and with two patches full of dents it can get very large.' },
    { q: 'What if the second patch may also be turned?', a: 'Then the new shape is a different one for each angle. For a few angles you build it anew each time. For all angles at once the set of good positions has three dimensions, and its border is curved.' },
    { q: 'Why is it enough to look at corners and sides?', a: 'In one direction the outermost place of a shape without dents is a corner, or a whole side if the direction stands at a right angle to it. So only these can come to lie on the rim of the new shape.' },
  ],
  related: ['do-two-rectangles-overlap', 'points-in-a-shape-without-dents', 'smallest-fence-around-points', 'can-a-line-separate-two-colours', 'largest-triangle-among-the-points'],
}

// The steps of both ways with the new shape. `halve` looks only at the piece below and above the point
function* sumSteps({ first, second, shifts }, halve) {
  const n = first.length, over = mirrored(second), low = rimOf(first, second, 1), high = rimOf(first, second, -1), answer = []
  const half = [lower(first), lower(over)], top = [-1, 1].map(() => null)
  top[0] = flipped(lower(flipped(first, -1)), -1); top[1] = flipped(lower(flipped(over, -1)), -1)
  const at = (w, p) => { const list = w ? over : first, k = list.findIndex((q) => q[0] === p[0] && q[1] === p[1]); return w * n + k }
  // Draws both patches with one piece of a side lit
  const both = (sides, piece) => {
    const lit = [], lines = []
    sides.forEach((side, w) => side.forEach((p, i) => { lit.push(at(w, p)); if (i) lines.push([at(w, side[i - 1]), at(w, p), piece && piece[0] === w && piece[1] === i ? 'now' : 'pair']) }))
    const key = (a, b) => [a, b].sort((u, v) => u - v).join(), taken = new Set(lines.map(([a, b]) => key(a, b)))
    return { points: [...first, ...over], lines: [...[...ring(0, n, 'kept'), ...ring(n, over.length, 'kept')].filter(([a, b]) => !taken.has(key(a, b))), ...lines], tone: { kept: range(0, n + over.length).filter((i) => !lit.includes(i)), pair: lit } }
  }
  const chain = (rim, upTo, from, look) => range(1, upTo).map((i) => [from + i - 1, from + i, look])
  yield { at: 'side', say: 'Turn the second patch over: each (x, y) becomes (−x, −y). The lower sides of both are lit.', vars: {}, foils: both(half), sum: { points: [], lines: [] } }
  for (const [which, { rim, from }, sides] of [['lower', low, half], ['upper', high, top]]) {
    const before = which === 'upper' ? low.rim : [], b = before.length
    for (let i = 0; i < rim.length; i++) {
      const w = from[i] && from[i][0], piece = from[i] && sides[w], step = piece && [piece[from[i][1]][0] - piece[from[i][1] - 1][0], piece[from[i][1]][1] - piece[from[i][1] - 1][1]]
      yield { at: i ? 'piece' : 'start', say: i ? `The next piece of the ${which} rim comes from the ${w ? 'second' : 'first'} patch: ${step[0]} to the right, ${step[1] < 0 ? `${-step[1]} down` : `${step[1]} up`}. It ends at ${name(rim[i])}.` : `The ${which} rim begins at the sum of the two leftmost corners, ${name(sides[0][0])} + ${name(sides[1][0])} = ${name(rim[0])}.`, vars: {}, foils: both(sides, from[i]), sum: { points: [...before, ...rim.slice(0, i + 1)], lines: [...chain(before, b, 0, 'kept'), ...chain(rim, i, b, 'pair'), ...(i ? [[b + i - 1, b + i, 'now']] : [])], tone: { kept: range(0, b), now: [b + i] } } }
    }
  }
  const upper = high.rim, whole = [...low.rim, ...upper.slice(1, -1).reverse()], size = whole.length, line = (k, a, b, look) => [a, b, look]
  for (const s of shifts) {
    const ok = meets(first, second, s), [x, y] = s, beside = x < low.rim[0][0] || x > low.rim[low.rim.length - 1][0], lines = ring(0, size, 'kept')
    const find = (rim) => Math.max(1, rim.findIndex((p) => p[0] >= x)), k = find(low.rim), u = find(upper), index = (p) => whole.findIndex((q) => q[0] === p[0] && q[1] === p[1])
    const underLow = !beside && turn(low.rim[k - 1], low.rim[k], s) < 0, overHigh = !beside && turn(upper[u - 1], upper[u], s) > 0
    const mark = (p, q, look) => { const a = index(p), b = index(q), t = lines.findIndex(([c, d]) => (c === a && d === b) || (c === b && d === a)); if (t >= 0) lines[t] = [lines[t][0], lines[t][1], look] }
    if (!beside) { mark(low.rim[k - 1], low.rim[k], underLow ? 'bad' : 'good'); if (!underLow) mark(upper[u - 1], upper[u], overHigh ? 'bad' : 'good') }
    answer.push(ok)
    const where = beside ? `${x} lies beside the whole shape` : underLow ? 'the point lies below the lower rim' : overHigh ? 'the point lies above the upper rim' : `the point lies ${turn(low.rim[k - 1], low.rim[k], s) === 0 || turn(upper[u - 1], upper[u], s) === 0 ? 'on the rim' : 'between both rims'}`
    yield { at: ['look', ...(halve ? [beside ? 'beside' : 'halve'] : [])], say: `Shift [${s.join(', ')}]: ${where}. So the patches ${ok ? 'meet' : 'are apart'}.`.replaceAll('-', '−'), vars: {}, foils: foils(first, moved(second, s), { look: ok ? 'good' : 'bad' }), sum: { points: [...whole, s], lines, tone: { kept: range(0, size), [ok ? 'good' : 'bad']: [size] }, ...(ok ? { shape: { of: range(0, size), tone: 'good' } } : {}) } }
  }
  yield { at: 'done', say: `The answer is [${answer.join(', ')}].`, vars: {}, foils: foils(first, second), sum: { points: [...whole, ...shifts], lines: ring(0, size, 'kept'), tone: { kept: range(0, size), good: shifts.flatMap((_, i) => (answer[i] ? [size + i] : [])), bad: shifts.flatMap((_, i) => (answer[i] ? [] : [size + i])) } } }
  return answer
}
