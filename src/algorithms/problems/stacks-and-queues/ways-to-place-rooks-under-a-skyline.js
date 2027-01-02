const MOD = 1000000007
const BILLION = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (c) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][c] ?? `${c + 1}th`
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const columnsOf = (a, b) => (b - a === 1 ? `the ${nth(a)} column` : b - a === 2 ? `the ${nth(a)} and the ${nth(b - 1)} column` : `the ${nth(a)} to the ${nth(b - 1)} column`)
const capital = (text) => text[0].toUpperCase() + text.slice(1)

// The board as a grid with the ground at the bottom. A skyline of more than eight rows shows only its heights.
const TALL = 8
const topOf = (heights) => Math.max(1, ...heights)
const squares = (heights, a, b, low, high) => range(a, b).flatMap((c) => (topOf(heights) > TALL ? [[0, c]] : range(low, Math.min(high, heights[c])).map((r) => [topOf(heights) - 1 - r, c])))
function board(heights, rooks = [], tone = {}) {
  const top = topOf(heights)
  if (top > TALL) return { rows: [heights], tone }
  const gone = range(0, top).flatMap((r) => heights.flatMap((h, c) => (h < top - r ? [[r, c]] : [])))
  return { rows: range(0, top).map((r) => heights.map((_, c) => (rooks.some(([x, y]) => x === c && y === top - 1 - r) ? 'R' : ''))), tone: { ...tone, gone } }
}

// All ways to place k rooks as lists of [column, row], found column by column. Only for a few squares.
function placements(heights, k, c = 0, seen = []) {
  if (c === heights.length) return k ? [] : [[]]
  const still = seen.filter((r) => r < heights[c]), out = [...placements(heights, k, c + 1, still)]
  if (k) for (let r = 0; r < heights[c]; r++) if (!still.includes(r)) for (const rest of placements(heights, k - 1, c + 1, [...still, r])) out.push([[c, r], ...rest])
  return out
}

// The same rules as in the code below, in numbers as large as they get
const big = (x) => Number(x % BigInt(MOD))
const choose = (n, t) => { let c = 1n; for (let i = 0; i < t; i++) c = (c * BigInt(n - i)) / BigInt(i + 1); return c }
const orders = (rows, t) => range(0, t).reduce((p, i) => (p * BigInt(Math.max(0, rows - i))) % BigInt(MOD), 1n)
const joined = (a, b, k) => range(0, Math.min(k + 1, a.length + b.length - 1)).map((j) => big(a.reduce((sum, x, i) => (j - i in b ? sum + BigInt(x) * BigInt(b[j - i]) : sum), 0n)))
const filled = (ways, wide, rows, k) => range(0, Math.min(k, wide) + 1).map((j) => big(ways.reduce((sum, x, i) => (i <= j ? sum + BigInt(x) * choose(wide - i, j - i) * orders(rows, j - i) : sum), 0n)))

