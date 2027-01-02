const MOST = 1000000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const wholeRoot = (n) => Math.floor(Math.sqrt(n))
const short = (n) => (n > 9999 ? `…${String(n).slice(-3)}` : n)
const power = (b, e, m) => { let x = 1n; for (b %= m; e; e >>= 1n) { if (e & 1n) x = x * b % m; b = b * b % m } return x }

// For the drawings and the tests: primes from the largest down, a root of -1, and the two squares
const rootOf = (m) => { for (let base = 2n, n = BigInt(m); ; base++) { const x = power(base, n / 4n, n), square = x * x % n; if (square === n - 1n) return Number(x); if (square !== 1n) return 0 } }
const divisorOf = (m) => {
  const n = BigInt(m), gcd = (a, b) => (b ? gcd(b, a % b) : a)
  for (let c = 1n; ; c++) for (let post = 2n, run = 2n, length = 1, back = false; !back; length *= 2) {
    let product = 1n
    for (let i = 0; i < length && !back; i++) { run = (run * run + c) % n; const next = product * (run > post ? run - post : post - run) % n; if (next) product = next; else back = true }
    const g = gcd(product, n)
    if (g > 1n) return Number(g)
    post = run
  }
}
const primesOf = (n) => {
  const out = []
  for (let d = 2; d <= 100000 && d * d <= n; d += d > 2 ? 2 : 1) for (; n % d === 0; n /= d) out.push(d)
  const s = wholeRoot(n)
  if (n > 1 && s * s === n) out.push(s, s)
  else if (n > 1e10 && n % 4 === 1 && !rootOf(n)) { const d = divisorOf(n); out.push(Math.min(d, n / d), Math.max(d, n / d)) }
  else if (n > 1) out.push(n)
  return out.reverse()
}
const alone = (primes) => primes.find((p) => p % 4 === 3 && primes.filter((q) => q === p).length % 2)
const sidesOf = (p) => { if (p === 2) return [1, 1]; if (p % 4 === 3) return [p, 0]; let x = p, y = rootOf(p); while (x > p / x) [x, y] = [y, x % y]; return [x, y] }
const join = ([a, b], [x, y]) => [Math.abs(a * x - b * y), a * y + b * x]
const pairOf = (n) => { const primes = primesOf(n); if (alone(primes)) return []; let sides = [1, 0]; for (let i = 0; i < primes.length; i++) { sides = join(sides, sidesOf(primes[i])); if (primes[i] % 4 === 3) i++ } return sides.sort((a, b) => b - a) }

// Here a size is the largest number of atoms. Only the large tests have 200 samples
const samples = (r, n, one) => ({ atoms: r.list(n < 1e9 ? 4 : 200, one) })
const nextPrime = (n, rest) => { for (; ; n++) { if (n < 3 || n % 4 !== rest) continue; let d = 3; while (d * d <= n && n % d) d += 2; if (d * d > n) return n } }
const twoPrimes = (r, n, rest) => { const s = wholeRoot(n), one = () => nextPrime(r.int(Math.floor(s * 0.88), Math.floor(s * 0.98)), rest); return one() * one() }

const needsFour = (n) => { while (n % 4 === 0) n /= 4; return n % 8 === 7 }
const squares = (sides) => sides.map((s) => `${s} · ${s}`).join(' + ')
const COUNT = ['', 'One sheet is', 'Two sheets are', 'Three sheets are', 'Four sheets are']
const falling = (xs) => [...xs].sort((a, b) => b - a)
const table = (atoms, answer, tone = {}) => ({ rows: atoms.map((_, i) => range(0, 4).map((k) => answer[i]?.[k] ?? '')), left: atoms.map(short), top: ['1st', '2nd', '3rd', '4th'], tone })
const done = (atoms, answer, i) => table(atoms, answer, { good: answer[i].map((_, k) => [i, k]) })

// Two sides that walk towards each other, for the first two ways. Long walks are told in one step
function* meet(n, draw, before = []) {
  const s = wholeRoot(n), found = pairOf(n)
  if (s > 14) {
    yield { at: [...before, 'two', found.length ? 'hit' : 'none'], say: `Two sides walk towards each other, from 1 and ${s}. ${found.length ? `They stop at ${squares(found)} = ${n}.` : `No pair of them gives ${n}.`}`, vars: { n }, ...draw(s, found.length ? found : [1, s], found.length ? 'good' : 'bad') }
    return
  }
  for (let low = 1, high = s, first = true; ; first = false) {
    if (low > high) { yield { at: 'none', say: `The two sides have passed each other. So no two squares make ${n}.`, vars: { n, low, high }, ...draw(s, [high, low], 'bad') }; return }
    const sum = low * low + high * high, at = first ? [...before, 'two'] : [], say = `${squares([high, low])} = ${sum}`
    if (sum === n) { yield { at: [...at, 'hit'], say: `${say}. That is it, so two sheets are enough for ${n}.`, vars: { n, low, high, sum }, ...draw(s, [high, low], 'good') }; return }
    yield { at: [...at, sum < n ? 'low' : 'high'], say: sum < n ? `${say} is less than ${n}. So the shorter side has to grow.` : `${say} is more than ${n}. So the longer side has to shrink.`, vars: { n, low, high, sum }, ...draw(s, [high, low], 'now') }
    if (sum < n) low++; else high--
  }
}
const drawing = (atoms, answer, i) => (s, sides, look) => ({ line: { from: 0, to: Math.max(2, s + 1), points: [...new Set(sides)], tone: { [look]: [...new Set(sides)] }, at: sides.length > 1 && sides[0] !== sides[1] ? { high: sides[0], low: sides[1] } : sides.length ? { side: sides[0] } : {} }, sheets: table(atoms, answer, { now: [[i, 0]] }) })

