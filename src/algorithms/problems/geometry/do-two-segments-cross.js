const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const name = (p) => `(${p[0]}, ${p[1]})`
const put = (n) => (n < 0 ? `(${n})` : `${n}`)
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const cut = (x) => Math.round(x * 100) / 100
const overlap = (p, q, r, s) => Math.max(Math.min(p, q), Math.min(r, s)) <= Math.min(Math.max(p, q), Math.max(r, s))
const SIDE = { 1: 'left of', 0: 'exactly on', '-1': 'right of' }

export default {
  rank: 178,
  title: 'Do two segments cross',
  known: ['line segment intersection'],
  also: ['do two lines intersect', 'segment crossing test', 'intersection of two line segments'],
  level: 'medium',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Say whether two straight pieces have a point in common, also when they only touch or lie on one line.',

  task: [
    'A tunnel is to be dug in a straight line from `a` to `b`. At the same depth an old pipe runs in a straight line from `c` to `d`. All four places are given as `[x, y]`.',
    'Return `true` if the tunnel hits the pipe, otherwise `false`. Touching is a hit too, even if just one end of the pipe or of the tunnel lies on the other. The two can also run along the same line. Then it is a hit if they have at least one place in common.',
    'Tunnel and pipe both have a length, so `a` differs from `b` and `c` from `d`.',
  ],
  call: {
    name: 'doesItHit',
    takes: {
      a: { type: 'int[]', label: 'The tunnel begins at', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      b: { type: 'int[]', label: 'and ends at', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      c: { type: 'int[]', label: 'The pipe begins at', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      d: { type: 'int[]', label: 'and ends at', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
    },
    gives: 'bool',
    valid({ a, b, c, d }) {
      if ([a, b, c, d].some((p) => p.length !== 2)) return 'Every place needs exactly two numbers, x and y.'
      if ((a[0] === b[0] && a[1] === b[1]) || (c[0] === d[0] && c[1] === d[1])) return 'Tunnel and pipe must each have two different ends.'
    },
  },
  examples: [
    { in: { a: [1, 1], b: [9, 5], c: [2, 6], d: [7, 1] }, out: true, why: 'They cross at (5, 3), which lies between the ends of both.' },
    { in: { a: [0, 0], b: [4, 4], c: [2, 9], d: [8, 3] }, out: false, why: 'The tunnel would reach the pipe if it went on, but it ends at (4, 4).' },
    { in: { a: [0, 5], b: [4, 3], c: [2, 0], d: [6, 6] }, out: true, why: 'The tunnel ends exactly at the pipe. Touching counts.' },
    { in: { a: [1, 2], b: [7, 5], c: [5, 4], d: [11, 7] }, out: true, why: 'Both run along the same line. The part from (5, 4) to (7, 5) belongs to both.' },
    { in: { a: [0, 2], b: [4, 2], c: [9, 2], d: [6, 2] }, out: false, why: 'Here they are on one line as well, but between (4, 2) and (6, 2) there is a gap.' },
  ],
  limits: [
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'The solutions subtract two products. The result is at most 7.2 quadrillion. JavaScript has it exactly, Java and C++ need 64 bits.' },
  ],
  hints: [
    'Draw the tunnel on in both directions. Where do the two ends of the pipe have to lie so that the pipe reaches this line?',
    'The same question can be asked the other way round, with the line of the pipe and the two ends of the tunnel. Is one of the two questions enough?',
    'If all four places are on one line, no end is on any side. What does it take then for the two to have a place in common?',
  ],
  asks: {
    views: { ground: { type: 'plane', label: 'tunnel and pipe from above' } },
    *steps({ a, b, c, d }) {
      const points = [a, b, c, d]
      yield { say: 'The tunnel is planned from (1, 1) to (9, 5).', ground: { points, lines: [[0, 1, 'now']], tone: { now: [0, 1] } } }
      yield { say: 'The pipe runs from (2, 6) to (7, 1). Both are straight.', ground: { points, lines: [[0, 1, 'now'], [2, 3, 'pair']], tone: { now: [0, 1], pair: [2, 3] } } }
      yield { say: 'If the pipe ended at (4, 4), its line would still cross the tunnel, but the pipe itself would not reach it.', ground: { points: [...points, [4, 4]], lines: [[0, 1, 'now'], [2, 4, 'pair'], [4, 3, 'bad']], tone: { now: [0, 1], pair: [2, 4], gone: [3] } } }
      yield { say: 'The real pipe goes on to (7, 1) and meets the tunnel at (5, 3). So the answer is true.', ground: { points: [...points, [5, 3]], lines: [[0, 1, 'now'], [2, 3, 'pair']], tone: { now: [0, 1], pair: [2, 3], good: [4] } } }
    },
  },
  cases: [
    { name: 'One upright, one level', in: { a: [3, 0], b: [3, 6], c: [0, 2], d: [8, 2] } },
    { name: 'Upright on one line, a gap between', in: { a: [2, 0], b: [2, 3], c: [2, 9], d: [2, 4] } },
    { name: 'Upright, one inside the other', in: { a: [5, 9], b: [5, 0], c: [5, 3], d: [5, 6] } },
    { name: 'Side by side in the same direction', in: { a: [0, 0], b: [6, 3], c: [2, 2], d: [8, 5] } },
    { name: 'On one line, touching at the ends', in: { a: [8, 1], b: [5, 3], c: [2, 5], d: [5, 3] } },
    { name: 'A long pipe, but too short', in: { a: [0, 0], b: [990000, 330000], c: [440000, 770000], d: [550000, 220000] } },
    { name: 'The pipe ends at the tunnel', in: { a: [-4, 2], b: [5, -1], c: [2, 0], d: [3, 7] } },
    { name: 'Corner to corner, both ways', in: { a: [-30000000, -30000000], b: [30000000, 30000000], c: [-30000000, 30000000], d: [30000000, -30000000] } },
    { name: 'A hair short, over the whole width', in: { a: [-30000000, -30000000], b: [30000000, 29999999], c: [0, 0], d: [-30000000, 30000000] } },
    { name: 'A touch, with a slope of 4 to 5', in: { a: [0, 6], b: [9, 6], c: [4, 6], d: [9, 2] } },
    { name: 'Both drawn from the far end', in: { a: [30000000, 30000000], b: [-30000000, -30000000], c: [30000000, -30000000], d: [-30000000, 30000000] } },
  ],
  large: [1000, 30000000],
  // Half of the pipes begin on the line of the tunnel or one step beside it.
  random(r, n) {
    for (;;) {
      const at = () => (n ? [r.int(-n, n), r.int(-n, n)] : [r.int(-2, 10), r.int(-1, 7)])
      const a = at(), b = at(), g = gcd(b[0] - a[0], b[1] - a[1]), step = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]
      const near = (k) => [a[0] + step[0] * k, a[1] + step[1] * k]
      const c = r.chance(0.5) ? near(r.int(-2, g + 2)) : at(), d = r.chance(0.3) ? near(r.int(-2, g + 2)) : at()
      if (n && r.chance(0.5)) c[1] += r.pick([-1, 1])
      const top = n ?? 14
      if (g && [c, d].every((p) => p.every((v) => Number.isInteger(v) && Math.abs(v) <= top)) && (c[0] !== d[0] || c[1] !== d[1])) return { a, b, c, d }
    }
  },
  worst: (n) => ({ a: [-n, -n], b: [n, n - 1], c: [n, n], d: [-n, 1 - n] }),

  approaches: [
    {
      id: 'crossing-point-as-a-fraction',
      name: 'Work out the crossing point as a fraction',
      time: 'O(1)', space: 'O(1)',
      cost: 'A handful of multiplications, whatever the numbers are. The thinking goes into the case with equal directions.',
      idea: [
        'Two lines with different directions meet at exactly one place. Work out how far along the tunnel this place is, as a part of its length: 0 is the beginning, 1 is the end. Do the same along the pipe. If both parts lie between 0 and 1, the tunnel hits the pipe.',
        'Both parts are fractions with the same bottom. Do not divide. A fraction lies between 0 and 1 if its top is between 0 and the bottom. If the bottom is below 0, turn round the signs of all three numbers first.',
        'If the bottom is 0, the directions are equal. Then see whether c is on the line of the tunnel. If not, the two never meet. If it is, compare from where to where both reach in x and in y.',
      ],
      right: 'Two lines with different directions have one common place and no other. So the tunnel hits the pipe exactly if this place belongs to both pieces, and that is what the two fractions say. With equal directions the lines are either the same or never meet. On the same line two pieces have a place in common exactly if their reaches overlap.',
      use: 'When you also want to know where they meet: a + top / bottom · (b - a). For a yes or no the other way has fewer cases.',
      views: { ground: { type: 'plane', label: 'tunnel, pipe, and where their lines meet' } },
      *steps({ a, b, c, d }) {
        const points = [a, b, c, d], dx = b[0] - a[0], dy = b[1] - a[1], ex = d[0] - c[0], ey = d[1] - c[1], x = c[0] - a[0], y = c[1] - a[1]
        const draw = (more = [], lines = [], tone = {}) => ({ ground: { points: [...points, ...more], lines: [[0, 1, 'now'], [2, 3, 'pair'], ...lines], tone: { now: [0, 1], pair: [2, 3], ...tone } } })
        yield { at: 'ways', say: `The tunnel goes ${dx} in x and ${dy} in y. The pipe goes ${ex} in x and ${ey} in y.`, vars: { dx, dy, ex, ey }, ...draw() }
        let bottom = dx * ey - dy * ex || 0, tunnel = x * ey - y * ex || 0, pipe = x * dy - y * dx || 0
        const sum = `${dx} · ${put(ey)} - ${put(dy)} · ${put(ex)} = ${bottom}`
        if (bottom === 0) {
          yield { at: 'bottom', say: `The bottom is ${sum}. So both go in the same direction, and there is no single crossing point.`, vars: { bottom }, ...draw() }
          if (pipe !== 0) {
            yield { at: 'beside', say: `${name(c)} is not on the line of the tunnel. The two run side by side and never meet.`, vars: { bottom, pipe }, ...draw([], [], { bad: [2, 3] }) }
            return false
          }
          const inX = overlap(a[0], b[0], c[0], d[0]), inY = overlap(a[1], b[1], c[1], d[1]), hit = inX && inY
          const reach = (k) => `${Math.min(a[k], b[k])} to ${Math.max(a[k], b[k])} and ${Math.min(c[k], d[k])} to ${Math.max(c[k], d[k])}`
          const k = a[0] === b[0] ? 1 : 0
          yield { at: 'line', say: `${name(c)} is on the line of the tunnel. In ${k ? 'y' : 'x'} they reach from ${reach(k)}, ${hit ? 'and that overlaps' : 'with a gap between'}.`, vars: { bottom, pipe }, ...draw([], [], hit ? { good: [0, 1, 2, 3] } : { bad: [0, 1, 2, 3] }) }
          return hit
        }
        const flip = bottom < 0
        const at = [cut(a[0] + (tunnel / bottom) * dx), cut(a[1] + (tunnel / bottom) * dy)]
        yield { at: 'bottom', say: `The bottom is ${sum}. That is not 0, so the directions differ, and the lines meet at one place.`, vars: { bottom }, ...draw() }
        if (flip) { bottom = -bottom; tunnel = -tunnel || 0; pipe = -pipe || 0 }
        const onTunnel = tunnel >= 0 && tunnel <= bottom, onPipe = pipe >= 0 && pipe <= bottom
        // A crossing point far away would make the picture tiny, so it is shown only near the four ends.
        const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), room = 3
        const near = at[0] >= Math.min(...xs) - room && at[0] <= Math.max(...xs) + room && at[1] >= Math.min(...ys) - room && at[1] <= Math.max(...ys) + room
        const more = near ? [at] : [], look = (ok, i, j) => (near && !ok ? [[tunnel < 0 && i === 0 ? 0 : i === 0 ? 1 : pipe < 0 ? 2 : 3, 4, 'bad']] : [])
        const place = (top, ok) => `${flip ? `${-top || 0}/${-bottom}, which is ` : ''}${top}/${bottom}, so ${ok ? (top === 0 ? 'at its beginning' : top === bottom ? 'at its end' : 'between its ends') : top < 0 ? 'before its beginning' : 'past its end'}`
        yield { at: flip ? ['tunnel', 'sign'] : 'tunnel', say: `The lines meet at ${at.some((v, i) => Math.abs(v - (a[i] + (tunnel / bottom) * [dx, dy][i])) > 1e-9) ? 'about ' : ''}${name(at)}. Along the tunnel that is at ${place(tunnel, onTunnel)}.`, vars: { bottom, tunnel }, ...draw(more, look(onTunnel, 0), near ? { [onTunnel ? 'good' : 'bad']: [4] } : {}) }
        yield { at: flip ? ['pipe', 'sign'] : 'pipe', say: `Along the pipe the same place is at ${place(pipe, onPipe)}.`, vars: { bottom, pipe }, ...draw(more, look(onPipe, 2), near ? { [onPipe ? 'good' : 'bad']: [4] } : {}) }
        const hit = onTunnel && onPipe
        yield { at: 'inside', say: hit ? 'Both parts are between 0 and 1. So the place belongs to both, and the tunnel hits the pipe.' : `The place is not on the ${!onTunnel && !onPipe ? 'tunnel and not on the pipe' : onTunnel ? 'pipe' : 'tunnel'}. So there is no hit.`, vars: { bottom, tunnel, pipe }, ...draw(more, [], near ? { [hit ? 'good' : 'bad']: [4] } : {}) }
        return hit
      },
      code: {
        python: `
def overlap(p, q, r, s):
    return max(min(p, q), min(r, s)) <= min(max(p, q), max(r, s))

def does_it_hit(a, b, c, d):
    dx, dy = b[0] - a[0], b[1] - a[1]               #@ ways
    ex, ey = d[0] - c[0], d[1] - c[1]               #@ ways
    x, y = c[0] - a[0], c[1] - a[1]
    bottom = dx * ey - dy * ex                      #@ bottom
    tunnel = x * ey - y * ex                        #@ tunnel
    pipe = x * dy - y * dx                          #@ pipe
    if bottom == 0:
        if pipe != 0:                               #@ beside
            return False                            #@ beside
        in_x = overlap(a[0], b[0], c[0], d[0])      #@ line
        return in_x and overlap(a[1], b[1], c[1], d[1])   #@ line
    if bottom < 0:
        bottom, tunnel, pipe = -bottom, -tunnel, -pipe    #@ sign
    return 0 <= tunnel <= bottom and 0 <= pipe <= bottom  #@ inside
`,
        js: `
function overlap(p, q, r, s) {
  const begin = Math.max(Math.min(p, q), Math.min(r, s));
  const end = Math.min(Math.max(p, q), Math.max(r, s));
  return begin <= end;
}

function doesItHit(a, b, c, d) {
  const dx = b[0] - a[0], dy = b[1] - a[1];        //@ ways
  const ex = d[0] - c[0], ey = d[1] - c[1];        //@ ways
  const x = c[0] - a[0], y = c[1] - a[1];
  let bottom = dx * ey - dy * ex;                  //@ bottom
  let tunnel = x * ey - y * ex;                    //@ tunnel
  let pipe = x * dy - y * dx;                      //@ pipe
  if (bottom === 0) {
    if (pipe !== 0) return false;                  //@ beside
    return overlap(a[0], b[0], c[0], d[0]) && overlap(a[1], b[1], c[1], d[1]);   //@ line
  }
  if (bottom < 0) {
    bottom = -bottom; tunnel = -tunnel; pipe = -pipe;   //@ sign
  }
  return tunnel >= 0 && tunnel <= bottom && pipe >= 0 && pipe <= bottom;   //@ inside
}
`,
        java: `
class Solution {
  static boolean overlap(int p, int q, int r, int s) {
    int begin = Math.max(Math.min(p, q), Math.min(r, s));
    int end = Math.min(Math.max(p, q), Math.max(r, s));
    return begin <= end;
  }

  static boolean doesItHit(int[] a, int[] b, int[] c, int[] d) {
    long dx = b[0] - a[0], dy = b[1] - a[1];       //@ ways
    long ex = d[0] - c[0], ey = d[1] - c[1];       //@ ways
    long x = c[0] - a[0], y = c[1] - a[1];
    long bottom = dx * ey - dy * ex;               //@ bottom
    long tunnel = x * ey - y * ex;                 //@ tunnel
    long pipe = x * dy - y * dx;                   //@ pipe
    if (bottom == 0) {
      if (pipe != 0) return false;                 //@ beside
      return overlap(a[0], b[0], c[0], d[0]) && overlap(a[1], b[1], c[1], d[1]);   //@ line
    }
    if (bottom < 0) {
      bottom = -bottom; tunnel = -tunnel; pipe = -pipe;   //@ sign
    }
    return tunnel >= 0 && tunnel <= bottom && pipe >= 0 && pipe <= bottom;   //@ inside
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
typedef vector<int> Point;

bool overlap(int p, int q, int r, int s) {
  return max(min(p, q), min(r, s)) <= min(max(p, q), max(r, s));
}

bool doesItHit(const Point& a, const Point& b, const Point& c, const Point& d) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];    //@ ways
  long long ex = d[0] - c[0], ey = d[1] - c[1];    //@ ways
  long long x = c[0] - a[0], y = c[1] - a[1];
  long long bottom = dx * ey - dy * ex;            //@ bottom
  long long tunnel = x * ey - y * ex;              //@ tunnel
  long long pipe = x * dy - y * dx;                //@ pipe
  if (bottom == 0) {
    if (pipe != 0) return false;                   //@ beside
    return overlap(a[0], b[0], c[0], d[0]) && overlap(a[1], b[1], c[1], d[1]);   //@ line
  }
  if (bottom < 0) {
    bottom = -bottom; tunnel = -tunnel; pipe = -pipe;   //@ sign
  }
  return tunnel >= 0 && tunnel <= bottom && pipe >= 0 && pipe <= bottom;   //@ inside
}
`,
      },
    },
    {
      id: 'reach-and-four-sides',
      name: 'Compare the reach, then ask for four sides',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two comparisons of the reach and four signs, each from two multiplications. No division and no case for equal directions.',
      idea: [
        'First compare from where to where tunnel and pipe reach, in x and in y. If there is a gap in one of the two, they cannot meet.',
        'Then draw the tunnel on in both directions and ask for each end of the pipe on which side of this line it lies. If both ends are on the same side, the pipe never gets to the line. Ask the same with the line of the pipe and the two ends of the tunnel. The sign of a difference of two products gives the side. Looking from the first end of the line to the second, 1 is left, -1 is right, and 0 is on the line.',
        'If nothing speaks against it, they meet. An end that lies on the line counts as on both sides, so the product of the two signs may be 0, but not 1.',
      ],
      right: 'If one of the tests says no, they really cannot meet. Now let all of them say yes. With different directions the two lines cross at one place. The ends of the pipe are not on the same side of the tunnel, so this place is on the pipe, and in the same way it is on the tunnel. With equal directions the signs only say yes if all four places are on one line. There the reach in x and y decides, and it has been compared already.',
      use: 'The one to use for a yes or no. Programs with very many pieces compare the reach first as well, because it throws out most pairs at once.',
      views: { ground: { type: 'plane', label: 'the line of one, the ends of the other' }, reach: { type: 'intervals', label: 'reach in x and in y' } },
      *steps({ a, b, c, d }) {
        const points = [a, b, c, d], bars = [0, 1].flatMap((k) => [[a, b, 'tunnel'], [c, d, 'pipe']].map(([p, q, what]) => [Math.min(p[k], q[k]), Math.max(p[k], q[k]), `${what}, ${k ? 'y' : 'x'}`]))
        const draw = (tone = {}, lines = []) => ({ ground: { points, lines: [[0, 1, 'now'], [2, 3, 'pair'], ...lines], tone: { now: [0, 1], pair: [2, 3], ...tone } } })
        for (const k of [0, 1]) {
          const ok = overlap(a[k], b[k], c[k], d[k]), [t, p] = [bars[2 * k], bars[2 * k + 1]]
          yield { at: ok ? 'reach' : ['reach', 'no-reach'], say: `In ${k ? 'y' : 'x'} the tunnel reaches from ${t[0]} to ${t[1]}, the pipe from ${p[0]} to ${p[1]}. ${ok ? 'That overlaps, so they may meet.' : 'There is a gap between, so they cannot meet.'}`, vars: {}, ...draw(), reach: { bars, tone: { [ok ? 'good' : 'bad']: [2 * k, 2 * k + 1], ...(k ? { kept: [0, 1] } : {}) } } }
          if (!ok) return false
        }
        const rest = { reach: { bars, tone: { kept: [0, 1, 2, 3] } } }
        for (const [at, p, q, ends, line, piece] of [['pipe', a, b, [2, 3], 'tunnel', 'pipe'], ['tunnel', c, d, [0, 1], 'pipe', 'tunnel']]) {
          const [s, t] = ends.map((i) => Math.sign(turn(p, q, points[i])) || 0), [i, j] = ends
          yield { at, say: `${name(points[i])}, one end of the ${piece}, is ${SIDE[s]} the line of the ${line}. The sign is ${s}.`, vars: { first: s }, ...draw({ [s ? 'good' : 'kept']: [i] }), ...rest }
          const ok = s * t <= 0
          yield { at: ok ? at : [at, `no-${at}`], say: `${name(points[j])}, the other end, is ${SIDE[t]} it. ${ok ? (s && t ? `So the ${piece} gets from one side to the other.` : s || t ? `So the ${piece} reaches the line.` : 'So both ends are on it.') : `That is the same side, so the ${piece} never reaches the line.`}`, vars: { first: s, second: t }, ...draw(ok ? { good: ends } : { bad: ends }), ...rest }
          if (!ok) return false
        }
        yield { at: 'yes', say: 'Nothing speaks against it: the reach overlaps, and each one gets to the line of the other. The tunnel hits the pipe.', vars: {}, ...draw({ good: [0, 1, 2, 3] }), ...rest }
        return true
      },
      code: {
        python: `
def overlap(p, q, r, s):
    return max(min(p, q), min(r, s)) <= min(max(p, q), max(r, s))

def side(a, b, p):
    t = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    return (t > 0) - (t < 0)

def does_it_hit(a, b, c, d):
    for k in (0, 1):
        if not overlap(a[k], b[k], c[k], d[k]):     #@ reach
            return False                            #@ no-reach
    if side(a, b, c) * side(a, b, d) > 0:           #@ pipe
        return False                                #@ no-pipe
    if side(c, d, a) * side(c, d, b) > 0:           #@ tunnel
        return False                                #@ no-tunnel
    return True                                     #@ yes
`,
        js: `
function overlap(p, q, r, s) {
  const begin = Math.max(Math.min(p, q), Math.min(r, s));
  const end = Math.min(Math.max(p, q), Math.max(r, s));
  return begin <= end;
}

function side(a, b, p) {
  return Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
}

function doesItHit(a, b, c, d) {
  for (const k of [0, 1]) {
    if (!overlap(a[k], b[k], c[k], d[k])) return false;   //@ reach no-reach
  }
  if (side(a, b, c) * side(a, b, d) > 0) return false;    //@ pipe no-pipe
  if (side(c, d, a) * side(c, d, b) > 0) return false;    //@ tunnel no-tunnel
  return true;                                     //@ yes
}
`,
        java: `
class Solution {
  static boolean overlap(int p, int q, int r, int s) {
    int begin = Math.max(Math.min(p, q), Math.min(r, s));
    int end = Math.min(Math.max(p, q), Math.max(r, s));
    return begin <= end;
  }

  static int side(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return Long.signum(dx * (p[1] - a[1]) - dy * (p[0] - a[0]));
  }

  static boolean doesItHit(int[] a, int[] b, int[] c, int[] d) {
    for (int k = 0; k < 2; k++) {
      if (!overlap(a[k], b[k], c[k], d[k])) return false;   //@ reach no-reach
    }
    if (side(a, b, c) * side(a, b, d) > 0) return false;    //@ pipe no-pipe
    if (side(c, d, a) * side(c, d, b) > 0) return false;    //@ tunnel no-tunnel
    return true;                                   //@ yes
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
typedef vector<int> Point;

bool overlap(int p, int q, int r, int s) {
  return max(min(p, q), min(r, s)) <= min(max(p, q), max(r, s));
}

int side(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  long long t = dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  return (t > 0) - (t < 0);
}

bool doesItHit(const Point& a, const Point& b, const Point& c, const Point& d) {
  for (int k = 0; k < 2; k++) {
    if (!overlap(a[k], b[k], c[k], d[k])) return false;   //@ reach no-reach
  }
  if (side(a, b, c) * side(a, b, d) > 0) return false;    //@ pipe no-pipe
  if (side(c, d, a) * side(c, d, b) > 0) return false;    //@ tunnel no-tunnel
  return true;                                     //@ yes
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks only whether the pipe gets to the line of the tunnel',
      js: `
function doesItHit(a, b, c, d) {
  const side = (p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  return side(c) * side(d) <= 0;
}
`,
    },
    {
      name: 'Does not count it when one only touches the other',
      js: `
function doesItHit(a, b, c, d) {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
`,
    },
    {
      name: 'Says no as soon as the directions are equal',
      js: `
function doesItHit(a, b, c, d) {
  const dx = b[0] - a[0], dy = b[1] - a[1], ex = d[0] - c[0], ey = d[1] - c[1], x = c[0] - a[0], y = c[1] - a[1];
  let bottom = dx * ey - dy * ex, s = x * ey - y * ex, t = x * dy - y * dx;
  if (bottom === 0) return false;
  if (bottom < 0) { bottom = -bottom; s = -s; t = -t; }
  return s >= 0 && s <= bottom && t >= 0 && t <= bottom;
}
`,
    },
    {
      name: 'Works with the slopes as decimal numbers',
      js: `
function doesItHit(a, b, c, d) {
  const within = (x, p, q) => x >= Math.min(p, q) && x <= Math.max(p, q);
  const m = (b[1] - a[1]) / (b[0] - a[0]), k = a[1] - m * a[0];
  const n = (d[1] - c[1]) / (d[0] - c[0]), l = c[1] - n * c[0];
  if (m === n) return k === l && (within(c[0], a[0], b[0]) || within(d[0], a[0], b[0]) || within(a[0], c[0], d[0]));
  const x = (l - k) / (m - n);
  return within(x, a[0], b[0]) && within(x, c[0], d[0]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking only one of the two questions', text: 'The pipe can go through the line of the tunnel far behind the end of the tunnel. So the ends of the tunnel have to be tested against the line of the pipe as well.', wrong: 'Asks only whether the pipe gets to the line of the tunnel', shows: { a: [0, 0], b: [4, 4], c: [2, 9], d: [8, 3] } },
    { title: 'Forgetting the touch', text: 'If one end lies exactly on the other piece, its sign is 0 and so is the product. With `< 0` this hit gets lost. It has to be `<= 0`.', wrong: 'Does not count it when one only touches the other', shows: { a: [0, 5], b: [4, 3], c: [2, 0], d: [6, 6] } },
    { title: 'Treating equal directions with one answer', text: 'Pieces with equal directions can lie side by side, on one line with a gap, or on one line with a place in common. Only the last kind is a hit, so neither yes nor no is right for all.', wrong: 'Says no as soon as the directions are equal', shows: { a: [1, 2], b: [7, 5], c: [5, 4], d: [11, 7] } },
    { title: 'Using slopes', text: 'An upright piece has no slope, because the division is by 0. And a slope of 4 to 5 is rounded, so the touch in this input looks like a tiny gap. Fractions with whole numbers avoid both.', wrong: 'Works with the slopes as decimal numbers', shows: { a: [0, 6], b: [9, 6], c: [4, 6], d: [9, 2] } },
    { title: 'Multiplying the two large numbers', text: 'To see whether two ends are on different sides, some multiply the two results themselves. Each can have 16 digits, and the product fits into no 64-bit number. In Java and C++ the sign is then left to chance. Multiply only the signs.' },
  ],
  questions: [
    { q: 'How do I get the place where they cross?', a: 'With the first way: take the part of the tunnel, `tunnel / bottom`, and go that far from a towards b. In the first example that is 30/60 of (8, 4). So go (4, 2) from (1, 1), and you are at (5, 3).' },
    { q: 'Why is comparing the reach alone not enough?', a: 'Two slanted pieces can reach over the same range in x and in y and still pass each other, such as (0, 0) to (6, 6) and (4, 0) to (6, 2). The reach only tells you when a hit is impossible.' },
    { q: 'And why can the reach not be left out?', a: 'When all four places are on one line, all four signs are 0 and nothing speaks against a hit. Only the reach shows whether there is a gap between the two.' },
    { q: 'How do I test very many pieces against each other?', a: 'Not each with each. Sort the ends by x and move an upright line from left to right. It keeps the pieces it is just touching in their order from bottom to top, and only neighbours in this order have to be tested.' },
    { q: 'What changes with larger coordinates?', a: 'Up to a billion the difference of the two products is at most 8 quintillion, which still fits into 64 bits in Java and C++. In JavaScript they are no longer exact there, so take `BigInt`. Python has no such limit.' },
  ],
  related: ['left-or-right-of-a-line', 'smallest-fence-around-points', 'has-a-polygon-a-dent'],
}
