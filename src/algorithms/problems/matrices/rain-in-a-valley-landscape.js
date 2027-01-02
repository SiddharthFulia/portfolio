const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const metres = (n) => `${n.toLocaleString('en-US')} cubic ${n === 1 ? 'metre' : 'metres'}`
const rolled = (r, rows, cols, low, high) => range(0, rows).map(() => range(0, cols).map(() => r.int(low, high)))
const beside = (r, c) => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]
const atEdge = (heights, r, c) => r === 0 || c === 0 || r === heights.length - 1 || c === heights[0].length - 1
const places = (heights) => heights.flatMap((row, r) => row.map((_, c) => [r, c]))
// How high the water stands in every field in the end, worked out by letting it sink until nothing changes
function standing(heights) {
  const top = Math.max(...heights.flat()), level = heights.map((row, r) => row.map((h, c) => (atEdge(heights, r, c) ? h : top)))
  for (let go = true; go;) {
    go = false
    for (const [r, c] of places(heights)) {
      if (atEdge(heights, r, c)) continue
      const x = Math.max(heights[r][c], Math.min(...beside(r, c).map(([i, k]) => level[i][k])))
      if (x < level[r][c]) { level[r][c] = x; go = true }
    }
  }
  return level
}
const wet = (heights, level) => places(heights).filter(([r, c]) => level[r][c] > heights[r][c])
// A ditch that winds through high ground from corner to corner and runs out at the lower edge of the map
const ditch = (r, n) => {
  const last = n % 2 ? n - 2 : n - 3, rest = range(0, n).map(() => range(0, n).map(() => 0))
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const gap = i % 2 === 0 && i > 0 && i < last && k === ((i >> 1) % 2 ? n - 2 : 1)
      rest[i][k] = gap || (i % 2 && i <= last && k > 0 && k < n - 1) ? r.int(0, 1000) : 1e9 - r.int(0, 1000)
    }
  }
  rest[last][((last + 1) >> 1) % 2 ? n - 1 : 0] = 7
  return rest
}
// The quick way in JavaScript, with the parts exchanged in which the wrong ones differ
const quick = ({ steps = '[[1, 0], [-1, 0], [0, 1], [0, -1]]', go = 'Math.max(level, h)', take = 'pop()', add = 'total += level - h' }) => `
function waterLeft(heights) {
  const rows = heights.length, cols = heights[0].length, seen = new Uint8Array(rows * cols), heap = [];
  const push = (x) => {
    let i = heap.length;
    while (i && heap[(i - 1) >> 1] > x) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; }
    heap[i] = x;
  };
  const pop = () => {
    const out = heap[0], x = heap.pop();
    for (let i = 0; heap.length;) {
      let k = 2 * i + 1;
      if (k + 1 < heap.length && heap[k + 1] < heap[k]) k++;
      if (k >= heap.length || heap[k] >= x) { heap[i] = x; break; }
      heap[i] = heap[k];
      i = k;
    }
    return out;
  };
  const queue = [];
  let at = 0, total = 0;
  const put = (level, r, c) => { seen[r * cols + c] = 1; ${take === 'pop()' ? 'push(level * rows * cols + r * cols + c);' : 'queue.push([level, r, c]);'} };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!r || !c || r === rows - 1 || c === cols - 1) put(heights[r][c], r, c);
  while (${take === 'pop()' ? 'heap.length' : 'at < queue.length'}) {
    let level, r, c;
    ${take === 'pop()' ? 'const x = pop(), place = x % (rows * cols); level = (x - place) / (rows * cols); c = place % cols; r = (place - c) / cols;' : '[level, r, c] = queue[at++];'}
    for (const [down, right] of ${steps}) {
      const i = r + down, k = c + right;
      if (i < 0 || k < 0 || i >= rows || k >= cols || seen[i * cols + k]) continue;
      const h = heights[i][k];
      if (level > h) ${add};
      put(${go}, i, k);
    }
  }
  return total;
}
`

