const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const doorsOf = (k) => (k === 1 ? '1 door' : `${k} doors`)
const FIRST = [[0, 1], [0, 2], [0, 3]]
// Hall 0 in the middle, a hall on the left, one on the right and one below
const spotsOf = (doors) => (JSON.stringify(doors) === JSON.stringify(FIRST) ? [[1, 0], [0, 0], [2, 0], [1, 0.55]] : undefined)
const has = (set, hall) => (set >> hall) % 2 === 1
const members = (n, set) => upTo(n).filter((hall) => has(set, hall))
const named = (n, set) => members(n, set).join(' ')
const nearOf = (n, doors) => { const near = upTo(n).map(() => []); for (const [a, b] of doors) { near[a].push(b); near[b].push(a) } return near }
const distances = (n, doors) => {
  const far = upTo(n).map((a) => upTo(n).map((b) => (a === b ? 0 : Infinity)))
  for (const [a, b] of doors) far[a][b] = far[b][a] = 1
  for (const c of upTo(n)) for (const a of upTo(n)) for (const b of upTo(n)) far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b])
  return far
}
// A shortest walk from a to b, without a itself
const walkTo = (near, far, a, b) => { const walk = []; for (let x = a; x !== b;) { x = near[x].find((y) => far[y][b] === far[x][b] - 1); walk.push(x) } return walk }
const walkOf = (near, far, order) => order.slice(1).reduce((walk, b, i) => [...walk, ...walkTo(near, far, order[i], b)], [order[0]])
const used = (doors, walk) => doors.filter(([a, b]) => walk.some((x, i) => i && ((walk[i - 1] === a && x === b) || (walk[i - 1] === b && x === a))))
const museum = (n, doors, tone = {}, walk = [], how = 'pair') => ({ nodes: upTo(n), edges: doors, pos: spotsOf(doors), tone, paths: { [how]: used(doors, walk) } })
const allDoors = (n) => ({ n, doors: upTo(n).flatMap((a) => upTo(a).map((b) => [a, b])) })

