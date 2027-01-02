const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const SIDES = ['side 1', 'side 2', 'side 3', 'side 4']
const turnOf = (size, f) => (f % size) * size + size - 1 - Math.floor(f / size)
const aroundOf = (size, f) => [f >= size ? f - size : -1, f % size ? f - 1 : -1, f % size < size - 1 ? f + 1 : -1, f < size * (size - 1) ? f + size : -1].filter((x) => x >= 0)
const sidesOf = (size, board) => {
  const all = [board.join('')]
  for (let side = 1, now = board; side < 4; side++) {
    const turned = []
    now.forEach((piece, f) => { turned[turnOf(size, f)] = piece })
    all.push(turned.join(''))
    now = turned
  }
  return all
}
const least = (xs) => xs.reduce((a, b) => (b < a ? b : a))

/** All positions of a small game: the board, what was taken, who is next, and whether it was there before. */
const follow = (size, moves) => {
  const board = Array(size * size).fill('.'), seen = new Set([board.join('') + 'X'])
  return moves.map((field, i) => {
    const who = 'XO'[i % 2], next = 'OX'[i % 2], taken = field < 0 ? [] : aroundOf(size, field).filter((f) => board[f] === next)
    if (field >= 0) board[field] = who
    for (const f of taken) board[f] = '.'
    const texts = sidesOf(size, board), key = least(texts) + next, old = seen.has(key)
    seen.add(key)
    return { field, who, next, taken, board: [...board], texts, key, old }
  })
}
/** Small numbers for the pictures, chosen so that no two different boards of this game agree by chance. */
const smallNumbers = (size, game) => {
  for (let seed = 1; ; seed++) {
    let x = seed * 7919
    const own = range(0, 2 * size * size).map(() => { x = (x * 48271) % 2147483647; return 1 + (x % 255) })
    const marks = (piece, f) => { const to = [f]; while (to.length < 4) to.push(turnOf(size, to.at(-1))); return to.map((t) => own[(piece === 'X' ? 0 : size * size) + t]) }
    const sums = game.map(({ board }) => board.reduce((sides, piece, f) => (piece === '.' ? sides : marks(piece, f).map((m, i) => m ^ sides[i])), [0, 0, 0, 0]))
    const names = new Map([[0, '.'.repeat(size * size)]])
    if (game.every(({ texts }, i) => { const name = least(sums[i]), text = least(texts), known = names.get(name) ?? text; names.set(name, known); return known === text })) return { marks, sums }
  }
}
const moveText = ({ field, who, next, taken }) => (field < 0 ? `${who} passes` : `${who} comes to field ${field}${taken.length ? ` and takes the ${next} from ${list(taken)}` : ''}`)
const boardView = (size, { board, field, taken }, tone = true) => ({ rows: range(0, size).map((r) => board.slice(r * size, r * size + size).map((p) => (p === '.' ? '' : p))), tone: tone ? { ...(field >= 0 ? { now: [[Math.floor(field / size), field % size]] } : {}), ...(taken.length ? { bad: taken.map((f) => [Math.floor(f / size), f % size]) } : {}) } : {} })
const blank = (size) => ({ board: Array(size * size).fill('.'), field: -1, taken: [] })

/** A game in which every piece comes to an empty field. `next` proposes a field, or -1 for a pass. */
const play = (size, count, next) => {
  const board = new Int8Array(size * size).fill(-1), moves = []
  for (let i = 0; i < count; i++) {
    let field = -1
    for (let tries = 0; tries < 60; tries++) {
      const f = next(i)
      if (f < 0) break
      if (board[f] < 0) { field = f; break }
    }
    if (field >= 0) {
      board[field] = i % 2
      for (const f of aroundOf(size, field)) if (board[f] === 1 - (i % 2)) board[f] = -1
    }
    moves.push(field)
  }
  return { size, moves }
}
const big = (n) => (n > 2000 ? 80 : 6)
/** How far a field lies from the edge, and a wide ring of crosses along it. It looks the same from all sides. */
const depth = (size, f) => Math.min(f % size, size - 1 - (f % size), Math.floor(f / size), size - 1 - Math.floor(f / size))
const ringOf = (size) => range(0, size * size).filter((f) => depth(size, f) < size / 5 - 0.5)
/** First crosses come to all these fields while the rings pass, then the game begins. */
const after = (crowd, next) => (i) => (i < 2 * crowd.length ? (i % 2 ? -1 : crowd[i / 2]) : next())

