const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const KEYS = 'abcdefghi'
const names = (set) => [...KEYS].filter((_, i) => (set >> i) & 1)
// Free neighbours of each cell, the key that is needed there, the key that lies there. Cells are numbered row by row.
function read(maze) {
  const rows = maze.length, cols = maze[0].length, text = maze.join(''), bit = (s, all) => (all.includes(s) ? 1 << all.indexOf(s) : 0)
  const near = range(0, rows * cols).map((x) => [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([dr, dc]) => [Math.floor(x / cols) + dr, (x % cols) + dc]).filter(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols && maze[r][c] !== '#').map(([r, c]) => r * cols + c))
  return { near, need: [...text].map((s) => bit(s, KEYS.toUpperCase())), gives: [...text].map((s) => bit(s, KEYS)), start: text.indexOf('*'), cols }
}
// Signs thrown over an empty plan. Walls stand only where nothing else is.
function scatter(r, rows, cols, signs, walls) {
  const cells = range(0, rows * cols).map(() => (r.chance(walls) ? '#' : '.')), places = r.shuffle(range(0, rows * cols))
  ;[...signs].slice(0, rows * cols).forEach((s, i) => { cells[places[i]] = s })
  return range(0, rows).map((y) => cells.slice(y * cols, y * cols + cols).join(''))
}
const plan = (n, at) => range(0, n).map((y) => range(0, n).map((x) => at[`${y},${x}`] ?? '.').join(''))
// The fewest steps in a hall without walls and doors: the best order by sets of keys, with distances along rows and columns
function tour(maze) {
  const spots = maze.flatMap((row, y) => [...row].flatMap((s, x) => (KEYS.includes(s) ? [[y, x]] : []))), y0 = maze.findIndex((row) => row.includes('*')), x0 = maze[y0].indexOf('*'), k = spots.length
  const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), best = range(0, 1 << k).map(() => Array(k).fill(Infinity))
  spots.forEach((p, i) => { best[1 << i][i] = far([y0, x0], p) })
  for (let set = 1; set < 1 << k; set++) for (let i = 0; i < k; i++) if (best[set][i] < Infinity) for (let j = 0; j < k; j++) if (!((set >> j) & 1)) best[set | (1 << j)][j] = Math.min(best[set | (1 << j)][j], best[set][i] + far(spots[i], spots[j]))
  return k ? Math.min(...best.at(-1)) : 0
}
// One corridor that winds through the whole square
function corridor(n) {
  const cells = []
  for (let y = 0; y < n; y += 2) { for (let x = 0; x < n; x++) cells.push([y, y % 4 ? n - 1 - x : x]); if (y + 2 < n) cells.push([y + 1, y % 4 ? 0 : n - 1]) }
  return cells
}
// Keys to the left and to the right in turn, each behind the door of the one before
function thereAndBack(n) {
  const cells = corridor(n), middle = cells.length >> 1, k = Math.min(9, Math.max(1, Math.floor(middle / 2) - 1)), gap = Math.floor(middle / (k + 1)), at = {}
  const put = (i, s) => { at[cells[i].join()] = s }
  put(middle, '*')
  for (let i = 0; i < k; i++) { const side = i % 2 ? 1 : -1; put(middle + side * gap * (i + 1), KEYS[i]); if (i + 1 < k) put(middle - side * (gap * i + 1), KEYS[i].toUpperCase()) }
  const free = new Set(cells.map(String))
  return { maze: range(0, n).map((y) => range(0, n).map((x) => at[`${y},${x}`] ?? (free.has(`${y},${x}`) ? '.' : '#')).join('')), steps: gap * k * k }
}

const READ = `
function read(maze) {
  const rows = maze.length, cols = maze[0].length, text = maze.join(''), near = [], bit = (s, all) => (all.includes(s) ? 1 << all.indexOf(s) : 0);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    near.push([[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && maze[y][x] !== '#').map(([y, x]) => y * cols + x));
  return { near, need: [...text].map((s) => bit(s, 'ABCDEFGHI')), gives: [...text].map((s) => bit(s, 'abcdefghi')), start: text.indexOf('*') };
}
`
// The best way with one line changed, for the wrong answers
const changed = ({ goal = 'gives.reduce((a, b) => a | b, 0)', shut = 'need[there] & ~keys', mark = 'there * 512 + mine' }) => `${READ}
function collectKeys(maze) {
  const { near, need, gives, start } = read(maze), all = ${goal}, seen = new Set([start * 512]);
  let ring = [[start, 0]];
  for (let steps = 0; ring.length > 0; steps++) {
    const later = [];
    for (const [cell, keys] of ring) {
      if ((keys & all) === all) return steps;
      for (const there of near[cell]) {
        if (${shut}) continue;
        const mine = keys | gives[there];
        if (seen.has(${mark})) continue;
        seen.add(${mark});
        later.push([there, mine]);
      }
    }
    ring = later;
  }
  return -1;
}
`
// Leg by leg, with a rule for which key comes next
const legs = (choose) => `${READ}
function collectKeys(maze) {
  const { near, need, gives, start } = read(maze), all = gives.reduce((a, b) => a | b, 0);
  let cell = start, keys = 0, steps = 0;
  while (keys !== all) {
    const dist = new Map([[cell, 0]]);
    for (const [x, d] of dist) for (const y of near[x]) if (!(need[y] & ~keys) && !dist.has(y)) dist.set(y, d + 1);
    const open = [...dist.keys()].filter((x) => gives[x] & ~keys);
    if (open.length === 0) return -1;
    const next = ${choose};
    steps += dist.get(next); cell = next; keys |= gives[next];
  }
  return steps;
}
`

