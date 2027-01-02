const MOD = 1000000007n
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`
const times = (...list) => Number(list.reduce((a, b) => (a * BigInt(b)) % MOD, 1n))
function inverse(a) { let result = 1n, base = BigInt(a) % MOD; for (let e = MOD - 2n; e; e >>= 1n) { if (e & 1n) result = (result * base) % MOD; base = (base * base) % MOD } return result }
function factorial(n) { let all = 1n; for (let k = 2n; k <= n; k++) all = (all * k) % MOD; return Number(all) }
// The crystal as it hangs from one of its points
function crystal(rods) {
  const n = rods.length + 1, links = range(0, n).map(() => [])
  for (const [a, b] of rods) { links[a]?.push(b); links[b]?.push(a) }
  return (start) => {
    const above = Array(n).fill(-1), order = [start], met = Array(n).fill(false), size = Array(n).fill(1), kids = range(0, n).map(() => [])
    met[start] = true
    for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; above[w] = v; kids[v].push(w); order.push(w) }
    for (const v of [...order].reverse()) if (v !== start && above[v] >= 0) size[above[v]] += size[v]
    return { n, above, order, size, kids, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: start, tone, ...(notes ? { notes } : {}) }) }
  }
}
// Rods from the point above each one, with new names for all points and the two ends in any order
function grown(r, above) {
  const names = r.shuffle(range(0, above.length))
  return { rods: r.shuffle(range(1, above.length).map((i) => (r.chance(0.5) ? [names[i], names[above[i]]] : [names[above[i]], names[i]]))) }
}
// Along a row of n points, the k-th one has (n - 1)! / (k! (n - 1 - k)!) orders
function alongARow({ rods }) {
  const n = rods.length + 1, out = Array(n), ends = Array(n).fill(0), fact = [1n], back = []
  for (const [a, b] of rods) { ends[a]++; ends[b]++ }
  for (let k = 1; k < n; k++) fact[k] = (fact[k - 1] * BigInt(k)) % MOD
  back[n - 1] = inverse(Number(fact[n - 1]))
  for (let k = n - 1; k > 0; k--) back[k - 1] = (back[k] * BigInt(k)) % MOD
  crystal(rods)(ends.indexOf(1)).order.forEach((v, k) => { out[v] = Number((((fact[n - 1] * back[k]) % MOD) * back[n - 1 - k]) % MOD) })
  return out
}
function aroundOne({ rods }) {
  const n = rods.length + 1, ends = Array(n).fill(0), leaf = factorial(n - 2)
  for (const [a, b] of rods) { ends[a]++; ends[b]++ }
  return ends.map((k) => (k > 1 ? times(leaf, n - 1) : leaf))
}

export default {
  rank: 14024,
  title: 'In how many orders can a tree grow',
  known: ['rerooting'],
  also: ['count linear extensions of a rooted tree for every root', 'hook length formula for trees', 'number of ways to build a tree node by node', 'topological orders of a tree with each node as the root'],
  level: 'hard',
  sections: ['number-theory', 'binary-trees'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'rerooting', 'combinations', 'remainders'],
  topics: ['trees', 'graph-traversal'],
  about: 'A crystal grows point by point, always along a rod to one that is there already. In how many orders, from each point as the first?',

  task: [
    'A crystal is made of points, numbered from 0, and rods. Each pair `[a, b]` in `rods` is a rod between two points. The rods hold all points together, and there is always one point more than there are rods, so there is no ring.',
    'The crystal grows one point at a time. It begins with a single one. Each further point can only appear at the other end of a rod whose first end is there already.',
    'Return a list that says for each point: if the crystal begins there, in how many different orders can all its points appear? These numbers get huge, so give their remainders after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'growthOrders',
    takes: { rods: { type: 'int[][]', label: 'Rods between points', min: 0, max: 199999, least: 0, upTo: 199999, most: 7 } },
    gives: 'int[]',
    valid({ rods }) {
      const n = rods.length + 1
      if (rods.some((t) => t.length !== 2)) return 'Each rod joins two points.'
      if (rods.some((t) => t.some((v) => v >= n))) return `With ${n - 1} ${n === 2 ? 'rod' : 'rods'} the last point is number ${n - 1}.`
      return crystal(rods)(0).order.length < n ? 'The rods form a ring somewhere, or a point is loose.' : undefined
    },
  },
  examples: [
    { in: { rods: [[2, 0], [0, 3], [3, 1], [3, 5], [4, 2]] }, out: [20, 4, 10, 20, 2, 4], why: 'From point 4 the next ones have to be 2, 0 and 3, and only 1 and 5 can come in two orders. So point 4 has 2. From point 0 the branch of 2 and the branch of 3 can take turns in many ways, which makes 20.' },
    { in: { rods: [[1, 3], [3, 0], [0, 2]] }, out: [3, 1, 1, 3], why: 'A row 1, 3, 0, 2. From an end there is only one order. From point 3 you can have 1, 0, 2 or 0, 1, 2 or 0, 2, 1 after it.' },
  ],
  limits: [
    { is: '0 to 199,999 rods', so: 'Going through the whole crystal once for each first point makes 40 billion steps.' },
  ],
  hints: [
    'Take one first point and hang the crystal on it. Line up all points in any order at all. When is such an order possible for the crystal?',
    'Each point has to come before all that hang below it. In a branch with 5 points, which part of all orders has the top one in front of the other four?',
    'Now move the first point along one rod to its neighbour. Which branches have another size after that, and which ones stay as they were?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the crystal, hanging on its first point' } },
    *steps({ rods }) {
      const at = crystal(rods)
      yield { say: 'Six points, five rods. Point 4 is the first one here, and the others hang below it.', tree: at(4).tree({ now: [4] }) }
      yield { say: 'After 4 only 2 can come, after that only 0, then only 3. Each rod needs one end that is there.', tree: at(4).tree({ now: [4, 2, 0, 3] }) }
      yield { say: 'Now 1 and 5 are both possible, in either order. So point 4 has 2 orders.', tree: at(4).tree({ kept: [4, 2, 0, 3], good: [1, 5] }) }
      yield { say: 'From 0 there are two branches, and they may take turns: 0, 3, 2, 5, 4, 1 is fine.', tree: at(0).tree({ now: [0], pair: [2, 4], good: [3, 1, 5] }) }
      yield { say: 'But 4 never comes before 2, and 1 and 5 never before 3. In all there are 20 orders from point 0.', tree: at(0).tree({ now: [0], bad: [4, 1, 5] }) }
      yield { say: 'Return the number for each of the six points, here written below them.', tree: at(0).tree({}, [20, 4, 10, 20, 2, 4]) }
    },
  },
  hidden: [
    { name: 'A single point', in: { rods: [] }, breaks: 'Looking for a rod where there is none. One point can appear in exactly one way.' },
    { name: 'Two long branches', in: { rods: [[0, 1], [1, 2], [0, 3], [3, 4]] }, breaks: 'Finishing one branch before the other one begins. They can take turns: 0, 1, 3, 2, 4.', catches: ['Finishes one branch before the next'] },
    { name: 'All around one', in: { rods: [[3, 0], [1, 3], [3, 2], [4, 3]] }, breaks: 'Giving every point the same answer. From the middle there are 24 orders, from outside only 6.', catches: ['Lets points appear anywhere'] },
    { name: 'The higher number first', in: { rods: [[3, 1], [2, 0], [3, 2]] }, breaks: 'Reading each rod only from the first point to the second. Then the crystal does not get away from point 0.', catches: ['Follows the rods in one direction only'] },
    { name: 'A row of forty', size: 40, make: (r, n) => grown(r, range(-1, n - 1)), want: alongARow, breaks: 'Dividing a remainder as if it were the number itself. From the middle there are about 69 billion orders.', catches: ['Divides remainders like ordinary numbers', 'Loses digits in large products'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => grown(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 20), i - 1) : -1))), breaks: 'Products that grow beyond what a number can hold, or a division that is none.', catches: ['Divides remainders like ordinary numbers', 'Loses digits in large products', 'Finishes one branch before the next', 'Lets points appear anywhere'] },
    { name: 'Largest size, one long row', size: 200000, make: (r, n) => grown(r, range(-1, n - 1)), want: alongARow, breaks: 'A function that calls itself from point to point, 200,000 calls deep. And starting anew for each point.', catches: ['anew-for-each-point'] },
    { name: 'Largest size, all around one', size: 200000, make: (r, n) => grown(r, range(-1, n - 1).map((p) => Math.min(p, 0))), want: aroundOne, breaks: 'Starting anew for each point, although all but one have the same answer.', catches: ['anew-for-each-point'] },
    { name: 'Largest size, a row with a bush', size: 200000, make: (r, n) => grown(r, range(-1, n - 1).map((p) => Math.min(p, n >> 1))), breaks: 'Going through the whole crystal for each first point. That is 200,000 times 200,000 points.', catches: ['anew-for-each-point'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => grown(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 400), i - 1) : -1))), breaks: 'A point that gets its number before its neighbour has one. The numbers of the points say nothing about the order.', catches: ['anew-for-each-point'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5)
    return grown(r, range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)))
  },
  worst: (n) => ({ rods: range(1, n).map((i) => [i - 1, i]) }),

  approaches: [
    {
      id: 'anew-for-each-point',
      name: 'Hang it up anew for each point',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n first points the whole crystal is gone through once, whatever it looks like. With 200,000 points that is 40 billion steps.',
      idea: [
        'Take one first point and hang the crystal on it. Now every point has a branch: itself and all that hangs below.',
        'Line up all n points in any order, there are 1 · 2 · 3 · … · n ways. Such an order is possible when each point comes before the rest of its branch. In a branch of 5 points the top one is in front in one of 5 orders. So divide the number of all orders by the sizes of all branches.',
        'With remainders there is no ordinary division. But 1,000,000,007 is a prime number, and for such a number p the power `x` to the p - 2 does the job: multiplying by it is the same as dividing by `x`.',
      ],
      right: 'Which point of a branch comes first says nothing about the order of the points in the smaller branches below. So the conditions do not depend on each other, and each one leaves exactly one of `size` orders. What remains is the number of all orders divided by the product of all sizes.',
      use: 'When you need the number for one first point only. Then it takes one round through the crystal.',
      views: { tree: { type: 'tree', label: 'below each point: size of its branch' }, answers: { type: 'row', label: 'orders from each point' } },
      *steps({ rods }) {
        const at = crystal(rods), n = rods.length + 1, all = factorial(n), answers = [], rest = n > 12 ? ', as remainders' : ''
        yield { at: 'begin', say: `${points(n)} can be lined up in ${all} ways${n > 12 ? ' (as a remainder)' : ''}. Most of these orders are not possible for the crystal.`, vars: { all }, tree: at(0).tree(), answers: { cells: [] } }
        for (let start = 0; start < n; start++) {
          const { size, order, tree } = at(start), large = order.map((v) => size[v]).filter((s) => s > 1), product = times(...large)
          answers.push(times(all, inverse(product)))
          yield { at: ['hang', 'count'], say: `Hang it on ${start}. ${large.length ? `Branches with more than one point have ${said(large)}, which makes ${product} multiplied` : 'There is only this one point'}. ${all} : ${product} = ${answers[start]}${rest}.`, vars: { all, start, product }, tree: tree({ now: [start] }, size), answers: { cells: [...answers], tone: { now: [start] } } }
        }
        yield { at: 'end', say: 'Every point has been the first one once.', vars: { all }, tree: at(0).tree(), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
MOD = 1_000_000_007

def growth_orders(rods):
    n = len(rods) + 1
    links = [[] for _ in range(n)]
    for a, b in rods:
        links[a].append(b)
        links[b].append(a)
    everything = 1
    for k in range(2, n + 1):
        everything = everything * k % MOD
    answers = []                                  #@ begin
    for start in range(n):
        above = [-1] * n
        order = [start]                           #@ hang
        for v in order:
            for w in links[v]:
                if w != above[v]:
                    above[w] = v
                    order.append(w)
        size, product = [1] * n, 1
        for v in reversed(order):
            product = product * size[v] % MOD
            if v != start:
                size[above[v]] += size[v]
        answers.append(everything * pow(product, MOD - 2, MOD) % MOD)  #@ count
    return answers                                #@ end
`,
        js: `
const MOD = 1000000007;

// In two halves, because a * b can be too large for an exact number
function times(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function power(x, e) {
  let result = 1;
  for (; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = times(result, x);
    x = times(x, x);
  }
  return result;
}

function growthOrders(rods) {
  const n = rods.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b] of rods) {
    links[a].push(b);
    links[b].push(a);
  }
  let everything = 1;
  for (let k = 2; k <= n; k++) everything = times(everything, k);
  const answers = [];                             //@ begin
  for (let start = 0; start < n; start++) {
    const above = Array(n).fill(-1), order = [start]; //@ hang
    for (const v of order) {
      for (const w of links[v]) {
        if (w !== above[v]) {
          above[w] = v;
          order.push(w);
        }
      }
    }
    const size = Array(n).fill(1);
    let product = 1;
    for (let i = n - 1; i >= 0; i--) {
      const v = order[i];
      product = times(product, size[v]);
      if (i > 0) size[above[v]] += size[v];
    }
    answers.push(times(everything, power(product, MOD - 2))); //@ count
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long MOD = 1_000_000_007;

  static long power(long x, long e) {
    long result = 1;
    for (; e > 0; e /= 2) {
      if (e % 2 == 1) result = result * x % MOD;
      x = x * x % MOD;
    }
    return result;
  }

  static int[] growthOrders(int[][] rods) {
    int n = rods.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] rod : rods) {
      links.get(rod[0]).add(rod[1]);
      links.get(rod[1]).add(rod[0]);
    }
    long everything = 1;
    for (int k = 2; k <= n; k++) everything = everything * k % MOD;
    int[] answers = new int[n];                   //@ begin
    for (int start = 0; start < n; start++) {
      int[] above = new int[n], order = new int[n], size = new int[n];
      above[start] = -1;
      order[0] = start;                           //@ hang
      int met = 1;
      for (int i = 0; i < n; i++) {
        int v = order[i];
        for (int w : links.get(v)) {
          if (w != above[v]) {
            above[w] = v;
            order[met++] = w;
          }
        }
      }
      Arrays.fill(size, 1);
      long product = 1;
      for (int i = n - 1; i >= 0; i--) {
        int v = order[i];
        product = product * size[v] % MOD;
        if (i > 0) size[above[v]] += size[v];
      }
      answers[start] = (int) (everything * power(product, MOD - 2) % MOD); //@ count
    }
    return answers;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long MOD = 1000000007;

long long power(long long x, long long e) {
  long long result = 1;
  for (; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * x % MOD;
    x = x * x % MOD;
  }
  return result;
}

vector<int> growthOrders(const vector<vector<int>>& rods) {
  int n = rods.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& rod : rods) {
    links[rod[0]].push_back(rod[1]);
    links[rod[1]].push_back(rod[0]);
  }
  long long everything = 1;
  for (int k = 2; k <= n; k++) everything = everything * k % MOD;
  vector<int> answers;                            //@ begin
  for (int start = 0; start < n; start++) {
    vector<int> above(n, -1), order = {start}, size(n, 1); //@ hang
    for (int i = 0; i < (int)order.size(); i++) {
      int v = order[i];
      for (int w : links[v]) {
        if (w != above[v]) {
          above[w] = v;
          order.push_back(w);
        }
      }
    }
    long long product = 1;
    for (int i = n - 1; i >= 0; i--) {
      int v = order[i];
      product = product * size[v] % MOD;
      if (i > 0) size[above[v]] += size[v];
    }
    answers.push_back(everything * power(product, MOD - 2) % MOD); //@ count
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'move-the-first-point',
      name: 'Move the first point along a rod',
      time: 'O(n)', space: 'O(n)',
      cost: 'The crystal is gone through once for the sizes, and once more to hand the answers from point to point. Each rod needs two multiplications.',
      idea: [
        'Hang the crystal on point 0 and work out its answer as before: the number of all orders, divided by the sizes of all branches.',
        'Now move the first point over one rod, from `v` to its neighbour `c` below. Nearly all branches stay the same. Only two change: `c` had s points and now has all n, and `v` had all n and now has the other n - s.',
        'So in the product of the sizes the s is gone, and n - s has come in. The answer of `c` is the answer of `v` times s, divided by n - s.',
        'To divide quickly, keep a list of inverses for 1 to n. Each one follows from a smaller one, without a power: `inverse[k]` is (MOD - MOD / k) · `inverse[MOD % k]`, with MOD / k rounded down.',
      ],
      right: 'Cut the rod between v and c: two parts, one with s points, one with n - s. Whichever of the two is on top, no other branch notices, because all others lie completely in one of the parts and hang there in the same way. So only these two sizes change. And since every point but 0 has a neighbour above it that gets its answer earlier, all of them are reached.',
      use: 'Whenever a value is wanted for every node as the root, and a move to a neighbour changes only a little.',
      views: { tree: { type: 'tree', label: 'hanging on 0, below: size of each branch' }, answers: { type: 'row', label: 'orders from each point' } },
      *steps({ rods }) {
        const { n, size, order, above, tree, kids } = crystal(rods)(0), all = factorial(n), answers = Array(n).fill(''), rest = n > 12 ? ', as remainders' : ''
        const branch = (c) => { const list = [c]; for (const v of list) list.push(...kids[v]); return list }
        const large = order.map((v) => size[v]).filter((s) => s > 1), product = times(...large)
        answers[0] = times(all, inverse(product))
        yield { at: ['size', 'first'], say: `Hang the crystal on 0. ${all} orders in all${large.length ? `, divided by ${said(large)}` : ''}: point 0 has ${answers[0]}${rest}.`, vars: {}, tree: tree({ now: [0] }, size), answers: { cells: [...answers], tone: { now: [0] } } }
        for (const c of order.slice(1)) {
          const v = above[c], s = size[c]
          answers[c] = times(answers[v], s, inverse(n - s))
          yield { at: 'move', say: `From ${v} to ${c}. On this side of the rod ${s === 1 ? 'is' : 'are'} ${points(s)}, on the other ${n - s}. ${answers[v]} · ${s} : ${n - s} = ${answers[c]}${rest}.`, vars: { v: c, part: s }, tree: tree({ now: [c], good: branch(c).slice(1), pair: [v] }, size), answers: { cells: [...answers], tone: { now: [c], pair: [v] } } }
        }
        yield { at: 'end', say: 'Every point has got its answer from a neighbour.', vars: {}, tree: tree({}, size), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
MOD = 1_000_000_007

def growth_orders(rods):
    n = len(rods) + 1
    links = [[] for _ in range(n)]
    for a, b in rods:
        links[a].append(b)
        links[b].append(a)
    above, order = [-1] * n, [0]
    for v in order:
        for w in links[v]:
            if w != above[v]:
                above[w] = v
                order.append(w)
    size = [1] * n
    for v in reversed(order[1:]):
        size[above[v]] += size[v]                 #@ size
    inverse = [1] * (n + 1)
    for k in range(2, n + 1):
        inverse[k] = (MOD - MOD // k) * inverse[MOD % k] % MOD
    answers = [1] * n
    for v in range(n):                            # n! divided by all sizes
        answers[0] = answers[0] * (v + 1) % MOD * inverse[size[v]] % MOD  #@ first
    for v in order[1:]:
        part = size[v]
        answers[v] = answers[above[v]] * part % MOD * inverse[n - part] % MOD  #@ move
    return answers                                #@ end
`,
        js: `
const MOD = 1000000007;

// In two halves, because a * b can be too large for an exact number
function times(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function growthOrders(rods) {
  const n = rods.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b] of rods) {
    links[a].push(b);
    links[b].push(a);
  }
  const above = Array(n).fill(-1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w !== above[v]) {
        above[w] = v;
        order.push(w);
      }
    }
  }
  const size = Array(n).fill(1);
  for (let i = n - 1; i > 0; i--) {
    size[above[order[i]]] += size[order[i]];      //@ size
  }
  const inverse = Array(n + 1).fill(1);
  for (let k = 2; k <= n; k++) {
    inverse[k] = times(MOD - Math.floor(MOD / k), inverse[MOD % k]);
  }
  const answers = Array(n).fill(1);
  for (let v = 0; v < n; v++) {                   // n! divided by all sizes
    answers[0] = times(times(answers[0], v + 1), inverse[size[v]]); //@ first
  }
  for (let i = 1; i < n; i++) {
    const v = order[i], part = size[v];
    answers[v] = times(times(answers[above[v]], part), inverse[n - part]); //@ move
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] growthOrders(int[][] rods) {
    final long MOD = 1_000_000_007;
    int n = rods.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] rod : rods) {
      links.get(rod[0]).add(rod[1]);
      links.get(rod[1]).add(rod[0]);
    }
    int[] above = new int[n], order = new int[n], size = new int[n];
    above[0] = -1;
    int met = 1;
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w != above[v]) {
          above[w] = v;
          order[met++] = w;
        }
      }
    }
    Arrays.fill(size, 1);
    for (int i = n - 1; i > 0; i--) {
      size[above[order[i]]] += size[order[i]];    //@ size
    }
    long[] inverse = new long[n + 1];
    inverse[1] = 1;
    for (int k = 2; k <= n; k++) {
      inverse[k] = (MOD - MOD / k) * inverse[(int) (MOD % k)] % MOD;
    }
    long first = 1;
    for (int v = 0; v < n; v++) {                 // n! divided by all sizes
      first = first * (v + 1) % MOD * inverse[size[v]] % MOD; //@ first
    }
    int[] answers = new int[n];
    answers[0] = (int) first;
    for (int i = 1; i < n; i++) {
      int v = order[i], part = size[v];
      long before = answers[above[v]];
      answers[v] = (int) (before * part % MOD * inverse[n - part] % MOD); //@ move
    }
    return answers;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> growthOrders(const vector<vector<int>>& rods) {
  const long long MOD = 1000000007;
  int n = rods.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& rod : rods) {
    links[rod[0]].push_back(rod[1]);
    links[rod[1]].push_back(rod[0]);
  }
  vector<int> above(n, -1), order = {0}, size(n, 1);
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w != above[v]) {
        above[w] = v;
        order.push_back(w);
      }
    }
  }
  for (int i = n - 1; i > 0; i--) {
    size[above[order[i]]] += size[order[i]];      //@ size
  }
  vector<long long> inverse(n + 1, 1);
  for (int k = 2; k <= n; k++) {
    inverse[k] = (MOD - MOD / k) * inverse[MOD % k] % MOD;
  }
  long long first = 1;
  for (int v = 0; v < n; v++) {                   // n! divided by all sizes
    first = first * (v + 1) % MOD * inverse[size[v]] % MOD; //@ first
  }
  vector<int> answers(n, first);
  for (int i = 1; i < n; i++) {
    int v = order[i], part = size[v];
    long long before = answers[above[v]];
    answers[v] = before * part % MOD * inverse[n - part] % MOD; //@ move
  }
  return answers;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Finishes one branch before the next',
      js: `
