const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const names = (rows) => ({ top: upTo(rows[0].length), left: upTo(rows.length) })
const arrows = (path) => path.slice(1).map((q, i) => [path[i], q])
const beside = (c, cols) => [c - 1, c, c + 1].filter((x) => x >= 0 && x < cols)
const both = (eggs, r, a, b) => (a === b ? eggs[r][a] : eggs[r][a] + eggs[r][b])
// Two children on the slope: the first one, the second one, and where they share a field
const two = (first, second) => {
  const at = ([r, c]) => `${r},${c}`, one = new Set(first.map(at)), other = new Set(second.map(at))
  return { pair: first.filter((q) => !other.has(at(q))), now: second.filter((q) => !one.has(at(q))), good: first.filter((q) => other.has(at(q))) }
}
// The most eggs for each pair of columns, row after row from the top. -1 where nobody can be
const fromAbove = (eggs) => {
  const cols = eggs[0].length, all = [upTo(cols).map((a) => upTo(cols).map((b) => (a === 0 && b === cols - 1 ? both(eggs, 0, a, b) : -1)))]
  for (let r = 1; r < eggs.length; r++) {
    const next = upTo(cols).map(() => Array(cols).fill(-1))
    all.at(-1).forEach((line, a) => line.forEach((sum, b) => { if (sum >= 0) for (const x of beside(a, cols)) for (const y of beside(b, cols)) next[x][y] = Math.max(next[x][y], sum + both(eggs, r, x, y)) }))
    all.push(next)
  }
  return all
}
// The two ways that lead to the best pair of the last row, read backwards from the tables
const backwards = (eggs, all) => {
  let [a, b] = placeOf(all.at(-1), top(all.at(-1)))
  const first = [[eggs.length - 1, a]], second = [[eggs.length - 1, b]], cols = eggs[0].length
  for (let r = eggs.length - 1; r > 0; r--) {
    const before = all[r][a][b] - both(eggs, r, a, b);
    [a, b] = beside(a, cols).flatMap((x) => beside(b, cols).map((y) => [x, y])).find(([x, y]) => all[r - 1][x][y] === before)
    first.unshift([r - 1, a]); second.unshift([r - 1, b])
  }
  return [first, second]
}
const top = (table) => Math.max(...table.flat())
const placeOf = (table, v) => { const a = table.findIndex((line) => line.includes(v)); return [a, table[a].indexOf(v)] }

