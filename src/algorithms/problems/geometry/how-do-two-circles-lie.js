const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const round = (v) => Math.round(v * 100) / 100
const way = (x, y) => [x && `${Math.abs(x)} to the ${x < 0 ? 'left' : 'right'}`, y && `${Math.abs(y)} ${y < 0 ? 'down' : 'up'}`].filter(Boolean).join(' and ')
const LINE = { bars: { type: 'intervals', label: 'both hoops on the line through their middles' } }
// What each hoop covers on this line, counted from the middle of the large one
const both = ([x, y, big], [u, v, small], tone = {}) => {
  const d = Math.hypot(u - x, v - y)
  return { bars: [[-big, big, 'large'], [round(d - small), round(d + small), 'small']], row: [0, 1], tone, at: { edge: big } }
}
// Where the square of the distance lies between the two others
const squares = (distance, gap, sum, tone = {}) => ({ from: 0, to: Math.max(distance, sum), points: [...new Set([gap, distance, sum])].sort((a, b) => a - b), at: { distance, gap, sum }, tone })
const WORDS = { equal: 'The two hoops are the same circle', apart: 'They do not reach each other', 'touch outside': 'They touch from outside', cross: 'They cross in two places', 'touch inside': 'The smaller one touches the larger one from inside', inside: 'The smaller one lies inside the larger one without touching it' }
function lie([x, y, r], [u, v, s]) {
  const d = (u - x) ** 2 + (v - y) ** 2, sum = (r + s) ** 2, gap = (r - s) ** 2
  return d === 0 && r === s ? 'equal' : d > sum ? 'apart' : d === sum ? 'touch outside' : d > gap ? 'cross' : d === gap ? 'touch inside' : 'inside'
}