export default {
  rank: 446,
  title: 'Visit all points with few steps',
  known: ['breadth-first search over states', 'shortest walk through all nodes'],
  also: ['shortest path visiting all nodes', 'visit every room'],
  level: 'hard',
  sections: ['shortest-paths', 'dp-advanced'],
  tags: ['breadth-first search', 'bitmask', 'graph', 'dynamic programming'],
  topics: ['graph-traversal', 'graphs', 'queues'],
  about: 'The night watchman has to see every hall of the museum once. Where does he start, and how few doors does he have to go through?',

  task: [
    'A museum has `n` halls, numbered from 0 to `n - 1`. An entry `[a, b]` in `doors` says that a door joins the halls `a` and `b`. From each hall you can get to every other one, though often only through further halls.',
    'Every night the watchman has to be in each hall at least once. He may start in any hall and stop in any hall, and he may walk through the same hall and the same door as often as he likes.',
    'Return the smallest number of doors he has to go through. A door counts each time he uses it.',
  ],
  call: {
    name: 'fewestDoors',
    takes: {
      n: { type: 'int', label: 'Halls', min: 1, max: 12, most: 5 },
      doors: { type: 'int[][]', label: 'Doors between halls', min: 0, max: 11, least: 0, upTo: 66, most: 8 },
    },
    gives: 'int',
    valid({ n, doors }) {
      if (doors.some((x) => x.length !== 2)) return 'Each door needs two halls, such as [0, 3].'
      const off = doors.flat().find((x) => x >= n)
      if (off !== undefined) return `There is no hall ${off}. With ${n} halls the last one is ${n - 1}.`
      if (doors.some(([a, b]) => a === b)) return 'A door has to lead to another hall.'
      if (distances(n, doors)[0].includes(Infinity)) return 'It has to be possible to get from every hall to every other one.'
    },
  },
  examples: [
    { in: { n: 4, doors: FIRST }, out: 4, why: 'He starts in hall 1 and goes 1, 0, 2, 0, 3. If he started in hall 0, he would need 5 doors.' },
    { in: { n: 5, doors: [[0, 1], [0, 2], [0, 4], [1, 2], [1, 3]] }, out: 4, why: 'On the way 4, 0, 2, 1, 3 he comes through each hall just once. Five halls cannot be done with fewer than four doors.' },
    { in: { n: 5, doors: [[0, 1], [0, 2], [0, 3], [3, 4]] }, out: 5, why: 'One way is 1, 0, 2, 0, 3, 4. He goes through hall 0 twice and stops in hall 4, at the end of the longest corridor.' },
  ],
  limits: [
    { is: '1 to 12 halls', so: 'So few halls are a hint: the work may double with each hall more. There are 4,096 sets of halls, but 479,001,600 orders.', met: ({ n }) => n === 12 },
    { is: '0 to 66 doors', so: 'There may be a door between any two of the halls.', met: ({ doors }) => doors.length === 66 },
  ],
  hints: [
    'He may come back to a hall. When does it make sense to be in the same hall a second time, and when has he walked in a circle for nothing?',
    'It makes sense when he has seen something new in between. So what describes his situation: only the hall, or the hall and something else?',
    'Take each pair of a hall and the set of halls seen so far as a point of its own. One step leads from one such point to another. Now look for the nearest one with a full set.',
  ],
  asks: {
    views: { museum: { type: 'graph', label: 'halls and the doors between them' } },
    *steps({ n, doors }) {
      const draw = (say, tone, walk, how) => ({ say, museum: museum(n, doors, tone, walk, how) })
      yield draw('Four halls. All three doors lead into hall 0.')
      yield draw('The watchman starts in 0 and goes to 1. That is 1 door, and he has seen two halls.', { now: [1], kept: [0] }, [0, 1])
      yield draw('To get to 2 he has to go back through 0. That is allowed, but each door counts: 3 so far.', { now: [2], kept: [0, 1] }, [0, 1, 0, 2])
      yield draw('Back again and into 3: 5 doors. Now he has seen everything.', { now: [3], kept: [0, 1, 2] }, [0, 1, 0, 2, 0, 3])
      yield draw('He may start anywhere. From hall 1 he goes 1, 0, 2, 0, 3 and needs only 4 doors.', { good: [0, 1, 2, 3] }, [1, 0, 2, 0, 3], 'good')
      yield draw('With 3 doors he would have to see a new hall each time, and that is impossible here. Return 4.', { good: [0, 1, 2, 3] }, [1, 0, 2, 0, 3], 'good')
    },
  },
  cases: [
    { name: 'A single hall', in: { n: 1, doors: [] } },
    { name: 'Two halls', in: { n: 2, doors: [[1, 0]] } },
    { name: 'All halls in a row', in: { n: 6, doors: [[3, 1], [1, 5], [5, 0], [0, 4], [4, 2]] } },
    { name: 'Halls in a ring', in: { n: 5, doors: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] } },
    { name: 'Two middles with small rooms around', in: { n: 6, doors: [[0, 1], [0, 4], [0, 5], [1, 2], [1, 3]] } },
    { name: 'A short corridor and two long ones', in: { n: 6, doors: [[2, 0], [2, 1], [1, 3], [2, 4], [4, 5]] } },
    { name: 'A triangle with a hall at each corner', in: { n: 6, doors: [[0, 1], [1, 2], [2, 0], [0, 3], [1, 4], [2, 5]] } },
    { name: 'A door between any two', in: allDoors(5) },
  ],
  large: [9, 12],
  random(r, n) {
    const size = n || r.int(2, 5), order = r.shuffle(upTo(size)), doors = [], seen = new Set()
    const add = (a, b) => { const key = [a, b].sort((x, y) => x - y).join(); if (a !== b && !seen.has(key)) { seen.add(key); doors.push(r.chance(0.5) ? [a, b] : [b, a]) } }
    for (let i = 1; i < size; i++) add(order[i], order[r.int(Math.max(0, i - 3), i - 1)])
    for (let k = r.int(0, Math.ceil(size / 3)); k > 0; k--) add(r.int(0, size - 1), r.int(0, size - 1))
    return { n: size, doors: r.shuffle(doors) }
  },
  worst: (n) => allDoors(Math.max(1, Math.min(12, n))),

  approaches: [
    {
      id: 'every-order-of-the-halls',
      name: 'Try every order of the halls',
      time: 'O(n · n!)', space: 'O(n²)',
      cost: 'There are n choices for the first hall, n - 1 for the next, and so on. With 12 halls that makes almost 480 million orders.',
      idea: [
        'Whatever walk he takes, the halls come up for the first time in some order. And between two of them it is best to take the shortest way, no matter through which halls it leads.',
        'So work out first how many doors lie between any two halls. For this let one hall after the other be a stop on the way: is it shorter from `a` to `b` through `c`?',
        'Then try every order. From each hall go to every one that is still open, add the doors in between, and keep the smallest sum.',
      ],
      right: 'Take the best walk and note in which order it sees the halls. Between two of these moments it cannot be shorter than the shortest way. So the sum for this order is not larger than the best walk, and since that sum belongs to a real walk, it is equal.',
      use: 'For up to eight or nine halls. It is easy to check by hand, and it shows what is wasted: many orders differ only in what is long past.',
      views: { museum: { type: 'graph', label: 'halls and the doors between them' }, far: { type: 'grid', label: 'doors from hall (row) to hall (column)', look: 'table' } },
      *steps({ n, doors }) {
        const near = nearOf(n, doors), far = distances(n, doors), all = (1 << n) - 1
        let least = Infinity, best = []
        const legs = (order) => order.slice(1).map((b, i) => [order[i], b])
        const sum = (order) => legs(order).reduce((s, [a, b]) => s + far[a][b], 0)
        const orders = (order, set) => (set === all ? [order] : upTo(n).filter((x) => !has(set, x)).flatMap((x) => orders([...order, x], set | (1 << x))))
        const draw = (at, say, order, how = 'pair') => ({ at, say, vars: { least: least < Infinity ? least : '-' }, museum: museum(n, doors, order.length ? { [how === 'good' ? 'good' : 'now']: how === 'good' ? upTo(n) : [order[0]] } : {}, order.length ? walkOf(near, far, order) : [], how), far: { rows: far, top: upTo(n), left: upTo(n), tone: { [how]: legs(order) } } })
        yield draw('far', 'Wanted is the walk with the fewest doors through all halls. First the table: how many doors lie between any two halls?', [])
        for (const start of upTo(n)) {
          const list = orders([start], 1 << start)
          if (!start && n > 1 && n < 5) for (const order of list) {
            const s = sum(order), less = s < least
            if (less) { least = s; best = order }
            yield draw(['go', 'least'], `See them in the order ${order.join(', ')}: ${legs(order).map(([a, b]) => far[a][b]).join(' + ')} = ${s}. ${less ? 'That is the best so far.' : 'No better than before.'}`, order)
          } else {
            const top = list.reduce((x, y) => (sum(y) < sum(x) ? y : x)), s = sum(top), had = least
            if (s < least) { least = s; best = top }
            yield draw(['go', 'least'], `Start in ${start}${list.length > 1 ? ` and try all ${list.length} orders` : ''}. ${n > 1 ? `The best one is ${top.join(', ')}` : 'There is nothing else to see'}: ${n > 1 ? `${legs(top).map(([a, b]) => far[a][b]).join(' + ')} = ${s}` : 0}. ${s < had ? 'That is the best so far.' : 'No better than before.'}`, top)
          }
        }
        yield draw('end', `All orders have been tried. The best walk is ${walkOf(near, far, best).join(', ')} with ${doorsOf(least)}.`, best, 'good')
        return least
      },
      code: {
        python: `
def fewest_doors(n, doors):
    far = [[0 if a == b else n for b in range(n)] for a in range(n)]
    for a, b in doors:
        far[a][b] = far[b][a] = 1              #@ far
    for c in range(n):
        for a in range(n):
            for b in range(n):
                far[a][b] = min(far[a][b], far[a][c] + far[c][b])  #@ far

    seen = [False] * n

    def rest(hall, still):                     #@ go
        if still == 0:
            return 0
        least = n * n
        for other in range(n):
            if not seen[other]:
                seen[other] = True
                least = min(least, far[hall][other] + rest(other, still - 1))   #@ least
                seen[other] = False
        return least

    answer = n * n
    for start in range(n):
        seen[start] = True
        answer = min(answer, rest(start, n - 1))
        seen[start] = False
    return answer                              #@ end
`,
        js: `
function fewestDoors(n, doors) {
  const far = Array.from({ length: n }, (_, a) => Array(n).fill(n).fill(0, a, a + 1));
  for (const [a, b] of doors) far[a][b] = far[b][a] = 1;           //@ far
  for (let c = 0; c < n; c++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b]);        //@ far
  }

  const seen = Array(n).fill(false);
  function rest(hall, still) {                 //@ go
    if (still === 0) return 0;
    let least = n * n;
    for (let other = 0; other < n; other++) {
      if (seen[other]) continue;
      seen[other] = true;
      least = Math.min(least, far[hall][other] + rest(other, still - 1));     //@ least
      seen[other] = false;
    }
    return least;
  }

  let answer = n * n;
  for (let start = 0; start < n; start++) {
    seen[start] = true;
    answer = Math.min(answer, rest(start, n - 1));
    seen[start] = false;
  }
  return answer;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestDoors(int n, int[][] doors) {
    int[][] far = new int[n][n];
    for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) far[a][b] = a == b ? 0 : n;
    for (int[] door : doors) far[door[0]][door[1]] = far[door[1]][door[0]] = 1;         //@ far
    for (int c = 0; c < n; c++) for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) {
      far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b]);      //@ far
    }

    boolean[] seen = new boolean[n];
    int answer = n * n;
    for (int start = 0; start < n; start++) {
      seen[start] = true;
      answer = Math.min(answer, rest(start, n - 1, far, seen));
      seen[start] = false;
    }
    return answer;                             //@ end
  }

  static int rest(int hall, int still, int[][] far, boolean[] seen) {         //@ go
    if (still == 0) return 0;
    int n = far.length, least = n * n;
    for (int other = 0; other < n; other++) {
      if (seen[other]) continue;
      seen[other] = true;
      least = Math.min(least, far[hall][other] + rest(other, still - 1, far, seen));    //@ least
      seen[other] = false;
    }
    return least;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int rest(int hall, int still, const vector<vector<int>>& far, vector<bool>& seen) {     //@ go
  if (still == 0) return 0;
  int n = far.size(), least = n * n;
  for (int other = 0; other < n; other++) {
    if (seen[other]) continue;
    seen[other] = true;
    least = min(least, far[hall][other] + rest(other, still - 1, far, seen));           //@ least
    seen[other] = false;
  }
  return least;
}

int fewestDoors(int n, const vector<vector<int>>& doors) {
  vector<vector<int>> far(n, vector<int>(n, n));
  for (int a = 0; a < n; a++) far[a][a] = 0;
  for (auto& door : doors) far[door[0]][door[1]] = far[door[1]][door[0]] = 1;           //@ far
  for (int c = 0; c < n; c++) for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) {
    far[a][b] = min(far[a][b], far[a][c] + far[c][b]);   //@ far
  }

  vector<bool> seen(n, false);
  int answer = n * n;
  for (int start = 0; start < n; start++) {
    seen[start] = true;
    answer = min(answer, rest(start, n - 1, far, seen));
    seen[start] = false;
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'one-number-for-each-set',
      name: 'One number for each set and last hall',
      time: 'O(n² · 2ⁿ)', space: 'O(n · 2ⁿ)', growth: false,
      cost: 'There are 2ⁿ sets of halls, in each of them up to n halls can be the last one, and from there up to n halls can come next. With 12 halls that is less than 600,000 steps.',
      idea: [
        'Say he has seen the halls 0, 1 and 2 and stands in 2. For the rest of the night it does not matter in which order he saw them. Only the smallest number of doors so far is worth keeping.',
        'So keep one number for each **set** of seen halls and each **last** hall. A set with one hall costs 0, for he may start there.',
        'Go through the sets from small to large. From each entry, go on to every hall that is not in the set yet, by the shortest way, and improve the entry there. At the end take the smallest number of the full set.',
      ],
      right: 'The best way to a set and a last hall came from the same set without this hall, with some other hall as the last one. That smaller set has a smaller number, so its entries are finished by then. All possible halls before are tried, so the best one is among them.',
      use: 'When the ways between the points have different lengths. Then steps can no longer be counted in rings, but this table still works.',
      views: { museum: { type: 'graph', label: 'halls and the doors between them' }, best: { type: 'grid', label: 'fewest doors: seen (row), last hall (column)', look: 'table' } },
      *steps({ n, doors }) {
        const near = nearOf(n, doors), far = distances(n, doors), all = (1 << n) - 1, best = upTo(all + 1).map(() => Array(n).fill(Infinity)), from = upTo(all + 1).map(() => Array(n).fill(-1))
        for (const hall of upTo(n)) best[1 << hall][hall] = 0
        for (let set = 1; set <= all; set++) for (const last of members(n, set)) for (const next of upTo(n)) if (!has(set, next)) {
          const sum = best[set][last] + far[last][next], more = set | (1 << next)
          if (sum < best[more][next]) { best[more][next] = sum; from[more][next] = last }
        }
        const sizes = upTo(n + 1).map((k) => upTo(all + 1).filter((set) => members(n, set).length === k))
        const orderOf = (set, last) => (from[set][last] < 0 ? [last] : [...orderOf(set ^ (1 << last), from[set][last]), last])
        const shown = new Set()
        const draw = (at, say, size, row, tone, order = [], how = 'pair') => ({ at, say, museum: museum(n, doors, row === undefined ? {} : how === 'good' ? { good: upTo(n) } : { kept: members(n, row) }, order.length ? walkOf(near, far, order) : [], how), best: { rows: sizes[size].map((set) => upTo(n).map((hall) => (shown.has(set) && has(set, hall) ? best[set][hall] : ''))), top: upTo(n), left: sizes[size].map((set) => named(n, set)), tone } })
        for (const set of sizes[1]) shown.add(set)
        yield draw('begin', `Wanted is the walk with the fewest doors through all halls. He may start anywhere: one hall seen, 0 doors.`, 1, undefined, { good: sizes[1].map((_, i) => [i, i]) })
        for (let size = 2; size <= n; size++) for (const [row, set] of sizes[size].entries()) {
          if (n > 4 && row > 3 && size < n) { shown.add(set); if (row + 1 < sizes[size].length) continue }
          const halls = members(n, set)
          shown.add(set)
          // The last hall where it makes a difference from which one he comes
          const sums = (last) => members(n, set ^ (1 << last)).map((k) => best[set ^ (1 << last)][k] + far[k][last])
          const clear = halls.find((last) => new Set(sums(last)).size > 1) ?? halls[0]
          const told = (size === 2 ? halls : [clear]).map((last) => {
            const less = set ^ (1 << last), all2 = members(n, less).map((k) => `${best[less][k]} + ${far[k][last]}`)
            return size === 2 ? `last ${last}: 0 + ${far[members(n, less)[0]][last]}` : `last ${last}: from ${members(n, less).join(', ').replace(/, (\d+)$/, ' or $1')}, the least of ${all2.join(', ').replace(/, ([^,]+)$/, ' and $1')} is ${best[set][last]}`
          })
          const good = halls.reduce((x, y) => (best[set][y] < best[set][x] ? y : x))
          yield draw(['next', 'keep'], `${n > 4 && row > 3 && size < n ? 'The others in the same way. ' : ''}Seen ${named(n, set).replace(/ (\d+)$/, ' and $1').replace(/(\d) (?=\d)/g, '$1, ')}. ${told.join(', ').replace(/^l/, 'L')}.${size > 2 && halls.length > 1 ? ' The other last halls in the same way.' : ''}`, size, set, { now: halls.map((h) => [row, h]) }, orderOf(set, size === n ? good : clear))
        }
        const least = Math.min(...best[all]), last = best[all].indexOf(least)
        yield draw('end', `The full set: the smallest number is ${least}${n > 1 ? `, with ${last} as the last hall. The walk is ${walkOf(near, far, orderOf(all, last)).join(', ')}` : ''}. Return ${least}.`, n, all, { good: [[0, last]] }, orderOf(all, last), 'good')
        return least
      },
      code: {
        python: `
def fewest_doors(n, doors):
    far = [[0 if a == b else n for b in range(n)] for a in range(n)]
    for a, b in doors:
        far[a][b] = far[b][a] = 1
    for c in range(n):
        for a in range(n):
            for b in range(n):
                far[a][b] = min(far[a][b], far[a][c] + far[c][b])

    full = 2 ** n - 1
    best = [[n * n] * n for _ in range(full + 1)]
    for hall in range(n):
        best[1 << hall][hall] = 0              #@ begin

    for seen in range(1, full):
        for last in range(n):
            if not seen >> last & 1:
                continue
            for hall in range(n):
                if not seen >> hall & 1:       #@ next
                    more = seen | 1 << hall
                    steps = best[seen][last] + far[last][hall]     #@ next
                    best[more][hall] = min(best[more][hall], steps)          #@ keep
    return min(best[full])                     #@ end
`,
        js: `
function fewestDoors(n, doors) {
  const far = Array.from({ length: n }, (_, a) => Array(n).fill(n).fill(0, a, a + 1));
  for (const [a, b] of doors) far[a][b] = far[b][a] = 1;
  for (let c = 0; c < n; c++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b]);
  }

  const full = 2 ** n - 1;
  const best = Array.from({ length: full + 1 }, () => Array(n).fill(n * n));
  for (let hall = 0; hall < n; hall++) best[1 << hall][hall] = 0;  //@ begin

  for (let seen = 1; seen < full; seen++) {
    for (let last = 0; last < n; last++) {
      if (!(seen >> last & 1)) continue;
      for (let hall = 0; hall < n; hall++) {
        if (seen >> hall & 1) continue;        //@ next
        const more = seen | 1 << hall;
        const steps = best[seen][last] + far[last][hall];          //@ next
        best[more][hall] = Math.min(best[more][hall], steps);      //@ keep
      }
    }
  }
  return Math.min(...best[full]);              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestDoors(int n, int[][] doors) {
    int[][] far = new int[n][n];
    for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) far[a][b] = a == b ? 0 : n;
    for (int[] door : doors) far[door[0]][door[1]] = far[door[1]][door[0]] = 1;
    for (int c = 0; c < n; c++) for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) {
      far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b]);
    }

    int full = (1 << n) - 1;
    int[][] best = new int[full + 1][n];
    for (int[] row : best) Arrays.fill(row, n * n);
    for (int hall = 0; hall < n; hall++) best[1 << hall][hall] = 0;          //@ begin

    for (int seen = 1; seen < full; seen++) {
      for (int last = 0; last < n; last++) {
        if ((seen >> last & 1) == 0) continue;
        for (int hall = 0; hall < n; hall++) {
          if ((seen >> hall & 1) == 1) continue;         //@ next
          int more = seen | 1 << hall;
          int steps = best[seen][last] + far[last][hall];          //@ next
          best[more][hall] = Math.min(best[more][hall], steps);    //@ keep
        }
      }
    }
    return Arrays.stream(best[full]).min().getAsInt();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestDoors(int n, const vector<vector<int>>& doors) {
  vector<vector<int>> far(n, vector<int>(n, n));
  for (int a = 0; a < n; a++) far[a][a] = 0;
  for (auto& door : doors) far[door[0]][door[1]] = far[door[1]][door[0]] = 1;
  for (int c = 0; c < n; c++) for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) {
    far[a][b] = min(far[a][b], far[a][c] + far[c][b]);
  }

  int full = (1 << n) - 1;
  vector<vector<int>> best(full + 1, vector<int>(n, n * n));
  for (int hall = 0; hall < n; hall++) best[1 << hall][hall] = 0;  //@ begin

  for (int seen = 1; seen < full; seen++) {
    for (int last = 0; last < n; last++) {
      if (!(seen >> last & 1)) continue;
      for (int hall = 0; hall < n; hall++) {
        if (seen >> hall & 1) continue;        //@ next
        int more = seen | 1 << hall;
        int steps = best[seen][last] + far[last][hall];  //@ next
        best[more][hall] = min(best[more][hall], steps); //@ keep
      }
    }
  }
  return *min_element(best[full].begin(), best[full].end());       //@ end
}
`,
      },
    },
    {
      id: 'rings-over-hall-and-set',
      name: 'Rings over the hall and what he has seen',
      time: 'O((n + m) · 2ⁿ)', space: 'O(n · 2ⁿ)', growth: false,
      cost: 'm is the number of doors. There are 2ⁿ sets of seen halls. With each of them every hall is taken from the queue at most once, and every door is tried from both sides.',
      idea: [
        'A plain search in rings never enters a hall twice. Here he may have to. So take more than the hall as his situation: **where he is and which halls he has seen**. Being in hall 0 again is a new situation if he has seen another hall in between.',
        'Each door leads from one situation to another. All steps count the same, so a search in rings finds the fewest. It may begin in every hall, so put all of them into the queue at the start.',
        'A situation that has been there before is left out: he would have walked in a circle for nothing. The first one from the queue in which all halls are seen gives the answer.',
        'The set is kept as a number: hall 0 counts 1, hall 1 counts 2, hall 2 counts 4. `seen | 1 << hall` adds a hall to it.',
      ],
      right: 'What he can still do depends only on where he is and what is missing. So the second visit to the same situation can never be better than the first. The queue goes through all situations in the order of their doors, starting from all halls at once. So the first full set is reached with the fewest doors.',
      use: 'The usual choice here, because all steps count the same. The same trick helps whenever a plain search is not allowed to come back but should be: with keys that are picked up, or with a few walls that may be broken.',
      views: { museum: { type: 'graph', label: 'the walk to the situation that is taken' }, queue: { type: 'row', label: 'next in the queue: hall, then the halls seen', index: false } },
      *steps({ n, doors }) {
        const near = nearOf(n, doors), all = (1 << n) - 1, known = new Set(), queue = []
        for (const hall of upTo(n)) { queue.push([hall, 1 << hall, 0, [hall]]); known.add(`${hall},${1 << hall}`) }
        const cell = ([hall, set]) => `${hall}: ${members(n, set).join(n > 10 ? ' ' : '')}`
        const waiting = (k, fresh = 0) => { const rest = queue.slice(k, k + 5), first = queue.length - fresh; return { cells: [...rest.map(cell), ...(queue.length > k + 5 ? [`+${queue.length - k - 5}`] : [])], tone: { good: rest.flatMap((_, i) => (k + i >= first ? [i] : [])) } } }
        const words = (set) => { const x = members(n, set); return x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : `only ${x[0]}` }
        yield { at: 'begin', say: `Wanted is the walk with the fewest doors through all halls. He may start anywhere, so ${n > 1 ? `all ${n} halls go` : 'the only hall goes'} into the queue, each with itself as seen.`, vars: { doors: 0 }, museum: museum(n, doors, { good: upTo(n) }), queue: waiting(0) }
        let told = false
        for (const [k, [hall, set, count, walk]] of queue.entries()) {
          const seen = members(n, set).filter((x) => x !== hall)
          if (set === all) {
            yield { at: ['take', 'found'], say: `Next: he is in ${hall} and has seen all halls, after ${doorsOf(count)}. ${n > 1 ? `The walk is ${walk.join(', ')}. ` : ''}Return ${count}.`, vars: { doors: count }, museum: museum(n, doors, { good: upTo(n) }, walk, 'good'), queue: waiting(k + 1) }
            return count
          }
          const fresh = [], old = []
          for (const next of near[hall]) {
            const more = set | (1 << next), key = `${next},${more}`
            if (known.has(key)) { old.push(next); continue }
            known.add(key)
            queue.push([next, more, count + 1, [...walk, next]])
            fresh.push(`hall ${next} with ${words(more)} seen`)
          }
          const news = fresh.length ? `New: ${fresh.length > 2 ? `${fresh.slice(0, 2).join(', ')} and ${fresh.length - 2} more` : fresh.join(', ')}.` : ''
          const gone = old.length ? `${news ? ' ' : ''}${old.length > 1 ? `Going to ${old.slice(0, -1).join(', ')} or ${old.at(-1)}` : `Going to ${old[0]}`} brings nothing new.` : ''
          // Said once, where a hall comes up for the second time: this is what the way is about.
          const start = `He is in ${hall} and has seen ${words(set)}, after ${doorsOf(count)}. `, again = `Hall ${hall} was taken before, but with only ${hall} seen. That is another situation, so it counts. `
          const why = !told && k >= n && (start + again + news + gone).length <= 170 ? again : ''
          if (why) told = true
          yield { at: fresh.length ? ['take', 'new'] : 'take', say: `${start}${why}${news}${gone}`, vars: { doors: count }, museum: museum(n, doors, { now: [hall], kept: seen }, walk), queue: waiting(k + 1, fresh.length) }
        }
      },
      code: {
        python: `
