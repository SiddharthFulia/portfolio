const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const num = (x) => `${x}`.replace('-', '−')
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const turned = (table) => table[0].map((_, c) => table.map((row) => row[c]))
const sumOf = (table, t, l, b, r) => block(t, l, b, r).reduce((s, [y, x]) => s + table[y][x], 0)
const fill = (rows, cols, value) => range(0, rows).map((r) => range(0, cols).map((c) => value(r, c)))
// The strips of a solution in JavaScript, with the parts exchanged in which the wrong ones differ
const strips = ({ outside = '', fresh = 'const seen = new Map([[0, 1]]);', ask = 'count += seen.get(total - goal) ?? 0;\n        seen.set(total, (seen.get(total) ?? 0) + 1);', add = 'total += column[c];', end = 'count' }) => `
function countBlocks(profit, goal) {
  const table = profit.length > profit[0].length ? profit[0].map((_, c) => profit.map((row) => row[c])) : profit;
  let count = 0;
  ${outside}
  for (let top = 0; top < table.length; top++) {
    const column = new Array(table[0].length).fill(0);
    for (let bottom = top; bottom < table.length; bottom++) {
      ${fresh}
      let total = 0;
      for (let c = 0; c < column.length; c++) {
        column[c] += table[bottom][c];
        ${add}
        ${ask}
      }
    }
  }
  return ${end};
}
`

