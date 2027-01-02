const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const named = (one, list) => `${one}${list.length === 1 ? '' : 's'} ${words(list)}`
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
// The whole world as rows of # and .
const planOf = ({ wide, high, walls }) => range(0, high).map((r) => range(0, wide).map((c) => (walls.some(([left, top, right, bottom]) => left <= c && c <= right && top <= r && r <= bottom) ? '#' : '.')))
// Where a column (a, b = 0, 2) or a row (1, 3) can look different from the one before it
const freshOf = (size, walls, a, b) => [...new Set([0, ...walls.flatMap((w) => [w[a], w[b] + 1])])].filter((x) => x < size).sort((x, y) => x - y)
// Names of the columns that are pushed together: 0-2, 3, 4-5
const spansOf = (fresh, size) => fresh.map((x, i) => { const last = (fresh[i + 1] ?? size) - 1; return last === x ? `${x}` : `${x}-${last}` })
const freeOf = (plan) => plan.flatMap((row, r) => row.flatMap((x, c) => (x === '#' ? [] : [[r, c]])))
// All lands of a plan, in the order in which their first squares are read
function landsOf(plan) {
  const map = plan.map((row) => [...row]), lands = []
  for (const [r, c] of freeOf(plan)) {
    if (map[r][c] !== '.') continue
    const name = LETTERS[lands.length % 52], land = [[r, c]]
    map[r][c] = name
    for (const [y, x] of land) for (const [b, a] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) if (map[b]?.[a] === '.') { map[b][a] = name; land.push([b, a]) }
    lands.push(land)
  }
  return lands
}
const lettered = (plan, lands) => { const map = plan.map((row) => [...row]); lands.forEach((land, i) => land.forEach(([r, c]) => { map[r][c] = LETTERS[i % 52] })); return map }
const picture = (rows, tone = {}, top = range(0, rows[0].length), left = range(0, rows.length)) => ({ rows, top, left, tone })

