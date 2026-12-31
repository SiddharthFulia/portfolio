const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const presses = (n) => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'press' : 'presses'}${n < 0 ? ' backwards' : ''}`
const isPrime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
// The places of the round table, in two lines when they do not fit into one. Tones name places.
function table(m, tones = {}) {
  const wide = m > 8 ? Math.ceil(m / 2) : m, rows = [range(0, wide), range(wide, m)].filter((r) => r.length)
  return { rows, tone: Object.fromEntries(Object.entries(tones).map(([look, places]) => [look, places.map((p) => [Math.floor(p / wide), p % wide])])) }
}

export default {
  rank: 390,
  title: 'An inverse for dividing with remainders',
  known: ['modular inverse', 'extended Euclidean algorithm', "Euler's theorem"],
  also: ['modular multiplicative inverse', 'inverse modulo m', 'a times x equals 1 modulo m', 'linear congruence'],
  level: 'medium',
  tags: ['remainders', 'maths', 'primes'],
  topics: [],
  about: 'Find the number x for which a · x leaves the remainder 1 when divided by m, or say that there is none.',

  task: [
    'A round display table in a shop window has `m` places, numbered from 0 to `m - 1`. Place 0 stands in front. One press on a button turns the table so that the place `a` further on comes to the front. After the last place it goes on with place 0.',
    'After how many presses does place 1 stand in front for the first time? Return this number, or -1 if it never happens. In numbers: the smallest `x` from 1 on for which `a · x` leaves the rest 1 when it is divided by `m`.',
  ],
  call: {
    name: 'pressesToOne',
    takes: {
      a: { type: 'long', label: 'Places per press, a', min: 1, max: 1000000000000, most: 99 },
      m: { type: 'long', label: 'Places of the table, m', min: 2, max: 1000000000000, most: 16 },
    },
    gives: 'long',
  },
  examples: [
    { in: { a: 11, m: 14 }, out: 9, why: '9 · 11 is 99, and that is seven full turns of 14 and 1 place more.' },
    { in: { a: 6, m: 9 }, out: -1, why: 'Places 6, 3 and 0 come to the front, and then the same ones again. Place 1 is never among them.' },
    { in: { a: 23, m: 7 }, out: 4, why: 'Three full turns and 2 places more are the same as 2 places. 4 · 2 is 8, one more than 7.' },
    { in: { a: 8, m: 9 }, out: 8, why: '8 places forwards are 1 place backwards. After 8 of those the table stands at 1.' },
  ],
  limits: [
    { is: 'm from 2 to 1,000,000,000,000', so: 'Place 1 may come only after nearly m presses. Trying them all would take hours.' },
    { is: 'a from 1 to 1,000,000,000,000', so: 'a can be larger than m. Full turns change nothing, so begin with the rest of a.' },
  ],
  hints: [
    'With `a` = 6 and `m` = 9 only places 0, 3 and 6 ever stand in front. What do 6 and 9 have in common, and why does that keep the 1 away?',
    'You know that 0 presses bring place 14, which is place 0, and that 1 press brings place 11. Which place comes when you go one full turn forwards and one press back?',
    'From two known places and their presses you get a third one by subtracting. Which algorithm subtracts the smaller number from the larger one until only the common divisor is left?',
  ],
  asks: {
    views: { places: { type: 'grid', label: 'places of the table, the coloured one in front' } },
    *steps({ a, m }) {
      const draw = (say, x, tones) => ({ say, vars: { a, m, presses: x }, places: table(m, tones) })
      yield draw('A table with 14 places, and place 0 in front. Each press turns it on by 11. After how many presses is place 1 in front?', 0, { now: [0] })
      yield draw('One press turns it on by 11 places. Now place 11 stands in front.', 1, { kept: [0], now: [11] })
      yield draw('The second press goes past the end: 22 places are one full turn of 14 and 8 more. Place 8 is in front.', 2, { kept: [0, 11], now: [8] })
      yield draw('After four presses it is place 2. That is close to place 1, but it does not count.', 4, { kept: [0, 11, 8, 5], bad: [2] })
      yield draw('After nine presses the table has moved 99 places, 7 full turns and 1 more. Place 1 is in front, so the answer is 9.', 9, { kept: [0, 11, 8, 5, 2, 13, 10, 7, 4], good: [1] })
    },
  },
  cases: [
    { name: 'Two places', in: { a: 1, m: 2 } },
    { name: 'One place per press', in: { a: 15, m: 14 } },
    { name: 'Only full turns', in: { a: 12, m: 6 } },
    { name: 'Neighbour of a multiple', in: { a: 5, m: 16 } },
    { name: 'A prime number of places', in: { a: 10, m: 13 } },
    { name: 'A square number of places', in: { a: 4, m: 25 } },
    { name: 'A common factor, both odd', in: { a: 21, m: 35 } },
    { name: 'Neighbours in the Fibonacci row', in: { a: 46368, m: 75025 } },
    { name: 'The largest table, only full turns', in: { a: 1000000000000, m: 1000000000000 } },
    { name: 'The largest table, a short way', in: { a: 666666666667, m: 1000000000000 } },
  ],
  large: [1000, 1000000, 1000000000000],
  random: (r, n) => (n ? { a: r.int(2, 99), m: r.int(Math.floor(n / 2), n) } : { a: r.int(1, 40), m: r.int(2, 16) }),
  // A prime number of places takes longest to split, and two places back per press need half of m presses.
  worst(n) {
    let m = n
    while (m > 2 && !isPrime(m)) m--
    return { a: Math.max(1, m - 2), m }
  },

  approaches: [
    {
      id: 'press-and-watch',
      name: 'Press the button and watch',
      time: 'O(m)', space: 'O(1)',
      cost: 'One addition for each press. There are m places, so after m presses at the latest something has come back.',
      idea: [
        'Turn the table press by press and look which place is in front. Add `a` to the number of the place, and when it goes past the end take away one full turn.',
        'If place 1 comes, the number of presses is the answer. If place 0 comes back first, everything begins anew, and place 1 will never come.',
      ],
      right: 'Every number of presses is tried in rising order, so the first hit is the smallest one. The next place depends only on the place before it. So once place 0 is back, the same places follow in the same order, and none of them was place 1.',
      use: 'For tables with up to some millions of places. It is also a good check for the quick ways.',
      views: { places: { type: 'grid', label: 'places, the coloured one in front' } },
      *steps({ a, m }) {
        const step = a % m, seen = [0]
        yield { at: 'start', say: a >= m ? `${a} places are full turns and ${step} more. So each press moves the table by ${step}, and place 0 is in front.` : `Each press moves the table by ${a} places. At the beginning place 0 is in front.`, vars: { step, place: 0, presses: 0 }, places: table(m, { now: [0] }) }
        let place = 0
        for (let x = 1; ; x++) {
          const old = place, sum = place + step
          place = sum % m
          const draw = (look) => ({ vars: { step, place, presses: x }, places: table(m, { kept: seen.filter((p) => p !== place), [look]: [place] }) })
          if (place === 1) {
            yield { at: ['press', 'found'], say: `Press ${x}: ${old} + ${step} = ${sum}${sum >= m ? `, less one turn is 1` : ''}. Place 1 is in front, for the first time after ${presses(x)}.`, ...draw('good') }
            return x
          }
          if (place === 0) {
            yield { at: ['press', 'never'], say: `Press ${x}: place 0 is back. From here on the same places come again, and place 1 was not among them.`, ...draw('bad') }
            return -1
          }
          yield { at: 'press', say: `Press ${x}: ${old} + ${step} = ${sum}${sum >= m ? `. That is past the end, so take away ${m}: place ${place}` : `, so place ${place}`}. Not the 1 yet.`, ...draw('now') }
          seen.push(place)
        }
      },
      code: {
        python: `