const NEAR = {
  python: `
def neighbours(size):
    around = [[] for _ in range(size * size)]
    for field in range(size * size):
        if field % size > 0:
            around[field].append(field - 1)
            around[field - 1].append(field)
        if field >= size:
            around[field].append(field - size)
            around[field - size].append(field)
    return around
`,
  js: `
function neighbours(size) {
  const around = Array.from({ length: size * size }, () => []);
  for (let field = 0; field < size * size; field++) {
    if (field % size > 0) {
      around[field].push(field - 1);
      around[field - 1].push(field);
    }
    if (field >= size) {
      around[field].push(field - size);
      around[field - size].push(field);
    }
  }
  return around;
}
`,
  java: `
  static int[][] neighbours(int size) {
    int[][] around = new int[size * size][];
    for (int field = 0; field < size * size; field++) {
      int[] found = new int[4];
      int many = 0;
      if (field % size > 0) found[many++] = field - 1;
      if (field % size < size - 1) found[many++] = field + 1;
      if (field >= size) found[many++] = field - size;
      if (field < size * (size - 1)) found[many++] = field + size;
      around[field] = Arrays.copyOf(found, many);
    }
    return around;
  }
`,
  cpp: `
vector<vector<int>> neighbours(int size) {
  vector<vector<int>> around(size * size);
  for (int field = 0; field < size * size; field++) {
    if (field % size > 0) {
      around[field].push_back(field - 1);
      around[field - 1].push_back(field);
    }
    if (field >= size) {
      around[field].push_back(field - size);
      around[field - size].push_back(field);
    }
  }
  return around;
}
`,
}
const MARKS = {
  python: `
def four_sides(size):
    turned = [field % size * size + size - 1 - field // size
              for field in range(size * size)]
    marks = []
    for _ in range(2):
        sides = [[getrandbits(64) for _ in range(size * size)]]
        for _ in range(3):
            sides.append([sides[-1][field] for field in turned])
        marks.append(list(zip(*sides)))
    return marks
`,
  js: `
// Numbers of 64 bits in two halves: for each piece and field four upper and four lower ones
function fourSides(size) {
  const fields = size * size, marks = new Int32Array(2 * fields * 8);
  const own = new Int32Array(4 * fields).map(() => Math.random() * 2 ** 32);
  for (let piece = 0; piece < 2; piece++) {
    for (let field = 0; field < fields; field++) {
      for (let side = 0, to = field; side < 4; side++) {
        const at = (piece * fields + field) * 8 + side;
        marks[at] = own[(piece * fields + to) * 2];
        marks[at + 4] = own[(piece * fields + to) * 2 + 1];
        to = (to % size) * size + size - 1 - Math.floor(to / size);
      }
    }
  }
  return marks;
}

// Sets take whole numbers up to 53 bits, so the upper 11 bits choose one of many sets
function wasThere(seen, who, sides) {
  let side = 0;
  for (let i = 1; i < 4; i++) {
    const less = sides[i] - sides[side] || sides[i + 4] - sides[side + 4];
    if (less < 0) side = i;
  }
  const high = sides[side] >>> 0, low = sides[side + 4] >>> 0;
  const set = seen[who * 2048 + (high >>> 21)], key = (high % 2 ** 21) * 2 ** 32 + low;
  const old = set.has(key);
  set.add(key);
  return old;
}
`,
  java: `
  static long[][] fourSides(int size) {
    SplittableRandom random = new SplittableRandom();
    int fields = size * size;
    long[][] marks = new long[2][4 * fields];
    for (long[] mark : marks) {
      for (int field = 0; field < fields; field++) {
        long number = random.nextLong();
        for (int side = 0, to = field; side < 4; side++) {
          mark[4 * to + side] = number;
          to = size * (size - 1 - to % size) + to / size;
        }
      }
    }
    return marks;
  }
`,
  cpp: `
using Sides = array<unsigned long long, 4>;

vector<vector<Sides>> fourSides(int size) {
  mt19937_64 random(random_device{}());
  vector<vector<Sides>> marks(2, vector<Sides>(size * size));
  for (auto& mark : marks) {
    for (int field = 0; field < size * size; field++) {
      const unsigned long long number = random();
      for (int side = 0, to = field; side < 4; side++) {
        mark[to][side] = number;
        to = size * (size - 1 - to % size) + to / size;
      }
    }
  }
  return marks;
}
`,
}
/** The exact slow answer with one place changed, for the wrong answers. */
const slip = ({ near = "[f >= size ? f - size : -1, f % size ? f - 1 : -1, f % size < size - 1 ? f + 1 : -1, f + size]", take = "if (board[g] === 'OX'[who]) board[g] = '.';", views = 'for (let i = 0; i < 3; i++) { now = turn(now); all.push(now.join(\'\')); }', text = 'all.sort()[0] + who', start = 'seen.add(key(0));' } = {}) => `
function seenBefore(size, moves) {
  if (moves.length > 20000) return '';
  const board = new Array(size * size).fill('.'), seen = new Set();
  const turn = (b) => b.map((_, f) => b[(f % size) * size + size - 1 - Math.floor(f / size)]);
  const mirror = (b) => b.map((_, f) => b[f - (f % size) + size - 1 - (f % size)]);
  const near = (f) => ${near};
  const key = (who) => {
    let now = board;
    const all = [now.join('')];
    ${views}
    return ${text};
  };
  ${start}
  let who = 0, answer = '';
  for (const f of moves) {
    if (f >= 0) {
      board[f] = 'XO'[who];
      for (const g of near(f)) { ${take} }
    }
    who = 1 - who;
    const now = key(who);
    answer += seen.has(now) ? '1' : '0';
    seen.add(now);
  }
  return answer;
}
`

