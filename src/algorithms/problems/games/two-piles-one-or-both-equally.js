const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const span = (a, b) => (a === b ? String(a) : b === a + 1 ? `${a} and ${b}` : `${a} to ${b}`)
const lanterns = (k) => (k === 1 ? '1 lantern' : `${k} lanterns`)
const cellsOf = (left, right) => upTo(left + 1).flatMap((a) => upTo(right + 1).map((b) => [a, b]))
const board = (left, right, more) => ({ top: upTo(right + 1).map(String), left: upTo(left + 1).map(String), rows: upTo(left + 1).map(() => Array(right + 1).fill('')), ...more })
const reach = ([a, b]) => ([x, y]) => (x === a && y > b) || (y === b && x > a) || (x > a && x - a === y - b)
// The lost pair with the difference k, for the random inputs and the closing sentence only
const lostPair = (k) => { const a = Math.floor((k * (1 + Math.sqrt(5))) / 2); return [a, a + k] }
const isLost = (a, b) => String(lostPair(Math.abs(a - b))) === String([Math.min(a, b), Math.max(a, b)])
// A move from here to a lost pair, in words: only for lanes that are won
function good(left, right) {
  for (let k = 1; k <= Math.min(left, right); k++) if (isLost(left - k, right - k)) return { to: [left - k, right - k], text: `${lanterns(k)} on each side` }
  for (let k = 1; k <= left; k++) if (isLost(left - k, right)) return { to: [left - k, right], text: `${lanterns(k)} on the left` }
  for (let k = 1; k <= right; k++) if (isLost(left, right - k)) return { to: [left, right - k], text: `${lanterns(k)} on the right` }
  return null
}