export default {
  rank: 24001,
  title: 'Rectangles with a given sum',
  also: ['number of submatrices that sum to target', 'count submatrices with sum k', 'two-dimensional subarray sum', 'rectangle sum equals k'],
  level: 'hard',
  sections: ['hashing', 'arrays'],
  parts: { matrices: 'rectangles', hashing: 'frequency-counting', arrays: 'prefix-sums' },
  tags: ['matrix', 'prefix sums', 'hash map', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'An old report names a total, but not the shops and weeks it stands for. Count the blocks of a table that give it.',

  task: [
    'A chain of shops keeps a table: `profit[s][w]` is what shop `s` made in week `w`. The number is negative when the shop lost money in that week.',
    'An old report says that some neighbouring shops made exactly `goal` in some weeks in a row. It does not say which shops and weeks. So any rectangle of the table can be meant, from a single number up to the whole table.',
    'Return how many rectangles add up to exactly `goal`. Each place and each size counts on its own, also if the same numbers stand in it.',
  ],
  call: {
    name: 'countBlocks',
    takes: {
      profit: { type: 'int[][]', label: 'Profit of each shop and week', min: -1000000000, max: 1000000000, least: 1, upTo: 8000, most: 5 },
      goal: { type: 'int', label: 'Total in the report', min: -1000000000, max: 1000000000 },
    },
    gives: 'long',
    valid({ profit }) {
      const weeks = profit[0].length
      if (!weeks || profit.some((row) => row.length !== weeks)) return 'Profit: every shop needs the same number of weeks, at least one.'
      if (Math.max(weeks, profit.length) > 8000 || Math.min(weeks, profit.length) > 20) return 'Profit: one side of the table has at most 8,000 entries, the other at most 20.'
    },
  },
  examples: [
    { in: { profit: [[2, 1, 6, -4], [3, -4, -1, 5], [-3, 2, 4, 2]], goal: 8 }, out: 5, why: 'Counted from 0: shops 0 and 1 in all weeks, all shops in weeks 1 and 2, shops 1 and 2 in all weeks and again without week 0, and shop 2 alone in weeks 1 to 3.' },
    { in: { profit: [[5, 5], [5, 5], [5, 5]], goal: 10 }, out: 7, why: 'Two neighbours make 10. 3 pairs lie side by side and 4 lie one above the other.' },
    { in: { profit: [[3, -3, 3]], goal: 0 }, out: 2, why: 'The first two weeks cancel each other, and so do the last two. An empty rectangle is none.' },
  ],
  limits: [
    { is: 'One side with 1 to 8,000 entries, the other with at most 20', met: ({ profit }) => profit.length === 8000 && profit[0].length === 20, so: 'Such a table has 6.7 billion rectangles. And it makes a large difference which of the two sides is looked at in pairs.' },
    { is: 'Profits and total between -1,000,000,000 and 1,000,000,000', so: 'The sum of a rectangle can have 15 digits, and the number of rectangles can be too large for 32 bits as well.' },
  ],
  hints: [
    'How would you count if the table had only one row? Think of the total of everything up to a place.',
    'Decide on a first and a last row. Each column then belongs to the rectangle with all its numbers or not at all, so one number per column is enough.',
    'For such a row of numbers walk from the left and carry the total. A stretch that ends here fits if the total in front of it was smaller by `goal`. How often was that so? And which side of the table has fewer pairs?',
  ],
  asks: {
    views: { profit: { type: 'grid', label: 'profit: rows are shops, columns weeks' } },
    *steps({ profit }) {
      const draw = (say, tone = {}) => ({ say, profit: { rows: profit, top: profit[0].map((_, c) => c), left: profit.map((_, r) => `shop ${r}`), tone } })
      yield draw('Three shops and four weeks. The report says 8, but not where.')
      yield draw('It can be shop 2 in the last three weeks: 2 + 4 + 2 = 8.', { good: block(2, 1, 2, 3) })
      yield draw('It can also be all shops in weeks 1 and 2: 1 + 6 − 4 − 1 + 2 + 4 = 8.', { good: block(0, 1, 2, 2) })
      yield draw('2 and 6 make 8 as well, but week 1 lies between them. Such a choice is no rectangle.', { bad: [[0, 0], [0, 2]] })
      yield draw('Shops 1 and 2 made 8 in weeks 1 to 3. With week 0 it stays 8, because 3 − 3 = 0. That counts twice.', { good: block(1, 1, 2, 3), pair: block(1, 0, 2, 0) })
      yield draw('The fifth one is the block of shops 0 and 1 over all four weeks. So the answer is 5.', { good: block(0, 0, 1, 3) })
    },
  },
  hidden: [
    { name: 'A single number that fits', in: { profit: [[7]], goal: 7 }, breaks: 'Starting with an empty table of totals. Nothing stands in front of the first column, and this nothing has the total 0.', catches: ['Forgets that a block may begin in the first column'] },
    { name: 'A single number, wanted is 0', in: { profit: [[4]], goal: 0 }, breaks: 'Writing the total down first and asking afterwards. Then 4 finds itself, and an empty rectangle is counted.', catches: ['Writes a total down before it asks'] },
    { name: 'Quiet weeks around a good one', in: { profit: [[0, 0, 6, 0]], goal: 6 }, breaks: 'Remembering only that a total was there, not how often. In front of the 6 the total 0 was there three times.', catches: ['Notes only whether a total was there'] },
    { name: 'One shop with ups and downs', in: { profit: [[6, -4, 5, -2, 3, -1]], goal: 7 }, breaks: 'Moving the left edge on as soon as the total is too large. A loss that comes later can bring it down to 7 again.', catches: ['Shrinks a window when the total is too large'] },
    { name: 'One week, many shops', in: { profit: [[2], [-5], [3], [4], [-2], [2]], goal: 2 }, breaks: 'Looking for stretches inside the rows only. Here each row has a single number, and the blocks stand upright.', catches: ['Shrinks a window when the total is too large', 'Notes only whether a total was there'] },
    { name: 'Two strips, one below the other', in: { profit: [[1, 1], [2, 4]], goal: 5 }, breaks: 'Keeping the totals of the strip before. The first row leaves a 1 and a 2 behind, and 6 minus 1 is exactly 5.', catches: ['Keeps the totals of the strip before'] },
    { name: 'More than four billion', in: { profit: [[1000000000, 1000000000, 1000000000, 1000000000, 294967296]], goal: 0 }, breaks: 'Adding up in 32 bits. All five together are 4,294,967,296, which is exactly where such a number begins again at 0.', catches: ['Counts and adds in 32 bits'] },
    { name: 'Large losses', in: { profit: [[-1000000000, -1000000000], [-1000000000, -1000000000], [705032704, 0]], goal: 1000000000 }, breaks: 'Totals with 32 bits. The table adds up to −3,294,967,296, and there this number becomes 1,000,000,000.', catches: ['Counts and adds in 32 bits'] },
    { name: 'Every number is the same', in: { profit: [[-1000000000, -1000000000, -1000000000], [-1000000000, -1000000000, -1000000000]], goal: -1000000000 }, breaks: 'Counting equal numbers once. All six single numbers fit, and each stands at a place of its own.', catches: ['Forgets that a block may begin in the first column'] },
    { name: 'Twenty shops, twenty weeks', size: 20, make: (r, n) => ({ profit: fill(Math.min(20, n), Math.min(20, n), () => r.int(-5, 5)), goal: 3 }), breaks: 'Totals that stay from one strip to the next. 210 strips follow each other here, and each has to begin with nothing but the 0.', catches: ['Keeps the totals of the strip before', 'Forgets that a block may begin in the first column', 'Notes only whether a total was there', 'Shrinks a window when the total is too large'] },
    { name: 'A hundred shops, twenty weeks', size: 100, make: (r, n) => ({ profit: fill(n, Math.min(20, n), () => r.int(-9, 9)), goal: -4 }), breaks: 'A window that shrinks when the total is above −4. Nearly half of all numbers are losses, so this throws away blocks that would still fit.', catches: ['Shrinks a window when the total is too large'] },
    { name: 'Largest size, many shops', size: 8000, make: 'random', breaks: 'Pairs of shops. There are 32 million of them, but only 210 pairs of weeks. And all 6.7 billion rectangles one by one are too many anyway.', catches: ['every-rectangle'] },
    { name: 'Largest size, many weeks', size: 8000, make: (r, n) => ({ profit: fill(Math.min(20, n), n, () => r.int(-1000000000, 1000000000)), goal: 1000000000 }), breaks: 'Trying the last week of each rectangle one after the other. For one strip alone that makes 32 million rectangles.', catches: ['every-rectangle'] },
    { name: 'Largest size, no profit at all', size: 8000, make: (r, n) => ({ profit: fill(n, Math.min(20, n), () => 0), goal: 0 }), want: ({ profit: { length: n, 0: { length: m } } }) => (n * (n + 1) * m * (m + 1)) / 4, breaks: 'A counter with 32 bits. All rectangles fit, 6,720,840,000 of them, and such a counter ends at 2,147,483,647.', catches: ['every-rectangle', 'Counts and adds in 32 bits'] },
  ],
  random(r, n) {
    if (n) return { profit: fill(n, Math.min(20, n), () => r.int(-50, 50)), goal: r.int(-9, 9) }
    const high = r.pick([2, 4, 6]), rows = r.int(1, 4), cols = r.int(1, 5)
    return { profit: fill(rows, cols, () => r.int(-high, high)), goal: r.int(-high, high) }
  },
  worst: (n) => ({ profit: fill(n, Math.min(20, n), (r, c) => ((r * 37 + c * 53 + r * c) % 199) - 99), goal: 7 }),

  approaches: [
    {
      id: 'every-rectangle',
      name: 'Add up every rectangle',
      time: 'O(r² · c²)', space: 'O(r · c)', growth: false,
      cost: 'A rectangle has a first and a last row, a first and a last column. With r rows and c columns that is about r² / 2 times c² / 2 choices, each with four looks into a table. For 100 by 20 it is a million, for 8,000 by 20 it is 6.7 billion.',
      idea: [
        'Go through all rectangles and compare the total of each with the goal.',
        'So that no total has to be added up again and again, write down once what lies above and to the left of each point. The total of a rectangle is then the value at its lower right end, minus the part above it, minus the part to the left. The corner that was taken away twice comes back once.',
      ],
      right: 'Every rectangle has exactly one first row, last row, first column and last column, so the four loops meet each one once. The four looks give its exact total. Nothing is left out and nothing is counted twice.',
      use: 'For tables with a few hundred numbers, and to check a quicker solution.',
      views: { profit: { type: 'grid', label: 'profit' } },
      *steps({ profit, goal }) {
        const rows = profit.length, cols = profit[0].length
        let count = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { goal: num(goal), count }, profit: { rows: profit, top: range(0, cols), left: range(0, rows).map((r) => `shop ${r}`), tone } })
        yield draw('totals', `Write down the totals from the upper left corner first. Then each rectangle is a matter of four looks.`)
        for (let top = 0; top < rows; top++) for (let left = 0; left < cols; left++) {
          const fits = block(top, left, rows - 1, cols - 1).filter(([b, r]) => sumOf(profit, top, left, b, r) === goal), all = (rows - top) * (cols - left)
          const where = `Shop ${top}, week ${left} as the upper left corner: ${all === 1 ? 'only the number itself' : `${all} rectangles`}`
          if (!fits.length) { yield draw('try', `${where}. ${all === 1 ? `That is ${num(profit[top][left])}, not ${num(goal)}` : `None of them makes ${num(goal)}`}.`, { now: [[top, left]], pair: block(top, left, rows - 1, cols - 1).slice(1) }); continue }
          for (const [i, [b, r]] of fits.entries()) {
            count++
            yield draw(['try', 'fits'], i ? `From the same corner down to shop ${b}, week ${r} it is ${num(goal)} once more. That makes ${count}.` : `${where}. ${all === 1 ? '' : `Down to shop ${b}, week ${r} `}${all === 1 ? 'I' : 'i'}t makes ${num(goal)}, so count ${count}.`, { now: [[top, left]], good: block(top, left, b, r).slice(1) })
          }
        }
        yield draw('end', `Every corner had its turn. ${count === 1 ? '1 rectangle makes' : `${count} rectangles make`} ${num(goal)}.`)
        return count
      },
      code: {
        python: `
def count_blocks(profit, goal):
    rows, cols = len(profit), len(profit[0])
    sums = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            sums[r + 1][c + 1] = (profit[r][c] + sums[r][c + 1]      #@ totals
                                  + sums[r + 1][c] - sums[r][c])     #@ totals
    count = 0
    for top in range(rows):
        for left in range(cols):
            for bottom in range(top + 1, rows + 1):
                for right in range(left + 1, cols + 1):
                    total = (sums[bottom][right] - sums[top][right]  #@ try
                             - sums[bottom][left] + sums[top][left]) #@ try
                    if total == goal:
                        count += 1                                   #@ fits
    return count                                                     #@ end
`,
        js: `
function countBlocks(profit, goal) {
  const rows = profit.length, cols = profit[0].length;
  const sums = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      sums[r + 1][c + 1] = profit[r][c] + sums[r][c + 1]     //@ totals
        + sums[r + 1][c] - sums[r][c];                       //@ totals
    }
  }
  let count = 0;
  for (let top = 0; top < rows; top++) {
    for (let left = 0; left < cols; left++) {
      for (let bottom = top + 1; bottom <= rows; bottom++) {
        for (let right = left + 1; right <= cols; right++) {
          const total = sums[bottom][right] - sums[top][right]       //@ try
            - sums[bottom][left] + sums[top][left];          //@ try
          if (total === goal) count++;                       //@ fits
        }
      }
    }
  }
  return count;                                              //@ end
}
`,
        java: `
class Solution {
  static long countBlocks(int[][] profit, int goal) {
    int rows = profit.length, cols = profit[0].length;
    long[][] sums = new long[rows + 1][cols + 1];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        sums[r + 1][c + 1] = profit[r][c] + sums[r][c + 1]   //@ totals
            + sums[r + 1][c] - sums[r][c];                   //@ totals
      }
    }
    long count = 0;
    for (int top = 0; top < rows; top++) {
      for (int left = 0; left < cols; left++) {
        for (int bottom = top + 1; bottom <= rows; bottom++) {
          for (int right = left + 1; right <= cols; right++) {
            long total = sums[bottom][right] - sums[top][right]      //@ try
                - sums[bottom][left] + sums[top][left];      //@ try
            if (total == goal) count++;                      //@ fits
          }
        }
      }
    }
    return count;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countBlocks(const vector<vector<int>>& profit, int goal) {
  int rows = profit.size(), cols = profit[0].size();
  vector<vector<long long>> sums(rows + 1, vector<long long>(cols + 1));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      sums[r + 1][c + 1] = profit[r][c] + sums[r][c + 1]     //@ totals
          + sums[r + 1][c] - sums[r][c];                     //@ totals
    }
  }
  long long count = 0;
  for (int top = 0; top < rows; top++) {
    for (int left = 0; left < cols; left++) {
      for (int bottom = top + 1; bottom <= rows; bottom++) {
        for (int right = left + 1; right <= cols; right++) {
          long long total = sums[bottom][right] - sums[top][right]   //@ try
              - sums[bottom][left] + sums[top][left];        //@ try
          if (total == goal) count++;                        //@ fits
        }
      }
    }
  }
  return count;                                              //@ end
}
`,
      },
    },
    {
      id: 'strips-and-totals',
      name: 'Press strips and remember totals',
      time: 'O(s² · l)', space: 'O(l)', growth: false,
      cost: 's is the shorter side of the table, l the longer one. With s = 20 there are 210 strips. Each walks once along the 8,000 places of the longer side and asks a map at each, so about 1.7 million questions in all.',
      idea: [
        'Fix a first and a last row. What lies between them is a strip, and a rectangle that fills its height takes each column whole. So add up each column, and the strip is pressed into a single row of numbers.',
        'In this row walk from the left and carry the total. A stretch makes `goal` if the total at its end is larger by `goal` than the total in front of it. So at each place ask how many earlier totals were `total − goal`. A map keeps the answer ready.',
        'When the last row moves down by one, only that row is added to the columns. And since the pairs of rows are the expensive part, turn the table first if it has more rows than columns.',
      ],
      right: 'Each rectangle lies in exactly one strip and fills its height. There it is a stretch of columns, and its sum is the total at its end minus the total in front of its first column. The walk meets the end once, and at that moment the map holds all totals in front of it, each with its number, the empty beginning included. So every fitting rectangle is counted once. Turning the table moves the rectangles, but changes none.',
      use: 'When numbers can be negative. If none is, a window with two edges that only move right does the same without a map.',
      views: { profit: { type: 'grid', label: 'the strip in the table' }, strip: { type: 'grid', label: 'pressed into one row' }, seen: { type: 'map', label: 'seen: totals so far, and how often' } },
      *steps({ profit, goal }) {
        const turn = profit.length > profit[0].length, table = turn ? turned(profit) : profit, rows = table.length, cols = table[0].length, line = range(0, cols)
        const names = range(0, rows).map((r) => `${turn ? 'week' : 'shop'} ${r}`), strip = (t, b) => (t === b ? names[t] : `${names[t].slice(0, 4)}s ${t} to ${b}`)
        let count = 0, column = Array(cols).fill(0), seen = new Map()
        const draw = (at, say, vars, tone = {}, run = [], marks = {}, keys = {}) => ({
          at, say, vars: { count, ...vars },
          profit: { rows: table, top: line, left: names, tone },
          strip: { rows: [column, line.map((c) => run[c] ?? '')], top: line, left: ['column', 'total'], tone: marks },
          seen: { pairs: new Map(seen), tone: keys },
        })
        yield draw([...(turn ? ['turn'] : []), 'begin'], `${turn ? `There are more shops than weeks, so turn the table. ` : ''}${rows === 1 ? 'One row is the only strip there is' : `${rows} rows make ${(rows * (rows + 1)) / 2} strips, ${cols} columns would make ${(cols * (cols + 1)) / 2}. Take the rows`}.`, { goal: num(goal) })
        for (let top = 0; top < rows; top++) {
          column = Array(cols).fill(0)
          for (let bottom = top; bottom < rows; bottom++) {
            column = column.map((x, c) => x + table[bottom][c]); seen = new Map([[0, 1]])
            const old = block(top, 0, bottom - 1, cols - 1), now = block(bottom, 0, bottom, cols - 1), first = !top && !bottom, run = []
            yield draw(top === bottom ? ['new', 'press', 'empty'] : ['press', 'empty'], top === bottom ? `${bottom ? `A new strip with ${names[top]} alone.` : `The first strip is ${names[top]} alone.`} ${first ? 'Before the first column the total is 0, so 0 was there once.' : 'The map is empty again, but for the 0.'}` : `Add ${names[bottom]} to the strip. The columns become ${join(column.map(num))}, and the map begins anew.`, {}, { pair: old, now }, [], { now: line.map((c) => [0, c]) }, { now: [0] })
            let total = 0, met = 0
            for (const c of line) {
              total += column[c]; run.push(total)
              const before = seen.get(total - goal) ?? 0, need = total - goal, starts = [0, ...run.slice(0, -1)].flatMap((x, i) => (x === need ? [i] : []))
              count += before; met += before
              const last = c === cols - 1
              if (first && !before) { seen.set(total, (seen.get(total) ?? 0) + 1); yield draw(['press', 'walk', 'ask', 'keep'], `Total ${num(total)} after column ${c}. A block that ends here needs a total of ${num(total)} − ${goal < 0 ? `(${num(goal)})` : goal} = ${num(need)} before it. There was none.`, { total: num(total) }, { pair: [...old, ...now] }, run, { now: [[0, c], [1, c]] }, { now: [total] }); continue }
              if (before) {
                const shown = draw(['press', 'walk', 'ask'], `Total ${num(total)} after column ${c}, and ${num(need)} ${before === 1 ? 'was there once before' : `was there ${before === 2 ? 'twice' : `${before} times`}`}. So ${before === 1 ? 'a block ends' : `${before} blocks end`} here, from ${before === 1 ? 'column' : 'columns'} ${join(starts)}.`, { total: num(total) }, { good: block(top, Math.max(...starts), bottom, c), pair: block(top, Math.min(...starts), bottom, Math.max(...starts) - 1) }, run, { good: line.filter((k) => k >= Math.max(...starts) && k <= c).map((k) => [0, k]), pair: line.filter((k) => k >= Math.min(...starts) && k < Math.max(...starts)).map((k) => [0, k]), now: [[1, c]] }, { good: [need] })
                seen.set(total, (seen.get(total) ?? 0) + 1)
                yield shown
                continue
              }
              seen.set(total, (seen.get(total) ?? 0) + 1)
              if (last && !met) yield draw(['press', 'walk', 'ask', 'keep'], `The totals of ${strip(top, bottom)} are ${join(run.map(num))}. None of them is ${num(goal)} more than one before it, the 0 at the start included.`, { total: num(total) }, { gone: [...old, ...now] }, run, { gone: line.flatMap((k) => [[0, k], [1, k]]) })
            }
          }
        }
        yield draw('end', `All strips are done. ${count === 1 ? '1 rectangle makes' : `${count} rectangles make`} ${num(goal)}.`, {}, {}, [])
        return count
      },
      code: {
        python: `
def count_blocks(profit, goal):
    if len(profit) > len(profit[0]):
        profit = [list(row) for row in zip(*profit)]     #@ turn
    rows, cols = len(profit), len(profit[0])
    count = 0                                            #@ begin
    for top in range(rows):
        column = [0] * cols                              #@ new
        for bottom in range(top, rows):
            seen = {0: 1}                                #@ empty
            total = 0                                    #@ empty
            for c in range(cols):
                column[c] += profit[bottom][c]           #@ press
                total += column[c]                       #@ walk
                count += seen.get(total - goal, 0)       #@ ask
                seen[total] = seen.get(total, 0) + 1     #@ keep
    return count                                         #@ end
`,
        js: `
function countBlocks(profit, goal) {
  if (profit.length > profit[0].length) {
    profit = profit[0].map((_, c) => profit.map((row) => row[c]));   //@ turn
  }
  const rows = profit.length, cols = profit[0].length;
  let count = 0;                                         //@ begin
  for (let top = 0; top < rows; top++) {
    const column = new Array(cols).fill(0);              //@ new
    for (let bottom = top; bottom < rows; bottom++) {
      const seen = new Map([[0, 1]]);                    //@ empty
      let total = 0;                                     //@ empty
      for (let c = 0; c < cols; c++) {
        column[c] += profit[bottom][c];                  //@ press
        total += column[c];                              //@ walk
        count += seen.get(total - goal) ?? 0;            //@ ask
        seen.set(total, (seen.get(total) ?? 0) + 1);     //@ keep
      }
    }
  }
  return count;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countBlocks(int[][] profit, int goal) {
    if (profit.length > profit[0].length) profit = turned(profit);   //@ turn
    int rows = profit.length, cols = profit[0].length;
    long count = 0;                                      //@ begin
    for (int top = 0; top < rows; top++) {
      long[] column = new long[cols];                    //@ new
      for (int bottom = top; bottom < rows; bottom++) {
        Map<Long, Integer> seen = new HashMap<>();       //@ empty
        seen.put(0L, 1);                                 //@ empty
        long total = 0;                                  //@ empty
        for (int c = 0; c < cols; c++) {
          column[c] += profit[bottom][c];                //@ press
          total += column[c];                            //@ walk
          count += seen.getOrDefault(total - goal, 0);   //@ ask
          seen.merge(total, 1, Integer::sum);            //@ keep
        }
      }
    }
    return count;                                        //@ end
  }

  static int[][] turned(int[][] table) {
    int[][] out = new int[table[0].length][table.length];
    for (int r = 0; r < table.length; r++) {
      for (int c = 0; c < table[0].length; c++) out[c][r] = table[r][c];
    }
    return out;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> turned(const vector<vector<int>>& table) {
  vector<vector<int>> out(table[0].size(), vector<int>(table.size()));
  for (size_t r = 0; r < table.size(); r++) {
    for (size_t c = 0; c < table[0].size(); c++) out[c][r] = table[r][c];
  }
  return out;
}

long long countBlocks(vector<vector<int>>& profit, int goal) {
  if (profit.size() > profit[0].size()) profit = turned(profit);     //@ turn
  int rows = profit.size(), cols = profit[0].size();
  long long count = 0;                                   //@ begin
  for (int top = 0; top < rows; top++) {
    vector<long long> column(cols);                      //@ new
    for (int bottom = top; bottom < rows; bottom++) {
      unordered_map<long long, int> seen = {{0, 1}};     //@ empty
      long long total = 0;                               //@ empty
      for (int c = 0; c < cols; c++) {
        column[c] += profit[bottom][c];                  //@ press
        total += column[c];                              //@ walk
        auto before = seen.find(total - goal);           //@ ask
        if (before != seen.end()) count += before->second;       //@ ask
        seen[total]++;                                   //@ keep
      }
    }
  }
  return count;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets that a block may begin in the first column', js: strips({ fresh: 'const seen = new Map();' }) },
    { name: 'Notes only whether a total was there', js: strips({ fresh: 'const seen = new Set([0]);', ask: 'if (seen.has(total - goal)) count++;\n        seen.add(total);' }) },
    { name: 'Shrinks a window when the total is too large', js: strips({ fresh: 'let left = 0;', ask: 'while (total > goal && left < c) total -= column[left++];\n        if (total === goal) count++;' }) },
    { name: 'Keeps the totals of the strip before', js: strips({ outside: 'const seen = new Map([[0, 1]]);', fresh: '' }) },
    { name: 'Writes a total down before it asks', js: strips({ ask: 'seen.set(total, (seen.get(total) ?? 0) + 1);\n        count += seen.get(total - goal) ?? 0;' }) },
    { name: 'Counts and adds in 32 bits', js: strips({ add: 'total = (total + column[c]) | 0;', end: 'count | 0' }) },
  ],
  mistakes: [
    { title: 'Starting with an empty map', text: 'In front of the first column the total is 0. Without this entry every block that begins at the left edge of the strip is missed.', wrong: 'Forgets that a block may begin in the first column', shows: { profit: [[2, 9]], goal: 11 } },
    { title: 'A set instead of a counter', text: 'With zeros and losses a total comes back. Each earlier place with this total is the beginning of a block of its own, so keep how often it was there.', wrong: 'Notes only whether a total was there', shows: { profit: [[4, -4, 6]], goal: 6 } },
    { title: 'Sliding a window', text: 'A window may only drop numbers on the left if adding one never makes the total smaller. A single loss is enough to break this.', wrong: 'Shrinks a window when the total is too large', shows: { profit: [[6, 5, -4]], goal: 7 } },
    { title: 'Totals of another strip', text: 'The map belongs to one strip. When a row is added or a new first row begins, all column sums change, and old totals say nothing any more.', wrong: 'Keeps the totals of the strip before', shows: { profit: [[2, 1], [4, 2]], goal: 6 } },
    { title: 'Asking after writing', text: 'For `goal` = 0 a total would find itself and count a block without any column. Ask first, then write it down.', wrong: 'Writes a total down before it asks', shows: { profit: [[8, 3]], goal: 0 } },
    { title: 'Pairs of the longer side', text: 'Twenty columns and 8,000 rows give 32 million strips of rows, but only 210 strips of columns. Turning the table costs 160,000 steps and saves nearly all others.' },
  ],
  questions: [
    { q: 'How often does the same total come back?', a: 'As often as there are blocks with the sum 0 in a strip. In a table full of zeros each strip of 8,000 places has the total 0 at all of them, and the map has a single entry with a large number.' },
    { q: 'What if only squares may be counted?', a: 'Then the strips do not help, because height and width belong together. For each upper left corner try every side with the table of totals. That is r · c · s steps, if s is the shorter side.' },
    { q: 'Can I get the rectangles themselves, not only their number?', a: 'Yes. Keep a list of places for each total instead of a number. The work then also grows with the number of rectangles found, and that can be billions.' },
    { q: 'How do I find the rectangle whose sum comes closest to a limit?', a: 'A map finds only exact matches, so it has to go. In a sorted list of the totals seen so far, a binary search finds the one that leaves the least room under the limit. That costs a factor of log c.' },
    { q: 'Why does the map not slow down with large numbers?', a: 'It looks at the whole number once to find its box, and that takes the same time for 8 as for 80 billion. Only how many different totals there are decides about the memory, at most one for each place of the longer side and the 0.' },
  ],
  related: ['count-stretches-with-given-sum', 'rectangle-with-the-largest-sum', 'sums-of-rectangles-in-a-grid', 'count-downward-paths-with-given-sum'],
}
