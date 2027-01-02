const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const columns = (a, b) => (a === b ? `column ${a + 1}` : `columns ${a + 1} to ${b + 1}`)
const landOf = (chart, from, to) => range(0, chart.length).flatMap((r) => range(from, to + 1).filter((c) => chart[r][c] === '#').map((c) => [r, c]))
const key = ([r, c]) => `${r},${c}`
/** The islands among the cells given, each as a list of its cells, by rows */
function islandsOf(cells) {
  const open = new Map(cells.map((x) => [key(x), x])), out = []
  for (const first of cells) {
    if (!open.delete(key(first))) continue
    const island = [first]
    for (const [r, c] of island) for (const x of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (open.delete(key(x))) island.push(x)
    out.push(island)
  }
  return out
}
/** The map, with all that is outside of the window in grey. Columns are counted from 1. */
const outside = (chart, from, to) => range(0, chart.length).flatMap((r) => range(0, chart[0].length).filter((c) => c < from || c > to).map((c) => [r, c]))
const roll = (chart, from, to, tone = {}, arrows) => ({ rows: chart.map((row) => [...row]), top: range(1, chart[0].length + 1), tone: { ...tone, gone: outside(chart, from, to) }, ...(arrows ? { arrows } : {}) })
const drawn = (r, h, n, isLand) => range(0, h).map((y) => range(0, n).map((x) => (isLand(y, x) ? '#' : '.')).join(''))
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** A right answer as text. Some of the wrong ones are this one with a place changed. */
const JOINED = `
function islandsShown(chart, width) {
  const height = chart.length, length = chart[0].length, isLand = (r, c) => c >= 0 && chart[r][c] === '#';
  const change = new Int32Array(length + width + 1), shown = [];
  let links = [], land = 0, joints = 0;
  for (let c = 0; c < length; c++) {
    const fresh = [], kept = [], group = Array.from({ length: 2 * height }, (_, x) => x);
    const root = (x) => { while (group[x] !== x) x = group[x]; return x; };
    for (let r = 1; r < height; r++) if (isLand(r - 1, c) && isLand(r, c)) fresh.push([height + r - 1, height + r, c]);
    for (let r = 0; r < height; r++) {
      if (isLand(r, c - 1) && isLand(r, c)) fresh.push([r, height + r, c - 1]);
      land += isLand(r, c) - isLand(r, c - width);
    }
    for (const list of [fresh, links]) for (const [from, to, left] of list) {
      const a = root(from), b = root(to);
      if (a === b) { if (list === links && left + width > c) { change[c]--; change[left + width]++; } continue; }
      if (list === fresh) { change[c]++; change[left + width]--; }
      if (a >= height && b >= height) kept.push([a - height, b - height, left]);
      group[Math.min(a, b)] = Math.max(a, b);
    }
    links = kept;
    joints += change[c];
    if (c >= width - 1) shown.push(land - joints);
  }
  return shown;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), JOINED)

export default {
  rank: 4041,
  title: 'Islands in every picture of a long strip',
  known: ['spanning forest of a sliding window', 'connected components in a strip'],
  also: ['number of islands in every subgrid', 'count components for each window of columns', 'sliding window over a grid'],
  level: 'very hard',
  sections: ['matrices', 'graph-search'],
  parts: { 'sliding-window': 'window-with-a-table', matrices: 'islands-and-flood-fill', 'graph-search': 'union-find' },
  tags: ['sliding window', 'union-find', 'spanning tree', 'matrix', 'divide and conquer'],
  topics: ['dsu', 'graph-traversal'],
  about: 'A long sea map runs behind a window. Say for each of its positions how many islands the window shows, without counting anew.',

  task: [
    'On a ferry a long sea map is rolled past a window while the ship sails on. `chart` holds the rows of this map: `#` is land and `.` is water. The window is as high as the map and shows `width` columns of it. It starts at the left end, and from picture to picture the map moves on by one column.',
    'Two cells of land belong together if they share a side and both are **in the picture**. What is joined only outside of the window looks like separate islands.',
    'Return a list with the number of islands in each picture, from the first columns to the last ones.',
  ],
  call: {
    name: 'islandsShown',
    takes: {
      chart: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 8, most: 6 },
      width: { type: 'int', label: 'Columns in the window', min: 1, max: 50000, most: 8 },
    },
    gives: 'int[]',
    valid({ chart, width }) {
      if (!chart[0].length || chart.some((row) => row.length !== chart[0].length)) return 'Map: all rows need the same number of cells, at least one.'
      if (chart[0].length > 50000) return 'Map: at most 50,000 cells in a row.'
      if (chart.some((row) => /[^#.]/.test(row))) return 'Map: use # for land and . for water.'
      if (width > chart[0].length) return `The window can’t be wider than the map, and that has ${many(chart[0].length, 'column')}.`
    },
  },
  examples: [
    { in: { chart: ['..##.##.', '###.###.', '#.#..##.', '######.#'], width: 5 }, out: [2, 1, 1, 3], why: 'In the first picture the cell in column 5 of the second row stands alone, because its neighbour in column 6 isn’t shown yet. In the last one the upper cell of column 4 has lost the land to its left, and another island has come in at the bottom right.' },
    { in: { chart: ['#.#', '###'], width: 1 }, out: [1, 1, 1], why: 'Each picture shows a single column. In all three the land is in one piece.' },
    { in: { chart: ['#..#.', '.#..#'], width: 2 }, out: [2, 1, 1, 2], why: 'Cells that touch only at a corner don’t belong together.' },
  ],
  limits: [
    { is: 'A map with 1 to 8 rows and up to 50,000 columns', so: 'It is long but low. Whatever is done with one column may cost some steps for each row.', met: ({ chart }) => chart.length === 8 && chart[0].length === 50000 },
    { is: 'A window of 1 column up to the whole map', so: 'With 25,000 columns there are 25,001 pictures of 200,000 cells. Looking at all of them means 5 billion cells.' },
  ],
  hints: [
    'Counting a picture anew is too slow, and counting the islands of the whole map once does not help: some fall apart when their bridge isn’t shown. What is the least you have to know about a piece of the map, to join it with the piece beside it?',
    'Think of an island as cells and joints between neighbours. If no joint closes a ring, an island has one joint less than cells. How do you get the number of islands from that?',
    'When a new joint closes a ring, one of its joints is not needed. The map moves to the left, so which one should go? And how many of the old joints can lie on a ring with the newest column at all?',
  ],
  asks: {
    views: { map: { type: 'grid', look: 'map', label: 'the map, grey where the window is not' } },
    *steps({ chart, width }) {
      const draw = (say, from, tone = {}) => ({ say, map: roll(chart, from, from + width - 1, tone) })
      yield { say: 'The map has 4 rows and 8 columns. The solid cells are land.', map: roll(chart, 0, 7) }
      yield draw('The window shows 5 columns. Most of the land hangs together, around a small lake.', 0, { good: islandsOf(landOf(chart, 0, 4))[0] })
      yield draw('The cell in column 5 is land too. It is joined only to column 6, which isn’t shown yet. So this picture has 2 islands.', 0, { bad: [[1, 4]] })
      yield draw('One column further everything hangs together. 1 island.', 1, { good: landOf(chart, 1, 5) })
      yield draw('In the last picture the upper cell of column 4 has lost the land to its left. It is an island of its own now.', 3, { bad: [[0, 3]] })
      yield draw('With the land in the middle and the cell at the bottom right that makes 3. The answer is 2, 1, 1, 3.', 3, { good: islandsOf(landOf(chart, 3, 7)).find((x) => x.length > 2), pair: [[0, 3]], kept: [[3, 7]] })
    },
  },
  hidden: [
    { name: 'No land at all', in: { chart: ['....', '....'], width: 2 }, breaks: 'Starting to count at 1. There is only water, so every picture shows 0.' },
    { name: 'One column at a time', in: { chart: ['##.#', '.###', '##..', '#.##'], width: 1 }, breaks: 'Joining cells with a column that isn’t in the picture. Here each column stands alone.', catches: ['Counts the islands of the whole map', 'Lets joints count for ever'] },
    { name: 'The whole map', in: { chart: ['####.', '#..#.', '####.', '....#'], width: 5 }, breaks: 'Taking one picture too many or too few. The window is as wide as the map, so there is a single one.', catches: ['Subtracts every pair of neighbours', 'Forgets the lakes', 'Joins land at corners'] },
    { name: 'The bridge leaves', in: { chart: ['####.', '#....', '#####', '#....', '####.'], width: 3 }, breaks: 'Counting the islands of the whole map. Three arms hang on column 1, and as soon as it is gone they are islands.', catches: ['Counts the islands of the whole map', 'Lets joints count for ever'] },
    { name: 'The bridge comes late', in: { chart: ['.####', '....#', '#####'], width: 4 }, breaks: 'Calling two arms one island before the column that joins them is shown.', catches: ['Counts the islands of the whole map', 'Lets joints count for ever'] },
    { name: 'A lake in the land', in: { chart: ['#####.', '#...##', '#####.'], width: 5 }, breaks: 'Subtracting one for each pair of neighbours. Around a lake there is one joint more than it takes.', catches: ['Subtracts every pair of neighbours', 'Forgets the lakes', 'Leaves out the newest joint of a ring', 'Lets joints count for ever'] },
    { name: 'Ring after ring', in: { chart: ['#######', '.#.#.#.', '#######'], width: 4 }, breaks: 'Leaving out the joint that closes a ring. It is the newest one, and it is still needed when the older ones have left.', catches: ['Subtracts every pair of neighbours', 'Forgets the lakes', 'Leaves out the newest joint of a ring', 'Lets joints count for ever'] },
    { name: 'Nothing but land', in: { chart: ['######', '######', '######'], width: 2 }, breaks: 'Mistakes with many small rings. Each square of four cells closes one.', catches: ['Subtracts every pair of neighbours', 'Lets joints count for ever'] },
    { name: 'Corners do not count', in: { chart: ['#.#.#.', '.#.#.#', '#.#.#.'], width: 3 }, breaks: 'Joining land that touches only at a corner. Every cell is an island of its own.', catches: ['Joins land at corners'] },
    { name: 'A single row', in: { chart: ['##.###.#.##'], width: 4 }, breaks: 'Code that needs a neighbour above or below.', catches: ['Lets joints count for ever'] },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => ({ chart: drawn(r, 8, n, () => r.int(1, 100) <= 62), width: n >> 1 }), breaks: 'Counting each picture anew. 25,001 pictures of 200,000 cells are 5 billion cells.', catches: ['Counts the islands of the whole map', 'Subtracts every pair of neighbours', 'Forgets the lakes', 'Leaves out the newest joint of a ring', 'Lets joints count for ever', 'Joins land at corners', 'flood-each-picture'] },
    { name: 'Largest size, all land', size: 50000, make: (r, n) => ({ chart: drawn(r, 8, n, () => true), width: n >> 1 }), want: ({ chart, width }) => Array(chart[0].length - width + 1).fill(1), breaks: 'Searching for the oldest joint of a ring by walking along it. In a map full of land each new column closes 7 rings.', catches: ['Subtracts every pair of neighbours', 'Lets joints count for ever', 'Joins land at corners', 'flood-each-picture'] },
    { name: 'Largest size, four long arms', size: 50000, make: (r, n) => ({ chart: drawn(r, 8, n, (y, x) => y % 2 === 0 || x === n >> 1), width: n >> 1 }), want: ({ chart, width }) => range(0, chart[0].length - width + 1).map((first) => (first <= width && width < first + width ? 1 : 4)), breaks: 'Believing that an island stays in one piece. Four arms run along the whole map, and only one column joins them.', catches: ['Counts the islands of the whole map', 'Lets joints count for ever', 'Joins land at corners', 'flood-each-picture'] },
    { name: 'Largest size, everything in one picture', size: 50000, make: (r, n) => ({ chart: drawn(r, 8, n, (y, x) => (y % 2 === 0) || x % 2 === 0), width: n }), want: () => [1], breaks: 'Spreading with a function that calls itself. A single island has 300,000 cells, and the calls would lie as deep.', catches: ['Subtracts every pair of neighbours', 'Forgets the lakes', 'Joins land at corners'] },
    { name: 'Largest size, a narrow window', size: 50000, make: (r, n) => ({ chart: drawn(r, 8, n, () => r.int(1, 100) <= 70), width: Math.min(n, 80) }), breaks: 'Keeping joints that have long left the picture. Each joint counts for at most 80 pictures here.', catches: ['Counts the islands of the whole map', 'Subtracts every pair of neighbours', 'Forgets the lakes', 'Leaves out the newest joint of a ring', 'Lets joints count for ever', 'Joins land at corners', 'flood-each-picture: python'], near: ['flood-each-picture: js, java, cpp'] },
  ],
  random(r, n) {
    if (n) return { chart: drawn(r, 4, n, () => r.int(1, 10) <= 6), width: Math.max(1, n >> 2) }
    const h = r.int(1, 4), length = r.int(1, 8), part = r.pick([4, 6, 8])
    return { chart: drawn(r, h, length, () => r.int(1, 10) <= part), width: r.int(1, length) }
  },
  worst: (n) => ({ chart: range(0, 4).map((y) => range(0, n).map((x) => (y % 3 === 0 || x % 3 === 0 ? '#' : '.')).join('')), width: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'flood-each-picture',
      name: 'Count the islands of each picture anew',
      time: 'O(n · w · h)', space: 'O(n · h)', growth: false,
      cost: 'For a map with n columns and h rows and a window of w columns. Each picture has w · h cells, and there are n − w + 1 pictures.',
      idea: [
        'For one picture the way is known. Go through its cells. Whenever you meet land that no island has yet, a new island begins: spread from this cell to all land that hangs together with it, and mark it.',
        'For the next picture everything starts again. The marks don’t have to be wiped off: each cell notes the picture in which it was seen last.',
      ],
      right: 'Spreading reaches exactly the land that is joined to the first cell inside the picture. So each island is counted at the first of its cells, and no other cell of it begins a new one.',
      use: 'For small maps, or if only a few pictures are wanted. It also serves to check the quicker ways.',
      views: { map: { type: 'grid', look: 'map', label: 'the picture and its islands' }, shown: { type: 'row', label: 'islands per picture', index: false } },
      *steps({ chart, width }) {
        const length = chart[0].length, shown = []
        const line = () => ({ cells: range(0, length - width + 1).map((i) => shown[i] ?? null), ...(shown.length ? { tone: { good: [shown.length - 1] } } : {}) })
        for (let first = 0; first + width <= length; first++) {
          const last = first + width - 1, islands = islandsOf(landOf(chart, first, last)), before = [], now = `Picture ${first + 1}, ${columns(first, last)}`
          if (islands.length <= 6) for (const [i, island] of islands.entries()) {
            yield { at: [...(i ? [] : ['picture']), 'found', 'spread'], say: `${i ? '' : `${now}. `}${i ? 'Land without an island' : 'The first land'} is in row ${island[0][0] + 1}, column ${island[0][1] + 1}. From there ${island.length === 1 ? 'no other cell is reached' : `${many(island.length, 'cell')} hang together`}.`, vars: { islands: i + 1 }, map: roll(chart, first, last, { now: island, kept: [...before] }), shown: line() }
            before.push(...island)
          }
          shown.push(islands.length)
          yield { at: islands.length ? 'note' : ['picture', 'note'], say: `${islands.length ? '' : `${now}. There is no land. `}Picture ${first + 1} shows ${many(islands.length, 'island')}.`, vars: { islands: islands.length }, map: roll(chart, first, last, { kept: before }), shown: line() }
        }
        yield { at: 'end', say: `All ${many(shown.length, 'picture')} are counted.`, vars: {}, map: roll(chart, 0, length - 1), shown: { cells: shown, tone: { good: range(0, shown.length) } } }
        return shown
      },
      code: {
        python: `
def islands_shown(chart, width):
    height, length = len(chart), len(chart[0])
    shown = []
    for first in range(length - width + 1):
        last, seen, islands = first + width - 1, set(), 0   #@ picture
        for r in range(height):
            for c in range(first, last + 1):
                if chart[r][c] == "." or (r, c) in seen:
                    continue
                islands += 1                     #@ found
                seen.add((r, c))                 #@ found
                todo = [(r, c)]                  #@ found
                while todo:
                    y, x = todo.pop()            #@ spread
                    for p in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                        if 0 <= p[0] < height and first <= p[1] <= last:
                            if chart[p[0]][p[1]] == "#" and p not in seen:
                                seen.add(p)      #@ spread
                                todo.append(p)   #@ spread
        shown.append(islands)                    #@ note
    return shown                                 #@ end
`,
        js: `
function islandsShown(chart, width) {
  const height = chart.length, length = chart[0].length;
  const seen = new Int32Array(height * length).fill(-1), shown = [];
  const todo = [];
  for (let first = 0; first + width <= length; first++) {
    let islands = 0;                             //@ picture
    const visit = (r, c) => {
      if (r < 0 || r === height || c < first || c === first + width) return false;
      if (chart[r][c] === '.' || seen[r * length + c] === first) return false;
      seen[r * length + c] = first;              //@ spread
      todo.push(r, c);                           //@ spread
      return true;
    };
    for (let r = 0; r < height; r++) {
      for (let c = first; c < first + width; c++) {
        if (visit(r, c)) islands++;              //@ found
        while (todo.length) {
          const x = todo.pop(), y = todo.pop();  //@ spread
          visit(y - 1, x);
          visit(y + 1, x);
          visit(y, x - 1);
          visit(y, x + 1);
        }
      }
    }
    shown.push(islands);                         //@ note
  }
  return shown;                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] islandsShown(String[] chart, int width) {
    int height = chart.length, length = chart[0].length();
    int[] seen = new int[height * length], todo = new int[height * width];
    int[] down = {-1, 1, 0, 0}, right = {0, 0, -1, 1};
    int[] shown = new int[length - width + 1];
    Arrays.fill(seen, -1);
    for (int first = 0; first + width <= length; first++) {
      int islands = 0, end = first + width;      //@ picture
      for (int r = 0; r < height; r++) {
        for (int c = first; c < end; c++) {
          if (chart[r].charAt(c) == '.' || seen[r * length + c] == first) continue;
          islands++;                             //@ found
          seen[r * length + c] = first;          //@ found
          int open = 0;
          todo[open++] = r * length + c;         //@ found
          while (open > 0) {
            int cell = todo[--open];             //@ spread
            for (int d = 0; d < 4; d++) {
              int y = cell / length + down[d], x = cell % length + right[d];
              if (y < 0 || y == height || x < first || x == end) continue;
              if (chart[y].charAt(x) == '.' || seen[y * length + x] == first) continue;
              seen[y * length + x] = first;      //@ spread
              todo[open++] = y * length + x;     //@ spread
            }
          }
        }
      }
      shown[first] = islands;                    //@ note
    }
    return shown;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> islandsShown(const vector<string>& chart, int width) {
  const int height = chart.size(), length = chart[0].size();
  vector<int> seen(height * length, -1), todo, shown;
  const int down[] = {-1, 1, 0, 0}, right[] = {0, 0, -1, 1};
  for (int first = 0; first + width <= length; first++) {
    int islands = 0, end = first + width;        //@ picture
    for (int r = 0; r < height; r++) {
      for (int c = first; c < end; c++) {
        if (chart[r][c] == '.' || seen[r * length + c] == first) continue;
        islands++;                               //@ found
        seen[r * length + c] = first;            //@ found
        todo.push_back(r * length + c);          //@ found
        while (!todo.empty()) {
          const int cell = todo.back();          //@ spread
          todo.pop_back();                       //@ spread
          for (int d = 0; d < 4; d++) {
            const int y = cell / length + down[d], x = cell % length + right[d];
            if (y < 0 || y == height || x < first || x == end) continue;
            if (chart[y][x] == '.' || seen[y * length + x] == first) continue;
            seen[y * length + x] = first;        //@ spread
            todo.push_back(y * length + x);      //@ spread
          }
        }
      }
    }
    shown.push_back(islands);                    //@ note
  }
  return shown;                                  //@ end
}
`,
      },
    },
    {
      id: 'two-parts-at-a-cut',
      name: 'Cut the map, and melt two parts at the cut',
      time: 'O(n · h²)', space: 'O(w · h)', growth: false,
      cost: 'For a map with n columns and h rows. Each column joins a left part once and a right part once, and each picture melts two parts. Every time up to 2 · h names may have to be replaced in some lists of h cells.',
      idea: [
        'Cut the map behind every `width` columns. Then each picture contains at most one cut that matters: it consists of a **left part** that ends at the cut and a **right part** that begins there.',
        'Left parts grow from the cut to the left, one column at a time, and right parts to the right. All of them are made once and serve many pictures.',
        'Of a part you only need its number of islands and, for its two outer columns, which cells belong to the same island. What lies between can never touch new land. Each island has a name for that.',
        'Two parts are joined row by row. If there is land on both sides and the names differ, two islands melt into one: subtract 1 and give both the same name.',
      ],
      right: 'Islands can only melt where the parts touch. Each time the names on both sides differ, exactly two islands become one, and from then on they share a name. So no melting is missed and none is counted twice. The same holds when a part grows by a column.',
      use: 'When something can be joined but not taken away again. Cutting at every w-th place works for each such window of fixed width.',
      views: { map: { type: 'grid', look: 'map', label: 'left part and right part' }, names: { type: 'grid', look: 'table', label: 'names of the islands in the outer columns' }, shown: { type: 'row', label: 'islands per picture', index: false } },
      *steps({ chart, width }) {
        const h = chart.length, length = chart[0].length, shown = []
        let names = null
        const line = (i) => ({ cells: range(0, length - width + 1).map((x) => shown[x] ?? null), ...(i === undefined ? {} : { tone: { good: [i] } }) })
        const part = (from, to, skip = 0) => { const islands = islandsOf(landOf(chart, from, to)), of = new Map(islands.flatMap((cells, i) => cells.map((x) => [key(x), LETTERS[(i + skip) % 26]]))); return { from, to, cells: islands.flat(), count: islands.length, column: (c) => range(0, h).map((r) => of.get(`${r},${c}`) ?? '') } }
        const named = (...parts) => { const cols = parts.flatMap((p) => [...new Set([p.from, p.to])].map((c) => [c, p.column(c)])); return { rows: range(0, h).map((r) => cols.map(([, names]) => names[r])), top: cols.map(([c]) => c + 1), left: range(1, h + 1) } }
        for (let cut = width; cut <= length; cut += width) {
          for (let c = cut - 1; c >= cut - width; c--) {
            const left = part(c, cut - 1), whole = c === cut - width
            if (whole) shown[c] = left.count
            yield { at: ['left', ...(whole ? ['whole'] : [])], say: `${c === cut - 1 ? `Cut behind column ${cut}. The first left part is` : `Column ${c + 1} joins the left part, now`} ${columns(c, cut - 1)}: ${many(left.count, 'island')}.${whole ? ` That is picture ${c + 1} already.` : ''}`, vars: {}, map: roll(chart, c, cut - 1, { pair: left.cells }), names: (names = named(left)), shown: line(whole ? c : undefined) }
          }
          for (let c = cut; c < cut + width - 1 && c < length; c++) {
            const first = c - width + 1, left = part(first, cut - 1), right = part(cut, c, left.count), total = islandsOf(landOf(chart, first, c)).length, both = left.count + right.count - total
            shown[first] = total
            yield { at: ['right', 'meet', 'note'], say: `Picture ${first + 1}: ${many(left.count, 'island')} left of the cut, ${right.count} to its right. ${both ? `${both === 1 ? 'Once' : both === 2 ? 'Twice' : `${both} times`} two melt at the cut` : 'None melt at the cut'}: ${left.count} + ${right.count} − ${both} = ${total}.`, vars: {}, map: roll(chart, first, c, { pair: left.cells, kept: right.cells }), names: (names = named(left, right)), shown: line(first) }
          }
        }
        yield { at: 'end', say: 'Each picture was either a whole left part or two parts that met at a cut.', vars: {}, map: roll(chart, 0, length - 1), names, shown: { cells: shown, tone: { good: range(0, shown.length) } } }
        return shown
      },
      code: {
        python: `
def islands_shown(chart, width):
    height, length = len(chart), len(chart[0])

    def melt(one, other, *more):
        melted = 0
        for r in range(height):
            a, b = one[r], other[r]
            if a >= 0 and b >= 0 and a != b:
                melted += 1
                for side in (one, other, *more):
                    side[:] = [a if x == b else x for x in side]
        return melted

    def grow(piece, c):
        names, runs = [], 0
        for r in range(height):
            if chart[r][c] == ".":
                names.append(-1)
            elif r and names[-1] >= 0:
                names.append(names[-1])
            else:
                names.append(c * height + r)
                runs += 1
        if piece is None:
            return runs, names, names[:]
        count, edge, wall = piece[0], piece[1], piece[2][:]
        count += runs - melt(names, edge, wall)
        return count, names, wall

    shown = [0] * (length - width + 1)
    for cut in range(width, length + 1, width):
        lefts, piece = [None] * width, None
        for c in range(cut - 1, cut - width - 1, -1):
            piece = lefts[c - cut + width] = grow(piece, c)   #@ left
        shown[cut - width] = piece[0]            #@ whole
        piece = None
        for c in range(cut, min(cut + width - 1, length)):
            piece = grow(piece, c)               #@ right
            left = lefts[c - cut + 1]            #@ meet
            both = melt(left[2][:], piece[2][:])   #@ meet
            shown[c - width + 1] = left[0] + piece[0] - both   #@ note
    return shown                                 #@ end
`,
        js: `
function islandsShown(chart, width) {
  const height = chart.length, length = chart[0].length;
  const melt = (one, other, ...more) => {
    let melted = 0;
    for (let r = 0; r < height; r++) {
      const a = one[r], b = other[r];
      if (a < 0 || b < 0 || a === b) continue;
      melted++;
      for (const side of [one, other, ...more]) {
        for (let i = 0; i < height; i++) if (side[i] === b) side[i] = a;
      }
    }
    return melted;
  };
  const grow = (piece, c) => {
    const names = [];
    let count = 0;
    for (let r = 0; r < height; r++) {
      if (chart[r][c] === '.') names.push(-1);
      else if (r && names[r - 1] >= 0) names.push(names[r - 1]);
      else {
        names.push(c * height + r);
        count++;
      }
    }
    if (!piece) return { count, edge: names, wall: [...names] };
    const wall = [...piece.wall];
    count += piece.count - melt(names, piece.edge, wall);
    return { count, edge: names, wall };
  };
  const shown = new Array(length - width + 1);
  for (let cut = width; cut <= length; cut += width) {
    const lefts = [];
    let piece = null;
    for (let c = cut - 1; c >= cut - width; c--) {
      piece = grow(piece, c);                    //@ left
      lefts[c - cut + width] = piece;            //@ left
    }
    shown[cut - width] = piece.count;            //@ whole
    piece = null;
    for (let c = cut; c < cut + width - 1 && c < length; c++) {
      piece = grow(piece, c);                    //@ right
      const left = lefts[c - cut + 1];           //@ meet
      const both = melt([...left.wall], [...piece.wall]);   //@ meet
      shown[c - width + 1] = left.count + piece.count - both;   //@ note
    }
  }
  return shown;                                  //@ end
}
`,
        java: `
class Solution {
  static class Piece {
    int count;
    int[] edge, wall;
  }

  static int melt(int[]... sides) {
    int melted = 0;
    for (int r = 0; r < sides[0].length; r++) {
      int a = sides[0][r], b = sides[1][r];
      if (a < 0 || b < 0 || a == b) continue;
      melted++;
      for (int[] side : sides) {
        for (int i = 0; i < side.length; i++) if (side[i] == b) side[i] = a;
      }
    }
    return melted;
  }

  static Piece grow(String[] chart, Piece piece, int c) {
    int height = chart.length;
    Piece next = new Piece();
    next.edge = new int[height];
    for (int r = 0; r < height; r++) {
      if (chart[r].charAt(c) == '.') next.edge[r] = -1;
      else if (r > 0 && next.edge[r - 1] >= 0) next.edge[r] = next.edge[r - 1];
      else {
        next.edge[r] = c * height + r;
        next.count++;
      }
    }
    next.wall = piece == null ? next.edge.clone() : piece.wall.clone();
    if (piece == null) return next;
    next.count += piece.count - melt(next.edge, piece.edge.clone(), next.wall);
    return next;
  }

  static int[] islandsShown(String[] chart, int width) {
    int length = chart[0].length();
    int[] shown = new int[length - width + 1];
    for (int cut = width; cut <= length; cut += width) {
      Piece[] lefts = new Piece[width];
      Piece piece = null;
      for (int c = cut - 1; c >= cut - width; c--) {
        piece = grow(chart, piece, c);           //@ left
        lefts[c - cut + width] = piece;          //@ left
      }
      shown[cut - width] = piece.count;          //@ whole
      piece = null;
      for (int c = cut; c < cut + width - 1 && c < length; c++) {
        piece = grow(chart, piece, c);           //@ right
        Piece left = lefts[c - cut + 1];         //@ meet
        int both = melt(left.wall.clone(), piece.wall.clone());   //@ meet
        shown[c - width + 1] = left.count + piece.count - both;   //@ note
      }
    }
    return shown;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Piece { int count = 0; vector<int> edge, wall; };

int melt(vector<int>& one, vector<int>& other, vector<int>& wall) {
  int melted = 0;
  for (size_t r = 0; r < one.size(); r++) {
    const int a = one[r], b = other[r];
    if (a < 0 || b < 0 || a == b) continue;
    melted++;
    for (auto* side : {&one, &other, &wall}) {
      for (int& name : *side) if (name == b) name = a;
    }
  }
  return melted;
}

Piece grow(const vector<string>& chart, Piece piece, int c) {
  const int height = chart.size();
  Piece next;
  for (int r = 0; r < height; r++) {
    if (chart[r][c] == '.') next.edge.push_back(-1);
    else if (r && next.edge[r - 1] >= 0) next.edge.push_back(next.edge[r - 1]);
    else {
      next.edge.push_back(c * height + r);
      next.count++;
    }
  }
  if (piece.wall.empty()) {
    next.wall = next.edge;
  } else {
    next.count += piece.count - melt(next.edge, piece.edge, piece.wall);
    next.wall = piece.wall;
  }
  return next;
}

vector<int> islandsShown(const vector<string>& chart, int width) {
  const int length = chart[0].size();
  vector<int> shown(length - width + 1);
  for (int cut = width; cut <= length; cut += width) {
    vector<Piece> lefts(width);
    Piece piece;
    for (int c = cut - 1; c >= cut - width; c--) {
      piece = grow(chart, piece, c);             //@ left
      lefts[c - cut + width] = piece;            //@ left
    }
    shown[cut - width] = piece.count;            //@ whole
    piece = Piece();
    for (int c = cut; c < cut + width - 1 && c < length; c++) {
      piece = grow(chart, piece, c);             //@ right
      Piece left = lefts[c - cut + 1], copy = piece;   //@ meet
      const int both = melt(left.wall, copy.wall, left.edge);   //@ meet
      shown[c - width + 1] = left.count + piece.count - both;   //@ note
    }
  }
  return shown;                                  //@ end
}
`,
      },
    },
    {
      id: 'count-the-joints',
      name: 'Count cells and joints, a ring loses its oldest',
      time: 'O(n · h · log h)', space: 'O(n + h)', growth: false,
      cost: 'For a map with n columns and h rows. A new column brings at most 2 · h joints, and at most h links are kept from before. Each one asks for two groups. With 8 rows that is some dozens of steps for a column.',
      idea: [
        'Put a **joint** between two neighbouring cells of land, but none that closes a ring. Then each island has one joint less than cells. So a picture has as many islands as land cells minus joints.',
        'The columns come in one by one. If a new joint closes a ring, a joint of this ring has to go. Take the one that lies furthest to the left. It would leave the window first anyway, and until then the others hold the ring together.',
        'Every joint now counts for a known time: from the picture in which it is made until its left cell leaves the window, or until it is thrown out. Note +1 and −1 at these two places in a list and add up along the way.',
        'New joints only touch the last column. So for each two cells there you need nothing but the oldest joint on the way between them. These **links** are at most h − 1, one less than rows, and they are made anew with each column.',
      ],
      right: [
        'Look at a picture that ends with the last column. Two of its cells may be joined inside the picture by some way. If a joint of it was thrown out, it was the oldest of a ring, so the rest of this ring is newer and leads around it. Thus the kept joints inside the picture still join the two cells. They have no ring, so cells minus joints is the number of islands.',
        'The links know enough, too. Take all joints from the newest to the oldest. If one joins two groups that both reach the last column, it is the oldest one on the way between them and becomes a link. If one group does not reach it, no later ring can need this joint again.',
      ],
      use: 'When a graph only grows at one end and loses at the other. The same count works on any map whose columns are short.',
      views: { map: { type: 'grid', look: 'map', label: 'land and the joints that are kept' }, links: { type: 'grid', look: 'table', label: 'links: two rows and the column of their joint' }, shown: { type: 'row', label: 'islands per picture', index: false } },
      *steps({ chart, width }) {
        const h = chart.length, length = chart[0].length, shown = [], land = (r, c) => c >= 0 && chart[r][c] === '#'
        const line = () => ({ cells: range(0, length - width + 1).map((i) => shown[i] ?? null), ...(shown.length ? { tone: { good: [shown.length - 1] } } : {}) })
        let kept = []
        const table = (links) => ({ rows: links.length ? [0, 1, 2].map((k) => links.map((x) => x[k])) : [[''], [''], ['']], left: ['row', 'row', 'col'] })
        yield { at: 'begin', say: `The window shows ${many(width, 'column')}. Count cells of land and the joints between them, without rings.`, vars: { land: 0, joints: 0 }, map: roll(chart, 0, length - 1), links: table([]), shown: line() }
        for (let c = 0; c < length; c++) {
          const first = Math.max(0, c - width + 1), fresh = []
          for (let r = 1; r < h; r++) if (land(r - 1, c) && land(r, c)) fresh.push({ a: [r - 1, c], b: [r, c], left: c })
          for (let r = 0; r < h; r++) if (land(r, c - 1) && land(r, c)) fresh.push({ a: [r, c - 1], b: [r, c], left: c - 1 })
          const group = new Map(), root = (x) => { while (group.has(x)) x = group.get(x); return x }, next = [], out = [], links = []
          for (const joint of [...fresh, ...kept]) {
            const a = root(key(joint.a)), b = root(key(joint.b)), ends = [a, b].map((x) => x.split(',').map(Number))
            if (a === b) { out.push(joint); continue }
            next.push(joint)
            if (ends.every((x) => x[1] === c)) links.push([Math.min(ends[0][0], ends[1][0]) + 1, Math.max(ends[0][0], ends[1][0]) + 1, joint.left + 1])
            if (ends[0][1] <= ends[1][1]) group.set(a, b); else group.set(b, a)
          }
          kept = next
          const cells = landOf(chart, first, c), inside = kept.filter((x) => x.left >= first), lost = out.filter((x) => x.left >= first), full = c >= width - 1, count = cells.length - inside.length
          if (full) shown.push(count)
          const came = landOf(chart, c, c).length, rings = lost.length ? ` ${lost.length === 1 ? 'A ring closes, and its oldest joint goes' : `${lost.length} rings close, and the oldest joint of each goes`}.` : ''
          yield {
            at: [...(fresh.length ? ['fresh', 'join'] : []), ...(lost.length ? ['ring'] : []), 'pass', 'land', ...(full ? ['note'] : [])],
            say: `Column ${c + 1} brings ${many(came, 'cell')} of land and ${many(fresh.length, 'joint')}.${rings}${full ? ` Picture ${c - width + 2}: ${cells.length} − ${inside.length} = ${count}.` : ''}`,
            vars: { land: cells.length, joints: inside.length },
            map: roll(chart, first, c, { now: landOf(chart, c, c), bad: lost.flatMap((x) => [x.a, x.b]).filter((x) => x[1] < c) }, inside.map((x) => [x.a, x.b])), links: table(links), shown: line(),
          }
        }
        yield { at: 'end', say: 'All columns have been in the window. Each picture needed one subtraction.', vars: {}, map: roll(chart, 0, length - 1), links: table([]), shown: { cells: shown, tone: { good: range(0, shown.length) } } }
        return shown
      },
      code: {
        python: `
def islands_shown(chart, width):
    height, length = len(chart), len(chart[0])
    columns = [[letter == "#" for letter in column] for column in zip(*chart)]
    water, change = [False] * height, [0] * (length + width + 1)
    links, shown, land, joints = [], [], 0, 0    #@ begin
    for c, here in enumerate(columns):
        before = columns[c - 1] if c else water
        fresh = []
        for r in range(1, height):
            if here[r - 1] and here[r]:
                fresh.append((height + r - 1, height + r, c))   #@ fresh
        for r in range(height):
            if before[r] and here[r]:
                fresh.append((r, height + r, c - 1))   #@ fresh
        group, kept = list(range(2 * height)), []
        for i, (a, b, left) in enumerate(fresh + links):
            while group[a] != a:
                a = group[a]
            while group[b] != b:
                b = group[b]
            if a == b:
                if i >= len(fresh) and left + width > c:
                    change[c] -= 1               #@ ring
                    change[left + width] += 1    #@ ring
                continue
            if i < len(fresh):
                change[c] += 1                   #@ join
                change[left + width] -= 1        #@ join
            if a >= height and b >= height:
                kept.append((a - height, b - height, left))   #@ pass
            group[min(a, b)] = max(a, b)
        links = kept                             #@ pass
        joints += change[c]
        land += sum(here)
        if c >= width:
            land -= sum(columns[c - width])      #@ land
        if c >= width - 1:
            shown.append(land - joints)          #@ note
    return shown                                 #@ end
`,
        js: `
function islandsShown(chart, width) {
  const height = chart.length, length = chart[0].length;
  const isLand = (r, c) => c >= 0 && chart[r][c] === '#';
  const change = new Int32Array(length + width + 1), group = new Int32Array(2 * height);
  const root = (x) => {
    while (group[x] !== x) x = group[x];
    return x;
  };
  const shown = [];
  let links = [], land = 0, joints = 0;          //@ begin
  for (let c = 0; c < length; c++) {
    const fresh = [], kept = [];
    for (let r = 1; r < height; r++) {
      if (isLand(r - 1, c) && isLand(r, c)) fresh.push([height + r - 1, height + r, c]);   //@ fresh
    }
    for (let r = 0; r < height; r++) {
      if (isLand(r, c - 1) && isLand(r, c)) fresh.push([r, height + r, c - 1]);   //@ fresh
      if (isLand(r, c)) land++;
      if (isLand(r, c - width)) land--;          //@ land
    }
    for (let x = 0; x < 2 * height; x++) group[x] = x;
    for (const list of [fresh, links]) {
      for (const [from, to, left] of list) {
        const a = root(from), b = root(to);
        if (a === b) {
          if (list === links && left + width > c) {
            change[c]--;                         //@ ring
            change[left + width]++;              //@ ring
          }
          continue;
        }
        if (list === fresh) {
          change[c]++;                           //@ join
          change[left + width]--;                //@ join
        }
        if (a >= height && b >= height) kept.push([a - height, b - height, left]);   //@ pass
        group[Math.min(a, b)] = Math.max(a, b);
      }
    }
    links = kept;                                //@ pass
    joints += change[c];
    if (c >= width - 1) shown.push(land - joints);   //@ note
  }
  return shown;                                  //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] group;

  static int root(int x) {
    while (group[x] != x) x = group[x];
    return x;
  }

  static int isLand(String[] chart, int r, int c) {
    return c >= 0 && chart[r].charAt(c) == '#' ? 1 : 0;
  }

  static int[] islandsShown(String[] chart, int width) {
    int height = chart.length, length = chart[0].length(), land = 0, joints = 0;
    int[] change = new int[length + width + 1], shown = new int[length - width + 1];
    List<int[]> links = new ArrayList<>();       //@ begin
    group = new int[2 * height];
    for (int c = 0; c < length; c++) {
      List<int[]> fresh = new ArrayList<>(), kept = new ArrayList<>();
      for (int r = 1; r < height; r++) {
        if (isLand(chart, r - 1, c) + isLand(chart, r, c) < 2) continue;
        fresh.add(new int[] {height + r - 1, height + r, c});   //@ fresh
      }
      for (int r = 0; r < height; r++) {
        land += isLand(chart, r, c) - isLand(chart, r, c - width);   //@ land
        if (isLand(chart, r, c - 1) + isLand(chart, r, c) < 2) continue;
        fresh.add(new int[] {r, height + r, c - 1});   //@ fresh
      }
      for (int x = 0; x < 2 * height; x++) group[x] = x;
      for (int i = 0; i < fresh.size() + links.size(); i++) {
        boolean isNew = i < fresh.size();
        int[] joint = isNew ? fresh.get(i) : links.get(i - fresh.size());
        int a = root(joint[0]), b = root(joint[1]), left = joint[2];
        if (a == b) {
          if (!isNew && left + width > c) {
            change[c]--;                         //@ ring
            change[left + width]++;              //@ ring
          }
          continue;
        }
        if (isNew) {
          change[c]++;                           //@ join
          change[left + width]--;                //@ join
        }
        if (a >= height && b >= height) {
          kept.add(new int[] {a - height, b - height, left});   //@ pass
        }
        group[Math.min(a, b)] = Math.max(a, b);
      }
      links = kept;                              //@ pass
      joints += change[c];
      if (c >= width - 1) shown[c - width + 1] = land - joints;   //@ note
    }
    return shown;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

struct Joint { int from, to, left; };

vector<int> islandsShown(const vector<string>& chart, int width) {
  const int height = chart.size(), length = chart[0].size();
  auto isLand = [&](int r, int c) { return c >= 0 && chart[r][c] == '#'; };
  vector<int> change(length + width + 1, 0), group(2 * height), shown;
  auto root = [&](int x) {
    while (group[x] != x) x = group[x];
    return x;
  };
  vector<Joint> links, fresh, kept;              //@ begin
  int land = 0, joints = 0;                      //@ begin
  for (int c = 0; c < length; c++) {
    fresh.clear();
    kept.clear();
    for (int r = 1; r < height; r++) {
      if (!isLand(r - 1, c) || !isLand(r, c)) continue;
      fresh.push_back({height + r - 1, height + r, c});   //@ fresh
    }
    for (int r = 0; r < height; r++) {
      if (isLand(r, c - 1) && isLand(r, c)) fresh.push_back({r, height + r, c - 1});   //@ fresh
      land += isLand(r, c) - isLand(r, c - width);   //@ land
    }
    iota(group.begin(), group.end(), 0);
    for (auto* list : {&fresh, &links}) {
      for (const Joint& joint : *list) {
        const int a = root(joint.from), b = root(joint.to), end = joint.left + width;
        if (a == b) {
          if (list == &links && end > c) {
            change[c]--;                         //@ ring
            change[end]++;                       //@ ring
          }
          continue;
        }
        if (list == &fresh) {
          change[c]++;                           //@ join
          change[end]--;                         //@ join
        }
        if (a >= height && b >= height) {
          kept.push_back({a - height, b - height, joint.left});   //@ pass
        }
        group[min(a, b)] = max(a, b);
      }
    }
    swap(links, kept);                           //@ pass
    joints += change[c];
    if (c >= width - 1) shown.push_back(land - joints);   //@ note
  }
  return shown;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts the islands of the whole map', js: `
function islandsShown(chart, width) {
  const h = chart.length, n = chart[0].length, name = chart.map((row) => [...row].map(() => 0)), shown = [];
  let names = 0;
  for (let c = 0; c < n; c++) for (let r = 0; r < h; r++) {
    if (chart[r][c] === '.' || name[r][c]) continue;
    const todo = [[r, c]];
    name[r][c] = ++names;
    while (todo.length) {
      const [y, x] = todo.pop();
      for (const [p, q] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) {
        if (chart[p]?.[q] === '#' && !name[p][q]) { name[p][q] = names; todo.push([p, q]); }
      }
    }
  }
  const cells = new Int32Array(names + 1);
  let islands = 0;
  for (let c = 0; c < n; c++) {
    for (let r = 0; r < h; r++) {
      if (name[r][c] && ++cells[name[r][c]] === 1) islands++;
      if (c >= width && name[r][c - width] && --cells[name[r][c - width]] === 0) islands--;
    }
    if (c >= width - 1) shown.push(islands);
  }
  return shown;
}
` },
    { name: 'Subtracts every pair of neighbours', js: but(["if (a === b) { if (list === links && left + width > c) { change[c]--; change[left + width]++; } continue; }", 'if (list === links) continue;']) },
    { name: 'Forgets the lakes', js: `
function islandsShown(chart, width) {
  const h = chart.length, n = chart[0].length, land = (r, c) => (c >= 0 && r < h && chart[r][c] === '#' ? 1 : 0), shown = [];
  const own = (c) => { let sum = 0; for (let r = 0; r < h; r++) sum += land(r, c) - land(r, c) * land(r + 1, c); return sum; };
  const seam = (c) => { let sum = 0; for (let r = 0; r < h; r++) { const both = land(r, c - 1) * land(r, c); sum += both - both * land(r + 1, c - 1) * land(r + 1, c); } return sum; };
  let count = 0;
  for (let c = 0; c < n; c++) {
    count += own(c) - (width > 1 ? seam(c) : 0);
    if (c >= width) count -= own(c - width) - (width > 1 ? seam(c - width + 1) : 0);
    if (c >= width - 1) shown.push(count);
  }
  return shown;
}
` },
    { name: 'Leaves out the newest joint of a ring', js: but(['for (const list of [fresh, links])', 'for (const list of [links, fresh])']) },
    { name: 'Lets joints count for ever', js: but(['change[c]++; change[left + width]--;', 'change[c]++;'], ['change[c]--; change[left + width]++;', 'change[c]--;']) },
    { name: 'Joins land at corners', js: `
function islandsShown(chart, width) {
  const h = chart.length, n = chart[0].length, seen = new Int32Array(h * n).fill(-1), shown = [];
  if (n * width > 1e7) return [];
  for (let first = 0; first + width <= n; first++) {
    let islands = 0;
    for (let c = first; c < first + width; c++) for (let r = 0; r < h; r++) {
      if (chart[r][c] === '.' || seen[r * n + c] === first) continue;
      islands++;
      seen[r * n + c] = first;
      const todo = [[r, c]];
      while (todo.length) {
        const [y, x] = todo.pop();
        for (let p = y - 1; p <= y + 1; p++) for (let q = x - 1; q <= x + 1; q++) {
          if (p < 0 || p >= h || q < first || q >= first + width || chart[p][q] === '.' || seen[p * n + q] === first) continue;
          seen[p * n + q] = first;
          todo.push([p, q]);
        }
      }
    }
    shown.push(islands);
  }
  return shown;
}
` },
  ],
  mistakes: [
    { title: 'Numbering the islands of the whole map', text: 'It is tempting to give each island a number once and then to count the numbers in the window. But an island can hang together only outside of the picture. Then it shows up as two or more with the same number.', wrong: 'Counts the islands of the whole map', shows: { chart: ['###', '#..', '###'], width: 2 } },
    { title: 'Throwing out the wrong joint', text: 'When a ring closes, the new joint seems to be the one too many. But the older ones leave the window earlier. Once they are gone, the land on both sides of the missing joint looks separate, although it is not.', wrong: 'Leaves out the newest joint of a ring', shows: { chart: ['####', '#.##', '####'], width: 3 } },
    { title: 'Counting holes instead of rings', text: 'Cells minus pairs of neighbours plus full squares of four is a well-known count. It gives the islands minus the lakes. As soon as land runs around water, the result is too low.', wrong: 'Forgets the lakes', shows: { chart: ['###', '#.#', '###'], width: 3 } },
    { title: 'Keeping joints that have left', text: 'A joint between columns 3 and 4 is gone as soon as column 3 is out of the window. If it goes on counting, too much is subtracted from each later picture.', wrong: 'Lets joints count for ever', shows: { chart: ['####'], width: 2 } },
  ],
  questions: [
    { q: 'Why does the window make this harder than counting islands once?', a: 'Land that comes in can only join islands, and a union-find is made for that. Land that goes out can split them, and a union-find can’t undo what it joined. Both quick ways avoid the splitting: one cuts the map, the other sorts out joints by age.' },
    { q: 'Could the map be higher?', a: 'The work for a column grows with the height. For a map of 200 by 50,000 cells the links would still be at most 199, so about a hundred million steps in all. If both sides are long, a tree that can be cut and joined keeps the joints of the whole picture.' },
    { q: 'Why is a joint between two columns as old as its left cell?', a: 'Because that cell leaves first, and the joint goes with it. So a joint between columns 3 and 4 is exactly as old as one between two rows of column 3. Which of the two is thrown out makes no difference for any picture.' },
    { q: 'What if the map is a ring, as around a globe?', a: 'Hang its first `width` − 1 columns on at the end, and run over the longer map. Then the pictures across the seam come out as well.' },
  ],
  related: ['count-the-islands', 'shortest-run-of-days-that-connects-all-places', 'shortest-stretch-without-a-common-factor', 'largest-value-in-every-window'],
}
