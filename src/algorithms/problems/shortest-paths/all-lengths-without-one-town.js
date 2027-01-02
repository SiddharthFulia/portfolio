const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[0, 1, 4], [1, 2, 3], [3, 2, 2], [0, 3, 8], [1, 4, 6], [4, 2, 1]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 1], [1, 0], [2, 1], [1, 2], [3, 0]] } : {})
const picture = (n, roads, more = {}) => ({ nodes: range(0, n), edges: roads, ...spots(roads), ...more })
const some = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The table with the direct roads, and the table after some towns were opened
function direct(n, roads) {
  const table = range(0, n).map((a) => range(0, n).map((b) => (a === b ? 0 : Infinity)))
  for (const [a, b, length] of roads) table[a][b] = table[b][a] = Math.min(table[a][b], length)
  return table
}
function opened(old, towns) {
  const table = old.map((row) => [...row])
  for (const k of towns) for (const row of table) { const x = row[k]; table[k].forEach((y, j) => { if (x + y < row[j]) row[j] = x + y }) }
  return table
}
const pairsOf = (table, shut) => table.flatMap((row, a) => row.slice(0, a).map((x, b) => [a, b, x])).filter(([a, b]) => a !== shut && b !== shut)
const sumOf = (table, shut) => pairsOf(table, shut).reduce((sum, x) => sum + (x[2] < Infinity ? x[2] : -1), 0)
const shown = (table, shut = -1, marks = {}) => ({ rows: table.map((row, a) => row.map((x, b) => (a === shut || b === shut ? '' : x < Infinity ? x : '-'))), top: range(0, table.length), left: range(0, table.length), tone: marks })
// The best solution with some lines changed, for the wrong answers
const changed = ({ copy = 'old.map((row) => row.slice())', none = '-1', skip = 'a !== lo && b !== lo', add = 'sum + (x < FAR ? x : NONE)', road = 'Math.min(table[high][low], length)', last = 'hi' }) => `
function sumsWithoutOneTown(n, roads) {
  const FAR = 1e9, answer = Array(n).fill(0), table = Array.from({ length: n }, (_, a) => Array(a).fill(FAR));
  for (const [a, b, length] of roads) { const low = Math.min(a, b), high = Math.max(a, b); table[high][low] = ${road}; }
  const open = (old, first, last) => {
    const table = ${copy};
    for (let k = first; k < last; k++) {
      const way = Int32Array.from({ length: n }, (_, b) => (b < k ? table[k][b] : b > k ? table[b][k] : 0));
      for (let a = 0; a < n; a++) {
        const row = table[a], x = way[a];
        if (x < FAR) for (let b = 0; b < a; b++) if (x + way[b] < row[b]) row[b] = x + way[b];
      }
    }
    return table;
  };
  const halve = (table, lo, hi) => {
    if (hi - lo === 1) {
      let sum = 0;
      table.forEach((row, a) => row.forEach((x, b) => { if (${skip}) sum = ${add.replace('NONE', none)}; }));
      answer[lo] = sum;
      return;
    }
    const mid = (lo + hi) >> 1;
    halve(open(table, mid, ${last}), lo, mid);
    halve(open(table, lo, mid), mid, hi);
  };
  halve(table, 0, n);
  return answer;
}
`

