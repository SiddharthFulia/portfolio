const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const paths = (k) => (k === 1 ? '1 path' : `${k} paths`)
const FIRST = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [5, 6], [6, 2]]
const spots = (links) => (String(links) === String(FIRST) ? { pos: [[0, 0.55], [0.8, 0], [1.9, 0], [1.9, 1.1], [0.8, 1.1], [3, 1.1], [3, 0]] } : {})
const picture = ({ n, links }) => ({ nodes: range(0, n), edges: links, ...spots(links) })
const nearOf = ({ n, links }) => { const near = range(0, n).map(() => []); for (const [a, b] of links) { near[a].push(b); near[b].push(a) } return near }
// p rows of p points and p * k lines through them. Two points share one line at most, so the shortest ring has six links.
function pointsAndLines(r, n, m) {
  const p = [2, 3, 5, 7, 11, 13, 17, 19].filter((q) => 2 * q * q <= n).at(-1), name = r.shuffle(range(0, n)), links = []
  for (let slope = 0; slope < Math.min(p, Math.floor(m / (p * p))); slope++) for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) links.push([x * p + y, p * p + slope * p + ((y + slope * x) % p)])
  for (let v = 2 * p * p; v < n && links.length < m; v++) links.push([v - 1, v])
  return { n, links: r.shuffle(links).map(([a, b]) => (r.chance(0.5) ? [name[a], name[b]] : [name[b], name[a]])) }
}
// The best way with some lines changed, for the wrong answers
const changed = ({ starts = 'start < n', back = 'came[x] !== y && came[y] !== x', sum = 'dist[x] + dist[y] + 1', after = '' }) => `
function shortestCircle(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }
  let best = n + 1;
  for (let start = 0; ${starts}; start++) {
    const dist = Array(n).fill(-1), came = Array(n).fill(-1), queue = [start];
    dist[start] = 0;
    for (const x of queue) {
      if (2 * dist[x] + 1 >= best) break;
      for (const y of near[x]) {
        if (dist[y] < 0) { dist[y] = dist[x] + 1; came[y] = x; queue.push(y); }
        else if (${back}) best = Math.min(best, ${sum});
      }
    }
    ${after}
  }
  return best <= n ? best : -1;
}
`

