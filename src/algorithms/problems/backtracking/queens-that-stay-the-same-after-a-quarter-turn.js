const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const big = (n) => n.toLocaleString('en-US')
const BOARD = { type: 'grid', label: 'board', look: 'board' }
// The four places of a queen that is turned with the board
const four = (n, r, c) => [[r, c], [c, n - 1 - r], [n - 1 - r, n - 1 - c], [n - 1 - c, r]]
const board = (n, queens, tone = {}) => ({ rows: upTo(n).map((r) => upTo(n).map((c) => (queens.some(([a, b]) => a === r && b === c) ? 'Q' : ''))), tone })
const middle = (n) => (n % 2 ? [[(n - 1) / 2, (n - 1) / 2]] : [])
const queensOf = (n, pairs) => [...middle(n), ...pairs.flatMap(([r, c]) => four(n, r, c))]

export default {
  rank: 18021,
  title: 'Queens that stay the same after a quarter turn',
  known: ['n-queens', 'rotational symmetry'],
  also: ['symmetric n queens', 'centrosymmetric queens', 'count symmetric solutions'],
  level: 'very hard',
  sections: ['bits', 'offline-methods'],
  parts: { backtracking: 'queens-and-sudoku' },
  tags: ['backtracking', 'recursion', 'maths'],
  topics: [],
  about: 'Peaceful queens as a pattern for tiles that may be laid any way round. Whoever uses the turn finds millions of boards in a moment.',

  task: [
    'A tile maker likes the old puzzle of the queens: on a board of `n` by `n` fields stand `n` queens, and no two of them are in the same row, in the same column or on the same slanting line.',
    'He wants to use such boards as patterns for square tiles. Nobody should have to care which way round a tile is laid. So only boards will do that look exactly the same after a quarter turn.',
    'Return how many such boards there are. Boards that are mirror images of each other count as two.',
  ],
  call: {
    name: 'countTiles',
    takes: { n: { type: 'int', label: 'Size of the board', min: 1, max: 37, most: 13 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 5 }, out: 2, why: 'One queen stands in the middle, and the other four turn round it. There is one such board and its mirror image, out of 10 peaceful ones.' },
    { in: { n: 12 }, out: 8, why: 'There are 14,200 ways to place 12 queens in peace, and only 8 of them survive a quarter turn.' },
    { in: { n: 8 }, out: 0, why: 'None of the 92 peaceful boards of this size looks the same after a quarter turn. Some do after half a turn, but that is not enough.' },
  ],
  limits: [
    { is: '1 to 37 rows and columns', so: 'With 16 rows there are already 14,772,512 peaceful boards, and with 37 nobody has ever counted them. So you cannot look at all boards and turn each one.' },
  ],
  hints: [
    'Put a queen into a corner region of the board and turn the board four times. Where must the other queens stand that belong to this one? How many queens do you really have to place?',
    'If a queen stands in row r and column c, which rows and columns are taken by it and its three partners? And which slanting lines, if you name each one by its distance from the long one through the middle?',
    'Compare a queen in row r and column c with one in the same row and column n − 1 − c. Look at all rows, columns and distances that the two groups of four take away. What do you notice?',
  ],
  asks: {
    views: { board: BOARD },
    *steps() {
      const n = 5, good = queensOf(n, [[0, 1]]), other = [0, 2, 4, 1, 3].map((c, r) => [r, c])
      yield { say: 'A board with 5 rows and 5 columns, both counted from 0. 5 queens have to stand in peace.', board: board(n, []) }
      yield { say: 'This board is peaceful. But a quarter turn brings the queen from the corner on the left to the corner on the right, and there is none. It does not count.', board: board(n, other, { now: [[0, 0]], bad: [[0, 4]] }) }
      yield { say: 'If a queen stands in row 0 and column 1, the turn brings her to row 1 and column 4. So there has to be a queen too.', board: board(n, [[0, 1], [1, 4]], { now: [[0, 1]], pair: [[1, 4]] }) }
      yield { say: 'One after the next turn, and one after the next. They always come in fours.', board: board(n, four(n, 0, 1), { pair: four(n, 0, 1) }) }
      yield { say: 'The fifth one can only stand in the middle, which does not move. Nobody attacks anybody, so this board counts.', board: board(n, good, { good }) }
      yield { say: 'Its mirror image is the other one. Return 2.', board: board(n, queensOf(n, []).concat(four(n, 0, 3)), { good: queensOf(n, []).concat(four(n, 0, 3)) }) }
    },
  },
  hidden: [
    { name: 'One queen', in: { n: 1 }, breaks: 'Asking for groups of four only. The single queen in the middle stays where she is, so this board counts.', catches: ['Leaves out boards with a middle'] },
    { name: 'The smallest four', in: { n: 4 }, breaks: 'Counting a board and its mirror image as one. There are two boards, and each is the mirror image of the other.', catches: ['Counts each four once'] },
    { name: 'Half a turn is not enough', in: { n: 6 }, breaks: 'Turning only by half. Four boards with 6 queens survive that, but none a quarter turn.' },
    { name: 'Fours and a middle, and still none', in: { n: 9 }, breaks: 'Forgetting the slanting lines. Rows and columns alone allow 12 boards here.', catches: ['Forgets the slanting lines'] },
    { name: 'Three queens too many', in: { n: 7 }, breaks: 'Filling the rest somehow. With 7 queens one stands in the middle, and 6 are no multiple of four.' },
    { name: 'Thirteen', make: () => ({ n: 13 }), want: () => 8, breaks: 'Leaving out the boards with a queen in the middle. They take part in the slanting lines as well, and here there are 8 of them.', catches: ['Leaves out boards with a middle', 'Counts each four once'], near: ['all-boards: python'] },
    { name: 'Sixteen', make: () => ({ n: 16 }), want: () => 64, breaks: 'Building all boards and turning them. There are nearly 15 million, and 64 of them are wanted.', catches: ['all-boards', 'Doubles only once'] },
    { name: 'Seventeen', make: () => ({ n: 17 }), want: () => 128, breaks: 'Looking at one direction of the slanting lines only. Each queen stands on two of them.', catches: ['all-boards', 'Looks at one slanting line only', 'Leaves out boards with a middle'] },
    { name: 'Twenty-one', make: () => ({ n: 21 }), want: () => 704, breaks: 'Doubling once for the mirror image. Each of the five fours can be turned over on its own, which makes 32.', catches: ['all-boards', 'Doubles only once'] },
    { name: 'Twenty-five', make: () => ({ n: 25 }), want: () => 3264, breaks: 'Guessing from the sizes before. With 25 rows there are fewer boards than with 24.', catches: ['all-boards', 'Looks at one slanting line only'] },
    { name: 'Thirty-four', make: () => ({ n: 34 }), want: () => 0, breaks: 'Searching where nothing can be. 34 queens cannot be put into fours, not even with one in the middle.', catches: ['all-boards', 'Ignores the two that are left over'] },
    { name: 'Thirty-six', make: () => ({ n: 36 }), want: () => 5845504, breaks: 'Trying both columns for each four. That makes up to 512 times the work, for boards that take exactly the same lines.', catches: ['all-boards', 'four-at-once'] },
    { name: 'The largest board', make: () => ({ n: 37 }), want: () => 8650752, breaks: 'The same with a queen in the middle. Here the search for pairs needs 836,026 calls, and no other board up to 37 needs more.', catches: ['all-boards', 'four-at-once', 'Leaves out boards with a middle'] },
  ],
  random: (r) => ({ n: r.chance(0.05) ? 12 : r.pick([1, 4, 5, 2, 3, 6, 7, 8, 9, 10, 1, 4, 5]) }),

  approaches: [
    {
      id: 'all-boards',
      name: 'Build all boards and turn each one',
      time: 'O(n!)', space: 'O(n)',
      cost: 'The queens go row by row, and a row has fewer free columns than the one before. Still there are 14,200 boards with 12 queens and 14,772,512 with 16, and the dead ends are many more.',
      idea: [
        'Place the queens row by row. Note which columns and which slanting lines are taken: on a line that rises, row + column is the same for all fields, on one that falls, column − row is.',
        'When all rows are filled, turn the board. The queen from row r and column c comes to row c and column n − 1 − r. So the board stays the same if in row c there really is a queen in this column, for every r.',
      ],
      right: 'The search goes through all columns for each row and leaves out only fields that are attacked. So every peaceful board comes up exactly once, and each one is tested with the rule that the task gives.',
      use: 'For boards up to about 12 rows, and as a check for the quicker ways.',
      views: { board: BOARD },
      *steps({ n }) {
        const column = [], taken = [new Set(), new Set(), new Set()], first = []
        let boards = 0, same = 0, found = null
        const place = (r) => {
          if (r === n) {
            boards++
            const broken = column.findIndex((c, i) => column[c] !== n - 1 - i)
            if (broken < 0) { same++; found ??= [boards, [...column]] }
            if (first.length < 4) first.push([[...column], broken, boards, same])
            return
          }
          for (let c = 0; c < n; c++) {
            const marks = [c, r + c, c - r]
            if (marks.some((m, i) => taken[i].has(m))) continue
            marks.forEach((m, i) => taken[i].add(m)); column.push(c)
            place(r + 1)
            marks.forEach((m, i) => taken[i].delete(m)); column.pop()
          }
        }
        place(0)
        const cells = (cols) => cols.map((c, r) => [r, c])
        yield { at: 'begin', say: `Build every board with ${n} ${n === 1 ? 'queen' : 'queens'}, row by row, and turn each one that gets full.`, vars: {}, board: board(n, []) }
        for (const [cols, broken, number, count] of first) {
          if (broken < 0) yield { at: ['place', 'same'], say: `Board ${number}: after the turn all queens stand where queens stood before. It counts, that makes ${count}.`, vars: {}, board: board(n, cells(cols), { good: cells(cols) }) }
          else yield { at: ['place', 'turn'], say: `Board ${number}: the queen in row ${broken}, column ${cols[broken]} turns to row ${cols[broken]}, column ${n - 1 - broken}. No queen stands there.`, vars: {}, board: board(n, cells(cols), { now: [[broken, cols[broken]]], bad: [[cols[broken], n - 1 - broken]] }) }
        }
        if (found && found[0] > 4) yield { at: ['place', 'same'], say: `Board ${big(found[0])} is the first one that stays the same.`, vars: {}, board: board(n, cells(found[1]), { good: cells(found[1]) }) }
        yield { at: 'end', say: boards ? `${big(boards)} ${boards === 1 ? 'board was' : 'boards were'} built, and ${same === boards && same === 1 ? 'it stays' : `${same} of them ${same === 1 ? 'stays' : 'stay'}`} the same. Return ${same}.` : 'No board gets full. Return 0.', vars: {}, board: found ? board(n, cells(found[1]), { good: cells(found[1]) }) : board(n, []) }
        return same
      },
      code: {
        python: `
def count_tiles(n):
    column = []                                           #@ begin
    taken = [False] * n
    rising = [False] * (2 * n)
    falling = [False] * (2 * n)

    def place(r):
        if r == n:
            return int(all(column[column[i]] == n - 1 - i for i in range(n)))   #@ turn same
        boards = 0
        for c in range(n):
            if taken[c] or rising[r + c] or falling[c - r + n]:
                continue
            taken[c] = rising[r + c] = falling[c - r + n] = True
            column.append(c)                              #@ place
            boards += place(r + 1)
            column.pop()
            taken[c] = rising[r + c] = falling[c - r + n] = False
        return boards

    return place(0)                                       #@ end
`,
        js: `
function countTiles(n) {
  const column = [];                                      //@ begin
  const taken = new Array(n).fill(false);
  const rising = new Array(2 * n).fill(false);
  const falling = new Array(2 * n).fill(false);

  function place(r) {
    if (r === n) {
      return column.every((c, i) => column[c] === n - 1 - i) ? 1 : 0;   //@ turn same
    }
    let boards = 0;
    for (let c = 0; c < n; c++) {
      if (taken[c] || rising[r + c] || falling[c - r + n]) continue;
      taken[c] = rising[r + c] = falling[c - r + n] = true;
      column.push(c);                                     //@ place
      boards += place(r + 1);
      column.pop();
      taken[c] = rising[r + c] = falling[c - r + n] = false;
    }
    return boards;
  }

  return place(0);                                        //@ end
}
`,
        java: `
class Solution {
  static int n;
  static int[] column;
  static boolean[] taken, rising, falling;

  static boolean staysTheSame() {
    for (int i = 0; i < n; i++) {
      if (column[column[i]] != n - 1 - i) return false;   //@ turn
    }
    return true;                                          //@ same
  }

  static int place(int r) {
    if (r == n) return staysTheSame() ? 1 : 0;
    int boards = 0;
    for (int c = 0; c < n; c++) {
      if (taken[c] || rising[r + c] || falling[c - r + n]) continue;
      taken[c] = rising[r + c] = falling[c - r + n] = true;
      column[r] = c;                                      //@ place
      boards += place(r + 1);
      taken[c] = rising[r + c] = falling[c - r + n] = false;
    }
    return boards;
  }

  static int countTiles(int size) {
    n = size;
    column = new int[n];                                  //@ begin
    taken = new boolean[n];
    rising = new boolean[2 * n];
    falling = new boolean[2 * n];
    return place(0);                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int n;
vector<int> column_of;
vector<char> taken, rising, falling;

bool staysTheSame() {
  for (int i = 0; i < n; i++) {
    if (column_of[column_of[i]] != n - 1 - i) return false;   //@ turn
  }
  return true;                                            //@ same
}

int place(int r) {
  if (r == n) return staysTheSame() ? 1 : 0;
  int boards = 0;
  for (int c = 0; c < n; c++) {
    if (taken[c] || rising[r + c] || falling[c - r + n]) continue;
    taken[c] = rising[r + c] = falling[c - r + n] = true;
    column_of[r] = c;                                     //@ place
    boards += place(r + 1);
    taken[c] = rising[r + c] = falling[c - r + n] = false;
  }
  return boards;
}

int countTiles(int size) {
  n = size;
  column_of.assign(n, 0);                                 //@ begin
  taken.assign(n, false);
  rising.assign(2 * n, false);
  falling.assign(2 * n, false);
  return place(0);                                        //@ end
}
`,
      },
    },
    {
      id: 'four-at-once',
      name: 'Place four queens at once',
      time: 'O((n/2)!)', space: 'O(n)',
      cost: 'Each step fills four rows, so there are only n/4 steps, and the first one has up to n − 2 columns to choose from. With 28 rows there are 440,763 calls, and each four more rows make it about 15 times as many: 114 million for 37 rows.',
      idea: [
        'One queen decides on three more: with (r, c) also (c, n − 1 − r), (n − 1 − r, n − 1 − c) and (n − 1 − c, r) are taken. They fill the rows r, c, n − 1 − r and n − 1 − c, and the columns with the same numbers.',
        'So go to the next row that is still empty, try each column, and place all four if none of them is attacked and they do not attack each other. Rows that a partner has filled are skipped. When the upper half is full, the lower half is as well.',
        'With an odd n one queen is left over, and she has to stand in the middle, the only field that does not move. If two or three are left over, there is no board.',
      ],
      right: 'In a board that stays the same, the partners of every queen are there. So it falls into groups of four, plus the middle. The search places each group when it comes to its first row, and tries every column for it. So it finds each board exactly once, and builds nothing that the turn would change.',
      use: 'Whenever a result has to look the same after some change: build only a part of it, and let the change fill in the rest.',
      views: { board: BOARD },
      *steps({ n }) {
        const draw = (at, say, queens, tone) => ({ at, say, vars: {}, board: board(n, queens, tone) })
        if (n % 4 > 1) { yield draw('none', `${n} queens do not split into fours, not even with one in the middle. ${n % 4} are left over, so return 0.`, [], {}); return 0 }
        const queens = [...middle(n)], rows = new Set(middle(n).map(([r]) => r)), events = []
        let found = 0
        const attacked = ([a, b], list) => list.some(([x, y]) => x === a || y === b || x + y === a + b || y - x === b - a)
        const place = (r) => {
          while (r < n >> 1 && rows.has(r)) r++
          if (r >= n >> 1) { found++; events.push({ kind: 'full', queens: [...queens], found }); return }
          let fits = 0
          for (let c = 0; c < n; c++) {
            const group = four(n, r, c)
            if (rows.has(c) || c === r || c === n - 1 - r || group.some((q, i) => attacked(q, [...queens, ...group.slice(0, i)]))) continue
            fits++
            queens.push(...group); group.forEach(([x]) => rows.add(x))
            events.push({ kind: 'put', queens: [...queens], group, r, c })
            place(r + 1)
            queens.length -= 4; group.forEach(([x]) => rows.delete(x))
          }
          if (!fits) events.push({ kind: 'dead', queens: [...queens], r })
        }
        yield draw(['begin'], `${n % 2 ? 'The middle does not move, so one queen stands there. ' : ''}${n > 3 ? 'All others come in fours. Take the first empty row and try each column.' : 'That is all.'}`, queens, { kept: middle(n) })
        place(0)
        const HEAD = 24, tail = events.findIndex((e) => e.kind === 'full')
        for (const [i, e] of events.entries()) {
          if (events.length > HEAD + 2 && i >= HEAD && i !== tail) continue
          const skipped = events.length > HEAD + 2 && i === tail && i >= HEAD ? `${big(i - HEAD)} steps later: ` : '', old = e.queens.filter((q) => !e.group?.includes(q))
          if (e.kind === 'put') yield draw('put', `Row ${e.r}, column ${e.c}. The turn brings queens to rows ${listed([...new Set(e.group.slice(1).map(([x]) => x))].sort((a, b) => a - b))} as well.`, e.queens, { kept: old, now: [e.group[0]], pair: e.group.slice(1) })
          else if (e.kind === 'dead') yield draw('back', `Row ${e.r} is still empty, but no column works for all four. Take the last four back.`, e.queens, { kept: old, bad: upTo(n).map((c) => [e.r, c]) })
          else yield draw('full', `${skipped}${skipped ? 'a' : 'A'}ll rows are filled. That is board number ${e.found}.`, e.queens, { good: e.queens })
        }
        yield draw('end', `Every column was tried${found ? '' : ', and no board got full'}. Return ${found}.`, tail < 0 ? middle(n) : events[tail].queens, tail < 0 ? {} : { good: events[tail].queens })
        return found
      },
      code: {
        python: `
def count_tiles(n):
    if n % 4 > 1:
        return 0                                          #@ none
    half = n // 2
    taken = [False] * n                                   #@ begin
    rising = [False] * (2 * n)
    falling = [False] * (2 * n)
    if n % 2:
        taken[half] = rising[n - 1] = falling[n] = True

    def place(r):
        while r < half and taken[r]:
            r += 1
        if r >= half:
            return 1                                      #@ full
        boards = 0
        for c in range(n):
            if taken[c] or c == r or c == n - 1 - r:
                continue
            group = [(r, c), (c, n - 1 - r), (n - 1 - r, n - 1 - c), (n - 1 - c, r)]
            placed = 0
            while placed < 4:
                a, b = group[placed]
                if rising[a + b] or falling[b - a + n]:
                    break
                taken[a] = rising[a + b] = falling[b - a + n] = True   #@ put
                placed += 1
            if placed == 4:
                boards += place(r + 1)
            for a, b in group[:placed]:
                taken[a] = rising[a + b] = falling[b - a + n] = False   #@ back
        return boards

    return place(0)                                       #@ end
`,
        js: `
function countTiles(n) {
  if (n % 4 > 1) return 0;                                //@ none
  const half = Math.floor(n / 2);
  const taken = new Array(n).fill(false);                 //@ begin
  const rising = new Array(2 * n).fill(false);
  const falling = new Array(2 * n).fill(false);
  if (n % 2 === 1) taken[half] = rising[n - 1] = falling[n] = true;

  function place(r) {
    while (r < half && taken[r]) r++;
    if (r >= half) return 1;                              //@ full
    let boards = 0;
    for (let c = 0; c < n; c++) {
      if (taken[c] || c === r || c === n - 1 - r) continue;
      const group = [[r, c], [c, n - 1 - r], [n - 1 - r, n - 1 - c], [n - 1 - c, r]];
      let placed = 0;
      while (placed < 4) {
        const [a, b] = group[placed];
        if (rising[a + b] || falling[b - a + n]) break;
        taken[a] = rising[a + b] = falling[b - a + n] = true;   //@ put
        placed++;
      }
      if (placed === 4) boards += place(r + 1);
      while (placed > 0) {
        const [a, b] = group[--placed];
        taken[a] = rising[a + b] = falling[b - a + n] = false;   //@ back
      }
    }
    return boards;
  }

  return place(0);                                        //@ end
}
`,
        java: `
class Solution {
  static int n, half;
  static boolean[] taken, rising, falling;

  static int place(int r) {
    while (r < half && taken[r]) r++;
    if (r >= half) return 1;                              //@ full
    int boards = 0;
    for (int c = 0; c < n; c++) {
      if (taken[c] || c == r || c == n - 1 - r) continue;
      int[][] group = {{r, c}, {c, n - 1 - r}, {n - 1 - r, n - 1 - c}, {n - 1 - c, r}};
      int placed = 0;
      while (placed < 4) {
        int a = group[placed][0], b = group[placed][1];
        if (rising[a + b] || falling[b - a + n]) break;
        taken[a] = rising[a + b] = falling[b - a + n] = true;   //@ put
        placed++;
      }
      if (placed == 4) boards += place(r + 1);
      while (placed > 0) {
        placed--;
        int a = group[placed][0], b = group[placed][1];
        taken[a] = rising[a + b] = falling[b - a + n] = false;   //@ back
      }
    }
    return boards;
  }

  static int countTiles(int size) {
    n = size;
    half = n / 2;
    if (n % 4 > 1) return 0;                              //@ none
    taken = new boolean[n];                               //@ begin
    rising = new boolean[2 * n];
    falling = new boolean[2 * n];
    if (n % 2 == 1) taken[half] = rising[n - 1] = falling[n] = true;
    return place(0);                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int n, half;
vector<char> taken, rising, falling;

int place(int r) {
  while (r < half && taken[r]) r++;
  if (r >= half) return 1;                                //@ full
  int boards = 0;
  for (int c = 0; c < n; c++) {
    if (taken[c] || c == r || c == n - 1 - r) continue;
    int group[4][2] = {{r, c}, {c, n - 1 - r}, {n - 1 - r, n - 1 - c}, {n - 1 - c, r}};
    int placed = 0;
    while (placed < 4) {
      int a = group[placed][0], b = group[placed][1];
      if (rising[a + b] || falling[b - a + n]) break;
      taken[a] = rising[a + b] = falling[b - a + n] = true;   //@ put
      placed++;
    }
    if (placed == 4) boards += place(r + 1);
    while (placed > 0) {
      placed--;
      int a = group[placed][0], b = group[placed][1];
      taken[a] = rising[a + b] = falling[b - a + n] = false;   //@ back
    }
  }
  return boards;
}

int countTiles(int size) {
  n = size;
  half = n / 2;
  if (n % 4 > 1) return 0;                                //@ none
  taken.assign(n, false);                                 //@ begin
  rising.assign(2 * n, false);
  falling.assign(2 * n, false);
  if (n % 2 == 1) taken[half] = rising[n - 1] = falling[n] = true;
  return place(0);                                        //@ end
}
`,
      },
    },
    {
      id: 'pairs-of-lines',
      name: 'Only pair up lines, and double each time',
      time: 'O(√((n/2)!))', space: 'O(n)',
      cost: 'The n/2 lines are split into pairs. For 18 lines there are 34 million ways to do that, and the distances cut nearly all of them off early: 836,026 calls for n = 37.',
      idea: [
        'Row i, row n − 1 − i and the two columns with these numbers are always taken together. So fold the board to its first n/2 lines. A four is then a pair of lines, r and c, and every line has to be in exactly one pair.',
        'The slanting lines fold as well. Name each by its distance from the long one through the middle. The four queens stand on all four slanting lines with the distance c − r, and on all four with the distance n − 1 − r − c. So each distance may be used by one pair only, and a list of yes and no for the distances is all that has to be checked.',
        'The queen of row r may stand in column c or in column n − 1 − c. That only exchanges the two distances. Everything that comes later sees no difference, so go on once and count the result twice.',
      ],
      right: 'Two queens of different fours attack each other if and only if the fours share a line or a distance. Inside a four nobody attacks: with r < c < n/2 the two distances are different and not 0. So the boards are just the ways to pair all lines with all distances different, and for each pair there are exactly two boards, on its own and whatever the others do.',
      use: 'When two choices leave exactly the same state behind, follow one of them and multiply. It is worth looking for that before looking for a quicker computer.',
      views: { board: BOARD, lines: { type: 'row', label: 'lines of the folded board', index: false }, distances: { type: 'row', label: 'distances from the middle', index: false } },
      *steps({ n }) {
        const half = n >> 1, pairs = [], events = []
        const draw = (at, say, list, { tone = {}, now, near = [], blocked = [] } = {}) => {
          const old = list.filter((p) => p !== now), inPairs = list.flat(), used = list.flatMap(([r, c]) => [c - r, n - 1 - r - c])
          const queens = queensOf(n, list)
          return {
            at, say, vars: {},
            board: board(n, queens, tone.good ? { good: queens } : { kept: [...middle(n), ...old.flatMap(([r, c]) => four(n, r, c))], now: now ? four(n, ...now) : [] }),
            lines: { cells: upTo(half), tone: { gone: inPairs.filter((x) => !now?.includes(x)), now: now ?? near } },
            distances: { cells: upTo(Math.max(0, n - 2)).map((i) => i + 1), tone: { gone: used.filter((x) => !now || ![now[1] - now[0], n - 1 - now[0] - now[1]].includes(x)).map((x) => x - 1), bad: blocked.map((x) => x - 1), ...(now && { now: [now[1] - now[0] - 1, n - 2 - now[0] - now[1]] }) } },
          }
        }
        if (n % 4 > 1) { yield draw('none', `${n} queens do not split into fours, not even with one in the middle. ${n % 4} are left over, so return 0.`, []); return 0 }
        yield draw('begin', half ? `${n % 2 ? 'One queen stands in the middle. ' : ''}Fold the board: only lines 0 to ${half - 1} are left. They have to be split into pairs.` : 'The only queen stands in the middle, and nothing is left to pair.', [])
        const taken = new Set(), used = new Set()
        const pair = (r) => {
          while (r < half && taken.has(r)) r++
          if (r >= half) { events.push({ kind: 'full', list: [...pairs] }); return 1 }
          const why = []
          let boards = 0
          taken.add(r)
          for (let c = r + 1; c < half; c++) {
            if (taken.has(c)) continue
            const a = c - r, b = n - 1 - r - c, hit = [a, b].filter((x) => used.has(x))
            if (hit.length) { why.push([c, hit[0]]); continue }
            const p = [r, c]
            taken.add(c); used.add(a); used.add(b); pairs.push(p)
            events.push({ kind: 'pair', list: [...pairs], p, a, b })
            boards += 2 * pair(r + 1)
            taken.delete(c); used.delete(a); used.delete(b); pairs.pop()
          }
          taken.delete(r)
          events.push({ kind: 'done', list: [...pairs], r, why, boards })
          return boards
        }
        const answer = pair(0), last = events.findLast((e) => e.kind === 'full'), HEAD = 50
        for (const [i, e] of events.entries()) {
          if (events.length > HEAD && i >= HEAD) break
          if (e.kind === 'full') { if (half) yield draw('full', `All lines are in pairs, and all distances are different. ${e.list.length === 1 ? 'The pair stands for 2 boards' : `The ${e.list.length} pairs stand for ${2 ** e.list.length} boards`}.`, e.list, { tone: { good: true } }) }
          else if (e.kind === 'pair') yield draw('pair', `Lines ${e.p[0]} and ${e.p[1]}: distances ${e.p[1]} − ${e.p[0]} = ${e.a} and ${n - 1} − ${e.p[0]} − ${e.p[1]} = ${e.b} are free. Take them, and count what follows twice.`, e.list, { now: e.list.at(-1) })
          else if (e.why.length || !e.boards) yield draw('back', `Line ${e.r}${e.boards ? ' has no more partners' : e.why.length ? ' finds no partner that leads on' : ' finds nothing more'}. ${e.why.length ? `Taken: ${listed(e.why.map(([c, d]) => `distance ${d} for line ${c}`))}. ` : ''}${e.list.length ? 'Go back.' : ''}`.trim(), e.list, { near: [e.r], blocked: [...new Set(e.why.map(([, d]) => d))] })
        }
        yield draw('end', `${half ? 'All partners for line 0 were tried. ' : ''}Return ${answer}.`, last?.list ?? [], last ? { tone: { good: true } } : {})
        return answer
      },
      code: {
        python: `
def count_tiles(n):
    if n % 4 > 1:
        return 0                                          #@ none
    half = n // 2
    taken = [False] * n                                   #@ begin
    distance = [False] * n

    def pair(r):
        while r < half and taken[r]:
            r += 1
        if r >= half:
            return 1                                      #@ full
        boards = 0
        for c in range(r + 1, half):
            a, b = c - r, n - 1 - r - c
            if taken[c] or distance[a] or distance[b]:
                continue
            taken[c] = distance[a] = distance[b] = True   #@ pair
            boards += 2 * pair(r + 1)                     #@ pair
            taken[c] = distance[a] = distance[b] = False
        return boards                                     #@ back

    return pair(0)                                        #@ end
`,
        js: `
function countTiles(n) {
  if (n % 4 > 1) return 0;                                //@ none
  const half = Math.floor(n / 2);
  const taken = new Array(n).fill(false);                 //@ begin
  const distance = new Array(n).fill(false);

  function pair(r) {
    while (r < half && taken[r]) r++;
    if (r >= half) return 1;                              //@ full
    let boards = 0;
    for (let c = r + 1; c < half; c++) {
      const a = c - r, b = n - 1 - r - c;
      if (taken[c] || distance[a] || distance[b]) continue;
      taken[c] = distance[a] = distance[b] = true;        //@ pair
      boards += 2 * pair(r + 1);                          //@ pair
      taken[c] = distance[a] = distance[b] = false;
    }
    return boards;                                        //@ back
  }

  return pair(0);                                         //@ end
}
`,
        java: `
class Solution {
  static int n, half;
  static boolean[] taken, distance;

  static int pair(int r) {
    while (r < half && taken[r]) r++;
    if (r >= half) return 1;                              //@ full
    int boards = 0;
    for (int c = r + 1; c < half; c++) {
      int a = c - r, b = n - 1 - r - c;
      if (taken[c] || distance[a] || distance[b]) continue;
      taken[c] = distance[a] = distance[b] = true;        //@ pair
      boards += 2 * pair(r + 1);                          //@ pair
      taken[c] = distance[a] = distance[b] = false;
    }
    return boards;                                        //@ back
  }

  static int countTiles(int size) {
    n = size;
    half = n / 2;
    if (n % 4 > 1) return 0;                              //@ none
    taken = new boolean[n];                               //@ begin
    distance = new boolean[n];
    return pair(0);                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int n, half;
vector<char> taken, distance_taken;

int pairUp(int r) {
  while (r < half && taken[r]) r++;
  if (r >= half) return 1;                                //@ full
  int boards = 0;
  for (int c = r + 1; c < half; c++) {
    int a = c - r, b = n - 1 - r - c;
    if (taken[c] || distance_taken[a] || distance_taken[b]) continue;
    taken[c] = distance_taken[a] = distance_taken[b] = true;   //@ pair
    boards += 2 * pairUp(r + 1);                          //@ pair
    taken[c] = distance_taken[a] = distance_taken[b] = false;
  }
  return boards;                                          //@ back
}

int countTiles(int size) {
  n = size;
  half = n / 2;
  if (n % 4 > 1) return 0;                                //@ none
  taken.assign(n, false);                                 //@ begin
  distance_taken.assign(n, false);
  return pairUp(0);                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Counts each four once', { times: '' }],
      ['Doubles only once', { times: '', end: '(n > 1 ? 2 : 1) * pair(0)' }],
      ['Looks at one slanting line only', { check: 'taken[c] || distance[a]' }],
      ['Leaves out boards with a middle', { none: 'n % 4 !== 0' }],
      ['Ignores the two that are left over', { none: 'n % 4 === 1 && n < 4', spare: true }],
    ].map(([name, { times = '2 * ', end = 'pair(0)', check = 'taken[c] || distance[a] || distance[b]', none = 'n % 4 > 1', spare }]) => ({
      name,
      js: `
function countTiles(n) {
  ${spare ? 'if (n < 2) return 1;' : `if (${none}) return 0;`}
  const half = ${spare ? '2 * Math.floor(n / 4)' : 'Math.floor(n / 2)'};
  const taken = new Array(n).fill(false);
  const distance = new Array(n).fill(false);

  function pair(r) {
    while (r < half && taken[r]) r++;
    if (r >= half) return 1;
    let boards = 0;
    for (let c = r + 1; c < half; c++) {
      const a = c - r, b = n - 1 - r - c;
      if (${check}) continue;
      taken[c] = distance[a] = distance[b] = true;
      boards += ${times}pair(r + 1);
      taken[c] = distance[a] = distance[b] = false;
    }
    return boards;
  }

  return ${end};
}
`,
    })),
    {
      name: 'Forgets the slanting lines',
      js: `
function countTiles(n) {
  if (n % 4 > 1) return 0;
  let boards = 1;
  for (let lines = Math.floor(n / 2); lines > 0; lines -= 2) boards *= 2 * (lines - 1);
  return boards;
}
`,
    },
  ],
  mistakes: [
    { title: 'Half a turn instead of a quarter', text: 'A board can look the same after half a turn and still change after a quarter. Then queens come in twos, not in fours. Of the boards with 12 queens 80 survive half a turn, but only 8 a quarter.' },
    { title: 'Mirroring the whole board only', text: 'It is easy to see that the mirror image of a good board is good again, so the count is even. But more is true: each four can be mirrored on its own, and the others do not notice. So every pair doubles the number.', wrong: 'Doubles only once', shows: { n: 13 } },
    { title: 'Two slanting lines, two distances', text: 'Each queen stands on a line that rises and on one that falls. After the turn they change places. Whoever notes only the distance c − r lets fours attack each other on the other lines.', wrong: 'Looks at one slanting line only', shows: { n: 9 } },
    { title: 'The queen in the middle', text: 'The middle of an odd board does not move in a turn, so one queen can stand there alone. She takes the two long slanting lines, with distance 0, and no four ever needs them.', wrong: 'Leaves out boards with a middle', shows: { n: 5 } },
  ],
  questions: [
    { q: 'Why does no four get the distance 0?', a: 'With distance 0 a queen stands on a long slanting line through the middle. Her partner after half a turn stands on the same line, so they attack each other. With r < c < n/2 this cannot happen.' },
    { q: 'Why are the two distances of a pair never equal?', a: 'c − r and n − 1 − r − c are equal only if c is exactly (n − 1)/2. That is the middle column of an odd board, and there the single queen stands.' },
    { q: 'Why are there so often none at all?', a: 'If n leaves 2 or 3 when divided by 4, the queens cannot be put into fours. With 8 and 9 rows the fours would fit, but the distances get in each other\'s way. From 12 to 45 rows there is a board whenever the fours fit. Further we have not counted.' },
    { q: 'How far does this way reach?', a: 'Every four more rows make seven to ten times the work. In a quick language 45 rows take a few seconds, and then the count is 1,795,233,792. Counting all peaceful boards has been done up to 27 rows only, with many computers and for months.' },
    { q: 'Could it be counted without a search?', a: 'Nobody knows a formula, neither for all boards nor for these. It is a question of pairs with different differences, and such questions are stubborn. Only the number of calls can be made smaller.' },
  ],
  related: ['place-n-queens', 'do-any-queens-attack-each-other', 'selections-that-can-be-halved'],
}
