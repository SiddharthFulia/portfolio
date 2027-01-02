const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const rival = (mark) => (mark === 'X' ? 'O' : 'X')
const spot = (r, c) => `row ${r}, column ${c}`
// The lines through one field
const linesAt = (n, r, c) => [
  { name: `row ${r}`, cells: upTo(n).map((i) => [r, i]) }, { name: `column ${c}`, cells: upTo(n).map((i) => [i, c]) },
  ...(r === c ? [{ name: 'the falling diagonal', cells: upTo(n).map((i) => [i, i]) }] : []),
  ...(r + c === n - 1 ? [{ name: 'the rising diagonal', cells: upTo(n).map((i) => [i, n - 1 - i]) }] : []),
]
const filled = (board, mark, r, c) => linesAt(board.length, r, c).find((line) => line.cells.every(([i, j]) => (i === r && j === c) || board[i][j] === mark))
const fieldsOf = (board) => board.flatMap((_, r) => board.map((_, c) => [r, c]))
const count = (board, mark) => fieldsOf(board).filter(([r, c]) => board[r][c] === mark).length
const shown = (board, put) => board.map((row, r) => [...row].map((x, c) => (put && put[0] === r && put[1] === c ? put[2] : x === '.' ? '' : x)))
// A board without a full line: first the lines that are to be all but full, then marks by chance
function boardWith(r, n, player, lines, share) {
  for (;;) {
    const f = upTo(n).map(() => Array(n).fill('.')), keep = new Set()
    // New lines in every round: some do not go together, and then no marks would help
    for (const { mark, line, hole } of lines()) {
      const cells = line === 'falling' ? upTo(n).map((i) => [i, i]) : line === 'rising' ? upTo(n).map((i) => [i, n - 1 - i]) : upTo(n).map((i) => (line[0] === 'row' ? [line[1], i] : [i, line[1]]))
      cells.forEach(([i, j], k) => { if (k === hole) { keep.add(i * n + j); f[i][j] = '.' } else if (f[i][j] === '.' && !keep.has(i * n + j)) f[i][j] = mark })
    }
    const have = { X: count(f, 'X'), O: count(f, 'O') }, each = Math.max(have.X, have.O, Math.floor((n * n * share) / 2)), want = { [player]: each, [rival(player)]: each + r.int(0, 1) }
    for (const i of r.shuffle(upTo(n * n))) {
      const a = Math.floor(i / n), b = i % n, mark = want.X - have.X > want.O - have.O ? 'X' : 'O'
      if (f[a][b] !== '.' || keep.has(i) || have[mark] >= want[mark] || filled(f, mark, a, b)) continue
      f[a][b] = mark
      have[mark]++
    }
    const gap = have[rival(player)] - have[player]
    if ((gap === 0 || gap === 1) && have.X + have.O < n * n && !fieldsOf(f).some(([a, b]) => f[a][b] !== '.' && filled(f, f[a][b], a, b))) return { board: f.map((row) => row.join('')), player }
  }
}
const someLine = (r, n, mark) => ({ mark, line: r.pick([['row', r.int(0, n - 1)], ['column', r.int(0, n - 1)], 'falling', 'rising']), hole: r.int(0, n - 1) })
const BOARD = { type: 'grid', label: 'the board' }