export default {
  rank: 16024,
  title: 'All lengths without one town',
  known: ['Floyd-Warshall algorithm', 'offline deletion by divide and conquer'],
  also: ['all pairs shortest paths with one vertex removed', 'Floyd-Warshall with a deleted vertex', 'all-but-one divide and conquer'],
  level: 'very hard',
  time: 1500,
  sections: ['offline-methods', 'dp-advanced'],
  parts: { 'shortest-paths': 'all-pairs' },
  tags: ['shortest path', 'divide and conquer', 'dynamic programming'],
  topics: ['floyd-warshall', 'divide-conquer', 'graphs'],
  about: 'Every week another town has its street fair, and nobody can drive through it. How long are the ways between all the others then?',

  task: [
    'In summer each of the `n` towns of a county, numbered from 0, has one week with a street fair. In this week nobody can drive into the town or through it. An entry `[a, b, length]` of `roads` is a road between two towns that can be driven both ways.',
    'The post carries letters between all other towns and plans ahead. For the week of each town `t` it takes every pair of two **other** towns, works out the shortest way between them that does not touch `t`, and adds up all these lengths. Each pair counts once, not once for each direction. If a pair has no such way, it counts as -1.',
    'Return the `n` sums, beginning with the one for town 0.',
  ],
  call: {
    name: 'sumsWithoutOneTown',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 240, most: 6 },
      roads: { type: 'int[][]', label: 'Roads (two towns, length)', min: 0, max: 10000, least: 0, upTo: 28680, most: 9 },
    },
    gives: 'long[]',
    valid({ n, roads }) {
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two towns and a length, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no town ${Math.max(road[0], road[1])}. With ${n} towns the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from town ${road[0]} to itself.`
        if (road[2] < 1) return 'A road is at least 1 long.'
      }
    },
  },
  examples: [
    { in: { n: 5, roads: FIRST }, out: [18, 35, 58, 27, 29], why: 'Without town 2 the roads 0-1, 0-3 and 1-4 are left. 0-1 is 4, 0-3 is 8, 0-4 is 10, 1-3 is 12, 1-4 is 6 and 3-4 is 18. Together that makes 58. Without town 0 nobody needs a way round, and the sum is only 18.' },
    { in: { n: 4, roads: [[0, 3, 5], [3, 1, 2], [2, 3, 4], [0, 1, 9]] }, out: [12, 18, 14, 7], why: 'Without town 3 only the road from 0 to 1 is left. It counts 9, and the two pairs with town 2 count -1 each: 7.' },
    { in: { n: 5, roads: [[0, 1, 2], [3, 2, 6], [1, 0, 5]] }, out: [1, 1, -3, -3, 4], why: 'Two roads join 0 and 1, and the shorter one counts. Without town 4 the pairs 0-1 and 2-3 have 2 and 6, and the other four have no way: 2 + 6 - 4 = 4.' },
  ],
  limits: [
    { is: '1 to 240 towns', so: 'One table for all pairs takes 14 million steps. A new one for each town makes 3.3 billion.' },
    { is: '0 to 28,680 roads', so: 'There can be a road between any two towns. Searching from every town looks at all of them each time.' },
    { is: 'Lengths from 1 to 10,000', met: ({ roads }) => roads.some((x) => x[2] === 10000), so: 'A single way is at most 2,380,000 long, but a sum over 28,441 pairs is more than fits into 32 bits.' },
  ],
  hints: [
    'Think of the table for all pairs: it opens the towns one by one, and after each of them the entries are right for all ways through opened towns. Does the order in which they are opened matter?',
    'To open one more town is cheap. To close one again is not possible. So for town 7 you want a table in which all towns but 7 were opened. Which part of this work can be shared with town 6?',
    'Halve the towns. All those in the left half need the whole right half to be open. What do you hand over to the left half, and what to the right one?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'towns and roads' }, table: { type: 'grid', label: 'shortest lengths without the closed town' }, sums: { type: 'row', label: 'sum for each closed town' } },
    *steps({ n, roads }) {
      const sums = Array(n).fill(''), full = (t) => opened(direct(n, roads), range(0, n).filter((k) => k !== t))
      const draw = (say, shut, table, now = [], marks = {}) => ({ say, map: picture(n, roads, { tone: shut >= 0 ? { bad: [shut] } : {}, paths: shut >= 0 ? { gone: roads.filter((x) => x.slice(0, 2).includes(shut)).map((x) => x.slice(0, 2)) } : {} }), table: shut < 0 ? { ...shown(table), rows: table.map((row) => row.map(() => '')) } : shown(table, shut, marks), sums: { cells: [...sums], tone: { now } } })
      yield draw('Five towns with six roads. For each town we want one number.', -1, direct(n, []))
      sums[0] = 18
      yield draw('In the week of town 0 the others have the lengths 3, 5, 4, 2, 1 and 3, each pair once. The sum is 18.', 0, full(0), [0])
      sums[1] = 35
      yield draw('Without town 1, town 0 can only go over 3. To town 2 that is 8 + 2 = 10, and the sum is 35.', 1, full(1), [1])
      sums[2] = 58
      yield draw('Without town 2 the ways are long: from 3 to 4 it is 8 + 4 + 6 = 18. The sum is 58.', 2, full(2), [2], { now: [[3, 4], [4, 3]] })
      sums[3] = 27
      sums[4] = 29
      yield draw('The sums for the towns 3 and 4 are 27 and 29.', 4, full(4), [3, 4])
    },
  },
  hidden: [
    { name: 'One town', in: { n: 1, roads: [] }, breaks: 'Halving a single town for ever. There is no pair at all, so the sum is 0.' },
    { name: 'Two towns', in: { n: 2, roads: [[1, 0, 7]] }, breaks: 'Counting the pair with the closed town. There is no pair of two other towns, so both sums are 0.', catches: ['Counts the closed town as well'] },
    { name: 'All roads meet in one town', in: { n: 5, roads: [[2, 0, 1], [1, 2, 3], [2, 4, 5], [3, 2, 2]] }, breaks: 'Leaving out pairs without a way. Without town 2 all six pairs count -1.', catches: ['Says 0 if there is no way'] },
    { name: 'The longer road comes last', in: { n: 4, roads: [[0, 1, 2], [1, 3, 4], [3, 1, 9], [1, 0, 8], [2, 3, 5]] }, breaks: 'Writing each road into the table without a look at what is there already.', catches: ['Takes the last road between two towns'] },
    { name: 'A ring of six', in: { n: 6, roads: [[0, 1, 1], [1, 2, 2], [2, 3, 3], [3, 4, 4], [4, 5, 5], [5, 0, 6]] }, breaks: 'Calling a pair lost when its shortest way is closed. On a ring there is always the other way round.', catches: ['Finds no way round'] },
    { name: 'A shortcut through each town', in: { n: 6, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [0, 2, 9], [1, 3, 9], [2, 4, 9], [3, 5, 9]] }, breaks: 'Going on with a table in which the closed town was opened before. Each half needs a copy of its own.', catches: ['Uses one table for both halves'] },
    { name: 'The last town of a half', in: { n: 4, roads: [[3, 0, 1], [3, 1, 1], [3, 2, 1], [0, 1, 50], [1, 2, 50]] }, breaks: 'Opening the towns from `mid` to `hi` without the last one. Town 3 is on all short ways.', catches: ['Forgets the last town of a half'] },
    { name: 'Every pair has a road', size: 240, make: 'random', breaks: 'Filling a new table for each town. That is a fourth power.', catches: ['anew: js, python'], near: ['anew: java, cpp'] },
    { name: 'Few roads', size: 240, make: (r, n) => ({ n, roads: [...range(1, n).map((v) => [v, r.int(Math.max(0, v - 9), v - 1), r.int(1, 10000)]), ...range(0, n).map((v) => [v, (v + r.int(1, n - 1)) % n, r.int(5000, 10000)])] }), breaks: 'Filling a new table for each town. With few roads a table takes nearly as long as with many.', catches: ['anew: js, python'], near: ['anew: java, cpp'] },
    { name: 'A chain of long roads', size: 240, make: (r, n) => ({ n, roads: r.shuffle(range(1, n).map((v) => [v - 1, v, 10000])) }), want: ({ n }) => range(0, n).map((t) => { const all = (m) => ((m * (m * m - 1)) / 6) * 10000, left = t, right = n - 1 - t; return all(left) + all(right) - left * right }), breaks: 'Adding up in 32 bits. Without an end of the chain the sum is 22,752,800,000.', catches: ['anew: js, python', 'Adds up in 32 bits'], near: ['anew: java, cpp'] },
    { name: 'A large ring', size: 240, make: (r, n) => ({ n, roads: range(0, n).map((v) => [(v * 7 + 7) % n, (v * 7) % n, 10000]).filter((x) => x[0] !== x[1]) }), breaks: 'Calling pairs lost that only have to go round the other way. The way round has up to 238 roads.', catches: ['anew: js, python', 'Adds up in 32 bits'], near: ['anew: java, cpp'] },
    { name: 'Two halves that never meet', size: 240, make: (r, n) => { const half = n >> 1, side = (from, to) => range(from + 1, to).flatMap((v) => [[v, r.int(from, v - 1), r.int(9000, 10000)], [v, from + ((v - from) >> 1), r.int(9000, 10000)]]); return { n, roads: [...side(0, half), ...side(half, n)] } }, breaks: 'Leaving out the pairs without a way. More than 14,000 pairs count -1 here.', catches: ['anew: js, python', 'Says 0 if there is no way'], near: ['anew: java, cpp'] },
  ],
  random(r, n) {
    if (n) return { n, roads: range(1, n).flatMap((a) => range(0, a).map((b) => (r.chance(0.5) ? [a, b, r.int(1, 10000)] : [b, a, r.int(1, 10000)]))) }
    const few = r.int(3, 6), all = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(2, 9))
    return { n: few, roads: all.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 20)] : [b, a, r.int(1, 20)])) }
  },
  worst: (n) => ({ n, roads: range(1, n).flatMap((v) => [[v - 1, v, 1 + (v % 9)], [v, v >> 1, 5 + (v % 7)]]).filter((x) => x[0] !== x[1]) }),

  approaches: [
    {
      id: 'anew',
      name: 'A new table for each town',
      time: 'O(n⁴)', space: 'O(n²)',
      cost: 'One table takes n steps for each of its n² entries, and there are n tables. With 240 towns that is 3.3 billion steps.',
      idea: [
        'For each town `t` begin with a table that knows only the direct roads. Then open the towns one by one: whoever is allowed to stop over in town `k` may get from `a` to `b` in `table[a][k] + table[k][b]`. Keep the shorter length.',
        'Open all towns but `t`. Then add up the entries of all pairs without `t`.',
      ],
      right: 'After some towns were opened, each entry is the shortest length over ways whose stops in between are all among them. This holds at the start, and one more town `k` is used at most once on a shortest way. So in the end all ways are covered that do not pass `t`.',
      use: 'For up to about 60 towns, or if the table is wanted for only one closed town.',
      views: { map: { type: 'graph', label: 'the map without one town' }, table: { type: 'grid', label: 'shortest lengths, - is no way' }, sums: { type: 'row', label: 'sum for each closed town' } },
      *steps({ n, roads }) {
        const sums = Array(n).fill('')
        const draw = (at, say, vars, shut, table, now = []) => ({ at, say, vars, map: picture(n, roads, { tone: shut >= 0 ? { bad: [shut] } : {}, paths: shut >= 0 ? { gone: roads.filter((x) => x.slice(0, 2).includes(shut)).map((x) => x.slice(0, 2)) } : {} }), table: shown(table, shut), sums: { cells: [...sums], tone: { now } } })
        yield draw('begin', `${n === 1 ? 'One town' : `${n} towns`} and ${roads.length === 1 ? 'one road' : `${roads.length} roads`}. Each town gets a table of its own.`, {}, -1, direct(n, roads))
        for (const t of range(0, n)) {
          const table = opened(direct(n, roads), range(0, n).filter((k) => k !== t))
          sums[t] = sumOf(table, t)
          yield draw(['fresh', 'sum'], `Town ${t} is closed. ${n > 1 ? `Begin with the roads and open ${n === 2 ? 'the other one' : `the other ${n - 1}`}. ` : ''}The sum over all pairs of other towns is ${sums[t]}.`, { t }, t, table, [t])
        }
        yield draw('end', `${n === 1 ? 'The only town' : 'Every town'} had its turn.`, {}, -1, direct(n, roads))
        return sums
      },
      code: {
        python: `
def sums_without_one_town(n, roads):
    far = 10 ** 9
    roads_only = [[0 if a == b else far for b in range(n)] for a in range(n)]      #@ begin
    for a, b, length in roads:                       #@ begin
        roads_only[a][b] = roads_only[b][a] = min(roads_only[a][b], length)

    answer = []
    for t in range(n):                               #@ fresh
        table = [list(row) for row in roads_only]    #@ fresh
        for k in range(n):                           #@ fresh
            if k != t:
                for a in range(n):
                    for b in range(n):
                        table[a][b] = min(table[a][b], table[a][k] + table[k][b])
        total = 0                                    #@ sum
        for a in range(n):                           #@ sum
            for b in range(a):
                if a != t and b != t:
                    total += table[a][b] if table[a][b] < far else -1
        answer.append(total)                         #@ sum
    return answer                                    #@ end
`,
        js: `
function sumsWithoutOneTown(n, roads) {
  const FAR = 1e9;
  const direct = Array.from({ length: n }, () => Array(n).fill(FAR));    //@ begin
  for (let a = 0; a < n; a++) direct[a][a] = 0;      //@ begin
  for (const [a, b, length] of roads) {              //@ begin
    direct[a][b] = direct[b][a] = Math.min(direct[a][b], length);
  }

  const answer = [];
  for (let t = 0; t < n; t++) {                      //@ fresh
    const table = direct.map((row) => [...row]);     //@ fresh
    for (let k = 0; k < n; k++) {                    //@ fresh
      if (k === t) continue;
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          table[a][b] = Math.min(table[a][b], table[a][k] + table[k][b]);
        }
      }
    }
    let total = 0;                                   //@ sum
    for (let a = 0; a < n; a++) {                    //@ sum
      for (let b = 0; b < a; b++) {
        if (a !== t && b !== t) total += table[a][b] < FAR ? table[a][b] : -1;
      }
    }
    answer.push(total);                              //@ sum
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static long[] sumsWithoutOneTown(int n, int[][] roads) {
    final int FAR = 1000000000;
    int[][] direct = new int[n][n];                  //@ begin
    for (int a = 0; a < n; a++) {                    //@ begin
      for (int b = 0; b < n; b++) direct[a][b] = a == b ? 0 : FAR;
    }
    for (int[] road : roads) {                       //@ begin
      int shorter = Math.min(direct[road[0]][road[1]], road[2]);
      direct[road[0]][road[1]] = direct[road[1]][road[0]] = shorter;
    }

    long[] answer = new long[n];
    for (int t = 0; t < n; t++) {                    //@ fresh
      int[][] table = new int[n][];                  //@ fresh
      for (int a = 0; a < n; a++) table[a] = direct[a].clone();          //@ fresh
      for (int k = 0; k < n; k++) {                  //@ fresh
        if (k == t) continue;
        for (int a = 0; a < n; a++) {
          for (int b = 0; b < n; b++) {
            table[a][b] = Math.min(table[a][b], table[a][k] + table[k][b]);
          }
        }
      }
      for (int a = 0; a < n; a++) {                  //@ sum
        for (int b = 0; b < a; b++) {
          if (a != t && b != t) answer[t] += table[a][b] < FAR ? table[a][b] : -1;
        }
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> sumsWithoutOneTown(int n, const vector<vector<int>>& roads) {
  const int FAR = 1000000000;
  vector<vector<int>> direct(n, vector<int>(n, FAR));          //@ begin
  for (int a = 0; a < n; a++) direct[a][a] = 0;      //@ begin
  for (const auto& road : roads) {                   //@ begin
    int a = road[0], b = road[1];
    direct[a][b] = direct[b][a] = min(direct[a][b], road[2]);
  }

  vector<long long> answer(n, 0);
  for (int t = 0; t < n; t++) {                      //@ fresh
    vector<vector<int>> table = direct;              //@ fresh
    for (int k = 0; k < n; k++) {                    //@ fresh
      if (k == t) continue;
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          table[a][b] = min(table[a][b], table[a][k] + table[k][b]);
        }
      }
    }
    for (int a = 0; a < n; a++) {                    //@ sum
      for (int b = 0; b < a; b++) {
        if (a != t && b != t) answer[t] += table[a][b] < FAR ? table[a][b] : -1;
      }
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'halve',
      name: 'Open one half, go down with the other',
      time: 'O(n³ log n)', space: 'O(n² log n)',
      cost: 'On each of the 9 floors of the halving tree every town is opened at most once, in n² steps. That makes about 110 million steps for 240 towns, and half of them if only one direction of each pair is kept. At any time there is one table for each floor.',
      idea: [
        'The order in which towns are opened does not matter. So look at a group of towns, and at a table in which all towns **outside** of this group are open. For the group of all towns this is the table with the direct roads.',
        'Halve the group. For the left half make a copy of the table, open all towns of the right half in it, and go on with the left half. For the right half do it the other way round, with a new copy of the old table.',
        'When only one town is left in the group, all others are open. That is the table for the week of this town, and its entries can be added up.',
      ],
      right: 'What was said about the table stays true all the way down: exactly the towns outside of the group are open. Opening the right half takes its towns out of the group of the left half, so it is true there as well. In a group of one town, all towns but this one are open. Each entry is then the shortest length over ways that do not pass it.',
      use: 'Whenever something can be put in with little effort but not taken out again, and everything is wanted with one thing missing.',
      views: { groups: { type: 'tree', label: 'the groups, and the one we are in' }, map: { type: 'graph', label: 'green: open, red: still in the group' }, table: { type: 'grid', label: 'the copy for this group, - is no way' }, sums: { type: 'row', label: 'sum for each closed town' } },
      *steps({ n, roads }) {
        const sums = Array(n).fill(''), cells = [], kids = [], name = (lo, hi) => (hi - lo === 1 ? `${lo}` : `${lo}-${hi - 1}`), at = new Map()
        const grow = (lo, hi) => { const i = cells.push(name(lo, hi)) - 1, mid = (lo + hi) >> 1; at.set(`${lo},${hi}`, i); kids.push([]); if (hi - lo > 1) kids[i].push(grow(lo, mid), grow(mid, hi)); return i }
        grow(0, n)
        const done = []
        const draw = (marks, say, vars, lo, hi, table, now = []) => { const inside = range(lo, hi), alone = hi - lo === 1 && now.length; return { at: marks, say, vars, groups: { cells, kids, root: 0, tone: { now: lo < hi ? [at.get(`${lo},${hi}`)] : [], good: [...done] } }, map: picture(n, roads, { tone: { bad: inside, good: range(0, n).filter((v) => !inside.includes(v)) }, paths: alone ? { gone: roads.filter((x) => x.slice(0, 2).includes(lo)).map((x) => x.slice(0, 2)) } : {} }), table: shown(table, alone ? lo : -1), sums: { cells: [...sums], tone: { now } } } }
        const first = direct(n, roads)
        yield draw('begin', `${n === 1 ? 'The only town is' : 'All towns are'} in the group, and none is open. The table knows just the roads.`, {}, 0, n, first)
        function* halve(table, lo, hi) {
          if (hi - lo === 1) {
            sums[lo] = sumOf(table, lo)
            yield draw('leaf', `Only town ${lo} is left in the group, so all others are open. The sum without it is ${sums[lo]}.`, { lo, hi }, lo, hi, table, [lo])
            done.push(at.get(`${lo},${hi}`))
            return
          }
          const mid = (lo + hi) >> 1, left = opened(table, range(mid, hi)), right = opened(table, range(lo, mid))
          yield draw(['left', 'open'], `To the group ${name(lo, mid)}: open ${some(range(mid, hi))} in a copy of the table.`, { lo, mid, hi }, lo, mid, left)
          yield* halve(left, lo, mid)
          yield draw(['right', 'open'], `To the group ${name(mid, hi)}: take the old table of ${name(lo, hi)} again and open ${some(range(lo, mid))}.`, { lo, mid, hi }, mid, hi, right)
          yield* halve(right, mid, hi)
        }
        yield* halve(first, 0, n)
        yield draw('end', `Every group of one town had its table. The ${n === 1 ? 'sum is' : `${n} sums are`} complete.`, {}, 0, 0, first)
        return sums
      },
      code: {
        python: `
def sums_without_one_town(n, roads):
    bits, far = 40, 1 << 30
    best = [[0 if a == b else far for b in range(n)] for a in range(n)]  #@ begin
    for a, b, length in roads:                       #@ begin
        best[a][b] = best[b][a] = min(best[a][b], length)
    # Each row becomes one long number, 40 bits for a town. So one line of
    # Python works on a whole row at once.
    table = [sum(x << bits * b for b, x in enumerate(row)) for row in best]        #@ begin
    ones = sum(1 << bits * b for b in range(n))      #@ begin
    top = ones << bits - 1                           #@ begin

    def entries(row):
        cells = row.to_bytes(5 * n, "little")
        return [int.from_bytes(cells[i:i + 5], "little") for i in range(0, 5 * n, 5)]

    def open_towns(table, first, last):
        table = list(table)                          #@ open
        for k in range(first, last):                 #@ open
            way = table[k]
            for a, x in enumerate(entries(way)):
                if x < far:
                    old, new = table[a], way + x * ones
                    # The top bit stays where the old length is not smaller
                    larger = ((old | top) - new) & top
                    table[a] = old ^ (old ^ new) & (larger - (larger >> bits - 1))
        return table                                 #@ open

    answer = [0] * n

    def halve(table, lo, hi):
        if hi - lo == 1:
            columns = sum(table) - table[lo]         #@ leaf
            for b, x in enumerate(entries(columns)):           #@ leaf
                if b != lo:
                    answer[lo] += x % far - x // far  # one far for each missing way
            answer[lo] //= 2  # each pair was counted from both sides              #@ leaf
            return
        mid = (lo + hi) // 2
        halve(open_towns(table, mid, hi), lo, mid)   #@ left
        halve(open_towns(table, lo, mid), mid, hi)   #@ right

    halve(table, 0, n)
    return answer                                    #@ end
`,
        js: `
const FAR = 1e9;

// A copy of the table in which the towns from first to last - 1 are open as well
function openTowns(old, first, last) {
  const n = old.length, table = old.map((row) => row.slice());           //@ open
  for (let k = first; k < last; k++) {               //@ open
    const way = new Int32Array(n);
    for (let b = 0; b < n; b++) way[b] = b < k ? table[k][b] : b > k ? table[b][k] : 0;
    for (let a = 0; a < n; a++) {
      const row = table[a], x = way[a];
      if (x === FAR) continue;
      for (let b = 0; b < a; b++) {
        if (x + way[b] < row[b]) row[b] = x + way[b];
      }
    }
  }
  return table;                                      //@ open
}

function sumsWithoutOneTown(n, roads) {
  // Row a keeps the lengths to the towns below a: both directions are alike
  const table = Array.from({ length: n }, (_, a) => new Int32Array(a).fill(FAR));  //@ begin
  for (const [a, b, length] of roads) {              //@ begin
    const row = table[Math.max(a, b)], low = Math.min(a, b);
    row[low] = Math.min(row[low], length);
  }

  const answer = Array(n).fill(0);                   //@ begin
  const halve = (table, lo, hi) => {
    if (hi - lo === 1) {
      for (let a = 0; a < n; a++) {                  //@ leaf
        for (let b = 0; b < a; b++) {
          if (a !== lo && b !== lo) answer[lo] += table[a][b] < FAR ? table[a][b] : -1;
        }
      }
      return;
    }
    const mid = (lo + hi) >> 1;
    halve(openTowns(table, mid, hi), lo, mid);       //@ left
    halve(openTowns(table, lo, mid), mid, hi);       //@ right
  };
  halve(table, 0, n);
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = 1000000000;
  static long[] answer;

  // A copy of the table in which the towns from first to last - 1 are open as well
  static int[][] openTowns(int[][] old, int first, int last) {
    int n = old.length;
    int[][] table = new int[n][];                    //@ open
    for (int a = 0; a < n; a++) table[a] = old[a].clone();     //@ open
    int[] way = new int[n];                          //@ open
    for (int k = first; k < last; k++) {             //@ open
      for (int b = 0; b < n; b++) way[b] = b < k ? table[k][b] : b > k ? table[b][k] : 0;
      for (int a = 0; a < n; a++) {
        int[] row = table[a];
        int x = way[a];
        if (x == FAR) continue;
        for (int b = 0; b < a; b++) row[b] = Math.min(row[b], x + way[b]);
      }
    }
    return table;                                    //@ open
  }

  static void halve(int[][] table, int lo, int hi) {
    if (hi - lo == 1) {
      for (int a = 0; a < table.length; a++) {       //@ leaf
        for (int b = 0; b < a; b++) {
          if (a != lo && b != lo) answer[lo] += table[a][b] < FAR ? table[a][b] : -1;
        }
      }
      return;
    }
    int mid = (lo + hi) / 2;
    halve(openTowns(table, mid, hi), lo, mid);       //@ left
    halve(openTowns(table, lo, mid), mid, hi);       //@ right
  }

  static long[] sumsWithoutOneTown(int n, int[][] roads) {
    // Row a keeps the lengths to the towns below a: both directions are alike
    int[][] table = new int[n][];                    //@ begin
    for (int a = 0; a < n; a++) {                    //@ begin
      table[a] = new int[a];
      Arrays.fill(table[a], FAR);
    }
    for (int[] road : roads) {                       //@ begin
      int high = Math.max(road[0], road[1]), low = Math.min(road[0], road[1]);
      table[high][low] = Math.min(table[high][low], road[2]);
    }

    answer = new long[n];                            //@ begin
    halve(table, 0, n);
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const int FAR = 1000000000;
using Table = vector<vector<int>>;

// The towns from first to last - 1 are opened as well, in a copy of the table
Table openTowns(Table table, int first, int last) {
  int n = table.size();                              //@ open
  vector<int> way(n);                                //@ open
  for (int k = first; k < last; k++) {               //@ open
    for (int b = 0; b < n; b++) way[b] = b < k ? table[k][b] : b > k ? table[b][k] : 0;
    for (int a = 0; a < n; a++) {
      int x = way[a];
      int* row = table[a].data();
      if (x == FAR) continue;
      for (int b = 0; b < a; b++) row[b] = min(row[b], x + way[b]);
    }
  }
  return table;                                      //@ open
}

void halve(const Table& table, int lo, int hi, vector<long long>& answer) {
  if (hi - lo == 1) {
    for (int a = 0; a < (int)table.size(); a++) {    //@ leaf
      for (int b = 0; b < a; b++) {
        if (a != lo && b != lo) answer[lo] += table[a][b] < FAR ? table[a][b] : -1;
      }
    }
    return;
  }
  int mid = (lo + hi) / 2;
  halve(openTowns(table, mid, hi), lo, mid, answer); //@ left
  halve(openTowns(table, lo, mid), mid, hi, answer); //@ right
}

vector<long long> sumsWithoutOneTown(int n, const vector<vector<int>>& roads) {
  // Row a keeps the lengths to the towns below a: both directions are alike
  Table table(n);                                    //@ begin
  for (int a = 0; a < n; a++) table[a].assign(a, FAR);         //@ begin
  for (const auto& road : roads) {                   //@ begin
    int high = max(road[0], road[1]), low = min(road[0], road[1]);
    table[high][low] = min(table[high][low], road[2]);
  }

  vector<long long> answer(n, 0);                    //@ begin
  halve(table, 0, n, answer);
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Uses one table for both halves', js: changed({ copy: 'old' }) },
    { name: 'Says 0 if there is no way', js: changed({ none: '0' }) },
    { name: 'Counts the closed town as well', js: changed({ skip: 'true' }) },
    { name: 'Takes the last road between two towns', js: changed({ road: 'length' }) },
    { name: 'Forgets the last town of a half', js: changed({ last: 'hi - 1' }) },
    { name: 'Adds up in 32 bits', why: 'With few towns and lengths up to 10,000 no sum leaves 32 bits, so only the large tests can find it.', js: changed({ add: '(sum + (x < FAR ? x : NONE)) | 0' }) },
    { name: 'Finds no way round', js: `
function sumsWithoutOneTown(n, roads) {
  const d = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, length] of roads) d[a][b] = d[b][a] = Math.min(d[a][b], length);
  for (let k = 0; k < n; k++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (d[a][k] + d[k][b] < d[a][b]) d[a][b] = d[a][k] + d[k][b];
  return d.map((_, t) => {
    let sum = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) {
      if (a === t || b === t) continue;
      sum += d[a][b] === Infinity || d[a][t] + d[t][b] === d[a][b] ? -1 : d[a][b];
    }
    return sum;
  });
}
` },
  ],
  mistakes: [
    { title: 'One table for both halves', text: 'After the left half is done, the table knows ways through the right half. If you go on with it, the closed town is open. Hand a copy down, or keep the old table until both halves are done.', wrong: 'Uses one table for both halves', shows: { n: 3, roads: [[0, 1, 2], [1, 2, 3], [0, 2, 9]] } },
    { title: 'Closing a town again', text: 'You could fill the table for all towns and then try to take one out. But an entry does not tell which ways it has beaten. What was longer is lost, and only a new table would bring it back.', wrong: 'Finds no way round', shows: { n: 4, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 2], [3, 0, 4]] } },
    { title: 'Counting the closed town', text: 'The closed town still has its row and its column in the table, and there are numbers in them. Leave both out when you add up.', wrong: 'Counts the closed town as well', shows: { n: 3, roads: [[0, 1, 5], [2, 1, 4]] } },
    { title: 'Adding to infinity', text: 'If you take the largest number of 32 bits for "no way", the sum of two such entries is negative and looks like a short way. One billion is large enough here, and twice as much still fits.' },
  ],
  questions: [
    { q: 'Does the order of opening not matter at all?', a: 'The table in between depends on which towns are open, but not on their order: each entry is the shortest length over ways through open towns. Two orders with the same towns end in the same table.' },
    { q: 'Why is a row one long number in the Python code?', a: 'Python takes many times as long for a single small step as the other languages. Its whole numbers can have any length, though. With 40 bits for each town, one addition adds to 240 entries at once, and a bit that is borrowed or not tells which entry is smaller.' },
    { q: 'How much memory do the copies need?', a: 'While we are at one group, only the tables on the way down to it are kept. That is one for each floor, 9 with 240 towns. The tables of finished groups can go.' },
    { q: 'Could I search from every town instead?', a: 'For one closed town that means 239 searches, and with 28,680 roads each of them looks at every road twice. For all towns together that is about 3 billion looks, no better than a new table each time. With few roads it would be a good way.' },
    { q: 'What if roads are closed instead of towns?', a: 'A road can also be added to a finished table in n² steps: from a to one end, over the road, and on from the other end. So the same halving works with the list of roads, but the tree then has as many leaves as there are roads.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'if-one-road-of-the-best-way-is-closed'],
}
