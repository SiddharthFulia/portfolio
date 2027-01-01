const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The real numbers of the row, small enough here to be exact
const row = (n) => { const list = [0, 1]; while (list.length <= n + 1) list.push(list.at(-1) + list.at(-2)); return list }
const base2 = (n) => n.toString(2).split('').map(Number)
const rest = (x, m) => (x < m ? `${x}` : `${x}, rest ${x % m}`)

export default {
  rank: 389,
  title: 'Fibonacci number with a huge index',
  known: ['Fibonacci numbers', 'matrix exponentiation', 'fast doubling'],
  also: ['n-th fibonacci number modulo m', 'fibonacci in log n', 'fibonacci matrix power', 'last digits of a fibonacci number'],
  level: 'medium',
  sections: ['dp-advanced', 'number-theory'],
  tags: ['maths', 'matrix', 'divide and conquer', 'remainders'],
  topics: ['divide-conquer'],
  about: 'Every number is the sum of the two before it. What stands at place one quadrillion, if only the rest of a division is asked for?',

  task: [
    'A machine writes a row of numbers. It begins with 0 and 1, and every further number is the sum of the two before it: 0, 1, 1, 2, 3, 5, 8, 13 and so on. The places are counted from 0, so 8 stands at place 6.',
    'The numbers soon get too long for the display. So the machine shows only the rest that is left when the number is divided by `m`. With `m` = 100 these are the last two digits. You get a place `n` and the number `m`. Return what the display shows at place `n`.',
  ],
  call: {
    name: 'displayAt',
    takes: {
      n: { type: 'long', label: 'Place in the row', min: 0, max: 1000000000000000, most: 30 },
      m: { type: 'int', label: 'Divided by', min: 1, max: 50000000, most: 1000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { n: 13, m: 100 }, out: 33, why: 'The number at place 13 is 89 + 144 = 233. Divided by 100 it leaves 33.' },
    { in: { n: 10, m: 1000 }, out: 55, why: '55 is smaller than 1,000, so it is shown as it is.' },
    { in: { n: 6, m: 4 }, out: 0, why: '8 stands at place 6, and 8 can be divided by 4 without a rest.' },
    { in: { n: 0, m: 7 }, out: 0, why: 'The row begins with 0 at place 0.' },
  ],
  limits: [
    { is: 'n from 0 to 1,000,000,000,000,000', so: 'Going from place to place would take weeks. You need jumps that get longer and longer.' },
    { is: 'm from 1 to 50,000,000', so: 'The sum of two products of rests stays below 9 quadrillion. That is exact with 64 bits and even with the numbers of JavaScript.' },
  ],
  hints: [
    'To go on from any place you need only two numbers, the one there and the one after it. What does one step do with this pair?',
    'If you know how to go 4 places on from any pair, how do you go 8 places on?',
    '13 is 8 + 4 + 1. So three jumps are enough instead of 13 steps. How many jumps does a quadrillion need?',
  ],
  asks: {
    views: { line: { type: 'grid', label: 'the row, with the places above the numbers' } },
    *steps({ n, m }) {
      const all = row(n), W = 7
      const lines = (many) => range(0, 2).flatMap((r) => [range(r * W, r * W + W), range(r * W, r * W + W).map((i) => (i < many ? all[i] : ''))])
      const spot = (i) => [2 * Math.floor(i / W) + 1, i % W]
      const draw = (say, many, tone) => ({ say, vars: { n, m }, line: { rows: lines(many), left: ['place', 'number', 'place', 'number'], tone } })
      yield draw('The row begins with 0 at place 0 and 1 at place 1.', 2, { now: [spot(0), spot(1)] })
      yield draw('Every further number is the sum of the two before it. 0 + 1 is 1, then 1 + 1 is 2.', 4, { pair: [spot(1), spot(2)], now: [spot(3)] })
      yield draw('So it goes on up to place 13. 89 + 144 is 233.', 14, { pair: [spot(11), spot(12)], now: [spot(13)] })
      yield draw('Asked for is only the rest after a division by 100. 233 is 2 · 100 + 33, so return 33.', 14, { good: [spot(13)] })
    },
  },
  cases: [
    { name: 'Place 1', in: { n: 1, m: 10 } },
    { name: 'Everything leaves the rest 0', in: { n: 1, m: 1 } },
    { name: 'Place 2', in: { n: 2, m: 10 } },
    { name: 'The largest m', in: { n: 40, m: 50000000 } },
    { name: 'The number has 19 digits', in: { n: 90, m: 1000 } },
    { name: 'A power of two as place', in: { n: 1024, m: 9973 } },
    { name: 'All binary digits are 1', in: { n: 65535, m: 49999991 } },
    { name: 'Odd or even', in: { n: 1000000, m: 2 } },
  ],
  large: [3000000, 1000000000000000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(0, 30), m: n ? r.int(40000000, 50000000) : r.int(2, r.pick([12, 100, 1000])) }),
  worst: (n) => ({ n, m: 49999991 }),

  approaches: [
    {
      id: 'place-by-place',
      name: 'Go from place to place',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one division for each place. For a million that is a moment, for a quadrillion it takes weeks.',
      idea: [
        'Two numbers are all you need to go on, the one at your place and the one after it. Call them `a` and `b`. One step to the right makes `b` the new `a`, and `a + b` the new `b`.',
        'After each addition keep only the rest of the division by `m`. Otherwise the numbers get too long: at place 1,000 they have over 200 digits.',
      ],
      right: 'The pair is right at the beginning, and every step does what the row says. Taking the rest early is allowed: whole multiples of `m` stay multiples of `m` when something is added, and at the end they leave no rest anyway.',
      use: 'For places up to some millions, or when all numbers on the way are wanted too.',
      views: { way: { type: 'intervals', label: 'steps from place 0 to n' }, pair: { type: 'grid', label: 'the two numbers that are kept' } },
      *steps({ n, m }) {
        let a = 0, b = 1
        const draw = (at, say, i, tone, as = 'now') => ({ at, say, vars: { m }, way: { bars: n ? range(0, n).map((k) => [k, k + 1, '']) : [[0, 0, '']], row: range(0, Math.max(1, n)).map(() => 0), at: { place: i }, tone }, pair: { rows: [[a, b]], top: ['a', 'b'], left: [`place ${i}`], tone: { [as]: as === 'good' ? [[0, 0]] : [[0, 0], [0, 1]] } } })
        yield draw('begin', `Wanted is the number at place ${n}. Begin at place 0, where a is 0 and the number after it, b, is 1.`, 0, {})
        for (let i = 1; i <= n; i++) {
          const sum = a + b, old = a
          a = b; b = sum % m
          yield draw('step', `One place on: the new a is ${a}, the new b is ${old} + ${a} = ${rest(sum, m)}.`, i, { kept: range(0, i - 1), now: [i - 1] })
        }
        yield draw('end', `Place ${n} is reached${n > 1 ? ` after ${n} small steps` : ''}. The answer is ${a % m}.`, n, { good: range(0, n) }, 'good')
        return a % m
      },
      code: {
        python: `
def display_at(n, m):
    a, b = 0, 1                              #@ begin
    for _ in range(n):
        a, b = b, (a + b) % m                #@ step
    return a % m                             #@ end
`,
        js: `
function displayAt(n, m) {
  let a = 0, b = 1;                          //@ begin
  for (let i = 0; i < n; i++) {
    const sum = (a + b) % m;
    a = b;                                   //@ step
    b = sum;                                 //@ step
  }
  return a % m;                              //@ end
}
`,
        java: `
class Solution {
  static int displayAt(long n, int m) {
    int a = 0, b = 1;                        //@ begin
    for (long i = 0; i < n; i++) {
      int sum = (a + b) % m;
      a = b;                                 //@ step
      b = sum;                               //@ step
    }
    return a % m;                            //@ end
  }
}
`,
        cpp: `
int displayAt(long long n, int m) {
  int a = 0, b = 1;                          //@ begin
  for (long long i = 0; i < n; i++) {
    int sum = (a + b) % m;
    a = b;                                   //@ step
    b = sum;                                 //@ step
  }
  return a % m;                              //@ end
}
`,
      },
    },
    {
      id: 'jumps-that-double',
      name: 'Jumps of 1, 2, 4, 8 places',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The jump doubles in every round, so a quadrillion needs only 50 rounds. Each round costs at most twelve multiplications.',
      idea: [
        'One step takes a certain share of `a` and of `b` for each new number: the new `a` is 0 · a + 1 · b, the new `b` is 1 · a + 1 · b. These four shares fit into a small table. Longer jumps have such a table too, just with other shares.',
        'Doing a jump twice gives a jump of double length, and its table comes from multiplying the table by itself. Now write `n` as a sum of 1, 2, 4, 8 and so on. For 13 that is 1 + 4 + 8. So make the jumps of 1, 4 and 8 places, and only double the table for the 2.',
      ],
      right: [
        'Say a jump makes `p · a + q · b` the new `a` and `r · a + s · b` the new `b`. If you put these two in for `a` and `b` again and sort by shares, the new `a` has the share `p · p + q · r` of the old `a`. That is exactly what multiplying two tables means.',
        'A jump can be made from any pair, because its shares do not depend on the place. So the order of the jumps does not matter, and their lengths add up to `n`.',
      ],
      use: 'For every row in which the next number is made of fixed shares of the last few ones. With three numbers the table has three rows.',
      views: { way: { type: 'intervals', label: 'jumps from place 0 to n' }, jump: { type: 'grid', label: 'the table of the jump: shares of a and b' }, pair: { type: 'grid', label: 'the pair at this place' } },
      *steps({ n, m }) {
        let a = 0, b = 1, place = 0, size = 1, left = n, T = [[0, 1], [1, 1]]
        const done = [], cells = [[0, 0], [0, 1], [1, 0], [1, 1]]
        const draw = (at, say, next, tone, marks) => ({
          at, say, vars: { left, m },
          way: { bars: [...done, ...(next ? [next] : [])].length ? [...done, ...(next ? [next] : [])] : [[0, 0, '']], at: { place }, tone },
          jump: { rows: T, top: ['of a', 'of b'], left: ['new a', 'new b'], tone: marks.jump ? { [marks.jump]: cells } : {} },
          pair: { rows: [[a, b]], top: ['a', 'b'], left: [`place ${place}`], tone: marks.pair ? { [marks.pair]: marks.pair === 'good' ? [[0, 0]] : [[0, 0], [0, 1]] } : {} },
        })
        const bar = () => [place, place + size, String(size)]
        yield draw('begin', `Wanted is place ${n}. The table makes one step: the new a is b, and the new b is a + b.`, n ? bar() : null, n ? { pair: [0] } : {}, { jump: 'now' })
        while (left > 0) {
          if (left % 2) {
            const [x, y] = [T[0][0] * a + T[0][1] * b, T[1][0] * a + T[1][1] * b], words = `The new a is ${T[0][0]} · ${a} + ${T[0][1]} · ${b} = ${rest(x, m)}.`, now = bar()
            a = x % m; b = y % m; place += size; done.push(now)
            yield draw('jump', `Jump ${size} place${size > 1 ? 's' : ''} on. ${words} b goes the same way.`, null, { kept: range(0, done.length - 1), now: [done.length - 1] }, { jump: 'pair', pair: 'now' })
          } else yield draw('skip', `${left} is even, so a jump of ${size} is not needed here. Only make it longer.`, bar(), { kept: range(0, done.length), gone: [done.length] }, {})
          left = Math.floor(left / 2)
          if (!left) break
          const [[p, q], [r, s]] = T
          T = [[(p * p + q * r) % m, (p * q + q * s) % m], [(r * p + s * r) % m, (r * q + s * s) % m]]
          size *= 2
          yield draw('double', `Do the jump of ${size / 2} twice: the table times itself, top left ${p} · ${p} + ${q} · ${r}. It now goes ${size} places on, from any pair.`, bar(), { kept: range(0, done.length), pair: [done.length] }, { jump: 'now' })
        }
        yield draw('end', `Place ${n} is reached${done.length > 1 ? ` with ${done.length} jumps` : ''}. The answer is ${a % m}.`, null, done.length ? { good: range(0, done.length) } : {}, { pair: 'good' })
        return a % m
      },
      code: {
        python: `
def twice(jump, m):
    (p, q), (r, s) = jump
    return ((p * p + q * r) % m, (p * q + q * s) % m), \\
           ((r * p + s * r) % m, (r * q + s * s) % m)

def display_at(n, m):
    a, b = 0, 1
    jump = ((0, 1), (1, 1))                  #@ begin
    while n > 0:
        if n % 2 == 1:                       #@ skip
            (p, q), (r, s) = jump
            a, b = (p * a + q * b) % m, (r * a + s * b) % m   #@ jump
        jump = twice(jump, m)                #@ double
        n //= 2
    return a                                 #@ end
`,
        js: `
function twice([[p, q], [r, s]], m) {
  return [
    [(p * p + q * r) % m, (p * q + q * s) % m],
    [(r * p + s * r) % m, (r * q + s * s) % m],
  ];
}

function displayAt(n, m) {
  let a = 0, b = 1, jump = [[0, 1], [1, 1]]; //@ begin
  while (n > 0) {
    if (n % 2 === 1) {                       //@ skip
      const [[p, q], [r, s]] = jump;
      [a, b] = [(p * a + q * b) % m, (r * a + s * b) % m];   //@ jump
    }
    jump = twice(jump, m);                   //@ double
    n = Math.floor(n / 2);
  }
  return a;                                  //@ end
}
`,
        java: `
class Solution {
  static long[] twice(long[] jump, int m) {
    long p = jump[0], q = jump[1], r = jump[2], s = jump[3];
    return new long[] {
      (p * p + q * r) % m, (p * q + q * s) % m,
      (r * p + s * r) % m, (r * q + s * s) % m,
    };
  }

  static int displayAt(long n, int m) {
    long a = 0, b = 1;
    long[] jump = {0, 1, 1, 1};              //@ begin
    while (n > 0) {
      if (n % 2 == 1) {                      //@ skip
        long nextA = (jump[0] * a + jump[1] * b) % m;   //@ jump
        b = (jump[2] * a + jump[3] * b) % m; //@ jump
        a = nextA;
      }
      jump = twice(jump, m);                 //@ double
      n /= 2;
    }
    return (int) a;                          //@ end
  }
}
`,
        cpp: `
#include <array>
using namespace std;

array<long long, 4> twice(array<long long, 4> jump, long long m) {
  auto [p, q, r, s] = jump;
  return {(p * p + q * r) % m, (p * q + q * s) % m,
          (r * p + s * r) % m, (r * q + s * s) % m};
}

int displayAt(long long n, int m) {
  long long a = 0, b = 1;
  array<long long, 4> jump = {0, 1, 1, 1};   //@ begin
  while (n > 0) {
    if (n % 2 == 1) {                        //@ skip
      long long nextA = (jump[0] * a + jump[1] * b) % m;   //@ jump
      b = (jump[2] * a + jump[3] * b) % m;   //@ jump
      a = nextA;
    }
    jump = twice(jump, m);                   //@ double
    n /= 2;
  }
  return a;                                  //@ end
}
`,
      },
    },
    {
      id: 'double-the-place',
      name: 'Double the place itself',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each binary digit of n, so 50 for a quadrillion. Each needs three multiplications and no table.',
      idea: [
        'If you stand at place `k` and know `a` and `b` there, you can jump straight to place `2 · k`. The new `a` is `a · (2 · b - a)`, and the new `b` is `a · a + b · b`. From there one ordinary step leads to the odd place after it.',
        'So write `n` in base two and read it from the left. Begin at place 0. For each digit double the place, and if the digit is 1, go one step on. For 13, which is 1101, the places are 1, 3, 6 and 13.',
      ],
      right: [
        'A row that begins with the pair 1, 0 instead of 0, 1 goes on with 1, 1, 2, 3: the same numbers, one place later. So `k` places after any pair `a`, `b` stands `a` times the number at place `k - 1` plus `b` times the number at place `k`.',
        'Now begin with the pair at place `k` itself. Then the number at place `k` is `a`, and the one before it is `b - a`. So at place `2 · k` stands `a · (b - a) + b · a`, and that is `a · (2 · b - a)`. One place further it is `a · a + b · b` in the same way.',
      ],
      use: 'For the Fibonacci numbers, as the shortest and quickest way. For other rows of this kind take the table, because these two formulas do not hold there.',
      views: { way: { type: 'intervals', label: 'one line for each binary digit of n' }, digits: { type: 'row', label: 'n in base two', index: false }, pair: { type: 'grid', label: 'the pair at this place' } },
      *steps({ n, m }) {
        const digits = base2(n)
        let a = 0, b = 1, k = 0
        const bars = [], lines = []
        const draw = (at, say, i, tone, as = 'now') => ({ at, say, vars: { m }, way: { bars: bars.length ? [...bars] : [[0, 0, '']], row: bars.length ? [...lines] : [0], tone }, digits: { cells: digits, tone: { kept: range(0, i), ...(i >= 0 && i < digits.length && { now: [i] }) } }, pair: { rows: [[a, b]], top: ['a', 'b'], left: [`place ${k}`], tone: { [as]: as === 'good' ? [[0, 0]] : [[0, 0], [0, 1]] } } })
        yield draw('begin', `Wanted is place ${n}, in base two ${digits.join('')}. Begin at place 0 with a = 0 and b = 1, and read the digits from the left.`, -1, {})
        for (const [i, digit] of digits.entries()) {
          const x = a * (2 * b - a + m), y = a * a + b * b, old = [a, b], first = bars.length
          // 2 · b - a can fall below 0 when b is a rest already
          const low = 2 * b - a < 0
          a = x % m; b = y % m
          // The two halves lie side by side, so a name is only written where it has room inside its bar
          const name = (270 * k) / n > 8 * String(k).length + 10 ? String(k) : ''
          if (k) { bars.push([0, k, name], [k, 2 * k, name]); lines.push(i, i) }
          k *= 2
          yield draw('double', k ? `Double the place: ${k / 2} becomes ${k}. a = ${old[0]} · (2 · ${old[1]} - ${old[0]}${low ? ` + ${m}` : ''}) = ${rest(low ? x : x - old[0] * m, m)}. b = ${old[0]} · ${old[0]} + ${old[1]} · ${old[1]} = ${rest(y, m)}.` : `Double the place: 0 stays 0, and the pair is still ${a} and ${b}.`, i, { kept: range(0, first), now: range(first, bars.length) })
          if (digit) {
            const sum = a + b, was = a
            a = b; b = sum % m
            bars.push([k, k + 1, '']); lines.push(i); k++
            yield draw('one', `The digit is 1, so go one step on to place ${k}. The new a is ${a}, the new b is ${was} + ${a} = ${rest(sum, m)}.`, i, { kept: range(0, first), pair: range(first, bars.length - 1), now: [bars.length - 1] })
          }
        }
        yield draw('end', `All digits are read, and place ${n} is reached. The answer is ${a % m}.`, digits.length, { good: bars.map((_, i) => i).filter((i) => lines[i] === lines.at(-1)), kept: bars.map((_, i) => i).filter((i) => lines[i] !== lines.at(-1)) }, 'good')
        return a % m
      },
      code: {
        python: `
def display_at(n, m):
    a, b = 0, 1                              #@ begin
    for digit in bin(n)[2:]:
        a, b = a * (2 * b - a) % m, (a * a + b * b) % m   #@ double
        if digit == '1':
            a, b = b, (a + b) % m            #@ one
    return a                                 #@ end
`,
        js: `
function displayAt(n, m) {
  let a = 0, b = 1;                          //@ begin
  for (const digit of n.toString(2)) {
    [a, b] = [(a * (2 * b - a + m)) % m, (a * a + b * b) % m];   //@ double
    if (digit === '1') {
      [a, b] = [b, (a + b) % m];             //@ one
    }
  }
  return a;                                  //@ end
}
`,
        java: `
class Solution {
  static int displayAt(long n, int m) {
    long a = 0, b = 1;                       //@ begin
    for (char digit : Long.toBinaryString(n).toCharArray()) {
      long twiceA = a * (2 * b - a + m) % m; //@ double
      long twiceB = (a * a + b * b) % m;     //@ double
      a = digit == '1' ? twiceB : twiceA;    //@ one
      b = digit == '1' ? (twiceA + twiceB) % m : twiceB;   //@ one
    }
    return (int) a;                          //@ end
  }
}
`,
        cpp: `
int displayAt(long long n, int m) {
  long long a = 0, b = 1;                    //@ begin
  for (int i = 62; i >= 0; i--) {
    long long twiceA = a * (2 * b - a + m) % m;   //@ double
    long long twiceB = (a * a + b * b) % m;  //@ double
    bool one = (n >> i) & 1;
    a = one ? twiceB : twiceA;               //@ one
    b = one ? (twiceA + twiceB) % m : twiceB;   //@ one
  }
  return a;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins the row with 1 and 1',
      js: `
function displayAt(n, m) {
  let a = 1, b = 1;
  for (let i = 0; i < Math.min(n, 5000000); i++) [a, b] = [b, (a + b) % m];
  return a % m;
}
`,
    },
    {
      name: 'Takes the rest only at the end',
      js: `
function displayAt(n, m) {
  let a = 0, b = 1;
  for (let i = 0; i < Math.min(n, 1400); i++) [a, b] = [b, a + b];
  return a % m;
}
`,
    },
    {
      name: 'Takes the rest of the place as well',
      js: `
function displayAt(n, m) {
  let a = 0, b = 1;
  for (let i = 0; i < n % m; i++) [a, b] = [b, (a + b) % m];
  return a % m;
}
`,
    },
    {
      name: 'Forgets that m can be 1',
      js: `
function displayAt(n, m) {
  let a = 0, b = 1;
  for (let i = 0; i < Math.min(n, 5000000); i++) [a, b] = [b, (a + b) % m];
  return a;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the places from 1', text: 'Here the 0 has place 0 and the first 1 has place 1. If the row begins with 1 and 1, every answer is the one of the next place. Check it with `n` = 0, which must give 0.', wrong: 'Begins the row with 1 and 1', shows: { n: 0, m: 7 } },
    { title: 'Taking the rest only at the end', text: 'From place 79 on the numbers are longer than JavaScript can hold exactly, and from place 93 on they do not fit into 64 bits. Then the last digits are wrong. Take the rest after every sum.', },
    { title: 'Making the place smaller with m', text: 'The rest may be taken of the numbers, but not of the place. Place 6 with `m` = 4 is not the same as place 2. The display does repeat after a while, but usually not after `m` places.', wrong: 'Takes the rest of the place as well', shows: { n: 6, m: 4 } },
    { title: 'A rest below 0', text: 'When `b` is a rest already, `2 · b - a` can be negative. In JavaScript, Java and C++ the rest of a negative number is negative too. Add `m` before you multiply. Python does it right by itself.' },
    { title: 'Products with 32 bits', text: 'Two rests below 50,000,000 have a product of up to 2.5 quadrillion. In Java and C++ `a` and `b` have to be 64-bit numbers, even if `m` and the answer fit into an `int`.' },
  ],
  questions: [
    { q: 'Does the display repeat one day?', a: 'Yes. There are only `m · m` different pairs, so some pair comes back, and then everything repeats. With `m` = 100 that happens after 300 places, with `m` = 10 after 60.' },
    { q: 'Is there no formula with a root?', a: 'There is one, with the golden ratio 1.618. But it needs numbers with a decimal point, and they are rounded. From about place 70 on the last digits are wrong, and here only the last digits count.' },
    { q: 'What if every number is the sum of the three before it?', a: 'Then you keep three numbers, and the table has three rows and three columns. One row says how the new number is made, the others only move the numbers on. The doubling stays the same.' },
    { q: 'Where else does this doubling help?', a: 'Wherever the same step is done very often and two steps together are again such a step. Powers are made that way, and so is the number of ways with exactly `n` roads between two towns.' },
  ],
  related: ['power-by-halving', 'ways-to-climb-the-stairs', 'greatest-common-divisor'],
}
