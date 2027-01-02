const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const places = (n) => (n === 1 ? '1 free place' : `${n} free places`)
// Both tables: the runs from the left, and the runs from above
const runsOf = (lot) => {
  const left = lot.map((row) => row.map(() => 0)), above = lot.map((row) => row.map(() => 0))
  lot.forEach((row, r) => row.forEach((x, c) => { if (x) { left[r][c] = (left[r][c - 1] ?? 0) + 1; above[r][c] = (above[r - 1]?.[c] ?? 0) + 1 } }))
  return [left, above]
}
// The places of the run that ends at r, c, without this place itself
const runTo = (r, c, k, down) => upTo(k - 1).map((i) => (down ? [r - i - 1, c] : [r, c - i - 1]))

export default {
  rank: 20010,
  title: 'How long is the run of ones that ends here',
  also: ['consecutive ones to the left and above', 'heights of a histogram from a grid', 'run lengths in a binary matrix'],
  level: 'easy',
  sections: ['matrices'],
  parts: { 'dp-grids': 'grid-paths' },
  tags: ['dynamic programming', 'matrix', 'counting'],
  topics: [],
  about: 'A car park with free and taken places. For every place, count how many free ones in a row end there, from the left and from above.',

  task: [
    'A camera looks down on a car park with rows and columns of places. In `lot` a 1 is a free place and a 0 is a taken one. Trucks need several free places in a straight line, so the operator wants to know two things for every place.',
    '**From the left:** how many free places in a row end here, if you come from the left. This place counts as well, and a taken place ends every run, so it gets 0. **From above:** the same, if you come from above.',
    'Return both tables in one, each of them as large as `lot`: first all rows of the table from the left, then below them all rows of the table from above.',
  ],
  call: {
    name: 'freeRuns',
    takes: { lot: { type: 'int[][]', label: 'Car park, 1 is free', min: 0, max: 1, least: 1, upTo: 200, most: 4, width: [1, 200] } },
    gives: 'int[][]',
  },
  examples: [
    { in: { lot: [[1, 1, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0]] }, out: [[1, 2, 0, 1], [0, 1, 2, 3], [1, 2, 3, 0], [1, 1, 0, 1], [0, 2, 1, 2], [1, 3, 2, 0]], why: 'Rows 0 to 2 are the runs from the left, rows 3 to 5 the runs from above. In the second column of the car park three free places stand below each other, so the last one gets 3.' },
    { in: { lot: [[1, 1, 1]] }, out: [[1, 2, 3], [1, 1, 1]], why: 'There is only one row. From above every free place is alone.' },
    { in: { lot: [[0]] }, out: [[0], [0]], why: 'The only place is taken.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'Up to 40,000 places with two numbers each. Counting back from every place can take 200 steps more for each of them.', met: ({ lot }) => lot.length === 200 && lot[0].length === 200 },
    { is: 'Only 0 and 1', so: 'A place has just two cases: taken, or one more than its neighbour.' },
  ],
  hints: [
    'You stand on a free place, and the place to the left already has the answer 4. What is yours?',
    'What does a taken place do to the run, and what does the first free place behind it get?',
    'For the other direction ask the place above. What do you do in the first row and in the first column, where there is no neighbour?',
  ],
  asks: {
    views: { lot: { type: 'grid', label: 'the car park' }, left: { type: 'grid', label: 'runs from the left' }, above: { type: 'grid', label: 'runs from above' } },
    *steps({ lot }) {
      const [left, above] = runsOf(lot), empty = lot.map((row) => row.map(() => ''))
      const draw = (say, tone = {}, a = empty, b = empty, ta = {}, tb = {}) => ({ say, lot: { rows: lot, tone }, left: { rows: a, tone: ta }, above: { rows: b, tone: tb } })
      const one = (r, c, x) => empty.map((row, i) => row.map((v, j) => (i === r && j === c ? x : v)))
      yield draw('Three rows with four places each. 1 is free, 0 is taken.')
      yield draw('Look at the last place of row 1. From the left three free places in a row end here: 3.', { now: [[1, 3]], pair: [[1, 2], [1, 1]] }, one(1, 3, 3), empty, { now: [[1, 3]] })
      yield draw('From above there are two: this one and the one over it. So 2.', { now: [[1, 3]], pair: [[0, 3]] }, one(1, 3, 3), one(1, 3, 2), {}, { now: [[1, 3]] })
      yield draw('Row 0 has a taken place. It gets 0, and behind it the count begins anew with 1.', { bad: [[0, 2]], now: [[0, 3]] }, empty.map((row, r) => (r ? row : left[0])), empty, { bad: [[0, 2]], now: [[0, 3]] })
      yield draw('Do this for all places. Return the left table, and below it the one from above.', {}, left, above)
    },
  },
  hidden: [
    { name: 'One free place', in: { lot: [[1]] }, breaks: 'A first row or a first column that gets 0. The place itself counts.', catches: ['Gives the edge a 0'] },
    { name: 'A single column', in: { lot: [[1], [1], [0], [1]] }, breaks: 'Carrying the count from the end of one row to the beginning of the next. From the left each of them is alone.', catches: ['Carries the run into the next row'] },
    { name: 'More rows than columns', in: { lot: [[1, 1], [1, 0], [1, 1], [1, 1]] }, breaks: 'Exchanging rows and columns. Then the two tables stand in the wrong order, or the loops leave the grid.', catches: ['Gives the two tables in the wrong order'] },
    { name: 'A gap in the run', in: { lot: [[1, 1, 0, 1, 1]] }, breaks: 'Counting all free places so far. The run behind the gap begins with 1 again.', catches: ['Does not begin anew behind a taken place'] },
    { name: 'Taken places stay 0', in: { lot: [[1, 0], [1, 0], [1, 0]] }, breaks: 'Handing the number of the neighbour on through a taken place. It ends the run and has 0 itself.', catches: ['Hands the run on through a taken place'] },
    { name: 'Everything is taken', in: { lot: [[0, 0, 0], [0, 0, 0]] }, breaks: 'Adding one without looking at the place itself.' },
    { name: 'The same from both sides', in: { lot: [[1, 1], [1, 1]] }, breaks: 'Filling one table from the other one. They are mirrored here and still not equal.', catches: ['Gives the two tables in the wrong order'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Forgetting to begin anew in each row. Here almost every row begins in the middle of something.', catches: ['Carries the run into the next row', 'Does not begin anew behind a taken place'] },
    { name: 'Largest size, all free', size: 200, make: (r, n) => ({ lot: upTo(n).map(() => Array(n).fill(1)) }), want: ({ lot }) => [...lot.map((row) => row.map((_, c) => c + 1)), ...lot.map((row, k) => row.map(() => k + 1))], breaks: 'Runs as long as the car park. Counting back takes the most steps here.', catches: ['Gives the edge a 0', 'Carries the run into the next row'] },
    { name: 'One very wide row', size: 200, make: (r, n) => ({ lot: [r.list(n, () => (r.chance(0.97) ? 1 : 0))] }), breaks: 'Taking the number of rows for the number of columns.', catches: ['Does not begin anew behind a taken place'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 4), columns = n ?? r.int(1, 4), free = n ? 0.85 : r.pick([0.4, 0.7, 0.9])
    return { lot: r.list(rows, () => r.list(columns, () => (r.chance(free) ? 1 : 0))) }
  },
  worst: (n) => ({ lot: upTo(n).map(() => Array(n).fill(1)) }),

  approaches: [
    {
      id: 'count-back',
      name: 'Count back from every place',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'With n rows and n columns a run can have n places, and it is counted anew for each of its places. 200 rows and columns make up to 8 million steps. That still gets through, but it is a hundred times more than needed.',
      idea: [
        'Stand on each place in turn. Walk to the left as long as the places are free, and count them. Then go back and walk up in the same way.',
        'If the place itself is taken, both walks end before their first step, and both numbers are 0.',
      ],
      right: 'The walk stops at the first taken place or at the edge. All places it has passed are free and stand directly next to each other, so their number is the length of the run that ends here.',
      use: 'For a single place, or for a few of them. For all places the next way is shorter and faster.',
      views: { lot: { type: 'grid', label: 'the walk from this place' }, left: { type: 'grid', label: 'runs from the left' }, above: { type: 'grid', label: 'runs from above' } },
      *steps({ lot }) {
        const [left, above] = runsOf(lot), R = lot.length, C = lot[0].length, seen = (r, c, done) => r * C + c <= done
        const draw = (at, say, vars, done, tone = {}, marks = {}) => ({ at, say, vars, lot: { rows: lot, tone }, left: { rows: left.map((row, r) => row.map((x, c) => (seen(r, c, done) ? x : ''))), tone: marks }, above: { rows: above.map((row, r) => row.map((x, c) => (seen(r, c, done) ? x : ''))), tone: marks } })
        let steps = 0
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          const a = left[r][c], b = above[r][c]
          steps += a + b
          const walk = a ? [...runTo(r, c, a), ...runTo(r, c, b, true)] : []
          yield draw(a ? ['left', 'up'] : 'left', a ? `Row ${r}, column ${c}, itself included: the walk to the left meets ${places(a)}, the walk up ${places(b)}.` : `Row ${r}, column ${c} is taken: 0 and 0.`, { r, c }, r * C + c, { [a ? 'now' : 'bad']: [[r, c]], pair: walk }, { now: [[r, c]] })
        }
        yield draw('end', `Both tables are full. The walks had ${steps} steps for ${R * C} places.`, {}, R * C)
        return [...left, ...above]
      },
      code: {
        python: `
def free_runs(lot):
    rows, columns = len(lot), len(lot[0])
    left = [[0] * columns for _ in range(rows)]
    above = [[0] * columns for _ in range(rows)]
    for r in range(rows):
        for c in range(columns):
            k = c                                          #@ left
            while k >= 0 and lot[r][k] == 1:
                k -= 1
            left[r][c] = c - k
            k = r
            while k >= 0 and lot[k][c] == 1:
                k -= 1                                     #@ up
            above[r][c] = r - k
    return left + above                                    #@ end
`,
        js: `
function freeRuns(lot) {
  const left = lot.map((row) => row.map(() => 0));
  const above = lot.map((row) => row.map(() => 0));
  for (let r = 0; r < lot.length; r++) {
    for (let c = 0; c < lot[0].length; c++) {
      let k = c;                                           //@ left
      while (k >= 0 && lot[r][k] === 1) k--;
      left[r][c] = c - k;
      k = r;
      while (k >= 0 && lot[k][c] === 1) k--;               //@ up
      above[r][c] = r - k;
    }
  }
  return [...left, ...above];                              //@ end
}
`,
        java: `
class Solution {
  static int[][] freeRuns(int[][] lot) {
    int rows = lot.length, columns = lot[0].length;
    int[][] both = new int[2 * rows][columns];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < columns; c++) {
        int k = c;                                         //@ left
        while (k >= 0 && lot[r][k] == 1) k--;
        both[r][c] = c - k;
        k = r;
        while (k >= 0 && lot[k][c] == 1) k--;              //@ up
        both[rows + r][c] = r - k;
      }
    }
    return both;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> freeRuns(const vector<vector<int>>& lot) {
  int rows = lot.size(), columns = lot[0].size();
  vector<vector<int>> both(2 * rows, vector<int>(columns, 0));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < columns; c++) {
      int k = c;                                           //@ left
      while (k >= 0 && lot[r][k] == 1) k--;
      both[r][c] = c - k;
      k = r;
      while (k >= 0 && lot[k][c] == 1) k--;                //@ up
      both[rows + r][c] = r - k;
    }
  }
  return both;                                             //@ end
}
`,
      },
    },
    {
      id: 'ask-the-neighbour',
      name: 'Ask the neighbour and add one',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'With n rows and n columns each place is looked at once, with two additions. 40,000 places are 80,000 steps.',
      idea: [
        'Go through the rows from the top, and through each row from the left. Then the place to the left and the place above have their numbers already.',
        'If a place is taken, both numbers are 0. If it is free, it makes both runs one longer: the left number is that of the **left neighbour plus 1**, the other one is that of the **place above plus 1**.',
        'In the first column there is no left neighbour and in the first row no place above. There the run is 0 before, so the place gets 1.',
      ],
      right: 'A run that ends on a free place is the run that ended on the neighbour, and this place. If the neighbour is taken or missing, its run has the length 0 and the new one begins with 1. A taken place ends no run, so 0 is right, and the next place begins anew by itself.',
      use: 'As the first step for larger questions: the largest square or rectangle of ones, the longest line, or a cross of ones all begin with these two tables.',
      views: { lot: { type: 'grid', label: 'the car park' }, left: { type: 'grid', label: 'runs from the left' }, above: { type: 'grid', label: 'runs from above' } },
      *steps({ lot }) {
        const [left, above] = runsOf(lot), R = lot.length, C = lot[0].length
        const draw = (at, say, vars, done, tone = {}, a = {}, b = {}) => { const cut = (t) => t.map((row, r) => row.map((x, c) => (r * C + c <= done ? x : ''))); return { at, say, vars, lot: { rows: lot, tone }, left: { rows: cut(left), ...a }, above: { rows: cut(above), ...b } } }
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          const here = [r, c], text = lot[r][c]
            ? `Row ${r}, column ${c} is free. ${c ? `On the left stands ${left[r][c - 1]}` : 'Nothing is on the left'}, so ${left[r][c]}. ${r ? `Above stands ${above[r - 1][c]}` : 'Nothing is above'}, so ${above[r][c]}.`
            : `Row ${r}, column ${c} is taken. Both runs end, so it keeps 0 in both tables.`
          yield draw(lot[r][c] ? ['left', 'up'] : 'look', text, { r, c }, r * C + c, { [lot[r][c] ? 'now' : 'bad']: [here] },
            lot[r][c] && c ? { tone: { now: [here], pair: [[r, c - 1]] }, arrows: [[[r, c - 1], here]] } : { tone: { now: [here] } },
            lot[r][c] && r ? { tone: { now: [here], pair: [[r - 1, c]] }, arrows: [[[r - 1, c], here]] } : { tone: { now: [here] } })
        }
        yield draw('end', `All ${R * C} places asked their neighbours once. The left table comes first, then the other one.`, {}, R * C)
        return [...left, ...above]
      },
      code: {
        python: `
def free_runs(lot):
    rows, columns = len(lot), len(lot[0])
    left = [[0] * columns for _ in range(rows)]
    above = [[0] * columns for _ in range(rows)]
    for r in range(rows):
        for c in range(columns):
            if lot[r][c] == 0:                             #@ look
                continue
            left[r][c] = 1 + (left[r][c - 1] if c > 0 else 0)   #@ left
            above[r][c] = 1 + (above[r - 1][c] if r > 0 else 0)   #@ up
    return left + above                                    #@ end
`,
        js: `
function freeRuns(lot) {
  const left = lot.map((row) => row.map(() => 0));
  const above = lot.map((row) => row.map(() => 0));
  for (let r = 0; r < lot.length; r++) {
    for (let c = 0; c < lot[0].length; c++) {
      if (lot[r][c] === 0) continue;                       //@ look
      left[r][c] = 1 + (c > 0 ? left[r][c - 1] : 0);       //@ left
      above[r][c] = 1 + (r > 0 ? above[r - 1][c] : 0);     //@ up
    }
  }
  return [...left, ...above];                              //@ end
}
`,
        java: `
class Solution {
  static int[][] freeRuns(int[][] lot) {
    int rows = lot.length, columns = lot[0].length;
    int[][] both = new int[2 * rows][columns];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < columns; c++) {
        if (lot[r][c] == 0) continue;                      //@ look
        both[r][c] = 1 + (c > 0 ? both[r][c - 1] : 0);     //@ left
        both[rows + r][c] = 1 + (r > 0 ? both[rows + r - 1][c] : 0);   //@ up
      }
    }
    return both;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> freeRuns(const vector<vector<int>>& lot) {
  int rows = lot.size(), columns = lot[0].size();
  vector<vector<int>> both(2 * rows, vector<int>(columns, 0));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < columns; c++) {
      if (lot[r][c] == 0) continue;                        //@ look
      both[r][c] = 1 + (c > 0 ? both[r][c - 1] : 0);       //@ left
      both[rows + r][c] = 1 + (r > 0 ? both[rows + r - 1][c] : 0);   //@ up
    }
  }
  return both;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not begin anew behind a taken place',
      js: `
function freeRuns(lot) {
  const left = lot.map((row) => { let k = 0; return row.map((x) => (x ? ++k : 0)); });
  const count = lot[0].map(() => 0);
  const above = lot.map((row) => row.map((x, c) => (x ? ++count[c] : 0)));
  return [...left, ...above];
}
`,
    },
    { name: 'Hands the run on through a taken place', js: wrongWith({ taken: 'left[r][c] = c > 0 ? left[r][c - 1] : 0, above[r][c] = r > 0 ? above[r - 1][c] : 0' }) },
    { name: 'Gives the edge a 0', js: wrongWith({ edge: 'if (c === 0) left[r][c] = 0;\n      if (r === 0) above[r][c] = 0;' }) },
    { name: 'Gives the two tables in the wrong order', js: wrongWith({ out: '[...above, ...left]' }) },
    {
      name: 'Carries the run into the next row',
      js: `
function freeRuns(lot) {
  let k = 0;
  const left = lot.map((row) => row.map((x) => (k = x ? k + 1 : 0)));
  const count = lot[0].map(() => 0);
  const above = lot.map((row) => row.map((x, c) => (count[c] = x ? count[c] + 1 : 0)));
  return [...left, ...above];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting on behind a taken place', text: 'Writing 0 for a taken place is not enough if the count goes on in a variable. The variable has to go back to 0 as well.', wrong: 'Does not begin anew behind a taken place', shows: { lot: [[1, 0, 1, 1]] } },
    { title: 'Giving the edge a 0', text: 'A free place at the edge has no neighbour, but it is a run of length 1 by itself. Only the number before it is 0.', wrong: 'Gives the edge a 0', shows: { lot: [[1, 1], [0, 1]] } },
    { title: 'Not beginning anew in the next row', text: 'With a single counter for all rows a run seems to go on from the last place of one row to the first place of the next one.', wrong: 'Carries the run into the next row', shows: { lot: [[0, 1], [1, 1]] } },
    { title: 'Mixing up rows and columns', text: 'The neighbour on the left is `[r][c - 1]`, the one above is `[r - 1][c]`. In a square car park nothing breaks if you exchange them, the numbers are just wrong.', wrong: 'Gives the two tables in the wrong order', shows: { lot: [[1, 1, 0]] } },
  ],
  questions: [
    { q: 'What are these tables good for?', a: 'The table from above turns each row into a row of bars, and then the largest rectangle of ones is a question about bars. For the largest square, the longest line or a plus sign of ones the two tables are all you need to begin with.' },
    { q: 'How do I get the runs from the right and from below?', a: 'In the same way, with the loops going from the last row and the last column backwards. Then the neighbour on the right and the one below are finished first.' },
    { q: 'Do I need the whole tables?', a: 'If you only want the longest run, no. One number for the current row and one row of numbers for the columns are enough.' },
  ],
  related: ['largest-square-of-ones', 'row-with-the-most-ones'],
}

// The second way, with one mistake in it
function wrongWith({ taken = '0', edge = '', out = '[...left, ...above]' }) {
  return `
function freeRuns(lot) {
  const left = lot.map((row) => row.map(() => 0));
  const above = lot.map((row) => row.map(() => 0));
  for (let r = 0; r < lot.length; r++) {
    for (let c = 0; c < lot[0].length; c++) {
      if (lot[r][c] === 0) { ${taken}; continue; }
      left[r][c] = 1 + (c > 0 ? left[r][c - 1] : 0);
      above[r][c] = 1 + (r > 0 ? above[r - 1][c] : 0);
      ${edge}
    }
  }
  return ${out};
}
`
}
