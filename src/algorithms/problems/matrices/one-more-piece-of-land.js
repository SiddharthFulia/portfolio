const AROUND = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const cell = ([r, c]) => `row ${r}, column ${c}`
const cells = (n) => (n === 1 ? '1 cell' : `${n} cells`)
const list = (words) => words.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const named = (rows) => ({ rows, left: rows.map((_, r) => r), top: rows[0].map((_, c) => c) })
const allOf = (map) => map.flatMap((row, r) => [...row].map((_, c) => [r, c]))
const waterIn = (map) => allOf(map).filter(([r, c]) => map[r][c] === '.')
const around = ([r, c]) => AROUND.map(([a, b]) => [r + a, c + b])
const has = (some, [r, c]) => some.some(([y, x]) => y === r && x === c)
// the cells that hang together with this one over land, the start included
const walk = (map, start) => { const out = [start]; for (const p of out) for (const q of around(p)) if (map[q[0]]?.[q[1]] === '#' && !has(out, q)) out.push(q); return out }
const letter = (i) => (i < 26 ? String.fromCharCode(65 + i) : `A${i - 25}`)
const islandsOf = (map) => { const out = []; for (const p of allOf(map)) if (map[p[0]][p[1]] === '#' && !out.some((one) => has(one, p))) out.push(walk(map, p)); return out }

