const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const mirrored = (n, f) => { const t = nodesOf(n).map(() => Array(n).fill(0)); for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) t[a][b] = t[b][a] = f(a, b); return t }

export default {
  rank: 163,
  title: 'Widest spread and best centre',
  known: ['diameter of a graph', 'radius of a graph', 'eccentricity'],
  also: ['graph centre', '1-center problem', 'minimax location'],
  level: 'easy',
  tags: ['matrix', 'graph', 'shortest path'],
  topics: ['floyd-warshall', 'graphs', 'arrays'],
  about: 'A table holds the flying times between all villages. How far apart are two of them at most, and where should the helicopter stand?',

  task: [
    'A mountain rescue service gets a helicopter for `n` villages, numbered from 0 to `n - 1`. In `table[a][b]` stands how many minutes it flies from village `a` to village `b`. It takes as long in both directions, and from a village to itself it takes 0 minutes.',
    'Return two numbers, `[spread, base]`. `spread` is the longest flight between any two villages. `base` is the village where the helicopter should stand: the one from which even the farthest village is reached as quickly as possible. If several are equally good, take the one with the smallest number.',
  ],
  call: {
    name: 'spreadAndBase',
    takes: {
      table: { type: 'int[][]', label: 'Table of flying times', min: 0, max: 99, least: 1, upTo: 300, most: 7 },
    },
    gives: 'int[]',
    valid({ table }) {
      const n = table.length
      if (table.some((r) => r.length !== n)) return `The table has ${n} rows, so each row needs ${n} numbers.`
      for (let a = 0; a < n; a++) {
        if (table[a][a] !== 0) return `From village ${a} to itself it takes 0 minutes. Row ${a} says ${table[a][a]}.`
        for (let b = 0; b < a; b++) if (table[a][b] !== table[b][a]) return `${a} to ${b} takes ${table[a][b]} minutes, but ${b} to ${a} takes ${table[b][a]}. Both have to be the same.`
      }
    },
  },
  examples: [
    { in: { table: [[0, 2, 3, 9, 4], [2, 0, 2, 8, 5], [3, 2, 0, 7, 6], [9, 8, 7, 0, 5], [4, 5, 6, 5, 0]] }, out: [9, 4], why: 'The longest flight is the one between 0 and 3, 9 minutes. From village 4 no flight takes more than 6 minutes, from all others it is 7 or more.' },
    { in: { table: [[0, 7, 5], [7, 0, 5], [5, 5, 0]] }, out: [7, 2], why: 'From 2 both others are 5 minutes away. The base need not lie on the longest flight.' },
    { in: { table: [[0, 6], [6, 0]] }, out: [6, 0], why: 'Both villages are equally good, so take the one with the smaller number.' },
  ],
  limits: [
    { is: '1 to 300 villages', so: 'The table has up to 90,000 entries. You have to look at every flight, because each could be the longest one.' },
    { is: 'Flights of 0 to 99 minutes', so: 'You could even go through all possible times one after the other.' },
  ],
  hints: [
    'Put the helicopter into village 0. Which single number tells you how good this place is, and where in the table do you find it?',
    'Every village gets such a number. For one of the two answers you want the largest of them, for the other one the smallest.',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'minutes from the left to the village above' } },
    *steps({ table }) {
      const nodes = nodesOf(table.length), row = (a) => nodes.map((b) => [a, b])
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, table: { rows: table, top: nodes, left: nodes, tone } })
      yield draw('Row 1, column 3 holds an 8: from village 1 to village 3 the helicopter flies 8 minutes, and back as well.', { pair: [[1, 3], [3, 1]] })
      yield draw('The longest flight of all is between 0 and 3, 9 minutes. That is the spread.', { good: [[0, 3], [3, 0]] }, { spread: 9 })
      yield draw('Now the base. From 1 the flights take 2, 2, 8 and 5 minutes, 17 in total. No other village has a smaller sum.', { kept: row(1) }, { spread: 9 })
      yield draw('But the sum does not count. Somebody in village 3 would have to wait for 8 minutes.', { kept: row(1), bad: [[1, 3]] }, { spread: 9 })
      yield draw('From 4 the sum is 20, but nobody waits longer than 6 minutes. No other village can promise that, so 4 is the base.', { kept: row(4), good: [[4, 2]] }, { spread: 9, base: 4 })
      yield draw('Return both numbers in this order: [9, 4].', { good: [[0, 3], [3, 0], [4, 2]] }, { spread: 9, base: 4 })
    },
  },
  cases: [
    { name: 'One village', in: { table: [[0]] } },
    { name: 'All equally far apart', in: { table: [[0, 4, 4, 4], [4, 0, 4, 4], [4, 4, 0, 4], [4, 4, 4, 0]] } },
    { name: 'A line of villages', in: { table: [[0, 1, 2, 3, 4], [1, 0, 1, 2, 3], [2, 1, 0, 1, 2], [3, 2, 1, 0, 1], [4, 3, 2, 1, 0]] } },
    { name: 'Two good bases', in: { table: [[0, 9, 8, 9], [9, 0, 5, 5], [8, 5, 0, 6], [9, 5, 6, 0]] } },
    { name: 'A good base early and late', in: { table: [[0, 3, 5, 5], [3, 0, 9, 4], [5, 9, 0, 5], [5, 4, 5, 0]] } },
    { name: 'Many close together, one far away', in: { table: [[0, 1, 1, 1, 30], [1, 0, 1, 1, 30], [1, 1, 0, 1, 30], [1, 1, 1, 0, 29], [30, 30, 30, 29, 0]] } },
    { name: 'The longest flight of all', in: { table: [[0, 99], [99, 0]] } },
  ],
  large: [300],
  random: (r, n = r.int(1, 6)) => ({ table: n > 7 ? mirrored(n, () => r.int(1, 99)) : mirrored(n, () => r.int(1, 12)) }),
  worst: (n) => ({ table: mirrored(n, (a, b) => 1 + Math.floor((98 * (b - a)) / n)) }),

  approaches: [
    {
      id: 'let-the-time-run',
      name: 'Let the time run, minute by minute',
      time: 'O(D · n²)', space: 'O(1)',
      growth: false,
      cost: 'D is the longest flight. For each minute up to D, all n² entries of the table are compared with it.',
      idea: [
        'Imagine that a helicopter takes off from every village at the same time. After 0 minutes each one has only reached its own village. After each minute look at the whole table again: which entries are within the time now?',
        'The first village whose helicopter could have been everywhere is the base. The minute in which this is true for all villages is the spread.',
      ],
      right: 'A row is complete at exactly the minute of its largest entry. The base has the row whose largest entry is the smallest, so its row is complete first. The spread is the largest entry of all, and its row is complete last. Going up by single minutes, no such moment can be missed.',
      use: 'To see what the two numbers mean. For real work it does the same comparisons over and over, and it only suits small whole numbers.',
      views: { table: { type: 'grid', label: 'green: within the time' } },
      *steps({ table }) {
        const n = table.length, nodes = nodesOf(n)
        let base = -1
        for (let time = 0; ; time++) {
          const good = [], full = nodes.filter((a) => table[a].every((x) => x <= time))
          for (const a of nodes) for (const b of nodes) if (table[a][b] <= time) good.push([a, b])
          const first = base < 0 && full.length > 0
          if (first) base = full[0]
          const vars = base < 0 ? { time } : { time, base }
          const draw = (at, say, tone) => ({ at, say, vars, table: { rows: table, top: nodes, left: nodes, tone } })
          const fresh = good.filter(([a, b]) => a < b && table[a][b] === time)
          if (full.length === n) { yield draw(first ? ['look', 'base', 'all'] : ['look', 'all'], `${time} minutes: all rows are complete${first ? ` at the same moment, the first of them is row ${base}` : ''}. The spread is ${time}, and the answer is [${time}, ${base}].`, { good }); return [time, base] }
          if (first) yield draw(['look', 'base'], `${time} minutes: ${full.length > 1 ? `rows ${list(full)} are the first complete ones. The smallest number is` : 'the first row is complete. The base is'} ${base}.`, { good, now: nodes.map((b) => [base, b]) })
          else if (time < 1) yield draw('look', '0 minutes: every helicopter has only reached its own village.', { good })
          else if (fresh.length) yield draw('look', `${time} ${time === 1 ? 'minute' : 'minutes'}: now also ${list(fresh.slice(0, 3).map(([a, b]) => `${a}-${b}`))}${fresh.length > 3 ? ' and more' : ''}. ${base < 0 ? 'No row is complete yet.' : 'Some rows still have gaps.'}`, { good })
        }
      },
      code: {
        python: `
def spread_and_base(table):
    n = len(table)
    base = -1
    time = 0
    while True:
        full = 0
        for a in range(n):                       #@ look
            if all(x <= time for x in table[a]): #@ look
                full += 1
                if base < 0:                     #@ base
                    base = a                     #@ base
        if full == n:                            #@ all
            return [time, base]                  #@ all
        time += 1
`,
        js: `
function spreadAndBase(table) {
  let base = -1;
  for (let time = 0; ; time++) {
    let full = 0;
    table.forEach((row, a) => {                  //@ look
      if (row.every((x) => x <= time)) {         //@ look
        full++;
        if (base < 0) base = a;                  //@ base
      }
    });
    if (full === table.length) return [time, base];   //@ all
  }
}
`,
        java: `
class Solution {
  static int[] spreadAndBase(int[][] table) {
    int n = table.length, base = -1;
    for (int time = 0; ; time++) {
      int full = 0;
      for (int a = 0; a < n; a++) {              //@ look
        boolean complete = true;
        for (int x : table[a]) if (x > time) complete = false;   //@ look
        if (complete) {
          full++;
          if (base < 0) base = a;                //@ base
        }
      }
      if (full == n) return new int[] {time, base};   //@ all
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> spreadAndBase(const vector<vector<int>>& table) {
  int n = table.size(), base = -1;
  for (int time = 0; ; time++) {
    int full = 0;
    for (int a = 0; a < n; a++) {                //@ look
      bool complete = true;
      for (int x : table[a]) if (x > time) complete = false;   //@ look
      if (complete) {
        full++;
        if (base < 0) base = a;                  //@ base
      }
    }
    if (full == n) return {time, base};          //@ all
  }
}
`,
      },
    },
    {
      id: 'farthest-of-each-row',
      name: 'Read the farthest village off each row',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n² entries is looked at once. Besides the table there are only three numbers to remember.',
      idea: [
        'The largest number of a row says how long the farthest village has to wait if the helicopter stands there. So go through the rows and find this number for each.',
        'The largest of these numbers is the spread. The smallest one belongs to the base. Both can be kept while you go along, so nothing has to be stored for each village.',
      ],
      right: 'A flight between two villages stands in the rows of both. The longest flight of all is therefore the largest number of some row, and the largest of these is the spread. The base is defined by the largest number of its row. Changing it only for a truly smaller number keeps the first of several good villages.',
      use: 'Whenever the table of distances is there already. If you only have the roads, the table has to be worked out first, and that takes much longer than reading it.',
      views: { table: { type: 'grid', label: 'orange: this row, green: its largest number' }, far: { type: 'row', label: 'largest number of each row' } },
      *steps({ table }) {
        const nodes = nodesOf(table.length), far = nodes.map(() => '')
        let spread = 0, base = 0, best = Infinity
        const draw = (at, say, a, spot, tone = {}) => ({
          at, say, vars: best === Infinity ? {} : { spread, base, best },
          table: { rows: table, top: nodes, left: nodes, tone: a === undefined ? {} : { now: nodes.map((b) => [a, b]), good: [[a, spot]] } },
          far: { cells: far, tone },
        })
        for (const a of nodes) {
          const farthest = table[a].reduce((x, y) => (y > x ? y : x), 0), spot = table[a].indexOf(farthest), wide = farthest > spread, good = farthest < best
          const before = [spread, base, best]
          far[a] = farthest
          if (wide) spread = farthest
          if (good) { best = farthest; base = a }
          const told = a === 0 ? 'It is the first one, so it counts for both.' : wide ? `More than ${before[0]}: the spread is ${farthest} now.` : good ? `Less than ${before[2]}: the base is ${a} now.` : `Not more than ${spread} and not less than ${best}, so nothing changes.`
          yield draw(['row', ...(wide ? ['spread'] : []), ...(good ? ['base'] : [])], `From ${a} the farthest village is ${spot}, ${farthest} ${farthest === 1 ? 'minute' : 'minutes'} away. ${told}`, a, spot, { now: [a] })
        }
        yield draw('end', `The largest number is ${spread}, the smallest is ${best} in row ${base}. The answer is [${spread}, ${base}].`, undefined, undefined, { good: [base] })
        return [spread, base]
      },
      code: {
        python: `
def spread_and_base(table):
    spread = 0
    base, best = 0, float("inf")
    for a, row in enumerate(table):
        farthest = max(row)                      #@ row
        if farthest > spread:                    #@ spread
            spread = farthest                    #@ spread
        if farthest < best:                      #@ base
            best = farthest                      #@ base
            base = a                             #@ base
    return [spread, base]                        #@ end
`,
        js: `
function spreadAndBase(table) {
  let spread = 0, base = 0, best = Infinity;
  table.forEach((row, a) => {
    let farthest = 0;
    for (const x of row) {                       //@ row
      if (x > farthest) farthest = x;            //@ row
    }
    if (farthest > spread) spread = farthest;    //@ spread
    if (farthest < best) {                       //@ base
      best = farthest;                           //@ base
      base = a;                                  //@ base
    }
  });
  return [spread, base];                         //@ end
}
`,
        java: `
class Solution {
  static int[] spreadAndBase(int[][] table) {
    int spread = 0, base = 0, best = Integer.MAX_VALUE;
    for (int a = 0; a < table.length; a++) {
      int farthest = 0;
      for (int x : table[a]) if (x > farthest) farthest = x;   //@ row
      if (farthest > spread) spread = farthest;  //@ spread
      if (farthest < best) {                     //@ base
        best = farthest;                         //@ base
        base = a;                                //@ base
      }
    }
    return new int[] {spread, base};             //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<int> spreadAndBase(const vector<vector<int>>& table) {
  int spread = 0, base = 0, best = INT_MAX;
  for (int a = 0; a < (int)table.size(); a++) {
    int farthest = 0;
    for (int x : table[a]) if (x > farthest) farthest = x;   //@ row
    if (farthest > spread) spread = farthest;    //@ spread
    if (farthest < best) {                       //@ base
      best = farthest;                           //@ base
      base = a;                                  //@ base
    }
  }
  return {spread, base};                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the village with the smallest sum of flights',
      js: `
function spreadAndBase(table) {
  const sum = table.map((row) => row.reduce((s, x) => s + x, 0));
  return [Math.max(...table.map((row) => Math.max(...row))), sum.indexOf(Math.min(...sum))];
}
`,
    },
    {
      name: 'Returns the time from the base in place of the spread',
      js: `
function spreadAndBase(table) {
  const far = table.map((row) => Math.max(...row)), best = Math.min(...far);
  return [best, far.indexOf(best)];
}
`,
    },
    {
      name: 'Takes the last one of several good villages',
      js: `
function spreadAndBase(table) {
  const far = table.map((row) => Math.max(...row));
  return [Math.max(...far), far.lastIndexOf(Math.min(...far))];
}
`,
    },
    {
      name: 'Looks for the base only at the ends of the longest flight',
      js: `
function spreadAndBase(table) {
  const far = table.map((row) => Math.max(...row)), spread = Math.max(...far);
  return [spread, far.indexOf(spread)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the smallest sum', text: 'The sum is small where many villages lie close together, and one far away hardly shows in it. But here the worst flight decides. So compare the largest numbers of the rows, not their sums.', wrong: 'Takes the village with the smallest sum of flights', shows: { table: [[0, 1, 1, 9], [1, 0, 3, 8], [1, 3, 0, 9], [9, 8, 9, 0]] } },
    { title: 'Mixing up the two numbers', text: 'The spread is the largest number of the whole table. How long the farthest village waits for a helicopter from the base is another number, and it is not asked for.', wrong: 'Returns the time from the base in place of the spread', shows: { table: [[0, 7, 5], [7, 0, 5], [5, 5, 0]] } },
    { title: 'Changing the base for an equal one', text: 'With `<=` instead of `<` the last good village wins. The task asks for the one with the smallest number.', wrong: 'Takes the last one of several good villages', shows: { table: [[0, 6], [6, 0]] } },
  ],
  questions: [
    { q: 'What are the diameter and the radius of a graph?', a: 'For each point take the distance to the one farthest away. The largest of these numbers is the diameter, the smallest one the radius. The points that have the smallest number form the centre.' },
    { q: 'Is the diameter always twice the radius?', a: 'No, it is at most twice as large, provided that no detour is shorter than the direct entry. It can also be equal to the radius, for example when all points are equally far from each other.' },
    { q: 'Would half of the table be enough?', a: 'Yes, because it is the same in both directions. Then each entry has to be counted for both of its villages, so you need a list with the largest number for each. That saves half of the reading and costs a little memory.' },
    { q: 'When is the smallest sum the right thing to look for?', a: 'When all flights together should be short, for example for a warehouse that supplies every village once a day. For rescue services the longest wait matters more.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'towns-within-a-distance'],
}
