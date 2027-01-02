const M = 1000003
const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const pairsSay = (n) => (n === 1 ? '1 pair' : `${n} pairs`)
// In how many ways each field can be reached from the field (r0, c0)
const reach = (garden, r0, c0) => {
  const out = garden.map((row) => [...row].map(() => 0))
  for (let r = r0; r < garden.length; r++) for (let c = c0 && r === r0 ? c0 : 0; c < garden[0].length; c++) if (garden[r][c] !== '#') out[r][c] = r === r0 && c === c0 ? 1 : ((r ? out[r - 1][c] : 0) + (c ? out[r][c - 1] : 0)) % M
  return out
}
// One way from a field to another, to the right as long as that leads on, or undefined
const oneWay = (garden, [r0, c0], [r1, c1]) => {
  const go = (r, c) => {
    if (r > r1 || c > c1 || garden[r][c] === '#') return undefined
    if (r === r1 && c === c1) return [[r, c]]
    const on = go(r, c + 1) ?? go(r + 1, c)
    return on && [[r, c], ...on]
  }
  return go(r0, c0)
}
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
// The garden with two pipes. What both use is shown as bad, except for the tap and the pond
const plot = (garden, { upper = [], lower = [], numbers, tone = {} } = {}) => {
  const R = garden.length, C = garden[0].length, both = upper.filter((p) => lower.some((q) => same(p, q))), line = (way) => (way.length ? [[0, 0], ...way, [R - 1, C - 1]].slice(1).map((q, i) => [i ? way[i - 1] : [0, 0], q]) : [])
  return {
    rows: garden.map((row, r) => [...row].map((x, c) => (r + c === 0 ? 'tap' : r + c === R + C - 2 ? 'pond' : x === '#' ? '#' : numbers?.[r][c] || ''))),
    tone: { pair: upper.filter((p) => !both.includes(p)), good: lower.filter((p) => !upper.some((q) => same(p, q))), bad: both, ...tone },
    arrows: [...line(upper), ...line(lower)],
  }
}

