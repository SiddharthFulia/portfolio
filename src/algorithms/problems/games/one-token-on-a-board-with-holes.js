const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spot = ([r, c]) => `row ${r}, column ${c}`
const gapsIn = (r, rows, columns, share) => upTo(rows).map(() => upTo(columns).map(() => (r.int(1, 100) <= share ? '#' : '.')).join(''))
const nextOf = (garden, r, c) => [[r, c + 1], [r + 1, c], [r + 1, c + 1]].filter(([a, b]) => garden[a]?.[b] === '.')
const TABLE = { type: 'grid', look: 'table', label: 'L is lost, w is won, # is a gap' }
const slabs = (k) => (k === 1 ? '1 slab' : `${k} slabs`)
// The garden with the marks so far
const draw = (garden, marks, tone = {}) => ({ rows: garden.map((row, r) => [...row].map((x, c) => (x === '#' ? '#' : marks[r]?.[c] ?? ''))), top: upTo(garden[0].length).map(String), left: upTo(garden.length).map(String), tone: { gone: garden.flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : []))), ...tone } })
// Why a slab is won or lost, for one who knows the marks behind it
function reason(garden, marks, r, c) {
  const next = nextOf(garden, r, c), good = next.find(([a, b]) => marks[a][b] === 'L')
  const way = good && (good[0] === r ? 'to the right' : good[1] === c ? 'down' : 'slantwise')
  return { next, good, say: good ? `a step ${way} leads to a lost slab, so it is won` : next.length ? `${next.length === 1 ? 'the only step leads to a won slab' : `${next.length === 2 ? 'both' : 'all three'} steps lead to won slabs`}, so it is lost` : 'no step is possible, so it is lost' }
}

