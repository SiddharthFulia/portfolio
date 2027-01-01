const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const num = (x) => (x < 0 ? `−${-x}` : `${x}`)
const cols = (a, b) => (a === b ? `column ${a}` : `columns ${a} to ${b}`)
const rowsOf = (a, b) => (a === b ? `row ${a}` : `rows ${a} to ${b}`)
const up = (t) => t[0].toUpperCase() + t.slice(1)
const named = (grid) => ({ rows: grid, left: grid.map((_, r) => `row ${r}`), top: grid[0].map((_, c) => c) })
// the best stretch of a list: [total, first place, last place], and what is carried at each place
const bestStretch = (list) => {
  let best = [-Infinity, 0, 0], from = 0, sum = 0
  const carry = list.map((x, i) => { if (i && sum > 0) sum += x; else { sum = x; from = i } if (sum > best[0]) best = [sum, from, i]; return sum })
  return [best, carry]
}

export default {
  rank: 570,
  title: 'Rectangle with the largest sum',
  known: ["Kadane's algorithm"],
  also: ['maximum sum submatrix', 'max sum rectangle in a 2D matrix', 'maximum subarray in two dimensions', 'two-dimensional Kadane'],
  level: 'hard',
  sections: ['dp-grids'],
  tags: ['matrix', 'dynamic programming', 'prefix sums'],
  topics: ['arrays'],
  about: 'Every square of a wood brings a gain or a loss. Which rectangle of squares is worth the most in total?',

  task: [
    'A truffle hunter wants to rent a piece of a wood. The wood is divided into squares, and `gain[r][c]` says what the square in row `r` and column `c` brings: the truffles found there minus the rent. Where few truffles grow the number is negative.',
    'Only rectangles can be rented, with sides along the rows and columns. All squares inside belong to it, the bad ones as well.',
    'Return the largest total that a rectangle can have. At least one square has to be rented, so if all squares bring a loss, the answer is negative.',
  ],
  call: {
    name: 'bestRent',
    takes: { gain: { type: 'int[][]', label: 'Gain of each square, row by row', min: -99, max: 99, least: 1, upTo: 120, most: 5 } },
    gives: 'int',
    valid({ gain }) {
      if (!gain[0].length || gain.some((row) => row.length !== gain[0].length)) return 'Gain: all rows need the same number of squares, at least one.'
      if (gain[0].length > 120) return 'Gain: at most 120 squares in a row.'
    },
  },
  examples: [
    { in: { gain: [[2, -4, 1, -3, 2], [-3, 5, -1, 4, -6], [1, 3, 4, -2, -5], [-4, -6, 2, 3, 1]] }, out: 13, why: 'Rows 1 and 2, columns 1 to 3: 5 − 1 + 4 + 3 + 4 − 2 = 13. Two squares in it make a loss, but no rectangle without them is worth more.' },
    { in: { gain: [[-4, -2], [-7, -3]] }, out: -2, why: 'Every square makes a loss. The best that can be done is to rent only the one with the smallest loss.' },
    { in: { gain: [[3, 1], [0, 6], [2, 4]] }, out: 16, why: 'No square makes a loss, so the whole wood is rented.' },
  ],
  limits: [
    { is: '1 to 120 rows and 1 to 120 columns', so: 'Such a wood has more than 50 million rectangles. With 1,000 rows and columns there would be 250 billion.' },
    { is: 'Each number between -99 and 99', so: 'Without negative numbers the whole wood would always win. The losses make it a question.' },
  ],
  hints: [
    'How would you solve it if the wood had only one row?',
    'Suppose somebody tells you the first and the last row of the best rectangle. What is left to decide, and which numbers do you need for that?',
    'For fixed rows every column goes in with all its squares or not at all. So one number per column is enough. How do these numbers change when the last row moves down by one?',
  ],
  asks: {
    views: { gain: { type: 'grid', label: 'gain of each square' } },
    *steps({ gain }) {
      const draw = (say, tone = {}) => ({ say, gain: { ...named(gain), tone } })
      yield draw('A wood with 4 rows and 5 columns. A square with a negative number costs more than it brings.', { bad: block(0, 0, 3, 4).filter(([r, c]) => gain[r][c] < 0) })
      yield draw('One rectangle can be rented, for example this one: 3 + 4 + (−6) + 2 = 3.', { pair: block(2, 1, 3, 2) })
      yield draw('Picking only the good squares is not possible. They do not form a rectangle.', { bad: [[1, 1], [1, 3], [2, 1], [2, 2]] })
      yield draw('Taking in the two bad squares between them pays off: 5 − 1 + 4 + 3 + 4 − 2 = 13.', { good: block(1, 1, 2, 3) })
      yield draw('One row more would add −6 + 2 + 3 = −1. No rectangle has more than 13, so that is the answer.', { good: block(1, 1, 2, 3), bad: block(3, 1, 3, 3) })
    },
  },
  cases: [
    { name: 'One square with a loss', in: { gain: [[-8]] } },
    { name: 'A single row', in: { gain: [[4, -6, 5, -1, 3]] } },
    { name: 'A single column', in: { gain: [[2], [-5], [7], [1], [-3]] } },
    { name: 'All squares alike and bad', in: { gain: [[-5, -5], [-5, -5]] } },
    { name: 'All zeros', in: { gain: [[0, 0], [0, 0]] } },
    { name: 'One very good square', in: { gain: [[-9, -9, -9], [-9, 99, -9], [-9, -9, -9]] } },
    { name: 'A bad square in the middle', in: { gain: [[6, 6, 6], [6, -20, 6], [6, 6, 6]] } },
    { name: 'The best one is a high column', in: { gain: [[3, -8, 1], [4, -8, 1], [5, -9, -4]] } },
    { name: 'Two good corners far apart', in: { gain: [[9, 1, -7], [1, -9, 1], [-7, 1, 8]] } },
    { name: 'The best one lies at the lower right', in: { gain: [[1, -9, 2, -9], [-9, -9, -9, 3], [2, -9, 7, 6], [-9, 4, 5, -1]] } },
  ],
  large: [20, 120],
  random(r, n) {
    const rows = n ?? r.int(1, 4), wide = n ?? r.int(1, 5), high = n ? 99 : 9
    return { gain: r.list(rows, () => r.ints(wide, -high, high)) }
  },
  worst: (n) => ({ gain: range(0, n).map((r) => range(0, n).map((c) => ((r * 37 + c * 53 + r * c) % 199) - 99)) }),

  approaches: [
    {
      id: 'every-rectangle',
      name: 'Try every rectangle',
      time: 'O(r² · c²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: about r² / 2 pairs of rows times c² / 2 pairs of columns. Each rectangle costs four looks into the table of totals.',
      idea: [
        'A rectangle is given by its first and last row and its first and last column. Go through all possibilities and keep the largest total.',
        'Adding up the squares of each rectangle again and again would make it even slower. So prepare a table once: an entry holds the total of everything above and to the left of a point. With four entries you get the total of any rectangle, as explained in “Sums of rectangles in a grid”.',
      ],
      right: 'Four numbers describe a rectangle, and all combinations of them are tried. The table gives the exact total of each one. So the largest total among them is the answer, even if all are negative, because the search begins with the total of a real square.',
      use: 'For small grids, or to check a faster solution. Doubling both sides makes it sixteen times as slow.',
      views: { gain: { type: 'grid', label: 'gain of each square' } },
      *steps({ gain }) {
        const rows = gain.length, wide = gain[0].length, sum = (t, l, b, r) => block(t, l, b, r).reduce((s, [y, x]) => s + gain[y][x], 0)
        let best = gain[0][0], top = [0, 0, 0, 0], tried = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { best: num(best), tried }, gain: { ...named(gain), tone } })
        yield draw('totals', `Prepare the table of totals. The best so far is the first square alone, ${num(best)}.`, { good: [[0, 0]] })
        for (let t = 0; t < rows; t++) for (let l = 0; l < wide; l++) {
          let mine = [-Infinity]
          for (let b = t; b < rows; b++) for (let r = l; r < wide; r++) { tried++; const s = sum(t, l, b, r); if (s > mine[0]) mine = [s, t, l, b, r] }
          const [s, ...q] = mine, n = (rows - t) * (wide - l), better = s > best, old = best
          if (better) { best = s; top = q }
          yield draw(better ? ['try', 'best'] : 'try', `${n === 1 ? `Only the last square is left. Alone it brings ${num(s)}.` : `${n} rectangles begin at row ${t}, column ${l}. The best of them ends at row ${q[2]}, column ${q[3]} and brings ${num(s)}.`} ${better ? `More than ${num(old)}, so keep it.` : `The best stays ${num(best)}.`}`, better ? { good: block(...q).slice(1), now: [[t, l]] } : { pair: block(...q).slice(1), now: [[t, l]] })
        }
        yield draw('end', `All ${tried} rectangles are tried. The best one brings ${num(best)}.`, { good: block(...top) })
        return best
      },
      code: {
        python: `
def best_rent(gain):
    rows, cols = len(gain), len(gain[0])
    totals = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            totals[r + 1][c + 1] = (gain[r][c] + totals[r][c + 1]    #@ totals
                                    + totals[r + 1][c] - totals[r][c])   #@ totals
    best = gain[0][0]
    for top in range(rows):
        for left in range(cols):
            for bottom in range(top + 1, rows + 1):
                for right in range(left + 1, cols + 1):
                    total = (totals[bottom][right] - totals[top][right]      #@ try
                             - totals[bottom][left] + totals[top][left])     #@ try
                    if total > best:
                        best = total                     #@ best
    return best                                          #@ end
`,
        js: `
function bestRent(gain) {
  const rows = gain.length, cols = gain[0].length;
  const totals = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      totals[r + 1][c + 1] = gain[r][c] + totals[r][c + 1]   //@ totals
        + totals[r + 1][c] - totals[r][c];               //@ totals
    }
  }
  let best = gain[0][0];
  for (let top = 0; top < rows; top++) {
    for (let left = 0; left < cols; left++) {
      for (let bottom = top + 1; bottom <= rows; bottom++) {
        for (let right = left + 1; right <= cols; right++) {
          const total = totals[bottom][right] - totals[top][right]   //@ try
            - totals[bottom][left] + totals[top][left];  //@ try
          if (total > best) best = total;                //@ best
        }
      }
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int bestRent(int[][] gain) {
    int rows = gain.length, cols = gain[0].length;
    int[][] totals = new int[rows + 1][cols + 1];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        totals[r + 1][c + 1] = gain[r][c] + totals[r][c + 1]   //@ totals
            + totals[r + 1][c] - totals[r][c];           //@ totals
      }
    }
    int best = gain[0][0];
    for (int top = 0; top < rows; top++) {
      for (int left = 0; left < cols; left++) {
        for (int bottom = top + 1; bottom <= rows; bottom++) {
          for (int right = left + 1; right <= cols; right++) {
            int total = totals[bottom][right] - totals[top][right]   //@ try
                - totals[bottom][left] + totals[top][left];   //@ try
            if (total > best) best = total;              //@ best
          }
        }
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestRent(const vector<vector<int>>& gain) {
  int rows = gain.size(), cols = gain[0].size();
  vector<vector<int>> totals(rows + 1, vector<int>(cols + 1, 0));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      totals[r + 1][c + 1] = gain[r][c] + totals[r][c + 1]   //@ totals
          + totals[r + 1][c] - totals[r][c];             //@ totals
    }
  }
  int best = gain[0][0];
  for (int top = 0; top < rows; top++) {
    for (int left = 0; left < cols; left++) {
      for (int bottom = top + 1; bottom <= rows; bottom++) {
        for (int right = left + 1; right <= cols; right++) {
          int total = totals[bottom][right] - totals[top][right]   //@ try
              - totals[bottom][left] + totals[top][left];   //@ try
          if (total > best) best = total;                //@ best
        }
      }
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'press-strips-into-one-row',
      name: 'Press strips of rows into one row',
      time: 'O(r² · c)', space: 'O(c)',
      cost: 'There are about r² / 2 strips. Each one adds a single row to the totals and walks along the c columns once. If there are more rows than columns, swap the two first.',
      idea: [
        'Fix the first and the last row. That gives a strip across the wood. A rectangle that fills the strip from top to bottom takes each column whole or leaves it out. So press the strip into one row: write down the total of each column.',
        'Now the rectangle has become a stretch of this row, and the question is the one from “Largest sum of a stretch”. Walk along the columns and carry a total. If the carried total is below 0, it would only pull the next columns down, so drop it and begin anew.',
        'Do not press each strip from the start. Keep the first row and let the last one move down: the new totals are the old ones plus one row.',
      ],
      right: 'The best rectangle has some first and some last row, and this pair is tried. In the pressed row every rectangle of the strip is exactly one stretch with the same total, and the walk finds the best stretch. So the best rectangle cannot be missed.',
      use: 'Whenever a question about a list is solved and is asked again for a grid. The price is one factor for the pairs of rows.',
      views: { gain: { type: 'grid', label: 'the strip in the wood' }, strip: { type: 'grid', label: 'pressed into one row' } },
      *steps({ gain }) {
        const rows = gain.length, wide = gain[0].length
        let best = gain[0][0], found = [[0, 0]], totals = Array(wide).fill(0), first = true
        const strip = (carry = []) => ({ rows: [totals, range(0, wide).map((c) => carry[c] ?? '')], left: ['total', 'carry'], top: range(0, wide) })
        const draw = (at, say, tone, pressed) => ({ at, say, vars: { best: num(best) }, gain: { ...named(gain), tone }, strip: pressed })
        for (let top = 0; top < rows; top++) {
          totals = Array(wide).fill(0)
          for (let bottom = top; bottom < rows; bottom++) {
            totals = totals.map((x, c) => x + gain[bottom][c])
            const line = range(0, wide).map((c) => [0, c]), kept = block(top, 0, bottom - 1, wide - 1), now = block(bottom, 0, bottom, wide - 1)
            yield draw(top === bottom ? [...(top ? [] : ['begin']), 'new', 'press'] : 'press', top === bottom ? `${top ? '' : `The best so far is the first square alone, ${num(best)}. `}A new strip begins with row ${top} alone. ${bottom ? 'The old totals are cleared.' : 'The total of each column is the number itself.'}` : `Let the strip grow by row ${bottom}. Only this row is added to the totals, the rest is known.`, { pair: kept, now }, { ...strip(), tone: { now: line } })
            const [[sum, a, b], carry] = bestStretch(totals)
            if (first) {
              for (let c = 0; c < wide; c++) {
                const x = totals[c], before = carry[c - 1], start = c === 0 || before <= 0
                yield draw('walk', c === 0 ? `Walk along the columns. Column 0 brings ${num(x)}, that is carried on.` : start ? `Column ${c} brings ${num(x)}. The ${num(before)} carried so far would not help, so drop it and begin anew here.` : `Column ${c} brings ${num(x)}. The ${num(before)} carried so far helps: ${before} ${x < 0 ? `− ${-x}` : `+ ${x}`} = ${num(carry[c])}.`, { pair: now }, { ...strip(carry.slice(0, c + 1)), tone: { kept: line.slice(0, c).flatMap(([, k]) => [[1, k]]), now: [[0, c], [1, c]] } })
              }
              first = false
            }
            const better = sum > best, old = best, mine = block(top, a, bottom, b)
            if (better) { best = sum; found = mine }
            yield draw(better ? ['walk', 'best'] : 'walk', `${up(rowsOf(top, bottom))}: the best stretch is ${cols(a, b)} with ${num(sum)}. ${better ? `More than ${num(old)}, so keep it.` : `The best stays ${num(best)}.`}`, { [better ? 'good' : 'pair']: mine, gone: block(top, 0, bottom, wide - 1).filter(([, c]) => c < a || c > b) }, { ...strip(carry), tone: { [better ? 'good' : 'pair']: range(a, b + 1).map((c) => [0, c]), now: [[1, b]] } })
          }
        }
        yield draw('end', `All strips are pressed. The best rectangle brings ${num(best)}.`, { good: found }, strip())
        return best
      },
      code: {
        python: `
def best_rent(gain):
    rows, cols = len(gain), len(gain[0])
    best = gain[0][0]                                    #@ begin
    for top in range(rows):
        totals = [0] * cols                              #@ new
        for bottom in range(top, rows):
            carry = 0
            for c in range(cols):
                totals[c] += gain[bottom][c]             #@ press
                carry = max(carry, 0) + totals[c]        #@ walk
                if carry > best:
                    best = carry                         #@ best
    return best                                          #@ end
`,
        js: `
function bestRent(gain) {
  const rows = gain.length, cols = gain[0].length;
  let best = gain[0][0];                                 //@ begin
  for (let top = 0; top < rows; top++) {
    const totals = Array(cols).fill(0);                  //@ new
    for (let bottom = top; bottom < rows; bottom++) {
      let carry = 0;
      for (let c = 0; c < cols; c++) {
        totals[c] += gain[bottom][c];                    //@ press
        carry = (carry > 0 ? carry : 0) + totals[c];     //@ walk
        if (carry > best) best = carry;                  //@ best
      }
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int bestRent(int[][] gain) {
    int rows = gain.length, cols = gain[0].length;
    int best = gain[0][0];                               //@ begin
    for (int top = 0; top < rows; top++) {
      int[] totals = new int[cols];                      //@ new
      for (int bottom = top; bottom < rows; bottom++) {
        int carry = 0;
        for (int c = 0; c < cols; c++) {
          totals[c] += gain[bottom][c];                  //@ press
          carry = Math.max(carry, 0) + totals[c];        //@ walk
          if (carry > best) best = carry;                //@ best
        }
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestRent(const vector<vector<int>>& gain) {
  int rows = gain.size(), cols = gain[0].size();
  int best = gain[0][0];                                 //@ begin
  for (int top = 0; top < rows; top++) {
    vector<int> totals(cols, 0);                         //@ new
    for (int bottom = top; bottom < rows; bottom++) {
      int carry = 0;
      for (int c = 0; c < cols; c++) {
        totals[c] += gain[bottom][c];                    //@ press
        carry = max(carry, 0) + totals[c];               //@ walk
        if (carry > best) best = carry;                  //@ best
      }
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with 0, as if nothing had to be rented',
      js: `
function bestRent(gain) {
  let best = 0;
  for (let top = 0; top < gain.length; top++) {
    const totals = Array(gain[0].length).fill(0);
    for (let bottom = top; bottom < gain.length; bottom++) {
      let carry = 0;
      for (let c = 0; c < totals.length; c++) {
        totals[c] += gain[bottom][c];
        carry = Math.max(carry, 0) + totals[c];
        best = Math.max(best, carry);
      }
    }
  }
  return best;
}
`,
    },
    {
      name: 'Rents only strips of whole rows or whole columns',
      js: `
function bestRent(gain) {
  const stretch = (list) => {
    let best = list[0], carry = 0;
    for (const x of list) { carry = Math.max(carry, 0) + x; best = Math.max(best, carry); }
    return best;
  };
  const rows = gain.map((row) => row.reduce((s, x) => s + x, 0));
  const cols = gain[0].map((_, c) => gain.reduce((s, row) => s + row[c], 0));
  return Math.max(stretch(rows), stretch(cols));
}
`,
    },
    {
      name: 'Never clears the totals for a new first row',
      js: `
function bestRent(gain) {
  let best = gain[0][0];
  const totals = Array(gain[0].length).fill(0);
  for (let top = 0; top < gain.length; top++) {
    for (let bottom = top; bottom < gain.length; bottom++) {
      let carry = 0;
      for (let c = 0; c < totals.length; c++) {
        totals[c] += gain[bottom][c];
        carry = Math.max(carry, 0) + totals[c];
        best = Math.max(best, carry);
      }
    }
  }
  return best;
}
`,
    },
    {
      name: 'Chooses the best rows and the best columns one after the other',
      js: `
function bestRent(gain) {
  const ends = (list) => {
    let best = -Infinity, carry = 0, from = 0, out = [0, 0];
    list.forEach((x, i) => {
      if (carry <= 0) { carry = 0; from = i; }
      carry += x;
      if (carry > best) { best = carry; out = [from, i]; }
    });
    return [best, out];
  };
  const [, [top, bottom]] = ends(gain.map((row) => row.reduce((s, x) => s + x, 0)));
  const part = gain.slice(top, bottom + 1);
  return ends(gain[0].map((_, c) => part.reduce((s, row) => s + row[c], 0)))[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting the best total at 0', text: 'At least one square has to be rented. When all of them make a loss, 0 would be better than every real rectangle, so begin with the first square.', wrong: 'Begins with 0, as if nothing had to be rented', shows: { gain: [[-4, -2], [-7, -3]] } },
    { title: 'Keeping the old totals', text: 'When the strip gets a new first row, everything above it has to leave the totals. Otherwise rows are counted that are no longer in the strip, some of them several times.', wrong: 'Never clears the totals for a new first row', shows: { gain: [[1], [2]] } },
    { title: 'Deciding rows and columns separately', text: 'Which rows are best depends on the columns. A row may look bad as a whole because of a square that is not going to be in the rectangle anyway.', wrong: 'Chooses the best rows and the best columns one after the other', shows: { gain: [[5, -9], [6, -9], [-1, 2]] } },
    { title: 'Using the full width', text: 'Adding up whole rows is quick, but the rectangle may be narrower than the wood. Each strip has to be searched for its best stretch of columns.', wrong: 'Rents only strips of whole rows or whole columns', shows: { gain: [[1, -9, 1], [-9, 8, -9], [1, -9, 1]] } },
  ],
  questions: [
    { q: 'Why fix the rows and not the columns?', a: 'It works both ways. The side that is fixed costs its square, the other one only counts once. So fix the shorter side: with 100 rows and 10,000 columns, pairs of rows are 100 times cheaper than pairs of columns.' },
    { q: 'How do I find out which rectangle it is?', a: 'Remember where the carried total began anew. Whenever the best total grows, note the first and last row of the strip, that column and the current one. Those are the four edges.' },
    { q: 'Is there a way that is much faster than r² · c?', a: 'None is known that helps in practice. For square grids there are methods slightly faster than n³, but they are so complicated that nobody uses them.' },
    { q: 'Can the largest rectangle of ones be found like this?', a: 'Yes. Write 1 for each free tile and −1,000,000 for each blocked one, then no good rectangle holds a blocked tile. The way with bars and a stack is faster though, since it does not go through pairs of rows.' },
    { q: 'What if the total must not be larger than a limit?', a: 'The strips stay, but dropping a negative carry is no longer right. For each pressed row keep the running totals in sorted order and look for the smallest one that is at least the current total minus the limit.' },
  ],
  related: ['largest-sum-of-a-stretch', 'sums-of-rectangles-in-a-grid', 'largest-rectangle-of-ones', 'largest-square-of-ones'],
}
