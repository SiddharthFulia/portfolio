const P = 1000003
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { let p = Math.max(2, n); while (!isPrime(p)) p--; return p }
const divisorsOf = (n) => { const low = []; for (let d = 1; d * d <= n; d++) if (n % d === 0) low.push(d); return [...low, ...low.toReversed().map((d) => n / d).filter((d) => d * d > n)] }
const powerBy = (a, e, m) => { let out = 1n; const M = BigInt(m); let x = BigInt(a) % M; for (let k = BigInt(e); k > 0n; k >>= 1n) { if (k & 1n) out = (out * x) % M; x = (x * x) % M } return Number(out % M) }
const totient = (n) => { let free = n; for (let q = 2, rest = n; rest > 1; q++) { if (q * q > rest) q = rest; if (rest % q) continue; free -= free / q; while (rest % q === 0) rest /= q } return free }
const count = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : `${words[0]}`)
const up = (k, e) => `${k}${[...`${e}`].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`

// The ring with its places, the first one on top
const ring = (n, { names = range(1, n + 1), edges = [], tone = {} } = {}) => ({
  nodes: names.map(String), edges, tone,
  pos: range(0, n).map((i) => [Math.sin((2 * Math.PI * i) / n), -Math.cos((2 * Math.PI * i) / n)]),
})
const wire = (n, from = 0) => (n > 2 ? range(0, n).map((i) => [from + i, from + ((i + 1) % n)]) : n === 2 ? [[from, from + 1]] : [])
const inColour = (text) => ({ now: [...text].flatMap((c, i) => (c === 'A' ? [i] : [])), pair: [...text].flatMap((c, i) => (c === 'B' ? [i] : [])), kept: [...text].flatMap((c, i) => (c === 'C' ? [i] : [])) })
const hung = (text) => ring(text.length, { names: [...text], edges: wire(text.length), tone: inColour(text) })
const side = (a, b) => ({ nodes: [...a, ...b], edges: [...wire(a.length), ...wire(b.length, a.length)], pos: [a, b].flatMap((text, s) => ring(text.length).pos.map(([x, y]) => [x + 2.8 * s, y])), tone: inColour(a + b) })
const turned = (n, by) => ring(n, { edges: by % n ? range(0, n).map((i) => [i, (i + by) % n]) : [], tone: { now: range(0, n).filter((i) => i % gcd(by, n) === 0) } })
// A mirror line: the place i changes with the place (line - i)
const mirrored = (n, line, both) => { const to = (i) => (((line - i) % n) + n) % n; return ring(n, { edges: range(0, n).filter((i) => to(i) !== i && (both || i < to(i))).map((i) => [i, to(i)]), tone: { now: range(0, n).filter((i) => to(i) === i) } }) }
// The last steps are the same in every way: what the mirror lines leave alone, and the answer
function* mirrors(n, k, first, rest, directed) {
  const long = Math.floor((n + 1) / 2), full = powerBy(k, long, P), flips = n % 2 ? full : (((full * (1 + k)) % P) * ((P + 1) / 2)) % P
  yield { at: 'mirror', say: n === 1 ? 'Mirroring changes nothing on a ring with one place.' : n % 2 ? `Now the mirror lines. Each of the ${n} goes through one place and joins the others in pairs. That makes ${long} loops, so it leaves ${up(k, long)} patterns alone.` : `Now the mirror lines. ${n / 2 === 1 ? 'One goes' : `${n / 2} of them go`} between the places and ${n / 2 === 1 ? 'joins' : 'join'} all in pairs. That makes ${count(n / 2, 'loop', 'loops')} and ${up(k, n / 2)} patterns.`, vars: { turned: first }, ring: mirrored(n, n % 2 ? 0 : -1, directed), ...rest }
  if (n % 2 === 0) yield { at: ['mirror', 'even'], say: `The other ${n / 2 === 1 ? 'one goes' : `${n / 2} go`} through two places, which stay alone. That is one loop more, ${up(k, n / 2 + 1)} patterns. On average a mirror line leaves ${flips.toLocaleString('en-US')} alone.`, vars: { turned: first, flips }, ring: mirrored(n, 0, directed) }
  const both = ((first + flips) % P) * ((P + 1) / 2) % P
  yield { at: ['both', 'end'], say: first + flips === 2 * both ? `Turns and mirror lines are equally many. So take the middle of ${first.toLocaleString('en-US')} and ${flips.toLocaleString('en-US')}: ${both.toLocaleString('en-US')}.` : `Take the middle of ${first.toLocaleString('en-US')} and ${flips.toLocaleString('en-US')}. Halving by this prime means times 500,002, and that gives ${both.toLocaleString('en-US')}.`, ring: ring(n) }
  return [first, both]
}

// The best way as JavaScript, with the places open where people go wrong
const quick = ({ m = 'P * n', share = 'n / d', divide = 'Number(total % m) / n', odd = 'n % 2 === 0', times = '' } = {}) => `
const P = 1000003, HALF = 500002;

function power(base, exponent, m) {
  let result = 1n, x = BigInt(base) % BigInt(m);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % BigInt(m);
    x = x * x % BigInt(m);
  }
  return Number(result);
}

function free(number) {
  let out = number, rest = number;
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    out -= out / q;
    while (rest % q === 0) rest /= q;
  }
  return rest > 1 ? out - out / rest : out;
}

function waysToHang(n, k) {
  const m = BigInt(${m});
  let total = 0n;
  const add = (d) => {
    total += BigInt(${times || `free(${share})`}) * BigInt(power(k, d, m));
  };
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    add(d);
    if (d * d !== n) add(n / d);
  }
  const turned = ${divide};
  let flips = power(k, Math.floor((n + 1) / 2), P);
  if (${odd}) flips = flips * ((1 + k) % P) % P * HALF % P;
  return [turned, (turned + flips) * HALF % P];
}
`

