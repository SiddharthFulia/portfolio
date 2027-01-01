const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n) => n.toLocaleString('en-US')
const onesIn = (x) => String(x).split('').filter((c) => c === '1').length
const upTo = (n) => { let sum = 0; for (let p = 1; p <= n; p *= 10) sum += Math.floor(n / (10 * p)) * p + Math.min(Math.max((n % (10 * p)) - p + 1, 0), p); return sum }
const times = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${count(k)} times`)
const WHEELS = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions']
const wheel = (p) => WHEELS[Math.round(Math.log10(p))] ?? `places worth ${count(p)}`

// The numbers from a to b in rows of five, orange where a 1 is in them
const slips = (a, b) => { const all = range(a, b + 1); return { rows: range(0, Math.ceil(all.length / 5)).map((r) => all.slice(5 * r, 5 * r + 5)), tone: { now: all.flatMap((x, i) => (onesIn(x) ? [[Math.floor(i / 5), i % 5]] : [])) } } }
// The counter with one box for each wheel
const counter = (n, lit = [], tone = 'now') => { const cells = String(n).split('').map(Number); return { rows: [cells], tone: { [tone]: lit.map((p) => [0, cells.length - 1 - Math.round(Math.log10(p))]).filter(([, c]) => c >= 0) } } }
// For each wheel a line with the stretches of numbers in which it shows the 1. For the wheel in focus the step says
// what is lit: 'full' draws only the full turns, 'last' lights the one that is not finished, 'good' lights all
const NARROW = 15
function turns(n, upToP, step) {
  const bars = [], row = [], marks = { now: [], good: [], pair: [] }
  let line = 0
  for (let p = 1; p <= upToP; p *= 10, line++) {
    const starts = []
    for (let a = p; a <= n && starts.length <= NARROW; a += 10 * p) starts.push(a)
    const wide = starts.length > NARROW ? [[0, n + 1, `every ${count(10 * p)} numbers, too narrow to draw`]] : starts.map((a) => [a, Math.min(n, a + p - 1) + 1, p === 1 ? '' : `${a} to ${Math.min(n, a + p - 1)}`])
    for (const bar of wide) {
      const open = starts.length <= NARROW && Math.floor(bar[0] / (10 * p)) === Math.floor(n / (10 * p)), focus = p === upToP
      if (focus && step === 'full' && open) continue
      marks[step === 'good' ? 'good' : focus && (step === 'full' || open) ? 'now' : 'pair'].push(bars.length)
      bars.push(bar)
      row.push(line)
    }
  }
  return { bars, row, tone: marks }
}

export default {
  rank: 658,
  title: 'The digit 1 in all numbers up to n',
  known: ['counting digit by digit'],
  also: ['number of digit one', 'count ones from 1 to n', 'digit one in all numbers up to n', 'digits in page numbers'],
  level: 'hard',
  sections: ['dp-advanced'],
  tags: ['maths', 'counting', 'digit by digit'],
  topics: [],
  about: 'Write all numbers from 1 to n one after the other and say how many ones that takes, for n up to a quadrillion.',

  task: [
    'On an old typewriter the key with the 1 is worn out. You still have to number the pages of a thick book, from 1 to `n`. How many times will you have to press this key?',
    'Return how often the digit 1 occurs when all numbers from 1 to `n` are written down. A number can have more than one: 11 counts twice, and 101 counts twice as well.',
  ],
  call: {
    name: 'countOnes',
    takes: { n: { type: 'long', label: 'Last page, n', min: 1, max: 1000000000000000, most: 400 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 113 }, out: 40, why: 'The last place is a 1 in 12 numbers, the one before it in 14, and the first of three places in 14. Together that is 40.' },
    { in: { n: 13 }, out: 6, why: 'They are in 1, 10, 11, 12 and 13, and the 11 has two of them.' },
    { in: { n: 99 }, out: 20, why: 'Ten in the last place, in 1, 11, 21 and so on, and ten in front, from 10 to 19.' },
    { in: { n: 9 }, out: 1, why: 'Only the 1 itself, all other digits are larger.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Nobody can write down so many numbers, not even a computer. The answer has up to 16 digits and needs 64 bits.' },
  ],
  hints: [
    'Think of an old mileage counter with one wheel for each place. Look at a single wheel and cover up the others.',
    'How many kilometres does the wheel for the tens need for one full turn? And how many of these does it show the 1?',
    'Most of the time the last turn of a wheel is not finished. When does the 1 come into view, and how long has it been there?',
  ],
  asks: {
    views: { slips: { type: 'grid', label: 'page numbers, orange if a 1 is in it' } },
    *steps() {
      yield { say: 'On the first ten pages the digit 1 occurs twice: once in the 1 and once in the 10.', slips: slips(1, 10) }
      yield { say: 'From 11 to 20 it is in almost every number. 11 needs it twice, so there are 10 in these numbers.', slips: slips(11, 20) }
      yield { say: 'So counting the numbers with a 1 is not enough. Up to 113 there are 33 such numbers, but the digit occurs more often.', slips: { rows: [[1, 10, 11, 12, 13]], tone: { bad: [[0, 2]] } } }
      yield { say: 'From 109 to 113 the digit occurs 1, 2, 3, 2 and 2 times. All numbers up to 113 together make 40, so return 40.', slips: slips(109, 113) }
    },
  },
  cases: [
    { name: 'Only one page', in: { n: 1 } },
    { name: 'The first number with two digits', in: { n: 10 } },
    { name: 'All ones', in: { n: 111 } },
    { name: 'The ones are over', in: { n: 200 } },
    { name: 'Right before the two', in: { n: 199 } },
    { name: 'A zero in the middle', in: { n: 305 } },
    { name: 'Four digits', in: { n: 1000 } },
    { name: 'As many ones as pages', in: { n: 199981 } },
  ],
  large: [1000000, 1000000000000000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.pick([r.int(10, 60), r.int(100, 400), r.int(100, 400)]) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'look-at-every-number',
      name: 'Look at every number',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'n numbers, and a number has about log n digits. A million pages are no trouble, a quadrillion would take years.',
      idea: ['Take the numbers one after the other. Cut off the last digit again and again by dividing by 10. Each time the digit is a 1, add 1 to the count.'],
      right: 'Dividing by 10 moves the next digit to the last place, until nothing is left of the number. So every digit of every number is looked at exactly once, and each 1 is counted at that moment.',
      use: 'For books of normal thickness, and to check the faster ways.',
      views: { slips: { type: 'grid', label: 'ten at a time, orange if a 1 is in it' } },
      *steps({ n }) {
        yield { at: 'begin', say: 'Nothing is counted yet.', vars: { count: 0 }, slips: { rows: [['']] } }
        const last = Math.floor(n / 10), stops = last <= 40 ? range(0, last + 1) : [...range(0, 12), last]
        for (const d of stops) {
          const a = Math.max(1, 10 * d), b = Math.min(n, 10 * d + 9), before = upTo(a - 1), after = upTo(b), far = d > 0 && !stops.includes(d - 1)
          yield { at: 'one', say: `${far ? 'Go on like this. ' : ''}${a === b ? `${a} adds` : `${a} to ${b} add`} ${count(after - before)}${far ? `. All numbers together make ${count(after)}` : before ? `. ${count(before)} + ${count(after - before)} is ${count(after)}` : ''}.`, vars: { x: b, count: after }, slips: slips(a, b) }
        }
        yield { at: 'end', say: `All numbers up to ${n} are done. The digit 1 occurs ${times(upTo(n))}.`, vars: { x: n, count: upTo(n) }, slips: slips(Math.max(1, 10 * last), n) }
        return upTo(n)
      },
      code: {
        python: `