export default {
  rank: 23006,
  title: 'Can you win with the next move',
  also: ['tic tac toe winning move', 'tic tac toe block the opponent', 'noughts and crosses next move', 'one move ahead'],
  level: 'easy',
  sections: ['matrices'],
  parts: { games: 'tic-tac-toe' },
  tags: ['matrix', 'game theory', 'simulation'],
  topics: [],
  about: 'A game of noughts and crosses is running. Find the field that wins at once, or else the one that stops the other player.',

  task: [
    'Two children have drawn a board of `n` rows and `n` columns into the sand and play noughts and crosses. Whoever first fills a whole row, a whole column or one of the two diagonals from corner to corner with their own mark wins. Each row of `board` is a text of X, O and dots, and a dot is a free field. Either mark may have begun. Nobody has won yet, and now it is the turn of `player`, who is X or O.',
    'If there are free fields with which `player` wins at once, return the first of them. If there are none, return the first free field with which the other one would win at once if it were their turn. If there is no such field either, return an empty list.',
    'A field is returned as `[row, column]`, both counted from 0. First means: in the topmost row, and within that row furthest to the left.',
  ],
  call: {
    name: 'nextMove',
    takes: {
      board: { type: 'string[]', label: 'Rows of the board', letters: 'XO.', lettersSay: 'only X, O and the dot', least: 3, upTo: 20, most: 5 },
      player: { type: 'char', label: 'Whose turn it is', letters: 'XO', lettersSay: 'X or O' },
    },
    gives: 'int[]',
    valid({ board, player }) {
      if (board.some((row) => row.length !== board.length)) return 'The board needs as many columns as rows.'
      const gap = count(board, rival(player)) - count(board, player)
      if (gap !== 0 && gap !== 1) return 'The players take turns. So the one to move has as many marks as the other one, or one fewer.'
      if (!board.some((row) => row.includes('.'))) return 'At least one field has to be free.'
      if (fieldsOf(board).some(([r, c]) => board[r][c] !== '.' && filled(board, board[r][c], r, c))) return 'Somebody has a full line already, so the game is over.'
    },
  },
  examples: [
    { in: { board: ['X.X', 'X..', 'OO.'], player: 'O' }, out: [2, 2], why: 'O fills row 2 and wins. That X threatens to win at row 0, column 1 does not matter any more.' },
    { in: { board: ['XO.X', 'OX.O', '....', 'O.XX'], player: 'O' }, out: [2, 2], why: 'O cannot win at once. X would fill the diagonal from the top left with row 2, column 2, so O has to take this field.' },
    { in: { board: ['XO.', '...', '..O'], player: 'X' }, out: [], why: 'Row 0 has two marks and a free field, but they are not the same marks. No line is one step from being full.' },
  ],
  limits: [
    { is: '3 to 20 rows, and as many columns', so: 'The largest board has 400 fields and 42 lines. So you may look along every line again for each field.' },
    { is: 'At least 1 field is free, and nobody has a full line', so: 'The game is still running. You do not have to look for a winner first.' },
  ],
  hints: [
    'Think of one free field and one mark. Which lines can become full when this mark is put there?',
    'Both questions are the same one, asked with another mark. Write a function for it, and call it for the right mark first.',
    'If you go through the fields row by row, and in each row from left to right, the first hit is the one the task wants.',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ board }) {
      const show = (say, tone = {}, put) => ({ say, board: { rows: shown(board, put), tone } })
      yield show('It is the turn of O. Four fields are free.')
      yield show('X has two marks in row 0. With the field between them X would win in the next move.', { pair: [[0, 0], [0, 2]], bad: [[0, 1]] })
      yield show('But O has two marks in row 2, and the field beside them is free.', { pair: [[2, 0], [2, 1]], now: [[2, 2]] })
      yield show('O takes it and wins. Return row 2 and column 2, so [2, 2].', { good: [[2, 0], [2, 1], [2, 2]] }, [2, 2, 'O'])
      yield show('If O blocked row 0 instead, the game would go on. So look for your own win first.', { gone: [[0, 1]] }, [0, 1, 'O'])
    },
  },
  hidden: [
    { name: 'Both could win', in: { board: ['OX.', '.X.', 'O..'], player: 'X' }, breaks: 'Stopping the other one first. Whoever can win at once does not need to block.', catches: ['Blocks before it looks for a win', 'Takes the first field that does either'] },
    { name: 'The win stands above the danger', in: { board: ['O.O', '...', 'X.X'], player: 'O' }, breaks: 'Asking about the danger first. It only goes unnoticed if nobody can win at once.', catches: ['Blocks before it looks for a win'] },
    { name: 'Two ways to win', in: { board: ['O..', 'OOX', 'X.X'], player: 'X' }, breaks: 'Going through all rows first and then through the columns. The field that is further up belongs to a column.', catches: ['Goes line by line instead of field by field'] },
    { name: 'Two dangers at once', in: { board: ['OO..', '.O.X', '..OX', 'X.XX'], player: 'O' }, breaks: 'Naming any of several fields. X could win at two places, and O can block only one: the one further up.', catches: ['Goes line by line instead of field by field'] },
    { name: 'The rising diagonal', in: { board: ['.X.O', '.XO.', '....', 'O..X'], player: 'O' }, breaks: 'Looking at rows and columns only, or only at the diagonal from the top left.', catches: ['Forgets the two diagonals'] },
    { name: 'One mark of the other in the line', in: { board: ['XXO', '...', '.O.'], player: 'X' }, breaks: 'Counting two marks of X and being content. The third field of this row is taken.', catches: ['Takes a field that is not free'] },
    { name: 'Two marks on a larger board', in: { board: ['X..X', '.O..', '..O.', '....'], player: 'X' }, breaks: 'Writing a fixed 2 into the code. With four columns three marks of one kind are needed.', catches: ['Thinks two marks are always enough'] },
    { name: 'The last free field', in: { board: ['OXO', 'OXX', 'XO.'], player: 'X' }, breaks: 'Returning the only free field because there is no other. It gives nobody a line, so the list stays empty.', catches: ['Does not ask whose marks they are'] },
    { name: 'Largest board, two ways to win', size: 20, make: (r, n) => boardWith(r, n, 'X', () => [{ mark: 'X', line: ['column', 0], hole: n - 1 }, { mark: 'X', line: ['column', 2], hole: 1 }, { mark: 'O', line: ['column', n - 1], hole: 0 }], 0.7), breaks: 'Mixing up the order: a win at the bottom of column 0, one further up in column 2, and a danger in row 0.', catches: ['Goes line by line instead of field by field', 'Blocks before it looks for a win', 'Takes the first field that does either'] },
    { name: 'Largest board, a danger on a diagonal', size: 20, make: (r, n) => boardWith(r, n, 'O', () => [{ mark: 'X', line: 'rising', hole: n - 3 }], 0.6), breaks: 'Overlooking the one field that stops X. All other lines are far from being full.', catches: ['Forgets the two diagonals', 'Never looks at the danger'] },
    { name: 'Largest board, nearly full', size: 20, make: (r, n) => boardWith(r, n, 'X', () => [], 0.96), breaks: 'Believing that a line with one free field must be good for somebody. Here the marks are mixed.', catches: ['Does not ask whose marks they are'] },
    { name: 'Largest board by chance', size: 20, make: 'random', breaks: 'Reading beyond the edge, or mixing up rows and columns. On the small boards that is hard to see.' },
  ],
  random(r, n = r.pick([3, 3, 4])) {
    const lines = () => (n > 3 ? upTo(r.int(n > 4 ? 1 : 0, 2)).map(() => someLine(r, n, r.pick(['X', 'O']))) : [])
    return boardWith(r, n, r.pick(['X', 'O']), lines, n > 4 ? 0.6 : r.pick([0.3, 0.5, 0.7]))
  },
  worst: (n) => ({ board: upTo(n).map(() => '.'.repeat(n)), player: 'X' }),

  approaches: [
    {
      id: 'try-each-field',
      name: 'Try every free field',
      time: 'O(n³)', space: 'O(1)',
      cost: 'For each of the n² fields and both marks it looks along at most four lines of n fields. On the largest board that is 64,000 looks at most.',
      idea: [
        'Write a small function: if this mark were put on this field, would a line be full? Only the row and the column of the field count, and a diagonal if the field lies on it.',
        'Go through all free fields with the mark of `player`, row by row. The first field that fills a line is the answer.',
        'If there is none, go through them once more with the mark of the other one. What would let them win is the field to take.',
      ],
      right: 'A new mark changes only the lines through its field, and nobody had a full line before. So a move wins exactly if one of these lines is full afterwards. The fields are tried in the order the task asks for, all own wins before all dangers, so the first hit is the right one.',
      use: 'When you have few fields, or rules that are hard to count. The same trial works for other shapes that win.',
      views: { board: BOARD },
      *steps({ board, player }) {
        const n = board.length, free = fieldsOf(board).filter(([r, c]) => board[r][c] === '.')
        yield { at: 'begin', say: `It is the turn of ${player}. Look for a field that wins for ${player}, and only then for one that wins for ${rival(player)}.`, vars: {}, board: { rows: shown(board), tone: {} } }
        for (const mark of [player, rival(player)]) for (const [r, c] of free) {
          const line = filled(board, mark, r, c), own = mark === player
          yield {
            at: line ? ['try', 'found'] : 'try', vars: { mark, r, c },
            say: line ? (own ? `${mark} at ${spot(r, c)} fills ${line.name} and wins. Return [${r}, ${c}].` : `${mark} would fill ${line.name} at ${spot(r, c)}. ${player} has to take this field: return [${r}, ${c}].`)
              : own ? `${mark} at ${spot(r, c)} does not fill a line.` : `Would ${mark} win at ${spot(r, c)}? No, no line gets full.`,
            board: { rows: shown(board, [r, c, mark]), tone: line ? { [own ? 'good' : 'bad']: line.cells, now: [] } : { now: [[r, c]] } },
          }
          if (line) return [r, c]
        }
        yield { at: 'none', say: `No field wins for ${player}, and none for ${rival(player)}. Return an empty list.`, vars: {}, board: { rows: shown(board), tone: {} } }
        return []
      },
      code: {
        python: `
def next_move(board, player):
    n = len(board)                                   #@ begin

    def fills(mark, r, c):
        def has(i, j):
            return (i, j) == (r, c) or board[i][j] == mark
        return (all(has(r, i) for i in range(n))
                or all(has(i, c) for i in range(n))
                or r == c and all(has(i, i) for i in range(n))
                or r + c == n - 1 and all(has(i, n - 1 - i) for i in range(n)))

    for mark in (player, "O" if player == "X" else "X"):
        for r in range(n):
            for c in range(n):
                if board[r][c] == "." and fills(mark, r, c):   #@ try
                    return [r, c]                    #@ found
    return []                                        #@ none
`,
        js: `
function nextMove(board, player) {
  const n = board.length;                            //@ begin
  function fills(mark, r, c) {
    const has = (i, j) => (i === r && j === c) || board[i][j] === mark;
    let row = true, column = true, falling = r === c, rising = r + c === n - 1;
    for (let i = 0; i < n; i++) {
      row = row && has(r, i);
      column = column && has(i, c);
      falling = falling && has(i, i);
      rising = rising && has(i, n - 1 - i);
    }
    return row || column || falling || rising;
  }
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] === '.' && fills(mark, r, c)) {   //@ try
          return [r, c];                             //@ found
        }
      }
    }
  }
  return [];                                         //@ none
}
`,
        java: `
class Solution {
  static boolean fills(String[] board, char mark, int r, int c) {
    int n = board.length;
    boolean row = true, column = true, falling = r == c, rising = r + c == n - 1;
    for (int i = 0; i < n; i++) {
      row = row && (i == c || board[r].charAt(i) == mark);
      column = column && (i == r || board[i].charAt(c) == mark);
      falling = falling && (i == r || board[i].charAt(i) == mark);
      rising = rising && (i == r || board[i].charAt(n - 1 - i) == mark);
    }
    return row || column || falling || rising;
  }

  static int[] nextMove(String[] board, char player) {
    int n = board.length;                            //@ begin
    for (char mark : new char[] {player, player == 'X' ? 'O' : 'X'}) {
      for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
          if (board[r].charAt(c) == '.' && fills(board, mark, r, c)) {   //@ try
            return new int[] {r, c};                 //@ found
          }
        }
      }
    }
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool fills(const vector<string>& board, char mark, int r, int c) {
  int n = board.size();
  bool row = true, column = true, falling = r == c, rising = r + c == n - 1;
  for (int i = 0; i < n; i++) {
    row = row && (i == c || board[r][i] == mark);
    column = column && (i == r || board[i][c] == mark);
    falling = falling && (i == r || board[i][i] == mark);
    rising = rising && (i == r || board[i][n - 1 - i] == mark);
  }
  return row || column || falling || rising;
}

vector<int> nextMove(const vector<string>& board, char player) {
  int n = board.size();                              //@ begin
  for (char mark : {player, player == 'X' ? 'O' : 'X'}) {
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (board[r][c] == '.' && fills(board, mark, r, c)) {   //@ try
          return {r, c};                             //@ found
        }
      }
    }
  }
  return {};                                         //@ none
}
`,
      },
    },
    {
      id: 'count-the-marks',
      name: 'Count the marks in each line once',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For both marks it goes over the board twice, once to count and once to look. That is four walks over n² fields.',
      idea: [
        'Count for one mark: how many of them stand in each row, in each column and on the two diagonals.',
        'A line becomes full with the next move if it holds n − 1 of these marks and its last field is free. So go through the free fields in the order of the task, and ask the counters of their lines.',
        'Do this for the mark of `player`. Only if nothing is found, do it again for the other mark.',
      ],
      right: 'If a free field lies in a line with n − 1 marks of one kind, all other fields of the line have this mark, because there are only n − 1 others. So the move fills the line. With fewer marks some other field is still free or belongs to the other one, and the line stays open.',
      use: 'When the game is played on a large board or for many moves. A new mark changes at most four counters, so they can be kept from move to move.',
      views: { board: BOARD, rows: { type: 'row', label: 'marks of this kind in each row' }, columns: { type: 'row', label: 'and in each column' } },
      *steps({ board, player }) {
        const n = board.length, all = fieldsOf(board)
        for (const mark of [player, rival(player)]) {
          const mine = all.filter(([r, c]) => board[r][c] === mark), many = (test) => mine.filter(test).length, own = mark === player
          const rows = upTo(n).map((i) => many(([r]) => r === i)), columns = upTo(n).map((i) => many(([, c]) => c === i)), falling = many(([r, c]) => r === c), rising = many(([r, c]) => r + c === n - 1)
          const draw = (at, say, tone, lit = {}, put, vars = {}) => ({ at, say, vars: { mark, falling, rising, ...vars }, board: { rows: shown(board, put), tone }, rows: { cells: rows, tone: lit.rows || {} }, columns: { cells: columns, tone: lit.columns || {} } })
          yield draw('count', `${own ? 'First' : 'Nothing found. Now'} count the marks of ${mark}: in each row, in each column, ${falling} on the falling diagonal and ${rising} on the rising one. We need ${n - 1} in one line.`, { kept: mine })
          for (const [r, c] of all.filter(([r, c]) => board[r][c] === '.')) {
            const line = filled(board, mark, r, c), lit = { rows: { now: [r] }, columns: { now: [c] } }
            if (line) {
              yield draw(['look', 'found'], `${spot(r, c).replace('r', 'R')} is free, and ${line.name} has ${n - 1} marks of ${mark}. ${own ? `${player} wins there` : `There ${mark} would win, so ${player} takes it`}: return [${r}, ${c}].`, { [own ? 'good' : 'bad']: line.cells }, lit, [r, c, mark], { r, c })
              return [r, c]
            }
            yield draw('look', `${spot(r, c).replace('r', 'R')} is free. Marks of ${mark}: ${rows[r]} in its row, ${columns[c]} in its column${r === c || r + c === n - 1 ? `, ${[r === c && falling, r + c === n - 1 && rising].filter((x) => x !== false).join(' and ')} on its diagonal${r === c && r + c === n - 1 ? 's' : ''}` : ''}. Not enough.`, { now: [[r, c]] }, lit, undefined, { r, c })
          }
        }
        yield { at: 'none', say: `Neither mark has a line with ${n - 1} of its kind and a free field. Return an empty list.`, vars: {}, board: { rows: shown(board), tone: {} }, rows: { cells: [] }, columns: { cells: [] } }
        return []
      },
      code: {
        python: `
def next_move(board, player):
    n = len(board)
    for mark in (player, "O" if player == "X" else "X"):
        rows, columns = [0] * n, [0] * n
        falling = rising = 0
        for r in range(n):
            for c in range(n):
                if board[r][c] == mark:              #@ count
                    rows[r] += 1                     #@ count
                    columns[c] += 1                  #@ count
                    falling += r == c                #@ count
                    rising += r + c == n - 1         #@ count
        for r in range(n):
            for c in range(n):
                if board[r][c] == "." and (          #@ look
                        rows[r] == n - 1 or columns[c] == n - 1
                        or r == c and falling == n - 1
                        or r + c == n - 1 and rising == n - 1):
                    return [r, c]                    #@ found
    return []                                        #@ none
`,
        js: `
function nextMove(board, player) {
  const n = board.length;
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    const rows = Array(n).fill(0), columns = Array(n).fill(0);
    let falling = 0, rising = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] !== mark) continue;          //@ count
        rows[r]++;                                   //@ count
        columns[c]++;                                //@ count
        if (r === c) falling++;                      //@ count
        if (r + c === n - 1) rising++;               //@ count
      }
    }
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] === '.' && (                 //@ look
          rows[r] === n - 1 || columns[c] === n - 1
          || (r === c && falling === n - 1)
          || (r + c === n - 1 && rising === n - 1))) {
          return [r, c];                             //@ found
        }
      }
    }
  }
  return [];                                         //@ none
}
`,
        java: `
class Solution {
  static int[] nextMove(String[] board, char player) {
    int n = board.length;
    for (char mark : new char[] {player, player == 'X' ? 'O' : 'X'}) {
      int[] rows = new int[n], columns = new int[n];
      int falling = 0, rising = 0;
      for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
          if (board[r].charAt(c) != mark) continue;  //@ count
          rows[r]++;                                 //@ count
          columns[c]++;                              //@ count
          if (r == c) falling++;                     //@ count
          if (r + c == n - 1) rising++;              //@ count
        }
      }
      for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
          if (board[r].charAt(c) == '.' && (         //@ look
              rows[r] == n - 1 || columns[c] == n - 1
              || (r == c && falling == n - 1)
              || (r + c == n - 1 && rising == n - 1))) {
            return new int[] {r, c};                 //@ found
          }
        }
      }
    }
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> nextMove(const vector<string>& board, char player) {
  int n = board.size();
  for (char mark : {player, player == 'X' ? 'O' : 'X'}) {
    vector<int> rows(n, 0), columns(n, 0);
    int falling = 0, rising = 0;
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (board[r][c] != mark) continue;           //@ count
        rows[r]++;                                   //@ count
        columns[c]++;                                //@ count
        if (r == c) falling++;                       //@ count
        if (r + c == n - 1) rising++;                //@ count
      }
    }
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        if (board[r][c] == '.' && (                  //@ look
            rows[r] == n - 1 || columns[c] == n - 1
            || (r == c && falling == n - 1)
            || (r + c == n - 1 && rising == n - 1))) {
          return {r, c};                             //@ found
        }
      }
    }
  }
  return {};                                         //@ none
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Blocks before it looks for a win',
      js: `
function nextMove(board, player) {
  const n = board.length, other = player === 'X' ? 'O' : 'X';
  const wins = (mark, r, c) => {
    const at = (k) => [[r, k], [k, c], ...(r === c ? [[k, k]] : []), ...(r + c === n - 1 ? [[k, n - 1 - k]] : [])];
    return at(0).some((_, line) => board.every((_, k) => {
      const [i, j] = at(k)[line];
      return (i === r && j === c) || board[i][j] === mark;
    }));
  };
  for (const mark of [other, player]) {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (board[r][c] === '.' && wins(mark, r, c)) return [r, c];
  }
  return [];
}
`,
    },
    {
      name: 'Takes the first field that does either',
      js: `
function nextMove(board, player) {
  const n = board.length, other = player === 'X' ? 'O' : 'X';
  const wins = (mark, r, c) => {
    const at = (k) => [[r, k], [k, c], ...(r === c ? [[k, k]] : []), ...(r + c === n - 1 ? [[k, n - 1 - k]] : [])];
    return at(0).some((_, line) => board.every((_, k) => {
      const [i, j] = at(k)[line];
      return (i === r && j === c) || board[i][j] === mark;
    }));
  };
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c] === '.' && (wins(player, r, c) || wins(other, r, c))) return [r, c];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Never looks at the danger',
      js: `
function nextMove(board, player) {
  const n = board.length, other = player === 'X' ? 'O' : 'X';
  const wins = (mark, r, c) => {
    const at = (k) => [[r, k], [k, c], ...(r === c ? [[k, k]] : []), ...(r + c === n - 1 ? [[k, n - 1 - k]] : [])];
    return at(0).some((_, line) => board.every((_, k) => {
      const [i, j] = at(k)[line];
      return (i === r && j === c) || board[i][j] === mark;
    }));
  };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (board[r][c] === '.' && wins(player, r, c)) return [r, c];
  return [];
}
`,
    },
    {
      name: 'Forgets the two diagonals',
      js: `
function nextMove(board, player) {
  const n = board.length;
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] !== '.') continue;
        const row = [...board[r]].filter((x) => x === mark).length, column = board.filter((line) => line[c] === mark).length;
        if (row === n - 1 || column === n - 1) return [r, c];
      }
    }
  }
  return [];
}
`,
    },
    {
      name: 'Goes line by line instead of field by field',
      js: `
function nextMove(board, player) {
  const n = board.length, lines = [];
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [i, k]));
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [k, i]));
  lines.push(board.map((_, k) => [k, k]), board.map((_, k) => [k, n - 1 - k]));
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    for (const line of lines) {
      const open = line.filter(([r, c]) => board[r][c] === '.');
      if (open.length === 1 && line.filter(([r, c]) => board[r][c] === mark).length === n - 1) return open[0];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Thinks two marks are always enough',
      js: `
function nextMove(board, player) {
  const n = board.length, lines = [];
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [i, k]));
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [k, i]));
  lines.push(board.map((_, k) => [k, k]), board.map((_, k) => [k, n - 1 - k]));
  const order = (a, b) => a[0] - b[0] || a[1] - b[1];
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    const hits = [];
    for (const line of lines) {
      const open = line.filter(([r, c]) => board[r][c] === '.');
      if (open.length && line.filter(([r, c]) => board[r][c] === mark).length === 2) hits.push(open[0]);
    }
    if (hits.length) return hits.sort(order)[0];
  }
  return [];
}
`,
    },
    {
      name: 'Does not ask whose marks they are',
      js: `
