const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const ends = ([a, b]) => [a, b]
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const lamps = (xs) => `${xs.length === 1 ? 'lamp' : 'lamps'} ${list(xs)}`

export default {
  rank: 166,
  title: 'Check for a spanning tree',
  also: ['graph valid tree', 'is it a spanning tree', 'spanning tree weight', 'check for a tree', 'cycle in an undirected graph'],
  level: 'easy',
  sections: ['tree-techniques', 'graph-search'],
  tags: ['spanning tree', 'graph', 'union-find', 'depth-first search'],
  topics: ['mst', 'dsu', 'graph-traversal', 'graphs'],
  about: 'A plan shows the cables between the lamps of a garden. Does every lamp get power, and is no cable there for nothing?',

  task: [
    'In a garden there are `n` lamps, numbered from 0 to `n - 1`. Lamp 0 hangs on the socket. The plan `cables` says how the lamps are joined: `[a, b, metres]` is a cable between the lamps `a` and `b`, and power runs through it in both directions.',
    'The plan is good if every lamp gets power and no cables form a ring, because in a ring one cable would be there for nothing. Return how many metres of cable a good plan needs in total. If the plan is not good, return -1.',
  ],
  call: {
    name: 'cableForPlan',
    takes: {
      n: { type: 'int', label: 'Lamps', min: 1, max: 10000, most: 8 },
      cables: { type: 'int[][]', label: 'Cables (lamp, lamp, metres)', min: 0, max: 9999, least: 0, upTo: 20000, most: 10 },
    },
    gives: 'int',
    valid({ n, cables }) {
      if (cables.some((c) => c.length !== 3)) return 'Each cable needs two lamps and its metres, such as [0, 3, 5].'
      const far = cables.flatMap(ends).find((x) => x >= n)
      if (far !== undefined) return `There is no lamp ${far}. With ${n} lamps the last one is ${n - 1}.`
      if (cables.some(([a, b]) => a === b)) return 'A cable joins two different lamps.'
      if (cables.some((c) => c[2] < 1 || c[2] > 100)) return 'Each cable has 1 to 100 metres.'
    },
  },
  examples: [
    { in: { n: 7, cables: [[0, 2, 4], [5, 1, 3], [2, 5, 6], [2, 3, 2], [3, 6, 5], [4, 6, 1]] }, out: 21, why: 'Power gets from 0 to 2, from there over 5 to 1 and over 3 and 6 to 4. There is no ring, so the answer is 4 + 3 + 6 + 2 + 5 + 1 = 21.' },
    { in: { n: 6, cables: [[0, 1, 4], [1, 2, 3], [2, 0, 5], [4, 3, 2], [1, 3, 6]] }, out: -1, why: 'Five cables for six lamps is the right number. But 0, 1 and 2 form a ring, and lamp 5 stays dark.' },
    { in: { n: 4, cables: [[0, 1, 2], [0, 2, 2], [0, 3, 2], [2, 3, 1]] }, out: -1, why: 'All lamps get power, but 0, 2 and 3 form a ring. One of its cables could be left out.' },
  ],
  limits: [
    { is: '1 to 10,000 lamps', so: 'If you walked anew from the socket to each lamp, that would be up to 100 million steps. A single walk visits them all.' },
    { is: '0 to 20,000 cables' },
    { is: '1 to 100 metres for each cable', met: ({ cables }) => cables.some((c) => c[2] === 1) && cables.some((c) => c[2] === 100), so: 'A good plan needs 999,900 metres at most.' },
  ],
  hints: [
    'Draw a good plan for three lamps, then add a fourth lamp to it. How many cables does each of the two plans have?',
    'If there are too few cables, some lamp has to stay dark. What can you say if there are too many?',
    'The right number of cables is not enough yet. What else do you have to check, and why is a single one of the two conditions sufficient then?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'lamps, and the metres of each cable' } },
    *steps({ n, cables }) {
      const nodes = nodesOf(n)
      const draw = (say, tone = {}, line = {}, vars = {}, edges = cables) => ({ say, vars, graph: { nodes, edges, tone, paths: line } })
      yield draw(`${n} lamps and ${cables.length} cables. Lamp 0 hangs on the socket.`, { now: [0] })
      yield draw('Power gets to lamp 4 over 2, 3 and 6. In the same way it gets to each of the others.', { good: [0, 2, 3, 6, 4] }, { good: [[0, 2], [2, 3], [3, 6], [6, 4]] })
      yield draw('With one more cable from 1 to 3 there would be a ring: 2, 5, 1, 3. Then one of its cables would be there for nothing, so -1.', { bad: [2, 5, 1, 3] }, { bad: [[2, 5], [5, 1], [1, 3], [3, 2]] }, {}, [...cables, [1, 3]])
      yield draw('Without the cable from 3 to 6 there is no ring, but 4 and 6 are dark. That is not good either.', { good: [0, 1, 2, 3, 5], bad: [4, 6] }, {}, {}, cables.filter(([a, b]) => !(a === 3 && b === 6)))
      yield draw('The plan as it was given is good. Add up its metres: 4 + 3 + 6 + 2 + 5 + 1 = 21.', { good: nodes }, { good: cables.map(ends) }, { metres: 21 })
    },
  },
  cases: [
    { name: 'One lamp, no cable', in: { n: 1, cables: [] } },
    { name: 'Two lamps, no cable', in: { n: 2, cables: [] } },
    { name: 'The same cable twice', in: { n: 4, cables: [[0, 1, 5], [1, 0, 5], [2, 3, 1]] } },
    { name: 'A ring at the socket', in: { n: 7, cables: [[0, 1, 2], [1, 2, 2], [2, 0, 2], [3, 4, 2], [4, 5, 2], [5, 6, 2]] } },
    { name: 'Nothing leaves the socket', in: { n: 5, cables: [[1, 2, 3], [2, 3, 3], [3, 4, 3]] } },
    { name: 'A ring away from the socket', in: { n: 5, cables: [[0, 1, 1], [2, 3, 1], [3, 4, 1], [4, 2, 1]] } },
    { name: 'All cables at one lamp', in: { n: 5, cables: [[4, 0, 100], [4, 1, 100], [4, 2, 100], [4, 3, 100]] } },
    { name: 'A chain, the last cable first', in: { n: 6, cables: [[4, 5, 1], [3, 4, 2], [2, 3, 3], [1, 2, 4], [0, 1, 5]] } },
    { name: 'Two pieces without a ring', in: { n: 6, cables: [[0, 1, 2], [1, 2, 2], [3, 4, 2], [4, 5, 2]] } },
    { name: 'One cable too many at the end', in: { n: 4, cables: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 0, 3]] } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(1, 7)) {
    const cables = r.shuffle(Array.from({ length: n - 1 }, (_, i) => (r.chance(0.5) ? [i + 1, r.int(0, i), r.int(1, n > 8 ? 100 : 9)] : [r.int(0, i), i + 1, r.int(1, n > 8 ? 100 : 9)])))
    if (n < 3 || n > 8 || r.chance(0.55)) return { n, cables }
    const more = () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, 9)] }
    const how = r.int(1, 3)
    if (how !== 1) cables.pop()
    if (how !== 2) cables.push(more())
    return { n, cables }
  },
  worst: (n) => ({ n, cables: [...Array.from({ length: n - 1 }, (_, i) => [n - 1 - i, n - 2 - i, 100]), ...Array.from({ length: Math.max(0, 20000 - n + 1) }, (_, i) => [i % (n - 1), n - 1, 1])].slice(0, n === 10000 ? 20000 : n - 1) }),

  approaches: [
    {
      id: 'count-then-walk',
      name: 'Count the cables, then walk through',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'With m cables, the neighbours are written down in m steps. The walk visits each lamp once and looks at each cable from both ends.',
      idea: [
        'A plan without a ring that reaches all lamps always has exactly n - 1 cables. So count them first. If the number is wrong, the answer is -1.',
        'Then walk from lamp 0 along the cables and mark each lamp you come to. If you have been to all of them at the end, the plan is good, and the metres are added up.',
      ],
      right: 'Each new lamp needs at least one cable that leads to it, so n lamps are reached with n - 1 cables at the least. If there were a ring among n - 1 cables, one of them could be taken away without a lamp going dark. Then n - 2 would be enough, and that cannot be. So the right number together with all lamps lit leaves no room for a ring.',
      use: 'When the whole plan is there from the beginning. The count alone sorts out most bad plans in no time.',
      views: { graph: { type: 'graph', label: 'green: this lamp gets power' }, waiting: { type: 'stack', label: 'lamps whose cables still have to be followed' } },
      *steps({ n, cables }) {
        const nodes = nodesOf(n), near = nodes.map(() => []), lit = [], tree = [], waiting = []
        for (const [a, b] of cables) { near[a].push(b); near[b].push(a) }
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { lit: lit.length, ...vars }, graph: { nodes, edges: cables, tone: { good: lit, ...tone }, paths: { good: tree } }, waiting: { cells: waiting } })
        if (cables.length !== n - 1) {
          yield draw(['count', 'no'], `${n} ${n === 1 ? 'lamp needs' : 'lamps need'} ${n - 1} ${n === 2 ? 'cable' : 'cables'}, but there ${cables.length === 1 ? 'is' : 'are'} ${cables.length}. ${cables.length < n - 1 ? 'Some lamp must stay dark.' : 'There must be a ring.'} The answer is -1.`, { bad: nodes })
          return -1
        }
        yield draw('count', `${n} ${n === 1 ? 'lamp needs' : 'lamps need'} ${n - 1} ${n === 2 ? 'cable' : 'cables'}, and that is how many there are. Now see whether all lamps get power.`)
        lit.push(0); waiting.push(0)
        yield draw('start', 'Lamp 0 hangs on the socket. Begin there.', { now: [0] })
        while (waiting.length) {
          const lamp = waiting.pop(), fresh = near[lamp].filter((x, i, all) => !lit.includes(x) && all.indexOf(x) === i)
          for (const x of fresh) { lit.push(x); waiting.push(x); tree.push([lamp, x]) }
          yield draw(fresh.length ? ['follow', 'light'] : 'follow', fresh.length ? `Follow the cables of ${lamp}. Now ${lamps(fresh)} ${fresh.length === 1 ? 'gets' : 'get'} power too.` : `The cables of ${lamp} lead to no new lamp.`, { pair: fresh, now: [lamp] })
        }
        const dark = nodes.filter((x) => !lit.includes(x)), metres = cables.reduce((s, c) => s + c[2], 0)
        yield draw(dark.length ? 'dark' : 'end', dark.length ? `The walk is over, but ${lamps(dark)} ${dark.length === 1 ? 'is' : 'are'} dark. The answer is -1.` : `All ${n === 1 ? 'is lit' : `${n} lamps are lit`}. The plan is good, and its cables have ${metres} metres.`, { bad: dark }, dark.length ? {} : { total: metres })
        return dark.length ? -1 : metres
      },
      code: {
        python: `
def cable_for_plan(n, cables):
    if len(cables) != n - 1:                     #@ count
        return -1                                #@ no
    near = [[] for _ in range(n)]
    for a, b, _ in cables:
        near[a].append(b)
        near[b].append(a)

    lit = {0}                                    #@ start
    waiting = [0]                                #@ start
    while waiting:
        lamp = waiting.pop()                     #@ follow
        for other in near[lamp]:                 #@ follow
            if other not in lit:                 #@ light
                lit.add(other)                   #@ light
                waiting.append(other)            #@ light
    if len(lit) < n:                             #@ dark
        return -1                                #@ dark
    return sum(metres for _, _, metres in cables)   #@ end
`,
        js: `
function cableForPlan(n, cables) {
  if (cables.length !== n - 1) return -1;        //@ count no
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of cables) {
    near[a].push(b);
    near[b].push(a);
  }

  const lit = new Set([0]);                      //@ start
  const waiting = [0];                           //@ start
  while (waiting.length > 0) {
    const lamp = waiting.pop();                  //@ follow
    for (const other of near[lamp]) {            //@ follow
      if (lit.has(other)) continue;              //@ light
      lit.add(other);                            //@ light
      waiting.push(other);                       //@ light
    }
  }
  if (lit.size < n) return -1;                   //@ dark
  return cables.reduce((sum, [, , metres]) => sum + metres, 0);   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int cableForPlan(int n, int[][] cables) {
    if (cables.length != n - 1) return -1;       //@ count no
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    int metres = 0;
    for (int[] cable : cables) {
      near.get(cable[0]).add(cable[1]);
      near.get(cable[1]).add(cable[0]);
      metres += cable[2];
    }

    boolean[] lit = new boolean[n];
    lit[0] = true;                               //@ start
    int count = 1;
    Deque<Integer> waiting = new ArrayDeque<>();
    waiting.push(0);                             //@ start
    while (!waiting.isEmpty()) {
      int lamp = waiting.pop();                  //@ follow
      for (int other : near.get(lamp)) {         //@ follow
        if (lit[other]) continue;                //@ light
        lit[other] = true;                       //@ light
        count++;                                 //@ light
        waiting.push(other);                     //@ light
      }
    }
    return count < n ? -1 : metres;              //@ dark end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int cableForPlan(int n, const vector<vector<int>>& cables) {
  if ((int)cables.size() != n - 1) return -1;    //@ count no
  vector<vector<int>> near(n);
  int metres = 0;
  for (const auto& cable : cables) {
    near[cable[0]].push_back(cable[1]);
    near[cable[1]].push_back(cable[0]);
    metres += cable[2];
  }

  vector<bool> lit(n, false);
  lit[0] = true;                                 //@ start
  int count = 1;
  vector<int> waiting{0};                        //@ start
  while (!waiting.empty()) {
    int lamp = waiting.back();                   //@ follow
    waiting.pop_back();                          //@ follow
    for (int other : near[lamp]) {               //@ follow
      if (lit[other]) continue;                  //@ light
      lit[other] = true;                         //@ light
      count++;                                   //@ light
      waiting.push_back(other);                  //@ light
    }
  }
  return count < n ? -1 : metres;                //@ dark end
}
`,
      },
    },
    {
      id: 'join-one-by-one',
      name: 'Join the lamps one cable at a time',
      time: 'O(n + m · log n)', space: 'O(n)',
      cost: 'Each cable needs two short climbs. How large the two groups are is not looked at, so a bad order of cables makes them log n steps long on average. In practice they have one or two.',
      idea: [
        'At first each lamp is a group of its own. Take the cables one after the other. A cable between two groups makes one out of them. A cable inside a group closes a ring, and you can stop at once with -1.',
        'Union-find knows the groups: each lamp points to a parent, and the lamp at the top stands for the group. Every useful cable makes one group less, so in the end you only have to look whether a single group is left.',
      ],
      right: 'Two lamps are in the same group exactly when a way of cables joins them. If one more cable is laid between them, this way and the cable form a ring. Otherwise no ring can arise, because nothing led from one side to the other before. And if one group is left, every lamp is joined with lamp 0.',
      use: 'When the cables come in one after the other and you want to know at once which one closes a ring. No lists of neighbours are needed.',
      views: { graph: { type: 'graph', label: 'green: laid so far' }, groups: { type: 'sets', label: 'the groups: each arrow leads to a parent' } },
      *steps({ n, cables }) {
        const nodes = nodesOf(n), parent = nodesOf(n), laid = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        let groups = n, metres = 0
        const draw = (at, say, now, line = 'now', tone = {}) => ({ at, say, vars: { groups, total: metres }, graph: { nodes, edges: cables, tone: { [line]: now ? ends(now) : [], ...tone }, paths: { good: laid, [line === 'now' ? 'now' : 'bad']: now ? [ends(now)] : [] } }, groups: { parent, tone: { [line]: now ? ends(now) : [] } } })
        yield draw('begin', `No cable is laid yet, so there ${n === 1 ? 'is 1 group' : `are ${n} groups`}.`)
        for (const cable of cables) {
          const [a, b, m] = cable, [ta, tb] = [top(a), top(b)]
          if (ta === tb) { yield draw(['next', 'ring'], `${a}-${b}: both lamps are in the group of ${ta} already. This cable closes a ring, so the answer is -1.`, cable, 'bad'); return -1 }
          parent[ta] = tb
          groups--
          metres += m
          yield draw(['next', 'join'], `${a}-${b} joins the groups of ${ta} and ${tb}. That leaves ${groups === 1 ? 'one group' : `${groups} groups`}, with ${metres} metres so far.`, cable)
          laid.push(ends(cable))
        }
        const root = (x) => (parent[x] === x ? x : root(parent[x])), dark = nodes.filter((x) => root(x) !== root(0))
        yield draw('end', groups > 1 ? `There was no ring, but ${groups} groups are left. No power gets to ${lamps(dark)}: -1.` : `One group and no ring. The plan is good and needs ${metres} metres.`, undefined, 'now', groups > 1 ? { bad: dark } : { good: nodes })
        return groups > 1 ? -1 : metres
      },
      code: {
        python: `
def cable_for_plan(n, cables):
    parent = list(range(n))                      #@ begin
    groups = n                                   #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for a, b, metres in cables:
        a, b = top(a), top(b)                    #@ next
        if a == b:                               #@ ring
            return -1                            #@ ring
        parent[a] = b                            #@ join
        groups -= 1                              #@ join
        total += metres                          #@ join
    return total if groups == 1 else -1          #@ end
`,
        js: `
function cableForPlan(n, cables) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ begin
  let groups = n;                                //@ begin

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  let total = 0;
  for (const [p, q, metres] of cables) {
    const a = top(p), b = top(q);                //@ next
    if (a === b) return -1;                      //@ ring
    parent[a] = b;                               //@ join
    groups--;                                    //@ join
    total += metres;                             //@ join
  }
  return groups === 1 ? total : -1;              //@ end
}
`,
        java: `
class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int cableForPlan(int n, int[][] cables) {
    parent = new int[n];                         //@ begin
    for (int x = 0; x < n; x++) parent[x] = x;   //@ begin
    int groups = n, total = 0;                   //@ begin
    for (int[] cable : cables) {
      int a = top(cable[0]), b = top(cable[1]);  //@ next
      if (a == b) return -1;                     //@ ring
      parent[a] = b;                             //@ join
      groups--;                                  //@ join
      total += cable[2];                         //@ join
    }
    return groups == 1 ? total : -1;             //@ end
  }
}
`,
        cpp: `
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

int cableForPlan(int n, const vector<vector<int>>& cables) {
  vector<int> parent(n);                         //@ begin
  iota(parent.begin(), parent.end(), 0);         //@ begin
  int groups = n, total = 0;                     //@ begin
  for (const auto& cable : cables) {
    int a = top(parent, cable[0]), b = top(parent, cable[1]);   //@ next
    if (a == b) return -1;                       //@ ring
    parent[a] = b;                               //@ join
    groups--;                                    //@ join
    total += cable[2];                           //@ join
  }
  return groups == 1 ? total : -1;               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only counts the cables',
      js: `
function cableForPlan(n, cables) {
  return cables.length === n - 1 ? cables.reduce((s, c) => s + c[2], 0) : -1;
}
`,
    },
    {
      name: 'Only checks that every lamp gets power',
      js: `
function cableForPlan(n, cables) {
  const near = Array.from({ length: n }, () => []), lit = new Set([0]);
  for (const [a, b] of cables) { near[a].push(b); near[b].push(a); }
  for (const x of lit) for (const y of near[x]) lit.add(y);
  return lit.size === n ? cables.reduce((s, c) => s + c[2], 0) : -1;
}
`,
    },
    {
      name: 'Only looks for a ring',
      js: `
function cableForPlan(n, cables) {
  const parent = Array.from({ length: n }, (_, i) => i), top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let total = 0;
  for (const [a, b, m] of cables) {
    const p = top(a), q = top(b);
    if (p === q) return -1;
    parent[p] = q;
    total += m;
  }
  return total;
}
`,
    },
    {
      name: 'Checks the number and that each lamp has a cable',
      js: `
function cableForPlan(n, cables) {
  const seen = new Set([0, ...cables.flatMap(([a, b]) => [a, b])]);
  return cables.length === n - 1 && seen.size === n ? cables.reduce((s, c) => s + c[2], 0) : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the count', text: 'The number n - 1 is needed but not sufficient. A ring uses up one cable, and that one is missing somewhere else.', wrong: 'Only counts the cables', shows: { n: 4, cables: [[0, 1, 1], [1, 2, 1], [2, 0, 1]] } },
    { title: 'Forgetting rings', text: 'If all lamps are lit there may still be cables too many. Count them as well, or look for a cable whose two ends are joined already.', wrong: 'Only checks that every lamp gets power', shows: { n: 3, cables: [[0, 1, 1], [1, 2, 1], [2, 0, 1]] } },
    { title: 'Forgetting dark lamps', text: 'Two separate pieces have no ring either. After the last cable there must be one group left, not two.', wrong: 'Only looks for a ring', shows: { n: 4, cables: [[0, 1, 1], [2, 3, 1]] } },
    { title: 'Being content with a cable at every lamp', text: 'A lamp can have a cable and still be dark, because nothing on its side leads to the socket. You have to follow the cables.', wrong: 'Checks the number and that each lamp has a cable', shows: { n: 5, cables: [[0, 1, 1], [2, 3, 1], [3, 4, 1], [4, 2, 1]] } },
  ],
  questions: [
    { q: 'What is a spanning tree?', a: 'A choice of links that joins all points and has no ring. "Spanning" means that no point is left out, "tree" that there is exactly one way between any two points. It always has n - 1 links.' },
    { q: 'Which two of the three conditions are enough?', a: 'Any two of them: the right number of links, everything joined, no ring. The third then follows. That is why each method here checks two things and not three.' },
    { q: 'How do I find a ring by walking?', a: 'Remember for each point from where you came. If a link leads to a point that you have visited already, and it is not the one you came from, there is a ring. Begin a new walk at every point not visited yet, because a ring can lie in another piece. Take care with two links between the same points.' },
    { q: 'How do I find the shortest plan?', a: 'That is the minimum spanning tree. Go through all possible links from the shortest on, and lay each one that joins two groups. It is the second method here with the links sorted first, but it skips a link inside a group and goes on instead of returning -1.' },
  ],
  related: ['cheapest-network-that-connects-all', 'count-connected-groups', 'connect-points-on-a-map'],
}
