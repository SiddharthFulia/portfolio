const list = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n) => (n === 1 ? '1 group' : `${n} groups`)

export default {
  rank: 2,
  title: 'Count the connected groups',
  known: ['connected components', 'union-find', 'disjoint set union'],
  also: ['number of components in a graph'],
  level: 'medium',
  tags: ['union-find', 'depth-first search', 'graph'],
  topics: ['dsu', 'graph-traversal', 'graphs'],
  about: 'Points and links between them: how many separate groups are there? With a walk, and with union-find.',

  task: [
    'Children are out on a trip. Friends stay together, and so do friends of friends. How many groups does that make? Here each child is a point, and each friendship is a link.',
    'There are `n` points, numbered from 0 to `n - 1`, and a list of `links`. A link `[a, b]` connects the points `a` and `b` in both directions.',
    'Two points belong to the same group when you can get from one to the other over any number of links. A point without links is a group of its own. Return how many groups there are.',
  ],
  call: {
    name: 'countGroups',
    takes: {
      n: { type: 'int', label: 'Points', min: 1, max: 50000, most: 9 },
      links: { type: 'int[][]', label: 'Links', min: 0, max: 49999, least: 0, upTo: 100000, most: 11 },
    },
    gives: 'int',
    valid({ n, links }) {
      if (links.some((l) => l.length !== 2)) return 'Each link needs two points, such as [0, 3].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no point ${far}. With ${n} points the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, links: [[0, 1], [2, 3], [4, 1], [3, 5], [0, 4]] }, out: 3, why: '0, 1 and 4 hang together, so do 2, 3 and 5. Point 6 has no link and is the third group.' },
    { in: { n: 4, links: [[0, 1], [1, 2], [2, 3]] }, out: 1, why: 'A chain is one group, although 0 and 3 are not linked directly.' },
    { in: { n: 3, links: [] }, out: 3, why: 'Without links every point is alone.' },
  ],
  limits: [
    { is: '1 to 50,000 points', so: 'Asking for each pair of points whether they are connected would be over a billion questions.' },
    { is: '0 to 100,000 links', so: 'Each link may be looked at a few times, not once for every point.' },
    { is: 'The same link may appear twice, and a link may lead from a point to itself' },
  ],
  hints: [
    'Start at any point and mark everything you can reach. What does that give you, and which point would you take next?',
    'Or turn it around: without links there are n groups. When does a link make the number smaller, and when not?',
    'You need a quick way to tell whether two points are in the same group already. Give each group one point that stands for it.',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'points and links' } },
    *steps({ n, links }) {
      const nodes = Array.from({ length: n }, (_, i) => i), draw = (say, tone = {}, paths = {}) => ({ say, graph: { nodes, edges: links, tone, paths } })
      yield draw(`${n} children, 0 to ${n - 1}. Each of the ${links.length} links says that two of them are friends.`)
      yield draw('0 stays with 1, and 1 stays with 4. So 0 and 4 would be together even without a link of their own.', { now: [0, 1, 4] }, { now: [[0, 1], [1, 4]] })
      yield draw('So 0, 1 and 4 are one group. The link between 0 and 4 brings nobody new.', { good: [0, 1, 4] }, { good: [[0, 1], [1, 4]], gone: [[0, 4]] })
      yield draw('2, 3 and 5 are the second group. No link leads from it to the first.', { good: [0, 1, 4], pair: [2, 3, 5] }, { pair: [[2, 3], [3, 5]] })
      yield draw('6 has no link. It counts as a group too, all by itself.', { good: [0, 1, 4], pair: [2, 3, 5], kept: [6] })
      yield draw('Asked for is only the number of groups: 3.', { good: [0, 1, 4], pair: [2, 3, 5], kept: [6] })
    },
  },
  cases: [
    { name: 'One point', in: { n: 1, links: [] } },
    { name: 'A link to itself', in: { n: 3, links: [[1, 1]] } },
    { name: 'The same link three times', in: { n: 4, links: [[2, 3], [3, 2], [2, 3]] } },
    { name: 'A ring', in: { n: 6, links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] } },
    { name: 'Two groups that meet late', in: { n: 8, links: [[0, 1], [2, 3], [4, 3], [1, 3], [5, 1], [0, 5], [2, 4]] } },
    { name: 'All linked to one', in: { n: 8, links: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 9)) {
    const links = r.list(n > 9 ? n : r.int(0, Math.min(10, n + 2)), () => [r.int(0, n - 1), r.int(0, n - 1)])
    return { n, links }
  },
  worst: (n) => ({ n, links: Array.from({ length: 2 * n }, (_, i) => [(i * 7) % n, (i * 13 + 1) % n]) }),

  approaches: [
    {
      id: 'walk-each-group',
      name: 'Walk through each group',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'With m links: each point is entered once, and each link is looked at from both of its ends.',
      idea: [
        'Ask one child for its friends, then those for theirs, until nobody new turns up: that is one whole group. For this, write down for each point who its neighbours are. Then go through the points in order. A point that nobody has reached yet starts a new group.',
        'From there walk to every neighbour, to their neighbours, and so on, and mark all of them as reached. A stack holds the points whose neighbours are still to be looked at.',
      ],
      right: 'The walk from a point reaches exactly the points of its group: it follows every link, and it cannot leave the group because no link does. So each group is counted once, by its first point, and all its other points are already marked when their turn comes.',
      use: 'The first choice when all links are known before you start. It also tells you which points are in each group.',
      views: { graph: { type: 'graph', label: 'points and links' }, waiting: { type: 'stack', label: 'still to visit' } },
      *steps({ n, links }) {
        const near = Array.from({ length: n }, () => [])
        for (const [a, b] of links) { near[a].push(b); near[b].push(a) }
        const nodes = near.map((_, i) => i), done = [], waiting = [], reached = new Set(), used = []
        let groups = 0, old = 0
        const draw = (at, say, now = []) => ({
          at, say, vars: { groups },
          graph: { nodes, edges: links, tone: { good: done, kept: waiting, now }, paths: { good: used } },
          waiting: { cells: waiting },
        })
        yield draw('near', 'Note for each point which neighbours it has. Nobody is reached yet.')
        for (let start = 0; start < n; start++) {
          if (reached.has(start)) continue
          groups++
          reached.add(start)
          waiting.push(start)
          const known = nodes.slice(old + 1, start)
          old = start
          yield draw('start', start ? `${known.length ? `${known.length > 4 ? `${known[0]} to ${known.at(-1)}` : list(known)} ${known.length === 1 ? 'is' : 'are'} reached already. ` : ''}No walk has reached ${start}, so no link leads there from the groups before. It starts group ${groups}.` : `Begin with point ${start}. It starts group ${groups}.`, [start])
          while (waiting.length) {
            const point = waiting.pop(), fresh = [...new Set(near[point])].filter((x) => !reached.has(x))
            for (const other of fresh) {
              reached.add(other)
              waiting.push(other)
              used.push([point, other])
            }
            if (fresh.length) {
              yield draw('visit', `Take ${point} from the stack. New from here: ${list(fresh)}.`, [point])
              done.push(point)
              continue
            }
            // Points that lead to nothing new leave in one step
            const out = [point]
            while (waiting.length && near[waiting.at(-1)].every((x) => reached.has(x))) out.push(waiting.pop())
            yield draw('visit', `Take ${list(out)} from the stack. ${out.length > 1 ? 'They lead' : 'It leads'} to nobody new.${waiting.length ? '' : ` The stack is empty, so group ${groups} is complete.`}`, out)
            done.push(...out)
          }
        }
        yield draw('end', `Every point is reached. There ${groups === 1 ? 'is' : 'are'} ${many(groups)}.`)
        return groups
      },
      code: {
        python: `
def count_groups(n, links):
    near = [[] for _ in range(n)]        #@ near
    for a, b in links:
        near[a].append(b)
        near[b].append(a)

    reached = [False] * n
    groups = 0
    for start in range(n):
        if reached[start]:
            continue
        groups += 1                      #@ start
        reached[start] = True            #@ start
        waiting = [start]                #@ start
        while waiting:
            point = waiting.pop()        #@ visit
            for other in near[point]:    #@ visit
                if not reached[other]:   #@ visit
                    reached[other] = True
                    waiting.append(other)
    return groups                        #@ end
`,
        js: `
function countGroups(n, links) {
  const near = Array.from({ length: n }, () => []);   //@ near
  for (const [a, b] of links) {
    near[a].push(b);
    near[b].push(a);
  }

  const reached = Array(n).fill(false);
  let groups = 0;
  for (let start = 0; start < n; start++) {
    if (reached[start]) continue;
    groups++;                                         //@ start
    reached[start] = true;                            //@ start
    const waiting = [start];                          //@ start
    while (waiting.length > 0) {
      const point = waiting.pop();                    //@ visit
      for (const other of near[point]) {              //@ visit
        if (!reached[other]) {                        //@ visit
          reached[other] = true;
          waiting.push(other);
        }
      }
    }
  }
  return groups;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGroups(int n, int[][] links) {
    List<List<Integer>> near = new ArrayList<>();     //@ near
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] link : links) {
      near.get(link[0]).add(link[1]);
      near.get(link[1]).add(link[0]);
    }

    boolean[] reached = new boolean[n];
    int groups = 0;
    for (int start = 0; start < n; start++) {
      if (reached[start]) continue;
      groups++;                                       //@ start
      reached[start] = true;                          //@ start
      Deque<Integer> waiting = new ArrayDeque<>();    //@ start
      waiting.push(start);                            //@ start
      while (!waiting.isEmpty()) {
        int point = waiting.pop();                    //@ visit
        for (int other : near.get(point)) {           //@ visit
          if (!reached[other]) {                      //@ visit
            reached[other] = true;
            waiting.push(other);
          }
        }
      }
    }
    return groups;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countGroups(int n, const vector<vector<int>>& links) {
  vector<vector<int>> near(n);             //@ near
  for (const auto& link : links) {
    near[link[0]].push_back(link[1]);
    near[link[1]].push_back(link[0]);
  }

  vector<bool> reached(n, false);
  int groups = 0;
  for (int start = 0; start < n; start++) {
    if (reached[start]) continue;
    groups++;                              //@ start
    reached[start] = true;                 //@ start
    vector<int> waiting{start};            //@ start
    while (!waiting.empty()) {
      int point = waiting.back();          //@ visit
      waiting.pop_back();                  //@ visit
      for (int other : near[point]) {      //@ visit
        if (!reached[other]) {             //@ visit
          reached[other] = true;
          waiting.push_back(other);
        }
      }
    }
  }
  return groups;                           //@ end
}
`,
      },
    },
    {
      id: 'union-find',
      name: 'Join sets with union-find',
      time: 'O(n + m · α(n))', space: 'O(n)',
      cost: 'α(n) is practically constant: it stays below 5 for any number of points you will ever meet. So a link costs a handful of steps on average.',
      idea: [
        'Start with n groups of one point each. Every point has a parent. The one at the top of a group is its own parent, and it speaks for the whole group. Each group has exactly **one top**, so there are as many groups as tops.',
        'For each link, climb from both ends to the top and compare only these two. Different tops mean two groups become one: the top of the smaller group is hung below the top of the larger one. It is no top any more, so the count goes down by one. The same top means the link changes nothing.',
        'While climbing, every second point on the way is hung one level higher, below the parent of its parent. That keeps later climbs short. In a chain 2, 1, 0 the 2 would then hang directly below 0. In the example no point hangs that deep.',
      ],
      right: 'After each link, two points have the same top exactly when the links read so far connect them: joining two tops puts just these two groups together, and nothing else moves between groups. The count starts at n and drops only when two groups really become one.',
      use: 'When links arrive one after the other and you want the number of groups after each of them. It needs no list of neighbours, and the walk would have to begin again after every link.',
      views: { graph: { type: 'graph', label: 'points and links, the tops are marked' }, sets: { type: 'sets', label: 'parents: each colour is one group' } },
      *steps({ n, links }) {
        const parent = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1), nodes = [...parent], used = [], idle = []
        let groups = n
        const tops = () => parent.filter((q, i) => q === i)
        const draw = (at, say, tone = {}, extra = {}, link) => ({
          at, say, vars: { groups, ...extra },
          graph: { nodes, edges: links, tone: { good: tops() }, paths: { kept: used, gone: idle, now: link ? [link] : [] } },
          sets: { parent, notes: Object.fromEntries(parent.map((q, i) => [i, `size ${size[i]}`]).filter(([i]) => parent[i] === i)), tone },
        })
        yield draw('start', `Every point is its own parent, so each is the top of a group of one. ${n} ${n === 1 ? 'top means' : 'tops mean'} ${many(n)}.`)
        for (const [nr, [a, b]] of links.entries()) {
          const found = []
          yield draw('link', a === b ? `Next link: from ${a} to ${a}.` : nr ? `Next link: ${a} and ${b}. Who are their tops?` : `First link: ${a} and ${b}. Are they in one group already? A group has only one top, so compare the tops.`, { now: [a, b] }, { a, b }, [a, b])
          for (let x of [a, b]) {
            const from = x
            while (parent[x] !== x) {
              if (parent[parent[x]] !== parent[x]) {
                const old = parent[x]
                parent[x] = parent[old]
                yield draw('climb', `${x} hangs below ${old}. Move it one level up, below ${parent[x]}. That keeps the next climb short.`, { now: [x], pair: [parent[x]] }, { a, b }, [a, b])
              }
              x = parent[x]
            }
            found.push(x)
            if (from !== x) yield draw('climb', `${from} is no top itself. Climb: the top above it is ${x}.`, { now: [from], good: [x] }, { a, b }, [a, b])
          }
          let [ra, rb] = found
          if (ra === rb) {
            idle.push([a, b])
            yield draw('same', a === b ? `The link leads from ${a} to itself. Nothing changes.` : `${a} and ${b} have the same top ${ra}, so they are in one group already. No top is lost: still ${many(groups)}.`, { pair: [a, b], good: [ra] }, { a, b }, [a, b])
            continue
          }
          if (size[ra] < size[rb]) [ra, rb] = [rb, ra]
          const reason = size[ra] > size[rb] ? `The group of ${ra} has ${size[ra]} points, that of ${rb} only ${size[rb]}` : used.length ? 'Both groups are of the same size' : 'Both have one point, so either may go below the other'
          parent[rb] = ra
          size[ra] += size[rb]
          groups--
          used.push([a, b])
          yield draw('join', `Different tops${used.length > 1 ? '' : `, ${ra} and ${rb}`}: two groups become one. ${reason}. Hang ${rb} below ${ra}. It is no top any more: ${groups + 1} - 1 = ${many(groups)}.`, { good: [ra], now: [rb] }, { a, b }, [a, b])
        }
        yield draw('end', `All links are read. ${groups === 1 ? 'Only the top' : 'The tops'} ${groups > 9 ? '' : `${list(tops())} `}${groups === 1 ? 'is' : 'are'} left: ${many(groups)}.`)
        return groups
      },
      code: {
        python: `
def count_groups(n, links):
    parent = list(range(n))                   #@ start
    size = [1] * n                            #@ start

    def top(x):
        while parent[x] != x:                 #@ climb
            parent[x] = parent[parent[x]]     #@ climb
            x = parent[x]                     #@ climb
        return x

    groups = n                                #@ start
    for a, b in links:                        #@ link
        a, b = top(a), top(b)                 #@ link
        if a == b:                            #@ same
            continue                          #@ same
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a                         #@ join
        size[a] += size[b]                    #@ join
        groups -= 1                           #@ join
    return groups                             #@ end
`,
        js: `
function countGroups(n, links) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ start
  const size = Array(n).fill(1);                           //@ start

  function top(x) {
    while (parent[x] !== x) {                              //@ climb
      parent[x] = parent[parent[x]];                       //@ climb
      x = parent[x];                                       //@ climb
    }
    return x;
  }

  let groups = n;                                          //@ start
  for (const [p, q] of links) {                            //@ link
    let a = top(p), b = top(q);                            //@ link
    if (a === b) continue;                                 //@ same
    if (size[a] < size[b]) [a, b] = [b, a];
    parent[b] = a;                                         //@ join
    size[a] += size[b];                                    //@ join
    groups--;                                              //@ join
  }
  return groups;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] parent, size;

  static int top(int x) {
    while (parent[x] != x) {                  //@ climb
      parent[x] = parent[parent[x]];          //@ climb
      x = parent[x];                          //@ climb
    }
    return x;
  }

  static int countGroups(int n, int[][] links) {
    parent = new int[n];                      //@ start
    size = new int[n];                        //@ start
    for (int i = 0; i < n; i++) {             //@ start
      parent[i] = i;                          //@ start
      size[i] = 1;                            //@ start
    }

    int groups = n;                           //@ start
    for (int[] link : links) {                //@ link
      int a = top(link[0]), b = top(link[1]); //@ link
      if (a == b) continue;                   //@ same
      if (size[a] < size[b]) {
        int t = a; a = b; b = t;
      }
      parent[b] = a;                          //@ join
      size[a] += size[b];                     //@ join
      groups--;                               //@ join
    }
    return groups;                            //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

struct Groups {
  vector<int> parent, size;
  Groups(int n) : parent(n), size(n, 1) {              //@ start
    iota(parent.begin(), parent.end(), 0);             //@ start
  }
  int top(int x) {
    while (parent[x] != x) {                           //@ climb
      parent[x] = parent[parent[x]];                   //@ climb
      x = parent[x];                                   //@ climb
    }
    return x;
  }
};

int countGroups(int n, const vector<vector<int>>& links) {
  Groups sets(n);
  int groups = n;                                      //@ start
  for (const auto& link : links) {                     //@ link
    int a = sets.top(link[0]), b = sets.top(link[1]);  //@ link
    if (a == b) continue;                              //@ same
    if (sets.size[a] < sets.size[b]) swap(a, b);
    sets.parent[b] = a;                                //@ join
    sets.size[a] += sets.size[b];                      //@ join
    groups--;                                          //@ join
  }
  return groups;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every link as a join',
      js: `
function countGroups(n, links) {
  return Math.max(1, n - links.length);
}
`,
    },
    {
      name: 'Joins the points, not their tops',
      js: `
function countGroups(n, links) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let groups = n;
  for (const [a, b] of links) {
    if (find(a) !== find(b)) {
      parent[b] = a;
      groups--;
    }
  }
  return groups;
}
`,
    },
    {
      name: 'Forgets the points without links',
      js: `
function countGroups(n, links) {
  const parent = new Map();
  const find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  for (const [a, b] of links) {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    parent.set(find(a), find(b));
  }
  return [...parent.keys()].filter((x) => parent.get(x) === x).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining the points instead of their tops', text: '`parent[b] = a` for the points of the link tears `b` away from its old group. Always climb to both tops first and join those.', wrong: 'Joins the points, not their tops', shows: { n: 3, links: [[0, 1], [2, 1], [0, 2]] } },
    { title: 'Counting links instead of joins', text: 'A link inside a group changes nothing. Lower the count only when the two tops are different.', wrong: 'Counts every link as a join', shows: { n: 4, links: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Forgetting points without links', text: 'They never appear in the list, yet each of them is a group. Counting down from `n`, or walking over all points, takes care of it.', wrong: 'Forgets the points without links', shows: { n: 4, links: [[0, 1]] } },
    { title: 'Marking a point too late', text: 'In the walk, mark a point when it goes onto the stack. If you wait until it is taken off, it can be put there many times.' },
  ],
  questions: [
    { q: 'What is union-find?', a: 'A way to keep track of groups that only ever grow together. It knows two operations: find the top of a group, and join two groups. Other names are disjoint sets and disjoint set union.' },
    { q: 'Why hang the smaller group below the larger one?', a: 'A point sinks one level only when its group is joined to one that is at least as large, so its group doubles in size each time. That can happen at most log n times, and no climb is longer.' },
    { q: 'Should I take the walk or union-find?', a: 'If all links are there from the start, both are fine and the walk is easier to extend. If links come in one by one and you need the count in between, use union-find.' },
    { q: 'Can union-find take links away again?', a: 'Not directly. If all changes are known beforehand, a common trick is to read them backwards, so that removing becomes adding.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'level-order-of-a-tree'],
}
