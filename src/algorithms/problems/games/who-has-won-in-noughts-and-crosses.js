const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const emptyBoard = (n) => upTo(n).map(() => Array(n).fill(''))
const allFields = (n) => upTo(n * n).map((i) => [Math.floor(i / n), i % n])
const signed = (x) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0')
const spot = ([r, c]) => `row ${r}, column ${c}`
const big = (text) => text[0].toUpperCase() + text.slice(1)
// All lines of the board, or only those through one field
function linesOf(n, at) {
  const out = []
  for (const r of upTo(n)) if (!at || at[0] === r) out.push({ name: `row ${r}`, cells: upTo(n).map((c) => [r, c]) })
  for (const c of upTo(n)) if (!at || at[1] === c) out.push({ name: `column ${c}`, cells: upTo(n).map((r) => [r, c]) })
  if (!at || at[0] === at[1]) out.push({ name: 'the falling diagonal', cells: upTo(n).map((i) => [i, i]) })
  if (!at || at[0] + at[1] === n - 1) out.push({ name: 'the rising diagonal', cells: upTo(n).map((i) => [i, n - 1 - i]) })
  return out
}
const winning = (board, mark, at) => linesOf(board.length, at).find((line) => line.cells.every(([r, c]) => board[r][c] === mark))
// The line that looks most like a win and is none
function nearest(board, at) {
  const lines = linesOf(board.length, at).map((line) => ({ ...line, marks: line.cells.map(([r, c]) => board[r][c]).filter(Boolean) }))
  const line = lines.sort((a, b) => b.marks.length - a.marks.length)[0]
  const mixed = new Set(line.marks).size > 1
  return { ...line, why: mixed ? `${big(line.name)} holds ${spoken(line.marks)}, so it is mixed` : `${big(line.name)} has only ${line.marks.length} ${line.marks[0]}${line.marks.length > 1 ? 's' : ''} of ${board.length}` }
}
const outcome = (n, moves) => {
  const board = emptyBoard(n)
  for (const [turn, [r, c]] of moves.entries()) { board[r][c] = 'XO'[turn % 2]; if (winning(board, board[r][c], [r, c])) return board[r][c] }
  return moves.length === n * n ? 'draw' : 'open'
}
const result = (n, moves) => (moves.length === n * n ? `All ${n * n} fields are taken and no line is full of one mark. That is a draw.` : `No line is full of one mark, and ${n * n - moves.length} of the ${n * n} fields are free. The game is open.`)

