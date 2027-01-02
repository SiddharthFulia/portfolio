const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
const LINES = [[-1, -1, 'Slanting up to the left'], [-1, 0, 'Above'], [-1, 1, 'Slanting up to the right'], [0, -1, 'To the left'], [0, 1, 'To the right'], [1, -1, 'Slanting down to the left'], [1, 0, 'Below'], [1, 1, 'Slanting down to the right']]
const JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8
const isWhite = (p) => p !== '.' && p === p.toUpperCase()
const isBlack = (p) => p !== '.' && p === p.toLowerCase()
const nameOf = (p) => `${isWhite(p) ? 'white' : 'black'} ${NAMES[p.toLowerCase()]}`
const place = (r, c) => `row ${r + 1}, column ${c + 1}`
const kingOf = (board, white) => { const r = board.findIndex((row) => row.includes(white ? 'K' : 'k')); return [r, board[r].indexOf(white ? 'K' : 'k')] }
const CHESS = { type: 'grid', look: 'board', label: 'the board, capital letters are white' }
const draw = (board, tone = {}) => ({ rows: board.map((row) => [...row].map((p) => (p === '.' ? '' : p))), top: upTo(8).map((i) => i + 1), left: upTo(8).map((i) => i + 1), tone })
const EMPTY = '........'

// A position by chance with n more pieces. Half of them are put where they may attack the king in question
function position(r, n) {
  const cells = Array(64).fill('.'), white = r.chance(0.5), put = (at, p) => { if (cells[at] === '.') cells[at] = p }
  const king = r.int(0, 63), [kr, kc] = [king >> 3, king % 8], beside = LINES.map(([dr, dc]) => [kr + dr, kc + dc]).filter(([y, x]) => inside(y, x))
  const [oy, ox] = r.pick(beside), other = r.chance(0.3) ? 8 * oy + ox : (king + r.int(1, 63)) % 64
  cells[king] = white ? 'K' : 'k'; cells[other] = white ? 'k' : 'K'
  for (let i = 0; i < n; i++) {
    const enemy = (p) => (white ? p : p.toUpperCase())
    if (r.chance(0.5)) {
      const jump = r.chance(0.3), [dr, dc] = r.pick(jump ? JUMPS : LINES), far = jump ? 1 : r.pick([1, 1, 2, 3, 4]), to = [kr + dr * far, kc + dc * far]
      if (inside(...to)) put(to[0] * 8 + to[1], enemy(jump ? 'n' : r.pick([...'qrbp'])))
    } else put(r.int(0, 63), r.pick([...'QRBNPPqrbnpp']))
  }
  return { board: upTo(8).map((i) => cells.slice(8 * i, 8 * i + 8).join('')), white }
}