export default {
  rank: 24003,
  title: 'Rain in a valley landscape',
  also: ['trapping rain water in two dimensions', 'trapped water on an elevation map', 'fill the depressions of a height map', 'priority flood'],
  level: 'hard',
  sections: ['heaps', 'graph-search'],
  parts: { matrices: 'paths-and-distances', heaps: 'undo-and-combine', 'graph-search': 'bfs-and-dfs' },
  tags: ['heap', 'matrix', 'shortest path'],
  topics: [],
  about: 'A map gives the height of every field. After weeks of rain all hollows are full. Find out how much water stays in them.',

  task: [
    'A hiking map is divided into square fields of one metre by one metre. `heights[r][c]` is the height of the ground in row r and column c, in metres.',
    'It has rained for weeks, and no hollow can take any more. Water flows from a field to the one above, below, left or right of it whenever it stands higher there, and never across a corner. At the edge of the map it runs off.',
    'Return how many cubic metres of water are left on the map when nothing flows any more.',
  ],
  call: {
    name: 'waterLeft',
    takes: { heights: { type: 'int[][]', label: 'Heights', min: 0, max: 1000000000, least: 1, upTo: 500, most: 6 } },
    gives: 'long',
    valid({ heights }) {
      const cols = heights[0].length
      if (!cols || heights.some((row) => row.length !== cols)) return 'Heights: all rows need the same number of fields, at least one.'
      if (cols > 500) return 'Heights: at most 500 fields in a row.'
    },
  },
  examples: [
    { in: { heights: [[1, 6, 4, 6, 6, 4], [5, 1, 2, 9, 1, 7], [3, 5, 2, 1, 6, 4], [7, 7, 7, 7, 6, 4]] }, out: 15, why: 'There are two lakes. The one with four fields stands at 4 metres, because it runs out over the 4 in the first row, and holds 3 + 2 + 2 + 3. The small one on the right stands at 6 and holds 5.' },
    { in: { heights: [[9, 2, 9]] }, out: 0, why: 'In a single row every field lies at the edge of the map, so all water runs off.' },
    { in: { heights: [[3, 8, 8], [8, 5, 8], [8, 8, 8]] }, out: 3, why: 'The low corner does not help the water, because it does not flow across a corner.' },
  ],
  limits: [
    { is: '1 to 500 rows', so: 'With 500 columns there are 250,000 fields. Looking for the way out from each of them anew takes billions of steps.' },
    { is: '1 to 500 fields in a row', met: ({ heights }) => heights[0].length === 500, so: 'Water can wind through the map on ways with more than 100,000 fields, and the way out may lie at their far end.' },
    { is: 'Heights from 0 to 1,000,000,000', so: 'All the water together can be 248 thousand billion cubic metres. Add up in 64 bits.' },
  ],
  hints: [
    'For a row of bars the highest one on each side is enough. Why does that fail on a map? Think of a way out that turns a corner.',
    'The water over a field stands as high as the lowest rim that it has to cross on its way to the edge. For which fields do you know that level from the start?',
    'Begin with the whole edge as a rim and look at its lowest field. Can the water behind it ever stand lower than this field? Can it stand higher?',
  ],
  asks: {
    views: { heights: { type: 'grid', label: 'heights of the ground', look: 'map' }, levels: { type: 'grid', label: 'level of the water', look: 'map' } },
    *steps({ heights }) {
      const level = standing(heights), lake = wet(heights, level), big = lake.filter(([r, c]) => level[r][c] === 4), small = lake.filter(([r, c]) => level[r][c] === 6)
      const draw = (say, known, tone = {}) => ({ say, heights: { rows: heights, top: range(0, 6), left: range(0, 4), tone }, levels: { rows: heights.map((row, r) => row.map((_, c) => (known.some(([i, k]) => i === r && k === c) ? level[r][c] : ''))), top: range(0, 6), left: range(0, 4), tone: { good: known } } })
      yield draw('A map with four rows of six fields. At the edge the water runs off, so only the fields inside can hold some.', [], { kept: places(heights).filter(([r, c]) => atEdge(heights, r, c)) })
      yield draw('This field lies at 1. Left, right and below there is higher ground, but the water can go round over the 2.', [], { now: [[1, 1]], pair: [[1, 2]] })
      yield draw('There it runs out over the 4 at the edge. So the lake stands at 4 and holds 3 + 2 + 2 + 3 = 10.', big, { good: big, now: [[0, 2]] })
      yield draw('The lowest fields around this hole are 6 high. It fills up to 6 and holds 5 more.', [...big, ...small], { good: lake, now: [[0, 4], [2, 4]] })
      yield draw('The 5 in row 2 is higher than the lake beside it and stays dry. In all there are 15 cubic metres.', lake, { good: lake, kept: [[2, 1]] })
    },
  },
  hidden: [
    { name: 'A single field', in: { heights: [[12]] }, breaks: 'Expecting a field that is not at the edge. Here is none, and nothing stays.' },
    { name: 'One column', in: { heights: [[6], [1], [7], [3], [5]] }, breaks: 'Treating the column like a row of bars. Water in it runs off to the left and right.' },
    { name: 'Two rows', in: { heights: [[9, 0, 9, 0, 9], [9, 9, 0, 9, 9]] }, breaks: 'Filling fields at the edge. With two rows every field lies there.' },
    { name: 'Low corners', in: { heights: [[2, 9, 9, 1], [9, 4, 6, 9], [1, 9, 9, 3]] }, breaks: 'Letting water run off across a corner. Both fields inside touch low ground only there.', catches: ['Lets water run across corners'] },
    { name: 'A threshold and a hole behind it', in: { heights: [[8, 8, 8, 8, 8], [6, 2, 4, 1, 8], [8, 8, 8, 8, 8]] }, breaks: 'Going on with the height of the ground instead of the water. Behind the 2 the level is still 6.', catches: ['Goes on with the ground instead of the water'] },
    { name: 'The way out turns twice', in: { heights: [[9, 9, 9, 9, 9], [9, 1, 9, 1, 2], [9, 1, 1, 1, 9], [9, 9, 9, 9, 9]] }, breaks: 'Looking only along the row and the column. From the left arm nothing but 9 is in sight, but the water runs off around two corners.', catches: ['Looks only along row and column'] },
    { name: 'There and back again', in: { heights: [[8, 8, 8, 8, 8], [8, 2, 0, 1, 4], [8, 1, 8, 8, 8], [8, 0, 2, 1, 8], [8, 8, 8, 8, 8]] }, breaks: 'One sweep from the top left and one from the lower right. The way out goes left, up and left again, so the last arm needs a third one.', catches: ['Sweeps only twice', 'Looks only along row and column'] },
    { name: 'The low rim comes last', in: { heights: [[9, 9, 9, 9], [9, 3, 2, 9], [9, 4, 3, 9], [9, 9, 5, 9]] }, breaks: 'Going inwards from all sides at once. The first field of the rim that arrives need not be the lowest one.', catches: ['Takes the rim in the order it came'] },
    { name: 'A ditch that winds', size: 13, make: (r, n) => ({ heights: ditch(r, n) }), breaks: 'Two sweeps, one from each end, as for a row of bars. At each bend of the ditch the news goes the other way.', catches: ['Sweeps only twice', 'Looks only along row and column'] },
    { name: 'Forty rows by chance', size: 40, make: (r, n) => ({ heights: rolled(r, n, n, 0, 99) }), breaks: 'Taking each field inside for a lake of its own. Most lakes here have many fields and a rim that is far away.', catches: ['Takes the rim in the order it came', 'Goes on with the ground instead of the water'] },
    { name: 'Three rows, very wide', size: 500, make: (r, n) => ({ heights: rolled(r, 3, n, 0, 1000000000) }), breaks: 'Mixing up rows and columns when a place is packed into one number.' },
    { name: 'Four hundred rows by chance', size: 400, make: 'random', breaks: 'Looking for the smallest field of the rim one by one. It has thousands of fields, and that is needed 160,000 times.', catches: ['sink-until-nothing-changes: python', 'Takes the rim in the order it came'] },
    { name: 'Largest size, one deep basin', size: 500, make: 'worst', want: ({ heights }) => Math.max(0, heights.length - 2) ** 2 * 1000000000, breaks: 'Adding up in 32 bits. Every field inside holds a billion cubic metres.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, a winding ditch', size: 499, make: (r, n) => ({ heights: ditch(r, n) }), breaks: 'Letting the water sink round by round. In half of the ditch the news moves on by only one field each time.', catches: ['sink-until-nothing-changes', 'Sweeps only twice'] },
  ],
  random(r, n) {
    if (n) return { heights: rolled(r, n, n, 0, 1000000000) }
    return { heights: rolled(r, r.int(1, 6), r.int(1, 6), 0, r.pick([3, 9, 20])) }
  },
  worst: (n) => ({ heights: range(0, n).map((r) => range(0, n).map((c) => (r && c && r < n - 1 && c < n - 1 ? 0 : 1000000000))) }),

  approaches: [
    {
      id: 'sink-until-nothing-changes',
      name: 'Let the water sink until nothing changes',
      time: 'O(r² · c²)', space: 'O(r · c)', growth: false,
      cost: 'A round looks at all r · c fields. On most maps a few rounds are enough. But a ditch that winds through the map can take tens of thousands, because in one direction the level moves on by a single field per round.',
      idea: [
        'Begin with too much water: inside it stands as high as the highest mountain everywhere, and at the edge only as high as the ground.',
        'Now go through the fields. In each one the water sinks to the lowest level beside it, but never below the ground. Repeat this until a whole round changes nothing. What stands above the ground then stays.',
      ],
      right: 'The level never sinks too far: it goes down only to where a neighbour stands, and over that neighbour the water cannot run off any lower. And as long as one level is too high, the last field on its way out that is right has a neighbour that can still sink. So the rounds end exactly with the true levels.',
      use: 'When the map is small or open. It needs no heap, and every round can be split among many processors.',
      views: { heights: { type: 'grid', label: 'heights', look: 'map' }, level: { type: 'grid', label: 'level: water or ground', look: 'map' } },
      *steps({ heights }) {
        const rows = heights.length, cols = heights[0].length, top = Math.max(...heights.flat()), names = { top: range(0, cols), left: range(0, rows) }
        const level = heights.map((row, r) => row.map((h, c) => (atEdge(heights, r, c) ? h : top))), inside = places(heights).filter(([r, c]) => !atEdge(heights, r, c))
        const draw = (at, say, tone, vars) => ({ at, say, vars, heights: { rows: heights, ...names, tone: tone.ground ?? {} }, level: { rows: level.map((row) => [...row]), ...names, tone: tone.water ?? {} } })
        yield draw('full', inside.length ? `Inside the map the water stands as high as the highest field, ${top}. At the edge it is at the ground.` : 'Every field lies at the edge, so no water can stay.', { water: { pair: inside } }, { top })
        for (let round = 1; ; round++) {
          const now = []
          for (const [r, c] of inside) {
            const x = Math.max(heights[r][c], Math.min(...beside(r, c).map(([i, k]) => level[i][k])))
            if (x < level[r][c]) { level[r][c] = x; now.push([r, c]) }
          }
          if (!now.length) { yield draw(['round', ...(inside.length ? ['low'] : [])], `Round ${round}: nothing sinks any more. All levels are right.`, { water: { good: wet(heights, level) } }, { top }); break }
          yield draw(['round', 'low', 'sink'], `Round ${round}: in ${now.length === 1 ? '1 field' : `${now.length} fields`} the water sinks to the lowest level beside it, or to the ground.`, { water: { now } }, { top })
        }
        const total = level.flat().reduce((a, x) => a + x, 0) - heights.flat().reduce((a, x) => a + x, 0), lake = wet(heights, level)
        yield draw('end', `Add up what stands above the ground: ${metres(total)}.`, { water: { good: lake }, ground: { good: lake } }, { top })
        return total
      },
      code: {
        python: `
def water_left(heights):
    rows, cols = len(heights), len(heights[0])
    top = max(map(max, heights))                     #@ full
    level = [row[:] for row in heights]              #@ full
    for r in range(1, rows - 1):                     #@ full
        for c in range(1, cols - 1):                 #@ full
            level[r][c] = top
    changed = True
    while changed:
        changed = False                              #@ round
        for r in range(1, rows - 1):                 #@ round
            for c in range(1, cols - 1):
                low = min(level[r - 1][c], level[r + 1][c])        #@ low
                low = min(low, level[r][c - 1], level[r][c + 1])   #@ low
                low = max(low, heights[r][c])        #@ low
                if low < level[r][c]:                #@ low
                    level[r][c] = low                #@ sink
                    changed = True                   #@ sink
    return sum(map(sum, level)) - sum(map(sum, heights))           #@ end
`,
        js: `
function waterLeft(heights) {
  const rows = heights.length, cols = heights[0].length;
  const top = Math.max(...heights.map((row) => Math.max(...row)));         //@ full
  const inside = (r, c) => r > 0 && c > 0 && r < rows - 1 && c < cols - 1;
  const level = heights.map((row, r) => row.map((h, c) => (inside(r, c) ? top : h)));      //@ full
  for (let changed = true; changed;) {
    changed = false;                                 //@ round
    for (let r = 1; r < rows - 1; r++) {             //@ round
      const above = level[r - 1], here = level[r], below = level[r + 1];
      for (let c = 1; c < cols - 1; c++) {
        let low = Math.min(above[c], below[c], here[c - 1], here[c + 1]);  //@ low
        low = Math.max(low, heights[r][c]);          //@ low
        if (low < here[c]) {                         //@ low
          here[c] = low;                             //@ sink
          changed = true;                            //@ sink
        }
      }
    }
  }
  let total = 0;                                     //@ end
  level.forEach((row, r) => row.forEach((x, c) => { total += x - heights[r][c]; }));       //@ end
  return total;                                      //@ end
}
`,
        java: `
class Solution {
  static long waterLeft(int[][] heights) {
    int rows = heights.length, cols = heights[0].length, top = 0;  //@ full
    int[][] level = new int[rows][];                 //@ full
    for (int r = 0; r < rows; r++) {                 //@ full
      level[r] = heights[r].clone();                 //@ full
      for (int h : heights[r]) top = Math.max(top, h);             //@ full
    }
    for (int r = 1; r < rows - 1; r++) {             //@ full
      for (int c = 1; c < cols - 1; c++) level[r][c] = top;
    }
    boolean changed = true;
    while (changed) {
      changed = false;                               //@ round
      for (int r = 1; r < rows - 1; r++) {           //@ round
        for (int c = 1; c < cols - 1; c++) {
          int low = Math.min(level[r - 1][c], level[r + 1][c]);    //@ low
          low = Math.min(low, Math.min(level[r][c - 1], level[r][c + 1]));         //@ low
          low = Math.max(low, heights[r][c]);        //@ low
          if (low < level[r][c]) {                   //@ low
            level[r][c] = low;                       //@ sink
            changed = true;                          //@ sink
          }
        }
      }
    }
    long total = 0;                                  //@ end
    for (int r = 0; r < rows; r++) {                 //@ end
      for (int c = 0; c < cols; c++) total += level[r][c] - heights[r][c];         //@ end
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long waterLeft(const vector<vector<int>>& heights) {
  int rows = heights.size(), cols = heights[0].size(), top = 0;    //@ full
  for (auto& row : heights) top = max(top, *max_element(row.begin(), row.end()));          //@ full
  vector<vector<int>> level = heights;               //@ full
  for (int r = 1; r < rows - 1; r++) {               //@ full
    for (int c = 1; c < cols - 1; c++) level[r][c] = top;
  }
  bool changed = true;
  while (changed) {
    changed = false;                                 //@ round
    for (int r = 1; r < rows - 1; r++) {             //@ round
      for (int c = 1; c < cols - 1; c++) {
        int low = min(level[r - 1][c], level[r + 1][c]);           //@ low
        low = min(low, min(level[r][c - 1], level[r][c + 1]));     //@ low
        low = max(low, heights[r][c]);               //@ low
        if (low < level[r][c]) {                     //@ low
          level[r][c] = low;                         //@ sink
          changed = true;                            //@ sink
        }
      }
    }
  }
  long long total = 0;                               //@ end
  for (int r = 0; r < rows; r++) {                   //@ end
    for (int c = 0; c < cols; c++) total += level[r][c] - heights[r][c];   //@ end
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'inwards-from-the-lowest-rim',
      name: 'Go inwards from the lowest place of the rim',
      time: 'O(r · c · log(r · c))', space: 'O(r · c)', growth: false,
      cost: 'Each field is put into the heap once and taken out once, and that costs about log(r · c) steps each. For 250,000 fields these are some 18 steps, so a few million in all.',
      idea: [
        'At the edge the level is known: the water stands at the ground. Take all fields of the edge as a rim around the part that is still unknown.',
        'Look at the lowest place of this rim. Everything inside has to cross the rim somewhere, so it stands at least this high. And the field right behind the lowest place can run off over it, so it stands no higher, unless its own ground is higher.',
        'So that field is settled. Count the water over it, and let it take its place in the rim, with the level of its water or its ground, whichever is higher. A heap always gives the lowest place.',
      ],
      right: 'The lowest place of the rim never gets lower, because new places are at least as high as the one they were reached from. So when a field is reached, every other way out of it crosses a rim that is as high or higher, and the level it gets is final.',
      use: 'For lakes on maps, and as a first step before rivers are traced in a height model. With “highest step” instead of “sum” it is the search for the shortest way.',
      views: { heights: { type: 'grid', label: 'heights', look: 'map' }, levels: { type: 'grid', label: 'known levels: the rim is blue', look: 'map' } },
      *steps({ heights }) {
        const rows = heights.length, cols = heights[0].length, names = { top: range(0, cols), left: range(0, rows) }, known = heights.map((row) => row.map(() => ''))
        const rim = [], lake = []
        let total = 0, quiet = 0
        for (const [r, c] of places(heights)) if (atEdge(heights, r, c)) { known[r][c] = heights[r][c]; rim.push([heights[r][c], r, c]) }
        const order = () => rim.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
        const draw = (at, say, vars, now = [], fresh = []) => ({ at, say, vars, heights: { rows: heights, ...names, tone: { now: fresh, good: lake.filter((x) => !fresh.some((y) => `${x}` === `${y}`)) } }, levels: { rows: known.map((row) => [...row]), ...names, tone: { now, good: fresh, pair: rim.map(([, r, c]) => [r, c]).filter((x) => !fresh.some((y) => `${x}` === `${y}`)) } } })
        yield draw('edge', `The ${rim.length === 1 ? 'only field lies' : `${rim.length} fields of the edge lie`} at ground level. ${rim.length === 1 ? 'It is' : 'They are'} the first rim. Places are written as (row, column).`, {})
        while (rim.length) {
          order()
          const [level, r, c] = rim.shift(), fresh = beside(r, c).filter(([i, k]) => known[i]?.[k] === '')
          if (!fresh.length) { quiet++; continue }
          const told = []
          for (const [i, k] of fresh) {
            const h = heights[i][k], more = Math.max(0, level - h)
            known[i][k] = Math.max(level, h)
            total += more
            rim.push([known[i][k], i, k])
            if (more) lake.push([i, k])
            told.push(`(${i}, ${k}) with ground ${h} ${more ? `gets ${more}` : 'stays dry'}`)
          }
          yield draw(['pop', 'look', ...(told.some((x) => x.includes('gets')) ? ['fill'] : []), 'push'], `${quiet ? `${quiet === 1 ? 'One place of the rim has' : `${quiet} places of the rim have`} nothing new beside ${quiet === 1 ? 'it' : 'them'}. ` : ''}Next the ${level} at (${r}, ${c}): ${join(told)}.`, { level, total }, [[r, c]], fresh)
          quiet = 0
        }
        yield draw('end', `The rest of the rim has nothing new beside it. ${total ? `There are ${metres(total)} of water.` : 'No water stays.'}`, { total })
        return total
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def water_left(heights):
    rows, cols = len(heights), len(heights[0])
    rim = []                                         #@ edge
    seen = [[False] * cols for _ in range(rows)]     #@ edge
    for r in range(rows):                            #@ edge
        for c in range(cols):                        #@ edge
            if r in (0, rows - 1) or c in (0, cols - 1):           #@ edge
                rim.append((heights[r][c], r, c))    #@ edge
                seen[r][c] = True                    #@ edge
    heapify(rim)                                     #@ edge
    total = 0
    while rim:
        level, r, c = heappop(rim)                   #@ pop
        for i, k in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):      #@ look
            if 0 <= i < rows and 0 <= k < cols and not seen[i][k]:         #@ look
                seen[i][k] = True                    #@ look
                h = heights[i][k]                    #@ look
                if h < level:
                    total += level - h               #@ fill
                    h = level                        #@ fill
                heappush(rim, (h, i, k))             #@ push
    return total                                     #@ end
`,
        js: `
// A heap of numbers, the smallest one on top
function push(heap, x) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] > x) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function pop(heap) {
  const top = heap[0], x = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let k = 2 * i + 1;
    if (k + 1 < heap.length && heap[k + 1] < heap[k]) k++;
    if (heap[k] >= x) break;
    heap[i] = heap[k];
    i = k;
  }
  if (heap.length) heap[i] = x;
  return top;
}

function waterLeft(heights) {
  const rows = heights.length, cols = heights[0].length, cells = rows * cols;
  const rim = [], seen = new Uint8Array(cells);      //@ edge
  for (let r = 0; r < rows; r++) {                   //@ edge
    for (let c = 0; c < cols; c++) {                 //@ edge
      if (r > 0 && c > 0 && r < rows - 1 && c < cols - 1) continue;        //@ edge
      push(rim, heights[r][c] * cells + r * cols + c);             // level and place in one
      seen[r * cols + c] = 1;                        //@ edge
    }
  }
  let total = 0;
  while (rim.length) {
    const x = pop(rim), place = x % cells, level = (x - place) / cells;    //@ pop
    const c = place % cols, r = (place - c) / cols;  //@ pop
    for (const [i, k] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {       //@ look
      if (i < 0 || k < 0 || i >= rows || k >= cols || seen[i * cols + k]) continue;        //@ look
      seen[i * cols + k] = 1;                        //@ look
      let h = heights[i][k];                         //@ look
      if (h < level) {
        total += level - h;                          //@ fill
        h = level;                                   //@ fill
      }
      push(rim, h * cells + i * cols + k);           //@ push
    }
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long waterLeft(int[][] heights) {
    int rows = heights.length, cols = heights[0].length;
    long cells = rows * cols, total = 0;
    PriorityQueue<Long> rim = new PriorityQueue<>();               //@ edge
    boolean[][] seen = new boolean[rows][cols];      //@ edge
    for (int r = 0; r < rows; r++) {                 //@ edge
      for (int c = 0; c < cols; c++) {               //@ edge
        if (r > 0 && c > 0 && r < rows - 1 && c < cols - 1) continue;      //@ edge
        rim.add(heights[r][c] * cells + r * cols + c);             // level and place in one
        seen[r][c] = true;                           //@ edge
      }
    }
    int[] down = {1, -1, 0, 0}, right = {0, 0, 1, -1};
    while (!rim.isEmpty()) {
      long x = rim.poll(), level = x / cells;        //@ pop
      int place = (int) (x % cells), r = place / cols, c = place % cols;   //@ pop
      for (int d = 0; d < 4; d++) {                  //@ look
        int i = r + down[d], k = c + right[d];       //@ look
        if (i < 0 || k < 0 || i >= rows || k >= cols || seen[i][k]) continue;      //@ look
        seen[i][k] = true;                           //@ look
        long h = heights[i][k];                      //@ look
        if (h < level) {
          total += level - h;                        //@ fill
          h = level;                                 //@ fill
        }
        rim.add(h * cells + i * cols + k);           //@ push
      }
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

long long waterLeft(const vector<vector<int>>& heights) {
  int rows = heights.size(), cols = heights[0].size();
  typedef tuple<int, int, int> Place;                // level, row, column
  priority_queue<Place, vector<Place>, greater<Place>> rim;        //@ edge
  vector<vector<char>> seen(rows, vector<char>(cols));             //@ edge
  for (int r = 0; r < rows; r++) {                   //@ edge
    for (int c = 0; c < cols; c++) {                 //@ edge
      if (r > 0 && c > 0 && r < rows - 1 && c < cols - 1) continue;        //@ edge
      rim.emplace(heights[r][c], r, c);              //@ edge
      seen[r][c] = true;                             //@ edge
    }
  }
  int down[] = {1, -1, 0, 0}, right[] = {0, 0, 1, -1};
  long long total = 0;
  while (!rim.empty()) {
    auto [level, r, c] = rim.top();                  //@ pop
    rim.pop();                                       //@ pop
    for (int d = 0; d < 4; d++) {                    //@ look
      int i = r + down[d], k = c + right[d];         //@ look
      if (i < 0 || k < 0 || i >= rows || k >= cols || seen[i][k]) continue;        //@ look
      seen[i][k] = true;                             //@ look
      int h = heights[i][k];                         //@ look
      if (h < level) {
        total += level - h;                          //@ fill
        h = level;                                   //@ fill
      }
      rim.emplace(h, i, k);                          //@ push
    }
  }
  return total;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only along row and column',
      js: `
function waterLeft(heights) {
  const rows = heights.length, cols = heights[0].length;
  const walls = [0, 1, 2, 3].map(() => heights.map((row) => [...row]));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c) walls[0][r][c] = Math.max(walls[0][r][c], walls[0][r][c - 1]);
      if (r) walls[1][r][c] = Math.max(walls[1][r][c], walls[1][r - 1][c]);
      const i = rows - 1 - r, k = cols - 1 - c;
      if (c) walls[2][i][k] = Math.max(walls[2][i][k], walls[2][i][k + 1]);
      if (r) walls[3][i][k] = Math.max(walls[3][i][k], walls[3][i + 1][k]);
    }
  }
  let total = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) total += Math.min(...walls.map((wall) => wall[r][c])) - heights[r][c];
  }
  return total;
}
`,
    },
    { name: 'Goes on with the ground instead of the water', js: quick({ go: 'h' }) },
    { name: 'Takes the rim in the order it came', js: quick({ take: 'queue' }) },
    { name: 'Lets water run across corners', js: quick({ steps: '[[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]' }) },
    {
      name: 'Sweeps only twice',
      js: `
