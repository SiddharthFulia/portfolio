const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const SIDES = [[-1, 0, 'above'], [0, 1, 'on the right'], [1, 0, 'below'], [0, -1, 'on the left']]
const cell = ([r, c]) => `row ${r}, column ${c}`
const list = (words) => words.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const sides = (n) => (n === 1 ? '1 side' : `${n} sides`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const landIn = (map) => map.flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : [])))
const isLand = (map, r, c) => map[r]?.[c] === '#'
// the map with a ring of sea around it. Row r, column c of the map is cell [r + 1, c + 1] there
const at = ([r, c]) => [r + 1, c + 1]
const withSea = (map, texts = {}) => {
  const cols = map[0].length, sea = Array(cols + 2).fill('.')
  return { rows: [sea, ...map.map((row, r) => ['.', ...[...row].map((x, c) => texts[`${r},${c}`] ?? x), '.']), sea], left: ['', ...range(map.length), ''], top: ['', ...range(cols), ''] }
}

export default {
  rank: 569,
  title: 'Length of the coast',
  also: ['island perimeter', 'perimeter of a shape in a grid', 'outline length of grid cells'],
  level: 'easy',
  sections: ['geometry'],
  tags: ['matrix', 'counting', 'geometry'],
  topics: ['arrays'],
  about: 'A map is made of land and water cells. On how many sides does land touch water or the edge of the map?',

  task: [
    'A sailor has drawn the map of an island on squared paper: `#` is a cell of land, `.` is water. All around the map there is more water. The sailor now wants to know how long the coast is.',
    'The coast runs along the sides of the cells. Every side with land on one of its two sides and water on the other counts 1. The edge of the map counts as well if there is land at it, and so does the shore of a lake inside the island.',
    'Return the length of the whole coast. If the map shows several islands, add up their coasts. Without land it is 0.',
  ],
  call: {
    name: 'coastLength',
    takes: { map: { type: 'string[]', label: 'Rows of the map', least: 1, upTo: 300, most: 6 } },
    gives: 'int',
    valid({ map }) {
      if (!map[0].length || map.some((row) => row.length !== map[0].length)) return 'Map: all rows need the same number of cells, at least one.'
      if (map[0].length > 300) return 'Map: at most 300 cells in a row.'
      if (map.some((row) => /[^#.]/.test(row))) return 'Map: use # for land and . for water.'
    },
  },
  examples: [
    { in: { map: ['.##.', '#.##', '####'] }, out: 18, why: 'The outer coast has 14 sides: 3 on the left, 3 on the right, 4 at the top and 4 at the bottom. The lake in the middle adds 4 more.' },
    { in: { map: ['##', '##'] }, out: 8, why: 'Each of the four cells has two sides at the edge of the map. The sides between the cells are no coast.' },
    { in: { map: ['#.#'] }, out: 8, why: 'Two islands of one cell each. A single cell has a coast of 4.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That is up to 90,000 cells. The coast can be 180,000 long, if land and water lie like the squares of a chessboard.' },
    { is: 'There may be no water at all, or no land', so: 'If all is land, the coast is the edge of the map.', met: ({ map }) => !map.join('').includes('.') || !map.join('').includes('#') },
  ],
  hints: [
    'Take a single cell of land. Which of its four sides are coast, and which are not?',
    'A land cell on its own has 4 sides at the water. What happens to this number when a second land cell is put next to it?',
    'Walk along one row from the left edge to the right one. How often do you step onto land, and how often do you step off it again?',
  ],
  asks: {
    views: { map: { type: 'grid', label: 'solid = land. The outer ring is the open sea', look: 'map' } },
    *steps({ map }) {
      const draw = (say, tone = {}, arrows = []) => ({ say, map: { ...withSea(map), tone, arrows } })
      yield draw('The map of an island with 9 cells of land. Beyond the edge of the map there is water on all sides.')
      yield draw('Row 1, column 0 has water above, on the left and on the right. The land below it is no coast. So this cell has 3 sides at the water.', { now: [at([1, 0])], good: [[1, 1], [2, 0], [2, 2]], bad: [at([2, 0])] }, [[at([1, 0]), [1, 1]], [at([1, 0]), [2, 0]], [at([1, 0]), [2, 2]]])
      yield draw('The lake has a shore too. All of its 4 sides count.', { pair: [at([1, 1])] }, [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([a, b]) => [at([1 + a, 1 + b]), at([1, 1])]))
      yield draw('This cell of water touches the island on two sides, so it counts twice. Sides are counted, not cells.', { pair: [at([0, 3])] }, [[at([0, 2]), at([0, 3])], [at([1, 3]), at([0, 3])]])
      yield draw('Asked for is the number of all such sides. Here it is 14 on the outside and 4 at the lake, together 18.', { good: landIn(map).map(at) })
    },
  },
  cases: [
    { name: 'One cell of land', in: { map: ['#'] } },
    { name: 'Only water', in: { map: ['...', '...'] } },
    { name: 'Only land', in: { map: ['###', '###', '###'] } },
    { name: 'Land away from the edge', in: { map: ['.....', '.##..', '.....'] } },
    { name: 'A lake of two cells', in: { map: ['####', '#..#', '####'] } },
    { name: 'A bay that is open at the top', in: { map: ['#.#', '#.#', '###'] } },
    { name: 'A single column', in: { map: ['#', '#', '.', '#'] } },
    { name: 'Touching at a corner only', in: { map: ['#.', '.#'] } },
    { name: 'A long narrow spit', in: { map: ['######', '#.....', '#.....'] } },
    { name: 'An island in a lake', in: { map: ['#####', '#...#', '#.#.#', '#...#', '#####'] } },
  ],
  large: [300],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 6), land = r.pick([0.4, 0.6, 0.85])
    return { map: r.list(rows, () => r.list(cols, () => (r.chance(land) ? '#' : '.')).join('')) }
  },
  worst: (n) => ({ map: range(n).map((r) => range(n).map((c) => ((r + c) % 2 ? '.' : '#')).join('')) }),

  approaches: [
    {
      id: 'four-sides-of-each-cell',
      name: 'Look at the four sides of each land cell',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'With r rows and c columns: at most four looks for each of the r · c cells.',
      idea: [
        'Go through all cells of land and look at what lies above, below, on the left and on the right. If there is water, or if the map ends there, this side belongs to the coast, so add 1.',
      ],
      right: 'Every side of the coast has land on exactly one of its two sides. It is found from this land cell and from no other place, so it is counted once. A side between two land cells is looked at from both, and neither counts it.',
      use: 'The way that follows the task word by word. Nothing can go wrong except at the edge of the map.',
      views: { map: { type: 'grid', label: 'number = sides of this cell at the water', look: 'map' } },
      *steps({ map }) {
        const texts = {}, done = []
        let coast = 0
        const draw = (say, tone = {}, arrows = []) => ({ map: { ...withSea(map, texts), tone, arrows }, say, vars: { coast } })
        yield { at: 'begin', ...draw('The coast is 0 so far. Take the cells of land one after the other.') }
        for (const p of landIn(map)) {
          const wet = SIDES.filter(([a, b]) => !isLand(map, p[0] + a, p[1] + b)), dry = SIDES.filter((s) => !wet.includes(s))
          coast += wet.length
          texts[p.join()] = wet.length
          const [y, x] = at(p)
          yield { at: ['look', 'add'], ...draw(`${cell(p)[0].toUpperCase()}${cell(p).slice(1)}: ${wet.length ? `water ${list(wet.map((s) => s[2]))}. ${sides(wet.length)} more, ${coast} so far.` : `land on all four sides, so nothing is added. It stays ${coast}.`}`, { kept: done.map(at), pair: dry.map(([a, b]) => [y + a, x + b]), now: [[y, x]] }, wet.map(([a, b]) => [[y, x], [y + a, x + b]])) }
          done.push(p)
        }
        yield { at: 'end', ...draw(done.length ? `All land cells are done. The coast is ${coast} long.` : 'There is no land, so there is no coast.', { good: done.map(at) }) }
        return coast
      },
      code: {
        python: `
def coast_length(map):
    rows, cols = len(map), len(map[0])
    coast = 0                                       #@ begin
    for r in range(rows):
        for c in range(cols):
            if map[r][c] == ".":
                continue
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                inside = 0 <= y < rows and 0 <= x < cols
                if not inside or map[y][x] == ".":  #@ look
                    coast += 1                      #@ add
    return coast                                    #@ end
`,
        js: `
function coastLength(map) {
  const rows = map.length, cols = map[0].length;
  let coast = 0;                                    //@ begin
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (map[r][c] === ".") continue;
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        const inside = y >= 0 && y < rows && x >= 0 && x < cols;
        if (!inside || map[y][x] === ".") coast++;  //@ look add
      }
    }
  }
  return coast;                                     //@ end
}
`,
        java: `
class Solution {
  static final int[][] AROUND = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

  static int coastLength(String[] map) {
    int rows = map.length, cols = map[0].length();
    int coast = 0;                                  //@ begin
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (map[r].charAt(c) == '.') continue;
        for (int[] d : AROUND) {
          int y = r + d[0], x = c + d[1];
          boolean inside = y >= 0 && y < rows && x >= 0 && x < cols;
          if (!inside || map[y].charAt(x) == '.') coast++;   //@ look add
        }
      }
    }
    return coast;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int coastLength(const vector<string>& map) {
  int rows = map.size(), cols = map[0].size();
  int coast = 0;                                    //@ begin
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (map[r][c] == '.') continue;
      for (auto [dy, dx] : {pair{-1, 0}, pair{0, 1}, pair{1, 0}, pair{0, -1}}) {
        int y = r + dy, x = c + dx;
        bool inside = y >= 0 && y < rows && x >= 0 && x < cols;
        if (!inside || map[y][x] == '.') coast++;   //@ look add
      }
    }
  }
  return coast;                                     //@ end
}
`,
      },
    },
    {
      id: 'four-minus-two-per-pair',
      name: 'Four per cell, minus two for each touching pair',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Two looks per land cell, above and to the left. The other two sides are seen from the neighbours over there.',
      idea: [
        'Cut the island into its cells and pull them apart. Now each one is an island of its own with 4 sides at the water.',
        'Push them together again. Wherever two cells meet, two sides vanish, one of each cell. So the coast is 4 times the number of land cells, minus 2 times the number of touching pairs.',
        'To meet each pair only once, let every cell ask just upwards and to the left.',
      ],
      right: 'Each of the 4 sides of a land cell touches either water or another land cell. The second kind always comes in twos, since the neighbour has the same side from the other direction. Taking away 2 per pair leaves exactly the sides at the water. No pair reaches over the edge of the map, because no land lies beyond it. The code only has to take care not to look outside the map.',
      use: 'When you want to know how the coast changes: a new land cell adds 4 and takes away 2 for each neighbour that is land already.',
      views: { map: { type: 'grid', label: 'solid = land that is still to come', look: 'map' } },
      *steps({ map }) {
        const texts = {}, done = []
        let land = 0, pairs = 0
        const draw = (say, tone = {}, arrows = []) => ({ map: { ...withSea(map, texts), tone, arrows }, say, vars: { land, pairs } })
        yield { at: 'begin', ...draw('Count two things: the cells of land, and the pairs of land cells that share a side.') }
        for (const p of landIn(map)) {
          const near = [SIDES[0], SIDES[3]].filter(([a, b]) => isLand(map, p[0] + a, p[1] + b)), [y, x] = at(p)
          land++
          pairs += near.length
          texts[p.join()] = land
          yield { at: near.length ? ['land', 'pair'] : 'land', ...draw(`Land cell number ${land}. ${near.length ? `There is land ${list(near.map((s) => s[2]))}, so ${near.length === 1 ? 'one more pair touches' : 'two more pairs touch'}: ${pairs} in all.` : 'No land above or on the left, so no pair.'}`, { kept: done.map(at), pair: near.map(([a, b]) => [y + a, x + b]), now: [[y, x]] }, near.map(([a, b]) => [[y, x], [y + a, x + b]])) }
          done.push(p)
        }
        const coast = 4 * land - 2 * pairs
        yield { at: 'end', ...draw(land ? `${land} cells have ${4 * land} sides. ${pairs === 1 ? 'The one pair hides' : `The ${pairs} pairs hide`} ${2 * pairs} of them. ${4 * land} − ${2 * pairs} = ${coast}.` : 'There is no land, so there is no coast.', { good: done.map(at) }) }
        return coast
      },
      code: {
        python: `
def coast_length(map):
    land = pairs = 0                                #@ begin
    for r in range(len(map)):
        for c in range(len(map[0])):
            if map[r][c] == ".":
                continue
            land += 1                               #@ land
            if r > 0 and map[r - 1][c] == "#":      #@ pair
                pairs += 1                          #@ pair
            if c > 0 and map[r][c - 1] == "#":      #@ pair
                pairs += 1                          #@ pair
    return 4 * land - 2 * pairs                     #@ end
`,
        js: `
function coastLength(map) {
  let land = 0, pairs = 0;                          //@ begin
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[0].length; c++) {
      if (map[r][c] === ".") continue;
      land++;                                       //@ land
      if (r > 0 && map[r - 1][c] === "#") pairs++;  //@ pair
      if (c > 0 && map[r][c - 1] === "#") pairs++;  //@ pair
    }
  }
  return 4 * land - 2 * pairs;                      //@ end
}
`,
        java: `
class Solution {
  static int coastLength(String[] map) {
    int land = 0, pairs = 0;                        //@ begin
    for (int r = 0; r < map.length; r++) {
      for (int c = 0; c < map[0].length(); c++) {
        if (map[r].charAt(c) == '.') continue;
        land++;                                     //@ land
        if (r > 0 && map[r - 1].charAt(c) == '#') pairs++;   //@ pair
        if (c > 0 && map[r].charAt(c - 1) == '#') pairs++;   //@ pair
      }
    }
    return 4 * land - 2 * pairs;                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int coastLength(const vector<string>& map) {
  int land = 0, pairs = 0;                          //@ begin
  for (int r = 0; r < (int)map.size(); r++) {
    for (int c = 0; c < (int)map[0].size(); c++) {
      if (map[r][c] == '.') continue;
      land++;                                       //@ land
      if (r > 0 && map[r - 1][c] == '#') pairs++;   //@ pair
      if (c > 0 && map[r][c - 1] == '#') pairs++;   //@ pair
    }
  }
  return 4 * land - 2 * pairs;                      //@ end
}
`,
      },
    },
    {
      id: 'every-landing-counts-twice',
      name: 'Walk across and count the landings',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'Each cell is crossed twice, once along its row and once along its column, with one comparison each time.',
      idea: [
        'Cross the map in a straight line, along one row from the left to the right. You begin at sea and end at sea. So as often as you step onto land, you also step off it again.',
        'Each of these steps crosses the coast, at an upright side. Do this for every row, count only the landings, and double the number at the end.',
        'The sides that lie flat are found in the same way: walk down every column from the top.',
      ],
      right: 'An upright side of the coast is crossed by exactly one row, a flat one by exactly one column. Between two landings there has to be a step back into the water, and at the end you are in the water again. So landings and departures are equally many, and twice the landings is the whole coast.',
      use: 'When the map arrives row by row or is stored as stretches of land: every stretch is one landing along its row. For the columns keep the row above: land below water is a landing too. The same thought measures any outline whose sides are all upright or flat.',
      views: { map: { type: 'grid', label: 'an arrow = a step onto land', look: 'map' } },
      *steps({ map }) {
        const rows = map.length, cols = map[0].length
        let landings = 0
        const draw = (say, tone = {}, arrows = []) => ({ map: { ...withSea(map), tone, arrows }, say, vars: { landings } })
        const tell = (name, n) => (n ? `${name}: you step onto land ${times(n)}, and off it ${times(n)}. ${landings} ${landings === 1 ? 'landing' : 'landings'} so far.` : `${name}: nothing but water, no landing.`)
        yield { at: 'begin', ...draw('Every walk begins and ends at sea. Count the steps from water onto land.') }
        for (let r = 0; r < rows; r++) {
          const on = range(cols).filter((c) => isLand(map, r, c) && !isLand(map, r, c - 1))
          landings += on.length
          yield { at: on.length ? ['across', 'land-across'] : 'across', ...draw(tell(`Along row ${r}`, on.length), { pair: range(cols).filter((c) => isLand(map, r, c)).map((c) => at([r, c])) }, on.map((c) => [at([r, c - 1]), at([r, c])])) }
        }
        for (let c = 0; c < cols; c++) {
          const on = range(rows).filter((r) => isLand(map, r, c) && !isLand(map, r - 1, c))
          landings += on.length
          yield { at: on.length ? ['down', 'land-down'] : 'down', ...draw(tell(`Down column ${c}`, on.length), { pair: range(rows).filter((r) => isLand(map, r, c)).map((r) => at([r, c])) }, on.map((r) => [at([r - 1, c]), at([r, c])])) }
        }
        yield { at: 'end', ...draw(landings ? `${landings} landings and as many departures: the coast is 2 · ${landings} = ${2 * landings} long.` : 'Nobody has stepped onto land, so there is no coast.', { good: landIn(map).map(at) }) }
        return 2 * landings
      },
      code: {
        python: `
def coast_length(map):
    rows, cols = len(map), len(map[0])
    landings = 0                                    #@ begin
    for r in range(rows):
        before = "."
        for c in range(cols):
            if map[r][c] == "#" and before == ".":  #@ across
                landings += 1                       #@ land-across
            before = map[r][c]
    for c in range(cols):
        before = "."
        for r in range(rows):
            if map[r][c] == "#" and before == ".":  #@ down
                landings += 1                       #@ land-down
            before = map[r][c]
    return 2 * landings                             #@ end
`,
        js: `
function coastLength(map) {
  const rows = map.length, cols = map[0].length;
  let landings = 0;                                 //@ begin
  for (let r = 0; r < rows; r++) {
    let before = ".";
    for (let c = 0; c < cols; c++) {
      if (map[r][c] === "#" && before === ".") landings++;   //@ across land-across
      before = map[r][c];
    }
  }
  for (let c = 0; c < cols; c++) {
    let before = ".";
    for (let r = 0; r < rows; r++) {
      if (map[r][c] === "#" && before === ".") landings++;   //@ down land-down
      before = map[r][c];
    }
  }
  return 2 * landings;                              //@ end
}
`,
        java: `
class Solution {
  static int coastLength(String[] map) {
    int rows = map.length, cols = map[0].length();
    int landings = 0;                               //@ begin
    for (int r = 0; r < rows; r++) {
      char before = '.';
      for (int c = 0; c < cols; c++) {
        if (map[r].charAt(c) == '#' && before == '.') landings++;   //@ across land-across
        before = map[r].charAt(c);
      }
    }
    for (int c = 0; c < cols; c++) {
      char before = '.';
      for (int r = 0; r < rows; r++) {
        if (map[r].charAt(c) == '#' && before == '.') landings++;   //@ down land-down
        before = map[r].charAt(c);
      }
    }
    return 2 * landings;                            //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int coastLength(const vector<string>& map) {
  int rows = map.size(), cols = map[0].size();
  int landings = 0;                                 //@ begin
  for (int r = 0; r < rows; r++) {
    char before = '.';
    for (int c = 0; c < cols; c++) {
      if (map[r][c] == '#' && before == '.') landings++;   //@ across land-across
      before = map[r][c];
    }
  }
  for (int c = 0; c < cols; c++) {
    char before = '.';
    for (int r = 0; r < rows; r++) {
      if (map[r][c] == '#' && before == '.') landings++;   //@ down land-down
      before = map[r][c];
    }
  }
  return 2 * landings;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the sides at the edge of the map',
      js: `
function coastLength(map) {
  let coast = 0;
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[0].length; c++) {
      if (map[r][c] === ".") continue;
      for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
        if (map[y] && map[y][x] === ".") coast++;
      }
    }
  }
  return coast;
}
`,
    },
    {
      name: 'Counts the land cells at the water instead of their sides',
      js: `
function coastLength(map) {
  let coast = 0;
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[0].length; c++) {
      if (map[r][c] === ".") continue;
      const wet = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].some(([y, x]) => !map[y] || map[y][x] !== "#");
      if (wet) coast++;
    }
  }
  return coast;
}
`,
    },
    {
      name: 'Takes away only one side for each touching pair',
      js: `
