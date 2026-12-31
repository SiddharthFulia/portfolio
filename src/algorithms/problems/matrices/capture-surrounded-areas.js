const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const count = (n, one, more) => (n === 1 ? `One ${one}` : `${n} ${more}`)
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const waterIn = (sea) => sea.flatMap((row, r) => [...row].flatMap((x, c) => (x === '.' ? [[r, c]] : [])))
const nearWater = (sea, [r, c]) => AROUND.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => sea[y]?.[x] === '.')
const atEdge = (sea, [r, c]) => r === 0 || c === 0 || r === sea.length - 1 || c === sea[0].length - 1
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

export default {
  rank: 375,
  title: 'Capture surrounded areas',
  also: ['surrounded regions', 'number of enclaves', 'flip enclosed regions'],
  level: 'medium',
  tags: ['depth-first search', 'union-find', 'matrix', 'graph'],
  topics: ['graph-traversal', 'dsu'],
  about: 'Areas of a map that have no connection to its edge are filled in. How do you find them without walking each one again and again?',

  task: [
    'A map shows a part of the sea in winter, row by row: `#` is ice and `.` is open water. Beyond the edge of the map lies the open sea, which never freezes.',
    'Water cells that share a side belong to one patch. If a cell of the patch lies at the edge of the map, the patch is connected with the open sea and stays open. A patch without such a cell has ice all around it. During the night the ice captures it, and all its cells become `#`.',
    'Return the map of the next morning. Touching at a corner is no connection.',
  ],
  call: {
    name: 'nextMorning',
    takes: { sea: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 300, most: 7 } },
    gives: 'string[]',
    valid({ sea }) {
      if (!sea[0].length || sea.some((row) => row.length !== sea[0].length)) return 'Map: all rows need the same number of cells, at least one.'
      if (sea[0].length > 300) return 'Map: at most 300 cells in a row.'
      if (sea.some((row) => /[^#.]/.test(row))) return 'Map: use # for ice and . for water.'
    },
  },
  examples: [
    { in: { sea: ['###.##', '#..##.', '##.#..', '#.####', '#.##.#'] }, out: ['###.##', '#####.', '####..', '#.####', '#.##.#'], why: 'Only the patch of three cells in the upper left half has no cell at the edge. The narrow one below it reaches the lower edge, so it stays open although its upper cell has ice on three sides.' },
    { in: { sea: ['#####', '#..#.', '##...', '#####'] }, out: ['#####', '#..#.', '##...', '#####'], why: 'A channel with bends leads from the water on the left to the edge on the right. Nothing freezes.' },
    { in: { sea: ['####', '#.##', '##.#', '####'] }, out: ['####', '####', '####', '####'], why: 'Two patches of one cell each, both closed all around.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That is up to 90,000 cells. Walking over a large patch again for each of its cells means billions of looks.' },
    { is: 'A patch may have any shape', so: 'Whether a cell stays open cannot be seen from its neighbours. The connection to the edge may be long and full of bends.' },
  ],
  hints: [
    'How do you find out for a single water cell whether it is connected with the open sea?',
    'All cells of a patch have the same fate. So it is enough to find it out once per patch.',
    'Which cells do you know right from the start to stay open? What follows for their neighbours?',
  ],
  asks: {
    views: { sea: { type: 'grid', label: 'map: solid = ice, framed = water', look: 'map' } },
    *steps({ sea }) {
      const rows = sea.map((row) => [...row]), closed = [[1, 1], [1, 2], [2, 2]], narrow = [[3, 1], [4, 1]], open = [[0, 3], [1, 5], [2, 4], [2, 5], [4, 4]]
      const draw = (say, tone = {}, now = rows) => ({ say, sea: { ...named(now), tone } })
      yield draw('You get a map of the sea in winter. Solid cells are ice, framed ones are water. Beyond the edge lies the open sea.')
      yield draw('Water at the edge of the map is connected with the open sea. It never freezes.', { good: [...open.filter((p) => p[1] !== 4 || p[0] !== 2), [4, 1]] })
      yield draw('Water that hangs together with it stays open too. So these two cells do not freeze, although the upper one lies inside.', { good: narrow })
      yield draw('This patch has ice on all sides. It touches the narrow one only at a corner, and that is no connection.', { bad: closed, good: narrow })
      yield draw('During the night the ice captures it. Return this map: three cells have become ice, all others are as before.', { good: [...open, ...narrow], now: closed }, rows.map((row, r) => row.map((x, c) => (closed.some(([y, z]) => y === r && z === c) ? '#' : x))))
    },
  },
  cases: [
    { name: 'One cell of water', in: { sea: ['.'] } },
    { name: 'One closed hole', in: { sea: ['###', '#.#', '###'] } },
    { name: 'All water', in: { sea: ['....', '....', '....'] } },
    { name: 'All ice', in: { sea: ['###', '###'] } },
    { name: 'Two rows only', in: { sea: ['#.##', '##.#'] } },
    { name: 'A large closed lake', in: { sea: ['######', '#....#', '#.##.#', '#....#', '######'] } },
    { name: 'A lake with one outlet', in: { sea: ['######', '#....#', '#.##.#', '#....#', '##.###'] } },
    { name: 'A spiral that leads outside', in: { sea: ['#######', '#.....#', '#.###.#', '#.#...#', '#.#####', '#......'] } },
    { name: 'An outlet in the upper right corner', in: { sea: ['####.', '#.#..', '#...#', '#####'] } },
    { name: 'Lake in a ring of water', in: { sea: ['.....', '.###.', '.#.#.', '.###.', '.....'] } },
  ],
  large: [80, 300],
  random(r, n) {
    const rows = n ?? r.int(3, 6), cols = n ?? r.int(3, 6), ice = r.pick([0.45, 0.55, 0.65])
    return { sea: r.list(rows, () => r.list(cols, () => (r.chance(ice) ? '#' : '.')).join('')) }
  },
  worst: (n) => ({ sea: range(0, n).map((r) => (r === 0 || r > n / 2 ? '#'.repeat(n) : '#' + '.'.repeat(n / 2) + '#'.repeat(n / 2 - 1))) }),

  approaches: [
    {
      id: 'ask-every-cell-anew',
      name: 'Look for a way out from every cell',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: in a large closed lake every one of its cells starts a walk of its own over the whole lake, and none of them finds a way out.',
      idea: [
        'Take each water cell by itself. Start a walk there and follow the water in all directions. If the walk comes to a cell at the edge of the map, the cell stays open. If it ends without that, the cell freezes.',
        'Write the result into a second map. That way every walk sees the sea as it was in the evening, and the order of the cells does not matter.',
      ],
      right: 'The walk visits exactly the patch to which the cell belongs. So it comes to the edge if and only if the patch has a cell there, and that is how the task decides about freezing.',
      use: 'Good to understand the question and to check faster ways on small maps.',
      views: { sea: { type: 'grid', label: 'violet = stays open, red = will freeze', look: 'map' } },
      *steps({ sea }) {
        const next = sea.map((row) => [...row]), open = [], shut = []
        const draw = (at, say, tone) => ({ at, say, vars: {}, sea: { ...named(sea.map((row) => [...row])), tone } })
        for (const p of waterIn(sea)) {
          const patch = [p]
          let exit = atEdge(sea, p) ? p : null
          for (const q of patch) { if (exit) break; for (const n of nearWater(sea, q)) if (!patch.some(([a, b]) => a === n[0] && b === n[1])) { patch.push(n); if (!exit && atEdge(sea, n)) exit = n } }
          if (exit) open.push(p); else { shut.push(p); next[p[0]][p[1]] = '#' }
          yield draw(exit ? ['walk', 'out'] : ['walk', 'freeze'], exit === p ? `Water at ${cell(p)}. It lies at the edge itself, so it stays open.` : exit ? `Water at ${cell(p)}. A walk from here comes to the edge at ${cell(exit)}, so the cell stays open.` : `Water at ${cell(p)}. ${patch.length === 1 ? 'It has ice on all four sides' : `A walk from here visits ${patch.length} cells, none of them at the edge`}. The cell freezes.`, { kept: open.filter((q) => q !== p), bad: shut.filter((q) => q !== p), pair: patch.slice(1), good: exit && exit !== p ? [exit] : [], now: [p] })
        }
        yield { at: 'done', say: shut.length ? `Every cell of water was asked. ${count(shut.length, 'of them freezes', 'of them freeze')}.` : open.length ? 'Every cell of water was asked. All of them are connected with the open sea, so nothing freezes.' : 'There is no water on this map. It stays as it is.', vars: {}, sea: { ...named(next), tone: { kept: open, bad: shut } } }
        return next.map((row) => row.join(''))
      },
      code: {
        python: `
def next_morning(sea):
    rows, cols = len(sea), len(sea[0])

    def reaches_edge(start):
        seen, waiting = {start}, [start]                #@ walk
        while waiting:
            r, c = waiting.pop()
            if r in (0, rows - 1) or c in (0, cols - 1):
                return True                             #@ out
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                if sea[y][x] == "." and (y, x) not in seen:   #@ walk
                    seen.add((y, x))
                    waiting.append((y, x))              #@ walk
        return False

    result = [list(row) for row in sea]
    for r in range(rows):
        for c in range(cols):
            if sea[r][c] == "." and not reaches_edge((r, c)):
                result[r][c] = "#"                      #@ freeze
    return ["".join(row) for row in result]             #@ done
`,
        js: `
function nextMorning(sea) {
  const rows = sea.length, cols = sea[0].length;

  function reachesEdge(startRow, startCol) {
    const seen = sea.map(() => Array(cols).fill(false));
    const waiting = [[startRow, startCol]];             //@ walk
    seen[startRow][startCol] = true;
    while (waiting.length > 0) {
      const [r, c] = waiting.pop();
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return true;   //@ out
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (sea[y][x] === "." && !seen[y][x]) {         //@ walk
          seen[y][x] = true;
          waiting.push([y, x]);                         //@ walk
        }
      }
    }
    return false;
  }

  const result = sea.map((row) => [...row]);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (sea[r][c] === "." && !reachesEdge(r, c)) result[r][c] = "#";   //@ freeze
    }
  }
  return result.map((row) => row.join(""));             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static String[] nextMorning(String[] sea) {
    int rows = sea.length, cols = sea[0].length();
    String[] result = new String[rows];
    for (int r = 0; r < rows; r++) {
      char[] row = sea[r].toCharArray();
      for (int c = 0; c < cols; c++) {
        if (row[c] == '.' && !reachesEdge(sea, r, c)) row[c] = '#';   //@ freeze
      }
      result[r] = new String(row);
    }
    return result;                                          //@ done
  }

  static boolean reachesEdge(String[] sea, int startRow, int startCol) {
    int rows = sea.length, cols = sea[0].length();
    boolean[][] seen = new boolean[rows][cols];
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.push(new int[] {startRow, startCol});           //@ walk
    seen[startRow][startCol] = true;
    while (!waiting.isEmpty()) {
      int[] cell = waiting.pop();
      int r = cell[0], c = cell[1];
      if (r == 0 || r == rows - 1 || c == 0 || c == cols - 1) return true;   //@ out
      for (int[] d : AROUND) {
        int y = r + d[0], x = c + d[1];
        if (sea[y].charAt(x) == '.' && !seen[y][x]) {       //@ walk
          seen[y][x] = true;
          waiting.push(new int[] {y, x});                   //@ walk
        }
      }
    }
    return false;
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

bool reachesEdge(const vector<string>& sea, int startRow, int startCol) {
  int rows = sea.size(), cols = sea[0].size();
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  vector<pair<int, int>> waiting = {{startRow, startCol}};   //@ walk
  seen[startRow][startCol] = true;
  while (!waiting.empty()) {
    auto [r, c] = waiting.back();
    waiting.pop_back();
    if (r == 0 || r == rows - 1 || c == 0 || c == cols - 1) return true;   //@ out
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (sea[y][x] == '.' && !seen[y][x]) {                //@ walk
        seen[y][x] = true;
        waiting.push_back({y, x});                          //@ walk
      }
    }
  }
  return false;
}

vector<string> nextMorning(const vector<string>& sea) {
  vector<string> result = sea;
  for (int r = 0; r < (int)sea.size(); r++) {
    for (int c = 0; c < (int)sea[0].size(); c++) {
      if (sea[r][c] == '.' && !reachesEdge(sea, r, c)) result[r][c] = '#';   //@ freeze
    }
  }
  return result;                                            //@ done
}
`,
      },
    },
    {
      id: 'groups-with-the-sea',
      name: 'Join groups, with the sea as one more member',
      time: 'O(r · c · α(r · c))', space: 'O(r · c)',
      cost: 'Every water cell makes at most three joins. α is a number that stays below 5 for every input there is, so the work grows like the number of cells.',
      idea: [
        'Union-find keeps groups. Every member points to another one of its group, and the last one in this chain is the leader. Two members belong together if they have the same leader. Joining two groups means that one leader points to the other.',
        'Make each cell a member, and add one more for the open sea. Join a water cell at the edge with the sea, and any two water cells that lie side by side with each other.',
        'In the end ask each water cell: do you have the same leader as the sea? Those that do not freeze.',
      ],
      right: 'Two cells get the same leader exactly if a chain of joins leads from one to the other, and joins are made only along the water. The sea is joined with the water at the edge and with nothing else. So a cell is in the group of the sea exactly if water leads from it to the edge.',
      use: 'Worth it when cells melt one after the other and you want to know the state after each change. For a single map the next way is shorter.',
      views: { sea: { type: 'grid', label: 'letter = leader, sea = in the group of the sea', look: 'map' } },
      *steps({ sea }) {
        const water = waterIn(sea), cols = sea[0].length, outside = sea.length * cols, id = ([r, c]) => r * cols + c, leader = range(0, outside + 1), size = Array(outside + 1).fill(1), letter = new Map(water.map((p, i) => [id(p), LETTERS[i % 52]]))
        const find = (a) => { while (leader[a] !== a) a = leader[a]; return a }
        const join = (a, b) => { a = find(a); b = find(b); if (a === b) return false; if (size[a] < size[b]) [a, b] = [b, a]; leader[b] = a; size[a] += size[b]; return true }
        const label = (p) => (find(id(p)) === find(outside) ? 'sea' : letter.get(find(id(p)))), joined = () => water.filter((p) => label(p) === 'sea')
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, sea: { ...named(sea.map((row, r) => [...row].map((x, c) => (x === '.' ? label([r, c]) : x)))), tone: { good: joined(), ...tone } } })
        yield draw('begin', water.length ? `Each water cell begins as a group of its own and is its own leader. The letters stand for the leaders. One more member, the sea, has no cell.` : 'There is no water on this map, so there is nothing to join.')
        for (const p of water) {
          const near = nearWater(sea, p).filter(([y, x]) => y > p[0] || x > p[1]), edge = atEdge(sea, p), made = near.filter((q) => join(id(p), id(q))).length + (edge && join(id(p), outside) ? 1 : 0)
          yield draw(edge ? (near.length ? ['edge', 'side'] : 'edge') : near.length ? 'side' : ['look', 'none'], `Water at ${cell(p)}.${near.length ? ` Join it with the water ${near.map(([y]) => (y > p[0] ? 'below' : 'on its right')).join(' and ')}.` : ''}${edge ? ` It lies at the edge, so join it with the sea.` : ''}${!edge && !near.length ? ' There is no water on its right or below, and it is not at the edge. No join.' : made ? '' : ' They were in one group before, so nothing changes.'}`, { now: [p], pair: near })
        }
        const shut = water.filter((p) => label(p) !== 'sea')
        yield draw('ask', shut.length ? `Now ask every water cell for its leader. ${count(shut.length, 'cell is', 'cells are')} not in the group of the sea, so ${shut.length === 1 ? 'it freezes' : 'they freeze'}.` : `Now ask every water cell for its leader. ${water.length ? 'All of them are in the group of the sea, so nothing freezes.' : 'There is none, so the map stays as it is.'}`, { bad: shut })
        const out = sea.map((row, r) => [...row].map((x, c) => (x === '.' && label([r, c]) !== 'sea' ? '#' : x)).join(''))
        yield { at: 'done', say: 'This is the map of the next morning.', vars: {}, sea: { ...named(out.map((row) => [...row])), tone: { good: joined(), now: shut } } }
        return out
      },
      code: {
        python: `
def next_morning(sea):
    rows, cols = len(sea), len(sea[0])
    outside = rows * cols                               #@ begin
    leader = list(range(outside + 1))                   #@ begin
    size = [1] * (outside + 1)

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
        leader[b] = a
        size[a] += size[b]

    for r in range(rows):
        for c in range(cols):
            if sea[r][c] == "#":                        #@ look
                continue
            me = r * cols + c
            if c + 1 < cols and sea[r][c + 1] == ".":   #@ side none
                join(me, me + 1)                        #@ side
            if r + 1 < rows and sea[r + 1][c] == ".":   #@ side none
                join(me, me + cols)                     #@ side
            if r in (0, rows - 1) or c in (0, cols - 1):   #@ none
                join(me, outside)                       #@ edge

    result = [list(row) for row in sea]
    for r in range(rows):
        for c in range(cols):
            if find(r * cols + c) != find(outside):     #@ ask
                result[r][c] = "#"                      #@ ask
    return ["".join(row) for row in result]             #@ done
`,
        js: `
function nextMorning(sea) {
  const rows = sea.length, cols = sea[0].length;
  const outside = rows * cols;                          //@ begin
  const leader = Array.from({ length: outside + 1 }, (_, i) => i);   //@ begin
  const size = Array(outside + 1).fill(1);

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
    leader[b] = a;
    size[a] += size[b];
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (sea[r][c] === "#") continue;                  //@ look
      const me = r * cols + c;
      if (c + 1 < cols && sea[r][c + 1] === ".") join(me, me + 1);   //@ side none
      if (r + 1 < rows && sea[r + 1][c] === ".") join(me, me + cols);   //@ side none
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) join(me, outside);   //@ edge none
    }
  }

  return sea.map((row, r) => [...row].map((x, c) => {   //@ done
    return find(r * cols + c) === find(outside) ? x : "#";   //@ ask
  }).join(""));
}
`,
        java: `
class Solution {
  static int[] leader, size;

  static String[] nextMorning(String[] sea) {
    int rows = sea.length, cols = sea[0].length();
    int outside = rows * cols;                              //@ begin
    leader = new int[outside + 1];
    size = new int[outside + 1];
    for (int i = 0; i <= outside; i++) {
      leader[i] = i;                                        //@ begin
      size[i] = 1;
    }

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (sea[r].charAt(c) == '#') continue;              //@ look
        int me = r * cols + c;
        if (c + 1 < cols && sea[r].charAt(c + 1) == '.') join(me, me + 1);   //@ side none
        if (r + 1 < rows && sea[r + 1].charAt(c) == '.') join(me, me + cols);   //@ side none
        if (r == 0 || r == rows - 1 || c == 0 || c == cols - 1) join(me, outside);   //@ edge none
      }
    }

    String[] result = new String[rows];
    for (int r = 0; r < rows; r++) {
      char[] row = sea[r].toCharArray();
      for (int c = 0; c < cols; c++) {
        if (find(r * cols + c) != find(outside)) row[c] = '#';   //@ ask
      }
      result[r] = new String(row);
    }
    return result;                                          //@ done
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
    leader[b] = a;
    size[a] += size[b];
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Groups {
  vector<int> leader, size;
  Groups(int n) : leader(n), size(n, 1) {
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
    leader[b] = a;
    size[a] += size[b];
  }
};

vector<string> nextMorning(const vector<string>& sea) {
  int rows = sea.size(), cols = sea[0].size();
  int outside = rows * cols;                                //@ begin
  Groups groups(outside + 1);
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (sea[r][c] == '#') continue;                       //@ look
      int me = r * cols + c;
      if (c + 1 < cols && sea[r][c + 1] == '.') groups.join(me, me + 1);   //@ side none
      if (r + 1 < rows && sea[r + 1][c] == '.') groups.join(me, me + cols);   //@ side none
      if (r == 0 || r == rows - 1 || c == 0 || c == cols - 1) groups.join(me, outside);   //@ edge none
    }
  }

  vector<string> result = sea;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (groups.find(r * cols + c) != groups.find(outside)) result[r][c] = '#';   //@ ask
    }
  }
  return result;                                            //@ done
}
`,
      },
    },
    {
      id: 'from-the-edge-inwards',
      name: 'Walk from the edge inwards',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every water cell goes onto the stack at most once and looks at its neighbours once. Then one more walk over the map writes the ice.',
      idea: [
        'Turn the question round. It is hard to see which water is closed in, but easy to see which water is open: that at the edge, and everything that hangs together with it.',
        'So put all water cells at the edge onto a stack and mark them as open. Take one after the other from the stack, and mark and add its water neighbours that have no mark yet.',
        'When the stack is empty, all open water has its mark. Every water cell without one freezes. The closed patches were never visited.',
      ],
      right: 'A cell gets a mark only if water leads from the edge to it, so no closed cell is marked. And all along such a connection each cell marks the next one, so no open cell is missed. The two groups are exactly those of the task.',
      use: 'The first choice. Beginning at the edge also helps with lakes in a height map, with the background of a picture, and with rooms in a floor plan.',
      views: { sea: { type: 'grid', label: 'map: solid = ice, green = marked as open', look: 'map' }, waiting: { type: 'stack', label: 'row,column of cells still to look around from' } },
      *steps({ sea }) {
        const water = waterIn(sea), edge = water.filter((p) => atEdge(sea, p)), open = [...edge], waiting = [...edge], has = ([y, x]) => open.some(([a, b]) => a === y && b === x)
        const draw = (at, say, tone = {}, fresh = 0) => ({ at, say, vars: {}, sea: { ...named(sea.map((row) => [...row])), tone: { good: [...open], ...tone } }, waiting: { cells: waiting.map((p) => p.join()), tone: { now: range(waiting.length - fresh, waiting.length) } } })
        yield draw('edge', edge.length ? `${count(edge.length, 'cell of water lies', 'cells of water lie')} at the edge. ${edge.length === 1 ? 'It stays' : 'They stay'} open. Mark ${edge.length === 1 ? 'it and put it' : 'them and put them'} onto the stack, the list of cells whose neighbours still have to be looked at.` : 'No water lies at the edge. So nothing is connected with the open sea, and the stack is empty.', { now: edge }, edge.length)
        while (waiting.length) {
          const p = waiting.pop(), fresh = nearWater(sea, p).filter((q) => !has(q))
          open.push(...fresh); waiting.push(...fresh)
          yield draw(fresh.length ? ['take', 'mark'] : 'take', `Take ${cell(p)} from the stack. ${fresh.length ? `${count(fresh.length, 'neighbour is', 'neighbours are')} water without a mark. Mark ${fresh.length === 1 ? 'it' : 'them'} as open too.` : 'No neighbour is water without a mark.'}`, { now: [p], pair: fresh }, fresh.length)
        }
        const shut = water.filter((p) => !has(p)), out = sea.map((row, r) => [...row].map((x, c) => (x === '.' && !has([r, c]) ? '#' : x)).join(''))
        yield draw('freeze', shut.length ? `The stack is empty, so all open water has its mark. ${count(shut.length, 'water cell has', 'water cells have')} none: no connection to the edge. ${shut.length === 1 ? 'It freezes' : 'They freeze'}.` : `The stack is empty. ${water.length ? 'Every water cell has its mark, so nothing freezes.' : 'There was no water, so the map stays as it is.'}`, { bad: shut })
        yield { at: 'done', say: 'This is the map of the next morning.', vars: {}, sea: { ...named(out.map((row) => [...row])), tone: { good: open, now: shut } }, waiting: { cells: [], tone: {} } }
        return out
      },
      code: {
        python: `
def next_morning(sea):
    rows, cols = len(sea), len(sea[0])
    is_open = [[False] * cols for _ in range(rows)]
    waiting = []
    for r in range(rows):
        for c in range(cols):
            at_edge = r in (0, rows - 1) or c in (0, cols - 1)
            if at_edge and sea[r][c] == ".":            #@ edge
                is_open[r][c] = True                    #@ edge
                waiting.append((r, c))                  #@ edge

    while waiting:
        r, c = waiting.pop()                            #@ take
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if not (0 <= y < rows and 0 <= x < cols):
                continue
            if sea[y][x] == "." and not is_open[y][x]:
                is_open[y][x] = True                    #@ mark
                waiting.append((y, x))                  #@ mark

    result = []
    for r in range(rows):
        row = ["." if is_open[r][c] else "#" for c in range(cols)]   #@ freeze
        result.append("".join(row))
    return result                                       #@ done
`,
        js: `
function nextMorning(sea) {
  const rows = sea.length, cols = sea[0].length;
  const isOpen = sea.map(() => Array(cols).fill(false));
  const waiting = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const atEdge = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
      if (atEdge && sea[r][c] === ".") {                //@ edge
        isOpen[r][c] = true;                            //@ edge
        waiting.push([r, c]);                           //@ edge
      }
    }
  }

  while (waiting.length > 0) {
    const [r, c] = waiting.pop();                       //@ take
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols) continue;
      if (sea[y][x] === "." && !isOpen[y][x]) {
        isOpen[y][x] = true;                            //@ mark
        waiting.push([y, x]);                           //@ mark
      }
    }
  }

  return isOpen.map((row) => {                          //@ done
    return row.map((open) => (open ? "." : "#")).join("");   //@ freeze
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] nextMorning(String[] sea) {
    int rows = sea.length, cols = sea[0].length();
    int[][] around = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    boolean[][] isOpen = new boolean[rows][cols];
    Deque<int[]> waiting = new ArrayDeque<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        boolean atEdge = r == 0 || r == rows - 1 || c == 0 || c == cols - 1;
        if (atEdge && sea[r].charAt(c) == '.') {            //@ edge
          isOpen[r][c] = true;                              //@ edge
          waiting.push(new int[] {r, c});                   //@ edge
        }
      }
    }

    while (!waiting.isEmpty()) {
      int[] cell = waiting.pop();                           //@ take
      for (int[] d : around) {
        int y = cell[0] + d[0], x = cell[1] + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (sea[y].charAt(x) == '.' && !isOpen[y][x]) {
          isOpen[y][x] = true;                              //@ mark
          waiting.push(new int[] {y, x});                   //@ mark
        }
      }
    }

    String[] result = new String[rows];
    for (int r = 0; r < rows; r++) {
      char[] row = new char[cols];
      for (int c = 0; c < cols; c++) row[c] = isOpen[r][c] ? '.' : '#';   //@ freeze
      result[r] = new String(row);
    }
    return result;                                          //@ done
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<string> nextMorning(const vector<string>& sea) {
  int rows = sea.size(), cols = sea[0].size();
  vector<vector<bool>> isOpen(rows, vector<bool>(cols, false));
  vector<pair<int, int>> waiting;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      bool atEdge = r == 0 || r == rows - 1 || c == 0 || c == cols - 1;
      if (atEdge && sea[r][c] == '.') {                     //@ edge
        isOpen[r][c] = true;                                //@ edge
        waiting.push_back({r, c});                          //@ edge
      }
    }
  }

  while (!waiting.empty()) {
    auto [r, c] = waiting.back();                           //@ take
    waiting.pop_back();                                     //@ take
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (sea[y][x] == '.' && !isOpen[y][x]) {
        isOpen[y][x] = true;                                //@ mark
        waiting.push_back({y, x});                          //@ mark
      }
    }
  }

  vector<string> result(rows, string(cols, '#'));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (isOpen[r][c]) result[r][c] = '.';                 //@ freeze
    }
  }
  return result;                                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Freezes all water that is not at the edge itself',
      js: `
function nextMorning(sea) {
  const last = sea.length - 1, end = sea[0].length - 1;
  return sea.map((row, r) => [...row].map((x, c) => (r === 0 || r === last || c === 0 || c === end ? x : '#')).join(''));
}
`,
    },
    {
      name: 'Freezes only single cells with ice on all four sides',
      js: `
function nextMorning(sea) {
  return sea.map((row, r) => [...row].map((x, c) => {
    const shut = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].every(([y, z]) => sea[y]?.[z] === '#');
    return shut ? '#' : x;
  }).join(''));
}
`,
    },
    {
      name: 'Lets the water through at the corners',
      js: `
function nextMorning(sea) {
  const rows = sea.length, cols = sea[0].length, open = sea.map(() => Array(cols).fill(false)), waiting = [];
  const mark = (r, c) => { if (sea[r]?.[c] === '.' && !open[r][c]) { open[r][c] = true; waiting.push([r, c]); } };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) mark(r, c);
  while (waiting.length) { const [r, c] = waiting.pop(); for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) mark(y, x); }
  return open.map((row) => row.map((x) => (x ? '.' : '#')).join(''));
}
`,
    },
    {
      name: 'Freezes water that has ice somewhere in each of the four directions',
      js: `
function nextMorning(sea) {
  const ice = (r, c, dy, dx) => { while (sea[r]?.[c] === '.') { r += dy; c += dx; } return sea[r]?.[c] === '#'; };
  return sea.map((row, r) => [...row].map((x, c) => (ice(r, c, -1, 0) && ice(r, c, 1, 0) && ice(r, c, 0, -1) && ice(r, c, 0, 1) ? '#' : x)).join(''));
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking “inside” for “closed in”', text: 'A cell in the middle of the map may well be open, if water leads from it to the edge. What counts is the connection, not the place.', wrong: 'Freezes all water that is not at the edge itself', shows: { sea: ['###', '#.#', '#.#'] } },
    { title: 'Judging a cell by its neighbours alone', text: 'In a closed lake of two cells each one has water beside it, and still both freeze. The four neighbours of a cell say nothing about the patch as a whole.', wrong: 'Freezes only single cells with ice on all four sides', shows: { sea: ['####', '#..#', '####'] } },
    { title: 'Looking straight ahead only', text: 'If you look from a cell in four straight lines, you miss every way out with a bend. Follow the water from cell to cell.', wrong: 'Freezes water that has ice somewhere in each of the four directions', shows: { sea: ['####', '#..#', '##..', '####'] } },
    { title: 'Connecting patches at a corner', text: 'Two cells that touch at a corner have ice between them. Only up, right, down and left count.', wrong: 'Lets the water through at the corners', shows: { sea: ['.##', '#.#', '###'] } },
    { title: 'Beginning at only two of the four sides', text: 'The edge is the first and the last row and also the first and the last column. If the walk starts from the rows alone, water that is open on the left or on the right freezes by mistake.' },
  ],
  questions: [
    { q: 'Could I also walk over each patch once and note if it touches the edge?', a: 'Yes, that takes O(r · c) as well. But you have to keep a list of the cells of the patch, because you know only at the end if they freeze. From the edge inwards no such list is needed.' },
    { q: 'Why does the open sea become a member of its own?', a: 'It saves a question. Without it you would have to ask for each patch whether one of its cells lies at the edge. With it all open patches are in one group, and a single comparison is enough.' },
    { q: 'Can I manage without the grid of marks?', a: 'Yes, if you may change the map: write another letter, for example `o`, into the open cells. At the end each `.` becomes `#`, and each `o` becomes `.` again.' },
    { q: 'Does the order matter in which the stack gives the cells back?', a: 'No. Every open cell gets its mark in any order, so a queue works just as well. The order counts only if you ask for the shortest way.' },
  ],
  related: ['count-the-islands', 'fill-an-area-with-colour', 'are-two-points-in-one-group', 'count-connected-groups'],
}
