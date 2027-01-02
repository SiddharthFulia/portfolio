const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const base2 = (x) => x.toString(2)
const safe = (x) => !base2(x).includes('11')
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const upTo = (n) => range(0, n + 1).filter(safe)
// The calls with a memory: a number that is known already gets no branches of its own
const callsFor = (n) => {
  const cells = [], kids = [], seen = new Set()
  const add = (x) => {
    const id = cells.push(x) - 1
    kids[id] = []
    if (x < 2 || seen.has(x)) return id
    seen.add(x)
    kids[id] = [add(Math.floor(x / 2)), add(Math.floor((x - 1) / 4))]
    return id
  }
  add(n)
  return { cells, kids }
}

export default {
  rank: 529,
  title: 'Numbers without two ones side by side',
  known: ['Fibonacci numbers', "Zeckendorf's theorem"],
  also: ['non-negative integers without consecutive ones', 'binary strings without adjacent ones', 'fibonacci coding'],
  level: 'medium',
  tags: ['dynamic programming', 'bit tricks', 'recursion', 'memoization', 'counting'],
  topics: [],
  about: 'Written in base two, some numbers have two ones that touch. Count those from 0 to n that have not, and meet the Fibonacci numbers.',

  task: [
    'A greenhouse has heaters in a long row. A controller counts from 0 to `n` and writes each number in base two. Every 1 turns the heater at its place on, every 0 turns it off. If two heaters side by side are on at the same time, the fuse blows.',
    'Return how many of the numbers from 0 to `n` are safe. 5 is 101 in base two and safe, 6 is 110 and not. 0 leaves all heaters off, so it is safe and counts.',
  ],
  call: {
    name: 'safeSettings',
    takes: { n: { type: 'long', label: 'Last number n', min: 0, max: 1000000000000000, most: 40 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 22 }, out: 13, why: '0, 1, 2, 4, 5, 8, 9, 10, 16, 17, 18, 20 and 21. The last number, 22, is 10110 and has two ones side by side.' },
    { in: { n: 5 }, out: 5, why: 'Of 0 to 5 only the 3 falls out. It is 11 in base two.' },
    { in: { n: 16 }, out: 9, why: '0, 1, 2, 4, 5, 8, 9, 10 and 16. The numbers from 11 to 15 all have two ones that touch.' },
    { in: { n: 0 }, out: 1, why: 'Only the number 0, with all heaters off.' },
  ],
  limits: [
    { is: 'n from 0 to 1,000,000,000,000,000', so: 'Nobody can test so many numbers. But in base two n has only 50 digits.' },
  ],
  hints: [
    'Write down all safe rows with one, two, three and four places and count them. Which numbers come out, and how does each follow from the two before?',
    'Look at the end of a safe row. It ends in 0 or in 01. Take that end away: what do you know about the row that is left?',
    'Go through the digits of `n` from the left. At a 1, how many safe rows have a 0 at this place and are equal to `n` before it?',
  ],
  asks: {
    views: { heaters: { type: 'row', label: 'heaters: 1 is on, 0 is off', index: false } },
    *steps({ n }) {
      const size = base2(n).length, draw = (say, x, tone) => { const row = base2(x).padStart(size, '0'); return { say, heaters: { cells: row, tone: { [tone]: range(0, size).filter((i) => row[i] === '1' && (tone === 'good' || row[i - 1] === '1' || row[i + 1] === '1')) } } } }
      yield draw(`The controller counts from 0 to ${n}. 5 is 101 in base two, so two heaters are on, with a cold one between. This is safe.`, 5, 'good')
      yield draw('6 is 110. Two heaters side by side are on, and the fuse blows.', 6, 'bad')
      yield draw('13 is 1101. One pair that touches is enough, so 13 is not safe.', 13, 'bad')
      yield draw('0 has all heaters off. It is safe and counts too.', 0, 'good')
      yield draw(`The last number is ${n}, ${base2(n)} in base two. It is not safe.`, n, 'bad')
      yield draw(`21 is the last safe one. In all ${upTo(n).length} numbers are safe. Return ${upTo(n).length}.`, 21, 'good')
    },
  },
  hidden: [
    { name: 'One heater', in: { n: 1 }, breaks: 'Code that leaves out n itself.', catches: ['Leaves out n itself'] },
    { name: 'The first number that is not safe', in: { n: 3 }, breaks: 'Code that goes on along n behind two ones.', catches: ['Goes on along n behind two ones'] },
    { name: 'Two ones at the front', in: { n: 12 }, breaks: 'Code that cuts the row into pairs and looks only inside them.', catches: ['Goes on along n behind two ones', 'Cuts the row into pairs and looks only inside them'] },
    { name: 'Two ones at the end', in: { n: 19 }, breaks: 'Code that counts all safe rows with as many digits as n.', catches: ['Goes on along n behind two ones', 'Cuts the row into pairs and looks only inside them', 'Counts all safe rows with as many digits as n'] },
    { name: 'Every other heater on', in: { n: 682 }, breaks: 'Code that leaves out n itself, or that cuts the row into pairs and looks only inside them.', catches: ['Leaves out n itself', 'Cuts the row into pairs and looks only inside them'] },
    { name: 'All heaters on', in: { n: 255 }, breaks: 'Code that goes on along n behind two ones, or that cuts the row into pairs and looks only inside them.', catches: ['Goes on along n behind two ones', 'Cuts the row into pairs and looks only inside them'] },
    { name: 'A single one at the front', in: { n: 1024 }, breaks: 'Code that counts all safe rows with as many digits as n, or that leaves out n itself.', catches: ['Leaves out n itself', 'Cuts the row into pairs and looks only inside them', 'Counts all safe rows with as many digits as n'] },
    { name: 'Two ones far behind the front', in: { n: 1100 }, breaks: 'Code that counts all safe rows with as many digits as n, or that goes on along n behind two ones.', catches: ['Goes on along n behind two ones', 'Cuts the row into pairs and looks only inside them', 'Counts all safe rows with as many digits as n'] },
    { name: 'A million', in: { n: 1000000 }, breaks: 'Code that goes on along n behind two ones, or that cuts the row into pairs and looks only inside them.', catches: ['Goes on along n behind two ones', 'Cuts the row into pairs and looks only inside them'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Test every number” runs out of time here.', catches: ['test-every-number', 'Goes on along n behind two ones', 'Leaves out n itself', 'Cuts the row into pairs and looks only inside them', 'Counts all safe rows with as many digits as n'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Test every number” runs out of time here.', catches: ['test-every-number', 'Goes on along n behind two ones', 'Leaves out n itself', 'Cuts the row into pairs and looks only inside them'] },
  ],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.6), n) : r.int(0, r.pick([12, 40])) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'test-every-number',
      name: 'Test every number',
      time: 'O(n)', space: 'O(1)',
      cost: 'One test for each of the n + 1 numbers. A shift and an “and” look at all places at once. For ten million that is quick, for 10¹⁵ it takes weeks.',
      idea: [
        'Two ones side by side can be found without a loop. Shift the number one place to the right and lay it under itself. If a 1 stands above a 1 anywhere, then the number has a 1 with another one just left of it.',
        'Do this for all numbers from 0 to `n` and count those without such a place.',
      ],
      right: 'After the shift each digit stands under its right neighbour. So two ones stand one above the other exactly where two neighbours are both 1. And no number up to `n` is left out.',
      use: 'For n up to some million. Watch how many safe numbers there are with each number of places: 1, 1, 2, 3, 5.',
      views: { test: { type: 'grid', label: 'a number, and shifted by one place' }, numbers: { type: 'set', label: 'numbers with the same number of digits' } },
      *steps({ n }) {
        let count = 0
        const draw = (at, say, x, from, to) => {
          const size = Math.max(3, base2(x).length), rows = [x, x >> 1].map((v) => [...base2(v).padStart(size, '0')]), hit = range(0, size).filter((c) => rows[0][c] === '1' && rows[1][c] === '1'), list = range(from, to + 1)
          return { at, say, vars: { number: x, count }, test: { rows, left: ['number', 'shifted'], tone: { bad: hit.flatMap((c) => [[0, c], [1, c]]) } }, numbers: { cells: list.map(base2), tone: { good: list.filter(safe).map(base2), bad: list.filter((y) => !safe(y)).map(base2) } } }
        }
        count = 1
        yield draw(['each', 'count'], `Test every number from 0 to ${n}. 0 has no 1 at all, so it is safe.`, 0, 0, -1)
        for (let from = 1; from <= n; from *= 2) {
          const to = Math.min(n, 2 * from - 1), list = range(from, to + 1), good = list.filter(safe), bad = list.filter((x) => !safe(x)), size = base2(from).length, x = bad.at(-1) ?? from
          count += good.length
          const say = from === 1 ? `1 has one digit and is safe. So far ${count}.` : `${from}${to > from ? ` to ${to}` : ''}: ${size} digits. ${many(good.length, 'number')} ${good.length === 1 ? 'is' : 'are'} safe${bad.length ? `, ${bad.length} not. In ${x} two ones touch, as the shifted row shows` : ''}. So far ${count}.`
          yield draw(bad.length ? ['touch', 'count'] : 'count', say, x, from, to)
        }
        yield draw('end', `All numbers are tested. ${count} of them ${count === 1 ? 'is' : 'are'} safe.`, n, 0, -1)
        return count
      },
      code: {
        python: `
def safe_settings(n):
    count = 0
    for number in range(n + 1):                  #@ each
        if number & number >> 1 == 0:            #@ touch
            count += 1                           #@ count
    return count                                 #@ end
`,
        js: `
function safeSettings(n) {
  let count = 0;
  for (let number = 0; number <= n; number++) {  //@ each
    if ((number & number >> 1) === 0) {          //@ touch
      count++;                                   //@ count
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long safeSettings(long n) {
    long count = 0;
    for (long number = 0; number <= n; number++) {   //@ each
      if ((number & number >> 1) == 0) {         //@ touch
        count++;                                 //@ count
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
long long safeSettings(long long n) {
  long long count = 0;
  for (long long number = 0; number <= n; number++) {   //@ each
    if ((number & number >> 1) == 0) {           //@ touch
      count++;                                   //@ count
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'take-off-the-end',
      name: 'Take off the end: 0 or 01',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'Each question halves or quarters the number. After k halvings only two different numbers can come up, so there are about 2 · log n questions. For 10¹⁵ that is around 100.',
      idea: [
        'A safe row ends in 0 or in 1. Before a 0 may stand any safe row. Before a 1 there has to be a 0, so the row ends in 01, and before that may stand any safe row again. The number 1 is 01 with nothing before it.',
        'Taking off the 0 halves the number. So the numbers up to `n` that end in 0 are as many as the safe ones up to `n / 2`. Taking off 01 leaves a quarter: as many as the safe ones up to `(n − 1) / 4`. Both are rounded down.',
        'That is the same question twice, with smaller numbers. Remember the answers, because they meet again.',
      ],
      right: 'Putting 0 behind a safe row, or 01, never makes two ones touch. So each shorter row gives exactly one longer row of each kind. A row `x` with a 0 behind it is the number 2 · x, and it is at most `n` exactly if `x` is at most `n / 2`. With 01 it is 4 · x + 1. So the limit is taken care of by the division alone, and nobody has to follow the digits of `n`.',
      use: 'When a rule about rows can be read off at the end: then the limit shrinks with the row. It is the shortest way to write down, and the memory keeps it quick.',
      views: { calls: { type: 'tree', label: 'safe up to this number, answer below' }, rows: { type: 'set', label: 'the safe rows of this question' } },
      *steps({ n }) {
        const { cells: names, kids } = callsFor(n), cells = names.map(() => ''), notes = {}, done = [], waiting = [], known = new Map()
        let calls = 0
        const draw = (at, say, id, tone, x = names[id], both = true) => {
          const list = upTo(x)
          return { at, say, vars: { calls }, calls: { cells, kids, notes, tone: { kept: done.filter((i) => i !== id && !tone.now?.includes(i)), pair: waiting.filter((i) => i !== id), ...tone } }, rows: { cells: list.map(base2), tone: x < 2 || !both ? {} : { pair: list.filter((y) => y % 2 === 0).map(base2), good: list.filter((y) => y % 2).map(base2) } } }
        }
        function* ask(id) {
          const x = names[id]
          cells[id] = x; calls++
          if (x < 2) {
            notes[id] = x + 1; done.push(id)
            yield draw('ground', x ? 'Up to 1 there are the rows 0 and 1. Both are safe: 2.' : 'Up to 0 there is only the row 0: 1.', id, { good: [id] })
            return x + 1
          }
          if (known.has(x)) {
            notes[id] = known.get(x); done.push(id)
            yield draw('read', `Up to ${x}: this was asked before. The answer is ${known.get(x)}, and nothing has to be worked out again.`, id, { good: [id] }, x, false)
            return known.get(x)
          }
          const [a, b] = kids[id].map((k) => names[k])
          yield draw('ask', id ? `Up to ${x}: without the 0 at the end up to ${a}, without the 01 up to ${b}.` : `Safe rows up to ${x} end in 0 (blue) or in 01 (green). Taking off the 0 leaves rows up to ${a}, taking off 01 leaves rows up to ${b}.`, id, { now: [id] })
          waiting.push(id)
          const one = yield* ask(kids[id][0]), two = yield* ask(kids[id][1])
          waiting.pop()
          notes[id] = one + two; known.set(x, one + two); done.push(id)
          yield draw('write', `Up to ${x}: ${one} rows with a 0 at the end and ${two} with 01, together ${one + two}. Remember it.`, id, { good: [id], now: kids[id] })
          return one + two
        }
        const count = yield* ask(0)
        yield draw('end', `The answer is ${count}, after ${many(calls, 'question')}.`, 0, { good: [0] }, n, false)
        return count
      },
      code: {
        python: `
def safe_settings(n):
    known = {}

    def safe(last):
        if last < 2:
            return last + 1                      #@ ground
        if last not in known:                    #@ ask
            known[last] = safe(last // 2) + safe((last - 1) // 4)   #@ write
        return known[last]                       #@ read

    return safe(n)                               #@ end
`,
        js: `
function safeSettings(n) {
  const known = new Map();

  function safe(last) {
    if (last < 2) return last + 1;               //@ ground
    if (!known.has(last)) {                      //@ ask
      const half = Math.floor(last / 2), quarter = Math.floor((last - 1) / 4);
      known.set(last, safe(half) + safe(quarter));   //@ write
    }
    return known.get(last);                      //@ read
  }

  return safe(n);                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long safeSettings(long n) {
    return safe(n, new HashMap<>());             //@ end
  }

  static long safe(long last, Map<Long, Long> known) {
    if (last < 2) return last + 1;               //@ ground
    if (!known.containsKey(last)) {              //@ ask
      known.put(last, safe(last / 2, known) + safe((last - 1) / 4, known));   //@ write
    }
    return known.get(last);                      //@ read
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

long long safe(long long last, unordered_map<long long, long long>& known) {
  if (last < 2) return last + 1;                 //@ ground
  if (!known.count(last)) {                      //@ ask
    long long both = safe(last / 2, known) + safe((last - 1) / 4, known);
    known[last] = both;                          //@ write
  }
  return known[last];                            //@ read
}

long long safeSettings(long long n) {
  unordered_map<long long, long long> known;
  return safe(n, known);                         //@ end
}
`,
      },
    },
    {
      id: 'fibonacci-worths',
      name: 'Give each place a Fibonacci number',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'One addition for each digit of n in base two to get the Fibonacci numbers, and at most one more to read n. For 10¹⁵ that is 50 digits.',
      idea: [
        'How many safe rows have exactly k places? With a 0 in front any safe row with k − 1 places may follow. With a 1 in front a 0 has to come next, then any row with k − 2 places. So each count is the sum of the two before: 1, 2, 3, 5, 8, 13. These are Fibonacci numbers.',
        'Now read `n` from the left. At a 1, all rows that are equal to `n` up to here and have a 0 instead are smaller than `n`. What follows is free, so add the count for the places behind.',
        'If `n` has a second 1 right after a 1, add once more and stop: no safe row can go on like `n`. If that never happens, `n` itself is safe and counts too.',
      ],
      right: 'Every safe number below `n` has a first place where it differs from `n`. There `n` has a 1 and the number a 0. So it is counted at this 1 and at no other. The 0 in front also makes sure that the free places behind may hold any safe row, even one that begins with a 1.',
      use: 'For very large n, or for many questions with the same list of counts. It also gives the safe numbers a new way to be numbered, see the questions below.',
      views: { places: { type: 'grid', label: 'above: how many places stand behind' }, counted: { type: 'set', label: 'beginnings that were counted' } },
      *steps({ n }) {
        const digits = base2(n), size = digits.length, rows = [1, 2], shown = Array(size).fill(''), found = []
        while (rows.length < size) rows.push(rows.at(-1) + rows.at(-2))
        let count = 0
        const draw = (at, say, tone = {}, fresh = []) => ({ at, say, vars: { count }, places: { rows: [[...shown], [...digits]], top: range(0, size).map((i) => size - 1 - i), left: ['rows', 'n'], tone }, counted: { cells: found, tone: { good: fresh } } })
        const col = (k) => size - 1 - k
        shown[col(0)] = 1
        yield draw('two', 'How many safe rows fit into the places behind? If no place is left, there is one row: the empty one.', { good: [[0, col(0)]] })
        if (size > 1) { shown[col(1)] = 2; yield draw('two', 'One place: 0 or 1. Both are safe, 2 rows.', { good: [[0, col(1)]] }) }
        for (let k = 2; k < size; k++) {
          shown[col(k)] = rows[k]
          yield draw('sum', k === 2 ? 'Two places: 0 in front and one of 2 rows behind, or 10 and nothing more. 2 + 1 = 3.' : `${k} places: 0 and any row with ${k - 1}, or 10 and any row with ${k - 2}. ${rows[k - 1]} + ${rows[k - 2]} = ${rows[k]}.`, { good: [[0, col(k)]], pair: [[0, col(k - 1)], [0, col(k - 2)]] })
        }
        let stopped = false
        for (let i = 0; i < size && !stopped; i++) {
          const kept = range(0, i).map((c) => [1, c]), front = digits.slice(0, i), k = col(i)
          if (digits[i] === '0') { yield draw('zero', n ? `Here n has a 0. No digit is smaller, so no row leaves n at this place.` : 'n is 0. No row is smaller.', { kept, now: [[1, i]] }); continue }
          count += rows[k]
          const row = `${front}0${'_'.repeat(k)}`
          found.push(row)
          stopped = digits[i - 1] === '1'
          yield draw('add', `Here n has a 1. All rows with ${front ? `${front}0` : 'a 0'} in front are smaller, and ${k ? `${many(k, 'place')} ${k === 1 ? 'is' : 'are'} free` : 'no place is left'}: ${many(rows[k], 'safe row')}. So far ${count}.`, { kept, now: [[1, i]], good: [[0, i]] }, [row])
          if (stopped) yield draw('stop', `This 1 stands beside another one. No safe row can go on like n from here, and n itself is not safe. Stop.`, { kept: range(0, i - 1).map((c) => [1, c]), bad: [[1, i - 1], [1, i]] })
        }
        if (!stopped) { count++; found.push(digits); yield draw('last', `n is read to its end, and no two ones touch. So ${n} itself is safe too.`, { good: range(0, size).map((c) => [1, c]) }, [digits]) }
        yield draw(stopped ? 'stop' : 'last', `That makes ${many(count, 'safe number')}.`, {}, [...found])
        return count
      },
      code: {
        python: `
def safe_settings(n):
    digits = bin(n)[2:]
    rows = [1, 2]                                #@ two
    while len(rows) < len(digits):
        rows.append(rows[-1] + rows[-2])         #@ sum
    count, before = 0, "0"
    for i, digit in enumerate(digits):
        if digit == "1":                         #@ zero
            count += rows[len(digits) - 1 - i]   #@ add
            if before == "1":
                return count                     #@ stop
        before = digit
    return count + 1                             #@ last
`,
        js: `
function safeSettings(n) {
  const digits = n.toString(2);
  const rows = [1, 2];                           //@ two
  while (rows.length < digits.length) {
    rows.push(rows.at(-1) + rows.at(-2));        //@ sum
  }
  let count = 0;
  for (let i = 0; i < digits.length; i++) {
    if (digits[i] === '0') continue;             //@ zero
    count += rows[digits.length - 1 - i];        //@ add
    if (digits[i - 1] === '1') return count;     //@ stop
  }
  return count + 1;                              //@ last
}
`,
        java: `
class Solution {
  static long safeSettings(long n) {
    String digits = Long.toBinaryString(n);
    long[] rows = new long[digits.length() + 1];
    rows[0] = 1;                                 //@ two
    rows[1] = 2;                                 //@ two
    for (int k = 2; k < digits.length(); k++) {
      rows[k] = rows[k - 1] + rows[k - 2];       //@ sum
    }
    long count = 0;
    for (int i = 0; i < digits.length(); i++) {
      if (digits.charAt(i) == '0') continue;     //@ zero
      count += rows[digits.length() - 1 - i];    //@ add
      if (i > 0 && digits.charAt(i - 1) == '1') return count;   //@ stop
    }
    return count + 1;                            //@ last
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long safeSettings(long long n) {
  vector<long long> rows = {1, 2};               //@ two
  while (n >> rows.size() > 0) {
    rows.push_back(rows[rows.size() - 1] + rows[rows.size() - 2]);   //@ sum
  }
  long long count = 0;
  bool before = false;
  for (int k = rows.size() - 1; k >= 0; k--) {
    bool one = n >> k & 1;                       //@ zero
    if (one) count += rows[k];                   //@ add
    if (one && before) return count;             //@ stop
    before = one;
  }
  return count + 1;                              //@ last
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on along n behind two ones',
      js: `
function safeSettings(n) {
  const digits = n.toString(2), rows = [1, 2];
  while (rows.length < digits.length) rows.push(rows.at(-1) + rows.at(-2));
  let count = 1;
  for (let i = 0; i < digits.length; i++) if (digits[i] === '1') count += rows[digits.length - 1 - i];
  return count;
}
`,
    },
    {
      name: 'Leaves out n itself',
      js: `
function safeSettings(n) {
  let count = 0;
  for (let number = 0; number < Math.min(n, 5000000); number++) if (!(number & number >> 1)) count++;
  return count;
}
`,
    },
    {
      name: 'Cuts the row into pairs and looks only inside them',
      js: `
function safeSettings(n) {
  let count = 0;
  for (let number = 0; number <= Math.min(n, 5000000); number++) if (!number.toString(4).includes('3')) count++;
  return count;
}
`,
    },
    {
      name: 'Counts all safe rows with as many digits as n',
      js: `
function safeSettings(n) {
  let one = 1, two = 2;
  for (let k = 1; k < n.toString(2).length; k++) [one, two] = [two, one + two];
  return n === 0 ? 1 : two;
}
`,
    },
  ],
  mistakes: [
    { title: 'Not stopping at two ones in n', text: '22 is 10110. After 1011 no safe row can go on like `n`. Whoever goes on counts 22 itself, and with `n` = 27 also 24, 25 and 26.', wrong: 'Goes on along n behind two ones', shows: { n: 7 } },
    { title: 'Testing pairs that do not overlap', text: 'If you cut a row into pairs, 0110 becomes 01 and 10, and both look fine. But the two ones in the middle touch. Every place has to be compared with its neighbour, also across the cut.', wrong: 'Cuts the row into pairs and looks only inside them', shows: { n: 6 } },
    { title: 'Taking the whole Fibonacci number', text: 'With five places there are 13 safe rows. But up to 16 only 9 of them fit. The Fibonacci number for all places is right only if no safe row of this length is larger than `n`.', wrong: 'Counts all safe rows with as many digits as n', shows: { n: 9 } },
    { title: 'Forgetting n itself', text: 'All other numbers leave `n` at one of its ones and are counted there. `n` never does. If it is safe, add 1 at the end.', wrong: 'Leaves out n itself', shows: { n: 10 } },
    { title: 'Shifting large numbers in JavaScript', text: 'The signs `&` and `>>` keep only 32 bits there. Beyond about 2,000 million the test gives wrong answers without a word. Use the text from `toString(2)`, or divide by 2 and round down.' },
  ],
  questions: [
    { q: 'Why do the Fibonacci numbers come up here?', a: 'Because a safe row begins either with 0 or with 10. What follows is a safe row that is one or two places shorter. So each count is the sum of the two before it, and that is the rule of the Fibonacci numbers.' },
    { q: 'Do the safe rows make a number system?', a: 'Yes. Give the places the worths 1, 2, 3, 5, 8 instead of 1, 2, 4, 8, 16. Then 10100 is 8 + 3 = 11, and 21, written 10101, is number 12 in the list of safe numbers, if 0 has the number 0. Every number can be written like this in exactly one way.' },
    { q: 'What if three ones in a row are the problem?', a: 'Then a row may end in 0, 01 or 011. The count for k places is the sum of the three before it, and the way from the end gets a third question with an eighth of n.' },
    { q: 'How many safe rows have 50 places?', a: '32,951,280,099, out of more than a million billion rows. With each further place the count grows about 1.6 times, while the number of all rows doubles.' },
    { q: 'Is there a way to go from one safe number to the next?', a: 'Yes. Add 1. As long as two ones touch, take the pair furthest to the left, turn everything behind it into zeros and add a 1 at its right place. From 1010 this leads over 1011 and 1100 to 10000, and 1101, 1110 and 1111 are never looked at.' },
  ],
  related: ['fibonacci-number-with-a-huge-index', 'rows-of-zeros-and-ones', 'count-numbers-without-equal-neighbours'],
}
