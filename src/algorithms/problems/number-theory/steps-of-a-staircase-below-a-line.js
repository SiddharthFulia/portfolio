const MOST = 1000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const down = (x, m) => Math.floor(x / m), rest = (x, m) => ((x % m) + m) % m
const heightsOf = (n, m, a, b) => range(0, n).map((i) => down(a * i + b, m))
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : `${words[0]}`)
const sum = (numbers) => numbers.reduce((x, y) => x + y, 0)
const slope = (a) => (a === 1 ? 'i' : a === -1 ? '−i' : `${t(a)}i`)
const line = (m, a, b) => (a === 0 ? `${t(b)} / ${m}` : b === 0 ? `${slope(a)} / ${m}` : `(${slope(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}) / ${m}`)

// The pillars as columns of blocks, the height 1 right above the ground. What is below the ground is
// dug out. `tones` says for a block (place, height) how it looks, or nothing if it is not there yet.
// Very high ones stay numbers.
const pillars = (heights, tones = () => 'pair') => {
  const high = Math.max(1, ...heights), low = Math.min(0, ...heights), top = heights.map((_, i) => `${i}`)
  if (high - low > 10) return { rows: [heights.map(t)], top, left: ['height'], tone: {} }
  const levels = [...range(1, high + 1).reverse(), ...range(low, 0).reverse()], tone = {}
  for (const [r, y] of levels.entries()) for (const [i, h] of heights.entries()) {
    const look = (y > 0 ? y <= h : y >= h) && tones(i, y)
    if (look) (tone[y > 0 || look === 'now' ? look : 'bad'] ??= []).push([r, i])
  }
  return { rows: levels.map(() => heights.map(() => '')), top, left: levels.map(t), tone }
}

// The quick way as JavaScript, with the places open where people go wrong
const quick = ({ number = 'BigInt', floor = '(x - mod(x, m)) / m', mod = '((x % m) + m) % m', begin = '', top = 'a * n + b', next = 'mod(top, m)', end = 'String(total)', half = 'n * (n - 1n) / 2n' } = {}) => `
const mod = (x, m) => ${mod};
const down = (x, m) => ${floor};

function blocksBelow(columns, parts, rise, start) {
  let n = ${number}(columns), m = ${number}(parts), a = ${number}(rise), b = ${number}(start)${begin};
  let total = ${number}(0);
  while (true) {
    total += down(a, m) * (${half}) + down(b, m) * n;
    a = mod(a, m);
    b = mod(b, m);
    const top = ${top};
    if (top < m) return ${end};
    [n, m, a, b] = [down(top, m), a, m, ${next}];
  }
}
`

