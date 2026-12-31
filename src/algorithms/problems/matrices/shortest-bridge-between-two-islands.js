const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const up = (t) => t[0].toUpperCase() + t.slice(1)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const key = ([r, c]) => r * 1000 + c
const around = (map, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => map[y]?.[x] !== undefined)
const allOf = (map) => map.flatMap((row, r) => [...row].map((_, c) => [r, c]))
// all islands, each as a list of its cells
const islandsOf = (map) => {
  const seen = new Set(), out = []
  for (const p of allOf(map)) {
    if (map[p[0]][p[1]] !== '#' || seen.has(key(p))) continue
    const one = [p]
    seen.add(key(p))
    for (const q of one) for (const n of around(map, q)) if (map[n[0]][n[1]] === '#' && !seen.has(key(n))) { seen.add(key(n)); one.push(n) }
    out.push(one)
  }
  return out
}
const steps = ([a, b], [c, d]) => Math.abs(a - c) + Math.abs(b - d)
const nearest = (p, others) => others.reduce((a, b) => (steps(p, b) < steps(p, a) ? b : a))
// first along the row, then along the column. The cells between the two ends
const between = ([r, c], [y, x]) => {
  const way = [], to = (a, b) => (a < b ? 1 : -1)
  for (let i = c; i !== x;) way.push([r, i += to(c, x)])
  for (let i = r; i !== y;) way.push([i += to(r, y), x])
  return way.slice(0, -1)
}
const named = (map, texts = {}) => ({ rows: map.map((row, r) => [...row].map((x, c) => texts[key([r, c])] ?? x)), left: range(map.length), top: range(map[0].length) })
const arrowsOf = (way) => way.slice(1).map((p, i) => [way[i], p])

