const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const pieces = (n) => (n === 1 ? '1 piece' : `${n || 'no'} ${n ? 'pieces' : 'piece'}`)
const squares = (n) => (n === 1 ? '1 square' : `${n} squares`)
const near = (heights, [r, c]) => [[r - 1, c], [r, c - 1], [r, c + 1], [r + 1, c]].filter(([y, x]) => heights[y]?.[x] !== undefined)
const allOf = (heights) => heights.flatMap((row, r) => row.map((_, c) => [r, c]))
// The land above a level, piece by piece
function landAbove(heights, level) {
  const seen = heights.map((row) => row.map(() => false)), out = []
  for (const [r, c] of allOf(heights)) {
    if (seen[r][c] || heights[r][c] <= level) continue
    const piece = [[r, c]]
    seen[r][c] = true
    for (const p of piece) for (const [y, x] of near(heights, p)) if (!seen[y][x] && heights[y][x] > level) { seen[y][x] = true; piece.push([y, x]) }
    out.push(piece)
  }
  return out
}
const map = (heights, tone = {}) => ({ rows: heights, top: heights[0].map((_, c) => c), left: heights.map((_, r) => r), tone })
// The valley at one level: flooded squares are faint, land is green
const valley = (heights, level) => map(heights, { gone: allOf(heights).filter(([r, c]) => heights[r][c] <= level), good: allOf(heights).filter(([r, c]) => heights[r][c] > level) })
// The levels as a table, one column each, in the order asked. `turns` says when one is answered
function table(levels, answer, tone = {}, turns) {
  const rows = [levels, ...(turns ? [turns] : []), answer]
  return { rows, top: levels.map((_, q) => name(q)), left: ['level', ...(turns ? ['turn'] : []), 'pieces'], tone: { now: (tone.now ?? []).flatMap((q) => range(0, rows.length - 1).map((r) => [r, q])), good: (tone.good ?? []).map((q) => [rows.length - 1, q]) } }
}

