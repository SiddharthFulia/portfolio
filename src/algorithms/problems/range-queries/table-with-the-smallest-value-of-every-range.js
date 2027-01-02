const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const BARS = { type: 'row', bars: true, label: 'bars at each station' }
const TABLE = { type: 'grid', look: 'table', label: 'row: on at, column: off at' }
// The table as a square, with empty cells where a trip would end before it begins
const square = (rows, n) => range(0, n).map((i) => [...Array(i).fill(''), ...(rows[i] ?? []), ...Array(n - i - (rows[i]?.length ?? 0)).fill('')])
const draw = (bars, rows, at, say, { cells = {}, good = [], from = [], vars = {}, span } = {}) => ({
  at, say, vars,
  bars: { cells: bars, tone: cells, span: span ? { trip: span } : {} },
  table: { rows: square(rows, bars.length), top: range(0, bars.length), left: range(0, bars.length), tone: { good, pair: from } },
})

// Wrong answers: one rule for the cell of every trip, ends never before starts
const cell = (rule) => `
function weakestReception(bars) {
  const n = bars.length, table = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = i; j < n; j++) row.push(${rule});
    table.push(row);
  }
  return table;
}
`

export default {
  rank: 28007,
  title: 'Table with the smallest value of every range',
  known: ['all range minimums', 'range minimum table'],
  also: ['precompute minimum of every subarray', 'minimum for every start and end'],
  level: 'easy',
  sections: ['dp-grids'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['dynamic programming', 'counting'],
  topics: ['arrays'],
  about: 'How good is the phone reception on every possible train trip? Fill a table with the weakest station between every start and every end.',

  task: [
    'On a train line `bars[i]` says how many bars of reception a phone shows at station `i`, from 0 to 9. The stations are counted from 0, and the train goes in the direction of the numbers.',
    'Somebody gets on at station `i`, off at station `j` and talks on the phone all the way. The call is as good as the weakest station from `i` to `j`, with both of them included.',
    'Return a table with this number for every trip. Row `i` belongs to the start `i`. It has one entry for each end, beginning with `i` itself and going on to the last station. So row 0 has an entry for every station, and the last row has only one.',
  ],
  call: {
    name: 'weakestReception',
    takes: {
      bars: { type: 'int[]', label: 'Bars at each station', min: 0, max: 9, least: 1, upTo: 800, most: 6 },
    },
    gives: 'int[][]',
  },
  examples: [
    { in: { bars: [4, 6, 2, 5, 3] }, out: [[4, 4, 2, 2, 2], [6, 2, 2, 2], [2, 2, 2], [5, 3], [3]], why: 'From station 0 to 1 the weakest is 4, and from station 2 on it is 2. Row 3 starts behind this 2: station 3 alone has 5, and up to station 4 it is 3.' },
    { in: { bars: [1, 2, 3] }, out: [[1, 1, 1], [2, 2], [3]], why: 'The reception gets better on the way, so the start always is the weakest.' },
    { in: { bars: [7] }, out: [[7]], why: 'One station, one trip: on and off at the same place.' },
  ],
  limits: [
    { is: '1 to 800 stations', so: 'That makes up to 320,400 trips. Just writing them down is most of the work.' },
    { is: 'From 0 to 9 bars', so: '0 means no reception at all.' },
  ],
  hints: [
    'Do it by hand for one start. You know the weakest station from 0 to 4. What do you have to look at for the trip from 0 to 5?',
    'A trip that is one station longer has one new station. It can only make the number smaller.',
  ],
  asks: {
    views: { bars: BARS, table: TABLE },
    *steps({ bars }) {
      yield draw(bars, [], undefined, 'Five stations. The table has a row for each start and a column for each end.')
      yield draw(bars, [[4]], undefined, 'On at 0 and off at 0: only this station counts, 4 bars.', { cells: { good: [0] }, good: [[0, 0]], span: [0, 0] })
      yield draw(bars, [[4, 4, 2]], undefined, 'On at 0 and off at 2: station 2 is the weakest with 2 bars.', { cells: { good: [2] }, good: [[0, 2]], span: [0, 2] })
      yield draw(bars, [[4, 4, 2, 2, 2]], undefined, 'No longer trip from station 0 can be better than that.', { cells: { good: [2] }, good: [[0, 3], [0, 4]], span: [0, 4] })
      yield draw(bars, [[4, 4, 2, 2, 2], [6, 2, 2, 2], [2, 2, 2], [5, 3], [3]], undefined, 'A start behind station 2 avoids it. From 3 to 4 the weakest has 3 bars. Cells with the end before the start stay out.', { cells: { good: [4] }, good: [[3, 4]], span: [3, 4] })
    },
  },
  hidden: [
    { name: 'No reception at the start', in: { bars: [0, 9, 9] }, breaks: 'Taking 0 for “nothing found yet”. It is the weakest station of all.', catches: ['Takes 0 for not known yet'] },
    { name: 'No reception in the middle', in: { bars: [5, 0, 8, 3] }, breaks: 'Going on with the old number behind the 0. Row 0 is 5, 0, 0, 0.', catches: ['Takes 0 for not known yet', 'Looks only at the two last stations'] },
    { name: 'The best reception everywhere', in: { bars: [9, 9, 9, 9] }, breaks: 'A start value that is too small. With 8 or 0 as the first guess the nines never appear.', catches: ['Begins with 0 bars'] },
    { name: 'It gets worse all the way', in: { bars: [8, 6, 5, 1] }, breaks: 'Leaving out the last station of the trip. Here it always is the weakest.', catches: ['Leaves out the last station'] },
    { name: 'It gets better all the way', in: { bars: [1, 5, 6, 8] }, breaks: 'Keeping the number of the row above. Station 0 is the weakest, but not for those who get on later.', catches: ['Does not begin anew for each start', 'Leaves out the first station'] },
    { name: 'The weakest lies between the ends', in: { bars: [7, 2, 9, 9, 8] }, breaks: 'Comparing only the two ends of a trip, or the two last stations.', catches: ['Compares only start and end', 'Looks only at the two last stations'] },
    { name: 'Two stations', in: { bars: [3, 6] }, breaks: 'Rows of equal length. The second one has a single entry.', catches: ['Fills the whole square'] },
    { name: 'Three hundred stations, by chance', size: 300, make: 'random', breaks: 'A slip that needs a longer line to show. 45,150 entries have to be right.', catches: ['Looks only at the two last stations', 'Compares only start and end'] },
    { name: 'Largest size, by chance', size: 800, make: 'random', breaks: 'Nothing new, only the longest table that can be asked for.' },
    { name: 'Largest size, falling very slowly', size: 800, make: (r, n) => ({ bars: range(0, n).map((i) => 9 - Math.floor((i * 10) / n)) }), breaks: 'Skipping stations because nothing seems to change. The number falls nine times, every 80 stations.' },
  ],
  random: (r, n = 0) => ({ bars: r.ints(n || r.int(1, 6), 0, 9) }),
  worst: (n) => ({ bars: range(0, n).map((i) => (i * 7) % 10) }),

  approaches: [
    {
      id: 'each-trip-anew',
      name: 'Look at every trip anew',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are about n² / 2 trips with n / 3 stations on average. For 800 stations that is about 85 million looks. Besides the table nothing is stored.',
      idea: 'Take every start and every end that is not before it. Go through all stations from one to the other and keep the smallest number.',
      right: 'It is the task word for word. Each entry gets the smallest number of exactly those stations the train passes on this trip.',
      use: 'To check a quicker way. With 800 stations it still is in time. With ten times as many it would take a thousand times as long.',
      views: { bars: BARS, table: TABLE },
      *steps({ bars }) {
        const n = bars.length, rows = []
        for (let i = 0; i < n; i++) {
          rows.push([])
          for (let j = i; j < n; j++) {
            const low = Math.min(...bars.slice(i, j + 1))
            rows[i].push(low)
            if (i < 2) yield draw(bars, rows, ['begin', 'look', 'write'], i === j ? `On and off at station ${i}: ${low}.` : `From ${i} to ${j} look at ${j - i + 1} stations: ${bars.slice(i, j + 1).join(', ')}. The smallest is ${low}.`, { cells: { pair: range(i, j + 1).filter((k) => bars[k] !== low), good: range(i, j + 1).filter((k) => bars[k] === low) }, good: [[i, j]], span: [i, j], vars: { low } })
          }
          if (i >= 2) yield draw(bars, rows, ['begin', 'look', 'write'], `Start ${i} works the same way: ${i === n - 1 ? 'one trip only' : `${n - i} trips, each looked at from its beginning`}.`, { good: range(i, n).map((j) => [i, j]), span: [i, n - 1] })
        }
        yield draw(bars, rows, 'end', `The table has ${(n * (n + 1)) / 2} ${n === 1 ? 'entry' : 'entries'}, and it took ${(n * (n + 1) * (n + 2)) / 6} ${n === 1 ? 'look' : 'looks'} to fill it.`)
        return rows
      },
      code: {
        python: `
def weakest_reception(bars):
    table = []
    for i in range(len(bars)):
        row = []
        for j in range(i, len(bars)):               #@ begin
            low = min(bars[i:j + 1])                #@ look
            row.append(low)                         #@ write
        table.append(row)
    return table                                    #@ end
`,
        js: `
function weakestReception(bars) {
  const table = [];
  for (let i = 0; i < bars.length; i++) {
    const row = [];
    for (let j = i; j < bars.length; j++) {
      let low = bars[i];                            //@ begin
      for (let k = i; k <= j; k++) low = Math.min(low, bars[k]);  //@ look
      row.push(low);                                //@ write
    }
    table.push(row);
  }
  return table;                                     //@ end
}
`,
        java: `
class Solution {
  static int[][] weakestReception(int[] bars) {
    int n = bars.length;
    int[][] table = new int[n][];
    for (int i = 0; i < n; i++) {
      table[i] = new int[n - i];
      for (int j = i; j < n; j++) {
        int low = bars[i];                          //@ begin
        for (int k = i; k <= j; k++) low = Math.min(low, bars[k]);  //@ look
        table[i][j - i] = low;                      //@ write
      }
    }
    return table;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> weakestReception(vector<int>& bars) {
  int n = bars.size();
  vector<vector<int>> table(n);
  for (int i = 0; i < n; i++) {
    for (int j = i; j < n; j++) {
      int low = bars[i];                            //@ begin
      for (int k = i; k <= j; k++) low = min(low, bars[k]);  //@ look
      table[i].push_back(low);                      //@ write
    }
  }
  return table;                                     //@ end
}
`,
      },
    },
    {
      id: 'one-station-more',
      name: 'One station more, one comparison',
      time: 'O(n²)', space: 'O(1)',
      cost: 'One comparison for each of the n · (n + 1) / 2 trips. That is as good as it gets, for every trip needs an entry. Besides the table one number is stored.',
      idea: [
        'Stay with one start and let the trip grow. The weakest station up to `j` is either the weakest up to `j - 1` or station `j` itself.',
        'So carry one number along the row. For each new station take the smaller of both and write it down. The next start begins with its own station again.',
      ],
      right: 'The trip to `j` has the same stations as the trip to `j - 1` and one more. The smallest of them all is the smaller one of the old smallest and the new station.',
      use: 'Whenever a range grows by one place at a time. With a few thousand places the table is the limit: 200,000 places would need 20 billion entries, and that is why one looks for smaller tables and trees.',
      views: { bars: BARS, table: TABLE },
      *steps({ bars }) {
        const n = bars.length, rows = []
        for (let i = 0; i < n; i++) {
          let low = bars[i]
          rows.push([low])
          yield draw(bars, rows, ['begin', 'smaller', 'write'], `Start at station ${i}. The trip to itself has ${low}.`, { cells: { good: [i] }, good: [[i, i]], span: [i, i], vars: { low } })
          for (let j = i + 1; j < n; j++) {
            const old = low
            low = Math.min(low, bars[j])
            rows[i].push(low)
            if (i < 2) yield draw(bars, rows, ['smaller', 'write'], `Station ${j} is new, with ${bars[j]}. ${bars[j] < old ? `That is less than ${old}, so from here on it is ${low}.` : bars[j] === old ? `That is the same as before, so it stays ${low}.` : `The ${old} from before is smaller and stays.`}`, { cells: { now: [j] }, good: [[i, j]], from: [[i, j - 1]], span: [i, j], vars: { low } })
          }
          if (i >= 2 && i < n - 1) yield draw(bars, rows, ['smaller', 'write'], `On to the last station with one comparison each: ${rows[i].join(', ')}.`, { good: range(i + 1, n).map((j) => [i, j]), span: [i, n - 1], vars: { low } })
        }
        yield draw(bars, rows, 'end', `The table is full, with ${(n * (n + 1)) / 2} ${n === 1 ? 'entry' : 'entries'} and ${(n * (n - 1)) / 2} ${n === 2 ? 'comparison' : 'comparisons'}.`)
        return rows
      },
      code: {
        python: `
def weakest_reception(bars):
    table = []
    for i in range(len(bars)):
        low = bars[i]                               #@ begin
        row = []
        for j in range(i, len(bars)):
            low = min(low, bars[j])                 #@ smaller
            row.append(low)                         #@ write
        table.append(row)
    return table                                    #@ end
`,
        js: `
function weakestReception(bars) {
  const table = [];
  for (let i = 0; i < bars.length; i++) {
    let low = bars[i];                              //@ begin
    const row = [];
    for (let j = i; j < bars.length; j++) {
      low = Math.min(low, bars[j]);                 //@ smaller
      row.push(low);                                //@ write
    }
    table.push(row);
  }
  return table;                                     //@ end
}
`,
        java: `
class Solution {
  static int[][] weakestReception(int[] bars) {
    int n = bars.length;
    int[][] table = new int[n][];
    for (int i = 0; i < n; i++) {
      table[i] = new int[n - i];
      int low = bars[i];                            //@ begin
      for (int j = i; j < n; j++) {
        low = Math.min(low, bars[j]);               //@ smaller
        table[i][j - i] = low;                      //@ write
      }
    }
    return table;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> weakestReception(vector<int>& bars) {
  int n = bars.size();
  vector<vector<int>> table(n);
  for (int i = 0; i < n; i++) {
    int low = bars[i];                              //@ begin
    for (int j = i; j < n; j++) {
      low = min(low, bars[j]);                      //@ smaller
      table[i].push_back(low);                      //@ write
    }
  }
  return table;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Compares only start and end', js: cell('Math.min(bars[i], bars[j])') },
    { name: 'Looks only at the two last stations', js: cell('j > i ? Math.min(bars[j - 1], bars[j]) : bars[i]') },
    { name: 'Leaves out the last station', js: cell('Math.min(bars[i], ...bars.slice(i, j))') },
    { name: 'Leaves out the first station', js: cell('j > i ? Math.min(...bars.slice(i + 1, j + 1)) : bars[i]') },
    {
      name: 'Does not begin anew for each start',
      js: `
function weakestReception(bars) {
  let low = 9;
  return bars.map((_, i) => bars.slice(i).map((b) => (low = Math.min(low, b))));
}
`,
    },
    { name: 'Begins with 0 bars', js: cell('Math.min(0, ...bars.slice(i, j + 1))') },
    {
      name: 'Takes 0 for not known yet',
      js: `
function weakestReception(bars) {
  return bars.map((_, i) => {
    let low = 0;
    return bars.slice(i).map((b) => { if (!low || b < low) low = b; return low; });
  });
}
`,
    },
    { name: 'Fills the whole square', js: `
function weakestReception(bars) {
  return bars.map((_, i) => bars.map((_, j) => Math.min(...bars.slice(Math.min(i, j), Math.max(i, j) + 1))));
}
` },
  ],
  mistakes: [
    { title: 'The number of the row above', text: 'Each start is a new trip. If the smallest number so far is set only once at the top, station 0 spoils the trips of people who were never there.', wrong: 'Does not begin anew for each start', shows: { bars: [1, 4, 5] } },
    { title: 'Only the ends', text: 'The weakest station can lie anywhere on the way. Comparing start and end works for two stations and not for three.', wrong: 'Compares only start and end', shows: { bars: [6, 1, 7] } },
    { title: '0 as a sign for “nothing yet”', text: '0 is a real number of bars. Begin with the first station of the trip, then you need no sign.', wrong: 'Takes 0 for not known yet', shows: { bars: [0, 5] } },
    { title: 'Rows that are too long', text: 'Nobody gets off before getting on. Row `i` begins with the end `i`, so the entry for the end `j` is at place `j - i` of the row.', wrong: 'Fills the whole square', shows: { bars: [2, 3] } },
  ],
  questions: [
    { q: 'How do you read the answer for the trip from `i` to `j`?', a: 'It is `table[i][j - i]`, one look. That is the gain: after the work of filling, each question is free.' },
    { q: 'Why does nobody do this for a long list?', a: 'The table grows with the square of the length. 800 places need 320,400 entries, 100,000 places would need 5 billion. Keeping only ranges of length 1, 2, 4, 8 and so on is enough, because two of them cover any range.' },
    { q: 'Could the table also be filled from the last row upwards?', a: 'Yes. Row `i` is row `i + 1` with each entry compared with `bars[i]`, and `bars[i]` itself in front. It is the same number of comparisons.' },
    { q: 'For which other questions does the same trick work?', a: 'For all where one more place is one small step: largest value, sum, common divisor, and whether all values are equal. For the middle value it is not enough to know the old answer.' },
  ],
  related: ['smallest-value-in-a-fixed-range', 'smallest-values-of-ranges-that-double', 'sum-of-all-stretch-minimums-in-a-range', 'is-the-range-in-order'],
}
