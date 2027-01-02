const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[2, 3, 3], [1, 2, 6], [4, 2, 10], [0, 1, 2], [2, 0, 6], [3, 4, 5], [0, 4, 12]]
const spots = (cables) => (String(cables) === String(FIRST) ? { pos: [[0, 1.5], [0.5, 0], [1.75, 0.75], [3, 0], [3.5, 1.5]] } : {})
const picture = (n, cables) => ({ nodes: range(0, n), edges: cables, ...spots(cables) })
const ends = (list) => list.map(([a, b]) => [a, b])
// The cheapest plan: the chosen cables in order of price, and the ones left over
function cheapest(n, cables) {
  const group = range(0, n), chosen = [], left = [], find = (v) => { while (group[v] !== v) v = group[v]; return v }
  for (const cable of [...cables].sort((x, y) => x[2] - y[2])) {
    const a = find(cable[0]), b = find(cable[1])
    if (a === b) left.push(cable); else { group[a] = b; chosen.push(cable) }
  }
  return { chosen, left, total: chosen.reduce((s, x) => s + x[2], 0) }
}
function sideOf(n, chosen, out) {
  const side = Array(n).fill(false), todo = [out[0]]
  side[out[0]] = true
  for (const v of todo) for (const x of chosen) if (x !== out && (x[0] === v || x[1] === v)) { const w = x[0] + x[1] - v; if (!side[w]) { side[w] = true; todo.push(w) } }
  return side
}
// n farms in a row or in a loose tree, and cables between any two until there are m
function farms(r, m, { row = false, chain, other, size = m >> 1 }) {
  const n = Math.min(30000, Math.max(3, size)), name = r.shuffle(range(0, n)), cables = range(1, n).map((v) => [name[row ? v - 1 : r.int(0, v - 1)], name[v], chain(v)])
  while (cables.length < m) { const a = r.int(0, n - 1); cables.push([a, (a + r.int(1, n - 1)) % n, other(cables.length)]) }
  return { n, cables: r.shuffle(cables) }
}
// The slow solution with some lines changed, for the wrong answers
const changed = ({ all = 'chosen.length < n - 1', look = 'for (const [a, b, cost] of left) if (side[a] !== side[b] && cost > out[2]) more = Math.min(more, cost - out[2]);', none = '-1', early = '' }) => `
function secondCheapest(n, cables) {
  const group = Array.from({ length: n }, (_, v) => v), chosen = [], left = [];
  const find = (v) => { while (group[v] !== v) v = group[v]; return v; };
  for (const cable of [...cables].sort((x, y) => x[2] - y[2])) {
    const a = find(cable[0]), b = find(cable[1]);
    if (a === b) left.push(cable); else { group[a] = b; chosen.push(cable); }
  }
  if (${all}) return -1;
  const total = chosen.reduce((sum, x) => sum + x[2], 0), least = left.map(() => Infinity);
  let more = Infinity;
  ${early}
  for (const out of chosen) {
    const side = Array(n).fill(false), todo = [out[0]];
    side[out[0]] = true;
    while (todo.length) { const v = todo.pop(); for (const x of chosen) if (x !== out && (x[0] === v || x[1] === v)) { const w = x[0] + x[1] - v; if (!side[w]) { side[w] = true; todo.push(w); } } }
    ${look}
  }
  for (const x of least) if (x > 0) more = Math.min(more, x);
  return more < Infinity ? total + more : ${none};
}
`

