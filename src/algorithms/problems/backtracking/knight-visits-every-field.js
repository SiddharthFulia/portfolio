const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
const some = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`
const names = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const name = ([r, c]) => `${r},${c}`
const isJump = ([r, c], [y, x]) => Math.abs((y - r) * (x - c)) === 2

// trail is the list of fields the knight has been on
const board = (rows, cols, trail, tone = {}) => ({
  rows: Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => { const at = trail.findIndex(([y, x]) => y === r && x === c); return at < 0 ? '' : at + 1 })),
  left: Array.from({ length: rows }, (_, r) => r), top: Array.from({ length: cols }, (_, c) => c), tone,
})
const freeFrom = (rows, cols, trail, [r, c]) => JUMPS.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && !trail.some(([p, q]) => p === y && q === x))
// The free fields nobody can get to any more, or two or more that could only be the last
function lostFields(rows, cols, trail) {
  const none = [], single = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (trail.some(([y, x]) => y === r && x === c)) continue
    const ways = freeFrom(rows, cols, trail, [r, c]).length + (isJump(trail.at(-1), [r, c]) ? 1 : 0)
    if (ways < 2) (ways ? single : none).push([r, c])
  }
  return none.length ? none : single.length > 1 ? single : []
}
// How many fields the plain search still enters from here, if none of them helps
const effort = (rows, cols, trail) => freeFrom(rows, cols, trail, trail.at(-1)).reduce((sum, q) => sum + 1 + effort(rows, cols, [...trail, q]), 0)
const isWalk = (got, rows, cols, row, col) => {
  if (got.length !== rows || got.some((line) => !Array.isArray(line) || line.length !== cols)) return false
  const at = []
  got.forEach((line, r) => line.forEach((step, c) => { at[step] = [r, c] }))
  if (at.length !== rows * cols + 1 || at[1]?.[0] !== row || at[1]?.[1] !== col) return false
  for (let i = 1; i <= rows * cols; i++) if (!at[i] || (i > 1 && !isJump(at[i - 1], at[i]))) return false
  return true
}

// The choices so far as a tree that grows. A red circle is a branch nobody follows, its note says how much hangs there.
function sprout() {
  const cells = [''], kids = [[]], notes = {}
  const add = (under, text) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); return id }
  // With more than eight ends only what hangs beside the way down stays open, or a phone is too narrow
  const draw = (way, tone) => {
    const shown = kids.filter((k) => !k.length).length > 8 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids, seen = new Set([0, ...shown.flat()])
    return { cells: [...cells], kids: shown.map((k) => [...k]), notes: { ...notes }, tone: Object.fromEntries(Object.entries(tone).map(([look, ids]) => [look, ids.filter((id) => seen.has(id))])) }
  }
  return { add, draw, notes }
}

// The walk of the first two solutions. A careful knight looks for lost fields after each jump.
function* search({ rows, cols, row, col }, careful) {
  const size = rows * cols, trail = [[row, col]], line = [0], gone = [], cut = [], tree = sprout()
  let entered = 1, saved = 0, told = 0, furthest = 0
  const draw = (at, say, tone, look) => ({ at, say, vars: { step: trail.length, entered }, board: board(rows, cols, trail, tone), tree: tree.draw(line, look === 'bad' ? { gone, now: line.slice(1, -1), bad: [...cut, ...line.slice(1).slice(-1)] } : { gone, bad: cut, [look]: line.slice(1) }) })
  const all = () => trail.map((q) => q)
  // Long searches are told in full at the beginning only, later just what gets further than ever
  const loud = () => { const more = trail.length > furthest; furthest = Math.max(furthest, trail.length); return told < 40 || more }
  function* run(lead, marks) {
    let next, lost, forced = 0
    for (;;) {
      if (trail.length === size) break
      lost = careful ? lostFields(rows, cols, trail) : []
      next = freeFrom(rows, cols, trail, trail.at(-1))
      if (lost.length || next.length !== 1) break
      trail.push(next[0]); entered++; forced++
    }
    const on = `${lead}${forced ? `${lead ? 'Then ' : ''}${some(forced, 'jump')} without a choice. ` : ''}`, last = trail.at(-1)
    if (trail.length === size) {
      yield draw([...marks, 'done'], `${on}${size === 1 ? 'The board has only one field. Done.' : `That is number ${size}, and every field has been visited once.`}`, { good: all() }, 'good')
      return true
    }
    if (lost.length) {
      const n = effort(rows, cols, trail), id = line.at(-1)
      saved += n
      if (id) { cut.push(id); if (n) tree.notes[id] = `−${n}` }
      const why = freeFrom(rows, cols, trail, lost[0]).length + (isJump(last, lost[0]) ? 1 : 0) === 0 ? `Nobody can get to ${names(lost.slice(0, 3).map(name))} any more.` : `${names(lost.slice(0, 3).map(name))} have only one way each, so ${lost.length > 2 ? 'all of them' : 'both'} would have to be the last.`
      if (loud()) { told++; yield draw([...marks, 'lost'], `${on}${why} Turn round${n ? `, that saves ${some(n, 'field')}` : ''}.`, { now: [last], bad: lost }, 'bad') }
      return false
    }
    if (!next.length) {
      if (loud()) { told++; yield draw([...marks, 'stuck'], `${on}From ${name(last)} no free field can be reached, and only ${trail.length} of ${size} are done. A dead end.`, { bad: [last] }, 'bad') }
      return false
    }
    if (loud()) { told++; yield draw([...marks, 'free'], `${on}From ${name(last)} the knight can go to ${names(next.map(name)).replace(' and ', ' or ')}. Try ${name(next[0])} first.`, { now: [last], pair: next }, 'now') }
    for (const [i, q] of next.entries()) {
      const id = tree.add(line.at(-1), name(q)), before = trail.length
      line.push(id); trail.push(q); entered++
      if (yield* run(i ? `Back to number ${before}, now go to ${name(q)}. ` : `Go to ${name(q)}. `, i ? ['back'] : [])) return true
      trail.length = before; line.pop()
      if (!cut.includes(id)) gone.push(id)
    }
    return false
  }
  const ok = yield* run('', [])
  if (!ok) line.length = 1
  const sum = careful ? `${some(entered, 'field')} entered.${saved ? ` The red circles saved ${saved.toLocaleString('en-US')} more.` : ''}` : `${some(entered, 'field')} entered, ${ok ? (entered > size ? `${entered - size} of them in vain` : 'none in vain') : 'all in vain'}.`
  yield draw('end', `${ok ? 'The walk is found.' : 'No way is left, so there is no walk from here.'} ${sum}`, { [ok ? 'good' : 'bad']: ok ? all() : [[row, col]] }, ok ? 'good' : 'bad')
  return ok ? board(rows, cols, trail).rows : []
}

export default {
  rank: 553,
  title: 'A knight visits every field',
  known: ['knight\'s tour', 'Warnsdorff\'s rule', 'Hamiltonian path'],
  also: ['knights tour problem', 'Warnsdorff heuristic'],
  level: 'hard',
  tags: ['backtracking', 'depth-first search', 'greedy', 'matrix'],
  topics: ['graph-traversal', 'stacks'],
  about: 'Lead a knight over a chessboard so that it lands on each field exactly once.',

  task: [
    'A knight stands on an empty board with `rows` rows and `cols` columns, on the field in row `row` and column `col`. Both are counted from 0. It moves as in chess: two fields in one direction and one field to the side.',
    'Lead it over the whole board so that it lands on every field exactly once. It need not come back to the beginning.',
    'Return the board with the number of each visit: 1 on the first field, 2 on the next, and so on. Any walk that works is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'knightWalk',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 8, most: 4 },
      cols: { type: 'int', label: 'Columns', min: 1, max: 8, most: 5 },
      row: { type: 'int', label: 'Start row', min: 0, max: 7 },
      col: { type: 'int', label: 'Start column', min: 0, max: 7 },
    },
    gives: 'int[][]',
    valid: ({ rows, cols, row, col }) => (row >= rows || col >= cols ? 'The first field has to be on the board. Rows and columns are counted from 0.' : undefined),
  },
  same: (got, want, { rows, cols, row, col }) => Array.isArray(got) && (want.length ? isWalk(got, rows, cols, row, col) : got.length === 0),
  examples: [
    { in: { rows: 3, cols: 4, row: 0, col: 3 }, out: [[10, 7, 4, 1], [5, 2, 11, 8], [12, 9, 6, 3]], why: 'From 1 in the corner the knight jumps to 2, then to 3, and field 12 is the last. Each step is two fields one way and one to the side.' },
    { in: { rows: 3, cols: 3, row: 0, col: 0 }, out: [], why: 'No knight ever reaches the field in the middle: two fields further on is always outside.' },
    { in: { rows: 3, cols: 4, row: 0, col: 1 }, out: [], why: 'Same board as before, but from this field every walk ends too early.' },
    { in: { rows: 1, cols: 1, row: 0, col: 0 }, out: [[1]], why: 'The knight is there already.' },
  ],
  limits: [
    { is: '1 to 8 rows and 1 to 8 columns', so: 'On the full chessboard a walk has 63 jumps with up to 8 choices each. Trying them in a fixed order can take longer than anybody lives.', met: ({ rows, cols }) => rows === 8 && cols === 8 },
    { is: 'The first field is on the board', so: 'Whether a walk exists can depend on where it begins.' },
  ],
  hints: [
    'What do you have to undo when the knight is stuck in the middle of the board?',
    'A free field needs a jump that leads in and one that leads on. What does it mean if only one of its neighbours is still free?',
    'You can go to a field in the middle with six ways on, or into a corner with one. Which of the two will still be there later?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'number of the visit', look: 'board' } },
    *steps() {
      const way = [[0, 3], [1, 1], [2, 3], [0, 2], [1, 0], [2, 2], [0, 1], [1, 3], [2, 1], [0, 0], [1, 2], [2, 0]]
      const draw = (say, n, tone) => ({ say, board: board(3, 4, way.slice(0, n), tone) })
      yield draw('A small board with 3 rows and 4 columns. The knight stands in row 0, column 3. This is visit number 1.', 1, { now: [[0, 3]] })
      yield draw('From there it can jump to two fields: two to the left and one down, or two down and one to the left.', 1, { now: [[0, 3]], pair: [[1, 1], [2, 2]] })
      yield draw('It may jump over other fields, but only the field where it lands counts as visited.', 2, { now: [[1, 1]], kept: [[0, 3]] })
      yield draw('After visit 3 it could go back to field 2. That is not allowed, each field may be used once only.', 3, { now: [[2, 3]], bad: [[1, 1]] })
      yield draw('Twelve fields, twelve visits. Return this board. Another walk with the same beginning would be just as right.', 12, { good: way })
    },
  },
  hidden: [
    { name: 'The board standing upright', in: { rows: 4, cols: 3, row: 3, col: 2 }, breaks: 'Code that always begins in the upper left corner.', catches: ['Leaves the numbers standing when it steps back', 'Always begins in the upper left corner', 'Takes any three fields for a jump, also in a straight line'] },
    { name: 'A single row', in: { rows: 1, cols: 5, row: 0, col: 2 }, breaks: 'Code that returns the half finished board when there is no walk.', catches: ['Returns the half finished board when there is no walk'] },
    { name: 'Four by four has no walk', in: { rows: 4, cols: 4, row: 0, col: 0 }, breaks: 'Code that takes any three fields for a jump, also in a straight line.', catches: ['Returns the half finished board when there is no walk', 'Takes any three fields for a jump, also in a straight line'] },
    { name: 'An odd board from the wrong colour', in: { rows: 3, cols: 5, row: 0, col: 1 }, breaks: 'Code that returns the half finished board when there is no walk.', catches: ['Returns the half finished board when there is no walk'] },
    { name: 'The rule leads into dead ends here', in: { rows: 3, cols: 7, row: 2, col: 2 }, breaks: 'Code that leaves the numbers standing when it steps back.', catches: ['Leaves the numbers standing when it steps back', 'Always begins in the upper left corner', 'Takes any three fields for a jump, also in a straight line'] },
    { name: 'Five by five from the middle', in: { rows: 5, cols: 5, row: 2, col: 2 }, breaks: 'Code that always begins in the upper left corner, or that leaves the numbers standing when it steps back.', catches: ['Leaves the numbers standing when it steps back', 'Always begins in the upper left corner', 'Takes any three fields for a jump, also in a straight line'] },
    { name: 'Five by six from the edge', in: { rows: 5, cols: 6, row: 0, col: 3 }, breaks: 'Code that takes any three fields for a jump, also in a straight line.', catches: ['Leaves the numbers standing when it steps back', 'Always begins in the upper left corner', 'Takes any three fields for a jump, also in a straight line'] },
    { name: 'Random, size 64', size: 64, make: 'random', breaks: 'Ways that are right but too slow. “Jump on, and take back what fails” runs out of time here in Python.', catches: ['jump-and-take-back: python', 'Leaves the numbers standing when it steps back', 'Takes any three fields for a jump, also in a straight line'], near: ['jump-and-take-back: js, java, cpp'] },
    { name: 'Hardest, size 64', size: 64, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Jump on, and take back what fails” runs out of time here.', catches: ['jump-and-take-back', 'Leaves the numbers standing when it steps back', 'Takes any three fields for a jump, also in a straight line'] },
  ],
  random: (r, n) => {
    const [rows, cols, row, col] = n > 60 ? [8, 8, ...r.pick([[0, 4], [3, 0], [3, 7], [5, 4], [2, 1], [1, 2]])]
      : n > 30 ? [6, 6, ...r.pick([[0, 5], [1, 4], [1, 3], [2, 1], [4, 0], [5, 0], [5, 4]])]
        : n > 12 ? [4, 5, ...r.pick([[0, 1], [0, 2], [3, 2], [3, 4]])] : r.pick([[3, 4], [4, 3], [3, 4], [4, 3], [3, 5], [2, 4], [4, 4], [1, 4]])
    return { rows, cols, row: row ?? r.int(0, rows - 1), col: col ?? r.int(0, cols - 1) }
  },
  worst: (n) => (n > 60 ? { rows: 8, cols: 8, row: 0, col: 2 } : n > 30 ? { rows: 6, cols: 6, row: 0, col: 0 } : { rows: 4, cols: 5, row: 0, col: 0 }),

  approaches: [
    {
      id: 'jump-and-take-back',
      name: 'Jump on, and take back what fails',
      time: 'O(8ⁿ)', space: 'O(n)',
      cost: 'At each of the n fields there are up to 8 jumps, so in the worst case 8 · 8 · … ways. On 3 by 4 fields it enters 62 fields for a walk of 12. From row 0, column 0 it takes 8,840 on 5 by 5 and 8 million on 8 by 8, and from most other fields there far more.',
      idea: [
        'Write the number of the visit on the field, then try the eight jumps in a fixed order. For each one that leads to a free field, go there and continue in the same way.',
        'If no jump is left and fields are still free, the knight is stuck. Then wipe the number out, go back one field and try the next jump from there.',
      ],
      right: 'A field carries a number exactly while it is part of the present walk, because the number is wiped out on the way back. So no field is used twice, and every possible walk is tried until one covers the board. If none does, there is none.',
      use: 'As the base for the better ways, and for tiny boards. On its own it gets lost: a mistake at the beginning is only corrected after everything behind it has been tried.',
      views: { board: { type: 'grid', label: 'the walk so far', look: 'board' }, tree: { type: 'tree', label: 'one circle for each choice' } },
      steps: (input) => search(input, false),
      code: {
        python: `