export default {
  rank: 575,
  title: 'One more piece of land',
  also: ['making a large island', 'largest island after one flip', 'change one zero to one'],
  level: 'hard',
  sections: ['graph-search'],
  tags: ['depth-first search', 'matrix', 'graph', 'hash set', 'union-find'],
  topics: ['graph-traversal', 'dsu'],
  about: 'You may turn a single cell of water into land. How large can an island become if the new cell joins several of them?',

  task: [
    'Beavers live on a lake with small islands. On the map `#` is a cell of land and `.` is water. Land cells that share a side belong to the same island, and cells that touch only at a corner do not.',
    'The beavers have wood for one more cell of land. They may put it into any cell of water. There it joins all islands that lie next to it into a single one.',
    'Return how many cells the largest island on the lake can have afterwards. If there is no water at all, nothing can be built, and the answer is the size of the island that is there.',
  ],
  call: {
    name: 'largestAfterFilling',
    takes: { lake: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 100, most: 6 } },
    gives: 'int',
    valid({ lake }) {
      if (!lake[0].length || lake.some((row) => row.length !== lake[0].length)) return 'Map: all rows need the same number of cells, at least one.'
      if (lake[0].length > 100) return 'Map: at most 100 cells in a row.'
      if (lake.some((row) => /[^#.]/.test(row))) return 'Map: use # for land and . for water.'
    },
  },
  examples: [
    { in: { lake: ['##.##', '.#..#', '#.#.#', '#.##.'] }, out: 9, why: 'In row 2, column 1 the new cell joins three islands with 3, 2 and 3 cells. Together with the new cell that makes 9. The largest island, with 4 cells, is not even among them.' },
    { in: { lake: ['###', '#.#', '###'] }, out: 9, why: 'The new cell closes the hole. The island around it lies on all four sides, but it has 8 cells and not 32.' },
    { in: { lake: ['##', '##'] }, out: 4, why: 'There is no water left to fill.' },
  ],
  limits: [
    { is: '1 to 100 rows and 1 to 100 columns', so: 'That is up to 10,000 cells. If half of them are water and each try walks over all the land, this takes 25 million visits.' },
    { is: 'There may be no land at all, or no water', so: 'Without land the new cell is alone, and the answer is 1. Without water the answer is the whole map.', met: ({ lake }) => !lake.join('').includes('.') || !lake.join('').includes('#') },
  ],
  hints: [
    'Choose one cell of water. Which islands become part of the new one if you fill it?',
    'It is enough to look at its four neighbours. For each one that is land you need to know how large its island is. Can you work that out for all islands beforehand?',
    'Two of the neighbours can belong to the same island. How do you notice that? Their sizes do not tell you.',
  ],
  asks: {
    views: { lake: { type: 'grid', label: 'solid = land', look: 'map' } },
    *steps({ lake }) {
      const at = (r, c) => walk(lake, [r, c]).slice(1), draw = (say, tone = {}) => ({ say, lake: { ...named(lake.map((row) => [...row])), tone } })
      yield draw('A lake with four islands. The solid cells are land, and one cell of water may become land.')
      yield draw('The largest island has 4 cells. If the new cell only makes this one longer, 5 are reached.', { pair: walk(lake, [0, 3]), now: [[1, 3]] })
      yield draw('In row 0, column 2 the new cell joins two islands: 3 + 4 + 1 = 8.', { pair: at(0, 2), now: [[0, 2]] })
      yield draw('In row 2, column 3 it lies next to three cells of land, but two of them are the same island. That makes 3 + 4 + 1 = 8, not 11.', { pair: at(2, 3), now: [[2, 3]] })
      yield draw('In row 2, column 1 it joins three islands: 3 + 2 + 3 + 1 = 9. More is not possible, so 9 is the answer.', { good: at(2, 1), now: [[2, 1]] })
    },
  },
  cases: [
    { name: 'One cell of water', in: { lake: ['.'] } },
    { name: 'One cell of land', in: { lake: ['#'] } },
    { name: 'No land at all', in: { lake: ['...', '...'] } },
    { name: 'Land in every cell', in: { lake: ['####', '####', '####'] } },
    { name: 'Four islands around one cell', in: { lake: ['##.#', '#.##', '.#..', '###.'] } },
    { name: 'The same island on two sides', in: { lake: ['###...', '#.....', '###..#'] } },
    { name: 'Islands that touch only at corners', in: { lake: ['#.#.', '.#.#'] } },
    { name: 'A single row', in: { lake: ['##.#.###.#'] } },
    { name: 'The two largest lie too far apart', in: { lake: ['###...###', '#.....#..', '.........', '##.#.....'] } },
    { name: 'One corner is still free', in: { lake: ['###', '###', '##.'] } },
  ],
  large: [100],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 6), land = r.pick(n ? [0.5] : [0.4, 0.55, 0.7, 1])
    return { lake: r.list(rows, () => r.list(cols, () => (r.chance(land) ? '#' : '.')).join('')) }
  },
  // a comb: one island with a tooth in every second column, and all the water lies next to it
  worst: (n) => ({ lake: range(n).map((r) => range(n).map((c) => (r === 0 || c % 2 === 0 ? '#' : '.')).join('')) }),

  approaches: [
    {
      id: 'fill-and-walk-again',
      name: 'Fill each cell of water and count anew',
      time: 'O((r · c)²)', space: 'O(r · c)',
      cost: 'With r rows and c columns there can be r · c cells of water. For each of them the walk goes over all the land that hangs together with it, and that can be almost the whole map.',
      idea: [
        'Try it out. Take one cell of water and pretend that it is land. Start there, walk to all land that can be reached side by side, and count the cells. This is the size of the new island.',
        'Then take the next cell of water. Remember the largest number. If there was no water, nothing could be tried, and the answer is the number of cells of the map.',
      ],
      right: 'The new island consists exactly of the cells that can be reached from the new one over land. Every place for the new cell is tried, so the best one is among them. No island that is left alone can be larger: there is always a cell of water next to it, unless it fills the map.',
      use: 'For small maps, and to check the faster way.',
      views: { lake: { type: 'grid', label: 'solid = land', look: 'map' }, visits: { type: 'grid', label: 'how often each land cell was counted' } },
      *steps({ lake }) {
        const seen = lake.map((row) => [...row].map((x) => (x === '#' ? 0 : ''))), water = waterIn(lake)
        let best = 0, visits = 0, top = []
        const draw = (at, say, tone = {}, often = {}) => ({ at, say, vars: { best, visits }, lake: { ...named(lake.map((row) => [...row])), tone }, visits: { ...named(seen), tone: often } })
        yield draw('begin', water.length ? `There ${water.length === 1 ? 'is 1 cell' : `are ${water.length} cells`} of water. Fill each of them once and count its island.` : 'There is no cell of water, so nothing can be tried.')
        for (const p of water) {
          const [, ...land] = walk(lake, p), size = land.length + 1, better = size > best
          land.forEach(([r, c]) => { seen[r][c]++ })
          visits += land.length
          if (better) { best = size; top = [p, ...land] }
          yield draw(['walk', 'best'], `Fill ${cell(p)}. ${land.length ? `From there the walk reaches ${cells(land.length)} of land, with the new one ${size}.` : 'No land lies next to it, so the new island has 1 cell.'} ${better ? 'The best so far.' : `The best stays ${best}.`}`, { now: [p], [better ? 'good' : 'pair']: land }, { now: land })
        }
        const most = Math.max(0, ...seen.flat().filter((x) => x !== '')), often = allOf(lake).filter(([r, c]) => seen[r][c] === most)
        if (!water.length) { best = allOf(lake).length; yield draw('end', `The whole map is one island, and it stays as it is: ${cells(best)}.`, { good: allOf(lake) }); return best }
        yield draw('end', `The answer is ${best}. ${most > 1 ? `But ${cells(visits)} were counted, though the map has only ${allOf(lake).length - water.length} of land. ${often.length === 1 ? 'One of them was' : 'Some were'} counted ${most} times.` : 'No cell was counted twice.'}`, { good: top }, { bad: most > 1 ? often : [] })
        return best
      },
      code: {
        python: `
def largest_after_filling(lake):
    rows, cols = len(lake), len(lake[0])

    def size_from(r, c):
        seen = {(r, c)}
        stack = [(r, c)]
        while stack:
            r, c = stack.pop()
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                inside = 0 <= y < rows and 0 <= x < cols
                if inside and lake[y][x] == "#" and (y, x) not in seen:
                    seen.add((y, x))                  #@ walk
                    stack.append((y, x))
        return len(seen)

    best = 0                                          #@ begin
    for r in range(rows):
        for c in range(cols):
            if lake[r][c] == ".":
                best = max(best, size_from(r, c))     #@ best
    return best or rows * cols                        #@ end
`,
        js: `
function largestAfterFilling(lake) {
  const rows = lake.length, cols = lake[0].length;

  function sizeFrom(row, col) {
    const seen = lake.map(() => Array(cols).fill(false));
    const stack = [[row, col]];
    seen[row][col] = true;
    let size = 0;
    while (stack.length > 0) {
      const [r, c] = stack.pop();
      size++;
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (y < 0 || y === rows || x < 0 || x === cols) continue;
        if (seen[y][x] || lake[y][x] !== "#") continue;
        seen[y][x] = true;                            //@ walk
        stack.push([y, x]);
      }
    }
    return size;
  }

  let best = 0;                                       //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (lake[r][c] === ".") best = Math.max(best, sizeFrom(r, c));   //@ best
    }
  }
  return best || rows * cols;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int largestAfterFilling(String[] lake) {
    int rows = lake.length, cols = lake[0].length();
    int best = 0;                                     //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (lake[r].charAt(c) == '.') best = Math.max(best, sizeFrom(lake, r, c));   //@ best
      }
    }
    return best > 0 ? best : rows * cols;             //@ end
  }

  static int sizeFrom(String[] lake, int row, int col) {
    int rows = lake.length, cols = lake[0].length(), size = 0;
    boolean[][] seen = new boolean[rows][cols];
    Deque<int[]> stack = new ArrayDeque<>();
    seen[row][col] = true;
    stack.push(new int[] {row, col});
    while (!stack.isEmpty()) {
      int[] p = stack.pop();
      size++;
      for (int[] d : AROUND) {
        int y = p[0] + d[0], x = p[1] + d[1];
        if (y < 0 || y == rows || x < 0 || x == cols) continue;
        if (seen[y][x] || lake[y].charAt(x) != '#') continue;
        seen[y][x] = true;                            //@ walk
        stack.push(new int[] {y, x});
      }
    }
    return size;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int sizeFrom(const vector<string>& lake, int row, int col) {
  int rows = lake.size(), cols = lake[0].size(), size = 0;
  vector<vector<bool>> seen(rows, vector<bool>(cols, false));
  vector<pair<int, int>> stack = {{row, col}};
  seen[row][col] = true;
  while (!stack.empty()) {
    auto [r, c] = stack.back();
    stack.pop_back();
    size++;
    for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
      int y = r + dy, x = c + dx;
      if (y < 0 || y == rows || x < 0 || x == cols) continue;
      if (seen[y][x] || lake[y][x] != '#') continue;
      seen[y][x] = true;                              //@ walk
      stack.push_back({y, x});
    }
  }
  return size;
}

int largestAfterFilling(const vector<string>& lake) {
  int rows = lake.size(), cols = lake[0].size();
  int best = 0;                                       //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (lake[r][c] == '.') best = max(best, sizeFrom(lake, r, c));   //@ best
    }
  }
  return best > 0 ? best : rows * cols;               //@ end
}
`,
      },
    },
    {
      id: 'give-every-island-a-name',
      name: 'Give every island a name and a size',
      time: 'O(r · c)', space: 'O(r · c)',
      cost: 'Every cell of land is counted once. After that every cell of water looks at its four neighbours, and that is all.',
      idea: [
        'The islands do not change from one try to the next, so count each of them only once. Give each island a name while you do it: the drawing takes letters, the code takes numbers. Write the name into all cells of the island and its size into a small table.',
        'Now a cell of water only has to ask its four neighbours for their names. Collect the different ones, add up their sizes, and add 1 for the new cell.',
        'The names are the important part. If only the size stood in each cell, nobody could tell whether two neighbours with a 3 are one island or two.',
      ],
      right: 'The new cell joins exactly the islands that lie next to it. Two different islands have no cell in common, so their sizes may be added. An island that touches the cell on several sides has the same name each time and is taken once.',
      use: 'The way to go. The step before it, numbering all areas of a grid, helps whenever many questions about the same map follow.',
      views: { lake: { type: 'grid', label: 'letter = island, number = size if filled', look: 'map' }, sizes: { type: 'map', label: 'island: its size' } },
      *steps({ lake }) {
        const text = lake.map((row) => [...row]), islands = islandsOf(lake), sizes = [], water = waterIn(lake), nameOf = ([r, c]) => (lake[r]?.[c] === '#' ? islands.findIndex((one) => has(one, [r, c])) : -1)
        let best = null, top = []
        const draw = (at, say, tone = {}, light = {}, arrows = []) => ({ at, say, vars: best === null ? {} : { best }, lake: { ...named(text), tone, arrows }, sizes: { pairs: sizes.map((n, i) => [letter(i), n]), tone: light } })
        yield draw('begin', 'First go through the map and give every island a name. No island has one yet.')
        for (const [i, one] of islands.entries()) {
          one.forEach(([r, c]) => { text[r][c] = letter(i) })
          sizes.push(one.length)
          yield draw(['name', 'size'], `${cell(one[0]).replace('row', 'Row')} is land without a name. Walk over its island and call it ${letter(i)}. It has ${cells(one.length)}.`, { now: one, kept: islands.slice(0, i).flat() }, { now: [letter(i)] })
        }
        best = Math.max(0, ...sizes)
        yield draw('most', sizes.length ? `All islands have a name. The largest has ${cells(best)}, so the best begins with ${best}.` : 'There is no island at all, so the best begins with 0.', { kept: islands.flat() })
        if (!water.length) { yield draw('end', `There is no water to fill, so the answer is the size of the only island: ${best}.`, { good: allOf(lake) }); return best }
        for (const p of water) {
          const land = around(p).filter((q) => nameOf(q) >= 0), met = [...new Set(land.map(nameOf))], total = 1 + met.reduce((sum, i) => sum + sizes[i], 0), better = total > best
          const twice = met.filter((i) => land.filter((q) => nameOf(q) === i).length > 1)
          text[p[0]][p[1]] = total
          if (better) { best = total; top = [p, ...met.flatMap((i) => islands[i])] }
          yield draw(met.length ? ['ask', 'join'] : 'join', `${cell(p).replace('row', 'Row')}: ${met.length ? `next to it ${met.length === 1 ? 'lies' : 'lie'} ${list(met.map(letter).sort())}. ${[...met].sort((a, b) => a - b).map((i) => sizes[i]).join(' + ')} + 1 = ${total}.` : 'only water around it, so it would stand alone with 1.'}${twice.length ? ` ${letter(twice[0])} lies on ${land.filter((q) => nameOf(q) === twice[0]).length} sides, but counts once.` : ''} ${better ? 'The best so far.' : `The best stays ${best}.`}`, { now: [p], pair: met.flatMap((i) => islands[i]), kept: islands.filter((_, i) => !met.includes(i)).flat() }, { pair: met.map(letter) }, land.map((q) => [p, q]))
        }
        yield draw('end', `Every cell of water shows what it would bring. The largest number is ${best}.`, { good: top, kept: islands.flat().filter((q) => !has(top, q)) })
        return best
      },
      code: {
        python: `
def largest_after_filling(lake):
    rows, cols = len(lake), len(lake[0])

    def land_around(r, c):
        for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and lake[y][x] == "#":
                yield y, x

    name = [[0] * cols for _ in range(rows)]          #@ begin
    sizes = [0]                                       #@ begin
    for row in range(rows):
        for col in range(cols):
            if lake[row][col] == "." or name[row][col]:
                continue
            new, size = len(sizes), 0
            name[row][col] = new
            stack = [(row, col)]
            while stack:
                r, c = stack.pop()
                size += 1
                for y, x in land_around(r, c):
                    if not name[y][x]:
                        name[y][x] = new              #@ name
                        stack.append((y, x))
            sizes.append(size)                        #@ size

    best = max(sizes)                                 #@ most
    for r in range(rows):
        for c in range(cols):
            if lake[r][c] == ".":
                met = {name[y][x] for y, x in land_around(r, c)}    #@ ask
                best = max(best, 1 + sum(sizes[i] for i in met))    #@ join
    return best                                       #@ end
`,
        js: `
function largestAfterFilling(lake) {
  const rows = lake.length, cols = lake[0].length;
  const landAround = (r, c) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
    .filter(([y, x]) => y >= 0 && y < rows && lake[y][x] === "#");

  const name = lake.map(() => Array(cols).fill(0));   //@ begin
  const sizes = [0];                                  //@ begin
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (lake[row][col] === "." || name[row][col]) continue;
      const stack = [[row, col]];
      let size = 0;
      name[row][col] = sizes.length;
      while (stack.length > 0) {
        const [r, c] = stack.pop();
        size++;
        for (const [y, x] of landAround(r, c)) {
          if (name[y][x]) continue;
          name[y][x] = sizes.length;                  //@ name
          stack.push([y, x]);
        }
      }
      sizes.push(size);                               //@ size
    }
  }

  let best = 0;
  for (const size of sizes) best = Math.max(best, size);   //@ most
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (lake[r][c] === "#") continue;
      const met = new Set(landAround(r, c).map(([y, x]) => name[y][x]));   //@ ask
      let total = 1;
      for (const i of met) total += sizes[i];
      best = Math.max(best, total);                   //@ join
    }
  }
  return best;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int largestAfterFilling(String[] lake) {
    int rows = lake.length, cols = lake[0].length(), best = 0;
    int[][] name = new int[rows][cols];               //@ begin
    List<Integer> sizes = new ArrayList<>(List.of(0));   //@ begin
    for (int row = 0; row < rows; row++) {
      for (int col = 0; col < cols; col++) {
        if (lake[row].charAt(col) == '.' || name[row][col] > 0) continue;
        Deque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[] {row, col});
        name[row][col] = sizes.size();
        int size = 0;
        while (!stack.isEmpty()) {
          int[] p = stack.pop();
          size++;
          for (int[] d : AROUND) {
            int y = p[0] + d[0], x = p[1] + d[1];
            if (!isLand(lake, y, x) || name[y][x] > 0) continue;
            name[y][x] = sizes.size();                //@ name
            stack.push(new int[] {y, x});
          }
        }
        sizes.add(size);                              //@ size
        best = Math.max(best, size);                  //@ most
      }
    }
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (lake[r].charAt(c) == '#') continue;
        Set<Integer> met = new HashSet<>();
        for (int[] d : AROUND) {
          int y = r + d[0], x = c + d[1];
          if (isLand(lake, y, x)) met.add(name[y][x]);   //@ ask
        }
        int total = 1;
        for (int i : met) total += sizes.get(i);
        best = Math.max(best, total);                 //@ join
      }
    }
    return best;                                      //@ end
  }

  static boolean isLand(String[] lake, int r, int c) {
    boolean inside = r >= 0 && r < lake.length && c >= 0 && c < lake[0].length();
    return inside && lake[r].charAt(c) == '#';
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<pair<int, int>> landAround(const vector<string>& lake, int r, int c) {
  int rows = lake.size(), cols = lake[0].size();
  vector<pair<int, int>> out;
  for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
    int y = r + dy, x = c + dx;
    bool inside = y >= 0 && y < rows && x >= 0 && x < cols;
    if (inside && lake[y][x] == '#') out.push_back({y, x});
  }
  return out;
}

int largestAfterFilling(const vector<string>& lake) {
  int rows = lake.size(), cols = lake[0].size();
  vector<vector<int>> name(rows, vector<int>(cols, 0));   //@ begin
  vector<int> sizes = {0};                            //@ begin
  for (int row = 0; row < rows; row++) {
    for (int col = 0; col < cols; col++) {
      if (lake[row][col] == '.' || name[row][col]) continue;
      vector<pair<int, int>> stack = {{row, col}};
      name[row][col] = sizes.size();
      int size = 0;
      while (!stack.empty()) {
        auto [r, c] = stack.back();
        stack.pop_back();
        size++;
        for (auto [y, x] : landAround(lake, r, c)) {
          if (name[y][x]) continue;
          name[y][x] = sizes.size();                  //@ name
          stack.push_back({y, x});
        }
      }
      sizes.push_back(size);                          //@ size
    }
  }
  int best = *max_element(sizes.begin(), sizes.end());   //@ most
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (lake[r][c] == '#') continue;
      set<int> met;
      for (auto [y, x] : landAround(lake, r, c)) met.insert(name[y][x]);   //@ ask
      int total = 1;
      for (int i : met) total += sizes[i];
      best = max(best, total);                        //@ join
    }
  }
  return best;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts an island once for each side it touches',
      js: `
function largestAfterFilling(lake) {
  const name = lake.map((row) => [...row].map(() => 0)), sizes = [0];
  const landAround = (r, c) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
    .filter(([y, x]) => lake[y] && lake[y][x] === "#");
  let best = 0;
  lake.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === "." || name[r][c]) return;
    const cells = [[r, c]];
    name[r][c] = sizes.length;
    for (const [a, b] of cells) {
      for (const [y, z] of landAround(a, b)) if (!name[y][z]) { name[y][z] = sizes.length; cells.push([y, z]); }
    }
    sizes.push(cells.length);
  }));
  lake.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === "#") return;
    const met = landAround(r, c).map(([y, z]) => name[y][z]);
    best = Math.max(best, met.reduce((sum, i) => sum + sizes[i], 1));
  }));
  return best || sizes[1];
}
`,
    },
    {
      name: 'Only makes the largest island one cell longer',
      js: `
