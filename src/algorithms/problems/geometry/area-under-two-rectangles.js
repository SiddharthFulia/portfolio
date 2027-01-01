const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const area = ([l, b, r, t]) => (r - l) * (t - b)
const squares = (n) => `${n} ${n === 1 ? 'square' : 'squares'}`
// The lawn from above: points 0 to 3 are the first blanket, 4 to 7 the second, 8 to 11 a coloured part
const cornersOf = ([l, b, r, t]) => [[l, b], [r, b], [r, t], [l, t]]
const around = (from, look, now = []) => range(0, 4).map((i) => [from + i, from + ((i + 1) % 4), now.includes(from + i) ? 'now' : look])
const lawn = (a, b, { looks = [], part, tone, sides } = {}) => ({
  points: [...cornersOf(a), ...cornersOf(b), ...(part ? cornersOf(part) : [])],
  lines: [...around(0, looks[0], sides), ...around(4, looks[1], sides)],
  ...(part ? { shape: { of: [8, 9, 10, 11], tone } } : {}),
})
// Places from `from` to `to`: one by one, or only where something changes when there are many
const places = (from, to, cuts) => { const all = to - from <= 10 ? range(from, to) : [...new Set(cuts)].sort((x, y) => x - y).slice(0, -1); return all.map((x, i) => [x, (all[i + 1] ?? to) - x]) }