JUMPS = [(1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2)]

def knight_walk(rows, cols, row, col):
    board = [[0] * cols for _ in range(rows)]

    def go(r, c, step):
        board[r][c] = step
        if step == rows * cols:
            return True                         #@ done
        for down, right in JUMPS:
            y, x = r + down, c + right
            if 0 <= y < rows and 0 <= x < cols and board[y][x] == 0:   #@ free
                if go(y, x, step + 1):
                    return True
        board[r][c] = 0                         #@ back
        return False                            #@ stuck

    return board if go(row, col, 1) else []     #@ end
`,
        js: `
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

function knightWalk(rows, cols, row, col) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));

  function go(r, c, step) {
    board[r][c] = step;
    if (step === rows * cols) return true;      //@ done
    for (const [down, right] of JUMPS) {
      const y = r + down, x = c + right;
      if (y >= 0 && y < rows && x >= 0 && x < cols && board[y][x] === 0) {   //@ free
        if (go(y, x, step + 1)) return true;
      }
    }
    board[r][c] = 0;                            //@ back
    return false;                               //@ stuck
  }

  return go(row, col, 1) ? board : [];          //@ end
}
`,
        java: `
class Solution {
  static final int[] DOWN = {1, 2, 2, 1, -1, -2, -2, -1};
  static final int[] RIGHT = {2, 1, -1, -2, -2, -1, 1, 2};

