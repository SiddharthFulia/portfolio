const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const rowsOf = (a, b) => (a === b ? `Row ${a}` : `Rows ${a} to ${b}`)
const colsOf = (a, b) => (a === b ? `column ${a}` : `columns ${a} to ${b}`)
const some = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const columnsOf = (field, top, bottom) => range(0, field[0].length).map((c) => range(top, bottom + 1).filter((r) => field[r][c] === '1').length)
const dig = (rows, cols, letter) => range(0, rows).map((r) => range(0, cols).map((c) => letter(r, c)).join(''))
const many = (n) => [Math.min(60, n), n]
// The window of a solution in JavaScript, with the parts exchanged in which the wrong ones differ
const walk = ({ full = 'while (total > k) total -= finds[left++];', fits = 'total === k', empty = 'while (!finds[left]) left++;', stop = '', none = '0' }) => `
function smallestDig(field, k) {
  const rows = field.length, cols = field[0].length;
  let best = Infinity;
  for (let top = 0; top < rows; top++) {
    const finds = new Array(cols).fill(0);
    for (let bottom = top; bottom < rows; bottom++) {
      for (let c = 0; c < cols; c++) finds[c] += +field[bottom][c];
      let left = 0, total = 0;
      for (let right = 0; right < cols; right++) {
        total += finds[right];
        ${full}
        if (${fits}) {
          ${empty}
          best = Math.min(best, (bottom - top + 1) * (right - left + 1));
          ${stop}
        }
      }
    }
  }
  return best === Infinity ? ${none} : best;
}
`

