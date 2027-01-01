const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
const name = (p) => `(${p[0]}, ${p[1]})`
const cell = (p) => `${p[0]}, ${p[1]}`
const sum = (a, b) => `${Math.abs(a[0] - b[0])}² + ${Math.abs(a[1] - b[1])}² = ${far(a, b)}`
const root = (v) => Math.round(Math.sqrt(v) * 10) / 10
// Lines given first win over the same line given again
const lines = (list) => { const seen = new Set(); return list.filter(([i, j]) => { const key = i < j ? `${i} ${j}` : `${j} ${i}`; return i !== j && !seen.has(key) && seen.add(key) }) }

export default {
  rank: 422,
  title: 'The two closest points',
  known: ['closest pair of points', 'divide and conquer', 'sweep line'],
  also: ['closest pair', 'minimum distance between two points', 'nearest two points'],
  level: 'hard',
  sections: ['sorting'],
  tags: ['geometry', 'divide and conquer', 'sorting'],
  topics: ['divide-conquer', 'sorting'],
  about: 'Halve the points by x, solve each half, then look for closer pairs only in a narrow strip.',

  task: [
    'A telescope has taken a picture of the night sky. `stars` holds the place of each star on it as `[x, y]`, in no special order. Two stars that stand very close together may belong to each other, so the closest two on the picture are looked for.',
    'Return the **square** of the smallest distance between any two stars. For (5, 3) and (7, 4) that is 2² + 1² = 5, so no root is needed. Two entries of the list can also be at exactly the same place. Then the answer is 0.',
  ],
  call: {
    name: 'closestStars',
    takes: { stars: { type: 'int[][]', label: 'Places of the stars', min: -30000000, max: 30000000, least: 2, upTo: 50000, wide: 2, most: 8 } },
    gives: 'long',
    valid: ({ stars }) => (stars.some((p) => p.length !== 2) ? 'Every place needs exactly two numbers, x and y.' : undefined),
  },
  examples: [
    { in: { stars: [[6, 9], [1, 1], [7, 4], [11, 7], [3, 8], [0, 6], [10, 1], [5, 3]] }, out: 5, why: '(7, 4) and (5, 3) are 2 apart in x and 1 in y. Between them in x there is another star, (6, 9), but it is far above.' },
    { in: { stars: [[2, 2], [8, 6], [2, 7], [8, 2]] }, out: 16, why: '(8, 6) and (8, 2) stand one above the other, 4 apart.' },
    { in: { stars: [[3, 3], [7, 1], [3, 3]] }, out: 0, why: 'The first and the last entry are at the same place.' },
  ],
  limits: [
    { is: '2 to 50,000 stars', so: 'There are 1.25 billion pairs. A sort and some looks per star take about a million steps.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'The square of a distance can have 16 digits. That needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'If two stars are already 10 apart in x alone, can their distance be less than 10?',
    'Sort by x and cut the picture into a left and a right half. Suppose you know the smallest distance in each half. Which pairs are missing?',
    'For the missing pairs only a narrow strip along the cut matters. How many stars can stand close together there, if those of one half keep their distance from each other?',
  ],
  asks: {
    views: { sky: { type: 'plane', label: 'the picture of the sky' } },
    *steps({ stars: points }) {
      yield { say: 'Eight stars on a picture. Which two of them are closest to each other?', sky: { points } }
      yield { say: '(6, 9) and (3, 8) are 3 apart in x and 1 in y. The square of their distance is 3² + 1² = 10.', sky: { points, lines: [[0, 4, 'now']], tone: { now: [0, 4] } } }
      yield { say: '(7, 4) and (5, 3) are closer: 2² + 1² = 5.', sky: { points, lines: [[0, 4, 'gone'], [2, 7, 'now']], tone: { now: [2, 7] } } }
      yield { say: 'No other two are as close as these. The answer is the square, 5.', sky: { points, lines: [[2, 7, 'good']], tone: { good: [2, 7] } } }
    },
  },
  cases: [
    { name: 'A third one between them, upside down', in: { stars: [[0, 1], [6, 6], [10, 8], [4, 9]] } },
    { name: 'A third one between them in y', in: { stars: [[5, 0], [6, 2], [9, 1], [0, 9]] } },
    { name: 'Two others between them in y', in: { stars: [[6, 6], [7, 0], [4, 2], [10, 1], [7, 3], [0, 9]] } },
    { name: 'All one above the other', in: { stars: [[4, 9], [4, 0], [4, 6], [4, 2], [4, 13]] } },
    { name: 'All side by side', in: { stars: [[12, 5], [0, 5], [7, 5], [3, 5]] } },
    { name: 'A square grid', in: { stars: [[0, 0], [3, 3], [6, 0], [0, 6], [6, 6], [3, 0], [0, 3], [6, 3]] } },
    { name: 'The same place far apart in the list', in: { stars: [[8, 2], [1, 7], [4, 4], [12, 9], [8, 2]] } },
    { name: 'All at one place', in: { stars: [[5, 5], [5, 5], [5, 5]] } },
    { name: 'Opposite ends of the picture', in: { stars: [[-30000000, -30000000], [30000000, 30000000]] } },
    { name: 'Close in x, far in y', in: { stars: [[4, 0], [5, 9], [6, 1], [7, 8], [1, 4], [11, 4]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    if (n) return { stars: r.list(n, () => [r.int(-30000000, 30000000), r.int(-30000000, 30000000)]) }
    const stars = r.list(r.int(2, 8), () => [r.int(0, 12), r.int(0, 9)])
    // Some lists get a double on purpose, most others lose theirs
    if (r.chance(0.25)) return { stars: r.shuffle([...stars.slice(-7), [...stars[0]]]) }
    return { stars: r.chance(0.15) ? stars : stars.filter((p, i) => stars.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i).concat([[r.int(13, 16), r.int(0, 9)]]).slice(-8) }
  },
  // Up to 3,000 stars one above the other, the rest spread to the right of them
  worst(n) {
    const h = Math.min(n, 3000)
    return { stars: range(0, n).map((i) => (i < h ? [0, ((i * 611) % h) * 19000 - 28500000] : [100000 + i * 590, ((i * 7919) % 50021) * 1000 - 25000000])) }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair of stars',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each star is compared with all that come after it in the list, about n² / 2 pairs.',
      idea: [
        'Take the first star and work out the squared distance to all others. Go on with the second one and all that come after it, and so on. Remember the smallest square.',
        'Comparing the squares is enough, because a smaller distance also has a smaller square.',
      ],
      right: 'Every pair is measured once. The remembered number is always the square of a real pair, and no pair is left out, so in the end it is the smallest one.',
      use: 'For up to some thousand points. It is short, and it shows whether a faster way is right.',
      views: { sky: { type: 'plane', label: 'one star and all that come after it' } },
      *steps({ stars: points }) {
        const n = points.length
        let best = Infinity, pair = null
        yield { at: 'start', say: 'The closest two are looked for. Begin with the first star and measure to every other one.', vars: {}, sky: { points, tone: { now: [0] } } }
        for (let i = 0; i < n - 1; i++) {
          let j = i + 1
          for (let k = i + 2; k < n; k++) if (far(points[i], points[k]) < far(points[i], points[j])) j = k
          const d = far(points[i], points[j]), more = d < best
          if (more) { best = d; pair = [i, j] }
          yield { at: more ? ['measure', 'better'] : 'measure', say: `From ${name(points[i])}, ${n - 1 - i === 1 ? `only ${name(points[j])} is left to measure` : `the nearest of the ${n - 1 - i} after it is ${name(points[j])}`}: ${sum(points[i], points[j])}. ${more ? 'The best so far.' : `Not less than ${best}.`}`, vars: { i, best }, sky: { points, lines: lines([[i, j, 'now'], [...pair, 'good'], ...range(i + 1, n).map((k) => [i, k, 'kept'])]), tone: { gone: range(0, i), now: [i, j] } } }
        }
        yield { at: 'end', say: `All ${(n * (n - 1)) / 2} pairs are measured. The closest two are ${name(points[pair[0]])} and ${name(points[pair[1]])}: ${best}.`, vars: { best }, sky: { points, lines: lines([[...pair, 'good']]), tone: { good: pair } } }
        return best
      },
      code: {
        python: `
def closest_stars(stars):
    best = None                              #@ start
    for i in range(len(stars)):
        x, y = stars[i]
        for j in range(i + 1, len(stars)):
            dx, dy = stars[j][0] - x, stars[j][1] - y
            square = dx * dx + dy * dy       #@ measure
            if best is None or square < best:
                best = square                #@ better
    return best                              #@ end
`,
        js: `
function closestStars(stars) {
  let best = Infinity;                       //@ start
  for (let i = 0; i < stars.length; i++) {
    const [x, y] = stars[i];
    for (let j = i + 1; j < stars.length; j++) {
      const dx = stars[j][0] - x, dy = stars[j][1] - y;
      const square = dx * dx + dy * dy;      //@ measure
      if (square < best) best = square;      //@ better
    }
  }
  return best;                               //@ end
}
`,
        java: `
class Solution {
  static long closestStars(int[][] stars) {
    long best = Long.MAX_VALUE;              //@ start
    for (int i = 0; i < stars.length; i++) {
      long x = stars[i][0], y = stars[i][1];
      for (int j = i + 1; j < stars.length; j++) {
        long dx = stars[j][0] - x, dy = stars[j][1] - y;
        long square = dx * dx + dy * dy;     //@ measure
        if (square < best) best = square;    //@ better
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

long long closestStars(const vector<vector<int>>& stars) {
  long long best = LLONG_MAX;                //@ start
  int n = stars.size();
  for (int i = 0; i < n; i++) {
    long long x = stars[i][0], y = stars[i][1];
    for (int j = i + 1; j < n; j++) {
      long long dx = stars[j][0] - x, dy = stars[j][1] - y;
      long long square = dx * dx + dy * dy;  //@ measure
      if (square < best) best = square;      //@ better
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'sort-and-stop-early',
      name: 'Sort by x and stop early',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For stars spread over the picture each one is compared with only a few others. But if many stand one above the other, the gap in x is always 0, and it is every pair again.',
      idea: [
        'The distance of two stars is at least as large as their gap in x. So a pair whose gap in x is already as large as the best distance needs no measuring.',
        'To use that, sort the stars by x. For each star go through the ones to the right of it, nearest in x first. As soon as the gap in x is too large, stop: all further ones have an even larger gap.',
      ],
      right: 'A pair is left out only if the square of its gap in x is not below the best square at that moment. The best square only gets smaller later, and the distance of the pair is not smaller than its gap. So no pair that is left out could have been the closest one.',
      use: 'In practice very often: few lines, and fast as long as the points do not stand above each other.',
      views: { sky: { type: 'plane', label: 'a star and those to the right of it' }, order: { type: 'row', label: 'x of the stars, sorted' } },
      *steps({ stars: points }) {
        const n = points.length, by = range(0, n).sort((i, j) => points[i][0] - points[j][0] || points[i][1] - points[j][1]), row = (tone) => ({ cells: by.map((i) => points[i][0]), tone })
        let best = Infinity, pair = null
        yield { at: 'sort', say: 'Sort the stars by x, from left to right. Then only stars that are close in this order can be close at all.', vars: {}, sky: { points }, order: row({}) }
        for (let a = 0; a < n - 1; a++) {
          const i = by[a], met = []
          let b = a + 1, found = false
          for (; b < n; b++) {
            const j = by[b]
            if ((points[j][0] - points[i][0]) ** 2 >= best) break
            met.push(b)
            if (far(points[i], points[j]) < best) { best = far(points[i], points[j]); pair = [i, j]; found = true }
          }
          const stop = b < n ? `${name(points[by[b]])} is ${points[by[b]][0] - points[i][0]} further right, ${(points[by[b]][0] - points[i][0]) ** 2} is not less than ${best}: stop.` : 'There is no star further right.'
          yield { at: [...(met.length ? ['measure'] : []), ...(b < n ? ['stop'] : [])].slice(0, 2).concat(met.length || b < n ? [] : ['measure']), say: `${name(points[i])}: ${met.length ? `${met.length} ${met.length > 1 ? 'stars are' : 'star is'} close enough in x to measure${found ? `, best square now ${best}` : ', none is closer'}. ` : ''}${stop}`, vars: { best }, sky: { points, lines: lines([[...pair, 'good'], ...met.map((k) => [i, by[k], 'now']), ...(b < n ? [[i, by[b], 'bad']] : [])]), tone: { gone: by.slice(0, a), now: [i], pair: met.map((k) => by[k]), bad: b < n ? [by[b]] : [] } }, order: row({ gone: range(0, a), now: [a], pair: met, bad: b < n ? [b] : [] }) }
        }
        yield { at: 'end', say: `The closest two are ${name(points[pair[0]])} and ${name(points[pair[1]])}: ${sum(points[pair[0]], points[pair[1]])}.`, vars: { best }, sky: { points, lines: lines([[...pair, 'good']]), tone: { good: pair } }, order: row({ good: pair.map((i) => by.indexOf(i)) }) }
        return best
      },
      code: {
        python: `
def closest_stars(stars):
    by_x = sorted(stars)                     #@ sort
    best = float("inf")
    for i, (x, y) in enumerate(by_x):
        for j in range(i + 1, len(by_x)):
            u, v = by_x[j]
            if (u - x) ** 2 >= best:
                break                        #@ stop
            best = min(best, (u - x) ** 2 + (v - y) ** 2)   #@ measure
    return best                              #@ end
`,
        js: `
function closestStars(stars) {
  const byX = [...stars].sort((a, b) => a[0] - b[0]);   //@ sort
  let best = Infinity;
  for (let i = 0; i < byX.length; i++) {
    const [x, y] = byX[i];
    for (let j = i + 1; j < byX.length; j++) {
      const dx = byX[j][0] - x, dy = byX[j][1] - y;
      if (dx * dx >= best) break;            //@ stop
      if (dx * dx + dy * dy < best) best = dx * dx + dy * dy;   //@ measure
    }
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long closestStars(int[][] stars) {
    int[][] byX = stars.clone();
    Arrays.sort(byX, (a, b) -> Integer.compare(a[0], b[0]));   //@ sort
    long best = Long.MAX_VALUE;
    for (int i = 0; i < byX.length; i++) {
      for (int j = i + 1; j < byX.length; j++) {
        long dx = byX[j][0] - byX[i][0], dy = byX[j][1] - byX[i][1];
        if (dx * dx >= best) break;          //@ stop
        best = Math.min(best, dx * dx + dy * dy);   //@ measure
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long closestStars(const vector<vector<int>>& stars) {
  vector<vector<int>> byX = stars;
  sort(byX.begin(), byX.end());              //@ sort
  long long best = LLONG_MAX;
  for (size_t i = 0; i < byX.size(); i++) {
    for (size_t j = i + 1; j < byX.size(); j++) {
      long long dx = byX[j][0] - byX[i][0], dy = byX[j][1] - byX[i][1];
      if (dx * dx >= best) break;            //@ stop
      best = min(best, dx * dx + dy * dy);   //@ measure
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'halves-and-a-strip',
      name: 'Two halves and a narrow strip between',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The list is halved about log₂ n times. On each level every star is merged once and compared with a few neighbours in the strip, never with more than seven.',
      idea: [
        'Sort by x and cut the stars into a left and a right half. Solve the same task for each half, by cutting it again, until only one star is left. Then you know the smallest distance d of all pairs that lie in one half.',
        'Only pairs with one star on each side are missing. Both stars of a closer pair must be less than d away from the cut. So look at this strip alone.',
        'Inside the strip sort by y. Go upwards, and compare each star with the ones below it, nearest first. Stop as soon as the gap in y is not less than d. The order by y is not sorted anew each time: two halves that are sorted by y can be merged in one walk.',
      ],
      right: [
        'The closest pair lies in the left half, in the right half, or across the cut. The first two are found by the halves themselves. In the third case both stars are in the strip, and their gap in y is less than d, so they are compared.',
        'Why so few comparisons? Take a star in the strip and the box below it, d high and d wide on each side of the cut. In each of the two squares the stars keep a distance of at least d from each other, so at most four fit into one, for instance in its corners. That makes at most seven others.',
      ],
      use: 'When the points may lie in any way, also in a line one above the other. Cutting and repairing along the cut is a pattern that helps in many tasks with points.',
      views: { sky: { type: 'plane', label: 'left half, right half, and the strip' }, order: { type: 'row', label: 'x of the stars, sorted' }, strip: { type: 'items', label: 'stars in the strip, from below' } },
      *steps({ stars: points }) {
        const n = points.length, by = range(0, n).sort((i, j) => points[i][0] - points[j][0] || points[i][1] - points[j][1])
        let best = Infinity, pair = null
        const draw = (lo, mid, hi, { more = [], tone = {}, cells = [], look = {} } = {}) => ({
          sky: { points, lines: lines([...more, ...(pair ? [[...pair, 'good']] : [])]), tone: { gone: by.filter((_, k) => k < lo || k >= hi), ...tone } },
          order: { cells: by.map((i) => points[i][0]), tone: { gone: range(0, n).filter((k) => k < lo || k >= hi) }, span: { left: [lo, mid - 1], right: [mid, hi - 1] } },
          strip: { cells: cells.map((i) => cell(points[i])), tone: look },
        })
        yield { at: 'sort', say: 'Sort the stars by x. Cut the list in the middle, find the closest pair in each half, and then look for pairs across the cut.', vars: {}, ...draw(0, Math.floor(n / 2), n) }
        function* solve(lo, hi) {
          if (hi - lo === 1) return [by[lo]]
          const mid = Math.floor((lo + hi) / 2), cut = points[by[mid]][0], halves = { pair: by.slice(lo, mid), kept: by.slice(mid, hi) }
          if (hi - lo > 2) yield { at: 'cut', say: `${hi - lo} stars from x = ${points[by[lo]][0]} to x = ${points[by[hi - 1]][0]}. Cut them at x = ${cut}: ${mid - lo} on the left, ${hi - mid} on the right. Solve both halves first.`, vars: { cut, ...(pair && { best }) }, ...draw(lo, mid, hi, { tone: halves }) }
          const left = yield* solve(lo, mid), right = yield* solve(mid, hi)
          const both = [...left, ...right].sort((i, j) => points[i][1] - points[j][1]), strip = []
          if (hi - lo > 2) {
            const near = both.filter((i) => (points[i][0] - cut) ** 2 < best)
            yield { at: 'strip', say: `Both halves are done, the best square is ${best}. A closer pair across the cut must be less than √${best} ${Number.isInteger(Math.sqrt(best)) ? '=' : '≈'} ${root(best)} away from x = ${cut}. ${near.length ? `${near.length} ${near.length > 1 ? 'stars are' : 'star is'} in this strip.` : 'No star is.'}`, vars: { cut, best }, ...draw(lo, mid, hi, { tone: { ...halves, pair: halves.pair.filter((i) => !near.includes(i)), kept: halves.kept.filter((i) => !near.includes(i)), now: near }, cells: near }) }
          }
          for (const p of both) {
            if ((points[p][0] - cut) ** 2 >= best) {
              if (hi - lo === 2) yield { at: 'strip', say: `Only ${name(points[by[lo]])} and ${name(points[by[lo + 1]])} are in this part. In x alone they are ${points[by[lo + 1]][0] - points[by[lo]][0]} apart, too far to beat ${best}.`, vars: { best }, ...draw(lo, mid, hi, { more: [[by[lo], by[lo + 1], 'bad']], tone: { bad: [by[lo], by[lo + 1]] } }) }
              continue
            }
            let met = 0
            for (let k = strip.length - 1; k >= 0; k--) {
              const q = strip[k], dy = points[p][1] - points[q][1]
              if (dy ** 2 >= best) {
                if (!met) yield { at: 'stop', say: `${name(points[p])}: the next one below, ${name(points[q])}, is ${dy} lower. ${dy}² = ${dy ** 2} is not less than ${best}, so nothing further down can be closer.`, vars: { cut, best }, ...draw(lo, mid, hi, { more: [[p, q, 'bad']], tone: { now: [p], bad: [q] }, cells: [...strip, p], look: { now: [strip.length], bad: [k] } }) }
                break
              }
              met++
              const d = far(points[p], points[q]), more = d < best, was = best
              if (more) { best = d; pair = [q, p] }
              yield { at: 'measure', say: `${hi - lo === 2 ? 'Only two stars are in this part' : `${name(points[p])} and ${name(points[q])} below it`}: ${sum(points[p], points[q])}. ${more ? was === Infinity ? 'The first square to beat.' : `Less than ${was}, the new best.` : `Not less than ${best}.`}`, vars: { cut, best }, ...draw(lo, mid, hi, { more: more ? [] : [[p, q, 'now']], tone: more ? { good: [p, q] } : { now: [p], pair: [q] }, cells: [...strip, p], look: more ? { good: [strip.length, k] } : { now: [strip.length], pair: [k] } }) }
            }
            strip.push(p)
          }
          return both
        }
        yield* solve(0, n)
        yield { at: 'end', say: `Both halves and the strip are done. The closest two are ${name(points[pair[0]])} and ${name(points[pair[1]])}, and the answer is ${best}.`, vars: { best }, ...draw(0, Math.floor(n / 2), n, { tone: { good: pair } }) }
        return best
      },
      code: {
        python: `
def closest_stars(stars):
    by_x = sorted(stars)                     #@ sort
    best = float("inf")

    def solve(lo, hi):                       # gives back the stars as (y, x), sorted by y
        nonlocal best
        if hi - lo == 1:
            return [(by_x[lo][1], by_x[lo][0])]
        mid = (lo + hi) // 2                 #@ cut
        cut = by_x[mid][0]
        both = solve(lo, mid) + solve(mid, hi)
        both.sort()                          # two sorted parts, joined in one walk
        strip = []
        for y, x in both:
            if (x - cut) ** 2 >= best:       #@ strip
                continue
            for v, u in reversed(strip):
                if (y - v) ** 2 >= best:
                    break                    #@ stop
                best = min(best, (x - u) ** 2 + (y - v) ** 2)   #@ measure
            strip.append((y, x))
        return both

    solve(0, len(by_x))
    return best                              #@ end
`,
        js: `
function closestStars(stars) {
  const byX = [...stars].sort((a, b) => a[0] - b[0]);   //@ sort
  let best = Infinity;

  function solve(lo, hi) {                   // gives back the stars sorted by y
    if (hi - lo === 1) return [byX[lo]];
    const mid = (lo + hi) >> 1;              //@ cut
    const cut = byX[mid][0], left = solve(lo, mid), right = solve(mid, hi);
    const both = [], strip = [];
    let i = 0, j = 0;
    while (i < left.length || j < right.length) {
      const fromLeft = j === right.length || (i < left.length && left[i][1] <= right[j][1]);
      both.push(fromLeft ? left[i++] : right[j++]);
    }
    for (const [x, y] of both) {
      if ((x - cut) ** 2 >= best) continue;  //@ strip
      for (let k = strip.length - 1; k >= 0; k--) {
        const dx = x - strip[k][0], dy = y - strip[k][1];
        if (dy * dy >= best) break;          //@ stop
        best = Math.min(best, dx * dx + dy * dy);   //@ measure
      }
      strip.push([x, y]);
    }
    return both;
  }

  solve(0, byX.length);
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long best;

  // Afterwards the stars from lo to hi - 1 are sorted by y
  static void solve(int[][] stars, int[][] spare, int lo, int hi) {
    if (hi - lo == 1) return;
    int mid = (lo + hi) / 2;                 //@ cut
    long cut = stars[mid][0];
    solve(stars, spare, lo, mid);
    solve(stars, spare, mid, hi);
    int i = lo, j = mid;
    for (int k = lo; k < hi; k++) {
      boolean fromLeft = j == hi || (i < mid && stars[i][1] <= stars[j][1]);
      spare[k] = fromLeft ? stars[i++] : stars[j++];
    }
    System.arraycopy(spare, lo, stars, lo, hi - lo);
    int size = 0;                            // spare now holds the strip
    for (int k = lo; k < hi; k++) {
      int[] p = stars[k];
      if ((p[0] - cut) * (p[0] - cut) >= best) continue;   //@ strip
      for (int s = size - 1; s >= 0; s--) {
        long dx = p[0] - spare[s][0], dy = p[1] - spare[s][1];
        if (dy * dy >= best) break;          //@ stop
        best = Math.min(best, dx * dx + dy * dy);   //@ measure
      }
      spare[size++] = p;
    }
  }

  static long closestStars(int[][] stars) {
    int[][] byX = stars.clone();
    Arrays.sort(byX, (a, b) -> Integer.compare(a[0], b[0]));   //@ sort
    best = Long.MAX_VALUE;
    solve(byX, new int[byX.length][], 0, byX.length);
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

using Star = pair<int, int>;                 // x and y
long long best;

// Afterwards the stars from lo to hi - 1 are sorted by y
void solve(vector<Star>& stars, int lo, int hi) {
  if (hi - lo == 1) return;
  int mid = (lo + hi) / 2;                   //@ cut
  long long cut = stars[mid].first;
  solve(stars, lo, mid);
  solve(stars, mid, hi);
  auto at = stars.begin();
  inplace_merge(at + lo, at + mid, at + hi,
                [](const Star& a, const Star& b) { return a.second < b.second; });
  vector<Star> strip;
  for (int k = lo; k < hi; k++) {
    Star p = stars[k];
    if ((p.first - cut) * (p.first - cut) >= best) continue;   //@ strip
    for (int s = (int)strip.size() - 1; s >= 0; s--) {
      long long dx = p.first - strip[s].first, dy = p.second - strip[s].second;
      if (dy * dy >= best) break;            //@ stop
      best = min(best, dx * dx + dy * dy);   //@ measure
    }
    strip.push_back(p);
  }
}

long long closestStars(const vector<vector<int>>& stars) {
  vector<Star> byX;
  for (const auto& p : stars) byX.push_back({p[0], p[1]});
  sort(byX.begin(), byX.end());              //@ sort
  best = LLONG_MAX;
  solve(byX, 0, byX.size());
  return best;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only neighbours in the order of x',
      js: `
function closestStars(stars) {
  const byX = [...stars].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let best = Infinity;
  for (let i = 1; i < byX.length; i++) {
    best = Math.min(best, (byX[i][0] - byX[i - 1][0]) ** 2 + (byX[i][1] - byX[i - 1][1]) ** 2);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the pairs across the cut',
      js: `
function closestStars(stars) {
  const byX = [...stars].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  function solve(lo, hi) {
    let best = Infinity;
    if (hi - lo <= 3) {
      for (let i = lo; i < hi; i++) {
        for (let j = i + 1; j < hi; j++) best = Math.min(best, (byX[i][0] - byX[j][0]) ** 2 + (byX[i][1] - byX[j][1]) ** 2);
      }
      return best;
    }
    const mid = (lo + hi) >> 1;
    return Math.min(solve(lo, mid), solve(mid, hi));
  }
  return solve(0, byX.length);
}
`,
    },
    {
      name: 'Compares each star in the strip only with the next one',
      js: `
function closestStars(stars) {
  const byX = [...stars].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let best = Infinity;
  function solve(lo, hi) {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1, cut = byX[mid][0];
    solve(lo, mid);
    solve(mid, hi);
    const strip = byX.slice(lo, hi).filter((p) => (p[0] - cut) ** 2 < best).sort((a, b) => a[1] - b[1]);
    for (let i = 1; i < strip.length; i++) {
      best = Math.min(best, (strip[i][0] - strip[i - 1][0]) ** 2 + (strip[i][1] - strip[i - 1][1]) ** 2);
    }
  }
  solve(0, byX.length);
  return best;
}
`,
    },
    {
      name: 'Takes two stars at one place for the same star',
      js: `
function closestStars(stars) {
  const byX = [...stars].sort((a, b) => a[0] - b[0]);
  let best = Infinity;
  for (let i = 0; i < byX.length; i++) {
    for (let j = i + 1; j < byX.length; j++) {
      const dx = byX[j][0] - byX[i][0], dy = byX[j][1] - byX[i][1];
      if (dx * dx >= best) break;
      const square = dx * dx + dy * dy;
      if (square > 0 && square < best) best = square;
    }
  }
  return best === Infinity ? 0 : best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting neighbours in the order of x', text: 'After sorting by x two close stars need not stand side by side in the list. A star far above or below can lie between them. Go on to the right until the gap in x alone is too large.', wrong: 'Compares only neighbours in the order of x', shows: { stars: [[6, 9], [1, 1], [7, 4], [11, 7], [3, 8], [0, 6], [10, 1], [5, 3]] } },
    { title: 'Only putting the two halves together', text: 'The smaller result of the two halves is not the answer. The cut can run right between the two closest stars, and then neither half has seen this pair.', wrong: 'Forgets the pairs across the cut', shows: { stars: [[6, 9], [1, 1], [7, 4], [11, 7], [3, 8], [0, 6], [10, 1], [5, 3]] } },
    { title: 'Looking at one neighbour in the strip', text: 'In the strip too, a third star can stand between the two in the order of y, further left or right. Compare with all below until the gap in y is too large. It is never more than seven.', wrong: 'Compares each star in the strip only with the next one', shows: { stars: [[5, 0], [6, 2], [9, 1], [0, 9]] } },
    { title: 'Leaving out a distance of 0', text: 'To keep a star from being compared with itself, compare places in the list, not coordinates. Two entries at the same place are two stars, and their distance is 0.', wrong: 'Takes two stars at one place for the same star', shows: { stars: [[3, 3], [7, 1], [3, 3]] } },
    { title: 'Sorting the strip from scratch', text: 'If each strip is sorted anew, the answer is right, but it costs O(n log² n). Let every call give back its stars sorted by y, then the next one only has to merge two sorted lists.' },
  ],
  questions: [
    { q: 'Why can only four stars stand in one square?', a: 'Cut the square with side d into four smaller ones. Two places in one of them are at most about 0.7 · d apart. The stars of one half have a distance of at least d, so there is at most one star in each of the four.' },
    { q: 'Is there a way without halving?', a: 'Yes. Move an upright line from left to right and keep the stars that are less than d behind it in a structure sorted by y. Each new star asks only for those up to d above and below. This takes O(n log n) as well, but needs a sorted set.' },
    { q: 'Can it be done in linear time?', a: 'On average, yes. Take the stars in random order and put them into a grid whose cells are as wide as the best distance. A new star only looks at its own cell and the eight around it. If the best distance gets smaller, build the grid anew.' },
    { q: 'What if I want the nearest star for each star?', a: 'That is a different task, because the answer is a whole list. A grid helps there, or a tree that cuts the plane in x and y by turns.' },
    { q: 'Why does the best square carry over from the left half to the right one?', a: 'It only makes the strips narrower. Whatever is found anywhere is a real pair, so nothing that is farther apart has to be looked at any more. The answer would be the same without it.' },
  ],
  related: ['two-points-that-are-farthest-apart'],
}