export default {
  rank: 628,
  title: 'Islands while the water rises',
  known: ['union-find', 'offline queries'],
  also: ['number of islands for each water level', 'connected components above a threshold', 'percolation on a grid', 'flooding a height map'],
  level: 'medium',
  tags: ['offline queries', 'union-find', 'matrix', 'sorting'],
  topics: ['dsu', 'sorting'],
  about: 'A map shows heights, and water rises over it. How many separate pieces of land are left at each of many water levels?',

  task: [
    'A valley is going to be filled behind a dam. `heights[r][c]` is the height of the square in row `r` and column `c`. When the water stands at a level, all squares that are **not higher than the level** are flooded, wherever they lie.',
    'What is left is land. Two squares of land belong to the same piece if they share a side, directly or by way of other squares of land. Corners do not connect.',
    'The list `levels` holds water levels, in any order. Return for each of them how many separate pieces of land there are, in the order of this list.',
  ],
  call: {
    name: 'piecesOfLand',
    takes: {
      heights: { type: 'int[][]', label: 'Heights, row by row', min: 0, max: 1000000, least: 1, upTo: 200, most: 5 },
      levels: { type: 'int[]', label: 'Water levels', min: 0, max: 1000000, least: 1, upTo: 1600, most: 5 },
    },
    gives: 'int[]',
    valid({ heights }) {
      const wide = heights[0].length
      if (!wide) return 'Heights: each row needs at least one square.'
      if (heights.some((row) => row.length !== wide)) return 'Heights: all rows have to be equally long.'
      if (wide > 200) return 'Heights: a row has at most 200 squares.'
    },
  },
  examples: [
    { in: { heights: [[5, 2, 7, 7, 1], [4, 3, 4, 8, 2], [1, 9, 2, 3, 6], [4, 8, 1, 5, 6]], levels: [3, 7, 2, 5] }, out: [4, 2, 1, 3], why: 'At level 2 everything that is left hangs together. At level 3 the two squares of height 3 go under, and four pieces remain. At level 7 only the hills of 8 and 9 look out of the water.' },
    { in: { heights: [[5, 1], [1, 5]], levels: [0, 1, 5] }, out: [1, 2, 0], why: 'At level 1 two squares are left that touch only at a corner, so they are two pieces. At level 5 all land is gone.' },
  ],
  limits: [
    { is: '1 to 200 rows and columns', so: 'That is up to 40,000 squares. Looking at each of them once is nothing.' },
    { is: '1 to 1,600 levels', so: 'Looking at all squares for each level makes 64 million, each with four neighbours.' },
    { is: 'Heights and levels from 0 to 1,000,000', so: 'Counting the pieces anew for every possible level would take 40 billion looks.' },
  ],
  hints: [
    'When the water rises, a piece of land can shrink, vanish or break into several. How would you notice that a piece has broken? Is there a direction in which this trouble does not come up?',
    'Play the film backwards. The water falls, and one square after the other appears. What can happen to the number of pieces when a single square appears?',
    'A new square is one more piece. Then it may join pieces that lie next to it, up to four. Take care to count only real joins: two neighbours can already belong to the same piece.',
  ],
  asks: {
    views: { valley: { type: 'grid', label: 'heights, flooded squares are faint' }, levels: { type: 'grid', label: 'levels, in the order of the list' } },
    *steps({ heights, levels }) {
      const out = [4, 2, 1, 3]
      const draw = (say, level, known, q, tone) => ({ say, vars: {}, valley: level === null ? map(heights) : { ...valley(heights, level), ...(tone ? { tone: { ...valley(heights, level).tone, ...tone } } : {}) }, levels: table(levels, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], good: known.filter((x) => x === q) }) })
      yield draw('A valley with 4 rows of 5 squares. The numbers are heights. Four water levels are asked for, A to D.', null, [], null)
      yield draw('Level 3 floods all squares of height 3 and less. Four pieces of land are left.', 3, [0], 0)
      yield draw('The 4 in row 1 and the 9 in row 2 touch only at a corner. That does not make them one piece.', 3, [0], 0, { good: allOf(heights).filter(([r, c]) => heights[r][c] > 3 && !(r === 1 && c === 0) && !(r === 2 && c === 1)), bad: [[1, 0], [2, 1]] })
      yield draw('At level 7 the squares of height 7 are gone as well, for land has to be higher than the water. Two pieces are left.', 7, [0, 1], 1)
      yield draw('At level 2 there is only one piece. So the number can go up and down again while the water rises.', 2, [0, 1, 2], 2)
      yield draw('Asked for is one number for each level, in the order of the list. The levels are not sorted.', null, [0, 1, 2, 3], null)
    },
  },
  cases: [
    { name: 'A single square', in: { heights: [[4]], levels: [3, 4, 0, 5] } },
    { name: 'A plain', in: { heights: [[2, 2, 2], [2, 2, 2]], levels: [2, 1, 3] } },
    { name: 'A ring around a pond', in: { heights: [[5, 5, 5], [5, 1, 5], [5, 5, 5]], levels: [3, 0, 5, 1] } },
    { name: 'A chessboard', in: { heights: [[9, 1, 9], [1, 9, 1], [9, 1, 9]], levels: [1, 0, 9, 5] } },
    { name: 'One row', in: { heights: [[3, 1, 4, 1, 5, 9, 2, 6]], levels: [0, 1, 2, 3, 4, 5, 6, 9] } },
    { name: 'One column', in: { heights: [[2], [7], [1], [8], [2], [8]], levels: [7, 1, 2, 0] } },
    { name: 'A square that joins four pieces', in: { heights: [[1, 8, 1], [7, 3, 6], [1, 9, 1]], levels: [3, 2, 6, 0] } },
    { name: 'The same level twice', in: { heights: [[4, 2, 4], [2, 2, 3]], levels: [2, 3, 2, 1, 3] } },
    { name: 'The largest heights', in: { heights: [[1000000, 0, 999999]], levels: [1000000, 999999, 999998, 0] } },
    { name: 'A single level, just as high', in: { heights: [[3]], levels: [3] } },
  ],
  large: [40, 200],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 5), top = n ? r.pick([1000, 1000000]) : r.pick([4, 9])
    return { heights: r.list(rows, () => r.ints(cols, 0, top)), levels: r.ints(n ? 8 * n : r.int(1, 5), 0, top) }
  },
  // Low water, so nearly everything is land and has to be walked over each time
  worst: (n) => {
    const side = Math.round(Math.sqrt(n))
    return { heights: range(0, side).map((r) => range(0, side).map((c) => 100 + ((r * 7919 + c * 104729) % 9973))), levels: range(0, n).map((q) => (q * 37) % 1000) }
  },

  approaches: [
    {
      id: 'count-anew-for-each-level',
      name: 'Count the pieces anew for each level',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'n is the number of squares on the whole map, q that of the levels. For one level each square is looked at once and asks its four neighbours once. That is repeated for each level.',
      idea: [
        'Take one level and read the map like a page. At a square of land that has no mark yet a new piece begins, so count it, and walk from there over the whole piece and mark it.',
        'For the next level all marks are wiped away and the reading begins again.',
      ],
      right: 'The walk passes only over sides between two squares of land, so it marks exactly one piece. When the reading comes to its other squares, they have a mark already. So each piece is counted once, at its first square.',
      use: 'For one or a few levels, or when the ground changes in between.',
      views: { valley: { type: 'grid', label: 'heights, flooded squares are faint' }, land: { type: 'grid', label: 'land, each piece with its number' }, levels: { type: 'grid', label: 'levels, in the order of the list' } },
      *steps({ heights, levels }) {
        const answer = levels.map(() => null), total = allOf(heights).length
        const numbers = (land) => { const rows = heights.map((row) => row.map(() => null)); land.forEach((piece, i) => piece.forEach(([r, c]) => { rows[r][c] = i + 1 })); return { rows, tone: { good: land.flat(), now: land.map((piece) => piece[0]) } } }
        yield { at: 'begin', say: `Looked for: the number of pieces at each level. Take the levels as they come and count on the whole map, all ${squares(total)}.`, vars: {}, valley: map(heights), land: numbers([]), levels: table(levels, answer) }
        for (const [q, level] of levels.entries()) {
          const land = landAbove(heights, level), left = land.flat().length
          answer[q] = land.length
          yield { at: ['start', 'walk', 'save'], say: `Level ${level}: ${left ? `${squares(left)} of land ${left === 1 ? 'is' : 'are'} left. Reading row by row, ${land.length === 1 ? '1 piece begins at the marked square' : `${land.length} pieces begin at the marked squares`}.` : 'everything is flooded, so there is no piece.'}`, vars: { level }, valley: valley(heights, level), land: numbers(land), levels: table(levels, answer, { now: [q], good: [q] }) }
        }
        yield { at: 'end', say: `${levels.length === 1 ? 'The map was read once' : `The map was read ${levels.length} times`}, ${levels.length * total} looks at a square. What is land at a high level was walked over again at each lower one.`, vars: {}, valley: map(heights), land: numbers([]), levels: table(levels, answer, { good: range(0, levels.length) }) }
        return answer
      },
      code: {
        python: `
def pieces_of_land(heights, levels):
    rows, cols = len(heights), len(heights[0])
    answer = []                                    #@ begin
    for level in levels:
        marked = [[False] * cols for _ in range(rows)]
        pieces = 0
        for r in range(rows):
            for c in range(cols):
                if marked[r][c] or heights[r][c] <= level:
                    continue
                pieces += 1                        #@ start
                marked[r][c] = True
                waiting = [(r, c)]
                while waiting:
                    y, x = waiting.pop()           #@ walk
                    for b, a in (y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1):
                        if not (0 <= b < rows and 0 <= a < cols):
                            continue
                        if not marked[b][a] and heights[b][a] > level:
                            marked[b][a] = True
                            waiting.append((b, a))
        answer.append(pieces)                      #@ save
    return answer                                  #@ end
`,
        js: `
function piecesOfLand(heights, levels) {
  const rows = heights.length, cols = heights[0].length;
  const answer = [];                               //@ begin
  for (const level of levels) {
    const marked = heights.map(() => Array(cols).fill(false));
    let pieces = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (marked[r][c] || heights[r][c] <= level) continue;
        pieces++;                                  //@ start
        marked[r][c] = true;
        const waiting = [[r, c]];
        while (waiting.length) {
          const [y, x] = waiting.pop();            //@ walk
          for (const [b, a] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) {
            if (b < 0 || b === rows || a < 0 || a === cols) continue;
            if (marked[b][a] || heights[b][a] <= level) continue;
            marked[b][a] = true;                   //@ walk
            waiting.push([b, a]);
          }
        }
      }
    }
    answer.push(pieces);                           //@ save
  }
  return answer;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] piecesOfLand(int[][] heights, int[] levels) {
    int rows = heights.length, cols = heights[0].length;
    int[] answer = new int[levels.length];         //@ begin
    for (int q = 0; q < levels.length; q++) {
      boolean[][] marked = new boolean[rows][cols];
      Deque<int[]> waiting = new ArrayDeque<>();
      int level = levels[q], pieces = 0;
      for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
          if (marked[r][c] || heights[r][c] <= level) continue;
          pieces++;                                //@ start
          marked[r][c] = true;
          waiting.push(new int[] {r, c});
          while (!waiting.isEmpty()) {
            int[] p = waiting.pop();               //@ walk
            int y = p[0], x = p[1];
            for (int[] o : new int[][] {{y - 1, x}, {y + 1, x}, {y, x - 1}, {y, x + 1}}) {
              if (o[0] < 0 || o[0] == rows || o[1] < 0 || o[1] == cols) continue;
              if (marked[o[0]][o[1]] || heights[o[0]][o[1]] <= level) continue;
              marked[o[0]][o[1]] = true;           //@ walk
              waiting.push(o);
            }
          }
        }
      }
      answer[q] = pieces;                          //@ save
    }
    return answer;                                 //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> piecesOfLand(const vector<vector<int>>& heights, const vector<int>& levels) {
  int rows = heights.size(), cols = heights[0].size();
  vector<int> answer;                              //@ begin
  for (int level : levels) {
    vector<vector<bool>> marked(rows, vector<bool>(cols));
    int pieces = 0;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (marked[r][c] || heights[r][c] <= level) continue;
        pieces++;                                  //@ start
        marked[r][c] = true;
        vector<pair<int, int>> waiting = {{r, c}};
        while (!waiting.empty()) {
          auto [y, x] = waiting.back();            //@ walk
          waiting.pop_back();
          pair<int, int> around[] = {{y - 1, x}, {y + 1, x}, {y, x - 1}, {y, x + 1}};
          for (auto [b, a] : around) {
            if (b < 0 || b == rows || a < 0 || a == cols) continue;
            if (marked[b][a] || heights[b][a] <= level) continue;
            marked[b][a] = true;                   //@ walk
            waiting.push_back({b, a});
          }
        }
      }
    }
    answer.push_back(pieces);                      //@ save
  }
  return answer;                                   //@ end
}
`,
      },
    },
    {
      id: 'let-the-water-fall',
      name: 'Let the water fall and join what appears',
      time: 'O(n log n + q log q)', space: 'O(n + q)',
      cost: 'With n squares on the whole map and q levels, sorting the two takes the most. After that each square appears once and looks at four neighbours, with a few steps in the union-find for each.',
      idea: [
        'While the water rises, pieces break apart, and to notice that you would have to walk over them. **Tell it backwards.** Begin with everything flooded and let the water fall. Now land only appears, and pieces only grow and join. For that a union-find is made: each square points to another one of its piece, and the last one on this way is the speaker. Two squares belong together if they have the same speaker.',
        'Sort the squares from the highest to the lowest, and the levels as well. For each level let all squares appear that are higher. A new square is a piece of its own, so the number goes up by 1. Then look at its four neighbours. Each one that is land and belongs to another piece is joined with it, and the number goes down by 1.',
        'After the squares of a level the number is its answer. Write it to the place that the level has in the list.',
      ],
      right: 'When a level gets its answer, exactly the squares above it have appeared, for they come sorted by height. The number changes only by a new square or by a join of two different pieces, and both are counted at that moment. A neighbour that already belongs to the piece of the new square changes nothing.',
      use: 'Whenever things vanish one after the other and you ask how many groups are left. If all of it is known beforehand, going backwards turns taking away into adding.',
      views: { valley: { type: 'grid', label: 'heights, flooded squares are faint' }, land: { type: 'grid', label: 'land, each piece with its letter' }, levels: { type: 'grid', label: 'levels as asked, and whose turn it is' } },
      *steps({ heights, levels }) {
        const cols = heights[0].length, cells = allOf(heights).sort((a, b) => heights[b[0]][b[1]] - heights[a[0]][a[1]]), order = range(0, levels.length).sort((a, b) => levels[b] - levels[a]), turns = [], answer = levels.map(() => null)
        order.forEach((q, i) => { turns[q] = i + 1 })
        const letter = heights.map((row) => row.map(() => null)), key = ([r, c]) => r * cols + c, up = new Set()
        let next = 0, count = 0, born = 0
        const draw = (at, say, tone = {}, look = {}, vars = {}) => {
          const busy = new Set(Object.values(tone).flat().map(key))
          return { at, say, vars: { ...vars, pieces: count }, valley: map(heights, { gone: allOf(heights).filter((p) => !up.has(key(p))), good: allOf(heights).filter((p) => up.has(key(p)) && !busy.has(key(p))), ...tone }), land: { rows: letter, tone: { good: allOf(heights).filter((p) => up.has(key(p)) && !busy.has(key(p))), ...tone } }, levels: table(levels, answer, look, turns) }
        }
        yield draw('sort', `Looked for: the number of pieces at each level. Everything is flooded, and the water will fall. So the levels come from high to low: ${words(order.map((q) => levels[q]))}.`)
        for (const q of order) {
          const level = levels[q]
          let came = 0
          while (next < cells.length && heights[cells[next][0]][cells[next][1]] > level) {
            const p = cells[next++], [r, c] = p, land = near(heights, p).filter((o) => up.has(key(o))), names = [...new Set(land.map(([y, x]) => letter[y][x]))].sort()
            came++
            up.add(key(p))
            count += 1 - names.length
            const own = names[0] ?? String.fromCharCode(65 + (born++ % 26))
            letter[r][c] = own
            const all = allOf(heights).filter(([y, x]) => names.includes(letter[y][x]) && !(y === r && x === c))
            for (const [y, x] of all) letter[y][x] = own
            const start = `Row ${r}, column ${c} appears, height ${heights[r][c]}.`
            const twice = land.length > names.length ? ' Two neighbours in the same piece count once.' : ''
            yield draw(names.length ? ['rise', 'join'] : 'rise', names.length === 0 ? `${start} No neighbour is land, so it is a new piece, ${own}. That makes ${count}.` : names.length === 1 ? `${start} ${land.length === 1 ? `Its neighbour belongs to ${own}: one more, one joined, still ${count}.` : `Its ${land.length} land neighbours all belong to ${own}, so it is one join, not ${land.length}: still ${count}.`}` : `${start} It joins ${words(names)} into one piece. One more, ${names.length} joined: now ${count}.${twice}`, { now: [p], pair: all }, { now: [q] }, { level })
          }
          answer[q] = count
          yield draw('save', `${came ? 'The next square is not higher than' : 'No further square is higher than'} ${level}. So level ${level} has its answer: ${pieces(count)}.`.replace('The next square is', next < cells.length ? 'The next square is' : 'No square is left that is'), {}, { now: [q], good: [q] }, { level })
        }
        yield draw('end', `Each square appeared at most once${next < cells.length ? `, and ${squares(cells.length - next)} never had to` : ''}. The answers stand in the order of the list.`, {}, { good: range(0, levels.length) })
        return answer
      },
      code: {
        python: `
def pieces_of_land(heights, levels):
    rows, cols = len(heights), len(heights[0])
    flat = [h for row in heights for h in row]
    speaker = [-1] * len(flat)

    def find(x):
        while speaker[x] != x:
            speaker[x] = speaker[speaker[x]]
            x = speaker[x]
        return x

    cells = sorted(range(len(flat)), key=lambda i: -flat[i])      #@ sort
    order = sorted(range(len(levels)), key=lambda q: -levels[q])   #@ sort
    answer = [0] * len(levels)
    i = pieces = 0
    for q in order:
        while i < len(cells) and flat[cells[i]] > levels[q]:
            cell = cells[i]
            i += 1
            speaker[cell] = cell                   #@ rise
            pieces += 1                            #@ rise
            r, c = divmod(cell, cols)
            for y, x in (r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1):
                other = y * cols + x
                if 0 <= y < rows and 0 <= x < cols and speaker[other] >= 0:
                    top = find(other)
                    if top != cell:
                        speaker[top] = cell        #@ join
                        pieces -= 1                #@ join
        answer[q] = pieces                         #@ save
    return answer                                  #@ end
`,
        js: `
function piecesOfLand(heights, levels) {
  const rows = heights.length, cols = heights[0].length, flat = heights.flat();
  const speaker = Array(flat.length).fill(-1);
  function find(x) {
    while (speaker[x] !== x) {
      speaker[x] = speaker[speaker[x]];
      x = speaker[x];
    }
    return x;
  }

  const cells = flat.map((_, i) => i).sort((a, b) => flat[b] - flat[a]);   //@ sort
  const order = levels.map((_, q) => q).sort((a, b) => levels[b] - levels[a]);   //@ sort
  const answer = Array(levels.length).fill(0);
  let next = 0, pieces = 0;
  for (const q of order) {
    while (next < cells.length && flat[cells[next]] > levels[q]) {
      const cell = cells[next++], r = Math.floor(cell / cols), c = cell % cols;
      speaker[cell] = cell;                        //@ rise
      pieces++;                                    //@ rise
      for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        const other = y * cols + x;
        if (y < 0 || y === rows || x < 0 || x === cols || speaker[other] < 0) continue;
        const top = find(other);
        if (top !== cell) {
          speaker[top] = cell;                     //@ join
          pieces--;                                //@ join
        }
      }
    }
    answer[q] = pieces;                            //@ save
  }
  return answer;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speaker;

  static int[] piecesOfLand(int[][] heights, int[] levels) {
    int rows = heights.length, cols = heights[0].length, pieces = 0, next = 0;
    int[] flat = Arrays.stream(heights).flatMapToInt(Arrays::stream).toArray();
    speaker = new int[flat.length];
    Arrays.fill(speaker, -1);
    Integer[] cells = new Integer[flat.length], order = new Integer[levels.length];
    for (int i = 0; i < cells.length; i++) cells[i] = i;
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(cells, Comparator.comparingInt(i -> -flat[i]));     //@ sort
    Arrays.sort(order, Comparator.comparingInt(q -> -levels[q]));   //@ sort
    int[] answer = new int[levels.length];
    for (int q : order) {
      while (next < cells.length && flat[cells[next]] > levels[q]) {
        int cell = cells[next++], r = cell / cols, c = cell % cols;
        speaker[cell] = cell;                      //@ rise
        pieces++;                                  //@ rise
        for (int[] o : new int[][] {{r - 1, c}, {r + 1, c}, {r, c - 1}, {r, c + 1}}) {
          if (o[0] < 0 || o[0] == rows || o[1] < 0 || o[1] == cols) continue;
          int other = o[0] * cols + o[1];
          if (speaker[other] < 0) continue;
          int top = find(other);
          if (top != cell) {
            speaker[top] = cell;                   //@ join
            pieces--;                              //@ join
          }
        }
      }
      answer[q] = pieces;                          //@ save
    }
    return answer;                                 //@ end
  }

  static int find(int x) {
    while (speaker[x] != x) {
      speaker[x] = speaker[speaker[x]];
      x = speaker[x];
    }
    return x;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

vector<int> piecesOfLand(const vector<vector<int>>& heights, const vector<int>& levels) {
  int rows = heights.size(), cols = heights[0].size(), pieces = 0;
  vector<int> flat;
  for (const vector<int>& row : heights) flat.insert(flat.end(), row.begin(), row.end());
  vector<int> speaker(flat.size(), -1), cells(flat.size()), order(levels.size());
  auto find = [&](int x) {
    while (speaker[x] != x) {
      speaker[x] = speaker[speaker[x]];
      x = speaker[x];
    }
    return x;
  };

  iota(cells.begin(), cells.end(), 0);
  iota(order.begin(), order.end(), 0);
  sort(cells.begin(), cells.end(), [&](int a, int b) { return flat[a] > flat[b]; });   //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return levels[a] > levels[b]; });   //@ sort
  vector<int> answer(levels.size());
  size_t next = 0;
  for (int q : order) {
    while (next < cells.size() && flat[cells[next]] > levels[q]) {
      int cell = cells[next++], r = cell / cols, c = cell % cols;
      speaker[cell] = cell;                        //@ rise
      pieces++;                                    //@ rise
      pair<int, int> around[] = {{r - 1, c}, {r + 1, c}, {r, c - 1}, {r, c + 1}};
      for (auto [y, x] : around) {
        if (y < 0 || y == rows || x < 0 || x == cols || speaker[y * cols + x] < 0) continue;
        int top = find(y * cols + x);
        if (top != cell) {
          speaker[top] = cell;                     //@ join
          pieces--;                                //@ join
        }
      }
    }
    answer[q] = pieces;                            //@ save
  }
  return answer;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes 1 away for every neighbour, joined already or not',
      js: `
function piecesOfLand(heights, levels) {
  return levels.map((level) => {
    let pieces = 0;
    heights.forEach((row, r) => row.forEach((h, c) => {
      if (h <= level) return;
      pieces++;
      if (heights[r + 1]?.[c] > level) pieces--;
      if (row[c + 1] > level) pieces--;
    }));
    return pieces;
  });
}
`,
    },
    {
      name: 'Counts squares as land that are just as high as the water',
      js: `
function piecesOfLand(heights, levels) {
  return levels.map((level) => {
    const seen = new Set(), key = (r, c) => r + ' ' + c;
    let pieces = 0;
    const walk = (r, c) => { if (!(heights[r]?.[c] >= level) || seen.has(key(r, c))) return; seen.add(key(r, c)); walk(r - 1, c); walk(r + 1, c); walk(r, c - 1); walk(r, c + 1); };
    heights.forEach((row, r) => row.forEach((h, c) => { if (h >= level && !seen.has(key(r, c))) { pieces++; walk(r, c); } }));
    return pieces;
  });
}
`,
    },
    {
      name: 'Lets squares hang together at their corners',
      js: `
function piecesOfLand(heights, levels) {
  return levels.map((level) => {
    const seen = new Set(), key = (r, c) => r + ' ' + c;
    let pieces = 0;
    const walk = (r, c) => { if (!(heights[r]?.[c] > level) || seen.has(key(r, c))) return; seen.add(key(r, c)); for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) walk(r + y, c + x); };
    heights.forEach((row, r) => row.forEach((h, c) => { if (h > level && !seen.has(key(r, c))) { pieces++; walk(r, c); } }));
    return pieces;
  });
}
`,
    },
    {
      name: 'Gives the answers from the highest level to the lowest',
      js: `
function piecesOfLand(heights, levels) {
  return [...levels].sort((a, b) => b - a).map((level) => {
    const seen = new Set(), key = (r, c) => r + ' ' + c;
    let pieces = 0;
    const walk = (r, c) => { if (!(heights[r]?.[c] > level) || seen.has(key(r, c))) return; seen.add(key(r, c)); walk(r - 1, c); walk(r + 1, c); walk(r, c - 1); walk(r, c + 1); };
    heights.forEach((row, r) => row.forEach((h, c) => { if (h > level && !seen.has(key(r, c))) { pieces++; walk(r, c); } }));
    return pieces;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking 1 away for every neighbour', text: 'Two neighbours of a new square can belong to the same piece already, and then there is only one join. In a ring or a plain, counting each side makes the number far too small, even less than zero. Compare the speakers first.', wrong: 'Takes 1 away for every neighbour, joined already or not', shows: { heights: [[2, 2], [2, 2]], levels: [1] } },
    { title: 'Leaving squares at the water level dry', text: 'A square that is just as high as the level is flooded. So only squares with `height > level` may appear before a level gets its answer.', wrong: 'Counts squares as land that are just as high as the water', shows: { heights: [[3, 1, 3]], levels: [1] } },
    { title: 'Joining over corners', text: 'Only a shared side makes one piece. Four neighbours are looked at, not eight.', wrong: 'Lets squares hang together at their corners', shows: { heights: [[5, 1], [1, 5]], levels: [1] } },
    { title: 'Handing out the answers in the order of the work', text: 'The levels are worked through from high to low, but the list has another order. Sort their places in the list instead of the levels themselves, then you know where each answer goes.', wrong: 'Gives the answers from the highest level to the lowest', shows: { heights: [[3, 1, 3]], levels: [0, 2, 3] } },
    { title: 'Looking at neighbours that are still under water', text: 'A lower neighbour appears only later. It must not be joined yet, or the pieces hang together over flooded ground. The entry -1 for “not there yet” tells the two apart.' },
  ],
  questions: [
    { q: 'Why not follow the water as it rises?', a: 'Because a union-find can join but not split. When a square goes under, you do not know whether its piece falls into two or stays whole by another way, and you would have to walk over it to find out. Backwards the same square only joins what lies next to it.' },
    { q: 'What about squares of the same height?', a: 'They appear one after the other, in any order. In between the number is that of no real water level, but no answer is read there. The levels get theirs only when all higher squares are in.' },
    { q: 'How do I answer levels that come one at a time?', a: 'Let the water fall once and note two sorted lists: the heights at which squares appear and the heights at which two pieces join. For a level, the answer is the number of squares above it minus the number of joins above it. A binary search in each list finds both.' },
    { q: 'What if water only gets in from the edge of the map?', a: 'Then a hollow behind a ridge stays dry until the water runs over it. First find for each square the level at which it is flooded: the lowest possible highest point of a way to the edge. Use these numbers instead of the heights and go on as before.' },
    { q: 'Can I also have the size of the largest piece?', a: 'Yes. Keep a size at each speaker, add the two at a join, and remember the largest one seen. While the water falls it can only grow, so it is ready at each level.' },
  ],
  related: ['count-the-islands', 'connected-below-a-limit', 'one-more-piece-of-land', 'groups-with-an-undo-key'],
}