function largestAfterFilling(lake) {
  const seen = lake.map((row) => [...row].map(() => false));
  let best = 0, water = false;
  lake.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === ".") { water = true; return; }
    if (seen[r][c]) return;
    let size = 0;
    const stack = [[r, c]];
    seen[r][c] = true;
    while (stack.length) {
      const [a, b] = stack.pop();
      size++;
      for (const [y, z] of [[a - 1, b], [a, b + 1], [a + 1, b], [a, b - 1]]) {
        if (lake[y] && lake[y][z] === "#" && !seen[y][z]) { seen[y][z] = true; stack.push([y, z]); }
      }
    }
    best = Math.max(best, size);
  }));
  return best + (water ? 1 : 0);
}
`,
    },
    {
      name: 'Joins the two largest islands wherever they are',
      js: `
function largestAfterFilling(lake) {
  const seen = lake.map((row) => [...row].map(() => false)), sizes = [];
  let water = false;
  lake.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === ".") { water = true; return; }
    if (seen[r][c]) return;
    let size = 0;
    const stack = [[r, c]];
    seen[r][c] = true;
    while (stack.length) {
      const [a, b] = stack.pop();
      size++;
      for (const [y, z] of [[a - 1, b], [a, b + 1], [a + 1, b], [a, b - 1]]) {
        if (lake[y] && lake[y][z] === "#" && !seen[y][z]) { seen[y][z] = true; stack.push([y, z]); }
      }
    }
    sizes.push(size);
  }));
  sizes.sort((a, b) => b - a);
  return (sizes[0] ?? 0) + (sizes[1] ?? 0) + (water ? 1 : 0);
}
`,
    },
    {
      name: 'Always adds 1, even if there is no water',
      js: `
