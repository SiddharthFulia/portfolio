const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const ends = ([a, b]) => [a, b]
const rootOf = (parent, x) => { while (parent[x] !== x) x = parent[x]; return x }

export default {
  rank: 168,
  title: 'Cheapest network with some links built',
  known: ['minimum spanning tree', "Kruskal's algorithm", "Borůvka's algorithm"],
  also: ['MST with existing edges', 'connect the remaining components at the lowest cost'],
  level: 'medium',
  tags: ['spanning tree', 'greedy', 'union-find', 'sorting', 'graph'],
  topics: ['mst', 'dsu', 'graphs'],
  about: 'Some rope bridges between the treehouses are up already. Which offers do you still have to take so that all are connected?',

  task: [
    'A camp has `n` treehouses, numbered from 0 to `n - 1`. A pair `[a, b]` in the list `built` is a rope bridge that already hangs between the houses `a` and `b`. An entry `[a, b, price]` in the list `offers` is a bridge that a builder would put up for that price.',
    'Return the smallest sum of prices with which one can get from every treehouse to every other one over bridges, old and new. If all are connected already, that is 0. If the offers are not enough, return -1.',
  ],
  call: {
    name: 'smallestPrice',
    takes: {
      n: { type: 'int', label: 'Treehouses', min: 1, max: 5000, most: 8 },
      built: { type: 'int[][]', label: 'Built bridges', min: 0, max: 4999, least: 0, upTo: 5000, most: 7 },
      offers: { type: 'int[][]', label: 'Offers (house, house, price)', min: 0, max: 4999, least: 0, upTo: 20000, most: 9 },
    },
    gives: 'int',
    valid({ n, built, offers }) {
      if (built.some((b) => b.length !== 2)) return 'Each built bridge needs two houses, such as [0, 3].'
      if (offers.some((o) => o.length !== 3)) return 'Each offer needs two houses and a price, such as [0, 3, 5].'
      const far = [...built, ...offers].flatMap(ends).find((x) => x >= n)
      if (far !== undefined) return `There is no treehouse ${far}. With ${n} houses the last one is ${n - 1}.`
      if ([...built, ...offers].some(([a, b]) => a === b)) return 'A bridge joins two different houses.'
      if (offers.some((o) => o[2] < 1 || o[2] > 1000)) return 'Each offer costs between 1 and 1,000.'
    },
  },
  examples: [
    { in: { n: 7, built: [[0, 1], [1, 2], [4, 5]], offers: [[1, 3, 6], [5, 6, 3], [2, 3, 4], [0, 2, 1], [3, 4, 5], [4, 6, 2], [1, 6, 7]] }, out: 11, why: 'Take 4-6 for 2, 2-3 for 4 and 3-4 for 5. The offer 0-2 costs only 1, but one can walk from 0 to 2 over 1 already.' },
    { in: { n: 4, built: [[0, 1]], offers: [[1, 2, 5]] }, out: -1, why: 'Nobody offers a bridge to house 3. So there is no point in paying for the one to 2.' },
    { in: { n: 4, built: [[0, 1], [1, 2], [2, 0]], offers: [[3, 1, 9], [2, 3, 4]] }, out: 4, why: 'Three bridges for four houses would be enough, but the ones that hang there form a ring. House 3 still needs one.' },
  ],
  limits: [
    { is: '1 to 5,000 treehouses' },
    { is: '0 to 5,000 bridges that are built', so: 'They may form rings, so their number does not tell you how many are still missing.' },
    { is: '0 to 20,000 offers', so: 'Going through all of them for each missing bridge makes up to 100 million steps. Sorting them once is much quicker.' },
    { is: 'Prices from 1 to 1,000', met: ({ offers }) => offers.some((o) => o[2] === 1) && offers.some((o) => o[2] === 1000) },
  ],
  hints: [
    'Houses that are connected already behave like a single one. How many of these large houses are there in the first example?',
    'What does a bridge cost that hangs there already? With this price you can treat it like all the others.',
    'How do you notice at the end that the offers were not enough?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'violet: built, with a number: an offer' } },
    *steps({ n, built, offers }) {
      const edges = [...built, ...offers]
      const draw = (say, line = {}, tone = {}, vars = {}) => ({ say, vars, graph: { nodes: nodesOf(n), edges, paths: { kept: built, ...line }, tone } })
      yield draw('Seven treehouses and three bridges. One can walk between 0, 1 and 2 and between 4 and 5.', {}, { kept: [0, 1, 2, 4, 5] })
      yield draw('The offer 0-2 costs only 1. But it leads from one house to another that can be reached already, so it is a waste.', { bad: [[0, 2]] }, { bad: [0, 2] })
      yield draw('House 6 can be joined to 5 for 3 or to 4 for 2. Both lead to the same place, so take the cheaper one.', { good: [[4, 6]], bad: [[5, 6]] }, { now: [6] }, { sum: 2 })
      yield draw('House 3 and the two groups are still apart. With 2-3 for 4 and 3-4 for 5 all are connected.', { good: [[4, 6], [2, 3], [3, 4]] }, { good: nodesOf(n) }, { sum: 11 })
      yield draw('2 + 4 + 5 = 11, and there is no cheaper way. The bridges that were built cost nothing any more.', { good: [[4, 6], [2, 3], [3, 4]] }, { good: nodesOf(n) }, { sum: 11 })
    },
  },
  cases: [
    { name: 'One treehouse', in: { n: 1, built: [], offers: [] } },
    { name: 'All connected already', in: { n: 4, built: [[3, 0], [1, 3], [2, 1]], offers: [[0, 2, 1], [1, 0, 1000]] } },
    { name: 'Nothing built', in: { n: 5, built: [], offers: [[0, 1, 5], [1, 2, 4], [2, 3, 3], [3, 4, 2], [4, 0, 1]] } },
    { name: 'Two rings, one bridge missing', in: { n: 6, built: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]], offers: [[0, 1, 1], [2, 4, 8], [5, 1, 7]] } },
    { name: 'The same bridge built twice', in: { n: 4, built: [[0, 1], [1, 0]], offers: [[1, 2, 3], [2, 3, 6], [0, 3, 5]] } },
    { name: 'No offers', in: { n: 3, built: [[0, 2]], offers: [] } },
    { name: 'Cheap offers on the wrong side', in: { n: 6, built: [[3, 4], [4, 5]], offers: [[3, 5, 1], [0, 1, 2], [1, 2, 2], [0, 2, 2], [2, 3, 9], [1, 5, 8]] } },
    { name: 'Equal prices in a circle', in: { n: 6, built: [], offers: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 5, 3], [5, 0, 3]] } },
  ],
  large: [5000],
  random(r, n = r.int(2, 7)) {
    if (n > 8) {
      const built = r.list(Math.floor(n / 2), () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] })
      const offers = Array.from({ length: 4 * n }, (_, i) => { const a = i < n ? i : r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, 1000)] })
      return { n, built, offers: r.shuffle(offers) }
    }
    const pairs = r.shuffle(nodesOf(n).flatMap((a) => nodesOf(a).map((b) => (r.chance(0.5) ? [a, b] : [b, a]))))
    const k = Math.min(r.int(0, 3), pairs.length), built = pairs.slice(0, k), offers = pairs.slice(k, k + r.int(n - 2, 8)).map(([a, b]) => [a, b, r.int(1, 9)])
    if (built.length && offers.length < 8 && r.chance(0.4)) offers.push([...built[0], 1])
    return { n, built, offers }
  },
  worst: (n) => ({ n, built: n > 20 ? Array.from({ length: n }, (_, i) => [i % 10, 10 + (i % 9)]) : [], offers: Array.from({ length: 4 * n }, (_, i) => (i < n - 1 ? [i, i + 1, 1000 - (i % 700)] : [(i * 31) % n, ((i * 31) % n + 1 + (i % (n - 1))) % n, 1 + ((i * 7919) % 997)])) }),

  approaches: [
    {
      id: 'search-all-offers-each-time',
      name: 'Go through all offers for each bridge',
      time: 'O(n · (n + m))', space: 'O(n)',
      cost: 'At most n - 1 bridges are missing. For each of them all m offers are looked at, and after that the group numbers of the n houses are brought up to date.',
      idea: [
        'Give each house the number of its group, so that houses with the same number can reach each other. The built bridges join groups for free.',
        'Then go through all offers and look for the cheapest one that joins two different groups. Take it, make one group out of the two and begin anew. Stop when there is one group left, or when no offer joins two groups any more.',
      ],
      right: 'The cheapest offer between different groups is never a mistake. Some bridge has to lead out of each of its two groups, and none that does is cheaper. If a best choice does without it, you can put it in and take out another one that leads out of the group, and the price does not go up.',
      use: 'When there are few groups left to join. With three groups, two walks through the offers are enough, and nothing has to be sorted.',
      views: { graph: { type: 'graph', label: 'violet: built, green: taken' }, group: { type: 'row', label: 'for each house: the number of its group' } },
      *steps({ n, built, offers }) {
        const nodes = nodesOf(n), edges = [...built, ...offers], group = nodesOf(n), taken = []
        let total = 0, groups = n
        const join = (a, b) => { const [old, now] = [group[a], group[b]]; group.forEach((g, i) => { if (g === old) group[i] = now }); if (old !== now) groups-- }
        const draw = (at, say, line = {}, tone = {}) => ({ at, say, vars: { groups, total }, graph: { nodes, edges, tone, paths: { kept: built, good: taken, ...line } }, group: { cells: group, tone } })
        for (const [a, b] of built) join(a, b)
        yield draw('built', built.length ? `The built bridges cost nothing. With them there ${groups === 1 ? 'is one group' : `are ${groups} groups`}.` : `Nothing is built yet, so there ${groups === 1 ? 'is one group' : `are ${groups} groups`}.`)
        while (groups > 1) {
          const useful = offers.filter(([a, b]) => group[a] !== group[b])
          if (!useful.length) { yield draw(['look', 'none'], `No offer joins two different groups, but ${groups} groups are left. The answer is -1.`, {}, { bad: nodes.filter((x) => group[x] !== group[0]) }); return -1 }
          const [a, b, price] = useful.reduce((x, y) => (y[2] < x[2] ? y : x))
          yield draw(['look', 'pick'], `${useful.length} of ${many(offers.length, 'offer')} ${useful.length === 1 ? 'joins' : 'join'} two different groups. The cheapest is ${a}-${b} for ${price}.`, { now: [[a, b]], pair: useful.map(ends).filter(([x, y]) => x !== a || y !== b) }, { now: [a, b] })
          join(a, b)
          taken.push([a, b])
          total += price
          yield draw('take', `Take it. ${a} and ${b} are in one group now, and the sum is ${total}.`, {}, { good: nodes.filter((x) => group[x] === group[b]) })
        }
        yield draw('end', `One group is left, so all treehouses are connected. The answer is ${total}.`, {}, { good: nodes })
        return total
      },
      code: {
        python: `
def smallest_price(n, built, offers):
    group = list(range(n))

    def join(a, b):
        old, new = group[a], group[b]
        for house in range(n):
            if group[house] == old:
                group[house] = new

    for a, b in built:                           #@ built
        join(a, b)                               #@ built

    total = 0
    while len(set(group)) > 1:
        useful = (offer for offer in offers      #@ look
            if group[offer[0]] != group[offer[1]])   #@ look
        best = min(useful, key=lambda offer: offer[2], default=None)   #@ look pick
        if best is None:                         #@ none
            return -1                            #@ none
        join(best[0], best[1])                   #@ take
        total += best[2]                         #@ take
    return total                                 #@ end
`,
        js: `
function smallestPrice(n, built, offers) {
  const group = Array.from({ length: n }, (_, i) => i);
  let groups = n, total = 0;

  function join(a, b) {
    const old = group[a], now = group[b];
    if (old === now) return;
    for (let i = 0; i < n; i++) if (group[i] === old) group[i] = now;
    groups--;
  }

  for (const [a, b] of built) join(a, b);        //@ built
  while (groups > 1) {
    let best = null;
    for (const offer of offers) {                //@ look
      if (group[offer[0]] === group[offer[1]]) continue;   //@ look
      if (!best || offer[2] < best[2]) best = offer;   //@ look pick
    }
    if (!best) return -1;                        //@ none
    join(best[0], best[1]);                      //@ take
    total += best[2];                            //@ take
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] group;
  static int groups;

  static void join(int a, int b) {
    int old = group[a], now = group[b];
    if (old == now) return;
    for (int i = 0; i < group.length; i++) if (group[i] == old) group[i] = now;
    groups--;
  }

  static int smallestPrice(int n, int[][] built, int[][] offers) {
    group = new int[n];
    for (int i = 0; i < n; i++) group[i] = i;
    groups = n;
    for (int[] bridge : built) join(bridge[0], bridge[1]);   //@ built

    int total = 0;
    while (groups > 1) {
      int[] best = null;
      for (int[] offer : offers) {               //@ look
        if (group[offer[0]] == group[offer[1]]) continue;    //@ look
        if (best == null || offer[2] < best[2]) best = offer;   //@ look pick
      }
      if (best == null) return -1;               //@ none
      join(best[0], best[1]);                    //@ take
      total += best[2];                          //@ take
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

bool join(vector<int>& group, int a, int b) {
  int old = group[a], now = group[b];
  if (old == now) return false;
  for (int& g : group) if (g == old) g = now;
  return true;
}

int smallestPrice(int n, const vector<vector<int>>& built,
                  const vector<vector<int>>& offers) {
  vector<int> group(n);
  iota(group.begin(), group.end(), 0);
  int groups = n, total = 0;
  for (const auto& bridge : built) {             //@ built
    if (join(group, bridge[0], bridge[1])) groups--;   //@ built
  }

  while (groups > 1) {
    const vector<int>* best = nullptr;
    for (const auto& offer : offers) {           //@ look
      if (group[offer[0]] == group[offer[1]]) continue;     //@ look
      if (!best || offer[2] < (*best)[2]) best = &offer;   //@ look pick
    }
    if (!best) return -1;                        //@ none
    join(group, (*best)[0], (*best)[1]);         //@ take
    groups--;                                    //@ take
    total += (*best)[2];                         //@ take
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'each-group-its-way-out',
      name: 'Each group picks its cheapest way out',
      time: 'O((n + m) · log n)', space: 'O(n)',
      cost: 'One walk through the m offers finds a bridge for every group at once. Each round leaves at most half as many groups, so there are only about log n rounds.',
      idea: [
        'This is the method of Borůvka. One walk through all offers is enough to find the cheapest way out for each of the groups, not only for one. So go through them once and keep the best offer for each group.',
        'Then take all these offers together. Two groups may have picked the same one, so check before you join them. After that there are far fewer groups, and the next round begins.',
      ],
      right: 'Each group must be left over some bridge, and the cheapest one is as good as any other, whichever group you ask. So all picks of a round belong to one best choice together. Among equal prices the offer that comes first in the list always wins. That way the picks can never form a ring.',
      use: 'When several workers or computers can search at the same time, each for its own groups. It needs no sorting and is the oldest of the methods for this task.',
      views: { graph: { type: 'graph', label: 'violet: built, green: taken' }, groups: { type: 'sets', label: 'the groups: each arrow leads to a parent' } },
      *steps({ n, built, offers }) {
        const nodes = nodesOf(n), edges = [...built, ...offers], parent = nodesOf(n), taken = []
        let total = 0, groups = n, round = 0
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const join = (a, b) => { const [p, q] = [top(a), top(b)]; if (p === q) return false; parent[p] = q; groups--; return true }
        const draw = (at, say, line = {}, tone = {}) => ({ at, say, vars: { round, groups, total }, graph: { nodes, edges, tone, paths: { kept: built, good: taken, ...line } }, groups: { parent } })
        for (const [a, b] of built) join(a, b)
        yield draw('built', `${built.length ? 'The built bridges cost nothing. ' : ''}There ${groups === 1 ? 'is one group' : `are ${groups} groups`}. The house at the top stands for its group.`)
        while (groups > 1) {
          round++
          const out = new Map()
          for (const offer of offers) {
            const [a, b] = ends(offer).map(top)
            if (a !== b) for (const g of [a, b]) if (!out.has(g) || offer[2] < out.get(g)[2]) out.set(g, offer)
          }
          if (!out.size) { yield draw(['look', 'none'], `No offer leads out of any group, but ${groups} groups are left. The answer is -1.`, {}, { bad: nodes.filter((x) => rootOf(parent, x) !== rootOf(parent, 0)) }); return -1 }
          const picks = []
          for (const g of [...out.keys()].sort((x, y) => x - y)) {
            const [a, b, price] = out.get(g), mine = nodes.filter((x) => rootOf(parent, x) === g), again = picks.some(([x, y]) => x === a && y === b)
            yield draw(['look', 'cheaper'], `Round ${round}: from the group with ${list(mine)}, the cheapest way out is ${a}-${b} for ${price}${again ? '. It was picked before' : ''}.`, { pair: picks.map(ends), now: [[a, b]] }, { now: mine })
            if (!again) picks.push([a, b, price])
          }
          const done = picks.filter(([a, b, price]) => { if (!join(a, b)) return false; total += price; taken.push([a, b]); return true })
          yield draw('take', `Take ${list(done.map(([a, b]) => `${a}-${b}`))}. The sum is ${total}, and ${groups === 1 ? 'one group is' : `${groups} groups are`} left.`, {}, { good: [...new Set(done.flatMap(ends))] })
        }
        yield draw('end', `All treehouses are in one group. The answer is ${total}.`, {}, { good: nodes })
        return total
      },
      code: {
        python: `
def smallest_price(n, built, offers):
    parent = list(range(n))

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def join(a, b):
        a, b = top(a), top(b)
        parent[a] = b
        return a != b

    groups = n
    for a, b in built:                           #@ built
        groups -= join(a, b)                     #@ built

    total = 0
    while groups > 1:
        way_out = {}                             #@ look
        for offer in offers:                     #@ look
            a, b = top(offer[0]), top(offer[1])
            if a != b:
                for group in a, b:               #@ look
                    if group not in way_out or offer[2] < way_out[group][2]:   #@ look
                        way_out[group] = offer   #@ cheaper
        if not way_out:                          #@ none
            return -1                            #@ none
        for a, b, price in way_out.values():     #@ take
            if join(a, b):                       #@ take
                groups -= 1                      #@ take
                total += price                   #@ take
    return total                                 #@ end
`,
        js: `
function smallestPrice(n, built, offers) {
  const parent = Array.from({ length: n }, (_, i) => i);

  function top(x) {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  }

  function join(a, b) {
    const p = top(a), q = top(b);
    parent[p] = q;
    return p !== q;
  }

  let groups = n, total = 0;
  for (const [a, b] of built) if (join(a, b)) groups--;   //@ built

  while (groups > 1) {
    const wayOut = new Map();                    //@ look
    for (const offer of offers) {                //@ look
      const a = top(offer[0]), b = top(offer[1]);
      if (a === b) continue;
      for (const group of [a, b]) {              //@ look
        const best = wayOut.get(group);          //@ look
        if (!best || offer[2] < best[2]) wayOut.set(group, offer);   //@ look cheaper
      }
    }
    if (wayOut.size === 0) return -1;            //@ none
    for (const [a, b, price] of wayOut.values()) {   //@ take
      if (!join(a, b)) continue;                 //@ take
      groups--;                                  //@ take
      total += price;                            //@ take
    }
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) x = parent[x] = parent[parent[x]];
    return x;
  }

  static boolean join(int a, int b) {
    int p = top(a), q = top(b);
    parent[p] = q;
    return p != q;
  }

  static int smallestPrice(int n, int[][] built, int[][] offers) {
    parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;
    int groups = n, total = 0;
    for (int[] bridge : built) if (join(bridge[0], bridge[1])) groups--;   //@ built

    while (groups > 1) {
      int[][] wayOut = new int[n][];             //@ look
      boolean found = false;
      for (int[] offer : offers) {               //@ look
        int a = top(offer[0]), b = top(offer[1]);
        if (a == b) continue;
        found = true;
        for (int g : new int[] {a, b}) {         //@ look
          if (wayOut[g] == null || offer[2] < wayOut[g][2]) wayOut[g] = offer;   //@ look cheaper
        }
      }
      if (!found) return -1;                     //@ none
      for (int[] offer : wayOut) {               //@ take
        if (offer == null || !join(offer[0], offer[1])) continue;   //@ take
        groups--;                                //@ take
        total += offer[2];                       //@ take
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) x = parent[x] = parent[parent[x]];
  return x;
}

bool join(vector<int>& parent, int a, int b) {
  int p = top(parent, a), q = top(parent, b);
  parent[p] = q;
  return p != q;
}

int smallestPrice(int n, const vector<vector<int>>& built,
                  const vector<vector<int>>& offers) {
  vector<int> parent(n);
  iota(parent.begin(), parent.end(), 0);
  int groups = n, total = 0;
  for (const auto& bridge : built) groups -= join(parent, bridge[0], bridge[1]);   //@ built

  while (groups > 1) {
    vector<int> wayOut(n, -1);                   //@ look
    bool found = false;
    for (int i = 0; i < (int)offers.size(); i++) {   //@ look
      int a = top(parent, offers[i][0]), b = top(parent, offers[i][1]);
      if (a == b) continue;
      found = true;
      for (int g : {a, b}) {                     //@ look
        if (wayOut[g] < 0 || offers[i][2] < offers[wayOut[g]][2]) wayOut[g] = i;   //@ look cheaper
      }
    }
    if (!found) return -1;                       //@ none
    for (int i : wayOut) {                       //@ take
      if (i < 0 || !join(parent, offers[i][0], offers[i][1])) continue;   //@ take
      groups--;                                  //@ take
      total += offers[i][2];                     //@ take
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'join-the-built-ones-first',
      name: 'Join what is built, then sort the offers',
      time: 'O(m log m)', space: 'O(n + m)',
      cost: 'The offers are sorted once. After that a single walk through them is enough, with two short climbs for each.',
      idea: [
        'Bridges that are built cost nothing, so they come before all offers. Join their houses first, before a single offer is looked at.',
        'Then go through the offers from the cheapest to the dearest. If one joins two groups, take it. If its two houses can reach each other already, leave it. Count how many groups are left. When it is one, stop. If the offers run out before that, the answer is -1.',
      ],
      right: 'It is the method of Kruskal with the built bridges as offers for 0. Using a free bridge never does harm. For the others, the cheapest one that joins two groups is always part of a best choice, and in sorted order the next one that fits is exactly that.',
      use: 'The usual choice. It also fits when offers come sorted already, or when several sums are asked for the same offers and different built bridges.',
      views: { graph: { type: 'graph', label: 'violet: built, green: taken, dashed: useless' }, groups: { type: 'sets', label: 'the groups: each arrow leads to a parent' } },
      *steps({ n, built, offers }) {
        const nodes = nodesOf(n), edges = [...built, ...offers], parent = nodesOf(n), taken = [], gone = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        let total = 0, groups = n
        const draw = (at, say, line = {}, tone = {}, spots = tone) => ({ at, say, vars: { groups, total }, graph: { nodes, edges, tone: spots, paths: { kept: built, good: taken, gone, ...line } }, groups: { parent, tone } })
        for (const bridge of built) { const [a, b] = bridge.map(top); if (a !== b) { parent[a] = b; groups-- } }
        yield draw('built', `${built.length ? 'Join the houses with built bridges. They cost nothing. ' : ''}There ${groups === 1 ? 'is one group' : `are ${groups} groups`}.`)
        if (groups > 1 && offers.length) yield draw('sort', `Sort the ${many(offers.length, 'offer')} by price, the cheapest one first.`)
        for (const [p, q, price] of [...offers].sort((x, y) => x[2] - y[2])) {
          if (groups === 1) break
          const a = top(p), b = top(q)
          if (a === b) {
            yield draw('next', `${p}-${q} for ${price}: both houses are in the group of ${a} already. Leave it.`, { bad: [[p, q]] }, { bad: [p, q] })
            gone.push([p, q])
            continue
          }
          parent[a] = b
          groups--
          total += price
          yield draw(['next', 'take'], `${p}-${q} for ${price} joins two groups. Take it, the sum is ${total}, and ${groups === 1 ? 'one group is' : `${groups} groups are`} left.`, { now: [[p, q]] }, { good: [a, b] }, { now: [p, q] })
          taken.push([p, q])
        }
        const apart = nodes.filter((x) => rootOf(parent, x) !== rootOf(parent, 0))
        yield draw('end', groups > 1 ? `No offer is left, but there are still ${groups} groups. The answer is -1.` : `All treehouses are in one group. The answer is ${total}.`, {}, groups > 1 ? { bad: apart } : { good: nodes })
        return groups > 1 ? -1 : total
      },
      code: {
        python: `
def smallest_price(n, built, offers):
    parent = list(range(n))

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def join(a, b):
        a, b = top(a), top(b)
        parent[a] = b
        return a != b

    groups = n
    for a, b in built:                           #@ built
        groups -= join(a, b)                     #@ built

    total = 0
    for a, b, price in sorted(offers, key=lambda offer: offer[2]):   #@ sort
        if groups == 1:
            break
        if join(a, b):                           #@ next
            groups -= 1                          #@ take
            total += price                       #@ take
    return total if groups == 1 else -1          #@ end
`,
        js: `
function smallestPrice(n, built, offers) {
  const parent = Array.from({ length: n }, (_, i) => i);

  function top(x) {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  }

  function join(a, b) {
    const p = top(a), q = top(b);
    parent[p] = q;
    return p !== q;
  }

  let groups = n, total = 0;
  for (const [a, b] of built) if (join(a, b)) groups--;   //@ built

  for (const [a, b, price] of [...offers].sort((x, y) => x[2] - y[2])) {   //@ sort
    if (groups === 1) break;
    if (!join(a, b)) continue;                   //@ next
    groups--;                                    //@ take
    total += price;                              //@ take
  }
  return groups === 1 ? total : -1;              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) x = parent[x] = parent[parent[x]];
    return x;
  }

  static boolean join(int a, int b) {
    int p = top(a), q = top(b);
    parent[p] = q;
    return p != q;
  }

  static int smallestPrice(int n, int[][] built, int[][] offers) {
    parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;
    int groups = n, total = 0;
    for (int[] bridge : built) if (join(bridge[0], bridge[1])) groups--;   //@ built

    int[][] sorted = offers.clone();             //@ sort
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);  //@ sort
    for (int[] offer : sorted) {
      if (groups == 1) break;
      if (!join(offer[0], offer[1])) continue;   //@ next
      groups--;                                  //@ take
      total += offer[2];                         //@ take
    }
    return groups == 1 ? total : -1;             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) x = parent[x] = parent[parent[x]];
  return x;
}

bool join(vector<int>& parent, int a, int b) {
  int p = top(parent, a), q = top(parent, b);
  parent[p] = q;
  return p != q;
}

int smallestPrice(int n, const vector<vector<int>>& built, vector<vector<int>> offers) {
  vector<int> parent(n);
  iota(parent.begin(), parent.end(), 0);
  int groups = n, total = 0;
  for (const auto& bridge : built) groups -= join(parent, bridge[0], bridge[1]);   //@ built

  sort(offers.begin(), offers.end(),             //@ sort
       [](const auto& x, const auto& y) { return x[2] < y[2]; });
  for (const auto& offer : offers) {
    if (groups == 1) break;
    if (!join(parent, offer[0], offer[1])) continue;   //@ next
    groups--;                                    //@ take
    total += offer[2];                           //@ take
  }
  return groups == 1 ? total : -1;               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Pays as if nothing was built',
      js: `
function smallestPrice(n, built, offers) {
  const parent = Array.from({ length: n }, (_, i) => i), top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let total = 0, groups = n;
  for (const [a, b, price] of [...offers].sort((x, y) => x[2] - y[2])) {
    const p = top(a), q = top(b);
    if (p !== q) { parent[p] = q; total += price; groups--; }
  }
  return groups === 1 ? total : -1;
}
`,
    },
    {
      name: 'Takes the cheapest offers until the number fits',
      js: `
function smallestPrice(n, built, offers) {
  const missing = Math.max(0, n - 1 - built.length);
  if (offers.length < missing) return -1;
  return [...offers].sort((x, y) => x[2] - y[2]).slice(0, missing).reduce((s, o) => s + o[2], 0);
}
`,
    },
    {
      name: 'Returns the sum even if houses are left over',
      js: `
function smallestPrice(n, built, offers) {
  const parent = Array.from({ length: n }, (_, i) => i), top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  for (const [a, b] of built) parent[top(a)] = top(b);
  let total = 0;
  for (const [a, b, price] of [...offers].sort((x, y) => x[2] - y[2])) {
    const p = top(a), q = top(b);
    if (p !== q) { parent[p] = q; total += price; }
  }
  return total;
}
`,
    },
    {
      name: 'Counts every built bridge as a useful one',
      js: `
function smallestPrice(n, built, offers) {
  const parent = Array.from({ length: n }, (_, i) => i), top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let bridges = 0, total = 0;
  for (const [a, b] of built) { parent[top(a)] = top(b); bridges++; }
  for (const [a, b, price] of [...offers].sort((x, y) => x[2] - y[2])) {
    if (bridges >= n - 1) break;
    const p = top(a), q = top(b);
    if (p !== q) { parent[p] = q; total += price; bridges++; }
  }
  return bridges >= n - 1 ? total : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the built bridges', text: 'If you only look at the offers, you pay again for connections that exist. Join the houses of the built bridges before you touch the first offer.', wrong: 'Pays as if nothing was built', shows: { n: 3, built: [[0, 1]], offers: [[0, 1, 2], [1, 2, 5]] } },
    { title: 'Taking the cheapest offers without a check', text: 'The cheapest offer may join two houses that can reach each other already. Then its price is wasted, and somewhere else a bridge is missing.', wrong: 'Takes the cheapest offers until the number fits', shows: { n: 4, built: [[0, 1], [1, 2]], offers: [[0, 2, 1], [2, 3, 6]] } },
    { title: 'Forgetting the answer -1', text: 'When the offers run out and more than one group is left, the sum so far is worth nothing. Count the groups and look at the end.', wrong: 'Returns the sum even if houses are left over', shows: { n: 4, built: [[0, 1]], offers: [[1, 2, 5]] } },
    { title: 'Counting bridges where groups count', text: 'A built bridge that closes a ring does not bring the goal nearer. Only a bridge that joins two groups makes one group less.', wrong: 'Counts every built bridge as a useful one', shows: { n: 4, built: [[0, 1], [1, 2], [2, 0]], offers: [[2, 3, 4]] } },
  ],
  questions: [
    { q: 'Could I add the built bridges to the offers with price 0?', a: 'Yes, that gives the same answer and the shortest code. The sum does not change by zeros. Joining them first saves sorting them, that is the only difference.' },
    { q: 'What if a built bridge costs upkeep and may be taken down?', a: 'Then it is no longer free. Give it its upkeep as a price and treat it like an offer. It is kept only if it joins two groups when its turn comes.' },
    { q: 'Would Prim work here too?', a: 'Yes, if you give the built bridges the price 0 and grow the network from house 0. With many small groups at the beginning, joining groups is the more natural picture, though.' },
    { q: 'Why does the number of groups at least halve in each round of Borůvka?', a: 'Every group takes at least one bridge that leads to another group. So after the round each new group is made of two old ones or more, unless some group has no offer at all.' },
  ],
  related: ['cheapest-network-that-connects-all', 'most-expensive-spanning-tree', 'count-connected-groups'],
}
