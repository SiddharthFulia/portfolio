const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sumsOf = (minutes) => minutes.reduce((all, m) => [...all, all.at(-1) + m], [0])
const sq = (x) => x * x
// rows[d][e]: the least strain when the first e chapters take d days, and from[d][e] the first chapter of the last day
const tablesOf = (sums, days) => {
  const n = sums.length - 1, rows = [[0, ...Array(n).fill(Infinity)]], from = [[]]
  for (const d of range(1, days + 1)) {
    rows.push(Array(n + 1).fill(Infinity)); from.push([])
    for (const e of range(d, n + 1)) for (const c of range(d - 1, e)) { const all = rows[d - 1][c] + sq(sums[e] - sums[c]); if (all < rows[d][e]) { rows[d][e] = all; from[d][e] = c } }
  }
  return { rows, from }
}
// One walk with a fee for each day, as in the code of the third way
const walk = (sums, fee) => {
  const n = sums.length - 1, strain = [0], used = [0], from = [0], starts = [0], since = [0]
  let now = 0
  for (const e of range(1, n + 1)) {
    const x = sums[e]
    while (now + 1 < starts.length && since[now + 1] <= x) now++
    const c = starts[now]
    strain[e] = strain[c] + sq(x - sums[c]) + fee; used[e] = used[c] + 1; from[e] = c
    for (;;) {
      const s = starts.at(-1), first = Math.ceil((strain[e] + x * x - strain[s] - sq(sums[s])) / (2 * (x - sums[s])))
      if (first > since.at(-1)) { starts.push(e); since.push(first); break }
      starts.pop(); since.pop()
    }
  }
  const cuts = [n]
  while (cuts[0]) cuts.unshift(from[cuts[0]])
  return { strain: strain[n], used: used[n], cuts }
}
const cutsOf = (from, days, n) => { const cuts = [n]; for (let d = days; d > 1; d--) cuts.unshift(from[d][cuts[0]]); return [0, ...cuts] }
const BOOK = { type: 'row', label: 'minutes of each chapter' }
const inDays = (minutes, cuts, tone = {}) => ({ cells: minutes, span: Object.fromEntries(range(1, cuts.length).map((d) => [`day ${d}`, [cuts[d - 1], cuts[d] - 1]])), tone })
const TABLE = { type: 'grid', label: 'least strain: days down, chapters across' }
const TRIES = { type: 'row', label: 'strain in all, by first chapter of the last day' }
// The table as far as it is filled: `done` says which cells of the last row are there
const table = (rows, days, n, d, done, tone = {}) => ({ rows: range(1, days + 1).map((q) => range(1, n + 1).map((e) => (q < d || (q === d && done.includes(e)) ? (rows[q][e] === Infinity ? '' : rows[q][e]) : ''))), left: range(1, days + 1), top: range(1, n + 1), tone })

