const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const many = (n, one, more = `${one}s`) => (n === 1 ? `1 ${one}` : `${n} ${more}`)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const rowsOf = (a, b) => (a === b ? `row ${a + 1}` : b === a + 1 ? `rows ${a + 1} and ${b + 1}` : `rows ${a + 1} to ${b + 1}`)
const columns = (nuts, a, b) => nuts[0].map((_, c) => sum(nuts.slice(a, b + 1).map((row) => row[c])))

// the pieces of a line that are rich enough, each as short as possible: [[first, last, sum], …]
function walk(line, least) {
  const out = []
  let piece = 0, from = 0
  line.forEach((s, c) => { piece += s; if (piece >= least) { out.push([from, c, piece]); piece = 0; from = c + 1 } })
  return { pieces: out, rest: [from, line.length - 1, piece] }
}
// the best way to cut a line with a table: its worth and the places of the pieces
function bestCut(line, cuts) {
  let lo = 0, hi = Math.floor(sum(line) / (cuts + 1))
  while (lo < hi) { const g = Math.floor((lo + hi + 1) / 2); if (walk(line, g).pieces.length > cuts) lo = g; else hi = g - 1 }
  const ends = lo ? walk(line, lo).pieces.slice(0, cuts + 1) : range(0, cuts + 1).map((c) => [c, c])
  ends.at(-1)[1] = line.length - 1
  return { worth: lo, pieces: ends.map(([a, b]) => [a, b, sum(line.slice(a, b + 1))]) }
}
// neighbours get different colours, like a chess board
const board = (strips) => {
  const tone = { good: [], kept: [] }
  strips.forEach(({ top, end, pieces }, s) => pieces.forEach(([a, b], p) => { for (const r of range(top, end + 1)) for (const c of range(a, b + 1)) tone[(s + p) % 2 ? 'kept' : 'good'].push([r, c]) }))
  return tone
}
const named = (nuts) => ({ rows: nuts, left: nuts.map((_, r) => `${r + 1}`) })
// the name over each piece is its number of nuts
const spans = (pieces) => Object.fromEntries(pieces.map(([a, b, s], i) => [`${s}${' '.repeat(i)}`, [a, b]]))
const block = (top, end, cols) => range(top, end + 1).flatMap((r) => range(0, cols).map((c) => [r, c]))

