const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`

// Two ropes as bars. Each is a list of [length, tone, name]; names that do not fit on a phone are left out.
function ropes(...lines) {
  const full = Math.max(...lines.map((parts) => parts.reduce((s, [length]) => s + length, 0)))
  const bars = [], row = [], tone = {}
  lines.forEach((parts, r) => {
    let from = 0
    for (const [length, look, name = String(length)] of parts) {
      if (!length) continue
      if (look) tone[look] = [...(tone[look] ?? []), bars.length]
      bars.push([from, from + length, (length / full) * 268 > name.length * 7.6 + 10 ? name : ''])
      row.push(r)
      from += length
    }
  })
  return { bars, row, tone }
}
// A rope cut into pieces of length d, and what is left of it
const cut = (rope, d, look, rest = 'bad') => {
  const n = Math.floor(rope / d), many = n > 12
  return [...(many ? [[n * d, look, `${n} times ${d}`]] : range(0, n).map(() => [d, look])), [rope % d, rest]]
}

export default {
  rank: 91,
  title: 'Greatest common divisor',
  known: ["Euclid's algorithm", "Stein's algorithm"],
  also: ['gcd', 'highest common factor', 'hcf of two numbers', 'reduce a fraction'],
  level: 'easy',
  sections: ['backtracking', 'number-theory'],
  tags: ['maths', 'remainders'],
  topics: [],
  about: 'Find the largest number that divides two numbers, by trying, by subtracting and by Euclid’s remainders.',

  task: [
    'Two ropes are `a` and `b` centimetres long. Both are to be cut into pieces so that all pieces of both ropes have the same length, a whole number of centimetres, and nothing is left over.',
    'Return the greatest length such a piece can have. In numbers: the largest whole number that divides `a` and also `b`. Pieces of 1 centimetre always work, so there is always an answer.',
  ],
  call: {
    name: 'longestPiece',
    takes: {
      a: { type: 'long', label: 'First rope', min: 1, max: 1000000000000000, most: 99 },
      b: { type: 'long', label: 'Second rope', min: 1, max: 1000000000000000, most: 99 },
    },
    gives: 'long',
  },
  examples: [
    { in: { a: 96, b: 42 }, out: 6, why: 'Pieces of 6 fit 16 times into the first rope and 7 times into the second. Nothing longer fits into both.' },
    { in: { a: 48, b: 72 }, out: 24, why: '2 pieces and 3 pieces. The first rope may be the shorter one.' },
    { in: { a: 45, b: 15 }, out: 15, why: 'The short rope can stay whole, because 15 fits 3 times into 45.' },
    { in: { a: 25, b: 9 }, out: 1, why: 'No length above 1 divides both, so only pieces of 1 centimetre are left.' },
  ],
  limits: [
    { is: 'a and b from 1 to 1,000,000,000,000,000', so: 'Trying every length can take a quadrillion steps. With remainders 72 rounds are the most.' },
    { is: 'Both can be larger than 32 bits allow', so: 'Take 64-bit numbers in Java and C++. JavaScript is exact up to 9 quadrillion, so nothing gets lost here.', met: ({ a, b }) => Math.min(a, b) > 2147483647 },
  ],
  hints: [
    'How long can a piece be at most? What do you find first if you try the lengths from there downwards?',
    'Lay the ropes side by side. A piece that fits into both also fits exactly into the part by which the longer one sticks out. Why?',
    'So the longer rope can be replaced by that part. Doing it many times in a row is the same as taking a remainder.',
  ],
  asks: {
    views: { ropes: { type: 'intervals', label: 'the two ropes, in centimetres' } },
    *steps({ a, b }) {
      const draw = (say, ...lines) => ({ say, vars: { a, b }, ropes: ropes(...lines) })
      yield draw('Two ropes, 96 and 42 centimetres long, are to be cut into pieces of one and the same length.', [[96]], [[42]])
      yield draw('Pieces of 14 fit into the second rope. In the first one 12 centimetres are left over, so 14 does not count.', cut(96, 14, 'kept'), cut(42, 14, 'kept'))
      yield draw('Pieces of 3 fit into both. That is allowed, but longer pieces are possible.', cut(96, 3, 'pair'), cut(42, 3, 'pair'))
      yield draw('Pieces of 6 fit as well: 16 times and 7 times. Nothing longer fits into both ropes, so the answer is 6.', cut(96, 6, 'good'), cut(42, 6, 'good'))
    },
  },
  cases: [
    { name: 'Two equal ropes', in: { a: 36, b: 36 } },
    { name: 'The shortest ropes', in: { a: 1, b: 1 } },
    { name: 'One centimetre and a long rope', in: { a: 1, b: 90 } },
    { name: 'Neighbouring numbers', in: { a: 55, b: 56 } },
    { name: 'Powers of two', in: { a: 1024, b: 768 } },
    { name: 'The short rope fits exactly', in: { a: 7, b: 91 } },
    { name: 'Each remainder is as large as it can be', in: { a: 46368, b: 28657 } },
    { name: 'Above 32 bits', in: { a: 3000000000, b: 6000000000 } },
    { name: 'The longest ropes', in: { a: 1000000000000000, b: 1000000000000000 } },
  ],
  large: [1000, 1000000, 1000000000000000],
  random(r, n) {
    const shared = n ? r.int(1, Math.floor(Math.sqrt(n))) : r.pick([1, 2, 3, 4, 6, 8, 9, 12]), most = n ? Math.floor(n / shared) : 8
    return { a: shared * r.int(1, most), b: shared * r.int(1, most) }
  },
  worst: (n) => ({ a: n, b: n - 1 }),

  approaches: [
    {
      id: 'from-the-shorter-rope-down',
      name: 'Try every length from the shorter rope down',
      time: 'O(b)', space: 'O(1)',
      cost: 'b stands for the shorter rope here. When only pieces of 1 fit, all b lengths are tried.',
      idea: ['A piece cannot be longer than the shorter rope. So start with that length and go down by one each time. For every length check whether it divides both ropes. The first one that does is the answer.'],
      right: 'All lengths that are possible at all are tried in falling order. The first one that divides both is therefore the greatest. At the latest it ends at 1, which divides everything.',
      use: 'For ropes of a few thousand centimetres it is quick enough, and nothing about it needs a proof.',
      views: { ropes: { type: 'intervals', label: 'both ropes cut into pieces of length d' } },
      *steps({ a, b }) {
        for (let d = Math.min(a, b); d > 0; d--) {
          const left = [a % d, b % d], fits = !left[0] && !left[1]
          const draw = { vars: { a, b, d }, ropes: ropes(cut(a, d, fits ? 'good' : left[0] ? 'kept' : 'pair'), cut(b, d, fits ? 'good' : left[1] ? 'kept' : 'pair')) }
          if (fits) { yield { at: 'found', say: `Pieces of ${d}: ${pieces(a / d)} and ${pieces(b / d)}, nothing left over. This is the first length that fits both, so it is the greatest.`, ...draw }; return d }
          yield { at: 'look', say: `Pieces of ${d} ${left[0] && left[1] ? `leave ${left[0]} of a and ${left[1]} of b` : `fit into ${left[0] ? b : a}, but leave ${left[0] || left[1]} of the ${left[0] ? a : b}`}. Try ${d - 1}.`, ...draw }
        }
        return 1
      },
      code: {
        python: `
