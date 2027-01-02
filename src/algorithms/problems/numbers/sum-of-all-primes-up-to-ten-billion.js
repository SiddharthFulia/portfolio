const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (x) => { if (x < 2) return false; for (let d = 2; d * d <= x; d++) if (x % d === 0) return false; return true }
const sum = (list) => list.reduce((a, b) => a + b, 0)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const root = (n) => Math.floor(Math.sqrt(n))

// The stones in rows of `wide`, with a name for each tone
const stones = (n, wide, tone, show = () => true) => {
  const rows = range(0, Math.ceil(n / wide)).map((r) => range(r * wide + 1, Math.min(n, (r + 1) * wide) + 1))
  return { rows: rows.map((row) => row.map((x) => (show(x) ? x : ''))), tone: Object.fromEntries(Object.entries(tone).map(([k, f]) => [k, rows.flatMap((row, r) => row.flatMap((x, c) => (f(x) ? [[r, c]] : [])))])) }
}

// The quick way as JavaScript, with the places open where people go wrong
const buckets = ({ start = 'n < 1 ? 0 : n', from = 'let i = 1; i <= end; i++', down = 'let v = root; v >= p * p; v--', end = 'Math.floor(n / (p * p))', before = 'small.low[p - 1]', beforeHigh = 'small.high[p - 1]', answer = 'String(BigInt(large.high[1]) * 1000000000n + BigInt(large.low[1]))' } = {}) => `
function primeLoad(n) {
  const BASE = 1e9, root = Math.floor(Math.sqrt(n));
  const sums = () => ({ high: new Float64Array(root + 2), low: new Float64Array(root + 2) });
  const small = sums(), large = sums();
  const begin = (s, i, v) => {
    const all = BigInt(v) * BigInt(v + 1) / 2n - 1n;
    s.high[i] = Number(all / 1000000000n);
    s.low[i] = Number(all % 1000000000n);
  };
  for (let i = 1; i <= root; i++) {
    begin(small, i, i);
    begin(large, i, Math.floor(n / i));
  }
  const take = (s, i, from, j, p) => {
    const low = s.low[i] - p * (from.low[j] - ${before}), carry = Math.floor(low / BASE);
    s.low[i] = low - carry * BASE;
    s.high[i] += carry - p * (from.high[j] - ${beforeHigh});
  };
  for (let p = 2; p <= root; p++) {
    if (small.low[p] === small.low[p - 1] && small.high[p] === small.high[p - 1]) continue;
    const end = Math.min(root, ${end}), m = Math.floor(n / p);
    for (${from}) {
      if (i * p <= root) take(large, i, large, i * p, p);
      else take(large, i, small, Math.floor(m / i), p);
    }
    for (${down}) take(small, v, small, Math.floor(v / p), p);
  }
  return ${answer};
}
`