export default {
  rank: 21021,
  title: 'Exactly k pieces that pay their square',
  known: ['aliens trick', 'lagrangian relaxation', 'slope trick for exactly k groups'],
  also: ['wqs binary search', 'convex hull trick with exactly k segments', 'minimize sum of squared segment sums with k segments'],
  level: 'very hard',
  sections: ['binary-search', 'greedy'],
  parts: { 'dp-advanced': 'dp-optimisation', 'binary-search': 'on-the-answer', greedy: 'best-first' },
  tags: ['dynamic programming', 'hull trick', 'binary search', 'prefix sums'],
  topics: [],
  about: 'An audiobook is recorded in exactly k days, and long days strain the voice far more than short ones. What is the gentlest plan?',

  task: [
    'A speaker records an audiobook. Chapter `i` takes `minutes[i]` minutes. The chapters are read in their order, no chapter is split over two days, and the studio is booked for exactly `days` days, with at least one chapter on each of them.',
    'The strain of a day is the square of its minutes: 5 minutes count 25, and 10 minutes already count 100. Return the smallest possible strain of all days together.',
  ],
  call: {
    name: 'leastStrain',
    takes: {
      minutes: { type: 'int[]', label: 'Minutes', min: 1, max: 1000, least: 1, upTo: 40000, most: 8 },
      days: { type: 'int', label: 'Days', min: 1, max: 40000, most: 8 },
    },
    gives: 'long',
    valid: ({ minutes, days }) => (days > minutes.length ? 'There must be a chapter for each day.' : undefined),
  },
  examples: [
    { in: { minutes: [4, 4, 5, 1, 4, 2, 1], days: 4 }, out: 117, why: 'The days take 4, then 4, then 5 1 and then 4 2 1. That makes 16 + 16 + 36 + 49 = 117.' },
    { in: { minutes: [2, 9, 2], days: 2 }, out: 125, why: 'The long chapter shares its day with one of the short ones: 11 · 11 + 2 · 2 = 125.' },
    { in: { minutes: [4, 4, 4], days: 1 }, out: 144, why: 'All 12 minutes on one day, and 12 · 12 = 144.' },
  ],
  limits: [
    { is: '1 to 40,000 chapters', so: 'For every end and every day one could try all beginnings of the last day. With many days this is far too much.' },
    { is: '1 to 40,000 days, never more than chapters', so: 'A table with a row for each day has up to 800 million entries. Even with one quick step for each of them it is too slow.' },
    { is: 'A chapter takes 1 to 1,000 minutes', so: 'One day with everything is 40 million minutes, and its square is 1,600,000,000,000,000. This needs a 64-bit number.' },
  ],
  hints: [
    'Suppose you know the best plan for every beginning of the book with one day less. How do you find the first chapter of the last day? And once a later beginning is the better one, can an earlier one ever win again?',
    'The number of days is what makes the table large. What if the number were free, but each day cost a fixed fee on top of its strain? How does the best number of days change when the fee goes up?',
    'Write down the least strain for 1, 2, 3 days and so on. It falls, and each step down is at most as large as the one before. What does a fee for each day do to this curve, and which fee moves its lowest point to `days`?',
  ],
  asks: {
    views: { book: BOOK },
    *steps({ minutes, days }) {
      const n = minutes.length, sums = sumsOf(minutes), { rows, from } = tablesOf(sums, days), best = cutsOf(from, days, n)
      const strains = (cuts) => range(1, cuts.length).map((d) => sq(sums[cuts[d]] - sums[cuts[d - 1]])), total = (cuts) => strains(cuts).reduce((a, b) => a + b, 0)
      const show = (say, cuts, tone) => ({ say, book: inDays(minutes, cuts, tone) })
      const long = [0, 4, 5, 6, n], even = [0, 2, 4, 6, n]
      yield show(`${n} chapters are read in ${days} days, in their order. The days can be cut anywhere between two chapters.`, even)
      yield show(`One long day and three short ones: ${strains(long).join(' + ')} = ${total(long)}. The long day counts far too much.`, long, { bad: range(0, 4) })
      yield show(`With these days it is ${strains(even).join(' + ')} = ${total(even)}.`, even)
      yield show(`And with these ${strains(best).join(' + ')} = ${total(best)}. No plan with ${days} days has less. Return ${total(best)}.`, best, { good: range(0, n) })
    },
  },
  hidden: [
    { name: 'One chapter', in: { minutes: [7], days: 1 }, breaks: 'A search for the fee that divides by the number of days less one, or a list that needs two chapters.' },
    { name: 'A day for each chapter', in: { minutes: [3, 8, 5, 8], days: 4 }, breaks: 'A fee that cannot fall to 0. Here every chapter stands alone.' },
    { name: 'All chapters equal', in: { minutes: [6, 6, 6, 6, 6, 6, 6], days: 5 }, breaks: 'Waiting for a fee that gives exactly this number of days. Between 4 and 7 days each day more saves the same, so several numbers are equally good.', catches: ['Takes the fee off for the days it used'] },
    { name: 'One giant among dwarfs', in: { minutes: [2, 3, 1, 60, 2, 4, 1], days: 4 }, breaks: 'Filling each day up to the average. The giant makes the average so high that the days before it are far too full.', catches: ['Fills each day up to the average'] },
    { name: 'Six alike in three days', in: { minutes: [5, 5, 5, 5, 5, 5], days: 3 }, breaks: 'Cutting the longest day into two again and again. The first cut in the middle is not part of the best plan.', catches: ['Halves the longest day'] },
    { name: 'Two long days', in: { minutes: [9, 9, 9, 9, 9, 9, 9, 9], days: 2 }, breaks: 'A fee that is not allowed to grow enough. To bring it down to two days it has to be more than 800 here.', catches: ['Stops at a fee that is too small'] },
    { name: '300 short chapters, 120 days', size: 300, make: (r, n) => ({ minutes: r.ints(n, 1, 2), days: Math.ceil(n * 0.4) }), breaks: 'Taking the fee off for the days of the last try. With short chapters many numbers of days are equally good for one fee.', catches: ['Takes the fee off for the days it used', 'Halves the longest day'] },
    { name: '8,000 chapters, 200 days', size: 8000, make: (r, n) => ({ minutes: r.ints(n, 1, 1000), days: Math.min(200, n) }), breaks: 'Trying all beginnings for each end and each day. That would be more than 6 billion steps.', catches: ['one-row-for-each-day', 'Fills each day up to the average', 'Halves the longest day'] },
    { name: 'Most chapters, 20 days', size: 40000, make: (r, n) => ({ minutes: r.ints(n, 1, 1000), days: Math.min(20, n) }), breaks: 'Keeping the result in 32 bits. Every one of the 20 days has about a million minutes.', catches: ['one-row-for-each-day', 'Keeps the result in 32 bits', 'Stops at a fee that is too small'] },
    { name: 'Most chapters, half as many days', size: 40000, make: 'worst', breaks: 'A row for each day. 600 million entries take seconds, even when each one is found in one step.', catches: ['one-row-for-each-day', 'the-best-start-only-moves-on'] },
    { name: 'Most chapters, all the same length', size: 40000, make: (r, n) => ({ minutes: Array(n).fill(1000), days: Math.ceil(n * 0.7) }), breaks: 'Taking the fee off for the days of the last try. All numbers from 20,000 to 40,000 days are equally good for one fee.', catches: ['one-row-for-each-day', 'the-best-start-only-moves-on', 'Takes the fee off for the days it used'] },
    { name: 'Everything on one day', size: 40000, make: (r, n) => ({ minutes: Array(n).fill(1000), days: 1 }), breaks: 'Too small a number for the largest answer, 1,600,000,000,000,000.', catches: ['Keeps the result in 32 bits', 'Stops at a fee that is too small'] },
    { name: 'Most chapters and most days', size: 40000, make: (r, n) => ({ minutes: r.ints(n, 1, 1000), days: n }), breaks: 'A row for each day, although nothing is left to choose: each chapter has its own day.', catches: ['one-row-for-each-day', 'the-best-start-only-moves-on'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ minutes: r.ints(n, 1, r.int(1, 9)), days: r.int(1, n) }),
  worst: (n) => { let x = 12345; return { minutes: Array.from({ length: n }, () => { x = (x * 1103 + 12347) % 1000003; return 1 + (x % 1000) }), days: Math.ceil(n / 2) } },

  approaches: [
    {
      id: 'one-row-for-each-day',
      name: 'A row for each day, trying every beginning',
      time: 'O(k · n²)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of chapters and k the number of days. In each row every end is combined with every beginning. With 40,000 chapters one single row already takes 800 million steps.',
      idea: [
        'Fill a table: the least strain when the first `end` chapters are read in so and so many days. With one day there is nothing to choose, it is the square of all minutes so far.',
        'With one day more, the last day begins at some chapter. All before it takes one day less, and that result is in the table already. Try every beginning and add the square of the minutes from there to the end.',
        'Sums from the front give the minutes of any stretch with one subtraction.',
      ],
      right: 'Each plan has a last day with some beginning, and the chapters before it are read in one day less. Only the best plan for those matters, because the strain of the last day does not depend on it. All beginnings are tried, so the smallest sum is the best result.',
      use: 'For small books and as a check. The quicker ways have to give the same answers.',
      views: { book: BOOK, tries: TRIES, table: TABLE },
      *steps({ minutes, days }) {
        const n = minutes.length, sums = sumsOf(minutes), { rows, from } = tablesOf(sums, days)
        yield { at: 'first', say: `With one day there is nothing to choose. ${n > 1 ? `The first ${n} chapters have ${sums[n]} minutes` : `The chapter has ${sums[n]} minutes`}, and ${sums[n]} · ${sums[n]} = ${rows[1][n]}.`, vars: {}, book: inDays(minutes, [0, n]), tries: { cells: Array(n).fill('') }, table: table(rows, days, n, 1, range(1, n + 1), { now: range(0, n).map((i) => [0, i]) }) }
        for (const d of range(2, days + 1)) {
          for (const end of range(d, n + 1)) {
            const tries = range(d - 1, end).map((c) => rows[d - 1][c] + sq(sums[end] - sums[c])), cut = from[d][end]
            yield { at: 'try', say: `${d} days, ${end} chapters: ${tries.length === 1 ? 'the last day can only begin' : `of ${tries.length} beginnings the best is`} at ${cut}. ${rows[d - 1][cut]} before it and ${sums[end] - sums[cut]} · ${sums[end] - sums[cut]} for the last day make ${rows[d][end]}.`, vars: { day: d, end }, book: { cells: minutes, span: { 'last day': [cut, end - 1] }, tone: { gone: range(end, n) } }, tries: { cells: range(0, n).map((c) => tries[c - d + 1] ?? ''), tone: { good: [cut] } }, table: table(rows, days, n, d, range(d, end + 1), { now: [[d - 1, end - 1]], pair: [[d - 2, cut - 1]] }) }
          }
        }
        yield { at: 'end', say: `All ${n} chapters in ${days === 1 ? '1 day' : `${days} days`}: a strain of ${rows[days][n]}.`, vars: {}, book: inDays(minutes, cutsOf(from, days, n)), tries: { cells: Array(n).fill('') }, table: table(rows, days, n, days, range(1, n + 1), { good: [[days - 1, n - 1]] }) }
        return rows[days][n]
      },
      code: {
        python: `
def least_strain(minutes, days):
    n, infinite = len(minutes), 10 ** 18
    sums = [0]
    for m in minutes:
        sums.append(sums[-1] + m)
    strain = [x * x for x in sums]                 #@ first
    for day in range(2, days + 1):
        longer = [infinite] * (n + 1)
        for end in range(day, n + 1):
            for start in range(day - 1, end):
                last = sums[end] - sums[start]
                longer[end] = min(longer[end], strain[start] + last * last)   #@ try
        strain = longer
    return strain[n]                               #@ end
`,
        js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);
  let strain = Float64Array.from(sums, (x) => x * x);             //@ first
  for (let day = 2; day <= days; day++) {
    const longer = new Float64Array(n + 1).fill(Infinity);
    for (let end = day; end <= n; end++) {
      for (let start = day - 1; start < end; start++) {
        const last = sums[end] - sums[start];
        longer[end] = Math.min(longer[end], strain[start] + last * last);   //@ try
      }
    }
    strain = longer;
  }
  return strain[n];                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long leastStrain(int[] minutes, int days) {
    int n = minutes.length;
    long infinite = 1000000000000000000L;
    long[] sums = new long[n + 1], strain = new long[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + minutes[i];
    for (int i = 0; i <= n; i++) strain[i] = sums[i] * sums[i];   //@ first
    for (int day = 2; day <= days; day++) {
      long[] longer = new long[n + 1];
      Arrays.fill(longer, infinite);
      for (int end = day; end <= n; end++) {
        for (int start = day - 1; start < end; start++) {
          long last = sums[end] - sums[start];
          longer[end] = Math.min(longer[end], strain[start] + last * last);   //@ try
        }
      }
      strain = longer;
    }
    return strain[n];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long leastStrain(vector<int>& minutes, int days) {
  int n = minutes.size();
  long long infinite = 1000000000000000000LL;
  vector<long long> sums(n + 1, 0), strain(n + 1);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + minutes[i];
  for (int i = 0; i <= n; i++) strain[i] = sums[i] * sums[i];     //@ first
  for (int day = 2; day <= days; day++) {
    vector<long long> longer(n + 1, infinite);
    for (int end = day; end <= n; end++) {
      for (int start = day - 1; start < end; start++) {
        long long last = sums[end] - sums[start];
        longer[end] = min(longer[end], strain[start] + last * last);   //@ try
      }
    }
    strain = longer;
  }
  return strain[n];                                //@ end
}
`,
      },
    },
    {
      id: 'the-best-start-only-moves-on',
      name: 'Keep only the beginnings that can still win',
      time: 'O(k · n)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of chapters and k the number of days. In each row every beginning enters the queue once and leaves it once. That is quick for 20 days, but with 20,000 days it is still 600 million entries.',
      idea: [
        'Compare two beginnings of the last day, while the end moves on. The earlier one always has the longer last day, and the square of the longer day grows faster. So once the later beginning is better, it stays better.',
        'From which minute on? Both costs are a square of a distance plus something fixed. In their difference the squares cancel, and one division gives the first minute from which the later beginning wins.',
        'Keep the beginnings in a queue, each with the minute from which it leads. Before a new one goes in, throw out those at the back that would only begin to lead after the new one does. At the front, move on as soon as the next one leads.',
      ],
      right: 'For two beginnings a < b the strain with a minus the strain with b is a straight line in the minute of the end, and it rises. So b wins from one minute on and then for good. A beginning that would take the lead only when a later one has it already is never needed again. So at each end the front of the queue is the best beginning.',
      use: 'When each step picks the best of all earlier ones and the cost is a square of a distance. For few rows that is all you need.',
      views: { book: BOOK, lead: { type: 'line', label: 'best first chapter of the last day, by minute' }, table: TABLE },
      *steps({ minutes, days }) {
        const n = minutes.length, sums = sumsOf(minutes), total = sums[n], { rows, from } = tablesOf(sums, days)
        const line = (starts, since, now, x) => ({ from: 0, to: total, points: [], span: Object.fromEntries(starts.map((s, i) => [s, since[i], (since[i + 1] ?? total + 1) - 1]).filter(([, a, b], i) => i >= now && a <= total && b >= a).map(([s, a, b]) => [`${s}`, [a, Math.min(b, total)]])), at: x === undefined ? {} : { end: x } })
        yield { at: [], say: `With one day there is nothing to choose: the square of all minutes so far. For ${n === 1 ? 'the only chapter' : `all ${n} chapters`} that is ${rows[1][n]}.`, vars: {}, book: inDays(minutes, [0, n]), lead: { from: 0, to: total, points: [], span: { 0: [0, total] }, at: {} }, table: table(rows, days, n, 1, range(1, n + 1), { now: range(0, n).map((i) => [0, i]) }) }
        for (const d of range(2, days + 1)) {
          const starts = [d - 1], since = [0]
          let now = 0, out = []
          for (const end of range(d, n + 1)) {
            const x = sums[end]
            while (now + 1 < starts.length && since[now + 1] <= x) now++
            const s = starts[now], last = x - sums[s], got = rows[d - 1][s] + sq(last)
            yield { at: 'take', say: `${d} days, up to minute ${x}: beginning ${s} leads here. ${rows[d - 1][s]} + ${last} · ${last} = ${got}.${out.length ? ` Beginning${out.length === 1 ? '' : 's'} ${spoken(out)} never ${out.length === 1 ? 'gets its' : 'get their'} turn.` : ''}`, vars: { day: d, end, now }, book: { cells: minutes, span: { 'last day': [s, end - 1] }, tone: { gone: range(end, n) } }, lead: line(starts, since, now, x), table: table(rows, days, n, d, range(d, end + 1), { now: [[d - 1, end - 1]], pair: [[d - 2, s - 1]] }) }
            if (end === n) break
            out = []
            for (;;) {
              const b = starts.at(-1), first = Math.ceil((rows[d - 1][end] + x * x - rows[d - 1][b] - sq(sums[b])) / (2 * (x - sums[b])))
              if (first > since.at(-1)) { starts.push(end); since.push(first); break }
              out.unshift(starts.pop()); since.pop()
            }
          }
        }
        yield { at: 'end', say: `All ${n} chapters in ${days === 1 ? '1 day' : `${days} days`}: a strain of ${rows[days][n]}.`, vars: {}, book: inDays(minutes, cutsOf(from, days, n)), lead: { from: 0, to: total, points: [], span: {}, at: {} }, table: table(rows, days, n, days, range(1, n + 1), { good: [[days - 1, n - 1]] }) }
        return rows[days][n]
      },
      code: {
        python: `
def least_strain(minutes, days):
    n = len(minutes)
    sums = [0]
    for m in minutes:
        sums.append(sums[-1] + m)
    strain = [x * x for x in sums]
    for day in range(2, days + 1):
        longer = [0] * (n + 1)
        starts, since, now = [day - 1], [0], 0
        for end in range(day, n + 1):
            x = sums[end]
            while now + 1 < len(starts) and since[now + 1] <= x:
                now += 1
            last = x - sums[starts[now]]
            longer[end] = strain[starts[now]] + last * last       #@ take
            height = strain[end] + x * x
            while True:
                z = sums[starts[-1]]
                first = -((strain[starts[-1]] + z * z - height) // (2 * (x - z)))
                if first > since[-1]:
                    break
                starts.pop()
                since.pop()
            starts.append(end)
            since.append(first)
        strain = longer
    return strain[n]                               #@ end
`,
        js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);
  let strain = Float64Array.from(sums, (x) => x * x);
  const starts = new Int32Array(n + 1), since = new Float64Array(n + 1);
  for (let day = 2; day <= days; day++) {
    const longer = new Float64Array(n + 1);
    let now = 0, size = 1;
    starts[0] = day - 1;
    for (let end = day; end <= n; end++) {
      const x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      const last = x - sums[starts[now]];
      longer[end] = strain[starts[now]] + last * last;            //@ take
      const height = strain[end] + x * x;
      let first;
      while (true) {
        const s = starts[size - 1], z = sums[s];
        first = Math.ceil((height - strain[s] - z * z) / (2 * (x - z)));
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
    strain = longer;
  }
  return strain[n];                                //@ end
}
`,
        java: `
class Solution {
  static long leastStrain(int[] minutes, int days) {
    int n = minutes.length;
    long[] sums = new long[n + 1], strain = new long[n + 1], since = new long[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + minutes[i];
    for (int i = 0; i <= n; i++) strain[i] = sums[i] * sums[i];
    int[] starts = new int[n + 1];
    for (int day = 2; day <= days; day++) {
      long[] longer = new long[n + 1];
      int now = 0, size = 1;
      starts[0] = day - 1;
      for (int end = day; end <= n; end++) {
        long x = sums[end];
        while (now + 1 < size && since[now + 1] <= x) now++;
        long last = x - sums[starts[now]];
        longer[end] = strain[starts[now]] + last * last;          //@ take
        long height = strain[end] + x * x, first;
        while (true) {
          int s = starts[size - 1];
          long z = sums[s], twice = 2 * (x - z);
          first = (height - strain[s] - z * z + twice - 1) / twice;
          if (first > since[size - 1]) break;
          size--;
        }
        starts[size] = end;
        since[size++] = first;
      }
      strain = longer;
    }
    return strain[n];                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long leastStrain(vector<int>& minutes, int days) {
  int n = minutes.size();
  vector<long long> sums(n + 1, 0), strain(n + 1), since(n + 1, 0);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + minutes[i];
  for (int i = 0; i <= n; i++) strain[i] = sums[i] * sums[i];
  vector<int> starts(n + 1);
  for (int day = 2; day <= days; day++) {
    vector<long long> longer(n + 1, 0);
    int now = 0, size = 1;
    starts[0] = day - 1;
    for (int end = day; end <= n; end++) {
      long long x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      long long last = x - sums[starts[now]];
      longer[end] = strain[starts[now]] + last * last;            //@ take
      long long height = strain[end] + x * x, first;
      while (true) {
        int s = starts[size - 1];
        long long z = sums[s], twice = 2 * (x - z);
        first = (height - strain[s] - z * z + twice - 1) / twice;
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
    strain = longer;
  }
  return strain[n];                                //@ end
}
`,
      },
    },
    {
      id: 'a-fee-for-each-day',
      name: 'A fee for each day instead of a row',
      time: 'O(n · log V)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of chapters and V the largest fee. One try with a fee walks over the chapters once. Halving the range of fees takes at most 52 tries, so 40,000 chapters are about 2 million steps.',
      idea: [
        'The least strain falls with every day more, and it falls less and less. Drawn over the number of days it is a slope that gets flatter and flatter.',
        'Now let the number of days be free, but add a fee for each day. That lifts the right side of the curve, and a valley appears. A higher fee moves its lowest point to fewer days, a lower fee to more days. Finding the lowest point needs no rows: one walk with the queue of beginnings, which also counts the days.',
        'Halve over the fee. After each try take the fee off again for `days` days, not for the days that the try used. That is never more than the true answer, and for the right fee it is the answer. So return the largest of these values.',
      ],
      right: 'With any fee the lowest point is at most as high as the plan asked for, which has its own strain plus `days` fees. Without these fees the value is never above the answer. Since each day saves at most as much as the one before, there is a fee between the two savings next to `days`, and with it the valley has its lowest point there. If the try uses more days, only higher fees can give a larger value, and if it uses fewer, only lower ones. So the halving does not miss it, even when several numbers of days are equally low.',
      use: 'When exactly k pieces are asked for, k is large, and each further piece saves at most as much as the one before. Check that last point with a small table first.',
      views: { valley: { type: 'row', label: 'strain and fees, by number of days', bars: true }, tries: { type: 'grid', label: 'the tries, rest = lowest without these fees' }, book: BOOK },
      *steps({ minutes, days }) {
        const n = minutes.length, sums = sumsOf(minutes), total = sums[n], plain = tablesOf(sums, n).rows.map((row) => row[n])
        const valley = (fee, tone, at = { asked: days }) => ({ cells: ['', ...range(1, n + 1).map((d) => plain[d] + d * fee)], tone, at }), list = []
        const shown = (tone = {}) => ({ rows: list.slice(-6), top: ['fee', 'days', 'lowest', 'rest'], tone })
        yield { at: 'sums', say: n === 1 ? `One chapter with ${total} minutes. There is only one plan.` : `Without a fee the best strain falls with each day, from ${plain[1]} to ${plain[n]}, and less and less. ${days} days are asked for.`, vars: { n }, valley: valley(0, {}), tries: { rows: [['', '', '', '']], top: ['fee', 'days', 'lowest', 'rest'], tone: {} }, book: { cells: minutes, span: {}, tone: {} } }
        let low = 0, high = Math.floor((total * total) / Math.max(1, days - 1)) + 1, best = 0
        while (low <= high) {
          const fee = Math.floor((low + high) / 2), { strain, used, cuts } = walk(sums, fee), lows = range(1, n + 1).filter((d) => plain[d] + d * fee === strain)
          list.push([fee, used, strain, strain - fee * days])
          best = Math.max(best, strain - fee * days)
          const same = lows.filter((d) => d !== used)
          yield { at: ['keep', used === days ? 'hit' : used > days ? 'up' : 'down'], say: `Fee ${fee}: the valley is lowest at ${used === 1 ? '1 day' : `${used} days`}${same.length ? `, and just as low at ${spoken(same)}` : ''}. ${used === days ? 'That is the number asked for.' : used > days ? 'Too many, so the fee has to rise.' : 'Too few, so the fee has to fall.'}`, vars: { fee, best }, valley: valley(fee, { now: [used], ...(same.length && { pair: same }) }), tries: shown({ now: range(0, 4).map((c) => [Math.min(list.length, 6) - 1, c]) }), book: inDays(minutes, cuts) }
          if (used === days) break
          if (used > days) low = fee + 1
          else high = fee - 1
        }
        const row = list.slice(-6).findLastIndex((t) => t[3] === best), [fee] = list.findLast((t) => t[3] === best)
        yield { at: 'end', say: `Take the fees off again: ${best + fee * days} less ${days} · ${fee} is ${best}. No try gives more, so this is the least strain.`, vars: { best }, valley: valley(fee, { good: [days] }), tries: shown(row < 0 ? {} : { good: [[row, 3]] }), book: inDays(minutes, cutsOf(tablesOf(sums, days).from, days, n), { good: range(0, n) }) }
        return best
      },
      code: {
        python: `
def least_strain(minutes, days):
    n = len(minutes)
    sums = [0]
    for m in minutes:
        sums.append(sums[-1] + m)                  #@ sums
    strain, used = [0] * (n + 1), [0] * (n + 1)

    def walk(fee):
        starts, since, now = [0], [0], 0
        for end in range(1, n + 1):
            x = sums[end]
            while now + 1 < len(starts) and since[now + 1] <= x:
                now += 1
            start = starts[now]
            last = x - sums[start]
            strain[end] = strain[start] + last * last + fee
            used[end] = used[start] + 1
            height = strain[end] + x * x
            while True:
                z = sums[starts[-1]]
                first = -((strain[starts[-1]] + z * z - height) // (2 * (x - z)))
                if first > since[-1]:
                    break
                starts.pop()
                since.pop()
            starts.append(end)
            since.append(first)

    low, high, best = 0, sums[n] ** 2 // max(1, days - 1) + 1, 0
    while low <= high:
        fee = (low + high) // 2
        walk(fee)
        best = max(best, strain[n] - fee * days)   #@ keep
        if used[n] == days:
            break                                  #@ hit
        if used[n] > days:
            low = fee + 1                          #@ up
        else:
            high = fee - 1                         #@ down
    return best                                    #@ end
`,
        js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);              //@ sums
  const strain = new Float64Array(n + 1), used = new Int32Array(n + 1);
  const starts = new Int32Array(n + 1), since = new Float64Array(n + 1);

  function walk(fee) {
    let now = 0, size = 1;
    for (let end = 1; end <= n; end++) {
      const x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      const start = starts[now], last = x - sums[start];
      strain[end] = strain[start] + last * last + fee;
      used[end] = used[start] + 1;
      const height = strain[end] + x * x;
      let first;
      while (true) {
        const s = starts[size - 1], z = sums[s];
        first = Math.ceil((height - strain[s] - z * z) / (2 * (x - z)));
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
  }

  let low = 0, high = Math.floor(sums[n] ** 2 / Math.max(1, days - 1)) + 1, best = 0;
  while (low <= high) {
    const fee = Math.floor((low + high) / 2);
    walk(fee);
    best = Math.max(best, strain[n] - fee * days); //@ keep
    if (used[n] === days) break;                   //@ hit
    if (used[n] > days) low = fee + 1;             //@ up
    else high = fee - 1;                           //@ down
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static long[] sums, strain, since;
  static int[] used, starts;

  static long leastStrain(int[] minutes, int days) {
    int n = minutes.length;
    sums = new long[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + minutes[i]; //@ sums
    strain = new long[n + 1];
    since = new long[n + 1];
    used = new int[n + 1];
    starts = new int[n + 1];
    long low = 0, high = sums[n] * sums[n] / Math.max(1, days - 1) + 1, best = 0;
    while (low <= high) {
      long fee = (low + high) / 2;
      walk(n, fee);
      best = Math.max(best, strain[n] - fee * days);              //@ keep
      if (used[n] == days) break;                  //@ hit
      if (used[n] > days) low = fee + 1;           //@ up
      else high = fee - 1;                         //@ down
    }
    return best;                                   //@ end
  }

  static void walk(int n, long fee) {
    int now = 0, size = 1;
    for (int end = 1; end <= n; end++) {
      long x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      int start = starts[now];
      long last = x - sums[start];
      strain[end] = strain[start] + last * last + fee;
      used[end] = used[start] + 1;
      long height = strain[end] + x * x, first;
      while (true) {
        int s = starts[size - 1];
        long z = sums[s], twice = 2 * (x - z);
        first = (height - strain[s] - z * z + twice - 1) / twice;
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Plan {
  int n;
  vector<long long> sums, strain, since;
  vector<int> used, starts;

  void walk(long long fee) {
    int now = 0, size = 1;
    for (int end = 1; end <= n; end++) {
      long long x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      int start = starts[now];
      long long last = x - sums[start];
      strain[end] = strain[start] + last * last + fee;
      used[end] = used[start] + 1;
      long long height = strain[end] + x * x, first;
      while (true) {
        int s = starts[size - 1];
        long long z = sums[s], twice = 2 * (x - z);
        first = (height - strain[s] - z * z + twice - 1) / twice;
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
  }
};

long long leastStrain(vector<int>& minutes, int days) {
  int n = minutes.size();
  vector<long long> zeros(n + 1, 0);
  Plan plan{n, zeros, zeros, zeros, vector<int>(n + 1), vector<int>(n + 1)};
  for (int i = 0; i < n; i++) plan.sums[i + 1] = plan.sums[i] + minutes[i]; //@ sums
  long long total = plan.sums[n], best = 0;
  long long low = 0, high = total * total / max(1, days - 1) + 1;
  while (low <= high) {
    long long fee = (low + high) / 2;
    plan.walk(fee);
    best = max(best, plan.strain[n] - fee * days); //@ keep
    if (plan.used[n] == days) break;               //@ hit
    if (plan.used[n] > days) low = fee + 1;        //@ up
    else high = fee - 1;                           //@ down
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fills each day up to the average',
      js: `
function leastStrain(minutes, days) {
  const n = minutes.length, average = minutes.reduce((a, b) => a + b, 0) / days;
  let strain = 0, today = 0, left = days;
  for (let i = 0; i < n; i++) {
    if (today > 0 && left > 1 && (today + minutes[i] > average || n - i < left)) {
      strain += today * today;
      today = 0;
      left--;
    }
    today += minutes[i];
  }
  return strain + today * today;
}
`,
    },
    {
      name: 'Halves the longest day',
      js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);
  const plan = [[0, n]];
  while (plan.length < days) {
    let pick = -1, most = 0;
    for (let d = 0; d < plan.length; d++) {
      const long = sums[plan[d][1]] - sums[plan[d][0]];
      if (plan[d][1] - plan[d][0] > 1 && long > most) [pick, most] = [d, long];
    }
    const [a, b] = plan[pick], half = (sums[a] + sums[b]) / 2;
    let low = a + 1, high = b - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sums[mid] < half) low = mid + 1;
      else high = mid;
    }
    if (low - 1 > a && half - sums[low - 1] < sums[low] - half) low--;
    plan[pick] = [a, low];
    plan.push([low, b]);
  }
  return plan.reduce((all, [a, b]) => all + (sums[b] - sums[a]) ** 2, 0);
}
`,
    },
    {
      name: 'Takes the fee off for the days it used',
      js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);
  const strain = new Float64Array(n + 1), used = new Int32Array(n + 1);
  const starts = new Int32Array(n + 1), since = new Float64Array(n + 1);
  function walk(fee) {
    let now = 0, size = 1;
    for (let end = 1; end <= n; end++) {
      const x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      const start = starts[now], last = x - sums[start];
      strain[end] = strain[start] + last * last + fee;
      used[end] = used[start] + 1;
      const height = strain[end] + x * x;
      let first;
      while (true) {
        const s = starts[size - 1], z = sums[s];
        first = Math.ceil((height - strain[s] - z * z) / (2 * (x - z)));
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
  }
  let low = 0, high = sums[n] ** 2 + 1;
  while (low < high) {
    const fee = Math.floor((low + high) / 2);
    walk(fee);
    if (used[n] <= days) high = fee;
    else low = fee + 1;
  }
  walk(low);
  return strain[n] - low * used[n];
}
`,
    },
    {
      name: 'Stops at a fee that is too small',
      js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);
  const strain = new Float64Array(n + 1), used = new Int32Array(n + 1);
  const starts = new Int32Array(n + 1), since = new Float64Array(n + 1);
  function walk(fee) {
    let now = 0, size = 1;
    for (let end = 1; end <= n; end++) {
      const x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      const start = starts[now], last = x - sums[start];
      strain[end] = strain[start] + last * last + fee;
      used[end] = used[start] + 1;
      const height = strain[end] + x * x;
      let first;
      while (true) {
        const s = starts[size - 1], z = sums[s];
        first = Math.ceil((height - strain[s] - z * z) / (2 * (x - z)));
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
  }
  let low = 0, high = 2 * minutes.reduce((a, b) => Math.max(a, b), 0) ** 2, best = 0;
  while (low <= high) {
    const fee = Math.floor((low + high) / 2);
    walk(fee);
    best = Math.max(best, strain[n] - fee * days);
    if (used[n] > days) low = fee + 1;
    else high = fee - 1;
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the result in 32 bits',
      js: `
function leastStrain(minutes, days) {
  const n = minutes.length, sums = [0];
  for (const m of minutes) sums.push(sums.at(-1) + m);
  let strain = Float64Array.from(sums, (x) => x * x);
  if (days > 1000) return sums[n] | 0;
  const starts = new Int32Array(n + 1), since = new Float64Array(n + 1);
  for (let day = 2; day <= days; day++) {
    const longer = new Float64Array(n + 1);
    let now = 0, size = 1;
    starts[0] = day - 1;
    for (let end = day; end <= n; end++) {
      const x = sums[end];
      while (now + 1 < size && since[now + 1] <= x) now++;
      const last = x - sums[starts[now]];
      longer[end] = strain[starts[now]] + last * last;
      const height = strain[end] + x * x;
      let first;
      while (true) {
        const s = starts[size - 1], z = sums[s];
        first = Math.ceil((height - strain[s] - z * z) / (2 * (x - z)));
        if (first > since[size - 1]) break;
        size--;
      }
      starts[size] = end;
      since[size++] = first;
    }
    strain = longer;
  }
  return strain[n] | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the fee off for the wrong number of days', text: 'For one fee several numbers of days can be equally low, and the walk ends at one of them. Then the fee leads past `days` for good. Take it off `days` times all the same: every one of these plans lies on the same straight line.', wrong: 'Takes the fee off for the days it used', shows: { minutes: [2, 2, 2, 2, 2], days: 4 } },
    { title: 'A range of fees that ends too early', text: 'To get down to two days, the fee has to be as large as what the third day saves. That has to do with the whole book and not with the longest chapter. The square of all minutes, divided by `days` less 1, is always enough. Without dividing it is enough as well, but then a fee times the days no longer fits into 64 bits.', wrong: 'Stops at a fee that is too small', shows: { minutes: [3, 3, 3, 3, 3, 3], days: 2 } },
    { title: 'Aiming at the average', text: 'Days of about the same length are good, but a long chapter spoils the average. Closing each day just before it would be too long leaves too much for the last one.', wrong: 'Fills each day up to the average', shows: { minutes: [4, 4, 4, 1], days: 2 } },
  ],
  questions: [
    { q: 'Why does each day more save at most as much as the one before?', a: 'Take the best plans with two days more and with none more. Somewhere a day of the finer plan lies inside a day of the coarser one. Swap the two plans behind that point: both now have one day more than the coarser one, and the squares did not get larger, for the longest and the shortest day became two middle ones. So the plan in the middle costs at most the average of both.' },
    { q: 'Can the numbers in the queue get too large?', a: 'The heights are at most three times the square of all minutes, about 5,000,000,000,000,000. That fits into 64 bits, and in JavaScript it is still an exact number. Comparing two lines by multiplying them crosswise would need 128 bits. That is why the code divides and rounds up.' },
    { q: 'Why does the largest fee divide by the number of days less 1?', a: 'The savings get smaller from day to day. So the last of the first k - 1 savings is at most their average. Together they cannot save more than one day with everything costs, the square of all minutes, so the average is at most this square divided by k - 1. A larger fee is never needed. In Java and C++ it even does harm: with 28,000 days, 400,000,000,000,000 times the days is too large for 64 bits, and the value turns into nonsense.' },
    { q: 'Would it not be enough to look for a fee that gives exactly k?', a: 'No, such a fee need not exist. With five chapters of 2 minutes, 3, 4 and 5 days are all lowest for the fee 8, and a single walk only ever reports one of them. The value with the fees taken off is right anyway.' },
    { q: 'How would I get the days themselves?', a: 'Remember the beginning of the last day for each end and walk back. When several numbers of days are equally low, do one walk that prefers few days and one that prefers many. A plan with exactly k days can then be put together from the two.' },
  ],
  related: ['cut-into-k-pieces-with-the-fewest-equal-pairs', 'cheapest-jumps-with-a-squared-price', 'best-of-a-few-lines-at-x'],
}
