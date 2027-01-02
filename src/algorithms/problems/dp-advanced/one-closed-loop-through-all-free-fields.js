const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// Pieces of track by the sides they touch: 1 up, 2 right, 4 down, 8 left
const PIECE = { 0: '', 1: '╵', 2: '╶', 3: '└', 4: '╷', 5: '│', 6: '┌', 8: '╴', 9: '┘', 10: '─', 12: '┐' }
const SIDE = { '-1,0': 1, '0,1': 2, '1,0': 4, '0,-1': 8 }
const free = (carpet, r, c) => carpet[r]?.[c] === '.'
const tiles = (carpet) => range(0, carpet.length).flatMap((r) => range(0, carpet[0].length).filter((c) => free(carpet, r, c)).map((c) => [r, c]))
// The carpet with the track of some walks on it. A closed walk comes back to its first tile.
const floor = (carpet, walks, closed, tone = {}) => {
  const sides = carpet.map((row) => [...row].map(() => 0))
  for (const walk of walks) for (const [i, [r, c]] of walk.entries()) for (const next of [walk[i + 1] ?? (closed ? walk[0] : undefined), walk[i - 1] ?? (closed ? walk.at(-1) : undefined)]) if (next) sides[r][c] |= SIDE[[next[0] - r, next[1] - c]]
  return { rows: carpet.map((row, r) => [...row].map((x, c) => (x === '.' ? PIECE[sides[r][c]] : '#'))), tone: { gone: closedTiles(carpet), ...tone } }
}
const closedTiles = (carpet) => carpet.flatMap((row, r) => [...row].flatMap((x, c) => (x === '.' ? [] : [[r, c]])))
// Walks from the first free tile, one after the other: those that come back, and the dead ends
function* walks(carpet) {
  const all = tiles(carpet), [start] = all, seen = new Set([`${start}`]), path = [start]
  const go = function* ([r, c]) {
    let on = false
    for (const next of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) {
      if (`${next}` === `${start}` && path.length === all.length) { on = true; yield { path: [...path], back: true } } else if (free(carpet, ...next) && !seen.has(`${next}`)) {
        on = true
        seen.add(`${next}`); path.push(next)
        yield* go(next)
        path.pop(); seen.delete(`${next}`)
      }
    }
    if (!on) yield { path: [...path], back: false }
  }
  yield* go(start)
}
// The table of borders, tile by tile. Each border remembers one way to get there, `codes` and `sides` of every tile so far,
// and of several ways the one on which more different things happen.
const kinds = (x) => new Set(x.what).size
const sweep = (carpet) => {
  const rows = carpet.length, cols = carpet[0].length, last = `${tiles(carpet).at(-1)}`, seen = []
  let ways = new Map([[0, { n: 1, codes: [], sides: [], what: [] }]]), found = { n: 0 }
  for (const r of range(0, rows)) {
    ways = new Map([...ways].map(([border, x]) => [border << 2, x]))
    for (const c of range(0, cols)) {
      const next = new Map(), low = 2 * c
      const put = (border, x, side, what) => { const old = next.get(border); if (!old || kinds(x) > kinds(old)) next.set(border, { n: x.n + (old?.n ?? 0), codes: [...x.codes, border], sides: [...x.sides, side], what: [...x.what, what] }); else old.n += x.n }
      for (const [border, x] of ways) {
        const left = (border >> low) & 3, up = (border >> (low + 2)) & 3, came = (left && 8) | (up && 1), down = free(carpet, r + 1, c), right = free(carpet, r, c + 1)
        let rest = border & ~(15 << low)
        if (!free(carpet, r, c)) { if (!left && !up) put(border, x, 0, 'wall') } else if (!left && !up) { if (down && right) put(rest | (9 << low), x, 6, 'open') } else if (!left || !up) {
          if (down) put(rest | ((left | up) << low), x, came | 4, 'down')
          if (right) put(rest | ((left | up) << (low + 2)), x, came | 2, 'right')
        } else if (left === 1 && up === 2) { if (`${[r, c]}` === last && !rest) found = found.n && kinds(x) <= kinds(found) ? { ...found, n: found.n + x.n } : { n: found.n + x.n, codes: [...x.codes, 0], sides: [...x.sides, 9], what: [...x.what, 'close'] } } else {
          if (left === up) {
            const step = left === 1 ? 2 : -2
            let at = left === 1 ? low + 2 : low, depth = 1
            while (depth) { at += step; const end = (border >> at) & 3; depth += end === left ? 1 : end ? -1 : 0 }
            rest ^= 3 << at
          }
          put(rest, x, 9, left === up ? 'turn' : 'join')
        }
      }
      ways = next
      seen.push(ways)
    }
  }
  return { found, seen }
}
// The quick way in JavaScript. Most wrong answers are this code with one line changed.
const BRACKETS = `
function closedCircuits(carpet) {
  const rows = carpet.length, cols = carpet[0].length;
  const free = (r, c) => carpet[r]?.[c] === '.';
  let last = 0, ways = new Map([[0, 1]]), found = 0;              //@ begin
  for (let i = 0; i < rows * cols; i++) if (free(Math.floor(i / cols), i % cols)) last = i;

  function partner(border, at, step) {
    const end = (border >> at) & 3;
    for (let depth = 1; depth; ) {
      at += step;
      const other = (border >> at) & 3;
      if (other) depth += other === end ? 1 : -1;
    }
    return 3 << at;
  }

  for (let row = 0; row < rows; row++) {
    ways = new Map([...ways].map(([border, n]) => [border << 2, n]));
    for (let col = 0; col < cols; col++) {
      const low = 2 * col, after = new Map();
      const down = free(row + 1, col), right = free(row, col + 1);
      for (const [border, n] of ways) {
        const left = (border >> low) & 3, up = (border >> (low + 2)) & 3;
        const put = (key) => after.set(key, (after.get(key) ?? 0) + n);
        let rest = border & ~(15 << low);
        if (!free(row, col)) {
          if (!left && !up) put(border);           //@ wall
        } else if (!left && !up) {
          if (down && right) put(rest | (9 << low));              //@ open
        } else if (!left || !up) {
          if (down) put(rest | ((left | up) << low));             //@ down
          if (right) put(rest | ((left | up) << (low + 2)));      //@ right
        } else if (left === 1 && up === 2) {
          if (row * cols + col === last && !rest) found += n;     //@ close
        } else {
          if (left === 1 && up === 1) rest ^= partner(border, low + 2, 2);
          if (left === 2 && up === 2) rest ^= partner(border, low, -2);
          put(rest);                               //@ join
        }
      }
      ways = after;
    }
  }
  return found;                                    //@ end
}
`
const FLOOR = { type: 'grid', label: 'the carpet, # is furniture', look: 'board' }

