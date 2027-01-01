const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (word, a, b) => (a === b ? `${word} ${a}` : `${word}s ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
// The cells of a rectangle, last row and last column included
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const said = (top, left, bottom, right) => `${some('row', top, bottom)}, ${some('column', left, right)}`
const names = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const signed = (x) => `${x < 0 ? '−' : '+'}${Math.abs(x)}`
const total = (list) => list.reduce((a, b) => a + b, 0)
// The cells of a Fenwick tree that make up the first k places, and those that hold place i. Places from 0.
const down = (k) => { const out = []; for (; k > 0; k -= k & -k) out.push(k - 1); return out }
const up = (i, n) => { const out = []; for (i++; i <= n; i += i & -i) out.push(i - 1); return out }
const reach = (i) => (i + 1) & -(i + 1)
const POWER = { type: 'grid', label: 'power of each panel' }

export default {
  rank: 617,
  title: 'Sums of rectangles while cells change',
  known: ['two-dimensional Fenwick tree', '2D binary indexed tree'],
  also: ['range sum query 2D mutable', 'submatrix sum with updates', '2D BIT'],
  level: 'hard',
  sections: ['matrices', 'design'],
  tags: ['fenwick tree', 'matrix', 'design'],
  topics: ['fenwick-trees'],
  about: 'Name the total of any rectangle in a grid of numbers, although single cells get a new number again and again.',

  task: [
    'A solar park has its panels in rows and columns. `power[r][c]` is what the panel in row `r` and column `c` delivers at this moment. Clouds pass over the park, so panel after panel reports a new number. In between, the control room asks how much a rectangle of panels delivers together.',
    'Write a class `SolarPark` that starts with the grid `power`. `set(row, col, value)` replaces the number of one panel. `sum(top, left, bottom, right)` returns the total of all panels in the rows `top` to `bottom` and the columns `left` to `right`, the last ones included. Rows and columns are counted from 0.',
  ],
  call: {
    kind: 'class',
    name: 'SolarPark',
    takes: {
      power: { type: 'int[][]', label: 'Power per panel, row by row', min: 0, max: 99, least: 1, upTo: 200, most: 5 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 199, least: 1, upTo: 10000, most: 6 },
    },
    does: { set: { takes: { row: 'int', col: 'int', value: 'int' } }, sum: { takes: { top: 'int', left: 'int', bottom: 'int', right: 'int' }, gives: 'int' } },
    valid({ power, calls }) {
      const rows = power.length, cols = power[0].length
      if (!cols || power.some((row) => row.length !== cols)) return 'Power: all rows need the same number of panels, at least one.'
      if (cols > 200) return 'Power: at most 200 panels in a row.'
      for (const [verb, a, b, c, d] of calls) {
        if (verb === 'set') {
          if (a >= rows || b >= cols) return `Calls: there is no panel in row ${a}, column ${b}.`
          if (c > 99) return 'Calls: a panel delivers 0 to 99.'
        } else if (c >= rows || d >= cols) return `Calls: sum ${a} ${b} ${c} ${d} ends outside of the park.`
        else if (a > c || b > d) return `Calls: sum ${a} ${b} ${c} ${d} ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { power: [[2, 5, 1, 3, 2], [4, 1, 6, 2, 3], [1, 3, 2, 5, 1], [6, 2, 1, 4, 2]], calls: [['sum', 1, 1, 2, 3], ['set', 1, 2, 0], ['sum', 1, 1, 2, 3], ['sum', 0, 0, 3, 4]] }, out: [19, null, 13, 50], why: 'Rows 1 and 2, columns 1 to 3: 1 + 6 + 2 + 3 + 2 + 5 = 19. Then a cloud comes and the 6 becomes 0, so 13 are left. The whole park delivers 50.' },
    { in: { power: [[8, 0], [3, 7]], calls: [['set', 0, 1, 5], ['sum', 0, 1, 1, 1], ['sum', 1, 0, 1, 1], ['set', 0, 1, 1], ['sum', 0, 0, 0, 1]] }, out: [null, 12, 10, null, 9], why: 'The new number replaces the old one, it is not added to it. After the second change row 0 has 8 and 1.' },
    { in: { power: [[4, 9, 2]], calls: [['sum', 0, 1, 0, 1], ['sum', 0, 1, 0, 2]] }, out: [9, 11], why: 'With a single row this is the sum of a range of a list.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'That is up to 40,000 panels.' },
    { is: '1 to 10,000 calls', so: 'If each question adds up the whole park, that takes 400 million additions.' },
    { is: 'Each panel delivers 0 to 99', so: 'All together stay below 4 million.' },
  ],
  hints: [
    'If nothing changed, you would store for each panel the total of everything above and to the left of it. How many of these totals does one cloud over the first panel spoil?',
    'For a list there is a way in between: cells that hold the sum of 1, 2, 4 or 8 neighbours. A change touches few of them, and a sum needs few of them. What do you get if you treat each row like that?',
    'Then a rectangle still has many rows. Rows can be put together in the same way: 1, 2, 4 or 8 of them. So let one cell stand for a rectangle.',
  ],
  asks: {
    views: { power: POWER },
    *steps({ power }) {
      const later = power.map((row, r) => row.map((x, c) => (r === 1 && c === 2 ? 0 : x)))
      const draw = (say, rows, tone = {}, vars = {}) => ({ say, vars, power: { ...names(rows), tone } })
      yield draw('The park from above: four rows with five panels each.', power)
      yield draw('sum 1 1 2 3: from row 1, column 1 to row 2, column 3. These two panels are the corners.', power, { now: [[1, 1], [2, 3]] })
      yield draw('Everything between them counts: 1 + 6 + 2 + 3 + 2 + 5 = 19.', power, { good: block(1, 1, 2, 3) }, { answer: 19 })
      yield draw('set 1 2 0: a cloud covers the panel in row 1, column 2. It delivers 0 instead of 6.', later, { now: [[1, 2]] })
      yield draw('The same rectangle once more. It has lost the 6 and delivers 13.', later, { good: block(1, 1, 2, 3) }, { answer: 13 })
      yield draw('sum 0 0 3 4 is the whole park: 50. Many such questions and many clouds come in any order.', later, { good: block(0, 0, 3, 4) }, { answer: 50 })
    },
  },
  cases: [
    { name: 'One panel', in: { power: [[5]], calls: [['sum', 0, 0, 0, 0], ['set', 0, 0, 0], ['sum', 0, 0, 0, 0], ['set', 0, 0, 99], ['sum', 0, 0, 0, 0]] } },
    { name: 'One column', in: { power: [[1], [2], [4], [8], [16]], calls: [['sum', 1, 0, 3, 0], ['set', 0, 0, 9], ['sum', 0, 0, 4, 0], ['set', 4, 0, 1], ['sum', 2, 0, 4, 0]] } },
    { name: 'A change at the first corner', in: { power: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]], calls: [['set', 0, 0, 50], ['sum', 0, 0, 3, 3], ['sum', 1, 1, 3, 3], ['sum', 0, 1, 3, 3], ['sum', 0, 0, 0, 0]] } },
    { name: 'A change at the last corner', in: { power: [[1, 2, 3], [4, 5, 6], [7, 8, 9]], calls: [['set', 2, 2, 0], ['sum', 2, 2, 2, 2], ['sum', 0, 0, 2, 2], ['sum', 1, 1, 2, 2]] } },
    { name: 'The same panel again and again', in: { power: [[3, 3], [3, 3]], calls: [['set', 1, 0, 9], ['set', 1, 0, 9], ['set', 1, 0, 2], ['sum', 1, 0, 1, 0], ['sum', 0, 0, 1, 1]] } },
    { name: 'Each panel by itself', in: { power: [[1, 2, 4], [8, 16, 32]], calls: [['set', 0, 1, 64], ...range(0, 2).flatMap((r) => range(0, 3).map((c) => ['sum', r, c, r, c]))] } },
    { name: 'Rectangles in the middle', in: { power: [[9, 9, 9, 9, 9], [9, 1, 2, 3, 9], [9, 4, 5, 6, 9], [9, 7, 8, 1, 9], [9, 9, 9, 9, 9]], calls: [['sum', 1, 1, 3, 3], ['set', 2, 2, 0], ['sum', 1, 1, 3, 3], ['sum', 2, 1, 2, 3], ['sum', 1, 3, 3, 3]] } },
    { name: 'All clouds, then full sun', in: { power: [[99, 99], [99, 99]], calls: [['set', 0, 0, 0], ['set', 0, 1, 0], ['set', 1, 0, 0], ['set', 1, 1, 0], ['sum', 0, 0, 1, 1], ['set', 1, 0, 99], ['sum', 0, 0, 1, 1], ['sum', 1, 0, 1, 1]] } },
    { name: 'A single panel', in: { power: [[9]], calls: [['sum', 0, 0, 0, 0]] } },
  ],
  large: [100, 200],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 5)
    const two = (end) => { const a = r.int(0, end - 1); return [a, r.int(a, end - 1)] }
    return {
      power: r.list(rows, () => r.ints(cols, 0, n ? 99 : 9)),
      calls: r.list(n ? (n < 100 ? n : 50 * n) : r.int(1, 6), () => {
        if (r.chance(0.4)) return ['set', r.int(0, rows - 1), r.int(0, cols - 1), r.int(0, n ? 99 : 9)]
        const [top, bottom] = two(rows), [left, right] = two(cols)
        return ['sum', top, left, bottom, right]
      }),
    }
  },
  worst: (n) => ({ power: range(0, n).map((r) => range(0, n).map((c) => (r * 31 + c * 17) % 100)), calls: range(0, n < 100 ? n : 50 * n).map((i) => (i % 2 ? ['set', 0, 0, i % 100] : ['sum', Math.min(1, n - 1), Math.min(1, n - 1), Math.max(Math.min(1, n - 1), n - 2), Math.max(Math.min(1, n - 1), n - 2)])) }),

  approaches: [
    {
      id: 'panel-by-panel',
      name: 'Add up panel by panel',
      time: 'O(q · r · c)', space: 'O(r · c)',
      cost: 'With q calls and r rows of c panels: a change is one step, but a question may have to add up the whole park.',
      idea: [
        'Keep the grid as it is. A new number goes to its place.',
        'For a question go through the rows of the rectangle, and in each row through its columns, and add everything up.',
      ],
      right: 'The grid always holds the last number each panel has reported. The two loops visit each panel of the rectangle once and no other one.',
      use: 'If changes are frequent and questions are rare, or if the rectangles are small.',
      views: { power: POWER },
      *steps({ power: given, calls }) {
        const power = given.map((row) => [...row]), out = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, power: { ...names(power), tone } })
        yield draw('begin', 'Keep the number of each panel.', {})
        for (const [verb, a, b, c, d] of calls) {
          if (verb === 'set') {
            const old = power[a][b]
            power[a][b] = c
            out.push(null)
            yield draw('set', `set ${a} ${b} ${c}: the panel in row ${a}, column ${b} goes from ${old} to ${c}. Nothing else has to be done.`, {}, { now: [[a, b]] })
            continue
          }
          let sum = 0
          for (let r = a; r <= c; r++) {
            const list = power[r].slice(b, d + 1), more = total(list)
            sum += more
            yield draw('add', `${r === a ? `sum ${[a, b, c, d].join(' ')}: ` : ''}row ${r} has ${list.length === 1 ? more : `${list.join(' + ')} = ${more}`}${r === a ? '' : `, together ${sum}`}.`.replace(/^r/, 'R'), { total: sum }, { pair: r > a ? block(a, b, r - 1, d) : [], now: block(r, b, r, d) })
          }
          out.push(sum)
          yield draw('answer', `All rows of the rectangle are added. The answer is ${sum}.`, { total: sum }, { good: block(a, b, c, d) })
        }
        return out
      },
      code: {
        python: `
class SolarPark:
    def __init__(self, power):
        self.power = [list(row) for row in power]    #@ begin

    def set(self, row, col, value):
        self.power[row][col] = value                 #@ set

    def sum(self, top, left, bottom, right):
        total = 0
        for r in range(top, bottom + 1):
            total += sum(self.power[r][left:right + 1])   #@ add
        return total                                 #@ answer
`,
        js: `
class SolarPark {
  constructor(power) {
    this.power = power.map((row) => [...row]);       //@ begin
  }
  set(row, col, value) {
    this.power[row][col] = value;                    //@ set
  }
  sum(top, left, bottom, right) {
    let total = 0;
    for (let r = top; r <= bottom; r++) {
      const list = this.power[r];
      for (let c = left; c <= right; c++) total += list[c];   //@ add
    }
    return total;                                    //@ answer
  }
}
`,
        java: `
class SolarPark {
  private final int[][] power;

  SolarPark(int[][] power) {
    this.power = new int[power.length][];
    for (int r = 0; r < power.length; r++) this.power[r] = power[r].clone();   //@ begin
  }

  void set(int row, int col, int value) {
    power[row][col] = value;                         //@ set
  }

  int sum(int top, int left, int bottom, int right) {
    int total = 0;
    for (int r = top; r <= bottom; r++) {
      for (int c = left; c <= right; c++) total += power[r][c];   //@ add
    }
    return total;                                    //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SolarPark {
  vector<vector<int>> power;

 public:
  SolarPark(const vector<vector<int>>& power) : power(power) {}   //@ begin

  void set(int row, int col, int value) {
    power[row][col] = value;                         //@ set
  }

  int sum(int top, int left, int bottom, int right) {
    int total = 0;
    for (int r = top; r <= bottom; r++) {
      for (int c = left; c <= right; c++) total += power[r][c];   //@ add
    }
    return total;                                    //@ answer
  }
};
`,
      },
    },
    {
      id: 'a-tree-for-each-row',
      name: 'One Fenwick tree for each row',
      time: 'O(r · c + q · r · log c)', space: 'O(r · c)', growth: false,
      cost: 'In a row of 200 panels a sum takes at most 14 cells. But a rectangle over all 200 rows needs that 200 times.',
      idea: [
        'A **Fenwick tree** keeps the numbers of a list in cells. A cell holds the sum of a few neighbours and stands at the last one of them. Counted from 1, cell 3 holds one number, cell 6 two, cell 8 eight: as many as the largest power of two by which its number can be divided.',
        'Give each row such a tree. A change corrects only the cells of its row that hold the panel. A question asks each row: the sum up to `right`, minus the sum before `left`.',
      ],
      right: 'In each row the cells for the first k panels lie side by side and cover them exactly once. The difference of two such sums is the part of the row inside of the rectangle. A change is added to every cell that covers the panel, so the cells stay true.',
      use: 'For grids with few rows and many columns. It also shows what is still missing: the rows are treated one by one.',
      views: { power: POWER, cells: { type: 'grid', label: 'cells: sums along the row that end there' } },
      *steps({ power: given, calls }) {
        const power = given.map((row) => [...row]), R = power.length, C = power[0].length, out = []
        const cells = power.map((row) => row.map((_, c) => total(row.slice(c + 1 - reach(c), c + 1))))
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, power: { ...names(power), tone }, cells: { ...names(cells), tone: marks } })
        const last = down(C).at(-1), wide = reach(last)
        yield draw('build', `Each row gets a tree of its own. In row 0 the cell in column ${last} holds the sum of ${some('column', last + 1 - wide, last)}: ${cells[0][last]}.`, {}, { now: block(0, last + 1 - wide, 0, last) }, { now: [[0, last]] })
        for (const [verb, a, b, c, d] of calls) {
          if (verb === 'set') {
            const more = c - power[a][b], touched = up(b, C)
            power[a][b] = c
            for (const j of touched) cells[a][j] += more
            out.push(null)
            yield draw('set', `set ${a} ${b} ${c}: the panel changes by ${signed(more)}. Correct the ${touched.length === 1 ? 'one cell' : `${touched.length} cells`} of row ${a} that hold${touched.length === 1 ? 's' : ''} it, no other row.`, { more }, { now: [[a, b]] }, { now: touched.map((j) => [a, j]) })
            continue
          }
          let sum = 0
          for (let r = a; r <= c; r++) {
            const plus = down(d + 1), minus = down(b), x = total(plus.map((j) => cells[r][j])), y = total(minus.map((j) => cells[r][j]))
            sum += x - y
            yield draw('row', `${r === a ? `sum ${[a, b, c, d].join(' ')}: ` : ''}row ${r} has ${x} up to column ${d}${b ? `, and ${y} of it before column ${b}. That leaves ${x - y}` : ''}.${r === a ? '' : ` Together ${sum}.`}`.replace(/^r/, 'R'), { total: sum }, { pair: r > a ? block(a, b, r - 1, d) : [], now: block(r, b, r, d), ...(b ? { bad: block(r, 0, r, b - 1) } : {}) }, { now: plus.filter((j) => !minus.includes(j)).map((j) => [r, j]), bad: minus.map((j) => [r, j]) })
          }
          out.push(sum)
          yield draw('answer', `Every row of the rectangle had to be asked. The answer is ${sum}.`, { total: sum }, { good: block(a, b, c, d) })
        }
        return out
      },
      code: {
        python: `
class SolarPark:
    def __init__(self, power):
        self.power = [list(row) for row in power]
        self.cols = len(power[0])
        self.trees = [[0] + list(row) for row in power]
        for tree in self.trees:
            for c in range(1, self.cols + 1):
                wider = c + (c & -c)
                if wider <= self.cols:
                    tree[wider] += tree[c]           #@ build

    def set(self, row, col, value):
        more = value - self.power[row][col]          #@ set
        self.power[row][col] = value
        c = col + 1
        while c <= self.cols:
            self.trees[row][c] += more               #@ set
            c += c & -c

    def begin(self, row, count):
        total = 0
        while count > 0:
            total += self.trees[row][count]
            count -= count & -count
        return total

    def sum(self, top, left, bottom, right):
        total = 0
        for r in range(top, bottom + 1):
            total += self.begin(r, right + 1) - self.begin(r, left)   #@ row
        return total                                 #@ answer
`,
        js: `
class SolarPark {
  constructor(power) {
    this.power = power.map((row) => [...row]);
    this.cols = power[0].length;
    this.trees = power.map((row) => [0, ...row]);
    for (const tree of this.trees) {
      for (let c = 1; c <= this.cols; c++) {
        const wider = c + (c & -c);
        if (wider <= this.cols) tree[wider] += tree[c];   //@ build
      }
    }
  }
  set(row, col, value) {
    const more = value - this.power[row][col];       //@ set
    this.power[row][col] = value;
    for (let c = col + 1; c <= this.cols; c += c & -c) this.trees[row][c] += more;   //@ set
  }
  begin(row, count) {
    let total = 0;
    for (; count > 0; count -= count & -count) total += this.trees[row][count];
    return total;
  }
  sum(top, left, bottom, right) {
    let total = 0;
    for (let r = top; r <= bottom; r++) {
      total += this.begin(r, right + 1) - this.begin(r, left);   //@ row
    }
    return total;                                    //@ answer
  }
}
`,
        java: `
class SolarPark {
  private final int cols;
  private final int[][] power, trees;

  SolarPark(int[][] power) {
    cols = power[0].length;
    this.power = new int[power.length][];
    trees = new int[power.length][cols + 1];
    for (int r = 0; r < power.length; r++) {
      this.power[r] = power[r].clone();
      for (int c = 1; c <= cols; c++) {
        trees[r][c] += power[r][c - 1];              //@ build
        int wider = c + (c & -c);
        if (wider <= cols) trees[r][wider] += trees[r][c];   //@ build
      }
    }
  }

  void set(int row, int col, int value) {
    int more = value - power[row][col];              //@ set
    power[row][col] = value;
    for (int c = col + 1; c <= cols; c += c & -c) trees[row][c] += more;   //@ set
  }

  private int begin(int row, int count) {
    int total = 0;
    for (; count > 0; count -= count & -count) total += trees[row][count];
    return total;
  }

  int sum(int top, int left, int bottom, int right) {
    int total = 0;
    for (int r = top; r <= bottom; r++) {
      total += begin(r, right + 1) - begin(r, left);   //@ row
    }
    return total;                                    //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SolarPark {
  int cols;
  vector<vector<int>> power, trees;

  int begin(int row, int count) {
    int total = 0;
    for (; count > 0; count -= count & -count) total += trees[row][count];
    return total;
  }

 public:
  SolarPark(const vector<vector<int>>& power) : cols(power[0].size()), power(power) {
    for (const auto& row : power) {
      vector<int> tree(cols + 1);
      for (int c = 1; c <= cols; c++) {
        tree[c] += row[c - 1];                       //@ build
        int wider = c + (c & -c);
        if (wider <= cols) tree[wider] += tree[c];   //@ build
      }
      trees.push_back(tree);
    }
  }

  void set(int row, int col, int value) {
    int more = value - power[row][col];              //@ set
    power[row][col] = value;
    for (int c = col + 1; c <= cols; c += c & -c) trees[row][c] += more;   //@ set
  }

  int sum(int top, int left, int bottom, int right) {
    int total = 0;
    for (int r = top; r <= bottom; r++) {
      total += begin(r, right + 1) - begin(r, left);   //@ row
    }
    return total;                                    //@ answer
  }
};
`,
      },
    },
    {
      id: 'cells-that-stand-for-rectangles',
      name: 'Cells that stand for rectangles',
      time: 'O(r · c + q · log r · log c)', space: 'O(r · c)', growth: false,
      cost: 'For 200 rows and 200 columns a change touches at most 8 · 8 = 64 cells. A question adds up four times at most 7 · 7 = 49 cells.',
      idea: [
        'Treat the rows like the columns. Build the tree of each row first. Then add whole rows of cells together in the pattern of a Fenwick tree, 1, 2, 4 or 8 of them. It is a tree whose cells are trees.',
        'After that every cell stands for a **rectangle** whose lower right corner is the cell itself. Its column says how wide the rectangle is, its row says how high.',
        'A few of these rectangles, laid side by side, cover any rectangle that begins in the upper left corner of the park. For one in the middle take four of those: the large one, minus the part above, minus the part on the left, plus the corner that was taken away twice.',
      ],
      right: 'The row groups cover the first rows without gap or overlap, and the column groups do the same for the columns. So each panel of the corner lies in exactly one pair of a row group and a column group, and that pair is one cell. A change is added to every pair of groups that contain the panel, so each cell always has the true sum of its rectangle.',
      use: 'When both happen all the time, changes and questions, and the grid is dense. If nothing changes, fixed totals from the corner are better, they answer with four looks.',
      views: { power: POWER, cells: { type: 'grid', label: 'cells: sums of rectangles that end there' } },
      *steps({ power: given, calls }) {
        const power = given.map((row) => [...row]), R = power.length, C = power[0].length, out = []
        const area = (r, c) => [r + 1 - reach(r), c + 1 - reach(c), r, c]
        let cells = power.map((row) => [...row])
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, power: { ...names(power), tone }, cells: { ...names(cells), tone: marks } })
        yield draw('copy', 'At first each cell is the sum of a rectangle with one panel, its own.', {})
        const c0 = down(C).at(-1), r0 = down(R).at(-1)
        cells = power.map((row) => row.map((_, c) => total(row.slice(c + 1 - reach(c), c + 1))))
        yield draw('across', C === 1 ? 'With one column there is nothing to add along a row.' : `Along each row, cells pass on their sum to wider groups. The cell in row 0, column ${c0} now stands for ${reach(c0)} panels: ${cells[0][c0]}.`, {}, { now: block(0, c0 + 1 - reach(c0), 0, c0) }, { now: [[0, c0]] })
        cells = power.map((_, r) => power[r].map((_x, c) => total(block(...area(r, c)).map(([i, j]) => power[i][j]))))
        yield draw(R === 1 ? 'over' : 'down', R === 1 ? 'With one row there is nothing to add down the columns.' : `Down the columns it is the same. The cell in row ${r0}, column 0 now stands for ${reach(r0)} rows and 1 column: ${cells[r0][0]}.`, {}, { now: block(...area(r0, 0)) }, { now: [[r0, 0]] })
        const r1 = R > 1 ? 1 : 0
        yield draw(R === 1 ? 'over' : 'down', `So the cell in row ${r1}, column ${c0} stands for a rectangle of ${reach(r1)} by ${reach(c0)} panels: ${said(...area(r1, c0))}, together ${cells[r1][c0]}.`, {}, { now: block(...area(r1, c0)) }, { now: [[r1, c0]] })
        for (const [verb, a, b, c, d] of calls) {
          if (verb === 'set') {
            const more = c - power[a][b], touched = up(a, R).flatMap((r) => up(b, C).map((j) => [r, j]))
            power[a][b] = c
            out.push(null)
            yield draw('set', `set ${a} ${b} ${c}: the panel changes by ${signed(more)}. Which rectangles contain it? Go to wider groups in both directions.`, { more }, { now: [[a, b]] }, { pair: touched })
            for (const [k, [r, j]] of touched.entries()) {
              const old = cells[r][j]
              cells[r][j] += more
              yield draw('correct', `The rectangle of row ${r}, column ${j} contains the panel: ${old} ${more < 0 ? '−' : '+'} ${Math.abs(more)} = ${cells[r][j]}.`, { more }, { pair: block(...area(r, j)).filter(([x, y]) => x !== a || y !== b), now: [[a, b]] }, { good: touched.slice(0, k), now: [[r, j]], pair: touched.slice(k + 1) })
            }
            continue
          }
          const pieces = (rows, cols) => down(rows).flatMap((r) => down(cols).map((j) => [r, j]))
          const worth = (list) => total(list.map(([r, j]) => cells[r][j]))
          let sum = 0
          const main = pieces(c + 1, d + 1)
          for (const [k, [r, j]] of main.entries()) {
            sum += cells[r][j]
            yield draw('add', `${k === 0 ? `sum ${[a, b, c, d].join(' ')}: first everything up to row ${c}, column ${d}. ` : ''}${k === 0 ? 'Its first' : 'The next'} rectangle has ${cells[r][j]}${k ? `, together ${sum}` : ''}.`, { total: sum }, { now: block(...area(r, j)), pair: main.slice(0, k).flatMap(([x, y]) => block(...area(x, y))) }, { now: [[r, j]], pair: main.slice(0, k) })
          }
          if (a > 0) {
            const list = pieces(a, d + 1), x = worth(list)
            sum -= x
            yield draw('above', `${some('Row', 0, a - 1)} ${a === 1 ? 'is' : 'are'} too much. ${list.length === 1 ? 'One cell has' : `${list.length} cells have`} this part: ${x}. ${sum + x} − ${x} = ${sum}.`, { total: sum }, { bad: block(0, 0, a - 1, d), pair: block(a, 0, c, d) }, { bad: list })
          }
          if (b > 0) {
            const list = pieces(c + 1, b), x = worth(list)
            sum -= x
            yield draw('left', `${some('Column', 0, b - 1)} ${b === 1 ? 'is' : 'are'} too much as well. ${list.length === 1 ? 'One cell has' : `${list.length} cells have`} this part: ${x}. ${sum + x} − ${x} = ${sum}.`, { total: sum }, { bad: block(0, 0, c, b - 1), ...(a > 0 ? { gone: block(0, b, a - 1, d) } : {}), pair: block(a, b, c, d) }, { bad: list })
          }
          if (a > 0 && b > 0) {
            const list = pieces(a, b), x = worth(list)
            sum += x
            yield draw('back', `The upper left corner was taken away twice, so add it once: ${sum - x} + ${x} = ${sum}.`, { total: sum }, { now: block(0, 0, a - 1, b - 1), pair: block(a, b, c, d), gone: [...block(0, b, a - 1, d), ...block(a, 0, c, b - 1)] }, { now: list })
          }
          out.push(sum)
          yield draw('answer', a + b === 0 ? `The rectangle begins in the corner, so nothing has to go. The answer is ${sum}.` : `What is left are the panels of ${said(a, b, c, d)}. The answer is ${sum}.`, { total: sum }, { good: block(a, b, c, d) })
        }
        return out
      },
      code: {
        python: `
class SolarPark:
    def __init__(self, power):
        self.power = [list(row) for row in power]
        self.rows, self.cols = len(power), len(power[0])
        self.cells = [[0] * (self.cols + 1)] + [[0] + list(row) for row in power]   #@ copy
        for tree in self.cells:
            for c in range(1, self.cols + 1):
                wider = c + (c & -c)
                if wider <= self.cols:
                    tree[wider] += tree[c]           #@ across
        for r in range(1, self.rows + 1):
            higher = r + (r & -r)
            if higher <= self.rows:                             #@ over
                for c in range(1, self.cols + 1):
                    self.cells[higher][c] += self.cells[r][c]   #@ down

    def set(self, row, col, value):
        more = value - self.power[row][col]          #@ set
        self.power[row][col] = value
        r = row + 1
        while r <= self.rows:
            c = col + 1
            while c <= self.cols:
                self.cells[r][c] += more             #@ correct
                c += c & -c
            r += r & -r

    def corner(self, rows, cols):
        total = 0
        while rows > 0:
            tree, c = self.cells[rows], cols
            while c > 0:
                total += tree[c]                     #@ add
                c -= c & -c
            rows -= rows & -rows
        return total

    def sum(self, top, left, bottom, right):
        total = self.corner(bottom + 1, right + 1)   #@ add
        total -= self.corner(top, right + 1)         #@ above
        total -= self.corner(bottom + 1, left)       #@ left
        total += self.corner(top, left)              #@ back
        return total                                 #@ answer
`,
        js: `
class SolarPark {
  constructor(power) {
    this.power = power.map((row) => [...row]);
    this.rows = power.length;
    this.cols = power[0].length;
    this.cells = [Array(this.cols + 1).fill(0), ...power.map((row) => [0, ...row])];   //@ copy
    for (const tree of this.cells) {
      for (let c = 1; c <= this.cols; c++) {
        const wider = c + (c & -c);
        if (wider <= this.cols) tree[wider] += tree[c];   //@ across
      }
    }
    for (let r = 1; r <= this.rows; r++) {
      const higher = r + (r & -r);
      if (higher > this.rows) continue;                                                 //@ over
      for (let c = 1; c <= this.cols; c++) this.cells[higher][c] += this.cells[r][c];   //@ down
    }
  }
  set(row, col, value) {
    const more = value - this.power[row][col];       //@ set
    this.power[row][col] = value;
    for (let r = row + 1; r <= this.rows; r += r & -r) {
      for (let c = col + 1; c <= this.cols; c += c & -c) this.cells[r][c] += more;   //@ correct
    }
  }
  corner(rows, cols) {
    let total = 0;
    for (let r = rows; r > 0; r -= r & -r) {
      for (let c = cols; c > 0; c -= c & -c) total += this.cells[r][c];   //@ add
    }
    return total;
  }
  sum(top, left, bottom, right) {
    let total = this.corner(bottom + 1, right + 1);  //@ add
    total -= this.corner(top, right + 1);            //@ above
    total -= this.corner(bottom + 1, left);          //@ left
    total += this.corner(top, left);                 //@ back
    return total;                                    //@ answer
  }
}
`,
        java: `
class SolarPark {
  private final int rows, cols;
  private final int[][] power, cells;

  SolarPark(int[][] power) {
    rows = power.length;
    cols = power[0].length;
    this.power = new int[rows][];
    cells = new int[rows + 1][cols + 1];
    for (int r = 1; r <= rows; r++) {
      this.power[r - 1] = power[r - 1].clone();
      for (int c = 1; c <= cols; c++) {
        cells[r][c] += power[r - 1][c - 1];          //@ copy
        int wider = c + (c & -c);
        if (wider <= cols) cells[r][wider] += cells[r][c];   //@ across
      }
    }
    for (int r = 1; r <= rows; r++) {
      int higher = r + (r & -r);
      if (higher > rows) continue;                                       //@ over
      for (int c = 1; c <= cols; c++) cells[higher][c] += cells[r][c];   //@ down
    }
  }

  void set(int row, int col, int value) {
    int more = value - power[row][col];              //@ set
    power[row][col] = value;
    for (int r = row + 1; r <= rows; r += r & -r) {
      for (int c = col + 1; c <= cols; c += c & -c) cells[r][c] += more;   //@ correct
    }
  }

  private int corner(int height, int width) {
    int total = 0;
    for (int r = height; r > 0; r -= r & -r) {
      for (int c = width; c > 0; c -= c & -c) total += cells[r][c];   //@ add
    }
    return total;
  }

  int sum(int top, int left, int bottom, int right) {
    int total = corner(bottom + 1, right + 1);       //@ add
    total -= corner(top, right + 1);                 //@ above
    total -= corner(bottom + 1, left);               //@ left
    total += corner(top, left);                      //@ back
    return total;                                    //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SolarPark {
  int rows, cols;
  vector<vector<int>> power, cells;

  int corner(int height, int width) {
    int total = 0;
    for (int r = height; r > 0; r -= r & -r) {
      for (int c = width; c > 0; c -= c & -c) total += cells[r][c];   //@ add
    }
    return total;
  }

 public:
  SolarPark(const vector<vector<int>>& power)
      : rows(power.size()), cols(power[0].size()), power(power) {
    cells.assign(rows + 1, vector<int>(cols + 1));
    for (int r = 1; r <= rows; r++) {
      for (int c = 1; c <= cols; c++) {
        cells[r][c] += power[r - 1][c - 1];          //@ copy
        int wider = c + (c & -c);
        if (wider <= cols) cells[r][wider] += cells[r][c];   //@ across
      }
    }
    for (int r = 1; r <= rows; r++) {
      int higher = r + (r & -r);
      if (higher > rows) continue;                                       //@ over
      for (int c = 1; c <= cols; c++) cells[higher][c] += cells[r][c];   //@ down
    }
  }

  void set(int row, int col, int value) {
    int more = value - power[row][col];              //@ set
    power[row][col] = value;
    for (int r = row + 1; r <= rows; r += r & -r) {
      for (int c = col + 1; c <= cols; c += c & -c) cells[r][c] += more;   //@ correct
    }
  }

  int sum(int top, int left, int bottom, int right) {
    int total = corner(bottom + 1, right + 1);       //@ add
    total -= corner(top, right + 1);                 //@ above
    total -= corner(bottom + 1, left);               //@ left
    total += corner(top, left);                      //@ back
    return total;                                    //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never returns the corner it took twice',
      js: `
class SolarPark {
  constructor(power) { this.power = power.map((row) => [...row]); }
  set(row, col, value) { this.power[row][col] = value; }
  corner(rows, cols) {
    let total = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) total += this.power[r][c];
    return total;
  }
  sum(top, left, bottom, right) {
    return this.corner(bottom + 1, right + 1) - this.corner(top, right + 1) - this.corner(bottom + 1, left);
  }
}
`,
    },
    {
      name: 'Uses up the column in the first row group',
      js: `