export default {
  rank: 16015,
  title: 'Second-cheapest network',
  known: ['second-best minimum spanning tree', 'binary lifting'],
  also: ['strictly second minimum spanning tree', 'second best MST', 'next cheapest spanning tree'],
  level: 'hard',
  sections: ['tree-techniques', 'advanced-graphs'],
  parts: { 'shortest-paths': 'minimum-spanning-tree', 'advanced-graphs': 'build-a-network' },
  tags: ['spanning tree', 'binary lifting', 'lowest common ancestor', 'union-find', 'sorting'],
  topics: ['mst', 'dsu', 'trees'],
  about: 'The council wants two plans with different prices for the new power lines. Find what the second-cheapest way to connect all farms costs.',

  task: [
    'All farms of a valley get electricity. They are numbered from 0 to `n - 1`, and an entry `[a, b, cost]` of `cables` is a cable that can be laid between two of them. Several offers may exist for the same two farms.',
    'A plan chooses exactly `n - 1` of these cables so that all farms are connected. The cheapest plan is soon found, but the council insists on a second one for comparison, and it must have another price.',
    'Return the lowest price of a plan that costs **more** than the cheapest one. Return -1 if every plan costs the same or if the farms cannot be connected at all.',
  ],
  call: {
    name: 'secondCheapest',
    takes: {
      n: { type: 'int', label: 'Farms', min: 1, max: 30000, most: 7 },
      cables: { type: 'int[][]', label: 'Cables (two farms, cost)', min: 0, max: 1000000000, least: 0, upTo: 60000, most: 8 },
    },
    gives: 'long',
    valid({ n, cables }) {
      for (const cable of cables) {
        if (cable.length !== 3) return 'Each cable needs two farms and a cost, such as [0, 2, 15].'
        if (cable[0] >= n || cable[1] >= n) return `There is no farm ${Math.max(cable[0], cable[1])}. With ${n} farms the last one is ${n - 1}.`
        if (cable[0] === cable[1]) return `A cable leads from farm ${cable[0]} to itself.`
        if (cable[2] < 1) return 'Each cable costs at least 1.'
      }
    },
  },
  examples: [
    { in: { n: 5, cables: FIRST }, out: 20, why: 'The cheapest plan costs 2 + 3 + 5 + 6 = 16. Lay the cable 0-2 for 6 and leave out 0-1 for 2: that makes 20. Leaving out 1-2 for it would change nothing, because both cost 6.' },
    { in: { n: 2, cables: [[0, 1, 4], [1, 0, 4], [0, 1, 9]] }, out: 9, why: 'There are three plans with one cable each. Two of them cost 4, so the next price is 9.' },
    { in: { n: 3, cables: [[0, 1, 7], [1, 2, 7], [2, 0, 7]] }, out: -1, why: 'Each plan leaves out one of the three cables, and each costs 14. There is no second price.' },
  ],
  limits: [
    { is: '1 to 30,000 farms', so: 'The cheapest plan may be one long row, and walking along it for each other cable takes billions of steps.' },
    { is: '0 to 60,000 cables' },
    { is: 'Each cable costs 1 to 1,000,000,000', met: ({ cables }) => cables.some((x) => x[2] === 1) && cables.some((x) => x[2] === 1000000000), so: 'A plan can cost up to 29,999,000,000,000. Add up in 64 bits.' },
  ],
  hints: [
    'How far is the second plan from the cheapest one? Could it be that they differ in a single cable?',
    'Lay one more cable, and there is a ring. One cable of the ring has to go again. Which one do you take, if the price must rise, but as little as possible?',
    'The dearest of the ring is the right one, unless it costs just as much as the new cable. So for each way in the cheapest plan you need its **two** highest prices that differ, and quickly.',
  ],
  asks: {
    views: { farms: { type: 'graph', label: 'farms and cables with their costs' } },
    *steps({ n, cables }) {
      const draw = (say, paths, tone = {}, vars = {}) => ({ say, vars, farms: { ...picture(n, cables), paths, tone } })
      yield draw('Seven cables are on offer. Four of them are enough to connect the five farms.', {})
      yield draw('This is the cheapest plan: 2 + 6 + 3 + 5 = 16.', { good: [[0, 1], [1, 2], [2, 3], [3, 4]] }, {}, { price: 16 })
      yield draw('Here 0-2 replaces 1-2. It is another plan, but the price is 16 again, and that does not count.', { good: [[0, 1], [2, 3], [3, 4]], bad: [[2, 0]] }, {}, { price: 16 })
      yield draw('With 4-2 for 10 in place of 3-4 for 5 the price is 21.', { good: [[0, 1], [1, 2], [2, 3]], now: [[4, 2]] }, {}, { price: 21 })
      yield draw('With 0-2 for 6 in place of 0-1 for 2 it is 20. No plan lies between 16 and 20, so this is the answer.', { good: [[1, 2], [2, 3], [3, 4]], now: [[2, 0]] }, {}, { price: 20 })
    },
  },
  hidden: [
    { name: 'One farm', in: { n: 1, cables: [] }, breaks: 'Returning 0. The only plan has no cable and costs 0, and there is no other one.', catches: ['Gives back the cheapest price again'] },
    { name: 'One farm stays alone', in: { n: 4, cables: [[0, 1, 2], [1, 2, 3], [2, 0, 6]] }, breaks: 'Returning 9 for a plan that leaves farm 3 in the dark.', catches: ['Forgets to ask whether all are connected'] },
    { name: 'Just enough cables', in: { n: 4, cables: [[3, 1, 8], [0, 1, 5], [1, 2, 8]] }, breaks: 'Going wrong when nothing is left over. There is a single plan, so no second price exists.', catches: ['Gives back the cheapest price again'] },
    { name: 'The same price twice', in: { n: 3, cables: [[0, 1, 5], [1, 2, 8], [0, 2, 8]] }, breaks: 'Taking another plan for a dearer one. Two plans cost 13, the next one 16.', catches: ['Accepts a plan with the same price', 'Looks only at the dearest cable of the ring'] },
    { name: 'The 4 before the 3', in: { n: 5, cables: [[0, 1, 5], [1, 2, 4], [2, 3, 5], [3, 4, 3], [4, 0, 5]] }, breaks: 'Joining two jumps whose highest price is 5 each, and keeping the next price of the wrong one. The ring holds 5, 4, 5, 3, and the 4 has to go: 18.', catches: ['Looks only at the dearest cable of the ring'] },
    { name: 'Twins everywhere', in: { n: 4, cables: [[0, 1, 3], [1, 0, 3], [1, 2, 5], [2, 1, 5], [3, 2, 4], [2, 3, 4], [3, 0, 9]] }, breaks: 'Searching anew without one cable. Each of them has a twin, so the price is always 12. Only 0-3 raises it, to 16.', catches: ['Leaves out one cable and builds anew'] },
    { name: 'The 3 before the 4', in: { n: 5, cables: [[0, 1, 5], [1, 2, 3], [2, 3, 5], [3, 4, 4], [4, 0, 5]] }, breaks: 'The same the other way round: 5, 3, 5, 4. Now the better second price lies in the other jump, and the answer is 18 again.', catches: ['Looks only at the dearest cable of the ring'] },
    { name: 'Two valleys', in: { n: 5, cables: [[0, 1, 4], [1, 2, 5], [2, 0, 8], [3, 4, 1], [3, 4, 6]] }, breaks: 'Counting swaps inside two separate groups. No plan connects all five farms.', catches: ['Forgets to ask whether all are connected'] },
    { name: 'The cheap one is no help', in: { n: 5, cables: [[0, 1, 1], [1, 2, 1], [0, 2, 6], [2, 3, 5], [3, 4, 5], [2, 4, 7]] }, breaks: 'Laying the cheapest cable left over. 0-2 costs 6, but it can replace only a cable for 1. With 2-4 for 7 the price rises by 2.', catches: ['Swaps the dearest for the cheapest left over'] },
    { name: 'The ring hangs in the middle', in: { n: 6, cables: [[0, 1, 9], [1, 2, 4], [2, 1, 4], [1, 3, 2], [3, 4, 3], [2, 5, 1], [5, 4, 6]] }, breaks: 'Searching the way up to farm 0. The ring turns back at farm 1, and the 9 above it is not part of it. The 4 on the ring has a twin.', catches: ['Leaves out one cable and builds anew'] },
    { name: 'Two hundred farms', size: 400, make: (r, m) => farms(r, m, { row: true, chain: () => r.int(8, 9), other: () => 9 }), breaks: 'Counting a swap between equal prices. Each cable left over costs 9, and so does the dearest one of nearly every ring.', catches: ['Accepts a plan with the same price'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Looking at all 60,000 cables for each of the 29,999 that are chosen.', catches: ['halves'] },
    { name: 'Largest size, one long row', size: 60000, make: (r, m) => farms(r, m, { row: true, chain: (v) => (v === 2 ? 1 : 999999999), other: () => 1000000000 }), want: ({ n }) => (n - 2) * 999999999 + 2, breaks: 'Adding up in 32 bits. The row costs nearly 30,000 billion, and every ring goes through thousands of farms.', catches: ['halves'] },
    { name: 'Largest size, one cable on no ring', size: 60000, make: (r, m) => { const n = Math.min(30000, Math.max(12, m >> 1)); return { n, cables: [...range(1, n).map((v) => [v - 1, v, v === 1 ? 999 : v === n - 3 ? 5 : 1000]), ...range(0, m - n + 1).map(() => [n - 1, r.int(1, n - 10), 1000])] } }, want: ({ n }) => (n - 1) * 1000 - 1, breaks: 'A table with too few rows. The lift then stops below the top, and the walk takes in 0-1 for 999, which lies on no ring. The 5 has to go, and that raises the price by 995.', catches: ['halves'] },
    { name: 'Largest size, every price the same', size: 60000, make: (r, m) => farms(r, m, { chain: () => 1, other: () => 1 }), want: () => -1, breaks: 'Returning the cheapest price although no plan costs more. There are countless plans, and all cost 29,999.', catches: ['halves'] },
  ],
  random(r, n) {
    if (n) return farms(r, n, { chain: () => r.int(1, 1000000000), other: () => r.int(1, 1000000000) })
    const size = r.int(2, 5), most = r.pick([2, 3, 9]), alike = ([a, b], [x, y]) => a + b === x + y && a * b === x * y
    return { n: size, cables: r.list(r.int(size - 1, 8), (i) => { const a = i && i < size ? i : r.int(0, size - 1); return [a, (a + r.int(1, size - 1)) % size, r.int(1, most)] }).filter((x, i, all) => all.slice(0, i).filter((y) => alike(x, y)).length < 2) }
  },
  worst: (m) => { const n = Math.max(2, m >> 1); return { n, cables: [...range(1, n).map((v) => [v - 1, v, 1 + (v % 50)]), ...range(0, m - n + 1).map((i) => [i % (n - 1), n - 1, 100 + (i % 7)])] } },

  approaches: [
    {
      id: 'halves',
      name: 'Take out each cable, join the halves anew',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'For each of the n - 1 chosen cables all farms are marked and all m cables are looked at. At the largest size that is 29,999 times 90,000, about 2.7 billion steps.',
      idea: [
        'Find the cheapest plan: go through the cables from cheap to dear and choose each one that joins two groups. Then take out one chosen cable. The plan falls into two halves.',
        'Another cable has to join them again. Look at those that were not chosen: one end must lie in each half, and the cable must cost more than the one you took out. The cheapest of these gives the smallest rise.',
        'Do this for each chosen cable. The smallest rise of all, added to the cheapest price, is the answer.',
      ],
      right: [
        'Take a best second plan that shares as many cables as possible with the cheapest one, and suppose that two or more are different. Then the chosen cables can be paired with the foreign ones so that each pair is a swap in the cheapest plan that does not make it cheaper.',
        'The price is higher, so at least one of these swaps makes it dearer. Doing only this swap gives a plan that is dearer than the cheapest and not dearer than the second plan. So one swap is always enough, and here all of them are tried.',
      ],
      use: 'For a few thousand cables, or to check the quicker way.',
      views: { farms: { type: 'graph', label: 'farms and cables with their costs' } },
      *steps({ n, cables }) {
        const { chosen, left, total } = cheapest(n, cables)
        const draw = (at, say, vars, paths, tone = {}) => ({ at, say, vars, farms: { ...picture(n, cables), paths, tone } })
        if (chosen.length < n - 1) { yield draw(['plan', 'apart'], `Only ${chosen.length} cables can be chosen without a ring, and ${n} farms need ${n - 1}. There is no plan at all: -1.`, {}, { good: ends(chosen) }); return -1 }
        yield draw('plan', `The cheapest plan, built from cheap to dear, costs ${total}. ${left.length === 1 ? 'One cable is' : `${left.length} cables are`} left over.`, { total }, { good: ends(chosen) })
        let more = Infinity
        for (const out of chosen) {
          const side = sideOf(n, chosen, out), joins = left.filter(([a, b]) => side[a] !== side[b]), dearer = joins.filter((x) => x[2] > out[2]), best = dearer[0], better = best && best[2] - out[2] < more, same = joins.find((x) => x[2] === out[2])
          if (better) more = best[2] - out[2]
          yield draw(['out', 'join', ...(better ? ['rise'] : [])], `Without ${out[0]}-${out[1]} for ${out[2]} there are two halves. ${same ? `${same[0]}-${same[1]} costs the same and does not count. ` : ''}${best ? `${best[0]}-${best[1]} for ${best[2]} joins them: ${best[2] - out[2]} more.` : 'No dearer cable joins them.'}`, more < Infinity ? { total, more } : { total }, { good: ends(chosen.filter((x) => x !== out)), bad: ends([out]), now: best ? ends([best]) : [] }, { pair: range(0, n).filter((v) => side[v]), kept: range(0, n).filter((v) => !side[v]) })
        }
        if (more === Infinity) { yield draw('end', 'No swap makes the plan dearer, so every plan costs the same. The answer is -1.', { total }, { good: ends(chosen) }); return -1 }
        yield draw('end', `The smallest rise is ${more}. The second-cheapest plan costs ${total} + ${more} = ${total + more}.`, { total, more }, { good: ends(chosen) })
        return total + more
      },
      code: {
        python: `
def second_cheapest(n, cables):
    group = list(range(n))

    def find(v):
        while group[v] != v:
            group[v] = group[group[v]]
            v = group[v]
        return v

    chosen, left = [], []
    for cable in sorted(cables, key=lambda x: x[2]):           #@ plan
        a, b = find(cable[0]), find(cable[1])        #@ plan
        if a == b:
            left.append(cable)
        else:
            chosen.append(cable)                     #@ plan
            group[a] = b                             #@ plan
    if len(chosen) < n - 1:
        return -1                                    #@ apart

    near = [[] for _ in range(n)]
    for a, b, cost in chosen:
        near[a].append(b)
        near[b].append(a)
    more = float("inf")
    for x, y, price in chosen:                       #@ out
        side = [False] * n                           #@ out
        side[x] = True                               #@ out
        todo = [x]
        while todo:
            v = todo.pop()
            for w in near[v]:
                if not side[w] and (v != x or w != y):
                    side[w] = True
                    todo.append(w)
        for a, b, cost in left:                      #@ join
            if side[a] != side[b] and cost > price:  #@ join
                more = min(more, cost - price)       #@ rise
    total = sum(cable[2] for cable in chosen)
    return total + more if more < float("inf") else -1         #@ end
`,
        js: `
function secondCheapest(n, cables) {
  const group = Array.from({ length: n }, (_, v) => v);
  const find = (v) => {
    while (group[v] !== v) v = group[v] = group[group[v]];
    return v;
  };

  const chosen = [], left = [];
  for (const cable of [...cables].sort((x, y) => x[2] - y[2])) {       //@ plan
    const a = find(cable[0]), b = find(cable[1]);    //@ plan
    if (a === b) {
      left.push(cable);
    } else {
      chosen.push(cable);                            //@ plan
      group[a] = b;                                  //@ plan
    }
  }
  if (chosen.length < n - 1) return -1;              //@ apart

  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of chosen) {
    near[a].push(b);
    near[b].push(a);
  }
  let more = Infinity;
  for (const [x, y, price] of chosen) {              //@ out
    const side = Array(n).fill(false), todo = [x];   //@ out
    side[x] = true;                                  //@ out
    while (todo.length) {
      const v = todo.pop();
      for (const w of near[v]) {
        if (side[w] || (v === x && w === y)) continue;
        side[w] = true;
        todo.push(w);
      }
    }
    for (const [a, b, cost] of left) {               //@ join
      if (side[a] !== side[b] && cost > price) {     //@ join
        more = Math.min(more, cost - price);         //@ rise
      }
    }
  }
  const total = chosen.reduce((sum, cable) => sum + cable[2], 0);
  return more < Infinity ? total + more : -1;        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] group, int v) {
    while (group[v] != v) v = group[v] = group[group[v]];
    return v;
  }

  static long secondCheapest(int n, int[][] cables) {
    int[] group = new int[n];
    for (int v = 0; v < n; v++) group[v] = v;
    int[][] sorted = cables.clone();
    Arrays.sort(sorted, (x, y) -> Integer.compare(x[2], y[2]));

    List<int[]> chosen = new ArrayList<>(), left = new ArrayList<>();
    for (int[] cable : sorted) {                     //@ plan
      int a = find(group, cable[0]), b = find(group, cable[1]);        //@ plan
      if (a == b) {
        left.add(cable);
      } else {
        chosen.add(cable);                           //@ plan
        group[a] = b;                                //@ plan
      }
    }
    if (chosen.size() < n - 1) return -1;            //@ apart

    List<List<Integer>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] cable : chosen) {
      near.get(cable[0]).add(cable[1]);
      near.get(cable[1]).add(cable[0]);
    }
    int more = Integer.MAX_VALUE;
    long total = 0;
    int[] todo = new int[n];
    for (int[] out : chosen) {                       //@ out
      int x = out[0], y = out[1], price = out[2], size = 1;    //@ out
      boolean[] side = new boolean[n];               //@ out
      side[x] = true;                                //@ out
      todo[0] = x;
      while (size > 0) {
        int v = todo[--size];
        for (int w : near.get(v)) {
          if (side[w] || (v == x && w == y)) continue;
          side[w] = true;
          todo[size++] = w;
        }
      }
      for (int[] cable : left) {                     //@ join
        if (side[cable[0]] != side[cable[1]] && cable[2] > price) {    //@ join
          more = Math.min(more, cable[2] - price);   //@ rise
        }
      }
      total += price;
    }
    return more < Integer.MAX_VALUE ? total + more : -1;       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

int find(vector<int>& group, int v) {
  while (group[v] != v) v = group[v] = group[group[v]];
  return v;
}

long long secondCheapest(int n, const vector<vector<int>>& cables) {
  vector<int> group(n);
  iota(group.begin(), group.end(), 0);
  vector<vector<int>> sorted = cables, chosen, left;
  stable_sort(sorted.begin(), sorted.end(),
              [](const auto& x, const auto& y) { return x[2] < y[2]; });
  for (const auto& cable : sorted) {                 //@ plan
    int a = find(group, cable[0]), b = find(group, cable[1]);  //@ plan
    if (a == b) {
      left.push_back(cable);
    } else {
      chosen.push_back(cable);                       //@ plan
      group[a] = b;                                  //@ plan
    }
  }
  if ((int)chosen.size() < n - 1) return -1;         //@ apart

  vector<vector<int>> near(n);
  for (const auto& cable : chosen) {
    near[cable[0]].push_back(cable[1]);
    near[cable[1]].push_back(cable[0]);
  }
  int more = INT_MAX;
  long long total = 0;
  for (const auto& out : chosen) {                   //@ out
    int x = out[0], y = out[1], price = out[2];      //@ out
    vector<char> side(n, 0);                         //@ out
    side[x] = 1;                                     //@ out
    vector<int> todo = {x};
    while (!todo.empty()) {
      int v = todo.back();
      todo.pop_back();
      for (int w : near[v]) {
        if (side[w] || (v == x && w == y)) continue;
        side[w] = 1;
        todo.push_back(w);
      }
    }
    for (const auto& cable : left) {                 //@ join
      if (side[cable[0]] != side[cable[1]] && cable[2] > price) {      //@ join
        more = min(more, cable[2] - price);          //@ rise
      }
    }
    total += price;
  }
  return more < INT_MAX ? total + more : -1;         //@ end
}
`,
      },
    },
    {
      id: 'two-prices',
      name: 'Two highest prices of each ring, by jumps',
      time: 'O(m log n)', space: 'O(n log n + m)',
      cost: 'Sorting 60,000 cables, a table with 15 rows for 30,000 farms, and at most about 30 jumps for each cable that is left over. Together a few million steps.',
      idea: [
        'Look at it from the other side. Add one cable that was not chosen, and it closes a ring with the way between its two farms. To rise as little as possible, take out the dearest cable of this way. But if that one costs as much as the new cable, the price stays the same. Then the next lower price on the way has to go.',
        'So each ring asks for the **two highest prices that differ**. To find them without walking, hang the plan from farm 0 and prepare jumps: 1 up, 2 up, 4 up and so on. For every jump note where it ends and the two highest prices it passes.',
        'A jump of 4 is two jumps of 2, so each row of this table comes from the one above it. For a ring, lift the deeper farm to the height of the other one, then both together until they meet.',
      ],
      right: [
        'A single swap leads to the second plan, as the other approach shows. In a cheapest plan no cable on the way between two farms is dearer than a cable that was not chosen between them. So on each way all prices are at most the new one, and only an equal price must be avoided.',
        'If the highest price is equal, all lower ones are below the new cable, and the next lower is the best choice. Two jumps joined have as their two highest prices the two highest out of four, because anything lower is beaten twice already.',
      ],
      use: 'Whenever a cheapest network is there and many single changes have to be judged. With only the highest price the same table tells which cables could replace another one for free.',
      views: { farms: { type: 'graph', label: 'farms and cables with their costs' }, table: { type: 'grid', label: 'two highest prices of each jump, by farm' } },
      *steps({ n, cables }) {
        const { chosen, left, total } = cheapest(n, cables), rows = [], names = []
        const draw = (at, say, vars, paths, tone = {}, cells = {}) => ({ at, say, vars, farms: { ...picture(n, cables), paths, tone }, table: { rows: rows.length ? rows.map((x) => [...x]) : [range(0, n).map(() => '')], top: range(0, n), left: rows.length ? [...names] : ['1 up'], tone: cells } })
        if (chosen.length < n - 1) { yield draw(['plan', 'apart'], `Only ${chosen.length} cables can be chosen without a ring, and ${n} farms need ${n - 1}. The answer is -1.`, {}, { good: ends(chosen) }); return -1 }
        yield draw('plan', `The cheapest plan costs ${total}. ${left.length ? `Each of the ${left.length} cables left over would close a ring.` : 'No cable is left over.'}`, { total }, { good: ends(chosen) })
        const up = [Array(n).fill(0)], most = [Array(n).fill(-1)], less = [Array(n).fill(-1)], depth = Array(n).fill(-1), order = [0]
        depth[0] = 0
        for (const v of order) for (const [a, b, cost] of chosen) if ((a === v && depth[b] < 0) || (b === v && depth[a] < 0)) { const w = a + b - v; depth[w] = depth[v] + 1; up[0][w] = v; most[0][w] = cost; order.push(w) }
        const word = (k, v) => [most[k][v], less[k][v]].filter((x) => x >= 0).join(', ')
        const say = (k, v) => word(k, v).replace(', ', ' and ')
        rows.push(range(0, n).map((v) => word(0, v))); names.push('1 up')
        yield draw('hang', `Hang the plan from farm 0. For one step up, each farm notes the price of its cable.`, { total }, { good: ends(chosen) }, { now: [0] }, { now: range(1, n).map((v) => [0, v]) })
        for (let k = 1; 1 << k < n; k++) {
          up.push(up[k - 1].map((v) => up[k - 1][v]))
          const pair = range(0, n).map((v) => { const mid = up[k - 1][v], a = most[k - 1][v], b = most[k - 1][mid]; return [Math.max(a, b), Math.max(less[k - 1][v], less[k - 1][mid], a === b ? -1 : Math.min(a, b))] })
          most.push(pair.map((x) => x[0])); less.push(pair.map((x) => x[1]))
          rows.push(range(0, n).map((v) => word(k, v))); names.push(`${1 << k} up`)
          const v = order.at(-1), mid = up[k - 1][v]
          yield draw('double', `${1 << k} up is twice ${1 << (k - 1)} up. Farm ${v} passes ${say(k - 1, v)} on its first jump${word(k - 1, mid) ? ` and ${say(k - 1, mid)} on the second, from farm ${mid}` : `, and is at the top then`}. It keeps ${say(k, v)}.`, { total, k }, { good: ends(chosen) }, { now: [v], pair: [mid] }, { now: [[k, v]], pair: [[k - 1, v], [k - 1, mid]] })
        }
        let more = Infinity
        for (const [x, y, cost] of left) {
          let a = depth[x] < depth[y] ? y : x, b = x + y - a, found = -1
          const used = [], way = [], jump = (v, k) => { used.push([k, v]); for (let u = v, i = 0; i < 1 << k; i++) { way.push([u, up[0][u]]); u = up[0][u] } found = Math.max(found, most[k][v] < cost ? most[k][v] : less[k][v]); return up[k][v] }
          for (let k = up.length - 1; k >= 0; k--) if (depth[a] - depth[b] >= 1 << k) a = jump(a, k)
          if (a !== b) { for (let k = up.length - 1; k >= 0; k--) if (up[k][a] !== up[k][b]) { a = jump(a, k); b = jump(b, k) } jump(a, 0); jump(b, 0) }
          const top = Math.max(...used.map(([k, v]) => most[k][v])), better = found >= 0 && cost - found < more
          if (better) more = cost - found
          yield draw(['ring', ...(better ? ['rise'] : [])], `${x}-${y} for ${cost}: ${used.length === 1 ? 'one jump covers' : `${used.length} jumps cover`} its ring. ${top < cost ? `The highest price there is ${top}: ${cost - top} more.` : found < 0 ? `All prices there are ${cost}, so nothing gets dearer.` : `The highest is ${cost} as well, so take the next, ${found}: ${cost - found} more.`}`, more < Infinity ? { total, more } : { total }, { good: ends(chosen.filter((c) => !way.some(([v, u]) => c[0] + c[1] === v + u && c[0] * c[1] === v * u))), pair: way, now: [[x, y]] }, { now: [x, y] }, { now: used })
        }
        if (more === Infinity) { yield draw('end', 'No ring lets the price rise. The answer is -1.', { total }, { good: ends(chosen) }); return -1 }
        yield draw('end', `The smallest rise is ${more}, so the second-cheapest plan costs ${total + more}.`, { total, more }, { good: ends(chosen) })
        return total + more
      },
      code: {
        python: `
def second_cheapest(n, cables):
    group = list(range(n))

    def find(v):
        while group[v] != v:
            group[v] = group[group[v]]
            v = group[v]
        return v

    near, left, total, chosen = [[] for _ in range(n)], [], 0, 0
    for a, b, cost in sorted(cables, key=lambda x: x[2]):      #@ plan
        one, two = find(a), find(b)                  #@ plan
        if one == two:
            left.append((a, b, cost))
            continue
        group[one] = two                             #@ plan
        near[a].append((b, cost))                    #@ plan
        near[b].append((a, cost))                    #@ plan
        total += cost                                #@ plan
        chosen += 1
    if chosen < n - 1:
        return -1                                    #@ apart

    up, most, less = [[0] * n], [[-1] * n], [[-1] * n]
    depth, order = [-1] * n, [0]
    depth[0] = 0
    for v in order:                                  #@ hang
        for w, cost in near[v]:                      #@ hang
            if depth[w] < 0:                         #@ hang
                depth[w] = depth[v] + 1
                up[0][w], most[0][w] = v, cost       #@ hang
                order.append(w)
    for _ in range(1, (n - 1).bit_length()):             # jumps of 2, 4, 8 and so on
        far, high, low = up[-1], most[-1], less[-1]
        pairs = [(a, high[v]) for a, v in zip(high, far)]      #@ double
        up.append([far[v] for v in far])             #@ double
        most.append([a if a > b else b for a, b in pairs])     #@ double
        less.append([max(c, low[v], -1 if a == b else min(a, b))       #@ double
                     for c, v, (a, b) in zip(low, far, pairs)])

    more = float("inf")
    levels = range(len(up) - 1, -1, -1)
    for a, b, cost in left:                          #@ ring
        if depth[a] < depth[b]:
            a, b = b, a
        jumps = []                                   #@ ring
        for k in levels:                             #@ ring
            if depth[a] - depth[b] >= 1 << k:        #@ ring
                jumps.append((k, a))                 #@ ring
                a = up[k][a]                         #@ ring
        if a != b:
            for k in levels:
                if up[k][a] != up[k][b]:
                    jumps += (k, a), (k, b)
                    a, b = up[k][a], up[k][b]
            jumps += (0, a), (0, b)
        for k, v in jumps:                           #@ ring
            price = most[k][v] if most[k][v] < cost else less[k][v]    #@ ring
            if price >= 0 and cost - price < more:   #@ ring
                more = cost - price                  #@ rise
    return total + more if more < float("inf") else -1         #@ end
`,
        js: `
function secondCheapest(n, cables) {
  const group = Array.from({ length: n }, (_, v) => v);
  const find = (v) => {
    while (group[v] !== v) v = group[v] = group[group[v]];
    return v;
  };

  const near = Array.from({ length: n }, () => []), left = [];
  let total = 0, chosen = 0;
  for (const [a, b, cost] of [...cables].sort((x, y) => x[2] - y[2])) {          //@ plan
    const one = find(a), two = find(b);              //@ plan
    if (one === two) {
      left.push([a, b, cost]);
      continue;
    }
    group[one] = two;                                //@ plan
    near[a].push([b, cost]);                         //@ plan
    near[b].push([a, cost]);                         //@ plan
    total += cost;                                   //@ plan
    chosen++;
  }
  if (chosen < n - 1) return -1;                     //@ apart

  const fill = (x) => Array(n).fill(x);
  const up = [fill(0)], most = [fill(-1)], less = [fill(-1)], depth = fill(-1);
  const order = [0];
  depth[0] = 0;
  for (const v of order) {                           //@ hang
    for (const [w, cost] of near[v]) {               //@ hang
      if (depth[w] >= 0) continue;                   //@ hang
      depth[w] = depth[v] + 1;
      up[0][w] = v;                                  //@ hang
      most[0][w] = cost;                             //@ hang
      order.push(w);
    }
  }
  for (let k = 1; 1 << k < n; k++) {                // jumps of 2, 4, 8 and so on
    const far = up[k - 1], high = most[k - 1], low = less[k - 1];
    up.push(fill(0));
    most.push(fill(-1));
    less.push(fill(-1));
    for (let v = 0; v < n; v++) {                    //@ double
      const mid = far[v], a = high[v], b = high[mid];          //@ double
      up[k][v] = far[mid];                           //@ double
      most[k][v] = Math.max(a, b);                   //@ double
      less[k][v] = Math.max(low[v], low[mid], a === b ? -1 : Math.min(a, b));    //@ double
    }
  }

  let more = Infinity;
  for (let [a, b, cost] of left) {                   //@ ring
    const jump = (v, k) => {
      const price = most[k][v] < cost ? most[k][v] : less[k][v];       //@ ring
      if (price >= 0 && cost - price < more) {       //@ ring
        more = cost - price;                         //@ rise
      }
      return up[k][v];                               //@ ring
    };
    if (depth[a] < depth[b]) [a, b] = [b, a];
    for (let k = up.length - 1; k >= 0; k--) {       //@ ring
      if (depth[a] - depth[b] >= 1 << k) a = jump(a, k);       //@ ring
    }
    if (a === b) continue;
    for (let k = up.length - 1; k >= 0; k--) {
      if (up[k][a] === up[k][b]) continue;
      a = jump(a, k);
      b = jump(b, k);
    }
    jump(a, 0);
    jump(b, 0);
  }
  return more < Infinity ? total + more : -1;        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] up, most, less;
  static int more;

  static int find(int[] group, int v) {
    while (group[v] != v) v = group[v] = group[group[v]];
    return v;
  }

  static int jump(int v, int k, int cost) {
    int price = most[k][v] < cost ? most[k][v] : less[k][v];   //@ ring
    if (price >= 0 && cost - price < more) {         //@ ring
      more = cost - price;                           //@ rise
    }
    return up[k][v];                                 //@ ring
  }

  static long secondCheapest(int n, int[][] cables) {
    int[] group = new int[n], depth = new int[n], order = new int[n];
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) { group[v] = v; near.add(new ArrayList<>()); }
    int[][] sorted = cables.clone();
    Arrays.sort(sorted, (x, y) -> Integer.compare(x[2], y[2]));
    List<int[]> left = new ArrayList<>();
    long total = 0;
    int chosen = 0;
    for (int[] cable : sorted) {                     //@ plan
      int a = cable[0], b = cable[1], one = find(group, a), two = find(group, b);        //@ plan
      if (one == two) { left.add(cable); continue; }
      group[one] = two;                              //@ plan
      near.get(a).add(new int[] {b, cable[2]});      //@ plan
      near.get(b).add(new int[] {a, cable[2]});      //@ plan
      total += cable[2];                             //@ plan
      chosen++;
    }
    if (chosen < n - 1) return -1;                   //@ apart

    int levels = 1, size = 1;
    while (1 << levels < n) levels++;
    up = new int[levels][n];
    most = new int[levels][n];
    less = new int[levels][n];
    for (int[] row : less) Arrays.fill(row, -1);
    most[0][0] = -1;
    for (int i = 0; i < size; i++) {                 //@ hang
      int v = order[i];
      for (int[] cable : near.get(v)) {              //@ hang
        int w = cable[0];
        if (w == up[0][v]) continue;                 //@ hang
        depth[w] = depth[v] + 1;
        up[0][w] = v;                                //@ hang
        most[0][w] = cable[1];                       //@ hang
        order[size++] = w;
      }
    }
    for (int k = 1; k < levels; k++) {               // jumps of 2, 4, 8 and so on
      int[] far = up[k - 1], high = most[k - 1], low = less[k - 1];
      for (int v = 0; v < n; v++) {                  //@ double
        int mid = far[v], a = high[v], b = high[mid];          //@ double
        up[k][v] = far[mid];                         //@ double
        most[k][v] = Math.max(a, b);                 //@ double
        less[k][v] = Math.max(Math.max(low[v], low[mid]), a == b ? -1 : Math.min(a, b)); //@ double
      }
    }

    more = Integer.MAX_VALUE;
    for (int[] cable : left) {                       //@ ring
      int a = cable[0], b = cable[1], cost = cable[2];
      if (depth[a] < depth[b]) { a = b; b = cable[0]; }
      for (int k = levels - 1; k >= 0; k--) {        //@ ring
        if (depth[a] - depth[b] >= 1 << k) a = jump(a, k, cost);       //@ ring
      }
      if (a == b) continue;
      for (int k = levels - 1; k >= 0; k--) {
        if (up[k][a] == up[k][b]) continue;
        a = jump(a, k, cost);
        b = jump(b, k, cost);
      }
      jump(a, 0, cost);
      jump(b, 0, cost);
    }
    return more < Integer.MAX_VALUE ? total + more : -1;       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int find(vector<int>& group, int v) {
  while (group[v] != v) v = group[v] = group[group[v]];
  return v;
}

long long secondCheapest(int n, const vector<vector<int>>& cables) {
  vector<int> group(n);
  iota(group.begin(), group.end(), 0);
  vector<vector<int>> sorted = cables, left;
  stable_sort(sorted.begin(), sorted.end(),
              [](const auto& x, const auto& y) { return x[2] < y[2]; });
  vector<vector<pair<int, int>>> near(n);
  long long total = 0;
  int chosen = 0;
  for (const auto& cable : sorted) {                 //@ plan
    int a = cable[0], b = cable[1], one = find(group, a), two = find(group, b);  //@ plan
    if (one == two) {
      left.push_back(cable);
      continue;
    }
    group[one] = two;                                //@ plan
    near[a].push_back({b, cable[2]});                //@ plan
    near[b].push_back({a, cable[2]});                //@ plan
    total += cable[2];                               //@ plan
    chosen++;
  }
  if (chosen < n - 1) return -1;                     //@ apart

  vector<vector<int>> up(1, vector<int>(n, 0)), most(1, vector<int>(n, -1)), less = most;
  vector<int> depth(n, -1), order = {0};
  depth[0] = 0;
  for (int i = 0; i < (int)order.size(); i++) {      //@ hang
    int v = order[i];
    for (auto [w, cost] : near[v]) {                 //@ hang
      if (depth[w] >= 0) continue;                   //@ hang
      depth[w] = depth[v] + 1;
      up[0][w] = v;                                  //@ hang
      most[0][w] = cost;                             //@ hang
      order.push_back(w);
    }
  }
  for (int k = 1; 1 << k < n; k++) {                // jumps of 2, 4, 8 and so on
    vector<int> far = up[k - 1], high = most[k - 1], low = less[k - 1];
    up.push_back(far);
    most.push_back(high);
    less.push_back(low);
    for (int v = 0; v < n; v++) {                    //@ double
      int mid = far[v], a = high[v], b = high[mid];  //@ double
      up[k][v] = far[mid];                           //@ double
      most[k][v] = max(a, b);                        //@ double
      less[k][v] = max({low[v], low[mid], a == b ? -1 : min(a, b)});   //@ double
    }
  }

  int more = INT_MAX;
  for (const auto& cable : left) {                   //@ ring
    int a = cable[0], b = cable[1], cost = cable[2];
    auto jump = [&](int v, int k) {
      int price = most[k][v] < cost ? most[k][v] : less[k][v];         //@ ring
      if (price >= 0 && cost - price < more) {       //@ ring
        more = cost - price;                         //@ rise
      }
      return up[k][v];                               //@ ring
    };
    if (depth[a] < depth[b]) swap(a, b);
    for (int k = (int)up.size() - 1; k >= 0; k--) {  //@ ring
      if (depth[a] - depth[b] >= 1 << k) a = jump(a, k);       //@ ring
    }
    if (a == b) continue;
    for (int k = (int)up.size() - 1; k >= 0; k--) {
      if (up[k][a] == up[k][b]) continue;
      a = jump(a, k);
      b = jump(b, k);
    }
    jump(a, 0);
    jump(b, 0);
  }
  return more < INT_MAX ? total + more : -1;         //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Accepts a plan with the same price', js: changed({ look: 'for (const [a, b, cost] of left) if (side[a] !== side[b]) more = Math.min(more, cost - out[2]);' }) },
    { name: 'Looks only at the dearest cable of the ring', js: changed({ look: 'left.forEach(([a, b, cost], i) => { if (side[a] !== side[b]) least[i] = Math.min(least[i], cost - out[2]); });' }) },
    {
      name: 'Leaves out one cable and builds anew',
      js: `
function secondCheapest(n, cables) {
  const sorted = [...cables].sort((x, y) => x[2] - y[2]);
  const build = (out) => {
    const group = Array.from({ length: n }, (_, v) => v), chosen = [];
    const find = (v) => { while (group[v] !== v) v = group[v]; return v; };
    sorted.forEach((cable, i) => {
      const a = find(cable[0]), b = find(cable[1]);
      if (i !== out && a !== b) { group[a] = b; chosen.push(i); }
    });
    return { chosen, total: chosen.length < n - 1 ? Infinity : chosen.reduce((sum, i) => sum + sorted[i][2], 0) };
  };
  const { chosen, total } = build(-1);
  let best = Infinity;
  for (const i of chosen) { const other = build(i).total; if (other > total) best = Math.min(best, other); }
  return best < Infinity ? best : -1;
}
`,
    },
    { name: 'Swaps the dearest for the cheapest left over', js: changed({ early: 'const dearest = chosen.length ? chosen[chosen.length - 1][2] : 0, other = left.find((x) => x[2] > dearest); return other ? total - dearest + other[2] : -1;' }) },
    { name: 'Gives back the cheapest price again', js: changed({ none: 'total' }) },
    { name: 'Forgets to ask whether all are connected', js: changed({ all: 'false' }) },
  ],
  mistakes: [
    { title: 'Taking another plan for a dearer one', text: 'A swap between two cables of the same price gives a different plan, but not a different price. Only swaps that make it dearer count, so compare with "more than" and not with "at least".', wrong: 'Accepts a plan with the same price', shows: { n: 3, cables: [[0, 1, 3], [1, 2, 6], [2, 0, 6]] } },
    { title: 'Giving up when the dearest one is equal', text: 'If the dearest cable of the ring costs as much as the new one, the ring is not useless. The next lower price in it can go. That is why two prices are kept for each jump.', wrong: 'Looks only at the dearest cable of the ring', shows: { n: 3, cables: [[0, 1, 1], [1, 2, 4], [0, 2, 4]] } },
    { title: 'Forbidding one cable and searching again', text: 'This well-known way finds the second plan only if all prices differ. With equal prices a twin takes the place of the forbidden cable, and the price stays as it was.', wrong: 'Leaves out one cable and builds anew', shows: { n: 2, cables: [[0, 1, 5], [0, 1, 5], [0, 1, 6]] } },
    { title: 'Swapping without looking at the ring', text: 'The cheapest cable left over cannot replace just any chosen one. It closes one certain ring, and only a cable of this ring may go. Otherwise a farm is cut off.', wrong: 'Swaps the dearest for the cheapest left over', shows: { n: 4, cables: [[0, 1, 1], [1, 2, 1], [0, 2, 4], [2, 3, 3]] } },
  ],
  questions: [
    { q: 'Why is one swap enough?', a: 'Any other plan can be reached from the cheapest one by a row of swaps, and none of them makes it cheaper by itself. If the price rises in the end, one of them raises it, and this one alone already gives a plan in between.' },
    { q: 'What if an equal price were allowed for the second plan?', a: 'Then one highest price for each way is enough, and the answer may be the same number twice. It is the question for the second-best plan, not for the second price.' },
    { q: 'How do I find the third price?', a: 'Not with one more swap of the first plan, it can need two. You would have to keep a list of plans and always branch from the cheapest one that was not looked at yet, with some cables fixed and some forbidden.' },
    { q: 'Can the jumps be avoided?', a: 'Yes, by answering the questions in another order. Split the plan at a central farm, for instance, and note the two highest prices from there to all others. The jumps are shorter to write and answer each question at once.' },
  ],
  related: ['cheapest-network-that-connects-all', 'largest-line-between-two-nodes', 'second-shortest-way', 'common-ancestor-for-many-pairs'],
}