export default {
  rank: 23019,
  title: 'One token on a board with holes',
  also: ['game on a grid with obstacles', 'winning and losing positions on a grid', 'move right down or diagonal game', 'count winning starting cells'],
  level: 'medium',
  sections: ['matrices', 'dp-grids'],
  parts: { games: 'positions' },
  tags: ['game theory', 'dynamic programming', 'matrix'],
  topics: [],
  about: 'Two players move one token to the right, down or slantwise, and gaps may not be entered. Count the starts from which the first one wins.',

  task: [
    'A garden is paved with square slabs in rows and columns, but some are missing. In `garden` each row is a text: a dot is a slab, and # is a gap. A toy snail is set on one of the slabs. Two children take turns and move it one slab to the right, one slab down, or one slab slantwise, which means right and down at the same time.',
    'The snail must always land on a slab, never in a gap and never outside the garden. Whoever has to move and cannot do so loses.',
    'A starting slab is won if the child who makes the first move can win from there, however well the other one plays. Return how many slabs of the garden are won.',
  ],
  call: {
    name: 'wonStarts',
    takes: { garden: { type: 'string[]', label: 'Rows of the garden', letters: '.#', lettersSay: 'only the dot and the sign #', least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
    valid({ garden }) {
      if (garden.some((row) => row.length !== garden[0].length)) return 'All rows need the same length.'
      if (garden[0].length < 1 || garden[0].length > 1000) return 'A row has 1 to 1,000 places.'
    },
  },
  examples: [
    { in: { garden: ['..#.', '....', '.#..'] }, out: 6, why: 'Of the 10 slabs 4 are lost: row 0, column 3, row 1, column 1, row 2, column 0 and row 2, column 3, all counted from 0. From every other slab one step leads to one of these.' },
    { in: { garden: ['..#...'] }, out: 2, why: 'In a single row the snail can only go to the right. Left of the gap it stops as if the garden ended there.' },
    { in: { garden: ['.'] }, out: 0, why: 'The child who begins cannot move and has lost.' },
  ],
  limits: [
    { is: '1 to 1,000 rows, and 1 to 1,000 places in each row', met: ({ garden }) => garden.length === 1000 || garden[0].length === 1000 || (garden.length === 1 && garden[0].length === 1), so: 'That is up to 1,000,000 slabs. Each one may cost a few steps, but no search of its own.' },
    { is: 'The snail never goes left or up', so: 'So no game goes round in a circle, and the far corner at the bottom right is a good place to begin.' },
  ],
  hints: [
    'From which slabs can nobody move at all? These are lost. What does that say about the slabs from which one step leads there?',
    'A slab is won if at least one step leads to a lost slab. To decide that, you need the marks of its three neighbours to the right and below.',
    'In which order do you have to go through the garden so that these three neighbours always have their mark already?',
  ],
  asks: {
    views: { garden: TABLE },
    *steps({ garden }) {
      const show = (say, tone, marks = []) => ({ say, garden: draw(garden, marks, tone) })
      yield show('A garden with 3 rows and 4 columns. Two slabs are missing.')
      yield show('From the slab in row 1, column 1 the snail can go to the right or slantwise. Below it there is a gap.', { now: [[1, 1]], pair: [[1, 2], [2, 2]] })
      yield show('At the bottom right no step is possible. Whoever has to move there has lost.', { bad: [[2, 3]] }, [[], [], [undefined, undefined, undefined, 'L']])
      yield show('The slab at the bottom left is lost as well: to its right is a gap, and below it the garden ends.', { bad: [[2, 0], [2, 3]] }, [[], [], ['L', undefined, undefined, 'L']])
      yield show('From row 1, column 3 one step down leaves the other child on a lost slab. So this start is won.', { good: [[1, 3]], bad: [[2, 3]] }, [[], [undefined, undefined, undefined, 'w'], ['L', undefined, undefined, 'L']])
      yield show('In this way 6 slabs are won. The gaps are neither won nor lost. Return 6.', { good: [[0, 0], [0, 1], [1, 0], [1, 2], [1, 3], [2, 2]] }, [['w', 'w', undefined, 'L'], ['w', 'L', 'w', 'w'], ['L', undefined, 'w', 'L']])
    },
  },
  hidden: [
    { name: 'Nothing but gaps', in: { garden: ['##', '##'] }, breaks: 'Counting places instead of slabs. Where there is no slab, no game can begin.', catches: ['Counts the gaps as won'] },
    { name: 'A gap at every step', in: { garden: ['.#.', '##.', '.#.'] }, breaks: 'Taking a gap for a lost slab. The snail may not go there, so it helps nobody.', catches: ['Takes a gap for a lost slab'] },
    { name: 'Only slantwise', in: { garden: ['.#.', '#.#', '.#.'] }, breaks: 'Overlooking the third step. Here it is the only one that is ever possible.', catches: ['Forgets the slantwise step'] },
    { name: 'The edge is no slab', in: { garden: ['...', '...'] }, breaks: 'Reading beyond the last row or column and taking what is found there for a lost slab.', catches: ['Steps over the edge'] },
    { name: 'One gap at the edge', in: { garden: ['....', '...#', '....', '....'] }, breaks: 'Counting with the pattern of a garden without gaps. That gives 12, but this gap makes two more slabs lost.', catches: ['Uses the pattern without gaps'] },
    { name: 'Different corners', in: { garden: ['#..#', '....', '....'] }, breaks: 'Filling in the marks from the top left. There the neighbours that count have no marks yet.', catches: ['Begins at the near corner'] },
    { name: 'One good step is enough', in: { garden: ['....', '.#..'] }, breaks: 'Asking that all steps lead to lost slabs. The child who moves may choose.', catches: ['Wants every step to be good'] },
    { name: 'One long row', size: 1000, make: (r, n) => ({ garden: ['.'.repeat(n)] }), want: ({ garden: [row] }) => row.length >> 1, breaks: 'Calling a function again for each next slab. In Python 1,000 open calls are too many.', catches: ['play-every-game: python'] },
    { name: 'Largest garden without gaps', size: 1000, make: 'worst', want: ({ garden }) => garden.length * garden[0].length - Math.ceil(garden.length / 2) * Math.ceil(garden[0].length / 2), breaks: 'Playing every game from every slab. With three steps to choose from, their number grows without bounds.', catches: ['play-every-game', 'Forgets the slantwise step'] },
    { name: 'Largest garden, a few gaps', size: 1000, make: (r, n) => ({ garden: gapsIn(r, n, n, 8) }), breaks: 'Asking about the same slab again and again. Thousands of ways lead to it, and its mark is always the same.', catches: ['play-every-game', 'Uses the pattern without gaps'] },
    { name: 'Wide and low', size: 1000, make: (r, n) => ({ garden: gapsIn(r, Math.max(2, n >> 3), n, 15) }), breaks: 'Mixing up rows and columns, which cannot be seen in a square garden.', catches: ['play-every-game', 'Begins at the near corner'] },
  ],
  random: (r, n) => ({ garden: n ? gapsIn(r, n, n, 20) : gapsIn(r, r.int(1, 4), r.int(1, 5), r.pick([0, 20, 35])) }),
  worst: (n) => ({ garden: upTo(n).map(() => '.'.repeat(n)) }),

  approaches: [
    {
      id: 'play-every-game',
      name: 'Play every game from every slab',
      time: 'O(3ʳ⁺ᶜ)', space: 'O(r + c)', growth: false,
      cost: 'With r rows and c columns a game has up to r + c steps and three choices at each. Even a garden of 20 by 20 without gaps is hopeless.',
      idea: [
        'Write a function that says whether a slab is won. It tries the steps to the right, down and slantwise.',
        'For each step that ends on a slab it calls itself for that slab. If the answer there is “lost”, the step was a good one and the slab is won. If no step is good, it is lost.',
        'Call the function for every slab and count how often it says “won”.',
      ],
      right: 'The function does what the word won says: there is a step after which the other child loses, however it goes on. It comes to an end, because every step leads closer to the bottom right corner, and nobody can move there.',
      use: 'To understand the game, and as a check for the quicker ways on small gardens.',
      views: { garden: TABLE },
      *steps({ garden }) {
        const marks = garden.map(() => []), all = garden.flatMap((row, r) => [...row].flatMap((x, c) => (x === '.' ? [[r, c]] : [])))
        let won = 0, calls = 0
        const wins = (r, c) => { calls++; for (const [a, b] of nextOf(garden, r, c)) if (!wins(a, b)) return [a, b]; return null }
        yield { at: 'begin', say: `${slabs(all.length)} can be the start. For each of them play all games until the question is settled.`, vars: { won }, garden: draw(garden, marks) }
        for (const [r, c] of all) {
          calls = 0
          const good = wins(r, c)
          marks[r][c] = good ? 'w' : 'L'
          if (good) won++
          yield { at: good ? ['start', 'count'] : 'start', vars: { won }, say: `Start at ${spot([r, c])}: ${good ? `won, with a step to ${spot(good)}` : nextOf(garden, r, c).length ? 'lost, as no step leads to a lost slab' : 'lost, as no step is possible'}. ${calls === 1 ? '1 call' : `${calls} calls`} of the function.`, garden: draw(garden, marks, { now: [[r, c]], pair: good ? [good] : nextOf(garden, r, c) }) }
        }
        yield { at: 'end', say: `Every slab was a start once. Return ${won}.`, vars: { won }, garden: draw(garden, marks, { good: all.filter(([r, c]) => marks[r][c] === 'w') }) }
        return won
      },
      code: {
        python: `
def won_starts(garden):
    rows, columns = len(garden), len(garden[0])

    def wins(r, c):
        for a, b in ((r, c + 1), (r + 1, c), (r + 1, c + 1)):
            if a < rows and b < columns and garden[a][b] == ".":
                if not wins(a, b):
                    return True
        return False

    won = 0                                          #@ begin
    for r in range(rows):
        for c in range(columns):
            if garden[r][c] == "." and wins(r, c):   #@ start
                won += 1                             #@ count
    return won                                       #@ end
`,
        js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  function wins(r, c) {
    for (const [a, b] of [[r, c + 1], [r + 1, c], [r + 1, c + 1]]) {
      if (a < rows && b < columns && garden[a][b] === '.' && !wins(a, b)) return true;
    }
    return false;
  }
  let won = 0;                                       //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      if (garden[r][c] === '.' && wins(r, c)) {      //@ start
        won++;                                       //@ count
      }
    }
  }
  return won;                                        //@ end
}
`,
        java: `
class Solution {
  static final int[][] STEPS = {{0, 1}, {1, 0}, {1, 1}};

  static boolean wins(String[] garden, int r, int c) {
    for (int[] step : STEPS) {
      int a = r + step[0], b = c + step[1];
      if (a < garden.length && b < garden[0].length() && garden[a].charAt(b) == '.'
          && !wins(garden, a, b)) return true;
    }
    return false;
  }

  static int wonStarts(String[] garden) {
    int won = 0;                                     //@ begin
    for (int r = 0; r < garden.length; r++) {
      for (int c = 0; c < garden[0].length(); c++) {
        if (garden[r].charAt(c) == '.' && wins(garden, r, c)) {   //@ start
          won++;                                     //@ count
        }
      }
    }
    return won;                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool wins(const vector<string>& garden, int r, int c) {
  const int steps[3][2] = {{0, 1}, {1, 0}, {1, 1}};
  for (auto& step : steps) {
    int a = r + step[0], b = c + step[1];
    if (a < (int)garden.size() && b < (int)garden[0].size()
        && garden[a][b] == '.' && !wins(garden, a, b)) return true;
  }
  return false;
}

int wonStarts(const vector<string>& garden) {
  int won = 0;                                       //@ begin
  for (int r = 0; r < (int)garden.size(); r++) {
    for (int c = 0; c < (int)garden[0].size(); c++) {
      if (garden[r][c] == '.' && wins(garden, r, c)) {   //@ start
        won++;                                       //@ count
      }
    }
  }
  return won;                                        //@ end
}
`,
      },
    },
    {
      id: 'table-from-the-far-corner',
      name: 'Fill a table from the far corner',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'Every slab is decided once, with a look at three neighbours. For 1,000 by 1,000 slabs that is 3 million looks, and the table has a million entries.',
      idea: [
        'The answer for a slab never changes, so write it down. Go from the last row to the first, and in each row from right to left. Then the three neighbours that count are decided already.',
        'It is enough to remember which slabs are lost. A slab is won if at least one of the three neighbours is lost. If not, it is lost itself.',
        'Gaps are never marked as lost, and neither is a border of one extra row and column. So nobody seems to win by a step into nothing, and no special cases are needed at the edge.',
      ],
      right: 'The slabs are decided in an order in which each one comes after all slabs a step can lead to. If one of these is lost, the child who moves goes there and wins. If none is lost, every step hands the other child a won slab, or there is no step at all. So each mark is right if the marks before it are, and the first one, where no step is possible, is right.',
      use: 'When you also want to know where to step: the table shows the lost slab to go to.',
      views: { garden: TABLE },
      *steps({ garden }) {
        const marks = garden.map(() => []), rows = garden.length, columns = garden[0].length
        let won = 0
        yield { at: 'begin', say: 'Begin at the bottom right, and go to the left and upwards. No slab is decided yet.', vars: { won }, garden: draw(garden, marks) }
        for (let r = rows - 1; r >= 0; r--) for (let c = columns - 1; c >= 0; c--) {
          if (garden[r][c] === '#') continue
          const { next, good, say } = reason(garden, marks, r, c)
          marks[r][c] = good ? 'w' : 'L'
          if (good) won++
          yield { at: good ? ['look', 'won'] : ['look', 'lost'], vars: { r, c, won }, say: `${spot([r, c]).replace('r', 'R')}: ${say}.`, garden: draw(garden, marks, { now: [[r, c]], pair: good ? [good] : next }) }
        }
        yield { at: 'end', say: `All slabs are decided. ${won} of them ${won === 1 ? 'is' : 'are'} won, so return ${won}.`, vars: { won }, garden: draw(garden, marks, { good: marks.flatMap((row, r) => upTo(columns).filter((c) => row[c] === 'w').map((c) => [r, c])) }) }
        return won
      },
      code: {
        python: `
def won_starts(garden):
    rows, columns = len(garden), len(garden[0])
    lost = [[False] * (columns + 1) for _ in range(rows + 1)]   #@ begin
    won = 0                                          #@ begin
    for r in range(rows - 1, -1, -1):
        for c in range(columns - 1, -1, -1):
            if garden[r][c] == "#":
                continue
            if lost[r][c + 1] or lost[r + 1][c] or lost[r + 1][c + 1]:   #@ look
                won += 1                             #@ won
            else:
                lost[r][c] = True                    #@ lost
    return won                                       #@ end
`,
        js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = Array.from({ length: rows + 1 }, () => Array(columns + 1).fill(false));   //@ begin
  let won = 0;                                       //@ begin
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#') continue;
      if (lost[r][c + 1] || lost[r + 1][c] || lost[r + 1][c + 1]) {   //@ look
        won++;                                       //@ won
      } else {
        lost[r][c] = true;                           //@ lost
      }
    }
  }
  return won;                                        //@ end
}
`,
        java: `
class Solution {
  static int wonStarts(String[] garden) {
    int rows = garden.length, columns = garden[0].length();
    boolean[][] lost = new boolean[rows + 1][columns + 1];   //@ begin
    int won = 0;                                     //@ begin
    for (int r = rows - 1; r >= 0; r--) {
      for (int c = columns - 1; c >= 0; c--) {
        if (garden[r].charAt(c) == '#') continue;
        if (lost[r][c + 1] || lost[r + 1][c] || lost[r + 1][c + 1]) {   //@ look
          won++;                                     //@ won
        } else {
          lost[r][c] = true;                         //@ lost
        }
      }
    }
    return won;                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int wonStarts(const vector<string>& garden) {
  int rows = garden.size(), columns = garden[0].size();
  vector<vector<bool>> lost(rows + 1, vector<bool>(columns + 1, false));   //@ begin
  int won = 0;                                       //@ begin
  for (int r = rows - 1; r >= 0; r--) {
    for (int c = columns - 1; c >= 0; c--) {
      if (garden[r][c] == '#') continue;
      if (lost[r][c + 1] || lost[r + 1][c] || lost[r + 1][c + 1]) {   //@ look
        won++;                                       //@ won
      } else {
        lost[r][c] = true;                           //@ lost
      }
    }
  }
  return won;                                        //@ end
}
`,
      },
    },
    {
      id: 'only-the-row-below',
      name: 'Keep only the row below',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'The same looks as with the whole table, but never more than two rows are remembered: 2,000 marks instead of a million.',
      idea: [
        'A step leads to the same row or to the next one below. So while you work on one row, all rows further down are no longer needed.',
        'Keep two lists: `below` for the lost slabs of the row under the current one, and `here` for the current row, which is filled from right to left. At the end of a row `here` becomes the new `below`.',
      ],
      right: 'The marks are found in the same order and by the same rule as in the table. The only difference is that rows are forgotten which no later step can reach. Below the last row there is nothing, and a list without a single lost slab says just that.',
      use: 'When only the number is asked for, or when the garden is read row by row from the end and does not fit into memory.',
      views: { garden: TABLE, here: { type: 'row', label: 'lost slabs in the current row' }, below: { type: 'row', label: 'lost slabs in the row below' } },
      *steps({ garden }) {
        const marks = garden.map(() => []), rows = garden.length, columns = garden[0].length, cells = (r) => upTo(columns).map((c) => (marks[r]?.[c] === 'L' ? 'L' : ''))
        let won = 0
        const show = (at, say, r, tone, vars = { won }) => ({ at, say, vars, garden: draw(garden, marks.map((row, i) => (i === r || i === r + 1 ? row : [])), tone), here: { cells: r < rows ? cells(r) : Array(columns).fill('') }, below: { cells: cells(r + 1) } })
        yield show('begin', 'Below the last row there is nothing, so no slab there is lost. Begin with the last row.', rows)
        for (let r = rows - 1; r >= 0; r--) {
          let more = 0
          for (let c = columns - 1; c >= 0; c--) if (garden[r][c] === '.') { const { good } = reason(garden, marks, r, c); marks[r][c] = good ? 'w' : 'L'; if (good) more++ }
          const lost = cells(r).filter(Boolean).length
          won += more
          yield show(['look', ...(more ? ['won'] : []), ...(lost ? ['lost'] : []), 'next'], `Row ${r}, from right to left: ${more} won and ${lost} lost. So far ${won} won. ${r ? 'This row is now the row below.' : 'This was the last row.'}`, r, { good: upTo(columns).filter((c) => marks[r][c] === 'w').map((c) => [r, c]), bad: upTo(columns).filter((c) => marks[r][c] === 'L').map((c) => [r, c]) })
        }
        yield { at: 'end', say: `The top row is done. Return ${won}.`, vars: { won }, garden: draw(garden, []), here: { cells: Array(columns).fill('') }, below: { cells: cells(0) } }
        return won
      },
      code: {
        python: `
def won_starts(garden):
    columns = len(garden[0])
    below = [False] * (columns + 1)                  #@ begin
    won = 0                                          #@ begin
    for row in reversed(garden):
        here = [False] * (columns + 1)
        for c in range(columns - 1, -1, -1):
            if row[c] == "#":
                continue
            if here[c + 1] or below[c] or below[c + 1]:   #@ look
                won += 1                             #@ won
            else:
                here[c] = True                       #@ lost
        below = here                                 #@ next
    return won                                       #@ end
`,
        js: `
function wonStarts(garden) {
  const columns = garden[0].length;
  let below = Array(columns + 1).fill(false);        //@ begin
  let won = 0;                                       //@ begin
  for (let r = garden.length - 1; r >= 0; r--) {
    const here = Array(columns + 1).fill(false);
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#') continue;
      if (here[c + 1] || below[c] || below[c + 1]) { //@ look
        won++;                                       //@ won
      } else {
        here[c] = true;                              //@ lost
      }
    }
    below = here;                                    //@ next
  }
  return won;                                        //@ end
}
`,
        java: `
class Solution {
  static int wonStarts(String[] garden) {
    int columns = garden[0].length();
    boolean[] below = new boolean[columns + 1];      //@ begin
    int won = 0;                                     //@ begin
    for (int r = garden.length - 1; r >= 0; r--) {
      boolean[] here = new boolean[columns + 1];
      for (int c = columns - 1; c >= 0; c--) {
        if (garden[r].charAt(c) == '#') continue;
        if (here[c + 1] || below[c] || below[c + 1]) {   //@ look
          won++;                                     //@ won
        } else {
          here[c] = true;                            //@ lost
        }
      }
      below = here;                                  //@ next
    }
    return won;                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int wonStarts(const vector<string>& garden) {
  int columns = garden[0].size();
  vector<bool> below(columns + 1, false);            //@ begin
  int won = 0;                                       //@ begin
  for (int r = (int)garden.size() - 1; r >= 0; r--) {
    vector<bool> here(columns + 1, false);
    for (int c = columns - 1; c >= 0; c--) {
      if (garden[r][c] == '#') continue;
      if (here[c + 1] || below[c] || below[c + 1]) { //@ look
        won++;                                       //@ won
      } else {
        here[c] = true;                              //@ lost
      }
    }
    below = here;                                    //@ next
  }
  return won;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Uses the pattern without gaps',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  let won = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      if (garden[r][c] === '.' && ((rows - r) % 2 === 0 || (columns - c) % 2 === 0)) won++;
    }
  }
  return won;
}
`,
    },
    {
      name: 'Takes a gap for a lost slab',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = Array.from({ length: rows + 1 }, () => Array(columns + 1).fill(false));
  let won = 0;
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#') { lost[r][c] = true; continue; }
      if (lost[r][c + 1] || lost[r + 1][c] || lost[r + 1][c + 1]) won++;
      else lost[r][c] = true;
    }
  }
  return won;
}
`,
    },
    {
      name: 'Begins at the near corner',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = Array.from({ length: rows + 1 }, () => Array(columns + 1).fill(false));
  let won = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= columns; c++) {
      if (garden[r - 1][c - 1] === '#') continue;
      if (lost[r][c - 1] || lost[r - 1][c] || lost[r - 1][c - 1]) won++;
      else lost[r][c] = true;
    }
  }
  return won;
}
`,
    },
    {
      name: 'Forgets the slantwise step',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = Array.from({ length: rows + 1 }, () => Array(columns + 1).fill(false));
  let won = 0;
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#') continue;
      if (lost[r][c + 1] || lost[r + 1][c]) won++;
      else lost[r][c] = true;
    }
  }
  return won;
}
`,
    },
    {
      name: 'Steps over the edge',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = Array.from({ length: rows + 1 }, () => Array(columns + 1).fill(true));
  let won = 0;
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#') continue;
      if (lost[r][c + 1] || lost[r + 1][c] || lost[r + 1][c + 1]) won++;
      else lost[r][c] = true;
    }
  }
  return won;
}
`,
    },
    {
      name: 'Wants every step to be good',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = garden.map(() => []);
  let won = 0;
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#') continue;
      const next = [[r, c + 1], [r + 1, c], [r + 1, c + 1]].filter(([a, b]) => a < rows && garden[a][b] === '.');
      lost[r][c] = !next.length || next.some(([a, b]) => !lost[a][b]);
      if (!lost[r][c]) won++;
    }
  }
  return won;
}
`,
    },
    {
      name: 'Counts the gaps as won',
      js: `
