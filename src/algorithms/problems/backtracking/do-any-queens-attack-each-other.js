const t = (x) => `${x}`.replace('-', '−')
const BOARD = { type: 'grid', look: 'board', label: 'the board' }
const boardOf = (columns, rows = columns.length) => columns.map((c, r) => columns.map((_, k) => (r < rows && k === c ? 'Q' : '.')))
// All cells a queen attacks
const lines = (n, row, column) => Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n]).filter(([r, c]) => (r !== row || c !== column) && (r === row || c === column || Math.abs(r - row) === Math.abs(c - column)))
// A board of any size from 4 on where no queen attacks another: first the columns 1, 3, 5 …, then 0, 2, 4 …, with a small change for some sizes
function peaceful(n) {
  const first = [], second = []
  for (let c = 1; c < n; c += 2) first.push(c)
  for (let c = 0; c < n; c += 2) second.push(c)
  if (n % 6 === 2 && n > 2) { second[0] = 2; second[1] = 0; if (n > 6) { second.splice(2, 1); second.push(4) } }
  if (n % 6 === 3 && n > 3) { first.push(first.shift()); second.push(...second.splice(0, 2)) }
  return [...first, ...second]
}
const swapped = (columns, a, b) => columns.map((c, i) => (i === a ? columns[b] : i === b ? columns[a] : c))
const SMALL = [[1, 3, 5, 0, 2, 4], [4, 2, 0, 5, 3, 1], [2, 5, 1, 4, 0, 3, 6], [4, 0, 3, 6, 2, 5, 1], [4, 2, 0, 3, 1], [1, 4, 2, 0, 3], [0, 3, 1, 4, 2], [2, 6, 3, 0, 4, 1, 5], [5, 2, 0, 7, 3, 1, 6, 4]]

