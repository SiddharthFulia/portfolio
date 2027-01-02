const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const HUGE = 4000000000000000
const parts = (p, q) => (q ? `${p}/${q}` : '–')
const darker = (a, b, c, d) => BigInt(a) * BigInt(d) > BigInt(c) * BigInt(b)
const round = (x) => Math.round(x * 1000) / 1000
const answerOf = (a, b, c, d) => {
  const k = Math.floor(a / b)
  if (!d || Math.floor((c - 1) / d) > k) return [k + 1, 1]
  const [u, v] = answerOf(d, c - k * d, b, a - k * b)
  return [k * u + v, u]
}

// The quick way as JavaScript, with the places open where people go wrong
const quick = ({ inside = 'Math.floor((c - 1) / d) > k', whole = 'k + 1', after = '' } = {}) => `
function greyBetween(a, b, c, d) {
  const mix = (a, b, c, d) => {
    const k = Math.floor(a / b);
    if (d === 0 || ${inside}) return [${whole}, 1];
    const [u, v] = mix(d, c - k * d, b, a - k * b);
    return [k * u + v, u];
  };
  const found = mix(a, b, c, d);
  ${after}
  return found;
}
`

export default {
  rank: 25012,
  title: 'Number in the middle of two fractions',
  known: ['Stern-Brocot tree', 'continued fractions'],
  also: ['simplest fraction between two fractions', 'fraction with the smallest denominator between two others', 'simplest rational number in an interval', 'mediant of two fractions'],
  level: 'very hard',
  sections: ['number-theory', 'binary-search'],
  parts: { numbers: 'digits' },
  tags: ['maths', 'recursion'],
  topics: [],
  about: 'One grey is too light and one too dark. Which mixture between them needs the fewest parts of white paint?',

  task: [
    'A painter mixes grey from black and white paint, always in whole parts. Two patches are on the wall: one with `a` parts of black on `b` parts of white is too light, one with `c` parts of black on `d` parts of white is too dark.',
    'Find the mixture strictly between them that needs the fewest parts of white. If several need equally few, take the one with the fewest parts of black. Return a list with two numbers: parts of black, parts of white.',
    'A grey is darker when there is more black for each part of white. So the question is about fractions: `a / b < p / q < c / d`. The first patch is always the lighter one. The fractions need not be shortened, and `a` may be 0.',
  ],
  call: {
    name: 'greyBetween',
    takes: {
      a: { type: 'long', label: 'Light: black', min: 0, max: HUGE, most: 20 },
      b: { type: 'long', label: 'Light: white', min: 1, max: HUGE, most: 20 },
      c: { type: 'long', label: 'Dark: black', min: 1, max: HUGE, most: 20 },
      d: { type: 'long', label: 'Dark: white', min: 1, max: HUGE, most: 20 },
    },
    gives: 'long[]',
    valid: ({ a, b, c, d }) => (darker(c, d, a, b) ? undefined : 'The first grey has to be lighter than the second.'),
  },
  examples: [
    { in: { a: 17, b: 10, c: 2, d: 1 }, out: [7, 4], why: '7 / 4 is 1.75 and lies between 1.7 and 2. With 1, 2 or 3 parts of white nothing fits: 3 / 2 and 5 / 3 are too light, and 2 / 1 is the dark patch itself.' },
    { in: { a: 4, b: 9, c: 7, d: 12 }, out: [1, 2], why: 'One part of black on two parts of white: 0.5 lies between 0.444 and 0.583.' },
    { in: { a: 5, b: 4, c: 9, d: 2 }, out: [2, 1], why: '2, 3 and 4 parts of black on one part of white lie between 1.25 and 4.5. The fewest parts of black are 2.' },
  ],
  limits: [
    { is: 'a is at least 0, all others at least 1, and none is above 4,000,000,000,000,000', so: 'Products like a · d have up to 32 digits. They fit neither into 64 bits nor into the numbers of JavaScript.' },
    { is: 'The answer never has more than a + c parts of black and b + d parts of white', so: 'Such a mixture always lies between the two. So the answer stays below 2⁵³ and is exact in every language.', met: ({ a, b, c, d }) => { const [p, q] = answerOf(a, b, c, d); return p === a + c && q === b + d } },
  ],
  hints: [
    'If a whole number lies strictly between the two fractions, one part of white is enough. How do you see that from `a / b` rounded down?',
    'If none does, both fractions have the same whole part, except that the upper one may be exactly the next whole number. Take the whole part off on both sides. What can you say about the two numbers that are left?',
    'They are at most 1. Turn them upside down: the light one becomes the dark one, and both are at least 1. That is the same question again, with smaller numbers. How do you get back from its answer?',
  ],
  asks: {
    views: { scale: { type: 'line', label: 'black for each part of white' } },
    *steps() {
      yield { say: '17 parts of black on 10 of white are too light: 1.7 for each part. 2 on 1 are too dark.', vars: {}, scale: { from: 1.4, to: 2.1, points: [1.7, 2], at: { light: 1.7, dark: 2 } } }
      yield { say: '3 on 2 is a grey with little white, but 1.5 is lighter than the light patch.', vars: { mix: '3/2' }, scale: { from: 1.4, to: 2.1, points: [1.7, 2, 1.5], at: { light: 1.7, dark: 2, mix: 1.5 }, tone: { bad: [1.5] } } }
      yield { say: '2 on 1 needs the least white of all. But it is the dark patch itself, and that does not count.', vars: { mix: '2/1' }, scale: { from: 1.4, to: 2.1, points: [1.7, 2], at: { light: 1.7, dark: 2 }, tone: { bad: [2] } } }
      yield { say: '9 on 5 makes 1.8 and lies between them. Can it be done with less than 5 parts of white?', vars: { mix: '9/5' }, scale: { from: 1.4, to: 2.1, points: [1.7, 2, 1.8], at: { light: 1.7, dark: 2, mix: 1.8 }, tone: { pair: [1.8] } } }
      yield { say: 'Yes, 7 on 4 makes 1.75. No mixture with fewer parts of white fits, so return 7 and 4.', vars: { answer: '7, 4' }, scale: { from: 1.4, to: 2.1, points: [1.7, 2, 1.75], at: { light: 1.7, dark: 2, mix: 1.75 }, tone: { good: [1.75] } } }
    },
  },
  hidden: [
    { name: 'Between two whole numbers', in: { a: 2, b: 1, c: 3, d: 1 }, breaks: 'Taking one of the ends. 2 and 3 are the patches themselves, and the half between them is the answer.', catches: ['Lets an end count'] },
    { name: 'The dark patch is a whole number', in: { a: 5, b: 2, c: 3, d: 1 }, breaks: 'Returning 3 / 1. It needs the fewest parts of white, but it is not below the dark patch.', catches: ['Lets an end count'] },
    { name: 'No black at all', in: { a: 0, b: 7, c: 1, d: 5 }, breaks: 'Turning 0 / 7 upside down and dividing by 0. Everything above 0 is allowed here, and 1 / 6 is the first below 1 / 5.' },
    { name: 'Fractions that can be shortened', in: { a: 6, b: 4, c: 14, d: 8 }, breaks: 'Adding tops and bottoms as they are. That gives 20 / 12, and 5 / 3 is the same grey with less paint.', catches: ['Adds tops and bottoms'] },
    { name: 'Shortening is not enough', in: { a: 3, b: 10, c: 5, d: 8 }, breaks: 'Adding tops and bottoms and shortening the result. 8 / 18 becomes 4 / 9, but 1 / 2 lies between the two as well.', catches: ['Adds and shortens'] },
    { name: 'More white than in both patches', in: { a: 3, b: 7, c: 4, d: 9 }, breaks: 'Trying only up to the larger number of white parts. Here nothing fits with less than 16.', catches: ['Stops at the larger number of white parts'] },
    { name: 'Several whole numbers', in: { a: 1, b: 3, c: 9, d: 2 }, breaks: 'Coming from the dark side. 1, 2, 3 and 4 need one part of white each, and 1 needs the least black.', catches: ['Takes the largest whole number'] },
    { name: 'Large numbers, a wide gap', size: HUGE, make: (r, n) => { const b = r.int(Math.ceil(n / 2), n), d = r.int(Math.ceil(n / 2), n); return { a: Math.floor(b / 7 * 3), b, c: Math.ceil(d / 5 * 3), d } }, want: () => [1, 2], breaks: 'Comparing by products in 64 bits. a · d has 31 digits, and what is left of it is a number by chance.', catches: ['Adds tops and bottoms', 'Takes the exact middle'] },
    { name: 'A drop of black', size: HUGE, make: (r, n) => ({ a: 0, b: 1, c: 1, d: n }), want: ({ d }) => [1, d + 1], breaks: 'Going up one part of white at a time, or one branch of the tree at a time. Both need four quadrillion steps.', catches: ['every-number-of-parts', 'branch-by-branch'] },
    { name: 'Almost only black', size: HUGE, make: (r, n) => ({ a: n - 1, b: 1, c: n, d: 1 }), want: ({ c }) => [2 * c - 1, 2], breaks: 'Coming from above in steps of one part of black. Two parts of white are enough, but the tree is four quadrillion branches high.', catches: ['branch-by-branch', 'Lets an end count'] },
    { name: 'Two greys nobody can tell apart', size: HUGE, make: (r, n) => ({ a: n, b: n - 1, c: n - 1, d: n - 2 }), want: ({ a, b }) => [2 * a - 1, 2 * b - 1], breaks: 'Working with decimals. Both are 1.00000000000000025, and a decimal number has no room for the digit in which they differ.', catches: ['every-number-of-parts', 'branch-by-branch', 'Works with decimals'] },
    { name: 'As slow as it gets', size: HUGE, make: (r, n) => { let [x, y, z] = [1, 1, 2]; while (y + z <= n) [x, y, z] = [y, z, y + z]; return darker(y, x, z, y) ? { a: z, b: y, c: y, d: x } : { a: y, b: x, c: z, d: y } }, want: ({ a, b, c, d }) => [a + c, b + d], breaks: 'Too few steps back up. The whole part is 1 each time, and the numbers shrink as slowly as they can.', catches: ['every-number-of-parts', 'Works with decimals'] },
    { name: 'Large numbers, by chance', size: HUGE, make: 'random', breaks: 'Trying all numbers of white parts, and every calculation that is rounded somewhere.', catches: ['every-number-of-parts', 'Works with decimals'] },
  ],
  random: (r, size) => {
    if (!size) {
      const [a, b, c, d] = [r.int(0, 15), r.int(1, 15), r.int(0, 15), r.int(1, 15)]
      return a * d < c * b ? { a, b, c, d } : a * d > c * b ? { a: c, b: d, c: a, d: b } : { a, b, c: c + 1, d }
    }
    // Down the tree of all fractions. Whatever lies between the two walls stays the answer when they move closer to it
    let low = [0, 1], high = [1, 0], mid = [1, 1], left = r.chance(0.5)
    for (;;) {
      const t = r.int(1, 6), [l, h] = left ? [low, [high[0] + t * low[0], high[1] + t * low[1]]] : [[low[0] + t * high[0], low[1] + t * high[1]], high]
      if (Math.max(l[0] + h[0], l[1] + h[1]) > size / 6) break
      low = l; high = h; mid = [l[0] + h[0], l[1] + h[1]]; left = !left
    }
    const s = r.int(1, 4), t = r.int(1, 4)
    return { a: low[0] + s * mid[0], b: low[1] + s * mid[1], c: high[0] + t * mid[0], d: high[1] + t * mid[1] }
  },
  worst: (n) => ({ a: 0, b: 1, c: 1, d: n }),

  approaches: [
    {
      id: 'every-number-of-parts',
      name: 'Try one part of white, then two, then three',
      time: 'O(n)', space: 'O(1)',
      cost: 'With n for the largest of the four numbers. There are at most b + d rounds with a few additions each. That is quick up to some millions, and hopeless for 16 digits.',
      idea: [
        'The fewest parts of white are wanted, so try them in rising order. For `q` parts of white the light patch would have `a · q / b` parts of black. The next whole number above that is the first `p` that is dark enough. Is it still lighter than the dark patch?',
        'The products get very long. But from one `q` to the next only `a / b` is added. So keep a whole number and a remainder for each patch, and carry when a remainder reaches `b` or `d`.',
      ],
      right: 'For each `q` the smallest `p` above the light patch is tried. If this one is not below the dark patch, a larger one is not either, so no mixture with `q` parts of white exists. The first `q` that works is therefore the smallest, and its `p` is the smallest one too. At the latest it ends at `b + d`.',
      use: 'When all numbers are small, and to check a quicker way.',
      views: { table: { type: 'grid', label: 'black for so many parts of white' } },
      *steps({ a, b, c, d }) {
        const [, end] = answerOf(a, b, c, d), seen = []
        const draw = (tone) => { const last = seen.slice(-7), c = last.length - 1; return { table: { rows: [last.map((s) => s.light), last.map((s) => s.p), last.map((s) => s.dark)], top: last.map((s) => s.q), left: ['light', 'mix', 'dark'], tone: { [tone]: [[1, c]], ...(c ? { gone: range(0, c).map((x) => [1, x]) } : {}) } } } }
        for (let q = 1; q <= end; q++) {
          const p = Math.floor(a * q / b) + 1, fits = p * d < c * q
          seen.push({ q, p, light: round(a * q / b), dark: round(c * q / d) })
          if (q > 6 && q < end) continue
          yield { at: ['light', 'dark', ...(fits ? ['fits'] : [])], say: `${q > 7 ? 'And so on. ' : ''}${q} white: the light patch has ${round(a * q / b)} black, the dark one ${round(c * q / d)}. ${p} is the first number above ${round(a * q / b)}, ${fits ? `and it is below ${round(c * q / d)}. That fits.` : p * d === c * q ? 'but that is the dark patch itself.' : `but it is not below ${round(c * q / d)}.`}`, vars: { q, p }, ...draw(fits ? 'good' : 'bad') }
        }
        return answerOf(a, b, c, d)
      },
      code: {
        python: `
def grey_between(a, b, c, d):
    low = low_rest = high = high_rest = q = 0
    while True:
        q += 1
        low += a // b                    #@ light
        low_rest += a % b                #@ light
        if low_rest >= b:
            low, low_rest = low + 1, low_rest - b
        high += c // d                   #@ dark
        high_rest += c % d               #@ dark
        if high_rest >= d:
            high, high_rest = high + 1, high_rest - d
        p = low + 1
        if p < high or (p == high and high_rest > 0):
            return [p, q]                #@ fits
`,
        js: `
function greyBetween(a, b, c, d) {
  let low = 0, lowRest = 0, high = 0, highRest = 0;
  for (let q = 1; ; q++) {
    low += Math.floor(a / b);            //@ light
    lowRest += a % b;                    //@ light
    if (lowRest >= b) {
      low++;
      lowRest -= b;
    }
    high += Math.floor(c / d);           //@ dark
    highRest += c % d;                   //@ dark
    if (highRest >= d) {
      high++;
      highRest -= d;
    }
    const p = low + 1;
    if (p < high || (p === high && highRest > 0)) {
      return [p, q];                     //@ fits
    }
  }
}
`,
        java: `
class Solution {
  static long[] greyBetween(long a, long b, long c, long d) {
    long low = 0, lowRest = 0, high = 0, highRest = 0;
    for (long q = 1; ; q++) {
      low += a / b;                      //@ light
      lowRest += a % b;                  //@ light
      if (lowRest >= b) {
        low++;
        lowRest -= b;
      }
      high += c / d;                     //@ dark
      highRest += c % d;                 //@ dark
      if (highRest >= d) {
        high++;
        highRest -= d;
      }
      long p = low + 1;
      if (p < high || (p == high && highRest > 0)) {
        return new long[] {p, q};        //@ fits
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> greyBetween(long long a, long long b, long long c, long long d) {
  long long low = 0, lowRest = 0, high = 0, highRest = 0;
  for (long long q = 1; ; q++) {
    low += a / b;                        //@ light
    lowRest += a % b;                    //@ light
    if (lowRest >= b) {
      low++;
      lowRest -= b;
    }
    high += c / d;                       //@ dark
    highRest += c % d;                   //@ dark
    if (highRest >= d) {
      high++;
      highRest -= d;
    }
    long long p = low + 1;
    if (p < high || (p == high && highRest > 0)) {
      return {p, q};                     //@ fits
    }
  }
}
`,
      },
    },
    {
      id: 'branch-by-branch',
      name: 'Walk down the tree of all fractions',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison with long products for each branch. For 1 / 2 and 2 / 3 it is a handful, for 0 / 1 and 1 / n it is one for each number up to n.',
      idea: [
        'Begin with two walls: 0 / 1, which is no black at all, and 1 / 0, which is nothing but black. Between two walls take tops plus tops and bottoms plus bottoms. Between 0 / 1 and 1 / 0 that is 1 / 1.',
        'If this mixture is too light, it becomes the new left wall. If it is too dark, it becomes the right one. If it lies between the patches, it is the answer.',
        'In this way every shortened fraction comes up exactly once, like the leaves and forks of a tree, and simple ones come before complicated ones.',
      ],
      right: 'For two walls `l / m` and `r / s` the product `r · m` is always one more than `l · s`. This stays so when a wall moves. From it follows that every fraction between the walls has at least `l + r` on top and `m + s` at the bottom. So the one that is tried is the smallest of all between the walls, in both numbers. If it does not fit, all that fit lie on one side of it, and no answer is cut off.',
      use: 'When the numbers are small or the two fractions are not close to a simple one. And to see why the quick way works.',
      views: { walls: { type: 'grid', label: 'the walls, and the mixture between them' } },
      *steps({ a, b, c, d }) {
        let [l, m, r, s] = [0, 1, 1, 0]
        const rows = [], [end, endQ] = answerOf(a, b, c, d)
        const draw = (tone) => { const last = rows.slice(-6), i = last.length - 1; return { walls: { rows: last, top: ['left', 'mix', 'right'], tone: { [tone]: [[i, 1]], ...(i ? { gone: range(0, i).flatMap((x) => [[x, 0], [x, 1], [x, 2]]) } : {}) } } } }
        yield { at: 'begin', say: 'The first walls are 0/1, without any black, and 1/0, without any white. Between them lies 1/1.', vars: {}, walls: { rows: [['0/1', '1/1', '1/0']], top: ['left', 'mix', 'right'] } }
        for (let n = 1; ; n++) {
          const p = l + r, q = m + s, light = p * b <= a * q, dark = p * d >= c * q, done = p === end && q === endQ
          rows.push([`${l}/${m}`, `${p}/${q}`, `${r}/${s}`])
          const at = ['middle', light ? 'light' : dark ? 'dark' : 'fits'], now = `${l} + ${r} on ${m} + ${s} is ${p}/${q}, that is ${round(p / q)}.`
          yield { at, say: `${now} ${light ? `That is not above ${a}/${b}, so it becomes the left wall.` : dark ? `That is not below ${c}/${d}, so it becomes the right wall.` : `It lies between ${a}/${b} and ${c}/${d}, and nothing simpler does.`}`, vars: { p, q }, ...draw(done ? 'good' : 'bad') }
          if (light) { l = p; m = q } else if (dark) { r = p; s = q } else return [p, q]
        }
      },
      code: {
        python: `
def grey_between(a, b, c, d):
    l, m, r, s = 0, 1, 1, 0              #@ begin
    while True:
        p, q = l + r, m + s              #@ middle
        if p * b <= a * q:
            l, m = p, q                  #@ light
        elif p * d >= c * q:
            r, s = p, q                  #@ dark
        else:
            return [p, q]                #@ fits
`,
        js: `
function greyBetween(a, b, c, d) {
  const reaches = (p, q, x, y) => BigInt(p) * BigInt(y) >= BigInt(x) * BigInt(q);
  let l = 0, m = 1, r = 1, s = 0;        //@ begin
  while (true) {
    const p = l + r, q = m + s;          //@ middle
    if (reaches(a, b, p, q)) {
      l = p;                             //@ light
      m = q;                             //@ light
    } else if (reaches(p, q, c, d)) {
      r = p;                             //@ dark
      s = q;                             //@ dark
    } else {
      return [p, q];                     //@ fits
    }
  }
}
`,
        java: `
class Solution {
  // Is p / q at least x / y? The products have up to 105 bits
  static boolean reaches(long p, long q, long x, long y) {
    long left = Math.multiplyHigh(p, y), right = Math.multiplyHigh(x, q);
    return left != right ? left > right : Long.compareUnsigned(p * y, x * q) >= 0;
  }

  static long[] greyBetween(long a, long b, long c, long d) {
    long l = 0, m = 1, r = 1, s = 0;     //@ begin
    while (true) {
      long p = l + r, q = m + s;         //@ middle
      if (reaches(a, b, p, q)) {
        l = p;                           //@ light
        m = q;                           //@ light
      } else if (reaches(p, q, c, d)) {
        r = p;                           //@ dark
        s = q;                           //@ dark
      } else {
        return new long[] {p, q};        //@ fits
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

// Is p / q at least x / y? The products have up to 105 bits
bool reaches(long long p, long long q, long long x, long long y) {
  return (__int128) p * y >= (__int128) x * q;
}

vector<long long> greyBetween(long long a, long long b, long long c, long long d) {
  long long l = 0, m = 1, r = 1, s = 0;  //@ begin
  while (true) {
    long long p = l + r, q = m + s;      //@ middle
    if (reaches(a, b, p, q)) {
      l = p;                             //@ light
      m = q;                             //@ light
    } else if (reaches(p, q, c, d)) {
      r = p;                             //@ dark
      s = q;                             //@ dark
    } else {
      return {p, q};                     //@ fits
    }
  }
}
`,
      },
    },
    {
      id: 'take-off-and-turn-over',
      name: 'Take off the whole part and turn it over',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'The numbers shrink as in the common divisor of Euclid: after two rounds they are less than half. With 16 digits the longest test takes 75 rounds.',
      idea: [
        'If a whole number lies strictly between the two, one part of white is enough. The smallest such number is the one behind `a / b` rounded down.',
        'If there is none, both fractions begin with the same whole number `k`. Take it off on both sides. What is left is at most 1, and the same mixture is still the best between them, only with `k` parts of black less for each part of white.',
        'Now turn both upside down. That swaps them, as the larger of two fractions has the smaller reciprocal. The numbers are above 1 again, so there is a new whole part, and the same question can be asked once more.',
        'The answer comes back the same way. If the turned question has the answer `u / v`, the one before has `v / u`, and with the whole part `k + v / u`, which is `(k · u + v) / u`.',
      ],
      right: [
        'Taking off `k` and turning over match the mixtures between the two ends one to one, before and after. So nothing is lost and nothing is added. What has to be shown is that the best one stays the best. Before the turn the fewest parts of white are wanted, behind it these stand on top.',
        'Let `u / v` be the one between the ends with the smallest `v`, and with that the smallest `u`. Could another one, `x / y`, have a smaller `x`? Its `y` would have to be larger than `v`. But then `x / v` lies between `x / y` and `u / v`, so it is between the ends too, with the same `v` and a smaller top. That contradicts the choice of `u`.',
        'So one fraction is the smallest in both numbers at once, and turning it over keeps it so.',
      ],
      use: 'For this question. The same steps find good approximations, for example gears with few teeth for a wanted ratio.',
      views: { rounds: { type: 'grid', label: 'one row for each round' } },
      *steps({ a, b, c, d }) {
        const rows = [], draw = (tone) => ({ rounds: { rows: rows.map((r) => [...r]), top: ['light', 'dark', 'whole', 'mix'], tone } })
        function* go(a, b, c, d) {
          const k = Math.floor(a / b), i = rows.length, inside = !d || Math.floor((c - 1) / d) > k
          rows.push([parts(a, b), parts(c, d), k, ''])
          if (inside) {
            rows[i][3] = `${k + 1}/1`
            yield { at: ['whole', 'inside'], say: `${d ? `${k + 1} lies between ${a}/${b} and ${c}/${d}` : `Above ${a}/${b} there is no wall any more, so ${k + 1} fits`}. It is the smallest whole number that does: ${k + 1}/1.`, vars: { k }, ...draw({ good: [[i, 3]] }) }
            return [k + 1, 1]
          }
          const [na, nb, nc, nd] = [d, c - k * d, b, a - k * b]
          yield { at: ['whole', 'turn'], say: `No whole number lies between ${a}/${b} and ${c}/${d}. ${k ? `Take off ${k}: ${nd}/${nc} and ${nb}/${na} are left. ` : ''}Turned over, ${na}/${nb} is the light end${nd ? ` and ${nc}/${nd} the dark one` : ', and the dark one has no limit'}.`, vars: { k }, ...draw({ now: [[i, 0], [i, 1]], pair: [[i, 2]] }) }
          const [u, v] = yield* go(na, nb, nc, nd)
          rows[i][3] = `${k * u + v}/${u}`
          yield { at: 'back', say: `Back: ${u}/${v} turned over is ${v}/${u}. ${k ? `With the ${k} it is (${k} · ${u} + ${v}) / ${u} = ${k * u + v}/${u}.` : 'No whole part was taken off here.'}`, vars: { k, u, v }, ...draw({ [i ? 'now' : 'good']: [[i, 3]], pair: [[i, 2], [i + 1, 3]] }) }
          return [k * u + v, u]
        }
        const [p, q] = yield* go(a, b, c, d)
        yield { at: [], say: `The mixture is ${p} parts of black on ${q} ${q === 1 ? 'part' : 'parts'} of white. That is ${round(p / q)}, between ${round(a / b)} and ${round(c / d)}.`, vars: { p, q }, ...draw({ good: [[0, 3]] }) }
        return [p, q]
      },
      code: {
        python: `
def grey_between(a, b, c, d):
    k = a // b                           #@ whole
    if d == 0 or (c - 1) // d > k:
        return [k + 1, 1]                #@ inside
    u, v = grey_between(d, c - k * d, b, a - k * b)   #@ turn
    return [k * u + v, u]                #@ back
`,
        js: `
function greyBetween(a, b, c, d) {
  const k = Math.floor(a / b);           //@ whole
  if (d === 0 || Math.floor((c - 1) / d) > k) {
    return [k + 1, 1];                   //@ inside
  }
  const [u, v] = greyBetween(d, c - k * d, b, a - k * b);   //@ turn
  return [k * u + v, u];                 //@ back
}
`,
        java: `
class Solution {
  static long[] greyBetween(long a, long b, long c, long d) {
    long k = a / b;                      //@ whole
    if (d == 0 || (c - 1) / d > k) {
      return new long[] {k + 1, 1};      //@ inside
    }
    long[] turned = greyBetween(d, c - k * d, b, a - k * b);   //@ turn
    long u = turned[0], v = turned[1];
    return new long[] {k * u + v, u};    //@ back
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> greyBetween(long long a, long long b, long long c, long long d) {
  long long k = a / b;                   //@ whole
  if (d == 0 || (c - 1) / d > k) {
    return {k + 1, 1};                   //@ inside
  }
  vector<long long> turned = greyBetween(d, c - k * d, b, a - k * b);   //@ turn
  long long u = turned[0], v = turned[1];
  return {k * u + v, u};                 //@ back
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Adds tops and bottoms', js: `
function greyBetween(a, b, c, d) {
  return [a + c, b + d];
}
` },
    { name: 'Adds and shortens', js: `
function greyBetween(a, b, c, d) {
  const common = (x, y) => (y ? common(y, x % y) : x), g = common(a + c, b + d);
  return [(a + c) / g, (b + d) / g];
}
` },
    { name: 'Lets an end count', js: quick({ inside: 'Math.floor(c / d) > k' }) },
    { name: 'Takes the exact middle', js: `
function greyBetween(a, b, c, d) {
  const common = (x, y) => (y ? common(y, x % y) : x);
  const top = BigInt(a) * BigInt(d) + BigInt(c) * BigInt(b), under = 2n * BigInt(b) * BigInt(d), g = common(top, under);
  return [Number(top / g), Number(under / g)];
}
` },
    { name: 'Takes the largest whole number', js: quick({ whole: 'd ? Math.floor((c - 1) / d) : k + 1' }) },
    { name: 'Stops at the larger number of white parts', js: quick({ after: 'if (found[1] > Math.max(b, d)) return [0, 0];' }) },
    { name: 'Works with decimals', js: `
function greyBetween(a, b, c, d) {
  const mix = (low, high, depth) => {
    const k = Math.floor(low);
    if (k + 1 < high || depth > 90) return [k + 1, 1];
    const [u, v] = mix(1 / (high - k), 1 / (low - k), depth + 1);
    return [k * u + v, u];
  };
  return mix(a / b, c / d, 0);
}
` },
  ],
  mistakes: [
    { title: 'Adding tops and bottoms', text: '(a + c) / (b + d) does lie between the two, but something simpler may lie there as well. Between 1 / 4 and 3 / 5 it gives 4 / 9, and 1 / 2 would do. It is the best one only for fractions that are neighbours in the tree.', wrong: 'Adds and shortens', shows: { a: 1, b: 4, c: 3, d: 5 } },
    { title: 'Counting an end', text: 'If the dark patch is a whole number, it looks like a perfect answer with one part of white. But it is a patch that was already too dark. With `(c - 1) / d` rounded down you get the largest whole number that is really below.', wrong: 'Lets an end count', shows: { a: 9, b: 4, c: 3, d: 1 } },
    { title: 'Looking for the exact middle', text: 'The middle of two fractions is fair, but it has large numbers: between 1 / 3 and 3 / 4 it is 13 / 24. The question asks for the fewest parts, not for the same distance to both sides.', wrong: 'Takes the exact middle', shows: { a: 1, b: 3, c: 3, d: 4 } },
    { title: 'Dividing with decimals', text: '4 / 3 minus 1, turned over, should be 3. As a decimal it becomes 3.0000000000000004, and suddenly the 3 is strictly below the end. With 16 digits both patches can even be the same decimal number. Keep tops and bottoms as whole numbers.', wrong: 'Works with decimals', shows: { a: 4, b: 3, c: 3, d: 2 } },
    { title: 'Products of large numbers', text: 'To compare two fractions one multiplies crosswise, and two numbers with 16 digits give one with 32. Java has `multiplyHigh`, C++ has `__int128`, JavaScript has BigInt. The quick way does not need any of them, as it only divides.' },
  ],
  questions: [
    { q: 'What is the tree of fractions called?', a: 'It is named after Moritz Stern, a mathematician, and Achille Brocot, a clockmaker. Brocot needed gears with few teeth for ratios that were given by very large numbers, and he published tables for it in the 1860s.' },
    { q: 'What has this to do with Euclid?', a: 'Dividing, keeping the remainder and swapping the roles is what finds the common divisor of two numbers. Here it runs for two fractions at once, until their quotients differ for the first time.' },
    { q: 'How do tree and turning over belong together?', a: 'A long way in the same direction down the tree is one round of the quick way. The whole part k tells how many branches it jumps over. The tree needs all of them one by one.' },
    { q: 'How do I find the simplest fraction near a decimal number?', a: 'Take the number minus and plus half of its last digit as the two ends. For 3.14 these are 3.135 and 3.145, and between them lies 22 / 7.' },
  ],
  related: ['greatest-common-divisor', 'decimal-digits-of-a-fraction'],
}