export default {
  rank: 779,
  title: 'Areas between lines on a huge board',
  known: ['coordinate compression', 'flood fill'],
  also: ['compress coordinates', 'count regions on a large grid', 'number of areas divided by lines', 'grid compression'],
  level: 'hard',
  sections: ['matrices', 'geometry'],
  parts: { geometry: 'rectangles' },
  tags: ['coordinate compression', 'matrix', 'depth-first search', 'union-find', 'sweep line'],
  topics: ['graph-traversal', 'sorting', 'dsu'],
  about: 'A flat world has a billion squares per side and a few hundred straight walls. Into how many separate areas do they divide it?',

  task: [
    'A computer game is played on a flat world of squares. It is `wide` columns wide and `high` rows high, up to a billion each way. Players have built walls in it. Each wall is a straight piece of one row or of one column and is given as `[left, top, right, bottom]`: its first and last column, its first and last row, all included.',
    'A figure walks up, down, left and right from square to square. It cannot walk slantwise, not through a wall and not over the edge of the world. All free squares that it can reach from one place form a **land**.',
    'Return how many lands there are. Walls may touch, cross and lie on each other. Columns and rows are numbered from 0.',
  ],
  call: {
    name: 'countLands',
    takes: {
      wide: { type: 'int', label: 'Columns', min: 1, max: 1000000000, most: 10 },
      high: { type: 'int', label: 'Rows', min: 1, max: 1000000000, most: 8 },
      walls: { type: 'int[][]', label: '[left, top, right, bottom]', min: 0, max: 999999999, least: 0, upTo: 500, most: 8 },
    },
    gives: 'int',
    valid({ wide, high, walls }) {
      for (const w of walls) {
        if (w.length !== 4) return 'Walls: each one needs four numbers, such as [3, 0, 3, 7].'
        const [left, top, right, bottom] = w
        if (left > right || top > bottom) return `Walls: [${w.join(', ')}] ends before it begins.`
        if (left !== right && top !== bottom) return `Walls: [${w.join(', ')}] is no straight line. Left and right have to be equal, or top and bottom.`
        if (right >= wide || bottom >= high) return `Walls: [${w.join(', ')}] reaches out of the world. The last square is in column ${wide - 1}, row ${high - 1}.`
      }
    },
  },
  examples: [
    { in: { wide: 10, high: 8, walls: [[3, 0, 3, 7], [6, 0, 6, 2], [0, 5, 2, 5], [7, 5, 9, 5], [6, 6, 6, 7]] }, out: 4, why: 'The wall in column 3 cuts the world in two, and the one in row 5 cuts the left part again. On the right, only the corner at the bottom is closed off.' },
    { in: { wide: 6, high: 3, walls: [[1, 1, 4, 1]] }, out: 1, why: 'The wall touches neither the edge of the world nor another wall. You can walk around it, so it divides nothing.' },
    { in: { wide: 3, high: 3, walls: [[2, 0, 2, 1], [0, 2, 1, 2]] }, out: 2, why: 'The two walls touch only at a corner. That is enough to shut off the last square, because nobody walks slantwise.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000 columns and as many rows', so: 'That can be a billion times a billion squares. Even one step for each column would be too much.' },
    { is: '0 to 500 walls', so: 'Few walls, so most columns look exactly like their neighbours.' },
    { is: 'Walls may touch, cross and lie on each other' },
  ],
  hints: [
    'Imagine two walls with a million empty columns between them. Would there be more lands or fewer if it were only one empty column?',
    'Two neighbouring columns with walls in exactly the same rows: take one of them out and push the world together. What happens to the lands?',
    'You need not compare columns to find those that can go. Where does a column begin to look different from the one to its left? Ask the ends of the walls.',
  ],
  asks: {
    views: { world: { type: 'grid', look: 'map', label: 'the world, walls are filled' } },
    *steps(input) {
      const plan = planOf(input), lands = landsOf(plan)
      const draw = (say, tone, rows = plan) => ({ say, vars: {}, world: picture(rows, tone) })
      yield draw('A small world: 10 columns and 8 rows. The filled squares are walls, each one a straight piece of a column or a row.', {})
      yield draw('From the top left you can walk to all these squares and no further. They are one land.', { good: lands[0] })
      yield draw('In column 6 the wall is open in rows 3 to 5. So the squares on both sides of it are one land too.', { good: lands[1].filter(([r, c]) => c !== 6), now: [[3, 6], [4, 6], [5, 6]] })
      yield draw('These two squares touch only at a corner. Nobody walks slantwise, so there is no way from one to the other.', { bad: [[5, 6], [6, 7]] })
      yield draw('Each letter is one land, and there are four of them. The answer is the number 4.', { good: freeOf(plan) }, lettered(plan, lands))
      yield draw('Real worlds are larger, up to a billion columns and rows. The question stays the same.', {}, lettered(plan, lands))
    },
  },
  cases: [
    { name: 'No walls at all', in: { wide: 4, high: 3, walls: [] } },
    { name: 'A single square, and it is a wall', in: { wide: 1, high: 1, walls: [[0, 0, 0, 0]] } },
    { name: 'A cross', in: { wide: 5, high: 5, walls: [[2, 0, 2, 4], [0, 2, 4, 2]] } },
    { name: 'Closed only by corners', in: { wide: 5, high: 5, walls: [[2, 0, 2, 1], [3, 2, 4, 2], [0, 2, 1, 2], [2, 3, 2, 4]] } },
    { name: 'Two walls side by side', in: { wide: 6, high: 2, walls: [[2, 0, 2, 1], [3, 0, 3, 1]] } },
    { name: 'One free column between two walls', in: { wide: 7, high: 4, walls: [[2, 0, 2, 3], [4, 0, 4, 3]] } },
    { name: 'A ring that touches no edge', in: { wide: 8, high: 7, walls: [[1, 1, 6, 1], [1, 5, 6, 5], [1, 1, 1, 5], [6, 1, 6, 5]] } },
    { name: 'A ring with a door', in: { wide: 8, high: 7, walls: [[1, 1, 6, 1], [1, 5, 6, 5], [1, 1, 1, 5], [6, 1, 6, 2], [6, 4, 6, 5]] } },
    { name: 'Walls on top of each other', in: { wide: 9, high: 3, walls: [[1, 1, 5, 1], [3, 1, 8, 1], [0, 1, 2, 1], [4, 0, 4, 2]] } },
    { name: 'A long corridor', in: { wide: 1000, high: 1, walls: [[100, 0, 100, 0], [500, 0, 700, 0], [999, 0, 999, 0]] } },
  ],
  large: [50, 500],
  random(r, n) {
    const huge = n > 50, wide = huge ? 1000000000 : n ? 200 : r.int(1, 10), high = huge ? 1000000000 : n ? 200 : r.int(1, 8)
    // In a huge world many walls stand next to each other or leave one free square
    const place = (size) => (huge ? r.int(0, 199) * 5000000 + r.int(0, 2) : r.int(0, size - 1)), two = (size) => [place(size), place(size)].sort((a, b) => a - b)
    return {
      wide, high,
      walls: r.list(n ?? r.int(0, 7), () => {
        if (r.chance(0.5)) { const [a, b] = two(wide), y = place(high); return [a, y, b, y] }
        const [a, b] = two(high), x = place(wide)
        return [x, a, x, b]
      }),
    }
  },
  // Half of the walls stand upright, half lie across them: nearly every square of the small world is a land
  worst(n) {
    const size = n > 50 ? 1000000000 : 200, half = n >> 1, step = Math.floor(size / (n - half + 1))
    return { wide: size, high: size, walls: range(0, n).map((i) => (i < half ? [(i + 1) * step, i % 3 ? 0 : 1, (i + 1) * step, size - 1 - (i % 2)] : [i % 2, (i - half + 1) * step, size - 1, (i - half + 1) * step])) }
  },

  approaches: [
    {
      id: 'walk-over-every-square',
      name: 'Walk over every square',
      time: 'O(w · h)', space: 'O(w · h)',
      growth: false, // the work grows with the world, not with the walls
      cost: 'w columns and h rows. Every square is written down, and each free one is reached once and looks at its four neighbours.',
      idea: [
        'Write down the whole world and mark the walls. Then read it like a page, row by row. At a free square that has not been reached yet, a new land begins, so count it.',
        'Before you read on, walk from there over the whole land and mark all its squares, in the drawing with a letter. The list `todo` holds the squares from which you still have to look around.',
      ],
      right: 'The walk takes every step a figure can take, so it marks exactly one land. All other squares of this land have their mark when the reading comes to them. So each land is counted once, at its first square.',
      use: 'As long as the world fits into memory: a few thousand columns and rows. For a billion of each nobody has the memory, not even for one bit per square.',
      views: { world: { type: 'grid', look: 'map', label: 'the world, one letter for each land' } },
      *steps(input) {
        const plan = planOf(input), lands = landsOf(plan), all = input.wide * input.high, taken = all - freeOf(plan).length
        yield { at: 'build', say: `Wanted: the number of lands. Write down all ${some(all, 'square')} and mark the walls.${taken ? ` They fill ${taken}.` : ' There are none.'}`, vars: { lands: 0 }, world: picture(plan) }
        for (const [i, land] of lands.entries()) yield { at: land.length > 1 ? ['new', 'walk'] : 'new', say: `Row ${land[0][0]}, column ${land[0][1]} is free and has no letter yet: land ${LETTERS[i % 52]} begins. ${land.length > 1 ? `Walk as far as you can, over ${some(land.length, 'square')}.` : 'It has only this square.'}`, vars: { lands: i + 1 }, world: picture(lettered(plan, lands.slice(0, i + 1)), { kept: lands.slice(0, i).flat(), good: land, now: [land[0]] }) }
        yield { at: 'end', say: `${some(all, 'square')} looked at, ${some(lands.length, 'land')} found. A billion columns and a billion rows would make a billion times a billion squares.`, vars: { lands: lands.length }, world: picture(lettered(plan, lands), { good: lands.flat() }) }
        return lands.length
      },
      code: {
        python: `
def count_lands(wide, high, walls):
    taken = [[False] * wide for _ in range(high)]          #@ build
    for left, top, right, bottom in walls:
        for r in range(top, bottom + 1):
            for c in range(left, right + 1):
                taken[r][c] = True
    lands = 0
    for r in range(high):
        for c in range(wide):
            if taken[r][c]:
                continue
            lands += 1                                     #@ new
            taken[r][c] = True
            todo = [(r, c)]
            while todo:
                y, x = todo.pop()
                for b, a in (y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1):
                    if 0 <= b < high and 0 <= a < wide and not taken[b][a]:
                        taken[b][a] = True                 #@ walk
                        todo.append((b, a))                #@ walk
    return lands                                           #@ end
`,
        js: `
function countLands(wide, high, walls) {
  const taken = new Uint8Array(wide * high);               //@ build
  for (const [left, top, right, bottom] of walls) {
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) taken[r * wide + c] = 1;
    }
  }
  let lands = 0;
  for (let start = 0; start < wide * high; start++) {
    if (taken[start]) continue;
    lands++;                                               //@ new
    taken[start] = 1;
    const todo = [start];
    const reach = (r, c) => {
      if (r < 0 || r === high || c < 0 || c === wide || taken[r * wide + c]) return;
      taken[r * wide + c] = 1;                             //@ walk
      todo.push(r * wide + c);                             //@ walk
    };
    while (todo.length > 0) {
      const at = todo.pop(), c = at % wide, r = (at - c) / wide;
      reach(r - 1, c);
      reach(r + 1, c);
      reach(r, c - 1);
      reach(r, c + 1);
    }
  }
  return lands;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

  static int countLands(int wide, int high, int[][] walls) {
    boolean[][] taken = new boolean[high][wide];           //@ build
    for (int[] w : walls) {
      for (int r = w[1]; r <= w[3]; r++) {
        for (int c = w[0]; c <= w[2]; c++) taken[r][c] = true;
      }
    }
    int lands = 0;
    for (int r = 0; r < high; r++) {
      for (int c = 0; c < wide; c++) {
        if (taken[r][c]) continue;
        lands++;                                           //@ new
        taken[r][c] = true;
        Deque<int[]> todo = new ArrayDeque<>();
        todo.push(new int[]{r, c});
        while (!todo.isEmpty()) {
          int[] at = todo.pop();
          for (int[] step : AROUND) {
            int y = at[0] + step[0], x = at[1] + step[1];
            if (y < 0 || y == high || x < 0 || x == wide || taken[y][x]) continue;
            taken[y][x] = true;                            //@ walk
            todo.push(new int[]{y, x});                    //@ walk
          }
        }
      }
    }
    return lands;                                          //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int countLands(int wide, int high, const vector<vector<int>>& walls) {
  vector<vector<char>> taken(high, vector<char>(wide));    //@ build
  for (const vector<int>& w : walls) {
    for (int r = w[1]; r <= w[3]; r++) {
      for (int c = w[0]; c <= w[2]; c++) taken[r][c] = 1;
    }
  }
  const int around[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
  int lands = 0;
  for (int r = 0; r < high; r++) {
    for (int c = 0; c < wide; c++) {
      if (taken[r][c]) continue;
      lands++;                                             //@ new
      taken[r][c] = 1;
      vector<pair<int, int>> todo = {{r, c}};
      while (!todo.empty()) {
        auto [y, x] = todo.back();
        todo.pop_back();
        for (auto& step : around) {
          int b = y + step[0], a = x + step[1];
          if (b < 0 || b == high || a < 0 || a == wide || taken[b][a]) continue;
          taken[b][a] = 1;                                 //@ walk
          todo.push_back({b, a});                          //@ walk
        }
      }
    }
  }
  return lands;                                            //@ end
}
`,
      },
    },
    {
      id: 'push-equal-columns-together',
      name: 'Push equal columns and rows together',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'n walls. Each one adds at most two different columns or rows, so at most 2n + 1 of each are left. For 500 walls that is a small world of about a million squares.',
      idea: [
        'Take two neighbouring columns that have walls in exactly the same rows. Remove one of them and push the rest together. No land vanishes, none breaks apart, and no two become one. **So of equal neighbours one is enough**, and the same is true for rows.',
        'You do not have to compare a billion columns to find the copies. A column can only look different from the one to its left where a wall begins, or right behind the last square of a wall. The list `xs` holds these places, `ys` the same for the rows. All others are copies.',
        'On the small world that is left, do what you did before: walk over it and count the lands.',
      ],
      right: 'In a run of equal columns, each row is either free all the way across or wall all the way across. So the squares of one row in this run belong together anyway, and a single one can stand for all of them. Two squares that were neighbours still are, and nothing new became neighbours. So each land of the large world is exactly one land of the small one.',
      use: 'Whenever positions are huge but only a few of them matter. If you also need the size of a land, keep the width of each column and the height of each row that stayed.',
      views: { world: { type: 'grid', look: 'map', label: 'the world, walls are filled' } },
      *steps(input) {
        const { wide, high, walls } = input, plan = planOf(input), xs = freshOf(wide, walls, 0, 2), ys = freshOf(high, walls, 1, 3)
        const copies = (size, fresh) => range(0, size).filter((x) => !fresh.includes(x)), twinsC = copies(wide, xs), twinsR = copies(high, ys)
        const thin = plan.map((row) => xs.map((x) => row[x])), small = ys.map((y) => thin[y]), top = spansOf(xs, wide), left = spansOf(ys, high)
        const free = (rows, keep) => freeOf(rows).filter(([r, c]) => keep(r, c))
        yield { at: 'columns', say: `Wanted: the number of lands. The world could be a billion columns wide, so look for columns that you do not need.`, vars: {}, world: picture(plan) }
        if (twinsC.length) {
          const x = twinsC[0]
          yield { at: 'columns', say: `Compare columns ${x - 1} and ${x}: in each row both are free or both are wall. So whoever can walk along the one can walk along the other, and one of the two is enough.`, vars: {}, world: picture(plan, { pair: free(plan, (_, c) => c === x || c === x - 1) }) }
        }
        yield { at: 'columns', say: `A new look can only begin where a wall begins, or right behind its end. So ${xs.length > 1 ? `the columns ${words(xs)} stay` : 'only column 0 stays'}.${twinsC.length ? ' The pale ones are copies.' : ''}`, vars: {}, world: picture(plan, { now: free(plan, (_, c) => xs.includes(c)), gone: free(plan, (_, c) => !xs.includes(c)) }) }
        if (twinsC.length) yield { at: 'columns', say: `Take the copies out and push the rest together: ${some(xs.length, 'column')} instead of ${wide}. No land has vanished, and none is broken.`, vars: {}, world: picture(thin, {}, top) }
        yield { at: 'rows', say: twinsR.length ? `Now the rows, in the same way. ${twinsR.length === 1 ? `Row ${twinsR[0]} looks` : `Rows ${words(twinsR)} look`} like the row above. ${twinsR.length === 1 ? 'It goes' : 'They go'} as well.` : 'Now the rows, in the same way. Each one looks different from the row above, so all of them stay.', vars: {}, world: picture(thin, { gone: free(thin, (r) => twinsR.includes(r)) }, top) }
        const lands = landsOf(small), squares = xs.length * ys.length
        yield { at: 'build', say: `This is left: ${xs.length} · ${ys.length} = ${some(squares, 'square')} instead of ${wide * high}. Now walk over the small world and count.`, vars: { lands: 0 }, world: picture(small, {}, top, left) }
        for (const [i, land] of lands.entries()) yield { at: land.length > 1 ? ['new', 'walk'] : 'new', say: `Land ${LETTERS[i % 52]} begins at the first free square without a letter. ${land.length > 1 ? `The walk reaches ${some(land.length, 'square')}.` : 'It has only this square.'}`, vars: { lands: i + 1 }, world: picture(lettered(small, lands.slice(0, i + 1)), { kept: lands.slice(0, i).flat(), good: land, now: [land[0]] }, top, left) }
        const map = lettered(small, lands), at = (fresh, x) => fresh.findLastIndex((y) => y <= x)
        yield { at: 'end', say: `Pull the world apart again: the same ${some(lands.length, 'land')}, only larger. If a million squares lay between two walls, the small world would be the same.`, vars: { lands: lands.length }, world: picture(range(0, high).map((r) => range(0, wide).map((c) => map[at(ys, r)][at(xs, c)])), { good: freeOf(plan) }) }
        return lands.length
      },
      code: {
        python: `
def count_lands(wide, high, walls):
    xs = sorted({0, wide} | {w[0] for w in walls} | {w[2] + 1 for w in walls})   #@ columns
    ys = sorted({0, high} | {w[1] for w in walls} | {w[3] + 1 for w in walls})   #@ rows
    column = {x: i for i, x in enumerate(xs)}
    row = {y: i for i, y in enumerate(ys)}
    cols, rows = len(xs) - 1, len(ys) - 1
    taken = [[False] * cols for _ in range(rows)]          #@ build
    for left, top, right, bottom in walls:
        for r in range(row[top], row[bottom + 1]):
            for c in range(column[left], column[right + 1]):
                taken[r][c] = True
    lands = 0
    for r in range(rows):
        for c in range(cols):
            if taken[r][c]:
                continue
            lands += 1                                     #@ new
            taken[r][c] = True
            todo = [(r, c)]
            while todo:
                y, x = todo.pop()
                for b, a in (y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1):
                    if 0 <= b < rows and 0 <= a < cols and not taken[b][a]:
                        taken[b][a] = True                 #@ walk
                        todo.append((b, a))                #@ walk
    return lands                                           #@ end
`,
        js: `
function countLands(wide, high, walls) {
  const places = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = places([0, wide, ...walls.flatMap((w) => [w[0], w[2] + 1])]);   //@ columns
  const ys = places([0, high, ...walls.flatMap((w) => [w[1], w[3] + 1])]);   //@ rows
  const column = new Map(xs.map((x, i) => [x, i])), row = new Map(ys.map((y, i) => [y, i]));
  const cols = xs.length - 1, rows = ys.length - 1;
  const taken = new Uint8Array(cols * rows);               //@ build
  for (const [left, top, right, bottom] of walls) {
    const from = column.get(left), to = column.get(right + 1), end = row.get(bottom + 1);
    for (let r = row.get(top); r < end; r++) {
      for (let c = from; c < to; c++) taken[r * cols + c] = 1;
    }
  }
  let lands = 0;
  for (let start = 0; start < cols * rows; start++) {
    if (taken[start]) continue;
    lands++;                                               //@ new
    taken[start] = 1;
    const todo = [start];
    const reach = (r, c) => {
      if (r < 0 || r === rows || c < 0 || c === cols || taken[r * cols + c]) return;
      taken[r * cols + c] = 1;                             //@ walk
      todo.push(r * cols + c);                             //@ walk
    };
    while (todo.length > 0) {
      const at = todo.pop(), c = at % cols, r = (at - c) / cols;
      reach(r - 1, c);
      reach(r + 1, c);
      reach(r, c - 1);
      reach(r, c + 1);
    }
  }
  return lands;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] AROUND = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

  static int[] places(int size, int[][] walls, int first, int last) {
    TreeSet<Integer> all = new TreeSet<>(List.of(0, size));
    for (int[] w : walls) {
      all.add(w[first]);
      all.add(w[last] + 1);
    }
    return all.stream().mapToInt(x -> x).toArray();
  }

  static int countLands(int wide, int high, int[][] walls) {
    int[] xs = places(wide, walls, 0, 2);                  //@ columns
    int[] ys = places(high, walls, 1, 3);                  //@ rows
    int cols = xs.length - 1, rows = ys.length - 1;
    boolean[][] taken = new boolean[rows][cols];           //@ build
    for (int[] w : walls) {
      int from = Arrays.binarySearch(xs, w[0]), to = Arrays.binarySearch(xs, w[2] + 1);
      int start = Arrays.binarySearch(ys, w[1]), end = Arrays.binarySearch(ys, w[3] + 1);
      for (int r = start; r < end; r++) Arrays.fill(taken[r], from, to, true);
    }
    int lands = 0;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        if (taken[r][c]) continue;
        lands++;                                           //@ new
        taken[r][c] = true;
        Deque<int[]> todo = new ArrayDeque<>();
        todo.push(new int[]{r, c});
        while (!todo.isEmpty()) {
          int[] at = todo.pop();
          for (int[] step : AROUND) {
            int y = at[0] + step[0], x = at[1] + step[1];
            if (y < 0 || y == rows || x < 0 || x == cols || taken[y][x]) continue;
            taken[y][x] = true;                            //@ walk
            todo.push(new int[]{y, x});                    //@ walk
          }
        }
      }
    }
    return lands;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <utility>
#include <vector>
using namespace std;

vector<int> places(int size, const vector<vector<int>>& walls, int first, int last) {
  set<int> all = {0, size};
  for (const vector<int>& w : walls) {
    all.insert(w[first]);
    all.insert(w[last] + 1);
  }
  return vector<int>(all.begin(), all.end());
}

int countLands(int wide, int high, const vector<vector<int>>& walls) {
  vector<int> xs = places(wide, walls, 0, 2);              //@ columns
  vector<int> ys = places(high, walls, 1, 3);              //@ rows
  auto spot = [](const vector<int>& list, int x) {
    return int(lower_bound(list.begin(), list.end(), x) - list.begin());
  };
  int cols = xs.size() - 1, rows = ys.size() - 1;
  vector<vector<char>> taken(rows, vector<char>(cols));    //@ build
  for (const vector<int>& w : walls) {
    int from = spot(xs, w[0]), to = spot(xs, w[2] + 1), end = spot(ys, w[3] + 1);
    for (int r = spot(ys, w[1]); r < end; r++) {
      for (int c = from; c < to; c++) taken[r][c] = 1;
    }
  }
  const int around[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
  int lands = 0;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (taken[r][c]) continue;
      lands++;                                             //@ new
      taken[r][c] = 1;
      vector<pair<int, int>> todo = {{r, c}};
      while (!todo.empty()) {
        auto [y, x] = todo.back();
        todo.pop_back();
        for (auto& step : around) {
          int b = y + step[0], a = x + step[1];
          if (b < 0 || b == rows || a < 0 || a == cols || taken[b][a]) continue;
          taken[b][a] = 1;                                 //@ walk
          todo.push_back({b, a});                          //@ walk
        }
      }
    }
  }
  return lands;                                            //@ end
}
`,
      },
    },
    {
      id: 'free-stretches-row-by-row',
      name: 'Row by row, only the free stretches',
      time: 'O(n²)', space: 'O(n + k)',
      cost: 'n walls and k lands. At most 2n + 1 rows look new, and each of them needs one look at every wall. Kept are the stretches of a single row and one number for each land.',
      idea: [
        'The small world can still have a million squares. You can do without squares. Go down the rows, again only those that look different from the row above. The walls cut such a row into **free stretches**, and of a stretch you only need the first and the last column.',
        'Compare each stretch with those of the row above, the list `above`. If it lies under nothing but wall, a new land begins: count 1 more. If it lies under one land, it belongs to it. If it lies under two different lands, they turn out to be one: count 1 less.',
        'Each land gets a number when it begins. When two are found to be one, the list `joined` notes for the one number that it now belongs to the other. `find` follows these notes until it comes to a number that still stands for itself.',
      ],
      right: 'Two rows that look the same connect the same stretches, so skipping copies changes nothing. A step up or down always leads from a stretch to one that shares a column with it, and exactly those pairs are compared. The count goes up only when a land begins and down only when two different ones meet. So after each row it is the number of lands seen so far, and after the last row it is the answer.',
      use: 'When memory is short or there are thousands of walls. It also works when the world comes in row by row and you cannot go back.',
      views: { world: { type: 'grid', look: 'map', label: 'the world, one letter for each land' } },
      *steps(input) {
        const { wide, high, walls } = input, plan = planOf(input), ys = freshOf(high, walls, 1, 3), map = plan.map((row) => [...row])
        const drawn = (tone) => picture(map, tone), done = () => freeOf(plan).filter(([r, c]) => map[r][c] !== '.')
        const cols = (a, b) => (a === b ? `column ${a}` : `columns ${a} to ${b}`)
        yield { at: 'looks', say: `Wanted: the number of lands. Only rows that look different from the row above can bring something new: ${named('row', ys)}.`, vars: { lands: 0 }, world: drawn({ now: freeOf(plan).filter(([r]) => ys.includes(r)) }) }
        let lands = 0, next = 0
        for (const [k, y] of ys.entries()) {
          const last = (ys[k + 1] ?? high) - 1, copies = range(y + 1, last + 1), free = []
          let start = 0
          for (let c = 0; c <= wide; c++) if (c === wide || plan[y][c] === '#') { if (c > start) free.push([start, c - 1]); start = c + 1 }
          const more = copies.length ? ` ${copies.length === 1 ? `Row ${copies[0]} looks` : `Rows ${words(copies)} look`} the same.` : ''
          if (!free.length) yield { at: 'row', say: `Row ${y} is wall from end to end. No stretch is free, so nothing goes on below it.${more}`, vars: { lands }, world: drawn({ kept: done() }) }
          for (const [i, [a, b]] of free.entries()) {
            const above = y ? [...new Set(range(a, b + 1).map((c) => map[y - 1][c]).filter((x) => x !== '#'))] : [], touching = y ? range(a, b + 1).filter((c) => map[y - 1][c] !== '#').map((c) => [y - 1, c]) : []
            const old = done(), name = above[0] ?? LETTERS[next++ % 52], where = `Row ${y}, ${cols(a, b)}`, tail = i === free.length - 1 ? more : ''
            let at = 'take', say = `${where}: the stretch lies under land ${name}, so it belongs to it. Still ${some(lands, 'land')}.`
            if (!above.length) { lands++; at = 'new'; say = y ? `${where}: a free stretch, and above it is only wall. A new land begins, ${name}. That makes ${lands}.` : `${where}: a free stretch. Above row 0 there is nothing, so a new land begins, ${name}. That makes ${lands}.` }
            if (above.length > 1) { lands -= above.length - 1; at = ['take', 'join']; say = `${where}: this stretch lies under ${words(above)}. So ${above.length === 2 ? 'the two are' : 'all of them are'} one land, call it ${name}. ${above.length === 2 ? 'One' : above.length - 1} less: ${lands}.` }
            for (let r = 0; r <= y; r++) for (let c = 0; c < wide; c++) if (above.includes(map[r][c])) map[r][c] = name
            for (const r of [y, ...(tail ? copies : [])]) for (const [p, q] of tail ? free : [[a, b]]) for (let c = p; c <= q; c++) map[r][c] = r === y ? (c >= a && c <= b ? name : map[y][c]) : map[y][c]
            yield { at, say: say + tail, vars: { lands }, world: drawn({ kept: old, pair: touching, now: range(a, b + 1).map((c) => [y, c]) }) }
          }
        }
        const left = [...new Set(map.flat())].filter((x) => x !== '#').sort()
        yield { at: 'end', say: `${left.length > 1 && left.length < 7 ? `The lands ${words(left)} are left, so the answer is ${lands}.` : `${some(lands, 'land')} ${lands === 1 ? 'is' : 'are'} left, and that is the answer.`} Only ${some(ys.length, 'row')} of ${high} had to be read.`, vars: { lands }, world: drawn({ good: freeOf(plan) }) }
        return lands
      },
      code: {
        python: `
def count_lands(wide, high, walls):
    ends = {w[3] + 1 for w in walls if w[3] + 1 < high}
    looks = sorted({0} | {w[1] for w in walls} | ends)               #@ looks
    walls = sorted(walls) + [[wide, 0, wide, high]]      # closes the last stretch
    joined, above, lands = [], [], 0

    def find(a):
        while joined[a] != a:
            joined[a] = joined[joined[a]]
            a = joined[a]
        return a

    for y in looks:
        free, start, k = [], 0, 0                                    #@ row
        for left, top, right, bottom in walls:
            if not top <= y <= bottom:
                continue
            if left > start:
                land = -1
                while k < len(above) and above[k][1] < start:
                    k += 1
                i = k
                while i < len(above) and above[i][0] < left:
                    other = find(above[i][2])
                    if land < 0:
                        land = other                                 #@ take
                    elif other != land:
                        joined[other] = land                         #@ join
                        lands -= 1                                   #@ join
                    i += 1
                if land < 0:
                    land = len(joined)                               #@ new
                    joined.append(land)                              #@ new
                    lands += 1                                       #@ new
                free.append((start, left - 1, land))
            start = max(start, right + 1)
        above = free
    return lands                                                     #@ end
`,
        js: `
function countLands(wide, high, walls) {
  const ends = walls.map((w) => w[3] + 1).filter((y) => y < high);
  const looks = [...new Set([0, ...walls.map((w) => w[1]), ...ends])];
  looks.sort((a, b) => a - b);                                       //@ looks
  walls = [...walls].sort((a, b) => a[0] - b[0]);
  walls.push([wide, 0, wide, high]);                     // closes the last stretch
  const joined = [];
  const find = (a) => {
    while (joined[a] !== a) a = joined[a] = joined[joined[a]];
    return a;
  };
  let above = [], lands = 0;
  for (const y of looks) {
    const free = [];                                                 //@ row
    let start = 0, k = 0;
    for (const [left, top, right, bottom] of walls) {
      if (y < top || y > bottom) continue;
      if (left > start) {
        let land = -1;
        while (k < above.length && above[k][1] < start) k++;
        for (let i = k; i < above.length && above[i][0] < left; i++) {
          const other = find(above[i][2]);
          if (land < 0) {
            land = other;                                            //@ take
          } else if (other !== land) {
            joined[other] = land;                                    //@ join
            lands--;                                                 //@ join
          }
        }
        if (land < 0) {
          land = joined.length;                                      //@ new
          joined.push(land);                                         //@ new
          lands++;                                                   //@ new
        }
        free.push([start, left - 1, land]);
      }
      start = Math.max(start, right + 1);
    }
    above = free;
  }
  return lands;                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(List<Integer> joined, int a) {
    while (joined.get(a) != a) {
      joined.set(a, joined.get(joined.get(a)));
      a = joined.get(a);
    }
    return a;
  }

  static int countLands(int wide, int high, int[][] given) {
    TreeSet<Integer> looks = new TreeSet<>(List.of(0));              //@ looks
    for (int[] w : given) {
      looks.add(w[1]);
      if (w[3] + 1 < high) looks.add(w[3] + 1);
    }
    List<int[]> walls = new ArrayList<>(Arrays.asList(given));
    walls.sort(Comparator.comparingInt((int[] w) -> w[0]));
    walls.add(new int[]{wide, 0, wide, high});           // closes the last stretch
    List<Integer> joined = new ArrayList<>();
    List<int[]> above = new ArrayList<>();
    int lands = 0;
    for (int y : looks) {
      List<int[]> free = new ArrayList<>();                          //@ row
      int start = 0, k = 0;
      for (int[] w : walls) {
        if (y < w[1] || y > w[3]) continue;
        if (w[0] > start) {
          int land = -1;
          while (k < above.size() && above.get(k)[1] < start) k++;
          for (int i = k; i < above.size() && above.get(i)[0] < w[0]; i++) {
            int other = find(joined, above.get(i)[2]);
            if (land < 0) {
              land = other;                                          //@ take
            } else if (other != land) {
              joined.set(other, land);                               //@ join
              lands--;                                               //@ join
            }
          }
          if (land < 0) {
            land = joined.size();                                    //@ new
            joined.add(land);                                        //@ new
            lands++;                                                 //@ new
          }
          free.add(new int[]{start, w[0] - 1, land});
        }
        start = Math.max(start, w[2] + 1);
      }
      above = free;
    }
    return lands;                                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <set>
#include <vector>
using namespace std;

int countLands(int wide, int high, vector<vector<int>> walls) {
  set<int> looks = {0};                                              //@ looks
  for (const vector<int>& w : walls) {
    looks.insert(w[1]);
    if (w[3] + 1 < high) looks.insert(w[3] + 1);
  }
  sort(walls.begin(), walls.end());
  walls.push_back({wide, 0, wide, high});                // closes the last stretch
  vector<int> joined;
  auto find = [&](int a) {
    while (joined[a] != a) a = joined[a] = joined[joined[a]];
    return a;
  };
  vector<array<int, 3>> above;
  int lands = 0;
  for (int y : looks) {
    vector<array<int, 3>> free;                                      //@ row
    int start = 0;
    size_t k = 0;
    for (const vector<int>& w : walls) {
      if (y < w[1] || y > w[3]) continue;
      if (w[0] > start) {
        int land = -1;
        while (k < above.size() && above[k][1] < start) k++;
        for (size_t i = k; i < above.size() && above[i][0] < w[0]; i++) {
          int other = find(above[i][2]);
          if (land < 0) {
            land = other;                                            //@ take
          } else if (other != land) {
            joined[other] = land;                                    //@ join
            lands--;                                                 //@ join
          }
        }
        if (land < 0) {
          land = joined.size();                                      //@ new
          joined.push_back(land);                                    //@ new
          lands++;                                                   //@ new
        }
        free.push_back({start, w[0] - 1, land});
      }
      start = max(start, w[2] + 1);
    }
    above = free;
  }
  return lands;                                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'keeps only rows and columns with a wall end, so gaps vanish',
      js: `
function countLands(wide, high, walls) {
  const places = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = places([0, wide - 1, ...walls.flatMap((w) => [w[0], w[2]])]);
  const ys = places([0, high - 1, ...walls.flatMap((w) => [w[1], w[3]])]);
  const grid = ys.map((y) => xs.map((x) => walls.some(([l, t, r, b]) => l <= x && x <= r && t <= y && y <= b)));
  let lands = 0;
  const walk = (r, c) => {
    if (grid[r]?.[c] !== false) return;
    grid[r][c] = true;
    walk(r - 1, c); walk(r + 1, c); walk(r, c - 1); walk(r, c + 1);
  };
  grid.forEach((row, r) => row.forEach((x, c) => { if (!grid[r][c]) { lands++; walk(r, c); } }));
  return lands;
}`,
    },
    {
      name: 'puts a free row and column between all walls, also touching ones',
      js: `
function countLands(wide, high, walls) {
  const places = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = places([-1, wide, ...walls.flatMap((w) => [w[0], w[2]])]);
  const ys = places([-1, high, ...walls.flatMap((w) => [w[1], w[3]])]);
  const cols = 2 * xs.length - 3, rows = 2 * ys.length - 3;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (const [l, t, r, b] of walls) {
    for (let y = 2 * ys.indexOf(t) - 1; y <= 2 * ys.indexOf(b) - 1; y++) {
      for (let x = 2 * xs.indexOf(l) - 1; x <= 2 * xs.indexOf(r) - 1; x++) grid[y][x] = true;
    }
  }
  if (walls.some((w) => w[0] === 0)) for (const row of grid) row[0] = true;
  if (walls.some((w) => w[1] === 0)) grid[0].fill(true);
  if (walls.some((w) => w[2] === wide - 1)) for (const row of grid) row[cols - 1] = true;
  if (walls.some((w) => w[3] === high - 1)) grid[rows - 1].fill(true);
  let lands = 0;
  const walk = (r, c) => {
    if (grid[r]?.[c] !== false) return;
    grid[r][c] = true;
    walk(r - 1, c); walk(r + 1, c); walk(r, c - 1); walk(r, c + 1);
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!grid[r][c]) { lands++; walk(r, c); }
  return lands;
}`,
    },
    {
      name: 'lets a figure slip through between two corners',
      js: `
function countLands(wide, high, walls) {
  const places = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = places([0, wide, ...walls.flatMap((w) => [w[0], w[2] + 1])]);
  const ys = places([0, high, ...walls.flatMap((w) => [w[1], w[3] + 1])]);
  const grid = ys.slice(0, -1).map((y) => xs.slice(0, -1).map((x) => walls.some(([l, t, r, b]) => l <= x && x <= r && t <= y && y <= b)));
  let lands = 0;
  const walk = (r, c) => {
    if (grid[r]?.[c] !== false) return;
    grid[r][c] = true;
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) walk(y, x);
  };
  grid.forEach((row, r) => row.forEach((x, c) => { if (!grid[r][c]) { lands++; walk(r, c); } }));
  return lands;
}`,
    },
    {
      name: 'forgets the world before the first and behind the last wall',
      js: `
function countLands(wide, high, walls) {
  const places = (list) => [...new Set(list)].sort((a, b) => a - b);
  const xs = places(walls.flatMap((w) => [w[0], w[2] + 1]));
  const ys = places(walls.flatMap((w) => [w[1], w[3] + 1]));
  const grid = ys.slice(0, -1).map((y) => xs.slice(0, -1).map((x) => walls.some(([l, t, r, b]) => l <= x && x <= r && t <= y && y <= b)));
  let lands = 0;
  const walk = (r, c) => {
    if (grid[r]?.[c] !== false) return;
    grid[r][c] = true;
    walk(r - 1, c); walk(r + 1, c); walk(r, c - 1); walk(r, c + 1);
  };
  grid.forEach((row, r) => row.forEach((x, c) => { if (!grid[r][c]) { lands++; walk(r, c); } }));
  return lands;
}`,
    },
  ],
  mistakes: [
    { title: 'Pushing the walls against each other', text: 'It is tempting to keep only the rows and columns in which a wall begins or ends. But then the free squares between two walls are gone too, and with them doors and whole lands. Of each gap one row or column has to stay. That is why the place **behind** the end of a wall belongs on the list.', wrong: 'keeps only rows and columns with a wall end, so gaps vanish', shows: { wide: 7, high: 1, walls: [[2, 0, 2, 0], [4, 0, 4, 0]] } },
    { title: 'A gap where there is none', text: 'The opposite is wrong as well: a free row and a free column between any two neighbours on the list. If one wall stands directly beside another, there is no room between them. A door would open in the small world that the large one does not have.', wrong: 'puts a free row and column between all walls, also touching ones', shows: { wide: 5, high: 4, walls: [[0, 1, 2, 1], [3, 2, 4, 2]] } },
    { title: 'Slipping through between two corners', text: 'Two free squares that share only a corner are not neighbours. Two walls that meet at a corner are therefore tight. Whoever looks at all eight squares around lets the figure through there and counts too few lands.', wrong: 'lets a figure slip through between two corners', shows: { wide: 2, high: 2, walls: [[0, 0, 0, 0], [1, 1, 1, 1]] } },
    { title: 'Forgetting what lies outside', text: 'The world does not begin at the first wall, and it does not end at the last one. Column 0 and row 0 belong on the lists, and so do the ends of the world. Otherwise a wall that stands free in the middle has nothing around it, and without any walls the answer would be 0 instead of 1.', wrong: 'forgets the world before the first and behind the last wall', shows: { wide: 5, high: 3, walls: [[2, 1, 2, 1]] } },
    { title: 'Walking with a function that calls itself', text: 'A land of the small world can have a million squares. A function that calls itself for each neighbour would then be nested a million times, and most languages stop far earlier with an error. Keep the squares in a list of your own.' },
  ],
  questions: [
    { q: 'What is coordinate compression?', a: 'It means to replace large positions by small numbers without changing what depends on them. Often only the order counts, then each position gets its rank: 1st, 2nd, 3rd. Here the gaps count as well, so each gap between two walls keeps one row or column of its own.' },
    { q: 'How many lands can 500 walls make at most?', a: 'With 250 walls from top to bottom and 250 from left to right you get 251 columns of lands in 251 rows. That is 63,001 lands. If you know this number, you also know that the answer always fits into an int.' },
    { q: 'What changes if walls are thick rectangles?', a: 'The idea stays the same: a rectangle also has a first and a last column, a first and a last row, and the way with free stretches works as it is. But in the small world a rectangle fills many squares instead of a line, so with 500 large ones the filling takes much longer.' },
    { q: 'How do I get the size of the largest land?', a: 'Remember for each column that stayed how many it stands for, and the same for each row. A square of the small world then counts as columns times rows. Add these up during the walk. The sum can reach a billion times a billion, so use 64 bits.' },
    { q: 'Do the walls have to be sorted?', a: 'For the way that pushes the world together only the places of their ends are sorted. The way with free stretches also sorts the walls by their left end, so that the stretches of a row come out from left to right.' },
  ],
  related: ['count-the-islands', 'area-under-many-rectangles', 'islands-while-the-water-rises', 'replace-numbers-by-their-rank', 'fill-an-area-with-colour'],
}