export default {
  rank: 20017,
  title: 'Two walkers collect in one grid',
  also: ['cherry pickup', 'two robots in a grid', 'two paths with the largest sum'],
  level: 'hard',
  sections: ['matrices'],
  parts: { 'dp-grids': 'two-at-once', matrices: 'paths-and-distances' },
  tags: ['dynamic programming', 'matrix', 'memoization', 'recursion'],
  topics: [],
  about: 'Two children go down a slope from its two upper corners and collect eggs. Each egg counts once. Find the most they can bring home.',

  task: [
    'Eggs are hidden on a slope that is divided into fields: `eggs[r][c]` of them lie in row `r` and column `c`. One child starts at the upper left corner, the other one at the upper right corner.',
    'In every step both go down to the next row, either straight or slantwise to the left or right, until they reach the last row. Nobody leaves the slope at the sides.',
    'Each child takes all eggs from the fields it steps on, the first and the last one too. When both stand on the same field, its eggs are still there only once. Return the most eggs they can collect together.',
  ],
  call: {
    name: 'mostEggs',
    takes: { eggs: { type: 'int[][]', label: 'Eggs on each field', min: 0, max: 1000, least: 1, upTo: 60, most: 4 } },
    gives: 'int',
    valid({ eggs }) {
      if (!eggs[0].length || eggs.some((row) => row.length !== eggs[0].length)) return 'All rows of the slope need the same number of fields, at least one.'
      if (eggs[0].length > 60) return 'At most 60 fields in a row, please.'
    },
  },
  examples: [
    { in: { eggs: [[2, 0, 2, 1], [1, 0, 4, 0], [2, 1, 2, 4], [4, 7, 0, 0]] }, out: 23, why: 'The first child takes 2 + 1 + 2 + 4 = 9 along the left edge, the second one 1 + 4 + 2 + 7 = 14. If the first child took the 7 for its own best way of 12, the second one would find only 10.' },
    { in: { eggs: [[5], [3], [4]] }, out: 12, why: 'With one column both children go the same way from start to end. Every field counts once: 5 + 3 + 4.' },
    { in: { eggs: [[3, 8, 2]] }, out: 5, why: 'There is only one row, so nobody takes a step. The children stand in the corners, and the 8 stays where it is.' },
  ],
  limits: [
    { is: '1 to 60 rows and 1 to 60 columns', so: 'In each row there are at most 3,600 pairs of columns. But the pairs of ways have more than 50 digits.' },
    { is: '0 to 1,000 eggs on a field', so: 'Two children on 60 rows find at most 120,000 eggs.' },
  ],
  hints: [
    'The best way for one child alone can spoil the best way for the other one. What has to be decided together?',
    'Both children are always in the same row. Forget how they came there. Which two numbers still matter for the rest of the way?',
    'Keep the most eggs for each pair of columns. Each child has three steps, so how many pairs of columns in the next row can follow on one pair?',
  ],
  asks: {
    views: { eggs: { type: 'grid', label: 'eggs on each field' } },
    *steps({ eggs }) {
      const draw = (say, first = [], second = [], tone) => ({ say, eggs: { rows: eggs, ...names(eggs), tone: tone ?? two(first, second), arrows: [...arrows(first), ...arrows(second)] } })
      yield draw('One child starts at the upper left, the other one at the upper right. Both stand on eggs already.', [[0, 0]], [[0, 3]])
      yield draw('With each step both go down one row, straight or slantwise. From the left edge there are only two steps.', [[0, 0], [1, 1]], [[0, 3], [1, 2]])
      yield draw('Here both end on the 7. These eggs are there only once, so this pair of ways brings 2 + 1 + 2 + 1 + 4 + 2 + 7 = 19.', [[0, 0], [1, 0], [2, 0], [3, 1]], [[0, 3], [1, 2], [2, 2], [3, 1]])
      yield draw('A step to the side or two rows at once are not allowed.', [[0, 0], [0, 1]], [[0, 3], [2, 2]], { bad: [[0, 1], [2, 2]] })
      yield draw('This is the best: 9 eggs for the first child and 14 for the second one. Return 23.', [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 3], [1, 2], [2, 2], [3, 1]])
    },
  },
  hidden: [
    { name: 'A single field', in: { eggs: [[6]] }, breaks: 'Counting for each child alone. Both stand on the same field from the start, and its 6 eggs are there only once.', catches: ['Counts a shared field twice'] },
    { name: 'One row, treasure in the middle', in: { eggs: [[1, 9, 2]] }, breaks: 'Starting with every pair of columns. The children stand in the corners and never get to the 9.', catches: ['Lets the children start anywhere'] },
    { name: 'Two columns', in: { eggs: [[1, 1], [0, 8], [6, 0]] }, breaks: 'Code that expects a free column between the children. Here each one has all steps that exist.' },
    { name: 'A narrow pass', in: { eggs: [[1, 0, 1], [0, 9, 0], [1, 0, 1]] }, breaks: 'Counting the 9 for each child. The best way of both leads through the middle, but its eggs are there only once.', catches: ['Counts a shared field twice'] },
    { name: 'Only one field is worth it', in: { eggs: [[0], [7]] }, breaks: 'Code that never lets both children stand on one field. With a single column they have no other choice.', catches: ['Never lets the children meet'] },
    { name: 'Good for one, bad for two', in: { eggs: [[1, 0, 0], [5, 6, 0]] }, breaks: 'Sending one child after the other. The first one goes for the 6, and then nothing is left within reach of the second.', catches: ['Sends one child after the other'] },
    { name: 'The first takes too much', in: { eggs: [[1, 0, 3], [3, 5, 0], [4, 0, 0]] }, breaks: 'The same over two steps. The first child alone does best with 5 and 4, but together 3 and 4 for it and the 5 for the other bring more.', catches: ['Sends one child after the other'] },
    { name: 'They part and turn', in: { eggs: [[1, 0, 0, 1], [6, 0, 6, 0], [0, 7, 0, 7]] }, breaks: 'Moving both children in the same direction. Here one goes straight while the other one goes slantwise.', catches: ['Moves both the same way'] },
    { name: 'Everything on the right', in: { eggs: [[1, 0, 0, 1], [0, 0, 6, 7]] }, breaks: 'A column of −1. In some languages that is the last column, so a child leaves on the left and comes in on the right.', catches: ['Walks out on one side and in on the other'] },
    { name: 'Largest size, one lane of eggs', size: 60, make: (r, n) => ({ eggs: r.list(n, () => r.list(n, (c) => (c === n >> 1 ? 1000 : 0))) }), want: () => 31000, breaks: 'Counting the lane twice when both reach it. One child gets there halfway down, and after that the other one cannot add anything.', catches: ['Counts a shared field twice', 'every-pair-of-ways'] },
    { name: 'Largest size, full of eggs', size: 60, make: (r, n) => ({ eggs: r.list(n, () => Array(n).fill(1000)) }), want: () => 120000, breaks: 'Trying every pair of ways. All are equally good here, so nothing can be skipped.', catches: ['every-pair-of-ways'] },
    { name: 'Largest size, two lanes of eggs', size: 60, make: (r, n) => ({ eggs: r.list(n, () => r.list(n, (c) => (c === 29 ? 900 : c === 31 ? 1000 : 0))) }), want: () => 59900, breaks: 'Sending one child after the other. The first one crosses over to the richer lane, and then the second one has to cross as well.', catches: ['Sends one child after the other', 'every-pair-of-ways'] },
    { name: 'Largest size, by chance', size: 60, make: 'random', breaks: 'Moving both in the same direction, which leaves only three steps in each row. Nine are possible.', catches: ['Moves both the same way', 'every-pair-of-ways'] },
  ],
  random: (r, n) => { const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 4); return { eggs: r.list(rows, () => r.ints(cols, 0, n ? r.pick([9, 200, 1000]) : 9)) } },

  approaches: [
    {
      id: 'every-pair-of-ways',
      name: 'Try every pair of ways',
      time: 'O(9^r)', space: 'O(r)',
      cost: 'r is the number of rows. Each child has up to three steps, which makes nine pairs of steps in every row. With 12 rows that is already about 31 billion pairs of ways.',
      idea: [
        'Move both children at the same time, one row after the other. In each row count the eggs under their feet, only once if they share a field, and then try all nine ways in which the two can go on.',
        'Every try comes back with the most eggs for the rows below. Add what lies here to the best of them.',
      ],
      right: 'Any pair of ways is one choice of two steps per row, and the function goes through all these choices together. Because both are in the same row at the same time, it always sees whether they share a field, which two separate walks could not know.',
      use: 'For up to 7 or 8 rows, and as the starting point for the next way, where only a memory is added.',
      views: { eggs: { type: 'grid', label: 'eggs on each field' } },
      *steps({ eggs }) {
        const rows = eggs.length, cols = eggs[0].length, first = [], second = []
        let best = -1, tried = 0
        const draw = (at, say, vars, one = [], other = []) => ({ at, say, vars, eggs: { rows: eggs, ...names(eggs), tone: two(one, other), arrows: [...arrows(one), ...arrows(other)] } })
        yield draw('start', 'Both children start in the upper corners and always go down together.', {}, [[0, 0]], [[0, cols - 1]])
        function* walk(r, a, b, sum) {
          first.push([r, a]); second.push([r, b]); sum += both(eggs, r, a, b)
          if (r === rows - 1) {
            tried++
            if (sum > best) {
              best = sum
              const shared = first.filter(([, c], i) => c === second[i][1]).length
              yield draw(rows > 1 ? ['here', 'below'] : 'here', `Pair ${tried} of ways: ${sum} eggs${shared ? `, with ${shared === 1 ? 'one shared field' : `${shared} shared fields`} counted once` : ''}. ${tried === 1 ? 'The first one to compare with.' : 'More than all before.'}`, { tried, best }, [...first], [...second])
            }
          } else for (const x of beside(a, cols)) for (const y of beside(b, cols)) yield* walk(r + 1, x, y, sum)
          first.pop(); second.pop()
        }
        yield* walk(0, 0, cols - 1, 0)
        yield draw('start', `${tried === 1 ? 'There is only this one pair of ways' : `All ${tried} pairs of ways are tried`}. The most is ${best} eggs.`, { tried, best })
        return best
      },
      code: {
        python: `
def most_eggs(eggs):
    rows, cols = len(eggs), len(eggs[0])

    def best_from(r, a, b):
        here = eggs[r][a] + (eggs[r][b] if a != b else 0)  #@ here
        if r == rows - 1:
            return here
        below = 0
        for x in range(max(0, a - 1), min(cols, a + 2)):   #@ below
            for y in range(max(0, b - 1), min(cols, b + 2)):   #@ below
                below = max(below, best_from(r + 1, x, y))   #@ below
        return here + below

    return best_from(0, 0, cols - 1)                       #@ start
`,
        js: `
function mostEggs(eggs) {
  const rows = eggs.length, cols = eggs[0].length;
  function bestFrom(r, a, b) {
    const here = eggs[r][a] + (a !== b ? eggs[r][b] : 0);  //@ here
    if (r === rows - 1) return here;
    let below = 0;
    for (let x = Math.max(0, a - 1); x <= Math.min(cols - 1, a + 1); x++) {     //@ below
      for (let y = Math.max(0, b - 1); y <= Math.min(cols - 1, b + 1); y++) {   //@ below
        below = Math.max(below, bestFrom(r + 1, x, y));    //@ below
      }
    }
    return here + below;
  }
  return bestFrom(0, 0, cols - 1);                         //@ start
}
`,
        java: `
class Solution {
  static int mostEggs(int[][] eggs) {
    return bestFrom(eggs, 0, 0, eggs[0].length - 1);       //@ start
  }

  static int bestFrom(int[][] eggs, int r, int a, int b) {
    int cols = eggs[0].length;
    int here = eggs[r][a] + (a != b ? eggs[r][b] : 0);     //@ here
    if (r == eggs.length - 1) return here;
    int below = 0;
    for (int x = Math.max(0, a - 1); x <= Math.min(cols - 1, a + 1); x++) {     //@ below
      for (int y = Math.max(0, b - 1); y <= Math.min(cols - 1, b + 1); y++) {   //@ below
        below = Math.max(below, bestFrom(eggs, r + 1, x, y));   //@ below
      }
    }
    return here + below;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<vector<int>>& eggs, int r, int a, int b) {
  int rows = eggs.size(), cols = eggs[0].size();
  int here = eggs[r][a] + (a != b ? eggs[r][b] : 0);       //@ here
  if (r == rows - 1) return here;
  int below = 0;
  for (int x = max(0, a - 1); x <= min(cols - 1, a + 1); x++) {     //@ below
    for (int y = max(0, b - 1); y <= min(cols - 1, b + 1); y++) {   //@ below
      below = max(below, bestFrom(eggs, r + 1, x, y));     //@ below
    }
  }
  return here + below;
}

int mostEggs(const vector<vector<int>>& eggs) {
  return bestFrom(eggs, 0, 0, eggs[0].size() - 1);         //@ start
}
`,
      },
    },
    {
      id: 'remember-each-pair',
      name: 'Remember the answer for each pair of places',
      time: 'O(r · c²)', space: 'O(r · c²)', growth: false,
      cost: 'r is the number of rows and c the number of columns. There are at most r · c² places for the two children, and each one is worked out once from nine others: below 2 million looks for 60 by 60.',
      idea: [
        'The same two places in the same row come up again and again, reached in different ways. The eggs still to be found below are the same each time.',
        'So write the result down when it is known for the first time, under row, first column and second column. When the children stand there again, look it up and do not walk any further.',
      ],
      right: 'What can be collected from here on depends only on the row and the two columns. Eggs taken higher up cannot be taken again, since nobody ever goes back up. So a remembered number is right for every way that leads to this pair.',
      use: 'When the recursion is already there. It also visits only pairs that can really be reached.',
      views: { eggs: { type: 'grid', label: 'eggs on each field' }, known: { type: 'grid', label: 'known here: first down, second across' } },
      *steps({ eggs }) {
        const rows = eggs.length, cols = eggs[0].length, known = eggs.map(() => upTo(cols).map(() => Array(cols).fill('')))
        let again = 0, found = 0
        const draw = (at, say, r, a, b, tone = {}) => ({ at, say, vars: { row: r, known: found, 'looked up': again }, eggs: { rows: eggs, ...names(eggs), tone: two([[r, a]], [[r, b]]) }, known: { rows: known[r], top: upTo(cols), left: upTo(cols), tone } })
        yield draw('start', 'Ask for the upper corners. Before that can be answered, all pairs below them have to be asked. Rows and columns are counted from 0.', 0, 0, cols - 1)
        function* ask(r, a, b) {
          if (known[r][a][b] !== '') { again++; return known[r][a][b] }
          const here = both(eggs, r, a, b)
          let below = 0, hits = -again, pairs = 0
          if (r < rows - 1) for (const x of beside(a, cols)) for (const y of beside(b, cols)) { pairs++; below = Math.max(below, yield* ask(r + 1, x, y)) }
          hits += again
          known[r][a][b] = here + below; found++
          if (r < rows - 1 || rows === 1) yield draw(['ask', 'store', ...(hits ? ['known'] : [])], `Row ${r}, columns ${a} and ${b}: ${a === b ? `${here} here, once` : `${eggs[r][a]} + ${eggs[r][b]} here`}${pairs ? `. The best of ${pairs} ${pairs === 1 ? 'pair' : 'pairs'} below brings ${below}` : ''}. Write down ${here + below}.`, r, a, b, { good: [[a, b]] })
          return known[r][a][b]
        }
        const answer = yield* ask(0, 0, cols - 1)
        yield draw('start', `Only ${found} ${found === 1 ? 'pair was' : 'pairs were'} worked out, and ${again} ${again === 1 ? 'question was' : 'questions were'} answered from memory. The corners give ${answer}.`, 0, 0, cols - 1, { good: [[0, cols - 1]] })
        return answer
      },
      code: {
        python: `
def most_eggs(eggs):
    rows, cols = len(eggs), len(eggs[0])
    known = {}

    def best_from(r, a, b):
        if r == rows:
            return 0
        if (r, a, b) in known:                             #@ known
            return known[r, a, b]                          #@ known
        here = eggs[r][a] + (eggs[r][b] if a != b else 0)
        below = 0
        for x in range(max(0, a - 1), min(cols, a + 2)):   #@ ask
            for y in range(max(0, b - 1), min(cols, b + 2)):   #@ ask
                below = max(below, best_from(r + 1, x, y))   #@ ask
        known[r, a, b] = here + below                      #@ store
        return here + below

    return best_from(0, 0, cols - 1)                       #@ start
`,
        js: `
function mostEggs(eggs) {
  const rows = eggs.length, cols = eggs[0].length;
  const line = () => new Array(cols).fill(-1);
  const known = eggs.map(() => Array.from({ length: cols }, line));
  function bestFrom(r, a, b) {
    if (r === rows) return 0;
    if (known[r][a][b] >= 0) return known[r][a][b];        //@ known
    const here = eggs[r][a] + (a !== b ? eggs[r][b] : 0);
    let below = 0;
    for (let x = Math.max(0, a - 1); x <= Math.min(cols - 1, a + 1); x++) {     //@ ask
      for (let y = Math.max(0, b - 1); y <= Math.min(cols - 1, b + 1); y++) {   //@ ask
        below = Math.max(below, bestFrom(r + 1, x, y));    //@ ask
      }
    }
    known[r][a][b] = here + below;                         //@ store
    return here + below;
  }
  return bestFrom(0, 0, cols - 1);                         //@ start
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostEggs(int[][] eggs) {
    int rows = eggs.length, cols = eggs[0].length;
    int[][][] known = new int[rows][cols][cols];
    for (int[][] table : known) for (int[] line : table) Arrays.fill(line, -1);
    return bestFrom(eggs, known, 0, 0, cols - 1);          //@ start
  }

  static int bestFrom(int[][] eggs, int[][][] known, int r, int a, int b) {
    if (r == eggs.length) return 0;
    if (known[r][a][b] >= 0) return known[r][a][b];        //@ known
    int cols = eggs[0].length, below = 0;
    int here = eggs[r][a] + (a != b ? eggs[r][b] : 0);
    for (int x = Math.max(0, a - 1); x <= Math.min(cols - 1, a + 1); x++) {     //@ ask
      for (int y = Math.max(0, b - 1); y <= Math.min(cols - 1, b + 1); y++) {   //@ ask
        below = Math.max(below, bestFrom(eggs, known, r + 1, x, y));   //@ ask
      }
    }
    known[r][a][b] = here + below;                         //@ store
    return here + below;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Table = vector<vector<int>>;

int bestFrom(const Table& eggs, vector<Table>& known, int r, int a, int b) {
  int rows = eggs.size(), cols = eggs[0].size();
  if (r == rows) return 0;
  if (known[r][a][b] >= 0) return known[r][a][b];          //@ known
  int here = eggs[r][a] + (a != b ? eggs[r][b] : 0), below = 0;
  for (int x = max(0, a - 1); x <= min(cols - 1, a + 1); x++) {     //@ ask
    for (int y = max(0, b - 1); y <= min(cols - 1, b + 1); y++) {   //@ ask
      below = max(below, bestFrom(eggs, known, r + 1, x, y));   //@ ask
    }
  }
  known[r][a][b] = here + below;                           //@ store
  return here + below;
}

int mostEggs(const vector<vector<int>>& eggs) {
  int rows = eggs.size(), cols = eggs[0].size();
  vector<Table> known(rows, Table(cols, vector<int>(cols, -1)));
  return bestFrom(eggs, known, 0, 0, cols - 1);            //@ start
}
`,
      },
    },
    {
      id: 'pairs-row-by-row',
      name: 'A table of pairs, row by row',
      time: 'O(r · c²)', space: 'O(c²)', growth: false,
      cost: 'r is the number of rows and c the number of columns. In each row every reachable pair goes on in nine ways at most, and only the table of the current row is kept.',
      idea: [
        'Go down row by row and keep one small table. Its line is the column of the first child, its column that of the second child, and the number is the most eggs both can have together by now.',
        'In the first row only one pair is possible: the two corners. All others get −1, which means that nobody can be there.',
        'From every possible pair go on in all nine ways and write into the table of the next row, keeping the larger number. On the diagonal of the table both children stand on the same field, so there the eggs are added once.',
      ],
      right: 'Two children who stand on the same pair of fields can go on in exactly the same ways, whatever they did before. So of all pairs of ways that lead there, only the one with the most eggs can still become the best. The −1 makes sure that no way begins at a place the children cannot have reached.',
      use: 'The usual answer. It works for everything that moves in step: two cars, two fingers, two pointers in two texts.',
      views: { eggs: { type: 'grid', label: 'eggs on each field' }, best: { type: 'grid', label: 'most so far: first child down, second across' } },
      *steps({ eggs }) {
        const rows = eggs.length, cols = eggs[0].length, all = fromAbove(eggs), place = { top: upTo(cols), left: upTo(cols) }
        const draw = (at, say, vars, map, table, tone = {}, ways = []) => ({ at, say, vars, eggs: { rows: eggs, ...names(eggs), tone: map, arrows: ways.flatMap(arrows) }, best: { rows: table.map((line) => line.map((x) => (x < 0 ? '–' : x))), ...place, tone } })
        yield draw('begin', `Rows and columns are counted from 0. In row 0 only the corners are possible. ${cols === 1 ? 'Both are the same field' : `That is line 0, column ${cols - 1}`}, and ${both(eggs, 0, 0, cols - 1)} eggs lie there.`, { row: 0 }, two([[0, 0]], [[0, cols - 1]]), all[0], { good: [[0, cols - 1]] })
        let met = false
        for (let r = 1; r < rows; r++) {
          const old = all[r - 1], now = all[r], can = upTo(cols).flatMap((a) => upTo(cols).filter((b) => now[a][b] >= 0).map((b) => [a, b])), before = can.length && old.flat().filter((x) => x >= 0).length
          const firsts = [...new Set(can.map(([a]) => a))], seconds = [...new Set(can.map(([, b]) => b))], span = (list) => (list.length === 1 ? `in column ${list[0]}` : `in columns ${Math.min(...list)} ${list.length === 2 ? 'and' : 'to'} ${Math.max(...list)}`)
          yield draw(['each', 'go'], `Row ${r}: from ${before === 1 ? 'the one pair' : `${before} pairs`} above, the first child can now be ${span(firsts)}, the second one ${span(seconds)}.`, { row: r }, two(firsts.map((c) => [r, c]), seconds.map((c) => [r, c])), now, { now: can })
          const same = can.filter(([a, b]) => a === b)
          if (same.length && !met) { met = true; const [a] = same[0]; yield draw('go', `On the diagonal both stand on one field. For columns ${a} and ${a} the ${eggs[r][a]} of that field ${eggs[r][a] === 1 ? 'is' : 'are'} added once.`, { row: r }, { good: same.map(([c]) => [r, c]) }, now, { pair: same }) }
          const most = top(now), [a, b] = placeOf(now, most), here = both(eggs, r, a, b)
          yield draw('go', `Row ${r} has its best pair in columns ${a} and ${b}: ${a === b ? `${here}, counted once,` : `${eggs[r][a]} + ${eggs[r][b]}`} here on top of ${most - here} make ${most}. ${most - here < top(old) ? `The ${top(old)} that led above did not win.` : r < rows - 1 ? 'The other pairs stay in the race.' : ''}`.trimEnd(), { row: r, most }, two([[r, a]], [[r, b]]), now, { good: [[a, b]] })
        }
        const answer = top(all.at(-1)), ways = backwards(eggs, all)
        yield draw('end', `Below the last row nothing comes. The largest number in the table is ${answer}.${rows > 1 ? ' These two ways lead to it.' : ''}`, { most: answer }, two(...ways), all.at(-1), { good: [placeOf(all.at(-1), answer)] }, ways)
        return answer
      },
      code: {
        python: `
def most_eggs(eggs):
    cols = len(eggs[0])
    best = [[-1] * cols for _ in range(cols)]              #@ begin
    best[0][cols - 1] = eggs[0][0] + (eggs[0][-1] if cols > 1 else 0)   #@ begin
    for row in eggs[1:]:                                   #@ each
        following = [[-1] * cols for _ in range(cols)]
        for a in range(cols):
            for b in range(cols):
                if best[a][b] < 0:
                    continue
                for x in range(max(0, a - 1), min(cols, a + 2)):
                    for y in range(max(0, b - 1), min(cols, b + 2)):
                        here = row[x] + (row[y] if x != y else 0)   #@ go
                        if best[a][b] + here > following[x][y]:   #@ go
                            following[x][y] = best[a][b] + here   #@ go
        best = following
    return max(map(max, best))                             #@ end
`,
        js: `
function mostEggs(eggs) {
  const cols = eggs[0].length, last = cols - 1;
  const blank = () => Array.from({ length: cols }, () => new Array(cols).fill(-1));
  let best = blank();                                      //@ begin
  best[0][last] = eggs[0][0] + (last ? eggs[0][last] : 0);   //@ begin
  for (let r = 1; r < eggs.length; r++) {                  //@ each
    const next = blank();
    for (let a = 0; a < cols; a++) {
      for (let b = 0; b < cols; b++) {
        if (best[a][b] < 0) continue;
        for (let x = Math.max(0, a - 1); x <= Math.min(last, a + 1); x++) {
          for (let y = Math.max(0, b - 1); y <= Math.min(last, b + 1); y++) {
            const here = eggs[r][x] + (x !== y ? eggs[r][y] : 0);   //@ go
            next[x][y] = Math.max(next[x][y], best[a][b] + here);   //@ go
          }
        }
      }
    }
    best = next;
  }
  return Math.max(...best.map((line) => Math.max(...line)));   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostEggs(int[][] eggs) {
    int cols = eggs[0].length, last = cols - 1, most = 0;
    int[][] best = blank(cols);                            //@ begin
    best[0][last] = eggs[0][0] + (last > 0 ? eggs[0][last] : 0);   //@ begin
    for (int r = 1; r < eggs.length; r++) {                //@ each
      int[][] next = blank(cols);
      for (int a = 0; a < cols; a++) {
        for (int b = 0; b < cols; b++) {
          if (best[a][b] < 0) continue;
          for (int x = Math.max(0, a - 1); x <= Math.min(last, a + 1); x++) {
            for (int y = Math.max(0, b - 1); y <= Math.min(last, b + 1); y++) {
              int here = eggs[r][x] + (x != y ? eggs[r][y] : 0);   //@ go
              next[x][y] = Math.max(next[x][y], best[a][b] + here);   //@ go
            }
          }
        }
      }
      best = next;
    }
    for (int[] line : best) for (int sum : line) most = Math.max(most, sum);   //@ end
    return most;                                           //@ end
  }

  static int[][] blank(int cols) {
    int[][] table = new int[cols][cols];
    for (int[] line : table) Arrays.fill(line, -1);
    return table;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEggs(const vector<vector<int>>& eggs) {
  int rows = eggs.size(), cols = eggs[0].size(), last = cols - 1, most = 0;
  const vector<vector<int>> blank(cols, vector<int>(cols, -1));
  vector<vector<int>> best = blank;                        //@ begin
  best[0][last] = eggs[0][0] + (last ? eggs[0][last] : 0);   //@ begin
  for (int r = 1; r < rows; r++) {                         //@ each
    vector<vector<int>> following = blank;
    for (int a = 0; a < cols; a++) {
      for (int b = 0; b < cols; b++) {
        if (best[a][b] < 0) continue;
        for (int x = max(0, a - 1); x <= min(last, a + 1); x++) {
          for (int y = max(0, b - 1); y <= min(last, b + 1); y++) {
            int here = eggs[r][x] + (x != y ? eggs[r][y] : 0);   //@ go
            following[x][y] = max(following[x][y], best[a][b] + here);   //@ go
          }
        }
      }
    }
    best = following;
  }
  for (const auto& line : best) for (int sum : line) most = max(most, sum);   //@ end
  return most;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sends one child after the other',
      js: `
function mostEggs(eggs) {
  const left = eggs.map((row) => row.slice()), rows = eggs.length, cols = eggs[0].length;
  let total = 0;
  for (const start of [0, cols - 1]) {
    const best = left.map((row) => row.map(() => -Infinity));
    best[0][start] = left[0][start];
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < cols; c++) best[r][c] = left[r][c] + Math.max(best[r - 1][c - 1] ?? -Infinity, best[r - 1][c], best[r - 1][c + 1] ?? -Infinity);
    }
    let c = best[rows - 1].indexOf(Math.max(...best[rows - 1]));
    total += best[rows - 1][c];
    for (let r = rows - 1; r >= 0; r--) {
      const before = best[r][c] - left[r][c];
      left[r][c] = 0;
      if (r) c = [c - 1, c, c + 1].find((x) => best[r - 1][x] === before);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Counts a shared field twice',
      js: `
function mostEggs(eggs) {
  const cols = eggs[0].length;
  const alone = (start) => {
    let best = new Array(cols).fill(-Infinity);
    best[start] = eggs[0][start];
    for (let r = 1; r < eggs.length; r++) best = best.map((x, c) => eggs[r][c] + Math.max(best[c - 1] ?? -Infinity, x, best[c + 1] ?? -Infinity));
    return Math.max(...best);
  };
  return alone(0) + alone(cols - 1);
}
`,
    },
    {
      name: 'Lets the children start anywhere',
      js: `
function mostEggs(eggs) {
  const cols = eggs[0].length;
  let best = Array.from({ length: cols }, () => new Array(cols).fill(0));
  for (const row of eggs) {
    const next = Array.from({ length: cols }, () => new Array(cols).fill(0));
    for (let a = 0; a < cols; a++) for (let b = 0; b < cols; b++) {
      for (let x = Math.max(0, a - 1); x <= Math.min(cols - 1, a + 1); x++) {
        for (let y = Math.max(0, b - 1); y <= Math.min(cols - 1, b + 1); y++) next[x][y] = Math.max(next[x][y], best[a][b] + row[x] + (x === y ? 0 : row[y]));
      }
    }
    best = next;
  }
  return Math.max(...best.flat());
}
`,
    },
    {
      name: 'Moves both the same way',
      js: `
function mostEggs(eggs) {
  const rows = eggs.length, cols = eggs[0].length;
  let best = Array.from({ length: cols }, () => new Array(cols).fill(-Infinity));
  best[0][cols - 1] = eggs[0][0] + (cols > 1 ? eggs[0][cols - 1] : 0);
  for (let r = 1; r < rows; r++) {
    const next = best.map((line) => line.map(() => -Infinity));
    for (let a = 0; a < cols; a++) for (let b = 0; b < cols; b++) for (const d of [-1, 0, 1]) {
      const x = a + d, y = b + d;
      if (x >= 0 && y >= 0 && x < cols && y < cols) next[x][y] = Math.max(next[x][y], best[a][b] + eggs[r][x] + (x === y ? 0 : eggs[r][y]));
    }
    best = next;
  }
  return Math.max(...best.flat());
}
`,
    },
    {
      name: 'Never lets the children meet',
      js: `
function mostEggs(eggs) {
  const rows = eggs.length, cols = eggs[0].length;
  let best = Array.from({ length: cols }, () => new Array(cols).fill(-Infinity));
  best[0][cols - 1] = eggs[0][0] + (cols > 1 ? eggs[0][cols - 1] : 0);
  for (let r = 1; r < rows; r++) {
    const next = best.map((line) => line.map(() => -Infinity));
    for (let a = 0; a < cols; a++) for (let b = 0; b < cols; b++) {
      for (let x = Math.max(0, a - 1); x <= Math.min(cols - 1, a + 1); x++) {
        for (let y = Math.max(0, b - 1); y <= Math.min(cols - 1, b + 1); y++) if (x !== y) next[x][y] = Math.max(next[x][y], best[a][b] + eggs[r][x] + eggs[r][y]);
      }
    }
    best = next;
  }
  return Math.max(0, ...best.flat());
}
`,
    },
    {
      name: 'Walks out on one side and in on the other',
      js: `
function mostEggs(eggs) {
  const rows = eggs.length, cols = eggs[0].length;
  let best = Array.from({ length: cols }, () => new Array(cols).fill(-Infinity));
  best[0][cols - 1] = eggs[0][0] + (cols > 1 ? eggs[0][cols - 1] : 0);
  for (let r = 1; r < rows; r++) {
    const next = best.map((line) => line.map(() => -Infinity));
    for (let a = 0; a < cols; a++) for (let b = 0; b < cols; b++) for (const d of [-1, 0, 1]) for (const e of [-1, 0, 1]) {
      const x = (a + d + cols) % cols, y = (b + e + cols) % cols;
      next[x][y] = Math.max(next[x][y], best[a][b] + eggs[r][x] + (x === y ? 0 : eggs[r][y]));
    }
    best = next;
  }
  return Math.max(...best.flat());
}
`,
    },
  ],
  mistakes: [
    { title: 'One child after the other', text: 'The best way for the first child may take a field that the second one needs more, while the first could have gone elsewhere at a small loss. Both have to be planned at the same time.', wrong: 'Sends one child after the other', shows: { eggs: [[2, 0, 2, 1], [1, 0, 4, 0], [2, 1, 2, 4], [4, 7, 0, 0]] } },
    { title: 'Adding two best ways', text: 'If each child gets its own best way and the sums are added, a shared field is counted twice. Its eggs exist only once.', wrong: 'Counts a shared field twice', shows: { eggs: [[1, 1], [0, 8]] } },
    { title: 'Filling the table with 0 at the start', text: 'A 0 looks like a pair that can be reached without any eggs so far. Then the children begin wherever it is best. Pairs that are not possible need a mark of their own, such as −1.', wrong: 'Lets the children start anywhere', shows: { eggs: [[1, 9, 2]] } },
    { title: 'Three steps in place of nine', text: 'The children do not move in parallel. Each of the three steps of the first can go with each of the three steps of the second.', wrong: 'Moves both the same way', shows: { eggs: [[0, 0, 0], [4, 6, 0]] } },
    { title: 'Stepping over the edge', text: 'At the left edge there is no step to the left. In Python the index −1 raises no error but means the last column, so the child suddenly stands on the other side.', wrong: 'Walks out on one side and in on the other', shows: { eggs: [[0, 0, 0, 0], [0, 0, 8, 5]] } },
  ],
  questions: [
    { q: 'Why do both children have to be in the same row?', a: 'Only then is it clear at once whether they share a field. If one walked ahead, the table would have to remember which fields are empty already, and that are far too many possibilities.' },
    { q: 'Is a pair of columns the same as the pair turned round?', a: 'Yes, the eggs are the same, and the children could change their roles there. So half of the table is enough, with the smaller column first. That saves half of the time and makes the code a little longer.' },
    { q: 'What if one child walks down and another one walks up?', a: 'A way up is a way down read backwards. Let both walk down at the same time and use the same table. The only thing that counts is that both make their steps at the same pace.' },
    { q: 'And with three children?', a: 'Then the table has three columns as its address and 27 triples of steps. For 60 columns that are 216,000 numbers in each row, which still works. Each further child multiplies the work by up to 180.' },
    { q: 'How do I find the two ways themselves?', a: 'Keep the tables of all rows. Start at the largest number of the last one and look in the row above for a pair from which this number can come. Repeat this up to the corners.' },
  ],
  related: ['cheapest-way-down-a-triangle', 'longest-rising-way-in-a-grid', 'cheapest-way-through-a-grid'],
}