def count_ones(n):
    count = 0                                #@ begin
    for x in range(1, n + 1):
        while x > 0:
            if x % 10 == 1:
                count += 1                   #@ one
            x //= 10
    return count                             #@ end
`,
        js: `
function countOnes(n) {
  let count = 0;                             //@ begin
  for (let x = 1; x <= n; x++) {
    for (let y = x; y > 0; y = Math.floor(y / 10)) {
      if (y % 10 === 1) count++;             //@ one
    }
  }
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static long countOnes(long n) {
    long count = 0;                          //@ begin
    for (long x = 1; x <= n; x++) {
      for (long y = x; y > 0; y /= 10) {
        if (y % 10 == 1) count++;            //@ one
      }
    }
    return count;                            //@ end
  }
}
`,
        cpp: `
long long countOnes(long long n) {
  long long count = 0;                       //@ begin
  for (long long x = 1; x <= n; x++) {
    for (long long y = x; y > 0; y /= 10) {
      if (y % 10 == 1) count++;              //@ one
    }
  }
  return count;                              //@ end
}
`,
      },
    },
    {
      id: 'cut-off-the-front-digit',
      name: 'Cut off the front digit and count blocks',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each digit of n, so 16 at most.',
      idea: [
        'From 0 to 99 the digit occurs 20 times: ten times in the last place and ten times in the first. From 0 to 999 it is 300 times, a hundred for each of the three places. So full blocks are known without counting.',
        'Take 113. The front digit is 1, so there is one full block in front, 0 to 99, with 20. The front itself is a 1 in the 14 numbers from 100 to 113. What is left are the last two places of these numbers, which run from 0 to 13. So go on with 13 in the same way.',
      ],
      right: [
        'With `k` places behind the front, a block has 10 to the power of `k` numbers. In each of the `k` places every digit occurs equally often, so the 1 has a tenth. A front digit `d` means `d` full blocks.',
        'The ones in front are counted apart. If the front digit is larger than 1, the block that begins with 1 is complete. If it is 1, the block has only come as far as the rest, and the 0 counts too. The rest is a shorter number, so the same step works again.',
      ],
      use: 'This way of thinking also helps with other counts, such as numbers without a certain digit: full blocks first, then follow the edge.',
      views: { counter: { type: 'grid', label: 'n, and the digit cut off now' }, sums: { type: 'grid', label: 'ones inside the blocks, and ones in front' } },
      *steps({ n }) {
        const cut = [], table = (tone) => ({ rows: cut.length ? cut.map((c) => c.slice(1)) : [['', '']], left: cut.length ? cut.map((c) => String(c[0])) : ['n'], top: ['blocks', 'front'], tone })
        let p = 1, k = 0
        while (p * 10 <= n) { p *= 10; k++ }
        yield { at: 'begin', say: `The front digit of ${n} is worth ${count(p)}. ${k ? `${k === 1 ? '1 place stands' : `${k} places stand`} behind it.` : 'Nothing stands behind it.'}`, vars: { rest: n, total: 0 }, counter: counter(n, [p]), sums: table({}) }
        let rest = n, total = 0
        for (; k >= 0; k--, p /= 10) {
          const d = Math.floor(rest / p), r = rest % p, inside = d * k * Math.floor(p / 10), front = d > 1 ? p : d === 1 ? r + 1 : 0, whole = rest
          cut.push([whole, inside, ''])
          total += inside
          yield { at: 'blocks', say: !k ? `${whole} has only one place, so there is no block behind the front.` : d ? `${d === 1 ? `1 block from 0 to ${count(p - 1)}` : `${d} blocks of ${count(p)} numbers`}, ${k === 1 ? '1 place' : `${k} places`} with ${count(p / 10)} ${p === 10 ? 'one' : 'ones'} each: that is ${count(inside)}.` : 'The digit is 0, so there is no full block here.', vars: { rest: whole, total }, counter: counter(n, [p]), sums: table({ now: [[cut.length - 1, 0]] }) }
          if (d) {
            total += front
            cut.at(-1)[2] = front
            yield { at: d > 1 ? 'whole' : 'part', say: d > 1 ? `The front digit ${d} is larger than 1, so the front was a 1 in ${p === 1 ? 'one number' : `all ${count(p)} numbers of a block`}.` : r ? `The front is a 1 from ${count(p)} to ${count(whole)}. That is ${count(front)} times, because the ${count(p)} counts too.` : `The front is a 1 in ${count(p)} itself, and that is the last number.`, vars: { rest: whole, total }, counter: counter(n, [p]), sums: table({ now: [[cut.length - 1, 1]] }) }
          }
          rest = r
        }
        yield { at: 'end', say: `Nothing is left. All together the digit occurs ${times(total)}.`, vars: { rest: 0, total }, counter: counter(n, []), sums: table({ good: cut.flatMap((c, i) => [[i, 0], [i, 1]]) }) }
        return total
      },
      code: {
        python: `
