const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const stretches = (k) => (k === 1 ? '1 stretch' : `${k} stretches`)
const times = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`)
// 12 → [2, 2, 3]
function primesOf(x) {
  const out = []
  for (let d = 2; d * d <= x; d++) while (x % d === 0) { out.push(d); x /= d }
  return x > 1 ? [...out, x] : out
}
const oddPrimes = (x) => { const all = primesOf(x); return [...new Set(all)].filter((p) => all.filter((q) => q === p).length % 2) }
const flip = (odd, x) => { const out = new Set(odd); for (const p of oddPrimes(x)) if (!out.delete(p)) out.add(p); return out }
const keyOf = (odd) => [...odd].sort((a, b) => a - b).join(' ')
// The primes that are left without a partner after 0, 1, 2 … machines
const oddsOf = (factors) => factors.reduce((all, x) => [...all, flip(all.at(-1), x)], [new Set()])
const allPrimes = (factors) => [...new Set(factors.flatMap(primesOf))].sort((a, b) => a - b)
// Small numbers for the picture, other ones as long as two different sets of primes would meet in one total
const POOL = [21, 38, 11, 52, 25, 44, 7, 50, 61, 14, 35, 58, 19, 41, 28, 47]
function rolled(factors) {
  const primes = allPrimes(factors), odds = oddsOf(factors), keys = odds.map(keyOf)
  for (let shift = 0; ; shift++) {
    const number = new Map(primes.map((p, i) => [p, POOL[(i + shift) % 16] + 64 * Math.floor((i * 7 + shift) / 16)])), totals = odds.map((odd) => [...odd].reduce((x, p) => x ^ number.get(p), 0))
    if (new Set(number.values()).size === primes.length && totals.every((x, i) => totals.every((y, j) => (x === y) === (keys[i] === keys[j])))) return { number, totals }
  }
}
// The true answer for lists that have only primes below 100: one bit for each of the 25 primes
const SMALL = range(2, 100).filter((x) => primesOf(x).length === 1)
function countWithBits(factors) {
  const seen = new Map([[0, 1]]), known = new Map()
  let odd = 0, count = 0
  for (const x of factors) {
    if (!known.has(x)) known.set(x, oddPrimes(x).reduce((bits, p) => bits | (1 << SMALL.indexOf(p)), 0))
    odd ^= known.get(x)
    count += seen.get(odd) ?? 0
    seen.set(odd, (seen.get(odd) ?? 0) + 1)
  }
  return count
}
const pairsAmong = (k) => (k * (k - 1)) / 2

export default {
  rank: 2012,
  title: 'Stretches whose product is a square',
  also: ['subarrays with a perfect square product', 'number of subarrays whose product is a perfect square', 'square product segments'],
  level: 'hard',
  sections: ['number-theory', 'arrays'],
  parts: { hashing: 'random-fingerprints', arrays: 'all-stretches' },
  tags: ['primes', 'randomness', 'prefix sums', 'hash map', 'bit tricks'],
  topics: ['hash-tables', 'sieve'],
  about: 'Machines in a row enlarge the area of a square sheet. Count the stretches of machines whose factors multiply to a square number.',

  task: [
    'In a workshop enlargers stand in a row. Each one takes a square sheet and hands on a larger square: machine number i makes the **area** `factors[i]` times as large. With a factor of 1 the sheet stays as it is.',
    'A sheet goes in at one machine, runs through some neighbouring ones and comes out behind the last of them. Its side is then a whole number of times as long exactly when the product of these factors is a square number, such as 1, 4, 9 or 16.',
    'Return how many stretches of neighbouring machines have such a product. One machine alone is a stretch too. The products can have hundreds of thousands of digits.',
  ],
  call: {
    name: 'squareStretches',
    takes: { factors: { type: 'int[]', label: 'Factors of the machines', min: 1, max: 1000000, least: 1, upTo: 100000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { factors: [3, 12, 2, 10, 5, 4] }, out: 6, why: '4 alone, 3 · 12 = 36, 2 · 10 · 5 = 100, 2 · 10 · 5 · 4 = 400, 3 · 12 · 2 · 10 · 5 = 3,600, and all six machines with 14,400.' },
    { in: { factors: [1, 1] }, out: 3, why: 'Both machines alone and the two together. The product is 1 each time, and 1 is a square number.' },
    { in: { factors: [8, 2, 9973] }, out: 1, why: 'Only 8 · 2 = 16. The prime 9,973 comes just once, so no product with it can be a square.' },
  ],
  limits: [
    { is: '1 to 100,000 machines', so: 'There are 5 billion stretches, and all of them can count. So neither a look at each one nor a result of 32 bits will do.' },
    { is: 'Factors from 1 to 1,000,000', so: 'The product of four factors can already be too long for 64 bits. But a table with the smallest prime factor of every number fits into memory.' },
  ],
  hints: [
    'Take a square number apart into primes. How often does each prime come? And what does that say about a product that you never work out?',
    'So each prime is only odd or even. Write down for every beginning of the row which primes are odd. A stretch is a square when that set is the same in front of it and behind it.',
    'The sets can get long. Give every prime a large random number, and let the XOR of these numbers stand for the whole set. A prime that comes twice cancels out by itself.',
  ],
  asks: {
    views: { factors: { type: 'row', label: 'factors' } },
    *steps({ factors }) {
      const draw = (say, tone = {}, span = {}) => ({ say, factors: { cells: factors, tone, span } })
      yield draw('Six machines. Each makes the area of a square sheet so many times as large.')
      yield draw('3 · 12 = 36. The area grows 36 times, so the side grows 6 times. This stretch counts.', { good: [0, 1] }, { stretch: [0, 1] })
      yield draw('12 · 2 = 24. No whole number times itself makes 24.', { bad: [1, 2] }, { stretch: [1, 2] })
      yield draw('2 · 10 · 5 = 100 is a square again, 10 times 10.', { good: [2, 3, 4] }, { stretch: [2, 4] })
      yield draw('A machine alone counts as well if its factor is a square, as the 4.', { good: [5] }, { stretch: [5, 5] })
      yield draw('Together 6 stretches have a square as their product.')
    },
  },
  hidden: [
    { name: 'A single 1', in: { factors: [1] }, breaks: 'Asking for a prime that comes twice. 1 has no primes at all, and it is the square of 1.', catches: ['Does not take 1 for a square'] },
    { name: 'A prime twice in one factor', in: { factors: [18, 2] }, breaks: 'Taking each prime of a factor once. 18 holds the 3 twice, and 18 · 2 = 36 is a square.', catches: ['Takes each prime of a factor only once'] },
    { name: 'The whole row', in: { factors: [5, 3, 15] }, breaks: 'Forgetting the place in front of the first machine. Only all three together make a square, 225.', catches: ['Forgets the empty beginning'] },
    { name: 'Two, five and seven', in: { factors: [2, 5, 7] }, breaks: 'Joining the primes themselves with XOR. 2, 5 and 7 cancel out to 0, but 70 is no square.', catches: ['Joins the primes themselves'] },
    { name: 'Two, 17 and 19', in: { factors: [34, 19] }, breaks: 'Joining the primes themselves with XOR. 2, 17 and 19 cancel out to 0, but 646 is no square.', catches: ['Joins the primes themselves'] },
    { name: 'Four odd primes', in: { factors: [15, 143] }, breaks: 'Adding up or joining small numbers. 3 and 5 give the same XOR as 11 and 13, and 2,145 is no square.', catches: ['Joins the primes themselves'] },
    { name: 'Six large primes', in: { factors: [999983, 999979, 999961, 999959, 999953, 999931] }, breaks: 'Multiplying and taking the root. The product has 36 digits, and rounded to 16 of them it looks like a square.', catches: ['Multiplies and takes the root'] },
    { name: 'Six primes of four digits', in: { factors: [9931, 9871, 9643, 9833, 9679, 9829] }, breaks: 'Trusting a rounded root. The product has 24 digits, and its root seems to be a whole number.', catches: ['Multiplies and takes the root'] },
    { name: 'The largest factor', in: { factors: [1000000, 999999, 111111] }, breaks: 'A table that ends one number too early. 1,000,000 is 1,000 times 1,000, and 999,999 is 9 times 111,111.' },
    { name: 'Two hundred factors', size: 200, make: (r, n) => ({ factors: r.list(n, () => r.int(500000, 1000000)) }), breaks: 'Multiplying at all. The product of the whole row has more than a thousand digits.', catches: ['Multiplies and takes the root'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going on to the end of the row from every machine, also when a prime without a partner is in it for good.', catches: ['every-start'] },
    { name: 'Largest size, only small primes', size: 100000, make: (r, n) => ({ factors: r.list(n, () => (r.chance(0.2) ? r.pick([510510, 570570, 690690, 746130, 870870, 881790, 903210, 930930]) : r.int(1, 40))) }), want: ({ factors }) => countWithBits(factors), breaks: 'Hoping that a prime is soon without a partner. Small primes come back again and again.', catches: ['every-start', 'give-up-early'] },
    { name: 'Largest size, all 1', size: 100000, make: (r, n) => ({ factors: Array(n).fill(1) }), want: ({ factors }) => pairsAmong(factors.length + 1), breaks: 'Counting in 32 bits. All 5,000,050,000 stretches have the product 1.', catches: ['every-start', 'give-up-early', 'Counts in 32 bits'] },
    { name: 'Largest size, one large prime', size: 100000, make: (r, n) => ({ factors: Array(n).fill(999983) }), want: ({ factors }) => pairsAmong((factors.length >> 1) + 1) + pairsAmong((factors.length + 1) >> 1), breaks: 'Dividing by all numbers up to the root for each machine anew, and then looking at every stretch.', catches: ['every-start', 'give-up-early', 'Counts in 32 bits'] },
    { name: 'Largest size, all squares', size: 100000, make: (r, n) => ({ factors: r.list(n, (i) => (i ? r.int(1, 1000) ** 2 : 1000000)) }), want: ({ factors }) => pairsAmong(factors.length + 1), breaks: 'Walking on from every machine. No prime is ever left over, so every single stretch counts.', catches: ['every-start', 'give-up-early', 'Counts in 32 bits'] },
  ],
  random: (r, n = 0) => {
    if (n) return { factors: r.list(n, () => (r.chance(0.5) ? r.int(1, 1000000) : r.int(1, 12))) }
    const some = r.pick([[1, 2, 3, 4, 6], [2, 3, 5, 6, 10, 15], [1, 2, 4, 8, 9, 12, 18], [2, 5, 7, 10, 14, 35, 1]])
    return { factors: r.list(r.int(1, 7), () => r.pick(some)) }
  },
  worst: (n) => ({ factors: range(0, n).map((i) => 1 + ((i * i + 3 * i) % 29)) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk from each machine and pair up the primes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n · (n + 1) / 2 stretches takes one step with the few primes of a factor. For 1,000 machines that is half a million, for 100,000 it is 5 billion.',
      idea: [
        'Never multiply. A number is a square exactly when every prime in it comes an even number of times. So only the primes that are left without a partner matter.',
        'Begin at each machine once and keep a set of these primes. A prime of the next factor goes into the set, or out of it when it is there already. An empty set means a square.',
      ],
      right: 'If every prime comes an even number of times, put half of each on one side and half on the other, and the two sides are equal: that is the root. If a prime comes an odd number of times, no such split exists. Each stretch is checked once, at its last machine.',
      use: 'For a few thousand factors, and to check the quick ways.',
      views: { factors: { type: 'row', label: 'factors' }, odd: { type: 'set', label: 'primes left over at the end of the row' } },
      *steps({ factors }) {
        const n = factors.length, odds = oddsOf(factors), keys = odds.map(keyOf)
        let count = 0
        yield { at: 'begin', say: 'A product is a square when no prime in it is without a partner. Try each machine as the first. The places count from 0.', vars: { count }, factors: { cells: factors }, odd: { cells: [] } }
        for (const left of range(0, n)) {
          const ends = range(left, n).filter((right) => keys[right + 1] === keys[left]), rest = factors.slice(left).reduce(flip, new Set())
          count += ends.length
          yield { at: ['start', 'pair', ...(ends.length ? ['found'] : [])], say: ends.length ? `From place ${left}: no prime is left over when the stretch ends at place ${join(ends)}. That is ${ends.length} more.` : `From place ${left} on some prime is always left over.`, vars: { left, count }, factors: { cells: factors, at: { left }, tone: { gone: range(0, left), good: ends } }, odd: { cells: [...rest].sort((a, b) => a - b), tone: { bad: [...rest] } } }
        }
        yield { at: 'end', say: `All machines had their turn as the first one: ${stretches(count)}.`, vars: { count }, factors: { cells: factors }, odd: { cells: [] } }
        return count
      },
      code: {
        python: `