export default {
  rank: 15009,
  title: 'Shortest circle in a network',
  known: ['breadth-first search', 'girth of a graph'],
  also: ['shortest cycle in an undirected graph', 'smallest loop in a network', 'find the girth'],
  level: 'hard',
  sections: ['shortest-paths'],
  parts: { 'graph-search': 'cycles', 'shortest-paths': 'best-place' },
  tags: ['breadth-first search', 'cycle finding', 'graph', 'shortest path'],
  topics: ['graph-traversal', 'graphs', 'queues'],
  about: 'Cycle paths join the villages of a valley. How many paths has the shortest round tour that comes through no village twice?',

  task: [
    'In a valley there are `n` villages, numbered from 0 to `n - 1`. Each entry `[a, b]` in `links` is a cycle path between two villages. It can be ridden in both directions.',
    'A round tour begins and ends in the same village and comes through at least three. Apart from the village where it closes, none of them is visited twice. So to ride somewhere and straight back is no round tour, not even if two paths lead there.',
    'Return the number of paths on the shortest round tour, or -1 if there is no round tour at all.',
  ],
  call: {
    name: 'shortestCircle',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 1000, most: 8 },
      links: { type: 'int[][]', label: 'Cycle paths (two villages)', min: 0, max: 999, least: 0, upTo: 3000, most: 10 },
    },
    gives: 'int',
    valid({ n, links }) {
      if (links.some((x) => x.length !== 2 || x[0] === x[1])) return 'Each cycle path needs two different villages, such as [0, 1].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no village ${far}. With ${n} villages the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, links: FIRST }, out: 4, why: 'The tour 2, 3, 5, 6 and back to 2 has four paths. The tour 0, 1, 2, 3, 4 has five, and the one along the outside has seven.' },
    { in: { n: 4, links: [[0, 1], [1, 2], [3, 1]] }, out: -1, why: 'All paths end in village 1. Whoever leaves it has to come back the same way.' },
    { in: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 1]] }, out: 4, why: 'Two paths lead from 1 to 2. To go by one and back by the other comes through two villages only, and that is no round tour.' },
  ],
  limits: [
    { is: '1 to 1,000 villages', so: 'A walk through the whole valley from every village is possible. Trying every tour is not.' },
    { is: '0 to 3,000 cycle paths', so: 'On average a village has up to six paths, so there are few neighbours to look at.' },
    { is: 'The same path may be there twice', met: ({ links }) => new Set(links.map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`)).size < links.length },
  ],
  hints: [
    'Suppose you know one village on the shortest tour. How do you find the length of the tour from there?',
    'Walk in rings around a village: first all neighbours, then theirs. What does it mean when a path leads to a village that you have reached already?',
    'Two ways from the start and the path between their ends give a length. It may be too large for this start, but never too small. What follows if you try all starts?',
  ],
  asks: {
    views: { valley: { type: 'graph', label: 'villages and cycle paths' } },
    *steps(input) {
      const draw = (say, tone = {}, lit = {}) => ({ say, valley: { ...picture(input), tone, paths: lit } })
      yield draw('Seven villages and eight cycle paths.')
      yield draw('0, 1, 2, 3, 4 and back to 0 is a round tour. It has five paths.', { now: [0, 1, 2, 3, 4] }, { now: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] })
      yield draw('Along the outside there is a tour through all seven villages, with seven paths.', { now: range(0, 7) }, { now: [[0, 1], [1, 2], [6, 2], [5, 6], [3, 5], [3, 4], [4, 0]] })
      yield draw('From 0 to 1 and back again is no round tour. At least three villages are needed.', { bad: [0, 1] }, { bad: [[0, 1]] })
      yield draw('The shortest tour is 2, 3, 5, 6 with four paths. The answer is only this number: 4.', { good: [2, 3, 5, 6] }, { good: [[2, 3], [3, 5], [5, 6], [6, 2]] })
    },
  },
  hidden: [
    { name: 'A single village', in: { n: 1, links: [] }, breaks: 'Returning the start value of the search for the smallest number. There is no path, so the answer is -1.' },
    { name: 'There and back', in: { n: 3, links: [[0, 1], [1, 2]] }, breaks: 'Looking back along the path you came by. From 1 village 0 is reached already, but this closes no tour.', catches: ['Turns round on the path it came by'] },
    { name: 'The tour lies in another group', in: { n: 6, links: [[0, 1], [3, 2], [4, 3], [2, 4]] }, breaks: 'Walking from village 0 only. It leads to 1 and no further, and the tour is among 2, 3 and 4.', catches: ['Looks only from village 0'] },
    { name: 'A long way to the tour', in: { n: 5, links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2]] }, breaks: 'Believing the first length. Seen from 0 the two ways to 3 and 4 have three paths each, which gives 7. But the tour has 3.', catches: ['Looks only from village 0', 'Returns the first length it finds'] },
    { name: 'Two paths to the same village', in: { n: 5, links: [[0, 1], [1, 0], [1, 2], [2, 3], [3, 4], [4, 0]] }, breaks: 'Taking a second path between 0 and 1 for a round tour of two villages.', catches: ['Takes a double path for a tour'] },
    { name: 'The short tour closes late', in: { n: 6, links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 1], [3, 0]] }, breaks: 'Measuring tours on one walk that always goes on as far as it can. From 0 to 5 it goes the long way round, and the tour 0, 1, 5 is not among those it sees.', catches: ['Measures the tours on a single deep walk'] },
    { name: 'The ring and one path across', in: { n: 7, links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [6, 1]] }, breaks: 'Measuring on a single deep walk again. It goes 0, 1, 2 and on to 6, sees tours of six and seven paths, and misses 0, 1, 6.', catches: ['Measures the tours on a single deep walk'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Trying every tour. With six paths at each village their number is beyond counting.', catches: ['Turns round on the path it came by', 'Returns the first length it finds'] },
    { name: 'Largest size, one tour through all', size: 1000, make: 'worst', want: ({ n }) => n, breaks: 'A start value for the best length that is too small, such as 999. The only tour comes through all 1,000 villages.', catches: ['Adds the two ways without the path between them'] },
    { name: 'Largest size, one path across', size: 1000, make: (r, n) => ({ n, links: [...range(0, n).map((x) => [x, (x + 1) % n]), [n - 1, 1]] }), want: () => 3, breaks: 'A walk that always goes on as far as it can. It comes back to villages 0 and 1 after 999 paths and never sees the tour of three.', catches: ['Measures the tours on a single deep walk'] },
    { name: 'Largest size, every tour has six or more', size: 3000, make: (r, m) => (m < 81 ? { n: 6, links: range(0, 6).map((x) => [x, (x + 1) % 6]) } : pointsAndLines(r, Math.floor(m / 3), m)), want: () => 6, breaks: 'Following all ways six paths deep. 513 villages have eight paths or more, and from each of them lead over two million such ways.', catches: ['Adds the two ways without the path between them'] },
    { name: 'A large tour, each path twice', size: 500, make: (r, n) => { const name = r.shuffle(range(0, n)); return { n, links: r.shuffle(range(0, 2 * n)).map((i) => [name[i % n], name[(i + 1) % n]]) } }, want: ({ n }) => n, breaks: 'Comparing paths instead of villages. 500 times two paths lead to the same neighbour, and no tour of two comes from that.', catches: ['Takes a double path for a tour'] },
    { name: 'Largest size, no tour', size: 1000, make: (r, n) => { const name = r.shuffle(range(0, n)); return { n, links: range(1, n).map((v) => [name[v], name[Math.floor(r.int(0, v - 1))]]) } }, want: () => -1, breaks: 'Returning 1,001 or a similar start value. All villages are connected, but there is no second way anywhere.', catches: ['Turns round on the path it came by'] },
  ],
  random(r, n) {
    if (n) return { n, links: r.list(3 * n, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }) }
    const few = r.int(1, 7)
    return { n: few, links: few < 2 ? [] : r.list(r.int(0, 9), () => { const a = r.int(0, few - 1); return [a, (a + r.int(1, few - 1)) % few] }) }
  },
  worst: (n) => ({ n: Math.max(3, n), links: range(0, Math.max(3, n)).map((x) => [x, (x + 1) % Math.max(3, n)]) }),

  approaches: [
    {
      id: 'close-one-path',
      name: 'Close each path and look for a detour',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'One walk for each of the m paths. In the worst case a walk sees all n villages and all m paths from both sides: 3,000 times 7,000, about 21 million steps.',
      idea: [
        'Every round tour contains some path between two villages `a` and `b`. Without this path, the rest of the tour is a way from `a` to `b`.',
        'So close the direct connection, and search for the shortest way from `a` to `b` in rings: neighbours first, then theirs. The detour and the closed path together are the shortest tour over this path.',
        'Do this for each path and keep the smallest length.',
      ],
      right: 'The shortest way comes through no village twice, and as the direct connection is closed, there is at least one village in between. So detour and path are a real round tour. And the shortest tour of all is found when one of its paths is closed, because no detour can be shorter than the rest of this tour.',
      use: 'For small networks, and when the paths have lengths: then a search for the cheapest way takes the place of the rings.',
      views: { valley: { type: 'graph', label: 'the closed path, and the shortest detour' } },
      *steps(input) {
        const { n, links } = input, near = nearOf(input)
        let best = n + 1
        const draw = (at, say, tone = {}, lit = {}) => ({ at, say, vars: { best: best <= n ? best : null }, valley: { ...picture(input), tone, paths: lit } })
        yield draw('begin', links.length ? 'No tour is known yet. Each path will be closed once.' : 'There are no paths, so there is nothing to close.')
        for (const [a, b] of links) {
          const came = Array(n).fill(-1), queue = [a]
          came[a] = a
          for (const x of queue) { if (x === b) break; for (const y of near[x]) if (came[y] < 0 && !(x === a && y === b)) { came[y] = x; queue.push(y) } }
          if (came[b] < 0) { yield draw('close', `Close ${a}-${b}: now there is no way from ${a} to ${b}. So no tour uses this path.`, { pair: [a, b] }, { bad: [[a, b]] }); continue }
          const way = [b]
          while (way.at(-1) !== a) way.push(came[way.at(-1)])
          way.reverse()
          const better = way.length < best
          best = Math.min(best, way.length)
          yield draw(['close', 'found'], `Close ${a}-${b}: the shortest detour is ${way.join(', ')}. That is ${paths(way.length - 1)}, and ${way.length} with the closed one.${better ? ' The best so far.' : ''}`, { pair: [a, b], now: way.slice(1, -1) }, { bad: [[a, b]], now: way.slice(1).map((y, i) => [way[i], y]) })
        }
        yield draw('end', best <= n ? `Every path was closed once. The shortest tour has ${best} paths.` : 'No path has a detour, so there is no round tour: −1.')
        return best <= n ? best : -1
      },
      code: {
        python: `
def shortest_circle(n, links):
    near = [[] for _ in range(n)]
    for a, b in links:
        near[a].append(b)
        near[b].append(a)

    def detour(a, b):
        dist = [-1] * n
        dist[a] = 0
        queue = [a]
        for x in queue:
            for y in near[x]:
                if dist[y] >= 0 or (x == a and y == b):
                    continue
                dist[y] = dist[x] + 1
                if y == b:
                    return dist[y]                   #@ found
                queue.append(y)
        return n

    best = n + 1                                     #@ begin
    for a, b in links:
        best = min(best, detour(a, b) + 1)           #@ close
    return best if best <= n else -1                 #@ end
`,
        js: `
function shortestCircle(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    near[a].push(b);
    near[b].push(a);
  }

  function detour(a, b) {
    const dist = Array(n).fill(-1), queue = [a];
    dist[a] = 0;
    for (let i = 0; i < queue.length; i++) {
      const x = queue[i];
      for (const y of near[x]) {
        if (dist[y] >= 0 || (x === a && y === b)) continue;
        dist[y] = dist[x] + 1;
        if (y === b) return dist[y];                 //@ found
        queue.push(y);
      }
    }
    return n;
  }

  let best = n + 1;                                  //@ begin
  for (const [a, b] of links) {
    best = Math.min(best, detour(a, b) + 1);         //@ close
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int detour(List<List<Integer>> near, int a, int b) {
    int n = near.size(), size = 1;
    int[] dist = new int[n], queue = new int[n];
    Arrays.fill(dist, -1);
    dist[a] = 0;
    queue[0] = a;
    for (int i = 0; i < size; i++) {
      int x = queue[i];
      for (int y : near.get(x)) {
        if (dist[y] >= 0 || (x == a && y == b)) continue;
        dist[y] = dist[x] + 1;
        if (y == b) return dist[y];                  //@ found
        queue[size++] = y;
      }
    }
    return n;
  }

  static int shortestCircle(int n, int[][] links) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < n; x++) near.add(new ArrayList<>());
    for (int[] link : links) {
      near.get(link[0]).add(link[1]);
      near.get(link[1]).add(link[0]);
    }

    int best = n + 1;                                //@ begin
    for (int[] link : links) {
      best = Math.min(best, detour(near, link[0], link[1]) + 1);    //@ close
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int detour(const vector<vector<int>>& near, int a, int b) {
  const int n = near.size();
  vector<int> dist(n, -1), queue = {a};
  dist[a] = 0;
  for (int i = 0; i < (int)queue.size(); i++) {
    const int x = queue[i];
    for (int y : near[x]) {
      if (dist[y] >= 0 || (x == a && y == b)) continue;
      dist[y] = dist[x] + 1;
      if (y == b) return dist[y];                    //@ found
      queue.push_back(y);
    }
  }
  return n;
}

int shortestCircle(int n, const vector<vector<int>>& links) {
  vector<vector<int>> near(n);
  for (const auto& link : links) {
    near[link[0]].push_back(link[1]);
    near[link[1]].push_back(link[0]);
  }

  int best = n + 1;                                  //@ begin
  for (const auto& link : links) {
    best = min(best, detour(near, link[0], link[1]) + 1);    //@ close
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
    {
      id: 'rings-from-each-village',
      name: 'Walk in rings from each village',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'One walk for each village, at most 1,000 times 7,000 steps. Mostly far fewer, because a walk stops as soon as it can only find tours that are no shorter than the best one.',
      idea: [
        'Begin at a village and walk in rings. Write down for each village how far it is from the start, and from where it was reached. If a path now leads from `x` to a village `y` that was reached **on another way**, two ways and this path close a tour: `dist[x] + dist[y] + 1`.',
        'The two ways may share their beginning. Then the true tour is shorter than this number, so for this start it says too much. But it never says too little.',
        'Take each village as the start once and keep the smallest number. One of the starts lies on the shortest tour, and from there the number is exact.',
      ],
      right: 'Two different ways from the start to the ends of a path always contain a real tour, which is no longer than the two and the path. So no number is too small. Now begin on the shortest tour, with length L. Nowhere is there a shortcut between two of its villages, or an even shorter tour would exist. So the walk goes round on both sides at the same speed and closes opposite the start: at two villages in the same ring if L is odd, or at one that is reached from both sides if L is even. The sum is L each time.',
      use: 'For all networks without lengths. It also tells for each village on the shortest tour that it lies on one.',
      views: { valley: { type: 'graph', label: 'numbers: how far from the start' } },
      *steps(input) {
        const { n, links } = input, near = nearOf(input)
        let best = n + 1
        for (const start of range(0, n)) {
          const dist = Array(n).fill(-1), came = Array(n).fill(-1), queue = [start]
          dist[start] = 0
          const old = best, draw = (at, say, tone = {}, lit = {}) => ({ at, say, vars: { start, best: best <= n ? best : null }, valley: { ...picture(input), notes: Object.fromEntries(range(0, n).filter((x) => dist[x] >= 0).map((x) => [x, String(dist[x])])), tone, paths: { kept: range(0, n).filter((x) => came[x] >= 0).map((x) => [came[x], x]), ...lit } } })
          if (!start) yield draw('start', 'Begin at village 0. It is 0 paths away from itself.', { now: [0] })
          let shut = null, full = false, level = 0
          for (const x of queue) {
            if (2 * dist[x] + 1 >= best) { full = true; break }
            if (!start && dist[x] > level) { level = dist[x]; const ring = queue.filter((y) => dist[y] === level); if (!shut) yield draw('reach', `${level === 1 ? 'One path' : paths(level).replace(/^\d+/, (k) => ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][k] ?? k)} away from 0: ${list(ring)}.`, { now: ring, pair: [0] }) }
            for (const y of near[x]) {
              if (dist[y] < 0) { dist[y] = dist[x] + 1; came[y] = x; queue.push(y) }
              else if (came[x] !== y && came[y] !== x && dist[x] + dist[y] + 1 < best) { best = dist[x] + dist[y] + 1; shut = [x, y] }
            }
          }
          const stop = full ? ['stop'] : []
          if (shut) {
            const [x, y] = shut
            yield draw(['meet', ...stop], `From ${start}: a path joins ${x} and ${y}, and both are reached already. ${dist[x]} + ${dist[y]} + 1 = ${best}${old <= n ? `, better than ${old}` : ''}.${full ? ' Further out nothing shorter can be found.' : ''}`, { now: [x, y], pair: start === x || start === y ? [] : [start] }, { now: [[x, y]] })
          } else if (full) yield draw(['start', 'reach', 'stop'], `From ${start}: nothing better in the first rings, and further out every tour has ${best} paths or more. Stop.`, { pair: [start] })
          else if (start) yield draw(['start', 'reach'], `From ${start}: ${queue.length > 1 ? `each village is reached in one way only${best <= n ? ', so there is no tour' : ''}` : 'no path leads away'}.`, { pair: [start] })
        }
        yield { at: 'end', say: best <= n ? `All villages have been the start once. The shortest tour has ${best} paths.` : 'No start has found a tour, so the answer is −1.', vars: { best: best <= n ? best : null }, valley: picture(input) }
        return best <= n ? best : -1
      },
      code: {
        python: `
def shortest_circle(n, links):
    near = [[] for _ in range(n)]
    for a, b in links:
        near[a].append(b)
        near[b].append(a)

    best = n + 1
    for start in range(n):
        dist, came = [-1] * n, [-1] * n              #@ start
        dist[start] = 0                              #@ start
        queue = [start]                              #@ start
        for x in queue:
            if 2 * dist[x] + 1 >= best:
                break                                #@ stop
            for y in near[x]:
                if dist[y] < 0:
                    dist[y] = dist[x] + 1            #@ reach
                    came[y] = x                      #@ reach
                    queue.append(y)                  #@ reach
                elif came[x] != y and came[y] != x:
                    best = min(best, dist[x] + dist[y] + 1)    #@ meet
    return best if best <= n else -1                 #@ end
`,
        js: `
function shortestCircle(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    near[a].push(b);
    near[b].push(a);
  }

  let best = n + 1;
  for (let start = 0; start < n; start++) {
    const dist = Array(n).fill(-1), came = Array(n).fill(-1);    //@ start
    const queue = [start];                                       //@ start
    dist[start] = 0;                                             //@ start
    for (let i = 0; i < queue.length; i++) {
      const x = queue[i];
      if (2 * dist[x] + 1 >= best) break;                        //@ stop
      for (const y of near[x]) {
        if (dist[y] < 0) {
          dist[y] = dist[x] + 1;                                 //@ reach
          came[y] = x;                                           //@ reach
          queue.push(y);                                         //@ reach
        } else if (came[x] !== y && came[y] !== x) {
          best = Math.min(best, dist[x] + dist[y] + 1);          //@ meet
        }
      }
    }
  }
  return best <= n ? best : -1;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestCircle(int n, int[][] links) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < n; x++) near.add(new ArrayList<>());
    for (int[] link : links) {
      near.get(link[0]).add(link[1]);
      near.get(link[1]).add(link[0]);
    }

    int best = n + 1;
    int[] dist = new int[n], came = new int[n], queue = new int[n];
    for (int start = 0; start < n; start++) {
      Arrays.fill(dist, -1);                                     //@ start
      Arrays.fill(came, -1);                                     //@ start
      dist[start] = 0;                                           //@ start
      queue[0] = start;                                          //@ start
      int size = 1;
      for (int i = 0; i < size; i++) {
        int x = queue[i];
        if (2 * dist[x] + 1 >= best) break;                      //@ stop
        for (int y : near.get(x)) {
          if (dist[y] < 0) {
            dist[y] = dist[x] + 1;                               //@ reach
            came[y] = x;                                         //@ reach
            queue[size++] = y;                                   //@ reach
          } else if (came[x] != y && came[y] != x) {
            best = Math.min(best, dist[x] + dist[y] + 1);        //@ meet
          }
        }
      }
    }
    return best <= n ? best : -1;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int shortestCircle(int n, const vector<vector<int>>& links) {
  vector<vector<int>> near(n);
  for (const auto& link : links) {
    near[link[0]].push_back(link[1]);
    near[link[1]].push_back(link[0]);
  }

  int best = n + 1;
  for (int start = 0; start < n; start++) {
    vector<int> dist(n, -1), came(n, -1), queue = {start};       //@ start
    dist[start] = 0;                                             //@ start
    for (int i = 0; i < (int)queue.size(); i++) {
      const int x = queue[i];
      if (2 * dist[x] + 1 >= best) break;                        //@ stop
      for (int y : near[x]) {
        if (dist[y] < 0) {
          dist[y] = dist[x] + 1;                                 //@ reach
          came[y] = x;                                           //@ reach
          queue.push_back(y);                                    //@ reach
        } else if (came[x] != y && came[y] != x) {
          best = min(best, dist[x] + dist[y] + 1);               //@ meet
        }
      }
    }
  }
  return best <= n ? best : -1;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks only from village 0', js: changed({ starts: 'start < 1' }) },
    { name: 'Returns the first length it finds', js: changed({ after: 'if (best <= n) return best;' }) },
    { name: 'Turns round on the path it came by', js: changed({ back: 'true' }) },
    { name: 'Takes a double path for a tour', js: changed({ back: 'came[x] !== y' }) },
    { name: 'Adds the two ways without the path between them', js: changed({ sum: 'dist[x] + dist[y]' }) },
    {
      name: 'Measures the tours on a single deep walk',
      js: `
function shortestCircle(n, links) {
  const near = Array.from({ length: n }, () => []), depth = Array(n).fill(-1);
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }
  let best = n + 1;
  const walk = (x, from) => {
    for (const y of near[x]) {
      if (y === from) continue;
      if (depth[y] < 0) { depth[y] = depth[x] + 1; walk(y, x); }
      else if (depth[y] < depth[x]) best = Math.min(best, depth[x] - depth[y] + 1);
    }
  };
  for (let x = 0; x < n; x++) if (depth[x] < 0) { depth[x] = 0; walk(x, -1); }
  return best <= n ? best : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'One start is not enough', text: 'From a village far from the tour both ways share their beginning, and the number contains it twice. Only from a village on the tour is it exact, and nobody knows beforehand which ones these are.', wrong: 'Looks only from village 0', shows: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 1]] } },
    { title: 'Stopping at the first tour', text: 'The first tour that appears belongs to the first start that sees one. Another start may see a shorter one, so the search has to go on to the last village.', wrong: 'Returns the first length it finds', shows: { n: 7, links: FIRST } },
    { title: 'Turning round at once', text: 'Every village has a path back to where you came from. Without a check each single path becomes a tour of length 2.', wrong: 'Turns round on the path it came by', shows: { n: 3, links: [[0, 1], [1, 2]] } },
    { title: 'Forgetting the second path', text: 'If two paths lead from `x` to `y`, the first one reaches `y`, and the second one finds it reached. Looking only at where `x` came from does not notice this. Ask in both directions.', wrong: 'Takes a double path for a tour', shows: { n: 2, links: [[0, 1], [0, 1]] } },
    { title: 'Using a deep walk', text: 'A walk that always goes on finds out whether there is a tour. But its numbers are the lengths of its own detours, not the shortest distances, so the shortest tour can be missed.', wrong: 'Measures the tours on a single deep walk', shows: { n: 6, links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 1], [3, 0]] } },
  ],
  questions: [
    { q: 'Why may the walk stop at `2 * dist[x] + 1 >= best`?', a: 'From now on all villages are at least as far away as `x`. A path that closes a tour joins two of them, so the sum is at least twice this distance plus 1. That cannot beat the best one any more.' },
    { q: 'What changes if the paths have lengths?', a: 'Walking in rings no longer gives the shortest distances. Close one path after the other and search the cheapest detour with a heap, or use the table of all pairs while it is being filled.' },
    { q: 'How do I find the shortest circle among one-way arrows?', a: 'That is easier to get right: from each start walk in rings until an arrow leads back to the start itself. Going back over the same link cannot happen by accident there.' },
    { q: 'Can it be done faster than n walks?', a: 'For a length that may be too large by one, a single table of all distances is enough in theory. For the exact length with few links, n walks are what is used in practice.' },
    { q: 'How do I return the villages of the tour?', a: 'Remember the start and the path that gave the best number. Walk in rings from this start again, and follow `came` back from both ends of the path. For the best number the two ways share only the start.' },
  ],
  related: ['is-there-a-circle-of-links', 'fewest-links-between-two-points', 'walk-a-graph-in-rings', 'link-that-closes-a-circle'],
}