export default {
  rank: 24002,
  title: 'Smallest area with k ones',
  also: ['smallest submatrix with exactly k ones', 'minimum area rectangle containing k ones', 'smallest rectangle with k marked cells'],
  level: 'hard',
  sections: ['two-pointers', 'sliding-window'],
  parts: { matrices: 'rectangles', 'two-pointers': 'ends-of-a-stretch', 'sliding-window': 'shortest-window' },
  tags: ['matrix', 'two pointers', 'sliding window', 'prefix sums'],
  topics: ['arrays'],
  about: 'A detector has marked old things in the ground. Find the smallest rectangle to dig up that holds exactly k of them.',

  task: [
    'A new railway line is going to cross a strip of land, and there are old things in the ground. A detector has searched the land square by square. In `field` each text is a row of squares, with `1` for a find and `0` for nothing.',
    'Before the trains come, one rectangle may be dug up, with sides along the rows and columns. The museum has room for exactly `k` finds, and none may be left lying in the open. So the rectangle has to hold exactly `k` ones. Zeros may lie in it, as many as you like.',
    'Return the fewest squares that such a rectangle can have. If there is no rectangle with exactly `k` ones, return 0.',
  ],
  call: {
    name: 'smallestDig',
    takes: {
      field: { type: 'string[]', label: 'Rows of the field', least: 1, upTo: 60, most: 6 },
      k: { type: 'int', label: 'Finds wanted', min: 1, max: 240000 },
    },
    gives: 'int',
    valid({ field }) {
      const cols = field[0].length
      if (!cols || field.some((row) => row.length !== cols)) return 'Field: all rows need the same number of squares, at least one.'
      if (cols > 4000) return 'Field: at most 4,000 squares in a row.'
      if (field.some((row) => /[^01]/.test(row))) return 'Field: use 1 for a find and 0 for nothing.'
    },
  },
  examples: [
    { in: { field: ['010011', '010101', '010101', '000011'], k: 5 }, out: 9, why: 'Rows 0 to 2, columns 1 to 3: three rows, three columns and 1 + 2 + 2 finds. Columns 4 and 5 over all four rows would be only 8 squares, but they hold 6 finds.' },
    { in: { field: ['11', '11'], k: 3 }, out: 0, why: 'One square holds 1 find, two hold 2, and all four hold 4. No rectangle has exactly 3.' },
    { in: { field: ['0100100'], k: 2 }, out: 4, why: 'From the first find to the second there are four squares. The empty ones at both ends stay out.' },
  ],
  limits: [
    { is: '1 to 60 rows', so: 'A first and a last row can be chosen in 1,830 ways. Each of them may be looked at, but not for long.' },
    { is: '1 to 4,000 squares in a row', met: ({ field }) => field[0].length === 4000, so: 'With both sides the field has 14.6 billion rectangles, so they cannot all be tried.' },
    { is: '1 to 240,000 finds wanted', so: 'It can be more than there are in the whole field. Then the answer is 0.' },
  ],
  hints: [
    'Suppose the first and the last row are given. What do you have to know about each column, and what is left to choose?',
    'Let a window grow to the right, column by column. When it holds more than `k` finds, can a wider window with the same left edge be any good?',
    'Both edges of the window only ever move to the right. But think of columns without a find at its left edge: they do not change the number of finds, and still they cost squares.',
  ],
  asks: {
    views: { field: { type: 'grid', label: 'field: 1 is a find', look: 'map' } },
    *steps({ field }) {
      const draw = (say, tone = {}) => ({ say, field: { rows: field.map((row) => [...row]), top: range(0, 6), left: range(0, 4), tone } })
      yield draw('A field with four rows. Each 1 is a find, and exactly 5 of them are wanted.', { pair: block(0, 0, 3, 5).filter(([r, c]) => field[r][c] === '1') })
      yield draw('This rectangle has only 8 squares, but it holds 6 finds. One too many, so it does not count.', { bad: block(0, 4, 3, 5) })
      yield draw('Here are exactly 5 finds on 12 squares. That would do, but it is large.', { pair: block(0, 0, 2, 3) })
      yield draw('Its first column is empty. Without it 9 squares are left, and still 5 finds.', { good: block(0, 1, 2, 3), gone: block(0, 0, 2, 0) })
      yield draw('No smaller rectangle holds exactly 5. So the answer is 9.', { good: block(0, 1, 2, 3) })
    },
  },
  hidden: [
    { name: 'One square, one find', in: { field: ['1'], k: 1 }, breaks: 'Taking last minus first for the length of a side. From column 0 to column 0 that is 0, but the square counts.' },
    { name: 'Nothing in the ground', in: { field: ['0'], k: 1 }, breaks: 'Starting with the whole field as the best answer so far. Nothing is found, and 1 is returned in place of 0.', catches: ['Returns the whole field when nothing fits'] },
    { name: 'A find far from the edge', in: { field: ['00010'], k: 1 }, breaks: 'Moving the left edge only when there are too many finds. Here there never are, and three empty squares stay inside.', catches: ['Keeps empty columns at the left edge'] },
    { name: 'One column, a gap in it', in: { field: ['1', '0', '1', '1'], k: 2 }, breaks: 'Searching only along the rows. The best place for the two finds is upright, in rows 2 and 3.' },
    { name: 'Full, but five cannot be', in: { field: ['111', '111'], k: 5 }, breaks: 'Accepting five or more. Full rectangles hold 1, 2, 3, 4 or 6 finds here, and 6 is no answer.', catches: ['Accepts more finds than wanted', 'Returns the whole field when nothing fits'] },
    { name: 'More wanted than there is', in: { field: ['0110', '1000'], k: 4 }, breaks: 'Returning the size of the field because no rectangle was found. Three finds are all there is, so the answer is 0.', catches: ['Returns the whole field when nothing fits'] },
    { name: 'Too many at one blow', in: { field: ['0010', '0110', '0011', '0010'], k: 4 }, breaks: 'Taking away one column when the window is too full. Column 2 brings 4 finds at once, column 0 is empty, so column 1 has to go as well.', catches: ['Takes away one column at most'] },
    { name: 'Pairs, and one find alone', in: { field: ['11000', '11000', '11000', '11001'], k: 7 }, breaks: 'Being content with 8 finds on 8 squares. Exactly 7 need the single find on the right, and that takes 15 squares.', catches: ['Accepts more finds than wanted'] },
    { name: 'Closer together at the end', in: { field: ['10010110'], k: 2 }, breaks: 'Going on to the next rows after the first window that fits. It needs 4 squares, and the last two finds lie side by side.', catches: ['Stops at the first window that fits'] },
    { name: 'Two finds, one below the other', in: { field: ['1000101', '0000001'], k: 2 }, breaks: 'Taking the first window of each strip. It has 5 squares, but the last column alone holds both finds on 2.', catches: ['Stops at the first window that fits', 'Takes away one column at most'] },
    { name: 'Twenty rows by chance', size: 40, make: (r, n) => ({ field: dig(n >> 1, n, () => (r.chance(0.3) ? '1' : '0')), k: Math.max(1, n >> 2) }), breaks: 'Measuring before the empty columns are gone. A single row of this field is empty at about 7 of 10 places.', catches: ['Keeps empty columns at the left edge'] },
    { name: 'Largest size, by chance', size: 4000, make: 'random', breaks: 'Starting anew at each column. For one strip of rows that is a walk of up to 4,000 columns, 4,000 times.', catches: ['every-first-column', 'Stops at the first window that fits', 'Takes away one column at most'] },
    { name: 'Largest size, two finds', size: 4000, make: (r, n) => { const [rows, cols] = many(n); return { field: dig(rows, cols, (i, j) => ((!i && !j) || (i === rows - 1 && j === cols - 1) ? '1' : '0')), k: 2 } }, want: ({ field }) => field.length * field[0].length, breaks: 'Walking over empty land again and again. The finds lie in two corners, and nothing in between ends a walk early.', catches: ['every-first-column'] },
    { name: 'Largest size, one square less', size: 4000, make: (r, n) => { const [rows, cols] = many(n); return { field: dig(rows, cols, () => '1'), k: rows * cols - 1 } }, want: () => 0, breaks: 'Accepting a find too many. The field is full, 239,999 are wanted, and only the whole of it with 240,000 comes close.', catches: ['every-first-column', 'Accepts more finds than wanted', 'Returns the whole field when nothing fits'] },
    { name: 'Largest size, all of it', size: 4000, make: (r, n) => { const [rows, cols] = many(n); return { field: dig(rows, cols, () => '1'), k: rows * cols } }, want: ({ k }) => k, breaks: 'Looking only at strips with fewer than 60 rows, or at windows that leave out a column. Only the whole field holds all 240,000.', catches: ['every-first-column'] },
  ],
  random(r, n) {
    if (n) { const [rows, cols] = many(n); return { field: dig(rows, cols, () => (r.chance(0.5) ? '1' : '0')), k: Math.max(1, (rows * cols) >> 2) } }
    const share = r.pick([0.25, 0.5, 0.75])
    return { field: dig(r.int(1, 4), r.int(1, 6), () => (r.chance(share) ? '1' : '0')), k: r.int(1, 6) }
  },
  worst: (n) => { const [rows, cols] = many(n); return { field: dig(rows, cols, (i, j) => ((i * 7 + j * 11) % 5 ? '0' : '1')), k: Math.max(1, (rows * cols) >> 3) } },

  approaches: [
    {
      id: 'every-first-column',
      name: 'Begin at every column of every strip',
      time: 'O(r² · c²)', space: 'O(c)', growth: false,
      cost: 'With r rows there are about r² / 2 strips, and in each of them c walks of up to c columns. For 60 rows and 4,000 columns that can be 14.6 billion looks.',
      idea: [
        'Choose a first and a last row. Between them lies a strip, and the rectangle fills it from top to bottom. So count the finds of each column of the strip.',
        'Now choose the first column and walk to the right until `k` finds are in. If the walk ends with exactly `k`, the squares from the first column up to here are a rectangle that fits. Do this from every column.',
      ],
      right: 'Every rectangle has one first row, one last row and one first column, and all combinations are tried. From there the shortest way that holds `k` finds is the best, because each further column only adds squares. If the walk jumps from fewer than `k` to more, then no rectangle with this beginning has exactly `k`.',
      use: 'When `k` is small and the finds lie close together. Then each walk ends after a few columns, and little is lost.',
      views: { field: { type: 'grid', label: 'field', look: 'map' }, strip: { type: 'grid', label: 'finds in each column of the strip' } },
      *steps({ field, k }) {
        const rows = field.length, cols = field[0].length, map = field.map((row) => [...row])
        let best = 0
        const draw = (at, say, tone, finds, marks = {}) => ({ at, say, vars: { k, best }, field: { rows: map, top: range(0, cols), left: range(0, rows), tone }, strip: { rows: [finds], top: range(0, cols), left: ['finds'], tone: marks } })
        yield draw('begin', `Look for ${some(k, 'find')}. ${rows === 1 ? 'One row is the only strip' : `${rows} rows make ${(rows * (rows + 1)) / 2} strips`}, and each of them is walked from every column. No rectangle is known yet, so best is 0.`, {}, Array(cols).fill(0))
        for (let top = 0; top < rows; top++) for (let bottom = top; bottom < rows; bottom++) {
          const finds = columnsOf(field, top, bottom), high = bottom - top + 1
          let mine = null, more = false
          for (let left = 0; left < cols; left++) {
            let total = 0, right = left
            while (right < cols && total < k) total += finds[right++]
            if (total === k && (!mine || right - left < mine[1] - mine[0])) mine = [left, right]
            more ||= total > k
          }
          const area = mine && high * (mine[1] - mine[0]), better = mine && (!best || area < best)
          const say = `${rowsOf(top, bottom)}: ${mine ? `the shortest walk with exactly ${k} goes over ${colsOf(mine[0], mine[1] - 1)}, that is ${some(area, 'square')}. ${better ? 'The best so far' : `Not better than ${best}`}` : more ? `each walk jumps over ${k} or ends before` : `only ${some(finds.reduce((s, x) => s + x, 0), 'find')}, no walk gets to ${k}`}.`
          if (better) best = area
          const old = block(top, 0, bottom, cols - 1)
          yield draw([...(top === bottom ? ['new'] : []), 'press', 'walk', ...(better ? ['best'] : [])], say, mine ? { [better ? 'good' : 'pair']: block(top, mine[0], bottom, mine[1] - 1) } : { gone: old }, finds, mine ? { [better ? 'good' : 'pair']: range(mine[0], mine[1]).map((c) => [0, c]) } : { gone: range(0, cols).map((c) => [0, c]) })
        }
        yield draw('end', best ? `All strips were walked. ${some(best, 'square')} ${best === 1 ? 'is' : 'are'} the least.` : `No rectangle holds exactly ${k}, so the answer is 0.`, {}, columnsOf(field, rows - 1, rows - 1))
        return best
      },
      code: {
        python: `
def smallest_dig(field, k):
    rows, cols = len(field), len(field[0])
    best = 0                                             #@ begin
    for top in range(rows):
        finds = [0] * cols                               #@ new
        for bottom in range(top, rows):
            for c in range(cols):
                finds[c] += field[bottom][c] == "1"      #@ press
            for left in range(cols):
                total, right = 0, left
                while right < cols and total < k:
                    total += finds[right]                #@ walk
                    right += 1                           #@ walk
                area = (bottom - top + 1) * (right - left)
                if total == k and (best == 0 or area < best):
                    best = area                          #@ best
    return best                                          #@ end
`,
        js: `
function smallestDig(field, k) {
  const rows = field.length, cols = field[0].length;
  let best = 0;                                          //@ begin
  for (let top = 0; top < rows; top++) {
    const finds = new Array(cols).fill(0);               //@ new
    for (let bottom = top; bottom < rows; bottom++) {
      for (let c = 0; c < cols; c++) {
        finds[c] += field[bottom][c] === '1' ? 1 : 0;    //@ press
      }
      for (let left = 0; left < cols; left++) {
        let total = 0, right = left;
        while (right < cols && total < k) total += finds[right++];   //@ walk
        const area = (bottom - top + 1) * (right - left);
        if (total === k && (best === 0 || area < best)) best = area; //@ best
      }
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int smallestDig(String[] field, int k) {
    int rows = field.length, cols = field[0].length();
    int best = 0;                                        //@ begin
    for (int top = 0; top < rows; top++) {
      int[] finds = new int[cols];                       //@ new
      for (int bottom = top; bottom < rows; bottom++) {
        for (int c = 0; c < cols; c++) {
          finds[c] += field[bottom].charAt(c) - '0';     //@ press
        }
        for (int left = 0; left < cols; left++) {
          int total = 0, right = left;
          while (right < cols && total < k) total += finds[right++];     //@ walk
          int area = (bottom - top + 1) * (right - left);
          if (total == k && (best == 0 || area < best)) best = area;     //@ best
        }
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int smallestDig(const vector<string>& field, int k) {
  int rows = field.size(), cols = field[0].size();
  int best = 0;                                          //@ begin
  for (int top = 0; top < rows; top++) {
    vector<int> finds(cols);                             //@ new
    for (int bottom = top; bottom < rows; bottom++) {
      for (int c = 0; c < cols; c++) {
        finds[c] += field[bottom][c] - '0';              //@ press
      }
      for (int left = 0; left < cols; left++) {
        int total = 0, right = left;
        while (right < cols && total < k) total += finds[right++];   //@ walk
        int area = (bottom - top + 1) * (right - left);
        if (total == k && (best == 0 || area < best)) best = area;   //@ best
      }
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'window-in-every-strip',
      name: 'Push a window along every strip',
      time: 'O(r² · c)', space: 'O(c)', growth: false,
      cost: 'In each strip the right edge moves over the c columns once, and the left edge never goes back either, so 2 · c moves are enough. 1,830 strips with 4,000 columns make about 15 million moves.',
      idea: [
        'The strips stay. What was lost before is the beginning: for every first column the walk started from nothing, although it goes over the same columns.',
        'So keep a window. Each new column on the right adds its finds. If the window then holds more than `k`, take columns away on the left until it does not. This never loses anything, because finds are only added on the way to the right.',
        'When the window holds exactly `k`, look at its left edge. Columns without a find there can go: the number stays `k` and the area shrinks. What is left is the smallest rectangle of this strip that ends in this column.',
      ],
      right: 'Take the best rectangle, its strip, and the moment when the right edge gets to its last column. The window gives up a first column for two reasons only: it holds more than `k` finds, or it holds `k` and this column is empty. Neither can have happened to the first column of the best rectangle. From there to here lie exactly `k` finds, and the column is not empty, or a smaller rectangle would do. And the left edge cannot have stopped in front of it, because then one of the two reasons still holds. So now the window is the best rectangle.',
      use: 'Whenever numbers cannot be negative and the count wanted is fixed. With losses in the table a window would throw away too much, then a map of totals is needed.',
      views: { field: { type: 'grid', label: 'field', look: 'map' }, strip: { type: 'grid', label: 'finds in each column, with the window' } },
      *steps({ field, k }) {
        const rows = field.length, cols = field[0].length, map = field.map((row) => [...row]), marks = (a, b) => range(a, b + 1).map((c) => [0, c])
        let best = 0, shown = false
        const draw = (at, say, vars, tone, finds, on = {}) => ({ at, say, vars: { best, ...vars }, field: { rows: map, top: range(0, cols), left: range(0, rows), tone }, strip: { rows: [finds], top: range(0, cols), left: ['finds'], tone: on } })
        // What the window does in one strip
        const run = (finds, high) => {
          const out = []
          let left = 0, total = 0, low = best
          finds.forEach((x, right) => {
            total += x
            const from = left
            while (total > k) total -= finds[left++]
            const full = left, fits = total === k
            while (fits && !finds[left]) left++
            const area = high * (right - left + 1), better = fits && (!low || area < low)
            if (better) low = area
            out.push({ right, x, total, from, full, left, fits, area, better, low })
          })
          return out
        }
        yield draw('begin', `Exactly ${some(k, 'find')}. ${rows === 1 ? 'One row is the only strip' : `Again ${(rows * (rows + 1)) / 2} strips`}, but each is walked only once. As long as no rectangle is known, best is 0.`, { k }, {}, Array(cols).fill(0))
        for (let top = 0; top < rows; top++) for (let bottom = top; bottom < rows; bottom++) {
          const finds = columnsOf(field, top, bottom), high = bottom - top + 1, moves = run(finds, high), hits = moves.filter((m) => m.fits), all = finds.reduce((s, x) => s + x, 0), fresh = top === bottom ? ['new'] : []
          if (hits.length && !shown) {
            shown = true
            yield draw([...fresh, 'press'], `${rowsOf(top, bottom)}: the finds of each column are added up. Now look closely at how the window moves.`, {}, { now: block(bottom, 0, bottom, cols - 1), pair: block(top, 0, bottom - 1, cols - 1) }, finds)
            for (const m of moves) {
              const old = best, off = m.full - m.from, bare = m.left - m.full
              const gone = off ? ` Too many: ${off === 1 ? `column ${m.from} goes` : `${colsOf(m.from, m.full - 1)} go`}, ${m.fits ? 'exactly ' : ''}${m.total} left.` : ''
              const hit = m.fits ? `${bare ? ` ${bare === 1 ? `Column ${m.full} is empty and goes` : `Columns ${m.full} to ${m.left - 1} are empty and go`}.` : ''} ${some(m.area, 'square')}${m.better ? (old ? `, better than ${old}` : ', the best so far') : `, not better than ${old}`}.` : ''
              if (m.better) best = m.area
              yield draw(['grow', ...(off ? ['full'] : []), ...(bare ? ['empty'] : []), ...(m.fits ? ['area'] : []), ...(m.better ? ['best'] : [])], `Column ${m.right} brings ${m.x ? `${some(m.x, 'find')}, that makes ${m.fits && !off ? 'exactly ' : ''}${m.total + range(m.from, m.full).reduce((s, c) => s + finds[c], 0)}` : 'nothing'}.${gone}${hit}`, { total: m.total },
                { [m.fits ? 'good' : 'pair']: m.left <= m.right ? block(top, m.left, bottom, m.right) : [], gone: m.left ? block(top, 0, bottom, m.left - 1) : [] }, finds, { [m.fits ? 'good' : 'pair']: marks(m.left, m.right), gone: marks(0, m.left - 1) })
            }
            continue
          }
          if (!hits.length) { yield draw([...fresh, 'press', 'grow', ...(moves.some((m) => m.full > m.from) ? ['full'] : [])], `${rowsOf(top, bottom)}: ${all < k ? `only ${some(all, 'find')}, never ${k}` : `${all} finds, but the window never holds exactly ${k}`}.`, {}, { gone: block(top, 0, bottom, cols - 1) }, finds, { gone: marks(0, cols - 1) }); continue }
          const m = hits.reduce((a, b) => (b.area < a.area ? b : a)), better = !best || m.area < best, old = best
          if (better) best = m.area
          yield draw([...fresh, 'press', 'grow', ...(moves.some((q) => q.full > q.from) ? ['full'] : []), ...(hits.some((q) => q.left > q.full) ? ['empty'] : []), 'area', ...(better ? ['best'] : [])], `${rowsOf(top, bottom)}: the best window with ${k} is ${colsOf(m.left, m.right)}, ${some(m.area, 'square')}. ${better ? (old ? `Better than ${old}` : 'The first one') : `The best stays ${best}`}.`, {}, { [better ? 'good' : 'pair']: block(top, m.left, bottom, m.right) }, finds, { [better ? 'good' : 'pair']: marks(m.left, m.right) })
        }
        yield draw('end', best ? `The smallest rectangle with exactly ${k} has ${some(best, 'square')}.` : `No window ever held exactly ${k}. The answer is 0.`, {}, {}, columnsOf(field, rows - 1, rows - 1))
        return best
      },
      code: {
        python: `
def smallest_dig(field, k):
    rows, cols = len(field), len(field[0])
    ones = [[int(x) for x in row] for row in field]
    best = 0                                             #@ begin
    for top in range(rows):
        finds = [0] * cols                               #@ new
        for bottom in range(top, rows):
            finds = [x + y for x, y in zip(finds, ones[bottom])]     #@ press
            left = total = 0
            for right, more in enumerate(finds):
                total += more                            #@ grow
                while total > k:
                    total -= finds[left]                 #@ full
                    left += 1                            #@ full
                if total == k:
                    while finds[left] == 0:
                        left += 1                        #@ empty
                    area = (bottom - top + 1) * (right - left + 1)   #@ area
                    if best == 0 or area < best:
                        best = area                      #@ best
    return best                                          #@ end
`,
        js: `
function smallestDig(field, k) {
  const rows = field.length, cols = field[0].length;
  let best = 0;                                          //@ begin
  for (let top = 0; top < rows; top++) {
    const finds = new Array(cols).fill(0);               //@ new
    for (let bottom = top; bottom < rows; bottom++) {
      let left = 0, total = 0;
      for (let right = 0; right < cols; right++) {
        finds[right] += field[bottom][right] === '1' ? 1 : 0;        //@ press
        total += finds[right];                           //@ grow
        while (total > k) total -= finds[left++];        //@ full
        if (total === k) {
          while (finds[left] === 0) left++;              //@ empty
          const area = (bottom - top + 1) * (right - left + 1);      //@ area
          if (best === 0 || area < best) best = area;    //@ best
        }
      }
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int smallestDig(String[] field, int k) {
    int rows = field.length, cols = field[0].length();
    int best = 0;                                        //@ begin
    for (int top = 0; top < rows; top++) {
      int[] finds = new int[cols];                       //@ new
      for (int bottom = top; bottom < rows; bottom++) {
        int left = 0, total = 0;
        for (int right = 0; right < cols; right++) {
          finds[right] += field[bottom].charAt(right) - '0';         //@ press
          total += finds[right];                         //@ grow
          while (total > k) total -= finds[left++];      //@ full
          if (total == k) {
            while (finds[left] == 0) left++;             //@ empty
            int area = (bottom - top + 1) * (right - left + 1);      //@ area
            if (best == 0 || area < best) best = area;   //@ best
          }
        }
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int smallestDig(const vector<string>& field, int k) {
  int rows = field.size(), cols = field[0].size();
  int best = 0;                                          //@ begin
  for (int top = 0; top < rows; top++) {
    vector<int> finds(cols);                             //@ new
    for (int bottom = top; bottom < rows; bottom++) {
      int left = 0, total = 0;
      for (int right = 0; right < cols; right++) {
        finds[right] += field[bottom][right] - '0';      //@ press
        total += finds[right];                           //@ grow
        while (total > k) total -= finds[left++];        //@ full
        if (total == k) {
          while (finds[left] == 0) left++;               //@ empty
          int area = (bottom - top + 1) * (right - left + 1);        //@ area
          if (best == 0 || area < best) best = area;     //@ best
        }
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
    { name: 'Keeps empty columns at the left edge', js: walk({ empty: '' }) },
    { name: 'Accepts more finds than wanted', js: walk({ full: 'while (total - finds[left] >= k) total -= finds[left++];', fits: 'total >= k', empty: '' }) },
    { name: 'Returns the whole field when nothing fits', js: walk({ none: 'rows * cols' }) },
    { name: 'Takes away one column at most', js: walk({ full: 'if (total > k) total -= finds[left++];', empty: 'while (!finds[left]) left++;' }) },
    { name: 'Stops at the first window that fits', js: walk({ stop: 'break;' }) },
  ],
  mistakes: [
    { title: 'Leaving empty columns inside', text: 'A window that holds exactly `k` has no reason to shrink, and so columns without a find stay at its left edge. They cost squares, so take them away before you measure.', wrong: 'Keeps empty columns at the left edge', shows: { field: ['0001'], k: 1 } },
    { title: 'At least k', text: 'The smallest window with `k` or more finds is another question. Here one find too many makes a rectangle useless, however small it is.', wrong: 'Accepts more finds than wanted', shows: { field: ['1111', '1111'], k: 7 } },
    { title: 'One column out for one column in', text: 'A column of a high strip can bring many finds at once. Then several columns on the left have to go, so take `while` and not `if`.', wrong: 'Takes away one column at most', shows: { field: ['00010', '01010', '00011', '00010'], k: 4 } },
    { title: 'A best value that looks like an answer', text: 'If the search begins with the size of the field as the best, that number comes out when no rectangle fits. Begin with a value that cannot be one, and turn it into 0 at the end.', wrong: 'Returns the whole field when nothing fits', shows: { field: ['10', '00'], k: 2 } },
  ],
  questions: [
    { q: 'Why is k = 0 not allowed?', a: 'With 0 finds any single empty square is the best, so the answer is 1, or 0 in a full field. That is another and much smaller question, and the window would have to treat it as a case of its own.' },
    { q: 'How does it change for at least k finds?', a: 'The window then shrinks as long as it still holds `k` without its first column. Empty columns go out by themselves with that rule, because leaving them out costs no find.' },
    { q: 'Can empty rows lie at the upper or lower edge?', a: 'Yes, in many strips. It does no harm: the strip without that row is looked at as well, and its rectangle is smaller.' },
    { q: 'What if the field is higher than it is wide?', a: 'Then choose the first and the last column in pairs and push the window downwards. The side that is taken in pairs counts with its square, so it should be the shorter one.' },
    { q: 'Could each square hold several finds?', a: 'Yes, nothing changes as long as no number is negative. The sums per column grow faster, and the window may jump over `k` more often.' },
  ],
  related: ['rectangles-with-a-given-sum', 'largest-rectangle-of-ones', 'shortest-stretch-that-holds-k-ones', 'sums-of-rectangles-in-a-grid'],
}
