const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const pieces = (n) => (n === 1 ? '1 piece' : `${n} pieces`)
const spot = (r, c) => `Row ${r}, column ${c}`
// All places of the square with this upper left corner
const square = (r, c, size) => upTo(size).flatMap((i) => upTo(size).map((j) => [r + i, c + j]))
// The side of the largest square whose lower right corner lies on each place
const sidesOf = (ground) => {
  const side = ground.map((row) => row.map(() => 0))
  ground.forEach((row, r) => row.forEach((dry, c) => { if (dry) side[r][c] = r && c ? 1 + Math.min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]) : 1 }))
  return side
}
const names = (ground) => ({ top: upTo(ground[0].length), left: upTo(ground.length) })
// Why the square that ends here is no larger: a 0 in the next size, if that lies inside
const blocker = (ground, r, c, side) => (r < side || c < side ? [] : square(r - side, c - side, side + 1).filter(([a, b]) => !ground[a][b]).slice(0, 1))

export default {
  rank: 344,
  title: 'Largest square of ones',
  known: ['largest empty square'],
  also: ['maximal square', 'biggest square in a binary matrix'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['dynamic programming', 'matrix'],
  topics: [],
  about: 'A grid holds zeros and ones. Find the largest square that has only ones in it, and say how many cells it covers.',

  task: [
    'A meadow is divided into pieces of the same size. `ground[r][c]` is 1 if the piece in row `r` and column `c` is dry, and 0 if there is a puddle on it.',
    'You want to put up a tent with a square floor, one piece long and wide, or two, or three and so on. It stands along the lines of the grid, and every piece under it has to be dry. Return how many pieces the largest possible tent covers, or 0 if there is no dry piece.',
  ],
  call: {
    name: 'largestTent',
    takes: { ground: { type: 'int[][]', label: 'Ground, 1 is dry', min: 0, max: 1, least: 1, upTo: 300, most: 5 } },
    gives: 'int',
    valid({ ground }) {
      if (!ground[0].length || ground.some((row) => row.length !== ground[0].length)) return 'Ground: all rows need the same number of pieces, at least one.'
      if (ground[0].length > 300) return 'Ground: at most 300 pieces in a row.'
    },
  },
  examples: [
    { in: { ground: [[0, 1, 1, 1, 1], [1, 1, 1, 1, 0], [1, 1, 1, 1, 1], [1, 0, 1, 1, 1]] }, out: 9, why: 'Three by three, in the rows 0 to 2 and the columns 1 to 3. A square of four by four would have to cover a puddle.' },
    { in: { ground: [[0, 1, 1], [1, 1, 0], [1, 0, 1]] }, out: 1, why: 'There are six dry pieces, but every square of two by two has a puddle in it.' },
    { in: { ground: [[1, 1, 1, 1]] }, out: 1, why: 'Four dry pieces in one row. A square with two rows does not fit in here.' },
    { in: { ground: [[0, 0], [0, 0]] }, out: 0, why: 'Puddles everywhere, so there is no place even for the smallest tent.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'On a dry meadow of 300 by 300 there are over nine million squares. Looking at every piece of each of them takes too long.' },
    { is: 'Every entry is 0 or 1', so: 'So the only question about a square is whether there is a 0 in it.' },
  ],
  hints: [
    'Say for each piece: how large is the largest dry square that has its lower right corner exactly here?',
    'A square of side 3 that ends here contains three squares of side 2: one that ends just above, one just on the left, and one diagonally between them. What does that tell you?',
    'Turn it round. If you know the sides of these three squares, and this piece is dry, how large is the square that ends here? Which of the three decides?',
  ],
  asks: {
    views: { ground: { type: 'grid', label: '1 is dry, 0 is a puddle' } },
    *steps({ ground }) {
      const draw = (say, cells = [], tone = 'good', bad = []) => ({ say, ground: { rows: ground, ...names(ground), tone: { [tone]: cells, bad } } })
      yield draw('A meadow with four rows and five columns. Which square floor fits on dry ground?')
      yield draw('Two by two fits here. That covers 4 pieces.', square(2, 2, 2))
      yield draw('Four by two pieces are dry here, but that is no square. It does not count.', [], 'good', upTo(4).flatMap((r) => [2, 3].map((c) => [r, c])))
      yield draw('Three by three here has a puddle under it. That does not count either.', square(1, 1, 3).filter(([r, c]) => ground[r][c]), 'pair', [[3, 1]])
      yield draw('Three by three fits here, and nothing larger fits anywhere. It covers 9 pieces.', square(0, 1, 3))
      yield draw('Return the number of pieces, 9, and not the side 3.', square(0, 1, 3))
    },
  },
  hidden: [
    { name: 'One dry piece', in: { ground: [[1]] }, breaks: 'Code that forgets squares that end in the first row or column.', catches: ['Forgets squares that end in the first row or column'] },
    { name: 'All dry, more columns than rows', in: { ground: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]] }, breaks: 'Code that returns the side and not the number of pieces.', catches: ['Returns the side and not the number of pieces'] },
    { name: 'A puddle in the middle', in: { ground: [[1, 1, 1], [1, 0, 1], [1, 1, 1]] }, breaks: 'Code that looks only at the border of each square.', catches: ['Asks only above and on the left, not diagonally', 'Looks only at the border of each square'] },
    { name: 'A puddle inside a large square', in: { ground: [[1, 1, 1, 1], [1, 1, 0, 1], [1, 1, 1, 1], [1, 1, 1, 1]] }, breaks: 'Code that asks only above and on the left, not diagonally.', catches: ['Asks only above and on the left, not diagonally', 'Returns the side and not the number of pieces', 'Looks only at the border of each square'] },
    { name: 'Dry only in the first column', in: { ground: [[1, 0], [1, 0], [0, 0]] }, breaks: 'Code that forgets squares that end in the first row or column.', catches: ['Forgets squares that end in the first row or column'] },
    { name: 'The upper left corner is wet', in: { ground: [[0, 1], [1, 1]] }, breaks: 'Code that asks only above and on the left, not diagonally.', catches: ['Asks only above and on the left, not diagonally'] },
    { name: 'A small one first, a larger one later', in: { ground: [[1, 1, 0, 0, 0], [1, 1, 1, 1, 1], [0, 0, 1, 1, 1], [0, 0, 1, 1, 1]] }, breaks: 'Code that returns the side and not the number of pieces.', catches: ['Returns the side and not the number of pieces'] },
    { name: 'Dry like a chessboard', in: { ground: [[1, 0, 1, 0], [0, 1, 0, 1], [1, 0, 1, 0]] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'A cross of dry pieces', in: { ground: [[0, 1, 1, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 1, 0]] }, breaks: 'Code that asks only above and on the left, not diagonally.', catches: ['Asks only above and on the left, not diagonally', 'Returns the side and not the number of pieces'] },
    { name: 'One wet piece at the edge', in: { ground: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 0]] }, breaks: 'Code that returns the side and not the number of pieces.', catches: ['Returns the side and not the number of pieces'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Code that looks only at the border of each square.', catches: ['Asks only above and on the left, not diagonally', 'Returns the side and not the number of pieces', 'Looks only at the border of each square'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every corner and every size” runs out of time here.', catches: ['every-corner-every-size', 'Returns the side and not the number of pieces'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ? n - r.int(0, 6) : r.int(1, 5), dry = n ? 0.98 : r.pick([0.4, 0.7, 0.9])
    return { ground: r.list(rows, () => r.list(cols, () => (r.chance(dry) ? 1 : 0))) }
  },
  worst: (n) => ({ ground: upTo(n).map((r) => upTo(n).map((c) => (r === n - 1 && c === n - 1 ? 0 : 1))) }),

  approaches: [
    {
      id: 'every-corner-every-size',
      name: 'Try every corner and every size',
      time: 'O(r · c · min(r, c)³)', space: 'O(1)', growth: false,
      cost: 'r rows, c columns. Each of the r · c corners tries up to min(r, c) sizes, and a square of side s has s² pieces to look at. All that added up gives the third power.',
      idea: [
        'Take each piece as the upper left corner of the tent. Try the side 1, then 2, then 3, and look at all pieces of the square each time. As soon as there is a puddle in it, a larger one cannot help, so go on with the next corner.',
        'Remember the largest side that worked. At the end multiply it by itself.',
      ],
      right: 'Every square has exactly one upper left corner and one side, so none is left out. Stopping at the first puddle loses nothing: a larger square with the same corner contains the smaller one, together with its puddle.',
      use: 'For small grids, and to check a faster solution. The second drawing counts how often each piece is looked at, although it never changes.',
      views: { ground: { type: 'grid', label: '1 is dry, 0 is a puddle' }, looked: { type: 'grid', label: 'how often each piece was looked at' } },
      *steps({ ground }) {
        const rows = ground.length, cols = ground[0].length, looked = ground.map((row) => row.map(() => 0)), head = names(ground)
        let best = 0, told = 0, silent = false
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { ...vars, best }, ground: { rows: ground, ...head, tone }, looked: { rows: looked.map((row) => row.map((n) => n || '')), ...head, tone: { now: tone.good ?? [] } } })
        // The first puddle in the square, looking row by row
        const wet = (r, c, size) => { for (const [a, b] of square(r, c, size)) { looked[a][b]++; if (!ground[a][b]) return [a, b] } return null }
        yield draw('corner', 'Take each piece as the upper left corner of a tent, row by row. Let the tent grow until there is a puddle under it.')
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          let size = 0, puddle = null
          while (r + size < rows && c + size < cols && !(puddle = wet(r, c, size + 1))) {
            size++
            if (size <= best) continue
            best = size
            if (told < 14) yield draw('grow', `${spot(r, c)}: side ${size} fits${size > 1 ? `. To know that, all ${size * size} pieces were looked at${size > 2 ? `, also the ${(size - 1) * (size - 1)} of the smaller square once more` : ''}` : ', this piece is dry'}. The largest so far.`, { good: square(r, c, size) }, { r, c, size })
            told++
          }
          if (size < 2 || size === best && !puddle && r + size <= rows) { if (size < 2 || told > 13) continue }
          if (told < 14) yield draw(puddle ? 'wet' : 'edge', `${spot(r, c)}: side ${size} fits, ${puddle ? `but ${size + 1} by ${size + 1} would stand in the puddle at row ${puddle[0]}, column ${puddle[1]}` : 'and there is no room for more'}. The best stays ${best}.`, { good: square(r, c, size), bad: puddle ? [puddle] : [] }, { r, c, size })
          else silent = true
          told++
        }
        const most = Math.max(...looked.flat()), all = looked.flat().reduce((s, n) => s + n, 0)
        let at = null
        for (let r = 0; r < rows && !at; r++) for (let c = 0; c < cols && !at; c++) if (best && r + best <= rows && c + best <= cols && square(r, c, best).every(([a, b]) => ground[a][b])) at = [r, c]
        yield draw('end', `${silent ? 'The other corners bring nothing larger. ' : ''}${best ? `Side ${best}, so ${pieces(best * best)}` : 'No dry piece at all, so 0'}. It took ${all} looks at ${pieces(rows * cols)} of ground. One piece alone was looked at ${times(most)}.`, { good: at ? square(...at, best) : [] })
        return best * best
      },
      code: {
        python: `
def largest_tent(ground):
    rows, cols = len(ground), len(ground[0])

    def is_dry(top, left, size):
        for r in range(top, top + size):
            for c in range(left, left + size):
                if ground[r][c] == 0:
                    return False                 #@ wet
        return True

    best = 0
    for r in range(rows):
        for c in range(cols):                    #@ corner
            size = 1
            while r + size <= rows and c + size <= cols and is_dry(r, c, size):   #@ edge
                best = max(best, size)           #@ grow
                size += 1                        #@ grow
    return best * best                           #@ end
`,
        js: `
function largestTent(ground) {
  const rows = ground.length, cols = ground[0].length;

  function isDry(top, left, size) {
    for (let r = top; r < top + size; r++) {
      for (let c = left; c < left + size; c++) {
        if (ground[r][c] === 0) return false;    //@ wet
      }
    }
    return true;
  }

  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {             //@ corner
      let size = 1;
      while (r + size <= rows && c + size <= cols && isDry(r, c, size)) {   //@ edge
        if (size > best) best = size;            //@ grow
        size++;                                  //@ grow
      }
    }
  }
  return best * best;                            //@ end
}
`,
        java: `
class Solution {
  static int largestTent(int[][] ground) {
    int rows = ground.length, cols = ground[0].length, best = 0;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {           //@ corner
        int size = 1;
        while (r + size <= rows && c + size <= cols && isDry(ground, r, c, size)) {   //@ edge
          best = Math.max(best, size);           //@ grow
          size++;                                //@ grow
        }
      }
    }
    return best * best;                          //@ end
  }

  static boolean isDry(int[][] ground, int top, int left, int size) {
    for (int r = top; r < top + size; r++) {
      for (int c = left; c < left + size; c++) {
        if (ground[r][c] == 0) return false;     //@ wet
      }
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool isDry(const vector<vector<int>>& ground, int top, int left, int size) {
  for (int r = top; r < top + size; r++) {
    for (int c = left; c < left + size; c++) {
      if (ground[r][c] == 0) return false;       //@ wet
    }
  }
  return true;
}

int largestTent(const vector<vector<int>>& ground) {
  int rows = ground.size(), cols = ground[0].size(), best = 0;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {             //@ corner
      int size = 1;
      while (r + size <= rows && c + size <= cols && isDry(ground, r, c, size)) {   //@ edge
        best = max(best, size);                  //@ grow
        size++;                                  //@ grow
      }
    }
  }
  return best * best;                            //@ end
}
`,
      },
    },
    {
      id: 'square-that-ends-here',
      name: 'The largest square that ends at each piece',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Each entry compares three numbers that are there already, however large the squares are.',
      idea: [
        'Write one number for each piece into a table `side`: the side of the largest dry square whose lower right corner lies on this piece. On a puddle no square can end, so its number is 0.',
        'For a dry piece look at three neighbours: the one above, the one on the left and the one diagonally between them. Take the smallest of their three numbers and add 1. In the first row and the first column there is only room for side 1.',
      ],
      right: 'Let k be the smallest of the three numbers. Then three squares of side k end at the three neighbours. Laid over each other they cover the whole square of side k + 1 that ends here, all but the piece itself, and that is dry. A larger square cannot end here, for it would contain a larger one at each of the three neighbours, and one of them has none. Its puddle is in the way.',
      use: 'The usual answer. The table also says where the square lies, and the sum of all its numbers is the number of all dry squares.',
      views: { ground: { type: 'grid', label: '1 is dry, 0 is a puddle' }, side: { type: 'grid', label: 'side of the largest square ending here' } },
      *steps({ ground }) {
        const full = sidesOf(ground), rows = ground.length, cols = ground[0].length, side = ground.map((row) => row.map(() => '')), head = names(ground), cells = ground.flatMap((row, r) => row.map((_, c) => [r, c]))
        let best = 0
        const draw = (at, say, vars, onGround = {}, inTable = {}, arrows = []) => ({ at, say, vars: { ...vars, best }, ground: { rows: ground, ...head, tone: onGround }, side: { rows: side, ...head, tone: inTable, arrows } })
        const wet = cells.filter(([r, c]) => !ground[r][c]), edge = cells.filter(([r, c]) => ground[r][c] && (!r || !c)), inner = cells.filter(([r, c]) => ground[r][c] && r && c)
        for (const [r, c] of wet) side[r][c] = 0
        yield draw('zero', `An entry says: how long is the side of the largest dry square with its lower right corner here? ${wet.length ? 'No square ends on a puddle, so write 0 there.' : ''}`.trim(), {}, { bad: wet }, { now: wet })
        for (const [r, c] of edge) side[r][c] = 1
        if (edge.length) best = 1
        if (edge.length) yield draw('edge', 'In the first row and the first column there is no room above or on the left. On a dry piece only a square of side 1 can end.', {}, { good: edge }, { good: edge })
        let told = 0
        for (const [r, c] of inner) {
          const [up, left, across] = [full[r - 1][c], full[r][c - 1], full[r - 1][c - 1]], k = Math.min(up, left, across), three = [[r - 1, c], [r, c - 1], [r - 1, c - 1]], cover = square(r - k, c - k, k + 1).filter(([a, b]) => a !== r || b !== c), puddle = blocker(ground, r, c, k + 1)
          side[r][c] = k + 1
          best = Math.max(best, k + 1)
          if (++told > 16) continue
          const head = `${spot(r, c)}: above ${up}, left ${left}, diagonal ${across}.`
          const say = !k ? `${head} No square ends at one of them, a puddle is in the way. So only the piece itself is left: 1.`
            : up === left && left === across ? `${head} Three squares of side ${k} cover all of a ${k + 1} by ${k + 1} square but its corner. The corner is this piece, and it is dry. So ${k + 1}.`
              : `${head} The smallest decides, ${k}, so write ${k + 1}.${puddle.length ? ` For ${k + 2} the puddle at row ${puddle[0][0]}, column ${puddle[0][1]} is in the way.` : ` For ${k + 2} there is no room.`}`
          yield draw('dry', say, { r, c }, { pair: cover, good: [[r, c]], bad: k ? puddle : square(r - 1, c - 1, 2).filter(([a, b]) => !ground[a][b]) }, { pair: three, good: [[r, c]] }, three.map((q) => [q, [r, c]]))
        }
        const end = cells.find(([r, c]) => best && full[r][c] === best)
        yield draw('end', best ? `The largest entry is ${best}. Its square ends at row ${end[0]}, column ${end[1]} and reaches ${best === 1 ? 'no further' : `${best - 1} up and ${best - 1} to the left`}. It covers ${best} · ${best} = ${pieces(best * best)}.` : 'All entries are 0. There is no dry piece, so return 0.', {}, { good: end ? square(end[0] - best + 1, end[1] - best + 1, best) : [] }, { good: end ? [end] : [] })
        return best * best
      },
      code: {
        python: `
def largest_tent(ground):
    rows, cols = len(ground), len(ground[0])
    side = [[0] * cols for _ in range(rows)]     #@ zero
    best = 0
    for r in range(rows):
        for c in range(cols):
            if ground[r][c] == 0:
                continue
            if r == 0 or c == 0:
                side[r][c] = 1                   #@ edge
            else:
                side[r][c] = 1 + min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1])   #@ dry
            best = max(best, side[r][c])
    return best * best                           #@ end
`,
        js: `
function largestTent(ground) {
  const side = ground.map((row) => row.map(() => 0));   //@ zero
  let best = 0;
  for (let r = 0; r < ground.length; r++) {
    for (let c = 0; c < ground[0].length; c++) {
      if (ground[r][c] === 0) continue;
      if (r === 0 || c === 0) side[r][c] = 1;    //@ edge
      else side[r][c] = 1 + Math.min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]);   //@ dry
      best = Math.max(best, side[r][c]);
    }
  }
  return best * best;                            //@ end
}
`,
        java: `
class Solution {
  static int largestTent(int[][] ground) {
    int rows = ground.length, cols = ground[0].length, best = 0;
    int[][] side = new int[rows][cols];          //@ zero
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (ground[r][c] == 0) continue;
        if (r == 0 || c == 0) {
          side[r][c] = 1;                        //@ edge
        } else {
          int smaller = Math.min(side[r - 1][c], side[r][c - 1]);
          side[r][c] = 1 + Math.min(smaller, side[r - 1][c - 1]);   //@ dry
        }
        best = Math.max(best, side[r][c]);
      }
    }
    return best * best;                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestTent(const vector<vector<int>>& ground) {
  int rows = ground.size(), cols = ground[0].size(), best = 0;
  vector<vector<int>> side(rows, vector<int>(cols, 0));   //@ zero
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (ground[r][c] == 0) continue;
      if (r == 0 || c == 0) side[r][c] = 1;      //@ edge
      else side[r][c] = 1 + min({side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]});   //@ dry
      best = max(best, side[r][c]);
    }
  }
  return best * best;                            //@ end
}
`,
      },
    },
    {
      id: 'one-row-and-the-corner',
      name: 'One row, and the number across remembered',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'r rows, c columns. The time stays the same, each piece is compared with three numbers. In memory there are only c + 1 entries and the one that is remembered.',
      idea: [
        'An entry needs nothing older than the row above. So write each new row over the old one, from left to right. Just before an entry is written, its place still holds the number from above, and the place on its left already holds the new one.',
        'The third number, diagonally above, is lost: it stood on the left and has just been written over. So keep it in a variable `corner` before that happens. A place with 0 in front of the row stands for “outside the meadow”, so the first column needs no rule of its own.',
      ],
      right: 'The three numbers are the same as in the table. The one above is read before it is written over. The one on the left belongs to this row, because we come from the left. And `corner` is what stood on the left before this row changed it, so it belongs to the row above. With zeros outside, the smallest is 0 at the edges, and 0 + 1 gives the side 1 there as well.',
      use: 'When the grid has many rows, or arrives row by row and is not kept. It says how large the square is and where it ends, but the other entries are gone.',
      views: { ground: { type: 'grid', label: '1 is dry, 0 is a puddle' }, side: { type: 'row', label: 'side: one row, with a 0 in front', index: false } },
      *steps({ ground }) {
        const rows = ground.length, cols = ground[0].length, side = Array(cols + 1).fill(0), head = names(ground)
        let best = 0, told = 0, end = null
        const draw = (at, say, vars, onGround = {}, inRow = {}) => ({ at, say, vars: { ...vars, best }, ground: { rows: ground, ...head, tone: onGround }, side: { cells: side, tone: inRow } })
        yield draw('begin', 'Before the first row there is no square anywhere, so all entries are 0. The first place is a border and stays 0.', {}, {}, { gone: [0], now: upTo(cols + 1).slice(1) })
        for (let r = 0; r < rows; r++) {
          const whole = (at, say, tone) => draw(at, say, { row: r }, { now: upTo(cols).map((c) => [r, c]) }, { ...tone, gone: [0] }), all = upTo(cols + 1).slice(1)
          let corner = 0
          if (r && told < 16) yield whole('row', `Now row ${r}. The entries still belong to row ${r - 1}. They are written over from left to right, those with 0 or 1 without a word.`, { kept: all })
          for (let c = 0; c < cols; c++) {
            const above = side[c + 1], left = side[c]
            side[c + 1] = ground[r][c] ? 1 + Math.min(above, left, corner) : 0
            if (side[c + 1] > best) { best = side[c + 1]; end = [r, c] }
            const k = side[c + 1]
            if (k > 1 && told++ < 14) yield draw('dry', `${spot(r, c)}: here stood ${above} from above, on the left is ${left}, and ${corner} was remembered for the corner. The smallest plus 1 is ${k}. Now remember the ${above}.`, { row: r, column: c, above, left, corner }, { pair: square(r - k + 1, c - k + 1, k).filter(([a, b]) => a !== r || b !== c), good: [[r, c]] }, { kept: upTo(cols + 1).slice(c + 2), pair: [c], good: [c + 1], gone: c ? [0] : [] })
            corner = above
          }
          if (!r) yield whole(['row', 'dry'], 'Row 0: there is nothing above, so each dry piece gets a 1 and each puddle a 0.', { good: all })
        }
        yield draw('end', best ? `The largest number that was written is ${best}. Return ${best} · ${best} = ${best * best}.` : 'Nothing but zeros was written. Return 0.', {}, { good: end ? square(end[0] - best + 1, end[1] - best + 1, best) : [] })
        return best * best
      },
      code: {
        python: `
def largest_tent(ground):
    side = [0] * (len(ground[0]) + 1)            #@ begin
    best = 0
    for row in ground:
        corner = 0                               #@ row
        for c, dry in enumerate(row, 1):
            above = side[c]
            side[c] = 1 + min(above, side[c - 1], corner) if dry else 0   #@ dry
            corner = above                       #@ dry
            best = max(best, side[c])            #@ dry
    return best * best                           #@ end
`,
        js: `
function largestTent(ground) {
  const cols = ground[0].length, side = new Array(cols + 1).fill(0);   //@ begin
  let best = 0;
  for (const row of ground) {
    let corner = 0;                              //@ row
    for (let c = 1; c <= cols; c++) {
      const above = side[c];
      side[c] = row[c - 1] ? 1 + Math.min(above, side[c - 1], corner) : 0;   //@ dry
      corner = above;                            //@ dry
      best = Math.max(best, side[c]);            //@ dry
    }
  }
  return best * best;                            //@ end
}
`,
        java: `
class Solution {
  static int largestTent(int[][] ground) {
    int cols = ground[0].length, best = 0;
    int[] side = new int[cols + 1];              //@ begin
    for (int[] row : ground) {
      int corner = 0;                            //@ row
      for (int c = 1; c <= cols; c++) {
        int above = side[c];
        int smallest = Math.min(above, Math.min(side[c - 1], corner));
        side[c] = row[c - 1] == 1 ? 1 + smallest : 0;   //@ dry
        corner = above;                          //@ dry
        best = Math.max(best, side[c]);          //@ dry
      }
    }
    return best * best;                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestTent(const vector<vector<int>>& ground) {
  int cols = ground[0].size(), best = 0;
  vector<int> side(cols + 1, 0);                 //@ begin
  for (const auto& row : ground) {
    int corner = 0;                              //@ row
    for (int c = 1; c <= cols; c++) {
      int above = side[c];
      side[c] = row[c - 1] ? 1 + min({above, side[c - 1], corner}) : 0;   //@ dry
      corner = above;                            //@ dry
      best = max(best, side[c]);                 //@ dry
    }
  }
  return best * best;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks only above and on the left, not diagonally',
      js: `
function largestTent(ground) {
  const side = ground.map((row) => row.map(() => 0));
  let best = 0;
  ground.forEach((row, r) => row.forEach((dry, c) => {
    if (!dry) return;
    side[r][c] = r && c ? 1 + Math.min(side[r - 1][c], side[r][c - 1]) : 1;
    best = Math.max(best, side[r][c]);
  }));
  return best * best;
}
`,
    },
    {
      name: 'Returns the side and not the number of pieces',
      js: `
function largestTent(ground) {
  const side = ground.map((row) => row.map(() => 0));
  let best = 0;
  ground.forEach((row, r) => row.forEach((dry, c) => {
    if (!dry) return;
    side[r][c] = r && c ? 1 + Math.min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]) : 1;
    best = Math.max(best, side[r][c]);
  }));
  return best;
}
`,
    },
    {
      name: 'Forgets squares that end in the first row or column',
      js: `
function largestTent(ground) {
  const side = ground.map((row) => [...row]);
  let best = 0;
  for (let r = 1; r < ground.length; r++) {
    for (let c = 1; c < ground[0].length; c++) {
      if (!ground[r][c]) continue;
      side[r][c] = 1 + Math.min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]);
      best = Math.max(best, side[r][c]);
    }
  }
  return best * best;
}
`,
    },
    {
      name: 'Looks only at the border of each square',
      js: `