// The whole way as JavaScript, with the places open where people go wrong
const full = ({ fours = 'n % 4 === 0', one = 'side * side === n', lonely = 'primes.length === 0 || primes.pop() !== p', large = 'const d = divisorOf(n); primes.push(d, n / d);', times = 'Number(BigInt(a) * BigInt(b) % BigInt(m))' } = {}) => `
const times = (a, b, m) => ${times};

function root(m) {
  for (let base = 2; ; base++) {
    let x = 1, b = base;
    for (let e = Math.floor(m / 4); e > 0; e = Math.floor(e / 2)) {
      if (e % 2) x = times(x, b, m);
      b = times(b, b, m);
    }
    if (times(x, x, m) === m - 1) return x;
    if (times(x, x, m) !== 1) return 0;
  }
}

const common = (a, b) => b ? common(b, a % b) : a;

function divisorOf(n) {
  for (let c = 1; ; c++) {
    let post = 2, runner = 2, product = 1, next = 1;
    for (let length = 1; next > 0; length *= 2) {
      for (let i = 0; i < length && next > 0; i++) {
        runner = (times(runner, runner, n) + c) % n;
        next = times(product, Math.abs(runner - post), n);
        if (next > 0) product = next;
      }
      const g = common(product, n);
      if (g > 1) return g;
      post = runner;
    }
  }
}

function pairOf(n) {
  const primes = [];
  let a = 1, b = 0;
  for (let d = 2; d <= 100000 && d * d <= n; d += d > 2 ? 2 : 1) {
    for (; n % d === 0; n /= d) primes.push(d);
  }
  const s = Math.floor(Math.sqrt(n));
  if (s * s === n) a = s;
  else if (n < 1e10 || n % 4 === 3 || root(n) > 0) primes.push(n);
  else { ${large} }
  while (primes.length) {
    const p = primes.pop();
    let x = p === 2 ? 1 : p, y = 0;
    if (p % 4 < 3) y = root(p);
    else if (${lonely}) return [];
    while (y > 0 && x > p / x) [x, y] = [y, x % y];
    [a, b] = [Math.abs(a * x - b * y), a * y + b * x];
  }
  return [a, b];
}

function sheets(atoms) {
  return atoms.map((n) => {
    let size = 1;
    for (; ${fours}; n /= 4) size *= 2;
    const four = n % 8 === 7;
    if (four) n--;
    let side = Math.floor(Math.sqrt(n));
    let sides = ${one} ? [side] : pairOf(n);
    for (; !sides.length && side > 0; side--) {
      sides = pairOf(n - side * side);
      if (sides.length) sides.push(side);
    }
    if (four) sides.push(1);
    return sides.map((s) => s * size).sort((x, y) => y - x);
  });
}
`

const TWO = {
  python: `
from math import isqrt

def two(n):
    low, high = 1, isqrt(n)              #@ two
    while low <= high:
        total = low * low + high * high
        if total == n:
            return [high, low]           #@ hit
        if total < n:
            low += 1                     #@ low
        else:
            high -= 1                    #@ high
    return []                            #@ none
`,
  js: `
function two(n) {
  let low = 1, high = Math.floor(Math.sqrt(n));   //@ two
  while (low <= high) {
    const sum = low * low + high * high;
    if (sum === n) return [high, low];   //@ hit
    if (sum < n) low++;                  //@ low
    else high--;                         //@ high
  }
  return [];                             //@ none
}
`,
  java: `\nimport java.util.*;

class Solution {
  static List<Integer> two(long n) {
    long low = 1, high = (long) Math.sqrt(n);   //@ two
    while (low <= high) {
      long sum = low * low + high * high;
      if (sum == n) return new ArrayList<>(List.of((int) high, (int) low));   //@ hit
      if (sum < n) low++;                //@ low
      else high--;                       //@ high
    }
    return new ArrayList<>();            //@ none
  }
`,
  cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<int> two(long long n) {
  long long low = 1, high = sqrt((double) n);   //@ two
  while (low <= high) {
    long long sum = low * low + high * high;
    if (sum == n) return {(int) high, (int) low};   //@ hit
    if (sum < n) low++;                  //@ low
    else high--;                         //@ high
  }
  return {};                             //@ none
}
`,
}

// The frame of the last two ways: only the search for two squares differs
const frame = (name) => ({
  python: `
def sheets(atoms):
    answer = []
    for n in atoms:
        size = 1
        while n % 4 == 0:
            n, size = n // 4, size * 2   #@ fours
        four = n % 8 == 7
        if four:
            n -= 1                       #@ seven
        side = isqrt(n)
        sides = [side] if side * side == n else ${name.python}(n)   #@ one
        while not sides:
            sides = ${name.python}(n - side * side)   #@ three
            if sides:
                sides.append(side)
            side -= 1
        if four:
            sides.append(1)
        answer.append(sorted((s * size for s in sides), reverse=True))   #@ end
    return answer
`,
  js: `
function sheets(atoms) {
  return atoms.map((n) => {
    let size = 1;
    for (; n % 4 === 0; n /= 4) size *= 2;   //@ fours
    const four = n % 8 === 7;
    if (four) n--;                       //@ seven
    let side = Math.floor(Math.sqrt(n));
    let sides = side * side === n ? [side] : ${name.js}(n);   //@ one
    for (; !sides.length; side--) {
      sides = ${name.js}(n - side * side);   //@ three
      if (sides.length) sides.push(side);
    }
    if (four) sides.push(1);
    return sides.map((s) => s * size).sort((x, y) => y - x);   //@ end
  });
}
`,
  java: `
  static int[][] sheets(long[] atoms) {
    int[][] answer = new int[atoms.length][];
    for (int i = 0; i < atoms.length; i++) {
      long n = atoms[i];
      int size = 1;
      for (; n % 4 == 0; n /= 4) size *= 2;   //@ fours
      boolean four = n % 8 == 7;
      if (four) n--;                     //@ seven
      long side = (long) Math.sqrt(n);
      List<Integer> sides = new ArrayList<>(List.of((int) side));   //@ one
      if (side * side < n) sides = ${name.js}(n);   //@ one
      for (; sides.isEmpty(); side--) {
        sides = ${name.js}(n - side * side);   //@ three
        if (!sides.isEmpty()) sides.add((int) side);
      }
      if (four) sides.add(1);
      sides.sort(Comparator.reverseOrder());
      int times = size;
      answer[i] = sides.stream().mapToInt(s -> s * times).toArray();   //@ end
    }
    return answer;
  }
}
`,
  cpp: `
