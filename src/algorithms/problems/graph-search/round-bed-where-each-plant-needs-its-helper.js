const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const plants = (k) => (k === 1 ? '1 plant' : `${k} plants`)
const FIRST = [4, 6, 8, 7, 0, 1, 5, 0, 2, 0]
// A pair with a row before it on top, another pair below, and a ring of three on the right
const spots = (helper) => (String(helper) === String(FIRST) ? { pos: [[2, 0], [4, 0], [0, 1.1], [0, 0], [3, 0], [4.5, 1.1], [5, 0], [1, 0], [1, 1.1], [2, 1.1]] } : {})
const field = (helper, tone = {}, paths = {}) => ({ nodes: range(0, helper.length), edges: helper.map((to, i) => [i, to]), ...spots(helper), tone, paths })
const arrows = (helper, from) => from.map((i) => [i, helper[i]])
// The same arrows under other names, for the large tests
const renamed = (r, helper) => { const name = r.shuffle(range(0, helper.length)), out = []; helper.forEach((to, i) => { out[name[i]] = name[to] }); return { helper: out } }
const inARow = (k) => range(0, k).map((i) => (i ? i - 1 : 1))
const ring = (k) => range(0, k).map((i) => (i + 1) % k)

// The way that cuts off the ends, with another sum at the end, for the wrong answers
const counted = (ends, take) => `
function mostPlants(helper) {
  const n = helper.length, needed = Array(n).fill(0), tail = Array(n).fill(1), group = Array(n).fill(1);
  for (const to of helper) needed[to]++;
  const free = [];
  for (let x = 0; x < n; x++) if (needed[x] === 0) free.push(x);
  for (const x of free) {
    const to = helper[x];
    tail[to] = Math.max(tail[to], tail[x] + 1);
    group[to] += group[x];
    if (--needed[to] === 0) free.push(to);
  }
  let ring = 0, pairs = 0;
  for (let x = 0; x < n; x++) {
    if (needed[x] === 0) continue;
    const loop = [];
    for (let y = x; needed[y] > 0; y = helper[y]) { needed[y] = 0; loop.push(y); }
    ${take}
  }
  return ${ends};
}
`

