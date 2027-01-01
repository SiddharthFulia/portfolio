const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const name = (p) => `(${p[0]}, ${p[1]})`
const between = (a, b, v) => (v - a) * (v - b) <= 0
const onSide = (a, b, p) => turn(a, b, p) === 0 && between(a[0], b[0], p[0]) && between(a[1], b[1], p[1])
const highest = (list) => list.reduce((a, b) => (b > a ? b : a))
const WORD = { 1: 'inside', 0: 'on the fence', '-1': 'outside' }
const TONE = { 1: 'good', 0: 'pair', '-1': 'bad' }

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
// A star with n corners around (0, 0). The distances go up and down, the directions go round once.
const star = (n, far) => range(0, n).map((i) => { const w = (2 * Math.PI * i) / n, d = far(i); return [Math.round(Math.cos(w) * d), Math.round(Math.sin(w) * d)] })

// The picture: corners first, then all animals, then helper points
function garden({ corners, animals }, { side = {}, lines = [], more = [], shape, tone = {} } = {}) {
  const n = corners.length
  return {
    points: [...corners, ...animals, ...more],
    lines: [...range(0, n).map((i) => { const j = (i + 1) % n; return side[i] ? [i, j, side[i]] : [i, j] }), ...lines],
    ...(shape ? { shape } : {}), tone,
  }
}
// Which animals already have an answer
const known = (n, found) => ({ good: found.flatMap((v, k) => (v === 1 ? [n + k] : [])), pair: found.flatMap((v, k) => (v === 0 ? [n + k] : [])), bad: found.flatMap((v, k) => (v === -1 ? [n + k] : [])) })
const answers = (found) => ({ cells: found.map(String) })