vector<vector<int>> sheets(vector<long long> atoms) {
  vector<vector<int>> answer;
  for (long long n : atoms) {
    int size = 1;
    for (; n % 4 == 0; n /= 4) size *= 2;   //@ fours
    bool four = n % 8 == 7;
    if (four) n--;                       //@ seven
    long long side = sqrt((double) n);
    vector<int> sides = {(int) side};    //@ one
    if (side * side < n) sides = ${name.js}(n);   //@ one
    for (; sides.empty(); side--) {
      sides = ${name.js}(n - side * side);   //@ three
      if (!sides.empty()) sides.push_back(side);
    }
    if (four) sides.push_back(1);
    sort(sides.rbegin(), sides.rend());
    for (int& s : sides) s *= size;
    answer.push_back(sides);             //@ end
  }
  return answer;
}
`,
})
const both = (first, second) => Object.fromEntries(Object.keys(first).map((lang) => [lang, `${first[lang]}${second[lang]}`]))

export default {
  rank: 25019,
  title: 'A huge number as a sum of the fewest squares',
  known: ["Legendre's three-square theorem", "Lagrange's four-square theorem", 'Rabin-Shallit algorithm'],
  also: ['sum of two squares algorithm', 'three square theorem', 'four square theorem algorithm', 'fewest perfect squares for a large number', 'write a prime as a sum of two squares'],
  level: 'very hard',
  sections: ['number-theory'],
  parts: { numbers: 'powers-and-sequences' },
  tags: ['maths', 'primes', 'remainders', 'randomness', 'two pointers'],
  topics: [],
  about: 'A machine lays up to 1,000,000,000,000,000 atoms in square sheets. Which sides give the fewest sheets, with no atom left over?',

  task: [
    'A machine lays atoms on a plate in square sheets, one atom thick. A sheet with a side of 5 takes 25 atoms. Every new sheet costs a lot of time, so there should be as few as possible, and no atom may be left over.',
    'The list `atoms` says how many atoms each sample has. For each sample return the sides of its sheets, from the longest to the shortest.',
    'Several sheets may have the same side. If there are several ways with the fewest sheets, return any of them.',
  ],
  call: {
    name: 'sheets',
    takes: { atoms: { type: 'long[]', label: 'Atoms in each sample', min: 1, max: MOST, least: 1, upTo: 200, most: 4 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { atoms: [58, 23, 64] }, out: [[7, 3], [3, 3, 2, 1], [8]], why: '49 + 9 = 58. For 23 no three squares are enough, but 9 + 9 + 4 + 1 are. And 64 is a square by itself.' },
    { in: { atoms: [45, 46] }, out: [[6, 3], [6, 3, 1]], why: '36 + 9 = 45. For 46 there is no pair, so it takes three: 36 + 9 + 1.' },
    { in: { atoms: [60] }, out: [[7, 3, 1, 1]], why: '49 + 9 + 1 + 1 = 60. Another right answer is 5, 5, 3, 1.' },
  ],
  limits: [
    { is: '1 to 200 samples', so: 'Four sheets are always enough, for every number. So the answer stays short.' },
    { is: 'Each sample has 1 to 1,000,000,000,000,000 atoms', so: 'The sides go up to 31,622,776. To try them all for 200 samples takes about 6 billion steps, and that is too slow.' },
    { is: 'Numbers on the way', so: 'A product before its remainder can have 30 digits. That is too much for 64 bits, and JavaScript is exact only up to about 9 · 10^15.' },
  ],
  hints: [
    'Which remainders by 8 can a square leave? Add three of them. One remainder never comes out, so you know at once when four sheets are needed.',
    'Two squares can be joined: if two numbers are sums of two squares, so is their product. So what has to be true for the prime factors of a number?',
    'For three sheets take a large square away and look whether the small rest is a sum of two squares. A prime that leaves 1 by 4 always is, and Euclid finds the squares, when you begin with a root of -1.',
  ],
  asks: {
    views: { sheets: { type: 'row', bars: true, index: false, label: 'atoms in each sheet' } },
    *steps() {
      yield { say: 'A sample of 23 atoms. The largest sheet that fits has a side of 4 and takes 16 atoms.', vars: { atoms: 23, left: 7 }, sheets: { cells: [16], tone: { now: [0] } } }
      yield { say: '7 atoms are left. They become a sheet of 4 and three single atoms. That makes 5 sheets.', vars: { atoms: 23, left: 0 }, sheets: { cells: [16, 4, 1, 1, 1], tone: { bad: [0, 1, 2, 3, 4] } } }
      yield { say: 'Begin with a side of 3 and take it twice. Then 23 - 9 - 9 = 5 atoms are left.', vars: { atoms: 23, left: 5 }, sheets: { cells: [9, 9], tone: { now: [0, 1] } } }
      yield { say: '5 is 4 + 1. So 4 sheets are enough, with the sides 3, 3, 2 and 1. Fewer are not possible.', vars: { atoms: 23, left: 0 }, sheets: { cells: [9, 9, 4, 1], tone: { good: [0, 1, 2, 3] } } }
    },
  },
  same: (got, want, { atoms }) => Array.isArray(got) && got.length === atoms.length && got.every((sides, i) => Array.isArray(sides) && sides.length === want[i].length && sides.every((s, k) => Number.isInteger(s) && s > 0 && s < 4e7 && (!k || s <= sides[k - 1])) && sides.reduce((sum, s) => sum + s * s, 0) === atoms[i]),
  hidden: [
    { name: 'The smallest samples', in: { atoms: [1, 2, 3, 4] }, breaks: 'A search that begins with sides of 0. One atom is one sheet, and no sheet is empty.', catches: ['Does not look for a single square'] },
    { name: 'Seven, and again four times as much', in: { atoms: [7, 28, 112, 448] }, breaks: 'Looking at the remainder by 8 without taking out the fours. All of these need four sheets.', catches: ['Forgets the fours in front of a seven', 'Always lays the largest sheet'] },
    { name: 'Squares that are also two squares', in: { atoms: [25, 169, 4225] }, breaks: 'Looking for two squares first. 25 is 16 + 9, but one sheet of 5 is less.', catches: ['Does not look for a single square'] },
    { name: 'Primes that leave 3, but twice', in: { atoms: [18, 90, 98, 882] }, breaks: 'Turning down 3 and 7 at once. 18 is 9 + 9, because 3 is there twice.', catches: ['Turns down every prime that leaves 3'] },
    { name: 'Two primes that leave 3', in: { atoms: [21, 33, 77, 209] }, breaks: 'Looking at the whole number only. All of these leave 1 by 4, and still two sheets are not enough.' },
    { name: 'Many shapes of small samples', in: { atoms: [999, 1000, 1215, 1792, 2025, 2178, 9800, 9801, 9999] }, breaks: 'One of the rules is missing. All four numbers of sheets occur here.', catches: ['Forgets the fours in front of a seven', 'Turns down every prime that leaves 3', 'Does not look for a single square'] },
    { name: 'Large primes', in: { atoms: [162999929, 5199999977, 60999999941, 373999999993, 984999999941] }, breaks: 'Products beyond 64 bits. Two sheets are enough for each of these primes.', catches: ['Multiplies without room'] },
    { name: 'Two large primes, two sheets', in: { atoms: [14349376033, 66788704133, 519030527033, 101337660797, 993970130297] }, breaks: 'Taking every number without small factors for a prime, or giving up when it is none.', catches: ['Gives up when two large primes are left', 'Multiplies without room'] },
    { name: 'Most samples, up to ten billion', size: 10000000000, make: (r, n) => samples(r, n, (i) => (i % 2 ? r.int(1, n) : 8 * r.int(Math.floor(n / 10), Math.floor(n / 9)) + 7)), breaks: 'Trying all sides for three sheets before four are allowed.', catches: ['one-after-the-other'], near: ['rule-by-eight: python'] },
    { name: 'Most atoms, by chance', size: MOST, make: 'random', breaks: 'Trying all sides up to the root for each sample.', catches: ['one-after-the-other'], near: ['rule-by-eight'] },
    { name: 'Most atoms, one less each time', size: MOST, make: 'worst', breaks: 'The same with the largest numbers of all.', catches: ['one-after-the-other', 'rule-by-eight'] },
    { name: 'Most atoms, all need four sheets', size: MOST, make: (r, n) => samples(r, n, (i) => { const k = 4 ** (i % 2), top = n / 8 / k - 1; return k * (8 * r.int(Math.floor(top * 0.9), Math.floor(top)) + 7) }), breaks: 'Finding out by trying that three sheets are not enough.', catches: ['one-after-the-other', 'rule-by-eight'] },
    { name: 'Two large primes, each leaves 3', size: MOST, make: (r, n) => samples(r, n, (i) => (i % 3 ? n - r.int(0, Math.floor(n / 9)) : twoPrimes(r, n, 3))), breaks: 'Dividing up to the root to find the primes. In every third sample they have 8 digits each.', catches: ['one-after-the-other', 'rule-by-eight'] },
    { name: 'Two large primes, each leaves 1', size: MOST, make: (r, n) => samples(r, n, (i) => (i % 3 ? n - r.int(0, Math.floor(n / 9)) : twoPrimes(r, n, 1))), breaks: 'The same, but here two sheets are enough, and both primes are needed to find them.', catches: ['one-after-the-other', 'Gives up when two large primes are left', 'Multiplies without room'], near: ['rule-by-eight'] },
  ],
  random: (r, size) => (size ? samples(r, size, () => r.int(1, size)) : { atoms: r.list(r.int(1, 4), () => r.int(1, 200)) }),
  worst: (n) => ({ atoms: range(0, n < 1e9 ? 4 : 200).map((i) => n - i) }),

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Try one square, then two, three and four',
      time: 'O(c · n)', space: 'O(1)', growth: false,
      cost: 'c samples with up to n atoms. One search for a pair takes √n steps. When four sheets are needed, it is done for each of the √n sides before, and always in vain.',
      idea: [
        'Is the number a square? Then one sheet is enough.',
        'For two sheets let **two sides walk towards each other**: the shorter one begins at 1, the longer one at the root. If both squares together are too little, the shorter side grows. If they are too much, the longer one shrinks.',
        'For three sheets take away one square after the other, from the largest down, and look for a pair in the rest. If that never works, four are needed. Then take a square away once more, and look for three in the rest.',
      ],
      right: 'When the shorter side grows, its old length cannot be part of any pair: even with the longest partner it was too little. It is the same with the longer side. So no pair is missed. Less than four sheets are only ruled out after every side was tried. And Lagrange has proven that four are always enough, so the search always ends.',
      use: 'For small numbers, and to check a better way.',
      views: { line: { type: 'line', label: 'sides that are tried' }, sheets: { type: 'grid', label: 'sides of the sheets for each sample' } },
      *steps({ atoms }) {
        const answer = []
        for (const [i, n] of atoms.entries()) {
          const draw = drawing(atoms, answer, i), s = wholeRoot(n), three = (m) => { for (let side = wholeRoot(m); side > 0; side--) { const pair = pairOf(m - side * side); if (pair.length) return [...pair, side] } return [] }
          const end = (at, say) => ({ at: [...at, 'end'], say, vars: { n }, ...draw(s, [], 'now'), sheets: done(atoms, answer, i) })
          if (s * s === n) { answer.push([s]); yield end(['one'], `${n} is ${s} · ${s}. One sheet is enough.`); continue }
          const pair = pairOf(n)
          yield* meet(n, draw, ['next'])
          if (pair.length) { answer.push(pair); yield end([], `So the sample with ${n} atoms gets the sides ${pair.join(' and ')}.`); continue }
          const four = needsFour(n)
          if (s > 14) yield { at: ['next', 'take'], say: `Now take one square away, from ${s} · ${s} down, and look for a pair in the rest. ${four ? 'It never works.' : 'This works at some point.'}`, vars: { n }, ...draw(s, [s], four ? 'bad' : 'good') }
          else for (let side = s; side > 0; side--) {
            const rest = n - side * side, two = pairOf(rest)
            yield { at: side === s ? ['next', 'take'] : 'take', say: `Take ${side} · ${side} away, and ${rest} ${rest === 1 ? 'is' : 'are'} left. ${two.length ? `${rest} is ${squares(two)}.` : 'No pair makes that.'}`, vars: { n, side, rest }, ...draw(s, [side], two.length ? 'good' : 'bad') }
            if (two.length) break
          }
          let sides = four ? [] : three(n)
          for (let side = s; !sides.length; side--) {
            const rest = n - side * side, found = needsFour(rest) ? [] : three(rest)
            if (!found.length) continue
            sides = [...found, side]
            yield { at: ['next', 'take'], say: `Three are not enough. So take a square away and look for three in the rest. ${side} · ${side} leaves ${rest}, and that is ${squares(falling(found))}.`, vars: { n, side, rest }, ...draw(s, [side], 'good') }
          }
          answer.push(falling(sides))
          yield end([], `${COUNT[sides.length]} enough for ${n}: ${squares(answer[i])}.`)
        }
        return answer
      },
      code: both(TWO, {
        python: `
