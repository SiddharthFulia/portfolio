const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const BASES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]
const common = (a, b) => (b ? common(b, a % b) : a)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const factors = (n) => { const out = []; for (let d = 2; d * d <= n; d++) while (n % d === 0) { out.push(d); n /= d } return n > 1 ? [...out, n] : out }

// Only for building the tests: the largest prime up to n
const power = (b, e, n) => { let x = 1n; for (b %= n; e; e >>= 1n) { if (e & 1n) x = x * b % n; b = b * b % n } return x }
const isPrime = (n) => {
  if (n < 2n) return false
  for (const p of BASES) if (n % BigInt(p) === 0n) return n === BigInt(p)
  let odd = n - 1n, s = 0
  while (odd % 2n === 0n) { odd /= 2n; s++ }
  return BASES.every((p) => { let x = power(BigInt(p), odd, n); for (let i = 0; i < s; i++) { if (x === n - 1n || (!i && x === 1n)) return true; x = x * x % n } return false })
}
const primeUpTo = (n) => { let p = BigInt(n); while (!isPrime(p)) p--; return p }
const rootOf = (n) => Math.max(2, Math.floor(Math.sqrt(n)))

// Dividing step by step as JavaScript, with the places open where people go wrong
const dividing = ({ begin = 'BigInt(digits)', go = 'd * d <= n', repeat = 'while', rest = 'if (n > 1n) found.push(n);', order = '' } = {}) => `
function primeFactors(digits) {
  const found = [];
  let n = ${begin};
  for (let d = 2n; ${go}; d++) {
    ${repeat} (n % d === 0n) { found.push(d); n /= d; }
  }
  ${rest}
  return found.map(String)${order};
}
`

const TEST = `
const BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];

function isPrime(n) {
  let odd = n - 1n, s = 0;
  while (odd % 2n === 0n) {
    odd /= 2n;
    s++;
  }
  return BASES.every((base) => {
    let x = 1n;
    for (let b = base, e = odd; e > 0n; e /= 2n) {
      if (e % 2n === 1n) x = x * b % n;
      b = b * b % n;
    }
    if (x === 1n) return true;
    for (let i = 0; i < s; i++) {
      if (x === n - 1n) return true;
      x = x * x % n;
    }
    return false;
  });
}
`
const WALK = `
function divisorOf(n) {
  const common = (a, b) => {
    while (b > 0n) [a, b] = [b, a % b];
    return a;
  };
  for (let c = 1n; ; c++) {
    let post = 2n, runner = 2n;          //@ start
    let product = 1n, next = 1n;         //@ start
    for (let length = 1; next > 0n; length *= 2) {
      for (let i = 0; i < length; i++) {
        runner = (runner * runner + c) % n;   //@ run
        next = product * (runner > post ? runner - post : post - runner) % n;   //@ run
        if (next === 0n) break;
        product = next;
      }
      const g = common(product, n);      //@ check
      if (g > 1n) return g;              //@ found
      post = runner;                     //@ post
    }
  }
}
`
const SPLIT = `
function primeFactors(digits) {
  let n = BigInt(digits);
  const found = [], parts = [];
  for (const p of BASES) {
    while (n % p === 0n) {
      found.push(p);                     //@ small
      n /= p;                            //@ small
    }
  }
  if (n > 1n) parts.push(n);
  while (parts.length) {
    const m = parts.pop();
    if (isPrime(m)) {                    //@ test
      found.push(m);                     //@ prime
    } else {
      const d = divisorOf(m);
      parts.push(d, m / d);              //@ split
    }
  }
  return found.sort((a, b) => (a < b ? -1 : 1)).map(String);   //@ end
}
`