export default {
  rank: 20035,
  title: 'Pairs of ways that never touch',
  known: ['Lindström-Gessel-Viennot lemma', 'non-intersecting lattice paths', 'Narayana numbers'],
  also: ['lgv lemma', 'two disjoint paths in a grid', 'vertex disjoint grid paths', 'swapping tails of paths', 'two turtles in a grid'],
  level: 'very hard',
  sections: ['number-theory', 'matrices'],
  parts: { 'dp-grids': 'two-at-once' },
  tags: ['dynamic programming', 'combinations', 'counting', 'matrix'],
  topics: [],
  about: 'Two pipes run from a tap to a pond through a garden full of trees and must not share a field. In how many ways can they be laid?',

  task: [
    'A garden is divided into fields. `garden` shows it row by row: a dot `.` is a free field, on a `#` stands a tree. The tap is in the upper left corner and the pond in the lower right one. Both corners are free.',
    'Two pipes are to be laid from the tap to the pond. A pipe goes from field to field, each time to the next one on the right or to the next one below, and never through a tree. Apart from the two corners no field may be used by both pipes.',
    'Return in how many ways the two pipes can be laid. They are alike, so exchanging them does not make a new way. The number gets very large: return only the remainder it leaves when divided by 1,000,003.',
  ],
  call: {
    name: 'countPairs',
    takes: { garden: { type: 'string[]', label: 'Rows of the garden', least: 2, upTo: 1500, most: 5 } },
    gives: 'int',
    valid({ garden }) {
      const cols = garden[0].length
      if (cols < 2 || cols > 1500 || garden.some((row) => row.length !== cols)) return 'All rows need the same length, 2 to 1,500 fields.'
      if (garden.some((row) => /[^.#]/.test(row))) return 'Only dots and # are allowed: free fields and trees.'
      if (garden[0][0] === '#' || garden.at(-1)[cols - 1] === '#') return 'The tap and the pond need a free field.'
    },
  },
  examples: [
    { in: { garden: ['.....', '.#...', '.....', '.#...'] }, out: 8, why: 'The lower pipe has to pass under the first tree and can go down in two columns behind it. One choice leaves 5 ways for the upper pipe, the other one 3.' },
    { in: { garden: ['...', '..#', '#..', '...'] }, out: 0, why: 'Between the two trees there is only one way through, over the two fields in the middle. Both pipes would need them.' },
    { in: { garden: ['....', '....'] }, out: 1, why: 'One pipe keeps to the upper row until the end, the other one goes down at once.' },
  ],
  limits: [
    { is: '2 to 1,500 rows and 2 to 1,500 columns', so: 'More than two million fields. A table for every pair of rows is filled again on each of 3,000 slanting lines, which is billions of steps.', met: ({ garden }) => garden.length === 1500 && garden[0].length === 1500 },
    { is: 'The answer is a remainder by 1,000,003', so: 'The product of two such remainders is still exact in JavaScript, but it needs 64 bits in Java and C++.', met: ({ garden }) => garden.length > 20 },
  ],
  hints: [
    'The two pipes part right at the tap. Which field does each of them enter first, and through which fields can they reach the pond?',
    'Without the rule about touching you could count each pipe by itself and multiply. So how many of these pairs do touch?',
    'Take a pair that touches and look at the first field both use. What happens if the two pipes exchange everything that comes after it?',
  ],
  asks: {
    views: { garden: { type: 'grid', label: 'the garden', look: 'map' } },
    *steps({ garden }) {
      const draw = (say, upper, lower) => ({ say, garden: plot(garden, { upper, lower }) })
      const high = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [2, 4]]
      yield draw('Two pipes lead from the tap to the pond, always to the right or down, and around the trees.', [], [])
      yield draw('This is allowed. The two pipes have only the tap and the pond in common.', high, [[1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [3, 3]])
      yield draw('This is not allowed, because both pipes go through the same field in the third row.', [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4]], [[1, 0], [2, 0], [2, 1], [2, 2], [2, 3], [3, 3]])
      yield draw('Fields side by side are fine. Here the pipes run close together and never share one.', [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 4]], [[1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [3, 3]])
      yield draw('There are 8 ways to lay both pipes, and it does not matter which pipe is which. Return 8.', high, [[1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [3, 3]])
    },
  },
  hidden: [
    { name: 'The smallest garden', in: { garden: ['..', '..'] }, breaks: 'Counting the same two pipes twice, once with each of them above. They are alike, so there is 1 way.', catches: ['Counts each pair twice'] },
    { name: 'A tree beside the tap', in: { garden: ['.#..', '....', '....'] }, breaks: 'Starting a count with 1 and not looking at the field. The upper pipe cannot even leave the tap.', catches: ['Starts on a tree beside the tap', 'Any two different ways'] },
    { name: 'A tree below the tap', in: { garden: ['....', '#...', '....', '....'] }, breaks: 'Looking at the tree on one side of the tap only. Here it stands on the first field of the lower pipe.', catches: ['Starts on a tree beside the tap'] },
    { name: 'A tree beside the pond', in: { garden: ['....', '....', '..#.'] }, breaks: 'Counting pairs that are only different somewhere. Both pipes have to come to the pond from above, over the same field.', catches: ['Any two different ways'] },
    { name: 'One gap in a hedge', in: { garden: ['.....', '.....', '##.##', '.....', '.....'] }, breaks: 'Multiplying the numbers of the two pipes without taking anything away. Both have to go through the one gap, so nothing is left.', catches: ['Takes nothing away', 'Takes a pair away for each shared field'] },
    { name: 'Long stretches together', in: { garden: ['.....', '.....', '.....'] }, breaks: 'Taking away one pair for every field where two pipes can meet. Who shares three fields is taken away three times.', catches: ['Takes a pair away for each shared field'] },
    { name: 'Higher than wide', in: { garden: ['...', '...', '.#.', '...', '#..', '...'] }, breaks: 'Mixing up rows and columns. The garden has 6 rows with 3 fields each.' },
    { name: 'Below zero', in: { garden: Array(10).fill('..........') }, breaks: 'Giving back a negative number. After taking remainders the larger product can be the smaller one.', catches: ['Can go below 0'] },
    { name: 'A garden of middle size', size: 110, make: 'random', breaks: 'Listing all ways of a pipe to compare them in pairs. There are more than 10⁵⁰ of them already.', catches: ['Takes nothing away'] },
    { name: 'Largest size, by chance', size: 1500, make: 'random', breaks: 'A table that knows where both pipes are. On each of 3,000 slanting lines it has more than a million pairs of rows.', catches: ['both-at-once', 'Takes nothing away', 'Any two different ways'] },
    { name: 'Largest size, no tree at all', size: 1500, make: (r, n) => ({ garden: Array(n).fill('.'.repeat(n)) }), want: ({ garden }) => narayana(garden.length, garden[0].length), breaks: 'Products in 32 bits, or a remainder below zero. The product that is taken away leaves the larger remainder here.', catches: ['both-at-once', 'Can go below 0', 'Counts each pair twice'] },
    { name: 'Largest size, one gap in a hedge', size: 1500, make: (r, n) => { const gap = r.int(2, n - 3), at = n >> 1; return { garden: upTo(n).map((i) => (i === at ? '#'.repeat(gap) + '.' + '#'.repeat(n - 1 - gap) : '.'.repeat(n))) } }, want: () => 0, breaks: 'Any mistake in what is taken away. Both products are equal here, and nothing may be left.', catches: ['both-at-once', 'Takes nothing away'] },
    { name: 'Largest size, a tree beside the tap', size: 1500, make: (r, n) => ({ garden: upTo(n).map((i) => (i ? '.' : '.#') + '.'.repeat(n - (i ? 1 : 2))) }), want: () => 0, breaks: 'A pipe that grows out of a tree. Of 2,250,000 fields a single one is not free, and it is the one the upper pipe needs first.', catches: ['both-at-once', 'Starts on a tree beside the tap', 'Any two different ways'] },
    { name: 'Largest size, two long rows', size: 1500, make: (r, n) => ({ garden: ['.'.repeat(n), '.'.repeat(n)] }), want: () => 1, breaks: 'Counting every column in which the upper pipe can come down. It has to wait for the last one.', catches: ['Any two different ways'] },
    { name: 'Nearly the largest, one column less', size: 1500, make: (r, n) => ({ garden: Array(n).fill('.'.repeat(n - 1)) }), want: ({ garden }) => narayana(garden.length, garden[0].length), breaks: 'A table with as many columns as rows. Here there is one column less, and the fields beside the pond lie elsewhere.', catches: ['both-at-once', 'Can go below 0'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(2, 5), cols = n ?? r.int(2, 6), part = n ? 0.06 : r.pick([0, 0.1, 0.2])
    const free = (i, k) => i + k === 0 || i + k === rows + cols - 2 || (n && (i + k === 1 || i + k === rows + cols - 3))
    return { garden: r.list(rows, (i) => r.list(cols, (k) => (!free(i, k) && r.chance(part) ? '#' : '.')).join('')) }
  },

  approaches: [
    {
      id: 'both-at-once',
      name: 'Let both pipes grow in step',
      time: 'O((r + c) · r²)', space: 'O(r²)', growth: false,
      cost: 'r is the number of rows and c the number of columns. On each of r + c slanting lines every pair of rows is worked out. With 1,500 rows and columns that is 3,000 times 1.1 million pairs.',
      idea: [
        'Lay both pipes at the same time, one field each per step. After the same number of steps both ends are on the same slanting line of the garden, so their two rows say everything.',
        'For each pair of rows keep the number of ways in which the two ends can have got there without sharing a field. One step earlier each of the two ends was in the same row or in the row above. That makes four pairs to add up.',
      ],
      right: 'Two pipes can only share a field after the same number of steps, because the number of steps to a field is fixed by where it lies. So it is enough to leave out pairs with equal rows at each step. Every way to lay both pipes passes through exactly one pair per step, and it is counted there once.',
      use: 'For gardens up to about 300 by 300. It is also the way when the two pipes influence each other in some other manner.',
      views: { garden: { type: 'grid', label: 'the garden, this step lit', look: 'map' }, pairs: { type: 'grid', label: 'ways per pair of rows: upper down, lower across' } },
      *steps({ garden }) {
        const R = garden.length, C = garden[0].length, free = (r, c) => c >= 0 && c < C && garden[r][c] === '.', names = upTo(R).map((r) => `row ${r + 1}`)
        let old = upTo(R).map(() => Array(R).fill(0))
        if (free(0, 1) && free(1, 0)) old[0][1] = 1
        const draw = (at, say, step, table, tone, line) => ({ at, say, vars: step ? { step } : {}, garden: plot(garden, { tone: { now: line.filter(([r, c]) => garden[r][c] !== '#') } }), pairs: { rows: table.map((row, i) => row.map((x, j) => (j <= i ? '' : x))), left: names, top: upTo(R).map((r) => r + 1), tone: { ...tone, gone: upTo(R).flatMap((i) => upTo(i + 1).map((j) => [i, j])) } } })
        yield draw(['begin', ...(old[0][1] ? ['part'] : [])], old[0][1] ? 'The pipes part at the tap: one end is in row 1, the other one in row 2. That is 1 way.' : 'A tree stands right beside the tap. One of the two pipes cannot begin.', 1, old, { [old[0][1] ? 'good' : 'bad']: [[0, 1]] }, [[0, 1], [1, 0]])
        for (let step = 2; step < R + C - 2; step++) {
          const now = old.map((row, i) => row.map((_, j) => (j > i && free(i, step - i) && free(j, step - j) ? (old[i][j] + (old[i - 1]?.[j] ?? 0) + (old[i][j - 1] ?? 0) + (old[i - 1]?.[j - 1] ?? 0)) % M : 0)))
          const all = upTo(R).flatMap((i) => upTo(R).map((j) => [i, j])).filter(([i, j]) => now[i][j]), best = all.reduce((a, b) => (a && now[a[0]][a[1]] >= now[b[0]][b[1]] ? a : b), undefined)
          const from = best ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [best[0] - a, best[1] - b]).filter(([i, j]) => i >= 0 && old[i][j]) : []
          const sum = from.map(([i, j]) => old[i][j]).join(' + ')
          old = now
          yield draw(best ? ['begin', 'add'] : 'begin', best ? `Step ${step}: rows ${best[0] + 1} and ${best[1] + 1} come from the ${from.length > 1 ? 'pairs' : 'pair'} ${from.map(([i, j]) => `(${i + 1}, ${j + 1})`).join(', ')}. ${from.length > 1 ? `${sum} = ` : 'Still '}${ways(now[best[0]][best[1]])}.${all.length > 1 ? ` In all ${all.length} pairs are possible.` : ''}` : `Step ${step}: no pair of rows is possible any more.`, step, now, best ? { now: [best] } : {}, upTo(R).filter((r) => step - r >= 0 && step - r < C).map((r) => [r, step - r]))
        }
        yield draw('end', `Beside the pond the ends have to be in rows ${R - 1} and ${R}. That works in ${ways(old[R - 2][R - 1])}.`, 0, old, { good: [[R - 2, R - 1]] }, [[R - 2, C - 1], [R - 1, C - 2]])
        return old[R - 2][R - 1]
      },
      code: {
        python: `
def count_pairs(garden):
    rows, cols = len(garden), len(garden[0])
    pairs = [[0] * (rows + 1) for _ in range(rows + 1)]
    if garden[0][1] == '.' and garden[1][0] == '.':        #@ begin
        pairs[1][2] = 1                                    #@ part
    for step in range(2, rows + cols - 2):                 #@ begin
        for i in range(rows - 1, -1, -1):
            for j in range(rows - 1, i, -1):
                a, b = step - i, step - j
                if b < 0 or a >= cols or garden[i][a] == '#' or garden[j][b] == '#':
                    pairs[i + 1][j + 1] = 0
                else:
                    both = pairs[i + 1][j + 1] + pairs[i][j + 1]
                    pairs[i + 1][j + 1] = (both + pairs[i + 1][j] + pairs[i][j]) % 1000003   #@ add
    return pairs[rows - 1][rows]                           #@ end
`,
        js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length;
  const pairs = Array.from({ length: rows + 1 }, () => new Array(rows + 1).fill(0));
  if (garden[0][1] === '.' && garden[1][0] === '.') {      //@ begin
    pairs[1][2] = 1;                                       //@ part
  }
  for (let step = 2; step < rows + cols - 2; step++) {     //@ begin
    for (let i = rows - 1; i >= 0; i--) {
      for (let j = rows - 1; j > i; j--) {
        const a = step - i, b = step - j;
        if (b < 0 || a >= cols || garden[i][a] === '#' || garden[j][b] === '#') {
          pairs[i + 1][j + 1] = 0;
        } else {
          const both = pairs[i + 1][j + 1] + pairs[i][j + 1];
          pairs[i + 1][j + 1] = (both + pairs[i + 1][j] + pairs[i][j]) % 1000003;   //@ add
        }
      }
    }
  }
  return pairs[rows - 1][rows];                            //@ end
}
`,
        java: `
class Solution {
  static int countPairs(String[] garden) {
    int rows = garden.length, cols = garden[0].length();
    int[][] pairs = new int[rows + 1][rows + 1];
    if (garden[0].charAt(1) == '.' && garden[1].charAt(0) == '.') {   //@ begin
      pairs[1][2] = 1;                                     //@ part
    }
    for (int step = 2; step < rows + cols - 2; step++) {   //@ begin
      for (int i = rows - 1; i >= 0; i--) {
        for (int j = rows - 1; j > i; j--) {
          int a = step - i, b = step - j;
          boolean inside = b >= 0 && a < cols;
          if (!inside || garden[i].charAt(a) == '#' || garden[j].charAt(b) == '#') {
            pairs[i + 1][j + 1] = 0;
          } else {
            int both = pairs[i + 1][j + 1] + pairs[i][j + 1];
            pairs[i + 1][j + 1] = (both + pairs[i + 1][j] + pairs[i][j]) % 1000003;   //@ add
          }
        }
      }
    }
    return pairs[rows - 1][rows];                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countPairs(const vector<string>& garden) {
  int rows = garden.size(), cols = garden[0].size();
  vector<vector<int>> pairs(rows + 1, vector<int>(rows + 1, 0));
  if (garden[0][1] == '.' && garden[1][0] == '.') {        //@ begin
    pairs[1][2] = 1;                                       //@ part
  }
  for (int step = 2; step < rows + cols - 2; step++) {     //@ begin
    for (int i = rows - 1; i >= 0; i--) {
      for (int j = rows - 1; j > i; j--) {
        int a = step - i, b = step - j;
        if (b < 0 || a >= cols || garden[i][a] == '#' || garden[j][b] == '#') {
          pairs[i + 1][j + 1] = 0;
        } else {
          int both = pairs[i + 1][j + 1] + pairs[i][j + 1];
          pairs[i + 1][j + 1] = (both + pairs[i + 1][j] + pairs[i][j]) % 1000003;   //@ add
        }
      }
    }
  }
  return pairs[rows - 1][rows];                            //@ end
}
`,
      },
    },
    {
      id: 'swap-the-tails',
      name: 'Count all pairs, swap the tails of those that touch',
      time: 'O(r · c)', space: 'O(c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Two walks over the garden with one addition per field, then two products. For 1,500 by 1,500 fields that is 4.5 million additions.',
      idea: [
        'One pipe leaves the tap to the right, the other one downwards. At the pond one arrives from above and one from the left. Pipes that do not touch keep their sides, so the **upper** one goes from the upper start to the upper end, and the lower one from the lower start to the lower end.',
        'Count both by themselves and multiply. Now pairs that touch are in there too, and they have to go. Take such a pair, find the first field both use, and let the pipes exchange everything after it. Now each of them ends on the wrong side.',
        'The other way round, two pipes with exchanged ends have to meet somewhere, and swapping at the first meeting brings the touching pair back. So there are exactly as many touching pairs as pairs with exchanged ends, and those are again a simple product.',
      ],
      right: 'The swap does not change which field is the first common one, so doing it twice gives the old pair again. That makes it a perfect match between touching pairs with the right ends and all pairs with exchanged ends. The second kind always touches: a pipe that begins above and ends below cannot pass the other one without using one of its fields, because both only go right and down. Right ends minus exchanged ends leaves the pairs that never touch.',
      use: 'Whenever two walkers must not meet and both can only go forwards. For three or more walkers a determinant takes the place of the two products.',
      views: { garden: { type: 'grid', label: 'the garden', look: 'map' }, count: { type: 'grid', label: 'ways from each start to each end' } },
      *steps({ garden }) {
        const R = garden.length, C = garden[0].length, up = reach(garden, 0, 1), low = reach(garden, 1, 0), ends = [[R - 2, C - 1], [R - 1, C - 2]], at = (t) => ends.map(([r, c]) => t[r][c]), upper = at(up), lower = at(low)
        const right = upper[0] * lower[1], crossed = upper[1] * lower[0], answer = (((right - crossed) % M) + M) % M
        const draw = (marks, say, vars, view, done, tone = {}) => ({ at: marks, say, vars, garden: plot(garden, view), count: { rows: [done > 0 ? upper : ['', ''], done > 1 ? lower : ['', '']], left: ['from above', 'from below'], top: ['above', 'below'], tone } })
        yield draw([], 'One pipe begins above and one below. Beside the pond one ends above and one below.', {}, { tone: { pair: [[0, 1], ends[0]], good: [[1, 0], ends[1]] } }, 0)
        yield draw(['upper', 'count'], `From the upper start: ${ways(upper[0])} to the upper end, ${upper[1]} to the lower one. Each field adds up what comes from above and from the left.`, {}, { numbers: up, tone: { now: ends } }, 1, { now: [[0, 0], [0, 1]] })
        yield draw(['lower', 'count'], `The same from the lower start: ${lower[0]} to the upper end, ${ways(lower[1])} to the lower one.`, {}, { numbers: low, tone: { now: ends } }, 2, { now: [[1, 0], [1, 1]] })
        const a = crossed ? oneWay(garden, [0, 1], ends[1]) : undefined, b = crossed ? oneWay(garden, [1, 0], ends[0]) : undefined
        if (a && b) {
          const meet = a.find((p) => b.some((q) => same(p, q))), i = a.findIndex((p) => same(p, meet)), j = b.findIndex((p) => same(p, meet)), A = [...a.slice(0, i), ...b.slice(j)], B = [...b.slice(0, j), ...a.slice(i)]
          yield draw([], `Upper to upper times lower to lower: ${upper[0]} · ${lower[1]} = ${right} pairs. But some touch, like this one.`, {}, { upper: A, lower: B }, 2, { good: [[0, 0], [1, 1]] })
          yield draw([], 'At the first common field the pipes exchange what comes after it. Now the upper pipe ends below and the lower one above.', {}, { upper: a, lower: b }, 2, { good: [[0, 0], [1, 1]], bad: [[0, 1], [1, 0]] })
          yield draw([], `Each pair with exchanged ends has to meet, and swapping back gives one touching pair. So ${upper[1]} · ${lower[0]} = ${pairsSay(crossed)} ${crossed === 1 ? 'touches' : 'touch'}.`, {}, { upper: a, lower: b }, 2, { bad: [[0, 1], [1, 0]] })
        } else yield draw([], right ? `${upper[0]} · ${lower[1]} = ${pairsSay(right)}. With exchanged ends there is none, so nobody touches.` : 'One of the pipes cannot be laid at all, so there is no pair.', {}, {}, 2, { good: [[0, 0], [1, 1]], bad: [[0, 1], [1, 0]] })
        yield draw('end', `${right} − ${crossed} = ${right - crossed}. ${answer === right - crossed ? `The pipes can be laid in ${ways(answer)}.` : `The remainder is ${answer}.`}`, {}, {}, 2, { good: [[0, 0], [1, 1]], bad: [[0, 1], [1, 0]] })
        return answer
      },
      code: {
        python: `
def count_pairs(garden):
    rows, cols = len(garden), len(garden[0])

    def ways_from(r0, c0):
        ways = [0] * cols
        ways[c0] = 1
        above = 0
        for r in range(r0, rows):
            run = 0
            for c, field in enumerate(garden[r]):
                run = 0 if field == '#' else (run + ways[c]) % 1000003   #@ count
                ways[c] = run
            if r == rows - 2:
                above = run
        return above, ways[cols - 2]

    upper = ways_from(0, 1)                                #@ upper
    lower = ways_from(1, 0)                                #@ lower
    return (upper[0] * lower[1] - upper[1] * lower[0]) % 1000003   #@ end
`,
        js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length;
  function waysFrom(r0, c0) {
    const ways = new Array(cols).fill(0);
    ways[c0] = 1;
    let above = 0;
    for (let r = r0; r < rows; r++) {
      let run = 0;
      for (let c = 0; c < cols; c++) {
        run = garden[r][c] === '#' ? 0 : (run + ways[c]) % 1000003;   //@ count
        ways[c] = run;
      }
      if (r === rows - 2) above = run;
    }
    return [above, ways[cols - 2]];
  }
  const upper = waysFrom(0, 1);                            //@ upper
  const lower = waysFrom(1, 0);                            //@ lower
  const left = (upper[0] * lower[1] - upper[1] * lower[0]) % 1000003;
  return (left + 1000003) % 1000003;                       //@ end
}
`,
        java: `
class Solution {
  static int countPairs(String[] garden) {
    long[] upper = waysFrom(garden, 0, 1);                 //@ upper
    long[] lower = waysFrom(garden, 1, 0);                 //@ lower
    long left = (upper[0] * lower[1] - upper[1] * lower[0]) % 1000003;
    return (int) ((left + 1000003) % 1000003);             //@ end
  }

  static long[] waysFrom(String[] garden, int r0, int c0) {
    int rows = garden.length, cols = garden[0].length();
    int[] ways = new int[cols];
    ways[c0] = 1;
    int above = 0;
    for (int r = r0; r < rows; r++) {
      int run = 0;
      for (int c = 0; c < cols; c++) {
        run = garden[r].charAt(c) == '#' ? 0 : (run + ways[c]) % 1000003;   //@ count
        ways[c] = run;
      }
      if (r == rows - 2) above = run;
    }
    return new long[] {above, ways[cols - 2]};
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

pair<long long, long long> waysFrom(const vector<string>& garden, int r0, int c0) {
  int rows = garden.size(), cols = garden[0].size();
  vector<int> ways(cols, 0);
  ways[c0] = 1;
  int above = 0;
  for (int r = r0; r < rows; r++) {
    int run = 0;
    for (int c = 0; c < cols; c++) {
      run = garden[r][c] == '#' ? 0 : (run + ways[c]) % 1000003;   //@ count
      ways[c] = run;
    }
    if (r == rows - 2) above = run;
  }
  return {above, ways[cols - 2]};
}

int countPairs(const vector<string>& garden) {
  auto upper = waysFrom(garden, 0, 1);                     //@ upper
  auto lower = waysFrom(garden, 1, 0);                     //@ lower
  long long left = (upper.first * lower.second - upper.second * lower.first) % 1000003;
  return (left + 1000003) % 1000003;                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes nothing away',
      js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length;
  function waysTo(r0, c0, r1, c1) {
    const ways = new Array(cols).fill(0);
    ways[c0] = 1;
    for (let r = r0; r <= r1; r++) {
      for (let c = 0; c < cols; c++) ways[c] = garden[r][c] === '#' ? 0 : (ways[c] + (c > 0 ? ways[c - 1] : 0)) % 1000003;
    }
    return ways[c1];
  }
  return (waysTo(0, 1, rows - 2, cols - 1) * waysTo(1, 0, rows - 1, cols - 2)) % 1000003;
}
`,
    },
    {
      name: 'Any two different ways',
      js: `
function countPairs(garden) {
  const ways = new Array(garden[0].length).fill(0);
  ways[0] = 1;
  for (const row of garden) {
    for (let c = 0; c < row.length; c++) ways[c] = row[c] === '#' ? 0 : (ways[c] + (c > 0 ? ways[c - 1] : 0)) % 1000003;
  }
  const all = ways[ways.length - 1];
  return ((all * (all - 1)) / 2) % 1000003;
}
`,
    },
    {
      name: 'Counts each pair twice',
      js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length, M = 1000003;
  function waysFrom(r0, c0) {
    const ways = new Array(cols).fill(0);
    ways[c0] = 1;
    let above = 0;
    for (let r = r0; r < rows; r++) {
      for (let c = 0; c < cols; c++) ways[c] = garden[r][c] === '#' ? 0 : (ways[c] + (c > 0 ? ways[c - 1] : 0)) % M;
      if (r === rows - 2) above = ways[cols - 1];
    }
    return [above, ways[cols - 2]];
  }
  const a = waysFrom(0, 1), b = waysFrom(1, 0);
  const left = (a[0] * b[1] - a[1] * b[0]) % M;
  return (2 * (left + M)) % M;
}
`,
    },
    {
      name: 'Takes a pair away for each shared field',
      js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length, M = 1000003;
  function tableFrom(r0, c0, way) {
    const t = garden.map(() => new Array(cols).fill(0));
    for (let r = r0; r >= 0 && r < rows; r += way) {
      for (let c = way > 0 ? 0 : cols - 1; c >= 0 && c < cols; c += way) {
        if (garden[r][c] === '#') continue;
        if (r === r0 && c === c0) { t[r][c] = 1; continue; }
        const above = r - way >= 0 && r - way < rows ? t[r - way][c] : 0;
        const beside = c - way >= 0 && c - way < cols ? t[r][c - way] : 0;
        t[r][c] = (above + beside) % M;
      }
    }
    return t;
  }
  const a = tableFrom(0, 1, 1), b = tableFrom(1, 0, 1);
  const c = tableFrom(rows - 2, cols - 1, -1), d = tableFrom(rows - 1, cols - 2, -1);
  let left = (a[rows - 2][cols - 1] * b[rows - 1][cols - 2]) % M;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const upper = (a[r][k] * c[r][k]) % M, lower = (b[r][k] * d[r][k]) % M;
      left = (left - ((upper * lower) % M) + M) % M;
    }
  }
  return left;
}
`,
    },
    {
      name: 'Can go below 0',
      js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length, M = 1000003;
  function waysFrom(r0, c0) {
    const ways = new Array(cols).fill(0);
    ways[c0] = 1;
    let above = 0;
    for (let r = r0; r < rows; r++) {
      for (let c = 0; c < cols; c++) ways[c] = garden[r][c] === '#' ? 0 : (ways[c] + (c > 0 ? ways[c - 1] : 0)) % M;
      if (r === rows - 2) above = ways[cols - 1];
    }
    return [above, ways[cols - 2]];
  }
  const a = waysFrom(0, 1), b = waysFrom(1, 0);
  return ((a[0] * b[1]) % M) - ((a[1] * b[0]) % M);
}
`,
    },
    {
      name: 'Starts on a tree beside the tap',
      js: `
function countPairs(garden) {
  const rows = garden.length, cols = garden[0].length, M = 1000003;
  function waysFrom(r0, c0) {
    const ways = garden.map(() => new Array(cols).fill(0));
    for (let r = r0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === r0 && c === c0) ways[r][c] = 1;
        else if (garden[r][c] === '#') ways[r][c] = 0;
        else ways[r][c] = ((r > 0 ? ways[r - 1][c] : 0) + (c > 0 ? ways[r][c - 1] : 0)) % M;
      }
    }
    return [ways[rows - 2][cols - 1], ways[rows - 1][cols - 2]];
  }
  const a = waysFrom(0, 1), b = waysFrom(1, 0);
  return (((a[0] * b[1] - a[1] * b[0]) % M) + M) % M;
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying and stopping there', text: 'The product counts every upper pipe with every lower one, also pairs that cross or run together. Those have to be taken away, and their number is the product with the two ends exchanged.', wrong: 'Takes nothing away', shows: { garden: ['....', '....', '....'] } },
    { title: 'Taking away field by field', text: 'For each field one can count the pairs that meet there. But two pipes may meet in several fields, and then the same pair is taken away several times. Only the first common field belongs to exactly one pair.', wrong: 'Takes a pair away for each shared field', shows: { garden: ['...', '...', '...', '...'] } },
    { title: 'Choosing any two ways', text: 'With w ways in all there are w · (w − 1) / 2 pairs of different ones. But different is not enough: two ways that differ in a single corner share all other fields.', wrong: 'Any two different ways', shows: { garden: ['....', '.#..', '....'] } },
    { title: 'A negative remainder', text: 'The first product is never smaller than the second one, but its remainder can be. In JavaScript, Java and C++ the remainder of a negative number is negative. Add 1,000,003 once before you return it.' },
    { title: 'A tree on the first field', text: 'The count from the upper start begins with a 1. If a tree stands on this very field, the 1 has to go as well, otherwise the pipe grows out of the tree.', wrong: 'Starts on a tree beside the tap', shows: { garden: ['.#...', '.....', '.....'] } },
  ],
  questions: [
    { q: 'Why can the pipes not cross without sharing a field?', a: 'Both move only to the right and down. If one is above the other before a step and below it afterwards, there must have been a step after which both were at the same height on the same slanting line. That is one and the same field.' },
    { q: 'Why swap at the first common field and not at the last one?', a: 'Any fixed rule works, as long as the swap does not change which field the rule picks. The first common field stays the first one, because nothing before it is changed. The last one would do as well.' },
    { q: 'Does this work for more than two pipes?', a: 'Yes. With k starts and k ends write down the k by k table of all numbers of ways. Its determinant is the number of ways to lay k pipes that never touch. For two pipes the determinant is exactly the difference of the two products.' },
    { q: 'What changes if the pipes may touch but not cross?', a: 'Move the lower pipe one field down and one to the left. Pipes that only touched are apart then, and the same two products count them, with other starts and ends. But the trees no longer fit both pipes, so this works only in an empty garden.' },
    { q: 'Is there a formula for a garden without trees?', a: 'Yes. With n = r + c − 3 and k = r − 1 the number of pairs is (n over k) · (n over k − 1) / n. For 3 rows and 3 columns that is 3 · 3 / 3 = 3.' },
  ],
  related: ['ways-through-a-grid-with-closed-cells', 'always-ahead-while-counting-votes', 'two-walkers-collect-in-one-grid', 'ways-through-a-grid-that-read-the-same-both-ways'],
}

// The number for an empty garden, in whole numbers of any length
function narayana(rows, cols) {
  const over = (n, k) => { let out = 1n; for (let i = 1n; i <= BigInt(k); i++) out = (out * (BigInt(n) + 1n - i)) / i; return out }
  const n = rows + cols - 3, k = rows - 1
  return Number(((over(n, k) * over(n, k - 1)) / BigInt(n)) % BigInt(M))
}
