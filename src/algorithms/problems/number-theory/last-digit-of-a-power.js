const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const factors = (n) => `${n} ${n === 1 ? 'factor' : 'factors'}`
// The last digit after 1, 2, 3 and 4 factors, for each of the ten digits
const TABLE = range(0, 10).map((d) => { let x = 1; return range(0, 4).map(() => (x = x * d % 10)) })
// A number as a row of digits, with the last digit always at the same place
const digitsOf = (n, width, tone) => { const cells = String(n).split(''); return { cells, shift: width - cells.length, tone: { [tone ?? 'gone']: range(0, cells.length - 1), good: [cells.length - 1] } } }

export default {
  rank: 393,
  title: 'Last digit of a power',
  known: ['cyclicity of powers'],
  also: ['unit digit of a to the power b', 'units digit of a large power', 'last digit of a^b'],
  level: 'easy',
  sections: ['numbers'],
  tags: ['remainders', 'cycle finding', 'maths'],
  topics: [],
  about: 'What is the last digit of a power whose factor and exponent both have up to 16 digits?',

  task: [
    'The display of an old calculator is broken. Only the digit on the far right still lights up. Somebody types 1 and then presses “times `a`” exactly `b` times.',
    'Return the digit that lights up at the end. In numbers: the last digit of `a` to the power of `b`. With `b` = 0 nothing is pressed and the display shows 1, also when `a` is 0.',
  ],
  call: {
    name: 'shownDigit',
    takes: {
      a: { type: 'long', label: 'Factor a', min: 0, max: 1000000000000000, most: 999 },
      b: { type: 'long', label: 'How often, b', min: 0, max: 1000000000000000, most: 20 },
    },
    gives: 'int',
  },
  examples: [
    { in: { a: 7, b: 6 }, out: 9, why: '7 to the power of 6 is 117,649. The 9 on the right is all the display shows.' },
    { in: { a: 12, b: 8 }, out: 6, why: '12 to the power of 8 is 429,981,696. It ends with a 6.' },
    { in: { a: 24, b: 3 }, out: 4, why: '24 · 24 is 576, and 576 · 24 is 13,824.' },
    { in: { a: 5, b: 0 }, out: 1, why: 'Nothing was pressed, so the 1 from the beginning still stands there.' },
  ],
  limits: [
    { is: 'b from 0 to 1,000,000,000,000,000', so: 'Multiplying b times would take weeks, even though each step needs a single digit only.' },
    { is: 'a from 0 to 1,000,000,000,000,000', so: 'Only the last digit of a is needed. It fits into any number type, a itself needs 64 bits.' },
  ],
  hints: [
    'Multiply 38 by 24 on paper. Which digits of the two numbers have a say in the last digit of the result?',
    'Write down the last digits for the factor 7, one after the other: 7, 9, 3, and so on. What happens after a few steps?',
    'After how many steps does the row begin again? Try it with other digits as well, and look for a number of steps that suits all of them.',
  ],
  asks: {
    views: { result: { type: 'row', label: 'the full result, digit by digit', index: false } },
    *steps() {
      const draw = (n, tone) => ({ vars: { a: 7, b: 6 }, result: digitsOf(7 ** n, 6, tone) })
      yield { say: 'Type 1 and press “times 7” six times. Which digit lights up at the end? After the first press it is a 7.', ...draw(1) }
      yield { say: 'Press it a second time. 7 · 7 is 49, but there is room for one digit only, the 9.', ...draw(2) }
      yield { say: 'After the third time the result is 343. The 3 and the 4 on the left stay dark and do not count.', ...draw(3, 'bad') }
      yield { say: 'After 6 times the result is 117649. The display shows a 9, and this digit is the answer.', ...draw(6) }
    },
  },
  cases: [
    { name: 'Zero, and nothing pressed', in: { a: 0, b: 0 } },
    { name: 'Zero as a factor', in: { a: 0, b: 4 } },
    { name: 'Pressed once', in: { a: 368, b: 1 } },
    { name: 'Pressed ten times', in: { a: 3, b: 10 } },
    { name: 'Four full rounds', in: { a: 9, b: 16 } },
    { name: 'A factor that ends with a 0', in: { a: 40, b: 7 } },
    { name: 'A result of 17 digits', in: { a: 3, b: 35 } },
    { name: 'A million and two presses', in: { a: 8, b: 1000002 } },
    { name: 'The largest factor', in: { a: 1000000000000000, b: 1 } },
  ],
  large: [1000, 1000000, 1000000000000000],
  random: (r, n) => (n ? { a: r.int(1, 1000000000000000), b: r.int(Math.max(Math.floor(n / 2), n - 999999), n) } : { a: r.int(0, 30), b: r.int(0, 20) }),
  worst: (n) => ({ a: 987654321098767, b: n }),

  approaches: [
    {
      id: 'multiply-and-keep-one-digit',
      name: 'Multiply b times and keep one digit',
      time: 'O(b)', space: 'O(1)',
      cost: 'One small multiplication each time the key is pressed. The numbers never grow, but b itself can be a quadrillion.',
      idea: [
        'Do what the calculator does, but keep only the digit that can be seen. Begin with 1. For each press multiply the shown digit by the last digit of `a`, and again keep only the last digit of the result.',
      ],
      right: 'Multiply on paper, and the last digit of the result comes from the two last digits alone. The tens of both numbers only add full tens, and these end with 0. So nothing is lost when all other digits are thrown away after every step.',
      use: 'For exponents up to some millions, or to check a faster way.',
      views: { digits: { type: 'row', label: 'shown digit after 0, 1, 2 … presses' } },
      *steps({ a, b }) {
        const factor = a % 10, digits = [1]
        yield { at: 'start', say: a > 9 ? `Of the ${a} only the last digit ${factor} counts. Before the first press the display shows 1.` : `The factor is ${a}. Before the first press the display shows 1.`, vars: { factor, digit: 1 }, digits: { cells: digits, tone: { now: [0] } } }
        for (let i = 1; i <= b; i++) {
          const old = digits.at(-1), full = old * factor
          digits.push(full % 10)
          yield { at: 'times', say: `Press ${i}: ${old} · ${factor} = ${full}. ${full > 9 ? `Only the ${full % 10} at the end is kept.` : 'That is a single digit, so all of it is shown.'}`, vars: { factor, digit: full % 10 }, digits: { cells: digits, tone: { pair: [i - 1], now: [i] } } }
        }
        yield { at: 'end', say: b ? `The key was pressed ${times(b)}. The display shows ${digits.at(-1)}.` : 'The key was never pressed, so the 1 stays.', vars: { factor, digit: digits.at(-1) }, digits: { cells: digits, tone: { good: [b] } } }
        return digits.at(-1)
      },
      code: {
        python: `
def shown_digit(a, b):
    factor = a % 10                    #@ start
    digit = 1                          #@ start
    for _ in range(b):
        digit = digit * factor % 10    #@ times
    return digit                       #@ end
`,
        js: `
function shownDigit(a, b) {
  const factor = a % 10;               //@ start
  let digit = 1;                       //@ start
  for (let i = 0; i < b; i++) {
    digit = digit * factor % 10;       //@ times
  }
  return digit;                        //@ end
}
`,
        java: `
class Solution {
  static int shownDigit(long a, long b) {
    int factor = (int) (a % 10);       //@ start
    int digit = 1;                     //@ start
    for (long i = 0; i < b; i++) {
      digit = digit * factor % 10;     //@ times
    }
    return digit;                      //@ end
  }
}
`,
        cpp: `
int shownDigit(long long a, long long b) {
  int factor = a % 10;                 //@ start
  int digit = 1;                       //@ start
  for (long long i = 0; i < b; i++) {
    digit = digit * factor % 10;       //@ times
  }
  return digit;                        //@ end
}
`,
      },
    },
    {
      id: 'find-the-round',
      name: 'Write the digits down until one comes back',
      time: 'O(1)', space: 'O(1)',
      cost: 'There are only ten digits, so at the latest the eleventh is a repeat. After that one division finds the place.',
      idea: [
        'The next digit depends on the last one and on nothing else. So as soon as a digit appears for the second time, everything after it repeats too, in the same order.',
        'Write the digits down until that happens. The part from the first appearance to the end of the list is one round. The 1 at the front can lie outside of it, as in 1, 2, 4, 8, 6 for the factor 2. Now you can leave out all full rounds: count `b` from the place where the round begins, and the remainder by its length tells the place within the round.',
      ],
      right: 'From equal digits the same steps follow, so after its first repeat the row goes round for ever. Two places in it that are a full round apart hold the same digit. Counted from where the round begins, the remainder by its length moves `b` back by full rounds only and never out of the round, so the digit there is the wanted one.',
      use: 'Whenever a step depends only on the state before it and there are few states. It also works for the last two or three digits, where nobody knows the length of the round by heart.',
      views: { digits: { type: 'row', label: 'shown digit after 0, 1, 2 … presses' } },
      *steps({ a, b }) {
        const factor = a % 10, digits = [1]
        yield { at: 'start', say: `There are only ten digits, so one of them has to come again soon. Begin with the 1, multiply by ${factor} and write each last digit down.`, vars: { factor }, digits: { cells: digits, tone: { now: [0] } } }
        let digit
        for (;;) {
          const old = digits.at(-1)
          digit = old * factor % 10
          const seen = digits.indexOf(digit)
          if (seen >= 0) {
            yield { at: 'seen', say: `${old} · ${factor} ends with ${digit}, and ${digit} already stands at place ${seen}. So ${digits.length - seen === 1 ? 'from there on the digit never changes' : `the row repeats every ${digits.length - seen} presses`}.`, vars: { first: seen, length: digits.length - seen }, digits: { cells: digits, tone: { pair: [seen] }, span: { round: [seen, digits.length - 1] } } }
            break
          }
          digits.push(digit)
          yield { at: 'next', say: `${old} · ${factor} = ${old * factor}, last digit ${digit}. This digit is new, so write it down.`, vars: { factor, digit }, digits: { cells: digits, tone: { now: [digits.length - 1] } } }
        }
        const first = digits.indexOf(digit), length = digits.length - first
        if (b < first) {
          yield { at: 'early', say: `b is ${b}. That is before the round begins, so the answer is ${digits[b]}.`, vars: { b, first, length }, digits: { cells: digits, tone: { good: [b] }, span: { round: [first, digits.length - 1] } } }
          return digits[b]
        }
        const place = first + (b - first) % length, left = Math.floor((b - first) / length)
        yield { at: 'pick', say: left ? `b is ${b}. Leave out ${left} full ${left === 1 ? 'round' : 'rounds'} of ${length}, then it is place ${place}. There stands ${digits[place]}.` : `b is ${b}, and this place is already in the list. There stands ${digits[place]}.`, vars: { b, first, length, place }, digits: { cells: digits, tone: { good: [place] }, span: { round: [first, digits.length - 1] } } }
        return digits[place]
      },
      code: {
        python: `
def shown_digit(a, b):
    digits = [1]                       #@ start
    digit = a % 10                     #@ next
    while digit not in digits:
        digits.append(digit)           #@ next
        digit = digit * (a % 10) % 10  #@ next
    first = digits.index(digit)        #@ seen
    length = len(digits) - first       #@ seen
    if b < first:
        return digits[b]               #@ early
    return digits[first + (b - first) % length]   #@ pick
`,
        js: `
function shownDigit(a, b) {
  const digits = [1];                  //@ start
  let digit = a % 10;                  //@ next
  while (!digits.includes(digit)) {
    digits.push(digit);                //@ next
    digit = digit * (a % 10) % 10;     //@ next
  }
  const first = digits.indexOf(digit);     //@ seen
  const length = digits.length - first;    //@ seen
  if (b < first) return digits[b];     //@ early
  return digits[first + (b - first) % length];   //@ pick
}
`,
        java: `
import java.util.*;

class Solution {
  static int shownDigit(long a, long b) {
    int factor = (int) (a % 10);
    List<Integer> digits = new ArrayList<>(List.of(1));   //@ start
    int digit = factor;                //@ next
    while (!digits.contains(digit)) {
      digits.add(digit);               //@ next
      digit = digit * factor % 10;     //@ next
    }
    int first = digits.indexOf(digit);     //@ seen
    int length = digits.size() - first;    //@ seen
    if (b < first) return digits.get((int) b);   //@ early
    return digits.get((int) (first + (b - first) % length));   //@ pick
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int shownDigit(long long a, long long b) {
  int factor = a % 10;
  vector<int> digits = {1};            //@ start
  int digit = factor;                  //@ next
  while (find(digits.begin(), digits.end(), digit) == digits.end()) {
    digits.push_back(digit);           //@ next
    digit = digit * factor % 10;       //@ next
  }
  int first = find(digits.begin(), digits.end(), digit) - digits.begin();   //@ seen
  int length = digits.size() - first;  //@ seen
  if (b < first) return digits[b];     //@ early
  return digits[first + (b - first) % length];   //@ pick
}
`,
      },
    },
    {
      id: 'four-factors-change-nothing',
      name: 'Leave out factors in groups of four',
      time: 'O(1)', space: 'O(1)',
      cost: 'One remainder by 4 and at most four multiplications, however large the two numbers are.',
      idea: [
        'Look at the rounds of all ten digits. They have 1, 2 or 4 steps, and each of these lengths fits into 4. So for every digit the row begins again after four factors.',
        'Of `b` factors keep only `b % 4`. If this is 0, keep four and not none, because the round begins with the first factor and not with the 1 before it. Only `b` = 0 really means no factor.',
      ],
      right: 'Take any digit and multiply it by itself until it stands there five times. The result ends with the same digit again: 2 gives 32, 3 gives 243, 7 gives 16,807, and so on for all ten. So with at least one factor there, four more change nothing at the end. That holds for the next four as well, down to a rest of 1 to 4 factors.',
      use: 'For the last digit in the usual counting system. For other questions the 4 has to be found first, as in the way before.',
      views: { table: { type: 'grid', label: 'last digit after 1, 2, 3 and 4 factors' } },
      *steps({ a, b }) {
        const factor = a % 10, draw = (tone) => ({ table: { rows: TABLE, left: range(0, 10), top: [1, 2, 3, 4], tone } }), row = range(0, 4).map((c) => [factor, c])
        if (b === 0) {
          yield { at: 'none', say: 'b is 0, so nothing is multiplied and the 1 from the beginning stays.', vars: { b }, ...draw({}) }
          return 1
        }
        yield { at: 'rest', say: `Only the last digit of a counts, the ${factor}. Its row is ${TABLE[factor].join(', ')}, and then the same four again.`, vars: { factor, b }, ...draw({ kept: row }) }
        const some = b % 4 || 4, groups = (b - some) / 4
        yield { at: 'rest', say: b % 4 ? groups ? `Of ${factors(b)} leave out ${groups === 1 ? 'one group' : `${groups} groups`} of four. ${factors(some)} ${some === 1 ? 'is' : 'are'} left.` : `${factors(b)} ${b === 1 ? 'is' : 'are'} less than four, so nothing can be left out.` : `${b} can be divided by 4. Keep the last group, so 4 factors and not 0.`, vars: { factor, b, some }, ...draw({ kept: row }) }
        let digit = 1
        for (let i = 0; i < some; i++) {
          const old = digit
          digit = digit * factor % 10
          yield { at: 'times', say: `Factor ${i + 1} of ${some}: ${old} · ${factor} = ${old * factor}, so the last digit is ${digit}.`, vars: { factor, some, digit }, ...draw({ kept: row.slice(i + 1), pair: row.slice(0, i), now: [row[i]] }) }
        }
        yield { at: 'end', say: `${factors(b)} give the same last digit as ${some}: ${digit}.`, vars: { factor, some, digit }, ...draw({ good: [row[some - 1]] }) }
        return digit
      },
      code: {
        python: `
def shown_digit(a, b):
    if b == 0:
        return 1                       #@ none
    some = b % 4 or 4                  #@ rest
    digit = 1
    for _ in range(some):
        digit = digit * (a % 10) % 10  #@ times
    return digit                       #@ end
`,
        js: `
function shownDigit(a, b) {
  if (b === 0) return 1;               //@ none
  const some = b % 4 || 4;             //@ rest
  let digit = 1;
  for (let i = 0; i < some; i++) {
    digit = digit * (a % 10) % 10;     //@ times
  }
  return digit;                        //@ end
}
`,
        java: `
class Solution {
  static int shownDigit(long a, long b) {
    if (b == 0) return 1;              //@ none
    long some = b % 4 == 0 ? 4 : b % 4;   //@ rest
    int factor = (int) (a % 10), digit = 1;
    for (int i = 0; i < some; i++) {
      digit = digit * factor % 10;     //@ times
    }
    return digit;                      //@ end
  }
}
`,
        cpp: `
int shownDigit(long long a, long long b) {
  if (b == 0) return 1;                //@ none
  int some = b % 4 == 0 ? 4 : b % 4;   //@ rest
  int factor = a % 10, digit = 1;
  for (int i = 0; i < some; i++) {
    digit = digit * factor % 10;       //@ times
  }
  return digit;                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes no factor at all when b can be divided by 4',
      js: `
function shownDigit(a, b) {
  let digit = 1;
  for (let i = 0; i < b % 4; i++) digit = digit * (a % 10) % 10;
  return digit;
}
`,
    },
    {
      name: 'Works out the whole power as a decimal number',
      js: `
function shownDigit(a, b) {
  return Math.pow(a, b) % 10;
}
`,
    },
    {
      name: 'Looks only at the last digit of b, too',
      js: `
function shownDigit(a, b) {
  let digit = 1;
  for (let i = 0; i < b % 10; i++) digit = digit * (a % 10) % 10;
  return digit;
}
`,
    },
    {
      name: 'Turns b = 0 into four factors',
      js: `
function shownDigit(a, b) {
  let digit = 1;
  for (let i = 0; i < (b % 4 || 4); i++) digit = digit * (a % 10) % 10;
  return digit;
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping 0 factors instead of 4', text: '8 can be divided by 4, so `b % 4` is 0. But no factor at all would show a 1, and 12 to the power of 8 ends with a 6. The end of a round is place 4, not place 0.', wrong: 'Takes no factor at all when b can be divided by 4', shows: { a: 2, b: 4 } },
    { title: 'Working out the power first', text: '3 to the power of 35 has 17 digits. JavaScript and every `double` keep only about 16 of them exactly, so the last one is made up. In Java and C++ whole numbers of 64 bits overflow soon after.', wrong: 'Works out the whole power as a decimal number', shows: { a: 13, b: 17 } },
    { title: 'Shortening b like a', text: 'For the factor the last digit is enough, for the exponent it is not. The digits go round in steps of four, not of ten. 3 to the power of 10 ends with a 9, not with a 1.', wrong: 'Looks only at the last digit of b, too', shows: { a: 3, b: 10 } },
    { title: 'Forgetting the exponent 0', text: 'Zero is the one number that 4 divides without a full round before it. Without a case of its own, 5 to the power of 0 comes out as 5.', wrong: 'Turns b = 0 into four factors', shows: { a: 5, b: 0 } },
    { title: 'Reading b as a 32-bit number', text: 'In Java and C++ an `int` ends at about 2.1 billion, and `b` can be far larger. In a loop with an `int` counter the program then never comes to an end.' },
  ],
  questions: [
    { q: 'Why does the last digit repeat every four steps?', a: 'A number and its fifth power always differ by a multiple of 10. The difference can be divided by 2, because both are odd or both are even. And it can be divided by 5, because a fifth power leaves the same rest by 5 as the number itself.' },
    { q: 'Which digits have a shorter round?', a: '0, 1, 5 and 6 stay the same from the first factor on. 4 changes between 4 and 6, and 9 between 9 and 1. Only 2, 3, 7 and 8 need all four steps.' },
    { q: 'How do I get the last two digits?', a: 'Keep the remainder by 100 instead of 10. From the second factor on the last two digits repeat after 20 steps at the latest. Writing down the row until something comes back finds this without knowing it.' },
    { q: 'Can the first digit be found in the same way?', a: 'No, because the first digit depends on everything behind it. There logarithms help: the part after the decimal point of `b · log10(a)` says how the number begins. But a `double` has only about 16 digits, and for the largest `b` here hardly any of them are left after the point.' },
    { q: 'What if the rest by another number is wanted?', a: 'Then the length of the round depends on that number and can be as long as the number itself. Halving the exponent and squaring takes a few dozen steps for any of them. But if the number is larger than about 95 million, the products need BigInt in JavaScript, and from about 3 billion on more than 64 bits in Java and C++.' },
  ],
  related: ['power-by-halving'],
}
