const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (digits) => [...digits].reduce((sum, d) => sum + Number(d), 0)
const many = (k) => (k === 1 ? '1 square' : `${k} squares`)

// All rounds below each other, one row of digits for each
const rounds = (rows, tone = {}) => ({ rows: rows.map((digits) => [...digits]), tone })
// A tray with two rows of nine places
const spots = (from, to) => range(from, to).map((i) => [Math.floor(i / 9), i % 9])
const tray = (tones) => ({ rows: [Array(9).fill(''), Array(9).fill('')], tone: Object.fromEntries(Object.entries(tones).map(([name, [from, to]]) => [name, spots(from, to)])) })
const places = (tone) => ({ rows: [[9, 99, 999], [1, 1, 1]], left: ['nines', 'left over'], top: ['10', '100', '1000'], tone })
const NINES = [[0, 0], [0, 1], [0, 2]], ONES = [[1, 0], [1, 1], [1, 2]]

export default {
  rank: 650,
  title: 'Sum of digits until one is left',
  known: ['digital root', 'casting out nines'],
  also: ['add digits', 'repeated digit sum', 'sum of the digits of the sum'],
  level: 'easy',
  sections: ['number-theory'],
  tags: ['maths', 'digit by digit', 'remainders'],
  topics: [],
  about: 'Add up the digits of a number, then the digits of the sum, and so on, until a single digit is left.',

  task: [
    'Every phone number has a lucky digit. Add up all its digits. If the sum has more than one digit, add up the digits of the sum, and go on like that until a single digit is left.',
    'You get the number as a text `digits`, because it can be very long and may begin with zeros. Return its lucky digit.',
  ],
  call: {
    name: 'luckyDigit',
    takes: { digits: { type: 'string', label: 'Number', letters: '0-9', lettersSay: 'only the digits 0 to 9', least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { digits: '795086' }, out: 8, why: '7 + 9 + 5 + 0 + 8 + 6 is 35. That has two digits, so go on: 3 + 5 is 8.' },
    { in: { digits: '199' }, out: 1, why: '1 + 9 + 9 is 19, 1 + 9 is 10, and 1 + 0 is 1. Three rounds are needed here.' },
    { in: { digits: '18' }, out: 9, why: '1 + 8 is 9, and 9 is a single digit.' },
    { in: { digits: '0' }, out: 0, why: 'There is only one digit from the start, so nothing has to be added.' },
  ],
  limits: [
    { is: '1 to 100,000 digits', so: 'Such a number fits into no number type of a fixed size. But its digit sum is at most 900,000, and the next one is below 54.' },
  ],
  hints: [
    'The task tells you what to do, round by round. When exactly do you stop?',
    'Try a few numbers with a 9 in them, such as 795 and 75. What does the 9 change?',
    'Lay out 10 things in rows of nine. How many are left over? And how many with 100 things, or with 1,000?',
  ],
  asks: {
    views: { rounds: { type: 'grid', label: 'the number, and each sum below it' } },
    *steps() {
      yield { say: 'You get a number as a row of digits. It may be far too long to calculate with.', rounds: rounds(['795086']) }
      yield { say: 'Add up all six digits: 7 + 9 + 5 + 0 + 8 + 6 is 35.', rounds: rounds(['795086', '35'], { now: range(0, 6).map((i) => [0, i]), pair: [[1, 0], [1, 1]] }) }
      yield { say: '35 is not the answer yet, because it still has two digits.', rounds: rounds(['795086', '35'], { bad: [[1, 0], [1, 1]] }) }
      yield { say: '3 + 5 is 8. One digit is left, so return 8.', rounds: rounds(['795086', '35', '8'], { pair: [[1, 0], [1, 1]], good: [[2, 0]] }) }
    },
  },
  cases: [
    { name: 'A single digit', in: { digits: '7' } },
    { name: 'Only zeros', in: { digits: '000' } },
    { name: 'Zeros in front', in: { digits: '0049' } },
    { name: 'Only nines', in: { digits: '99999' } },
    { name: 'A one and many zeros', in: { digits: '1000000000' } },
    { name: 'The smallest with four rounds', in: { digits: '19999999999999999999999' } },
    { name: 'Too long for 64 bits', in: { digits: '98765432109876543210123' } },
    { name: 'Too long, and nine divides it', in: { digits: '314159265358979323846264338' } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ digits: r.word(n, r.chance(0.3) ? '0189' : '0123456789') }),
  worst: (n) => ({ digits: '9'.repeat(n - 1) + '8' }),

  approaches: [
    {
      id: 'add-round-after-round',
      name: 'Add up round after round',
      time: 'O(d)', space: 'O(1)',
      cost: 'd is the number of digits. The first round adds them all. After that at most three more rounds follow, with six digits or fewer. The C++ version also copies the text once.',
      idea: ['Do what the task says. Add up the digits. As long as the sum has more than one digit, take it as the new number and begin again.'],
      right: 'Each round is the rule of the task, and the loop ends exactly when a single digit is left. It does end: a number with two or more digits is always larger than the sum of its digits, so the numbers keep getting smaller.',
      use: 'When you want the sums on the way as well, or when nobody is going to ask for the reason behind a shorter way.',
      views: { rounds: { type: 'grid', label: 'the number, and each sum below it' } },
      *steps({ digits }) {
        const rows = [digits]
        while (rows.at(-1).length > 1) {
          const now = rows.at(-1), r = rows.length - 1
          let sum = 0
          for (let i = 0; i < now.length; i++) {
            sum += Number(now[i])
            yield { at: 'add', say: i ? `${sum - Number(now[i])} + ${now[i]} is ${sum}.${now[i] === '0' ? ' A 0 adds nothing.' : ''}` : `Round ${r + 1}: begin with the ${now[i]}.`, vars: { sum }, rounds: rounds(rows, { kept: range(0, i).map((k) => [r, k]), now: [[r, i]] }) }
          }
          rows.push(String(sum))
          yield { at: 'again', say: `The digits of ${now} add up to ${sum}. ${sum > 9 ? 'That is more than one digit, so do the same with it.' : 'That is a single digit.'}`, vars: { sum }, rounds: rounds(rows, { now: [...String(sum)].map((_, k) => [r + 1, k]) }) }
        }
        yield { at: 'end', say: rows.length === 1 ? `${digits} is a single digit already, so nothing has to be added.` : `One digit is left. The answer is ${rows.at(-1)}, after ${rows.length === 2 ? 'one round' : `${rows.length - 1} rounds`}.`, vars: {}, rounds: rounds(rows, { good: [[rows.length - 1, 0]] }) }
        return Number(rows.at(-1))
      },
      code: {
        python: `
def lucky_digit(digits):
    while len(digits) > 1:
        total = 0
        for d in digits:
            total += int(d)                  #@ add
        digits = str(total)                  #@ again
    return int(digits)                       #@ end
`,
        js: `
function luckyDigit(digits) {
  while (digits.length > 1) {
    let sum = 0;
    for (const d of digits) {
      sum += Number(d);                      //@ add
    }
    digits = String(sum);                    //@ again
  }
  return Number(digits);                     //@ end
}
`,
        java: `
class Solution {
  static int luckyDigit(String digits) {
    while (digits.length() > 1) {
      int sum = 0;
      for (int i = 0; i < digits.length(); i++) {
        sum += digits.charAt(i) - '0';       //@ add
      }
      digits = String.valueOf(sum);          //@ again
    }
    return digits.charAt(0) - '0';           //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int luckyDigit(string digits) {
  while (digits.size() > 1) {
    int sum = 0;
    for (char d : digits) {
      sum += d - '0';                        //@ add
    }
    digits = to_string(sum);                 //@ again
  }
  return digits[0] - '0';                    //@ end
}
`,
      },
    },
    {
      id: 'leave-out-full-nines',
      name: 'Leave out full rows of nine',
      time: 'O(d)', space: 'O(1)',
      cost: 'One walk over the d digits, with one addition and at most one subtraction each. The number in hand is never larger than 18.',
      idea: [
        'Lay out 10 things in rows of nine: one full row, and 1 is left over. With 100 things 99 fill the rows and again 1 is left, and with 1,000 it is 999 and 1. So without the nines, a 10 is worth just as much as a 1. That is what adding up the digits does: it throws away nothing but full nines.',
        'So you may throw them away earlier. Put the digits on a tray with rows of nine, one after the other. As soon as the second row begins, take the full first row away. What lies there at the end is the lucky digit.',
      ],
      right: [
        'A digit such as the 5 in 5,000 stands for 5 · 999 and 5 more. So a number and its digit sum differ only by full nines. The same goes for the next sum, and for what lies on the tray.',
        'So the lucky digit and the tray differ only by full nines too. Both are at most 9, so they can only differ if one is 0 and the other 9. That cannot be: as soon as there is a digit above 0, neither a sum nor the tray gets back to 0, because a row is taken away only when something lies behind it.',
      ],
      use: 'When the digits come in one by one, or when you do it in your head: cross out each 9, and each pair that makes 9, before you add anything. If you crossed something out and nothing or only zeros are left, the answer is 9.',
      views: { places: { type: 'grid', label: 'what 10, 100 and 1000 leave over' }, digits: { type: 'row', label: 'number', index: false }, tray: { type: 'grid', label: 'the tray, nine squares to a row' } },
      *steps({ digits }) {
        const row = (i) => ({ cells: digits, tone: i === undefined ? {} : { gone: range(0, i), now: [i] } })
        yield { at: 'begin', say: 'Before the first digit, look at 10 squares. They fill one row of nine, and 1 is left over.', vars: {}, places: places({ gone: [NINES[0]], good: [ONES[0]] }), digits: row(), tray: tray({ gone: [0, 9], good: [9, 10] }) }
        yield { at: 'begin', say: '100 squares fill rows with 99 and leave 1. 1000 squares leave 1 as well. So without full nines, 10, 100 and 1000 are all worth 1.', vars: {}, places: places({ gone: NINES, good: ONES }), tray: tray({}) }
        let rest = 0
        for (let i = 0; i < digits.length; i++) {
          const d = Number(digits[i]), before = rest, zeros = digits.length - 1 - i
          rest += d
          yield { at: 'add', say: d === 0 ? `A 0 brings nothing. There ${rest === 1 ? 'is' : 'are'} still ${many(rest)}.` : `${i === 0 && zeros ? `The ${d} stands for ${(d * 10 ** zeros).toLocaleString('en-US')}. Without full nines that is worth ${d}: ${many(d)}.` : `${d} comes on the tray: ${before} + ${d} is ${rest}.`}${rest > 9 ? ' The second row has begun.' : ''}`, vars: { d, rest }, places: places({}), digits: row(i), tray: tray({ pair: [0, before], now: [before, rest] }) }
          if (rest > 9) {
            rest -= 9
            yield { at: 'nine', say: d === 9 ? `Take the full row of nine away. ${many(rest)}, just as before: a 9 never changes anything.` : `Take the full row of nine away. ${many(rest)} ${rest === 1 ? 'is' : 'are'} left.`, vars: { d, rest }, tray: tray({ good: [0, rest] }) }
          }
        }
        yield { at: 'end', say: `All digits are in, and ${many(rest)} ${rest === 1 ? 'lies' : 'lie'} on the tray. The answer is ${rest}.${rest === 9 ? ' The row is full, but nothing lies behind it, so it stays.' : ''}`, vars: { rest }, digits: { cells: digits, tone: { gone: range(0, digits.length) } }, tray: tray({ good: [0, rest] }) }
        return rest
      },
      code: {
        python: `
def lucky_digit(digits):
    rest = 0                                 #@ begin
    for d in digits:
        rest += int(d)                       #@ add
        if rest > 9:
            rest -= 9                        #@ nine
    return rest                              #@ end
`,
        js: `
function luckyDigit(digits) {
  let rest = 0;                              //@ begin
  for (const d of digits) {
    rest += Number(d);                       //@ add
    if (rest > 9) {
      rest -= 9;                             //@ nine
    }
  }
  return rest;                               //@ end
}
`,
        java: `
class Solution {
  static int luckyDigit(String digits) {
    int rest = 0;                            //@ begin
    for (int i = 0; i < digits.length(); i++) {
      rest += digits.charAt(i) - '0';        //@ add
      if (rest > 9) {
        rest -= 9;                           //@ nine
      }
    }
    return rest;                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int luckyDigit(const string& digits) {
  int rest = 0;                              //@ begin
  for (char d : digits) {
    rest += d - '0';                         //@ add
    if (rest > 9) {
      rest -= 9;                             //@ nine
    }
  }
  return rest;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up the digits only once',
      js: `
function luckyDigit(digits) {
  return [...digits].reduce((sum, d) => sum + Number(d), 0);
}
`,
    },
    {
      name: 'Gives 0 when nine divides the number',
      js: `
function luckyDigit(digits) {
  return [...digits].reduce((rest, d) => (rest + Number(d)) % 9, 0);
}
`,
    },
    {
      name: 'Adds up twice and stops there',
      js: `
function luckyDigit(digits) {
  const add = (text) => [...text].reduce((sum, d) => sum + Number(d), 0);
  return add(String(add(digits)));
}
`,
    },
    {
      name: 'Turns the whole text into one number first',
      js: `
function luckyDigit(digits) {
  const n = Number(digits);
  return n === 0 ? 0 : 1 + ((n - 1) % 9);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the first sum', text: 'For short numbers such as 24 one round is enough, so this mistake is easy to overlook. 795086 gives 35, and that has two digits.', wrong: 'Adds up the digits only once', shows: { digits: '795086' } },
    { title: 'Believing that two rounds are always enough', text: '199 becomes 19, then 10, and only then 1. Use a loop that asks for the number of digits, not a fixed number of rounds.', wrong: 'Adds up twice and stops there', shows: { digits: '199' } },
    { title: 'Taking the remainder by 9 as it is', text: '18 leaves the remainder 0, but its lucky digit is 9. A sum of digits is 0 only when all digits are 0. So a remainder of 0 has to become 9, except for the number 0 itself.', wrong: 'Gives 0 when nine divides the number', shows: { digits: '18' } },
    { title: 'Reading the text as one number', text: 'A `double` keeps about 16 digits and a 64-bit number 18. Everything longer gets rounded or does not fit at all. Work with the digits one by one.' },
  ],
  questions: [
    { q: 'Is there a formula for a normal number n?', a: 'Yes: 0 for `n` = 0, else `1 + (n - 1) % 9`. Going one down before the remainder and one up after it turns the results 0 to 8 into 1 to 9, and that is just what is needed.' },
    { q: 'Why nine and not some other number?', a: 'Because we write numbers with ten digits, and nine is one less than ten. If you count in groups of 8, the same trick works with seven: there 10 stands for eight things, a seven and 1 more.' },
    { q: 'What is this good for?', a: 'For checking a sum or a product by hand. Take the lucky digits of both numbers, add or multiply them, and take the lucky digit of that. If it differs from the lucky digit of your result, there is a mistake. Two digits that were swapped are not noticed, though.' },
    { q: 'How many rounds can it take?', a: 'Up to 22 digits never more than three, up to 100,000 digits never more than four. The smallest number that needs four rounds is a 1 with 22 nines behind it: it becomes 199, 19, 10 and 1.' },
  ],
  related: ['does-the-digit-square-sum-reach-one', 'numbers-with-a-given-digit-sum', 'last-digit-of-a-power'],
}
