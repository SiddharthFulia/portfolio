const P = 1000000007
const range = (a, b, step = 1) => Array.from({ length: Math.max(0, Math.ceil((b - a) / step)) }, (_, i) => a + i * step)
const cols = (n) => `${n} column${n === 1 ? '' : 's'}`
const BOX = { type: 'grid', label: 'box, equal numbers are one domino' }
const cellsOf = (rows) => rows.flatMap((row, r) => row.flatMap((x, c) => (x === '' ? [] : [[r, c]])))
const box = (rows, tone = {}) => ({ rows, tone })
// Several short boxes one after the other, each with its own numbers
const joined = (...parts) => { let used = 0; const out = [[], [], []]; for (const part of parts) { const top = Math.max(0, ...part.flat().map(Number)); part.forEach((row, r) => out[r].push(...row.map((x) => (x === '' ? '' : x + used)))); used += top } return out }
const blank = (n) => [0, 1, 2].map(() => Array(n).fill(''))
const LYING = [[1, 1], [2, 2], [3, 3]]
const HIGH = [[1, 2], [1, 2], [3, 3]]
// The box of n columns (4, 6, 8 ...) that no straight cut can divide: upright at both ends, all others shifted
const whole = (n) => { const rows = blank(n); let x = 1; rows[0][0] = rows[1][0] = x++; for (let c = 0; c < n; c += 2) { rows[2][c] = rows[2][c + 1] = x++; if (c + 2 < n) { rows[0][c + 1] = rows[0][c + 2] = x++; rows[1][c + 1] = rows[1][c + 2] = x++ } } rows[0][n - 1] = rows[1][n - 1] = x; return rows }
const fullOf = (n) => { let a = 1, b = 1; for (let c = 2; c <= n; c += 2) [a, b] = [b, 4 * b - a]; return b }