export default {
  rank: 418,
  title: 'Is a point inside a polygon',
  known: ['ray casting', 'even-odd rule', 'winding number'],
  also: ['point in polygon', 'pnpoly', 'crossing number test', 'is a coordinate in an area'],
  level: 'medium',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Tell for a shape that may have dents whether a point lies inside, on the edge or outside.',

  task: [
    'A garden has a fence of straight pieces. `corners` holds its corners as `[x, y]`, in the order in which you pass them on one walk along the fence. The walk may go either way round. The garden can have any number of dents, but the pieces of the fence never cross or touch each other.',
    'In the evening a camera notes the places of some hedgehogs in `animals`. Return a list with one number for each of them: `1` if it is inside the garden, `0` if it sits exactly on the line of the fence, a corner included, and `-1` if it is outside.',
  ],
  call: {
    name: 'insideFence',
    takes: {
      corners: { type: 'int[][]', label: 'Corners of the fence', min: -10000000, max: 10000000, least: 3, upTo: 100000, wide: 2, most: 10 },
      animals: { type: 'int[][]', label: 'Places of the hedgehogs', min: -10000000, max: 10000000, least: 1, upTo: 5, wide: 2, most: 3 },
    },
    gives: 'int[]',
    valid({ corners, animals }) {
      if ([...corners, ...animals].some((p) => p.length !== 2)) return 'Every place needs exactly two numbers, x and y.'
      if (corners.length <= 60 && tangled(corners)) return 'The pieces of the fence must not cross or touch each other. Name the corners in the order in which you walk past them.'
    },
  },
  examples: [
    { in: { corners: [[0, 0], [9, 0], [9, 7], [6, 3], [3, 7], [0, 4]], animals: [[2, 3], [6, 5], [4, 0]] }, out: [1, -1, 0], why: 'The second one sits in the dent between (3, 7) and (9, 7). That is outside, although there is fence on both sides of it.' },
    { in: { corners: [[4, 0], [8, 4], [4, 8], [0, 4]], animals: [[2, 4], [7, 2]] }, out: [1, -1], why: 'Straight to the right of (2, 4) there is a corner of the fence, not a side.' },
    { in: { corners: [[1, 1], [1, 6], [4, 6], [4, 4], [7, 4], [7, 1]], animals: [[1, 1], [2, 4], [6, 5]] }, out: [0, 1, -1], why: 'This walk goes with the clock. A corner counts as fence, and (6, 5) lies in the missing part of the L.' },
  ],
  limits: [
    { is: '3 to 100,000 corners, 1 to 5 hedgehogs', so: 'One walk along the fence for each hedgehog is enough. Comparing pieces of the fence with each other is not.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'The test for “on the line” compares two products of up to 400 trillion each. They are exact in JavaScript, in Java and C++ with 64 bits.' },
  ],
  hints: [
    'You stand in a labyrinth and do not know whether you are inside. You walk straight on until you are far away. What tells you where you started?',
    'Each time you step over the fence you change between inside and outside. How many times is it if you started inside?',
    'What if you walk exactly over a corner? Two pieces meet there. Find a rule by which they are counted correctly.',
  ],
  asks: {
    views: { garden: { type: 'plane', label: 'the fence and three hedgehogs' }, found: { type: 'items', label: 'answers' } },
    *steps(input) {
      const n = input.corners.length
      const show = (say, found, extra = {}) => ({ say, garden: garden(input, { ...extra, tone: { ...known(n, found), ...(extra.tone ?? {}) } }), found: answers(found) })
      yield show('A fence with six corners, and three hedgehogs. Who is inside the garden?', [], { tone: { now: [6, 7, 8] } })
      yield show('The one at (2, 3) is inside. It cannot leave without getting over the fence. Its number is 1.', [1])
      yield show('The one at (6, 5) sits in a dent. The way up is free, so it is outside, and its number is -1.', [1, -1], { side: { 2: 'pair', 3: 'pair' } })
      yield show('The one at (4, 0) sits on the line of the fence. That is neither inside nor outside: 0.', [1, -1, 0], { side: { 0: 'pair' } })
    },
  },
  cases: [
    { name: 'A triangle, three answers', in: { corners: [[0, 0], [8, 0], [0, 8]], animals: [[2, 2], [4, 4], [5, 5]] } },
    { name: 'Level with sides that lie flat', in: { corners: [[0, 0], [3, 0], [3, 3], [6, 3], [6, 0], [9, 0], [9, 6], [0, 6]], animals: [[1, 3], [1, 0], [4, 1]] } },
    { name: 'On the line of a side, but beyond it', in: { corners: [[2, 1], [6, 1], [6, 5], [2, 5]], animals: [[8, 1], [0, 5], [6, 8]] } },
    { name: 'Level with the highest and lowest corner', in: { corners: [[4, 1], [7, 4], [4, 7], [1, 4]], animals: [[2, 7], [2, 1], [0, 4]] } },
    { name: 'Between the teeth of a comb', in: { corners: [[0, 0], [9, 0], [8, 7], [6, 2], [5, 7], [3, 2], [1, 7]], animals: [[3, 4], [1, 5], [3, 1]] } },
    { name: 'In the middle of a spiral', in: { corners: [[0, 0], [8, 0], [8, 8], [2, 8], [2, 3], [4, 3], [4, 6], [6, 6], [6, 2], [0, 2]], animals: [[5, 4], [3, 5], [1, 4]] } },
    { name: 'The largest garden', in: { corners: [[-10000000, -10000000], [10000000, -10000000], [10000000, 10000000]], animals: [[1, 0], [0, 0], [0, 1]] } },
    { name: 'One step beside a long slanted side', in: { corners: [[-10000000, -9999999], [10000000, 9999998], [10000000, 10000000], [-10000000, 10000000]], animals: [[0, 0], [0, -1], [9999999, 9999997]] } },
    { name: 'All of them on corners', in: { corners: [[0, 0], [6, 2], [3, 3], [2, 6]], animals: [[2, 6], [3, 3], [0, 0]] } },
    { name: 'As far away as it can be', in: { corners: [[0, 0], [4, 0], [4, 4], [0, 4]], animals: [[-10000000, 10000000]] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    let corners, animals
    if (n) {
      corners = star(n, () => r.int(3000000, 9900000))
      const i = r.int(0, n - 1), level = corners[r.int(0, n - 1)][1]
      animals = r.shuffle([corners[i], [r.int(-3000000, 3000000), level], [r.int(-9000000, 9000000), r.int(-9000000, 9000000)], [r.int(-2000000, 2000000), r.int(-2000000, 2000000)], [r.int(-10000000, 10000000), level]])
    } else {
      do {
        const at = [r.int(2, 6), r.int(2, 6)], seen = []
        for (const p of r.list(r.int(4, 10), () => [r.int(0, 9), r.int(0, 9)])) {
          const w = Math.atan2(p[1] - at[1], p[0] - at[0])
          if ((p[0] !== at[0] || p[1] !== at[1]) && !seen.some((s) => Math.abs(s[0] - w) < 1e-9)) seen.push([w, p])
        }
        corners = seen.sort((a, b) => a[0] - b[0]).map((s) => s[1])
      } while (corners.length < 3 || tangled(corners))
      const start = r.int(0, corners.length - 1)
      corners = [...corners.slice(start), ...corners.slice(0, start)]
      animals = r.list(r.int(1, 3), () => (r.chance(0.15) ? r.pick(corners) : [r.int(0, 9), r.chance(0.4) ? r.pick(corners)[1] : r.int(0, 9)]))
    }
    return { corners: r.chance(0.5) ? corners : corners.reverse(), animals }
  },
  worst: (n) => ({ corners: star(n, (i) => 3000000 + ((i * 7919) % 6900000)), animals: [[1, 1]] }),

  approaches: [
    {
      id: 'turn-of-the-view',
      name: 'Follow the fence with your eyes',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'q is the number of hedgehogs. For each one you walk along the n pieces of the fence and work out one angle per piece.',
      idea: [
        'Sit down next to a hedgehog and watch somebody who walks once along the whole fence. If the hedgehog is inside, the walker goes round you, and you turn once completely. If it is outside, your head turns to one side and back again. In the end all turns cancel out.',
        'For each piece of the fence work out the angle between the views to its two ends, above 0 to the left and below 0 to the right. Add them up. The sum is one full turn or 0. Before that, test whether the hedgehog sits on this piece, because there no angle makes sense.',
      ],
      right: 'After one walk you look at the same corner as at the start, so the sum is a whole number of full turns. If you start outside and very far away, the sum is 0. Move towards the garden: as long as you do not step over the fence, the sum changes without a jump, so it has to stay 0. A step over the fence changes it by exactly one full turn. So it is 0 outside and one turn inside.',
      use: 'To understand what “inside” means. Angles are slow and rounded, but only 0 and one full turn have to be told apart here, and they are far from each other.',
      views: { garden: { type: 'plane', label: 'the view to one piece of the fence' }, found: { type: 'items', label: 'answers' } },
      *steps(input) {
        const { corners, animals } = input, n = corners.length, found = []
        for (let k = 0; k < animals.length; k++) {
          const p = animals[k], me = n + k
          let sum = 0, hit = false
          yield { at: 'start', say: `${k ? 'Next, sit' : 'Sit'} down at ${name(p)} and look at the corner ${name(corners[n - 1])}. How far does the view turn on one walk along the fence? All degrees are rounded.`, vars: { degrees: 0 }, garden: garden(input, { lines: [[me, n - 1, 'pair']], tone: { ...known(n, found), now: [me] } }), found: answers(found) }
          for (let j = 0; j < n; j++) {
            const i = (j + n - 1) % n, a = corners[i], b = corners[j]
            if (onSide(a, b, p)) {
              found.push(0); hit = true
              yield { at: 'edge', say: `${name(p)} lies on the piece from ${name(a)} to ${name(b)}. So it is on the fence, and the answer is 0.`, vars: {}, garden: garden(input, { side: { [i]: 'pair' }, tone: known(n, found) }), found: answers(found) }
              break
            }
            const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], w = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), deg = Math.round((w * 180) / Math.PI)
            sum += w
            const all = Math.round((sum * 180) / Math.PI) || 0
            yield { at: 'angle', say: `From ${name(a)} to ${name(b)} the view turns ${deg ? `${Math.abs(deg)} degrees to the ${deg > 0 ? 'left' : 'right'}` : 'not at all'}. All in all: ${all}.`, vars: { degrees: all }, garden: garden(input, { side: { [i]: 'now' }, lines: [[me, i, 'pair'], [me, j, 'now']], shape: { of: [me, i, j], tone: deg < 0 ? 'bad' : 'now' }, tone: { ...known(n, found), now: [me, j] } }), found: answers(found) }
          }
          if (!hit) {
            const inside = Math.abs(sum) > 3
            found.push(inside ? 1 : -1)
            yield { at: 'end', say: inside ? `One full turn to the ${sum > 0 ? 'left' : 'right'}. The walker went round ${name(p)}, so it is inside: 1.` : `All turns to the left and to the right cancel out. Nobody went round ${name(p)}, so it is outside: -1.`, vars: { degrees: Math.round((sum * 180) / Math.PI) || 0 }, garden: garden(input, { tone: known(n, found) }), found: answers(found) }
          }
        }
        return found
      },
      code: {
        python: `
from math import atan2

def inside_fence(corners, animals):
    def place(px, py):
        total = 0.0                          #@ start
        ax, ay = corners[-1][0] - px, corners[-1][1] - py
        for x, y in corners:
            bx, by = x - px, y - py          # both ends as seen from the animal
            cross, dot = ax * by - ay * bx, ax * bx + ay * by
            if cross == 0 and dot <= 0:      #@ edge
                return 0                     #@ edge
            total += atan2(cross, dot)       #@ angle
            ax, ay = bx, by
        return 1 if abs(total) > 3 else -1   #@ end

    return [place(px, py) for px, py in animals]
`,
        js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let total = 0;                           //@ start
    const last = corners[corners.length - 1];
    let ax = last[0] - px, ay = last[1] - py;
    for (const [x, y] of corners) {
      const bx = x - px, by = y - py;        // both ends as seen from the animal
      const cross = ax * by - ay * bx, dot = ax * bx + ay * by;
      if (cross === 0 && dot <= 0) return 0; //@ edge
      total += Math.atan2(cross, dot);       //@ angle
      ax = bx;
      ay = by;
    }
    return Math.abs(total) > 3 ? 1 : -1;     //@ end
  });
}
`,
        java: `
class Solution {
  static int place(int[][] corners, int px, int py) {
    double total = 0;                        //@ start
    int[] last = corners[corners.length - 1];
    long ax = last[0] - px, ay = last[1] - py;
    for (int[] c : corners) {
      long bx = c[0] - px, by = c[1] - py;   // both ends as seen from the animal
      long cross = ax * by - ay * bx, dot = ax * bx + ay * by;
      if (cross == 0 && dot <= 0) return 0;  //@ edge
      total += Math.atan2(cross, dot);       //@ angle
      ax = bx;
      ay = by;
    }
    return Math.abs(total) > 3 ? 1 : -1;     //@ end
  }

  static int[] insideFence(int[][] corners, int[][] animals) {
    int[] found = new int[animals.length];
    for (int k = 0; k < animals.length; k++) {
      found[k] = place(corners, animals[k][0], animals[k][1]);
    }
    return found;
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

int place(const vector<vector<int>>& corners, int px, int py) {
  double total = 0;                          //@ start
  long long ax = corners.back()[0] - px, ay = corners.back()[1] - py;
  for (const auto& c : corners) {
    long long bx = c[0] - px, by = c[1] - py;   // both ends as seen from the animal
    long long cross = ax * by - ay * bx, dot = ax * bx + ay * by;
    if (cross == 0 && dot <= 0) return 0;    //@ edge
    total += atan2(cross, dot);              //@ angle
    ax = bx;
    ay = by;
  }
  return fabs(total) > 3 ? 1 : -1;           //@ end
}

vector<int> insideFence(const vector<vector<int>>& corners,
                        const vector<vector<int>>& animals) {
  vector<int> found;
  for (const auto& p : animals) found.push_back(place(corners, p[0], p[1]));
  return found;
}
`,
      },
    },
    {
      id: 'passes-with-direction',
      name: 'Count upward and downward passes',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'Each piece of the fence is looked at once per hedgehog, with two multiplications of whole numbers and no angle.',
      idea: [
        'For the number of full turns it is enough to watch one direction. Look straight to the right all the time and count how often the walker passes through this view. Upwards is a turn to the left, so count 1 more. Downwards count 1 less.',
        'A piece passes the view if one end is above the height of the hedgehog and the other is not, and if it does so on the right side. A corner at exactly this height counts as “not above”. So of two pieces that meet there, each is judged by one clear rule.',
      ],
      right: 'Between two passes in the same direction the walker has gone once round the hedgehog. A pass up and a pass down cancel out, just as the angles do. The sum is the number of full turns: 1 or -1 inside, 0 outside. The rule for corners does the same as moving the view up by a hair, where no corner can be. A hedgehog on the fence is found by an exact test before.',
      use: 'When the line may cross itself, as in fonts and drawings. Then the number says how many times a place is enclosed.',
      views: { garden: { type: 'plane', label: 'the view to the right, and who passes it' }, passes: { type: 'items', label: 'passes, 1 is upwards, -1 downwards' }, found: { type: 'items', label: 'answers' } },
      *steps(input) {
        const { corners, animals } = input, n = corners.length, found = []
        for (let k = 0; k < animals.length; k++) {
          const p = animals[k], me = n + k, end = n + animals.length, far = [highest([...corners, p].map((q) => q[0])) + 1, p[1]], side = {}, passes = []
          const draw = (i, look, more = {}) => ({ garden: garden(input, { side: { ...side, ...(i === undefined ? {} : { [i]: look }) }, lines: [[me, end, 'now']], more: [far], tone: { ...known(n, found), now: [me] }, ...more }), passes: { cells: passes.map(String) }, found: answers(found) })
          let sum = 0, hit = false
          yield { at: 'start', say: `${k ? 'Next, sit' : 'Sit'} down at ${name(p)} and look straight to the right. Somebody walks along the fence. How often does the walk go upwards through this view, how often downwards?`, vars: { rounds: 0 }, ...draw() }
          for (let j = 0; j < n; j++) {
            const i = (j + n - 1) % n, a = corners[i], b = corners[j], t = turn(a, b, p), head = `From ${name(a)} to ${name(b)}`
            if (onSide(a, b, p)) {
              found.push(0); hit = true
              yield { at: 'edge', say: `${head}: ${name(p)} lies on this piece. It is on the fence, and the answer is 0.`, vars: {}, garden: garden(input, { side: { [i]: 'pair' }, tone: known(n, found) }), passes: { cells: passes.map(String) }, found: answers(found) }
              break
            }
            const up = b[1] > a[1], cuts = (a[1] > p[1]) !== (b[1] > p[1])
            if (!cuts) yield { at: ['height', 'fall'], say: `${head}: ${a[1] > p[1] ? 'both ends are above' : 'no end is above'} the height ${p[1]}, so it does not pass through the view.`, vars: { rounds: sum }, ...draw(i, 'gone') }
            else if ((t > 0) !== up) yield { at: up ? ['height', 'up'] : ['height', 'fall', 'down'], say: `${head}: it passes the height ${p[1]}, but behind you, on the left. It does not count.`, vars: { rounds: sum }, ...draw(i, 'gone') }
            else {
              sum += up ? 1 : -1; passes.push(up ? 1 : -1); side[i] = up ? 'good' : 'bad'
              yield { at: up ? ['height', 'up', 'more'] : ['height', 'fall', 'down', 'less'], say: `${head}: it passes through the view ${up ? 'upwards, count 1 more' : 'downwards, count 1 less'}. That makes ${sum}.`, vars: { rounds: sum }, ...draw() }
            }
          }
          if (!hit) {
            found.push(sum ? 1 : -1)
            yield { at: 'end', say: sum ? `The sum is ${sum}: the walker went round ${name(p)} once. It is inside: 1.` : passes.length ? `Up and down cancel out, the sum is 0. ${name(p)} is outside: -1.` : `Nobody passed through the view, the sum is 0. ${name(p)} is outside: -1.`, vars: { rounds: sum }, ...draw(undefined, '', { tone: known(n, found) }) }
          }
        }
        return found
      },
      code: {
        python: `
def inside_fence(corners, animals):
    def place(px, py):
        rounds = 0                           #@ start
        ax, ay = corners[-1]
        for bx, by in corners:
            turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
            if turn == 0 and (px - ax) * (px - bx) <= 0 and (py - ay) * (py - by) <= 0:
                return 0                     #@ edge
            if ay <= py < by:                #@ height
                if turn > 0:                 #@ up
                    rounds += 1              #@ more
            elif by <= py < ay:              #@ fall
                if turn < 0:                 #@ down
                    rounds -= 1              #@ less
            ax, ay = bx, by
        return 1 if rounds != 0 else -1      #@ end

    return [place(px, py) for px, py in animals]
`,
        js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let rounds = 0;                          //@ start
    let [ax, ay] = corners[corners.length - 1];
    for (const [bx, by] of corners) {
      const turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn === 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) {
        return 0;                            //@ edge
      }
      if (ay <= py && py < by) {             //@ height
        if (turn > 0) rounds++;              //@ up more
      } else if (by <= py && py < ay) {      //@ fall
        if (turn < 0) rounds--;              //@ down less
      }
      ax = bx;
      ay = by;
    }
    return rounds !== 0 ? 1 : -1;            //@ end
  });
}
`,
        java: `
class Solution {
  static int place(int[][] corners, long px, long py) {
    int rounds = 0;                          //@ start
    long ax = corners[corners.length - 1][0], ay = corners[corners.length - 1][1];
    for (int[] b : corners) {
      long bx = b[0], by = b[1];
      long turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn == 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) {
        return 0;                            //@ edge
      }
      if (ay <= py && py < by) {             //@ height
        if (turn > 0) rounds++;              //@ up more
      } else if (by <= py && py < ay) {      //@ fall
        if (turn < 0) rounds--;              //@ down less
      }
      ax = bx;
      ay = by;
    }
    return rounds != 0 ? 1 : -1;             //@ end
  }

  static int[] insideFence(int[][] corners, int[][] animals) {
    int[] found = new int[animals.length];
    for (int k = 0; k < animals.length; k++) {
      found[k] = place(corners, animals[k][0], animals[k][1]);
    }
    return found;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int place(const vector<vector<int>>& corners, long long px, long long py) {
  int rounds = 0;                            //@ start
  long long ax = corners.back()[0], ay = corners.back()[1];
  for (const auto& b : corners) {
    long long bx = b[0], by = b[1];
    long long turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (turn == 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) {
      return 0;                              //@ edge
    }
    if (ay <= py && py < by) {               //@ height
      if (turn > 0) rounds++;                //@ up more
    } else if (by <= py && py < ay) {        //@ fall
      if (turn < 0) rounds--;                //@ down less
    }
    ax = bx;
    ay = by;
  }
  return rounds != 0 ? 1 : -1;               //@ end
}

vector<int> insideFence(const vector<vector<int>>& corners,
                        const vector<vector<int>>& animals) {
  vector<int> found;
  for (const auto& p : animals) found.push_back(place(corners, p[0], p[1]));
  return found;
}
`,
      },
    },
    {
      id: 'odd-or-even',
      name: 'Walk away and count the crossings',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'One walk along the fence for each hedgehog. Each piece takes two products and a few comparisons, no angle and no division.',
      idea: [
        'Let the hedgehog walk straight to the right until it is far away. There it is outside for sure. Each time it gets over the fence, it changes between inside and outside. So if it crossed the fence an odd number of times, it started inside. If the number is even, it started outside.',
        'To count, go through the pieces of the fence. The way crosses a piece if one end is above the height of the hedgehog and the other is not, and if this happens on its right. The sign of `turn` in the code tells the side without working out where the crossing is: above 0 the hedgehog is to the left of the piece, seen from its first end, below 0 to the right.',
        'If the way leads exactly over a corner, the rule “above or not above” decides. A tip that only touches the way counts twice or not at all, and a corner where the fence goes on through the way counts once.',
      ],
      right: 'Behind the last crossing the hedgehog is outside. Go back from there: every crossing changes the side, because a piece of the fence has the garden on one side only. So an odd number leads to inside. At corners the rule acts as if the way ran a hair higher, where it meets no corner, and such a small shift cannot change the side of a hedgehog that is not on the fence.',
      use: 'The usual way for maps and drawings. It needs no order of the walk and even works with the pieces of several fences together, such as a pond inside the garden.',
      views: { garden: { type: 'plane', label: 'the way to the right, and what it crosses' }, way: { type: 'items', label: 'pieces of the way, from the hedgehog on' }, found: { type: 'items', label: 'answers' } },
      *steps(input) {
        const { corners, animals } = input, n = corners.length, found = []
        for (let k = 0; k < animals.length; k++) {
          const p = animals[k], me = n + k, end = n + animals.length, far = [highest([...corners, p].map((q) => q[0])) + 1, p[1]], side = {}, at = []
          const draw = (i, look) => ({ garden: garden(input, { side: { ...side, ...(i === undefined ? {} : { [i]: look }) }, lines: [[me, end, 'now']], more: [far], tone: { ...known(n, found), now: [me] } }), way: { cells: [] }, found: answers(found) })
          let hit = false
          yield { at: 'start', say: `${k ? 'Next, let' : 'Let'} the hedgehog at ${name(p)} walk to the right until it is outside for sure. How many pieces of the fence does it cross?`, vars: { inside: false }, ...draw() }
          for (let j = 0; j < n; j++) {
            const i = (j + n - 1) % n, a = corners[i], b = corners[j], t = turn(a, b, p), head = `${name(a)} to ${name(b)}`
            if (onSide(a, b, p)) {
              found.push(0); hit = true
              yield { at: 'edge', say: `${head}: the hedgehog sits on this piece. No walk is needed, the answer is 0.`, vars: {}, garden: garden(input, { side: { [i]: 'pair' }, tone: known(n, found) }), way: { cells: [] }, found: answers(found) }
              break
            }
            const up = b[1] > a[1], cuts = (a[1] > p[1]) !== (b[1] > p[1]), tip = [a, b].find((q) => q[1] === p[1])
            if (!cuts) yield { at: 'cross', say: `${head}: ${a[1] > p[1] ? 'both ends are above' : 'no end is above'} the way${tip && a[1] <= p[1] && b[1] <= p[1] ? `, for ${name(tip)} at the same height counts as not above` : ''}. No crossing.`, vars: { inside: at.length % 2 === 1 }, ...draw(i, 'gone') }
            else if ((t > 0) !== up) yield { at: 'cross', say: `${head}: this piece crosses the height ${p[1]} on the left. The hedgehog walks to the right and does not meet it.`, vars: { inside: at.length % 2 === 1 }, ...draw(i, 'gone') }
            else {
              at.push(a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); side[i] = 'pair'
              yield { at: ['cross', 'flip'], say: `${head}: one end is above, one is not, and the piece is on the right. Crossing number ${at.length}, ${at.length % 2 ? 'an odd' : 'an even'} number.`, vars: { inside: at.length % 2 === 1 }, ...draw() }
            }
          }
          if (!hit) {
            const inside = at.length % 2 === 1
            found.push(inside ? 1 : -1)
            // The way in pieces, inside and outside in turns. Two crossings in one tip fall away.
            const stops = [...at].sort((x, y) => x - y).filter((x, i, list) => list.filter((y) => y === x).length % 2 && list.indexOf(x) === i)
            const way = [...stops, 0].map((_, i) => ((stops.length - i) % 2 ? 'in' : 'out')), spots = (word) => way.flatMap((w, i) => (w === word ? [i] : []))
            yield { at: 'end', say: `${at.length ? `${at.length} ${at.length > 1 ? 'crossings' : 'crossing'}, ${inside ? 'an odd' : 'an even'} number` : 'No crossing at all, and 0 is even'}. ${stops.length < at.length ? 'Two at the same place cancel out. ' : ''}Read the way from its far end: outside${stops.map((_, i) => (i % 2 ? ', outside' : ', inside')).join('')}. ${name(p)} is ${WORD[found[k]]}: ${found[k]}.`, vars: { inside }, garden: garden(input, { side, lines: [[me, end, TONE[found[k]]]], more: [far], tone: known(n, found) }), way: { cells: way, tone: { good: spots('in'), bad: spots('out') } }, found: answers(found) }
          }
        }
        return found
      },
      code: {
        python: `
def inside_fence(corners, animals):
    def place(px, py):
        inside = False                       #@ start
        ax, ay = corners[-1]
        for bx, by in corners:
            turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
            if turn == 0 and (px - ax) * (px - bx) <= 0 and (py - ay) * (py - by) <= 0:
                return 0                     #@ edge
            if (ay > py) != (by > py) and (turn > 0) == (by > ay):   #@ cross
                inside = not inside          #@ flip
            ax, ay = bx, by
        return 1 if inside else -1           #@ end

    return [place(px, py) for px, py in animals]
`,
        js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let inside = false;                      //@ start
    let [ax, ay] = corners[corners.length - 1];
    for (const [bx, by] of corners) {
      const turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn === 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) {
        return 0;                            //@ edge
      }
      if ((ay > py) !== (by > py) && (turn > 0) === (by > ay)) {   //@ cross
        inside = !inside;                    //@ flip
      }
      ax = bx;
      ay = by;
    }
    return inside ? 1 : -1;                  //@ end
  });
}
`,
        java: `