  static int[][] knightWalk(int rows, int cols, int row, int col) {
    int[][] board = new int[rows][cols];
    return go(board, row, col, 1) ? board : new int[0][];   //@ end
  }

  static boolean go(int[][] board, int r, int c, int step) {
    int rows = board.length, cols = board[0].length;
    board[r][c] = step;
    if (step == rows * cols) return true;       //@ done
    for (int j = 0; j < 8; j++) {
      int y = r + DOWN[j], x = c + RIGHT[j];
      if (y >= 0 && y < rows && x >= 0 && x < cols && board[y][x] == 0) {   //@ free
        if (go(board, y, x, step + 1)) return true;
      }
    }
    board[r][c] = 0;                            //@ back
    return false;                               //@ stuck
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int DOWN[] = {1, 2, 2, 1, -1, -2, -2, -1}, RIGHT[] = {2, 1, -1, -2, -2, -1, 1, 2};

bool go(vector<vector<int>>& board, int r, int c, int step) {
  int rows = board.size(), cols = board[0].size();
  board[r][c] = step;
  if (step == rows * cols) return true;         //@ done
  for (int j = 0; j < 8; j++) {
    int y = r + DOWN[j], x = c + RIGHT[j];
    if (y >= 0 && y < rows && x >= 0 && x < cols && board[y][x] == 0) {   //@ free
      if (go(board, y, x, step + 1)) return true;
    }
  }
  board[r][c] = 0;                              //@ back
  return false;                                 //@ stuck
}

vector<vector<int>> knightWalk(int rows, int cols, int row, int col) {
  vector<vector<int>> board(rows, vector<int>(cols, 0));
  if (go(board, row, col, 1)) return board;     //@ end
  return {};
}
`,
      },
    },
    {
      id: 'no-field-left-behind',
      name: 'Turn round when a field is cut off',
      time: 'O(n · 8ⁿ)', space: 'O(n)',
      cost: 'After each jump all free fields are looked at, 8 neighbours each. That makes a jump dearer, but there are far fewer: 22 instead of 62 on the small board, 38 instead of 8,840 on 5 by 5 from row 0, column 0.',
      idea: [
        'The plain search only notices at the very end that a corner was left behind. But that was settled long before: at the moment when the last field next to this corner was used.',
        'So count after each jump, for every free field, how many ways lead to it: free fields one jump away, and the knight itself if it stands one jump away. With 0 ways the field is lost.',
        'With just 1 way the knight can get in but not out again, so this field has to be the last. One such field is fine. If there are two, one of them will be left over. In both cases turn round at once.',
      ],
      right: 'A field in the middle of the walk needs two jumps, one in and one out, to two different fields that are still free or hold the knight. Only the last field needs just one. So the check never throws away a walk that could still succeed, it only sees earlier that none is there.',
      use: 'For searches that have to cover everything: puzzles with pieces to fill a box, routes through all places. Ask what every open part still needs, not only what comes next.',
      views: { board: { type: 'grid', label: 'the walk so far, red: cut off', look: 'board' }, tree: { type: 'tree', label: 'red: turned round, with the fields saved' } },
      steps: (input) => search(input, true),
      code: {
        python: `
JUMPS = [(1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2)]

def knight_walk(rows, cols, row, col):
    board = [[0] * cols for _ in range(rows)]
    fields = [(r, c) for r in range(rows) for c in range(cols)]

    def free(r, c):
        around = [(r + down, c + right) for down, right in JUMPS]
        inside = [(y, x) for y, x in around if 0 <= y < rows and 0 <= x < cols]
        return [(y, x) for y, x in inside if board[y][x] == 0]

    def cut_off(r, c):
        single = 0
        for y, x in fields:
            if board[y][x] == 0:
                ways = len(free(y, x)) + (abs((y - r) * (x - c)) == 2)
                if ways == 0:
                    return True
                single += ways == 1
        return single > 1

    def go(r, c, step):
        board[r][c] = step
        if step == rows * cols:
            return True                         #@ done
        if not cut_off(r, c):                   #@ lost
            for y, x in free(r, c):             #@ free
                if go(y, x, step + 1):
                    return True
        board[r][c] = 0                         #@ back
        return False                            #@ stuck

    return board if go(row, col, 1) else []     #@ end
`,
        js: `
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

function knightWalk(rows, cols, row, col) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));

  function free(r, c) {
    const around = JUMPS.map(([down, right]) => [r + down, c + right]);
    return around.filter(([y, x]) => board[y]?.[x] === 0);
  }

  function cutOff(r, c) {
    let single = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (board[y][x]) continue;
        const beside = Math.abs((y - r) * (x - c)) === 2;
        const ways = free(y, x).length + (beside ? 1 : 0);
        if (ways === 0) return true;
        if (ways === 1) single++;
      }
    }
    return single > 1;
  }

  function go(r, c, step) {
    board[r][c] = step;
    if (step === rows * cols) return true;      //@ done
    if (!cutOff(r, c)) {                        //@ lost
      for (const [y, x] of free(r, c)) {        //@ free
        if (go(y, x, step + 1)) return true;
      }
    }
    board[r][c] = 0;                            //@ back
    return false;                               //@ stuck
  }

  return go(row, col, 1) ? board : [];          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[] DOWN = {1, 2, 2, 1, -1, -2, -2, -1};
  static final int[] RIGHT = {2, 1, -1, -2, -2, -1, 1, 2};
  static int rows, cols;
  static int[][] board;

  static int[][] knightWalk(int height, int width, int row, int col) {
    rows = height;
    cols = width;
    board = new int[rows][cols];
    return go(row, col, 1) ? board : new int[0][];   //@ end
  }

  static List<int[]> free(int r, int c) {
    List<int[]> fields = new ArrayList<>();
    for (int j = 0; j < 8; j++) {
      int y = r + DOWN[j], x = c + RIGHT[j];
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      if (board[y][x] == 0) fields.add(new int[]{y, x});
    }
    return fields;
  }

  static boolean cutOff(int r, int c) {
    int single = 0;
    for (int y = 0; y < rows; y++) {
      for (int x = 0; x < cols; x++) {
        if (board[y][x] > 0) continue;
        boolean beside = Math.abs((y - r) * (x - c)) == 2;
        int ways = free(y, x).size() + (beside ? 1 : 0);
        if (ways == 0) return true;
        if (ways == 1) single++;
      }
    }
    return single > 1;
  }

  static boolean go(int r, int c, int step) {
    board[r][c] = step;
    if (step == rows * cols) return true;       //@ done
    if (!cutOff(r, c)) {                        //@ lost
      for (int[] next : free(r, c)) {           //@ free
        if (go(next[0], next[1], step + 1)) return true;
      }
    }
    board[r][c] = 0;                            //@ back
    return false;                               //@ stuck
  }
}
`,
        cpp: `
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

