const P = 7340033
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const power = (a, e) => { let out = 1; for (let k = e, x = a % P; k > 0; k = Math.floor(k / 2)) { if (k % 2) out = (out * x) % P; x = (x * x) % P } return out }
const fill = (n, f) => Array.from({ length: n }, (_, i) => f(i))

// For the pictures, which go up to four points. Everything there is x + y · w with w · w = −1,
// and the large remainders stand as negative numbers.
const sym = (x) => { const v = ((x % P) + P) % P; return v > P / 2 ? v - P : v }
const times = ([a, b], [c, d]) => [sym(a * c - b * d), sym(a * d + b * c)]
const plus = ([a, b], [c, d]) => [sym(a + c), sym(b + d)]
const minus = ([a, b], [c, d]) => [sym(a - c), sym(b - d)]
const turnOf = (n, e) => [[1, 0], [0, 1], [-1, 0], [0, -1]][(e % n) * (4 / n)]
const nameOf = (n, e) => ['1', 'w', '−1', '−w'][(e % n) * (4 / n)]
const shown = ([x, y]) => { const w = Math.abs(y) === 1 ? 'w' : `${Math.abs(y)}w`; return !y ? t(x) : !x ? `${y < 0 ? '−' : ''}${w}` : `${t(x)}${y < 0 ? '−' : '+'}${w}` }
// Row r of `step` rows stands for these points: after the folds they come as 1, −1, w, −w
const pointsOf = (n, step, r) => (step === 1 ? [] : n === 2 ? [r] : step === 2 ? [r, r + 2] : [[0, 2, 1, 3][r]])
const sheet = (row, step, tone = {}) => {
  const wide = row.length / step
  return { rows: range(0, step).map((r) => range(0, wide).map((c) => shown(row[c * step + r]))), left: range(0, step).map((r) => (step === 2 && wide === 2 ? ['±1', '±w'][r] : pointsOf(row.length, step, r).map((e) => nameOf(row.length, e)).join())), tone }
}
const both = (rolls, drinks) => ({ rows: [rolls.map(shown), drinks.map(shown)] })
// One row for each point, with the values of the rolls, of the drinks, and of both together
const values = (n, lists, tone) => ({ rows: range(0, n).map((r) => lists.map((list) => shown(list[r]))), top: ['rolls', 'drinks', 'both'].slice(0, lists.length), left: range(0, n).map((r) => (n === 1 ? '1' : nameOf(n, pointsOf(n, n, r)[0]))), tone })
const circle = (n, tone = {}) => ({ nodes: range(0, n).map((e) => nameOf(n, e)), edges: n > 2 ? range(0, n).map((e) => [e, (e + 1) % n]) : n === 2 ? [[0, 1]] : [], pos: range(0, n).map((e) => [Math.cos((2 * Math.PI * e) / n), -Math.sin((2 * Math.PI * e) / n)]), tone })

// The quick way as JavaScript, with the places open where people go wrong
const quick = ({ size = 'length', gap = '(a - b + P)', last = '(a - b + P) % P', share = 'x * share % P', end = '' } = {}) => `
const P = 7340033;

function power(base, exponent) {
  let result = 1;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * base % P;
    base = base * base % P;
  }
  return result;
}

function waysForEachPrice(rolls, drinks) {
  const length = rolls.length + drinks.length - 1;
  let n = 1;
  while (n < ${size}) n *= 2;
  const half = n / 2, w = power(3, (P - 1) / n), powers = new Array(n).fill(1);
  for (let i = 1; i < n; i++) powers[i] = powers[i - 1] * w % P;
  const fold = (row) => {
    for (let step = 1; step < n; step *= 2) {
      const next = new Array(n);
      for (let i = 0; i < half; i++) {
        const a = row[i], b = row[i + half];
        next[2 * i] = (a + b) % P;
        next[2 * i + 1] = ${gap} * powers[i - i % step] % P;
      }
      row = next;
    }
    return row;
  };
  const padded = (list) => Array.from({ length: n }, (_, i) => list[i] ?? 0);
  const a = fold(padded(rolls)), b = fold(padded(drinks));
  let row = a.map((x, i) => x * b[i] % P);
  for (let step = half; step >= 1; step = Math.floor(step / 2)) {
    const next = new Array(n);
    for (let i = 0; i < half; i++) {
      const a = row[2 * i], b = row[2 * i + 1] * powers[(n - i + i % step) % n] % P;
      next[i] = (a + b) % P;
      next[i + half] = ${last};
    }
    row = next;
  }
  const share = power(n, P - 2), ways = row.slice(0, length).map((x) => ${share});
  while (ways.length < length) ways.push(0);
  ${end}return ways;
}
`

