const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { let p = Math.max(2, n); while (!isPrime(p)) p--; return p }
const ways = (n) => (n === 1 ? 'one way' : `${n} ways`)
const tilesOf = (n) => (n === 1 ? '1 tile' : `${n} tiles`)

// Every pair of walls in tiles, the shorter one above the longer one
const pairs = (tiles, tones = {}) => {
  const all = range(1, Math.floor(tiles / 2) + 1)
  return {
    rows: all.length ? [all, all.map((x) => tiles - x)] : [['–'], ['–']], left: ['short', 'long'],
    tone: Object.fromEntries(Object.entries(tones).map(([k, list]) => [k, list.filter((x) => all.includes(x)).flatMap((x) => [[0, x - 1], [1, x - 1]])])),
  }
}
// Lengths of the shorter wall in centimetres, eight in a row, and the widest tile for both walls
const plans = (total, tile, upTo, now = []) => {
  const all = range(1, Math.floor(total / 2) + 1), starts = range(0, Math.max(1, Math.ceil(all.length / 8))).map((r) => r * 8), rowOf = (a) => 2 * Math.floor((a - 1) / 8)
  const cells = (list) => list.flatMap((a) => [[rowOf(a), (a - 1) % 8], [rowOf(a) + 1, (a - 1) % 8]])
  const done = all.filter((a) => a <= upTo), fits = done.filter((a) => gcd(a, total) === tile)
  return {
    rows: starts.flatMap((r) => [all.slice(r, r + 8), all.slice(r, r + 8).map((a) => (a <= upTo ? gcd(a, total) : ''))]), left: starts.flatMap(() => ['wall', 'tile']),
    tone: { now: cells(now.filter((a) => !fits.includes(a))), good: cells(fits), gone: cells(done.filter((a) => !fits.includes(a) && !now.includes(a))) },
  }
}

// The quick way as JavaScript, with the places open where people go wrong
const quick = ({ check = 'if (total % tile !== 0 || total === tile) return [0, 0, 0];', prime = 'free -= free / p;\n      while (rest % p === 0) rest /= p;', rest = 'if (rest > 1) free -= free / rest;', count = 'Math.floor((free + 1) / 2)', middle = 'let x = Math.floor(tiles / 2);\n  while (common(x, tiles) !== 1) x--;' } = {}) => `
function common(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function wallLengths(total, tile) {
  ${check}
  const tiles = Math.floor(total / tile);
  let free = tiles, rest = tiles;
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p === 0) {
      ${prime}
    }
  }
  ${rest}
  ${middle}
  return [${count}, x * tile, (tiles - x) * tile];
}
`

