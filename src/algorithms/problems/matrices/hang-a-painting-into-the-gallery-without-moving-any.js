const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const block = (top, left, tall, wide) => range(top, top + tall).flatMap((r) => range(left, left + wide).map((c) => [r, c]))
const paint = (rows, cols, free) => range(0, rows).map((r) => range(0, cols).map((c) => (free(r, c) ? '.' : '#')).join(''))
// Upper left corners of all places where a painting of this size can hang
const corners = (wall, [wide, tall]) => range(0, wall.length - tall + 1).flatMap((r) => range(0, wall[0].length - wide + 1).filter((c) => block(r, c, tall, wide).every(([i, k]) => wall[i][k] === '.')).map((c) => [r, c]))
const sizes = (r, many, wide, tall) => range(0, many).map(() => [r.int(1, wide), r.int(1, tall)])
// The runs of one lower edge: height, height of the higher neighbour, first column, width
function runsOf(heights) {
  const edges = [0], talls = [0], out = []
  ;[...heights, 0].forEach((h, c) => {
    let left = c
    while (talls.at(-1) > h) { const tall = talls.pop(); left = edges.pop(); out.push({ tall, low: Math.max(talls.at(-1), h), left, wide: c - left }) }
    if (talls.at(-1) < h) { talls.push(h); edges.push(left) }
  })
  return out
}
// The quick way in JavaScript, with the parts exchanged in which the wrong ones differ
const quick = ({ end = "+ '#'", low = 'runs[Math.max(talls.at(-1), h)][c - left]--;', count = 'many += runs[h][w]; total += many; runs[h][w] = total;', read = 'runs[tall]?.[wide] ?? 0' }) => `
function placesFor(wall, paintings) {
  const rows = wall.length, cols = wall[0].length;
  const runs = Array.from({ length: rows + 2 }, () => new Int32Array(cols + 1)), height = new Array(cols + 1).fill(0);
  for (const row of wall) {
    const edges = [0], talls = [0];
    [...row ${end}].forEach((x, c) => {
      const h = height[c] = x === '.' ? height[c] + 1 : 0;
      let left = c;
      while (talls.at(-1) > h) {
        runs[talls.pop()][c - (left = edges.pop())]++;
        ${low}
      }
      if (talls.at(-1) < h) { talls.push(h); edges.push(left); }
    });
  }
  for (let h = rows; h > 0; h--) {
    for (let w = 1; w <= cols; w++) runs[h][w] += runs[h + 1][w];
  }
  for (let h = 1; h <= rows; h++) {
    let many = 0, total = 0;
    for (let w = cols; w > 0; w--) { ${count} }
  }
  return paintings.map(([wide, tall]) => ${read});
}
`