export default {
  rank: 26010,
  title: 'Multiply polynomials fast',
  known: ['fast Fourier transform', 'number theoretic transform', 'convolution'],
  also: ['ntt', 'fft polynomial multiplication', 'convolution modulo a prime', 'product of two polynomials in n log n'],
  level: 'very hard',
  sections: ['dp-advanced'],
  parts: { 'number-theory': 'modular-arithmetic' },
  tags: ['divide and conquer', 'maths', 'remainders'],
  topics: ['divide-conquer'],
  time: 3000,
  about: 'One roll and one drink: how many breakfasts are there for each price? That is a product of two polynomials, and it can be quick.',

  task: [
    'A bakery sells rolls and drinks. `rolls[i]` is the number of kinds of rolls that cost exactly `i` cents, and `drinks[j]` the number of kinds of drinks for `j` cents. Both lists begin with the price 0.',
    'A breakfast is one roll and one drink. For every price from 0 to the highest possible one, count the breakfasts that cost exactly this much. Return the counts as a list, which has `rolls.length + drinks.length - 1` places, also when the last ones are 0.',
    'These are the coefficients of the product, if the two lists are the coefficients of two polynomials. The numbers get long, so give each as its remainder by the prime 7,340,033.',
  ],
  call: {
    name: 'waysForEachPrice',
    takes: {
      rolls: { type: 'int[]', label: 'Rolls for each price', min: 0, max: P - 1, least: 1, upTo: 100000, most: 3 },
      drinks: { type: 'int[]', label: 'Drinks for each price', min: 0, max: P - 1, least: 1, upTo: 100000, most: 2 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { rolls: [3, 1, 2], drinks: [1, 4] }, out: [3, 13, 6, 8], why: 'For 1 cent there are 3 · 4 breakfasts with a free roll and 1 · 1 with a free drink, together 13. For 3 cents only the 2 rolls with the 4 drinks.' },
    { in: { rolls: [2, 0, 5], drinks: [3, 1] }, out: [6, 2, 15, 5], why: 'For 2 cents there are only the 5 dearest rolls with the 3 free drinks. No roll costs 1 cent, so none goes with the drink for 1 cent.' },
    { in: { rolls: [9000], drinks: [900, 1] }, out: [759967, 9000], why: 'For 0 cents there are 9000 · 900 = 8,100,000 breakfasts. That is more than the prime, and the remainder is 759,967.' },
    { in: { rolls: [4, 6, 0], drinks: [0, 2] }, out: [0, 8, 12, 0], why: 'No roll costs 2 cents. Still the list has its place for 3 cents, with a 0.' },
  ],
  limits: [
    { is: '1 to 100,000 prices in each list', so: 'Every price with every other would be 10 billion products.' },
    { is: 'Each count from 0 to 7,340,032', so: 'A product of two remainders stays below 2^53. So it is exact in JavaScript, and fits into 64 bits in Java and C++.' },
  ],
  hints: [
    'If you know the value of two polynomials at the point 5, you know the value of their product there with one multiplication. How many points do you need to know the product completely?',
    'Values at many points are slow too, if each point is worked out alone. At 1 and at −1 the same squares come up. What follows for the front half and the back half of a row, if the points are chosen so that `x` to the power of half the length is 1 or −1?',
    '7,340,032 is 7 times 2 to the power of 20. So some number comes back to 1 after exactly 2, 4, 8 … multiplications. Take its powers as points and fold the row again and again, until single numbers are left. Each fold can be undone.',
  ],
  asks: {
    views: { rolls: { type: 'row', label: 'rolls for 0, 1, 2 cents' }, drinks: { type: 'row', label: 'drinks for 0, 1 cents' }, ways: { type: 'row', label: 'breakfasts for 0, 1, 2, 3 cents' } },
    *steps() {
      const draw = (say, a, b, c, ways) => ({ say, rolls: { cells: [3, 1, 2], tone: a }, drinks: { cells: [1, 4], tone: b }, ways: { cells: ways, tone: c } })
      yield draw('Three kinds of rolls are free, one costs 1 cent and two cost 2 cents. One drink is free, and four cost 1 cent.', {}, {}, {}, ['', '', '', ''])
      yield draw('For 0 cents both must be free: 3 · 1 breakfasts.', { now: [0] }, { now: [0] }, { now: [0] }, [3, '', '', ''])
      yield draw('For 1 cent there are two ways. A free roll with a drink for 1 cent: 3 · 4. Or a roll for 1 cent with a free drink: 1 · 1.', { now: [0], pair: [1] }, { now: [1], pair: [0] }, { now: [1] }, [3, 13, '', ''])
      yield draw('What stands above each other does not belong together. 1 · 4 are breakfasts for 2 cents, not for 1.', { bad: [1] }, { bad: [1] }, {}, [3, 13, '', ''])
      yield draw('For 2 cents: 1 · 4 and 2 · 1. For 3 cents: 2 · 4. Return the whole list.', {}, {}, { good: [0, 1, 2, 3] }, [3, 13, 6, 8])
    },
  },
  hidden: [
    { name: 'One price each', in: { rolls: [5], drinks: [7] }, breaks: 'Halving a row that has a single place. Here nothing is to be folded, and the answer is 35.' },
    { name: 'Nothing for the highest price', in: { rolls: [2, 0, 0], drinks: [1, 3, 0] }, breaks: 'Cutting off the zeros at the end. Five prices are possible, so five places are asked for.', catches: ['Cuts off the zeros at the end'] },
    { name: 'Eight places exactly', in: { rolls: [1, 2, 3, 4, 5], drinks: [6, 7, 8, 9] }, breaks: 'Leaving out the division at the end. The answer has exactly 8 places, and without it each count is 8 times too large.', catches: ['Forgets to divide by the number of points'] },
    { name: 'One place more than eight', in: { rolls: [9, 1, 1, 1, 2], drinks: [3, 1, 1, 1, 4] }, breaks: 'Taking 8 points for 9 places. The breakfasts for 8 cents are then added to the free ones.', catches: ['Makes the circle as long as one list'] },
    { name: 'The largest counts', in: { rolls: [7340032, 7340032, 7340032], drinks: [7340032, 7340032] }, breaks: 'Products in 32 bits, or a difference that stays below 0. Each count is −1 by this prime, so the answer is 1, 2, 2, 1.', catches: ['Forgets to divide by the number of points'] },
    { name: 'Only the dearest', in: { rolls: [0, 0, 0, 0, 0, 1], drinks: [0, 0, 0, 1] }, breaks: 'Multiplying what stands at the same place. There only zeros meet, but one breakfast costs 8 cents.', catches: ['Multiplies place by place'] },
    { name: 'One price of rolls, four of drinks', in: { rolls: [2], drinks: [1, 3, 5, 7] }, breaks: 'Choosing the number of points by the rolls alone. They have a single place, the answer has four.', catches: ['Measures only the first list'] },
    { name: 'The dearest drink', in: { rolls: [0, 1], drinks: [0, 0, 0, 0, 0, 0, 1] }, breaks: 'The same trap with zeros: the only breakfast costs 7 cents, and a circle for two rolls has no such place.', catches: ['Measures only the first list', 'Multiplies place by place'] },
    { name: 'Nothing to buy', in: { rolls: [0, 0, 0], drinks: [0, 0] }, breaks: 'Returning an empty list because all coefficients are 0. Four places are asked for.', catches: ['Cuts off the zeros at the end'] },
    { name: 'Three thousand prices, by chance', size: 3000, make: 'random', breaks: 'Working with decimals. The sums have up to 17 digits before the remainder is taken, one or two too many.', catches: ['Works with sines and cosines', 'Leaves remainders below 0'] },
    { name: 'A long list and a short one', size: 100000, make: (r, n) => ({ rolls: r.ints(n, 0, P - 1), drinks: r.ints(Math.min(20, n), 0, P - 1) }), breaks: 'Taking the size from one list and assuming that the other is as long.', catches: ['Multiplies place by place', 'Leaves remainders below 0'] },
    { name: 'A short list and a long one', size: 100000, make: (r, n) => ({ rolls: r.ints(Math.min(20, n), 0, P - 1), drinks: r.ints(n, 0, P - 1) }), breaks: 'The same the other way round. Here the drinks are the long list.', catches: ['Measures only the first list', 'Multiplies place by place'] },
    { name: 'Largest size, all counts at the top', size: 100000, make: (r, n) => ({ rolls: Array(n).fill(P - 1), drinks: Array(n).fill(P - 1) }), want: ({ rolls: { length: n } }) => range(0, 2 * n - 1).map((i) => Math.min(i + 1, 2 * n - 1 - i)), breaks: 'Every roll with every drink. 10 billion products are far too many.', catches: ['every-pair', 'Works with sines and cosines'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'The same number of products, and every mistake with the length of the circle.', catches: ['every-pair', 'Makes the circle as long as one list', 'Works with sines and cosines'] },
  ],
  random: (r, n) => {
    if (n) return { rolls: r.ints(n, 0, P - 1), drinks: r.ints(n, 0, P - 1) }
    const top = r.pick([3, 9, 9, 99])
    return { rolls: r.ints(r.int(1, 3), 0, top), drinks: r.ints(r.int(1, 2), 0, top) }
  },
  worst: (n) => ({ rolls: Array.from({ length: n }, (_, i) => P - 1 - (i % 7)), drinks: Array.from({ length: n }, (_, i) => P - 1 - (i % 5)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Take every roll with every drink',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With 100,000 prices in both lists that are 10 billion products, each with a remainder. That takes half a minute in C++ and about an hour in Python.',
      idea: [
        'Take the rolls of one price. Together with each price of the drinks they give breakfasts: `rolls[i] · drinks[j]` of them cost `i + j` cents. Add that to the place `i + j`.',
        'In the picture the list of drinks is pushed along under the answer, one place further for each price of the rolls.',
      ],
      right: 'A breakfast is exactly one price of a roll and one price of a drink, and its price is their sum. The two loops visit every such pair once and add its breakfasts to the right place. Remainders may be taken at every step, as only sums and products are used.',
      use: 'When one of the lists is short, up to about a hundred places. There it is the faster one, and quick multiplications change to it at the end.',
      views: { rolls: { type: 'row', label: 'rolls' }, drinks: { type: 'row', index: false, label: 'drinks, pushed along' }, ways: { type: 'row', label: 'breakfasts for each price' } },
      *steps({ rolls, drinks }) {
        const ways = Array(rolls.length + drinks.length - 1).fill(0)
        yield { at: 'begin', say: `The dearest breakfast costs ${ways.length - 1} ${ways.length === 2 ? 'cent' : 'cents'}, so the answer has ${ways.length} ${ways.length === 1 ? 'place' : 'places'}.`, rolls: { cells: rolls }, drinks: { cells: drinks, shift: 0 }, ways: { cells: [...ways] } }
        for (const [i, x] of rolls.entries()) {
          drinks.forEach((y, j) => { ways[i + j] = (ways[i + j] + x * y) % P })
          yield { at: 'add', say: x ? `${x} ${x === 1 ? 'roll costs' : 'rolls cost'} ${i} ${i === 1 ? 'cent' : 'cents'}. Push the drinks ${i} ${i === 1 ? 'place' : 'places'} along, and add ${x} times each of them.` : `No roll costs ${i} ${i === 1 ? 'cent' : 'cents'}, so only zeros are added.`, rolls: { cells: rolls, tone: { now: [i] } }, drinks: { cells: drinks, shift: i, tone: { pair: range(0, drinks.length) } }, ways: { cells: [...ways], tone: { now: range(i, i + drinks.length) } } }
        }
        yield { at: 'end', say: 'Every price of the rolls has met every price of the drinks.', rolls: { cells: rolls }, drinks: { cells: drinks, shift: 0 }, ways: { cells: [...ways], tone: { good: range(0, ways.length) } } }
        return ways
      },
      code: {
        python: `
P = 7340033

def ways_for_each_price(rolls, drinks):
    ways = [0] * (len(rolls) + len(drinks) - 1)      #@ begin
    for i in range(len(rolls)):
        for j in range(len(drinks)):
            ways[i + j] = (ways[i + j] + rolls[i] * drinks[j]) % P   #@ add
    return ways                                      #@ end
`,
        js: `
const P = 7340033;

function waysForEachPrice(rolls, drinks) {
  const ways = new Array(rolls.length + drinks.length - 1).fill(0);   //@ begin
  for (let i = 0; i < rolls.length; i++) {
    for (let j = 0; j < drinks.length; j++) {
      ways[i + j] = (ways[i + j] + rolls[i] * drinks[j]) % P;        //@ add
    }
  }
  return ways;                                       //@ end
}
`,
        java: `
class Solution {
  static final int P = 7340033;

  static int[] waysForEachPrice(int[] rolls, int[] drinks) {
    int[] ways = new int[rolls.length + drinks.length - 1];          //@ begin
    for (int i = 0; i < rolls.length; i++) {
      for (int j = 0; j < drinks.length; j++) {
        ways[i + j] = (int) ((ways[i + j] + (long) rolls[i] * drinks[j]) % P);   //@ add
      }
    }
    return ways;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 7340033;

vector<int> waysForEachPrice(const vector<int>& rolls, const vector<int>& drinks) {
  vector<int> ways(rolls.size() + drinks.size() - 1, 0);             //@ begin
  for (size_t i = 0; i < rolls.size(); i++) {
    for (size_t j = 0; j < drinks.size(); j++) {
      ways[i + j] = (ways[i + j] + (long long) rolls[i] * drinks[j]) % P;   //@ add
    }
  }
  return ways;                                       //@ end
}
`,
      },
    },
    {
      id: 'fold-and-unfold',
      name: 'Fold to values, multiply, unfold again',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For two lists of 100,000 prices the rows have 262,144 places. 18 folds for each list and 18 back are 54 rounds with 131,072 products each, about 7 million in all.',
      idea: [
        'Do not multiply the lists, but their values at some points: put a number `x` for “one cent” and add up `rolls[i] · xⁱ`. At each point the value of the product is one multiplication.',
        'Choose as points the powers of a number `w` that comes back to 1 after exactly `n` steps. Then `x` to the power of `n / 2` is 1 at every second point and −1 at the others. So the back half of the row counts like the front at the first ones: fold it over and **add**. At the others it counts negative: fold and **subtract**. Two rows of half the length are left, each for half of the points.',
        'Fold both again, until every row is one number: the value at one point. On the way back undo each fold. From a sum and a difference one gets both halves again, only twice as large. At the end everything is `n` times too large.',
      ],
      right: [
        'In the row of differences the points are odd powers, `w · y` with an even power `y`. Giving place `i` the factor `wⁱ` once turns them into even powers, so the next fold works in the same way. Nothing is guessed or rounded: each fold is an exact change of the same sum.',
        'The true product has at most `n` places. If one folded it, its values would come out, and these are the products of the values. Every fold can be undone, so unfolding these leads back to the true product and to no other row. The number 3 needs all 7,340,032 steps to come back to 1 by this prime, so its power with `7,340,032 / n` needs exactly `n`.',
      ],
      use: 'From some hundred places on. With more than a million places, or with another prime, one needs a prime that is one more than a multiple of a large power of two, or several of them.',
      views: { points: { type: 'graph', label: 'the points, powers of w' }, table: { type: 'grid', label: 'what is known: prices at first, then values' } },
      *steps({ rolls, drinks }) {
        const length = rolls.length + drinks.length - 1
        let n = 1
        while (n < length) n *= 2
        const half = n / 2, pad = (list) => fill(n, (i) => [sym(list[i] ?? 0), 0])
        const fold = (row, step) => { const out = Array(n); for (let i = 0; i < half; i++) { out[2 * i] = plus(row[i], row[i + half]); out[2 * i + 1] = times(minus(row[i], row[i + half]), turnOf(n, i - (i % step))) } return out }
        const unfold = (row, step) => { const out = Array(n); for (let i = 0; i < half; i++) { const b = times(row[2 * i + 1], turnOf(n, n - i + (i % step))); out[i] = plus(row[2 * i], b); out[i + half] = minus(row[2 * i], b) } return out }
        const every = (step, pick) => range(0, step).filter(pick).flatMap((r) => range(0, n / step).map((c) => [r, c])), folded = (step) => ({ now: every(step, (r) => r % 2 === 0), pair: every(step, (r) => r % 2 === 1) })
        const column = (c) => range(0, n).map((r) => [r, c])
        const halves = { now: range(0, half).map((c) => [0, c]), pair: range(half, n).map((c) => [0, c]) }
        const sides = { now: range(0, n).filter((e) => e % 2 === 0), pair: range(0, n).filter((e) => e % 2) }
        let a = pad(rolls), b = pad(drinks)
        yield { at: 'size', say: `The answer has ${length} ${length === 1 ? 'place' : 'places'}. ${n === length ? `That is a power of two, so take ${n} ${n === 1 ? 'point' : 'points'}` : `The next power of two is ${n}, so take ${n} points`}. Above are the rolls, below the drinks, filled up with zeros.`, vars: { n }, points: circle(n), table: both(a, b) }
        yield { at: 'points', say: n === 1 ? 'One point is enough for one place: 1.' : n === 2 ? 'The two points are 1 and −1.' : 'The points are the powers of a number w with w · w = −1. By this prime there is one: 2,306,278. In the picture it stays w.', vars: { n }, points: circle(n), table: both(a, b) }
        if (n > 1) yield { at: [], say: n === 2 ? 'First the rolls. At the point 1 the back half counts just like the front. At −1 it counts negative.' : 'First the rolls. x · x is 1 at the points 1 and −1, so there the back half counts just like the front. At w and −w it counts negative.', vars: { n }, points: circle(n, sides), table: sheet(a, 1, halves) }
        for (let step = 1; step < n; step *= 2) {
          a = fold(a, step)
          yield { at: 'fold', say: 2 * step < n ? 'Fold the row in the middle. The sums go into the upper row. The differences go into the lower one, and there the second place also gets the factor w.' : n === 2 ? 'Fold the row in the middle: the sum above, the difference below. These are the values of the rolls at 1 and −1.' : 'Fold both rows once more, sums above and differences below. Now each row is a single number, the value of the rolls at its point.', vars: { n }, points: circle(n, step === 1 ? sides : {}), table: sheet(a, 2 * step, folded(2 * step)) }
        }
        if (n > 1) {
          for (let step = 1; step < n; step *= 2) b = fold(b, step)
          yield { at: 'fold', say: 'The drinks are folded in the same way, down to one value for each point.', vars: { n }, points: circle(n), table: values(n, [a, b], { now: column(1) }) }
        }
        let row = a.map((x, i) => times(x, b[i]))
        yield { at: 'times', say: n === 1 ? 'Multiply the two values.' : `Multiply point by point. ${n} products are enough, and they are the values of the answer at the points.`, vars: { n }, points: circle(n, { good: range(0, n) }), table: values(n, [a, b, row], { good: column(2) }) }
        for (let step = half; step >= 1; step = Math.floor(step / 2)) {
          row = unfold(row, step)
          yield { at: 'unfold', say: step > 1 ? 'Now undo the folds, the last one first. Sum plus difference is twice the front half, sum minus difference twice the back half.' : n === 2 ? 'Undo the fold. Sum plus difference is twice the front half, sum minus difference twice the back half.' : 'Undo the first fold as well. Everything is one row again.', vars: { n }, points: circle(n), table: sheet(row, step, step === 1 ? halves : folded(step)) }
        }
        const share = power(n, P - 2), ways = row.slice(0, length).map(([x]) => (((x + P) % P) * share) % P)
        yield { at: ['share', 'end'], say: n === 1 ? `The answer is ${ways[0]}.` : `${n === 2 ? 'One fold was undone, and it' : 'Two folds were undone, and each'} doubled the numbers. Divide by ${n} and return the first ${length} ${length === 1 ? 'place' : 'places'}.`, vars: { n }, points: circle(n), table: sheet(fill(n, (i) => [ways[i] ?? 0, 0]), 1, { good: range(0, length).map((c) => [0, c]) }) }
        return ways
      },
      code: {
        python: `
P = 7340033

def fold(row, powers):
    n, half, step = len(row), len(row) // 2, 1
    while step < n:
        front, back = row[:half], row[half:]
        turn = [w for w in powers[:half:step] for _ in range(step)]
        row = [0] * n
        row[::2] = [(a + b) % P for a, b in zip(front, back)]                 #@ fold
        row[1::2] = [(a - b) * w % P for a, b, w in zip(front, back, turn)]   #@ fold
        step *= 2
    return row

def unfold(row, inverses):
    n, half, step = len(row), len(row) // 2, len(row) // 2
    while step >= 1:
        turn = [w for w in inverses[:half:step] for _ in range(step)]
        front = row[::2]
        back = [b * w % P for b, w in zip(row[1::2], turn)]
        row = [0] * n
        row[:half] = [(a + b) % P for a, b in zip(front, back)]               #@ unfold
        row[half:] = [(a - b) % P for a, b in zip(front, back)]               #@ unfold
        step //= 2
    return row

def ways_for_each_price(rolls, drinks):
    length, n = len(rolls) + len(drinks) - 1, 1              #@ size
    while n < length:
        n *= 2                                               #@ size
    w = pow(3, (P - 1) // n, P)                              #@ points
    powers = [1] * n                                         #@ points
    for i in range(1, n):
        powers[i] = powers[i - 1] * w % P                    #@ points
    inverses = powers[:1] + powers[:0:-1]
    a = fold(rolls + [0] * (n - len(rolls)), powers)
    b = fold(drinks + [0] * (n - len(drinks)), powers)
    row = [x * y % P for x, y in zip(a, b)]                  #@ times
    row = unfold(row, inverses)
    share = pow(n, P - 2, P)                                 #@ share
    return [x * share % P for x in row[:length]]             #@ end
`,
        js: `
const P = 7340033;

function power(base, exponent) {
  let result = 1;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * base % P;
    base = base * base % P;
  }
  return result;
}

function fold(row, powers) {
  const n = row.length, half = n / 2;
  for (let step = 1; step < n; step *= 2) {
    const next = new Array(n);
    for (let i = 0; i < half; i++) {
      const a = row[i], b = row[i + half];
      next[2 * i] = (a + b) % P;                             //@ fold
      next[2 * i + 1] = (a - b + P) * powers[i - i % step] % P;   //@ fold
    }
    row = next;
  }
  return row;
}

function unfold(row, inverses) {
  const n = row.length, half = n / 2;
  for (let step = half; step >= 1; step /= 2) {
    const next = new Array(n);
    for (let i = 0; i < half; i++) {
      const a = row[2 * i], b = row[2 * i + 1] * inverses[i - i % step] % P;
      next[i] = (a + b) % P;                                 //@ unfold
      next[i + half] = (a - b + P) % P;                      //@ unfold
    }
    row = next;
  }
  return row;
}

function padded(list, n) {
  const row = new Array(n).fill(0);
  for (let i = 0; i < list.length; i++) row[i] = list[i];
  return row;
}

function waysForEachPrice(rolls, drinks) {
  const length = rolls.length + drinks.length - 1;           //@ size
  let n = 1;                                                 //@ size
  while (n < length) n *= 2;                                 //@ size
  const w = power(3, (P - 1) / n);                           //@ points
  const powers = new Array(n).fill(1), inverses = new Array(n).fill(1);   //@ points
  for (let i = 1; i < n; i++) powers[i] = powers[i - 1] * w % P;          //@ points
  for (let i = 1; i < n; i++) inverses[i] = powers[n - i];
  const a = fold(padded(rolls, n), powers);
  const b = fold(padded(drinks, n), powers);
  let row = a.map((x, i) => x * b[i] % P);                   //@ times
  row = unfold(row, inverses);
  const share = power(n, P - 2);                             //@ share
  return row.slice(0, length).map((x) => x * share % P);     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static final int P = 7340033;

  static long power(long base, int exponent) {
    long result = 1;
    for (int e = exponent; e > 0; e /= 2) {
      if (e % 2 == 1) result = result * base % P;
      base = base * base % P;
    }
    return result;
  }

  static long[] fold(long[] row, long[] powers) {
    int n = row.length, half = n / 2;
    for (int step = 1; step < n; step *= 2) {
      long[] next = new long[n];
      for (int i = 0; i < half; i++) {
        long a = row[i], b = row[i + half];
        next[2 * i] = (a + b) % P;                           //@ fold
        next[2 * i + 1] = (a - b + P) * powers[i - i % step] % P;   //@ fold
      }
      row = next;
    }
    return row;
  }

  static long[] unfold(long[] row, long[] inverses) {
    int n = row.length, half = n / 2;
    for (int step = half; step >= 1; step /= 2) {
      long[] next = new long[n];
      for (int i = 0; i < half; i++) {
        long a = row[2 * i], b = row[2 * i + 1] * inverses[i - i % step] % P;
        next[i] = (a + b) % P;                               //@ unfold
        next[i + half] = (a - b + P) % P;                    //@ unfold
      }
      row = next;
    }
    return row;
  }

  static long[] padded(int[] list, int n) {
    long[] row = new long[n];
    for (int i = 0; i < list.length; i++) row[i] = list[i];
    return row;
  }

  static int[] waysForEachPrice(int[] rolls, int[] drinks) {
    int length = rolls.length + drinks.length - 1, n = 1;    //@ size
    while (n < length) n *= 2;                               //@ size
    long w = power(3, (P - 1) / n);                          //@ points
    long[] powers = new long[n], inverses = new long[n];     //@ points
    Arrays.fill(powers, 1);
    Arrays.fill(inverses, 1);
    for (int i = 1; i < n; i++) powers[i] = powers[i - 1] * w % P;   //@ points
    for (int i = 1; i < n; i++) inverses[i] = powers[n - i];
    long[] row = fold(padded(rolls, n), powers);
    long[] b = fold(padded(drinks, n), powers);
    for (int i = 0; i < n; i++) row[i] = row[i] * b[i] % P;  //@ times
    row = unfold(row, inverses);
    long share = power(n, P - 2);                            //@ share
    int[] ways = new int[length];                            //@ end
    for (int i = 0; i < length; i++) ways[i] = (int) (row[i] * share % P);   //@ end
    return ways;                                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 7340033;

long long power(long long base, int exponent) {
  long long result = 1;
  for (int e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * base % P;
    base = base * base % P;
  }
  return result;
}

vector<long long> fold(vector<long long> row, const vector<long long>& powers) {
  int n = row.size(), half = n / 2;
  vector<long long> next(n);
  for (int step = 1; step < n; step *= 2) {
    for (int i = 0; i < half; i++) {
      long long a = row[i], b = row[i + half];
      next[2 * i] = (a + b) % P;                             //@ fold
      next[2 * i + 1] = (a - b + P) * powers[i - i % step] % P;   //@ fold
    }
    row.swap(next);
  }
  return row;
}

vector<long long> unfold(vector<long long> row, const vector<long long>& inverses) {
  int n = row.size(), half = n / 2;
  vector<long long> next(n);
  for (int step = half; step >= 1; step /= 2) {
    for (int i = 0; i < half; i++) {
      long long a = row[2 * i], b = row[2 * i + 1] * inverses[i - i % step] % P;
      next[i] = (a + b) % P;                                 //@ unfold
      next[i + half] = (a - b + P) % P;                      //@ unfold
    }
    row.swap(next);
  }
  return row;
}

vector<int> waysForEachPrice(const vector<int>& rolls, const vector<int>& drinks) {
  int length = rolls.size() + drinks.size() - 1, n = 1;      //@ size
  while (n < length) n *= 2;                                 //@ size
  long long w = power(3, (P - 1) / n);                       //@ points
  vector<long long> powers(n, 1), inverses(n, 1);            //@ points
  for (int i = 1; i < n; i++) powers[i] = powers[i - 1] * w % P;   //@ points
  for (int i = 1; i < n; i++) inverses[i] = powers[n - i];
  vector<long long> a(rolls.begin(), rolls.end()), b(drinks.begin(), drinks.end());
  a.resize(n);
  b.resize(n);
  vector<long long> row = fold(a, powers);
  b = fold(b, powers);
  for (int i = 0; i < n; i++) row[i] = row[i] * b[i] % P;    //@ times
  row = unfold(row, inverses);
  long long share = power(n, P - 2);                         //@ share
  vector<int> ways(length);                                  //@ end
  for (int i = 0; i < length; i++) ways[i] = row[i] * share % P;   //@ end
  return ways;                                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Multiplies place by place',
      js: `
function waysForEachPrice(rolls, drinks) {
  const ways = new Array(rolls.length + drinks.length - 1).fill(0);
  for (let i = 0; i < Math.min(rolls.length, drinks.length); i++) {
    ways[i] = rolls[i] * drinks[i] % 7340033;
  }
  return ways;
}
`,
    },
    { name: 'Makes the circle as long as one list', js: quick({ size: 'Math.max(rolls.length, drinks.length)' }) },
    { name: 'Measures only the first list', js: quick({ size: '2 * rolls.length' }) },
    { name: 'Forgets to divide by the number of points', js: quick({ share: 'x' }) },
    { name: 'Cuts off the zeros at the end', js: quick({ end: 'while (ways.length > 0 && ways[ways.length - 1] === 0) ways.pop();\n  ' }) },
    { name: 'Leaves remainders below 0', js: quick({ gap: '(a - b)', last: '(a - b) % P' }) },
    {
      name: 'Works with sines and cosines',
      js: `
function waysForEachPrice(rolls, drinks) {
  const length = rolls.length + drinks.length - 1;
  let n = 1;
  while (n < length) n *= 2;
  const half = n / 2;
  const walk = (re, im, sign) => {
    for (let step = 1; step < n; step *= 2) {
      const nextRe = new Float64Array(n), nextIm = new Float64Array(n);
      for (let i = 0; i < half; i++) {
        const angle = sign * 2 * Math.PI * (i - i % step) / n, c = Math.cos(angle), s = Math.sin(angle);
        const x = re[i] - re[i + half], y = im[i] - im[i + half];
        // Written like this the result is in order at the end
        const at = 2 * (i - i % step) + i % step;
        nextRe[at] = re[i] + re[i + half];
        nextIm[at] = im[i] + im[i + half];
        nextRe[at + step] = x * c - y * s;
        nextIm[at + step] = x * s + y * c;
      }
      re = nextRe;
      im = nextIm;
    }
    return [re, im];
  };
  const padded = (list) => Float64Array.from({ length: n }, (_, i) => list[i] ?? 0);
  const [a, b] = walk(padded(rolls), new Float64Array(n), 1);
  const [c, d] = walk(padded(drinks), new Float64Array(n), 1);
  const [re] = walk(a.map((x, i) => x * c[i] - b[i] * d[i]), a.map((x, i) => x * d[i] + b[i] * c[i]), -1);
  return Array.from(re.slice(0, length), (x) => Math.round(x / n) % 7340033);
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying what stands above each other', text: 'That gives the value of neither. Roll and drink may have different prices, and only their sum decides the place. Place by place is right for the values at the points, not for the coefficients.', wrong: 'Multiplies place by place', shows: { rolls: [1, 2], drinks: [5, 1] } },
    { title: 'Too few points', text: 'The points lie on a circle. If the answer has more places than there are points, the end runs on into the beginning, because there `x` to the power of `n` is 1 again. Count the places of the product, not those of the longer list.', wrong: 'Makes the circle as long as one list', shows: { rolls: [2, 3], drinks: [4, 1] } },
    { title: 'Leaving out the last division', text: 'Every fold that is undone makes the numbers twice as large. With `n` points they are `n` times too large at the end. Dividing means multiplying by the inverse of `n`.', wrong: 'Forgets to divide by the number of points', shows: { rolls: [1, 6], drinks: [2] } },
    { title: 'Differences below 0', text: 'In Java, C++ and JavaScript the remainder of a negative number is negative. Add the prime before you take it, or the answer contains numbers such as −4.', wrong: 'Leaves remainders below 0', shows: { rolls: [1, 5, 2], drinks: [3, 1] } },
    { title: 'Trusting decimals', text: 'With points on the real circle, sines and cosines, the same folds work too. But sums with 17 and more digits do not fit into a double, and rounding hits the wrong whole number. One has to split the numbers, or stay with remainders.' },
  ],
  questions: [
    { q: 'What is the difference between FFT and NTT?', a: 'The folds are the same. The fast Fourier transform takes points on the circle of complex numbers and works with decimals. The number theoretic transform takes powers of a number that returns to 1 by a prime, and works with whole numbers, so nothing is rounded.' },
    { q: 'Why this prime and not any other?', a: 'The number of points has to divide p - 1, otherwise no number comes back after exactly so many steps. 7,340,032 is 7 · 2²⁰, so up to 1,048,576 points are possible. 998,244,353 is another prime of this kind, with products that are too long for a plain number in JavaScript.' },
    { q: 'How do I get the exact counts when they are larger than the prime?', a: 'Do the whole thing with two or three such primes and put the remainders together, as for a number that is known by its remainders. With two primes near a billion that is enough for results up to about 10¹⁸.' },
    { q: 'Why is the order of the values so strange?', a: 'After the folds the points stand in the order 1, −1, w, −w for four, and in general with the bits of the exponent read backwards. That does no harm. Both rows are in the same order, so the right values meet, and the way back expects exactly this order.' },
    { q: 'What else is a product of polynomials?', a: 'Everything where two counts are combined by the sum of their places: chances of the sum of two dice, a picture that is blurred, long numbers whose digits are coefficients, or a word that is searched in a text with a few letters wrong.' },
  ],
  related: ['find-the-exponent', 'number-from-its-remainders', 'inverse-for-dividing-with-remainders'],
}