export default {
  rank: 26015,
  title: 'Steps of a staircase below a line',
  known: ['floor sum', 'lattice points under a line', 'Euclid-like algorithm'],
  also: ['sum of floor of a linear function', 'floor sum of arithmetic progression', 'count lattice points below a line', 'sum of integer parts'],
  level: 'very hard',
  sections: ['numbers', 'geometry'],
  parts: { 'number-theory': 'modular-arithmetic' },
  tags: ['maths', 'recursion', 'remainders', 'geometry'],
  topics: [],
  about: 'A trillion pillars stand under a slanting beam, each made of whole blocks. Count the blocks without visiting the pillars.',

  task: [
    'A straight beam runs over a building site. Below it stand `n` pillars in a row, at the places 0, 1, 2 and so on up to `n - 1`. At the place `i` the beam is `(a · i + b) / m` metres above the ground.',
    'Each pillar is made of blocks that are one metre high, as many as fit below the beam. Touching it is fine. Where the beam is below the ground, blocks have to be dug out instead, down to the next whole metre: for -2.5 metres that is 3 blocks.',
    'Return the number of all blocks in the pillars minus the number of blocks that are dug out. It can have 36 digits, so return it as text, with a minus in front if it is below 0.',
  ],
  call: {
    name: 'blocksBelow',
    takes: {
      n: { type: 'long', label: 'Pillars n', min: 1, max: MOST, most: 8 },
      m: { type: 'long', label: 'Divided by m', min: 1, max: MOST, most: 9 },
      a: { type: 'long', label: 'Rise a', min: -MOST, max: MOST, most: 9 },
      b: { type: 'long', label: 'Start b', min: -MOST, max: MOST, most: 9 },
    },
    gives: 'string',
  },
  examples: [
    { in: { n: 6, m: 4, a: 7, b: 2 }, out: '27', why: 'The beam is at 0.5, 2.25, 4, 5.75, 7.5 and 9.25 metres. Below it fit 0, 2, 4, 5, 7 and 9 blocks.' },
    { in: { n: 5, m: 3, a: -2, b: 4 }, out: '-2', why: 'The beam falls. One block stands at the place 0. At the last two places it is 2/3 and 4/3 of a metre below the ground, so 1 and 2 blocks are dug out.' },
    { in: { n: 4, m: 3, a: 6, b: -9 }, out: '0', why: 'The pillars have -3, -1, 1 and 3 blocks. What is dug out is just enough for the others.' },
  ],
  limits: [
    { is: 'n and m from 1 to 1,000,000,000,000', so: 'No loop over the pillars and none over the rests ends in time.', met: ({ n, m }) => n === MOST || m === MOST || n === 1 || m === 1 },
    { is: 'a and b from -1,000,000,000,000 to 1,000,000,000,000', so: '`a · n` has up to 25 digits and the answer up to 36. C++ has `__int128` for that, Java `BigInteger`, JavaScript `BigInt`.', met: ({ a, b }) => Math.abs(a) === MOST || Math.abs(b) === MOST },
  ],
  hints: [
    'If `a` is a multiple of `m`, the heights rise evenly, and their sum is known. What remains when you take away the whole multiples of `m` from `a` and from `b`?',
    'Now the beam rises by less than one block from pillar to pillar, and there are fewer rows than pillars. Count the blocks by rows instead. How long is a row?',
    'Turn the picture so that rows become pillars. The lengths of the rows follow a straight beam again, but `a` and `m` have changed their roles. Then `a` is larger than `m`, and whole multiples can be cut off once more.',
  ],
  asks: {
    views: { site: { type: 'grid', label: 'the pillars, with their places on top' } },
    *steps() {
      const heights = heightsOf(6, 4, 7, 2), draw = (from, to) => pillars(heights, (i) => (i < from ? 'pair' : i <= to ? 'now' : undefined))
      yield { say: 'There are six pillars, and the beam is at (7i + 2) / 4 metres. At the place 0 that is half a metre, so no block fits.', vars: { n: 6, m: 4, a: 7, b: 2 }, site: draw(0, 0) }
      yield { say: 'At the place 1 it is 9/4, which is 2.25 metres. Two blocks fit.', site: draw(1, 1) }
      yield { say: 'At the place 2 the beam is at 4 metres exactly. Four blocks touch it, and that is fine.', site: draw(2, 2) }
      yield { say: 'Then 5.75 metres for five blocks, and 7.5 metres for seven. Parts of a block do not count.', site: draw(3, 4) }
      yield { say: 'With nine blocks in the last one there are 27. Return the text 27.', vars: { answer: '27' }, site: pillars(heights, () => 'good') }
    },
  },
  hidden: [
    { name: 'One pillar, on the ground', in: { n: 1, m: 5, a: -3, b: 0 }, breaks: 'Returning an empty text or "-0" for no blocks at all. The beam falls, but there is no second pillar.' },
    { name: 'Whole metres only', in: { n: 4, m: 1, a: 2, b: -5 }, breaks: 'Turning the picture although nothing is left. By 1 every remainder is 0, and the heights are -5, -3, -1 and 1.' },
    { name: 'All of it below the ground', in: { n: 4, m: 3, a: -1, b: -1 }, breaks: 'Rounding towards 0. At -1/3 of a metre one block has to go, not none.', catches: ['Rounds towards the ground'] },
    { name: 'From above to below', in: { n: 7, m: 5, a: -4, b: 9 }, breaks: 'Remainders below 0. In most languages -4 by 5 leaves -4, and the beam would fall again after the cut.', catches: ['Rounds towards the ground'] },
    { name: 'Touching everywhere', in: { n: 5, m: 2, a: 4, b: 6 }, breaks: 'Leaving out the block that just touches the beam. Here that happens at every pillar.', catches: ['Leaves out blocks that touch the beam'] },
    { name: 'A flat beam in the ground', in: { n: 4, m: 3, a: 0, b: -7 }, breaks: 'Dividing by a rise of 0 after the picture was turned, or digging two blocks at each place, not three.', catches: ['Rounds towards the ground'] },
    { name: 'The last pillar is not the end', in: { n: 3, m: 10, a: 7, b: 6 }, breaks: 'Counting the rows at the last pillar. The turned picture needs the height one place further on.', catches: ['Takes the height at the last pillar'] },
    { name: 'Rounded only once', in: { n: 8, m: 9, a: 5, b: 3 }, breaks: 'Adding up the exact heights and rounding the sum. Each pillar loses a part of its own.', catches: ['Rounds the whole sum once'] },
    { name: 'As many blocks as possible', size: MOST, make: (r, n) => ({ n, m: 1, a: MOST, b: MOST }), want: ({ n }) => String(BigInt(n) * BigInt(n - 1) / 2n * BigInt(MOST) + BigInt(n) * BigInt(MOST)), breaks: 'An answer in 64 bits. This one has 36 digits.', catches: ['pillar-by-pillar', 'Counts in plain numbers'] },
    { name: 'The deepest pit', size: MOST, make: (r, n) => ({ n, m: 1, a: -MOST, b: -MOST }), want: ({ n }) => String(-(BigInt(n) * BigInt(n - 1) / 2n * BigInt(MOST) + BigInt(n) * BigInt(MOST))), breaks: 'Writing a large negative number as text, digit by digit.', catches: ['pillar-by-pillar', 'Counts in plain numbers'] },
    { name: 'A trillion pillars, few rests', size: MOST, make: (r, n) => ({ n, m: 200003, a: r.int(-MOST, MOST), b: r.int(-MOST, MOST) }), breaks: 'Going from pillar to pillar. After 200,003 places the rests repeat, but the heights do not.', catches: ['pillar-by-pillar', 'Counts in plain numbers'] },
    { name: 'Turned as often as possible', size: MOST, make: (r, n) => ({ n, m: 956722026041, a: 591286729879, b: 365435296162 }), breaks: 'A loop over the rests. These numbers of Fibonacci need more turns than any others of this size.', catches: ['pillar-by-pillar', 'whole-rounds', 'Keeps the old start after turning'] },
    { name: 'Just below one block for each place', size: MOST, make: (r, n) => ({ n, m: MOST, a: MOST - 1, b: MOST - 1 }), breaks: 'The product a · n in 64 bits. It has 24 digits here.', catches: ['pillar-by-pillar', 'whole-rounds', 'Counts in plain numbers'] },
    { name: 'A long falling beam', size: MOST, make: (r, n) => ({ n, m: r.int(MOST / 2, MOST), a: -r.int(1, MOST), b: r.int(0, MOST) }), breaks: 'Everything at once: large numbers, a fall, and rests that do not repeat in time.', catches: ['pillar-by-pillar', 'whole-rounds', 'Rounds towards the ground'] },
  ],
  random: (r, size) => (size ? { n: size, m: r.int(MOST / 2, MOST), a: r.int(-MOST, MOST), b: r.int(-MOST, MOST) } : { n: r.int(1, 7), m: r.int(1, 7), a: r.int(-6, 9), b: r.int(-9, 9) }),
  worst: (n) => ({ n, m: 956722026041, a: 591286729879, b: 365435296162 }),

  approaches: [
    {
      id: 'pillar-by-pillar',
      name: 'Build one pillar after the other',
      time: 'O(n)', space: 'O(1)',
      cost: 'One division for each pillar. A trillion of them take about an hour in C++ and a day in Python.',
      idea: [
        'Go to every place, work out how high the beam is there, and round down to whole blocks. Add that up.',
        'Rounding down means towards the smaller number, also below the ground. Most languages round towards 0 when they divide whole numbers, so negative heights need a little care.',
      ],
      right: 'The largest whole number that is not above `(a · i + b) / m` is the number of blocks that fit, and below the ground it is minus the number that has to be dug out. The sum over all places is what is asked for.',
      use: 'For up to some million pillars, and to check the quick way on small numbers.',
      views: { site: { type: 'grid', label: 'the pillars, with their places on top' } },
      *steps({ n, m, a, b }) {
        const heights = heightsOf(n, m, a, b)
        let total = 0
        yield { at: 'begin', say: `There are ${n} ${n === 1 ? 'pillar' : 'pillars'} to build, and the beam is at ${line(m, a, b)}.`, vars: { n, m, a, b, total }, site: pillars(heights, () => undefined) }
        for (const [i, height] of heights.entries()) {
          total += height
          yield { at: ['height', 'add'], say: `Place ${i}: ${t(a * i + b)} / ${m}${Number.isInteger((a * i + b) / m) ? ' is' : ', rounded down, is'} ${t(height)}. ${height < 0 ? `Dig out ${-height}, that makes ${t(total)}.` : `Together ${t(total)}.`}`, vars: { i, height, total }, site: pillars(heights, (x) => (x === i ? 'now' : x < i ? 'pair' : undefined)) }
        }
        yield { at: 'end', say: `All pillars stand. Return ${t(total)} as text.`, vars: { total }, site: pillars(heights, () => 'good') }
        return `${total}`
      },
      code: {
        python: `
def blocks_below(n, m, a, b):
    total = 0                                #@ begin
    for i in range(n):
        height = (a * i + b) // m            #@ height
        total += height                      #@ add
    return str(total)                        #@ end
`,
        js: `
function roundDown(x, m) {
  const rest = (x % m + m) % m;
  return (x - rest) / m;
}

function blocksBelow(n, m, a, b) {
  let total = 0n;                            //@ begin
  for (let i = 0; i < n; i++) {
    const height = roundDown(BigInt(a) * BigInt(i) + BigInt(b), BigInt(m));   //@ height
    total += height;                         //@ add
  }
  return String(total);                      //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static BigInteger roundDown(BigInteger x, BigInteger m) {
    return x.subtract(x.mod(m)).divide(m);
  }

  static String blocksBelow(long n, long m, long a, long b) {
    BigInteger total = BigInteger.ZERO;      //@ begin
    for (long i = 0; i < n; i++) {
      BigInteger beam = BigInteger.valueOf(a).multiply(BigInteger.valueOf(i))   //@ height
          .add(BigInteger.valueOf(b));       //@ height
      BigInteger height = roundDown(beam, BigInteger.valueOf(m));   //@ height
      total = total.add(height);             //@ add
    }
    return total.toString();                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

__int128 roundDown(__int128 x, __int128 m) {
  return x >= 0 ? x / m : -((-x + m - 1) / m);
}

string asText(__int128 x) {
  if (x == 0) return "0";
  string digits;
  for (__int128 y = x < 0 ? -x : x; y > 0; y /= 10) digits += char('0' + (int) (y % 10));
  if (x < 0) digits += '-';
  reverse(digits.begin(), digits.end());
  return digits;
}

string blocksBelow(long long n, long long m, long long a, long long b) {
  __int128 total = 0;                        //@ begin
  for (long long i = 0; i < n; i++) {
    __int128 height = roundDown((__int128) a * i + b, m);   //@ height
    total += height;                         //@ add
  }
  return asText(total);                      //@ end
}
`,
      },
    },
    {
      id: 'whole-rounds',
      name: 'Build m pillars, then repeat them higher up',
      time: 'O(m)', space: 'O(1)',
      cost: 'At most m pillars are built, however many there are. That is fine for a small m. For m near a trillion nothing is won.',
      growth: false,
      idea: [
        'After `m` places the beam has risen by `a · m / m`, which is exactly `a` metres. So the next `m` pillars are the same ones, each `a` blocks higher. That goes on and on.',
        'Build the first `m` pillars and add them up. For the whole rounds take this sum as often as there are rounds, and add the extra blocks: 0, 1, 2 … times `a` for each pillar. The few pillars behind the last whole round are a part of the first round, raised once more.',
      ],
      right: 'The height at the place `i + m` is `(a · i + b) / m + a`. As `a` is whole, rounding down gives the same as before plus `a`. So with `r` whole rounds the pillar `i` comes up `r` times, raised by 0, `a`, up to `(r - 1) · a`, and these add up to `a · r · (r - 1) / 2`. Nothing else is used.',
      use: 'When m is small, up to a million or so, and when something else repeats with the remainders, where the quick way does not fit.',
      views: { site: { type: 'grid', label: 'the pillars, with their places on top' } },
      *steps({ n, m, a, b }) {
        const heights = heightsOf(n, m, a, b), rounds = Math.floor(n / m), last = n % m, built = Math.min(n, m)
        let first = 0, part = 0
        yield { at: 'rounds', say: rounds ? `${n} pillars are ${rounds} ${rounds === 1 ? 'round' : 'rounds'} of ${m}, and ${last} more. From round to round the beam rises by exactly ${t(a)}.` : `${n} pillars are not even one round of ${m}. So all of them have to be built.`, vars: { n, m, a, b, rounds, last }, site: pillars(heights, () => undefined) }
        for (let i = 0; i < built; i++) {
          first += heights[i]
          if (i < last) part += heights[i]
          yield { at: ['height', 'first', ...(i < last ? ['part'] : [])], say: `Place ${i} gets ${t(heights[i])}. ${i < last && rounds ? 'It is also needed behind the last whole round, so it counts for both sums.' : rounds ? `The first round has ${t(first)} so far.` : `That makes ${t(part)}.`}`, vars: { i, first, part }, site: pillars(heights, (x) => (x === i ? 'now' : x < i ? 'pair' : undefined)) }
        }
        const whole = rounds * first, extra = (m * a * rounds * (rounds - 1)) / 2, behind = part + last * rounds * a, total = whole + extra + behind
        if (rounds) yield { at: 'whole', say: `${rounds === 1 ? 'The whole round has' : `${rounds} whole rounds have`} ${rounds} · ${t(first)}${rounds > 1 ? ` blocks, and ${t(extra)} more because they are raised` : ` = ${t(whole)} blocks`}.`, vars: { rounds, first, total: whole + extra }, site: pillars(heights, (x) => (x < rounds * m ? 'kept' : undefined)) }
        else yield { at: 'whole', say: 'There is no whole round, so this part is 0.', vars: { rounds, first, total: 0 }, site: pillars(heights) }
        yield { at: ['behind', 'end'], say: last ? `The last ${last} ${last === 1 ? 'pillar' : 'pillars'}: ${t(part)}${rounds ? ` as at the beginning, and ${last} · ${t(rounds * a)} from rising` : ''}. Return ${t(total)}.` : `No pillar is left behind the whole rounds. Return ${t(total)}.`, vars: { part, total }, site: pillars(heights, (x) => (x < rounds * m ? 'kept' : 'now')) }
        return `${total}`
      },
      code: {
        python: `
def blocks_below(n, m, a, b):
    rounds, last = n // m, n % m             #@ rounds
    first = part = 0                         #@ rounds
    for i in range(min(n, m)):
        height = (a * i + b) // m            #@ height
        first += height                      #@ first
        if i < last:
            part += height                   #@ part
    total = rounds * first + m * a * (rounds * (rounds - 1) // 2)   #@ whole
    total += part + last * rounds * a        #@ behind
    return str(total)                        #@ end
`,
        js: `
function roundDown(x, m) {
  const rest = (x % m + m) % m;
  return (x - rest) / m;
}

function blocksBelow(n, m, a, b) {
  const rounds = BigInt(Math.floor(n / m)), last = n % m;   //@ rounds
  const size = BigInt(m), rise = BigInt(a);  //@ rounds
  let first = 0n, part = 0n, beam = BigInt(b);   //@ rounds
  for (let i = 0; i < Math.min(n, m); i++) {
    const height = roundDown(beam, size);    //@ height
    first += height;                         //@ first
    if (i < last) part += height;            //@ part
    beam += rise;
  }
  let total = rounds * first + size * rise * (rounds * (rounds - 1n) / 2n);   //@ whole
  total += part + BigInt(last) * rounds * rise;   //@ behind
  return String(total);                      //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static BigInteger big(long x) {
    return BigInteger.valueOf(x);
  }

  static BigInteger roundDown(BigInteger x, BigInteger m) {
    return x.subtract(x.mod(m)).divide(m);
  }

  static String blocksBelow(long n, long m, long a, long b) {
    long rounds = n / m, last = n % m;       //@ rounds
    BigInteger first = BigInteger.ZERO, part = BigInteger.ZERO;   //@ rounds
    for (long i = 0; i < Math.min(n, m); i++) {
      BigInteger height = roundDown(big(a).multiply(big(i)).add(big(b)), big(m));   //@ height
      first = first.add(height);             //@ first
      if (i < last) part = part.add(height); //@ part
    }
    BigInteger pairs = big(rounds).multiply(big(rounds - 1)).divide(big(2));   //@ whole
    BigInteger total = big(rounds).multiply(first)   //@ whole
        .add(big(m).multiply(big(a)).multiply(pairs));   //@ whole
    total = total.add(part).add(big(last).multiply(big(rounds)).multiply(big(a)));   //@ behind
    return total.toString();                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

__int128 roundDown(__int128 x, __int128 m) {
  return x >= 0 ? x / m : -((-x + m - 1) / m);
}

string asText(__int128 x) {
  if (x == 0) return "0";
  string digits;
  for (__int128 y = x < 0 ? -x : x; y > 0; y /= 10) digits += char('0' + (int) (y % 10));
  if (x < 0) digits += '-';
  reverse(digits.begin(), digits.end());
  return digits;
}

string blocksBelow(long long n, long long m, long long a, long long b) {
  __int128 rounds = n / m, last = n % m;     //@ rounds
  __int128 first = 0, part = 0;              //@ rounds
  for (long long i = 0; i < min(n, m); i++) {
    __int128 height = roundDown((__int128) a * i + b, m);   //@ height
    first += height;                         //@ first
    if (i < last) part += height;            //@ part
  }
  __int128 total = rounds * first + rounds * (rounds - 1) / 2 * m * a;   //@ whole
  total += part + last * rounds * a;         //@ behind
  return asText(total);                      //@ end
}
`,
      },
    },
    {
      id: 'cut-and-turn',
      name: 'Cut off what is even, then turn the picture',
      time: 'O(log m)', space: 'O(1)',
      cost: 'After every two turns the numbers are at most half as large. For a trillion that makes fewer than 60 rounds, with a handful of products each.',
      growth: false,
      idea: [
        'Take the whole multiples of `m` out of `a` and `b`. They stand for blocks in an even pattern: every pillar has the same number more than the one before. Their sum is one product. What remains is a beam that starts below one metre and rises by less than one metre per place.',
        'Under such a flat beam there are fewer rows than pillars. So count by rows: turn the picture, and the rows become pillars, the top row first. Their heights follow a straight beam again, with `a` and `m` in each other\'s places.',
        'Now `a` is larger than `m`, so there is something to cut off again. Go on until the beam does not reach one metre any more.',
      ],
      right: [
        'Let the beam be at `top / m` one place behind the last pillar, and let `r` be this height rounded down. Then there are `r` rows at most. In the row `y` a block stands at each place `i` with `a · i + b ≥ y · m`. These are the last ones, and there are `(a · n + b - y · m) / a` of them, rounded down.',
        'Call the rows `y = r - j`, from the top one on. Then the number is `(m · j + top - r · m) / a`, and `top - r · m` is the remainder of `top` by `m`. So the same question is asked for `r` pillars, divided by `a`, with the rise `m` and this remainder as the start. The pair `(m, a)` changes as in the method for the largest common divisor, so it ends as quickly.',
      ],
      use: 'Wherever whole parts along a straight line are added up: points in a triangle, hits of a remainder in a range, steps of a drawn line on a screen.',
      views: { site: { type: 'grid', label: 'the blocks that are still to be counted' } },
      *steps(input) {
        let { n, m, a, b } = input, total = 0
        yield { at: 'begin', say: `The beam is at ${line(m, a, b)}. Instead of building the pillars, look for blocks in an even pattern.`, vars: { n, m, a, b, total }, site: pillars(heightsOf(n, m, a, b)) }
        for (;;) {
          const more = down(a, m), base = down(b, m), cut = (more * n * (n - 1)) / 2 + base * n, before = heightsOf(n, m, a, b)
          total += cut
          a = rest(a, m)
          b = rest(b, m)
          const words = n === 1 ? `The only pillar has ${t(base)} whole ${Math.abs(base) === 1 ? 'block' : 'blocks'}` : more && base ? `Each pillar has ${t(more)} more than the one before, and all begin with ${t(base)}` : more ? `Each pillar has ${t(more)} more than the one before` : `Every pillar has ${t(base)}`
          yield { at: ['slope', 'base', 'rest'], say: more || base ? `Cut off what is even. ${words}. That is ${t(cut)} together. Left is ${line(m, a, b)}.` : 'The beam starts below one metre and rises by less than one. Nothing even can be cut off.', vars: { n, m, a, b, total }, site: pillars(before, (i, y) => (y <= more * i + base ? 'now' : 'pair')) }
          const top = a * n + b
          if (top < m) {
            yield { at: ['top', 'end'], say: `One place behind the end the beam is at ${top} / ${m}. That is below one metre, so no block is left. Return ${t(total)}.`, vars: { top, total }, site: pillars(heightsOf(n, m, a, b)) }
            return `${total}`
          }
          const left = heightsOf(n, m, a, b), rows = Math.floor(top / m)
          yield { at: 'top', say: `One place behind the end the beam is at ${top} / ${m}, so the blocks of the ${n === 1 ? 'pillar' : `${n} pillars`} lie in ${rows} ${rows === 1 ? 'row' : 'rows'} at most.`, vars: { top, total }, site: pillars(left) }
          ;[n, m, a, b] = [rows, a, m, top % m]
          yield { at: 'turn', say: `Turn the picture: rows become pillars, the top row first. ${n === 1 ? `Its height is ${heightsOf(n, m, a, b)[0]}` : `The heights are ${list(heightsOf(n, m, a, b))}`}, below the beam ${line(m, a, b)}.`, vars: { n, m, a, b }, site: pillars(heightsOf(n, m, a, b)) }
        }
      },
      code: {
        python: `
def blocks_below(n, m, a, b):
    total = 0                                #@ begin
    while True:
        total += a // m * (n * (n - 1) // 2) #@ slope
        total += b // m * n                  #@ base
        a, b = a % m, b % m                  #@ rest
        top = a * n + b                      #@ top
        if top < m:
            return str(total)                #@ end
        n, m, a, b = top // m, a, m, top % m #@ turn
`,
        js: `
function blocksBelow(pillars, parts, rise, start) {
  let n = BigInt(pillars), m = BigInt(parts), a = BigInt(rise), b = BigInt(start);   //@ begin
  let total = 0n;                            //@ begin
  while (true) {
    const restA = (a % m + m) % m, restB = (b % m + m) % m;   //@ rest
    total += (a - restA) / m * (n * (n - 1n) / 2n);   //@ slope
    total += (b - restB) / m * n;            //@ base
    const top = restA * n + restB;           //@ top
    if (top < m) return String(total);       //@ end
    [n, m, a, b] = [top / m, restA, m, top % m];   //@ turn
  }
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static BigInteger big(long x) {
    return BigInteger.valueOf(x);
  }

  static String blocksBelow(long n, long m, long a, long b) {
    BigInteger total = BigInteger.ZERO;      //@ begin
    while (true) {
      BigInteger pairs = big(n).multiply(big(n - 1)).divide(big(2));   //@ slope
      total = total.add(big(Math.floorDiv(a, m)).multiply(pairs));   //@ slope
      total = total.add(big(Math.floorDiv(b, m)).multiply(big(n)));   //@ base
      a = Math.floorMod(a, m);               //@ rest
      b = Math.floorMod(b, m);               //@ rest
      BigInteger top = big(a).multiply(big(n)).add(big(b));   //@ top
      if (top.compareTo(big(m)) < 0) return total.toString();   //@ end
      n = top.divide(big(m)).longValue();    //@ turn
      b = top.mod(big(m)).longValue();       //@ turn
      long old = m;                          //@ turn
      m = a;                                 //@ turn
      a = old;                               //@ turn
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

long long roundDown(long long x, long long m) {
  return x >= 0 ? x / m : -((-x + m - 1) / m);
}

string asText(__int128 x) {
  if (x == 0) return "0";
  string digits;
  for (__int128 y = x < 0 ? -x : x; y > 0; y /= 10) digits += char('0' + (int) (y % 10));
  if (x < 0) digits += '-';
  reverse(digits.begin(), digits.end());
  return digits;
}

string blocksBelow(long long n, long long m, long long a, long long b) {
  __int128 total = 0;                        //@ begin
  while (true) {
    total += (__int128) n * (n - 1) / 2 * roundDown(a, m);   //@ slope
    total += (__int128) n * roundDown(b, m); //@ base
    a -= roundDown(a, m) * m;                //@ rest
    b -= roundDown(b, m) * m;                //@ rest
    __int128 top = (__int128) a * n + b;     //@ top
    if (top < m) return asText(total);       //@ end
    n = top / m;                             //@ turn
    b = top % m;                             //@ turn
    swap(m, a);                              //@ turn
  }
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Rounds towards the ground', js: `
function blocksBelow(n, m, a, b) {
  const whole = (x, y) => BigInt(x) / BigInt(y);
  let total = 0n;
  let [count, parts, rise, start] = [n, m, a, b].map(BigInt);
  while (true) {
    total += whole(rise, parts) * (count * (count - 1n) / 2n) + whole(start, parts) * count;
    rise %= parts;
    start %= parts;
    const top = rise * count + start;
    if (top < parts) return String(total);
    [count, parts, rise, start] = [top / parts, rise, parts, top % parts];
  }
}
` },
    { name: 'Takes the height at the last pillar', js: quick({ top: 'a * (n - 1n) + b' }) },
    { name: 'Keeps the old start after turning', js: quick({ next: 'b' }) },
    { name: 'Rounds the whole sum once', js: `
function blocksBelow(n, m, a, b) {
  const all = BigInt(a) * (BigInt(n) * BigInt(n - 1) / 2n) + BigInt(b) * BigInt(n), parts = BigInt(m);
  const rest = (all % parts + parts) % parts;
  return String((all - rest) / parts);
}
` },
    { name: 'Leaves out blocks that touch the beam', js: quick({ begin: ' - 1n' }) },
    { name: 'Counts in plain numbers', js: quick({ number: 'Number', half: 'n * (n - 1) / 2', end: 'total.toLocaleString("en-US", { useGrouping: false })' }) },
  ],
  mistakes: [
    { title: 'Rounding towards 0', text: 'In Java, C++ and JavaScript a division of whole numbers drops the part behind the point, so -2.5 becomes -2. Here it has to be -3. The remainder needs the same care: it must not be negative.', wrong: 'Rounds towards the ground', shows: { n: 2, m: 2, a: -5, b: 0 } },
    { title: 'Measuring at the last pillar', text: 'The rows are counted from the place `n`, one behind the last pillar. Who measures at `n - 1` gets the wrong start for the turned picture, and the rows come out too short.', wrong: 'Takes the height at the last pillar', shows: { n: 4, m: 5, a: 3, b: 3 } },
    { title: 'Forgetting the new start', text: 'After turning, the beam does not start where it did before. Its start is what is left of the height behind the last pillar when the full rows are taken away.', wrong: 'Keeps the old start after turning', shows: { n: 4, m: 5, a: 2, b: 2 } },
    { title: 'Rounding at the end', text: 'The exact heights are easy to add up, but every pillar loses its own part of a block. One rounding at the end forgets nearly all of these losses.', wrong: 'Rounds the whole sum once', shows: { n: 3, m: 2, a: 1, b: 1 } },
    { title: 'Running over', text: '`a · n` can reach 10 to the power of 24, and the answer half of 10 to the power of 36. Both are far beyond 64 bits, also when `a` has already been made smaller than `m`.' },
  ],
  questions: [
    { q: 'What has this to do with the largest common divisor?', a: 'The pair m and a goes through exactly the same numbers. One becomes the remainder of the other, then they change places. That is why the numbers shrink so fast, and why two neighbours in the row of Fibonacci are the slowest case.' },
    { q: 'How do I count the points with whole coordinates in a triangle?', a: 'Put the slanting side as the beam and each column of points as a pillar. For a polygon one adds and subtracts such sums for each side, or uses Pick\'s rule when all corners are whole points.' },
    { q: 'How many i up to n have a · i by m in a given range?', a: 'The whole part of (a · i + m − low) / m jumps one place earlier than that of (a · i) / m whenever the remainder is at least low. So the difference of two of these sums counts the hits, without looking at a single i.' },
    { q: 'Can I add up the squares of the heights in the same way?', a: 'Yes, and also i times the height. Cutting and turning work as before, but the three sums depend on each other, so all of them are carried along in each round.' },
  ],
  related: ['common-divisor-as-a-sum', 'remainder-of-sums-and-products', 'the-k-th-fraction-between-zero-and-one'],
}