export default {
  rank: 25013,
  title: 'Factor a very large number',
  known: ['Pollard\'s rho algorithm', 'integer factorization'],
  also: ['prime factorization of a number with 19 digits', 'Pollard rho and Miller Rabin', 'factor a 64 bit number', 'split a large semiprime'],
  level: 'very hard',
  sections: ['number-theory', 'linked-lists'],
  parts: { numbers: 'prime-factors' },
  tags: ['primes', 'cycle finding', 'randomness', 'maths'],
  topics: [],
  about: 'A safe shows a number with up to 19 digits, and its prime factors are the code. Find them within a second.',

  task: [
    'An old safe shows a long number on its front. It opens when you dial the prime numbers whose product is exactly this number, from the smallest to the largest. A prime that is needed several times is dialled just as often.',
    'You get the number as a text `digits`. Return its prime factors in rising order, each of them as a text. For `"18644"` these are `["2", "2", "59", "79"]`.',
    'The number 1 is the product of no primes at all, so return an empty list for it. If the number is a prime, it is its own only factor.',
  ],
  call: {
    name: 'primeFactors',
    takes: { digits: { type: 'string', label: 'The number on the safe', least: 1, upTo: 19, most: 6, letters: '0-9', lettersSay: 'only digits from 0 to 9' } },
    gives: 'string[]',
    valid: ({ digits }) => (digits[0] === '0' ? 'Write a number from 1 on, without a 0 in front.' : BigInt(digits) > 9n * 10n ** 18n ? 'The number is at most 9,000,000,000,000,000,000.' : undefined),
  },
  examples: [
    { in: { digits: '18644' }, out: ['2', '2', '59', '79'], why: '18,644 is 2 · 2 · 4,661, and 4,661 is 59 · 79. The 2 has to be dialled twice.' },
    { in: { digits: '5041' }, out: ['71', '71'], why: '71 · 71 is 5,041. It is the square of a prime, so the code has the same number twice.' },
    { in: { digits: '1129' }, out: ['1129'], why: 'No number from 2 to 33 divides 1,129, and 34 · 34 is larger already. So it is a prime.' },
    { in: { digits: '1' }, out: [], why: 'Nothing has to be dialled.' },
  ],
  limits: [
    { is: 'The number goes up to 9,000,000,000,000,000,000', so: 'It fits into 64 bits. The smaller of two factors can be close to three billion, and to try all numbers up to there takes too long.', met: ({ digits }) => BigInt(digits) > 8n * 10n ** 18n },
    { is: 'Products of two such numbers have 38 digits', so: 'C++ needs `__int128` for them, Java BigInteger and JavaScript BigInt. Python has them by itself.', met: ({ digits }) => digits.length === 19 },
  ],
  hints: [
    'To tell whether a large number is prime, you do not need its factors. There is a fast test for it. So what remains is to find one single divisor of a number that is known to have some.',
    'Take a rule like `x · x + 1`, always with the remainder by n, and apply it again and again. The numbers jump about as if by chance. What happens to them if you look at their remainders by a divisor p of n that you do not know yet?',
    'There are only p different remainders, so after about √p steps one comes back. Then the difference of the two numbers is a multiple of p. How do you see that without knowing p?',
  ],
  asks: {
    views: { code: { type: 'row', index: false, label: 'the code of the safe' } },
    *steps() {
      yield { say: 'The safe shows 18,644. Which primes give this number when they are multiplied?', vars: { shown: 18644 }, code: { cells: ['?'] } }
      yield { say: '4 · 4,661 is 18,644, but 4 is no prime. So this is not the code.', vars: { shown: 18644 }, code: { cells: [4, 4661], tone: { bad: [0] } } }
      yield { say: 'Instead of the 4 dial 2 and 2. The same prime may come several times.', vars: { shown: 18644 }, code: { cells: [2, 2, 4661], tone: { good: [0, 1] } } }
      yield { say: '4,661 looks like a prime, but it is 59 · 79. So it does not belong to the code either.', vars: { shown: 18644 }, code: { cells: [2, 2, 4661], tone: { good: [0, 1], bad: [2] } } }
      yield { say: '59 and 79 cannot be split any more. Dialled in rising order the code is 2, 2, 59, 79.', vars: { answer: '2, 2, 59, 79' }, code: { cells: [2, 2, 59, 79], tone: { good: [0, 1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'The smallest square', in: { digits: '4' }, breaks: 'Ending just before the root. 2 · 2 is not below 4, and the 4 itself would go into the code.', catches: ['Stops one before the root'] },
    { name: 'Four primes, two lengths', in: { digits: '1430' }, breaks: 'Sorting texts. 1,430 is 2 · 5 · 11 · 13, and as texts 11 and 13 come before the 2.', catches: ['Sorts as text'] },
    { name: 'Three primes with two digits', in: { digits: '82861' }, breaks: 'Splitting one time and believing that both parts are primes. 82,861 is 41 · 43 · 47.', catches: ['Splits only once', 'Forgets what is left'] },
    { name: '2, 7 and 61 take it for a prime', in: { digits: '4759123141' }, breaks: 'Testing with the three bases that are enough for 32 bits. 48,781 · 97,561 behaves like a prime with all of them.', catches: ['Tests with the 2 alone'] },
    { name: 'A square that looks like a prime', in: { digits: '1194649' }, breaks: 'The same test on a square. 1,093 · 1,093 passes it with the base 2, and only a second base shows the truth.', catches: ['Tests with the 2 alone', 'Stops one before the root'] },
    { name: 'All primes up to 31 take it for a prime', in: { digits: '3825123056546413051' }, breaks: 'Stopping the test one base too early. This number is 149,491 · 747,451 · 34,233,211, and of the primes up to 37 only the 37 itself notices it.', catches: ['Tests with the 2 alone', 'Splits only once'] },
    { name: 'Two primes just above a million', in: { digits: '1000036000099' }, breaks: 'Trying divisors up to a fixed limit. Both factors, 1,000,003 and 1,000,033, are above a million.', catches: ['Tries divisors only up to a million'] },
    { name: 'The same prime very often', in: { digits: '450283905890997363' }, breaks: 'Reading the digits into a decimal number. 3 to the power of 37 is odd, and a decimal number rounds it to an even one.', catches: ['Works with decimal numbers', 'Each prime only once'] },
    { name: 'The largest prime', size: 9000000000000000000, make: 'worst', breaks: 'Looking for a divisor of a number that has none. That takes three billion divisions, and a test for primes sees it at once.', catches: ['divide-by-everything'] },
    { name: 'Two primes of equal size', size: 9000000000000000000, make: (r, n) => { const p = primeUpTo(rootOf(n)), q = p > 2n ? primeUpTo(p - 1n) : p; return { digits: String(p * q) } }, want: ({ digits }) => (digits === '8999999118000015833' ? ['2999999777', '2999999929'] : undefined), breaks: 'Dividing by everything up to the root. The smaller factor is 2,999,999,777, and nothing below it divides the number.', catches: ['divide-by-everything', 'Tries divisors only up to a million', 'Works with decimal numbers'] },
    { name: 'The square of a large prime', size: 9000000000000000000, make: (r, n) => ({ digits: String(primeUpTo(rootOf(n)) ** 2n) }), want: ({ digits }) => (digits === '8999999574000005041' ? ['2999999929', '2999999929'] : undefined), breaks: 'Two walkers that meet before a divisor was seen. And dividing up to the root, as the root is the only divisor.', catches: ['divide-by-everything', 'Tries divisors only up to a million'] },
    { name: 'A large prime behind a 2', size: 9000000000000000000, make: (r, n) => ({ digits: String(2n * primeUpTo(Math.max(2, Math.floor(n / 2)))) }), breaks: 'Believing that a small factor makes it quick. What is left is a prime with 19 digits, and dividing does not notice that.', catches: ['divide-by-everything'] },
    { name: 'Three primes with seven digits', size: 9000000000000000000, make: (r, n) => { const p = primeUpTo(Math.max(5, Math.floor(Math.cbrt(n)))), q = primeUpTo(p - 1n), s = primeUpTo(q - 1n); return { digits: String(p * (q > 2n ? q * s : 1n)) } }, breaks: 'Taking the first two parts as the result. One of them still is a product of two primes.', catches: ['Splits only once', 'Works with decimal numbers'] },
    { name: 'Two large primes, by chance', size: 9000000000000000000, make: 'random', breaks: 'Every way that needs as many steps as the smaller factor is large.', catches: ['divide-by-everything', 'Tries divisors only up to a million'] },
  ],
  random: (r, size) => {
    if (!size) { let n = r.int(1, 60); for (let i = 0; i < 2; i++) n *= r.pick([1, 2, 3, 7, 41, 43, 53, 61, 67, 89]); return { digits: String(n) } }
    const root = rootOf(size), low = Math.max(2, Math.ceil(root * 0.7))
    return { digits: String(primeUpTo(r.int(low, root)) * primeUpTo(r.int(low, root))) }
  },
  worst: (n) => ({ digits: String(primeUpTo(BigInt(n) - 1n)) }),

  approaches: [
    {
      id: 'divide-by-everything',
      name: 'Divide by 2, 3, 4 and so on',
      time: 'O(√n)', space: 'O(1)',
      cost: 'With n for the number itself. If its smallest factor is large, or if it is a prime, all numbers up to the root are tried. With 19 digits that is up to three billion divisions.',
      idea: [
        'Try 2, 3, 4 and so on. As long as the number can be divided by `d`, write `d` down and divide. So each prime comes as often as it is needed.',
        'You need not ask whether `d` is a prime. A `d` like 4 or 6 never divides, because its own factors were divided out before.',
        'Stop as soon as `d · d` is larger than what is left. A product of two numbers would need one that is not above the root, and all of these were tried. So the rest is a prime, or 1.',
      ],
      right: 'Each `d` that divides is the smallest divisor of what is left, and a smallest divisor is always a prime. What was written down, multiplied by the rest, is the number on the safe at any time. At the end the rest has no divisor up to its root, so it is a prime too, or it is 1 and is left out.',
      use: 'Up to about twelve digits. And for small factors of a large number, before something better takes over.',
      views: { found: { type: 'row', index: false, label: 'found, and what is left' }, tried: { type: 'grid', label: 'divisors, the last ones that were tried' } },
      *steps({ digits }) {
        let n = Number(digits), d = 2
        const found = []
        const draw = (to, tone) => {
          const end = Math.max(11, Math.ceil((to - 1) / 10) * 10 + 1), rows = range(Math.max(0, (end - 1) / 10 - 3), (end - 1) / 10).map((r) => range(10 * r + 2, 10 * r + 12))
          return { found: { cells: [...found, n], tone: { good: range(0, found.length), ...(tone === 'end' ? { good: range(0, found.length + (n > 1 ? 1 : 0)) } : {}) } }, tried: { rows, tone: { gone: rows.flatMap((row, r) => row.flatMap((x, c) => (x <= to && !(x === to && tone === 'hit') ? [[r, c]] : []))), ...(tone === 'hit' ? { now: rows.flatMap((row, r) => row.flatMap((x, c) => (x === to ? [[r, c]] : []))) } : {}) } } }
        }
        yield { at: 'begin', say: `Nothing is found yet, and ${n} is left. Begin with the 2.`, vars: { n, d }, ...draw(1) }
        while (d * d <= n) {
          const from = d
          while (d * d <= n && n % d) d++
          if (d > from) yield { at: 'try', say: d * d <= n || from < d - 1 ? `${from === d - 1 ? `${from} does` : `${from} to ${d - 1} do`} not divide ${n}.${d * d > n ? ` And ${d} · ${d} is larger than ${n}, so nothing else will.` : ''}` : `${from} does not divide ${n}, and ${d} · ${d} is larger than that.`, vars: { n, d: d - 1 }, ...draw(d - 1) }
          if (d * d > n) break
          const before = n
          found.push(d); n /= d
          yield { at: ['try', 'divide'], say: `${d} divides ${before}. Write it down, and ${n} is left.${d * d > n && n > 1 ? ` ${d} · ${d} is larger than that, so it is a prime.` : ''}`, vars: { n, d }, ...draw(d, 'hit') }
        }
        if (n > 1) { yield { at: 'rest', say: `${n} is left and belongs to the code. In rising order that is ${[...found, n].join(', ')}.`, vars: { n }, ...draw(Math.max(1, d - 1), 'end') }; found.push(n) } else yield { at: [], say: found.length ? `Only 1 is left. The code is ${found.join(', ')}.` : 'The number is 1, so nothing has to be dialled.', vars: { n }, ...draw(Math.max(1, d - 1), 'end') }
        return found.map(String)
      },
      code: {
        python: `
def prime_factors(digits):
    n, d = int(digits), 2                #@ begin
    found = []                           #@ begin
    while d * d <= n:
        if n % d == 0:                   #@ try
            found.append(str(d))         #@ divide
            n //= d                      #@ divide
        else:
            d += 1
    if n > 1:
        found.append(str(n))             #@ rest
    return found
`,
        js: `
function primeFactors(digits) {
  let n = BigInt(digits), d = 2n;        //@ begin
  const found = [];                      //@ begin
  while (d * d <= n) {
    if (n % d === 0n) {                  //@ try
      found.push(String(d));             //@ divide
      n /= d;                            //@ divide
    } else {
      d++;
    }
  }
  if (n > 1n) {
    found.push(String(n));               //@ rest
  }
  return found;
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static String[] primeFactors(String digits) {
    long n = Long.parseLong(digits), d = 2;   //@ begin
    List<String> found = new ArrayList<>();   //@ begin
    while (d * d <= n) {
      if (n % d == 0) {                  //@ try
        found.add(Long.toString(d));     //@ divide
        n /= d;                          //@ divide
      } else {
        d++;
      }
    }
    if (n > 1) {
      found.add(Long.toString(n));       //@ rest
    }
    return found.toArray(new String[0]);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> primeFactors(string digits) {
  long long n = stoll(digits), d = 2;    //@ begin
  vector<string> found;                  //@ begin
  while (d * d <= n) {
    if (n % d == 0) {                    //@ try
      found.push_back(to_string(d));     //@ divide
      n /= d;                            //@ divide
    } else {
      d++;
    }
  }
  if (n > 1) {
    found.push_back(to_string(n));       //@ rest
  }
  return found;
}
`,
      },
    },
    {
      id: 'walk-in-a-hidden-circle',
      name: 'A walk that runs in a hidden circle',
      time: 'O(n^(1/4))', space: 'O(log n)',
      cost: 'About √p steps for the smaller factor p, and p is at most √n. With 19 digits it took between 16,000 and 262,000 steps in 60 trials, with two long products in each.',
      idea: [
        'First divide by the primes up to 37. Then test what is left: **is it a prime?** With powers of twelve bases every other number betrays itself.',
        'If it is no prime, let a runner jump: from `x` to `x · x + c`, always with the remainder by `n`. This looks like chance. The remainders by an unknown factor `p` jump as well, but there are only `p` of them. So after about √p jumps one comes back, and from then on they run in a circle.',
        'Two places with the same remainder by `p` differ by a multiple of `p`. So a post stays at one place, the runner goes on, and the common divisor of `n` and their distance shows `p`. After 1, 2, 4, 8 jumps and so on the post moves up to the runner. So it gets into the circle, and the stretch gets long enough.',
        'A common divisor is slow to find. So multiply the distances, and look for it only when the post moves.',
      ],
      right: [
        'What is returned always divides `n`, because it is a common divisor with `n`. It is above 1, and it is not `n` itself: the product is never allowed to become 0. If it would become 0 and no divisor is in it, the runner is back at the post. Then the next `c` gives a different walk.',
        'Each part is tested again and split again, until only primes are left. With the bases up to 37 the test is proven to be right for all numbers with up to 23 digits.',
        'Only the time depends on luck. Nobody has proven that the jumps behave like chance, but they do in practice, and a wrong answer is never possible.',
      ],
      use: 'For numbers from about 12 to 25 digits. Below that dividing is enough, and above it there are better ways with much more theory.',
      views: { found: { type: 'row', index: false, label: 'primes of the code so far' }, walk: { type: 'grid', label: 'the post, and the runner behind it' } },
      *steps({ digits }) {
        let n = Number(digits)
        const found = [], parts = [], empty = { rows: [['']], top: ['–'], tone: {}, left: ['value'] }
        const code = (tone = {}) => ({ found: { cells: found.length ? [...found] : ['–'], tone } })
        const before = n
        for (const p of BASES) while (n % p === 0) { found.push(p); n /= p }
        yield { at: found.length ? 'small' : [], say: `${found.length ? `The primes up to 37 that divide ${before} are ${listed(found)}. ${n} is left.` : `No prime up to 37 divides ${before}.`}`, vars: { n }, ...code({ good: range(0, found.length) }), walk: empty }
        if (n > 1) parts.push(n)
        while (parts.length) {
          const m = parts.pop(), own = factors(m)
          if (own.length === 1) { found.push(m); yield { at: ['test', 'prime'], say: `Is ${m} a prime? The test says yes, so it belongs to the code.`, vars: { m }, ...code({ now: [found.length - 1] }), walk: empty }; continue }
          yield { at: 'test', say: `Is ${m} a prime? The test says no, but it does not name a divisor. So send the runner.`, vars: { m }, ...code(), walk: empty }
          let d = 0
          for (let c = 1; !d; c++) {
            // The first pass finds out which factor will show up, the second one draws it
            const walk = (() => { let post = 2, run = 2, product = 1, log = []; for (let length = 1, next = 1; next; length *= 2) { const seen = []; for (let i = 0; i < length; i++) { run = Number((BigInt(run) * BigInt(run) + BigInt(c)) % BigInt(m)); next = Number(BigInt(product) * BigInt(Math.abs(run - post)) % BigInt(m)); seen.push({ run, next, product }); if (!next) break; product = next } const g = common(product, m); log.push({ post, seen, product, g, length, back: !next }); if (g > 1) return { log, g }; post = run } return { log, g: 0 } })()
            const show = walk.g || own[0], p = factors(show)[0]
            const draw = (post, seen, tone) => { const cut = seen.length > 8 ? seen.slice(-8) : seen, cells = [post, ...cut.map((s) => s.run)]; return { rows: [cells, cells.map((x) => x % p)], top: ['post', ...cut.map((_, i) => seen.length - cut.length + i + 1)], left: ['value', `by ${p}`], tone: { [tone]: [[0, cells.length - 1], [1, cells.length - 1]], pair: cells.flatMap((x, i) => (i && x % p === post % p ? [[1, 0], [1, i]] : [])) } } }
            yield { at: 'start', say: `Post and runner begin at 2. Each jump goes from x to x · x + ${c}, as a remainder by ${m}.`, vars: { m, product: 1 }, walk: draw(2, [], 'kept') }
            for (const { post, seen, product, g, length, back } of walk.log) {
              if (length <= 4) for (const [i, s] of seen.entries()) { const from = i ? seen[i - 1].run : post; yield { at: 'run', say: `From ${from} to ${s.run}. The distance to the post is ${Math.abs(s.run - post)}. ${s.next ? `${s.product} · ${Math.abs(s.run - post)} leaves ${s.next}.` : 'With it the product would become 0, so keep the one before.'}`, vars: { m, product: s.next || s.product }, walk: draw(post, seen.slice(0, i + 1), 'now') } }
              else yield { at: 'run', say: `${seen.length} more jumps, up to ${seen.at(-1).run}. All distances to the post are multiplied${back ? ', until the product would become 0' : ''}.`, vars: { m, product }, walk: draw(post, seen, 'now') }
              yield { at: ['check', g > 1 ? 'found' : 'post'], say: g > 1 ? `The common divisor of ${product} and ${m} is ${g}.${seen.some((s) => s.run % p === post % p) ? ` The lower row shows why: by ${p} the runner and the post leave the same rest.` : ''}` : back ? `${product} and ${m} share nothing, and the runner is back at the post. Try another jump.` : `${product} and ${m} share nothing. Move the post up to ${seen.at(-1).run} and run ${2 * length} jumps.`, vars: { m, product, g }, walk: g > 1 ? draw(post, seen, 'good') : draw(seen.at(-1).run, [], 'kept') }
            }
            d = walk.g
          }
          parts.push(d, m / d)
          yield { at: 'split', say: `${m} is ${d} · ${m / d}. Both parts are tested in turn.`, vars: { m, d }, walk: empty }
        }
        found.sort((a, b) => a - b)
        yield { at: 'end', say: found.length ? `Nothing is left to split. In rising order the code is ${found.join(', ')}.` : 'The number is 1, so nothing has to be dialled.', vars: {}, ...code({ good: range(0, found.length) }), walk: empty }
        return found.map(String)
      },
      code: {
        python: `
from math import gcd

BASES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]

def is_prime(n):
    odd, s = n - 1, 0
    while odd % 2 == 0:
        odd, s = odd // 2, s + 1
    for base in BASES:
        x = pow(base, odd, n)
        if x == 1:
            continue
        for _ in range(s):
            if x == n - 1:
                break
            x = x * x % n
        else:
            return False
    return True

def divisor_of(n):
    c = 0
    while True:
        c += 1
        post = runner = 2                #@ start
        product = following = length = 1   #@ start
        while following > 0:
            for _ in range(length):
                runner = (runner * runner + c) % n   #@ run
                following = product * abs(runner - post) % n   #@ run
                if following == 0:
                    break
                product = following
            g = gcd(product, n)          #@ check
            if g > 1:
                return g                 #@ found
            post = runner                #@ post
            length *= 2

def prime_factors(digits):
    n, found = int(digits), []
    for p in BASES:
        while n % p == 0:
            found.append(p)              #@ small
            n //= p                      #@ small
    parts = [n] if n > 1 else []
    while parts:
        m = parts.pop()
        if is_prime(m):                  #@ test
            found.append(m)              #@ prime
        else:
            d = divisor_of(m)
            parts += [d, m // d]         #@ split
    return [str(p) for p in sorted(found)]   #@ end
`,
        js: TEST + WALK + SPLIT,
        java: `
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

class Solution {
  static final int[] BASES = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37};

  static long times(long a, long b, long n) {
    return BigInteger.valueOf(a).multiply(BigInteger.valueOf(b))
        .mod(BigInteger.valueOf(n)).longValue();
  }

  static long common(long a, long b) {
    return b == 0 ? a : common(b, a % b);
  }

  static boolean passes(long base, long odd, int s, long n) {
    long x = 1;
    for (long e = odd; e > 0; e /= 2) {
      if (e % 2 == 1) x = times(x, base, n);
      base = times(base, base, n);
    }
    if (x == 1) return true;
    for (int i = 0; i < s; i++) {
      if (x == n - 1) return true;
      x = times(x, x, n);
    }
    return false;
  }

  static boolean isPrime(long n) {
    int s = Long.numberOfTrailingZeros(n - 1);
    for (int base : BASES) if (!passes(base, (n - 1) >> s, s, n)) return false;
    return true;
  }

  static long divisorOf(long n) {
    for (long c = 1; ; c++) {
      long post = 2, runner = 2;         //@ start
      long product = 1, next = 1;        //@ start
      for (int length = 1; next > 0; length *= 2) {
        for (int i = 0; i < length; i++) {
          runner = (times(runner, runner, n) + c) % n;   //@ run
          next = times(product, Math.abs(runner - post), n);   //@ run
          if (next == 0) break;
          product = next;
        }
        long g = common(product, n);     //@ check
        if (g > 1) return g;             //@ found
        post = runner;                   //@ post
      }
    }
  }

  static String[] primeFactors(String digits) {
    long n = Long.parseLong(digits);
    List<Long> found = new ArrayList<>(), parts = new ArrayList<>();
    for (long p : BASES) {
      while (n % p == 0) {
        found.add(p);                    //@ small
        n /= p;                          //@ small
      }
    }
    if (n > 1) parts.add(n);
    while (!parts.isEmpty()) {
      long m = parts.remove(parts.size() - 1);
      if (isPrime(m)) {                  //@ test
        found.add(m);                    //@ prime
      } else {
        long d = divisorOf(m);
        parts.add(d);                    //@ split
        parts.add(m / d);                //@ split
      }
    }
    Collections.sort(found);             //@ end
    return found.stream().map(String::valueOf).toArray(String[]::new);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

const int BASES[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37};

long long times(long long a, long long b, long long n) {
  return (__int128) a * b % n;
}

bool passes(long long base, long long odd, int s, long long n) {
  long long x = 1;
  for (long long e = odd; e > 0; e /= 2) {
    if (e % 2 == 1) x = times(x, base, n);
    base = times(base, base, n);
  }
  if (x == 1) return true;
  for (int i = 0; i < s; i++) {
    if (x == n - 1) return true;
    x = times(x, x, n);
  }
  return false;
}

bool isPrime(long long n) {
  int s = __builtin_ctzll(n - 1);
  for (int base : BASES) if (!passes(base, (n - 1) >> s, s, n)) return false;
  return true;
}

long long divisorOf(long long n) {
  for (long long c = 1; ; c++) {
    long long post = 2, runner = 2;      //@ start
    long long product = 1, next = 1;     //@ start
    for (int length = 1; next > 0; length *= 2) {
      for (int i = 0; i < length; i++) {
        runner = (times(runner, runner, n) + c) % n;   //@ run
        next = times(product, llabs(runner - post), n);   //@ run
        if (next == 0) break;
        product = next;
      }
      long long g = gcd(product, n);     //@ check
      if (g > 1) return g;               //@ found
      post = runner;                     //@ post
    }
  }
}

vector<string> primeFactors(string digits) {
  long long n = stoll(digits);
  vector<long long> found, parts;
  for (long long p : BASES) {
    while (n % p == 0) {
      found.push_back(p);                //@ small
      n /= p;                            //@ small
    }
  }
  if (n > 1) parts.push_back(n);
  while (!parts.empty()) {
    long long m = parts.back();
    parts.pop_back();
    if (isPrime(m)) {                    //@ test
      found.push_back(m);                //@ prime
    } else {
      long long d = divisorOf(m);
      parts.push_back(d);                //@ split
      parts.push_back(m / d);            //@ split
    }
  }
  sort(found.begin(), found.end());      //@ end
  vector<string> code;
  for (long long p : found) code.push_back(to_string(p));   //@ end
  return code;
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Each prime only once', js: dividing({ repeat: 'if (n % d === 0n) found.push(d);\n    while', rest: 'if (n > 1n && !found.includes(n)) found.push(n);' }).replace('{ found.push(d); n /= d; }', 'n /= d;') },
    { name: 'Forgets what is left', js: dividing({ rest: '' }) },
    { name: 'Stops one before the root', js: dividing({ go: 'd * d < n' }) },
    { name: 'Sorts as text', js: dividing({ order: '.sort()' }) },
    { name: 'Tries divisors only up to a million', js: dividing({ go: 'd * d <= n && d <= 1000000n' }) },
    { name: 'Works with decimal numbers', js: `
function primeFactors(digits) {
  const found = [];
  let n = Number(digits);
  for (let d = 2; d * d <= n; d++) while (n % d === 0) { found.push(d); n /= d; }
  if (n > 1) found.push(n);
  return found.map(String);
}
` },
    { name: 'Tests with the 2 alone', js: TEST.replace('return BASES.every(', 'return BASES.slice(0, 1).every(') + WALK + SPLIT },
    { name: 'Splits only once', js: TEST + WALK + SPLIT.replace('parts.push(d, m / d);', 'found.push(d, m / d);') },
  ],
  mistakes: [
    { title: 'Writing a prime down once', text: 'The code needs each prime as often as it is a factor: 12 is 2 · 2 · 3. So divide by the same number again until it no longer works, and only then go on.', wrong: 'Each prime only once', shows: { digits: '525' } },
    { title: 'Losing the last factor', text: 'When `d · d` is larger than what is left, the loop ends. But what is left is often not 1. It is the largest prime of all, and it belongs to the code.', wrong: 'Forgets what is left', shows: { digits: '201' } },
    { title: 'Ending before the root', text: 'With `d · d < n` the square of a prime is taken for a prime. The root itself has to be tried too. The same goes for 2 · 2.', wrong: 'Stops one before the root', shows: { digits: '169' } },
    { title: 'Trusting one base', text: 'The quick test for primes asks a base, and some numbers fool it. 42,799 passes with the 2. With the twelve primes up to 37 as bases no number up to 23 digits gets through.', wrong: 'Tests with the 2 alone', shows: { digits: '42799' } },
    { title: 'Rounded numbers', text: 'A decimal number holds about 16 digits exactly. From 9,007,199,254,740,992 on, odd numbers get lost, and with them the factors. Read the text into a whole number with 64 bits or more, and use 128 bits for products.' },
    { title: 'Taking the number itself for a divisor', text: 'If the product of the distances becomes 0, its common divisor with n is n. That splits nothing. Keep the product from the step before, and begin a new walk if nothing is in it.' },
  ],
  questions: [
    { q: 'Why does a remainder come back after √p steps already?', a: 'It is the riddle of the birthdays. In a group of 23 people two share a birthday more often than not, although there are 365 days. With p possible remainders it takes about 1.2 · √p of them until two are alike.' },
    { q: 'Where does the Greek letter in the name of this method come from?', a: 'From the picture of the walk. First there is a tail, then a circle that it never leaves. Drawn on paper this looks like ρ, the letter rho.' },
    { q: 'Could one break encryption with it?', a: 'No. The numbers used for that have more than 600 digits, and both factors have about 300. The steps grow with the root of the smaller one, so the universe would not last long enough.' },
    { q: 'Why is a test for primes needed at all?', a: 'Because the walk never ends for a prime. It looks for two places that differ by a multiple of a smaller factor, and a prime has none. Without the test you could not tell bad luck from a prime.' },
    { q: 'Does it matter which rule is used for the jumps?', a: 'x · x + c works well for nearly all c. The plain x · x does not, and x · x - 2 does not either: both have a hidden order and run far too long or too short.' },
  ],
  related: ['split-a-number-into-primes', 'is-a-huge-number-prime', 'where-does-the-circle-begin', 'greatest-common-divisor'],
}