export default {
  rank: 776,
  title: 'Two piles, one or both equally',
  known: ["Wythoff's game"],
  also: ['wythoff nim', 'corner the queen', 'take from one pile or the same from both', 'golden ratio game', 'cold positions'],
  level: 'very hard',
  tags: ['game theory', 'maths', 'dynamic programming'],
  topics: ['arrays'],
  about: 'Take any number from one of two piles, or the same number from both. The last piece wins. For which piles does the first player lose?',
  task: [
    'At dawn two lamplighters put out the lanterns of a lane. `left` lanterns still burn on the left side, and `right` on the right side.',
    'They take turns. In a turn one of them puts out as many lanterns as they like on **one** side, or the **same** number on both sides. At least one lantern has to go out in each turn.',
    'Who puts out the last lantern of the lane? That one has won, and the other one carries the ladder home. Return true if the one who begins can force this, however well the other one plays, otherwise false. If no lantern burns at the start, the one who begins cannot do anything and has lost.',
  ],
  call: {
    name: 'firstOneWins',
    takes: {
      left: { type: 'int', label: 'Lanterns left', min: 0, max: 50000, most: 7 },
      right: { type: 'int', label: 'Lanterns right', min: 0, max: 50000, most: 7 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { left: 4, right: 6 }, out: true, why: 'Put out one lantern on each side. That leaves 3 and 5, and from there every move lets the other one win.' },
    { in: { left: 2, right: 1 }, out: false, why: 'A move leaves 1 and 1, 0 and 1, 2 and 0 or 1 and 0. Each time the other one can put out all that is left in one turn.' },
    { in: { left: 5, right: 5 }, out: true, why: 'Put out 5 on each side, and the lane is dark.' },
    { in: { left: 7, right: 4 }, out: false, why: 'Whatever you put out, the other one can win. With 6 and 3 or with 5 and 2 the difference is 3 as well, and yet the one who begins wins there.' },
  ],
  limits: [
    { is: '0 to 50,000 lanterns on each side', so: 'That makes 2.5 billion different lanes, too many for a table. Look for what the lost ones have in common.' },
  ],
  hints: [
    'Which lanes can you clear in one turn? Now look for the smallest lane from which every move leads to one of these.',
    'Say 1 and 2 is a loss for the one to move. Can 1 and 7 be a loss as well? Can 5 and 6?',
    'Write down the first four losing lanes, the smaller number first. How large is the difference in each of them, and which numbers from 0 to 5 are used?',
  ],
  asks: {
    views: { lane: { type: 'grid', label: 'the burning lanterns of the lane' } },
    *steps({ left, right }) {
      const high = Math.max(left, right)
      const draw = (say, tone = {}, out = []) => ({ say, lane: { left: ['left', 'right'], rows: [left, right].map((k, side) => upTo(high).map((i) => (i >= k ? '' : out.some(([s, x]) => s === side && x === i) ? '' : '●'))), tone } })
      yield draw('4 lanterns burn on the left side of the lane and 6 on the right. Two lamplighters take turns.')
      yield draw('In a turn you may put out any number on one side, here 3 on the right.', { now: [[1, 3], [1, 4], [1, 5]] }, [[1, 3], [1, 4], [1, 5]])
      yield draw('Or the same number on both sides, here 2 and 2.', { now: [[0, 2], [0, 3], [1, 4], [1, 5]] }, [[0, 2], [0, 3], [1, 4], [1, 5]])
      yield draw('Not allowed: 1 on the left and 3 on the right. Both sides, but not the same number.', { bad: [[0, 3], [1, 3], [1, 4], [1, 5]] })
      yield draw('Whoever puts out the last lantern wins. With 4 and 6 the one who begins can make sure of that, so return true.', { good: [...upTo(left).map((i) => [0, i]), ...upTo(right).map((i) => [1, i])] })
    },
  },
  cases: [
    { name: 'No lantern at all', in: { left: 0, right: 0 } },
    { name: 'One side is dark already', in: { left: 0, right: 9 } },
    { name: 'Two sides that differ by one', in: { left: 3, right: 4 } },
    { name: 'Ten on the left, six on the right', in: { left: 10, right: 6 } },
    { name: 'A lost lane with larger numbers', in: { left: 21, right: 34 } },
    { name: 'One lantern more than a lost lane', in: { left: 22, right: 34 } },
    { name: 'The larger number of one, too few for it', in: { left: 13, right: 9 } },
    { name: 'A lost lane, the long side first', in: { left: 60, right: 37 } },
    { name: 'Between two lost lanes', in: { left: 24, right: 40 } },
  ],
  large: [40, 300, 50000],
  random(r, n = 7) {
    // Half of the lanes are lost ones, the others miss one often by a single lantern
    const most = Math.floor(n / 2.62), k = n > 7 ? r.int(Math.floor(most / 2), most) : r.int(0, most + 1), [a, b] = lostPair(k)
    if (b > n || r.chance(0.5)) {
      if (n <= 7) return { left: r.int(0, n), right: r.int(0, n) }
      return r.chance(0.5) ? { left: a - 1, right: b } : { left: b, right: a + 1 }
    }
    return r.chance(0.5) ? { left: a, right: b } : { left: b, right: a }
  },
  worst: (n) => ({ left: n, right: Math.max(0, n - 1) }),

  approaches: [
    {
      id: 'all-moves-of-every-lane',
      name: 'Try all moves from every lane',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the larger number of lanterns. There are up to n · n lanes, and from each one up to 3n moves. For 50,000 lanterns on each side that is more than a hundred trillion looks.',
      idea: [
        'Call a lane **lost** if the one who has the turn there loses against good play. The dark lane, 0 and 0, is lost: the other one has just put out the last lantern.',
        'Draw a board with a cell for each lane. The row says how many lanterns burn on the left, the column how many on the right. Putting out lanterns on the left goes straight up, on the right it goes to the left, and on both sides it goes up on the slant.',
        'Fill in the board from the top. If a move leads to a lost cell, the lane is won: make this move, and the other one has the trouble. If all moves lead to won cells, it is lost.',
      ],
      right: 'Every move goes up, to the left or both, so all cells it can lead to are filled in before. The dark lane is certain, and each other cell follows from the cells its moves lead to. Every move is tried, so the result holds however well the other one plays.',
      use: 'For lanes with a few hundred lanterns, and to see where the lost cells lie. That picture leads to the faster ways.',
      views: { lanes: { type: 'grid', label: 'down: left side, across: right side' } },
      *steps({ left, right }) {
        const lost = [], won = [], all = cellsOf(left, right)
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, lanes: board(left, right, { rows: upTo(left + 1).map((a) => upTo(right + 1).map((b) => (lost.some((q) => q[0] === a && q[1] === b) ? 'L' : won.some((q) => q[0] === a && q[1] === b) ? 'W' : ''))), tone: { bad: [...lost], ...tone } }) })
        const from = all.filter((q) => reach(q)([left, right]))
        yield draw('start', left + right ? `The row is the left side, the column the right side. Our lane is the last cell. A move goes up, to the left, or up on the slant.` : 'The board has a single cell, the dark lane.', { now: [[left, right]], pair: from })
        let told = 0
        for (let a = 0; a <= left; a++) {
          let run = []
          const close = function* () {
            if (!run.length) return
            const [x, y] = [run[0][1], run.at(-1)[1]], here = lost.find((q) => q[0] === a && q[1] < x)
            won.push(...run)
            const where = `Row ${a}, column${x < y ? 's' : ''} ${span(x, y)}: `, all0 = run.length > 1 ? 'All of them are won: W.' : 'So this is won: W.'
            yield draw('try', here
              ? told++ ? `${where}again you can go to the left, to the L. ${all0}` : `${where}go to the left, to the L. There the other one has the turn and loses. ${all0}`
              : `${where}a move leads up to an L, straight or on the slant. ${all0}`, { now: run })
            run = []
          }
          for (let b = 0; b <= right; b++) {
            const to = lost.filter((q) => reach(q)([a, b]))
            if (to.length) { run.push([a, b]); continue }
            yield* close()
            const moves = all.filter((q) => reach(q)([a, b]))
            lost.push([a, b])
            yield draw(['try', 'lost'], a + b ? `Row ${a}, column ${b}: every move leads to a W, and there the other one wins. So this cell is lost: L.` : 'Row 0, column 0: the lane is dark, and the other one has put out the last lantern. So this cell is lost: L.', { now: [[a, b]], pair: moves })
          }
          yield* close()
        }
        const wins = !lost.some((q) => q[0] === left && q[1] === right), move = wins ? good(left, right) : null
        yield draw('end', wins ? `The cell for ${left} and ${right} has a W, so return true. A good move: put out ${move.text}. That leaves ${move.to.join(' and ')}, an L.` : `The cell for ${left} and ${right} has an L, so return false.`, wins ? { good: [[left, right]], now: [move.to] } : { now: [[left, right]] })
        return wins
      },
      code: {
        python: `
def first_one_wins(left, right):
    lost = []                                                   #@ start
    for a in range(left + 1):
        lost.append([False] * (right + 1))
        for b in range(right + 1):
            won = any(lost[x][b] for x in range(a))             #@ try
            won = won or any(lost[a][y] for y in range(b))      #@ try
            for k in range(1, min(a, b) + 1):
                won = won or lost[a - k][b - k]                 #@ try
            if not won:
                lost[a][b] = True                               #@ lost
    return not lost[left][right]                                #@ end
`,
        js: `
function firstOneWins(left, right) {
  const lost = [];                                              //@ start
  for (let a = 0; a <= left; a++) {
    lost.push(Array(right + 1).fill(false));
    for (let b = 0; b <= right; b++) {
      let won = false;
      for (let x = 0; x < a; x++) if (lost[x][b]) won = true;   //@ try
      for (let y = 0; y < b; y++) if (lost[a][y]) won = true;   //@ try
      for (let k = 1; k <= a && k <= b; k++) {
        if (lost[a - k][b - k]) won = true;                     //@ try
      }
      if (!won) lost[a][b] = true;                              //@ lost
    }
  }
  return !lost[left][right];                                    //@ end
}
`,
        java: `
class Solution {
  static boolean firstOneWins(int left, int right) {
    boolean[][] lost = new boolean[left + 1][right + 1];          //@ start
    for (int a = 0; a <= left; a++) {
      for (int b = 0; b <= right; b++) {
        boolean won = false;
        for (int x = 0; x < a; x++) if (lost[x][b]) won = true;   //@ try
        for (int y = 0; y < b; y++) if (lost[a][y]) won = true;   //@ try
        for (int k = 1; k <= a && k <= b; k++) {
          if (lost[a - k][b - k]) won = true;                     //@ try
        }
        if (!won) lost[a][b] = true;                              //@ lost
      }
    }
    return !lost[left][right];                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool firstOneWins(int left, int right) {
  vector<vector<bool>> lost(left + 1, vector<bool>(right + 1));   //@ start
  for (int a = 0; a <= left; a++) {
    for (int b = 0; b <= right; b++) {
      bool won = false;
      for (int x = 0; x < a; x++) if (lost[x][b]) won = true;     //@ try
      for (int y = 0; y < b; y++) if (lost[a][y]) won = true;     //@ try
      for (int k = 1; k <= a && k <= b; k++) {
        if (lost[a - k][b - k]) won = true;                       //@ try
      }
      if (!won) lost[a][b] = true;                                //@ lost
    }
  }
  return !lost[left][right];                                      //@ end
}
`,
      },
    },
    {
      id: 'each-lost-cell-strikes-out',
      name: 'Let each lost cell strike out its lines',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the larger number of lanterns. Each of up to n rows passes up to n struck cells before it finds a free one, half a billion of them for 50,000. It is enough to note which lines are struck, so no board has to be kept.',
      idea: [
        'Turn the question round. From which cells can you get to a lost cell in one move? From all that stand below it, to the right of it, or on the slant down from it. These are won, so strike them out.',
        'Now go down row by row. In each row the first cell that nobody has struck out is lost, because no move from it leads to a lost cell. It strikes out its own three lines, like a queen in chess.',
        'Left and right may change places, so with 1 and 2 the cell 2 and 1 is lost too. A row that has its lost cell already is done.',
      ],
      right: 'A cell is struck out exactly when one move leads from it to a lost cell. When a row comes up, all lost cells above it have struck out their lines. So from the first free cell of the row no move leads to a lost cell: not up, not on the slant, and to the left of it all cells are won. That makes it lost, and it strikes out everything behind it.',
      use: 'To draw the board by hand. It also shows what to look for: how many lost cells can a row have, and how many can a slant have?',
      views: { lanes: { type: 'grid', label: 'down: left side, across: right side' } },
      *steps({ left, right }) {
        const [small, large] = [Math.min(left, right), Math.max(left, right)], all = cellsOf(left, right), lost = [], struck = [], partner = [], gaps = []
        const inside = ([a, b]) => a <= left && b <= right, same = (p) => (q) => p[0] === q[0] && p[1] === q[1]
        const draw = (at, say, tone = {}, vars = {}) => {
          const taken = Object.values(tone).flat()
          return { at, say, vars, lanes: board(left, right, { rows: upTo(left + 1).map((a) => upTo(right + 1).map((b) => (lost.some(same([a, b])) ? 'L' : ''))), tone: { bad: lost.filter(inside).filter((q) => !taken.some(same(q))), gone: struck.filter((q) => !taken.some(same(q))), ...tone } }) }
        }
        for (let a = 0; a <= small; a++) {
          if (partner[a] !== undefined) { yield draw('skip', `Row ${a} has its L already, at ${a} and ${partner[a]}. No row has two of them: from the right one you could go to the left one.`, inside([a, partner[a]]) ? { now: [[a, partner[a]]] } : {}, { a }); continue }
          let b = a
          while (partner[b] !== undefined || gaps.includes(b - a)) b++
          const gone = b ? `${b > 1 ? `columns ${span(0, b - 1)} are` : 'column 0 is'} struck out` : ''
          partner[a] = b; partner[b] = a; gaps.push(b - a)
          const both = a === b ? [[a, b]] : [[a, b], [b, a]], new0 = both.filter(inside)
          const first = new0[0]
          lost.push(both[0])
          yield draw(a ? 'search' : ['start', 'search'], !a
            ? '0 and 0 is the dark lane. Whoever has the turn there has lost, so this is the first L.'
            : `Row ${a}: ${gone}, so the first free cell is in column ${b}. ${inside(both[0]) ? `No move leads from there to an L. So ${a} and ${b} is lost: L.` : `${a} and ${b} is lost, but it lies outside this board.`}`, inside(both[0]) ? { now: [both[0]] } : {}, { a, b })
          lost.push(...both.slice(1))
          const lines = all.filter((q) => both.some((p) => reach(p)(q)) && !struck.some(same(q)))
          if (lines.length) {
            yield draw('strike', !a ? 'From the cells below it, to the right of it and on the slant one move leads there. They are all won, so strike them out.' : `Strike out its row, its column and its slant.${both.length > 1 && inside(both[1]) ? ` Left and right may change places, so ${b} and ${a} is lost too and strikes out its own lines.` : ''}`, { now: new0, pair: lines }, { a, b })
            struck.push(...lines)
          }
        }
        if (gaps.length > 2) yield draw([], `The L cells have the differences ${spoken(gaps)}, one after the other. On a slant the difference stays the same, and no slant can have two of them.`, { now: lost.filter(inside) })
        const wins = partner[small] !== large, move = wins ? good(left, right) : null
        yield draw('end', wins ? `${left} and ${right} is struck out, by the L at ${move.to.join(' and ')}. So the one who begins wins with ${move.text}. Return true.` : `${left} and ${right} is an L, so the one who begins loses. Return false.`, wins ? { good: [[left, right]], now: [move.to] } : { now: [[left, right]] })
        return wins
      },
      code: {
        python: `
def first_one_wins(left, right):
    small, large = min(left, right), max(left, right)
    number_done = [False] * (2 * small + 2)           #@ start
    slant_done = [False] * (2 * small + 2)            #@ start
    partner = [0] * (2 * small + 2)
    for a in range(small + 1):
        if number_done[a]:                            #@ skip
            continue
        b = a
        while number_done[b] or slant_done[b - a]:    #@ search
            b += 1
        number_done[a] = number_done[b] = True        #@ strike
        slant_done[b - a] = True                      #@ strike
        partner[a], partner[b] = b, a
    return partner[small] != large                    #@ end
`,
        js: `
function firstOneWins(left, right) {
  const small = Math.min(left, right), large = Math.max(left, right);
  const numberDone = Array(2 * small + 2).fill(false);   //@ start
  const slantDone = Array(2 * small + 2).fill(false);    //@ start
  const partner = Array(2 * small + 2).fill(0);
  for (let a = 0; a <= small; a++) {
    if (numberDone[a]) continue;                         //@ skip
    let b = a;
    while (numberDone[b] || slantDone[b - a]) b++;       //@ search
    numberDone[a] = numberDone[b] = true;                //@ strike
    slantDone[b - a] = true;                             //@ strike
    partner[a] = b;
    partner[b] = a;
  }
  return partner[small] !== large;                       //@ end
}
`,
        java: `
class Solution {
  static boolean firstOneWins(int left, int right) {
    int small = Math.min(left, right), large = Math.max(left, right);
    boolean[] numberDone = new boolean[2 * small + 2];   //@ start
    boolean[] slantDone = new boolean[2 * small + 2];    //@ start
    int[] partner = new int[2 * small + 2];
    for (int a = 0; a <= small; a++) {
      if (numberDone[a]) continue;                       //@ skip
      int b = a;
      while (numberDone[b] || slantDone[b - a]) b++;     //@ search
      numberDone[a] = numberDone[b] = true;              //@ strike
      slantDone[b - a] = true;                           //@ strike
      partner[a] = b;
      partner[b] = a;
    }
    return partner[small] != large;                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool firstOneWins(int left, int right) {
  int small = min(left, right), large = max(left, right);
  vector<bool> numberDone(2 * small + 2);                //@ start
  vector<bool> slantDone(2 * small + 2);                 //@ start
  vector<int> partner(2 * small + 2);
  for (int a = 0; a <= small; a++) {
    if (numberDone[a]) continue;                         //@ skip
    int b = a;
    while (numberDone[b] || slantDone[b - a]) b++;       //@ search
    numberDone[a] = numberDone[b] = true;                //@ strike
    slantDone[b - a] = true;                             //@ strike
    partner[a] = b;
    partner[b] = a;
  }
  return partner[small] != large;                        //@ end
}
`,
      },
    },
    {
      id: 'list-of-lost-pairs',
      name: 'Write down only the lost pairs',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the larger number of lanterns. Every pair uses up two numbers, so there are at most n pairs, and the search for the next free number only ever goes forward.',
      idea: [
        'Look at two lost pairs. They never share a number. If 1 and 2 is lost, 1 and 6 cannot be: put out 4 on the right, and the other one stands before 1 and 2.',
        'They never have the same difference either. 5 and 6 is not lost: put out 4 on each side, and again 1 and 2 is left.',
        'So the next lost pair needs two new numbers and a new difference. Take the **smallest number that is not used**, and the **next difference**: 0, 1, 2, 3 and so on. That gives 0 and 0, 1 and 2, 3 and 5, 4 and 7. Go on until the smaller number of the lane has its partner. If the larger number is this partner, the lane is lost, otherwise it is won.',
        'In the code `other` is the partner of the smaller side: of `low` and `high` the one that is not `small`.',
      ],
      right: [
        'Say the smallest free number is 4, and the differences 0, 1 and 2 are used. All numbers below 4 have their partners. Why is 4 and 7 lost? If you put out lanterns on both sides, the difference stays 3, and no earlier pair has that. If only on one side, 4 or 7 is still there, and no earlier pair has these numbers. So no move leads to a lost pair.',
        'And no other partner of 4 is possible. With a difference of 0, 1 or 2, the same number on both sides leads to the pair with that difference. With more than 3 you can put out lanterns on one side until 4 and 7 is left. So every number has exactly one partner, and the list has no gap.',
      ],
      use: 'For every size. For billions of lanterns there is even a formula, see the questions below.',
      views: { pairs: { type: 'grid', label: 'the lost pairs so far' }, numbers: { type: 'row', label: 'numbers that are used', index: false } },
      *steps({ left, right }) {
        const [small, large] = [Math.min(left, right), Math.max(left, right)], pairs = [], used = new Set()
        let columns = 0, last = 0
        for (let done = new Set(), k = 0; !done.has(small); k++) { let a = 0; while (done.has(a)) a++; done.add(a); done.add(a + k); columns = k + 1; last = Math.max(last, a + k) }
        const size = Math.max(columns, 4)
        const draw = (at, say, vars = {}, tone = {}, marks = {}) => {
          const taken = Object.values(marks).flat()
          return {
            at, say, vars, pairs: { left: ['smaller', 'larger', 'difference'], rows: [0, 1, 2].map((r) => upTo(size).map((k) => (pairs[k] ? [pairs[k][0], pairs[k][1], k][r] : ''))), tone },
            numbers: { cells: upTo(last + 1), tone: { kept: [...used].filter((x) => !taken.includes(x)), ...marks } },
          }
        }
        for (let gap = 0, low = 0; ; gap++) {
          const jumped = []
          while (used.has(low)) { jumped.push(low); low++ }
          const high = low + gap, column = [[0, gap], [1, gap], [2, gap]]
          pairs.push([low, high]); used.add(low); used.add(high)
          const over = jumped.slice(1)
          yield draw(gap ? ['low', 'pair'] : ['start', 'pair'], gap
            ? `${low} is the smallest unused number${gap !== 2 && over.length === 1 ? ` (${over[0]} has a partner)` : ''}, the next difference is ${gap}: ${low} and ${high}. ${gap === 1 ? 'After any move from there the rest can be cleared in one turn, so it is lost.' : gap === 2 ? `Every move keeps the ${low}, the ${high} or the difference ${gap}, and no earlier pair has any of these: lost.` : `Again no earlier pair has the ${low}, the ${high} or the difference ${gap}: lost.`}`
            : '0 and 0 is lost: the lane is dark, and the other one has put out the last lantern. The difference is 0.', { low, high, gap }, { now: column }, { now: low === high ? [low] : [low, high] })
          if (gap === 1) {
            yield draw([], 'Can another lost pair have the 1 or the 2 in it, say 1 and 6? No: put out 4 on the right, and 1 and 2 is left. So both numbers are used up.', { low, high, gap }, { pair: [[0, 1], [1, 1]] }, last > 5 ? { pair: [1, 2], bad: [6] } : { pair: [1, 2] })
            yield draw([], 'Can another lost pair have the difference 1, say 5 and 6? No: put out 4 on each side, and 1 and 2 is left. So this difference is used up too.', { low, high, gap }, { pair: [[2, 1]] }, last > 5 ? { bad: [5, 6] } : {})
          }
          if (low !== small && high !== small) continue
          const other = low + high - small, wins = other !== large, move = wins ? good(left, right) : null
          yield draw('end', wins ? `${small} has its partner: ${other}, not ${large}. So ${left} and ${right} is won, return true. A good move: put out ${move.text}, and ${move.to.join(' and ')} is left.` : `${small} has its partner: ${other}, and that is the other side of the lane. So ${left} and ${right} is lost, return false.`, { low, high, gap }, { [wins ? 'good' : 'bad']: [[0, gap], [1, gap]] }, { [wins ? 'good' : 'bad']: low === high ? [low] : [low, high] })
          return wins
        }
      },
      code: {
        python: `
def first_one_wins(left, right):
    small, large = min(left, right), max(left, right)
    used = [False] * (2 * small + 2)                #@ start
    low = gap = 0                                   #@ start
    while True:
        while used[low]:                            #@ low
            low += 1                                #@ low
        high = low + gap                            #@ pair
        if low == small or high == small:
            other = low + high - small              #@ end
            return other != large                   #@ end
        used[low] = used[high] = True               #@ pair
        gap += 1
`,
        js: `
function firstOneWins(left, right) {
  const small = Math.min(left, right), large = Math.max(left, right);
  const used = Array(2 * small + 2).fill(false);    //@ start
  let low = 0, gap = 0;                             //@ start
  while (true) {
    while (used[low]) low++;                        //@ low
    const high = low + gap;                         //@ pair
    if (low === small || high === small) {
      const other = low + high - small;             //@ end
      return other !== large;                       //@ end
    }
    used[low] = used[high] = true;                  //@ pair
    gap++;
  }
}
`,
        java: `
class Solution {
  static boolean firstOneWins(int left, int right) {
    int small = Math.min(left, right), large = Math.max(left, right);
    boolean[] used = new boolean[2 * small + 2];    //@ start
    int low = 0, gap = 0;                           //@ start
    while (true) {
      while (used[low]) low++;                      //@ low
      int high = low + gap;                         //@ pair
      if (low == small || high == small) {
        int other = low + high - small;             //@ end
        return other != large;                      //@ end
      }
      used[low] = used[high] = true;                //@ pair
      gap++;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool firstOneWins(int left, int right) {
  int small = min(left, right), large = max(left, right);
  vector<bool> used(2 * small + 2);                 //@ start
  int low = 0, gap = 0;                             //@ start
  while (true) {
    while (used[low]) low++;                        //@ low
    int high = low + gap;                           //@ pair
    if (low == small || high == small) {
      int other = low + high - small;               //@ end
      return other != large;                        //@ end
    }
    used[low] = used[high] = true;                  //@ pair
    gap++;
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that both sides may be used, and copies the other one',
      js: `
function firstOneWins(left, right) {
  return left !== right;
}
`,
    },
    {
      name: 'Gives up when the lane cannot be cleared in one turn',
      js: `
function firstOneWins(left, right) {
  return left + right > 0 && (left === 0 || right === 0 || left === right);
}
`,
    },
    {
      name: 'Pairs the smallest free number with the next free one',
      js: `
function firstOneWins(left, right) {
  const small = Math.min(left, right), large = Math.max(left, right);
  if (small === 0) return large !== 0;
  return !(small % 2 === 1 && large === small + 1);
}
`,
    },
    {
      name: 'Takes it for granted that the left side is the shorter one',
      js: `
function firstOneWins(left, right) {
  const used = Array(3 * (left + right) + 4).fill(false);
  for (let low = 0, gap = 0; low <= left; low++) {
    if (used[low]) continue;
    if (low === left) return low + gap !== right;
    used[low] = used[low + gap] = true;
    gap++;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Copying the moves of the other one', text: 'If only one side were allowed in a turn, equal sides would be a loss: whatever you put out, the other one puts out as many on the other side. Here equal sides are a win at once, because you may clear both together.', wrong: 'Forgets that both sides may be used, and copies the other one', shows: { left: 3, right: 3 } },
    { title: 'Looking only one turn ahead', text: 'You cannot clear 1 and 3 in one turn. But put out 1 on the right, and 1 and 2 is left. From there the other one cannot clear the lane, whatever they do, and after their move you can.', wrong: 'Gives up when the lane cannot be cleared in one turn', shows: { left: 1, right: 3 } },
    { title: 'Taking the next free number as partner', text: 'After 1 and 2 the smallest free number is 3. But its partner is not 4, because the difference 1 has been there already: put out 2 on each side, and 1 and 2 is left. The partner of 3 is 5.', wrong: 'Pairs the smallest free number with the next free one', shows: { left: 3, right: 4 } },
    { title: 'Expecting the smaller number on the left', text: 'The list has the pair 3 and 5, and the lane may be 5 and 3. Both sides play the same part, so put the smaller number first before you compare.', wrong: 'Takes it for granted that the left side is the shorter one', shows: { left: 5, right: 3 } },
  ],
  questions: [
    { q: 'Is there a formula without a list?', a: 'Yes. Multiply the difference by 1.6180339…, the golden ratio, and round down: that is the smaller number of the lost pair. For the difference 3 it is 4.85, so 4, and 4 + 3 = 7. Take many digits: with 1.6 the first wrong pair comes at the difference 13.' },
    { q: 'What does this have to do with a chess queen?', a: 'Put a queen on a board and let two players move her in turn, only up, to the left or up on the slant. Whoever brings her into the corner wins. That is the same game: the row is the left side of the lane, the column the right side.' },
    { q: 'How do I find the winning move?', a: 'Compare the lane with the pair that has the same difference. If that pair is smaller, put out the same number on both sides to get there. Otherwise look up the partner of each of your two numbers: one of them can be reached by putting out lanterns on one side.' },
    { q: 'Why does XOR not help here, as it does for piles of stones?', a: 'With XOR two piles are lost exactly if they are equal. That needs a game in which each turn changes one pile only. The move on both sides breaks this rule, so the two sides cannot be looked at one by one.' },
    { q: 'Do the pairs contain every number?', a: 'Yes, each number from 1 on exactly once. The smallest free number is always used next, so none is forgotten, and a used number never comes back.' },
  ],
  related: ['piles-of-stones', 'take-a-square-number', 'which-first-move-wins', 'place-n-queens'],
}
