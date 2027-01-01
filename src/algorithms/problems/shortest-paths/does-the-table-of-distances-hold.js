const places = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const both = (cells) => cells.flatMap(([i, j]) => [[i, j], [j, i]])
const grid = (rows, n, tone = {}) => ({ rows: rows.map((r) => [...r]), top: places(n), left: places(n), tone })
// The direct walk below, the detour over k above it
const corner = (table, i, j, k, look) => ({
  nodes: k === null ? [i, j] : [i, j, k],
  edges: [[0, 1, table[i][j]], ...(k === null ? [] : [[0, 2, table[i][k]], [2, 1, table[k][j]]])],
  pos: [[0, 1], [2, 1], [1, 0]].slice(0, k === null ? 2 : 3),
  tone: { pair: [0, 1], ...(k === null ? {} : { now: [2] }) },
  paths: { [look]: k !== null && look === 'bad' ? [[0, 2], [2, 1]] : [[0, 1]] },
})
// A right table for given paths [place, place, minutes] that connect all places
function tableOf(n, paths) {
  const far = places(n).map((i) => places(n).map((j) => (i === j ? 0 : Infinity)))
  for (const [a, b, m] of paths) if (m < far[a][b]) far[a][b] = far[b][a] = m
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (i !== k) for (let j = 0; j < n; j++) if (far[i][k] + far[k][j] < far[i][j]) far[i][j] = far[i][k] + far[k][j]
  return far
}
const put = (table, ...changes) => { for (const [i, j, x] of changes) table[i][j] = x; return table }