def presses_to_one(a, m):
    step = a % m                       #@ start
    place = presses = 0                #@ start
    while True:
        place = (place + step) % m     #@ press
        presses += 1                   #@ press
        if place == 1:
            return presses             #@ found
        if place == 0:
            return -1                  #@ never
`,
        js: `
function pressesToOne(a, m) {
  const step = a % m;                  //@ start
  let place = 0;                       //@ start
  for (let presses = 1; ; presses++) {
    place = (place + step) % m;        //@ press
    if (place === 1) return presses;   //@ found
    if (place === 0) return -1;        //@ never
  }
}
`,
        java: `
class Solution {
  static long pressesToOne(long a, long m) {
    long step = a % m, place = 0;      //@ start
    for (long presses = 1; ; presses++) {
      place = (place + step) % m;      //@ press
      if (place == 1) return presses;  //@ found
      if (place == 0) return -1;       //@ never
    }
  }
}
`,
        cpp: `
long long pressesToOne(long long a, long long m) {
  long long step = a % m, place = 0;   //@ start
  for (long long presses = 1; ; presses++) {
    place = (place + step) % m;        //@ press
    if (place == 1) return presses;    //@ found
    if (place == 0) return -1;         //@ never
  }
}
`,
      },
    },
    {
      id: 'a-power-of-a',
      name: 'Count the free places and take a power',
      time: 'O(√m)', space: 'O(1)',
      cost: 'Splitting m into primes tries divisors up to its root, a million for the largest table. The power itself needs only about 40 rounds.',
      idea: [
        'Call a place free if its number shares no factor with `m`. Of 14 places these are 1, 3, 5, 9, 11 and 13. Their number is found without a list: for each prime factor of `m` strike out its share, so half of the places for the 2 and then a seventh of the rest for the 7.',
        'If `a` is free and there are `f` free places, then `a` to the power of `f` always leaves the rest 1. So one factor less is what we look for: `a` to the power of `f - 1`, times `a`, leaves 1. The power is worked out by squaring.',
      ],
      right: [
        'Multiply every free place by `a`. The results are free again and all different, so they are the same places in another order. The product of all of them stays the same, although `f` factors `a` have come in. So these `f` factors together leave the rest 1.',
        'If `a` shares a factor with `m`, every place that comes to the front has this factor too, and 1 has none.',
      ],
      use: 'When `m` is prime. Then all places but 0 are free, nothing has to be split, and the answer is `a` to the power of `m - 2`.',
      views: { places: { type: 'grid', label: 'places, those with a common factor struck out' }, power: { type: 'grid', label: 'the power by squaring, as rests' } },
      *steps({ a, m }) {
        const shared = gcd(a, m)
        if (shared > 1) {
          yield { at: 'none', say: `${a} and ${m} share the factor ${shared}. All places that come to the front are multiples of ${shared}, so the 1 never comes.`, vars: { a, m, shared }, places: table(m, { bad: range(0, m).filter((p) => p % shared === 0) }), power: { rows: [['', '', '']], top: ['power', 'square', 'result'] } }
          return -1
        }
        const gone = new Set(), empty = { rows: [['', '', '']], top: ['power', 'square', 'result'] }
        let free = m, rest = m
        yield { at: 'begin', say: `${a} and ${m} have no common factor, so there is an answer. It is a power of ${a}. Which one? That depends on how many places share no factor with ${m}, so count them.`, vars: { free }, places: table(m), power: empty }
        for (let p = 2; rest > 1; p++) {
          if (rest % p) continue
          const now = range(0, m).filter((x) => x % p === 0 && !gone.has(x)), old = free, last = p * p > rest
          free -= free / p
          while (rest % p === 0) rest /= p
          now.forEach((x) => gone.add(x))
          yield { at: last ? 'last' : 'strike', say: `${p} is a prime factor of ${m}. One in ${p} of the ${old} places that are left can be divided by it. Strike them out, ${free} stay.`, vars: last ? { rest: p, free } : { p, free }, places: table(m, { gone: [...gone].filter((x) => !now.includes(x)), bad: now }) }
        }
        const free2 = range(0, m).filter((x) => !gone.has(x)), rows = []
        yield { at: 'power', say: `${free} factors of ${a % m} always leave the rest 1. So one factor times the other ${free - 1} is the 1 we need: the answer is ${a % m} to the power of ${free - 1}.`, vars: { free, exponent: free - 1 }, places: table(m, { gone: [...gone], kept: free2 }) }
        let result = 1, square = a % m
        for (let e = free - 1; e > 0; e = Math.floor(e / 2)) {
          const old = result
          if (e % 2) result = result * square % m
          rows.push([e, square, result])
          yield { at: 'power', say: `${e} is ${e % 2 ? `odd, so multiply the result by ${square}: ${old} · ${square} leaves ${result}` : `even, so the result ${result} stays`}.${e > 1 ? ` Then halve ${e} and square ${square}.` : ' This was the last factor.'}`, vars: { exponent: e, square, result }, power: { rows, top: ['power', 'square', 'result'], tone: { now: [[rows.length - 1, 2]] } } }
          square = square * square % m
        }
        yield { at: 'power', say: `The rest is ${result}. ${result} · ${a} is ${result * a}, and that is ${m} · ${(result * a - 1) / m} and 1 more.`, vars: { result }, places: table(m, { gone: [...gone], kept: free2.filter((x) => x !== result), good: [result] }), ...(rows.length ? { power: { rows, top: ['power', 'square', 'result'], tone: { good: [[rows.length - 1, 2]] } } } : {}) }
        return result
      },
      code: {
        python: `
