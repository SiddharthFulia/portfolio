const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const ahead = (a, b, p) => (b[0] - a[0]) * (p[0] - a[0]) + (b[1] - a[1]) * (p[1] - a[1])
const name = (p) => `(${p[0]}, ${p[1]})`
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const before = (p, q) => p[0] - q[0] || p[1] - q[1]
// The cake from above: first the berries, then the nuts. A cut through two of them goes on over whole places, as far as the cake reaches.
function cake(berries, nuts, { cut, look = 'now', lines = [], tone = {} } = {}) {
  const points = [...berries, ...nuts], all = [...lines]
  if (cut) {
    const [a, b] = cut.map((i) => points[i]), g = gcd(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), inside = (p) => p[0] >= Math.min(...xs) && p[0] <= Math.max(...xs) && p[1] >= Math.min(...ys) && p[1] <= Math.max(...ys)
    const beyond = (p, s) => { let end = null; for (let k = 1; k < 12; k++) { const q = [p[0] + s * k * d[0], p[1] + s * k * d[1]]; if (!inside(q)) break; end = q } return end }
    all.push([...cut, look])
    for (const [i, p, s] of [[cut[0], a, -1], [cut[1], b, 1]]) { const end = g && !same(a, b) && beyond(p, s); if (end) { points.push(end); all.push([i, points.length - 1, look]) } }
  }
  const n = berries.length, helpers = range(n + nuts.length, points.length), taken = new Set(Object.values(tone).flat())
  return { points, lines: all, tone: { ...tone, pair: range(0, n).filter((i) => !taken.has(i)), ...(helpers.length ? { gone: helpers } : {}) } }
}
function outline(list) {
  const chain = (places) => { const kept = []; for (const p of places) { while (kept.length > 1 && turn(kept.at(-2), kept.at(-1), p) <= 0) kept.pop(); kept.push(p) } return kept.slice(0, -1) }
  const places = [...list].sort(before).filter((p, i, all) => !i || !same(p, all[i - 1]))
  return places.length < 2 ? places : [...chain(places), ...chain([...places].reverse())]
}
const VIEW = { type: 'plane', label: 'blueberries in blue, nuts without a colour' }