def odd_primes(x):
    primes, d = [], 2
    while d * d <= x:
        odd = False
        while x % d == 0:
            x //= d
            odd = not odd
        if odd:
            primes.append(d)
        d += 1 if d == 2 else 2
    return primes + [x] if x > 1 else primes

def square_stretches(factors):
    parts = [odd_primes(x) for x in factors]       #@ begin
    count = 0                                      #@ begin
    for left in range(len(parts)):
        odd = set()                                #@ start
        for right in range(left, len(parts)):      #@ pair
            for p in parts[right]:                 #@ pair
                if p in odd:
                    odd.remove(p)
                else:
                    odd.add(p)
            if not odd:
                count += 1                         #@ found
    return count                                   #@ end
`,
        js: `
function oddPrimes(x) {
  const primes = [];
  for (let d = 2; d * d <= x; d += d === 2 ? 1 : 2) {
    let odd = false;
    while (x % d === 0) {
      x /= d;
      odd = !odd;
    }
    if (odd) primes.push(d);
  }
  if (x > 1) primes.push(x);
  return primes;
}

function squareStretches(factors) {
  const parts = factors.map(oddPrimes);            //@ begin
  let count = 0;                                   //@ begin
  for (let left = 0; left < parts.length; left++) {
    const odd = new Set();                         //@ start
    for (let right = left; right < parts.length; right++) {        //@ pair
      for (const p of parts[right]) {              //@ pair
        if (!odd.delete(p)) odd.add(p);            //@ pair
      }
      if (odd.size === 0) count++;                 //@ found
    }
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> oddPrimes(int x) {
    List<Integer> primes = new ArrayList<>();
    for (int d = 2; d * d <= x; d += d == 2 ? 1 : 2) {
      boolean odd = false;
      while (x % d == 0) {
        x /= d;
        odd = !odd;
      }
      if (odd) primes.add(d);
    }
    if (x > 1) primes.add(x);
    return primes;
  }

  static long squareStretches(int[] factors) {
    List<List<Integer>> parts = new ArrayList<>(); //@ begin
    for (int x : factors) parts.add(oddPrimes(x)); //@ begin
    long count = 0;                                //@ begin
    for (int left = 0; left < parts.size(); left++) {
      Set<Integer> odd = new HashSet<>();          //@ start
      for (int right = left; right < parts.size(); right++) {      //@ pair
        for (Integer p : parts.get(right)) {       //@ pair
          if (!odd.remove(p)) odd.add(p);          //@ pair
        }
        if (odd.isEmpty()) count++;                //@ found
      }
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

vector<int> oddPrimes(int x) {
  vector<int> primes;
  for (int d = 2; d * d <= x; d += d == 2 ? 1 : 2) {
    bool odd = false;
    while (x % d == 0) {
      x /= d;
      odd = !odd;
    }
    if (odd) primes.push_back(d);
  }
  if (x > 1) primes.push_back(x);
  return primes;
}

long long squareStretches(const vector<int>& factors) {
  vector<vector<int>> parts;                       //@ begin
  for (int x : factors) parts.push_back(oddPrimes(x));     //@ begin
  long long count = 0;                             //@ begin
  for (size_t left = 0; left < parts.size(); left++) {
    set<int> odd;                                  //@ start
    for (size_t right = left; right < parts.size(); right++) {     //@ pair
      for (int p : parts[right]) {                 //@ pair
        if (!odd.erase(p)) odd.insert(p);          //@ pair
      }
      if (odd.empty()) count++;                    //@ found
    }
  }
  return count;                                    //@ end
}
`,
      },
    },
    {
      id: 'give-up-early',
      name: 'Stop where a prime loses its last partner',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With large factors by chance a walk ends after a few machines, and 100,000 of them are quickly done. If only small primes come, every walk goes on to the end, and that is 5 billion steps again.',
      idea: [
        'Most walks are hopeless soon. When a prime is left over and does not come again further on, it stays without a partner for ever.',
        'So write down for each prime the last place where it comes an odd number of times. If a prime enters the set at its last place, stop this walk at once and begin at the next machine.',
      ],
      right: 'Behind its last place nothing can take the prime out of the set again. So the set is never empty from there on, and no square is missed by stopping. Until then the walk does the same as before.',
      use: 'When the factors are large and mixed. It is exact and needs no random numbers, but it has bad days.',
      views: { factors: { type: 'row', label: 'factors' }, last: { type: 'map', label: 'prime → last place where it is odd' } },
      *steps({ factors }) {
        const n = factors.length, parts = factors.map(oddPrimes), last = new Map()
        parts.forEach((part, i) => part.forEach((p) => last.set(p, i)))
        const pairs = [...last].sort((a, b) => a[0] - b[0])
        let count = 0
        yield { at: 'begin', say: 'Write down for each prime where it comes for the last time. Places count from 0, and a prime that is twice in one factor is left out.', vars: { count }, factors: { cells: factors }, last: { pairs } }
        for (const left of range(0, n)) {
          const odd = new Set(), ends = []
          let right = left, lost = null
          for (; right < n && lost === null; right++) {
            for (const p of parts[right]) if (!odd.delete(p)) { odd.add(p); if (last.get(p) === right) lost = p }
            if (!odd.size) ends.push(right)
          }
          count += ends.length
          const good = ends.length ? `${stretches(ends.length)}, ending at place ${join(ends)}. ` : ''
          yield { at: ['start', 'pair', ...(ends.length ? ['found'] : []), ...(lost ? ['lost'] : [])], say: `From place ${left}: ${good}${lost ? `${good ? 'Then the' : 'the'} ${lost} at place ${right - 1} stays alone for good, stop here` : 'The walk goes on to the end of the row'}.`, vars: { left, count }, factors: { cells: factors, at: { left }, tone: { gone: range(0, left), good: ends, ...(lost && { bad: [right - 1] }) } }, last: { pairs, tone: lost ? { bad: [lost] } : {} } }
        }
        yield { at: 'end', say: `Every start is done. ${count === 1 ? 'There is 1 square' : `There are ${count} squares`}.`, vars: { count }, factors: { cells: factors }, last: { pairs } }
        return count
      },
      code: {
        python: `
def odd_primes(x):
    primes, d = [], 2
    while d * d <= x:
        odd = False
        while x % d == 0:
            x //= d
            odd = not odd
        if odd:
            primes.append(d)
        d += 1 if d == 2 else 2
    return primes + [x] if x > 1 else primes

def square_stretches(factors):
    parts, last, count = [], {}, 0                 #@ begin
    for i, x in enumerate(factors):
        parts.append(odd_primes(x))                #@ begin
        for p in parts[i]:
            last[p] = i
    for left in range(len(parts)):
        odd, lost = set(), False                   #@ start
        for right in range(left, len(parts)):      #@ pair
            for p in parts[right]:                 #@ pair
                if p in odd:
                    odd.remove(p)
                else:
                    odd.add(p)
                    lost = lost or last[p] == right
            if lost:
                break                              #@ lost
            if not odd:
                count += 1                         #@ found
    return count                                   #@ end
`,
        js: `
function oddPrimes(x) {
  const primes = [];
  for (let d = 2; d * d <= x; d += d === 2 ? 1 : 2) {
    let odd = false;
    while (x % d === 0) {
      x /= d;
      odd = !odd;
    }
    if (odd) primes.push(d);
  }
  if (x > 1) primes.push(x);
  return primes;
}

function squareStretches(factors) {
  const parts = factors.map(oddPrimes);            //@ begin
  const last = new Map();                          //@ begin
  parts.forEach((part, i) => part.forEach((p) => last.set(p, i)));         //@ begin
  let count = 0;                                   //@ begin
  for (let left = 0; left < parts.length; left++) {
    const odd = new Set();                         //@ start
    let lost = false;                              //@ start
    for (let right = left; right < parts.length; right++) {        //@ pair
      for (const p of parts[right]) {              //@ pair
        if (odd.delete(p)) continue;
        odd.add(p);
        lost = lost || last.get(p) === right;
      }
      if (lost) break;                             //@ lost
      if (odd.size === 0) count++;                 //@ found
    }
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> oddPrimes(int x) {
    List<Integer> primes = new ArrayList<>();
    for (int d = 2; d * d <= x; d += d == 2 ? 1 : 2) {
      boolean odd = false;
      while (x % d == 0) {
        x /= d;
        odd = !odd;
      }
      if (odd) primes.add(d);
    }
    if (x > 1) primes.add(x);
    return primes;
  }

  static long squareStretches(int[] factors) {
    List<List<Integer>> parts = new ArrayList<>(); //@ begin
    Map<Integer, Integer> last = new HashMap<>();  //@ begin
    for (int i = 0; i < factors.length; i++) {
      parts.add(oddPrimes(factors[i]));            //@ begin
      for (int p : parts.get(i)) last.put(p, i);
    }
    long count = 0;                                //@ begin
    for (int left = 0; left < parts.size(); left++) {
      Set<Integer> odd = new HashSet<>();          //@ start
      boolean lost = false;                        //@ start
      for (int right = left; right < parts.size(); right++) {      //@ pair
        for (Integer p : parts.get(right)) {       //@ pair
          if (odd.remove(p)) continue;
          odd.add(p);
          lost = lost || last.get(p) == right;
        }
        if (lost) break;                           //@ lost
        if (odd.isEmpty()) count++;                //@ found
      }
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <set>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> oddPrimes(int x) {
  vector<int> primes;
  for (int d = 2; d * d <= x; d += d == 2 ? 1 : 2) {
    bool odd = false;
    while (x % d == 0) {
      x /= d;
      odd = !odd;
    }
    if (odd) primes.push_back(d);
  }
  if (x > 1) primes.push_back(x);
  return primes;
}

long long squareStretches(const vector<int>& factors) {
  int n = factors.size();                          //@ begin
  vector<vector<int>> parts;                       //@ begin
  unordered_map<int, int> last;                    //@ begin
  for (int i = 0; i < n; i++) {
    parts.push_back(oddPrimes(factors[i]));        //@ begin
    for (int p : parts[i]) last[p] = i;
  }
  long long count = 0;                             //@ begin
  for (int left = 0; left < n; left++) {
    set<int> odd;                                  //@ start
    bool lost = false;                             //@ start
    for (int right = left; right < n; right++) {   //@ pair
      for (int p : parts[right]) {                 //@ pair
        if (odd.erase(p)) continue;
        odd.insert(p);
        lost = lost || last[p] == right;
      }
      if (lost) break;                             //@ lost
      if (odd.empty()) count++;                    //@ found
    }
  }
  return count;                                    //@ end
}
`,
      },
    },
    {
      id: 'random-xor',
      name: 'A random number for each prime, joined by XOR',
      time: 'O(n log V + V log log V)', space: 'O(n + V)',
      growth: false,
      cost: 'V is the largest factor. The table of smallest prime factors takes about 2.7 million steps for V = 1,000,000. Each factor then has at most 19 primes, and each machine needs one look into the map.',
      idea: [
        'Look at the primes without a partner from the beginning of the row up to each place. A stretch is a square exactly when this set is the same in front of it and behind it: then all that changed in between came in pairs.',
        'Comparing sets takes long, so press each into one number. Every prime gets a large random number, and a set is the XOR of the numbers in it. XOR forgets whatever comes twice, and that is the rule we need.',
        'Count in a map how often each total came. Every earlier place with the same total is the front of one more square stretch.',
      ],
      right: 'If a stretch is a square, each random number goes in an even number of times, and the total is the same as before. If some primes are left over, the XOR of their random numbers would have to be 0. With 64 bits that happens once in 18 quintillion cases, and there are only 5 billion stretches.',
      use: 'The best way here. XOR of random numbers fits wherever things count only as odd or even.',
      views: { factors: { type: 'row', label: 'factors' }, number: { type: 'map', label: 'prime → its random number' }, odds: { type: 'grid', label: 'odd primes, and the XOR of their numbers' } },
      *steps({ factors }) {
        const n = factors.length, primes = allPrimes(factors), { number, totals } = rolled(factors), odds = oddsOf(factors), seen = new Map([[0, 1]]), known = new Map(), top = Math.max(...factors)
        let count = 0
        const draw = (upTo, tone = {}) => ({ top: range(0, n + 1), left: [...primes, 'XOR'], rows: [...primes.map((p) => odds.map((odd, i) => (i <= upTo ? (odd.has(p) ? 1 : 0) : ''))), totals.map((x, i) => (i <= upTo ? x : ''))], tone })
        const column = (i) => range(0, primes.length + 1).map((row) => [row, i])
        yield { at: 'sieve', say: `Note for every number up to ${top} its smallest prime factor. With that table each factor is taken apart in a few divisions.`, vars: { top }, factors: { cells: factors }, number: { pairs: [] }, odds: draw(-1) }
        yield { at: 'begin', say: 'In front of the first machine no prime is odd. The total is 0, and that came once.', vars: { total: 0, count }, factors: { cells: factors }, number: { pairs: [] }, odds: draw(0, { now: column(0) }) }
        for (const i of range(1, n + 1)) {
          const x = factors[i - 1], all = primesOf(x), fresh = [...new Set(all)].filter((p) => !known.has(p)), before = seen.get(totals[i]) ?? 0, equal = range(0, i).filter((j) => totals[j] === totals[i])
          for (const p of fresh) known.set(p, number.get(p))
          count += before
          seen.set(totals[i], before + 1)
          const apart = !all.length ? '1 has no primes' : all.length === 1 ? `${x} is a prime` : `${x} = ${all.join(' · ')}${oddPrimes(x).length < new Set(all).size ? ', and pairs cancel out' : ''}`
          yield {
            at: [...(fresh.length ? ['roll'] : []), ...(all.length ? ['flip'] : []), 'count'], say: `${apart}. The total is ${totals[i]}. ${before ? `It came ${times(before)} before: ${stretches(before)} ending here` : 'That is new'}.`, vars: { total: totals[i], count },
            factors: { cells: factors, tone: { now: [i - 1] } }, number: { pairs: [...known], tone: { now: [...new Set(all)] } }, odds: draw(i, before ? { good: [...equal, i].flatMap(column) } : { now: column(i) }),
          }
        }
        yield { at: 'end', say: `Each pair of equal columns is one square stretch: ${count} in all.`, vars: { count }, factors: { cells: factors }, number: { pairs: [...known] }, odds: draw(n) }
        return count
      },
      code: {
        python: `
import random

def square_stretches(factors):
    top = max(factors)                             #@ sieve
    least = list(range(top + 1))                   #@ sieve
    for p in range(2, int(top ** 0.5) + 1):        #@ sieve
        if least[p] == p:
            for multiple in range(p * p, top + 1, p):
                if least[multiple] == multiple:
                    least[multiple] = p
    number, seen = {}, {0: 1}                      #@ begin
    total = count = 0                              #@ begin
    for x in factors:
        while x > 1:
            p = least[x]                           #@ flip
            if p not in number:
                number[p] = random.getrandbits(64) #@ roll
            total ^= number[p]                     #@ flip
            x //= p                                #@ flip
        before = seen.get(total, 0)                #@ count
        count += before                            #@ count
        seen[total] = before + 1                   #@ count
    return count                                   #@ end
`,
        js: `
function squareStretches(factors) {
  let top = 1;                                     //@ sieve
  for (const x of factors) top = Math.max(top, x); //@ sieve
  const least = new Int32Array(top + 1).map((_, i) => i);  //@ sieve
  for (let p = 2; p * p <= top; p++) {             //@ sieve
    if (least[p] !== p) continue;
    for (let multiple = p * p; multiple <= top; multiple += p) {
      if (least[multiple] === multiple) least[multiple] = p;
    }
  }
  // XOR works on 32 bits here, so each prime gets two numbers, of 32 and 21 bits
  const roll = (bits) => Math.floor(Math.random() * 2 ** bits);
  const number = new Map(), seen = new Map([[0, 1]]);      //@ begin
  let high = 0, low = 0, count = 0;                //@ begin
  for (let x of factors) {
    while (x > 1) {
      const p = least[x];                          //@ flip
      if (!number.has(p)) number.set(p, [roll(32), roll(21)]);     //@ roll
      const [a, b] = number.get(p);                //@ flip
      high ^= a;                                   //@ flip
      low ^= b;                                    //@ flip
      x /= p;                                      //@ flip
    }
    const total = (high >>> 0) * 2 ** 21 + low;    //@ count
    const before = seen.get(total) ?? 0;           //@ count
    count += before;                               //@ count
    seen.set(total, before + 1);                   //@ count
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long squareStretches(int[] factors) {
    int top = 1;                                   //@ sieve
    for (int x : factors) top = Math.max(top, x);  //@ sieve
    int[] least = new int[top + 1];                //@ sieve
    for (int i = 0; i <= top; i++) least[i] = i;   //@ sieve
    for (int p = 2; p * p <= top; p++) {           //@ sieve
      if (least[p] != p) continue;
      for (int multiple = p * p; multiple <= top; multiple += p) {
        if (least[multiple] == multiple) least[multiple] = p;
      }
    }
    SplittableRandom random = new SplittableRandom();      //@ begin
    long[] number = new long[top + 1];             //@ begin
    Map<Long, Integer> seen = new HashMap<>();     //@ begin
    seen.put(0L, 1);                               //@ begin
    long total = 0, count = 0;                     //@ begin
    for (int x : factors) {
      while (x > 1) {
        int p = least[x];                          //@ flip
        if (number[p] == 0) number[p] = random.nextLong(); //@ roll
        total ^= number[p];                        //@ flip
        x /= p;                                    //@ flip
      }
      int before = seen.getOrDefault(total, 0);    //@ count
      count += before;                             //@ count
      seen.put(total, before + 1);                 //@ count
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdint>
#include <numeric>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

long long squareStretches(const vector<int>& factors) {
  int top = *max_element(factors.begin(), factors.end());  //@ sieve
  vector<int> least(top + 1);                      //@ sieve
  iota(least.begin(), least.end(), 0);             //@ sieve
  for (int p = 2; p * p <= top; p++) {             //@ sieve
    if (least[p] != p) continue;
    for (int multiple = p * p; multiple <= top; multiple += p) {
      if (least[multiple] == multiple) least[multiple] = p;
    }
  }
  mt19937_64 random(random_device{}());            //@ begin
  vector<uint64_t> number(top + 1);                //@ begin
  unordered_map<uint64_t, int> seen = {{0, 1}};    //@ begin
  uint64_t total = 0;                              //@ begin
  long long count = 0;                             //@ begin
  for (int x : factors) {
    while (x > 1) {
      int p = least[x];                            //@ flip
      if (!number[p]) number[p] = random();        //@ roll
      total ^= number[p];                          //@ flip
      x /= p;                                      //@ flip
    }
    count += seen[total]++;                        //@ count
  }
  return count;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes each prime of a factor only once',
      js: `
function squareStretches(factors) {
  const seen = new Map([["", 1]]), odd = new Set();
  let count = 0;
  for (let x of factors) {
    for (let d = 2; x > 1; d = d * d > x ? x : d + 1) {
      if (x % d) continue;
      while (x % d === 0) x /= d;
      if (!odd.delete(d)) odd.add(d);
    }
    const key = [...odd].sort().join(" ");
    count += seen.get(key) ?? 0;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Multiplies and takes the root',
      js: `
function squareStretches(factors) {
  let count = 0;
  for (let left = 0; left < factors.length; left++) {
    let product = 1;
    for (let right = left; right < factors.length; right++) {
      product *= factors[right];
      if (Number.isInteger(Math.sqrt(product))) count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the empty beginning',
      js: `
function squareStretches(factors) {
  const seen = new Map(), odd = new Set();
  let count = 0;
  for (let x of factors) {
    for (let d = 2; x > 1; d++) while (x % d === 0) { x /= d; if (!odd.delete(d)) odd.add(d); }
    const key = [...odd].sort().join(" ");
    count += seen.get(key) ?? 0;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Joins the primes themselves',
      js: `
function squareStretches(factors) {
  const seen = new Map([[0, 1]]);
  let total = 0, count = 0;
  for (let x of factors) {
    for (let d = 2; x > 1; d++) while (x % d === 0) { x /= d; total ^= d; }
    count += seen.get(total) ?? 0;
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Does not take 1 for a square',
      js: `
function squareStretches(factors) {
  let count = 0;
  for (let left = 0; left < factors.length; left++) {
    const odd = new Set();
    let any = false;
    for (let right = left; right < factors.length; right++) {
      let x = factors[right];
      for (let d = 2; x > 1; d++) while (x % d === 0) { x /= d; any = true; if (!odd.delete(d)) odd.add(d); }
      if (any && odd.size === 0) count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function squareStretches(factors) {
  const known = new Map(), number = new Map(), seen = new Map([[0, 1]]);
  let high = 0, low = 0, count = 0;
  for (const factor of factors) {
    if (!known.has(factor)) {
      let x = factor, a = 0, b = 0;
      for (let d = 2; x > 1; d = d * d > x ? x : d + 1) while (x % d === 0) {
        if (!number.has(d)) number.set(d, [Math.floor(Math.random() * 2 ** 32), Math.floor(Math.random() * 2 ** 21)]);
        x /= d;
        a ^= number.get(d)[0];
        b ^= number.get(d)[1];
      }
      known.set(factor, [a, b]);
    }
    high ^= known.get(factor)[0];
    low ^= known.get(factor)[1];
    const total = (high >>> 0) * 2 ** 21 + low, before = seen.get(total) ?? 0;
    count = (count + before) | 0;
    seen.set(total, before + 1);
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Working out the product', text: 'These six primes already give 24 digits. Numbers of 64 bits overflow, and a rounded product can look like a square when it is none. Count the primes, and no product is needed.', wrong: 'Multiplies and takes the root', shows: { factors: [9931, 9871, 9643, 9833, 9679, 9829] } },
    { title: 'Overlooking a prime that comes twice in a factor', text: 'In 12 = 2 · 2 · 3 the two 2 are partners already, only the 3 is open. Whoever asks just which primes divide 12 keeps a 2 too much.', wrong: 'Takes each prime of a factor only once', shows: { factors: [12, 3] } },
    { title: 'Using the primes as their own numbers', text: 'The XOR of 2, 5 and 7 is 0, although all three are left over. Small numbers meet like that all the time, large random ones do not.', wrong: 'Joins the primes themselves', shows: { factors: [2, 5, 7] } },
    { title: 'Forgetting the beginning of the row', text: 'A stretch can begin with the first machine. So the total 0 has come once before anything was read.', wrong: 'Forgets the empty beginning', shows: { factors: [5, 3, 15] } },
    { title: 'Counting with 32 bits', text: 'If all factors are squares, every one of the 5,000,050,000 stretches counts. That is more than twice of what fits into 32 bits with a sign.' },
  ],
  questions: [
    { q: 'Why XOR here, when sums are better for other questions?', a: 'Because here a pair shall vanish. Under XOR a number joined with itself is 0, and that is exactly how two equal primes behave in a square. Where it matters how often something comes, a sum is right.' },
    { q: 'Is there a way without random numbers?', a: 'Yes, if all primes are small: give each of them a bit of its own and count equal patterns. With the 168 primes below 1,000 that are six numbers of 32 bits. Larger primes come at most once in a factor, but there are 78,330 of them, and that is where random numbers help.' },
    { q: 'How would it work for cubes?', a: 'Then each prime counts modulo 3. XOR no longer fits. Keep for every prime its count from 0 to 2, and add its random number once for each, so that three times the same prime goes back to 0.' },
    { q: 'Why does the JavaScript solution use two numbers for each prime?', a: 'XOR cuts to 32 bits there. With 5 billion stretches some would agree by accident. Two numbers with 53 bits together still fit exactly into one key, and then a wrong hit comes about once in two million runs.' },
  ],
  related: ['count-stretches-with-given-xor', 'smallest-prime-factor-of-every-number', 'stretches-in-which-each-value-occurs-exactly-three-times', 'longest-stretch-that-can-become-a-palindrome', 'do-two-beginnings-hold-the-same-values'],
}
