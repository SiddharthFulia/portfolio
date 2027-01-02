const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const some = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const put = (v) => (v < 0 ? `(−${-v})` : `${v}`)
// Different places, as many as wanted
function places(r, n, one) {
  const seen = new Set(), list = []
  while (list.length < n) { const p = one(), key = p.join(); if (!seen.has(key)) { seen.add(key); list.push(p) } }
  return list
}
// All whole places on a circle around (0, 0), given the square of its radius
const ring = (square) => range(0, Math.floor(Math.sqrt(square)) + 1).flatMap((x) => { const y = Math.round(Math.sqrt(square - x * x)); return x * x + y * y !== square ? [] : [[x, y], [-x, y], [x, -y], [-x, -y]].filter((p, i, all) => all.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i) })
const plate = (holes, { lines = [], tone = {}, shape } = {}) => ({ points: holes, lines, tone, ...(shape ? { shape } : {}) })
const PLATE = { plate: { type: 'plane', label: 'the steel plate with its holes' } }

export default {
  rank: 30014,
  title: 'Rectangles in any position',
  known: ['diagonals of a rectangle', 'hash map of midpoints'],
  also: ['minimum area rectangle from points, any orientation', 'slanted rectangles among points', 'smallest rotated rectangle from points'],
  level: 'hard',
  sections: ['hashing'],
  parts: { geometry: 'rectangles', hashing: 'two-sum' },
  tags: ['geometry', 'hash map', 'maths'],
  topics: [],
  about: 'Find the smallest rectangle with its four corners among 1,000 points, also if it stands slanted.',

  task: [
    'A steel plate has small holes at the places `holes`, each one `[x, y]`, no two at the same place. A cover in the shape of a rectangle is to be screwed on, with one screw in each of its four corners. So there has to be a hole under every corner.',
    'The cover may lie in any direction, upright or slanted. Holes under its inside or its edge do not matter.',
    'Return the area of the smallest cover that fits, or `0` if none fits. This area is always a whole number.',
  ],
  call: {
    name: 'smallestCover',
    takes: { holes: { type: 'int[][]', label: 'Places of the holes', min: -2500, max: 2500, least: 1, upTo: 1000, wide: 2, most: 8 } },
    gives: 'int',
    valid({ holes }) {
      if (holes.some((p) => p.length !== 2)) return 'Every hole needs exactly two numbers, x and y.'
      if (new Set(holes.map(String)).size < holes.length) return 'No two holes may be at the same place.'
    },
  },
  examples: [
    { in: { holes: [[7, 6], [2, 2], [1, 0], [2, 6], [7, 2], [3, 0], [6, 4]] }, out: 10, why: 'Two covers fit: an upright one with 5 · 4 = 20, and a slanted one on (3, 0), (7, 2), (6, 4) and (2, 2) with 10.' },
    { in: { holes: [[0, 0], [4, 1], [6, 4], [2, 3], [8, 0]] }, out: 0, why: 'The first four form a slanted shape with equal opposite sides, but without a right angle.' },
    { in: { holes: [[2, 0], [4, 3], [1, 5], [-1, 2]] }, out: 13, why: 'A square that stands on a corner. Its side is a root, its area is 2² + 3² = 13.' },
  ],
  limits: [
    { is: '1 to 1,000 holes', so: 'There are half a million pairs, but 166 million groups of three and 41 billion groups of four.' },
    { is: 'x and y from -2,500 to 2,500', so: 'Sums and squares of a pair fit into one whole number below 9 quadrillion. That makes a quick key, also in JavaScript.' },
  ],
  hints: [
    'How do you tell a rectangle from its two diagonals alone, without looking at its sides or angles?',
    'The diagonals of a rectangle have the same middle and the same length. Every pair of holes is a diagonal that may find a partner.',
    'Put all pairs into groups, by middle and length. Any two pairs in one group make a rectangle. To stay with whole numbers, take the sum of both places for the middle, and the square for the length.',
  ],
  asks: {
    views: PLATE,
    *steps({ holes }) {
      yield { say: 'A steel plate with seven holes. Under each corner of the cover there has to be one.', plate: plate(holes) }
      yield { say: 'These four fit. The cover lies upright and has an area of 5 · 4 = 20.', plate: plate(holes, { shape: { of: [1, 4, 0, 3], tone: 'now' }, tone: { now: [0, 1, 3, 4] } }) }
      yield { say: 'These four form a smaller shape, with opposite sides of the same length. But its corners are not right angles.', plate: plate(holes, { shape: { of: [2, 1, 0, 6], tone: 'bad' }, tone: { bad: [0, 1, 2, 6] } }) }
      yield { say: 'And here is a slanted cover with an area of 10. No smaller one fits, so the answer is 10.', plate: plate(holes, { shape: { of: [5, 4, 6, 1], tone: 'good' }, tone: { good: [1, 4, 5, 6] } }) }
    },
  },
  hidden: [
    { name: 'A single hole', in: { holes: [[4, -1]] }, breaks: 'Starting with a huge number and returning it. With a single hole no cover fits, and the answer is 0.' },
    { name: 'Equal diagonals, other middles', in: { holes: [[0, 0], [8, 0], [6, 3], [2, 3]] }, breaks: 'Comparing the lengths of the diagonals only. They are equal here, but they cross beside their middles.', catches: ['Takes equal diagonals without their middles'] },
    { name: 'Half a step aside', in: { holes: [[4, 4], [0, 1], [4, 0], [1, 4]] }, breaks: 'Cutting the middle down to whole places. The two middles are (2, 2.5) and (2.5, 2), and both would become (2, 2).', catches: ['Cuts the middle down to whole places'] },
    { name: 'Upright and alone', in: { holes: [[-3, -2], [4, 5], [4, -2], [-3, 5], [0, 1]] }, breaks: 'Code for slanted covers only, which divides by a slope. Here everything is upright: 7 · 7 = 49.' },
    { name: 'The smaller one comes last', in: { holes: [[0, 0], [9, 0], [9, 6], [0, 6], [3, 1], [5, 2], [4, 4], [2, 3]] }, breaks: 'Stopping at the first cover that fits. It has 54, a slanted one further on has only 5.', catches: ['Returns the first cover it finds', 'Looks at upright covers only'] },
    { name: 'Two covers with one middle', in: { holes: [[2, 0], [4, 6], [0, 2], [6, 4], [0, 4], [6, 2]] }, breaks: 'Keeping only one diagonal for each middle and length. Three diagonals share both here, and the last two make the smallest cover.', catches: ['Keeps one diagonal for each group'] },
    { name: 'Eight holes on one circle', in: { holes: [[10, 5], [0, 5], [8, 9], [2, 1], [9, 8], [1, 2], [5, 10], [5, 0]] }, breaks: 'Only the first diagonal of a group as a partner. It gives 30 at best, while the second and the third one give 14.', catches: ['Keeps one diagonal for each group', 'Returns the first cover it finds'] },
    { name: 'An area a hair below', in: { holes: [[0, 0], [2, 3], [-3, 2], [-1, 5], [10, 10]] }, breaks: 'Multiplying two roots. The sides are √13 each, and their product comes out as 12.999999999999998.', catches: ['Cuts off the decimals of the area'] },
    { name: 'The corners of the largest plate', in: { holes: [[2500, 2500], [-2500, 2500], [-2500, -2500], [2500, -2500], [4, 4], [0, 1], [4, 0], [1, 4]] }, breaks: 'Keys that are too tight, and shapes that are almost a cover. The square of the long diagonal is 50 million, the area 25 million.', catches: ['Takes equal diagonals without their middles', 'Cuts the middle down to whole places'] },
    { name: 'Thirty-two holes in a ring', size: 32, make: (r, n) => ({ holes: r.shuffle(ring(1105)).slice(0, n) }), breaks: 'Comparing each diagonal with one other only. All 16 long diagonals cross in the middle and are equally long.', catches: ['Keeps one diagonal for each group', 'Returns the first cover it finds'] },
    { name: 'A hundred and fifty holes', size: 150, make: (r, n) => ({ holes: places(r, n, () => [r.int(-60, 60), r.int(-60, 60)]) }), breaks: 'Shapes that are almost rectangles. Hundreds of pairs share a middle or a length here, few share both.', catches: ['Takes every shape with one middle', 'Takes equal diagonals without their middles', 'Cuts the middle down to whole places'] },
    { name: 'Largest size, a slanted grid', size: 1000, make: (r, n) => ({ holes: r.shuffle(range(0, n).map((k) => { const i = k % 50, j = Math.floor(k / 50); return [i * 74 - j * 3 - 1800, i * 3 + j * 74 - 1100] })) }), want: () => 5485, breaks: 'Trying three holes at a time, half a billion cases. Thousands of covers fit, and no side of the smallest one is upright.', catches: ['corner-and-look-up: python', 'Looks at upright covers only', 'Returns the first cover it finds'], near: ['corner-and-look-up: js, java, cpp'] },
    { name: 'Largest size, rings around one middle', size: 1000, make: (r, n) => ({ holes: r.shuffle([5928325, 5663125, 5110625, 4005625, 6105125, 5889650, 5729425].flatMap(ring).slice(0, n)) }), breaks: 'Keeping too little of a group. Hundreds of diagonals cross in (0, 0), and up to 96 of them are equally long.', catches: ['corner-and-look-up: python', 'Returns the first cover it finds'], near: ['corner-and-look-up: js, java, cpp'] },
    { name: 'Largest size, all on one line', size: 1000, make: (r, n) => ({ holes: r.shuffle(range(0, n).map((i) => [3 * i - 2248, 2 * i - 1499])) }), want: () => 0, breaks: 'Shapes without any area. Many pairs have the same middle or the same length, but no cover fits.', catches: ['corner-and-look-up: python'], near: ['corner-and-look-up: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Anything beyond the pairs. Most of the half a million pairs are alone in their group.', catches: ['corner-and-look-up: python'], near: ['corner-and-look-up: js, java, cpp'] },
  ],
  random(r, n) {
    if (n) return { holes: places(r, n, () => [r.int(-2500, 2500), r.int(-2500, 2500)]) }
    // One or two rectangles are put in most of the time
    const list = [], add = (p) => { if (list.length < 8 && p.every((v) => v >= 0 && v <= 11) && !list.some((q) => q[0] === p[0] && q[1] === p[1])) list.push(p) }
    // Sometimes three or four diagonals with the same length cross in one place
    const [u, v] = [5, r.int(5, 6)], star = r.chance(0.35) ? r.shuffle([[5, 0], [0, 5], [3, 4], [4, 3], [3, -4], [4, -3]]).slice(0, r.int(3, 4)) : []
    star.forEach(([a, b]) => { add([u + a, v + b]); add([u - a, v - b]) })
    for (const _ of range(0, star.length ? 0 : r.int(0, 2))) {
      const [x, y, a, b, k] = [r.int(0, 6), r.int(0, 6), r.int(1, 4), r.int(0, 2), r.int(1, 2)], all = [[x, y], [x + a, y + b], [x - k * b, y + k * a], [x + a - k * b, y + b + k * a]]
      if (all.every((p) => p.every((v) => v >= 0 && v <= 9))) all.forEach(add)
    }
    const more = Math.min(8, list.length + r.int(1, 4))
    while (list.length < more) add([r.int(0, 8), r.int(0, 8)])
    return { holes: r.shuffle(list) }
  },
  worst: (n) => ({ holes: range(0, n).map((k) => { const w = Math.ceil(Math.sqrt(n)), i = k % w, j = Math.floor(k / w); return [i * 20 - j * 10, i * 10 + j * 20] }) }),

  approaches: [
    {
      id: 'corner-and-look-up',
      name: 'Find a right angle and look up the fourth corner',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Each of the n holes is a corner once, with all n² / 2 pairs of others. That is half a billion cases for 1,000 holes, and each one needs two products.',
      idea: [
        'Three corners settle a rectangle. So take each hole as a corner, and each pair of other holes as the two next to it. The corner fits if the ways to them stand at a right angle, which means that `p · r + q · s` is 0 for the ways (p, q) and (r, s).',
        'The fourth corner lies opposite: walk both ways one after the other. Whether there is a hole is a question for a set.',
        'The area is the cross product `p · s − q · r` without its sign. That is a whole number, although the sides may be roots.',
      ],
      right: 'A shape of four corners with equal opposite sides and one right angle is a rectangle, and the fourth place is chosen so that opposite sides are equal. Each rectangle is found, as its corners are tried in every role. The cross product of its two sides is its area.',
      use: 'For a few hundred holes, and whenever the corners themselves are wanted and the code has to be short.',
      views: PLATE,
      *steps({ holes }) {
        const n = holes.length, there = new Map(holes.map((p, i) => [p.join(), i]))
        let best = 0
        yield { at: 'begin', say: `Put all ${n} places into a set. Then take each hole as a corner and look for right angles there.`, vars: { best }, plate: plate(holes) }
        for (let c = 0; c < n; c++) {
          const [x, y] = holes[c]
          let any = false
          for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
            if (i === c || j === c) continue
            const p = holes[i][0] - x, q = holes[i][1] - y, r = holes[j][0] - x, s = holes[j][1] - y
            if (p * r + q * s !== 0) continue
            any = true
            const last = [holes[i][0] + holes[j][0] - x, holes[i][1] + holes[j][1] - y], k = there.get(last.join())
            const lines = [[c, i, 'now'], [c, j, 'now']]
            if (k === undefined) { yield { at: 'look', say: `Right angle at ${name(holes[c])}, towards ${name(holes[i])} and ${name(holes[j])}. But there is no hole at ${name(last)}.`, vars: { best }, plate: plate(holes, { lines, tone: { now: [c], pair: [i, j] } }) }; continue }
            const area = Math.abs(p * s - q * r), better = best === 0 || area < best
            if (better) best = area
            yield { at: ['look', 'area', ...(better ? ['best'] : [])], say: `Right angle at ${name(holes[c])}, towards ${name(holes[i])} and ${name(holes[j])}. ${name(last)} is a hole too. Area ${area}${better ? ', the smallest so far' : ''}.`, vars: { area, best }, plate: plate(holes, { lines, shape: { of: [c, i, k, j], tone: better ? 'good' : 'pair' }, tone: { now: [c], [better ? 'good' : 'pair']: [i, j, k] } }) }
          }
          if (!any && n <= 8) yield { at: 'corner', say: `No two ways from ${name(holes[c])} to other holes stand at a right angle.`, vars: { best }, plate: plate(holes, { tone: { now: [c] } }) }
        }
        yield { at: 'end', say: best ? `Every hole was a corner once. The smallest cover has an area of ${best}.` : 'Every hole was a corner once, and no cover fits. The answer is 0.', vars: { best }, plate: plate(holes) }
        return best
      },
      code: {
        python: `
def smallest_cover(holes):
    there = {(x, y) for x, y in holes}                       #@ begin
    best = 0                                                 #@ begin
    for x, y in holes:                                       #@ corner
        ways = [(u - x, v - y) for u, v in holes if u != x or v != y]
        for i, (p, q) in enumerate(ways):
            for r, s in ways[:i]:
                if p * r + q * s == 0 and (x + p + r, y + q + s) in there:  #@ look
                    area = abs(p * s - q * r)                #@ area
                    if best == 0 or area < best:
                        best = area                          #@ best
    return best                                              #@ end
`,
        js: `
function smallestCover(holes) {
  const key = (x, y) => x * 20001 + y;
  const there = new Set(holes.map(([x, y]) => key(x, y)));   //@ begin
  let best = 0;                                              //@ begin
  for (const [x, y] of holes) {                              //@ corner
    const others = holes.filter(([u, v]) => u !== x || v !== y);
    const ways = others.map(([u, v]) => [u - x, v - y]);
    for (let i = 0; i < ways.length; i++) {
      const p = ways[i][0], q = ways[i][1];
      for (let j = 0; j < i; j++) {
        const r = ways[j][0], s = ways[j][1];
        if (p * r + q * s === 0 && there.has(key(x + p + r, y + q + s))) {  //@ look
          const area = Math.abs(p * s - q * r);              //@ area
          if (best === 0 || area < best) {
            best = area;                                     //@ best
          }
        }
      }
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestCover(int[][] holes) {
    int n = holes.length, best = 0;                          //@ begin
    Set<Integer> there = new HashSet<>();
    for (int[] h : holes) there.add(h[0] * 20001 + h[1]);    //@ begin
    for (int[] c : holes) {                                  //@ corner
      for (int i = 0; i < n; i++) {
        int p = holes[i][0] - c[0], q = holes[i][1] - c[1];
        if (p == 0 && q == 0) continue;
        for (int j = 0; j < i; j++) {
          int r = holes[j][0] - c[0], s = holes[j][1] - c[1];
          if (p * r + q * s != 0 || (r == 0 && s == 0)) continue;
          if (there.contains((c[0] + p + r) * 20001 + c[1] + q + s)) {  //@ look
            int area = Math.abs(p * s - q * r);              //@ area
            if (best == 0 || area < best) {
              best = area;                                   //@ best
            }
          }
        }
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <unordered_set>
#include <vector>
using namespace std;

int smallestCover(const vector<vector<int>>& holes) {
  int n = holes.size(), best = 0;                            //@ begin
  unordered_set<int> there;
  for (const auto& h : holes) there.insert(h[0] * 20001 + h[1]);  //@ begin
  for (const auto& c : holes) {                              //@ corner
    for (int i = 0; i < n; i++) {
      int p = holes[i][0] - c[0], q = holes[i][1] - c[1];
      if (p == 0 && q == 0) continue;
      for (int j = 0; j < i; j++) {
        int r = holes[j][0] - c[0], s = holes[j][1] - c[1];
        if (p * r + q * s != 0 || (r == 0 && s == 0)) continue;
        if (there.count((c[0] + p + r) * 20001 + c[1] + q + s)) {  //@ look
          int area = abs(p * s - q * r);                     //@ area
          if (best == 0 || area < best) {
            best = area;                                     //@ best
          }
        }
      }
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'group-the-diagonals',
      name: 'Group all pairs by middle and length',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'Each of the n² / 2 pairs goes into one group and meets those that are there already. Every such meeting is a rectangle, and n points never form more than about n² · log n of them.',
      idea: [
        'Look at the diagonals instead of the sides. In a rectangle they have the same middle and the same length. And the other way round: two lines with the same middle and the same length are always the diagonals of a rectangle.',
        'So every pair of holes is a diagonal. Put it into a group by the sum of both places, which is twice the middle, and the square of its length. All three are whole numbers, and together they make one key.',
        'A new diagonal forms a rectangle with each one that is in its group already. Its area is half the cross product of both diagonals. The groups are chains here: `last` knows the newest diagonal of each group, `before` the one that came in before it.',
      ],
      right: 'Two lines that halve each other are the diagonals of a shape with equal opposite sides. If they are equally long as well, all four corners have the same distance from the middle, so they lie on a circle around it. Each corner then sees a diameter, and that is always a right angle. Every rectangle has two diagonals, and the later one of both finds the earlier one in its group.',
      use: 'For thousands of points. Without the length in the key you get all shapes with equal opposite sides, with counts instead of chains the number of rectangles.',
      views: PLATE,
      *steps({ holes }) {
        const n = holes.length, groups = new Map()
        let best = 0
        yield { at: 'begin', say: `Take the ${n} holes one by one, and join each with all holes before it. Every such line can be a diagonal.`, vars: { best }, plate: plate(holes) }
        for (let i = 0; i < n; i++) {
          const [x, y] = holes[i], hits = []
          for (let j = 0; j < i; j++) {
            const [u, v] = holes[j], dx = x - u, dy = y - v, key = [x + u, y + v, dx * dx + dy * dy].join()
            for (const [a, b] of groups.get(key) ?? []) hits.push([j, a, b, Math.abs(dx * (holes[a][1] - holes[b][1]) - dy * (holes[a][0] - holes[b][0])) / 2])
            groups.set(key, [[i, j], ...(groups.get(key) ?? [])])
          }
          if (i) yield { at: ['key', 'note'], say: `${name(holes[i])} makes ${some(i, 'new diagonal')}. ${hits.length ? `${hits.length === 1 ? 'One finds a partner' : `They find ${hits.length} partners`} with the same middle and length.` : 'None has the middle and the length of an earlier one.'}`, vars: { i, best }, plate: plate(holes, { lines: range(0, i).map((j) => [i, j, 'pair']), tone: { now: [i], pair: range(0, i) } }) }
          for (const [j, a, b, area] of hits) {
            const better = best === 0 || area < best, middle = [(x + holes[j][0]) / 2, (y + holes[j][1]) / 2]
            if (better) best = area
            yield { at: ['area', ...(better ? ['best'] : [])], say: `${name(holes[i])} to ${name(holes[j])} and ${name(holes[a])} to ${name(holes[b])}: both have the middle ${name(middle)} and the square ${(x - holes[j][0]) ** 2 + (y - holes[j][1]) ** 2}. Area ${area}${better ? ', the smallest so far' : ''}.`, vars: { i, area, best }, plate: plate(holes, { lines: [[i, j, 'now'], [a, b, 'now']], shape: { of: [i, a, j, b], tone: better ? 'good' : 'pair' }, tone: { [better ? 'good' : 'pair']: [i, j, a, b] } }) }
          }
        }
        yield { at: 'end', say: best ? `All diagonals are in their groups. The smallest cover has an area of ${best}.` : 'All diagonals are in their groups, and no two met. No cover fits, the answer is 0.', vars: { best }, plate: plate(holes) }
        return best
      },
      code: {
        python: `
def smallest_cover(holes):
    n, best = len(holes), 0                                  #@ begin
    last, before = {}, {}                                    #@ begin
    for i, (x, y) in enumerate(holes):
        d = i * n                        # the number of the diagonal from i to j
        for u, v in holes[:i]:
            dx, dy = x - u, y - v
            key = ((x + u) * 10001 + y + v) * 50000001 + dx * dx + dy * dy  #@ key
            if key in last:
                e = before[d] = last[key]
                while e is not None:
                    (a, b), (p, q) = holes[e // n], holes[e % n]
                    area = abs(dx * (b - q) - dy * (a - p)) // 2  #@ area
                    if best == 0 or area < best:
                        best = area                          #@ best
                    e = before.get(e)
            last[key] = d                                    #@ note
            d += 1
    return best                                              #@ end
`,
        js: `
function smallestCover(holes) {
  const n = holes.length, last = new Map(), before = new Map();  //@ begin
  let best = 0;                                              //@ begin
  for (let i = 0; i < n; i++) {
    const [x, y] = holes[i];
    for (let j = 0; j < i; j++) {
      const u = holes[j][0], v = holes[j][1], dx = x - u, dy = y - v;
      const key = ((x + u) * 10001 + y + v) * 50000001 + dx * dx + dy * dy;  //@ key
      let d = last.get(key);             // the number of a diagonal from a to b is a · n + b
      if (d !== undefined) before.set(i * n + j, d);
      last.set(key, i * n + j);                              //@ note
      while (d !== undefined) {
        const a = holes[Math.floor(d / n)], b = holes[d % n];
        const area = Math.abs(dx * (a[1] - b[1]) - dy * (a[0] - b[0])) / 2;  //@ area
        if (best === 0 || area < best) {
          best = area;                                       //@ best
        }
        d = before.get(d);
      }
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestCover(int[][] holes) {
    int n = holes.length, best = 0;                          //@ begin
    Map<Long, Integer> last = new HashMap<>(n * n);          //@ begin
    Map<Integer, Integer> before = new HashMap<>();
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < i; j++) {
        int dx = holes[i][0] - holes[j][0], dy = holes[i][1] - holes[j][1];
        long middle = (holes[i][0] + holes[j][0]) * 10001L + holes[i][1] + holes[j][1];
        long key = middle * 50000001 + dx * dx + dy * dy;    //@ key
        // The number of a diagonal from a to b is a * n + b
        Integer d = last.put(key, i * n + j);                //@ note
        if (d != null) before.put(i * n + j, d);
        while (d != null) {
          int[] a = holes[d / n], b = holes[d % n];
          int area = Math.abs(dx * (a[1] - b[1]) - dy * (a[0] - b[0])) / 2;  //@ area
          if (best == 0 || area < best) {
            best = area;                                     //@ best
          }
          d = before.get(d);
        }
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <unordered_map>
#include <vector>
using namespace std;

int smallestCover(const vector<vector<int>>& holes) {
  int n = holes.size(), best = 0;                            //@ begin
  unordered_map<long long, int> last;                        //@ begin
  unordered_map<int, int> before;
  last.reserve(n * n / 2);
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      int dx = holes[i][0] - holes[j][0], dy = holes[i][1] - holes[j][1];
      long long middle = (holes[i][0] + holes[j][0]) * 10001LL + holes[i][1] + holes[j][1];
      long long key = middle * 50000001 + dx * dx + dy * dy;  //@ key
      // The number of a diagonal from a to b is a * n + b
      auto [spot, fresh] = last.try_emplace(key, i * n + j);  //@ note
      if (fresh) continue;
      int d = spot->second;
      before[i * n + j] = d;
      spot->second = i * n + j;
      while (d >= 0) {
        const auto &a = holes[d / n], &b = holes[d % n];
        int area = abs(dx * (a[1] - b[1]) - dy * (a[0] - b[0])) / 2;  //@ area
        if (best == 0 || area < best) {
          best = area;                                       //@ best
        }
        auto next = before.find(d);
        d = next == before.end() ? -1 : next->second;
      }
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every shape with one middle',
      js: `
function smallestCover(holes) {
  const groups = new Map();
  let best = 0;
  for (let i = 0; i < holes.length; i++) for (let j = 0; j < i; j++) {
    const [x, y] = holes[i], [u, v] = holes[j], key = (x + u) * 10001 + y + v;
    const group = groups.get(key) || [];
    for (const [p, q] of group) {
      const area = Math.abs((x - u) * q - (y - v) * p) / 2;
      if (area > 0 && (best === 0 || area < best)) best = area;
    }
    group.push([x - u, y - v]);
    groups.set(key, group);
  }
  return best;
}
`,
    },
    {
      name: 'Takes equal diagonals without their middles',
      js: `
function smallestCover(holes) {
  const groups = new Map();
  let best = 0;
  for (let i = 0; i < holes.length; i++) for (let j = 0; j < i; j++) {
    const [x, y] = holes[i], [u, v] = holes[j], key = (x - u) ** 2 + (y - v) ** 2;
    const group = groups.get(key) || [];
    for (const [p, q] of group.slice(0, 50)) {
      const area = Math.abs((x - u) * q - (y - v) * p) / 2;
      if (area > 0 && (best === 0 || area < best)) best = area;
    }
    group.push([x - u, y - v]);
    groups.set(key, group);
  }
  return best;
}
`,
    },
    {
      name: 'Looks at upright covers only',
      js: `
function smallestCover(holes) {
  const there = new Set(holes.map(([x, y]) => x * 10001 + y));
  let best = 0;
  for (const [x, y] of holes) for (const [u, v] of holes) {
    if (u <= x || v <= y || !there.has(x * 10001 + v) || !there.has(u * 10001 + y)) continue;
    const area = (u - x) * (v - y);
    if (best === 0 || area < best) best = area;
  }
  return best;
}
`,
    },
    {
      name: 'Returns the first cover it finds',
      js: `
function smallestCover(holes) {
  const last = new Map();
  for (let i = 0; i < holes.length; i++) for (let j = 0; j < i; j++) {
    const [x, y] = holes[i], [u, v] = holes[j], dx = x - u, dy = y - v;
    const key = ((x + u) * 10001 + y + v) * 50000001 + dx * dx + dy * dy, other = last.get(key);
    if (other) return Math.abs(dx * other[1] - dy * other[0]) / 2;
    last.set(key, [dx, dy]);
  }
  return 0;
}
`,
    },
    {
      name: 'Keeps one diagonal for each group',
      js: `
function smallestCover(holes) {
  const first = new Map();
  let best = 0;
  for (let i = 0; i < holes.length; i++) for (let j = 0; j < i; j++) {
    const [x, y] = holes[i], [u, v] = holes[j], dx = x - u, dy = y - v;
    const key = ((x + u) * 10001 + y + v) * 50000001 + dx * dx + dy * dy, other = first.get(key);
    if (!other) { first.set(key, [dx, dy]); continue; }
    const area = Math.abs(dx * other[1] - dy * other[0]) / 2;
    if (best === 0 || area < best) best = area;
  }
  return best;
}
`,
    },
    {
      name: 'Cuts the middle down to whole places',
      js: `
function smallestCover(holes) {
  const groups = new Map();
  let best = 0;
  for (let i = 0; i < holes.length; i++) for (let j = 0; j < i; j++) {
    const [x, y] = holes[i], [u, v] = holes[j], dx = x - u, dy = y - v;
    const key = (((x + u) >> 1) * 10001 + ((y + v) >> 1)) * 50000001 + dx * dx + dy * dy, group = groups.get(key) || [];
    for (const [p, q] of group) {
      const area = Math.abs(dx * q - dy * p) / 2;
      if (area > 0 && (best === 0 || area < best)) best = area;
    }
    group.push([dx, dy]);
    groups.set(key, group);
  }
  return best;
}
`,
    },
    {
      name: 'Cuts off the decimals of the area',
      js: `
function smallestCover(holes) {
  const groups = new Map();
  let best = 0;
  for (let i = 0; i < holes.length; i++) for (let j = 0; j < i; j++) {
    const [x, y] = holes[i], [u, v] = holes[j], dx = x - u, dy = y - v;
    const key = ((x + u) * 10001 + y + v) * 50000001 + dx * dx + dy * dy, group = groups.get(key) || [];
    for (const [a, b] of group) {
      const area = Math.floor(Math.sqrt((x - a) ** 2 + (y - b) ** 2) * Math.sqrt((u - a) ** 2 + (v - b) ** 2));
      if (best === 0 || area < best) best = area;
    }
    group.push([u, v]);
    groups.set(key, group);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing the middles only', text: 'Two lines with the same middle give a shape with equal opposite sides. Its corners are right angles only if both lines are equally long as well. So the length belongs into the key.', wrong: 'Takes every shape with one middle', shows: { holes: [[1, 0], [5, 1], [7, 5], [3, 4]] } },
    { title: 'Halving the sum', text: 'The middle of (0, 0) and (3, 4) is not a whole place. If you cut off the half, different middles fall together. Take the sum of both places as it is, it says the same.', wrong: 'Cuts the middle down to whole places', shows: { holes: [[6, 5], [2, 2], [6, 1], [3, 5]] } },
    { title: 'Multiplying two roots', text: 'The sides of a slanted rectangle are mostly roots, and their product misses the whole number by a hair. Cut off, 13 becomes 12. The cross product gives the area without any root.', wrong: 'Cuts off the decimals of the area', shows: { holes: [[3, 0], [6, 2], [4, 5], [1, 3]] } },
    { title: 'Only the first partner in a group', text: 'A group can hold many diagonals, and each pair of them is a rectangle of its own. The smallest one can lie between the second and the third, so keep all of them.', wrong: 'Keeps one diagonal for each group', shows: { holes: [[3, 1], [5, 7], [1, 3], [7, 5], [1, 5], [7, 3]] } },
  ],
  questions: [
    { q: 'Why is the area always a whole number?', a: 'It is the cross product of two neighbouring sides, and those are differences of whole places. So only whole numbers are multiplied and subtracted. The diagonals give twice the area, which is why half of their product is whole too.' },
    { q: 'How many rectangles can n points form?', a: 'At most about n² · log n, also if you place them as cleverly as you can. A square grid comes close to that. So going through the groups never takes much longer than making the pairs.' },
    { q: 'How do I count all rectangles instead?', a: 'Keep only the number of diagonals in each group. A new diagonal forms a rectangle with each of them, so add this number before you raise it by 1. No chains are needed then.' },
    { q: 'And if I only want squares?', a: 'Then each pair of holes settles both other corners: as a side there are two squares, as a diagonal there is one. Two look-ups in a set answer that, and no groups are needed at all.' },
  ],
  related: ['smallest-upright-rectangle-from-points', 'do-four-points-form-a-square', 'most-points-on-one-line'],
}
