const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const DIGITS = 10000
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const shown = (x) => ((x % DIGITS) + DIGITS) % DIGITS
const minus = (x) => String(x).replace('-', '−')
const signed = (x) => (x < 0 ? `(−${-x})` : x)
const numbersOf = (factors, first, upTo) => { const row = [...first]; while (row.length <= upTo) row.push(shown(sum(factors.map((f, i) => f * row[row.length - 1 - i])))); return row }
// All products of two strips, collected by the sum of their places
const times = (a, b) => range(0, a.length + b.length - 1).map((at) => sum(range(Math.max(0, at - b.length + 1), Math.min(at, a.length - 1) + 1).map((i) => a[i] * b[at - i])) % DIGITS || 0)
const second = (strip, start) => strip.filter((_, i) => i % 2 === start)
const ROW = { type: 'row', label: 'the machine, places from 0' }
const STRIPS = { type: 'grid', label: 'two strips, places from 0' }
const strips = (named, tone = {}) => { const wide = Math.max(...named.map(([, s]) => s.length)); return { rows: named.map(([, s]) => range(0, wide).map((i) => (s[i] === undefined ? '' : minus(s[i])))), left: named.map(([name]) => name), top: range(0, wide), tone } }

export default {
  rank: 21026,
  title: 'A rule with many terms, a billion steps on',
  known: ['Bostan–Mori algorithm', 'linear recurrence'],
  also: ['n-th term of a linear recurrence', 'kitamasa', 'generating function p over q', 'matrix exponentiation too slow'],
  level: 'very hard',
  sections: ['number-theory'],
  parts: { 'dp-advanced': 'partitions-and-recurrences', 'number-theory': 'modular-arithmetic' },
  tags: ['maths', 'remainders', 'matrix', 'divide and conquer', 'dynamic programming'],
  topics: [],
  about: 'A lottery machine makes each number out of the last 600 by a secret rule. You know the rule. What does it show a billion draws later?',

  task: [
    'A lottery machine shows numbers from 0 to 9999, and they look like pure chance. But you have found out how it works. Let k be the length of `factors`. For the next number the machine multiplies the last one by `factors[0]`, the one before by `factors[1]` and so on, back to the k-th last. It adds all this up and shows the last four digits, as a number.',
    'The list `first` holds the k numbers at the places 0 to k − 1. Return the number that the machine shows at `place`. The places are counted from 0 as well.',
  ],
  call: {
    name: 'numberOfTheMachine',
    takes: {
      factors: { type: 'int[]', label: 'Factors, for the last one first', min: 0, max: 9999, least: 1, upTo: 600, most: 3 },
      first: { type: 'int[]', label: 'The first numbers', min: 0, max: 9999, least: 1, upTo: 600, most: 3 },
      place: { type: 'int', label: 'Place, counted from 0', min: 0, max: 1000000000, most: 11 },
    },
    gives: 'int',
    valid: ({ factors, first }) => (factors.length === first.length ? undefined : 'There have to be as many first numbers as factors.'),
  },
  examples: [
    { in: { factors: [1, 2], first: [3, 1], place: 9 }, out: 681, why: 'The third number is 1 · 1 + 2 · 3 = 7, the next one 1 · 7 + 2 · 1 = 9. It goes on with 23, 41, 87, 169, 343 and 681, which stands at place 9.' },
    { in: { factors: [30], first: [7], place: 4 }, out: 0, why: 'With one factor it is 7 · 30 · 30 · 30 · 30 = 5,670,000. The last four digits are all 0.' },
    { in: { factors: [0, 1, 1], first: [5, 2, 4], place: 6 }, out: 13, why: 'The last number does not count, its factor is 0. Behind 5, 2, 4 come 2 + 5 = 7, then 4 + 2 = 6, 7 + 4 = 11 and 6 + 7 = 13.' },
    { in: { factors: [8, 3], first: [9, 6], place: 0 }, out: 9, why: 'Place 0 is the first of the given numbers. Nothing has to be worked out.' },
  ],
  limits: [
    { is: '1 to 600 factors', so: 'A table of 600 by 600 has 360,000 cells. Multiplying two of them takes 216 million products.' },
    { is: 'Places up to 1,000,000,000', so: 'One number after the other would be 600 billion products. But a billion can be halved only 30 times until nothing is left.' },
    { is: 'Factors and numbers from 0 to 9,999', so: 'One product stays below 100 million. 600 of them together need 64 bits.', met: ({ factors, first }) => factors.length > 21 && factors.every((f) => f === 9999) && first.every((x) => x === 9999) },
  ],
  hints: [
    'The rule is a statement about the whole endless row: take it, subtract `factors[0]` times the row moved on by one place, `factors[1]` times the row moved on by two, and so on. What is left from place k on?',
    'So the row times a short strip 1, −`factors[0]`, −`factors[1]` … gives another short strip. Times here means that all products are collected by the sum of their places. Both strips may be multiplied by a third one, and the row stays the same.',
    'Find a third strip that makes every second entry of the first one 0. Then even and odd places no longer have anything to do with each other. Which half can you throw away, and where does your place move to?',
  ],
  asks: {
    views: { numbers: ROW },
    *steps({ factors, first, place }) {
      const row = numbersOf(factors, first, place), part = (n) => range(0, place + 1).map((i) => (i < n ? row[i] : ''))
      yield { say: `The machine begins with ${first.join(' and ')}. ${place} is the place we ask for, counted from 0.`, numbers: { cells: part(2), at: { place }, tone: { kept: [0, 1] } } }
      yield { say: `The next number: 1 times the last one plus 2 times the one before. 1 · ${row[1]} + 2 · ${row[0]} = ${row[2]}.`, numbers: { cells: part(3), at: { place }, tone: { pair: [0, 1], now: [2] } } }
      yield { say: `Now the last two are ${row[1]} and ${row[2]}: 1 · ${row[2]} + 2 · ${row[1]} = ${row[3]}. The first factor always belongs to the last number.`, numbers: { cells: part(4), at: { place }, tone: { pair: [1, 2], now: [3] } } }
      yield { say: `It goes on like that. At place ${place} stands ${row[place]}. If a number were longer, only its last four digits would be shown.`, numbers: { cells: part(place + 1), at: { place }, tone: { good: [place] } } }
    },
  },
  hidden: [
    { name: 'The last of the given numbers', in: { factors: [4, 7, 1], first: [2, 8, 5], place: 2 }, breaks: 'Counting the places from 1, or using the rule at least once. Place 2 is still one of the given numbers.', catches: ['Counts the places from 1'] },
    { name: 'The first one the rule makes', in: { factors: [5, 1, 3], first: [1, 0, 2], place: 3 }, breaks: 'Giving the first factor to the oldest number. It belongs to the last one: 5 · 2 + 1 · 0 + 3 · 1 = 13.', catches: ['Gives the first factor to the oldest number', 'Counts the places from 1'] },
    { name: 'A single factor', in: { factors: [17], first: [9999], place: 1000 }, breaks: 'Code that always looks back at two numbers or more.', catches: ['Counts the places from 1'] },
    { name: 'The same number twice at the start', in: { factors: [1, 1], first: [6, 6], place: 40 }, breaks: 'Believing that the row repeats as soon as one number comes again. The next one depends on both of the last two.', catches: ['Waits until one number comes again'] },
    { name: 'The oldest number does not count', in: { factors: [3, 2, 0], first: [7, 1, 4], place: 25 }, breaks: 'A last factor of 0. Whoever reads the factors backwards makes it the most important one.', catches: ['Gives the first factor to the oldest number'] },
    { name: 'Only the oldest one counts', in: { factors: [0, 0, 0, 1], first: [11, 22, 33, 44], place: 402 }, breaks: 'Mixing up the two ends of the list. The four numbers take turns here, and with the newest one instead of the oldest it would be 44 for ever.', catches: ['Gives the first factor to the oldest number', 'Counts the places from 1'] },
    { name: 'Forty times 9999', in: { factors: Array(40).fill(9999), first: Array(40).fill(9999), place: 81 }, breaks: 'Adding up in 32 bits. Forty products of 9999 and 9999 make nearly 4 billion.', catches: ['Adds up in 32 bits'] },
    { name: 'Fifty large factors', size: 50, make: (r, n) => { const k = Math.min(50, n); return { factors: r.ints(k, 6500, 9999), first: r.ints(k, 6500, 9999), place: 20000 } }, breaks: 'A repetition that is not one, and sums of more than 2 billion in 32 bits.', catches: ['Waits until one number comes again', 'Gives the first factor to the oldest number', 'Counts the places from 1', 'Adds up in 32 bits'] },
    { name: 'Most factors, not so far', size: 600, make: (r, n) => ({ factors: r.ints(n, 5000, 9999), first: r.ints(n, 5000, 9999), place: 4000 }), breaks: 'Multiplying tables although only 4,000 numbers have to be made. And 600 products need more than 32 bits.', catches: ['a-table-for-many-steps: python, js, java', 'Adds up in 32 bits', 'Counts the places from 1'], near: ['a-table-for-many-steps: cpp'] },
    { name: 'Forty factors, far away', size: 40, make: (r, n) => { const k = Math.min(40, n); return { factors: r.ints(k, 0, 9999), first: r.ints(k, 0, 9999), place: 1e9 - 1 } }, breaks: 'Making one number after the other. A billion of them with forty products each take minutes.', catches: ['one-after-the-other', 'Waits until one number comes again'] },
    { name: 'Most factors, a billion steps', size: 600, make: 'random', breaks: 'Tables of 600 by 600. Thirty times 216 million products are far too many.', catches: ['one-after-the-other', 'a-table-for-many-steps'] },
    { name: 'Most factors, all of them 9999', size: 600, make: (r, n) => ({ factors: Array(n).fill(9999), first: Array(n).fill(9999), place: 536870911 }), breaks: 'A place with nothing but ones in base two, where every halving has to keep the odd half.', catches: ['one-after-the-other', 'a-table-for-many-steps'] },
    { name: '600 numbers that take turns', size: 600, make: (r, n) => ({ factors: [...Array(n - 1).fill(0), 1], first: r.ints(n, 0, 9999), place: 1e9 }), want: ({ first, place }) => first[place % first.length], breaks: 'Losing the order of the places. The row repeats after 600 numbers, so the answer is one of those that were given.', catches: ['one-after-the-other', 'a-table-for-many-steps', 'Counts the places from 1'] },
  ],
  random: (r, n) => { const k = n ?? r.int(1, 3), top = n ? 9999 : r.pick([2, 4, 9]); return { factors: r.ints(k, 0, top), first: r.ints(k, 0, top), place: n ? 1e9 - r.int(0, 1e6) : r.int(0, 11) } },
  worst: (n) => ({ factors: range(0, n).map((i) => (i * 7919 + 13) % 10000), first: range(0, n).map((i) => (i * 104729 + 5) % 10000), place: 1e9 - 1 }),

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Make one number after the other',
      time: 'O(n · k)', space: 'O(k)',
      growth: false,
      cost: 'n is the place and k the number of factors. Each number takes k products. For place 10,000 and 40 factors that is done at once, for a billion and 600 it would take hours.',
      idea: [
        'Keep the last k numbers, the newest one in front. Then they lie just as the factors do: first with first, second with second.',
        'For each new number multiply the pairs, add up, and keep the last four digits. Put it in front and drop the oldest one. Do this until the place is reached.',
      ],
      right: 'This is what the machine does. It may forget the digits before the last four at each step, because they only ever add multiples of 10,000 to later numbers, and these do not change the last four digits.',
      use: 'As long as place times factors stays below some hundred million. It is also the way to test any faster one.',
      views: { numbers: ROW },
      *steps({ factors, first, place }) {
        const k = factors.length, row = numbersOf(factors, first, place), part = (n) => ({ cells: range(0, Math.max(place + 1, k)).map((i) => (i < n ? row[i] : '')), at: { place } })
        if (place < k) {
          yield { at: 'given', say: `Place ${place} is one of the given numbers.`, vars: {}, numbers: part(k) }
          yield { at: [], say: `Return ${first[place]}.`, vars: {}, numbers: { ...part(k), tone: { good: [place] } } }
          return first[place]
        }
        yield { at: 'begin', say: `The last ${k === 1 ? 'number is' : `${k} numbers are`} known. Everything else follows from ${k === 1 ? 'it' : 'them'}.`, vars: {}, numbers: { ...part(k), tone: { kept: range(0, k) } } }
        for (let at = k; at <= place; at++) {
          const all = sum(factors.map((f, i) => f * row[at - 1 - i]))
          yield { at: ['next', 'keep'], say: `Place ${at}: ${factors.map((f, i) => `${f} · ${row[at - 1 - i]}`).join(' + ')} = ${all}.${all >= DIGITS ? ` The last four digits are ${row[at]}.` : ''}`, vars: { next: row[at] }, numbers: { ...part(at + 1), tone: { pair: range(at - k, at), now: [at] } } }
        }
        yield { at: 'end', say: `Place ${place} is reached. Return ${row[place]}.`, vars: {}, numbers: { ...part(place + 1), tone: { good: [place] } } }
        return row[place]
      },
      code: {
        python: `
def number_of_the_machine(factors, first, place):
    if place < len(first):
        return first[place]                    #@ given
    last = first[::-1]                         #@ begin
    for _ in range(len(first), place + 1):
        total = sum(f * x for f, x in zip(factors, last))   #@ next
        last = [total % 10000] + last[:-1]     #@ keep
    return last[0]                             #@ end
`,
        js: `
function numberOfTheMachine(factors, first, place) {
  const k = factors.length;
  if (place < k) return first[place];          //@ given
  const last = first.slice().reverse();        //@ begin
  for (let at = k; at <= place; at++) {
    let total = 0;
    for (let i = 0; i < k; i++) total += factors[i] * last[i];   //@ next
    for (let i = k - 1; i > 0; i--) last[i] = last[i - 1];
    last[0] = total % 10000;                   //@ keep
  }
  return last[0];                              //@ end
}
`,
        java: `
class Solution {
  static int numberOfTheMachine(int[] factors, int[] first, int place) {
    int k = factors.length;
    if (place < k) return first[place];        //@ given
    long[] last = new long[k];                 //@ begin
    for (int i = 0; i < k; i++) last[i] = first[k - 1 - i];
    for (int at = k; at <= place; at++) {
      long total = 0;
      for (int i = 0; i < k; i++) total += factors[i] * last[i];   //@ next
      for (int i = k - 1; i > 0; i--) last[i] = last[i - 1];
      last[0] = total % 10000;                 //@ keep
    }
    return (int) last[0];                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int numberOfTheMachine(vector<int>& factors, vector<int>& first, int place) {
  int k = factors.size();
  if (place < k) return first[place];          //@ given
  vector<long long> last(first.rbegin(), first.rend());   //@ begin
  for (int at = k; at <= place; at++) {
    long long total = 0;
    for (int i = 0; i < k; i++) total += factors[i] * last[i];   //@ next
    for (int i = k - 1; i > 0; i--) last[i] = last[i - 1];
    last[0] = total % 10000;                   //@ keep
  }
  return last[0];                              //@ end
}
`,
      },
    },
    {
      id: 'a-table-for-many-steps',
      name: 'A table for 1, 2, 4, 8 steps at once',
      time: 'O(k³ · log n)', space: 'O(k²)',
      growth: false,
      cost: 'k is the number of factors and n the place. Each doubling multiplies two tables of k by k, which takes k³ products. For 40 factors that is 64,000 and done quickly, for 600 it is 216 million, and there are 30 doublings.',
      idea: [
        'One step of the machine takes the last k numbers and makes the last k numbers of the next moment. Each new one is a fixed sum of the old ones, so the step can be written as a table: the factors in the first row, and below them rows that only hand the numbers on.',
        'Such a table times itself does two steps at once, that one times itself four. Write the number of steps in base two, and apply only the tables whose digit is 1.',
      ],
      right: 'Cell (r, c) of a table says how much of the old number c goes into the new number r. Two steps one after the other lead from c to r through every number in between, and adding up these products is just what the product of two tables does. All steps use the same table, so their order does not matter.',
      use: 'For rules with up to about 60 factors. It also works for several rows that depend on each other, where the strips of the third way do not help.',
      views: { table: { type: 'grid', label: 'table for this many steps' }, last: { type: 'row', label: 'the last numbers, newest first', index: false } },
      *steps({ factors, first, place }) {
        const k = factors.length, show = (t, tone = {}) => ({ rows: t, tone })
        if (place < k) {
          yield { at: 'given', say: `Place ${place} is one of the given numbers.`, vars: {}, table: show([factors]), last: { cells: [...first].reverse() } }
          yield { at: [], say: `Return ${first[place]}.`, vars: {}, last: { cells: [...first].reverse(), tone: { good: [k - 1 - place] } } }
          return first[place]
        }
        let table = range(0, k).map((r) => range(0, k).map((c) => (r ? (c === r - 1 ? 1 : 0) : factors[c]))), last = [...first].reverse(), steps = place - k + 1, size = 1
        yield { at: ['table', 'begin'], say: `The first row makes the new number out of the last ${k === 1 ? 'one' : k}.${k > 1 ? ' The others only hand numbers on by one place.' : ''} We need ${steps} ${steps === 1 ? 'step' : 'steps'}.`, vars: { steps }, table: show(table, { now: range(0, k).map((c) => [0, c]) }), last: { cells: last } }
        while (steps > 0) {
          if (steps % 2) {
            last = table.map((row) => shown(sum(row.map((x, c) => x * last[c]))))
            yield { at: 'apply', say: `${steps} is odd, so the table for ${size} ${size === 1 ? 'step' : 'steps'} is used. The newest number is ${last[0]} now.`, vars: { steps }, table: show(table), last: { cells: last, tone: { now: range(0, k) } } }
          }
          if (steps === 1) break
          table = table.map((row) => range(0, k).map((c) => shown(sum(row.map((x, m) => x * table[m][c]))))); size *= 2; steps = Math.floor(steps / 2)
          yield { at: ['square', 'halve'], say: `The table times itself does ${size} steps at once. ${steps} such ${steps === 1 ? 'step is' : 'steps are'} left.`, vars: { steps }, table: show(table, { now: table.flatMap((row, r) => row.map((_, c) => [r, c])) }), last: { cells: last } }
        }
        yield { at: 'end', say: `All steps are done. The newest number stands in front: ${last[0]}.`, vars: {}, last: { cells: last, tone: { good: [0] } } }
        return last[0]
      },
      code: {
        python: `
def number_of_the_machine(factors, first, place):
    k = len(factors)
    if place < k:
        return first[place]                    #@ given
    table = [factors[:]]                       #@ table
    for r in range(1, k):
        table.append([1 if c == r - 1 else 0 for c in range(k)])
    last = first[::-1]                         #@ begin
    steps = place - k + 1
    while True:
        if steps % 2:
            last = [sum(x * y for x, y in zip(row, last)) % 10000 for row in table]   #@ apply
        if steps == 1:
            return last[0]                     #@ end
        columns = list(zip(*table))
        table = [[sum(x * y for x, y in zip(row, col)) % 10000 for col in columns]
                 for row in table]             #@ square
        steps //= 2                            #@ halve
`,
        js: `
function numberOfTheMachine(factors, first, place) {
  const k = factors.length;
  if (place < k) return first[place];          //@ given
  let table = [factors];                       //@ table
  for (let r = 1; r < k; r++) table.push(factors.map((_, c) => +(c === r - 1)));
  const product = (row, list) => row.reduce((sum, x, c) => sum + x * list[c], 0) % 10000;
  let last = first.slice().reverse();          //@ begin
  let steps = place - k + 1;
  while (true) {
    if (steps % 2) {
      last = table.map((row) => product(row, last));   //@ apply
    }
    if (steps === 1) return last[0];           //@ end
    const twice = table.map(() => new Array(k).fill(0));
    for (let r = 0; r < k; r++) {
      for (let m = 0; m < k; m++) {
        for (let c = 0; c < k; c++) twice[r][c] += table[r][m] * table[m][c];
      }
      for (let c = 0; c < k; c++) twice[r][c] %= 10000;
    }
    table = twice;                             //@ square
    steps = Math.floor(steps / 2);             //@ halve
  }
}
`,
        java: `
class Solution {
  static int numberOfTheMachine(int[] factors, int[] first, int place) {
    int k = factors.length;
    if (place < k) return first[place];        //@ given
    long[][] table = new long[k][k];           //@ table
    for (int c = 0; c < k; c++) table[0][c] = factors[c];
    for (int r = 1; r < k; r++) table[r][r - 1] = 1;
    long[] last = new long[k];                 //@ begin
    for (int i = 0; i < k; i++) last[i] = first[k - 1 - i];
    int steps = place - k + 1;
    while (true) {
      if (steps % 2 == 1) {
        long[] next = new long[k];
        for (int r = 0; r < k; r++) {
          for (int c = 0; c < k; c++) next[r] += table[r][c] * last[c];
          next[r] %= 10000;
        }
        last = next;                           //@ apply
      }
      if (steps == 1) return (int) last[0];    //@ end
      long[][] twice = new long[k][k];
      for (int r = 0; r < k; r++) {
        for (int m = 0; m < k; m++) {
          for (int c = 0; c < k; c++) twice[r][c] += table[r][m] * table[m][c];
        }
        for (int c = 0; c < k; c++) twice[r][c] %= 10000;
      }
      table = twice;                           //@ square
      steps /= 2;                              //@ halve
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int numberOfTheMachine(vector<int>& factors, vector<int>& first, int place) {
  int k = factors.size();
  if (place < k) return first[place];          //@ given
  vector<vector<long long>> table(k, vector<long long>(k, 0));   //@ table
  for (int c = 0; c < k; c++) table[0][c] = factors[c];
  for (int r = 1; r < k; r++) table[r][r - 1] = 1;
  vector<long long> last(first.rbegin(), first.rend());   //@ begin
  int steps = place - k + 1;
  while (true) {
    if (steps % 2 == 1) {
      vector<long long> next(k, 0);
      for (int r = 0; r < k; r++) {
        for (int c = 0; c < k; c++) next[r] += table[r][c] * last[c];
        next[r] %= 10000;
      }
      last = next;                             //@ apply
    }
    if (steps == 1) return last[0];            //@ end
    vector<vector<long long>> twice(k, vector<long long>(k, 0));
    for (int r = 0; r < k; r++) {
      for (int m = 0; m < k; m++) {
        for (int c = 0; c < k; c++) twice[r][c] += table[r][m] * table[m][c];
      }
      for (int c = 0; c < k; c++) twice[r][c] %= 10000;
    }
    table.swap(twice);                         //@ square
    steps /= 2;                                //@ halve
  }
}
`,
      },
    },
    {
      id: 'throw-away-every-second-place',
      name: 'Throw away every second place',
      time: 'O(k² · log n)', space: 'O(k)',
      growth: false,
      cost: 'k is the number of factors and n the place. Each halving multiplies two pairs of strips, and only every second result is worked out. That is about k² products, 360,000 for 600 factors, and there are at most 30 halvings.',
      idea: [
        'Write the rule as a strip, `bottom`: a 1, and behind it the factors with a minus. Multiply the endless row by it, as you multiply long numbers, but without carrying. From place k on everything becomes 0, for that is what the rule says. Only k numbers are left, the strip `top`. So: row times bottom = top.',
        'Both sides may be multiplied by another strip. Take `bottom` itself, but turn the sign at every odd place. In the product all odd places become 0, because each pair of products is there once with plus and once with minus.',
        'A rule with only even places links even places of the row with even ones, and odd ones with odd ones. So keep the half that our place belongs to and close the gaps. The rule has as many terms as before, and the place has been halved. At place 0 the answer stands at the front of `top`.',
      ],
      right: 'The row is the only one that fits both strips, because `bottom` begins with a 1: place after place its next number is forced. Multiplying both sides by the same strip does not change that. If the new bottom has only even places, then the kept places alone, closed up, fit the kept part of top and bottom in the same way. So every halving leaves the same kind of question with the same answer. At place 0 the row begins with top[0] divided by bottom[0], and that is always 1.',
      use: 'When a rule has hundreds of terms. It needs no division, so it works for the remainder of any number, whether it is prime or not.',
      views: { places: { type: 'row', label: 'places that are still there', index: false }, strips: STRIPS },
      *steps({ factors, first, place }) {
        let bottom = [1, ...factors.map((f) => (f ? -f : 0))], top = times(first, bottom).slice(0, first.length), n = place, left = range(0, place + 1)
        const places = (tone = {}) => ({ cells: left, tone }), two = () => [['top', top], ['bottom', bottom]]
        yield { at: 'bottom', say: `The rule as a strip: 1 and the factors with a minus. Row times bottom gives 0 from place ${first.length} on.`, vars: {}, places: places({ now: [place] }), strips: strips([['bottom', bottom]], { now: range(0, bottom.length).map((i) => [0, i]) }) }
        yield { at: 'top', say: `What is left before that is the top: ${first.length === 1 ? `only the first number, ${first[0]}` : `${first[0]} at place 0, and ${first[1]} + ${signed(bottom[1])} · ${first[0]} = ${minus(top[1])} at place 1`}.`, vars: { n }, strips: strips(two(), { now: range(0, top.length).map((i) => [0, i]) }) }
        while (n > 0) {
          const turned = bottom.map((b, i) => (i % 2 && b ? -b : b)), start = n % 2
          yield { at: 'turn', say: 'Take the bottom and turn the signs at the odd places. Top and bottom are both multiplied by it.', vars: { n }, places: places({ now: [left.length - 1] }), strips: strips([...two(), ['turned', turned]], { now: turned.flatMap((_, i) => (i % 2 ? [[2, i]] : [])) }) }
          const a = times(top, turned), b = times(bottom, turned)
          yield {
            at: ['thin', 'halve'], say: `The odd places of the bottom have become 0. Place ${n} is ${start ? 'odd' : 'even'}, so ${start ? 'odd' : 'even'} places stay. ${n} becomes ${Math.floor(n / 2)}.`, vars: { n: Math.floor(n / 2) },
            places: places({ gone: range(0, left.length).filter((i) => i % 2 !== start), now: [left.length - 1] }),
            strips: strips([['top', a], ['bottom', b]], { gone: [...a.flatMap((_, i) => (i % 2 !== start ? [[0, i]] : [])), ...b.flatMap((_, i) => (i % 2 ? [[1, i]] : []))], now: [...a.flatMap((_, i) => (i % 2 === start ? [[0, i]] : [])), ...b.flatMap((_, i) => (i % 2 ? [] : [[1, i]]))] }),
          }
          top = second(a, start); bottom = second(b, 0); left = second(left, start); n = Math.floor(n / 2)
        }
        const answer = shown(top[0])
        yield { at: 'end', say: `Our place is the first one now, and the bottom begins with 1. So the answer is the front of the top: ${answer}${top[0] < 0 ? `, which is ${minus(top[0])} + 10000` : ''}.`, vars: { n }, places: places({ good: [0] }), strips: strips(two(), { good: [[0, 0]] }) }
        return answer
      },
      code: {
        python: `
from operator import mul

def number_of_the_machine(factors, first, place):
    bottom = [1] + [-f for f in factors]       #@ bottom
    top = []
    for at in range(len(first)):
        top.append(sum(first[i] * bottom[at - i] for i in range(at + 1)))   #@ top
    n = place
    while n > 0:
        turned = [-b if i % 2 else b for i, b in enumerate(bottom)]   #@ turn
        top = every_second(top, turned, n % 2)   #@ thin
        bottom = every_second(bottom, turned, 0)   #@ thin
        n //= 2                                #@ halve
    return top[0] % 10000                      #@ end

def every_second(a, b, start):
    back, end = b[::-1], len(b) - 1
    kept = []
    for at in range(start, len(a) + end, 2):
        low = max(0, at - end)
        kept.append(sum(map(mul, a[low:at + 1], back[low + end - at:])) % 10000)   #@ thin
    return kept
`,
        js: `
function numberOfTheMachine(factors, first, place) {
  let bottom = [1, ...factors.map((f) => -f)];   //@ bottom
  let top = everySecond(first, bottom, 0, 1).slice(0, first.length);   //@ top
  let n = place;
  while (n > 0) {
    const turned = bottom.map((b, i) => (i % 2 ? -b : b));   //@ turn
    top = everySecond(top, turned, n % 2, 2);   //@ thin
    bottom = everySecond(bottom, turned, 0, 2);   //@ thin
    n = Math.floor(n / 2);                     //@ halve
  }
  return ((top[0] % 10000) + 10000) % 10000;   //@ end
}

function everySecond(a, b, start, step) {
  const kept = [];
  for (let at = start; at < a.length + b.length - 1; at += step) {
    let total = 0;
    for (let i = Math.max(0, at - b.length + 1); i < a.length && i <= at; i++) {
      total += a[i] * b[at - i];
    }
    kept.push(total % 10000);
  }
  return kept;
}
`,
        java: `
class Solution {
  static int numberOfTheMachine(int[] factors, int[] first, int place) {
    int k = factors.length;
    long[] bottom = new long[k + 1], top = new long[k];
    bottom[0] = 1;                             //@ bottom
    for (int i = 0; i < k; i++) bottom[i + 1] = -factors[i];
    for (int at = 0; at < k; at++) {
      for (int i = 0; i <= at; i++) top[at] += first[i] * bottom[at - i];   //@ top
    }
    int n = place;
    while (n > 0) {
      long[] turned = bottom.clone();          //@ turn
      for (int i = 1; i <= k; i += 2) turned[i] = -turned[i];
      top = everySecond(top, turned, n % 2);   //@ thin
      bottom = everySecond(bottom, turned, 0);   //@ thin
      n /= 2;                                  //@ halve
    }
    return (int) (((top[0] % 10000) + 10000) % 10000);   //@ end
  }

  static long[] everySecond(long[] a, long[] b, int start) {
    long[] kept = new long[(a.length + b.length - start) / 2];
    for (int k = 0; k < kept.length; k++) {
      int at = start + 2 * k;
      long total = 0;
      for (int i = Math.max(0, at - b.length + 1); i < a.length && i <= at; i++) {
        total += a[i] * b[at - i];
      }
      kept[k] = total % 10000;
    }
    return kept;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> everySecond(vector<long long>& a, vector<long long>& b, int start) {
  vector<long long> kept;
  int la = a.size(), lb = b.size();
  for (int at = start; at < la + lb - 1; at += 2) {
    long long total = 0;
    for (int i = at < lb ? 0 : at - lb + 1; i < la && i <= at; i++) {
      total += a[i] * b[at - i];
    }
    kept.push_back(total % 10000);
  }
  return kept;
}

int numberOfTheMachine(vector<int>& factors, vector<int>& first, int place) {
  int k = factors.size();
  vector<long long> bottom = {1}, top(k, 0);   //@ bottom
  for (int f : factors) bottom.push_back(-f);
  for (int at = 0; at < k; at++) {
    for (int i = 0; i <= at; i++) top[at] += first[i] * bottom[at - i];   //@ top
  }
  int n = place;
  while (n > 0) {
    vector<long long> turned = bottom;         //@ turn
    for (int i = 1; i <= k; i += 2) turned[i] = -turned[i];
    top = everySecond(top, turned, n % 2);     //@ thin
    bottom = everySecond(bottom, turned, 0);   //@ thin
    n /= 2;                                    //@ halve
  }
  return ((top[0] % 10000) + 10000) % 10000;   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the first factor to the oldest number',
      js: `
function numberOfTheMachine(factors, first, place) {
  const k = factors.length, last = first.slice();
  if (place < k) return first[place];
  for (let at = k; at <= place; at++) {
    let total = 0;
    for (let i = 0; i < k; i++) total += factors[i] * last[i];
    last.shift();
    last.push(total % 10000);
  }
  return last[k - 1];
}
`,
    },
    {
      name: 'Counts the places from 1',
      js: `
function numberOfTheMachine(factors, first, place) {
  let bottom = [1, ...factors.map((f) => -f)];
  const second = (a, b, start, step) => {
    const kept = [];
    for (let at = start; at < a.length + b.length - 1; at += step) {
      let total = 0;
      for (let i = Math.max(0, at - b.length + 1); i < a.length && i <= at; i++) total += a[i] * b[at - i];
      kept.push(total % 10000);
    }
    return kept;
  };
  let top = second(first, bottom, 0, 1).slice(0, first.length);
  for (let n = Math.max(0, place - 1); n > 0; n = Math.floor(n / 2)) {
    const turned = bottom.map((b, i) => (i % 2 ? -b : b));
    top = second(top, turned, n % 2, 2);
    bottom = second(bottom, turned, 0, 2);
  }
  return ((top[0] % 10000) + 10000) % 10000;
}
`,
    },
    {
      name: 'Waits until one number comes again',
      js: `
function numberOfTheMachine(factors, first, place) {
  const k = factors.length, row = first.slice(), seen = new Map();
  for (let at = 0; at <= place; at++) {
    if (at >= k) {
      let total = 0;
      for (let i = 0; i < k; i++) total += factors[i] * row[at - 1 - i];
      row.push(total % 10000);
    }
    if (seen.has(row[at])) {
      const before = seen.get(row[at]);
      return row[before + ((place - before) % (at - before))];
    }
    seen.set(row[at], at);
  }
  return row[place];
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function numberOfTheMachine(factors, first, place) {
  const k = factors.length, last = first.slice().reverse();
  if (place < k) return first[place];
  for (let at = k; at <= place; at++) {
    let total = 0;
    for (let i = 0; i < k; i++) total = (total + factors[i] * last[i]) | 0;
    last.pop();
    last.unshift(((total % 10000) + 10000) % 10000);
  }
  return last[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Factors the wrong way round', text: 'In the list of numbers the newest stands at the end, in the list of factors its factor stands at the front. Two loops in the same direction pair them wrongly. Turn one of the two lists round first.', wrong: 'Gives the first factor to the oldest number', shows: { factors: [2, 5], first: [1, 3], place: 2 } },
    { title: 'A number comes again, so the row repeats', text: 'With one factor that is right. With more of them the next number depends on all of the last k, and the row repeats only when all k come again. With two factors that can take far longer than 10,000 numbers, with 600 nobody will live to see it.', wrong: 'Waits until one number comes again', shows: { factors: [1, 1], first: [2, 0], place: 7 } },
    { title: 'One place off', text: 'The first number the rule makes stands at place k, not k + 1, because the given ones have the places 0 to k − 1. Try the code with a place below k and with k itself.', wrong: 'Counts the places from 1', shows: { factors: [3], first: [2], place: 1 } },
  ],
  questions: [
    { q: 'Why may I multiply both strips by a third one?', a: 'The rule says: row times bottom is top. If two things are equal, they stay equal when both are multiplied by the same. The row itself is not touched. Only the way it is described changes, like 2/3 and 4/6.' },
    { q: 'Why do the odd places of the bottom become 0?', a: 'An odd place is the sum of an even and an odd one. The product of bottom[2] with the turned bottom[1] has a minus, that of bottom[1] with the turned bottom[2] has none. So each such pair adds up to 0.' },
    { q: 'What happens to numbers below 0?', a: 'They are remainders like all others: −3 and 9997 leave the same rest when divided by 10,000. In Python `%` makes them positive by itself, in the other languages add 10,000 at the very end.' },
    { q: 'Can it be even faster?', a: 'Yes. The work is in multiplying strips, and there are quicker ways to do that than every entry with every other. With a fast Fourier transform one halving costs about k · log k steps, which pays off from some thousand factors on.' },
    { q: 'What if I want many numbers in a row?', a: 'Then find the k numbers before the stretch in this way, and go on with the rule from there, one number after the other. Asking for each place on its own would do the same halvings again and again.' },
  ],
  related: ['a-very-long-staircase', 'fibonacci-number-with-a-huge-index', 'each-number-is-the-sum-of-the-three-before', 'multiply-two-tables'],
}
