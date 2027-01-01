const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const TWELVE = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]
const timesOf = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
// The rest of a to the power of e, divided by n
const rest = (a, e, n) => { let out = 1n; a = BigInt(a) % n; for (e = BigInt(e); e > 0n; e >>= 1n) { if (e & 1n) out = (out * a) % n; a = (a * a) % n } return out }
const isPrime = (n) => {
  if (n < 2n) return false
  let odd = n - 1n, halvings = 0
  while (odd % 2n === 0n) { odd /= 2n; halvings++ }
  for (const p of TWELVE.map(BigInt)) {
    if (n % p === 0n) return n === p
    let x = rest(p, odd, n), fine = x === 1n || x === n - 1n
    for (let i = 1; i < halvings && !fine; i++) { x = (x * x) % n; fine = x === n - 1n }
    if (!fine) return false
  }
  return true
}
const primeUpTo = (n) => { let p = BigInt(n); while (p > 2n && !isPrime(p)) p--; return p }

// One row for each base that was asked, one column for each exponent. Only the last rows are drawn.
const board = (n, exps, asked, tone = {}) => {
  const from = Math.max(0, asked.length - 5), shown = asked.slice(from)
  const cells = shown.length ? shown.map(([, values]) => exps.map((_, c) => values[c] ?? '')) : [exps.map(() => '')]
  const good = shown.flatMap(([, values], r) => values.flatMap((v, c) => (v === n - 1 || (c === 0 && v === 1) ? [[r, c]] : [])))
  const mark = (list) => list.map((c) => [shown.length - 1, c]), out = { good }
  for (const [k, list] of Object.entries(tone)) out[k] = mark(list)
  out.good = good.filter(([r, c]) => !Object.entries(out).some(([k, list]) => k !== 'good' && list.some(([a, b]) => a === r && b === c)))
  return { rows: cells, top: exps, left: shown.length ? shown.map(([b]) => b) : ['base'], tone: out }
}
// Asks one base. The first ones are told square by square, the later ones in a single step.
function* ask(n, base, k, asked, exps, vars) {
  const odd = exps[0], halvings = exps.length - 1, values = [Number(rest(base, odd, BigInt(n)))], row = [base, values]
  asked.push(row)
  const first = values[0], draw = (tone) => ({ powers: board(n, exps, asked, tone) })
  if (first === 1 || first === n - 1) { yield { at: 'ask', say: `Ask the ${base}: to the power of ${odd} it leaves ${first}${first === 1 ? '' : `, that is ${n} - 1`}. A prime can do that too, so this is no witness.`, vars: { ...vars, base, x: first }, ...draw({ now: [0] }) }; return true }
  const brief = k > 1
  if (!brief) yield { at: 'ask', say: `Ask the ${base}: to the power of ${odd} it leaves ${first}. That is neither 1 nor ${n - 1}${halvings > 1 ? ', so go on squaring' : ''}.`, vars: { ...vars, base, x: first }, ...draw({ now: [0] }) }
  for (let i = 1; i < halvings; i++) {
    const x = values.at(-1), y = (x * x) % n
    values.push(y)
    if (y === n - 1) { yield { at: ['square', 'fits'], say: brief ? `Ask the ${base}: ${first}, and after squaring ${timesOf(i)} there is ${n - 1}. Again no witness.` : `${x} · ${x} = ${x * x} leaves ${y}, that is ${n} - 1. From there a prime goes on to 1. No witness.`, vars: { ...vars, base, x: y }, ...draw({ now: [i] }) }; return true }
    if (!brief) yield { at: 'square', say: x === 1 ? `1 · 1 stays 1. From here on nothing changes any more, and no ${n - 1} can follow.` : `${x} · ${x} = ${x * x} leaves ${y}. ${y === 1 ? `This 1 does not come from ${n - 1}, and also not from another 1.` : `That is not ${n - 1} either.`}`, vars: { ...vars, base, x: y }, ...draw({ now: [i] }) }
  }
  const x = values.at(-1)
  values.push((x * x) % n)
  const one = values.indexOf(1), root = values[one - 1]
  yield { at: 'caught', say: one > 0 ? `${root - 1} · ${root + 1} is a multiple of ${n}, but neither of the two is. No prime allows that, so ${n} is not prime.` : `No ${n - 1} came up, and one more square would leave ${values.at(-1)}. With a prime it would be 1. So the ${base} is a witness: ${n} is not prime.`, vars: { ...vars, base }, ...draw({ bad: one > 0 ? [one - 1, one] : [halvings] }) }
  return false
}
const exponents = (n) => { let odd = n - 1; const out = [odd]; while (odd % 2 === 0) out.unshift((odd /= 2)); return out }
const lot = (n, i) => 2 + ((2 + 3 * i + 11 * i * (i - 1) * (i + 2)) % (n - 3)) // a die that always falls the same way

