const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const cells = (n) => (n === 1 ? '1 cell' : `${n} cells`)
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const landIn = (map) => map.flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : [])))
const beside = (map, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => map[y]?.[x] === '#')
const has = (list, [r, c]) => list.some(([y, x]) => y === r && x === c)
const island = (map, start) => { const out = [start]; for (const p of out) for (const q of beside(map, p)) if (!has(out, q)) out.push(q); return out }

export default {
  rank: 377,
  title: 'Size of the largest island',
  also: ['max area of island', 'largest connected component in a grid'],
  level: 'easy',
  sections: ['graph-search'],
  tags: ['depth-first search', 'union-find', 'matrix', 'graph'],
  topics: ['graph-traversal', 'dsu'],
  about: 'Land cells that share a side form an island. How many cells does the largest island on the map have?',

  task: [
    'A colony of seabirds looks for a place to breed, and the birds want the largest island there is. The map of the bay is a list of rows: `#` is a cell of land, `.` is water.',
    'Land cells that share a side belong to the same island. If two cells touch only at a corner, there is water between them. All around the map there is water too.',
    'Return how many cells the largest island has. If there is no land at all, return 0.',
  ],
  call: {
    name: 'largestIsland',
    takes: { bay: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 300, most: 7 } },
    gives: 'int',
    valid({ bay }) {
      if (!bay[0].length || bay.some((row) => row.length !== bay[0].length)) return 'Map: all rows need the same number of cells, at least one.'
      if (bay[0].length > 300) return 'Map: at most 300 cells in a row.'
      if (bay.some((row) => /[^#.]/.test(row))) return 'Map: use # for land and . for water.'
    },
  },
  examples: [
    { in: { bay: ['#..#.#', '#..###', '##....', '..##.#'] }, out: 5, why: 'The island at the upper right has 5 cells. The one on the left has 4. It touches two more cells below, but only at a corner, so they do not count for it.' },
    { in: { bay: ['.#.', '#.#', '.#.'] }, out: 1, why: 'Four cells that touch only at corners are four islands of size 1.' },
    { in: { bay: ['....', '....'] }, out: 0, why: 'There is no land, so the largest size is 0.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That is up to 90,000 cells. Counting the same island again from each of its cells takes billions of steps if it is large.' },
    { is: 'The whole map may be land', so: 'A function that calls itself for each neighbour can then go 90,000 calls deep, which most languages do not allow.', met: ({ bay }) => landIn(bay).length === bay.length * bay[0].length && bay.length > 1 },
  ],
  hints: [
    'How do you find the size of the island to which one given land cell belongs?',
    'If you start again in every land cell, you count the same island many times. How can a cell tell you that its island was counted before?',
    'Mark each cell at the moment you count it, and go on only to land without a mark. Keep the largest size you have seen.',
  ],
  asks: {
    views: { bay: { type: 'grid', label: 'map: solid = land, framed = water', look: 'map' } },
    *steps({ bay }) {
      const at = (r, c) => island(bay, [r, c]), draw = (say, tone = {}) => ({ say, bay: { ...named(bay.map((row) => [...row])), tone } })
      yield draw('The solid cells are land, the framed ones are water.')
      yield draw('These four cells hang together side by side. They are an island of size 4.', { pair: at(0, 0) })
      yield draw('The two cells below touch it only at a corner. They are an island of their own, of size 2.', { pair: at(0, 0), bad: at(3, 2) })
      yield draw('This one has two arms that meet in the row below. Together they have 5 cells.', { good: at(0, 3) })
      yield draw('The last island is a single cell.', { pair: at(3, 5) })
      yield draw('Asked for is the size of the largest one, not how many there are: 5.', { good: at(0, 3) })
    },
  },
  cases: [
    { name: 'One cell of land', in: { bay: ['#'] } },
    { name: 'One cell of water', in: { bay: ['.'] } },
    { name: 'All land', in: { bay: ['####', '####', '####'] } },
    { name: 'The largest comes first', in: { bay: ['###.#', '##...', '...##'] } },
    { name: 'The largest comes last', in: { bay: ['#.#..', '...##', '#.###'] } },
    { name: 'Two of the same size', in: { bay: ['##.##', '#...#'] } },
    { name: 'A spiral', in: { bay: ['#####', '....#', '###.#', '#...#', '#####'] } },
    { name: 'A comb with four teeth', in: { bay: ['#.#.#.#', '#.#.#.#', '#######'] } },
    { name: 'A step to the left', in: { bay: ['..##', '###.', '#...', '..##'] } },
    { name: 'A single column', in: { bay: ['#', '#', '.', '#', '#', '#'] } },
  ],
  large: [80, 300],
  random(r, n) {
    const rows = n ?? r.int(2, 5), cols = n ?? r.int(2, 6), land = r.pick([0.45, 0.58, 0.7])
    return { bay: r.list(rows, () => r.list(cols, () => (r.chance(land) ? '#' : '.')).join('')) }
  },
  worst: (n) => ({ bay: range(0, n).map((r) => (r < n / 2 ? '#'.repeat(n / 2) + '.'.repeat(n / 2) : '.'.repeat(n))) }),

  approaches: [
    {
      id: 'count-again-from-each-cell',
      name: 'Count again from every land cell',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: if most of the map is one island, a walk over all its cells starts in each of its cells.',
      idea: [
        'For one land cell the size of its island is easy to find. Begin a list with this cell. For every cell on the list look at its four neighbours, and add those that are land and not on the list yet. At the end the list is the island.',
        'Do that for every land cell of the map and keep the largest size.',
      ],
      right: 'The list grows along shared sides until no neighbour is missing, so it holds the whole island and nothing else. As every land cell is tried, the largest island is among them.',
      use: 'As a first step, or if you only want to know the size of a single island.',
      views: { bay: { type: 'grid', label: 'blue = the island that is counted', look: 'map' } },
      *steps({ bay }) {
        const land = landIn(bay), done = []
        let best = 0, top = []
        const draw = (at, say, tone) => ({ at, say, vars: { best }, bay: { ...named(bay.map((row) => [...row])), tone } })
        for (const p of land) {
          const list = island(bay, p), old = best, again = done.some((q) => has(list, q))
          if (list.length > best) { best = list.length; top = list }
          yield draw(['walk', 'best'], `Start at ${cell(p)}. ${again ? `Again ${list.length} cells: this island was counted before.` : `The walk finds ${cells(list.length)}. ${list.length > old ? (old ? `That is more than ${old}.` : 'This is the largest size so far.') : `The largest size stays ${old}.`}`}`, { kept: done.filter((q) => !has(list, q)), pair: list.slice(1), now: [p] })
          done.push(p)
        }
        yield draw('done', land.length ? `Every land cell was a start once. The largest island has ${cells(best)}.` : 'There is no land on this map. The answer is 0.', { good: top })
        return best
      },
      code: {
        python: `
def largest_island(bay):
    rows, cols = len(bay), len(bay[0])

    def size_from(start):
        seen, waiting = {start}, [start]                #@ walk
        while waiting:
            r, c = waiting.pop()
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if not (0 <= y < rows and 0 <= x < cols):
                    continue
                if bay[y][x] == "#" and (y, x) not in seen:   #@ walk
                    seen.add((y, x))                    #@ walk
                    waiting.append((y, x))
        return len(seen)

    best = 0
    for r in range(rows):
        for c in range(cols):
            if bay[r][c] == "#":
                best = max(best, size_from((r, c)))     #@ best
    return best                                         #@ done
`,
        js: `
function largestIsland(bay) {
  const rows = bay.length, cols = bay[0].length;

  function sizeFrom(startRow, startCol) {
    const seen = bay.map(() => Array(cols).fill(false));
    const list = [[startRow, startCol]];                //@ walk
    seen[startRow][startCol] = true;
    for (const [r, c] of list) {
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols) continue;
        if (bay[y][x] === "#" && !seen[y][x]) {         //@ walk
          seen[y][x] = true;
          list.push([y, x]);                            //@ walk
        }
      }
    }
    return list.length;
  }

  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (bay[r][c] === "#") best = Math.max(best, sizeFrom(r, c));   //@ best
    }
  }
  return best;                                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int largestIsland(String[] bay) {
    int best = 0;
    for (int r = 0; r < bay.length; r++) {
      for (int c = 0; c < bay[0].length(); c++) {
        if (bay[r].charAt(c) == '#') best = Math.max(best, sizeFrom(bay, r, c));   //@ best
      }
    }
    return best;                                            //@ done
  }

  static int sizeFrom(String[] bay, int startRow, int startCol) {
    int rows = bay.length, cols = bay[0].length();
    boolean[][] seen = new boolean[rows][cols];
    List<int[]> list = new ArrayList<>();
    list.add(new int[] {startRow, startCol});               //@ walk
    seen[startRow][startCol] = true;
    for (int i = 0; i < list.size(); i++) {
      for (int[] d : AROUND) {
        int y = list.get(i)[0] + d[0], x = list.get(i)[1] + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (bay[y].charAt(x) == '#' && !seen[y][x]) {       //@ walk
          seen[y][x] = true;
          list.add(new int[] {y, x});                       //@ walk
        }
      }
    }
    return list.size();
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int sizeFrom(const vector<string>& bay, int startRow, int startCol) {
  int rows = bay.size(), cols = bay[0].size();
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  vector<pair<int, int>> list = {{startRow, startCol}};     //@ walk
  seen[startRow][startCol] = true;
  for (size_t i = 0; i < list.size(); i++) {
    auto [r, c] = list[i];
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (bay[y][x] == '#' && !seen[y][x]) {                //@ walk
        seen[y][x] = true;
        list.push_back({y, x});                             //@ walk
      }
    }
  }
  return list.size();
}

int largestIsland(const vector<string>& bay) {
  int best = 0;
  for (int r = 0; r < (int)bay.size(); r++) {
    for (int c = 0; c < (int)bay[0].size(); c++) {
      if (bay[r][c] == '#') best = max(best, sizeFrom(bay, r, c));   //@ best
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
    {
      id: 'groups-that-know-their-size',
      name: 'Join groups that know their size',
      time: 'O(r · c · α(r · c))', space: 'O(r · c)',
      cost: 'Each land cell makes at most two joins, with the land above and on its left. α is a number that stays below 5 for every input there is, so a join takes a few steps.',
      idea: [
        'Read the map row by row. Every land cell begins as a group of size 1. If there is land above it or on its left, join the groups. The new group has the sizes of both together.',
        'The groups are kept with union-find: each cell points to another cell of its group, and the last one in this chain is the leader. Only the leader has to know the size. To join two groups, let the leader of the smaller one point to the leader of the larger one.',
        'Whenever a size grows, compare it with the largest one so far.',
      ],
      right: 'Every shared side between two land cells is seen once: from the cell below or from the one on the right. So in the end exactly the cells of an island are in one group. Before a join the leaders are compared, so no group is added to itself and no cell is counted twice.',
      use: 'When the map comes row by row, because the largest size is known after each cell. If new land can appear anywhere, join each new cell with the land on all four sides.',
      views: { bay: { type: 'grid', label: 'number = size of the group of this cell', look: 'map' } },
      *steps({ bay }) {
        const cols = bay[0].length, leader = range(0, bay.length * cols), size = leader.map(() => 1), id = ([r, c]) => r * cols + c, read = []
        const find = (a) => { while (leader[a] !== a) a = leader[a]; return a }
        let best = 0
        const group = (p) => read.filter((q) => find(id(q)) === find(id(p)))
        const draw = (at, say, tone) => ({ at, say, vars: { best }, bay: { ...named(bay.map((row, r) => [...row].map((x, c) => (has(read, [r, c]) ? size[find(id([r, c]))] : x)))), tone } })
        yield draw('begin', 'Read the map row by row. A land cell that was read shows the size of its group.', {})
        for (const p of landIn(bay)) {
          const near = [[p[0] - 1, p[1]], [p[0], p[1] - 1]].filter(([y, x]) => bay[y]?.[x] === '#'), sums = []
          read.push(p)
          for (const q of near) {
            let a = find(id(p)), b = find(id(q))
            if (a === b) continue
            sums.push(size[b])
            if (size[a] < size[b]) [a, b] = [b, a]
            leader[b] = a; size[a] += size[b]
          }
          const now = size[find(id(p))], old = best
          best = Math.max(best, now)
          const where = near.map(([y]) => (y < p[0] ? 'above' : 'on its left')).join(' and ')
          yield draw(near.length ? ['join', 'best'] : ['new', 'best'], `Land at ${cell(p)}. ${!near.length ? 'No land above or on its left, so it begins a new group of size 1.' : `There is land ${where}. ${sums.length < near.length ? 'Both belong to one group already. ' : ''}1 + ${sums.join(' + ')} = ${now}.`}${now > old && old ? ' That is the largest so far.' : ''}`, { kept: read.filter((q) => !has(group(p), q)), pair: group(p).filter((q) => !has([p], q)), now: [p] })
        }
        const top = read.find((q) => size[find(id(q))] === best)
        yield draw('done', best ? `All land is read. The largest group has ${cells(best)}.` : 'There is no land on this map. The answer is 0.', { good: top ? group(top) : [] })
        return best
      },
      code: {
        python: `
def largest_island(bay):
    cols = len(bay[0])
    leader = list(range(len(bay) * cols))               #@ begin
    size = [1] * len(leader)                            #@ begin
    best = 0

    def find(a):
        while leader[a] != a:
            leader[a] = leader[leader[a]]
            a = leader[a]
        return a

    def join(a, b):
        a, b = find(a), find(b)
        if a == b:
            return
        if size[a] < size[b]:
            a, b = b, a
        leader[b] = a                                   #@ join
        size[a] += size[b]                              #@ join

    for r, row in enumerate(bay):
        for c, x in enumerate(row):
            if x == ".":
                continue
            me = r * cols + c                           #@ new
            if r > 0 and bay[r - 1][c] == "#":
                join(me, me - cols)
            if c > 0 and row[c - 1] == "#":
                join(me, me - 1)
            best = max(best, size[find(me)])            #@ best
    return best                                         #@ done
`,
        js: `
function largestIsland(bay) {
  const cols = bay[0].length;
  const leader = Array.from({ length: bay.length * cols }, (_, i) => i);   //@ begin
  const size = leader.map(() => 1);                     //@ begin
  let best = 0;

  function find(a) {
    while (leader[a] !== a) {
      leader[a] = leader[leader[a]];
      a = leader[a];
    }
    return a;
  }

  function join(a, b) {
    a = find(a);
    b = find(b);
    if (a === b) return;
    if (size[a] < size[b]) [a, b] = [b, a];
    leader[b] = a;                                      //@ join
    size[a] += size[b];                                 //@ join
  }

  for (let r = 0; r < bay.length; r++) {
    for (let c = 0; c < cols; c++) {
      if (bay[r][c] === ".") continue;
      const me = r * cols + c;                          //@ new
      if (r > 0 && bay[r - 1][c] === "#") join(me, me - cols);
      if (c > 0 && bay[r][c - 1] === "#") join(me, me - 1);
      best = Math.max(best, size[find(me)]);            //@ best
    }
  }
  return best;                                          //@ done
}
`,
        java: `
class Solution {
  static int[] leader, size;

  static int largestIsland(String[] bay) {
    int cols = bay[0].length(), best = 0;
    leader = new int[bay.length * cols];
    size = new int[bay.length * cols];
    for (int i = 0; i < leader.length; i++) {
      leader[i] = i;                                        //@ begin
      size[i] = 1;                                          //@ begin
    }
    for (int r = 0; r < bay.length; r++) {
      for (int c = 0; c < cols; c++) {
        if (bay[r].charAt(c) == '.') continue;
        int me = r * cols + c;                              //@ new
        if (r > 0 && bay[r - 1].charAt(c) == '#') join(me, me - cols);
        if (c > 0 && bay[r].charAt(c - 1) == '#') join(me, me - 1);
        best = Math.max(best, size[find(me)]);              //@ best
      }
    }
    return best;                                            //@ done
  }

  static int find(int a) {
    while (leader[a] != a) {
      leader[a] = leader[leader[a]];
      a = leader[a];
    }
    return a;
  }

  static void join(int a, int b) {
    a = find(a);
    b = find(b);
    if (a == b) return;
    if (size[a] < size[b]) {
      int other = a;
      a = b;
      b = other;
    }
    leader[b] = a;                                          //@ join
    size[a] += size[b];                                     //@ join
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Groups {
  vector<int> leader, size;
  Groups(int n) : leader(n), size(n, 1) {                   //@ begin
    for (int i = 0; i < n; i++) leader[i] = i;              //@ begin
  }
  int find(int a) {
    while (leader[a] != a) {
      leader[a] = leader[leader[a]];
      a = leader[a];
    }
    return a;
  }
  void join(int a, int b) {
    a = find(a);
    b = find(b);
    if (a == b) return;
    if (size[a] < size[b]) swap(a, b);
    leader[b] = a;                                          //@ join
    size[a] += size[b];                                     //@ join
  }
};

int largestIsland(const vector<string>& bay) {
  int rows = bay.size(), cols = bay[0].size(), best = 0;
  Groups groups(rows * cols);
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (bay[r][c] == '.') continue;
      int me = r * cols + c;                                //@ new
      if (r > 0 && bay[r - 1][c] == '#') groups.join(me, me - cols);
      if (c > 0 && bay[r][c - 1] == '#') groups.join(me, me - 1);
      best = max(best, groups.size[groups.find(me)]);       //@ best
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
    {
      id: 'count-each-island-once',
      name: 'Count each island once',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Each land cell is marked and counted once and looks at its four neighbours once. Water costs one look.',
      idea: [
        'Read the map row by row. At a land cell without a mark an island begins that nobody has counted yet.',
        'Count it at once: mark the cell, count 1 and put it onto a stack. Take a cell from the stack, mark and count all its land neighbours without a mark, and put them onto the stack. When it is empty, the island is complete.',
        'Compare its size with the largest one so far and read on. All its cells carry a mark now, so the reading passes over them.',
      ],
      right: 'A cell is counted at the moment it gets its mark, and it gets it only once. The walk leaves an island only when no land neighbour is without a mark, so nothing is missing. So every island is counted exactly once and with its right size.',
      use: 'The first choice. The same walk also gives the number of islands, their coasts or the box around each of them.',
      views: { bay: { type: 'grid', label: 'number = order of counting in this island', look: 'map' }, waiting: { type: 'stack', label: 'row,column of cells still to look around from' } },
      *steps({ bay }) {
        const shown = bay.map((row) => [...row]), waiting = [], done = []
        let best = 0, size = 0, mine = [], top = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { size, best }, bay: { ...named(shown), tone: { kept: [...done], pair: [...mine], ...tone } }, waiting: { cells: waiting.map((p) => p.join()) } })
        for (const p of landIn(bay)) {
          if (has(done, p)) continue
          size = 1; mine = [p]; shown[p[0]][p[1]] = 1; waiting.push(p)
          yield draw('start', `Land at ${cell(p)} without a mark: ${done.length ? 'a new island' : 'the first island'}. Count 1, mark the cell and put it onto the stack.`, { now: [p] })
          while (waiting.length) {
            const q = waiting.pop(), fresh = beside(bay, q).filter((n) => !has(mine, n))
            for (const n of fresh) { mine.push(n); shown[n[0]][n[1]] = ++size; waiting.push(n) }
            yield draw(fresh.length ? ['take', 'count'] : 'take', `Look around from ${cell(q)}. ${fresh.length ? `${fresh.length === 1 ? 'One land neighbour has' : `${fresh.length} land neighbours have`} no mark. Count ${fresh.length === 1 ? 'it' : 'them'}: ${size}.` : 'No land neighbour without a mark.'}`, { now: [q] })
          }
          const old = best
          if (size > best) { best = size; top = mine }
          yield draw('best', `The stack is empty, so this island is complete: ${cells(size)}. ${size > old ? (old ? `That is more than ${old}, so keep ${size}.` : `This is the largest size so far.`) : `The largest size stays ${old}.`}`)
          done.push(...mine); mine = []
        }
        yield { ...draw('done', best ? `The whole map is read. The largest island has ${cells(best)}.` : 'There is no land on this map. The answer is 0.', { good: top }), vars: { best } }
        return best
      },
      code: {
        python: `
def largest_island(bay):
    rows, cols = len(bay), len(bay[0])
    marked = [[False] * cols for _ in range(rows)]
    best = 0
    for r in range(rows):
        for c in range(cols):
            if bay[r][c] == "." or marked[r][c]:
                continue
            marked[r][c] = True                         #@ start
            size, waiting = 1, [(r, c)]                 #@ start
            while waiting:
                y, x = waiting.pop()                    #@ take
                for ny, nx in (y - 1, x), (y, x + 1), (y + 1, x), (y, x - 1):
                    if not (0 <= ny < rows and 0 <= nx < cols):
                        continue
                    if bay[ny][nx] == "#" and not marked[ny][nx]:
                        marked[ny][nx] = True           #@ count
                        size += 1                       #@ count
                        waiting.append((ny, nx))        #@ count
            best = max(best, size)                      #@ best
    return best                                         #@ done
`,
        js: `
function largestIsland(bay) {
  const rows = bay.length, cols = bay[0].length;
  const marked = bay.map(() => Array(cols).fill(false));
  let best = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (bay[r][c] === "." || marked[r][c]) continue;
      marked[r][c] = true;                              //@ start
      let size = 1;                                     //@ start
      const waiting = [[r, c]];                         //@ start
      while (waiting.length > 0) {
        const [y, x] = waiting.pop();                   //@ take
        for (const [ny, nx] of [[y - 1, x], [y, x + 1], [y + 1, x], [y, x - 1]]) {
          if (ny < 0 || ny === rows || nx < 0 || nx === cols) continue;
          if (bay[ny][nx] === "#" && !marked[ny][nx]) {
            marked[ny][nx] = true;                      //@ count
            size++;                                     //@ count
            waiting.push([ny, nx]);                     //@ count
          }
        }
      }
      best = Math.max(best, size);                      //@ best
    }
  }
  return best;                                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestIsland(String[] bay) {
    int rows = bay.length, cols = bay[0].length(), best = 0;
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    boolean[][] marked = new boolean[rows][cols];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (bay[r].charAt(c) == '.' || marked[r][c]) continue;
        marked[r][c] = true;                                //@ start
        int size = 1;                                       //@ start
        Deque<int[]> waiting = new ArrayDeque<>();
        waiting.push(new int[] {r, c});                     //@ start
        while (!waiting.isEmpty()) {
          int[] cell = waiting.pop();                       //@ take
          for (int[] d : around) {
            int y = cell[0] + d[0], x = cell[1] + d[1];
            if (y < 0 || y == rows || x < 0 || x == cols) continue;
            if (bay[y].charAt(x) == '#' && !marked[y][x]) {
              marked[y][x] = true;                          //@ count
              size++;                                       //@ count
              waiting.push(new int[] {y, x});               //@ count
            }
          }
        }
        best = Math.max(best, size);                        //@ best
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int largestIsland(const vector<string>& bay) {
  int rows = bay.size(), cols = bay[0].size(), best = 0;
  vector<vector<bool>> marked(rows, vector<bool>(cols, false));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (bay[r][c] == '.' || marked[r][c]) continue;
      marked[r][c] = true;                                  //@ start
      int size = 1;                                         //@ start
      vector<pair<int, int>> waiting = {{r, c}};            //@ start
      while (!waiting.empty()) {
        auto [y, x] = waiting.back();                       //@ take
        waiting.pop_back();                                 //@ take
        for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
          int ny = y + dy, nx = x + dx;
          if (ny < 0 || ny == rows || nx < 0 || nx == cols) continue;
          if (bay[ny][nx] == '#' && !marked[ny][nx]) {
            marked[ny][nx] = true;                          //@ count
            size++;                                         //@ count
            waiting.push_back({ny, nx});                    //@ count
          }
        }
      }
      best = max(best, size);                               //@ best
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Connects cells that touch at a corner',
      js: `
function largestIsland(bay) {
  const marked = bay.map((row) => [...row].map(() => false));
  let best = 0;
  bay.forEach((row, i) => [...row].forEach((_, j) => {
    let size = 0;
    const list = [[i, j]];
    while (list.length) {
      const [r, c] = list.pop();
      if (bay[r]?.[c] !== '#' || marked[r][c]) continue;
      marked[r][c] = true;
      size++;
      for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) list.push([y, x]);
    }
    best = Math.max(best, size);
  }));
  return best;
}
`,
    },
    {
      name: 'Counts all land instead of the largest island',
      js: `
function largestIsland(bay) {
  return bay.join('').split('#').length - 1;
}
`,
    },
    {
      name: 'Takes the longest straight line of land',
      js: `
function largestIsland(bay) {
  const across = bay, down = [...bay[0]].map((_, c) => bay.map((row) => row[c]).join(''));
  return Math.max(0, ...[...across, ...down].flatMap((line) => line.split('.').map((part) => part.length)));
}
`,
    },
    {
      name: 'Returns the size of the last island it has counted',
      js: `
function largestIsland(bay) {
  const marked = bay.map((row) => [...row].map(() => false));
  let last = 0;
  bay.forEach((row, i) => [...row].forEach((x, j) => {
    if (x !== '#' || marked[i][j]) return;
    last = 0;
    const list = [[i, j]];
    while (list.length) {
      const [r, c] = list.pop();
      if (bay[r]?.[c] !== '#' || marked[r][c]) continue;
      marked[r][c] = true;
      last++;
      list.push([r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]);
    }
  }));
  return last;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting a neighbour at a corner', text: 'Only up, right, down and left lead to the same island. With corners two islands become one and the answer is too large.', wrong: 'Connects cells that touch at a corner', shows: { bay: ['#.', '.#'] } },
    { title: 'Forgetting to keep the largest', text: 'After each island its size has to be compared with the best one so far. Otherwise the island that is read last decides.', wrong: 'Returns the size of the last island it has counted', shows: { bay: ['##.#'] } },
    { title: 'Not beginning at 0 for a new island', text: 'If one counter runs through the whole map, it adds up all land. Every island needs its own count.', wrong: 'Counts all land instead of the largest island', shows: { bay: ['#.#'] } },
    { title: 'Counting a cell when it is taken out', text: 'A cell can be found by two neighbours. Without a mark at the first of these moments it goes onto the stack twice, and then it is counted twice. Mark and count it together.' },
    { title: 'Looking at rows and columns only', text: 'An island may turn as often as it likes. Straight lines show only a part of it.', wrong: 'Takes the longest straight line of land', shows: { bay: ['##', '#.'] } },
  ],
  questions: [
    { q: 'Can I manage without the grid of marks?', a: 'Yes, if you may change the map. Turn each counted land cell into water. Then it is not found a second time. In a language with fixed texts, turn the rows into lists of letters first.' },
    { q: 'Is a queue better than a stack here?', a: 'No, both visit the same cells. Only the order is different, and it does not matter for the size.' },
    { q: 'What if I may turn one water cell into land to get a larger island?', a: 'Number the islands and store their sizes. Then for each water cell add up the sizes of the different islands around it, plus 1. Each island may count only once, even if it touches the cell on two sides.' },
    { q: 'How would a short version with a function that calls itself look?', a: 'It returns 0 for water, for the edge and for marked cells. Otherwise it marks the cell and returns 1 plus the results of the four neighbours. On large maps the calls go too deep, so take the stack there.' },
  ],
  related: ['count-the-islands', 'count-connected-groups', 'fill-an-area-with-colour', 'are-two-points-in-one-group'],
}
