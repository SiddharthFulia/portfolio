const MOD = 1000000007
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, bottom, right) => range(top, bottom + 1).flatMap((r) => range(left, right + 1).map((c) => [r, c]))
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const some = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const stairs = (h) => (h * (h + 1)) / 2
const paint = (rows, cols, whole) => range(0, rows).map((r) => range(0, cols).map((c) => (whole(r, c) ? '1' : '0')).join(''))
const shapeOf = (n) => [Math.max(1, Math.min(600, n >> 2)), n]
// The largest photo without a broken dot: every crop is a choice of two edges, twice
const allOfThem = ({ photo }) => {
  const r = photo.length, c = photo[0].length, sizes = (n) => (BigInt(n) * BigInt(n + 1) * BigInt(n + 2)) / 6n
  return [stairs(r) * stairs(c), Number((sizes(r) * sizes(c)) % BigInt(MOD))]
}
// The heights above row r, and how low it gets from each column to column c
const heightsAt = (photo, r) => range(0, photo[0].length).map((c) => { let h = 0; while (h <= r && photo[r - h][c] === '1') h++; return h })
const lowest = (height, c) => range(0, c + 1).map((k) => Math.min(...height.slice(k, c + 1)))
// The solution with a stack in JavaScript, with the parts exchanged in which the wrong ones differ
const carry = ({ skip = '', drop = 'while (height[stack.at(-1)] >= h) stack.pop();', layers = '(h * (h + 1)) / 2', widen = '+ wide * tall[p] ', rest = 'total = (total + dots[c]) % 1000000007;', end = 'total' }) => `
function allCrops(photo) {
  const cols = photo[0].length, height = new Array(cols + 1).fill(0);
  const files = new Array(cols + 1).fill(0), tall = new Array(cols + 1).fill(0), dots = new Array(cols + 1).fill(0);
  height[0] = -1;
  let count = 0, total = 0;
  for (const row of photo) {
    const stack = [0];
    for (let c = 1; c <= cols; c++) {
      const h = (height[c] = row[c - 1] === '1' ? height[c] + 1 : 0);
      ${skip}
      ${drop}
      const p = stack.at(-1), wide = c - p, layers = ${layers};
      files[c] = files[p] + wide * h;
      tall[c] = tall[p] + wide * layers;
      dots[c] = dots[p] ${widen}+ (layers * wide * (wide + 1)) / 2;
      stack.push(c);
      count += files[c];
      ${rest}
    }
  }
  return [count, ${end}];
}
`

