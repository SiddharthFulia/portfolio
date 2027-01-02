const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const big = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ',')
const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => (a / gcd(a, b)) * b
const digitsOf = (x) => [...String(x)].map(Number)
const fair = (x) => digitsOf(x).every((d) => !d || x % d === 0)
// What the quick way keeps: table[left][place of the common multiple][remainder by 252]
const PARTS = range(1, 2521).filter((m) => 2520 % m === 0), PLACE = new Map(PARTS.map((m, i) => [m, i])), TABLE = [null]
const tableOf = (left) => {
  while (TABLE.length <= left) {
    const last = TABLE.at(-1)
    TABLE.push(PARTS.map((m) => range(0, 252).map((r) => range(0, 10).reduce((sum, d) => { const all = lcm(m, d || 1), now = 10 * r + d; return sum + (last ? last[PLACE.get(all)][now % 252] : now % all ? 0 : 1) }, 0))))
  }
  return TABLE[left]
}
// The fair numbers below x, place by place: for each place the smaller digits with their ways
const placesOf = (x) => {
  const digits = digitsOf(x), out = []
  let rest = 0, common = 1, total = 0
  for (const [i, digit] of digits.entries()) {
    const left = digits.length - 1 - i
    const smaller = range(0, digit).map((d) => { const all = lcm(common, d || 1), now = 10 * rest + d; return { d, all, now: left ? now % 252 : now, ways: left ? tableOf(left)[PLACE.get(all)][now % 252] : now % all ? 0 : 1 } })
    total += smaller.reduce((sum, s) => sum + s.ways, 0)
    out.push({ i, digit, left, rest, common, smaller, total })
    rest = (10 * rest + digit) % 252; common = lcm(common, digit || 1)
  }
  return out
}
const below = (x) => placesOf(x).at(-1).total
const ANSWERS = { type: 'row', label: 'answers' }
const answersOf = (done, n, tone = {}) => ({ cells: range(0, n).map((i) => done[i] ?? ''), tone })

// The quick way in JavaScript. One of the wrong answers is this code with one line changed.
const ONE_TABLE = `
const parts = [], joined = [], table = [];
for (let m = 1; m <= 2520; m++) if (2520 % m === 0) parts.push(m);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

function build(longest) {
  for (const m of parts) {
    const row = [];
    for (let d = 0; d < 10; d++) row.push(parts.indexOf(d ? (m / gcd(m, d)) * d : m));
    joined.push(row);
  }
  for (let left = 1; left < longest; left++) {
    table[left] = joined.map((row) => {
      const ways = new Float64Array(252);
      for (let r = 0; r < 252; r++) {
        for (let d = 0; d < 10; d++) {
          const now = 10 * r + d;
          if (left === 1) ways[r] += now % parts[row[d]] === 0 ? 1 : 0;       //@ one
          else ways[r] += table[left - 1][row[d]][now % 252];     //@ more
        }
      }
      return ways;
    });
  }
}

function below(x) {
  const digits = [...String(x)].map(Number);
  let total = 0, rest = 0, common = 0;
  digits.forEach((digit, i) => {
    const left = digits.length - 1 - i;
    for (let d = 0; d < digit; d++) {
      const now = 10 * rest + d, all = joined[common][d];
      if (left > 0) total += table[left][all][now % 252];         //@ add
      else if (now % parts[all] === 0) total++;    //@ last
    }
    rest = (10 * rest + digit) % 252;
    common = joined[common][digit];
  });
  return total;
}

function fairPacks(first, last) {
  if (!joined.length) build(17);
  return first.map((a, i) => below(last[i] + 1) - below(a));      //@ answer
}
`