function largestTent(ground) {
  const rows = ground.length, cols = ground[0].length;
  const dryBorder = (top, left, size) => {
    for (let i = 0; i < size; i++) {
      if (!ground[top][left + i] || !ground[top + size - 1][left + i]) return false;
      if (!ground[top + i][left] || !ground[top + i][left + size - 1]) return false;
    }
    return true;
  };
  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let size = best + 1; r + size <= rows && c + size <= cols; size++) {
        if (dryBorder(r, c, size)) best = size;
      }
    }
  }
  return best * best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the diagonal neighbour', text: 'The squares above and on the left can both be large enough while the puddle lies exactly in the far corner. Only the diagonal neighbour knows of it.', wrong: 'Asks only above and on the left, not diagonally', shows: { ground: [[0, 1], [1, 1]] } },
    { title: 'Returning the side', text: 'The table holds sides, the question asks for pieces. Multiply the largest entry by itself, but only at the end: with areas in the table the rule with the smallest neighbour plus 1 would be wrong.', wrong: 'Returns the side and not the number of pieces', shows: { ground: [[1, 1], [1, 1]] } },
    { title: 'Letting the loops begin at row 1 and column 1', text: 'That saves the question for the edge, but the largest square may lie there. If the only dry piece is in the first row, `best` never hears of it.', wrong: 'Forgets squares that end in the first row or column', shows: { ground: [[0, 1], [0, 0]] } },
    { title: 'Walking only around the square', text: 'A puddle in the middle is not seen from the border. If you check squares one by one, you have to look at every piece, or build on a smaller square that is known to be dry.', wrong: 'Looks only at the border of each square', shows: { ground: [[1, 1, 1], [1, 0, 1], [1, 1, 1]] } },
  ],
  questions: [
    { q: 'Why does the smallest of the three neighbours decide?', a: 'Each neighbour with the number k stands for a dry square of side k that ends there. The new square needs all three of them to be large enough at the same time. If one stops earlier, there is a puddle or the edge, and it lies inside the larger square that ends here too.' },
    { q: 'How do I find out where the largest square lies?', a: 'Remember the row and column of the largest entry. That is the lower right corner. With the side s the square reaches s - 1 rows up and s - 1 columns to the left.' },
    { q: 'How many dry squares of any size are there in all?', a: 'Add up all entries of the table. An entry of 3 means that squares of side 1, 2 and 3 end at this piece, so it stands for three squares, and each square ends at exactly one piece.' },
    { q: 'Does this also work for rectangles?', a: 'No. A rectangle has two sides, and one number for each piece cannot say both. For the largest rectangle count in each row how many dry pieces lie above each other in every column, and look for the largest rectangle under these heights.' },
    { q: 'Why look at the lower right corner and not at the upper left one?', a: 'Because the table is filled from the top left. For a lower right corner all three neighbours are finished by then. With upper left corners it works just as well if you begin at the bottom right.' },
  ],
  related: ['count-the-islands', 'cheapest-way-through-a-grid'],
}
