const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const ends = (pipes) => pipes.map((p) => p.slice(0, 2))
// The houses stand in a ring, so that the water below them has its place in the middle
const ring = (n) => upTo(n).map((i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [1.45 * Math.cos(a), Math.sin(a)] })
const village = (wells, pipes, more = {}) => ({ nodes: upTo(wells.length), edges: pipes, pos: ring(wells.length), notes: wells.map((w) => `well ${w}`), ...more })
const finder = (n) => { const parent = upTo(n), top = (x) => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x }; return { top, join: (a, b) => { const p = top(a), q = top(b); parent[p] = q; return p !== q } } }

export default {
  rank: 451,
  title: 'Build a well or lay a pipe',
  known: ['minimum spanning tree', "Kruskal's algorithm", 'virtual node'],
  also: ['optimize water distribution in a village', 'extra node for own supply', 'well or pipe'],
  level: 'medium',
  tags: ['spanning tree', 'greedy', 'union-find', 'graph', 'sorting'],
  topics: ['mst', 'dsu', 'graphs'],
  about: 'Every house of a new village needs water: dig a well of its own, or lay a pipe to a neighbour. What is the cheapest plan?',

  task: [
    'A new village has no water yet. Digging a well at house `i` costs `wells[i]`. An offer `[a, b, price]` in the list `pipes` says what a pipe between the houses `a` and `b` costs. Water runs through it in both directions.',
    'A house has water if it has a well of its own, or if pipes connect it, directly or through other houses, with a house that has one. As many wells as you like may be dug.',
    'Return the lowest price for which every house has water.',
  ],
  call: {
    name: 'cheapestWater',
    takes: {
      wells: { type: 'int[]', label: 'Price of a well at each house', min: 1, max: 100000, least: 1, upTo: 10000, most: 7 },
      pipes: { type: 'int[][]', label: 'Pipes (a, b, price)', min: 0, max: 100000, least: 0, upTo: 30000, most: 9 },
    },
    gives: 'int',
    valid({ wells, pipes }) {
      for (const p of pipes) {
        if (p.length !== 3) return 'Each pipe needs two houses and a price, such as [0, 3, 7].'
        if (p[0] >= wells.length || p[1] >= wells.length) return `There is no house ${Math.max(p[0], p[1])}. The last one is ${wells.length - 1}.`
        if (p[0] === p[1]) return `A pipe leads from house ${p[0]} to itself.`
        if (p[2] < 1) return 'A pipe costs at least 1.'
      }
    },
  },
  examples: [
    { in: { wells: [4, 3, 8, 2, 7], pipes: [[2, 3, 7], [0, 1, 1], [4, 0, 9], [3, 4, 5], [1, 2, 6]] }, out: 17, why: 'Wells at 1 and 3 cost 3 + 2. Pipes from 1 to 0, from 1 to 2 and from 3 to 4 cost 1 + 6 + 5. Together that is 17.' },
    { in: { wells: [9, 9, 5], pipes: [[0, 1, 2]] }, out: 16, why: 'No pipe leads to house 2, so it needs the well for 5. The houses 0 and 1 share a well for 9 and a pipe for 2.' },
    { in: { wells: [3, 4, 3], pipes: [[0, 1, 8], [1, 2, 6]] }, out: 10, why: 'All pipes are dearer than the wells. Each house digs its own.' },
  ],
  limits: [
    { is: '1 to 10,000 houses', so: 'Each house may dig or not. With 10,000 houses there are far more choices than anybody can try.' },
    { is: '0 to 30,000 pipes', so: 'Sorting them by price is quick, and after that each one should need only a few steps.' },
    { is: 'Prices from 1 to 100,000', so: 'All wells together cost at most a billion, so the answer fits into a 32-bit number.', met: ({ wells }) => wells.includes(100000) },
  ],
  hints: [
    'If somebody told you which houses dig a well, how would you find the cheapest pipes for the rest?',
    'Imagine that every house has a well at first. A pipe then joins two groups that have one well each. What does it save, and when does it pay?',
    'The water for all wells comes from the same place, deep below the village. Draw that place as one more point. What is a well in this picture?',
  ],
  asks: {
    views: { village: { type: 'graph', label: 'a number at a line: price of the pipe' } },
    *steps({ wells, pipes }) {
      const draw = (say, dug = [], laid = [], look = 'good', dry = [], vars = {}) => ({ say, vars, village: village(wells, pipes, { tone: { [look]: dug, bad: dry }, paths: { [look]: laid } }) })
      yield draw('Five houses without water. Beside each house stands what a well there would cost, at each line the price of a pipe.')
      yield draw('A well at every house: 4 + 3 + 8 + 2 + 7 = 24. Everybody has water, but it is dear.', [0, 1, 2, 3, 4], [], 'pair', [], { price: 24 })
      yield draw('Only the cheapest well, at 3, and pipes to all others: 2 + 5 + 7 + 6 + 1 = 21.', [3], [[3, 4], [2, 3], [1, 2], [0, 1]], 'pair', [], { price: 21 })
      yield draw('A pipe alone brings no water. Here 0 and 1 are joined, but neither has a well, so both stay dry.', [3], [[0, 1], [3, 4], [2, 3]], 'pair', [0, 1])
      yield draw('Wells at 1 and 3 and three pipes: 3 + 2 + 1 + 6 + 5 = 17. Each house has a well or is joined to one.', [1, 3], [[0, 1], [1, 2], [3, 4]], 'good', [], { price: 17 })
      yield draw('No plan is cheaper. Return the price, 17. How many wells there are does not matter.', [1, 3], [[0, 1], [1, 2], [3, 4]], 'good', [], { price: 17 })
    },
  },
  cases: [
    { name: 'One house', in: { wells: [100000], pipes: [] } },
    { name: 'No pipes at all', in: { wells: [5, 2, 9, 4], pipes: [] } },
    { name: 'One well for the whole village', in: { wells: [50, 40, 60, 45], pipes: [[0, 1, 3], [1, 2, 4], [2, 3, 2], [3, 0, 5]] } },
    { name: 'A pipe that costs as much as a well', in: { wells: [6, 6, 6], pipes: [[0, 1, 6], [1, 2, 6]] } },
    { name: 'Two offers between the same houses', in: { wells: [7, 8], pipes: [[0, 1, 5], [1, 0, 2]] } },
    { name: 'The cheap well lies at the end', in: { wells: [20, 20, 20, 20, 1], pipes: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 4, 4]] } },
    { name: 'Two halves of a village', in: { wells: [9, 3, 9, 4, 9, 9], pipes: [[0, 1, 2], [1, 2, 2], [3, 4, 2], [4, 5, 2], [2, 3, 5], [0, 5, 6]] } },
    { name: 'A ring of cheap pipes', in: { wells: [9, 8, 7, 6], pipes: [[0, 1, 1], [1, 2, 1], [2, 0, 1], [2, 3, 9]] } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(1, 6)) {
    const big = n > 7, pipes = [], m = big ? 3 * n : r.int(0, Math.min(8, (n * (n - 1)) / 2))
    for (let t = 0; pipes.length < m && t < 6 * m; t++) { const a = r.int(0, n - 1), b = big ? Math.min(n - 1, r.int(Math.max(0, a - 50), a + 50)) : r.int(0, n - 1); if (a !== b && (big || !pipes.some((p) => p.slice(0, 2).includes(a) && p.slice(0, 2).includes(b)))) pipes.push([a, b, big ? r.int(1, 100000) : r.int(1, 9)]) }
    return { wells: r.list(n, () => (big ? r.int(1, 100000) : r.int(1, 12))), pipes }
  },
  worst: (n) => ({ wells: Array.from({ length: n }, (_, i) => 100000 - i), pipes: Array.from({ length: 3 * n }, (_, i) => { const a = i % n, b = (a * 7 + 1 + Math.floor(i / n)) % n; return [a, a === b ? (a + 1) % n : b, 90000 - ((i * 31) % 80000)] }).filter(([a, b]) => a !== b) }),

  approaches: [
    {
      id: 'every-choice-of-wells',
      name: 'Try every choice of wells',
      time: 'O(n · m · 2ⁿ)', space: 'O(n + m)',
      cost: 'Each of the n houses can have a well or not, that makes 2ⁿ choices. For each of them the m pipes are gone through once, and finding the group of a house can take up to n steps. The pipes are sorted only one time.',
      idea: [
        'Decide which houses dig a well. Those count as one group, because all of them have water already.',
        'Then go through the pipes from cheap to dear. Lay a pipe if its two ends are not in the same group yet. When all houses are in one group, everybody has water, and you know the price of this choice.',
        'Do this for every choice and keep the lowest price.',
      ],
      right: 'The best plan has its wells at certain houses, and this very choice comes up. For a fixed choice the cheapest pipes are found as in every cheapest network: a pipe is laid only if it joins two groups, and always the cheapest that can do it.',
      use: 'For a handful of houses, or to check a faster way.',
      views: { village: { type: 'graph', label: 'violet: has a well, green: the best plan so far' } },
      *steps({ wells, pipes }) {
        const n = wells.length, sorted = [...pipes].sort((a, b) => a[2] - b[2])
        let best = Infinity, tried = 0, shown = 0, plan = null
        const draw = (at, say, dug, laid, look, vars = {}) => ({ at, say, vars: { ...(best < Infinity ? { best } : {}), ...vars }, village: village(wells, pipes, { tone: { [look]: dug }, paths: { [look]: laid } }) })
        yield draw('begin', `${n} ${n === 1 ? 'house' : 'houses'}, so there are ${2 ** n - 1} ways to choose at least one well. Sort the pipes, then try them all.`, [], [], 'kept')
        for (let choice = 1; choice < 2 ** n; choice++) {
          const dug = upTo(n).filter((i) => (choice >> i) & 1), sets = finder(n), laid = []
          let price = dug.reduce((s, i) => s + wells[i], 0), groups = n - dug.length + 1
          for (const i of dug) sets.join(i, dug[0])
          for (const p of sorted) if (sets.join(p[0], p[1])) { laid.push(p); price += p[2]; groups-- }
          tried++
          const where = `${dug.length === 1 ? 'A well' : 'Wells'} at ${list(dug)}`, rest = laid.length ? `, plus ${laid.length} ${laid.length === 1 ? 'pipe' : 'pipes'} for the rest` : ' and no pipe'
          if (groups > 1) { if (shown++ < 2) yield draw('dig', `${where}: not all houses can be reached by pipes. This choice is out.`, dug, ends(laid), 'bad'); continue }
          if (price < best) { best = price; plan = [dug, ends(laid)]; yield draw(['dig', 'lay', 'better'], `${where}${rest}: ${price}. That is the cheapest plan so far.`, dug, ends(laid), 'good', { price }) } else if (shown++ < 3) yield draw(['dig', 'lay'], `${where}${rest}: ${price}. That is not less than ${best}.`, dug, ends(laid), 'kept', { price })
        }
        yield draw('end', `All ${tried} choices are tried. The cheapest plan costs ${best}.`, plan[0], plan[1], 'good')
        return best
      },
      code: {
        python: `
def cheapest_water(wells, pipes):
    n = len(wells)
    pipes = sorted(pipes, key=lambda pipe: pipe[2])   #@ begin
    best = float("inf")                           #@ begin
    for choice in range(1, 1 << n):
        dug = [i for i in range(n) if choice >> i & 1]   #@ dig
        parent = list(range(n))

        def top(x):
            while parent[x] != x:
                x = parent[x]
            return x

        price = 0
        for house in dug:
            parent[house] = dug[0]                #@ dig
            price += wells[house]                 #@ dig
        groups = n - len(dug) + 1
        for a, b, cost in pipes:
            p, q = top(a), top(b)
            if p != q:                            #@ lay
                parent[p] = q                     #@ lay
                price += cost                     #@ lay
                groups -= 1
        if groups == 1:
            best = min(best, price)               #@ better
    return best                                   #@ end
`,
        js: `
function cheapestWater(wells, pipes) {
  const n = wells.length;
  const sorted = [...pipes].sort((x, y) => x[2] - y[2]);   //@ begin
  let best = Infinity;                            //@ begin
  for (let choice = 1; choice < 2 ** n; choice++) {
    const parent = wells.map((_, i) => i);
    const top = (x) => (parent[x] === x ? x : top(parent[x]));
    let price = 0, first = -1, groups = n + 1;
    for (let i = 0; i < n; i++) {
      if (((choice >> i) & 1) === 0) continue;
      if (first < 0) first = i;                   //@ dig
      parent[i] = first;                          //@ dig
      price += wells[i];                          //@ dig
      groups--;
    }
    for (const [a, b, cost] of sorted) {
      const p = top(a), q = top(b);
      if (p === q) continue;                      //@ lay
      parent[p] = q;                              //@ lay
      price += cost;                              //@ lay
      groups--;
    }
    if (groups === 1) best = Math.min(best, price);   //@ better
  }
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int top(int[] parent, int x) {
    while (parent[x] != x) x = parent[x];
    return x;
  }

  static int cheapestWater(int[] wells, int[][] pipes) {
    int n = wells.length, best = Integer.MAX_VALUE;   //@ begin
    int[][] sorted = pipes.clone();
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);   //@ begin
    for (int choice = 1; choice < 1 << n; choice++) {
      int[] parent = new int[n];
      for (int i = 0; i < n; i++) parent[i] = i;
      int price = 0, first = -1, groups = n + 1;
      for (int i = 0; i < n; i++) {
        if ((choice >> i & 1) == 0) continue;
        if (first < 0) first = i;                 //@ dig
        parent[i] = first;                        //@ dig
        price += wells[i];                        //@ dig
        groups--;
      }
      for (int[] pipe : sorted) {
        int p = top(parent, pipe[0]), q = top(parent, pipe[1]);
        if (p == q) continue;                     //@ lay
        parent[p] = q;                            //@ lay
        price += pipe[2];                         //@ lay
        groups--;
      }
      if (groups == 1) best = Math.min(best, price);   //@ better
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int top(const vector<int>& parent, int x) {
  while (parent[x] != x) x = parent[x];
  return x;
}

int cheapestWater(const vector<int>& wells, const vector<vector<int>>& pipes) {
  int n = wells.size(), best = INT_MAX;           //@ begin
  auto sorted = pipes;
  sort(sorted.begin(), sorted.end(),
       [](const vector<int>& x, const vector<int>& y) { return x[2] < y[2]; });   //@ begin
  for (int choice = 1; choice < 1 << n; choice++) {
    vector<int> parent(n);
    for (int i = 0; i < n; i++) parent[i] = i;
    int price = 0, first = -1, groups = n + 1;
    for (int i = 0; i < n; i++) {
      if ((choice >> i & 1) == 0) continue;
      if (first < 0) first = i;                   //@ dig
      parent[i] = first;                          //@ dig
      price += wells[i];                          //@ dig
      groups--;
    }
    for (const auto& pipe : sorted) {
      int p = top(parent, pipe[0]), q = top(parent, pipe[1]);
      if (p == q) continue;                       //@ lay
      parent[p] = q;                              //@ lay
      price += pipe[2];                           //@ lay
      groups--;
    }
    if (groups == 1) best = min(best, price);     //@ better
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'pipes-replace-wells',
      name: 'Dig everywhere, then let pipes replace wells',
      time: 'O(n + m log m)', space: 'O(n + m)',
      cost: 'Sorting the m pipes costs the most. For each pipe the groups of its two ends are looked up in a few steps.',
      idea: [
        'Begin with the plan that always works: every house digs. From now on everybody has water, and it can only get cheaper.',
        'Go through the pipes from cheap to dear. A pipe between two groups joins them into one, and one group needs only one well. So the dearer of the two wells can be given up. That pays if the pipe costs less than this well.',
        'Each group remembers the price of its cheapest well.',
      ],
      right: 'Each group always has exactly one well, the cheapest among its houses. If a pipe does not pay when its turn comes, it never will: later the wells of the groups are only cheaper, and all pipes that follow are dearer. And because cheap pipes come first, two groups are always joined by the cheapest pipe between them.',
      use: 'When you want to explain a plan to somebody: each pipe comes with the well it saves. It also shows the savings one by one, for example when the money runs out halfway.',
      views: { village: { type: 'graph', label: 'violet: a well is dug here' } },
      *steps({ wells, pipes }) {
        const n = wells.length, sets = finder(n), digs = upTo(n), laid = []
        let price = wells.reduce((s, w) => s + w, 0)
        const draw = (at, say, now, tone = {}, look = 'now') => ({ at, say, vars: { price }, village: village(wells, pipes, { tone: { kept: digs.filter((_, i) => sets.top(i) === i), ...tone }, paths: { good: laid, ...(now ? { [look]: [now.slice(0, 2)] } : {}) } }) })
        yield draw('begin', n === 1 ? `One house and one well for ${price}.` : `Every house digs a well: ${n > 7 ? '' : `${wells.join(' + ')} = `}${price}. Can pipes make some of the wells needless?`)
        for (const p of [...pipes].sort((x, y) => x[2] - y[2])) {
          const a = sets.top(p[0]), b = sets.top(p[1]), who = `The pipe from ${p[0]} to ${p[1]} costs ${p[2]}.`
          if (a === b) { yield draw('same', `${who} Both ends get their water from the same well, at ${digs[a]}. It saves nothing.`, p); continue }
          const [keep, drop] = wells[digs[a]] <= wells[digs[b]] ? [a, b] : [b, a], lost = digs[drop], well = wells[lost]
          if (p[2] >= well) { yield draw('dear', `${who} It could save the well at ${lost}, but that one costs only ${well}. So the pipe does not pay.`, p, { bad: [] }, 'bad'); continue }
          const kept = digs[keep]
          sets.join(drop, keep)
          price += p[2] - well
          laid.push(p.slice(0, 2))
          yield draw('swap', `${who} With it, the well at ${lost} for ${well} is not needed, the one at ${kept} serves both. That saves ${well - p[2]}: now ${price}.`, p, { bad: [lost] })
        }
        yield draw('end', `No pipe is left. The plan costs ${price}, with ${digs.filter((_, i) => sets.top(i) === i).length === 1 ? 'one well' : `${digs.filter((_, i) => sets.top(i) === i).length} wells`}.`)
        return price
      },
      code: {
        python: `
def cheapest_water(wells, pipes):
    parent = list(range(len(wells)))
    well = list(wells)                            #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    price = sum(wells)                            #@ begin
    for a, b, cost in sorted(pipes, key=lambda pipe: pipe[2]):
        p, q = top(a), top(b)
        if p == q:                                #@ same
            continue                              #@ same
        if well[p] > well[q]:
            p, q = q, p
        if cost >= well[q]:                       #@ dear
            continue                              #@ dear
        parent[q] = p                             #@ swap
        price += cost - well[q]                   #@ swap
    return price                                  #@ end
`,
        js: `
function cheapestWater(wells, pipes) {
  const parent = wells.map((_, i) => i);
  const top = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  let price = wells.reduce((sum, well) => sum + well, 0);   //@ begin
  for (const [a, b, cost] of [...pipes].sort((x, y) => x[2] - y[2])) {
    let p = top(a), q = top(b);
    if (p === q) continue;                        //@ same
    if (wells[p] > wells[q]) [p, q] = [q, p];
    if (cost >= wells[q]) continue;               //@ dear
    parent[q] = p;                                //@ swap
    price += cost - wells[q];                     //@ swap
  }
  return price;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int top(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int cheapestWater(int[] wells, int[][] pipes) {
    int[] parent = new int[wells.length];
    int price = 0;
    for (int i = 0; i < wells.length; i++) {
      parent[i] = i;
      price += wells[i];                          //@ begin
    }

    int[][] sorted = pipes.clone();
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);
    for (int[] pipe : sorted) {
      int p = top(parent, pipe[0]), q = top(parent, pipe[1]);
      if (p == q) continue;                       //@ same
      if (wells[p] > wells[q]) {
        int other = p;
        p = q;
        q = other;
      }
      if (pipe[2] >= wells[q]) continue;          //@ dear
      parent[q] = p;                              //@ swap
      price += pipe[2] - wells[q];                //@ swap
    }
    return price;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int cheapestWater(const vector<int>& wells, const vector<vector<int>>& pipes) {
  int n = wells.size(), price = 0;
  vector<int> parent(n);
  for (int i = 0; i < n; i++) {
    parent[i] = i;
    price += wells[i];                            //@ begin
  }

  auto sorted = pipes;
  sort(sorted.begin(), sorted.end(),
       [](const vector<int>& x, const vector<int>& y) { return x[2] < y[2]; });
  for (const auto& pipe : sorted) {
    int p = top(parent, pipe[0]), q = top(parent, pipe[1]);
    if (p == q) continue;                         //@ same
    if (wells[p] > wells[q]) swap(p, q);
    if (pipe[2] >= wells[q]) continue;            //@ dear
    parent[q] = p;                                //@ swap
    price += pipe[2] - wells[q];                  //@ swap
  }
  return price;                                   //@ end
}
`,
      },
    },
    {
      id: 'water-as-a-point',
      name: 'Draw the water below as one more point',
      time: 'O((n + m) log(n + m))', space: 'O(n + m)',
      cost: 'There are n + m links to sort, a well for each house and the m pipes. Every link then needs a few steps.',
      idea: [
        'The two kinds of things to buy make this hard: wells belong to one house, pipes to two. So make them alike. Below the village lies the ground water. Call it `W` and draw it as a point of its own.',
        'Digging a well at house `i` now means: join `i` with `W`, for the price of the well. And "every house has water" means: every house is connected with `W`.',
        'What is left is a network over n + 1 points that connects all of them for the lowest price. Take the links from cheap to dear, and leave out each one whose ends are connected already.',
      ],
      right: 'Each plan that gives water to all houses connects all points with `W`, and each network that connects all points gives water to all houses, for the same price. So the cheapest of the one kind is the cheapest of the other. A link that closes a ring is the dearest of this ring, because the others were taken before it, so nobody needs it.',
      use: 'The way to remember. An extra point turns "each may also pay for itself" into a normal link, in networks and in shortest paths alike.',
      views: { village: { type: 'graph', label: 'W: ground water, a line to it is a well' }, paid: { type: 'items', label: 'paid so far' } },
      *steps({ wells, pipes }) {
        const n = wells.length, sets = finder(n + 1), taken = [], paid = []
        const links = [...wells.map((w, i) => [i, n, w]), ...pipes]
        let total = 0
        const wet = () => upTo(n + 1).filter((i) => sets.top(i) === sets.top(n))
        const draw = (at, say, now, look = 'now') => ({ at, say, vars: { total }, village: { nodes: [...upTo(n), 'W'], edges: links, pos: [...ring(n), [0, 0]], tone: { kept: wet() }, paths: { good: taken, ...(now ? { [look]: [now.slice(0, 2)] } : {}) } }, paid: { cells: paid, tone: { now: now && look === 'now' ? [paid.length - 1] : [] } } })
        yield draw('begin', `The ground water becomes the point W. A line from W to a house is a well there, with its price. Violet points have water, so far only W.`)
        for (const link of [...links].sort((x, y) => x[2] - y[2])) {
          const [a, b, cost] = link, well = b === n, what = well ? `a well at ${a}` : `the pipe from ${a} to ${b}`
          const before = wet()
          if (!sets.join(a, b)) { yield draw('ring', well ? `Next is ${what} for ${cost}. But ${a} has water already, so the well would only close a ring.` : `Next is ${what} for ${cost}. Both are connected already, so it would only close a ring.`, link, 'bad'); continue }
          total += cost
          paid.push(cost)
          const fresh = wet().filter((x) => !before.includes(x))
          yield draw('take', `The cheapest link left is ${what}, for ${cost}. ${fresh.length ? `Now ${list(fresh)} ${fresh.length === 1 ? 'has' : 'have'} water.` : 'Neither has water yet, but one well will be enough for both.'}`, link)
          taken.push([a, b])
          if (taken.length === n) break
        }
        yield draw('end', `${n} ${n === 1 ? 'link connects' : 'links connect'} all houses with the water. Together they cost ${total}.`)
        return total
      },
      code: {
        python: `
def cheapest_water(wells, pipes):
    n = len(wells)
    water = n                                     #@ begin
    links = [(price, house, water) for house, price in enumerate(wells)]   #@ begin
    links += [(price, a, b) for a, b, price in pipes]
    links.sort()

    parent = list(range(n + 1))                   #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for price, a, b in links:
        p, q = top(a), top(b)
        if p == q:                                #@ ring
            continue                              #@ ring
        parent[p] = q                             #@ take
        total += price                            #@ take
    return total                                  #@ end
`,
        js: `
function cheapestWater(wells, pipes) {
  const n = wells.length, water = n;              //@ begin
  const links = wells.map((price, house) => [house, water, price]);   //@ begin
  for (const pipe of pipes) links.push(pipe);
  links.sort((x, y) => x[2] - y[2]);

  const parent = Array.from({ length: n + 1 }, (_, i) => i);   //@ begin
  const top = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  let total = 0;
  for (const [a, b, price] of links) {
    const p = top(a), q = top(b);
    if (p === q) continue;                        //@ ring
    parent[p] = q;                                //@ take
    total += price;                               //@ take
  }
  return total;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int top(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int cheapestWater(int[] wells, int[][] pipes) {
    int n = wells.length, water = n;              //@ begin
    List<int[]> links = new ArrayList<>(Arrays.asList(pipes));
    for (int i = 0; i < n; i++) links.add(new int[] {i, water, wells[i]});   //@ begin
    links.sort((x, y) -> x[2] - y[2]);

    int[] parent = new int[n + 1];
    for (int i = 0; i <= n; i++) parent[i] = i;   //@ begin
    int total = 0;
    for (int[] link : links) {
      int p = top(parent, link[0]), q = top(parent, link[1]);
      if (p == q) continue;                       //@ ring
      parent[p] = q;                              //@ take
      total += link[2];                           //@ take
    }
    return total;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int cheapestWater(const vector<int>& wells, const vector<vector<int>>& pipes) {
  int n = wells.size(), water = n;                //@ begin
  auto links = pipes;
  for (int i = 0; i < n; i++) links.push_back({i, water, wells[i]});   //@ begin
  sort(links.begin(), links.end(),
       [](const vector<int>& x, const vector<int>& y) { return x[2] < y[2]; });

  vector<int> parent(n + 1);
  for (int i = 0; i <= n; i++) parent[i] = i;     //@ begin
  int total = 0;
  for (const auto& link : links) {
    int p = top(parent, link[0]), q = top(parent, link[1]);
    if (p == q) continue;                         //@ ring
    parent[p] = q;                                //@ take
    total += link[2];                             //@ take
  }
  return total;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Digs only the cheapest well and lays pipes to all others',
      js: `
function cheapestWater(wells, pipes) {
  const parent = wells.map((_, i) => i), top = (x) => (parent[x] === x ? x : top(parent[x]));
  let total = 0;
  for (const [a, b, price] of [...pipes].sort((x, y) => x[2] - y[2])) {
    const p = top(a), q = top(b);
    if (p !== q) { parent[p] = q; total += price; }
  }
  const well = {};
  wells.forEach((w, i) => { const t = top(i); well[t] = Math.min(well[t] ?? Infinity, w); });
  return total + Object.values(well).reduce((s, w) => s + w, 0);
}
`,
    },
    {
      name: 'Lets each house pay for the cheapest thing it can buy',
      js: `
function cheapestWater(wells, pipes) {
  const cheapest = [...wells];
  for (const [a, b, price] of pipes) { cheapest[a] = Math.min(cheapest[a], price); cheapest[b] = Math.min(cheapest[b], price); }
  return cheapest.reduce((s, x) => s + x, 0);
}
`,
    },
    {
      name: 'Goes from house to house and joins it to earlier ones',
      js: `
function cheapestWater(wells, pipes) {
  let total = 0;
  wells.forEach((well, i) => {
    let best = well;
    for (const [a, b, price] of pipes) if (Math.max(a, b) === i) best = Math.min(best, price);
    total += best;
  });
  return total;
}
`,
    },
    {
      name: 'Compares a pipe with the wells of its two ends only',
      js: `
function cheapestWater(wells, pipes) {
  const parent = wells.map((_, i) => i), top = (x) => (parent[x] === x ? x : top(parent[x]));
  let total = wells.reduce((s, x) => s + x, 0);
  for (const [a, b, price] of [...pipes].sort((x, y) => x[2] - y[2])) {
    const p = top(a), q = top(b), dear = Math.max(wells[a], wells[b]);
    if (p !== q && price < dear) { parent[p] = q; total += price - dear; }
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Thinking that one well must be enough', text: 'It is tempting to connect all houses with pipes first and to add the cheapest well. But a second well can be cheaper than a long pipe between two parts of the village.', wrong: 'Digs only the cheapest well and lays pipes to all others', shows: { wells: [2, 2], pipes: [[0, 1, 9]] } },
    { title: 'Letting each house decide alone', text: 'If two neighbours both choose the pipe between them, the pipe is paid twice and there is no well at all. Whether a pipe helps depends on what the others do.', wrong: 'Lets each house pay for the cheapest thing it can buy', shows: { wells: [5, 6], pipes: [[0, 1, 1]] } },
    { title: 'Going through the houses in their order', text: 'A house that comes early may dig for a lot of money, although a later neighbour has a cheap well. Go by price, not by house number.', wrong: 'Goes from house to house and joins it to earlier ones', shows: { wells: [9, 1], pipes: [[0, 1, 2]] } },
    { title: 'Forgetting that a group has only one well left', text: 'When two groups are joined, the well that can be given up is that of a group, not that of the two houses at the pipe. Those may have given up theirs long ago.', wrong: 'Compares a pipe with the wells of its two ends only', shows: { wells: [3, 9, 8, 2], pipes: [[0, 1, 1], [1, 2, 7], [2, 3, 1]] } },
  ],
  questions: [
    { q: 'What is a virtual node?', a: 'A point that is not part of the task and is only added to make things alike. Here it stands for the ground water. In the search for the nearest of several bakeries it would be a point joined to every bakery with length 0.' },
    { q: 'How do I see which wells are dug?', a: 'Look at the links that were taken. Each one that ends at the extra point is a well, each other one is a pipe. The first sample takes two links to `W`, from 1 and from 3.' },
    { q: 'Is there always an answer?', a: 'Yes. Every house can dig, so even without a single pipe there is a plan. That is why the task does not mention -1.' },
    { q: 'Can I also grow the network from the water?', a: 'Yes, with the method of Prim. Begin at the extra point and put all wells into a heap. Take out the cheapest link that leads to a dry house, and add the pipes of this house. The price is the same.' },
  ],
  related: ['cheapest-network-that-connects-all', 'cheapest-network-with-some-links-built', 'lightest-link-out-of-a-group'],
}