export default {
  rank: 665,
  title: 'Can a line separate two colours',
  known: ['linear separability', 'separating line'],
  also: ['do two convex hulls intersect', 'separate red and blue points', 'separating axis', 'linearly separable sets'],
  level: 'hard',
  tags: ['geometry', 'sorting', 'maths'],
  topics: ['convex-hull', 'sorting'],
  about: 'Points of two colours lie in a plane. Is there a straight line with one colour on each side that touches no point?',

  task: [
    'Blueberries and nuts lie on a flat cake. With one straight cut across the whole cake you want to part them: all blueberries on one side, all nuts on the other. The knife must not touch any of them. It may run at any slant.',
    '`berries` and `nuts` hold the places as `[x, y]`. They are as small as points. Several may lie at the same place, also a nut on a berry. Return `true` if such a cut exists, otherwise `false`.',
  ],
  call: {
    name: 'canCut',
    takes: {
      berries: { type: 'int[][]', label: 'Blueberries', min: -30000000, max: 30000000, least: 1, upTo: 5000, wide: 2, most: 6 },
      nuts: { type: 'int[][]', label: 'Nuts', min: -30000000, max: 30000000, least: 1, upTo: 5000, wide: 2, most: 6 },
    },
    gives: 'bool',
    valid({ berries, nuts }) { if ([...berries, ...nuts].some((p) => p.length !== 2)) return 'Every place needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { berries: [[1, 5], [6, 3], [3, 2], [7, 0]], nuts: [[9, 3], [7, 5], [6, 8], [3, 6]] }, out: true, why: 'A cut from (0, 6) to (10, 2) leaves all blueberries below it and all nuts above. No level or upright cut would do.' },
    { in: { berries: [[1, 1], [7, 6]], nuts: [[2, 6], [8, 2]] }, out: false, why: 'The straight way between the berries crosses the one between the nuts. So every cut that parts the nuts from one berry leaves the other one with them.' },
    { in: { berries: [[0, 1], [6, 4]], nuts: [[4, 3], [2, 6]] }, out: false, why: 'The nut at (4, 3) lies exactly between the berries. A knife that parts them would have to touch it.' },
    { in: { berries: [[2, 2], [3, 3]], nuts: [[5, 5], [8, 8]] }, out: true, why: 'All four lie on one line, but not mixed. The cut goes across this line at (4, 4).' },
  ],
  limits: [
    { is: '1 to 5,000 berries and as many nuts', so: 'Trying a cut for each pair of a berry and a nut makes 25 million cuts, and each has to be checked against everything.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'The gap can be far thinner than any rounded angle or slope shows. Work with whole numbers, in 64 bits.' },
  ],
  hints: [
    'There are endless many cuts. Take a good one and push it to the side until it touches something. Then turn it until it touches a second thing. What are the two?',
    'So it is enough to look at lines through one berry and one nut. Berries may lie on the left of it or on it, nuts on the right of it or on it.',
    'Start with any berry and any nut and draw the line through them. If a nut lies on the wrong side, let the line go through this nut instead. In which direction does the line turn?',
  ],
  asks: {
    views: { cake: VIEW },
    *steps({ berries, nuts }) {
      const show = (a, b, look, tone = {}) => { const points = [...berries, ...nuts, a, b], n = points.length; return { points, lines: [[n - 2, n - 1, look]], tone: { pair: range(0, berries.length).filter((i) => !(tone.bad ?? []).includes(i)), ...tone, gone: [n - 2, n - 1] } } }
      yield { say: 'Four blueberries and four nuts lie on a cake. One straight cut is to part them.', cake: cake(berries, nuts) }
      yield { say: 'An upright cut does not work here. This one leaves the nut at (3, 6) with the berries, and the berry at (7, 0) with the nuts.', cake: show([5, 0], [5, 8], 'bad', { bad: [3, 7] }) }
      yield { say: 'A level cut fails as well. The berry at (1, 5) lies higher than the nut at (9, 3).', cake: show([0, 4], [10, 4], 'bad', { bad: [0, 4] }) }
      yield { say: 'But a slanted cut parts them and touches nothing. One such cut is enough, so the answer is true.', cake: show([0, 6], [10, 2], 'good') }
    },
  },
  cases: [
    { name: 'One berry far away from the others', in: { berries: [[0, 0], [1, 0], [2, 0], [0, 9]], nuts: [[3, 0], [4, 0], [3, 1]] } },
    { name: 'A nut lies on the only berry', in: { berries: [[5, 2]], nuts: [[5, 2]] } },
    { name: 'On one line, one nut among the berries', in: { berries: [[0, 1], [4, 3]], nuts: [[8, 5], [2, 2]] } },
    { name: 'Two bars that cross', in: { berries: [[0, 3], [9, 4], [0, 4], [9, 3]], nuts: [[4, 0], [5, 7], [5, 0], [4, 7]] } },
    { name: 'All berries inside the ring of nuts', in: { berries: [[4, 4], [5, 3], [4, 3]], nuts: [[0, 0], [9, 1], [8, 8], [1, 7]] } },
    { name: 'One above the other in one column', in: { berries: [[1, 5], [4, 0], [4, 2]], nuts: [[4, 4], [4, 6], [8, 1]] } },
    { name: 'The outlines touch in one place', in: { berries: [[0, 0], [4, 4], [0, 6]], nuts: [[4, 4], [9, 1], [8, 7]] } },
    { name: 'A nut on the edge of the berries', in: { berries: [[1, 0], [7, 6], [1, 6]], nuts: [[4, 3], [8, 1]] } },
    { name: 'A hair between two long rows', in: { berries: [[-30000000, -30000000], [-21000000, 25000001], [-29999999, 7], [29999999, 30000000]], nuts: [[25000001, -13000003], [-29999999, -30000000], [30000000, 30000000], [29000003, 11]] } },
    { name: 'The hair is closed', in: { berries: [[-30000000, -30000000], [29999999, 30000000], [29999998, 29999997]], nuts: [[-29999999, -30000000], [30000000, 30000000]] } },
  ],
  large: [60, 5000],
  random(r, n) {
    const m = n ?? 0, top = n ? 30000000 : 9, low = n ? -top : 0, berries = [], nuts = []
    const need = [n ?? r.int(1, 5), n ?? r.int(1, 5)], place = () => [r.int(low, top), r.int(low, n ? top : 7)]
    if (!n && r.chance(0.4)) return { berries: r.list(need[0], place), nuts: r.list(need[1], place) }
    // A slanted line parts them, and in some inputs one of them has got onto the other side
    const a = r.int(-9, 9), b = r.pick([-7, -4, -2, 1, 3, 5, 8]), at = n ? [0, 0] : [r.int(3, 6), r.int(2, 5)]
    for (let tries = 0; (berries.length < need[0] || nuts.length < need[1]) && tries < 60 + 40 * m; tries++) {
      const p = place(), s = a * (p[0] - at[0]) + b * (p[1] - at[1]), list = s < 0 ? berries : nuts
      if (s !== 0 && list.length < need[s < 0 ? 0 : 1]) list.push(p)
    }
    if (!berries.length) berries.push(at)
    if (!nuts.length) nuts.push(at)
    if (n && r.chance(0.5)) berries[r.int(0, berries.length - 1)] = nuts[r.int(0, nuts.length - 1)]
    return { berries, nuts }
  },
  // Two round outlines that overlap by a little, or two flat arches with one berry too far up at the very end
  worst(n) {
    if (n >= 1000) { const ring = (x) => range(0, n).map((i) => { const w = (2 * Math.PI * i) / n; return [x + Math.round(14000000 * Math.cos(w)), Math.round(14000000 * Math.sin(w))] }); return { berries: ring(-13999000), nuts: ring(13999000) } }
    const h = Math.floor(n / 2), far = 2 * h * h + 10
    return { berries: range(0, n).map((i) => (i === n - 1 ? [0, far + Math.floor((h * h) / 2)] : [1000 * (i - h), -far - (i - h) ** 2])), nuts: range(0, n).map((i) => [1000 * (i - h), far + (i - h) ** 2]) }
  },

  approaches: [
    {
      id: 'a-berry-and-a-nut',
      name: 'Lay the knife at each berry and nut',
      time: 'O(n³)', space: 'O(1)',
      cost: 'With n berries and n nuts there are n² lines, and each one is compared with up to 2n places.',
      idea: [
        'If there is a good cut, move it sideways until it touches a berry. Then turn it around this berry. If another berry gets in the way, go on turning around that one, until the knife touches a nut. During all this nothing has jumped over the knife. So among the lines through one berry and one nut there must be one that parts everything, except that some places may lie on the line itself.',
        'So try them all. Look from the berry to the nut: all berries have to be on the left or on the line, all nuts on the right or on the line.',
        'On the line itself the order counts. First must come all berries, then all nuts. So no berry may lie beyond the berry you look from, and no nut before the nut you look at.',
      ],
      right: 'A line that passes this test can be turned a tiny bit around a place between the berry and the nut. Then the berries on it fall to their side and the nuts to theirs, while everything that was beside it stays where it was. That is a real cut that touches nothing. The other way round, every good cut can be moved until it becomes such a line, as described above. It can be turned until the berries are on the left.',
      use: 'For a few dozen points, or to check a faster way. It needs nothing but the test for left and right.',
      views: { cake: VIEW },
      *steps({ berries, nuts }) {
        const n = berries.length
        yield { at: 'start', say: 'Try the lines from each berry to each nut. Berries should be on the left of the line, nuts on the right.', vars: {}, cake: cake(berries, nuts) }
        for (const [i, s] of berries.entries()) {
          for (const [j, g] of nuts.entries()) {
            if (same(s, g)) { yield { at: 'same', say: `The nut lies on the berry at ${name(s)}. No knife gets between them.`, vars: { s: name(s), g: name(g) }, cake: cake(berries, nuts, { tone: { bad: [i, n + j] } }) }; continue }
            const p = berries.findIndex((b) => turn(s, g, b) < 0 || (turn(s, g, b) === 0 && ahead(s, g, b) > 0)), q = p < 0 ? nuts.findIndex((b) => turn(s, g, b) > 0 || (turn(s, g, b) === 0 && ahead(g, s, b) > 0)) : -1
            const wrong = p >= 0 ? p : q >= 0 ? n + q : -1, at = wrong < 0 ? null : [...berries, ...nuts][wrong], on = at && turn(s, g, at) === 0
            yield { at: p >= 0 ? 'berry' : q >= 0 ? 'nut' : 'found', say: `From ${name(s)} to ${name(g)}: ${wrong < 0 ? 'no berry on the right, no nut on the left. Turn this line by a hair and it touches nothing. The answer is true' : `the ${p >= 0 ? 'berry' : 'nut'} at ${name(at)} lies ${on ? 'on the line, but in the wrong order' : `on the ${p >= 0 ? 'right' : 'left'}`}. This line does not part them`}.`, vars: { s: name(s), g: name(g) }, cake: cake(berries, nuts, { cut: [i, n + j], look: wrong < 0 ? 'good' : 'now', tone: wrong < 0 ? { good: [i, n + j] } : { now: [i, n + j], bad: [wrong] } }) }
            if (wrong < 0) return true
          }
        }
        yield { at: 'none', say: 'No line through a berry and a nut parts them. So there is no cut at all: false.', vars: {}, cake: cake(berries, nuts) }
        return false
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def ahead(a, b, p):                          # above 0: from a, p lies in front, towards b
    return (b[0] - a[0]) * (p[0] - a[0]) + (b[1] - a[1]) * (p[1] - a[1])

def parts(s, g, berries, nuts):
    if s == g:
        return False                         #@ same
    for p in berries:
        t = turn(s, g, p)
        if t < 0 or (t == 0 and ahead(s, g, p) > 0):
            return False                     #@ berry
    for q in nuts:
        t = turn(s, g, q)
        if t > 0 or (t == 0 and ahead(g, s, q) > 0):
            return False                     #@ nut
    return True

def can_cut(berries, nuts):
    for s in berries:                        #@ start
        for g in nuts:
            if parts(s, g, berries, nuts):
                return True                  #@ found
    return False                             #@ none
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function ahead(a, b, p) {                    // above 0: from a, p lies in front, towards b
  return (b[0] - a[0]) * (p[0] - a[0]) + (b[1] - a[1]) * (p[1] - a[1]);
}

function parts(s, g, berries, nuts) {
  if (s[0] === g[0] && s[1] === g[1]) return false;             //@ same
  for (const p of berries) {
    const t = turn(s, g, p);
    if (t < 0 || (t === 0 && ahead(s, g, p) > 0)) return false;   //@ berry
  }
  for (const q of nuts) {
    const t = turn(s, g, q);
    if (t > 0 || (t === 0 && ahead(g, s, q) > 0)) return false;   //@ nut
  }
  return true;
}

function canCut(berries, nuts) {
  for (const s of berries) {                 //@ start
    for (const g of nuts) {
      if (parts(s, g, berries, nuts)) return true;              //@ found
    }
  }
  return false;                              //@ none
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static long ahead(int[] a, int[] b, int[] p) {   // above 0: p lies in front, towards b
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[0] - a[0]) + dy * (p[1] - a[1]);
  }

  static boolean parts(int[] s, int[] g, int[][] berries, int[][] nuts) {
    if (s[0] == g[0] && s[1] == g[1]) return false;            //@ same
    for (int[] p : berries) {
      long t = turn(s, g, p);
      if (t < 0 || (t == 0 && ahead(s, g, p) > 0)) return false;   //@ berry
    }
    for (int[] q : nuts) {
      long t = turn(s, g, q);
      if (t > 0 || (t == 0 && ahead(g, s, q) > 0)) return false;   //@ nut
    }
    return true;
  }

  static boolean canCut(int[][] berries, int[][] nuts) {
    for (int[] s : berries) {                //@ start
      for (int[] g : nuts) {
        if (parts(s, g, berries, nuts)) return true;           //@ found
      }
    }
    return false;                            //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Place = vector<int>;

long long turn(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

// above 0: seen from a, p lies in front, towards b
long long ahead(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[0] - a[0]) + dy * (p[1] - a[1]);
}

using Places = vector<Place>;

bool parts(const Place& s, const Place& g, const Places& berries, const Places& nuts) {
  if (s == g) return false;                  //@ same
  for (const Place& p : berries) {
    long long t = turn(s, g, p);
    if (t < 0 || (t == 0 && ahead(s, g, p) > 0)) return false;   //@ berry
  }
  for (const Place& q : nuts) {
    long long t = turn(s, g, q);
    if (t > 0 || (t == 0 && ahead(g, s, q) > 0)) return false;   //@ nut
  }
  return true;
}

bool canCut(const vector<vector<int>>& berries, const vector<vector<int>>& nuts) {
  for (const Place& s : berries) {           //@ start
    for (const Place& g : nuts) {
      if (parts(s, g, berries, nuts)) return true;             //@ found
    }
  }
  return false;                              //@ none
}
`,
      },
    },
    {
      id: 'a-side-that-parts-them',
      name: 'Look for a side of an outline that parts them',
      time: 'O(n log n + h²)', space: 'O(n)', growth: false,
      cost: 'h is the number of corners of the two outlines. The outlines take a sort each. Then every side is compared with the corners of the other outline until one is in the way.',
      idea: [
        'Lay a tight rope around all berries and another one around all nuts. A cut cannot go through the inside of a rope without having berries on both sides. So the question becomes: do the two outlines keep away from each other?',
        'If they do, one of them has a straight side that is like a wall: its own colour is on one side, and all corners of the other colour lie beyond it. So go through the sides of both outlines and look for such a wall.',
        'One case has no side to offer: all places on one line. So compare first from left to right. If the last berry comes before the first nut, or the other way round, a nearly upright cut does it.',
      ],
      right: 'A wall gives a cut: move the knife off it by a hair. The other way round, take a cut and turn it in both directions as far as it goes. At either end it is caught between a corner of the berries and a corner of the nuts, and these are two different lines. So on the way from one end to the other the outermost corner has to change on at least one of the outlines. At that moment the knife is parallel to a side of this outline, and the other outline lies completely beyond this side. That is the wall.',
      use: 'When the outlines are needed anyway, or for shapes in a game: there a few corners are compared like this in every picture to see whether two things collide.',
      views: { cake: VIEW },
      *steps({ berries, nuts }) {
        const n = berries.length, all = [...berries, ...nuts], find = (p, from) => all.findIndex((q, i) => i >= from && same(p, q))
        const blue = outline(berries).map((p) => find(p, 0)), brown = outline(nuts).map((p) => find(p, n))
        const ring = (list, look) => (list.length < 2 ? [] : list.length === 2 ? [[...list, look]] : list.map((a, k) => [a, list[(k + 1) % list.length], look]))
        const rings = [...ring(blue, 'pair'), ...ring(brown, undefined)]
        const [b, m] = [[...berries].sort(before), [...nuts].sort(before)], clear = before(b.at(-1), m[0]) < 0 ? [b.at(-1), m[0], 'berry', 'nut'] : before(m.at(-1), b[0]) < 0 ? [m.at(-1), b[0], 'nut', 'berry'] : null
        yield { at: 'sort', say: clear ? `From left to right the last ${clear[2]}, ${name(clear[0])}, comes before the first ${clear[3]}, ${name(clear[1])}. A nearly upright cut fits between them.` : `From left to right the two are mixed: berries from ${name(b[0])} to ${name(b.at(-1))}, nuts from ${name(m[0])} to ${name(m.at(-1))}. An upright cut fails.`, vars: {}, cake: cake(berries, nuts, clear ? { tone: { good: [find(clear[0], clear[2] === 'nut' ? n : 0), find(clear[1], clear[3] === 'nut' ? n : 0)] } } : {}) }
        if (clear) { yield { at: 'apart', say: 'So there is a cut, and no outline is needed: true.', vars: {}, cake: cake(berries, nuts) }; return true }
        yield { at: 'outline', say: `Pull a rope tight around the berries and another one around the nuts. They have ${blue.length} and ${brown.length} ${brown.length === 1 ? 'corner' : 'corners'}. Is there a gap between them?`, vars: {}, cake: cake(berries, nuts, { lines: rings }) }
        for (const [own, other, mine, theirs] of [[blue, brown, 'berries', 'nut'], [brown, blue, 'nuts', 'berry']]) {
          for (let k = 0; k < own.length && own.length > 1; k++) {
            const [i, j] = [own[k], own[(k + 1) % own.length]], stop = other.find((q) => turn(all[i], all[j], all[q]) >= 0), lines = [...rings.filter(([x, y]) => !((x === i && y === j) || (x === j && y === i))), [i, j, stop === undefined ? 'good' : 'now']]
            yield { at: stop === undefined ? ['wall', 'end'] : 'wall', say: `Side ${name(all[i])} to ${name(all[j])} of the ${mine}: ${stop === undefined ? `every ${theirs} lies beyond it. This is the wall. Move the knife off it by a hair, and the answer is true` : `the ${theirs} at ${name(all[stop])} is ${turn(all[i], all[j], all[stop]) === 0 ? 'on its line' : 'on the inner side'}. This side is no wall`}.`, vars: {}, cake: cake(berries, nuts, { lines, tone: stop === undefined ? { good: [i, j] } : { now: [i, j], bad: [stop] } }) }
            if (stop === undefined) return true
          }
        }
        yield { at: 'end', say: 'No side has the other colour completely beyond it. So the outlines meet somewhere, and the answer is false.', vars: {}, cake: cake(berries, nuts, { lines: rings }) }
        return false
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def chain(places):
    kept = []
    for p in places:
        while len(kept) > 1 and turn(kept[-2], kept[-1], p) <= 0:
            kept.pop()
        kept.append(p)
    return kept[:-1]

def outline(places):                         # sorted places, corners against the clock
    if len(places) == 1:
        return places
    return chain(places) + chain(places[::-1])

def has_wall(corners, others):               # is there a side with all others beyond it
    for a, b in zip(corners, corners[1:] + corners[:1]):
        if all(turn(a, b, q) < 0 for q in others):   #@ wall
            return True
    return False

def can_cut(berries, nuts):
    b, n = sorted(berries), sorted(nuts)     #@ sort
    if b[-1] < n[0] or n[-1] < b[0]:
        return True                          #@ apart
    blue, brown = outline(b), outline(n)     #@ outline
    return has_wall(blue, brown) or has_wall(brown, blue)   #@ end
`,
        js: `
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const order = (p, q) => p[0] - q[0] || p[1] - q[1];

function chain(places) {
  const kept = [];
  for (const p of places) {
    while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) {
      kept.pop();
    }
    kept.push(p);
  }
  return kept.slice(0, -1);
}

function outline(places) {                   // sorted places, corners against the clock
  if (places.length === 1) return places;
  return [...chain(places), ...chain([...places].reverse())];
}

function hasWall(corners, others) {          // is there a side with all others beyond it
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % corners.length];
    if (others.every((q) => turn(a, b, q) < 0)) return true;   //@ wall
  }
  return false;
}

function canCut(berries, nuts) {
  const b = [...berries].sort(order), n = [...nuts].sort(order);   //@ sort
  if (order(b[b.length - 1], n[0]) < 0 || order(n[n.length - 1], b[0]) < 0) {
    return true;                             //@ apart
  }
  const blue = outline(b), brown = outline(n);   //@ outline
  return hasWall(blue, brown) || hasWall(brown, blue);   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static int order(int[] p, int[] q) {
    return p[0] != q[0] ? Integer.compare(p[0], q[0]) : Integer.compare(p[1], q[1]);
  }

  static void chain(List<int[]> places, List<int[]> corners) {
    List<int[]> kept = new ArrayList<>();
    for (int[] p : places) {
      while (kept.size() > 1
          && turn(kept.get(kept.size() - 2), kept.get(kept.size() - 1), p) <= 0) {
        kept.remove(kept.size() - 1);
      }
      kept.add(p);
    }
    corners.addAll(kept.subList(0, kept.size() - 1));
  }

  static List<int[]> outline(int[][] places) {   // sorted places, corners against the clock
    List<int[]> list = new ArrayList<>(Arrays.asList(places)), corners = new ArrayList<>();
    if (list.size() == 1) return list;
    chain(list, corners);
    Collections.reverse(list);
    chain(list, corners);
    return corners;
  }

  static boolean hasWall(List<int[]> corners, List<int[]> others) {
    for (int i = 0; i < corners.size(); i++) {
      int[] a = corners.get(i), b = corners.get((i + 1) % corners.size());
      boolean wall = true;
      for (int k = 0; k < others.size() && wall; k++) {
        wall = turn(a, b, others.get(k)) < 0;   //@ wall
      }
      if (wall) return true;
    }
    return false;
  }

  static boolean canCut(int[][] berries, int[][] nuts) {
    int[][] b = berries.clone(), n = nuts.clone();
    Arrays.sort(b, Solution::order);         //@ sort
    Arrays.sort(n, Solution::order);         //@ sort
    if (order(b[b.length - 1], n[0]) < 0 || order(n[n.length - 1], b[0]) < 0) {
      return true;                           //@ apart
    }
    List<int[]> blue = outline(b), brown = outline(n);   //@ outline
    return hasWall(blue, brown) || hasWall(brown, blue);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Place = vector<int>;
using Places = vector<Place>;

long long turn(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

void chain(const Places& places, Places& corners) {
  Places kept;
  for (const Place& p : places) {
    while (kept.size() > 1 && turn(kept[kept.size() - 2], kept.back(), p) <= 0) {
      kept.pop_back();
    }
    kept.push_back(p);
  }
  corners.insert(corners.end(), kept.begin(), kept.end() - 1);
}

Places outline(Places places) {              // sorted places, corners against the clock
  if (places.size() == 1) return places;
  Places corners;
  chain(places, corners);
  reverse(places.begin(), places.end());
  chain(places, corners);
  return corners;
}

bool hasWall(const Places& corners, const Places& others) {
  for (size_t i = 0; i < corners.size(); i++) {
    const Place &a = corners[i], &b = corners[(i + 1) % corners.size()];
    auto beyond = [&](const Place& q) { return turn(a, b, q) < 0; };
    if (all_of(others.begin(), others.end(), beyond)) return true;   //@ wall
  }
  return false;
}

bool canCut(const vector<vector<int>>& berries, const vector<vector<int>>& nuts) {
  Places b = berries, n = nuts;
  sort(b.begin(), b.end());                  //@ sort
  sort(n.begin(), n.end());                  //@ sort
  if (b.back() < n[0] || n.back() < b[0]) return true;   //@ apart
  Places blue = outline(b), brown = outline(n);          //@ outline
  return hasWall(blue, brown) || hasWall(brown, blue);   //@ end
}
`,
      },
    },
    {
      id: 'twist-one-line',
      name: 'Twist one line until nothing is in its way',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'k is the number of rounds through all places. It is rarely more than ten, because each round finds the places that are most in the way.',
      idea: [
        'Take one line instead of all of them: from any berry to any nut. If a nut lies on the left, let the line go to this nut instead. If a berry lies on the right, let it start at this berry instead. Each time one mistake is gone.',
        'Both changes turn the line in the same direction, against the clock. So it cannot go back and forth. Go through all places until a whole round changes nothing. Then every berry is on the left or on the line, every nut on the right or on it.',
        'If the line has turned by more than half a circle since the start, you can stop: there is no cut. And at the end look at the places on the line, as before. The last berry there has to come before the first nut.',
      ],
      right: 'Suppose there is a cut. Every line from a berry to a nut crosses it, always from the side of the berries to the side of the nuts. All these directions fit into less than half a circle. So a line that has turned further proves that there is no cut. Until then no direction comes twice, and there are only finitely many. So it comes to rest, and then the line is tested as in the first way: if a berry on it lies beyond a nut, the two colours overlap there.',
      use: 'When the answer has to come fast and in little code. There is no sort and no outline, and the places can be read again and again from a file.',
      views: { cake: VIEW },
      *steps({ berries, nuts }) {
        const n = berries.length, all = [...berries, ...nuts]
        let s = 0, g = n
        const first = [all[g][0] - all[s][0], all[g][1] - all[s][1]], tell = () => ({ s: name(all[s]), g: name(all[g]) })
        if (!first[0] && !first[1]) { yield { at: ['start', 'order'], say: `The first nut lies on the first berry, at ${name(all[0])}. No knife gets between them: false.`, vars: tell(), cake: cake(berries, nuts, { tone: { bad: [s, g] } }) }; return false }
        yield { at: 'start', say: `Begin with the line from the first berry ${name(all[s])} to the first nut ${name(all[g])}. Berries belong on its left, nuts on its right.`, vars: tell(), cake: cake(berries, nuts, { cut: [s, g], tone: { now: [s, g] } }) }
        const over = () => first[0] * (all[g][1] - all[s][1]) - first[1] * (all[g][0] - all[s][0]) < 0
        for (let moved = true; moved;) {
          moved = false
          for (const k of [...range(n, all.length), ...range(0, n)]) {
            const nut = k >= n, t = turn(all[s], all[g], all[k])
            if (nut ? t <= 0 : t >= 0) continue
            const old = nut ? g : s
            if (nut) g = k
            else s = k
            moved = true
            const far = over()
            yield { at: [nut ? 'nut' : 'berry', ...(far ? ['half'] : [])], say: `The ${nut ? 'nut' : 'berry'} at ${name(all[k])} was on the ${nut ? 'left' : 'right'}. Let the line ${nut ? 'go to it' : 'start there'} instead of ${name(all[old])}.${far ? ' Now it has turned by more than half a circle: false.' : ' It turns against the clock.'}`, vars: tell(), cake: cake(berries, nuts, { cut: [s, g], look: far ? 'bad' : 'now', tone: { now: [k], kept: [old], ...(far ? { bad: [nut ? s : g] } : { good: [nut ? s : g] }) } }) }
            if (far) return false
          }
        }
        const at = (i) => ahead(all[s], all[g], all[i]), on = (list) => list.filter((i) => turn(all[s], all[g], all[i]) === 0)
        const last = on(range(0, n)).reduce((a, b) => (at(b) > at(a) ? b : a)), next = on(range(n, all.length)).reduce((a, b) => (at(b) < at(a) ? b : a)), good = at(last) < at(next)
        yield { at: ['rest', 'order'], say: good ? `A whole round changes nothing. On the line, the last berry ${name(all[last])} comes before the first nut ${name(all[next])}. Turn it by a hair, and it is a cut: true.` : `A whole round changes nothing. But on the line the berry ${name(all[last])} does not come before the nut ${name(all[next])}. So no cut can part them: false.`, vars: tell(), cake: cake(berries, nuts, { cut: [s, g], look: good ? 'good' : 'bad', tone: { [good ? 'good' : 'bad']: [last, next] } }) }
        return good
      },
      code: {
        python: `
def can_cut(berries, nuts):
    (sx, sy), (gx, gy) = berries[0], nuts[0]   #@ start
    fx, fy = gx - sx, gy - sy                # the first direction

    def too_far():                           # turned by more than half a circle
        return fx * (gy - sy) - fy * (gx - sx) < 0

    moved = True
    while moved:
        moved = False                        #@ rest
        for x, y in nuts:
            if (gx - sx) * (y - sy) - (gy - sy) * (x - sx) > 0:
                gx, gy, moved = x, y, True   #@ nut
                if too_far():                #@ half
                    return False             #@ half
        for x, y in berries:
            if (gx - sx) * (y - sy) - (gy - sy) * (x - sx) < 0:
                sx, sy, moved = x, y, True   #@ berry
                if too_far():                #@ half
                    return False             #@ half

    def on_line(places):                     # how far along the line they are
        dx, dy = gx - sx, gy - sy
        return [(x - sx) * dx + (y - sy) * dy for x, y in places
                if dx * (y - sy) == dy * (x - sx)]

    return max(on_line(berries)) < min(on_line(nuts))   #@ order
`,
        js: `
function canCut(berries, nuts) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const ahead = (a, b, p) => (b[0] - a[0]) * (p[0] - a[0]) + (b[1] - a[1]) * (p[1] - a[1]);
  let s = berries[0], g = nuts[0];           // start and goal of the line   //@ start
  const fx = g[0] - s[0], fy = g[1] - s[1];  // the first direction

  function tooFar() {                        // turned by more than half a circle
    return fx * (g[1] - s[1]) - fy * (g[0] - s[0]) < 0;
  }

  let moved = true;
  while (moved) {
    moved = false;                           //@ rest
    for (const q of nuts) {
      if (turn(s, g, q) <= 0) continue;
      g = q;                                 //@ nut
      moved = true;
      if (tooFar()) return false;            //@ half
    }
    for (const p of berries) {
      if (turn(s, g, p) >= 0) continue;
      s = p;                                 //@ berry
      moved = true;
      if (tooFar()) return false;            //@ half
    }
  }

  let last = 0, next = Infinity;             // along the line
  for (const p of berries) if (turn(s, g, p) === 0) last = Math.max(last, ahead(s, g, p));
  for (const q of nuts) if (turn(s, g, q) === 0) next = Math.min(next, ahead(s, g, q));
  return last < next;                        //@ order
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static long ahead(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[0] - a[0]) + dy * (p[1] - a[1]);
  }

  static boolean tooFar(long fx, long fy, int[] s, int[] g) {   // more than half a circle
    return fx * (g[1] - s[1]) - fy * (g[0] - s[0]) < 0;
  }

  static boolean canCut(int[][] berries, int[][] nuts) {
    int[] s = berries[0], g = nuts[0];       //@ start
    long fx = g[0] - s[0], fy = g[1] - s[1];   // the first direction

    boolean moved = true;
    while (moved) {
      moved = false;                         //@ rest
      for (int[] q : nuts) {
        if (turn(s, g, q) <= 0) continue;
        g = q;                               //@ nut
        moved = true;
        if (tooFar(fx, fy, s, g)) return false;   //@ half
      }
      for (int[] p : berries) {
        if (turn(s, g, p) >= 0) continue;
        s = p;                               //@ berry
        moved = true;
        if (tooFar(fx, fy, s, g)) return false;   //@ half
      }
    }

    long last = 0, next = Long.MAX_VALUE;    // along the line
    for (int[] p : berries) if (turn(s, g, p) == 0) last = Math.max(last, ahead(s, g, p));
    for (int[] q : nuts) if (turn(s, g, q) == 0) next = Math.min(next, ahead(s, g, q));
    return last < next;                      //@ order
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

using Place = vector<int>;

long long turn(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

long long ahead(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[0] - a[0]) + dy * (p[1] - a[1]);
}

bool canCut(const vector<vector<int>>& berries, const vector<vector<int>>& nuts) {
  Place s = berries[0], g = nuts[0];         //@ start
  long long fx = g[0] - s[0], fy = g[1] - s[1];   // the first direction

  auto tooFar = [&] {                        // turned by more than half a circle
    return fx * (g[1] - s[1]) - fy * (g[0] - s[0]) < 0;
  };

  bool moved = true;
  while (moved) {
    moved = false;                           //@ rest
    for (const Place& q : nuts) {
      if (turn(s, g, q) <= 0) continue;
      g = q;                                 //@ nut
      moved = true;
      if (tooFar()) return false;            //@ half
    }
    for (const Place& p : berries) {
      if (turn(s, g, p) >= 0) continue;
      s = p;                                 //@ berry
      moved = true;
      if (tooFar()) return false;            //@ half
    }
  }

  long long last = 0, next = LLONG_MAX;      // along the line
  for (const Place& p : berries) if (turn(s, g, p) == 0) last = max(last, ahead(s, g, p));
  for (const Place& q : nuts) if (turn(s, g, q) == 0) next = min(next, ahead(s, g, q));
  return last < next;                        //@ order
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tries only upright and level cuts',
      js: `
function canCut(berries, nuts) {
  for (const k of [0, 1]) {
    const b = berries.map((p) => p[k]), n = nuts.map((p) => p[k]);
    const top = (list) => list.reduce((x, y) => Math.max(x, y)), low = (list) => list.reduce((x, y) => Math.min(x, y));
    if (top(b) < low(n) || top(n) < low(b)) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Tests only whether a place lies inside the other outline',
      js: `
function canCut(berries, nuts) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  function outline(list) {
    const places = [...list].sort((p, q) => p[0] - q[0] || p[1] - q[1]), out = [];
    for (const row of [places, [...places].reverse()]) {
      const kept = [];
      for (const p of row) { while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) kept.pop(); kept.push(p); }
      out.push(...kept.slice(0, -1));
    }
    return out.length ? out : places;
  }
  const between = (a, b, v) => (v - a) * (v - b) <= 0;
  const holds = (corners, p) => corners.every((a, i) => {
    const b = corners[(i + 1) % corners.length], t = turn(a, b, p);
    return t > 0 || (t === 0 && between(a[0], b[0], p[0]) && between(a[1], b[1], p[1]));
  });
  const blue = outline(berries), brown = outline(nuts);
  return !brown.some((p) => holds(blue, p)) && !blue.some((p) => holds(brown, p));
}
`,
    },
    {
      name: 'Lets the knife run through berries and nuts',
      js: `
function canCut(berries, nuts) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  let s = berries[0], g = nuts[0], moved = true;
  const fx = g[0] - s[0], fy = g[1] - s[1];
  while (moved) {
    moved = false;
    const far = () => { const dx = g[0] - s[0], dy = g[1] - s[1], c = fx * dy - fy * dx; return c < 0 || (c === 0 && fx * dx + fy * dy < 0); };
    for (const q of nuts) if (turn(s, g, q) > 0) { g = q; moved = true; if (far()) return false; }
    for (const p of berries) if (turn(s, g, p) < 0) { s = p; moved = true; if (far()) return false; }
  }
  return true;
}
`,
    },
    {
      name: 'Cuts halfway between the two middles',
      js: `
function canCut(berries, nuts) {
  const middle = (list) => [0, 1].map((k) => list.reduce((sum, p) => sum + p[k], 0) / list.length);
  const [ax, ay] = middle(berries), [bx, by] = middle(nuts), dx = bx - ax, dy = by - ay;
  const edge = ((ax + bx) / 2) * dx + ((ay + by) / 2) * dy;
  return berries.every(([x, y]) => x * dx + y * dy < edge) && nuts.every(([x, y]) => x * dx + y * dy > edge);
}
`,
    },
  ],
  mistakes: [
    { title: 'Only upright and level cuts', text: 'If the ranges of x or of y are apart, a cut is found at once. But if both overlap, a slanted cut may still work. That is the usual case.', wrong: 'Tries only upright and level cuts', shows: { berries: [[0, 3], [3, 0]], nuts: [[2, 4], [5, 1]] } },
    { title: 'Looking only for places inside the other outline', text: 'Two outlines can cross like the bars of an X. Then no berry lies among the nuts and no nut among the berries, and there is still no cut.', wrong: 'Tests only whether a place lies inside the other outline', shows: { berries: [[0, 0], [6, 6]], nuts: [[0, 6], [6, 0]] } },
    { title: 'Forgetting the places on the line', text: 'At the end, nothing is on the wrong side of the line, but several places may lie on it. If they are mixed there, no small turn can part them. Compare the last berry with the first nut.', wrong: 'Lets the knife run through berries and nuts', shows: { berries: [[0, 2], [8, 6]], nuts: [[4, 4]] } },
    { title: 'Trusting the middles', text: 'The cut halfway between the middle of the berries and the middle of the nuts looks fair. One place far away moves the middle, and the cut then runs through a crowd that could be parted.', wrong: 'Cuts halfway between the two middles', shows: { berries: [[0, 0], [1, 0], [2, 0], [0, 9]], nuts: [[3, 0], [4, 0]] } },
    { title: 'Working with rounded slopes', text: 'In large pictures the gap between two rows can be so thin that slopes and angles come out equal. The sign of `turn` is made of whole numbers and is always right.' },
  ],
  questions: [
    { q: 'What is this good for?', a: 'Learning programs sort things into two kinds, for example mails into wanted and unwanted. The simplest ones search for exactly such a line between known examples. With many measurements for each example the line becomes a flat wall in a space with many directions.' },
    { q: 'How do I find the cut itself?', a: 'Take the line at which the search comes to rest, and a place on it halfway between the last berry and the first nut. Turned around this place by a very small angle, it touches nothing. To have as much room as possible, take the middle of the shortest way between the two outlines.' },
    { q: 'And if no line exists, but only a few places are in the way?', a: 'Then you can ask for the line with the fewest places on the wrong side. That is a different and much harder question. In practice one allows some mistakes and makes the total of their distances small.' },
    { q: 'Does it matter with which berry and nut I start?', a: 'Not for the answer. Another start only changes how often the line is twisted. All directions from a berry to a nut fit into less than half a circle if there is a cut, so the line always ends at the same one.' },
    { q: 'Can the number of rounds be large?', a: 'It can grow if both colours face each other in long, nearly flat arcs. For places spread at random a handful of rounds is enough. The sorted outlines are the safe choice if somebody could prepare a nasty input.' },
  ],
  related: ['smallest-fence-around-points', 'left-or-right-of-a-line', 'do-two-segments-cross', 'does-a-triangle-contain-a-point'],
}
