const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 673,
  title: 'Add one to a row of digits',
  also: ['plus one', 'increment a number stored as an array of digits', 'add one to a large integer'],
  level: 'easy',
  tags: ['digit by digit', 'simulation'],
  topics: ['arrays'],
  about: 'A number is written as a list of its digits. Count on by one and give the digits of the next number.',

  task: [
    'The counter of an old car shows how far it has been driven. It is made of wheels with the digits 0 to 9. You get what it shows as a list `digits`, with the first digit in front: 407 is `[4, 0, 7]`.',
    'The car drives one more kilometre. Return the digits that the counter shows now. If all wheels stand on 9, a real counter would jump back to zero. This one gets a new wheel in front.',
    'The number can be far too long for any number type. No number but 0 itself begins with a 0. You may change the list.',
  ],
  call: {
    name: 'driveOn',
    takes: { digits: { type: 'int[]', label: 'Digits', min: 0, max: 9, least: 1, upTo: 100000, most: 9 } },
    gives: 'int[]',
    valid: ({ digits }) => (digits.length > 1 && digits[0] === 0 ? 'Digits: only the number 0 may begin with a 0.' : undefined),
  },
  examples: [
    { in: { digits: [3, 8, 1, 9, 9] }, out: [3, 8, 2, 0, 0], why: 'The two 9s turn on to 0, and the wheel before them goes from 1 to 2. The 3 and the 8 do not move.' },
    { in: { digits: [4, 0, 7] }, out: [4, 0, 8], why: 'The usual case: only the last wheel moves.' },
    { in: { digits: [9, 9, 9] }, out: [1, 0, 0, 0], why: 'All wheels turn on to 0, and a new one with a 1 comes in front. The answer has one digit more.' },
    { in: { digits: [0] }, out: [1], why: 'A brand new car drives its first kilometre.' },
  ],
  limits: [
    { is: '1 to 100,000 digits', so: 'A 64-bit number ends after 19 digits. So work on the row itself and do not make a number out of it.' },
    { is: 'Each digit from 0 to 9', so: 'Adding 1 gives 10 at most. So never more than a 1 is handed on to the next wheel.' },
  ],
  hints: [
    'Write down a few steps of such a counter: 128, 129, 130. And 1998, 1999, 2000. Which wheels move, and which stay?',
    'Begin at the last digit. What happens to a 9, and what to any other digit? After which of the two are you finished?',
    'Every 9 at the end turns into a 0. The first digit before them that is no 9 gets one more, and nothing in front of it changes. What is left to do if there is no such digit?',
  ],
  asks: {
    views: { before: { type: 'row', label: 'before', index: false }, after: { type: 'row', label: 'one kilometre later', index: false } },
    *steps({ digits }) {
      const out = [3, 8, 2, 0, 0]
      const draw = (say, after = Array(5).fill(''), a = {}, b = {}) => ({ say, before: { cells: digits, tone: a }, after: { cells: after, tone: b } })
      yield draw('The counter shows 38,199. Each wheel has one digit.')
      yield draw('One more kilometre: the last wheel stands on 9 and turns on to 0. That pushes the wheel in front of it.', ['', '', '', '', 0], { now: [4] }, { now: [4] })
      yield draw('A 10 on one wheel does not exist. Every wheel has only the digits 0 to 9.', ['', '', '', '', 10], { now: [4] }, { bad: [4] })
      yield draw('The next number is 38,200.', out, { pair: [2, 3, 4] }, { good: [2, 3, 4] })
      yield draw('The answer is a list of digits again, with the first one in front.', out, {}, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'A single 9', in: { digits: [9] }, breaks: 'Code that has no new wheel when all digits are 9.', catches: ['Adds 1 to the last digit and lets a 10 stand there', 'Has no new wheel when all digits are 9'] },
    { name: 'A single 8', in: { digits: [8] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A 9 at the front stays', in: { digits: [9, 9, 0] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A 9 in the middle stays', in: { digits: [2, 9, 4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All but the first are 9', in: { digits: [1, 9, 9, 9] }, breaks: 'Code that hands the 1 on once and no further.', catches: ['Adds 1 to the last digit and lets a 10 stand there', 'Hands the 1 on once and no further'] },
    { name: 'A 0 before the 9', in: { digits: [5, 0, 9] }, breaks: 'Code that adds 1 to the last digit and lets a 10 stand there.', catches: ['Adds 1 to the last digit and lets a 10 stand there'] },
    { name: 'Too long for 53 bits', in: { digits: [9, 0, 0, 7, 1, 9, 9, 2, 5, 4, 7, 4, 0, 9, 9, 2] }, breaks: 'Code that makes a number of the digits, adds 1 and splits it again.', catches: ['Makes a number of the digits, adds 1 and splits it again'] },
    { name: 'Too long for 64 bits', in: { digits: [1, 8, 4, 4, 6, 7, 4, 4, 0, 7, 3, 7, 0, 9, 5, 5, 1, 6, 1, 5] }, breaks: 'Code that makes a number of the digits, adds 1 and splits it again.', catches: ['Makes a number of the digits, adds 1 and splits it again'] },
    { name: 'Thirty digits', in: { digits: [7, 3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4, 6, 2, 6, 4, 3, 3, 8, 9, 9] }, breaks: 'Code that hands the 1 on once and no further, or that adds 1 to the last digit and lets a 10 stand there.', catches: ['Adds 1 to the last digit and lets a 10 stand there', 'Hands the 1 on once and no further', 'Makes a number of the digits, adds 1 and splits it again'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that hands the 1 on once and no further, or that adds 1 to the last digit and lets a 10 stand there.', catches: ['Adds 1 to the last digit and lets a 10 stand there', 'Hands the 1 on once and no further', 'Makes a number of the digits, adds 1 and splits it again'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that has no new wheel when all digits are 9.', catches: ['Adds 1 to the last digit and lets a 10 stand there', 'Hands the 1 on once and no further', 'Has no new wheel when all digits are 9', 'Makes a number of the digits, adds 1 and splits it again'] },
  ],
  random: (r, n = r.int(1, 8)) => { const nines = r.chance(0.6) ? r.int(0, n) : 0; return { digits: r.list(n, (i) => (i >= n - nines ? 9 : i === 0 ? r.int(1, 9) : r.int(0, 9))) } },
  worst: (n) => ({ digits: Array(n).fill(9) }),

  approaches: [
    {
      id: 'carry-to-the-front',
      name: 'Add as on paper, up to the front',
      time: 'O(n)', space: 'O(n)',
      cost: 'One small addition for each digit, also for those that do not change. The result is a second list.',
      idea: [
        'Do it as on paper. Begin at the last digit and add 1. If the sum is 10, write a 0 and carry a 1 to the next digit. If not, write the sum and carry nothing.',
        'Go on like this up to the first digit. If there is still a 1 to carry then, it becomes a new digit in front.',
      ],
      right: 'Each place takes in what the place behind it hands on, and a full ten is handed on as a 1. That does not change the value: ten ones are one ten, ten tens are one hundred. So the written digits and the carry together are always the old number plus one.',
      use: 'When a second number is added, long or short, such as 75. Begin with a carry of 0 and add its digits place by place, as on paper. Then too, never more than a 1 is carried.',
      views: { carry: { type: 'row', label: 'carry that comes in', index: false }, digits: { type: 'row', label: 'digits, with a free place in front', index: false }, result: { type: 'row', label: 'result', index: false } },
      *steps({ digits }) {
        const n = digits.length, result = Array(n + 1).fill(''), carries = Array(n + 1).fill(''), shown = ['', ...digits]
        let carry = 1
        carries[n] = 1
        yield { at: 'begin', say: 'One kilometre more: a 1 comes in at the last digit.', vars: { carry }, carry: { cells: carries, tone: { now: [n] } }, digits: { cells: shown }, result: { cells: result } }
        for (let i = n - 1; i >= 0; i--) {
          const sum = digits[i] + carry, came = carry
          result[i + 1] = sum % 10
          carry = sum > 9 ? 1 : 0
          carries[i] = carry
          yield {
            at: 'add', say: `${digits[i]} + ${came} = ${sum}. ${carry ? 'Write 0 and carry 1 to the next wheel.' : `Write ${sum}, nothing to carry.`}${!came ? ' This wheel does not move.' : ''}`,
            vars: { carry },
            carry: { cells: carries, tone: { pair: [i + 1], now: [i] } }, digits: { cells: shown, at: { i: i + 1 }, tone: { now: [i + 1] } }, result: { cells: result, tone: { kept: range(i + 2, n + 1), now: [i + 1] } },
          }
        }
        const answer = result.slice(1)
        if (carry) {
          result[0] = 1
          answer.unshift(1)
          yield { at: 'front', say: 'All digits are done, and a 1 is still to be carried. It becomes a new wheel in front.', vars: { carry }, carry: { cells: carries, tone: { pair: [0] } }, digits: { cells: shown }, result: { cells: result, tone: { kept: range(1, n + 1), now: [0] } } }
        }
        yield { at: 'end', say: `The counter shows ${answer.join('')} now.`, vars: { carry }, carry: { cells: carries }, digits: { cells: shown }, result: { cells: result, tone: { good: range(carry ? 0 : 1, n + 1) } } }
        return answer
      },
      code: {
        python: `
def drive_on(digits):
    result = []
    carry = 1                          #@ begin
    for digit in reversed(digits):
        total = digit + carry          #@ add
        result.append(total % 10)      #@ add
        carry = total // 10            #@ add
    if carry:
        result.append(1)               #@ front
    result.reverse()                   #@ end
    return result                      #@ end
`,
        js: `
function driveOn(digits) {
  const result = [];
  let carry = 1;                             //@ begin
  for (let i = digits.length - 1; i >= 0; i--) {
    const sum = digits[i] + carry;           //@ add
    result.push(sum % 10);                   //@ add
    carry = sum > 9 ? 1 : 0;                 //@ add
  }
  if (carry) {
    result.push(1);                          //@ front
  }
  return result.reverse();                   //@ end
}
`,
        java: `
class Solution {
  static int[] driveOn(int[] digits) {
    int n = digits.length;
    int[] result = new int[n + 1];
    int carry = 1;                           //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int sum = digits[i] + carry;           //@ add
      result[i + 1] = sum % 10;              //@ add
      carry = sum / 10;                      //@ add
    }
    if (carry == 1) {
      result[0] = 1;                         //@ front
      return result;
    }
    return java.util.Arrays.copyOfRange(result, 1, n + 1);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> driveOn(vector<int>& digits) {
  vector<int> result;
  int carry = 1;                             //@ begin
  for (int i = (int)digits.size() - 1; i >= 0; i--) {
    int sum = digits[i] + carry;             //@ add
    result.push_back(sum % 10);              //@ add
    carry = sum / 10;                        //@ add
  }
  if (carry) {
    result.push_back(1);                     //@ front
  }
  reverse(result.begin(), result.end());     //@ end
  return result;                             //@ end
}
`,
      },
    },
    {
      id: 'stop-at-the-first-non-nine',
      name: 'Stop at the first digit that is no 9',
      time: 'O(n)', space: 'O(n)',
      cost: 'Only the 9s at the end and one more digit are touched. A row of 9s is the worst case: all n digits change, and a new list with one more digit is made.',
      idea: [
        'Watch the wheels of a real counter. Most of the time only the last one moves. A wheel on 9 turns on to 0 and pushes the one in front of it. Any other wheel moves up by one, and then **everything stands still**.',
        'So walk from the end. As long as there is a 9, make it a 0. At the first digit that is no 9, add 1 and stop at once. What lies in front is right already.',
        'If the walk comes to the front without stopping, all digits were 9 and are 0 now. Then a 1 comes in front of them. This way works inside the given list and changes it.',
      ],
      right: 'As long as there are 9s, a 1 is handed on, just as on paper. A digit below 9 takes this 1 in without getting to 10, so it hands nothing on. From there to the front every digit would get a 0 added, and that changes nothing. So stopping leaves nothing out.',
      use: 'For counting on by one, always. It is short, and it touches one or two digits in most cases.',
      views: { digits: { type: 'row', label: 'digits' } },
      *steps({ digits }) {
        const row = [...digits], n = row.length
        let ids = range(0, n).map((i) => `d${i}`)
        yield { at: 'begin', say: `The counter shows ${row.join('')}. Begin at the last wheel.`, vars: {}, digits: { cells: row, ids } }
        for (let i = n - 1; i >= 0; i--) {
          if (row[i] < 9) {
            row[i]++
            yield { at: 'stop', say: `Place ${i} holds a ${row[i] - 1}, no 9. It becomes ${row[i]}, and nothing is handed on. ${i === 0 ? 'Finished.' : `Finished: ${i === 1 ? 'the digit in front stays as it is' : `the ${i} digits in front stay as they are`}.`}`, vars: { i }, digits: { cells: row, ids, at: { i }, tone: { gone: range(0, i), kept: range(i + 1, n), now: [i] } } }
            yield { at: 'stop', say: `The counter shows ${row.join('')} now.`, vars: { i }, digits: { cells: row, ids, tone: { good: range(0, n) } } }
            return row
          }
          row[i] = 0
          yield { at: 'turn', say: `Place ${i} holds a 9. It turns on to 0 and pushes ${i ? 'the wheel in front of it' : 'against the front, but there is no wheel any more'}.`, vars: { i }, digits: { cells: row, ids, at: { i }, tone: { kept: range(i + 1, n), now: [i] } } }
        }
        const longer = [1, ...row]
        ids = ['new', ...ids]
        yield { at: 'grow', say: `All digits were 9. A new wheel with a 1 comes in front: ${longer.join('')}.`, vars: {}, digits: { cells: longer, ids, tone: { good: range(0, n + 1), now: [0] } } }
        return longer
      },
      code: {
        python: `
def drive_on(digits):
    for i in range(len(digits) - 1, -1, -1):   #@ begin
        if digits[i] < 9:
            digits[i] += 1                     #@ stop
            return digits                      #@ stop
        digits[i] = 0                          #@ turn
    return [1] + digits                        #@ grow
`,
        js: `
function driveOn(digits) {
  for (let i = digits.length - 1; i >= 0; i--) {   //@ begin
    if (digits[i] < 9) {
      digits[i]++;                                 //@ stop
      return digits;                               //@ stop
    }
    digits[i] = 0;                                 //@ turn
  }
  return [1, ...digits];                           //@ grow
}
`,
        java: `
class Solution {
  static int[] driveOn(int[] digits) {
    for (int i = digits.length - 1; i >= 0; i--) {   //@ begin
      if (digits[i] < 9) {
        digits[i]++;                                 //@ stop
        return digits;                               //@ stop
      }
      digits[i] = 0;                                 //@ turn
    }
    int[] longer = new int[digits.length + 1];       //@ grow
    longer[0] = 1;                                   //@ grow
    return longer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> driveOn(vector<int>& digits) {
  for (int i = (int)digits.size() - 1; i >= 0; i--) {   //@ begin
    if (digits[i] < 9) {
      digits[i]++;                                 //@ stop
      return digits;                               //@ stop
    }
    digits[i] = 0;                                 //@ turn
  }
  digits.insert(digits.begin(), 1);                //@ grow
  return digits;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds 1 to the last digit and lets a 10 stand there',
      js: `
function driveOn(digits) {
  digits[digits.length - 1]++;
  return digits;
}
`,
    },
    {
      name: 'Hands the 1 on once and no further',
      js: `
function driveOn(digits) {
  const last = digits.length - 1;
  digits[last]++;
  if (digits[last] === 10) {
    digits[last] = 0;
    if (last === 0) return [1, 0];
    digits[last - 1]++;
  }
  return digits;
}
`,
    },
    {
      name: 'Has no new wheel when all digits are 9',
      js: `
function driveOn(digits) {
  for (let i = digits.length - 1; i >= 0; i--) {
    if (digits[i] < 9) {
      digits[i]++;
      return digits;
    }
    digits[i] = 0;
  }
  return digits;
}
`,
    },
    {
      name: 'Makes a number of the digits, adds 1 and splits it again',
      js: `
function driveOn(digits) {
  const next = Number(digits.join('')) + 1;
  return next.toLocaleString('en-US', { useGrouping: false }).split('').map(Number);
}
`,
    },
  ],
  mistakes: [
    { title: 'A 10 in one place', text: 'Adding 1 to the last digit is right nine times out of ten, and that is why the mistake is easy to miss. After a 9 the place has to become 0, and the next one gets the 1.', wrong: 'Adds 1 to the last digit and lets a 10 stand there', shows: { digits: [1, 9] } },
    { title: 'Handing on only once', text: 'The wheel in front can stand on 9 as well. Then it has to turn on to 0 too, and so on. This calls for a loop, not for a single `if`.', wrong: 'Hands the 1 on once and no further', shows: { digits: [1, 9, 9] } },
    { title: 'The row does not grow', text: 'After 999 comes 1000, with one digit more. Without the last line of the solution the counter falls back to 000.', wrong: 'Has no new wheel when all digits are 9', shows: { digits: [9, 9] } },
    { title: 'Making a number of it', text: 'In JavaScript numbers are exact only up to about 16 digits. Add 1 to 9,007,199,254,740,992, and you get 9,007,199,254,740,992 again: the counter stands still. In Java the largest whole number type ends within 19 digits, in C++ within 20.' },
  ],
  questions: [
    { q: 'How many wheels move on average?', a: 'Hardly more than one. On the way from 0 to 1,000,000 the last wheel turns a million times, the next one a hundred thousand times, and so on: 1,111,111 turns in all. That is about 1.11 for each kilometre, however long the counter is.' },
    { q: 'Then why does it say O(n) and not O(1)?', a: 'O(n) speaks about the worst input, and that is a row of 9s, where every digit changes. If you start at 0 and count on many times, the average for each step is O(1).' },
    { q: 'How do I take one away?', a: 'The other way round: every 0 at the end becomes a 9, and the first digit that is no 0 gets one less. If that leaves a 0 in front, as in 1000 − 1, the first digit goes, unless it is the only one.' },
    { q: 'Why do some programs store the last digit first?', a: 'Because a list grows cheaply at its end, but not at its front. If the last digit stands first, the new wheel is just appended. Many libraries for huge numbers do it like this.' },
    { q: 'Python has numbers of any length. Why not use them?', a: 'For a few hundred digits that is fine. But from 4,300 digits on, Python refuses to turn such a text into a number unless you raise the limit, and the conversion alone takes far longer than the walk along the 9s.' },
    { q: 'Does it work in other number systems?', a: 'Yes. Only the highest digit changes. In base two every 1 at the end becomes 0, and the first 0 before them becomes 1.' },
  ],
  related: ['add-numbers-written-as-lists', 'next-larger-arrangement', 'multiply-two-long-numbers'],
}
