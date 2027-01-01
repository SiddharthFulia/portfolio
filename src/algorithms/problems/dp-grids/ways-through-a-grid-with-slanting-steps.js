const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const names = (rows, cols) => ({ top: upTo(cols), left: upTo(rows) })
const arrows = (path) => path.slice(1).map((q, i) => [path[i], q])
const walks = (n) => (n === 1 ? '1 walk' : `${n} walks`)
// A walk in words, move by move
const stepsOf = (path) => path.slice(1).map(([r, c], i) => (r > path[i][0] && c > path[i][1] ? 'slantwise' : c > path[i][1] ? 'right' : 'down')).join(', ') || 'he is at the goal already'
const SHOWN = 14

export default {
  rank: 20002,
  title: 'Ways through a grid with slanting steps',
  also: ['king walks on a chessboard', 'grid paths with diagonal moves'],
  known: ['Delannoy numbers'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'dp-grids': 'grid-paths', numbers: 'powers-and-sequences' },
  tags: ['dynamic programming', 'counting', 'recursion'],
  topics: [],
  about: 'A chess king walks from one corner of a board to the opposite one: right, down or slantwise. Count how many walks there are.',

  task: [
    'A chess king stands in the upper left corner of an empty board with `rows` rows and `cols` columns. He wants to get to the lower right corner.',
    'With every move he goes one field to the right, one field down, or one field slantwise down to the right. He never leaves the board.',
    'Return how many different walks there are. Two walks are different if they do not enter the same fields.',
  ],
  call: {
    name: 'countWalks',
    takes: {
      rows: { type: 'int', label: 'Rows of the board', min: 1, max: 20, most: 5 },
      cols: { type: 'int', label: 'Columns of the board', min: 1, max: 20, most: 6 },
    },
    gives: 'long',
  },
  examples: [
    { in: { rows: 3, cols: 5 }, out: 41, why: '6 walks have two slanting moves, 20 have one of them, and 15 have none.' },
    { in: { rows: 2, cols: 4 }, out: 7, why: 'He changes the row once: straight down in one of 4 columns, or slantwise in one of 3 places.' },
    { in: { rows: 1, cols: 5 }, out: 1, why: 'With a single row there is no room for a slanting move. He goes straight to the right.' },
  ],
  limits: [
    { is: '1 to 20 rows and 1 to 20 columns', so: 'On the largest board there are more than 45 million million walks. So do not walk them one by one, and count with 64 bits.' },
  ],
  hints: [
    'Look at the last move. From which fields can the king have come to the lower right corner?',
    'Say you know the number of walks to each of these three fields. What do you do with the numbers?',
    'In the first row and in the first column only one of the three moves is possible. What number belongs there?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board', look: 'board' } },
    *steps({ rows, cols }) {
      const draw = (say, path, tone = 'pair') => ({ say, board: { rows: upTo(rows).map((r) => upTo(cols).map((c) => (!r && !c ? 'K' : ''))), ...names(rows, cols), tone: { [tone]: path }, arrows: arrows(path) } })
      yield draw('The king stands in the upper left corner. He wants to get to the lower right one.', [])
      yield draw('One of the shortest walks: slantwise, slantwise, right, right.', [[0, 0], [1, 1], [2, 2], [2, 3], [2, 4]])
      yield draw('Or right, slantwise, down, right, right. This walk has a single slanting move.', [[0, 0], [0, 1], [1, 2], [2, 2], [2, 3], [2, 4]])
      yield draw('Or without any slanting move: down, down, then right four times.', [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4]])
      yield draw('A slanting move to the left or upwards is not allowed.', [[0, 1], [1, 0]], 'bad')
      yield draw('All in all there are 41 walks. Return 41.', [])
    },
  },
  hidden: [
    { name: 'A single field', in: { rows: 1, cols: 1 }, breaks: 'Returning 0 because there is nothing to walk. To stay where he is counts as one walk.', catches: ['Adds 1 for each move'] },
    { name: 'The smallest square', in: { rows: 2, cols: 2 }, breaks: 'Leaving the slanting move out next to the edge. It is possible from the very first field.', catches: ['Takes the slanting move one row too late', 'Only goes right and down'] },
    { name: 'A single column', in: { rows: 6, cols: 1 }, breaks: 'Counting three possibilities for each move. With one column there is only the move down.', catches: ['Counts three possibilities for each move'] },
    { name: 'Two rows', in: { rows: 2, cols: 6 }, breaks: 'Adding the left neighbour twice. This happens when the slanting number was written over already.', catches: ['Uses the new number for the slanting move'] },
    { name: 'Two columns', in: { rows: 5, cols: 2 }, breaks: 'Mixing up rows and columns. The board is high and narrow, and there are 9 walks.' },
    { name: 'Four by four', in: { rows: 4, cols: 4 }, breaks: 'Guessing the rule from small boards. After 1, 3 and 13 comes 63.', catches: ['Uses the new number for the slanting move'] },
    { name: 'Wider than high', in: { rows: 3, cols: 6 }, breaks: 'A table with rows and columns swapped. It reads past the end of a row, or leaves the last columns empty.' },
    { name: 'Largest size', size: 20, make: (r, n) => ({ rows: n, cols: n }), want: () => 45849429914943, breaks: 'Walking every walk, or counting with 32 bits. There are more than 45 million million of them.', catches: ['walk-every-walk', 'Only goes right and down'] },
    { name: 'Largest size, a narrow strip', size: 20, make: (r, n) => ({ rows: 1, cols: n }), want: () => 1, breaks: 'A rule that multiplies for every move. In a single row there is never a choice.', catches: ['Counts three possibilities for each move', 'Adds 1 for each move'] },
    { name: 'Nearly the largest', size: 20, make: (r, n) => ({ rows: n - 1, cols: n }), want: () => 18885056428537, breaks: 'A recursion that asks for the same field again and again. Even one row less does not save it.', catches: ['walk-every-walk'] },
  ],
  random: (r, n) => (n ? { rows: n, cols: n } : { rows: r.int(1, 5), cols: r.int(1, 6) }),

  approaches: [
    {
      id: 'walk-every-walk',
      name: 'Try every walk',
      time: 'O(3^(r + c))', space: 'O(r + c)',
      cost: 'r is the number of rows and c the number of columns. Each field splits a walk in up to three. An 8 by 8 chessboard has 48,639 walks, 12 by 12 already 45 million.',
      idea: [
        'Ask how many walks lead from a field to the goal. At the goal it is one: he is there already. Beyond the edge of the board it is none.',
        'From all other fields add up three answers: for the field on the right, for the one below and for the one that lies slantwise.',
      ],
      right: 'The next move is one of three, and walks with a different next move are different walks. So the three groups have nothing in common and together they are all walks.',
      use: 'To see the rule in its shortest form. It is enough for boards up to about 10 by 10.',
      views: { board: { type: 'grid', label: 'how often each field was entered', look: 'board' } },
      *steps({ rows, cols }) {
        const been = upTo(rows).map(() => Array(cols).fill('')), path = []
        let found = 0
        const draw = (at, say, tone = {}, line = []) => ({ at, say, vars: { walks: found }, board: { rows: been, ...names(rows, cols), tone, arrows: arrows(line) } })
        yield draw('start', 'From each field try right first, then down, then slantwise.', { now: [[0, 0]] })
        function* from(r, c) {
          if (r === rows || c === cols) return
          been[r][c] = (been[r][c] || 0) + 1
          path.push([r, c])
          if (r === rows - 1 && c === cols - 1) { found++; if (found <= SHOWN) yield draw('goal', `Walk ${found}: ${stepsOf(path)}.${found === SHOWN ? ' The others follow in the same way.' : ''}`, { pair: path.slice(0, -1), good: [[r, c]] }, [...path]) } else { yield* from(r, c + 1); yield* from(r + 1, c); yield* from(r + 1, c + 1) }
          path.pop()
        }
        yield* from(0, 0)
        const inner = rows > 1 && cols > 1 ? been[rows - 2][cols - 2] : 0
        yield draw('start', `That is all: ${walks(found)}.${inner > 1 ? ` He came ${inner} times through the field just before the corner, and each time he found the same 3 ways on.` : ''}`, inner > 1 ? { now: [[rows - 2, cols - 2]] } : {})
        return found
      },
      code: {
        python: `
def count_walks(rows, cols):
    def walks_from(r, c):
        if r == rows or c == cols:
            return 0
        if r == rows - 1 and c == cols - 1:
            return 1                                       #@ goal
        return walks_from(r, c + 1) + walks_from(r + 1, c) + walks_from(r + 1, c + 1)

    return walks_from(0, 0)                                #@ start
`,
        js: `
function countWalks(rows, cols) {
  function walksFrom(r, c) {
    if (r === rows || c === cols) return 0;
    if (r === rows - 1 && c === cols - 1) return 1;        //@ goal
    return walksFrom(r, c + 1) + walksFrom(r + 1, c) + walksFrom(r + 1, c + 1);
  }
  return walksFrom(0, 0);                                  //@ start
}
`,
        java: `
class Solution {
  static long countWalks(int rows, int cols) {
    return walksFrom(rows, cols, 0, 0);                    //@ start
  }

  static long walksFrom(int rows, int cols, int r, int c) {
    if (r == rows || c == cols) return 0;
    if (r == rows - 1 && c == cols - 1) return 1;          //@ goal
    long straight = walksFrom(rows, cols, r, c + 1) + walksFrom(rows, cols, r + 1, c);
    return straight + walksFrom(rows, cols, r + 1, c + 1);
  }
}
`,
        cpp: `
long long walksFrom(int rows, int cols, int r, int c) {
  if (r == rows || c == cols) return 0;
  if (r == rows - 1 && c == cols - 1) return 1;            //@ goal
  long long straight = walksFrom(rows, cols, r, c + 1) + walksFrom(rows, cols, r + 1, c);
  return straight + walksFrom(rows, cols, r + 1, c + 1);
}

long long countWalks(int rows, int cols) {
  return walksFrom(rows, cols, 0, 0);                      //@ start
}
`,
      },
    },
    {
      id: 'add-three-neighbours',
      name: 'A table: add three neighbours',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Two additions for each field, so fewer than 800 for the largest board.',
      idea: [
        'Write on each field how many walks lead there. The last move to it came from the left, from above or from the field slantwise above, so its number is the sum of these three.',
        'In the first row and in the first column there is one walk to each field: straight on. Fill the rest row by row.',
      ],
      right: 'Every walk to a field has exactly one last move, so it belongs to exactly one of the three neighbours. Take this move away, and a walk to that neighbour is left. So nothing is counted twice, and nothing is forgotten. All three neighbours are filled before the field itself.',
      use: 'The form to remember. Comparing two words letter by letter uses the same three neighbours.',
      views: { table: { type: 'grid', label: 'walks that lead to each field' } },
      *steps({ rows, cols }) {
        const table = upTo(rows).map((r) => upTo(cols).map((c) => (r && c ? '' : 1)))
        const draw = (at, say, vars, tone, lines = []) => ({ at, say, vars, table: { rows: table, ...names(rows, cols), tone, arrows: lines } })
        yield draw('ones', 'To the fields of the first row and of the first column he can only go straight on. One walk each. Rows and columns are counted from 0.', {}, { good: [...upTo(cols).map((c) => [0, c]), ...upTo(rows).slice(1).map((r) => [r, 0])] })
        for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) {
          const from = [[r - 1, c], [r, c - 1], [r - 1, c - 1]], [up, back, slant] = from.map(([y, x]) => table[y][x])
          table[r][c] = up + back + slant
          yield draw('add', `Row ${r}, column ${c}: ${up} from above, ${back} from the left and ${slant} slantwise. Together ${table[r][c]}.`, { r, c }, { good: [[r, c]], pair: from }, from.map((q) => [q, [r, c]]))
        }
        yield draw('end', `In the lower right corner stands the answer: ${walks(table[rows - 1][cols - 1])}.`, {}, { good: [[rows - 1, cols - 1]] })
        return table[rows - 1][cols - 1]
      },
      code: {
        python: `
def count_walks(rows, cols):
    table = [[1] * cols for _ in range(rows)]              #@ ones
    for r in range(1, rows):
        for c in range(1, cols):
            table[r][c] = table[r - 1][c] + table[r][c - 1] + table[r - 1][c - 1]   #@ add
    return table[-1][-1]                                   #@ end
`,
        js: `
function countWalks(rows, cols) {
  const table = Array.from({ length: rows }, () => new Array(cols).fill(1));   //@ ones
  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      table[r][c] = table[r - 1][c] + table[r][c - 1] + table[r - 1][c - 1];   //@ add
    }
  }
  return table[rows - 1][cols - 1];                        //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long countWalks(int rows, int cols) {
    long[][] table = new long[rows][cols];
    for (long[] line : table) Arrays.fill(line, 1);        //@ ones
    for (int r = 1; r < rows; r++) {
      for (int c = 1; c < cols; c++) {
        table[r][c] = table[r - 1][c] + table[r][c - 1] + table[r - 1][c - 1];   //@ add
      }
    }
    return table[rows - 1][cols - 1];                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWalks(int rows, int cols) {
  vector<vector<long long>> table(rows, vector<long long>(cols, 1));   //@ ones
  for (int r = 1; r < rows; r++) {
    for (int c = 1; c < cols; c++) {
      table[r][c] = table[r - 1][c] + table[r][c - 1] + table[r - 1][c - 1];   //@ add
    }
  }
  return table[rows - 1][cols - 1];                        //@ end
}
`,
      },
    },
    {
      id: 'one-line-and-one-number',
      name: 'One line and one number beside it',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Every field is still added up once. What has to be kept at a time is a single line of at most 20 numbers and one more.',
      idea: [
        'Only the row above is ever needed, so write each new row over it. The place itself still holds the number from above, and the place on its left holds the new one.',
        'The slanting neighbour is the difficulty: it stood in the place on the left, and that has just been written over. So keep the old number in `slant` before it goes.',
      ],
      right: 'When place `c` is filled, `line[c]` is from the row above, `line[c - 1]` from this row, and `slant` holds what stood in place `c - 1` before it was changed. These are the three neighbours of the table.',
      use: 'To save memory with wide tables. The same extra number is needed for edit distances and for the longest common subsequence.',
      views: { line: { type: 'row', label: 'line: walks to each field of this row' } },
      *steps({ rows, cols }) {
        const line = Array(cols).fill(1)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, line: { cells: line, tone } })
        yield draw('ones', 'Rows and columns are counted from 0. In row 0 one walk leads to each field.', { r: 0 }, { good: upTo(cols) })
        for (let r = 1; r < rows; r++) {
          let slant = line[0]
          yield draw('turn', `Row ${r}: in column 0 the 1 stays. It is also the slanting neighbour of column 1, so keep it.`, { r, slant }, { kept: [0] })
          for (let c = 1; c < cols; c++) {
            const above = line[c], before = slant
            line[c] = above + line[c - 1] + slant
            slant = above
            yield draw(['add', 'keep'], `Column ${c}: ${above} from above, ${line[c - 1]} from the left and ${before} slantwise make ${line[c]}. Keep the old ${above}.`, { r, c, slant }, { good: [c], pair: [c - 1] })
          }
        }
        yield draw('end', `The last place holds the answer: ${walks(line[cols - 1])}.`, {}, { good: [cols - 1] })
        return line[cols - 1]
      },
      code: {
        python: `
def count_walks(rows, cols):
    line = [1] * cols                                      #@ ones
    for _ in range(1, rows):
        slant = line[0]                                    #@ turn
        for c in range(1, cols):
            above = line[c]
            line[c] = above + line[c - 1] + slant          #@ add
            slant = above                                  #@ keep
    return line[-1]                                        #@ end
`,
        js: `
function countWalks(rows, cols) {
  const line = new Array(cols).fill(1);                    //@ ones
  for (let r = 1; r < rows; r++) {
    let slant = line[0];                                   //@ turn
    for (let c = 1; c < cols; c++) {
      const above = line[c];
      line[c] = above + line[c - 1] + slant;               //@ add
      slant = above;                                       //@ keep
    }
  }
  return line[cols - 1];                                   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long countWalks(int rows, int cols) {
    long[] line = new long[cols];
    Arrays.fill(line, 1);                                  //@ ones
    for (int r = 1; r < rows; r++) {
      long slant = line[0];                                //@ turn
      for (int c = 1; c < cols; c++) {
        long above = line[c];
        line[c] = above + line[c - 1] + slant;             //@ add
        slant = above;                                     //@ keep
      }
    }
    return line[cols - 1];                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWalks(int rows, int cols) {
  vector<long long> line(cols, 1);                         //@ ones
  for (int r = 1; r < rows; r++) {
    long long slant = line[0];                             //@ turn
    for (int c = 1; c < cols; c++) {
      long long above = line[c];
      line[c] = above + line[c - 1] + slant;               //@ add
      slant = above;                                       //@ keep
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
      name: 'Takes the slanting move one row too late',
      js: `
function countWalks(rows, cols) {
  const table = Array.from({ length: rows }, () => new Array(cols).fill(1));
  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      table[r][c] = table[r - 1][c] + table[r][c - 1];
      if (r > 1 && c > 1) table[r][c] += table[r - 1][c - 1];
    }
  }
  return table[rows - 1][cols - 1];
}
`,
    },
    {
      name: 'Only goes right and down',
      js: `