from collections import deque

def fewest_doors(n, doors):
    near = [[] for _ in range(n)]
    for a, b in doors:
        near[a].append(b)
        near[b].append(a)

    full = 2 ** n - 1
    known = [[False] * (full + 1) for _ in range(n)]
    queue = deque()
    for hall in range(n):
        known[hall][1 << hall] = True
        queue.append((hall, 1 << hall, 0))     #@ begin

    while queue:
        hall, seen, steps = queue.popleft()    #@ take
        if seen == full:
            return steps                       #@ found
        for other in near[hall]:
            more = seen | 1 << other           #@ new
            if not known[other][more]:
                known[other][more] = True
                queue.append((other, more, steps + 1))   #@ new
`,
        js: `
function fewestDoors(n, doors) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of doors) {
    near[a].push(b);
    near[b].push(a);
  }

  const full = 2 ** n - 1;
  const known = Array.from({ length: n }, () => Array(full + 1).fill(false));
  const queue = [];
  for (let hall = 0; hall < n; hall++) {
    known[hall][1 << hall] = true;
    queue.push([hall, 1 << hall, 0]);          //@ begin
  }

  for (const [hall, seen, steps] of queue) {   //@ take
    if (seen === full) return steps;           //@ found
    for (const other of near[hall]) {
      const more = seen | 1 << other;          //@ new
      if (known[other][more]) continue;
      known[other][more] = true;
      queue.push([other, more, steps + 1]);    //@ new
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestDoors(int n, int[][] doors) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] door : doors) {
      near.get(door[0]).add(door[1]);
      near.get(door[1]).add(door[0]);
    }

    int full = (1 << n) - 1;
    boolean[][] known = new boolean[n][full + 1];
    Deque<int[]> queue = new ArrayDeque<>();
    for (int hall = 0; hall < n; hall++) {
      known[hall][1 << hall] = true;
      queue.add(new int[] {hall, 1 << hall, 0});         //@ begin
    }

    while (!queue.isEmpty()) {
      int[] now = queue.poll();                //@ take
      int hall = now[0], seen = now[1], steps = now[2];
      if (seen == full) return steps;          //@ found
      for (int other : near.get(hall)) {
        int more = seen | 1 << other;          //@ new
        if (known[other][more]) continue;
        known[other][more] = true;
        queue.add(new int[] {other, more, steps + 1});   //@ new
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <array>
#include <queue>
#include <vector>
using namespace std;

int fewestDoors(int n, const vector<vector<int>>& doors) {
  vector<vector<int>> near(n);
  for (auto& door : doors) {
    near[door[0]].push_back(door[1]);
    near[door[1]].push_back(door[0]);
  }

  int full = (1 << n) - 1;
  vector<vector<bool>> known(n, vector<bool>(full + 1, false));
  queue<array<int, 3>> line;
  for (int hall = 0; hall < n; hall++) {
    known[hall][1 << hall] = true;
    line.push({hall, 1 << hall, 0});           //@ begin
  }

  while (!line.empty()) {
    auto [hall, seen, steps] = line.front();   //@ take
    line.pop();
    if (seen == full) return steps;            //@ found
    for (int other : near[hall]) {
      int more = seen | 1 << other;            //@ new
      if (known[other][more]) continue;
      known[other][more] = true;
      line.push({other, more, steps + 1});     //@ new
    }
  }
  return -1;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always starts in hall 0',
      js: `
function fewestDoors(n, doors) {
  const near = Array.from({ length: n }, () => []), full = 2 ** n - 1, known = new Set([0 + ' ' + 1]), queue = [[0, 1, 0]];
  for (const [a, b] of doors) { near[a].push(b); near[b].push(a); }
  for (const [hall, seen, steps] of queue) {
    if (seen === full) return steps;
    for (const other of near[hall]) {
      const more = seen | 1 << other;
      if (!known.has(other + ' ' + more)) { known.add(other + ' ' + more); queue.push([other, more, steps + 1]); }
    }
  }
}
`,
    },
    {
      name: 'Never goes back into a hall he has seen',
      js: `
function fewestDoors(n, doors) {
  const near = Array.from({ length: n }, () => []), full = 2 ** n - 1;
  for (const [a, b] of doors) { near[a].push(b); near[b].push(a); }
  const can = (hall, seen) => seen === full || near[hall].some((x) => !(seen >> x & 1) && can(x, seen | 1 << x));
  for (let start = 0; start < n; start++) if (can(start, 1 << start)) return n - 1;
  return -1;
}
`,
    },
    {
      name: 'Goes to the nearest hall that is still open',
      js: `
function fewestDoors(n, doors) {
  const far = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : n)));
  for (const [a, b] of doors) far[a][b] = far[b][a] = 1;
  for (let c = 0; c < n; c++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b]);
  let best = Infinity;
  for (let start = 0; start < n; start++) {
    const open = new Set(far.keys());
    let hall = start, steps = 0;
    open.delete(start);
    while (open.size) {
      let near = -1;
      for (const x of open) if (near < 0 || far[hall][x] < far[hall][near]) near = x;
      steps += far[hall][near];
      open.delete(near);
      hall = near;
    }
    best = Math.min(best, steps);
  }
  return best;
}
`,
    },
    {
      name: 'Every door twice, but the longest way once',
      js: `
function fewestDoors(n, doors) {
  const far = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : n)));
  for (const [a, b] of doors) far[a][b] = far[b][a] = 1;
  for (let c = 0; c < n; c++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) far[a][b] = Math.min(far[a][b], far[a][c] + far[c][b]);
  return 2 * (n - 1) - Math.max(...far.flat());
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting only in hall 0', text: 'He may start where he likes, and the best place is often a hall at the edge. Put all halls into the queue at the start. Each situation is still taken only once, so the bound for the time stays the same.', wrong: 'Always starts in hall 0', shows: { n: 3, doors: [[0, 1], [0, 2]] } },
    { title: 'Marking only the hall as visited', text: 'If a hall may not be entered again, he is stuck in the first dead end. Mark the pair of the hall and the set of halls seen, and nothing else.', wrong: 'Never goes back into a hall he has seen', shows: { n: 4, doors: [[0, 1], [0, 2], [0, 3]] } },
    { title: 'Always going to the nearest open hall', text: 'Among several halls next door, the wrong one can lead away from a room that has to be fetched later on a long way back. The rings try all of them side by side.', wrong: 'Goes to the nearest hall that is still open', shows: { n: 5, doors: [[0, 1], [0, 2], [0, 4], [1, 2], [1, 3]] } },
    { title: 'Using the rule for trees everywhere', text: 'Going through each door twice, but only once along the longest way, is right when there is just one way between any two halls. As soon as there are rings, he can do better.', wrong: 'Every door twice, but the longest way once', shows: { n: 4, doors: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
  ],
  questions: [
    { q: 'What do `|`, `<<` and `>>` do here?', a: '`1 << hall` is the number that belongs to a hall: 1, 2, 4, 8 and so on. `seen | 1 << hall` switches this hall on in the set, and `seen >> hall & 1` reads whether it is on.' },
    { q: 'How is this different from the round trip through all towns?', a: 'There every town may be visited only once, the roads have lengths, and the trip has to end at home. Here he may walk through halls again, all doors count the same, and start and end are free. So rings are enough.' },
    { q: 'What if the doors took different amounts of time?', a: 'Then the first arrival is no longer the fastest. Keep the same situations, but use a heap instead of the queue, as in the algorithm of Dijkstra. Or fill the table of the second way.' },
    { q: 'Does it work with 30 halls?', a: 'No, there would be a billion sets. For large graphs no fast way is known, since the question whether n - 1 doors are enough is the question for a Hamiltonian path, one of the well-known hard problems.' },
    { q: 'How do I get the walk itself?', a: 'Note for each situation from which one it came. From the first full set go back along these notes and turn the list of halls round.' },
  ],
  related: ['shortest-round-trip-through-all-towns', 'walk-a-graph-in-rings', 'measure-with-two-jugs', 'fewest-links-between-two-points'],
}
