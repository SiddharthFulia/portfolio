const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const inRow = (r, a, b) => range(a, b).map((c) => [r, c])
const weeks = (n) => (n === 0 ? 'no week' : n === 1 ? '1 week' : `${n} weeks`)
const named = (temps) => ({ rows: temps.map((row) => row.map(text)), left: temps.map((_, r) => r), top: temps[0].map((_, c) => c) })
const falling = (list) => [...list].sort((a, b) => b - a)

export default {
  rank: 8003,
  title: 'Count the negative numbers of a sorted grid',
  known: ['staircase search'],
  also: ['count negatives in a sorted matrix', 'count negative numbers in a matrix'],
  level: 'easy',
  sections: ['matrices', 'two-pointers'],
  parts: { 'binary-search': 'sorted-matrix', matrices: 'matrix-traversal' },
  tags: ['binary search', 'two pointers', 'matrix'],
  topics: ['searching', 'arrays'],
  about: 'In a grid the numbers never rise to the right or downwards. Count the ones below zero without reading every cell.',

  task: [
    'Thermometers stand along a mountain path, number 0 in the valley and the last one at the top. They are read once a week from autumn into winter. `temps[r][c]` is the temperature at thermometer `r` in week `c`.',
    'This year it never got warmer from one week to the next, and never warmer from one thermometer to the next higher one. So the numbers never rise to the right, and never rise downwards.',
    'Return how many of the readings are below 0. A reading of exactly 0 does not count.',
  ],
  call: {
    name: 'countFrost',
    takes: { temps: { type: 'int[][]', label: 'Temperatures', min: -100, max: 100, least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
    valid({ temps }) {
      const cols = temps[0].length
      if (!cols || temps.some((row) => row.length !== cols)) return 'Temperatures: all rows need the same number of weeks, at least one.'
      if (cols > 1000) return 'Temperatures: at most 1,000 weeks.'
      if (temps.some((row, r) => row.some((x, c) => (c && row[c - 1] < x) || (r && temps[r - 1][c] < x)))) return 'Temperatures: no number may be higher than the one to its left or the one above it.'
    },
  },
  examples: [
    { in: { temps: [[7, 4, 4, 1, 0, 0], [4, 3, 0, 0, -1, -1], [2, -1, -1, -2, -3, -6]] }, out: 7, why: 'The rows have 0, 2 and 5 readings below 0. The four zeros do not count.' },
    { in: { temps: [[5], [2], [0], [0]] }, out: 0, why: 'Four thermometers and only one week. The two highest show exactly 0, and that is not below 0.' },
    { in: { temps: [[-1, -1, -6]] }, out: 3, why: 'A single thermometer, and it shows frost in all three weeks.' },
  ],
  limits: [
    { is: '1 to 1,000 thermometers and 1 to 1,000 weeks', so: 'That makes a million readings. Going along the border between frost and no frost takes 2,000 looks at most.' },
    { is: 'Temperatures from -100 to 100', so: 'Zeros can stand between the two sides, and they belong to the warm one.' },
  ],
  hints: [
    'In one row the readings below 0 all stand together at the right end. So how many looks does one row need?',
    'You know where the frost begins at one thermometer. Can it begin in a later week at the next higher one?',
    'Keep one number, the count of weeks without frost, and go up the path row by row. This number never grows again.',
  ],
  asks: {
    views: { temps: { type: 'grid', label: 'a row per thermometer, a column per week' } },
    *steps({ temps }) {
      const draw = (say, tone = {}) => ({ say, temps: { ...named(temps), tone } })
      yield draw('Three thermometers, read in six weeks. The top row is the one in the valley.')
      yield draw('From left to right it only gets colder or stays the same. From top to bottom too.', { pair: [...inRow(1, 0, 6), [0, 2], [2, 2]] })
      yield draw('These four readings are exactly 0. They are not below 0 and do not count.', { bad: [[0, 4], [0, 5], [1, 2], [1, 3]] })
      yield draw('These are below 0: two in the second row and five in the third. The first row has none.', { good: [...inRow(1, 4, 6), ...inRow(2, 1, 6)] })
      yield draw('Together that is 7. Only the number is asked for.', { good: [...inRow(1, 4, 6), ...inRow(2, 1, 6)] })
    },
  },
  hidden: [
    { name: 'One reading of 0', in: { temps: [[0]] }, breaks: 'Taking 0 for frost, or a search in the row that always ends at some reading, also when none is below 0.', catches: ['Counts 0 as frost', 'Finds frost in every row'] },
    { name: 'One reading of -1', in: { temps: [[-1]] }, breaks: 'A border that cannot move in front of the first week. Here not a single week is without frost.' },
    { name: 'Frost only at the top', in: { temps: [[5, 4], [3, 1], [-1, -2]] }, breaks: 'Ending at the first row without frost. That is right from the top down, but from the valley the cold rows come last.', catches: ['Ends at the first row without frost'] },
    { name: 'Nothing but zeros', in: { temps: [[0, 0, 0], [0, 0, 0]] }, breaks: 'Comparing with <= 0. Six readings are exactly 0, and none of them counts.', catches: ['Counts 0 as frost'] },
    { name: 'A week earlier in each row', in: { temps: [[3, 2, 1, -1], [2, 1, -1, -1], [1, -1, -2, -3]] }, breaks: 'A border that only moves to the right. It has to go one week to the left in every row.', catches: ['Moves the border the wrong way', 'Takes the grid for one sorted list'] },
    { name: 'One week only', in: { temps: [[8], [2], [-3], [-3]] }, breaks: 'Mixing up rows and columns. There are four thermometers and one week.', catches: ['Ends at the first row without frost'] },
    { name: 'Warmest and coldest', in: { temps: [[100, 100, -100], [100, 0, -100]] }, breaks: 'Guessing from the numbers how wide the frost is. Both rows have a single reading below 0.', catches: ['Counts 0 as frost'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Reading the rows one behind the other as if they were one sorted list. Each row ends colder than the next one begins.', catches: ['Takes the grid for one sorted list', 'Moves the border the wrong way'] },
    { name: 'Largest size, frost everywhere', size: 1000, make: (r, n) => { const own = falling(r.ints(n, -60, -1)); return { temps: range(0, n).map((i) => own.map((x) => x - Math.floor(i / 25))) } }, want: ({ temps }) => temps.length * temps[0].length, breaks: 'A border that stops at the first week instead of going in front of it. All million readings are below 0.' },
    { name: 'Largest size, a border like a staircase', size: 1000, make: 'worst', want: ({ temps }) => (temps.length * (temps.length + 1)) / 2, breaks: 'Keeping the border of the first row for all others. It moves by one week in each of the 1,000 rows.', catches: ['Moves the border the wrong way', 'Takes the grid for one sorted list'] },
  ],
  random(r, n) {
    if (n > 8) { const row = falling(r.ints(n, -50, 50)), own = falling(r.ints(n, -50, 50)); return { temps: own.map((x) => row.map((y) => x + y)) } }
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 6), temps = [], begin = r.int(-1, 9)
    for (let y = 0; y < rows; y++) { temps.push([]); for (let x = 0; x < cols; x++) temps[y].push(Math.min(temps[y - 1]?.[x] ?? begin, temps[y][x - 1] ?? begin) - r.int(0, 2)) }
    return { temps }
  },
  // The frost begins one week earlier in every row
  worst: (n) => ({ temps: range(0, n).map((r) => range(0, n).map((c) => (c < n - 1 - r ? 1 : -1))) }),

  approaches: [
    {
      id: 'every-reading',
      name: 'Look at every reading',
      time: 'O(r · c)', space: 'O(1)',
      growth: false,
      cost: 'r is the number of rows and c the number of weeks. Each reading is compared once, a million of them in the largest grid.',
      idea: ['Go through the grid row by row and count what is below 0. The order of the numbers is not used at all.'],
      right: 'Every reading is looked at exactly once, and it is counted exactly when it is below 0. So nothing is missing and nothing is counted twice, whatever the grid looks like.',
      use: 'For small grids, and whenever nobody can promise the order of the numbers.',
      views: { temps: { type: 'grid', label: 'temps' } },
      *steps({ temps }) {
        const cols = temps[0].length
        let count = 0
        yield { at: 'begin', say: 'Nothing is counted yet. Begin with the thermometer in the valley.', vars: { count }, temps: named(temps) }
        for (const [r, row] of temps.entries()) {
          const cold = row.filter((x) => x < 0).length, done = range(0, r).flatMap((y) => inRow(y, 0, cols))
          count += cold
          yield { at: ['look', ...(cold ? ['count'] : [])], say: `Row ${r}: ${cold ? `${cold} of the ${cols} ${cols === 1 ? 'reading' : 'readings'} ${cold === 1 ? 'is' : 'are'} below 0, that makes ${count}` : 'no reading is below 0'}.`, vars: { count }, temps: { ...named(temps), tone: { gone: done, now: inRow(r, 0, cols - cold), good: inRow(r, cols - cold, cols) } } }
        }
        yield { at: 'done', say: `All ${temps.length * cols} readings were looked at. ${count} ${count === 1 ? 'is' : 'are'} below 0.`, vars: { count }, temps: { ...named(temps), tone: { good: temps.flatMap((row, r) => inRow(r, 0, cols).filter(([, c]) => row[c] < 0)) } } }
        return count
      },
      code: {
        python: `
def count_frost(temps):
    count = 0                    #@ begin
    for row in temps:
        for temp in row:
            if temp < 0:         #@ look
                count += 1       #@ count
    return count                 #@ done
`,
        js: `
function countFrost(temps) {
  let count = 0;                 //@ begin
  for (const row of temps) {
    for (const temp of row) {
      if (temp < 0) {            //@ look
        count++;                 //@ count
      }
    }
  }
  return count;                  //@ done
}
`,
        java: `
class Solution {
  static int countFrost(int[][] temps) {
    int count = 0;               //@ begin
    for (int[] row : temps) {
      for (int temp : row) {
        if (temp < 0) {          //@ look
          count++;               //@ count
        }
      }
    }
    return count;                //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countFrost(const vector<vector<int>>& temps) {
  int count = 0;                 //@ begin
  for (const auto& row : temps) {
    for (int temp : row) {
      if (temp < 0) {            //@ look
        count++;                 //@ count
      }
    }
  }
  return count;                  //@ done
}
`,
      },
    },
    {
      id: 'halve-each-row',
      name: 'Search the border in each row',
      time: 'O(r · log c)', space: 'O(1)',
      growth: false,
      cost: 'Each row is halved on its own, 10 looks for 1,000 weeks. That makes 10,000 looks for the largest grid instead of a million.',
      idea: [
        'A row never rises, so its readings below 0 all stand at the right end. One number says it all: the first week with frost.',
        'Halve to find it. If the middle reading is not below 0, the frost begins later. If it is, it begins here or earlier. From this week to the end of the row everything counts.',
      ],
      right: 'Left of a reading that is not below 0 nothing in the row is colder, so none of it counts. Right of a reading below 0 nothing is warmer, so all of it counts. The halving finds the week between the two parts, and it may also be the end of the row, when there is no frost.',
      use: 'When only the rows are sorted and nothing is known about the columns. Or when there are few rows and very many columns.',
      views: { temps: { type: 'grid', label: 'temps' } },
      *steps({ temps }) {
        const cols = temps[0].length, cold = []
        let count = 0
        yield { at: 'begin', say: 'In each row look for the first week with frost. All behind it counts as well.', vars: { count }, temps: named(temps) }
        for (const [r, row] of temps.entries()) {
          const before = { good: [...cold], gone: range(0, r).flatMap((y) => inRow(y, 0, cols)).filter(([y, c]) => temps[y][c] >= 0) }
          let lo = 0, hi = cols
          while (lo < hi) {
            const middle = (lo + hi) >> 1, x = row[middle], frost = x < 0, from = lo, to = hi
            if (frost) hi = middle; else lo = middle + 1
            yield { at: frost ? 'left' : 'right', say: `Row ${r}: ${text(x)} in week ${middle} is ${frost ? 'frost, and so is the rest of the row behind it' : `not below 0${middle > 0 ? ', so nothing before it is either' : ''}`}.`, vars: { count, lo, hi }, temps: { ...named(temps), tone: { ...before, good: [...before.good, ...inRow(r, to, cols)], gone: [...before.gone, ...inRow(r, 0, from)], now: [[r, middle]], pair: inRow(r, from, to).filter(([, c]) => c !== middle) } } }
          }
          count += cols - lo
          cold.push(...inRow(r, lo, cols))
          yield { at: 'add', say: lo < cols ? `Row ${r}: the frost begins in week ${lo}. ${cols} − ${lo} = ${cols - lo} more, ${count} in all.` : `Row ${r}: no frost up to the end of the row. It stays at ${count}.`, vars: { count, lo }, temps: { ...named(temps), tone: { good: [...cold], gone: [...before.gone, ...inRow(r, 0, lo)] } } }
        }
        yield { at: 'done', say: `All ${temps.length === 1 ? 'of the one row is' : `${temps.length} rows are`} done. ${count} ${count === 1 ? 'reading is' : 'readings are'} below 0.`, vars: { count }, temps: { ...named(temps), tone: { good: [...cold] } } }
        return count
      },
      code: {
        python: `
def count_frost(temps):
    count = 0                            #@ begin
    for row in temps:
        lo, hi = 0, len(row)
        while lo < hi:
            middle = (lo + hi) // 2
            if row[middle] < 0:
                hi = middle              #@ left
            else:
                lo = middle + 1          #@ right
        count += len(row) - lo           #@ add
    return count                         #@ done
`,
        js: `
function countFrost(temps) {
  let count = 0;                         //@ begin
  for (const row of temps) {
    let lo = 0, hi = row.length;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (row[middle] < 0) hi = middle;  //@ left
      else lo = middle + 1;              //@ right
    }
    count += row.length - lo;            //@ add
  }
  return count;                          //@ done
}
`,
        java: `
class Solution {
  static int countFrost(int[][] temps) {
    int count = 0;                         //@ begin
    for (int[] row : temps) {
      int lo = 0, hi = row.length;
      while (lo < hi) {
        int middle = (lo + hi) / 2;
        if (row[middle] < 0) hi = middle;  //@ left
        else lo = middle + 1;              //@ right
      }
      count += row.length - lo;            //@ add
    }
    return count;                          //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countFrost(const vector<vector<int>>& temps) {
  int count = 0;                         //@ begin
  for (const auto& row : temps) {
    int lo = 0, hi = row.size();
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (row[middle] < 0) hi = middle;  //@ left
      else lo = middle + 1;              //@ right
    }
    count += (int)row.size() - lo;       //@ add
  }
  return count;                          //@ done
}
`,
      },
    },
    {
      id: 'along-the-border',
      name: 'Walk along the border',
      time: 'O(r + c)', space: 'O(1)',
      growth: false,
      cost: 'The border moves to the left c times at most over the whole walk, and each row ends with one look that does not move it. Together 2,000 looks.',
      idea: [
        'The columns are sorted too. Where one thermometer shows frost, the next higher one shows it in the same week. So its frost begins in the same week or earlier, never later.',
        'Keep the number of weeks without frost, `warm`. In the valley begin with all weeks. In each row move the border to the left as long as the reading just before it is below 0. Then everything behind the border counts.',
      ],
      right: 'Behind the border all readings are below 0, and they stay so in every later row, because downwards it never gets warmer. So no column has to be checked again. In each row the walk stops at the first reading from the right that is not below 0, and everything before that is at least as warm. So the border stands exactly between the two parts of this row.',
      use: 'Whenever rows and columns are both sorted. The same walk finds a number in such a grid and counts how many are below a limit.',
      views: { temps: { type: 'grid', label: 'temps' } },
      *steps({ temps }) {
        const cols = temps[0].length, cold = []
        let warm = cols, count = 0
        yield { at: 'begin', say: `Begin in the valley at the right end, with the coldest week. So far all ${cols === 1 ? 'of the 1 week counts' : `${cols} weeks count`} as warm.`, vars: { warm, count }, temps: { ...named(temps), tone: { now: [[0, cols - 1]] } } }
        for (const [r, row] of temps.entries()) {
          const gone = temps.slice(0, r + 1).flatMap((line, y) => inRow(y, 0, cols).filter(([, c]) => line[c] >= 0 && y < r)), from = warm
          while (warm > 0 && row[warm - 1] < 0) warm--
          const moved = from - warm
          if (moved) yield { at: 'back', say: `Row ${r}: ${range(warm, from).reverse().map((c) => text(row[c])).join(', ')} ${moved === 1 ? 'is' : 'are'} below 0. The border moves ${weeks(moved)} to the left${warm ? ` and stops at the ${row[warm - 1]}` : ', to the very front'}.`, vars: { warm, count }, temps: { ...named(temps), tone: { gone, good: [...cold], now: inRow(r, warm, from), pair: inRow(r, from, cols), kept: warm ? [[r, warm - 1]] : [] } } }
          count += cols - warm
          cold.push(...inRow(r, warm, cols))
          yield { at: 'add', say: warm === cols ? `Row ${r}: ${row[cols - 1]} in the last week is not below 0. So nothing in this row is.` : `Row ${r}: ${moved ? 'behind' : warm ? `${row[warm - 1]} is not below 0, so the border stays. Behind` : 'the border stays in front. Behind'} it ${cols - warm === 1 ? 'is 1 reading' : `are ${cols - warm} readings`}, ${count} in all.`, vars: { warm, count }, temps: { ...named(temps), tone: { gone: [...gone, ...inRow(r, 0, warm)], good: [...cold] } } }
        }
        yield { at: 'done', say: `The border has gone through the grid once, like down a staircase. ${count} ${count === 1 ? 'reading is' : 'readings are'} below 0.`, vars: { count }, temps: { ...named(temps), tone: { good: [...cold] } } }
        return count
      },
      code: {
        python: `
def count_frost(temps):
    cols = len(temps[0])
    warm, count = cols, 0                        #@ begin
    for row in temps:
        while warm > 0 and row[warm - 1] < 0:    #@ back
            warm -= 1                            #@ back
        count += cols - warm                     #@ add
    return count                                 #@ done
`,
        js: `
function countFrost(temps) {
  const cols = temps[0].length;
  let warm = cols, count = 0;                    //@ begin
  for (const row of temps) {
    while (warm > 0 && row[warm - 1] < 0) {      //@ back
      warm--;                                    //@ back
    }
    count += cols - warm;                        //@ add
  }
  return count;                                  //@ done
}
`,
        java: `
class Solution {
  static int countFrost(int[][] temps) {
    int cols = temps[0].length;
    int warm = cols, count = 0;                  //@ begin
    for (int[] row : temps) {
      while (warm > 0 && row[warm - 1] < 0) {    //@ back
        warm--;                                  //@ back
      }
      count += cols - warm;                      //@ add
    }
    return count;                                //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countFrost(const vector<vector<int>>& temps) {
  int cols = temps[0].size();
  int warm = cols, count = 0;                    //@ begin
  for (const auto& row : temps) {
    while (warm > 0 && row[warm - 1] < 0) {      //@ back
      warm--;                                    //@ back
    }
    count += cols - warm;                        //@ add
  }
  return count;                                  //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts 0 as frost',
      js: `
function countFrost(temps) {
  let count = 0;
  for (const row of temps) for (const temp of row) if (temp <= 0) count++;
  return count;
}
`,
    },
    {
      name: 'Ends at the first row without frost',
      js: `
function countFrost(temps) {
  let count = 0;
  for (const row of temps) {
    const cold = row.filter((temp) => temp < 0).length;
    if (!cold) break;
    count += cold;
  }
  return count;
}
`,
    },
    {
      name: 'Takes the grid for one sorted list',
      js: `
function countFrost(temps) {
  const cols = temps[0].length, all = temps.length * cols;
  let lo = 0, hi = all;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (temps[Math.floor(middle / cols)][middle % cols] < 0) hi = middle;
    else lo = middle + 1;
  }
  return all - lo;
}
`,
    },
    {
      name: 'Moves the border the wrong way',
      js: `
function countFrost(temps) {
  const cols = temps[0].length;
  let warm = 0, count = 0;
  for (const row of temps) {
    while (warm < cols && row[warm] >= 0) warm++;
    count += cols - warm;
  }
  return count;
}
`,
    },
    {
      name: 'Finds frost in every row',
      js: `
function countFrost(temps) {
  let count = 0;
  for (const row of temps) {
    let lo = 0, hi = row.length - 1;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (row[middle] < 0) hi = middle;
      else lo = middle + 1;
    }
    count += row.length - lo;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the zeros', text: 'Below 0 means `< 0`. With `<= 0` every reading of exactly 0 slips in, and zeros stand just at the border, where there are often several.', wrong: 'Counts 0 as frost', shows: { temps: [[6, 1, 0, 0]] } },
    { title: 'Treating the grid as one long list', text: 'The rows are sorted, but the next row begins warmer than the one before ends. Written one behind the other they go down and jump up again, and halving over all cells lands anywhere.', wrong: 'Takes the grid for one sorted list', shows: { temps: [[3, 2, 1, -1], [2, 1, -1, -1], [1, -1, -2, -3]] } },
    { title: 'Starting the walk in the wrong corner', text: 'From the warm corner you go right to the first frost. In the next row the frost may begin further left, and you would have to go back. Begin where the row is coldest and the column warmest.', wrong: 'Moves the border the wrong way', shows: { temps: [[2, -1], [-1, -2]] } },
    { title: 'A row without frost', text: 'The search in a row needs a result for “nowhere”. That is the place behind the last week, so begin with `hi = row.length`, not with the last place.', wrong: 'Finds frost in every row', shows: { temps: [[5, 3, 1]] } },
  ],
  questions: [
    { q: 'Why does the walk take only r + c steps?', a: 'Each look does one of two things. It moves the border one week to the left, which can happen c times at most, or it ends a row, which happens r times. Nothing else is done.' },
    { q: 'Is halving in each row ever faster than the walk?', a: 'Yes, with few rows and many columns. For 3 rows and a million columns the walk may need a million looks, halving about 60. For grids that are about square the walk wins.' },
    { q: 'Can I start in another corner?', a: 'The bottom left corner works as well: there the column is at its coldest and the row at its warmest. In the other two corners both directions say the same, so a look does not tell you where to go.' },
    { q: 'How do I count the readings below another limit?', a: 'Compare with the limit instead of 0, nothing else changes. Searching for a limit with exactly k readings below it is a well-known next step, and it uses this count as its inner part.' },
  ],
  related: ['grid-with-sorted-rows-and-columns', 'row-with-the-most-ones', 'k-th-smallest-in-a-sorted-grid'],
}