def longest_piece(a, b):
    d = min(a, b)
    while a % d != 0 or b % d != 0:   #@ look
        d -= 1                        #@ look
    return d                          #@ found
`,
        js: `
function longestPiece(a, b) {
  let d = Math.min(a, b);
  while (a % d !== 0 || b % d !== 0) {   //@ look
    d--;                              //@ look
  }
  return d;                           //@ found
}
`,
        java: `
class Solution {
  static long longestPiece(long a, long b) {
    long d = Math.min(a, b);
    while (a % d != 0 || b % d != 0) {   //@ look
      d--;                            //@ look
    }
    return d;                         //@ found
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long longestPiece(long long a, long long b) {
  long long d = min(a, b);
  while (a % d != 0 || b % d != 0) {  //@ look
    d--;                              //@ look
  }
  return d;                           //@ found
}
`,
      },
    },
    {
      id: 'cut-off-the-shorter',
      name: 'Cut the shorter off the longer',
      time: 'O(a)', space: 'O(1)',
      cost: 'Bad when one rope is very short: with 1 against a, only one centimetre goes each time. Two ropes of nearly the same length can be just as bad: 1,000 and 999 leave a 1 after the first cut. For most pairs it is quick.',
      idea: [
        'Lay both ropes side by side and cut the length of the shorter one off the longer one. Go on with what is left and the shorter rope.',
        'When both have the same length, that length is the answer.',
      ],
      right: 'Say a piece of length d fits into both ropes. Then the part that sticks out is made of whole pieces of d too. And if d fits into the shorter rope and into the rest, it fits into both together. So a cut changes neither the possible lengths nor the greatest of them. Two equal ropes are their own answer.',
      use: 'To understand why Euclid’s way works, or where dividing is not possible.',
      views: { ropes: { type: 'intervals', label: 'what is left of the two ropes' } },
      *steps({ a, b }) {
        yield { at: 'compare', say: a === b ? `Both ropes have ${a} centimetres.` : `${a} and ${b} are different, so a piece can be cut off.`, vars: { a, b }, ropes: ropes([[a]], [[b]]) }
        while (a !== b) {
          if (a > b) {
            a -= b
            yield { at: 'first', say: `Cut ${b} off the first rope, ${a} is left. Any length that fits into ${a + b} and ${b} fits into the ${a} too.`, vars: { a, b }, ropes: ropes([[a, 'now'], [b, 'gone']], [[b]]) }
          } else {
            b -= a
            yield { at: 'second', say: `Cut ${a} off the second rope, ${b} is left. Any length that fits into ${a + b} and ${a} fits into the ${b} too.`, vars: { a, b }, ropes: ropes([[a]], [[b, 'now'], [a, 'gone']]) }
          }
        }
        yield { at: 'end', say: `Both have ${a} now. The longest piece that fits into two ropes of ${a} is ${a} itself.`, vars: { a, b }, ropes: ropes([[a, 'good']], [[b, 'good']]) }
        return a
      },
      code: {
        python: `
def longest_piece(a, b):
    while a != b:       #@ compare
        if a > b:
            a -= b      #@ first
        else:
            b -= a      #@ second
    return a            #@ end
`,
        js: `
function longestPiece(a, b) {
  while (a !== b) {     //@ compare
    if (a > b) a -= b;  //@ first
    else b -= a;        //@ second
  }
  return a;             //@ end
}
`,
        java: `
class Solution {
  static long longestPiece(long a, long b) {
    while (a != b) {      //@ compare
      if (a > b) a -= b;  //@ first
      else b -= a;        //@ second
    }
    return a;             //@ end
  }
}
`,
        cpp: `
long long longestPiece(long long a, long long b) {
  while (a != b) {      //@ compare
    if (a > b) a -= b;  //@ first
    else b -= a;        //@ second
  }
  return a;             //@ end
}
`,
      },
    },
    {
      id: 'halve-and-subtract',
      name: 'Halve whatever is even',
      time: 'O(log a)', space: 'O(1)',
      cost: 'Every round halves at least one of the two numbers. A number up to a quadrillion can be halved 50 times, so 100 rounds are enough.',
      idea: [
        'Subtracting is slow when one rope is much longer, at the start or after some cuts. Halving helps. If both lengths are even, halve both and remember that the answer has a factor of 2 more.',
        'If only one is even, halve that one: the 2 is not common to both, so it cannot be part of the answer. If both are odd, subtract the smaller from the larger. The difference is even and can be halved at once.',
      ],
      right: 'Each of the three moves keeps the greatest common divisor, except for the twos that were taken out of both, and those are counted in `twos`. Two odd numbers have an even difference, so in every round something is halved and the end must come.',
      use: 'On small chips without a division, because halving only shifts the bits. In Python and JavaScript the remainders of the next solution are faster, also for numbers with thousands of digits.',
      views: { ropes: { type: 'intervals', label: 'the two numbers' } },
      *steps({ a, b }) {
        let twos = 1
        const draw = (tone = {}) => ({ vars: { a, b, twos }, ropes: ropes([[a, tone.a]], [[b, tone.b]]) })
        if (a % 2 || b % 2) yield { at: 'both', say: `${a} and ${b} are not both even, so 2 is not a common factor.`, ...draw() }
        while (a % 2 === 0 && b % 2 === 0) {
          a /= 2; b /= 2; twos *= 2
          yield { at: ['both', 'halve'], say: `Both were even. Halve them to ${a} and ${b}, and keep in mind that the answer has the factor ${twos}.`, ...draw({ a: 'now', b: 'now' }) }
        }
        while (a !== b) {
          if (a % 2 === 0) { a /= 2; yield { at: 'first', say: `${a * 2} is even and ${b} is odd. So 2 is no common factor any more, and halving to ${a} loses nothing.`, ...draw({ a: 'now' }) } }
          else if (b % 2 === 0) { b /= 2; yield { at: 'second', say: `${b * 2} is even and ${a} is odd. So halve it to ${b}, the common factors stay.`, ...draw({ b: 'now' }) } }
          else if (a > b) { const old = a; a = (a - b) / 2; yield { at: 'less', say: `${old} and ${b} are both odd. ${old} - ${b} is ${old - b}, which is even. Half of it is ${a}.`, ...draw({ a: 'now' }) } }
          else { const old = b; b = (b - a) / 2; yield { at: 'more', say: `${a} and ${old} are both odd. ${old} - ${a} is ${old - a}, which is even. Half of it is ${b}.`, ...draw({ b: 'now' }) } }
        }
        yield { at: 'end', say: `Both are ${a}. ${twos > 1 ? `Times the factor ${twos} from the beginning that gives ${a * twos}.` : `No factor was taken out of both, so the answer is ${a}.`}`, ...draw({ a: 'good', b: 'good' }) }
        return a * twos
      },
      code: {
        python: `
def longest_piece(a, b):
    twos = 1
    while a % 2 == 0 and b % 2 == 0:  #@ both
        a, b, twos = a // 2, b // 2, twos * 2   #@ halve
    while a != b:
        if a % 2 == 0:
            a //= 2               #@ first
        elif b % 2 == 0:
            b //= 2               #@ second
        elif a > b:
            a = (a - b) // 2      #@ less
        else:
            b = (b - a) // 2      #@ more
    return a * twos               #@ end
`,
        js: `
function longestPiece(a, b) {
  let twos = 1;
  while (a % 2 === 0 && b % 2 === 0) {  //@ both
    a /= 2; b /= 2; twos *= 2;    //@ halve
  }
  while (a !== b) {
    if (a % 2 === 0) a /= 2;      //@ first
    else if (b % 2 === 0) b /= 2; //@ second
    else if (a > b) a = (a - b) / 2;   //@ less
    else b = (b - a) / 2;         //@ more
  }
  return a * twos;                //@ end
}
`,
        java: `
class Solution {
  static long longestPiece(long a, long b) {
    long twos = 1;
    while (a % 2 == 0 && b % 2 == 0) {  //@ both
      a /= 2; b /= 2; twos *= 2;  //@ halve
    }
    while (a != b) {
      if (a % 2 == 0) a /= 2;     //@ first
      else if (b % 2 == 0) b /= 2;   //@ second
      else if (a > b) a = (a - b) / 2;   //@ less
      else b = (b - a) / 2;       //@ more
    }
    return a * twos;              //@ end
  }
}
`,
        cpp: `
long long longestPiece(long long a, long long b) {
  long long twos = 1;
  while (a % 2 == 0 && b % 2 == 0) {  //@ both
    a /= 2; b /= 2; twos *= 2;    //@ halve
  }
  while (a != b) {
    if (a % 2 == 0) a /= 2;       //@ first
    else if (b % 2 == 0) b /= 2;  //@ second
    else if (a > b) a = (a - b) / 2;   //@ less
    else b = (b - a) / 2;         //@ more
  }
  return a * twos;                //@ end
}
`,
      },
    },
    {
      id: 'take-remainders',
      name: 'Take the remainder again and again',
      time: 'O(log b)', space: 'O(1)',
      cost: 'After two rounds the numbers are less than half as large. For ropes up to a quadrillion that means 72 rounds at the very most, usually about 30.',
      idea: [
        'Cutting the short rope off the long one many times in a row ends with the remainder of a division. So do it in one go: divide `a` by `b` and look only at the rest.',
        'Then the old short rope becomes the long one, and the rest becomes the short one. When a division leaves no rest, the short rope of that round is the answer.',
      ],
      right: 'The pair `a`, `b` and the pair `b`, rest have the same common divisors, as with a single cut. So the greatest one never changes. The rest is always smaller than `b`, which is why it must reach 0. And when `b` divides `a`, nothing larger than `b` can divide `b`.',
      use: 'The standard way. It is four lines long and fast for every pair of numbers.',
      views: { ropes: { type: 'intervals', label: 'a cut into pieces of length b' } },
      *steps({ a, b }) {
        while (b !== 0) {
          const rest = a % b, times = Math.floor(a / b)
          yield { at: 'divide', say: times ? `${b} fits ${times} ${times === 1 ? 'time' : 'times'} into ${a}, and ${rest || 'nothing'} is left.` : `${b} does not fit into ${a} at all, so all of the ${a} is left.`, vars: { a, b, rest }, ropes: ropes(cut(a, b, rest ? 'kept' : 'good', 'now'), [[b, rest ? undefined : 'good']]) }
          if (rest) yield { at: 'move', say: times ? `Whatever divides ${a} and ${b} also divides the rest ${rest}. So go on with the smaller pair ${b} and ${rest}.` : `So the two only change places. From now on the longer one comes first: ${b} and ${rest}.`, vars: { a: b, b: rest }, ropes: ropes([[b]], [[rest, 'now']]) }
          a = b
          b = rest
        }
        yield { at: 'end', say: `Nothing was left over, so ${a} divides both numbers of the last pair, and nothing larger can divide ${a}. That goes for the first pair as well.`, vars: { a, b }, ropes: ropes([[a, 'good']]) }
        return a
      },
      code: {
        python: `
def longest_piece(a, b):
    while b != 0:
        rest = a % b         #@ divide
        a, b = b, rest       #@ move
    return a                 #@ end
`,
        js: `
function longestPiece(a, b) {
  while (b !== 0) {
    const rest = a % b;      //@ divide
    a = b;                   //@ move
    b = rest;                //@ move
  }
  return a;                  //@ end
}
`,
        java: `
class Solution {
  static long longestPiece(long a, long b) {
    while (b != 0) {
      long rest = a % b;     //@ divide
      a = b;                 //@ move
      b = rest;              //@ move
    }
    return a;                //@ end
  }
}
`,
        cpp: `
long long longestPiece(long long a, long long b) {
  while (b != 0) {
    long long rest = a % b;  //@ divide
    a = b;                   //@ move
    b = rest;                //@ move
  }
  return a;                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops after the first remainder',
      js: `
function longestPiece(a, b) {
  const rest = Math.max(a, b) % Math.min(a, b);
  return rest === 0 ? Math.min(a, b) : rest;
}
`,
    },
    {
      name: 'Takes each common prime factor only once',
      js: `
function longestPiece(a, b) {
  let out = 1;
  for (let d = 2; d <= Math.min(a, b); d++) {
    if (a % d === 0 && b % d === 0) out *= d;
    while (a % d === 0) a /= d;
    while (b % d === 0) b /= d;
  }
  return out;
}
`,
    },
    {
      name: 'Never thinks of the whole short rope',
      js: `
function longestPiece(a, b) {
  for (let d = Math.floor(Math.min(a, b) / 2); d > 1; d--) {
    if (a % d === 0 && b % d === 0) return d;
  }
  return 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after one remainder', text: 'The first rest is only the next, smaller rope. For 96 and 42 it is 12, but 12 does not divide 42. Go on until a division leaves nothing.', wrong: 'Stops after the first remainder', shows: { a: 96, b: 42 } },
    { title: 'Counting a shared factor once', text: 'If a prime is in both numbers several times, it belongs into the answer several times. 48 and 72 share 2 · 2 · 2 · 3, and that is 24, not 6.', wrong: 'Takes each common prime factor only once', shows: { a: 48, b: 72 } },
    { title: 'Beginning at half of the shorter rope', text: 'The divisors of a number, except the number itself, go up to its half. But here the short rope as a whole is allowed as a piece, and often it is the answer.', wrong: 'Never thinks of the whole short rope', shows: { a: 60, b: 20 } },
    { title: 'Returning the wrong variable', text: 'When the loop ends, `b` is 0 and the answer stands in `a`. If you swap in the wrong order, `a` and `b` get the same value. Keep the rest in a variable of its own.' },
  ],
  questions: [
    { q: 'What is the greatest common divisor of a number and 0?', a: 'The number itself, since everything divides 0. Euclid’s loop gives that without an extra case. For 0 and 0 there is no greatest one, and most libraries return 0.' },
    { q: 'How do I get the least common multiple from it?', a: 'Divide one number by the greatest common divisor and multiply by the other. For 96 and 42 that is 96 / 6 · 42 = 672. Dividing first keeps the numbers small, but for very long ropes the result itself can be too large for 64 bits.' },
    { q: 'Why are the remainders so fast?', a: 'If `b` is at most half of `a`, the rest is smaller than half of `a`. If `b` is larger, it fits once, and what is left is again less than half. So every two rounds halve the numbers.' },
    { q: 'Which numbers need the most rounds?', a: 'Neighbours in the Fibonacci row, such as 28,657 and 46,368. There every division fits only once, so the rest stays as large as it can be.' },
    { q: 'How do I do it for more than two numbers?', a: 'One after the other: take the answer for the first two, then that answer with the third number, and so on. The order does not matter.' },
    { q: 'Is there a function for it already?', a: '`math.gcd` in Python and `std::gcd` from `<numeric>` in C++17. In Java only `BigInteger` has one, and JavaScript has none.' },
  ],
}
