const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
const name = (p) => `(${p[0]}, ${p[1]})`
const sum = (a, b) => `${Math.abs(a[0] - b[0])}² + ${Math.abs(a[1] - b[1])}² = ${far(a, b)}`
// The outline as places in the list, against the clock
function outline(points) {
  const order = range(0, points.length).sort((i, j) => points[i][0] - points[j][0] || points[i][1] - points[j][1])
  const half = (row) => {
    const kept = []
    for (const k of row) { while (kept.length > 1 && turn(points[kept.at(-2)], points[kept.at(-1)], points[k]) <= 0) kept.pop(); kept.push(k) }
    return kept.slice(0, -1)
  }
  return [half(order), half(order.reverse())]
}
const round = (corners, look) => { const h = corners.length; return corners.slice(0, h < 3 ? 1 : h).map((c, i) => [c, corners[(i + 1) % h], look]) }
// Lines given first win over the same line given again
const lines = (...lists) => { const seen = new Set(); return lists.flat().filter(([i, j]) => { const key = i < j ? `${i} ${j}` : `${j} ${i}`; return i !== j && !seen.has(key) && seen.add(key) }) }

export default {
  rank: 420,
  title: 'Two points that are farthest apart',
  known: ['rotating calipers', 'convex hull', 'diameter of a point set'],
  also: ['maximum distance between two points', 'farthest pair of points', 'antipodal pairs'],
  level: 'hard',
  sections: ['two-pointers'],
  tags: ['geometry', 'sorting', 'two pointers'],
  topics: ['convex-hull', 'sorting'],
  about: 'Find the largest distance between any two of 50,000 points without comparing all pairs.',

  task: [
    'Hikers are spread over a wide plain, and each of them carries a radio. All radios are of one kind and reach equally far. How far do they have to reach so that every hiker can talk to every other one directly? The two who are farthest apart decide that.',
    '`hikers` holds the place of each hiker as `[x, y]`, in no special order. Several may stand at the same place. Return the **square** of the largest distance between any two of them. For the places (1, 3) and (9, 2) that is 8² + 1² = 65, so no root is needed and the answer stays a whole number.',
  ],
  call: {
    name: 'longestCall',
    takes: { hikers: { type: 'int[][]', label: 'Places of the hikers', min: -30000000, max: 30000000, least: 2, upTo: 50000, wide: 2, most: 9 } },
    gives: 'long',
    valid: ({ hikers }) => (hikers.some((p) => p.length !== 2) ? 'Every place needs exactly two numbers, x and y.' : undefined),
  },
  examples: [
    { in: { hikers: [[4, 1], [8, 6], [5, 4], [1, 3], [9, 2], [6, 3], [3, 7]] }, out: 65, why: 'From (1, 3) to (9, 2) it is 8 to the right and 1 down: 64 + 1. The next longest way, (9, 2) to (3, 7), has 61.' },
    { in: { hikers: [[2, 2], [6, 4], [4, 3], [0, 1]] }, out: 45, why: 'All stand on one line. The two at its ends are 6 and 3 apart: 36 + 9.' },
    { in: { hikers: [[5, 5], [5, 5]] }, out: 0, why: 'Both are at the same place.' },
  ],
  limits: [
    { is: '2 to 50,000 hikers', so: 'There are 1.25 billion pairs. Most of them have to be ruled out without a look.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'The square of the distance has up to 16 digits. It needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'Can a hiker in the middle of the crowd be one of the two who are farthest apart?',
    'Put a rope around all hikers and pull it tight. Which of them can still matter?',
    'Walk along the rope from corner to corner. Where is the corner that lies opposite of you, and which way does it move when you go on?',
  ],
  asks: {
    views: { plain: { type: 'plane', label: 'the hikers from above' } },
    *steps({ hikers: points }) {
      yield { say: 'Seven hikers stand on a plain. Which two of them are farthest apart?', plain: { points } }
      yield { say: 'From (4, 1) to (8, 6) it is 4 to the right and 5 up. The square of the distance is 4² + 5² = 41.', plain: { points, lines: [[0, 1, 'now']], tone: { now: [0, 1] } } }
      yield { say: 'From (9, 2) to (3, 7) it is further: 6² + 5² = 61. A radio that only reaches 41 would not be enough here.', plain: { points, lines: [[0, 1, 'gone'], [4, 6, 'now']], tone: { now: [4, 6] } } }
      yield { say: 'No two are further apart than (1, 3) and (9, 2), with 8² + 1² = 65. This square is the answer.', plain: { points, lines: [[0, 1, 'gone'], [4, 6, 'gone'], [3, 4, 'good']], tone: { good: [3, 4] } } }
    },
  },
  cases: [
    { name: 'Outermost to the sides is not enough', in: { hikers: [[0, 4], [1, 1], [4, 0], [9, 5], [8, 8], [5, 9]] } },
    { name: 'A square', in: { hikers: [[1, 1], [6, 1], [6, 6], [1, 6]] } },
    { name: 'Found only at the last side', in: { hikers: [[3, 5], [6, 9], [8, 0], [8, 7]] } },
    { name: 'Two crowds', in: { hikers: [[0, 0], [1, 1], [0, 1], [9, 8], [8, 9], [9, 9]] } },
    { name: 'Three above each other at the right', in: { hikers: [[0, 0], [9, 1], [9, 8], [9, 4]] } },
    { name: 'Straight up, with equal places', in: { hikers: [[3, 9], [3, 2], [3, 9], [3, 5], [3, 2]] } },
    { name: 'All at one place but one', in: { hikers: [[4, 4], [4, 4], [4, 4], [6, 7]] } },
    { name: 'The largest plain', in: { hikers: [[-30000000, -30000000], [30000000, 29999999], [-29999999, 30000000], [0, 0], [30000000, 30000000]] } },
    { name: 'Eight around a middle', in: { hikers: [[3, 0], [6, 0], [9, 3], [9, 6], [6, 9], [3, 9], [0, 6], [0, 3]] } },
    { name: 'A roof over a long side', in: { hikers: [[0, 0], [9, 0], [9, 2], [6, 4], [2, 4], [0, 3]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    if (n) return { hikers: r.list(n, () => [r.int(-20000000, 20000000), r.int(-20000000, 20000000)]) }
    if (r.chance(0.1)) { const dx = r.int(0, 2), dy = r.int(0, 2); return { hikers: r.list(r.int(2, 6), () => { const k = r.int(0, 4); return [dx * k, dy * k] }) } }
    return { hikers: r.list(r.int(3, 9), () => [r.int(0, 9), r.int(0, 9)]) }
  },
  // Up to 2,000 hikers on a circle, all of them corners of the outline, and the rest inside
  worst(n) {
    const h = Math.min(n, 2000)
    return { hikers: range(0, n).map((i) => { const R = i < h ? 29000000 : 250000 * (1 + ((i * 37) % 100)), w = (2 * Math.PI * ((i * 611) % h)) / h; return [Math.round(R * Math.cos(w)), Math.round(R * Math.sin(w))] }) }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair of hikers',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n hikers is compared with all that come after in the list, about n² / 2 pairs.',
      idea: [
        'Take the first hiker and work out the squared distance to every other one. Then take the second one, and so on. Remember the largest square so far.',
        'The square of the distance is the square of the step in x plus the square of the step in y. Larger distances have larger squares, so comparing the squares is enough.',
      ],
      right: 'Every pair is looked at once, also the one that is farthest apart. The remembered square only ever grows to the square of a real pair, so in the end it is the largest one.',
      use: 'For up to some thousand points, and to test a faster way.',
      views: { plain: { type: 'plane', label: 'one hiker and all that come after' } },
      *steps({ hikers: points }) {
        const n = points.length
        let best = 0, pair = null
        yield { at: 'start', say: 'Two hikers are looked for, the farthest pair of all. Begin with the first one and measure to every other one.', vars: { best }, plain: { points, tone: { now: [0] } } }
        for (let i = 0; i < n - 1; i++) {
          let j = i + 1
          for (let k = i + 2; k < n; k++) if (far(points[i], points[k]) > far(points[i], points[j])) j = k
          const d = far(points[i], points[j]), more = d > best
          if (more) { best = d; pair = [i, j] }
          yield { at: more ? ['measure', 'better'] : 'measure', say: `From ${name(points[i])}, ${n - 1 - i === 1 ? `only ${name(points[j])} is left to measure` : `the farthest of the ${n - 1 - i} after it is ${name(points[j])}`}: ${sum(points[i], points[j])}. ${more ? 'That is the best so far.' : `Not more than ${best}.`}`, vars: { i, best }, plain: { points, lines: lines([[i, j, 'now']], pair ? [[...pair, 'good']] : [], range(i + 1, n).map((k) => [i, k, 'kept'])), tone: { gone: range(0, i), now: [i, j] } } }
        }
        yield { at: 'end', say: pair ? `All ${(n * (n - 1)) / 2} pairs are measured. The farthest two are ${name(points[pair[0]])} and ${name(points[pair[1]])}: ${best}.` : 'All stand at the same place. The largest distance is 0.', vars: { best }, plain: { points, lines: pair ? [[...pair, 'good']] : [], tone: { good: pair ?? [0] } } }
        return best
      },
      code: {
        python: `
def longest_call(hikers):
    best = 0                                 #@ start
    for i in range(len(hikers)):
        x, y = hikers[i]
        for j in range(i + 1, len(hikers)):
            dx, dy = hikers[j][0] - x, hikers[j][1] - y
            square = dx * dx + dy * dy       #@ measure
            if square > best:
                best = square                #@ better
    return best                              #@ end
`,
        js: `
function longestCall(hikers) {
  let best = 0;                              //@ start
  for (let i = 0; i < hikers.length; i++) {
    const [x, y] = hikers[i];
    for (let j = i + 1; j < hikers.length; j++) {
      const dx = hikers[j][0] - x, dy = hikers[j][1] - y;
      const square = dx * dx + dy * dy;      //@ measure
      if (square > best) best = square;      //@ better
    }
  }
  return best;                               //@ end
}
`,
        java: `
class Solution {
  static long longestCall(int[][] hikers) {
    long best = 0;                           //@ start
    for (int i = 0; i < hikers.length; i++) {
      long x = hikers[i][0], y = hikers[i][1];
      for (int j = i + 1; j < hikers.length; j++) {
        long dx = hikers[j][0] - x, dy = hikers[j][1] - y;
        long square = dx * dx + dy * dy;     //@ measure
        if (square > best) best = square;    //@ better
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long longestCall(const vector<vector<int>>& hikers) {
  long long best = 0;                        //@ start
  int n = hikers.size();
  for (int i = 0; i < n; i++) {
    long long x = hikers[i][0], y = hikers[i][1];
    for (int j = i + 1; j < n; j++) {
      long long dx = hikers[j][0] - x, dy = hikers[j][1] - y;
      long long square = dx * dx + dy * dy;  //@ measure
      if (square > best) best = square;      //@ better
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'corners-of-the-outline',
      name: 'Compare only the corners of the outline',
      time: 'O(n log n + h²)', space: 'O(n)', growth: false,
      cost: 'h is the number of corners. The outline takes a sort and one walk each way. Then the h corners are compared in pairs. If all hikers stand on a circle, h is n, and nothing is gained.',
      idea: [
        'Stretch a rope tightly around all hikers. Whoever stands inside, or in the middle of a straight piece of the rope, cannot be one of the two we look for. Suppose somebody inside were the farthest from you: walk on past them in a straight line, and you get even further away until you reach the rope.',
        'So find the corners of the rope first. Sort the hikers from left to right. For the lower part go through them and keep a chain that bends only to the left. Whenever the last but one, the last and the new hiker do not make such a bend, the last one is no corner and is taken out. For the upper part do the same from right to left. Then compare the corners in pairs.',
      ],
      right: 'Hold one hiker a fixed and move the other end along a straight line. The distance to a is largest at one of the two ends of the line, never in between. Every place inside the rope lies on such a line between two places of the rope, and every place on the rope between two corners. So for each a the farthest one is a corner, and with the same reason a is one too.',
      use: 'When the points are spread over an area. Of 50,000 random points in a square only about 30 are corners.',
      views: { plain: { type: 'plane', label: 'the rope around all hikers' } },
      *steps({ hikers: points }) {
        const n = points.length, [low, high] = outline(points), corners = [...low, ...high], rest = range(0, n).filter((i) => !corners.includes(i))
        yield { at: 'sort', say: `Which hikers can be one of the two at all? Sort them from left to right. ${name(points[low[0]])} is the first, ${name(points[high[0]])} the last.`, vars: { n }, plain: { points, tone: { now: [low[0], high[0]] } } }
        const below = [...low, high[0]], above = [...high, low[0]]
        yield { at: 'lower', say: `The lower part of the rope runs from ${name(points[low[0]])} to ${name(points[high[0]])} and bends only to the left.`, vars: { n }, plain: { points, lines: lines(below.slice(1).map((b, i) => [below[i], b, 'now'])), tone: { pair: below } } }
        yield { at: 'upper', say: `The upper part runs back in the same way. The rope has ${corners.length} corners${rest.length ? `, and ${rest.length} ${rest.length > 1 ? 'hikers are' : 'hiker is'} no corner` : ''}.`, vars: { n, h: corners.length }, plain: { points, lines: lines(above.slice(1).map((b, i) => [above[i], b, 'now']), round(corners, 'kept')), tone: { pair: corners, gone: rest } } }
        const inner = rest.find((i) => !corners.some((c) => far(points[i], points[c]) === 0))
        if (inner !== undefined) {
          const a = corners.reduce((x, c) => (far(points[c], points[inner]) > far(points[x], points[inner]) ? c : x)), b = corners.reduce((x, c) => (far(points[c], points[a]) > far(points[x], points[a]) ? c : x))
          yield { at: 'upper', say: `Look from ${name(points[a])} to ${name(points[inner])}: the square is ${far(points[a], points[inner])}. Behind it there is still room up to the rope, and the corner ${name(points[b])} has ${far(points[a], points[b])}.`, vars: { n, h: corners.length }, plain: { points, lines: lines([[a, inner, 'bad'], [a, b, 'now']], round(corners, 'kept')), tone: { gone: rest.filter((i) => i !== inner), bad: [inner], now: [a, b] } } }
        }
        let best = 0, pair = [corners[0], corners[corners.length - 1]]
        for (let i = 0; i < corners.length - 1; i++) {
          const a = corners[i], after = corners.slice(i + 1), b = after.reduce((x, c) => (far(points[c], points[a]) > far(points[x], points[a]) ? c : x)), d = far(points[a], points[b]), more = d > best
          if (more) { best = d; pair = [a, b] }
          yield { at: 'pair', say: `Corner ${name(points[a])}: of the corners after it, ${name(points[b])} is the farthest, ${sum(points[a], points[b])}. ${more ? 'The best so far.' : `Not more than ${best}.`}`, vars: { h: corners.length, best }, plain: { points, lines: lines([[a, b, 'now']], best ? [[...pair, 'good']] : [], round(corners, 'kept')), tone: { gone: rest, now: [a, b] } } }
        }
        yield { at: 'end', say: `${corners.length} corners have only ${(corners.length * (corners.length - 1)) / 2} ${corners.length === 2 ? 'pair' : 'pairs'} instead of ${(n * (n - 1)) / 2}. The answer is ${best}.`, vars: { best }, plain: { points, lines: lines(best ? [[...pair, 'good']] : [], round(corners, 'kept')), tone: { gone: rest, good: pair } } }
        return best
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

def longest_call(hikers):
    places = sorted(hikers)                  #@ sort
    corners = chain(places)                  #@ lower
    corners += chain(places[::-1])           #@ upper
    best = 0
    for i, (x, y) in enumerate(corners):
        for u, v in corners[i + 1:]:
            best = max(best, (u - x) ** 2 + (v - y) ** 2)   #@ pair
    return best                              #@ end
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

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

function longestCall(hikers) {
  const places = [...hikers].sort((a, b) => a[0] - b[0] || a[1] - b[1]);   //@ sort
  const lower = chain(places);               //@ lower
  const corners = [...lower, ...chain(places.reverse())];   //@ upper
  let best = 0;
  for (let i = 0; i < corners.length; i++) {
    const [x, y] = corners[i];
    for (let j = i + 1; j < corners.length; j++) {
      const dx = corners[j][0] - x, dy = corners[j][1] - y;
      if (dx * dx + dy * dy > best) best = dx * dx + dy * dy;   //@ pair
    }
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    return (long) (b[0] - a[0]) * (p[1] - a[1]) - (long) (b[1] - a[1]) * (p[0] - a[0]);
  }

  static void chain(int[][] places, List<int[]> corners) {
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

  static long longestCall(int[][] hikers) {
    int[][] places = hikers.clone();
    Arrays.sort(places, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@ sort
    List<int[]> corners = new ArrayList<>();
    chain(places, corners);                  //@ lower
    Collections.reverse(Arrays.asList(places));
    chain(places, corners);                  //@ upper
    long best = 0;
    for (int i = 0; i < corners.size(); i++) {
      for (int j = i + 1; j < corners.size(); j++) {
        long dx = corners.get(j)[0] - corners.get(i)[0];
        long dy = corners.get(j)[1] - corners.get(i)[1];
        best = Math.max(best, dx * dx + dy * dy);   //@ pair
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Point = vector<int>;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

void chain(const vector<Point>& places, vector<Point>& corners) {
  vector<Point> kept;
  for (const Point& p : places) {
    while (kept.size() > 1 && turn(kept[kept.size() - 2], kept.back(), p) <= 0) {
      kept.pop_back();
    }
    kept.push_back(p);
  }
  corners.insert(corners.end(), kept.begin(), kept.end() - 1);
}

long long longestCall(const vector<vector<int>>& hikers) {
  vector<Point> places = hikers, corners;
  sort(places.begin(), places.end());        //@ sort
  chain(places, corners);                    //@ lower
  reverse(places.begin(), places.end());
  chain(places, corners);                    //@ upper
  long long best = 0;
  for (size_t i = 0; i < corners.size(); i++) {
    for (size_t j = i + 1; j < corners.size(); j++) {
      long long dx = corners[j][0] - corners[i][0], dy = corners[j][1] - corners[i][1];
      best = max(best, dx * dx + dy * dy);   //@ pair
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'opposite-corners',
      name: 'Two corners walk around the outline',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'After sorting, the outline is built in one walk each way. Then i goes round it once, and the opposite corner j goes round at most twice.',
      idea: [
        'Clamp the outline between two parallel boards, the way a carpenter measures a stone. One board lies flat on a side of the outline. The other touches the corner that is farthest from this side, the opposite corner. Only the two ends of the side and the opposite corner are candidates.',
        'How do you find the opposite corner? The triangle over the side with its tip in a corner is larger the farther this corner is from the side. So go on from corner to corner as long as the triangle grows. Its doubled area is the difference of two products.',
        'Now turn the boards on to the next side. The opposite corner can only move on in the same direction, never back. So it goes on from where it is, instead of searching from the start.',
      ],
      right: [
        'Let a and b be farthest apart. Put a board through each of them, both at right angles to the way from a to b. Nobody stands outside the boards, because they would be farther from the other end than a and b are. Turn both boards together until one of them lies flat on a side. Then this side begins or ends at a or b, and the other one of them is still the opposite corner. So this pair gets measured.',
        'Seen from one side, the corners first move away and then come closer, because the outline has no dent. So the first corner behind which the triangle stops growing is the farthest one.',
      ],
      use: 'For the largest distance, the smallest width and the smallest box around a set of points. All of them live on this walk of two corners.',
      views: { plain: { type: 'plane', label: 'a side, and the corner opposite of it' } },
      *steps({ hikers: points }) {
        const n = points.length, [low, high] = outline(points), c = [...low, ...high], h = c.length, rest = range(0, n).filter((i) => !c.includes(i))
        let best = 0, pair = [c[0], c[h - 1]], j = 1
        const draw = (i, k, look) => ({ plain: { points, lines: lines(look === 'good' ? [[c[i], c[k], 'now'], [c[(i + 1) % h], c[k], 'now']] : [], [[c[i], c[(i + 1) % h], 'now']], best ? [[...pair, 'good']] : [], round(c, 'kept')), ...(h > 2 && new Set([i, (i + 1) % h, k]).size === 3 ? { shape: { of: [c[i], c[(i + 1) % h], c[k]], tone: look === 'good' ? 'good' : 'now' } } : {}), tone: { gone: rest, now: [c[i], c[(i + 1) % h]], pair: [c[k]].filter((v) => v !== c[i] && v !== c[(i + 1) % h]) } } })
        yield { at: 'outline', say: `Only corners of the rope around all hikers can be the two. There ${h === 2 ? 'are 2, the ends of a line' : `are ${h}`}. Which corner lies opposite of which side?`, vars: { best }, plain: { points, lines: lines(round(c, 'pair')), tone: { gone: rest, pair: c } } }
        for (let i = 0; i < h; i++) {
          const a = points[c[i]], b = points[c[(i + 1) % h]], side = `Side ${name(a)} to ${name(b)}`
          for (;;) {
            const now = turn(a, b, points[c[j]]), next = turn(a, b, points[c[(j + 1) % h]])
            if (next <= now) break
            j = (j + 1) % h
            yield { at: 'grow', say: `${side}: with the tip in ${name(points[c[j]])} the doubled area is ${next}, more than ${now}. So this corner is farther from the side. Go on.`, vars: { i, j, area: next, best }, ...draw(i, j, 'now') }
          }
          const p = points[c[j]], d = Math.max(far(a, p), far(b, p)), more = d > best, stop = turn(a, b, points[c[(j + 1) % h]])
          if (more) { best = d; pair = far(a, p) >= far(b, p) ? [c[i], c[j]] : [c[(i + 1) % h], c[j]] }
          yield { at: 'measure', say: `${h > 2 ? `${side}: the next corner gives ${stop}, not more. Opposite lies ${name(p)}` : `From ${name(a)} and ${name(b)} to ${name(p)}`}, with ${far(a, p)} and ${far(b, p)} to the two ends. ${more ? `The best is now ${best}.` : `The best stays ${best}.`}`, vars: { i, j, area: stop, best }, ...draw(i, j, 'good') }
        }
        yield { at: 'end', say: `Every side had its turn. ${best ? `The farthest two are ${name(points[pair[0]])} and ${name(points[pair[1]])}` : 'All stand at one place'}: ${best}.`, vars: { best }, plain: { points, lines: lines(best ? [[...pair, 'good']] : [], round(c, 'kept')), tone: { gone: rest, good: pair } } }
        return best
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

def longest_call(hikers):
    places = sorted(hikers)
    c = chain(places) + chain(places[::-1])  #@ outline
    h = len(c)
    best, j = 0, 1
    for i in range(h):
        a, b = c[i], c[(i + 1) % h]
        while turn(a, b, c[(j + 1) % h]) > turn(a, b, c[j]):
            j = (j + 1) % h                  #@ grow
        for x, y in (a, b):
            best = max(best, (x - c[j][0]) ** 2 + (y - c[j][1]) ** 2)   #@ measure
    return best                              #@ end
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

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

function longestCall(hikers) {
  const places = [...hikers].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower = chain(places);
  const c = [...lower, ...chain(places.reverse())];   //@ outline
  const h = c.length;
  let best = 0, j = 1;
  for (let i = 0; i < h; i++) {
    const a = c[i], b = c[(i + 1) % h];
    while (turn(a, b, c[(j + 1) % h]) > turn(a, b, c[j])) {
      j = (j + 1) % h;                       //@ grow
    }
    for (const [x, y] of [a, b]) {
      const dx = x - c[j][0], dy = y - c[j][1];
      best = Math.max(best, dx * dx + dy * dy);   //@ measure
    }
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    return (long) (b[0] - a[0]) * (p[1] - a[1]) - (long) (b[1] - a[1]) * (p[0] - a[0]);
  }

  static long square(int[] a, int[] b) {
    long dx = a[0] - b[0], dy = a[1] - b[1];
    return dx * dx + dy * dy;
  }

  static void chain(int[][] places, List<int[]> corners) {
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

  static long longestCall(int[][] hikers) {
    int[][] places = hikers.clone();
    Arrays.sort(places, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    List<int[]> c = new ArrayList<>();
    chain(places, c);
    Collections.reverse(Arrays.asList(places));
    chain(places, c);                        //@ outline
    int h = c.size(), j = 1;
    long best = 0;
    for (int i = 0; i < h; i++) {
      int[] a = c.get(i), b = c.get((i + 1) % h);
      while (turn(a, b, c.get((j + 1) % h)) > turn(a, b, c.get(j))) {
        j = (j + 1) % h;                     //@ grow
      }
      best = Math.max(best, Math.max(square(a, c.get(j)), square(b, c.get(j))));   //@ measure
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Point = vector<int>;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

long long square(const Point& a, const Point& b) {
  long long dx = a[0] - b[0], dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

void chain(const vector<Point>& places, vector<Point>& corners) {
  vector<Point> kept;
  for (const Point& p : places) {
    while (kept.size() > 1 && turn(kept[kept.size() - 2], kept.back(), p) <= 0) {
      kept.pop_back();
    }
    kept.push_back(p);
  }
  corners.insert(corners.end(), kept.begin(), kept.end() - 1);
}

long long longestCall(const vector<vector<int>>& hikers) {
  vector<Point> places = hikers, c;
  sort(places.begin(), places.end());
  chain(places, c);
  reverse(places.begin(), places.end());
  chain(places, c);                          //@ outline
  int h = c.size(), j = 1;
  long long best = 0;
  for (int i = 0; i < h; i++) {
    const Point &a = c[i], &b = c[(i + 1) % h];
    while (turn(a, b, c[(j + 1) % h]) > turn(a, b, c[j])) {
      j = (j + 1) % h;                       //@ grow
    }
    best = max({best, square(a, c[j]), square(b, c[j])});   //@ measure
  }
  return best;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes to the farthest one twice from any start',
      js: `
function longestCall(hikers) {
  const square = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const farthest = (a) => hikers.reduce((best, p) => (square(a, p) > square(a, best) ? p : best), a);
  const one = farthest(hikers[0]);
  return square(one, farthest(one));
}
`,
    },
    {
      name: 'Compares only the outermost to the four sides',
      js: `
function longestCall(hikers) {
  let left = hikers[0], right = left, top = left, bottom = left;
  for (const p of hikers) {
    if (p[0] < left[0]) left = p;
    if (p[0] > right[0]) right = p;
    if (p[1] < bottom[1]) bottom = p;
    if (p[1] > top[1]) top = p;
  }
  let best = 0;
  for (const a of [left, right, top, bottom]) {
    for (const b of [left, right, top, bottom]) best = Math.max(best, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the two that are farthest from the middle',
      js: `
function longestCall(hikers) {
  const n = hikers.length;
  let mx = 0, my = 0;
  for (const [x, y] of hikers) { mx += x / n; my += y / n; }
  const away = ([x, y]) => (x - mx) ** 2 + (y - my) ** 2;
  const [a, b] = [...hikers].sort((p, q) => away(q) - away(p));
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
}
`,
    },
    {
      name: 'Leaves the opposite corner where it was at first',
      js: `
function longestCall(hikers) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const chain = (places) => {
    const kept = [];
    for (const p of places) {
      while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) kept.pop();
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  const places = [...hikers].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower = chain(places), c = [...lower, ...chain(places.reverse())], h = c.length;
  let best = 0, j = 1;
  for (let i = 0; i < h; i++) {
    const a = c[i], b = c[(i + 1) % h];
    if (turn(a, b, c[(j + 1) % h]) > turn(a, b, c[j])) j = (j + 1) % h;
    best = Math.max(best, (a[0] - c[j][0]) ** 2 + (a[1] - c[j][1]) ** 2);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going to the farthest one twice', text: 'In a tree of streets this trick is right: go to the farthest town from anywhere, and from there to the farthest one again. On a plain it is not. From (4, 1) it leads to (8, 6) and on to (1, 3), with 58 instead of 65.', wrong: 'Goes to the farthest one twice from any start', shows: { hikers: [[4, 1], [8, 6], [5, 4], [1, 3], [9, 2], [6, 3], [3, 7]] } },
    { title: 'Looking only left, right, up and down', text: 'The farthest two can lie on a slant. Then neither of them has to be the leftmost, the rightmost, the highest or the lowest one.', wrong: 'Compares only the outermost to the four sides', shows: { hikers: [[0, 4], [1, 1], [4, 0], [9, 5], [8, 8], [5, 9]] } },
    { title: 'Measuring from the middle', text: 'Two hikers can both be far from the middle and still stand close together, on the same side of the crowd.', wrong: 'Takes the two that are farthest from the middle', shows: { hikers: [[9, 9], [8, 9], [0, 1], [1, 2], [2, 0], [1, 1]] } },
    { title: 'Moving on only one corner per side', text: 'When the side changes, the opposite corner may have to move on by several corners, or by none. It needs a loop, not a single `if`. And both ends of the side have to be measured.', wrong: 'Leaves the opposite corner where it was at first', shows: { hikers: [[3, 0], [6, 0], [9, 3], [9, 6], [6, 9], [3, 9], [0, 6], [0, 3]] } },
    { title: 'Taking the root too early', text: 'A root is rounded, and two different distances can become equal. Compare the squares, and take the root once at the very end if somebody asks for the distance itself.' },
  ],
  questions: [
    { q: 'Why may the opposite corner never go back?', a: 'The sides of the outline turn step by step against the clock. The board on the other side turns with them, by the same angle, and rolls along the outline in the same direction. After one full turn both are back at the start.' },
    { q: 'Why can I not move on as long as the distance grows?', a: 'Because the distance from one corner to the others can grow, shrink and grow again along the outline. The distance from a side does not do that. It grows up to one place and shrinks after it, so the first stop is the right one.' },
    { q: 'What about points in space?', a: 'The argument with the outline still holds, but there is no simple walk around it any more. In practice you take the corners of the outline and rule out many pairs by boxes around groups of them.' },
    { q: 'What if the hikers move and I need the answer often?', a: 'If only one hiker moves, test whether they were a corner before or are one now. If neither is the case, nothing changes. Otherwise build the outline again, which is fast because the order from left to right hardly changes.' },
    { q: 'How do I get the two hikers and not only the distance?', a: 'Remember the two places whenever a larger square is found. If you need their numbers in the list, carry the number along with each place when you sort.' },
  ],
  related: ['smallest-fence-around-points', 'points-in-a-shape-without-dents', 'left-or-right-of-a-line'],
}