export default {
  rank: 25001,
  title: 'Two numbers from their sum and their divisor',
  known: ["Euler's totient"],
  also: ['pairs with given sum and gcd', 'count pairs with sum s and gcd g', 'two numbers from sum and gcd', 'coprime pairs with a given sum'],
  level: 'medium',
  parts: { numbers: 'divisors-and-gcd' },
  tags: ['maths', 'primes', 'counting'],
  topics: [],
  about: 'The sum of two numbers and their greatest common divisor are known. In how many ways can that be, and which two are closest?',

  task: [
    'A builder has a wet piece of paper in his hand. The lengths of two walls stood on it, in whole centimetres, and they cannot be read any more. Two notes at the edge are still there: together the walls are `total` centimetres long, and the widest tile that fits along both of them without cutting is `tile` centimetres wide.',
    'So `tile` is the largest number that divides both lengths. Return three numbers: in how many ways the total can be divided between the two walls, and then the shorter and the longer wall of the way in which they differ least.',
    'The same two lengths the other way round are no new way. If the notes contradict each other, return 0, 0 and 0.',
  ],
  call: {
    name: 'wallLengths',
    takes: {
      total: { type: 'long', label: 'Both walls together', min: 2, max: 1000000000000, most: 32 },
      tile: { type: 'long', label: 'Widest tile', min: 1, max: 1000000000000, most: 32 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { total: 30, tile: 3 }, out: [2, 9, 21], why: '3 and 27 are possible, and 9 and 21. For 6 and 24 a tile of 6 cm would fit, for 12 and 18 as well, and for 15 and 15 even one of 15 cm.' },
    { in: { total: 18, tile: 9 }, out: [1, 9, 9], why: 'Two walls of the same length. A tile as wide as the wall itself is allowed.' },
    { in: { total: 20, tile: 6 }, out: [0, 0, 0], why: 'Two lengths that are multiples of 6 have a sum that is one too, and 20 is none.' },
    { in: { total: 32, tile: 2 }, out: [4, 14, 18], why: 'In tiles the walls are 1 and 15, 3 and 13, 5 and 11, or 7 and 9 long. The last two are closest.' },
  ],
  limits: [
    { is: 'total from 2 to 1,000,000,000,000', so: 'Trying all lengths of one wall would be 500 billion steps. Up to the root of the total it is a million.' },
    { is: 'tile from 1 to 1,000,000,000,000', so: 'It can be wider than both walls together. All numbers need 64 bits in Java and C++, and stay exact in JavaScript.' },
  ],
  hints: [
    'Both lengths are multiples of `tile`, and so is their sum. What does the question look like if you measure in tiles and no longer in centimetres?',
    'In tiles the two lengths have a known sum `m` and no common factor above 1. If one of them shares a factor with `m`, what about the other one?',
    'So only one number has to be chosen: from 1 to `m`, without a common factor with `m`. How many of those there are follows from the primes of `m`. And how many of them belong to one pair of walls?',
  ],
  asks: {
    views: { walls: { type: 'intervals', label: 'both walls side by side, in centimetres' } },
    *steps() {
      const wall = (a, tones) => ({ bars: [[0, a, `${a}`], [a, 30, `${30 - a}`]], row: [0, 0], tone: tones })
      yield { say: 'Together the two walls are 30 cm long. Where one ends and the other begins cannot be read.', vars: { total: 30, tile: 3 }, walls: { bars: [[0, 30, 'total 30']], row: [0] } }
      yield { say: '4 and 26 cannot be it. A tile of 3 cm does not come out even on a wall of 4 cm.', walls: wall(4, { bad: [0, 1] }) }
      yield { say: '12 and 18: a tile of 3 cm fits along both. But one of 6 cm does too, so 3 is not the widest.', walls: wall(12, { bad: [0, 1] }) }
      yield { say: '3 and 27 is possible. No tile wider than 3 cm fits along the short wall.', walls: wall(3, { pair: [0, 1] }) }
      yield { say: '9 and 21 is possible too: 9 cm and 7 cm are other tiles, but none of them fits along both.', walls: wall(9, { good: [0, 1] }) }
      yield { say: 'There is no third way. The walls of 9 and 21 cm are closer to each other, so return 2, 9 and 21.', vars: { answer: '2, 9, 21' }, walls: wall(9, { good: [0, 1] }) }
    },
  },
  hidden: [
    { name: 'The shortest walls', in: { total: 2, tile: 1 }, breaks: 'Halving 1 and rounding down. The two walls of 1 cm are the only pair that is its own mirror image.', catches: ['Halves one way to none'] },
    { name: 'One tile for everything', in: { total: 7, tile: 7 }, breaks: 'Dividing a single tile between two walls. One of them would be 0 cm long.' },
    { name: 'The tile does not go into the total', in: { total: 23, tile: 5 }, breaks: 'Rounding 23 / 5 down to 4 tiles and going on. No two multiples of 5 add up to 23.', catches: ['Never checks that the tile fits'] },
    { name: 'A tile wider than both walls', in: { total: 10, tile: 14 }, breaks: 'A tile that is larger than the total. There are 0 tiles then, and nothing to choose from.' },
    { name: 'Twice an odd number of tiles', in: { total: 28, tile: 2 }, breaks: 'Taking the two next to the middle. With 14 tiles these are 6 and 8, and a tile twice as wide fits along both.', catches: ['Takes the two next to the middle', 'Counts every multiple of the tile'] },
    { name: 'Four times an odd number', in: { total: 60, tile: 5 }, breaks: 'Going two steps away from the middle whenever the number of tiles is even. With 12 tiles 5 and 7 are fine.', catches: ['Counts both orders as two ways'] },
    { name: 'The square of a prime', in: { total: 147, tile: 3 }, breaks: 'Treating the second 7 of 49 like a new prime. Only every seventh number shares a factor with 49, so 42 stay and not 36.', catches: ['Takes a repeated prime twice'] },
    { name: 'A large prime at the end', in: { total: 5982, tile: 3 }, breaks: 'Stopping at the root. 1,994 tiles are 2 · 997, and 997 is never met on the way.', catches: ['Forgets the prime that remains'] },
    { name: 'One centimetre too much', in: { total: 301, tile: 100 }, breaks: 'Checking only that the total is long enough for two tiles. Walls of 100 and 200 cm leave one centimetre over.', catches: ['Never checks that the tile fits'] },
    { name: 'A wide tile and a long wall', size: 1000000000000, make: (r, n) => ({ total: n, tile: Math.max(1, Math.floor(n / 2000000)) }), breaks: 'Going along the wall centimetre by centimetre. There are 500 billion of them, but only 2 million tiles.', catches: ['every-length'] },
    { name: 'The longest walls', size: 1000000000000, make: (r, n) => ({ total: n, tile: 1 }), breaks: 'Keeping the number of ways in 32 bits. There are 200 billion, and counting them one by one takes too long.', catches: ['every-length', 'in-tiles', 'Takes a repeated prime twice'] },
    { name: 'One tile as long as the longest walls', size: 1000000000000, make: (r, n) => ({ total: n, tile: n }), want: () => [0, 0, 0], breaks: 'Looking for primes of 1, or for a wall of no length at all.', catches: ['every-length'] },
    { name: 'The largest prime', size: 1000000000000, make: (r, n) => ({ total: primeUpTo(n), tile: 1 }), want: ({ total }) => [(total - 1) / 2, (total - 1) / 2, (total + 1) / 2], breaks: 'A search for factors that goes beyond the root. A prime has none there, and a trillion steps would be wasted.', catches: ['every-length', 'in-tiles', 'Forgets the prime that remains'] },
    { name: 'The square of a large prime', size: 1000000000000, make: (r, n) => ({ total: primeUpTo(Math.floor(Math.sqrt(n))) ** 2, tile: 1 }), want: ({ total }) => { const p = Math.round(Math.sqrt(total)); return [(p * (p - 1)) / 2, (total - 1) / 2, (total + 1) / 2] }, breaks: 'Looking for primes only below the root. This number of tiles is 999,983 times itself and has no other prime.', catches: ['every-length', 'in-tiles', 'Takes a repeated prime twice'] },
    { name: 'Long walls, by chance', size: 1000000000000, make: 'random', breaks: 'Trying every wall for its tile. Here the number of tiles has several primes of different sizes.', catches: ['every-length', 'in-tiles'] },
  ],
  random: (r, size) => {
    if (size) { const tile = r.int(1, Math.max(1, Math.min(1000, Math.floor(size / 2)))); return { total: Math.max(2, tile * Math.floor(size / tile)), tile } }
    if (r.chance(0.12)) return { total: r.int(2, 32), tile: r.int(1, 32) }
    const tiles = r.int(2, 16), tile = r.int(1, Math.floor(32 / tiles))
    return { total: tiles * tile, tile }
  },
  worst: (n) => ({ total: primeUpTo(n), tile: 1 }),

  approaches: [
    {
      id: 'every-length',
      name: 'Try every length of the shorter wall',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'With n for the total these are n / 2 lengths, and each needs a greatest common divisor with up to 1.4 · log₂ n divisions. A kilometre of wall is 100,000 cm and still fine, a trillion is not.',
      idea: [
        'The shorter wall is at most half of the total. Go through its lengths from 1 up, and the longer wall is what remains.',
        'For each pair find the widest tile that fits both, their greatest common divisor. If it is `tile`, this is a way. The last one that is found has the longest short wall, so its two walls differ least.',
      ],
      right: 'Each pair has one shorter wall, or two that are equal, so each pair is looked at exactly once and none is left out. A tile fits along the long wall and the short one exactly if it fits along the total and the short one: the long wall is the difference of the two. That is why the common divisor with the total is the same.',
      use: 'For small totals, and to check the quick ways.',
      views: { lengths: { type: 'grid', label: 'shorter wall, and the widest tile for both' } },
      *steps({ total, tile }) {
        let count = 0, short = 0
        const long = () => (count ? total - short : 0), vars = () => ({ count, short, long: long() }), half = Math.floor(total / 2)
        yield { at: 'begin', say: `The shorter wall is between 1 and ${half} cm long. Look for the lengths where ${tile} cm is the widest tile.`, vars: vars(), lengths: plans(total, tile, 0) }
        for (let a = 1; a <= half; ) {
          const from = a
          const hit = gcd(a, total) === tile
          while (!hit && a < half && a - from < 7 && gcd(a + 1, total) !== tile) a++
          const seen = range(from, a + 1).map((k) => gcd(k, total))
          if (hit) { count++; short = a }
          yield {
            at: ['try', ...(hit ? ['found'] : [])],
            say: hit ? `${a} and ${total - a}: the widest tile for both is ${tile} cm. That is a way, number ${count}.` : a === from ? `${a} and ${total - a}: the widest tile for both is ${seen[0]} cm, not ${tile}. No way.` : `${from} ${a - from === 1 ? 'and' : 'to'} ${a} cm for the shorter wall: the widest tiles are ${seen.slice(0, -1).join(', ')} and ${seen.at(-1)} cm. None of them is ${tile}.`,
            vars: vars(), lengths: plans(total, tile, a, range(from, a + 1)),
          }
          a++
        }
        yield { at: 'end', say: count ? `${count === 1 ? 'One way was' : `${count} ways were`} found. The last one has the longest short wall: ${short} and ${total - short}.` : 'No length fits the notes, so the answer is 0, 0 and 0.', vars: vars(), lengths: plans(total, tile, half) }
        return [count, short, long()]
      },
      code: {
        python: `
from math import gcd

def wall_lengths(total, tile):
    count, short = 0, 0                  #@ begin
    for a in range(1, total // 2 + 1):
        if gcd(a, total) == tile:        #@ try
            count += 1                   #@ found
            short = a                    #@ found
    longer = total - short if count > 0 else 0   #@ end
    return [count, short, longer]        #@ end
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function wallLengths(total, tile) {
  let count = 0, short = 0;              //@ begin
  for (let a = 1; a <= total / 2; a++) {
    if (gcd(a, total) === tile) {        //@ try
      count++;                           //@ found
      short = a;                         //@ found
    }
  }
  const longer = count > 0 ? total - short : 0;   //@ end
  return [count, short, longer];         //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] wallLengths(long total, long tile) {
    long count = 0, shorter = 0;         //@ begin
    for (long a = 1; a <= total / 2; a++) {
      if (gcd(a, total) == tile) {       //@ try
        count++;                         //@ found
        shorter = a;                     //@ found
      }
    }
    long longer = count > 0 ? total - shorter : 0;   //@ end
    return new long[] {count, shorter, longer};   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> wallLengths(long long total, long long tile) {
  long long count = 0, shorter = 0;      //@ begin
  for (long long a = 1; a <= total / 2; a++) {
    if (gcd(a, total) == tile) {         //@ try
      count++;                           //@ found
      shorter = a;                       //@ found
    }
  }
  long long longer = count > 0 ? total - shorter : 0;   //@ end
  return {count, shorter, longer};       //@ end
}
`,
      },
    },
    {
      id: 'in-tiles',
      name: 'Measure in tiles, then try',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'The steps are counted in tiles now: with a tile of 500,000 cm a total of a trillion has only 2 million. With a tile of 1 cm nothing is gained.',
      idea: [
        'Both walls are made of whole tiles. So if `tile` does not divide the total, there is no way at all. Otherwise divide everything by `tile`: the walls are now two numbers of tiles with the sum `m = total / tile`.',
        'That no wider tile fits means that the two numbers have no common factor above 1. So try the numbers from 1 to `m / 2`, and multiply the best pair by `tile` in the end.',
      ],
      right: 'If `x` and `m - x` tiles had a common factor `f`, a tile `f` times as wide would fit along both walls, and `tile` would not be the widest. If they have none, a wider tile cannot fit: the widest one is a multiple of `tile`, because whatever divides both lengths divides their greatest common divisor.',
      use: 'When the tile is large compared with the total, so that only some millions of tiles are left.',
      views: { tiles: { type: 'grid', label: 'both walls, counted in tiles' } },
      *steps({ total, tile }) {
        if (total % tile || total === tile) {
          yield { at: ['check', 'none'], say: total === tile ? `The total is a single tile of ${tile} cm. It cannot be divided between two walls.` : `${total} is no multiple of ${tile}. Two walls of whole tiles cannot add up to it.`, vars: { total, tile }, tiles: pairs(0) }
          return [0, 0, 0]
        }
        const m = total / tile, ok = []
        yield { at: ['check', 'tiles'], say: `${total} / ${tile} = ${m}. Counted in tiles the walls have the sum ${m}, and no common factor above 1.`, vars: { m, count: 0 }, tiles: pairs(m) }
        for (let x = 1; x <= Math.floor(m / 2); x++) {
          const g = gcd(x, m)
          if (g === 1) ok.push(x)
          yield { at: ['try', ...(g === 1 ? ['found'] : [])], say: g === 1 ? `${x} and ${m - x} share no factor above 1. That is way number ${ok.length}.` : `${x} and ${m - x} can both be divided by ${g}. A tile of ${g * tile} cm would fit, so this is no way.`, vars: { m, x, count: ok.length }, tiles: pairs(m, { good: ok, gone: range(1, x).filter((k) => !ok.includes(k)), bad: g === 1 ? [] : [x] }) }
        }
        const x = ok.at(-1)
        yield { at: 'end', say: `${ways(ok.length)[0].toUpperCase()}${ways(ok.length).slice(1)}. The last one has ${tilesOf(x)} and ${tilesOf(m - x)} of ${tile} cm: ${x * tile} and ${(m - x) * tile}.`, vars: { m, count: ok.length }, tiles: pairs(m, { good: [x], kept: ok.slice(0, -1), gone: range(1, Math.floor(m / 2) + 1).filter((k) => !ok.includes(k)) }) }
        return [ok.length, x * tile, (m - x) * tile]
      },
      code: {
        python: `
from math import gcd

def wall_lengths(total, tile):
    if total % tile != 0 or total == tile:   #@ check
        return [0, 0, 0]                 #@ none
    m = total // tile                    #@ tiles
    count, best = 0, 0                   #@ tiles
    for x in range(1, m // 2 + 1):
        if gcd(x, m) == 1:               #@ try
            count += 1                   #@ found
            best = x                     #@ found
    return [count, best * tile, (m - best) * tile]   #@ end
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function wallLengths(total, tile) {
  if (total % tile !== 0 || total === tile) {   //@ check
    return [0, 0, 0];                    //@ none
  }
  const m = total / tile;                //@ tiles
  let count = 0, best = 0;               //@ tiles
  for (let x = 1; x <= m / 2; x++) {
    if (gcd(x, m) === 1) {               //@ try
      count++;                           //@ found
      best = x;                          //@ found
    }
  }
  return [count, best * tile, (m - best) * tile];   //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] wallLengths(long total, long tile) {
    if (total % tile != 0 || total == tile) {   //@ check
      return new long[] {0, 0, 0};       //@ none
    }
    long m = total / tile;               //@ tiles
    long count = 0, best = 0;            //@ tiles
    for (long x = 1; x <= m / 2; x++) {
      if (gcd(x, m) == 1) {              //@ try
        count++;                         //@ found
        best = x;                        //@ found
      }
    }
    return new long[] {count, best * tile, (m - best) * tile};   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> wallLengths(long long total, long long tile) {
  if (total % tile != 0 || total == tile) {   //@ check
    return {0, 0, 0};                    //@ none
  }
  long long m = total / tile;            //@ tiles
  long long count = 0, best = 0;         //@ tiles
  for (long long x = 1; x <= m / 2; x++) {
    if (gcd(x, m) == 1) {                //@ try
      count++;                           //@ found
      best = x;                          //@ found
    }
  }
  return {count, best * tile, (m - best) * tile};   //@ end
}
`,
      },
    },
    {
      id: 'cross-out-by-primes',
      name: 'Cross out by the primes of the number of tiles',
      time: 'O(√n)', space: 'O(1)',
      cost: 'Looking for primes up to the root of the number of tiles takes at most a million steps. Finding the closest pair takes three more at most.',
      idea: [
        'The two numbers of tiles have the sum `m`. If a prime divides one of them and also `m`, it divides the other one as well. So look only at `m`: a pair is out as soon as its shorter wall shares a prime with `m`.',
        'A prime `p` of `m` takes away every `p`-th number from 1 to `m`, and another prime every `q`-th of those that are left. So start with `m` and take off the `p`-th part for each prime, once. What stays is the count of all numbers that may be a wall.',
        'Each pair of walls uses two of these numbers, `x` and `m - x`. So halve the count. Only for 2 tiles both are the same number, 1. And the closest pair is found by walking down from the middle.',
      ],
      right: [
        '`m` is a multiple of each of its primes. So the numbers from 1 to `m` come in full rounds of `p · q`, and in every round exactly each `q`-th of the numbers without `p` is a multiple of `q`. That is why the parts can be taken off one after the other, and why a prime that comes twice is taken off once.',
        'The walk from the middle is short. Just below `m / 2` stands a number that differs from its partner by 1, 2 or 4, and a common factor would divide this difference. By 1 nothing can go wrong. An even `m` leaves only the factor 2, and that is gone as soon as `x` is odd.',
      ],
      use: 'Always when a sum and a greatest common divisor are given: divide first, then count what has no factor in common.',
      views: { tiles: { type: 'grid', label: 'both walls, counted in tiles' } },
      *steps({ total, tile }) {
        if (total % tile || total === tile) {
          yield { at: ['check', 'none'], say: total === tile ? `One tile of ${tile} cm is all there is. Two walls need at least two.` : `${total} divided by ${tile} leaves ${total % tile}. So the notes contradict each other.`, vars: { total, tile }, tiles: pairs(0) }
          return [0, 0, 0]
        }
        const m = total / tile, all = range(1, Math.floor(m / 2) + 1), primes = []
        let free = m, rest = m
        yield { at: ['check', 'tiles'], say: `${total} / ${tile} = ${m}. Each column is one way to lay ${m} tiles along two walls.`, vars: { m, free, rest }, tiles: pairs(m) }
        const out = () => all.filter((x) => primes.some((p) => x % p === 0))
        for (let p = 2; p * p <= rest; p++) {
          if (rest % p) continue
          const before = free, gone = out()
          free -= free / p; primes.push(p)
          while (rest % p === 0) rest /= p
          yield { at: 'prime', say: `${p} divides ${m}. If it divides the short wall, it divides the long one too. That takes every ${p === 2 ? 'second' : p === 3 ? 'third' : `${p}th`} number: ${free} of ${before} stay.`, vars: { m, free, rest, p }, tiles: pairs(m, { gone, bad: all.filter((x) => x % p === 0 && !gone.includes(x)) }) }
        }
        if (rest > 1) {
          const before = free, gone = out()
          free -= free / rest; primes.push(rest)
          yield { at: 'rest', say: `${rest} is left over, and it is a prime. ${m === rest ? `Up to ${m} only ${m} itself is a multiple of it` : `Its multiples go too`}: ${free} of ${before} stay.`, vars: { m, free, rest }, tiles: pairs(m, { gone, bad: all.filter((x) => x % rest === 0 && !gone.includes(x)) }) }
        }
        const gone = out(), ok = all.filter((x) => !gone.includes(x)), count = Math.floor((free + 1) / 2)
        yield { at: 'ways', say: m === 2 ? 'Both walls have 1 tile. This one number makes the only pair, so there is one way.' : `${free} numbers up to ${m} are free. Each pair of walls uses two of them, a short and a long one: ${ways(count)}.`, vars: { m, free, count }, tiles: pairs(m, { gone, kept: ok }) }
        let x = Math.floor(m / 2)
        yield { at: 'middle', say: `The closest pair is near the middle, so begin with ${x} and ${m - x}.`, vars: { m, count, x }, tiles: pairs(m, { gone: gone.filter((k) => k !== x), kept: ok.filter((k) => k !== x), now: [x] }) }
        while (gcd(x, m) !== 1) {
          const g = gcd(x, m)
          x--
          yield { at: 'down', say: `${x + 1} and ${m - x - 1} share the factor ${g}. Go down to ${x} and ${m - x}.`, vars: { m, count, x }, tiles: pairs(m, { gone: gone.filter((k) => k !== x), kept: ok.filter((k) => k !== x), now: [x] }) }
        }
        yield { at: 'end', say: `${x} and ${m - x} have nothing in common. In centimetres that is ${x * tile} and ${(m - x) * tile}.`, vars: { count, short: x * tile, long: (m - x) * tile }, tiles: pairs(m, { gone, kept: ok.filter((k) => k !== x), good: [x] }) }
        return [count, x * tile, (m - x) * tile]
      },
      code: {
        python: `
from math import gcd

def wall_lengths(total, tile):
    if total % tile != 0 or total == tile:   #@ check
        return [0, 0, 0]                 #@ none
    m = total // tile                    #@ tiles
    free, rest, p = m, m, 2              #@ tiles
    while p * p <= rest:
        if rest % p == 0:
            free -= free // p            #@ prime
            while rest % p == 0:
                rest //= p               #@ prime
        p += 1
    if rest > 1:
        free -= free // rest             #@ rest
    count = (free + 1) // 2              #@ ways
    x = m // 2                           #@ middle
    while gcd(x, m) != 1:
        x -= 1                           #@ down
    return [count, x * tile, (m - x) * tile]   #@ end
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function wallLengths(total, tile) {
  if (total % tile !== 0 || total === tile) {   //@ check
    return [0, 0, 0];                    //@ none
  }
  const m = total / tile;                //@ tiles
  let free = m, rest = m;                //@ tiles
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p === 0) {
      free -= free / p;                  //@ prime
      while (rest % p === 0) rest /= p;  //@ prime
    }
  }
  if (rest > 1) {
    free -= free / rest;                 //@ rest
  }
  const count = Math.floor((free + 1) / 2);   //@ ways
  let x = Math.floor(m / 2);             //@ middle
  while (gcd(x, m) !== 1) {
    x--;                                 //@ down
  }
  return [count, x * tile, (m - x) * tile];   //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] wallLengths(long total, long tile) {
    if (total % tile != 0 || total == tile) {   //@ check
      return new long[] {0, 0, 0};       //@ none
    }
    long m = total / tile;               //@ tiles
    long free = m, rest = m;             //@ tiles
    for (long p = 2; p * p <= rest; p++) {
      if (rest % p == 0) {
        free -= free / p;                //@ prime
        while (rest % p == 0) rest /= p; //@ prime
      }
    }
    if (rest > 1) {
      free -= free / rest;               //@ rest
    }
    long count = (free + 1) / 2;         //@ ways
    long x = m / 2;                      //@ middle
    while (gcd(x, m) != 1) {
      x--;                               //@ down
    }
    return new long[] {count, x * tile, (m - x) * tile};   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> wallLengths(long long total, long long tile) {
  if (total % tile != 0 || total == tile) {   //@ check
    return {0, 0, 0};                    //@ none
  }
  long long m = total / tile;            //@ tiles
  long long free = m, rest = m;          //@ tiles
  for (long long p = 2; p * p <= rest; p++) {
    if (rest % p == 0) {
      free -= free / p;                  //@ prime
      while (rest % p == 0) rest /= p;   //@ prime
    }
  }
  if (rest > 1) {
    free -= free / rest;                 //@ rest
  }
  long long count = (free + 1) / 2;      //@ ways
  long long x = m / 2;                   //@ middle
  while (gcd(x, m) != 1) {
    x--;                                 //@ down
  }
  return {count, x * tile, (m - x) * tile};   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts every multiple of the tile', js: `
function wallLengths(total, tile) {
  const tiles = total / tile;
  if (total % tile !== 0 || tiles < 2) return [0, 0, 0];
  const x = Math.floor(tiles / 2);
  return [x, x * tile, (tiles - x) * tile];
}
` },
    { name: 'Never checks that the tile fits', js: quick({ check: 'if (total < 2 * tile) return [0, 0, 0];' }) },
    { name: 'Takes the two next to the middle', js: quick({ middle: 'const x = tiles === 2 ? 1 : Math.floor((tiles - 1) / 2);' }) },
    { name: 'Counts both orders as two ways', js: quick({ count: 'free' }) },
    { name: 'Halves one way to none', js: quick({ count: 'Math.floor(free / 2)' }) },
    { name: 'Takes a repeated prime twice', js: quick({ prime: 'while (rest % p === 0) {\n        free -= Math.floor(free / p);\n        rest /= p;\n      }' }) },
    { name: 'Forgets the prime that remains', js: quick({ rest: '' }) },
  ],
  mistakes: [
    { title: 'A tile that fits is not yet the widest', text: 'Walls of 12 and 18 cm can both be covered with tiles of 3 cm. But 6 cm works as well, and the note says that 3 cm was the widest. What counts is the greatest common divisor.', wrong: 'Counts every multiple of the tile', shows: { total: 24, tile: 2 } },
    { title: 'Not comparing the two notes first', text: 'Both walls are multiples of the tile, and so is their sum. If the division of the total by the tile leaves something, no further thought is needed: there is no way.', wrong: 'Never checks that the tile fits', shows: { total: 17, tile: 4 } },
    { title: 'Trusting the middle', text: 'With 10 tiles the numbers next to the middle are 4 and 6, and both are even. One step further are 3 and 7, and they are fine. That happens whenever half of the tiles is an odd number above 1.', wrong: 'Takes the two next to the middle', shows: { total: 12, tile: 2 } },
    { title: 'Halving a single way', text: 'Every pair uses two of the free numbers, except one: 1 and 1. Then there is a single free number, and its half is rounded down to 0. Add 1 before halving, or treat two tiles on their own.', wrong: 'Halves one way to none', shows: { total: 12, tile: 6 } },
    { title: 'A prime that comes more than once', text: 'For 49 tiles the 7 takes away every seventh number, and then nothing else is a multiple of 7. Whoever takes off a seventh for the second 7 as well arrives at 36 free numbers, not at 42.', wrong: 'Takes a repeated prime twice', shows: { total: 27, tile: 3 } },
  ],
  questions: [
    { q: 'What is the count of free numbers called?', a: 'It is Euler’s totient of m, written φ(m): how many of the numbers from 1 to m have no common factor with m. This question is one of the places where it turns up without being mentioned.' },
    { q: 'Why is the count always even, apart from 2 tiles?', a: 'Because the free numbers come in pairs. With x also m − x is free. The two are the same only if x is half of m, and then x itself is a common factor, which is allowed only for x = 1.' },
    { q: 'Could all pairs be listed instead of counted?', a: 'Only when there are few. With a total of a trillion and a tile of 1 there are 200 billion pairs, and printing them would take days. The closest pair can still be named at once.' },
    { q: 'What if the smallest common multiple is given and not the divisor?', a: 'The product of two numbers is their greatest common divisor times their smallest common multiple. So with the sum s and the multiple v, the divisor is the greatest common divisor of s and v, and then the product is known as well. Two numbers with known sum and product are the solutions of a quadratic equation.' },
  ],
  related: ['count-numbers-without-common-factor', 'greatest-common-divisor', 'split-a-number-into-primes', 'largest-common-divisor-of-any-two'],
}