class SolarPark {
  constructor(power) {
    this.power = power.map((row) => row.map(() => 0));
    this.cells = Array(power.length + 1).fill(null).map(() => Array(power[0].length + 1).fill(0));
    power.forEach((row, r) => row.forEach((x, c) => this.set(r, c, x)));
  }
  set(row, col, value) {
    const more = value - this.power[row][col];
    this.power[row][col] = value;
    for (let r = row + 1; r < this.cells.length; r += r & -r) {
      for (let c = col + 1; c < this.cells[0].length; c += c & -c) this.cells[r][c] += more;
    }
  }
  corner(rows, cols) {
    let total = 0;
    for (; rows > 0; rows -= rows & -rows) for (; cols > 0; cols -= cols & -cols) total += this.cells[rows][cols];
    return total;
  }
  sum(top, left, bottom, right) {
    return this.corner(bottom + 1, right + 1) - this.corner(top, right + 1) - this.corner(bottom + 1, left) + this.corner(top, left);
  }
}
`,
    },
    {
      name: 'Corrects the cells of one row only',
      js: `
class SolarPark {
  constructor(power) {
    this.power = power.map((row) => [...row]);
    this.cells = [Array(power[0].length + 1).fill(0), ...power.map((row) => [0, ...row])];
    for (const tree of this.cells) for (let c = 1; c < tree.length; c++) { const wider = c + (c & -c); if (wider < tree.length) tree[wider] += tree[c]; }
    for (let r = 1; r < this.cells.length; r++) { const higher = r + (r & -r); if (higher < this.cells.length) this.cells[higher] = this.cells[higher].map((x, c) => x + this.cells[r][c]); }
  }
  set(row, col, value) {
    const more = value - this.power[row][col];
    this.power[row][col] = value;
    for (let c = col + 1; c < this.cells[0].length; c += c & -c) this.cells[row + 1][c] += more;
  }
  corner(rows, cols) {
    let total = 0;
    for (let r = rows; r > 0; r -= r & -r) for (let c = cols; c > 0; c -= c & -c) total += this.cells[r][c];
    return total;
  }
  sum(top, left, bottom, right) {
    return this.corner(bottom + 1, right + 1) - this.corner(top, right + 1) - this.corner(bottom + 1, left) + this.corner(top, left);
  }
}
`,
    },
    {
      name: 'Counts the old power of a panel as well',
      js: `