export default {
  rank: 369,
  title: 'Who has won in noughts and crosses',
  known: ['tic-tac-toe'],
  also: ['find winner on a tic tac toe game', 'tic tac toe winner', 'design tic-tac-toe', 'valid tic tac toe'],
  level: 'easy',
  sections: ['matrices'],
  tags: ['simulation', 'matrix', 'counting'],
  topics: [],
  about: 'The moves of a game are given in order. Has somebody a full line, is it a draw, or can the game go on?',

  task: [
    'On a long train ride two friends play noughts and crosses and write down every move. The board has `n` rows and `n` columns, counted from 0. Each entry of `moves` is a field, such as `[2, 0]` for row 2 and column 0. X makes the first move, then O, and so on in turn.',
    'Whoever is first to fill a whole row, a whole column or one of the two long diagonals with their mark wins. The falling diagonal begins at the top left, the rising one at the bottom left. Sometimes the friends notice it late and play on. Moves after a win do not change it any more.',
    'Return `"X"` or `"O"` if somebody has won, `"draw"` if the board is full without a winner, and `"open"` if fields are still free.',
  ],
  call: {
    name: 'whoHasWon',
    takes: {
      n: { type: 'int', label: 'Side of the board', min: 1, max: 200, most: 4 },
      moves: { type: 'int[][]', label: 'Moves, each with row and column', min: 0, max: 199, least: 0, upTo: 40000, most: 16 },
    },
    gives: 'string',
    valid({ n, moves }) {
      if (moves.some((move) => move.length !== 2)) return 'Each move needs a row and a column, such as [0, 2].'
      if (moves.some(([r, c]) => r >= n || c >= n)) return `Rows and columns go from 0 to ${n - 1} here.`
      if (new Set(moves.map(([r, c]) => r * n + c)).size < moves.length) return 'A field can be taken only once.'
    },
  },
  examples: [
    { in: { n: 3, moves: [[0, 0], [1, 1], [2, 2], [0, 2], [2, 0], [1, 0], [2, 1]] }, out: 'X', why: 'With the last move X has all three fields of row 2.' },
    { in: { n: 3, moves: [[0, 0], [1, 1], [0, 1], [0, 2], [2, 2], [2, 0]] }, out: 'O', why: 'O gets three in a row with move 6, on the diagonal that rises to the right.' },
    { in: { n: 3, moves: [[0, 0], [1, 0], [0, 1], [1, 1], [2, 2], [1, 2], [0, 2]] }, out: 'O', why: 'O fills row 1 with move 6. That X fills row 0 afterwards does not count any more.' },
    { in: { n: 3, moves: [[1, 1], [0, 0], [0, 2], [2, 0], [1, 0], [1, 2], [0, 1], [2, 1], [2, 2]] }, out: 'draw', why: 'All nine fields are taken, and each line has both marks in it.' },
    { in: { n: 3, moves: [[1, 1], [0, 1]] }, out: 'open', why: 'Seven fields are free and nobody has a line.' },
  ],
  limits: [
    { is: 'Side of the board from 1 to 200', so: 'Such a board has 402 lines with 200 fields each. Looking at all of them after each move takes billions of steps.' },
    { is: '0 to 40,000 moves', so: 'So for each move only a few steps are left, no matter how large the board is.' },
  ],
  hints: [
    'Play the game again on an empty board. When do you have to look for a full line: at the end, or after each move?',
    'A new mark lies in one row, one column and at most two diagonals. Can any other line have become full by it?',
    'You need not even look at the fields. What would you have to remember for each line to know at once that it is full of one mark?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board' } },
    *steps({ n, moves }) {
      const after = (k) => { const b = emptyBoard(n); moves.slice(0, k).forEach(([r, c], turn) => { b[r][c] = 'XO'[turn % 2] }); return b }
      const draw = (say, k, tone = {}) => ({ say, board: { rows: after(k), top: upTo(n).map(String), left: upTo(n).map(String), tone } })
      yield draw('A board of 3 by 3 and a list of seven moves. The first move is [0, 0], so X goes to row 0, column 0.', 1, { now: [[0, 0]] })
      yield draw('X and O take turns. After six moves the board looks like this.', 6)
      yield draw('The rising diagonal has two O and an X. A line counts only if it is full of the same mark.', 6, { bad: [[0, 2], [1, 1], [2, 0]] })
      yield draw('Move 7: X takes the last field of row 2. Now three X stand in this row, so X has won.', 7, { good: [[2, 0], [2, 1], [2, 2]] })
      yield draw('Return "X" here. The other answers are "O", "draw" for a full board and "open" if the game can go on.', 7, { good: [[2, 0], [2, 1], [2, 2]] })
    },
  },
  cases: [
    { name: 'Nothing played yet', in: { n: 3, moves: [] } },
    { name: 'A single field', in: { n: 1, moves: [[0, 0]] } },
    { name: 'Won with the very last field', in: { n: 3, moves: [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2], [1, 0], [2, 1], [2, 0], [2, 2]] } },
    { name: 'Field 16 of 16 decides', in: { n: 4, moves: [[0, 0], [0, 2], [0, 1], [1, 1], [1, 0], [2, 0], [1, 2], [3, 2], [2, 1], [0, 3], [2, 2], [1, 3], [3, 0], [2, 3], [3, 1], [3, 3]] } },
    { name: 'Three in a row on a board of 4', in: { n: 4, moves: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]] } },
    { name: 'Both have a column, O was first', in: { n: 3, moves: [[0, 0], [0, 2], [1, 0], [1, 2], [0, 1], [2, 2], [2, 0]] } },
    { name: 'Both have a row, X was first', in: { n: 3, moves: [[2, 0], [0, 0], [2, 1], [0, 1], [2, 2], [0, 2]] } },
    { name: 'O closes a column late', in: { n: 3, moves: [[0, 0], [0, 1], [2, 0], [1, 1], [1, 2], [1, 0], [2, 2], [2, 1], [0, 2]] } },
    { name: 'Two moves on a board of 2', in: { n: 2, moves: [[0, 0], [1, 1]] } },
  ],
  large: [40000],
  random(r, size) {
    const n = size ? Math.floor(Math.sqrt(size)) : r.pick([2, 3, 3, 3, 3, 4]), fields = r.shuffle(allFields(n))
    if (!size) return { n, moves: fields.slice(0, r.int(Math.min(3, n), n * n)) }
    if (r.chance(0.5)) return { n, moves: fields }
    // X gets a whole line, and its last field comes late in the game
    const line = new Set(linesOf(n)[r.int(0, 2 * n + 1)].cells.map(([y, x]) => y * n + x)), own = fields.filter(([y, x]) => line.has(y * n + x)), rest = fields.filter(([y, x]) => !line.has(y * n + x))
    const half = Math.ceil(fields.length / 2) - own.length, xs = [...r.shuffle([...own.slice(1), ...rest.slice(0, half)]), own[0]], os = rest.slice(half)
    return { n, moves: fields.map((_, i) => (i % 2 ? os[(i - 1) / 2] : xs[i / 2])).filter(Boolean) }
  },
  worst: (n) => { const side = Math.max(1, Math.floor(Math.sqrt(n))); return { n: side, moves: allFields(side).map(([r, c]) => [r, (c + 2 * r + (r % 2)) % side]) } },

  approaches: [
    {
      id: 'all-lines-every-time',
      name: 'Look at all lines after each move',
      time: 'O(k · n²)', space: 'O(n²)',
      cost: 'k is the number of moves. After each one all 2n + 2 lines with n fields each are read. For a small board that is nothing: 8 lines with 3 fields.',
      idea: [
        'Play the moves on an empty board, X and O in turn.',
        'After each move go through all rows, all columns and the two diagonals. If one of them is full of the mark that was just set, this player has won, and the rest of the list does not matter.',
        'If the list ends without a winner, count: as many moves as fields is a draw, fewer means that the game is open.',
      ],
      right: 'Every line is looked at after every move, so a full one is noticed right after the move that fills it. Thus the first one is found, and not a later one of the other player.',
      use: 'For the usual board of 3 by 3 it is good enough and hard to get wrong.',
      growth: false,
      views: { board: { type: 'grid', label: 'the board' } },
      *steps({ n, moves }) {
        const board = emptyBoard(n)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, board: { rows: board.map((row) => [...row]), top: upTo(n).map(String), left: upTo(n).map(String), tone } })
        yield draw('begin', `${2 * n + 2} lines count: ${n} rows, ${n} columns and two diagonals, one falling and one rising. We play the list and look for a line full of one mark.`, {})
        for (const [turn, [r, c]] of moves.entries()) {
          const mark = 'XO'[turn % 2], vars = { turn, mark }
          board[r][c] = mark
          const line = winning(board, mark)
          if (line) {
            yield draw(['place', 'lines', 'won'], `Move ${turn + 1}: ${mark} takes ${spot([r, c])}. Now ${line.name} is full of ${mark}. So ${mark} has won${turn < moves.length - 1 ? ', and the later moves do not count' : ''}.`, vars, { good: line.cells })
            return mark
          }
          const near = nearest(board)
          yield draw(['place', 'lines'], `Move ${turn + 1}: ${mark} takes ${spot([r, c])}. Go through all ${2 * n + 2} lines: none is full of ${mark}. ${near.why}.`, vars, { bad: near.cells.filter((x) => x.join() !== `${r},${c}`), now: [[r, c]] })
        }
        yield draw('end', result(n, moves), {})
        return outcome(n, moves)
      },
      code: {
        python: `
def who_has_won(n, moves):
    board = [[""] * n for _ in range(n)]               #@ begin
    for turn, (r, c) in enumerate(moves):
        mark = "XO"[turn % 2]
        board[r][c] = mark                             #@ place
        lines = [board[i] for i in range(n)]
        lines += [[board[i][j] for i in range(n)] for j in range(n)]
        lines.append([board[i][i] for i in range(n)])
        lines.append([board[i][n - 1 - i] for i in range(n)])
        if any(all(x == mark for x in line) for line in lines):   #@ lines
            return mark                                #@ won
    return "draw" if len(moves) == n * n else "open"   #@ end
`,
        js: `
function whoHasWon(n, moves) {
  const board = Array.from({ length: n }, () => Array(n).fill(''));   //@ begin

  function hasLine(mark) {
    let falling = true, rising = true;
    for (let i = 0; i < n; i++) {
      let row = true, column = true;
      for (let j = 0; j < n; j++) {
        if (board[i][j] !== mark) row = false;
        if (board[j][i] !== mark) column = false;
      }
      if (row || column) return true;
      if (board[i][i] !== mark) falling = false;
      if (board[i][n - 1 - i] !== mark) rising = false;
    }
    return falling || rising;
  }

  for (let turn = 0; turn < moves.length; turn++) {
    const [r, c] = moves[turn], mark = 'XO'[turn % 2];
    board[r][c] = mark;                                //@ place
    if (hasLine(mark)) {                               //@ lines
      return mark;                                     //@ won
    }
  }
  return moves.length === n * n ? 'draw' : 'open';     //@ end
}
`,
        java: `
class Solution {
  static String whoHasWon(int n, int[][] moves) {
    char[][] board = new char[n][n];                   //@ begin
    for (int turn = 0; turn < moves.length; turn++) {
      char mark = turn % 2 == 0 ? 'X' : 'O';
      board[moves[turn][0]][moves[turn][1]] = mark;    //@ place
      if (hasLine(board, n, mark)) {                   //@ lines
        return String.valueOf(mark);                   //@ won
      }
    }
    return moves.length == n * n ? "draw" : "open";    //@ end
  }

  static boolean hasLine(char[][] board, int n, char mark) {
    boolean falling = true, rising = true;
    for (int i = 0; i < n; i++) {
      boolean row = true, column = true;
      for (int j = 0; j < n; j++) {
        if (board[i][j] != mark) row = false;
        if (board[j][i] != mark) column = false;
      }
      if (row || column) return true;
      if (board[i][i] != mark) falling = false;
      if (board[i][n - 1 - i] != mark) rising = false;
    }
    return falling || rising;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool hasLine(const vector<string>& board, int n, char mark) {
  bool falling = true, rising = true;
  for (int i = 0; i < n; i++) {
    bool row = true, column = true;
    for (int j = 0; j < n; j++) {
      if (board[i][j] != mark) row = false;
      if (board[j][i] != mark) column = false;
    }
    if (row || column) return true;
    if (board[i][i] != mark) falling = false;
    if (board[i][n - 1 - i] != mark) rising = false;
  }
  return falling || rising;
}

string whoHasWon(int n, const vector<vector<int>>& moves) {
  vector<string> board(n, string(n, ' '));             //@ begin
  for (size_t turn = 0; turn < moves.size(); turn++) {
    char mark = turn % 2 == 0 ? 'X' : 'O';
    board[moves[turn][0]][moves[turn][1]] = mark;      //@ place
    if (hasLine(board, n, mark)) {                     //@ lines
      return string(1, mark);                          //@ won
    }
  }
  return (int)moves.size() == n * n ? "draw" : "open"; //@ end
}
`,
      },
    },
    {
      id: 'lines-through-the-move',
      name: 'Look only at the lines through the new mark',
      time: 'O(k · n)', space: 'O(n²)',
      cost: 'For each move one row, one column and at most two diagonals, so up to 4n fields. On a board of 200 that is 800 and not 80,000.',
      idea: [
        'A move changes one field. A line without this field is the same as before, and before the move it was checked already.',
        'So look only at the row and the column of the new mark. The field lies on the falling diagonal if row and column are equal, and on the rising one if they add up to n − 1.',
      ],
      right: 'A line that is full now but was not full before the move must contain the field that has just been set. All lines with this field are checked, so no new win is missed. And if one had been there earlier, the game would have ended then.',
      use: 'Whenever a board has to be kept anyway, for example to draw it. Four lines per move are quick on any board people play on.',
      growth: false,
      views: { board: { type: 'grid', label: 'the board, violet: lines through the move' } },
      *steps({ n, moves }) {
        const board = emptyBoard(n)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, board: { rows: board.map((row) => [...row]), top: upTo(n).map(String), left: upTo(n).map(String), tone } })
        yield draw('begin', `The board is empty. After each move we look for a line full of one mark, but only among the lines through the field that was just set.`, {})
        for (const [turn, [r, c]] of moves.entries()) {
          const mark = 'XO'[turn % 2], vars = { turn, mark }, through = linesOf(n, [r, c])
          board[r][c] = mark
          const line = winning(board, mark, [r, c]), looks = ['lines', 'column', ...(r === c ? ['falling'] : []), ...(r + c === n - 1 ? ['rising'] : [])]
          if (line) {
            yield draw(['place', ...looks.slice(0, through.findIndex((x) => x.name === line.name) + 1), 'won'], `Move ${turn + 1}: ${mark} at ${spot([r, c])}. ${big(line.name)} goes through this field and is full of ${mark} now. So ${mark} has won.`, vars, { good: line.cells })
            return mark
          }
          const slanted = through.length - 2, near = nearest(board, [r, c])
          yield draw(['place', ...looks], `Move ${turn + 1}: ${mark} at ${spot([r, c])}. Check its row${slanted ? `, its column and ${slanted > 1 ? 'both diagonals' : 'one diagonal'}` : ' and its column'}. ${near.why}. The other ${2 * n + 2 - through.length} lines have not changed.`, vars, { kept: through.flatMap((x) => x.cells).filter((x) => x.join() !== `${r},${c}`), now: [[r, c]] })
        }
        yield draw('end', result(n, moves), {})
        return outcome(n, moves)
      },
      code: {
        python: `
def who_has_won(n, moves):
    board = [[""] * n for _ in range(n)]               #@ begin
    for turn, (r, c) in enumerate(moves):
        mark = "XO"[turn % 2]
        board[r][c] = mark                             #@ place
        if (all(board[r][i] == mark for i in range(n)) or   #@ lines
                all(board[i][c] == mark for i in range(n)) or #@ column
                r == c and all(board[i][i] == mark for i in range(n)) or #@ falling
                r + c == n - 1 and all(board[i][n - 1 - i] == mark for i in range(n))): #@ rising
            return mark                                #@ won
    return "draw" if len(moves) == n * n else "open"   #@ end
`,
        js: `
function whoHasWon(n, moves) {
  const board = Array.from({ length: n }, () => Array(n).fill(''));   //@ begin
  for (let turn = 0; turn < moves.length; turn++) {
    const [r, c] = moves[turn], mark = 'XO'[turn % 2];
    board[r][c] = mark;                                //@ place
    let row = true, column = true, falling = r === c, rising = r + c === n - 1;
    for (let i = 0; i < n; i++) {                      //@ lines
      if (board[r][i] !== mark) row = false; //@ lines
      if (board[i][c] !== mark) column = false; //@ column
      if (board[i][i] !== mark) falling = false; //@ falling
      if (board[i][n - 1 - i] !== mark) rising = false; //@ rising
    }
    if (row || column || falling || rising) return mark;   //@ won
  }
  return moves.length === n * n ? 'draw' : 'open';     //@ end
}
`,
        java: `
class Solution {
  static String whoHasWon(int n, int[][] moves) {
    char[][] board = new char[n][n];                   //@ begin
    for (int turn = 0; turn < moves.length; turn++) {
      int r = moves[turn][0], c = moves[turn][1];
      char mark = turn % 2 == 0 ? 'X' : 'O';
      board[r][c] = mark;                              //@ place
      boolean row = true, column = true, falling = r == c, rising = r + c == n - 1;
      for (int i = 0; i < n; i++) {                    //@ lines
        if (board[r][i] != mark) row = false; //@ lines
        if (board[i][c] != mark) column = false; //@ column
        if (board[i][i] != mark) falling = false; //@ falling
        if (board[i][n - 1 - i] != mark) rising = false; //@ rising
      }
      if (row || column || falling || rising) return String.valueOf(mark);   //@ won
    }
    return moves.length == n * n ? "draw" : "open";    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string whoHasWon(int n, const vector<vector<int>>& moves) {
  vector<string> board(n, string(n, ' '));             //@ begin
  for (size_t turn = 0; turn < moves.size(); turn++) {
    int r = moves[turn][0], c = moves[turn][1];
    char mark = turn % 2 == 0 ? 'X' : 'O';
    board[r][c] = mark;                                //@ place
    bool row = true, column = true, falling = r == c, rising = r + c == n - 1;
    for (int i = 0; i < n; i++) {                      //@ lines
      if (board[r][i] != mark) row = false; //@ lines
      if (board[i][c] != mark) column = false; //@ column
      if (board[i][i] != mark) falling = false; //@ falling
      if (board[i][n - 1 - i] != mark) rising = false; //@ rising
    }
    if (row || column || falling || rising) return string(1, mark);   //@ won
  }
  return (int)moves.size() == n * n ? "draw" : "open"; //@ end
}
`,
      },
    },
    {
      id: 'a-sum-for-each-line',
      name: 'Keep a sum for each line',
      time: 'O(k)', space: 'O(n)',
      cost: 'Each move changes at most four numbers. There are 2n + 2 of them, one for each line, and the board itself is not needed.',
      idea: [
        'Let X count as +1 and O as −1, and keep the sum of each line. A line full of X has the sum n, and one full of O has −n. Every other line lies in between, because an empty field adds nothing and the other mark pulls the wrong way.',
        'So a move adds +1 or −1 to its row, its column and maybe to the diagonals. If one of these sums is n or −n now, the player of this move has won.',
      ],
      right: 'A line has n fields, and each adds +1, −1 or 0. The sum n is reached only if all n fields add +1, so only if all are X, and the same holds for −n and O. A sum changes only when one of its fields is set, so it is enough to look at the sums that were just changed.',
      use: 'For large boards and long games, and when the moves come in one by one and each needs an answer at once.',
      growth: false,
      views: { board: { type: 'grid', label: 'the board, at the edge the sums' } },
      *steps({ n, moves }) {
        const board = emptyBoard(n), rows = Array(n).fill(0), columns = Array(n).fill(0)
        let falling = 0, rising = 0
        const draw = (at, say, tone = {}) => ({
          at, say, vars: { falling: signed(falling), rising: signed(rising) },
          board: { rows: [...board.map((row, r) => [...row, signed(rows[r])]), [...columns.map(signed), '']], top: [...upTo(n).map(String), 'sum'], left: [...upTo(n).map(String), 'sum'], tone },
        })
        yield draw('begin', `X counts +1, O counts −1, and each line gets a sum. Only a line full of X can reach ${n}, only one full of O can reach −${n}. falling and rising are the diagonals.`, { now: [...upTo(n).map((r) => [r, n]), ...upTo(n).map((c) => [n, c])] })
        for (const [turn, [r, c]] of moves.entries()) {
          const mark = 'XO'[turn % 2], step = turn % 2 ? -1 : 1
          board[r][c] = mark
          rows[r] += step
          columns[c] += step
          if (r === c) falling += step
          if (r + c === n - 1) rising += step
          const sums = [[`row ${r}`, rows[r]], [`column ${c}`, columns[c]], ...(r === c ? [['falling', falling]] : []), ...(r + c === n - 1 ? [['rising', rising]] : [])]
          const sets = ['add', ...(r === c ? ['falling'] : []), ...(r + c === n - 1 ? ['rising'] : []), 'full']
          const full = sums.find(([, sum]) => sum === step * n), line = full && winning(board, mark, [r, c])
          if (full) {
            yield draw([...sets, 'won'], `Move ${turn + 1}: ${mark} at ${spot([r, c])}. The sum of ${full[0] === 'falling' || full[0] === 'rising' ? line.name : full[0]} is ${signed(full[1])} now. Only ${n} times ${mark} can give that, so ${mark} has won.`, { good: line.cells, now: [[r, n], [n, c]] })
            return mark
          }
          yield draw(sets, `Move ${turn + 1}: ${mark} at ${spot([r, c])} adds ${signed(step)}. Now ${spoken(sums.map(([name, sum]) => `${name} is ${signed(sum)}`))}. ${n === 1 ? '' : `None is ${signed(step * n)}.`}`.trim(), { now: [[r, c]], pair: [[r, n], [n, c]] })
        }
        yield draw('end', moves.length === n * n ? `The list is over, no sum has reached ${n} or −${n}, and all ${n * n} fields are taken. That is a draw.` : `The list is over and no sum has reached ${n} or −${n}. ${moves.length} of ${n * n} fields are taken, so the game is open.`)
        return outcome(n, moves)
      },
      code: {
        python: `
def who_has_won(n, moves):
    rows, columns = [0] * n, [0] * n                   #@ begin
    falling = rising = 0
    for turn, (r, c) in enumerate(moves):
        step = 1 if turn % 2 == 0 else -1
        rows[r] += step                                #@ add
        columns[c] += step                             #@ add
        if r == c:
            falling += step #@ falling
        if r + c == n - 1:
            rising += step #@ rising
        if step * n in (rows[r], columns[c], falling, rising): #@ full
            return "X" if step == 1 else "O"           #@ won
    return "draw" if len(moves) == n * n else "open"   #@ end
`,
        js: `
function whoHasWon(n, moves) {
  const rows = Array(n).fill(0), columns = Array(n).fill(0);   //@ begin
  let falling = 0, rising = 0;
  for (let turn = 0; turn < moves.length; turn++) {
    const [r, c] = moves[turn], step = turn % 2 === 0 ? 1 : -1;
    rows[r] += step;                                   //@ add
    columns[c] += step;                                //@ add
    if (r === c) falling += step; //@ falling
    if (r + c === n - 1) rising += step; //@ rising
    const full = step * n;
    if (rows[r] === full || columns[c] === full || falling === full || rising === full) { //@ full
      return step === 1 ? 'X' : 'O';                   //@ won
    }
  }
  return moves.length === n * n ? 'draw' : 'open';     //@ end
}
`,
        java: `
class Solution {
  static String whoHasWon(int n, int[][] moves) {
    int[] rows = new int[n], columns = new int[n];     //@ begin
    int falling = 0, rising = 0;
    for (int turn = 0; turn < moves.length; turn++) {
      int r = moves[turn][0], c = moves[turn][1], step = turn % 2 == 0 ? 1 : -1;
      rows[r] += step;                                 //@ add
      columns[c] += step;                              //@ add
      if (r == c) falling += step; //@ falling
      if (r + c == n - 1) rising += step; //@ rising
      int full = step * n;
      if (rows[r] == full || columns[c] == full || falling == full || rising == full) { //@ full
        return step == 1 ? "X" : "O";                  //@ won
      }
    }
    return moves.length == n * n ? "draw" : "open";    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string whoHasWon(int n, const vector<vector<int>>& moves) {
  vector<int> rows(n, 0), columns(n, 0);               //@ begin
  int falling = 0, rising = 0;
  for (size_t turn = 0; turn < moves.size(); turn++) {
    int r = moves[turn][0], c = moves[turn][1], step = turn % 2 == 0 ? 1 : -1;
    rows[r] += step;                                   //@ add
    columns[c] += step;                                //@ add
    if (r == c) falling += step; //@ falling
    if (r + c == n - 1) rising += step; //@ rising
    int full = step * n;
    if (rows[r] == full || columns[c] == full || falling == full || rising == full) { //@ full
      return step == 1 ? "X" : "O";                    //@ won
    }
  }
  return (int)moves.size() == n * n ? "draw" : "open"; //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at the board after the last move',
      js: `
function whoHasWon(n, moves) {
  const rows = Array(n).fill(0), columns = Array(n).fill(0);
  let a = 0, b = 0;
  moves.forEach(([r, c], turn) => {
    const s = turn % 2 ? -1 : 1;
    rows[r] += s; columns[c] += s;
    if (r === c) a += s;
    if (r + c === n - 1) b += s;
  });
  const sums = [...rows, ...columns, a, b];
  if (sums.includes(n)) return 'X';
  if (sums.includes(-n)) return 'O';
  return moves.length === n * n ? 'draw' : 'open';
}
`,
    },
    {
      name: 'Forgets the two diagonals',
      js: `
function whoHasWon(n, moves) {
  const rows = Array(n).fill(0), columns = Array(n).fill(0);
  for (let turn = 0; turn < moves.length; turn++) {
    const [r, c] = moves[turn], s = turn % 2 ? -1 : 1;
    rows[r] += s; columns[c] += s;
    if (rows[r] === s * n || columns[c] === s * n) return s === 1 ? 'X' : 'O';
  }
  return moves.length === n * n ? 'draw' : 'open';
}
`,
    },
    {
      name: 'Calls a full board a draw before looking for a line',
      js: `
function whoHasWon(n, moves) {
  if (moves.length === n * n) return 'draw';
  const rows = Array(n).fill(0), columns = Array(n).fill(0);
  let a = 0, b = 0;
  for (let turn = 0; turn < moves.length; turn++) {
    const [r, c] = moves[turn], s = turn % 2 ? -1 : 1;
    rows[r] += s; columns[c] += s;
    if (r === c) a += s;
    if (r + c === n - 1) b += s;
    if ([rows[r], columns[c], a, b].includes(s * n)) return s === 1 ? 'X' : 'O';
  }
  return 'open';
}
`,
    },
    {
      name: 'Says draw whenever nobody has won',
      js: `
function whoHasWon(n, moves) {
  const rows = Array(n).fill(0), columns = Array(n).fill(0);
  let a = 0, b = 0;
  for (let turn = 0; turn < moves.length; turn++) {
    const [r, c] = moves[turn], s = turn % 2 ? -1 : 1;
    rows[r] += s; columns[c] += s;
    if (r === c) a += s;
    if (r + c === n - 1) b += s;
    if ([rows[r], columns[c], a, b].includes(s * n)) return s === 1 ? 'X' : 'O';
  }
  return 'draw';
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the line only at the end', text: 'Two players can both have a full line if they play on after a win. The finished board does not tell who was first, so check after each move.', wrong: 'Looks only at the board after the last move', shows: { n: 3, moves: [[0, 0], [1, 0], [0, 1], [1, 1], [2, 2], [1, 2], [0, 2]] } },
    { title: 'Forgetting a diagonal', text: 'There are two of them. A field lies on the first one if its row and column are equal, and on the second one if they add up to n − 1. The middle of a board with odd n lies on both.', wrong: 'Forgets the two diagonals', shows: { n: 2, moves: [[0, 0], [0, 1], [1, 1]] } },
    { title: 'Testing for a draw first', text: 'The last free field can also decide the game. So first look for a line, and speak of a draw only if there is none.', wrong: 'Calls a full board a draw before looking for a line', shows: { n: 1, moves: [[0, 0]] } },
    { title: 'Mixing up draw and open', text: 'Without a winner the game is a draw only if no field is free. Compare the number of moves with n · n.', wrong: 'Says draw whenever nobody has won', shows: { n: 3, moves: [[1, 1], [0, 1]] } },
  ],
  questions: [
    { q: 'Do I need the board at all?', a: 'Not to find the winner: the sums of the lines are enough. You need it if you want to draw the game or check that nobody takes a field twice.' },
    { q: 'Could I count X and O separately?', a: 'Yes, with two numbers for each line. A line is won when one of them is n. With +1 and −1 one number does the same, because a mixed line can never reach n or −n.' },
    { q: 'What if fewer marks than the side of the board win?', a: 'As in a game with five in a row on a large board. Then sums of whole lines do not help. Start at the new mark and count equal marks in both directions, for each of the four directions.' },
    { q: 'Can a draw be seen earlier?', a: 'Yes. If each line contains both marks, nobody can win any more, although fields are free. For this you need the separate counts for X and O.' },
    { q: 'How many different games are there on a board of 3 by 3?', a: 'If a game ends at the first full line, 255,168. X wins 131,184 of them, O wins 77,904, and 46,080 end in a draw. With perfect play it is always a draw.' },
  ],
  related: ['fill-a-number-puzzle'],
}