export default {
  rank: 26014,
  title: 'Ways to hang ornaments on a ring',
  known: ["Burnside's lemma", 'counting necklaces', 'Pólya enumeration'],
  also: ['number of necklaces', 'number of bracelets', 'colourings of a ring up to rotation', 'necklaces and bracelets', 'polya counting'],
  level: 'very hard',
  sections: ['numbers', 'dp-advanced'],
  parts: { 'number-theory': 'counting-what-looks-alike' },
  tags: ['counting', 'combinations', 'maths', 'remainders', 'primes'],
  topics: [],
  about: 'A ring with a billion places and a billion colours. How many patterns are there, if a turned ring is still the same ring?',

  task: [
    'A wire ring has `n` places at equal distances, and at each place hangs one ornament. They come in `k` colours, and there are enough of each. Not every colour has to be used.',
    'Count the patterns in two ways. First, two patterns are the same if one becomes the other when the ring is turned. Second, the ring may also be taken down and turned over, so a pattern and its mirror image are the same too.',
    'Return both counts in a list, the one with turns only first. They get very large, so give the remainder of each by the prime 1,000,003.',
  ],
  call: {
    name: 'waysToHang',
    takes: {
      n: { type: 'int', label: 'Places n', min: 1, max: 1000000000, most: 12 },
      k: { type: 'int', label: 'Colours k', min: 1, max: 1000000000, most: 6 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 6, k: 3 }, out: [130, 92], why: 'Of the 729 ways to fill the places, 130 are different after turning. Among them are 38 pairs like AABCCC and AACCCB, mirror images of each other that no turn makes equal. So 92 remain.' },
    { in: { n: 7, k: 2 }, out: [20, 18], why: 'There are 2 patterns in one colour. The other 126 fillings form groups of seven, which makes 18 more. Two pairs are mirror images, so the second count is 18.' },
    { in: { n: 9, k: 6 }, out: [119793, 563786], why: 'With turns only there are 1,119,796 patterns. That is 119,793 more than the prime.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000', so: 'Not even the turns can be tried one by one. n can also be a multiple of 1,000,003, and then it has no partner to divide with.', met: ({ n }) => n === 1 || n === 1000000000 },
    { is: 'k from 1 to 1,000,000,000', so: 'Numbers up to 1,000,003 · n have 16 digits, and their products 31. Java has `BigInteger` for that, JavaScript `BigInt` and C++ `__int128`.', met: ({ k }) => k === 1 || k === 1000000000 },
  ],
  hints: [
    'Most patterns belong to a group of `n` that are turned into each other, but a regular one such as ABABAB has fewer. So dividing by `n` is wrong. How often does a pattern come up, if you list for each of the `n` turns all patterns that the turn does not change?',
    'A turn by `r` places leads from place to place and back to the start. All places on this way need the same colour. How many such ways are there on the ring?',
    'The number of loops is the largest common divisor of `r` and `n`. So only the divisors of `n` occur. For how many `r` does each one occur? To divide by `n` at the end, work with remainders by `1,000,003 · n`.',
  ],
  asks: {
    views: { rings: { type: 'graph', label: 'two rings with six places and three colours' } },
    *steps() {
      yield { say: 'Six places and the colours A, B and C. These two are the same pattern: turn the first one by two places.', vars: { n: 6, k: 3 }, rings: side('AABCCC', 'CCAABC') }
      yield { say: 'These are not the same. In the first one the two A hang side by side, and turning keeps it like that.', rings: side('AABCCC', 'ABACCC') }
      yield { say: 'Here no turn helps. Clockwise, the two A are followed by the B in the first ring, and by a C in the second.', rings: side('AABCCC', 'AACCCB') }
      yield { say: 'But they are mirror images. For the first count they are two patterns, for the second count only one.', rings: side('AABCCC', 'AACCCB') }
      yield { say: 'With turns only there are 130 patterns, and with mirroring 92. Return both.', vars: { answer: '130, 92' }, rings: side('AABCCC', 'AACCCB') }
    },
  },
  hidden: [
    { name: 'One place, one colour', in: { n: 1, k: 1 }, breaks: 'A mirror line on a ring with a single place. There is one pattern in both counts.' },
    { name: 'Two places', in: { n: 2, k: 5 }, breaks: 'Counting AB and BA twice. There are 15 patterns, and mirroring joins no more of them.', catches: ['Divides all fillings by n', 'Mirrors an even ring like an odd one'] },
    { name: 'Four places, five colours', in: { n: 4, k: 5 }, breaks: 'Giving each divisor the number of turns that belongs to another one. Two turns have one loop here, one has two and one has four.', catches: ['Mixes up a divisor and its partner', 'Counts each divisor once', 'Mirrors an even ring like an odd one'] },
    { name: 'A prime number of places', in: { n: 7, k: 4 }, breaks: 'Dividing 4 to the power of 7 by 7. The four patterns in one colour are groups of their own.', catches: ['Divides all fillings by n', 'Counts each divisor once'] },
    { name: 'The square of a prime', in: { n: 9, k: 2 }, breaks: 'Forgetting that two turns have three loops, and six turns only one.', catches: ['Mixes up a divisor and its partner', 'Divides all fillings by n'] },
    { name: 'Large and with many divisors', size: 735134400, make: (r, n) => ({ n, k: r.int(2, 1000000000) }), breaks: 'Trying all turns. This number has 1,344 divisors, the most of all below a billion.', catches: ['turn-by-turn', 'Mixes up a divisor and its partner'] },
    { name: 'The places are a multiple of the prime', size: 999002997, make: (r, n) => ({ n: n < P ? n : n - (n % P), k: 1000000000 }), want: ({ n }) => (n === 999002997 ? [255160, 490382] : undefined), breaks: 'Dividing by n with its partner. n is 999 times the prime, so it leaves 0 and has none.', catches: ['turn-by-turn', 'Divides by n with its partner'] },
    { name: 'The prime 720 times', size: 720002160, make: (r, n) => ({ n: n < P ? n : n - (n % P), k: r.int(2, 1000000000) }), breaks: 'The same trap with an even number of places, and with 60 divisors.', catches: ['turn-by-turn', 'Divides by n with its partner', 'Mirrors an even ring like an odd one'] },
    { name: 'Places and colours are both a multiple', size: 500001500, make: (r, n) => ({ n: n < P ? n : n - (n % P), k: 999 * P }), breaks: 'Shortening the colours to 0 at once. They are a multiple of the prime, but so is n, and the counts are not 0.', catches: ['turn-by-turn', 'Divides by n with its partner'] },
    { name: 'The largest prime below a billion', size: 1000000000, make: (r, n) => ({ n: primeUpTo(n), k: r.int(2, 1000000000) }), breaks: 'Going through all turns. All but one of them have a single loop.', catches: ['turn-by-turn', 'Divides all fillings by n'] },
    { name: 'The square of a large prime', size: 1000000000, make: (r, n) => { const p = primeUpTo(Math.floor(Math.sqrt(n))); return { n: p * p, k: r.int(2, 1000000000) } }, breaks: 'Taking the root twice as a divisor.', catches: ['turn-by-turn', 'Counts each divisor once'] },
    { name: 'Everything at the limit', size: 1000000000, make: (r, n) => ({ n, k: 1000000000 }), want: ({ n }) => (n === 1000000000 ? [365947, 585524] : undefined), breaks: 'Products with 31 digits, which do not fit into 64 bits.', catches: ['turn-by-turn', 'Mirrors an even ring like an odd one'] },
  ],
  random: (r, size) => (size ? { n: r.int(Math.ceil(size / 2), size), k: r.int(1, 1000000000) } : { n: r.int(1, 12), k: r.int(1, 6) }),
  worst: (n) => ({ n: Math.max(1, n), k: 3 }),

  approaches: [
    {
      id: 'turn-by-turn',
      name: 'Ask every turn what it leaves alone',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Each of the n turns needs a common divisor and a power. For a billion places that takes minutes in every language.',
      idea: [
        'Listing the patterns is hopeless, and dividing all `k` to the power of `n` fillings by `n` is wrong. But there is an average that is right: count for each turn the fillings it does not change, add that up over all `n` turns, and divide by `n`.',
        'A turn by `r` places is easy to judge. Follow it from a place until you are back. All places on this loop need the same colour, and there are `gcd(r, n)` loops. So `k` to the power of this number stay as they are.',
        'For the second count the `n` mirror lines are added. Each joins places in pairs, apart from the ones it goes through.',
      ],
      right: [
        'Take one pattern that can be turned into `g` different fillings. Each of these is left alone by exactly `n / g` turns, as the `n` turns are spread evenly over the `g`. Together that makes `g · n / g = n`. So every pattern adds `n` to the sum, a regular one as well as any other, and the sum divided by `n` is the number of patterns.',
        'With the mirror lines there are `2n` movements instead of `n`, and the same argument holds. The sum is a multiple of `n`, so its remainder by `1,000,003 · n`, divided by `n`, is the remainder of the quotient by 1,000,003.',
      ],
      use: 'For rings with up to some hundred thousand places, and to check the quick ways.',
      views: { ring: { type: 'graph', directed: true, label: 'one turn and a loop of it, later mirror lines' }, loops: { type: 'row', bars: true, label: 'loops of the turn by 0, 1, 2 … places' } },
      *steps({ n, k }) {
        const cells = Array(n).fill(''), m = P * n
        let total = 0
        yield { at: 'begin', say: `Go through the ${count(n, 'turn', 'turns')} by 0 to ${n - 1} places. How many fillings does each leave as they are?`, vars: { n, k, total }, ring: turned(n, 0), loops: { cells: [...cells] } }
        for (let turn = 0; turn < n; turn++) {
          const loops = gcd(turn, n)
          cells[turn] = loops
          total += powerBy(k, loops, m)
          yield { at: ['loops', 'add'], say: turn === 0 ? `The turn by 0 changes nothing. Every place is a loop of its own, so it leaves all ${up(k, n)} fillings alone.` : `Turn by ${turn}: the arrows close into ${count(loops, 'loop', 'loops')}. A loop needs one colour, so ${up(k, loops)} fillings stay the same.`, vars: { turn, loops, total }, ring: turned(n, turn), loops: { cells: [...cells], tone: { now: [turn] } } }
        }
        const first = (total % m) / n
        yield { at: 'turned', say: total < m ? `Together ${total.toLocaleString('en-US')}. Divided by ${n} that is ${first.toLocaleString('en-US')}, the first count.` : `The sum leaves ${(total % m).toLocaleString('en-US')} by 1,000,003 · ${n}. Divided by ${n} that is ${first.toLocaleString('en-US')}, the first count.`, vars: { total, turned: first }, ring: turned(n, 0), loops: { cells: [...cells], tone: { good: range(0, n) } } }
        return yield* mirrors(n, k, first, { loops: { cells: [...cells] } }, true)
      },
      code: {
        python: `
from math import gcd

P, HALF = 1000003, 500002

def with_mirrors(n, k, turned):
    flips = pow(k, (n + 1) // 2, P)          #@ mirror
    if n % 2 == 0:
        flips = flips * (1 + k) * HALF % P   #@ even
    return (turned + flips) * HALF % P       #@ both

def ways_to_hang(n, k):
    m, total = P * n, 0                      #@ begin
    for turn in range(n):
        loops = gcd(turn, n)                 #@ loops
        total += pow(k, loops, m)            #@ add
    turned = total % m // n                  #@ turned
    return [turned, with_mirrors(n, k, turned)]   #@ end
`,
        js: `
const P = 1000003, HALF = 500002;

function power(base, exponent, m) {
  let result = 1n, x = BigInt(base) % m;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % m;
    x = x * x % m;
  }
  return result;
}

function gcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function withMirrors(n, k, turned) {
  let flips = Number(power(k, Math.floor((n + 1) / 2), BigInt(P)));   //@ mirror
  if (n % 2 === 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
  return (turned + flips) * HALF % P;        //@ both
}

function waysToHang(n, k) {
  const m = BigInt(P * n);                   //@ begin
  let total = 0n;                            //@ begin
  for (let turn = 0; turn < n; turn++) {
    const loops = gcd(turn, n);              //@ loops
    total += power(k, loops, m);             //@ add
  }
  const turned = Number(total % m) / n;      //@ turned
  return [turned, withMirrors(n, k, turned)];   //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static final long P = 1000003, HALF = 500002;

  static long power(long base, long exponent, long m) {
    return BigInteger.valueOf(base)
        .modPow(BigInteger.valueOf(exponent), BigInteger.valueOf(m)).longValue();
  }

  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long withMirrors(long n, long k, long turned) {
    long flips = power(k, (n + 1) / 2, P);   //@ mirror
    if (n % 2 == 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
    return (turned + flips) * HALF % P;      //@ both
  }

  static int[] waysToHang(int n, int k) {
    long m = P * n, total = 0;               //@ begin
    for (int turn = 0; turn < n; turn++) {
      long loops = gcd(turn, n);             //@ loops
      total = (total + power(k, loops, m)) % m;   //@ add
    }
    long turned = total / n;                 //@ turned
    return new int[] {(int) turned, (int) withMirrors(n, k, turned)};   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

const long long P = 1000003, HALF = 500002;

long long power(long long base, long long exponent, long long m) {
  long long result = 1, x = base % m;
  for (long long e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) result = (__int128) result * x % m;
    x = (__int128) x * x % m;
  }
  return result % m;
}

long long withMirrors(long long n, long long k, long long turned) {
  long long flips = power(k, (n + 1) / 2, P);   //@ mirror
  if (n % 2 == 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
  return (turned + flips) * HALF % P;        //@ both
}

vector<int> waysToHang(int n, int k) {
  long long m = P * n, total = 0;            //@ begin
  for (int turn = 0; turn < n; turn++) {
    int loops = gcd(turn, n);                //@ loops
    total = (total + power(k, loops, m)) % m;   //@ add
  }
  long long turned = total / n;              //@ turned
  return {(int) turned, (int) withMirrors(n, k, turned)};   //@ end
}
`,
      },
    },
    {
      id: 'by-the-shortest-repeat',
      name: 'Sort the fillings by when they repeat',
      time: 'O(√n + d²)', space: 'O(d)',
      cost: 'd is the number of divisors of n, at most 1,344. Finding them takes 31,623 divisions, and comparing them in pairs less than a million steps.',
      growth: false,
      idea: [
        'Dividing by the size of a group is fine when all groups have the same size. So first sort the fillings by the smallest number of places after which they repeat. It is a divisor `d` of `n`.',
        'Fillings that repeat after `d` places are known from their first `d` ornaments, so there are `k` to the power of `d`. Take away the ones that repeat earlier, after a smaller divisor of `d`. The rest stand in groups of exactly `d`, so divide them by `d`.',
      ],
      right: 'If a filling repeats after `a` places and after `b`, it also repeats after their largest common divisor. So the smallest repeat divides every other one, `n` too. A filling whose smallest repeat is `d` looks different after 1, 2 … `d - 1` turns and the same after `d`. So its group has `d` members, and each pattern is counted once. All divisors `d` divide `1,000,003 · n`, so the division is exact for the remainders as well.',
      use: 'When you also want to know how many patterns have no regularity at all. They are the last column.',
      views: { ring: { type: 'graph', label: 'a filling with this repeat, later mirror lines' }, table: { type: 'grid', label: 'one column for each divisor of n' } },
      *steps({ n, k }) {
        const divisors = divisorsOf(n), own = [], rings = [], m = P * n
        const table = (tone = {}) => ({ rows: [divisors.map((d, i) => (i <= own.length - (own.length ? 1 : 0) && own.length ? up(k, d) : '')), divisors.map((_, i) => own[i] ?? ''), divisors.map((_, i) => rings[i] ?? '')].map((row, r) => (r === 0 ? row.map((x, i) => (i < own.length ? x : '')) : row)), top: divisors.map(String), left: ['all', 'new', 'rings'], tone })
        yield { at: 'divisors', say: `A filling repeats after a number of places that divides ${n}: ${divisors.length > 1 ? `${divisors.slice(0, -1).join(', ')} or ${n}` : n}.`, vars: { n, k }, ring: ring(n), table: table() }
        let first = 0
        for (const [i, d] of divisors.entries()) {
          const smaller = range(0, i).filter((j) => d % divisors[j] === 0), all = powerBy(k, d, m)
          own.push((((all - smaller.reduce((sum, j) => sum + own[j], 0)) % m) + m) % m)
          rings.push(own[i] / d)
          first = (first + rings[i]) % P
          const text = range(0, n).map((p) => ((p + 1) % d === 0 && d > 1 && k > 1 ? 'B' : 'A')).join('')
          yield { at: ['all', ...(smaller.length ? ['less'] : []), 'rings'], say: d === 1 ? `Repeat after 1 place: ${count(k, 'filling', 'fillings')}, one for each colour. None changes when it is turned, so these are ${count(k, 'pattern', 'patterns')}.` : `Repeat after ${d} places: ${up(k, d)} fillings. Without the ${list(smaller.map((j) => own[j].toLocaleString('en-US')))} that repeat earlier ${own[i].toLocaleString('en-US')} ${k ** d > m ? 'remain (by 1,000,003 · n)' : 'remain'}, in groups of ${d}: ${rings[i].toLocaleString('en-US')}.`, vars: { d, turned: first }, ring: hung(text), table: table({ now: [[1, i], [2, i]], pair: smaller.map((j) => [1, j]) }) }
        }
        yield { at: 'turned', say: `All groups together: ${divisors.length > 1 && divisors.length < 7 ? `${rings.map((x) => x.toLocaleString('en-US')).join(' + ')}, that is ` : ''}${first.toLocaleString('en-US')} ${first === 1 ? 'pattern' : 'patterns'} with turns only.`, vars: { turned: first }, ring: ring(n), table: table({ good: divisors.map((_, i) => [2, i]) }) }
        return yield* mirrors(n, k, first, { table: table() }, false)
      },
      code: {
        python: `
P, HALF = 1000003, 500002

def with_mirrors(n, k, turned):
    flips = pow(k, (n + 1) // 2, P)          #@ mirror
    if n % 2 == 0:
        flips = flips * (1 + k) * HALF % P   #@ even
    return (turned + flips) * HALF % P       #@ both

def divisors_of(n):
    small, d = [], 1                         #@ divisors
    while d * d <= n:
        if n % d == 0:
            small.append(d)                  #@ divisors
        d += 1
    return small + [n // d for d in reversed(small) if d * d != n]   #@ divisors

def ways_to_hang(n, k):
    m, divisors, own, turned = P * n, divisors_of(n), [], 0
    for d in divisors:
        fresh = pow(k, d, m)                 #@ all
        for i in range(len(own)):
            if d % divisors[i] == 0:
                fresh -= own[i]              #@ less
        own.append(fresh % m)                #@ rings
        turned = (turned + own[-1] // d) % P #@ rings
    both = with_mirrors(n, k, turned)        #@ turned
    return [turned, both]                    #@ end
`,
        js: `
const P = 1000003, HALF = 500002;

function power(base, exponent, m) {
  let result = 1n, x = BigInt(base) % m;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % m;
    x = x * x % m;
  }
  return Number(result);
}

function withMirrors(n, k, turned) {
  let flips = power(k, Math.floor((n + 1) / 2), BigInt(P));   //@ mirror
  if (n % 2 === 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
  return (turned + flips) * HALF % P;        //@ both
}

function divisorsOf(n) {
  const small = [], large = [];              //@ divisors
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    small.push(d);                           //@ divisors
    if (d * d !== n) large.push(n / d);      //@ divisors
  }
  return small.concat(large.reverse());      //@ divisors
}

function waysToHang(n, k) {
  const m = P * n, divisors = divisorsOf(n), own = [];
  let turned = 0;
  for (const d of divisors) {
    let fresh = power(k, d, BigInt(m));      //@ all
    for (let i = 0; i < own.length; i++) {
      if (d % divisors[i] === 0) fresh = (fresh - own[i] + m) % m;   //@ less
    }
    own.push(fresh);                         //@ rings
    turned = (turned + fresh / d) % P;       //@ rings
  }
  const both = withMirrors(n, k, turned);    //@ turned
  return [turned, both];                     //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

class Solution {
  static final long P = 1000003, HALF = 500002;

  static long power(long base, long exponent, long m) {
    return BigInteger.valueOf(base)
        .modPow(BigInteger.valueOf(exponent), BigInteger.valueOf(m)).longValue();
  }

  static long withMirrors(long n, long k, long turned) {
    long flips = power(k, (n + 1) / 2, P);   //@ mirror
    if (n % 2 == 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
    return (turned + flips) * HALF % P;      //@ both
  }

  static List<Long> divisorsOf(long n) {
    List<Long> small = new ArrayList<>();    //@ divisors
    for (long d = 1; d * d <= n; d++) {
      if (n % d == 0) small.add(d);          //@ divisors
    }
    for (int i = small.size() - 1; i >= 0; i--) {
      long d = small.get(i);                 //@ divisors
      if (d * d != n) small.add(n / d);      //@ divisors
    }
    return small;                            //@ divisors
  }

  static int[] waysToHang(int n, int k) {
    long m = P * n, turned = 0;
    List<Long> divisors = divisorsOf(n);
    long[] own = new long[divisors.size()];
    for (int j = 0; j < own.length; j++) {
      long d = divisors.get(j);
      long fresh = power(k, d, m);           //@ all
      for (int i = 0; i < j; i++) {
        if (d % divisors.get(i) == 0) fresh -= own[i];   //@ less
      }
      own[j] = (fresh % m + m) % m;          //@ rings
      turned = (turned + own[j] / d) % P;    //@ rings
    }
    long both = withMirrors(n, k, turned);   //@ turned
    return new int[] {(int) turned, (int) both};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long P = 1000003, HALF = 500002;

long long power(long long base, long long exponent, long long m) {
  long long result = 1, x = base % m;
  for (long long e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) result = (__int128) result * x % m;
    x = (__int128) x * x % m;
  }
  return result % m;
}

long long withMirrors(long long n, long long k, long long turned) {
  long long flips = power(k, (n + 1) / 2, P);   //@ mirror
  if (n % 2 == 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
  return (turned + flips) * HALF % P;        //@ both
}

vector<long long> divisorsOf(long long n) {
  vector<long long> small;                   //@ divisors
  for (long long d = 1; d * d <= n; d++) {
    if (n % d == 0) small.push_back(d);      //@ divisors
  }
  for (int i = (int) small.size() - 1; i >= 0; i--) {
    long long d = small[i];                  //@ divisors
    if (d * d != n) small.push_back(n / d);  //@ divisors
  }
  return small;                              //@ divisors
}

vector<int> waysToHang(int n, int k) {
  long long m = P * n, turned = 0;
  vector<long long> divisors = divisorsOf(n), own;
  for (long long d : divisors) {
    long long fresh = power(k, d, m);        //@ all
    for (size_t i = 0; i < own.size(); i++) {
      if (d % divisors[i] == 0) fresh -= own[i];   //@ less
    }
    own.push_back((fresh % m + m) % m);      //@ rings
    turned = (turned + own.back() / d) % P;  //@ rings
  }
  long long both = withMirrors(n, k, turned);   //@ turned
  return {(int) turned, (int) both};         //@ end
}
`,
      },
    },
    {
      id: 'turns-by-divisor',
      name: 'Put turns with equally many loops together',
      time: 'O(√n + d · log n)', space: 'O(log n)',
      cost: 'At most 31,623 divisions for the primes and as many for the divisors. Then one power for each of the d divisors, of which there are at most 1,344.',
      growth: false,
      idea: [
        'The first way asks a billion turns, but their answers depend only on `gcd(r, n)`. That is always a divisor `d` of `n`. So go through the divisors and count how many turns each one stands for.',
        '`gcd(r, n) = d` means that `r` is `d` times a number below `n / d` which has no common divisor with `n / d`. How many of those there are follows from the primes of `n`: take the share `n / d` and remove one part in `p` for each prime `p` in it.',
      ],
      right: 'Every turn has exactly one largest common divisor with `n`, so the divisors split the `n` turns into groups and none is counted twice. Inside a group all turns have the same number of loops. So the sum is the one of the first way, only sorted, and the average that was right there is right here.',
      use: 'Always when something with turns is counted: rings, wheels, round tables. The same grouping adds up common divisors.',
      views: { ring: { type: 'graph', label: 'the turn by d places, later mirror lines' }, table: { type: 'grid', label: 'one column for each divisor of n' } },
      *steps({ n, k }) {
        const divisors = divisorsOf(n), primes = range(2, n + 1).filter((q) => n % q === 0 && isPrime(q)), m = P * n, done = []
        const table = (tone = {}) => ({ rows: [divisors.map((d, i) => (i < done.length ? totient(n / d) : '')), divisors.map((d, i) => (i < done.length ? up(k, d) : ''))], top: divisors.map(String), left: ['turns', 'each'], tone })
        const loopsOf = (d) => ring(n, { edges: d === n ? [] : range(0, n).map((i) => [i, (i + d) % n]).filter(([a, b], i, all) => !all.slice(0, i).some(([x, y]) => x === b && y === a)), tone: { now: range(0, n).filter((i) => i % d === 0) } })
        let total = 0
        yield { at: 'primes', say: primes.length ? `The number of loops divides ${n}, so only ${divisors.join(', ')} are possible. The ${primes.length > 1 ? 'primes' : 'only prime'} of ${n} ${primes.length > 1 ? 'are' : 'is'} ${primes.join(' and ')}.` : 'With one place there is one turn, and it has one loop.', vars: { n, k, primes: primes.join(', ') || 'none' }, ring: ring(n), table: table() }
        for (const [i, d] of divisors.entries()) {
          const share = n / d, turns = totient(share), inside = primes.filter((p) => share % p === 0)
          done.push(d)
          total += turns * powerBy(k, d, m)
          yield { at: ['share', ...(inside.length ? ['free'] : []), 'add'], say: `${count(d, 'loop', 'loops')}: ${n} / ${d} = ${share}, and ${count(turns, 'number', 'numbers')} up to ${share} ${turns === 1 ? 'has' : 'have'} no common divisor with it. So ${turns === 1 ? 'one turn leaves' : `${turns} turns leave`} ${up(k, d)} fillings alone${turns === 1 ? '' : ' each'}.`, vars: { d, turns, total }, ring: loopsOf(d), table: table({ now: [[0, i], [1, i]] }) }
        }
        const first = (total % m) / n
        yield { at: 'turned', say: total < m ? `${total.toLocaleString('en-US')} / ${n} = ${first.toLocaleString('en-US')}. That is the first count.` : `The sum leaves ${(total % m).toLocaleString('en-US')} by 1,000,003 · ${n}. Divided by ${n} that is ${first.toLocaleString('en-US')}, the first count.`, vars: { total, turned: first }, ring: ring(n), table: table({ good: divisors.flatMap((_, i) => [[0, i], [1, i]]) }) }
        return yield* mirrors(n, k, first, { table: table() }, false)
      },
      code: {
        python: `
P, HALF = 1000003, 500002

def with_mirrors(n, k, turned):
    flips = pow(k, (n + 1) // 2, P)          #@ mirror
    if n % 2 == 0:
        flips = flips * (1 + k) * HALF % P   #@ even
    return (turned + flips) * HALF % P       #@ both

def primes_of(n):
    primes, rest, q = [], n, 2               #@ primes
    while q * q <= rest:
        if rest % q == 0:
            primes.append(q)                 #@ primes
            while rest % q == 0:
                rest //= q                   #@ primes
        q += 1
    return primes + [rest] if rest > 1 else primes   #@ primes

def ways_to_hang(n, k):
    m, total, primes = P * n, 0, primes_of(n)
    small = [d for d in range(1, int(n ** 0.5) + 2) if n % d == 0]
    for d in sorted(set(small + [n // d for d in small])):
        turns = n // d                       #@ share
        for p in primes:
            if n // d % p == 0:
                turns -= turns // p          #@ free
        total += turns * pow(k, d, m)        #@ add
    turned = total % m // n                  #@ turned
    return [turned, with_mirrors(n, k, turned)]   #@ end
`,
        js: `
const P = 1000003, HALF = 500002;

function power(base, exponent, m) {
  let result = 1n, x = BigInt(base) % m;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % m;
    x = x * x % m;
  }
  return result;
}

function withMirrors(n, k, turned) {
  let flips = Number(power(k, Math.floor((n + 1) / 2), BigInt(P)));   //@ mirror
  if (n % 2 === 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
  return (turned + flips) * HALF % P;        //@ both
}

function primesOf(n) {
  const primes = [];                         //@ primes
  let rest = n;                              //@ primes
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    primes.push(q);                          //@ primes
    while (rest % q === 0) rest /= q;        //@ primes
  }
  if (rest > 1) primes.push(rest);           //@ primes
  return primes;                             //@ primes
}

function waysToHang(n, k) {
  const m = BigInt(P * n), primes = primesOf(n);
  let total = 0n;
  const add = (d) => {
    let turns = n / d;                       //@ share
    for (const p of primes) {
      if (n / d % p === 0) turns -= turns / p;   //@ free
    }
    total += BigInt(turns) * power(k, d, m); //@ add
  };
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    add(d);
    if (d * d !== n) add(n / d);
  }
  const turned = Number(total % m) / n;      //@ turned
  return [turned, withMirrors(n, k, turned)];   //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

class Solution {
  static final long P = 1000003, HALF = 500002;

  static long withMirrors(long n, long k, long turned) {
    long flips = power(k, (n + 1) / 2, P).longValue();   //@ mirror
    if (n % 2 == 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
    return (turned + flips) * HALF % P;      //@ both
  }

  static BigInteger power(long base, long exponent, long m) {
    return BigInteger.valueOf(base)
        .modPow(BigInteger.valueOf(exponent), BigInteger.valueOf(m));
  }

  static List<Long> primesOf(long n) {
    List<Long> primes = new ArrayList<>();   //@ primes
    long rest = n;                           //@ primes
    for (long q = 2; q * q <= rest; q++) {
      if (rest % q != 0) continue;
      primes.add(q);                         //@ primes
      while (rest % q == 0) rest /= q;       //@ primes
    }
    if (rest > 1) primes.add(rest);          //@ primes
    return primes;                           //@ primes
  }

  static BigInteger share(long n, long k, long d, List<Long> primes) {
    long turns = n / d;                      //@ share
    for (long p : primes) {
      if (n / d % p == 0) turns -= turns / p;   //@ free
    }
    return BigInteger.valueOf(turns).multiply(power(k, d, P * n));   //@ add
  }

  static int[] waysToHang(int n, int k) {
    List<Long> primes = primesOf(n);
    BigInteger total = BigInteger.ZERO;
    for (long d = 1; d * d <= n; d++) {
      if (n % d != 0) continue;
      total = total.add(share(n, k, d, primes));   //@ add
      if (d * d != n) total = total.add(share(n, k, n / d, primes));
    }
    long turned = total.mod(BigInteger.valueOf(P * n)).longValue() / n;   //@ turned
    return new int[] {(int) turned, (int) withMirrors(n, k, turned)};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long P = 1000003, HALF = 500002;

long long power(long long base, long long exponent, long long m) {
  long long result = 1, x = base % m;
  for (long long e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) result = (__int128) result * x % m;
    x = (__int128) x * x % m;
  }
  return result % m;
}

long long withMirrors(long long n, long long k, long long turned) {
  long long flips = power(k, (n + 1) / 2, P);   //@ mirror
  if (n % 2 == 0) flips = flips * ((1 + k) % P) % P * HALF % P;   //@ even
  return (turned + flips) * HALF % P;        //@ both
}

vector<long long> primesOf(long long n) {
  vector<long long> primes;                  //@ primes
  long long rest = n;                        //@ primes
  for (long long q = 2; q * q <= rest; q++) {
    if (rest % q != 0) continue;
    primes.push_back(q);                     //@ primes
    while (rest % q == 0) rest /= q;         //@ primes
  }
  if (rest > 1) primes.push_back(rest);      //@ primes
  return primes;                             //@ primes
}

vector<int> waysToHang(int n, int k) {
  long long m = P * n, total = 0;
  vector<long long> primes = primesOf(n);
  auto add = [&](long long d) {
    long long turns = n / d;                 //@ share
    for (long long p : primes) {
      if (n / d % p == 0) turns -= turns / p;   //@ free
    }
    total = (total + (__int128) turns * power(k, d, m)) % m;   //@ add
  };
  for (long long d = 1; d * d <= n; d++) {
    if (n % d != 0) continue;
    add(d);
    if (d * d != n) add(n / d);
  }
  long long turned = total / n;              //@ turned
  return {(int) turned, (int) withMirrors(n, k, turned)};   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Divides all fillings by n',
      js: `
const P = 1000003, HALF = 500002;

function power(base, exponent) {
  let result = 1, x = base % P;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % P;
    x = x * x % P;
  }
  return result;
}

function waysToHang(n, k) {
  const turned = power(k, n) * power(n, P - 2) % P;
  let flips = power(k, Math.floor((n + 1) / 2));
  if (n % 2 === 0) flips = flips * ((1 + k) % P) % P * HALF % P;
  return [turned, (turned + flips) * HALF % P];
}
`,
    },
    { name: 'Mixes up a divisor and its partner', js: quick({ share: 'd' }) },
    { name: 'Counts each divisor once', js: quick({ m: 'P', times: '1', divide: 'Number(total % m * BigInt(power(n, P - 2, P)) % m)' }) },
    { name: 'Divides by n with its partner', js: quick({ m: 'P', divide: 'Number(total % m * BigInt(power(n, P - 2, P)) % m)' }) },
    { name: 'Mirrors an even ring like an odd one', js: quick({ odd: 'false' }) },
  ],
  mistakes: [
    { title: 'Dividing by the number of turns', text: 'Patterns in one colour or with a repeat have fewer different turns than `n`. So the groups have different sizes, and all fillings divided by `n` is mostly not even a whole number.', wrong: 'Divides all fillings by n', shows: { n: 3, k: 2 } },
    { title: 'The wrong partner', text: 'With `d` loops goes the count for `n / d`, not the one for `d`. Check it with the turn by 0 places: it is a single one and has `n` loops.', wrong: 'Mixes up a divisor and its partner', shows: { n: 3, k: 3 } },
    { title: 'Each divisor only once', text: 'A ring with six places has two turns with one loop, by 1 and by 5 places, and two with two loops. Adding each power only once leaves some of them out.', wrong: 'Counts each divisor once', shows: { n: 8, k: 2 } },
    { title: 'Only one kind of mirror line', text: 'With an odd number of places each line goes through one of them. With an even number half of the lines go through two and the others through none.', wrong: 'Mirrors an even ring like an odd one', shows: { n: 4, k: 2 } },
    { title: 'No partner for n', text: 'Dividing by a remainder works only if `n` is no multiple of the prime. Here it can be one. The sum has to be known by `1,000,003 · n`, and then the ordinary division is exact.' },
    { title: 'Products that are too long', text: 'By `1,000,003 · n` the numbers have up to 16 digits and their products 31. A plain number in JavaScript rounds them, and a `long` runs over. Nothing warns you, and small rings still come out right.' },
  ],
  questions: [
    { q: 'What is the difference between a necklace and a bracelet?', a: 'In books on counting a necklace may only be turned, and a bracelet may be turned over as well. Those are the two counts of this question.' },
    { q: 'Whose idea is the average over all movements?', a: 'It is called after Burnside, who wrote it in his book of 1897 and named Frobenius as the source. Cauchy knew it earlier. Pólya later made it stronger, so that one can also say how often each colour is used.' },
    { q: 'What if every colour has to be used?', a: 'Count with at most k colours, take away the patterns without one of them, add those without two, and so on. For each number of colours the same average is used, so this is possible as long as k is small.' },
    { q: 'Does this work for things other than rings?', a: 'Yes, for everything with movements that can be undone and done one after the other: the sides of a cube with its 24 turns, a square board, a chemical molecule. Only the number of loops of each movement has to be counted anew.' },
  ],
  related: ['sum-of-common-divisors-with-n', 'find-the-exponent', 'inverse-for-dividing-with-remainders'],
}