class SolarPark {
  constructor(power) { this.power = power.map((row) => [...row]); }
  set(row, col, value) { this.power[row][col] += value; }
  sum(top, left, bottom, right) {
    let total = 0;
    for (let r = top; r <= bottom; r++) for (let c = left; c <= right; c++) total += this.power[r][c];
    return total;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'One variable for both loops', text: 'The loop over the columns runs down to 0. If it does not begin at the full width again for the next group of rows, only the first group is added. Give the inner loop its own variable.', wrong: 'Uses up the column in the first row group', shows: { power: [[1], [1], [1]], calls: [['sum', 0, 0, 2, 0]] } },
    { title: 'Going to wider groups in one direction only', text: 'A panel lies in rectangles of several heights. The outer loop has to visit all of them, and in each one the inner loop visits all widths.', wrong: 'Corrects the cells of one row only', shows: { power: [[1], [1]], calls: [['set', 0, 0, 5], ['sum', 0, 0, 1, 0]] } },
    { title: 'Losing the corner', text: 'The part above and the part on the left overlap in the upper left corner. It is taken away twice and has to come back once. This shows only if the rectangle touches neither the upper nor the left edge.', wrong: 'Never returns the corner it took twice', shows: { power: [[3, 0], [0, 4]], calls: [['sum', 1, 1, 1, 1]] } },
    { title: 'Passing on the new number and not the change', text: 'The cells know sums, not single panels. Add new minus old to them. For that you need the old number, so keep the plain grid as well.', wrong: 'Counts the old power of a panel as well', shows: { power: [[6]], calls: [['set', 0, 0, 2], ['sum', 0, 0, 0, 0]] } },
  ],
  questions: [
    { q: 'Why does it not matter whether rows or columns come first when building?', a: 'A cell ends up with the sum over its group of rows and its group of columns. Adding up a rectangle row by row or column by column gives the same total.' },
    { q: 'What if a whole rectangle changes by the same amount?', a: 'Store differences: such a change touches only four corners then. To get sums of rectangles back you need four of these trees side by side, as with a list you need two.' },
    { q: 'What if the park is huge, but only a few panels exist?', a: 'Then most cells would be 0. Keep only the cells that are used, in a map with row and column as key, or sort the questions and work with one dimension less.' },
    { q: 'Does this work for the largest number of a rectangle?', a: 'Not like this. The rectangle is cut out by taking away, and a largest number cannot be taken away. For that you need a segment tree of segment trees.' },
    { q: 'And with three dimensions?', a: 'One more loop around it. A question then needs eight corners instead of four, and each costs log · log · log cells.' },
  ],
  related: ['sums-of-rectangles-in-a-grid', 'cells-of-a-fenwick-tree-for-a-sum', 'range-sums-while-values-change', 'build-a-fenwick-tree'],
}
