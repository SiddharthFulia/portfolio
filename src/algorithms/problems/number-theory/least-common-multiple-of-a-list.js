const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const common = (a, b) => (b ? common(b, a % b) : a)
const say = (n) => n.toLocaleString('en-US')
const boardsOf = (n, size) => `${say(n)} ${n === 1 ? 'board' : 'boards'} of ${say(size)}`
const often = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const MOST = 999999999999999
// A row of boards, end to end. Very long ones are drawn as one piece.
const laid = (size, length) => (length / size > 40 ? [[0, length, '']] : range(0, Math.round(length / size)).map((i) => [i * size, (i + 1) * size, '']))
// Several rows as bars, `tones` has one for each row
const terrace = (rows, tones = [], goal, name = 'goal') => {
  const bars = [], row = [], tone = {}
  rows.forEach((list, r) => list.forEach((bar) => { if (tones[r]) (tone[tones[r]] ??= []).push(bars.length); bars.push(bar); row.push(r) }))
  return { bars, row, tone, ...(goal !== undefined && { at: { [name]: goal } }) }
}
const factorsOf = (n) => { const out = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { out.push(p); n /= p } if (n > 1) out.push(n); return out }

export default {
  rank: 610,
  title: 'Least common multiple of a list',
  known: ["Euclid's algorithm", 'prime factorization'],
  also: ['lcm of an array', 'smallest number divisible by all', 'lowest common multiple', 'LCM and GCD'],
  level: 'easy',
  sections: ['numbers'],
  tags: ['maths', 'remainders', 'primes'],
  topics: ['sieve'],
  about: 'Find the smallest number that every number of a list divides, without trying all of them.',

  task: [
    'A terrace is covered with rows of boards. In each row all boards have the same length, and they lie end to end: `boards[i]` is the length of the boards in row `i`, in centimetres. Nobody wants to saw, so only whole boards are used.',
    'How long is the shortest terrace on which all rows end at the same line? Return this length. In numbers: the smallest number from 1 on that can be divided by every number of the list.',
  ],
  call: {
    name: 'terraceLength',
    takes: { boards: { type: 'int[]', label: 'Boards', min: 1, max: 1000000, least: 1, upTo: 100000, most: 5 } },
    gives: 'long',
    valid: ({ boards }) => { let all = 1; for (const b of boards) { all = all / common(all, b) * b; if (all > MOST) return 'Boards: the terrace would get longer than 15 digits.' } return undefined },
  },
  examples: [
    { in: { boards: [4, 6, 10] }, out: 60, why: '15 boards of 4, 10 boards of 6 and 6 boards of 10. The product 240 works too, but it is four times as long.' },
    { in: { boards: [9, 6, 18, 2] }, out: 18, why: '2, 6 and 9 fit into 18 without a rest, so one board of the longest kind is enough.' },
    { in: { boards: [7, 5] }, out: 35, why: '7 and 5 have no factor in common. Then nothing is shorter than their product.' },
    { in: { boards: [8, 12] }, out: 24, why: 'Three boards against two. The two lengths share the factor 4, and it is needed only once.' },
  ],
  limits: [
    { is: '1 to 100,000 rows', so: 'The answer grows from row to row, and it is needed only once at the end. Go through the list one time.' },
    { is: 'Boards from 1 to 1,000,000', so: 'A single length fits into an `int`. The answer does not.' },
    { is: 'The answer has at most 15 digits', so: 'Laying board after board can take a quadrillion steps. The length so far times the next board can go past 64 bits, so divide first.', met: ({ boards }) => boards.reduce((all, b) => all / common(all, b) * b, 1) >= 1e14 },
  ],
  hints: [
    'The product of all numbers is always a common multiple. For 4 and 6 it is 24, but 12 is enough. What is in 24 once too often?',
    'Take only two rows. If 2 is the largest length that fits into both boards, how many boards of 4 do you need until a row of 6 ends there too?',
    'Once two rows meet every 12 centimetres, you may replace them by a single row with boards of 12. What does that make out of a long list?',
  ],
  asks: {
    views: { rows: { type: 'intervals', label: 'three rows of whole boards, in centimetres' } },
    *steps({ boards }) {
      const draw = (length, tones) => terrace(boards.map((b) => laid(b, Math.ceil(length / b) * b)), tones, length)
      yield { say: 'Three rows, one with boards of 4, one with 6 and one with 10 centimetres. They begin at the same line on the left.', rows: draw(4, ['now', 'now', 'now']) }
      yield { say: 'At 12 the first two rows end together. The third one has a gap there or sticks out, so 12 is too short.', rows: draw(12, ['pair', 'pair', 'bad']) }
      yield { say: 'At 20 the 4 and the 10 fit, but now the row of 6 sticks out.', rows: draw(20, ['pair', 'bad', 'pair']) }
      yield { say: 'At 60 all three rows end at the line, with 15, 10 and 6 boards.', rows: draw(60, ['good', 'good', 'good']) }
      yield { say: '120 would fit as well, and every further multiple of 60. The shortest one is wanted, so return 60.', rows: draw(60, ['good', 'good', 'good']) }
    },
  },
  cases: [
    { name: 'A single row', in: { boards: [12] } },
    { name: 'Boards of one centimetre', in: { boards: [1, 1, 1] } },
    { name: 'The same length in all rows', in: { boards: [9, 9, 9, 9] } },
    { name: 'Each length divides the next one', in: { boards: [3, 6, 12, 24, 48] } },
    { name: 'Higher powers of 2 and 3', in: { boards: [8, 27, 12, 18] } },
    { name: 'The largest comes first', in: { boards: [16, 10, 4, 1] } },
    { name: 'All lengths from 1 to 16', in: { boards: range(1, 17) } },
    { name: 'Two primes, past 32 bits', in: { boards: [65537, 65539] } },
    { name: 'A product past 53 bits', in: { boards: [958975, 891157, 958975] } },
    { name: 'Longest boards, much in common', in: { boards: [999983, 1000000, 750000, 999983] } },
  ],
  large: [100, 5000, 100000],
  random(r, n) {
    if (!n) return { boards: r.list(r.int(1, 4), () => r.pick([1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15])) }
    // Divisors of one large number, so that the answer stays short
    const parts = [2, 2, 2, 2, 2, 2, 3, 3, 3, 5, 5, 7, 11, 13, 17, 19, 23, 29, 31]
    return { boards: r.list(n, () => { let b = 1; for (const p of r.shuffle(parts)) { if (b * p > 1000000) break; b *= p } return b }) }
  },
  worst: (n) => ({ boards: range(0, n).map((i) => [999979, 999983, 945, 105, 999979, 9][i % 6]) }),

  approaches: [
    {
      id: 'board-after-board',
      name: 'Lay boards until all rows are even',
      time: 'O(n · M)', space: 'O(n)',
      cost: 'M is the answer. A row of short boards needs up to M of them, and there are n rows.',
      growth: false,
      idea: [
        'Lay one board in each row. The row that reaches furthest sets the goal. Now go through the rows, and let each one that is still too short take more boards until it reaches the goal.',
        'Sometimes the last board sticks out past the goal. Then this new end is the goal for all the others. When a whole round goes by without anybody sticking out, all rows are even.',
      ],
      right: 'The goal never jumps over the answer. While all rows are at most as long as the answer, a row that is too short gets boards only up to the goal, and the first of its ends that reaches the goal cannot lie past the answer, because the answer is one of its ends too. The goal grows in every round except the last, so the end comes.',
      use: 'To see what is asked, and for small numbers on paper.',
      views: { rows: { type: 'intervals', label: 'one row of boards each, in centimetres' } },
      *steps({ boards }) {
        const rows = [...boards], shown = 60
        let goal = Math.max(...rows), count = 0, even = false
        const draw = (tones) => terrace(boards.map((b, i) => laid(b, rows[i])), tones, goal)
        yield { at: 'start', say: `Each row begins with one board. The longest one ends at ${say(goal)}, and that is the first goal.`, vars: { goal }, rows: draw(boards.map((b) => (b === goal ? 'now' : 'pair'))) }
        while (!even) {
          even = true
          for (const [i, board] of boards.entries()) {
            const old = rows[i], before = goal
            if (rows[i] < goal) rows[i] = Math.ceil(goal / board) * board
            if (rows[i] > goal) { goal = rows[i]; even = false }
            if (++count > shown) continue
            const n = (rows[i] - old) / board, whose = `The row of ${say(board)}`
            yield { at: goal > before ? ['lay', 'longer'] : n ? 'lay' : 'short', say: goal > before ? `${whose} ends at ${say(old)}. With ${n === 1 ? 'one more board' : `${say(n)} more boards`} it is at ${say(goal)}, past the goal of ${say(before)}. So ${say(goal)} is the new goal.` : n ? `${whose} gets ${n === 1 ? 'one more board' : `${say(n)} more boards`} and ends exactly at the goal ${say(goal)}.` : `${whose} ends at the goal ${say(goal)} already.`, vars: { goal }, rows: draw(boards.map((_, k) => (k === i ? 'now' : rows[k] === goal ? 'pair' : undefined))) }
          }
        }
        if (count > shown) yield { at: 'lay', say: `It goes on like this for another ${say(count - shown)} looks at a row, until nobody sticks out any more.`, vars: { goal }, rows: draw(boards.map(() => 'now')) }
        yield { at: 'end', say: boards.length > 1 ? `In this round nobody stuck out: all rows end at ${say(goal)}. That is the shortest terrace.` : `There is only one row, so one board of ${say(goal)} is enough.`, vars: { goal }, rows: draw(boards.map(() => 'good')) }
        return goal
      },
      code: {
        python: `
def terrace_length(boards):
    rows = list(boards)                #@ start
    goal = max(rows)                   #@ start
    even = False
    while not even:
        even = True
        for i, board in enumerate(boards):
            while rows[i] < goal:      #@ short
                rows[i] += board       #@ lay
            if rows[i] > goal:
                goal = rows[i]         #@ longer
                even = False
    return goal                        #@ end
`,
        js: `
function terraceLength(boards) {
  const rows = [...boards];            //@ start
  let goal = 0;
  for (const row of rows) goal = Math.max(goal, row);   //@ start
  let even = false;
  while (!even) {
    even = true;
    for (let i = 0; i < boards.length; i++) {
      while (rows[i] < goal) {         //@ short
        rows[i] += boards[i];          //@ lay
      }
      if (rows[i] > goal) {
        goal = rows[i];                //@ longer
        even = false;
      }
    }
  }
  return goal;                         //@ end
}
`,
        java: `
class Solution {
  static long terraceLength(int[] boards) {
    long[] rows = new long[boards.length];
    long goal = 0;
    for (int i = 0; i < boards.length; i++) {
      rows[i] = boards[i];             //@ start
      goal = Math.max(goal, rows[i]);  //@ start
    }
    boolean even = false;
    while (!even) {
      even = true;
      for (int i = 0; i < boards.length; i++) {
        while (rows[i] < goal) {       //@ short
          rows[i] += boards[i];        //@ lay
        }
        if (rows[i] > goal) {
          goal = rows[i];              //@ longer
          even = false;
        }
      }
    }
    return goal;                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long terraceLength(vector<int> boards) {
  vector<long long> rows(boards.begin(), boards.end());      //@ start
  long long goal = *max_element(rows.begin(), rows.end());   //@ start
  bool even = false;
  while (!even) {
    even = true;
    for (size_t i = 0; i < boards.size(); i++) {
      while (rows[i] < goal) {         //@ short
        rows[i] += boards[i];          //@ lay
      }
      if (rows[i] > goal) {
        goal = rows[i];                //@ longer
        even = false;
      }
    }
  }
  return goal;                         //@ end
}
`,
      },
    },
    {
      id: 'the-most-of-each-prime',
      name: 'Take the most of each prime',
      time: 'O(n√V)', space: 'O(log M)',
      cost: 'V is the longest board. Splitting a length into its primes takes up to √V divisions, and that happens for each of the n rows.',
      growth: false,
      idea: [
        'Split each length into primes: 4 is 2 · 2, 6 is 2 · 3 and 10 is 2 · 5. A number can be divided by 4 only if it has two twos in it. For the 6 it needs a 2 and a 3, but the 2 is already there.',
        'So write down for each prime the most copies that any single length asks for. Multiply the primes, each as often as it stands there: 2 · 2 · 3 · 5 is 60.',
      ],
      right: 'A length divides the terrace exactly when the terrace has at least as many copies of each prime as the length has. With the largest demand for each prime all rows are satisfied. With one copy less, the row that asked for it would not be. So nothing shorter works.',
      use: 'When the prime factors are at hand anyway, or when the answer is too long for a number and only its remainder is wanted: the primes can be multiplied one by one.',
      views: { table: { type: 'grid', label: 'how often each prime is in each length' } },
      *steps({ boards }) {
        const all = boards.map(factorsOf), primes = [...new Set(all.flat())].sort((a, b) => a - b), most = new Map()
        const cols = primes.length ? primes : [2], n = boards.length
        const line = (list, shown) => cols.map((p) => (shown ? list.filter((q) => q === p).length : ''))
        const draw = (upTo, tone) => ({ table: { rows: [...all.map((f, i) => line(f, i <= upTo)), cols.map((p) => most.get(p) ?? 0)], top: cols, left: [...boards, 'most'], tone } })
        yield { at: 'start', say: 'One line for each length, one column for each prime. The last line will hold the most copies that any length asks for.', vars: { length: 1 }, ...draw(-1, {}) }
        for (const [i, board] of boards.entries()) {
          const f = all[i], own = [...new Set(f)], more = own.filter((p) => f.filter((q) => q === p).length > (most.get(p) ?? 0))
          for (const p of more) most.set(p, f.filter((q) => q === p).length)
          const c = (list) => list.map((p) => cols.indexOf(p))
          yield { at: more.length ? 'most' : own.length ? 'more' : 'take', say: `${say(board)}${f.length > 1 ? ` is ${f.join(' · ')}` : f.length ? ' is a prime itself' : ' has no prime in it'}. ${more.length ? `That asks for ${more.map((p) => `the ${p} ${often(most.get(p))}`).join(' and ')}, more than any length before.` : own.length ? 'All of that is there already, nothing changes.' : 'It asks for nothing.'}`, vars: { length: 1 }, ...draw(i, { pair: c(own).map((k) => [i, k]), now: c(more).map((k) => [n, k]) }) }
        }
        let length = 1
        for (const [k, p] of cols.entries()) {
          const times = most.get(p) ?? 0, old = length
          if (!times) continue
          length *= p ** times
          yield { at: 'multiply', say: `The ${p} is needed ${often(times)}. ${say(old)} · ${times > 4 ? say(p ** times) : range(0, times).map(() => p).join(' · ')} = ${say(length)}.`, vars: { length }, ...draw(n, { now: [[n, k]], kept: range(0, k).map((x) => [n, x]) }) }
        }
        yield { at: 'end', say: `Every length finds its primes in ${say(length)}, and there is no copy too many. That is the answer.`, vars: { length }, ...draw(n, { good: cols.map((_, k) => [n, k]) }) }
        return length
      },
      code: {
        python: `
def terrace_length(boards):
    most = {}                          #@ start
    for board in boards:
        rest, p = board, 2             #@ take
        while rest > 1:
            if p * p > rest:
                p = rest               # what is left is a prime
            times = 0
            while rest % p == 0:
                rest //= p
                times += 1
            if times > most.get(p, 0):   #@ more
                most[p] = times        #@ most
            p += 1
    length = 1
    for p, times in most.items():
        length *= p ** times           #@ multiply
    return length                      #@ end
`,
        js: `
function terraceLength(boards) {
  const most = new Map();              //@ start
  for (const board of boards) {
    let rest = board;                  //@ take
    for (let p = 2; rest > 1; p++) {
      if (p * p > rest) p = rest;      // what is left is a prime
      if (rest % p !== 0) continue;
      let times = 0;
      while (rest % p === 0) {
        rest /= p;
        times++;
      }
      if (times > (most.get(p) ?? 0)) {   //@ more
        most.set(p, times);            //@ most
      }
    }
  }
  let length = 1;
  for (const [p, times] of most) {
    length *= p ** times;              //@ multiply
  }
  return length;                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long terraceLength(int[] boards) {
    Map<Integer, Integer> most = new HashMap<>();   //@ start
    for (int board : boards) {
      int rest = board;                             //@ take
      for (int p = 2; rest > 1; p++) {
        if ((long) p * p > rest) p = rest;   // what is left is a prime
        int times = 0;
        while (rest % p == 0) {
          rest /= p;
          times++;
        }
        if (times > most.getOrDefault(p, 0)) {   //@ more
          most.put(p, times);          //@ most
        }
      }
    }
    long length = 1;
    for (int p : most.keySet()) {
      for (int i = 0; i < most.get(p); i++) length *= p;   //@ multiply
    }
    return length;                     //@ end
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

long long terraceLength(const vector<int>& boards) {
  map<int, int> most;                  //@ start
  for (int board : boards) {
    int rest = board;                  //@ take
    for (int p = 2; rest > 1; p++) {
      if ((long long) p * p > rest) p = rest;   // what is left is a prime
      int times = 0;
      while (rest % p == 0) {
        rest /= p;
        times++;
      }
      if (times > 0 && times > most[p]) {   //@ more
        most[p] = times;               //@ most
      }
    }
  }
  long long length = 1;
  for (auto [p, times] : most) {
    for (int i = 0; i < times; i++) length *= p;   //@ multiply
  }
  return length;                       //@ end
}
`,
      },
    },
    {
      id: 'two-rows-become-one',
      name: 'Join two rows, then the next one',
      time: 'O(n log V)', space: 'O(1)',
      cost: 'For each row one greatest common divisor, at most about 30 divisions for lengths up to a million.',
      idea: [
        'Begin with two rows, boards of 4 and boards of 6. The largest length that fits into both is 2. In pieces of 2 the boards are 2 and 3 pieces long, and these two numbers have nothing in common any more. So three boards of the first kind lie even with two of the second, at 12.',
        'From then on the two rows meet every 12 centimetres and nowhere else. Replace them by one row with boards of 12, and join it with the next row in the same way.',
        'The common divisor comes from Euclid’s algorithm: divide, go on with the smaller number and the rest, until the rest is 0.',
      ],
      right: [
        'After some boards of 2 pieces the row has to be a multiple of 3 pieces long. The 2 brings no factor 3 with it, so the number of boards must bring it: 3 boards are the fewest. In general that is `board / divisor` boards of the length so far.',
        'All later meeting points are multiples of the first. Otherwise take the first meeting point away as often as it fits, and a shorter one would be left over, though the first was the shortest. That is why one row can stand for two.',
      ],
      use: 'The way to take. It is short, it needs no primes, and the list may come in one number at a time.',
      views: { rows: { type: 'intervals', label: 'above the joined rows, below the next one' } },
      *steps({ boards }) {
        let length = 1
        for (const [i, board] of boards.entries()) {
          const divisor = common(length, board), times = board / divisor, joined = length * times
          if (!i) {
            length = board
            yield { at: 'join', say: `Begin with the first row. Its boards end every ${say(length)} centimetres.`, vars: { length, board }, rows: terrace([laid(board, board)], ['now']) }
            continue
          }
          yield { at: 'divisor', say: `The rows so far end together every ${say(length)}. The next boards have ${say(board)}. Which is the largest length that fits into both?`, vars: { length, board }, rows: terrace([laid(length, length), laid(board, board)], ['kept', 'now']) }
          yield { at: 'divisor', say: divisor === board ? `It is ${say(board)} itself. So this row ends at every ${say(length)} too, and nothing has to change.` : `It is ${say(divisor)}. In pieces of ${say(divisor)} the boards are ${say(length / divisor)} and ${say(times)} long, and these two share no factor any more.`, vars: { length, board, divisor }, rows: terrace([laid(divisor, length), laid(divisor, board)], ['pair', 'pair']) }
          if (times > 1) yield { at: 'join', say: `So ${boardsOf(times, length)} lie even with ${boardsOf(length / divisor, board)}, not before. ${say(length)} · ${say(times)} = ${say(joined)}, and both rows become one.`, vars: { length: joined, board, divisor }, rows: terrace([laid(length, joined), laid(board, joined)], ['now', 'now'], joined, 'length') }
          length = joined
        }
        yield { at: 'end', say: `All ${boards.length > 1 ? `${boards.length} rows are joined. They` : 'rows, that is one,'} end together for the first time at ${say(length)}.`, vars: { length }, rows: terrace(boards.map((b) => laid(b, length)), boards.map(() => 'good'), length, 'length') }
        return length
      },
      code: {
        python: `
def common_divisor(a, b):
    while b > 0:
        a, b = b, a % b
    return a

def terrace_length(boards):
    length = 1
    for board in boards:
        divisor = common_divisor(length, board)   #@ divisor
        length = length // divisor * board        #@ join
    return length                      #@ end
`,
        js: `
function commonDivisor(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function terraceLength(boards) {
  let length = 1;
  for (const board of boards) {
    const divisor = commonDivisor(length, board);   //@ divisor
    length = length / divisor * board;              //@ join
  }
  return length;                       //@ end
}
`,
        java: `
class Solution {
  static long commonDivisor(long a, long b) {
    while (b > 0) {
      long rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static long terraceLength(int[] boards) {
    long length = 1;
    for (int board : boards) {
      long divisor = commonDivisor(length, board);  //@ divisor
      length = length / divisor * board;            //@ join
    }
    return length;                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long commonDivisor(long long a, long long b) {
  while (b > 0) {
    long long rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

long long terraceLength(const vector<int>& boards) {
  long long length = 1;
  for (int board : boards) {
    long long divisor = commonDivisor(length, board);   //@ divisor
    length = length / divisor * board;                  //@ join
  }
  return length;                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies all lengths',
      js: `
function terraceLength(boards) {
  return boards.reduce((all, b) => all * b, 1);
}
`,
    },
    {
      name: 'Divides the product by the divisor all lengths share',
      js: `
function terraceLength(boards) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const all = boards.reduce((x, b) => x * b, 1);
  return boards.length > 1 ? all / boards.reduce(gcd) : all;
}
`,
    },
    {
      name: 'Takes each prime only once',
      js: `
function terraceLength(boards) {
  const primes = new Set();
  for (let b of boards) {
    for (let p = 2; p * p <= b; p++) while (b % p === 0) { primes.add(p); b /= p; }
    if (b > 1) primes.add(b);
  }
  return [...primes].reduce((all, p) => all * p, 1);
}
`,
    },
    {
      name: 'Multiplies before it divides',
      js: `
function terraceLength(boards) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  return boards.reduce((all, b) => all * b / gcd(all, b), 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'All lengths multiplied', text: 'The product is always a common multiple, but often a far too large one. Whatever two lengths have in common is in it twice: 4 · 6 is 24, though 12 would do.', wrong: 'Multiplies all lengths', shows: { boards: [4, 6] } },
    { title: 'The rule for two used on three at once', text: 'For two numbers the product divided by the common divisor is right. For three it is not: 6, 10 and 15 share nothing all together, but any two of them do. Join two, then join the result with the third.', wrong: 'Divides the product by the divisor all lengths share', shows: { boards: [6, 10, 15] } },
    { title: 'A prime counted once', text: 'The 8 needs three twos. If only the different primes are collected, a board of 8 will never lie even with the others.', wrong: 'Takes each prime only once', shows: { boards: [8, 3] } },
    { title: 'Multiplied first, divided afterwards', text: '`length * board / divisor` gives the right number on paper. In a program the product can be a million times longer than the answer and runs over, in 64 bits as well. Divide first: the division never leaves a rest.' },
  ],
  questions: [
    { q: 'How are the least common multiple and the greatest common divisor connected?', a: 'For two numbers both together make up the product: 4 · 6 is 24, and 12 · 2 is 24 as well. What is counted twice in the product, the common divisor, is taken out once. For three numbers this rule does not hold any more.' },
    { q: 'What is the smallest number that can be divided by everything from 1 to 20?', a: '232,792,560. It has four twos for the 16, two threes for the 9, and each prime from 5 to 19 once. The other numbers are made of these already.' },
    { q: 'How do I get the answer when it has thousands of digits?', a: 'Use a number type without a limit, such as `int` in Python or `BigInt` in JavaScript. If only the remainder by some number is asked, take the way with the primes. Dividing a remainder by the common divisor would be wrong.' },
    { q: 'What do I need it for in real life?', a: 'For fractions, where 1/4 + 1/6 needs the common floor 12. And for everything that comes round again: two buses that leave every 12 and every 20 minutes stand at the stop together once an hour.' },
  ],
  related: ['greatest-common-divisor', 'split-a-number-into-primes', 'common-divisor-of-a-range', 'all-primes-up-to-n'],
}
