const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const put = (n) => (n < 0 ? `(${n})` : `${n}`)
const often = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
// 30 · 5 - 21 · 7
const sum = (a, x, b, y) => `${a} · ${put(x)} ${y < 0 ? '-' : '+'} ${b} · ${Math.abs(y)}`
const TOP = ['grams', 'x', 'y']

export default {
  rank: 391,
  title: 'The common divisor as a sum',
  known: ['extended Euclidean algorithm', "Bézout's identity"],
  also: ['extended gcd', 'egcd', 'ax + by = gcd(a, b)', 'linear diophantine equation'],
  level: 'medium',
  tags: ['maths', 'remainders', 'recursion'],
  topics: [],
  about: 'Write the greatest common divisor of a and b as a · x + b · y, with whole numbers that may be below 0.',

  task: [
    'A shop has a balance with two pans and only two kinds of weights: those of `a` grams and those of `b` grams, as many as anybody wants. Flour lies on the left pan. Weights may be put on the right pan, but also on the left one, next to the flour. The smallest amount of flour that can be weighed in this way is the greatest common divisor `g` of `a` and `b`.',
    'Which weights does it take? Return `[x, y]` with `a · x + b · y = g`. A number above 0 stands for weights on the right pan, one below 0 for weights next to the flour. There are many right answers, and each of them counts as long as both numbers have at most 15 digits.',
  ],
  call: {
    name: 'weightsFor',
    takes: {
      a: { type: 'long', label: 'First kind, grams', min: 1, max: 1000000000000000, most: 99 },
      b: { type: 'long', label: 'Second kind, grams', min: 1, max: 1000000000000000, most: 99 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { a: 30, b: 21 }, out: [-2, 3], why: '3 divides both, and 3 · 21 - 2 · 30 is 63 - 60 = 3. Another right answer is [5, -7], because 150 - 147 is 3 too.' },
    { in: { a: 15, b: 40 }, out: [3, -1], why: 'Three weights of 15 on the right make 45. One of 40 next to the flour leaves 5 for the flour.' },
    { in: { a: 7, b: 28 }, out: [1, 0], why: '7 divides 28, so one weight of 7 grams is enough.' },
    { in: { a: 13, b: 8 }, out: [-3, 5], why: '5 · 8 is 40 and 3 · 13 is 39. The two have no common divisor above 1.' },
  ],
  limits: [
    { is: 'a and b from 1 to 1,000,000,000,000,000', so: 'Putting on weights one by one can take two quadrillion moves. Euclid’s remainders need about 30 rounds for most pairs, and never more than 72.' },
    { is: 'At most 15 digits for x and y', so: 'Every sensible way stays far inside: there is always an answer with x not above b and y not above a.', met: ({ a, b }) => a > 1e14 && b > 1e14 },
  ],
  hints: [
    'With weights of 30 and 21 you can weigh 30 - 21 = 9 grams. Which smaller amounts can you build from 21 and 9?',
    'Euclid’s algorithm goes from 30 and 21 to 9, and then to 3. Each new number is an old one minus a multiple of another old one.',
    'If you know the weights for two amounts, how do you get those for the first amount minus twice the second?',
  ],
  // Many answers are right, so the sum itself is checked.
  same: (got, want, { a, b }) => got.length === 2 && got.every((n) => Number.isSafeInteger(n) && Math.abs(n) < 1e15 + 1) && BigInt(a) * BigInt(got[0]) + BigInt(b) * BigInt(got[1]) === BigInt(gcd(a, b)),
  asks: {
    views: { pans: { type: 'grid', label: 'what lies on the two pans, in grams' } },
    *steps() {
      const draw = (say, x, y, left, right, tone) => ({ say, vars: { x, y }, pans: { rows: [left, right], left: ['left', 'right'], tone } })
      yield draw('There are weights of 30 and of 21 grams. The largest number that divides both is 3, so 3 grams of flour are to be weighed.', 0, 0, ['3', '', ''], ['', '', ''], { now: [[0, 0]] })
      yield draw('Three weights of 21 on the right pan are 63 grams. With 3 grams of flour on the left that is far from level.', 0, 3, ['3', '', ''], [21, 21, 21], { now: [[0, 0]], pair: [[1, 0], [1, 1], [1, 2]] })
      yield draw('Two weights of 30 next to the flour make 63 on the left as well. Now the pans are level.', -2, 3, ['3', 30, 30], [21, 21, 21], { now: [[0, 0]], pair: [[0, 1], [0, 2], [1, 0], [1, 1], [1, 2]] })
      yield draw('One weight of 30 against one of 21 is level as well, but with 9 grams of flour. That is not the smallest amount, so it does not count.', 1, -1, ['9', 21, ''], [30, '', ''], { bad: [[0, 0]], pair: [[0, 1], [1, 0]] })
      yield draw('The answer is [-2, 3]: two weights of 30 next to the flour and three of 21 opposite. 30 · (-2) + 21 · 3 is 3.', -2, 3, ['3', 30, 30], [21, 21, 21], { good: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]] })
    },
  },
  cases: [
    { name: 'Only weights of 1 gram', in: { a: 1, b: 1 } },
    { name: 'Two equal weights', in: { a: 36, b: 36 } },
    { name: 'One gram and a heavy weight', in: { a: 90, b: 1 } },
    { name: 'The second divides the first', in: { a: 96, b: 24 } },
    { name: 'Neighbouring numbers, smaller first', in: { a: 55, b: 56 } },
    { name: 'A large common divisor', in: { a: 84, b: 60 } },
    { name: 'Neighbours in the Fibonacci row', in: { a: 17711, b: 28657 } },
    { name: 'The heaviest weights', in: { a: 1000000000000000, b: 1000000000000000 } },
    { name: 'Heavy, and close together', in: { a: 1000000000000000, b: 999999999999999 } },
  ],
  large: [1000, 1000000000000, 1000000000000000],
  random(r, n) {
    const shared = n ? r.int(1, 30) : r.pick([1, 1, 2, 3, 5, 7]), most = Math.floor((n || 99) / shared)
    return { a: shared * r.int(n ? Math.floor(most / 2) : 1, most), b: shared * r.int(n ? Math.floor(most / 2) : 1, most) }
  },
  // Two odd numbers with a gap of 2 need about as many weights as they have grams.
  worst: (n) => ({ a: n - 1 + (n % 2), b: n - 3 + (n % 2) }),

  approaches: [
    {
      id: 'one-weight-after-the-other',
      name: 'Put on one weight after the other',
      time: 'O(a + b)', space: 'O(1)',
      cost: 'On the way to the goal no amount comes twice, and there are at most a + b of them. The divisor itself is found quickly before.',
      idea: [
        'Find `g` with Euclid’s algorithm first. Then begin with an empty balance and look at the difference of the pans, the weights on the right minus the weights on the left.',
        'As long as the difference is too small, put a weight of `a` on the right. If it is too large, put one of `b` on the left. Stop when it is exactly `g`.',
      ],
      right: 'Adding `a` and taking away `b` differ by `a + b`. So on a ring with `a + b` places both are the same move, `a` places on. Such a walk visits every multiple of `g` on the ring before it comes back to the start, and `g` is one of them. The difference never leaves the stretch from `g - b` to `g + a`, so on this stretch each place stands for one amount only.',
      use: 'For small numbers, or to see with your own eyes that there is always an answer.',
      views: { scale: { type: 'line', label: 'difference of the pans, in grams' } },
      *steps({ a, b }) {
        const g = gcd(a, b), seen = [0]
        let amount = 0, x = 0, y = 0
        const draw = (look = 'now') => ({ vars: { g, amount, x, y }, scale: { from: g - b, to: g + a, points: [...new Set([...seen, amount])], at: { goal: g }, tone: { [look]: [amount] } } })
        yield { at: 'goal', say: `The greatest common divisor of ${a} and ${b} is ${g}. The pans are empty, so the difference is 0.`, ...draw() }
        while (amount !== g) {
          const old = amount
          if (amount < g) { amount += a; x++ } else { amount -= b; y-- }
          seen.push(old)
          yield { at: old < g ? 'right' : 'left', say: old < g ? `${old} is too little. Put a weight of ${a} on the right, that makes ${amount}.` : `${old} is too much. Put a weight of ${b} next to the flour, that leaves ${amount}.`, ...draw() }
        }
        yield { at: 'end', say: `The difference is ${g}. It took ${x} ${x === 1 ? 'weight' : 'weights'} of ${a} on the right${y ? ` and ${-y} of ${b} on the left: ${sum(a, x, b, y)} = ${g}` : ''}.`, ...draw('good') }
        return [x, y]
      },
      code: {
        python: `
from math import gcd

def weights_for(a, b):
    g = gcd(a, b)                      #@ goal
    amount = x = y = 0                 #@ goal
    while amount != g:
        if amount < g:
            amount += a                #@ right
            x += 1                     #@ right
        else:
            amount -= b                #@ left
            y -= 1                     #@ left
    return [x, y]                      #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function weightsFor(a, b) {
  const g = gcd(a, b);                 //@ goal
  let amount = 0, x = 0, y = 0;        //@ goal
  while (amount !== g) {
    if (amount < g) {
      amount += a;                     //@ right
      x++;                             //@ right
    } else {
      amount -= b;                     //@ left
      y--;                             //@ left
    }
  }
  return [x, y];                       //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] weightsFor(long a, long b) {
    long g = gcd(a, b);                //@ goal
    long amount = 0, x = 0, y = 0;     //@ goal
    while (amount != g) {
      if (amount < g) {
        amount += a;                   //@ right
        x++;                           //@ right
      } else {
        amount -= b;                   //@ left
        y--;                           //@ left
      }
    }
    return new long[] {x, y};          //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> weightsFor(long long a, long long b) {
  long long g = gcd(a, b);             //@ goal
  long long amount = 0, x = 0, y = 0;  //@ goal
  while (amount != g) {
    if (amount < g) {
      amount += a;                     //@ right
      x++;                             //@ right
    } else {
      amount -= b;                     //@ left
      y--;                             //@ left
    }
  }
  return {x, y};                       //@ end
}
`,
      },
    },
    {
      id: 'the-smaller-pair-first',
      name: 'Solve the smaller pair first',
      time: 'O(log b)', space: 'O(log b)',
      cost: 'One call for each remainder in Euclid’s algorithm: about 30 for most large numbers, 73 at worst. All of them wait until the last one has its answer.',
      idea: [
        'The greatest common divisor of `a` and `b` is also that of `b` and the rest `a % b`. So ask for the weights of this smaller pair first. It goes on like that until the second number is 0, and then `[1, 0]` is the answer: one time the first number.',
        'On the way back replace the rest by what it is: `a` minus some times `b`. If the smaller pair needs `x` times `b` and `y` times the rest, then the larger pair needs `y` times `a` and `x - times · y` times `b`.',
      ],
      right: 'The answer for the smaller pair says `g = b · x + rest · y`. The rest is `a - times · b`, and putting that in gives `g = a · y + b · (x - times · y)`. Nothing else was done, so each answer on the way back is right if the one before was. The very first, `1 · g + 0 · 0`, is.',
      use: 'When you want to write it down from memory. It is five lines long, and the reason stands in them.',
      views: { calls: { type: 'grid', label: 'one line for each call, x and y on the way back' } },
      *steps({ a, b }) {
        const rows = [], top = ['a', 'b', 'times', 'x', 'y']
        const draw = (tone) => ({ calls: { rows, top, tone } })
        let p = a, q = b
        while (q) {
          const times = Math.floor(p / q)
          rows.push([p, q, times, '', ''])
          yield { at: 'down', say: times ? `${rows.length === 1 ? 'A smaller pair is easier to answer. ' : ''}${q} fits ${often(times)} into ${p}, and ${p % q || 'nothing'} is left. So first ask for the pair ${q} and ${p % q}.` : `${q} does not fit into ${p}. The next pair is ${q} and ${p}, the two in the other order.`, vars: { a: p, b: q, times }, ...draw({ now: [[rows.length - 1, 0], [rows.length - 1, 1]] }) }
          ;[p, q] = [q, p % q]
        }
        rows.push([p, 0, '', 1, 0])
        yield { at: 'base', say: `The second number is 0, so ${p} is the common divisor. It is 1 · ${p} + 0 · 0, and the answer for this pair is [1, 0].`, vars: { a: p, b: 0 }, ...draw({ now: [[rows.length - 1, 3], [rows.length - 1, 4]] }) }
        for (let i = rows.length - 2; i >= 0; i--) {
          const [big, small, times] = rows[i], [, , , x, y] = rows[i + 1]
          rows[i][3] = y
          rows[i][4] = x - times * y
          yield { at: 'up', say: `Back to ${big} and ${small}. The new x is the y from below, ${y}. The new y is ${x} - ${times} · ${put(y)} = ${rows[i][4]}. Check: ${sum(big, rows[i][3], small, rows[i][4])} = ${p}.`, vars: { a: big, b: small, times, 'new x': rows[i][3], 'new y': rows[i][4] }, ...draw({ pair: [[i + 1, 3], [i + 1, 4]], [i ? 'now' : 'good']: [[i, 3], [i, 4]] }) }
        }
        return [rows[0][3], rows[0][4]]
      },
      code: {
        python: `
def weights_for(a, b):
    if b == 0:
        return [1, 0]                  #@ base
    x, y = weights_for(b, a % b)       #@ down
    return [y, x - a // b * y]         #@ up
`,
        js: `
function weightsFor(a, b) {
  if (b === 0) return [1, 0];          //@ base
  const [x, y] = weightsFor(b, a % b); //@ down
  return [y, x - Math.floor(a / b) * y];   //@ up
}
`,
        java: `
class Solution {
  static long[] weightsFor(long a, long b) {
    if (b == 0) return new long[] {1, 0};    //@ base
    long[] smaller = weightsFor(b, a % b);   //@ down
    long x = smaller[0], y = smaller[1];
    return new long[] {y, x - a / b * y};    //@ up
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> weightsFor(long long a, long long b) {
  if (b == 0) return {1, 0};           //@ base
  vector<long long> smaller = weightsFor(b, a % b);   //@ down
  long long x = smaller[0], y = smaller[1];
  return {y, x - a / b * y};           //@ up
}
`,
      },
    },
    {
      id: 'carry-both-numbers-along',
      name: 'Carry both numbers through the remainders',
      time: 'O(log b)', space: 'O(1)',
      cost: 'One division, three multiplications and three subtractions in each round. After two rounds the remainder is less than half as large.',
      idea: [
        'Write a table with three columns: an amount and the numbers `x` and `y` that weigh it. The first two lines are known. `a` grams are one weight of the first kind, `b` grams are one of the second.',
        'Now make a new line from the last two: see how often the lower amount fits into the upper one, and take the lower line away that many times, in all three columns. The new amount is the remainder of Euclid’s algorithm, and next to it stands how to weigh it.',
        'When the amount gets 0, the line above it holds the greatest common divisor and its two numbers.',
      ],
      right: 'In the first two lines `a · x + b · y` is the amount. If that holds for two lines, it holds for the first minus a multiple of the second as well, since all columns are treated alike. So it holds for every line. The amounts are the remainders of Euclid’s algorithm, and the last one above 0 is the greatest common divisor.',
      use: 'The way to take in a program. No calls wait for each other, and you can read every line of the table as a true sentence.',
      views: { lines: { type: 'grid', label: 'amount = a · x + b · y in every line' } },
      *steps({ a, b }) {
        const rows = [[a, 1, 0], [b, 0, 1]], all = (i) => [[i, 0], [i, 1], [i, 2]]
        const draw = (tone) => ({ lines: { rows, top: TOP, tone } })
        yield { at: 'start', say: `Two lines are known: ${a} grams are one weight of ${a}, and ${b} grams are one weight of ${b}.`, vars: { g: a, rest: b }, ...draw({ now: [...all(0), ...all(1)] }) }
        while (rows.at(-1)[0]) {
          const [p, q] = rows.slice(-2), times = Math.floor(p[0] / q[0]), n = rows.length
          rows.push(p.map((v, i) => v - times * q[i]))
          const [rest, x, y] = rows[n]
          yield { at: 'next', say: times ? `${q[0]} fits ${often(times)} into ${p[0]}. Take ${times === 1 ? 'its line' : `${times} times its line`} away: ${rest} = ${sum(a, x, b, y)}.` : `${q[0]} does not fit into ${p[0]}, so the upper line comes again below it: ${rest} = ${sum(a, x, b, y)}.`, vars: { g: q[0], rest, times }, ...draw({ pair: [...all(n - 2), ...all(n - 1)], now: all(n) }) }
        }
        const i = rows.length - 2, [g, x, y] = rows[i]
        yield { at: 'end', say: `The last amount is 0, so ${g} in the line above is the greatest common divisor. Its numbers are ${x} and ${y}: ${sum(a, x, b, y)} = ${g}.`, vars: { g, x, y }, ...draw({ good: all(i), gone: all(i + 1) }) }
        return [x, y]
      },
      code: {
        python: `
def weights_for(a, b):
    g, x, y = a, 1, 0                  #@ start
    rest, next_x, next_y = b, 0, 1     #@ start
    while rest != 0:
        times = g // rest
        g, rest = rest, g - times * rest             #@ next
        x, next_x = next_x, x - times * next_x       #@ next
        y, next_y = next_y, y - times * next_y       #@ next
    return [x, y]                      #@ end
`,
        js: `
function weightsFor(a, b) {
  let g = a, x = 1, y = 0;             //@ start
  let rest = b, nextX = 0, nextY = 1;  //@ start
  while (rest !== 0) {
    const times = Math.floor(g / rest);
    [g, rest] = [rest, g - times * rest];            //@ next
    [x, nextX] = [nextX, x - times * nextX];         //@ next
    [y, nextY] = [nextY, y - times * nextY];         //@ next
  }
  return [x, y];                       //@ end
}
`,
        java: `
class Solution {
  static long[] weightsFor(long a, long b) {
    long[] line = {a, 1, 0}, below = {b, 0, 1};   //@ start
    while (below[0] != 0) {
      long times = line[0] / below[0];
      long[] rest = new long[3];
      for (int i = 0; i < 3; i++) {
        rest[i] = line[i] - times * below[i];     //@ next
      }
      line = below;                    //@ next
      below = rest;                    //@ next
    }
    return new long[] {line[1], line[2]};         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> weightsFor(long long a, long long b) {
  vector<long long> line = {a, 1, 0}, below = {b, 0, 1};   //@ start
  while (below[0] != 0) {
    long long times = line[0] / below[0];
    vector<long long> rest(3);
    for (int i = 0; i < 3; i++) {
      rest[i] = line[i] - times * below[i];       //@ next
    }
    line = below;                      //@ next
    below = rest;                      //@ next
  }
  return {line[1], line[2]};           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the first remainder',
      js: `
function weightsFor(a, b) {
  if (a < b) { const [y, x] = weightsFor(b, a); return [x, y]; }
  return a % b === 0 ? [0, 1] : [1, -Math.floor(a / b)];
}
`,
    },
    {
      name: 'Puts the larger number first and does not change back',
      js: `
function weightsFor(a, b) {
  const solve = (p, q) => {
    if (q === 0) return [1, 0];
    const [x, y] = solve(q, p % q);
    return [y, x - Math.floor(p / q) * y];
  };
  return solve(Math.max(a, b), Math.min(a, b));
}
`,
    },
    {
      name: 'Takes the lower line away only once for x and y',
      js: `
function weightsFor(a, b) {
  let g = a, rest = b, x = 1, nextX = 0, y = 0, nextY = 1;
  while (rest !== 0) {
    [g, rest] = [rest, g % rest];
    [x, nextX] = [nextX, x - nextX];
    [y, nextY] = [nextY, y - nextY];
  }
  return [x, y];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping too early', text: '30 - 21 is 9, and that is a small amount already. But 9 does not divide 30. Only when the next remainder is 0 has the smallest amount been found.', wrong: 'Stops at the first remainder', shows: { a: 30, b: 21 } },
    { title: 'Changing the order of a and b', text: 'There is no need to put the larger number first: if `a` is smaller, the first round swaps the two by itself. If you do swap them, swap `x` and `y` at the end as well.', wrong: 'Puts the larger number first and does not change back', shows: { a: 15, b: 40 } },
    { title: 'Forgetting how often it fits', text: 'The remainder of 21 by 9 is 21 minus **two** times 9. So `x` and `y` of the lower line have to be taken away twice as well. The operator `%` hides this number, so work it out as well.', wrong: 'Takes the lower line away only once for x and y', shows: { a: 30, b: 21 } },
    { title: 'Saving the second column', text: '`y` could be found at the end as `(g - a · x) / b`. For large numbers `a · x` has up to 30 digits, and in a 64-bit number it overflows. Carrying `y` along costs one more line and never leaves the range of `a` and `b`.' },
    { title: 'Overwriting a value too soon', text: 'Each new line needs the two old ones. If `x` is set first and then used for the next `x`, the column is wrong from there on. Assign both at once, or keep the old value in a variable of its own.' },

  ],
  questions: [
    { q: 'How do I get the other answers?', a: 'Put `b / g` more weights of the first kind on and take `a / g` of the second kind away. Both together weigh the same, so the balance stays level. From [-2, 3] for 30 and 21 this leads to [5, -7] and [12, -17].' },
    { q: 'Which amounts can be weighed at all?', a: 'All multiples of `g` and nothing else. For five times `g` take five times as many weights. Everything you put on the pans is a multiple of `g`, so the difference is one too.' },
    { q: 'What has this to do with an inverse?', a: 'If `g` is 1, then `a · x` is 1 plus a multiple of `b`. So `x` is the number that turns `a` into a rest of 1 when divided by `b`. That is how a division by `a` is done when only rests are known.' },
    { q: 'How large can x and y get?', a: 'With the remainders, `x` is never above `b` and `y` never above `a`, apart from the sign. For two numbers of 15 digits the answer has 15 digits at most.' },
    { q: 'Does it work for three kinds of weights?', a: 'Yes. Solve the first two, which gives their common divisor `g`. Then solve `g` and the third one, and multiply the first two numbers by what comes out for `g`.' },
  ],
  related: ['greatest-common-divisor'],
}
