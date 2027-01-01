const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const squares = (n) => `${n} ${n === 1 ? 'square' : 'squares'}`
// Both posters on the wall: points 0 to 3 are the first one, 4 to 7 the second
const cornersOf = ([l, b, r, t]) => [[l, b], [r, b], [r, t], [l, t]]
const around = (from, look) => range(0, 4).map((i) => [from + i, from + ((i + 1) % 4), look])
const wall = (a, b, { looks = ['now', 'pair'], more, tone = {} } = {}) => ({
  points: [...cornersOf(a), ...cornersOf(b), ...(more ? cornersOf(more) : [])], lines: [...around(0, looks[0]), ...around(4, looks[1])],
  ...(more ? { shape: [8, 9, 10, 11] } : {}), tone,
})
const across = (a, b, tone) => ({ bars: [[a[0], a[2], 'first'], [b[0], b[2], 'second']], tone })
const upward = (a, b, tone) => ({ bars: [[a[1], a[3], 'first'], [b[1], b[3], 'second']], tone })
// At most ten numbers of a stretch, with `near` among them
const some = (from, to, near) => { const at = Math.max(from, Math.min(near - 5, to - 10)); return range(at, Math.min(to, at + 10)) }

export default {
  rank: 425,
  title: 'Do two rectangles overlap',
  known: ['separating axis theorem', 'bounding boxes'],
  also: ['rectangle overlap', 'axis-aligned rectangles intersect', 'collision of two boxes', 'aabb collision'],
  level: 'easy',
  tags: ['geometry', 'intervals', 'maths'],
  topics: [],
  about: 'Two rectangles stand straight, side by side or one on the other. Do they share some area?',

  task: [
    'Two posters hang straight on a wall. Each is given as `[left, bottom, right, top]`: the distance of its left and right edge from the corner of the room, and the height of its lower and upper edge above a line on the wall. All are whole centimetres and may be below 0.',
    'Return `true` if one poster hides a part of the other, that is, if both share some area. Otherwise return `false`. Edges or corners that only touch hide nothing. Every poster has a width and a height above 0.',
  ],
  call: {
    name: 'postersOverlap',
    takes: {
      a: { type: 'int[]', label: 'First poster', min: -1000000000, max: 1000000000, least: 4, upTo: 4, most: 4 },
      b: { type: 'int[]', label: 'Second poster', min: -1000000000, max: 1000000000, least: 4, upTo: 4, most: 4 },
    },
    gives: 'bool',
    valid({ a, b }) {
      for (const [who, p] of [['first', a], ['second', b]]) if (p.length === 4 && (p[0] >= p[2] || p[1] >= p[3])) return `The ${who} poster needs left below right and bottom below top.`
    },
  },
  examples: [
    { in: { a: [1, 1, 6, 5], b: [4, 3, 9, 7] }, out: true, why: 'Both cover the part from 4 to 6 across and from 3 to 5 upwards.' },
    { in: { a: [0, 3, 9, 5], b: [3, 0, 5, 8] }, out: true, why: 'The posters lie like a cross. They share the middle, although no corner of one lies in the other.' },
    { in: { a: [0, 0, 4, 4], b: [4, 1, 7, 6] }, out: false, why: 'The right edge of the first touches the left edge of the second at 4. Nothing is hidden.' },
    { in: { a: [1, 1, 8, 3], b: [2, 5, 6, 8] }, out: false, why: 'Seen from above they are in line, but one hangs 2 higher than the other ends.' },
  ],
  limits: [
    { is: 'All numbers from -1,000,000,000 to 1,000,000,000', so: 'A poster can have quintillions of square centimetres. Only its four edges can be looked at.' },
    { is: 'left below right, bottom below top', so: 'The edges are in order, so you never have to ask which one is the left one.', met: ({ a, b }) => [a, b].every((p) => p[0] < p[2] && p[1] < p[3]) },
  ],
  hints: [
    'It is hard to list all ways in which two posters can overlap. How many ways are there to miss each other?',
    'Look at the wall from above, so that only the widths are left. When do two stretches on a line have a part in common?',
    'The shared part begins at one of the two left edges and ends at one of the two right edges. At which ones?',
  ],
  asks: {
    views: { wall: { type: 'plane', label: 'the wall with two posters' } },
    *steps({ a, b }) {
      yield { say: 'One poster reaches from 1 to 6 across and from 1 to 5 upwards, the other from 4 to 9 and from 3 to 7. Do they share some area?', wall: wall(a, b) }
      yield { say: 'If the second one hung at 6 to 11, its left edge would touch the right edge of the first. That hides nothing and does not count.', wall: wall(a, [6, 3, 11, 7], { looks: ['bad', 'bad'] }) }
      yield { say: 'But it hangs at 4 to 9. The coloured part belongs to both posters, so one hides a part of the other.', wall: wall(a, b, { more: [4, 3, 6, 5] }) }
      yield { say: 'The answer is true. How large the shared part is does not matter, as long as it has some area.', wall: wall(a, b, { more: [4, 3, 6, 5], looks: ['good', 'good'] }) }
    },
  },
  cases: [
    { name: 'The same place', in: { a: [2, 2, 5, 6], b: [2, 2, 5, 6] } },
    { name: 'One inside the other', in: { a: [3, 3, 5, 4], b: [0, 0, 9, 9] } },
    { name: 'Only a corner touches', in: { a: [0, 0, 3, 3], b: [3, 3, 6, 6] } },
    { name: 'One on top of the other, touching', in: { a: [1, 4, 6, 7], b: [2, 0, 8, 4] } },
    { name: 'A strip of 1 centimetre', in: { a: [0, 0, 5, 5], b: [4, 1, 9, 3] } },
    { name: 'Second one far to the left', in: { a: [6, 0, 9, 9], b: [-7, 2, -1, 4] } },
    { name: 'Below zero', in: { a: [-8, -9, -2, -3], b: [-4, -5, 3, 2] } },
    { name: 'The same height, a gap between', in: { a: [0, 0, 2, 9], b: [5, 0, 8, 9] } },
    { name: 'The ends of the wall', in: { a: [999999990, 999999990, 1000000000, 1000000000], b: [-1000000000, -1000000000, 999999991, 999999991] } },
  ],
  large: [1000, 1000000, 1000000000],
  random(r, n) {
    const stretch = () => { if (n) { const from = r.int(-n, n - 1); return [from, r.int(from + 1, n)] } const from = r.int(0, 7); return [from, r.int(from + 1, Math.min(9, from + 6))] }
    const poster = () => { const [l, right] = stretch(), [b, t] = stretch(); return [l, b, right, t] }
    return { a: poster(), b: poster() }
  },
  worst: (n) => ({ a: [-n, -n, 0, 0], b: [0, 0, n, n] }),

  approaches: [
    {
      id: 'square-by-square',
      name: 'Go over the first poster square by square',
      time: 'O(w · h)', space: 'O(1)',
      cost: 'w and h are the width and height of the first poster. If nothing is shared, all of its squares are looked at.',
      idea: [
        'Divide the wall into squares of one centimetre. All edges lie on the lines between them, so each square belongs to a poster completely or not at all.',
        'Go over the squares of the first poster and ask for each whether the second one covers it too. The first such square settles it.',
      ],
      right: 'Shared area with edges on whole centimetres is made of whole squares, so there is at least one if the posters overlap. It belongs to the first poster, and there every square is looked at. If they only touch, there is a shared line but no shared square.',
      use: 'For small pictures made of pixels, or when the shapes are not rectangles at all.',
      views: { squares: { type: 'grid', label: 'squares of the first poster, by x and y' } },
      *steps({ a, b }) {
        const [l, low, right, top] = a, seen = []
        const draw = (y, hit) => {
          const xs = some(l, right, b[0]), ys = some(low, top, y).reverse(), rows = ys.map(() => xs.map(() => ''))
          const at = (test) => ys.flatMap((v, i) => xs.flatMap((u, j) => (test(u, v) ? [[i, j]] : [])))
          const both = (u, v) => u >= b[0] && u < b[2] && v >= b[1] && v < b[3]
          return { squares: { rows, left: ys, top: xs, tone: { pair: at((u, v) => both(u, v) && !(hit && u === hit[0] && v === hit[1])), gone: at((u, v) => seen.includes(v) && !both(u, v)), now: at((u, v) => v === y && !seen.includes(v) && !both(u, v)), good: at((u, v) => hit && u === hit[0] && v === hit[1]) } } }
        }
        yield { at: 'start', say: `The first poster covers ${squares((right - l) * (top - low))}: ${right - l} in each row, ${top - low} rows. Call a square by its lower left corner.`, vars: {}, ...draw(low - 1) }
        for (let y = low; y < top; y++) {
          const x = Math.max(l, b[0]), high = y >= b[1] && y < b[3], hit = high && x < Math.min(right, b[2])
          if (hit) {
            yield { at: ['square', 'found'], say: `Row ${y}: the second poster covers squares from ${b[0]} on. Square (${x}, ${y}) belongs to both, so the answer is true.`, vars: { x, y }, ...draw(y, [x, y]) }
            return true
          }
          yield { at: 'square', say: `Row ${y}: ${squares(right - l)} from ${l} on. The second poster ${high ? `covers this height, but only from ${b[0]} to ${b[2]}` : `reaches from ${b[1]} to ${b[3]} upwards`}, so none is shared.`, vars: { y }, ...draw(y) }
          seen.push(y)
        }
        yield { at: 'none', say: `All ${squares((right - l) * (top - low))} are looked at, and none is shared. The answer is false.`, vars: {}, ...draw(top) }
        return false
      },
      code: {
        python: `
def posters_overlap(a, b):
    left, bottom, right, top = a
    for y in range(bottom, top):       #@ start
        for x in range(left, right):
            if b[0] <= x < b[2] and b[1] <= y < b[3]:   #@ square
                return True            #@ found
    return False                       #@ none
`,
        js: `
function postersOverlap(a, b) {
  const [left, bottom, right, top] = a;
  for (let y = bottom; y < top; y++) { //@ start
    for (let x = left; x < right; x++) {
      const covered = x >= b[0] && x < b[2] && y >= b[1] && y < b[3];   //@ square
      if (covered) return true;        //@ found
    }
  }
  return false;                        //@ none
}
`,
        java: `
class Solution {
  static boolean postersOverlap(int[] a, int[] b) {
    for (int y = a[1]; y < a[3]; y++) {   //@ start
      for (int x = a[0]; x < a[2]; x++) {
        boolean covered = x >= b[0] && x < b[2] && y >= b[1] && y < b[3];   //@ square
        if (covered) return true;      //@ found
      }
    }
    return false;                      //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool postersOverlap(const vector<int>& a, const vector<int>& b) {
  for (int y = a[1]; y < a[3]; y++) {  //@ start
    for (int x = a[0]; x < a[2]; x++) {
      bool covered = x >= b[0] && x < b[2] && y >= b[1] && y < b[3];   //@ square
      if (covered) return true;        //@ found
    }
  }
  return false;                        //@ none
}
`,
      },
    },
    {
      id: 'four-ways-to-miss',
      name: 'Rule out the four ways to miss each other',
      time: 'O(1)', space: 'O(1)',
      cost: 'Four comparisons at most, no matter how large the posters are.',
      idea: [
        'There are many pictures of two posters that overlap: corner over corner, like a cross, one inside the other. But there are only four in which they do not: the second hangs completely to the right of the first, to the left of it, above it or below it.',
        'Each of the four is one comparison. If the first ends at 4 and the second begins at 4 or later, there is a gap or a touch. If none of the four holds, they overlap.',
      ],
      right: 'Each of the four pictures rules out shared area. And if none holds, then across each poster begins before the other ends, and upwards too. Across, the stretch from the later beginning to the earlier end has some length, and upwards as well. The two make a rectangle that belongs to both.',
      use: 'The usual test in games and drawing programs. It stops at the first gap, and most pairs of things are far apart.',
      views: { across: { type: 'intervals', label: 'left to right' }, upward: { type: 'intervals', label: 'bottom to top' } },
      *steps({ a, b }) {
        const both = { kept: [0, 1] }
        const draw = (x, y) => ({ across: across(a, b, x), upward: upward(a, b, y) })
        const tests = [
          ['beside', a[2], b[0], 'the first ends at', 'the second begins at', 'to the right of the first', 0], ['beside', b[2], a[0], 'the second ends at', 'the first begins at', 'to the left of the first', 0],
          ['above', a[3], b[1], 'the first ends at height', 'the second begins at height', 'above the first', 1], ['above', b[3], a[1], 'the second ends at height', 'the first begins at height', 'below the first', 1],
        ]
        yield { at: 'beside', say: 'Overlapping has many forms, but there are only four ways to miss: the second one hangs right of the first, left of it, above it or below it. Try all four.', vars: {}, ...draw({}, {}) }
        for (const [i, [at, end, begin, ends, begins, where, way]] of tests.entries()) {
          const miss = end <= begin, done = i >= 2
          yield { at, say: `Is the second one completely ${where}? ${ends[0].toUpperCase()}${ends.slice(1)} ${end}, ${begins} ${begin}. ${miss ? `${end === begin ? 'They only touch' : 'There is a gap'}, so the answer is false.` : 'No.'}`, vars: { end, begin }, ...draw(way ? both : { [miss ? 'bad' : 'now']: [0, 1] }, way ? { [miss ? 'bad' : 'now']: [0, 1] } : done ? both : {}) }
          if (miss) return false
        }
        yield { at: 'end', say: 'None of the four holds. So the posters share a stretch across and one upwards, and with it some area: true.', vars: {}, ...draw({ good: [0, 1] }, { good: [0, 1] }) }
        return true
      },
      code: {
        python: `
def posters_overlap(a, b):
    if a[2] <= b[0] or b[2] <= a[0]:   #@ beside
        return False
    if a[3] <= b[1] or b[3] <= a[1]:   #@ above
        return False
    return True                        #@ end
`,
        js: `
function postersOverlap(a, b) {
  if (a[2] <= b[0] || b[2] <= a[0]) return false;   //@ beside
  if (a[3] <= b[1] || b[3] <= a[1]) return false;   //@ above
  return true;                         //@ end
}
`,
        java: `
class Solution {
  static boolean postersOverlap(int[] a, int[] b) {
    if (a[2] <= b[0] || b[2] <= a[0]) return false;   //@ beside
    if (a[3] <= b[1] || b[3] <= a[1]) return false;   //@ above
    return true;                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool postersOverlap(const vector<int>& a, const vector<int>& b) {
  if (a[2] <= b[0] || b[2] <= a[0]) return false;   //@ beside
  if (a[3] <= b[1] || b[3] <= a[1]) return false;   //@ above
  return true;                         //@ end
}
`,
      },
    },
    {
      id: 'the-shared-part',
      name: 'Work out the shared part and look at its size',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two times the larger and two times the smaller of two numbers, then two comparisons.',
      idea: [
        'Suppose there is a shared part. It can only begin where both posters have begun, so at the larger of the two left edges. It has to end where the first of them ends, at the smaller of the two right edges. Upwards it is the same with the lower and upper edges.',
        'Now look at the four numbers. If left is below right and bottom below top, the part is there. If they are equal, it has no width, and the posters touch. If they stand the wrong way round, there is a gap.',
      ],
      right: 'A place lies in both posters exactly when it is right of both left edges, left of both right edges, above both lower and below both upper edges. Of two left edges only the larger one matters, of two right edges only the smaller one. So the four numbers describe the shared part completely, and it has some area only with a width and a height above 0.',
      use: 'When you also want to know which part is shared or how large it is. The same lines cut a picture to the size of a window.',
      views: { wall: { type: 'plane', label: 'the posters and the part they share' } },
      *steps({ a, b }) {
        const left = Math.max(a[0], b[0]), right = Math.min(a[2], b[2]), bottom = Math.max(a[1], b[1]), top = Math.min(a[3], b[3])
        yield { at: 'left', say: `Where could a shared part be? The posters begin at ${a[0]} and at ${b[0]} from the left. From ${left} on there can be both.`, vars: { left }, wall: wall(a, b, { tone: { now: a[0] === left ? [0, 3] : [4, 7] } }) }
        yield { at: 'right', say: `They end at ${a[2]} and at ${b[2]}. After ${right} one of them is over.`, vars: { left, right }, wall: wall(a, b, { tone: { now: a[2] === right ? [1, 2] : [5, 6] } }) }
        yield { at: 'bottom', say: `Upwards they begin at ${a[1]} and at ${b[1]}, so the shared part begins at ${bottom}.`, vars: { left, right, bottom }, wall: wall(a, b, { tone: { now: a[1] === bottom ? [0, 1] : [4, 5] } }) }
        yield { at: 'top', say: `They end at ${a[3]} and at ${b[3]}, so the shared part ends at ${top}.`, vars: { left, right, bottom, top }, wall: wall(a, b, { tone: { now: a[3] === top ? [2, 3] : [6, 7] } }) }
        const wide = right - left, high = top - bottom, yes = wide > 0 && high > 0, said = (n, from, to) => (n > 0 ? `${from} is below ${to}` : n ? `${from} is above ${to}, that is a gap` : `${from} and ${to} are equal, that is only a touch`)
        yield { at: 'end', say: yes ? `${said(wide, left, right)}, and ${said(high, bottom, top)}. The shared part is ${wide} wide and ${high} high: true.` : `${wide > 0 ? `Upwards ${said(high, bottom, top)}` : `Across ${said(wide, left, right)}`}. So no area is shared: false.`, vars: { left, right, bottom, top }, wall: wall(a, b, yes ? { more: [left, bottom, right, top], looks: ['good', 'good'] } : { looks: ['bad', 'bad'] }) }
        return yes
      },
      code: {
        python: `
def posters_overlap(a, b):
    left = max(a[0], b[0])             #@ left
    right = min(a[2], b[2])            #@ right
    bottom = max(a[1], b[1])           #@ bottom
    top = min(a[3], b[3])              #@ top
    return left < right and bottom < top   #@ end
`,
        js: `
function postersOverlap(a, b) {
  const left = Math.max(a[0], b[0]);   //@ left
  const right = Math.min(a[2], b[2]);  //@ right
  const bottom = Math.max(a[1], b[1]); //@ bottom
  const top = Math.min(a[3], b[3]);    //@ top
  return left < right && bottom < top; //@ end
}
`,
        java: `
class Solution {
  static boolean postersOverlap(int[] a, int[] b) {
    int left = Math.max(a[0], b[0]);   //@ left
    int right = Math.min(a[2], b[2]);  //@ right
    int bottom = Math.max(a[1], b[1]); //@ bottom
    int top = Math.min(a[3], b[3]);    //@ top
    return left < right && bottom < top;   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool postersOverlap(const vector<int>& a, const vector<int>& b) {
  int left = max(a[0], b[0]);          //@ left
  int right = min(a[2], b[2]);         //@ right
  int bottom = max(a[1], b[1]);        //@ bottom
  int top = min(a[3], b[3]);           //@ top
  return left < right && bottom < top; //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only for a corner of one poster in the other',
      js: `
function postersOverlap(a, b) {
  const holds = (p, x, y) => x > p[0] && x < p[2] && y > p[1] && y < p[3];
  const corner = (p, q) => holds(p, q[0], q[1]) || holds(p, q[2], q[1]) || holds(p, q[0], q[3]) || holds(p, q[2], q[3]);
  return corner(a, b) || corner(b, a);
}
`,
    },
    {
      name: 'Counts posters that only touch',
      js: `
function postersOverlap(a, b) {
  return a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
}
`,
    },
    {
      name: 'Is content with an overlap in one direction',
      js: `
function postersOverlap(a, b) {
  return (a[0] < b[2] && b[0] < a[2]) || (a[1] < b[3] && b[1] < a[3]);
}
`,
    },
    {
      name: 'Expects the first poster to hang further left',
      js: `
function postersOverlap(a, b) {
  return b[0] < a[2] && b[0] >= a[0] && a[1] < b[3] && b[1] < a[3];
}
`,
    },
  ],
  mistakes: [
    { title: 'Testing the corners', text: 'Two posters that lie like a cross share the middle, and still all eight corners are outside the other one. The corner test finds many overlaps, but not all of them.', wrong: 'Looks only for a corner of one poster in the other', shows: { a: [0, 3, 9, 5], b: [3, 0, 5, 8] } },
    { title: 'Counting a touch', text: 'If one ends at 4 and the other begins at 4, the shared part is 0 wide. Whether that counts is a question of the task, not of the method. Here it does not, so the comparisons for a miss need `<=`.', wrong: 'Counts posters that only touch', shows: { a: [0, 0, 4, 4], b: [4, 1, 7, 6] } },
    { title: 'Joining the two directions with “or”', text: 'Two posters far above each other are in line when seen from above, and still have nothing in common. There has to be a shared stretch across **and** one upwards.', wrong: 'Is content with an overlap in one direction', shows: { a: [1, 1, 8, 3], b: [2, 5, 6, 8] } },
    { title: 'Assuming an order of the two', text: 'It is tempting to draw the first poster on the left. The input does not promise that. Take the larger of the two left edges, then the order does not matter.', wrong: 'Expects the first poster to hang further left', shows: { a: [4, 3, 9, 7], b: [1, 1, 6, 5] } },
    { title: 'Mixing up the four places', text: 'Here the numbers are left, bottom, right, top. Other programs give left, top, width, height, and on screens the height counts downwards. Write down once what the four stand for, and turn them into this form first.' },
  ],
  questions: [
    { q: 'How do I get the shared area?', a: 'Multiply the width of the shared part by its height, and take 0 for each of them that is below 0. With a billion on each side the area has 19 digits, so use a 64-bit number in Java and C++ and `BigInt` in JavaScript.' },
    { q: 'What if the rectangles are turned?', a: 'The idea stays: they miss each other exactly when some line runs between them. For turned rectangles it is enough to try the directions of their sides. Look at both along such a direction and compare the two stretches.' },
    { q: 'How does it work for boxes in space?', a: 'Add the third direction: front and back get a comparison just like left and right. All three stretches need a shared part. Two boxes in a game are compared in this way hundreds of times per picture.' },
    { q: 'How do I find all overlapping pairs among many rectangles?', a: 'Not by testing each pair. Move an upright line from left to right over all of them and keep those it cuts at the moment. Only these can overlap, and among them only the heights have to be compared. Where one ends and another begins at the same place, drop the old one first, because a touch does not count.' },
    { q: 'How large is the area that both cover together?', a: 'Add the two areas and take away the shared one, because it was counted twice. For the first example that is 20 + 20 - 4 = 36.' },
  ],
  related: ['merge-overlapping-intervals', 'do-two-segments-cross'],
}