function largestAfterFilling(lake) {
  const name = lake.map((row) => [...row].map(() => 0)), sizes = [0];
  const landAround = (r, c) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]
    .filter(([y, x]) => lake[y] && lake[y][x] === "#");
  let best = 0;
  lake.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === "." || name[r][c]) return;
    const cells = [[r, c]];
    name[r][c] = sizes.length;
    for (const [a, b] of cells) {
      for (const [y, z] of landAround(a, b)) if (!name[y][z]) { name[y][z] = sizes.length; cells.push([y, z]); }
    }
    sizes.push(cells.length);
  }));
  lake.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === "#") return;
    const met = [...new Set(landAround(r, c).map(([y, z]) => name[y][z]))];
    best = Math.max(best, met.reduce((sum, i) => sum + sizes[i], 1));
  }));
  return best || sizes[1] + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the same island twice', text: 'The new cell can lie in a bay, with the same island on two or three sides. Its size counts once. That is what the names are for: collect them in a set, then each one appears only once.', wrong: 'Counts an island once for each side it touches', shows: { lake: ['##', '#.'] } },
    { title: 'Starting from the largest island', text: 'It sounds clever to put the new cell at the largest island. But two small islands around one cell can be more together. So every cell of water has to be looked at.', wrong: 'Only makes the largest island one cell longer', shows: { lake: ['###..##.##'] } },
    { title: 'Joining islands that are too far apart', text: 'One cell joins only islands that lie next to it. If two cells of water lie between them, they stay apart, however large they are.', wrong: 'Joins the two largest islands wherever they are', shows: { lake: ['##..##'] } },
    { title: 'Forgetting the map without water', text: 'If all is land, no cell of water is ever looked at. A best value that began at 0 would then stay 0, and one that always adds 1 gives more cells than the map has.', wrong: 'Always adds 1, even if there is no water', shows: { lake: ['##', '##'] } },
  ],
  questions: [
    { q: 'Why is it not enough to write the size into each cell?', a: 'Because the size does not say which island it is. If a 3 lies above the new cell and another 3 on its left, it can be the same island or a second one of the same size. Only the name settles that.' },
    { q: 'Can it be done without a second grid?', a: 'Yes, if you may change the map. Write the number of the island directly into its cells, beginning with 2, if 0 and 1 already stand for water and land. A cell with a number of 2 or more is then known to be counted.' },
    { q: 'Can the islands also do the work?', a: 'Yes. While you walk over an island, collect the cells of water at its shore, each one only once. At the end add the size of the island to all of them. After the last island every cell of water knows its sum. The work is the same.' },
    { q: 'What if two cells may be filled?', a: 'Then it gets much harder. The two can lie next to each other and make a bridge, so the best single cells do not help. Trying all pairs works only on small maps.' },
    { q: 'What if land is added again and again, and each time the largest island is asked for?', a: 'Then keep the islands in a union-find structure. A new cell joins the groups of its neighbours, and each group knows its size. Nothing has to be numbered anew.' },
  ],
  related: ['size-of-the-largest-island', 'count-the-islands', 'shortest-bridge-between-two-islands', 'largest-group-after-each-link', 'length-of-the-coast'],
}