function waterLeft(heights) {
  const rows = heights.length, cols = heights[0].length;
  const top = Math.max(...heights.map((row) => Math.max(...row)));
  const level = heights.map((row, r) => row.map((h, c) => (r && c && r < rows - 1 && c < cols - 1 ? top : h)));
  const sink = (r, c) => {
    const low = Math.min(level[r - 1][c], level[r + 1][c], level[r][c - 1], level[r][c + 1]);
    level[r][c] = Math.min(level[r][c], Math.max(heights[r][c], low));
  };
  for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) sink(r, c);
  for (let r = rows - 2; r > 0; r--) for (let c = cols - 2; c > 0; c--) sink(r, c);
  let total = 0;
  level.forEach((row, r) => row.forEach((x, c) => { total += x - heights[r][c]; }));
  return total;
}
`,
    },
    { name: 'Adds up in 32 bits', js: quick({ add: 'total = (total + level - h) | 0' }) },
  ],
  mistakes: [
    { title: 'The rule for a row of bars', text: 'In a row the highest bar on each side decides. On a map the water also finds ways around corners, so the highest field in the four directions says only how high it could stand at most.', wrong: 'Looks only along row and column', shows: { heights: [[7, 7, 7, 7], [7, 2, 7, 7], [7, 2, 2, 3], [7, 7, 7, 7]] } },
    { title: 'Ground instead of water', text: 'A flooded field passes on the level of its water. If you put its ground into the heap, the hole behind it seems to have a lower rim than it really has.', wrong: 'Goes on with the ground instead of the water', shows: { heights: [[9, 9, 9, 9], [5, 1, 3, 9], [9, 9, 9, 9]] } },
    { title: 'A queue instead of a heap', text: 'Going inwards ring by ring settles a field from the side that arrives first. A lower way out that arrives later is never looked at.', wrong: 'Takes the rim in the order it came', shows: { heights: [[6, 6, 6], [6, 1, 6], [6, 4, 6]] } },
    { title: 'Across the corner', text: 'Water leaves a field only through its four sides. With eight neighbours each low corner would empty a lake that really stays.', wrong: 'Lets water run across corners', shows: { heights: [[5, 5, 1], [5, 2, 5], [5, 5, 5]] } },
    { title: 'Sweeping there and back', text: 'One sweep from each end is enough for a row. A way out on a map can change its direction as often as it likes, and every change may need another sweep.', wrong: 'Sweeps only twice', shows: { heights: [[9, 9, 9, 9, 9], [9, 1, 1, 1, 3], [9, 1, 9, 9, 9], [9, 9, 9, 9, 9]] } },
    { title: 'Too much water for 32 bits', text: 'One deep basin of a few fields already holds more than 2 billion cubic metres when the mountains are a billion high. The heights fit into 32 bits, their sum does not.' },
  ],
  questions: [
    { q: 'How is this related to the shortest way?', a: 'It is the same search with another way to count. The length of a way is the highest field on it instead of the sum, and every field looks for its shortest way to the edge.' },
    { q: 'Can the heap be avoided?', a: 'Partly. If the new place is not higher than the one it was reached from, it can go onto a stack and be taken next. Only higher ground needs the heap. That makes large real maps several times as quick.' },
    { q: 'How do I find each lake with its depth?', a: 'Keep the level of every field. Fields beside each other that are both under water and have the same level belong to one lake. A flood fill collects them.' },
    { q: 'What if some fields inside the map have a drain?', a: 'Put them into the first rim as well, with the height of their ground. Nothing else changes, because the edge was never anything but a set of places with a known level.' },
  ],
  related: ['rain-that-stays-between-the-bars', 'way-with-the-lowest-highest-step', 'minutes-until-all-are-reached'],
}
