const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const common = (a, b) => (b ? common(b, a % b) : a)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { while (n > 2 && !isPrime(n)) n--; return Math.max(n, 1) }
const WIDE = 6
const inRows = (n) => range(0, Math.ceil(n / WIDE)).map((r) => range(r * WIDE + 1, Math.min(n, r * WIDE + WIDE) + 1))
const spots = (list) => list.map((k) => [Math.floor((k - 1) / WIDE), (k - 1) % WIDE])

export default {
  rank: 384,
  title: 'Count the numbers without a common factor',
  known: ["Euler's totient function"],
  also: ['euler totient', 'phi function', 'count coprime numbers', 'relatively prime numbers up to n'],
  level: 'medium',
  sections: ['number-theory'],
  tags: ['maths', 'primes', 'counting', 'remainders'],
  topics: ['sieve'],
  about: 'How many numbers from 1 to n have no factor above 1 in common with n, for n up to a trillion?',

  task: [
    'A ring has `n` lamps. A light begins at one lamp and always jumps `k` lamps further. With 18 lamps and jumps of 5 it comes to every lamp before it is back at the start. With jumps of 4 it only ever sees half of them, because 4 and 18 can both be divided by 2.',
    'The light reaches all lamps exactly when `k` and `n` have no common factor above 1. You get `n`. Return how many jumps `k` from 1 to `n` are of this kind. For `n` = 1 the answer is 1.',
  ],
  call: {
    name: 'fullRounds',
    takes: { n: { type: 'long', label: 'Lamps in the ring', min: 1, max: 1000000000000, most: 60 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 18 }, out: 6, why: '1, 5, 7, 11, 13 and 17 have nothing in common with 18. The 4 does not divide 18, but it shares the 2.' },
    { in: { n: 7 }, out: 6, why: '7 is prime, so the numbers 1 to 6 all fit. Only the 7 itself does not.' },
    { in: { n: 30 }, out: 8, why: '30 is 2 · 3 · 5. Left are 1, 7, 11, 13, 17, 19, 23 and 29. All but the 1 are prime here, but that is chance.' },
    { in: { n: 1 }, out: 1, why: '1 and 1 have only the factor 1 in common, so the 1 counts.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000', so: 'Looking at every k is out of reach. Finding the primes of n takes a million steps at most.' },
  ],
  hints: [
    'Do not ask a single k. Ask a prime factor p of n: how many of the numbers from 1 to n are lost because of it?',
    'With 18 the multiples of 2 and the multiples of 3 are lost. If you subtract both, what happens to the 6, the 12 and the 18?',
    'After the multiples of 2 are gone, which part of the remaining numbers is divisible by 3? Compare it with the part before.',
  ],
  asks: {
    views: { ring: { type: 'graph', label: 'the lamps, and the way of the light' } },
    *steps({ n }) {
      // A ring of 10 is drawn: 18 lamps find no room on a phone
      const small = 10, lamps = range(0, small), fit = range(1, n + 1).filter((k) => common(k, n) === 1)
      const pos = lamps.map((i) => [Math.sin((2 * Math.PI * i) / small), -Math.cos((2 * Math.PI * i) / small)])
      const draw = (say, k, tone) => {
        const seen = k ? lamps.filter((i) => i % common(k, small) === 0) : [0], jumps = k ? seen.map((i) => [i, (i + k) % small]) : []
        return { say, vars: { k: k || '' }, ring: { nodes: lamps, edges: jumps, pos, tone: { [tone]: seen, ...(k && { gone: lamps.filter((i) => !seen.includes(i)) }) }, paths: { [tone]: jumps } } }
      }
      yield draw('Look at a small ring first, with 10 lamps. The light begins at lamp 0.', 0, 'now')
      yield draw('Jumps of 3 lead to 3, 6, 9, then over the 0 to 2, and so on. All 10 lamps get their turn, so the 3 counts.', 3, 'good')
      yield draw('With 4 the light is back at 0 after 5 jumps. The odd lamps stay dark, because 2 divides both the 4 and the 10.', 4, 'bad')
      yield draw('Jumps of 5 see only two lamps, because 5 divides both numbers. For 10 lamps the 1, 3, 7 and 9 count, that is 4 in all.', 5, 'bad')
      yield draw(`Jumps of 7 reach all 10 lamps too. With ${n} lamps the jumps ${listed(fit)} reach every lamp. Return how many these are: ${fit.length}.`, 7, 'good')
    },
  },
  cases: [
    { name: 'Two lamps', in: { n: 2 } },
    { name: 'Square of a prime', in: { n: 25 } },
    { name: 'A power of two', in: { n: 32 } },
    { name: 'Three different primes', in: { n: 42 } },
    { name: 'The last prime is above the root', in: { n: 58 } },
    { name: 'A large prime', in: { n: 99991 } },
    { name: 'Two large primes', in: { n: 1022117 } },
    { name: 'Six different primes', in: { n: 30030 } },
    { name: 'Primes that come several times', in: { n: 129600 } },
  ],
  large: [1000000, 200560490130, 1000000000000],
  random: (r, n) => ({ n: n ?? r.int(1, 60) }),
  worst: (n) => ({ n: primeUpTo(n) }),

  approaches: [
    {
      id: 'ask-every-jump',
      name: 'Find the common divisor for each number',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'For each k from 1 to n the greatest common divisor is worked out, with at most about log n divisions.',
      idea: ['Take each number from 1 to `n` and find the largest number that divides both it and `n`. If that is 1, the number counts. The largest common divisor comes from the old rule of Euclid: replace the larger number by the rest of the division until the rest is 0.'],
      right: 'If two numbers have any common factor above 1, their greatest common divisor is above 1 too. So a result of 1 means that there is none. Every number is asked once, and the task wants nothing else.',
      use: 'For `n` up to some million, or to check a faster way.',
      views: { jumps: { type: 'grid', label: 'numbers from 1 to n' } },
      *steps({ n }) {
        const rows = inRows(n), fit = [], out = []
        for (let k = 1; k <= n; k++) {
          const g = common(k, n)
          yield { at: ['ask', ...(g === 1 ? ['fits'] : [])], say: g === 1 ? `The largest common divisor of ${k} and ${n} is 1. So ${k} counts, that makes ${fit.length + 1}.` : `${k} and ${n} can both be divided by ${g}. So ${k} does not count.`, vars: { k, divisor: g, count: fit.length + (g === 1) }, jumps: { rows, tone: { good: spots([...fit, ...(g === 1 ? [k] : [])]), gone: spots(out), ...(g > 1 && { bad: spots([k]) }) } } }
          ;(g === 1 ? fit : out).push(k)
        }
        yield { at: 'end', say: `All numbers up to ${n} have been asked. The count is ${fit.length}.`, vars: { count: fit.length }, jumps: { rows, tone: { good: spots(fit), gone: spots(out) } } }
        return fit.length
      },
      code: {
        python: `
def common_divisor(a, b):
    while b > 0:
        a, b = b, a % b
    return a

def full_rounds(n):
    count = 0
    for k in range(1, n + 1):
        if common_divisor(k, n) == 1:        #@ ask
            count += 1                       #@ fits
    return count                             #@ end
`,
        js: `
function commonDivisor(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function fullRounds(n) {
  let count = 0;
  for (let k = 1; k <= n; k++) {
    if (commonDivisor(k, n) === 1) {         //@ ask
      count++;                               //@ fits
    }
  }
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static long commonDivisor(long a, long b) {
    while (b > 0) {
      long rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static long fullRounds(long n) {
    long count = 0;
    for (long k = 1; k <= n; k++) {
      if (commonDivisor(k, n) == 1) {        //@ ask
        count++;                             //@ fits
      }
    }
    return count;                            //@ end
  }
}
`,
        cpp: `
long long commonDivisor(long long a, long long b) {
  while (b > 0) {
    long long rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

long long fullRounds(long long n) {
  long long found = 0;
  for (long long k = 1; k <= n; k++) {
    if (commonDivisor(k, n) == 1) {          //@ ask
      found++;                               //@ fits
    }
  }
  return found;                              //@ end
}
`,
      },
    },
    {
      id: 'subtract-and-add-back',
      name: 'Subtract the multiples, add back the doubles',
      time: 'O(√n)', space: 'O(1)',
      cost: 'Finding the primes takes √n divisions at most. The list of parts doubles with each prime, but below a trillion no number has more than 11 different ones, so it has at most 2,048 entries.',
      idea: [
        'A number has something in common with 18 if 2 or 3 divides it. From 1 to 18 there are 18 / 2 = 9 multiples of 2 and 18 / 3 = 6 multiples of 3. Subtract both.',
        'But 6, 12 and 18 are multiples of both and were taken away twice. So add 18 / 6 = 3 back. With a third prime the correction needs a correction itself, and so on. A list of parts keeps the books: for each new prime every part so far is divided by it and joins the list with the opposite sign.',
      ],
      right: [
        'Look at a number that is divisible by exactly two of the primes, `p` and `q`. It is counted once in `n`, subtracted with the multiples of `p` and with those of `q`, and added back with the multiples of `p · q`. That is 1 - 1 - 1 + 1 = 0.',
        'It is the same with more primes: every new prime takes each entry that belongs to the number and adds one with the opposite sign, so together they are 0. Only numbers without any of the primes keep their single 1.',
      ],
      use: 'When you count up to another bound `m` instead of `n`. Begin with `m` as the first part, take the primes from `n`, and round every part towards zero. The shorter way fails there.',
      views: { jumps: { type: 'grid', label: 'numbers from 1 to n' }, parts: { type: 'row', label: 'parts to add up', index: false } },
      *steps({ n }) {
        const rows = inRows(n), all = range(1, n + 1), parts = [n], primes = []
        let rest = n, p = 2
        const draw = (at, say, tone, tones, vars) => ({ at, say, vars, jumps: { rows, tone }, parts: { cells: parts, tone: tones } })
        const sum = () => parts.reduce((a, b) => a + b, 0)
        const strike = (q, at) => {
          const hit = all.filter((k) => k % q === 0), twice = hit.filter((k) => primes.some((x) => k % x === 0)), old = parts.length
          parts.push(...parts.map((x) => -x / q))
          primes.push(q)
          return draw(at, `${q} is a prime factor. Take away its ${hit.length} multiple${hit.length === 1 ? '' : 's'}${twice.length ? `, and add the ${twice.length} back that ${twice.length > 1 ? 'were' : 'was'} gone already` : ''}. The parts add up to ${sum()}.`, { gone: spots(all.filter((k) => primes.slice(0, -1).some((x) => k % x === 0))), bad: spots(hit), ...(twice.length && { pair: spots(twice) }) }, { now: range(old, parts.length) }, { n: rest, p, sum: sum() })
        }
        yield draw('begin', `Begin with all ${n} number${n === 1 ? '' : 's'}. That is the first part.`, { now: spots(all) }, { now: [0] }, { n, sum: n })
        for (; p * p <= rest; p++) {
          if (rest % p) { yield draw('look', `${p} does not divide ${rest}. No number is lost because of it.`, { gone: spots(all.filter((k) => primes.some((x) => k % x === 0))) }, {}, { n: rest, p, sum: sum() }); continue }
          yield strike(p, 'strike')
          while (rest % p === 0) rest /= p
        }
        if (rest > 1) yield strike(rest, 'last')
        const left = all.filter((k) => common(k, n) === 1)
        yield draw('end', `No further prime is in ${n}. ${parts.length > 1 ? `${parts.length > 8 ? 'All parts together' : parts.map((x, i) => (i ? `${x < 0 ? '-' : '+'} ${Math.abs(x)}` : x)).join(' ')} give${parts.length > 8 ? '' : 's'} ${sum()}` : `Nothing is taken away, the count is ${sum()}`}.`, { good: spots(left) }, { good: range(0, parts.length) }, { sum: sum() })
        return sum()
      },
      code: {
        python: `
def full_rounds(n):
    parts = [n]                              #@ begin
    p = 2
    while p * p <= n:                        #@ look
        if n % p == 0:
            parts += [-(x // p) for x in parts]   #@ strike
            while n % p == 0:
                n //= p
        p += 1
    if n > 1:
        parts += [-(x // n) for x in parts]  #@ last
    return sum(parts)                        #@ end
`,
        js: `
function fullRounds(n) {
  const parts = [n];                         //@ begin
  for (let p = 2; p * p <= n; p++) {         //@ look
    if (n % p !== 0) continue;
    parts.push(...parts.map((x) => -x / p)); //@ strike
    while (n % p === 0) n /= p;
  }
  if (n > 1) parts.push(...parts.map((x) => -x / n));   //@ last
  return parts.reduce((sum, x) => sum + x, 0);   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void takeAway(List<Long> parts, long p) {
    int old = parts.size();
    for (int i = 0; i < old; i++) parts.add(-parts.get(i) / p);
  }

  static long fullRounds(long n) {
    List<Long> parts = new ArrayList<>();
    parts.add(n);                            //@ begin
    for (long p = 2; p * p <= n; p++) {      //@ look
      if (n % p != 0) continue;
      takeAway(parts, p);                    //@ strike
      while (n % p == 0) n /= p;
    }
    if (n > 1) takeAway(parts, n);           //@ last
    long sum = 0;
    for (long x : parts) sum += x;           //@ end
    return sum;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void takeAway(vector<long long>& parts, long long p) {
  int old = parts.size();
  for (int i = 0; i < old; i++) parts.push_back(-parts[i] / p);
}

long long fullRounds(long long n) {
  vector<long long> parts = {n};             //@ begin
  for (long long p = 2; p * p <= n; p++) {   //@ look
    if (n % p != 0) continue;
    takeAway(parts, p);                      //@ strike
    while (n % p == 0) n /= p;
  }
  if (n > 1) takeAway(parts, n);             //@ last
  long long sum = 0;
  for (long long x : parts) sum += x;        //@ end
  return sum;                                //@ end
}
`,
      },
    },
    {
      id: 'shrink-by-each-prime',
      name: 'Shrink the count once for each prime',
      time: 'O(√n)', space: 'O(1)',
      cost: 'At most √n divisions, when n is prime. Each prime found makes the rest smaller, and the count itself is one subtraction for each prime.',
      idea: [
        'After the multiples of 2 are gone, 9 numbers are left for 18: 1, 3, 5, 7 and so on. How many of them can be divided by 3? The 3, the 9 and the 15, that is again every third one.',
        'So there is nothing to correct. For each prime `p` the count loses its `p`-th part: `count -= count / p`. Whether a prime is in `n` once or five times makes no difference, only its first find counts.',
      ],
      right: [
        'Why is it again every third one? Lay the numbers from 1 to `n` in rows as long as the product of the primes used so far. In every row the same places are left over. Going down such a column the number grows by the row length each time, and 3 does not divide this length.',
        'So of three numbers below each other exactly one is a multiple of 3, whatever was taken away before. That holds for every prime of `n`, because the number of rows is a multiple of it.',
      ],
      use: 'Always, when a single `n` is given and you count up to `n` itself.',
      views: { jumps: { type: 'grid', label: 'numbers from 1 to n' } },
      *steps({ n }) {
        const rows = inRows(n), all = range(1, n + 1), primes = []
        let rest = n, p = 2, count = n
        const lost = () => all.filter((k) => primes.some((x) => k % x === 0))
        const draw = (at, say, tone, vars) => ({ at, say, vars: { ...vars, count }, jumps: { rows, tone } })
        const shrink = (q, at, why) => {
          const before = count, gone = lost(), hit = all.filter((k) => k % q === 0 && !gone.includes(k))
          count -= count / q
          primes.push(q)
          return draw(at, `${why} Of the ${before} numbers that are left, ${q === 2 ? 'every other one' : `one in ${q}`} is a multiple of ${q}. ${before} - ${before / q} is ${count}.`, { gone: spots(gone), bad: spots(hit) }, { n: rest, p })
        }
        yield draw('begin', `Begin with the count ${n}, as if every number were fine. Then take off those that share a prime with ${n}.`, { now: spots(all) }, { n })
        for (; p * p <= rest; p++) {
          if (rest % p) { yield draw('look', `${p} does not divide ${rest}. The count stays ${count}.`, { gone: spots(lost()) }, { n: rest, p }); continue }
          yield shrink(p, 'shrink', `${p} divides ${rest}.`)
          const before = rest
          while (rest % p === 0) rest /= p
          yield draw('out', `Take every ${p} out of ${before}, and ${rest} is left. That way ${p} is used only once.`, { gone: spots(lost()) }, { n: rest, p })
        }
        if (rest > 1) yield shrink(rest, 'last', `${p} · ${p} is above ${rest}, so ${rest} is the last prime.`)
        yield draw('end', n === 1 ? '1 has no prime factor. The count stays 1.' : `All primes of ${n} have had their share: ${listed(primes)}. The count is ${count}.`, { good: spots(all.filter((k) => common(k, n) === 1)), gone: spots(lost()) }, {})
        return count
      },
      code: {
        python: `
def full_rounds(n):
    count = n                                #@ begin
    p = 2
    while p * p <= n:                        #@ look
        if n % p == 0:
            count -= count // p              #@ shrink
            while n % p == 0:
                n //= p                      #@ out
        p += 1
    if n > 1:
        count -= count // n                  #@ last
    return count                             #@ end
`,
        js: `
function fullRounds(n) {
  let count = n;                             //@ begin
  for (let p = 2; p * p <= n; p++) {         //@ look
    if (n % p !== 0) continue;
    count -= count / p;                      //@ shrink
    while (n % p === 0) n /= p;              //@ out
  }
  if (n > 1) count -= count / n;             //@ last
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static long fullRounds(long n) {
    long count = n;                          //@ begin
    for (long p = 2; p * p <= n; p++) {      //@ look
      if (n % p != 0) continue;
      count -= count / p;                    //@ shrink
      while (n % p == 0) n /= p;             //@ out
    }
    if (n > 1) count -= count / n;           //@ last
    return count;                            //@ end
  }
}
`,
        cpp: `
long long fullRounds(long long n) {
  long long left = n;                        //@ begin
  for (long long p = 2; p * p <= n; p++) {   //@ look
    if (n % p != 0) continue;
    left -= left / p;                        //@ shrink
    while (n % p == 0) n /= p;               //@ out
  }
  if (n > 1) left -= left / n;               //@ last
  return left;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the numbers that do not divide n',
      js: `
function fullRounds(n) {
  if (n === 1) return 1;
  let count = 1;
  for (let k = 2; k <= Math.min(n, 1e7); k++) if (n % k !== 0) count++;
  return count;
}
`,
    },
    {
      name: 'Forgets the last prime that is left over',
      js: `
function fullRounds(n) {
  let count = n;
  for (let p = 2; p * p <= n; p++) {
    if (n % p !== 0) continue;
    count -= count / p;
    while (n % p === 0) n /= p;
  }
  return count;
}
`,
    },
    {
      name: 'Shrinks the count again when a prime comes twice',
      js: `
function fullRounds(n) {
  let count = n;
  for (let p = 2; p * p <= n; p++) {
    while (n % p === 0) { count -= Math.floor(count / p); n /= p; }
  }
  if (n > 1) count -= Math.floor(count / n);
  return count;
}
`,
    },
    {
      name: 'Subtracts the multiples of each prime from n and adds nothing back',
      js: `
function fullRounds(n) {
  let count = n, rest = n;
  for (let p = 2; rest > 1; p++) {
    if (p * p > rest) p = rest;
    if (rest % p !== 0) continue;
    count -= n / p;
    while (rest % p === 0) rest /= p;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up “does not divide” and “nothing in common”', text: '4 does not divide 18, but both are even. What counts is whether any number above 1 divides both, not whether one divides the other.', wrong: 'Counts the numbers that do not divide n', shows: { n: 18 } },
    { title: 'Forgetting the last prime', text: 'The loop ends at the root of what is left. For 18 a 2 and two threes come out, but for 58 the 29 is still there when the loop is over. If the rest is above 1, it is a prime and has to shrink the count too.', wrong: 'Forgets the last prime that is left over', shows: { n: 58 } },
    { title: 'Using the same prime twice', text: '18 is 2 · 3 · 3. The multiples of 3 can be taken away only once. The second 3 adds no new multiples, so take all copies of a prime out before you go on.', wrong: 'Shrinks the count again when a prime comes twice', shows: { n: 18 } },
    { title: 'Taking the shares from n instead of from the rest', text: '18 - 9 - 6 is 3, but 6 is right. The numbers 6, 12 and 18 were subtracted twice. Either add them back, or take the third from the 9 that are left.', wrong: 'Subtracts the multiples of each prime from n and adds nothing back', shows: { n: 18 } },
    { title: 'Multiplying with 1 - 1 / p', text: 'The formula is often written as a product of such fractions. Worked out with a decimal point it can miss the whole number by a tiny bit. `count - count / p` stays exact, because `p` always divides the count at that moment.' },
  ],
  questions: [
    { q: 'Why does p always divide the count without a rest?', a: 'At the beginning the count is `n`, a multiple of all its primes. Taking away the share of another prime `q` leaves `count / q * (q - 1)`. The copies of `p` in the count are still there, since `q` is a different prime.' },
    { q: 'What is the answer for a prime number?', a: 'Always `n - 1`. No number below a prime shares a factor with it, and only the prime itself drops out. For two different primes multiplied it is `(p - 1) * (q - 1)`.' },
    { q: 'What is this count used for?', a: 'For shortening huge powers: if `a` and `n` have nothing in common, `a` to the power of this count leaves the rest 1 when divided by `n`. The RSA method for encrypting messages is built on that.' },
    { q: 'How do I get the count for all numbers up to n?', a: 'Not one by one. Begin with `count[k] = k` for all numbers. Then go through the primes as in a sieve, and for every multiple `k` of `p` subtract `count[k] / p`. That takes O(n log log n) steps.' },
  ],
  related: ['split-a-number-into-primes', 'greatest-common-divisor', 'all-divisors-of-a-number'],
}
