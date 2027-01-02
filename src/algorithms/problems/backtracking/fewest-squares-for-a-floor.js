const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzABCDEFGHIJKL'
const squares = (n) => `${n} ${n === 1 ? 'square' : 'squares'}`
// The fewest squares, filling the lowest valley and turning back early
function fewest(width, height) {
  let best = width * height
  const fill = (line, used) => {
    const low = Math.min(...line), open = line.filter((top) => top < height).length
    if (!open) { best = used; return }
    if (used + Math.ceil(open / (height - low)) >= best) return
    const a = line.indexOf(low)
    let b = a
    while (b < width && line[b] === low) b++
    for (let side = Math.min(b - a, height - low); side; side--) fill(line.map((top, i) => (i >= a && i < a + side ? top + side : top)), used + 1)
  }
  fill(Array(width).fill(0), 0)
  return best
}
// The floor as a table, from the top row down. Each tile is [left column, lowest row counted from below, side].
function floor(width, height, tiles, tone = {}) {
  const rows = Array.from({ length: height }, () => Array(width).fill('')), cells = {}
  tiles.forEach(([x, y, side], i) => { for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) rows[height - 1 - y - r][x + c] = LETTERS[i % LETTERS.length] })
  for (const [name, [x, y, w, h]] of Object.entries(tone)) cells[name] = Array.from({ length: w * h }, (_, i) => [height - 1 - y - Math.floor(i / w), x + (i % w)])
  return { rows, tone: cells }
}
const FLOOR = { type: 'grid', look: 'table', label: 'the floor, one letter for each tile' }
const HEAD = 24

