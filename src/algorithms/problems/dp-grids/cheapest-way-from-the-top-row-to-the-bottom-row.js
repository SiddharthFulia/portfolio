const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const names = (rows) => ({ top: upTo(rows[0].length), left: upTo(rows.length) })
const arrows = (path) => path.slice(1).map((q, i) => [path[i], q])
const above = (c, cols) => [c - 1, c, c + 1].filter((x) => x >= 0 && x < cols)
const signed = (x) => (x < 0 ? `(${x})` : x)
// The lowest score for each field, row after row from the top
const fromAbove = (board) => board.reduce((rows, line, r) => [...rows, line.map((x, c) => (r ? x + Math.min(...above(c, line.length).map((a) => rows[r - 1][a])) : x))], [])
// The way that ends on this field, read backwards from the table
const backwards = (low, r, c) => {
  const path = [[r, c]]
  while (r > 0) { c = above(c, low[0].length).reduce((a, b) => (low[r - 1][b] < low[r - 1][a] ? b : a)); path.unshift([--r, c]) }
  return path
}
const lowest = (row) => row.indexOf(Math.min(...row))

export default {
  rank: 20006,
  title: 'Cheapest way from the top row to the bottom row',
  also: ['minimum falling path sum', 'falling path', 'cheapest path through a matrix from top to bottom'],
  level: 'easy',
  sections: ['matrices'],
  parts: { 'dp-grids': 'grid-paths', matrices: 'paths-and-distances' },
  tags: ['dynamic programming', 'matrix', 'recursion', 'memoization'],
  topics: [],
  about: 'A marble falls through a board from row to row, and every field adds its number to the score. Find the lowest score.',

  task: [
    'A marble falls through an upright board with rows of fields. You may drop it into any field of the top row. From each field it falls into the next row, either straight down or slantwise into the column to the left or to the right. It never leaves the board at the sides.',
    '`board[r][c]` is the number on the field in row `r` and column `c`. The marble adds up the numbers of all fields it passes, one in each row. Numbers can be negative, and then the score goes down.',
    'The lowest score wins. Return the lowest score that is possible when the marble leaves the last row, no matter in which column.',
  ],
  call: {
    name: 'lowestScore',
    takes: { board: { type: 'int[][]', label: 'Numbers on the board', min: -1000, max: 1000, least: 1, upTo: 200, most: 5 } },
    gives: 'int',
    valid({ board }) {
      if (!board[0].length || board.some((row) => row.length !== board[0].length)) return 'All rows of the board need the same number of fields, at least one.'
      if (board[0].length > 200) return 'At most 200 fields in a row, please.'
    },
  },
  examples: [
    { in: { board: [[2, 1, 3, 8], [4, 1, 7, 1], [4, 6, 9, 0], [-1, 4, 0, 2]] }, out: 4, why: '3 + 1 + 0 + 0 = 4, first to the right, then straight down, then to the left. The way over both fields with a 1 on the left ends with at least 1 + 1 + 4 - 1 = 5.' },
    { in: { board: [[5], [-7], [1]] }, out: -1, why: 'With one column there is only the way straight down: 5 - 7 + 1.' },
    { in: { board: [[6, 3, 9]] }, out: 3, why: 'There is only one row. The marble passes one field, and you choose the lowest one.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'The board has at most 40,000 fields, but the number of ways has more than 90 digits.' },
    { is: 'Numbers from -1,000 to 1,000', so: 'A score lies between -200,000 and 200,000.' },
  ],
  hints: [
    'Going for the smallest number below each time does not work, because it may lead away from something better. Where does the marble come from when it is on a certain field?',
    'For each field there are at most three fields above it. Suppose you know the lowest score with which the marble can arrive on each of those.',
    'Work out these lowest scores row by row. The marble may leave the last row anywhere, so where does the answer stand?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'numbers on the board' } },
    *steps({ board }) {
      const draw = (say, path, tone = 'now') => ({ say, board: { rows: board, ...names(board), tone: { [tone]: path }, arrows: arrows(path) } })
      yield draw('The marble is dropped into any field of the top row, here into the one with the 3.', [[0, 2]])
      yield draw('From there it can fall onto three fields: straight down or slantwise. At the sides of the board there are only two.', [[1, 1], [1, 2], [1, 3]], 'pair')
      yield draw('It adds up all numbers on its way: 3 + 1 + 6 - 1 = 9.', [[0, 2], [1, 1], [2, 1], [3, 0]])
      yield draw('Two columns to the side in one step is too far.', [[0, 2], [1, 0]], 'bad')
      yield draw('Starting on the lowest number of the top row gives at least 1 + 1 + 4 - 1 = 5.', [[0, 1], [1, 1], [2, 0], [3, 0]])
      yield draw('3 + 1 + 0 + 0 = 4 is lower, and nothing goes below that. Return 4.', [[0, 2], [1, 3], [2, 3], [3, 2]], 'good')
    },
  },
  hidden: [
    { name: 'A single field', in: { board: [[4]] }, breaks: 'Beginning with 0 as the lowest score so far. The only score on this board is 4, and it never gets below 0.' },
    { name: 'One column', in: { board: [[2], [-3], [4]] }, breaks: 'Treating the places beside the board as fields with the number 0. The marble would come in from outside and skip the 2.', catches: ['Counts the outside of the board as 0'] },
    { name: 'Two ends', in: { board: [[1, 0], [0, 5]] }, breaks: 'Giving back the last field of the last row. The marble may leave the board anywhere, and here the left end is better.', catches: ['Takes the last field as the end'] },
    { name: 'A step to the left', in: { board: [[3, 1], [1, 5], [1, 1]] }, breaks: 'Comparing only two fields above, as in a triangle. The best way begins on the right and falls to the left.', catches: ['Looks only straight up and to the left'] },
    { name: 'Two rows at once', in: { board: [[1, 6], [6, 2]] }, breaks: 'Writing the new row over the old one. When the second field is worked out, its neighbour on the left belongs to the new row already.', catches: ['Changes the row while it still reads it'] },
    { name: 'Good fields far apart', in: { board: [[1, 9, 9], [9, 9, 1]] }, breaks: 'Adding the lowest number of each row. The marble cannot get from the 1 on the left to the 1 on the right.', catches: ['Adds the smallest number of each row'] },
    { name: 'A tempting field', in: { board: [[8, 0, 4], [0, 5, 0], [6, 2, 0]] }, breaks: 'Always falling onto the lowest number below. From the 0 at the top both slanting fields are 0, but only the right one leads to another 0.', catches: ['Always falls onto the smallest number below'] },
    { name: 'Every field lowers the score', in: { board: [[-2, -6, -1], [-3, -1, -4], [-5, -2, -3]] }, breaks: 'Stopping a way as soon as its score is higher than the best one so far. With negative numbers it can still get lower later.' },
    { name: 'Largest size, high numbers', size: 200, make: (r, n) => ({ board: r.list(n, () => Array(n).fill(1000)) }), want: ({ board }) => 1000 * board.length, breaks: 'Starting the comparison with a number such as 9,999 in place of infinity. Here every score is 200,000.', catches: ['every-way', 'Counts the outside of the board as 0'] },
    { name: 'Largest size, all negative', size: 200, make: (r, n) => ({ board: r.list(n, () => Array(n).fill(-1000)) }), want: ({ board }) => -1000 * board.length, breaks: 'Trying every way. All of them have the same score of -200,000, so none can be left out early.', catches: ['every-way'] },
    { name: 'Largest size, a late reward', size: 200, make: (r, n) => ({ board: r.list(n, (i) => r.list(n, (c) => (2 * i >= n && c === n - 1 ? -1000 : c))) }), breaks: 'Falling onto the lowest number each time. That leads to the left edge, and the reward lies at the right edge in the lower half.', catches: ['every-way', 'Always falls onto the smallest number below'] },
    { name: 'One very wide row', size: 200, make: (r, n) => ({ board: [r.ints(n, -1000, 1000)] }), want: ({ board }) => Math.min(...board[0]), breaks: 'Code that needs a second row. Here the start is the end as well, and the answer is the lowest number of the row.', catches: ['Takes the last field as the end'] },
    { name: 'One very high column', size: 200, make: (r, n) => ({ board: r.list(n, () => [r.int(-1000, 1000)]) }), want: ({ board }) => board.reduce((s, [x]) => s + x, 0), breaks: 'Reading beside the board. With one column there is neither a left nor a right neighbour in any row.', catches: ['Counts the outside of the board as 0'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Adding the lowest number of each row. With 200 columns these numbers lie far apart, and no marble can reach them all.', catches: ['every-way', 'Adds the smallest number of each row', 'Changes the row while it still reads it'] },
  ],
  random: (r, n) => { const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 4), [a, b] = n ? [-1000, 1000] : r.pick([[-4, 9], [0, 5], [-9, 3]]); return { board: r.list(rows, () => r.ints(cols, a, b)) } },

  approaches: [
    {
      id: 'every-way',
      name: 'Try every way down',
      time: 'O(c · 3^r)', space: 'O(r)', growth: false,
      cost: 'r is the number of rows and c the number of columns. From every field there are up to three ways on, so each row makes the work three times as large. With 20 rows there are more than a thousand million ways.',
      idea: [
        'The score from a field to the end is its own number plus the score of the rest. The rest begins on one of the two or three fields below, so ask for all of them and take the smallest answer. In the last row there is no rest.',
        'Do that for every field of the top row and keep the lowest score.',
      ],
      right: 'Every way begins somewhere in the top row and takes one of these steps in each row, and all combinations are tried. So the lowest score is among them.',
      use: 'For boards with up to about 12 rows, or to check the faster ways.',
      views: { board: { type: 'grid', label: 'numbers on the board' } },
      *steps({ board }) {
        const rows = board.length, cols = board[0].length
        let best = Infinity, tried = 0
        const draw = (at, say, vars, path = [], tone = 'now') => ({ at, say, vars, board: { rows: board, ...names(board), tone: { [tone]: path }, arrows: arrows(path) } })
        let found = []
        yield draw('start', `The marble may begin in any of the ${cols === 1 ? 'top fields, and here there is only one' : `${cols} fields at the top`}. Follow every way from there.`, {})
        function* fall(path, sum) {
          const [r, c] = path.at(-1)
          if (r === rows - 1) {
            tried++
            if (sum < best) { best = sum; found = path; yield draw(['last', ...(rows > 1 ? ['below'] : [])], `Way ${tried}: ${path.map(([a, b]) => signed(board[a][b])).join(' + ')} = ${sum}. ${tried === 1 ? 'The first one to compare with.' : 'Lower than all before.'}`, { best }, path) }
            return
          }
          for (const x of above(c, cols)) yield* fall([...path, [r + 1, x]], sum + board[r + 1][x])
        }
        for (const c of upTo(cols)) yield* fall([[0, c]], board[0][c])
        yield draw('end', `${tried === 1 ? 'There is no other way' : `All ${tried} ways are tried`}. The lowest score is ${best}.`, { best }, found, 'good')
        return best
      },
      code: {
        python: `
def lowest_score(board):
    rows, cols = len(board), len(board[0])

    def lowest_from(r, c):
        if r == rows - 1:
            return board[r][c]                             #@ last
        below = min(lowest_from(r + 1, x) for x in range(max(0, c - 1), min(cols, c + 2)))   #@ below
        return board[r][c] + below                         #@ below

    return min(lowest_from(0, c) for c in range(cols))     #@ start end
`,
        js: `
function lowestScore(board) {
  const rows = board.length, cols = board[0].length;
  function lowestFrom(r, c) {
    if (r === rows - 1) return board[r][c];                //@ last
    let below = Infinity;
    for (let x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++) {
      below = Math.min(below, lowestFrom(r + 1, x));       //@ below
    }
    return board[r][c] + below;                            //@ below
  }
  let best = Infinity;
  for (let c = 0; c < cols; c++) best = Math.min(best, lowestFrom(0, c));   //@ start
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int lowestScore(int[][] board) {
    int best = Integer.MAX_VALUE;
    for (int c = 0; c < board[0].length; c++) {
      best = Math.min(best, lowestFrom(board, 0, c));      //@ start
    }
    return best;                                           //@ end
  }

  static int lowestFrom(int[][] board, int r, int c) {
    if (r == board.length - 1) return board[r][c];         //@ last
    int cols = board[0].length, below = Integer.MAX_VALUE;
    for (int x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++) {
      below = Math.min(below, lowestFrom(board, r + 1, x));   //@ below
    }
    return board[r][c] + below;                            //@ below
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int lowestFrom(const vector<vector<int>>& board, int r, int c) {
  if (r == (int)board.size() - 1) return board[r][c];      //@ last
  int cols = board[0].size(), below = INT_MAX;
  for (int x = max(0, c - 1); x <= min(cols - 1, c + 1); x++) {
    below = min(below, lowestFrom(board, r + 1, x));       //@ below
  }
  return board[r][c] + below;                              //@ below
}

int lowestScore(const vector<vector<int>>& board) {
  int best = INT_MAX;
  for (int c = 0; c < (int)board[0].size(); c++) best = min(best, lowestFrom(board, 0, c));   //@ start
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'remember-each-field',
      name: 'Write down the rest for each field',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Each of the 40,000 fields is worked out once and looks at three others, so about 120,000 looks are enough.',
      idea: [
        'Two ways that meet on a field go on with exactly the same possibilities. Still, the plain search works out the rest from there again for every way that arrives.',
        'Write the lowest rest from each field into a table the first time it is known. Whoever comes to this field later reads it.',
      ],
      right: 'The lowest rest from a field depends only on the numbers below it, not on how the marble got there. So the number that was written down once is right for every later visitor, and nothing is lost by not looking again.',
      use: 'When you have the search already and only want to make it quick. The table costs as much room as the board.',
      views: { board: { type: 'grid', label: 'numbers on the board' }, rest: { type: 'grid', label: 'lowest score from this field to the end' } },
      *steps({ board }) {
        const rows = board.length, cols = board[0].length, rest = board.map((row) => row.map(() => ''))
        const draw = (at, say, vars, on = {}, tone = {}, arrow = []) => ({ at, say, vars, board: { rows: board, ...names(board), tone: on, arrows: [] }, rest: { rows: rest, ...names(board), tone, arrows: arrow } })
        yield draw('start', 'Nothing is known yet. Begin on the left at the top and follow the marble down.', {})
        let reads = 0
        const list = []
        const walk = (r, c) => {
          if (rest[r][c] !== '') { reads++; return rest[r][c] }
          const now = r === rows - 1 ? [] : above(c, cols), seen = now.map((x) => rest[r + 1][x] !== '')
          const below = now.map((x) => walk(r + 1, x))
          rest[r][c] = board[r][c] + (now.length ? Math.min(...below) : 0)
          list.push({ r, c, now, below, seen, rows: rest.map((row) => [...row]) })
          return rest[r][c]
        }
        let best = Infinity
        const frames = []
        for (const c of upTo(cols)) { list.length = 0; const was = reads; best = Math.min(best, walk(0, c)); frames.push({ c, list: [...list], read: reads - was }) }
        for (const f of frames) {
          const end = f.list.at(-1), fresh = f.list.map(({ r, c }) => [r, c])
          for (const [i, row] of end.rows.entries()) rest[i] = row
          const pick = end.now[end.below.indexOf(Math.min(...end.below))]
          yield draw(rows > 1 ? ['last', 'keep', ...(f.read ? ['known'] : [])] : 'last', `Start in column ${f.c}: ${f.list.length === 1 ? 'only this field is new' : `${f.list.length} fields are new`}${f.read ? `, and ${f.read === 1 ? 'one look finds' : `${f.read} looks find`} a number that is there already` : ''}. ${end.now.length ? `${signed(board[0][f.c])} + ${signed(rest[1][pick])} = ${rest[0][f.c]}.` : `Its score is ${rest[0][f.c]}.`}`, { best: Math.min(...frames.slice(0, f.c + 1).map((g) => g.list.at(-1).rows[0][g.c])) }, { now: [[0, f.c]] }, { good: fresh, now: [[0, f.c]] }, end.now.length ? [[[0, f.c], [1, pick]]] : [])
        }
        yield draw('end', `The lowest number in the top row is the answer: ${best}.`, { best }, {}, { good: [[0, lowest(rest[0])]] })
        return best
      },
      code: {
        python: `
def lowest_score(board):
    rows, cols = len(board), len(board[0])
    rest = [[None] * cols for _ in range(rows)]

    def lowest_from(r, c):
        if rest[r][c] is None:                             #@ known
            if r == rows - 1:
                rest[r][c] = board[r][c]                   #@ last
            else:
                near = range(max(0, c - 1), min(cols, c + 2))
                rest[r][c] = board[r][c] + min(lowest_from(r + 1, x) for x in near)   #@ keep
        return rest[r][c]                                  #@ known

    return min(lowest_from(0, c) for c in range(cols))     #@ start end
`,
        js: `
function lowestScore(board) {
  const rows = board.length, cols = board[0].length;
  const rest = board.map((row) => row.map(() => null));
  function lowestFrom(r, c) {
    if (rest[r][c] !== null) return rest[r][c];            //@ known
    if (r === rows - 1) return rest[r][c] = board[r][c];   //@ last
    let below = Infinity;
    for (let x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++) {
      below = Math.min(below, lowestFrom(r + 1, x));
    }
    return rest[r][c] = board[r][c] + below;               //@ keep
  }
  let best = Infinity;
  for (let c = 0; c < cols; c++) best = Math.min(best, lowestFrom(0, c));   //@ start
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int lowestScore(int[][] board) {
    Integer[][] rest = new Integer[board.length][board[0].length];
    int best = Integer.MAX_VALUE;
    for (int c = 0; c < board[0].length; c++) {
      best = Math.min(best, lowestFrom(board, rest, 0, c));   //@ start
    }
    return best;                                           //@ end
  }

  static int lowestFrom(int[][] board, Integer[][] rest, int r, int c) {
    if (rest[r][c] != null) return rest[r][c];             //@ known
    if (r == board.length - 1) return rest[r][c] = board[r][c];   //@ last
    int cols = board[0].length, below = Integer.MAX_VALUE;
    for (int x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++) {
      below = Math.min(below, lowestFrom(board, rest, r + 1, x));
    }
    return rest[r][c] = board[r][c] + below;               //@ keep
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

const int UNKNOWN = INT_MAX;

int lowestFrom(const vector<vector<int>>& board, vector<vector<int>>& rest, int r, int c) {
  if (rest[r][c] != UNKNOWN) return rest[r][c];            //@ known
  if (r == (int)board.size() - 1) return rest[r][c] = board[r][c];   //@ last
  int cols = board[0].size(), below = INT_MAX;
  for (int x = max(0, c - 1); x <= min(cols - 1, c + 1); x++) {
    below = min(below, lowestFrom(board, rest, r + 1, x));
  }
  return rest[r][c] = board[r][c] + below;                 //@ keep
}

int lowestScore(const vector<vector<int>>& board) {
  int cols = board[0].size(), best = INT_MAX;
  vector<vector<int>> rest(board.size(), vector<int>(cols, UNKNOWN));
  for (int c = 0; c < cols; c++) best = min(best, lowestFrom(board, rest, 0, c));   //@ start
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'row-by-row',
      name: 'Carry the lowest scores down, row by row',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Every field looks at no more than three numbers of the row above. 200 by 200 fields make about 120,000 looks, and only two rows are kept.',
      idea: [
        'Turn the question round: not how the marble goes on, but with which score it arrives. In the top row that is the number of the field itself.',
        'The marble on any other field came from straight above or from one of the two columns beside it. It is best if it came from the one with the lowest score. Take that score and add the number of the field.',
        'One row is enough to work out the next one. In the last row every field is a possible end, so the lowest number of this row is the answer.',
      ],
      right: 'Whatever the best way to a field is, the part that leads to the field above has to be the best one for that field. If there were a better one, it could take its place, because the marble has the same possibilities from there. The best end is then found by comparing all fields of the last row.',
      use: 'The usual answer. If you also want the way itself, keep all rows and walk back from the lowest end, always to the smallest of the three numbers above.',
      views: { board: { type: 'grid', label: 'numbers on the board' }, low: { type: 'grid', label: 'lowest score on arrival at each field' } },
      *steps({ board }) {
        const all = fromAbove(board), rows = board.length, cols = board[0].length, low = board.map((row) => row.map(() => ''))
        const draw = (at, say, vars, on = {}, tone = {}, arrow = []) => ({ at, say, vars, board: { rows: board, ...names(board), tone: on, arrows: [] }, low: { rows: low, ...names(board), tone, arrows: arrow } })
        low[0] = all[0]
        yield draw('begin', 'In the top row the marble has passed only one field. Its number is the score.', {}, { now: upTo(cols).map((c) => [0, c]) }, { now: upTo(cols).map((c) => [0, c]) })
        for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
          const from = above(c, cols), a = from.reduce((p, q) => (all[r - 1][q] < all[r - 1][p] ? q : p))
          low[r] = low[r].map((x, i) => (i === c ? all[r][c] : x))
          yield draw('field', `${from.length === 1 ? `Above lies only ${all[r - 1][a]}` : `The lowest of ${from.map((x) => all[r - 1][x]).join(', ')} is ${all[r - 1][a]}`}. Add ${board[r][c]}: ${all[r][c]}.`, { r, c }, { now: [[r, c]] }, { pair: from.map((x) => [r - 1, x]), now: [[r, c]] }, [[[r - 1, a], [r, c]]])
        }
        const c = lowest(all.at(-1)), path = backwards(all, rows - 1, c)
        yield draw('end', `The marble may end anywhere, so take the lowest number of the last row: ${all[rows - 1][c]}. The arrows show its way.`, {}, { good: path }, { good: [[rows - 1, c]] }, arrows(path))
        return all[rows - 1][c]
      },
      code: {
        python: `
def lowest_score(board):
    cols = len(board[0])
    low = board[0]                                         #@ begin
    for row in board[1:]:
        low = [row[c] + min(low[max(0, c - 1):c + 2]) for c in range(cols)]   #@ field
    return min(low)                                        #@ end
`,
        js: `
function lowestScore(board) {
  const cols = board[0].length;
  let low = board[0];                                      //@ begin
  for (let r = 1; r < board.length; r++) {
    const now = new Array(cols);
    for (let c = 0; c < cols; c++) {
      let best = low[c];                                   //@ field
      if (c > 0) best = Math.min(best, low[c - 1]);        //@ field
      if (c < cols - 1) best = Math.min(best, low[c + 1]);   //@ field
      now[c] = board[r][c] + best;                         //@ field
    }
    low = now;
  }
  return Math.min(...low);                                 //@ end
}
`,
        java: `
import java.util.stream.IntStream;

class Solution {
  static int lowestScore(int[][] board) {
    int cols = board[0].length;
    int[] low = board[0];                                  //@ begin
    for (int r = 1; r < board.length; r++) {
      int[] now = new int[cols];
      for (int c = 0; c < cols; c++) {
        int best = low[c];                                 //@ field
        if (c > 0) best = Math.min(best, low[c - 1]);      //@ field
        if (c < cols - 1) best = Math.min(best, low[c + 1]);   //@ field
        now[c] = board[r][c] + best;                       //@ field
      }
      low = now;
    }
    return IntStream.of(low).min().getAsInt();             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lowestScore(const vector<vector<int>>& board) {
  int cols = board[0].size();
  vector<int> low = board[0];                              //@ begin
  for (size_t r = 1; r < board.size(); r++) {
    vector<int> now(cols);
    for (int c = 0; c < cols; c++) {
      int best = low[c];                                   //@ field
      if (c > 0) best = min(best, low[c - 1]);             //@ field
      if (c < cols - 1) best = min(best, low[c + 1]);      //@ field
      now[c] = board[r][c] + best;                         //@ field
    }
    low = now;
  }
  return *min_element(low.begin(), low.end());             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always falls onto the smallest number below',
      js: `
function lowestScore(board) {
  let best = Infinity;
  for (let start = 0; start < board[0].length; start++) {
    let c = start, sum = board[0][start];
    for (let r = 1; r < board.length; r++) {
      let to = c;
      for (const x of [c - 1, c + 1]) if (board[r][x] < board[r][to]) to = x;
      c = to;
      sum += board[r][c];
    }
    best = Math.min(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Adds the smallest number of each row',
      js: `
function lowestScore(board) {
  return board.reduce((sum, row) => sum + Math.min(...row), 0);
}
`,
    },
    {
      name: 'Takes the last field as the end',
      js: `
function lowestScore(board) {
  let low = board[0];
  for (const row of board.slice(1)) low = row.map((x, c) => x + Math.min(low[c], low[c - 1] ?? Infinity, low[c + 1] ?? Infinity));
  return low[low.length - 1];
}
`,
    },
    {
      name: 'Changes the row while it still reads it',
      js: `
function lowestScore(board) {
  const low = [...board[0]];
  for (const row of board.slice(1)) {
    for (let c = 0; c < row.length; c++) low[c] = row[c] + Math.min(low[c], low[c - 1] ?? Infinity, low[c + 1] ?? Infinity);
  }
  return Math.min(...low);
}
`,
    },
    {
      name: 'Looks only straight up and to the left',
      js: `
function lowestScore(board) {
  let low = board[0];
  for (const row of board.slice(1)) low = row.map((x, c) => x + Math.min(low[c], low[c - 1] ?? Infinity));
  return Math.min(...low);
}
`,
    },
    {
      name: 'Counts the outside of the board as 0',
      js: `
function lowestScore(board) {
  let low = board[0];
  for (const row of board.slice(1)) low = row.map((x, c) => x + Math.min(low[c], low[c - 1] || 0, low[c + 1] || 0));
  return Math.min(...low);
}
`,
    },
  ],
  mistakes: [
    { title: 'Falling onto the lowest number each time', text: 'The next number is only one part of the score. A higher one may open the way to several low ones, and after a few rows the marble is too far to the side to get there.', wrong: 'Always falls onto the smallest number below', shows: { board: [[5, 1, 5], [2, 9, 3], [9, 9, 1]] } },
    { title: 'Writing the new row over the old one', text: 'The field on the right needs the old number of its left neighbour. If there is only one list, that number is gone already. Keep two lists, or hold on to the old number in a variable.', wrong: 'Changes the row while it still reads it', shows: { board: [[0, 5], [5, 0]] } },
    { title: 'Neighbours outside the board', text: 'At the left and right edge one of the three fields above does not exist. It must count as infinitely high, not as 0. In Python a column of -1 is even allowed and means the last one, so the mistake makes no noise.', wrong: 'Counts the outside of the board as 0', shows: { board: [[7, 8], [1, 1]] } },
    { title: 'Reading the answer from the corner', text: 'In a grid with a fixed goal the answer stands in the last corner. Here every field of the last row is a goal, so compare all of them.', wrong: 'Takes the last field as the end', shows: { board: [[2, 3]] } },
  ],
  questions: [
    { q: 'Does it matter whether I begin at the top or at the bottom?', a: 'No. From below each field gets the lowest score for the rest of the way, from above the lowest score on arrival. Both tables have the same size, and the lowest number of the row at the far end is the same answer.' },
    { q: 'How do I get the way and not only the score?', a: 'Keep all rows. Begin at the lowest number of the last row and look at the fields above it: the lowest of them is where the marble came from. Go on like this to the top row.' },
    { q: 'What changes if the marble may not fall straight down?', a: 'Leave the field straight above out of the comparison. If it may go to any column but the same one, three looks are no longer enough. Then keep the lowest and the second lowest number of the row above.' },
    { q: 'Why not use a method for shortest ways in a network?', a: 'It would work, but it does more than needed. Every step leads exactly one row down, so the order in which the fields get their final numbers is known from the start. And with negative numbers the usual method with a heap can go wrong.' },
    { q: 'What if I want the highest score?', a: 'Take the largest of the three numbers above and the largest of the last row. Nothing else changes, not even for negative numbers.' },
  ],
  related: ['cheapest-way-down-a-triangle', 'cheapest-way-through-a-grid', 'two-walkers-collect-in-one-grid'],
}