export default {
  rank: 30002,
  title: 'How do two circles lie',
  known: ['theorem of Pythagoras'],
  also: ['relative position of two circles', 'circle intersection test', 'do two circles touch or intersect', 'two circles collision'],
  level: 'easy',
  parts: { geometry: 'circles' },
  tags: ['geometry', 'maths'],
  topics: [],
  about: 'Two circles can be apart, touch, cross, lie inside each other or be equal. Find out which, without any rounding.',

  task: [
    'Two thin hoops lie on the floor of a gym. Each one is given as `[x, y, r]`: the place of its middle and its radius, which is at least 1.',
    'Return how they lie: `"apart"` if neither reaches the other, `"touch outside"` if they meet in one place and lie beside each other, `"cross"` if they meet in two places, `"touch inside"` if they meet in one place and one lies in the other, `"inside"` if one lies in the other without touching it, and `"equal"` if they are the same circle.',
  ],
  call: {
    name: 'howTheyLie',
    takes: {
      first: { type: 'int[]', label: 'First hoop', min: -20000000, max: 20000000, least: 3, upTo: 3, most: 3 },
      second: { type: 'int[]', label: 'Second hoop', min: -20000000, max: 20000000, least: 3, upTo: 3, most: 3 },
    },
    gives: 'string',
    valid({ first, second }) { if (first[2] < 1 || second[2] < 1) return 'A radius has to be at least 1.' },
  },
  examples: [
    { in: { first: [7, 6, 9], second: [4, 2, 3] }, out: 'inside', why: 'The middles are 5 apart. So the second hoop comes at most 5 + 3 = 8 away from the middle of the first one, and that one reaches 9 far.' },
    { in: { first: [1, 2, 4], second: [9, 8, 6] }, out: 'touch outside', why: 'The middles are 8 across and 6 up from each other, which is a distance of 10. That is exactly 4 + 6.' },
    { in: { first: [0, 0, 3], second: [4, 1, 2] }, out: 'cross', why: 'The distance is about 4.12. That is less than 3 + 2, and more than 3 − 2.' },
    { in: { first: [-2, 3, 2], second: [1, 7, 7] }, out: 'touch inside', why: 'The distance is 5, which is 7 − 2. The small hoop touches the large one from inside.' },
  ],
  limits: [
    { is: 'x and y from -20,000,000 to 20,000,000', so: 'The square of the distance can reach 3.2 quadrillion. It needs 64 bits, and JavaScript still holds it exactly.' },
    { is: 'Whole radii up to 20,000,000', so: 'Two hoops that almost touch can miss each other by about a hundred millionth. A usual tolerance such as 0.000001 is far too large for that.' },
  ],
  hints: [
    'Only three numbers count: the distance of the middles and the two radii. Draw a line through both middles. Where does each hoop cut it?',
    'The hoops touch from outside if the distance is the sum of the radii. For which distance do they touch from inside?',
  ],
  asks: {
    views: LINE,
    *steps({ first, second }) {
      yield { say: 'The first hoop has its middle at (7, 6) and the radius 9, the second one at (4, 2) has the radius 3.', bars: both(first, second) }
      yield { say: 'The middles are 3 across and 4 down from each other, so their distance is 5. On the line through them the first hoop reaches 9 to both sides.', bars: both(first, second, { pair: [0] }) }
      yield { say: 'The second one covers 2 to 8 there. It lies in the first one and does not touch it, so the answer is "inside".', bars: both(first, second, { pair: [0], good: [1] }) }
    },
  },
  hidden: [
    { name: 'The same hoop twice', in: { first: [-3, 8, 4], second: [-3, 8, 4] }, breaks: 'Testing for touching first. The distance is 0, and so is the difference of the radii, but the hoops share all places.', catches: ['Forgets equal circles'] },
    { name: 'One middle, two sizes', in: { first: [5, -1, 2], second: [5, -1, 9] }, breaks: 'Taking equal middles for equal hoops. The radii are different, so the small one lies inside.', catches: ['Takes equal middles for equal circles', 'Forgets circles that lie inside'] },
    { name: 'The first one is the small one', in: { first: [2, 2, 1], second: [0, 1, 8] }, breaks: 'Subtracting the radii in the given order. 1 − 8 is below 0, and no distance is smaller than that.', catches: ['Subtracts the second radius from the first', 'Forgets circles that lie inside'] },
    { name: 'Touching inside, small one first', in: { first: [7, 2, 3], second: [-5, -3, 16] }, breaks: 'The same for touching. The distance is 13, and that is 16 − 3.', catches: ['Subtracts the second radius from the first', 'Forgets circles that lie inside'] },
    { name: 'One middle inside, and still crossing', in: { first: [1, -2, 8], second: [4, 0, 6] }, breaks: 'Asking only where the middle is. The second one lies well inside the first hoop, 3.61 from its middle, but 3.61 + 6 is more than 8.', catches: ['Only asks whether the middle lies inside'] },
    { name: 'Two of the same size, one step apart', in: { first: [-3, 4, 5], second: [-2, 4, 5] }, breaks: 'The same with equal radii. Neither of the two can lie inside the other, however close the middles are.', catches: ['Only asks whether the middle lies inside'] },
    { name: 'Close, but apart', in: { first: [1, 1, 3], second: [5, 6, 3] }, breaks: 'Rounding the distance down. It is about 6.4, and the radii only make 6.', catches: ['Rounds the distance to a whole number'] },
    { name: 'Just beyond 32 bits', in: { first: [0, 0, 100], second: [65536, 65536, 200] }, breaks: 'Squares in 32 bits. Both of them become exactly 0 there, as if the hoops had one middle.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'Crossing beyond 32 bits', in: { first: [0, 0, 40000], second: [50000, 0, 20000] }, breaks: 'The same with squares that turn negative. The distance of 50,000 lies between 20,000 and 60,000.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'Touching at the far ends', in: { first: [-20000000, 8000000, 14000000], second: [10000000, -8000000, 20000000] }, breaks: 'Losing digits of large squares. The distance is 34,000,000, exactly the sum of both radii.' },
    { name: 'Apart by a hair', in: { first: [19999999, 1, 20000000], second: [-20000000, 0, 19999999] }, breaks: 'A usual tolerance for touching. The sum of the radii is 39,999,999, and the distance is larger by 0.0000000125.', catches: ['Allows a tolerance for touching', 'Rounds the distance to a whole number'] },
    { name: 'Crossing by a hair', in: { first: [-2000000, 5, 19999999], second: [16000000, 6, 1999999] }, breaks: 'The same from the other side. Here the distance is larger than the difference of the radii, 18,000,000, by 0.000000028.', catches: ['Allows a tolerance for touching', 'Rounds the distance to a whole number', 'Only asks whether the middle lies inside'] },
    { name: 'Inside by a hair', in: { first: [-2000000, 0, 18000002], second: [-1994000, -18000000, 1] }, breaks: 'A tolerance at the inner edge. To touch, the distance would have to be 18,000,001. It is less by 0.000000028.', catches: ['Allows a tolerance for touching', 'Rounds the distance to a whole number'] },
  ],
  random(r) {
    const [a, b, c] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [0, 7, 7], [8, 0, 8]]), x = r.int(-4, 4), y = r.int(-4, 4), dice = r.int(1, 12), one = r.int(1, c - 1), turn = (p, q) => (r.chance(0.5) ? { first: p, second: q } : { first: q, second: p })
    if (dice === 1) return { first: [x, y, one], second: [x, y, one] }
    if (dice === 2) return turn([x, y, one], [x, y, one + r.int(1, 4)])
    if (dice <= 4) return turn([x, y, one], [x + a, y - b, c - one])
    if (dice <= 6) return turn([x, y, one], [x - a, y + b, c + one])
    if (dice <= 8) return turn([x, y, r.int(1, 2)], [x + r.int(-2, 2), y + r.int(-2, 2), r.int(6, 9)])
    return { first: [x, y, r.int(1, 7)], second: [r.int(-8, 8), r.int(-8, 8), r.int(1, 7)] }
  },
  worst: (n) => ({ first: [-n, 5, 20000000], second: [n, 9, 19999990] }),

  approaches: [
    {
      id: 'along-the-line',
      name: 'Look along the line through both middles',
      time: 'O(1)', space: 'O(1)',
      cost: 'One root and a few comparisons, always the same amount of work.',
      idea: [
        'Draw the line through both middles, and count along it from the middle of the larger hoop. The larger one covers the line from −big to big. The smaller one covers it from distance − small to distance + small.',
        'Now only two ends have to be compared with the edge at big. The near end of the small hoop says whether the two reach each other at all: beyond the edge they are apart, exactly on it they touch from outside.',
        'The far end says whether the small hoop lies inside: before the edge it does, exactly on it the two touch from inside. In all other cases the near end is inside and the far end is outside, so the hoops cross.',
      ],
      right: 'The line through the middles is where two circles come closest to each other, and also where the small one comes closest to the edge from inside. So both ends on this line decide. The root is rounded, but not too much: a whole distance comes out exactly, and for numbers of this size any other one stays different from a whole number.',
      use: 'To see the six cases in one picture, and when you need the distance anyway, for example to push two things apart.',
      views: LINE,
      *steps({ first, second }) {
        const word = lie(first, second), swap = first[2] < second[2], [large, small] = swap ? [second, first] : [first, second], [x, y, big] = large, [u, v, little] = small, distance = Math.sqrt((u - x) ** 2 + (v - y) ** 2), near = round(distance - little), far = round(distance + little)
        yield { at: 'order', say: `The ${swap ? 'second' : 'first'} hoop is ${big === little ? 'not smaller, so take it as the large one' : 'the larger one'}. Count from its middle ${name(large)}. Its edge is at ${big}.`, vars: { big, small: little }, bars: both(large, small, { pair: [0] }) }
        yield { at: 'distance', say: `${distance ? `The other middle is ${way(u - x, v - y)} from there.` : 'The other middle is at the same place.'} So the distance is √${(u - x) ** 2 + (v - y) ** 2}${Number.isInteger(distance) ? '' : ', about'} ${Number.isInteger(distance) ? `= ${distance}` : round(distance)}.`, vars: { distance: round(distance) }, bars: both(large, small, { pair: [0], now: [1] }) }
        if (word === 'equal') { yield { at: 'equal', say: 'The distance is 0 and the radii are equal. The answer is "equal".', vars: { distance: 0 }, bars: both(large, small, { good: [0, 1] }) }; return word }
        yield { at: word === 'apart' || word === 'touch outside' ? ['near', word.split(' ')[0]] : 'near', say: `The small hoop begins at ${round(distance)} − ${little} = ${near}. ${word === 'apart' ? `That is beyond ${big}, so the answer is "apart".` : word === 'touch outside' ? 'That is exactly the edge, so the answer is "touch outside".' : `That is before the edge at ${big}, so it reaches into the large one.`}`, vars: { near }, bars: both(large, small, word === 'apart' || word === 'touch outside' ? { pair: [0], good: [1] } : { pair: [0], now: [1] }) }
        if (word === 'apart' || word === 'touch outside') return word
        yield { at: ['far', word === 'cross' ? 'cross' : 'inner'], say: `It ends at ${round(distance)} + ${little} = ${far}. ${word === 'cross' ? `That is beyond ${big}, so the answer is "cross".` : word === 'touch inside' ? 'That is exactly the edge, so the answer is "touch inside".' : `That is before the edge at ${big}, so the answer is "inside".`}`, vars: { near, far }, bars: both(large, small, { pair: [0], good: [1] }) }
        return word
      },
      code: {
        python: `
from math import sqrt

def how_they_lie(first, second):
    if first[2] < second[2]:
        first, second = second, first                        #@ order
    x, y, big = first                                        #@ order
    u, v, small = second                                     #@ order
    distance = sqrt((u - x) ** 2 + (v - y) ** 2)             #@ distance
    if distance == 0 and big == small:
        return "equal"                                       #@ equal
    near, far = distance - small, distance + small           #@ near far
    if near > big:
        return "apart"                                       #@ apart
    if near == big:
        return "touch outside"                               #@ touch
    if far > big:
        return "cross"                                       #@ cross
    return "touch inside" if far == big else "inside"        #@ inner
`,
        js: `
function howTheyLie(first, second) {
  const swap = first[2] < second[2];                         //@ order
  const [x, y, big] = swap ? second : first;                 //@ order
  const [u, v, small] = swap ? first : second;               //@ order
  const distance = Math.sqrt((u - x) ** 2 + (v - y) ** 2);   //@ distance
  if (distance === 0 && big === small) {
    return 'equal';                                          //@ equal
  }
  const near = distance - small, far = distance + small;     //@ near far
  if (near > big) {
    return 'apart';                                          //@ apart
  }
  if (near === big) {
    return 'touch outside';                                  //@ touch
  }
  if (far > big) {
    return 'cross';                                          //@ cross
  }
  return far === big ? 'touch inside' : 'inside';            //@ inner
}
`,
        java: `
class Solution {
  static String howTheyLie(int[] first, int[] second) {
    boolean swap = first[2] < second[2];                     //@ order
    int[] a = swap ? second : first, b = swap ? first : second;                    //@ order
    int big = a[2], small = b[2];                            //@ order
    double x = b[0] - a[0], y = b[1] - a[1];
    double distance = Math.sqrt(x * x + y * y);              //@ distance
    if (distance == 0 && big == small) {
      return "equal";                                        //@ equal
    }
    double near = distance - small, far = distance + small;  //@ near far
    if (near > big) {
      return "apart";                                        //@ apart
    }
    if (near == big) {
      return "touch outside";                                //@ touch
    }
    if (far > big) {
      return "cross";                                        //@ cross
    }
    return far == big ? "touch inside" : "inside";           //@ inner
  }
}
`,
        cpp: `
#include <cmath>
#include <string>
#include <vector>
using namespace std;

string howTheyLie(const vector<int>& first, const vector<int>& second) {
  bool swapped = first[2] < second[2];                       //@ order
  const auto &a = swapped ? second : first, &b = swapped ? first : second;         //@ order
  int big = a[2], small = b[2];                              //@ order
  double x = b[0] - a[0], y = b[1] - a[1];
  double distance = sqrt(x * x + y * y);                     //@ distance
  if (distance == 0 && big == small) {
    return "equal";                                          //@ equal
  }
  double near = distance - small, far = distance + small;    //@ near far
  if (near > big) {
    return "apart";                                          //@ apart
  }
  if (near == big) {
    return "touch outside";                                  //@ touch
  }
  if (far > big) {
    return "cross";                                          //@ cross
  }
  return far == big ? "touch inside" : "inside";             //@ inner
}
`,
      },
    },
    {
      id: 'squares-only',
      name: 'Compare squares, without a root',
      time: 'O(1)', space: 'O(1)',
      cost: 'Three squares and at most five comparisons, all in whole numbers.',
      idea: [
        'The hoops touch from outside when the distance is `r + s`, and from inside when it is the difference of `r` and `s`. So the distance only has to be compared with these two numbers.',
        'The distance itself is a root, but its square is a whole number. Of two numbers that are not negative, the larger one also has the larger square. So compare the three squares instead.',
        'The square of `r − s` does not care which radius is larger. That saves the swap.',
      ],
      right: 'Above `r + s` the hoops are apart. Between the difference and the sum the three lengths can be the sides of a triangle, with its third corner where the hoops cross. Below the difference the smaller one fits into the larger one. Only for the distance 0 and equal radii, where the difference is 0 as well, the two are the same circle, so that case is asked first.',
      use: 'Whenever only the answer counts and not the distance. This holds for coordinates of any size as long as the squares fit into the numbers.',
      views: { squares: { type: 'line', label: 'squares of difference, distance and sum' } },
      *steps({ first, second }) {
        const [x, y, r] = first, [u, v, s] = second, distance = (u - x) ** 2 + (v - y) ** 2, sum = (r + s) ** 2, gap = (r - s) ** 2, word = lie(first, second)
        yield { at: 'distance', say: `${distance ? `The second middle is ${way(u - x, v - y)} from the first.` : 'Both middles are at the same place.'} So the square of the distance is ${distance}.`, vars: { distance }, squares: { from: 0, to: Math.max(distance, sum), points: [distance], at: { distance }, tone: { now: [distance] } } }
        if (word === 'equal') { yield { at: 'equal', say: 'It is 0, and both radii are the same. The answer is "equal".', vars: { distance }, squares: { from: 0, to: sum, points: [distance], at: { distance }, tone: { good: [distance] } } }; return word }
        yield { at: 'sum', say: `To touch from outside it would have to be (${r} + ${s})² = ${sum}. ${distance > sum ? 'It is more.' : distance === sum ? 'That is exactly so.' : 'It is less, so the hoops are not apart.'}`, vars: { distance, sum }, squares: { from: 0, to: Math.max(distance, sum), points: distance === sum ? [sum] : distance < sum ? [distance, sum] : [sum, distance], at: { distance, sum }, tone: distance === sum ? { now: [distance] } : { now: [distance], pair: [sum] } } }
        if (distance < sum) yield { at: 'gap', say: `To touch from inside it would have to be (${r} − ${s})² = ${gap}. ${distance > gap ? 'It is more.' : distance === gap ? 'That is exactly so.' : 'It is less, so the smaller one is well inside.'}`, vars: { distance, sum, gap }, squares: squares(distance, gap, sum, distance === gap ? { now: [distance] } : { now: [distance], pair: [gap] }) }
        yield { at: { apart: 'apart', 'touch outside': 'touch', cross: 'cross', 'touch inside': 'inner', inside: 'inner' }[word], say: `${WORDS[word]}, so the answer is "${word}".`, vars: { distance, sum, gap }, squares: squares(distance, gap, sum, { good: [distance] }) }
        return word
      },
      code: {
        python: `
def how_they_lie(first, second):
    x, y, r = first
    u, v, s = second
    distance = (u - x) ** 2 + (v - y) ** 2                   #@ distance
    if distance == 0 and r == s:
        return "equal"                                       #@ equal
    total, gap = (r + s) ** 2, (r - s) ** 2                  #@ sum gap
    if distance > total:
        return "apart"                                       #@ apart
    if distance == total:
        return "touch outside"                               #@ touch
    if distance > gap:
        return "cross"                                       #@ cross
    return "touch inside" if distance == gap else "inside"   #@ inner
`,
        js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = (u - x) ** 2 + (v - y) ** 2;              //@ distance
  if (distance === 0 && r === s) {
    return 'equal';                                          //@ equal
  }
  const sum = (r + s) ** 2, gap = (r - s) ** 2;              //@ sum gap
  if (distance > sum) {
    return 'apart';                                          //@ apart
  }
  if (distance === sum) {
    return 'touch outside';                                  //@ touch
  }
  if (distance > gap) {
    return 'cross';                                          //@ cross
  }
  return distance === gap ? 'touch inside' : 'inside';       //@ inner
}
`,
        java: `
class Solution {
  static long square(long value) {
    return value * value;
  }

  static String howTheyLie(int[] first, int[] second) {
    int r = first[2], s = second[2];
    long distance = square(second[0] - first[0]) + square(second[1] - first[1]);   //@ distance
    if (distance == 0 && r == s) {
      return "equal";                                        //@ equal
    }
    long sum = square(r + s), gap = square(r - s);           //@ sum gap
    if (distance > sum) {
      return "apart";                                        //@ apart
    }
    if (distance == sum) {
      return "touch outside";                                //@ touch
    }
    if (distance > gap) {
      return "cross";                                        //@ cross
    }
    return distance == gap ? "touch inside" : "inside";      //@ inner
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long square(long long value) {
  return value * value;
}

string howTheyLie(const vector<int>& first, const vector<int>& second) {
  int r = first[2], s = second[2];
  long long distance = square(second[0] - first[0]) + square(second[1] - first[1]);  //@ distance
  if (distance == 0 && r == s) {
    return "equal";                                          //@ equal
  }
  long long sum = square(r + s), gap = square(r - s);        //@ sum gap
  if (distance > sum) {
    return "apart";                                          //@ apart
  }
  if (distance == sum) {
    return "touch outside";                                  //@ touch
  }
  if (distance > gap) {
    return "cross";                                          //@ cross
  }
  return distance == gap ? "touch inside" : "inside";        //@ inner
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets circles that lie inside',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = (u - x) ** 2 + (v - y) ** 2, sum = (r + s) ** 2;
  if (distance === 0 && r === s) return 'equal';
  return distance > sum ? 'apart' : distance === sum ? 'touch outside' : 'cross';
}
`,
    },
    {
      name: 'Takes equal middles for equal circles',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = (u - x) ** 2 + (v - y) ** 2, sum = (r + s) ** 2, gap = (r - s) ** 2;
  if (distance === 0) return 'equal';
  return distance > sum ? 'apart' : distance === sum ? 'touch outside' : distance > gap ? 'cross' : distance === gap ? 'touch inside' : 'inside';
}
`,
    },
    {
      name: 'Forgets equal circles',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = (u - x) ** 2 + (v - y) ** 2, sum = (r + s) ** 2, gap = (r - s) ** 2;
  return distance > sum ? 'apart' : distance === sum ? 'touch outside' : distance > gap ? 'cross' : distance === gap ? 'touch inside' : 'inside';
}
`,
      why: 'It is only wrong for two equal hoops, and there is not more than one way to be equal.',
    },
    {
      name: 'Subtracts the second radius from the first',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = Math.sqrt((u - x) ** 2 + (v - y) ** 2);
  if (distance === 0 && r === s) return 'equal';
  return distance > r + s ? 'apart' : distance === r + s ? 'touch outside' : distance > r - s ? 'cross' : distance === r - s ? 'touch inside' : 'inside';
}
`,
    },
    {
      name: 'Only asks whether the middle lies inside',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = (u - x) ** 2 + (v - y) ** 2, sum = (r + s) ** 2, gap = (r - s) ** 2;
  if (distance === 0 && r === s) return 'equal';
  if (distance >= sum) return distance > sum ? 'apart' : 'touch outside';
  if (distance === gap) return 'touch inside';
  return distance < Math.max(r, s) ** 2 ? 'inside' : 'cross';
}
`,
    },
    {
      name: 'Rounds the distance to a whole number',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = Math.round(Math.sqrt((u - x) ** 2 + (v - y) ** 2)), gap = Math.abs(r - s);
  if (distance === 0 && r === s) return 'equal';
  return distance > r + s ? 'apart' : distance === r + s ? 'touch outside' : distance > gap ? 'cross' : distance === gap ? 'touch inside' : 'inside';
}
`,
    },
    {
      name: 'Allows a tolerance for touching',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const distance = Math.sqrt((u - x) ** 2 + (v - y) ** 2), gap = Math.abs(r - s);
  if (distance === 0 && r === s) return 'equal';
  if (Math.abs(distance - r - s) < 1e-6) return 'touch outside';
  if (Math.abs(distance - gap) < 1e-6) return 'touch inside';
  return distance > r + s ? 'apart' : distance > gap ? 'cross' : 'inside';
}
`,
    },
    {
      name: 'Keeps the squares in 32 bits',
      js: `
function howTheyLie([x, y, r], [u, v, s]) {
  const square = (k) => Math.imul(k, k), distance = (square(u - x) + square(v - y)) | 0, sum = square(r + s), gap = square(r - s);
  if (distance === 0 && r === s) return 'equal';
  return distance > sum ? 'apart' : distance === sum ? 'touch outside' : distance > gap ? 'cross' : distance === gap ? 'touch inside' : 'inside';
}
`,
    },
  ],
  mistakes: [
    { title: 'One circle can lie in the other', text: 'If the middles are closer than the sum of the radii, the hoops do not have to cross. The small one can lie inside the large one without reaching its edge. So the difference of the radii has to be compared, too.', wrong: 'Forgets circles that lie inside', shows: { first: [7, 6, 9], second: [4, 2, 3] } },
    { title: 'The middle inside is not the hoop inside', text: 'If the middle of the small hoop lies in the large one, its rim can still reach out. The whole hoop lies inside only if the distance and its radius together are less than the large radius.', wrong: 'Only asks whether the middle lies inside', shows: { first: [1, -2, 8], second: [4, 0, 6] } },
    { title: 'Equal middles are not enough', text: 'Two hoops with one middle are only the same circle if the radii are equal as well. Otherwise one lies inside the other.', wrong: 'Takes equal middles for equal circles', shows: { first: [4, 4, 3], second: [4, 4, 5] } },
    { title: 'The difference without its sign', text: 'Nobody says that the first hoop is the larger one. If you subtract in the given order, the difference can be negative, and then nothing is ever inside. Square it, or drop the sign.', wrong: 'Subtracts the second radius from the first', shows: { first: [2, 2, 1], second: [0, 1, 8] } },
    { title: 'Rounding a distance', text: 'Touching means that two numbers are exactly equal. A distance that was rounded, or compared with a large tolerance, calls two hoops touching that miss each other by a little. The squares are whole numbers and need neither.', wrong: 'Rounds the distance to a whole number', shows: { first: [1, 1, 3], second: [5, 6, 3] } },
  ],
  questions: [
    { q: 'Why may you compare squares instead of lengths?', a: 'For numbers from 0 upwards a larger number always has a larger square, and equal numbers have equal squares. So the comparison has the same result. With negative numbers this would be wrong, but a distance and a sum of radii never are negative.' },
    { q: 'Where exactly do two crossing circles meet?', a: 'Go from the first middle towards the second one by (distance² + r² − s²) / (2 · distance). From there both places lie at a right angle to this line, as far to each side as Pythagoras says with r as the longest side.' },
    { q: 'What changes for two balls in space?', a: 'Only the distance gets a third square, for the height. Sum and difference of the radii stay, and so do the six cases. Where two circles cross in two places, two balls cross in a whole circle.' },
  ],
  related: ['circle-that-covers-the-most-points', 'smallest-circle-around-all-points', 'nearest-point-of-a-segment'],
}