def split(n, count):
    if count == 2:
        return two(n)
    for side in range(isqrt(n), 0, -1):
        rest = split(n - side * side, count - 1)   #@ take
        if rest:
            return rest + [side]
    return []

def fewest(n):
    side = isqrt(n)
    if side * side == n:
        return [side]                    #@ one
    return two(n) or split(n, 3) or split(n, 4)   #@ next

def sheets(atoms):
    return [sorted(fewest(n), reverse=True) for n in atoms]   #@ end
`,
        js: `
function split(n, count) {
  if (count === 2) return two(n);
  for (let side = Math.floor(Math.sqrt(n)); side > 0; side--) {
    const rest = split(n - side * side, count - 1);   //@ take
    if (rest.length) return [...rest, side];
  }
  return [];
}

function fewest(n) {
  const side = Math.floor(Math.sqrt(n));
  if (side * side === n) return [side];  //@ one
  let sides = [];
  for (let count = 2; !sides.length; count++) sides = split(n, count);   //@ next
  return sides;
}

function sheets(atoms) {
  return atoms.map((n) => fewest(n).sort((a, b) => b - a));   //@ end
}
`,
        java: `
  static List<Integer> split(long n, int count) {
    if (count == 2) return two(n);
    for (long side = (long) Math.sqrt(n); side > 0; side--) {
      List<Integer> sides = split(n - side * side, count - 1);   //@ take
      if (sides.isEmpty()) continue;
      sides.add((int) side);
      return sides;
    }
    return new ArrayList<>();
  }

  static List<Integer> fewest(long n) {
    long side = (long) Math.sqrt(n);
    if (side * side == n) return new ArrayList<>(List.of((int) side));   //@ one
    List<Integer> sides = new ArrayList<>();
    for (int count = 2; sides.isEmpty(); count++) sides = split(n, count);   //@ next
    return sides;
  }

  static int[][] sheets(long[] atoms) {
    int[][] answer = new int[atoms.length][];
    for (int i = 0; i < atoms.length; i++) {
      List<Integer> sides = fewest(atoms[i]);
      sides.sort(Comparator.reverseOrder());
      answer[i] = sides.stream().mapToInt(s -> s).toArray();   //@ end
    }
    return answer;
  }
}
`,
        cpp: `