export default {
  rank: 315,
  title: 'Can this table of distances be right',
  known: ['Floyd-Warshall algorithm', 'triangle inequality'],
  also: ['check a distance matrix', 'is the matrix a metric'],
  level: 'easy',
  sections: ['matrices'],
  tags: ['matrix', 'shortest path', 'graph'],
  topics: ['floyd-warshall', 'graphs', 'dijkstra-bellman'],
  about: 'A zoo wants to print a table with the walking minutes between its animals. Find out whether the numbers can be right at all.',

  task: [
    'A zoo wants to print a leaflet with a `table`. Row `i`, column `j` is meant to tell how many minutes the shortest walk from place `i` to place `j` takes. Somebody has typed it in by hand, so there may be mistakes. All paths in the zoo can be walked in both directions, at the same pace.',
    'You have no map of the zoo. Return whether the table can be right, that is, whether there could be a zoo with exactly these shortest walks. From a place to itself it takes 0 minutes.',
  ],
  call: {
    name: 'couldBeRight',
    takes: { table: { type: 'int[][]', label: 'Table of minutes', min: 0, max: 1000, least: 1, upTo: 100, most: 7 } },
    gives: 'bool',
    valid({ table }) {
      const n = table.length
      if (table.some((row) => row.length !== n)) return `The table has ${n} rows, so each row needs ${n} numbers.`
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && table[i][j] < 1) return `Between two different places such as ${i} and ${j} it takes at least 1 minute.`
    },
  },
  examples: [
    { in: { table: [[0, 4, 7, 7, 5], [4, 0, 3, 9, 9], [7, 3, 0, 6, 12], [7, 9, 6, 0, 2], [5, 9, 12, 2, 0]] }, out: false, why: 'From 2 to 4 the table says 12. But from 2 to 3 it takes 6 and from 3 to 4 only 2, so there is a walk of 8 minutes. Then 12 cannot be the shortest.' },
    { in: { table: [[0, 2, 5], [2, 0, 3], [5, 3, 0]] }, out: true, why: 'From 0 to 2 it takes 5 minutes, and over 1 it is 2 + 3 = 5 as well. That fits: a detour may be as long as the shortest walk, but not shorter.' },
    { in: { table: [[0, 6, 8], [6, 0, 5], [8, 4, 0]] }, out: false, why: 'From 1 to 2 it is 5 minutes, back from 2 to 1 it is 4. But every path can be walked in both directions, so both numbers have to be the same.' },
  ],
  limits: [
    { is: '1 to 100 places', so: 'There are 4,950 pairs of different places, with up to 98 places in between for each. That makes less than half a million sums.' },
    { is: 'Each number is 0 to 1,000, and 0 only from a place to itself', met: ({ table }) => table.some((row) => row.some((x) => x === 1000)), so: 'Nothing is promised beyond that. The diagonal may hold a wrong number, and the two halves of the table may differ.' },
  ],
  hints: [
    'Some mistakes can be seen at once. What do you know about the numbers on the diagonal, and about the two numbers for the same pair of places?',
    'Suppose the walk from `i` to `j` is said to take 20 minutes. Which two other numbers of the table could show that this is too much?',
  ],
  asks: {
    views: { corner: { type: 'graph', label: 'below: the direct walk, above: a detour' }, table: { type: 'grid', label: 'minutes from the row to the column' } },
    *steps({ table }) {
      const n = table.length
      const draw = (say, corners, tone) => ({ say, corner: corners, table: grid(table, n, tone) })
      yield draw('Five places in the zoo and the minutes between them. Wanted: could these be the shortest walks, or is there a contradiction?', corner(table, 0, 1, null, 'pair'), {})
      yield draw('From a place to itself it takes 0 minutes. The diagonal is fine.', corner(table, 0, 1, null, 'pair'), { good: places(n).map((i) => [i, i]) })
      yield draw('From 0 to 1 it takes 4 minutes, from 1 to 0 as well. All other pairs also have the same number in both directions.', corner(table, 0, 1, null, 'pair'), { good: both([[0, 1]]) })
      yield draw('From 0 to 2 it takes 7. Over 1 it is 4 + 3 = 7, just as long. That is no contradiction.', corner(table, 0, 2, 1, 'good'), { now: both([[0, 2]]), pair: [[0, 1], [1, 2]] })
      yield draw('From 2 to 4 the table says 12. But over 3 it is only 6 + 2 = 8. Whoever goes that way is faster than the shortest walk.', corner(table, 2, 4, 3, 'bad'), { bad: both([[2, 4]]), pair: [[2, 3], [3, 4]] })
      yield draw('At least one of these three numbers must be wrong. The table cannot be right, the answer is false.', corner(table, 2, 4, 3, 'bad'), { bad: [[2, 4], [2, 3], [3, 4]] })
    },
  },
  cases: [
    { name: 'One place', in: { table: [[0]] } },
    { name: 'One place, but 3 minutes to itself', in: { table: [[3]] } },
    { name: 'A wrong number on the diagonal', in: { table: [[0, 5, 5], [5, 0, 5], [5, 5, 2]] } },
    { name: 'Different there and back', in: { table: [[0, 9, 7, 8], [9, 0, 8, 7], [7, 8, 0, 9], [8, 7, 6, 0]] } },
    { name: 'Two places that do not agree', in: { table: [[0, 1000], [999, 0]] } },
    { name: 'The detour goes over the last place', in: { table: [[0, 9, 4, 2], [9, 0, 8, 3], [4, 8, 0, 5], [2, 3, 5, 0]] } },
    { name: 'The detour goes over the first place', in: { table: [[0, 1, 6, 3], [1, 0, 7, 9], [6, 7, 0, 9], [3, 9, 9, 0]] } },
    { name: 'A single path from end to end', in: { table: tableOf(6, [[0, 1, 2], [1, 2, 4], [2, 3, 1], [3, 4, 5], [4, 5, 3]]) } },
    { name: 'One minute too much in a large round', in: { table: put(tableOf(7, [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 5, 3], [5, 6, 3], [6, 0, 3]]), [5, 1, 10], [1, 5, 10]) } },
    { name: 'All places equally far apart', in: { table: places(5).map((i) => places(5).map((j) => (i === j ? 0 : 1000))) } },
  ],
  large: [40, 100],
  random(r, n = r.int(2, 6)) {
    const big = n > 7, paths = [], names = r.shuffle(places(n))
    for (let i = 1; i < n; i++) paths.push([names[i], names[r.int(big ? Math.max(0, i - 6) : 0, i - 1)], r.int(1, big ? 20 : 9)])
    for (let t = 0; t < (big ? n : 3); t++) { const x = r.int(0, n - 1), y = r.int(0, n - 1); if (x !== y) paths.push([x, y, r.int(3, big ? 90 : 12)]) }
    const table = tableOf(n, paths), i = r.int(0, n - 1), j = (i + r.int(1, n - 1)) % n, x = Math.min(1000, table[i][j] + r.int(1, 5))
    const kind = r.int(1, 8)
    // Half of the tables stay right. The others get one mistake: too much in both directions or in one, or on the diagonal
    return { table: kind <= 4 ? table : kind <= 6 ? put(table, [i, j, x], [j, i, x]) : kind === 7 ? put(table, [i, j, x]) : put(table, [i, i, r.int(1, 9)]) }
  },
  // The first half of the places is in order. In the second half a chain of short walks lies under far too large numbers
  worst: (n) => ({ table: places(n).map((i) => places(n).map((j) => (i === j ? 0 : Math.min(i, j) >= n / 2 && Math.abs(i - j) === 1 ? 1 : Math.max(2, Math.min(n, 1000))))) }),

  approaches: [
    {
      id: 'work-it-out-anew',
      name: 'Work out a second table and compare',
      time: 'O(n⁴)', space: 'O(n²)',
      cost: 'For each of the n starts there are up to n rounds, and each round looks at all n · n numbers.',
      idea: [
        'Take each number as a path in the zoo. As paths can be walked both ways, the smaller one of the two numbers for a pair counts. Then work out the shortest walks in this zoo yourself.',
        'For that take each place as the start. Write 0 there, and go through all paths again and again: is it shorter to go to `a` first and then from `a` to `b`? When a round changes nothing, the row for this start is done. In the end compare your table with the given one.',
      ],
      right: 'If the table is right, no chain of its numbers can be shorter than the direct one, so your table comes out the same. If your table is the same, then the zoo in which every pair has its own path of that length has exactly these shortest walks. So the given one can be right.',
      use: 'When you want to see for which pairs the table itself allows a shorter walk, and how long that walk is. For a plain yes or no it does far too much.',
      views: { map: { type: 'graph', label: 'the shortest walks from the start' }, mine: { type: 'grid', label: 'worked out anew' }, table: { type: 'grid', label: 'the given table' } },
      *steps({ table }) {
        const n = table.length, mine = places(n).map(() => Array(n).fill(Infinity)), first = String(table) === '0,4,7,7,5,4,0,3,9,9,7,3,0,6,12,7,9,6,0,2,5,9,12,2,0'
        const link = (a, b) => Math.min(table[a][b], table[b][a]), shown = () => mine.map((row) => row.map((x) => (x === Infinity ? '' : x)))
        const draw = (at, say, vars, from, tone, mineTone, tableTone = {}, direct = []) => ({
          at, say, vars,
          map: { nodes: places(n), edges: from.flatMap((x, y) => (x === null ? [] : [[x, y, link(x, y)]])).concat(first ? direct : []), ...(first ? { pos: [[0, 0.7], [0.7, 0], [1.9, 0], [2.6, 0.7], [1.3, 1.3]] } : {}), ...tone },
          mine: grid(shown(), n, mineTone), table: grid(table, n, tableTone),
        })
        const none = Array(n).fill(null)
        yield draw('begin', 'Wanted is whether the table can be right. Take its numbers as paths, work out the shortest walks anew, and compare.', {}, none, {}, {})
        for (let start = 0; start < n; start++) {
          const far = mine[start], from = Array(n).fill(null), better = []
          far[start] = 0
          for (let changed = true; changed;) {
            changed = false
            for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (far[a] + link(a, b) < far[b]) {
              if (far[b] < Infinity) better.push([a, b, far[b], far[a], far[a] + link(a, b)])
              far[b] = far[a] + link(a, b)
              from[b] = a
              changed = true
            }
          }
          const shorter = better.filter(([a, b]) => from[b] === a).at(-1)
          yield draw(n > 1 ? ['start', 'better'] : 'start', `Start at ${start}. ${shorter ? `To ${shorter[1]} the direct path has ${link(start, shorter[1])}, but over ${shorter[0]} it is ${far[shorter[0]]} + ${link(shorter[0], shorter[1])} = ${far[shorter[1]]}. The smaller number counts.` : n === 1 ? 'There is no other place, so the row is done.' : 'No walk over other places is shorter than the direct path, so the row is done.'}`, { start }, from, { tone: { now: [start], ...(shorter ? { good: [shorter[1]] } : {}) }, ...(first ? { notes: [...far] } : {}), paths: shorter ? { good: [[start, shorter[0]], [shorter[0], shorter[1]]].filter(([a, b]) => from[b] === a) } : {} }, { now: places(n).map((j) => [start, j]).filter(([, j]) => !shorter || j !== shorter[1]), ...(shorter ? { good: [[start, shorter[1]]] } : {}) }, {}, shorter ? [[start, shorter[1], link(start, shorter[1])]] : [])
        }
        const wrong = places(n).flatMap((i) => places(n).map((j) => [i, j])).filter(([i, j]) => mine[i][j] !== table[i][j])
        yield draw('compare', wrong.length ? `Compare both tables. From ${wrong[0][0]} to ${wrong[0][1]} it should be ${mine[wrong[0][0]][wrong[0][1]]}, but the given table says ${table[wrong[0][0]][wrong[0][1]]}. It cannot be right: false.` : 'Compare both tables. They hold the same numbers everywhere, so the given table can be right. The answer is true.', {}, none, {}, wrong.length ? { good: wrong } : { good: places(n).map((i) => [i, i]) }, wrong.length ? { bad: wrong } : { good: places(n).map((i) => [i, i]) })
        return !wrong.length
      },
      code: {
        python: `
def could_be_right(table):
    n = len(table)
    mine = []                                      #@ begin
    for start in range(n):                         #@ start
        far = [float("inf")] * n
        far[start] = 0                             #@ start
        changed = True
        while changed:
            changed = False
            for a in range(n):
                here = far[a]
                for b in range(n):
                    if here + table[a][b] < far[b]:    #@ better
                        far[b] = here + table[a][b]    #@ better
                        changed = True
                    if here + table[b][a] < far[b]:    #@ better
                        far[b] = here + table[b][a]    #@ better
                        changed = True
        mine.append(far)
    return mine == table                           #@ compare
`,
        js: `
function couldBeRight(table) {
  const n = table.length;
  const mine = [];                                   //@ begin
  for (let start = 0; start < n; start++) {          //@ start
    const far = Array(n).fill(Infinity);
    far[start] = 0;                                  //@ start
    let changed = true;
    while (changed) {
      changed = false;
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const path = Math.min(table[a][b], table[b][a]);   // walked both ways
          if (far[a] + path < far[b]) {              //@ better
            far[b] = far[a] + path;                  //@ better
            changed = true;
          }
        }
      }
    }
    mine.push(far);
  }
  return mine.every((row, i) => row.every((x, j) => x === table[i][j]));   //@ compare
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean couldBeRight(int[][] table) {
    int n = table.length;
    int[][] mine = new int[n][n];                    //@ begin
    for (int start = 0; start < n; start++) {        //@ start
      int[] far = mine[start];
      Arrays.fill(far, 1_000_000);                   // longer than any walk
      far[start] = 0;                                //@ start
      boolean changed = true;
      while (changed) {
        changed = false;
        for (int a = 0; a < n; a++) {
          for (int b = 0; b < n; b++) {
            int path = Math.min(table[a][b], table[b][a]);   // walked both ways
            if (far[a] + path < far[b]) {            //@ better
              far[b] = far[a] + path;                //@ better
              changed = true;
            }
          }
        }
      }
    }
    return Arrays.deepEquals(mine, table);           //@ compare
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool couldBeRight(const vector<vector<int>>& table) {
  int n = table.size();
  vector<vector<int>> mine;                          //@ begin
  for (int start = 0; start < n; start++) {          //@ start
    vector<int> far(n, 1'000'000);                   // longer than any walk
    far[start] = 0;                                  //@ start
    bool changed = true;
    while (changed) {
      changed = false;
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          int path = min(table[a][b], table[b][a]);  // walked both ways
          if (far[a] + path < far[b]) {              //@ better
            far[b] = far[a] + path;                  //@ better
            changed = true;
          }
        }
      }
    }
    mine.push_back(far);
  }
  return mine == table;                              //@ compare
}
`,
      },
    },
    {
      id: 'one-place-between',
      name: 'Look for a detour that is shorter',
      time: 'O(n³)', space: 'O(1)',
      cost: 'For each of the n · (n - 1) / 2 pairs, each of the n places is tried once as a stop in between.',
      idea: [
        'Check three rules. On the diagonal there are only zeros. For each pair the number is the same in both directions. And no detour is shorter than the direct walk: for each pair `i` and `j` and each place `k`, the minutes from `i` to `k` and from `k` to `j` together must not be less than those from `i` to `j`.',
        'As soon as one rule is broken, the answer is false. If you get through to the end, it is true.',
      ],
      right: [
        'If a rule is broken, the table is wrong for certain: a place is 0 minutes from itself, the way back is as long as the way there, and with a shorter detour the direct number is not the shortest walk.',
        'If all rules hold, imagine a zoo with a path of its own for each pair, exactly as long as the table says. A walk over several places can be shortened step by step: replace two paths in a row by the direct one, which is not longer. In the end only the direct path is left, so nothing is shorter than that, and the table is right for this zoo. This is why one place in between is enough.',
      ],
      use: 'Before you work with distances that others have typed in, measured or sent to you.',
      views: { corner: { type: 'graph', label: 'below: the direct walk, above: a detour' }, table: { type: 'grid', label: 'minutes from the row to the column' } },
      *steps({ table }) {
        const n = table.length, all = places(n), done = []
        const draw = (at, say, vars, corners, tone) => ({ at, say, vars, corner: corners, table: grid(table, n, tone) })
        const blank = n > 1 ? corner(table, 0, 1, null, 'pair') : { nodes: [0], edges: [] }
        yield draw('begin', 'Wanted is a contradiction in the table. If there is none, the numbers can be right. Three rules have to hold.', {}, blank, {})
        for (const i of all) {
          if (table[i][i]) { yield draw(['zero', 'not-zero'], `From ${i} to itself the table says ${table[i][i]}. Standing still takes 0 minutes, so the table is wrong. The answer is false.`, { i }, blank, { bad: [[i, i]] }); return false }
          for (const j of all.slice(i + 1)) if (table[i][j] !== table[j][i]) { yield draw(['same', 'not-same'], `From ${i} to ${j} it is ${table[i][j]}, from ${j} to ${i} it is ${table[j][i]}. The same walk cannot have two lengths. The answer is false.`, { i, j }, corner(table, i, j, null, 'bad'), { bad: [[i, j], [j, i]] }); return false }
        }
        yield draw(['zero', 'same'], n > 1 ? 'The diagonal holds only zeros, and each pair has the same number in both directions. So from now on, one direction of each pair is enough.' : 'The only number is on the diagonal, and it is 0 as it should be.', {}, blank, { good: all.map((i) => [i, i]) })
        for (const i of all) for (const j of all.slice(i + 1)) {
          const rest = all.filter((k) => k !== i && k !== j), sum = (k) => table[i][k] + table[k][j]
          const short = rest.find((k) => sum(k) < table[i][j])
          if (!done.length) for (const k of rest) if (short === undefined || k < short) yield draw('detour', `From ${i} to ${j} the table says ${table[i][j]}. Over ${k} it is ${table[i][k]} + ${table[k][j]} = ${sum(k)}, ${sum(k) === table[i][j] ? 'just as long' : 'longer'}. No contradiction.`, { i, j, k }, corner(table, i, j, k, 'good'), { now: both([[i, j]]), pair: [[i, k], [k, j]] })
          if (short !== undefined) {
            yield draw(['detour', 'found'], `From ${i} to ${j} the table says ${table[i][j]}, but over ${short} it is only ${table[i][short]} + ${table[short][j]} = ${sum(short)}. So ${table[i][j]} is not the shortest. The answer is false.`, { i, j, k: short }, corner(table, i, j, short, 'bad'), { kept: both(done), bad: both([[i, j]]), pair: [[i, short], [short, j]] })
            return false
          }
          const best = rest.length ? rest.reduce((p, q) => (sum(q) < sum(p) ? q : p)) : null
          if (done.length || !rest.length) yield draw(best === null ? 'pair' : ['pair', 'detour'], best === null ? `From ${i} to ${j} the table says ${table[i][j]}. There is no other place, so no detour is possible.` : `From ${i} to ${j} the table says ${table[i][j]}. ${rest.length > 1 ? `The shortest of the ${rest.length} detours goes over ${best}` : `The only detour goes over ${best}`}: ${table[i][best]} + ${table[best][j]} = ${sum(best)}. ${sum(best) === table[i][j] ? 'Just as long, that is fine.' : rest.length > 1 ? 'Even that is not shorter.' : 'It is not shorter.'}`, { i, j }, corner(table, i, j, best, 'good'), { kept: both(done), now: both([[i, j]]), ...(best === null ? {} : { pair: [[i, best], [best, j]] }) })
          done.push([i, j])
        }
        yield draw('end', 'All rules hold for every pair, there is no contradiction. The table can be right, the answer is true.', {}, blank, { good: all.flatMap((i) => all.map((j) => [i, j])) })
        return true
      },
      code: {
        python: `
def could_be_right(table):
    n = len(table)                                 #@ begin
    for i in range(n):
        if table[i][i] != 0:                       #@ zero
            return False                           #@ not-zero
        for j in range(i + 1, n):
            if table[i][j] != table[j][i]:         #@ same
                return False                       #@ not-same

    for i in range(n):
        for j in range(i + 1, n):                  #@ pair
            for k in range(n):                     #@ detour
                if table[i][k] + table[k][j] < table[i][j]:   #@ detour
                    return False                   #@ found
    return True                                    #@ end
`,
        js: `
function couldBeRight(table) {
  const n = table.length;                            //@ begin
  for (let i = 0; i < n; i++) {
    if (table[i][i] !== 0) return false;             //@ zero not-zero
    for (let j = i + 1; j < n; j++) {
      if (table[i][j] !== table[j][i]) return false;   //@ same not-same
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {                //@ pair
      for (let k = 0; k < n; k++) {                  //@ detour
        if (table[i][k] + table[k][j] < table[i][j]) {   //@ detour
          return false;                              //@ found
        }
      }
    }
  }
  return true;                                       //@ end
}
`,
        java: `
class Solution {
  static boolean couldBeRight(int[][] table) {
    int n = table.length;                            //@ begin
    for (int i = 0; i < n; i++) {
      if (table[i][i] != 0) return false;            //@ zero not-zero
      for (int j = i + 1; j < n; j++) {
        if (table[i][j] != table[j][i]) return false;   //@ same not-same
      }
    }

    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {              //@ pair
        for (int k = 0; k < n; k++) {                //@ detour
          if (table[i][k] + table[k][j] < table[i][j]) {   //@ detour
            return false;                            //@ found
          }
        }
      }
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool couldBeRight(const vector<vector<int>>& table) {
  int n = table.size();                              //@ begin
  for (int i = 0; i < n; i++) {
    if (table[i][i] != 0) return false;              //@ zero not-zero
    for (int j = i + 1; j < n; j++) {
      if (table[i][j] != table[j][i]) return false;  //@ same not-same
    }
  }

  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {                //@ pair
      for (int k = 0; k < n; k++) {                  //@ detour
        if (table[i][k] + table[k][j] < table[i][j]) {   //@ detour
          return false;                              //@ found
        }
      }
    }
  }
  return true;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never looks at detours',
      js: `
function couldBeRight(table) {
  return table.every((row, i) => row[i] === 0 && row.every((x, j) => x === table[j][i]));
}
`,
    },
    {
      name: 'Does not compare there and back',
      js: `
function couldBeRight(table) {
  const n = table.length;
  for (let i = 0; i < n; i++) {
    if (table[i][i] !== 0) return false;
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (table[i][k] + table[k][j] < table[i][j]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Tries only places between the two numbers',
      js: `
function couldBeRight(table) {
  const n = table.length;
  for (let i = 0; i < n; i++) {
    if (table[i][i] !== 0) return false;
    for (let j = i + 1; j < n; j++) {
      if (table[i][j] !== table[j][i]) return false;
      for (let k = i + 1; k < j; k++) if (table[i][k] + table[k][j] < table[i][j]) return false;
    }
  }
  return true;
}
`,
    },
    {
      name: 'Refuses a detour that is just as long',
      js: `
function couldBeRight(table) {
  const n = table.length;
  for (let i = 0; i < n; i++) {
    if (table[i][i] !== 0) return false;
    for (let j = 0; j < n; j++) {
      if (table[i][j] !== table[j][i]) return false;
      for (let k = 0; k < n; k++) if (i !== j && k !== i && k !== j && table[i][k] + table[k][j] <= table[i][j]) return false;
    }
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at single numbers only', text: 'A table can be neat, with zeros on the diagonal and the same number in both directions, and still be wrong. A contradiction often shows only when three numbers are put together.', wrong: 'Never looks at detours', shows: { table: [[0, 1, 9], [1, 0, 1], [9, 1, 0]] } },
    { title: 'Forgetting the way back', text: 'All paths can be walked in both directions, so `table[i][j]` and `table[j][i]` belong to the same walk. The check for detours alone does not notice that they differ.', wrong: 'Does not compare there and back', shows: { table: [[0, 4], [5, 0]] } },
    { title: 'Trying only stops with a number in between', text: 'The numbers of the places say nothing about where they lie. For the pair 0 and 1, the stop may be 2. So let `k` run over all places.', wrong: 'Tries only places between the two numbers', shows: { table: [[0, 9, 2], [9, 0, 3], [2, 3, 0]] } },
    { title: 'Refusing equal lengths', text: 'If place 1 lies on the way from 0 to 2, both parts together are exactly as long as the whole walk. That is quite normal. Only a shorter detour is a contradiction.', wrong: 'Refuses a detour that is just as long', shows: { table: [[0, 3, 4], [3, 0, 1], [4, 1, 0]] } },
  ],
  questions: [
    { q: 'Do I have to check detours over two or more places?', a: 'No. If no single stop makes any walk shorter, more stops do not either: the first two parts can be replaced by the direct walk, which is not longer, then the next two, and so on.' },
    { q: 'Can I tell which number is wrong?', a: 'Not for certain. Either the direct number is too large, or one of the two others is too small. If the same number turns up in many contradictions, it is the first one to look at.' },
    { q: 'What happens for `k` equal to `i` or `j`?', a: 'Nothing. One part is then 0, from the diagonal, and the other one is the direct number itself. The sum is not less, so there is no need to leave these cases out.' },
    { q: 'What if there are one-way paths?', a: 'Then the two directions may differ and the second rule is dropped. The other two stay, and `j` has to run over all places, as each direction is checked on its own.' },
    { q: 'Is there a quicker way for very large tables?', a: 'None is known that needs clearly fewer steps for every table. But many wrong tables give themselves away early, because the search ends at the first contradiction.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'new-road-in-a-finished-table', 'who-can-reach-whom'],
}
