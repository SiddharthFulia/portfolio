const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const pairs = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const signed = (n) => (n > 0 ? `+${n}` : `${n}`)
const two = (m) => (m * (m - 1)) / 2
const primesOf = (x) => { const out = []; for (let p = 2; p * p <= x; p++) if (x % p === 0) { out.push(p); while (x % p === 0) x /= p } return x > 1 ? [...out, x] : out }
// All products of different primes of x, each with its sign
const productsOf = (x) => primesOf(x).reduce((all, p) => [...all, ...all.map(([m, s]) => [m * p, -s])], [[1, 1]])
const signOf = (d) => { const p = primesOf(d); return p.some((q) => d % (q * q) === 0) ? 0 : p.length % 2 ? -1 : 1 }

const COLS = 9 // factors that are drawn at a time

// Every two gears once: the cell of row i and column j, only above the diagonal
const matrix = (teeth, cell, tone) => ({ rows: teeth.map((_, i) => teeth.map((_, j) => (j > i ? cell(i, j) : ''))), top: teeth.map(String), left: teeth.map(String), tone: { gone: teeth.flatMap((_, i) => range(0, i + 1).map((j) => [i, j])), ...tone } })

export default {
  rank: 606,
  title: 'Pairs without a common factor',
  known: ['Möbius function', 'Möbius inversion'],
  also: ['coprime pairs', 'mobius function', 'count relatively prime pairs', 'gcd equal to 1'],
  level: 'hard',
  sections: ['numbers'],
  tags: ['maths', 'primes', 'counting'],
  topics: ['sieve'],
  about: 'In a list of up to 100,000 numbers, count every two that have no factor above 1 in common, without trying all pairs.',

  task: [
    'A box is full of gears, and `teeth[i]` says how many teeth gear `i` has. When a gear with 4 teeth drives one with 6, each tooth always meets the same half of the other teeth, because both numbers can be divided by 2. These teeth wear down first.',
    'With 4 and 9 teeth it is different. They have no factor above 1 in common, and so every tooth meets every other one in turn. Return how many pairs of gears in the box are of this good kind. Two gears with the same number of teeth are still two gears.',
  ],
  call: {
    name: 'goodPairs',
    takes: { teeth: { type: 'int[]', label: 'Teeth of each gear', min: 1, max: 100000, least: 1, upTo: 100000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { teeth: [4, 6, 9, 5, 6, 8] }, out: 7, why: 'The 5 fits all five others. 9 and 4 fit as well, and so do 9 and 8. The other eight pairs share a 2 or a 3.' },
    { in: { teeth: [6, 10, 15] }, out: 0, why: 'No number above 1 divides all three. But only two gears meet at a time, and they always share a 2, a 3 or a 5.' },
    { in: { teeth: [8, 9, 8] }, out: 2, why: 'Neither 8 nor 9 is prime, and still they share nothing. The two gears with 8 teeth share the 8.' },
    { in: { teeth: [1, 1, 5] }, out: 3, why: 'A wheel with one tooth has only the factor 1. It fits everything, also another one of its kind.' },
  ],
  limits: [
    { is: '1 to 100,000 gears', so: 'That can be almost 5 billion pairs. Nobody can look at each, and the count itself is too large for 32 bits.' },
    { is: 'Each with 1 to 100,000 teeth', so: 'Small enough for a list with one entry for each possible factor.' },
  ],
  hints: [
    'Count the opposite first. How many pairs share the 2? You do not have to look at pairs for that, only at how many gears are even.',
    'Take away all pairs that share a 2 and all that share a 3. What happens to a pair like 6 and 12, and how do you mend it?',
    'Then the 4: does a pair like 4 and 12 have to be taken away once more? Keep a balance for each factor, and give it what is missing.',
  ],
  asks: {
    views: { gears: { type: 'row', label: 'teeth of each gear' }, table: { type: 'grid', label: 'largest common factor of each pair' } },
    *steps({ teeth }) {
      const at = (a, b) => [teeth.indexOf(a), teeth.indexOf(b)], g = (i, j) => common(teeth[i], teeth[j])
      const known = [], draw = (tone, cells) => ({ gears: { cells: teeth, tone }, table: matrix(teeth, (i, j) => (known === true || known.some(([a, b]) => a === i && b === j) ? g(i, j) : ''), cells) })
      yield { say: 'Six gears, so there are 15 pairs. For each pair ask for the largest number that divides both.', vars: {}, ...draw({}, {}) }
      known.push(at(4, 6))
      yield { say: 'The gears with 4 and 6 teeth share the 2. Each tooth meets only every second tooth of the other: not a good pair.', vars: { factor: 2 }, ...draw({ bad: at(4, 6) }, { bad: [at(4, 6)] }) }
      known.push(at(4, 9))
      yield { say: 'Nothing above 1 divides both 4 and 9. After 36 steps every tooth has met every other one. This pair counts.', vars: { factor: 1 }, ...draw({ good: at(4, 9) }, { good: [at(4, 9)] }) }
      const all = teeth.flatMap((_, i) => range(i + 1, teeth.length).map((j) => [i, j]))
      known.push(...all)
      yield { say: 'In the whole table there are seven cells with a 1. Return 7.', vars: { count: 7 }, ...draw({}, { good: all.filter(([i, j]) => g(i, j) === 1) }) }
    },
  },
  cases: [
    { name: 'A single gear', in: { teeth: [7] } },
    { name: 'The same prime twice', in: { teeth: [13, 13] } },
    { name: 'Only powers of two', in: { teeth: [2, 4, 8, 16, 1] } },
    { name: 'All pairs share the 6', in: { teeth: [6, 12, 18, 6] } },
    { name: 'Three primes in common', in: { teeth: [30, 60, 90, 7] } },
    { name: 'Four primes in common', in: { teeth: [210, 420, 11, 630, 13] } },
    { name: 'The numbers from 1 to 30', in: { teeth: range(1, 31) } },
    { name: 'Squares and cubes', in: { teeth: [4, 8, 9, 25, 27, 36, 49, 64, 72, 100] } },
    { name: 'The largest numbers', in: { teeth: [99999, 100000, 99991, 99998, 90090, 100000] } },
  ],
  large: [1000, 20000, 100000],
  random: (r, n) => (n ? { teeth: r.list(n, () => r.int(1, 100000)) } : { teeth: r.list(r.int(2, 7), () => r.int(1, 24)) }),
  worst: (n) => ({ teeth: range(0, n).map((i) => (i % 3 ? 100000 - (i % 50000) : 2310 * (1 + (i % 43)))) }),

  approaches: [
    {
      id: 'look-at-every-pair',
      name: 'Look at every pair',
      time: 'O(n² · log V)', space: 'O(1)',
      cost: 'There are n · (n - 1) / 2 pairs. Each needs one greatest common divisor, with a few divisions for numbers up to V.',
      idea: [
        'Take each gear together with every later one. Look for their greatest common divisor with Euclid’s algorithm. If it is 1, the pair counts.',
      ],
      right: 'Each pair is looked at once, at its first gear. If the greatest common divisor is 1, no larger number divides both, and that is what the task asks for.',
      use: 'For a few thousand gears, and if you also need to know which pairs are good.',
      views: { gears: { type: 'row', label: 'teeth of each gear' }, table: { type: 'grid', label: 'greatest common divisor of each pair' } },
      *steps({ teeth }) {
        const found = teeth.map(() => []), good = []
        const draw = (tone, cells) => ({ gears: { cells: teeth, tone }, table: matrix(teeth, (i, j) => found[i][j] ?? '', { good: [...good], ...cells }) })
        yield { at: 'start', say: teeth.length > 1 ? `${teeth.length} gears make ${pairs(two(teeth.length))}. Go through them row by row.` : 'A single gear has no partner.', vars: { count: 0 }, ...draw({}, {}) }
        for (let i = 0; i < teeth.length; i++) {
          for (let j = i + 1; j < teeth.length; j++) {
            const g = (found[i][j] = common(teeth[i], teeth[j]))
            if (g === 1) good.push([i, j])
            yield { at: g === 1 ? ['pair', 'count'] : 'pair', say: g === 1 ? `${teeth[i]} and ${teeth[j]} have nothing in common but the 1. That makes ${good.length}.` : `${teeth[i]} and ${teeth[j]} can both be divided by ${g}. This pair does not count.`, vars: { a: teeth[i], b: teeth[j], count: good.length }, ...draw({ [g === 1 ? 'good' : 'bad']: [i, j] }, { ...(g > 1 && { bad: [[i, j]] }) }) }
          }
        }
        yield { at: 'end', say: `All pairs were looked at. ${good.length} of them ${good.length === 1 ? 'has' : 'have'} a 1.`, vars: { count: good.length }, ...draw({}, {}) }
        return good.length
      },
      code: {
        python: `
from math import gcd

def good_pairs(teeth):
    count = 0                                #@ start
    for i in range(len(teeth)):
        for j in range(i + 1, len(teeth)):
            if gcd(teeth[i], teeth[j]) == 1: #@ pair
                count += 1                   #@ count
    return count                             #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function goodPairs(teeth) {
  let count = 0;                             //@ start
  for (let i = 0; i < teeth.length; i++) {
    for (let j = i + 1; j < teeth.length; j++) {
      if (gcd(teeth[i], teeth[j]) === 1) {   //@ pair
        count++;                             //@ count
      }
    }
  }
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long goodPairs(int[] teeth) {
    long count = 0;                          //@ start
    for (int i = 0; i < teeth.length; i++) {
      for (int j = i + 1; j < teeth.length; j++) {
        if (gcd(teeth[i], teeth[j]) == 1) {  //@ pair
          count++;                           //@ count
        }
      }
    }
    return count;                            //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

long long goodPairs(const vector<int>& teeth) {
  long long found = 0;                       //@ start
  for (size_t i = 0; i < teeth.size(); i++) {
    for (size_t j = i + 1; j < teeth.size(); j++) {
      if (gcd(teeth[i], teeth[j]) == 1) {    //@ pair
        found++;                             //@ count
      }
    }
  }
  return found;                              //@ end
}
`,
      },
    },
    {
      id: 'ask-the-earlier-gears',
      name: 'Ask how many earlier gears fit',
      time: 'O(n · 2ʷ + V log V)', space: 'O(V)',
      cost: 'w is the number of different primes of a gear. Below 100,000 it is at most 6, so a gear has at most 64 products. The list of primes up to V is made once.',
      growth: false,
      idea: [
        'Lay the gears down one by one. A new gear with 12 teeth has the primes 2 and 3. Of the gears that are there already, all fit but the even ones and the multiples of 3.',
        'So begin with the number of earlier gears, take away the multiples of 2 and the multiples of 3, and add the multiples of 6, because they were taken away twice. In general go through all products of different primes: plus with an even number of primes, minus with an odd one.',
        'How many earlier gears are multiples of 6 must be known at once. So each gear, after its question, adds 1 to the counter of each of its products.',
      ],
      right: 'An earlier gear shares a factor with the new one exactly if it shares one of its primes. If it shares some of them, it is in as many heaps with plus as with minus, and together that is 0. If it shares none, it is only in the heap of the 1. Every pair is counted once, when its second gear comes.',
      use: 'When the gears come in one after the other and the count is needed after each. Also when one number is compared with a large list.',
      views: { gears: { type: 'row', label: 'teeth of each gear' }, heaps: { type: 'grid', label: 'products of its primes, and earlier multiples' } },
      *steps({ teeth }) {
        let total = 0
        yield { at: 'start', say: 'Lay down the gears one by one. Each new one asks how many of the earlier ones share no factor with it.', vars: { total }, gears: { cells: teeth, tone: {} } }
        for (const [i, x] of teeth.entries()) {
          const list = productsOf(x), primes = primesOf(x), before = teeth.slice(0, i), many = list.map(([m]) => before.filter((t) => t % m === 0).length)
          const later = range(i + 1, teeth.length), heaps = (upTo, tone) => ({ rows: [list.map(([, s]) => (s > 0 ? '+' : '-')), many.map((c, k) => (k < upTo ? c : ''))], top: list.map(([m]) => m), left: ['sign', 'gears'], tone })
          if (list.length > 16) { const sum = list.reduce((s, [, v], k) => s + v * many[k], 0); total += sum; yield { at: ['primes', 'ask', 'add'], say: `${x} has the primes ${listed(primes)}, that is ${list.length} products. Together they say that ${sum || 'none'} of the earlier gears ${sum > 1 ? 'fit' : 'fits'}.`, vars: { x, total }, gears: { cells: teeth, tone: { now: [i], gone: later } } }; continue }
          yield { at: 'primes', say: `${x === 1 ? 'The gear with 1 tooth has no prime at all. Only the product 1 is left.' : `The next gear has ${x} teeth. Its ${primes.length === 1 ? `only prime is ${primes[0]}` : `primes are ${listed(primes)}`}, so the products are ${listed(list.map(([m]) => m))}.`}`, vars: { x, total }, gears: { cells: teeth, tone: { now: [i], gone: later } }, heaps: heaps(0, {}) }
          let sum = 0
          for (const [k, [m, s]] of list.entries()) {
            sum += s * many[k]
            const hit = range(0, i).filter((j) => teeth[j] % m === 0)
            yield { at: 'ask', say: `${m === 1 ? (i ? `So far ${i === 1 ? 'there is 1 gear' : `there are ${i} gears`}. Begin with all of them` : 'It is the first gear, so there is nobody to ask') : many[k] ? `${many[k]} of them ${many[k] === 1 ? 'is a multiple' : 'are multiples'} of ${m}: ${s > 0 ? 'taken away more than once, so add' : 'take away'} ${many[k]}` : `No earlier gear is a multiple of ${m}`}. ${i ? `Balance ${sum}.` : ''}`.trim(), vars: { x, fits: sum, total }, gears: { cells: teeth, tone: { now: [i], gone: later, [s > 0 ? 'pair' : 'bad']: hit } }, heaps: heaps(k + 1, { now: [[0, k], [1, k]] }) }
          }
          total += sum
          if (i) yield { at: 'add', say: `${sum || 'None'} of the earlier gears ${sum > 1 ? 'fit' : 'fits'} the one with ${x} ${x === 1 ? 'tooth' : 'teeth'}. Together that is ${pairs(total)}. Now its own products are counted too.`, vars: { x, fits: sum, total }, gears: { cells: teeth, tone: { now: [i], gone: later, good: range(0, i).filter((j) => common(teeth[j], x) === 1) } }, heaps: heaps(list.length, {}) }
        }
        yield { at: 'end', say: `All gears are on the table. There are ${total === 1 ? '1 good pair' : `${total} good pairs`}.`, vars: { total }, gears: { cells: teeth, tone: {} } }
        return total
      },
      code: {
        python: `
def good_pairs(teeth):
    top = max(teeth)
    prime = [0] * (top + 1)
    for p in range(2, top + 1):
        if prime[p] == 0:
            for m in range(p, top + 1, p):
                prime[m] = p

    seen = [0] * (top + 1)                   #@ start
    total = 0
    for x in teeth:
        products = [(1, 1)]                  #@ primes
        while x > 1:
            p = prime[x]
            while x % p == 0:
                x //= p
            products += [(m * p, -sign) for m, sign in products]
        fits = 0
        for m, sign in products:
            fits += sign * seen[m]           #@ ask
        total += fits                        #@ add
        for m, sign in products:
            seen[m] += 1                     #@ add
    return total                             #@ end
`,
        js: `
function goodPairs(teeth) {
  const top = teeth.reduce((a, b) => Math.max(a, b));
  const prime = new Array(top + 1).fill(0);
  for (let p = 2; p <= top; p++) {
    if (prime[p] !== 0) continue;
    for (let m = p; m <= top; m += p) prime[m] = p;
  }

  const seen = new Array(top + 1).fill(0);   //@ start
  let total = 0;
  for (let x of teeth) {
    const products = [1], signs = [1];       //@ primes
    while (x > 1) {
      const p = prime[x], k = products.length;
      while (x % p === 0) x /= p;
      for (let i = 0; i < k; i++) {
        products.push(products[i] * p);
        signs.push(-signs[i]);
      }
    }
    let fits = 0;
    products.forEach((m, i) => {
      fits += signs[i] * seen[m];            //@ ask
    });
    total += fits;                           //@ add
    for (const m of products) seen[m]++;     //@ add
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long goodPairs(int[] teeth) {
    int top = 0;
    for (int x : teeth) top = Math.max(top, x);
    int[] prime = new int[top + 1];
    for (int p = 2; p <= top; p++) {
      if (prime[p] != 0) continue;
      for (int m = p; m <= top; m += p) prime[m] = p;
    }

    int[] seen = new int[top + 1];           //@ start
    int[] products = new int[64], signs = new int[64];
    long total = 0;
    for (int x : teeth) {
      int k = 1;                             //@ primes
      products[0] = signs[0] = 1;
      while (x > 1) {
        int p = prime[x];
        while (x % p == 0) x /= p;
        for (int i = 0; i < k; i++) {
          products[k + i] = products[i] * p;
          signs[k + i] = -signs[i];
        }
        k *= 2;
      }
      int fits = 0;
      for (int i = 0; i < k; i++) {
        fits += signs[i] * seen[products[i]];    //@ ask
      }
      total += fits;                         //@ add
      for (int i = 0; i < k; i++) seen[products[i]]++;   //@ add
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long goodPairs(vector<int> teeth) {
  int top = *max_element(teeth.begin(), teeth.end());
  vector<int> prime(top + 1, 0);
  for (int p = 2; p <= top; p++) {
    if (prime[p] != 0) continue;
    for (int m = p; m <= top; m += p) prime[m] = p;
  }

  vector<int> seen(top + 1, 0);              //@ start
  long long total = 0;
  for (int x : teeth) {
    vector<int> products = {1}, signs = {1}; //@ primes
    while (x > 1) {
      int p = prime[x], k = products.size();
      while (x % p == 0) x /= p;
      for (int i = 0; i < k; i++) {
        products.push_back(products[i] * p);
        signs.push_back(-signs[i]);
      }
    }
    int fits = 0;
    for (size_t i = 0; i < products.size(); i++) {
      fits += signs[i] * seen[products[i]];  //@ ask
    }
    total += fits;                           //@ add
    for (int m : products) seen[m]++;        //@ add
  }
  return total;                              //@ end
}
`,
      },
    },
    {
      id: 'a-sign-for-each-factor',
      name: 'Give every factor a sign once and for all',
      time: 'O(n + V log V)', space: 'O(V)',
      cost: 'V is the largest number of teeth. Factor 1 goes through V multiples, factor 2 through half as many, factor 3 through a third. That adds up to about V · log V.',
      growth: false,
      idea: [
        'Do not ask a gear or a pair, ask a factor. If 4 gears can be divided by 2, they make 4 · 3 / 2 = 6 pairs that share the 2. That works for each factor without looking at a single pair.',
        'Now keep a balance for every pair. First count all of them once, that is the factor 1. Pairs that share the 2 must go back to 0, so the 2 gets the sign -1. The 3 gets -1 as well. Pairs that share the 6 have been counted once and taken back twice: they stand at -1, and the 6 has to give them +1.',
        'And the 4? Its pairs were counted at 1 and taken back at 2. They are at 0 already, so the 4 gets the sign 0. In this way each factor gets the sign that brings its own balance to 0, and the signs are the same for every list.',
      ],
      right: [
        'Take a pair whose greatest common divisor is g. The factors both can be divided by are exactly the divisors of g. So the balance of the pair in the end is the sum of the signs of all divisors of g.',
        'Each sign was chosen so that this sum is 0, for every number from 2 on. Only for g = 1 there is nothing but the 1 itself, with the sign 1. So good pairs count 1 and all others 0.',
      ],
      use: 'The fastest way when the whole list is known. The signs only have to be worked out once and then serve for any number of lists.',
      views: { table: { type: 'grid', label: 'balance of each pair so far' }, signs: { type: 'grid', label: 'the sign of each factor' } },
      *steps({ teeth }) {
        const top = Math.max(...teeth), many = (d) => teeth.filter((t) => t % d === 0).length
        const shared = [...new Set(teeth.flatMap((a, i) => teeth.slice(i + 1).flatMap((b) => { const g = common(a, b), out = []; for (let d = 1; d * d <= g; d++) if (g % d === 0) out.push(d, g / d); return out })))].sort((a, b) => a - b)
        // Small gears: every factor. Large ones: only factors that at least two gears share and that have a sign.
        const factors = top <= COLS ? range(1, top + 1) : [1, ...shared.filter((d) => d > 1 && (d < 12 || signOf(d)))]
        let cols = factors.slice(0, COLS)
        const balance = teeth.map(() => teeth.map(() => 0)), signs = {}
        let total = 0
        const draw = (cells, d) => ({ table: matrix(teeth, (i, j) => balance[i][j], cells), signs: { rows: [cols.map((f) => (f in signs ? signs[f] : ''))], top: cols, tone: { now: cols.includes(d) ? [[0, cols.indexOf(d)]] : [] } } })
        yield { at: 'start', say: `Every pair has a balance of 0. In the end it should be 1 for good pairs, and 0 for all others.`, vars: { total }, ...draw({}) }
        for (const [at, d] of factors.entries()) {
          if (at >= COLS) cols = factors.slice(at + 1 - COLS, at + 1)
          const s = (signs[d] = signOf(d)), m = many(d), hit = teeth.flatMap((a, i) => range(i + 1, teeth.length).filter((j) => a % d === 0 && teeth[j] % d === 0).map((j) => [i, j]))
          for (const [i, j] of hit) balance[i][j] += s
          total += s * hit.length
          const parts = range(1, d).filter((f) => d % f === 0 && signOf(f)), so = parts.map((f) => `${signed(signOf(f))} from ${f}`)
          const first = d === 1 ? 'Every number can be divided by 1. Its sign is 1' : `Pairs that share the ${d} have ${so.length > 5 ? `${so.slice(0, 3).join(', ')} and so on` : listed(so)}. ${s ? `So ${d} gives them ${signed(s)}` : `That is 0 already, so ${d} gives them nothing`}`
          yield { at: s ? ['sign', 'count'] : 'zero', say: `${first}. ${hit.length ? (s ? `${m} gears, ${pairs(hit.length)}: ${total - s * hit.length} ${s > 0 ? '+' : '-'} ${hit.length} = ${total}.` : `The sum stays ${total}.`) : `${m ? 'Only one gear is' : 'No gear is'} a multiple, so there is no pair.`}`, vars: { factor: d, gears: m, total }, ...draw({ now: hit }, d) }
        }
        const good = teeth.flatMap((a, i) => range(i + 1, teeth.length).filter((j) => common(a, teeth[j]) === 1).map((j) => [i, j]))
        yield { at: 'end', say: `${top > COLS ? 'All other factors change nothing. ' : ''}The good pairs stand at 1 and all the others at 0. Together that is ${total}.`, vars: { total }, ...draw({ good }) }
        return total
      },
      code: {
        python: `
def good_pairs(teeth):
    top = max(teeth)
    amount = [0] * (top + 1)
    for x in teeth:
        amount[x] += 1

    sign = [0, 1] + [0] * (top - 1)          #@ start
    total = 0
    for d in range(1, top + 1):
        if sign[d] == 0:                     #@ zero
            continue
        for m in range(2 * d, top + 1, d):
            sign[m] -= sign[d]               #@ sign
        gears = sum(amount[d::d])
        total += sign[d] * (gears * (gears - 1) // 2)   #@ count
    return total                             #@ end
`,
        js: `
function goodPairs(teeth) {
  const top = teeth.reduce((a, b) => Math.max(a, b));
  const amount = new Array(top + 1).fill(0);
  for (const x of teeth) amount[x]++;

  const sign = new Array(top + 1).fill(0);   //@ start
  sign[1] = 1;
  let total = 0;
  for (let d = 1; d <= top; d++) {
    if (sign[d] === 0) continue;             //@ zero
    let gears = amount[d];
    for (let m = 2 * d; m <= top; m += d) {
      sign[m] -= sign[d];                    //@ sign
      gears += amount[m];
    }
    total += sign[d] * (gears * (gears - 1) / 2);   //@ count
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long goodPairs(int[] teeth) {
    int top = 1;
    for (int x : teeth) top = Math.max(top, x);
    int[] amount = new int[top + 1];
    for (int x : teeth) amount[x]++;

    int[] sign = new int[top + 1];           //@ start
    sign[1] = 1;
    long total = 0;
    for (int d = 1; d <= top; d++) {
      if (sign[d] == 0) continue;            //@ zero
      long gears = amount[d];
      for (int m = 2 * d; m <= top; m += d) {
        sign[m] -= sign[d];                  //@ sign
        gears += amount[m];
      }
      total += sign[d] * (gears * (gears - 1) / 2);   //@ count
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long goodPairs(vector<int> teeth) {
  int top = *max_element(teeth.begin(), teeth.end());
  vector<int> amount(top + 1, 0);
  for (int x : teeth) amount[x]++;

  vector<int> sign(top + 1, 0);              //@ start
  sign[1] = 1;
  long long total = 0;
  for (int d = 1; d <= top; d++) {
    if (sign[d] == 0) continue;              //@ zero
    long long gears = amount[d];
    for (int m = 2 * d; m <= top; m += d) {
      sign[m] -= sign[d];                    //@ sign
      gears += amount[m];
    }
    total += sign[d] * (gears * (gears - 1) / 2);   //@ count
  }
  return total;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks if one number divides the other',
      js: `
function goodPairs(teeth) {
  let count = 0;
  teeth.forEach((a, i) => teeth.slice(i + 1).forEach((b) => {
    if ((a % b && b % a) || a === 1 || b === 1) count++;
  }));
  return count;
}
`,
    },
    {
      name: 'Takes away for each prime and never adds back',
      js: `
function goodPairs(teeth) {
  const top = teeth.reduce((a, b) => Math.max(a, b));
  let total = teeth.length * (teeth.length - 1) / 2;
  for (let p = 2; p <= top; p++) {
    let isPrime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) { isPrime = false; break; }
    if (!isPrime) continue;
    const m = teeth.filter((x) => x % p === 0).length;
    total -= m * (m - 1) / 2;
  }
  return total;
}
`,
    },
    {
      name: 'Gives a sign to the 4 and the 9 as well',
      js: `
function goodPairs(teeth) {
  const top = teeth.reduce((a, b) => Math.max(a, b));
  let total = 0;
  for (let d = 1; d <= top; d++) {
    const m = teeth.filter((x) => x % d === 0).length;
    if (m < 2) continue;
    let sign = 1, rest = d;
    for (let p = 2; rest > 1; p++) while (rest % p === 0) { rest /= p; sign = -sign; }
    total += sign * m * (m - 1) / 2;
  }
  return total;
}
`,
    },
    {
      name: 'Throws equal gears into one',
      js: `
function goodPairs(teeth) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), list = [...new Set(teeth)];
  let count = 0;
  list.forEach((a, i) => list.slice(i + 1).forEach((b) => { if (gcd(a, b) === 1) count++; }));
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only looking if one divides the other', text: '4 does not divide 6 and 6 does not divide 4, and still they share the 2. What counts is a number that divides both.', wrong: 'Asks if one number divides the other', shows: { teeth: [4, 6] } },
    { title: 'Taken away twice', text: 'A pair like 6 and 12 shares the 2 and also the 3. If you take away the pairs of each prime, this one goes twice and has to be added again at the 6.', wrong: 'Takes away for each prime and never adds back', shows: { teeth: [6, 12] } },
    { title: 'A sign for 4, 8 and 9', text: 'Whoever shares the 4 shares the 2 as well and is at 0 by then. Every factor that contains a prime twice gets the sign 0. If not, pairs are counted that do not fit.', wrong: 'Gives a sign to the 4 and the 9 as well', shows: { teeth: [4, 8] } },
    { title: 'The count does not fit into 32 bits', text: 'With 100,000 gears there are almost 5 billion pairs. In Java and C++ the sum has to be a 64-bit number, and so does the number of gears before it is multiplied.' },
  ],
  questions: [
    { q: 'What is the Möbius function?', a: 'The sign from the last way. It is 1 for the number 1, 0 for every number that contains a prime twice, and else 1 or -1, depending on whether the number of its primes is even or odd.' },
    { q: 'Why does the sign only depend on the number of primes?', a: 'A number with three different primes has 8 divisors: one without a prime, three with one, three with two and one with all. With changing signs that is 1 - 3 + 3 - 1 = 0. It works out like this for any number of primes.' },
    { q: 'How do I count pairs whose greatest common divisor is 6?', a: 'Keep only the multiples of 6 and divide them by 6. Then count the pairs without a common factor among them. For all divisors at once there is another way, from the largest one downwards.' },
    { q: 'How many pairs are good in a large random list?', a: 'About 61 of 100. The 2 is missing in at least one of the two in 3 of 4 pairs, the 3 in 8 of 9, the 5 in 24 of 25. If you multiply all of these, you get 6 divided by the square of pi.' },
  ],
  related: ['pairs-for-each-common-divisor', 'count-numbers-without-common-factor', 'numbers-divisible-by-one-of-a-list', 'greatest-common-divisor', 'smallest-prime-factor-of-every-number'],
}
