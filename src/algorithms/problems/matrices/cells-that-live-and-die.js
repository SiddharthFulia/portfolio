const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cell = (r, c) => `row ${r}, column ${c}`
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const around = (grid, r, c) => range(Math.max(r - 1, 0), Math.min(r + 2, grid.length)).flatMap((y) => range(Math.max(c - 1, 0), Math.min(c + 2, grid[0].length)).map((x) => [y, x])).filter(([y, x]) => y !== r || x !== c)
const living = (grid, r, c) => around(grid, r, c).filter(([y, x]) => grid[y][x] % 2)
const rule = (n, now) => (n === 3 || (n === 2 && now) ? 1 : 0)
const after = (grid) => grid.map((row, r) => row.map((x, c) => rule(living(grid, r, c).length, x)))
const number = (n) => (n === 0 ? 'no daisy' : n === 1 ? 'one daisy' : `${n} daisies`)
// What the rule says for a plot with x now and n daisies around it
const verdict = (x, n) => (x ? (n < 2 ? 'Too few, it dies.' : n > 3 ? 'Too many, it dies.' : 'It lives on.') : n === 3 ? 'Exactly three, so a new one grows.' : 'Not three, so it stays empty.')

export default {
  rank: 379,
  title: 'Cells that live and die',
  known: ['Conway’s Game of Life'],
  also: ['game of life', 'cellular automaton'],
  level: 'medium',
  tags: ['matrix', 'simulation', 'bit tricks'],
  topics: ['arrays'],
  about: 'All cells of a grid change at the same moment, each by its eight neighbours. Give the next picture, best without a second grid.',

  task: [
    'A meadow is divided into square plots. In the grid a `1` is a plot with a daisy and a `0` is an empty one. Each plot has up to eight neighbours: those beside it and those at its corners. Beyond the edge of the meadow nothing grows.',
    'From one spring to the next, all plots change at the same moment. A daisy with two or three daisies around it lives on. With fewer it is not pollinated, with more it gets no light, and in both cases it dies. On an empty plot a new daisy grows if exactly three neighbours have one.',
    'Return the meadow of the next spring. You may change the given grid.',
  ],
  call: {
    name: 'nextSpring',
    takes: { meadow: { type: 'int[][]', label: 'Meadow, row by row', min: 0, max: 1, least: 1, upTo: 200, most: 6 } },
    gives: 'int[][]',
    valid({ meadow }) {
      if (!meadow[0].length || meadow.some((row) => row.length !== meadow[0].length)) return 'Meadow: all rows need the same number of plots, at least one.'
      if (meadow[0].length > 200) return 'Meadow: at most 200 plots in a row.'
    },
  },
  examples: [
    { in: { meadow: [[0, 0, 1, 1, 0], [1, 1, 0, 1, 0], [0, 1, 1, 0, 0], [1, 0, 0, 0, 1]] }, out: [[0, 1, 1, 1, 0], [1, 0, 0, 1, 0], [0, 0, 1, 1, 0], [0, 1, 0, 0, 0]], why: 'The daisy at the lower right stands alone and dies. The one in row 1, column 1 has four around it and dies too. In row 0, column 1 a new one grows, because three neighbours have one.' },
    { in: { meadow: [[1, 1], [1, 0]] }, out: [[1, 1], [1, 1]], why: 'Each daisy sees two others and lives on. The empty plot sees three, so a new one grows there.' },
    { in: { meadow: [[1, 0, 1]] }, out: [[0, 0, 0]], why: 'Both daisies have none around them. The plot between them sees only two, and that is not enough for a new one.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'That is up to 40,000 plots with eight neighbours each. One walk over the grid is fast in any case, so the real question is how much memory you need.' },
    { is: 'All plots change at the same moment', so: 'A plot that has changed must still be counted by its neighbours as it was before.' },
  ],
  hints: [
    'What goes wrong if you write the new value into the grid and then go on to the next plot?',
    'Which plots still need the old value of a row once you have worked out the row below it?',
    'A plot holds only 0 or 1, but an int can hold much more. Can one number say what is there now and also what will be there next spring?',
  ],
  asks: {
    views: { meadow: { type: 'grid', label: '1 = daisy, 0 = empty plot' } },
    *steps({ meadow }) {
      const draw = (say, tone = {}, rows = meadow) => ({ say, meadow: { ...named(rows), tone } }), look = (r, c, how) => ({ now: [[r, c]], pair: around(meadow, r, c), [how]: living(meadow, r, c) })
      yield draw('Every 1 is a plot with a daisy. What counts for a plot are the eight plots around it, corners too. At the edge there are fewer.', { now: [[1, 1]], pair: around(meadow, 1, 1) })
      yield draw('The daisy in row 0, column 2 has three daisies around it. With two or three it lives on.', look(0, 2, 'good'))
      yield draw('The daisy in row 1, column 1 has four around it. That is too many, and it dies. With none or one it would die as well.', look(1, 1, 'bad'))
      yield draw('Row 0, column 1 is empty and has exactly three daisies around it. Here a new one grows.', look(0, 1, 'good'))
      const next = after(meadow), list = next.flatMap((row, r) => row.map((x, c) => [r, c, x]))
      yield draw('All plots change at the same moment. So this is the meadow of the next spring: green plots are new or live on, red ones have died.', { good: list.filter(([, , x]) => x).map(([r, c]) => [r, c]), bad: list.filter(([r, c, x]) => !x && meadow[r][c]).map(([r, c]) => [r, c]) }, next)
    },
  },
  cases: [
    { name: 'One daisy alone', in: { meadow: [[1]] } },
    { name: 'An empty meadow', in: { meadow: [[0, 0, 0], [0, 0, 0]] } },
    { name: 'Daisies everywhere', in: { meadow: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]] } },
    { name: 'A block that never changes', in: { meadow: [[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]] } },
    { name: 'Three in a row, away from the edge', in: { meadow: [[0, 0, 0], [0, 0, 0], [1, 1, 1], [0, 0, 0], [0, 0, 0]] } },
    { name: 'Neighbours only at the corners', in: { meadow: [[1, 0, 1], [0, 1, 0], [1, 0, 1]] } },
    { name: 'Opposite edges are not neighbours', in: { meadow: [[1, 0, 0, 1], [1, 0, 0, 1], [0, 0, 0, 0], [1, 0, 0, 1]] } },
    { name: 'A single column', in: { meadow: [[1], [1], [1], [0], [1]] } },
  ],
  large: [60, 200],
  random(r, n) {
    const rows = n ?? r.int(2, 5), cols = n ?? r.int(2, 6), full = r.pick([0.3, 0.45, 0.6])
    return { meadow: r.list(rows, () => r.list(cols, () => (r.chance(full) ? 1 : 0))) }
  },
  worst: (n) => ({ meadow: range(0, n).map((r) => range(0, n).map((c) => ((r * r + c * 3) % 5 < 2 ? 1 : 0))) }),

  approaches: [
    {
      id: 'write-into-a-second-grid',
      name: 'Write into a second grid',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'With r rows and c columns: every plot looks at up to eight neighbours, and the second grid has as many plots as the first.',
      idea: [
        'Lay a second, empty grid beside the first. For each plot count the daisies around it in the old grid, apply the rule and write the result into the new grid.',
        'The old grid is only read, so it does not matter in which order you go through the plots. All of them see the meadow of this spring.',
      ],
      right: 'Each new value depends only on old values, and those never change while you work. So the result is the same as if all plots had changed at one moment.',
      use: 'The clearest version, and the best one as long as memory does not matter. For many springs in a row, swap the two grids each time.',
      views: { meadow: { type: 'grid', label: 'this spring, only read' }, next: { type: 'grid', label: 'next spring' } },
      *steps({ meadow }) {
        const next = meadow.map((row) => row.map(() => ''))
        yield { at: 'begin', say: 'The new grid is empty. Fill it plot by plot, and count only in the old one.', vars: {}, meadow: named(meadow), next: named(next) }
        for (const [r, row] of meadow.entries()) for (const [c, x] of row.entries()) {
          const near = living(meadow, r, c), n = near.length
          next[r][c] = rule(n, x)
          yield { at: next[r][c] ? ['count', 'rule', 'alive'] : ['count', 'rule'], say: `${x ? 'The daisy in' : 'The empty plot in'} ${cell(r, c)} has ${number(n)} around it. ${verdict(x, n)}`, vars: { r, c, count: n }, meadow: { ...named(meadow), tone: { pair: around(meadow, r, c), good: near, now: [[r, c]] } }, next: { ...named(next), tone: { now: [[r, c]] } } }
        }
        yield { at: 'done', say: 'Every plot has its new value. The new grid is the answer.', vars: {}, meadow: named(meadow), next: { ...named(next), tone: { good: next.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) } } }
        return next
      },
      code: {
        python: `
def next_spring(meadow):
    rows, cols = len(meadow), len(meadow[0])
    result = [[0] * cols for _ in range(rows)]          #@ begin
    for r in range(rows):
        for c in range(cols):
            count = -meadow[r][c]                       # without the plot itself
            for y in range(max(r - 1, 0), min(r + 2, rows)):
                for x in range(max(c - 1, 0), min(c + 2, cols)):
                    count += meadow[y][x]               #@ count
            if count == 3 or (count == 2 and meadow[r][c] == 1):   #@ rule
                result[r][c] = 1                        #@ alive
    return result                                       #@ done
`,
        js: `
function nextSpring(meadow) {
  const rows = meadow.length, cols = meadow[0].length;
  const result = meadow.map(() => Array(cols).fill(0));   //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let count = -meadow[r][c];                        // without the plot itself
      for (let y = Math.max(r - 1, 0); y < Math.min(r + 2, rows); y++) {
        for (let x = Math.max(c - 1, 0); x < Math.min(c + 2, cols); x++) {
          count += meadow[y][x];                        //@ count
        }
      }
      if (count === 3 || (count === 2 && meadow[r][c] === 1)) {   //@ rule
        result[r][c] = 1;                               //@ alive
      }
    }
  }
  return result;                                        //@ done
}
`,
        java: `
class Solution {
  static int[][] nextSpring(int[][] meadow) {
    int rows = meadow.length, cols = meadow[0].length;
    int[][] result = new int[rows][cols];                   //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int count = -meadow[r][c];                          // without the plot itself
        for (int y = Math.max(r - 1, 0); y < Math.min(r + 2, rows); y++) {
          for (int x = Math.max(c - 1, 0); x < Math.min(c + 2, cols); x++) {
            count += meadow[y][x];                          //@ count
          }
        }
        if (count == 3 || (count == 2 && meadow[r][c] == 1)) {   //@ rule
          result[r][c] = 1;                                 //@ alive
        }
      }
    }
    return result;                                          //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> nextSpring(const vector<vector<int>>& meadow) {
  int rows = meadow.size(), cols = meadow[0].size();
  vector<vector<int>> result(rows, vector<int>(cols, 0));   //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int count = -meadow[r][c];                            // without the plot itself
      for (int y = max(r - 1, 0); y < min(r + 2, rows); y++) {
        for (int x = max(c - 1, 0); x < min(c + 2, cols); x++) {
          count += meadow[y][x];                            //@ count
        }
      }
      if (count == 3 || (count == 2 && meadow[r][c] == 1)) {   //@ rule
        result[r][c] = 1;                                   //@ alive
      }
    }
  }
  return result;                                            //@ done
}
`,
      },
    },
    {
      id: 'remember-two-old-rows',
      name: 'Remember only two old rows',
      time: 'O(r · c)', space: 'O(c)',
      cost: 'The work is the same as before. Apart from the grid only two rows are kept, however many rows the meadow has.',
      idea: [
        'Write into the grid itself, row by row from top to bottom. When you work on a row, the one below it is still old. Two old rows would be lost: the one above, which was overwritten a moment ago, and the present one.',
        'So copy each row before you change it. The copy of the row above and the copy of this row, together with the untouched row below, hold all the neighbours you need. Then the copy of this row becomes the copy of the row above for the next one.',
      ],
      right: 'The neighbours of a plot lie in three rows only. The two upper ones are read from the copies, and the lower one has not been touched. So all counts use old values, just as with a full second grid.',
      use: 'When the grid is large and rows come one after the other, for example from a file. The same trick works for blurring a picture.',
      views: { meadow: { type: 'grid', label: 'meadow, violet rows are new already' }, old: { type: 'grid', label: 'old copies, and how many daisies around' } },
      *steps({ meadow }) {
        const grid = meadow.map((row) => [...row]), cols = grid[0].length, blank = Array(cols).fill('')
        let above = Array(cols).fill(0)
        const draw = (at, say, vars, tone, rows, mark = {}) => ({ at, say, vars, meadow: { ...named(grid.map((row) => [...row])), tone }, old: { rows, left: ['above', 'this', 'count'], top: range(0, cols), tone: mark } })
        yield draw('begin', 'Change the meadow row by row. Above the first row nothing grows, so the copy of the row above begins with zeros.', {}, {}, [above, blank, blank])
        for (const r of range(0, grid.length)) {
          const here = [...grid[r]], done = range(0, r).flatMap((y) => range(0, cols).map((c) => [y, c])), row = range(0, cols).map((c) => [r, c])
          yield draw('save', `Copy row ${r} before it is overwritten.${r ? ` The old row ${r - 1} is still there as “above”.` : ''} ${r + 1 < grid.length ? `Row ${r + 1} below has not been changed yet.` : 'Below it nothing grows.'}`, { r }, { kept: done, now: row }, [above, here, blank], { now: range(0, cols).map((c) => [1, c]) })
          const counts = here.map((_, c) => living(meadow, r, c).length)
          for (const c of range(0, cols)) grid[r][c] = rule(counts[c], here[c])
          const born = range(0, cols).filter((c) => grid[r][c] && !here[c]).length, dead = range(0, cols).filter((c) => !grid[r][c] && here[c]).length
          yield draw(['count', 'write'], `Count the daisies around each plot in “above”, “this” and the row below. Then write row ${r}: ${born ? `${born} new` : 'none new'}, ${dead ? `${dead} died` : 'none died'}.`, { r }, { kept: done, good: row.filter(([, c]) => grid[r][c]), pair: row.filter(([, c]) => !grid[r][c]) }, [above, here, counts], { pair: range(0, cols).map((c) => [2, c]) })
          above = here
        }
        yield draw('done', 'The last row is written. The grid itself is the answer.', {}, { good: grid.flatMap((row, r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) }, [above, blank, blank])
        return grid
      },
      code: {
        python: `
def next_spring(meadow):
    rows, cols = len(meadow), len(meadow[0])
    above = [0] * cols                                  #@ begin
    for r in range(rows):
        here = meadow[r][:]                             #@ save
        below = meadow[r + 1] if r + 1 < rows else [0] * cols
        for c in range(cols):
            count = -here[c]
            for x in range(max(c - 1, 0), min(c + 2, cols)):
                count += above[x] + here[x] + below[x]  #@ count
            lives = count == 3 or (count == 2 and here[c] == 1)
            meadow[r][c] = 1 if lives else 0            #@ write
        above = here
    return meadow                                       #@ done
`,
        js: `
function nextSpring(meadow) {
  const rows = meadow.length, cols = meadow[0].length;
  const nothing = Array(cols).fill(0);
  let above = nothing;                                  //@ begin
  for (let r = 0; r < rows; r++) {
    const here = [...meadow[r]];                        //@ save
    const below = r + 1 < rows ? meadow[r + 1] : nothing;
    for (let c = 0; c < cols; c++) {
      let count = -here[c];
      for (let x = Math.max(c - 1, 0); x < Math.min(c + 2, cols); x++) {
        count += above[x] + here[x] + below[x];         //@ count
      }
      const lives = count === 3 || (count === 2 && here[c] === 1);
      meadow[r][c] = lives ? 1 : 0;                     //@ write
    }
    above = here;
  }
  return meadow;                                        //@ done
}
`,
        java: `
class Solution {
  static int[][] nextSpring(int[][] meadow) {
    int rows = meadow.length, cols = meadow[0].length;
    int[] nothing = new int[cols];
    int[] above = nothing;                                  //@ begin
    for (int r = 0; r < rows; r++) {
      int[] here = meadow[r].clone();                       //@ save
      int[] below = r + 1 < rows ? meadow[r + 1] : nothing;
      for (int c = 0; c < cols; c++) {
        int count = -here[c];
        for (int x = Math.max(c - 1, 0); x < Math.min(c + 2, cols); x++) {
          count += above[x] + here[x] + below[x];           //@ count
        }
        boolean lives = count == 3 || (count == 2 && here[c] == 1);
        meadow[r][c] = lives ? 1 : 0;                       //@ write
      }
      above = here;
    }
    return meadow;                                          //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> nextSpring(vector<vector<int>> meadow) {
  int rows = meadow.size(), cols = meadow[0].size();
  const vector<int> nothing(cols, 0);
  vector<int> above = nothing;                              //@ begin
  for (int r = 0; r < rows; r++) {
    vector<int> here = meadow[r];                           //@ save
    const vector<int>& below = r + 1 < rows ? meadow[r + 1] : nothing;
    for (int c = 0; c < cols; c++) {
      int count = -here[c];
      for (int x = max(c - 1, 0); x < min(c + 2, cols); x++) {
        count += above[x] + here[x] + below[x];             //@ count
      }
      bool lives = count == 3 || (count == 2 && here[c] == 1);
      meadow[r][c] = lives ? 1 : 0;                         //@ write
    }
    above = here;
  }
  return meadow;                                            //@ done
}
`,
      },
    },
    {
      id: 'both-springs-in-one-number',
      name: 'Keep both springs in one number',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Two walks over the grid: one to count and to note, one to clean up. Nothing is stored apart from a few variables.',
      idea: [
        'A plot needs two pieces of news: is there a daisy now, and will there be one next spring? Put both into one number. The value of now stays 0 or 1. If a daisy will be there next spring, add 2.',
        'So 0 and 1 will be empty, 2 and 3 will have a daisy. And whether there is one now can still be seen: 1 and 3 are odd, 0 and 2 are even. When counting neighbours take only the rest after a division by 2.',
        'When all plots have their note, walk over the grid once more: 2 and 3 become 1, 0 and 1 become 0.',
      ],
      right: 'Adding 2 never changes whether a number is odd. So every count sees the meadow of this spring, no matter how many plots have a note already. After the first walk each number holds the right note, and the second walk keeps only that.',
      use: 'When the grid must be changed in place and there is no room for copies. In base two this is one spare bit per plot, and it works whenever the values leave a bit free.',
      views: { meadow: { type: 'grid', label: 'odd = daisy now, 2 or 3 = next spring' } },
      *steps({ meadow }) {
        const grid = meadow.map((row) => [...row]), noted = []
        const draw = (at, say, vars, tone) => ({ at, say, vars, meadow: { ...named(grid.map((row) => [...row])), tone } })
        for (const [r, row] of grid.entries()) for (const c of range(0, row.length)) {
          const x = row[c], near = living(grid, r, c), n = near.length, lives = rule(n, x)
          if (lives) row[c] += 2
          noted.push([r, c])
          yield draw(lives ? ['count', 'note'] : 'count', `${x ? 'A daisy' : 'An empty plot'} in ${cell(r, c)}. Around it ${n === 1 ? 'is one odd number' : `are ${n || 'no'} odd numbers`}. ${verdict(x, n)} ${lives ? `Add 2: ${x} becomes ${x + 2}.` : `It keeps its ${x}.`}`, { r, c, count: n }, { good: near, pair: around(grid, r, c).filter(([y, z]) => !near.some(([a, b]) => a === y && b === z)), now: [[r, c]] })
        }
        yield draw('clean', 'Every plot has its note. Now only the next spring counts: 2 and 3 will have a daisy, 0 and 1 will not.', {}, { good: noted.filter(([r, c]) => grid[r][c] > 1), gone: noted.filter(([r, c]) => grid[r][c] < 2) })
        for (const row of grid) for (const c of range(0, row.length)) row[c] = row[c] > 1 ? 1 : 0
        yield draw(['clean', 'done'], 'Write 1 for each 2 or 3 and 0 for the rest. The grid is the answer.', {}, { good: noted.filter(([r, c]) => grid[r][c]) })
        return grid
      },
      code: {
        python: `
def next_spring(meadow):
    rows, cols = len(meadow), len(meadow[0])
    for r in range(rows):
        for c in range(cols):
            count = -meadow[r][c]
            for y in range(max(r - 1, 0), min(r + 2, rows)):
                for x in range(max(c - 1, 0), min(c + 2, cols)):
                    count += meadow[y][x] % 2           #@ count
            if count == 3 or (count == 2 and meadow[r][c] == 1):
                meadow[r][c] += 2                       #@ note

    for r in range(rows):
        for c in range(cols):
            meadow[r][c] //= 2                          #@ clean
    return meadow                                       #@ done
`,
        js: `
function nextSpring(meadow) {
  const rows = meadow.length, cols = meadow[0].length;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let count = -meadow[r][c];
      for (let y = Math.max(r - 1, 0); y < Math.min(r + 2, rows); y++) {
        for (let x = Math.max(c - 1, 0); x < Math.min(c + 2, cols); x++) {
          count += meadow[y][x] % 2;                    //@ count
        }
      }
      if (count === 3 || (count === 2 && meadow[r][c] === 1)) {
        meadow[r][c] += 2;                              //@ note
      }
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      meadow[r][c] = meadow[r][c] >= 2 ? 1 : 0;         //@ clean
    }
  }
  return meadow;                                        //@ done
}
`,
        java: `
class Solution {
  static int[][] nextSpring(int[][] meadow) {
    int rows = meadow.length, cols = meadow[0].length;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int count = -meadow[r][c];
        for (int y = Math.max(r - 1, 0); y < Math.min(r + 2, rows); y++) {
          for (int x = Math.max(c - 1, 0); x < Math.min(c + 2, cols); x++) {
            count += meadow[y][x] % 2;                      //@ count
          }
        }
        if (count == 3 || (count == 2 && meadow[r][c] == 1)) {
          meadow[r][c] += 2;                                //@ note
        }
      }
    }

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        meadow[r][c] /= 2;                                  //@ clean
      }
    }
    return meadow;                                          //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> nextSpring(vector<vector<int>> meadow) {
  int rows = meadow.size(), cols = meadow[0].size();
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int count = -meadow[r][c];
      for (int y = max(r - 1, 0); y < min(r + 2, rows); y++) {
        for (int x = max(c - 1, 0); x < min(c + 2, cols); x++) {
          count += meadow[y][x] % 2;                        //@ count
        }
      }
      if (count == 3 || (count == 2 && meadow[r][c] == 1)) {
        meadow[r][c] += 2;                                  //@ note
      }
    }
  }

  for (auto& row : meadow) {
    for (int& x : row) x /= 2;                              //@ clean
  }
  return meadow;                                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Changes the plots one after the other in the same grid',
      js: `
function nextSpring(meadow) {
  for (let r = 0; r < meadow.length; r++) for (let c = 0; c < meadow[0].length; c++) {
    let count = -meadow[r][c];
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) count += meadow[y]?.[x] ?? 0;
    meadow[r][c] = count === 3 || (count === 2 && meadow[r][c]) ? 1 : 0;
  }
  return meadow;
}
`,
    },
    {
      name: 'Counts the plot itself as one of its neighbours',
      js: `
function nextSpring(meadow) {
  return meadow.map((row, r) => row.map((now, c) => {
    let count = 0;
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) count += meadow[y]?.[x] ?? 0;
    return count === 3 || (count === 2 && now) ? 1 : 0;
  }));
}
`,
    },
    {
      name: 'Lets a new daisy grow with two around it as well',
      js: `
function nextSpring(meadow) {
  return meadow.map((row, r) => row.map((now, c) => {
    let count = -now;
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) count += meadow[y]?.[x] ?? 0;
    return count === 2 || count === 3 ? 1 : 0;
  }));
}
`,
    },
    {
      name: 'Forgets the four neighbours at the corners',
      js: `
