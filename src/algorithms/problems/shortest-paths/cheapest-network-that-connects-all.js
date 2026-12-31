const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const ends = ([a, b]) => [a, b]
function groupsOf(n, links) {
  const top = nodesOf(n), find = (x) => { while (top[x] !== x) { top[x] = top[top[x]]; x = top[x] } return x }
  for (const [a, b] of links) top[find(a)] = find(b)
  return top.map((_, x) => find(x))
}
const heapBy = (less) => {
  const cells = [], swap = (i, j) => { [cells[i], cells[j]] = [cells[j], cells[i]] }
  return {
    cells,
    put(x) { let i = cells.push(x) - 1; while (i && less(cells[i], cells[(i - 1) >> 1])) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } },
    take() {
      const top = cells[0], last = cells.pop()
      if (!cells.length) return top
      cells[0] = last
      for (let i = 0; ;) {
        let k = 2 * i + 1
        if (k + 1 < cells.length && less(cells[k + 1], cells[k])) k++
        if (k >= cells.length || !less(cells[k], cells[i])) return top
        swap(i, k)
        i = k
      }
    },
  }
}

export default {
  rank: 82,
  title: 'Cheapest network that connects everything',
  known: ['minimum spanning tree', "Kruskal's algorithm", "Prim's algorithm"],
  also: ['MST', 'minimum cost spanning tree', 'connect all cities at the lowest cost'],
  level: 'medium',
  tags: ['spanning tree', 'greedy', 'union-find', 'heap', 'graph'],
  topics: ['mst', 'dsu', 'heaps', 'graphs'],
  about: 'Snow lies on every path between the houses. Clear as little as possible so that all can visit each other again.',

  task: [
    'Snow has covered every path between `n` houses, numbered from 0 to `n - 1`. An entry `[a, b, minutes]` in the list `paths` says how long it takes to clear the path between the houses `a` and `b`.',
    'Choose the paths to clear so that everybody can walk from their house to every other one, perhaps past further houses, and the minutes add up to as little as possible. Return this smallest sum. With all paths cleared, every house can be reached.',
  ],
  call: {
    name: 'fewestMinutes',
    takes: {
      n: { type: 'int', label: 'Houses', min: 1, max: 10000, most: 7 },
      paths: { type: 'int[][]', label: 'Paths (house, house, minutes)', min: 0, max: 10000, least: 0, upTo: 25000, most: 10 },
    },
    gives: 'int',
    valid({ n, paths }) {
      if (paths.some((p) => p.length !== 3)) return 'Each path needs two houses and the minutes, such as [0, 3, 5].'
      const far = paths.flatMap(ends).find((x) => x >= n)
      if (far !== undefined) return `There is no house ${far}. With ${n} houses the last one is ${n - 1}.`
      if (paths.some(([a, b]) => a === b)) return 'A path joins two different houses.'
      if (paths.some(([, , m]) => m < 1 || m > 10000)) return 'Each path takes 1 to 10,000 minutes.'
      const cut = groupsOf(n, paths).findIndex((g, i, all) => g !== all[0])
      if (cut > 0) return `House ${cut} cannot be reached from house 0, even with all paths cleared.`
    },
  },
  examples: [
    { in: { n: 6, paths: [[0, 1, 3], [0, 3, 4], [1, 3, 2], [1, 2, 7], [1, 4, 8], [3, 4, 9], [2, 4, 6], [2, 5, 5], [4, 5, 1]] }, out: 18, why: 'Clear 4-5, 1-3, 0-1, 2-5 and 1-2: 1 + 2 + 3 + 5 + 7 = 18. The five cheapest paths take only 15 minutes, but they leave the houses in two groups.' },
    { in: { n: 4, paths: [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]] }, out: 15, why: 'Any three of the four paths will do. The fourth would only close a ring.' },
    { in: { n: 2, paths: [[0, 1, 9], [1, 0, 4]] }, out: 4, why: 'Two paths join the same two houses. The one with less snow is enough.' },
  ],
  limits: [
    { is: '1 to 10,000 houses', so: 'Clearing takes at least n - 1 paths, so up to 9,999 have to be chosen, and the choice of one touches that of others.' },
    { is: '0 to 25,000 paths', so: 'With only 50 paths there are over a quadrillion choices. Sorting 25,000 of them takes less than half a million comparisons.' },
    { is: '1 to 10,000 minutes for each path', met: ({ paths }) => paths.some((p) => p[2] === 10000), so: 'The sum stays below 100 million and fits into a 32-bit number.' },
  ],
  hints: [
    'Could a best choice contain a ring? Think about what happens when you leave out one path of a ring.',
    'Look at the path that needs the fewest minutes of all. Is there ever a reason not to clear it?',
    'Go on like that with the next cheapest one. In which case is it useless, although it is cheap, and how do you notice that quickly?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'houses, and the minutes for each path' } },
    *steps({ n, paths }) {
      const draw = (say, vars = {}, lines = {}, tone = {}) => ({ say, vars, graph: { nodes: nodesOf(n), edges: paths, paths: lines, tone } })
      yield draw(`${n} houses and ${paths.length} paths, all under snow. The number is how many minutes a path takes.`)
      const cheap = [[4, 5], [1, 3], [0, 1], [0, 3], [2, 5]], best = [[4, 5], [1, 3], [0, 1], [2, 5], [1, 2]]
      yield draw('These five take only 15 minutes together. But nobody gets from 0, 1 or 3 to the other side.', { minutes: 15 }, { bad: cheap }, { bad: [0, 1, 3] })
      yield draw('Here every house can be reached. 1-4 is one path too many, though: 4 is connected over 2 and 5 already.', { minutes: 26 }, { kept: best, bad: [[1, 4]] })
      yield draw('Without it the sum is 1 + 2 + 3 + 5 + 7 = 18, and nothing below that connects all houses.', { minutes: 18 }, { good: best }, { good: nodesOf(n) })
      yield draw('From 0 to 4 you now walk over 1, 2 and 5. Whether a walk gets longer does not count, only the minutes of clearing.', { minutes: 18 }, { good: best, now: [[0, 1], [1, 2], [2, 5], [4, 5]] }, { now: [0, 4] })
      yield draw('You are asked for the smallest sum alone: 18.', { minutes: 18 }, { good: best }, { good: nodesOf(n) })
    },
  },
  cases: [
    { name: 'One house', in: { n: 1, paths: [] } },
    { name: 'A chain, all are needed', in: { n: 5, paths: [[3, 4, 2], [0, 1, 9], [2, 1, 1], [2, 3, 6]] } },
    { name: 'The dearest path is needed', in: { n: 6, paths: [[0, 1, 1], [1, 2, 1], [2, 0, 1], [3, 4, 1], [4, 5, 1], [5, 3, 1], [2, 3, 10000]] } },
    { name: 'Everything takes the same time', in: { n: 4, paths: [[0, 1, 3], [0, 2, 3], [0, 3, 3], [1, 2, 3], [1, 3, 3], [2, 3, 3]] } },
    { name: 'Straight to all, or from one to the next', in: { n: 5, paths: [[0, 1, 5], [0, 2, 6], [0, 3, 7], [0, 4, 8], [1, 2, 2], [2, 3, 2], [3, 4, 2]] } },
    { name: 'Pairs that meet late', in: { n: 6, paths: [[0, 1, 1], [2, 3, 2], [4, 5, 3], [1, 2, 8], [3, 4, 9], [5, 0, 7]] } },
    { name: 'Two paths side by side, twice', in: { n: 3, paths: [[0, 1, 6], [0, 1, 2], [2, 1, 3], [1, 2, 1]] } },
  ],
  large: [500, 10000],
  random(r, n = r.int(2, 6)) {
    const paths = Array.from({ length: n - 1 }, (_, i) => [i + 1, r.int(Math.max(0, i - 40), i), r.int(1, n > 7 ? 10000 : 9)])
    if (n > 7) while (paths.length < 2.5 * n) { const a = r.int(0, n - 1); paths.push([a, (a + r.int(1, n - 1)) % n, r.int(1, 10000)]) }
    else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (paths.length < 9 && r.chance(0.45) && !paths.some(([x, y]) => x === b && y === a)) paths.push([a, b, r.int(1, 9)])
    return { n, paths: r.shuffle(paths) }
  },
  worst: (n) => ({ n, paths: Array.from({ length: Math.floor(2.5 * n) }, (_, i) => (i < n - 1 ? [i, i + 1, 10000 - (i % 5000)] : [(i * 17) % n, ((i * 17) % n + 1 + (i % (n - 1))) % n, 1 + ((i * 7919) % 5000)])) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Try every choice of paths',
      time: 'O((n² + m) · 2ᵐ)', space: 'O(n)',
      cost: 'Each of the m paths is cleared or not, which makes 2ᵐ choices. For each one the paths are added up and the groups of houses are joined.',
      idea: [
        'Go through all choices, from no path at all to all of them. The number `choice` stands for one: its last binary digit says whether the first path is cleared, the next digit is for the second path, and so on.',
        'For each choice, add up the minutes and join the houses into groups. If a single group remains, the choice connects everything, and its sum is compared with the best one so far.',
      ],
      right: 'The best choice is one of them, and none is left out. Each is judged by the two things the task asks for: is everybody connected, and what does it take. So nothing can be better than the sum that remains at the end.',
      use: 'To check a faster method on small villages. With 30 paths it already has to go through a billion choices.',
      views: { graph: { type: 'graph', label: 'houses, and the paths of this choice' }, group: { type: 'row', label: 'for each house: the number of its group' } },
      *steps({ n, paths }) {
        const nodes = nodesOf(n)
        let best = Infinity, since = 0
        const look = (choice) => {
          const chosen = paths.filter((_, i) => (choice >> i) & 1), group = nodesOf(n)
          for (const [a, b] of chosen) if (group[a] !== group[b]) { const [old, now] = [group[a], group[b]]; group.forEach((g, i) => { if (g === old) group[i] = now }) }
          return { chosen, group, parts: new Set(group).size, total: chosen.reduce((s, p) => s + p[2], 0) }
        }
        const draw = (at, say, { chosen, group, total }, tone, line) => ({ at, say, vars: { total, best }, graph: { nodes, edges: paths, paths: { [line]: chosen.map(ends) }, tone }, group: { cells: group, tone } })
        const nothing = (to) => {
          const one = look(to), cut = nodes.filter((x) => one.group[x] !== one.group[0])
          const why = one.parts > 1 ? `the last one leaves ${one.parts} groups` : `the last one takes ${one.total} minutes`
          return draw('choose', to === since ? `Choice ${to} ${one.parts > 1 ? `leaves ${one.parts} groups` : `takes ${one.total} minutes`}. That is no use.` : `Choices ${since} to ${to} bring nothing better: ${why}.`, one, { bad: cut }, 'now')
        }
        for (let choice = 0; choice < 2 ** paths.length; choice++) {
          const one = look(choice)
          if (one.parts > 1 || one.total >= best) continue
          if (choice > since) yield nothing(choice - 1)
          const before = best
          best = one.total
          yield draw(['choose', 'better'], one.chosen.length ? `Choice ${choice}: all are in one group, and it takes ${best} minutes. ${before === Infinity ? 'It is the first that works.' : `That is less than ${before}.`}` : 'One house needs no path. The sum is 0.', one, { good: nodes }, 'good')
          since = choice + 1
        }
        if (since < 2 ** paths.length) yield nothing(2 ** paths.length - 1)
        yield draw('end', `All ${2 ** paths.length} choices are looked at. The smallest sum is ${best}.`, look(0), {}, 'now')
        return best
      },
      code: {
        python: `
def fewest_minutes(n, paths):
    best = float("inf")
    for choice in range(2 ** len(paths)):             #@ choose
        group = list(range(n))
        parts = n
        total = 0
        for i, (a, b, minutes) in enumerate(paths):
            if choice >> i & 1:                       #@ choose
                total += minutes                      #@ choose
                old, new = group[a], group[b]
                if old != new:
                    group = [new if g == old else g for g in group]
                    parts -= 1
        if parts == 1 and total < best:               #@ better
            best = total                              #@ better
    return best                                       #@ end
`,
        js: `
function fewestMinutes(n, paths) {
  let best = Infinity;
  for (let choice = 0; choice < 2 ** paths.length; choice++) {   //@ choose
    const group = Array.from({ length: n }, (_, i) => i);
    let parts = n, total = 0;
    paths.forEach(([a, b, minutes], i) => {
      if ((choice >> i) & 1) {                        //@ choose
        total += minutes;                             //@ choose
        const old = group[a], now = group[b];
        if (old !== now) {
          for (let x = 0; x < n; x++) if (group[x] === old) group[x] = now;
          parts--;
        }
      }
    });
    if (parts === 1 && total < best) best = total;    //@ better
  }
  return best;                                        //@ end
}
`,
        java: `
class Solution {
  static int fewestMinutes(int n, int[][] paths) {
    int best = Integer.MAX_VALUE;
    for (long choice = 0; choice < 1L << paths.length; choice++) {   //@ choose
      int[] group = new int[n];
      for (int x = 0; x < n; x++) group[x] = x;
      int parts = n, total = 0;
      for (int i = 0; i < paths.length; i++) {
        if ((choice >> i & 1) == 1) {                 //@ choose
          total += paths[i][2];                       //@ choose
          int old = group[paths[i][0]], now = group[paths[i][1]];
          if (old != now) {
            for (int x = 0; x < n; x++) if (group[x] == old) group[x] = now;
            parts--;
          }
        }
      }
      if (parts == 1 && total < best) best = total;   //@ better
    }
    return best;                                      //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

int fewestMinutes(int n, const vector<vector<int>>& paths) {
  int best = INT_MAX;
  for (long long choice = 0; choice < 1LL << paths.size(); choice++) {   //@ choose
    vector<int> group(n);
    iota(group.begin(), group.end(), 0);
    int parts = n, total = 0;
    for (size_t i = 0; i < paths.size(); i++) {
      if (choice >> i & 1) {                          //@ choose
        total += paths[i][2];                         //@ choose
        int old = group[paths[i][0]], now = group[paths[i][1]];
        if (old != now) {
          for (int& g : group) if (g == old) g = now;
          parts--;
        }
      }
    }
    if (parts == 1 && total < best) best = total;     //@ better
  }
  return best;                                        //@ end
}
`,
      },
    },
    {
      id: 'cheapest-first',
      name: 'Cheapest path first, unless it closes a ring',
      time: 'O(m log m)', space: 'O(n + m)',
      cost: 'Sorting the m paths takes the most time. After that each path costs two short climbs to the tops of its groups.',
      idea: [
        'This is the method of Kruskal. Sort the paths by their minutes and look at them one by one. If the two houses are in different groups, clear the path, and the two groups become one. If they are in the same group already, the path would close a ring, so leave it.',
        'Union-find knows the groups: every house points to a parent, and the house at the top stands for its whole group. Two houses belong together when their tops are the same. After n - 1 cleared paths there is one group left, and you can stop.',
      ],
      right: 'Suppose a best network does without a path we clear. Put the path in, and it closes a ring there. The ring also leaves our group at another place, over a path that was not looked at before, so it is not cheaper. Swap the two: the network still connects all and does not cost more. So there is always a best network that contains everything cleared so far.',
      use: 'The first choice when the links come as a list. If they are sorted already, almost nothing is left to do.',
      views: { graph: { type: 'graph', label: 'green: cleared, dashed: not needed' }, groups: { type: 'sets', label: 'the groups: each arrow leads to a parent' } },
      *steps({ n, paths }) {
        const parent = nodesOf(n), nodes = nodesOf(n), good = [], gone = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        let total = 0
        const draw = (at, say, now, tone = {}) => ({ at, say, vars: { total, cleared: good.length }, graph: { nodes, edges: paths, paths: { good, gone, now: now ? [ends(now)] : [] }, tone: { now: now ? ends(now) : [] } }, groups: { parent, tone } })
        yield draw('sort', `Sort the ${many(paths.length, 'path')} by minutes. At first each house is a group of its own.`)
        for (const path of [...paths].sort((x, y) => x[2] - y[2])) {
          const [a, b, minutes] = path, [ta, tb] = [top(a), top(b)]
          if (ta === tb) {
            gone.push(ends(path))
            yield draw('next', `${a}-${b} takes ${minutes}, but both houses are in the group of ${ta} already. It would close a ring.`, path, { bad: [a, b] })
            continue
          }
          parent[ta] = tb
          total += minutes
          good.push(ends(path))
          yield draw(['next', 'join'], `${a}-${b} takes ${minutes} and joins two groups. Clear it and hang ${ta} below ${tb}. The sum is ${total}.`, path, { good: [ta, tb] })
          if (good.length === n - 1) break
        }
        yield draw('end', n === 1 ? 'There is only one house, so nothing has to be cleared: 0.' : `${many(good.length, 'path')} for ${n} houses: all are in one group. The answer is ${total}.`)
        return total
      },
      code: {
        python: `
def fewest_minutes(n, paths):
    parent = list(range(n))                           #@ sort

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = cleared = 0
    for a, b, minutes in sorted(paths, key=lambda path: path[2]):   #@ sort
        a, b = top(a), top(b)                         #@ next
        if a != b:                                    #@ next
            parent[a] = b                             #@ join
            total += minutes                          #@ join
            cleared += 1                              #@ join
            if cleared == n - 1:
                break
    return total                                      #@ end
`,
        js: `
function fewestMinutes(n, paths) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ sort

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  let total = 0, cleared = 0;
  for (const [p, q, minutes] of [...paths].sort((x, y) => x[2] - y[2])) {   //@ sort
    const a = top(p), b = top(q);                     //@ next
    if (a === b) continue;                            //@ next
    parent[a] = b;                                    //@ join
    total += minutes;                                 //@ join
    if (++cleared === n - 1) break;                   //@ join
  }
  return total;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int fewestMinutes(int n, int[][] paths) {
    parent = new int[n];                              //@ sort
    for (int x = 0; x < n; x++) parent[x] = x;        //@ sort
    int[][] sorted = paths.clone();                   //@ sort
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);       //@ sort

    int total = 0, cleared = 0;
    for (int[] path : sorted) {
      int a = top(path[0]), b = top(path[1]);         //@ next
      if (a == b) continue;                           //@ next
      parent[a] = b;                                  //@ join
      total += path[2];                               //@ join
      if (++cleared == n - 1) break;                  //@ join
    }
    return total;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int fewestMinutes(int n, vector<vector<int>> paths) {
  vector<int> parent(n);                              //@ sort
  iota(parent.begin(), parent.end(), 0);              //@ sort
  sort(paths.begin(), paths.end(),                    //@ sort
       [](const auto& x, const auto& y) { return x[2] < y[2]; });

  int total = 0, cleared = 0;
  for (const auto& path : paths) {
    int a = top(parent, path[0]), b = top(parent, path[1]);   //@ next
    if (a == b) continue;                             //@ next
    parent[a] = b;                                    //@ join
    total += path[2];                                 //@ join
    if (++cleared == n - 1) break;                    //@ join
  }
  return total;                                       //@ end
}
`,
      },
    },
    {
      id: 'grow-from-one-house',
      name: 'Grow the network from one house',
      time: 'O(m log n)', space: 'O(n + m)',
      cost: 'Each path goes into the heap once, from the end that is connected first. Going in and coming out costs a logarithm.',
      idea: [
        'This is the method of Prim. Begin at house 0. A heap holds the paths that lead out of the network built so far. Take the one with the fewest minutes and clear it. The new house belongs to the network now, and the paths that leave it go into the heap.',
        'Some paths in the heap become useless in the meantime, because the house at their other end was connected in another way. They are thrown away when they come out.',
      ],
      right: 'Some path has to lead out of the part that is connected so far, or the other houses are never reached. Put the cheapest one of them into a network that does without it: that closes a ring, and the ring leaves this part a second time over another path. Take that one out. All stay connected, and the sum does not grow.',
      use: 'When you know the neighbours of each house, or when you want one growing piece at every moment, such as a cable that is laid from a power station.',
      views: { graph: { type: 'graph', label: 'green: connected and cleared' }, waiting: { type: 'heap', label: 'heap: minutes, and the house it leads to' } },
      *steps({ n, paths }) {
        const near = nodesOf(n).map(() => []), nodes = nodesOf(n), inside = [], good = [], heap = heapBy((x, y) => x[0] < y[0])
        for (const [a, b, minutes] of paths) { near[a].push([minutes, b, a]); near[b].push([minutes, a, b]) }
        let total = 0
        const draw = (at, say, now, fresh = [], tone = 'now') => ({
          at, say, vars: { total, left: n - inside.length },
          graph: { nodes, edges: paths, tone: { good: inside, [tone]: now === undefined ? [] : [now] }, paths: { good, pair: heap.cells.filter(([, to, from]) => from !== null && !inside.includes(to)).map(([, to, from]) => [from, to]) } },
          waiting: { cells: heap.cells.map(([m, to]) => `${m}: ${to}`), tone: { pair: nodesOf(heap.cells.length).filter((i) => fresh.includes(heap.cells[i])) } },
        })
        heap.put([0, 0, null])
        yield draw('begin', 'Begin at house 0. It costs nothing to be there, so 0 minutes go into the heap.')
        while (inside.length < n) {
          const [minutes, house, from] = heap.take()
          if (inside.includes(house)) { yield draw('skip', `The ${minutes} for house ${house} comes out, but ${house} is connected already. Throw it away.`, house, [], 'bad'); continue }
          inside.push(house)
          total += minutes
          if (from !== null) good.push([from, house])
          const fresh = near[house].filter(([, to]) => !inside.includes(to))
          for (const path of fresh) heap.put(path)
          const news = fresh.length ? ` New in the heap: ${fresh.map(([m, to]) => `${m} for ${to}`).join(', ')}.` : ' No path from here leads to a new house.'
          yield draw(['take', 'out'], from === null ? `House 0 is connected.${fresh.length ? news : ''}` : `The cheapest way out takes ${minutes}: clear ${from}-${house}, the sum is ${total}.${inside.length < n ? news : ''}`, house, fresh)
        }
        yield draw('end', n === 1 ? 'It is the only house, so the answer is 0.' : `All ${n} houses are connected. The answer is ${total}.`)
        return total
      },
      code: {
        python: `
import heapq

def fewest_minutes(n, paths):
    near = [[] for _ in range(n)]
    for a, b, minutes in paths:
        near[a].append((minutes, b))
        near[b].append((minutes, a))

    connected = [False] * n
    left, total = n, 0
    waiting = [(0, 0)]                                #@ begin
    while left > 0:
        minutes, house = heapq.heappop(waiting)       #@ take
        if connected[house]:                          #@ skip
            continue                                  #@ skip
        connected[house] = True                       #@ take
        left -= 1                                     #@ take
        total += minutes                              #@ take
        for path in near[house]:                      #@ out
            if not connected[path[1]]:                #@ out
                heapq.heappush(waiting, path)         #@ out
    return total                                      #@ end
`,
        js: `
function fewestMinutes(n, paths) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of paths) {
    near[a].push([minutes, b]);
    near[b].push([minutes, a]);
  }

  const connected = Array(n).fill(false);
  let left = n, total = 0;
  const waiting = [[0, 0]];                           //@ begin
  while (left > 0) {
    const [minutes, house] = takeSmallest(waiting);   //@ take
    if (connected[house]) continue;                   //@ skip
    connected[house] = true;                          //@ take
    left--;                                           //@ take
    total += minutes;                                 //@ take
    for (const path of near[house]) {                 //@ out
      if (!connected[path[1]]) add(waiting, path);    //@ out
    }
  }
  return total;                                       //@ end
}

// A small heap, because JavaScript brings none along.
function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestMinutes(int n, int[][] paths) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] path : paths) {
      near.get(path[0]).add(new int[] {path[2], path[1]});
      near.get(path[1]).add(new int[] {path[2], path[0]});
    }

    boolean[] connected = new boolean[n];
    int left = n, total = 0;
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, 0});                    //@ begin
    while (left > 0) {
      int[] next = waiting.poll();                    //@ take
      int house = next[1];                            //@ take
      if (connected[house]) continue;                 //@ skip
      connected[house] = true;                        //@ take
      left--;                                         //@ take
      total += next[0];                               //@ take
      for (int[] path : near.get(house)) {            //@ out
        if (!connected[path[1]]) waiting.add(path);   //@ out
      }
    }
    return total;                                     //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int fewestMinutes(int n, const vector<vector<int>>& paths) {
  using Way = pair<int, int>;
  vector<vector<Way>> near(n);
  for (const auto& path : paths) {
    near[path[0]].push_back({path[2], path[1]});
    near[path[1]].push_back({path[2], path[0]});
  }

  vector<bool> connected(n, false);
  int left = n, total = 0;
  priority_queue<Way, vector<Way>, greater<Way>> waiting;
  waiting.push({0, 0});                               //@ begin
  while (left > 0) {
    auto [minutes, house] = waiting.top();            //@ take
    waiting.pop();                                    //@ take
    if (connected[house]) continue;                   //@ skip
    connected[house] = true;                          //@ take
    left--;                                           //@ take
    total += minutes;                                 //@ take
    for (const auto& way : near[house]) {             //@ out
      if (!connected[way.second]) waiting.push(way);  //@ out
    }
  }
  return total;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up the n - 1 cheapest paths, rings or not',
      js: `
function fewestMinutes(n, paths) {
  return paths.map((p) => p[2]).sort((x, y) => x - y).slice(0, n - 1).reduce((s, x) => s + x, 0);
}
`,
    },
    {
      name: 'Takes the shortest walks from house 0',
      js: `
function fewestMinutes(n, paths) {
  const far = Array(n).fill(Infinity), last = Array(n).fill(0), done = Array(n).fill(false);
  far[0] = 0;
  let total = 0;
  for (let round = 0; round < n; round++) {
    let x = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (x < 0 || far[i] < far[x])) x = i;
    done[x] = true;
    total += last[x];
    for (const [a, b, m] of paths) for (const [p, q] of [[a, b], [b, a]]) {
      if (p === x && !done[q] && far[x] + m < far[q]) { far[q] = far[x] + m; last[q] = m; }
    }
  }
  return total;
}
`,
    },
    {
      name: 'Clears only the cheapest path of each house',
      js: `
function fewestMinutes(n, paths) {
  const best = Array(n).fill(-1);
  paths.forEach(([a, b, m], i) => { for (const x of [a, b]) if (best[x] < 0 || m < paths[best[x]][2]) best[x] = i; });
  return [...new Set(best)].reduce((s, i) => s + (i < 0 ? 0 : paths[i][2]), 0);
}
`,
    },
    {
      name: 'Goes on from the newest house only',
      js: `
function fewestMinutes(n, paths) {
  const done = Array(n).fill(false), way = [0];
  done[0] = true;
  let total = 0;
  while (way.length) {
    const x = way.at(-1);
    let best = null;
    for (const [a, b, m] of paths) for (const [p, q] of [[a, b], [b, a]]) if (p === x && !done[q] && (!best || m < best[1])) best = [q, m];
    if (!best) { way.pop(); continue; }
    done[best[0]] = true;
    total += best[1];
    way.push(best[0]);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the n - 1 cheapest paths', text: 'The number of paths is right, but some of them may close a ring, and then another house is left out. Before you clear a path, ask whether its two houses are connected already.', wrong: 'Adds up the n - 1 cheapest paths, rings or not', shows: { n: 4, paths: [[0, 1, 1], [1, 2, 1], [2, 0, 1], [2, 3, 9]] } },
    { title: 'Mixing it up with shortest ways', text: 'If the heap is ordered by the whole way from house 0, you get the shortest walk to every house. That is the method of Dijkstra, and its paths often add up to more. Here only the minutes of the single path count.', wrong: 'Takes the shortest walks from house 0', shows: { n: 3, paths: [[0, 1, 5], [0, 2, 5], [1, 2, 1]] } },
    { title: 'Giving each house its cheapest path', text: 'Then nobody is alone, but pairs of neighbours can choose each other, and no path leads from one pair to the next.', wrong: 'Clears only the cheapest path of each house', shows: { n: 4, paths: [[0, 1, 1], [2, 3, 1], [1, 2, 5]] } },
    { title: 'Going on from the newest house only', text: 'The cheapest way out may start at a house that was connected long ago. The heap has to keep the paths of all connected houses, not only those of the last one.', wrong: 'Goes on from the newest house only', shows: { n: 3, paths: [[0, 1, 1], [0, 2, 2], [1, 2, 9]] } },
  ],
  questions: [
    { q: 'What is a minimum spanning tree?', a: 'A choice of links that connects all points of a network, has no ring, and costs as little as possible in total. With n points it always has n - 1 links. If prices are equal there can be several, but all of them have the same sum.' },
    { q: 'Kruskal or Prim, which one should I take?', a: 'Both give the same sum in about the same time. Kruskal needs only the list of links and is shorter to write. Prim is better when the links are given by neighbours, and for networks in which nearly all points are linked with each other.' },
    { q: 'How do I find out which paths to clear?', a: 'Write down a path at the moment its minutes are added to the sum. The list then holds the n - 1 paths of the network.' },
    { q: 'What if not all houses can be reached?', a: 'Kruskal then ends with fewer than n - 1 paths, and the heap of Prim runs empty too early. What you have is the cheapest network for each part on its own, or in the case of Prim for the part with the start.' },
    { q: 'Does it matter at which house Prim begins?', a: 'Not for the sum. If several paths take the same time, another start can lead to other paths, but never to a smaller or larger total.' },
  ],
  related: ['count-connected-groups', 'shortest-path-in-a-weighted-graph'],
}
