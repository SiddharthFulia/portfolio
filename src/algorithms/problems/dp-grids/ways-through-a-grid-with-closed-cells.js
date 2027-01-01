const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const names = (market) => ({ top: upTo(market[0].length), left: upTo(market.length) })
const stallsOf = (market) => market.flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : [])))
const arrows = (path) => path.slice(1).map((q, i) => [path[i], q])
// How many ways lead to each field
const reach = (market) => {
  const table = market.map((row) => Array(row.length).fill(0))
  market.forEach((row, r) => [...row].forEach((x, c) => { if (x === '.') table[r][c] = !r && !c ? 1 : (r ? table[r - 1][c] : 0) + (c ? table[r][c - 1] : 0) }))
  return table
}
const MOST = 2 ** 53
// A large market by chance: a stall comes where too many ways would meet, and here and there without a reason
const crowded = (r, n) => {
  for (;;) {
    const table = upTo(n).map(() => Array(n).fill(0))
    for (const y of upTo(n)) for (const x of upTo(n)) { const sum = !y && !x ? 1 : (y ? table[y - 1][x] : 0) + (x ? table[y][x - 1] : 0); table[y][x] = sum < MOST / 4 && (!y && !x || r.chance(0.88)) ? sum : -1; if (table[y][x] < 0) table[y][x] = -0 }
    const market = table.map((row) => row.map((x) => (Object.is(x, -0) ? '#' : '.')).join(''))
    if (reach(market).at(-1).at(-1)) return market
  }
}

