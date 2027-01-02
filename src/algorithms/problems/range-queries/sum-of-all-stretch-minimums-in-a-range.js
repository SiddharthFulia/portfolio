const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const low = (depths, a, b) => depths.slice(a, b + 1).reduce((x, y) => Math.min(x, y))
const between = (a, b) => (a === b ? `${a}` : `${a} to ${b}`)
const cross = (rows, cols) => rows.flatMap((a) => cols.filter((b) => b >= a).map((b) => [a, b]))

// The triangle of all trips: row a, column b holds the shallowest depth from section a to section b.
// `shown` says which trips are filled in, `ends` and `begins` are the sums below the columns and beside the rows.
function triangle(depths, shown, tone = {}, ends, begins) {
  const n = depths.length, all = range(0, n), names = all.map(String)
  const rows = all.map((a) => [...all.map((b) => (b >= a && shown(a, b) ? low(depths, a, b) : null)), ...(begins ? [begins[a] ?? null] : [])])
  if (ends) rows.push([...all.map((b) => ends[b] ?? null), ...(begins ? [null] : [])])
  return { rows, top: [...names, ...(begins ? ['sum'] : [])], left: [...names, ...(ends ? ['sum'] : [])], tone }
}
const DEPTHS = { type: 'row', bars: true, label: 'depth of each section, from section 0 on' }
const TRIPS = { type: 'grid', look: 'table', label: 'trip from row to column: its shallowest depth' }

// Known answers for a canal that gets deeper and deeper, or shallower and shallower: then one end of a trip decides.
function oneWay(depths, parts, deeper) {
  const plain = [0], times = [0]
  depths.forEach((d, i) => { plain.push(plain[i] + d); times.push(times[i] + d * i) })
  return parts.map(([a, b]) => { const s = plain[b + 1] - plain[a], w = times[b + 1] - times[a]; return deeper ? (b + 1) * s - w : w - (a - 1) * s })
}
const longParts = (n) => range(0, Math.min(n, 100000)).map((i) => [i % (n >> 1), n - 1 - (i * 7) % (n >> 1)])