from math import gcd

def presses_to_one(a, m):
    if gcd(a, m) != 1:
        return -1                      #@ none
    free, rest, p = m, m, 2            #@ begin
    while p * p <= rest:
        if rest % p == 0:
            free -= free // p          #@ strike
            while rest % p == 0:
                rest //= p             #@ strike
        p += 1
    if rest > 1:
        free -= free // rest           #@ last
    return pow(a, free - 1, m)         #@ power
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function pressesToOne(a, m) {
  if (gcd(a, m) !== 1) return -1;      //@ none
  let free = m, rest = m;              //@ begin
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p !== 0) continue;
    free -= free / p;                  //@ strike
    while (rest % p === 0) rest /= p;  //@ strike
  }
  if (rest > 1) free -= free / rest;   //@ last

  const big = BigInt(m);
  let result = 1n, square = BigInt(a) % big;
  for (let e = free - 1; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * square % big;   //@ power
    square = square * square % big;    //@ power
  }
  return Number(result);
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long pressesToOne(long a, long m) {
    if (gcd(a, m) != 1) return -1;     //@ none
    long free = m, rest = m;           //@ begin
    for (long p = 2; p * p <= rest; p++) {
      if (rest % p != 0) continue;
      free -= free / p;                //@ strike
      while (rest % p == 0) rest /= p; //@ strike
    }
    if (rest > 1) free -= free / rest; //@ last

    BigInteger exponent = BigInteger.valueOf(free - 1);
    return BigInteger.valueOf(a).modPow(exponent, BigInteger.valueOf(m)).longValue();   //@ power
  }
}
`,
        cpp: `