export default {
  rank: 15027,
  title: 'Round bed where each plant needs its helper',
  known: ['functional graph', 'topological order'],
  also: ['maximum employees to be invited to a meeting', 'seats around a round table', 'longest cycle or sum of pairs with chains'],
  level: 'very hard',
  sections: ['dp-advanced'],
  parts: { 'graph-search': 'cycles' },
  tags: ['cycle finding', 'topological order', 'graph', 'dynamic programming'],
  topics: ['graphs', 'topological-sort', 'graph-traversal'],
  about: 'Each plant grows only if its one helper stands right beside it in a round flower bed. How many plants can stand there at once?',

  task: [
    'A gardener has `n` plants, numbered from 0 to `n - 1`. Each of them has exactly one helper: plant `i` grows only if plant `helper[i]` stands directly beside it, on the left or on the right. The helper need not want the same the other way round. No plant is its own helper.',
    'The plants are to stand in a round bed, in one closed circle, so that the last one also stands beside the first one. The bed can be made as large as it has to be, and the gardener chooses which plants go in and in which order. A bed with two plants counts too: they stand beside each other.',
    'Every plant in the bed must have its helper beside it. Return the largest number of plants that can stand in the bed.',
  ],
  call: {
    name: 'mostPlants',
    takes: { helper: { type: 'int[]', label: 'The helper of each plant', min: 0, max: 99999, least: 2, upTo: 100000, most: 10 } },
    gives: 'int',
    valid({ helper }) {
      const n = helper.length, far = helper.findIndex((to) => to >= n), own = helper.findIndex((to, i) => to === i)
      if (far >= 0) return `With ${n} plants the last one is ${n - 1}, so plant ${far} cannot have ${helper[far]} as its helper.`
      if (own >= 0) return `Plant ${own} is its own helper. Every plant needs another one.`
    },
  },
  examples: [
    { in: { helper: FIRST }, out: 6, why: 'The round 3, 7, 0, 4, 2, 8 works. 4 has 0 on its left and 0 has 4 on its right, 2 and 8 have each other, 3 has 7 and 7 has 0. Plants 1, 5 and 6 could only stand in a bed of their own.' },
    { in: { helper: [3, 3, 1, 5, 6, 2, 4] }, out: 4, why: '1, 3, 5 and 2 need one another all the way round. 4 and 6 want each other as well, but nobody can stand between those four, so the round of four is the best.' },
    { in: { helper: [1, 0, 1] }, out: 3, why: 'In the round 0, 1, 2 everybody stands beside everybody, and 1 may help two plants at once.' },
  ],
  limits: [
    { is: '2 to 100,000 plants', so: 'Following the arrows anew from every plant can take 5 billion steps.' },
    { is: 'Each plant has one helper, but one plant may help many', so: 'So one arrow leaves each plant, and any number can arrive.' },
    { is: 'The bed may hold all plants', met: ({ helper }) => { let x = 0, k = 0; do { x = helper[x]; k++ } while (x && k < helper.length); return !x && k > 2 && k === helper.length } },
  ],
  hints: [
    'Draw an arrow from each plant to its helper and follow the arrows inside a finished bed. Each one goes to the left or to the right neighbour. What can happen when you follow them?',
    'If the arrows never turn round, they lead once round the whole bed. Can another plant be pushed in between? If they do turn round somewhere, two neighbours need each other. What can stand on the far sides of these two?',
    'So there are two kinds of beds. For the second kind you need, for each plant of a pair, the longest row of plants that ends there. Plants that nobody needs are where such rows begin. What is left when you cut them off again and again?',
  ],
  asks: {
    views: { field: { type: 'graph', directed: true, label: 'an arrow leads to the helper' }, bed: { type: 'row', label: 'round bed: the last stands beside the first' } },
    *steps({ helper }) {
      const draw = (say, bed, tone = {}, all = {}, lit = {}) => ({ say, field: field(helper, all, lit), bed: { cells: bed, tone } })
      yield draw('Ten plants, and an arrow from each one to its helper. Plant 3 grows only beside 7, and 7 only beside 0.', [], {}, { now: [3, 7], pair: [0] }, { now: arrows(helper, [3, 7]) })
      yield draw('A bed with 9, 0 and 4. 9 has 0 beside it, and 0 and 4 have each other. All three grow.', [9, 0, 4], { pair: [0, 1, 2] }, { pair: [9, 0, 4] }, { pair: arrows(helper, [9, 0, 4]) })
      yield draw('Now with 3 and 7 on the left. That does not work for 7: beside it stand 3 and 9, but it needs 0.', [3, 7, 9, 0, 4], { bad: [1] }, { bad: [7] }, { bad: arrows(helper, [7]) })
      yield draw('With 1, 6 and 5 the circle closes. 5 stands at the end, and its helper 1 at the beginning, right beside it.', [1, 6, 5], { pair: [0, 1, 2] }, { pair: [1, 6, 5] }, { pair: arrows(helper, [1, 6, 5]) })
      yield draw('In this bed all six plants have their helper beside them. No bed holds more, so the answer is 6.', [3, 7, 0, 4, 2, 8], { good: range(0, 6) }, { good: [3, 7, 0, 4, 2, 8] }, { good: arrows(helper, [3, 7, 0, 4, 2, 8]) })
    },
  },
  hidden: [
    { name: 'Two plants', in: { helper: [1, 0] }, breaks: 'Counting only rounds of three or more. Two plants stand beside each other, and that is a whole bed.' },
    { name: 'Two pairs', in: { helper: [3, 2, 1, 0] }, breaks: 'Choosing the best pair. A pair does not mind who stands on its far sides, so both fit into one bed.', catches: ['Takes only the best pair', 'Looks only for the longest ring'] },
    { name: 'A row on both sides', in: { helper: [1, 0, 0, 1, 2] }, breaks: 'Counting a pair as two plants. Here 4, 2, 0, 1, 3 stand in one row, each with its helper beside it.', catches: ['Counts a pair as two', 'Looks only for the longest ring'] },
    { name: 'A fork in the row', in: { helper: [1, 0, 1, 2, 2, 4] }, breaks: 'Adding up all plants behind 1. At 2 the row forks, 3 on one side, 4 and 5 on the other, and just one branch can go on.', catches: ['Seats the whole group of a pair'] },
    { name: 'Ring with a tail', in: { helper: [1, 3, 1, 4, 0, 2] }, breaks: 'Hanging plants onto a ring of four. 2 would have to stand beside 1, but 0 and 3 stand there, and both places are needed.', catches: ['Adds a tail to the ring'] },
    { name: 'A ring and a pair', in: { helper: [4, 3, 0, 1, 2] }, breaks: 'Putting a pair into the same bed as a ring. Wherever it goes, it stands between two plants that need each other.', catches: ['Puts the ring beside the pairs'] },
    { name: 'Two rings', in: { helper: [1, 2, 3, 0, 5, 6, 4] }, breaks: 'Adding up rings. Each of the two fills a bed of its own, so the larger one is the answer.', catches: ['Adds up all rings'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Trying all rows. Behind every pair any other plant may follow, and there are more than 12,000 pairs here.', catches: ['plant-and-try', 'Takes only the best pair', 'Counts a pair as two', 'Seats the whole group of a pair'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => renamed(r, inARow(n)), want: ({ helper }) => helper.length, breaks: 'Following the arrows from every plant: 5 billion steps, because all of them run down the same long row to its end.', catches: ['plant-and-try', 'follow-from-each', 'Looks only for the longest ring'] },
    { name: 'Largest size, one ring', size: 100000, make: (r, n) => renamed(r, ring(n)), want: ({ helper }) => helper.length, breaks: 'Going round the whole ring once for each of its plants. That is 10 billion steps for a single ring.', catches: ['plant-and-try', 'follow-from-each'] },
    { name: 'Largest size, pairs only', size: 100000, make: (r, n) => renamed(r, range(0, n).map((i) => (i === n - 1 && n % 2 ? 0 : i ^ 1))), want: ({ helper }) => helper.length, breaks: 'Looking for one best group. All 50,000 pairs go into the same bed, in any order.', catches: ['plant-and-try', 'Takes only the best pair', 'Looks only for the longest ring'] },
    { name: 'Largest size, one helps nearly all', size: 100000, make: (r, n) => renamed(r, range(0, n).map((i) => (i ? 0 : 1))), want: () => 3, breaks: 'Counting everybody who needs the same plant. It has two places beside it, and one of them goes to its own helper.', catches: ['plant-and-try', 'Seats the whole group of a pair'] },
    { name: 'Largest size, rings of three', size: 100000, make: (r, n) => renamed(r, range(0, n).map((i) => (i >= n - (n % 3) ? (n % 3 === 2 ? (i === n - 1 ? i - 1 : i + 1) : 0) : i % 3 === 2 ? i - 2 : i + 1))), want: () => 3, breaks: 'Adding up rings. There are 33,333 of them, and each one makes a bed of its own with three plants.', catches: ['plant-and-try', 'Adds up all rings'] },
    { name: 'Largest size, half ring, half tail', size: 100000, make: (r, n, k = Math.max(3, n >> 1)) => renamed(r, range(0, n).map((i) => (i < k ? (i + 1) % k : i === k ? 0 : i - 1))), want: ({ helper }) => helper.length >> 1, breaks: 'Adding the tail to the ring. It is as long as the ring, but both places beside each plant of a ring are taken.', catches: ['plant-and-try', 'follow-from-each', 'Adds a tail to the ring'] },
    { name: 'Largest size, a ring or the pairs', size: 100000, make: (r, n, k = (n >> 1) + 1) => renamed(r, range(0, n).map((i) => (i < k ? (i + 1) % k : i === n - 1 && (n - k) % 2 ? k : k + ((i - k) ^ 1)))), want: ({ helper }) => (helper.length >> 1) + 1, breaks: 'Adding both kinds of beds. The ring has 50,001 plants and the pairs 49,999, and only one of the two can be had.', catches: ['plant-and-try', 'follow-from-each', 'Puts the ring beside the pairs'] },
  ],
  random(r, n = r.int(2, 8)) {
    const helper = range(0, n).map((i) => { const to = r.int(0, n - 2); return to < i ? to : to + 1 }), name = r.shuffle(range(0, n))
    if (n > 5 && n < 9 && r.chance(0.4)) return renamed(r, range(0, n).map((i) => (i === 2 ? 0 : i === n - 1 ? 3 : i + 1)))
    for (let k = n > 8 ? n >> 3 : r.int(0, n >> 1); k > 0; k--) { helper[name[2 * k - 1]] = name[2 * k - 2]; helper[name[2 * k - 2]] = name[2 * k - 1] }
    return { helper }
  },
  worst: (n) => ({ helper: inARow(n) }),

  approaches: [
    {
      id: 'plant-and-try',
      name: 'Plant one after the other and try everything',
      time: 'O(n!)', space: 'O(n)',
      cost: 'Behind each pair any plant that is left may follow. With 10 plants that is soon done, with 20 in ten pairs there are already billions of orders.',
      idea: [
        'Choose a first plant, put another one to its right, and go on like this. As soon as a plant has two neighbours, one of them has to be its helper.',
        'So look at the last plant of the row. If its helper stands on its left, anyone may follow. If not, the next one **must** be the helper, or the row cannot go on.',
        'After each new plant see whether the row can be closed to a circle, and remember the longest one. Then take the last plant out again and try another.',
      ],
      right: 'Every bed can be read from some plant on, to the right. This row comes up in the search, because a plant is refused only if the one before it would be left without its helper on both sides. At the closing the first and the last plant are checked too, the only ones that were still open.',
      use: 'For a handful of plants, and to check a quicker way.',
      views: { field: { type: 'graph', directed: true, label: 'an arrow leads to the helper' }, bed: { type: 'row', label: 'longest bed from this plant on' } },
      *steps({ helper }) {
        const n = helper.length, used = Array(n).fill(false), row = []
        let best = 0, found = [], top = [], tried = 0
        const grow = (plant) => {
          used[plant] = true
          row.push(plant)
          tried++
          const k = row.length, left = k > 1 ? row[k - 2] : -1, need = helper[plant], first = row[0]
          if ((need === first || need === left) && (helper[first] === row[1] || helper[first] === plant) && k > found.length) found = [...row]
          for (let next = 0; next < n; next++) if (!used[next] && (k === 1 || need === left || need === next)) grow(next)
          row.pop()
          used[plant] = false
        }
        for (let first = 0; first < n; first++) {
          found = []
          tried = 0
          grow(first)
          const k = found.length, better = k > best, same = k === best
          best = Math.max(best, k)
          if (better) top = found
          const say = !k ? `Begin with ${first}: none of ${tried} rows can be closed.` : better ? `Begin with ${first} and try ${tried} rows. The longest that closes is ${found.join(', ')}: ${plants(k)}.` : same ? `From ${first} on it gets to ${plants(k)} again, with ${tried} rows.` : `From ${first} on the longest is ${found.join(', ')}, only ${plants(k)}.`
          yield { at: ['first', 'put', ...(k ? ['close'] : [])], say, vars: { best }, field: field(helper, { now: [first], [better || same ? 'good' : 'kept']: found.filter((x) => x !== first) }, { [better || same ? 'good' : 'kept']: arrows(helper, found) }), bed: { cells: found, tone: better || same ? { good: range(0, k) } : { kept: range(0, k) } } }
        }
        yield { at: 'end', say: `Every plant was the first one once. No bed holds more than ${best}.`, vars: { best }, field: field(helper, { good: top }, { good: arrows(helper, top) }), bed: { cells: top, tone: { good: range(0, top.length) } } }
        return best
      },
      code: {
        python: `
def most_plants(helper):
    n = len(helper)
    used, row, best = [False] * n, [], 0

    def grow(plant):
        nonlocal best
        used[plant] = True
        row.append(plant)                              #@ put
        need, left = helper[plant], row[-2] if len(row) > 1 else -1
        if need in (row[0], left) and helper[row[0]] in (row[1], plant):
            best = max(best, len(row))                 #@ close
        for after in range(n):
            if not used[after] and (len(row) == 1 or need in (left, after)):
                grow(after)
        row.pop()
        used[plant] = False

    for first in range(n):
        grow(first)                                    #@ first
    return best                                        #@ end
`,
        js: `
function mostPlants(helper) {
  const n = helper.length, used = Array(n).fill(false), row = [];
  let best = 0;
  const grow = (plant) => {
    used[plant] = true;
    row.push(plant);                                   //@ put
    const k = row.length, first = row[0], left = k > 1 ? row[k - 2] : -1;
    const need = helper[plant];
    if ((need === first || need === left) && [row[1], plant].includes(helper[first])) {
      best = Math.max(best, k);                        //@ close
    }
    for (let after = 0; after < n; after++) {
      if (used[after]) continue;
      if (k === 1 || need === left || need === after) grow(after);
    }
    row.pop();
    used[plant] = false;
  };
  for (let first = 0; first < n; first++) grow(first); //@ first
  return best;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] helper, row;
  static boolean[] used;
  static int best;

  static void grow(int plant, int k) {
    used[plant] = true;
    row[k - 1] = plant;                                //@ put
    int need = helper[plant], first = row[0], left = k > 1 ? row[k - 2] : -1;
    if (k > 1 && (need == first || need == left)
        && (helper[first] == row[1] || helper[first] == plant)) {
      best = Math.max(best, k);                        //@ close
    }
    for (int after = 0; after < helper.length; after++) {
      if (used[after]) continue;
      if (k == 1 || need == left || need == after) grow(after, k + 1);
    }
    used[plant] = false;
  }

  static int mostPlants(int[] helpers) {
    helper = helpers;
    row = new int[helper.length];
    used = new boolean[helper.length];
    best = 0;
    for (int first = 0; first < helper.length; first++) {
      grow(first, 1);                                  //@ first
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Bed {
  const vector<int>& helper;
  vector<bool> used;
  vector<int> row;
  int best = 0;

  void grow(int plant) {
    used[plant] = true;
    row.push_back(plant);                              //@ put
    const int k = row.size(), first = row[0], left = k > 1 ? row[k - 2] : -1;
    const int need = helper[plant];
    if (k > 1 && (need == first || need == left)
        && (helper[first] == row[1] || helper[first] == plant)) {
      best = max(best, k);                             //@ close
    }
    for (int after = 0; after < (int)helper.size(); after++) {
      if (used[after]) continue;
      if (k == 1 || need == left || need == after) grow(after);
    }
    row.pop_back();
    used[plant] = false;
  }
};

int mostPlants(const vector<int>& helper) {
  Bed bed{helper, vector<bool>(helper.size(), false), {}};
  for (int first = 0; first < (int)helper.size(); first++) {
    bed.grow(first);                                   //@ first
  }
  return bed.best;                                     //@ end
}
`,
      },
    },
    {
      id: 'follow-from-each',
      name: 'Follow the arrows from each plant',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n walks may go through all plants. In one long row of 100,000 that is 5 billion steps.',
      idea: [
        'A finished bed is of one of two kinds. Either the arrows lead once round the whole circle, and then the bed is exactly **one ring** of arrows. Or somewhere two neighbours need each other, a **pair**.',
        'On each side of a pair a row can grow: first a plant that needs the one of the pair, then a plant that needs this one, and so on. The far end of such a row does not mind who comes next, so all pairs with their rows fit into one bed.',
        'To measure both, start at every plant and follow the arrows. If the walk gets to a plant of a pair, it is a row that ends there, and the longest one counts. If it comes back to where it began, it is a ring.',
      ],
      right: 'In a bed every arrow leads to a direct neighbour. If no two arrows point at each other, an arrow to the right is always followed by another one to the right. Then they go once round the circle, and the bed is one ring without room for more. Otherwise every walk ends at a pair, and each plant belongs to the row on one side of one pair. Different sides never share a plant, as following the arrows leads each plant to one place only. So the longest row on both sides of every pair can be had at once, and no bed of this kind has more.',
      use: 'For a few thousand plants, as it needs no order and no counting beforehand.',
      views: { field: { type: 'graph', directed: true, label: 'the walk from this plant' }, rows: { type: 'row', label: 'longest row at a plant of a pair' } },
      *steps({ helper }) {
        const n = helper.length, rows = Array(n).fill(0), known = new Set()
        let most = 0
        for (let start = 0; start < n; start++) {
          const walk = [start], seen = new Set(walk)
          let x = start
          while (helper[helper[x]] !== x && !seen.has(helper[x])) { x = helper[x]; seen.add(x); walk.push(x) }
          const k = walk.length, pair = helper[helper[x]] === x, round = !pair && helper[x] === start, old = rows[x]
          if (pair) rows[x] = Math.max(rows[x], k)
          if (round) most = Math.max(most, k)
          const say = pair
            ? k === 1 ? `${x} and ${helper[x]} need each other. ${old ? `The row at ${x} stays at ${old}.` : `So ${x} alone is already a row of 1.`}` : `From ${start}: ${walk.join(', ')}. There it meets the pair ${x} and ${helper[x]}, a row of ${k}${k > old ? '' : `, not longer than ${old}`}.`
            : round ? (known.has(start) ? `From ${start} it is the same ring again, ${plants(k)}.` : `From ${start}: ${walk.join(', ')} and back to ${start}. A ring of ${k}.`) : `From ${start} the walk runs into a ring at ${helper[x]} and never comes back to ${start}. That counts for nothing.`
          if (round) walk.forEach((y) => known.add(y))
          yield { at: ['start', ...(k > 1 ? ['walk'] : []), ...(pair ? ['pair'] : round ? ['ring'] : [])], say, vars: { ring: most }, field: field(helper, { now: [start], kept: walk.slice(1), ...(pair ? { pair: [x, helper[x]].filter((y) => y !== start) } : {}) }, { now: arrows(helper, round ? walk : walk.slice(0, -1)), ...(pair ? { pair: [[x, helper[x]], [helper[x], x]] } : {}) }), rows: { cells: [...rows], tone: pair ? { now: [x] } : {} } }
        }
        const sum = rows.reduce((a, b) => a + b, 0), answer = Math.max(most, sum), ends = range(0, n).filter((x) => rows[x])
        yield { at: 'end', say: `All rows at pairs together: ${ends.length ? `${ends.map((x) => rows[x]).join(' + ')} = ` : ''}${sum}. The longest ring has ${most}. The larger one is ${answer}.`, vars: { ring: most, rows: sum }, field: field(helper, { pair: ends }, { pair: arrows(helper, ends) }), rows: { cells: [...rows], tone: { good: ends } } }
        return answer
      },
      code: {
        python: `
def most_plants(helper):
    n = len(helper)
    seen, rows, ring = [-1] * n, [0] * n, 0
    for start in range(n):
        plant, length = start, 1                       #@ start
        seen[start] = start
        while helper[helper[plant]] != plant and seen[helper[plant]] != start:
            plant = helper[plant]                      #@ walk
            seen[plant] = start                        #@ walk
            length += 1                                #@ walk
        if helper[helper[plant]] == plant:
            rows[plant] = max(rows[plant], length)     #@ pair
        elif helper[plant] == start:
            ring = max(ring, length)                   #@ ring
    return max(ring, sum(rows))                        #@ end
`,
        js: `
function mostPlants(helper) {
  const n = helper.length, seen = Array(n).fill(-1), rows = Array(n).fill(0);
  let ring = 0;
  for (let start = 0; start < n; start++) {
    let plant = start, length = 1;                     //@ start
    seen[start] = start;
    while (helper[helper[plant]] !== plant && seen[helper[plant]] !== start) {
      plant = helper[plant];                           //@ walk
      seen[plant] = start;                             //@ walk
      length++;                                        //@ walk
    }
    if (helper[helper[plant]] === plant) {
      rows[plant] = Math.max(rows[plant], length);     //@ pair
    } else if (helper[plant] === start) {
      ring = Math.max(ring, length);                   //@ ring
    }
  }
  const sum = rows.reduce((a, b) => a + b, 0);         //@ end
  return Math.max(ring, sum);                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostPlants(int[] helper) {
    int n = helper.length, ring = 0;
    int[] seen = new int[n], rows = new int[n];
    Arrays.fill(seen, -1);
    for (int start = 0; start < n; start++) {
      int plant = start, length = 1;                   //@ start
      seen[start] = start;
      while (helper[helper[plant]] != plant && seen[helper[plant]] != start) {
        plant = helper[plant];                         //@ walk
        seen[plant] = start;                           //@ walk
        length++;                                      //@ walk
      }
      if (helper[helper[plant]] == plant) {
        rows[plant] = Math.max(rows[plant], length);   //@ pair
      } else if (helper[plant] == start) {
        ring = Math.max(ring, length);                 //@ ring
      }
    }
    int sum = 0;
    for (int row : rows) sum += row;                   //@ end
    return Math.max(ring, sum);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPlants(const vector<int>& helper) {
  const int n = helper.size();
  vector<int> seen(n, -1), rows(n, 0);
  int ring = 0;
  for (int start = 0; start < n; start++) {
    int plant = start, length = 1;                     //@ start
    seen[start] = start;
    while (helper[helper[plant]] != plant && seen[helper[plant]] != start) {
      plant = helper[plant];                           //@ walk
      seen[plant] = start;                             //@ walk
      length++;                                        //@ walk
    }
    if (helper[helper[plant]] == plant) {
      rows[plant] = max(rows[plant], length);          //@ pair
    } else if (helper[plant] == start) {
      ring = max(ring, length);                        //@ ring
    }
  }
  int sum = 0;
  for (int row : rows) sum += row;                     //@ end
  return max(ring, sum);                               //@ end
}
`,
      },
    },
    {
      id: 'cut-off-the-ends',
      name: 'Cut off the plants that nobody needs',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each plant is cut off once or belongs to one ring, and both cost one step. So 100,000 plants take a few hundred thousand steps, whatever the arrows look like.',
      idea: [
        'The long walks go over the same arrows again and again. Going the other way round saves that: begin at the ends of the rows. An end is a plant that **nobody needs**.',
        'Cut it off and tell its helper how long the row is that arrives there. The helper keeps the longest one. If nobody else needs the helper now, it has become an end itself and is the next to be cut off.',
        'What is left cannot be cut: these are the rings. A ring of two is a pair, and its bed part is the row at one plant plus the row at the other. Add these up for all pairs, and compare the sum with the longest ring of three or more.',
      ],
      right: 'A plant is cut off only after all that need it. So the longest row that ends there is known by then, and it is passed on once and for good. In a ring everybody is needed by the one before, so a ring is never cut. Every other plant goes sooner or later, because all rows that lead to it begin somewhere. So exactly the rings are left, with the finished row lengths at their plants.',
      use: 'Whenever one arrow leaves each point and something has to be collected on the way to the rings.',
      views: { field: { type: 'graph', directed: true, label: 'pale: cut off already' }, tail: { type: 'row', label: 'longest row that ends at this plant' }, bed: { type: 'row', label: 'round bed: the last stands beside the first' } },
      *steps({ helper }) {
        const n = helper.length, needed = Array(n).fill(0), tail = Array(n).fill(1), before = Array(n).fill(-1), gone = []
        for (const to of helper) needed[to]++
        const free = range(0, n).filter((x) => !needed[x])
        const draw = (at, say, vars, tone, lit, marked, bed = [], colour = 'kept') => ({ at, say, vars, field: field(helper, { gone: gone.filter((x) => !Object.values(tone).flat().includes(x)), ...tone }, { gone: arrows(helper, gone), ...lit }), tail: { cells: [...tail], tone: marked }, bed: { cells: bed, tone: { [colour]: range(0, bed.length) } } })
        yield draw('begin', free.length ? `Nobody needs ${list(free)}. ${free.length > 1 ? 'These are the ends' : 'This is the end'} of the rows. Every plant alone is a row of 1.` : 'Every plant is needed by somebody, so there is no end to cut off.', {}, { now: free }, {}, {})
        for (const x of free) {
          const to = helper[x], longer = tail[x] + 1 > tail[to], old = tail[to]
          if (longer) { tail[to] = tail[x] + 1; before[to] = x }
          needed[to]--
          const open = needed[to] === 0
          if (open) free.push(to)
          yield draw(['cut', ...(open ? ['next'] : [])], `Cut off ${x}: ${longer ? `a row of ${tail[to]} ends at ${to} now.` : `its row makes ${tail[x] + 1} at ${to}, and there is one of ${old} already.`}${open ? ` Nobody else needs ${to}, so it is an end too.` : ''}`, {}, { now: [x], pair: [to] }, { now: [[x, to]] }, { now: [to], pair: [x] })
          gone.push(x)
        }
        let most = 0, pairs = 0, circle = [], bed = []
        const rowOf = (x) => { const out = []; for (let y = x; y >= 0; y = before[y]) out.push(y); return out }
        for (let x = 0; x < n; x++) {
          if (!needed[x]) continue
          const loop = []
          for (let y = x; needed[y]; y = helper[y]) { needed[y] = 0; loop.push(y) }
          if (loop.length === 2) {
            const [a, b] = loop
            pairs += tail[a] + tail[b]
            bed = [...bed, ...rowOf(a).reverse(), ...rowOf(b)]
            yield draw(['round', 'pair'], `${a} and ${b} need each other. With the rows that end there these are ${tail[a]} + ${tail[b]} plants. The bed stays open for more.`, { ring: most, pairs }, { kept: loop }, { kept: arrows(helper, loop) }, { kept: loop }, [...bed])
          } else {
            if (loop.length > most) { most = loop.length; circle = loop }
            yield draw(['round', 'ring'], `${loop.join(', ')} and back to ${x}: a ring of ${loop.length}. It closes by itself, and nobody fits in between.`, { ring: most, pairs }, { kept: loop }, { kept: arrows(helper, loop) }, { kept: loop }, [...bed])
          }
        }
        const answer = Math.max(most, pairs), rest = most > pairs ? circle : bed
        yield draw('end', `${pairs} plants with the pairs, ${most} with the longest ring. The larger number is ${answer}.`, { ring: most, pairs }, { good: rest }, { good: arrows(helper, rest) }, {}, rest, 'good')
        return answer
      },
      code: {
        python: `
def most_plants(helper):
    n = len(helper)
    needed, tail = [0] * n, [1] * n
    for to in helper:
        needed[to] += 1
    free = [x for x in range(n) if needed[x] == 0]     #@ begin
    for x in free:
        to = helper[x]                                 #@ cut
        tail[to] = max(tail[to], tail[x] + 1)          #@ cut
        needed[to] -= 1                                #@ cut
        if needed[to] == 0:
            free.append(to)                            #@ next
    ring = pairs = 0
    for x in range(n):
        size, y = 0, x
        while needed[y] > 0:
            needed[y] = 0                              #@ round
            size += 1                                  #@ round
            y = helper[y]                              #@ round
        if size == 2:
            pairs += tail[x] + tail[helper[x]]         #@ pair
        elif size > 2:
            ring = max(ring, size)                     #@ ring
    return max(ring, pairs)                            #@ end
`,
        js: `
function mostPlants(helper) {
  const n = helper.length, needed = Array(n).fill(0), tail = Array(n).fill(1);
  for (const to of helper) needed[to]++;
  const free = [];
  for (let x = 0; x < n; x++) if (needed[x] === 0) free.push(x);    //@ begin
  for (const x of free) {
    const to = helper[x];                              //@ cut
    tail[to] = Math.max(tail[to], tail[x] + 1);        //@ cut
    needed[to]--;                                      //@ cut
    if (needed[to] === 0) free.push(to);               //@ next
  }
  let ring = 0, pairs = 0;
  for (let x = 0; x < n; x++) {
    let size = 0;
    for (let y = x; needed[y] > 0; y = helper[y]) {
      needed[y] = 0;                                   //@ round
      size++;                                          //@ round
    }
    if (size === 2) pairs += tail[x] + tail[helper[x]];    //@ pair
    else if (size > 2) ring = Math.max(ring, size);    //@ ring
  }
  return Math.max(ring, pairs);                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostPlants(int[] helper) {
    int n = helper.length, ring = 0, pairs = 0;
    int[] needed = new int[n], tail = new int[n];
    Arrays.fill(tail, 1);
    for (int to : helper) needed[to]++;
    Deque<Integer> free = new ArrayDeque<>();
    for (int x = 0; x < n; x++) if (needed[x] == 0) free.add(x);    //@ begin
    while (!free.isEmpty()) {
      int x = free.poll(), to = helper[x];             //@ cut
      tail[to] = Math.max(tail[to], tail[x] + 1);      //@ cut
      needed[to]--;                                    //@ cut
      if (needed[to] == 0) free.add(to);               //@ next
    }
    for (int x = 0; x < n; x++) {
      int size = 0;
      for (int y = x; needed[y] > 0; y = helper[y]) {
        needed[y] = 0;                                 //@ round
        size++;                                        //@ round
      }
      if (size == 2) pairs += tail[x] + tail[helper[x]];    //@ pair
      else if (size > 2) ring = Math.max(ring, size);  //@ ring
    }
    return Math.max(ring, pairs);                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPlants(const vector<int>& helper) {
  const int n = helper.size();
  vector<int> needed(n, 0), tail(n, 1), free;
  for (int to : helper) needed[to]++;
  for (int x = 0; x < n; x++) if (needed[x] == 0) free.push_back(x);    //@ begin
  for (size_t i = 0; i < free.size(); i++) {
    const int x = free[i], to = helper[x];             //@ cut
    tail[to] = max(tail[to], tail[x] + 1);             //@ cut
    needed[to]--;                                      //@ cut
    if (needed[to] == 0) free.push_back(to);           //@ next
  }
  int ring = 0, pairs = 0;
  for (int x = 0; x < n; x++) {
    int size = 0;
    for (int y = x; needed[y] > 0; y = helper[y]) {
      needed[y] = 0;                                   //@ round
      size++;                                          //@ round
    }
    if (size == 2) pairs += tail[x] + tail[helper[x]]; //@ pair
    else if (size > 2) ring = max(ring, size);         //@ ring
  }
  return max(ring, pairs);                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks only for the longest ring', js: counted('ring', 'ring = Math.max(ring, loop.length);') },
    { name: 'Takes only the best pair', js: counted('Math.max(ring, pairs)', 'if (loop.length === 2) pairs = Math.max(pairs, tail[x] + tail[helper[x]]); else ring = Math.max(ring, loop.length);') },
    { name: 'Counts a pair as two', js: counted('Math.max(ring, pairs)', 'if (loop.length === 2) pairs += 2; else ring = Math.max(ring, loop.length);') },
    { name: 'Seats the whole group of a pair', js: counted('Math.max(ring, pairs)', 'if (loop.length === 2) pairs += group[x] + group[helper[x]]; else ring = Math.max(ring, loop.length);') },
    { name: 'Puts the ring beside the pairs', js: counted('ring + pairs', 'if (loop.length === 2) pairs += tail[x] + tail[helper[x]]; else ring = Math.max(ring, loop.length);') },
    { name: 'Adds a tail to the ring', js: counted('Math.max(ring, pairs)', 'if (loop.length === 2) pairs += tail[x] + tail[helper[x]]; else { let more = 0; for (const y of loop) more = Math.max(more, tail[y] - 1); ring = Math.max(ring, loop.length + more); }') },
    { name: 'Adds up all rings', js: counted('Math.max(ring, pairs)', 'if (loop.length === 2) pairs += tail[x] + tail[helper[x]]; else ring += loop.length;') },
  ],
  mistakes: [
    { title: 'Looking for the longest ring only', text: 'A ring of arrows fills a bed, that is true. But a pair with the plants that lean on it makes a bed as well, and it can be larger than any ring.', wrong: 'Looks only for the longest ring', shows: { helper: [1, 0, 1, 2] } },
    { title: 'Choosing one pair', text: 'At both ends of a pair with its rows stands a plant that has its helper on the inner side. It does not care about the other side, so the next pair can begin right there.', wrong: 'Takes only the best pair', shows: { helper: [2, 3, 0, 1] } },
    { title: 'Taking all plants that hang on a pair', text: 'Beside each plant of a pair only one more place is free, and the same is true all along the row. Where several arrows meet, just the longest row goes in.', wrong: 'Seats the whole group of a pair', shows: { helper: [3, 3, 3, 0] } },
    { title: 'A ring and pairs in one bed', text: 'In a ring of three or more every plant has its helper on one side and is the helper of the one on the other side. A stranger in between would part two of them.', wrong: 'Puts the ring beside the pairs', shows: { helper: [3, 2, 1, 4, 0] } },
    { title: 'Tails at a ring', text: 'A plant that needs somebody in a ring finds both places beside it taken. So for rings the rows that arrive there do not count, only for pairs they do.', wrong: 'Adds a tail to the ring', shows: { helper: [2, 0, 1, 2] } },
  ],
  questions: [
    { q: 'Why can a bed never mix a ring with something else?', a: 'In a ring of three or more, each plant needs the next one, all the way round. Every two neighbours are joined by an arrow. Wherever you push a plant in, you separate one of them from its helper.' },
    { q: 'Why may all pairs stand in the same bed?', a: 'Take a pair with its two rows. The plant at each far end needs the one on its inner side, so its outer side is free for anybody. That is why such pieces can be laid one behind the other until the circle is closed.' },
    { q: 'What is a functional graph?', a: 'A network in which exactly one arrow leaves every point. It always falls into pieces of the same shape: one ring, and trees whose arrows lead into it. That makes it possible to cut off the trees from their leaves and have the rings left.' },
    { q: 'How do I get the plants themselves and not only their number?', a: 'Remember for each plant which one brought it the longest row. For a pair, go back along these notes on one side, turn that row round, and put the row of the other side behind it. The steps above build the bed in this way.' },
    { q: 'Is there always a bed with at least two plants?', a: 'Yes. Following the arrows always ends in a ring, because there are only n plants. The shortest possible ring has two plants, and they make a bed.' },
  ],
  related: ['longest-loop-of-single-arrows', 'points-that-never-run-in-a-circle', 'clicks-between-two-pages-with-one-link-each', 'roots-for-the-lowest-tree', 'longest-way-through-arrows'],
}