export default {
  rank: 15014,
  title: 'Way through a maze with keys and doors',
  known: ['breadth-first search over states', 'bitmask'],
  also: ['shortest path to get all keys', 'keys and locks in a grid', 'collect all keys'],
  level: 'hard',
  sections: ['matrices', 'bits'],
  parts: { 'graph-search': 'states-as-points', matrices: 'paths-and-distances', bits: 'bitmasks-and-subsets' },
  tags: ['breadth-first search', 'bitmask', 'matrix', 'graph'],
  topics: ['graph-traversal', 'queues', 'graphs'],
  about: 'The caretaker of a castle has lost his keys in the cellar, and some of them lie behind locked doors. How few steps until he has them all?',

  task: [
    'The rows in `maze` show the cellar of a castle from above: `#` is a wall, `.` is free floor, and the caretaker stands at `*`. A small letter from `a` to `i` is a key that lies there. The capital letter is a door that only this key opens.',
    'In each step he goes one cell up, down, left or right. He picks up every key he comes to and keeps it. A door he can only enter with its key, and then as often as he likes.',
    'Return the fewest steps until he has all keys, or -1 if he can never get them all. He need not open every door. Each key is there once at most, and a door whose key is missing stays shut. Without any key in the maze the answer is 0.',
  ],
  call: {
    name: 'collectKeys',
    takes: { maze: { type: 'string[]', label: 'Rows of the cellar', least: 1, upTo: 30, most: 5 } },
    gives: 'int',
    valid({ maze }) {
      const text = maze.join('')
      if (!maze[0].length || maze.some((row) => row.length !== maze[0].length)) return 'Cellar: all rows need the same number of cells, at least one.'
      if (maze[0].length > 30) return 'Cellar: at most 30 cells in a row.'
      if (/[^#.*a-iA-I]/.test(text)) return 'Cellar: use # for a wall, . for floor, * for the start, and the letters a to i and A to I.'
      if (text.split('*').length !== 2) return 'Cellar: * has to be there exactly once.'
      for (const s of KEYS) if (text.split(s).length > 2) return `Cellar: the key ${s} may be there only once.`
    },
  },
  examples: [
    { in: { maze: ['a.#.b', '#.#A#', '..*..'] }, out: 12, why: 'Key b lies behind door A. So he fetches key a first, in 4 steps. Then he goes back over the start and through the door, 8 more steps.' },
    { in: { maze: ['a*.Bb'] }, out: -1, why: 'Key b lies behind the door that only key b opens.' },
    { in: { maze: ['c.a..*b'] }, out: 7, why: 'First one step to the right for b. Then to the left: a lies on the way to c.' },
  ],
  limits: [
    { is: '1 to 30 rows and 1 to 30 columns', met: ({ maze }) => maze.length === 30 && maze[0].length === 30, so: 'There are at most 900 cells.' },
    { is: '0 to 9 keys', met: ({ maze }) => [...KEYS].every((s) => maze.join('').includes(s)), so: 'Nine keys can be collected in 362,880 orders, but there are only 512 different bunches of keys.' },
    { is: 'The same door letter may be there several times', met: ({ maze }) => [...'ABCDEFGHI'].some((s) => maze.join('').split(s).length > 2) },
  ],
  hints: [
    'Sometimes he has to go back over a cell on which he has been. When is that useful, and when is it a waste?',
    'The same cell with other keys in his pocket is another situation. What describes a situation completely, and how many are there at most?',
    'Think of the cellar as a house with one floor for each bunch of keys. Where do the stairs lead up, and which doors stand open on which floor?',
  ],
  asks: {
    views: { cellar: { type: 'grid', look: 'map', label: 'a, b: keys · A: a door · *: the start' } },
    *steps({ maze }) {
      const draw = (say, tone = {}, arrows = []) => ({ say, cellar: { rows: maze.map((row) => [...row]), tone, arrows } })
      yield draw('The caretaker stands at *. He wants both keys, a and b.', { now: [[2, 2]], pair: [[0, 0], [0, 4]] })
      yield draw('Key b is only 4 steps away, but behind door A. Without key a he cannot enter it.', { now: [[2, 2]], bad: [[1, 3]], pair: [[0, 4]] })
      yield draw('So he goes to key a first. That takes 4 steps.', { now: [[0, 0]], kept: [[2, 1], [1, 1], [0, 1]] }, [[[2, 2], [2, 1]], [[2, 1], [0, 1]], [[0, 1], [0, 0]]])
      yield draw('Now back the same way, over the start, and through door A. That is allowed, he has the key.', { now: [[1, 3]], kept: [[0, 1], [1, 1], [2, 1], [2, 2], [2, 3]] }, [[[0, 1], [2, 1]], [[2, 1], [2, 3]], [[2, 3], [1, 3]]])
      yield draw('After 8 more steps he has key b as well. That makes 12 in all.', { good: [[0, 0], [0, 4]], kept: [[0, 3], [1, 3]] })
    },
  },
  hidden: [
    { name: 'No key at all', in: { maze: ['.*', 'A.'] }, breaks: 'Waiting until something was picked up. There is no key, so he is ready before the first step.', catches: ['Wants a key for every door'] },
    { name: 'One key beside him', in: { maze: ['*', 'a'] }, breaks: 'Mixing up rows and columns. The cellar has two rows and one column.' },
    { name: 'A key without a door', in: { maze: ['a.*b', 'A...'] }, breaks: 'Collecting only keys for which there is a door. Nothing is locked with b, but he wants it too.', catches: ['Wants a key for every door'] },
    { name: 'There and back again', in: { maze: ['b.A.*.a'] }, breaks: 'Seeing each cell only once. To get to b he has to go back over the cells by which he came.', catches: ['Remembers the cell, not the keys'] },
    { name: 'A door with a detour around it', in: { maze: ['*Aa', '.#.', '...'] }, breaks: 'Walking through door A without its key. The key lies behind it, but the way round takes 6 steps.', catches: ['Walks through every door'] },
    { name: 'The letters are no order', in: { maze: ['a...*b'] }, breaks: 'Collecting a before b. The other way round it is 6 steps instead of 9.', catches: ['Collects the keys from a to i'] },
    { name: 'The nearest key is a trap', in: { maze: ['a..*.b.c'] }, breaks: 'Always going to the nearest key. That is b, then c, and then he has the long way back to a: 11 steps instead of 10.', catches: ['Goes to the nearest key'] },
    { name: 'Two keys on each side', in: { maze: ['ba...*..c..d'] }, breaks: 'Going to the nearest key again. c is nearer than a, but the two keys on the left are the shorter way to go twice.', catches: ['Goes to the nearest key'] },
    { name: 'The key to a missing door', in: { maze: ['*C.a', '.#.#', '...#'] }, breaks: 'Opening a door because he has some key. C stays shut, as there is no key c, so he has to go round.', catches: ['Walks through every door'] },
    { name: 'Two doors with one key', in: { maze: ['bA*a', '##.#', '#cA.'] }, breaks: 'Using up a key with the first door. Key a opens both, and he keeps it.', catches: ['Remembers the cell, not the keys'] },
    { name: 'Largest size, by chance', size: 30, make: 'random', breaks: 'Walking through doors without a key. Several of them stand in the way here.' },
    { name: 'Largest size, nine keys in a hall', size: 30, make: (r, n) => ({ maze: scatter(r, n, n, `*${KEYS}`, 0) }), want: ({ maze }) => tour(maze), breaks: 'Trying every order of the nine keys. There are 362,880, and each leg is a search through 900 cells.', catches: ['every-order', 'Collects the keys from a to i'] },
    { name: 'Largest size, one key is walled in', size: 30, make: (r, n) => ({ maze: plan(n, { '0,0': 'i', '0,1': '#', '1,0': '#', '1,1': '*', ...Object.fromEntries(range(0, Math.min(8, n - 2)).map((i) => [`${n - 1 - ((i * 7) % (n >> 1))},${2 + i * Math.max(1, Math.floor((n - 3) / 8))}`, KEYS[i]])) }) }), want: () => -1, breaks: 'Going on when nothing new is left. Eight keys can be collected in any order, but i lies behind walls.', catches: ['every-order'] },
    { name: 'Largest size, there and back', size: 30, make: (r, n) => ({ maze: thereAndBack(n).maze }), want: ({ maze }) => thereAndBack(maze.length).steps, breaks: 'Expecting a cell to be used only once or twice. Each key lies at the other end of the corridor, behind the door of the one before.', catches: ['Remembers the cell, not the keys', 'Walks through every door'] },
  ],
  random(r, n) {
    if (n) return { maze: scatter(r, n, n, `*abcde${'AABBCCDDEE'.slice(0, n)}`, 0.22) }
    const rows = r.int(1, 4), k = r.int(0, 3), doors = r.list(r.int(0, 3), () => r.pick([...'ABC'])).join('')
    return { maze: scatter(r, rows, r.int(rows > 1 ? 2 : 4, 6), `*${KEYS.slice(0, k)}${doors}`, r.pick([0, 0.15, 0.25])) }
  },

  approaches: [
    {
      id: 'every-order',
      name: 'Try every order of the keys',
      time: 'O(k! · r · c)', space: 'O(k · r · c)',
      growth: false,
      cost: 'Nine keys have 362,880 orders. They share their beginnings, so there are 623,530 searches with up to 900 cells each, over half a billion cells in all.',
      idea: [
        'Between two keys he always takes the shortest way. So the whole walk is given by the **order** in which he fetches the keys.',
        'From where he stands, search in rings through the cellar. Doors count as walls if their key is not in his pocket. That gives the distance to every key he can reach now.',
        'Go to each of these keys in turn, and from there search again with one key more. The smallest sum of all tries is the answer.',
      ],
      right: 'The best walk picks up the keys in some order, and this order is tried. Between two keys nothing but the distance counts, and the search in rings finds the smallest one for the doors that are open at that time. If he comes over another key by the way, a different order with this key in between counts just as many steps.',
      use: 'With up to five or six keys, or to check the faster way.',
      views: { cellar: { type: 'grid', look: 'map', label: 'numbers: steps from where he stands' }, order: { type: 'row', label: 'keys so far' } },
      *steps({ maze }) {
        const { near, need, gives, start, cols } = read(maze), all = gives.reduce((a, b) => a | b, 0), cell = (x) => [Math.floor(x / cols), x % cols]
        let best = Infinity, count = 0
        const draw = (at, say, vars, dist, from, tone = {}, order = []) => ({ at, say, vars, cellar: { rows: maze.map((row, r) => [...row].map((s, c) => { const x = r * cols + c; return x === from ? '*' : s === '*' ? (dist?.get(x) ?? '.') : s === '.' && dist?.has(x) ? dist.get(x) : s })), tone }, order: { cells: order.length ? order : [null] } })
        yield draw('begin', all ? `He needs ${names(all).length > 1 ? `the keys ${list(names(all))}` : `only the key ${names(all)[0]}`}. Nothing is in his pocket yet.` : 'There is no key to be found.', {}, null, start, { now: [cell(start)] })
        function* go(from, keys, steps, order) {
          if (keys === all) { const better = steps < best; best = Math.min(best, steps); if (count++ < 40) yield draw(['ready', ...(better ? ['best'] : [])], `${order.length ? `Order ${order.join(', ')}` : 'Nothing to fetch'}: ${some(steps, 'step')}. ${better ? 'This is the best so far.' : `That is not better than ${best}.`}`, { best }, null, from, { good: [cell(from)] }, order); return }
          const dist = new Map([[from, 0]])
          for (const [x, d] of dist) for (const y of near[x]) if (!(need[y] & ~keys) && !dist.has(y)) dist.set(y, d + 1)
          const open = [...dist.keys()].filter((x) => gives[x] & ~keys), lost = gives.flatMap((g, x) => (g & ~keys && !dist.has(x) ? [x] : []))
          if (count++ < 40) yield draw(['look', ...(open.length ? ['next'] : [])], `With ${order.length ? `${list(names(keys))} in his pocket` : 'an empty pocket'}: ${open.length ? open.map((x) => `${names(gives[x])[0]} is ${some(dist.get(x), 'step')} away`).join(', ') : 'no key can be reached'}${lost.length ? `${open.length ? ', and' : ':'} ${list(lost.flatMap((x) => names(gives[x])))} cannot be reached` : ''}.`.replace('no key can be reached:', 'no other key can be reached:'), {}, dist, from, { now: [cell(from)], pair: open.map(cell), bad: lost.map(cell) }, order)
          for (const x of open) yield* go(x, keys | gives[x], steps + dist.get(x), [...order, names(gives[x])[0]])
        }
        yield* go(start, 0, 0, [])
        yield draw('end', best === Infinity ? 'No order brings him all keys. The answer is −1.' : `All orders that are possible have been tried. The fewest steps are ${best}.`, best === Infinity ? {} : { best }, null, start)
        return best === Infinity ? -1 : best
      },
      code: {
        python: `
def read(maze):
    rows, cols, text = len(maze), len(maze[0]), ''.join(maze)
    near = [[] for _ in text]
    for cell in range(len(text)):
        r, c = divmod(cell, cols)
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and maze[y][x] != '#':
                near[cell].append(y * cols + x)
    need = [1 << ord(s) - 65 if 'A' <= s <= 'I' else 0 for s in text]
    gives = [1 << ord(s) - 97 if 'a' <= s <= 'i' else 0 for s in text]
    return near, need, gives, text.index('*')

def collect_keys(maze):
    near, need, gives, start = read(maze)
    every, best = sum(gives), float('inf')       #@ begin

    def distances(start, keys):
        dist, queue = [-1] * len(near), [start]
        dist[start] = 0
        for cell in queue:
            for there in near[cell]:
                if dist[there] < 0 and not need[there] & ~keys:
                    dist[there] = dist[cell] + 1
                    queue.append(there)
        return dist

    def go(cell, keys, steps):
        nonlocal best
        if keys == every:                        #@ ready
            if steps < best:
                best = steps                     #@ best
            return
        dist = distances(cell, keys)             #@ look
        for there in range(len(near)):
            if gives[there] & ~keys and dist[there] >= 0:
                go(there, keys | gives[there], steps + dist[there])    #@ next

    go(start, 0, 0)
    return -1 if best == float('inf') else best  #@ end
`,
        js: `
function read(maze) {
  const rows = maze.length, cols = maze[0].length, text = [...maze.join('')];
  const near = text.map((_, cell) => {
    const r = Math.floor(cell / cols), c = cell % cols;
    return [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
      .filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && maze[y][x] !== '#')
      .map(([y, x]) => y * cols + x);
  });
  const need = text.map((s) => (s >= 'A' && s <= 'I' ? 1 << (s.charCodeAt(0) - 65) : 0));
  const gives = text.map((s) => (s >= 'a' && s <= 'i' ? 1 << (s.charCodeAt(0) - 97) : 0));
  return { near, need, gives, start: text.indexOf('*') };
}

function collectKeys(maze) {
  const { near, need, gives, start } = read(maze);
  const every = gives.reduce((a, b) => a | b, 0);    //@ begin
  let best = Infinity;                           //@ begin

  function distances(start, keys) {
    const dist = new Int32Array(near.length).fill(-1), queue = [start];
    dist[start] = 0;
    for (let i = 0; i < queue.length; i++) {
      for (const there of near[queue[i]]) {
        if (dist[there] >= 0 || (need[there] & ~keys) > 0) continue;
        dist[there] = dist[queue[i]] + 1;
        queue.push(there);
      }
    }
    return dist;
  }

  function go(cell, keys, steps) {
    if (keys === every) {                        //@ ready
      if (steps < best) best = steps;            //@ best
      return;
    }
    const dist = distances(cell, keys);          //@ look
    for (let there = 0; there < near.length; there++) {
      if ((gives[there] & ~keys) === 0 || dist[there] < 0) continue;
      go(there, keys | gives[there], steps + dist[there]);    //@ next
    }
  }

  go(start, 0, 0);
  return best === Infinity ? -1 : best;          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] near;
  static int[] need, gives;
  static int every, best;

  static int read(String[] maze) {
    int rows = maze.length, cols = maze[0].length();
    int[][] turn = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    near = new int[rows * cols][];
    need = new int[rows * cols];
    gives = new int[rows * cols];
    for (int cell = 0; cell < rows * cols; cell++) {
      int r = cell / cols, c = cell % cols, count = 0;
      int[] free = new int[4];
      for (int[] t : turn) {
        int y = r + t[0], x = c + t[1];
        boolean inside = y >= 0 && y < rows && x >= 0 && x < cols;
        if (inside && maze[y].charAt(x) != '#') free[count++] = y * cols + x;
      }
      near[cell] = Arrays.copyOf(free, count);
      char s = maze[r].charAt(c);
      if (s >= 'A' && s <= 'I') need[cell] = 1 << (s - 'A');
      if (s >= 'a' && s <= 'i') gives[cell] = 1 << (s - 'a');
    }
    return String.join("", maze).indexOf('*');
  }

  static int[] distances(int start, int keys) {
    int[] dist = new int[near.length], queue = new int[near.length];
    Arrays.fill(dist, -1);
    dist[start] = 0;
    queue[0] = start;
    for (int i = 0, size = 1; i < size; i++) {
      for (int there : near[queue[i]]) {
        if (dist[there] >= 0 || (need[there] & ~keys) > 0) continue;
        dist[there] = dist[queue[i]] + 1;
        queue[size++] = there;
      }
    }
    return dist;
  }

  static void go(int cell, int keys, int steps) {
    if (keys == every) {                         //@ ready
      if (steps < best) best = steps;            //@ best
      return;
    }
    int[] dist = distances(cell, keys);          //@ look
    for (int there = 0; there < near.length; there++) {
      if ((gives[there] & ~keys) == 0 || dist[there] < 0) continue;
      go(there, keys | gives[there], steps + dist[there]);    //@ next
    }
  }

  static int collectKeys(String[] maze) {
    int start = read(maze);
    every = Arrays.stream(gives).sum();          //@ begin
    best = Integer.MAX_VALUE;                    //@ begin
    go(start, 0, 0);
    return best == Integer.MAX_VALUE ? -1 : best;    //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <string>
#include <vector>
using namespace std;

struct Cellar {
  vector<vector<int>> near;
  vector<int> need, gives;
  int start = 0, every = 0, best = INT_MAX;

  Cellar(const vector<string>& maze) {
    const int rows = maze.size(), cols = maze[0].size();
    const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
    for (int cell = 0; cell < rows * cols; cell++) {
      const int r = cell / cols, c = cell % cols;
      const char s = maze[r][c];
      near.push_back({});
      for (int d = 0; d < 4; d++) {
        const int y = r + down[d], x = c + right[d];
        const bool inside = y >= 0 && y < rows && x >= 0 && x < cols;
        if (inside && maze[y][x] != '#') near[cell].push_back(y * cols + x);
      }
      need.push_back(s >= 'A' && s <= 'I' ? 1 << (s - 'A') : 0);
      gives.push_back(s >= 'a' && s <= 'i' ? 1 << (s - 'a') : 0);
      if (s == '*') start = cell;
      every |= gives[cell];                      //@ begin
    }
  }

  vector<int> distances(int from, int keys) {
    vector<int> dist(near.size(), -1), queue = {from};
    dist[from] = 0;
    for (int i = 0; i < (int)queue.size(); i++) {
      for (int there : near[queue[i]]) {
        if (dist[there] >= 0 || (need[there] & ~keys)) continue;
        dist[there] = dist[queue[i]] + 1;
        queue.push_back(there);
      }
    }
    return dist;
  }

  void go(int cell, int keys, int steps) {
    if (keys == every) {                         //@ ready
      if (steps < best) best = steps;            //@ best
      return;
    }
    const vector<int> dist = distances(cell, keys);    //@ look
    for (int there = 0; there < (int)near.size(); there++) {
      if (!(gives[there] & ~keys) || dist[there] < 0) continue;
      go(there, keys | gives[there], steps + dist[there]);    //@ next
    }
  }
};

int collectKeys(const vector<string>& maze) {
  Cellar cellar(maze);
  cellar.go(cellar.start, 0, 0);
  return cellar.best == INT_MAX ? -1 : cellar.best;    //@ end
}
`,
      },
    },
    {
      id: 'cell-and-keys',
      name: 'One floor for each bunch of keys',
      time: 'O(r · c · 2ᵏ)', space: 'O(r · c · 2ᵏ)',
      growth: false,
      cost: 'With 9 keys there are 512 bunches and 900 cells, so at most 460,800 pairs. Each is taken once and looks at four neighbours.',
      idea: [
        'Two things describe his situation: the cell on which he stands, and the keys in his pocket. In which order he found them does not matter.',
        'Think of a house in which every floor has the same plan, one floor **for each bunch of keys**. On a floor exactly the doors with these keys stand open. Whoever steps on a new key goes up to the floor with one key more, at the same place.',
        'Now it is a usual search in rings through all floors. The bunch is a number with one bit for each key: with a and c it is 5, in base two 101. So the keys he needs can be compared in one step.',
      ],
      right: 'What he can do next depends only on his cell and his keys, not on how he came there. So for each pair only the first arrival counts, and a later one can never do better. The rings reach each pair with the fewest steps. The first pair with all keys therefore has the answer.',
      use: 'Whenever something is collected on the way that changes where you can go: keys, tickets, tools, fuel.',
      views: { floors: { type: 'grid', look: 'map', label: 'numbers: steps. One floor for each bunch of keys' } },
      *steps({ maze }) {
        const { near, need, gives, start, cols } = read(maze), rows = maze.length, all = gives.reduce((a, b) => a | b, 0), id = (x, keys) => x * 512 + keys
        const dist = new Map([[id(start, 0), 0]]), floors = [0], told = new Set()
        let ring = [[start, 0]]
        const pocket = (keys) => (keys ? names(keys).join(' ') : 'no key')
        const draw = (at, say, vars, marks = {}) => {
          const shown = floors.slice(-3), spot = ([x, keys]) => [shown.indexOf(keys) * (rows + 1) + Math.floor(x / cols), x % cols]
          const lines = shown.flatMap((keys, f) => [...(f ? [Array(cols).fill('#')] : []), ...range(0, rows).map((r) => range(0, cols).map((c) => dist.get(id(r * cols + c, keys)) ?? (maze[r][c] === '*' ? '.' : maze[r][c])))])
          const left = shown.flatMap((keys, f) => [...(f ? [''] : []), ...range(0, rows).map((r) => (r ? '' : pocket(keys)))])
          return { at, say, vars, floors: { rows: lines, left, tone: Object.fromEntries(Object.entries(marks).map(([tone, states]) => [tone, states.filter(([, keys]) => shown.includes(keys)).map(spot)])) } }
        }
        yield draw('begin', `Floor “no key”: he begins here with 0 steps.${names(all).length ? ` He needs ${list(names(all))}.` : ''}`, { steps: 0 }, { now: [[start, 0]] })
        for (let steps = 0; ring.length; steps++) {
          const hit = ring.find(([, keys]) => keys === all)
          if (hit) { yield draw(['take', 'done'], `A pair with all keys: ${steps ? `${some(steps, 'step')}. No pair with fewer steps has them all.` : 'he needs none, so the answer is 0.'}`, { steps }, { good: [hit] }); return steps }
          const later = [], events = [], shut = []
          for (const [x, keys] of ring) for (const y of near[x]) {
            if (need[y] & ~keys) { if (!told.has(`${y} ${keys}`)) { told.add(`${y} ${keys}`); shut.push([y, keys]) } continue }
            const mine = keys | gives[y]
            if (dist.has(id(y, mine))) continue
            dist.set(id(y, mine), steps + 1); later.push([y, mine])
            if (!floors.includes(mine)) { floors.push(mine); events.push(['floor', y, mine, keys]) } else if (need[y]) events.push(['door', y, mine]); else if (y === start) events.push(['back', y, mine])
          }
          ring = later
          const lines = ['take', ...(later.length ? ['go'] : [])], sign = (x) => maze.join('')[x]
          if (shut.length) yield draw([...lines, 'shut'], `On floor “${pocket(shut[0][1])}” door ${sign(shut[0][0])} is shut. Its key is not in his pocket.`, { steps }, { bad: [shut[0]], now: later })
          for (const [what, y, mine, old] of events.slice(0, 2)) {
            if (what === 'floor') yield draw([...lines, 'pick'], `After ${some(steps + 1, 'step')} he picks up ${list(names(mine & ~old))}. That leads to floor “${pocket(mine)}”, at the same place.`, { steps }, { good: [[y, mine]], now: later.filter(([a, b]) => a !== y || b !== mine) })
            if (what === 'door') yield draw(lines, `On floor “${pocket(mine)}” door ${sign(y)} is open. He goes through with step ${steps + 1}.`, { steps }, { now: [[y, mine]] })
            if (what === 'back') yield draw(lines, `At the start again, but now with ${list(names(mine))}. This is another pair than before, so it counts as new.`, { steps }, { now: [[y, mine]], pair: [[start, 0]] })
          }
        }
        yield draw('end', `No new pair is left, and he never had ${names(all).length > 1 ? 'all keys' : `key ${names(all)[0]}`}. The answer is −1.`, {})
        return -1
      },
      code: {
        python: `
def read(maze):
    rows, cols, text = len(maze), len(maze[0]), ''.join(maze)
    near = [[] for _ in text]
    for cell in range(len(text)):
        r, c = divmod(cell, cols)
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and maze[y][x] != '#':
                near[cell].append(y * cols + x)
    need = [1 << ord(s) - 65 if 'A' <= s <= 'I' else 0 for s in text]
    gives = [1 << ord(s) - 97 if 'a' <= s <= 'i' else 0 for s in text]
    return near, need, gives, text.index('*')

def collect_keys(maze):
    near, need, gives, start = read(maze)
    every = sum(gives)
    seen = bytearray(len(near) * 512)
    seen[start * 512] = 1                        #@ begin
    ring, steps = [(start, 0)], 0                #@ begin
    while ring:
        later = []
        for cell, keys in ring:                  #@ take
            if keys == every:
                return steps                     #@ done
            for there in near[cell]:
                if need[there] & ~keys:
                    continue                     #@ shut
                mine = keys | gives[there]       #@ pick
                if not seen[there * 512 + mine]:
                    seen[there * 512 + mine] = 1     #@ go
                    later.append((there, mine))      #@ go
        ring, steps = later, steps + 1
    return -1                                    #@ end
`,
        js: `
function read(maze) {
  const rows = maze.length, cols = maze[0].length, text = [...maze.join('')];
  const near = text.map((_, cell) => {
    const r = Math.floor(cell / cols), c = cell % cols;
    return [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
      .filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && maze[y][x] !== '#')
      .map(([y, x]) => y * cols + x);
  });
  const need = text.map((s) => (s >= 'A' && s <= 'I' ? 1 << (s.charCodeAt(0) - 65) : 0));
  const gives = text.map((s) => (s >= 'a' && s <= 'i' ? 1 << (s.charCodeAt(0) - 97) : 0));
  return { near, need, gives, start: text.indexOf('*') };
}

function collectKeys(maze) {
  const { near, need, gives, start } = read(maze);
  const every = gives.reduce((a, b) => a | b, 0);
  const seen = new Uint8Array(near.length * 512);
  seen[start * 512] = 1;                         //@ begin
  let ring = [[start, 0]];                       //@ begin
  for (let steps = 0; ring.length > 0; steps++) {
    const later = [];
    for (const [cell, keys] of ring) {           //@ take
      if (keys === every) return steps;          //@ done
      for (const there of near[cell]) {
        if ((need[there] & ~keys) > 0) {
          continue;                              //@ shut
        }
        const mine = keys | gives[there];        //@ pick
        if (seen[there * 512 + mine]) continue;
        seen[there * 512 + mine] = 1;            //@ go
        later.push([there, mine]);               //@ go
      }
    }
    ring = later;
  }
  return -1;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] near;
  static int[] need, gives;

  static int read(String[] maze) {
    int rows = maze.length, cols = maze[0].length();
    int[][] turn = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    near = new int[rows * cols][];
    need = new int[rows * cols];
    gives = new int[rows * cols];
    for (int cell = 0; cell < rows * cols; cell++) {
      int r = cell / cols, c = cell % cols, count = 0;
      int[] free = new int[4];
      for (int[] t : turn) {
        int y = r + t[0], x = c + t[1];
        boolean inside = y >= 0 && y < rows && x >= 0 && x < cols;
        if (inside && maze[y].charAt(x) != '#') free[count++] = y * cols + x;
      }
      near[cell] = Arrays.copyOf(free, count);
      char s = maze[r].charAt(c);
      if (s >= 'A' && s <= 'I') need[cell] = 1 << (s - 'A');
      if (s >= 'a' && s <= 'i') gives[cell] = 1 << (s - 'a');
    }
    return String.join("", maze).indexOf('*');
  }

  static int collectKeys(String[] maze) {
    int start = read(maze), every = Arrays.stream(gives).sum();
    boolean[][] seen = new boolean[near.length][512];
    seen[start][0] = true;                       //@ begin
    List<int[]> ring = List.of(new int[]{start, 0});    //@ begin
    for (int steps = 0; !ring.isEmpty(); steps++) {
      List<int[]> later = new ArrayList<>();
      for (int[] pair : ring) {
        int cell = pair[0], keys = pair[1];      //@ take
        if (keys == every) return steps;         //@ done
        for (int there : near[cell]) {
          if ((need[there] & ~keys) > 0) {
            continue;                            //@ shut
          }
          int mine = keys | gives[there];        //@ pick
          if (seen[there][mine]) continue;
          seen[there][mine] = true;              //@ go
          later.add(new int[]{there, mine});     //@ go
        }
      }
      ring = later;
    }
    return -1;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Cellar {
  vector<vector<int>> near;
  vector<int> need, gives;
  int start = 0, every = 0;

  Cellar(const vector<string>& maze) {
    const int rows = maze.size(), cols = maze[0].size();
    const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
    for (int cell = 0; cell < rows * cols; cell++) {
      const int r = cell / cols, c = cell % cols;
      const char s = maze[r][c];
      near.push_back({});
      for (int d = 0; d < 4; d++) {
        const int y = r + down[d], x = c + right[d];
        const bool inside = y >= 0 && y < rows && x >= 0 && x < cols;
        if (inside && maze[y][x] != '#') near[cell].push_back(y * cols + x);
      }
      need.push_back(s >= 'A' && s <= 'I' ? 1 << (s - 'A') : 0);
      gives.push_back(s >= 'a' && s <= 'i' ? 1 << (s - 'a') : 0);
      if (s == '*') start = cell;
      every |= gives[cell];
    }
  }
};

int collectKeys(const vector<string>& maze) {
  const Cellar cellar(maze);
  vector<bool> seen(cellar.near.size() * 512, false);
  seen[cellar.start * 512] = true;               //@ begin
  vector<pair<int, int>> ring = {{cellar.start, 0}};    //@ begin
  for (int steps = 0; !ring.empty(); steps++) {
    vector<pair<int, int>> later;
    for (const auto& [cell, keys] : ring) {      //@ take
      if (keys == cellar.every) return steps;    //@ done
      for (int there : cellar.near[cell]) {
        if (cellar.need[there] & ~keys) {
          continue;                              //@ shut
        }
        const int mine = keys | cellar.gives[there];    //@ pick
        if (seen[there * 512 + mine]) continue;
        seen[there * 512 + mine] = true;         //@ go
        later.push_back({there, mine});          //@ go
      }
    }
    ring = later;
  }
  return -1;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Remembers the cell, not the keys', js: changed({ mark: 'there * 512' }) },
    { name: 'Walks through every door', js: changed({ shut: 'false' }) },
    { name: 'Collects the keys from a to i', js: legs('[...dist.keys()].find((x) => gives[x] && gives[x] === (all & ~keys & -(all & ~keys))) ?? -1').replace('steps += dist.get(next)', 'if (next < 0) return -1; steps += dist.get(next)') },
    { name: 'Goes to the nearest key', js: legs('open[0]') },
    { name: 'Wants a key for every door', js: changed({ goal: 'need.reduce((a, b) => a | b, 0)' }) },
  ],
  mistakes: [
    { title: 'A cell is ticked off for good', text: 'In a usual maze nobody needs a cell twice. Here the way back with a new key is often the whole point. Tick off the cell together with the keys.', wrong: 'Remembers the cell, not the keys', shows: { maze: ['a*Ab'] } },
    { title: 'The nearest key first', text: 'The nearest key can lead away from the others, and the steps back cost more than was saved. Let the search go to all keys at once instead of choosing.', wrong: 'Goes to the nearest key', shows: { maze: ['c.b.*..a'] } },
    { title: 'Counting doors instead of keys', text: 'What he needs is given by the small letters. A door without a key in the maze must not keep the search waiting, and a key without a door has to be fetched all the same.', wrong: 'Wants a key for every door', shows: { maze: ['*a'] } },
    { title: 'A list of keys as part of the state', text: 'If a and b in the pocket count as something else than b and a, there are nearly a million bunches instead of 512. As a number with one bit for each key both are the same.' },
  ],
  questions: [
    { q: 'Could I do without the floors and count the ways between the keys only?', a: 'Yes. Make each pair of key and bunch a point and find the distances with one search each. With few keys in a large maze that saves memory, because most cells are then looked at for a few bunches only.' },
    { q: 'What if a key breaks after one door?', a: 'Then it matters which doors are open already. The state needs the open doors besides the keys, and the number of floors grows with them.' },
    { q: 'What if he has to return to the start in the end?', a: 'Go on until a pair turns up with all keys and the start cell. Nothing else changes.' },
    { q: 'How many keys would still work?', a: 'Each key doubles the number of floors. With 900 cells and 15 keys there are about 29 million pairs, which the compiled languages do in a few seconds. 30 keys would be a trillion.' },
  ],
  related: ['shortest-way-through-a-maze', 'visit-all-points-with-few-steps', 'push-a-crate-to-its-place', 'fewest-walls-to-break', 'measure-with-two-jugs'],
}