#include <numeric>
using namespace std;

long long pressesToOne(long long a, long long m) {
  if (gcd(a, m) != 1) return -1;       //@ none
  long long free = m, rest = m;        //@ begin
  for (long long p = 2; p * p <= rest; p++) {
    if (rest % p != 0) continue;
    free -= free / p;                  //@ strike
    while (rest % p == 0) rest /= p;   //@ strike
  }
  if (rest > 1) free -= free / rest;   //@ last

  __int128 result = 1, square = a % m;
  for (long long e = free - 1; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * square % m;   //@ power
    square = square * square % m;      //@ power
  }
  return (long long) result;
}
`,
      },
    },
    {
      id: 'remainders-with-presses',
      name: 'Take remainders and count the presses along',
      time: 'O(log m)', space: 'O(1)',
      cost: 'After two rounds the numbers are less than half as large. For a table with a trillion places that makes 56 rounds at the most.',
      idea: [
        'Keep two places and know for each how many presses bring it to the front. At the start these are place `m`, which is place 0 and needs 0 presses, and place `a`, which needs 1.',
        'If the smaller number fits three times into the larger one, take the larger one minus three times the smaller. That is a new, smaller place. Its presses are found in the same way: the presses of the one minus three times those of the other. A number below 0 means that the table is turned backwards.',
        'Go on with the smaller two. When place 1 appears, its presses are known. If they are below 0, go forwards by the missing part of `m` presses instead, because `m` presses change nothing.',
      ],
      right: 'The places are the remainders in Euclid’s algorithm, so they end at the greatest common divisor of `a` and `m`. If that is 1, place 1 is reached. If not, every place in reach is a multiple of it, and there is no answer. In each line the presses really lead to the place, since both columns are subtracted alike. The presses never get larger than `m`, so one `m` more is enough.',
      use: 'The usual way. It does not matter whether `m` is prime, and it tells by itself when there is no answer.',
      views: { lines: { type: 'grid', label: 'places, and the presses that lead there' }, places: { type: 'grid', label: 'the new place on the table' } },
      *steps({ a, m }) {
        const lines = [[m, 0], [a % m, 1]], top = ['place', 'presses']
        const draw = (tone, tones) => ({ lines: { rows: lines, top, tone }, places: table(m, tones) })
        yield { at: 'start', say: `0 presses bring place 0. Write it as ${m}, one full turn. 1 press brings place ${a % m}.`, vars: { last: m, place: a % m, presses: 1 }, ...draw({ now: [[1, 0], [1, 1]] }, { kept: [0], now: [a % m] }) }
        while (lines.at(-1)[0] > 1) {
          const [[big, far], [small, near]] = lines.slice(-2), times = Math.floor(big / small), n = lines.length
          lines.push([big - times * small, far - times * near])
          const [place, x] = lines[n]
          yield { at: 'next', say: `${small} fits ${times === 1 ? 'once' : times === 2 ? 'twice' : `${times} times`} into ${big}, and ${place} is left. Presses: ${far} - ${times} · ${near < 0 ? `(${near})` : near} = ${x}. So ${presses(x)} lead to place ${place}.`.replace(/(\b1 press\b[^.]*) lead to/, '$1 leads to'), vars: { last: small, place, presses: x }, ...draw({ pair: [[n - 2, 0], [n - 1, 0], [n - 2, 1], [n - 1, 1]], now: [[n, 0], [n, 1]] }, { kept: [small % m], [place ? 'now' : 'bad']: [place] }) }
        }
        const [place, x] = lines.at(-1), n = lines.length - 1
        if (place === 0) {
          yield { at: 'none', say: `Place 0 came before place 1. ${gcd(a, m) === m ? 'Every press is a number of full turns' : `The last place before it, ${lines[n - 1][0]}, divides both ${a} and ${m}`}, so there is no answer.`, vars: { place, presses: x }, ...draw({ bad: [[n, 0]] }, { bad: [0] }) }
          return -1
        }
        yield { at: 'end', say: x < 0 ? `Place 1 is reached with ${presses(x)}. ${m} presses lead back to the same place, so ${m} - ${-x} = ${m + x} forwards do it too.` : `Place 1 is reached with ${presses(x)}, and no smaller number does it.`, vars: { place, presses: x < 0 ? x + m : x }, ...draw({ good: [[n, 0], [n, 1]] }, { good: [1] }) }
        return x < 0 ? x + m : x
      },
      code: {
        python: `
