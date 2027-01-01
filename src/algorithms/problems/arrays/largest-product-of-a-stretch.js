const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 1000000000

// Between two zeros the product of all numbers is the largest in size
const tooLarge = (list) => {
  let p = 1
  return list.some((x) => { p = x ? Math.abs(p * x) : 1; return p > MOST })
}

export default {
  rank: 182,
  title: 'Largest product of a stretch',
  also: ['maximum product subarray', 'largest contiguous product'],
  level: 'medium',
  sections: ['dp-sequences'],
  tags: ['dynamic programming', 'prefix sums'],
  topics: ['arrays'],
  about: 'Find the run of neighbouring numbers with the largest product, with negative numbers and zeros in between.',

  task: [
    'Machines stand in a row along a belt. Each one multiplies the number that comes past by its own factor, a whole number that can be negative or 0. You put a 1 on the belt and switch on one or more machines that stand next to each other. All others let the number pass.',
    'You get the factors as a list `factors`. Return the largest number that can come out at the end. No choice of machines gives more than one billion, or less than minus one billion.',
  ],
  call: {
    name: 'bestProduct',
    takes: { factors: { type: 'int[]', label: 'Factors', min: -10, max: 10, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
    valid: ({ factors }) => (tooLarge(factors) ? 'Factors: some neighbours multiply to more than 1,000,000,000.' : undefined),
  },
  examples: [
    { in: { factors: [2, -3, 4, -2, -5, 0, 3] }, out: 48, why: '2 · −3 · 4 · −2 = 48. With the −5 it would become −240, and the 0 behind it would make everything 0.' },
    { in: { factors: [-4, 0, -2] }, out: 0, why: 'The two negative factors are no neighbours. With the 0 in between the product is 0, and that beats −4 and −2.' },
    { in: { factors: [-6] }, out: -6, why: 'At least one machine has to be switched on, and there is only this one.' },
    { in: { factors: [-2, 3, 4] }, out: 12, why: 'The −2 has no second negative factor to go with it, so it is left out.' },
  ],
  limits: [
    { is: '1 to 100,000 factors', so: 'Multiplying on from every start would take about 5 billion multiplications.' },
    { is: 'Each factor between -10 and 10' },
    { is: 'Every product between minus and plus one billion', so: '32 bits are enough, also for products on the way that turn out to be useless.', met: ({ factors }) => factors.length === 9 && factors.every((x) => x === 10) },
  ],
  hints: [
    'With sums, a total below 0 is of no use for what comes next. Is that true for a product below 0 as well?',
    'Look at the stretches that end at one fixed place. A new negative factor turns their products around: which of them becomes the largest?',
    'So the largest product alone is not enough to carry along. Which second value do you need, and what does a 0 do to both?',
  ],
  asks: {
    views: { factors: { type: 'row', label: 'factors of the machines' } },
    *steps({ factors }) {
      const draw = (say, tone = {}, span) => ({ say, factors: { cells: factors, tone, span: span ? { on: span } : {} } })
      yield draw('Seven machines stand along the belt. A 1 comes in from the left.')
      yield draw('Machines 0 to 2 switched on: 1 · 2 · −3 · 4 = −24. That is far below 0.', { now: [0, 1, 2] }, [0, 2])
      yield draw('Only neighbours can be switched on together. 4, −5 and 3 are no stretch, there are gaps between them.', { bad: [2, 4, 6] })
      yield draw('A 0 makes every product 0, no matter what else is switched on.', { bad: [5] }, [2, 6])
      yield draw('Machines 0 to 3 make 48. The second negative factor turns −24 around, and nothing gives more.', { good: [0, 1, 2, 3] }, [0, 3])
      yield draw('Asked for is only the product, 48.', { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'Two negative factors', in: { factors: [-3, -7] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Only zeros', in: { factors: [0, 0] }, breaks: 'Code that begins with 1 as the best product.', catches: ['Begins with 1 as the best product'] },
    { name: 'Two losses with a zero between them', in: { factors: [-1, 0, -1] }, breaks: 'Code that begins with 1 as the best product.', catches: ['Begins with 1 as the best product'] },
    { name: 'All negative, an odd number of them', in: { factors: [-2, -5, -3] }, breaks: 'Code that multiplies through from the left end only.', catches: ['Carries only the largest product, as with sums', 'Works out the smallest with the largest that is already new', 'Multiplies through from the left end only'] },
    { name: 'The first negative factor has to go', in: { factors: [-2, 3, -4, -5] }, breaks: 'Code that carries only the largest product, as with sums.', catches: ['Carries only the largest product, as with sums', 'Works out the smallest with the largest that is already new', 'Multiplies through from the left end only'] },
    { name: 'The best lies behind a zero', in: { factors: [1, 0, 5, 3, -2] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'The best lies before a zero', in: { factors: [-2, 3, 4, 0, 1] }, breaks: 'Code that multiplies through from the left end only.', catches: ['Multiplies through from the left end only'] },
    { name: 'Ones and minus ones', in: { factors: [1, -1, -1, -1, 1] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Largest product', in: { factors: Array(9).fill(10) }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Smallest factors', in: { factors: Array(9).fill(-10) }, breaks: 'Code that works out the smallest with the largest that is already new.', catches: ['Carries only the largest product, as with sums', 'Works out the smallest with the largest that is already new'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Multiply on from every start” runs out of time here.', catches: ['every-start', 'Carries only the largest product, as with sums', 'Works out the smallest with the largest that is already new'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Multiply on from every start” runs out of time here.', catches: ['every-start'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n <= 8) return { factors: r.list(n, () => (r.chance(0.12) ? 0 : r.pick([-3, -2, -1, 1, 2, 3]))) }
    let p = 1
    return { factors: r.list(n, () => {
      let x = r.chance(0.02) ? 0 : r.chance(0.3) ? r.int(-10, 10) : r.pick([1, -1])
      if (Math.abs(p * x) > MOST) x = r.pick([1, -1])
      p = x ? Math.abs(p * x) : 1
      return x
    }) }
  },
  worst: (n) => ({ factors: Array.from({ length: n }, (_, i) => (i < 9 ? 7 : i % 3 ? 1 : -1)) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Multiply on from every start',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each start the product takes in one factor per step. That is one multiplication for each of the n · (n + 1) / 2 stretches.',
      idea: [
        'Choose a first machine and switch on one more to its right in each step. The product so far is multiplied by the new factor and compared with the best.',
        'Do this with every machine as the first one.',
      ],
      right: 'Each stretch has a first and a last machine. The outer loop goes through all first ones, the inner loop through all last ones from there on. So every stretch is looked at, and its product is the product of the shorter stretch before times one factor.',
      use: 'For lists of up to a few thousand numbers, and to check the quick ways.',
      views: { factors: { type: 'row', label: 'factors' } },
      *steps({ factors }) {
        const n = factors.length
        let best = factors[0]
        yield { at: 'begin', say: `Take the first factor alone as the best for now: ${best}.`, vars: { best }, factors: { cells: factors, tone: { now: [0] } } }
        for (let first = 0; first < n; first++) {
          let product = 1
          for (let last = first; last < n; last++) {
            const old = product
            product = product * factors[last] + 0
            const more = product > best
            if (more) best = product
            yield { at: [...(last === first ? ['first'] : []), 'times', ...(more ? ['best'] : [])], say: `${last === first ? `Start at machine ${first}: ${product}` : `Switch on machine ${last}: ${old} · ${factors[last]} = ${product}`}${more ? ', the largest so far.' : `. The best stays ${best}.`}`, vars: { first, last, product, best }, factors: { cells: factors, at: { first, last }, span: { on: [first, last] }, tone: { gone: range(0, first), ...(more ? { good: range(first, last + 1) } : { now: [last] }) } } }
          }
        }
        yield { at: 'end', say: `No stretch is left. The largest product was ${best}.`, vars: { best }, factors: { cells: factors } }
        return best
      },
      code: {
        python: `
def best_product(factors):
    best = factors[0]                         #@ begin
    for first in range(len(factors)):         #@ first
        product = 1                           #@ first
        for last in range(first, len(factors)):
            product *= factors[last]          #@ times
            if product > best:                #@ times
                best = product                #@ best
    return best                               #@ end
`,
        js: `
function bestProduct(factors) {
  let best = factors[0];                                    //@ begin
  for (let first = 0; first < factors.length; first++) {    //@ first
    let product = 1;                                        //@ first
    for (let last = first; last < factors.length; last++) {
      product *= factors[last];                             //@ times
      if (product > best) best = product;                   //@ times best
    }
  }
  return best;                                              //@ end
}
`,
        java: `
class Solution {
  static int bestProduct(int[] factors) {
    int best = factors[0];                                    //@ begin
    for (int first = 0; first < factors.length; first++) {    //@ first
      int product = 1;                                        //@ first
      for (int last = first; last < factors.length; last++) {
        product *= factors[last];                             //@ times
        if (product > best) best = product;                   //@ times best
      }
    }
    return best;                                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestProduct(const vector<int>& factors) {
  int n = factors.size(), best = factors[0];    //@ begin
  for (int first = 0; first < n; first++) {     //@ first
    int product = 1;                            //@ first
    for (int last = first; last < n; last++) {
      product *= factors[last];                 //@ times
      if (product > best) best = product;       //@ times best
    }
  }
  return best;                                  //@ end
}
`,
      },
    },
    {
      id: 'from-both-ends',
      name: 'Multiply through from both ends',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two running products, each of which takes in every factor once.',
      idea: [
        'Cut the list at its zeros in your mind and look at one part without a zero. All its factors are whole numbers, so taking more of them never makes the product smaller in size. Only its sign can be wrong.',
        'If the sign is wrong, there is one negative factor too many. It costs least to give up either the first negative factor with everything before it, or the last one with everything after it. What remains touches one end of the part.',
        'So it is enough to multiply through once from the left and once from the right, and to start again with 1 after every zero.',
      ],
      right: 'Take the part between two zeros. If its whole product is above 0, nothing beats it, and both walks meet it. If it is below 0, a stretch with a product above 0 leaves out a negative factor and lies on one side of it. It gets largest when it reaches from there to the end of the part, and those products are exactly what the two walks pass through. The zeros themselves are compared as well.',
      use: 'For whole numbers only. With factors such as 0.5 a longer stretch can be smaller, and the reasoning breaks down.',
      views: { factors: { type: 'row', label: 'factors' }, products: { type: 'map', label: 'running products' } },
      *steps({ factors }) {
        const n = factors.length
        let best = factors[0], fromLeft = 1, fromRight = 1, startL = 0, startR = n - 1
        yield { at: 'begin', say: `If all factors together are negative, one end has to be cut off. That can be the right or the left one, so walk from both. The best starts with ${best}.`, vars: { best }, factors: { cells: factors, at: { left: 0, right: n - 1 } }, products: { pairs: [['from left', 1], ['from right', 1]] } }
        for (let i = 0; i < n; i++) {
          const j = n - 1 - i, oldL = fromLeft || 1, oldR = fromRight || 1
          if (!fromLeft) startL = i
          if (!fromRight) startR = j
          fromLeft = oldL * factors[i] + 0
          const moreL = fromLeft > best
          if (moreL) best = fromLeft
          const pairs = () => [['from left', fromLeft], ['from right', fromRight]]
          yield { at: 'left', say: `From the left${startL === i && i ? ', new start after the 0' : ''}: ${oldL} · ${factors[i]} = ${fromLeft}${moreL ? ', the largest so far.' : `. The best stays ${best}.`}`, vars: { i, fromLeft, best }, factors: { cells: factors, at: { left: i }, span: { left: [startL, i] }, tone: moreL ? { good: range(startL, i + 1) } : { now: [i] } }, products: { pairs: pairs(), tone: { now: ['from left'] } } }
          fromRight = oldR * factors[j] + 0
          const moreR = fromRight > best
          if (moreR) best = fromRight
          yield { at: 'right', say: `From the right${startR === j && i ? ', new start after the 0' : ''}: ${oldR} · ${factors[j]} = ${fromRight}${moreR ? ', the largest so far.' : `. The best stays ${best}.`}`, vars: { j, fromRight, best }, factors: { cells: factors, at: { right: j }, span: { right: [j, startR] }, tone: moreR ? { good: range(j, startR + 1) } : { now: [j] } }, products: { pairs: pairs(), tone: { now: ['from right'] } } }
        }
        yield { at: 'end', say: `Both walks have gone through. The largest product on the way was ${best}.`, vars: { best }, factors: { cells: factors }, products: { pairs: [['from left', fromLeft], ['from right', fromRight]] } }
        return best
      },
      code: {
        python: `
def best_product(factors):
    best = factors[0]                                    #@ begin
    from_left = from_right = 1                           #@ begin
    for i in range(len(factors)):
        from_left = (from_left or 1) * factors[i]        #@ left
        best = max(best, from_left)                      #@ left
        from_right = (from_right or 1) * factors[-1 - i] #@ right
        best = max(best, from_right)                     #@ right
    return best                                          #@ end
`,
        js: `
function bestProduct(factors) {
  const n = factors.length;
  let best = factors[0], fromLeft = 1, fromRight = 1;     //@ begin
  for (let i = 0; i < n; i++) {
    fromLeft = (fromLeft || 1) * factors[i];              //@ left
    if (fromLeft > best) best = fromLeft;                 //@ left
    fromRight = (fromRight || 1) * factors[n - 1 - i];    //@ right
    if (fromRight > best) best = fromRight;               //@ right
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int bestProduct(int[] factors) {
    int n = factors.length;
    int best = factors[0], fromLeft = 1, fromRight = 1;                      //@ begin
    for (int i = 0; i < n; i++) {
      fromLeft = (fromLeft == 0 ? 1 : fromLeft) * factors[i];                //@ left
      best = Math.max(best, fromLeft);                                       //@ left
      fromRight = (fromRight == 0 ? 1 : fromRight) * factors[n - 1 - i];     //@ right
      best = Math.max(best, fromRight);                                      //@ right
    }
    return best;                                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestProduct(const vector<int>& factors) {
  int n = factors.size();
  int best = factors[0], fromLeft = 1, fromRight = 1;                    //@ begin
  for (int i = 0; i < n; i++) {
    fromLeft = (fromLeft == 0 ? 1 : fromLeft) * factors[i];              //@ left
    best = max(best, fromLeft);                                          //@ left
    fromRight = (fromRight == 0 ? 1 : fromRight) * factors[n - 1 - i];   //@ right
    best = max(best, fromRight);                                         //@ right
  }
  return best;                                                           //@ end
}
`,
      },
    },
    {
      id: 'largest-and-smallest',
      name: 'Carry the largest and the smallest product',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with two multiplications and a few comparisons per factor. Three numbers are kept.',
      idea: [
        'Go through the list once and ask at each place: which products can a stretch have that ends exactly here? Every one of them is either the new factor alone, or a product that ended one place before, times the new factor.',
        'A factor above 0 keeps the order of those products, a negative one turns it upside down. Then the smallest product, far below 0, becomes the largest. So carry both along: the largest and the smallest product that end here.',
        'A 0 makes both 0. After it a factor above 0 is the largest on its own, and one below 0 the smallest, so the new start happens by itself.',
      ],
      right: 'All products that ended one place before lie between the smallest and the largest. Times one fixed factor, the two ends of this range stay its ends, at most they swap sides. So the new largest and the new smallest are among three candidates: the factor alone, and the factor times each of the two ends. Every stretch ends somewhere, so the best one was compared.',
      use: 'The usual choice. It also works with fractions and on numbers that come in one by one.',
      views: { factors: { type: 'row', label: 'factors' }, high: { type: 'row', label: 'largest product that ends here', index: false }, low: { type: 'row', label: 'smallest product that ends here', index: false } },
      *steps({ factors }) {
        const n = factors.length, highs = Array(n).fill(''), lows = Array(n).fill('')
        let high = factors[0], low = factors[0], best = factors[0]
        highs[0] = high
        lows[0] = low
        yield { at: 'begin', say: `Keep the largest and the smallest product that end here. A negative factor can turn the smallest into the largest. At machine 0 both are ${high}.`, vars: { high, low, best }, factors: { cells: factors, at: { i: 0 }, tone: { good: [0] } }, high: { cells: highs, tone: { good: [0] } }, low: { cells: lows, tone: { now: [0] } } }
        for (let i = 1; i < n; i++) {
          const x = factors[i], a = high * x + 0, b = low * x + 0
          high = Math.max(x, a, b)
          low = Math.min(x, a, b)
          highs[i] = high
          lows[i] = low
          const more = high > best
          if (more) best = high
          const made = high === x ? `${x} alone` : high === a ? 'the largest before it' : 'the smallest before it'
          yield { at: ['three', 'note'], say: `${x} alone${a === b ? '' : `, ${highs[i - 1]} · ${x} = ${a}`}, or ${lows[i - 1]} · ${x} = ${b}. Largest ${high}, from ${made}; smallest ${low}.${more ? ' That is a new best.' : ''}`, vars: { x, high, low, best }, factors: { cells: factors, at: { i }, tone: { kept: range(0, i), now: [i] } }, high: { cells: highs, tone: { pair: [i - 1], ...(more ? { good: [i] } : { now: [i] }) } }, low: { cells: lows, tone: { pair: [i - 1], now: [i] } } }
        }
        const top = highs.indexOf(best)
        yield { at: 'end', say: `The largest product of all ended at machine ${top}: ${best}.`, vars: { best }, factors: { cells: factors, at: { i: top } }, high: { cells: highs, tone: { good: [top] } }, low: { cells: lows } }
        return best
      },
      code: {
        python: `
def best_product(factors):
    high = low = best = factors[0]                    #@ begin
    for i in range(1, len(factors)):
        x = factors[i]
        high, low = (max(x, high * x, low * x),       #@ three
                     min(x, high * x, low * x))       #@ three
        best = max(best, high)                        #@ note
    return best                                       #@ end
`,
        js: `
function bestProduct(factors) {
  let high = factors[0], low = factors[0], best = factors[0];    //@ begin
  for (let i = 1; i < factors.length; i++) {
    const x = factors[i], a = high * x, b = low * x;
    high = Math.max(x, a, b);                                    //@ three
    low = Math.min(x, a, b);                                     //@ three
    best = Math.max(best, high);                                 //@ note
  }
  return best;                                                   //@ end
}
`,
        java: `
class Solution {
  static int bestProduct(int[] factors) {
    int high = factors[0], low = factors[0], best = factors[0];    //@ begin
    for (int i = 1; i < factors.length; i++) {
      int x = factors[i], a = high * x, b = low * x;
      high = Math.max(x, Math.max(a, b));                          //@ three
      low = Math.min(x, Math.min(a, b));                           //@ three
      best = Math.max(best, high);                                 //@ note
    }
    return best;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestProduct(const vector<int>& factors) {
  int high = factors[0], low = factors[0], best = factors[0];    //@ begin
  for (int i = 1; i < (int)factors.size(); i++) {
    int x = factors[i], a = high * x, b = low * x;
    high = max({x, a, b});                                       //@ three
    low = min({x, a, b});                                        //@ three
    best = max(best, high);                                      //@ note
  }
  return best;                                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Carries only the largest product, as with sums',
      js: `
function bestProduct(factors) {
  let here = factors[0], best = factors[0];
  for (let i = 1; i < factors.length; i++) {
    here = Math.max(factors[i], here * factors[i]);
    best = Math.max(best, here);
  }
  return best;
}
`,
    },
    {
      name: 'Works out the smallest with the largest that is already new',
      js: `
function bestProduct(factors) {
  let high = factors[0], low = factors[0], best = factors[0];
  for (let i = 1; i < factors.length; i++) {
    const x = factors[i];
    high = Math.max(x, high * x, low * x);
    low = Math.min(x, high * x, low * x);
    best = Math.max(best, high);
  }
  return best;
}
`,
    },
    {
      name: 'Begins with 1 as the best product',
      js: `
function bestProduct(factors) {
  let high = 1, low = 1, best = 1;
  for (const x of factors) {
    const a = high * x, b = low * x;
    high = Math.max(x, a, b);
    low = Math.min(x, a, b);
    best = Math.max(best, high);
  }
  return best;
}
`,
    },
    {
      name: 'Multiplies through from the left end only',
      js: `
function bestProduct(factors) {
  let product = 1, best = factors[0];
  for (const x of factors) {
    product = (product || 1) * x;
    best = Math.max(best, product);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Doing it as with sums', text: 'A negative total can be dropped, a negative product cannot. After 2 · −3 the −6 looks useless, but the next negative factor makes the largest product of it.', wrong: 'Carries only the largest product, as with sums', shows: { factors: [-3, 1, -7] } },
    { title: 'Overwriting the largest too early', text: 'Both new values need both old ones. Work out the two products first, or keep a copy of the old largest one.', wrong: 'Works out the smallest with the largest that is already new', shows: { factors: [2, -3, 4, -2, -5, 0, 3] } },
    { title: 'Starting the best with 1', text: 'A 1 looks harmless when multiplying, but it may be no product of any stretch. With a single −6 the answer has to be −6.', wrong: 'Begins with 1 as the best product', shows: { factors: [-6] } },
    { title: 'Going through from one side only', text: 'From the left, the −2 at the very beginning is in every product. Only the walk from the right finds stretches that leave it out.', wrong: 'Multiplies through from the left end only', shows: { factors: [-2, 3, 4] } },
  ],
  questions: [
    { q: 'Why does the method for the largest sum not carry over?', a: 'There a stretch with a smaller sum can never overtake a better one, because both get the same number added. With products a negative factor reverses the order, so the worst can become the best in one step. That is why both have to be kept.' },
    { q: 'What if the factors can be fractions such as 0.5?', a: 'The way with the largest and the smallest product works without a change. The two walks from the ends do not: in 0.1, 5, 0.1 the 5 alone is the best, but no walk ever has more than 0.5.' },
    { q: 'How do I find which machines to switch on?', a: 'Keep the first place of the stretch together with each of the two products. When a factor starts anew, the place is its own. When largest and smallest swap, their first places swap too.' },
    { q: 'Can I turn the product into a sum with logarithms?', a: 'Only for the size. The logarithm of a product is the sum of the logarithms, but signs and zeros need extra care, and rounding can make two different products look equal. Whole numbers are safer.' },
    { q: 'What if the products get too large for 32 bits?', a: 'Take 64 bits as long as they fit, or numbers of any length. Python does that by itself. The method stays the same, but multiplying long numbers takes more than one step.' },
  ],
}