const int DOWN[] = {1, 2, 2, 1, -1, -2, -2, -1}, RIGHT[] = {2, 1, -1, -2, -2, -1, 1, 2};

struct Knight {
  int rows, cols;
  vector<vector<int>> board;

  vector<pair<int, int>> free(int r, int c) {
    vector<pair<int, int>> fields;
    for (int j = 0; j < 8; j++) {
      int y = r + DOWN[j], x = c + RIGHT[j];
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      if (board[y][x] == 0) fields.push_back({y, x});
    }
    return fields;
  }

  bool cutOff(int r, int c) {
    int single = 0;
    for (int y = 0; y < rows; y++) {
      for (int x = 0; x < cols; x++) {
        if (board[y][x]) continue;
        bool beside = abs((y - r) * (x - c)) == 2;
        int ways = free(y, x).size() + (beside ? 1 : 0);
        if (ways == 0) return true;
        if (ways == 1) single++;
      }
    }
    return single > 1;
  }

  bool go(int r, int c, int step) {
    board[r][c] = step;
    if (step == rows * cols) return true;       //@ done
    if (!cutOff(r, c)) {                        //@ lost
      for (auto [y, x] : free(r, c)) {          //@ free
        if (go(y, x, step + 1)) return true;
      }
    }
    board[r][c] = 0;                            //@ back
    return false;                               //@ stuck
  }
};

