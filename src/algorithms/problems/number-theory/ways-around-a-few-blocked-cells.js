const P = 99991
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (n) => n.toLocaleString('en-US')
const choose = (n, k) => { let out = 1; for (let i = 1; i <= k; i++) out = (out * (n + 1 - i)) / i; return out }
/** Ways from one point to another, only to the right and down */
const between = (a, b) => (b[0] < a[0] || b[1] < a[1] ? 0 : choose(b[0] - a[0] + b[1] - a[1], b[0] - a[0]))
/** The sum behind it: with 2 steps down and 3 to the right (5 · 4) / (2 · 1) */
const sumFor = (down, right) => { const k = Math.min(down, right); return `(${range(0, k).map((i) => down + right - i).join(' · ')}) / (${range(0, k).map((i) => k - i).join(' · ')})` }
const inOrder = (points) => [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
const name = ([r, c]) => `(${r}, ${c})`
const wires = (n) => `${said(n)} ${n === 1 ? 'wire' : 'wires'}`
const waysOf = (n) => `${said(n)} ${n === 1 ? 'way' : 'ways'}`
const is = (n) => (n === 1 ? 'is' : 'are')
const steps = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`
// The points of the rectangle between two corners, and those of one way: first to the right, then down
const area = (a, b) => range(a[0], b[0] + 1).flatMap((r) => range(a[1], b[1] + 1).map((c) => [r, c]))
const wayTo = (a, b) => [...range(a[1], b[1] + 1).map((c) => [a[0], c]), ...range(a[0] + 1, b[0] + 1).map((r) => [r, b[1]])]

export default {
  rank: 754,
  title: 'Ways around a few blocked points',
  known: ['grid paths with obstacles', 'first blocked cell'],
  also: ['unique paths with obstacles', 'lattice paths avoiding points', 'inclusion and exclusion on a grid', 'count grid paths with walls'],
  level: 'medium',
  sections: ['dp-grids'],
  tags: ['combinations', 'counting', 'sorting', 'remainders'],
  topics: [],
  about: 'A wire runs over a very large raster, only to the right and down. A few points are faulty. How many ways are left?',

  task: [
    'A chip has a raster of points with `rows` rows and `cols` columns. A wire has to run from the point at the top left to the one at the bottom right. Each step goes to the next point on the right or to the next one below.',
    'Some points are faulty, and the wire must not touch them. Each entry of `faulty` is a point `[row, column]`, and both are counted from 0. The first and the last point are never faulty.',
    'How many different wires are possible? The number can be a very long one, so return only its rest by the prime number 99,991.',
  ],
  call: {
    name: 'waysForTheWire',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 20000, most: 6 },
      cols: { type: 'int', label: 'Columns', min: 1, max: 20000, most: 6 },
      faulty: { type: 'int[][]', label: 'Faulty (row, column)', min: 0, max: 19999, least: 0, upTo: 500, most: 4 },
    },
    gives: 'int',
    valid({ rows, cols, faulty }) {
      if (faulty.some((point) => point.length !== 2)) return 'Each faulty point needs a row and a column, such as [1, 2].'
      const out = faulty.find(([r, c]) => r >= rows || c >= cols)
      if (out) return `There is no point ${name(out)}. The last row is ${rows - 1}, and the last column is ${cols - 1}.`
      if (faulty.some(([r, c]) => r + c === 0 || (r === rows - 1 && c === cols - 1))) return 'The first and the last point must not be faulty.'
      if (new Set(faulty.map(([r, c]) => r * cols + c)).size < faulty.length) return 'Name each faulty point only once.'
    },
  },
  examples: [
    { in: { rows: 4, cols: 5, faulty: [[1, 1], [2, 3]] }, out: 7, why: 'Without faulty points there are 35 ways. 28 of them touch at least one of the two points.' },
    { in: { rows: 3, cols: 3, faulty: [[1, 1]] }, out: 2, why: 'The point in the middle is faulty. So the wire has to go round it on one side or the other.' },
    { in: { rows: 2, cols: 4, faulty: [[1, 1], [0, 2]] }, out: 0, why: 'In the upper row the wire gets to column 1. There the next point on the right is faulty, and the one below as well.' },
    { in: { rows: 3, cols: 4, faulty: [] }, out: 10, why: 'All points work. 2 of the 5 steps go down, and they can be chosen in 5 · 4 / 2 = 10 ways.' },
  ],
  limits: [
    { is: 'Up to 20,000 rows and 20,000 columns', so: 'These are 400 million points. Whoever looks at every point needs a long time.' },
    { is: 'At most 500 faulty points', so: 'That is very little beside the size of the raster. They have only about 125,000 pairs.' },
    { is: 'Rests by the prime number 99,991', so: 'No wire makes as many steps as that. So the prime number is in none of the products, and dividing by them stays possible.', met: ({ rows }) => rows > 100 },
  ],
  hints: [
    'How many ways lead from one point to another if nothing is faulty? The wire has to make some steps down and some to the right, and only their order is open.',
    'Take off the ways that touch a faulty point. How many go through one certain point? Those that lead there, times those that lead on from it.',
    'A way that touches two faulty points must not be taken off twice. Take it off only at the first one that it meets. How do you count the ways that come to a point without meeting another one before?',
  ],
  asks: {
    views: { chip: { type: 'grid', label: 'the raster, × is faulty' } },
    *steps() {
      const cross = [[1, 1], [2, 3]], rows = range(0, 4).map((r) => range(0, 5).map((c) => (r + c === 0 ? 'S' : r === 3 && c === 4 ? 'G' : cross.some((p) => p[0] === r && p[1] === c) ? '×' : '')))
      const draw = (say, way, look) => ({ say, chip: { rows, top: range(0, 5), left: range(0, 4), tone: { bad: cross, [look]: way } } })
      yield draw('A wire runs from S to G. Each step goes one point to the right or one point down. The points (1, 1) and (2, 3) are faulty.', [], 'now')
      yield draw('This wire goes along the upper edge and then down on the right. It touches no faulty point, so it counts.', wayTo([0, 0], [3, 4]), 'good')
      yield draw('This one turns down one column earlier and runs into the point (2, 3). It does not count.', [...wayTo([0, 0], [1, 3])], 'now')
      yield draw('Along the left edge and below it works again.', [...range(0, 4).map((r) => [r, 0]), ...range(1, 5).map((c) => [3, c])], 'good')
      yield draw('There are 7 ways that touch no faulty point. Return 7. Of larger numbers return the rest by 99,991.', [], 'now')
    },
  },
  cases: [
    { name: 'Only one row', in: { rows: 1, cols: 6, faulty: [] } },
    { name: 'One row with a faulty point', in: { rows: 1, cols: 6, faulty: [[0, 3]] } },
    { name: 'Faulty points on two edges', in: { rows: 4, cols: 4, faulty: [[2, 0], [0, 2]] } },
    { name: 'Listed from the goal backwards', in: { rows: 5, cols: 5, faulty: [[3, 3], [2, 2], [1, 1]] } },
    { name: 'Three in one row, mixed up', in: { rows: 4, cols: 6, faulty: [[1, 4], [1, 0], [1, 2]] } },
    { name: 'Closed all the way across', in: { rows: 4, cols: 4, faulty: [[0, 3], [1, 2], [2, 1], [3, 0]] } },
    { name: 'The first and the last are the same', in: { rows: 1, cols: 1, faulty: [] } },
    { name: 'The number has six digits', in: { rows: 12, cols: 12, faulty: [[9, 10], [3, 4], [7, 8], [5, 2]] } },
  ],
  large: [12, 1000, 20000],
  random(r, n) {
    const rows = n ? r.int(n - (n >> 2), n) : r.int(1, 5), cols = n ? r.int(n - (n >> 2), n) : r.int(1, 5), all = new Map()
    const many = n ? Math.min(500, n >> 1) : r.int(0, 3)
    for (let i = 0; i < many; i++) {
      const point = [r.int(0, rows - 1), r.int(0, cols - 1)], at = point[0] * cols + point[1]
      if (at && at !== rows * cols - 1) all.set(at, point)
    }
    return { rows, cols, faulty: [...all.values()] }
  },
  worst(n) {
    const many = Math.min(500, n - 2), step = Math.floor((n - 1) / (many + 1))
    return { rows: n, cols: n, faulty: range(1, many + 1).map((i) => [i * step, i * step]).reverse() }
  },

  approaches: [
    {
      id: 'a-number-on-each-point',
      name: 'Write a number on each point',
      time: 'O(r · c)', space: 'O(r + c)',
      cost: 'r are the rows, c the columns. One addition for each point, however few of them are faulty. For the largest raster these are 400 million.',
      idea: [
        'Write on each point in how many ways the wire can get there. It comes either from above or from the left, so add up the numbers of these two points.',
        'A faulty point gets a 0. Then no way through it is ever counted further on.',
        'Only the row above is needed. So one row is enough, and each new row is written over the old one.',
      ],
      right: 'The last step to a point comes from above or from the left and never from both. So each way is counted once. A 0 on a faulty point means that no way leads on from there.',
      use: 'When the raster is small, or when a large part of it is faulty. The number of faulty points plays no part here.',
      views: { chip: { type: 'grid', label: 'ways from the start to each point' } },
      *steps({ rows: R, cols: C, faulty }) {
        const shut = new Set(faulty.map(([r, c]) => r * C + c)), rows = range(0, R).map((r) => range(0, C).map((c) => (shut.has(r * C + c) ? '×' : ''))), done = []
        const draw = (tone) => ({ chip: { rows, top: range(0, C), left: range(0, R), tone: { bad: faulty, ...tone } } })
        rows[0][0] = 1
        yield { at: 'start', say: 'The wire begins at the top left. For the first point there is 1 way: do nothing.', vars: {}, ...draw({ now: [[0, 0]] }) }
        for (let r = 0; r < R; r++) {
          for (let c = 0; c < C; c++) {
            if (r + c === 0) continue
            if (shut.has(r * C + c)) {
              rows[r][c] = 0
              done.push([r, c])
              yield { at: 'zero', say: `${name([r, c])} is faulty. No wire may come here, so write a 0.`, vars: { r, c }, ...draw({ now: [[r, c]] }) }
              continue
            }
            const above = r ? rows[r - 1][c] : null, left = c ? rows[r][c - 1] : null
            rows[r][c] = (above ?? 0) + (left ?? 0)
            const from = [...(r ? [[r - 1, c]] : []), ...(c ? [[r, c - 1]] : [])]
            yield { at: 'add', say: above === null ? `${name([r, c])}: in the upper row the wire can only come from the left: ${waysOf(rows[r][c])}.` : left === null ? `${name([r, c])}: in the first column the wire can only come from above: ${waysOf(rows[r][c])}.` : `${name([r, c])}: ${above} from above and ${left} from the left. That makes ${rows[r][c]}.`, vars: { r, c }, ...draw({ pair: from, now: [[r, c]] }) }
          }
        }
        yield { at: 'end', say: `In the last point stands the answer: ${waysOf(rows[R - 1][C - 1])}.`, vars: {}, ...draw({ good: [[R - 1, C - 1]] }) }
        return rows[R - 1][C - 1] % P
      },
      code: {
        python: `
P = 99991

def ways_for_the_wire(rows, cols, faulty):
    bad = [set() for _ in range(rows)]
    for r, c in faulty:
        bad[r].add(c)
    ways = [1] + [0] * (cols - 1)            #@ start
    for r in range(rows):
        left = 0
        for c in range(cols):
            if c in bad[r]:
                left = 0                     #@ zero
            else:
                left = (ways[c] + left) % P  #@ add
            ways[c] = left
    return ways[-1]                          #@ end
`,
        js: `
const P = 99991;

function waysForTheWire(rows, cols, faulty) {
  const bad = Array.from({ length: rows }, () => []);
  for (const [r, c] of faulty) bad[r].push(c);
  const shut = new Array(cols).fill(false);
  const ways = new Array(cols).fill(0);
  ways[0] = 1;                               //@ start
  for (let r = 0; r < rows; r++) {
    for (const c of bad[r]) shut[c] = true;
    for (let c = 0; c < cols; c++) {
      if (shut[c]) ways[c] = 0;              //@ zero
      else if (c > 0) ways[c] = (ways[c] + ways[c - 1]) % P;   //@ add
    }
    for (const c of bad[r]) shut[c] = false;
  }
  return ways[cols - 1];                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int P = 99991;

  static int waysForTheWire(int rows, int cols, int[][] faulty) {
    List<List<Integer>> bad = new ArrayList<>();
    for (int r = 0; r < rows; r++) bad.add(new ArrayList<>());
    for (int[] point : faulty) bad.get(point[0]).add(point[1]);
    boolean[] shut = new boolean[cols];
    int[] ways = new int[cols];
    ways[0] = 1;                             //@ start
    for (int r = 0; r < rows; r++) {
      for (int c : bad.get(r)) shut[c] = true;
      for (int c = 0; c < cols; c++) {
        if (shut[c]) ways[c] = 0;            //@ zero
        else if (c > 0) ways[c] = (ways[c] + ways[c - 1]) % P;   //@ add
      }
      for (int c : bad.get(r)) shut[c] = false;
    }
    return ways[cols - 1];                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 99991;

int waysForTheWire(int rows, int cols, const vector<vector<int>>& faulty) {
  vector<vector<int>> bad(rows);
  for (const auto& point : faulty) bad[point[0]].push_back(point[1]);
  vector<char> shut(cols, false);
  vector<int> ways(cols, 0);
  ways[0] = 1;                               //@ start
  for (int r = 0; r < rows; r++) {
    for (int c : bad[r]) shut[c] = true;
    for (int c = 0; c < cols; c++) {
      if (shut[c]) ways[c] = 0;              //@ zero
      else if (c > 0) ways[c] = (ways[c] + ways[c - 1]) % P;   //@ add
    }
    for (int c : bad[r]) shut[c] = false;
  }
  return ways[cols - 1];                     //@ end
}
`,
      },
    },
    {
      id: 'the-first-faulty-point',
      name: 'Take each way off at its first faulty point',
      time: 'O(r + c + k²)', space: 'O(r + c + k)',
      cost: 'k is the number of faulty points. One look at each pair of them, and two lists with a product for each number up to r + c. The points in between are never visited.',
      idea: [
        'From one point to another the ways can be counted without walking. With 3 steps down and 4 to the right, choose which 3 of the 7 steps go down. One after the other they can be picked in 7 · 6 · 5 ways, but each three comes up in 3 · 2 · 1 orders. 210 / 6 = 35 ways.',
        'Now sort the bad ways by the first faulty point they meet. For each faulty point, count the ways that come there without meeting another one before. Begin with all ways to it. Take off those that met an earlier faulty point first: the number written there, times the ways that lead on from it to here.',
        'Go through the points row by row, and in a row from left to right. Then all points that can come before are done already. At the end do the same for the goal, as if it were the last faulty point. What is left there is the answer.',
      ],
      right: [
        'Every bad way has exactly one first faulty point. So it is taken off once, no matter how many others it touches later. That is why the number at a point has to count only the ways that meet nothing before.',
        'A way to a point `b` that has its first faulty point at `a` is made of two parts. The first part comes to `a` without another faulty point, and that number is known. The second part leads from `a` to `b` in any way at all. Each first part goes with each second part, so multiply.',
        'In the code 7 · 6 · 5 is the product from 1 to 7 divided by the one from 1 to 4. Rests cannot be divided, so it multiplies by an inverse instead, which is the divisor to the power of `P - 2`. The list `undo` holds this number for each product.',
      ],
      use: 'When the raster is huge and only a few points are blocked. It loses its lead when the pairs of faulty points become more than the points of the raster.',
      views: { chip: { type: 'grid', label: 'ways that meet their first × here' } },
      *steps({ rows: R, cols: C, faulty }) {
        const points = inOrder(faulty), goal = [R - 1, C - 1], first = [], every = between([0, 0], goal)
        const rows = range(0, R).map((r) => range(0, C).map((c) => (r === R - 1 && c === C - 1 ? 'G' : r + c === 0 ? 'S' : '')))
        points.forEach(([r, c]) => { rows[r][c] = '×' })
        const draw = (tone) => ({ chip: { rows, top: range(0, C), left: range(0, R), tone: { bad: points, ...tone, ...(tone.pair && { pair: tone.pair.filter((p) => !points.some((q) => q[0] === p[0] && q[1] === p[1])) }) } } })
        const down = R - 1, right = C - 1, k = Math.min(down, right), aim = down <= right ? 'down' : 'to the right', ask = points.length ? 'Which of them touch a faulty point?' : 'No point is faulty.'
        yield { at: [], say: `From S to G it is ${steps(down)} down and ${right} to the right. ${k ? `Only their order is open: choose which ${k === 1 ? 'one' : k} of the ${down + right} steps ${k === 1 ? 'goes' : 'go'} ${aim}.` : 'So there is only 1 way.'}`, vars: {}, ...draw({}) }
        if (k) yield { at: [], say: k === 1 ? `Any of the ${down + right} steps can be that one, so there are ${every} ways. ${ask}` : `Pick ${k} steps one after the other, and divide by the orders in which the same ${k} can come: ${sumFor(down, right)} = ${said(every)} ways. ${ask}`, vars: {}, ...draw({}) }
        const two = points.flatMap((a, i) => points.slice(i + 1).map((b) => [a, b])).find(([a, b]) => between(a, b))
        if (two) {
          const [a, b] = two, way = [...wayTo([0, 0], a), ...wayTo(a, b), ...wayTo(b, goal)]
          yield { at: [], say: `Here is one that touches two: ${name(a)} and ${name(b)}. Whoever takes off all ways through the one and then all through the other takes it off twice.`, vars: {}, ...draw({ pair: way }) }
          yield { at: [], say: `So each way is taken off only where it meets a faulty point for the first time. This one belongs to ${name(a)}. How many belong to each point?`, vars: {}, ...draw({ pair: wayTo([0, 0], a), now: [a] }) }
        }
        yield { at: 'sort', say: points.length ? 'Go through the faulty points row by row, each row from left to right. The goal comes last and is treated in the same way.' : 'So the goal is the only point to look at.', vars: {}, ...draw({ now: [...points, goal] }) }
        const all = [...points, goal]
        for (let i = 0; i < all.length; i++) {
          const here = all[i], last = i === points.length
          let left = between([0, 0], here)
          yield { at: 'all', say: `${last ? 'The goal' : name(here)}: ${steps(here[0])} down and ${here[1]} to the right. ${Math.min(...here) > 1 ? `${sumFor(...here)} = ` : Math.min(...here) ? `The step ${here[0] === 1 ? 'down' : 'to the right'} can be any of the ${here[0] + here[1]}, so ` : 'There is only one order, so '}${waysOf(left)} ${left === 1 ? 'leads' : 'lead'} there.`, vars: { left }, ...draw({ pair: area([0, 0], here), now: [here] }) }
          for (let j = 0; j < i; j++) {
            const on = between(all[j], here)
            if (!on) {
              yield { at: 'off', say: `${name(all[j])} lies further right, so no way leads from there to ${last ? 'the goal' : name(here)}. Take off 0.`, vars: { left }, ...draw({ gone: [all[j]], now: [here] }) }
              continue
            }
            left -= first[j] * on
            const to = first[j] === between([0, 0], all[j]) ? `${waysOf(first[j])} ${first[j] === 1 ? 'leads' : 'lead'} to ${name(all[j])}` : `${waysOf(first[j])} ${first[j] === 1 ? 'comes' : 'come'} to ${name(all[j])} with no × before`
            yield { at: 'off', say: first[j] ? `${to}, and ${on} ${on === 1 ? 'leads' : 'lead'} on from there. So ${first[j]} · ${on} = ${first[j] * on} of the ${between([0, 0], here)} met ${name(all[j])} first, and ${left} ${is(left)} left.` : `No way comes to ${name(all[j])} with no × before, so none has its first one there. Take off 0.`, vars: { left }, ...draw({ pair: area(all[j], here), now: [here] }) }
          }
          first.push(left)
          rows[here[0]][here[1]] = left
          if (!last) yield { at: 'note', say: `So for ${wires(left)} this is the first faulty point. Write ${left} here.`, vars: { left }, ...draw({ now: [here] }) }
        }
        const each = points.map((p) => between([0, 0], p) * between(p, goal)), own = each.reduce((a, b) => a - b, every)
        yield { at: 'end', say: `${first.at(-1) === every ? 'Nothing had to be taken off' : 'Every bad way was taken off once'}. ${waysOf(first.at(-1))} ${is(first.at(-1))} left.${own === first.at(-1) ? '' : ` Taking off all ways through each point would give ${[every, ...each].join(' - ')} = ${own}.`}`, vars: { left: first.at(-1) }, ...draw({ good: [goal] }) }
        return first.at(-1) % P
      },
      code: {
        python: `
P = 99991

def ways_for_the_wire(rows, cols, faulty):
    most = rows + cols
    product = [1] * (most + 1)
    for i in range(1, most + 1):
        product[i] = product[i - 1] * i % P
    undo = [pow(product[most], P - 2, P)] * (most + 1)
    for i in range(most, 0, -1):
        undo[i - 1] = undo[i] * i % P

    def between(a, b):
        down, right = b[0] - a[0], b[1] - a[1]
        if right < 0:
            return 0
        return product[down + right] * undo[down] * undo[right] % P

    points = sorted(faulty) + [[rows - 1, cols - 1]]   #@ sort
    first = []
    for here in points:
        left = between([0, 0], here)         #@ all
        for ways, before in zip(first, points):
            left -= ways * between(before, here)   #@ off
        first.append(left % P)               #@ note
    return first[-1]                         #@ end
`,
        js: `
const P = 99991;

function power(base, exponent) {
  let result = 1;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = result * base % P;
    base = base * base % P;
    exponent = Math.floor(exponent / 2);
  }
  return result;
}

function waysForTheWire(rows, cols, faulty) {
  const most = rows + cols, product = [1], undo = [];
  for (let i = 1; i <= most; i++) product[i] = product[i - 1] * i % P;
  undo[most] = power(product[most], P - 2);
  for (let i = most; i > 0; i--) undo[i - 1] = undo[i] * i % P;

  function between(a, b) {
    const down = b[0] - a[0], right = b[1] - a[1];
    if (right < 0) return 0;
    return product[down + right] * undo[down] % P * undo[right] % P;
  }

  const points = [...faulty].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  points.push([rows - 1, cols - 1]);         //@ sort
  const first = [];
  for (const here of points) {
    let left = between([0, 0], here);        //@ all
    first.forEach((ways, j) => {
      left = (left + P - ways * between(points[j], here) % P) % P;   //@ off
    });
    first.push(left);                        //@ note
  }
  return first[first.length - 1];            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long P = 99991;
  static long[] product, undo;

  static long power(long base, long exponent) {
    long result = 1;
    while (exponent > 0) {
      if (exponent % 2 == 1) result = result * base % P;
      base = base * base % P;
      exponent /= 2;
    }
    return result;
  }

  static long between(int[] a, int[] b) {
    int down = b[0] - a[0], right = b[1] - a[1];
    if (right < 0) return 0;
    return product[down + right] * undo[down] % P * undo[right] % P;
  }

  static int waysForTheWire(int rows, int cols, int[][] faulty) {
    int most = rows + cols, k = faulty.length;
    product = new long[most + 1];
    undo = new long[most + 1];
    product[0] = 1;
    for (int i = 1; i <= most; i++) product[i] = product[i - 1] * i % P;
    undo[most] = power(product[most], P - 2);
    for (int i = most; i > 0; i--) undo[i - 1] = undo[i] * i % P;

    int[][] points = Arrays.copyOf(faulty, k + 1);
    points[k] = new int[]{rows - 1, cols - 1};
    Arrays.sort(points, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@ sort
    int[] start = {0, 0};
    long[] first = new long[k + 1];
    for (int i = 0; i <= k; i++) {
      long left = between(start, points[i]);   //@ all
      for (int j = 0; j < i; j++) {
        left = (left + P - first[j] * between(points[j], points[i]) % P) % P;   //@ off
      }
      first[i] = left;                       //@ note
    }
    return (int) first[k];                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const long long P = 99991;

long long power(long long base, long long exponent) {
  long long result = 1;
  while (exponent > 0) {
    if (exponent % 2 == 1) result = result * base % P;
    base = base * base % P;
    exponent /= 2;
  }
  return result;
}

int waysForTheWire(int rows, int cols, const vector<vector<int>>& faulty) {
  int most = rows + cols;
  vector<long long> product(most + 1, 1), undo(most + 1, 1);
  for (int i = 1; i <= most; i++) product[i] = product[i - 1] * i % P;
  undo[most] = power(product[most], P - 2);
  for (int i = most; i > 0; i--) undo[i - 1] = undo[i] * i % P;

  auto between = [&](const vector<int>& a, const vector<int>& b) -> long long {
    int down = b[0] - a[0], right = b[1] - a[1];
    if (right < 0) return 0;
    return product[down + right] * undo[down] % P * undo[right] % P;
  };

  vector<vector<int>> points = faulty;
  points.push_back({rows - 1, cols - 1});
  sort(points.begin(), points.end());        //@ sort
  vector<long long> first;
  for (const auto& here : points) {
    long long left = between({0, 0}, here);  //@ all
    for (size_t j = 0; j < first.size(); j++) {
      left = (left + P - first[j] * between(points[j], here) % P) % P;   //@ off
    }
    first.push_back(left);                   //@ note
  }
  return first.back();                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes off all ways through each faulty point',
      js: `
function waysForTheWire(rows, cols, faulty) {
  const between = (a, b) => {
    let n = 1;
    for (let i = 1; i <= b[0] - a[0]; i++) n = n * (b[1] - a[1] + i) / i;
    return n;
  };
  const goal = [rows - 1, cols - 1];
  let ways = between([0, 0], goal);
  for (const point of faulty) ways -= between([0, 0], point) * between(point, goal);
  return (ways % 99991 + 99991) % 99991;
}
`,
    },
    {
      name: 'Goes through the points as they are listed',
      js: `
function waysForTheWire(rows, cols, faulty) {
  const between = (a, b) => {
    if (b[0] < a[0] || b[1] < a[1]) return 0;
    let n = 1;
    for (let i = 1; i <= b[0] - a[0]; i++) n = n * (b[1] - a[1] + i) / i;
    return n;
  };
  const points = [...faulty, [rows - 1, cols - 1]], first = [];
  for (const here of points) first.push(first.reduce((left, ways, j) => left - ways * between(points[j], here), between([0, 0], here)));
  return (first.at(-1) % 99991 + 99991) % 99991;
}
`,
    },
    {
      name: 'Writes a 1 on every point along the upper and the left edge',
      js: `
function waysForTheWire(rows, cols, faulty) {
  const bad = new Set(faulty.map(([r, c]) => r * cols + c)), ways = new Array(cols).fill(1);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (bad.has(r * cols + c)) ways[c] = 0;
      else ways[c] = r && c ? (ways[c] + ways[c - 1]) % 99991 : 1;
    }
  }
  return ways[cols - 1];
}
`,
    },
    {
      name: 'Adds back the ways through two faulty points and stops there',
      js: `
function waysForTheWire(rows, cols, faulty) {
  const between = (a, b) => {
    if (b[0] < a[0] || b[1] < a[1]) return 0;
    let n = 1;
    for (let i = 1; i <= b[0] - a[0]; i++) n = n * (b[1] - a[1] + i) / i;
    return n;
  };
  const start = [0, 0], goal = [rows - 1, cols - 1];
  let ways = between(start, goal);
  for (const a of faulty) ways -= between(start, a) * between(a, goal);
  for (const a of faulty) for (const b of faulty) if (a !== b) ways += between(start, a) * between(a, b) * between(b, goal);
  return (ways % 99991 + 99991) % 99991;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking off a way twice', text: 'In the first sample 2 · 10 = 20 of the 35 ways go through (1, 1), and 10 · 2 = 20 through (2, 3). 35 - 20 - 20 is -5. The 2 · 3 · 2 = 12 ways that touch both points were taken off two times.', wrong: 'Takes off all ways through each faulty point', shows: { rows: 4, cols: 5, faulty: [[1, 1], [2, 3]] } },
    { title: 'Forgetting to sort', text: 'The number of a point needs the numbers of all points that a wire can meet before. If (2, 3) is worked out first, nobody knows yet how many ways came through (1, 1).', wrong: 'Goes through the points as they are listed', shows: { rows: 4, cols: 5, faulty: [[2, 3], [1, 1]] } },
    { title: 'Ones along the whole edge', text: 'In the upper row the wire can only come from the left. Behind a faulty point nothing arrives any more, so all points after it get a 0 and not a 1.', wrong: 'Writes a 1 on every point along the upper and the left edge', shows: { rows: 2, cols: 4, faulty: [[0, 1]] } },
    { title: 'Stopping after the pairs', text: 'You can also add back what was taken off twice. But a way through three faulty points is then taken off three times and added back three times, so it counts again. It would go on with triples, then groups of four and so on.', wrong: 'Adds back the ways through two faulty points and stops there', shows: { rows: 5, cols: 5, faulty: [[1, 1], [2, 2], [3, 3]] } },
    { title: 'A rest below 0', text: 'After taking off, the rest may be less than 0, although the real number is not. In JavaScript, Java and C++ add 99,991 before the next `%`. Python does it by itself.' },
  ],
  questions: [
    { q: 'Why is the goal treated like a faulty point?', a: 'The question is the same for both: how many ways come here without touching a faulty point before? For the goal this number is the answer. So the program needs no extra part for the end.' },
    { q: 'Do I have to go row by row?', a: 'No. Any order works in which a point comes after all points that can lead to it. You can also sort by row plus column, which is the number of steps from the start.' },
    { q: 'Why not add and subtract all groups of points?', a: 'That is right too, if you go on with triples, groups of four and so on. But 500 points have 2 to the power of 500 groups. Sorting by the first point needs only the pairs.' },
    { q: 'How do I count the ways that touch exactly one faulty point?', a: 'For each point multiply the ways that come there without meeting another one by the ways that lead from there to the goal without meeting another one. The second number is found in the same way, from the goal backwards. Then add up all products.' },
    { q: 'What if whole areas are blocked?', a: 'Then every point in them counts as faulty, and that can be very many. The table with a number on each point is better in that case, because it does not care how many are blocked.' },
  ],
  related: ['ways-through-a-grid', 'choose-k-of-n-with-a-remainder', 'numbers-divisible-by-one-of-a-list', 'inverse-for-dividing-with-remainders', 'always-ahead-while-counting-votes'],
}