export default {
  rank: 21022,
  title: 'One closed loop through all free fields',
  known: ['broken profile dp', 'plug dp', 'hamiltonian cycles in a grid'],
  also: ['count hamiltonian circuits on a grid with obstacles', 'connectivity profile dp with brackets', 'contour line dp'],
  level: 'very hard',
  sections: ['dp-grids', 'matrices'],
  parts: { 'dp-advanced': 'bitmask-dp', 'dp-grids': 'grid-paths', matrices: 'paths-and-distances' },
  tags: ['dynamic programming', 'bitmask', 'hash map', 'matrix'],
  topics: [],
  about: 'A toy railway shall use every free tile of the carpet for one single closed circuit. How many circuits are there?',

  task: [
    'A carpet is made of square tiles. In `carpet` each text is a row of it, `.` is a free tile and `#` one with furniture on it. A toy railway is laid out: each free tile gets exactly one piece of track, straight or curved, which connects it with two of its four neighbours. Nothing lies on the tiles with furniture.',
    'All pieces together have to form one single closed circuit. Several small circuits do not count. Return how many different circuits are possible. It makes no difference where the train starts and in which direction it runs.',
  ],
  call: {
    name: 'closedCircuits',
    takes: { carpet: { type: 'string[]', label: 'Rows of the carpet', least: 1, upTo: 10, most: 4 } },
    gives: 'long',
    valid({ carpet }) {
      if (!carpet[0].length || carpet.some((row) => row.length !== carpet[0].length)) return 'Carpet: all rows need the same number of tiles, at least one.'
      if (carpet[0].length > 10) return 'Carpet: at most 10 tiles in a row.'
      if (carpet.some((row) => /[^#.]/.test(row))) return 'Carpet: use . for a free tile and # for furniture.'
      if (!carpet.some((row) => row.includes('.'))) return 'Carpet: at least one tile has to be free.'
    },
  },
  examples: [
    { in: { carpet: ['.....', '.#...', '.#...', '.....'] }, out: 4, why: 'On the left the track has to go round the furniture. On the right there are four ways to fill the other tiles without a second circuit.' },
    { in: { carpet: ['...', '...', '...'] }, out: 0, why: 'Each step goes up, down or to the side. A closed walk needs as many steps back as forth, so the number of tiles must be even. Here it is 9.' },
    { in: { carpet: ['....', '....', '....'] }, out: 2, why: 'The track runs along the edge, and the two tiles in the middle are reached by a bulge from above or from below.' },
  ],
  limits: [
    { is: '1 to 10 rows with 1 to 10 tiles each', so: 'An empty carpet of 10 by 10 has 467,260,456,608 circuits. They cannot be counted one by one.', met: ({ carpet }) => carpet.length === 10 && carpet[0].length === 10 },
    { is: 'At least one tile is free', so: 'With one or two free tiles there is no circuit, and the answer is 0.', met: ({ carpet }) => carpet.join('').split('.').length === 2 },
    { is: 'The answer needs a 64-bit number', so: 'It is far too large for 32 bits. In JavaScript it is still exact.', met: ({ carpet }) => carpet.length === 10 && carpet.every((row) => row === '..........') },
  ],
  hints: [
    'Lay the track tile by tile, row after row. Two half-finished carpets may look quite different. What about them matters for the tiles that are still to come?',
    'Only the loose ends matter that stick out over the border between the finished and the unfinished tiles. But there is one more thing you need to know about these ends, so that no small circuit closes too early.',
    'Each loose end has a partner at the other end of its piece. The pieces never cross, so the partners are nested like brackets. What happens to the brackets when two ends meet on one tile?',
  ],
  asks: {
    views: { floor: FLOOR },
    *steps({ carpet }) {
      const all = [...walks(carpet)].filter((w) => w.back).map((w) => w.path), one = all[0], other = all.find((w) => `${w.at(-1)}` === `${one.at(-1)}` && w !== one)
      const show = (say, list, tone) => ({ say, floor: floor(carpet, list, true, tone) })
      yield show(`${tiles(carpet).length} tiles are free. Each of them gets one piece of track.`, [])
      const ring = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0], [2, 0], [1, 0]], small = [[0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [3, 3], [2, 3], [1, 3]]
      yield show('Every tile is used here, but there are two circuits. That does not count.', [ring, small], { bad: small, pair: ring })
      yield show('This is one single circuit. Running through it the other way round is the same one.', [one], { good: one })
      yield show('And this is another one.', [other], { good: other })
      yield show(`In all there are ${all.length / 2} different circuits. Return ${all.length / 2}.`, [other])
    },
  },
  hidden: [
    { name: 'Two free tiles', in: { carpet: ['..'] }, breaks: 'Going to the neighbour and straight back. That is no circuit.' },
    { name: 'A single free tile', in: { carpet: ['##', '#.'] }, breaks: 'A track that needs at least one neighbour.' },
    { name: 'The smallest circuit', in: { carpet: ['..', '..'] }, breaks: 'Counting the circuit twice, once for each direction.', catches: ['Counts both directions'] },
    { name: 'Two rings side by side', in: { carpet: ['..#..', '..#..'] }, breaks: 'Two separate circuits that use all tiles. One single circuit is not possible.', catches: ['Lets several circuits stand'] },
    { name: 'Furniture in the last corner', in: { carpet: ['....', '....', '...#', '...#'] }, breaks: 'Closing the circuit only in the last corner of the carpet. The last free tile is a different one here.', catches: ['Closes only in the last corner'] },
    { name: 'A last row full of furniture', in: { carpet: ['.....', '.....', '..#..', '..#..', '#####'] }, breaks: 'Waiting for the last row with the closing piece. Everything has to be done one row earlier.', catches: ['Closes only in the last corner', 'Lays track under the furniture'] },
    { name: 'Eight rows of four tiles', in: { carpet: ['....', '....', '....', '....', '....', '....', '....', '....'] }, breaks: 'Forgetting that the partner changes when two ends meet.', catches: ['Forgets to renew the partner'] },
    { name: 'A table in the middle', in: { carpet: ['......', '......', '..##..', '..##..', '......', '......'] }, breaks: 'Small circuits at the sides of the table.', catches: ['Lets several circuits stand', 'Lays track under the furniture'] },
    { name: 'Free but not even', size: 9, make: (r, n) => ({ carpet: Array(Math.min(n, 9)).fill('.........') }), want: () => 0, breaks: 'Trying all walks although no one can come back. 81 tiles are an odd number.', catches: ['walk-until-stuck'] },
    { name: 'Five by six, two chairs', size: 5, make: (r, n) => ({ carpet: Array.from({ length: Math.min(n, 10) }, (_, i) => (i === 2 ? '..#...' : i === 4 ? '.....#' : '......')) }), breaks: 'Partners that are not renewed when two ends meet. One chair stands in the last corner besides.', catches: ['Forgets to renew the partner', 'Lets several circuits stand', 'Closes only in the last corner'] },
    { name: 'The empty carpet', size: 10, make: (r, n) => ({ carpet: Array(Math.min(n, 10)).fill('..........') }), want: () => 467260456608, breaks: 'Laying each circuit. At a billion of them in a second this takes almost eight minutes.', catches: ['walk-until-stuck', 'Counts both directions', 'Lets several circuits stand'] },
    { name: 'Ten by ten with some furniture', size: 10, make: 'worst', breaks: 'Trying all walks. Two pieces of furniture hardly make them fewer.', catches: ['walk-until-stuck', 'Lays track under the furniture'] },
    { name: 'Long and narrow', size: 10, make: (r, n) => ({ carpet: Array(Math.min(n, 10)).fill('.....') }), breaks: 'Ten rows of five tiles. There are only 18,684 circuits, but far more walks that end somewhere.', catches: ['walk-until-stuck', 'Forgets to renew the partner'] },
    { name: 'Ten by ten, a corner cut off', size: 10, make: (r, n) => ({ carpet: Array.from({ length: Math.min(n, 10) }, (_, i) => '.'.repeat(Math.min(10, 18 - 2 * i > 10 ? 10 : 10 - 2 * Math.max(0, i - 7))).padEnd(10, '#')) }), breaks: 'Closing only in the last corner. Here the last row is much shorter than the first.', catches: ['walk-until-stuck', 'Closes only in the last corner'] },
  ],
  random(r, n = r.int(1, 4)) {
    const cols = r.int(1, 5), much = r.pick([0.8, 0.95, 1]), carpet = r.list(n, () => r.list(cols, () => (r.chance(much) ? '.' : '#')).join(''))
    return { carpet: carpet.some((row) => row.includes('.')) ? carpet : ['.'.repeat(cols)] }
  },
  worst: (n) => ({ carpet: Array.from({ length: Math.min(n, 10) }, (_, i) => (i === 3 || i === 6 ? '....#.....' : '..........')) }),

  approaches: [
    {
      id: 'walk-until-stuck',
      name: 'Walk until you are back or stuck',
      time: 'O(3ⁿ)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of free tiles. At each tile up to three directions are open. Most walks end somewhere in the middle, and even the good ones are 467 billion on an empty carpet of 10 by 10.',
      idea: [
        'Every circuit passes through the first free tile. So begin there and go on to any free neighbour that has not been used yet.',
        'When all tiles are used and the first one is next door again, the walk is a circuit. When no free neighbour is left before that, take the last step back and try another direction.',
        'Each circuit is found twice, once in each direction. So halve the number in the end.',
      ],
      right: 'A circuit is the same as a walk that begins at the first tile, uses every tile once and comes back. All such walks are tried, because at each tile every unused neighbour gets its turn. For each circuit there are exactly two of them. With two tiles there is only one such walk, to the neighbour and back, and halving makes 0 of it.',
      use: 'For up to about 30 free tiles, and to check the quicker way.',
      views: { floor: FLOOR },
      *steps({ carpet }) {
        const total = sweep(carpet).found.n
        yield { at: 'begin', say: `Every circuit passes the first free tile, row ${tiles(carpet)[0][0]}, column ${tiles(carpet)[0][1]}. So all walks begin there.`, vars: { found: 0 }, floor: floor(carpet, [], false, { now: [tiles(carpet)[0]] }) }
        let found = 0, stuck = 0, steps = 0, good = []
        for (const { path, back } of walks(carpet)) {
          if (back) {
            found++
            yield { at: 'back', say: found === 1 ? `All ${path.length} tiles are used, and the first one is next door. The walk is closed: number 1.` : `Going back a little and turning off elsewhere leads to closed walk number ${found}.`, vars: { found }, floor: floor(carpet, [path], true, { good: path }) }
          } else if (++stuck <= 3) yield { at: [], say: `${path.length === 1 ? 'The first tile has no free neighbour.' : `Stuck after ${path.length} of ${tiles(carpet).length} tiles: no unused neighbour is left.`} ${path.length === 1 ? 'Nothing can begin here.' : 'Go back and turn off earlier.'}`, vars: { found }, floor: floor(carpet, [path], false, { kept: path.slice(0, -1), bad: path.slice(-1) }) }
          if (back) good = path
          if (found >= 4 || ++steps > 20000) break
        }
        yield { at: 'end', say: total ? `In all ${2 * total} walks come back. Each circuit was walked in both directions, so there are ${total}.` : 'No walk uses all tiles and comes back. The answer is 0.', vars: {}, floor: floor(carpet, good.length ? [good] : [], true) }
        return total
      },
      code: {
        python: `
def closed_circuits(carpet):
    free = {(r, c) for r, row in enumerate(carpet) for c, x in enumerate(row) if x == '.'}
    start = min(free)
    used = {start}
    found = 0                                      #@ begin

    def walk(r, c):
        nonlocal found
        for tile in ((r, c + 1), (r + 1, c), (r, c - 1), (r - 1, c)):
            if tile == start and len(used) == len(free):
                found += 1                         #@ back
            elif tile in free and tile not in used:
                used.add(tile)
                walk(*tile)
                used.remove(tile)

    walk(*start)
    return found // 2                              #@ end
`,
        js: `
function closedCircuits(carpet) {
  const open = carpet.map((row) => [...row].map((x) => x === '.'));
  const count = open.flat().filter(Boolean).length;
  const top = open.findIndex((row) => row.includes(true)), side = open[top].indexOf(true);
  let found = 0;                                   //@ begin
  function walk(r, c, used) {
    for (const [y, x] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) {
      if (y === top && x === side && used === count) found++;     //@ back
      else if (open[y]?.[x]) {
        open[y][x] = false;
        walk(y, x, used + 1);
        open[y][x] = true;
      }
    }
  }
  open[top][side] = false;
  walk(top, side, 1);
  return Math.floor(found / 2);                    //@ end
}
`,
        java: `
class Solution {
  static boolean[][] open;
  static int count, top, side;
  static long found;

  static long closedCircuits(String[] carpet) {
    int rows = carpet.length, cols = carpet[0].length();
    open = new boolean[rows + 2][cols + 2];
    count = 0;
    found = 0;                                     //@ begin
    for (int r = rows; r >= 1; r--) {
      for (int c = cols; c >= 1; c--) {
        if (carpet[r - 1].charAt(c - 1) != '.') continue;
        open[r][c] = true;
        count++;
        top = r;
        side = c;
      }
    }
    open[top][side] = false;
    walk(top, side, 1);
    return found / 2;                              //@ end
  }

  static void walk(int r, int c, int used) {
    int[][] next = {{r, c + 1}, {r + 1, c}, {r, c - 1}, {r - 1, c}};
    for (int[] tile : next) {
      int y = tile[0], x = tile[1];
      if (y == top && x == side && used == count) found++;        //@ back
      else if (open[y][x]) {
        open[y][x] = false;
        walk(y, x, used + 1);
        open[y][x] = true;
      }
    }
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Floor {
  vector<vector<char>> open;
  int count = 0, top = 0, side = 0;
  long long found = 0;

  void walk(int r, int c, int used) {
    int next[4][2] = {{r, c + 1}, {r + 1, c}, {r, c - 1}, {r - 1, c}};
    for (auto& tile : next) {
      int y = tile[0], x = tile[1];
      if (y == top && x == side && used == count) found++;        //@ back
      else if (open[y][x]) {
        open[y][x] = 0;
        walk(y, x, used + 1);
        open[y][x] = 1;
      }
    }
  }
};

long long closedCircuits(vector<string>& carpet) {
  int rows = carpet.size(), cols = carpet[0].size();
  Floor f;                                         //@ begin
  f.open.assign(rows + 2, vector<char>(cols + 2, 0));
  for (int r = rows; r >= 1; r--) {
    for (int c = cols; c >= 1; c--) {
      if (carpet[r - 1][c - 1] != '.') continue;
      f.open[r][c] = 1;
      f.count++;
      f.top = r;
      f.side = c;
    }
  }
  f.open[f.top][f.side] = 0;
  f.walk(f.top, f.side, 1);
  return f.found / 2;                              //@ end
}
`,
      },
    },
    {
      id: 'brackets-along-the-border',
      name: 'Brackets along a border that moves on',
      time: 'O(r · c · 3ᶜ)', space: 'O(3ᶜ)',
      growth: false,
      cost: 'r and c are the numbers of rows and columns. A border has c + 1 places with three possibilities each, but only few make sense as brackets: at most 2,120 on a carpet of 10 by 10. That makes 134,000 small steps in all.',
      idea: [
        'Go tile by tile, row after row. Between the finished and the unfinished tiles runs a border with one step in it. Where the track crosses it there is a loose end. Nothing else counts for the rest, so put all ways with the same border together and keep only their number.',
        'To avoid small circuits one has to know which two ends belong to the same piece. Pieces cannot cross, so the ends are nested: write `(` for the left end of a piece and `)` for the right one. With two bits for each place a border is one number.',
        'At each tile look at the end from the left and the one from above. None: a new piece begins, `()`. One: it goes on, down or to the right. Two: they meet. After `((` and `))` the two partners belong together, and one of them changes its side. `)(` needs no change. And `()` are the ends of one piece: this closes a circuit, allowed only on the last free tile when no other end is left.',
      ],
      right: 'What can still be laid depends only on the ends at the border and on their partners. Two ways with the same border can be finished in exactly the same manners, so adding up their numbers is allowed. Each tile gets every piece that fits its two incoming ends, and none of them twice. A circuit closes only at the last free tile, and then everything belongs to it.',
      use: 'When something connected is laid on a narrow grid: circuits, paths, walls or pipes. One side has to be small, the other may be long.',
      views: { floor: FLOOR, borders: { type: 'map', label: 'loose ends at the border, and the ways' } },
      *steps({ carpet }) {
        const cols = carpet[0].length, { found, seen } = sweep(carpet)
        const text = (border) => range(0, cols + 1).map((i) => '·()'[(border >> (2 * i)) & 3]).join('')
        const follow = found.n ? found : undefined
        yield { at: 'begin', say: `Nothing is laid yet: a border without ends, 1 way.${follow ? ' The picture follows one circuit, the map counts all of them.' : ''}`, vars: {}, floor: floor(carpet, [], false), borders: { pairs: [[text(0), 1]], tone: {} } }
        for (const [i, ways] of seen.entries()) {
          const row = Math.floor(i / cols), col = i % cols, what = follow?.what[i], mine = follow?.codes[i]
          const list = [...ways].map(([border, x]) => [border, x.n]), first = what === 'close' ? [[0, found.n]] : [...list.filter(([b]) => b === mine), ...list.filter(([b]) => b !== mine)]
          const sides = follow?.sides ?? (list.length ? ways.get(list.reduce((a, b) => (b[1] > a[1] ? b : a))[0]).sides : undefined)
          if (!what && !list.length) {
            yield { at: [], say: `Row ${row}, column ${col}: no border fits any more. So there is no circuit at all.`, vars: { row, col }, floor: floor(carpet, [], false, { bad: [[row, col]] }), borders: { pairs: [], tone: {} } }
            break
          }
          const told = { wall: 'furniture. Only borders without an end here stay.', open: 'no end comes in. A new piece begins, and both its ends stay loose.', down: 'one end comes in and goes on downwards.', right: 'one end comes in and goes on to the right.', turn: 'two ends with the same bracket meet. Their partners are a pair now, and one of them turns round.', join: 'two different pieces meet, ) and (. Their partners fit already.', close: 'the last free tile. The two ends of one piece meet, and the circuit is closed.' }
          const count = list.length === 1 ? '1 border is possible.' : `${list.length} borders are possible.`
          yield {
            at: what ? { wall: 'wall', open: 'open', down: 'down', right: 'right', turn: 'join', join: 'join', close: 'close' }[what] : [],
            say: `Row ${row}, column ${col}: ${what ? told[what] : free(carpet, row, col) ? 'each border goes on in every way that fits.' : told.wall} ${what === 'close' ? '' : count}`.trim(), vars: { row, col },
            floor: { rows: carpet.map((line, r) => [...line].map((x, c) => (x !== '.' ? '#' : r * cols + c <= i && sides ? PIECE[sides[r * cols + c] ?? 0] : ''))), tone: { gone: closedTiles(carpet), now: [[row, col]], kept: tiles(carpet).filter(([r, c]) => r * cols + c < i) } },
            borders: { pairs: first.slice(0, 8).map(([b, n]) => [text(b), n]), tone: follow ? { now: [text(what === 'close' ? 0 : mine)] } : {} },
          }
          if (what === 'close') break
        }
        yield { at: 'end', say: found.n ? `${found.n === 1 ? 'One way leads' : `${found.n} ways lead`} to a closed circuit through all tiles.` : 'Nothing could be closed. The answer is 0.', vars: { found: found.n }, floor: found.n ? { rows: carpet.map((line, r) => [...line].map((x, c) => (x === '.' ? PIECE[found.sides[r * cols + c]] : '#'))), tone: { gone: closedTiles(carpet), good: tiles(carpet) } } : floor(carpet, [], false), borders: { pairs: found.n ? [[text(0), found.n]] : [], tone: found.n ? { good: [text(0)] } : {} } }
        return found.n
      },
      code: {
        python: `
def closed_circuits(carpet):
    rows, cols = len(carpet), len(carpet[0])
    free = [[x == '.' for x in row] + [False] for row in carpet] + [[False] * cols]
    last = max((r, c) for r in range(rows) for c in range(cols) if free[r][c])
    ways, found = {0: 1}, 0                        #@ begin

    def partner(border, at, step):
        end, depth = border >> at & 3, 1
        while depth:
            at += step
            other = border >> at & 3
            if other:
                depth += 1 if other == end else -1
        return 3 << at

    for row in range(rows):
        ways = {border << 2: n for border, n in ways.items()}
        for col in range(cols):
            low, after = 2 * col, {}
            for border, n in ways.items():
                left, up = border >> low & 3, border >> low + 2 & 3
                rest = border & ~(15 << low)
                fits = []
                if not free[row][col]:
                    if not left and not up:
                        fits = [border]                           #@ wall
                elif not left and not up:
                    if free[row + 1][col] and free[row][col + 1]:
                        fits = [rest | 9 << low]                  #@ open
                elif not left or not up:
                    if free[row + 1][col]:
                        fits.append(rest | (left | up) << low)    #@ down
                    if free[row][col + 1]:
                        fits.append(rest | (left | up) << low + 2)  #@ right
                elif left == 1 and up == 2:
                    if (row, col) == last and not rest:
                        found += n                                #@ close
                else:
                    if left == up == 1:
                        rest ^= partner(border, low + 2, 2)
                    elif left == up == 2:
                        rest ^= partner(border, low, -2)
                    fits = [rest]                                 #@ join
                for key in fits:
                    after[key] = after.get(key, 0) + n
            ways = after
    return found                                   #@ end
`,
        js: BRACKETS,
        java: `
import java.util.*;

class Solution {
  static String[] carpet;

  static boolean free(int r, int c) {
    return r < carpet.length && c < carpet[0].length() && carpet[r].charAt(c) == '.';
  }

  static int partner(int border, int at, int step) {
    int end = border >> at & 3, depth = 1;
    while (depth > 0) {
      at += step;
      int other = border >> at & 3;
      if (other != 0) depth += other == end ? 1 : -1;
    }
    return 3 << at;
  }

  static long closedCircuits(String[] tiles) {
    carpet = tiles;
    int rows = carpet.length, cols = carpet[0].length(), last = 0;
    for (int i = 0; i < rows * cols; i++) if (free(i / cols, i % cols)) last = i;
    Map<Integer, Long> ways = new HashMap<>(Map.of(0, 1L));       //@ begin
    long found = 0;
    for (int row = 0; row < rows; row++) {
      Map<Integer, Long> moved = new HashMap<>();
      ways.forEach((border, n) -> moved.put(border << 2, n));
      ways = moved;
      for (int col = 0; col < cols; col++) {
        int low = 2 * col;
        boolean down = free(row + 1, col), right = free(row, col + 1);
        Map<Integer, Long> after = new HashMap<>();
        for (Map.Entry<Integer, Long> way : ways.entrySet()) {
          int border = way.getKey(), left = border >> low & 3, up = border >> low + 2 & 3;
          int rest = border & ~(15 << low);
          long n = way.getValue();
          if (!free(row, col)) {
            if (left + up == 0) after.merge(border, n, Long::sum);          //@ wall
          } else if (left + up == 0) {
            if (down && right) after.merge(rest | 9 << low, n, Long::sum);  //@ open
          } else if (left == 0 || up == 0) {
            int end = left | up;
            if (down) after.merge(rest | end << low, n, Long::sum);         //@ down
            if (right) after.merge(rest | end << low + 2, n, Long::sum);    //@ right
          } else if (left == 1 && up == 2) {
            if (row * cols + col == last && rest == 0) found += n;          //@ close
          } else {
            if (left == 1 && up == 1) rest ^= partner(border, low + 2, 2);
            if (left == 2 && up == 2) rest ^= partner(border, low, -2);
            after.merge(rest, n, Long::sum);                      //@ join
          }
        }
        ways = after;
      }
    }
    return found;                                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int partner(int border, int at, int step) {
  int end = border >> at & 3, depth = 1;
  while (depth > 0) {
    at += step;
    int other = border >> at & 3;
    if (other != 0) depth += other == end ? 1 : -1;
  }
  return 3 << at;
}

long long closedCircuits(vector<string>& carpet) {
  int rows = carpet.size(), cols = carpet[0].size(), last = 0;
  auto free = [&](int r, int c) { return r < rows && c < cols && carpet[r][c] == '.'; };
  for (int i = 0; i < rows * cols; i++) if (free(i / cols, i % cols)) last = i;
  unordered_map<int, long long> ways = {{0, 1}};   //@ begin
  long long found = 0;
  for (int row = 0; row < rows; row++) {
    unordered_map<int, long long> moved;
    for (auto& [border, n] : ways) moved[border << 2] = n;
    ways = moved;
    for (int col = 0; col < cols; col++) {
      int low = 2 * col;
      bool down = free(row + 1, col), right = free(row, col + 1);
      unordered_map<int, long long> after;
      for (auto& [border, n] : ways) {
        int left = border >> low & 3, up = border >> (low + 2) & 3, end = left | up;
        int rest = border & ~(15 << low);
        if (!free(row, col)) {
          if (!end) after[border] += n;            //@ wall
        } else if (!end) {
          if (down && right) after[rest | 9 << low] += n;         //@ open
        } else if (!left || !up) {
          if (down) after[rest | end << low] += n;                //@ down
          if (right) after[rest | end << (low + 2)] += n;         //@ right
        } else if (left == 1 && up == 2) {
          if (row * cols + col == last && !rest) found += n;      //@ close
        } else {
          if (left == 1 && up == 1) rest ^= partner(border, low + 2, 2);
          if (left == 2 && up == 2) rest ^= partner(border, low, -2);
          after[rest] += n;                        //@ join
        }
      }
      ways = after;
    }
  }
  return found;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets several circuits stand',
      js: `
function closedCircuits(carpet) {
  const rows = carpet.length, cols = carpet[0].length;
  const free = (r, c) => carpet[r]?.[c] === '.';
  let ways = new Map([[0, 1]]);
  for (let row = 0; row < rows; row++) {
    ways = new Map([...ways].map(([border, n]) => [border << 1, n]));
    for (let col = 0; col < cols; col++) {
      const after = new Map(), down = free(row + 1, col), right = free(row, col + 1);
      for (const [border, n] of ways) {
        const left = (border >> col) & 1, up = (border >> (col + 1)) & 1, rest = border & ~(3 << col);
        const put = (key) => after.set(key, (after.get(key) ?? 0) + n);
        if (!free(row, col)) {
          if (!left && !up) put(border);
        } else if (left + up === 2) put(rest);
        else if (left + up === 1) {
          if (down) put(rest | (1 << col));
          if (right) put(rest | (2 << col));
        } else if (down && right) put(rest | (3 << col));
      }
      ways = after;
    }
  }
  return ways.get(0) ?? 0;
}
`,
    },
    ...[
      ['Counts both directions', ['return found;', 'return 2 * found;']],
      ['Forgets to renew the partner', ['          if (left === 1 && up === 1) rest ^= partner(border, low + 2, 2);\n          if (left === 2 && up === 2) rest ^= partner(border, low, -2);\n', '']],
      ['Closes only in the last corner', ['if (free(Math.floor(i / cols), i % cols)) last = i', 'last = i']],
      ['Lays track under the furniture', ["carpet[r]?.[c] === '.'", 'r < rows && c < cols']],
    ].map(([name, [from, to]]) => ({ name, js: BRACKETS.replace(from, to) })),
  ],
  mistakes: [
    { title: 'Small circuits in between', text: 'It is not enough that each tile has two neighbours on the track. Two rings side by side meet that rule as well. The border has to remember which ends belong together, and `()` may close only at the very end.', wrong: 'Lets several circuits stand', shows: { carpet: ['....', '....'] } },
    { title: 'Forgetting the partners', text: 'When `((` meet, two pieces become one, and two ends that were both right ends are left. The inner one is the left end of the new piece, so `)` has to become `(`. Otherwise a later meeting looks like a circuit or hides one.', wrong: 'Forgets to renew the partner', shows: { carpet: ['#....', '.....', '.....', '#....'] } },
    { title: 'Closing only in the last corner', text: 'The circuit ends on the last free tile, and that need not be the corner at the bottom right. Look for it before you begin.', wrong: 'Closes only in the last corner', shows: { carpet: ['...', '...', '..#'] } },
    { title: 'Counting each circuit twice', text: 'A walk has a direction, a circuit has none. Walking finds each one twice, laying tile by tile finds it once. Halve only where you walk.', wrong: 'Counts both directions', shows: { carpet: ['...', '...'] } },
  ],
  questions: [
    { q: 'Why can the partners be written as brackets?', a: 'Everything above the border is laid in a flat picture, where pieces do not cross. If the partner of an end lay inside another pair and its own end outside, the two pieces would have to cross. So the pairs are nested or lie side by side, just like brackets, and the side of each end is enough to find its partner.' },
    { q: 'Would group numbers for the ends do as well?', a: 'Yes. Give the two ends of a piece the same number, and number the pieces anew after each tile, so that equal borders look equal. It is easier to think of, but longer and slower. It is also what you need when more than two ends can belong together.' },
    { q: 'How many borders are there?', a: 'With 11 places there are 177,147 words made of an opening bracket, a closing one and a gap. Only 5,798 of them are balanced, and with the free neighbours checked at most 2,120 appear at the same time. That is why it is worth not laying an end that leads to furniture.' },
    { q: 'What if the track may begin and end anywhere?', a: 'Then a path is counted and not a circuit. An end of the path is a loose end without a partner, which gets a third sign, and at most two of them may exist. Or add one extra tile that is a neighbour of all others.' },
  ],
  related: ['fill-a-board-with-dominoes', 'dominoes-on-a-board-with-holes', 'shortest-round-trip-through-all-towns', 'all-ways-through-a-maze'],
}
