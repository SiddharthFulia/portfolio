const digitsOf = (n) => String(n).split('').map(Number)
const press = (n) => digitsOf(n).reduce((sum, d) => sum + d * d, 0)
// All numbers the toy shows until one comes back, and the place where it comes back
const walk = (n) => { const shown = [n]; while (true) { const x = press(shown.at(-1)), i = shown.indexOf(x); if (i >= 0) return { shown, back: i }; shown.push(x) } }
const reaches = (n) => walk(n).shown.at(-1) === 1
const sum = (n) => digitsOf(n).map((d) => `${d} · ${d}`).join(' + ')

// The circle on the right, and the way into it on the left in rows of four
// (a long way needs the room of a phone: then the circle is a flat one of two rows, and the way winds above it)
const picture = ({ shown, back }) => {
  const ring = shown.slice(back), pos = [], flat = ring.length > 1 && back > 2, R = ring.length > 1 ? 1.35 : 0
  ring.forEach((_, k) => { const turn = Math.PI * (1 + (2 * k) / ring.length); pos[back + k] = flat ? (k < 4 ? [k, 0] : [7 - k, 1]) : [R + R * Math.cos(turn), R * Math.sin(turn)] })
  shown.slice(0, back).reverse().forEach((_, k) => {
    const line = Math.floor((k + 4) / 6), i = (k + 4) % 6
    pos[back - 1 - k] = flat ? [k < 2 ? -1 - k : line % 2 ? i - 2 : 3 - i, k < 2 ? 0 : -line] : k < 4 ? [-1 - k, 0] : [k - 8, -1]
  })
  return { nodes: shown.map(String), edges: shown.map((_, i) => [i, i + 1 < shown.length ? i + 1 : back]), pos }
}