function countWalks(rows, cols) {
  const line = new Array(cols).fill(1);
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) line[c] += line[c - 1];
  return line[cols - 1];
}
`,
    },
    {
      name: 'Uses the new number for the slanting move',
      js: `
function countWalks(rows, cols) {
  const line = new Array(cols).fill(1);
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) line[c] += line[c - 1] + line[c - 1];
  return line[cols - 1];
}
`,
    },
    {
      name: 'Adds 1 for each move',
      js: `
function countWalks(rows, cols) {
  const table = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(0));
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      table[r][c] = r + c === 2 ? 0 : 1 + table[r - 1][c] + table[r][c - 1] + table[r - 1][c - 1];
    }
  }
  return table[rows][cols];
}
`,
    },
    {
      name: 'Counts three possibilities for each move',
      js: `
function countWalks(rows, cols) {
  return 3 ** (Math.max(rows, cols) - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'No slanting move at the edge', text: 'The second field of the second row can be reached slantwise too. If the loop for the slanting neighbour begins one row later, all walks that start with such a move are missing.', wrong: 'Takes the slanting move one row too late', shows: { rows: 2, cols: 2 } },
    { title: 'The slanting number is gone', text: 'With a single line, the place on the left already holds the number of the current row. The slanting neighbour stood there before. Keep it in a variable of its own.', wrong: 'Uses the new number for the slanting move', shows: { rows: 2, cols: 3 } },
    { title: 'Counting moves in place of walks', text: 'In many tables you add 1 for the step you make. Here nothing is measured, walks are counted. A walk does not become two walks by one more move, so the numbers are only added up.', wrong: 'Adds 1 for each move', shows: { rows: 1, cols: 1 } },
    { title: 'Multiplying by three', text: 'Near the lower and the right edge one or two of the three moves are impossible, and walks have different lengths. So there is no power of 3 behind it.', wrong: 'Counts three possibilities for each move', shows: { rows: 3, cols: 3 } },
  ],
  questions: [
    { q: 'Is there a formula for it?', a: 'There is a sum. Fix the number k of slanting moves. Then r - 1 - k moves down and c - 1 - k to the right remain, and you count the orders of these three kinds of moves. Add that up for every possible k. The table is shorter and needs no division.' },
    { q: 'What do these three neighbours have to do with words?', a: 'Put one word along the top and another one down the side. A move to the right adds a letter, a move down drops one, and a slanting move keeps or swaps a letter. So each walk is a way to turn one word into the other, and the cheapest walk is the edit distance.' },
    { q: 'What changes if some fields are closed?', a: 'They get a 0. Then the ones along the edges end at the first closed field, so it is better to work out the edges by the same rule too, with 0 for everything outside the board.' },
    { q: 'And if the king may also move upwards?', a: 'Then he could walk in circles, and the number of walks would have no limit. A table needs an order in which each field depends only on earlier ones, and that order is lost.' },
  ],
  related: ['ways-through-a-grid', 'ways-through-a-grid-with-closed-cells', 'fewest-edits-between-two-words'],
}