export default {
  rank: 576,
  title: 'Shortest bridge between two islands',
  known: ['multi-source BFS'],
  also: ['shortest bridge', 'connect two islands', 'smallest gap between two areas'],
  level: 'medium',
  tags: ['breadth-first search', 'shortest path', 'matrix', 'graph', 'queue'],
  topics: ['graph-traversal'],
  about: 'Two islands lie on the map. Over how many cells of water does the shortest bridge between them lead?',

  task: [
    'A ferry has stopped running, and the two islands of a village shall be joined by a floating bridge. The map shows `#` for land and `.` for water, and there are exactly two islands on it. Cells of land that share a side belong to the same island.',
    'The bridge is made of floats, one for each cell of water. Two floats hold together if their cells share a side, and in the same way a float holds on to land. The bridge may begin and end anywhere on the shore, and it may have bends.',
    'Return the smallest number of floats that joins the two islands.',
  ],
  call: {
    name: 'bridgeLength',
    takes: { map: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 100, most: 7 } },
    gives: 'int',
    valid({ map }) {
      if (!map[0].length || map.some((row) => row.length !== map[0].length)) return 'Map: all rows need the same number of cells, at least one.'
      if (map[0].length > 100) return 'Map: at most 100 cells in a row.'
      if (map.some((row) => /[^#.]/.test(row))) return 'Map: use # for land and . for water.'
      const n = islandsOf(map).length
      if (n !== 2) return `Map: exactly two islands are needed, here ${n === 1 ? 'is 1' : `are ${n}`}.`
    },
  },
  examples: [
    { in: { map: ['##....', '###...', '#....#', '....##', '....#.'] }, out: 3, why: 'The bridge begins next to row 1, column 2 and needs three floats and one bend. Straight along row 2 it would take four.' },
    { in: { map: ['#.', '.#'] }, out: 1, why: 'The islands touch at a corner, but that does not join them. One float in a free corner does.' },
    { in: { map: ['#..#'] }, out: 2, why: 'In a single row there is only the straight way, over two cells of water.' },
  ],
  limits: [
    { is: '1 to 100 rows and 1 to 100 columns', so: 'That is up to 10,000 cells. Two islands of 3,300 cells each make almost 11 million pairs of cells.' },
    { is: 'There are exactly two islands', so: 'So there is always an answer, and it is at least 1. A search that starts at one island is sure to arrive at the other one.', met: ({ map }) => islandsOf(map).length === 2 },
  ],
  hints: [
    'Take one cell of the first island and one of the second. How many floats lie between the two if you know how many rows and columns they are apart?',
    'You do not have to choose the best place for the start. Can the search begin at all cells of one island at the same time?',
    'Give each cell of water a number: how many floats are needed to reach it from the first island. Which cells get a 1, which a 2? When may you stop?',
  ],
  asks: {
    views: { map: { type: 'grid', label: 'solid = land', look: 'map' } },
    *steps({ map }) {
      const [one, two] = islandsOf(map), draw = (say, tone = {}, arrows = []) => ({ say, map: { ...named(map), tone, arrows } })
      yield draw('Two islands, one at the upper left and one at the lower right. The framed cells are water.', { kept: one, pair: two })
      yield draw('Straight along row 2 the bridge would need four floats.', { bad: range(4, 1).map((c) => [2, c]) }, [[[2, 0], [2, 5]]])
      yield draw('Across a corner nothing holds. A float in row 2, column 3 has no side in common with the land in row 1, column 2.', { bad: [[2, 3]], now: [[1, 2]] }, [[[1, 2], [2, 3]]])
      yield draw('With one bend three floats are enough. There is no bridge with two, so the answer is 3.', { good: [[1, 3], [1, 4], [2, 4]] }, arrowsOf([[1, 2], [1, 3], [1, 4], [2, 4], [3, 4]]))
    },
  },
  cases: [
    { name: 'One float in a row', in: { map: ['#.#'] } },
    { name: 'A single column', in: { map: ['#', '.', '.', '.', '#', '#'] } },
    { name: 'Far apart in two corners', in: { map: ['#....', '.....', '.....', '....#'] } },
    { name: 'One island around the other', in: { map: ['#######', '#.....#', '#.....#', '#..#..#', '#.....#', '#.....#', '#######'] } },
    { name: 'The long arm is close', in: { map: ['#######', '#......', '#......', '.....##'] } },
    { name: 'The closest arm points up', in: { map: ['#.....', '#.#.#.', '###...'] } },
    { name: 'Many bridges of the same length', in: { map: ['##..##', '##..##', '##..##'] } },
    { name: 'The first cell lies far away', in: { map: ['....#', '#...#', '#...#', '#.###'] } },
    { name: 'Hooks that reach into each other', in: { map: ['####...', '#......', '#..####', '#.....#', '......#'] } },
    { name: 'A step to the side is shorter', in: { map: ['##...', '##...', '...##', '...##'] } },
  ],
  large: [100],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(3, 6), land = range(rows).map(() => Array(cols).fill('.')), a = [r.int(0, rows - 1), 0], b = [r.int(0, rows - 1), cols - 1]
    // two spots grow in turn, and neither takes a cell next to the other one
    const spots = [a, b].map((p, i) => ({ mark: 'AB'[i], cells: [p], size: n ? Math.floor((n * n) / 5) : r.int(1, Math.ceil((rows * cols) / 4)) }))
    spots.forEach((s) => { land[s.cells[0][0]][s.cells[0][1]] = s.mark })
    for (const s of spots) {
      for (let tries = 0; s.cells.length < s.size && tries < s.size * 12; tries++) {
        const [y, x] = r.pick(around(land, r.pick(s.cells)))
        if (land[y][x] !== '.' || around(land, [y, x]).some(([v, w]) => land[v][w] !== '.' && land[v][w] !== s.mark)) continue
        land[y][x] = s.mark
        s.cells.push([y, x])
      }
    }
    return { map: land.map((row) => row.join('').replace(/[AB]/g, '#')) }
  },
  // a third of the map is land on the left, a third on the right
  worst: (n) => ({ map: range(n).map(() => range(n).map((c) => (c < Math.max(1, Math.floor(n / 3)) || c >= n - Math.max(1, Math.floor(n / 3)) ? '#' : '.')).join('')) }),

  approaches: [
    {
      id: 'measure-every-pair',
      name: 'Measure from every cell to every cell',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns each island can have r · c / 2 cells. Every cell of the first one is compared with every cell of the second one.',
      idea: [
        'Whoever goes from one cell to another without slanted steps needs as many steps as the two are rows and columns apart, added up. The last step is the one onto the other island, so there is one float less than steps.',
        'First find out which land belongs to which island. Walk over the first island from its first cell, the rest is the second one. Then measure every pair of cells and keep the smallest number.',
      ],
      right: 'No bridge between two cells can be shorter than rows plus columns apart, minus 1. And the closest pair really has such a bridge: if there were land on the way between the two, that land would belong to one of the islands and would be closer to the other one. So there is only water in between.',
      use: 'For small maps, and as a surprise: no search through the water is needed.',
      views: { map: { type: 'grid', label: 'the two islands A and B', look: 'map' } },
      *steps({ map }) {
        const [one, two] = islandsOf(map), texts = Object.fromEntries([...one.map((p) => [key(p), 'A']), ...two.map((p) => [key(p), 'B'])]), order = [...one].sort((p, q) => key(p) - key(q))
        let best = null, pairs = 0, ends
        const draw = (at, say, tone = {}, arrows = []) => ({ at, say, vars: { best: best ?? '∞', pairs }, map: { ...named(map, texts), tone, arrows } })
        yield draw('split', `Walk over the island of the first land cell and call it A: ${count(one.length, 'cell')}. All other land is B: ${count(two.length, 'cell')}.`, { kept: one, pair: two })
        for (const p of order) {
          const q = nearest(p, two), floats = steps(p, q) - 1, rows = Math.abs(p[0] - q[0]), cols = Math.abs(p[1] - q[1]), better = best === null || floats < best
          pairs += two.length
          if (better) { best = floats; ends = [p, q] }
          yield draw(better ? ['measure', 'best'] : 'measure', `${up(cell(p))}: measure to ${two.length === 1 ? 'the only cell' : `all ${two.length} cells`} of B. The nearest is ${count(rows, 'row')} and ${count(cols, 'column')} away, ${rows} + ${cols} − 1 = ${count(floats, 'float')}. ${better ? 'The best so far.' : `The best stays ${best}.`}`, { now: [p], kept: one.filter((a) => a !== p), pair: two.filter((b) => b !== q || !better), good: better ? [q] : [] }, [[p, q]])
        }
        const bridge = between(...ends)
        yield draw('end', `${pairs === 1 ? 'Only one pair was' : `${pairs} pairs were`} measured. ${pairs === 1 ? 'It' : 'The closest one'} is ${best + 1} ${best ? 'steps' : 'step'} apart, so the bridge has ${count(best, 'float')}.`, { good: bridge, kept: one, pair: two }, arrowsOf([ends[0], ...bridge, ends[1]]))
        return best
      },
      code: {
        python: `
def bridge_length(map):
    rows, cols = len(map), len(map[0])
    land = [(r, c) for r in range(rows) for c in range(cols) if map[r][c] == "#"]
    first = [land[0]]
    marked = {land[0]}
    for r, c in first:
        for cell in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            y, x = cell
            if 0 <= y < rows and 0 <= x < cols and map[y][x] == "#" and cell not in marked:
                marked.add(cell)
                first.append(cell)
    second = [cell for cell in land if cell not in marked]    #@ split

    best = rows + cols
    for r, c in first:
        for y, x in second:
            floats = abs(r - y) + abs(c - x) - 1              #@ measure
            if floats < best:
                best = floats                                 #@ best
    return best                                               #@ end
`,
        js: `
function bridgeLength(map) {
  const rows = map.length, cols = map[0].length;
  const marked = map.map(() => Array(cols).fill(false));
  const row = map.findIndex((line) => line.includes("#"));
  const first = [[row, map[row].indexOf("#")]], second = [];
  marked[row][first[0][1]] = true;
  for (const [r, c] of first) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      if (map[y][x] !== "#" || marked[y][x]) continue;
      marked[y][x] = true;
      first.push([y, x]);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (map[r][c] === "#" && !marked[r][c]) second.push([r, c]);   //@ split
    }
  }

  let best = rows + cols;
  for (const [r, c] of first) {
    for (const [y, x] of second) {
      const floats = Math.abs(r - y) + Math.abs(c - x) - 1;          //@ measure
      if (floats < best) best = floats;                              //@ best
    }
  }
  return best;                                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int bridgeLength(String[] map) {
    int rows = map.length, cols = map[0].length();
    boolean[][] marked = new boolean[rows][cols];
    List<int[]> first = new ArrayList<>(), second = new ArrayList<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (map[r].charAt(c) != '#' || marked[r][c]) continue;
        if (first.isEmpty()) walk(map, marked, first, r, c);
        else second.add(new int[] {r, c});                 //@ split
      }
    }
    int best = rows + cols;
    for (int[] a : first) {
      for (int[] b : second) {
        int floats = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) - 1;   //@ measure
        if (floats < best) best = floats;                  //@ best
      }
    }
    return best;                                           //@ end
  }

  static void walk(String[] map, boolean[][] marked, List<int[]> island, int r, int c) {
    marked[r][c] = true;
    island.add(new int[] {r, c});
    for (int i = 0; i < island.size(); i++) {
      for (int[] d : AROUND) {
        int y = island.get(i)[0] + d[0], x = island.get(i)[1] + d[1];
        if (y < 0 || y == map.length || x < 0 || x == map[0].length()) continue;
        if (map[y].charAt(x) != '#' || marked[y][x]) continue;
        marked[y][x] = true;
        island.add(new int[] {y, x});
      }
    }
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using Cells = vector<pair<int, int>>;

void walk(const vector<string>& map, vector<vector<bool>>& marked,
          Cells& island, int r, int c) {
  int rows = map.size(), cols = map[0].size();
  marked[r][c] = true;
  island.push_back({r, c});
  for (size_t i = 0; i < island.size(); i++) {
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = island[i].first + dy, x = island[i].second + dx;
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (map[y][x] != '#' || marked[y][x]) continue;
      marked[y][x] = true;
      island.push_back({y, x});
    }
  }
}

int bridgeLength(const vector<string>& map) {
  int rows = map.size(), cols = map[0].size();
  vector<vector<bool>> marked(rows, vector<bool>(cols, false));
  Cells first, second;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (map[r][c] != '#' || marked[r][c]) continue;
      if (first.empty()) walk(map, marked, first, r, c);
      else second.push_back({r, c});                       //@ split
    }
  }
  int best = rows + cols;
  for (auto [r, c] : first) {
    for (auto [y, x] : second) {
      int floats = abs(r - y) + abs(c - x) - 1;            //@ measure
      if (floats < best) best = floats;                    //@ best
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'rings-around-one-island',
      name: 'Let rings grow around one island',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every cell gets its number once and looks at its four neighbours once. Often much of the map is never reached, because the search stops at the other shore.',
      idea: [
        'Lay a ring of floats around the whole first island: all water that shares a side with it. If the ring touches the second island, one float is enough. If not, lay the next ring around the first one, and so on. The number of the ring that touches the other shore is the answer.',
        'In the code the first island is walked over and all of its cells go into a list. The same list is then read once more from the front. Each cell gives its free neighbours in the water a number larger by 1 and puts them at the end. So the numbers in the list never fall, and the rings come out by themselves.',
        'It is the spreading from many cells at once that you may know from the problem Minutes until all are reached. Two things are new: the starting cells have to be found first, and it is over at the first touch.',
      ],
      right: 'Ring k holds exactly the cells that can be reached with k floats and not with fewer. The cells are read ring by ring. So the first one that has land of the other island next to it has the smallest number of all such cells. That is the shortest bridge.',
      use: 'The way to go. It also works if rocks lie in the water that no bridge can cross. Measuring in a straight count of rows and columns does not.',
      views: { map: { type: 'grid', label: 'number = floats needed to get here', look: 'map' } },
      *steps({ map }) {
        const [one, two] = islandsOf(map), texts = Object.fromEntries([...one.map((p) => [key(p), 'A']), ...two.map((p) => [key(p), 'B'])]), before = new Map()
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, map: { ...named(map, texts), tone, arrows } })
        yield draw('begin', `The first land in reading order is ${cell(one[0])}. Its island is to be A, and only this cell is marked yet.`, {}, { now: [one[0]] })
        yield draw(one.length > 1 ? 'mark' : 'begin', `Walk over the whole island and put all of its cells into the list: ${one.length}. The other land is B.`, {}, { now: one, pair: two })
        let ring = one, k = 0
        for (;;) {
          const touch = k ? ring.find((p) => around(map, p).some((q) => texts[key(q)] === 'B')) : null
          if (touch) {
            const shore = around(map, touch).find((q) => texts[key(q)] === 'B'), way = [touch]
            yield draw('touch', `${up(cell(touch))} has land of B next to it. It is in ring ${k}, and no ring before it touched B.`, { ring: k }, { kept: one, pair: two.filter((p) => key(p) !== key(shore)), now: [touch], good: [shore] }, [[touch, shore]])
            while (before.get(key(way[0])) && way.length < k) way.unshift(before.get(key(way[0])))
            yield draw('touch', `Go back along the falling numbers, and you have the bridge. It needs ${count(k, 'float')}.`, { ring: k }, { good: way, kept: one, pair: two }, arrowsOf([before.get(key(way[0])), ...way, shore]))
            return k
          }
          const next = [], from = []
          for (const p of ring) for (const q of around(map, p)) if (texts[key(q)] === undefined) { texts[key(q)] = k + 1; before.set(key(q), p); next.push(q); from.push([p, q]) }
          k++
          yield draw('spread', `Ring ${k}: ${next.length === 1 ? 'one free cell of water lies' : `${next.length} free cells of water lie`} next to ${k === 1 ? 'island A' : `ring ${k - 1}`}. ${next.length === 1 ? 'It gets' : 'They get'} a ${k}.`, { ring: k }, { kept: one, pair: two, now: next }, from)
          ring = next
        }
      },
      code: {
        python: `
def bridge_length(map):
    rows, cols = len(map), len(map[0])
    row = next(r for r in range(rows) if "#" in map[r])
    col = map[row].index("#")
    floats = [[-1] * cols for _ in range(rows)]
    floats[row][col] = 0                              #@ begin
    cells = [(row, col)]                              #@ begin

    def around(r, c):
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and floats[y][x] < 0:
                yield y, x

    for r, c in cells:
        for y, x in around(r, c):
            if map[y][x] == "#":
                floats[y][x] = 0                      #@ mark
                cells.append((y, x))                  #@ mark

    for r, c in cells:
        for y, x in around(r, c):
            if map[y][x] == "#":
                return floats[r][c]                   #@ touch
            floats[y][x] = floats[r][c] + 1           #@ spread
            cells.append((y, x))
`,
        js: `
function bridgeLength(map) {
  const rows = map.length, cols = map[0].length;
  const row = map.findIndex((line) => line.includes("#"));
  const col = map[row].indexOf("#");
  const floats = map.map(() => Array(cols).fill(-1));
  floats[row][col] = 0;                               //@ begin
  const cells = [[row, col]];                         //@ begin
  const around = (r, c) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
    .filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && floats[y][x] < 0);

  for (const [r, c] of cells) {
    for (const [y, x] of around(r, c)) {
      if (map[y][x] !== "#") continue;
      floats[y][x] = 0;                               //@ mark
      cells.push([y, x]);                             //@ mark
    }
  }
  for (const [r, c] of cells) {
    for (const [y, x] of around(r, c)) {
      if (map[y][x] === "#") return floats[r][c];     //@ touch
      floats[y][x] = floats[r][c] + 1;                //@ spread
      cells.push([y, x]);
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int bridgeLength(String[] map) {
    int rows = map.length, cols = map[0].length(), row = 0;
    while (map[row].indexOf('#') < 0) row++;
    int[][] floats = new int[rows][cols];
    for (int[] line : floats) Arrays.fill(line, -1);
    List<int[]> cells = new ArrayList<>();
    cells.add(new int[] {row, map[row].indexOf('#')});   //@ begin
    floats[row][map[row].indexOf('#')] = 0;           //@ begin

    for (int i = 0; i < cells.size(); i++) {
      for (int[] d : AROUND) {
        int y = cells.get(i)[0] + d[0], x = cells.get(i)[1] + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols || floats[y][x] >= 0) continue;
        if (map[y].charAt(x) != '#') continue;
        floats[y][x] = 0;                             //@ mark
        cells.add(new int[] {y, x});                  //@ mark
      }
    }
    for (int i = 0; i < cells.size(); i++) {
      int[] p = cells.get(i);
      for (int[] d : AROUND) {
        int y = p[0] + d[0], x = p[1] + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols || floats[y][x] >= 0) continue;
        if (map[y].charAt(x) == '#') return floats[p[0]][p[1]];   //@ touch
        floats[y][x] = floats[p[0]][p[1]] + 1;        //@ spread
        cells.add(new int[] {y, x});
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int bridgeLength(const vector<string>& map) {
  int rows = map.size(), cols = map[0].size(), row = 0;
  while (map[row].find('#') == string::npos) row++;
  int col = map[row].find('#');
  const vector<pair<int, int>> around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
  vector<vector<int>> floats(rows, vector<int>(cols, -1));
  floats[row][col] = 0;                               //@ begin
  vector<pair<int, int>> cells = {{row, col}};        //@ begin

  for (size_t i = 0; i < cells.size(); i++) {
    auto [r, c] = cells[i];
    for (auto [dy, dx] : around) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols || floats[y][x] >= 0) continue;
      if (map[y][x] != '#') continue;
      floats[y][x] = 0;                               //@ mark
      cells.push_back({y, x});                        //@ mark
    }
  }
  for (size_t i = 0; i < cells.size(); i++) {
    auto [r, c] = cells[i];
    for (auto [dy, dx] : around) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols || floats[y][x] >= 0) continue;
      if (map[y][x] == '#') return floats[r][c];      //@ touch
      floats[y][x] = floats[r][c] + 1;                //@ spread
      cells.push_back({y, x});
    }
  }
  return -1;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Starts from a single cell of the first island',
      js: `
function bridgeLength(map) {
  const row = map.findIndex((line) => line.includes("#")), col = map[row].indexOf("#");
  const mine = map.map((line) => [...line].map(() => false)), cells = [[row, col]];
  mine[row][col] = true;
  for (const [r, c] of cells) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (map[y] && map[y][x] === "#" && !mine[y][x]) { mine[y][x] = true; cells.push([y, x]); }
    }
  }
  let best = Infinity;
  map.forEach((line, r) => [...line].forEach((x, c) => {
    if (x === "#" && !mine[r][c]) best = Math.min(best, Math.abs(r - row) + Math.abs(c - col) - 1);
  }));
  return best;
}
`,
    },
    {
      name: 'Lets floats hold together at the corners',
      js: `
function bridgeLength(map) {
  const row = map.findIndex((line) => line.includes("#")), col = map[row].indexOf("#");
  const far = map.map((line) => [...line].map(() => -1)), cells = [[row, col]];
  far[row][col] = 0;
  for (const [r, c] of cells) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (map[y] && map[y][x] === "#" && far[y][x] < 0) { far[y][x] = 0; cells.push([y, x]); }
    }
  }
  for (const [r, c] of cells) {
    for (let y = r - 1; y <= r + 1; y++) {
      for (let x = c - 1; x <= c + 1; x++) {
        if (!map[y] || map[y][x] === undefined || far[y][x] >= 0) continue;
        if (map[y][x] === "#") return far[r][c];
        far[y][x] = far[r][c] + 1;
        cells.push([y, x]);
      }
    }
  }
}
`,
    },
    {
      name: 'Looks only for bridges without a bend',
      js: `
function bridgeLength(map) {
  const row = map.findIndex((line) => line.includes("#")), col = map[row].indexOf("#");
  const mine = map.map((line) => [...line].map(() => false)), cells = [[row, col]];
  mine[row][col] = true;
  for (const [r, c] of cells) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (map[y] && map[y][x] === "#" && !mine[y][x]) { mine[y][x] = true; cells.push([y, x]); }
    }
  }
  let best = map.length + map[0].length;
  for (const [r, c] of cells) {
    for (const [a, b] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      let y = r + a, x = c + b, floats = 0;
      while (map[y] && map[y][x] === ".") { y += a; x += b; floats++; }
      if (floats && map[y] && map[y][x] === "#" && !mine[y][x]) best = Math.min(best, floats);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Measures between the frames around the islands',
      js: `
function bridgeLength(map) {
  const row = map.findIndex((line) => line.includes("#")), col = map[row].indexOf("#");
  const mine = map.map((line) => [...line].map(() => false)), cells = [[row, col]], other = [];
  mine[row][col] = true;
  for (const [r, c] of cells) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (map[y] && map[y][x] === "#" && !mine[y][x]) { mine[y][x] = true; cells.push([y, x]); }
    }
  }
  map.forEach((line, r) => [...line].forEach((x, c) => { if (x === "#" && !mine[r][c]) other.push([r, c]); }));
  const frame = (list, i) => [Math.min(...list.map((p) => p[i])), Math.max(...list.map((p) => p[i]))];
  const gap = (i) => {
    const [a, b] = frame(cells, i), [c, d] = frame(other, i);
    return Math.max(0, a - d, c - b);
  };
  return Math.max(1, gap(0) + gap(1) - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting from one cell', text: 'The best place for the bridge can be anywhere on the shore. A search from the first land cell measures from there, and the way over its own island is counted as if it were water. All cells of the island have to start together, with 0.', wrong: 'Starts from a single cell of the first island', shows: { map: ['##.#'] } },
    { title: 'Building across corners', text: 'Two floats that touch only at a corner drift apart. The same holds for the last float and the land. There are four neighbours, not eight.', wrong: 'Lets floats hold together at the corners', shows: { map: ['#..', '..#'] } },
    { title: 'Looking only straight ahead', text: 'A straight bridge may be longer than one with a bend, or there may be none at all. This happens whenever the closest cells share neither a row nor a column.', wrong: 'Looks only for bridges without a bend', shows: { map: ['##...', '#....', '...##'] } },
    { title: 'Measuring around the islands', text: 'A frame around an island also holds the water in its bays. Two frames can overlap, though the islands lie far apart.', wrong: 'Measures between the frames around the islands', shows: { map: ['###', '#..', '...', '..#'] } },
    { title: 'Counting steps in place of floats', text: 'From shore to shore there is always one step more than there are floats, because the last step leads onto land. If your answer is always too large by 1, this is the reason.' },
  ],
  questions: [
    { q: 'Does it matter from which island I start?', a: 'Not for the answer. For the work it can: a small island in a wide sea has to send out rings in all directions. The number of cells that are looked at is at most the whole map either way.' },
    { q: 'Can I let rings grow around both islands at the same time?', a: 'Yes. Then they meet in the middle, and each side has to go only half as far. Where a cell of one ring lies next to a cell of the other, the bridge has as many floats as their two numbers together. Take turns with whole rings, and compare all the places where the last ring meets the other side.' },
    { q: 'What if there are more than two islands?', a: 'If each bridge leads from one island to another, it becomes the search for the cheapest spanning tree: the islands are points, and every possible bridge is a link with a price. If bridges may also branch in the open water, it gets much harder, and no fast way is known for many islands.' },
    { q: 'What if some cells of water are deeper and cost more?', a: 'Then rings of equal number are no longer rings of equal cost. Always go on from the cell that is cheapest so far, with a heap in place of the list. That is Dijkstra\'s algorithm.' },
    { q: 'Why does the list not have to be sorted?', a: 'It is sorted by itself. First come all cells with 0. They add only cells with 1, and these add only cells with 2. A cell with a larger number never stands before one with a smaller number.' },
  ],
  related: ['minutes-until-all-are-reached', 'distance-to-the-nearest-zero', 'one-more-piece-of-land', 'shortest-way-through-a-maze'],
}
