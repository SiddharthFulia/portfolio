const towns = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const copy = (table) => table.map((row) => [...row])
// A right table for given roads [town, town, minutes] that connect all towns
function tableOf(n, roads) {
  const far = towns(n).map((i) => towns(n).map((j) => (i === j ? 0 : Infinity)))
  for (const [a, b, km] of roads) if (km < far[a][b]) far[a][b] = far[b][a] = km
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (i !== k) for (let j = 0; j < n; j++) if (far[i][k] + far[k][j] < far[i][j]) far[i][j] = far[i][k] + far[k][j]
  return far
}
// The table does not say which roads there are, but a pair without any town exactly in between needs one
const roadsIn = (table) => {
  const n = table.length, roads = []
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!towns(n).some((k) => k !== i && k !== j && table[i][k] + table[k][j] === table[i][j])) roads.push([i, j, table[i][j]])
  return roads
}
const wayIn = (table, roads, from, to) => {
  const way = [from]
  while (way.at(-1) !== to) {
    const x = way.at(-1)
    way.push(towns(table.length).find((y) => y !== x && table[x][y] + table[y][to] === table[x][to] && roads.some(([p, q]) => (p === x && q === y) || (p === y && q === x))))
  }
  return way
}
const FIRST = '0,3,7,9,15,18,3,0,4,6,12,15,7,4,0,2,8,11,9,6,2,0,6,9,15,12,8,6,0,3,18,15,11,9,3,0'
const map = (table, a, b, minutes, more = {}) => {
  const roads = roadsIn(table).filter(([p, q, old]) => !(minutes <= old && Math.min(a, b) === p && Math.max(a, b) === q))
  return { nodes: towns(table.length), edges: [...roads, [a, b, minutes]], ...(String(table) === FIRST ? { pos: [[0, 0], [0, 1.1], [1, 1.1], [2, 1.1], [2, 0], [3, 0]] } : {}), ...more }
}
const grid = (table, tone = {}) => ({ rows: copy(table), top: towns(table.length), left: towns(table.length), tone })
const both = (cells) => cells.flatMap(([i, j]) => [[i, j], [j, i]])