function growthOrders(rods) {
  const n = rods.length + 1, ends = Array(n).fill(0), M = 1000000007n;
  for (const [a, b] of rods) { ends[a]++; ends[b]++; }
  const orders = (k) => { let f = 1n; for (let i = 2; i <= k; i++) f = f * BigInt(i) % M; return f; };
  const inverse = (x) => { let y = 1n, e = M - 2n; for (; e; e >>= 1n) { if (e & 1n) y = y * x % M; x = x * x % M; } return y; };
  let all = 1n;
  for (const k of ends) all = all * orders(k - 1) % M;
  return ends.map((k) => Number(all * inverse(orders(k - 1)) % M * orders(k) % M));
}
`,
    },
    {
      name: 'Lets points appear anywhere',
      js: `
function growthOrders(rods) {
  let all = 1n;
  for (let k = 2; k <= rods.length; k++) all = all * BigInt(k) % 1000000007n;
  return Array(rods.length + 1).fill(Number(all));
}
`,
    },
    ...[
      ['Divides remainders like ordinary numbers', 'Number(BigInt(a) * BigInt(b) % 1000000007n)', 'Math.floor(a / b)', 'links[b].push(a);'],
      ['Loses digits in large products', '(a * b) % 1000000007', 'times(a, power(b, 1000000005))', 'links[b].push(a);'],
      ['Follows the rods in one direction only', 'Number(BigInt(a) * BigInt(b) % 1000000007n)', 'times(a, power(b, 1000000005))', ''],
    ].map(([name, product, quotient, back]) => ({
      name,
      js: `
