const cut = (v, places = 3) => `${+v.toFixed(places) || 0}`.replace('-', '−')
const cube = (v) => v * v * v
// a number with its decimals cut off, not rounded, so that its digits are those that are settled
const digits = (v, places) => { const t = (Math.floor(v * 10 ** places + 1e-4) / 10 ** places).toFixed(places); return t }
const padded = (v, whole, places) => digits(v, places).padStart(whole + 1 + places, ' ')
const minus = (x) => (x < 0 ? ' The number is below 0, so the root gets a minus.' : '')
const sized = (x) => (x < 0 ? `Leave the minus of ${cut(x)} aside for now. ` : '')

export default {
  rank: 8005,
  title: 'Cube root with six decimals',
  known: ['bisection', 'Newton’s method'],
  also: ['cbrt(x)', 'third root without a library', 'binary search on real numbers', 'halving on doubles'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'binary-search': 'with-decimals' },
  tags: ['binary search', 'maths'],
  topics: ['searching'],
  about: 'Find the cube root of a number with decimals, right to six places and without a root function. The search ends after enough rounds.',

  task: [
    'A cube holds `x` litres. How many decimetres long are its edges? That is the cube root of `x`: the number that gives `x` when it is multiplied by itself twice, `root · root · root`.',
    'Return the root. It counts when it misses the true one by at most 0.000001. `x` may also be 0 or below 0. The root of a negative number is negative, as (−2) · (−2) · (−2) = −8.',
    'Do not use a root or power function.',
  ],
  call: {
    name: 'cubeRoot',
    takes: { x: { type: 'double', label: 'Litres, x', min: -1000000000, max: 1000000000, most: 1000 } },
    gives: 'double',
    valid: ({ x }) => (Math.round(x * 1000) / 1000 === x ? undefined : 'x has up to three decimals.'),
  },
  same: (got, want) => Math.abs(got - want) <= 0.000001001,
  examples: [
    { in: { x: 20 }, out: 2.7144176165949066, why: '2.714418 · 2.714418 · 2.714418 is 20.0000085, a little above 20. With 2.714417 it is 19.9999864, a little below.' },
    { in: { x: 0.216 }, out: 0.6, why: '0.6 · 0.6 · 0.6 = 0.216. Between 0 and 1 the root is larger than the number itself.' },
    { in: { x: -343 }, out: -7, why: '7 · 7 · 7 = 343, and three minus signs make one minus.' },
  ],
  limits: [
    { is: 'x from -1,000,000,000 to 1,000,000,000', so: 'The root lies between −1,000 and 1,000.' },
    { is: 'x has up to three decimals', so: 'Numbers between −1 and 1 are possible too. Their roots are further from 0 than they are.', met: ({ x }) => !Number.isInteger(x) },
  ],
  hints: [
    'You cannot work out the root directly, but you can check a guess: multiply it by itself twice. Is the result too large or too small?',
    'Each check tells you on which side of the guess the root lies. Begin with a lower and an upper end, and always try the middle.',
    'Two numbers with decimals rarely become exactly equal. How many halvings does it take until the two ends are less than a millionth apart?',
  ],
  asks: {
    views: { tried: { type: 'grid', label: 'edges tried, and what the cube holds', look: 'table' } },
    *steps() {
      const edges = [2, 3, 2.7, 2.714418], cubes = ['8', '27', '19.683', '20.00001'], table = (n) => ({ rows: edges.map((e, i) => (i < n ? [`${e}`, cubes[i]] : ['', ''])), top: ['edge', 'cube'] })
      yield { say: 'A cube with edges of 2 decimetres holds 2 · 2 · 2 = 8 litres. We need 20, so the edges are longer.', vars: { x: 20 }, tried: { ...table(1), tone: { now: [[0, 0], [0, 1]] } } }
      yield { say: 'With edges of 3 it holds 27 litres. That is too much.', vars: { x: 20 }, tried: { ...table(2), tone: { bad: [[1, 0], [1, 1]] } } }
      yield { say: 'So there have to be decimals. 2.7 gives 19.683, which is close, but not close enough.', vars: { x: 20 }, tried: { ...table(3), tone: { now: [[2, 0], [2, 1]] } } }
      yield { say: 'The root has no last decimal. 2.714418 misses it by less than a millionth, and that is right.', vars: { x: 20 }, tried: { ...table(4), tone: { good: [[3, 0], [3, 1]] } } }
    },
  },
  hidden: [
    { name: 'An empty cube', in: { x: 0 }, breaks: 'Stopping as soon as the cube is close enough. 0.0078 has a cube of less than a millionth, but it is no root of 0.', catches: ['Stops when the cube is close enough'] },
    { name: 'A thousandth', in: { x: 0.001 }, breaks: 'Searching between 0 and x. The root is 0.1, a hundred times as large as x.', catches: ['Searches only up to x', 'Stops when the cube is close enough'] },
    { name: 'Just below 1', in: { x: 0.999 }, breaks: 'Taking x as the upper end, because that is nearly right here. The root is 0.999667, above x.', catches: ['Searches only up to x'] },
    { name: 'A small negative number', in: { x: -0.008 }, breaks: 'Beginning the search at 0. The root is −0.2 and lies below it.', catches: ['Searches from 0 upwards only', 'Searches only up to x'] },
    { name: 'Two litres', in: { x: 2 }, breaks: 'Stopping at a whole number, or waiting for a last decimal. The root is 1.259921, and it goes on for ever.', catches: ['Finds the whole root only'] },
    { name: 'Cut to three decimals', in: { x: 125.001 }, breaks: 'Seeing that the root is nearly 5 and returning that. It is 5.000013.', catches: ['Finds the whole root only', 'Takes a power with 0.333333'] },
    { name: 'The largest number', in: { x: 1000000000 }, breaks: 'Too few rounds. A billion, halved 25 times, still leaves a range as wide as 30.', catches: ['Halves only 25 times', 'Takes a power with 0.333333'] },
    { name: 'The smallest number', in: { x: -1000000000 }, breaks: 'A search in which the signs got lost. The root is −1,000, and the minus must not disappear.', catches: ['Searches from 0 upwards only', 'Halves only 25 times'] },
    { name: 'A large number with decimals', in: { x: 987654321.123 }, breaks: 'Halving 25 times because that is enough for 20 litres. Here the two ends are still about 29 apart after that.', catches: ['Halves only 25 times'] },
  ],
  random(r, n = r.pick([1, 30, 900])) { return { x: r.int(-n * 300, n * 1000) / 1000 } },

  approaches: [
    {
      id: 'digit-by-digit',
      name: 'Find one digit after the other',
      time: 'O(r + d)', space: 'O(1)',
      growth: false,
      cost: 'r is the root before the point, d the number of decimals. At most 1,000 steps for the whole part, and then up to nine for each decimal.',
      idea: [
        'Begin at 0 and go up in steps of 1, as long as the cube is not too large. Then the digits before the point are settled.',
        'Go on from there in steps of 0.1, then of 0.01, and so on. Each round settles one more decimal. After seven decimals the result is exact enough.',
        'For a negative number work with its size and put the minus in front at the end.',
      ],
      right: 'A longer edge always gives a larger cube. So when one more step is too much, the root lies between where you are and that step. Each round begins with this and leaves it true for a step ten times smaller. After the seventh decimal you are less than 0.0000001 below the root.',
      use: 'On paper, or to check another solution. Each digit is final as soon as it stands there.',
      views: { found: { type: 'row', label: 'the root, digit by digit', index: false }, tried: { type: 'grid', label: 'what fits, and one step further', look: 'table' } },
      *steps({ x }) {
        const size = Math.abs(x)
        let root = 0, step = 1, places = 0
        // the two cubes, close to each other at the end: one a little below, one a little above
        const held = (v, p, way) => { const c = cube(Math.round(v * 10 ** p) / 10 ** p), d = Math.min(3, 3 * p) + (p > 4 ? 2 : p > 2 ? 1 : 0); return cut(way(c * 10 ** d - (way === Math.ceil ? 1e-6 : -1e-6)) / 10 ** d, d) }
        const table = (r, s, p) => ({ rows: [[digits(r, p), digits(r + s, p)], [held(r, p, Math.floor), held(r + s, p, Math.ceil)]], top: ['fits', 'too much'], left: ['edge', 'cube'] })
        yield { at: 'begin', say: `${sized(x)}Look for an edge whose cube is ${cut(size)}. Begin at 0 and go up in steps of 1.`, vars: { root: 0, step: 1 }, found: { cells: ['0'] }, tried: { rows: [['', ''], ['', '']], top: ['fits', 'too much'], left: ['edge', 'cube'] } }
        for (let round = 0; round < 8; round++) {
          let more = 0
          while (cube(root + step) <= size) { root += step; more++ }
          const text = digits(root, places), digit = text.at(-1)
          yield { at: [...(more ? ['up'] : []), 'finer'], say: places ? `The next digit is ${digit}: ${text} fits, and ${digits(root + step, places)} gives more than ${cut(size)}.` : `${text} fits, as its cube is ${cut(cube(Math.round(root)))}. ${digits(root + step, 0)} gives ${cut(cube(Math.round(root + step)))}, too much. Go on in steps of 0.1.`, vars: { root: text, step: (10 ** -(round + 1)).toFixed(round + 1) }, found: { cells: [...text], tone: { now: [text.length - 1], kept: Array.from({ length: text.length - 1 }, (_, i) => i) } }, tried: { ...table(root, step, places), tone: { good: [[0, 0], [1, 0]], bad: [[0, 1], [1, 1]] } } }
          step /= 10
          places++
        }
        const text = digits(root, 7)
        yield { at: 'done', say: `Seven decimals are settled, one more than asked for.${minus(x)}`, vars: { root: (x < 0 ? '−' : '') + text }, found: { cells: [...text], tone: { good: Array.from({ length: text.length }, (_, i) => i) } } }
        return x < 0 ? -root : root
      },
      code: {
        python: `
def cube_root(x):
    size = abs(x)                                  #@ begin
    root, step = 0.0, 1.0                          #@ begin
    for _ in range(8):
        while (root + step) ** 3 <= size:
            root += step                           #@ up
        step /= 10                                 #@ finer
    return root if x >= 0 else -root               #@ done
`,
        js: `
function cubeRoot(x) {
  const size = Math.abs(x);                        //@ begin
  let root = 0, step = 1;                          //@ begin
  for (let round = 0; round < 8; round++) {
    while ((root + step) * (root + step) * (root + step) <= size) {
      root += step;                                //@ up
    }
    step /= 10;                                    //@ finer
  }
  return x >= 0 ? root : -root;                    //@ done
}
`,
        java: `
class Solution {
  static double cubeRoot(double x) {
    double size = Math.abs(x);                     //@ begin
    double root = 0, step = 1;                     //@ begin
    for (int round = 0; round < 8; round++) {
      while ((root + step) * (root + step) * (root + step) <= size) {
        root += step;                              //@ up
      }
      step /= 10;                                  //@ finer
    }
    return x >= 0 ? root : -root;                  //@ done
  }
}
`,
        cpp: `
#include <cmath>
using namespace std;

double cubeRoot(double x) {
  double size = fabs(x);                           //@ begin
  double root = 0, step = 1;                       //@ begin
  for (int round = 0; round < 8; round++) {
    while ((root + step) * (root + step) * (root + step) <= size) {
      root += step;                                //@ up
    }
    step /= 10;                                    //@ finer
  }
  return x >= 0 ? root : -root;                    //@ done
}
`,
      },
    },
    {
      id: 'halve-sixty-times',
      name: 'Halve a fixed number of times',
      time: 'O(log(V / e))', space: 'O(1)',
      growth: false,
      cost: 'V is the range at the beginning and e the accuracy. A billion divided by a millionth is a 1 with 15 zeros, and 50 halvings get through that. 60 leave something to spare.',
      idea: [
        'Keep two numbers, `lo` and `hi`, between which the root lies. Try the middle. If its cube is too small, the root is in the upper half, otherwise in the lower one.',
        'In a list this ends when the two ends meet. Numbers with decimals hardly ever do, there is always something between them. So do not wait for it: each round halves the distance, and after 60 rounds it is far below a millionth.',
        'The upper end must be safe. Above 1 the number itself is large enough, below 1 take 1.',
      ],
      right: 'Cubes grow with the edge, so the check says for sure on which side the root lies. It is between `lo` and `hi` at the beginning, and each round keeps the half with the root in it. For numbers from 1 on the root is not above the number, and for smaller ones it is not above 1, so the first upper end is never too low. After 60 rounds even a billion has shrunk to less than 0.000000001.',
      use: 'Whenever you can check a guess with decimals and a larger guess always gives more. You need no formula, and the number of rounds is known before you begin.',
      views: { range: { type: 'line', label: 'where the root lies' }, ends: { type: 'grid', label: 'the two ends, and the digits they share' } },
      *steps({ x }) {
        const size = Math.abs(x), high = Math.max(1, size), whole = digits(high, 0).length
        let lo = 0, hi = high, top = high
        const both = () => {
          const a = padded(lo, whole, 6), b = padded(hi, whole, 6), same = [...a].findIndex((c, i) => c !== b[i]), n = same < 0 ? a.length : same
          const from = Math.max(0, [...b].findIndex((c, i) => c !== ' ' || b[i + 1] === '.'))
          const left = (t) => [...t].slice(from).map((c) => (c === ' ' ? '' : c)), width = a.length - from
          return { rows: [left(a), left(b)], left: ['lo', 'hi'], tone: { good: Array.from({ length: Math.max(0, n - from) }, (_, i) => i).filter((i) => i < width).flatMap((i) => [[0, i], [1, i]]) } }
        }
        const line = (more = {}) => { const near = hi - lo < top * 0.09; return { from: 0, to: top, points: near ? [lo] : [lo, hi], at: near ? { lo } : { lo, hi }, span: near ? {} : { open: [lo, hi] }, ...more } }
        yield { at: 'begin', say: `${sized(x)}The root of ${cut(size)} lies between 0 and ${cut(high)}.${size < 1 ? ' For a number below 1 the upper end is 1.' : ''}`, vars: { lo: 0, hi: cut(high) }, range: line(), ends: both() }
        for (let round = 1; round <= 60; round++) {
          const guess = (lo + hi) / 2, c = cube(guess), low = c <= size
          if (low) lo = guess; else hi = guess
          if (round <= 6) {
            yield { at: ['guess', low ? 'up' : 'down'], say: `Round ${round}: ${cut(guess, 4)} has the cube ${cut(c)}. That is ${low ? `${c === size ? 'just right' : 'too small'}, so lo goes up` : 'too large, so hi comes down'}.`, vars: { round, lo: cut(lo, 6), hi: cut(hi, 6) }, range: line(hi - lo < top * 0.09 ? { tone: { now: [lo] } } : { tone: { now: [guess] } }), ends: both() }
          } else if ([12, 18, 24, 30, 60].includes(round)) {
            const wide = hi - lo, apart = wide < 1e-9 ? 'less than 0.000000001' : wide < 1e-4 ? wide.toFixed(8) : cut(wide, 5), a = digits(lo, 7), b = digits(hi, 7), n = [...a].findIndex((c, i) => c !== b[i]), same = n < 0 ? a : a.slice(0, n).replace(/\.$/, '')
            yield { at: ['guess', low ? 'up' : 'down'], say: round === 12 ? `After 12 rounds lo and hi are ${apart} apart. From here on, every three or four rounds settle one more digit.` : round === 60 ? `After 60 rounds they are ${apart} apart. That is exact enough, with something to spare.` : `${round} rounds: ${apart} apart.${same ? ` Both begin with ${same}.` : ''}`, vars: { round, lo: cut(lo, 6), hi: cut(hi, 6) }, range: line(), ends: both() }
          }
        }
        yield { at: 'done', say: `All digits up to the sixth decimal are settled.${minus(x)}`, vars: { root: `${x < 0 ? '−' : ''}${cut(lo, 6)}` }, range: { from: 0, to: top, points: [lo], at: {}, span: {}, tone: { good: [lo] } }, ends: both() }
        return x < 0 ? -lo : lo
      },
      code: {
        python: `
def cube_root(x):
    size = abs(x)                          #@ begin
    lo, hi = 0.0, max(1.0, size)           #@ begin
    for _ in range(60):
        guess = (lo + hi) / 2              #@ guess
        if guess * guess * guess <= size:
            lo = guess                     #@ up
        else:
            hi = guess                     #@ down
    return lo if x >= 0 else -lo           #@ done
`,
        js: `
function cubeRoot(x) {
  const size = Math.abs(x);                //@ begin
  let lo = 0, hi = Math.max(1, size);      //@ begin
  for (let round = 0; round < 60; round++) {
    const guess = (lo + hi) / 2;           //@ guess
    if (guess * guess * guess <= size) lo = guess;   //@ up
    else hi = guess;                       //@ down
  }
  return x >= 0 ? lo : -lo;                //@ done
}
`,
        java: `
class Solution {
  static double cubeRoot(double x) {
    double size = Math.abs(x);             //@ begin
    double lo = 0, hi = Math.max(1, size);   //@ begin
    for (int round = 0; round < 60; round++) {
      double guess = (lo + hi) / 2;        //@ guess
      if (guess * guess * guess <= size) lo = guess;   //@ up
      else hi = guess;                     //@ down
    }
    return x >= 0 ? lo : -lo;              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
using namespace std;

double cubeRoot(double x) {
  double size = fabs(x);                   //@ begin
  double lo = 0, hi = max(1.0, size);      //@ begin
  for (int round = 0; round < 60; round++) {
    double guess = (lo + hi) / 2;          //@ guess
    if (guess * guess * guess <= size) lo = guess;   //@ up
    else hi = guess;                       //@ down
  }
  return x >= 0 ? lo : -lo;                //@ done
}
`,
      },
    },
    {
      id: 'box-into-a-cube',
      name: 'Turn a box into a cube',
      time: 'O(log V)', space: 'O(1)',
      growth: false,
      cost: 'For 20 litres it takes 10 rounds, for a billion 40. At first the box gets a third shorter each time, and near the end every round doubles the number of right digits.',
      idea: [
        'Take any box that holds the right amount: length and width are your guess, and the height is what makes the volume fit, `size / (edge · edge)`.',
        'If the edges are not equal, one is too long and another too short. The root lies between them. So take the average of all three as the new length and width, and work out the height again.',
        'The edges come closer and closer. When the average hardly changes any more, the box is a cube.',
      ],
      right: 'The volume of the box is always the right one. If length and width are too long, the height is too short. The average of the three edges of a box is never below the edge of the cube with the same volume, so the next guess is still not too short, but shorter than the last. It falls by a third of the difference between length and height. When it falls by less than 0.000000001, these two are equal to eight decimals, and the root lies between them.',
      use: 'When each check is expensive, because it needs the fewest rounds. Halving is the better choice if all you can ask is “too large or too small”.',
      views: { box: { type: 'row', label: 'the three edges of the box', bars: true, index: false } },
      *steps({ x }) {
        const size = Math.abs(x), names = { length: 0, width: 1, height: 2 }, show = (v) => +v.toFixed(v < 1 ? 3 : 2)
        let edge = Math.max(1, size), round = 0
        while (true) {
          round++
          const height = size / (edge * edge), better = (edge + edge + height) / 3, done = edge - better < 1e-9
          const cells = [show(edge), show(edge), show(height)]
          if (round <= 12) yield { at: [...(round === 1 ? ['begin'] : []), 'height', 'better'], say: done ? `All three edges are ${cut(edge, 6)} now. The average does not change any more.` : `${round === 1 ? sized(x) : ''}${cut(edge, 4)} long and wide: for ${cut(size)} litres the height is ${cut(height, 4)}. The average of the three is ${cut(better, 4)}.`, vars: { edge: cut(edge, 6), height: cut(height, 6), better: cut(better, 6) }, box: { cells, at: names, tone: done ? { good: [0, 1, 2] } : { now: [2], bad: edge > 1.05 * better ? [0, 1] : [] } } }
          if (done) {
            yield { at: 'done', say: `The box has become a cube with edges of ${cut(better, 6)}.${minus(x)}`, vars: { root: `${x < 0 ? '−' : ''}${cut(better, 6)}` }, box: { cells: [show(better), show(better), show(better)], at: names, tone: { good: [0, 1, 2] } } }
            return x < 0 ? -better : better
          }
          edge = better
        }
      },
      code: {
        python: `
def cube_root(x):
    size = abs(x)                                  #@ begin
    edge = max(1.0, size)                          #@ begin
    while True:
        height = size / (edge * edge)              #@ height
        better = (edge + edge + height) / 3        #@ better
        if edge - better < 1e-9:
            return better if x >= 0 else -better   #@ done
        edge = better
`,
        js: `
function cubeRoot(x) {
  const size = Math.abs(x);                        //@ begin
  let edge = Math.max(1, size);                    //@ begin
  while (true) {
    const height = size / (edge * edge);           //@ height
    const better = (edge + edge + height) / 3;     //@ better
    if (edge - better < 1e-9) return x >= 0 ? better : -better;   //@ done
    edge = better;
  }
}
`,
        java: `
class Solution {
  static double cubeRoot(double x) {
    double size = Math.abs(x);                     //@ begin
    double edge = Math.max(1, size);               //@ begin
    while (true) {
      double height = size / (edge * edge);        //@ height
      double better = (edge + edge + height) / 3;  //@ better
      if (edge - better < 1e-9) return x >= 0 ? better : -better;   //@ done
      edge = better;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
using namespace std;

double cubeRoot(double x) {
  double size = fabs(x);                           //@ begin
  double edge = max(1.0, size);                    //@ begin
  while (true) {
    double height = size / (edge * edge);          //@ height
    double better = (edge + edge + height) / 3;    //@ better
    if (edge - better < 1e-9) return x >= 0 ? better : -better;   //@ done
    edge = better;
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Searches only up to x',
      js: `
function cubeRoot(x) {
  const size = Math.abs(x);
  let lo = 0, hi = size;
  for (let round = 0; round < 60; round++) {
    const guess = (lo + hi) / 2;
    if (guess * guess * guess <= size) lo = guess;
    else hi = guess;
  }
  return x >= 0 ? lo : -lo;
}
`,
    },
    {
      name: 'Searches from 0 upwards only',
      js: `
function cubeRoot(x) {
  let lo = 0, hi = Math.max(1, x);
  for (let round = 0; round < 60; round++) {
    const guess = (lo + hi) / 2;
    if (guess * guess * guess <= x) lo = guess;
    else hi = guess;
  }
  return lo;
}
`,
    },
    {
      name: 'Stops when the cube is close enough',
      js: `
function cubeRoot(x) {
  const size = Math.abs(x);
  let lo = 0, hi = Math.max(1, size), guess = hi;
  for (let round = 0; round < 200; round++) {
    guess = (lo + hi) / 2;
    const cube = guess * guess * guess;
    if (Math.abs(cube - size) < 0.000001) break;
    if (cube < size) lo = guess;
    else hi = guess;
  }
  return x >= 0 ? guess : -guess;
}
`,
    },
    {
      name: 'Halves only 25 times',
      js: `
function cubeRoot(x) {
  const size = Math.abs(x);
  let lo = 0, hi = Math.max(1, size);
  for (let round = 0; round < 25; round++) {
    const guess = (lo + hi) / 2;
    if (guess * guess * guess <= size) lo = guess;
    else hi = guess;
  }
  return x >= 0 ? lo : -lo;
}
`,
    },
    {
      name: 'Finds the whole root only',
      js: `
function cubeRoot(x) {
  const size = Math.abs(x);
  let root = 0;
  while ((root + 1) * (root + 1) * (root + 1) <= size) root++;
  return x >= 0 ? root : -root;
}
`,
    },
    {
      name: 'Takes a power with 0.333333',
      js: `
function cubeRoot(x) {
  const root = Math.abs(x) ** 0.333333;
  return x >= 0 ? root : -root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking x as the upper end', text: 'Above 1 a root is smaller than its number. Between 0 and 1 it is the other way round: the root of 0.216 is 0.6. So the upper end must be at least 1.', wrong: 'Searches only up to x', shows: { x: 0.216 } },
    { title: 'Waiting until both ends are equal', text: 'Two neighbouring decimals in the computer have no number between them, so the middle is one of the two, and the loop may never end. Count the rounds instead, or stop at a fixed distance.' },
    { title: 'Measuring the cube and not the root', text: 'A cube that misses x by a millionth says little about the root. Near 0 the cubes are tiny and lie close together although the edges are quite different. What has to be small is the distance between lo and hi.', wrong: 'Stops when the cube is close enough', shows: { x: 0.001 } },
    { title: 'Forgetting the negative numbers', text: 'Between 0 and some upper end there is no root of −343. Work with the size of the number and put the sign back at the end, or begin with a lower end that is negative.', wrong: 'Searches from 0 upwards only', shows: { x: -343 } },
    { title: 'Too few rounds', text: '25 halvings make a range about 33 million times smaller. If it was 900 wide, it is still 27 millionths wide then, and that is not exact enough. The number of rounds depends on the range and on the accuracy, and a few too many cost nothing.', wrong: 'Halves only 25 times', shows: { x: 900 } },
  ],
  questions: [
    { q: 'How many rounds are enough?', a: 'Divide the range at the beginning by the accuracy you want, and count how often that can be halved. 1,000,000,000 / 0.000001 is 10 to the power of 15, and that takes 50 halvings.' },
    { q: 'Why not stop when hi − lo is small enough?', a: 'You can. But a very small bound is dangerous for large numbers: near 1,000 the computer cannot tell numbers apart that differ by less than about 0.0000000000001, and the loop would not end. A fixed number of rounds always ends.' },
    { q: 'Does this work for other roots?', a: 'Yes. Only the check changes: multiply the guess by itself four times for the fifth root. For even roots, such as the square root, x must not be negative.' },
    { q: 'Which way is the quickest?', a: 'The box needs the fewest rounds, and a library function is quicker still. For a single root nobody notices the difference. Halving is worth knowing because it also works where no formula exists.' },
  ],
  related: ['whole-square-root', 'stretch-with-the-best-average', 'best-ratio-from-k-chosen-pairs'],
}