def presses_to_one(a, m):
    last, place = m, a % m             #@ start
    before, presses = 0, 1             #@ start
    while place > 1:
        times = last // place          #@ next
        last, place = place, last - times * place              #@ next
        before, presses = presses, before - times * presses    #@ next
    if place == 0:
        return -1                      #@ none
    return presses % m                 #@ end
`,
        js: `
function pressesToOne(a, m) {
  let last = m, place = a % m;         //@ start
  let before = 0, presses = 1;         //@ start
  while (place > 1) {
    const times = Math.floor(last / place);                         //@ next
    [last, place] = [place, last - times * place];                  //@ next
    [before, presses] = [presses, before - times * presses];        //@ next
  }
  if (place === 0) return -1;          //@ none
  return presses < 0 ? presses + m : presses;   //@ end
}
`,
        java: `
class Solution {
  static long pressesToOne(long a, long m) {
    long last = m, place = a % m;      //@ start
    long before = 0, presses = 1;      //@ start
    while (place > 1) {
      long times = last / place;       //@ next
      long nextPlace = last - times * place;             //@ next
      long nextPresses = before - times * presses;       //@ next
      last = place;
      place = nextPlace;
      before = presses;
      presses = nextPresses;
    }
    if (place == 0) return -1;         //@ none
    return presses < 0 ? presses + m : presses;   //@ end
  }
}
`,
        cpp: `