export default {
  rank: 314,
  title: 'New road in a finished table',
  known: ['Floyd-Warshall algorithm', 'dynamic all-pairs shortest paths'],
  also: ['update a distance matrix after adding an edge', 'incremental shortest paths'],
  level: 'medium',
  tags: ['shortest path', 'matrix', 'dynamic programming', 'graph'],
  topics: ['floyd-warshall', 'graphs', 'dijkstra-bellman'],
  about: 'The table on the wall of a taxi office shows the minutes between all towns. A new road opens. Which numbers change?',

  task: [
    'On the wall of a taxi office hangs a `table`. Row `i`, column `j` tells how many minutes the quickest drive from town `i` to town `j` takes. All towns are connected, every road can be driven in both directions, and the table is right.',
    'Today a new road between the towns `a` and `b` opens. It takes `minutes` minutes, in both directions as well. Nobody has a list of the old roads any more. Return the new table with the quickest drives between all towns.',
  ],
  call: {
    name: 'withNewRoad',
    takes: {
      table: { type: 'int[][]', label: 'Table so far', min: 0, max: 100000, least: 2, upTo: 200, most: 7 },
      a: { type: 'int', label: 'New road from', min: 0, max: 199, most: 6 },
      b: { type: 'int', label: 'New road to', min: 0, max: 199, most: 6 },
      minutes: { type: 'int', label: 'Its minutes', min: 1, max: 1000 },
    },
    gives: 'int[][]',
    valid({ table, a, b }) {
      const n = table.length, all = towns(n)
      if (table.some((row) => row.length !== n)) return `The table has ${n} rows, so each row needs ${n} numbers.`
      if (a >= n || b >= n) return `There is no town ${Math.max(a, b)}. With ${n} towns the last one is ${n - 1}.`
      if (a === b) return 'The new road joins two different towns.'
      for (const i of all) for (const j of all) {
        if (i === j ? table[i][j] !== 0 : table[i][j] < 1) return i === j ? `From ${i} to itself it takes 0 minutes.` : `From ${i} to ${j} it takes at least 1 minute.`
        if (table[i][j] !== table[j][i]) return `From ${i} to ${j} and back has to take the same time: ${table[i][j]} or ${table[j][i]}?`
      }
      for (const k of all) for (const i of all) for (const j of all) if (table[i][k] + table[k][j] < table[i][j]) return `The table is not right: from ${i} to ${j} it is quicker over ${k}.`
    },
  },
  examples: [
    {
      in: { table: [[0, 3, 7, 9, 15, 18], [3, 0, 4, 6, 12, 15], [7, 4, 0, 2, 8, 11], [9, 6, 2, 0, 6, 9], [15, 12, 8, 6, 0, 3], [18, 15, 11, 9, 3, 0]], a: 0, b: 4, minutes: 5 },
      out: [[0, 3, 7, 9, 5, 8], [3, 0, 4, 6, 8, 11], [7, 4, 0, 2, 8, 11], [9, 6, 2, 0, 6, 9], [5, 8, 8, 6, 0, 3], [8, 11, 11, 9, 3, 0]],
      why: 'Four pairs get quicker: 0 and 4, 0 and 5, 1 and 4, 1 and 5. From 1 to 5 it is now 3 to town 0, 5 on the new road and 3 more: 11, not 15.',
    },
    { in: { table: [[0, 5, 9, 14], [5, 0, 4, 9], [9, 4, 0, 5], [14, 9, 5, 0]], a: 3, b: 0, minutes: 2 }, out: [[0, 5, 7, 2], [5, 0, 4, 7], [7, 4, 0, 5], [2, 7, 5, 0]], why: 'From 0 to 2 the drive goes over the new road first and then from 3 to 2: 2 + 5 = 7. From 1 to 3 it uses the new road last: 5 + 2 = 7.' },
    { in: { table: [[0, 4, 6], [4, 0, 2], [6, 2, 0]], a: 2, b: 0, minutes: 9 }, out: [[0, 4, 6], [4, 0, 2], [6, 2, 0]], why: 'The new road takes 9 minutes, but over town 1 it is only 6. Nobody uses the road, and nothing changes.' },
  ],
  limits: [
    { is: '2 to 200 towns', so: 'The table has up to 40,000 numbers. Looking at each of them once is nothing, but 200 looks for each are 8 million.' },
    { is: 'The new road takes 1 to 1,000 minutes', met: ({ minutes }) => minutes === 1 || minutes === 1000, so: 'It may be slower than what there is already. Then the old table has to stay as it is.' },
    { is: 'No drive in the table takes more than 100,000 minutes', met: ({ table }) => table.some((row) => row.some((x) => x > 1000)), so: 'Three numbers added up stay far below the limit of an int.' },
  ],
  hints: [
    'How often can one quickest drive use the new road? Think of what happens in between if it is used twice.',
    'Cut a drive that uses the new road into three parts. Which of them do you know already?',
    'The road can be driven in both directions. So how many different numbers do you compare for each pair of towns?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'the roads behind the table, and the new one' }, table: { type: 'grid', label: 'minutes from the row to the column' } },
    *steps({ table, a, b, minutes }) {
      const next = copy(table), roads = roadsIn(table)
      const draw = (say, more, tone) => ({ say, map: map(table, a, b, minutes, more), table: grid(next, tone) })
      yield draw('The table tells the minutes between all towns. In orange: the new road from 0 to 4 with 5 minutes. Wanted is the table with it.', { paths: { now: [[a, b]] }, tone: { now: [a, b] } }, {})
      yield draw('From 1 to 5 it took 15 minutes so far, over 2, 3 and 4.', { paths: { pair: pairs(wayIn(table, roads, 1, 5)) }, tone: { pair: [1, 5] } }, { pair: both([[1, 5]]) })
      next[1][5] = next[5][1] = 11
      yield draw('With the new road it is 3 + 5 + 3 = 11: from 1 to 0, over the road to 4, and on to 5. The number has to change.', { paths: { good: [[1, 0], [0, 4], [4, 5]] }, tone: { good: [1, 5] } }, { good: both([[1, 5]]) })
      yield draw('From 1 to 3 nobody takes the new road: 3 + 5 + 6 = 14 is longer than the 6 minutes from before. This number stays.', { paths: { pair: [[1, 2], [2, 3]] }, tone: { pair: [1, 3] } }, { good: both([[1, 5]]), kept: both([[1, 3]]) })
      next[0][4] = next[4][0] = 5
      next[0][5] = next[5][0] = 8
      next[1][4] = next[4][1] = 8
      yield draw('In all, four pairs of towns get quicker, each of them in both directions. This is the table to return.', { paths: { now: [[a, b]] } }, { good: both([[0, 4], [0, 5], [1, 4], [1, 5]]) })
    },
  },
  cases: [
    { name: 'Two towns', in: { table: [[0, 8], [8, 0]], a: 1, b: 0, minutes: 3 } },
    { name: 'Exactly as quick as before', in: { table: tableOf(4, [[0, 1, 2], [1, 2, 3], [2, 3, 4]]), a: 0, b: 3, minutes: 9 } },
    { name: 'Both ends in the middle of a chain', in: { table: tableOf(6, [[0, 1, 2], [1, 2, 7], [2, 3, 7], [3, 4, 7], [4, 5, 2]]), a: 4, b: 1, minutes: 3 } },
    { name: 'Across a ring', in: { table: tableOf(6, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 4, 4], [4, 5, 4], [5, 0, 4]]), a: 5, b: 2, minutes: 1 } },
    { name: 'Between two far regions', in: { table: tableOf(7, [[0, 2, 1], [2, 4, 1], [4, 1, 800], [1, 3, 1], [3, 5, 1], [5, 6, 900]]), a: 0, b: 5, minutes: 6 } },
    { name: 'A road that nobody needs', in: { table: tableOf(5, [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]]), a: 3, b: 1, minutes: 1000 } },
    { name: 'From the end of a chain to its middle', in: { table: tableOf(5, [[4, 2, 6], [2, 0, 5], [0, 3, 5], [3, 1, 6]]), a: 1, b: 2, minutes: 2 } },
    { name: 'Only two towns, far apart', in: { table: [[0, 100000], [100000, 0]], a: 0, b: 1, minutes: 1 } },
  ],
  large: [50, 200],
  random(r, n = r.int(2, 6)) {
    const big = n > 7, roads = [], names = r.shuffle(towns(n))
    for (let i = 1; i < n; i++) roads.push([names[i], names[big ? r.int(Math.max(0, i - 4), i - 1) : r.int(0, i - 1)], r.int(1, big ? 90 : 9)])
    for (let t = 0; t < (big ? n : 2); t++) { const x = r.int(0, n - 1), y = r.int(0, n - 1); if (x !== y) roads.push([x, y, r.int(5, big ? 400 : 15)]) }
    const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n
    return { table: tableOf(n, roads), a, b, minutes: r.int(1, big ? 60 : 9) }
  },
  // A long chain whose ends are joined by the new road
  worst: (n) => ({ table: towns(n).map((i) => towns(n).map((j) => 3 * Math.abs(i - j))), a: 0, b: n - 1, minutes: 1 }),

  approaches: [
    {
      id: 'fill-it-anew',
      name: 'Fill the whole table anew',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Each of the n towns is allowed as a stop once, and each time all n · n numbers are looked at again.',
      idea: [
        'Write the new road into the table, if it is quicker than the drive that stands there. Then work out all quickest drives as if nothing was known: treat every number of the table as a road.',
        'Allow the towns as stops one after the other. When town `k` is allowed, ask for each pair of towns whether it is quicker to drive to `k` first and from there to the goal.',
      ],
      right: 'Every old number stands for a real drive, so treating it as a road brings in nothing that is too quick. And every drive over old roads and the new one is a chain of such numbers. Allowing all towns as stops finds the quickest chain for each pair, so the new numbers are right.',
      use: 'When you have the three loops at hand and the table is small, or if a lot of new roads open at the same time: all of them can be written in first.',
      views: { map: { type: 'graph', label: 'orange: the new road, or the stop allowed now' }, table: { type: 'grid', label: 'quickest drives so far' } },
      *steps({ table, a, b, minutes }) {
        const n = table.length, next = copy(table), changed = []
        const draw = (at, say, vars, more, tone) => ({ at, say, vars, map: map(table, a, b, minutes, more), table: grid(next, tone) })
        yield draw('begin', `Wanted is the table with the new road from ${a} to ${b}, which takes ${minutes}. Copy the old one, so that every number in it counts as a road.`, {}, { paths: { now: [[a, b]] }, tone: { now: [a, b] } }, {})
        const quicker = minutes < next[a][b], before = next[a][b]
        if (quicker) { next[a][b] = next[b][a] = minutes; changed.push([a, b], [b, a]) }
        yield draw(quicker ? ['road', 'write'] : 'road', quicker ? `From ${a} to ${b} it took ${before} so far. The new road is quicker, so write ${minutes} in both directions.` : `From ${a} to ${b} it takes ${before} already. The new road is not quicker, so the number stays.`, {}, { paths: { now: [[a, b]] }, tone: { now: [a, b] } }, { [quicker ? 'good' : 'kept']: [[a, b], [b, a]] })
        for (let k = 0; k < n; k++) {
          const better = []
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (next[i][k] + next[k][j] < next[i][j]) { next[i][j] = next[i][k] + next[k][j]; better.push([i, j]) }
          const one = better.find(([i, j]) => i < j)
          yield draw(one ? ['stop', 'shorter'] : 'stop', one ? `Allow ${k} as a stop. ${better.length / 2 === 1 ? 'One pair gets quicker,' : `${better.length / 2} pairs get quicker, such as`} ${one[0]} to ${one[1]}: ${next[one[0]][k]} + ${next[k][one[1]]} = ${next[one[0]][one[1]]} over ${k}.` : `Allow ${k} as a stop. All ${n * n} numbers are looked at, and none gets smaller over ${k}.`, { k }, { tone: { now: [k], ...(one ? { pair: one } : {}) } }, { good: changed.filter(([i, j]) => !better.some(([p, q]) => p === i && q === j)), pair: better })
          changed.push(...better)
        }
        yield draw('end', changed.length ? 'All towns had their turn as a stop. Green are the numbers that have changed. The table is right again.' : 'All towns had their turn as a stop, and no number has changed. The old table stays.', {}, { paths: { now: [[a, b]] } }, { good: changed })
        return next
      },
      code: {
        python: `
def with_new_road(table, a, b, minutes):
    n = len(table)
    new = [row[:] for row in table]                #@ begin
    if minutes < new[a][b]:                        #@ road
        new[a][b] = new[b][a] = minutes            #@ write

    for k in range(n):                             #@ stop
        onward = new[k]
        for i in range(n):                         #@ stop
            first, row = new[i][k], new[i]
            for j in range(n):                     #@ stop
                if first + onward[j] < row[j]:     #@ stop
                    row[j] = first + onward[j]     #@ shorter
    return new                                     #@ end
`,
        js: `
function withNewRoad(table, a, b, minutes) {
  const n = table.length;
  const next = table.map((row) => [...row]);         //@ begin
  if (minutes < next[a][b]) {                        //@ road
    next[a][b] = minutes;                            //@ write
    next[b][a] = minutes;                            //@ write
  }

  for (let k = 0; k < n; k++) {                      //@ stop
    for (let i = 0; i < n; i++) {                    //@ stop
      for (let j = 0; j < n; j++) {                  //@ stop
        next[i][j] = Math.min(next[i][j], next[i][k] + next[k][j]);   //@ stop shorter
      }
    }
  }
  return next;                                       //@ end
}
`,
        java: `
class Solution {
  static int[][] withNewRoad(int[][] table, int a, int b, int minutes) {
    int n = table.length;
    int[][] next = new int[n][];
    for (int i = 0; i < n; i++) next[i] = table[i].clone();   //@ begin
    if (minutes < next[a][b]) {                      //@ road
      next[a][b] = minutes;                          //@ write
      next[b][a] = minutes;                          //@ write
    }

    for (int k = 0; k < n; k++) {                    //@ stop
      for (int i = 0; i < n; i++) {                  //@ stop
        for (int j = 0; j < n; j++) {                //@ stop
          next[i][j] = Math.min(next[i][j], next[i][k] + next[k][j]);   //@ stop shorter
        }
      }
    }
    return next;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Table = vector<vector<int>>;

Table withNewRoad(const Table& table, int a, int b, int minutes) {
  int n = table.size();
  Table next = table;                                //@ begin
  if (minutes < next[a][b]) {                        //@ road
    next[a][b] = minutes;                            //@ write
    next[b][a] = minutes;                            //@ write
  }

  for (int k = 0; k < n; k++) {                      //@ stop
    for (int i = 0; i < n; i++) {                    //@ stop
      for (int j = 0; j < n; j++) {                  //@ stop
        next[i][j] = min(next[i][j], next[i][k] + next[k][j]);   //@ stop shorter
      }
    }
  }
  return next;                                       //@ end
}
`,
      },
    },
    {
      id: 'ask-each-pair',
      name: 'Does the new road help this pair?',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'For each of the n · n pairs, three numbers are compared: the old one and one for each direction of the road.',
      idea: [
        'Take a pair of towns, from `i` to `j`. The quickest drive either leaves the new road alone, then the old number is right. Or it uses the road once, from `a` to `b` or from `b` to `a`.',
        'If it goes from `a` to `b`, the drive has three parts: from `i` to `a`, over the new road, and from `b` to `j`. The first and the last part use old roads only, so both stand in the old table. The same holds for the other direction. Take the smallest of the three numbers.',
      ],
      right: 'No quickest drive uses the new road twice. It would come to the same end of the road a second time, and everything in between could be left out. So there are only these three kinds of drives, and for each kind the old table gives the best time. The smallest of them is the answer for the pair, no matter what happens to the other pairs.',
      use: 'Whenever single roads are added to a finished table. If roads are added one by one, do it once for each. For a road that is closed it does not work.',
      views: { map: { type: 'graph', label: 'green: the quickest drive for this pair' }, table: { type: 'grid', label: 'the new table, violet: this pair is done' } },
      *steps({ table, a, b, minutes }) {
        const n = table.length, next = copy(table), roads = roadsIn(table), done = [], changed = []
        const draw = (at, say, vars, more, tone) => ({ at, say, vars, map: map(table, a, b, minutes, more), table: grid(next, tone) })
        yield draw('begin', `Wanted is the table with the new road from ${a} to ${b}, which takes ${minutes}. For each pair ask: does the road help, in one direction or the other?`, {}, { paths: { now: [[a, b]] }, tone: { now: [a, b] } }, {})
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const old = table[i][j], there = table[i][a] + minutes + table[b][j], back = table[i][b] + minutes + table[a][j]
          const [first, last, over] = there <= back ? [a, b, there] : [b, a, back], helps = over < old
          const way = helps ? [...wayIn(table, roads, i, first), ...wayIn(table, roads, last, j)] : wayIn(table, roads, i, j)
          if (helps) { next[i][j] = next[j][i] = over; changed.push([i, j], [j, i]) }
          const parts = `${table[i][first]} + ${minutes} + ${table[last][j]} = ${over}`, verdict = over < old ? `quicker, so write ${over} in both directions` : `${over === old ? 'the same' : 'more than before'}, so the old number stays`
          const now = [[i, j], [j, i]], isNow = ([p, q]) => (p === i && q === j) || (p === j && q === i)
          yield draw(helps ? ['pair', 'better'] : 'pair', !done.length
            ? `From ${i} to ${j}: ${old} so far. With the road: ${table[i][first]} from ${i} to ${first}, ${minutes} on the road, ${table[last][j]} from ${last} to ${j}. Together ${over}: ${verdict}.`
            : helps
            ? `From ${i} to ${j}: ${old} so far. Over the new road from ${first} to ${last}: ${parts}. That is quicker, so write ${over} in both directions.`
            : `From ${i} to ${j}: ${old} so far. Over the new road it is ${there === back ? '' : 'at best '}${parts}, ${over === old ? 'the same' : 'more than that'}. The old number stays.`,
          { i, j }, { paths: { good: pairs(way) }, tone: { good: way } }, { now, good: changed.filter((c) => !isNow(c)), kept: done.filter((c) => !changed.some(([p, q]) => p === c[0] && q === c[1])) })
          done.push(...now)
        }
        yield draw('end', changed.length ? `Every pair has been asked once. ${changed.length / 2 === 1 ? 'One pair is' : `${changed.length / 2} pairs are`} quicker now, and the others have kept their number.` : 'Every pair has been asked once. The new road helps nobody, so the table stays as it was.', {}, { paths: { now: [[a, b]] } }, { good: changed })
        return next
      },
      code: {
        python: `
def with_new_road(table, a, b, minutes):
    n = len(table)
    new = [row[:] for row in table]                #@ begin
    for i in range(n):                             #@ pair
        for j in range(i + 1, n):                  #@ pair
            there = table[i][a] + minutes + table[b][j]   #@ pair
            back = table[i][b] + minutes + table[a][j]    #@ pair
            best = min(table[i][j], there, back)   #@ pair
            new[i][j] = new[j][i] = best           #@ better
    return new                                     #@ end
`,
        js: `
function withNewRoad(table, a, b, minutes) {
  const n = table.length;
  const next = table.map((row) => [...row]);         //@ begin
  for (let i = 0; i < n; i++) {                      //@ pair
    for (let j = i + 1; j < n; j++) {                //@ pair
      const there = table[i][a] + minutes + table[b][j];   //@ pair
      const back = table[i][b] + minutes + table[a][j];    //@ pair
      const best = Math.min(table[i][j], there, back);     //@ pair
      next[i][j] = best;                             //@ better
      next[j][i] = best;                             //@ better
    }
  }
  return next;                                       //@ end
}
`,
        java: `
class Solution {
  static int[][] withNewRoad(int[][] table, int a, int b, int minutes) {
    int n = table.length;
    int[][] next = new int[n][n];                    //@ begin
    for (int i = 0; i < n; i++) {                    //@ pair
      for (int j = i + 1; j < n; j++) {              //@ pair
        int there = table[i][a] + minutes + table[b][j];   //@ pair
        int back = table[i][b] + minutes + table[a][j];    //@ pair
        int best = Math.min(table[i][j], Math.min(there, back));   //@ pair
        next[i][j] = best;                           //@ better
        next[j][i] = best;                           //@ better
      }
    }
    return next;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Table = vector<vector<int>>;

Table withNewRoad(const Table& table, int a, int b, int minutes) {
  int n = table.size();
  Table next = table;                                //@ begin
  for (int i = 0; i < n; i++) {                      //@ pair
    for (int j = i + 1; j < n; j++) {                //@ pair
      int there = table[i][a] + minutes + table[b][j];   //@ pair
      int back = table[i][b] + minutes + table[a][j];    //@ pair
      int best = min({table[i][j], there, back});    //@ pair
      next[i][j] = best;                             //@ better
      next[j][i] = best;                             //@ better
    }
  }
  return next;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Changes only the pair of the new road',
      js: `
function withNewRoad(table, a, b, minutes) {
  const next = table.map((row) => [...row]);
  next[a][b] = next[b][a] = Math.min(table[a][b], minutes);
  return next;
}
`,
    },
    {
      name: 'Takes the road in one direction only',
      js: `
function withNewRoad(table, a, b, minutes) {
  const n = table.length, next = table.map((row) => [...row]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    next[i][j] = next[j][i] = Math.min(table[i][j], table[i][a] + minutes + table[b][j]);
  }
  return next;
}
`,
    },
    {
      name: 'Writes the road in without comparing',
      js: `
function withNewRoad(table, a, b, minutes) {
  const n = table.length, next = table.map((row) => [...row]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    next[i][j] = Math.min(table[i][j], table[i][a] + minutes + table[b][j], table[i][b] + minutes + table[a][j]);
  }
  next[a][b] = next[b][a] = minutes;
  return next;
}
`,
    },
    {
      name: 'Updates only the rows of both ends',
      js: `
function withNewRoad(table, a, b, minutes) {
  const n = table.length, next = table.map((row) => [...row]);
  for (let j = 0; j < n; j++) {
    next[a][j] = next[j][a] = Math.min(table[a][j], minutes + table[b][j]);
    next[b][j] = next[j][b] = Math.min(table[b][j], minutes + table[a][j]);
  }
  return next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing one number only', text: 'The road joins `a` and `b`, but others use it too. Everybody who lives behind `a` and wants to go behind `b` may have a quicker drive now.', wrong: 'Changes only the pair of the new road', shows: { table: [[0, 6, 7], [6, 0, 1], [7, 1, 0]], a: 0, b: 1, minutes: 2 } },
    { title: 'Forgetting one direction', text: 'For one pair it is best to drive the road from `a` to `b`, for another one from `b` to `a`. Compare both with the old number.', wrong: 'Takes the road in one direction only', shows: { table: [[0, 6, 7], [6, 0, 1], [7, 1, 0]], a: 1, b: 0, minutes: 2 } },
    { title: 'Trusting that new is better', text: 'A new road can be slower than the drive over other towns. Then the old number has to stay, also for the pair `a` and `b` itself.', wrong: 'Writes the road in without comparing', shows: { table: [[0, 2, 5], [2, 0, 3], [5, 3, 0]], a: 0, b: 2, minutes: 8 } },
    { title: 'Stopping after the two rows', text: 'Bringing the rows of `a` and `b` up to date is only half of the work. Pairs for which neither town is an end of the road can use it in the middle of their drive.', wrong: 'Updates only the rows of both ends', shows: { table: [[0, 1, 9, 10], [1, 0, 8, 9], [9, 8, 0, 1], [10, 9, 1, 0]], a: 1, b: 2, minutes: 3 } },
  ],
  questions: [
    { q: 'What if a road is closed?', a: 'Then the old table does not help enough. For a pair that used the road it tells nothing about the second best drive. You need the list of the other roads and have to work out those pairs anew.' },
    { q: 'Do I need the copy, or can I change the table in place?', a: 'In place works too. A number that has become smaller already is a real drive with the new road, so adding it up can never give less than the true minimum. With a copy it is easier to see that the answer is right.' },
    { q: 'Can I tell early that nothing will change?', a: 'Yes, by one comparison. If the road is not quicker than the old drive from `a` to `b`, any drive over it could take that old drive instead. Then the table stays as it is.' },
    { q: 'What if the road leads in one direction only?', a: 'Then leave out the second sum, go through all pairs in both orders and write each result only into row `i`, column `j`. The way there and the way back are different numbers.' },
    { q: 'How does this lead to the three loops of the first solution?', a: 'There a town is added and not a road: for each pair you ask whether the new town helps as a stop. It is the same thought, done n times.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'towns-with-few-neighbours-in-reach', 'route-behind-the-table'],
}