export default {
  rank: 18005,
  title: 'Queens that attack each other',
  also: ['check a queens solution', 'n queens validator', 'queens on the same diagonal'],
  level: 'easy',
  sections: ['matrices', 'hashing'],
  parts: { backtracking: 'queens-and-sudoku', matrices: 'matrix-traversal', hashing: 'inside-other-methods' },
  tags: ['hash set', 'matrix'],
  topics: ['hash-tables'],
  about: 'Each row of a large board has one queen. Find out whether two of them stand in one column or on one slanting line.',

  task: [
    'A magazine prints boards with one queen in each row and asks its readers: does any queen attack another? Before an issue goes out, somebody has to check the answers, and some boards are as large as a wall.',
    'The board has as many columns as rows. `columns[r]` is the column of the queen in row `r`, both counted from 0. A queen attacks along her column and along both slanting lines, however far it is. Return `true` if at least two queens attack each other, otherwise `false`.',
  ],
  call: {
    name: 'anyAttack',
    takes: { columns: { type: 'int[]', label: 'Column of the queen in each row', min: 0, max: 199999, least: 1, upTo: 200000, most: 8 } },
    gives: 'bool',
    valid: ({ columns }) => (columns.every((c) => c < columns.length) ? null : `The board has as many columns as rows, so the columns go from 0 to ${columns.length - 1}.`),
  },
  examples: [
    { in: { columns: [3, 1, 4, 2, 0] }, out: false, why: 'Five different columns, and no two queens are as many rows apart as columns.' },
    { in: { columns: [4, 1, 5, 2, 0, 3] }, out: true, why: 'Row 0 has column 4, and row 4 has column 0: four rows down and four columns to the left.' },
    { in: { columns: [1, 4, 1, 3, 0] }, out: true, why: 'The queens in the rows 0 and 2 both stand in column 1.' },
  ],
  limits: [
    { is: 'Up to 200,000 rows', so: 'That makes 20 billion pairs of queens, too many to compare. Drawing the board would take 40 billion cells.' },
    { is: 'Columns from 0 to 199,999', so: 'Row minus column can be less than 0. Keep that in mind if you use it as a place in a list.' },
  ],
  hints: [
    'For columns it is the same as looking for a number that comes twice. Can slanting lines have a number too?',
    'Take a small board and write row + column into every cell. Where do you find equal numbers?',
    'One sum belongs to one line down to the left. Which calculation is the same all along a line down to the right?',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ columns }) {
      const n = columns.length, draw = (say, tone = {}) => ({ say, board: { rows: boardOf(columns), tone } })
      yield draw(`A board with ${n} rows and ${n} columns. Each row has one queen: in row 0 she stands in column 3, in row 1 in column 1.`)
      yield draw('This is what the queen in row 1 attacks: her column and both slanting lines. In her row she is alone.', { now: [[1, 1]], pair: lines(n, 1, 1).filter(([r]) => r !== 1) })
      yield draw('From row 1 to row 3 it is two rows down and one column to the right. That is no slanting line.', { now: [[1, 1], [3, 2]] })
      yield draw('If the queen of row 3 stood one column further right, it would be two and two: an attack.', { now: [[1, 1]], bad: [[3, 3]], pair: [[2, 2]] })
      yield draw('Nobody attacks anybody on this board, so return false. One attack would be enough for true.', { good: columns.map((c, r) => [r, c]) })
    },
  },
  hidden: [
    { name: 'One queen', in: { columns: [0] }, breaks: 'Comparing a queen with herself. She shares her column with herself, but one queen attacks nobody.', catches: ['Compares a queen with herself'] },
    { name: 'Two rows', in: { columns: [1, 0] }, breaks: 'Starting to look two rows further down. Queens in rows next to each other can attack as well.' },
    { name: 'Down to the right', in: { columns: [1, 5, 2, 0, 3, 6, 4] }, breaks: 'Checking only the lines down to the left. The only attack is from row 0, column 1 to row 5, column 6.', catches: ['Checks only one of the slanting lines'] },
    { name: 'Down to the left', in: { columns: [3, 6, 4, 2, 0, 5, 1] }, breaks: 'Checking only the lines down to the right. The only attack is from row 1, column 6 to row 6, column 1.', catches: ['Looks at the columns only'] },
    { name: 'From corner to corner', in: { columns: [0, 2, 4, 6, 1, 3, 5, 7] }, breaks: 'Comparing each queen with the one above her and no others. Only the first and the last attack each other.', catches: ['Compares neighbouring rows only', 'Looks at the columns only'] },
    { name: 'One column, far apart', in: { columns: [1, 3, 5, 0, 4, 1] }, breaks: 'Forgetting the columns while thinking about slanting lines. The first and the last queen share column 1.', catches: ['Looks at the slanting lines only'] },
    { name: 'A sum like a difference', in: { columns: [4, 2, 0, 3, 1] }, breaks: 'Mixing up the two kinds of lines. Row 1 has the sum 3 and row 4 the difference 3, but these are two lines.', catches: ['Puts sums and differences into one set', 'Compares a queen with herself'] },
    { name: 'Above and below the middle', in: { columns: [2, 6, 3, 0, 4, 1, 5] }, breaks: 'Losing the minus. Row 2 has the difference −1 and row 6 the difference 1, and nobody attacks anybody.', catches: ['Takes the distance without its sign'] },
    { name: 'Two hundred thousand in peace', size: 200000, make: (r, n) => ({ columns: peaceful(n) }), want: () => false, breaks: 'Comparing every pair. Nobody attacks anybody, so all 20 billion pairs are looked at.', catches: ['every-pair', 'Puts sums and differences into one set'] },
    { name: 'Largest size, two rows swapped', size: 200000, make: (r, n) => { const a = n - 4, board = peaceful(n); return { columns: n < 12 ? board.map((_, i) => i) : swapped(board, a, a + 1) } }, want: () => true, breaks: 'Looking at columns, which are still all different, or at neighbouring rows. The attack goes over two rows, almost at the end.', catches: ['every-pair', 'Compares neighbouring rows only', 'Looks at the columns only'] },
    { name: 'Largest size, first and last', size: 200000, make: (r, n) => { const board = peaceful(n); board[n - 1] = board[0]; return { columns: board } }, want: () => true, breaks: 'Comparing every pair again. The last of all pairs is an attack: both queens stand in one column.', catches: ['every-pair', 'Compares neighbouring rows only'] },
  ],
  random(r, n) {
    if (n) { const board = peaceful(n); if (r.chance(0.5)) board[r.int(0, n - 1)] = r.int(0, n - 1); return { columns: board } }
    const board = [...r.pick(SMALL)]
    if (r.chance(0.35)) return { columns: board }
    if (r.chance(0.5)) return { columns: swapped(board, r.int(0, board.length - 1), r.int(0, board.length - 1)) }
    return { columns: r.list(r.int(1, 7), () => 0).map((_, i, all) => r.int(0, all.length - 1)) }
  },
  worst: (n) => ({ columns: peaceful(Math.max(4, n)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each queen is compared with all the queens above her. In the worst case no pair attacks, and then all n(n − 1)/2 of them are looked at.',
      idea: [
        'Two queens attack each other if they stand in one column, or if it is as many rows as columns from one to the other. Both can be read off the two places without walking over the board.',
        'So take the queens from top to bottom and compare each with all those above her. The first attack is the answer.',
      ],
      right: 'Every pair has a lower and an upper queen, so it is met once, when it is the turn of the lower one. On a slanting line each row moves one column to the side. So equal distances in rows and columns mean exactly that both stand on such a line.',
      use: 'Good for the board of a real game, and as a check for the quicker way. From some ten thousand rows on it takes too long.',
      views: { board: BOARD },
      *steps({ columns }) {
        const n = columns.length, cell = (r) => [r, columns[r]]
        const draw = (at, say, vars, tone) => ({ at, say, vars, board: { rows: boardOf(columns), tone } })
        yield draw([], n > 1 ? 'Each queen is compared with all the queens above her. In row 0 there is nothing above, so begin with row 1.' : 'There is only one queen, so there is no pair to compare.', {}, {})
        for (let low = 1; low < n; low++) for (let high = 0; high < low; high++) {
          const across = Math.abs(columns[low] - columns[high]), down = low - high, hit = across === 0 || across === down, vars = { low, high, across }
          const far = `Rows ${high} and ${low}: ${down} down, ${across} across.`
          if (hit) {
            const between = Array.from({ length: down - 1 }, (_, i) => [high + i + 1, columns[high] + ((columns[low] - columns[high]) / down) * (i + 1)])
            yield draw(['pair', 'attack'], `${far} ${across ? 'The same distance both ways is a slanting line' : 'That is the same column'}. They attack each other, so return true.`, vars, { bad: [cell(low), cell(high)], pair: between })
            return true
          }
          yield draw('pair', `${far} ${high === low - 1 && low < 3 ? 'Neither 0 nor the same number, so no attack.' : 'No attack.'}`, vars, { now: [cell(low)], pair: [cell(high)], kept: columns.flatMap((_, r) => (r < low && r !== high ? [cell(r)] : [])) })
        }
        yield draw('peace', `${n > 1 ? `All ${(n * (n - 1)) / 2 === 1 ? 'pairs, one,' : `${(n * (n - 1)) / 2} pairs`} are compared` : 'Nothing is left to compare'}, and no queen attacks another. Return false.`, {}, { good: columns.map((_, r) => cell(r)) })
        return false
      },
      code: {
        python: `
def any_attack(columns):
    for low in range(len(columns)):
        for high in range(low):
            across = abs(columns[low] - columns[high])     #@ pair
            if across == 0 or across == low - high:        #@ pair
                return True                                #@ attack
    return False                                           #@ peace
`,
        js: `
function anyAttack(columns) {
  for (let low = 0; low < columns.length; low++) {
    for (let high = 0; high < low; high++) {
      const across = Math.abs(columns[low] - columns[high]);   //@ pair
      if (across === 0 || across === low - high) {         //@ pair
        return true;                                       //@ attack
      }
    }
  }
  return false;                                            //@ peace
}
`,
        java: `
class Solution {
  static boolean anyAttack(int[] columns) {
    for (int low = 0; low < columns.length; low++) {
      for (int high = 0; high < low; high++) {
        int across = Math.abs(columns[low] - columns[high]);   //@ pair
        if (across == 0 || across == low - high) {         //@ pair
          return true;                                     //@ attack
        }
      }
    }
    return false;                                          //@ peace
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool anyAttack(const vector<int>& columns) {
  for (int low = 0; low < (int)columns.size(); low++) {
    for (int high = 0; high < low; high++) {
      int across = abs(columns[low] - columns[high]);      //@ pair
      if (across == 0 || across == low - high) {           //@ pair
        return true;                                       //@ attack
      }
    }
  }
  return false;                                            //@ peace
}
`,
      },
    },
    {
      id: 'number-the-lines',
      name: 'Give each line a number',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three numbers for each queen, each looked up and noted once. The three sets hold up to n numbers each.',
      idea: [
        'For columns you only need to look for a number that comes twice. The same works for slanting lines as soon as they have numbers.',
        'Walk along a line down to the left: the row grows by 1, the column shrinks by 1, and so their sum stays the same. On a line down to the right both grow by 1, and the difference stays the same. So `row + column` and `row - column` are the numbers we need.',
        'Keep three sets: columns, sums and differences of all queens so far. If one of the three numbers of a new queen is already in its set, she stands on a line with an earlier one.',
      ],
      right: 'Cells on one line down to the left have one sum, and different lines have different sums, since a step to the next line changes the sum by 1. With the differences it is the same for the other direction. So a number comes twice in its set exactly when two queens share that line.',
      use: 'Whenever lines on a board matter. A search that places queens uses the same three sets to see at once whether a cell is free.',
      views: { board: BOARD, seen: { type: 'set', label: 'columns' }, sums: { type: 'set', label: 'sums, row + column' }, differences: { type: 'set', label: 'differences, row − column' } },
      *steps({ columns }) {
        const n = columns.length, seen = [], sums = [], differences = []
        const draw = (at, say, vars, rows, tone, kind, mine) => ({
          at, say, vars, board: { rows, tone },
          seen: { cells: [...seen], tone: { [kind]: (mine ?? []).slice(0, 1).filter((x) => x !== null) } },
          sums: { cells: [...sums], tone: { [kind]: (mine ?? []).slice(1, 2).filter((x) => x !== null) } },
          differences: { cells: [...differences], tone: { [kind]: (mine ?? []).slice(2).filter((x) => x !== null) } },
        })
        const filled = (of) => columns.map((_, r) => columns.map((__, c) => t(of(r, c))))
        const cellsWhere = (test) => columns.flatMap((_, r) => columns.flatMap((__, c) => (test(r, c) ? [[r, c]] : [])))
        yield draw([], `Row + column in each cell. Along every line down to the left the number is the same${n > 1 ? `, here ${n - 1}` : ''}.`, {}, filled((r, c) => r + c), { now: cellsWhere((r, c) => r + c === n - 1) }, 'good')
        yield draw([], 'Row − column in each cell. Now it is the same along every line down to the right, here 0.', {}, filled((r, c) => r - c), { now: cellsWhere((r, c) => r === c) }, 'good')
        yield draw('begin', 'Now the queens, from top to bottom. The three sets are empty.', {}, boardOf(columns, 0), {}, 'good')
        for (const [row, column] of columns.entries()) {
          const mine = [column, t(row + column), t(row - column)], before = columns.slice(0, row), cell = [row, column]
          const where = [seen.includes(mine[0]), sums.includes(mine[1]), differences.includes(mine[2])]
          if (where.some(Boolean)) {
            const kind = where.indexOf(true), other = before.findIndex((c, r) => [c, r + c, r - c][kind] === [column, row + column, row - column][kind])
            yield draw(['check', 'attack'], `Row ${row}, column ${column}: the ${['column', 'sum', 'difference'][kind]} ${mine[kind]} is there already, from row ${other}. These two attack each other. Return true.`, { row, column }, boardOf(columns, row + 1), { bad: [cell, [other, columns[other]]] }, 'bad', mine.map((x, i) => (where[i] ? x : null)))
            return true
          }
          seen.push(mine[0]); sums.push(mine[1]); differences.push(mine[2])
          yield draw(['check', 'mark'], `Row ${row}, column ${column}: sum ${mine[1]}, difference ${mine[2]}. ${row === 0 ? 'Note all three numbers.' : row === 1 ? 'None of the three was there before. Note them.' : 'All three are new.'}`, { row, column }, boardOf(columns, row + 1), { now: [cell], kept: before.map((c, r) => [r, c]) }, 'good', mine)
        }
        yield draw('end', `${n === 1 ? 'The only queen has no other on her lines' : 'No number came twice in its set'}. No queen attacks another, so return false.`, {}, boardOf(columns), { good: columns.map((c, r) => [r, c]) }, 'good')
        return false
      },
      code: {
        python: `
def any_attack(columns):
    seen, sums, differences = set(), set(), set()          #@ begin
    for row, column in enumerate(columns):
        if (column in seen or row + column in sums         #@ check
                or row - column in differences):           #@ check
            return True                                    #@ attack
        seen.add(column)                                   #@ mark
        sums.add(row + column)                             #@ mark
        differences.add(row - column)                      #@ mark
    return False                                           #@ end
`,
        js: `
function anyAttack(columns) {
  const seen = new Set(), sums = new Set(), differences = new Set();   //@ begin
  for (let row = 0; row < columns.length; row++) {
    const column = columns[row];
    if (seen.has(column) || sums.has(row + column)         //@ check
        || differences.has(row - column)) {                //@ check
      return true;                                         //@ attack
    }
    seen.add(column);                                      //@ mark
    sums.add(row + column);                                //@ mark
    differences.add(row - column);                         //@ mark
  }
  return false;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean anyAttack(int[] columns) {
    Set<Integer> seen = new HashSet<>(), sums = new HashSet<>();   //@ begin
    Set<Integer> differences = new HashSet<>();            //@ begin
    for (int row = 0; row < columns.length; row++) {
      int column = columns[row];
      if (seen.contains(column) || sums.contains(row + column)   //@ check
          || differences.contains(row - column)) {         //@ check
        return true;                                       //@ attack
      }
      seen.add(column);                                    //@ mark
      sums.add(row + column);                              //@ mark
      differences.add(row - column);                       //@ mark
    }
    return false;                                          //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool anyAttack(const vector<int>& columns) {
  unordered_set<int> seen, sums, differences;              //@ begin
  for (int row = 0; row < (int)columns.size(); row++) {
    int column = columns[row];
    if (seen.count(column) || sums.count(row + column)     //@ check
        || differences.count(row - column)) {              //@ check
      return true;                                         //@ attack
    }
    seen.insert(column);                                   //@ mark
    sums.insert(row + column);                             //@ mark
    differences.insert(row - column);                      //@ mark
  }
  return false;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks at the columns only',
      js: `
function anyAttack(columns) {
  return new Set(columns).size < columns.length;
}
`,
    },
    {
      name: 'Compares neighbouring rows only',
      js: `
function anyAttack(columns) {
  for (let row = 1; row < columns.length; row++) {
    if (Math.abs(columns[row] - columns[row - 1]) <= 1) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Checks only one of the slanting lines',
      js: `
function anyAttack(columns) {
  const seen = new Set(), sums = new Set();
  for (let row = 0; row < columns.length; row++) {
    if (seen.has(columns[row]) || sums.has(row + columns[row])) return true;
    seen.add(columns[row]);
    sums.add(row + columns[row]);
  }
  return false;
}
`,
    },
    {
      name: 'Looks at the slanting lines only',
      js: `
function anyAttack(columns) {
  const sums = new Set(), differences = new Set();
  for (let row = 0; row < columns.length; row++) {
    if (sums.has(row + columns[row]) || differences.has(row - columns[row])) return true;
    sums.add(row + columns[row]);
    differences.add(row - columns[row]);
  }
  return false;
}
`,
    },
    {
      name: 'Puts sums and differences into one set',
      js: `
function anyAttack(columns) {
  const seen = new Set(), lines = new Set();
  for (let row = 0; row < columns.length; row++) {
    const sum = row + columns[row], difference = row - columns[row];
    if (seen.has(columns[row]) || lines.has(sum) || lines.has(difference)) return true;
    seen.add(columns[row]);
    lines.add(sum);
    lines.add(difference);
  }
  return false;
}
`,
    },
    {
      name: 'Takes the distance without its sign',
      js: `
function anyAttack(columns) {
  const seen = new Set(), sums = new Set(), differences = new Set();
  for (let row = 0; row < columns.length; row++) {
    const column = columns[row], difference = Math.abs(row - column);
    if (seen.has(column) || sums.has(row + column) || differences.has(difference)) return true;
    seen.add(column);
    sums.add(row + column);
    differences.add(difference);
  }
  return false;
}
`,
    },
    {
      name: 'Compares a queen with herself',
      js: `
function anyAttack(columns) {
  return columns.some((a, low) => columns.some((b, high) => a === b || Math.abs(a - b) === Math.abs(low - high)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Only comparing neighbours', text: 'In rows next to each other an attack is easy to see. But a queen reaches as far as the board goes, and the other one can stand at the far end of the line.', wrong: 'Compares neighbouring rows only', shows: { columns: [0, 3, 1, 4, 2, 5] } },
    { title: 'Stopping after one direction', text: 'Slanting lines go two ways. The sum finds those down to the left, the difference those down to the right. With one of them half of the attacks stay hidden.', wrong: 'Checks only one of the slanting lines', shows: { columns: [1, 4, 0, 3, 5, 2] } },
    { title: 'Mixing the two kinds of numbers', text: 'The sum 2 and the difference 2 are two different lines. In one common set they look like the same one, and a peaceful board is called an attack.', wrong: 'Puts sums and differences into one set', shows: { columns: [4, 1, 3, 0, 2] } },
    { title: 'Dropping the minus of the difference', text: 'The difference 2 lies below the long middle line and −2 above it. Without the sign, two lines become one. In a list of marks add the number of rows to it, then no place is below 0.', wrong: 'Takes the distance without its sign', shows: { columns: [0, 3, 1, 4, 2] } },
  ],
  questions: [
    { q: 'Does a third queen in between block the attack?', a: 'In chess it does, but the answer stays `true`. The one in between stands on the same line, so she attacks both of them.' },
    { q: 'Why does nobody ask about the rows?', a: 'The input has exactly one column for each row, so two queens can never share a row. If several could, you would need a fourth set for the rows.' },
    { q: 'Can I use plain lists instead of sets?', a: 'Yes, and they are quicker. The columns need n marks. The sums go from 0 to 2n − 2, so they need 2n − 1. The differences begin at −(n − 1). Add n − 1 and they need 2n − 1 places as well.' },
    { q: 'How do I find out how many pairs attack each other?', a: 'Count how many queens each line has. A line with k of them has k(k − 1)/2 pairs that share it. Add that up over all columns, sums and differences.' },
  ],
  related: ['place-n-queens', 'same-value-along-every-diagonal', 'read-a-grid-along-the-diagonals', 'colour-a-map-with-k-colours'],
}
