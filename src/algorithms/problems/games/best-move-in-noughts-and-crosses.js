const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const num = (x) => (x < 0 ? `−${-x}` : String(x))
const lineOf = (f, mark) => LINES.find((line) => line.every((i) => f[i] === mark))
const freeIn = (f) => [...f.keys()].filter((i) => f[i] === '.')
const toMove = (free) => (free % 2 ? 'X' : 'O')
const rival = (mark) => (mark === 'X' ? 'O' : 'X')

// How many boards come up from here if every game is played to its end. Equal boards are counted once and used again.
function boardsFrom(f, known = new Map()) {
  const key = f.join('')
  if (known.has(key)) return known.get(key)
  const open = freeIn(f), mark = toMove(open.length)
  let sum = 1
  if (!lineOf(f, rival(mark))) for (const i of open) { f[i] = mark; sum += boardsFrom(f, known); f[i] = '.' }
  known.set(key, sum)
  return sum
}

// The value of a board, worked out like the approach `way` does it, without drawing. looked.n counts the boards.
function valueOf(f, way, looked, low = -10, high = 10, known = new Map()) {
  if (way === 'all') { looked.n += boardsFrom(f); return valueOf(f, 'remember', { n: 0 }) }
  const key = f.join('')
  if (way === 'remember' && known.has(key)) return known.get(key)
  const open = freeIn(f), mark = toMove(open.length)
  looked.n++
  let best = mark === 'X' ? -10 : 10
  if (lineOf(f, rival(mark))) best = mark === 'O' ? open.length + 1 : -open.length - 1
  else if (!open.length) best = 0
  else for (const i of open) {
    f[i] = mark
    const value = valueOf(f, way, looked, low, high, known)
    f[i] = '.'
    if (mark === 'X') { best = Math.max(best, value); low = Math.max(low, best) } else { best = Math.min(best, value); high = Math.min(high, best) }
    if (way === 'cut' && low >= high) break
  }
  if (way === 'remember') known.set(key, best)
  return best
}