export default {
  rank: 18018,
  title: 'Fewest squares for a floor',
  known: ['squared rectangles'],
  also: ['cover a floor with square tiles', 'smallest number of square tiles', 'skyline backtracking'],
  level: 'very hard',
  sections: ['dp-grids', 'matrices'],
  parts: { backtracking: 'word-search-and-mazes', 'dp-grids': 'matrix-chain-and-egg-drop', matrices: 'rectangles' },
  tags: ['backtracking', 'recursion', 'matrix'],
  topics: [],
  about: 'Cover a rectangular floor with square tiles of any whole sizes, without gaps and without cutting a tile. Find the fewest tiles that do it.',

  task: [
    'A floor is `width` tiles wide and `height` tiles long, measured in the smallest size. The dealer has square tiles with every whole side: 1, 2, 3 and so on, as many of each as you like.',
    'The tiles have to cover the whole floor. They lie straight, they do not overlap, none reaches over the edge, and none is cut.',
    'Return the fewest tiles with which this is possible.',
  ],
  call: {
    name: 'fewestTiles',
    takes: {
      width: { type: 'int', label: 'Width of the floor', min: 1, max: 22, most: 8 },
      height: { type: 'int', label: 'Length of the floor', min: 1, max: 22, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { width: 3, height: 4 }, out: 4, why: 'One tile of side 3 and three of side 1. Three tiles of side 2 would have the right area, but they do not fit.' },
    { in: { width: 5, height: 6 }, out: 5, why: 'Two tiles of side 3 and three of side 2. Beginning with a tile of side 5 leads to six tiles.' },
    { in: { width: 6, height: 3 }, out: 2, why: 'Two tiles of side 3 lie next to each other.' },
  ],
  limits: [
    { is: 'Width and length up to 22', so: 'A floor of 8 by 8 can be covered in 35,863,972 ways already, one of 10 by 10 in more than a trillion. The fewest have to be found without seeing them all.' },
  ],
  hints: [
    'If you always fill the lowest free place, and there the one farthest to the left, no covering is missed. What do you have to know about the floor then?',
    'You know a covering with 9 tiles, and now 8 are lying and the floor is not full. Is it worth going on?',
    'Try large tiles first. And when little of the length is left over, how many tiles do you need at least to close the upper edge?',
  ],
  asks: {
    views: { floor: FLOOR },
    *steps({ width, height }) {
      const show = (tiles, tone) => floor(width, height, tiles, tone)
      yield { say: `A floor of ${width} by ${height}, still empty.`, floor: show([]) }
      yield { say: 'Twelve tiles of side 1 always work. But larger tiles need fewer.', floor: show(Array.from({ length: 12 }, (_, i) => [i % 3, Math.floor(i / 3), 1])) }
      yield { say: 'One tile of side 2 and eight of side 1 make nine.', floor: show([[0, 0, 2], [2, 0, 1], [2, 1, 1], [0, 2, 1], [1, 2, 1], [2, 2, 1], [0, 3, 1], [1, 3, 1], [2, 3, 1]], { now: [0, 0, 2, 2] }) }
      yield { say: 'Two tiles of side 2 and four of side 1 make six.', floor: show([[0, 0, 2], [2, 0, 1], [2, 1, 1], [0, 2, 2], [2, 2, 1], [2, 3, 1]], { now: [0, 0, 2, 2], pair: [0, 2, 2, 2] }) }
      yield { say: 'One tile of side 3 and three of side 1 make four. It does not work with fewer. Return 4.', floor: show([[0, 0, 3], [0, 3, 1], [1, 3, 1], [2, 3, 1]], { good: [0, 0, 3, 4] }) }
    },
  },
  hidden: [
    { name: 'The smallest floor', in: { width: 1, height: 1 }, breaks: 'Looking for a way to divide the floor. It is a square already, so one tile is enough.' },
    { name: 'A narrow corridor', in: { width: 1, height: 7 }, breaks: 'Trying sides that are wider than the floor. Only tiles of side 1 fit, seven of them.' },
    { name: 'A square room', in: { width: 5, height: 5 }, breaks: 'Beginning with two parts in any case. One tile of side 5 covers the whole floor.' },
    { name: 'Wider than long', in: { width: 6, height: 5 }, breaks: 'Laying the largest tile first. After side 5 a strip of width 1 is left, and it takes five more.', catches: ['Always lays the largest tile', 'Looks only at the area'] },
    { name: 'The area of two squares', in: { width: 4, height: 5 }, breaks: 'Counting with areas: 20 is 16 and 4, but after a tile of side 4 no tile of side 2 fits any more.', catches: ['Looks only at the area', 'Lays a tile over its neighbour', 'Uses tiles of one size only'] },
    { name: 'Two sizes', in: { width: 6, height: 4 }, breaks: 'Looking for one size that divides both sides. One tile of side 4 and two of side 2 are better than six equal ones.', catches: ['Uses tiles of one size only'] },
    { name: 'A long strip', in: { width: 7, height: 3 }, breaks: 'Letting a tile reach over the next one. The valley ends where the neighbour is higher.', catches: ['Lays a tile over its neighbour'] },
    { name: 'No straight cut', make: () => ({ width: 16, height: 17 }), want: () => 8, breaks: 'Cutting the floor in two from edge to edge. That takes 9 tiles, and here 8 are enough.', catches: ['every-covering', 'Divides only by straight cuts', 'Always lays the largest tile'] },
    { name: 'No straight cut, larger', make: () => ({ width: 18, height: 19 }), want: () => 7, breaks: 'The same with a floor that is nearly a square. Straight cuts need 8 tiles, and 7 are possible.', catches: ['every-covering', 'Divides only by straight cuts'] },
    { name: 'No straight cut, wider', make: () => ({ width: 20, height: 17 }), want: () => 7, breaks: 'Turning the floor wrongly. It is wider than long, and again straight cuts need one tile more.', catches: ['every-covering', 'Divides only by straight cuts'] },
    { name: 'The hardest floor', make: () => ({ width: 21, height: 22 }), want: () => 8, breaks: 'Going on with a covering that cannot win any more. Of all floors up to this size it takes the most steps.', catches: ['every-covering'] },
  ],
  random: (r) => ({ width: r.int(1, 6), height: r.int(1, 6) }),

  approaches: [
    {
      id: 'every-covering',
      name: 'Every covering, cell by cell',
      time: 'O(2^(w·h))', space: 'O(w·h)',
      growth: false,
      cost: 'For width w and length h. Each cell either is the corner where a tile begins or it is not, and that fixes the covering, so there are at most 2^(w·h) of them. There really are very many: 35,863,972 for 8 by 8.',
      idea: [
        'Go to the first free cell, row by row. Some tile has to cover it, and since everything before it is full, this cell is the corner of that tile.',
        'Try every side that fits there: as long as the cells next to it are free and the floor is long enough. Lay the tile, go on with the next free cell, and take the tile away again.',
        'When no cell is free any more, compare the number of tiles with the fewest so far.',
      ],
      right: 'In every covering the first free cell belongs to exactly one tile, and it is its corner. All sides are tried for it, so each covering is met exactly once. The fewest tiles among all of them are the answer.',
      use: 'For tiny floors, and to check a better way on them. Up to about 6 by 7 it is quick.',
      views: { floor: FLOOR },
      *steps({ width, height }) {
        const taken = Array.from({ length: height }, () => Array(width).fill(false)), tiles = [], found = []
        let best = width * height, seen = 0
        // The tiles are kept as they are drawn, counted from below
        const fill = () => {
          if (seen > 3000) return
          const at = taken.flat().indexOf(false)
          if (at < 0) {
            seen++
            if (found.length < HEAD) found.push({ tiles: tiles.map((t) => [...t]), before: seen === 1 ? null : best })
            best = Math.min(best, tiles.length)
            return
          }
          const r = Math.floor(at / width), c = at % width
          for (let side = 1; r + side <= height && c + side <= width && !taken[r][c + side - 1]; side++) {
            const mark = (on) => { for (let i = 0; i < side * side; i++) taken[r + Math.floor(i / side)][c + (i % side)] = on }
            mark(true)
            tiles.push([c, height - r - side, side])
            fill()
            tiles.pop()
            mark(false)
          }
        }
        fill()
        const answer = fewest(width, height)
        yield { at: ['begin'], say: 'Nothing lies on the floor. The first free cell is at the top left.', vars: {}, floor: floor(width, height, [], { now: [0, height - 1, 1, 1] }) }
        for (const [k, { tiles: lie, before }] of found.entries()) {
          const less = before === null || lie.length < before
          yield { at: ['full', 'less'], say: `Covering ${k + 1}: ${squares(lie.length)}. ${before === null ? 'That is the first number to compare with.' : less ? 'That is the fewest so far.' : `The fewest so far are ${before}.`}`, vars: { fewest: Math.min(before ?? Infinity, lie.length) }, floor: floor(width, height, lie, less ? { good: [0, 0, width, height] } : {}) }
        }
        if (seen > found.length) yield { at: ['full', 'less'], say: `There are ${seen > 3000 ? 'thousands of' : seen - found.length} more coverings, and all of them are gone through.`, vars: { fewest: answer }, floor: floor(width, height, []) }
        yield { at: ['end'], say: `All coverings are seen. The fewest had ${squares(answer)}. Return ${answer}.`, vars: { fewest: answer }, floor: floor(width, height, []) }
        return answer
      },
      code: {
        python: `
def fewest_tiles(width, height):
    taken = [[False] * width for _ in range(height)]
    best = width * height                                 #@ begin

    def fill(used):
        nonlocal best
        first = 0
        while first < width * height and taken[first // width][first % width]:
            first += 1
        if first == width * height:                       #@ full
            best = min(best, used)                        #@ less
            return
        r, c = divmod(first, width)
        side = 1
        while r + side <= height and c + side <= width and not taken[r][c + side - 1]:
            cells = [(y, x) for y in range(r, r + side) for x in range(c, c + side)]
            for y, x in cells:
                taken[y][x] = True
            fill(used + 1)
            for y, x in cells:
                taken[y][x] = False
            side += 1

    fill(0)
    return best                                           #@ end
`,
        js: `
function fewestTiles(width, height) {
  const taken = new Array(width * height).fill(false);
  let best = width * height;                              //@ begin

  function mark(first, side, value) {
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) taken[first + y * width + x] = value;
    }
  }

  function fill(used) {
    const first = taken.indexOf(false);
    if (first < 0) {                                      //@ full
      best = Math.min(best, used);                        //@ less
      return;
    }
    const r = Math.floor(first / width), c = first % width;
    for (let side = 1; r + side <= height && c + side <= width; side++) {
      if (taken[first + side - 1]) break;
      mark(first, side, true);
      fill(used + 1);
      mark(first, side, false);
    }
  }

  fill(0);
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static boolean[][] taken;
  static int width, height, best;

  static void mark(int r, int c, int side, boolean value) {
    for (int y = r; y < r + side; y++) {
      for (int x = c; x < c + side; x++) taken[y][x] = value;
    }
  }

  static void fill(int used) {
    int first = 0;
    while (first < width * height && taken[first / width][first % width]) first++;
    if (first == width * height) {                        //@ full
      best = Math.min(best, used);                        //@ less
      return;
    }
    int r = first / width, c = first % width;
    for (int side = 1; r + side <= height && c + side <= width; side++) {
      if (taken[r][c + side - 1]) break;
      mark(r, c, side, true);
      fill(used + 1);
      mark(r, c, side, false);
    }
  }

  static int fewestTiles(int w, int h) {
    width = w;
    height = h;
    taken = new boolean[h][w];
    best = w * h;                                         //@ begin
    fill(0);
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<char>> taken;
int width, height, best;

void mark(int r, int c, int side, bool value) {
  for (int y = r; y < r + side; y++) {
    for (int x = c; x < c + side; x++) taken[y][x] = value;
  }
}

void fill(int used) {
  int first = 0;
  while (first < width * height && taken[first / width][first % width]) first++;
  if (first == width * height) {                          //@ full
    best = min(best, used);                               //@ less
    return;
  }
  int r = first / width, c = first % width;
  for (int side = 1; r + side <= height && c + side <= width; side++) {
    if (taken[r][c + side - 1]) break;
    mark(r, c, side, true);
    fill(used + 1);
    mark(r, c, side, false);
  }
}

int fewestTiles(int w, int h) {
  width = w;
  height = h;
  taken.assign(h, vector<char>(w, 0));
  best = w * h;                                           //@ begin
  fill(0);
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'skyline-with-a-bound',
      name: 'The lowest valley, and turn back early',
      time: 'O(wᵏ)', space: 'O(k·w)',
      growth: false,
      cost: 'For width w, and k tiles in the first covering that is found. No way is followed deeper than k tiles, and each has at most w sides to try. The bound leaves little of that: on the hardest floor up to 22 by 22, about 320,000 tiles are laid and taken away again.',
      idea: [
        'Lay the floor from one edge upwards, like bricks. Then you need no table of cells. It is enough to know for each column how far it is filled: the skyline.',
        'Always go to the lowest valley, and there to its left end. Try the largest tile first that fits into the valley and does not reach over the upper edge, then the smaller ones. So a covering with few tiles is known soon.',
        'Before each tile, ask what is still needed at least. All open columns have to reach the upper edge. A tile that touches it is at most as wide as the height that is missing above the valley, so it closes at most that many columns. If the tiles so far and these are not fewer than the best, turn back.',
      ],
      right: 'The cell at the left end of the lowest valley has to be covered, and only a tile that begins there can do it: to the left and below everything is full. All sides are tried, so no covering is lost except those that are cut. And a cut covering would have had at least as many tiles as one that is known already.',
      use: 'For the smallest number in a search with many ways: find a good answer early, and give up every branch that cannot beat it.',
      views: { floor: FLOOR, line: { type: 'row', label: 'skyline: filled up to', index: false } },
      *steps({ width, height }) {
        const tiles = [], line = Array(width).fill(0), events = []
        let best = width * height
        const draw = (at, say, lie, tops, mark, tone = {}) => ({ at, say, vars: { best: mark }, floor: floor(width, height, lie, tone), line: { cells: [...tops] } })
        const note = (event) => events.push({ ...event, tiles: tiles.map((t) => [...t]), line: [...line], best })
        const fill = () => {
          const low = Math.min(...line), open = line.filter((top) => top < height).length, used = tiles.length
          if (!open) { best = used; note({ full: true }); return }
          const need = Math.ceil(open / (height - low))
          if (used + need >= best) { note({ need, open, room: height - low }); return }
          const a = line.indexOf(low)
          let b = a
          while (b < width && line[b] === low) b++
          for (let side = Math.min(b - a, height - low); side; side--) {
            for (let i = a; i < a + side; i++) line[i] += side
            tiles.push([a, low, side])
            note({ side, again: side < Math.min(b - a, height - low) })
            fill()
            tiles.pop()
            for (let i = a; i < a + side; i++) line[i] -= side
          }
        }
        yield draw(['begin'], `${width * height} tiles of side 1 would do. This is the number to beat.`, [], line, best)
        fill()
        const wins = events.map((e, i) => (e.full ? i : -1)).filter((i) => i >= 0), last = wins.at(-1) ?? -1
        const shown = events.length <= HEAD + 4 ? events.length : HEAD
        for (const [i, e] of events.entries()) {
          if (i >= shown && i !== last) continue
          const [x, y, side] = e.tiles.at(-1) ?? [0, 0, 0], tile = LETTERS[(e.tiles.length - 1) % LETTERS.length]
          if (i >= shown) yield draw(['full'], `It goes on like this. ${i - shown + 1} steps later the floor is full with ${squares(e.best)}. That is the best.`, e.tiles, e.line, e.best, { good: [0, 0, width, height] })
          else if (e.full) yield draw(['full'], `The floor is full with ${squares(e.best)}. That is the new number to beat.`, e.tiles, e.line, e.best, { good: [0, 0, width, height] })
          else if (e.need) yield draw(['low', 'bound'], e.tiles.length ? `${e.tiles.length} so far, and ${e.open} open ${e.open === 1 ? 'column needs' : 'columns need'} at least ${e.need} more. Not fewer than ${e.best}: turn back.` : `At least ${e.need} are needed, so nothing can be better.`, e.tiles, e.line, e.best, side ? { bad: [x, y, side, side] } : {})
          else yield draw(['low', 'lay'], `${e.again ? `Take ${tile} away and try side ${side} there` : `The lowest valley takes a tile of side ${side}`}. ${e.tiles.length === 1 ? 'One tile lies' : `${e.tiles.length} tiles lie`} now.`, e.tiles, e.line, e.best, { now: [x, y, side, side] })
        }
        if (shown < events.length && last < events.length - 1) yield draw(['low', 'bound'], `After that every other way is cut off, ${events.length - Math.max(last + 1, shown)} steps in all.`, [], line, best)
        yield draw(['end'], `No way is left to try. Return ${best}.`, [], line, best)
        return best
      },
      code: {
        python: `
def fewest_tiles(width, height):
    best = width * height                                 #@ begin

    def fill(line, used):
        nonlocal best
        low = min(line)                                   #@ low
        if low == height:
            best = used                                   #@ full
            return
        room, open_columns = height - low, width - line.count(height)
        if used + (open_columns + room - 1) // room >= best:   #@ bound
            return
        left = right = line.index(low)
        while right < width and line[right] == low:
            right += 1
        for side in range(min(right - left, room), 0, -1):
            tile = (low + side,) * side                   #@ lay
            fill(line[:left] + tile + line[left + side:], used + 1)   #@ lay

    fill((0,) * width, 0)
    return best                                           #@ end
`,
        js: `
function fewestTiles(width, height) {
  const line = new Array(width).fill(0);
  let best = width * height;                              //@ begin

  function fill(used) {
    let low = height, left = 0, open = 0;
    for (let c = 0; c < width; c++) {
      if (line[c] < height) open++;
      if (line[c] < low) { low = line[c]; left = c; }     //@ low
    }
    if (open === 0) {
      best = used;                                        //@ full
      return;
    }
    const room = height - low;
    if (used + Math.ceil(open / room) >= best) return;    //@ bound
    let right = left;
    while (right < width && line[right] === low) right++;
    for (let side = Math.min(right - left, room); side > 0; side--) {
      for (let c = left; c < left + side; c++) line[c] = low + side;   //@ lay
      fill(used + 1);                                     //@ lay
      for (let c = left; c < left + side; c++) line[c] = low;
    }
  }

  fill(0);
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] line;
  static int width, height, best;

  static void fill(int used) {
    int low = height, left = 0, open = 0;
    for (int c = 0; c < width; c++) {
      if (line[c] < height) open++;
      if (line[c] < low) { low = line[c]; left = c; }     //@ low
    }
    if (open == 0) {
      best = used;                                        //@ full
      return;
    }
    int room = height - low;
    if (used + (open + room - 1) / room >= best) return;  //@ bound
    int right = left;
    while (right < width && line[right] == low) right++;
    for (int side = Math.min(right - left, room); side > 0; side--) {
      for (int c = left; c < left + side; c++) line[c] = low + side;   //@ lay
      fill(used + 1);                                     //@ lay
      for (int c = left; c < left + side; c++) line[c] = low;
    }
  }

  static int fewestTiles(int w, int h) {
    width = w;
    height = h;
    line = new int[w];
    best = w * h;                                         //@ begin
    fill(0);
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> line;
int width, height, best;

void fill(int used) {
  int low = height, left = 0, open = 0;
  for (int c = 0; c < width; c++) {
    if (line[c] < height) open++;
    if (line[c] < low) { low = line[c]; left = c; }       //@ low
  }
  if (open == 0) {
    best = used;                                          //@ full
    return;
  }
  int room = height - low;
  if (used + (open + room - 1) / room >= best) return;    //@ bound
  int right = left;
  while (right < width && line[right] == low) right++;
  for (int side = min(right - left, room); side > 0; side--) {
    for (int c = left; c < left + side; c++) line[c] = low + side;   //@ lay
    fill(used + 1);                                       //@ lay
    for (int c = left; c < left + side; c++) line[c] = low;
  }
}

int fewestTiles(int w, int h) {
  width = w;
  height = h;
  line.assign(w, 0);
  best = w * h;                                           //@ begin
  fill(0);
  return best;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Looks only at the area', js: `
function fewestTiles(width, height) {
  const fewest = [0];
  for (let area = 1; area <= width * height; area++) {
    fewest[area] = area;
    for (let side = 1; side * side <= area && side <= Math.min(width, height); side++) {
      fewest[area] = Math.min(fewest[area], fewest[area - side * side] + 1);
    }
  }
  return fewest[width * height];
}
` },
    { name: 'Always lays the largest tile', js: `
function fewestTiles(width, height) {
  let count = 0;
  while (width > 0 && height > 0) {
    if (width > height) [width, height] = [height, width];
    height -= width;
    count++;
  }
  return count;
}
` },
    { name: 'Uses tiles of one size only', js: `
function fewestTiles(width, height) {
  let a = width, b = height;
  while (b > 0) [a, b] = [b, a % b];
  return (width / a) * (height / a);
}
` },
    { name: 'Divides only by straight cuts', js: `
function fewestTiles(width, height) {
  const fewest = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      if (w === h) { fewest[h][w] = 1; continue; }
      fewest[h][w] = w * h;
      for (let c = 1; c < w; c++) fewest[h][w] = Math.min(fewest[h][w], fewest[h][c] + fewest[h][w - c]);
      for (let c = 1; c < h; c++) fewest[h][w] = Math.min(fewest[h][w], fewest[c][w] + fewest[h - c][w]);
    }
  }
  return fewest[height][width];
}
` },
    { name: 'Lays a tile over its neighbour', js: `
function fewestTiles(width, height) {
  let best = width * height;
  function fill(line, used) {
    const low = Math.min(...line);
    if (low === height) { best = Math.min(best, used); return; }
    if (used + 1 >= best) return;
    const left = line.indexOf(low);
    for (let side = Math.min(width - left, height - low); side > 0; side--) {
      fill(line.map((top, c) => (c >= left && c < left + side ? Math.max(top, low + side) : top)), used + 1);
    }
  }
  fill(new Array(width).fill(0), 0);
  return best;
}
` },
  ],
  mistakes: [
    { title: 'The largest tile comes first, always', text: 'A tile as wide as the floor leaves a strip, and narrow strips need many small tiles. Two middle-sized tiles side by side are often better. So the largest side is only the first one to try.', wrong: 'Always lays the largest tile', shows: { width: 5, height: 6 } },
    { title: 'Only straight cuts are considered', text: 'It looks complete to cut the floor in two from edge to edge and to solve both parts. For 16 by 17 this gives 9 tiles, yet 8 are enough. In such a covering no line between the tiles runs from edge to edge.' },
    { title: 'Counting with the area', text: 'The areas of the tiles have to add up to the area of the floor, but that is not enough. They also have to fit next to each other. The fewest square numbers that make up the area are only a lower limit.', wrong: 'Looks only at the area', shows: { width: 4, height: 7 } },
    { title: 'The valley has a right end as well', text: 'The tile may be as wide as the valley, not as wide as the rest of the floor. If it reaches over a column that is filled higher, two tiles lie on each other, and the number gets too small.', wrong: 'Lays a tile over its neighbour', shows: { width: 5, height: 4 } },
  ],
  questions: [
    { q: 'Why is the skyline enough, without a table of cells?', a: 'Because every tile is laid at the bottom of the lowest valley. So no hole is ever closed in under a tile, and all below the skyline is full. Where one tile ends and the next begins makes no difference for what comes later.' },
    { q: 'Would it help to remember the skylines that were met?', a: 'Less than you may think. On floors of about 20 by 20 it saves between 5 and 15 of 100 tiles that are laid, and looking up the skylines takes longer than that. The bound does the main work.' },
    { q: 'Why are the large tiles tried first?', a: 'Because a good covering is found early then, and from that moment on the bound cuts. Beginning with side 1, the first covering has as many tiles as the floor has cells, and for a long time nothing can be cut.' },
    { q: 'Is there no formula for it?', a: 'None is known. It is not even true that a larger floor needs more tiles: 15 by 17 takes 8, 18 by 19 takes 7. The tables that exist were found by searching.' },
  ],
  related: ['lay-the-pieces-into-the-box', 'fewest-squares-from-straight-cuts', 'fill-a-board-with-dominoes'],
}
