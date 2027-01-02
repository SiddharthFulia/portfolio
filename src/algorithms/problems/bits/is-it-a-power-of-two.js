const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const WIDTH = 8
const WORTH = range(0, WIDTH).map((c) => 2 ** (WIDTH - 1 - c))
const TOP = WORTH.map(String), EMPTY = Array(WIDTH).fill('')
const bitsOf = (x) => WORTH.map((w) => Math.floor(x / w) % 2)
const ones = (x, r) => bitsOf(x).flatMap((b, c) => (b ? [[r, c]] : []))
const DOUBLES = range(0, 8).map((i) => 2 ** i)

export default {
  rank: 160,
  title: 'Is it a power of two',
  also: ['power of two', 'check if a number is a power of 2'],
  level: 'easy',
  sections: ['numbers'],
  tags: ['bit tricks', 'maths'],
  topics: [],
  about: 'Decide whether a whole number is 1, 2, 4, 8 or a higher power of two.',

  task: [
    'A sheet of paper has one layer. Fold it in the middle, and there are 2 layers. Each further fold doubles them: 4, 8, 16 and so on. Pretend that paper can be folded as often as you like.',
    'Can the folded sheet have exactly `n` layers? Return true or false. The number may be anything an int can hold, also 0 or a negative number. For those the answer is false.',
  ],
  call: {
    name: 'isPowerOfTwo',
    takes: { n: { type: 'int', label: 'Number of layers', min: -2147483648, max: 2147483647, most: 255 } },
    gives: 'bool',
  },
  examples: [
    { in: { n: 40 }, out: false, why: 'After 32 layers come 64. That 40 is even is not enough: halved three times it is 5, and 5 is odd.' },
    { in: { n: 64 }, out: true, why: 'Six folds: 2, 4, 8, 16, 32, 64.' },
    { in: { n: 1 }, out: true, why: 'The sheet before the first fold. 1 is two to the power of 0.' },
  ],
  limits: [
    { is: 'Numbers from -2,147,483,648 to 2,147,483,647', so: 'There are only 31 powers of two among them, the largest is 1,073,741,824. Halving gets from there to 1 in 30 steps.' },
  ],
  hints: [
    'Go backwards: what do you get when you unfold the sheet once? When does that stop working?',
    'Which numbers do you have to rule out before you begin to halve?',
    'Write 1, 2, 4, 8 and 16 in base two. What do they have in common?',
  ],
  asks: {
    views: { layers: { type: 'row', label: 'layers after 0, 1, 2 … folds' } },
    *steps() {
      const cells = DOUBLES.slice(0, 7)
      const draw = (say, tone, n = 7) => ({ say, layers: { cells: cells.slice(0, n), tone } })
      yield draw('Without a fold there is one layer. Each fold doubles the layers.', { now: [0, 1, 2] }, 3)
      yield draw('These are the numbers of layers after up to six folds. All of them are powers of two.', { good: range(0, 7) })
      yield draw('40 would lie between 32 and 64. No number of folds leads there.', { bad: [5, 6] })
      yield draw('So the answer for 40 is false. For 64 it would be true.', { good: [6] })
    },
  },
  hidden: [
    { name: 'No layer at all', in: { n: 0 }, breaks: 'Code that forgets the numbers below 1.', catches: ['Forgets the numbers below 1'] },
    { name: 'A negative number', in: { n: -8 }, breaks: 'Code that loses the sign: 8 is a power of two, -8 is none.' },
    { name: 'The smallest number', in: { n: -2147483648 }, breaks: 'Code that forgets the numbers below 1.', catches: ['Forgets the numbers below 1'] },
    { name: 'The largest power of two', in: { n: 1073741824 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The largest number', in: { n: 2147483647 }, breaks: 'Code that adds 1 first: that runs over the 32 bits of a whole number.' },
    { name: 'One less than a power', in: { n: 127 }, breaks: 'Code that halves, rounds down and waits for 1: from 127 you arrive at 1 as well.' },
    { name: 'One more than a power', in: { n: 129 }, breaks: 'Code that loses the last binary digit: without it, 129 looks like 128.' },
    { name: 'Even, with two ones in base two', in: { n: 12 }, breaks: 'Code that tests only whether the number is even.', catches: ['Tests only whether the number is even', 'Judges by the last digit'] },
    { name: 'A large sum of two powers', in: { n: 1610612736 }, breaks: 'Code that judges by the last digit.', catches: ['Tests only whether the number is even', 'Judges by the last digit'] },
    { name: 'Ends with a 6 like 16', in: { n: 96 }, breaks: 'Code that tests only whether the number is even, or that judges by the last digit.', catches: ['Tests only whether the number is even', 'Judges by the last digit'] },
  ],
  random: (r) => ({ n: r.chance(0.5) ? 2 ** r.int(0, 7) : r.int(-9, 255) }),
  worst: (n) => ({ n: 2 ** Math.floor(Math.log2(n)) }),

  approaches: [
    {
      id: 'halve-while-even',
      name: 'Halve it while it is even',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each round halves the number. A number up to 2,147,483,647 can be halved at most 30 times without a rest, so the loop is short even for the largest ones.',
      idea: [
        'Undo the folds. As long as the number is even, halve it. At some point it is odd, and then no fold can be undone any more.',
        'If 1 is left, it was one sheet at the beginning, so the answer is true. Any other odd number cannot come from folding. Numbers below 1 are ruled out first.',
      ],
      right: 'Halving removes one factor of two each time and changes nothing else. A power of two consists of such factors only, so 1 is left. Every other number has an odd factor larger than 1, and that one stays. 0 has to be stopped before, because half of 0 is 0 again and the loop would never end.',
      use: 'When you want to know the exponent as well: it is the number of rounds. The same loop tests for powers of three or ten, with another divisor.',
      views: { halves: { type: 'row', label: 'n, halved again and again', index: false } },
      *steps({ n }) {
        const start = n, halves = [n]
        const draw = (at, say, tone) => ({ at, say, vars: { n }, halves: { cells: halves, tone } })
        if (n < 1) { yield draw('small', `${n} is smaller than 1. A sheet always has at least one layer, so the answer is false.`, { bad: [0] }); return false }
        yield draw('begin', `${n} is at least 1, so it can have come from folding. Try to undo the folds.`, { now: [0] })
        while (n % 2 === 0) {
          n /= 2
          halves.push(n)
          yield draw('halve', `${2 * n} is even, so one fold can be undone. ${n} ${n === 1 ? 'is' : 'are'} left.`, { now: [halves.length - 1] })
        }
        yield draw('end', n === 1 ? `1 layer is left: that is the sheet itself. ${start} is a power of two, the answer is true.` : `${n} is odd and larger than 1. No fold ends with ${n} layers, so the answer is false.`, { [n === 1 ? 'good' : 'bad']: [halves.length - 1] })
        return n === 1
      },
      code: {
        python: `
def is_power_of_two(n):
    if n < 1:                                        #@ begin small
        return False
    while n % 2 == 0:
        n //= 2                                      #@ halve
    return n == 1                                    #@ end
`,
        js: `
function isPowerOfTwo(n) {
  if (n < 1) return false;                           //@ begin small
  while (n % 2 === 0) {
    n /= 2;                                          //@ halve
  }
  return n === 1;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean isPowerOfTwo(int n) {
    if (n < 1) return false;                         //@ begin small
    while (n % 2 == 0) {
      n /= 2;                                        //@ halve
    }
    return n == 1;                                   //@ end
  }
}
`,
        cpp: `
bool isPowerOfTwo(int n) {
  if (n < 1) return false;                           //@ begin small
  while (n % 2 == 0) {
    n /= 2;                                          //@ halve
  }
  return n == 1;                                     //@ end
}
`,
      },
    },
    {
      id: 'a-single-one',
      name: 'Look for a single one in base two',
      time: 'O(1)', space: 'O(1)',
      cost: 'A comparison, a subtraction and one operation on the bits, whatever the number is. No loop is needed.',
      idea: [
        'In base two the powers are 1, 10, 100, 1000 and so on: a single 1 with zeros behind it. All other numbers from 3 on have at least two ones.',
        'Take 1 away, and the lowest one becomes 0 while all zeros behind it become ones. What stood in front stays. So `n & (n - 1)` is the number without its lowest one. If that is 0, there was only one.',
      ],
      right: 'n & (n - 1) removes exactly one 1 from a number above 0. So 0 is left only if there was a single 1, and that is what makes a power of two. 0 itself has no 1 at all and would pass this test, and in Java and JavaScript so would the smallest negative number. That is why n > 0 is asked first.',
      use: 'The usual answer. You find it wherever sizes have to be powers of two, for instance in the tables behind hash maps.',
      views: { bits: { type: 'grid', label: 'the last eight places in base two' } },
      *steps({ n }) {
        const draw = (at, say, rows, tone) => ({ at, say, vars: { n }, bits: { rows, top: TOP, left: ['n', 'n - 1', 'both'], tone } })
        if (n < 1) { yield draw('small', `${n} is not above 0, so it cannot be a power of two. The answer is false.`, [EMPTY, EMPTY, EMPTY], {}); return false }
        const less = n - 1, both = n & less, count = ones(n, 0).length
        yield draw('small', `${n} is above 0, so it has at least one 1 in base two. Is there a second one?`, [bitsOf(n), EMPTY, EMPTY], { now: ones(n, 0) })
        yield draw('less', n % 2 ? `Take 1 away: ${less}. The lowest one of ${n} stood at the last place and has become 0. All other places stay as they are.` : `Take 1 away: ${less}. The lowest one of ${n} has become 0, and all places behind it have turned to 1.`, [bitsOf(n), bitsOf(less), EMPTY], { now: ones(n, 0).slice(-1), pair: ones(n - both - 1, 1) })
        yield draw('both', both ? `Keep only the ones that both numbers have. ${both} is left, so there ${count === 2 ? 'was another one' : 'were other ones'} in front of the lowest.` : 'Keep only the ones that both numbers have. There are none, so nothing stood in front of the lowest one.', [bitsOf(n), bitsOf(less), bitsOf(both)], both ? { bad: ones(both, 2), pair: [...ones(both, 0), ...ones(both, 1)] } : { good: ones(n, 0) })
        yield draw('end', both ? `${n} has ${count} ones in base two, not a single one. The answer is false.` : `${n} has a single one. It is a power of two, and the answer is true.`, [bitsOf(n), bitsOf(less), bitsOf(both)], { [both ? 'bad' : 'good']: ones(n, 0) })
        return both === 0
      },
      code: {
        python: `
def is_power_of_two(n):
    if n <= 0:                                       #@ small
        return False
    less = n - 1                                     #@ less
    both = n & less                                  #@ both
    return both == 0                                 #@ end
`,
        js: `
function isPowerOfTwo(n) {
  if (n <= 0) return false;                          //@ small
  const less = n - 1;                                //@ less
  const both = n & less;                             //@ both
  return both === 0;                                 //@ end
}
`,
        java: `
class Solution {
  static boolean isPowerOfTwo(int n) {
    if (n <= 0) return false;                        //@ small
    int less = n - 1;                                //@ less
    int both = n & less;                             //@ both
    return both == 0;                                //@ end
  }
}
`,
        cpp: `
bool isPowerOfTwo(int n) {
  if (n <= 0) return false;                          //@ small
  int less = n - 1;                                  //@ less
  int both = n & less;                               //@ both
  return both == 0;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tests only whether the number is even',
      js: `
function isPowerOfTwo(n) {
  return n === 1 || (n > 0 && n % 2 === 0);
}
`,
    },
    {
      name: 'Judges by the last digit',
      js: `
function isPowerOfTwo(n) {
  return n === 1 || (n > 0 && [2, 4, 6, 8].includes(n % 10));
}
`,
    },
    {
      name: 'Forgets the numbers below 1',
      js: `
function isPowerOfTwo(n) {
  return (n & (n - 1)) === 0;
}
`,
    },
    {
      name: 'Does not count 1 as a power of two',
      why: 'Only the number 1 shows it.',
      js: `
function isPowerOfTwo(n) {
  return n > 1 && (n & (n - 1)) === 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Being even is not enough', text: 'Every power of two above 1 is even, but not every even number is a power of two. Go on halving until the number is odd, and look at what is left.', wrong: 'Tests only whether the number is even', shows: { n: 40 } },
    { title: 'Trusting a pattern in base ten', text: 'The powers 2, 4, 8, 16, 32, 64 end with 2, 4, 8 or 6 again and again. But 12 ends with a 2 as well. The pattern that counts can be seen in base two.', wrong: 'Judges by the last digit', shows: { n: 12 } },
    { title: 'Forgetting 0', text: '`0 & -1` is 0, so the test with the bits says that 0 is a power of two. And the loop that halves never ends with 0. Rule out the numbers below 1 first.', wrong: 'Forgets the numbers below 1', shows: { n: 0 } },
    { title: 'Leaving out 1', text: 'The sheet that is not folded at all has one layer. 1 is a power of two, with the exponent 0.', wrong: 'Does not count 1 as a power of two', shows: { n: 1 } },
  ],
  questions: [
    { q: 'Can I use the logarithm?', a: 'It is risky, because it is computed with rounding. In JavaScript `Math.log(n) / Math.log(2)` gives 29.000000000000004 for two to the power of 29, so a test for a whole number says no.' },
    { q: 'Is there a way without bits and without a loop?', a: 'Yes. 1,073,741,824 is the largest power of two in an int, and only powers of two divide it. So `n > 0 && 1073741824 % n == 0` is true for exactly the numbers you want.' },
    { q: 'What is the danger when I double upwards from 1 instead?', a: 'The step after 1,073,741,824 is too large for an int. In Java the number becomes negative and then stays 0, so a loop that waits for a number of at least n may never end. In C++ the result is not even defined. Use a long, in C++ a long long, or stop in time.' },
    { q: 'How do I find the next power of two above n?', a: 'Copy the highest one into all places behind it with `x |= x >> 1`, then 2, 4, 8 and 16 places, and add 1 at the end. If n itself may be the answer, take 1 away before you copy. Or double until you are there, that is fast enough as well.' },
  ],
  related: ['how-many-ones-in-base-two', 'number-without-a-partner'],
}