vector<vector<int>> knightWalk(int rows, int cols, int row, int col) {
  Knight knight{rows, cols, vector<vector<int>>(rows, vector<int>(cols, 0))};
  if (knight.go(row, col, 1)) return knight.board;   //@ end
  return {};
}
`,
      },
    },
    {
      id: 'fewest-ways-on',
      name: 'Go first where the fewest ways lead on',
      time: 'O(n · 8ⁿ)', space: 'O(n)',
      cost: 'In theory the bound is the same. On 5 by 5, 6 by 6 and 8 by 8 fields, wherever there is a walk, it has to step back from just one first field on each board. Where there is none it can take very long: on 7 by 7 from row 0, column 1 more than 16 million fields.',
      idea: [
        'Until now the order of the jumps was fixed. But the fields are not equal. A corner has two neighbours, a field in the middle of a large board has eight. Corners and edges get cut off first, the middle can wait.',
        'So before each jump, count for every field that can be reached how many ways lead on from there. Go to the one with the fewest. If that fails, take the next one.',
        'The rule is only a guess, and it can be wrong. So the check for fields that are cut off stays, and so does the step back.',
      ],
      right: 'Only the order of the choices is changed. All of them are still tried if need be, so nothing is lost, and if there is no walk, the answer is still an empty list. A good order just finds a walk sooner, if there is one.',
      use: 'When one solution is enough. Do the hardest thing first, while there is still a choice: that also helps with timetables, number puzzles and packing.',
      views: { board: { type: 'grid', label: 'the walk so far', look: 'board' }, ways: { type: 'map', label: 'fields in reach: ways on from there' } },
      *steps({ rows, cols, row, col }) {
        const size = rows * cols, trail = [[row, col]]
        let entered = 1, backs = 0, told = 0, furthest = 0
        const draw = (at, say, tone, pairs = [], look = {}) => ({ at, say, vars: { step: trail.length, entered }, board: board(rows, cols, trail, tone), ways: { pairs: pairs.map(([q, n]) => [name(q), n]), tone: look } })
        const loud = () => { const more = trail.length > furthest; furthest = Math.max(furthest, trail.length); return told < 40 || more }
        function* go(lead, marks) {
          const last = trail.at(-1)
          if (trail.length === size) return true
          const lost = lostFields(rows, cols, trail), list = freeFrom(rows, cols, trail, last).map((q) => [q, freeFrom(rows, cols, [...trail, q], q).length]).sort((a, b) => a[1] - b[1])
          if (lost.length || !list.length) {
            if (loud()) { told++; yield draw([...marks, 'lost'], `${lead}${lost.length ? `${names(lost.slice(0, 3).map(name))} ${lost.length > 1 ? 'are' : 'is'} cut off` : 'No field is in reach'}. Turn round.`, { now: [last], bad: lost }) }
            return false
          }
          for (const [i, [q, n]] of list.entries()) {
            const before = trail.length, tie = list.filter((x) => x[1] === n).length
            if (loud()) {
              told++
              const why = list.length === 1 ? `Only ${name(q)} is in reach. Go there.` : i ? `So go to ${name(q)} now.` : `Ways on: ${names(list.map(([p, m]) => `${name(p)} has ${m}`))}. Go to ${name(q)}${tie > 1 ? ', the first of the lowest' : ''}.`
              yield draw([...marks, 'order', 'go'], `${lead}${i ? `Back to number ${before}. ` : ''}${why}`, { now: [last], pair: list.map((x) => x[0]) }, list, { good: [name(q)] })
            }
            trail.push(q); entered++
            if (yield* go('', [])) return true
            trail.length = before; backs++
          }
          return false
        }
        const ok = yield* go('', [])

        yield draw(ok ? ['done', 'end'] : 'end', ok ? `Number ${size}, the board is full. ${entered === size ? 'The knight has walked straight through and never stepped back' : `${some(entered, 'field')} entered, ${some(backs, 'step')} back`}.` : `Nothing is left to try. There is no walk from here, and ${some(entered, 'field')} ${entered === 1 ? 'was' : 'were'} enough to know it.`, { [ok ? 'good' : 'bad']: [...trail] })
        return ok ? board(rows, cols, trail).rows : []
      },
      code: {
        python: `
