const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
const linesOf = (board, mark) => LINES.filter((line) => line.every((i) => board[i] === mark))
const many = (board, mark) => [...board].filter((x) => x === mark).length
const put = (board, i, mark) => board.slice(0, i) + mark + board.slice(i + 1)
const cell = (i) => [Math.floor(i / 3), i % 3]
// All boards that can occur, in groups by the number of moves. Worked out once and kept
let kept
const levels = () => {
  if (kept) return kept
  kept = [['.........']]
  for (let turn = 0; turn < 9; turn++) {
    const next = new Set()
    for (const board of kept[turn]) if (!linesOf(board, 'XO'[1 - (turn % 2)]).length) for (const i of upTo(9)) if (board[i] === '.') next.add(put(board, i, 'XO'[turn % 2]))
    kept.push([...next])
  }
  return kept
}
const numbered = (k) => k.toString(3).padStart(9, '0').replace(/./g, (d) => '.XO'[d])
// A board from a real game with some marks, from a game that goes on after a win, or with one field changed
const played = (r) => r.pick(levels()[r.int(3, 9)])
const drawn = (r) => { const k = r.int(3, 9); let board = '.........'; r.shuffle(upTo(9)).slice(0, k).forEach((i, turn) => { board = put(board, i, 'XO'[turn % 2]) }); return board }
const changed = (r) => { const board = played(r), i = r.int(0, 8); return put(board, i, r.pick(['X', 'O', '.'])) }
const show = (board, tone = {}) => ({ rows: upTo(3).map((r) => upTo(3).map((c) => (board[3 * r + c] === '.' ? '' : board[3 * r + c]))), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map(cell)])) })
const BOARD = { type: 'grid', label: 'the board on the card' }
const FOUND = { type: 'row', label: 'cards that can be from a real game', index: false }

