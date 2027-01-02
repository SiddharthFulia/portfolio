const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const minus = (v) => String(v).replace('-', '−')
const put = (v) => (v < 0 ? `(−${-v})` : `${v}`)
const far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const dot = (a, b, c) => (b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1])
const PLANK = { plank: { type: 'plane', label: 'the three marks on the plank' } }
// Side k lies opposite mark k
const plank = (marks, { sides = {}, tone = {} } = {}) => ({ points: marks, lines: [[1, 2], [2, 0], [0, 1]].map(([i, j], k) => (sides[k] ? [i, j, sides[k]] : [i, j])), tone })
const WORDS = { pointed: 'narrower than a right angle', right: 'exactly a right angle', blunt: 'wider than a right angle' }

export default {
  rank: 30001,
  title: 'Pointed, right or blunt',
  known: ['dot product', 'theorem of Pythagoras'],
  also: ['acute, right or obtuse triangle', 'type of triangle by angles', 'classify triangle by its largest angle', 'triangle angle check'],
  level: 'easy',
  sections: ['sorting'],
  parts: { geometry: 'polygons-and-rectangles', sorting: 'custom-order' },
  tags: ['geometry', 'maths', 'sorting'],
  topics: [],
  about: 'Three points make a triangle. Is its widest corner narrower than a right angle, exactly one, or wider?',

  task: [
    'A carpenter has put three `marks` on a plank, each one `[x, y]`. She saws from mark to mark in straight lines and gets a triangle. Now look at its widest corner.',
    'Return `"pointed"` if it is narrower than a right angle, `"right"` if it is exactly a right angle, and `"blunt"` if it is wider.',
    'If all three marks lie on one line, there is no triangle. Then return `"flat"`. Marks at the same place are on one line, too.',
  ],
  call: {
    name: 'widestCorner',
    takes: { marks: { type: 'int[][]', label: 'Places of the three marks', min: -20000000, max: 20000000, least: 3, upTo: 3, wide: 2, most: 3 } },
    gives: 'string',
    valid({ marks }) { if (marks.some((p) => p.length !== 2)) return 'Every mark needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { marks: [[1, 3], [6, 2], [9, 7]] }, out: 'blunt', why: 'The corner at (6, 2) is wider than a right angle. The other two are narrow.' },
    { in: { marks: [[2, 6], [8, 4], [4, 1]] }, out: 'pointed', why: 'All three corners are narrower than a right angle.' },
    { in: { marks: [[7, 5], [2, 3], [4, -2]] }, out: 'right', why: 'From (2, 3) it goes 5 across and 2 up to one mark, and 2 across and 5 down to the other. These two ways are at a right angle.' },
    { in: { marks: [[1, 0], [7, 4], [4, 2]] }, out: 'flat', why: 'All three marks lie on one line.' },
  ],
  limits: [
    { is: 'x and y from -20,000,000 to 20,000,000', so: 'The square of a side can reach 3.2 quadrillion. That needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'You do not need the angle itself. What does the theorem of Pythagoras say about the three sides if there is a right angle?',
    'In a triangle with a blunt corner the side opposite to it is longer than that, in a pointed one shorter. So which side do you compare with the other two?',
  ],
  asks: {
    views: PLANK,
    *steps({ marks }) {
      yield { say: 'Three marks on a plank, and the cuts between them. How wide is the widest corner?', plank: plank(marks) }
      yield { say: 'The corner at (1, 3) is narrow. But it is not the widest one, so it does not decide.', plank: plank(marks, { sides: { 1: 'bad', 2: 'bad' }, tone: { bad: [0] } }) }
      yield { say: 'The widest corner is at (6, 2), and it is wider than a right angle. So the answer is "blunt".', plank: plank(marks, { sides: { 0: 'good', 2: 'good' }, tone: { good: [1] } }) }
    },
  },
  hidden: [
    { name: 'A right angle at the last mark', in: { marks: [[5, 2], [-2, 13], [1, 1]] }, breaks: 'Looking at the first corner only. The right angle is at (1, 1), and its sides are roots that no decimal number holds exactly.', catches: ['Only looks at the first corner', 'Takes roots and squares them again'] },
    { name: 'A right angle that lies askew', in: { marks: [[0, 0], [1, 5], [-10, 2]] }, breaks: 'Roots again. The squares of the two short sides are 26 and 104, and together they make 130.', catches: ['Takes roots and squares them again'] },
    { name: 'On one line, out of order', in: { marks: [[-3, -1], [3, 3], [0, 1]] }, breaks: 'Forgetting that there may be no triangle. The mark in the middle comes last.', catches: ['Forgets marks on one line'] },
    { name: 'Two marks at one place', in: { marks: [[2, 5], [7, 1], [2, 5]] }, breaks: 'A side of length 0. By Pythagoras this looks like a right angle, but it is no triangle.', catches: ['Forgets marks on one line'] },
    { name: 'All three at one place', in: { marks: [[-4, 4], [-4, 4], [-4, 4]] }, breaks: 'The same with no side at all. Every sum is 0 here.', catches: ['Forgets marks on one line'] },
    { name: 'A thin triangle', in: { marks: [[-4193, -3727], [4184, 3719], [0, 0]] }, breaks: 'Telling flat ones by their lengths. The cross product is 1, so this is a triangle. But with rounded roots the two short sides together are as long as the long one.', catches: ['Finds flat ones by their lengths', 'Rounds the angles to whole degrees'] },
    { name: 'A thin one that stands upright', in: { marks: [[304, 2137173], [-195, -1370884], [0, 0]] }, breaks: 'A tolerance for marks on one line. The mark in the middle is less than a millionth off the line, and that is enough for a triangle.', catches: ['Finds flat ones by their lengths', 'Rounds the angles to whole degrees'] },
    { name: 'A thin one from end to end', in: { marks: [[346673, 120307], [-19398230, -18072190], [19887781, 18125032]] }, breaks: 'The same with the longest sides. The mark in the middle is about 0.00000002 off the line, and the cross product is still exactly 1.', catches: ['Finds flat ones by their lengths', 'Compares lengths instead of squares'] },
    { name: 'Wider by a hair', in: { marks: [[20000000, 1], [0, 0], [-1, 19999999]] }, breaks: 'Any angle with decimals. The corner at (0, 0) is wider than a right angle by less than a billionth of a degree.', catches: ['Rounds the angles to whole degrees', 'Compares lengths instead of squares'] },
    { name: 'Narrower by a hair', in: { marks: [[-1, 20000000], [19999999, 1], [0, 0]] }, breaks: 'A tolerance around the right angle. This one is narrower, and the squares differ by 2.', catches: ['Rounds the angles to whole degrees'] },
    { name: 'Just beyond 32 bits', in: { marks: [[0, 0], [50000, 1], [20000, 30000]] }, breaks: 'Squares in 32 bits. The one of the longest side is 2.5 billion and comes out negative.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'A large right angle that lies askew', in: { marks: [[-79002, 60000], [1000, 0], [31000, 40001]] }, breaks: 'Squares in 32 bits again. They wrap around, and after sorting another side is the last one.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'The largest plank', in: { marks: [[20000000, -20000000], [-20000000, 20000000], [-20000000, -20000000]] }, breaks: 'The largest square of a side, 3.2 quadrillion. The corner is exactly a right angle, and one wrong digit would change that.' },
  ],
  random(r) {
    const a = [r.int(0, 8), r.int(0, 8)], b = [r.int(0, 8), r.int(0, 8)], dice = r.int(1, 10)
    if (dice <= 2) { const k = r.pick([-1, 1, 2]); return { marks: r.shuffle([a, b, [a[0] - k * (b[1] - a[1]), a[1] + k * (b[0] - a[0])]]) } }
    if (dice === 3) { const k = r.int(-1, 3); return { marks: r.shuffle([a, b, [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])]]) } }
    return { marks: [a, b, [r.int(0, 8), r.int(0, 8)]] }
  },
  worst: (n) => ({ marks: [[-n, 3], [n, -2], [5, 20000000]] }),

  approaches: [
    {
      id: 'squares-of-the-sides',
      name: 'Compare the squares of the sides',
      time: 'O(1)', space: 'O(1)',
      cost: 'Three squares of distances, one sort of three numbers and one cross product. That is always the same small amount of work.',
      idea: [
        'The widest corner lies opposite to the longest side. So find out which side that is: compute the squares of all three and sort them.',
        'With a right angle the theorem of Pythagoras holds, and the two smaller squares together are as large as the largest. If the corner gets wider, the side opposite to it grows, and the largest square is more than that. If it gets narrower, it is less.',
        'First rule out that there is no triangle. Twice its area is the cross product of two sides, and it is 0 exactly when the marks lie on one line.',
      ],
      right: 'Keep two sides and open the angle between them like a pair of scissors. The distance of the two tips grows all the time, and at a right angle its square is exactly the sum of the other two. So larger means wider and smaller means narrower. No root is taken, so everything stays a whole number.',
      use: 'When you only know the lengths of the sides, or their squares, and no places.',
      views: { ...PLANK, squares: { type: 'row', label: 'squares of the sides', index: false } },
      *steps({ marks }) {
        const [a, b, c] = marks, area = cross(a, b, c), all = [far(b, c), far(c, a), far(a, b)], order = [0, 1, 2].sort((i, j) => all[i] - all[j] || i - j), [small, middle, large] = order.map((i) => all[i])
        const blank = { cells: ['·', '·', '·'] }
        if (area === 0) { yield { at: ['area', 'flat'], say: 'The cross product of two sides is 0. So the marks lie on one line, and the answer is "flat".', vars: { area }, plank: plank(marks, { tone: { bad: [0, 1, 2] } }), squares: blank }; return 'flat' }
        yield { at: 'area', say: `The cross product of two sides is ${minus(area)}. That is not 0, so there is a triangle.`, vars: { area }, plank: plank(marks), squares: blank }
        yield { at: 'squares', say: `The squares of the sides are ${all.join(', ')}. No root is needed.`, vars: {}, plank: plank(marks), squares: { cells: all } }
        yield { at: 'sort', say: `Sorted, the largest is ${large}. The widest corner lies opposite to this side, at ${name(marks[order[2]])}.`, vars: { small, middle, large }, plank: plank(marks, { sides: { [order[2]]: 'now' }, tone: { now: [order[2]] } }), squares: { cells: [small, middle, large], tone: { now: [2] } } }
        const word = small + middle === large ? 'right' : small + middle < large ? 'blunt' : 'pointed'
        yield { at: word, say: `${small} + ${middle} = ${small + middle} is ${word === 'right' ? 'exactly' : word === 'blunt' ? 'less than' : 'more than'} ${large}. So the corner is ${WORDS[word]}, and the answer is "${word}".`, vars: { small, middle, large }, plank: plank(marks, { sides: { [order[2]]: 'good' }, tone: { good: [order[2]] } }), squares: { cells: [small, middle, large], tone: { pair: [0, 1], good: [2] } } }
        return word
      },
      code: {
        python: `
def square(p, q):
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2

def widest_corner(marks):
    a, b, c = marks
    area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])           #@ area
    if area == 0:
        return "flat"                                        #@ flat
    sides = [square(b, c), square(c, a), square(a, b)]       #@ squares
    small, middle, large = sorted(sides)                     #@ sort
    if small + middle == large:
        return "right"                                       #@ right
    if small + middle < large:
        return "blunt"                                       #@ blunt
    return "pointed"                                         #@ pointed
`,
        js: `
const square = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

function widestCorner([a, b, c]) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);      //@ area
  if (area === 0) {
    return 'flat';                                           //@ flat
  }
  const sides = [square(b, c), square(c, a), square(a, b)];  //@ squares
  const [small, middle, large] = sides.sort((p, q) => p - q);                      //@ sort
  if (small + middle === large) {
    return 'right';                                          //@ right
  }
  if (small + middle < large) {
    return 'blunt';                                          //@ blunt
  }
  return 'pointed';                                          //@ pointed
}
`,
        java: `
import java.util.*;

class Solution {
  static long square(int[] p, int[] q) {
    long x = p[0] - q[0], y = p[1] - q[1];
    return x * x + y * y;
  }

  static String widestCorner(int[][] marks) {
    int[] a = marks[0], b = marks[1], c = marks[2];
    long one = (long) (b[0] - a[0]) * (c[1] - a[1]);         //@ area
    long two = (long) (b[1] - a[1]) * (c[0] - a[0]);         //@ area
    if (one == two) {
      return "flat";                                         //@ flat
    }
    long[] sides = {square(b, c), square(c, a), square(a, b)};                     //@ squares
    Arrays.sort(sides);                                      //@ sort
    if (sides[0] + sides[1] == sides[2]) {
      return "right";                                        //@ right
    }
    if (sides[0] + sides[1] < sides[2]) {
      return "blunt";                                        //@ blunt
    }
    return "pointed";                                        //@ pointed
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long square(const vector<int>& p, const vector<int>& q) {
  long long x = p[0] - q[0], y = p[1] - q[1];
  return x * x + y * y;
}

string widestCorner(const vector<vector<int>>& marks) {
  const auto &a = marks[0], &b = marks[1], &c = marks[2];
  long long one = (long long) (b[0] - a[0]) * (c[1] - a[1]);  //@ area
  long long two = (long long) (b[1] - a[1]) * (c[0] - a[0]);  //@ area
  if (one == two) {
    return "flat";                                           //@ flat
  }
  vector<long long> sides = {square(b, c), square(c, a), square(a, b)};            //@ squares
  sort(sides.begin(), sides.end());                          //@ sort
  if (sides[0] + sides[1] == sides[2]) {
    return "right";                                          //@ right
  }
  if (sides[0] + sides[1] < sides[2]) {
    return "blunt";                                          //@ blunt
  }
  return "pointed";                                          //@ pointed
}
`,
      },
    },
    {
      id: 'dot-product-at-each-corner',
      name: 'Ask every corner for its dot product',
      time: 'O(1)', space: 'O(1)',
      cost: 'One dot product for each of the three corners and one cross product. Nothing is sorted.',
      idea: [
        'Stand at one corner and look along both sides. Multiply how far they go across, multiply how far they go up, and add the two. This is the dot product of the two sides.',
        'Its sign tells everything about the angle: above 0 it is narrower than a right angle, 0 is exactly a right angle, and below 0 it is wider.',
        'A triangle has at most one corner that is right or wider. So take the smallest of the three dot products. It belongs to this corner if there is one.',
      ],
      right: 'The dot product is the length of one side times the shadow that the other side throws on its line. The shadow points forward for a narrow angle, has no length at a right angle and points backward for a wide one. Only a triangle counts here, so marks on one line are sorted out by the cross product first.',
      use: 'When you have places and want to know about one certain corner. In space the same sign works with a third product added.',
      views: PLANK,
      *steps({ marks }) {
        const [a, b, c] = marks, area = cross(a, b, c)
        if (area === 0) { yield { at: ['area', 'flat'], say: 'The cross product is 0, so there is no triangle. The answer is "flat".', vars: { area }, plank: plank(marks, { tone: { bad: [0, 1, 2] } }) }; return 'flat' }
        yield { at: 'area', say: `The cross product is ${minus(area)}, so the marks do not lie on one line.`, vars: { area }, plank: plank(marks) }
        const all = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(([i, j, k]) => dot(marks[i], marks[j], marks[k]))
        for (const [i, j, k] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
          const p = marks[i], q = marks[j], s = marks[k]
          yield { at: 'corner', say: `At ${name(p)}: ${put(q[0] - p[0])} · ${put(s[0] - p[0])} + ${put(q[1] - p[1])} · ${put(s[1] - p[1])} = ${minus(all[i])}. ${all[i] > 0 ? 'Above 0, so this corner is pointed.' : all[i] < 0 ? 'Below 0, so this corner is blunt.' : 'This corner is a right angle.'}`, vars: {}, plank: plank(marks, { sides: { [j]: 'now', [k]: 'now' }, tone: { now: [i] } }) }
        }
        const least = Math.min(...all), at = all.indexOf(least), word = least === 0 ? 'right' : least < 0 ? 'blunt' : 'pointed'
        yield { at: ['least', word], say: `The smallest of the three is ${minus(least)}, at ${name(marks[at])}. It belongs to the widest corner, so the answer is "${word}".`, vars: { least }, plank: plank(marks, { sides: { [(at + 1) % 3]: 'good', [(at + 2) % 3]: 'good' }, tone: { good: [at] } }) }
        return word
      },
      code: {
        python: `
def dot(a, b, c):                        # of the sides from a to b and from a to c
    return (b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1])

def widest_corner(marks):
    a, b, c = marks
    area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])           #@ area
    if area == 0:
        return "flat"                                        #@ flat
    corners = [dot(a, b, c), dot(b, c, a), dot(c, a, b)]     #@ corner
    least = min(corners)                                     #@ least
    if least == 0:
        return "right"                                       #@ right
    if least < 0:
        return "blunt"                                       #@ blunt
    return "pointed"                                         #@ pointed
`,
        js: `
// The dot product of the sides from a to b and from a to c
const dot = (a, b, c) => (b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1]);

function widestCorner([a, b, c]) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);      //@ area
  if (area === 0) {
    return 'flat';                                           //@ flat
  }
  const corners = [dot(a, b, c), dot(b, c, a), dot(c, a, b)];                      //@ corner
  const least = Math.min(...corners);                        //@ least
  if (least === 0) {
    return 'right';                                          //@ right
  }
  if (least < 0) {
    return 'blunt';                                          //@ blunt
  }
  return 'pointed';                                          //@ pointed
}
`,
        java: `
class Solution {
  static long dot(int[] a, int[] b, int[] c) {   // of the sides from a to b and from a to c
    return (long) (b[0] - a[0]) * (c[0] - a[0]) + (long) (b[1] - a[1]) * (c[1] - a[1]);
  }

  static String widestCorner(int[][] marks) {
    int[] a = marks[0], b = marks[1], c = marks[2];
    long one = (long) (b[0] - a[0]) * (c[1] - a[1]);         //@ area
    long two = (long) (b[1] - a[1]) * (c[0] - a[0]);         //@ area
    if (one == two) {
      return "flat";                                         //@ flat
    }
    long atA = dot(a, b, c), atB = dot(b, c, a), atC = dot(c, a, b);               //@ corner
    long least = Math.min(atA, Math.min(atB, atC));          //@ least
    if (least == 0) {
      return "right";                                        //@ right
    }
    if (least < 0) {
      return "blunt";                                        //@ blunt
    }
    return "pointed";                                        //@ pointed
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long dot(const vector<int>& a, const vector<int>& b, const vector<int>& c) {
  long long x = (long long) (b[0] - a[0]) * (c[0] - a[0]);  // the sides from a to b
  long long y = (long long) (b[1] - a[1]) * (c[1] - a[1]);  // and from a to c
  return x + y;
}

string widestCorner(const vector<vector<int>>& marks) {
  const auto &a = marks[0], &b = marks[1], &c = marks[2];
  long long one = (long long) (b[0] - a[0]) * (c[1] - a[1]);  //@ area
  long long two = (long long) (b[1] - a[1]) * (c[0] - a[0]);  //@ area
  if (one == two) {
    return "flat";                                           //@ flat
  }
  long long least = min({dot(a, b, c), dot(b, c, a), dot(c, a, b)});               //@ corner least
  if (least == 0) {
    return "right";                                          //@ right
  }
  if (least < 0) {
    return "blunt";                                          //@ blunt
  }
  return "pointed";                                          //@ pointed
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only looks at the first corner',
      js: `
function widestCorner([a, b, c]) {
  const x = b[0] - a[0], y = b[1] - a[1], u = c[0] - a[0], v = c[1] - a[1], dot = x * u + y * v;
  if (x * v === y * u) return 'flat';
  return dot === 0 ? 'right' : dot < 0 ? 'blunt' : 'pointed';
}
`,
    },
    {
      name: 'Compares lengths instead of squares',
      js: `
function widestCorner([a, b, c]) {
  if ((b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) return 'flat';
  const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const [small, middle, large] = [far(b, c), far(c, a), far(a, b)].sort((p, q) => p - q);
  return small + middle === large ? 'right' : small + middle < large ? 'blunt' : 'pointed';
}
`,
    },
    {
      name: 'Takes roots and squares them again',
      js: `
function widestCorner([a, b, c]) {
  if ((b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) return 'flat';
  const far = (p, q) => Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
  const [small, middle, large] = [far(b, c), far(c, a), far(a, b)].sort((p, q) => p - q);
  const sum = small * small + middle * middle, square = large * large;
  return sum === square ? 'right' : sum < square ? 'blunt' : 'pointed';
}
`,
    },
    {
      name: 'Forgets marks on one line',
      js: `
function widestCorner([a, b, c]) {
  const far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  const [small, middle, large] = [far(b, c), far(c, a), far(a, b)].sort((p, q) => p - q);
  return small + middle === large ? 'right' : small + middle < large ? 'blunt' : 'pointed';
}
`,
    },
    {
      name: 'Finds flat ones by their lengths',
      js: `
function widestCorner([a, b, c]) {
  const far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  const [small, middle, large] = [far(b, c), far(c, a), far(a, b)].sort((p, q) => p - q);
  if (Math.abs(Math.sqrt(small) + Math.sqrt(middle) - Math.sqrt(large)) < 1e-9) return 'flat';
  return small + middle === large ? 'right' : small + middle < large ? 'blunt' : 'pointed';
}
`,
    },
    {
      name: 'Rounds the angles to whole degrees',
      js: `
function widestCorner([a, b, c]) {
  const angle = (p, q, s) => {
    const x = q[0] - p[0], y = q[1] - p[1], u = s[0] - p[0], v = s[1] - p[1];
    return Math.round((Math.atan2(Math.abs(x * v - y * u), x * u + y * v) * 180) / Math.PI);
  };
  const most = Math.max(angle(a, b, c), angle(b, c, a), angle(c, a, b));
  if (most === 180 || (b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) return 'flat';
  return most === 90 ? 'right' : most > 90 ? 'blunt' : 'pointed';
}
`,
    },
    {
      name: 'Keeps the squares in 32 bits',
      js: `
function widestCorner([a, b, c]) {
  if ((b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) return 'flat';
  const far = (p, q) => (Math.imul(p[0] - q[0], p[0] - q[0]) + Math.imul(p[1] - q[1], p[1] - q[1])) | 0;
  const [small, middle, large] = [far(b, c), far(c, a), far(a, b)].sort((p, q) => p - q), sum = (small + middle) | 0;
  return sum === large ? 'right' : sum < large ? 'blunt' : 'pointed';
}
`,
    },
  ],
  mistakes: [
    { title: 'The wrong corner', text: 'The marks come in any order, so the widest corner can be at any of them. Find the longest side first, or look at all three corners.', wrong: 'Only looks at the first corner', shows: { marks: [[1, 3], [6, 2], [9, 7]] } },
    { title: 'Lengths instead of squares', text: 'Two sides together are always longer than the third, in every triangle. So this comparison says nothing about the angle. The theorem of Pythagoras is about the squares.', wrong: 'Compares lengths instead of squares', shows: { marks: [[7, 5], [2, 3], [4, -2]] } },
    { title: 'A root and back', text: 'The square of a rounded root is not the number you began with. Then a right angle looks a tiny bit pointed or blunt. You need the squares anyway, so never take the root.', wrong: 'Takes roots and squares them again', shows: { marks: [[5, 8], [2, 2], [8, -1]] } },
    { title: 'No triangle at all', text: 'For three marks on one line the largest square is more than the sum of the other two, just as with a blunt corner. And two marks at one place look like a right angle. So test this case first.', wrong: 'Forgets marks on one line', shows: { marks: [[1, 0], [7, 4], [4, 2]] } },
    { title: 'Flat by the lengths', text: 'On one line two sides together are as long as the third, so it is tempting to test just that. But in a very thin triangle they are longer by so little that rounded roots do not show it. The cross product is a whole number and 0 only on a line.', wrong: 'Finds flat ones by their lengths', shows: { marks: [[0, 0], [8377, 7446], [4193, 3727]] } },
  ],
  questions: [
    { q: 'Can a triangle have two corners that are right or blunt?', a: 'No. The three corners always make 180 degrees together. Two of at least 90 degrees would use all of it up, and nothing would be left for the third.' },
    { q: 'How are the two ways connected?', a: 'Work out the square of the side opposite to a corner: it is the sum of the other two squares minus two times the dot product at this corner. So the sign of the dot product and the comparison of the squares say the same.' },
    { q: 'How would you get the angle in degrees?', a: 'Put the cross product, without its sign, and the dot product of the corner into `atan2`. It returns the angle in radians, and multiplied by 180 / π it is in degrees. This is steadier than `acos` for very narrow and very wide angles.' },
  ],
  related: ['nearest-point-of-a-segment', 'where-do-two-lines-meet', 'triangles-around-the-centre'],
}