export default {
  rank: 659,
  title: 'Area under two rectangles',
  known: ['inclusion and exclusion'],
  also: ['total area of two overlapping rectangles', 'rectangle area', 'union of two rectangles', 'combined area'],
  level: 'easy',
  tags: ['geometry', 'maths', 'intervals'],
  topics: [],
  about: 'Two blankets lie straight on a lawn, side by side or partly on top of each other. How much grass is under them?',

  task: [
    'Two picnic blankets lie on a lawn, both parallel to its edges. Each one is given as `[left, bottom, right, top]`: it reaches from `left` to `right` across and from `bottom` to `top` upwards on the plan. All are whole steps and may be below 0. Every blanket has a width and a height above 0.',
    'Return how many squares of one step by one step are under at least one blanket. Grass that lies under both counts once. The blankets may overlap, touch, lie far apart, or one may lie completely on the other.',
  ],
  call: {
    name: 'coveredGrass',
    takes: {
      a: { type: 'int[]', label: 'First blanket', min: -30000000, max: 30000000, least: 4, upTo: 4, most: 4 },
      b: { type: 'int[]', label: 'Second blanket', min: -30000000, max: 30000000, least: 4, upTo: 4, most: 4 },
    },
    gives: 'long',
    valid({ a, b }) {
      for (const [who, p] of [['first', a], ['second', b]]) if (p.length === 4 && (p[0] >= p[2] || p[1] >= p[3])) return `The ${who} blanket needs left below right and bottom below top.`
    },
  },
  examples: [
    { in: { a: [1, 2, 7, 6], b: [5, 0, 10, 4] }, out: 40, why: 'The first covers 6 · 4 = 24 squares, the second 5 · 4 = 20. Four squares lie under both and count once: 44 - 4.' },
    { in: { a: [0, 0, 3, 2], b: [5, 4, 8, 7] }, out: 15, why: 'The blankets lie far apart. Nothing is shared, so it is 6 + 9.' },
    { in: { a: [2, 1, 9, 6], b: [4, 2, 6, 5] }, out: 35, why: 'The second one lies completely on the first and covers no new grass.' },
    { in: { a: [0, 3, 4, 7], b: [4, 1, 9, 5] }, out: 36, why: 'They only touch along the line at 4. A line has no area, so it is 16 + 20.' },
  ],
  limits: [
    { is: 'All numbers from -30,000,000 to 30,000,000', so: 'One blanket can cover 3,600 trillion squares. Nobody can look at them one by one, and the answer needs 64 bits.' },
    { is: 'left below right, bottom below top', so: 'The width is always right minus left. You never have to turn it round.', met: ({ a, b }) => [a, b].every((p) => p[0] < p[2] && p[1] < p[3]) },
  ],
  hints: [
    'The area of one blanket is easy. If you add both, which squares are counted too often, and how often?',
    'The part under both is a rectangle too. On which of the four edges of the first and the second blanket does it begin and end?',
    'It begins at the larger of the two left edges and ends at the smaller of the two right edges. What comes out if the blankets lie far apart, and what should it be?',
  ],
  asks: {
    views: { grass: { type: 'plane', label: 'the lawn from above' } },
    *steps({ a, b }) {
      yield { say: 'Two blankets lie on a lawn. One reaches from 1 to 7 across and from 2 to 6 upwards, the other from 5 to 10 and from 0 to 4.', grass: lawn(a, b) }
      yield { say: 'The first one alone covers 6 · 4 = 24 squares of grass.', grass: lawn(a, b, { part: a, tone: 'good' }) }
      yield { say: 'The second one covers 5 · 4 = 20 squares.', grass: lawn(a, b, { part: b, tone: 'good' }) }
      yield { say: 'This piece lies under both blankets. It is the same grass, so it must not be counted two times.', grass: lawn(a, b, { part: [5, 2, 7, 4], tone: 'bad' }) }
      yield { say: 'So how many squares are under at least one blanket? Here there are 40, and this number is the answer.', grass: lawn(a, b, { looks: ['good', 'good'] }) }
    },
  },
  cases: [
    { name: 'Exactly on top of each other', in: { a: [3, 1, 8, 5], b: [3, 1, 8, 5] } },
    { name: 'Like a cross', in: { a: [0, 3, 9, 5], b: [3, 0, 5, 8] } },
    { name: 'Only a corner touches', in: { a: [0, 0, 4, 3], b: [4, 3, 6, 8] } },
    { name: 'One above the other, with a gap', in: { a: [1, 0, 7, 2], b: [2, 5, 6, 8] } },
    { name: 'Side by side, with a gap', in: { a: [6, 1, 9, 7], b: [0, 2, 4, 6] } },
    { name: 'The first one lies on the second', in: { a: [3, 3, 5, 6], b: [0, 1, 9, 8] } },
    { name: 'All below zero', in: { a: [-9, -8, -3, -4], b: [-5, -6, -1, -1] } },
    { name: 'All of a large lawn, and half of it', in: { a: [-700, -700, 700, 700], b: [0, -700, 700, 700] } },
    { name: 'In two corners of a large lawn', in: { a: [-700, -700, -1, -1], b: [1, 1, 700, 700] } },
    { name: 'The largest numbers', in: { a: [29999998, 29999998, 30000000, 30000000], b: [29999997, 29999997, 29999999, 29999999] } },
    { name: 'The smallest numbers', in: { a: [-29999999, -29999999, -29999997, -29999997], b: [-30000000, -30000000, -29999998, -29999998] } },
  ],
  large: [1000, 30000000],
  random(r, n) {
    const stretch = () => { const [low, high] = n ? [-n, n] : [0, 9], from = r.int(low, high - 1); return [from, r.int(from + 1, n ? high : Math.min(high, from + 6))] }
    const blanket = () => { const [l, right] = stretch(), [b, t] = stretch(); return [l, b, right, t] }
    return { a: blanket(), b: blanket() }
  },
  worst(n) { const half = Math.ceil(n / 2); return { a: [-n, -n, half, half], b: [-half, -half, n, n] } },

  approaches: [
    {
      id: 'count-the-squares',
      name: 'Count the squares one by one',
      time: 'O(w · h)', space: 'O(1)',
      cost: 'w and h are the width and the height of the box around both blankets. Every square in this box is looked at once.',
      idea: [
        'All edges lie on whole steps, so each square is either completely under a blanket or not at all. Go over all squares of the box around both blankets, row by row.',
        'For each square ask one question: does the first **or** the second blanket cover it? If yes, add 1. A square under both answers this question with yes as well, and still adds 1 only.',
      ],
      right: 'Outside the box there is no blanket, and inside every square is looked at exactly once. It adds 1 or nothing, never 2. So the sum is the number of squares under at least one blanket, however the two lie.',
      use: 'For small plans, and for shapes that are not rectangles. The grid also shows well where something would be counted twice.',
      views: { grid: { type: 'grid', label: 'number of blankets on each square' } },
      *steps({ a, b }) {
        const l = Math.min(a[0], b[0]), low = Math.min(a[1], b[1]), r = Math.max(a[2], b[2]), top = Math.max(a[3], b[3])
        const xs = places(l, r, [a[0], a[2], b[0], b[2]]), ys = places(low, top, [a[1], a[3], b[1], b[3]])
        const on = ([l, low, r, top], x, y) => x >= l && x < r && y >= low && y < top
        const rows = [...ys].reverse().map(([y]) => xs.map(([x]) => on(a, x, y) + on(b, x, y) || ''))
        const cells = (test) => rows.flatMap((row, i) => row.flatMap((v, j) => (v && test(ys.length - 1 - i) ? [[i, j]] : [])))
        const draw = (k) => ({ grid: { rows, left: ys.map(([y]) => y).reverse(), top: xs.map(([x]) => x), tone: { good: cells((i) => i < k), now: cells((i) => i === k) } } })
        let total = 0
        yield { at: 'start', say: `The box around both reaches from ${l} to ${r} and from ${low} to ${top}. Each square shows how many blankets lie on it.`, vars: { total }, ...draw(-1) }
        for (const [k, [y, high]] of ys.entries()) {
          const wide = (p) => (y >= p[1] && y < p[3] ? p[2] - p[0] : 0), first = wide(a), second = wide(b), both = first && second ? Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) : 0, more = (first + second - both) * high
          total += more
          const row = high === 1 ? `Row ${y}` : `Rows ${y} to ${y + high - 1}, each`
          yield { at: more ? ['square', 'count'] : 'square', say: `${row}: ${!first && !second ? 'no blanket lies here, so nothing is added' : first && second ? `${first} squares under the first blanket, ${second} under the second.${both ? ` ${both} of them ${both === 1 ? 'is' : 'are'} the same grass and ${both === 1 ? 'counts' : 'count'} once.` : ''} Add ${more}` : `only the ${first ? 'first' : 'second'} blanket lies here. Add ${more}`}.`, vars: { y, total }, ...draw(k) }
        }
        yield { at: 'end', say: `All rows are counted. ${squares(total)} of grass ${total === 1 ? 'is' : 'are'} covered.`, vars: { total }, ...draw(ys.length) }
        return total
      },
      code: {
        python: `
def covered_grass(a, b):
    total = 0                                      #@ start
    for y in range(min(a[1], b[1]), max(a[3], b[3])):
        for x in range(min(a[0], b[0]), max(a[2], b[2])):
            first = a[0] <= x < a[2] and a[1] <= y < a[3]
            second = b[0] <= x < b[2] and b[1] <= y < b[3]
            if first or second:                    #@ square
                total += 1                         #@ count
    return total                                   #@ end
`,
        js: `
function coveredGrass(a, b) {
  let total = 0;                                   //@ start
  for (let y = Math.min(a[1], b[1]); y < Math.max(a[3], b[3]); y++) {
    for (let x = Math.min(a[0], b[0]); x < Math.max(a[2], b[2]); x++) {
      const first = a[0] <= x && x < a[2] && a[1] <= y && y < a[3];
      const second = b[0] <= x && x < b[2] && b[1] <= y && y < b[3];
      if (first || second) {                       //@ square
        total++;                                   //@ count
      }
    }
  }
  return total;                                    //@ end
}
`,
        java: `
class Solution {
  static long coveredGrass(int[] a, int[] b) {
    long total = 0;                                //@ start
    for (int y = Math.min(a[1], b[1]); y < Math.max(a[3], b[3]); y++) {
      for (int x = Math.min(a[0], b[0]); x < Math.max(a[2], b[2]); x++) {
        boolean first = a[0] <= x && x < a[2] && a[1] <= y && y < a[3];
        boolean second = b[0] <= x && x < b[2] && b[1] <= y && y < b[3];
        if (first || second) {                     //@ square
          total++;                                 //@ count
        }
      }
    }
    return total;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long coveredGrass(const vector<int>& a, const vector<int>& b) {
  long long total = 0;                             //@ start
  for (int y = min(a[1], b[1]); y < max(a[3], b[3]); y++) {
    for (int x = min(a[0], b[0]); x < max(a[2], b[2]); x++) {
      bool first = a[0] <= x && x < a[2] && a[1] <= y && y < a[3];
      bool second = b[0] <= x && x < b[2] && b[1] <= y && y < b[3];
      if (first || second) {                       //@ square
        total++;                                   //@ count
      }
    }
  }
  return total;                                    //@ end
}
`,
      },
    },
    {
      id: 'only-what-sticks-out',
      name: 'Add only what sticks out',
      time: 'O(1)', space: 'O(1)',
      cost: 'At most four cuts, whatever the size of the blankets. Each cut costs one product.',
      idea: [
        'Count the whole first blanket. Then the second one brings new grass only where it sticks out from under the first. Cut these pieces off, one side after the other, and add them.',
        'What reaches further to the left than the first blanket is a strip with the full height of the second. Add it and cut it off. Do the same on the right. The rest lies between the left and the right edge of the first blanket, so only what is below it and what is above it is still missing.',
      ],
      right: 'Each cut runs along an edge of the first blanket, so no piece that is added lies under it. A piece is gone once it is added, so no two pieces share a square. And what is left after four cuts lies left, right, below and above within the first blanket, so it was counted at the very start.',
      use: 'When you need the pieces themselves, for example to paint only the part of a window that is not hidden. Nothing is ever taken away again.',
      views: { grass: { type: 'plane', label: 'the piece that is added now' } },
      *steps({ a, b }) {
        let [l, low, r, top] = b, total = area(a)
        yield { at: 'start', say: `Count the whole first blanket: ${a[2] - a[0]} · ${a[3] - a[1]} = ${total}. Of the second one, only what sticks out is new grass.`, vars: { total }, grass: lawn(a, b, { part: a, tone: 'good' }) }
        const cut = function* (at, where, piece, edge) {
          const size = area(piece), [w, h] = [piece[2] - piece[0], piece[3] - piece[1]]
          total += size
          if (size) yield { at: [at, `${at}Add`], say: `The second blanket reaches further ${where} than ${edge}. Cut this piece off: ${w} · ${h} = ${size}. Together ${total}.`, vars: { total }, grass: lawn(a, b, { part: piece, tone: 'now' }) }
        }
        const quiet = { vars: { total }, grass: lawn(a, b) }
        if (l < a[0]) { const end = Math.min(r, a[0]); yield* cut('left', 'to the left', [l, low, end, top], a[0]); l = end } else yield { at: 'left', say: `On the left the second blanket begins at ${l}, the first at ${a[0]}. Nothing sticks out there.`, ...quiet }
        if (r > a[2]) { const from = Math.max(l, a[2]); yield* cut('right', 'to the right', [from, low, r, top], a[2]); r = from } else if (l < r) yield { at: 'right', say: `On the right the second blanket ends at ${r}, the first at ${a[2]}. Nothing sticks out there.`, ...quiet, vars: { total } }
        if (l < r) {
          if (low < a[1]) { const end = Math.min(top, a[1]); yield* cut('below', 'down', [l, low, r, end], a[1]); low = end } else yield { at: 'below', say: `Below, the rest begins at ${low} and the first blanket at ${a[1]}. Nothing sticks out there.`, ...quiet, vars: { total } }
          if (top > a[3]) { const from = Math.max(low, a[3]); yield* cut('above', 'up', [l, from, r, top], a[3]); top = from } else if (low < top) yield { at: 'above', say: `Above, the rest ends at ${top} and the first blanket at ${a[3]}. Nothing sticks out there.`, ...quiet, vars: { total } }
        }
        const left = l < r && low < top
        yield { at: 'end', say: left ? `What is left of the second blanket lies on the first and was counted at the start. The answer is ${total}.` : `Nothing is left of the second blanket, so all of it was new. The answer is ${total}.`, vars: { total }, grass: lawn(a, b, left ? { part: [l, low, r, top], tone: 'kept', looks: ['good', 'good'] } : { looks: ['good', 'good'] }) }
        return total
      },
      code: {
        python: `
def covered_grass(a, b):
    left, bottom, right, top = b
    total = (a[2] - a[0]) * (a[3] - a[1])          #@ start
    if left < a[0]:                                #@ left
        end = min(right, a[0])
        total += (end - left) * (top - bottom)     #@ leftAdd
        left = end
    if right > a[2]:                               #@ right
        start = max(left, a[2])
        total += (right - start) * (top - bottom)  #@ rightAdd
        right = start
    if bottom < a[1]:                              #@ below
        end = min(top, a[1])
        total += (right - left) * (end - bottom)   #@ belowAdd
        bottom = end
    if top > a[3]:                                 #@ above
        start = max(bottom, a[3])
        total += (right - left) * (top - start)    #@ aboveAdd
    return total                                   #@ end
`,
        js: `
function coveredGrass(a, b) {
  let [left, bottom, right, top] = b;
  let total = (a[2] - a[0]) * (a[3] - a[1]);       //@ start
  if (left < a[0]) {                               //@ left
    const end = Math.min(right, a[0]);
    total += (end - left) * (top - bottom);        //@ leftAdd
    left = end;
  }
  if (right > a[2]) {                              //@ right
    const start = Math.max(left, a[2]);
    total += (right - start) * (top - bottom);     //@ rightAdd
    right = start;
  }
  if (bottom < a[1]) {                             //@ below
    const end = Math.min(top, a[1]);
    total += (right - left) * (end - bottom);      //@ belowAdd
    bottom = end;
  }
  if (top > a[3]) {                                //@ above
    const start = Math.max(bottom, a[3]);
    total += (right - left) * (top - start);       //@ aboveAdd
  }
  return total;                                    //@ end
}
`,
        java: `
class Solution {
  static long coveredGrass(int[] a, int[] b) {
    long left = b[0], bottom = b[1], right = b[2], top = b[3];
    long total = (long) (a[2] - a[0]) * (a[3] - a[1]);   //@ start
    if (left < a[0]) {                             //@ left
      long end = Math.min(right, a[0]);
      total += (end - left) * (top - bottom);      //@ leftAdd
      left = end;
    }
    if (right > a[2]) {                            //@ right
      long start = Math.max(left, a[2]);
      total += (right - start) * (top - bottom);   //@ rightAdd
      right = start;
    }
    if (bottom < a[1]) {                           //@ below
      long end = Math.min(top, a[1]);
      total += (right - left) * (end - bottom);    //@ belowAdd
      bottom = end;
    }
    if (top > a[3]) {                              //@ above
      long start = Math.max(bottom, a[3]);
      total += (right - left) * (top - start);     //@ aboveAdd
    }
    return total;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long coveredGrass(const vector<int>& a, const vector<int>& b) {
  long long left = b[0], bottom = b[1], right = b[2], top = b[3];
  long long total = (long long)(a[2] - a[0]) * (a[3] - a[1]);   //@ start
  if (left < a[0]) {                               //@ left
    long long end = min<long long>(right, a[0]);
    total += (end - left) * (top - bottom);        //@ leftAdd
    left = end;
  }
  if (right > a[2]) {                              //@ right
    long long start = max<long long>(left, a[2]);
    total += (right - start) * (top - bottom);     //@ rightAdd
    right = start;
  }
  if (bottom < a[1]) {                             //@ below
    long long end = min<long long>(top, a[1]);
    total += (right - left) * (end - bottom);      //@ belowAdd
    bottom = end;
  }
  if (top > a[3]) {                                //@ above
    long long start = max<long long>(bottom, a[3]);
    total += (right - left) * (top - start);       //@ aboveAdd
  }
  return total;                                    //@ end
}
`,
      },
    },
    {
      id: 'both-minus-the-shared-part',
      name: 'Add both, take the shared part off once',
      time: 'O(1)', space: 'O(1)',
      cost: 'Three products and six comparisons, for a towel as well as for a football field.',
      idea: [
        'Add the two areas. Grass under one blanket is counted once now, as it should be. Grass under both is counted two times. So take the area of the shared part away once.',
        'The shared part begins where both blankets have begun, at the larger of the two left edges. It ends where the first of them ends, at the smaller of the two right edges. The same goes for bottom and top.',
        'If the blankets lie side by side, this end comes before this beginning, and the width would be below 0. There is no shared part then, so take 0 instead of the negative number.',
      ],
      right: 'Look at any square. Under no blanket it adds 0. Under exactly one it is in one of the two areas and not in the shared part: 1. Under both it is counted 1 + 1 - 1, so once. This holds for every square, so it holds for the whole sum.',
      use: 'The usual way. The same count with plus and minus works for all things that overlap, such as people who speak French, German or both.',
      views: { grass: { type: 'plane', label: 'the area that is added or taken off now' } },
      *steps({ a, b }) {
        const first = area(a), second = area(b)
        yield { at: 'first', say: `The first blanket covers ${a[2] - a[0]} · ${a[3] - a[1]} = ${first} squares.`, vars: { sum: first }, grass: lawn(a, b, { part: a, tone: 'good' }) }
        yield { at: 'second', say: `Add the second one: ${b[2] - b[0]} · ${b[3] - b[1]} = ${second}. The sum is ${first + second}. But is some grass in both?`, vars: { sum: first + second }, grass: lawn(a, b, { part: b, tone: 'good' }) }
        const left = Math.max(a[0], b[0]), right = Math.min(a[2], b[2]), bottom = Math.max(a[1], b[1]), top = Math.min(a[3], b[3]), w = right - left, h = top - bottom
        // The sides that stand at v: side k runs from corner k to the next one
        const who = (v, i, k) => [...(a[i] === v ? [k] : []), ...(b[i] === v ? [k + 4] : [])]
        yield { at: 'width', say: `Across, both blankets have begun at ${left}, and the first of them ends at ${right}. ${w > 0 ? `So a shared part is ${w} wide.` : w ? `${right} comes before ${left}: there is a gap, so the width counts as 0.` : 'They only touch, so the width is 0.'}`, vars: { sum: first + second, wide: Math.max(0, w) }, grass: lawn(a, b, { sides: [...who(left, 0, 3), ...who(right, 2, 1)] }) }
        yield { at: 'height', say: `Upwards, both have begun at ${bottom}, and the first of them ends at ${top}. ${h > 0 ? `So it is ${h} high.` : h ? `${top} comes before ${bottom}: a gap, so the height counts as 0.` : 'They only touch, so the height is 0.'}`, vars: { sum: first + second, wide: Math.max(0, w), high: Math.max(0, h) }, grass: lawn(a, b, { sides: [...who(bottom, 1, 0), ...who(top, 3, 2)] }) }
        const shared = Math.max(0, w) * Math.max(0, h), total = first + second - shared
        if (shared) yield { at: 'shared', say: `This part has ${w} · ${h} = ${shared} ${shared === 1 ? 'square' : 'squares'}. The sum holds ${shared === 1 ? 'it' : 'them'} two times, and once is right.`, vars: { sum: first + second, shared }, grass: lawn(a, b, { part: [left, bottom, right, top], tone: 'bad' }) }
        else yield { at: 'shared', say: `Without a width or without a height there is no shared part. Nothing was counted twice, so take off 0.`, vars: { sum: first + second, shared }, grass: lawn(a, b) }
        yield { at: 'end', say: `${first} + ${second} - ${shared} = ${total}. So much grass is under at least one blanket.`, vars: { total }, grass: lawn(a, b, { looks: ['good', 'good'] }) }
        return total
      },
      code: {
        python: `
def covered_grass(a, b):
    first = (a[2] - a[0]) * (a[3] - a[1])          #@ first
    second = (b[2] - b[0]) * (b[3] - b[1])         #@ second
    wide = max(0, min(a[2], b[2]) - max(a[0], b[0]))   #@ width
    high = max(0, min(a[3], b[3]) - max(a[1], b[1]))   #@ height
    shared = wide * high                           #@ shared
    return first + second - shared                 #@ end
`,
        js: `
function coveredGrass(a, b) {
  const first = (a[2] - a[0]) * (a[3] - a[1]);     //@ first
  const second = (b[2] - b[0]) * (b[3] - b[1]);    //@ second
  const wide = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));   //@ width
  const high = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));   //@ height
  const shared = wide * high;                      //@ shared
  return first + second - shared;                  //@ end
}
`,
        java: `
class Solution {
  static long coveredGrass(int[] a, int[] b) {
    long first = (long) (a[2] - a[0]) * (a[3] - a[1]);    //@ first
    long second = (long) (b[2] - b[0]) * (b[3] - b[1]);   //@ second
    long wide = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));   //@ width
    long high = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));   //@ height
    long shared = wide * high;                     //@ shared
    return first + second - shared;                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long coveredGrass(const vector<int>& a, const vector<int>& b) {
  long long first = (long long)(a[2] - a[0]) * (a[3] - a[1]);    //@ first
  long long second = (long long)(b[2] - b[0]) * (b[3] - b[1]);   //@ second
  long long wide = max(0, min(a[2], b[2]) - max(a[0], b[0]));    //@ width
  long long high = max(0, min(a[3], b[3]) - max(a[1], b[1]));    //@ height
  long long shared = wide * high;                  //@ shared
  return first + second - shared;                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds both areas and forgets what they share',
      js: `
function coveredGrass(a, b) {
  return (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]);
}
`,
    },
    {
      name: 'Multiplies two gaps and takes them for a shared part',
      js: `
function coveredGrass(a, b) {
  const wide = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), high = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - wide * high;
}
`,
    },
    {
      name: 'Measures the box around both blankets',
      js: `
function coveredGrass(a, b) {
  return (Math.max(a[2], b[2]) - Math.min(a[0], b[0])) * (Math.max(a[3], b[3]) - Math.min(a[1], b[1]));
}
`,
    },
    {
      name: 'Takes the shared part away two times',
      js: `
function coveredGrass(a, b) {
  const wide = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const high = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - 2 * wide * high;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the shared grass two times', text: 'The sum of the two areas is right only if the blankets do not overlap. Grass under both is in both areas.', wrong: 'Adds both areas and forgets what they share', shows: { a: [0, 0, 4, 4], b: [2, 2, 6, 6] } },
    { title: 'Minus times minus', text: 'If the blankets lie apart in both directions, width and height of the “shared part” are both below 0, and their product is above 0. Then grass is taken off that nobody counted twice. Set each of them to 0 on its own, before you multiply.', wrong: 'Multiplies two gaps and takes them for a shared part', shows: { a: [0, 0, 3, 2], b: [5, 4, 8, 7] } },
    { title: 'Taking the shared part out completely', text: 'The grass under both is covered too. It was counted twice, so taking it off once leaves it in the sum once. Taking it off twice gives the grass under exactly one blanket, which is another question.', wrong: 'Takes the shared part away two times', shows: { a: [2, 1, 9, 6], b: [4, 2, 6, 5] } },
    { title: 'Measuring from the outermost edges', text: 'The box from the lowest left to the highest right corner also holds grass that lies under no blanket. It is the right answer only when the two together form a rectangle.', wrong: 'Measures the box around both blankets', shows: { a: [1, 2, 7, 6], b: [5, 0, 10, 4] } },
    { title: 'A product in 32 bits', text: 'In Java and C++ `(a[2] - a[0]) * (a[3] - a[1])` is worked out with 32 bits, even if the result goes into a `long`. From a side of about 46,000 on it is cut off. Turn one factor into a 64-bit number first.' },
  ],
  questions: [
    { q: 'What if there are three rectangles?', a: 'Add the three areas, take off what each of the three pairs shares, and add what all three share. A square under all three is then counted 3 - 3 + 1 = 1 time. This count with plus and minus is called inclusion and exclusion.' },
    { q: 'Does it work for a hundred rectangles?', a: 'Not in this form, because a hundred rectangles have far too many groups. There an upright line is moved over the plan from left to right, and at each place one asks how much of the line is covered.' },
    { q: 'How do programs measure how well two boxes agree?', a: 'They divide the shared area by the area under at least one of them. In the first example that is 4 / 40, so 10 percent. The same boxes give 100 percent, boxes without a shared part 0. Programs that find faces in pictures are judged like this.' },
    { q: 'How do I see that nothing is shared?', a: 'The larger of the two left edges is not below the smaller of the two right edges, or the same upwards. One gap in one direction is enough, even if the blankets are in line in the other direction.' },
    { q: 'What if the blankets are turned?', a: 'Adding and taking off stays right. But the shared part is no upright rectangle any more. It is a shape with up to eight corners, and you get it by cutting one blanket along the four sides of the other.' },
  ],
  related: ['do-two-rectangles-overlap', 'area-of-a-polygon', 'total-length-that-is-covered'],
}