export default {
  rank: 23018,
  title: 'Can the board look like this',
  also: ['valid tic tac toe state', 'reachable tic tac toe positions', 'is this noughts and crosses board possible', 'check a game position'],
  level: 'medium',
  sections: ['matrices'],
  parts: { games: 'tic-tac-toe' },
  tags: ['matrix', 'counting', 'simulation', 'breadth-first search'],
  topics: [],
  about: 'Cards show boards of noughts and crosses. Find those that can occur in a game in which crosses begin and play stops with a win.',

  task: [
    'At a flea market somebody buys a box of cards. Each card shows a board of noughts and crosses with 3 rows and 3 columns. Some were copied from real games, others were only filled in for fun. Which ones can be real?',
    'In a real game X makes the first move, and then O and X take turns. The game ends at once when somebody has a full row, a full column or one of the two diagonals, or when no field is free. A card may show a game at any moment: before the first move, in the middle or at the end. Nobody has to play well.',
    'Each board is a text of nine letters, X, O and a dot for a free field: first the top row, then the middle one, then the bottom one. Return the places of all cards in `boards` that can show a real game, the smallest first. Places are counted from 0.',
  ],
  call: {
    name: 'realBoards',
    takes: { boards: { type: 'string[]', label: 'Boards of nine letters', letters: 'XO.', lettersSay: 'only X, O and the dot', least: 1, upTo: 20000, most: 6 } },
    gives: 'int[]',
    valid: ({ boards }) => (boards.some((board) => board.length !== 9) ? 'Every board needs nine letters, three for each row.' : undefined),
  },
  examples: [
    { in: { boards: ['XO..X....', 'X.OX.OX.O', 'O.X.OXX.O', 'XOXOXOXOX', '..O.X..O.'] }, out: [0, 2, 3], why: 'On card 1 both have a full column, but the game was over after the first one. On card 3 the last X in the middle filled both diagonals at once. On card 4 O has made more moves than X, who begins.' },
    { in: { boards: ['X.OXOOX..', 'X.OXO.X..'] }, out: [1], why: 'Both boards have a column of X. On card 0 O has moved as often as X, so O made a move after the game was won. On card 1 X moved last.' },
    { in: { boards: ['.........', '.X.......', 'XX.......'] }, out: [0, 1], why: 'The empty board is the beginning of every game. Two moves of X in a row are not possible.' },
  ],
  limits: [
    { is: '1 to 20,000 cards', so: 'The same board may be on several cards. Each of them is a place of its own.' },
    { is: '9 fields on each board, with X, O or a dot', met: ({ boards }) => boards.every((board) => board.length === 9), so: 'That gives 19,683 ways to fill a board. Fewer than a third of them can occur.' },
  ],
  hints: [
    'How many X and how many O can stand on a board if they take turns and X begins? There are only two cases.',
    'If a board shows a full line of X, who made the last move? What does that say about the two numbers?',
    'If you do not trust your rules: play all games from the empty board and collect every board you meet. It is less work than it sounds.',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ boards }) {
      const at = (k, say, tone) => ({ say, board: show(boards[k], tone) })
      yield at(0, 'Card 0: two X and one O. X moved, then O, then X, and nobody has a line. That can be.')
      yield at(1, 'Card 1: X has a full column and O has one too. The game ended with the first of them, so the second was never played.', { bad: [0, 3, 6, 2, 5, 8] })
      yield at(2, 'Card 2: O has a diagonal, and both have three marks. So O moved last and won with that move. That can be.', { good: [0, 4, 8] })
      yield at(3, 'Card 3: X has two lines. They cross in the middle, and if that field was filled last, both became full with one move.', { good: [0, 2, 6, 8], now: [4] })
      yield at(4, 'Card 4: one X, but two O. X begins, so O can never be ahead.', { bad: [2, 7] })
      yield at(4, 'Return the places of the real ones: 0, 2 and 3.')
    },
  },
  hidden: [
    { name: 'Two or more marks ahead', in: { boards: ['X.X......', 'X..XO...X', 'O...X...O'] }, breaks: 'Looking for full lines only. X may be one mark ahead or level, and nothing else.', catches: ['Lets either of them begin'] },
    { name: 'The winner did not move last', in: { boards: ['XXX.O..OO', 'OOOXX..X.', 'XXXOO.XOO', 'X.XX.OOOO'] }, breaks: 'Seeing one winner and being content. Whoever has the line must also have made the last move.', catches: ['Never asks who moved last'] },
    { name: 'O wins, and X goes on', in: { boards: ['OX.XO.XXO', 'OXX.O.X.O', '.XOXOXO.X'] }, breaks: 'Checking this for a line of X only. After a line of O there is no further X either.', catches: ['Checks the last move for X only'] },
    { name: 'Two lines with one move', in: { boards: ['XXXXOOXOO', 'OXOXXXOXO', 'XOOXXXXOO', 'XOOOXOXXX'] }, breaks: 'Believing that only one line can be full. The last X may lie in two lines.', catches: ['Allows only one full line'] },
    { name: 'The diagonals', in: { boards: ['XO.OX.O.X', 'X.O.OXO.X', 'X..OXO..X'] }, breaks: 'Checking rows and columns only. A diagonal ends the game just the same.', catches: ['Overlooks the diagonals'] },
    { name: 'Three in the text, but not in a row', in: { boards: ['.OXXX.O.O', 'OX..OOOXX', 'XOXXXOO.O', '.XOOOXX..'] }, breaks: 'Searching the nine letters for XXX. Three letters next to each other may run over the end of a row.', catches: ['Takes three letters in the text for a row'] },
    { name: 'Full boards', in: { boards: ['XOXXOOOXX', 'XOXOXOOXO', 'OXOXXOXOX', 'XXOOOXXXO'] }, breaks: 'Taking every full board for real. With four X and five O nobody can have played by the rules.' },
    { name: 'A single card, and not a real one', in: { boards: ['XXXXXXXXX'] }, breaks: 'Returning something other than an empty list if nothing fits. X cannot fill the whole board.' },
    { name: 'Every board there is', size: 19683, make: (r, n) => ({ boards: r.shuffle(upTo(19683)).slice(0, n).map(numbered) }), breaks: 'Any rule that is right for nearly all boards. Here all 19,683 stand once, and 5,478 of them are real.', catches: ['Allows only one full line', 'Checks the last move for X only', 'Never asks who moved last'] },
    { name: 'Most cards, filled to the end', size: 20000, make: (r, n) => ({ boards: upTo(n).map(() => drawn(r)) }), breaks: 'Forgetting that a win ends the game. These boards have the right numbers of marks, but some were played on.', catches: ['Only compares the numbers of marks', 'Overlooks the diagonals'] },
    { name: 'Most cards, one field changed', size: 20000, make: 'random', breaks: 'Small slips in one of the rules. Every card here is real or one field away from it.' },
  ],
  random: (r, n = r.int(1, 6)) => ({ boards: upTo(n).map(() => (n > 6 ? r.pick([played, changed]) : r.pick([played, played, drawn, changed]))(r)) }),
  worst: (n) => ({ boards: upTo(n).map((i) => numbered((i * 7919) % 19683)) }),

  approaches: [
    {
      id: 'play-all-games',
      name: 'Play all games and keep the boards',
      time: 'O(n + p)', space: 'O(p)', growth: false,
      cost: 'Playing through the p = 5,478 boards that can occur takes the same time however many of the n cards there are. After that every card is a single look into a set.',
      idea: [
        'Begin with the empty board. Put an X on each free field, then an O on each free field of these boards, and so on for nine moves.',
        'There are 255,168 different games, but many lead to the same board. Keep each board only once per move, in a set, then there are never more than 1,520 at a time.',
        'A board with a full line gets no further moves. At the end the set holds every board that can occur, and each card only has to be looked up.',
      ],
      right: 'The program follows the rules of the game word by word: X begins, the turns alternate, a win stops everything. So it meets a board exactly if there is a game that leads to it. Keeping equal boards only once loses nothing, as what can follow depends on the board alone and not on the way to it.',
      use: 'When the whole game is small enough to be played through. It needs no clever rule, so it is also the best way to check one.',
      views: { board: { type: 'grid', label: 'one of the boards' }, counts: { type: 'grid', look: 'table', label: 'different boards after 0 to 9 moves' }, found: FOUND },
      *steps({ boards }) {
        const all = levels(), counts = all.map((list) => list.length), seen = new Set(all.flat()), found = []
        const draw = (at, say, board, upto, tone, vars = {}) => ({ at, say, vars, board: show(board, tone), counts: { rows: [0, 5].map((from) => counts.slice(from, from + 5).map((x, k) => (from + k <= upto ? x : ''))), left: ['0 to 4', '5 to 9'], tone: at === 'look' ? {} : { now: [[Math.floor(upto / 5), upto % 5]] } }, found: { cells: [...found] } })
        yield draw('begin', 'Before the first move there is one board, the empty one. Play all games from here.', all[0][0], 0)
        for (let turn = 0; turn < 9; turn++) {
          const sample = all[turn + 1][Math.floor(all[turn + 1].length / 3)]
          yield draw(['move', 'keep'], [`Move 1: X may take any of the nine fields. That makes ${counts[1]} boards.`, `Move 2: O answers. ${counts[2]} different boards, one of them is shown.`, `Move 3: X again. Equal boards are kept only once, so there are ${counts[3]}.`][turn] || `Move ${turn + 1}: ${counts[turn + 1].toLocaleString('en-US')} different boards${turn === 5 ? '. Those with a full line were not played on' : ''}.`, sample, turn + 1, {}, { turn })
        }
        for (const [i, board] of boards.entries()) {
          const real = seen.has(board)
          if (real) found.push(i)
          yield draw('look', `Card ${i}: ${real ? 'this board is in the set, so some game leads to it.' : 'this board never came up in any game.'}`, board, 9, { [real ? 'good' : 'bad']: upTo(9).filter((k) => board[k] !== '.') })
        }
        yield draw('look', found.length ? `All cards are looked up. Return ${spoken(found)}.` : 'All cards are looked up, and none is real. Return an empty list.', boards.at(-1), 9)
        return found
      },
      code: {
        python: `
LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6),
         (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6)]

def won(board, mark):
    return any(all(board[i] == mark for i in line) for line in LINES)

def real_boards(boards):
    level = {"........."}                            #@ begin
    seen = set(level)                                #@ begin
    for turn in range(9):
        mark, other = ("X", "O") if turn % 2 == 0 else ("O", "X")
        following = set()
        for board in level:                          #@ move
            if won(board, other):                    #@ move
                continue
            for i in range(9):
                if board[i] == ".":                  #@ move
                    following.add(board[:i] + mark + board[i + 1:])   #@ move
        level = following                            #@ keep
        seen |= level                                #@ keep
    return [i for i, board in enumerate(boards) if board in seen]   #@ look
`,
        js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6],
  [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const won = (board, mark) => LINES.some((line) => line.every((i) => board[i] === mark));

function realBoards(boards) {
  let level = new Set(['.........']);                //@ begin
  const seen = new Set(level);                       //@ begin
  for (let turn = 0; turn < 9; turn++) {
    const mark = turn % 2 ? 'O' : 'X', other = turn % 2 ? 'X' : 'O';
    const next = new Set();
    for (const board of level) {                     //@ move
      if (won(board, other)) continue;               //@ move
      for (let i = 0; i < 9; i++) {
        if (board[i] === '.') next.add(board.slice(0, i) + mark + board.slice(i + 1));   //@ move
      }
    }
    for (const board of next) seen.add(board);       //@ keep
    level = next;                                    //@ keep
  }
  const found = [];                                  //@ look
  boards.forEach((board, i) => {                     //@ look
    if (seen.has(board)) found.push(i);              //@ look
  });
  return found;                                      //@ look
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] LINES = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6},
      {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

  static boolean won(String board, char mark) {
    for (int[] line : LINES) {
      if (board.charAt(line[0]) == mark && board.charAt(line[1]) == mark
          && board.charAt(line[2]) == mark) return true;
    }
    return false;
  }

  static int[] realBoards(String[] boards) {
    Set<String> level = new HashSet<>(List.of("........."));   //@ begin
    Set<String> seen = new HashSet<>(level);         //@ begin
    for (int turn = 0; turn < 9; turn++) {
      char mark = turn % 2 == 0 ? 'X' : 'O', other = turn % 2 == 0 ? 'O' : 'X';
      Set<String> next = new HashSet<>();
      for (String board : level) {                   //@ move
        if (won(board, other)) continue;             //@ move
        for (int i = 0; i < 9; i++) {
          if (board.charAt(i) == '.') {              //@ move
            next.add(board.substring(0, i) + mark + board.substring(i + 1));   //@ move
          }
        }
      }
      seen.addAll(next);                             //@ keep
      level = next;                                  //@ keep
    }
    List<Integer> found = new ArrayList<>();         //@ look
    for (int i = 0; i < boards.length; i++) {        //@ look
      if (seen.contains(boards[i])) found.add(i);    //@ look
    }
    return found.stream().mapToInt(x -> x).toArray();   //@ look
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

const int LINES[8][3] = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6},
                         {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

bool won(const string& board, char mark) {
  for (auto& line : LINES) {
    if (board[line[0]] == mark && board[line[1]] == mark
        && board[line[2]] == mark) return true;
  }
  return false;
}

vector<int> realBoards(const vector<string>& boards) {
  unordered_set<string> level = {"........."};       //@ begin
  unordered_set<string> seen = level;                //@ begin
  for (int turn = 0; turn < 9; turn++) {
    char mark = turn % 2 == 0 ? 'X' : 'O', other = turn % 2 == 0 ? 'O' : 'X';
    unordered_set<string> next;
    for (const string& board : level) {              //@ move
      if (won(board, other)) continue;               //@ move
      for (int i = 0; i < 9; i++) {
        if (board[i] != '.') continue;               //@ move
        string after = board;                        //@ move
        after[i] = mark;                             //@ move
        next.insert(after);                          //@ move
      }
    }
    seen.insert(next.begin(), next.end());           //@ keep
    level = next;                                    //@ keep
  }
  vector<int> found;                                 //@ look
  for (int i = 0; i < (int)boards.size(); i++) {     //@ look
    if (seen.count(boards[i])) found.push_back(i);   //@ look
  }
  return found;                                      //@ look
}
`,
      },
    },
    {
      id: 'count-and-ask-who-moved-last',
      name: 'Count the marks and ask who moved last',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each card nine fields are counted and eight lines compared. Nothing is kept but the answer.',
      idea: [
        'Count x and o, the marks of both. X begins and the turns alternate, so after a move of O both numbers are equal, and after a move of X there is one X more. All other boards are out.',
        'So the two numbers also tell who moved last. If X has a full line, X must have moved last, as the game stops with that move: x has to be o + 1. If O has a full line, x and o have to be equal.',
        'Nothing else is needed. If both have a line, one of the two rules is broken by itself.',
      ],
      right: [
        'Each rule is needed, as the idea shows. They are also enough. If nobody has a line, the marks can be put down in any order, because a board with fewer marks has no line either.',
        'If the one who moved last has a line, some field must be part of all full lines, so that it can have been filled last. Two lines that cross share such a field. Two lines without a common field need six marks of one kind, and then there would be at least eleven marks on nine fields.',
      ],
      use: 'When you want to understand why a position is possible. Checking a position by what must be true of it also works where playing all games would take for ever, as in chess.',
      views: { board: BOARD, found: FOUND },
      *steps({ boards }) {
        const found = []
        yield { at: 'begin', say: `${boards.length === 1 ? 'One card' : `${boards.length} cards`}. For each one count the marks first, then look for full lines.`, vars: {}, board: show(boards[0]), found: { cells: [] } }
        for (const [i, board] of boards.entries()) {
          const x = many(board, 'X'), o = many(board, 'O'), lineX = linesOf(board, 'X'), lineO = linesOf(board, 'O'), fits = x === o || x === o + 1
          const bad = !fits || (lineX.length && x !== o + 1) || (lineO.length && x !== o)
          const marks = (mark) => upTo(9).filter((k) => board[k] === mark), last = x === o ? 'O' : 'X', line = [...new Set([...lineX, ...lineO].flat())]
          const say = !fits ? `Card ${i}: ${x} X and ${o} O. ${x < o ? 'O is ahead, but X begins' : 'X has moved twice in a row'}, so this is no real game.`
            : `Card ${i}: ${x} X and ${o} O, so ${x + o ? `${last} moved last` : 'nobody has moved'}. ${!line.length ? 'No line is full. Real.' : bad ? `But ${lineX.length && x !== o + 1 ? 'X' : 'O'} has a full line, and the game went on. Not real.` : `${last} has ${lineX.length + lineO.length === 2 ? 'two full lines' : 'a full line'} and ended the game. Real.`}`
          if (!bad) found.push(i)
          yield { at: fits ? (bad ? ['count', 'line'] : ['count', 'line', 'real']) : ['count', 'line'], say, vars: { x, o }, board: show(board, line.length && fits ? { [bad ? 'bad' : 'good']: line } : fits ? {} : { bad: marks(x < o ? 'O' : 'X') }), found: { cells: [...found], tone: bad ? {} : { now: [found.length - 1] } } }
        }
        yield { at: 'end', say: found.length ? `Return the places of the real ones: ${spoken(found)}.` : 'No card passed. Return an empty list.', vars: {}, board: show(boards.at(-1)), found: { cells: [...found] } }
        return found
      },
      code: {
        python: `
LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6),
         (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6)]

def won(board, mark):
    return any(all(board[i] == mark for i in line) for line in LINES)

def real_boards(boards):
    found = []                                       #@ begin
    for i, board in enumerate(boards):
        x, o = board.count("X"), board.count("O")    #@ count
        wrong = (x != o and x != o + 1               #@ line
                 or won(board, "X") and x != o + 1   #@ line
                 or won(board, "O") and x != o)      #@ line
        if not wrong:
            found.append(i)                          #@ real
    return found                                     #@ end
`,
        js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6],
  [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const won = (board, mark) => LINES.some((line) => line.every((i) => board[i] === mark));

function realBoards(boards) {
  const found = [];                                  //@ begin
  boards.forEach((board, i) => {
    let x = 0, o = 0;                                //@ count
    for (const mark of board) {                      //@ count
      if (mark === 'X') x++;                         //@ count
      if (mark === 'O') o++;                         //@ count
    }
    const wrong = (x !== o && x !== o + 1)           //@ line
      || (won(board, 'X') && x !== o + 1)            //@ line
      || (won(board, 'O') && x !== o);               //@ line
    if (!wrong) found.push(i);                       //@ real
  });
  return found;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] LINES = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6},
      {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

  static boolean won(String board, char mark) {
    for (int[] line : LINES) {
      if (board.charAt(line[0]) == mark && board.charAt(line[1]) == mark
          && board.charAt(line[2]) == mark) return true;
    }
    return false;
  }

  static int[] realBoards(String[] boards) {
    List<Integer> found = new ArrayList<>();         //@ begin
    for (int i = 0; i < boards.length; i++) {
      int x = 0, o = 0;                              //@ count
      for (char mark : boards[i].toCharArray()) {    //@ count
        if (mark == 'X') x++;                        //@ count
        if (mark == 'O') o++;                        //@ count
      }
      boolean wrong = (x != o && x != o + 1)         //@ line
          || (won(boards[i], 'X') && x != o + 1)     //@ line
          || (won(boards[i], 'O') && x != o);        //@ line
      if (!wrong) found.add(i);                      //@ real
    }
    return found.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const int LINES[8][3] = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6},
                         {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

bool won(const string& board, char mark) {
  for (auto& line : LINES) {
    if (board[line[0]] == mark && board[line[1]] == mark
        && board[line[2]] == mark) return true;
  }
  return false;
}

vector<int> realBoards(const vector<string>& boards) {
  vector<int> found;                                 //@ begin
  for (int i = 0; i < (int)boards.size(); i++) {
    const string& board = boards[i];
    int x = count(board.begin(), board.end(), 'X');  //@ count
    int o = count(board.begin(), board.end(), 'O');  //@ count
    bool wrong = (x != o && x != o + 1)              //@ line
        || (won(board, 'X') && x != o + 1)           //@ line
        || (won(board, 'O') && x != o);              //@ line
    if (!wrong) found.push_back(i);                  //@ real
  }
  return found;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only compares the numbers of marks',
      js: `
function realBoards(boards) {
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if (x === o || x === o + 1) found.push(i);
  });
  return found;
}
`,
    },
    {
      name: 'Never asks who moved last',
      js: `
