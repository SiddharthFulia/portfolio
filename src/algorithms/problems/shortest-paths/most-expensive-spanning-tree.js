const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const ends = ([a, b]) => [a, b]
const steps = (way) => way.slice(1).map((b, i) => [way[i], b])

/** The towns on a way from a to b with these lines, or null. */
function wayBetween(n, lines, a, b) {
  const from = Array(n).fill(-1), queue = [a]
  from[a] = a
  for (const town of queue) for (const [x, y] of lines) {
    const other = x === town ? y : y === town ? x : -1
    if (other >= 0 && from[other] < 0) { from[other] = town; queue.push(other) }
  }
  if (from[b] < 0) return null
  const way = [b]
  while (way[0] !== a) way.unshift(from[way[0]])
  return way
}

export default {
  rank: 167,
  title: 'The most expensive spanning tree',
  known: ['maximum spanning tree', "Kruskal's algorithm", 'reverse-delete algorithm'],
  also: ['MaxST', 'maximum weight spanning tree'],
  level: 'easy',
  tags: ['spanning tree', 'greedy', 'union-find', 'sorting', 'graph'],
  topics: ['mst', 'dsu', 'graphs'],
  about: 'A railway has to close lines, but every town stays connected. Keep open those that carry the most passengers.',

  task: [
    'A railway joins `n` towns, numbered from 0 to `n - 1`. An entry `[a, b, passengers]` in the list `lines` is a line between the towns `a` and `b`, and `passengers` people take it every day, in both directions together. From now on there is only money for `n - 1` lines.',
    'Choose the lines that stay open. It must still be possible to get by train from every town to every other one, perhaps over further towns. Return how many passengers the open lines have in total if you choose them as well as possible. With all lines open, every town can be reached.',
  ],
  call: {
    name: 'mostPassengers',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 2000, most: 7 },
      lines: { type: 'int[][]', label: 'Lines (town, town, passengers)', min: 0, max: 5000, least: 0, upTo: 5000, most: 10 },
    },
    gives: 'int',
    valid({ n, lines }) {
      if (lines.some((l) => l.length !== 3)) return 'Each line needs two towns and its passengers, such as [0, 3, 50].'
      const far = lines.flatMap(ends).find((x) => x >= n)
      if (far !== undefined) return `There is no town ${far}. With ${n} towns the last one is ${n - 1}.`
      if (lines.some(([a, b]) => a === b)) return 'A line joins two different towns.'
      if (lines.some((l) => l[2] < 1)) return 'Each line has at least 1 passenger.'
      const near = nodesOf(n).map(() => []), seen = new Set([0])
      for (const [a, b] of lines) { near[a].push(b); near[b].push(a) }
      for (const x of seen) for (const y of near[x]) seen.add(y)
      const cut = nodesOf(n).find((x) => !seen.has(x))
      if (cut !== undefined) return `Town ${cut} cannot be reached from town 0, even with all lines open.`
    },
  },
  examples: [
    { in: { n: 6, lines: [[2, 3, 3], [0, 1, 9], [4, 5, 5], [0, 2, 7], [1, 4, 4], [3, 5, 2], [1, 2, 8], [3, 4, 6]] }, out: 32, why: 'Keep 0-1, 1-2, 3-4, 4-5 and 1-4: 9 + 8 + 6 + 5 + 4 = 32. The line 0-2 has 7 passengers and is closed all the same, because it only shortens the way over 1.' },
    { in: { n: 3, lines: [[0, 1, 5], [1, 2, 5], [2, 0, 5]] }, out: 10, why: 'Any one of the three lines can be closed.' },
    { in: { n: 3, lines: [[0, 1, 80], [1, 2, 1]] }, out: 81, why: 'Both lines are needed, even the one with a single passenger.' },
  ],
  limits: [
    { is: '1 to 2,000 towns', so: 'Up to 1,999 lines stay open. There is no hope of trying every choice.' },
    { is: '0 to 5,000 lines', so: 'Checking for each line whether it can be closed takes up to 35 million steps. That is still possible, but not the best way.' },
    { is: '1 to 5,000 passengers for each line', met: ({ lines }) => lines.some((l) => l[2] === 5000), so: 'The sum stays below 10 million.' },
  ],
  hints: [
    'Which line would you close first, and what do you have to check before you do it?',
    'Turn it round: begin with no line at all and open one after the other. Which one comes first?',
    'A strong line can still be useless. When exactly is that the case?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'towns, and the passengers of each line' } },
    *steps({ n, lines }) {
      const draw = (say, line = {}, tone = {}, vars = {}) => ({ say, vars, graph: { nodes: nodesOf(n), edges: lines, paths: line, tone } })
      const best = [[0, 1], [1, 2], [3, 4], [4, 5], [1, 4]], strong = [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5]]
      yield draw(`${n} towns and ${lines.length} lines. Only ${n - 1} of them can stay open.`)
      yield draw('The five strongest lines have 35 passengers. But then nobody gets from 0, 1 or 2 to the other three towns.', { bad: strong }, { bad: [0, 1, 2] }, { passengers: 35 })
      yield draw('So close 0-2, because from 0 you also get to 2 over 1. The money is spent on 1-4.', { kept: best.slice(0, 4), gone: [[0, 2]], good: [[1, 4]] }, {}, { passengers: 32 })
      yield draw('Now all towns are connected: 9 + 8 + 6 + 5 + 4 = 32 passengers.', { good: best }, { good: nodesOf(n) }, { passengers: 32 })
      yield draw('No other five lines that connect all towns have more. Return 32.', { good: best }, { good: nodesOf(n) }, { passengers: 32 })
    },
  },
  cases: [
    { name: 'One town', in: { n: 1, lines: [] } },
    { name: 'Only as many lines as needed', in: { n: 5, lines: [[3, 1, 2], [0, 4, 7], [4, 1, 1], [2, 0, 5000]] } },
    { name: 'The weakest line is needed', in: { n: 6, lines: [[0, 1, 9], [1, 2, 9], [2, 0, 9], [3, 4, 9], [4, 5, 9], [5, 3, 9], [2, 3, 1]] } },
    { name: 'All lines are equally strong', in: { n: 4, lines: [[0, 1, 6], [0, 2, 6], [0, 3, 6], [1, 2, 6], [1, 3, 6], [2, 3, 6]] } },
    { name: 'Two lines between the same towns', in: { n: 3, lines: [[0, 1, 4], [1, 0, 6], [1, 2, 3], [2, 1, 2]] } },
    { name: 'One large ring', in: { n: 6, lines: [[0, 1, 5], [1, 2, 8], [2, 3, 4], [3, 4, 9], [4, 5, 7], [5, 0, 6]] } },
    { name: 'Strong pairs, weak lines between them', in: { n: 6, lines: [[0, 1, 90], [2, 3, 80], [4, 5, 70], [1, 2, 3], [3, 4, 2], [5, 0, 1]] } },
  ],
  large: [500, 2000],
  random(r, n = r.int(2, 6)) {
    const lines = Array.from({ length: n - 1 }, (_, i) => [i + 1, r.int(Math.max(0, i - 30), i), r.int(1, n > 7 ? 5000 : 9)])
    if (n > 7) while (lines.length < 2.5 * n) { const a = r.int(0, n - 1); lines.push([a, (a + r.int(1, n - 1)) % n, r.int(1, 5000)]) }
    else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (lines.length < 9 && r.chance(0.5) && !lines.some(([x, y]) => x === b && y === a)) lines.push([a, b, r.int(1, 9)])
    return { n, lines: r.shuffle(lines) }
  },
  worst: (n) => ({ n, lines: Array.from({ length: Math.floor(2.5 * n) }, (_, i) => (i < n - 1 ? [i, i + 1, 5000 - (i % 1000)] : [i % 7, n - 1 - (i % 5), 1 + ((i * 7919) % 3000)])) }),

  approaches: [
    {
      id: 'close-the-weakest',
      name: 'Close the weakest line that is not needed',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'For each of the m lines one search through the railway is made, and it may pass every town and every line.',
      idea: [
        'Sort the lines by passengers and begin with the weakest. Take it out and look whether you still get from one of its ends to the other. If so, it stays closed. If not, it is needed and has to be opened again.',
        'Each line gets its turn once. What remains at the end are the lines that nobody can do without.',
      ],
      right: 'A line is closed only if there is a way round, so the towns stay connected all the time. And that way round together with the line forms a ring in which it is the weakest one, as all weaker lines were settled before. A choice that contains the weakest line of a ring can swap it for another line of that ring and never loses passengers.',
      use: 'When you begin with a finished network and want to take away from it. For a large one it is slow, because each check looks at the whole railway.',
      views: { graph: { type: 'graph', label: 'dashed: closed, green: needed' }, order: { type: 'row', label: 'passengers, the weakest line first' } },
      *steps({ n, lines }) {
        const nodes = nodesOf(n), sorted = [...lines].sort((x, y) => x[2] - y[2]), closed = [], needed = [], cells = sorted.length ? sorted.map((l) => l[2]) : ['']
        let total = 0
        const draw = (at, say, i, line = {}, tone = {}) => ({ at, say, vars: { total }, graph: { nodes, edges: lines, tone, paths: { good: needed.map((k) => ends(sorted[k])), gone: closed.map((k) => ends(sorted[k])), ...line } }, order: { cells, tone: { good: needed, gone: closed, ...(i === undefined ? {} : { now: [i] }) } } })
        yield draw('sort', lines.length ? `Sort the ${many(lines.length, 'line')}, the weakest one first. All of them are still open.` : 'There are no lines.')
        for (let i = 0; i < sorted.length; i++) {
          const [a, b, people] = sorted[i], way = wayBetween(n, sorted.filter((_, k) => k !== i && !closed.includes(k)), a, b)
          if (way) {
            closed.push(i)
            yield draw('close', `${a}-${b} has ${people}. Without it you still get from ${a} to ${b}${way.length > 2 ? ` over ${list(way.slice(1, -1))}` : ' by the other line'}, so it stays closed.`, i, { pair: steps(way), gone: closed.map((k) => ends(sorted[k])).filter(([x, y]) => way.length > 2 || !((x === a && y === b) || (x === b && y === a))) }, { now: [a, b] })
          } else {
            total += people
            needed.push(i)
            yield draw(['close', 'keep'], `${a}-${b} has ${people}. Without it ${b} cannot be reached from ${a}, so open it again. The sum is ${total}.`, i, { now: [[a, b]] }, { now: [a, b] })
          }
        }
        yield draw('end', n === 1 ? 'One town needs no line. The answer is 0.' : `${many(needed.length, 'line')} for ${n} towns stay open. They have ${many(total, 'passenger')}.`, undefined, {}, { good: nodes })
        return total
      },
      code: {
        python: `
def most_passengers(n, lines):
    near = [[] for _ in range(n)]
    for i, (a, b, _) in enumerate(lines):
        near[a].append((b, i))
        near[b].append((a, i))
    is_open = [True] * len(lines)

    def reachable(a, b):
        seen, waiting = {a}, [a]
        while waiting:
            town = waiting.pop()
            for other, i in near[town]:
                if is_open[i] and other not in seen:
                    seen.add(other)
                    waiting.append(other)
        return b in seen

    total = 0
    for i in sorted(range(len(lines)), key=lambda i: lines[i][2]):   #@ sort
        a, b, passengers = lines[i]
        is_open[i] = False                       #@ close
        if not reachable(a, b):                  #@ close
            is_open[i] = True                    #@ keep
            total += passengers                  #@ keep
    return total                                 #@ end
`,
        js: `
function mostPassengers(n, lines) {
  const near = Array.from({ length: n }, () => []);
  lines.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  const isOpen = lines.map(() => true);

  function reachable(a, b) {
    const seen = Array(n).fill(false), waiting = [a];
    seen[a] = true;
    while (waiting.length > 0) {
      for (const [other, i] of near[waiting.pop()]) {
        if (!isOpen[i] || seen[other]) continue;
        seen[other] = true;
        waiting.push(other);
      }
    }
    return seen[b];
  }

  const order = [...lines.keys()].sort((i, j) => lines[i][2] - lines[j][2]);   //@ sort
  let total = 0;
  for (const i of order) {
    const [a, b, passengers] = lines[i];
    isOpen[i] = false;                           //@ close
    if (reachable(a, b)) continue;               //@ close
    isOpen[i] = true;                            //@ keep
    total += passengers;                         //@ keep
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] closed;

  static boolean reachable(int a, int b) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> waiting = new ArrayDeque<>(List.of(a));
    seen[a] = true;
    while (!waiting.isEmpty()) {
      for (int[] next : near.get(waiting.pop())) {
        if (closed[next[1]] || seen[next[0]]) continue;
        seen[next[0]] = true;
        waiting.push(next[0]);
      }
    }
    return seen[b];
  }

  static int mostPassengers(int n, int[][] lines) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    int[][] sorted = lines.clone();              //@ sort
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);  //@ sort
    for (int i = 0; i < sorted.length; i++) {
      near.get(sorted[i][0]).add(new int[] {sorted[i][1], i});
      near.get(sorted[i][1]).add(new int[] {sorted[i][0], i});
    }
    closed = new boolean[sorted.length];

    int total = 0;
    for (int i = 0; i < sorted.length; i++) {
      closed[i] = true;                          //@ close
      if (reachable(sorted[i][0], sorted[i][1])) continue;   //@ close
      closed[i] = false;                         //@ keep
      total += sorted[i][2];                     //@ keep
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

bool reachable(const vector<vector<pair<int, int>>>& near, const vector<bool>& closed,
               int a, int b) {
  vector<bool> seen(near.size(), false);
  vector<int> waiting{a};
  seen[a] = true;
  while (!waiting.empty()) {
    int town = waiting.back();
    waiting.pop_back();
    for (auto [other, i] : near[town]) {
      if (closed[i] || seen[other]) continue;
      seen[other] = true;
      waiting.push_back(other);
    }
  }
  return seen[b];
}

int mostPassengers(int n, vector<vector<int>> lines) {
  sort(lines.begin(), lines.end(),               //@ sort
       [](const auto& x, const auto& y) { return x[2] < y[2]; });
  vector<vector<pair<int, int>>> near(n);
  for (int i = 0; i < (int)lines.size(); i++) {
    near[lines[i][0]].push_back({lines[i][1], i});
    near[lines[i][1]].push_back({lines[i][0], i});
  }
  vector<bool> closed(lines.size(), false);

  int total = 0;
  for (size_t i = 0; i < lines.size(); i++) {
    closed[i] = true;                            //@ close
    if (reachable(near, closed, lines[i][0], lines[i][1])) continue;   //@ close
    closed[i] = false;                           //@ keep
    total += lines[i][2];                        //@ keep
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'open-the-strongest',
      name: 'Open the strongest lines first',
      time: 'O(m log m)', space: 'O(n + m)',
      cost: 'Nearly all of the time goes into sorting the m lines. After that each line needs two short climbs.',
      idea: [
        'Begin with an empty map and go through the lines from the strongest to the weakest. If a line joins two groups of towns, open it. If its two towns can reach each other already, skip it.',
        'Union-find answers that question without a search: every town points to a parent, and towns of one group have the same top. This is the method of Kruskal, only with the order turned round.',
      ],
      right: 'When a line joins two groups, all stronger lines were looked at before, and none of them leads out of either group. So whoever wants to connect these towns finds nothing stronger. A line that is skipped would close a ring with lines that are all at least as strong, so it is the right one to do without.',
      use: 'Whenever you look for the largest instead of the smallest sum. The same tree also has the strongest weakest link between any two towns, which helps with bandwidth or loads.',
      views: { graph: { type: 'graph', label: 'green: open, dashed: closed' }, groups: { type: 'sets', label: 'the groups: each arrow leads to a parent' } },
      *steps({ n, lines }) {
        const nodes = nodesOf(n), parent = nodesOf(n), open = [], closed = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        let total = 0
        const draw = (at, say, now, tone = {}, spots = {}) => ({ at, say, vars: { total, open: open.length }, graph: { nodes, edges: lines, paths: { good: open, gone: closed, now: now ? [ends(now)] : [] }, tone: { now: now ? ends(now) : [], ...spots } }, groups: { parent, tone } })
        yield draw('sort', lines.length ? `Sort the ${many(lines.length, 'line')}, the strongest one first. No line is open yet.` : 'There are no lines.')
        for (const line of [...lines].sort((x, y) => y[2] - x[2])) {
          const [a, b, people] = line, [ta, tb] = [top(a), top(b)]
          if (ta === tb) {
            closed.push(ends(line))
            yield draw('next', `${a}-${b} has ${people}, but both towns are in the group of ${ta} already. Leave it closed.`, line, { bad: [a, b] })
            continue
          }
          parent[ta] = tb
          total += people
          open.push(ends(line))
          yield draw(['next', 'open'], `${a}-${b} has ${people} and joins two groups. Open it, the sum is ${total}.`, line, { good: [ta, tb] })
          if (open.length === n - 1) break
        }
        yield draw('end', n === 1 ? 'One town needs no line. The answer is 0.' : `${many(open.length, 'line')} for ${n} towns, so there is one group left. The answer is ${total}.`, undefined, {}, { good: nodes })
        return total
      },
      code: {
        python: `
def most_passengers(n, lines):
    parent = list(range(n))

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = opened = 0
    for a, b, passengers in sorted(lines, key=lambda line: -line[2]):   #@ sort
        a, b = top(a), top(b)                    #@ next
        if a != b:                               #@ next
            parent[a] = b                        #@ open
            total += passengers                  #@ open
            opened += 1                          #@ open
            if opened == n - 1:
                break
    return total                                 #@ end
`,
        js: `
function mostPassengers(n, lines) {
  const parent = Array.from({ length: n }, (_, i) => i);

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  let total = 0, opened = 0;
  for (const [p, q, passengers] of [...lines].sort((x, y) => y[2] - x[2])) {   //@ sort
    const a = top(p), b = top(q);                //@ next
    if (a === b) continue;                       //@ next
    parent[a] = b;                               //@ open
    total += passengers;                         //@ open
    if (++opened === n - 1) break;               //@ open
  }
  return total;                                  //@ end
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

  static int mostPassengers(int n, int[][] lines) {
    parent = new int[n];
    for (int x = 0; x < n; x++) parent[x] = x;
    int[][] sorted = lines.clone();              //@ sort
    Arrays.sort(sorted, (x, y) -> y[2] - x[2]);  //@ sort

    int total = 0, opened = 0;
    for (int[] line : sorted) {
      int a = top(line[0]), b = top(line[1]);    //@ next
      if (a == b) continue;                      //@ next
      parent[a] = b;                             //@ open
      total += line[2];                          //@ open
      if (++opened == n - 1) break;              //@ open
    }
    return total;                                //@ end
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

int mostPassengers(int n, vector<vector<int>> lines) {
  vector<int> parent(n);
  iota(parent.begin(), parent.end(), 0);
  sort(lines.begin(), lines.end(),               //@ sort
       [](const auto& x, const auto& y) { return x[2] > y[2]; });

  int total = 0, opened = 0;
  for (const auto& line : lines) {
    int a = top(parent, line[0]), b = top(parent, line[1]);   //@ next
    if (a == b) continue;                        //@ next
    parent[a] = b;                               //@ open
    total += line[2];                            //@ open
    if (++opened == n - 1) break;                //@ open
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the strongest lines without a look at rings',
      js: `
function mostPassengers(n, lines) {
  return [...lines].sort((x, y) => y[2] - x[2]).slice(0, n - 1).reduce((s, l) => s + l[2], 0);
}
`,
    },
    {
      name: 'Keeps only the strongest line of each town',
      js: `
function mostPassengers(n, lines) {
  const kept = new Set();
  for (let town = 0; town < n; town++) {
    let best = null;
    for (const l of lines) if ((l[0] === town || l[1] === town) && (!best || l[2] > best[2])) best = l;
    if (best) kept.add(best);
  }
  return [...kept].reduce((s, l) => s + l[2], 0);
}
`,
    },
    {
      name: 'Sorts from the weakest to the strongest',
      js: `
function mostPassengers(n, lines) {
  const parent = Array.from({ length: n }, (_, i) => i), top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let total = 0;
  for (const [a, b, p] of [...lines].sort((x, y) => x[2] - y[2])) {
    const s = top(a), t = top(b);
    if (s !== t) { parent[s] = t; total += p; }
  }
  return total;
}
`,
    },
    {
      name: 'Closes the weakest line of each town',
      js: `
function mostPassengers(n, lines) {
  const closed = new Set();
  for (let town = 0; town < n; town++) {
    const mine = lines.filter((l) => l[0] === town || l[1] === town);
    if (mine.length > 1 && lines.length - closed.size > n - 1) closed.add(mine.reduce((a, b) => (b[2] < a[2] ? b : a)));
  }
  return lines.filter((l) => !closed.has(l)).reduce((s, l) => s + l[2], 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the n - 1 strongest lines', text: 'Strong lines often lie close together and form rings. Then some of the money goes into a line that brings nobody anywhere new, and it is missing for a town further out.', wrong: 'Keeps the strongest lines without a look at rings', shows: { n: 4, lines: [[0, 1, 9], [1, 2, 8], [2, 0, 7], [2, 3, 1]] } },
    { title: 'Deciding for each town alone', text: 'The strongest line of each town is always part of a best choice. But these lines may leave several groups, and nobody opens a line between the groups.', wrong: 'Keeps only the strongest line of each town', shows: { n: 4, lines: [[0, 1, 9], [2, 3, 8], [1, 2, 1]] } },
    { title: 'Leaving the order as it was', text: 'If you copy the method for the cheapest network, the order has to be turned round. Otherwise you find the choice with the fewest passengers.', wrong: 'Sorts from the weakest to the strongest', shows: { n: 3, lines: [[0, 1, 5], [1, 2, 3], [2, 0, 1]] } },
    { title: 'Closing without a check', text: 'The weakest line of a town may be the only one that leads on from there. Before you close a line, look whether there is a way round.' },
  ],
  questions: [
    { q: 'Can I use a finished function for the minimum spanning tree?', a: 'Yes. Give it the numbers with a minus in front of them. The smallest sum of the negative numbers is the largest one of the real numbers. Nothing in the method needs positive lengths.' },
    { q: 'Is that also the longest way through all towns?', a: 'No. A tree may branch as often as it likes. The longest way that visits every town once is another question, and no fast method is known for it.' },
    { q: 'What else is the largest tree good for?', a: 'For any two towns, the way inside it is the one whose weakest line is as strong as possible. So it tells you the heaviest load that can be sent from one town to another when each line only bears a certain weight.' },
    { q: 'What if several lines are equally strong?', a: 'Then different choices can be the best ones, depending on which comes first. The sum is always the same.' },
  ],
  related: ['cheapest-network-that-connects-all', 'is-it-a-spanning-tree', 'connect-points-on-a-map'],
}