export default {
  rank: 20001,
  title: 'Ways through a grid with closed cells',
  also: ['unique paths with obstacles', 'grid paths with blocked squares'],
  level: 'easy',
  sections: ['matrices'],
  parts: { 'dp-grids': 'grid-paths', matrices: 'paths-and-distances' },
  tags: ['dynamic programming', 'matrix', 'counting', 'recursion'],
  topics: [],
  about: 'Cross a market from one corner to the other, only to the right and down, around the stalls. Count the different ways.',

  task: [
    'A market place is divided into fields. `market` shows it row by row: a dot `.` is a free field, and on a `#` stands a stall.',
    'You come in at the upper left corner and want to leave at the lower right one. With each step you go to the next field on the right or to the next one below, and never onto a stall.',
    'Return the number of different ways. If a stall stands in one of these two corners, or if they block every way, that number is 0.',
  ],
  call: {
    name: 'countWays',
    takes: { market: { type: 'string[]', label: 'Rows of the market', least: 1, upTo: 100, most: 6 } },
    gives: 'long',
    valid({ market }) {
      if (!market[0].length || market.some((row) => row.length !== market[0].length)) return 'All rows of the market need the same number of fields, at least one.'
      if (market[0].length > 100) return 'At most 100 fields in a row, please.'
      if (market.some((row) => /[^.#]/.test(row))) return 'Only dots and # are allowed: free fields and stalls.'
      if (reach(market).some((row) => row.some((x) => x > MOST))) return 'These are too many ways. Put a few more stalls in the middle.'
    },
  },
  examples: [
    { in: { market: ['..#.', '....', '#...', '..#.'] }, out: 6, why: 'All ways go through the second row. In the first one a stall closes the way to the right, and another one closes the first column.' },
    { in: { market: ['....#.', '..#...'] }, out: 1, why: 'Two rows with a stall in each. Only who goes down on the fourth field of the first row gets past both.' },
    { in: { market: ['..#..'] }, out: 0, why: 'The market has one row, and the stall stands right across it.' },
  ],
  limits: [
    { is: '1 to 100 rows with 1 to 100 fields each', so: 'That is 10,000 fields at most, so you can afford to look at each one several times.' },
    { is: 'To each field lead fewer than 2⁵³ ways', so: 'The answer can be much too large for 32 bits. A `long` holds it, and in JavaScript a normal number is still exact.', met: ({ market }) => market.length === 29 },
  ],
  hints: [
    'On which two fields can you have stood just before you reach the last one?',
    'Write on every field how many ways lead there. What has to be written on a stall?',
    'In the first row you can come only from the left. What does that mean for the fields behind a stall?',
  ],
  asks: {
    views: { market: { type: 'grid', label: 'the market, # is a stall' } },
    *steps({ market }) {
      const draw = (say, path = [], tone = {}) => ({ say, market: { rows: market.map((row) => [...row].map((x) => (x === '#' ? '#' : ''))), ...names(market), tone: { gone: stallsOf(market), good: path, ...tone }, arrows: arrows(path) } })
      yield draw('You come in at the upper left and leave at the lower right. Three stalls are in the way.')
      yield draw('One way: down, twice to the right, down, right and down again.', [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3]])
      yield draw('Another one. It also has three steps to the right and three down.', [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3]])
      yield draw('Here a stall is in the way. Neither left nor up is allowed, so this way is lost.', [], { bad: [[2, 1], [3, 1]], pair: [[0, 0], [1, 0], [1, 1]] })
      yield draw('Six ways lead through. Return 6.')
    },
  },
  hidden: [
    { name: 'One free field', in: { market: ['.'] }, breaks: 'Counting steps. Entrance and exit are the same field, and to stand there is one way.' },
    { name: 'One field with a stall', in: { market: ['#'] }, breaks: 'Writing the 1 for the start without looking. A stall stands there, so nobody gets in.', catches: ['Does not look at the two corners'] },
    { name: 'A single column', in: { market: ['.', '.', '#', '.'] }, breaks: 'Filling the first column with ones. Behind the stall nobody arrives any more.', catches: ['Writes a 1 on all edges'] },
    { name: 'A stall at the exit', in: { market: ['..', '.#'] }, breaks: 'Returning the sum of the two neighbours of the last field without a look at the field itself.', catches: ['Does not look at the two corners'] },
    { name: 'Free behind the stall', in: { market: ['...', '#..', '...'] }, breaks: 'Giving up the row at a stall. The fields behind it can still be reached from above.', catches: ['Gives up the row at a stall'] },
    { name: 'An old number on the stall', in: { market: ['....', '..#.', '....'] }, breaks: 'Skipping a stall when only one row is kept. The number of the field above stays there and is added to the next ones.', catches: ['Leaves the old number on a stall'] },
    { name: 'A wall', in: { market: ['....', '####', '....'] }, breaks: 'A table that forgets what is above it. No way leads through a full row of stalls.', catches: ['Writes a 1 on all edges', 'Leaves the old number on a stall'] },
    { name: 'Only across a corner', in: { market: ['.#', '#.'] }, breaks: 'Stepping across the corner. The two free fields touch there, but such a step is not allowed.', catches: ['Also steps across corners'] },
    { name: 'An empty market, as large as allowed', size: 29, make: (r, n) => ({ market: r.list(n, () => '.'.repeat(n)) }), want: () => 7648690600760440, breaks: 'Counting in 32 bits. There are more than 7,000 million million ways, and nobody can walk them one by one.', catches: ['walk-every-way'] },
    { name: 'Largest size, a stall at the entrance', size: 100, make: (r, n) => ({ market: r.list(n, (i) => (i ? '.' : '#') + '.'.repeat(n - 1)) }), want: () => 0, breaks: 'Beginning with a 1 in any case. Nobody gets in, so all 9,999 free fields stay empty.', catches: ['Does not look at the two corners'] },
    { name: 'Largest size, one narrow lane', size: 100, make: (r, n) => ({ market: r.list(n, (i) => upTo(n).map((c) => (c === i || c === i + 1 ? '.' : '#')).join('')) }), want: () => 1, breaks: 'A number left over on any of the 9,801 stalls. The stairs in between allow exactly one way.', catches: ['Leaves the old number on a stall'] },
    { name: 'Largest size, a crowded market', size: 100, make: 'random', breaks: 'Walking every way. They split and meet again at hundreds of places, and the last rows are walked again for each of them.', catches: ['walk-every-way', 'Gives up the row at a stall'] },
  ],
  random: (r, n) => {
    if (n) return { market: crowded(r, n) }
    const cols = r.int(1, 5), share = r.pick([0.1, 0.25, 0.4])
    return { market: r.list(r.int(1, 5), () => upTo(cols).map(() => (r.chance(share) ? '#' : '.')).join('')) }
  },

  approaches: [
    {
      id: 'walk-every-way',
      name: 'Walk every way',
      time: 'O(2^(r + c))', space: 'O(r + c)',
      cost: 'r is the number of rows and c the number of fields in a row. On most fields the way splits in two. An empty market of 29 by 29 already has more than 7,000 million million ways.',
      idea: [
        'Stand on a field and ask how many ways lead from here to the exit. Outside the market and on a stall there are none. At the exit there is one.',
        'From every other field ask the same question for the right neighbour and for the lower one, and add the two answers.',
      ],
      right: 'Each way from here goes on either to the right or down, so no way is counted twice and none is missed. A way that runs into a stall adds 0, just as it should.',
      use: 'For small markets, or if you want to see the ways themselves.',
      views: { market: { type: 'grid', label: 'how often each field was entered' } },
      *steps({ market }) {
        const R = market.length, C = market[0].length, been = market.map((row) => [...row].map((x) => (x === '#' ? '#' : ''))), path = []
        let found = 0, hits = 0
        const draw = (at, say, tone = {}, line = []) => ({ at, say, vars: { ways: found }, market: { rows: been, ...names(market), tone: { gone: stallsOf(market), ...tone }, arrows: arrows(line) } })
        yield draw('start', 'Go to the right as long as you can. Later come back and go down instead.', { now: [[0, 0]] })
        function* go(r, c) {
          if (r === R || c === C) return
          if (market[r][c] === '#') { hits++; return }
          been[r][c] = (been[r][c] || 0) + 1
          path.push([r, c])
          if (r === R - 1 && c === C - 1) { found++; yield draw(['exit'], `The exit is reached. That is way ${found}${hits ? `, and ${hits === 1 ? 'one try' : `${hits} tries`} ended at a stall so far` : ''}.`, { pair: path.slice(0, -1), good: [[r, c]] }, [...path]) } else { yield* go(r, c + 1); yield* go(r + 1, c) }
          path.pop()
        }
        yield* go(0, 0)
        const often = Math.max(0, ...been.flat().filter((x) => x > 0)), at = been.flatMap((row, r) => row.flatMap((x, c) => (x === often ? [[r, c]] : []))).find(([r, c]) => r < R - 1 || c < C - 1)
        yield draw('start', `${found === 1 ? 'There is 1 way' : `There are ${found} ways`}.${often > 1 && at ? ` Counted from 0, the field in row ${at[0]}, column ${at[1]} was entered ${often} times, and always gave the same answer.` : ''}`, often > 1 && at ? { now: [at] } : {})
        return found
      },
      code: {
        python: `
def count_ways(market):
    rows, cols = len(market), len(market[0])

    def ways_from(r, c):
        if r == rows or c == cols or market[r][c] == "#":
            return 0
        if r == rows - 1 and c == cols - 1:
            return 1                                       #@ exit
        return ways_from(r, c + 1) + ways_from(r + 1, c)

    return ways_from(0, 0)                                 #@ start
`,
        js: `
function countWays(market) {
  const rows = market.length, cols = market[0].length;
  function waysFrom(r, c) {
    if (r === rows || c === cols || market[r][c] === "#") return 0;
    if (r === rows - 1 && c === cols - 1) return 1;        //@ exit
    return waysFrom(r, c + 1) + waysFrom(r + 1, c);
  }
  return waysFrom(0, 0);                                   //@ start
}
`,
        java: `
class Solution {
  static long countWays(String[] market) {
    return waysFrom(market, 0, 0);                         //@ start
  }

  static long waysFrom(String[] market, int r, int c) {
    int rows = market.length, cols = market[0].length();
    if (r == rows || c == cols || market[r].charAt(c) == '#') return 0;
    if (r == rows - 1 && c == cols - 1) return 1;          //@ exit
    return waysFrom(market, r, c + 1) + waysFrom(market, r + 1, c);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long waysFrom(const vector<string>& market, int r, int c) {
  int rows = market.size(), cols = market[0].size();
  if (r == rows || c == cols || market[r][c] == '#') return 0;
  if (r == rows - 1 && c == cols - 1) return 1;            //@ exit
  return waysFrom(market, r, c + 1) + waysFrom(market, r + 1, c);
}

long long countWays(const vector<string>& market) {
  return waysFrom(market, 0, 0);                           //@ start
}
`,
      },
    },
    {
      id: 'count-on-every-field',
      name: 'Write the count on every field',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of fields in a row. Each field is filled once with one addition, so 10,000 additions for the largest market.',
      idea: [
        'Turn round and count the ways that lead to a field. You come there from above or from the left, so its number is the sum of these two.',
        'On a stall the number is 0, because nobody ever stands there. At the entrance it is 1, unless a stall is there.',
        'The edges need no rule of their own: what lies outside the market counts as 0. So a stall in the first row makes everything behind it 0 as well.',
      ],
      right: 'The last step to a free field comes from above or from the left, never from both. So every way is counted in exactly one of the two numbers. Row by row from the top, both of them are final before they are needed. A 0 on a stall takes out all ways across it and no others.',
      use: 'When you also want to see where the ways go, or need the numbers of all fields later.',
      views: { table: { type: 'grid', label: 'ways that lead to each field' } },
      *steps({ market }) {
        const done = reach(market), table = market.map((row) => Array(row.length).fill(''))
        const draw = (at, say, vars, tone = {}, lines = []) => ({ at, say, vars, table: { rows: table, ...names(market), tone: { gone: stallsOf(market), ...tone }, arrows: lines } })
        yield draw('begin', 'An empty table. The pale fields are the stalls. Rows and columns are counted from 0.', {})
        for (const r of upTo(market.length)) for (const c of upTo(market[0].length)) {
          table[r][c] = done[r][c]
          const from = [...(r ? [[r - 1, c]] : []), ...(c ? [[r, c - 1]] : [])], up = r ? done[r - 1][c] : null, back = c ? done[r][c - 1] : null, where = `Row ${r}, column ${c}:`
          if (market[r][c] === '#') yield draw('stall', `${where} a stall. Nobody gets here, so 0.`, { r, c }, { bad: [[r, c]] })
          else if (!r && !c) yield draw('first', 'The entrance is free. One way begins here.', { r, c }, { good: [[0, 0]] })
          else yield draw('add', `${where} ${up === null ? `only from the left, ${back}${back ? '' : '. Behind the stall nothing arrives'}` : back === null ? `only from above, ${up}${up ? '' : '. Below the stall nothing arrives'}` : `${up} from above and ${back} from the left make ${up + back}`}.`, { r, c }, { good: [[r, c]], pair: from }, from.map((q) => [q, [r, c]]))
        }
        const answer = done.at(-1).at(-1)
        yield draw('end', `The number at the exit is the answer: ${ways(answer)}.`, {}, { good: [[market.length - 1, market[0].length - 1]] })
        return answer
      },
      code: {
        python: `
def count_ways(market):
    rows, cols = len(market), len(market[0])
    table = [[0] * cols for _ in range(rows)]              #@ begin
    for r in range(rows):
        for c in range(cols):
            if market[r][c] == "#":
                continue                                   #@ stall
            if r == 0 and c == 0:
                table[r][c] = 1                            #@ first
            else:
                above = table[r - 1][c] if r > 0 else 0    #@ add
                left = table[r][c - 1] if c > 0 else 0     #@ add
                table[r][c] = above + left                 #@ add
    return table[-1][-1]                                   #@ end
`,
        js: `
function countWays(market) {
  const rows = market.length, cols = market[0].length;
  const table = market.map(() => new Array(cols).fill(0));   //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (market[r][c] === "#") continue;                  //@ stall
      if (r === 0 && c === 0) {
        table[r][c] = 1;                                   //@ first
      } else {
        const above = r > 0 ? table[r - 1][c] : 0;         //@ add
        const left = c > 0 ? table[r][c - 1] : 0;          //@ add
        table[r][c] = above + left;                        //@ add
      }
    }
  }
  return table[rows - 1][cols - 1];                        //@ end
}
`,
        java: `
class Solution {
  static long countWays(String[] market) {
    int rows = market.length, cols = market[0].length();
    long[][] table = new long[rows][cols];                 //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (market[r].charAt(c) == '#') continue;          //@ stall
        if (r == 0 && c == 0) {
          table[r][c] = 1;                                 //@ first
        } else {
          long above = r > 0 ? table[r - 1][c] : 0;        //@ add
          long left = c > 0 ? table[r][c - 1] : 0;         //@ add
          table[r][c] = above + left;                      //@ add
        }
      }
    }
    return table[rows - 1][cols - 1];                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long countWays(const vector<string>& market) {
  int rows = market.size(), cols = market[0].size();
  vector<vector<long long>> table(rows, vector<long long>(cols, 0));   //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (market[r][c] == '#') continue;                   //@ stall
      if (r == 0 && c == 0) {
        table[r][c] = 1;                                   //@ first
      } else {
        long long above = r > 0 ? table[r - 1][c] : 0;     //@ add
        long long left = c > 0 ? table[r][c - 1] : 0;      //@ add
        table[r][c] = above + left;                        //@ add
      }
    }
  }
  return table[rows - 1][cols - 1];                        //@ end
}
`,
      },
    },
    {
      id: 'one-row-of-counts',
      name: 'One row of counts is enough',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'r is the number of rows and c the number of fields in a row. The work is the same as with the table, but only 100 numbers are kept.',
      idea: [
        'To fill a row you need only the row above. So keep one line of numbers and write each new row over the old one, from left to right.',
        'Before a place is changed, it holds the number from above. The place on its left is new already. So on a free field add the left neighbour, and on a stall write a 0.',
        'Begin with a 1 in the first place and zeros elsewhere, as if you stood above the entrance. Then even the first row needs no rule of its own.',
      ],
      right: 'When place `c` has its turn, `line[c]` is the count of the field above and `line[c - 1]` the count of the field on the left. Their sum is the number of the table. On a stall the old number must go, because it belongs to the field above and would be added to the next ones.',
      use: 'The usual short answer, and a good habit: most tables that look only one row back can be folded like this.',
      views: { market: { type: 'grid', label: 'the market, # is a stall' }, line: { type: 'row', label: 'line: ways to each field of this row' } },
      *steps({ market }) {
        const C = market[0].length, line = Array(C).fill(0), map = market.map((row) => [...row].map((x) => (x === '#' ? '#' : '')))
        line[0] = 1
        const draw = (at, say, vars, here, tone = {}) => ({ at, say, vars, market: { rows: map, ...names(market), tone: { gone: stallsOf(market), ...(here ? { now: [here] } : {}) } }, line: { cells: line, tone } })
        yield draw('begin', 'Above the entrance stands one visitor, so the first place begins with 1. Rows and columns are counted from 0.', {}, null, { good: [0] })
        for (const r of upTo(market.length)) for (const c of upTo(C)) {
          const old = line[c]
          if (market[r][c] === '#') { line[c] = 0; yield draw('stall', `Row ${r}, column ${c}: a stall. ${old ? `The ${old} from above must go: write 0.` : 'Write 0.'}`, { r, c }, [r, c], { bad: [c] }) }
          else if (c) { line[c] += line[c - 1]; yield draw('add', `Row ${r}, column ${c}: ${old} from above plus ${line[c - 1]} from the left is ${line[c]}.`, { r, c }, [r, c], { good: [c], pair: [c - 1] }) }
          else yield draw([], `Row ${r}, column 0: nothing comes from the left. The ${old} from above stays.`, { r, c }, [r, c], { kept: [0] })
        }
        yield draw('end', `The last place belongs to the exit: ${ways(line[C - 1])}.`, {}, null, { good: [C - 1] })
        return line[C - 1]
      },
      code: {
        python: `
def count_ways(market):
    line = [1] + [0] * (len(market[0]) - 1)                #@ begin
    for row in market:
        for c, field in enumerate(row):
            if field == "#":
                line[c] = 0                                #@ stall
            elif c > 0:
                line[c] += line[c - 1]                     #@ add
    return line[-1]                                        #@ end
`,
        js: `
function countWays(market) {
  const cols = market[0].length;
  const line = new Array(cols).fill(0);
  line[0] = 1;                                             //@ begin
  for (const row of market) {
    for (let c = 0; c < cols; c++) {
      if (row[c] === "#") line[c] = 0;                     //@ stall
      else if (c > 0) line[c] += line[c - 1];              //@ add
    }
  }
  return line[cols - 1];                                   //@ end
}
`,
        java: `
class Solution {
  static long countWays(String[] market) {
    int cols = market[0].length();
    long[] line = new long[cols];
    line[0] = 1;                                           //@ begin
    for (String row : market) {
      for (int c = 0; c < cols; c++) {
        if (row.charAt(c) == '#') line[c] = 0;             //@ stall
        else if (c > 0) line[c] += line[c - 1];            //@ add
      }
    }
    return line[cols - 1];                                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long countWays(const vector<string>& market) {
  int cols = market[0].size();
  vector<long long> line(cols, 0);
  line[0] = 1;                                             //@ begin
  for (const string& row : market) {
    for (int c = 0; c < cols; c++) {
      if (row[c] == '#') line[c] = 0;                      //@ stall
      else if (c > 0) line[c] += line[c - 1];              //@ add
    }
  }
  return line[cols - 1];                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes a 1 on all edges',
      js: `
function countWays(market) {
  const table = market.map((row) => [...row].map(() => 0));
  for (let r = 0; r < market.length; r++) {
    for (let c = 0; c < market[0].length; c++) {
      if (market[r][c] === "#") continue;
      table[r][c] = r === 0 || c === 0 ? 1 : table[r - 1][c] + table[r][c - 1];
    }
  }
  return table[market.length - 1][market[0].length - 1];
}
`,
    },
    {
      name: 'Leaves the old number on a stall',
      js: `
function countWays(market) {
  const line = [1, ...new Array(market[0].length - 1).fill(0)];
  for (const row of market) {
    for (let c = 1; c < row.length; c++) {
      if (row[c] === "#") continue;
      line[c] += line[c - 1];
    }
  }
  return line[line.length - 1];
}
`,
    },
    {
      name: 'Gives up the row at a stall',
      js: `
function countWays(market) {
  const table = market.map((row) => [...row].map(() => 0));
  for (let r = 0; r < market.length; r++) {
    for (let c = 0; c < market[0].length; c++) {
      if (market[r][c] === "#") break;
      table[r][c] = r + c === 0 ? 1 : (r ? table[r - 1][c] : 0) + (c ? table[r][c - 1] : 0);
    }
  }
  return table[market.length - 1][market[0].length - 1];
}
`,
    },
    {
      name: 'Does not look at the two corners',
      js: `
function countWays(market) {
  const rows = market.length, cols = market[0].length;
  const table = market.map((row) => [...row].map(() => 0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const corner = r + c === 0 || r + c === rows + cols - 2;
      if (market[r][c] === "#" && !corner) continue;
      table[r][c] = r + c === 0 ? 1 : (r ? table[r - 1][c] : 0) + (c ? table[r][c - 1] : 0);
    }
  }
  return table[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Also steps across corners',
      js: `
function countWays(market) {
  const table = market.map((row) => [...row].map(() => 0));
  for (let r = 0; r < market.length; r++) {
    for (let c = 0; c < market[0].length; c++) {
      if (market[r][c] === "#") continue;
      table[r][c] = r + c === 0 ? 1 : (r ? table[r - 1][c] : 0) + (c ? table[r][c - 1] : 0) + (r && c ? table[r - 1][c - 1] : 0);
    }
  }
  return table[market.length - 1][market[0].length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Ones along the whole edge', text: 'In an empty grid one way leads to every field of the first row. With a stall in it that ends there: to the fields behind it no way leads, because you could only come from the left.', wrong: 'Writes a 1 on all edges', shows: { market: ['.#.'] } },
    { title: 'Skipping a stall in the single row', text: 'In a full table a stall keeps its 0. In the single row an old number stands there, the one of the field above. It has to be set to 0, or it flows on to the right and down.', wrong: 'Leaves the old number on a stall', shows: { market: ['...', '.#.', '...'] } },
    { title: 'Breaking off at a stall', text: 'With `break` in place of `continue` the rest of the row is never filled. But those fields can be reached from above.', wrong: 'Gives up the row at a stall', shows: { market: ['..', '#.'] } },
    { title: 'Forgetting the corners', text: 'A stall at the entrance or at the exit makes the answer 0. Who writes the 1 at the start before looking, counts ways that nobody can walk.', wrong: 'Does not look at the two corners', shows: { market: ['#.', '..'] } },
  ],
  questions: [
    { q: 'Is there a formula, as for the empty grid?', a: 'Not for stalls in any place. With very few stalls in a huge grid you can count the ways for the empty grid and take away those that run into a stall, sorted by the first stall they hit. For many stalls the table is shorter and faster.' },
    { q: 'What if steps to the left and up are allowed too?', a: 'Then you could walk in circles, and there would be no end to the ways. You would have to ask for ways that enter no field twice, and for these no fast method is known.' },
    { q: 'How do I find only whether there is a way?', a: 'The same table with yes and no in place of numbers: a free field is reached if the one above or the one on the left is reached. Then nothing can become too large.' },
    { q: 'Which order of the fields is allowed?', a: 'Every order in which the field above and the field on the left come first: row by row, column by column, or along the diagonals. They all give the same numbers.' },
  ],
  related: ['ways-through-a-grid', 'ways-around-a-few-blocked-cells', 'cheapest-way-through-a-grid'],
}