function nextSpring(meadow) {
  return meadow.map((row, r) => row.map((now, c) => {
    const count = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].reduce((sum, [y, x]) => sum + (meadow[y]?.[x] ?? 0), 0);
    return count === 3 || (count === 2 && now) ? 1 : 0;
  }));
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing the grid while counting', text: 'The next plot then sees a mixture of this spring and the next one. Keep the old values until all neighbours have read them, in a copy or in the number itself.', wrong: 'Changes the plots one after the other in the same grid', shows: { meadow: [[1, 1, 1]] } },
    { title: 'Counting the plot itself', text: 'Two loops from -1 to 1 pass through nine plots, and the one in the middle is not a neighbour. Leave it out or take its value away.', wrong: 'Counts the plot itself as one of its neighbours', shows: { meadow: [[1, 1]] } },
    { title: 'Using one rule for both kinds of plots', text: 'Two daisies around it are enough for a daisy to live on, but not for a new one to grow. With exactly two the plot stays as it is.', wrong: 'Lets a new daisy grow with two around it as well', shows: { meadow: [[1, 0, 1]] } },
    { title: 'Forgetting the corners', text: 'Here a plot has eight neighbours, not four. In other tasks with grids only the four sides count, so read this part of the task twice.', wrong: 'Forgets the four neighbours at the corners', shows: { meadow: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] } },
    { title: 'Reading beyond the edge', text: 'A plot at the edge has fewer than eight neighbours. Cut the loops off at the first and the last row and column. In some languages the index -1 silently gives the other end of the row.' },
  ],
  questions: [
    { q: 'What if the meadow has no edge and goes on forever?', a: 'Store only the plots with a daisy, in a set. For each of them add 1 to the count of its eight neighbours, in a map. Then only plots in that map can have a daisy next spring.' },
    { q: 'Do I need two walks for the last way?', a: 'Yes. The note may be cleaned up only when no neighbour needs the old value any more. You could clean each row when the row below it is done, but this only hides the second walk.' },
    { q: 'What does the last way look like with bits?', a: 'The value of now is the last bit, `x & 1`. The note is the next one, set by `x | 2`. Cleaning up shifts everything by one place, `x >> 1`. It is the same as here with 2 and the rest after division.' },
    { q: 'Can one spring be worked out by many threads?', a: 'Yes, with the second grid. All threads only read the old one, and each writes its own rows of the new one, so they never get in each other’s way.' },
  ],
  related: ['fill-an-area-with-colour', 'clear-rows-and-columns-with-a-zero', 'minutes-until-all-are-reached'],
}