export default {
  rank: 21023,
  title: 'Divisible by each of its digits',
  known: ['digit dp with lcm and remainder', 'digit dp modulo 2520'],
  also: ['count numbers divisible by all their nonzero digits', 'self dividing numbers in a large range', 'numbers divisible by every digit'],
  level: 'very hard',
  sections: ['numbers', 'number-theory'],
  parts: { 'dp-advanced': 'digit-dp', numbers: 'digits', 'number-theory': 'modular-arithmetic' },
  tags: ['dynamic programming', 'digit by digit', 'remainders', 'memoization'],
  topics: [],
  about: 'A pack is fair when its marbles can be shared evenly among as many children as each digit of its number says. How many are?',

  task: [
    'A factory sells packs of marbles, and the number of marbles is printed on each pack. A pack is called fair when its marbles can be shared evenly among `d` children for every digit `d` of the printed number. A 0 among the digits is left out. So 306 is fair, because 3 and 6 divide it, and 314 is not, because 3 does not.',
    'There is a pack for every number. For each question `i` return how many of the packs with `first[i]` to `last[i]` marbles are fair, both ends included.',
  ],
  call: {
    name: 'fairPacks',
    takes: {
      first: { type: 'long[]', label: 'From', min: 1, max: 1e15, least: 1, upTo: 1000, most: 2 },
      last: { type: 'long[]', label: 'To', min: 1, max: 1e15, least: 1, upTo: 1000, most: 2 },
    },
    gives: 'long[]',
    valid({ first, last }) {
      if (first.length !== last.length) return 'Each question needs a first and a last number.'
      if (first.some((a, i) => a > last[i])) return 'No first number may be larger than the last one of its question.'
    },
  },
  examples: [
    { in: { first: [300, 60], last: [330, 80] }, out: [7, 5], why: 'From 300 to 330 these are 300, 303, 306, 312, 315, 324 and 330. From 60 to 80 they are 60, 66, 70, 77 and 80.' },
    { in: { first: [22], last: [29] }, out: [2], why: '22 and 24. For 22 it is enough that 2 divides it, and the digit counts only once.' },
    { in: { first: [1, 7000], last: [9000, 7099] }, out: [721, 5], why: 'Up to 9000 about 8 out of 100 packs are fair, 721 in all. From 7000 to 7099 there are only 7000, 7007, 7035, 7070 and 7077.' },
  ],
  limits: [
    { is: 'Packs with 1 to 1,000,000,000,000,000 marbles', so: 'Looking at every single number would take days. But it has only 16 digits.', met: ({ last }) => last.includes(1e15) },
    { is: '1 to 1,000 questions', so: 'What is counted for one question has to serve all the others too.' },
    { is: 'The first number is never larger than the last', so: 'Both can be the same. Then the question is about a single pack.', met: ({ first, last }) => first.some((a, i) => a === last[i]) },
  ],
  hints: [
    'Count the fair numbers below some number x. Two such counts answer every question. Now write a number digit by digit: what has to be kept in mind about the digits written so far?',
    'To test a digit at the end you need the remainder by this digit. Which single number could you divide by, so that its remainder answers this for all digits from 1 to 9?',
    'The digits seen so far matter only through their least common multiple, and only 48 different ones can occur. For how many combinations of free places, common multiple and remainder do you then have to count the ways?',
  ],
  asks: {
    views: { digits: { type: 'row', label: 'the number on the pack', index: false }, parts: { type: 'grid', label: 'children and marbles for each' } },
    *steps({ first, last }) {
      const look = (x) => ({ digits: { cells: digitsOf(x), tone: fair(x) ? { good: digitsOf(x).flatMap((d, i) => (d ? [i] : [])), gone: digitsOf(x).flatMap((d, i) => (d ? [] : [i])) } : { bad: digitsOf(x).flatMap((d, i) => (d && x % d ? [i] : [])) } }, parts: { rows: [...new Set(digitsOf(x).filter(Boolean))].map((d) => [d, x % d ? 'no' : x / d]), top: ['d', 'each'], tone: { bad: [...new Set(digitsOf(x).filter(Boolean))].flatMap((d, i) => (x % d ? [[i, 1]] : [])) } } })
      const a = first[0], b = last[0], list = range(a, b + 1).filter(fair)
      yield { say: `A pack with ${a + 12} marbles: 3 children get ${(a + 12) / 3} each, 2 children ${(a + 12) / 2}, and one child gets all. The pack is fair.`, ...look(a + 12) }
      yield { say: `With ${a + 14} marbles it does not work out for 3 children, nor for 4. Not fair.`, ...look(a + 14) }
      yield { say: `${a + 6}: the 0 is left out, and 3 and 6 divide the number. Fair.`, ...look(a + 6) }
      yield { say: `From ${a} to ${b} the fair ones are ${spoken(list)}.`, ...look(list.at(-1)) }
      yield { say: `That makes ${list.length}. The same is asked for ${first[1]} to ${last[1]}. Return ${spoken(first.map((x, i) => below(last[i] + 1) - below(x)))}.`, ...look(last[1]) }
    },
  },
  hidden: [
    { name: 'A single fair pack', in: { first: [1212], last: [1212] }, breaks: 'Leaving out one end of the range. The first number and the last one both count.', catches: ['Leaves out the first number'] },
    { name: 'The largest pack', in: { first: [1e15], last: [1e15] }, breaks: 'A table for 15 digits only. This number has 16, and the first one behind it is needed too.', catches: ['Takes a 0 as unfair', 'Leaves out the first number'] },
    { name: 'Full of zeros', in: { first: [1000, 2000, 7000], last: [1030, 2020, 7007] }, breaks: 'Dividing by 0, or calling each number with a 0 unfair.', catches: ['Takes a 0 as unfair', 'Leaves out the first number'] },
    { name: 'The same digit twice', in: { first: [55, 222], last: [99, 250] }, breaks: 'Multiplying the digits. 55 can be divided by 5, but not by 5 · 5.', catches: ['Divides by the product of the digits'] },
    { name: 'Fives at the end', in: { first: [510, 5050], last: [560, 5150] }, breaks: 'A remainder that no longer knows the last digit. Divisible by 5 can only be told from there.', catches: ['Keeps only the remainder by 252'] },
    { name: 'Over a power of ten', in: { first: [990, 9, 95], last: [1015, 9, 105] }, breaks: 'Two ends with a different number of digits.', catches: ['Takes a 0 as unfair'] },
    { name: 'Up to 60,000', in: { first: [1, 48, 30000], last: [60000, 50000, 30000] }, breaks: 'Groups that forget the common multiple, and ranges that lie inside each other.', catches: ['Divides by the product of the digits', 'Keeps only the remainder by 252'] },
    { name: 'Short ranges, large numbers', size: 1, make: (r, n) => ({ first: r.list(n, () => 987654300000), last: r.list(n, () => 987654400000) }), breaks: 'A remainder of the whole number that is calculated wrongly. Twelve digits are far beyond 32 bits.', catches: ['Keeps only the remainder by 252'] },
    { name: '1,000 questions about small packs', size: 1000, make: (r, n) => { const first = r.ints(n, 1, 200); return { first, last: first.map((a) => a + r.int(0, 100)) } }, breaks: 'Leaving out the first number, or answers in another order than the questions.', catches: ['Leaves out the first number', 'Takes a 0 as unfair'] },
    { name: 'One question about all packs', size: 1, make: (r, n) => ({ first: Array(n).fill(1), last: Array(n).fill(1e15) }), breaks: 'Looking at each number. At a billion of them in a second this takes more than eleven days.', catches: ['one-after-the-other'] },
    { name: 'Most questions, large ranges', size: 1000, make: 'worst', breaks: 'Counting anew for every question. That makes 2,000 walks through all digits and groups.', catches: ['one-after-the-other', 'groups-of-beginnings'] },
    { name: 'Most questions, close to the end', size: 1000, make: (r, n) => ({ first: r.list(n, () => 1e15 - r.int(1e12, 9e14)), last: r.list(n, () => 1e15 - r.int(0, 1e11)) }), breaks: 'Keeping results only for a number of digits that was met before, but not for the free places inside.', catches: ['one-after-the-other', 'groups-of-beginnings'] },
  ],
  random: (r, n = r.int(1, 2)) => { const first = r.list(n, () => r.int(1, r.pick([40, 400, 3000]))); return { first, last: first.map((a) => a + r.int(0, 300)) } },
  worst: (n) => { let x = 12345; const next = () => { x = (x * 1103 + 12347) % 1000003; return x }; const first = range(0, n).map(() => 1 + next() * 400000000 + next()); return { first, last: first.map((a) => a + next() * 500000000 + next()) } },

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Look at one number after the other',
      time: 'O(n · L · log V)', space: 'O(1)',
      growth: false,
      cost: 'n is the number of questions, L the length of a range and V the largest number, whose digits log V stands for. For a range up to a million this is done in an instant, up to 10¹⁵ it takes days.',
      idea: [
        'Go through the numbers of the range and take each one apart into its digits, from the last to the first. Skip a 0.',
        'As soon as one digit does not divide the number, it is not fair, and the next number is up. If none of them objects, count it.',
      ],
      right: 'This is the rule of the task word for word, tested for every number of the range. The digits are taken from a copy, so that the number itself is still there to be divided.',
      use: 'For short ranges, and to check the other ways on small numbers.',
      views: { ten: { type: 'grid', label: 'numbers of this ten, the fair ones coloured' }, answers: ANSWERS },
      *steps({ first, last }) {
        const done = [], n = first.length
        let shown = 0
        for (const [i, a] of first.entries()) {
          const b = last[i]
          let found = 0
          for (let low = a; low <= b; low = low - (low % 10) + 10) {
            const list = range(0, Math.min(b, low - (low % 10) + 9) - low + 1).map((j) => low + j), good = list.filter(fair), not = list.find((x) => !fair(x))
            found += good.length
            const why = not && digitsOf(not).find((d) => d && not % d)
            yield { at: ['look', ...(good.length ? ['count'] : [])], say: `${list.length > 1 ? `${big(low)} to ${big(list.at(-1))}` : big(low)}: ${good.length ? `${good.length > 3 ? good.length : spoken(good.map(big))} ${good.length === 1 ? 'is' : 'are'} fair` : 'none is fair'}.${not ? ` ${big(not)} is not, ${why} does not divide it.` : ''}`, vars: { found }, ten: { rows: list.reduce((rows, x, j) => { if (j % 5 === 0) rows.push([]); rows.at(-1).push(x); return rows }, []), tone: { good: list.flatMap((x, j) => (fair(x) ? [[Math.floor(j / 5), j % 5]] : [])) } }, answers: answersOf(done, n) }
            if (++shown % 8 === 0 && low - (low % 10) + 10 <= b) { yield { at: [], say: 'It goes on like that, ten after ten, up to the end of the range.', vars: {}, ten: { rows: [[b]], tone: {} }, answers: answersOf(done, n) }; break }
          }
          done.push(below(b + 1) - below(a))
          yield { at: 'answer', say: `The range is done. ${big(done.at(-1))} fair ${done.at(-1) === 1 ? 'pack' : 'packs'}.`, vars: { found: done.at(-1) }, ten: { rows: [[b]], tone: {} }, answers: answersOf(done, n, { good: [i] }) }
        }
        return done
      },
      code: {
        python: `
def fair_packs(first, last):
    def fair(number):
        rest = number
        while rest:
            rest, digit = divmod(rest, 10)
            if digit and number % digit:
                return False
        return True

    answers = []
    for low, high in zip(first, last):
        found = 0
        for number in range(low, high + 1):
            if fair(number):                       #@ look
                found += 1                         #@ count
        answers.append(found)                      #@ answer
    return answers
`,
        js: `
function fairPacks(first, last) {
  const fair = (number) => {
    for (let rest = number; rest > 0; rest = Math.floor(rest / 10)) {
      const digit = rest % 10;
      if (digit && number % digit) return false;
    }
    return true;
  };
  return first.map((low, i) => {
    let found = 0;
    for (let number = low; number <= last[i]; number++) {
      if (fair(number)) found++;                   //@ look count
    }
    return found;                                  //@ answer
  });
}
`,
        java: `
class Solution {
  static long[] fairPacks(long[] first, long[] last) {
    long[] answers = new long[first.length];
    for (int i = 0; i < first.length; i++) {
      long found = 0;
      for (long number = first[i]; number <= last[i]; number++) {
        if (fair(number)) found++;                 //@ look count
      }
      answers[i] = found;                          //@ answer
    }
    return answers;
  }

  static boolean fair(long number) {
    for (long rest = number; rest > 0; rest /= 10) {
      long digit = rest % 10;
      if (digit > 0 && number % digit > 0) return false;
    }
    return true;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool fair(long long number) {
  for (long long rest = number; rest > 0; rest /= 10) {
    int digit = rest % 10;
    if (digit && number % digit) return false;
  }
  return true;
}

vector<long long> fairPacks(vector<long long>& first, vector<long long>& last) {
  vector<long long> answers;
  for (size_t i = 0; i < first.size(); i++) {
    long long found = 0;
    for (long long number = first[i]; number <= last[i]; number++) {
      if (fair(number)) found++;                   //@ look count
    }
    answers.push_back(found);                      //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'groups-of-beginnings',
      name: 'Put beginnings with the same future together',
      time: 'O(n · log V · S)', space: 'O(S)',
      growth: false,
      cost: 'n is the number of questions, V the largest number and S the number of groups, at most 48 · 252 = 12,096. One walk for a number with 16 digits makes about 2 million steps, and each question needs two of them.',
      idea: [
        'A question from a to b is the number of fair packs below b + 1 less those below a. So it is enough to count the fair numbers below some x. Write them digit by digit from the left.',
        'The least common multiple of 1 to 9 is 2,520. If you know the remainder of the whole number by 2,520, you know whether any digit divides it. For a beginning without the last digit the remainder by 252 is enough, because 10 times the beginning is then known up to multiples of 2,520.',
        'Two beginnings with the same remainder and the same common multiple of their digits have the same future. Keep only how many there are in each group. At each place the groups take in all ten digits. New beginnings join them: those that were equal to x so far and take a smaller digit here.',
      ],
      right: 'Every number below x has exactly one place at which it becomes smaller than x for the first time, and from there on all its digits are free. Leading zeros change neither the remainder nor the common multiple, so shorter numbers are counted as well. At the last digit the remainder by 2,520 is known, and it decides correctly for the common multiple of all digits. The number 0 is counted for both ends and cancels out.',
      use: 'For one question or a few, when many beginnings behave alike.',
      views: { digits: { type: 'row', label: 'x, the first number that is too large' }, groups: { type: 'grid', label: 'largest groups of smaller beginnings' }, answers: ANSWERS },
      *steps({ first, last }) {
        const done = [], n = first.length, top = ['rest', 'lcm', 'count']
        yield { at: [], say: `Count the fair numbers below ${big(last[0] + 1)} and below ${big(first[0])}. The difference is the first answer.`, vars: {}, digits: { cells: digitsOf(last[0] + 1), tone: {} }, groups: { rows: [['', '', '']], top, tone: {} }, answers: answersOf(done, n) }
        for (const [i, a] of first.entries()) {
          for (const x of [last[i] + 1, a]) {
            const digits = digitsOf(x)
            let groups = new Map(), rest = 0, common = 1
            for (const [p, digit] of digits.slice(0, -1).entries()) {
              const after = new Map(), put = (r, m, d, k) => { const key = `${(10 * r + d) % 252} ${lcm(m, d || 1)}`; after.set(key, (after.get(key) ?? 0) + k) }
              for (const [key, k] of groups) { const [r, m] = key.split(' ').map(Number); for (const d of range(0, 10)) put(r, m, d, k) }
              for (const d of range(0, digit)) put(rest, common, d, 1)
              rest = (10 * rest + digit) % 252; common = lcm(common, digit || 1); groups = after
              const list = [...groups].map(([key, k]) => [...key.split(' ').map(Number), k]).sort((u, v) => v[2] - u[2] || u[0] - v[0]), all = list.reduce((sum, g) => sum + g[2], 0)
              yield { at: 'place', say: `${big(x)}, place ${p}: ${list.length ? `${big(all)} smaller beginnings in ${big(list.length)} ${list.length === 1 ? 'group' : 'groups'}` : 'no smaller beginning'}. The one equal to x so far has remainder ${rest} and common multiple ${common}.`, vars: { rest, common }, digits: { cells: digits, tone: { now: [p], kept: range(0, p) } }, groups: { rows: list.slice(0, 6), top, tone: {} }, answers: answersOf(done, n) }
            }
            const total = below(x), end = digits.at(-1)
            yield { at: 'below', say: `The last digit, tested by 2,520: all ten for each group${end ? `, and those below ${end} for the equal beginning` : ''}. ${big(total)} fair numbers lie below ${big(x)}, with the 0.`, vars: { fair: total }, digits: { cells: digits, tone: { now: [digits.length - 1], kept: range(0, digits.length - 1) } }, groups: { rows: [['', '', '']], top, tone: {} }, answers: answersOf(done, n) }
          }
          done.push(below(last[i] + 1) - below(a))
          yield { at: 'answer', say: `${big(below(last[i] + 1))} less ${big(below(a))}: ${big(done.at(-1))} fair packs from ${big(a)} to ${big(last[i])}.`, vars: {}, digits: { cells: digitsOf(last[i]), tone: {} }, groups: { rows: [['', '', '']], top, tone: {} }, answers: answersOf(done, n, { good: [i] }) }
        }
        return done
      },
      code: {
        python: `
from math import lcm

def fair_packs(first, last):
    def below(x):
        *digits, end = [int(c) for c in str(x)]
        groups, rest, common = {}, 0, 1
        for digit in digits:
            after = {}
            for (r, m), n in groups.items():
                for d in range(10):
                    key = (10 * r + d) % 252, lcm(m, d or 1)
                    after[key] = after.get(key, 0) + n
            for d in range(digit):
                key = (10 * rest + d) % 252, lcm(common, d or 1)
                after[key] = after.get(key, 0) + 1
            rest = (10 * rest + digit) % 252
            common = lcm(common, digit or 1)
            groups = after                         #@ place

        def fits(r, m, most):
            return sum((10 * r + d) % lcm(m, d or 1) == 0 for d in range(most))

        fair = fits(rest, common, end)
        for (r, m), n in groups.items():
            fair += n * fits(r, m, 10)
        return fair                                #@ below

    return [below(b + 1) - below(a) for a, b in zip(first, last)]  #@ answer
`,
        js: `
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const join = (m, d) => (d ? (m / gcd(m, d)) * d : m);

function below(x) {
  const digits = [...String(x)].map(Number), end = digits.pop();
  let groups = new Map(), rest = 0, common = 1;
  for (const digit of digits) {
    const after = new Map();
    const put = (r, m, d, n) => {
      const key = join(m, d) * 252 + (10 * r + d) % 252;
      after.set(key, (after.get(key) ?? 0) + n);
    };
    for (const [key, n] of groups) {
      for (let d = 0; d < 10; d++) put(key % 252, Math.floor(key / 252), d, n);
    }
    for (let d = 0; d < digit; d++) put(rest, common, d, 1);
    rest = (10 * rest + digit) % 252;
    common = join(common, digit);
    groups = after;                                //@ place
  }
  let fair = 0;
  const finish = (r, m, n, most) => {
    for (let d = 0; d < most; d++) if ((10 * r + d) % join(m, d) === 0) fair += n;
  };
  for (const [key, n] of groups) finish(key % 252, Math.floor(key / 252), n, 10);
  finish(rest, common, 1, end);
  return fair;                                     //@ below
}

function fairPacks(first, last) {
  return first.map((a, i) => below(last[i] + 1) - below(a));      //@ answer
}
`,
        java: `
import java.util.*;

class Solution {
  static int join(int m, int d) {
    if (d == 0) return m;
    int a = m, b = d;
    while (b > 0) {
      int c = a % b;
      a = b;
      b = c;
    }
    return m / a * d;
  }

  static long finish(int r, int m, int most) {
    long fits = 0;
    for (int d = 0; d < most; d++) if ((10 * r + d) % join(m, d) == 0) fits++;
    return fits;
  }

  static long below(long x) {
    String digits = Long.toString(x);
    Map<Integer, Long> groups = new HashMap<>();
    int rest = 0, common = 1, size = digits.length();
    for (int i = 0; i < size - 1; i++) {
      int digit = digits.charAt(i) - '0';
      Map<Integer, Long> after = new HashMap<>();
      for (Map.Entry<Integer, Long> group : groups.entrySet()) {
        int r = group.getKey() % 252, m = group.getKey() / 252;
        for (int d = 0; d < 10; d++) {
          after.merge(join(m, d) * 252 + (10 * r + d) % 252, group.getValue(), Long::sum);
        }
      }
      for (int d = 0; d < digit; d++) {
        after.merge(join(common, d) * 252 + (10 * rest + d) % 252, 1L, Long::sum);
      }
      rest = (10 * rest + digit) % 252;
      common = join(common, digit);
      groups = after;                              //@ place
    }
    long fair = finish(rest, common, digits.charAt(size - 1) - '0');
    for (Map.Entry<Integer, Long> group : groups.entrySet()) {
      fair += group.getValue() * finish(group.getKey() % 252, group.getKey() / 252, 10);
    }
    return fair;                                   //@ below
  }

  static long[] fairPacks(long[] first, long[] last) {
    long[] answers = new long[first.length];
    for (int i = 0; i < first.length; i++) {
      answers[i] = below(last[i] + 1) - below(first[i]);          //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <numeric>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int join(int m, int d) { return d ? lcm(m, d) : m; }

int finish(int r, int m, int most) {
  int fits = 0;
  for (int d = 0; d < most; d++) if ((10 * r + d) % join(m, d) == 0) fits++;
  return fits;
}

long long below(long long x) {
  string digits = to_string(x);
  unordered_map<int, long long> groups;
  int rest = 0, common = 1, size = digits.size();
  for (int i = 0; i < size - 1; i++) {
    int digit = digits[i] - '0';
    unordered_map<int, long long> after;
    for (auto& [key, n] : groups) {
      int r = key % 252, m = key / 252;
      for (int d = 0; d < 10; d++) after[join(m, d) * 252 + (10 * r + d) % 252] += n;
    }
    for (int d = 0; d < digit; d++) after[join(common, d) * 252 + (10 * rest + d) % 252]++;
    rest = (10 * rest + digit) % 252;
    common = join(common, digit);
    groups = after;                                //@ place
  }
  long long fair = finish(rest, common, digits[size - 1] - '0');
  for (auto& [key, n] : groups) fair += n * finish(key % 252, key / 252, 10);
  return fair;                                     //@ below
}

vector<long long> fairPacks(vector<long long>& first, vector<long long>& last) {
  vector<long long> answers;
  for (size_t i = 0; i < first.size(); i++) {
    answers.push_back(below(last[i] + 1) - below(first[i]));      //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'one-table-for-all',
      name: 'One table for all questions',
      time: 'O(S · log V + n · log V)', space: 'O(S · log V)',
      growth: false,
      cost: 'S = 12,096 is the number of pairs of common multiple and remainder, V the largest number and n the number of questions. The table for up to 15 free digits takes 2 million steps, once. Then a question looks up at most 9 entries for each digit of its ends.',
      idea: [
        'Turn the view round. Instead of walking on with groups of beginnings, ask for each group: in how many ways can it be finished with so and so many free digits? That does not depend on x, and so it serves every question.',
        'With one free digit test all ten, using the remainder by 2,520. With more free digits add up ten entries of the table before: each digit leads to another common multiple and another remainder by 252.',
        'For the numbers below x walk along its digits. At each place take every smaller digit and look up in how many ways the free places behind it can be filled.',
      ],
      right: 'The ways to finish depend only on the remainder of the beginning by 252, on the common multiple of its digits and on the number of free places, so one entry speaks for all beginnings of that kind. Every number below x becomes smaller at exactly one place and is counted there, in the entry of its first smaller digit. All of them together are the fair numbers below x.',
      use: 'When there are many questions about digits. What is counted from the back does not depend on the question.',
      views: { digits: { type: 'row', label: 'x, the first number that is too large' }, table: { type: 'grid', label: 'ways: multiple down, remainder across' }, answers: ANSWERS },
      *steps({ first, last }) {
        const done = [], n = first.length, longest = Math.max(...last.map((b) => String(b + 1).length))
        const some = [1, 2, 3, 4, 6], part = (left) => ({ rows: some.map((m) => tableOf(left)[PLACE.get(m)].slice(0, 8)), top: range(0, 8), left: some, tone: {} })
        yield { at: 'one', say: 'One digit is free. The beginning 3 has common multiple 3 and remainder 3. Of 30 to 39 the numbers 30, 33 and 36 are fair, so the entry is 3.', vars: {}, digits: { cells: [], tone: {} }, table: { ...part(1), tone: { now: [[2, 3]] } }, answers: answersOf(done, n) }
        if (longest > 2) yield { at: 'more', say: `Two digits are free: each entry is the sum of ten entries of the table before.${longest > 3 ? ` So it goes on up to ${longest - 1} free digits.` : ''}`, vars: {}, digits: { cells: [], tone: {} }, table: { ...part(2), tone: { now: some.flatMap((_, r) => range(0, 8).map((c) => [r, c])) } }, answers: answersOf(done, n) }
        for (const [i, a] of first.entries()) {
          for (const x of [last[i] + 1, a]) {
            for (const { i: p, digit, left, smaller, total } of placesOf(x)) {
              if (!digit) continue
              const rows = [...new Set(smaller.map((s) => s.all))].sort((u, v) => u - v), columns = smaller.map((s) => s.now)
              const grid = left ? { rows: rows.map((m) => columns.map((r) => tableOf(left)[PLACE.get(m)][r])), top: columns, left: rows, tone: { pair: smaller.map((s, c) => [rows.indexOf(s.all), c]) } } : { rows: [smaller.map((s) => s.ways)], top: columns, left: [''], tone: { pair: smaller.flatMap((s, c) => (s.ways ? [[0, c]] : [])) } }
              const lot = smaller.reduce((sum, s) => sum + s.ways, 0)
              yield { at: left ? 'add' : 'last', say: `${big(x)}, place ${p}: ${digit === 1 ? 'only a 0 is smaller here' : `the digits 0 to ${digit - 1} are smaller here`}, and ${left ? `${left === 1 ? '1 place behind is' : `${left} places behind are`} free` : 'nothing is free behind'}. ${big(lot)} ${lot === 1 ? 'way' : 'ways'}, ${big(total)} in all.`, vars: { total }, digits: { cells: digitsOf(x), tone: { now: [p], kept: range(0, p) } }, table: grid, answers: answersOf(done, n) }
            }
          }
          done.push(below(last[i] + 1) - below(a))
          yield { at: 'answer', say: `${big(below(last[i] + 1))} below ${big(last[i] + 1)} less ${big(below(a))} below ${big(a)}: ${big(done.at(-1))} fair packs.`, vars: {}, digits: { cells: digitsOf(last[i]), tone: {} }, table: { rows: [['']], tone: {} }, answers: answersOf(done, n, { good: [i] }) }
        }
        return done
      },
      code: {
        python: `
from math import lcm

def fair_packs(first, last):
    parts = [m for m in range(1, 2521) if 2520 % m == 0]
    joined = [[parts.index(lcm(m, d or 1)) for d in range(10)] for m in parts]
    steps = [[(10 * r + d) % 252 for d in range(10)] for r in range(252)]
    table = [None, []]
    for row in joined:
        ends = list(enumerate(row))
        fits = [sum((10 * r + d) % parts[j] == 0 for d, j in ends) for r in range(252)]
        table[1].append(fits)                      #@ one
    for left in range(2, len(str(max(last) + 1))):
        longer = []
        for row in joined:
            ways = [table[-1][j] for j in row]
            longer.append([sum([w[t] for w, t in zip(ways, step)]) for step in steps])   #@ more
        table.append(longer)

    def below(x):
        digits = str(x)
        total = rest = common = 0
        for i, c in enumerate(digits):
            left = len(digits) - 1 - i
            for d in range(int(c)):
                now, both = 10 * rest + d, joined[common][d]
                if left:
                    total += table[left][both][now % 252]         #@ add
                elif now % parts[both] == 0:
                    total += 1                                    #@ last
            rest = (10 * rest + int(c)) % 252
            common = joined[common][int(c)]
        return total

    return [below(b + 1) - below(a) for a, b in zip(first, last)]  #@ answer
`,
        js: ONE_TABLE,
        java: `
class Solution {
  static int[] parts = new int[48];
  static int[][] joined = new int[48][10];
  static long[][][] table;

  static int lcm(int m, int d) {
    int a = m, b = d;
    while (b > 0) {
      int c = a % b;
      a = b;
      b = c;
    }
    return m / a * d;
  }

  static void build(int longest) {
    int size = 0;
    int[] place = new int[2521];
    for (int m = 1; m <= 2520; m++) {
      if (2520 % m != 0) continue;
      place[m] = size;
      parts[size++] = m;
    }
    for (int j = 0; j < 48; j++) {
      for (int d = 0; d < 10; d++) joined[j][d] = place[lcm(parts[j], Math.max(d, 1))];
    }
    table = new long[longest][48][252];
    for (int left = 1; left < longest; left++) {
      for (int j = 0; j < 48; j++) {
        for (int r = 0; r < 252; r++) {
          long ways = 0;
          for (int d = 0; d < 10; d++) {
            int now = 10 * r + d, both = joined[j][d];
            if (left == 1) ways += now % parts[both] == 0 ? 1 : 0;            //@ one
            else ways += table[left - 1][both][now % 252];        //@ more
          }
          table[left][j][r] = ways;
        }
      }
    }
  }

  static long below(long x) {
    String digits = Long.toString(x);
    long total = 0;
    int rest = 0, common = 0;
    for (int i = 0; i < digits.length(); i++) {
      int digit = digits.charAt(i) - '0', left = digits.length() - 1 - i;
      for (int d = 0; d < digit; d++) {
        int now = 10 * rest + d, both = joined[common][d];
        if (left > 0) total += table[left][both][now % 252];      //@ add
        else if (now % parts[both] == 0) total++;  //@ last
      }
      rest = (10 * rest + digit) % 252;
      common = joined[common][digit];
    }
    return total;
  }

  static long[] fairPacks(long[] first, long[] last) {
    if (table == null) build(17);
    long[] answers = new long[first.length];
    for (int i = 0; i < first.length; i++) {
      answers[i] = below(last[i] + 1) - below(first[i]);          //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> parts;
int joined[48][10];
long long table[17][48][252];

void build() {
  for (int m = 1; m <= 2520; m++) if (2520 % m == 0) parts.push_back(m);
  for (int j = 0; j < 48; j++) {
    for (int d = 0; d < 10; d++) {
      int both = lcm(parts[j], max(d, 1));
      joined[j][d] = find(parts.begin(), parts.end(), both) - parts.begin();
    }
  }
  for (int left = 1; left < 17; left++) {
    for (int j = 0; j < 48; j++) {
      for (int r = 0; r < 252; r++) {
        for (int d = 0; d < 10; d++) {
          int now = 10 * r + d, both = joined[j][d];
          if (left == 1) table[1][j][r] += now % parts[both] == 0;            //@ one
          else table[left][j][r] += table[left - 1][both][now % 252];         //@ more
        }
      }
    }
  }
}

long long below(long long x) {
  string digits = to_string(x);
  long long total = 0;
  int rest = 0, common = 0, size = digits.size();
  for (int i = 0; i < size; i++) {
    int digit = digits[i] - '0', left = size - 1 - i;
    for (int d = 0; d < digit; d++) {
      int now = 10 * rest + d, both = joined[common][d];
      if (left > 0) total += table[left][both][now % 252];        //@ add
      else if (now % parts[both] == 0) total++;    //@ last
    }
    rest = (10 * rest + digit) % 252;
    common = joined[common][digit];
  }
  return total;
}

vector<long long> fairPacks(vector<long long>& first, vector<long long>& last) {
  if (parts.empty()) build();
  vector<long long> answers;
  for (size_t i = 0; i < first.size(); i++) {
    answers.push_back(below(last[i] + 1) - below(first[i]));      //@ answer
  }
  return answers;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes a 0 as unfair',
      js: `
function fairPacks(first, last) {
  const fair = (number) => [...String(number)].every((d) => d !== '0' && number % d === 0);
  return first.map((low, i) => {
    let found = 0;
    for (let number = low; number <= last[i]; number++) if (fair(number)) found++;
    return found;
  });
}
`,
    },
    {
      name: 'Divides by the product of the digits',
      js: `
function fairPacks(first, last) {
  const fair = (number) => number % [...String(number)].reduce((all, d) => all * (+d || 1), 1) === 0;
  return first.map((low, i) => {
    let found = 0;
    for (let number = low; number <= last[i]; number++) if (fair(number)) found++;
    return found;
  });
}
`,
    },
    { name: 'Leaves out the first number', js: ONE_TABLE.replace('- below(a)', '- below(a + 1)') },
    { name: 'Keeps only the remainder by 252', js: ONE_TABLE.replace('now % parts[row[d]] === 0', '(now % 252) % parts[row[d]] === 0').replace('now % parts[all] === 0', '(now % 252) % parts[all] === 0') },
  ],
  mistakes: [
    { title: 'Stumbling over a 0', text: 'Nobody can share among 0 children, so a 0 is skipped. That also makes leading zeros harmless, and shorter numbers need no case of their own.', wrong: 'Takes a 0 as unfair', shows: { first: [100], last: [110] } },
    { title: 'Product instead of common multiple', text: 'A number has to be divisible by each digit, not by all of them one after the other. 36 and 24 pass both tests, but 48 can be divided by 4 and by 8 and not by 32. So it is the least common multiple that counts.', wrong: 'Divides by the product of the digits', shows: { first: [40], last: [50] } },
    { title: 'Dropping the last digit from the remainder', text: '252 is enough for a beginning, because one more digit follows. For the finished number it is not: whether 5 or 8 divides it can no longer be told. So test the last digit with 10 times the remainder plus the digit.', wrong: 'Keeps only the remainder by 252', shows: { first: [510], last: [520] } },
    { title: 'Losing an end of the range', text: 'Count the numbers below some x, without x itself. Then the range is what lies below the last number plus 1, less what lies below the first number.', wrong: 'Leaves out the first number', shows: { first: [33], last: [40] } },
  ],
  questions: [
    { q: 'Why 2,520?', a: 'It is the smallest number that all digits from 1 to 9 divide: 8 · 9 · 5 · 7. If two numbers have the same remainder by 2,520, each digit divides both of them or neither. So this one remainder answers every later question about a digit.' },
    { q: 'What if I keep a pair of remainder by 2,520 and common multiple up to 2,520?', a: 'For 16 places that would be 100 million entries, 800 MB with 64-bit numbers. But a common multiple of digits always divides 2,520, and only 48 numbers do. And 252 remainders do the work of 2,520 until the last digit comes.' },
    { q: 'Why count from the back and not from the front?', a: 'From the front, the groups depend on the number x, so each question needs its own walk. The ways to finish a beginning do not depend on x. They are counted once and used 1,000 times.' },
    { q: 'Where does the table stay between two calls?', a: 'In this task a table for each call is fast enough. In a program that runs for long, build it once and keep it, as the code here does outside of the function.' },
  ],
  related: ['numbers-without-the-digit-four', 'numbers-whose-digits-never-fall', 'add-up-all-digits-from-1-to-n', 'numbers-with-a-given-digit-sum'],
}