export default {
  rank: 23013,
  title: 'Is the king in check',
  also: ['chess check detection', 'which piece attacks the king', 'is the king under attack', 'chess board as text'],
  level: 'easy',
  sections: ['matrices'],
  parts: { games: 'positions' },
  tags: ['matrix', 'simulation'],
  topics: [],
  about: 'A chess board is given as eight texts. Find out whether one of the kings is attacked, and by which piece.',

  task: [
    'A chess board comes as eight texts of eight letters. Capital letters are white pieces, small ones are black, a dot is an empty field. K is a king, Q a queen, R a rook, B a bishop, N a knight and P a pawn. White sits at the bottom.',
    'A rook attacks along its row and column, a bishop along the slanting lines, a queen along both, each time up to the first piece in the way. A knight attacks the fields two steps ahead in any of the four directions and one to the side, and pieces between do not matter. A king attacks the eight fields around it. A pawn attacks only the two fields that touch it slanting in front: above a white pawn, below a black one.',
    'If `white` is true, it is about the white king, otherwise about the black one. Return row and column, counted from 1, of the enemy piece that attacks it. If there are several, take the first one in reading order. If there is none, return an empty list.',
  ],
  call: {
    name: 'firstAttacker',
    takes: {
      board: { type: 'string[]', label: 'Board, eight rows', letters: 'KQRBNPkqrbnp.', lettersSay: 'only K, Q, R, B, N and P, large or small, and the dot', least: 8, upTo: 8, most: 8 },
      white: { type: 'bool', label: 'Is it about the white king' },
    },
    gives: 'int[]',
    valid: ({ board }) => (board.some((row) => row.length !== 8) ? 'Every row needs eight letters.' : ['K', 'k'].some((k) => board.join('').split(k).length !== 2) ? 'There has to be one white king and one black king.' : undefined),
  },
  examples: [
    { in: { board: ['....k...', EMPTY, '.b......', EMPTY, '......n.', '....P.p.', '.....K..', 'r.......'], white: true }, out: [5, 7], why: 'The bishop looks towards the king, but the white pawn stands in between. The knight attacks it, and so does the black pawn. The knight comes first in reading order.' },
    { in: { board: ['..R..n.k', '.......P', '....B...', '.......N', EMPTY, '..K.....', EMPTY, EMPTY], white: false }, out: [], why: 'The black knight shields its king from the rook. The pawn right below the king attacks only the field beside it. Bishop and knight do not reach it.' },
    { in: { board: [EMPTY, EMPTY, '....P...', '...k....', '..P.....', EMPTY, EMPTY, '......K.'], white: false }, out: [5, 3], why: 'White pawns attack upwards. So the lower one attacks the king, and the upper one does not.' },
  ],
  limits: [
    { is: 'The board always has 8 rows with 8 fields', so: 'So any way is fast enough. What counts is that no rule is forgotten.' },
    { is: 'One white king and one black king, and any other pieces', so: 'The position need not come from a real game: there may be many queens, pawns in the first row, or two kings side by side.' },
  ],
  hints: [
    'First find the king that is meant. Which letters belong to the other side?',
    'You can ask each enemy piece whether it reaches the king. Or you stand on the king’s field and look around. Which pieces would you have to see, and where?',
    'From the king there are eight lines. On each of them only the first piece counts. Which attackers stand on none of these lines?',
  ],
  asks: {
    views: { board: CHESS },
    *steps({ board }) {
      yield { say: 'White has a king K and a pawn P. Black has a king, a bishop, a knight, a pawn and a rook, in small letters.', board: draw(board) }
      yield { say: 'It is about the white king, in row 7, column 6.', board: draw(board, { now: [[6, 5]] }) }
      yield { say: 'The bishop attacks along its slanting line, but only up to the white pawn. Behind it the line is closed.', board: draw(board, { now: [[6, 5]], pair: [[2, 1], [3, 2], [4, 3]], bad: [[5, 4]] }) }
      yield { say: 'The rook attacks its row and its column. The king stands on neither of them.', board: draw(board, { now: [[6, 5]], pair: upTo(7).flatMap((i) => [[i, 0], [7, i + 1]]), bad: [[7, 0]] }) }
      yield { say: 'The knight goes two down and one to the side, and the black pawn attacks downwards. Both reach the king.', board: draw(board, { now: [[6, 5]], good: [[4, 6], [5, 6]] }) }
      yield { say: 'The knight comes first if you read row by row. So return row 5 and column 7.', board: draw(board, { now: [[6, 5]], good: [[4, 6]] }) }
    },
  },
  hidden: [
    { name: 'Only two kings', in: { board: [EMPTY, '.K......', EMPTY, EMPTY, EMPTY, '.....k..', EMPTY, EMPTY], white: true }, breaks: 'Code that expects an attacker and returns something else than an empty list when there is none.' },
    { name: 'Two kings side by side', in: { board: [EMPTY, EMPTY, EMPTY, '...Kk...', EMPTY, EMPTY, EMPTY, EMPTY], white: true }, breaks: 'Leaving out the king among the attackers. In a real game this never happens, but the statement allows it.', catches: ['Forgets that a king attacks as well'] },
    { name: 'Kings that touch at a corner', in: { board: [EMPTY, '...K....', '..k....R', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY], white: false }, breaks: 'Forgetting the king once more. Here a rook attacks from the right as well, but the white king comes first in reading order.', catches: ['Forgets that a king attacks as well'] },
    { name: 'A king in the corner', in: { board: ['k.....N.', '.......N', EMPTY, '....K...', EMPTY, EMPTY, EMPTY, EMPTY], white: false }, breaks: 'Jumping over the edge of the board. With the fields numbered from 0 to 63 a knight seems to come out at the other side.', catches: ['Lets knights jump round the edge'] },
    { name: 'A king at the right edge', in: { board: ['.k......', EMPTY, EMPTY, '.......K', '.n......', '.n......', EMPTY, EMPTY], white: true }, breaks: 'Checking only the number of the field. Both knights stand far to the left, one row or two rows further down.', catches: ['Lets knights jump round the edge'] },
    { name: 'A pawn above the king', in: { board: [EMPTY, EMPTY, '......P.', '.N.....k', EMPTY, EMPTY, EMPTY, 'K.......'], white: false }, breaks: 'Mixing up the directions. White pawns attack upwards, and this one has passed the black king already.', catches: ['Turns the pawns round', 'Lets knights jump round the edge'] },
    { name: 'Two black pawns below', in: { board: ['k.......', EMPTY, EMPTY, EMPTY, '..K.....', '.p.p....', EMPTY, EMPTY], white: true }, breaks: 'Letting pawns attack backwards. Black pawns go down the board and threaten what lies below them.', catches: ['Turns the pawns round'] },
    { name: 'A pawn right in front', in: { board: [EMPTY, '...k....', '...P....', EMPTY, EMPTY, EMPTY, '.....K..', EMPTY], white: false }, breaks: 'Confusing where a pawn goes with what it attacks. Straight ahead it only walks, and only if the field is free.', catches: ['Lets pawns attack straight ahead'] },
    { name: 'Own pieces all around', in: { board: ['.......k', EMPTY, EMPTY, '..PRP...', '..QKQ...', '..NBN...', EMPTY, EMPTY], white: true }, breaks: 'Not looking at the colour. Two queens and a rook stand right beside the king, but they are his own.', catches: ['Does not look at the colour'] },
    { name: 'From corner to corner', in: { board: ['q.......', EMPTY, EMPTY, EMPTY, '.k......', EMPTY, EMPTY, '.......K'], white: true }, breaks: 'Ending the walk too early. The queen looks along the whole slanting line over six empty fields.' },
    { name: 'A rook far below', in: { board: [EMPTY, '..k.....', EMPTY, EMPTY, EMPTY, '.......K', EMPTY, '..R....Q'], white: false }, breaks: 'Looking along the slanting lines only, or only upwards. This rook stands straight below the king, six rows away.' },
    { name: 'The last field is taken', in: { board: ['q......r', EMPTY, '......k.', EMPTY, EMPTY, EMPTY, '......PP', '.......K'], white: true }, breaks: 'Not checking the field right beside the king. Both lines are closed there by a white pawn.', catches: ['Looks through the pieces in between'] },
    { name: 'Rook and bishop on the wrong lines', in: { board: ['...b....', EMPTY, '.r......', '...K....', '....r...', 'b.......', EMPTY, '.......k'], white: true }, breaks: 'Treating all pieces with long lines like a queen. The bishop above stands in the same column, and a rook touches the king at a corner.' },
    { name: 'Attacked from every side', in: { board: ['k.......', EMPTY, '..n.n...', '..qqq...', '..qKq...', '..qqq...', EMPTY, EMPTY], white: true }, breaks: 'Returning the first attacker that is found on the way round. In reading order the knight above the queens comes first.', catches: ['Takes the first one it meets on the way round'] },
    { name: 'A full board', in: { board: ['rnbqkbnr', 'pppppppp', 'RNBQRBNR', 'PPPNPPPP', 'pnpppppp', 'bbqrrqbb', 'PPPPPPPP', 'RNBQKBNR'], white: false }, breaks: 'Giving up when all neighbouring fields are taken. No line is open here, and no white knight is near enough either.', catches: ['Looks through the pieces in between'] },
  ],
  random: (r, n = r.int(1, 9)) => position(r, Math.min(n, 40)),
  worst: () => ({ board: ['qrqrqrqr', 'rqrqrqrq', EMPTY, EMPTY, EMPTY, EMPTY, '........', 'k......K'], white: true }),

  approaches: [
    {
      id: 'ask-each-piece',
      name: 'Ask each enemy piece whether it reaches the king',
      time: 'O(s³)', space: 'O(1)', growth: false,
      cost: 'On a board with side s there are up to s² pieces, and each may look along a line of up to s fields. With s = 8 that is at most 512 looks.',
      idea: [
        'Find the king first. Then go over the board row by row. For each enemy piece compare its place with that of the king: how many rows down and how many columns to the right is he?',
        'For knight, king and pawn these two numbers decide at once. For rook, bishop and queen they tell whether the king stands on one of the lines. If he does, walk there field by field. If something stands on the way, the line is closed.',
        'The first piece that reaches the king is the answer, because you go in reading order anyway.',
      ],
      right: 'Each enemy piece is tested with exactly its own rule. Nothing else on the board can attack, because own pieces never do. Since the fields are visited in reading order, all earlier pieces have been tested and do not reach the king when the first one is returned.',
      use: 'When you need the rules of the pieces anyway, for example to list all moves.',
      views: { board: CHESS },
      *steps({ board, white }) {
        const [kr, kc] = kingOf(board, white), enemy = white ? isBlack : isWhite, K = { now: [[kr, kc]] }
        yield { at: 'find', say: `The ${white ? 'white' : 'black'} king stands in ${place(kr, kc)}. Now ask the ${white ? 'black' : 'white'} pieces one after the other.`, vars: {}, board: draw(board, K) }
        for (const r of upTo(8)) for (const c of upTo(8)) {
          if (!enemy(board[r][c])) continue
          const kind = board[r][c].toLowerCase(), name = `The ${NAMES[kind]} in ${place(r, c)}`, down = kr - r, right = kc - c, vars = { down, right }
          const hit = (at, say) => ({ at: [...at, 'hit'], say: `${say} Return ${r + 1} and ${c + 1}.`, vars, board: draw(board, { ...K, good: [[r, c]] }) })
          const miss = (at, say, tone = { bad: [[r, c]] }) => ({ at, say, vars, board: draw(board, { ...K, ...tone }) })
          const near = { n: 'knight', k: 'king', p: 'pawn' }[kind]
          if (near) {
            const reach = kind === 'n' ? Math.abs(down * right) === 2 : kind === 'k' ? Math.max(Math.abs(down), Math.abs(right)) === 1 : Math.abs(right) === 1 && down === (white ? 1 : -1)
            if (reach) { yield hit(['piece', near], kind === 'n' ? `${name} needs two fields one way and one the other, and that is where the king is.` : kind === 'k' ? `${name} touches the field of this one.` : `${name} has the king slanting in front of it.`); return [r + 1, c + 1] }
            yield miss(['piece', near], kind === 'n' ? `${name} is not one jump away from the king.` : kind === 'k' ? `${name} is further away than one field.` : `${name} attacks only the two slanting fields ${white ? 'below' : 'above'} it, and the king is not there.`)
            continue
          }
          const straight = !down || !right, slanting = Math.abs(down) === Math.abs(right)
          if (!((straight && 'rq'.includes(kind)) || (slanting && 'bq'.includes(kind)))) { yield miss(['piece', 'line'], `${name} has no line to the king.`); continue }
          const way = []
          let [y, x] = [r + Math.sign(down), c + Math.sign(right)]
          while (board[y][x] === '.') { way.push([y, x]); y += Math.sign(down); x += Math.sign(right) }
          if (y === kr && x === kc) { yield hit(['piece', 'line', 'walk'], `${name} has a line to the king, and ${way.length ? 'every field on it is empty' : 'no field lies in between'}.`); return [r + 1, c + 1] }
          yield miss(['piece', 'line', 'walk', 'closed'], `${name} looks towards the king, but the ${nameOf(board[y][x])} in ${place(y, x)} stands in the way.`, { pair: [[r, c], ...way], bad: [[y, x]] })
        }
        yield { at: 'none', say: 'No enemy piece reaches the king. Return an empty list.', vars: {}, board: draw(board, { good: [[kr, kc]] }) }
        return []
      },
      code: {
        python: `
def attacks(board, row, col, king_row, king_col):
    piece = board[row][col]                                  #@ piece
    kind = piece.lower()                                     #@ piece
    down, right = king_row - row, king_col - col             #@ piece
    if kind == 'n':                                          #@ piece
        return abs(down * right) == 2                        #@ knight
    if kind == 'k':
        return max(abs(down), abs(right)) == 1               #@ king
    if kind == 'p':
        return abs(right) == 1 and down == (1 if piece == 'p' else -1)   #@ pawn
    straight = down == 0 or right == 0                       #@ line
    slanting = abs(down) == abs(right)                       #@ line
    if not (straight and kind != 'b' or slanting and kind != 'r'):   #@ line
        return False
    step_down = (down > 0) - (down < 0)                      #@ walk
    step_right = (right > 0) - (right < 0)                   #@ walk
    row, col = row + step_down, col + step_right             #@ walk
    while (row, col) != (king_row, king_col):                #@ walk
        if board[row][col] != '.':
            return False                                     #@ closed
        row, col = row + step_down, col + step_right
    return True


def first_attacker(board, white):
    king = 'K' if white else 'k'                             #@ find
    king_row = next(r for r in range(8) if king in board[r])   #@ find
    king_col = board[king_row].index(king)                   #@ find
    for row in range(8):
        for col in range(8):
            piece = board[row][col]
            enemy = piece.islower() if white else piece.isupper()
            if enemy and attacks(board, row, col, king_row, king_col):   #@ piece
                return [row + 1, col + 1]                    #@ hit
    return []                                                #@ none
`,
        js: `
function attacks(board, row, col, kingRow, kingCol) {
  const piece = board[row][col];                             //@ piece
  const kind = piece.toLowerCase();                          //@ piece
  const down = kingRow - row, right = kingCol - col;         //@ piece
  if (kind === 'n') {                                        //@ piece
    return Math.abs(down * right) === 2;                     //@ knight
  }
  if (kind === 'k') {
    return Math.max(Math.abs(down), Math.abs(right)) === 1;  //@ king
  }
  if (kind === 'p') {
    return Math.abs(right) === 1 && down === (piece === 'p' ? 1 : -1);   //@ pawn
  }
  const straight = down === 0 || right === 0;                //@ line
  const slanting = Math.abs(down) === Math.abs(right);       //@ line
  if (!(straight && kind !== 'b' || slanting && kind !== 'r')) return false;   //@ line
  const stepDown = Math.sign(down), stepRight = Math.sign(right);   //@ walk
  let r = row + stepDown, c = col + stepRight;               //@ walk
  while (r !== kingRow || c !== kingCol) {                   //@ walk
    if (board[r][c] !== '.') {
      return false;                                          //@ closed
    }
    r += stepDown;
    c += stepRight;
  }
  return true;
}

function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';                            //@ find
  const kingRow = board.findIndex((row) => row.includes(king));   //@ find
  const kingCol = board[kingRow].indexOf(king);              //@ find
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      const enemy = white ? piece >= 'a' : piece >= 'A' && piece <= 'Z';
      if (enemy && attacks(board, row, col, kingRow, kingCol)) {   //@ piece
        return [row + 1, col + 1];                           //@ hit
      }
    }
  }
  return [];                                                 //@ none
}
`,
        java: `
class Solution {
  static boolean attacks(String[] board, int row, int col, int kingRow, int kingCol) {
    char piece = board[row].charAt(col);                     //@ piece
    char kind = Character.toLowerCase(piece);                //@ piece
    int down = kingRow - row, right = kingCol - col;         //@ piece
    if (kind == 'n') {                                       //@ piece
      return Math.abs(down * right) == 2;                    //@ knight
    }
    if (kind == 'k') {
      return Math.max(Math.abs(down), Math.abs(right)) == 1;   //@ king
    }
    if (kind == 'p') {
      return Math.abs(right) == 1 && down == (piece == 'p' ? 1 : -1);   //@ pawn
    }
    boolean straight = down == 0 || right == 0;              //@ line
    boolean slanting = Math.abs(down) == Math.abs(right);    //@ line
    if (!(straight && kind != 'b' || slanting && kind != 'r')) return false;   //@ line
    int stepDown = Integer.signum(down), stepRight = Integer.signum(right);   //@ walk
    int r = row + stepDown, c = col + stepRight;             //@ walk
    while (r != kingRow || c != kingCol) {                   //@ walk
      if (board[r].charAt(c) != '.') {
        return false;                                        //@ closed
      }
      r += stepDown;
      c += stepRight;
    }
    return true;
  }

  static int[] firstAttacker(String[] board, boolean white) {
    char king = white ? 'K' : 'k';                           //@ find
    int kingRow = 0;                                         //@ find
    while (board[kingRow].indexOf(king) < 0) kingRow++;      //@ find
    int kingCol = board[kingRow].indexOf(king);              //@ find
    for (int row = 0; row < 8; row++) {
      for (int col = 0; col < 8; col++) {
        char piece = board[row].charAt(col);
        boolean enemy = white ? piece >= 'a' : piece >= 'A' && piece <= 'Z';
        if (enemy && attacks(board, row, col, kingRow, kingCol)) {   //@ piece
          return new int[] {row + 1, col + 1};               //@ hit
        }
      }
    }
    return new int[0];                                       //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <cctype>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

bool attacks(const vector<string>& board, int row, int col, int kingRow, int kingCol) {
  char piece = board[row][col];                              //@ piece
  char kind = tolower(piece);                                //@ piece
  int down = kingRow - row, right = kingCol - col;           //@ piece
  if (kind == 'n') {                                         //@ piece
    return abs(down * right) == 2;                           //@ knight
  }
  if (kind == 'k') {
    return max(abs(down), abs(right)) == 1;                  //@ king
  }
  if (kind == 'p') {
    return abs(right) == 1 && down == (piece == 'p' ? 1 : -1);   //@ pawn
  }
  bool straight = down == 0 || right == 0;                   //@ line
  bool slanting = abs(down) == abs(right);                   //@ line
  if (!((straight && kind != 'b') || (slanting && kind != 'r'))) return false;   //@ line
  int stepDown = (down > 0) - (down < 0);                    //@ walk
  int stepRight = (right > 0) - (right < 0);                 //@ walk
  int r = row + stepDown, c = col + stepRight;               //@ walk
  while (r != kingRow || c != kingCol) {                     //@ walk
    if (board[r][c] != '.') {
      return false;                                          //@ closed
    }
    r += stepDown;
    c += stepRight;
  }
  return true;
}

vector<int> firstAttacker(const vector<string>& board, bool white) {
  char king = white ? 'K' : 'k';                             //@ find
  int kingRow = 0;                                           //@ find
  while (board[kingRow].find(king) == string::npos) kingRow++;   //@ find
  int kingCol = board[kingRow].find(king);                   //@ find
  for (int row = 0; row < 8; row++) {
    for (int col = 0; col < 8; col++) {
      char piece = board[row][col];
      bool enemy = white ? piece >= 'a' : piece >= 'A' && piece <= 'Z';
      if (enemy && attacks(board, row, col, kingRow, kingCol)) {   //@ piece
        return {row + 1, col + 1};                           //@ hit
      }
    }
  }
  return {};                                                 //@ none
}
`,
      },
    },
    {
      id: 'look-from-the-king',
      name: 'Look around from the field of the king',
      time: 'O(s)', space: 'O(1)', growth: false,
      cost: 'Eight lines of fewer than s fields each and eight jumps of a knight: with s = 8 fewer than 40 fields, however many pieces are on the board.',
      idea: [
        'Turn the question round. Stand on the king’s field and look along the eight lines. On each of them only the first piece matters, because it hides everything behind it.',
        'If this piece is an enemy, ask whether it attacks along this line. Rook and queen do on the straight lines, bishop and queen on the slanting ones. At a distance of 1 there are also the other king and a pawn, if the pawn stands on the right side.',
        'Knights stand on none of the lines. So look at the eight fields that are a knight’s jump away as well. Of all attackers keep the one that comes first in reading order.',
      ],
      right: 'Attacks along lines and jumps work both ways: if a rook could go from here to there, it could also come back on the same empty fields. So each attacker is seen from the king, on one of the lines or after one jump. Only for pawns the direction matters, and a pawn that attacks downwards has to stand above the king.',
      use: 'In every program that plays chess. After each move it has to know whether the own king is attacked, and that happens millions of times.',
      views: { board: CHESS },
      *steps({ board, white }) {
        const [kr, kc] = kingOf(board, white), enemy = white ? isBlack : isWhite, seen = [], found = []
        let best = 64
        const tone = (extra = {}) => ({ kept: [...seen], now: [[kr, kc]], ...extra })
        const vars = () => ({ best })
        yield { at: 'find', say: `Stand on the field of the ${white ? 'white' : 'black'} king, in ${place(kr, kc)}, and look around. No attacker is known yet.`, vars: vars(), board: draw(board, tone()) }
        for (const [dr, dc, where] of LINES) {
          let [r, c, far] = [kr + dr, kc + dc, 1]
          while (inside(r, c) && board[r][c] === '.') { seen.push([r, c]); r += dr; c += dc; far++ }
          if (!inside(r, c)) { yield { at: 'walk', say: far === 1 ? `${where} the board ends at once.` : `${where} ${far === 2 ? 'is one empty field' : `are ${far - 1} empty fields`}, then the board ends.`, vars: vars(), board: draw(board, tone({ good: [...found] })) }; continue }
          const p = board[r][c], kind = p.toLowerCase(), first = `${where} the first piece is a ${nameOf(p)}.`
          if (!enemy(p)) { yield { at: 'walk', say: `${first} It is on the king’s side, and nothing behind it can get through.`, vars: vars(), board: draw(board, tone({ good: [...found], bad: [[r, c]] })) }; continue }
          const slant = dr !== 0 && dc !== 0, hit = kind === 'q' || kind === (slant ? 'b' : 'r') || (far === 1 && (kind === 'k' || (kind === 'p' && slant && dr === (white ? -1 : 1))))
          if (!hit) { yield { at: ['walk', 'test'], say: `${first} It does not attack ${kind === 'p' || kind === 'k' ? 'from there' : 'along this line'}.`, vars: vars(), board: draw(board, tone({ good: [...found], bad: [[r, c]] })) }; continue }
          const earlier = 8 * r + c < best
          if (earlier) best = 8 * r + c
          found.push([r, c])
          yield { at: ['walk', 'test', 'keep'], say: `${first} It attacks the king.${found.length === 1 ? ' Remember its field.' : earlier ? ' It comes before the one known so far.' : ' But it comes later than the one known so far.'}`, vars: vars(), board: draw(board, tone({ good: [...found] })) }
        }
        const fields = JUMPS.map(([dr, dc]) => [kr + dr, kc + dc]).filter(([r, c]) => inside(r, c)), knights = fields.filter(([r, c]) => enemy(board[r][c]) && board[r][c].toLowerCase() === 'n'), before = best
        for (const [r, c] of knights) best = Math.min(best, 8 * r + c)
        yield { at: ['jump', ...(knights.length ? ['knight'] : [])], say: `A knight can reach the king from ${fields.length} fields. ${!knights.length ? 'No enemy knight stands on any of them.' : `${knights.length === 1 ? 'An enemy knight stands on one of them' : `${knights.length} enemy knights stand there`}${best < before && before < 64 ? ', earlier in reading order than the others' : ''}.`}`, vars: vars(), board: draw(board, { now: [[kr, kc]], pair: fields, good: [...found, ...knights] }) }
        const answer = best === 64 ? [] : [(best >> 3) + 1, (best % 8) + 1]
        yield { at: best === 64 ? 'none' : 'end', say: best === 64 ? 'Nothing attacks the king. Return an empty list.' : `Field ${best}, counted from 0 in reading order, is row ${answer[0]}, column ${answer[1]}. That is the first attacker.`, vars: vars(), board: draw(board, best === 64 ? { good: [[kr, kc]] } : { now: [[kr, kc]], good: [[best >> 3, best % 8]] }) }
        return answer
      },
      code: {
        python: `
def first_attacker(board, white):
    king = 'K' if white else 'k'                             #@ find
    king_row = next(r for r in range(8) if king in board[r])   #@ find
    king_col = board[king_row].index(king)                   #@ find
    queen, rook, bishop, knight, pawn, other = 'qrbnpk' if white else 'QRBNPK'   #@ find
    pawn_side = -1 if white else 1                           #@ find
    best = 64                                                #@ find

    for down in (-1, 0, 1):
        for right in (-1, 0, 1):
            if down == 0 and right == 0:
                continue
            row, col, far = king_row + down, king_col + right, 1   #@ walk
            while 0 <= row < 8 and 0 <= col < 8 and board[row][col] == '.':   #@ walk
                row, col, far = row + down, col + right, far + 1
            if not (0 <= row < 8 and 0 <= col < 8):          #@ walk
                continue
            piece = board[row][col]
            slanting = down != 0 and right != 0
            hit = piece == queen or piece == (bishop if slanting else rook)   #@ test
            if far == 1 and piece == other:                  #@ test
                hit = True
            if far == 1 and piece == pawn and slanting and down == pawn_side:   #@ test
                hit = True
            if hit:
                best = min(best, 8 * row + col)              #@ keep

    for down in (-2, -1, 1, 2):                              #@ jump
        for side in (-1, 1):                                 #@ jump
            row, col = king_row + down, king_col + side * (3 - abs(down))   #@ jump
            if 0 <= row < 8 and 0 <= col < 8 and board[row][col] == knight:   #@ jump
                best = min(best, 8 * row + col)              #@ knight

    if best == 64:
        return []                                            #@ none
    return [best // 8 + 1, best % 8 + 1]                     #@ end
`,
        js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';                            //@ find
  const kingRow = board.findIndex((row) => row.includes(king));   //@ find
  const kingCol = board[kingRow].indexOf(king);              //@ find
  const [queen, rook, bishop, knight, pawn, other] = white ? 'qrbnpk' : 'QRBNPK';   //@ find
  const pawnSide = white ? -1 : 1;                           //@ find
  const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  let best = 64;                                             //@ find

  for (let down = -1; down <= 1; down++) {
    for (let right = -1; right <= 1; right++) {
      if (down === 0 && right === 0) continue;
      let row = kingRow + down, col = kingCol + right, far = 1;   //@ walk
      while (inside(row, col) && board[row][col] === '.') {  //@ walk
        row += down;
        col += right;
        far++;
      }
      if (!inside(row, col)) continue;                       //@ walk
      const piece = board[row][col];
      const slanting = down !== 0 && right !== 0;
      let hit = piece === queen || piece === (slanting ? bishop : rook);   //@ test
      if (far === 1 && piece === other) hit = true;          //@ test
      if (far === 1 && piece === pawn && slanting && down === pawnSide) hit = true;   //@ test
      if (hit) {
        best = Math.min(best, 8 * row + col);                //@ keep
      }
    }
  }

  for (const down of [-2, -1, 1, 2]) {                       //@ jump
    for (const side of [-1, 1]) {                            //@ jump
      const row = kingRow + down, col = kingCol + side * (3 - Math.abs(down));   //@ jump
      if (inside(row, col) && board[row][col] === knight) {  //@ jump
        best = Math.min(best, 8 * row + col);                //@ knight
      }
    }
  }

  if (best === 64) {
    return [];                                               //@ none
  }
  return [Math.floor(best / 8) + 1, best % 8 + 1];           //@ end
}
`,
        java: `
class Solution {
  static boolean inside(int r, int c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  static int[] firstAttacker(String[] board, boolean white) {
    char king = white ? 'K' : 'k';                           //@ find
    int kingRow = 0;                                         //@ find
    while (board[kingRow].indexOf(king) < 0) kingRow++;      //@ find
    int kingCol = board[kingRow].indexOf(king);              //@ find
    char[] enemy = (white ? "qrbnpk" : "QRBNPK").toCharArray();   //@ find
    char queen = enemy[0], rook = enemy[1], bishop = enemy[2];   //@ find
    char knight = enemy[3], pawn = enemy[4], other = enemy[5];   //@ find
    int pawnSide = white ? -1 : 1;                           //@ find
    int best = 64;                                           //@ find

    for (int down = -1; down <= 1; down++) {
      for (int right = -1; right <= 1; right++) {
        if (down == 0 && right == 0) continue;
        int row = kingRow + down, col = kingCol + right, far = 1;   //@ walk
        while (inside(row, col) && board[row].charAt(col) == '.') {   //@ walk
          row += down;
          col += right;
          far++;
        }
        if (!inside(row, col)) continue;                     //@ walk
        char piece = board[row].charAt(col);
        boolean slanting = down != 0 && right != 0;
        boolean hit = piece == queen || piece == (slanting ? bishop : rook);   //@ test
        if (far == 1 && piece == other) hit = true;          //@ test
        if (far == 1 && piece == pawn && slanting && down == pawnSide) hit = true;   //@ test
        if (hit) {
          best = Math.min(best, 8 * row + col);              //@ keep
        }
      }
    }

    for (int down : new int[] {-2, -1, 1, 2}) {              //@ jump
      for (int side = -1; side <= 1; side += 2) {            //@ jump
        int row = kingRow + down, col = kingCol + side * (3 - Math.abs(down));   //@ jump
        if (inside(row, col) && board[row].charAt(col) == knight) {   //@ jump
          best = Math.min(best, 8 * row + col);              //@ knight
        }
      }
    }

    if (best == 64) {
      return new int[0];                                     //@ none
    }
    return new int[] {best / 8 + 1, best % 8 + 1};           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

bool inside(int r, int c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

vector<int> firstAttacker(const vector<string>& board, bool white) {
  char king = white ? 'K' : 'k';                             //@ find
  int kingRow = 0;                                           //@ find
  while (board[kingRow].find(king) == string::npos) kingRow++;   //@ find
  int kingCol = board[kingRow].find(king);                   //@ find
  string enemy = white ? "qrbnpk" : "QRBNPK";                //@ find
  char queen = enemy[0], rook = enemy[1], bishop = enemy[2];   //@ find
  char knight = enemy[3], pawn = enemy[4], other = enemy[5];   //@ find
  int pawnSide = white ? -1 : 1;                             //@ find
  int best = 64;                                             //@ find

  for (int down = -1; down <= 1; down++) {
    for (int right = -1; right <= 1; right++) {
      if (down == 0 && right == 0) continue;
      int row = kingRow + down, col = kingCol + right, far = 1;   //@ walk
      while (inside(row, col) && board[row][col] == '.') {   //@ walk
        row += down;
        col += right;
        far++;
      }
      if (!inside(row, col)) continue;                       //@ walk
      char piece = board[row][col];
      bool slanting = down != 0 && right != 0;
      bool hit = piece == queen || piece == (slanting ? bishop : rook);   //@ test
      if (far == 1 && piece == other) hit = true;            //@ test
      if (far == 1 && piece == pawn && slanting && down == pawnSide) hit = true;   //@ test
      if (hit) {
        best = min(best, 8 * row + col);                     //@ keep
      }
    }
  }

  for (int down : {-2, -1, 1, 2}) {                          //@ jump
    for (int side : {-1, 1}) {                               //@ jump
      int row = kingRow + down, col = kingCol + side * (3 - abs(down));   //@ jump
      if (inside(row, col) && board[row][col] == knight) {   //@ jump
        best = min(best, 8 * row + col);                     //@ knight
      }
    }
  }

  if (best == 64) {
    return {};                                               //@ none
  }
  return {best / 8 + 1, best % 8 + 1};                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks through the pieces in between',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  const enemy = (p) => (white ? p >= 'a' : p >= 'A' && p <= 'Z');
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c], kind = piece.toLowerCase();
      if (!enemy(piece)) continue;
      const down = kr - r, right = kc - c, a = Math.abs(down), b = Math.abs(right);
      let hit = false;
      if (kind === 'n') hit = a * b === 2;
      else if (kind === 'k') hit = Math.max(a, b) === 1;
      else if (kind === 'p') hit = b === 1 && down === (white ? 1 : -1);
      else if ((kind !== 'b' && a * b === 0) || (kind !== 'r' && a === b)) {
        hit = true;
      }
      if (hit) return [r + 1, c + 1];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Turns the pawns round',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  const enemy = (p) => (white ? p >= 'a' : p >= 'A' && p <= 'Z');
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c], kind = piece.toLowerCase();
      if (!enemy(piece)) continue;
      const down = kr - r, right = kc - c, a = Math.abs(down), b = Math.abs(right);
      let hit = false;
      if (kind === 'n') hit = a * b === 2;
      else if (kind === 'k') hit = Math.max(a, b) === 1;
      else if (kind === 'p') hit = b === 1 && down === (white ? -1 : 1);
      else if ((kind !== 'b' && a * b === 0) || (kind !== 'r' && a === b)) {
        let y = r + Math.sign(down), x = c + Math.sign(right);
        while (board[y][x] === '.') { y += Math.sign(down); x += Math.sign(right); }
        hit = y === kr && x === kc;
      }
      if (hit) return [r + 1, c + 1];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Takes the first one it meets on the way round',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  const [queen, rook, bishop, knight, pawn, other] = white ? 'qrbnpk' : 'QRBNPK';
  const at = (r, c) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? board[r][c] : '');
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let r = kr + dr, c = kc + dc, far = 1;
    while (at(r, c) === '.') { r += dr; c += dc; far++; }
    const p = at(r, c), slant = dr !== 0 && dc !== 0;
    if (p === queen || p === (slant ? bishop : rook)) return [r + 1, c + 1];
    if (far === 1 && p === other) return [r + 1, c + 1];
    if (far === 1 && p === pawn && slant && dr === (white ? -1 : 1)) return [r + 1, c + 1];
  }
  for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
    if (at(kr + dr, kc + dc) === knight) return [kr + dr + 1, kc + dc + 1];
  }
  return [];
}
`,
    },
    {
      name: 'Lets pawns attack straight ahead',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  const enemy = (p) => (white ? p >= 'a' : p >= 'A' && p <= 'Z');
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c], kind = piece.toLowerCase();
      if (!enemy(piece)) continue;
      const down = kr - r, right = kc - c, a = Math.abs(down), b = Math.abs(right);
      let hit = false;
      if (kind === 'n') hit = a * b === 2;
      else if (kind === 'k') hit = Math.max(a, b) === 1;
      else if (kind === 'p') hit = b <= 1 && down === (white ? 1 : -1);
      else if ((kind !== 'b' && a * b === 0) || (kind !== 'r' && a === b)) {
        let y = r + Math.sign(down), x = c + Math.sign(right);
        while (board[y][x] === '.') { y += Math.sign(down); x += Math.sign(right); }
        hit = y === kr && x === kc;
      }
      if (hit) return [r + 1, c + 1];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Forgets that a king attacks as well',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  const enemy = (p) => (white ? p >= 'a' : p >= 'A' && p <= 'Z');
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c], kind = piece.toLowerCase();
      if (!enemy(piece)) continue;
      const down = kr - r, right = kc - c, a = Math.abs(down), b = Math.abs(right);
      let hit = false;
      if (kind === 'n') hit = a * b === 2;
      else if (kind === 'k') continue;
      else if (kind === 'p') hit = b === 1 && down === (white ? 1 : -1);
      else if ((kind !== 'b' && a * b === 0) || (kind !== 'r' && a === b)) {
        let y = r + Math.sign(down), x = c + Math.sign(right);
        while (board[y][x] === '.') { y += Math.sign(down); x += Math.sign(right); }
        hit = y === kr && x === kc;
      }
      if (hit) return [r + 1, c + 1];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Does not look at the colour',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c], kind = piece.toLowerCase();
      if (piece === '.' || piece === king) continue;
      const down = kr - r, right = kc - c, a = Math.abs(down), b = Math.abs(right);
      let hit = false;
      if (kind === 'n') hit = a * b === 2;
      else if (kind === 'k') hit = Math.max(a, b) === 1;
      else if (kind === 'p') hit = b === 1 && down === (white ? 1 : -1);
      else if ((kind !== 'b' && a * b === 0) || (kind !== 'r' && a === b)) {
        let y = r + Math.sign(down), x = c + Math.sign(right);
        while (board[y][x] === '.') { y += Math.sign(down); x += Math.sign(right); }
        hit = y === kr && x === kc;
      }
      if (hit) return [r + 1, c + 1];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Lets knights jump round the edge',
      js: `
function firstAttacker(board, white) {
  const king = white ? 'K' : 'k';
  const kr = board.findIndex((row) => row.includes(king)), kc = board[kr].indexOf(king);
  const enemy = (p) => (white ? p >= 'a' : p >= 'A' && p <= 'Z');
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c], kind = piece.toLowerCase();
      if (!enemy(piece)) continue;
      const down = kr - r, right = kc - c, a = Math.abs(down), b = Math.abs(right);
      let hit = false;
      if (kind === 'n') hit = [6, 10, 15, 17].includes(Math.abs(8 * down + right));
      else if (kind === 'k') hit = Math.max(a, b) === 1;
      else if (kind === 'p') hit = b === 1 && down === (white ? 1 : -1);
      else if ((kind !== 'b' && a * b === 0) || (kind !== 'r' && a === b)) {
        let y = r + Math.sign(down), x = c + Math.sign(right);
        while (board[y][x] === '.') { y += Math.sign(down); x += Math.sign(right); }
        hit = y === kr && x === kc;
      }
      if (hit) return [r + 1, c + 1];
    }
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking through other pieces', text: 'That rook and king stand in the same row is not enough. Every field between them has to be empty, and it does not matter whose piece is in the way.', wrong: 'Looks through the pieces in between', shows: { board: ['....k...', EMPTY, '.b......', EMPTY, '......n.', '....P.p.', '.....K..', 'r.......'], white: true } },
    { title: 'Turning the pawns round', text: 'White pawns attack towards the top. Seen from the black king they have to stand one row below him. It helps to write down one example for each colour before the sign goes into the code.', wrong: 'Turns the pawns round', shows: { board: [EMPTY, EMPTY, '....P...', '...k....', '..P.....', EMPTY, EMPTY, '......K.'], white: false } },
    { title: 'Stopping at the first attacker', text: 'Going round the king you meet the attackers in the order of the directions, not in reading order. So look at all eight lines and all jumps, and keep the earliest field.', wrong: 'Takes the first one it meets on the way round', shows: { board: ['k.......', EMPTY, '..n.n...', '..qqq...', '..qKq...', '..qqq...', EMPTY, EMPTY], white: true } },
    { title: 'Falling off the board', text: 'With one number from 0 to 63 for each field, a jump of −6 or +10 can land in a wrong row at the other edge. Work with row and column, and check that both are between 0 and 7.', wrong: 'Lets knights jump round the edge', shows: { board: ['k.....N.', '.......N', EMPTY, '....K...', EMPTY, EMPTY, EMPTY, EMPTY], white: false } },
  ],
  questions: [
    { q: 'How do I find out whether it is mate?', a: 'If the king is in check, try every move of his side and test each time whether he is still attacked. If no move helps, it is mate. With two attackers at once only a move of the king can help.' },
    { q: 'Can both kings be in check at the same time?', a: 'Not in a real game, because nobody may leave the own king attacked. Here the boards are free, so the question is asked for one king at a time.' },
    { q: 'How do fast chess programs do it?', a: 'They keep the board as 64-bit numbers, one bit for each field. The fields that a knight attacks from any place stand ready in a table, and a single AND shows whether an enemy knight is there.' },
    { q: 'What about castling and other special moves?', a: 'They don’t matter here. Castling never takes a piece, and a pawn that takes another one in passing cannot take a king that way.' },
  ],
  related: ['can-the-board-look-like-this', 'place-n-queens', 'knight-visits-every-field', 'best-move-in-noughts-and-crosses'],
}