function growthOrders(rods) {
  const n = rods.length + 1, links = Array.from({ length: n }, () => []);
  const times = (a, b) => ${product};
  const power = (x, e) => { let y = 1; for (; e > 0; e = Math.floor(e / 2)) { if (e % 2) y = times(y, x); x = times(x, x); } return y; };
  const divide = (a, b) => ${quotient};
  for (const [a, b] of rods) { links[a].push(b); ${back} }
  const above = Array(n).fill(-1), order = [0], size = Array(n).fill(1), answers = Array(n).fill(0);
  for (const v of order) for (const w of links[v]) if (w !== above[v]) { above[w] = v; order.push(w); }
  for (const v of [...order].reverse()) if (v) size[above[v]] += size[v];
  let all = 1, product = 1;
  for (let k = 2; k <= n; k++) all = times(all, k);
  for (const s of size) product = times(product, s);
  answers[0] = divide(all, product);
  for (const v of order) if (v) answers[v] = divide(times(answers[above[v]], size[v]), n - size[v]);
  return answers;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Not letting the branches take turns', text: 'After the first point of one branch the next one may come from another branch. If you multiply only the orders within the branches, and the orders in which the branches are finished, most of the possibilities are missing.', wrong: 'Finishes one branch before the next', shows: { rods: [[0, 1], [1, 2], [0, 3]] } },
    { title: 'Dividing a remainder', text: '24 : 6 is 4. But if all you know is the remainder of a large number, dividing it by 6 tells you nothing. Multiply by the inverse instead. It exists for each size here, since none of them is a multiple of the prime 1,000,000,007.' },
    { title: 'Products that are too large', text: 'Two remainders multiplied have up to 18 digits. In Java and C++ that needs 64 bits, and JavaScript is exact only up to 15 digits: multiply there in two halves, or use BigInt.', wrong: 'Loses digits in large products', shows: { rods: [[2, 1], [1, 0], [0, 3]] } },
    { title: 'Reading a rod only one way', text: 'A rod joins both points, and the pair does not say which one is there first. Write each down at the other one.', wrong: 'Follows the rods in one direction only', shows: { rods: [[1, 0], [1, 2]] } },
  ],
  questions: [
    { q: 'Can I see that the formula is right in a small case?', a: 'Take the row 1, 0, 2 and begin in the middle. There are 6 ways to line up three points. The branches have 3, 1 and 1 points, so 6 : 3 = 2. And indeed: 0, 1, 2 and 0, 2, 1.' },
    { q: 'Would weaving the branches lead to the same?', a: 'Yes. Weave two branches into each other: you choose which of the next places belong to the first one, and the number of choices is a binomial coefficient. Multiply that over all points, and nearly everything cancels out. What is left is the number of all orders divided by the sizes.' },
    { q: 'Where does the formula for the inverses come from?', a: 'With q = p / k rounded down and r the rest, p = q · k + r. As remainders this is 0 = q · k + r. Solve it for 1 / k, and you get -q / r. The rest r is smaller than k, so its inverse is known already.' },
    { q: 'What if p were not a prime number, or smaller than n?', a: 'Then some sizes have no inverse, and you may not divide. You would have to weave the branches with a table of combinations, or keep the prime factors of all sizes.' },
  ],
  related: ['orders-that-build-the-same-search-tree', 'sum-of-distances-to-all-nodes', 'size-of-every-subtree'],
}