export default {
  rank: 8014,
  title: 'Cut a grid so the poorest piece is best',
  known: ['binary search on the answer'],
  also: ['maximise the minimum piece of a grid', 'chocolate bar into rows and columns', 'strips first, then pieces'],
  level: 'hard',
  sections: ['matrices', 'greedy'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'greedy', 'matrix'],
  topics: ['searching', 'arrays'],
  about: 'A tray of nut cake is cut into strips, and every strip on its own into pieces. Make the piece with the fewest nuts as good as possible.',

  task: [
    'A tray of cake is marked into squares, and `nuts[r][c]` is the number of nuts on the square in row `r` and column `c`. First you cut it straight across, between two rows, `across` times. That gives `across + 1` strips.',
    'Then you cut each strip into pieces, between two columns, `down` times. Every strip is cut on its own, so the cuts need not meet those of the strip above. Each piece has at least one square.',
    'Return how many nuts the poorest of all pieces can have at best.',
  ],
  call: {
    name: 'poorestPiece',
    takes: {
      nuts: { type: 'int[][]', label: 'Nuts on each square', min: 0, max: 20000, least: 1, upTo: 400, most: 5 },
      across: { type: 'int', label: 'Cuts across the tray', min: 0, max: 399, most: 4 },
      down: { type: 'int', label: 'Cuts down in each strip', min: 0, max: 399, most: 5 },
    },
    gives: 'long',
    valid({ nuts, across, down }) {
      const cols = nuts[0].length
      if (!cols || nuts.some((row) => row.length !== cols)) return 'All rows of the tray need the same number of squares, at least one.'
      if (cols > 400) return 'The tray has at most 400 columns.'
      if (across >= nuts.length) return 'There are not enough rows for so many cuts across.'
      if (down >= cols) return 'There are not enough columns for so many cuts down.'
    },
  },
  examples: [
    { in: { nuts: [[8, 8, 6, 1, 2], [3, 0, 7, 6, 0], [8, 0, 1, 0, 8], [8, 2, 0, 1, 0]], across: 1, down: 2 }, out: 8, why: 'The first row is a strip of its own: 8, 8 and 6 + 1 + 2 = 9. The three other rows together have 19, 2, 8, 7 and 8 in their columns, and that makes pieces of 19, 10 and 15.' },
    { in: { nuts: [[5, 1, 1, 7, 2, 3]], across: 0, down: 2 }, out: 5, why: 'One row and no cut across: 5 + 1 = 6, then 1 + 7 = 8, then 2 + 3 = 5. All 19 nuts would do for 6 in each piece, but no cuts do that.' },
    { in: { nuts: [[4, 0], [0, 4], [3, 3]], across: 2, down: 1 }, out: 0, why: 'Three rows and three strips. In the first one, one of the two squares has no nut.' },
  ],
  limits: [
    { is: '1 to 400 rows and 1 to 400 columns', so: 'The tray can be cut in far more ways than anybody can try. Going through all 160,000 squares some dozen times is fine.' },
    { is: '0 to 20,000 nuts on a square', so: 'All squares together can hold 3.2 billion nuts. That does not fit into 32 bits.' },
    { is: '0 to 399 cuts across, and as many down', so: 'In the end every square can be a piece of its own.' },
  ],
  hints: [
    'Somebody asks for at least 8 nuts in every piece. Can you find out whether that is possible? If 8 works, 7 does too.',
    'Take a single strip first. Walk along its columns and close a piece as soon as it has enough. Why does no other way give more pieces?',
    'For the strips it is the same once more: go down row by row, and cut as soon as the strip gives enough pieces. What do you have to keep while you go down?',
  ],
  asks: {
    views: { nuts: { type: 'grid', label: 'nuts on each square' } },
    *steps({ nuts, across, down }) {
      const even = [{ top: 0, end: 1, ...bestCut(columns(nuts, 0, 1), 2) }, { top: 2, end: 3, ...bestCut(columns(nuts, 2, 3), 2) }], best = [{ top: 0, end: 0, ...bestCut(columns(nuts, 0, 0), 2) }, { top: 1, end: 3, ...bestCut(columns(nuts, 1, 3), 2) }]
      yield { say: 'A tray of cake with four rows and five columns. On every square you see its number of nuts.', vars: { across, down }, nuts: named(nuts) }
      yield { say: 'One cut across makes two strips. Here it lies in the middle, below row 2.', vars: { across, down }, nuts: { ...named(nuts), tone: { good: block(0, 1, 5), kept: block(2, 3, 5) } } }
      yield { say: 'Then two cuts down in each strip, and each strip has its own. That makes six pieces.', vars: { across, down }, nuts: { ...named(nuts), tone: board(even) } }
      yield { say: 'The poorest piece has 2 + 0 + 0 + 1 + 1 + 0 = 4 nuts. Another cut across can do better.', vars: { across, down }, nuts: { ...named(nuts), tone: { bad: block(2, 3, 5).filter(([, c]) => c > 0 && c < 4) } } }
      yield { say: 'With a cut below row 1 no piece has fewer than 8 nuts. More is not possible, so the answer is 8.', vars: { across, down }, nuts: { ...named(nuts), tone: board(best) } }
    },
  },
  hidden: [
    { name: 'One square', in: { nuts: [[7]], across: 0, down: 0 }, breaks: 'Dividing by the number of cuts. There are none, and the whole tray is one piece with 7 nuts.' },
    { name: 'One cut makes two pieces', in: { nuts: [[3, 9]], across: 0, down: 1 }, breaks: 'Taking the cuts for the number of pieces. One cut makes two, and the poorer one has 3 nuts.', catches: ['Takes the cuts for the number of pieces', 'Shares all nuts out evenly'] },
    { name: 'No nuts at all', in: { nuts: [[0, 0, 0], [0, 0, 0]], across: 1, down: 1 }, breaks: 'Closing a piece at every step because 0 is always enough. The answer has to be 0 and not the largest number tried.' },
    { name: 'A rich strip with a single rich square', in: { nuts: [[90, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]], across: 1, down: 2 }, breaks: 'Cutting a strip off as soon as its sum is large enough. Row 1 has 92 nuts, but two of its three pieces get only one.', catches: ['Looks only at the sum of a strip'] },
    { name: 'The last rows are poor', in: { nuts: [[6, 6], [1, 0], [1, 1]], across: 1, down: 1 }, breaks: 'Counting what is left at the end as a strip. After row 1 there are only three nuts for two pieces.', catches: ['Counts the poor rest as a strip'] },
    { name: 'Nuts on a slope', in: { nuts: [[9, 0, 0, 0], [0, 9, 0, 0], [0, 0, 9, 0], [0, 0, 0, 9]], across: 1, down: 1 }, breaks: 'Cutting through the whole tray with the same cut. The two strips have their nuts in different columns.', catches: ['Cuts down through the whole tray'] },
    { name: 'Uneven strips are better', in: { nuts: [[4, 0], [7, 7], [1, 2]], across: 1, down: 1 }, breaks: 'Making the strips equally rich first. 4 nuts against 17 is the fairest cut across, but then row 1 has a piece without nuts.', catches: ['Makes the strips equally rich first', 'Cuts down through the whole tray'] },
    { name: 'Two strips from the same nuts', in: { nuts: [[7, 7], [1, 1], [1, 1]], across: 1, down: 1 }, breaks: 'Forgetting to empty the column sums after a cut across. Then the 7s of row 1 count for the next strip again.', catches: ['Keeps the sums for the next strip'] },
    { name: 'A tray of medium size', size: 24, make: (r, n) => ({ nuts: range(0, n).map(() => r.ints(n, 0, 99)), across: Math.max(1, n >> 3), down: Math.max(1, n >> 2) }), breaks: 'Dividing all nuts by the number of pieces. That would only be right if every cut could be anywhere.', catches: ['Shares all nuts out evenly', 'Cuts down through the whole tray'] },
    { name: 'Largest size, by chance', size: 400, make: 'random', breaks: 'Working out the best cuts for each of the 80,200 strips that are possible.', catches: ['tables', 'Cuts down through the whole tray'] },
    { name: 'Largest size, every square a piece', size: 400, make: (r, n) => ({ nuts: range(0, n).map(() => r.ints(n, 7000, 20000)), across: n - 1, down: n - 1 }), want: ({ nuts }) => nuts.reduce((m, row) => row.reduce((a, b) => Math.min(a, b), m), Infinity), breaks: 'One cut too few or too many. Every square is a piece of its own, and the poorest square is the answer.', catches: ['tables', 'Takes the cuts for the number of pieces'] },
    { name: 'Largest size, the richest tray', size: 400, make: (r, n) => ({ nuts: range(0, n).map(() => Array(n).fill(20000)), across: 0, down: 3 }), want: ({ nuts }) => nuts.length * (nuts.length >> 2) * 20000, breaks: 'Adding up in 32 bits. The tray has 3.2 billion nuts, and a quarter of them lies in one piece.', catches: ['tables'] },
    { name: 'Largest size, mostly empty', size: 400, make: (r, n) => ({ nuts: range(0, n).map((y) => range(0, n).map((x) => ((x * 7 + y * 3) % 11 === 0 ? r.int(1, 20000) : 0))), across: n >> 4, down: n >> 4 }), breaks: 'A search that gets stuck at 0, because most squares are empty. Every piece can still get plenty of nuts.', catches: ['tables', 'Shares all nuts out evenly'] },
  ],
  random(r, n) {
    if (n > 8) return { nuts: range(0, n).map(() => r.ints(n, 0, 20000)), across: Math.max(1, Math.floor(n / 12)), down: Math.max(1, Math.floor(n / 9)) }
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 5), top = r.pick([3, 9])
    return { nuts: range(0, rows).map(() => range(0, cols).map(() => (r.chance(0.2) ? 0 : r.int(0, top)))), across: r.int(0, Math.min(rows - 1, 2)), down: r.int(0, Math.min(cols - 1, 2)) }
  },

  approaches: [
    {
      id: 'tables',
      name: 'Work out every strip, then put strips together',
      time: 'O(r² · b · c²)', space: 'O(r²)',
      growth: false,
      cost: 'r rows, c columns and b cuts down. 400 rows make 80,200 strips, and for each of them a table with b rows is filled, in which every field looks at all columns before it.',
      idea: [
        'Take a strip from one row to another and add its columns up. How to cut such a line of numbers best, a table can tell: the best way to end the third piece at column 5 is the better one among all ways to end the second piece further left.',
        'So each possible strip gets a worth: the nuts of its poorest piece if it is cut well.',
        'Now the same once more with strips. The best way to end the second strip at row 4 tries every row for the cut above it, and takes the worse of what is above and the strip itself.',
      ],
      right: 'The best plan for the rows up to some place consists of a last strip and a plan for the rows above it. If the plan above were not the best one, a better one could take its place without harm. So it is enough to keep the best for every row, and to try each row for the last cut. The same reason holds for the pieces inside a strip.',
      use: 'For small trays, or when a piece is worth something that does not always grow with its size, so that halving is not allowed.',
      views: { nuts: { type: 'grid', label: 'nuts on each square' }, worth: { type: 'grid', label: 'poorest piece of each strip, cut at its best', look: 'table' } },
      *steps({ nuts, across, down }) {
        const rows = nuts.length, cols = nuts[0].length, worth = range(0, rows).map(() => Array(rows).fill(0)), shown = range(0, rows).map(() => Array(rows).fill(''))
        const table = (tone = {}) => ({ rows: shown.map((row) => [...row]), left: range(1, rows + 1).map((r) => `from ${r}`), top: range(1, rows + 1).map((r) => `to ${r}`), tone })
        for (const top of range(0, rows)) {
          let bestOf = []
          for (const end of range(top, rows)) {
            const line = columns(nuts, top, end), { worth: w, pieces } = bestCut(line, down)
            worth[top][end] = w
            shown[top][end] = w
            if (top < 2 || rows < 4) yield { at: ['add', 'strip'], say: `${rowsOf(top, end).replace('r', 'R')} as one strip: the columns have ${and(line)}. ${down ? `Cut into ${down + 1} pieces, the poorest has ${w} at best.` : `Without a cut that is ${w}.`}`, vars: { worth: w }, nuts: { ...named(nuts), tone: board([{ top, end, pieces }]) }, worth: table({ now: [[top, end]] }) }
            else bestOf.push(w)
          }
          if (bestOf.length && top === rows - 1) yield { at: ['add', 'strip'], say: 'All strips that begin further down are worked out in the same way.', vars: {}, nuts: { ...named(nuts), tone: { now: block(2, rows - 1, cols) } }, worth: table({ now: range(2, rows).flatMap((t) => range(t, rows).map((e) => [t, e])) }) }
        }
        let best = [...worth[0]], cutAt = range(0, rows).map((r) => [[0, r]])
        for (const s of range(0, across)) {
          const next = Array(rows).fill(0), how = Array(rows).fill(null)
          for (const row of range(0, rows)) for (const cut of range(0, row)) {
            const w = Math.min(best[cut], worth[cut + 1][row])
            if (cutAt[cut] && (!how[row] || w > next[row])) { next[row] = w; how[row] = [...cutAt[cut], [cut + 1, row]] }
          }
          const row = rows - 1, tried = range(0, row).filter((cut) => cutAt[cut]), last = s === across - 1
          if (last) for (const cut of tried.slice(0, 6)) {
            const w = Math.min(best[cut], worth[cut + 1][row])
            yield { at: 'join', say: `The last strip as ${rowsOf(cut + 1, row)}: it has ${worth[cut + 1][row]}, and above it ${best[cut]} is possible. The poorer of the two counts: ${w}.`, vars: { above: best[cut], last: worth[cut + 1][row], worst: w }, nuts: { ...named(nuts), tone: { kept: block(0, cut, cols), now: block(cut + 1, row, cols) } }, worth: table({ now: [[cut + 1, row]], kept: s ? [] : [[0, cut]] }) }
          }
          best = next
          cutAt = how
        }
        const plan = cutAt[rows - 1]
        yield { at: 'done', say: `The best plan for the whole tray gives every piece ${best[rows - 1]} or more.`, vars: { answer: best[rows - 1] }, nuts: { ...named(nuts), tone: board(plan.map(([top, end]) => ({ top, end, ...bestCut(columns(nuts, top, end), down) }))) }, worth: table({ good: plan }) }
        return best[rows - 1]
      },
      code: {
        python: `
from itertools import accumulate

def poorest_piece(nuts, across, down):
    rows, worth = len(nuts), []
    for top in range(rows):
        sums = [0] * len(nuts[0])
        worth.append([0] * rows)
        for row in range(top, rows):
            sums = [s + x for s, x in zip(sums, nuts[row])]   #@ add
            worth[top][row] = best_cut(sums, down)            #@ strip
    best = worth[0]
    for _ in range(across):
        longer = [0] * rows
        for row in range(rows):
            for cut in range(row):
                worst = min(best[cut], worth[cut + 1][row])   #@ join
                longer[row] = max(longer[row], worst)         #@ join
        best = longer
    return best[-1]                                           #@ done

def best_cut(line, cuts):
    total = list(accumulate(line))
    best = total
    for _ in range(cuts):
        longer = [0] * len(line)
        for end in range(len(line)):
            for cut in range(end):
                worst = min(best[cut], total[end] - total[cut])
                longer[end] = max(longer[end], worst)
        best = longer
    return best[-1]
`,
        js: `
function poorestPiece(nuts, across, down) {
  const rows = nuts.length, cols = nuts[0].length, worth = [];
  for (let top = 0; top < rows; top++) {
    const sums = new Array(cols).fill(0);
    worth.push(new Array(rows).fill(0));
    for (let row = top; row < rows; row++) {
      for (let c = 0; c < cols; c++) sums[c] += nuts[row][c];   //@ add
      worth[top][row] = bestCut(sums, down);                    //@ strip
    }
  }
  let best = worth[0];
  for (let s = 0; s < across; s++) {
    const longer = new Array(rows).fill(0);
    for (let row = 0; row < rows; row++) {
      for (let cut = 0; cut < row; cut++) {
        const worst = Math.min(best[cut], worth[cut + 1][row]);   //@ join
        longer[row] = Math.max(longer[row], worst);             //@ join
      }
    }
    best = longer;
  }
  return best[rows - 1];                                        //@ done
}

function bestCut(line, cuts) {
  const total = [];
  let all = 0;
  for (const x of line) total.push(all += x);
  let best = total;
  for (let p = 0; p < cuts; p++) {
    const longer = new Array(line.length).fill(0);
    for (let end = 0; end < line.length; end++) {
      for (let cut = 0; cut < end; cut++) {
        const worst = Math.min(best[cut], total[end] - total[cut]);
        longer[end] = Math.max(longer[end], worst);
      }
    }
    best = longer;
  }
  return best[line.length - 1];
}
`,
        java: `
class Solution {
  static long poorestPiece(int[][] nuts, int across, int down) {
    int rows = nuts.length, cols = nuts[0].length;
    long[][] worth = new long[rows][rows];
    for (int top = 0; top < rows; top++) {
      long[] sums = new long[cols];
      for (int row = top; row < rows; row++) {
        for (int c = 0; c < cols; c++) sums[c] += nuts[row][c];   //@ add
        worth[top][row] = bestCut(sums, down);                  //@ strip
      }
    }
    long[] best = worth[0];
    for (int s = 0; s < across; s++) {
      long[] longer = new long[rows];
      for (int row = 0; row < rows; row++) {
        for (int cut = 0; cut < row; cut++) {
          long worst = Math.min(best[cut], worth[cut + 1][row]);   //@ join
          longer[row] = Math.max(longer[row], worst);           //@ join
        }
      }
      best = longer;
    }
    return best[rows - 1];                                      //@ done
  }

  static long bestCut(long[] line, int cuts) {
    int n = line.length;
    long[] total = line.clone();
    for (int i = 1; i < n; i++) total[i] += total[i - 1];
    long[] best = total;
    for (int p = 0; p < cuts; p++) {
      long[] longer = new long[n];
      for (int end = 0; end < n; end++) {
        for (int cut = 0; cut < end; cut++) {
          long worst = Math.min(best[cut], total[end] - total[cut]);
          longer[end] = Math.max(longer[end], worst);
        }
      }
      best = longer;
    }
    return best[n - 1];
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestCut(const vector<long long>& line, int cuts) {
  int n = line.size();
  vector<long long> total = line;
  for (int i = 1; i < n; i++) total[i] += total[i - 1];
  vector<long long> best = total;
  for (int p = 0; p < cuts; p++) {
    vector<long long> longer(n, 0);
    for (int end = 0; end < n; end++) {
      for (int cut = 0; cut < end; cut++) {
        long long worst = min(best[cut], total[end] - total[cut]);
        longer[end] = max(longer[end], worst);
      }
    }
    best = longer;
  }
  return best[n - 1];
}

long long poorestPiece(const vector<vector<int>>& nuts, int across, int down) {
  int rows = nuts.size(), cols = nuts[0].size();
  vector<vector<long long>> worth(rows, vector<long long>(rows, 0));
  for (int top = 0; top < rows; top++) {
    vector<long long> sums(cols, 0);
    for (int row = top; row < rows; row++) {
      for (int c = 0; c < cols; c++) sums[c] += nuts[row][c];   //@ add
      worth[top][row] = bestCut(sums, down);                    //@ strip
    }
  }
  vector<long long> best = worth[0];
  for (int s = 0; s < across; s++) {
    vector<long long> longer(rows, 0);
    for (int row = 0; row < rows; row++) {
      for (int cut = 0; cut < row; cut++) {
        long long worst = min(best[cut], worth[cut + 1][row]);   //@ join
        longer[row] = max(longer[row], worst);                  //@ join
      }
    }
    best = longer;
  }
  return best[rows - 1];                                        //@ done
}
`,
      },
    },
    {
      id: 'guess-and-cut-early',
      name: 'Guess the poorest piece and cut as early as you can',
      time: 'O(r · c · log S)', space: 'O(c)',
      growth: false,
      cost: 'S is the number of all nuts. 32 guesses are enough for 3.2 billion, and each one looks at every square once and at the column sums once per row. 160,000 squares make 10 million steps.',
      idea: [
        'Guess a number, say 8, and ask: can every piece have 8 nuts or more? Then there is nothing left to weigh up. A piece is done as soon as it has 8, and more would only be missing elsewhere.',
        'Go down the tray row by row and keep the sum of each column since the last cut across. After every row walk along these sums and close a piece whenever it has enough.',
        'As soon as that gives `down + 1` pieces, the strip is done as well. Cut it off, set all sums to 0 and go on. If you get `across + 1` strips, the guess is possible.',
      ],
      right: 'Compare the early cuts with any other plan that reaches the guess. In a strip the first early piece ends no later than its first piece, so the second one begins no later and ends no later too, and so on. That gives at least as many pieces. With the strips it is the same: an early strip needs no more rows than any other that begins at the same place or above it. What is left at the end joins the last piece or the last strip and does no harm. And whoever gets 8 everywhere also gets 7, so the guesses may be halved.',
      use: 'Whenever the worst part is to be as good as possible and the parts lie next to each other. The guess turns a hard choice into “stop as soon as it is enough”.',
      views: { range: { type: 'line', label: 'nuts in the poorest piece' }, nuts: { type: 'grid', label: 'nuts on each square' }, sums: { type: 'row', label: 'the strip so far, column by column', index: false } },
      *steps({ nuts, across, down }) {
        const rows = nuts.length, cols = nuts[0].length, all = sum(nuts.map(sum)), count = (across + 1) * (down + 1), none = Array(cols).fill('')
        let lo = 0, hi = Math.floor(all / count), round = 0
        const scale = { from: 0, to: Math.max(1, hi) }
        const line = (more = {}) => ({ ...scale, points: [...new Set([lo, hi])], at: lo === hi ? { lo } : { lo, hi }, span: { open: [lo, hi] }, ...more })
        yield { at: 'begin', say: `All ${all} nuts for ${many(count, 'piece')}: the poorest cannot have more than ${hi}.`, vars: { lo, hi }, range: line(), nuts: named(nuts), sums: { cells: none } }
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), strips = [], detail = round++ < 2
          yield { at: 'guess', say: `${detail ? `Can every piece have ${guess}? ${round === 1 ? 'Go down row by row and cut as early as possible.' : 'Begin again at row 1.'}` : `Now try ${guess} nuts for every piece.`}`, vars: { guess, strips: 0 }, range: line({ points: [...new Set([lo, guess, hi])], at: { guess }, tone: { now: [guess] } }), nuts: { ...named(nuts), tone: {} }, sums: { cells: none, tone: {}, span: {} } }
          let top = 0
          for (const r of range(0, rows)) {
            const line = columns(nuts, top, r), { pieces } = walk(line, guess), ok = pieces.length > down
            const drawn = { cells: line, span: spans(pieces), tone: { [ok ? 'good' : 'now']: pieces.flatMap(([a, b]) => range(a, b + 1)) } }
            if (ok) {
              const cut = pieces.slice(0, down + 1).map((p) => [...p])
              cut.at(-1)[1] = cols - 1
              strips.push({ top, end: r, pieces: cut })
              const extra = strips.length > across + 1
              yield { at: ['add', 'walk', 'piece', 'strip'], say: `${rowsOf(top, r).replace('r', 'R')}: pieces with ${and(pieces.map(([, , s]) => s))} ${pieces.length === down + 1 ? 'are' : `are ${pieces.length}, more than`} the ${many(down + 1, 'piece')} needed. ${extra ? 'One strip more than needed.' : `Strip ${strips.length} is done.`}`.replace('are the 1 piece needed', 'is the 1 piece needed'), vars: { guess, strips: strips.length }, nuts: { ...named(nuts), tone: board(strips) }, sums: drawn }
              top = r + 1
            } else if (detail) yield { at: pieces.length ? ['add', 'walk', 'piece'] : ['add', 'walk'], say: `${rowsOf(top, r).replace('r', 'R')}: ${pieces.length ? `${many(pieces.length, 'piece')} with ${and(pieces.map(([, , s]) => s))}, but ${down + 1} are needed.` : `not one piece has ${guess}.`} ${r < rows - 1 ? 'Take the next row as well.' : 'There is no further row.'}`, vars: { guess, strips: strips.length }, nuts: { ...named(nuts), tone: { ...board(strips), now: block(top, r, cols) } }, sums: drawn }
          }
          const ok = strips.length > across
          if (ok) lo = guess; else hi = guess - 1
          const full = strips.slice(0, across + 1).map((s) => ({ ...s }))
          if (ok) full.at(-1).end = rows - 1
          yield { at: ok ? 'yes' : 'no', say: ok ? `${many(strips.length, 'strip')} of ${across + 1} needed${top < rows && strips.length === across + 1 ? `, and ${rowsOf(top, rows - 1)} ${top === rows - 1 ? 'joins' : 'join'} the last one` : ''}. So ${guess} is possible, and lo goes up.` : `Only ${many(strips.length, 'strip')}, but ${across + 1} are needed. So ${guess} is too much, and hi comes down to ${hi}.`.replace('Only 0 strips', 'Not a single strip'), vars: { guess, strips: strips.length, lo, hi }, range: line({ points: [...new Set([lo, hi, guess])], tone: ok ? { good: [guess] } : { bad: [guess] } }), nuts: { ...named(nuts), tone: ok ? board(full) : { ...board(strips), bad: top < rows ? block(top, rows - 1, cols) : [] } }, sums: { cells: none, tone: {}, span: {} } }
        }
        yield { at: 'done', say: `lo and hi have met. Every piece can have ${lo}${lo ? ' or more' : ''}, and not more than that is possible for all.`, vars: { lo, hi }, range: line({ points: [lo], at: { lo }, tone: { good: [lo] }, span: {} }) }
        return lo
      },
      code: {
        python: `
def poorest_piece(nuts, across, down):
    total = sum(map(sum, nuts))                        #@ begin
    lo, hi = 0, total // ((across + 1) * (down + 1))   #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                     #@ guess
        if can_cut(nuts, across, down, guess):
            lo = guess                                 #@ yes
        else:
            hi = guess - 1                             #@ no
    return lo                                          #@ done

def can_cut(nuts, across, down, guess):
    strips, sums = 0, [0] * len(nuts[0])
    for row in nuts:
        sums = [s + x for s, x in zip(sums, row)]      #@ add
        pieces = piece = 0
        for s in sums:
            piece += s                                 #@ walk
            if piece >= guess:
                pieces += 1                            #@ piece
                piece = 0                              #@ piece
        if pieces > down:
            strips += 1                                #@ strip
            sums = [0] * len(sums)                     #@ strip
    return strips > across
`,
        js: `
function poorestPiece(nuts, across, down) {
  let total = 0;
  for (const row of nuts) for (const x of row) total += x;   //@ begin
  let lo = 0, hi = Math.floor(total / ((across + 1) * (down + 1)));   //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);       //@ guess
    if (canCut(nuts, across, down, guess)) lo = guess;   //@ yes
    else hi = guess - 1;                               //@ no
  }
  return lo;                                           //@ done
}

function canCut(nuts, across, down, guess) {
  const cols = nuts[0].length, sums = new Array(cols).fill(0);
  let strips = 0;
  for (const row of nuts) {
    let pieces = 0, piece = 0;
    for (let c = 0; c < cols; c++) {
      sums[c] += row[c];                               //@ add
      piece += sums[c];                                //@ walk
      if (piece >= guess) {
        pieces++;                                      //@ piece
        piece = 0;                                     //@ piece
      }
    }
    if (pieces > down) {
      strips++;                                        //@ strip
      sums.fill(0);                                    //@ strip
    }
  }
  return strips > across;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long poorestPiece(int[][] nuts, int across, int down) {
    long total = 0;
    for (int[] row : nuts) for (int x : row) total += x;   //@ begin
    long lo = 0, hi = total / ((long) (across + 1) * (down + 1));   //@ begin
    while (lo < hi) {
      long guess = (lo + hi + 1) / 2;                  //@ guess
      if (canCut(nuts, across, down, guess)) lo = guess;   //@ yes
      else hi = guess - 1;                             //@ no
    }
    return lo;                                         //@ done
  }

  static boolean canCut(int[][] nuts, int across, int down, long guess) {
    long[] sums = new long[nuts[0].length];
    int strips = 0;
    for (int[] row : nuts) {
      int pieces = 0;
      long piece = 0;
      for (int c = 0; c < row.length; c++) {
        sums[c] += row[c];                             //@ add
        piece += sums[c];                              //@ walk
        if (piece >= guess) {
          pieces++;                                    //@ piece
          piece = 0;                                   //@ piece
        }
      }
      if (pieces > down) {
        strips++;                                      //@ strip
        Arrays.fill(sums, 0);                          //@ strip
      }
    }
    return strips > across;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canCut(const vector<vector<int>>& nuts, int across, int down, long long guess) {
  vector<long long> sums(nuts[0].size(), 0);
  int strips = 0;
  for (const vector<int>& row : nuts) {
    int pieces = 0;
    long long piece = 0;
    for (size_t c = 0; c < row.size(); c++) {
      sums[c] += row[c];                               //@ add
      piece += sums[c];                                //@ walk
      if (piece >= guess) {
        pieces++;                                      //@ piece
        piece = 0;                                     //@ piece
      }
    }
    if (pieces > down) {
      strips++;                                        //@ strip
      fill(sums.begin(), sums.end(), 0);               //@ strip
    }
  }
  return strips > across;
}

long long poorestPiece(const vector<vector<int>>& nuts, int across, int down) {
  long long total = 0;
  for (const vector<int>& row : nuts) for (int x : row) total += x;   //@ begin
  long long lo = 0, hi = total / ((long long)(across + 1) * (down + 1));   //@ begin
  while (lo < hi) {
    long long guess = (lo + hi + 1) / 2;               //@ guess
    if (canCut(nuts, across, down, guess)) lo = guess;   //@ yes
    else hi = guess - 1;                               //@ no
  }
  return lo;                                           //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Makes the strips equally rich first',
      js: `
function poorestPiece(nuts, across, down) {
  const count = (line, least) => { let n = 0, s = 0; for (const x of line) { s += x; if (s >= least) { n++; s = 0; } } return n; };
  const best = (line, cuts) => {
    let lo = 0, hi = line.reduce((a, b) => a + b, 0);
    while (lo < hi) { const g = Math.floor((lo + hi + 1) / 2); if (count(line, g) > cuts) lo = g; else hi = g - 1; }
    return lo;
  };
  const totals = nuts.map((row) => row.reduce((a, b) => a + b, 0)), rich = best(totals, across);
  let sums = nuts[0].map(() => 0), sum = 0, strips = 0, answer = Infinity;
  for (let r = 0; r < nuts.length; r++) {
    sums = sums.map((s, c) => s + nuts[r][c]);
    sum += totals[r];
    if (sum >= rich && strips < across && r < nuts.length - 1) { answer = Math.min(answer, best(sums, down)); sums = sums.map(() => 0); sum = 0; strips++; }
  }
  return Math.min(answer, best(sums, down));
}
`,
    },
    {
      name: 'Cuts down through the whole tray',
      js: `
function poorestPiece(nuts, across, down) {
  const ends = (line, cuts) => {
    const walk = (least) => { const out = []; let s = 0; line.forEach((x, i) => { s += x; if (s >= least) { out.push(i); s = 0; } }); return out; };
    let lo = 0, hi = line.reduce((a, b) => a + b, 0);
    while (lo < hi) { const g = Math.floor((lo + hi + 1) / 2); if (walk(g).length > cuts) lo = g; else hi = g - 1; }
    return [...walk(lo).slice(0, cuts), line.length - 1];
  };
  const rows = ends(nuts.map((row) => row.reduce((a, b) => a + b, 0)), across);
  const cols = ends(nuts[0].map((_, c) => nuts.reduce((s, row) => s + row[c], 0)), down);
  let answer = Infinity, top = 0;
  for (const end of rows) {
    let left = 0;
    for (const right of cols) {
      let piece = 0;
      for (let r = top; r <= end; r++) for (let c = left; c <= right; c++) piece += nuts[r][c];
      answer = Math.min(answer, piece);
      left = right + 1;
    }
    top = end + 1;
  }
  return answer;
}
`,
    },
    {
      name: 'Shares all nuts out evenly',
      js: `
function poorestPiece(nuts, across, down) {
  let total = 0;
  for (const row of nuts) for (const x of row) total += x;
  return Math.floor(total / ((across + 1) * (down + 1)));
}
`,
    },
    {
      name: 'Looks only at the sum of a strip',
      js: `
function poorestPiece(nuts, across, down) {
  let total = 0;
  for (const row of nuts) for (const x of row) total += x;
  let lo = 0, hi = Math.floor(total / ((across + 1) * (down + 1)));
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let strips = 0, strip = 0;
    for (const row of nuts) {
      for (const x of row) strip += x;
      if (strip >= guess * (down + 1)) { strips++; strip = 0; }
    }
    if (strips > across) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Takes the cuts for the number of pieces',
      js: `
function poorestPiece(nuts, across, down) {
  const cols = nuts[0].length;
  let total = 0;
  for (const row of nuts) for (const x of row) total += x;
  let lo = 0, hi = total;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let strips = 0, sums = new Array(cols).fill(0);
    for (const row of nuts) {
      let pieces = 0, piece = 0;
      for (let c = 0; c < cols; c++) {
        sums[c] += row[c];
        piece += sums[c];
        if (piece >= guess) { pieces++; piece = 0; }
      }
      if (pieces >= down) { strips++; sums = new Array(cols).fill(0); }
    }
    if (strips >= across) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Counts the poor rest as a strip',
      js: `
function poorestPiece(nuts, across, down) {
  const cols = nuts[0].length;
  let total = 0;
  for (const row of nuts) for (const x of row) total += x;
  let lo = 0, hi = Math.floor(total / ((across + 1) * (down + 1)));
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let strips = 0, sums = new Array(cols).fill(0), rest = 0;
    for (const row of nuts) {
      let pieces = 0, piece = 0;
      rest++;
      for (let c = 0; c < cols; c++) {
        sums[c] += row[c];
        piece += sums[c];
        if (piece >= guess) { pieces++; piece = 0; }
      }
      if (pieces > down) { strips++; rest = 0; sums = new Array(cols).fill(0); }
    }
    if (rest) strips++;
    if (strips > across) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Keeps the sums for the next strip',
      js: `
function poorestPiece(nuts, across, down) {
  const cols = nuts[0].length;
  let total = 0;
  for (const row of nuts) for (const x of row) total += x;
  let lo = 0, hi = Math.floor(total / ((across + 1) * (down + 1)));
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2), sums = new Array(cols).fill(0);
    let strips = 0;
    for (const row of nuts) {
      let pieces = 0, piece = 0;
      for (let c = 0; c < cols; c++) {
        sums[c] += row[c];
        piece += sums[c];
        if (piece >= guess) { pieces++; piece = 0; }
      }
      if (pieces > down) strips++;
    }
    if (strips > across) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Making the strips equally rich first', text: 'How good a strip is depends on where its nuts lie, and not only on how many there are. A strip with fewer nuts can be the better one if they are spread well. So the cuts across and the cuts down belong together.', wrong: 'Makes the strips equally rich first', shows: { nuts: [[8, 8, 6, 1, 2], [3, 0, 7, 6, 0], [8, 0, 1, 0, 8], [8, 2, 0, 1, 0]], across: 1, down: 2 } },
    { title: 'Cutting down through the whole tray', text: 'Only the cuts across go through everything. Afterwards every strip is a cake of its own, with cuts where they suit it best.', wrong: 'Cuts down through the whole tray', shows: { nuts: [[9, 0, 0, 0], [0, 9, 0, 0], [0, 0, 9, 0], [0, 0, 0, 9]], across: 1, down: 1 } },
    { title: 'Asking only for the sum of a strip', text: 'A strip with 92 nuts is no good for three pieces of 8 if 90 of them lie on one square. After each row the pieces have to be counted again.', wrong: 'Looks only at the sum of a strip', shows: { nuts: [[90, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]], across: 1, down: 2 } },
    { title: 'Counting the rest at the end', text: 'What is left after the last cut has too few nuts, otherwise it would have been a strip itself. It joins the strip above and must not be counted.', wrong: 'Counts the poor rest as a strip', shows: { nuts: [[6, 6], [1, 0], [1, 1]], across: 1, down: 1 } },
    { title: 'Not emptying the sums', text: 'After a cut across the next strip begins with nothing. If the sums stay, the same nuts are counted for two strips.', wrong: 'Keeps the sums for the next strip', shows: { nuts: [[7, 7], [1, 1], [1, 1]], across: 1, down: 1 } },
  ],
  questions: [
    { q: 'Why is it right to cut as early as possible?', a: 'A piece that has enough gains nothing from another column, but the next piece can use it. So an early cut never takes anything away from the pieces that are still to come.' },
    { q: 'Why add the columns up instead of walking through the strip again?', a: 'A strip of 300 rows would be read 300 times while it grows. With one sum per column, a new row costs one addition per column, and the walk along the sums is as short as for a single row.' },
    { q: 'Would it be the same to cut down first?', a: 'No. Then the long strips would run from top to bottom, and each would be cut across on its own. The pieces that are possible are others. If that is asked for, swap rows and columns of the grid.' },
    { q: 'What if the largest piece should be as small as possible?', a: 'Turn the rule around: go on with a piece as long as it stays at or below the guess, and begin a new one when it would get too large. The guess is possible if no more pieces and strips are needed than allowed.' },
    { q: 'What if all cuts go through the whole tray?', a: 'Then the strips influence each other, and early cuts are no longer safe. For many rows and columns nobody knows a quick way to find the best cuts.' },
  ],
  related: ['split-a-list-so-the-largest-part-is-small', 'sums-of-rectangles-in-a-grid', 'raise-the-weakest-place-with-k-new-lamps', 'largest-distance-between-k-places'],
}