// The three approaches differ only in what they leave out, so one walk through the moves draws them all.
function* playOut(board, way) {
  const f = [...board.join('')], start = freeIn(f).length, deep = start < 5 ? 9 : start < 7 ? 2 : 1
  const cells = ['now'], kids = [[]], above = [null], depth = [0], value = [], done = [], gone = [], known = new Map(), looked = { n: 0 }, bound = new Set()
  const build = (id) => {
    const open = freeIn(f), mark = toMove(open.length)
    if (depth[id] === deep || lineOf(f, rival(mark))) return
    for (const i of open) {
      const kid = cells.push(mark + (i + 1)) - 1
      kids.push([]); above.push(id); depth.push(depth[id] + 1); kids[id].push(kid)
      f[i] = mark; build(kid); f[i] = '.'
    }
  }
  build(0)
  const leaves = kids.filter((list) => !list.length).length
  const below = (id) => { const all = [id]; for (const x of all) all.push(...kids[x]); return all }
  const draw = (at, say, id, low, high, line) => {
    const path = []
    for (let x = id; x !== null; x = above[x]) path.unshift(x)
    const shown = leaves > 8 ? kids.map((list, x) => (path.includes(x) ? list : [])) : kids, seen = new Set(shown.flat().concat(0))
    const last = id ? Number(cells[id].slice(1)) - 1 : -1, free = freeIn(f).length
    const cell = (i) => [Math.floor(i / 3), i % 3]
    return {
      at, say, vars: way === 'cut' ? { low: num(low), high: num(high) } : { mark: toMove(free), free },
      board: { rows: [0, 1, 2].map((r) => [0, 1, 2].map((c) => (f[3 * r + c] === '.' ? String(3 * r + c + 1) : f[3 * r + c]))), tone: { gone: freeIn(f).map(cell), ...(line ? { good: line.map(cell) } : last >= 0 && { now: [cell(last)] }) } },
      tree: { cells, kids: shown, notes: Object.fromEntries([...seen].filter((x) => value[x] !== undefined).map((x) => [x, num(value[x])])), tone: { kept: done.filter((x) => seen.has(x) && !path.includes(x)), gone: gone.filter((x) => seen.has(x)), now: path } },
    }
  }
  const worth = (v, free) => (v > 0 ? `${free ? `${free === 1 ? '1 field is' : `${free} fields are`} free` : 'No field is free'}, so X gets ${v}` : `${free ? `${free === 1 ? '1 field is' : `${free} fields are`} free` : 'No field is free'}, so X pays ${-v}: the value is ${num(v)}`)
  yield draw('begin', `${toMove(start)} is to move and may take ${spoken(freeIn(f).map((i) => i + 1), 'or')}. The value of a board is what X gets if both play best from there. ${way === 'all' ? 'We try all moves.' : way === 'cut' ? 'We skip what cannot matter.' : 'We remember it for each board.'}`, 0, -10, 10)
  if (way === 'cut') yield draw('begin', 'low is what X is sure of so far, high is the most that O has to allow so far. They begin at −10 and 10, beyond every real result, because nothing is certain yet.', 0, -10, 10)

  function* visit(id, low, high) {
    const open = freeIn(f), free = open.length, mark = toMove(free), mover = rival(mark), name = id ? `${mover} takes ${cells[id].slice(1)}` : '', key = f.join('')
    const forced = id && kids[above[id]].length === 1 ? ` ${mover} had no other choice, so the board before is worth the same.` : ''
    const settle = (v) => { value[id] = v; done.push(id); known.set(key, v); if (forced) value[above[id]] = v }
    if (way === 'remember' && known.has(key)) {
      settle(known.get(key)); gone.push(...below(id).slice(1))
      yield draw('known', `${name}. This board was there before, only the moves came in another order. So take the value from the memory: ${num(value[id])}.`, id, low, high)
      return value[id]
    }
    const line = lineOf(f, mover)
    if (line || !free) {
      looked.n++
      settle(line ? (mover === 'X' ? free + 1 : -free - 1) : 0)
      yield draw(line ? 'won' : 'draw', line ? `${name} and has a full line. ${worth(value[id], free)}.${forced}` : `${name}. The board is full and nobody has a line, so the value is 0.${forced}`, id, low, high, line)
      return value[id]
    }
    if (id && depth[id] === deep) {
      const before = looked.n, v = valueOf(f, way, looked, low, high, known), more = looked.n - before
      settle(v)
      const about = way !== 'cut' ? 'the value ' : v <= low ? 'at most ' : v >= high ? 'at least ' : 'the value '
      if (about.startsWith('at')) bound.add(id)
      yield draw(['move', 'choose'], `${name}. Going on from there in the same way gives ${about}${num(v)}. ${more ? `${more.toLocaleString('en')} ${more > 1 ? 'boards were' : 'board was'} looked at for it.` : 'All boards behind it were known.'}`, id, low, high)
      return v
    }
    looked.n++
    if (id) yield draw('move', `${name}. Nobody has a line yet. Now ${mark} is to move, and ${spoken(open.map((i) => i + 1))} ${free > 1 ? 'are' : 'is'} free.`, id, low, high)
    let best = mark === 'X' ? -10 : 10
    const got = []
    for (const [k, kid] of kids[id].entries()) {
      const i = open[k]
      f[i] = mark
      const v = yield* visit(kid, low, high)
      f[i] = '.'
      got.push([i + 1, v, bound.has(kid) ? (mark === 'X' ? 'at most ' : 'at least ') : ''])
      if (mark === 'X') { best = Math.max(best, v); low = Math.max(low, best) } else { best = Math.min(best, v); high = Math.min(high, best) }
      if (way === 'cut' && low >= high && k < kids[id].length - 1) {
        const skipped = kids[id].slice(k + 1)
        gone.push(...skipped.flatMap(below))
        value[id] = best; done.push(id); bound.add(id)
        yield draw('cut', mark === 'O'
          ? `Here O can hold X to ${num(best)}. X is sure of ${num(low)} with another move, so this one brings nothing better. ${spoken(skipped.map((x) => cells[x]))} ${skipped.length > 1 ? 'are' : 'is'} not tried.`
          : `Here X can already get ${num(best)}. O can hold X to ${num(high)} with another move and will not play this one. ${spoken(skipped.map((x) => cells[x]))} ${skipped.length > 1 ? 'are' : 'is'} not tried.`, id, low, high)
        return best
      }
    }
    value[id] = best; known.set(key, best)
    if (got.length > 1) {
      const same = new Set(got.map(([, v]) => v)).size === 1
      yield draw('choose', `${mark} can choose: ${got.length > 4 ? (same ? `all ${got.length} moves give ${num(best)}` : `the ${got.length} moves give ${num(best)} at ${mark === 'X' ? 'most' : 'least'}`) : spoken(got.map(([i, v, about]) => `${about}${num(v)} with ${i}`), 'or')}. ${same && !got.some((x) => x[2]) ? 'It makes no difference' : `${mark} wants the ${mark === 'X' ? 'largest' : 'smallest'} number`}, so this board is worth ${num(best)}.`, id, low, high)
    }
    done.push(id)
    return best
  }
  const all = boardsFrom(f), answer = yield* visit(0, -10, 10)
  yield draw('end', `${answer ? `If both play well, X ${answer > 0 ? 'gets' : 'pays'} ${Math.abs(answer)}` : 'If both play well, it is a draw'}. So return ${num(answer)}. ${looked.n.toLocaleString('en')} boards were looked at${looked.n < all ? `, without ${way === 'cut' ? 'skipping' : 'the memory'} it would be ${all.toLocaleString('en')}` : ''}.`, 0, -10, 10)
  return answer
}
const VIEWS = { board: { type: 'grid', label: 'the board, free fields with their numbers' }, tree: { type: 'tree', label: 'moves, below them the value of the board' } }
const search = (choose) => (board) => {
  const f = [...board.join('')]
  const go = () => {
    const open = freeIn(f), mark = toMove(open.length)
    if (lineOf(f, rival(mark))) return mark === 'O' ? open.length + 1 : -open.length - 1
    if (!open.length) return 0
    return choose(open.map((i) => { f[i] = mark; const v = go(); f[i] = '.'; return v }), mark)
  }
  return go()
}