export default {
  rank: 25011,
  title: 'Sum of all primes up to ten billion',
  known: ['Legendre\'s formula'],
  also: ['sum of primes below n', 'sum of all primes up to n in sublinear time', 'prime sum for 10^10', 'prime counting without a sieve', 'sieve over the quotients of n'],
  level: 'very hard',
  sections: ['number-theory', 'dp-sequences'],
  parts: { numbers: 'prime-numbers' },
  tags: ['primes', 'dynamic programming', 'maths', 'remainders'],
  topics: [],
  about: 'An artist takes every stone whose number is a prime. How heavy is the load if there are ten billion stones?',

  task: [
    'An artist has a long row of stones. They are numbered from 1 to `n`, and the stone with the number `i` weighs exactly `i` grams. For an exhibition she takes all stones whose number is a prime: 2, 3, 5, 7, 11 and so on.',
    'You get `n`. Return the weight of her whole load in grams, that is the sum of all primes up to `n`. The number 1 is no prime, and `n` itself belongs to the row.',
    'For the largest `n` the sum has 19 digits. JavaScript cannot hold that many in an ordinary number, so the answer is a text in every language, for example `"160"`.',
  ],
  call: {
    name: 'primeLoad',
    takes: { n: { type: 'long', label: 'Number of stones', min: 1, max: 10000000000, most: 40 } },
    gives: 'string',
  },
  time: 2000,
  examples: [
    { in: { n: 34 }, out: '160', why: 'She takes 2, 3, 5, 7, 11, 13, 17, 19, 23, 29 and 31. Together they weigh 160 grams.' },
    { in: { n: 25 }, out: '100', why: 'The nine primes up to 23 make 100. 25 is 5 · 5 and stays where it is.' },
    { in: { n: 1 }, out: '0', why: 'The only stone has the number 1, and 1 is no prime. She takes nothing.' },
  ],
  limits: [
    { is: 'n from 1 to 10,000,000,000', so: 'To cross out ten billion numbers takes half a minute and more, and a list of them needs 10 GB.' },
    { is: 'The sum can have 19 digits', so: '2,220,822,432,581,729,238 still fits into 64 bits with a sign. What is added up on the way may not.', met: ({ n }) => n === 10000000000 },
  ],
  hints: [
    'The sum of ALL numbers from 2 to n is known without a loop. Could you begin with that and take away what is no prime?',
    'Cross out with 2, then with 3, then with 5. When it is the turn of `p`, the numbers that go are `p · k`, and `k` is a number up to `n / p` that is still there. So what goes is `p` times a sum you could know already.',
    'Which sums are needed in all? Up to `n / 2`, `n / 3`, `n / 6` and so on, always up to `n` divided by something and rounded down. There are fewer than `2 · √n` different ones. Keep a sum for each of them.',
  ],
  asks: {
    views: { stones: { type: 'grid', label: 'the stones, and the primes among them' } },
    *steps({ n }) {
      yield { say: '34 stones lie in a row. The number of a stone is also its weight in grams.', vars: { n }, stones: stones(n, 10, {}) }
      yield { say: 'The 7 goes with her: only 1 and 7 divide it. Such a number is a prime.', vars: { n, stone: 7 }, stones: stones(n, 10, { good: (x) => x === 7 }) }
      yield { say: '9 is 3 · 3 and 34 is 2 · 17. They are no primes and stay. The 1 stays too.', vars: { n }, stones: stones(n, 10, { bad: (x) => [1, 9, 34].includes(x) }) }
      yield { say: 'These 11 stones are taken. They weigh 160 grams, so return "160".', vars: { answer: '160' }, stones: stones(n, 10, { good: isPrime }) }
    },
  },
  hidden: [
    { name: 'Two stones', in: { n: 2 }, breaks: 'Leaving out the last stone. The row ends with a prime here, and it belongs to the load.', catches: ['Stops before n'] },
    { name: 'The smallest square', in: { n: 4 }, breaks: 'Beginning to cross out behind p · p. Then the 4 stays in the sum, and it becomes 9 instead of 5.', catches: ['Leaves the squares of primes in'] },
    { name: 'An end below a square', in: { n: 30 }, breaks: 'Letting the 3 work on the sum up to 4. 3 · 3 is above 4, so nothing may go there, and the sum even grows.', catches: ['Also changes sums below p · p'] },
    { name: 'The square of seven', in: { n: 49 }, breaks: 'Ending the work with a strict comparison. Only the 7 removes the 49, and only if 7 · 7 up to n counts.', catches: ['Leaves the squares of primes in'] },
    { name: 'Five thousand stones', in: { n: 5000 }, breaks: 'Changing the small sums before the large ones. A large sum then takes away what was taken from the small one a moment ago.', catches: ['Changes the small sums first', 'Forgets the smaller primes'] },
    { name: 'More than 32 bits', in: { n: 300000 }, breaks: 'Adding up with 32 bits. The load weighs 3,709,507,114 grams, which is more than 2,147,483,647.', catches: ['Adds up with 32 bits'] },
    { name: 'A hundred million stones', size: 100000000, make: 'worst', want: ({ n }) => (n === 100000000 ? '279209790387276' : undefined), breaks: 'Looking for a divisor of each number. For the primes alone that is many billions of divisions.', catches: ['number-by-number', 'Adds up with 32 bits'], near: ['crossed-out-in-blocks'] },
    { name: 'Ten billion stones', size: 10000000000, make: 'worst', want: () => '2220822432581729238', breaks: 'Crossing out every number, even block by block. And adding up in a decimal number: the last digits are lost.', catches: ['number-by-number', 'crossed-out-in-blocks', 'Adds up in a decimal number', 'Adds up with 32 bits'] },
    { name: 'The last stone is a prime', size: 9999999967, make: (r, n) => ({ n }), want: () => '2220822432581729238', breaks: 'Ending one stone too early. 9,999,999,967 is the last prime below ten billion, and all of its weight would be missing.', catches: ['number-by-number', 'crossed-out-in-blocks', 'Stops before n'] },
    { name: 'The square of a large prime', size: 9998200081, make: (r, n) => ({ n: Math.max(2, root(n)) ** 2 }), breaks: 'Stopping just before the root. 9,998,200,081 is 99,991 · 99,991 and has no smaller divisor.', catches: ['number-by-number', 'crossed-out-in-blocks', 'Leaves the squares of primes in'] },
    { name: 'Billions of stones, by chance', size: 10000000000, make: 'random', breaks: 'Every way that touches each stone once.', catches: ['number-by-number', 'crossed-out-in-blocks: python, js, java'], near: ['crossed-out-in-blocks: cpp'] },
  ],
  random: (r, size) => ({ n: size ? r.int(Math.ceil(size / 2), size) : r.int(1, 40) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'number-by-number',
      name: 'Look for a divisor of each number',
      time: 'O(n · √n)', space: 'O(1)',
      cost: 'A prime near n needs √n divisions until it is clear that it is one. Up to 300,000 that is quick, up to ten billion it would take days.',
      idea: [
        'Take one stone after the other. Try whether 2, 3, 4 and so on divide its number. If one does, it is no prime. If none does, the stone goes into the load.',
        'The search may end at the root. If `i` is a product of two numbers, the smaller one of them is not above √i. So when `d · d` is larger than `i`, no divisor will come any more.',
      ],
      right: 'Every number from 2 to n is tested, and the test is exact: a number that is no prime has a divisor between 2 and its root, and all of these are tried. So just the primes are added, each one once.',
      use: 'For a few single numbers, or up to some hundred thousand.',
      views: { stones: { type: 'grid', label: 'stones that were looked at' } },
      *steps({ n }) {
        let total = 0
        yield { at: 'begin', say: 'Nothing is loaded yet. The 1 is no prime, so begin with the 2.', vars: { total }, stones: stones(n, 10, { gone: (x) => x === 1 }) }
        for (let from = 2; from <= n; from = Math.floor((from - 1) / 10 + 1) * 10 + 1) {
          const to = Math.min(n, Math.floor((from - 1) / 10 + 1) * 10), here = range(from, to + 1).filter(isPrime), before = total
          total += sum(here)
          const no = range(from, to + 1).filter((x) => !isPrime(x)), odd = no.find((x) => x % 2) ?? no[0], d = odd && range(2, odd).find((x) => odd % x === 0)
          yield { at: ['divide', ...(here.length ? ['prime'] : [])], say: `${from === to ? from : `${from} to ${to}`}: ${here.length ? `no divisor is found for ${listed(here)}.` : 'each has a divisor.'}${odd ? ` ${odd} can be divided by ${d}.` : ''} ${here.length ? `${before} + ${here.join(' + ')} = ${total}.` : `It stays at ${total}.`}`, vars: { i: to, total }, stones: stones(n, 10, { gone: (x) => x <= to && !isPrime(x), kept: (x) => x < from && isPrime(x), now: (x) => x >= from && x <= to && isPrime(x) }) }
        }
        yield { at: 'end', say: `All stones are tested. The load weighs ${total} ${total === 1 ? 'gram' : 'grams'}.`, vars: { total }, stones: stones(n, 10, { good: isPrime, gone: (x) => !isPrime(x) }) }
        return String(total)
      },
      code: {
        python: `
def prime_load(n):
    total = 0                            #@ begin
    for i in range(2, n + 1):
        d = 2
        while d * d <= i and i % d != 0:   #@ divide
            d += 1                       #@ divide
        if d * d > i:                    #@ divide
            total += i                   #@ prime
    return str(total)                    #@ end
`,
        js: `
function primeLoad(n) {
  let total = 0n;                        //@ begin
  for (let i = 2; i <= n; i++) {
    let d = 2;
    while (d * d <= i && i % d !== 0) {  //@ divide
      d++;                               //@ divide
    }
    if (d * d > i) {                     //@ divide
      total += BigInt(i);                //@ prime
    }
  }
  return String(total);                  //@ end
}
`,
        java: `
class Solution {
  static String primeLoad(long n) {
    long total = 0;                      //@ begin
    for (long i = 2; i <= n; i++) {
      long d = 2;
      while (d * d <= i && i % d != 0) {   //@ divide
        d++;                             //@ divide
      }
      if (d * d > i) {                   //@ divide
        total += i;                      //@ prime
      }
    }
    return Long.toString(total);         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string primeLoad(long long n) {
  long long total = 0;                   //@ begin
  for (long long i = 2; i <= n; i++) {
    long long d = 2;
    while (d * d <= i && i % d != 0) {   //@ divide
      d++;                               //@ divide
    }
    if (d * d > i) {                     //@ divide
      total += i;                        //@ prime
    }
  }
  return to_string(total);               //@ end
}
`,
      },
    },
    {
      id: 'crossed-out-in-blocks',
      name: 'Cross out multiples, one block at a time',
      time: 'O(n log log n)', space: 'O(√n)',
      cost: 'Each number is crossed out two or three times on average. A hundred million take a second or a few, ten billion a hundred times as long. The memory stays small: one block of √n numbers.',
      idea: [
        'Turn it round: do not ask each number for a divisor, but let each prime cross out its multiples. What nobody crosses out is a prime.',
        'A list of ten billion numbers is too long for the memory. But to clear a stretch of the row, only the primes up to the root of `n` are needed. So find these first, and then go through the row in blocks of √n stones. Each block is crossed out, added up and forgotten.',
      ],
      right: 'A number up to `n` that is no prime has a prime divisor up to √n. All of these primes are known before the first block, and each crosses out every multiple in every block. All blocks lie behind the root, so none of the small primes themselves can be lost. What remains is prime.',
      use: 'Up to about a billion, and when the primes themselves are wanted and not only their sum.',
      views: { stones: { type: 'grid', label: 'one block in each row' } },
      *steps({ n }) {
        const r = root(n), primes = range(2, r + 1).filter(isPrime)
        let total = sum(primes)
        const draw = (to, from) => stones(n, Math.max(r, 1), { gone: (x) => x < from && !isPrime(x), kept: (x) => x < from && isPrime(x), bad: (x) => x >= from && x <= to && !isPrime(x), now: (x) => x >= from && x <= to && isPrime(x) })
        yield { at: 'root', say: primes.length ? `The root of ${n} is ${r === Math.sqrt(n) ? r : `between ${r} and ${r + 1}`}. The primes up to ${r} are ${listed(primes)}, with the sum ${total}.` : `The root of ${n} is below 2. So no prime is needed for crossing out.`, vars: { r, total }, stones: draw(0, r + 1) }
        for (let low = r + 1; low <= n; low += r) {
          const high = Math.min(n, low + r - 1), all = range(low, high + 1), stay = all.filter(isPrime), before = total
          total += sum(stay)
          const went = primes.map((p) => [p, all.filter((x) => x % p === 0)]).filter(([, l]) => l.length)
          yield { at: [...(primes.length ? ['cross'] : []), 'add'], say: `${low === high ? low : `${low} to ${high}`}: ${went.length ? `${went.map(([p, l], k) => `${p} crosses ${k ? '' : 'out '}${listed(l)}`).join(', ')}.` : 'nothing is crossed out.'} ${stay.length ? `${listed(stay)} ${stay.length > 1 ? 'stay' : 'stays'}: ${before} + ${stay.join(' + ')} = ${total}.` : 'None stays.'}`, vars: { low, high, total }, stones: draw(high, low) }
        }
        yield { at: 'end', say: `The last block is done. The load weighs ${total} ${total === 1 ? 'gram' : 'grams'}.`, vars: { total }, stones: stones(n, Math.max(r, 1), { good: isPrime, gone: (x) => !isPrime(x) }) }
        return String(total)
      },
      code: {
        python: `
from itertools import compress
from math import isqrt

def prime_load(n):
    r = isqrt(n)
    free = bytearray([1]) * (r + 1)
    primes = []
    for p in range(2, r + 1):            #@ root
        if free[p]:                      #@ root
            primes.append(p)             #@ root
            free[p::p] = bytes(r // p)
    total = sum(primes)                  #@ root
    for low in range(r + 1, n + 1, r):
        high = min(n, low + r - 1)
        block = bytearray([1]) * (high - low + 1)
        for p in primes:
            first = -low % p             #@ cross
            block[first::p] = bytes(len(range(first, len(block), p)))   #@ cross
        total += sum(compress(range(low, high + 1), block))   #@ add
    return str(total)                    #@ end
`,
        js: `
function primeLoad(n) {
  const r = Math.floor(Math.sqrt(n));
  const free = new Uint8Array(r + 1).fill(1), primes = [];
  let total = 0n;
  for (let p = 2; p <= r; p++) {         //@ root
    if (!free[p]) continue;              //@ root
    primes.push(p);                      //@ root
    total += BigInt(p);                  //@ root
    for (let m = p * p; m <= r; m += p) free[m] = 0;
  }
  const block = new Uint8Array(r);
  for (let low = r + 1; low <= n; low += r) {
    const high = Math.min(n, low + r - 1);
    block.fill(1);
    for (const p of primes) {
      for (let m = Math.ceil(low / p) * p; m <= high; m += p) {   //@ cross
        block[m - low] = 0;              //@ cross
      }
    }
    let part = 0;
    for (let x = low; x <= high; x++) if (block[x - low]) part += x;   //@ add
    total += BigInt(part);               //@ add
  }
  return String(total);                  //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static String primeLoad(long n) {
    int r = (int) Math.sqrt(n);
    boolean[] gone = new boolean[r + 1];
    List<Integer> primes = new ArrayList<>();
    long total = 0;
    for (int p = 2; p <= r; p++) {       //@ root
      if (gone[p]) continue;             //@ root
      primes.add(p);                     //@ root
      total += p;                        //@ root
      for (long m = (long) p * p; m <= r; m += p) gone[(int) m] = true;
    }
    boolean[] block = new boolean[r];
    for (long low = r + 1; low <= n; low += r) {
      long high = Math.min(n, low + r - 1);
      Arrays.fill(block, true);
      for (int p : primes) {
        for (long m = (low + p - 1) / p * p; m <= high; m += p) {   //@ cross
          block[(int) (m - low)] = false;   //@ cross
        }
      }
      for (long x = low; x <= high; x++) if (block[(int) (x - low)]) total += x;   //@ add
    }
    return Long.toString(total);         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <string>
#include <vector>
using namespace std;

string primeLoad(long long n) {
  int r = sqrt((double) n);
  vector<char> gone(r + 1, 0);
  vector<int> primes;
  long long total = 0;
  for (int p = 2; p <= r; p++) {         //@ root
    if (gone[p]) continue;               //@ root
    primes.push_back(p);                 //@ root
    total += p;                          //@ root
    for (long long m = (long long) p * p; m <= r; m += p) gone[m] = 1;
  }
  vector<char> block(r);
  for (long long low = r + 1; low <= n; low += r) {
    long long high = min(n, low + r - 1);
    fill(block.begin(), block.end(), 1);
    for (int p : primes) {
      for (long long m = (low + p - 1) / p * p; m <= high; m += p) {   //@ cross
        block[m - low] = 0;              //@ cross
      }
    }
    for (long long x = low; x <= high; x++) if (block[x - low]) total += x;   //@ add
  }
  return to_string(total);               //@ end
}
`,
      },
    },
    {
      id: 'sums-up-to-the-quotients',
      name: 'Cross out sums instead of numbers',
      time: 'O(n^(3/4))', space: 'O(√n)',
      cost: 'For ten billion there are 200,000 sums, and all primes together change them 15.7 million times. The blocks had to touch every stone at least once.',
      idea: [
        'Begin with the sum of all numbers from 2 to `n`. It is known at once: `n · (n + 1) / 2 - 1`. Then take away what 2 crosses out, then 3, then 5, up to the root of `n`. What is left is the sum of the primes.',
        'When the prime `p` comes, all numbers with a smaller divisor are gone already. So `p` crosses out `p · k` for every `k` from `p` up to `n / p` that is still there. Their sum is `p` times the sum of those `k`: what is left up to `n / p`, without the primes below `p`.',
        'So a second sum is needed, up to `n / p`, and for that one others. But they all end at `n` divided by something, rounded down. Keep a sum for each of these ends, and let every prime change all of them, **the largest end first**.',
      ],
      right: [
        'Let `S(v)` be the sum of what is left up to `v` after the primes below `p`. The numbers that `p` removes are `p · k`, where `k` has no divisor below `p`. Such a `k` is at least `p` and at most `v / p`. So they weigh `p · (S(v / p) - S(p - 1))`, because up to `p - 1` only the primes below `p` are left.',
        'The step needs `S(v / p)` as it was before `p`. Since `v / p` is smaller than `v`, going from the largest end to the smallest one never meets a sum that was changed too early. And `n / i`, divided by `p` and rounded down, is `n / (i · p)` rounded down, so this end is in the table.',
        'If `p · p` is above `v`, there is nothing left to cross out up to `v`. So at the end `S(n)` holds the primes and nothing else.',
      ],
      use: 'For the sum or the number of all primes up to a huge limit, when the primes themselves are not needed.',
      views: { sums: { type: 'grid', label: 'sum of what is left up to …' }, stones: { type: 'grid', label: 'stones up to the chosen end' } },
      *steps({ n }) {
        const ends = [...new Set(range(1, n + 1).map((i) => Math.floor(n / i)))].filter((v) => v > 1 || n === 1), S = new Map(ends.map((v) => [v, v * (v + 1) / 2 - 1])), r = root(n), gone = new Set([1])
        const draw = (v, p, tone = 'now') => ({
          sums: { rows: [ends.map((e) => S.get(e))], top: ends, tone: v ? { [tone]: [[0, ends.indexOf(v)]], ...(p ? { pair: [[0, ends.indexOf(Math.floor(v / p))]] } : {}) } : {} },
          stones: stones(n, 10, { ...(v && p ? { bad: (x) => x <= v && !gone.has(x) && x % p === 0 && x > p, kept: (x) => x <= v && !gone.has(x) && (x % p !== 0 || x === p) } : v ? { good: (x) => !gone.has(x) } : {}), gone: (x) => v && x > v }, (x) => !gone.has(x)),
        })
        yield { at: 'begin', say: `The ends are ${n}, divided by 1, 2, 3 and so on, rounded down. First nothing is crossed out: the numbers from 2 to ${n} have the sum ${S.get(n)}.`, vars: { n }, ...draw(0) }
        for (let p = 2; p <= r; p++) {
          if (!isPrime(p)) continue
          const before = S.get(p - 1) ?? 0
          for (const v of ends.filter((e) => e >= p * p)) {
            const q = Math.floor(v / p), old = S.get(v), part = S.get(q) - before
            const picture = draw(v, p)
            S.set(v, old - p * part)
            yield { at: [v > r ? 'large' : 'small'], say: `Up to ${v}: ${p} crosses out ${p} times what is left from ${p} to ${q}. That is ${p} · ${before ? `(${S.get(q)} - ${before})` : part} = ${p * part}, and ${old} - ${p * part} = ${old - p * part}.`, vars: { p, below: before, v }, stones: picture.stones, sums: { ...picture.sums, rows: [ends.map((e) => S.get(e))] } }
          }
          range(p * p, n + 1).forEach((x) => { if (x % p === 0) gone.add(x) })
        }
        yield { at: 'end', say: `${r >= 2 ? `The next prime has a square above ${n}, so nothing else goes.` : 'There is nothing to cross out.'} The primes up to ${n} weigh ${S.get(n)} ${S.get(n) === 1 ? 'gram' : 'grams'}.`, vars: { answer: S.get(n) }, ...draw(n, 0, 'good') }
        return String(S.get(n))
      },
      code: {
        python: `
from math import isqrt

def prime_load(n):
    r = isqrt(n)
    small = [v * (v + 1) // 2 - 1 for v in range(r + 1)]   #@ begin
    large = [0] * (r + 1)                #@ begin
    for i in range(1, r + 1):
        v = n // i
        large[i] = v * (v + 1) // 2 - 1  #@ begin
    for p in range(2, r + 1):
        below = small[p - 1]
        if small[p] == below:
            continue
        m = n // p
        end = min(r, n // (p * p))
        cut = min(end, r // p)
        for i in range(1, cut + 1):
            large[i] -= p * (large[i * p] - below)   #@ large
        for i in range(cut + 1, end + 1):
            large[i] -= p * (small[m // i] - below)   #@ large
        for v in range(r, p * p - 1, -1):
            small[v] -= p * (small[v // p] - below)   #@ small
    return str(large[1])                 #@ end
`,
        js: `
function primeLoad(n) {
  const BASE = 1e9, r = Math.floor(Math.sqrt(n));
  // A sum is high · BASE + low, both parts exact
  const sums = () => ({ high: new Float64Array(r + 1), low: new Float64Array(r + 1) });
  const small = sums(), large = sums();
  const begin = (s, i, v) => {
    const all = BigInt(v) * BigInt(v + 1) / 2n - 1n;
    s.high[i] = Number(all / 1000000000n);
    s.low[i] = Number(all % 1000000000n);
  };
  for (let i = 1; i <= r; i++) {
    begin(small, i, i);                  //@ begin
    begin(large, i, Math.floor(n / i));  //@ begin
  }
  const cross = (s, i, from, j, p) => {
    const low = s.low[i] - p * (from.low[j] - small.low[p - 1]);
    const carry = Math.floor(low / BASE);
    s.low[i] = low - carry * BASE;
    s.high[i] += carry - p * (from.high[j] - small.high[p - 1]);
  };
  for (let p = 2; p <= r; p++) {
    if (small.low[p] === small.low[p - 1] && small.high[p] === small.high[p - 1]) continue;
    const m = Math.floor(n / p), end = Math.min(r, Math.floor(n / (p * p)));
    for (let i = 1; i <= end; i++) {
      if (i * p <= r) cross(large, i, large, i * p, p);   //@ large
      else cross(large, i, small, Math.floor(m / i), p);   //@ large
    }
    for (let v = r; v >= p * p; v--) {
      cross(small, v, small, Math.floor(v / p), p);   //@ small
    }
  }
  return String(BigInt(large.high[1]) * 1000000000n + BigInt(large.low[1]));   //@ end
}
`,
        java: `
class Solution {
  static long all(long v) {
    return v % 2 == 0 ? v / 2 * (v + 1) - 1 : (v + 1) / 2 * v - 1;
  }

  static String primeLoad(long n) {
    int r = (int) Math.sqrt(n);
    long[] small = new long[r + 1], large = new long[r + 1];
    for (int i = 1; i <= r; i++) {
      small[i] = all(i);                 //@ begin
      large[i] = all(n / i);             //@ begin
    }
    for (int p = 2; p <= r; p++) {
      long below = small[p - 1], m = n / p;
      if (small[p] == below) continue;
      long end = Math.min(r, n / ((long) p * p));
      for (int i = 1; i <= end; i++) {
        long rest = (long) i * p <= r ? large[i * p] : small[(int) (m / i)];   //@ large
        large[i] -= p * (rest - below);  //@ large
      }
      for (int v = r; v >= (long) p * p; v--) {
        small[v] -= p * (small[v / p] - below);   //@ small
      }
    }
    return Long.toString(large[1]);      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <string>
#include <vector>
using namespace std;
typedef unsigned long long Sum;

Sum all(Sum v) {
  return v % 2 == 0 ? v / 2 * (v + 1) - 1 : (v + 1) / 2 * v - 1;
}

string primeLoad(long long n) {
  long long r = sqrt((double) n);
  vector<Sum> small(r + 1, 0), large(r + 1, 0);
  for (long long i = 1; i <= r; i++) {
    small[i] = all(i);                   //@ begin
    large[i] = all(n / i);               //@ begin
  }
  for (long long p = 2; p <= r; p++) {
    Sum below = small[p - 1];
    if (small[p] == below) continue;
    long long m = n / p, end = min(r, n / (p * p));
    for (long long i = 1; i <= end; i++) {
      Sum rest = i * p <= r ? large[i * p] : small[m / i];   //@ large
      large[i] -= p * (rest - below);    //@ large
    }
    for (long long v = r; v >= p * p; v--) {
      small[v] -= p * (small[v / p] - below);   //@ small
    }
  }
  return to_string(large[1]);            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Changes the small sums first', js: buckets({ from: 'let i = end; i >= 1; i--' }) },
    { name: 'Forgets the smaller primes', js: buckets({ before: '0', beforeHigh: '0' }) },
    { name: 'Leaves the squares of primes in', js: buckets({ end: 'Math.ceil(n / (p * p)) - 1', down: 'let v = root; v > p * p; v--' }) },
    { name: 'Also changes sums below p · p', js: buckets({ end: 'root', down: 'let v = root; v >= p; v--' }) },
    { name: 'Stops before n', js: `
function primeLoad(n) {
  return n < 2 ? '0' : (${buckets().trim()})(n - 1);
}
` },
    { name: 'Adds up with 32 bits', js: buckets({ answer: 'String(BigInt.asIntN(32, BigInt(large.high[1]) * 1000000000n + BigInt(large.low[1])))' }) },
    { name: 'Adds up in a decimal number', js: buckets({ answer: 'String(large.high[1] * 1e9 + large.low[1])' }) },
  ],
  mistakes: [
    { title: 'The wrong order', text: 'If a small sum is changed first, the prime is already at work in it when the large one reads it. Then the multiples of `p · p` are missing in what is taken away, and they stay in the large sum. Go from the largest end to the smallest one.', wrong: 'Changes the small sums first', shows: { n: 20 } },
    { title: 'Crossing out primes', text: 'Up to `v / p` the smaller primes are still in the sum, and they must not be multiplied by `p`: 3 · 2 was crossed out by the 2 already. So take away the sum up to `p - 1` first.', wrong: 'Forgets the smaller primes', shows: { n: 12 } },
    { title: 'A border that is off by one', text: '`p` has work to do as soon as `p · p` is not above the end, and that includes the square itself. Nobody but 5 crosses out the 25.', wrong: 'Leaves the squares of primes in', shows: { n: 28 } },
    { title: 'Going on below the square', text: 'For an end below `p · p` the numbers from `p` to `v / p` do not exist, and the difference becomes negative. Instead of nothing, something is added.', wrong: 'Also changes sums below p · p', shows: { n: 32 } },
    { title: 'Too few digits on the way', text: 'The sum of all numbers up to ten billion is about 5 · 10¹⁹, more than 64 bits hold. In Java and in C++ with `unsigned` only whole turns of 2⁶⁴ get lost, and the small answer at the end is right. But halve the even factor **before** multiplying. JavaScript needs two parts for each sum.' },
  ],
  questions: [
    { q: 'How do I count the primes instead of adding them?', a: 'Begin with v - 1 for each end, the number of stones from 2 to v, and leave out the factor p when something is taken away. For ten billion the result is 455,052,511.' },
    { q: 'Why does nothing get lost when 64 bits run over?', a: 'Adding, subtracting and multiplying give the same last 64 bits, no matter how often a number ran over before. Only the last result has to fit, and it does. Dividing does not work that way. That is why the 2 is divided out at the start.' },
    { q: 'How do I see which numbers are prime without a sieve?', a: 'The table tells it. When it is the turn of p, all numbers with a smaller divisor are gone. If S(p) is larger than S(p - 1), then p itself is still there, so it is a prime.' },
    { q: 'Where do 15.7 million changes come from?', a: 'A prime p changes only the sums whose end is at least p · p. The first 65 primes, up to 313, still change more than 100,000 sums each. The 99,991, the last one, changes a single sum.' },
    { q: 'Is there an even faster way?', a: 'Yes. With a tree of partial sums for the lower part the time falls to about n^(2/3). That pays off from about a trillion on. Ways with a lot of theory behind them go further still.' },
  ],
  related: ['all-primes-up-to-n', 'how-many-primes-in-each-range', 'sum-of-divisors-over-all-numbers-up-to-n'],
}