class Solution {
  static int place(int[][] corners, long px, long py) {
    boolean inside = false;                  //@ start
    long ax = corners[corners.length - 1][0], ay = corners[corners.length - 1][1];
    for (int[] b : corners) {
      long bx = b[0], by = b[1];
      long turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn == 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) {
        return 0;                            //@ edge
      }
      if ((ay > py) != (by > py) && (turn > 0) == (by > ay)) {   //@ cross
        inside = !inside;                    //@ flip
      }
      ax = bx;
      ay = by;
    }
    return inside ? 1 : -1;                  //@ end
  }

  static int[] insideFence(int[][] corners, int[][] animals) {
    int[] found = new int[animals.length];
    for (int k = 0; k < animals.length; k++) {
      found[k] = place(corners, animals[k][0], animals[k][1]);
    }
    return found;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int place(const vector<vector<int>>& corners, long long px, long long py) {
  bool inside = false;                       //@ start
  long long ax = corners.back()[0], ay = corners.back()[1];
  for (const auto& b : corners) {
    long long bx = b[0], by = b[1];
    long long turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (turn == 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) {
      return 0;                              //@ edge
    }
    if ((ay > py) != (by > py) && (turn > 0) == (by > ay)) {   //@ cross
      inside = !inside;                      //@ flip
    }
    ax = bx;
    ay = by;
  }
  return inside ? 1 : -1;                    //@ end
}

vector<int> insideFence(const vector<vector<int>>& corners,
                        const vector<vector<int>>& animals) {
  vector<int> found;
  for (const auto& p : animals) found.push_back(place(corners, p[0], p[1]));
  return found;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks for the same side of every piece',
      js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let left = 0, right = 0;
    corners.forEach(([bx, by], i) => {
      const [ax, ay] = corners.at(i - 1);
      const turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn > 0) left++;
      if (turn < 0) right++;
    });
    if (left && right) return -1;
    return left + right === corners.length ? 1 : 0;
  });
}
`,
    },
    {
      name: 'Counts a corner on the way for both of its pieces',
      js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let inside = false;
    for (let i = 0; i < corners.length; i++) {
      const [ax, ay] = corners.at(i - 1), [bx, by] = corners[i];
      const turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn === 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) return 0;
      if (ay !== by && (py - ay) * (py - by) <= 0 && (turn > 0) === (by > ay)) inside = !inside;
    }
    return inside ? 1 : -1;
  });
}
`,
    },
    {
      name: 'Counts the crossings on both sides',
      js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let inside = false;
    for (let i = 0; i < corners.length; i++) {
      const [ax, ay] = corners.at(i - 1), [bx, by] = corners[i];
      const turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn === 0 && (px - ax) * (px - bx) <= 0 && (py - ay) * (py - by) <= 0) return 0;
      if ((ay > py) !== (by > py)) inside = !inside;
    }
    return inside ? 1 : -1;
  });
}
`,
    },
    {
      name: 'Takes the whole line of a piece for fence',
      js: `