function nextMove(board, player) {
  const n = board.length, lines = [];
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [i, k]));
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [k, i]));
  lines.push(board.map((_, k) => [k, k]), board.map((_, k) => [k, n - 1 - k]));
  const order = (a, b) => a[0] - b[0] || a[1] - b[1];
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    const hits = [];
    for (const line of lines) {
      const open = line.filter(([r, c]) => board[r][c] === '.');
      if (open.length === 1 && line.some(([r, c]) => board[r][c] === mark)) hits.push(open[0]);
    }
    if (hits.length) return hits.sort(order)[0];
  }
  return [];
}
`,
    },
    {
      name: 'Takes a field that is not free',
      js: `
function nextMove(board, player) {
  const n = board.length, lines = [];
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [i, k]));
  for (let i = 0; i < n; i++) lines.push(board.map((_, k) => [k, i]));
  lines.push(board.map((_, k) => [k, k]), board.map((_, k) => [k, n - 1 - k]));
  const order = (a, b) => a[0] - b[0] || a[1] - b[1];
  for (const mark of [player, player === 'X' ? 'O' : 'X']) {
    const hits = [];
    for (const line of lines) {
      const rest = line.filter(([r, c]) => board[r][c] !== mark);
      if (rest.length === 1) hits.push(rest[0]);
    }
    if (hits.length) return hits.sort(order)[0];
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Blocking although you could win', text: 'A win ends the game, and then no danger matters any more. So look for an own win on the whole board first, and for a danger only when there is none.', wrong: 'Blocks before it looks for a win', shows: { board: ['O.O', '...', 'X.X'], player: 'O' } },
    { title: 'Looking at both in one walk', text: 'If each field is asked “does it win or does it block?”, a block in row 1 is returned before the win in row 2 is seen. The two questions need two walks, or you have to keep the block in mind.', wrong: 'Takes the first field that does either', shows: { board: ['OX.', '.X.', 'O..'], player: 'X' } },
    { title: 'Counting taken fields instead of marks', text: 'A line with one free field is only of use if all the others have the same mark. Count X and O separately.', wrong: 'Does not ask whose marks they are', shows: { board: ['XO.', '...', '..O'], player: 'X' } },
    { title: 'Writing 2 or 3 into the code', text: 'On a board of 3 × 3 two marks are enough, on a larger one they are not. Use n − 1 everywhere, then the size does not matter.', wrong: 'Thinks two marks are always enough', shows: { board: ['X..X', '.O..', '..O.', '....'], player: 'X' } },
  ],
  questions: [
    { q: 'Is the returned field always the best move?', a: 'A win at once is, there is nothing better. A block is forced, as the other one wins otherwise. But if the list is empty, the function knows nothing: a good player would look further ahead, for example for a move that makes two threats at the same time.' },
    { q: 'What if the other one threatens two lines?', a: 'If no field lies in both lines, you can only block one of them, and the other one wins in the next move. The function still returns the first field, as the task says. To avoid such positions you have to think two moves earlier.' },
    { q: 'How do I keep the counters during a game?', a: 'Keep a counter for each mark and each line. A new mark raises the counter of its row, of its column and of a diagonal it lies on. So each move costs at most four additions, and nobody has to count the board again.' },
    { q: 'What changes if five in a row are enough on a large board?', a: 'Then a line is no longer a whole row but any stretch of five fields. Look at each stretch of five through the free field: if the other four have the same mark, the move wins. There are at most 20 such stretches for a field.' },
  ],
  related: ['who-has-won-in-noughts-and-crosses', 'best-move-in-noughts-and-crosses', 'can-the-board-look-like-this', 'won-or-lost-for-any-allowed-moves'],
}