JUMPS = [(1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2)]

def knight_walk(rows, cols, row, col):
    board = [[0] * cols for _ in range(rows)]
    fields = [(r, c) for r in range(rows) for c in range(cols)]

    def free(r, c):
        around = [(r + down, c + right) for down, right in JUMPS]
        inside = [(y, x) for y, x in around if 0 <= y < rows and 0 <= x < cols]
        return [(y, x) for y, x in inside if board[y][x] == 0]

    def cut_off(r, c):
        single = 0
        for y, x in fields:
            if board[y][x] == 0:
                ways = len(free(y, x)) + (abs((y - r) * (x - c)) == 2)
                if ways == 0:
                    return True
                single += ways == 1
        return single > 1

    def go(r, c, step):
        board[r][c] = step
        if step == rows * cols:
            return True                         #@ done
        if not cut_off(r, c):                   #@ lost order
            reach = free(r, c)
            reach.sort(key=lambda field: len(free(*field)))   #@ order
            for y, x in reach:
                if go(y, x, step + 1):          #@ go
                    return True
        board[r][c] = 0
        return False

    return board if go(row, col, 1) else []     #@ end
`,
        js: `
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

function knightWalk(rows, cols, row, col) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));

  function free(r, c) {
    const around = JUMPS.map(([down, right]) => [r + down, c + right]);
    return around.filter(([y, x]) => board[y]?.[x] === 0);
  }

  function cutOff(r, c) {
    let single = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (board[y][x]) continue;
        const beside = Math.abs((y - r) * (x - c)) === 2;
        const ways = free(y, x).length + (beside ? 1 : 0);
        if (ways === 0) return true;
        if (ways === 1) single++;
      }
    }
    return single > 1;
  }

  function go(r, c, step) {
    board[r][c] = step;
    if (step === rows * cols) return true;      //@ done
    if (!cutOff(r, c)) {                        //@ lost order
      const reach = free(r, c).map(([y, x]) => ({ y, x, ways: free(y, x).length }));
      reach.sort((a, b) => a.ways - b.ways);    //@ order
      for (const { y, x } of reach) {
        if (go(y, x, step + 1)) return true;    //@ go
      }
    }
    board[r][c] = 0;
    return false;
  }

  return go(row, col, 1) ? board : [];          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[] DOWN = {1, 2, 2, 1, -1, -2, -2, -1};
  static final int[] RIGHT = {2, 1, -1, -2, -2, -1, 1, 2};
  static int rows, cols;
  static int[][] board;

  static int[][] knightWalk(int height, int width, int row, int col) {
    rows = height;
    cols = width;
    board = new int[rows][cols];
    return go(row, col, 1) ? board : new int[0][];   //@ end
  }

  static List<int[]> free(int r, int c) {
    List<int[]> fields = new ArrayList<>();
    for (int j = 0; j < 8; j++) {
      int y = r + DOWN[j], x = c + RIGHT[j];
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      if (board[y][x] == 0) fields.add(new int[]{y, x});
    }
    return fields;
  }

  static boolean cutOff(int r, int c) {
    int single = 0;
    for (int y = 0; y < rows; y++) {
      for (int x = 0; x < cols; x++) {
        if (board[y][x] > 0) continue;
        boolean beside = Math.abs((y - r) * (x - c)) == 2;
        int ways = free(y, x).size() + (beside ? 1 : 0);
        if (ways == 0) return true;
        if (ways == 1) single++;
      }
    }
    return single > 1;
  }

  static boolean go(int r, int c, int step) {
    board[r][c] = step;
    if (step == rows * cols) return true;       //@ done
    if (!cutOff(r, c)) {                             //@ lost order
      List<int[]> reach = free(r, c);
      reach.sort(Comparator.comparingInt(f -> free(f[0], f[1]).size()));   //@ order
      for (int[] next : reach) {
        if (go(next[0], next[1], step + 1)) return true;   //@ go
      }
    }
    board[r][c] = 0;
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

const int DOWN[] = {1, 2, 2, 1, -1, -2, -2, -1}, RIGHT[] = {2, 1, -1, -2, -2, -1, 1, 2};

struct Field { int r, c; };

struct Knight {
  int rows, cols;
  vector<vector<int>> board;

  vector<Field> free(Field f) {
    vector<Field> fields;
    for (int j = 0; j < 8; j++) {
      int y = f.r + DOWN[j], x = f.c + RIGHT[j];
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      if (board[y][x] == 0) fields.push_back({y, x});
    }
    return fields;
  }

  bool cutOff(Field f) {
    int single = 0;
    for (int y = 0; y < rows; y++) {
      for (int x = 0; x < cols; x++) {
        if (board[y][x]) continue;
        bool beside = abs((y - f.r) * (x - f.c)) == 2;
        int ways = free({y, x}).size() + (beside ? 1 : 0);
        if (ways == 0) return true;
        if (ways == 1) single++;
      }
    }
    return single > 1;
  }

  bool go(Field f, int step) {
    board[f.r][f.c] = step;
    if (step == rows * cols) return true;       //@ done
    if (!cutOff(f)) {                           //@ lost
      vector<Field> reach = free(f);
      stable_sort(reach.begin(), reach.end(), [&](Field a, Field b) {
        return free(a).size() < free(b).size();   //@ order
      });
      for (Field next : reach) {
        if (go(next, step + 1)) return true;    //@ go
      }
    }
    board[f.r][f.c] = 0;
    return false;
  }
};

vector<vector<int>> knightWalk(int rows, int cols, int row, int col) {
  Knight knight{rows, cols, vector<vector<int>>(rows, vector<int>(cols, 0))};
  if (knight.go({row, col}, 1)) return knight.board;   //@ end
  return {};
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the numbers standing when it steps back',
      js: `
function knightWalk(rows, cols, row, col) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));
  const go = (r, c, step) => {
    board[r][c] = step;
    if (step === rows * cols) return true;
    for (const [a, b] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
      if (board[r + a]?.[c + b] === 0 && go(r + a, c + b, step + 1)) return true;
    }
    return false;
  };
  return go(row, col, 1) ? board : [];
}
`,
    },
    {
      name: 'Returns the half finished board when there is no walk',
      js: `
function knightWalk(rows, cols, row, col) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));
  const go = (r, c, step) => {
    board[r][c] = step;
    if (step === rows * cols) return true;
    for (const [a, b] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
      if (board[r + a]?.[c + b] === 0 && go(r + a, c + b, step + 1)) return true;
    }
    if (step > 1) board[r][c] = 0;
    return false;
  };
  go(row, col, 1);
  return board;
}
`,
    },
    {
      name: 'Always begins in the upper left corner',
      js: `
function knightWalk(rows, cols) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));
  const go = (r, c, step) => {
    board[r][c] = step;
    if (step === rows * cols) return true;
    for (const [a, b] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
      if (board[r + a]?.[c + b] === 0 && go(r + a, c + b, step + 1)) return true;
    }
    board[r][c] = 0;
    return false;
  };
  return go(0, 0, 1) ? board : [];
}
`,
    },
    {
      name: 'Takes any three fields for a jump, also in a straight line',
      js: `
function knightWalk(rows, cols, row, col) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));
  const jumps = [[0, 3], [3, 0], [0, -3], [-3, 0], [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const free = (r, c) => jumps.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => board[y]?.[x] === 0);
  let calls = 0;
  const go = (r, c, step) => {
    board[r][c] = step;
    if (step === rows * cols) return true;
    if (++calls > 5000) return false;
    const next = free(r, c).map((q) => [free(...q).length, q]).sort((a, b) => a[0] - b[0]);
    for (const [, [y, x]] of next) if (go(y, x, step + 1)) return true;
    board[r][c] = 0;
    return false;
  };
  return go(row, col, 1) ? board : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to wipe the number out', text: 'If the numbers of a failed attempt stay on the board, the next attempt finds those fields taken. After a few dead ends nothing is free any more.', wrong: 'Leaves the numbers standing when it steps back', shows: { rows: 3, cols: 4, row: 0, col: 3 } },
    { title: 'Handing back a broken walk', text: 'When the search comes back to the beginning without success, there is no walk. The task asks for an empty list then, not for the board as it was left.', wrong: 'Returns the half finished board when there is no walk', shows: { rows: 3, cols: 3, row: 0, col: 0 } },
    { title: 'Beginning somewhere else', text: 'It is tempting to begin in a corner, where walks are easier to find. But the first field is given, and from some fields there is no walk at all.', wrong: 'Always begins in the upper left corner', shows: { rows: 3, cols: 4, row: 0, col: 1 } },
  ],
  questions: [
    { q: 'Why does the rule with the fewest ways work so well?', a: 'Fields with few ways are the ones that get lost. Visiting them early removes the danger while it is small. Fields with many ways remain, and with them there is nearly always a way on.' },
    { q: 'Can one see beforehand that there is no walk?', a: 'Sometimes. A knight changes the colour of its field with every jump. On a board with an odd number of fields one colour has one field more, so the walk has to begin on that colour. On 5 by 5 that rules out 12 of the 25 fields.' },
    { q: 'What if the knight has to return to its first field?', a: 'Then it is a closed walk. The search is the same, only at the end it also checks that the first field is one jump away. With an odd number of fields that is never possible, because of the colours.' },
    { q: 'Is there a method without any search?', a: 'Yes. For large boards one puts together finished walks on small boards such as 5 by 5 and 5 by 6, whose ends fit to each other. That takes time in proportion to the number of fields.' },
  ],
  related: ['all-ways-through-a-maze', 'place-n-queens', 'walk-over-every-link-once', 'trace-a-word-in-a-grid'],
}