function coastLength(map) {
  let land = 0, pairs = 0;
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[0].length; c++) {
      if (map[r][c] === ".") continue;
      land++;
      if (r > 0 && map[r - 1][c] === "#") pairs++;
      if (c > 0 && map[r][c - 1] === "#") pairs++;
    }
  }
  return 4 * land - pairs;
}
`,
    },
    {
      name: 'Leaves out the shores of the lakes',
      js: `
function coastLength(map) {
  const rows = map.length, cols = map[0].length;
  const cell = (r, c) => (map[r] && map[r][c]) || ".";
  const seen = new Set(["-1,-1"]), sea = [[-1, -1]];
  let coast = 0;
  for (const [r, c] of sea) {
    for (const [y, x] of [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]]) {
      if (y < -1 || y > rows || x < -1 || x > cols) continue;
      if (cell(y, x) === "#") coast++;
      else if (!seen.has(y + "," + x)) { seen.add(y + "," + x); sea.push([y, x]); }
    }
  }
  return coast;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the edge of the map', text: 'Land at the edge has a coast there, although no cell of water is drawn. Asking only for a `.` among the neighbours misses all of these sides.', wrong: 'Forgets the sides at the edge of the map', shows: { map: ['##', '##'] } },
    { title: 'Counting cells', text: 'A cell of land can be at the water on up to four sides, and each of them counts. The length of the coast is a number of sides.', wrong: 'Counts the land cells at the water instead of their sides', shows: { map: ['#.#'] } },
    { title: 'Taking away 1 per pair', text: 'When two cells touch, both lose a side. Two cells side by side have a coast of 8 − 2 = 6, not 7.', wrong: 'Takes away only one side for each touching pair', shows: { map: ['##'] } },
    { title: 'Walking around the outside only', text: 'Following the outer coast like a hiker finds every bay, but never a lake. Here the shore of a lake belongs to the coast too.', wrong: 'Leaves out the shores of the lakes', shows: { map: ['###', '#.#', '###'] } },
  ],
  questions: [
    { q: 'Why does it not matter how many islands there are?', a: 'Because a side of the coast only depends on the two cells next to it. Nobody has to know to which island they belong, so no search is needed.' },
    { q: 'What if only the outer coast is asked for?', a: 'Then you have to tell lakes from the sea. Start a flood fill in the open water around the map and count every step from this water that would lead onto land. Lakes are never reached.' },
    { q: 'How does the coast change when one cell becomes land?', a: 'It grows by 4 and shrinks by 2 for each neighbour that is land. With two such neighbours nothing changes, with three or four the coast even gets shorter.' },
    { q: 'Can two islands of the same size have different coasts?', a: 'Yes. Four cells in a square have a coast of 8, four cells in a row have 10. The more pairs touch, the shorter the coast.' },
    { q: 'Is the length of the coast always even?', a: 'Yes. Along each row and each column you leave the land as often as you step onto it, so the sides come in twos.' },
  ],
  related: ['count-the-islands', 'size-of-the-largest-island', 'fill-an-area-with-colour'],
}