export default {
  rank: 24005,
  title: 'Count all rectangles of ones',
  also: ['count submatrices with all ones', 'sum of areas of all all-ones submatrices', 'number of rectangles of ones', 'total area of all rectangles of ones'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'dp-grids'],
  parts: { matrices: 'rectangles', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['monotonic stack', 'matrix', 'counting', 'dynamic programming'],
  topics: ['stacks'],
  about: 'A photo has broken dots. Every crop without one becomes a file: how many files is that, and how many dots do they hold?',

  task: [
    'The chip of an old camera has broken dots. In `photo` each text is one row of a picture, with `1` for a good dot and `0` for a broken one.',
    'A collector cuts out every rectangle that has only good dots, from a single dot up to the largest one, and saves each as a file of its own. Two rectangles at different places are two files, even if they look alike, and one may lie inside another.',
    'Return two numbers: how many files there are, and how many dots they hold all together. A dot counts once for each file it is in. The second number can be huge, so give what is left of it after division by 1,000,000,007. The first one is wanted as it is.',
  ],
  call: {
    name: 'allCrops',
    takes: { photo: { type: 'string[]', label: 'Rows of the photo', least: 1, upTo: 600, most: 5 } },
    gives: 'long[]',
    valid({ photo }) {
      const cols = photo[0].length
      if (!cols || photo.some((row) => row.length !== cols)) return 'Photo: all rows need the same number of dots, at least one.'
      if (cols > 2500) return 'Photo: at most 2,500 dots in a row.'
      if (photo.some((row) => /[^01]/.test(row))) return 'Photo: use 1 for a good dot and 0 for a broken one.'
    },
  },
  examples: [
    { in: { photo: ['00110', '10111', '11111'] }, out: [38, 92], why: 'Sorted by their lower edge: 3 files end in row 0, 10 in row 1 and 25 in row 2. Together they hold 92 dots.' },
    { in: { photo: ['11', '01'] }, out: [5, 7], why: 'Three single dots, one pair side by side and one pair upright: 3 + 2 + 2 = 7 dots.' },
    { in: { photo: ['10110'] }, out: [4, 5], why: 'Three single dots and the pair in the middle. The broken dot keeps the first one apart from it.' },
  ],
  limits: [
    { is: '1 to 600 rows', so: 'A file can begin and end in any row. That alone makes 180,300 choices.' },
    { is: '1 to 2,500 dots in a row', met: ({ photo }) => photo[0].length === 2500, so: 'With both sides there are up to 1.5 million dots and more than 560 billion files. They have to be counted without being touched one by one.' },
    { is: 'The number of files has up to 12 digits', met: ({ photo }) => photo.length === 600 && photo[0].length === 2500 && !photo.some((row) => row.includes('0')), so: 'It needs 64 bits. All dots together can have 17 digits, which a JavaScript number no longer holds exactly.' },
  ],
  hints: [
    'Every rectangle has exactly one lower right corner. How many files end at a given dot, if you know how many good dots stand on top of each other in each column?',
    'Go left from the corner. The height that is still possible only ever goes down, like stairs. What changes in these stairs when you move the corner one column to the right?',
    'From the last column that is lower, the stairs are the same as they were there, only further away. So carry its results over. For the dots you need a third number: what do all those files gain when each gets one column wider?',
  ],
  asks: {
    views: { photo: { type: 'grid', label: 'photo: 0 is a broken dot', look: 'map' } },
    *steps({ photo }) {
      const draw = (say, tone = {}) => ({ say, photo: { rows: photo.map((row) => [...row]), top: range(0, 5), left: range(0, 3), tone } })
      yield draw('A photo with three rows of five dots. Three dots are broken.', { bad: block(0, 0, 2, 4).filter(([r, c]) => photo[r][c] === '0') })
      yield draw('Each good dot alone is a file, that makes 11 files with one dot.', { good: block(0, 0, 2, 4).filter(([r, c]) => photo[r][c] === '1') })
      yield draw('This is a file too, with 2 times 3 = 6 dots. It may overlap with others or hold smaller ones.', { good: block(1, 2, 2, 4) })
      yield draw('Not this one: a broken dot lies inside.', { pair: block(1, 0, 2, 2), bad: [[1, 1]] })
      yield draw('All files together: 38. Their dots, each counted as often as it is saved: 92.', { good: block(0, 0, 2, 4).filter(([r, c]) => photo[r][c] === '1') })
    },
  },
  hidden: [
    { name: 'A single good dot', in: { photo: ['1'] }, breaks: 'Measuring the width as the distance between two columns. From column 0 to itself that is 0, but there is one file with one dot.' },
    { name: 'A single broken dot', in: { photo: ['0'] }, breaks: 'Starting with at least one file. Here is nothing to save, so both numbers are 0.' },
    { name: 'A gap in one row', in: { photo: ['1101'] }, breaks: 'Passing over a broken dot without clearing the stack. Then the last dot is joined to the first two across the gap.', catches: ['Passes over a broken dot and keeps the stack'] },
    { name: 'One column, one gap', in: { photo: ['1', '1', '0', '1'] }, breaks: 'Counting only the highest file of each width. In row 1 the height is 2, but a file with one dot ends there as well.', catches: ['Adds only the highest file of each width'] },
    { name: 'The skyline falls', in: { photo: ['100', '110', '111'] }, breaks: 'Starting anew when a column is lower than the one before. A flat file still reaches back over the higher columns.', catches: ['Starts anew when the heights fall'] },
    { name: 'One step up', in: { photo: ['0011', '1111'] }, breaks: 'Carrying the dots over as they are. The flat files of row 1 get wider on the way to the last column, and each gains a dot for every column.', catches: ['Forgets that the carried files get wider'] },
    { name: 'A tower in the middle', in: { photo: ['01010', '01110', '11111'] }, breaks: 'Taking the stairs of the neighbour when it is higher. In row 2 the heights are 1, 3, 2, 3, 1, so they rise and fall twice.', catches: ['Starts anew when the heights fall', 'Forgets that the carried files get wider'] },
    { name: 'Forty rows by chance', size: 60, make: (r, n) => ({ photo: paint(Math.max(1, Math.min(n, 40)), n, () => r.chance(0.8)) }), breaks: 'Any step that is right only for single rows or for full rectangles. One dot in five is broken, so stairs of all shapes turn up.', catches: ['Passes over a broken dot and keeps the stack', 'Adds only the highest file of each width', 'Starts anew when the heights fall', 'Forgets that the carried files get wider'] },
    { name: 'Largest size, half is broken', size: 2500, make: 'random', breaks: 'Reaching back over a broken dot. Here every second one is broken, so about 750,000 gaps lie between the files.', catches: ['Passes over a broken dot and keeps the stack', 'Adds only the highest file of each width'] },
    { name: 'Largest size, all good', size: 2500, make: 'worst', want: allOfThem, breaks: 'Walking left from every dot. Nothing stops the walk before the edge, so that makes 1.9 billion looks.', catches: ['walk-left'] },
    { name: 'Largest size, five broken dots', size: 2500, make: (r, n) => { const [rows, cols] = shapeOf(n), broken = new Set(r.list(5, () => r.int(0, rows * cols - 1))); return { photo: paint(rows, cols, (i, j) => !broken.has(i * cols + j)) } }, breaks: 'Letting the sum grow to the end. It has 17 digits here, and a JavaScript number keeps only about 15 to 16 of them.', catches: ['walk-left', 'Takes the remainder only at the end'] },
    { name: 'Largest size, one broken dot', size: 2500, make: (r, n) => { const [rows, cols] = shapeOf(n); return { photo: paint(rows, cols, (i, j) => i !== rows >> 1 || j !== cols >> 1) } }, breaks: 'Adding up first and dividing at the end. The sum passes 9,007,199,254,740,992, and from there on a JavaScript number leaves out single dots.', catches: ['walk-left', 'Takes the remainder only at the end'] },
    { name: 'Largest size, a long slope', size: 2500, make: (r, n) => { const [rows, cols] = shapeOf(n); return { photo: paint(rows, cols, (i, j) => rows - 1 - i <= j) } }, breaks: 'Walking down the stairs for every dot. Near the lower edge they have 600 steps, each one dot high.', catches: ['walk-left', 'Takes the remainder only at the end'] },
  ],
  random(r, n) {
    if (n) { const [rows, cols] = shapeOf(n); return { photo: paint(rows, cols, () => r.chance(0.5)) } }
    const share = r.pick([0.5, 0.7, 0.9])
    return { photo: paint(r.int(1, 4), r.int(1, 5), () => r.chance(share)) }
  },
  worst: (n) => ({ photo: paint(...shapeOf(n), () => true) }),

  approaches: [
    {
      id: 'walk-left',
      name: 'Walk left from every dot',
      time: 'O(r · c²)', space: 'O(c)', growth: false,
      cost: 'For each of the r · c dots up to c columns are looked at. In a photo of 600 by 2,500 good dots that makes 1.9 billion looks.',
      idea: [
        'Sort the files by their lower right corner. Each has exactly one, so no file is counted twice.',
        'For each column keep the height: how many good dots stand on top of each other from the current row upwards. From the corner walk to the left and remember the lowest height on the way. If it is 3, then three files of this width end here, with one, two and three rows.',
        'Their dots are the width times 1 + 2 + 3. When the height gets to 0, a broken dot is in the way and no wider file can end here.',
      ],
      right: 'A file with a given width ends at the corner exactly when each of its columns is high enough. So its height can be anything from 1 up to the lowest of these columns, and that is what the walk adds up. All widths and all corners are looked at, so no file is left out.',
      use: 'For photos with a few hundred dots in a row, or when broken dots are so frequent that each walk ends soon.',
      views: { photo: { type: 'grid', label: 'photo', look: 'map' }, height: { type: 'row', bars: true, label: 'height: good dots upwards from this row' } },
      *steps({ photo }) {
        const rows = photo.length, cols = photo[0].length, map = photo.map((row) => [...row])
        let count = 0, total = 0
        const draw = (at, say, tone, height, marks = {}) => ({ at, say, vars: { count, total }, photo: { rows: map, top: range(0, cols), left: range(0, rows), tone }, height: { cells: height, ...marks } })
        yield draw('begin', 'Nothing is counted yet. The heights start at 0 and are brought up to date in each row.', {}, Array(cols).fill(0))
        for (let r = 0; r < rows; r++) {
          const height = heightsAt(photo, r), gaps = []
          for (let c = 0; c < cols; c++) {
            if (!height[c]) { gaps.push(c); continue }
            const low = lowest(height, c), from = low.findIndex((x) => x > 0), steps = low.slice(from).reverse(), files = steps.reduce((s, x) => s + x, 0), dots = steps.reduce((s, x, i) => s + (i + 1) * stairs(x), 0)
            count += files; total = (total + dots) % MOD
            yield draw(['heights', 'walk', 'files', 'dots'], `Row ${r}, column ${c}: ${steps.length === 1 ? `height ${steps[0]}, and then ${from ? 'a broken dot' : 'the edge'}` : `to the left the height allows ${join(steps)}`}. So ${some(files, 'file')} with ${some(dots, 'dot')} ${files === 1 ? 'ends' : 'end'} here.`,
              { pair: range(from, c + 1).flatMap((k) => range(r - low[k] + 1, r + 1).map((i) => [i, k])).filter(([i, k]) => i !== r || k !== c), now: [[r, c]] }, height, { at: { c }, tone: { now: [c], pair: range(from, c) } })
          }
          if (gaps.length === cols) yield draw('heights', `Row ${r} has no good dot, so no file ends there.`, { bad: gaps.map((c) => [r, c]) }, height)
        }
        yield draw('end', `Every dot was a corner once. ${some(count, 'file')}, and ${some(total, 'dot')} in all.`, {}, heightsAt(photo, rows - 1))
        return [count, total]
      },
      code: {
        python: `
def all_crops(photo):
    cols = len(photo[0])
    height = [0] * cols                              #@ begin
    count = total = 0                                #@ begin
    for row in photo:
        for c in range(cols):
            height[c] = height[c] + 1 if row[c] == "1" else 0    #@ heights
        for c in range(cols):
            low, k = height[c], c
            while k >= 0 and low > 0:
                low = min(low, height[k])            #@ walk
                wide = c - k + 1                     #@ walk
                count += low                         #@ files
                total += wide * (low * (low + 1) // 2)           #@ dots
                k -= 1
        total %= 1000000007                          #@ dots
    return [count, total]                            #@ end
`,
        js: `
function allCrops(photo) {
  const cols = photo[0].length;
  const height = new Array(cols).fill(0);            //@ begin
  let count = 0, total = 0;                          //@ begin
  for (const row of photo) {
    for (let c = 0; c < cols; c++) {
      height[c] = row[c] === '1' ? height[c] + 1 : 0;            //@ heights
    }
    for (let c = 0; c < cols; c++) {
      let low = height[c], sum = 0;
      for (let k = c; k >= 0 && low > 0; k--) {
        if (height[k] < low) low = height[k];        //@ walk
        const wide = c - k + 1;                      //@ walk
        count += low;                                //@ files
        sum += wide * ((low * (low + 1)) / 2);       //@ dots
      }
      total = (total + sum) % 1000000007;            //@ dots
    }
  }
  return [count, total];                             //@ end
}
`,
        java: `
class Solution {
  static long[] allCrops(String[] photo) {
    int cols = photo[0].length();
    int[] height = new int[cols];                    //@ begin
    long count = 0, total = 0;                       //@ begin
    for (String row : photo) {
      for (int c = 0; c < cols; c++) {
        height[c] = row.charAt(c) == '1' ? height[c] + 1 : 0;    //@ heights
      }
      for (int c = 0; c < cols; c++) {
        int low = height[c];
        long sum = 0;
        for (int k = c; k >= 0 && low > 0; k--) {
          low = Math.min(low, height[k]);            //@ walk
          int wide = c - k + 1;                      //@ walk
          count += low;                              //@ files
          sum += (long) wide * (low * (low + 1) / 2);            //@ dots
        }
        total = (total + sum) % 1000000007;          //@ dots
      }
    }
    return new long[] {count, total};                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<long long> allCrops(const vector<string>& photo) {
  int cols = photo[0].size();
  vector<int> height(cols);                          //@ begin
  long long count = 0, total = 0;                    //@ begin
  for (const string& row : photo) {
    for (int c = 0; c < cols; c++) {
      height[c] = row[c] == '1' ? height[c] + 1 : 0; //@ heights
    }
    for (int c = 0; c < cols; c++) {
      int low = height[c];
      long long sum = 0;
      for (int k = c; k >= 0 && low > 0; k--) {
        low = min(low, height[k]);                   //@ walk
        int wide = c - k + 1;                        //@ walk
        count += low;                                //@ files
        sum += (long long)wide * (low * (low + 1) / 2);          //@ dots
      }
      total = (total + sum) % 1000000007;            //@ dots
    }
  }
  return {count, total};                             //@ end
}
`,
      },
    },
    {
      id: 'carry-from-the-lower-one',
      name: 'Carry three numbers from the last lower column',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'In each row every column goes onto the stack once and leaves it at most once. The rest are a few sums for each dot, so 1.5 million dots take a few million steps.',
      idea: [
        'Walking left from a corner gives stairs that only go down. Under these stairs each dot is the upper left corner of exactly one file, so their area is the number of files that end here.',
        'Let `h` be the height of this column and `p` the last column before it that is lower. Between them nothing is lower than `h`. So the stairs begin with a block of height `h` that is `wide = c − p` columns wide, and behind it come exactly the stairs of `p`. They are known already. A stack with growing heights hands out `p`: throw away all columns that are not lower, and it is on top.',
        'For each column keep three numbers: `files`, `dots`, and `tall`, the heights of all files that end there added up. The files of `p` come along, but each gets `wide` columns wider. One column more brings a file as many dots as it is high. So all of them together gain `wide · tall[p]` dots.',
      ],
      right: 'Split the files that end at column `c` by their left edge. If it lies behind `p`, every column of the file has at least height `h` and the last one exactly `h`. So each of the heights 1 to `h` goes with each of the widths 1 to `wide`, which gives `h · wide` files. If it lies at `p` or before, the file has to pass `p`, which is lower than all columns after it. So cut off the last `wide` columns and you get a file that ends at `p`, and every file that ends at `p` can be made longer in the same way. The two kinds together are all files, and no file is of both kinds.',
      use: 'Whenever something is added up over all stretches and each depends on its smallest value: take over the result of the last smaller one, and think about what changes by the distance.',
      views: { photo: { type: 'grid', label: 'photo, with the files that end here', look: 'map' }, height: { type: 'row', bars: true, label: 'height: good dots upwards, 0 is the edge' }, sums: { type: 'grid', label: 'what ends in each column' } },
      *steps({ photo }) {
        const rows = photo.length, cols = photo[0].length, map = photo.map((row) => [...row])
        const files = Array(cols + 1).fill(0), tall = Array(cols + 1).fill(0), dots = Array(cols + 1).fill(0)
        let count = 0, total = 0, known = 0
        const draw = (at, say, vars, tone, height, marks = {}, on = {}) => ({
          at, say, vars: { count, total, ...vars },
          photo: { rows: map, top: range(1, cols + 1), left: range(0, rows), tone },
          height: { cells: ['', ...height], ...marks },
          sums: { rows: [files, tall, dots].map((list) => list.map((x, c) => (c <= known ? x : ''))), left: ['files', 'tall', 'dots'], top: range(0, cols + 1), tone: on },
        })
        yield draw('begin', 'Count the columns from 1. Column 0 is the edge, lower than all others, and nothing ends there.', {}, {}, Array(cols).fill(0), {}, { now: [[0, 0], [1, 0], [2, 0]] })
        for (let r = 0; r < rows; r++) {
          const height = heightsAt(photo, r), high = [-1, ...height], stack = [0], close = r === rows - 1
          let off = 0, sumFiles = 0, sumDots = 0
          for (let c = 1; c <= cols; c++) {
            const h = high[c], gone = []
            while (high[stack.at(-1)] >= h) { gone.push(stack.pop()); off++ }
            const p = stack.at(-1), wide = c - p, layers = stairs(h)
            files[c] = files[p] + wide * h
            tall[c] = tall[p] + wide * layers
            dots[c] = dots[p] + wide * tall[p] + (layers * wide * (wide + 1)) / 2
            stack.push(c)
            count += files[c]; total = (total + dots[c]) % MOD
            sumFiles += files[c]; sumDots += dots[c]
            known = close ? c : cols
            if (!close) continue
            const back = p ? lowest(height, p - 1) : [], old = back.flatMap((x, k) => range(r - x + 1, r + 1).map((i) => [i, k]))
            const mine = h ? block(r - h + 1, p, r, c - 1) : []
            const away = gone.length ? `${gone.length === 1 ? `Column ${gone[0]} is` : `Columns ${join([...gone].reverse())} are`} not lower and ${gone.length === 1 ? 'goes' : 'go'}. ` : ''
            const why = !h ? `Column ${c} is broken here, so nothing ends in it.` : `${away}${wide} wide, ${h} high: ${some(wide * h, 'new file')}${files[p] ? `. ${files[p] === 1 ? 'The one' : `The ${files[p]}`} of column ${p} ${files[p] === 1 ? 'comes' : 'come'} along, ${some(wide, 'column')} wider, and ${files[p] === 1 ? 'gains' : 'gain'} ${wide} · ${tall[p]} dots` : p ? `, and nothing to carry from column ${p}` : ', from the edge on'}.`
            yield draw(['heights', ...(gone.length ? ['drop'] : []), 'lower', 'carry', 'add'], why, { p, wide }, { pair: old, good: mine.filter(([i, k]) => i !== r || k !== c - 1), now: h ? [[r, c - 1]] : [], bad: h ? [] : [[r, c - 1]] }, height, { at: { p, c }, tone: { good: range(p + 1, c), now: [c], gone: gone.filter((k) => k <= p) } }, { now: [[0, c], [1, c], [2, c]], pair: files[p] ? [[0, p], [1, p], [2, p]] : [] })
          }
          if (!close) yield draw(['heights', ...(off ? ['drop'] : []), 'lower', 'carry', 'add'], `Row ${r}: ${sumFiles ? `${some(sumFiles, 'file')} with ${some(sumDots, 'dot')} ${sumFiles === 1 ? 'ends' : 'end'} here` : 'no file ends here'}. ${r === rows - 2 ? 'The last row shows closely how that is found.' : 'Only the heights go on to the next row.'}`, {}, { pair: range(0, cols).filter((c) => photo[r][c] === '1').map((c) => [r, c]), bad: range(0, cols).filter((c) => photo[r][c] === '0').map((c) => [r, c]) }, height)
          if (!close) known = 0
        }
        yield draw('end', `${some(count, 'file')}, and together they hold ${some(total, 'dot')}.`, {}, {}, heightsAt(photo, rows - 1))
        return [count, total]
      },
      code: {
        python: `
def all_crops(photo):
    cols = len(photo[0])
    height = [-1] + [0] * cols                           #@ begin
    files, tall, dots = ([0] * (cols + 1) for _ in range(3))     #@ begin
    count = total = 0                                    #@ begin
    for row in photo:
        stack = [0]
        for c, dot in enumerate(row, 1):
            h = height[c] + 1 if dot == "1" else 0      #@ heights
            height[c] = h                                #@ heights
            while height[stack[-1]] >= h:
                stack.pop()                              #@ drop
            p = stack[-1]                                #@ lower
            wide, layers = c - p, h * (h + 1) // 2       #@ lower
            files[c] = files[p] + wide * h               #@ carry
            tall[c] = tall[p] + wide * layers            #@ carry
            dots[c] = dots[p] + wide * tall[p] + layers * (wide * (wide + 1) // 2)   #@ carry
            stack.append(c)
            count += files[c]                            #@ add
            total += dots[c]                             #@ add
        total %= 1000000007                              #@ add
    return [count, total]                                #@ end
`,
        js: `
function allCrops(photo) {
  const cols = photo[0].length, size = cols + 1;
  const height = new Array(size).fill(0);                //@ begin
  height[0] = -1;                                        //@ begin
  const files = new Array(size).fill(0);                 //@ begin
  const tall = new Array(size).fill(0), dots = new Array(size).fill(0);  //@ begin
  let count = 0, total = 0;                              //@ begin
  for (const row of photo) {
    const stack = [0];
    for (let c = 1; c <= cols; c++) {
      const h = row[c - 1] === '1' ? height[c] + 1 : 0;  //@ heights
      height[c] = h;                                     //@ heights
      while (height[stack[stack.length - 1]] >= h) stack.pop();          //@ drop
      const p = stack[stack.length - 1];                 //@ lower
      const wide = c - p, layers = (h * (h + 1)) / 2;    //@ lower
      files[c] = files[p] + wide * h;                    //@ carry
      tall[c] = tall[p] + wide * layers;                 //@ carry
      dots[c] = dots[p] + wide * tall[p] + layers * ((wide * (wide + 1)) / 2);   //@ carry
      stack.push(c);
      count += files[c];                                 //@ add
      total = (total + dots[c]) % 1000000007;            //@ add
    }
  }
  return [count, total];                                 //@ end
}
`,
        java: `
class Solution {
  static long[] allCrops(String[] photo) {
    int cols = photo[0].length();
    int[] height = new int[cols + 1];                    //@ begin
    height[0] = -1;                                      //@ begin
    long[] files = new long[cols + 1];                   //@ begin
    long[] tall = new long[cols + 1], dots = new long[cols + 1];         //@ begin
    long count = 0, total = 0;                           //@ begin
    int[] stack = new int[cols + 1];
    for (String row : photo) {
      int top = 0;
      for (int c = 1; c <= cols; c++) {
        int h = row.charAt(c - 1) == '1' ? height[c] + 1 : 0;            //@ heights
        height[c] = h;                                   //@ heights
        while (height[stack[top]] >= h) top--;           //@ drop
        int p = stack[top];                              //@ lower
        long wide = c - p, layers = h * (h + 1) / 2;     //@ lower
        files[c] = files[p] + wide * h;                  //@ carry
        tall[c] = tall[p] + wide * layers;               //@ carry
        dots[c] = dots[p] + wide * tall[p] + layers * (wide * (wide + 1) / 2);   //@ carry
        stack[++top] = c;
        count += files[c];                               //@ add
        total = (total + dots[c]) % 1000000007;          //@ add
      }
    }
    return new long[] {count, total};                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<long long> allCrops(const vector<string>& photo) {
  int cols = photo[0].size();
  vector<int> height(cols + 1);                          //@ begin
  height[0] = -1;                                        //@ begin
  vector<long long> files(cols + 1), tall(cols + 1), dots(cols + 1);     //@ begin
  long long count = 0, total = 0;                        //@ begin
  for (const string& row : photo) {
    vector<int> stack = {0};
    for (int c = 1; c <= cols; c++) {
      int h = row[c - 1] == '1' ? height[c] + 1 : 0;     //@ heights
      height[c] = h;                                     //@ heights
      while (height[stack.back()] >= h) stack.pop_back();                //@ drop
      int p = stack.back();                              //@ lower
      long long wide = c - p, layers = h * (h + 1) / 2;  //@ lower
      files[c] = files[p] + wide * h;                    //@ carry
      tall[c] = tall[p] + wide * layers;                 //@ carry
      dots[c] = dots[p] + wide * tall[p] + layers * (wide * (wide + 1) / 2);     //@ carry
      stack.push_back(c);
      count += files[c];                                 //@ add
      total = (total + dots[c]) % 1000000007;            //@ add
    }
  }
  return {count, total};                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets that the carried files get wider', js: carry({ widen: '' }) },
    { name: 'Adds only the highest file of each width', js: carry({ layers: 'h' }) },
    { name: 'Starts anew when the heights fall', js: carry({ drop: 'if (height[c - 1] > h) files[c - 1] = tall[c - 1] = dots[c - 1] = 0;\n      stack.push(c - 1);' }) },
    { name: 'Passes over a broken dot and keeps the stack', js: carry({ skip: 'if (!h) continue;' }) },
    { name: 'Takes the remainder only at the end', js: carry({ rest: 'total += dots[c];', end: 'total % 1000000007' }) },
  ],
  mistakes: [
    { title: 'Carrying the dots without the gain', text: 'For the number of files it is enough to take over the value of the lower column. Their dots change on the way, because each file gets wider. This needs the sum of their heights, which the task never mentions.', wrong: 'Forgets that the carried files get wider', shows: { photo: ['01', '11'] } },
    { title: 'Width times height', text: 'With 3 good rows there are files with one, two and three rows. So a width of 2 brings 2 · (1 + 2 + 3) dots, not 2 · 3.', wrong: 'Adds only the highest file of each width', shows: { photo: ['11', '11', '11'] } },
    { title: 'Skipping broken dots', text: 'A column with height 0 is lower than everything and clears the stack. Whoever skips it finds a lower column on the far side of the gap and joins what does not belong together.', wrong: 'Passes over a broken dot and keeps the stack', shows: { photo: ['1011'] } },
    { title: 'Forgetting what lies behind a higher column', text: 'When the heights fall, the higher columns do not vanish. Cut off at the new height they still belong to the flat files, so the block reaches back over all of them.', wrong: 'Starts anew when the heights fall', shows: { photo: ['010', '111'] } },
    { title: 'Large sums in JavaScript', text: 'All dots together can be more than 90 million billion. Above 9 million billion a JavaScript number skips single ones, so take the remainder after each dot and not at the end.' },
  ],
  questions: [
    { q: 'Does it matter whether columns of equal height stay on the stack?', a: 'No. If an equal column stays, its block is one part and the new one another, and together they give the same. Throwing it away only keeps the stack shorter.' },
    { q: 'Where do the 1 + 2 + … + h come from?', a: 'A block `h` high and `wide` wide holds files of each height from 1 to h. For one width their dots are the width times 1 + 2 + … + h, and that is h · (h + 1) / 2.' },
    { q: 'How do I count only squares?', a: 'That is quicker: for each dot keep the side of the largest square that ends there, one more than the smallest of its three neighbours above and to the left. This side is also the number of squares that end at the dot.' },
    { q: 'How is this connected with the sum of all stretch minimums?', a: 'One row of this task is that question: the files that end at a corner are the smallest heights of all stretches that end there. New are the dots, where every minimum counts more the longer its stretch is.' },
    { q: 'Can I get the number of files for every size?', a: 'Yes, but not with one number per column. Each block adds the same value to a rectangle of a table “width by height”, and these additions can be collected at the corners and summed up at the end.' },
  ],
  related: ['largest-rectangle-of-ones', 'largest-square-of-ones', 'sum-of-all-stretch-minimums', 'smallest-area-with-k-ones'],
}
