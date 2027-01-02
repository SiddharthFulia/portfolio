const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
// All orders of so many R and so many D, first those that begin with R
const orders = (right, down) => (!right || !down ? ['R'.repeat(right) + 'D'.repeat(down)] : [...orders(right - 1, down).map((w) => `R${w}`), ...orders(right, down - 1).map((w) => `D${w}`)])

export default {
  rank: 139,
  title: 'Ways through a grid',
  known: ['Pascal’s triangle', 'lattice paths'],
  also: ['unique paths', 'robot in a grid'],
  level: 'easy',
  sections: ['matrices'],
  tags: ['dynamic programming', 'recursion', 'maths'],
  topics: [],
  about: 'From the top left corner of a grid to the bottom right one, only to the right or down. How many different ways are there?',

  task: [
    'An ant sits on the top left piece of a bar of chocolate and wants to get to the bottom right piece. From each piece it walks to the next one on the right or to the next one below, never back and never across a corner.',
    'The bar has `rows` rows and `cols` columns. Return how many different ways the ant can take.',
  ],
  call: {
    name: 'countWays',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 25, most: 6 },
      cols: { type: 'int', label: 'Columns', min: 1, max: 25, most: 6 },
    },
    gives: 'long',
  },
  examples: [
    { in: { rows: 3, cols: 4 }, out: 10, why: 'Every way has three steps to the right and two down. They can be put in 10 different orders.' },
    { in: { rows: 1, cols: 6 }, out: 1, why: 'There is only one row, so the ant walks straight ahead.' },
    { in: { rows: 2, cols: 5 }, out: 5, why: 'The ant goes down once, and it can do so in any of the five columns.' },
  ],
  limits: [
    { is: '1 to 25 rows and 1 to 25 columns', so: 'With 25 rows and 25 columns there are over 32 million million ways. Nobody can walk them one by one, and the number does not fit into 32 bits.' },
  ],
  hints: [
    'On which pieces can the ant have been just before it reaches the last one?',
    'If you knew the number of ways to these two pieces, what would the number for the last one be?',
    'The pieces in the first row and in the first column are reached in one way only. Begin there and go on row by row.',
  ],
  asks: {
    views: { bar: { type: 'grid', label: 'the bar of chocolate' } },
    *steps({ rows, cols }) {
      const cells = upTo(rows).map((r) => upTo(cols).map((c) => (!r && !c ? 'ant' : r === rows - 1 && c === cols - 1 ? 'goal' : '')))
      const draw = (say, path, tone = 'pair') => ({ say, bar: { rows: cells, tone: { [tone]: path }, arrows: path.slice(1).map((q, i) => [path[i], q]) } })
      yield draw('The ant is at the top left and wants to get to the bottom right.', [])
      yield draw('One way: three steps to the right, then two down.', [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]])
      yield draw('Another one: it turns several times, but it also has three steps to the right and two down.', [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]])
      yield draw('Going back to the left or up is not allowed, and neither is a step across a corner.', [[0, 0], [1, 1]], 'bad')
      yield draw('There are 10 ways in all. Return the number, the ways themselves are not asked for.', [])
    },
  },
  hidden: [
    { name: 'Only one piece', in: { rows: 1, cols: 1 }, breaks: 'Code that only counts when a step is made. Whoever is there already has exactly one way.' },
    { name: 'One column', in: { rows: 6, cols: 1 }, breaks: 'Code that divides before it multiplies.', catches: ['Counts two possibilities for every step', 'Divides before it multiplies'] },
    { name: 'Two by two', in: { rows: 2, cols: 2 }, breaks: 'Code that also allows a step across the corner.', catches: ['Counts two possibilities for every step', 'Also allows a step across the corner'] },
    { name: 'Three by three', in: { rows: 3, cols: 3 }, breaks: 'Code that counts one way for each inner piece and one more.', catches: ['Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more', 'Divides before it multiplies'] },
    { name: 'The first sample turned round', in: { rows: 4, cols: 3 }, breaks: 'Code that counts two possibilities for every step.', catches: ['Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more', 'Divides before it multiplies'] },
    { name: 'A square of five', in: { rows: 5, cols: 5 }, breaks: 'Code that counts one way for each inner piece and one more, or that divides before it multiplies.', catches: ['Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more', 'Divides before it multiplies'] },
    { name: 'Long and narrow', in: { rows: 3, cols: 6 }, breaks: 'Code that also allows a step across the corner, or that counts two possibilities for every step.', catches: ['Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more'] },
    { name: 'As large as a normal bar', in: { rows: 6, cols: 4 }, breaks: 'Code that counts one way for each inner piece and one more, or that divides before it multiplies.', catches: ['Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more', 'Divides before it multiplies'] },
    { name: 'Random, size 25', size: 25, make: 'random', breaks: 'Ways that are right but too slow. “Walk every way” runs out of time here.', catches: ['walk-every-way', 'Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more', 'Divides before it multiplies'] },
    { name: 'Hardest, size 25', size: 25, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Walk every way” runs out of time here.', catches: ['walk-every-way', 'Counts two possibilities for every step', 'Also allows a step across the corner', 'Counts one way for each inner piece and one more', 'Divides before it multiplies'] },
  ],
  random: (r, n) => (n ? { rows: n - r.int(0, 3), cols: n - r.int(0, 3) } : { rows: r.int(1, 6), cols: r.int(1, 6) }),
  worst: (n) => ({ rows: n, cols: n }),

  approaches: [
    {
      id: 'walk-every-way',
      name: 'Walk every way',
      time: 'O(2^(r + c))', space: 'O(r + c)',
      cost: 'r is the number of rows and c the number of columns. On most pieces there are two possibilities, so every row or column more can double the work. For 16 by 16 there are 155 million ways.',
      idea: [
        'On each piece the ant can go to the right or down, if there is still a piece. Ask for the number of ways from the right neighbour, then from the lower one, and add the two.',
        'At the goal there is exactly one way left: staying where you are. So it counts as 1.',
      ],
      right: 'Every way from a piece begins either with a step to the right or with a step down, never with both. So the two groups have no way in common, and together they are all. Adding their numbers counts every way exactly once.',
      use: 'To see the rule. The numbers in the pieces show how often each one was asked, and near the goal that is again and again.',
      views: { bar: { type: 'grid', label: 'how often each piece was asked' } },
      *steps({ rows, cols }) {
        const asked = upTo(rows).map(() => Array(cols).fill('')), path = []
        let found = 0, last = ''
        const draw = (at, say, tone = {}, arrows = []) => ({ at, say, vars: { found }, bar: { rows: asked, tone, arrows } })
        yield draw('right', 'From each piece go to the right first. Later come back and go down instead.', { now: [[0, 0]] })
        function* from(r, c, moves) {
          asked[r][c] = (asked[r][c] || 0) + 1
          path.push([r, c])
          if (r === rows - 1 && c === cols - 1) {
            found++
            let same = 0
            while (moves[same] && moves[same] === last[same]) same++
            const list = [...moves].map((m) => (m === 'R' ? 'right' : 'down')).join(', ')
            yield draw(found === 1 ? ['right', 'goal'] : ['down', 'goal'], !moves ? 'The ant is at the goal already. That is one way.' : found === 1 ? `Way 1: ${list}.` : `Way ${found} ${same ? `is the same for ${same === 1 ? 'one step' : `${same} steps`}, then it turns off` : 'goes down at once'}: ${list}.`, { pair: path.slice(0, -1), good: [[r, c]] }, path.slice(1).map((q, i) => [path[i], q]))
            last = moves
          }
          if (c < cols - 1) yield* from(r, c + 1, `${moves}R`)
          if (r < rows - 1) yield* from(r + 1, c, `${moves}D`)
          path.pop()
        }
        yield* from(0, 0, '')
        const inner = rows > 1 && cols > 1 ? asked[rows - 2][cols - 1] : 0
        yield draw('end', `The ant arrived ${times(found)}, so there ${found === 1 ? 'is' : 'are'} ${ways(found)}.${inner > 1 ? ` The piece above the goal was asked ${times(inner)}, always with the same answer.` : ''}`, { good: [[rows - 1, cols - 1]], ...(inner > 1 ? { now: [[rows - 2, cols - 1]] } : {}) })
        return found
      },
      code: {
        python: `
def count_ways(rows, cols):
    def ways_from(row, col):
        if row == rows - 1 and col == cols - 1:
            return 1                             #@ goal
        ways = 0
        if col < cols - 1:
            ways += ways_from(row, col + 1)      #@ right
        if row < rows - 1:
            ways += ways_from(row + 1, col)      #@ down
        return ways

    return ways_from(0, 0)                       #@ end
`,
        js: `
function countWays(rows, cols) {
  function waysFrom(row, col) {
    if (row === rows - 1 && col === cols - 1) return 1;   //@ goal
    let ways = 0;
    if (col < cols - 1) ways += waysFrom(row, col + 1);   //@ right
    if (row < rows - 1) ways += waysFrom(row + 1, col);   //@ down
    return ways;
  }
  return waysFrom(0, 0);                         //@ end
}
`,
        java: `
class Solution {
  static long countWays(int rows, int cols) {
    return waysFrom(0, 0, rows, cols);           //@ end
  }

  static long waysFrom(int row, int col, int rows, int cols) {
    if (row == rows - 1 && col == cols - 1) return 1;     //@ goal
    long ways = 0;
    if (col < cols - 1) ways += waysFrom(row, col + 1, rows, cols);   //@ right
    if (row < rows - 1) ways += waysFrom(row + 1, col, rows, cols);   //@ down
    return ways;
  }
}
`,
        cpp: `
long long waysFrom(int row, int col, int rows, int cols) {
  if (row == rows - 1 && col == cols - 1) return 1;       //@ goal
  long long ways = 0;
  if (col < cols - 1) ways += waysFrom(row, col + 1, rows, cols);   //@ right
  if (row < rows - 1) ways += waysFrom(row + 1, col, rows, cols);   //@ down
  return ways;
}

long long countWays(int rows, int cols) {
  return waysFrom(0, 0, rows, cols);             //@ end
}
`,
      },
    },
    {
      id: 'a-number-on-each-piece',
      name: 'Write a number on each piece',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. One addition for each piece: 625 for the largest bar, instead of millions of millions of ways.',
      idea: [
        'Turn the question round: in how many ways can the ant get to each piece? It came from the left or from above, so add the numbers of these two.',
        'All pieces of the first row and of the first column have a 1, because only one straight way leads there. From there fill the table row by row.',
      ],
      right: 'The last step to a piece comes either from the left or from above. Each way to the left neighbour can be made longer by exactly one step to this piece, and the same is true from above. So the sum counts every way once. Both neighbours are filled before, since the table goes from the top left to the bottom right.',
      use: 'When some pieces are blocked or cost something: then only the rule for a piece changes, the table stays.',
      views: { table: { type: 'grid', label: 'ways to get to each piece' } },
      *steps({ rows, cols }) {
        const table = upTo(rows).map((r) => upTo(cols).map((c) => (r && c ? '' : 1)))
        const draw = (at, say, vars, tone, arrows = []) => ({ at, say, vars, table: { rows: table, tone, arrows } })
        yield draw('begin', 'One straight way leads to each piece of the first row and of the first column. Write a 1 on all of them.', {}, { good: [...upTo(cols).map((c) => [0, c]), ...upTo(rows).slice(1).map((r) => [r, 0])] })
        for (let r = 1; r < rows; r++) {
          for (let c = 1; c < cols; c++) {
            const up = table[r - 1][c], back = table[r][c - 1]
            table[r][c] = up + back
            yield draw('add', `Row ${r}, column ${c}: ${ways(up)} from above and ${back} from the left make ${up + back}.`, { row: r, col: c }, { pair: [[r - 1, c], [r, c - 1]], good: [[r, c]] }, [[[r - 1, c], [r, c]], [[r, c - 1], [r, c]]])
          }
        }
        const answer = table[rows - 1][cols - 1]
        yield draw('end', `The number on the last piece is the answer: ${ways(answer)}.`, {}, { good: [[rows - 1, cols - 1]] })
        return answer
      },
      code: {
        python: `
def count_ways(rows, cols):
    table = [[1] * cols for _ in range(rows)]                 #@ begin
    for row in range(1, rows):
        for col in range(1, cols):
            table[row][col] = table[row - 1][col] + table[row][col - 1]   #@ add
    return table[-1][-1]                                      #@ end
`,
        js: `
function countWays(rows, cols) {
  const table = Array.from({ length: rows }, () => new Array(cols).fill(1));   //@ begin
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) {
      table[row][col] = table[row - 1][col] + table[row][col - 1];   //@ add
    }
  }
  return table[rows - 1][cols - 1];                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countWays(int rows, int cols) {
    long[][] table = new long[rows][cols];
    for (long[] line : table) Arrays.fill(line, 1);           //@ begin
    for (int row = 1; row < rows; row++) {
      for (int col = 1; col < cols; col++) {
        table[row][col] = table[row - 1][col] + table[row][col - 1];   //@ add
      }
    }
    return table[rows - 1][cols - 1];                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWays(int rows, int cols) {
  vector<vector<long long>> table(rows, vector<long long>(cols, 1));   //@ begin
  for (int row = 1; row < rows; row++) {
    for (int col = 1; col < cols; col++) {
      table[row][col] = table[row - 1][col] + table[row][col - 1];   //@ add
    }
  }
  return table[rows - 1][cols - 1];                           //@ end
}
`,
      },
    },
    {
      id: 'one-row',
      name: 'Keep only one row',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. The same additions, but only one row of c numbers is stored.',
      idea: 'A piece needs only the number above it and the one on its left. So write each new row over the old one, from left to right. Before a place is changed, it still holds the number from above, and the place to its left already holds the new one. The whole rule becomes: add the left neighbour to each place.',
      right: 'When place `col` has its turn, `line[col]` is the number of ways to the piece above, and `line[col - 1]` was changed a moment ago and belongs to the current row. Their sum is the number of the table, so after the last row the last place holds the answer.',
      use: 'The usual short answer. The same trick works for every table whose cells only look up and to the left.',
      views: { line: { type: 'row', label: 'line: ways to each piece of the current row' } },
      *steps({ rows, cols }) {
        const line = Array(cols).fill(1)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, line: { cells: line, tone } })
        yield draw('begin', 'Row 0: one way leads to each piece.', { row: 0 }, { good: upTo(cols) })
        for (let r = 1; r < rows; r++) {
          for (let c = 1; c < cols; c++) {
            const old = line[c]
            line[c] += line[c - 1]
            yield draw('add', `Row ${r}: here stands ${old}, the number from above. Add ${line[c - 1]} from the left, that makes ${line[c]}.`, { row: r, col: c }, { pair: [c - 1], good: [c], kept: upTo(c - 1) })
          }
        }
        yield draw('end', `All rows are done. The last place holds the answer: ${line[cols - 1]}.`, {}, { good: [cols - 1] })
        return line[cols - 1]
      },
      code: {
        python: `
def count_ways(rows, cols):
    line = [1] * cols                        #@ begin
    for _ in range(1, rows):
        for col in range(1, cols):
            line[col] += line[col - 1]       #@ add
    return line[-1]                          #@ end
`,
        js: `
function countWays(rows, cols) {
  const line = new Array(cols).fill(1);      //@ begin
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) {
      line[col] += line[col - 1];            //@ add
    }
  }
  return line[cols - 1];                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countWays(int rows, int cols) {
    long[] line = new long[cols];
    Arrays.fill(line, 1);                    //@ begin
    for (int row = 1; row < rows; row++) {
      for (int col = 1; col < cols; col++) {
        line[col] += line[col - 1];          //@ add
      }
    }
    return line[cols - 1];                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWays(int rows, int cols) {
  vector<long long> line(cols, 1);           //@ begin
  for (int row = 1; row < rows; row++) {
    for (int col = 1; col < cols; col++) {
      line[col] += line[col - 1];            //@ add
    }
  }
  return line[cols - 1];                     //@ end
}
`,
      },
    },
    {
      id: 'count-the-orders',
      name: 'Count the orders of the steps',
      time: 'O(r)', space: 'O(1)', growth: false,
      cost: 'r is the number of rows. For each row after the first there is one multiplication and one division.',
      idea: [
        'Every way has the same steps: `cols - 1` to the right and `rows - 1` down. Only their order differs. So count in how many orders the letters R and D can be written.',
        'Begin with the R alone, that is one order. Then put in the D one after another. With `right` R and `k - 1` D there are `right + k` gaps for the next one. But in this way each order comes out `k` times, because each of its D could have been the last one. So multiply by `right + k` and divide by `k`.',
      ],
      right: 'Putting a D into a gap of an order gives an order with one D more, and every order with `k` D arises this way. Take one of its D out and you have the order it came from, and there are `k` D to take out. So each one is counted exactly `k` times. For that reason the division never leaves a remainder.',
      use: 'When the grid is empty and only the number counts. As soon as pieces are blocked, there is no such formula, and the table is needed.',
      views: { orders: { type: 'set', label: 'orders of the steps, R right and D down' } },
      *steps({ rows, cols }) {
        const right = cols - 1, down = rows - 1
        let count = 1
        const draw = (at, say, vars, k, tone) => { const all = orders(right, k), shown = all.length > 12 ? [...all.slice(0, 11), '…'] : all; return { at, say, vars, orders: { cells: right + k ? shown : [], tone: tone && right + k ? { [tone]: shown } : {} } } }
        yield draw('begin', `Every way goes right ${times(right)} and down ${times(down)}. ${right ? `Without the D there is one order: ${'R'.repeat(right)}.` : 'Without the D nothing is left to order: 1.'}`, { ways: 1 }, 0, 'pair')
        for (let k = 1; k <= down; k++) {
          const gaps = right + k, before = count
          count = before * gaps / k
          yield draw('put', `${before === 1 ? 'The one order has' : `Each of the ${before} orders has`} ${gaps === 1 ? '1 gap' : `${gaps} gaps`} for a D: ${before} · ${gaps} = ${before * gaps}. ${k === 1 ? 'No order comes twice.' : `Each order came out ${times(k)}, so divide by ${k}: ${count}.`}`, { k, ways: count }, k, 'good')
        }
        yield draw('end', `All ${down} steps down are placed. There are ${count} orders, and each one is a way.`.replace('All 0 steps down are placed', 'There is no step down').replace('There are 1 orders, and each one is a way', 'There is 1 order, so 1 way').replace('All 1 steps down are', 'The one step down is'), { ways: count }, down)
        return count
      },
      code: {
        python: `
def count_ways(rows, cols):
    right, ways = cols - 1, 1                #@ begin
    for k in range(1, rows):
        ways = ways * (right + k) // k       #@ put
    return ways                              #@ end
`,
        js: `
function countWays(rows, cols) {
  const right = cols - 1;
  let ways = 1;                              //@ begin
  for (let k = 1; k < rows; k++) {
    ways = ways * (right + k) / k;           //@ put
  }
  return ways;                               //@ end
}
`,
        java: `
class Solution {
  static long countWays(int rows, int cols) {
    int right = cols - 1;
    long ways = 1;                           //@ begin
    for (int k = 1; k < rows; k++) {
      ways = ways * (right + k) / k;         //@ put
    }
    return ways;                             //@ end
  }
}
`,
        cpp: `
long long countWays(int rows, int cols) {
  int right = cols - 1;
  long long ways = 1;                        //@ begin
  for (int k = 1; k < rows; k++) {
    ways = ways * (right + k) / k;           //@ put
  }
  return ways;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts two possibilities for every step',
      js: `
function countWays(rows, cols) {
  return 2 ** (rows + cols - 2);
}
`,
    },
    {
      name: 'Also allows a step across the corner',
      js: `
function countWays(rows, cols) {
  const table = Array.from({ length: rows }, () => new Array(cols).fill(1));
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) table[row][col] = table[row - 1][col] + table[row][col - 1] + table[row - 1][col - 1];
  }
  return table[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Counts one way for each inner piece and one more',
      js: `
function countWays(rows, cols) {
  return (rows - 1) * (cols - 1) + 1;
}
`,
    },
    {
      name: 'Divides before it multiplies',
      js: `
function countWays(rows, cols) {
  let ways = 1;
  for (let k = 1; k < rows; k++) ways = Math.floor(ways / k) * (cols - 1 + k);
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Doubling for every step', text: 'At the right edge and in the last row there is only one possibility left. Two for every step would also count ways that leave the bar.', wrong: 'Counts two possibilities for every step', shows: { rows: 2, cols: 2 } },
    { title: 'Adding the piece across the corner', text: 'Only the pieces on the left and above can come right before this one. The diagonal neighbour is counted in both of them already.', wrong: 'Also allows a step across the corner', shows: { rows: 2, cols: 2 } },
    { title: 'Guessing the rule from small bars', text: 'With one or two rows `(rows - 1) * (cols - 1) + 1` is always right, so it looks like the rule. From three rows and three columns on it is wrong. For 3 by 3 it gives 5, but there are 6 ways.', wrong: 'Counts one way for each inner piece and one more', shows: { rows: 3, cols: 3 } },
    { title: 'Mixing up pieces and steps', text: 'A row of 4 pieces is crossed with 3 steps. The formula needs `rows - 1` and `cols - 1`, otherwise even a bar with one piece has two ways.' },
    { title: 'Dividing too early', text: 'The number of orders so far need not be a multiple of `k`. Only the product with the number of gaps is one for sure. So multiply first and then divide.', wrong: 'Divides before it multiplies', shows: { rows: 3, cols: 3 } },
  ],
  questions: [
    { q: 'What if some pieces are missing?', a: 'Then the table still works: a missing piece gets a 0, since no way leads there, and all others keep the rule. In the first row and column the ones stop at the first missing piece. The formula with the orders no longer works.' },
    { q: 'Is it the same to count from the goal?', a: 'Yes. The number of ways from a piece to the goal is the sum of its right and its lower neighbour. That is what the recursion does. The table can be filled from either end and gives the same number.' },
    { q: 'What does this have to do with Pascal’s triangle?', a: 'Turn the table by 45 degrees so that the corner is on top. Every number is then the sum of the two above it, with ones along the edges. That is Pascal’s triangle.' },
    { q: 'Why multiply first and divide afterwards?', a: 'After multiplying, the number can always be divided by k. If you divide first, there may be a remainder, and whole numbers lose it. For very large grids the product may become too large, then the table is safer because it only adds.' },
    { q: 'Do I need the memory of the table if I want to see one of the ways?', a: 'For one way, no: go right until the edge and then down. If you want way number 7, say, fill the table from the goal. Then it tells at each piece how many ways lie to the right, and so where to turn.' },
  ],
  related: ['ways-to-climb-the-stairs', 'longest-common-subsequence'],
}
