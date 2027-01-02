const boardOf = (n, queens) => Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (queens[r] === c ? 'Q' : '.')))
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const columns = (xs) => `${xs.length === 1 ? 'column' : 'columns'} ${list(xs)}`
const rowsOut = (rows) => `Row${rows.length > 1 ? 's' : ''} ${list(rows)} ${rows.length > 1 ? 'have' : 'has'} no other free column. `

// Solutions with the first queen in the middle column. They are their own half when the board is mirrored
const middle = (n) => {
  if (n % 2 === 0) return 0
  const go = (queens) => (queens.length === n ? 1 : upTo(n).reduce((sum, c) => sum + (queens.every((q, r) => q !== c && Math.abs(q - c) !== queens.length - r) ? go([...queens, c]) : 0), 0))
  return go([(n - 1) / 2])
}

export default {
  rank: 8,
  title: 'Queens that leave each other alone',
  known: ['N queens', 'eight queens puzzle'],
  level: 'hard',
  tags: ['backtracking', 'recursion', 'bit tricks'],
  topics: ['stacks'],
  about: 'In how many ways can n queens stand on an n by n board so that none attacks another?',

  task: [
    'A queen in chess attacks along her row, her column and both diagonals. Place `n` queens on a board with `n` rows and `n` columns so that no queen attacks another.',
    'Return in how many different ways this can be done. Turned or mirrored boards count as different.',
  ],
  call: {
    name: 'countQueens',
    takes: { n: { type: 'int', label: 'Size of the board', min: 1, max: 10, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 4 }, out: 2, why: 'With the queens of the four rows in the columns 1, 3, 0, 2, and the mirror image 2, 0, 3, 1.' },
    { in: { n: 3 }, out: 0, why: 'A queen in the middle attacks everything. From any other square only one more queen fits.' },
    { in: { n: 1 }, out: 1, why: 'One queen on one square has nobody to attack.' },
  ],
  limits: [
    { is: 'n from 1 to 10', so: 'Ten queens on 100 squares could stand in 17 trillion ways. You cannot try them all.' },
  ],
  hints: [
    'How many queens can stand in one row? Use that to cut down the choices before you begin.',
    'Go row by row. When a row has no free square left, what do you have to change?',
    'Two squares share a diagonal when they are as many rows as columns apart.',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'board', look: 'board' } },
    *steps({ n }) {
      const draw = (say, queens, tone = {}) => ({ say, board: { rows: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (queens.some(([a, b]) => a === r && b === c) ? 'Q' : '.'))), tone } })
      const hit = upTo(n * n).map((i) => [Math.floor(i / n), i % n]).filter(([r, c]) => (r !== 1 || c !== 1) && (r === 1 || c === 1 || Math.abs(r - 1) === Math.abs(c - 1)))
      yield draw(`A board with ${n} rows and ${n} columns. ${n} queens have to stand on it.`, [])
      yield draw('A queen attacks along her row, her column and both diagonals, as far as the board goes.', [[1, 1]], { now: [[1, 1]], bad: hit })
      yield draw('So these two may not stand together: they share a diagonal.', [[0, 0], [2, 2]], { bad: [[0, 0], [2, 2]] })
      yield draw('Here nobody attacks anybody. That is one way.', [[0, 1], [1, 3], [2, 0], [3, 2]], { good: [[0, 1], [1, 3], [2, 0], [3, 2]] })
      yield draw('Its mirror image counts as another way.', [[0, 2], [1, 0], [2, 3], [3, 1]], { good: [[0, 2], [1, 0], [2, 3], [3, 1]] })
      yield draw('There are no others. Asked for is the number of ways: 2.', [[0, 2], [1, 0], [2, 3], [3, 1]])
    },
  },
  hidden: [
    { name: 'Two queens', in: { n: 2 }, breaks: 'Code that checks only one diagonal.', catches: ['Checks only one diagonal'] },
    { name: 'Five queens', in: { n: 5 }, breaks: 'Code that does not take the queen back.', catches: ['Does not take the queen back', 'Checks only one diagonal', 'Says whether there is a way, not how many'] },
    { name: 'Six queens', in: { n: 6 }, breaks: 'Code that says whether there is a way, not how many.', catches: ['Does not take the queen back', 'Checks only one diagonal', 'Says whether there is a way, not how many'] },
    { name: 'Seven queens', in: { n: 7 }, breaks: 'Code that does not take the queen back.', catches: ['Does not take the queen back', 'Checks only one diagonal', 'Says whether there is a way, not how many'] },
    { name: 'The usual chess board', in: { n: 8 }, breaks: 'Code that says whether there is a way, not how many.', catches: ['Does not take the queen back', 'Checks only one diagonal', 'Says whether there is a way, not how many'] },
    { name: 'Ten queens', in: { n: 10 }, breaks: 'Code that checks only one diagonal, or that does not take the queen back.', catches: ['Does not take the queen back', 'Checks only one diagonal', 'Says whether there is a way, not how many'] },
  ],
  random: (r) => ({ n: r.int(1, 5) }),

  approaches: [
    {
      id: 'row-by-row',
      name: 'Row by row, and take it back',
      time: 'O(n!)', space: 'O(n)',
      cost: 'The first row has n choices, the next at most n − 1, and so on. For each square the queens above are checked. Only the column in each row is stored.',
      idea: [
        'Eight queens on the 64 squares of a chess board: that would be more than four billion boards. But two queens never share a row. So every row needs exactly one, and only her column is left to choose. With 8 choices in each of 8 rows that leaves 16.8 million boards.',
        'Go down row by row. In each row try the columns from left to right, and take the first square that no queen above attacks.',
        'If a row has no free square, an earlier decision was wrong, whatever would come below. Go back one row at once and let that queen try her next free column. For the chess board about 2,000 boards are left to look at, most of them only half filled.',
      ],
      right: 'Any solution puts one queen in each row, and the search tries every column for every row unless a queen above already attacks it. A square is skipped only when it cannot be part of a solution with the queens above, so none is missed and none is counted twice.',
      use: 'The pattern behind many puzzles: decide one thing, go on, take it back. Good enough up to a board of about 10.',
      views: { board: { type: 'grid', label: 'board', look: 'board' } },
      *steps({ n }) {
        const queens = [], half = Math.floor(n / 2)
        let found = 0, placed = 0, mirror = 0, out = [], explained = false, last = null
        const attacker = (row, col) => queens.findIndex((c, r) => c === col || Math.abs(c - col) === row - r)
        const draw = (at, say, tone = {}, board = queens) => ({ at, say, vars: { found, row: Math.min(queens.length, n - 1) }, board: { rows: boardOf(n, board), tone } })
        yield draw('begin', `An empty board with ${n} ${n === 1 ? 'row' : 'rows'}. Each row needs one queen, so begin with row 0.`)
        function* place(row) {
          if (row === n) {
            found++
            last = [...queens]
            yield draw('found', `All ${n} queens stand in peace. That is solution ${found}.`, { good: queens.map((c, r) => [r, c]) })
            return
          }
          const hits = upTo(n).map((col) => attacker(row, col))
          const free = upTo(n).filter((col) => hits[col] < 0), taken = upTo(n).filter((col) => hits[col] >= 0)
          if (!free.length) {
            const by = [...new Set(hits)].sort((a, b) => a - b).map((r) => `${list(taken.filter((c) => hits[c] === r))} from row ${r}`)
            yield draw('check', explained ? `Every square of row ${row} is attacked. Go back.` : `Every square of row ${row} is attacked: ${by.join(', ')}. So the queens above cannot stay like this, whatever comes below. Go back.`, { bad: taken.map((c) => [row, c]) })
            explained = true
            return
          }
          for (const [i, col] of free.entries()) {
            // The right half of row 0 is the mirror image of the left one
            if (!row && col >= n - half) break
            queens.push(col)
            placed++
            if (queens[0] < half) mirror++
            const rows = out
            out = []
            yield draw(i ? ['back', 'check', 'place'] : ['check', 'place'], i
              ? `${rows.length ? rowsOut(rows) : ''}Row ${row}: take the queen from column ${free[i - 1]} and put her on the next free one, ${col}.`
              : `Row ${row}: column ${col} is ${free.length === 1 ? 'the only free one' : 'the first free one'}. Put a queen there.`, { now: [[row, col]], bad: taken.map((c) => [row, c]) })
            yield* place(row + 1)
            queens.pop()
          }
          out.push(row)
        }
        yield* place(0)
        if (half) {
          const more = found - middle(n)
          found += more
          const mirrored = more ? last.map((c) => n - 1 - c) : []
          yield draw(['check', 'place'], `Row 0, ${columns(upTo(n).slice(n - half))}: what begins here is the mirror image of what began on the left. The code tries it in the same way and finds ${more ? `${more} more, like this one` : 'nothing either'}.`, { good: mirrored.map((c, r) => [r, c]) }, mirrored)
        }
        yield draw('end', `Every way has been tried. There ${found === 1 ? 'is 1 solution' : `are ${found} solutions`}.${n > 2 ? ` A queen was put down ${placed + mirror} times, ${mirror} of them in the mirrored part. Filling every row in every way makes ${(n ** n).toLocaleString('en-US')} boards.` : ''}`)
        return found
      },
      code: {
        python: `
def count_queens(n):
    queens = []                                    #@ begin

    def attacked(row, col):                        #@ check
        return any(c == col or abs(c - col) == row - r   #@ check
                   for r, c in enumerate(queens))  #@ check

    def place(row):
        if row == n:
            return 1                               #@ found
        ways = 0
        for col in range(n):
            if not attacked(row, col):             #@ check
                queens.append(col)                 #@ place
                ways += place(row + 1)             #@ place
                queens.pop()                       #@ back
        return ways

    return place(0)                                #@ end
`,
        js: `
function countQueens(n) {
  const queens = [];                               //@ begin

  function attacked(row, col) {                    //@ check
    return queens.some((c, r) => c === col || Math.abs(c - col) === row - r);   //@ check
  }

  function place(row) {
    if (row === n) return 1;                       //@ found
    let ways = 0;
    for (let col = 0; col < n; col++) {
      if (attacked(row, col)) continue;            //@ check
      queens.push(col);                            //@ place
      ways += place(row + 1);                      //@ place
      queens.pop();                                //@ back
    }
    return ways;
  }

  return place(0);                                 //@ end
}
`,
        java: `
class Solution {
  static int countQueens(int n) {
    return place(new int[n], 0);                   //@ begin end
  }

  static boolean attacked(int[] queens, int row, int col) {        //@ check
    for (int r = 0; r < row; r++) {                                //@ check
      int c = queens[r];
      if (c == col || Math.abs(c - col) == row - r) return true;   //@ check
    }
    return false;
  }

  static int place(int[] queens, int row) {
    if (row == queens.length) return 1;            //@ found
    int ways = 0;
    for (int col = 0; col < queens.length; col++) {
      if (attacked(queens, row, col)) continue;    //@ check
      queens[row] = col;                           //@ place
      ways += place(queens, row + 1);              //@ place back
    }
    return ways;
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool attacked(const vector<int>& queens, int col) {                //@ check
  int row = queens.size();
  for (int r = 0; r < row; r++) {                                  //@ check
    if (queens[r] == col || abs(queens[r] - col) == row - r) return true;   //@ check
  }
  return false;
}

int place(vector<int>& queens, int n) {
  if ((int)queens.size() == n) return 1;           //@ found
  int ways = 0;
  for (int col = 0; col < n; col++) {
    if (attacked(queens, col)) continue;           //@ check
    queens.push_back(col);                         //@ place
    ways += place(queens, n);                      //@ place
    queens.pop_back();                             //@ back
  }
  return ways;
}

int countQueens(int n) {
  vector<int> queens;                              //@ begin
  return place(queens, n);                         //@ end
}
`,
      },
    },
    {
      id: 'taken-lines',
      name: 'Remember the taken lines as bits',
      time: 'O(n!)', space: 'O(n)',
      cost: 'The same search, but each square is checked in one step instead of one per queen above. On a board of 12 that is several times faster.',
      idea: [
        'Instead of asking each queen above, keep notes for the row that is next: which of its squares lie in a taken column, which on a diagonal that comes down to the left, which on one that comes down to the right. Each of the three notes is one number, and its bits stand for the columns.',
        'One row further down a diagonal has moved by one column. So all diagonals of a kind move with a single shift. Column 0 is the lowest bit, so one column to the left on the board is `>> 1` in the code, and one to the right is `<< 1`.',
        'The free squares of a row are the bits that are 0 in all three. `free & -free` keeps only the lowest 1 of them, and that is the first free column from the left.',
      ],
      right: 'A square is attacked exactly when its column or one of its two diagonals holds a queen. The shifts keep the diagonals in step with the row, so the three numbers together say the same as asking every queen above.',
      use: 'When boards get larger, or as an example of how bits replace a set of small numbers.',
      views: { board: { type: 'grid', label: 'board', look: 'board' }, taken: { type: 'grid', label: 'what is taken in the next free row' } },
      *steps({ n }) {
        const queens = [], all = (1 << n) - 1, half = Math.floor(n / 2)
        let found = 0, shifts = 0, out = [], last = null, told = false
        const bits = (x) => upTo(n).map((c) => (x >> c) & 1)
        const draw = (at, say, cols, left, right, tone = {}, board = queens) => ({
          at, say, vars: { found, row: Math.min(queens.length, n - 1) }, board: { rows: boardOf(n, board), tone },
          taken: { rows: [bits(cols), bits(left), bits(right)], left: ['columns', 'left', 'right'], top: upTo(n), tone: { bad: [cols, left, right].flatMap((x, r) => bits(x).flatMap((b, c) => (b ? [[r, c]] : []))) } },
        })
        yield draw('begin', 'Below are the notes for the next row: taken columns, diagonals that come down to the left, and those that come down to the right. Nothing is taken yet.', 0, 0, 0)
        function* place(cols, left, right) {
          const row = queens.length
          if (cols === all) {
            found++
            last = [...queens]
            yield draw('found', `All columns are taken, so ${n} ${n === 1 ? 'queen stands' : 'queens stand'}. That is solution ${found}.`, cols, 0, 0, { good: queens.map((c, r) => [r, c]) })
            return
          }
          const free = upTo(n).filter((c) => !((cols | left | right) >> c & 1)), taken = upTo(n).filter((c) => !free.includes(c)).map((c) => [row, c])
          if (!free.length) yield draw('free', `Row ${row}: each column has a 1 in at least one of the three. Nothing is free, go back.`, cols, left, right, { bad: taken })
          for (const [i, col] of free.entries()) {
            if (!row && col >= n - half) break
            const bit = 1 << col, rows = out
            out = []
            queens.push(col)
            yield draw(i ? 'place' : ['free', 'place'], i
              ? `${rows.length ? rowsOut(rows) : ''}Row ${row}: the queen moves on to the next free column, ${col}.${told ? '' : ' Each row has kept its own three numbers, so nothing has to be undone.'}`
              : row ? `Row ${row}: ${free.length === 1 ? 'only column' : 'the columns'} ${list(free)} ${free.length === 1 ? 'has' : 'have'} no 1 in any of the three. The queen takes ${free.length === 1 ? 'it' : `column ${col}`}.` : `Row ${row}: everything is free. The queen takes column ${col}.`, cols, left, right, { now: [[row, col]], bad: taken })
            if (i) told = true
            const next = [cols | bit, ((left | bit) >> 1), ((right | bit) << 1) & all]
            if (row + 1 < n && shifts++ < 2) {
              const hit = upTo(n).filter((c) => (next[0] | next[1] | next[2]) >> c & 1).map((c) => [row + 1, c])
              yield draw('place', shifts === 1
                ? `Notes for row ${row + 1}: her column stays taken. Her diagonals go on by one, ${col ? `to column ${col - 1} on the left` : 'off the board on the left'} and ${col < n - 1 ? `to column ${col + 1} on the right` : 'off the board on the right'}.`
                : `Notes for row ${row + 1}: all diagonals go on by one again, the old ones and hers, with one shift for each kind. No queen has to be asked.`, ...next, { now: [[row, col]], bad: hit })
            }
            yield* place(...next)
            queens.pop()
          }
          if (free.length) out.push(row)
        }
        yield* place(0, 0, 0)
        if (half) {
          const more = found - middle(n), mirrored = more ? last.map((c) => n - 1 - c) : []
          found += more
          yield draw(['free', 'place'], `Row 0, ${columns(upTo(n).slice(n - half))}: the mirror image of what began on the left. The code tries it in the same way and finds ${more ? `${more} more, like this one` : 'nothing either'}.`, 0, 0, 0, { good: mirrored.map((c, r) => [r, c]) }, mirrored)
        }
        yield draw('end', `Every way has been tried. There ${found === 1 ? 'is 1 solution' : `are ${found} solutions`}. The way was the same as before, but each row took one look at three numbers.`, 0, 0, 0)
        return found
      },
      code: {
        python: `
def count_queens(n):
    full = (1 << n) - 1

    def place(columns, left, right):
        if columns == full:
            return 1                                       #@ found
        ways = 0
        free = full & ~(columns | left | right)            #@ free
        while free:
            bit = free & -free                             #@ free
            free ^= bit
            ways += place(columns | bit,                   #@ place
                          (left | bit) >> 1,               #@ place
                          (right | bit) << 1)              #@ place
        return ways

    return place(0, 0, 0)                                  #@ begin end
`,
        js: `
function countQueens(n) {
  const full = (1 << n) - 1;

  function place(columns, left, right) {
    if (columns === full) return 1;                        //@ found
    let ways = 0;
    let free = full & ~(columns | left | right);           //@ free
    while (free) {
      const bit = free & -free;                            //@ free
      free ^= bit;
      ways += place(columns | bit, (left | bit) >> 1, (right | bit) << 1);   //@ place
    }
    return ways;
  }

  return place(0, 0, 0);                                   //@ begin end
}
`,
        java: `
class Solution {
  static int countQueens(int n) {
    return place((1 << n) - 1, 0, 0, 0);                   //@ begin end
  }

  static int place(int full, int columns, int left, int right) {
    if (columns == full) return 1;                         //@ found
    int ways = 0;
    int free = full & ~(columns | left | right);           //@ free
    while (free != 0) {
      int bit = free & -free;                              //@ free
      free ^= bit;
      ways += place(full, columns | bit, (left | bit) >> 1, (right | bit) << 1);   //@ place
    }
    return ways;
  }
}
`,
        cpp: `
int place(int full, int columns, int left, int right) {
  if (columns == full) return 1;                           //@ found
  int ways = 0;
  int free = full & ~(columns | left | right);             //@ free
  while (free) {
    int bit = free & -free;                                //@ free
    free ^= bit;
    ways += place(full, columns | bit, (left | bit) >> 1, (right | bit) << 1);   //@ place
  }
  return ways;
}

int countQueens(int n) {
  return place((1 << n) - 1, 0, 0, 0);                     //@ begin end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not take the queen back',
      js: `
function countQueens(n) {
  const columns = new Set(), up = new Set(), down = new Set();
  let count = 0;
  const place = (row) => {
    if (row === n) { count++; return; }
    for (let col = 0; col < n; col++) {
      if (columns.has(col) || up.has(row + col) || down.has(row - col)) continue;
      columns.add(col); up.add(row + col); down.add(row - col);
      place(row + 1);
    }
  };
  place(0);
  return count;
}
`,
    },
    {
      name: 'Checks only one diagonal',
      js: `
function countQueens(n) {
  const columns = Array(n).fill(false), down = new Set();
  const place = (row) => {
    if (row === n) return 1;
    let count = 0;
    for (let col = 0; col < n; col++) {
      if (columns[col] || down.has(row - col)) continue;
      columns[col] = true; down.add(row - col);
      count += place(row + 1);
      columns[col] = false; down.delete(row - col);
    }
    return count;
  };
  return place(0);
}
`,
    },
    {
      name: 'Says whether there is a way, not how many',
      js: `
function countQueens(n) {
  const fits = (at) => at.every((col, row) => at.every((other, r) => r <= row || (other !== col && Math.abs(other - col) !== r - row)));
  const place = (at) => {
    if (!fits(at)) return false;
    if (at.length === n) return true;
    for (let col = 0; col < n; col++) if (place([...at, col])) return true;
    return false;
  };
  return place([]) ? 1 : 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Not taking the queen back', text: 'After the call for the next row returns, the queen has to leave again. Without that, old queens stay on the board and block everything.', wrong: 'Does not take the queen back', shows: { n: 4 } },
    { title: 'Checking only one diagonal', text: 'Two squares share a diagonal when their row distance equals their column distance, in either direction. `Math.abs` covers both.', wrong: 'Checks only one diagonal', shows: { n: 3 } },
    { title: 'Trying every set of squares', text: 'Choosing 8 of 64 squares gives more than four billion boards. One queen per row brings it down to 16.8 million, one per column as well to 40,320, and checking early to about 2,000 visited boards.' },
  ],
  questions: [
    { q: 'How many solutions are there for the usual chess board?', a: 'For n = 8 there are 92. Counting boards that can be turned or mirrored into each other only once, 12 remain.' },
    { q: 'Is there a solution for every size?', a: 'For every n except 2 and 3. One solution can even be written down directly, without searching. Only counting all of them is hard.' },
    { q: 'Why is this called backtracking?', a: 'The search goes forward as long as it can and walks back along its own track when it is stuck, undoing one decision at a time.' },
    { q: 'How can it be made twice as fast?', a: 'Every solution has a mirror image. Let the first queen stand only in the left half and double the count. For odd n treat the middle column on its own.' },
  ],
  related: ['longest-increasing-subsequence', 'count-connected-groups'],
}