export default {
  rank: 24008,
  title: 'Hang a painting into the gallery without moving any',
  also: ['count free submatrices of a given size', 'number of placements of a rectangle', 'histogram stack with difference array', 'empty rectangles for many queries'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'offline-methods'],
  parts: { matrices: 'rectangles', 'stacks-and-queues': 'monotonic-stack', 'offline-methods': 'many-questions-at-once' },
  tags: ['matrix', 'monotonic stack', 'difference array', 'prefix sums', 'offline queries'],
  topics: [],
  about: 'A gallery wall is partly taken. For each of many new paintings count the places where it can hang without covering anything.',

  task: [
    'The wall of a gallery is divided into squares. In `wall` each text is one row of them: `#` is taken by a painting, a lamp or a switch, and `.` is free.',
    'The gallery is offered new paintings. `paintings` holds one pair for each, its width and its height in squares. A painting hangs straight on the squares, is never turned, and nothing that is on the wall may be moved or covered.',
    'For each painting return the number of places where it could hang if it were the only new one. Two places may overlap. A painting that is too large for the wall has none.',
  ],
  call: {
    name: 'placesFor',
    takes: {
      wall: { type: 'string[]', label: 'Rows of the wall', least: 1, upTo: 1000, most: 5 },
      paintings: { type: 'int[][]', label: 'Width and height', min: 1, max: 1000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'int[]',
    valid({ wall, paintings }) {
      const cols = wall[0].length
      if (!cols || wall.some((row) => row.length !== cols)) return 'Wall: all rows need the same number of squares, at least one.'
      if (cols > 1000) return 'Wall: at most 1,000 squares in a row.'
      if (wall.some((row) => /[^.#]/.test(row))) return 'Wall: use . for a free square and # for one that is taken.'
      if (paintings.some((p) => p.length !== 2)) return 'Paintings: each one needs two numbers, its width and its height.'
    },
  },
  examples: [
    { in: { wall: ['....#.', '....#.', '.....#', '......'], paintings: [[2, 2], [3, 1], [1, 3], [4, 2]] }, out: [10, 11, 8, 4], why: 'The last painting is 4 wide and 2 high. At the left edge it can hang at three heights, and at the lowest of them also one square further to the right.' },
    { in: { wall: ['...', '#..'], paintings: [[2, 2], [2, 3], [3, 1]] }, out: [1, 0, 1], why: 'The first one fits only into the lower right corner. The second is higher than the wall, and the third needs the whole upper row.' },
    { in: { wall: ['##', '##'], paintings: [[1, 1]] }, out: [0], why: 'Nothing is free, not even for the smallest painting.' },
  ],
  limits: [
    { is: '1 to 1,000 rows', so: 'With 1,000 columns the wall has a million squares, so a single painting can have a million places.' },
    { is: '1 to 1,000 squares in a row', met: ({ wall }) => wall[0].length === 1000, so: 'There are a million different sizes of paintings. All of them fit into one table, but each number in it needs a quick way to its value.' },
    { is: '1 to 50,000 paintings', so: 'Looking at all places for each of them makes 50 billion looks. Work on the wall must be done before the paintings are asked.' },
  ],
  hints: [
    'Take one row as the lower edge of a painting, and write above each column how many free squares stand there without a gap. For a painting of height 2, which columns can it use?',
    'For one height the usable columns fall into runs. A run of 7 columns has 7 - w + 1 places for a painting of width w. So you need only know how often each run length occurs at each height.',
    'The same run of columns serves several heights, from the lowest column in it down to where it gets wider. Do you have to write it down for each of them? Two marks are enough, if you add up at the end.',
  ],
  asks: {
    views: { wall: { type: 'grid', label: 'wall', look: 'map' }, answer: { type: 'row', label: 'places for each painting' } },
    *steps({ wall, paintings }) {
      const all = paintings.map((p) => corners(wall, p)), done = (n) => ({ cells: paintings.map((_, i) => (i < n ? all[i].length : '')), tone: n ? { good: [n - 1] } : {} })
      const draw = (say, tone, n) => ({ say, wall: { rows: wall.map((row) => [...row]), top: range(0, wall[0].length), left: range(0, wall.length), tone }, answer: done(n) })
      yield draw('A wall with four rows of six squares. Three of them are taken.', { bad: block(0, 0, 4, 6).filter(([r, c]) => wall[r][c] === '#') }, 0)
      yield draw('The first painting is 2 wide and 2 high. Here is one place for it.', { good: block(0, 0, 2, 2) }, 0)
      yield draw('It can hang wherever its upper left corner lies on one of these squares. That makes 10.', { good: all[0] }, 1)
      yield draw('The second one is 3 wide and 1 high: 11 places, again marked by the upper left corner.', { good: all[1] }, 2)
      yield draw('1 wide and 3 high is another size. It has 8 places.', { good: all[2] }, 3)
      yield draw('4 wide and 2 high: three heights at the left edge, and at the lowest one also a square further to the right. That makes 4.', { good: all[3] }, 4)
    },
  },
  hidden: [
    { name: 'One free square', in: { wall: ['.'], paintings: [[1, 1], [1, 2], [2, 1]] }, breaks: 'Reading beyond the table. The two other paintings are larger than the wall.' },
    { name: 'One row', in: { wall: ['...#....'], paintings: [[1, 1], [3, 1], [4, 1], [5, 1], [1, 2]] }, breaks: 'Forgetting the run that touches the right edge. Nothing taken follows that would end it.', catches: ['Forgets runs at the right edge'] },
    { name: 'One column', in: { wall: ['.', '.', '#', '.', '.', '.'], paintings: [[1, 1], [1, 2], [1, 3], [2, 1], [3, 1]] }, breaks: 'Swapping width and height. A high painting fits here, a wide one never does.', catches: ['Mixes up width and height'] },
    { name: 'Wide enough for two', in: { wall: ['.....#', '#....#'], paintings: [[2, 1], [2, 2], [4, 1]] }, breaks: 'Counting how many of the paintings hang side by side. Places may overlap, so 2 fits into 5 squares four times.', catches: ['Counts paintings side by side'] },
    { name: 'A staircase', in: { wall: ['.....', '#....', '##...', '###..', '####.'], paintings: [[1, 1], [2, 2], [3, 3], [1, 4], [4, 1], [2, 3]] }, breaks: 'Dropping the columns that are lower than the next one. On a staircase each of them is the start of a run of its own.', catches: ['Counts runs instead of places'] },
    { name: 'All heights alike', in: { wall: ['....', '....', '....'], paintings: [[1, 1], [4, 3], [2, 3], [3, 2]] }, breaks: 'Starting a new run at each column although the height stays the same. Here every lower edge has just one.', catches: ['Counts runs instead of places'] },
    { name: 'A lamp in the middle', in: { wall: ['.....', '.....', '..#..', '.....', '.....'], paintings: [[2, 2], [3, 2], [2, 5], [5, 2], [3, 3]] }, breaks: 'Forgetting that a run gets wider again below the lamp. Its left and right part are runs of their own only up to there.', catches: ['Counts narrow runs inside wide ones again'] },
    { name: 'Thirty rows of forty', size: 40, make: (r, n) => ({ wall: paint(Math.max(1, n - 10), n, () => r.chance(0.9)), paintings: sizes(r, n, Math.min(8, n), Math.min(8, n)) }), breaks: 'A table with as many rows as columns. Only a wall that is not square shows it.', catches: ['Mixes up width and height', 'Counts runs instead of places'] },
    { name: 'Largest size, an empty wall', size: 1000, make: 'worst', breaks: 'Trying all places for each painting. All of them are free, so none of the 50,000 searches ends early.', catches: ['try-every-place'] },
    { name: 'Largest size, few lamps', size: 1000, make: 'random', breaks: 'Walking up from each square until something is in the way. With so few lamps that is often hundreds of rows.', catches: ['try-every-place', 'Counts narrow runs inside wide ones again'] },
    { name: 'Largest size, a large staircase', size: 1000, make: (r, n) => ({ wall: paint(n, n, (i, k) => k >= i), paintings: sizes(r, 50 * n, n, n) }), breaks: 'Writing a run down for each of its heights. Here every lower edge has up to a thousand runs with different heights.', catches: ['try-every-place'] },
    { name: 'Largest size, half of it taken', size: 1000, make: (r, n) => ({ wall: paint(n, n, () => r.chance(0.5)), paintings: sizes(r, 50 * n, Math.min(6, n), Math.min(6, n)) }), breaks: 'Giving each run an entry in a list and walking through the list for every painting. There are more than 300,000 runs.', catches: ['try-every-place'] },
    { name: 'One very long row', size: 1000, make: (r, n) => ({ wall: paint(1, n, () => r.chance(0.98)), paintings: sizes(r, n, Math.max(1, n >> 2), 1) }), breaks: 'Sizing the table by the longer side in both directions, or by the shorter one. The wall has one row and 1,000 columns.', catches: ['Counts runs instead of places'] },
  ],
  random(r, n) {
    if (n) return { wall: paint(n, n, () => r.chance(0.9999)), paintings: sizes(r, 50 * n, n, n) }
    const rows = r.int(1, 5), cols = r.int(1, 6), share = r.pick([0.6, 0.8, 0.95])
    return { wall: paint(rows, cols, () => r.chance(share)), paintings: sizes(r, r.int(1, 6), cols + 1, rows + 1) }
  },
  worst: (n) => ({ wall: paint(n, n, () => true), paintings: range(0, 50 * n).map((i) => [1 + (i * 7) % n, 1 + (i * 13) % n]) }),

  approaches: [
    {
      id: 'try-every-place',
      name: 'Try every place for each painting',
      time: 'O(r · c · n)', space: 'O(r · c)', growth: false,
      cost: 'With a table of sums one place costs four looks, no matter how large the painting is. But a painting can have a million places, and for 50,000 of them that makes tens of billions.',
      idea: [
        'Count for every corner of the squares how many taken ones lie above and to the left of it. Then the number in any rectangle follows from four of these counts: the whole part, minus what is above, minus what is to the left, plus the corner that was taken off twice.',
        'For each painting go through all places for its upper left corner, and count those whose rectangle has no taken square in it.',
      ],
      right: 'A painting covers nothing exactly when no square below it is taken, and the sum tells that for certain. All places inside the wall are tried, each of them once.',
      use: 'For a few paintings. It can also list the places, not only count them.',
      views: { wall: { type: 'grid', label: 'wall', look: 'map' }, sums: { type: 'grid', label: 'taken squares above and to the left' }, answer: { type: 'row', label: 'places for each painting' } },
      *steps({ wall, paintings }) {
        const rows = wall.length, cols = wall[0].length, board = { rows: wall.map((row) => [...row]), top: range(0, cols), left: range(0, rows) }
        const table = range(0, rows + 1).map((r) => range(0, cols + 1).map((c) => block(0, 0, r, c).filter(([i, k]) => wall[i][k] === '#').length)), out = []
        const sums = (tone = {}) => ({ rows: table, top: range(0, cols + 1), left: range(0, rows + 1), tone }), answer = (tone = {}) => ({ cells: paintings.map((_, i) => out[i] ?? ''), tone })
        yield { at: 'sums', say: 'Count the taken squares in every rectangle that begins in the upper left corner.', vars: {}, wall: { ...board, tone: { bad: block(0, 0, rows, cols).filter(([r, c]) => wall[r][c] === '#') } }, sums: sums(), answer: answer() }
        for (const [n, [wide, tall]] of paintings.entries()) {
          const good = corners(wall, [wide, tall]), fitsIn = wide <= cols && tall <= rows
          if (!n && fitsIn) {
            const s = [[tall, wide], [0, wide], [tall, 0], [0, 0]].map(([r, c]) => table[r][c])
            yield { at: ['size', 'look'], say: `Painting 0 is ${wide} wide and ${tall} high. First place: ${s[0]} − ${s[1]} − ${s[2]} + ${s[3]} = ${s[0] - s[1] - s[2] + s[3]} squares are taken there.`, vars: { wide, tall }, wall: { ...board, tone: { [good.some((x) => `${x}` === '0,0') ? 'good' : 'bad']: block(0, 0, tall, wide) } }, sums: sums({ now: [[tall, wide]], pair: [[0, wide], [tall, 0]], kept: [[0, 0]] }), answer: answer({ now: [n] }) }
          }
          out.push(good.length)
          const tried = fitsIn ? (rows - tall + 1) * (cols - wide + 1) : 0
          yield { at: ['size', ...(fitsIn ? ['look'] : []), 'keep'], say: fitsIn ? `Painting ${n}, ${wide} wide and ${tall} high: ${some(tried, 'place')} inside the wall, ${good.length} of them free. The upper left corners are marked.` : `Painting ${n}, ${wide} wide and ${tall} high, is larger than the wall. It has no place.`, vars: { wide, tall }, wall: { ...board, tone: { good } }, sums: sums(), answer: answer({ good: [n] }) }
        }
        return out
      },
      code: {
        python: `
def places_for(wall, paintings):
    rows, cols = len(wall), len(wall[0])
    taken = [[0] * (cols + 1)]                       #@ sums
    for row in wall:                                 #@ sums
        line, many = [0], 0                          #@ sums
        for c, x in enumerate(row):                  #@ sums
            many += x == "#"                         #@ sums
            line.append(taken[-1][c + 1] + many)     #@ sums
        taken.append(line)                           #@ sums
    places = []
    for wide, tall in paintings:                     #@ size
        free = 0                                     #@ size
        for r in range(rows - tall + 1):             #@ size
            top, low = taken[r], taken[r + tall]     #@ look
            for c in range(cols - wide + 1):         #@ look
                if low[c + wide] - top[c + wide] - low[c] + top[c] == 0:   #@ look
                    free += 1
        places.append(free)                          #@ keep
    return places
`,
        js: `
function placesFor(wall, paintings) {
  const rows = wall.length, cols = wall[0].length;
  const taken = [new Int32Array(cols + 1)];          //@ sums
  for (let r = 0; r < rows; r++) {                   //@ sums
    const line = new Int32Array(cols + 1);           //@ sums
    for (let c = 0, many = 0; c < cols; c++) {       //@ sums
      if (wall[r][c] === '#') many++;                //@ sums
      line[c + 1] = taken[r][c + 1] + many;          //@ sums
    }
    taken.push(line);                                //@ sums
  }
  return paintings.map(([wide, tall]) => {           //@ size
    let free = 0;                                    //@ size
    for (let r = 0; r + tall <= rows; r++) {         //@ size
      const top = taken[r], low = taken[r + tall];   //@ look
      for (let c = 0; c + wide <= cols; c++) {       //@ look
        if (low[c + wide] - top[c + wide] - low[c] + top[c] === 0) free++;     //@ look
      }
    }
    return free;                                     //@ keep
  });
}
`,
        java: `
class Solution {
  static int[] placesFor(String[] wall, int[][] paintings) {
    int rows = wall.length, cols = wall[0].length();
    int[][] taken = new int[rows + 1][cols + 1];     //@ sums
    for (int r = 0; r < rows; r++) {                 //@ sums
      int many = 0;                                  //@ sums
      for (int c = 0; c < cols; c++) {               //@ sums
        if (wall[r].charAt(c) == '#') many++;        //@ sums
        taken[r + 1][c + 1] = taken[r][c + 1] + many;              //@ sums
      }
    }
    int[] places = new int[paintings.length];
    for (int n = 0; n < places.length; n++) {
      int wide = paintings[n][0], tall = paintings[n][1], free = 0;        //@ size
      for (int r = 0; r + tall <= rows; r++) {       //@ size
        int[] top = taken[r], low = taken[r + tall]; //@ look
        for (int c = 0; c + wide <= cols; c++) {     //@ look
          if (low[c + wide] - top[c + wide] - low[c] + top[c] == 0) free++;    //@ look
        }
      }
      places[n] = free;                              //@ keep
    }
    return places;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> placesFor(const vector<string>& wall, const vector<vector<int>>& paintings) {
  int rows = wall.size(), cols = wall[0].size();
  vector<vector<int>> taken(rows + 1, vector<int>(cols + 1));      //@ sums
  for (int r = 0; r < rows; r++) {                   //@ sums
    int many = 0;                                    //@ sums
    for (int c = 0; c < cols; c++) {                 //@ sums
      if (wall[r][c] == '#') many++;                 //@ sums
      taken[r + 1][c + 1] = taken[r][c + 1] + many;  //@ sums
    }
  }
  vector<int> places;
  for (auto& size : paintings) {
    int wide = size[0], tall = size[1], free = 0;    //@ size
    for (int r = 0; r + tall <= rows; r++) {         //@ size
      const vector<int>&top = taken[r], &low = taken[r + tall];    //@ look
      for (int c = 0; c + wide <= cols; c++) {       //@ look
        if (low[c + wide] - top[c + wide] - low[c] + top[c] == 0) free++;      //@ look
      }
    }
    places.push_back(free);                          //@ keep
  }
  return places;
}
`,
      },
    },
    {
      id: 'mark-runs-and-add-up',
      name: 'Mark runs at their two heights and add up',
      time: 'O(r · c + n)', space: 'O(r · c)', growth: false,
      cost: 'In each row every column comes onto the stack at most once and leaves it once, with two marks. Then the table of all sizes is walked twice, and a painting is one look into it. For the largest wall that makes a few million steps.',
      idea: [
        'Take one row as the lower edge of the painting. Above each column stands a number of free squares. For a painting of height h only columns with at least h of them count, and they fall into runs. A run of width L has L − w + 1 places for a painting of width w.',
        'So count in a table how many runs of each width there are at each height. A run stays the same for several heights: from its lowest column down to its higher neighbour, where it becomes part of a wider one. Write +1 at its highest height and −1 at the one where it ends. A stack of growing heights finds all runs of a row in one walk.',
        'In the end add up from the top height downwards, and every −1 stops its run. Then go through each height from wide to narrow. Add up the runs to get how many are at least w wide, and add these up once more: that gives the places.',
      ],
      right: 'A place for a painting has exactly one lower edge and lies in exactly one run of that row at its height, so nothing is counted twice. And a run that is L wide counts once for each of the widths w to L in the second sum, which are its L − w + 1 places. After that the table holds the answer for every size.',
      use: 'When many sizes are asked about one plan. Marking only the two ends and adding up once at the end helps wherever something holds for a whole range of values.',
      views: { wall: { type: 'grid', label: 'wall', look: 'map' }, height: { type: 'row', label: 'free squares above, this one included' }, runs: { type: 'grid', label: 'runs: height down, width across' } },
      *steps({ wall, paintings }) {
        const rows = wall.length, cols = wall[0].length, board = { rows: wall.map((row) => [...row]), top: range(0, cols), left: range(0, rows) }
        const runs = range(0, rows + 2).map(() => Array(cols + 1).fill(0)), heights = Array(cols).fill(0)
        const table = (tone = {}) => ({ rows: range(1, rows + 1).map((h) => range(1, cols + 1).map((w) => runs[h][w])), top: range(1, cols + 1), left: range(1, rows + 1), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter(([h]) => h > 0 && h <= rows).map(([h, w]) => [h - 1, w - 1])])) })
        for (const r of range(0, rows)) {
          for (const c of range(0, cols)) heights[c] = wall[r][c] === '.' ? heights[c] + 1 : 0
          const found = runsOf(heights)
          if (!r || !found.length) yield { at: 'grow', say: r ? `Row ${r} as the lower edge: nothing in it is free, so there are no runs.` : 'Row 0 is the lower edge. Above each column stands the number of free squares, counted from this row.', vars: {}, wall: { ...board, tone: { now: range(0, cols).map((c) => [r, c]) } }, height: { cells: [...heights], tone: {} }, runs: table() }
          if (!found.length) continue
          for (const { tall, low, wide } of found) { runs[tall][wide]++; runs[low][wide]-- }
          const big = found.reduce((a, b) => (b.tall * b.wide > a.tall * a.wide ? b : a))
          yield {
            at: [...(r ? ['grow'] : []), 'stack', 'marks'], vars: {},
            say: `${r ? `Row ${r} as the lower edge: ${some(found.length, 'run')}` : found.length === 1 ? 'There is 1 run' : `There are ${found.length} runs`}. The marked one is ${big.wide} wide and reaches up to height ${big.tall}: +1 there, ${big.low ? `and −1 at height ${big.low}, where it gets wider` : 'and nothing ends it below'}.`,
            wall: { ...board, tone: { good: block(r - big.tall + 1, big.left, big.tall, big.wide) } }, height: { cells: [...heights], tone: { good: range(big.left, big.left + big.wide) } },
            runs: table({ good: found.map((x) => [x.tall, x.wide]), bad: found.map((x) => [x.low, x.wide]).filter(([h, w]) => !found.some((y) => y.tall === h && y.wide === w)) }),
          }
        }
        const still = { ...board, tone: {} }, blank = { cells: Array(cols).fill('') }
        yield { at: 'sum', say: 'All rows are through. Now add up, first from the top height downwards.', vars: {}, wall: still, height: blank, runs: table() }
        for (let h = rows; h > 0; h--) for (let w = 1; w <= cols; w++) runs[h][w] += runs[h + 1][w]
        yield { at: 'down', say: 'Each height takes over what stands at the next higher one. Now every number says how many runs of this width there are at this height.', vars: {}, wall: still, height: blank, runs: table({ now: range(1, rows).flatMap((h) => range(1, cols + 1).map((w) => [h, w])) }) }
        for (let h = 1; h <= rows; h++) {
          const before = runs[h].slice(1)
          let many = 0, total = 0
          for (let w = cols; w > 0; w--) { many += runs[h][w]; total += many; runs[h][w] = total }
          if (before.some((x) => x)) yield { at: 'wide', say: `Height ${h}, from wide to narrow: a run gives 1 place for its own width, 2 for the next smaller one and so on.${cols < 7 ? ` So ${join(before)} ${cols === 1 ? 'stays' : 'become'} ${join(runs[h].slice(1))}.` : ''}`, vars: {}, wall: still, height: blank, runs: table({ now: range(1, cols + 1).map((w) => [h, w]) }) }
        }
        const out = paintings.map(([wide, tall]) => runs[tall]?.[wide] ?? 0), inside = paintings.filter(([wide, tall]) => wide <= cols && tall <= rows)
        yield { at: 'read', say: `The table now holds the places for every size. The ${paintings.length === 1 ? 'painting has' : 'paintings have'} ${join(out)}.`, vars: {}, wall: still, height: blank, runs: table({ good: inside.map(([wide, tall]) => [tall, wide]) }) }
        return out
      },
      code: {
        python: `
def places_for(wall, paintings):
    rows, cols = len(wall), len(wall[0])
    runs = [[0] * (cols + 1) for _ in range(rows + 2)]             # by height and width
    height = [0] * (cols + 1)
    for row in wall:
        edges, talls = [0], [0]                      # the stack: first column, height
        for c, x in enumerate(row + "#"):
            h = height[c] = height[c] + 1 if x == "." else 0       #@ grow
            left = c
            while talls[-1] > h:                     #@ stack
                tall, left = talls.pop(), edges.pop()              #@ stack
                runs[tall][c - left] += 1            #@ marks
                runs[max(talls[-1], h)][c - left] -= 1             #@ marks
            if talls[-1] < h:                        #@ stack
                talls.append(h)
                edges.append(left)
    for h in range(rows, 0, -1):                     #@ sum
        runs[h] = [a + b for a, b in zip(runs[h], runs[h + 1])]    #@ down
    for h in range(1, rows + 1):
        line, many, total = runs[h], 0, 0            #@ wide
        for w in range(cols, 0, -1):                 #@ wide
            many += line[w]                          #@ wide
            total += many                            #@ wide
            line[w] = total                          #@ wide
    return [runs[tall][wide] if tall <= rows and wide <= cols else 0       #@ read
            for wide, tall in paintings]             #@ read
`,
        js: `
function placesFor(wall, paintings) {
  const rows = wall.length, cols = wall[0].length;
  const numbers = () => new Int32Array(cols + 2);
  const runs = Array.from({ length: rows + 2 }, numbers);   // by height and width
  const height = numbers(), edges = numbers(), talls = numbers();         // stack
  for (const row of wall) {
    let size = 1;                                    // a height of 0 always lies below
    for (let c = 0; c <= cols; c++) {
      const h = row[c] === '.' ? height[c] + 1 : 0;  //@ grow
      height[c] = h;                                 //@ grow
      let left = c;
      while (talls[size - 1] > h) {                  //@ stack
        size--;                                      //@ stack
        left = edges[size];                          //@ stack
        runs[talls[size]][c - left]++;               //@ marks
        runs[Math.max(talls[size - 1], h)][c - left]--;            //@ marks
      }
      if (talls[size - 1] < h) {                     //@ stack
        talls[size] = h;
        edges[size++] = left;
      }
    }
  }
  for (let h = rows; h > 0; h--) {                   //@ sum
    for (let w = 1; w <= cols; w++) runs[h][w] += runs[h + 1][w];          //@ down
  }
  for (let h = 1; h <= rows; h++) {
    let many = 0, total = 0;                         //@ wide
    for (let w = cols; w > 0; w--) {                 //@ wide
      many += runs[h][w];                            //@ wide
      total += many;                                 //@ wide
      runs[h][w] = total;                            //@ wide
    }
  }
  return paintings.map(([wide, tall]) =>             //@ read
    (tall <= rows && wide <= cols ? runs[tall][wide] : 0));        //@ read
}
`,
        java: `
class Solution {
  static int[] placesFor(String[] wall, int[][] paintings) {
    int rows = wall.length, cols = wall[0].length();
    int[][] runs = new int[rows + 2][cols + 1];      // by height and width
    int[] height = new int[cols + 1];
    int[] edges = new int[cols + 2], talls = new int[cols + 2];    // the stack
    for (String row : wall) {
      int size = 1;                                  // a height of 0 always lies below
      for (int c = 0; c <= cols; c++) {
        int h = c < cols && row.charAt(c) == '.' ? height[c] + 1 : 0;      //@ grow
        height[c] = h;                               //@ grow
        int left = c;
        while (talls[size - 1] > h) {                //@ stack
          size--;                                    //@ stack
          left = edges[size];                        //@ stack
          runs[talls[size]][c - left]++;             //@ marks
          runs[Math.max(talls[size - 1], h)][c - left]--;          //@ marks
        }
        if (talls[size - 1] < h) {                   //@ stack
          talls[size] = h;
          edges[size++] = left;
        }
      }
    }
    for (int h = rows; h > 0; h--) {                 //@ sum
      for (int w = 1; w <= cols; w++) runs[h][w] += runs[h + 1][w];        //@ down
    }
    for (int h = 1; h <= rows; h++) {
      int many = 0, total = 0;                       //@ wide
      for (int w = cols; w > 0; w--) {               //@ wide
        many += runs[h][w];                          //@ wide
        total += many;                               //@ wide
        runs[h][w] = total;                          //@ wide
      }
    }
    int[] places = new int[paintings.length];        //@ read
    for (int i = 0; i < places.length; i++) {        //@ read
      int wide = paintings[i][0], tall = paintings[i][1];          //@ read
      places[i] = tall <= rows && wide <= cols ? runs[tall][wide] : 0;     //@ read
    }
    return places;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> placesFor(const vector<string>& wall, const vector<vector<int>>& paintings) {
  int rows = wall.size(), cols = wall[0].size();
  vector<vector<int>> runs(rows + 2, vector<int>(cols + 1));       // by height and width
  vector<int> height(cols + 1), edges(cols + 2), talls(cols + 2);  // and the stack
  for (const string& row : wall) {
    int size = 1;                                    // a height of 0 always lies below
    for (int c = 0; c <= cols; c++) {
      int h = c < cols && row[c] == '.' ? height[c] + 1 : 0;       //@ grow
      height[c] = h;                                 //@ grow
      int left = c;
      while (talls[size - 1] > h) {                  //@ stack
        size--;                                      //@ stack
        left = edges[size];                          //@ stack
        runs[talls[size]][c - left]++;               //@ marks
        runs[max(talls[size - 1], h)][c - left]--;   //@ marks
      }
      if (talls[size - 1] < h) {                     //@ stack
        talls[size] = h;
        edges[size++] = left;
      }
    }
  }
  for (int h = rows; h > 0; h--) {                   //@ sum
    for (int w = 1; w <= cols; w++) runs[h][w] += runs[h + 1][w];          //@ down
  }
  for (int h = 1; h <= rows; h++) {
    int many = 0, total = 0;                         //@ wide
    for (int w = cols; w > 0; w--) {                 //@ wide
      many += runs[h][w];                            //@ wide
      total += many;                                 //@ wide
      runs[h][w] = total;                            //@ wide
    }
  }
  vector<int> places;
  for (auto& p : paintings) {                        //@ read
    int wide = p[0], tall = p[1];                    //@ read
    places.push_back(tall <= rows && wide <= cols ? runs[tall][wide] : 0);         //@ read
  }
  return places;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Mixes up width and height', js: quick({ read: 'runs[wide]?.[tall] ?? 0' }) },
    { name: 'Counts narrow runs inside wide ones again', js: quick({ low: '' }) },
    { name: 'Counts runs instead of places', js: quick({ count: 'many += runs[h][w]; runs[h][w] = many;' }) },
    { name: 'Counts paintings side by side', js: quick({ count: '', read: '{ let sum = 0; for (let w = wide; w <= cols && tall <= rows; w++) sum += runs[tall][w] * Math.floor(w / wide); return sum; }' }) },
    { name: 'Forgets runs at the right edge', js: quick({ end: '' }) },
  ],
  mistakes: [
    { title: 'Width and height swapped', text: 'The pair says width first, the table has the height first. On a square wall that looks nearly the same from both sides the results can look right for a long time.', wrong: 'Mixes up width and height', shows: { wall: ['....'], paintings: [[3, 1], [1, 3]] } },
    { title: 'The mark where a run ends', text: 'Below the higher of its two neighbours a run is only a part of a wider one. Without the −1 there it goes on counting beside the wider one, and its places are counted twice.', wrong: 'Counts narrow runs inside wide ones again', shows: { wall: ['#..', '...'], paintings: [[1, 1], [2, 1]] } },
    { title: 'One sum too few', text: 'One walk from wide to narrow gives the number of runs that are wide enough. How many places each of them has needs a second sum over the first.', wrong: 'Counts runs instead of places', shows: { wall: ['.....'], paintings: [[3, 1]] } },
    { title: 'Places may overlap', text: 'The question is where one painting could hang, not how many of them fit at the same time. A run of 5 has 4 places for width 2, and not 2.', wrong: 'Counts paintings side by side', shows: { wall: ['.....'], paintings: [[2, 1]] } },
    { title: 'Nothing ends the last run', text: 'Runs are written down when a lower column follows. At the right edge none does, so put a column of height 0 behind the last one.', wrong: 'Forgets runs at the right edge', shows: { wall: ['#...'], paintings: [[2, 1]] } },
  ],
  questions: [
    { q: 'Why are equal heights not put onto the stack twice?', a: 'They belong to the same run. The column that came first already stands for it, so a column of the same height changes nothing.' },
    { q: 'What if a painting may be turned by a quarter?', a: 'Look up both sizes, width by height and height by width, and add them. For a square painting count only once.' },
    { q: 'What if paintings are hung for good, one after the other?', a: 'Then the wall changes, and the table with it. For a few paintings work it out anew each time. For many of them no way with a single table is known, and the wall is cut into pieces that are kept up to date one by one.' },
    { q: 'How do I find the largest painting that still fits?', a: 'Go through the table and take the largest area among the sizes with at least one place. The stack alone can do it too: the largest free rectangle is always one of the runs at its highest height.' },
    { q: 'How large can the numbers get?', a: 'No size has more places than the wall has squares, so at most a million. The marks in between stay in the same range, because no row has more runs than columns.' },
  ],
  related: ['count-all-rectangles-of-ones', 'add-to-many-ranges', 'sums-of-rectangles-in-a-grid'],
}
