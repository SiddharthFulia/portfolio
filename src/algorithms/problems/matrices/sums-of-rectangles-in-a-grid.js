const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const names = (rows) => ({ rows, left: rows.map((_, r) => r), top: (rows[0] ?? []).map((_, c) => c) })
const rowsSaid = (a, b) => (a === b ? `row ${a}` : `rows ${a} to ${b}`), colsSaid = (a, b) => (a === b ? `column ${a}` : `columns ${a} to ${b}`)
const said = ([top, left, bottom, right]) => `${rowsSaid(top, bottom)}, ${colsSaid(left, right)}`
const minus = (x) => String(x).replace('-', '−')
const sum = (list) => list.reduce((a, b) => a + b, 0)

export default {
  rank: 373,
  title: 'Sums of rectangles in a grid',
  known: ['summed-area table', 'two-dimensional prefix sums'],
  also: ['range sum query 2D', 'submatrix sum queries', 'integral image'],
  level: 'medium',
  sections: ['range-queries'],
  tags: ['prefix sums', 'matrix'],
  topics: ['arrays'],
  about: 'Answer thousands of questions for the total of a rectangle inside a grid whose numbers never change.',

  task: [
    'Pear trees stand in rows and columns. `pears[r][c]` says how many kilograms the tree in row `r` and column `c` gave this year. Parts of the orchard were rented out, each one a rectangle, and every tenant wants to know the harvest of the own plot.',
    'A plot is written as `[top, left, bottom, right]`: its first row, its first column, its last row and its last column. All four belong to the plot, and counting begins with 0. Plots may overlap.',
    'Return the total of each plot, in the order of the list `plots`.',
  ],
  call: {
    name: 'harvests',
    takes: {
      pears: { type: 'int[][]', label: 'Kilograms per tree, row by row', min: 0, max: 999, least: 1, upTo: 200, most: 5 },
      plots: { type: 'int[][]', label: 'Plots: top, left, bottom, right', min: 0, max: 199, least: 1, upTo: 20000, most: 4 },
    },
    gives: 'int[]',
    valid({ pears, plots }) {
      const rows = pears.length, cols = pears[0].length
      if (!cols || pears.some((row) => row.length !== cols)) return 'Pears: all rows need the same number of trees, at least one.'
      if (cols > 200) return 'Pears: at most 200 trees in a row.'
      for (const p of plots) {
        if (p.length !== 4) return 'Plots: each one needs four numbers, top, left, bottom and right.'
        if (p[2] >= rows || p[3] >= cols) return `Plots: [${p.join(', ')}] ends outside of the orchard.`
        if (p[0] > p[2] || p[1] > p[3]) return `Plots: [${p.join(', ')}] ends before it begins.`
      }
    },
  },
  examples: [
    { in: { pears: [[3, 1, 4, 2, 5], [2, 6, 0, 3, 1], [5, 2, 7, 1, 4], [1, 3, 2, 8, 2]], plots: [[1, 2, 3, 3], [0, 1, 1, 4], [2, 1, 2, 1]] }, out: [21, 22, 2], why: 'The first plot has rows 1 to 3 and columns 2 and 3: 0 + 3 + 7 + 1 + 2 + 8 = 21. The second one is the upper right part. The last one is a single tree.' },
    { in: { pears: [[10, 20], [30, 40]], plots: [[0, 0, 1, 1], [0, 0, 0, 1], [0, 1, 1, 1]] }, out: [100, 30, 60], why: 'The whole orchard, then its first row, then its second column.' },
    { in: { pears: [[4, 0, 9]], plots: [[0, 1, 0, 2], [0, 1, 0, 1]] }, out: [9, 0], why: 'With one row this is the sum of a stretch of a list. A tree may also have given nothing.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'That is up to 40,000 trees. Looking at each of them once or twice is nothing.' },
    { is: '1 to 20,000 plots', so: 'If every plot covers the whole orchard, adding up tree by tree takes 800 million additions.' },
    { is: 'Each tree gave 0 to 999 kilograms', so: 'All trees together give less than 40 million, so 32 bits are enough.' },
  ],
  hints: [
    'For a single row you know the trick: running totals from the left, then one subtraction for each question. How far do you get with that, row by row?',
    'Now keep the total of the whole rectangle from the upper left corner of the orchard to each tree. How do you get from four such totals to a plot in the middle?',
    'Take the large rectangle that ends at the lower right corner of the plot. Cut off what lies above and what lies to the left. Which part have you cut off twice?',
  ],
  asks: {
    views: { pears: { type: 'grid', label: 'kilograms per tree' } },
    *steps({ pears }) {
      const draw = (say, tone = {}) => ({ say, pears: { ...names(pears), tone } })
      yield draw('Each cell is a tree with its kilograms of pears.')
      yield draw('The plot [1, 2, 3, 3] begins in row 1 and column 2 and ends in row 3 and column 3. These two trees are its corners.', { now: [[1, 2], [3, 3]] })
      yield draw('Everything between them belongs to it, the last row and the last column too: 0 + 3 + 7 + 1 + 2 + 8 = 21.', { good: block(1, 2, 3, 3) })
      yield draw('Trees outside do not count, even if they stand in the same row or column.', { good: block(1, 2, 3, 3), bad: [...block(0, 2, 0, 3), ...block(1, 0, 3, 1), ...block(1, 4, 3, 4)] })
      yield draw('The plot [0, 1, 1, 4] shares two trees with the first one. That is allowed, each plot is added up by itself: 22.', { good: block(0, 1, 1, 4), now: [[1, 2], [1, 3]] })
      yield draw('The plot [2, 1, 2, 1] is one tree: 2. Return one total for each plot: 21, 22, 2.', { good: [[2, 1]] })
    },
  },
  cases: [
    { name: 'One tree', in: { pears: [[7]], plots: [[0, 0, 0, 0]] } },
    { name: 'Every tree as a plot of its own', in: { pears: [[1, 2, 3], [4, 5, 6]], plots: range(0, 2).flatMap((r) => range(0, 3).map((c) => [r, c, r, c])) } },
    { name: 'Plots at all four corners', in: { pears: [[1, 2, 4], [8, 16, 32], [64, 128, 256]], plots: [[0, 0, 1, 1], [0, 1, 1, 2], [1, 0, 2, 1], [1, 1, 2, 2]] } },
    { name: 'The middle only', in: { pears: [[9, 9, 9, 9], [9, 1, 2, 9], [9, 9, 9, 9]], plots: [[1, 1, 1, 2]] } },
    { name: 'Whole rows and whole columns', in: { pears: [[5, 6, 7], [8, 9, 1], [2, 3, 4]], plots: [[1, 0, 1, 2], [0, 1, 2, 1], [0, 0, 2, 2]] } },
    { name: 'A single column', in: { pears: [[3], [1], [4], [1]], plots: [[1, 0, 2, 0], [0, 0, 3, 0]] } },
    { name: 'No pears at all', in: { pears: [[0, 0], [0, 0]], plots: [[0, 0, 1, 1], [1, 1, 1, 1]] } },
    { name: 'The best trees', in: { pears: [[999, 999], [999, 999]], plots: [[0, 0, 1, 1], [0, 0, 1, 1]] } },
  ],
  large: [100, 200],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 5)
    const two = (end) => { const a = r.int(0, end - 1); return [a, r.int(a, end - 1)] }
    return {
      pears: r.list(rows, () => r.ints(cols, 0, n ? 999 : 9)),
      plots: r.list(n ? (n < 100 ? n : 100 * n) : r.int(1, 4), () => { const [top, bottom] = two(rows), [left, right] = two(cols); return [top, left, bottom, right] }),
    }
  },
  worst: (n) => ({ pears: range(0, n).map((r) => range(0, n).map((c) => (r * 31 + c * 17) % 1000)), plots: range(0, n < 100 ? n : 100 * n).map((i) => [i % 2, (i >> 1) % 2, n - 1, n - 1]) }),

  approaches: [
    {
      id: 'add-up-each-plot',
      name: 'Add up the trees of each plot',
      time: 'O(q · r · c)', space: 'O(1)',
      cost: 'With q plots in an orchard of r rows and c columns: a plot can have r · c trees, and all of them are added again for every question.',
      idea: [
        'For each plot begin with 0. Go through its rows from `top` to `bottom`, in each row through the columns from `left` to `right`, and add every tree.',
        'Nothing is prepared and nothing is remembered from one plot to the next.',
      ],
      right: 'The two loops visit exactly the cells whose row lies between top and bottom and whose column lies between left and right. That is the definition of the plot, and each tree is added once.',
      use: 'For a few questions, or if the numbers change all the time.',
      views: { pears: { type: 'grid', label: 'kilograms per tree' } },
      *steps({ pears, plots }) {
        const answers = []
        for (const plot of plots) {
          const [top, left, bottom, right] = plot
          let total = 0
          yield { at: 'begin', say: `The next plot: ${said(plot)}. Begin with 0.`, vars: { total }, pears: { ...names(pears), tone: { pair: block(...plot) } } }
          for (let r = top; r <= bottom; r++) {
            const list = pears[r].slice(left, right + 1), old = total
            total += sum(list)
            yield { at: 'add', say: `Row ${r}: ${r > top ? `${old} + ` : ''}${list.join(' + ')}${list.length > 1 || r > top ? ` = ${total}` : ''}.`, vars: { r, total }, pears: { ...names(pears), tone: { pair: block(...plot), good: block(top, left, r - 1, right), now: block(r, left, r, right) } } }
          }
          answers.push(total)
          yield { at: 'answer', say: `This plot gave ${total}, after ${(bottom - top + 1) * (right - left + 1) === 1 ? 'one look at a tree' : `${(bottom - top + 1) * (right - left + 1)} looks at a tree`}.`, vars: { answers }, pears: { ...names(pears), tone: { good: block(...plot) } } }
        }
        return answers
      },
      code: {
        python: `
def harvests(pears, plots):
    answers = []
    for top, left, bottom, right in plots:
        total = 0                                       #@ begin
        for r in range(top, bottom + 1):
            for c in range(left, right + 1):
                total += pears[r][c]                    #@ add
        answers.append(total)                           #@ answer
    return answers
`,
        js: `
function harvests(pears, plots) {
  const answers = [];
  for (const [top, left, bottom, right] of plots) {
    let total = 0;                                      //@ begin
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        total += pears[r][c];                           //@ add
      }
    }
    answers.push(total);                                //@ answer
  }
  return answers;
}
`,
        java: `
class Solution {
  static int[] harvests(int[][] pears, int[][] plots) {
    int[] answers = new int[plots.length];
    for (int q = 0; q < plots.length; q++) {
      int top = plots[q][0], left = plots[q][1], bottom = plots[q][2], right = plots[q][3];
      int total = 0;                                        //@ begin
      for (int r = top; r <= bottom; r++) {
        for (int c = left; c <= right; c++) {
          total += pears[r][c];                             //@ add
        }
      }
      answers[q] = total;                                   //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> harvests(const vector<vector<int>>& pears, const vector<vector<int>>& plots) {
  vector<int> answers;
  for (const auto& plot : plots) {
    int top = plot[0], left = plot[1], bottom = plot[2], right = plot[3];
    int total = 0;                                          //@ begin
    for (int r = top; r <= bottom; r++) {
      for (int c = left; c <= right; c++) {
        total += pears[r][c];                               //@ add
      }
    }
    answers.push_back(total);                               //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'totals-along-each-row',
      name: 'Keep running totals along each row',
      time: 'O(r · c + q · r)', space: 'O(r · c)', growth: false,
      cost: 'The totals are worked out once, with one addition per tree. After that a plot takes one subtraction for each of its rows, no matter how wide it is.',
      idea: [
        'Prepare a second table. In row `r` it holds, for each place, how much the trees before this place gave together: 0 before the first tree, then the first tree, then the first two, and so on.',
        'The part of a row between two columns is then a difference: the total up to its right end minus the total before its left end. Add up these differences for all rows of the plot.',
      ],
      right: 'The first `right + 1` trees of a row consist of the first `left` trees and of those from left to right. So taking the first group away leaves exactly the part inside of the plot. The rows of a plot have no tree in common, so their parts may be added.',
      use: 'When plots are wide but low, or as the step before the next way. If a single tree changes, only one row has to be worked out again.',
      views: { pears: { type: 'grid', label: 'kilograms per tree' }, runs: { type: 'grid', label: 'in each row: total of the trees before a place' } },
      *steps({ pears, plots }) {
        const runs = [], answers = []
        for (const [r, row] of pears.entries()) {
          runs.push([0])
          for (const x of row) runs[r].push(runs[r].at(-1) + x)
          yield { at: 'run', say: `${r ? '' : 'An entry of the second table stands for the total of the trees before it in the same row. '}Row ${r}: 0${row.map((x, c) => `, + ${x} = ${runs[r][c + 1]}`).join('')}.`, vars: { r }, pears: { ...names(pears), tone: { pair: block(r, 0, r, row.length - 1) } }, runs: { ...names(runs), tone: { good: block(r, 0, r, row.length) } } }
        }
        for (const plot of plots) {
          const [top, left, bottom, right] = plot
          let total = 0
          for (let r = top; r <= bottom; r++) {
            const a = runs[r][right + 1], b = runs[r][left], old = total
            total += a - b
            yield { at: 'part', say: `${r === top ? `The plot ${said(plot)}. ` : ''}Row ${r}: ${right ? `the first ${right + 1} give` : 'the first tree gives'} ${a}, ${left > 1 ? `the first ${left} give ${b}` : left ? `the first one gives ${b}` : 'before the plot stands nothing: 0'}. Between them ${a} − ${b} = ${a - b}.${r > top ? ` Together ${old} + ${a - b} = ${total}.` : ''}`, vars: { r, total }, pears: { ...names(pears), tone: { pair: block(...plot), good: block(top, left, r - 1, right), bad: block(r, 0, r, left - 1), now: block(r, left, r, right) } }, runs: { ...names(runs), tone: { bad: [[r, left]], good: [[r, right + 1]] } } }
          }
          answers.push(total)
          yield { at: 'answer', say: `The plot gave ${total}. ${bottom - top + 1 === 1 ? 'One subtraction was enough.' : `${bottom - top + 1} subtractions were enough, one for each row.`}`, vars: { answers }, pears: { ...names(pears), tone: { good: block(...plot) } }, runs: names(runs) }
        }
        return answers
      },
      code: {
        python: `
def harvests(pears, plots):
    runs = []
    for row in pears:
        run = [0]
        for x in row:
            run.append(run[-1] + x)                     #@ run
        runs.append(run)

    answers = []
    for top, left, bottom, right in plots:
        total = 0
        for r in range(top, bottom + 1):
            total += runs[r][right + 1] - runs[r][left]   #@ part
        answers.append(total)                           #@ answer
    return answers
`,
        js: `
function harvests(pears, plots) {
  const runs = pears.map((row) => {
    const run = [0];
    for (const x of row) {
      run.push(run[run.length - 1] + x);                //@ run
    }
    return run;
  });

  const answers = [];
  for (const [top, left, bottom, right] of plots) {
    let total = 0;
    for (let r = top; r <= bottom; r++) {
      total += runs[r][right + 1] - runs[r][left];      //@ part
    }
    answers.push(total);                                //@ answer
  }
  return answers;
}
`,
        java: `
class Solution {
  static int[] harvests(int[][] pears, int[][] plots) {
    int rows = pears.length, cols = pears[0].length;
    int[][] runs = new int[rows][cols + 1];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        runs[r][c + 1] = runs[r][c] + pears[r][c];          //@ run
      }
    }

    int[] answers = new int[plots.length];
    for (int q = 0; q < plots.length; q++) {
      int top = plots[q][0], left = plots[q][1], bottom = plots[q][2], right = plots[q][3];
      int total = 0;
      for (int r = top; r <= bottom; r++) {
        total += runs[r][right + 1] - runs[r][left];        //@ part
      }
      answers[q] = total;                                   //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> harvests(const vector<vector<int>>& pears, const vector<vector<int>>& plots) {
  int rows = pears.size(), cols = pears[0].size();
  vector<vector<int>> runs(rows, vector<int>(cols + 1, 0));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      runs[r][c + 1] = runs[r][c] + pears[r][c];            //@ run
    }
  }

  vector<int> answers;
  for (const auto& plot : plots) {
    int top = plot[0], left = plot[1], bottom = plot[2], right = plot[3];
    int total = 0;
    for (int r = top; r <= bottom; r++) {
      total += runs[r][right + 1] - runs[r][left];          //@ part
    }
    answers.push_back(total);                               //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'totals-from-the-corner',
      name: 'Keep totals from the upper left corner',
      time: 'O(r · c + q)', space: 'O(r · c)',
      cost: 'One walk over all trees fills the table. After that every plot takes four looks into it, whether it has one tree or 40,000.',
      idea: [
        'Prepare a table in which each entry stands for the total of a whole rectangle: all trees above and to the left of it. One more row and column of zeros at the edge stands for “nothing yet”. An entry is the one above it plus the part of its own row up to there.',
        'For a plot take the large rectangle from the corner of the orchard to the lower right end of the plot. It holds too much: the rows above and the columns to the left. Take both away.',
        'The piece at the upper left lies above and to the left at once, so it was taken away twice. Add it back once.',
      ],
      right: 'Look at a tree of the large rectangle. Inside of the plot it is counted once and never taken away. Only above the plot, or only to the left of it, it is counted once and taken away once: 0. At the upper left it is counted once, taken away twice and added once: 0 again. So only the plot remains.',
      use: 'Whenever the grid stays the same: harvests, heights, brightness of a picture. The average of any rectangle also takes only four looks.',
      views: { pears: { type: 'grid', label: 'kilograms per tree' }, totals: { type: 'grid', label: 'total of all trees above and to the left' } },
      *steps({ pears, plots }) {
        const cols = pears[0].length, totals = [Array(cols + 1).fill(0)], answers = []
        yield { at: 'zeros', say: 'An entry of the second table will stand for the total of all trees above it and to its left. Above the first row there are none, so row 0 is all zeros.', vars: {}, pears: names(pears), totals: names(totals) }
        for (const [r, row] of pears.entries()) {
          totals.push([0])
          let run = 0
          for (let c = 0; c < cols; c++) { run += row[c]; totals[r + 1].push(totals[r][c + 1] + run) }
          yield { at: ['run', 'fill'], say: `Take in row ${r}. Each entry is the one above it plus this row up to there. The last one: ${totals[r][cols]} above, ${run} in the row, together ${totals[r + 1][cols]}.`, vars: { r, run }, pears: { ...names(pears), tone: { kept: block(0, 0, r - 1, cols - 1), pair: block(r, 0, r, cols - 1) } }, totals: { ...names(totals), tone: { good: block(r + 1, 1, r + 1, cols), pair: [[r, cols]], now: [[r + 1, cols]] } } }
        }
        for (const plot of plots) {
          const [top, left, bottom, right] = plot, whole = totals[bottom + 1][right + 1], above = totals[top][right + 1], before = totals[bottom + 1][left], twice = totals[top][left]
          const inside = { good: block(...plot) }, at = { whole: [bottom + 1, right + 1], above: [top, right + 1], before: [bottom + 1, left], twice: [top, left] }
          yield { at: 'whole', say: `The plot ${said(plot)}. All from the corner of the orchard to its last tree: row ${bottom + 1}, column ${right + 1} of the table says ${whole}.${top || left ? ' That is too much.' : ''}`, vars: { whole }, pears: { ...names(pears), tone: { pair: block(0, 0, bottom, right), ...inside } }, totals: { ...names(totals), tone: { good: [at.whole] } } }
          yield { at: 'above', say: top ? `Take away the ${top === 1 ? 'row' : `${top} rows`} above the plot. Row ${top}, column ${right + 1} says ${above}: ${whole} − ${above} = ${whole - above}.` : `No tree stands above the plot. The entry in row 0 is 0, so nothing is taken away.`, vars: { whole, above }, pears: { ...names(pears), tone: { pair: block(0, 0, bottom, right), ...inside, bad: block(0, 0, top - 1, right) } }, totals: { ...names(totals), tone: { good: [at.whole], bad: [at.above] } } }
          yield { at: 'before', say: left ? `Take away the ${left === 1 ? 'column' : `${left} columns`} to its left. Row ${bottom + 1}, column ${left} says ${before}: ${whole - above} − ${before} = ${minus(whole - above - before)}.` : `No tree stands to its left. The entry in column 0 is 0, so nothing is taken away.`, vars: { whole, above, before }, pears: { ...names(pears), tone: { gone: block(0, left, top - 1, right), ...inside, bad: block(0, 0, bottom, left - 1) } }, totals: { ...names(totals), tone: { good: [at.whole], bad: [at.above, at.before] } } }
          const x = whole - above - before + twice
          answers.push(x)
          yield { at: ['twice', 'answer'], say: top && left ? `The piece at the upper left was above and to the left, so it was taken away twice. Add its ${twice} back once: ${minus(whole - above - before)} + ${twice} = ${x}.` : `Nothing was taken away twice, the entry for the upper left piece is 0. The plot gave ${x}.`, vars: { answers }, pears: { ...names(pears), tone: { gone: [...block(0, left, top - 1, right), ...block(top, 0, bottom, left - 1)], ...inside, now: block(0, 0, top - 1, left - 1) } }, totals: { ...names(totals), tone: { bad: [at.above, at.before], good: [at.whole], now: [at.twice] } } }
        }
        return answers
      },
      code: {
        python: `
def harvests(pears, plots):
    totals = [[0] * (len(pears[0]) + 1)]                #@ zeros
    for row in pears:
        above, line, run = totals[-1], [0], 0
        for c, x in enumerate(row):
            run += x                                    #@ run
            line.append(above[c + 1] + run)             #@ fill
        totals.append(line)

    answers = []
    for top, left, bottom, right in plots:
        whole = totals[bottom + 1][right + 1]           #@ whole
        above = totals[top][right + 1]                  #@ above
        before = totals[bottom + 1][left]               #@ before
        twice = totals[top][left]                       #@ twice
        answers.append(whole - above - before + twice)  #@ answer
    return answers
`,
        js: `
function harvests(pears, plots) {
  const cols = pears[0].length;
  const totals = [Array(cols + 1).fill(0)];             //@ zeros
  for (const row of pears) {
    const last = totals[totals.length - 1], line = [0];
    let run = 0;
    for (let c = 0; c < cols; c++) {
      run += row[c];                                    //@ run
      line.push(last[c + 1] + run);                     //@ fill
    }
    totals.push(line);
  }

  const answers = [];
  for (const [top, left, bottom, right] of plots) {
    const whole = totals[bottom + 1][right + 1];        //@ whole
    const above = totals[top][right + 1];               //@ above
    const before = totals[bottom + 1][left];            //@ before
    const twice = totals[top][left];                    //@ twice
    answers.push(whole - above - before + twice);       //@ answer
  }
  return answers;
}
`,
        java: `
class Solution {
  static int[] harvests(int[][] pears, int[][] plots) {
    int rows = pears.length, cols = pears[0].length;
    int[][] totals = new int[rows + 1][cols + 1];           //@ zeros
    for (int r = 0; r < rows; r++) {
      int run = 0;
      for (int c = 0; c < cols; c++) {
        run += pears[r][c];                                 //@ run
        totals[r + 1][c + 1] = totals[r][c + 1] + run;      //@ fill
      }
    }

    int[] answers = new int[plots.length];
    for (int q = 0; q < plots.length; q++) {
      int top = plots[q][0], left = plots[q][1], bottom = plots[q][2], right = plots[q][3];
      int whole = totals[bottom + 1][right + 1];            //@ whole
      int above = totals[top][right + 1];                   //@ above
      int before = totals[bottom + 1][left];                //@ before
      int twice = totals[top][left];                        //@ twice
      answers[q] = whole - above - before + twice;          //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> harvests(const vector<vector<int>>& pears, const vector<vector<int>>& plots) {
  int rows = pears.size(), cols = pears[0].size();
  vector<vector<int>> totals(rows + 1, vector<int>(cols + 1, 0));   //@ zeros
  for (int r = 0; r < rows; r++) {
    int run = 0;
    for (int c = 0; c < cols; c++) {
      run += pears[r][c];                                   //@ run
      totals[r + 1][c + 1] = totals[r][c + 1] + run;        //@ fill
    }
  }

  vector<int> answers;
  for (const auto& plot : plots) {
    int top = plot[0], left = plot[1], bottom = plot[2], right = plot[3];
    int whole = totals[bottom + 1][right + 1];              //@ whole
    int above = totals[top][right + 1];                     //@ above
    int before = totals[bottom + 1][left];                  //@ before
    int twice = totals[top][left];                          //@ twice
    answers.push_back(whole - above - before + twice);      //@ answer
  }
  return answers;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the last row and the last column of the plot',
      js: `
function harvests(pears, plots) {
  return plots.map(([top, left, bottom, right]) => {
    let total = 0;
    for (let r = top; r < bottom; r++) for (let c = left; c < right; c++) total += pears[r][c];
    return total;
  });
}
`,
    },
    {
      name: 'Forgets to add back what was taken away twice',
      js: `
function harvests(pears, plots) {
  const upTo = (rows, cols) => { let t = 0; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) t += pears[r][c]; return t; };
  return plots.map(([top, left, bottom, right]) => upTo(bottom + 1, right + 1) - upTo(top, right + 1) - upTo(bottom + 1, left));
}
`,
    },
    {
      name: 'Takes away the first row and column of the plot as well',
      js: `
function harvests(pears, plots) {
  const upTo = (rows, cols) => { let t = 0; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) t += pears[r][c]; return t; };
  return plots.map(([top, left, bottom, right]) => upTo(bottom + 1, right + 1) - upTo(top && top + 1, right + 1) - upTo(bottom + 1, left && left + 1) + upTo(top && top + 1, left && left + 1));
}
`,
    },
    {
      name: 'Reads the last two numbers as height and width',
      js: `
function harvests(pears, plots) {
  return plots.map(([top, left, height, width]) => {
    let total = 0;
    for (let r = top; r < top + height && r < pears.length; r++) for (let c = left; c < left + width && c < pears[0].length; c++) total += pears[r][c];
    return total;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the piece that went twice', text: 'What lies above and to the left at the same time is part of both rectangles you take away. Without adding it back the answer is too small, and only for plots that touch the upper or the left edge it happens to be right.', wrong: 'Forgets to add back what was taken away twice', shows: { pears: [[1, 1], [1, 1]], plots: [[1, 1, 1, 1]] } },
    { title: 'Being off by one row', text: 'Taken away is what lies above the plot, so the rows before `top`. With a row of zeros at the edge of the table this is entry `top`, not `top + 1`. The lower end is `bottom + 1`.', wrong: 'Takes away the first row and column of the plot as well', shows: { pears: [[1], [5], [7]], plots: [[1, 0, 2, 0]] } },
    { title: 'Stopping before the last row', text: 'All four numbers name rows and columns that belong to the plot. A plot whose top and bottom are the same has one row, not none.', wrong: 'Leaves out the last row and the last column of the plot', shows: { pears: [[6]], plots: [[0, 0, 0, 0]] } },
    { title: 'Mixing up end and size', text: 'Some tasks give a rectangle as corner, height and width. Here the last two numbers are the lower right corner. Read this twice, since for plots at the upper left both look alike.', wrong: 'Reads the last two numbers as height and width', shows: { pears: [[1, 2], [3, 4]], plots: [[0, 0, 1, 1]] } },
    { title: 'Working without the row of zeros', text: 'Then each plot at the upper or left edge needs a case of its own, since there is no entry above or before it. One more row and column of zeros saves all of these cases.' },
  ],
  questions: [
    { q: 'What is this table used for in pictures?', a: 'If the grid holds the brightness of points, four looks give the brightness of any rectangle. Blurring a picture and some ways of finding faces are built on that, because their work no longer depends on the size of the rectangle.' },
    { q: 'What if single trees change?', a: 'Then every total below and to the right of the tree changes too, in the worst case all of them. With many changes take a Fenwick tree with two dimensions: a change and a question both cost about log r · log c steps.' },
    { q: 'Can I fill the table with the same trick of four entries?', a: 'Yes: above plus left minus upper left plus the tree itself. A running total along the row does the same with fewer looks and is easier to get right.' },
    { q: 'Does it work with three dimensions?', a: 'Yes, with eight looks. Three slabs are taken away, the three edges where two of them meet are added back, and the corner where all three meet is taken away again.' },
    { q: 'Do numbers below zero do any harm?', a: 'No. Adding and taking away work for any numbers. Only the largest possible total has to fit into the type you use.' },
  ],
  related: ['sum-of-a-range-many-questions', 'largest-rectangle-of-ones', 'build-a-fenwick-tree'],
}