function wonStarts(garden) {
  const rows = garden.length, columns = garden[0].length;
  const lost = Array.from({ length: rows + 1 }, () => Array(columns + 1).fill(false));
  let won = 0;
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = columns - 1; c >= 0; c--) {
      if (garden[r][c] === '#' || lost[r][c + 1] || lost[r + 1][c] || lost[r + 1][c + 1]) won++;
      else lost[r][c] = true;
    }
  }
  return won;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the pattern of an empty garden', text: 'Without gaps a slab is lost exactly if it is an even number of rows and an even number of columns away from the far corner. A single gap is enough to shift this for the slabs before it.', wrong: 'Uses the pattern without gaps', shows: { garden: ['..#.', '....', '.#..'] } },
    { title: 'Treating a gap like a lost slab', text: 'Both have no mark “won”, and that makes them easy to mix up. But nobody may step into a gap. Ask for slabs that are marked as lost, not for places that are not won.', wrong: 'Takes a gap for a lost slab', shows: { garden: ['.#.', '##.', '.#.'] } },
    { title: 'Going in the usual order', text: 'From the top left to the bottom right, the neighbours to the right and below are not decided yet. Turn both loops round, then every slab finds what it needs.', wrong: 'Begins at the near corner', shows: { garden: ['#..#', '....', '....'] } },
    { title: 'Adding up wins like ways', text: 'In many tables the neighbours are added. Here only one thing counts: is any of them lost? How many steps lead to a win does not matter.' },
  ],
  questions: [
    { q: 'How many slabs are won in a garden without gaps?', a: 'About three quarters. Lost are only the slabs that are an even number of rows and of columns away from the far corner, and in each square of four slabs that is one. With 1,000 by 1,000 slabs 750,000 are won.' },
    { q: 'How does the first child play from a won slab?', a: 'It steps to a lost slab, and there always is one. Whatever the other child does then leads to a won slab again. So it goes on until the other child stands where no step is possible.' },
    { q: 'What if two snails are in the garden?', a: 'In each turn a child then moves one of them. Won and lost are no longer enough. Give every slab the smallest number that none of its next slabs has, and combine the numbers of both snails with XOR. If 0 comes out, the start is lost.' },
    { q: 'What if the snail could also go back?', a: 'Then there is no order in which every slab comes after its neighbours, and a game might never end. Begin at the slabs without a step, and spread the marks from there. What stays without a mark is a draw.' },
    { q: 'Would a function that remembers its answers do as well?', a: 'Yes, it decides every slab once too. But it can be as many calls deep as there are rows and columns together, up to 1,999 here. Python stops at about 1,000 unless it is told to allow more.' },
  ],
  related: ['token-on-a-network-of-arrows', 'won-or-lost-for-any-allowed-moves', 'smallest-number-that-cannot-be-reached', 'game-that-may-go-on-forever', 'cheapest-way-through-a-grid'],
}