export default {
  rank: 27015,
  title: 'Equal boards in a game of a million moves',
  also: ['zobrist hashing', 'incremental board hash', 'repetition detection', 'superko check', 'canonical form under rotation', 'transposition table key'],
  level: 'very hard',
  sections: ['hashing'],
  parts: { bits: 'xor-with-more', hashing: 'random-fingerprints' },
  tags: ['randomness', 'hash set', 'bit tricks', 'matrix', 'simulation'],
  topics: ['hash-tables'],
  time: 2000,
  about: 'After each move of a long game: was there ever an equal position before, seen from any of the four sides of the board?',

  task: [
    'Two players put pieces on a square board of `size` rows and `size` columns, in turn. The first one has the crosses, the second one the rings. `moves` holds the field of each new piece. The fields count from 0, row by row. A new piece takes all pieces of the other player away that lie directly above, below, left or right of it. A move of -1 means that the player passes and nothing changes.',
    'A position is the board together with the player who is next. Two positions are equal if the same player is next and both boards look the same from some of the four sides of the table. Mirrored boards are not equal.',
    'Return a text with one letter for each move: `1` if an equal position was there at any time before, otherwise `0`. The empty board at the start counts too. Each piece comes to an empty field.',
  ],
  call: {
    name: 'seenBefore',
    takes: {
      size: { type: 'int', label: 'Rows and columns', min: 1, max: 80, most: 3 },
      moves: { type: 'int[]', label: 'Field of each move, -1 to pass', min: -1, max: 6399, least: 1, upTo: 1000000, most: 9 },
    },
    gives: 'string',
    valid: ({ size, moves }) => {
      const board = new Int8Array(size * size).fill(-1)
      for (const [i, field] of moves.entries()) {
        if (field >= size * size) return `The fields go from 0 to ${size * size - 1}.`
        if (field < 0) continue
        if (board[field] >= 0) return `Move ${i + 1} goes to field ${field}, but a piece lies there.`
        board[field] = i % 2
        for (const f of aroundOf(size, field)) if (board[f] === 1 - (i % 2)) board[f] = -1
      }
    },
  },
  examples: [
    { in: { size: 3, moves: [0, 5, 2, 1, 2, 3] }, out: '000010', why: 'After the fifth move a single cross lies in a corner and rings are next, as after the first move. The boards differ only by a quarter turn. The last position is the mirror image of the second one, and that does not count.' },
    { in: { size: 2, moves: [-1, -1, 3, -1, -1] }, out: '01001', why: 'After two passes the board is empty and crosses are next, as at the start. After the fourth move the board is the one from the third, but the other player is next.' },
  ],
  limits: [
    { is: '1 to 1,000,000 moves', so: 'Comparing each position with all earlier ones would make 500 billion pairs.' },
    { is: 'A board of 1 to 80 rows and columns', so: 'Up to 6,400 fields. Keeping all boards takes gigabytes, and looking at a whole board from four sides after each move makes 26 billion looks.' },
  ],
  hints: [
    'A move changes one field and takes four pieces at most. All the other fields stay as they were. So look for something short that stands for the whole board and that you can mend after a small change.',
    'Give each pair of piece and field a large random number. Which operation joins them so that the order does not matter and a piece that is taken away can be removed again?',
    'You never need to turn the board. Seen from another side, a piece only lies on another field. So four numbers, one for each side, tell everything, and the smallest of them is the same for all turned boards.',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'board', look: 'board' }, answer: { type: 'row', label: 'there before? one letter for each move', index: false } },
    *steps({ size, moves }) {
      const game = follow(size, moves)
      const show = (say, i, tone = {}) => ({ say, board: i < 0 ? boardView(size, blank(size)) : boardView(size, game[i]), answer: { cells: moves.map((_, k) => (k <= i ? (game[k].old ? '1' : '0') : '')), tone } })
      yield show('The fields of this board are 0 to 8, row by row. Crosses begin. The empty board counts as a position too.', -1)
      yield show('X comes to field 0. This position is new.', 0)
      yield show('O comes to field 5. The pieces do not touch, so nothing is taken.', 1)
      yield show('X on field 2 takes the O from field 5 below it.', 2)
      yield show('O on field 1 takes both crosses beside it.', 3)
      yield show('X on field 2 takes the O. Now a lone X lies in a corner and O is next. Turn the board, and it is the one after the first move.', 4, { good: [0, 4] })
      yield show('O on field 3. This is the mirror image of the board after move 2. No turn makes one out of the other, so it is new.', 5, { bad: [1, 5] })
    },
  },
  hidden: [
    { name: 'One pass and nothing else', in: { size: 1, moves: [-1] }, breaks: 'Looking at the board alone. It is as empty as at the start, but now rings are next, and that is new.', catches: ['Forgets whose turn it is'] },
    { name: 'A single field', in: { size: 1, moves: [0, -1, -1, -1] }, breaks: 'Leaving out whose turn it is. The board stays the same after the first move, and yet the second position is new.', catches: ['Forgets whose turn it is'] },
    { name: 'Nobody wants to begin', in: { size: 2, moves: [-1, -1, -1] }, breaks: 'Starting with an empty memory. The board before the first move is a position as well.', catches: ['Forgets the empty board at the start'] },
    { name: 'From corner to corner', in: { size: 3, moves: [0, 1, 2, 5, 8] }, breaks: 'Comparing the boards only as they lie. A lone piece in any corner is the same position.', catches: ['Looks from one side only'] },
    { name: 'The mirror image', in: { size: 3, moves: [1, 6, 7, 8, 7, 0] }, breaks: 'Counting mirrored boards as equal. Nobody can walk round the table and see the mirror image.', catches: ['Takes mirrored boards for equal'] },
    { name: 'End of a row', in: { size: 3, moves: [2, 3, 6, 5, 3] }, breaks: 'Taking field 3 for a neighbour of field 2. It lies at the beginning of the next row.', catches: ['Takes pieces round the edge'] },
    { name: 'Four at one blow', in: { size: 3, moves: [1, -1, 3, -1, 5, -1, 7, 4, 1] }, breaks: 'Forgetting to take pieces away, or taking only one. The ring in the middle takes four crosses, and the last cross is as alone as the first.', catches: ['Leaves the taken pieces on the board'] },
    { name: 'Cross or ring', in: { size: 3, moves: [7, 1, 5, 6, 3] }, breaks: 'Giving a cross and a ring on the same field the same number. At the end the same fields are taken as after move 3, seen from another side, but not by the same players.', catches: ['The same number for cross and ring'] },
    { name: 'Two thousand moves on a small board', size: 2000, make: (r, n) => play(6, n, () => (r.chance(0.05) ? -1 : r.pick([8, 9, 13, 14, 15, 16, 19, 20, 21, 22, 26, 27]))), breaks: 'Any slip with sides, turns or taken pieces. On a few fields of a small board positions come back again and again.', catches: ['Looks from one side only', 'Takes mirrored boards for equal', 'The same number for cross and ring'] },
    { name: 'Largest size, by chance', size: 1000000, make: 'random', breaks: 'Looking at all 6,400 fields after each move. Only one to five of them have changed.', catches: ['each-board-as-a-text', 'one-number-for-a-board', 'Numbers of 30 bits'] },
    { name: 'Largest size, one piece walks in a ring', size: 1000000, make: (r, n) => { const size = big(n), crowd = ringOf(size), inside = (f) => depth(size, f) > Math.floor(size / 5); let at = -1; return play(size, n, after(crowd, () => (at = r.pick(at < 0 ? range(0, size * size).filter(inside) : aroundOf(size, at).filter(inside))))) }, want: ({ size, moves }) => { const seen = new Set(), calm = moves.lastIndexOf(-1); return moves.map((f, i) => { if (i <= calm) return '0'; const all = [f]; while (all.length < 4) all.push(turnOf(size, all.at(-1))); const key = Math.min(...all) * 2 + (i % 2), old = seen.has(key); seen.add(key); return old ? '1' : '0' }).join('') }, breaks: 'Going through all pieces after each move. More than 4,000 crosses lie still, and a single piece walks between them.', catches: ['each-board-as-a-text', 'one-number-for-a-board'] },
    { name: 'Largest size, a fight in the middle', size: 1000000, make: (r, n) => { const size = big(n), half = size / 2, wide = n > 2000 ? 2 : 1; return play(size, n, after(ringOf(size), () => (r.chance(0.01) ? -1 : (half - wide + r.int(0, 2 * wide - 1)) * size + half - wide + r.int(0, 2 * wide - 1)))) }, breaks: 'Skipping the look from four sides because it is hardly ever needed. In the middle of the board turned positions are common.', catches: ['each-board-as-a-text', 'one-number-for-a-board'] },
    { name: 'Largest size, many passes', size: 1000000, make: (r, n) => { const size = big(n); return play(size, n, () => (r.chance(0.2) ? -1 : r.int(0, size * size - 1))) }, breaks: 'Short random numbers. Among nearly a million positions some differ and still get the same number.', catches: ['each-board-as-a-text', 'one-number-for-a-board', 'Numbers of 30 bits'] },
    { name: 'Largest size, only the last rows', size: 1000000, make: (r, n) => { const size = big(n), line = size * Math.floor(size * 2 / 3); return play(size, n, after(range(0, line), () => r.int(line, size * size - 1))) }, breaks: 'Hoping that short numbers are enough because most of the board never changes. What counts is how many positions there are.', catches: ['each-board-as-a-text', 'one-number-for-a-board', 'Numbers of 30 bits'] },
  ],
  random: (r, n) => {
    const size = n ? big(n) : r.int(1, 3)
    return play(size, n ?? r.int(1, 9), () => (!n && r.chance(0.15) ? -1 : r.int(0, size * size - 1)))
  },

  approaches: [
    {
      id: 'each-board-as-a-text',
      name: 'Write down each board from four sides',
      time: 'O(m · s²)', space: 'O(m · s²)', growth: false,
      cost: 'm is the number of moves and s the size. After each move all s · s fields are written down four times, and one of the texts is kept. 2,000 moves on a board of 6 by 6 make about 300,000 letters.',
      idea: [
        'Make the move. Then write the board as one text, row by row, and do the same for the board turned by a quarter, a half and three quarters.',
        'Of the four texts keep the one that comes first in the alphabet, where a dot for an empty field stands before all letters. There is one set for each player who can be next. If the text is in it already, an equal position was there.',
      ],
      right: 'Turning a board gives the same four texts in another order, so the first of them is the same too. And if two boards have the same first text, one can be turned into the other, because a text tells every field.',
      use: 'For small boards and short games, and to check a faster answer. It never depends on chance.',
      views: { board: { type: 'grid', label: 'board', look: 'board' }, sides: { type: 'grid', label: 'the board as a text from each side' }, seen: { type: 'set', label: 'kept, with the player who is next' } },
      *steps({ size, moves }) {
        const game = follow(size, moves), rows = (texts) => texts.map((t) => [t]), start = blank(size), first = start.board.join('')
        const seen = [`${first} X`]
        yield { at: 'begin', say: 'The empty board is the first position, and X is next. The fields count from 0, row by row.', vars: {}, board: boardView(size, start), sides: { rows: rows(Array(4).fill(first)), left: SIDES }, seen: { cells: [...seen] } }
        for (const [i, p] of game.entries()) {
          const best = least(p.texts), key = `${best} ${p.next}`
          if (!p.old) seen.push(key)
          yield { at: [...(p.field < 0 ? [] : ['place']), ...(p.taken.length ? ['take'] : []), 'turn', 'ask'], say: `Move ${i + 1}: ${moveText(p)}. The first text in the alphabet, with ${p.next} next, ${p.old ? 'is there already: 1' : 'is new: 0'}.`, vars: { field: p.field }, board: boardView(size, p), sides: { rows: rows(p.texts), left: SIDES, tone: { good: [[p.texts.indexOf(best), 0]] } }, seen: { cells: [...seen], tone: { [p.old ? 'pair' : 'now']: [key] } } }
        }
        const answer = game.map((p) => (p.old ? '1' : '0')).join('')
        yield { at: 'end', say: `All moves are made: ${answer}.`, vars: {}, seen: { cells: [...seen] } }
        return answer
      },
      code: {
        python: `${NEAR.python}

def seen_before(size, moves):
    around = neighbours(size)
    turned = [field % size * size + size - 1 - field // size
              for field in range(size * size)]
    board = ['.'] * (size * size)
    seen = [{''.join(board)}, set()]           #@ begin
    answer = []
    who = 0
    for field in moves:
        if field >= 0:
            board[field] = 'XO'[who]           #@ place
            for beside in around[field]:
                if board[beside] == 'OX'[who]:
                    board[beside] = '.'        #@ take
        who = 1 - who
        view = board
        best = ''.join(view)
        for _ in range(3):
            view = [view[place] for place in turned]
            best = min(best, ''.join(view))    #@ turn
        answer.append('1' if best in seen[who] else '0')   #@ ask
        seen[who].add(best)
    return ''.join(answer)                     #@ end
`,
        js: `${NEAR.js}
function seenBefore(size, moves) {
  const around = neighbours(size);
  const board = new Array(size * size).fill('.');
  const seen = [new Set([board.join('')]), new Set()];   //@ begin
  let answer = '', who = 0;
  for (const field of moves) {
    if (field >= 0) {
      board[field] = 'XO'[who];                //@ place
      for (const beside of around[field]) {
        if (board[beside] === 'OX'[who]) {
          board[beside] = '.';                 //@ take
        }
      }
    }
    who = 1 - who;
    let view = board, best = board.join('');
    for (let turn = 0; turn < 3; turn++) {
      view = view.map((_, f) => view[(f % size) * size + size - 1 - Math.floor(f / size)]);
      const text = view.join('');              //@ turn
      if (text < best) best = text;
    }
    answer += seen[who].has(best) ? '1' : '0';   //@ ask
    seen[who].add(best);
  }
  return answer;                               //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {${NEAR.java}
  static String seenBefore(int size, int[] moves) {
    int fields = size * size;
    int[][] around = neighbours(size);
    char[] board = new char[fields];
    Arrays.fill(board, '.');
    List<Set<String>> seen = List.of(new HashSet<>(), new HashSet<>());
    seen.get(0).add(new String(board));        //@ begin
    StringBuilder answer = new StringBuilder();
    int who = 0;
    for (int field : moves) {
      if (field >= 0) {
        board[field] = "XO".charAt(who);       //@ place
        for (int beside : around[field]) {
          if (board[beside] == "OX".charAt(who)) {
            board[beside] = '.';               //@ take
          }
        }
      }
      who = 1 - who;
      char[] view = board;
      String best = new String(board);
      for (int turn = 0; turn < 3; turn++) {
        char[] turned = new char[fields];
        for (int f = 0; f < fields; f++) {
          turned[f] = view[f % size * size + size - 1 - f / size];
        }
        view = turned;
        String text = new String(view);        //@ turn
        if (text.compareTo(best) < 0) best = text;
      }
      answer.append(seen.get(who).add(best) ? '0' : '1');   //@ ask
    }
    return answer.toString();                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;
${NEAR.cpp}
string seenBefore(int size, const vector<int>& moves) {
  const int fields = size * size;
  const auto around = neighbours(size);
  string board(fields, '.'), turned(fields, '.'), answer;
  unordered_set<string> seen[2];
  seen[0].insert(board);                       //@ begin
  int who = 0;
  for (int field : moves) {
    if (field >= 0) {
      board[field] = "XO"[who];                //@ place
      for (int beside : around[field]) {
        if (board[beside] == "OX"[who]) {
          board[beside] = '.';                 //@ take
        }
      }
    }
    who = 1 - who;
    string view = board, best = board;
    for (int turn = 0; turn < 3; turn++) {
      for (int f = 0; f < fields; f++) {
        turned[f] = view[f % size * size + size - 1 - f / size];
      }
      swap(view, turned);
      best = min(best, view);                  //@ turn
    }
    answer += seen[who].insert(best).second ? '0' : '1';   //@ ask
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'one-number-for-a-board',
      name: 'A random number for each piece and field',
      time: 'O(m · s²)', space: 'O(s² + m)', growth: false,
      cost: 'm is the number of moves and s the size. After each move all s · s fields are joined from four sides, which makes up to 25,600 steps. What is kept is one number of 64 bits, no longer a board.',
      idea: [
        'Roll a number of 64 bits for each pair of piece and field: a cross on field 0, a ring on field 0, a cross on field 1 and so on. The number of a board is the XOR of the numbers of all its pieces.',
        'Seen from another side, a piece lies on another field. So it gives another number there. Join the pieces four times, once for each side, and keep the smallest of the four results.',
      ],
      right: 'Equal positions have the same four numbers in another order, so they always agree in the smallest. Two different boards differ in at least one piece, and its random number decides the result: it makes both numbers equal with a chance of 1 in 2⁶⁴. Even among a million positions, seen from four sides each, a mistake happens less than once in two million games.',
      use: 'To keep or send something large in a few bytes. The boards themselves are gone then, only equal or not equal can be told.',
      views: { board: { type: 'grid', label: 'board', look: 'board' }, sides: { type: 'grid', label: 'all pieces joined, from each side' }, seen: { type: 'set', label: 'kept, with the player who is next' } },
      *steps({ size, moves }) {
        const game = follow(size, moves), { sums } = smallNumbers(size, game), seen = ['0 X']
        yield { at: 'begin', say: 'An empty board has the number 0 from each side. The random numbers are small here, in the code they have 64 bits.', vars: {}, board: boardView(size, blank(size)), sides: { rows: [[0], [0], [0], [0]], left: SIDES }, seen: { cells: [...seen] } }
        for (const [i, p] of game.entries()) {
          const best = least(sums[i]), key = `${best} ${p.next}`, many = p.board.filter((c) => c !== '.').length
          if (!p.old) seen.push(key)
          yield { at: [...(p.field < 0 ? [] : ['place']), ...(p.taken.length ? ['take'] : []), ...(many ? ['join'] : []), 'ask'], say: `Move ${i + 1}: ${moveText(p)}. ${many ? `Join ${many > 2 ? `all ${many} pieces` : many > 1 ? 'both pieces' : 'the one piece'} anew.` : 'Nothing is there to join.'} The smallest is ${best}, with ${p.next} next ${p.old ? 'it is known: 1' : 'it is new: 0'}.`, vars: { field: p.field }, board: boardView(size, p), sides: { rows: sums[i].map((x) => [x]), left: SIDES, tone: { good: [[sums[i].indexOf(best), 0]] } }, seen: { cells: [...seen], tone: { [p.old ? 'pair' : 'now']: [key] } } }
        }
        const answer = game.map((p) => (p.old ? '1' : '0')).join('')
        yield { at: 'end', say: `The answer is ${answer}. Each position took one number, however large the board is.`, vars: {}, seen: { cells: [...seen] } }
        return answer
      },
      code: {
        python: `
from random import getrandbits

${NEAR.python}
${MARKS.python}

def seen_before(size, moves):
    around = neighbours(size)
    marks = four_sides(size)
    board = [None] * (size * size)
    seen = [{0}, set()]                        #@ begin
    answer = []
    who, other = 0, 1
    for field in moves:
        if field >= 0:
            board[field] = who                 #@ place
            for beside in around[field]:
                if board[beside] == other:
                    board[beside] = None       #@ take
        who, other = other, who
        a = b = c = d = 0
        for place, piece in enumerate(board):
            if piece is not None:
                p, q, r, s = marks[piece][place]
                a, b, c, d = a ^ p, b ^ q, c ^ r, d ^ s   #@ join
        key = min(a, b, c, d)
        answer.append('1' if key in seen[who] else '0')   #@ ask
        seen[who].add(key)
    return ''.join(answer)                     #@ end
`,
        js: `${NEAR.js}${MARKS.js}
function seenBefore(size, moves) {
  const fields = size * size, around = neighbours(size), marks = fourSides(size);
  const board = new Int8Array(fields).fill(-1), sides = new Int32Array(8);
  const seen = Array.from({ length: 4096 }, () => new Set());
  wasThere(seen, 0, sides);                    //@ begin
  const answer = [];
  let who = 0;
  for (const field of moves) {
    if (field >= 0) {
      board[field] = who;                      //@ place
      for (const beside of around[field]) {
        if (board[beside] === 1 - who) {
          board[beside] = -1;                  //@ take
        }
      }
    }
    who = 1 - who;
    sides.fill(0);
    for (let place = 0; place < fields; place++) {
      if (board[place] >= 0) {
        const at = (board[place] * fields + place) * 8;
        for (let i = 0; i < 8; i++) sides[i] ^= marks[at + i];   //@ join
      }
    }
    answer.push(wasThere(seen, who, sides) ? '1' : '0');   //@ ask
  }
  return answer.join('');                      //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.SplittableRandom;

class Solution {${NEAR.java}${MARKS.java}
  static String seenBefore(int size, int[] moves) {
    int fields = size * size;
    int[][] around = neighbours(size);
    long[][] marks = fourSides(size);
    int[] board = new int[fields];
    Arrays.fill(board, -1);
    List<Set<Long>> seen = List.of(new HashSet<>(), new HashSet<>());
    seen.get(0).add(0L);                       //@ begin
    StringBuilder answer = new StringBuilder();
    int who = 0;
    for (int field : moves) {
      if (field >= 0) {
        board[field] = who;                    //@ place
        for (int beside : around[field]) {
          if (board[beside] == 1 - who) {
            board[beside] = -1;                //@ take
          }
        }
      }
      who = 1 - who;
      long[] sides = new long[4];
      for (int place = 0; place < fields; place++) {
        if (board[place] >= 0) {
          long[] mark = marks[board[place]];
          for (int i = 0; i < 4; i++) sides[i] ^= mark[4 * place + i];   //@ join
        }
      }
      long key = Math.min(Math.min(sides[0], sides[1]), Math.min(sides[2], sides[3]));
      answer.append(seen.get(who).add(key) ? '0' : '1');   //@ ask
    }
    return answer.toString();                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <random>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;
${NEAR.cpp}${MARKS.cpp}
string seenBefore(int size, const vector<int>& moves) {
  const int fields = size * size;
  const auto around = neighbours(size);
  const auto marks = fourSides(size);
  vector<int> board(fields, -1);
  unordered_set<unsigned long long> seen[2];
  seen[0].insert(0);                           //@ begin
  string answer;
  int who = 0;
  for (int field : moves) {
    if (field >= 0) {
      board[field] = who;                      //@ place
      for (int beside : around[field]) {
        if (board[beside] == 1 - who) {
          board[beside] = -1;                  //@ take
        }
      }
    }
    who = 1 - who;
    Sides sides{};
    for (int place = 0; place < fields; place++) {
      if (board[place] >= 0) {
        const Sides& mark = marks[board[place]][place];
        for (int i = 0; i < 4; i++) sides[i] ^= mark[i];   //@ join
      }
    }
    const auto key = *min_element(sides.begin(), sides.end());
    answer += seen[who].insert(key).second ? '0' : '1';   //@ ask
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'join-only-what-changed',
      name: 'Join only what the move has changed',
      time: 'O(s² + m)', space: 'O(s² + m)', growth: false,
      cost: 'm is the number of moves and s the size. A move joins the numbers of one new piece and of four taken ones at most, for four sides. That is 20 steps, no matter how large the board is.',
      idea: [
        'Keep the four results from move to move. A number that is joined twice with XOR is gone again. So putting a piece on the board and taking it away are the same step: join its number.',
        'Turning the board is never needed. For each piece and field write down once, before the game, which numbers it has from the four sides.',
        'The smallest of the four results stands for the position. Keep it in the set of the player who is next.',
      ],
      right: 'After each move every piece on the board has been joined an odd number of times and every other one an even number of times. What is left is the XOR of exactly the pieces on the board, as if it had been worked out anew. So the answers are the same, with the same tiny chance of a mistake.',
      use: 'For programs that play chess or other board games. They meet the same position on many ways and look up in this manner what they found out about it.',
      views: { board: { type: 'grid', label: 'board', look: 'board' }, sides: { type: 'grid', label: 'numbers joined, from each side' }, seen: { type: 'set', label: 'kept, with the player who is next' } },
      *steps({ size, moves }) {
        const game = follow(size, moves), { marks, sums } = smallNumbers(size, game), seen = ['0 X']
        yield { at: 'begin', say: 'The empty board has 0 from each side. Equal pieces on a field always have the same numbers, small ones here, 64 bits in the code.', vars: {}, board: boardView(size, blank(size)), sides: { rows: [[0], [0], [0], [0]], top: ['now'], left: SIDES }, seen: { cells: [...seen] } }
        let before = [0, 0, 0, 0]
        for (const [i, p] of game.entries()) {
          const changed = p.field < 0 ? [] : [[p.who, p.field], ...p.taken.map((f) => [p.next, f])], cols = changed.map(([piece, f]) => marks(piece, f))
          const now = sums[i], best = least(now), key = `${best} ${p.next}`, last = cols.length + 1
          const rows = before.map((x, s) => (cols.length ? [x, ...cols.map((c) => c[s]), now[s]] : [x])), top = cols.length ? ['before', ...changed.map(([piece, f]) => `${piece} ${f}`), 'now'] : ['now']
          const col = (c) => range(0, 4).map((s) => [s, c])
          if (cols.length) yield { at: ['place', ...(p.taken.length ? ['take'] : [])], say: `Move ${i + 1}: ${moveText(p)}. Join ${cols.length > 1 ? `the numbers of ${cols.length > 2 ? `all ${cols.length}` : 'both'}` : 'its numbers'}, one on each side.`, vars: { field: p.field }, board: boardView(size, p), sides: { rows, top, left: SIDES, tone: { now: col(1), ...(p.taken.length ? { bad: range(2, last).flatMap(col) } : {}) } }, seen: { cells: [...seen] } }
          if (!p.old) seen.push(key)
          yield { at: 'ask', say: `${cols.length ? '' : `Move ${i + 1}: ${moveText(p)}, and the numbers stay. `}The smallest is ${best}. With ${p.next} next ${p.old ? 'it is known: 1' : 'it is new: 0'}.`, vars: { field: p.field }, board: boardView(size, p, false), sides: { rows, top, left: SIDES, tone: { good: [[now.indexOf(best), cols.length ? last : 0]] } }, seen: { cells: [...seen], tone: { [p.old ? 'pair' : 'now']: [key] } } }
          before = now
        }
        const answer = game.map((p) => (p.old ? '1' : '0')).join('')
        yield { at: 'end', say: `The game is over: ${answer}.`, vars: {}, seen: { cells: [...seen] } }
        return answer
      },
      code: {
        python: `
from random import getrandbits

${NEAR.python}
${MARKS.python}

def seen_before(size, moves):
    around = neighbours(size)
    marks = four_sides(size)
    board = [None] * (size * size)
    a = b = c = d = 0
    seen = [{0}, set()]                        #@ begin
    answer = []
    who, other = 0, 1
    for field in moves:
        if field >= 0:
            board[field] = who
            p, q, r, s = marks[who][field]
            a, b, c, d = a ^ p, b ^ q, c ^ r, d ^ s   #@ place
            for beside in around[field]:
                if board[beside] == other:
                    board[beside] = None
                    p, q, r, s = marks[other][beside]
                    a, b, c, d = a ^ p, b ^ q, c ^ r, d ^ s   #@ take
        who, other = other, who
        key = min(a, b, c, d)
        answer.append('1' if key in seen[who] else '0')   #@ ask
        seen[who].add(key)
    return ''.join(answer)                     #@ end
`,
        js: `${NEAR.js}${MARKS.js}
function seenBefore(size, moves) {
  const fields = size * size, around = neighbours(size), marks = fourSides(size);
  const board = new Int8Array(fields).fill(-1), sides = new Int32Array(8);
  const join = (piece, field) => {
    const at = (piece * fields + field) * 8;
    for (let i = 0; i < 8; i++) sides[i] ^= marks[at + i];
  };
  const seen = Array.from({ length: 4096 }, () => new Set());
  wasThere(seen, 0, sides);                    //@ begin
  const answer = [];
  let who = 0;
  for (const field of moves) {
    if (field >= 0) {
      board[field] = who;
      join(who, field);                        //@ place
      for (const beside of around[field]) {
        if (board[beside] === 1 - who) {
          board[beside] = -1;
          join(1 - who, beside);               //@ take
        }
      }
    }
    who = 1 - who;
    answer.push(wasThere(seen, who, sides) ? '1' : '0');   //@ ask
  }
  return answer.join('');                      //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.SplittableRandom;

class Solution {${NEAR.java}${MARKS.java}
  static void join(long[] sides, long[] mark, int field) {
    for (int i = 0; i < 4; i++) sides[i] ^= mark[4 * field + i];
  }

  static String seenBefore(int size, int[] moves) {
    int[][] around = neighbours(size);
    long[][] marks = fourSides(size);
    int[] board = new int[size * size];
    Arrays.fill(board, -1);
    long[] sides = new long[4];
    List<Set<Long>> seen = List.of(new HashSet<>(), new HashSet<>());
    seen.get(0).add(0L);                       //@ begin
    StringBuilder answer = new StringBuilder();
    int who = 0;
    for (int field : moves) {
      if (field >= 0) {
        board[field] = who;
        join(sides, marks[who], field);        //@ place
        for (int beside : around[field]) {
          if (board[beside] == 1 - who) {
            board[beside] = -1;
            join(sides, marks[1 - who], beside);   //@ take
          }
        }
      }
      who = 1 - who;
      long key = Math.min(Math.min(sides[0], sides[1]), Math.min(sides[2], sides[3]));
      answer.append(seen.get(who).add(key) ? '0' : '1');   //@ ask
    }
    return answer.toString();                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <random>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;
${NEAR.cpp}${MARKS.cpp}
string seenBefore(int size, const vector<int>& moves) {
  const auto around = neighbours(size);
  const auto marks = fourSides(size);
  vector<int> board(size * size, -1);
  Sides sides{};
  auto join = [&](int piece, int field) {
    for (int i = 0; i < 4; i++) sides[i] ^= marks[piece][field][i];
  };
  unordered_set<unsigned long long> seen[2];
  for (auto& one : seen) one.reserve(moves.size() / 2 + 1);
  seen[0].insert(0);                           //@ begin
  string answer;
  int who = 0;
  for (int field : moves) {
    if (field >= 0) {
      board[field] = who;
      join(who, field);                        //@ place
      for (int beside : around[field]) {
        if (board[beside] == 1 - who) {
          board[beside] = -1;
          join(1 - who, beside);               //@ take
        }
      }
    }
    who = 1 - who;
    const auto key = *min_element(sides.begin(), sides.end());
    answer += seen[who].insert(key).second ? '0' : '1';   //@ ask
  }
  return answer;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Looks from one side only', js: slip({ views: '' }) },
    { name: 'Takes mirrored boards for equal', js: slip({ views: "for (let i = 0; i < 4; i++) { now = turn(now); all.push(now.join(''), mirror(now).join('')); }" }) },
    { name: 'Forgets whose turn it is', js: slip({ text: 'all.sort()[0]' }) },
    { name: 'Forgets the empty board at the start', js: slip({ start: '' }) },
    { name: 'Leaves the taken pieces on the board', js: slip({ take: '' }) },
    { name: 'Takes pieces round the edge', js: slip({ near: '[f - size, f - 1, f + 1, f + size]' }) },
    { name: 'The same number for cross and ring', js: slip({ text: "all.map((t) => t.replaceAll('O', 'X')).sort()[0] + who" }) },
    {
      name: 'Numbers of 30 bits',
      js: `
function seenBefore(size, moves) {
  const fields = size * size, board = new Int8Array(fields).fill(-1), sides = [0, 0, 0, 0], seen = [new Set([0]), new Set()], answer = [];
  const own = Array.from({ length: 2 * fields }, () => Math.floor(Math.random() * 2 ** 30));
  const join = (piece, field) => { for (let i = 0; i < 4; i++) { sides[i] ^= own[piece * fields + field]; field = (field % size) * size + size - 1 - Math.floor(field / size); } };
  let who = 0;
  const take = (f) => { if (board[f] === 1 - who) { board[f] = -1; join(1 - who, f); } };
  for (const f of moves) {
    if (f >= 0) {
      board[f] = who;
      join(who, f);
      if (f % size > 0) take(f - 1);
      if (f % size < size - 1) take(f + 1);
      if (f >= size) take(f - size);
      if (f + size < fields) take(f + size);
    }
    who = 1 - who;
    const key = Math.min(...sides);
    answer.push(seen[who].has(key) ? '1' : '0');
    seen[who].add(key);
  }
  return answer.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Random numbers that are too short', text: 'With 32 bits one pair of positions agrees by mistake hardly ever. But a million positions make hundreds of billions of pairs, and more than a hundred of them will. Each step from 32 to 64 bits counts: with 64 a mistake is rarer than one in two million games.' },
    { title: 'Forgetting who is next', text: 'After a pass the board is the same, but the other player is next, and the game can go on in another way. Keep two sets, or join one more random number whenever the turn changes.', wrong: 'Forgets whose turn it is', shows: { size: 2, moves: [1, -1] } },
    { title: 'One number per field, whatever lies there', text: 'A cross and a ring on the same field need numbers of their own. Otherwise boards with swapped pieces look equal.', wrong: 'The same number for cross and ring', shows: { size: 3, moves: [3, 5, 7, 0, 1] } },
    { title: 'Adding the four numbers up', text: 'The sum does not depend on the side either. But for boards that look the same from several sides it repeats one number, and proving how rare a mistake is gets hard. With the smallest number the proof needs one line.' },
    { title: 'Not joining the taken pieces', text: 'If a piece vanishes from the board but not from the numbers, they stand for a board that does not exist. Join a taken piece once more, on all four sides.', wrong: 'Leaves the taken pieces on the board', shows: { size: 2, moves: [0, 1, 0, 1] } },
  ],
  questions: [
    { q: 'Why XOR and not a sum?', a: 'A sum works as well, if you add for a new piece and subtract for a taken one. XOR needs one operation for both and never grows beyond the 64 bits.' },
    { q: 'How would you make sure that there is no mistake at all?', a: 'Keep the number of the move for each entry. When a number comes back, play both games again up to these moves and compare the boards. That takes time only if something is found.' },
    { q: 'What if mirrored boards were equal too?', a: 'Then there are eight ways to look at the board. Keep eight results instead of four and take the smallest. Each move costs twice as much, nothing else changes.' },
    { q: 'How do you take a move back?', a: 'Join the same numbers once more: the piece that was put down and all that were taken. The results are then the ones from before the move.' },
    { q: 'Can it be done without chance?', a: 'Yes. Cut the board into four quarters again and again, and number all different blocks in the order they appear. A change renews one block on each of about seven levels, each with a lookup. That is exact, but several times slower.' },
  ],
  related: ['two-different-texts-with-one-fingerprint', 'do-two-ranges-hold-the-same-things', 'who-has-won-in-noughts-and-crosses'],
}