function insideFence(corners, animals) {
  return animals.map(([px, py]) => {
    let inside = false;
    for (let i = 0; i < corners.length; i++) {
      const [ax, ay] = corners.at(i - 1), [bx, by] = corners[i];
      const turn = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (turn === 0) return 0;
      if ((ay > py) !== (by > py) && (turn > 0) === (by > ay)) inside = !inside;
    }
    return inside ? 1 : -1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the test for shapes without dents', text: '“On the same side of every piece” is right for a triangle or a circle-like shape. With a dent, a place inside can lie on the wrong side of the line of a piece that is somewhere else.', wrong: 'Asks for the same side of every piece', shows: { corners: [[0, 0], [9, 0], [9, 7], [6, 3], [3, 7], [0, 4]], animals: [[2, 3]] } },
    { title: 'Counting a corner twice', text: 'If the way runs exactly over a corner, two pieces touch it there. If the same height counts for the upper end and for the lower end of a piece, each of them counts, and an odd number turns into an even one. Let only one of the two comparisons include the same height.', wrong: 'Counts a corner on the way for both of its pieces', shows: { corners: [[4, 0], [8, 4], [4, 8], [0, 4]], animals: [[2, 4]] } },
    { title: 'Looking to the left as well', text: 'A closed fence passes every height an even number of times. If you count on both sides, everything seems to be outside. Take the crossings on one side only.', wrong: 'Counts the crossings on both sides', shows: { corners: [[4, 0], [8, 4], [4, 8], [0, 4]], animals: [[2, 4]] } },
    { title: 'On the line, but not on the piece', text: 'A `turn` of 0 says only that the three places are in one line. The hedgehog can sit on this line far behind the last post. Compare x and y with both ends too.', wrong: 'Takes the whole line of a piece for fence', shows: { corners: [[2, 1], [6, 1], [6, 5], [2, 5]], animals: [[8, 1]] } },
    { title: 'Working out where the crossing is', text: 'The place of the crossing needs a division. For a piece that lies flat it divides by 0, and otherwise the result is rounded, so a hedgehog close to the fence can end up on the wrong side. The sign of `turn` answers the same question with whole numbers.' },
  ],
  questions: [
    { q: 'Why to the right and not in another direction?', a: 'Any direction works. To the right is convenient, because then only heights have to be compared to see whether a piece can be crossed at all.' },
    { q: 'What about a pond in the garden?', a: 'Go through the pieces of the outer fence and those around the pond, and count all crossings together. In the pond the number is even again, so it counts as outside. The order of the walks does not matter for this.' },
    { q: 'What if I have many points and one shape?', a: 'For each point only pieces at its height matter. Sort the heights of the corners and note for each strip between two of them which pieces cross it, from left to right. Then two binary searches find the answer for a point.' },
    { q: 'What if the line crosses itself?', a: 'Then the two last ways can differ. In a star drawn in one go, the middle is enclosed twice. The number of rounds is 2 there, so it is inside. The number of crossings is even, so it is outside. Drawing programs let you choose.' },
    { q: 'Is it faster to test the surrounding rectangle first?', a: 'Often. If the point is left of all corners, right of them, above or below, it is outside, and you save the walk. It pays off when most points are far away from the shape.' },
  ],
  related: ['does-a-triangle-contain-a-point', 'has-a-polygon-a-dent', 'do-two-segments-cross', 'area-of-a-polygon'],
}