vector<int> split(long long n, int count) {
  if (count == 2) return two(n);
  for (long long side = sqrt((double) n); side > 0; side--) {
    vector<int> sides = split(n - side * side, count - 1);   //@ take
    if (sides.empty()) continue;
    sides.push_back(side);
    return sides;
  }
  return {};
}

vector<int> fewest(long long n) {
  long long side = sqrt((double) n);
  if (side * side == n) return {(int) side};   //@ one
  vector<int> sides;
  for (int count = 2; sides.empty(); count++) sides = split(n, count);   //@ next
  return sides;
}

vector<vector<int>> sheets(vector<long long> atoms) {
  vector<vector<int>> answer;
  for (long long n : atoms) {
    answer.push_back(fewest(n));
    sort(answer.back().rbegin(), answer.back().rend());   //@ end
  }
  return answer;
}
`,
      }),
    },
    {
      id: 'rule-by-eight',
      name: 'Know from the remainder by 8 when four are needed',
      time: 'O(c · √n)', space: 'O(1)', growth: false,
      cost: 'c samples with up to n atoms. One walk over all sides up to the root for each of them. For three sheets the rest is small, so the walks after that are short.',
      idea: [
        'A square leaves 0, 1 or 4 when it is divided by 8. Add three of them in every way: **7 never comes out**. So a number that leaves 7 by 8 needs four sheets.',
        'If a number can be divided by 4, all three sides must be even. So take out 4 as often as it goes, decide with what is left, and make all sides twice as long for each 4.',
        'All other numbers can be made with three. So first look for one and for two, and then take a square away. Begin with the largest: then the rest is small, and a pair in it is quickly found.',
        'When four are needed, lay a single atom aside. Then n - 1 leaves 6 by 8, and that always works with three.',
      ],
      right: 'That 7 is impossible follows from the remainders. If three squares add up to a multiple of 4, each of them is even, because odd squares leave 1 by 4. So taking out a 4 changes nothing. That **every** other number is a sum of three squares is a theorem of Legendre, and it is hard to prove. Here it is only used: it says that the search for three always ends.',
      use: 'For a few numbers up to about 10^14. It needs no primes, and nothing larger than the number itself.',
      views: { line: { type: 'line', label: 'sides that are tried' }, sheets: { type: 'grid', label: 'sides of the sheets for each sample' } },
      *steps({ atoms }) {
        const answer = []
        for (const [i, all] of atoms.entries()) {
          const draw = drawing(atoms, answer, i)
          let n = all, size = 1
          while (n % 4 === 0) { n /= 4; size *= 2 }
          if (size > 1) yield { at: 'fours', say: `${all} is ${size * size} · ${n}. So calculate with ${n} and make every side ${size} times as long at the end.`, vars: { n, size }, ...draw(wholeRoot(n), [], 'now') }
          const four = n % 8 === 7
          if (four) { n--; yield { at: 'seven', say: `${n + 1} leaves 7 by 8, so four sheets are needed. Lay 1 atom aside and go on with ${n}.`, vars: { n, size }, ...draw(wholeRoot(n), [], 'now') } }
          const s = wholeRoot(n)
          let sides = s * s === n ? [s] : pairOf(n)
          if (s * s === n) yield { at: 'one', say: `${n} is ${s} · ${s}, so one square is enough.`, vars: { n, size }, ...draw(s, [s], 'good') }
          else yield* meet(n, draw, ['one'])
          for (let side = s; !sides.length; side--) {
            const rest = n - side * side, two = pairOf(rest)
            yield { at: 'three', say: `Take ${side} · ${side} away, and ${rest} ${rest === 1 ? 'is' : 'are'} left. ${two.length ? `${rest} is ${squares(two)}.` : 'No pair makes that.'}`, vars: { n, size, side, rest }, ...draw(s, [side], two.length ? 'good' : 'bad') }
            if (two.length) sides = [...two, side]
          }
          answer.push(falling([...sides, ...(four ? [1] : [])]).map((x) => x * size))
          yield { at: 'end', say: `${COUNT[answer[i].length]} enough for ${all}: ${squares(answer[i])}.`, vars: { n, size }, ...draw(s, [], 'now'), sheets: done(atoms, answer, i) }
        }
        return answer
      },
      code: both(TWO, frame({ python: 'two', js: 'two' })),
    },
    {
      id: 'from-the-primes',
      name: 'Build the two squares from the primes',
      time: 'O(c · n^(1/3))', space: 'O(log n)', growth: false,
      cost: 'c samples with up to n atoms. Dividing goes up to 100,000, the third root of the largest number. What is left has at most two primes, and the runner finds them in about n^(1/4) jumps.',
      idea: [
        'The rule by 8 stays. Only the search for two squares has to be faster, and it is the **primes** that decide. If a prime leaves 3 by 4, it has to be there twice, otherwise there is no pair. So divide first. After all divisors up to 100,000 at most two primes are left.',
        'Two primes of this size are separated by a runner that jumps from x to x · x + c, as in **factor a very large number**.',
        'A prime p that leaves 1 by 4 is always a sum of two squares. Look for a **root of -1**: a number whose square is 1 less than a multiple of p. Every second base gives one, if you take it to the power (p - 1) / 4. Then begin Euclid\'s algorithm with p and this root, and stop as soon as a remainder is below the root of p. This one and the next are the two sides.',
        'Put the parts together with (a² + b²) · (x² + y²) = (ax - by)² + (ay + bx)². A prime that is there twice only makes both sides p times as long.',
      ],
      right: [
        'If p leaves 3 by 4 and divides a² + b², it divides both a and b. Otherwise there would be a root of -1, and for such a p there is none. So p² divides the sum, and p can only be there in pairs. For all other primes the formula builds the sum.',
        'For a prime the power (p - 1) / 2 of every base is 1 or -1. So if something else comes out, the number is no prime. If -1 comes out, half the power is a root of -1, and Euclid gives the right squares even if the number should be a product. So there is nothing that passes for a prime by mistake.',
        'The remainders in Euclid all have the form u · p + v · root. So their square plus v² is a multiple of p. At the first remainder below √p, v is below √p too, so the sum is less than 2 · p. It must be p itself.',
      ],
      use: 'For large numbers, and in number theory: the same steps show in how many ways a number is a sum of two squares.',
      views: { parts: { type: 'grid', label: 'parts, and the two squares so far' }, sheets: { type: 'grid', label: 'sides of the sheets for each sample' } },
      *steps({ atoms }) {
        const answer = [], none = { rows: [['–', '', '', '', '']], top: ['prime', 'x', 'y', 'a', 'b'] }
        for (const [i, all] of atoms.entries()) {
          const sheets = () => table(atoms, answer, { now: [[i, 0]] })
          let n = all, size = 1
          while (n % 4 === 0) { n /= 4; size *= 2 }
          if (size > 1) yield { at: 'fours', say: `${all} is ${size * size} · ${n}. So calculate with ${n} and make every side ${size} times as long at the end.`, vars: { n, size }, parts: none, sheets: sheets() }
          const four = n % 8 === 7
          if (four) { n--; yield { at: 'seven', say: `${n + 1} leaves 7 by 8, so four sheets are needed. Lay 1 atom aside and go on with ${n}.`, vars: { n, size }, parts: none, sheets: sheets() } }
          const s = wholeRoot(n)
          let sides = [], last = none
          const search = function* (m, at, before) {
            const primes = primesOf(m), lonely = alone(primes), made = `${m} is ${primes.length > 1 ? [...primes].reverse().join(' · ') : 'a prime'}`
            if (lonely) { yield { at: [...at, 'split', 'none'], say: `${before}${made}. ${primes.length > 1 ? `${lonely} leaves 3 by 4 and is alone` : 'It leaves 3 by 4'}, so there is no pair.`, vars: { n, size }, parts: { ...none, rows: primes.map((p) => [short(p), '', '', '', '']), tone: { bad: [[primes.indexOf(lonely), 0]] } }, sheets: sheets() }; return [] }
            const rows = primes.map((p) => [short(p), '', '', '', ''])
            yield { at: [...at, 'split'], say: `${before}${made}. ${m === 2 ? 'Every 2 is a pair' : primes.length > 1 ? 'No prime that leaves 3 by 4 is alone, so there is a pair' : 'It leaves 1 by 4, so there is a pair'}.`, vars: { n, size }, parts: { ...none, rows: rows.map((r) => [...r]) }, sheets: sheets() }
            let now = [1, 0]
            for (let k = 0; k < primes.length; k++) {
              const p = primes[k], [x, y] = sidesOf(p), root = p % 4 === 1 ? rootOf(p) : 0, first = k === 0
              now = join(now, [x, y])
              if (p % 4 === 3) k++
              rows[k] = [short(p), ...[x, y, ...now].map(short)]
              last = { ...none, rows: rows.map((r) => [...r]), tone: { now: range(0, 5).map((c) => [k, c]) } }
              yield { at: [p % 4 === 3 ? 'split' : 'root', ...(root ? ['euclid'] : []), 'join'], say: `${p === 2 ? '2 is 1 · 1 + 1 · 1.' : p % 4 === 3 ? `${p} is there twice, so it only makes the sides ${p} times as long.` : `${root} · ${root} + 1 is a multiple of ${p}. From ${p} and ${root} Euclid comes to ${x} and ${y}, and ${squares([x, y])} = ${p}.`}${first ? '' : ` Joined: ${now.join(' and ')}.`}`, vars: { n, size, a: now[0], b: now[1] }, parts: last, sheets: sheets() }
            }
            return now
          }
          if (s * s === n) { sides = [s]; yield { at: 'one', say: `${n} is ${s} · ${s}, so one square is enough.`, vars: { n, size }, parts: none, sheets: sheets() } }
          else sides = yield* search(n, ['one'], '')
          for (let side = s; !sides.length; side--) {
            const rest = n - side * side
            sides = yield* search(rest, ['three'], `Take ${side} · ${side} away. `)
            if (sides.length) sides = [...sides, side]
          }
          answer.push(falling([...sides, ...(four ? [1] : [])]).map((x) => x * size))
          yield { at: 'end', say: `${COUNT[answer[i].length]} enough for ${all}: ${squares(answer[i])}.`, vars: { n, size }, parts: last, sheets: done(atoms, answer, i) }
        }
        return answer
      },
      code: both({
        python: `
