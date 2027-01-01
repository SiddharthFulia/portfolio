const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const allOf = (grid) => grid.flatMap((row, r) => row.map((_, c) => [r, c]))
const down = (grid, [r, c]) => range(Math.min(grid.length - r, grid[0].length - c)).map((i) => [r + i, c + i])
const arrowsOf = (way) => way.slice(1).map((p, i) => [way[i], p])
const tiles = (n) => (n === 1 ? '1 tile' : `${n} tiles`)
// the first tile, row by row, that differs from its upper left neighbour
const fault = (grid) => allOf(grid).find(([r, c]) => r && c && grid[r - 1][c - 1] !== grid[r][c])

export default {
  rank: 573,
  title: 'Same value along every diagonal',
  known: ['Toeplitz matrix'],
  also: ['toeplitz check', 'constant diagonals', 'is every diagonal of one value'],
  level: 'easy',
  tags: ['matrix', 'hash map'],
  topics: ['arrays'],
  about: 'A tiler wants slanted stripes. Has every diagonal of the finished floor one single colour?',

  task: [
    'A tiler has laid a floor in rows, and `floor[r][c]` is the number of the colour in row `r` and column `c`. The pattern should show slanted stripes: whoever goes from a tile one down and one to the right must stand on the same colour again, all the way to the edge.',
    'Return `true` if this holds for every tile of the floor, and `false` if a single stripe is broken. Neighbouring stripes may have the same colour. The floor need not be square.',
  ],
  call: {
    name: 'stripesHold',
    takes: { floor: { type: 'int[][]', label: 'Floor, row by row', min: 0, max: 99, least: 1, upTo: 200, most: 5 } },
    gives: 'bool',
    valid({ floor }) {
      if (!floor[0].length || floor.some((row) => row.length !== floor[0].length)) return 'Floor: all rows need the same number of tiles, at least one.'
      if (floor[0].length > 200) return 'Floor: at most 200 tiles in a row.'
    },
  },
  examples: [
    { in: { floor: [[3, 1, 4, 2], [5, 3, 1, 4], [2, 5, 3, 1]] }, out: true, why: 'The stripes from the lower left to the upper right are 2, then 5 5, then 3 3 3, then 1 1 1, then 4 4, then 2. None of them changes its colour.' },
    { in: { floor: [[3, 1, 4], [5, 3, 1], [2, 6, 3]] }, out: false, why: 'The stripe that begins with the 5 in row 1 goes on with a 6.' },
    { in: { floor: [[8, 1, 7, 2]] }, out: true, why: 'With one row no tile has another one below it, so no stripe can be broken.' },
  ],
  limits: [
    { is: '1 to 200 rows and 1 to 200 columns', so: 'That is up to 40,000 tiles. Going down the whole diagonal from every tile takes 2.7 million looks at that size, and most of them are repeats.' },
    { is: 'Each colour between 0 and 99', so: 'Two stripes can have the same colour. So the colour alone does not tell to which stripe a tile belongs.' },
  ],
  hints: [
    'Which tile must have the same colour as the one in row 2 and column 3? There are several, but one of them is enough.',
    'If each tile is equal to its neighbour at the upper left, what follows for the whole stripe?',
    'Some tiles have no neighbour at the upper left. Which are they, and do they have to be checked?',
  ],
  asks: {
    views: { floor: { type: 'grid', label: 'floor' } },
    *steps({ floor }) {
      const draw = (say, tone = {}, arrows = [], rows = floor) => ({ say, floor: { ...named(rows), tone, arrows } }), main = down(floor, [0, 0]), next = down(floor, [0, 1]), low = down(floor, [1, 0])
      yield draw('A floor with 3 rows and 4 columns. The numbers stand for the colours.')
      yield draw('One stripe begins at the upper left and goes one down and one to the right each time: 3, 3, 3.', { now: main }, arrowsOf(main))
      yield draw('Stripes begin in the first row and in the first column. This one is 1, 1, 1 and that one 5, 5.', { now: next, pair: low }, [...arrowsOf(next), ...arrowsOf(low)])
      yield draw('Corners at the edge are stripes of a single tile. They can never be broken.', { pair: [[0, 3], [2, 0]] })
      yield draw('Every stripe has one colour, so the answer is true.', { good: allOf(floor) }, [[0, 0], [0, 1], [0, 2], [1, 0]].flatMap((p) => arrowsOf(down(floor, p))))
      yield draw('With a 6 in this place the stripe of the 5 would be broken, and the answer would be false.', { bad: [[2, 1]], pair: [[1, 0]] }, [[[1, 0], [2, 1]]], floor.map((row, r) => row.map((x, c) => (r === 2 && c === 1 ? 6 : x))))
    },
  },
  cases: [
    { name: 'A single tile', in: { floor: [[4]] } },
    { name: 'A single column', in: { floor: [[4], [9], [1]] } },
    { name: 'A short stripe on the left is broken', in: { floor: [[1, 2], [3, 1], [4, 8]] } },
    { name: 'Only the longest stripe is right', in: { floor: [[7, 1, 2], [3, 7, 4], [5, 6, 7]] } },
    { name: 'Broken below the longest stripe', in: { floor: [[1, 2, 3], [4, 1, 2], [5, 4, 1], [6, 8, 4]] } },
    { name: 'Broken at the last tile', in: { floor: [[1, 2, 3, 4], [5, 1, 2, 3], [6, 5, 1, 9]] } },
    { name: 'Stripes that lean the other way', in: { floor: [[1, 2, 3], [2, 3, 4], [3, 4, 5]] } },
    { name: 'One colour everywhere', in: { floor: [[5, 5, 5], [5, 5, 5]] } },
    { name: 'High and narrow', in: { floor: [[1, 2], [3, 1], [4, 3], [5, 4]] } },
    { name: 'Equal colours in each column', in: { floor: [[1, 2, 3], [1, 2, 3]] } },
  ],
  large: [200],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 5), stripes = r.ints(rows + cols, 0, n ? 99 : r.pick([2, 9, 30]))
    const floor = range(rows).map((y) => range(cols).map((x) => stripes[x - y + rows - 1]))
    if (rows > 1 && cols > 1 && r.chance(0.5)) floor[r.int(1, rows - 1)][r.int(1, cols - 1)] = r.int(0, 99)
    return { floor }
  },
  worst: (n) => ({ floor: range(n).map((r) => range(n).map((c) => (c - r + n) % 100)) }),

  approaches: [
    {
      id: 'down-from-every-tile',
      name: 'Go down the stripe from every tile',
      time: 'O(r · c · min(r, c))', space: 'O(1)',
      cost: 'With r rows and c columns there are r · c starts, and from each one the way goes on to the edge. That is min(r, c) tiles at most.',
      idea: [
        'Take the task by its word. Stand on a tile, go one down and one to the right, and compare the colour with the one you started from. Go on until the floor ends.',
        'Do this from every tile. If a colour differs once, the answer is `false`.',
      ],
      right: 'If a stripe is broken, it has a first tile, and the walk from there meets the wrong colour. If no walk finds a difference, all tiles of each stripe are equal to its first one.',
      use: 'To write down what is asked. The drawing shows how often the same tiles are compared.',
      views: { floor: { type: 'grid', label: 'floor' }, looks: { type: 'grid', label: 'how often each tile was looked at' } },
      *steps({ floor }) {
        const seen = floor.map((row) => row.map(() => 0))
        let looks = 0
        const draw = (at, say, tone = {}, arrows = [], often = {}) => ({ at, say, vars: { looks }, floor: { ...named(floor), tone, arrows }, looks: { ...named(seen), tone: often } })
        yield draw('begin', 'Start from every tile once and go down its stripe to the edge.')
        for (const p of allOf(floor)) {
          const [r, c] = p, way = down(floor, p), bad = way.findIndex(([y, x]) => floor[y][x] !== floor[r][c]), done = bad < 0 ? way : way.slice(0, bad + 1)
          done.forEach(([y, x]) => { seen[y][x]++; looks++ })
          if (bad > 0) {
            const [y, x] = way[bad]
            yield draw('wrong', `From row ${r}, column ${c}: the colour is ${floor[r][c]}, but in row ${y}, column ${x} lies a ${floor[y][x]}. The stripe is broken, so the answer is false.`, { now: [p], bad: [way[bad]] }, arrowsOf(done), { now: done })
            return false
          }
          yield draw('compare', `From row ${r}, column ${c}: ${way.length === 1 ? 'the edge comes at once, nothing to compare.' : `${tiles(way.length)} with colour ${floor[r][c]}, all equal.`}`, { now: way }, arrowsOf(way), { now: way })
        }
        const most = Math.max(...seen.flat()), often = allOf(seen).filter(([r, c]) => seen[r][c] === most)
        yield draw('end', `No difference, so the answer is true. ${most > 1 ? `But that took ${looks} looks for ${tiles(allOf(floor).length)}. The further down a tile lies on its stripe, the more often it was looked at.` : 'Every tile was looked at once.'}`, { good: allOf(floor) }, [], { bad: most > 1 ? often : [] })
        return true
      },
      code: {
        python: `
def stripes_hold(floor):
    rows, cols = len(floor), len(floor[0])
    for r in range(rows):                         #@ begin
        for c in range(cols):
            y, x = r, c
            while y < rows and x < cols:
                if floor[y][x] != floor[r][c]:    #@ compare
                    return False                  #@ wrong
                y += 1
                x += 1
    return True                                   #@ end
`,
        js: `
function stripesHold(floor) {
  const rows = floor.length, cols = floor[0].length;
  for (let r = 0; r < rows; r++) {                //@ begin
    for (let c = 0; c < cols; c++) {
      for (let y = r, x = c; y < rows && x < cols; y++, x++) {
        if (floor[y][x] !== floor[r][c]) {        //@ compare
          return false;                           //@ wrong
        }
      }
    }
  }
  return true;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean stripesHold(int[][] floor) {
    int rows = floor.length, cols = floor[0].length;
    for (int r = 0; r < rows; r++) {              //@ begin
      for (int c = 0; c < cols; c++) {
        for (int y = r, x = c; y < rows && x < cols; y++, x++) {
          if (floor[y][x] != floor[r][c]) {       //@ compare
            return false;                         //@ wrong
          }
        }
      }
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool stripesHold(const vector<vector<int>>& floor) {
  int rows = floor.size(), cols = floor[0].size();
  for (int r = 0; r < rows; r++) {                //@ begin
    for (int c = 0; c < cols; c++) {
      for (int y = r, x = c; y < rows && x < cols; y++, x++) {
        if (floor[y][x] != floor[r][c]) {         //@ compare
          return false;                           //@ wrong
        }
      }
    }
  }
  return true;                                    //@ end
}
`,
      },
    },
    {
      id: 'a-note-for-each-stripe',
      name: 'Keep one note for each stripe',
      time: 'O(r · c)', space: 'O(r + c)',
      cost: 'Every tile is looked at once. There is one note for each stripe, and a floor has r + c − 1 of them.',
      idea: [
        'All tiles of a stripe have something in common: column minus row. One step down and to the right adds 1 to both, so the difference stays. Each stripe has its own difference, and that is its name.',
        'Read the floor row by row. If the stripe of a tile has no note yet, write down the colour. If it has one, the colour must be the same.',
      ],
      right: 'Column minus row is equal for two tiles exactly when one can be reached from the other along the slant. So a note is only ever compared with tiles of its own stripe. It holds the colour of the first tile, and all others are compared with that one.',
      use: 'When the tiles arrive one after the other and not in order, or when you also want to know which stripe is broken. The trick with column minus row is needed for queens on a chess board too.',
      views: { floor: { type: 'grid', label: 'floor' }, notes: { type: 'map', label: 'column minus row: colour' } },
      *steps({ floor }) {
        const notes = new Map(), rows = floor.length, cols = floor[0].length, done = []
        const draw = (at, say, tone = {}, light = {}, arrows = []) => ({ at, say, floor: { ...named(floor), tone: { kept: [...done], ...tone }, arrows }, notes: { pairs: [...notes].sort((a, b) => a[0] - b[0]), tone: light } })
        yield draw('begin', 'There are no notes yet. The name of a stripe is column minus row.')
        for (let r = 0; r < rows; r++) {
          const fresh = [], met = []
          for (let c = 0; c < cols; c++) {
            const d = c - r
            if (!notes.has(d)) { notes.set(d, floor[r][c]); fresh.push([r, c]) } else if (notes.get(d) === floor[r][c]) met.push([r, c])
            else {
              yield draw('wrong', `Row ${r}, column ${c} belongs to stripe ${c} − ${r} = ${d}. The note says ${notes.get(d)}, but the tile is ${floor[r][c]}. The answer is false.`, { bad: [[r, c]], good: met, pair: fresh }, { bad: [d] }, [[[r - 1, c - 1], [r, c]]])
              return false
            }
          }
          const names = (some) => some.map(([y, x]) => x - y), said = r ? (met.length ? `${tiles(met.length)} ${met.length === 1 ? 'agrees' : 'agree'} with the notes. The first tile begins stripe 0 − ${r} = ${-r}.` : `the tile begins stripe 0 − ${r} = ${-r}.`) : `${cols === 1 ? 'the tile begins stripe 0' : `each tile begins a stripe, 0 to ${cols - 1}`}. Write down the ${cols === 1 ? 'colour' : 'colours'}.`
          yield draw(met.length ? ['write', 'agree'] : 'write', `Row ${r}: ${said}`, { good: met, pair: fresh }, { good: names(met), pair: names(fresh) }, met.map(([y, x]) => [[y - 1, x - 1], [y, x]]))
          done.push(...range(cols).map((c) => [r, c]))
        }
        yield draw('end', `Every tile agrees with the note of its stripe, so the answer is true. ${notes.size} ${notes.size === 1 ? 'note was' : 'notes were'} needed.`, { good: allOf(floor), kept: [] }, { good: [...notes.keys()] })
        return true
      },
      code: {
        python: `
def stripes_hold(floor):
    notes = {}                                    #@ begin
    for r, row in enumerate(floor):
        for c, colour in enumerate(row):
            stripe = c - r
            if stripe not in notes:
                notes[stripe] = colour            #@ write
            elif notes[stripe] != colour:         #@ agree
                return False                      #@ wrong
    return True                                   #@ end
`,
        js: `
function stripesHold(floor) {
  const notes = new Map();                        //@ begin
  for (let r = 0; r < floor.length; r++) {
    for (let c = 0; c < floor[0].length; c++) {
      const stripe = c - r;
      if (!notes.has(stripe)) {
        notes.set(stripe, floor[r][c]);           //@ write
      } else if (notes.get(stripe) !== floor[r][c]) {   //@ agree
        return false;                             //@ wrong
      }
    }
  }
  return true;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean stripesHold(int[][] floor) {
    Map<Integer, Integer> notes = new HashMap<>();   //@ begin
    for (int r = 0; r < floor.length; r++) {
      for (int c = 0; c < floor[0].length; c++) {
        int stripe = c - r;
        if (!notes.containsKey(stripe)) {
          notes.put(stripe, floor[r][c]);         //@ write
        } else if (notes.get(stripe) != floor[r][c]) {   //@ agree
          return false;                           //@ wrong
        }
      }
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

bool stripesHold(const vector<vector<int>>& floor) {
  unordered_map<int, int> notes;                  //@ begin
  for (int r = 0; r < (int)floor.size(); r++) {
    for (int c = 0; c < (int)floor[0].size(); c++) {
      int stripe = c - r;
      if (!notes.count(stripe)) {
        notes[stripe] = floor[r][c];              //@ write
      } else if (notes[stripe] != floor[r][c]) {  //@ agree
        return false;                             //@ wrong
      }
    }
  }
  return true;                                    //@ end
}
`,
      },
    },
    {
      id: 'compare-with-the-upper-left',
      name: 'Compare each tile with its upper left neighbour',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'One comparison for each tile that has a neighbour at the upper left. Nothing is stored.',
      idea: [
        'A stripe has one colour if no two neighbours in it differ. So there is no need to know the first tile of the stripe. It is enough to compare each tile with the one before it, and that lies one up and one to the left.',
        'Seen by rows this means: every row is the row above, pushed one tile to the right. A new tile comes in on the left, and the last one falls off the edge. The first row and the first column have nothing to compare with.',
      ],
      right: 'If all neighbours along a stripe are equal, then the first equals the second, the second equals the third, and so on to the edge. So all of them are equal. If the stripe is broken somewhere, two neighbours differ in that place, and this pair is looked at.',
      use: 'The way to go. It also works if only two rows at a time can be held in memory.',
      views: { floor: { type: 'grid', label: 'floor' }, above: { type: 'row', label: 'the row above, pushed to the right', index: false }, here: { type: 'row', label: 'this row' } },
      *steps({ floor }) {
        const rows = floor.length, cols = floor[0].length, done = floor[0].map((_, c) => [0, c]), pairs = range(cols - 1, 1)
        const draw = (at, say, tone, above, here, arrows = []) => ({ at, say, floor: { ...named(floor), tone: { kept: [...done], ...tone }, arrows }, above: { cells: [], shift: 1, ...above }, here: { cells: [], ...here } })
        yield draw('begin', rows === 1 ? 'There is only one row, so there is nothing to compare.' : 'The first row has nothing above it. Begin with row 1.', {}, {}, { cells: floor[0], tone: { kept: range(cols) } })
        for (let r = 1; r < rows; r++) {
          const bad = pairs.find((c) => floor[r - 1][c - 1] !== floor[r][c]), fine = pairs.filter((c) => bad === undefined || c < bad), arrows = [...fine, ...(bad ? [bad] : [])].map((c) => [[r - 1, c - 1], [r, c]])
          const tone = { good: fine.map((c) => [r, c]), bad: bad ? [[r, bad]] : [], now: [[r, 0]] }, up = { cells: floor[r - 1], tone: { good: fine.map((c) => c - 1), bad: bad ? [bad - 1] : [], gone: [cols - 1] } }, low = { cells: floor[r], tone: { good: fine, bad: bad ? [bad] : [], now: [0] } }
          if (bad) {
            yield draw('wrong', `Row ${r}, column ${bad}: here lies a ${floor[r][bad]}, but at the upper left a ${floor[r - 1][bad - 1]}. The stripe is broken, so the answer is false.`, tone, up, low, arrows)
            return false
          }
          yield draw('compare', `Row ${r}: push row ${r - 1} one tile to the right. ${fine.length ? `${fine.length === 1 ? 'The tile that has one above it is' : `All ${fine.length} tiles that have one above them are`} equal.` : 'No tile lies above another one.'} The ${floor[r][0]} on the left is new.`, tone, up, low, arrows)
          done.push(...floor[r].map((_, c) => [r, c]))
        }
        yield draw('end', `No tile differs from its upper left neighbour, so the answer is true.`, { good: allOf(floor), kept: [] }, rows > 1 ? { cells: floor[rows - 2], tone: { gone: [cols - 1] } } : {}, { cells: floor[rows - 1] }, allOf(floor).filter(([r, c]) => r && c).map(([r, c]) => [[r - 1, c - 1], [r, c]]))
        return true
      },
      code: {
        python: `
def stripes_hold(floor):
    for r in range(1, len(floor)):                #@ begin
        for c in range(1, len(floor[0])):
            if floor[r][c] != floor[r - 1][c - 1]:   #@ compare
                return False                      #@ wrong
    return True                                   #@ end
`,
        js: `
function stripesHold(floor) {
  for (let r = 1; r < floor.length; r++) {        //@ begin
    for (let c = 1; c < floor[0].length; c++) {
      if (floor[r][c] !== floor[r - 1][c - 1]) {  //@ compare
        return false;                             //@ wrong
      }
    }
  }
  return true;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean stripesHold(int[][] floor) {
    for (int r = 1; r < floor.length; r++) {      //@ begin
      for (int c = 1; c < floor[0].length; c++) {
        if (floor[r][c] != floor[r - 1][c - 1]) {   //@ compare
          return false;                           //@ wrong
        }
      }
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool stripesHold(const vector<vector<int>>& floor) {
  for (int r = 1; r < (int)floor.size(); r++) {   //@ begin
    for (int c = 1; c < (int)floor[0].size(); c++) {
      if (floor[r][c] != floor[r - 1][c - 1]) {   //@ compare
        return false;                             //@ wrong
      }
    }
  }
  return true;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Checks the other diagonals',
      js: `
function stripesHold(floor) {
  for (let r = 1; r < floor.length; r++) {
    for (let c = 0; c + 1 < floor[0].length; c++) {
      if (floor[r][c] !== floor[r - 1][c + 1]) return false;
    }
  }
  return true;
}
`,
    },
    {
      name: 'Checks only the stripe that begins at the upper left',
      js: `
function stripesHold(floor) {
  for (let i = 1; i < floor.length && i < floor[0].length; i++) {
    if (floor[i][i] !== floor[0][0]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Follows only the stripes that begin in the first row',
      js: `
function stripesHold(floor) {
  for (let c = 0; c < floor[0].length; c++) {
    for (let i = 0; i < floor.length && c + i < floor[0].length; i++) {
      if (floor[i][c + i] !== floor[0][c]) return false;
    }
  }
  return true;
}
`,
    },
    {
      name: 'Reads the floor as one list and runs over the ends of the rows',
      js: `
function stripesHold(floor) {
  const cols = floor[0].length, tiles = floor.flat();
  for (let i = cols + 1; i < tiles.length; i++) {
    if (tiles[i] !== tiles[i - cols - 1]) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaning the wrong way', text: 'The stripes run down to the right. The neighbour before a tile therefore lies at the upper left, one row and one column less. With the column one more you check the other diagonals.', wrong: 'Checks the other diagonals', shows: { floor: [[1, 2], [3, 1]] } },
    { title: 'Looking only at the longest stripe', text: 'The word diagonal often means only the one from corner to corner. Here every stripe counts, also the short ones near the corners.', wrong: 'Checks only the stripe that begins at the upper left', shows: { floor: [[1, 2, 3], [4, 1, 5]] } },
    { title: 'Forgetting the first column', text: 'Stripes begin in the first row, but also in the first column. Whoever starts only at the top misses everything below the longest stripe.', wrong: 'Follows only the stripes that begin in the first row', shows: { floor: [[6, 4], [2, 6], [9, 7]] } },
    { title: 'Reading over the edge', text: 'The first row and the first column have no neighbour at the upper left. If the floor is read as one long list, the last tile of a row even gets compared with the first one of the row after the next, though they belong to different stripes.', wrong: 'Reads the floor as one list and runs over the ends of the rows', shows: { floor: [[1, 2], [3, 1], [4, 3]] } },
  ],
  questions: [
    { q: 'Why does nobody have to follow a whole stripe?', a: 'Because being equal is passed on. If the second tile equals the first and the third equals the second, the third equals the first as well. A chain of neighbours that are all equal has one single value.' },
    { q: 'What if the floor arrives row by row and is never stored?', a: 'Keep a copy of the row above and compare the new row with it, pushed by one. If not even a whole row fits, but you can read the floor several times, check it in strips of columns. Each strip has to share one column with the one before.' },
    { q: 'Where do grids like this appear?', a: 'Wherever a value depends only on the distance between two places. If the same small filter slides along a sound recording, the numbers in the table for it are equal along each diagonal. Such a table can be stored with its first row and its first column alone.' },
    { q: 'How many stripes does a floor have?', a: 'Rows plus columns minus 1. One begins at each tile of the first row and one at each tile of the first column, and the corner was counted twice.' },
    { q: 'Would it be enough to compare each row with the first one?', a: 'Yes, if you push it by the right number of tiles and also look after the stripes that begin in the first column. The comparison with the row above does both at once.' },
  ],
  related: ['read-a-grid-along-the-diagonals', 'turn-a-grid-by-a-quarter', 'place-n-queens'],
}