long long pressesToOne(long long a, long long m) {
  long long last = m, place = a % m;   //@ start
  long long before = 0, presses = 1;   //@ start
  while (place > 1) {
    long long times = last / place;    //@ next
    long long nextPlace = last - times * place;          //@ next
    long long nextPresses = before - times * presses;    //@ next
    last = place;
    place = nextPlace;
    before = presses;
    presses = nextPresses;
  }
  if (place == 0) return -1;           //@ none
  return presses < 0 ? presses + m : presses;   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the power m - 2 although m is not prime',
      js: `
function pressesToOne(a, m) {
  const big = BigInt(m);
  let result = 1n, square = BigInt(a) % big;
  for (let e = BigInt(m) - 2n; e > 0n; e /= 2n) {
    if (e % 2n === 1n) result = result * square % big;
    square = square * square % big;
  }
  return Number(result) || -1;
}
`,
    },
    {
      name: 'Returns a number of presses below 0',
      js: `
function pressesToOne(a, m) {
  let last = m, place = a % m, before = 0, presses = 1;
  while (place > 1) {
    const times = Math.floor(last / place);
    [last, place] = [place, last - times * place];
    [before, presses] = [presses, before - times * presses];
  }
  return place === 0 ? -1 : presses;
}
`,
    },
    {
      name: 'Does not see that place 1 may never come',
      js: `
function pressesToOne(a, m) {
  let last = m, place = a % m, before = 0, presses = 1;
  while (place > 0) {
    const times = Math.floor(last / place);
    [last, place] = [place, last - times * place];
    [before, presses] = [presses, before - times * presses];
  }
  return before < 0 ? before + m : before;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the power m - 2 for every m', text: 'You can rely on this short formula only when `m` is prime, because then `m - 1` places are free. Of 14 places only 6 are free, so the right power is 5, not 12. 11 to the power of 12 leaves 1, and one press does not bring place 1.', wrong: 'Takes the power m - 2 although m is not prime', shows: { a: 11, m: 14 } },
    { title: 'Leaving the presses below 0', text: 'The remainders may well end with -5 presses. That is a right answer to `a · x`, but the table can only turn forwards. Add `m`, and -5 becomes 9 for a table of 14.', wrong: 'Returns a number of presses below 0', shows: { a: 11, m: 14 } },
    { title: 'Not asking whether there is an answer', text: 'If both numbers can be divided by 3, `a · x` and all turns can be too, and 1 cannot. The remainders then jump from 3 to 0. Whoever takes the last line without looking at the place returns a number that leads nowhere near 1.', wrong: 'Does not see that place 1 may never come', shows: { a: 6, m: 9 } },
    { title: 'Letting the squares overflow', text: 'With a power, two rests of up to twelve digits are multiplied. The product has 24 digits and fits into no 64-bit number. Take `BigInt`, `BigInteger` or `__int128` there. The way with remainders never needs a number above `m`.' },
    { title: 'Dividing the rests themselves', text: '3 / 11 is no whole number, and still 3 can be divided by 11 when only rests by 14 count: 3 · 9 is 27, the rest is 13, and 13 · 11 leaves 3 again. Rounding the quotient gives nothing of the kind.' },
  ],
  questions: [
    { q: 'What is such an inverse good for?', a: 'It replaces a division when only remainders are known. To divide by 11, multiply by 9 and take the rest by 14. That is needed for counting choices by their remainder, and in the RSA encryption, where the secret key is an inverse of the public one.' },
    { q: 'When is there no inverse?', a: 'Exactly when `a` and `m` share a factor above 1. For a prime `m` that happens only if `a` is a multiple of it. This is why large primes are popular for giving answers as a remainder.' },
    { q: 'Can there be two answers?', a: 'Not between 1 and `m - 1`. If `x` and `y` both led to place 1, their difference would lead to place 0. But as `a` and `m` share no factor, the first number of presses that does this is `m` itself.' },
    { q: 'Is there a function for it already?', a: 'Python has `pow(a, -1, m)` since version 3.8, and it raises an error if there is no answer. Java has `modInverse` for `BigInteger`. JavaScript and C++ have none.' },
    { q: 'How do I find the inverses of all numbers up to n?', a: 'For a prime `m` each one follows from a smaller one, so all together cost n steps. Or multiply all numbers, take a single inverse of the product, and get the others back from it one by one.' },
  ],
  related: ['greatest-common-divisor', 'power-by-halving'],
}