export default {
  rank: 608,
  title: 'Is a huge number prime',
  known: ['Miller-Rabin test', "Fermat's little theorem"],
  also: ['miller rabin primality test', 'strong pseudoprime', 'primality of 64-bit numbers', 'fermat test'],
  level: 'very hard',
  sections: ['numbers'],
  tags: ['primes', 'randomness', 'maths', 'remainders'],
  topics: [],
  about: 'Say with about a thousand multiplications whether a number with 18 digits is prime, without looking for a divisor.',

  task: [
    'Whenever a browser opens a secure connection, large primes are at work. To find one, a computer writes down a large number by chance and asks if it is prime. Then the next one, until the answer is yes.',
    'You get such a number as a text of digits, `digits`. Return true if it is prime: larger than 1, and divided without a rest only by 1 and by itself. The number has up to 18 digits, so there are too many possible divisors to try them all.',
  ],
  call: {
    name: 'isHugePrime',
    takes: { digits: { type: 'string', label: 'The number', least: 1, upTo: 18, most: 4, letters: '0-9', lettersSay: 'only digits from 0 to 9' } },
    gives: 'bool',
    valid: ({ digits }) => (digits.length > 1 && digits[0] === '0' ? 'Write the number without a 0 in front.' : undefined),
  },
  examples: [
    { in: { digits: '341' }, out: false, why: '341 is 11 · 31. It is known for passing a simpler test, which only looks at powers of 2.' },
    { in: { digits: '97' }, out: true, why: 'Neither 2, 3, 5 nor 7 divides 97, and 11 · 11 is larger already.' },
    { in: { digits: '1' }, out: false, why: 'A prime has to be larger than 1.' },
    { in: { digits: '561' }, out: false, why: '561 is 3 · 11 · 17. More than half of all bases see nothing wrong with it if you leave out the squares.' },
  ],
  limits: [
    { is: 'Up to 18 digits', so: 'The smaller divisor can be close to a billion. Trying them all takes seconds up to minutes.' },
    { is: 'Products with up to 36 digits', so: 'They do not fit into 64 bits. C++ needs `__int128` for them, Java `BigInteger` and JavaScript `BigInt`.', met: ({ digits }) => digits.length >= 17 },
  ],
  hints: [
    'You only need a yes or a no, not the divisors. Is there something that every prime does, and that other numbers do not?',
    'Multiply 2 by itself six times: 64, and divided by 7 this leaves 1. Try 3, 4, 5 and 6 in place of the 2. Then try the same with 8 factors and the number 9.',
    'Which numbers below 13 leave 1 if you multiply them by themselves? And which ones below 15? There are more of them, and that gives the 15 away.',
  ],
  asks: {
    views: { tried: { type: 'grid', label: 'possible divisors of 341, and what is left' } },
    *steps() {
      const ds = [2, 3, 5, 7, 11, 13, 17], draw = (upTo, tone) => ({ tried: { rows: [ds.map((d, i) => (i < upTo ? 341 % d : ''))], top: ds, left: ['rest'], tone } })
      yield { say: 'Is 341 prime? It looks like it: it is odd, and its digits add up to 8, so it is no multiple of 3.', vars: { n: 341 }, ...draw(2, { now: [[0, 0], [0, 1]] }) }
      yield { say: '5 and 7 do not divide it either.', vars: { n: 341 }, ...draw(4, { now: [[0, 2], [0, 3]] }) }
      yield { say: 'But 11 does: 11 · 31 = 341. So the answer is false.', vars: { n: 341 }, ...draw(5, { bad: [[0, 4]] }) }
      yield { say: 'That was quick, because 11 is small. With 18 digits the smallest divisor can be close to a billion.', vars: { n: 341 }, ...draw(5, { bad: [[0, 4]] }) }
    },
  },
  cases: [
    { name: 'Zero', in: { digits: '0' } },
    { name: 'The only even prime', in: { digits: '2' } },
    { name: 'The 2 sees nothing here', in: { digits: '2047' } },
    { name: 'Nor here', in: { digits: '8321' } },
    { name: 'Two primes above 37', in: { digits: '1763' } },
    { name: 'It fools the 2, 3, 5 and 7', in: { digits: '3215031751' } },
    { name: 'A prime with ten digits', in: { digits: '1000000007' } },
    { name: 'The square of a prime', in: { digits: '999966000289' } },
    { name: 'A prime with twelve digits', in: { digits: '999999999961' } },
    { name: 'One of the twelve bases itself', in: { digits: '37' } },
  ],
  large: [1000000, 1000000000000, 1000000000000000000],
  random(r, n) {
    if (!n) return { digits: String(r.chance(0.4) ? primeUpTo(r.int(3, 9999)) : r.int(1, r.pick([60, 9999]))) }
    const root = Math.floor(Math.sqrt(n)), p = primeUpTo(r.int(Math.ceil(root * 0.7), root)), q = primeUpTo(r.int(Math.ceil(root * 0.7), root))
    return { digits: String(p * q) }
  },
  worst: (n) => ({ digits: String(primeUpTo(BigInt(n) - 1n)) }),

  approaches: [
    {
      id: 'divide-up-to-the-root',
      name: 'Try divisors up to the root',
      time: 'O(√n)', space: 'O(1)',
      cost: 'For a prime with 18 digits these are 500 million divisions, for one with 12 digits half a million.',
      idea: [
        'Look for a divisor. 2 is tried alone, then only odd numbers. If a divisor is found, the number is not prime. As soon as the divisor multiplied by itself is larger than the number, there is none.',
      ],
      right: 'If a number is a product of two, one of them is not larger than the root. So when all of them up to there have failed, there is no divisor at all. An odd number has no even divisor, so half of the work can be left out.',
      use: 'Up to about 12 digits, and when you want to know the divisor too.',
      views: { tried: { type: 'grid', label: 'the last divisors, and what they leave' } },
      *steps({ digits }) {
        const n = Number(digits), tried = []
        const draw = (tone) => { const last = tried.slice(-8); return { tried: { rows: [last.length ? last.map((d) => n % d) : ['']], top: last.length ? last : ['?'], left: ['rest'], tone: tone && last.length ? { [tone]: [[0, last.length - 1]] } : {} } } }
        yield { at: 'start', say: n < 2 ? `${n} is smaller than 2, so it is no prime.` : `Is ${n} prime? Look for a number that divides it.`, vars: { n }, ...draw() }
        if (n < 2) return false
        for (let d = 2; d * d <= n; d += d === 2 ? 1 : 2) {
          tried.push(d)
          if (n % d === 0) { yield { at: 'divides', say: `${d} · ${n / d} = ${n}. There is a divisor, so ${n} is not prime.`, vars: { n, d }, ...draw('bad') }; return false }
          yield { at: 'try', say: `${n} divided by ${d} leaves ${n % d}. ${d === 2 ? 'From here on only odd numbers.' : `Go on with ${d + 2}.`}`, vars: { n, d }, ...draw('now') }
        }
        yield { at: 'end', say: `${tried.length ? 'The next divisor multiplied by itself would be larger' : '2 · 2 is larger already'}, so there is none. ${n} is prime.`, vars: { n }, ...draw('good') }
        return true
      },
      code: {
        python: `
def is_huge_prime(digits):
    n = int(digits)                          #@ start
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:                       #@ try
            return False                     #@ divides
        d += 1 if d == 2 else 2
    return True                              #@ end
`,
        js: `
function isHugePrime(digits) {
  const n = BigInt(digits);                  //@ start
  if (n < 2n) return false;
  let d = 2n;
  while (d * d <= n) {
    if (n % d === 0n) {                      //@ try
      return false;                          //@ divides
    }
    d += d === 2n ? 1n : 2n;
  }
  return true;                               //@ end
}
`,
        java: `
class Solution {
  static boolean isHugePrime(String digits) {
    long n = Long.parseLong(digits);         //@ start
    if (n < 2) return false;
    long d = 2;
    while (d * d <= n) {
      if (n % d == 0) {                      //@ try
        return false;                        //@ divides
      }
      d += d == 2 ? 1 : 2;
    }
    return true;                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isHugePrime(string digits) {
  long long n = stoll(digits);               //@ start
  if (n < 2) return false;
  long long d = 2;
  while (d * d <= n) {
    if (n % d == 0) {                        //@ try
      return false;                          //@ divides
    }
    d += d == 2 ? 1 : 2;
  }
  return true;                               //@ end
}
`,
      },
    },
    {
      id: 'draw-witnesses-by-lot',
      name: 'Draw witnesses by lot',
      time: 'O(r · log n)', space: 'O(1)',
      cost: 'Each of the r rounds needs about 60 squares for a number with 18 digits, and up to as many further products. With 20 rounds that is some 2,000 multiplications.',
      growth: false,
      idea: [
        'Do not look for a divisor, look for a witness. Take a prime such as 7 and any smaller number, multiplied by itself 6 times: divided by 7, it always leaves 1. In the same way 340 factors have to leave 1 if 341 is prime. If they do not, the number is caught.',
        'Some numbers get through that by luck, so look closer. Which numbers leave 1 when you square them? With the prime 13 only 1 and 12. With 15 there are also 4 and 11, because 16 and 121 are one more than a multiple of 15. A prime only allows 1 and the number just below itself.',
        '340 is 85 · 2 · 2. So work out the power with 85 factors and square it twice, and you see how the 1 comes about. For a prime the row begins with 1, or a 340 turns up before the last column. If neither happens, the base is a witness. Else draw another one.',
      ],
      right: [
        'Why do 6 factors leave 1 for the prime 7? Multiply each of 1 to 6 by 3: the rests are 3, 6, 2, 5, 1 and 4, the same numbers in another order. So their product is the same, although six times a 3 was added. These six together change nothing, they count as 1.',
        'And the squares: if x · x leaves 1, then x - 1 times x + 1 is a multiple of the number. A prime must divide one of the two, so x is 1 or one less than the prime. A product such as 341 can put its 31 into one and its 11 into the other.',
        'So a witness is proof that the number is not prime. If none is found, that is no proof. But for every other odd number at least three of four bases are witnesses. To miss them 20 times has a chance below one in a trillion.',
      ],
      use: 'For numbers of any size, also with hundreds of digits. There is no known list of bases for them, so they are drawn.',
      views: { powers: { type: 'grid', label: 'what the base leaves at each power' } },
      *steps({ digits }) {
        const n = Number(digits)
        if (n < 4 || n % 2 === 0) { yield { at: 'small', say: n < 4 ? `${n} is so small that you can say it at once: ${n < 2 ? 'not prime' : 'prime'}.` : `${n} is even and larger than 2, so it is not prime.`, vars: { n }, powers: { rows: [[n]], tone: { [n === 2 || n === 3 ? 'good' : 'bad']: [[0, 0]] } } }; return n === 2 || n === 3 }
        const exps = exponents(n), asked = [], rounds = 20
        yield { at: 'halve', say: `${n - 1} can be halved ${timesOf(exps.length - 1)}: ${[...exps].reverse().slice(0, 4).join(', ')}${exps.length > 4 ? ' and so on' : ''}. Begin with ${exps[0]} factors and square from there up to ${n - 1}.`, vars: { n }, powers: board(n, exps, asked) }
        for (let k = 0; k < rounds; k++) if (!(yield* ask(n, lot(n, k), k, asked, exps, { n, round: k + 1 }))) return false
        yield { at: 'end', say: `${rounds} bases were drawn, and none of them is a witness. So ${n} is prime, as good as certain.`, vars: { n }, powers: board(n, exps, asked) }
        return true
      },
      code: {
        python: `
from random import randrange

def is_huge_prime(digits):
    n = int(digits)
    if n < 4 or n % 2 == 0:
        return n == 2 or n == 3              #@ small
    odd, halvings = n - 1, 0                 #@ halve
    while odd % 2 == 0:
        odd //= 2
        halvings += 1

    def is_witness(base):
        x = pow(base, odd, n)                #@ ask
        if x == 1 or x == n - 1:
            return False
        for _ in range(halvings - 1):
            x = x * x % n                    #@ square
            if x == n - 1:
                return False                 #@ fits
        return True

    for _ in range(20):
        if is_witness(randrange(2, n - 1)):
            return False                     #@ caught
    return True                              #@ end
`,
        js: `
function power(base, exponent, n) {
  let result = 1n;
  for (let e = exponent; e > 0n; e /= 2n) {
    if (e % 2n === 1n) result = result * base % n;
    base = base * base % n;
  }
  return result;
}

function draw(n) {                           // from 2 to n - 2
  let digits = "";
  for (let i = 0; i < 20; i++) digits += Math.floor(Math.random() * 10);
  return 2n + BigInt(digits) % (n - 3n);
}

function isHugePrime(digits) {
  const n = BigInt(digits);
  if (n < 4n || n % 2n === 0n) return n === 2n || n === 3n;   //@ small
  let odd = n - 1n, halvings = 0;            //@ halve
  while (odd % 2n === 0n) {
    odd /= 2n;
    halvings++;
  }

  function isWitness(base) {
    let x = power(base, odd, n);             //@ ask
    if (x === 1n || x === n - 1n) return false;
    for (let i = 1; i < halvings; i++) {
      x = x * x % n;                         //@ square
      if (x === n - 1n) return false;        //@ fits
    }
    return true;
  }

  for (let round = 0; round < 20; round++) {
    if (isWitness(draw(n))) return false;    //@ caught
  }
  return true;                               //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.concurrent.ThreadLocalRandom;

class Solution {
  static boolean isWitness(long base, BigInteger odd, int halvings, BigInteger n) {
    BigInteger last = n.subtract(BigInteger.ONE);
    BigInteger x = BigInteger.valueOf(base).modPow(odd, n);   //@ ask
    if (x.equals(BigInteger.ONE) || x.equals(last)) return false;
    for (int i = 1; i < halvings; i++) {
      x = x.multiply(x).mod(n);              //@ square
      if (x.equals(last)) return false;      //@ fits
    }
    return true;
  }

  static boolean isHugePrime(String digits) {
    long n = Long.parseLong(digits);
    if (n < 4 || n % 2 == 0) return n == 2 || n == 3;   //@ small
    int halvings = Long.numberOfTrailingZeros(n - 1);   //@ halve
    BigInteger odd = BigInteger.valueOf((n - 1) >> halvings);
    for (int round = 0; round < 20; round++) {
      long base = ThreadLocalRandom.current().nextLong(2, n - 1);
      if (isWitness(base, odd, halvings, BigInteger.valueOf(n))) {
        return false;                        //@ caught
      }
    }
    return true;                             //@ end
  }
}
`,
        cpp: `
#include <random>
#include <string>
using namespace std;

long long timesMod(long long a, long long b, long long n) {
  return (long long)((__int128)a * b % n);   // 36 digits in between
}

long long power(long long base, long long exponent, long long n) {
  long long result = 1;
  for (; exponent > 0; exponent /= 2) {
    if (exponent % 2 == 1) result = timesMod(result, base, n);
    base = timesMod(base, base, n);
  }
  return result;
}

bool isWitness(long long base, long long odd, int halvings, long long n) {
  long long x = power(base, odd, n);         //@ ask
  if (x == 1 || x == n - 1) return false;
  for (int i = 1; i < halvings; i++) {
    x = timesMod(x, x, n);                   //@ square
    if (x == n - 1) return false;            //@ fits
  }
  return true;
}

bool isHugePrime(string digits) {
  long long n = stoll(digits);
  if (n < 4 || n % 2 == 0) return n == 2 || n == 3;   //@ small
  long long odd = n - 1;                     //@ halve
  int halvings = 0;
  while (odd % 2 == 0) {
    odd /= 2;
    halvings++;
  }
  mt19937_64 dice(random_device{}());
  uniform_int_distribution<long long> draw(2, n - 2);
  for (int round = 0; round < 20; round++) {
    if (isWitness(draw(dice), odd, halvings, n)) return false;   //@ caught
  }
  return true;                               //@ end
}
`,
      },
    },
    {
      id: 'always-the-same-twelve',
      name: 'Always ask the same twelve',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Twelve bases, each with at most about 120 multiplications. A prime has to pass all twelve, about 1,000 multiplications for 18 digits. Most other numbers are caught by the first base.',
      idea: [
        'The test stays the same, only the lot goes. Take the primes 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31 and 37 as bases, one after the other.',
        'If one of them divides the number, the answer is there at once: the number is prime only if it is this base itself. Otherwise look for a 1 at the beginning of the row or for `n - 1` before its end. The first base without either is a witness.',
      ],
      right: [
        'A witness is proof, for the same reasons as with bases drawn by lot. The other direction does not follow from a short argument. It was worked out by computer: people looked for the smallest number that is not prime and gets past the first twelve primes.',
        'It is 318,665,857,834,031,151,167,461 and has 24 digits. So below it there is none, and for 18 digits the answer is certain and not only likely.',
      ],
      use: 'For every number that fits into 64 bits. It is always right, never needs more than twelve bases, and works without random numbers.',
      views: { powers: { type: 'grid', label: 'what the base leaves at each power' } },
      *steps({ digits }) {
        const n = Number(digits)
        if (n < 2) { yield { at: 'small', say: `${n} is smaller than 2, so it is no prime.`, vars: { n }, powers: { rows: [[n]], tone: { bad: [[0, 0]] } } }; return false }
        const exps = exponents(n), asked = []
        yield { at: 'halve', say: n === 2 ? '2 is the first of the twelve bases.' : exps.length > 1 ? `${n - 1} can be halved ${timesOf(exps.length - 1)}, down to ${exps[0]}. These are the columns: each one is the square of the one before it.` : `${n - 1} is odd and cannot be halved.`, vars: { n }, powers: board(n, exps, asked) }
        for (const [k, base] of TWELVE.entries()) {
          if (n % base === 0) { yield { at: 'divides', say: n === base ? `${n} is this base itself, one of the twelve primes. The answer is true.` : `${base} divides ${n}. That settles it without any power: not prime.`, vars: { n, base }, powers: board(n, exps, asked) }; return n === base }
          if (!(yield* ask(n, base, k, asked, exps, { n }))) return false
        }
        yield { at: 'end', say: `None of the twelve is a witness. For numbers of this size that is proof: ${n} is prime.`, vars: { n }, powers: board(n, exps, asked) }
        return true
      },
      code: {
        python: `
def is_huge_prime(digits):
    n = int(digits)
    if n < 2:
        return False                         #@ small
    odd, halvings = n - 1, 0                 #@ halve
    while odd % 2 == 0:
        odd //= 2
        halvings += 1

    def is_witness(base):
        x = pow(base, odd, n)                #@ ask
        if x == 1 or x == n - 1:
            return False
        for _ in range(halvings - 1):
            x = x * x % n                    #@ square
            if x == n - 1:
                return False                 #@ fits
        return True

    for base in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % base == 0:
            return n == base                 #@ divides
        if is_witness(base):
            return False                     #@ caught
    return True                              #@ end
`,
        js: `
function power(base, exponent, n) {
  let result = 1n;
  for (let e = exponent; e > 0n; e /= 2n) {
    if (e % 2n === 1n) result = result * base % n;
    base = base * base % n;
  }
  return result;
}

function isHugePrime(digits) {
  const n = BigInt(digits);
  if (n < 2n) return false;                  //@ small
  let odd = n - 1n, halvings = 0;            //@ halve
  while (odd % 2n === 0n) {
    odd /= 2n;
    halvings++;
  }

  function isWitness(base) {
    let x = power(base, odd, n);             //@ ask
    if (x === 1n || x === n - 1n) return false;
    for (let i = 1; i < halvings; i++) {
      x = x * x % n;                         //@ square
      if (x === n - 1n) return false;        //@ fits
    }
    return true;
  }

  for (const base of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    if (n % base === 0n) return n === base;  //@ divides
    if (isWitness(base)) return false;       //@ caught
  }
  return true;                               //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static boolean isWitness(long base, BigInteger odd, int halvings, BigInteger n) {
    BigInteger last = n.subtract(BigInteger.ONE);
    BigInteger x = BigInteger.valueOf(base).modPow(odd, n);   //@ ask
    if (x.equals(BigInteger.ONE) || x.equals(last)) return false;
    for (int i = 1; i < halvings; i++) {
      x = x.multiply(x).mod(n);              //@ square
      if (x.equals(last)) return false;      //@ fits
    }
    return true;
  }

  static boolean isHugePrime(String digits) {
    long n = Long.parseLong(digits);
    if (n < 2) return false;                 //@ small
    int halvings = Long.numberOfTrailingZeros(n - 1);   //@ halve
    BigInteger odd = BigInteger.valueOf((n - 1) >> halvings);
    for (int base : new int[] {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
      if (n % base == 0) return n == base;   //@ divides
      if (isWitness(base, odd, halvings, BigInteger.valueOf(n))) {
        return false;                        //@ caught
      }
    }
    return true;                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long timesMod(long long a, long long b, long long n) {
  return (long long)((__int128)a * b % n);   // 36 digits in between
}

long long power(long long base, long long exponent, long long n) {
  long long result = 1;
  for (; exponent > 0; exponent /= 2) {
    if (exponent % 2 == 1) result = timesMod(result, base, n);
    base = timesMod(base, base, n);
  }
  return result;
}

bool isWitness(long long base, long long odd, int halvings, long long n) {
  long long x = power(base, odd, n);         //@ ask
  if (x == 1 || x == n - 1) return false;
  for (int i = 1; i < halvings; i++) {
    x = timesMod(x, x, n);                   //@ square
    if (x == n - 1) return false;            //@ fits
  }
  return true;
}

bool isHugePrime(string digits) {
  long long n = stoll(digits);
  if (n < 2) return false;                   //@ small
  long long odd = n - 1;                     //@ halve
  int halvings = 0;
  while (odd % 2 == 0) {
    odd /= 2;
    halvings++;
  }
  for (int base : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
    if (n % base == 0) return n == base;     //@ divides
    if (isWitness(base, odd, halvings, n)) return false;   //@ caught
  }
  return true;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only looks if the power of 2 leaves 1',
      js: `
function isHugePrime(digits) {
  const n = BigInt(digits);
  if (n < 3n) return n === 2n;
  let result = 1n, base = 2n;
  for (let e = n - 1n; e > 0n; e /= 2n) {
    if (e % 2n === 1n) result = result * base % n;
    base = base * base % n;
  }
  return result === 1n;
}
`,
    },
    {
      name: 'Asks the 2 with its squares, and nobody else',
      js: `
function isHugePrime(digits) {
  const n = BigInt(digits);
  if (n < 3n || n % 2n === 0n) return n === 2n;
  let odd = n - 1n, halvings = 0;
  while (odd % 2n === 0n) { odd /= 2n; halvings++; }
  let x = 1n, base = 2n;
  for (let e = odd; e > 0n; e /= 2n) {
    if (e % 2n === 1n) x = x * base % n;
    base = base * base % n;
  }
  if (x === 1n || x === n - 1n) return true;
  for (let i = 1; i < halvings; i++) { x = x * x % n; if (x === n - 1n) return true; }
  return false;
}
`,
    },
    {
      name: 'Divides by the twelve primes and stops there',
      js: `
function isHugePrime(digits) {
  const n = BigInt(digits);
  if (n < 2n) return false;
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) if (n % p === 0n) return n === p;
  return true;
}
`,
    },
    {
      name: 'Squares with ordinary numbers in JavaScript',
      js: `
function isHugePrime(digits) {
  const n = Number(digits), bases = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];
  if (n < 2) return false;
  let odd = n - 1, halvings = 0;
  while (odd > 0 && odd % 2 === 0) { odd /= 2; halvings++; }
  for (const p of bases) {
    if (n % p === 0) return n === p;
    let x = 1, base = p;
    for (let e = odd; e > 0; e = Math.floor(e / 2)) { if (e % 2 === 1) x = x * base % n; base = base * base % n; }
    let fine = x === 1 || x === n - 1;
    for (let i = 1; i < halvings && !fine; i++) { x = x * x % n; fine = x === n - 1; }
    if (!fine) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only the last power is checked', text: '2 with 340 factors leaves 1 when divided by 341, just as with a prime. But on the way there the 1 comes from 32 · 32, and that gives it away. Without the squares some numbers are never caught.', wrong: 'Only looks if the power of 2 leaves 1', shows: { digits: '341' } },
    { title: 'One base is not enough', text: '2047 is 23 · 89, and the 2 sees nothing wrong with it, squares or not. The 3 finds it at once. Different bases are fooled by different numbers, so ask all twelve.', wrong: 'Asks the 2 with its squares, and nobody else', shows: { digits: '2047' } },
    { title: 'Bases are not divisors', text: 'The twelve primes are not there to divide the number. 1763 is 41 · 43 and passes all twelve divisions. They are raised to a power, and that also finds numbers whose divisors are large.', wrong: 'Divides by the twelve primes and stops there', shows: { digits: '1763' } },
    { title: 'Products that are too long', text: 'Two rests with 18 digits make a product with 36. In 64 bits it is cut off, and JavaScript numbers are rounded from 16 digits on. Then real primes are thrown out, in JavaScript already from about 95 million on, in 64 bits from about 3 billion on, and nothing warns you.' },
    { title: 'A base that is the number itself', text: 'For 13 the base 13 leaves 0, and 0 is neither 1 nor 12. The test would call 13 a product. So look first whether the base divides the number, and if it does, whether they are equal.' },
  ],
  questions: [
    { q: 'Does the test also tell me the divisors?', a: 'Not as a rule. A witness only proves that there are some. If it is caught by a square, you are lucky: from 32 you get 31 and 33, and their greatest common divisors with 341 are 31 and 11.' },
    { q: 'Why is the 1 at the end not enough?', a: 'For 561 there are 558 bases from 2 to 559, and 318 of them leave 1 with 560 factors. With the squares only 8 of them still see nothing wrong.' },
    { q: 'Do I need all twelve bases?', a: 'For 18 digits the first nine are enough, that is 2 to 23. The smallest number that gets past them has 19 digits. The other three cost almost nothing and are on the safe side.' },
    { q: 'How many numbers have to be drawn until one is prime?', a: 'Among numbers with 18 digits about one in 41 is prime. If you leave out the even ones, it takes about 20 tries.' },
    { q: 'What about numbers with 300 digits?', a: 'The way with drawn bases works for them too, and it is what programs use. After 40 rounds a mistake is less likely than a fault in the computer itself.' },
  ],
  related: ['is-it-a-prime-number', 'power-by-halving', 'split-a-number-into-primes', 'remainder-of-sums-and-products', 'all-primes-up-to-n'],
}