export default {
  rank: 370,
  title: 'Best result in noughts and crosses',
  known: ['minimax', 'tic-tac-toe solver'],
  also: ['minimax algorithm tic tac toe', 'best move in tic tac toe', 'alpha beta pruning tic tac toe', 'optimal play'],
  level: 'medium',
  sections: ['backtracking'],
  tags: ['game theory', 'backtracking', 'recursion', 'memoization'],
  topics: ['stacks'],
  about: 'A board of 3 by 3 is partly filled. How does the game end if X and O both play as well as possible?',

  task: [
    'X and O play for caramels. Whoever first gets three marks in a row, a column or a diagonal is given one caramel by the loser, and one more for each field that is still free. In a draw nobody gets anything. So it pays to win early, and to lose late.',
    'You see a `board` in the middle of the game, as three rows with `X`, `O` and `.` for a free field. X made the first move, so X is to move if the number of free fields is odd, otherwise O.',
    'Both play as well as possible from here on. Return how many caramels X gets. If X has to give some away, return the number with a minus sign.',
  ],
  call: {
    name: 'caramelsForX',
    takes: { board: { type: 'string[]', label: 'Board, three rows', least: 3, upTo: 3, most: 3 } },
    gives: 'int',
    valid({ board }) {
      if (board.some((row) => !/^[XO.]{3}$/.test(row))) return 'Board: three signs in each row, X, O or . for a free field.'
      const f = [...board.join('')], x = f.filter((c) => c === 'X').length, o = f.filter((c) => c === 'O').length
      if (x - o !== 0 && x - o !== 1) return `X begins and they take turns, so there are as many X as O or one X more. Here are ${x} X and ${o} O.`
      if (lineOf(f, 'X') || lineOf(f, 'O')) return 'This game is over: somebody has three in a line.'
      if (x + o === 9) return 'This game is over: no field is free.'
    },
  },
  examples: [
    { in: { board: ['XOO', '.X.', '.XO'] }, out: 0, why: 'X has to take field 6, or O wins there. Now O must block field 4, and the last field changes nothing. That is a draw.' },
    { in: { board: ['XOX', 'X.O', '.O.'] }, out: 3, why: 'X takes field 7 and has the first column. Two fields are free, so that is 1 + 2 = 3. With field 5 X would win as well, but only at the end.' },
    { in: { board: ['XX.', '.O.', '...'] }, out: 0, why: 'O blocks field 3 and threatens field 7. Then X has to block, and so on until the board is full.' },
    { in: { board: ['...', '...', '...'] }, out: 0, why: 'On an empty board nobody can force a win.' },
  ],
  limits: [
    { is: '1 to 9 free fields', met: ({ board }) => [1, 9].includes(freeIn([...board.join('')]).length), so: 'An empty board has 255,168 different games. A computer can play through them all, but it takes a moment.' },
    { is: 'The result lies between −4 and 5', met: ({ board }) => freeIn([...board.join('')]).length > 4, so: 'X can win with the fifth mark at the earliest, when 4 fields are free. O needs the sixth mark, and then 3 are free.' },
  ],
  hints: [
    'If the next mark ends the game, you know the result. What is a board worth where two fields are free?',
    'Say you know the result behind each possible move. Which one does X choose, and which one does O?',
    'Write a function that gives the value of a board. It tries each free field, calls itself and takes the mark off again.',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board, free fields with their numbers' } },
    *steps({ board }) {
      const draw = (say, more = {}, tone = {}) => {
        const f = [...board.join('')]
        for (const [i, mark] of Object.entries(more)) f[i - 1] = mark
        const at = (fields) => fields.map((i) => [Math.floor((i - 1) / 3), (i - 1) % 3])
        return { say, board: { rows: [0, 1, 2].map((r) => [0, 1, 2].map((c) => (f[3 * r + c] === '.' ? String(3 * r + c + 1) : f[3 * r + c]))), tone: Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, at(v)])) } }
      }
      yield draw('A game in the middle. Fields 4, 6 and 7 are free. That is an odd number, so X is to move.', {}, { now: [4, 6, 7] })
      yield draw('Say X takes 4. Then O takes 6 and has the last column: O wins, and field 7 is still free.', { 4: 'X', 6: 'O' }, { bad: [3, 6, 9] })
      yield draw('The loser gives one caramel and one more for the free field. X would lose 2, so that is −2.', { 4: 'X', 6: 'O' }, { bad: [3, 6, 9], now: [7] })
      yield draw('X can do better. With 6 the column is closed, and X threatens to fill the middle row.', { 6: 'X' }, { good: [6], pair: [4, 5] })
      yield draw('O has to take 4, X gets 7. The board is full without a line: nobody pays, so the result is 0.', { 4: 'O', 6: 'X', 7: 'X' }, { kept: [4, 6, 7] })
      yield draw('Nothing better is possible for X if O plays well too. Return 0.', { 4: 'O', 6: 'X', 7: 'X' })
    },
  },
  cases: [
    { name: 'One free field, it completes a column', in: { board: ['XOX', 'OOX', 'OX.'] } },
    { name: 'O can win at once', in: { board: ['XX.', 'OO.', '.X.'] } },
    { name: 'O has to block', in: { board: ['X..', 'XO.', '...'] } },
    { name: 'X wins with the fifth mark', in: { board: ['X.X', '.O.', 'O..'] } },
    { name: 'An early win is worth more', in: { board: ['X..', 'O.X', '.O.'] } },
    { name: 'O answers the corner at the edge', in: { board: ['XO.', '...', '...'] } },
    { name: 'O answers in the far corner', in: { board: ['X..', '...', '..O'] } },
    { name: 'Two corners against the middle', in: { board: ['X..', '.O.', '..X'] } },
    { name: 'X has begun in the middle', in: { board: ['...', '.X.', '...'] } },
    { name: 'O cannot close two gaps', in: { board: ['XO.', '.XO', 'X..'] } },
  ],
  random(r) {
    for (;;) {
      const f = Array(9).fill('.'), left = r.pick([2, 3, 3, 4, 4, 5])
      for (const i of r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(left)) f[i] = toMove(freeIn(f).length)
      if (!lineOf(f, 'X') && !lineOf(f, 'O')) return { board: [0, 3, 6].map((i) => f.slice(i, i + 3).join('')) }
    }
  },

  approaches: [
    {
      id: 'all-games-to-the-end',
      name: 'Play all games to the end',
      time: 'O(k!)', space: 'O(k)',
      cost: 'k is the number of free fields. The first mark has k places, the next one k − 1 and so on. From the empty board 549,946 boards are looked at.',
      idea: [
        'The end of a game is easy to judge: somebody has a line, or the board is full. That gives a number, seen from the side of X. A plus is good for X, a minus is good for O.',
        'Go back from there. If X is to move, X picks the move with the **largest** number. If O is to move, O picks the **smallest**. So each board gets its value from the values of the boards that can follow.',
        'The function tries each free field: set the mark, ask for the value of the new board, take the mark off again. Because largest and smallest take turns, the method is called minimax.',
      ],
      right: 'With the last mark on the board the value is certain. If the values of all following boards are right, the player to move can reach the best of them and nothing better, because the other one also plays on in the best way. So the value of each board is right, from the full boards back to the given one.',
      use: 'For small games. On a board of 4 by 4 there would be far too many games.',
      views: VIEWS,
      *steps({ board }) { return yield* playOut(board, 'all') },
      code: {
        python: `
LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8),
         (0, 4, 8), (2, 4, 6)]

def caramels_for_x(board):
    fields = list("".join(board))

    def value(free):
        mark, other = ("X", "O") if free % 2 == 1 else ("O", "X")
        if any(all(fields[i] == other for i in line) for line in LINES):
            return free + 1 if other == "X" else -(free + 1)   #@ won
        if free == 0:
            return 0                                   #@ draw
        values = []
        for i in range(9):
            if fields[i] == ".":
                fields[i] = mark                       #@ move
                values.append(value(free - 1))
                fields[i] = "."
        return max(values) if mark == "X" else min(values)   #@ choose

    return value(fields.count("."))                    #@ begin end
`,
        js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]];

function caramelsForX(board) {
  const fields = [...board.join('')];

  function value(free) {
    const mark = free % 2 === 1 ? 'X' : 'O', other = mark === 'X' ? 'O' : 'X';
    if (LINES.some((line) => line.every((i) => fields[i] === other))) {
      return other === 'X' ? free + 1 : -(free + 1);   //@ won
    }
    if (free === 0) return 0;                          //@ draw
    const values = [];
    for (let i = 0; i < 9; i++) {
      if (fields[i] !== '.') continue;
      fields[i] = mark;                                //@ move
      values.push(value(free - 1));
      fields[i] = '.';
    }
    return mark === 'X' ? Math.max(...values) : Math.min(...values);   //@ choose
  }

  return value(fields.filter((x) => x === '.').length);   //@ begin end
}
`,
        java: `
class Solution {
  static final int[][] LINES = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7},
      {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

  static int caramelsForX(String[] board) {
    char[] fields = String.join("", board).toCharArray();
    int free = 0;
    for (char x : fields) if (x == '.') free++;
    return value(fields, free);                        //@ begin end
  }

  static int value(char[] fields, int free) {
    char mark = free % 2 == 1 ? 'X' : 'O', other = mark == 'X' ? 'O' : 'X';
    if (hasLine(fields, other)) {
      return other == 'X' ? free + 1 : -(free + 1);    //@ won
    }
    if (free == 0) return 0;                           //@ draw
    int best = mark == 'X' ? -10 : 10;
    for (int i = 0; i < 9; i++) {
      if (fields[i] != '.') continue;
      fields[i] = mark;                                //@ move
      int next = value(fields, free - 1);
      fields[i] = '.';
      best = mark == 'X' ? Math.max(best, next) : Math.min(best, next);   //@ choose
    }
    return best;
  }

  static boolean hasLine(char[] fields, char mark) {
    for (int[] l : LINES) {
      if (fields[l[0]] == mark && fields[l[1]] == mark && fields[l[2]] == mark) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const int LINES[8][3] = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8},
                         {0, 4, 8}, {2, 4, 6}};

bool hasLine(const string& fields, char mark) {
  for (const auto& l : LINES) {
    if (fields[l[0]] == mark && fields[l[1]] == mark && fields[l[2]] == mark) return true;
  }
  return false;
}

int value(string& fields, int free) {
  char mark = free % 2 == 1 ? 'X' : 'O', other = mark == 'X' ? 'O' : 'X';
  if (hasLine(fields, other)) {
    return other == 'X' ? free + 1 : -(free + 1);      //@ won
  }
  if (free == 0) return 0;                             //@ draw
  int best = mark == 'X' ? -10 : 10;
  for (int i = 0; i < 9; i++) {
    if (fields[i] != '.') continue;
    fields[i] = mark;                                  //@ move
    int next = value(fields, free - 1);
    fields[i] = '.';
    best = mark == 'X' ? max(best, next) : min(best, next);   //@ choose
  }
  return best;
}

int caramelsForX(const vector<string>& board) {
  string fields = board[0] + board[1] + board[2];
  return value(fields, count(fields.begin(), fields.end(), '.'));   //@ begin end
}
`,
      },
    },
    {
      id: 'skip-what-cannot-matter',
      name: 'Skip moves that cannot matter any more',
      time: 'O(k!)', space: 'O(k)',
      cost: 'With an unlucky order of moves nothing is saved, so the bound stays. In practice it helps a lot: from the empty board 20,866 boards are looked at and not 549,946.',
      idea: [
        'Carry two numbers along. `low` is what X is sure of so far by some other move, `high` is the most that O has to allow so far.',
        'Say X is sure of 0. Now X tries another field, and O has an answer there that gives 0. O can choose this answer, so the new field can never bring X more than 0. Whether O has something even better does not matter, X will not go there for a gain. So the other answers of O are skipped.',
        'In general: as soon as `low` is as large as `high`, one of the two will keep the game away from this board, and the rest of its moves can be left out.',
      ],
      right: 'A skipped move could only make the board more extreme in the direction that is already bad for the player who decides whether to go there. That player has a move that is at least as good. So the largest and the smallest number further up stay the same, and so does the result.',
      use: 'For larger games such as draughts or chess, where nobody can look at everything. It helps most if good moves are tried first. The name to look for is alpha-beta pruning.',
      views: VIEWS,
      *steps({ board }) { return yield* playOut(board, 'cut') },
      code: {
        python: `
LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8),
         (0, 4, 8), (2, 4, 6)]