function realBoards(boards) {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const full = (board, mark) => lines.filter((line) => line.every((i) => board[i] === mark)).length;
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if ((x === o || x === o + 1) && !(full(board, 'X') && full(board, 'O'))) found.push(i);
  });
  return found;
}
`,
    },
    {
      name: 'Checks the last move for X only',
      js: `
function realBoards(boards) {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const full = (board, mark) => lines.filter((line) => line.every((i) => board[i] === mark)).length;
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if ((x === o || x === o + 1) && !(full(board, 'X') && x === o) && !(full(board, 'X') && full(board, 'O'))) found.push(i);
  });
  return found;
}
`,
    },
    {
      name: 'Allows only one full line',
      js: `
function realBoards(boards) {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const full = (board, mark) => lines.filter((line) => line.every((i) => board[i] === mark)).length;
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if ((x === o || x === o + 1) && full(board, 'X') + full(board, 'O') < 2
      && !(full(board, 'X') && x === o) && !(full(board, 'O') && x > o)) found.push(i);
  });
  return found;
}
`,
    },
    {
      name: 'Lets either of them begin',
      js: `
function realBoards(boards) {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const full = (board, mark) => lines.filter((line) => line.every((i) => board[i] === mark)).length;
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if (Math.abs(x - o) < 2 && !(full(board, 'X') && x < o) && !(full(board, 'O') && x > o)
      && !(full(board, 'X') && full(board, 'O'))) found.push(i);
  });
  return found;
}
`,
    },
    {
      name: 'Overlooks the diagonals',
      js: `
