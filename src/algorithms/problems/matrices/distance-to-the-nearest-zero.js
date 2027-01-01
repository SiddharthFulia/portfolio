const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: [...rows[0]].map((_, c) => c) })
const placesOf = (rows, fits) => rows.flatMap((row, r) => [...row].flatMap((x, c) => (fits(x, r, c) ? [[r, c]] : [])))
const socketsOf = (hall) => placesOf(hall, (x) => x === '0')
const apart = ([a, b], [r, c]) => Math.abs(a - r) + Math.abs(b - c)
const same = ([a, b], [r, c]) => a === r && b === c
const num = (x) => (x === Infinity ? '∞' : x)
const every = (n) => (n === 1 ? 'the socket' : n === 2 ? 'both sockets' : `all ${n} sockets`)

export default {
  rank: 568,
  title: 'Distance to the nearest zero',
  known: ['distance transform'],
  also: ['01 matrix', 'nearest zero in a binary matrix', 'taxicab distance transform'],
  level: 'medium',
  sections: ['dp-grids'],
  tags: ['dynamic programming', 'breadth-first search', 'matrix', 'queue'],
  topics: ['graph-traversal', 'queues'],
  about: 'A hall has desks and floor sockets. For every place in the hall, how long is the cable to the nearest socket?',

  task: [
    'The floor of a large hall is divided into squares. In the plan `hall`, a `0` is a square with a socket in the floor and a `1` is a square with a desk.',
    'Every desk needs a cable. Cables are laid along the rows and columns, never slanted, and they may run under other desks. So a cable is as long as the rows plus the columns that lie between desk and socket.',
    'Return a grid of the same shape with the length of the shortest cable for every square. A square with a socket gets a 0. There is at least one socket.',
  ],
  call: {
    name: 'cableLengths',
    takes: { hall: { type: 'string[]', label: 'Rows of the hall', least: 1, upTo: 150, most: 6 } },
    gives: 'int[][]',
    valid({ hall }) {
      if (!hall[0].length || hall.some((row) => row.length !== hall[0].length)) return 'Hall: all rows need the same number of squares, at least one.'
      if (hall[0].length > 150) return 'Hall: at most 150 squares in a row.'
      if (hall.some((row) => /[^01]/.test(row))) return 'Hall: use 0 for a socket and 1 for a desk.'
      if (!hall.join('').includes('0')) return 'Hall: there has to be at least one socket, a 0.'
    },
  },
  examples: [
    { in: { hall: ['1101', '1111', '1111', '0111'] }, out: [[2, 1, 0, 1], [2, 2, 1, 2], [1, 2, 2, 3], [0, 1, 2, 3]], why: 'The desk in row 1, column 1 is 1 row and 1 column away from the socket at the top, so it needs 2. To the socket at the lower left it would be 2 + 1 = 3.' },
    { in: { hall: ['111', '101', '111'] }, out: [[2, 1, 2], [1, 0, 1], [2, 1, 2]], why: 'The desks at the corners touch the socket square only at a point. Their cable goes around the corner and needs 2.' },
    { in: { hall: ['11101'] }, out: [[3, 2, 1, 0, 1]], why: 'In a single row only the columns count.' },
  ],
  limits: [
    { is: '1 to 150 rows and 1 to 150 columns', so: 'That is up to 22,500 squares. If half of them are sockets, comparing each desk with each socket takes more than 100 million looks.' },
    { is: 'At least one socket, and nothing in the way', so: 'So every square gets a number, and it depends only on how many rows and columns lie in between.', met: ({ hall }) => socketsOf(hall).length === 1 },
  ],
  hints: [
    'Suppose the square above you knows its shortest cable. What does that tell you about your own?',
    'Your shortest cable starts with a step to one of the four neighbours. The trouble is that you cannot ask all four before they know their own number.',
    'Go through the grid twice. In the first pass ask only the two neighbours you have passed already. Which sockets are still missing after that, and which pass would find them?',
  ],
  asks: {
    views: { hall: { type: 'grid', label: '0 = socket, 1 = desk' }, out: { type: 'grid', label: 'wanted: length of the cable' } },
    *steps({ hall }) {
      const rows = hall.map((row) => [...row]), sockets = socketsOf(hall), all = placesOf(hall, () => true), out = rows.map((row, r) => row.map((_, c) => Math.min(...sockets.map((s) => apart(s, [r, c])))))
      const some = (list) => out.map((row, r) => row.map((x, c) => (list.some((p) => same(p, [r, c])) ? x : '')))
      const draw = (say, plan, list, tone = {}) => ({ say, hall: { ...named(rows), ...plan }, out: { ...named(some(list)), tone } })
      yield draw('The plan of a hall. Two squares have a socket in the floor, all others have a desk.', { tone: { good: sockets } }, [])
      yield draw('The desk in row 1, column 1: its cable goes 1 square to the right and 1 up. Its length is 2.', { tone: { now: [[1, 1]], pair: [[1, 2]], good: [[0, 2]] }, arrows: [[[1, 1], [1, 2]], [[1, 2], [0, 2]]] }, [[1, 1]], { now: [[1, 1]] })
      yield draw('Slanted across the corner it would be shorter, but cables run along rows and columns only.', { tone: { now: [[1, 1]], bad: [[0, 2]] }, arrows: [[[1, 1], [0, 2]]] }, [[1, 1]])
      yield draw('The other socket is 2 rows and 1 column away. That makes 3, so it does not count for this desk.', { tone: { now: [[1, 1]], bad: [[3, 0]] }, arrows: [[[1, 1], [3, 1]], [[3, 1], [3, 0]]] }, [[1, 1]])
      yield draw('Asked for is this number for every square. The sockets themselves get a 0.', { tone: { good: sockets } }, all, { good: all })
    },
  },
  cases: [
    { name: 'Only a socket', in: { hall: ['0'] } },
    { name: 'Only sockets', in: { hall: ['000', '000'] } },
    { name: 'Socket at the lower right', in: { hall: ['1111', '1111', '1110'] } },
    { name: 'Socket at the upper right', in: { hall: ['11110', '11111', '11111'] } },
    { name: 'Socket at the lower left', in: { hall: ['1111', '1111', '1111', '0111'] } },
    { name: 'Sockets in two corners', in: { hall: ['01111', '11111', '11110'] } },
    { name: 'A single column', in: { hall: ['1', '1', '0', '1', '1', '1', '0'] } },
    { name: 'A desk between four sockets', in: { hall: ['101', '010', '101'] } },
    { name: 'A long way around both corners', in: { hall: ['111111', '111111', '110111', '111111', '111110'] } },
    { name: 'Sockets along the upper edge', in: { hall: ['0000', '1111', '1111'] } },
  ],
  large: [40, 150],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(2, 6), full = r.pick(n ? [0.002, 0.02, 0.2] : [0.08, 0.15, 0.3]), y = r.int(0, rows - 1), x = r.int(0, cols - 1)
    return { hall: r.list(rows, (a) => r.list(cols, (b) => ((a === y && b === x) || r.chance(full) ? '0' : '1')).join('')) }
  },
  worst: (n) => ({ hall: range(n).map((r) => (r < n / 2 ? '1' : '0').repeat(n)) }),

  approaches: [
    {
      id: 'compare-with-every-socket',
      name: 'Compare every desk with every socket',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns: there can be about as many sockets as desks, and every pair of the two is looked at. The list of sockets needs the memory.',
      idea: [
        'First write down where the sockets are. Then take one square after the other and work out its distance to each socket: the difference of the rows plus the difference of the columns. Keep the smallest.',
      ],
      right: 'The cable to a given socket cannot be shorter than rows plus columns, and since nothing is in the way it need not be longer. All sockets are tried, so the nearest one is among them.',
      use: 'For small grids or very few sockets. With many sockets neighbouring desks go through the same long list, although their numbers differ by 1 at most.',
      views: { grid: { type: 'grid', label: 'length of the cable, 0 = socket' } },
      *steps({ hall }) {
        const sockets = socketsOf(hall), out = hall.map((row) => [...row].map(() => ''))
        sockets.forEach(([r, c]) => { out[r][c] = 0 })
        const draw = (at, say, vars, tone, arrows) => ({ at, say, vars, grid: { ...named(out), tone, ...(arrows ? { arrows } : {}) } })
        yield draw('list', `Write down the places of the sockets first. There ${sockets.length === 1 ? 'is 1' : `are ${sockets.length}`}.`, { sockets: sockets.length }, { good: sockets })
        for (const p of placesOf(hall, (x) => x === '1')) {
          const far = sockets.map((s) => apart(s, p)), best = Math.min(...far), i = far.indexOf(best), s = sockets[i]
          out[p[0]][p[1]] = best
          yield draw(['measure', 'keep'], `${cell(p)[0].toUpperCase()}${cell(p).slice(1)}: ${sockets.length === 1 ? `the socket is ${best} away.` : `the distances are ${far.length > 6 ? `${far.slice(0, 6).join(', ')} and so on` : far.join(', ').replace(/, (?=[^,]*$)/, ' and ')}. The smallest is ${best}.`}`, { best }, { now: [p], good: [s], pair: sockets.filter((q) => q !== s) }, p[0] === s[0] || p[1] === s[1] ? [[p, s]] : [[p, [p[0], s[1]]], [[p[0], s[1]], s]])
        }
        yield draw('end', `Every square is filled in. Each desk was compared with ${every(sockets.length)}.`, {}, { good: placesOf(hall, () => true) })
        return out
      },
      code: {
        python: `
def cable_lengths(hall):
    rows, cols = len(hall), len(hall[0])
    sockets = [(r, c) for r in range(rows)               #@ list
               for c in range(cols) if hall[r][c] == "0"]    #@ list
    out = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            best = rows + cols
            for a, b in sockets:
                away = abs(a - r) + abs(b - c)           #@ measure
                if away < best:
                    best = away                          #@ keep
            out[r][c] = best
    return out                                           #@ end
`,
        js: `
function cableLengths(hall) {
  const rows = hall.length, cols = hall[0].length;
  const sockets = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (hall[r][c] === "0") sockets.push([r, c]);      //@ list
    }
  }
  const out = hall.map(() => Array(cols).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let best = rows + cols;
      for (const [a, b] of sockets) {
        const away = (a > r ? a - r : r - a) + (b > c ? b - c : c - b);   //@ measure
        if (away < best) best = away;                    //@ keep
      }
      out[r][c] = best;
    }
  }
  return out;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] cableLengths(String[] hall) {
    int rows = hall.length, cols = hall[0].length();
    List<int[]> sockets = new ArrayList<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (hall[r].charAt(c) == '0') sockets.add(new int[] {r, c});   //@ list
      }
    }
    int[][] out = new int[rows][cols];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int best = rows + cols;
        for (int[] s : sockets) {
          int away = Math.abs(s[0] - r) + Math.abs(s[1] - c);   //@ measure
          if (away < best) best = away;                  //@ keep
        }
        out[r][c] = best;
      }
    }
    return out;                                          //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> cableLengths(const vector<string>& hall) {
  int rows = hall.size(), cols = hall[0].size();
  vector<pair<int, int>> sockets;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (hall[r][c] == '0') sockets.push_back({r, c});   //@ list
    }
  }
  vector<vector<int>> out(rows, vector<int>(cols));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int best = rows + cols;
      for (auto [a, b] : sockets) {
        int away = abs(a - r) + abs(b - c);              //@ measure
        if (away < best) best = away;                    //@ keep
      }
      out[r][c] = best;
    }
  }
  return out;                                            //@ end
}
`,
      },
    },
    {
      id: 'rings-around-the-sockets',
      name: 'Draw rings around all sockets at once',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every square enters the queue once and looks at its four neighbours once.',
      idea: [
        'Turn the question around. Do not let the desks look for sockets, let the sockets reach out for the desks. All squares next to a socket have distance 1. Their neighbours that have no number yet have distance 2, and so on.',
        'A queue keeps the order: it begins with all sockets. Take the first square, give its neighbours without a number one more than its own, and put them at the end. The page “Minutes until all are reached” explains this way in detail.',
      ],
      right: 'The queue hands out all squares of distance 0, then all of distance 1, then all of distance 2. So a square gets its number from the first ring that touches it, and an earlier ring would have touched it if it were nearer.',
      use: 'The way to take as soon as something can stand in the way, such as walls. It never measures through a wall, because it only goes from neighbour to neighbour.',
      views: { grid: { type: 'grid', label: 'distance, ring by ring' }, queue: { type: 'queue', label: 'queue: row,column of the last ring' } },
      *steps({ hall }) {
        const out = hall.map((row) => [...row].map((x) => (x === '0' ? 0 : '')))
        let ring = socketsOf(hall), d = 0
        const done = [], draw = (at, say, tone) => ({ at, say, vars: { ring: d }, grid: { ...named(out), tone }, queue: { cells: ring.map((p) => p.join()) } })
        yield draw('begin', `Ring 0: ${every(ring.length)} ${ring.length === 1 ? 'goes' : 'go'} into the queue.`, { now: ring })
        for (;;) {
          const next = []
          for (const [r, c] of ring) for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) if (out[y]?.[x] === '') { out[y][x] = d + 1; next.push([y, x]) }
          done.push(...ring)
          if (!next.length) break
          ring = next; d++
          yield draw('spread', `Ring ${d}: ${next.length === 1 ? 'one square without a number lies' : `${next.length} squares without a number lie`} next to ring ${d - 1}. ${next.length === 1 ? 'It gets' : 'They get'} a ${d}.`, { kept: [...done], now: next })
        }
        ring = []
        yield draw('end', 'No square without a number is left, and the queue runs empty.', { good: done })
        return out
      },
      code: {
        python: `
from collections import deque

def cable_lengths(hall):
    rows, cols = len(hall), len(hall[0])
    out = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if hall[r][c] == "0":
                out[r][c] = 0                            #@ begin
                queue.append((r, c))                     #@ begin
    while queue:
        r, c = queue.popleft()
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and out[y][x] < 0:
                out[y][x] = out[r][c] + 1                #@ spread
                queue.append((y, x))                     #@ spread
    return out                                           #@ end
`,
        js: `
function cableLengths(hall) {
  const rows = hall.length, cols = hall[0].length;
  const out = hall.map(() => Array(cols).fill(-1));
  const queue = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (hall[r][c] === "0") {
        out[r][c] = 0;                                   //@ begin
        queue.push([r, c]);                              //@ begin
      }
    }
  }
  for (const [r, c] of queue) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < 0 || y === rows || x < 0 || x === cols || out[y][x] >= 0) continue;
      out[y][x] = out[r][c] + 1;                         //@ spread
      queue.push([y, x]);                                //@ spread
    }
  }
  return out;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int[][] cableLengths(String[] hall) {
    int rows = hall.length, cols = hall[0].length();
    int[][] out = new int[rows][cols];
    Queue<int[]> queue = new ArrayDeque<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        out[r][c] = hall[r].charAt(c) == '0' ? 0 : -1;   //@ begin
        if (out[r][c] == 0) queue.add(new int[] {r, c});   //@ begin
      }
    }
    while (!queue.isEmpty()) {
      int[] at = queue.remove();
      for (int[] d : AROUND) {
        int y = at[0] + d[0], x = at[1] + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols || out[y][x] >= 0) continue;
        out[y][x] = out[at[0]][at[1]] + 1;               //@ spread
        queue.add(new int[] {y, x});                     //@ spread
      }
    }
    return out;                                          //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> cableLengths(const vector<string>& hall) {
  int rows = hall.size(), cols = hall[0].size();
  vector<vector<int>> out(rows, vector<int>(cols, -1));
  queue<pair<int, int>> waiting;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (hall[r][c] != '0') continue;
      out[r][c] = 0;                                     //@ begin
      waiting.push({r, c});                              //@ begin
    }
  }
  while (!waiting.empty()) {
    auto [r, c] = waiting.front();
    waiting.pop();
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols || out[y][x] >= 0) continue;
      out[y][x] = out[r][c] + 1;                         //@ spread
      waiting.push({y, x});                              //@ spread
    }
  }
  return out;                                            //@ end
}
`,
      },
    },
    {
      id: 'two-sweeps',
      name: 'Two sweeps, from both corners',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Two passes over the grid, with two looks per square in each. Nothing is stored besides the answer itself.',
      idea: [
        'If the square above needs a cable of length 4, you need at most 5: one step up and then the same way. The same is true for each neighbour. So your number is the smallest number around you plus 1. But whom can you ask when nobody knows their number yet?',
        'Go through the grid from the upper left to the lower right. Then the squares above and on the left are done before you, so ask these two. After this sweep everybody knows the sockets that lie above, to the left, or both.',
        'Now go back, from the lower right to the upper left, and ask the squares below and on the right. If one of them plus 1 is less than your own number, take that.',
      ],
      right: [
        'A shortest cable can always be laid with at most one corner. If the socket is above and to the left, or below and to the right, one single sweep carries its number along such a cable.',
        'If it is above and to the right, go along your row until you stand under the socket. The square there got its number straight from above in the first sweep. The second sweep brings it along the row to you. A socket below and to the left comes the same way: to the right first, then up. So all four directions are covered.',
      ],
      use: 'When nothing stands in the way and the grid is large. No queue, no list of sockets, and the memory is read in order. With walls the proof breaks down, then take the rings.',
      views: { grid: { type: 'grid', label: 'best length known so far' } },
      *steps({ hall }) {
        const rows = hall.length, cols = hall[0].length, sockets = socketsOf(hall), out = hall.map((row) => [...row].map((x) => (x === '0' ? 0 : Infinity))), seen = []
        const draw = (at, say, vars, tone, arrows) => ({ at, say, vars, grid: { ...named(out), tone, ...(arrows ? { arrows } : {}) } })
        yield draw('begin', 'Sockets have a 0. All other squares know nothing yet, which is written as ∞.', { sweep: 1 }, { good: sockets })
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (out[r][c]) {
            const above = out[r - 1]?.[c], left = out[r][c - 1], ask = [r ? [r - 1, c] : null, c ? [r, c - 1] : null].filter(Boolean), least = Math.min(above ?? Infinity, left ?? Infinity)
            out[r][c] = least + 1
            const who = [r ? `above is ${num(above)}` : 'nothing is above', c ? `on the left is ${num(left)}` : 'nothing is on the left'].join(', ')
            yield draw('down', `${who[0].toUpperCase()}${who.slice(1)}. ${least === Infinity ? 'No socket lies that way, so it stays ∞.' : `${ask.length > 1 ? 'The smaller one plus 1' : 'Plus 1 that'} is ${least + 1}.`}`, { sweep: 1, r, c }, { kept: [...seen], pair: ask, now: [[r, c]] })
          }
          seen.push([r, c])
        }
        const corner = placesOf(hall, () => true).map((p) => [p, sockets.find((s) => s[0] < p[0] && s[1] > p[1] && apart(s, p) < out[p[0]][p[1]] && sockets.every((q) => apart(s, p) <= apart(q, p)))]).find(([, s]) => s)
        if (corner) {
          const [p, s] = corner, turn = [p[0], s[1]]
          yield draw('up', `${cell(p)[0].toUpperCase()}${cell(p).slice(1)} does not know the socket at the upper right yet. But ${cell(turn)} lies straight below that socket and says ${num(out[turn[0]][turn[1]])}. It can pass this on.`, { sweep: 2 }, { now: [p], pair: [turn], good: [s] }, [[s, turn], [turn, p]])
        } else yield draw('up', 'The first sweep is over. Sockets below or to the right are not known yet, so now go back and ask the other two neighbours.', { sweep: 2 }, {})
        seen.length = 0
        for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) {
          if (out[r][c]) {
            const below = out[r + 1]?.[c], right = out[r][c + 1], ask = [r + 1 < rows ? [r + 1, c] : null, c + 1 < cols ? [r, c + 1] : null].filter(Boolean), own = out[r][c], other = Math.min(below ?? Infinity, right ?? Infinity) + 1
            out[r][c] = Math.min(own, other)
            const who = [r + 1 < rows ? `below is ${num(below)}` : 'nothing is below', c + 1 < cols ? `on the right is ${num(right)}` : 'nothing is on the right'].join(', ')
            yield draw('up', `${who[0].toUpperCase()}${who.slice(1)}. ${other < own ? `That makes ${other}, less than ${num(own)}, so take it.` : other === Infinity ? `The ${num(own)} stays.` : `That makes ${other}, and the ${num(own)} is no worse. It stays.`}`, { sweep: 2, r, c }, { kept: [...seen], pair: ask, [other < own ? 'good' : 'now']: [[r, c]] })
          }
          seen.push([r, c])
        }
        yield draw('end', 'Both sweeps are done. Every square was visited twice, however many sockets there are.', {}, { good: placesOf(hall, () => true) })
        return out
      },
      code: {
        python: `
def cable_lengths(hall):
    rows, cols = len(hall), len(hall[0])
    far = rows + cols                    # longer than any cable
    out = [[0 if x == "0" else far for x in row] for row in hall]   #@ begin
    for r in range(rows):
        for c in range(cols):
            if r > 0:                                               #@ down
                out[r][c] = min(out[r][c], out[r - 1][c] + 1)       #@ down
            if c > 0:                                               #@ down
                out[r][c] = min(out[r][c], out[r][c - 1] + 1)       #@ down
    for r in range(rows - 1, -1, -1):
        for c in range(cols - 1, -1, -1):
            if r + 1 < rows:                                        #@ up
                out[r][c] = min(out[r][c], out[r + 1][c] + 1)       #@ up
            if c + 1 < cols:                                        #@ up
                out[r][c] = min(out[r][c], out[r][c + 1] + 1)       #@ up
    return out                                                      #@ end
`,
        js: `
function cableLengths(hall) {
  const rows = hall.length, cols = hall[0].length;
  const far = rows + cols;               // longer than any cable
  const out = hall.map((row) => [...row].map((x) => (x === "0" ? 0 : far)));   //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r > 0) out[r][c] = Math.min(out[r][c], out[r - 1][c] + 1);   //@ down
      if (c > 0) out[r][c] = Math.min(out[r][c], out[r][c - 1] + 1);   //@ down
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      if (r + 1 < rows) out[r][c] = Math.min(out[r][c], out[r + 1][c] + 1);   //@ up
      if (c + 1 < cols) out[r][c] = Math.min(out[r][c], out[r][c + 1] + 1);   //@ up
    }
  }
  return out;                                                       //@ end
}
`,
        java: `
class Solution {
  static int[][] cableLengths(String[] hall) {
    int rows = hall.length, cols = hall[0].length();
    int far = rows + cols;               // longer than any cable
    int[][] out = new int[rows][cols];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        out[r][c] = hall[r].charAt(c) == '0' ? 0 : far;               //@ begin
        if (r > 0) out[r][c] = Math.min(out[r][c], out[r - 1][c] + 1);   //@ down
        if (c > 0) out[r][c] = Math.min(out[r][c], out[r][c - 1] + 1);   //@ down
      }
    }
    for (int r = rows - 1; r >= 0; r--) {
      for (int c = cols - 1; c >= 0; c--) {
        if (r + 1 < rows) out[r][c] = Math.min(out[r][c], out[r + 1][c] + 1);   //@ up
        if (c + 1 < cols) out[r][c] = Math.min(out[r][c], out[r][c + 1] + 1);   //@ up
      }
    }
    return out;                                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> cableLengths(const vector<string>& hall) {
  int rows = hall.size(), cols = hall[0].size();
  int far = rows + cols;                 // longer than any cable
  vector<vector<int>> out(rows, vector<int>(cols, far));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (hall[r][c] == '0') out[r][c] = 0;                         //@ begin
      if (r > 0) out[r][c] = min(out[r][c], out[r - 1][c] + 1);     //@ down
      if (c > 0) out[r][c] = min(out[r][c], out[r][c - 1] + 1);     //@ down
    }
  }
  for (int r = rows - 1; r >= 0; r--) {
    for (int c = cols - 1; c >= 0; c--) {
      if (r + 1 < rows) out[r][c] = min(out[r][c], out[r + 1][c] + 1);   //@ up
      if (c + 1 < cols) out[r][c] = min(out[r][c], out[r][c + 1] + 1);   //@ up
    }
  }
  return out;                                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops after the first sweep',
      js: `
function cableLengths(hall) {
  const rows = hall.length, cols = hall[0].length;
  const out = hall.map((row) => [...row].map((x) => (x === "0" ? 0 : rows + cols)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r > 0) out[r][c] = Math.min(out[r][c], out[r - 1][c] + 1);
      if (c > 0) out[r][c] = Math.min(out[r][c], out[r][c - 1] + 1);
    }
  }
  return out;
}
`,
    },
    {
      name: 'Counts a slanted step as one',
      js: `