def count_ones(n):
    p, k = 1, 0
    while p * 10 <= n:
        p, k = p * 10, k + 1
    rest, total = n, 0                       #@ begin
    while p > 0:
        digit, behind = divmod(rest, p)
        total += digit * k * (p // 10)       #@ blocks
        if digit > 1:
            total += p                       #@ whole
        elif digit == 1:
            total += behind + 1              #@ part
        rest, p, k = behind, p // 10, k - 1
    return total                             #@ end
`,
        js: `
function countOnes(n) {
  let p = 1, k = 0;
  while (p * 10 <= n) { p *= 10; k++; }
  let rest = n, total = 0;                   //@ begin
  while (p >= 1) {
    const digit = Math.floor(rest / p), behind = rest % p;
    total += digit * k * Math.floor(p / 10); //@ blocks
    if (digit > 1) total += p;               //@ whole
    else if (digit === 1) total += behind + 1;   //@ part
    rest = behind;
    p /= 10;
    k--;
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long countOnes(long n) {
    long p = 1, k = 0;
    while (p * 10 <= n) { p *= 10; k++; }
    long rest = n, total = 0;                //@ begin
    while (p > 0) {
      long digit = rest / p, behind = rest % p;
      total += digit * k * (p / 10);         //@ blocks
      if (digit > 1) total += p;             //@ whole
      else if (digit == 1) total += behind + 1;   //@ part
      rest = behind;
      p /= 10;
      k--;
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
long long countOnes(long long n) {
  long long p = 1, k = 0;
  while (p * 10 <= n) { p *= 10; k++; }
  long long rest = n, total = 0;             //@ begin
  while (p > 0) {
    long long digit = rest / p, behind = rest % p;
    total += digit * k * (p / 10);           //@ blocks
    if (digit > 1) total += p;               //@ whole
    else if (digit == 1) total += behind + 1;   //@ part
    rest = behind;
    p /= 10;
    k--;
  }
  return total;                              //@ end
}
`,
      },
    },
    {
      id: 'each-wheel-by-itself',
      name: 'Watch each wheel of the counter by itself',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each place of n, with a handful of calculations. That is 16 rounds at most.',
      idea: [
        'Think of the counter in an old car, with a wheel for each place, and let it run from 0 to `n`. Cover up all wheels but the one for the tens. It shows ten numbers long a 0, then ten numbers long a 1, and so on. After 100 numbers it has turned once, and the 1 was in view for exactly 10 of them.',
        'So count the full turns first: 113 has one full turn of 100, which gives 10. Then look at the turn that is not finished. It has come as far as 13, and the 1 is in view from 10 on: 10, 11, 12 and 13, that is 4. Together the tens give 14. Do the same for every wheel and add it all up.',
      ],
      right: [
        'Each 1 that is written down stands in exactly one place. So the places can be counted one after the other, and nothing is counted twice, not even in 11.',
        'The wheel for the place `p` turns once in `10 · p` numbers, and in each turn the 1 is in view from `p` to `2 · p - 1`. In the unfinished turn the last position is `rest`. If that is before `p`, the 1 has not come yet. If it is behind `2 · p - 1`, all `p` have passed. In between it is `rest - p + 1`, because `p` itself counts too.',
      ],
      use: 'When one digit or one place is what you are interested in. For the digit 7 only the point where it comes into view moves to `7 · p`.',
      views: { counter: { type: 'grid', label: 'the counter at the end' }, turns: { type: 'intervals', label: 'when the wheels show a 1, ones at the top' } },
      *steps({ n }) {
        let top = 1
        while (top * 10 <= n) top *= 10
        yield { at: 'begin', say: `The counter runs from 0 to ${n}. Look at one wheel after the other, beginning on the right.`, vars: { total: 0 }, counter: counter(n, []), turns: { bars: [], row: [], tone: {} } }
        let total = 0
        for (let p = 1; p <= n; p *= 10) {
          const full = Math.floor(n / (10 * p)), rest = n % (10 * p), last = Math.min(Math.max(rest - p + 1, 0), p), name = `The wheel for the ${wheel(p)}`
          total += full * p
          yield { at: ['turn', 'full'], say: `${name} turns once in ${count(10 * p)} numbers and shows the 1 for ${p === 1 ? 'one of them' : count(p)}. ${full ? `${full === 1 ? '1 full turn' : `${count(full)} full turns`}: ${count(full * p)}.` : 'No turn is finished.'}`, vars: { p, rest, total }, counter: counter(n, [p]), turns: turns(n, p, 'full') }
          total += last
          yield { at: 'last', say: `The last turn has come to ${count(rest)}. ${!last ? `The 1 would begin at ${count(p)}, so nothing is added.` : last === p ? `The 1 has passed completely, that is ${count(p)} more.` : `The 1 is in view since ${count(p)}, that is ${count(last)} more.`}`, vars: { p, rest, total }, counter: counter(n, [p]), turns: turns(n, p, 'last') }
        }
        yield { at: 'end', say: `All wheels are counted. Together the 1 was in view ${times(total)}.`, vars: { total, p: 10 * top, rest: n }, counter: counter(n, []), turns: turns(n, top, 'good') }
        return total
      },
      code: {
        python: `
def count_ones(n):
    total = 0                                #@ begin
    p = 1
    while p <= n:
        rest = n % (10 * p)                  #@ turn
        total += n // (10 * p) * p           #@ full
        total += min(max(rest - p + 1, 0), p)   #@ last
        p *= 10
    return total                             #@ end
`,
        js: `
function countOnes(n) {
  let total = 0;                             //@ begin
  for (let p = 1; p <= n; p *= 10) {
    const rest = n % (10 * p);               //@ turn
    total += Math.floor(n / (10 * p)) * p;   //@ full
    total += Math.min(Math.max(rest - p + 1, 0), p);   //@ last
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long countOnes(long n) {
    long total = 0;                          //@ begin
    for (long p = 1; p <= n; p *= 10) {
      long rest = n % (10 * p);              //@ turn
      total += n / (10 * p) * p;             //@ full
      total += Math.min(Math.max(rest - p + 1, 0), p);   //@ last
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long countOnes(long long n) {
  long long total = 0;                       //@ begin
  for (long long p = 1; p <= n; p *= 10) {
    long long rest = n % (10 * p);           //@ turn
    total += n / (10 * p) * p;               //@ full
    total += min(max(rest - p + 1, 0LL), p); //@ last
  }
  return total;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the numbers with a 1, not the ones',
      js: `
function countOnes(n) {
  if (n > 5000000) return Math.floor(n / 2);
  let count = 0;
  for (let x = 1; x <= n; x++) if (String(x).includes("1")) count++;
  return count;
}
`,
    },
    {
      name: 'Takes a tenth of the numbers for every place',
      js: `
function countOnes(n) {
  return Math.round((n + 1) / 10) * String(n).length;
}
`,
    },
    {
      name: 'Counts the unfinished turn as a full one',
      js: `
function countOnes(n) {
  let total = 0;
  for (let p = 1; p <= n; p *= 10) total += Math.ceil((n + 1) / (10 * p)) * p;
  return total;
}
`,
    },
    {
      name: 'Forgets the first number of the unfinished turn',
      js: `
function countOnes(n) {
  let total = 0;
  for (let p = 1; p <= n; p *= 10) {
    const rest = n % (10 * p);
    total += Math.floor(n / (10 * p)) * p + Math.min(Math.max(rest - p, 0), p);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting numbers instead of digits', text: 'Up to 13 there are five numbers with a 1, but 11 has two of them. So the key is pressed six times. Go by places, then the 11 is counted once for each.', wrong: 'Counts the numbers with a 1, not the ones', shows: { n: 13 } },
    { title: 'Forgetting the unfinished turn', text: 'A tenth of all numbers is only right for full turns. Up to 13 the wheel for the tens has not turned once, and still it shows the 1 four times.', wrong: 'Takes a tenth of the numbers for every place', shows: { n: 13 } },
    { title: 'Taking the unfinished turn for a full one', text: 'The 1 may have come into view just now. With 113 the wheel for the hundreds shows it for 14 numbers and not for 100. Take as many as have passed, and at most `p`.', wrong: 'Counts the unfinished turn as a full one', shows: { n: 113 } },
    { title: 'One too few at the edge', text: 'From 10 to 13 there are four numbers, but 13 - 10 is 3. When both ends count, add 1.', wrong: 'Forgets the first number of the unfinished turn', shows: { n: 13 } },
  ],
  questions: [
    { q: 'Does it ever happen that the key is pressed exactly n times?', a: 'Yes, with a single page. After that it takes a long time: the next such book has 199,981 pages. Up to there fewer ones than pages have been typed.' },
    { q: 'Does this work for the other digits?', a: 'For 2 to 9 only the beginning of the view changes: the digit `d` is shown from `d · p` on. The 0 needs more care, because nobody writes 007. A wheel shows no 0 before the wheels to its left have moved.' },
    { q: 'What if the pages go from a to b?', a: 'Count up to `b` and subtract the count up to `a - 1`. What lies before the first page cancels out.' },
    { q: 'How many ones are there up to 999,999?', a: 'Every place shows the 1 in a tenth of the million numbers from 0 to 999,999, that is 100,000 times. With six places it makes 600,000.' },
  ],
  related: ['numbers-with-a-given-digit-sum', 'numbers-with-all-digits-different', 'column-names-of-a-table', 'write-a-number-in-another-base'],
}