export default {
  rank: 387,
  title: 'Does the digit square sum reach one',
  known: ['happy numbers', "Floyd's cycle finding"],
  also: ['happy number', 'sum of the squares of the digits', 'is it a happy number'],
  level: 'easy',
  sections: ['hashing'],
  tags: ['maths', 'cycle finding', 'fast and slow pointers', 'hash set', 'digit by digit'],
  topics: ['hash-tables', 'linked-lists'],
  about: 'Square the digits of a number, add them up, and repeat. Does the number reach 1, or does it run in a circle?',

  task: [
    'A toy shows a number and has one button. With each press it takes the digits of the number, multiplies each one by itself, adds the results and shows the sum. 23 becomes 4 + 9 = 13, 13 becomes 1 + 9 = 10, and 10 becomes 1. From there on the 1 stays, and a lamp goes on.',
    'With other numbers the lamp never goes on. They come back to a number that was there before and run in a circle for ever. You get the number `n` at the start. Return whether the toy reaches 1 at some time. If it begins with 1, the answer is yes as well.',
  ],
  call: {
    name: 'lampGoesOn',
    takes: { n: { type: 'long', label: 'Number at the start', min: 1, max: 1000000000000000, most: 999 } },
    gives: 'bool',
  },
  examples: [
    { in: { n: 85 }, out: false, why: '85, 89, 145, 42, 20, 4, 16, 37, 58, and then 89 again. The circle has no 1 in it.' },
    { in: { n: 23 }, out: true, why: '23 becomes 13, then 10, then 1.' },
    { in: { n: 7 }, out: true, why: '7 goes up first: 49, 97, 130, 10, 1. A single digit does not mean that the way is over.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'That looks large, but 15 nines give a sum of only 1,215. From the first press on the numbers are small.' },
  ],
  hints: [
    'Press the button by hand for 85 and write down each number. At which moment do you know that 1 will never come?',
    'How large can the number be after one press? So can it go on for ever without any number coming twice?',
    'You can tell a circle without writing anything down. Let two people walk the same way, one of them twice as fast.',
  ],
  asks: {
    views: { way: { type: 'graph', directed: true, label: 'numbers on the display' } },
    *steps({ n }) {
      const way = walk(n), look = picture(way)
      const draw = (say, tone, paths) => ({ say, way: { ...look, tone, ...(paths && { paths }) } })
      yield draw('The toy begins with 85. Its digits are 8 and 5.', { now: [0] })
      yield draw('One press: 8 · 8 + 5 · 5 is 89.', { kept: [0], now: [1] }, { now: [[0, 1]] })
      yield draw('89 becomes 64 + 81 = 145, and that becomes 1 + 16 + 25 = 42.', { kept: [0, 1], now: [2, 3] }, { now: [[1, 2], [2, 3]] })
      yield draw('So it goes on over 20, 4, 16 and 37 to 58.', { kept: [0, 1, 2, 3], now: [4, 5, 6, 7, 8] })
      yield draw('58 becomes 25 + 64 = 89. That number was there before, so everything repeats from here.', { bad: way.shown.map((_, i) => i).slice(way.back) }, { bad: [[8, 1]] })
      yield draw('The circle has no 1. The lamp stays off, so return false.', { bad: way.shown.map((_, i) => i).slice(way.back) })
    },
  },
  cases: [
    { name: 'The lamp is on at once', in: { n: 1 } },
    { name: 'A number inside the circle', in: { n: 4 } },
    { name: 'Zeros add nothing', in: { n: 100 } },
    { name: 'The longest way up to 999 that ends well', in: { n: 356 } },
    { name: 'The longest way into the circle', in: { n: 269 } },
    { name: 'Passes the 7', in: { n: 1112 } },
    { name: 'Seven ones', in: { n: 1111111 } },
    { name: 'Fifteen nines', in: { n: 999999999999999 } },
    { name: 'A one and fifteen zeros', in: { n: 1000000000000000 } },
    { name: 'All digits', in: { n: 123456789012345 } },
  ],
  large: [1000000, 1000000000000000],
  random: (r, n) => { let x = n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 999); if (r.int(0, 1)) while (!reaches(x)) x--; return { n: x } },
  worst: (n) => ({ n: 10 ** Math.max(1, Math.floor(Math.log10(n + 1) + 1e-9)) - 1 }),

  approaches: [
    {
      id: 'write-everything-down',
      name: 'Remember every number',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The first press looks at all digits of n, that is log n. After it the numbers stay below 1,216, and at most 19 more of them come before one repeats.',
      idea: [
        'Press the button and write down each number in a set. If the 1 comes, the lamp goes on. If a number comes that is in the set already, the toy runs in a circle, and the 1 is not in it.',
      ],
      right: 'What comes next depends only on the number that is shown. So once a number comes back, everything after it comes back too, in the same order. If 1 were ahead, it would have come in the first round. And a repeat must come, because there are only finitely many numbers up to 1,215.',
      use: 'As the first idea, and whenever you also want to know the numbers on the way. For the length of the circle, note with each number after how many presses it came. When one repeats, subtract its note from the presses so far.',
      views: { way: { type: 'graph', directed: true, label: 'numbers on the display' }, seen: { type: 'set', label: 'written down' } },
      *steps({ n }) {
        const way = walk(n), look = picture(way), { shown, back } = way, seen = []
        const draw = (at, say, i, tone, mark = {}) => ({ at, say, vars: { n: shown[i] }, way: { ...look, tone: { kept: shown.map((_, k) => k).filter((k) => k < seen.length && k !== i), [tone]: [i] } }, seen: { cells: [...seen], tone: mark } })
        yield draw('begin', `The toy shows ${n}. Press until the 1 comes or a number comes for the second time.`, 0, 'now')
        for (let i = 0; i < shown.length; i++) {
          if (shown[i] === 1) { yield draw('one', 'The toy shows 1, so the lamp goes on. The answer is yes.', i, 'good'); return true }
          seen.push(shown[i])
          const to = i + 1 < shown.length ? i + 1 : back
          yield draw(['note', 'press'], `Write ${shown[i]} down and press: ${sum(shown[i])} is ${shown[to]}.`, to, 'now', { now: [shown[i]] })
        }
        yield draw('circle', `${shown[back]} is written down already. From here on everything repeats, and 1 was not there. The answer is no.`, back, 'bad', { bad: [shown[back]] })
        return false
      },
      code: {
        python: `
def press(n):
    total = 0
    while n > 0:
        n, digit = divmod(n, 10)
        total += digit * digit
    return total

def lamp_goes_on(n):
    seen = set()                             #@ begin
    while n != 1:                            #@ one
        if n in seen:
            return False                     #@ circle
        seen.add(n)                          #@ note
        n = press(n)                         #@ press
    return True                              #@ one
`,
        js: `
function press(n) {
  let total = 0;
  while (n > 0) {
    const digit = n % 10;
    total += digit * digit;
    n = Math.floor(n / 10);
  }
  return total;
}

function lampGoesOn(n) {
  const seen = new Set();                    //@ begin
  while (n !== 1) {                          //@ one
    if (seen.has(n)) return false;           //@ circle
    seen.add(n);                             //@ note
    n = press(n);                            //@ press
  }
  return true;                               //@ one
}
`,
        java: `
import java.util.*;

class Solution {
  static long press(long n) {
    long total = 0;
    while (n > 0) {
      long digit = n % 10;
      total += digit * digit;
      n /= 10;
    }
    return total;
  }

  static boolean lampGoesOn(long n) {
    Set<Long> seen = new HashSet<>();        //@ begin
    while (n != 1) {                         //@ one
      if (seen.contains(n)) return false;    //@ circle
      seen.add(n);                           //@ note
      n = press(n);                          //@ press
    }
    return true;                             //@ one
  }
}
`,
        cpp: `
#include <unordered_set>
using namespace std;

long long press(long long n) {
  long long total = 0;
  while (n > 0) {
    long long digit = n % 10;
    total += digit * digit;
    n /= 10;
  }
  return total;
}

bool lampGoesOn(long long n) {
  unordered_set<long long> seen;             //@ begin
  while (n != 1) {                           //@ one
    if (seen.count(n)) return false;         //@ circle
    seen.insert(n);                          //@ note
    n = press(n);                            //@ press
  }
  return true;                               //@ one
}
`,
      },
    },
    {
      id: 'slow-and-fast',
      name: 'Two toys, one twice as fast',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Two numbers are all that is stored. The slow toy is pressed at most as often as there are different numbers on the way, the fast one twice as often.',
      idea: [
        'Take two toys with the same start. In each round press the first one once and the second one twice. Sooner or later both are in the circle, and the fast one catches up with the slow one from behind.',
        'When they show the same number, look at it. The 1 is a circle too, a very small one: it always becomes 1 again. So if they meet at 1, the lamp is on. If they meet anywhere else, it never goes on.',
      ],
      right: 'Every way ends in a circle, either the 1 alone or a longer one. Inside it the gap between the toys gets smaller by exactly one in each round, so they must meet and cannot jump over each other. Where they meet is a number of the circle, and only one circle has the 1.',
      use: 'When the memory must not grow. The same trick finds circles in linked lists and in any rule that makes the next value from the last one.',
      views: { way: { type: 'graph', directed: true, label: 'numbers on the display' } },
      *steps({ n }) {
        const way = walk(n), look = picture(way), { shown, back } = way
        const after = (i) => (i + 1 < shown.length ? i + 1 : back)
        let slow = 0, fast = 0
        const draw = (at, say, tone) => ({ at, say, vars: { slow: shown[slow], fast: shown[fast] }, way: { ...look, at: { slow, fast }, tone } })
        yield draw('begin', `Both toys begin with ${n}. In a circle the fast one will catch up with the slow one. Where?`, { now: [0] })
        do {
          const a = slow, b = fast, middle = after(fast)
          slow = after(slow); fast = after(middle)
          const round = shown.length - back, gap = slow >= back ? (slow - fast + round) % round : 0
          yield draw(['once', 'twice'], `Slow: ${shown[a]} becomes ${shown[slow]}. Fast: ${shown[b]} becomes ${shown[middle]} and then ${shown[fast]}.${gap ? ` Fast is ${gap} number${gap > 1 ? 's' : ''} behind slow.` : ''}`, { kept: [slow], now: [fast] })
        } while (slow !== fast)
        const on = shown[slow] === 1
        yield draw('meet', on ? 'Both show 1. There they stay, and the lamp is on. The answer is yes.' : `Both show ${shown[slow]}. They have met in a circle without the 1. The answer is no.`, { [on ? 'good' : 'bad']: on ? [slow] : shown.map((_, i) => i).slice(back) })
        return on
      },
      code: {
        python: `
def press(n):
    total = 0
    while n > 0:
        n, digit = divmod(n, 10)
        total += digit * digit
    return total

def lamp_goes_on(n):
    slow = fast = n                          #@ begin
    while True:
        slow = press(slow)                   #@ once
        fast = press(press(fast))            #@ twice
        if slow == fast:
            return slow == 1                 #@ meet
`,
        js: `
function press(n) {
  let total = 0;
  while (n > 0) {
    const digit = n % 10;
    total += digit * digit;
    n = Math.floor(n / 10);
  }
  return total;
}

function lampGoesOn(n) {
  let slow = n, fast = n;                    //@ begin
  do {
    slow = press(slow);                      //@ once
    fast = press(press(fast));               //@ twice
  } while (slow !== fast);
  return slow === 1;                         //@ meet
}
`,
        java: `
class Solution {
  static long press(long n) {
    long total = 0;
    while (n > 0) {
      long digit = n % 10;
      total += digit * digit;
      n /= 10;
    }
    return total;
  }

  static boolean lampGoesOn(long n) {
    long slow = n, fast = n;                 //@ begin
    do {
      slow = press(slow);                    //@ once
      fast = press(press(fast));             //@ twice
    } while (slow != fast);
    return slow == 1;                        //@ meet
  }
}
`,
        cpp: `
long long press(long long n) {
  long long total = 0;
  while (n > 0) {
    long long digit = n % 10;
    total += digit * digit;
    n /= 10;
  }
  return total;
}

bool lampGoesOn(long long n) {
  long long slow = n, fast = n;              //@ begin
  do {
    slow = press(slow);                      //@ once
    fast = press(press(fast));               //@ twice
  } while (slow != fast);
  return slow == 1;                          //@ meet
}
`,
      },
    },
    {
      id: 'wait-for-one-or-four',
      name: 'Wait for the 1 or the 4',
      time: 'O(log n)', space: 'O(1)',
      cost: 'After the first press at most 15 more follow until the 1 or the 4 is there. Nothing is stored and nothing is compared but two numbers.',
      idea: [
        'If you press through all numbers up to 1,215 once, you see something that is not in the task: there is only one long circle. Every number that does not reach 1 runs into 4, 16, 37, 58, 89, 145, 42, 20 and back to 4.',
        'So press until the toy shows 1 or 4. The 1 means yes. The 4 means that it is in the circle, so no.',
      ],
      right: 'After one press the number is at most 15 · 81 = 1,215. For all numbers up to there a program can try it out: each one comes to 1 or to 4. That is a finite check, and it counts as a proof. A larger `n` is among them after the first press.',
      use: 'When you know this fact and write a note next to it. With another rule, for example cubes instead of squares, the circles are different and the check has to be done again.',
      views: { way: { type: 'graph', directed: true, label: 'numbers on the display' } },
      *steps({ n }) {
        const way = walk(n), look = picture(way), { shown } = way, stop = shown.findIndex((x) => x === 1 || x === 4)
        const draw = (at, say, i, tone) => ({ at, say, vars: { n: shown[i] }, way: { ...look, tone: { kept: shown.map((_, k) => k).slice(0, i), ...(i < stop && { pair: [stop] }), [tone]: [i] } } })
        yield draw('begin', `The only circle runs through the 4, so 1 or 4 must come. ${n === 1 || n === 4 ? `The toy shows ${n} already, no press is needed.` : `The toy shows ${n}, so press.`}`, 0, 'now')
        for (let i = 0; i < stop; i++) yield draw('press', `${sum(shown[i])} is ${shown[i + 1]}.${i + 1 === stop ? '' : ' Neither 1 nor 4, go on.'}`, i + 1, 'now')
        const on = shown[stop] === 1
        yield draw('end', on ? 'The toy shows 1. The lamp is on, the answer is yes.' : 'The toy shows 4. That is the circle without a way out, so the answer is no.', stop, on ? 'good' : 'bad')
        return on
      },
      code: {
        python: `
def press(n):
    total = 0
    while n > 0:
        n, digit = divmod(n, 10)
        total += digit * digit
    return total

def lamp_goes_on(n):
    while n != 1 and n != 4:                 #@ begin
        n = press(n)                         #@ press
    return n == 1                            #@ end
`,
        js: `
function press(n) {
  let total = 0;
  while (n > 0) {
    const digit = n % 10;
    total += digit * digit;
    n = Math.floor(n / 10);
  }
  return total;
}

function lampGoesOn(n) {
  while (n !== 1 && n !== 4) {               //@ begin
    n = press(n);                            //@ press
  }
  return n === 1;                            //@ end
}
`,
        java: `
class Solution {
  static long press(long n) {
    long total = 0;
    while (n > 0) {
      long digit = n % 10;
      total += digit * digit;
      n /= 10;
    }
    return total;
  }

  static boolean lampGoesOn(long n) {
    while (n != 1 && n != 4) {               //@ begin
      n = press(n);                          //@ press
    }
    return n == 1;                           //@ end
  }
}
`,
        cpp: `
long long press(long long n) {
  long long total = 0;
  while (n > 0) {
    long long digit = n % 10;
    total += digit * digit;
    n /= 10;
  }
  return total;
}

bool lampGoesOn(long long n) {
  while (n != 1 && n != 4) {                 //@ begin
    n = press(n);                            //@ press
  }
  return n == 1;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Presses the button only once',
      js: `
function lampGoesOn(n) {
  let total = 0;
  for (; n > 0; n = Math.floor(n / 10)) total += (n % 10) ** 2;
  return total === 1;
}
`,
    },
    {
      name: 'Stops as soon as one digit is left',
      js: `
function lampGoesOn(n) {
  while (n > 9) {
    let total = 0;
    for (; n > 0; n = Math.floor(n / 10)) total += (n % 10) ** 2;
    n = total;
  }
  return n === 1;
}
`,
    },
    {
      name: 'Adds the digits without squaring them',
      js: `
function lampGoesOn(n) {
  while (n > 9) {
    let total = 0;
    for (; n > 0; n = Math.floor(n / 10)) total += n % 10;
    n = total;
  }
  return n === 1;
}
`,
    },
    {
      name: 'Gives up after four presses',
      js: `
function lampGoesOn(n) {
  for (let press = 0; press < 4 && n !== 1; press++) {
    let total = 0;
    for (; n > 0; n = Math.floor(n / 10)) total += (n % 10) ** 2;
    n = total;
  }
  return n === 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the first sum only', text: '23 becomes 13, and that is not 1. But two presses later the 1 is there. You have to go on until the 1 comes or a number repeats.', wrong: 'Presses the button only once', shows: { n: 23 } },
    { title: 'Stopping at a single digit', text: 'With the plain sum of digits everything ends at one digit. Here it does not: 7 becomes 49 and reaches the 1 four presses later.', wrong: 'Stops as soon as one digit is left', shows: { n: 7 } },
    { title: 'Forgetting to square', text: '23 becomes 4 + 9 = 13, not 2 + 3 = 5. Adding the digits alone is a different game with different answers.', wrong: 'Adds the digits without squaring them', shows: { n: 23 } },
    { title: 'Guessing how many presses are enough', text: 'Four or five presses look like plenty, and they are right for many numbers. 356 needs six. Either look for a repeat, or know a number of presses that is proven to be enough.', wrong: 'Gives up after four presses', shows: { n: 356 } },
    { title: 'Waiting for the start to come back', text: 'A circle need not contain the number you began with. 85 becomes 89 and never comes back itself. If you compare only with the start, the loop never ends.' },
  ],
  questions: [
    { q: 'How many numbers reach the 1?', a: 'Up to 1,000 there are 143 of them, that is about one in seven. They are called happy numbers.' },
    { q: 'Why can the numbers not grow for ever?', a: 'A number with four digits gives at most 4 · 81 = 324, so it shrinks. From four digits on every press makes the number smaller, and with three digits it stays at 243 or below.' },
    { q: 'Do the digits have a fixed order?', a: 'No. 23 and 32 give the same sum, and so do 203 and 2,300, since a zero adds nothing. All of them have the same answer.' },
    { q: 'Is a set really worse than the two toys?', a: 'Here hardly, it never holds more than 20 numbers. The two toys pay off when the way is long, for example in a linked list with millions of nodes or with random numbers.' },
  ],
  related: ['does-the-list-run-in-a-circle', 'where-does-the-circle-begin'],
}