function cableLengths(hall) {
  const sockets = [];
  hall.forEach((row, r) => [...row].forEach((x, c) => { if (x === "0") sockets.push([r, c]); }));
  return hall.map((row, r) => [...row].map((_, c) => {
    let best = Infinity;
    for (const [a, b] of sockets) best = Math.min(best, Math.max(Math.abs(a - r), Math.abs(b - c)));
    return best;
  }));
}
`,
    },
    {
      name: 'Asks all four neighbours in a single sweep',
      js: `
function cableLengths(hall) {
  const rows = hall.length, cols = hall[0].length;
  const out = hall.map((row) => [...row].map((x) => (x === "0" ? 0 : rows + cols)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y >= 0 && y < rows && x >= 0 && x < cols) out[r][c] = Math.min(out[r][c], out[y][x] + 1);
      }
    }
  }
  return out;
}
`,
    },
    {
      name: 'Looks only along the own row and column',
      js: `
function cableLengths(hall) {
  const rows = hall.length, cols = hall[0].length;
  return hall.map((row, r) => [...row].map((_, c) => {
    let best = rows + cols;
    for (let y = 0; y < rows; y++) if (hall[y][c] === "0") best = Math.min(best, Math.abs(y - r));
    for (let x = 0; x < cols; x++) if (row[x] === "0") best = Math.min(best, Math.abs(x - c));
    return best;
  }));
}
`,
    },
  ],
  mistakes: [
    { title: 'Being content with one sweep', text: 'The first sweep knows only sockets above and to the left. A desk whose nearest socket lies below or to the right keeps a number that is far too large.', wrong: 'Stops after the first sweep', shows: { hall: ['110'] } },
    { title: 'Asking everybody at once', text: 'Asking all four neighbours in one sweep looks thorough, but the ones below and on the right do not know their own number yet. They get it later, and nobody comes back to ask again. A second sweep that also runs from the upper left has the same fault: both of its loops have to count down.', wrong: 'Asks all four neighbours in a single sweep', shows: { hall: ['1110'] } },
    { title: 'Searching only straight ahead', text: 'The nearest socket need not be in your own row or column. Many cables have a corner, and that is why the numbers are handed on from square to square.', wrong: 'Looks only along the own row and column', shows: { hall: ['011', '111'] } },
    { title: 'Measuring across the corner', text: 'Rows and columns are added, because the cable has to go along both. Taking the larger one of the two counts slanted steps.', wrong: 'Counts a slanted step as one', shows: { hall: ['01', '11'] } },
    { title: 'Adding 1 to the largest number of the type', text: 'In Java the largest int plus 1 is a large negative number, and that would win every comparison. In C++ the result is not defined at all. Take a number that is only a little too large, such as rows plus columns.' },
  ],
  questions: [
    { q: 'Why are two sweeps enough, and not four?', a: 'There are four directions from which a socket can come, but each sweep serves more than one. The first carries numbers down and to the right, the second up and to the left. A socket at the upper right is brought down by the first sweep and to the left by the second.' },
    { q: 'Do the two sweeps work with walls?', a: 'No. With walls a shortest way can wind up and down several times, and each turn may need another sweep. Then go in rings from all sockets at once, which costs the same.' },
    { q: 'What is a distance transform?', a: 'The picture you get when each point of a black and white image is replaced by its distance to the nearest black point. It is used to find the middle line of letters or to keep a robot away from walls. Two sweeps are the usual way to make it.' },
    { q: 'What if slanted steps are allowed?', a: 'If they count as one step, ask four neighbours per sweep instead of two: in the first one those above, on the left and at the two upper corners, in the second one the other four.' },
    { q: 'How do I find the way to the socket as well?', a: 'You need nothing more than the finished grid. From any square go to a neighbour whose number is smaller by 1, and repeat that until you stand on a 0.' },
  ],
  related: ['minutes-until-all-are-reached', 'shortest-bridge-between-two-islands', 'shortest-way-through-a-maze', 'largest-square-of-ones'],
}