def caramels_for_x(board):
    fields = list("".join(board))

    def value(free, low, high):
        mark, other = ("X", "O") if free % 2 == 1 else ("O", "X")
        if any(all(fields[i] == other for i in line) for line in LINES):
            return free + 1 if other == "X" else -(free + 1)   #@ won
        if free == 0:
            return 0                                   #@ draw
        for i in range(9):
            if fields[i] != ".":
                continue
            fields[i] = mark                           #@ move
            following = value(free - 1, low, high)
            fields[i] = "."
            if mark == "X":
                low = max(low, following)
            else:
                high = min(high, following)
            if low >= high:
                break                                  #@ cut
        return low if mark == "X" else high            #@ choose

    return value(fields.count("."), -10, 10)           #@ begin end
`,
        js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]];

function caramelsForX(board) {
  const fields = [...board.join('')];

  function value(free, low, high) {
    const mark = free % 2 === 1 ? 'X' : 'O', other = mark === 'X' ? 'O' : 'X';
    if (LINES.some((line) => line.every((i) => fields[i] === other))) {
      return other === 'X' ? free + 1 : -(free + 1);   //@ won
    }
    if (free === 0) return 0;                          //@ draw
    for (let i = 0; i < 9; i++) {
      if (fields[i] !== '.') continue;
      fields[i] = mark;                                //@ move
      const next = value(free - 1, low, high);
      fields[i] = '.';
      if (mark === 'X') low = Math.max(low, next);
      else high = Math.min(high, next);
      if (low >= high) break;                          //@ cut
    }
    return mark === 'X' ? low : high;                  //@ choose
  }

  return value(fields.filter((x) => x === '.').length, -10, 10);   //@ begin end
}
`,
        java: `
class Solution {
  static final int[][] LINES = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7},
      {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

  static int caramelsForX(String[] board) {
    char[] fields = String.join("", board).toCharArray();
    int free = 0;
    for (char x : fields) if (x == '.') free++;
    return value(fields, free, -10, 10);               //@ begin end
  }

  static int value(char[] fields, int free, int low, int high) {
    char mark = free % 2 == 1 ? 'X' : 'O', other = mark == 'X' ? 'O' : 'X';
    if (hasLine(fields, other)) {
      return other == 'X' ? free + 1 : -(free + 1);    //@ won
    }
    if (free == 0) return 0;                           //@ draw
    for (int i = 0; i < 9; i++) {
      if (fields[i] != '.') continue;
      fields[i] = mark;                                //@ move
      int next = value(fields, free - 1, low, high);
      fields[i] = '.';
      if (mark == 'X') low = Math.max(low, next);
      else high = Math.min(high, next);
      if (low >= high) break;                          //@ cut
    }
    return mark == 'X' ? low : high;                   //@ choose
  }

  static boolean hasLine(char[] fields, char mark) {
    for (int[] l : LINES) {
      if (fields[l[0]] == mark && fields[l[1]] == mark && fields[l[2]] == mark) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const int LINES[8][3] = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8},
                         {0, 4, 8}, {2, 4, 6}};

bool hasLine(const string& fields, char mark) {
  for (const auto& l : LINES) {
    if (fields[l[0]] == mark && fields[l[1]] == mark && fields[l[2]] == mark) return true;
  }
  return false;
}

int value(string& fields, int free, int low, int high) {
  char mark = free % 2 == 1 ? 'X' : 'O', other = mark == 'X' ? 'O' : 'X';
  if (hasLine(fields, other)) {
    return other == 'X' ? free + 1 : -(free + 1);      //@ won
  }
  if (free == 0) return 0;                             //@ draw
  for (int i = 0; i < 9; i++) {
    if (fields[i] != '.') continue;
    fields[i] = mark;                                  //@ move
    int next = value(fields, free - 1, low, high);
    fields[i] = '.';
    if (mark == 'X') low = max(low, next);
    else high = min(high, next);
    if (low >= high) break;                            //@ cut
  }
  return mark == 'X' ? low : high;                     //@ choose
}

int caramelsForX(const vector<string>& board) {
  string fields = board[0] + board[1] + board[2];
  return value(fields, count(fields.begin(), fields.end(), '.'), -10, 10);   //@ begin end
}
`,
      },
    },
    {
      id: 'remember-each-board',
      name: 'Remember the value of each board',
      time: 'O(k · 3ᵏ)', space: 'O(3ᵏ)',
      cost: 'Each of the k free fields ends up free, X or O, so there are at most 3ᵏ boards, and each tries up to k moves. From the empty board only 5,478 different boards come up.',
      idea: [
        'The value of a board depends only on the marks, not on the order in which they were set. X on 4, O on 6, X on 7 is the same board as X on 7, O on 6, X on 4.',
        'So write the value of each finished board into a map, with the nine signs as the key. If a board comes up again, read its value there and go on.',
      ],
      right: 'Two games that lead to the same marks have the same free fields, the same player to move and the same games ahead of them. So their value is the same, and it does no harm to work it out only once.',
      use: 'For games in which many orders of moves meet again. With 9 fields the whole game fits into memory; for larger ones it is combined with skipping.',
      views: VIEWS,
      *steps({ board }) { return yield* playOut(board, 'remember') },
      code: {
        python: `
LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8),
         (0, 4, 8), (2, 4, 6)]

def caramels_for_x(board):
    known = {}

    def value(fields):
        if fields in known:
            return known[fields]                       #@ known
        free = fields.count(".")
        mark, other = ("X", "O") if free % 2 == 1 else ("O", "X")
        if any(all(fields[i] == other for i in line) for line in LINES):
            best = free + 1 if other == "X" else -(free + 1)   #@ won
        elif free == 0:
            best = 0                                   #@ draw
        else:
            values = []
            for i in range(9):
                if fields[i] == ".":
                    values.append(value(fields[:i] + mark + fields[i + 1:]))   #@ move
            best = max(values) if mark == "X" else min(values)   #@ choose
        known[fields] = best
        return best

    return value("".join(board))                       #@ begin end
`,
        js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]];