export default {
  rank: 10028,
  title: 'Ways to place rooks under a skyline',
  known: ['Cartesian tree'],
  also: ['periodni', 'rook polynomial of a histogram', 'non-attacking rooks in a histogram', 'count rook placements on a staircase board'],
  level: 'very hard',
  sections: ['dp-advanced', 'binary-trees'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['monotonic stack', 'combinations', 'dynamic programming', 'tree'],
  topics: ['stacks'],
  about: 'A chess board is cut out along a skyline, and no rook sees across a gap. In how many ways can k rooks stand in peace?',

  task: [
    'A chess board is cut out along a skyline. Its columns stand side by side on the ground, and the column at place `i` has `heights[i]` squares, one above the other. A height of 0 leaves a gap down to the ground.',
    'Two rooks in the same column attack each other. Two rooks in the same row attack each other only if the board has all squares of this row between them. If a column between them is too low to reach their row, there is a gap, and they leave each other in peace.',
    'In how many ways can `k` rooks be placed so that no two attack each other? The rooks look alike, so only the chosen squares count. Return the number as its remainder when divided by 1,000,000,007. For `k = 0` that is 1, the empty board.',
  ],
  call: {
    name: 'rookWays',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the columns', min: 0, max: BILLION, least: 1, upTo: 200, most: 6 },
      k: { type: 'int', label: 'Rooks', min: 0, max: 200, most: 6 },
    },
    gives: 'int',
    valid: ({ heights, k }) => (k <= heights.length ? undefined : 'There may be no more rooks than columns.'),
  },
  examples: [
    { in: { heights: [3, 1, 2, 2], k: 3 }, out: 8, why: 'The ground row takes one rook at most. So one stands in the upper two squares of the first column, one in the second row of the last two columns, and one on the ground in one of the two columns that are still free: 2 · 2 · 2.' },
    { in: { heights: [2, 0, 2], k: 2 }, out: 4, why: 'Nothing crosses the gap. Each of the two towers takes one rook, on either of its two squares. Two in one tower would attack each other.' },
    { in: { heights: [1, 1, 1, 1], k: 2 }, out: 0, why: 'A single row without a gap has room for one rook only.' },
  ],
  limits: [
    { is: '1 to 200 columns', so: 'There are far too many ways to try them one after the other. Work with numbers of ways, and use a remainder everywhere.' },
    { is: 'Heights from 0 to 1,000,000,000', so: 'Going from row to row is too slow as well, and so is a table of factorials up to the height.' },
    { is: 'k from 0 to 200, and no more than there are columns', so: 'Each rook needs a column of its own. If there is no room for k rooks, the answer is 0.' },
  ],
  hints: [
    'In one row, how many rooks can stand on squares that hang together? And if some rooks stand higher up over the same columns, how many of these squares are left?',
    'Cut the board at the height of its lowest column. Below the cut lies a full rectangle, above it some smaller skylines that share neither rows nor columns with each other. What does the rectangle have to know about the rooks above it?',
    'Only how many there are: each one has used up one column. So give every piece a table with its ways for 0, 1, 2 … rooks. Pieces side by side are multiplied, and a rectangle turns the table above it into a new one. Which cuts have to wait on a stack?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board, four columns on the ground' } },
    *steps({ heights }) {
      const draw = (say, rooks = [], tone = {}) => ({ say, board: board(heights, rooks, tone) })
      yield draw('The board is cut out along a skyline. Its columns are 3, 1, 2 and 2 squares high.')
      yield draw('These two rooks stand in the same column. They attack each other.', [[0, 0], [0, 2]], { bad: [[0, 0], [2, 0]] })
      yield draw('On the ground no square is missing between these two, so they attack each other as well.', [[0, 0], [3, 0]], { bad: [[2, 0], [2, 3]], pair: [[2, 1], [2, 2]] })
      yield draw('In the second row the low column leaves a gap. These two do not attack each other.', [[0, 1], [3, 1]], { good: [[1, 0], [1, 3]] })
      yield draw('With a third rook on the ground all three are still in peace. That is one way.', [[0, 1], [2, 0], [3, 1]], { good: [[1, 0], [2, 2], [1, 3]] })
      yield draw('Asked for is the number of all ways to place three rooks: 8.')
    },
  },
  hidden: [
    { name: 'No rook at all', in: { heights: [2, 1], k: 0 }, breaks: 'Returning 0 when nothing has to be placed. The empty board is one way.' },
    { name: 'A single tower', in: { heights: [5], k: 1 }, breaks: 'Comparing each column with the one beside it. Here there is none, and the 5 squares make 5 ways.' },
    { name: 'One rook alone', in: { heights: [3, 5, 2, 4], k: 1 }, breaks: 'Counting the rows of a block from the ground. Then the squares below it are counted once more, and there are more than 14.', catches: ['Counts each block down to the ground'] },
    { name: 'A gap between two squares', in: { heights: [1, 0, 1], k: 2 }, breaks: 'Letting rooks see along the whole row. The gap lies between these two, so there is one way.', catches: ['Lets rooks attack each other across a gap'] },
    { name: 'One step', in: { heights: [1, 2], k: 2 }, breaks: 'Giving the rook on the ground both columns. The upper rook has used up the second one, so only the first is free.', catches: ['Uses a column twice'] },
    { name: 'A full square', in: { heights: [3, 3, 3], k: 3 }, breaks: 'Choosing 3 rows and 3 columns and stopping there. Each column can get any of the rows, and that makes 6 ways.', catches: ['Chooses the rows and forgets who gets which', 'Counts the same squares in every order'] },
    { name: 'A staircase full of rooks', in: { heights: [1, 2, 3, 4, 5], k: 5 }, breaks: 'Using a column twice. From the top down each step leaves exactly one free column, so there is one way.', catches: ['Uses a column twice', 'Counts each block down to the ground'] },
    { name: 'No room for three', in: { heights: [1, 1, 3, 1], k: 3 }, breaks: 'Asking a table for an entry that it does not have. Only two rooks find room here, so the answer is 0.' },
    { name: 'Nothing but gaps', in: { heights: [0, 0, 0], k: 1 }, breaks: 'A table that knows only the case without a rook. There is not one square here, so one rook has 0 ways.' },
    { name: 'A tall tower beside a low house', in: { heights: [2, 20, 0, 9], k: 3 }, breaks: 'Mixing up the height of a block with the height of its column. Of the 20 rows only 18 belong to the tower alone.', catches: ['Counts each block down to the ground', 'Lets rooks attack each other across a gap'] },
    { name: 'Largest size, low houses', size: 200, make: (r, n) => ({ heights: r.ints(n, 1, 1000), k: n >> 1 }), breaks: 'Trying the squares one after the other. The number of ways for 100 rooks has more than 300 digits.', catches: ['column-by-column', 'Lets rooks attack each other across a gap', 'Uses a column twice'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Going from row to row. The highest column has nearly a billion of them, and most of these rows look alike.', catches: ['column-by-column', 'row-by-row', 'Uses a column twice'] },
    { name: 'Largest size, steps going down', size: 200, make: 'worst', breaks: 'A table for every row. The steps are 3,000,000 rows high, and each of the 200 rooks needs a column of its own.', catches: ['column-by-column', 'row-by-row', 'Counts each block down to the ground'] },
    { name: 'Largest size, one full rectangle', size: 200, make: (r, n) => ({ heights: Array(n).fill(BILLION), k: n }), want: ({ heights, k }) => Number(orders(heights[0], k)), breaks: 'Forgetting who gets which row. The first column has a billion rows to choose from, the next one less, and so on.', catches: ['column-by-column', 'row-by-row', 'Chooses the rows and forgets who gets which'] },
    { name: 'Largest size, towers with gaps', size: 200, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 ? 0 : BILLION)), k: n >> 1 }), want: ({ k }) => big(BigInt(BILLION) ** BigInt(k)), breaks: 'Taking a row away from the other towers once a rook stands in it. No tower sees another one, so each has all its rows.', catches: ['column-by-column', 'row-by-row', 'Lets rooks attack each other across a gap'] },
  ],
  random: (r, n = r.int(1, 5)) => (n > 8 ? { heights: r.ints(n, 0, BILLION), k: n >> 1 } : { heights: r.ints(n, 0, r.pick([2, 3, 4])), k: r.int(r.chance(0.8) ? Math.min(2, n) : 0, n) }),
  worst: (n) => ({ heights: range(0, n).map((i) => BILLION - 3000000 * i), k: n }),

  approaches: [
    {
      id: 'column-by-column',
      name: 'Try every square, column by column',
      time: 'O(hⁿ)', space: 'O(n)',
      cost: 'A column of height h can stay empty or take a rook on any of its h squares. Ten columns of height 9 have up to 10 billion combinations.',
      idea: [
        'Go through the columns from left to right. Each one stays empty or gets one rook, so two rooks can never share a column.',
        'For the rows, remember in which ones a rook further left still looks this way. In the next column every row that is too high for it is struck off the list: there is a gap now, and nobody sees across it. A new rook may stand in any row that is not on the list.',
      ],
      right: 'A row is on the list exactly when a rook stands in it further left and no gap has come since. That is the rule of the task for two rooks in one row. So each way without an attack is built once, with its columns from left to right, and no other way is built.',
      use: 'For boards of ten or fifteen squares, and to check the quick ways.',
      views: { board: { type: 'grid', label: 'one of the ways, R is a rook' } },
      *steps({ heights, k }) {
        const size = heights.reduce((a, b) => a + b, 0)
        if (size > 16) {
          yield { at: [], say: `With ${size} squares there are too many ways to show them one after the other. Look at the next approach.`, vars: {}, board: board(heights) }
          return big(rowsOf(heights, k))
        }
        yield { at: 'begin', say: 'Begin with the first column. It stays empty, or it gets a rook on one of its squares.', vars: {}, board: board(heights) }
        const all = placements(heights, k)
        let ways = 0
        for (const r of [-1, ...(k ? range(0, heights[0]) : [])]) {
          const mine = all.filter((rooks) => (rooks[0]?.[0] === 0 ? rooks[0][1] : -1) === r), one = mine.at(-1), low = range(1, heights.length).find((c) => heights[c] <= r), free = r >= 0 && low !== undefined
          ways += mine.length
          const count = mine.length ? `That makes ${many(mine.length, 'way')}, one is shown.` : 'For the others there is no room.'
          yield {
            at: r < 0 ? 'skip' : ['place', ...(free ? ['seen'] : [])],
            say: r < 0 ? `The first column stays empty. ${count}` : `A rook in its ${nth(r)} row from below. ${free ? `The ${nth(low)} column is too low for this row, so behind it the row is free again.` : 'Every column reaches this row, so it is taken all along.'} ${count}`,
            vars: { ways },
            board: board(heights, one ?? (r < 0 ? [] : [[0, r]]), one ? { good: one.flatMap(([c, y]) => squares(heights, c, c + 1, y, y + 1)) } : r < 0 ? {} : { bad: squares(heights, 0, 1, r, r + 1) }),
          }
        }
        yield { at: 'end', say: `All choices for the first column together: ${many(ways, 'way')}.`, vars: {}, board: board(heights) }
        return ways
      },
      code: {
        python: `
def rook_ways(heights, k):
    def go(column, seen, left):
        if column == len(heights):
            return 1 if left == 0 else 0
        seen = {row for row in seen if row < heights[column]}      #@ seen
        ways = go(column + 1, seen, left)                          #@ skip
        if left:
            for row in range(heights[column]):
                if row not in seen:
                    ways += go(column + 1, seen | {row}, left - 1)   #@ place
        return ways

    return go(0, set(), k) % 1000000007                            #@ begin end
`,
        js: `
function rookWays(heights, k) {
  function go(column, before, left) {
    if (column === heights.length) return left === 0 ? 1 : 0;
    const seen = new Set([...before].filter((row) => row < heights[column]));   //@ seen
    let ways = go(column + 1, seen, left);                         //@ skip
    if (left) {
      for (let row = 0; row < heights[column]; row++) {
        if (!seen.has(row)) {
          ways += go(column + 1, new Set([...seen, row]), left - 1);   //@ place
        }
      }
    }
    return ways % 1000000007;
  }
  return go(0, new Set(), k);                                      //@ begin end
}
`,
        java: `
import java.util.*;

class Solution {
  static int rookWays(int[] heights, int k) {
    return (int) go(heights, 0, new ArrayList<>(), k);             //@ begin end
  }

  static long go(int[] heights, int column, List<Integer> before, int left) {
    if (column == heights.length) return left == 0 ? 1 : 0;
    List<Integer> seen = new ArrayList<>(before);                  //@ seen
    seen.removeIf(row -> row >= heights[column]);                  //@ seen
    long ways = go(heights, column + 1, seen, left);               //@ skip
    if (left > 0) {
      for (int row = 0; row < heights[column]; row++) {
        if (!seen.contains(row)) {
          seen.add(row);                                           //@ place
          ways += go(heights, column + 1, seen, left - 1);         //@ place
          seen.remove(seen.size() - 1);                            //@ place
        }
      }
    }
    return ways % 1000000007;
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

long long go(const vector<int>& heights, size_t column, const set<int>& before, int left) {
  if (column == heights.size()) return left == 0 ? 1 : 0;
  set<int> seen(before.begin(), before.lower_bound(heights[column]));   //@ seen
  long long ways = go(heights, column + 1, seen, left);            //@ skip
  if (left > 0) {
    for (int row = 0; row < heights[column]; row++) {
      if (!seen.count(row)) {
        set<int> more = seen;                                      //@ place
        more.insert(row);                                          //@ place
        ways += go(heights, column + 1, more, left - 1);           //@ place
      }
    }
  }
  return ways % 1000000007;
}

int rookWays(const vector<int>& heights, int k) {
  return go(heights, 0, {}, k);                                    //@ begin end
}
`,
      },
    },
    {
      id: 'row-by-row',
      name: 'Count from the top, row by row',
      time: 'O(h · n + n²)', space: 'O(n)', growth: false,
      cost: 'Every row costs one walk along the n columns and one along the tables, and all joining together n² at most. With h = 1,000,000,000 rows that is 200 billion steps.',
      idea: [
        'Look at one row. Gaps cut it into stretches, and each stretch takes one rook at most. Stretches of the same row have nothing to do with each other.',
        'Go from the top row down. For each stretch keep a table: in how many ways can 0, 1, 2 … rooks stand on it and on everything above it? Everything above it stands on its own columns, because a column has no holes.',
        'One row further down, stretches that now hang together are joined: if one has 2 ways for one rook and the other 3, there are 6 ways for one in each. Then the new row may get a rook. Each rook above has used up one column, so with 2 rooks above and a stretch of 5 columns there are 3 squares for it.',
      ],
      right: 'The rooks above a stretch stand in different columns, and all of these columns belong to the stretch. So the number of free squares depends only on how many rooks there are, not on where they stand. That is why one number for each count of rooks is enough. In the last row all tables are joined, and that counts each way once.',
      use: 'When the heights are small, up to some thousand rows.',
      views: { board: { type: 'grid', label: 'the board, and the stretch of this row' }, tables: { type: 'grid', look: 'table', label: 'ways for 0, 1, 2 … rooks, for each stretch' } },
      *steps({ heights, k }) {
        const n = heights.length, head = range(0, k + 1).map((j) => `${j} R`)
        const show = (parts) => ({ rows: parts.length ? parts.map(({ ways }) => range(0, k + 1).map((j) => ways[j] ?? 0)) : [range(0, k + 1).map(() => null)], left: parts.length ? parts.map(({ a, b }) => (b - a > 1 ? `col ${a + 1}–${b}` : `col ${a + 1}`)) : ['none'], top: head })
        if (topOf(heights) > TALL) {
          yield { at: [], say: `The highest column has ${topOf(heights)} rows, too many to show one after the other. The next approach takes them in blocks.`, vars: {}, board: board(heights), tables: show([]) }
          return big(rowsOf(heights, k))
        }
        let above = []
        yield { at: 'begin', say: 'Begin with the highest row. Above it there is nothing, so no table either.', vars: {}, board: board(heights), tables: show([]) }
        for (let row = topOf(heights); row > 0; row--) {
          const here = []
          for (let a = 0; a < n; a++) {
            if (heights[a] < row) continue
            let b = a
            while (b < n && heights[b] >= row) b++
            const on = above.filter((p) => p.a >= a && p.a < b), old = on.reduce((w, p) => joined(w, p.ways, k), [1]), wide = b - a
            const ways = range(0, Math.min(k, wide, old.length) + 1).map((j) => ((old[j] ?? 0) + (j ? old[j - 1] * (wide - j + 1) : 0)) % MOD)
            above = above.filter((p) => !on.includes(p))
            here.push({ a, b, ways })
            const j = ways.length - 1
            const sum = j ? `For ${many(j, 'rook')}: ${old[j] ? `${old[j]} higher up + ` : ''}${old[j - 1]} · ${wide - j + 1} with one in this row = ${ways[j]}.` : 'No rook has to be placed, so 1 way is all.'
            yield { at: ['stretch', ...(on.length ? ['join'] : []), ...(j ? ['add'] : [])], say: `${capital(nth(row - 1))} row from below, ${columnsOf(a, b)}.${on.length > 1 ? ` ${on.length} tables are joined.` : ''} ${sum}`, vars: {}, board: board(heights, [], { now: squares(heights, a, b, row - 1, row), kept: squares(heights, a, b, row, topOf(heights)) }), tables: { ...show([...here, ...above]), tone: { now: ways.map((_, i) => [here.length - 1, i]) } } }
            a = b
          }
          above = here
        }
        const ways = above.reduce((w, p) => joined(w, p.ways, k), [1]), answer = ways[k] ?? 0
        yield { at: 'end', say: `${above.length > 1 ? `The ${above.length} stretches on the ground share nothing, so their tables are joined. ` : ''}For ${many(k, 'rook')} that makes ${answer}.`, vars: {}, board: board(heights), tables: { ...show([{ a: 0, b: n, ways }]), tone: { good: [[0, k]] } } }
        return answer
      },
      code: {
        python: `
MOD = 1000000007

def rook_ways(heights, k):
    def join(a, b):
        both = [0] * min(k + 1, len(a) + len(b) - 1)
        for i, x in enumerate(a):
            for j in range(min(len(b), len(both) - i)):
                both[i + j] = (both[i + j] + x * b[j]) % MOD
        return both

    above = []                                                 #@ begin
    for row in range(max(heights), 0, -1):
        here, done, left = [], 0, 0
        while left < len(heights):
            if heights[left] < row:
                left += 1
                continue
            right = left                                       #@ stretch
            while right < len(heights) and heights[right] >= row:   #@ stretch
                right += 1                                     #@ stretch
            ways = [1]                                         #@ stretch
            while done < len(above) and above[done][0] < right:   #@ stretch
                ways = join(ways, above[done][1])              #@ join
                done += 1                                      #@ join
            wide = right - left
            if len(ways) <= min(k, wide):
                ways.append(0)
            for j in range(len(ways) - 1, 0, -1):
                ways[j] = (ways[j] + ways[j - 1] * (wide - j + 1)) % MOD   #@ add
            here.append((left, ways))
            left = right
        above = here

    ways = [1]                                                 #@ end
    for _, part in above:                                      #@ end
        ways = join(ways, part)
    return ways[k] if k < len(ways) else 0                     #@ end
`,
        js: `
const MOD = 1000000007;

// A product of two remainders is too large for a number, so b goes in two halves.
function mul(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function join(a, b, k) {
  const both = new Array(Math.min(k + 1, a.length + b.length - 1)).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length && i + j < both.length; j++) {
      both[i + j] = (both[i + j] + mul(a[i], b[j])) % MOD;
    }
  }
  return both;
}

function rookWays(heights, k) {
  let above = [];                                              //@ begin
  for (let row = Math.max(...heights); row > 0; row--) {
    const here = [];
    let done = 0, left = 0;
    while (left < heights.length) {
      if (heights[left] < row) {
        left++;
        continue;
      }
      let right = left;                                        //@ stretch
      while (right < heights.length && heights[right] >= row) right++;   //@ stretch
      let ways = [1];                                          //@ stretch
      while (done < above.length && above[done].left < right) {   //@ stretch
        ways = join(ways, above[done].ways, k);                //@ join
        done++;                                                //@ join
      }
      const wide = right - left;
      if (ways.length <= Math.min(k, wide)) ways.push(0);
      for (let j = ways.length - 1; j > 0; j--) {
        ways[j] = (ways[j] + mul(ways[j - 1], wide - j + 1)) % MOD;   //@ add
      }
      here.push({ left, ways });
      left = right;
    }
    above = here;
  }

  let ways = [1];                                              //@ end
  for (const part of above) ways = join(ways, part.ways, k);   //@ end
  return k < ways.length ? ways[k] : 0;                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long MOD = 1000000007;

  static long[] join(long[] a, long[] b, int k) {
    long[] both = new long[Math.min(k + 1, a.length + b.length - 1)];
    for (int i = 0; i < a.length; i++) {
      for (int j = 0; j < b.length && i + j < both.length; j++) {
        both[i + j] = (both[i + j] + a[i] * b[j]) % MOD;
      }
    }
    return both;
  }

  static int rookWays(int[] heights, int k) {
    int n = heights.length, top = 0;
    for (int height : heights) top = Math.max(top, height);
    int[] aboveLeft = new int[n], hereLeft = new int[n];
    long[][] above = new long[n][], here = new long[n][];
    int parts = 0;                                             //@ begin
    for (int row = top; row > 0; row--) {
      int found = 0, done = 0, left = 0;
      while (left < n) {
        if (heights[left] < row) {
          left++;
          continue;
        }
        int right = left;                                      //@ stretch
        while (right < n && heights[right] >= row) right++;    //@ stretch
        long[] ways = {1};                                     //@ stretch
        while (done < parts && aboveLeft[done] < right) {      //@ stretch
          ways = join(ways, above[done], k);                   //@ join
          done++;                                              //@ join
        }
        int wide = right - left;
        ways = Arrays.copyOf(ways, Math.min(ways.length, Math.min(k, wide)) + 1);
        for (int j = ways.length - 1; j > 0; j--) {
          ways[j] = (ways[j] + ways[j - 1] * (wide - j + 1)) % MOD;   //@ add
        }
        hereLeft[found] = left;
        here[found++] = ways;
        left = right;
      }
      int[] starts = aboveLeft;
      long[][] tables = above;
      aboveLeft = hereLeft;
      above = here;
      hereLeft = starts;
      here = tables;
      parts = found;
    }

    long[] ways = {1};                                         //@ end
    for (int i = 0; i < parts; i++) ways = join(ways, above[i], k);   //@ end
    return k < ways.length ? (int) ways[k] : 0;                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

const long long MOD = 1000000007;

vector<long long> join(const vector<long long>& a, const vector<long long>& b, int k) {
  vector<long long> both(min(k + 1, (int)(a.size() + b.size()) - 1));
  for (size_t i = 0; i < a.size(); i++) {
    for (size_t j = 0; j < b.size() && i + j < both.size(); j++) {
      both[i + j] = (both[i + j] + a[i] * b[j]) % MOD;
    }
  }
  return both;
}

int rookWays(const vector<int>& heights, int k) {
  int n = heights.size();
  vector<pair<int, vector<long long>>> above;                  //@ begin
  for (int row = *max_element(heights.begin(), heights.end()); row > 0; row--) {
    vector<pair<int, vector<long long>>> here;
    size_t done = 0;
    int left = 0;
    while (left < n) {
      if (heights[left] < row) {
        left++;
        continue;
      }
      int right = left;                                        //@ stretch
      while (right < n && heights[right] >= row) right++;      //@ stretch
      vector<long long> ways = {1};                            //@ stretch
      while (done < above.size() && above[done].first < right) {   //@ stretch
        ways = join(ways, above[done].second, k);              //@ join
        done++;                                                //@ join
      }
      int wide = right - left;
      if ((int)ways.size() <= min(k, wide)) ways.push_back(0);
      for (int j = (int)ways.size() - 1; j > 0; j--) {
        ways[j] = (ways[j] + ways[j - 1] * (wide - j + 1)) % MOD;   //@ add
      }
      here.push_back({left, ways});
      left = right;
    }
    above = here;
  }

  vector<long long> ways = {1};                                //@ end
  for (auto& part : above) ways = join(ways, part.second, k);  //@ end
  return k < (int)ways.size() ? ways[k] : 0;                   //@ end
}
`,
      },
    },
    {
      id: 'blocks-on-a-stack',
      name: 'Fill whole blocks with a stack',
      time: 'O(n · k²)', space: 'O(n²)', growth: false,
      cost: 'Each column opens one block at most, and closing it costs k² / 2 products or fewer. For 200 steps going down and 200 rooks that is 1.4 million in all. The height does not matter.',
      idea: [
        'Rows that look alike are taken together. Between two heights that occur, a stretch is a full rectangle, `wide` columns and `rows` rows without a gap. Put `t` more rooks into it when `i` rooks stand above: they need `t` of the `wide − i` free columns, and the first of these has `rows` rows to choose from, the next one `rows − 1`, and so on.',
        'A stack finds the rectangles. It holds the blocks that are still open, each higher than the one below it, with its width and its table. A column that is higher than the top opens a new block. A lower one closes blocks from the top, because nothing can join them any more.',
        'A closed block is filled down to the next open one, or to the height of the new column. Then its columns and its table join the block on which it stands. At the end the ground closes everything.',
      ],
      right: [
        'Every row of a block is a stretch without a gap, so two rooks in the same row of it always attack each other. That is why its rooks need different rows, and the order rows · (rows − 1) · … counts exactly who gets which. Rooks of different blocks never share a row in which they see each other, only a column can be taken already.',
        'All columns taken above lie within the width of the block. So `wide − i` is the number of free ones, wherever the rooks stand. When a block is closed, everything above it is closed and joined, and its table is complete.',
      ],
      use: 'Always when the heights can be large. The same stack of open blocks finds the largest rectangle under a skyline.',
      views: { board: { type: 'grid', label: 'the board, and the block that is filled' }, blocks: { type: 'grid', look: 'table', label: 'open blocks, and ways for 0, 1, 2 … rooks' } },
      *steps({ heights, k }) {
        const n = heights.length, blocks = [{ high: 0, wide: 0, ways: [1], a: 0 }], top = ['high', 'wide', ...range(0, k + 1).map((j) => `${j} R`)]
        const show = (tone = {}) => ({ rows: [...blocks].reverse().map((b) => [b.high, b.wide, ...range(0, k + 1).map((j) => b.ways[j] ?? 0)]), left: [...blocks].reverse().map((_, i, all) => (i === all.length - 1 ? 'ground' : '')), top, tone })
        const closed = []
        const kept = () => closed.flatMap(([a, b, low, high]) => squares(heights, a, b, low, high))
        yield { at: 'begin', say: 'Only the ground is open, with height 0. No rook stands yet, and that is 1 way.', vars: {}, board: board(heights), blocks: show() }
        function* lower(to, c) {
          while (blocks.at(-1).high > to) {
            const { high, wide, ways, a } = blocks.pop(), floor = Math.max(to, blocks.at(-1).high), rows = high - floor, full = filled(ways, wide, rows, k)
            const fresh = blocks.at(-1).high < floor
            if (fresh) blocks.push({ high: floor, wide: 0, ways: [1], a })
            const below = blocks.at(-1), before = below.ways
            below.wide += wide
            below.ways = joined(before, full, k)
            const j = full.findLastIndex((x) => x)
            const terms = range(0, j + 1).filter((i) => ways[i] && rows >= j - i).map((i) => `${ways[i]}${j > i ? ` · ${choose(wide - i, j - i)} · ${orders(rows, j - i)}` : ''}`)
            const sum = j ? `With ${many(j, 'rook')}, above · columns · rows: ${terms.join(' + ')} = ${full[j]}.` : 'There is no rook to place.'
            yield { at: ['close', ...(fresh ? ['under'] : []), 'give'], say: `${c === undefined ? 'The ground' : `The ${nth(c)} column`} closes a block: ${many(wide, 'column')}, ${many(rows, 'row')}. ${sum}${before.length > 1 ? ' Then the tables are joined.' : ''}`, vars: {}, board: board(heights, [], { now: squares(heights, a, a + wide, floor, high), kept: kept() }), blocks: show({ now: range(0, k + 1).map((i) => [0, i + 2]) }) }
            closed.push([a, a + wide, floor, high])
          }
        }
        for (let c = 0; c < n; c++) {
          const closes = blocks.at(-1).high > heights[c]
          yield* lower(heights[c], c)
          const opens = blocks.at(-1).high < heights[c]
          if (opens) blocks.push({ high: heights[c], wide: 0, ways: [1], a: c })
          blocks.at(-1).wide++
          yield { at: [...(opens ? ['open'] : []), 'wider'], say: opens ? `The ${nth(c)} column is ${heights[c]} high, more than what is open. It opens a new block.` : heights[c] ? `The ${nth(c)} column is ${heights[c]} high, as high as the open block${closes ? ' now' : ''}, so the block gets wider: ${blocks.at(-1).wide} columns.` : `The ${nth(c)} column is a gap. Only the ground is open there.`, vars: {}, board: board(heights, [], { now: squares(heights, c, c + 1, 0, heights[c] || 1), kept: kept() }), blocks: show({ now: [[0, 0], [0, 1]] }) }
        }
        yield* lower(0)
        const ways = blocks[0].ways, answer = ways[k] ?? 0
        yield { at: 'end', say: `Everything is closed. The table of the ground says ${many(answer, 'way')} for ${many(k, 'rook')}.`, vars: {}, board: board(heights, [], { kept: kept() }), blocks: show({ good: [[0, k + 2]] }) }
        return answer
      },
      code: {
        python: `
MOD = 1000000007

def rook_ways(heights, k):
    n = len(heights)
    choose = [[1] * (i + 1) for i in range(n + 1)]
    for i in range(2, n + 1):
        for j in range(1, i):
            choose[i][j] = (choose[i - 1][j - 1] + choose[i - 1][j]) % MOD

    def join(a, b):
        both = [0] * min(k + 1, len(a) + len(b) - 1)
        for i, x in enumerate(a):
            for j in range(min(len(b), len(both) - i)):
                both[i + j] = (both[i + j] + x * b[j]) % MOD
        return both

    def fill(ways, wide, rows):
        orders = [1]
        for t in range(min(k, wide, rows)):
            orders.append(orders[t] * (rows - t) % MOD)
        full = [0] * (min(k, wide) + 1)
        for i, x in enumerate(ways):
            free = choose[wide - i]
            for t in range(min(len(orders), len(full) - i)):
                full[i + t] += x * free[t] % MOD * orders[t]
        return [x % MOD for x in full]

    blocks = [[0, 0, [1]]]                                     #@ begin

    def lower(to):
        while blocks[-1][0] > to:                              #@ close
            high, wide, ways = blocks.pop()                    #@ close
            floor = max(to, blocks[-1][0])                     #@ close
            ways = fill(ways, wide, high - floor)              #@ close
            if blocks[-1][0] < floor:
                blocks.append([floor, 0, [1]])                 #@ under
            blocks[-1][1] += wide                              #@ give
            blocks[-1][2] = join(blocks[-1][2], ways)          #@ give

    for height in heights:
        lower(height)
        if blocks[-1][0] < height:
            blocks.append([height, 0, [1]])                    #@ open
        blocks[-1][1] += 1                                     #@ wider
    lower(0)
    ways = blocks[0][2]                                        #@ end
    return ways[k] if k < len(ways) else 0                     #@ end
`,
        js: `
const MOD = 1000000007;

// A product of two remainders is too large for a number, so b goes in two halves.
function mul(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function join(a, b, k) {
  const both = new Array(Math.min(k + 1, a.length + b.length - 1)).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length && i + j < both.length; j++) {
      both[i + j] = (both[i + j] + mul(a[i], b[j])) % MOD;
    }
  }
  return both;
}

function fill(ways, wide, rows, k, choose) {
  const orders = [1];
  for (let t = 0; t < Math.min(k, wide, rows); t++) orders.push(mul(orders[t], rows - t));
  const full = new Array(Math.min(k, wide) + 1).fill(0);
  for (let i = 0; i < ways.length; i++) {
    const free = choose[wide - i];
    for (let t = 0; t < orders.length && i + t < full.length; t++) {
      full[i + t] = (full[i + t] + mul(mul(ways[i], free[t]), orders[t])) % MOD;
    }
  }
  return full;
}

function rookWays(heights, k) {
  const choose = [[1]];
  for (let i = 1; i <= heights.length; i++) {
    choose.push(new Array(i + 1).fill(1));
    for (let j = 1; j < i; j++) {
      choose[i][j] = (choose[i - 1][j - 1] + choose[i - 1][j]) % MOD;
    }
  }
  const blocks = [{ high: 0, wide: 0, ways: [1] }];            //@ begin

  function lower(to) {
    while (blocks.at(-1).high > to) {                          //@ close
      const { high, wide, ways } = blocks.pop();               //@ close
      const floor = Math.max(to, blocks.at(-1).high);          //@ close
      const full = fill(ways, wide, high - floor, k, choose);  //@ close
      if (blocks.at(-1).high < floor) {
        blocks.push({ high: floor, wide: 0, ways: [1] });      //@ under
      }
      const below = blocks.at(-1);                             //@ give
      below.wide += wide;                                      //@ give
      below.ways = join(below.ways, full, k);                  //@ give
    }
  }

  for (const height of heights) {
    lower(height);
    if (blocks.at(-1).high < height) {
      blocks.push({ high: height, wide: 0, ways: [1] });       //@ open
    }
    blocks.at(-1).wide++;                                      //@ wider
  }
  lower(0);
  const ways = blocks[0].ways;                                 //@ end
  return k < ways.length ? ways[k] : 0;                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long MOD = 1000000007;

  static class Block {
    int high, wide = 0;
    long[] ways = {1};

    Block(int high) {
      this.high = high;
    }
  }

  static long[] join(long[] a, long[] b, int k) {
    long[] both = new long[Math.min(k + 1, a.length + b.length - 1)];
    for (int i = 0; i < a.length; i++) {
      for (int j = 0; j < b.length && i + j < both.length; j++) {
        both[i + j] = (both[i + j] + a[i] * b[j]) % MOD;
      }
    }
    return both;
  }

  static long[] fill(long[] ways, int wide, int rows, int k, long[][] choose) {
    long[] orders = new long[Math.min(Math.min(k, wide), rows) + 1];
    orders[0] = 1;
    for (int t = 1; t < orders.length; t++) {
      orders[t] = orders[t - 1] * (rows - t + 1) % MOD;
    }
    long[] full = new long[Math.min(k, wide) + 1];
    for (int i = 0; i < ways.length; i++) {
      long[] free = choose[wide - i];
      for (int t = 0; t < orders.length && i + t < full.length; t++) {
        full[i + t] = (full[i + t] + ways[i] * free[t] % MOD * orders[t]) % MOD;
      }
    }
    return full;
  }

  static void lower(Deque<Block> blocks, int to, int k, long[][] choose) {
    while (blocks.peek().high > to) {                          //@ close
      Block top = blocks.pop();                                //@ close
      int floor = Math.max(to, blocks.peek().high);            //@ close
      long[] full = fill(top.ways, top.wide, top.high - floor, k, choose);   //@ close
      if (blocks.peek().high < floor) {
        blocks.push(new Block(floor));                         //@ under
      }
      Block below = blocks.peek();                             //@ give
      below.wide += top.wide;                                  //@ give
      below.ways = join(below.ways, full, k);                  //@ give
    }
  }

  static int rookWays(int[] heights, int k) {
    long[][] choose = new long[heights.length + 1][];
    for (int i = 0; i <= heights.length; i++) {
      choose[i] = new long[i + 1];
      choose[i][0] = choose[i][i] = 1;
      for (int j = 1; j < i; j++) {
        choose[i][j] = (choose[i - 1][j - 1] + choose[i - 1][j]) % MOD;
      }
    }
    Deque<Block> blocks = new ArrayDeque<>();                  //@ begin
    blocks.push(new Block(0));                                 //@ begin
    for (int height : heights) {
      lower(blocks, height, k, choose);
      if (blocks.peek().high < height) {
        blocks.push(new Block(height));                        //@ open
      }
      blocks.peek().wide++;                                    //@ wider
    }
    lower(blocks, 0, k, choose);
    long[] ways = blocks.peek().ways;                          //@ end
    return k < ways.length ? (int) ways[k] : 0;                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const long long MOD = 1000000007;
typedef vector<long long> Table;

struct Block {
  int high, wide;
  Table ways;
};

Table join(const Table& a, const Table& b, int k) {
  Table both(min(k + 1, (int)(a.size() + b.size()) - 1));
  for (size_t i = 0; i < a.size(); i++) {
    for (size_t j = 0; j < b.size() && i + j < both.size(); j++) {
      both[i + j] = (both[i + j] + a[i] * b[j]) % MOD;
    }
  }
  return both;
}

Table fillBlock(const Table& ways, int wide, int rows, int k, const vector<Table>& choose) {
  Table orders = {1};
  for (int t = 0; t < min({k, wide, rows}); t++) {
    orders.push_back(orders[t] * (rows - t) % MOD);
  }
  Table full(min(k, wide) + 1);
  for (size_t i = 0; i < ways.size(); i++) {
    const Table& free = choose[wide - i];
    for (size_t t = 0; t < orders.size() && i + t < full.size(); t++) {
      full[i + t] = (full[i + t] + ways[i] * free[t] % MOD * orders[t]) % MOD;
    }
  }
  return full;
}

void lower(vector<Block>& blocks, int to, int k, const vector<Table>& choose) {
  while (blocks.back().high > to) {                            //@ close
    Block top = blocks.back();                                 //@ close
    blocks.pop_back();                                         //@ close
    int floor = max(to, blocks.back().high);                   //@ close
    Table full = fillBlock(top.ways, top.wide, top.high - floor, k, choose);   //@ close
    if (blocks.back().high < floor) {
      blocks.push_back({floor, 0, {1}});                       //@ under
    }
    Block& below = blocks.back();                              //@ give
    below.wide += top.wide;                                    //@ give
    below.ways = join(below.ways, full, k);                    //@ give
  }
}

int rookWays(const vector<int>& heights, int k) {
  int n = heights.size();
  vector<Table> choose(n + 1);
  for (int i = 0; i <= n; i++) {
    choose[i].assign(i + 1, 1);
    for (int j = 1; j < i; j++) {
      choose[i][j] = (choose[i - 1][j - 1] + choose[i - 1][j]) % MOD;
    }
  }
  vector<Block> blocks = {{0, 0, {1}}};                        //@ begin
  for (int height : heights) {
    lower(blocks, height, k, choose);
    if (blocks.back().high < height) {
      blocks.push_back({height, 0, {1}});                      //@ open
    }
    blocks.back().wide++;                                      //@ wider
  }
  lower(blocks, 0, k, choose);
  const Table& ways = blocks[0].ways;                          //@ end
  return k < (int)ways.size() ? ways[k] : 0;                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets rooks attack each other across a gap',
      js: `
function rookWays(heights, k) {
  const MOD = 1000000007;
  const mul = (a, b) => (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
  const ways = [1];
  for (const height of [...heights].sort((a, b) => a - b)) {
    ways.push(0);
    for (let j = ways.length - 1; j > 0; j--) {
      ways[j] = (ways[j] + mul(ways[j - 1], Math.max(0, height - j + 1))) % MOD;
    }
  }
  return ways[k];
}
`,
    },
    { name: 'Uses a column twice', js: variant({ free: 'wide' }) },
    { name: 'Counts each block down to the ground', js: variant({ rows: 'high' }) },
    { name: 'Chooses the rows and forgets who gets which', js: variant({ orders: 'some(rows, t)' }) },
    { name: 'Counts the same squares in every order', js: variant({ end: 'mul(ways[k], all(k, k))' }) },
  ],
  mistakes: [
    { title: 'Letting rooks see across a gap', text: 'For a board without gaps there is a short way: sort the columns by height, and each new rook finds one row less than the one before. Sorting throws away where the gaps are, and here they decide. In the second row of this board two rooks can stand in peace.', wrong: 'Lets rooks attack each other across a gap', shows: { heights: [2, 1, 2], k: 2 } },
    { title: 'Giving away a column twice', text: 'A rook in a block stands over some column, and below it that column is taken. With `i` rooks above, only `wide − i` columns are left for the rectangle, not `wide`.', wrong: 'Uses a column twice', shows: { heights: [1, 2], k: 2 } },
    { title: 'Forgetting who gets which row', text: 'Choosing `t` columns and `t` rows is only half of it. The first column can take any of the chosen rows, the second any of the others. That is a factor of t · (t − 1) · … · 1.', wrong: 'Chooses the rows and forgets who gets which', shows: { heights: [2, 2], k: 2 } },
    { title: 'Counting rows from the ground', text: 'A block begins on top of the one below it. If you take the whole height of the column, the lower rows belong to two blocks, and their squares are counted twice.', wrong: 'Counts each block down to the ground', shows: { heights: [3, 2], k: 1 } },
    { title: 'Dividing remainders', text: 'The number of ways to choose `t` out of a billion rows is a fraction with huge numbers, and a remainder cannot be divided like a number. Here nobody has to divide: the rows come in an order anyway, rows · (rows − 1) · …, and for the columns a triangle of sums is enough.' },
  ],
  questions: [
    { q: 'When exactly do two rooks in the same row attack each other?', a: 'When every column between them is high enough to have a square in this row. One single column that is too low makes a gap, and then they do not. Two in neighbouring columns always attack each other, because nothing lies between them.' },
    { q: 'Is it enough to know how many rooks stand above, and not where?', a: 'Yes, for two reasons. They stand in different columns, so `i` rooks take exactly `i` columns away. And all these columns run through the block below from top to bottom, so it loses `i` whole columns, whichever they are.' },
    { q: 'Where is the tree?', a: 'Each block stands on exactly one other block, and the ground carries them all. That is a tree with the ground as its root. Built with one node for every column, lowest first, it is called a Cartesian tree. The stack walks through it from the leaves to the root without ever storing it.' },
    { q: 'Why does a height of a billion cost nothing?', a: 'A block of `rows` rows is filled in one go. The height only appears as a factor: rows, rows − 1, and so on, at most `k` of them. If there are fewer rows than rooks, one of these factors is 0, and this choice drops out by itself.' },
    { q: 'What changes if a gap does not stop a rook?', a: 'Then only the sizes of the columns matter and not their order. Sort them by height. The j-th rook that is placed finds j − 1 rows taken in its column, because all lower columns lie within its height. One short loop is enough.' },
  ],
  related: ['place-n-queens', 'largest-rectangle-under-a-skyline', 'sum-of-all-stretch-minimums', 'best-smallest-value-for-every-window-size'],
}

// The answer of the last approach, for boards that are too large to be drawn
function rowsOf(heights, k) {
  const blocks = [[0, 0, [1]]]
  for (const [c, to] of [...heights, 0].entries()) {
    while (blocks.at(-1)[0] > to) {
      const [high, wide, ways] = blocks.pop(), floor = Math.max(to, blocks.at(-1)[0])
      if (blocks.at(-1)[0] < floor) blocks.push([floor, 0, [1]])
      blocks.at(-1)[1] += wide
      blocks.at(-1)[2] = joined(blocks.at(-1)[2], filled(ways, wide, high - floor, k), k)
    }
    if (c === heights.length) break
    if (blocks.at(-1)[0] < to) blocks.push([to, 0, [1]])
    blocks.at(-1)[1]++
  }
  return BigInt(blocks[0][2][k] ?? 0)
}

// The last approach with one slip: another number of free columns, rows or orders, or another end
function variant({ free = 'wide - i', rows = 'high - floor', orders = 'all(rows, t)', end = 'ways[k]' }) {
  return `
function rookWays(heights, k) {
  const MOD = 1000000007;
  const mul = (a, b) => (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
  const over = [0, 1];
  for (let t = 2; t <= k; t++) over.push(mul(MOD - Math.floor(MOD / t), over[MOD % t]));
  const all = (rows, t) => { let p = 1; for (let i = 0; i < t; i++) p = mul(p, Math.max(0, rows - i)); return p; };
  const some = (rows, t) => { let p = 1; for (let i = 0; i < t; i++) p = mul(mul(p, Math.max(0, rows - i)), over[i + 1]); return p; };
  const choose = [[1]];
  for (let i = 1; i <= heights.length; i++) {
    choose.push(Array(i + 1).fill(1));
    for (let j = 1; j < i; j++) choose[i][j] = (choose[i - 1][j - 1] + choose[i - 1][j]) % MOD;
  }
  const join = (a, b) => {
    const both = Array(Math.min(k + 1, a.length + b.length - 1)).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => { if (i + j <= k) both[i + j] = (both[i + j] + mul(x, y)) % MOD; }));
    return both;
  };
  const fill = (ways, wide, rows) => {
    const full = Array(Math.min(k, wide) + 1).fill(0);
    const orders = full.map((_, t) => ${orders});
    for (let i = 0; i < ways.length; i++) {
      for (let t = 0; i + t < full.length; t++) {
        full[i + t] = (full[i + t] + mul(mul(ways[i], choose[${free}][t] ?? 0), orders[t])) % MOD;
      }
    }
    return full;
  };
  const blocks = [[0, 0, [1]]];
  const lower = (to) => {
    while (blocks.at(-1)[0] > to) {
      const [high, wide, above] = blocks.pop(), floor = Math.max(to, blocks.at(-1)[0]);
      if (blocks.at(-1)[0] < floor) blocks.push([floor, 0, [1]]);
      const below = blocks.at(-1);
      below[1] += wide;
      below[2] = join(below[2], fill(above, wide, ${rows}));
    }
  };
  for (const height of heights) {
    lower(height);
    if (blocks.at(-1)[0] < height) blocks.push([height, 0, [1]]);
    blocks.at(-1)[1]++;
  }
  lower(0);
  const ways = blocks[0][2];
  return k < ways.length ? ${end} : 0;
}
`
}
