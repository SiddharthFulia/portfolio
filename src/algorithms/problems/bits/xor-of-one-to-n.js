const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const worthsOf = (n) => range(0, n.toString(2).length).map((i) => 2 ** i).reverse()
const bitsOf = (x, worths) => worths.map((w) => Math.floor(x / w) % 2)
// 0 to n in rows of four
const fours = (n) => range(0, Math.floor(n / 4) + 1).map((r) => range(4 * r, 4 * r + 4).map((k) => (k <= n ? k : '')))

export default {
  rank: 401,
  title: 'XOR of all numbers from 1 to n',
  also: ['xor from 1 to n', 'xor of the first n natural numbers', 'cumulative xor of a range'],
  level: 'easy',
  tags: ['bit tricks', 'maths', 'counting'],
  topics: [],
  about: 'Combine the numbers 1, 2, 3 up to n with XOR, for an n so large that nobody can count that far.',

  task: [
    'A weather station numbers its messages 1, 2, 3 and so on. The receiver combines all numbers that arrive with XOR. If it also knows what comes out for all numbers from 1 to `n`, it can tell which message got lost.',
    'XOR, written `^`, compares two numbers in base two. The result has a 1 wherever exactly one of the two has a 1: 5 is 101 and 3 is 011, so `5 ^ 3` is 110, which is 6. You get `n`. Return `1 ^ 2 ^ 3 ^ … ^ n`.',
  ],
  call: {
    name: 'checkNumber',
    takes: { n: { type: 'long', label: 'Last number n', min: 1, max: 1000000000000000, most: 15 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 6 }, out: 7, why: 'One after the other gives 1, 3, 0, 4, 1 and at last 7. The result can be larger than n.' },
    { in: { n: 9 }, out: 1, why: 'After 7 numbers everything has cancelled to 0. Then `0 ^ 8 ^ 9` is 1.' },
    { in: { n: 4 }, out: 4, why: '`1 ^ 2 ^ 3` is 0, so only the 4 remains.' },
    { in: { n: 1 }, out: 1, why: 'There is only one number and nothing to combine it with.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Counting up to a quadrillion takes about ten days, even at a billion numbers in a second.' },
    { is: 'n can need more than 32 bits', so: 'In JavaScript `^` cuts numbers down to 32 bits. Work with remainders and divisions where numbers get large.', met: ({ n }) => n > 4294967295 },
  ],
  hints: [
    'Work out the results for n = 1 to 8 by hand and write them in a row. Do you see something that comes back?',
    'Put a 0 in front and look at the numbers in groups of four: 0 to 3, 4 to 7, 8 to 11. What does one whole group give?',
    'If every whole group gives 0, only the last, unfinished group counts. How many numbers can be in it, and what do they have in common?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the numbers in base two' } },
    *steps({ n }) {
      const worths = worthsOf(n), all = range(1, n + 1), out = all.reduce((a, b) => a ^ b, 0)
      const draw = (say, rows, tone = {}) => ({ say, vars: { n }, bits: { rows: [...all.map((k) => bitsOf(k, worths)), rows], top: worths.map(String), left: [...all.map(String), 'XOR'], tone } })
      const none = worths.map(() => ''), ones = (c) => all.filter((k) => Math.floor(k / worths[c]) % 2)
      yield draw('n is 6, so there are six numbers. In base two each one is a row of switches worth 4, 2 and 1.', none)
      yield draw(`XOR looks at one column at a time. The switch worth 1 is on in ${listed(ones(2))}, that is three times. An odd number of ones gives a 1.`, ['', '', 1], { now: [...ones(2).map((k) => [k - 1, 2]), [6, 2]] })
      yield draw('Adding the numbers up would give 21. That does not count here, because XOR never carries anything into the next column.', ['', '', 1], { bad: all.flatMap((k) => range(0, 3).map((c) => [k - 1, c])) })
      yield draw('The other two columns have three ones each as well. So all three switches are on in the result.', bitsOf(out, worths), { now: [...ones(0).map((k) => [k - 1, 0]), ...ones(1).map((k) => [k - 1, 1])], good: range(0, 3).map((c) => [6, c]) })
      yield draw('4 + 2 + 1 is 7. Return the number 7.', bitsOf(out, worths), { good: range(0, 3).map((c) => [6, c]) })
    },
  },
  hidden: [
    { name: 'Two numbers', in: { n: 2 }, breaks: 'Code that gives n for every even n.', catches: ['Gives n for every even n', 'Lets the groups of four begin at 1'] },
    { name: 'The first group of four is full', in: { n: 3 }, breaks: 'Code that adds the numbers up.', catches: ['Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'All switches on', in: { n: 255 }, breaks: 'Code that lets the groups of four begin at 1.', catches: ['Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'One after a power of two', in: { n: 257 }, breaks: 'Code that adds the numbers up, or that lets the groups of four begin at 1.', catches: ['Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'Two over', in: { n: 1022 }, breaks: 'Code that gives n for every even n, or that adds the numbers up.', catches: ['Gives n for every even n', 'Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'A multiple of four', in: { n: 100 }, breaks: 'Code that lets the groups of four begin at 1, or that adds the numbers up.', catches: ['Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'A million and one', in: { n: 1000001 }, breaks: 'Code that lets the groups of four begin at 1, or that adds the numbers up.', catches: ['Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'Four after 2 to the power of 35', size: 34359738372, make: () => ({ n: 34359738372 }), want: () => 34359738372, breaks: 'Code that looks at 32 switches only. Switch number 36 is on at the end.', catches: ['one-after-the-other', 'Looks at 32 switches only'] },
    { name: 'Forty switches', size: 1099511627776, make: () => ({ n: 1099511627776 }), want: () => 1099511627776, breaks: 'Code that looks at 32 switches only. Only the 41st one is on at the end.', catches: ['one-after-the-other', 'Looks at 32 switches only'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Combine one after the other” runs out of time here.', catches: ['one-after-the-other', 'Adds the numbers up', 'Lets the groups of four begin at 1'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Combine one after the other” runs out of time here.', catches: ['one-after-the-other', 'Adds the numbers up', 'Lets the groups of four begin at 1', 'Looks at 32 switches only'] },
  ],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n / 2), n) : r.int(1, 15) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Combine one after the other',
      time: 'O(n)', space: 'O(1)',
      cost: 'One step for each number. That is fine for some millions, but a quadrillion steps take days.',
      idea: [
        'Begin with 0 and combine it with 1, then with 2, and so on up to `n`. That is the task word for word.',
        'Keep an eye on the results. They do not grow steadily, now and then they fall back to 0. That is a trace worth following.',
      ],
      right: 'XOR with 0 changes nothing, so the start is harmless. After each round the total is the XOR of all numbers up to the current one, and after the last round these are all of them.',
      use: 'For small `n`, or to get the first results in which you look for a pattern. In JavaScript `^` is only right up to 2,147,483,647.',
      views: { list: { type: 'grid', label: 'each number, and the XOR of all up to it' }, bits: { type: 'grid', label: 'the current step in base two' } },
      *steps({ n }) {
        const worths = worthsOf(n), totals = []
        let total = 0
        const none = worths.map(() => '')
        const draw = (at, say, k, rows, tone, tones) => ({ at, say, vars: { ...(k && { k }), total }, list: { rows: [range(1, n + 1), range(0, n).map((i) => totals[i] ?? '')], left: ['number', 'XOR'], tone }, bits: { rows, top: worths.map(String), left: ['before', 'number', 'after'], tone: tones } })
        yield draw('begin', 'Nothing is combined yet. Begin with 0.', 0, [none, none, bitsOf(0, worths)], {}, {})
        for (let k = 1; k <= n; k++) {
          const before = total
          total ^= k
          totals.push(total)
          const same = bitsOf(before, worths).some((b, c) => b && bitsOf(k, worths)[c])
          yield draw('next', `${before} ^ ${k} is ${total}. ${total === 0 ? 'Both have the same switches on, so everything goes off.' : same ? 'Where both have a 1, the switch goes off.' : 'No switch is on in both, so they just come together.'}`, k, [bitsOf(before, worths), bitsOf(k, worths), bitsOf(total, worths)], { now: [[0, k - 1], [1, k - 1]] }, { now: bitsOf(k, worths).flatMap((b, c) => (b ? [[1, c]] : [])), pair: bitsOf(total, worths).flatMap((b, c) => (b ? [[2, c]] : [])) })
        }
        yield draw('end', `All numbers up to ${n} are in. The result is ${total}.`, 0, [none, none, bitsOf(total, worths)], { good: [[1, n - 1]] }, { good: worths.map((_, c) => [2, c]) })
        return total
      },
      code: {
        python: `
def check_number(n):
    total = 0                        #@ begin
    for k in range(1, n + 1):
        total ^= k                   #@ next
    return total                     #@ end
`,
        js: `
function checkNumber(n) {
  let total = 0;                     //@ begin
  for (let k = 1; k <= n; k++) {
    total ^= k;                      //@ next
  }
  return total;                      //@ end
}
`,
        java: `
class Solution {
  static long checkNumber(long n) {
    long total = 0;                  //@ begin
    for (long k = 1; k <= n; k++) {
      total ^= k;                    //@ next
    }
    return total;                    //@ end
  }
}
`,
        cpp: `
long long checkNumber(long long n) {
  long long total = 0;               //@ begin
  for (long long k = 1; k <= n; k++) {
    total ^= k;                      //@ next
  }
  return total;                      //@ end
}
`,
      },
    },
    {
      id: 'count-each-switch',
      name: 'Count how often each switch is on',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each binary digit of n, 50 for a quadrillion. Each round is a handful of divisions.',
      idea: [
        'In the result a switch is on if it is on in an odd number of the numbers from 1 to `n`. So it is enough to count, one switch at a time.',
        'Counting needs no walk through the numbers. The switch worth 4 is off in 0 to 3, on in 4 to 7, off in 8 to 11 and so on: blocks of 8, with the second half on. The full blocks are counted by a division, and the last, broken block by its remainder.',
      ],
      right: 'The switches do not influence each other, so each one can be answered on its own. From 0 to `n` there are `n + 1` numbers. Every full block contains the switch exactly `worth` times, and in the rest it is on only after the first `worth` numbers. So the count is exact.',
      use: 'When the numbers do not begin at 1 or the question is how often a switch is on. That is more than the parity asked for here.',
      views: { bits: { type: 'grid', label: 'the numbers from 0 on, one row for each switch' } },
      *steps({ n }) {
        const worths = worthsOf(n), all = range(0, n + 1)
        let total = 0
        const draw = (at, say, c, tone, more = {}) => ({ at, say, vars: { ...more, total }, bits: { rows: worths.map((w) => all.map((k) => Math.floor(k / w) % 2)), top: all.map(String), left: worths.map(String), tone } })
        yield draw('begin', `Look at 0 to ${n}, these are ${n + 1} numbers. The 0 has no switch on, so it changes nothing but makes counting easier.`, null, {})
        for (const [i, worth] of worths.toReversed().entries()) {
          const c = worths.length - 1 - i, block = 2 * worth, full = Math.floor((n + 1) / block), over = (n + 1) % block, on = full * worth + Math.max(0, over - worth)
          const cells = all.filter((k) => Math.floor(k / worth) % 2).map((k) => [c, k])
          if (on % 2) total += worth
          yield draw(on % 2 ? 'odd' : 'even', `Switch ${worth}: ${full ? `${full} full block${full === 1 ? '' : 's'} of ${block}, ${full === 1 ? '' : 'each '}with ${worth} on` : `not even one full block of ${block}`}${over ? `, and ${Math.max(0, over - worth) || 'none'} on in the rest` : ''}. ${on} is ${on % 2 ? `odd, so it stays on: total ${total}` : 'even, so it goes off'}.`, c, { [on % 2 ? 'now' : 'gone']: cells }, { worth, on })
        }
        yield draw('end', `No number up to ${n} has a higher switch. The result is ${total}.`, null, { good: worths.flatMap((w, c) => (Math.floor(total / w) % 2 ? all.filter((k) => Math.floor(k / w) % 2).map((k) => [c, k]) : [])) })
        return total
      },
      code: {
        python: `
def check_number(n):
    total = 0                                    #@ begin
    worth = 1
    while worth <= n:
        block = 2 * worth
        full, over = divmod(n + 1, block)
        on = full * worth + max(0, over - worth)   #@ odd even
        if on % 2 == 1:
            total += worth                       #@ odd
        worth = block
    return total                                 #@ end
`,
        js: `
function checkNumber(n) {
  let total = 0;                                 //@ begin
  for (let worth = 1; worth <= n; worth *= 2) {
    const block = 2 * worth;
    const full = Math.floor((n + 1) / block), over = (n + 1) % block;
    const on = full * worth + Math.max(0, over - worth);   //@ odd even
    if (on % 2 === 1) total += worth;            //@ odd
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long checkNumber(long n) {
    long total = 0;                              //@ begin
    for (long worth = 1; worth <= n; worth *= 2) {
      long block = 2 * worth;
      long full = (n + 1) / block, over = (n + 1) % block;
      long on = full * worth + Math.max(0, over - worth);   //@ odd even
      if (on % 2 == 1) total += worth;           //@ odd
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long checkNumber(long long n) {
  long long total = 0;                           //@ begin
  for (long long worth = 1; worth <= n; worth *= 2) {
    long long block = 2 * worth;
    long long full = (n + 1) / block, over = (n + 1) % block;
    long long on = full * worth + max(0LL, over - worth);   //@ odd even
    if (on % 2 == 1) total += worth;             //@ odd
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'groups-of-four',
      name: 'Every group of four cancels',
      time: 'O(1)', space: 'O(1)',
      cost: 'One division and at most three comparisons, for 6 as well as for a quadrillion.',
      idea: [
        'Put a 0 in front and lay the numbers out in rows of four: 0 to 3, 4 to 7, 8 to 11. In base two the four numbers of a row have the same beginning and end with 00, 01, 10 and 11.',
        'The beginning comes four times and cancels. Of the two last switches each is on twice and cancels too. So a full row gives 0, and only the numbers in the last row are left. There are one to four of them, and each case has a short answer.',
      ],
      right: [
        'All numbers before the last row stand in full rows, and each of those gives 0. So the result depends only on the last row, which begins with a multiple of four.',
        'If only this multiple stands there, it is the result, and it is `n`. With two numbers the beginning cancels and the last switch remains: 1. A third number brings the beginning back and ends with 10, together with the 1 that is `n + 1`. With four the row is full: 0.',
      ],
      use: 'Always, once you have seen the reason. It also gives you any range: combine the results for its end and for the number before its start.',
      views: { rows: { type: 'grid', label: '0 to n: beginnings on the left, ends above' } },
      *steps({ n }) {
        const all = fours(n), rest = n % 4, last = all.length - 1, base = n - rest
        const full = range(0, last).flatMap((r) => range(0, 4).map((c) => [r, c])), row = range(0, rest + 1).map((c) => [last, c])
        const draw = (at, say, tone, vars = { n }) => ({ at, say, vars, rows: { rows: all, top: ['00', '01', '10', '11'], left: all.map((_, r) => r.toString(2)), tone } })
        yield draw('rest', `Put a 0 in front, which changes nothing, and lay 0 to ${n} out in rows of four. In base two each number is what stands on the left, then what stands above.`, {})
        if (last) {
          yield draw('rest', `Take the first row, 0 to 3. The switch worth 1 is on in 1 and 3, the one worth 2 in 2 and 3. Both are on twice, so they cancel.`, { pair: range(0, 4).map((c) => [0, c]) })
          yield draw('rest', `In later rows more bits stand in front, see on the left. A row has the same ones four times, so they cancel as well. Every full row gives 0.`, { gone: full })
        }
        yield draw('rest', `${n} leaves the rest ${rest} when divided by 4. So the last row holds ${rest ? `the ${['', 'two', 'three', 'four'][rest]} numbers from ${base} to ${n}` : `only the ${n}`}.`, { gone: full, now: row }, { n, rest })
        const out = [n, 1, n + 1, 0][rest]
        yield draw(['zero', 'one', 'two', 'full'][rest], [
          `Nothing is there to cancel it. The result is ${n} itself.`,
          `${base} and ${n} differ only in the last switch. Everything else cancels, and the result is 1.`,
          `${base} ^ ${base + 1} is 1. Then ${n} comes in, which ends with a 0, so the 1 just fills it up: ${n + 1}.`,
          'The last row is full too, so nothing is left over at all. The result is 0.',
        ][rest], { gone: rest === 3 ? [...full, ...row] : full, ...(rest < 3 && { good: row }) }, { n, rest, result: out })
        return out
      },
      code: {
        python: `
def check_number(n):
    rest = n % 4                     #@ rest
    if rest == 0:
        return n                     #@ zero
    if rest == 1:
        return 1                     #@ one
    if rest == 2:
        return n + 1                 #@ two
    return 0                         #@ full
`,
        js: `
function checkNumber(n) {
  const rest = n % 4;                //@ rest
  if (rest === 0) return n;          //@ zero
  if (rest === 1) return 1;          //@ one
  if (rest === 2) return n + 1;      //@ two
  return 0;                          //@ full
}
`,
        java: `
class Solution {
  static long checkNumber(long n) {
    long rest = n % 4;               //@ rest
    if (rest == 0) return n;         //@ zero
    if (rest == 1) return 1;         //@ one
    if (rest == 2) return n + 1;     //@ two
    return 0;                        //@ full
  }
}
`,
        cpp: `
long long checkNumber(long long n) {
  long long rest = n % 4;            //@ rest
  if (rest == 0) return n;           //@ zero
  if (rest == 1) return 1;           //@ one
  if (rest == 2) return n + 1;       //@ two
  return 0;                          //@ full
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives n for every even n',
      js: `
function checkNumber(n) {
  if (n % 2 === 0) return n;
  return n % 4 === 1 ? 1 : 0;
}
`,
    },
    {
      name: 'Adds the numbers up',
      js: `
function checkNumber(n) {
  let total = 0;
  for (let k = 1; k <= Math.min(n, 1e7); k++) total += k;
  return total;
}
`,
    },
    {
      name: 'Lets the groups of four begin at 1',
      js: `
function checkNumber(n) {
  return [n, 1, n + 1, 0][(n - 1) % 4];
}
`,
    },
    {
      name: 'Looks at 32 switches only',
      js: `
function checkNumber(n) {
  let total = 0;
  for (let i = 0, worth = 1; i < 32; i++, worth *= 2) {
    const full = Math.floor((n + 1) / (2 * worth)), over = (n + 1) % (2 * worth);
    if ((full * worth + Math.max(0, over - worth)) % 2) total += worth;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Seeing only half of the pattern', text: 'For 4 and 8 the result is `n`, and it is tempting to say that of all even numbers. But 2, 6 and 10 give one more than `n`. Work out at least eight results before you believe a pattern.', wrong: 'Gives n for every even n', shows: { n: 6 } },
    { title: 'Beginning the groups at 1', text: 'The numbers 1 to 4 do not have the same beginning in base two: 4 is 100 and the others begin with 0. They do not cancel, 4 is left over. A group that begins with a multiple of four always cancels, so put the 0 in front.', wrong: 'Lets the groups of four begin at 1', shows: { n: 2 } },
    { title: 'Adding instead of combining', text: 'XOR is like adding in base two without ever carrying. `1 + 2` and `1 ^ 2` are both 3, but `3 + 3` is 6 and `3 ^ 3` is 0.', wrong: 'Adds the numbers up', shows: { n: 6 } },
    { title: 'Using ^ on large numbers in JavaScript', text: '`5000000000 ^ 0` is 705032704, because everything above 32 bits is cut off. Either stay with `%` and `/`, or write the numbers as `BigInt`.' },
  ],
  questions: [
    { q: 'How do I get the XOR of a range such as 20 to 50?', a: 'Combine the result for 50 with the result for 19. The numbers 1 to 19 are in both, so they cancel, and 20 to 50 remain. That is the same idea as with running totals, only that XOR undoes itself.' },
    { q: 'How does the receiver find the lost message?', a: 'It combines all numbers that arrived and then the result for 1 to `n`. Every number that arrived is in it twice and cancels. What remains is the missing one.' },
    { q: 'Does it work with groups of two?', a: 'Not quite. An even number and the next one give 1, not 0. Two such pairs give `1 ^ 1`, which is 0, and that is why four is the first size at which everything is gone.' },
    { q: 'Is there a similar pattern for the sum?', a: 'The sum never cancels, but it has its own shortcut: 1 + 2 + … + n is `n * (n + 1) / 2`. There the first and the last number are paired, the second and the last but one, and so on.' },
  ],
  related: ['number-without-a-partner', 'missing-number-from-zero-to-n', 'how-many-ones-in-base-two'],
}