function realBoards(boards) {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8]];
  const full = (board, mark) => lines.filter((line) => line.every((i) => board[i] === mark)).length;
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if ((x === o || x === o + 1) && !(full(board, 'X') && x === o) && !(full(board, 'O') && x > o)) found.push(i);
  });
  return found;
}
`,
    },
    {
      name: 'Takes three letters in the text for a row',
      js: `
function realBoards(boards) {
  const lines = [[0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const full = (board, mark) => board.includes(mark.repeat(3)) || lines.some((line) => line.every((i) => board[i] === mark));
  const found = [];
  boards.forEach((board, i) => {
    const x = board.split('X').length - 1, o = board.split('O').length - 1;
    if ((x === o || x === o + 1) && !(full(board, 'X') && x === o) && !(full(board, 'O') && x > o)) found.push(i);
  });
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the marks and stopping there', text: 'The right numbers of X and O say nothing about a game that was played on after a win. A full line has to be looked for, and it has to fit the numbers.', wrong: 'Only compares the numbers of marks', shows: { boards: ['OX.XO.XXO'] } },
    { title: 'Forbidding only two winners', text: 'One winner is not enough either. With three X in a row and three O elsewhere, O moved once more after the game was over.', wrong: 'Never asks who moved last', shows: { boards: ['XXX.O..OO'] } },
    { title: 'Counting the full lines', text: 'X can fill two lines with one move, if the last field lies in both. That happens only on boards with five X, so small trials do not show it.', wrong: 'Allows only one full line', shows: { boards: ['OXOXXXOXO'] } },
    { title: 'Searching the text for XXX', text: 'The nine letters are three rows put together. The letters 2, 3 and 4, counted from 0, are next to each other in the text but not on the board. Compare the fields of the eight lines instead.', wrong: 'Takes three letters in the text for a row', shows: { boards: ['.OXXX.O.O'] } },
  ],
  questions: [
    { q: 'How many boards can occur at all?', a: 'Out of 19,683 ways to fill the nine fields, 5,478 can occur in a game. If boards that can be turned or mirrored into each other count as one, only 765 are left.' },
    { q: 'Can O fill two lines with one move too?', a: 'No. Two lines that cross have five fields, and O never makes more than four moves, because X begins and there are nine fields.' },
    { q: 'What if it is not known who began?', a: 'Then a board is real if it passes as it is, or if it passes after X and O have been swapped. The rules stay the same, only the roles change.' },
    { q: 'Are these rules enough on a board of 4 by 4?', a: 'Not quite. There is room for two full rows of X with eight marks, next to seven O. The numbers fit, but no single move can have filled both rows. So you also have to check that all full lines share a field.' },
    { q: 'Why keep boards and not games?', a: 'Because what can happen next depends only on the board. Nine fields can be filled in 255,168 games, but these run through 5,478 boards. Programs for larger games save most of their work in just this way.' },
  ],
  related: ['who-has-won-in-noughts-and-crosses', 'can-you-win-with-the-next-move', 'best-move-in-noughts-and-crosses', 'check-a-number-puzzle-board'],
}