export default {
  rank: 21018,
  title: 'Three rows of dominoes',
  known: ['tiling a 3 x n board'],
  also: ['domino tilings of three rows', 'linear recurrence', 'two tables that help each other'],
  level: 'medium',
  sections: ['dp-grids'],
  parts: { 'dp-advanced': 'partitions-and-recurrences', 'dp-grids': 'grid-paths' },
  tags: ['dynamic programming', 'counting', 'remainders'],
  topics: [],
  about: 'A flat box has three rows and up to a million columns. In how many ways can it be filled with dominoes, without a gap?',

  task: [
    'A toy maker packs dominoes into flat boxes. Each box has three rows and `columns` columns of equal cells. A domino covers two cells, side by side or one above the other. Every cell has to be covered exactly once, and no domino may stick out.',
    'Return in how many ways the box can be filled. A filling and its mirror image count as two, unless they are the same. The number gets huge, so return its remainder after dividing by 1,000,000,007. If the box cannot be filled at all, the answer is 0.',
  ],
  call: {
    name: 'waysToFill',
    takes: { columns: { type: 'int', label: 'Columns', min: 1, max: 1000000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { columns: 4 }, out: 11, why: 'In 9 fillings a straight cut divides the box in the middle: 3 ways on the left times 3 on the right. In 2 more, dominoes lie across the middle.' },
    { in: { columns: 3 }, out: 0, why: 'Three columns make 9 cells. Every domino takes two of them, so one cell is always left over.' },
    { in: { columns: 6 }, out: 41, why: 'Counted by the last part of the box that no cut divides: 3 · 11 with two columns, 2 · 3 with four, 2 with all six.' },
  ],
  limits: [
    { is: '1 to 1,000,000 columns', so: 'Going through all shorter boxes for each length takes 125 billion steps. A few numbers for each length have to be enough.' },
    { is: 'Only a remainder is asked for', so: 'One remainder fits into 32 bits, but four times as much does not.' },
  ],
  hints: [
    'Fill a box with two columns by hand. There are 3 ways. Why are there more than 3 · 3 for four columns?',
    'Look at the last column of a full box. Either three dominoes lie in it, or one stands and one lies. What does the rest of the box look like in the second case?',
    'Count two kinds of boxes at the same time: full ones, and those in which one corner of the last column is missing. Each kind needs only shorter boxes of the two kinds.',
  ],
  asks: {
    views: { box: BOX },
    *steps({ columns }) {
      yield { say: `An empty box with 3 rows and ${cols(columns)}. Its ${3 * columns} cells need ${1.5 * columns} dominoes.`, box: box(blank(columns)) }
      const two = joined(LYING, HIGH)
      yield { say: 'This is one way. In the middle no domino lies across, so the box could be cut there.', box: box(two, { good: cellsOf(two) }) }
      const three = joined(HIGH, HIGH)
      yield { say: 'Two columns alone can be filled in 3 ways. Left and right together that makes 3 · 3 = 9.', box: box(three, { good: cellsOf(three) }) }
      const long = whole(columns)
      yield { say: 'Here two dominoes lie across the middle, and no cut divides the box. This one is not among the 9.', box: box(long, { now: cellsOf(long).filter(([r, c]) => r < 2 && (c === 1 || c === 2)) }) }
      const back = [...long].reverse()
      yield { say: 'Its mirror image is the other one of this kind. 9 + 2, so return 11.', box: box(back, { good: cellsOf(back) }) }
    },
  },
  hidden: [
    { name: 'One column', in: { columns: 1 }, breaks: 'Starting the table with 1 for a single column. Three cells cannot be covered by dominoes.', catches: ['Fills odd boxes as well'] },
    { name: 'Two columns', in: { columns: 2 }, breaks: 'The shortest box that works. A loop that begins at 4 columns has to know the 3 ways already.' },
    { name: 'Eight columns', in: { columns: 8 }, breaks: 'Shapes that reach over six or eight columns without a cut. There are two of each length.', catches: ['Knows only the cuts after two columns', 'Forgets long shapes', 'Counts an empty box as 0 ways'] },
    { name: 'Odd and long', in: { columns: 999 }, breaks: 'Passing over odd numbers only for small boxes. The answer is 0 for each of them.', catches: ['Fills odd boxes as well'] },
    { name: 'Too large for the first time', in: { columns: 32 }, breaks: 'Forgetting the remainder. Up to 30 columns the number itself is the answer, here it is 1,117,014,753.', catches: ['Forgets long shapes'] },
    { name: 'A difference below 0', in: { columns: 40 }, breaks: 'A remainder after a subtraction. 4 · a − b can be below 0, although the real numbers never are.', catches: ['Returns a remainder below 0'] },
    { name: 'More digits than a decimal keeps', in: { columns: 60 }, breaks: 'Taking the remainder only at the end. The number has 18 digits, and a 64-bit decimal is exact for 15 of them.', catches: ['Takes the remainder only at the end', 'Returns a remainder below 0'] },
    { name: 'A thousand columns', in: { columns: 1000 }, breaks: 'The same with a number of 286 digits. Every step of the way needs its remainder.', catches: ['Takes the remainder only at the end'] },
    { name: 'Most columns', size: 1000000, make: (r, n) => ({ columns: n - (n % 2) }), breaks: 'Adding up all shorter boxes again for each length. Half a million lengths times a quarter of a million on average.', catches: ['cut-off-the-last-part', 'Takes the remainder only at the end', 'Returns a remainder below 0'] },
    { name: 'Most columns but one', size: 999999, make: (r, n) => ({ columns: n - 1 + (n % 2) }), want: () => 0, breaks: 'Odd again. Whoever has a table for both kinds of boxes finds the 0 in it without asking.', catches: ['Fills odd boxes as well'] },
  ],
  random: (r, n) => ({ columns: n || r.int(1, 8) }),
  worst: (n) => ({ columns: n - (n % 2) }),

  approaches: [
    {
      id: 'cut-off-the-last-part',
      name: 'Cut off the last part that has no cut',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each even length all shorter ones are added up. With 1,000 columns that makes about 125,000 additions, with a million 125 billion.',
      idea: [
        'Go through the full box from the right until the first place where a straight cut hits no domino. What lies behind it is the last part, and before it is a shorter box that may be filled in any way.',
        'A last part with two columns can be filled in 3 ways. One with 4, 6, 8 … columns in exactly 2: a domino stands at each end, all others are shifted against each other, and the same upside down.',
        'So the number for a length is 3 times the one before, plus 2 times each of all earlier ones, down to the empty box. The empty box counts as 1.',
      ],
      right: 'Every filling has exactly one last part, so it is counted once. And there are only 2 long parts of each length: if the first column has a standing domino, the third cell needs a lying one, and from there every next domino is forced until another one stands and closes the part.',
      use: 'To find the rule. The long shapes are often overlooked, and here each of them is seen.',
      views: { box: BOX, ways: { type: 'grid', label: 'ways for each even number of columns' } },
      *steps({ columns }) {
        if (columns % 2) { yield { at: 'odd', say: `${cols(columns)} have ${3 * columns} cells, an odd number. Dominoes cannot cover them. Return 0.`, vars: {}, box: box(blank(columns)) }; return 0 }
        const ways = [1], top = range(0, columns + 1, 2)
        const table = (tone) => ({ top, rows: [top.map((_, i) => ways[i] ?? '')], tone })
        yield { at: 'empty', say: 'An empty box can be filled in one way: put nothing in.', vars: {}, box: box(blank(columns)), ways: table({ now: [[0, 0]] }) }
        for (let c = 2; c <= columns; c += 2) {
          const last = ways.at(-1), k = ways.length
          let sum = 3 * last
          const draw = (part, tone) => { const rows = joined(blank(c - part[0].length), part, blank(columns - c)); return box(rows, { [tone]: cellsOf(rows) }) }
          yield { at: 'two', say: `${c} columns. If the last part has 2, there are 3 ways for it and ${last} for the ${c === 2 ? 'empty box' : cols(c - 2)} before: ${sum}.`, vars: { c, sum }, box: draw(HIGH, 'now'), ways: table({ pair: [[0, k - 1]] }) }
          for (let j = k - 2; j >= 0; j--) {
            sum += 2 * ways[j]
            const size = c - 2 * j
            yield { at: 'long', say: `A last part of ${cols(size)} without a cut: 2 ways for it, ${ways[j]} for the ${j ? cols(2 * j) : 'empty box'} before. ${sum - 2 * ways[j]} + 2 · ${ways[j]} = ${sum}.`, vars: { c, sum }, box: draw(whole(size), 'now'), ways: table({ pair: [[0, j]] }) }
          }
          ways.push(sum % P)
          yield { at: 'sum', say: `So ${cols(c)} can be filled in ${sum} ways.`, vars: { c, sum }, box: box(blank(columns)), ways: table({ now: [[0, k]] }) }
        }
        yield { at: 'end', say: `Return ${ways.at(-1)}.`, vars: {}, box: box(blank(columns)), ways: table({ good: [[0, ways.length - 1]] }) }
        return ways.at(-1)
      },
      code: {
        python: `
def ways_to_fill(columns):
    if columns % 2 == 1:
        return 0                               #@ odd
    ways = [1]                                 #@ empty
    for c in range(2, columns + 1, 2):
        total = 3 * ways[-1]                   #@ two
        for j in range(len(ways) - 2, -1, -1):
            total += 2 * ways[j]               #@ long
        ways.append(total % 1000000007)        #@ sum
    return ways[-1]                            #@ end
`,
        js: `
function waysToFill(columns) {
  if (columns % 2 === 1) return 0;             //@ odd
  const ways = [1];                            //@ empty
  for (let c = 2; c <= columns; c += 2) {
    const k = ways.length;
    let total = 3 * ways[k - 1];               //@ two
    for (let j = k - 2; j >= 0; j--) {
      total += 2 * ways[j];                    //@ long
    }
    ways.push(total % 1000000007);             //@ sum
  }
  return ways[ways.length - 1];                //@ end
}
`,
        java: `
class Solution {
  static int waysToFill(int columns) {
    if (columns % 2 == 1) return 0;            //@ odd
    int half = columns / 2;
    long[] ways = new long[half + 1];
    ways[0] = 1;                               //@ empty
    for (int k = 1; k <= half; k++) {
      long total = 3 * ways[k - 1];            //@ two
      for (int j = k - 2; j >= 0; j--) {
        total += 2 * ways[j];                  //@ long
      }
      ways[k] = total % 1000000007;            //@ sum
    }
    return (int) ways[half];                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToFill(int columns) {
  if (columns % 2 == 1) return 0;              //@ odd
  int half = columns / 2;
  vector<long long> ways(half + 1);
  ways[0] = 1;                                 //@ empty
  for (int k = 1; k <= half; k++) {
    long long total = 3 * ways[k - 1];         //@ two
    for (int j = k - 2; j >= 0; j--) {
      total += 2 * ways[j];                    //@ long
    }
    ways[k] = total % 1000000007;              //@ sum
  }
  return ways[half];                           //@ end
}
`,
      },
    },
    {
      id: 'a-missing-corner',
      name: 'Count boxes with a missing corner as well',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two additions for each column. The two tables hold one number per column, and only the last two columns of them are ever read.',
      idea: [
        'Look at the last column of a full box. If three dominoes lie in it, a full box with two columns less remains. If one stands and one lies, the lying one takes a corner of the column before: a box with one column less and a missing corner. The same upside down, so this counts twice.',
        'Now the last column of a box in which one corner is missing. Its two cells hold a standing domino, and a full box with one column less remains. Or two lying ones, and then the corner is missing again, two columns earlier.',
        'Fill both tables from left to right.',
      ],
      right: 'In both kinds of boxes the cases look at the same last column and exclude each other, so no filling is counted twice. No other case exists, because the cells of the last column can only be covered by dominoes that stand in it or reach one column back.',
      use: 'Whenever one number per length is not enough: name the shape of the edge that remains, and count that one too. With more rows there are more shapes, and the edge becomes a set of bits.',
      views: { box: BOX, tables: { type: 'grid', label: 'ways for each number of columns' } },
      *steps({ columns }) {
        const full = [1, 0], corner = [0, 1], top = range(0, columns + 1)
        const tables = (tone) => ({ top, left: ['full', 'corner'], rows: [top.map((i) => full[i] ?? ''), top.map((i) => corner[i] ?? '')], tone })
        const draw = (rows) => box(rows, { now: cellsOf(rows) })
        yield { at: 'start', say: 'No column: one way for the full box. One column with a missing corner: one standing domino. The other two are 0.', vars: {}, box: box(blank(columns)), tables: tables({ now: [[0, 0], [0, 1], [1, 0], [1, 1]] }) }
        for (let n = 2; n <= columns; n++) {
          full[n] = (full[n - 2] + 2 * corner[n - 1]) % P
          const rows = blank(columns)
          rows[0][n - 1] = rows[1][n - 1] = 1
          rows[2][n - 2] = rows[2][n - 1] = 2
          yield { at: 'full', say: `${n} columns, full. Three lying at the end: ${full[n - 2]}. One standing, one lying, and upside down: 2 · ${corner[n - 1]}. Together ${full[n]}.`, vars: { n }, box: draw(rows), tables: tables({ now: [[0, n]], pair: [[0, n - 2], [1, n - 1]] }) }
          corner[n] = (full[n - 1] + corner[n - 2]) % P
          const open = blank(columns)
          open[1][n - 2] = open[1][n - 1] = 1
          open[2][n - 2] = open[2][n - 1] = 2
          yield { at: 'corner', say: `${n} columns, a corner missing. One standing: ${full[n - 1]}. Two lying: ${corner[n - 2]}. Together ${corner[n]}.`, vars: { n }, box: box(open, { now: cellsOf(open), gone: [[0, n - 1]] }), tables: tables({ now: [[1, n]], pair: [[0, n - 1], [1, n - 2]] }) }
        }
        yield { at: 'end', say: `The full box with ${cols(columns)}: return ${full[columns]}.`, vars: {}, box: box(blank(columns)), tables: tables({ good: [[0, columns]] }) }
        return full[columns]
      },
      code: {
        python: `
def ways_to_fill(columns):
    full, corner = [1, 0], [0, 1]              #@ start
    for n in range(2, columns + 1):
        full.append((full[n - 2] + 2 * corner[n - 1]) % 1000000007)   #@ full
        corner.append((full[n - 1] + corner[n - 2]) % 1000000007)     #@ corner
    return full[columns]                       #@ end
`,
        js: `
function waysToFill(columns) {
  const full = [1, 0], corner = [0, 1];        //@ start
  for (let n = 2; n <= columns; n++) {
    full.push((full[n - 2] + 2 * corner[n - 1]) % 1000000007);   //@ full
    corner.push((full[n - 1] + corner[n - 2]) % 1000000007);     //@ corner
  }
  return full[columns];                        //@ end
}
`,
        java: `
class Solution {
  static int waysToFill(int columns) {
    long[] full = new long[columns + 1], corner = new long[columns + 1];
    full[0] = corner[1] = 1;                   //@ start
    for (int n = 2; n <= columns; n++) {
      full[n] = (full[n - 2] + 2 * corner[n - 1]) % 1000000007;   //@ full
      corner[n] = (full[n - 1] + corner[n - 2]) % 1000000007;     //@ corner
    }
    return (int) full[columns];                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToFill(int columns) {
  vector<long long> full(columns + 1), corner(columns + 1);
  full[0] = corner[1] = 1;                     //@ start
  for (int n = 2; n <= columns; n++) {
    full[n] = (full[n - 2] + 2 * corner[n - 1]) % 1000000007;   //@ full
    corner[n] = (full[n - 1] + corner[n - 2]) % 1000000007;     //@ corner
  }
  return full[columns];                        //@ end
}
`,
      },
    },
    {
      id: 'one-rule-for-all',
      name: 'Four times the last one, minus the one before',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication and one subtraction for every second column, and only two numbers are kept.',
      idea: [
        'Write the long sum for two lengths below each other: for 8 columns 3a + 2b + 2c + 2d, for 6 columns 3b + 2c + 2d. Here a, b, c, d are the ways for 6, 4, 2 and 0 columns.',
        'Nearly everything is the same. The first is the second plus 3a − b, and the second is a itself. So the new number is 4a − b.',
        'Begin with 1 and 1. Then the rule gives 4 · 1 − 1 = 3 for two columns, and no special case is needed.',
      ],
      right: 'The rule is the long sum, only written shorter: what was added up for the last length is used again instead of being added up once more. This works for every length from 4 columns on, and the two starting numbers are chosen so that it gives the 3 ways for two columns as well.',
      use: 'When a table needs ever longer sums. Subtract two neighbouring ones and see what is left. With such a rule even a billion columns are possible, by squaring a small table of numbers.',
      views: { ways: { type: 'grid', label: 'ways for each even number of columns' } },
      *steps({ columns }) {
        const top = range(0, columns - (columns % 2) + 1, 2), ways = [1]
        const table = (tone) => ({ top, rows: [top.map((_, i) => ways[i] ?? '')], tone })
        if (columns % 2) { yield { at: 'odd', say: `${cols(columns)} have ${3 * columns} cells, an odd number. Return 0.`, vars: {}, ways: table({}) }; return 0 }
        let before = 1, now = 1
        yield { at: 'start', say: 'The empty box has one way. The number before it is set to 1 as well, so that the rule fits from the beginning.', vars: { before, now }, ways: table({ now: [[0, 0]] }) }
        for (let c = 2; c <= columns; c += 2) {
          const next = (4 * now - before + P) % P, say = `${c} columns: 4 · ${now} − ${before} = ${next}.`
          before = now
          now = next
          ways.push(next)
          const k = ways.length - 1
          yield { at: 'next', say, vars: { before, now }, ways: table({ now: [[0, k]], pair: k > 1 ? [[0, k - 1], [0, k - 2]] : [[0, 0]] }) }
        }
        yield { at: 'end', say: `Return ${now}.`, vars: { now }, ways: table({ good: [[0, ways.length - 1]] }) }
        return now
      },
      code: {
        python: `
def ways_to_fill(columns):
    if columns % 2 == 1:
        return 0                               #@ odd
    before, now = 1, 1                         #@ start
    for _ in range(columns // 2):
        before, now = now, (4 * now - before) % 1000000007   #@ next
    return now                                 #@ end
`,
        js: `
function waysToFill(columns) {
  const p = 1000000007;
  if (columns % 2 === 1) return 0;             //@ odd
  let before = 1, now = 1;                     //@ start
  for (let c = 2; c <= columns; c += 2) {
    [before, now] = [now, (4 * now - before + p) % p];   //@ next
  }
  return now;                                  //@ end
}
`,
        java: `
class Solution {
  static int waysToFill(int columns) {
    final long p = 1000000007;
    if (columns % 2 == 1) return 0;            //@ odd
    long before = 1, now = 1;                  //@ start
    for (int c = 2; c <= columns; c += 2) {
      long next = (4 * now - before + p) % p;  //@ next
      before = now;
      now = next;
    }
    return (int) now;                          //@ end
  }
}
`,
        cpp: `
int waysToFill(int columns) {
  const long long p = 1000000007;
  if (columns % 2 == 1) return 0;              //@ odd
  long long before = 1, now = 1;               //@ start
  for (int c = 2; c <= columns; c += 2) {
    long long next = (4 * now - before + p) % p;   //@ next
    before = now;
    now = next;
  }
  return now;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Knows only the cuts after two columns',
      js: `
function waysToFill(columns) {
  if (columns % 2) return 0;
  let ways = 1;
  for (let c = 2; c <= columns; c += 2) ways = (3 * ways) % 1000000007;
  return ways;
}
`,
    },
    {
      name: 'Forgets long shapes',
      js: `
function waysToFill(columns) {
  if (columns % 2) return 0;
  let before = 0, now = 1;
  for (let c = 2; c <= columns; c += 2) [before, now] = [now, (3 * now + 2 * before) % 1000000007];
  return now;
}
`,
    },
    {
      name: 'Counts an empty box as 0 ways',
      js: `
function waysToFill(columns) {
  if (columns % 2) return 0;
  let before = 0, now = 3;
  for (let c = 4; c <= columns; c += 2) [before, now] = [now, (4 * now - before + 1000000007) % 1000000007];
  return now;
}
`,
    },
    {
      name: 'Fills odd boxes as well',
      js: `
function waysToFill(columns) {
  let before = 1, now = 1;
  for (let c = 2; c <= columns; c += 2) [before, now] = [now, (4 * now - before + 1000000007) % 1000000007];
  return now;
}
`,
    },
    {
      name: 'Returns a remainder below 0',
      js: `
function waysToFill(columns) {
  if (columns % 2) return 0;
  let before = 1, now = 1;
  for (let c = 2; c <= columns; c += 2) [before, now] = [now, (4 * now - before) % 1000000007];
  return now;
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function waysToFill(columns) {
  if (columns % 2) return 0;
  let before = 1, now = 1;
  for (let c = 2; c <= columns; c += 2) [before, now] = [now, 4 * now - before];
  return now % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only 3 · 3 · 3', text: 'Two columns have 3 ways, but a box is more than a row of such pairs. From four columns on there are fillings in which a domino lies across every possible cut.', wrong: 'Knows only the cuts after two columns', shows: { columns: 4 } },
    { title: 'Long shapes do not end at four columns', text: 'The shifted shape can be made longer by two columns as often as you like. Each length brings 2 more, and the sum has to go back to the empty box.', wrong: 'Forgets long shapes', shows: { columns: 6 } },
    { title: 'The empty box', text: 'If nothing is left before the last part, there is one way for this nothing. With 0 all shapes that fill the whole box get lost.', wrong: 'Counts an empty box as 0 ways', shows: { columns: 4 } },
    { title: 'A remainder below 0', text: 'With real numbers 4a − b is never below 0, with remainders it can be. In JavaScript, Java and C++ the result of `%` is then negative. Add 1,000,000,007 before you take the remainder.' },
  ],
  questions: [
    { q: 'How many columns are possible if the loop is too slow?', a: 'The rule needs only the last two numbers, so one step is a table of two rows and two columns with the numbers 4, −1, 1 and 0. Multiply it with itself again and again, and a billion columns take about 30 squarings.' },
    { q: 'And a box with four rows, or ten?', a: 'Then one missing corner is not enough, the edge can have many shapes. Write down for each cell of the edge whether it is covered already, as a bit, and count the ways for each of these patterns.' },
    { q: 'How do I find such a rule without an idea?', a: 'Count the first boxes by trying everything: 1, 3, 11, 41, 153. Then look for two factors with which each number follows from the two before. 11 = 4 · 3 − 1 and 41 = 4 · 11 − 3 give it away. Check it with more numbers, and then look for the reason.' },
  ],
  related: ['fill-a-board-with-dominoes', 'one-step-as-a-small-table', 'a-rule-with-many-terms-a-billion-steps-on', 'ways-to-climb-the-stairs'],
}