from math import gcd, isqrt

def root(m):                             # a root of -1, or 0 if m is no prime
    base = 2
    while True:
        x = pow(base, m // 4, m)
        if x * x % m == m - 1:
            return x
        if x * x % m != 1:
            return 0
        base += 1

def divisor_of(n):
    c = 0
    while True:
        c += 1
        post = runner = 2
        product = following = length = 1
        while following > 0:
            for _ in range(length):
                runner = (runner * runner + c) % n
                following = product * abs(runner - post) % n
                if following == 0:
                    break
                product = following
            if gcd(product, n) > 1:
                return gcd(product, n)
            post = runner
            length *= 2

def pair_of(left):
    a, b, primes, d = 1, 0, [], 2
    while d <= 100000 and d * d <= left:
        while left % d == 0:
            primes.append(d)             #@ split
            left //= d
        d += 2 if d > 2 else 1
    s = isqrt(left)
    if s * s == left:
        a = s                            # also when 1 is left
    elif left < 10 ** 10 or left % 4 == 3 or root(left) > 0:
        primes.append(left)
    else:
        d = divisor_of(left)
        primes += [d, left // d]
    while primes:
        p = primes.pop()
        x, y = 1 if p == 2 else p, 0
        if p % 4 < 3:
            y = root(p)                  #@ root
        elif not primes or primes.pop() != p:
            return []                    #@ none
        while y > 0 and x > p // x:
            x, y = y, x % y              #@ euclid
        a, b = abs(a * x - b * y), a * y + b * x   #@ join
    return [a, b]
`,
        js: `
function root(number) {                  // a root of -1, or 0 if it is no prime
  const m = BigInt(number);
  for (let base = 2n; ; base++) {
    let x = 1n, b = base;
    for (let e = m / 4n; e > 0n; e /= 2n) {
      if (e % 2n) x = x * b % m;
      b = b * b % m;
    }
    if (x * x % m === m - 1n) return Number(x);
    if (x * x % m !== 1n) return 0;
  }
}

const common = (a, b) => b ? common(b, a % b) : a;

function divisorOf(number) {
  const n = BigInt(number);
  for (let c = 1n; ; c++) {
    let post = 2n, runner = 2n, product = 1n, next = 1n;
    for (let length = 1; next > 0n; length *= 2) {
      for (let i = 0; i < length && next > 0n; i++) {
        runner = (runner * runner + c) % n;
        next = product * (runner > post ? runner - post : post - runner) % n;
        if (next > 0n) product = next;
      }
      const g = common(product, n);
      if (g > 1n) return Number(g);
      post = runner;
    }
  }
}

function pairOf(left) {
  const primes = [];
  let a = 1, b = 0;
  for (let d = 2; d <= 100000 && d * d <= left; d += d > 2 ? 2 : 1) {
    for (; left % d === 0; left /= d) primes.push(d);   //@ split
  }
  const s = Math.floor(Math.sqrt(left));
  if (s * s === left) a = s;                // also when 1 is left
  else if (left < 1e10 || left % 4 === 3 || root(left) > 0) primes.push(left);
  else {
    const d = divisorOf(left);
    primes.push(d, left / d);
  }
  while (primes.length) {
    const p = primes.pop();
    let x = p === 2 ? 1 : p, y = 0;
    if (p % 4 < 3) y = root(p);          //@ root
    else if (!primes.length || primes.pop() !== p) return [];   //@ none
    while (y > 0 && x > p / x) [x, y] = [y, x % y];   //@ euclid
    [a, b] = [Math.abs(a * x - b * y), a * y + b * x];   //@ join
  }
  return [a, b];
}
`,
        java: `
import java.math.BigInteger;
import java.util.*;

class Solution {
  static long times(long a, long b, long m) {   // the quotient from doubles, then the rest
    long q = (long) ((double) a * b / m), r = a * b - q * m;
    return r < 0 ? r + m : r < m ? r : r - m;
  }

  static long root(long m) {             // a root of -1, or 0 if m is no prime
    BigInteger big = BigInteger.valueOf(m), e = BigInteger.valueOf(m / 4);
    for (long base = 2; ; base++) {
      long x = BigInteger.valueOf(base).modPow(e, big).longValue();
      if (times(x, x, m) == m - 1) return x;
      if (times(x, x, m) != 1) return 0;
    }
  }

  static long divisorOf(long n) {
    for (long c = 1; ; c++) {
      long post = 2, runner = 2, product = 1, next = 1;
      for (int length = 1; next > 0; length *= 2) {
        for (int i = 0; i < length && next > 0; i++) {
          runner = (times(runner, runner, n) + c) % n;
          next = times(product, Math.abs(runner - post), n);
          if (next > 0) product = next;
        }
        long g = BigInteger.valueOf(product).gcd(BigInteger.valueOf(n)).longValue();
        if (g > 1) return g;
        post = runner;
      }
    }
  }

  static List<Integer> pairOf(long left) {
    Deque<Long> primes = new ArrayDeque<>();
    long a = 1, b = 0;
    for (long d = 2; d <= 100000 && d * d <= left; d += d > 2 ? 2 : 1) {
      for (; left % d == 0; left /= d) primes.push(d);   //@ split
    }
    long s = (long) Math.sqrt(left), cut = 1;
    if (s * s == left) a = s;            // also when 1 is left
    else if (left > 10000000000L && left % 4 == 1 && root(left) == 0) cut = divisorOf(left);
    if (cut > 1) primes.push(cut);
    if (s * s < left) primes.push(left / cut);
    while (!primes.isEmpty()) {
      long p = primes.pop(), x = p == 2 ? 1 : p, y = 0, before = a;
      if (p % 4 < 3) y = root(p);        //@ root
      else if (primes.isEmpty() || primes.pop() != p) return new ArrayList<>();   //@ none
      for (long rest; y > 0 && x > p / x; y = rest) {
        rest = x % y;
        x = y;                           //@ euclid
      }
      a = Math.abs(a * x - b * y);       //@ join
      b = before * y + b * x;            //@ join
    }
    return new ArrayList<>(List.of((int) a, (int) b));
  }
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

long long times(long long a, long long b, long long m) {
  return (__int128) a * b % m;
}

long long root(long long m) {            // a root of -1, or 0 if m is no prime
  for (long long base = 2; ; base++) {
    long long x = 1, b = base;
    for (long long e = m / 4; e > 0; e /= 2) {
      if (e % 2) x = times(x, b, m);
      b = times(b, b, m);
    }
    if (times(x, x, m) == m - 1) return x;
    if (times(x, x, m) != 1) return 0;
  }
}

long long divisorOf(long long n) {
  for (long long c = 1; ; c++) {
    long long post = 2, runner = 2, product = 1, next = 1;
    for (int length = 1; next > 0; length *= 2) {
      for (int i = 0; i < length && next > 0; i++) {
        runner = (times(runner, runner, n) + c) % n;
        next = times(product, abs(runner - post), n);
        if (next > 0) product = next;
      }
      long long g = __gcd(product, n);
      if (g > 1) return g;
      post = runner;
    }
  }
}

vector<int> pairOf(long long left) {
  vector<long long> primes;
  long long a = 1, b = 0;
  for (long long d = 2; d <= 100000 && d * d <= left; d += d > 2 ? 2 : 1) {
    for (; left % d == 0; left /= d) primes.push_back(d);   //@ split
  }
  long long s = sqrt((double) left);
  if (s * s == left) a = s;                 // also when 1 is left
  else if (left < 10000000000 || left % 4 == 3 || root(left) > 0) primes.push_back(left);
  else {
    primes.push_back(divisorOf(left));
    primes.push_back(left / primes.back());
  }
  while (!primes.empty()) {
    long long p = primes.back(), x = p == 2 ? 1 : p, y = 0, before = a;
    primes.pop_back();
    if (p % 4 < 3) y = root(p);          //@ root
    else if (primes.empty() || primes.back() != p) return {};   //@ none
    else primes.pop_back();
    while (y > 0 && x > p / x) {
      swap(x, y);                        //@ euclid
      y %= x;                            //@ euclid
    }
    a = abs(a * x - b * y);              //@ join
    b = before * y + b * x;              //@ join
  }
  return {(int) a, (int) b};
}
`,
      }, frame({ python: 'pair_of', js: 'pairOf' })),
    },
  ],
  wrong: [
    { name: 'Always lays the largest sheet', js: `
function sheets(atoms) {
  return atoms.map((n) => {
    const sides = [];
    while (n > 0) {
      const side = Math.floor(Math.sqrt(n));
      sides.push(side);
      n -= side * side;
    }
    return sides;
  });
}
` },
    { name: 'Does not look for a single square', js: full({ one: 'false' }) },
    { name: 'Turns down every prime that leaves 3', js: full({ lonely: 'true' }) },
    { name: 'Forgets the fours in front of a seven', js: full({ fours: 'false' }) },
    { name: 'Gives up when two large primes are left', js: full({ large: 'return [];' }) },
    { name: 'Multiplies without room', js: full({ times: 'a * b % m', large: 'return [];' }) },
  ],
  mistakes: [
    { title: 'Laying the largest sheet each time', text: 'It sounds like the fewest sheets, but the rest can be a bad one. For 12 it gives 9 + 1 + 1 + 1, and 4 + 4 + 4 is one sheet less.', wrong: 'Always lays the largest sheet', shows: { atoms: [12] } },
    { title: 'The remainder by 8 alone', text: '28 leaves 4 by 8, and still it needs four sheets, because it is 4 · 7. Take out every 4 before you look at the remainder.', wrong: 'Forgets the fours in front of a seven', shows: { atoms: [28] } },
    { title: 'No pair as soon as a 3 or a 7 is in the number', text: 'Such a prime is only forbidden when it is left alone. 49 · 2 = 98 is 49 + 49.', wrong: 'Turns down every prime that leaves 3', shows: { atoms: [98] } },
    { title: 'Products in 64 bits', text: 'The factors have up to 15 digits, so the product has up to 30. Use `__int128` in C++, and `BigInt` in JavaScript. In Java the quotient from a `double` is exact enough to correct it by 1.' },
    { title: 'Looking for one square with the primes', text: '25 is 16 + 9, so the way with the primes is happy with two sheets. Ask for a single square first.', wrong: 'Does not look for a single square', shows: { atoms: [25] } },
  ],
  questions: [
    { q: 'Why are four squares always enough?', a: 'Lagrange proved it in 1770. With the theorem for three it is easy: take out every 4. If the rest leaves 7 by 8, one less leaves 6, and that works with three.' },
    { q: 'How quickly is the right rest for three sheets found?', a: 'The rest is only about as large as the root of n, at most a few hundred million here. Quite a few numbers of this size are sums of two squares, so usually less than ten tries are enough.' },
    { q: 'Is there always a root of -1?', a: 'For a prime that leaves 1 by 4, yes. Half of all bases lead to one, so 2, 3, 5 and so on give it after a few tries. For a prime that leaves 3 by 4 there is none.' },
    { q: 'Can I avoid looking for the primes?', a: 'For three sheets yes: try rests until one is a prime that leaves 1 by 4. But whether two are enough for a given number can only be told from its primes, as far as we know.' },
    { q: 'How many ways are there with two squares?', a: 'That depends on the primes that leave 1 by 4. Each can be joined in two ways, as it is or with its sides swapped. So 65 = 5 · 13 is 64 + 1 and also 49 + 16.' },
  ],
  related: ['fewest-square-numbers', 'factor-a-very-large-number', 'is-a-huge-number-prime', 'greatest-common-divisor'],
}