function caramelsForX(board) {
  const known = new Map();

  function value(fields) {
    if (known.has(fields)) return known.get(fields);   //@ known
    const free = fields.split('.').length - 1;
    const mark = free % 2 === 1 ? 'X' : 'O', other = mark === 'X' ? 'O' : 'X';
    let best = mark === 'X' ? -10 : 10;
    if (LINES.some((line) => line.every((i) => fields[i] === other))) {
      best = other === 'X' ? free + 1 : -(free + 1);   //@ won
    } else if (free === 0) {
      best = 0;                                        //@ draw
    } else {
      for (let i = 0; i < 9; i++) {
        if (fields[i] !== '.') continue;
        const next = value(fields.slice(0, i) + mark + fields.slice(i + 1));   //@ move
        best = mark === 'X' ? Math.max(best, next) : Math.min(best, next);   //@ choose
      }
    }
    known.set(fields, best);
    return best;
  }

  return value(board.join(''));                        //@ begin end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] LINES = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7},
      {2, 5, 8}, {0, 4, 8}, {2, 4, 6}};

  static int caramelsForX(String[] board) {
    return value(String.join("", board), new HashMap<>());   //@ begin end
  }

  static int value(String fields, Map<String, Integer> known) {
    if (known.containsKey(fields)) return known.get(fields);   //@ known
    int free = 0;
    for (char x : fields.toCharArray()) if (x == '.') free++;
    char mark = free % 2 == 1 ? 'X' : 'O', other = mark == 'X' ? 'O' : 'X';
    int best = mark == 'X' ? -10 : 10;
    if (hasLine(fields, other)) {
      best = other == 'X' ? free + 1 : -(free + 1);    //@ won
    } else if (free == 0) {
      best = 0;                                        //@ draw
    } else {
      for (int i = 0; i < 9; i++) {
        if (fields.charAt(i) != '.') continue;
        String after = fields.substring(0, i) + mark + fields.substring(i + 1);   //@ move
        int next = value(after, known);
        best = mark == 'X' ? Math.max(best, next) : Math.min(best, next);   //@ choose
      }
    }
    known.put(fields, best);
    return best;
  }

  static boolean hasLine(String f, char mark) {
    for (int[] l : LINES) {
      boolean full = true;
      for (int i : l) if (f.charAt(i) != mark) full = false;
      if (full) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

const int LINES[8][3] = {{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8},
                         {0, 4, 8}, {2, 4, 6}};

bool hasLine(const string& fields, char mark) {
  for (const auto& l : LINES) {
    if (fields[l[0]] == mark && fields[l[1]] == mark && fields[l[2]] == mark) return true;
  }
  return false;
}

int value(string& fields, unordered_map<string, int>& known) {
  if (known.count(fields)) return known[fields];       //@ known
  int free = count(fields.begin(), fields.end(), '.');
  char mark = free % 2 == 1 ? 'X' : 'O', other = mark == 'X' ? 'O' : 'X';
  int best = mark == 'X' ? -10 : 10;
  if (hasLine(fields, other)) {
    best = other == 'X' ? free + 1 : -(free + 1);      //@ won
  } else if (free == 0) {
    best = 0;                                          //@ draw
  } else {
    for (int i = 0; i < 9; i++) {
      if (fields[i] != '.') continue;
      fields[i] = mark;                                //@ move
      int next = value(fields, known);
      fields[i] = '.';
      best = mark == 'X' ? max(best, next) : min(best, next);   //@ choose
    }
  }
  known[fields] = best;
  return best;
}

int caramelsForX(const vector<string>& board) {
  unordered_map<string, int> known;
  string fields = board[0] + board[1] + board[2];
  return value(fields, known);                         //@ begin end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets O look for the largest number as well',
      js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function caramelsForX(board) {
  const f = [...board.join('')], known = new Map();
  const value = () => {
    const key = f.join('');
    if (known.has(key)) return known.get(key);
    const free = f.filter((x) => x === '.').length, mark = free % 2 ? 'X' : 'O', other = mark === 'X' ? 'O' : 'X';
    let best = -10;
    if (LINES.some((l) => l.every((i) => f[i] === other))) best = other === 'X' ? free + 1 : -free - 1;
    else if (!free) best = 0;
    else for (let i = 0; i < 9; i++) if (f[i] === '.') { f[i] = mark; best = Math.max(best, value()); f[i] = '.'; }
    known.set(key, best);
    return best;
  };
  return value();
}
`,
    },
    {
      name: 'Takes the first move that wins, not the earliest win',
      js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function caramelsForX(board) {
  const f = [...board.join('')], known = new Map();
  const value = () => {
    const key = f.join('');
    if (known.has(key)) return known.get(key);
    const free = f.filter((x) => x === '.').length, mark = free % 2 ? 'X' : 'O', other = mark === 'X' ? 'O' : 'X', sign = mark === 'X' ? 1 : -1;
    let best = null;
    if (LINES.some((l) => l.every((i) => f[i] === other))) best = other === 'X' ? free + 1 : -free - 1;
    else if (!free) best = 0;
    else for (let i = 0; i < 9; i++) if (f[i] === '.') {
      f[i] = mark; const v = value(); f[i] = '.';
      if (best === null || Math.sign(v) * sign > Math.sign(best) * sign) best = v;
    }
    known.set(key, best);
    return best;
  };
  return value();
}
`,
    },
    {
      name: 'Always takes the first free field',
      js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function caramelsForX(board) {
  const f = [...board.join('')];
  let free = f.filter((x) => x === '.').length;
  while (free) {
    const mark = free % 2 ? 'X' : 'O';
    f[f.indexOf('.')] = mark;
    free--;
    if (LINES.some((l) => l.every((i) => f[i] === mark))) return mark === 'X' ? free + 1 : -free - 1;
  }
  return 0;
}
`,
    },
    {
      name: 'Wins or blocks if possible, but does not look further ahead',
      js: `
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function caramelsForX(board) {
  const f = [...board.join('')];
  let free = f.filter((x) => x === '.').length;
  const gap = (mark) => {
    for (const l of LINES) {
      const open = l.filter((i) => f[i] === '.');
      if (open.length === 1 && l.filter((i) => f[i] === mark).length === 2) return open[0];
    }
    return -1;
  };
  while (free) {
    const mark = free % 2 ? 'X' : 'O', other = mark === 'X' ? 'O' : 'X';
    const win = gap(mark), block = gap(other);
    f[win >= 0 ? win : block >= 0 ? block : f[4] === '.' ? 4 : f.indexOf('.')] = mark;
    free--;
    if (win >= 0) return mark === 'X' ? free + 1 : -free - 1;
  }
  return 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting both players pull in the same direction', text: 'The number counts for X. O wants it to be small. If O also takes the largest one, O plays as if to help X, and the result is too good.', wrong: 'Lets O look for the largest number as well', shows: { board: ['XOO', '.X.', '.XO'] } },
    { title: 'Being content with any win', text: 'A win now can be worth more than a win later. So compare the numbers of all moves, and do not stop at the first one that is above 0.', wrong: 'Takes the first move that wins, not the earliest win', shows: { board: ['XOX', 'X.O', '.O.'] } },
    { title: 'Using rules of thumb', text: 'Win if you can, block if you must, otherwise take the middle: that is how many people play. But a move that makes two threats at once is not found that way, and it wins games.', wrong: 'Wins or blocks if possible, but does not look further ahead', shows: { board: ['XO.', '...', '...'] } },
    { title: 'Leaving the mark on the board', text: 'After each try the field has to be free again before the next one is tested. If this line is missing, the later moves are judged on a board that is too full.' },
  ],
  questions: [
    { q: 'What does minimax mean?', a: 'One player wants the largest value, the maximum, the other one the smallest, the minimum. On the way back from the end of the game the two take turns. The value found this way is what both can force.' },
    { q: 'How do I get the best move and not only the result?', a: 'Try each move of the first level and remember the one whose value is the best. All deeper levels stay as they are.' },
    { q: 'Is noughts and crosses always a draw?', a: 'If both play without a mistake, yes. That is the result for the empty board. If X begins in a corner and O answers anywhere but in the middle, X can force a win.' },
    { q: 'Why does a chess program not do the same?', a: 'It does, but it cannot reach the end of the game. So it stops after some moves and estimates the value of the position there. All the rest, largest and smallest in turn and skipping, is the same.' },
    { q: 'Can boards be saved by turning them?', a: 'Yes. A board that is turned or mirrored has the same value. If you always store the smallest of its eight forms, only 765 of the 5,478 boards are left.' },
  ],
  related: ['who-has-won-in-noughts-and-crosses', 'take-from-either-end', 'place-n-queens'],
}