export default {
  rank: 28021,
  title: 'Sum of all stretch minimums in a range',
  known: ['monotonic stack', 'prefix sums of prefix sums'],
  also: ['sum of subarray minimums range queries', 'sum of minimums of all subarrays in a subarray', 'subarray minimum sum offline queries'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'offline-methods'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['monotonic stack', 'prefix sums', 'offline queries', 'binary search', 'divide and conquer'],
  topics: ['stacks', 'segment-trees'],
  about: 'A barge carries only what the shallowest section on its way allows. Add that up over all trips inside a part of the canal, for many parts.',

  task: [
    'A canal consists of sections that lie one behind the other. `depths[i]` is the depth of section `i` in centimetres, and the sections count from 0. A trip goes from a section `a` to the same or a later section `b`, through all between them. The barge may lie only as deep in the water as the shallowest section of its trip.',
    'Each entry `[first, last]` of `parts` is a part of the canal. Take every trip that lies completely in this part, both ends included, and add up the depths of their shallowest sections. A trip through a single section counts as well.',
    'Return one sum for each part.',
  ],
  call: {
    name: 'loadTotals',
    takes: {
      depths: { type: 'int[]', label: 'Depth of each section', min: 1, max: 100000, least: 1, upTo: 200000, most: 7 },
      parts: { type: 'int[][]', label: 'Parts (first, last section)', min: 0, max: 199999, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'long[]',
    valid({ depths, parts }) {
      for (const part of parts) {
        if (part.length !== 2) return 'A part has two numbers, its first and its last section.'
        if (part[0] > part[1]) return 'The last section of a part comes before the first one.'
        if (part[1] >= depths.length) return `The sections go from 0 to ${depths.length - 1}.`
      }
      return undefined
    },
  },
  examples: [
    { in: { depths: [5, 3, 6, 2, 4, 4, 7], parts: [[1, 6], [4, 6], [0, 2]] }, out: [63, 27, 23], why: 'Sections 1 to 6 allow 21 trips. Twelve of them pass section 3 and give 2 each, which is 24. The three trips before it give 3, 6 and 3, the six behind it 27 together.' },
    { in: { depths: [8, 8, 8], parts: [[0, 2], [1, 2], [1, 1]] }, out: [48, 24, 8], why: 'Every trip gives 8, and there are 6, 3 and 1 of them. Equal depths do not make a trip count twice.' },
  ],
  limits: [
    { is: '1 to 200,000 sections and 1 to 100,000 parts', so: 'One walk through every part is up to 20 billion steps.' },
    { is: 'Depths from 1 to 100,000', so: 'The sum can reach 2,000,010,000,000,000, so it needs 64 bits.', met: ({ depths }) => depths.length === 200000 && depths.every((d) => d === 100000) },
  ],
  hints: [
    'Look for the shallowest section of a part. How many trips pass it, and what do all of them have in common?',
    'What is left are two smaller parts, one on each side. Going on like this would take too long. But sums over the whole canal can be prepared: for each section the sum of all trips that end there.',
    'Add those sums up behind the shallowest section m, up to `last`. They contain trips that began too early. What does such a trip give, compared with the one that began at the same section and ended at m?',
  ],
  asks: {
    views: { depths: DEPTHS, trips: TRIPS },
    *steps({ depths }) {
      const inside = (a, b) => a >= 1 && b <= 6, draw = (say, shown, tone = {}, cells = {}, span = { part: [1, 6] }) => ({ say, depths: { cells: depths, tone: cells, span }, trips: triangle(depths, shown, tone) })
      yield draw('Seven sections and their depths. Asked for is the part from section 1 to section 6.', () => false)
      yield draw('The trip from section 1 to section 3 passes 3, 6 and 2. The shallowest one decides, so it gives 2.', (a, b) => a === 1 && b === 3, { now: [[1, 3]] }, { pair: [1, 2], now: [3] })
      yield draw('Each cell is one trip, from its row to its column. In this part there are 21 of them, also those through one section.', inside, { good: cross(range(1, 7), range(1, 7)) })
      yield draw('Section 0 does not belong to the part. Trips from there do not count.', () => true, { good: cross(range(1, 7), range(1, 7)), bad: cross([0], range(0, 7)) }, { bad: [0] })
      yield draw('All 21 together give 63. That is the first number of the answer. The other two parts are added up in the same way.', inside, { good: cross(range(1, 7), range(1, 7)) })
    },
  },
  hidden: [
    { name: 'One section', in: { depths: [9], parts: [[0, 0]] }, breaks: 'Counting only trips from one section to another. Here the single section is the only trip there is.' },
    { name: 'Shallow water before the part', in: { depths: [1, 5, 5], parts: [[1, 2]] }, breaks: 'Taking the difference of two sums from the beginning of the canal. Trips that began in section 0 are still in there, and each adds a 1.', catches: ['Counts trips that began before the part'] },
    { name: 'The same depth on both sides', in: { depths: [4, 9, 4], parts: [[0, 2], [0, 1]] }, breaks: 'Counting for each section the trips in which none is shallower. The whole way then counts for both sections with 4.', catches: ['Counts trips with two shallowest sections twice'] },
    { name: 'Shallowest at the left end', in: { depths: [2, 6, 5, 9], parts: [[0, 3], [1, 3]] }, breaks: 'Stopping after the trips over the shallowest section. Everything behind it is missing then.', catches: ['Adds only the trips over the shallowest section'] },
    { name: 'Shallowest in the middle', in: { depths: [7, 3, 8], parts: [[0, 2]] }, breaks: 'Comparing only the first and the last section of a trip. From 7 to 8 the barge passes a 3.', catches: ['Looks only at the two ends of a trip', 'Goes on with the right side only'] },
    { name: 'Deeper and deeper', in: { depths: [1, 2, 3, 4, 5, 6], parts: [[0, 5], [2, 5], [3, 3]] }, breaks: 'Forgetting what lies on one side when the shallowest section stands at an end. Its own side is empty, the other one is not.', catches: ['Adds only the trips over the shallowest section', 'Counts trips that began before the part'] },
    { name: 'Three hundred deep sections', size: 300, make: (r, n) => ({ depths: Array(n).fill(100000), parts: [[0, n - 1], [n >> 1, n - 1]] }), want: ({ parts }) => parts.map(([a, b]) => ((b - a + 1) * (b - a + 2) / 2) * 100000), breaks: 'Adding up in 32 bits. 45,150 trips with 100,000 each make more than 4.5 billion.', catches: ['Adds up in 32 bits'] },
    { name: 'One shallow section in a deep canal', size: 400, make: (r, n) => ({ depths: range(0, n).map((i) => (i === n >> 1 ? 1 : 100000)), parts: [[0, n - 1], [0, n >> 1]] }), want: ({ depths, parts }) => parts.map(([a, b]) => { const m = depths.length >> 1, l = m - a, r = b - m; return (l + 1) * (r + 1) + ((l * (l + 1)) / 2 + (r * (r + 1)) / 2) * 100000 }), breaks: 'Being content with the trips over the shallowest section. They give almost nothing here, and the two sides give everything.', catches: ['Adds only the trips over the shallowest section', 'Goes on with the right side only', 'Adds up in 32 bits'] },
    { name: 'Five hundred, a little deeper each', size: 500, make: (r, n) => ({ depths: range(0, n).map((i) => 100000 - n + i + 1), parts: [[0, n - 1], [1, n - 1]] }), want: ({ depths, parts }) => oneWay(depths, parts, true), breaks: 'Sums in 32 bits, and trips that began one section too early. The second part leaves out the shallowest section of all.', catches: ['Adds up in 32 bits', 'Counts trips that began before the part'] },
    { name: 'Six hundred sections, by chance', size: 600, make: 'random', breaks: 'Any mistake that needs valleys inside of valleys to show, on both sides of the shallowest section.', catches: ['Counts trips that began before the part', 'Looks only at the two ends of a trip'] },
    { name: 'Largest size, equally deep everywhere', size: 200000, make: (r, n) => ({ depths: Array(n).fill(100000), parts: longParts(n) }), want: ({ parts }) => parts.map(([a, b]) => ((b - a + 1) * (b - a + 2) / 2) * 100000), breaks: 'Walking through each part. And sums with 16 digits, which do not fit into 32 bits.', catches: ['every-trip', 'one-walk-for-each-part'] },
    { name: 'Largest size, deeper and deeper', size: 200000, make: (r, n) => ({ depths: range(0, n).map((i) => 1 + (i >> 1)), parts: longParts(n) }), want: ({ depths, parts }) => oneWay(depths, parts, true), breaks: 'Looking for the shallowest section by going through the part. Here it is always the first one, and a stack holds all the others.', catches: ['every-trip', 'one-walk-for-each-part'] },
    { name: 'Largest size, shallower and shallower', size: 200000, make: (r, n) => ({ depths: range(0, n).map((i) => 1 + ((n - 1 - i) >> 1)), parts: longParts(n) }), want: ({ depths, parts }) => oneWay(depths, parts, false), breaks: 'Cutting at the shallowest section and then going on with both sides. That takes as many cuts as there are sections.', catches: ['every-trip', 'one-walk-for-each-part'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Whatever takes time for each section of a part. On average a part has about 67,000 of them.', catches: ['every-trip', 'one-walk-for-each-part'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 7)
    return { depths: r.ints(size, 1, n ? 100000 : 9), parts: r.list(n ? Math.min(n, 100000) : r.int(1, 4), () => [r.int(0, size - 1), r.int(0, size - 1)].sort((x, y) => x - y)) }
  },
  worst: (n) => ({ depths: range(0, n).map((i) => 1 + (i * 7919) % 99991), parts: range(0, Math.min(n, 100000)).map(() => [0, n - 1]) }),

  approaches: [
    {
      id: 'every-trip',
      name: 'Go through every trip of each part',
      time: 'O(n² · q)', space: 'O(1)',
      growth: false,
      cost: 'A part with n sections has n · (n + 1) / 2 trips, and each takes one comparison. For 200,000 sections that is 20 billion for a single one of the q parts.',
      idea: [
        'Begin a trip at each section of the part and let it grow to the last one. Carry the shallowest depth along.',
        'After every step add this depth to the sum, because the barge could leave the canal here.',
      ],
      right: 'A trip is fixed by its two ends. The outer loop takes every possible beginning and the inner one every end behind it, so each trip is met once. Carrying the smaller depth along gives the smallest of all passed sections.',
      use: 'To check the other two on canals with a few dozen sections.',
      views: { depths: DEPTHS, trips: TRIPS },
      *steps({ depths, parts }) {
        const totals = []
        for (const [first, last] of parts) {
          let total = 0
          const view = (until) => (a, b) => a >= first && a <= until && b <= last
          yield { at: 'part', say: `Sections ${between(first, last)}: the sum starts at 0. One row will be filled for each beginning.`, vars: { first, last, total }, depths: { cells: depths, span: { part: [first, last] } }, trips: triangle(depths, view(-1)) }
          for (let a = first; a <= last; a++) {
            const lows = range(a, last + 1).map((b) => low(depths, a, b))
            total += sum(lows)
            yield { at: ['start', 'grow'], say: `Trips from section ${a} on give ${lows.join(', ')}${lows.length > 1 ? `, together ${sum(lows)}` : ''}. The sum is ${total} now.`, vars: { first, last, a, total }, depths: { cells: depths, span: { part: [first, last] }, tone: { now: [a] } }, trips: triangle(depths, view(a), { now: cross([a], range(a, last + 1)), kept: cross(range(first, a), range(first, last + 1)) }) }
          }
          totals.push(total)
          yield { at: 'done', say: `All trips inside of ${between(first, last)} are in the sum: ${total}.`, vars: { first, last, total }, depths: { cells: depths, span: { part: [first, last] } }, trips: triangle(depths, view(last), { good: cross(range(first, last + 1), range(first, last + 1)) }) }
        }
        yield { at: 'end', say: `The sums are ${totals.join(', ')}.`, vars: {}, depths: { cells: depths }, trips: triangle(depths, () => false) }
        return totals
      },
      code: {
        python: `
def load_totals(depths, parts):
    totals = []
    for first, last in parts:
        total = 0                          #@ part
        for a in range(first, last + 1):
            low = depths[a]                #@ start
            for b in range(a, last + 1):   #@ grow
                low = min(low, depths[b])  #@ grow
                total += low               #@ grow
        totals.append(total)               #@ done
    return totals                          #@ end
`,
        js: `
function loadTotals(depths, parts) {
  const totals = [];
  for (const [first, last] of parts) {
    let total = 0;                         //@ part
    for (let a = first; a <= last; a++) {
      let low = depths[a];                 //@ start
      for (let b = a; b <= last; b++) {    //@ grow
        if (depths[b] < low) low = depths[b];  //@ grow
        total += low;                      //@ grow
      }
    }
    totals.push(total);                    //@ done
  }
  return totals;                           //@ end
}
`,
        java: `
class Solution {
  static long[] loadTotals(int[] depths, int[][] parts) {
    long[] totals = new long[parts.length];
    for (int k = 0; k < parts.length; k++) {
      int first = parts[k][0], last = parts[k][1];
      long total = 0;                        //@ part
      for (int a = first; a <= last; a++) {
        int low = depths[a];                 //@ start
        for (int b = a; b <= last; b++) {    //@ grow
          low = Math.min(low, depths[b]);    //@ grow
          total += low;                      //@ grow
        }
      }
      totals[k] = total;                     //@ done
    }
    return totals;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> loadTotals(const vector<int>& depths, const vector<vector<int>>& parts) {
  vector<long long> totals;
  for (const vector<int>& part : parts) {
    int first = part[0], last = part[1];
    long long total = 0;                     //@ part
    for (int a = first; a <= last; a++) {
      int low = depths[a];                   //@ start
      for (int b = a; b <= last; b++) {      //@ grow
        low = min(low, depths[b]);           //@ grow
        total += low;                        //@ grow
      }
    }
    totals.push_back(total);                 //@ done
  }
  return totals;                             //@ end
}
`,
      },
    },
    {
      id: 'one-walk-for-each-part',
      name: 'One walk for each part, with a stack',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'In one walk every section is pushed once and popped at most once. That is quick for one part, but 100,000 parts with 200,000 sections are 20 billion steps.',
      idea: [
        'Group the trips by where they end. Many of those that end at b give the same as they gave at an earlier section, and only the rest is new.',
        'Look back from b to the nearest section `before` that is shallower. A trip that begins behind it has b as its shallowest section. A trip that begins at `before` or earlier gives what it gave when it ended at `before`. That sum is known already.',
        'The nearest shallower section lies on top of a stack, once all sections that are not shallower than b have been taken off.',
      ],
      right: 'Behind `before` no section is shallower than b, so b decides there. And for a trip that passes `before`, everything between `before` and b is at least as deep as `before`, so its smallest depth does not change any more. Both groups together are all trips that end at b.',
      use: 'For one part, or the whole canal. One walk also gives the sums of all its beginnings at no extra cost.',
      views: { depths: DEPTHS, trips: TRIPS, stack: { type: 'stack', label: 'sections that can still decide' } },
      *steps({ depths, parts }) {
        const totals = []
        for (const [first, last] of parts) {
          let stack = [[first - 1, 0]], total = 0
          const ends = {}, view = (until) => (a, b) => a >= first && b <= until
          yield { at: 'part', say: `Sections ${between(first, last)}: begin with an empty stack. This time the table is filled column by column.`, vars: { first, last, total }, depths: { cells: depths, span: { part: [first, last] } }, trips: triangle(depths, view(-1), {}, ends), stack: { cells: [] } }
          for (let b = first; b <= last; b++) {
            while (stack.length > 1 && depths[stack.at(-1)[0]] >= depths[b]) stack.pop()
            const [before, same] = stack.at(-1), here = same + (b - before) * depths[b], fresh = b - before
            total += here
            ends[b] = here
            stack.push([b, here])
            yield {
              at: ['pop', 'here', 'push'],
              say: `Section ${b}: ${fresh === 1 ? 'one trip gives' : `${fresh} trips give`} ${depths[b]}${before >= first ? `. Those that pass section ${before} give ${same}, as they did there` : ''}. ${before >= first || fresh > 1 ? `Column ${b} makes ${here}` : 'That is the whole column'}, the sum ${total}.`,
              vars: { first, last, b, here, total }, depths: { cells: depths, span: { part: [first, last] }, tone: { now: [b], ...(before >= first ? { pair: [before] } : {}) } },
              trips: triangle(depths, view(b), { now: cross(range(before + 1, b + 1), [b]), ...(before >= first ? { pair: [...cross(range(first, before + 1), [before]), ...cross(range(first, before + 1), [b])] } : {}) }, ends), stack: { cells: stack.slice(1).map(([s]) => s), tone: { now: [stack.length - 2] } },
            }
          }
          totals.push(total)
          yield { at: 'done', say: `The columns are complete. Sections ${between(first, last)} give ${total}.`, vars: { first, last, total }, depths: { cells: depths, span: { part: [first, last] } }, trips: triangle(depths, view(last), { good: cross(range(first, last + 1), range(first, last + 1)) }, ends) }
        }
        yield { at: 'end', say: `Each part had a walk of its own. The sums: ${totals.join(', ')}.`, vars: {}, depths: { cells: depths }, trips: triangle(depths, () => false), stack: { cells: [] } }
        return totals
      },
      code: {
        python: `
def load_totals(depths, parts):
    totals = []
    for first, last in parts:
        stack, total = [(first - 1, 0)], 0                  #@ part
        for b in range(first, last + 1):
            while len(stack) > 1 and depths[stack[-1][0]] >= depths[b]:  #@ pop
                stack.pop()
            before, same = stack[-1]                        #@ here
            here = same + (b - before) * depths[b]          #@ here
            total += here                                   #@ here
            stack.append((b, here))                         #@ push
        totals.append(total)                                #@ done
    return totals                                           #@ end
`,
        js: `
function loadTotals(depths, parts) {
  const totals = [], stack = [], sums = [];
  for (const [first, last] of parts) {
    let top = 0, total = 0;                                           //@ part
    stack[0] = first - 1;                                             //@ part
    sums[0] = 0;                                                      //@ part
    for (let b = first; b <= last; b++) {
      while (top > 0 && depths[stack[top]] >= depths[b]) top--;       //@ pop
      const here = sums[top] + (b - stack[top]) * depths[b];          //@ here
      total += here;                                                  //@ here
      stack[++top] = b;                                               //@ push
      sums[top] = here;                                               //@ push
    }
    totals.push(total);                                               //@ done
  }
  return totals;                                                      //@ end
}
`,
        java: `
class Solution {
  static long[] loadTotals(int[] depths, int[][] parts) {
    long[] totals = new long[parts.length], sums = new long[depths.length + 1];
    int[] stack = new int[depths.length + 1];
    for (int k = 0; k < parts.length; k++) {
      int first = parts[k][0], last = parts[k][1], top = 0;           //@ part
      long total = 0;                                                 //@ part
      stack[0] = first - 1;                                           //@ part
      for (int b = first; b <= last; b++) {
        while (top > 0 && depths[stack[top]] >= depths[b]) top--;     //@ pop
        long here = sums[top] + (long) (b - stack[top]) * depths[b];  //@ here
        total += here;                                                //@ here
        stack[++top] = b;                                             //@ push
        sums[top] = here;                                             //@ push
      }
      totals[k] = total;                                              //@ done
    }
    return totals;                                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> loadTotals(const vector<int>& depths, const vector<vector<int>>& parts) {
  vector<long long> totals, sums(depths.size() + 1);
  vector<int> stack(depths.size() + 1);
  for (const vector<int>& part : parts) {
    int first = part[0], last = part[1], top = 0;                     //@ part
    long long total = 0;                                              //@ part
    stack[0] = first - 1;                                             //@ part
    for (int b = first; b <= last; b++) {
      while (top > 0 && depths[stack[top]] >= depths[b]) top--;       //@ pop
      long long here = sums[top] + (long long)(b - stack[top]) * depths[b];  //@ here
      total += here;                                                  //@ here
      stack[++top] = b;                                               //@ push
      sums[top] = here;                                               //@ push
    }
    totals.push_back(total);                                          //@ done
  }
  return totals;                                                      //@ end
}
`,
      },
    },
    {
      id: 'cut-at-the-shallowest',
      name: 'Cut at the shallowest, read the sides off',
      time: 'O((n + q) log n)', space: 'O(n + q)',
      growth: false,
      cost: 'Two walks prepare the sums in 2 · n steps. Each of the q parts then needs one binary search on the stack, 18 steps at most, and a handful of multiplications.',
      idea: [
        'Let m be the shallowest section of the part. Every trip that passes m gives its depth, and there are (m − first + 1) · (last − m + 1) of them. What remains lies completely on the right of m or completely on the left.',
        'For the right side prepare sums over the whole canal: `column[b]` is the sum of all trips that end at b, wherever they began, and `columns` is the running total of these. Columns m + 1 to last hold the wanted trips, and also some that began at m or before.',
        'But those are old friends. Behind m nothing in the part is shallower than m, so such a trip gives the same as it gave at m. In each column the surplus is exactly column m. Take it away last − m times.',
        'The left side is the mirror image, with sums over all trips that begin at a section. And if the parts are answered by their last section, the stack of the walk still shows where m is: the first entry that is not before `first`.',
      ],
      right: 'A trip inside the part passes m, or lies right of it, or left of it, so nothing is missed and nothing counts twice. For a trip from a ≤ m to b > m the smallest depth up to m is at most that of m, and the sections behind m are at least as deep as m. So they cannot change it, and its value is the one in column m. That holds for beginnings before the part too, where the depths may be anything. The stack holds the sections that are shallower than all behind them, so its first entry from `first` on is the shallowest of the part.',
      use: 'For many parts of a list that does not change. The idea works for the largest values as well, with all comparisons turned round.',
      views: { depths: DEPTHS, trips: { ...TRIPS, label: 'trip from row to column, and the prepared sums' } },
      *steps({ depths, parts }) {
        const n = depths.length, all = range(0, n), every = () => true, begins = all.map((a) => sum(range(a, n).map((b) => low(depths, a, b)))), full = all.map((b) => sum(range(0, b + 1).map((a) => low(depths, a, b))))
        const totals = Array(parts.length).fill(0), ends = {}
        let stack = []
        const draw = (at, say, vars, tone = {}, part, cells = {}) => ({ at, say, vars, depths: { cells: depths, span: part ? { part } : {}, tone: cells }, trips: triangle(depths, every, tone, ends, begins) })
        yield draw(['rows'], 'Only the sums beside the rows are worked out: all trips that begin at a section. The cells stand here just to look at.', {}, { now: all.map((a) => [a, n]) })
        for (let b = 0; b < n; b++) {
          while (stack.length && depths[stack.at(-1)] >= depths[b]) stack.pop()
          stack.push(b)
          ends[b] = full[b]
          const mine = [...parts.keys()].filter((k) => parts[k][1] === b)
          if (!mine.length) continue
          yield draw(['walk'], `Walk on to section ${b}. Below the columns stand the sums of all trips that end there. ${mine.length === 1 ? 'A part ends' : `${mine.length} parts end`} here.`, { b }, { now: range(0, b + 1).map((x) => [n, x]) })
          for (const k of mine) {
            const first = parts[k][0], m = stack.find((s) => s >= first), over = (m - first + 1) * (b - m + 1) * depths[m], count = (m - first + 1) * (b - m + 1), block = { good: cross(range(first, m + 1), range(m, b + 1)) }
            const c = range(m + 1, b + 1), r = range(first, m), right = sum(c.map((x) => full[x])) - c.length * full[m], left = sum(r.map((x) => begins[x])) - r.length * begins[m]
            yield draw(['cut'], `Sections ${between(first, b)}: section ${m} with depth ${depths[m]} is the shallowest. ${count === 1 ? 'The only trip over it gives' : `${count} trips pass it and give ${count} · ${depths[m]} =`} ${over}.`, { b, first, m, over }, block, [first, b], { now: [m] })
            if (c.length) yield draw(['right'], `Column${c.length > 1 ? 's' : ''} ${between(m + 1, b)} ${c.length > 1 ? 'have' : 'has'} ${sum(c.map((x) => full[x]))}. Red is column ${m} again${c.length > 1 ? ' each time' : ''}: take away ${c.length > 1 ? `${c.length} · ` : ''}${full[m]}. ${right} is left.`, { b, first, m, over, right }, { ...block, pair: [...cross(c, c), ...c.map((x) => [n, x])], bad: [...cross(range(0, m + 1), c).filter(([a]) => a < first), ...cross(range(0, m + 1), [m]).filter(([a]) => a < first), [n, m]] }, [first, b], { now: [m], pair: c })
            if (r.length) yield draw(['left'], `Row${r.length > 1 ? 's' : ''} ${between(first, m - 1)} ${r.length > 1 ? 'have' : 'has'} ${sum(r.map((x) => begins[x]))}. Trips that go on to section ${m} or further give as much as row ${m}: take away ${r.length > 1 ? `${r.length} · ` : ''}${begins[m]}. ${left} is left.`, { b, first, m, over, right, left }, { ...block, pair: [...cross(r, r), ...r.map((x) => [x, n])], bad: [...cross(r, range(b + 1, n)), [m, n]] }, [first, b], { now: [m], pair: r })
            totals[k] = over + right + left
            yield draw(['add'], `${[over, ...(c.length ? [right] : []), ...(r.length ? [left] : [])].join(' + ')}${c.length + r.length ? ` = ${totals[k]}` : ''} for sections ${between(first, b)}.`, { b, first, total: totals[k] }, { good: cross(range(first, b + 1), range(first, b + 1)) }, [first, b])
          }
        }
        yield draw(['end'], `In the order of the list: ${totals.join(', ')}.`, {})
        return totals
      },
      code: {
        python: `
from bisect import bisect_left


def load_totals(depths, parts):
    n = len(depths)
    row, rows, stack = [0] * (n + 1), [0] * (n + 1), [n]
    for a in range(n - 1, -1, -1):
        while stack[-1] < n and depths[stack[-1]] >= depths[a]:
            stack.pop()
        row[a] = (stack[-1] - a) * depths[a] + row[stack[-1]]   #@ rows
        rows[a] = rows[a + 1] + row[a]                          #@ rows
        stack.append(a)
    waiting = [[] for _ in depths]
    for k, (first, last) in enumerate(parts):
        waiting[last].append(k)
    # column[b + 1] belongs to section b, and column[0] stays 0
    column, columns, stack = [0] * (n + 1), [0] * (n + 1), [-1]
    totals = [0] * len(parts)
    for b in range(n):
        while stack[-1] >= 0 and depths[stack[-1]] >= depths[b]:
            stack.pop()
        before = stack[-1]
        column[b + 1] = (b - before) * depths[b] + column[before + 1]   #@ walk
        columns[b + 1] = columns[b] + column[b + 1]             #@ walk
        stack.append(b)
        for k in waiting[b]:
            first = parts[k][0]
            m = stack[bisect_left(stack, first)]                #@ cut
            over = (m - first + 1) * (b - m + 1) * depths[m]    #@ cut
            right = columns[b + 1] - columns[m + 1] - (b - m) * column[m + 1]   #@ right
            left = rows[first] - rows[m] - (m - first) * row[m]     #@ left
            totals[k] = over + right + left                     #@ add
    return totals                                               #@ end
`,
        js: `
function loadTotals(depths, parts) {
  const n = depths.length, zeros = () => new Array(n + 1).fill(0);
  const row = zeros(), rows = zeros(), column = zeros(), columns = zeros();
  let stack = [n];
  for (let a = n - 1; a >= 0; a--) {
    while (stack.length > 1 && depths[stack[stack.length - 1]] >= depths[a]) stack.pop();
    const next = stack[stack.length - 1];
    row[a] = (next - a) * depths[a] + row[next];                       //@ rows
    rows[a] = rows[a + 1] + row[a];                                    //@ rows
    stack.push(a);
  }
  const waiting = depths.map(() => []), totals = new Array(parts.length);
  parts.forEach(([, last], k) => waiting[last].push(k));
  // column[b + 1] belongs to section b, and column[0] stays 0
  stack = [-1];
  for (let b = 0; b < n; b++) {
    while (stack.length > 1 && depths[stack[stack.length - 1]] >= depths[b]) stack.pop();
    const before = stack[stack.length - 1];
    column[b + 1] = (b - before) * depths[b] + column[before + 1];     //@ walk
    columns[b + 1] = columns[b] + column[b + 1];                       //@ walk
    stack.push(b);
    for (const k of waiting[b]) {
      const first = parts[k][0];
      let lo = 0, hi = stack.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (stack[mid] < first) lo = mid + 1;
        else hi = mid;
      }
      const m = stack[lo];                                             //@ cut
      const over = (m - first + 1) * (b - m + 1) * depths[m];          //@ cut
      const right = columns[b + 1] - columns[m + 1] - (b - m) * column[m + 1];  //@ right
      const left = rows[first] - rows[m] - (m - first) * row[m];       //@ left
      totals[k] = over + right + left;                                 //@ add
    }
  }
  return totals;                                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] loadTotals(int[] depths, int[][] parts) {
    int n = depths.length, top = 0;
    long[] row = new long[n + 1], rows = new long[n + 1];
    long[] column = new long[n + 1], columns = new long[n + 1];
    long[] totals = new long[parts.length];
    int[] stack = new int[n + 1], newest = new int[n], older = new int[parts.length];
    stack[0] = n;
    for (int a = n - 1; a >= 0; a--) {
      while (top > 0 && depths[stack[top]] >= depths[a]) top--;
      int next = stack[top];
      row[a] = (long) (next - a) * depths[a] + row[next];                //@ rows
      rows[a] = rows[a + 1] + row[a];                                    //@ rows
      stack[++top] = a;
    }
    Arrays.fill(newest, -1);
    for (int k = 0; k < parts.length; k++) {
      older[k] = newest[parts[k][1]];
      newest[parts[k][1]] = k;
    }
    // column[b + 1] belongs to section b, and column[0] stays 0
    stack[0] = -1;
    top = 0;
    for (int b = 0; b < n; b++) {
      while (top > 0 && depths[stack[top]] >= depths[b]) top--;
      int before = stack[top];
      column[b + 1] = (long) (b - before) * depths[b] + column[before + 1];  //@ walk
      columns[b + 1] = columns[b] + column[b + 1];                       //@ walk
      stack[++top] = b;
      for (int k = newest[b]; k >= 0; k = older[k]) {
        int first = parts[k][0], at = Arrays.binarySearch(stack, 0, top + 1, first);
        int m = stack[at >= 0 ? at : -at - 1];                           //@ cut
        long over = (long) (m - first + 1) * (b - m + 1) * depths[m];    //@ cut
        long right = columns[b + 1] - columns[m + 1] - (b - m) * column[m + 1];  //@ right
        long left = rows[first] - rows[m] - (m - first) * row[m];        //@ left
        totals[k] = over + right + left;                                 //@ add
      }
    }
    return totals;                                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> loadTotals(const vector<int>& depths, const vector<vector<int>>& parts) {
  const int n = depths.size();
  vector<long long> row(n + 1), rows(n + 1), column(n + 1), columns(n + 1);
  vector<int> stack = {n};
  for (int a = n - 1; a >= 0; a--) {
    while (stack.size() > 1 && depths[stack.back()] >= depths[a]) stack.pop_back();
    int next = stack.back();
    row[a] = (long long)(next - a) * depths[a] + row[next];              //@ rows
    rows[a] = rows[a + 1] + row[a];                                      //@ rows
    stack.push_back(a);
  }
  vector<vector<int>> waiting(n);
  for (int k = 0; k < (int)parts.size(); k++) waiting[parts[k][1]].push_back(k);
  // column[b + 1] belongs to section b, and column[0] stays 0
  vector<long long> totals(parts.size());
  stack = {-1};
  for (int b = 0; b < n; b++) {
    while (stack.size() > 1 && depths[stack.back()] >= depths[b]) stack.pop_back();
    int before = stack.back();
    column[b + 1] = (long long)(b - before) * depths[b] + column[before + 1];  //@ walk
    columns[b + 1] = columns[b] + column[b + 1];                         //@ walk
    stack.push_back(b);
    for (int k : waiting[b]) {
      int first = parts[k][0];
      int m = *lower_bound(stack.begin(), stack.end(), first);           //@ cut
      long long over = (long long)(m - first + 1) * (b - m + 1) * depths[m];  //@ cut
      long long right = columns[b + 1] - columns[m + 1] - (b - m) * column[m + 1];  //@ right
      long long left = rows[first] - rows[m] - (m - first) * row[m];     //@ left
      totals[k] = over + right + left;                                   //@ add
    }
  }
  return totals;                                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts trips that began before the part',
      js: `
function loadTotals(depths, parts) {
  const columns = [0], sums = [], stack = [];
  depths.forEach((d, b) => {
    while (stack.length > 0 && depths[stack[stack.length - 1]] >= d) stack.pop();
    const before = stack.length > 0 ? stack[stack.length - 1] : -1;
    sums[b] = (b - before) * d + (before >= 0 ? sums[before] : 0);
    columns.push(columns[b] + sums[b]);
    stack.push(b);
  });
  return parts.map(([first, last]) => columns[last + 1] - columns[first]);
}
`,
    },
    {
      name: 'Counts trips with two shallowest sections twice',
      js: `
function loadTotals(depths, parts) {
  return parts.map(([first, last]) => {
    let total = 0;
    for (let i = first; i <= last; i++) {
      let a = i, b = i;
      while (a > first && depths[a - 1] >= depths[i]) a--;
      while (b < last && depths[b + 1] >= depths[i]) b++;
      total += (i - a + 1) * (b - i + 1) * depths[i];
    }
    return total;
  });
}
`,
    },
    {
      name: 'Adds only the trips over the shallowest section',
      js: `
function loadTotals(depths, parts) {
  return parts.map(([first, last]) => {
    let m = first;
    for (let i = first; i <= last; i++) if (depths[i] < depths[m]) m = i;
    return (m - first + 1) * (last - m + 1) * depths[m];
  });
}
`,
    },
    {
      name: 'Goes on with the right side only',
      js: `
function loadTotals(depths, parts) {
  return parts.map(([first, last]) => {
    let total = 0;
    while (first <= last) {
      let m = first;
      for (let i = first; i <= last; i++) if (depths[i] < depths[m]) m = i;
      total += (m - first + 1) * (last - m + 1) * depths[m];
      first = m + 1;
    }
    return total;
  });
}
`,
    },
    {
      name: 'Looks only at the two ends of a trip',
      js: `
function loadTotals(depths, parts) {
  return parts.map(([first, last]) => {
    let total = 0;
    for (let a = first; a <= last; a++) {
      for (let b = a; b <= last; b++) total += Math.min(depths[a], depths[b]);
    }
    return total;
  });
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function loadTotals(depths, parts) {
  return parts.map(([first, last]) => {
    let total = 0;
    for (let a = first; a <= last; a++) {
      let low = depths[a];
      for (let b = a; b <= last; b++) {
        low = Math.min(low, depths[b]);
        total = (total + low) | 0;
      }
    }
    return total;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting two sums from the beginning', text: 'For plain sums of a list the part before `first` is gone after one subtraction. Here the columns behind `first` still hold trips that began before it. They have to be taken out column by column, and that is what the cut at the shallowest section is for.', wrong: 'Counts trips that began before the part', shows: { depths: [2, 3], parts: [[1, 1]] } },
    { title: 'Counting a trip for two sections', text: 'If a trip passes two sections with the same smallest depth, only one of them may count it. Ask on one side for “shallower” and on the other for “not deeper”, or cut at one of them and be done with it.', wrong: 'Counts trips with two shallowest sections twice', shows: { depths: [6, 6], parts: [[0, 1]] } },
    { title: 'Stopping after the first cut', text: 'The trips over the shallowest section are often the smaller share of the sum. Both sides have trips of their own, and there the depths are larger.', wrong: 'Adds only the trips over the shallowest section', shows: { depths: [4, 1, 9], parts: [[0, 2]] } },
    { title: 'Judging a trip by its ends', text: 'A barge has to pass everything on its way. The shallowest place may lie anywhere in between.', wrong: 'Looks only at the two ends of a trip', shows: { depths: [5, 1, 5], parts: [[0, 2]] } },
  ],
  questions: [
    { q: 'Why does a total of totals appear here?', a: '`column[b]` is a sum already: all trips that end at b. A part needs several columns at once, so their running total is prepared as well. Each level of adding up saves one loop.' },
    { q: 'How does the stack know the shallowest section of a part?', a: 'After the walk has reached `last`, the stack holds only sections that are shallower than everything behind them, up to `last`. The first of them from `first` on has nothing shallower behind it in the part, and nothing shallower before it either, or that one would be on the stack too.' },
    { q: 'What if the parts are not known beforehand?', a: 'Then the stack of an earlier moment is gone. A sparse table finds the shallowest section of any part in two looks instead, and the prepared sums stay as they are.' },
    { q: 'Does it matter which of two equally shallow sections is taken?', a: 'No. Trips that pass both are counted in the block over the chosen one, and the rest lies on one side of it. The sum is the same.' },
  ],
  related: ['sum-of-all-stretch-minimums', 'smallest-value-in-a-fixed-range', 'largest-rectangle-under-a-skyline', 'different-values-in-a-range'],
}
