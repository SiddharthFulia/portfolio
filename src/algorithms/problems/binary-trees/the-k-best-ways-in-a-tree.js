const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 1000000
/** All ways of a tree with n villages, but not more than a task may ask for. */
const allOf = (n) => Math.min(50000, (n * (n + 1)) / 2)
/** The villages by number, level by level, and their order from left to right with the sums from the top. */
function villages(cells) {
  const number = new Map(), value = [], cell = []
  cells.forEach((v, i) => { if (v !== null) { number.set(i, value.length); value.push(v); cell.push(i) } })
  const n = value.length, parent = Array(n).fill(-1), kids = [], total = [...value], size = Array(n).fill(1), first = Array(n).fill(0), place = [], order = []
  for (let v = 0, at = 1; v < n; v++) { kids.push([number.get(at++) ?? -1, number.get(at++) ?? -1]); for (const k of kids[v]) if (k >= 0) { parent[k] = v; total[k] += total[v] } }
  for (let v = n - 1; v > 0; v--) size[parent[v]] += size[v]
  for (let v = 0; v < n; v++) {
    const [l, r] = kids[v]
    place[v] = first[v] + (l < 0 ? 0 : size[l])
    order[place[v]] = v
    if (l >= 0) first[l] = first[v]
    if (r >= 0) first[r] = place[v] + 1
  }
  // The villages on the way between two of them. A parent always has the smaller number.
  const between = (a, b) => { const out = new Set([a, b]); while (a !== b) { if (a > b) a = parent[a]; else b = parent[b]; out.add(a).add(b) } return [...out] }
  return { n, value, cell, parent, kids, total, place, order, first, last: first.map((f, v) => f + size[v] - 1), between, on: (list) => list.map((v) => cell[v]) }
}
// A heap with the best on top.
function push(heap, x) { let i = heap.push(x) - 1; for (; i > 0 && heap[(i - 1) >> 1].worth < x.worth; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1]; heap[i] = x }
function pop(heap) {
  const top = heap[0], x = heap.pop()
  if (!heap.length) return top
  let i = 0
  for (let c = 1; c < heap.length; c = 2 * i + 1) { if (c + 1 < heap.length && heap[c + 1].worth > heap[c].worth) c++; if (heap[c].worth <= x.worth) break; heap[i] = heap[c]; i = c }
  heap[i] = x
  return top
}
// A tree from the two children of each village and its value, level by level.
function listed(kids, value) {
  const cells = [], line = [0]
  for (const v of line) { if (v < 0) { cells.push(null); continue } cells.push(value(v)); line.push(kids[v][0], kids[v][1]) }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
const grow = (n) => Array.from({ length: n }, () => [-1, -1])
/** Any shape with n villages. With `late` close to 1 the new ones go to the last places, which makes long branches. */
function shape(r, n, late) {
  const kids = grow(n), open = [[0, 0], [0, 1]]
  for (let v = 1; v < n; v++) {
    const at = r.chance(late) ? open.length - 1 - r.int(0, Math.min(3, open.length - 1)) : r.int(0, open.length - 1), [to, side] = open[at]
    open[at] = open.at(-1); open.pop()
    kids[to][side] = v
    open.push([v, 0], [v, 1])
  }
  return kids
}
/** One road from the top to the last village, which turns left and right by chance. */
function road(r, n) { const kids = grow(n); for (let v = 0; v < n - 1; v++) kids[v][r.int(0, 1)] = v + 1; return kids }
/** A road through the first half of the villages. All the others hang below its end, close together. */
function roadAndTown(r, n) {
  const half = n >> 1, kids = road(r, half)
  for (const two of shape(r, n - half, 0)) kids.push(two.map((k) => (k < 0 ? k : k + half)))
  kids[half - 1][r.int(0, 1)] = half
  return kids
}
/** One road whose last village is worth a million. The sums on the way are small, and smallest in the first quarter. */
function farVillage(r, n) {
  const kids = road(r, n), sum = range(0, n).map((v) => r.int(-500, 500) + (v < n >> 2 ? 0 : 2000))
  return listed(kids, (v) => (v === n - 1 ? MOST : sum[v] - (sum[v - 1] ?? 0)))
}

const quick = `
function bestWays(root, k) {
  const nodes = [root], left = [], right = [], total = [root.value];
  const number = (child, v) => child ? (total.push(total[v] + child.value), nodes.push(child) - 1) : -1;
  for (let v = 0; v < nodes.length; v++) { left.push(number(nodes[v].left, v)); right.push(number(nodes[v].right, v)); }
  const n = nodes.length, size = new Int32Array(n).fill(1), first = new Int32Array(n), place = new Int32Array(n), sums = Array(n);
  for (let v = n - 1; v >= 0; v--) for (const c of [left[v], right[v]]) if (c >= 0) size[v] += size[c];
  for (let v = 0; v < n; v++) {
    place[v] = first[v] + (left[v] < 0 ? 0 : size[left[v]]);
    sums[place[v]] = total[v];
    if (left[v] >= 0) first[left[v]] = first[v];
    if (right[v] >= 0) first[right[v]] = place[v] + 1;
  }
  const larger = (i, j) => (sums[i] < sums[j] ? j : i), table = [Int32Array.from({ length: n }, (_, i) => i)];
  for (let half = 1; 2 * half <= n; half *= 2) { const row = table.at(-1); table.push(Int32Array.from({ length: n - 2 * half + 1 }, (_, i) => larger(row[i], row[i + half]))); }
  const largest = (a, b) => { const s = 31 - Math.clz32(b - a + 1); return larger(table[s][a], table[s][b + 1 - (1 << s)]); };
  const heap = [];
  const offer = (a, b, c, d, less) => {
    if (a > b || c > d) return;
    const x = largest(a, b), y = largest(c, d), worth = sums[x] + sums[y] - less, entry = { worth, a, b, c, d, x, y, less };
    let i = heap.push(entry) - 1;
    for (; i > 0 && heap[(i - 1) >> 1].worth < worth; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
    heap[i] = entry;
  };
  const pop = () => {
    const top = heap[0], x = heap.pop();
    if (!heap.length) return top;
    let i = 0;
    for (let c = 1; c < heap.length; c = 2 * i + 1) {
      if (c + 1 < heap.length && heap[c + 1].worth > heap[c].worth) c++;
      if (heap[c].worth <= x.worth) break;
      heap[i] = heap[c];
      i = c;
    }
    heap[i] = x;
    return top;
  };
  for (let v = 0; v < n; v++) offer(first[v], place[v], place[v], first[v] + size[v] - 1, 2 * total[v] - nodes[v].value);
  const ways = [];
  while (ways.length < k && heap.length) {
    const { worth, a, b, c, d, x, y, less } = pop();
    ways.push(worth);
    offer(a, x - 1, c, d, less);
    offer(x + 1, b, c, d, less);
    offer(x, x, c, y - 1, less);
    offer(x, x, y + 1, d, less);
  }
  return ways;
}
`
// The quick solution, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), quick)

export default {
  rank: 12034,
  title: 'The k best ways in a tree',
  known: ['K-th largest path sum in a tree'],
  also: ['top k path sums of a binary tree', 'k largest path sums', 'k best paths between any two nodes', 'maximum path sum, the next best ones', 'sparse table and heap on a tree'],
  level: 'very hard',
  sections: ['heaps', 'tree-techniques'],
  parts: { 'binary-trees': 'path-sums', heaps: 'top-k', 'tree-techniques': 'paths-between-nodes' },
  tags: ['tree', 'heap', 'prefix sums', 'sparse table'],
  topics: ['trees', 'heaps'],
  about: 'A bus company looks for its k best tours. There are billions of ways between the villages, far too many to add up each one.',

  task: [
    'A bus company drives through villages whose roads form a binary tree. The value of a node says how much the village adds to a tour. It is negative if the village only costs time.',
    'A tour starts in any village, follows the roads and ends in any village. It never comes to a village twice, and it may also be a visit to a single one. The same tour driven backwards is not another one. A tour is worth the sum of the values of its villages.',
    'You get `root` and a number `k`. Return what the `k` best tours are worth, the best one first. If several tours are worth the same, each of them counts, so a number can appear more than once.',
  ],
  call: {
    name: 'bestWays',
    takes: {
      root: { type: 'tree', label: 'Values of the villages', min: -MOST, max: MOST, least: 1, upTo: 200000, most: 9 },
      k: { type: 'int', label: 'Tours to find', min: 1, max: 50000, most: 15 },
    },
    gives: 'long[]',
    valid({ root, k }) {
      const n = root.filter((v) => v !== null).length, all = (n * (n + 1)) / 2
      if (k > all) return `There ${all === 1 ? 'is only one tour' : `are only ${all} tours`}, so k can be at most ${all}.`
    },
  },
  examples: [
    { in: { root: [2, -3, 4, -4, 8, -2, -6], k: 5 }, out: [11, 9, 8, 7, 6], why: 'The best tour is 8, -3, 2, 4. It loses 3 in between, but gains 6 after that. Going on from 4 to -2 makes 9. Then comes a visit to 8 alone, then 8, -3, 2 with 7, and then 2, 4 with 6.' },
    { in: { root: [-1, 3, 3], k: 6 }, out: [5, 3, 3, 2, 2, -1], why: 'Three villages make six tours. The one through all three is worth 5. Each 3 alone is a tour, and so is each 3 together with the -1. The last one is a visit to -1, and it counts although it is a loss.' },
  ],
  limits: [
    { is: '1 to 200,000 villages', so: 'They make up to 20 billion tours. There is no time to look at each of them.' },
    { is: 'Values from -1,000,000 to 1,000,000', so: 'A tour can be worth 200 billion, too much for a 32-bit number. If all values are negative, the best tours are short ones.' },
    { is: 'k from 1 to 50,000, and never more than there are tours', so: 'Few tours are asked for. So look for a way to find the next best one without knowing all the others.' },
    { is: 'Up to 200,000 villages below one another', so: 'Recursion that deep breaks in some languages.', met: ({ root }) => { const { kids, n } = villages(root); return n === 200000 && kids.every(([l, r]) => l < 0 || r < 0) } },
  ],
  hints: [
    'Every tour has one highest village, its top. Put together all tours with the same top. What does a tour cost if you know for each village the sum from the root down to it?',
    'Write the villages in a row from left to right, each one between its left and its right branch. Where in this row are the two ends of the tours with a certain top? Can you choose one end without looking at the other?',
    'All tours of one top are a block: each left end goes with each right end. A heap holds the best tour of every block. When you take one out, cut its block into smaller ones without it, and put in their best tours.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'villages and roads' }, ways: { type: 'row', label: 'the best tours so far', index: false } },
    *steps({ root, k }) {
      const t = villages(root), tour = (a, b) => t.on(t.between(a, b))
      yield { say: 'Seven villages and the roads between them. 8 adds much to a tour, and -6 takes away the most.', tree: { cells: root }, ways: { cells: [] } }
      yield { say: 'The best tour leads from 8 over -3 and 2 to 4. It is worth 8 - 3 + 2 + 4 = 11.', tree: { cells: root, tone: { good: tour(4, 2) } }, ways: { cells: [11], tone: { now: [0] } } }
      yield { say: 'From 4 to 8 would be the same tour backwards. It does not count again.', tree: { cells: root, tone: { bad: tour(2, 4) } }, ways: { cells: [11] } }
      yield { say: 'The second one goes on from 4 to -2. That makes it 2 worse, but it is still better than all others.', tree: { cells: root, tone: { good: tour(4, 5) } }, ways: { cells: [11, 9], tone: { now: [1] } } }
      yield { say: 'A visit to a single village is a tour too. 8 alone takes the third place.', tree: { cells: root, tone: { good: t.on([4]) } }, ways: { cells: [11, 9, 8], tone: { now: [2] } } }
      yield { say: `From 8 to 2 it is worth 7, and from 2 to 4 it is 6. These are the ${k} best tours.`, tree: { cells: root, tone: { good: tour(4, 2) } }, ways: { cells: [11, 9, 8, 7, 6], tone: { good: range(0, k) } } }
    },
  },
  hidden: [
    { name: 'A single village', in: { root: [-4], k: 1 }, breaks: 'Starting with a best value of 0. The only tour is a visit to -4, and there has to be one.' },
    { name: 'Nothing but losses', in: { root: [-5, -2, -7, null, -3, -1], k: 8 }, breaks: 'Leaving out villages or whole branches that are negative. Here every tour is a loss, and short ones are the best.', catches: ['Leaves out tours of one village', 'Counts every tour from both ends'] },
    { name: 'All the tours there are', in: { root: [3, -1, 4, 2, null, null, -5], k: 15 }, breaks: 'Forgetting a tour or counting one twice. With 5 villages there are exactly 15.', catches: ['Counts every tour from both ends', 'Throws a taken end away', 'Takes only the best tour of each top', 'Counts the top twice'] },
    { name: 'Two good ones in the same branch', in: { root: [1, -9, 2, 7, 6], k: 4 }, breaks: 'Going down to both ends in the same branch. From 7 to 6 the tour turns at -9 and never comes to 1.', catches: ['Lets both ends lie in one branch'] },
    { name: 'Only left children', in: { root: [-2, 5, null, -3, null, 4], k: 10 }, breaks: 'Mistakes at the edges of the stretches. Over the top village the left stretch is the whole row, and the right one is a single place.', catches: ['Counts the top twice', 'Counts every tour from both ends'] },
    { name: 'All worth the same', in: { root: [0, 0, 0, 0, null, 0], k: 12 }, breaks: 'Comparing tours by what they are worth. All twelve are worth 0, and each of them counts.', catches: ['Lists each worth only once', 'Takes only the best tour of each top'] },
    { name: 'One end, many tours', in: { root: [1, 9, null, 1, 1, 1, null, null, 1], k: 10 }, breaks: 'Dropping a village after its first tour. Here 9 belongs to nearly all of the best ones.', catches: ['Throws a taken end away', 'Lists each worth only once'] },
    { name: 'A road and a town, 1,500 villages', size: 1500, make: (r, n) => ({ root: listed(roadAndTown(r, n), () => r.int(-MOST, MOST)), k: allOf(n) }), breaks: 'Mistakes that a small tree does not show, such as a wrong row in the table. There are 1.1 million tours, and the 50,000 best are asked for.', catches: ['Counts the top twice', 'Throws a taken end away', 'Lets both ends lie in one branch'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Small mistakes with the blocks. The best tours have different tops, and losses of a million stand beside gains of a million.', catches: ['every-way', 'Counts every tour from both ends', 'Lets both ends lie in one branch', 'Throws a taken end away'] },
    { name: 'Largest size, one road', size: 200000, make: (r, n) => ({ root: listed(road(r, n), () => r.int(900000, MOST)), k: allOf(n) }), breaks: 'Recursion that goes 200,000 calls deep, and sums in 32 bits. The best tours are worth about 190 billion.', catches: ['every-way', 'Adds in 32 bits'] },
    { name: 'Largest size, everybody wants to the end', size: 200000, make: (r, n) => ({ root: farVillage(r, n), k: allOf(n) }), breaks: 'Searching a branch again for each tour. The 50,000 best ones all have another top, and their other end is about 150,000 villages further down, or more.', catches: ['every-way'] },
    { name: 'Largest size, better with every step up', size: 200000, make: (r, n) => { const kids = roadAndTown(r, n); return { root: listed(kids, (v) => (v < n >> 1 ? r.int(100000, 200000) : r.int(-3, 3))), k: allOf(n) } }, breaks: 'Collecting the tours of one top after the other from below. Each village of the road has 100,000 tours that are better than all before.', catches: ['every-way'] },
    { name: 'Largest size, only losses', size: 200000, make: (r, n) => ({ root: listed(shape(r, n, 0), (v) => (v % 1000 ? r.int(-MOST, -1) : -MOST)), k: allOf(n) }), breaks: 'Taking long tours for good ones. Each village is a loss, so the best tours are visits to one of them or a few.', catches: ['every-way', 'Leaves out tours of one village'] },
  ],
  random(r, n) {
    if (n !== undefined) return { root: listed(shape(r, n, 0.5), () => r.int(-MOST, MOST)), k: allOf(n) }
    const size = r.int(1, 9), most = r.pick([1, 3, 9])
    return { root: listed(shape(r, size, r.pick([0, 0.4, 0.8])), () => r.int(-most, most)), k: r.int(1, Math.min(15, allOf(size))) }
  },
  worst: (n) => ({ root: listed(grow(n).map((two, v) => [-1, v + 1 < n ? v + 1 : -1]), (v) => (v % 2 ? 1 : -1)), k: allOf(n) }),

  approaches: [
    {
      id: 'every-way',
      name: 'Drive every tour',
      time: 'O(n² · log k)', space: 'O(n + k)', growth: false,
      cost: 'From each of the n villages the whole tree is walked through once. With 200,000 villages that makes 40 billion steps. The list is only sorted when it has doubled, so that costs little.',
      idea: [
        'Begin in some village and go along all roads that lead away from it, never back. On the way add up the values. In every village you come to, the sum is what the tour from the start to there is worth.',
        'Do this with each village as the start. Every tour is found from both ends, so count it only when the other end has a number that is not smaller than that of the start.',
        'Of all these sums only the `k` best have to be kept. Collect them in a list. When it has 2 · k entries, sort it and throw away the worse half. From then on, a tour that is not better than the worst one in the list does not go in.',
      ],
      right: 'Between two villages of a tree there is exactly one way that comes to no village twice. So a tour is the same as a pair of ends, and walking from each start to each other village meets every pair. The rule with the numbers keeps one of its two directions, and the visit to a single village is the pair of a village with itself. A sum is only thrown away when k others are at least as good.',
      use: 'For a few thousand villages, and to check a quicker solution on small trees.',
      views: { tree: { type: 'tree', label: 'below each end: what the tour is worth' }, best: { type: 'row', label: 'the best tours so far', index: false } },
      *steps({ root, k }) {
        const t = villages(root)
        let best = []
        for (let start = 0; start < t.n; start++) {
          const worth = Array(t.n), notes = {}
          const walk = [[start, -1, 0]]
          for (const [v, before, sum] of walk) { worth[v] = sum + t.value[v]; for (const u of [t.parent[v], ...t.kids[v]]) if (u >= 0 && u !== before) walk.push([u, v, worth[v]]) }
          const counted = range(start, t.n), list = [...best, ...counted.map((v) => worth[v])].sort((a, b) => b - a), old = [...best]
          for (const v of counted) notes[t.cell[v]] = String(worth[v])
          best = list.slice(0, k)
          const fresh = []
          best.forEach((x, i) => { const j = old.indexOf(x); if (j < 0) fresh.push(i); else old.splice(j, 1) })
          yield { at: ['start', 'walk'], say: `${start ? 'Start' : 'Number the villages level by level. Start'} at ${t.value[start]} and go everywhere. ${start ? `${start === 1 ? 'The tour to the village before it is' : `The tours to the ${start} villages before it are`} known already.` : 'Below each village stands what the tour to it is worth.'} ${fresh.length ? `${fresh.length === 1 ? 'One' : fresh.length} of them ${fresh.length === 1 ? 'goes' : 'go'} into the list.` : 'None of them is good enough.'}`, vars: { start, k }, tree: { cells: root, notes, tone: { now: [t.cell[start]], gone: t.on(range(0, start)) } }, best: { cells: [...best], tone: { now: fresh } } }
        }
        yield { at: 'end', say: `All tours are driven. ${best.length === 1 ? 'This is the best one' : `These are the ${best.length} best ones, sorted`}.`, vars: { k }, tree: { cells: root }, best: { cells: [...best], tone: { good: range(0, best.length) } } }
        return best
      },
      code: {
        python: `
def best_ways(root, k):
    nodes, near = [root], [[]]
    for v, node in enumerate(nodes):
        for child in (node.left, node.right):
            if child:
                near[v].append(len(nodes))
                near.append([v])
                nodes.append(child)
    best, limit = [], float('-inf')
    for start in range(len(nodes)):
        walk = [(start, -1, 0)]                                  #@ start
        while walk:
            v, before, worth = walk.pop()
            worth += nodes[v].value                              #@ walk
            if v >= start and worth > limit:
                best.append(worth)
                if len(best) == 2 * k:
                    best = sorted(best, reverse=True)[:k]
                    limit = best[-1]
            for u in near[v]:
                if u != before:
                    walk.append((u, v, worth))
    return sorted(best, reverse=True)[:k]                        #@ end
`,
        js: `
function bestWays(root, k) {
  const nodes = [root], near = [[]];
  for (let v = 0; v < nodes.length; v++) {
    for (const child of [nodes[v].left, nodes[v].right]) {
      if (!child) continue;
      near[v].push(nodes.length);
      near.push([v]);
      nodes.push(child);
    }
  }
  let best = [], limit = -Infinity;
  const cut = () => best.sort((a, b) => b - a).slice(0, k);
  for (let start = 0; start < nodes.length; start++) {
    const walk = [[start, -1, 0]];                               //@ start
    while (walk.length > 0) {
      const [v, before, sum] = walk.pop();
      const worth = sum + nodes[v].value;                        //@ walk
      if (v >= start && worth > limit) {
        best.push(worth);
        if (best.length === 2 * k) {
          best = cut();
          limit = best[k - 1];
        }
      }
      for (const u of near[v]) if (u !== before) walk.push([u, v, worth]);
    }
  }
  return cut();                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] bestWays(TreeNode root, int k) {
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    List<List<Integer>> near = new ArrayList<>();
    near.add(new ArrayList<>());
    for (int v = 0; v < nodes.size(); v++) {
      for (TreeNode child : new TreeNode[] {nodes.get(v).left, nodes.get(v).right}) {
        if (child == null) continue;
        near.get(v).add(nodes.size());
        near.add(new ArrayList<>(List.of(v)));
        nodes.add(child);
      }
    }
    int n = nodes.size(), count = 0;
    long limit = Long.MIN_VALUE;
    long[] best = new long[2 * k], worth = new long[n];
    int[] walk = new int[n], before = new int[n];
    for (int start = 0; start < n; start++) {
      int open = 1;
      walk[0] = start;                                           //@ start
      before[start] = -1;                                        //@ start
      while (open > 0) {
        int v = walk[--open], from = before[v];
        worth[v] = (from < 0 ? 0 : worth[from]) + nodes.get(v).value;   //@ walk
        if (v >= start && worth[v] > limit) {
          best[count++] = -worth[v];
          if (count == 2 * k) {
            Arrays.sort(best);
            count = k;
            limit = -best[k - 1];
          }
        }
        for (int u : near.get(v)) {
          if (u == from) continue;
          before[u] = v;
          walk[open++] = u;
        }
      }
    }
    Arrays.sort(best, 0, count);                                 //@ end
    return Arrays.stream(best, 0, k).map(x -> -x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <vector>
using namespace std;

struct Step { int village, before; long long worth; };

vector<long long> bestWays(TreeNode* root, int k) {
  vector<TreeNode*> nodes = {root};
  vector<vector<int>> near(1);
  for (int v = 0; v < (int)nodes.size(); v++) {
    for (TreeNode* child : {nodes[v]->left, nodes[v]->right}) {
      if (!child) continue;
      near[v].push_back(nodes.size());
      near.push_back({v});
      nodes.push_back(child);
    }
  }
  vector<long long> best;
  long long limit = LLONG_MIN;
  auto cut = [&] {
    sort(best.begin(), best.end(), greater<long long>());
    best.resize(k);
  };
  for (int start = 0; start < (int)nodes.size(); start++) {
    vector<Step> walk = {{start, -1, 0}};                        //@ start
    while (!walk.empty()) {
      auto [v, before, worth] = walk.back();
      walk.pop_back();
      worth += nodes[v]->value;                                  //@ walk
      if (v >= start && worth > limit) {
        best.push_back(worth);
        if ((int)best.size() == 2 * k) {
          cut();
          limit = best.back();
        }
      }
      for (int u : near[v]) if (u != before) walk.push_back({u, v, worth});
    }
  }
  cut();                                                         //@ end
  return best;                                                   //@ end
}
`,
      },
    },
    {
      id: 'blocks-in-a-heap',
      name: 'Blocks of tours that are cut up in a heap',
      time: 'O((n + k) · log n)', space: 'O(n · log n + k)', growth: false,
      cost: 'For n villages and k tours. The table for the largest sum has 18 rows of up to 200,000 places. The heap gets one entry for each village and at most 4 for each tour that is taken, so 400,000 in all. Each costs a few comparisons.',
      idea: [
        'Add up the values from the root down to each village. For a tour with the top t, add the sums of both ends. Everything above t is then counted twice, and so is t. So take off the sum of t and the sum of the village above it, which are the same for all tours of this top.',
        'Write the villages in a row from left to right, each between its left and its right branch. One end of the tour is in the left branch or in t, the other in t or in the right branch. These are two stretches of the row that meet in t. Any two ends fit together, so take the largest sum of each stretch. A table prepared once tells where it is.',
        'A heap holds the best tour of each top. Take out the best one, with the ends x and y. Its block still has the left ends before x and after x, with all right ends, and x with the right ends before y and after y. Put the best tour of each part into the heap.',
      ],
      right: 'Every tour has exactly one top, so it lies in exactly one block. Cutting a block takes away only the tour that is written down, and the parts do not overlap. So at any time each tour that is left lies in exactly one block of the heap. The best of a block is right because its ends can be chosen independently of each other. So the top of the heap is the best of all tours that are left.',
      use: 'Whenever the k best pairs are asked for and the pairs form blocks with a best one that is quick to find. Stretches of a row with the largest sums work in the same way.',
      views: { tree: { type: 'tree', label: 'below each village: the sum from the root' }, block: { type: 'grid', label: 'tours of one top, end sums at the edge', look: 'table' }, heap: { type: 'heap', label: 'the best tour of each block' } },
      *steps({ root, k }) {
        const t = villages(root), { order, place, first, last, total, value } = t, sums = order.map((v) => total[v]), heap = [], ways = [], known = value.map(() => new Map())
        const notes = Object.fromEntries(t.cell.map((c, v) => [c, String(total[v])]))
        const largest = (a, b) => { let x = a; for (let i = a; i <= b; i++) if (sums[i] > sums[x]) x = i; return x }
        const offer = (v, a, b, c, d, less) => {
          if (a > b || c > d) return []
          const x = largest(a, b), y = largest(c, d), one = { worth: sums[x] + sums[y] - less, v, a, b, c, d, x, y, less }
          push(heap, one)
          known[v].set(`${x},${y}`, one.worth)
          return [one]
        }
        const draw = (at, say, v, tree, marks, top) => {
          const cell = ({ x, y }) => [x - first[v], y - place[v]], taken = [...known[v].keys()].filter((key) => ways.some((w) => w.v === v && `${w.x},${w.y}` === key)).map((key) => { const [x, y] = key.split(',').map(Number); return cell({ x, y }) })
          const shown = Object.fromEntries(Object.entries(marks).map(([tone, list]) => [tone, list.map(cell)])), lit = new Set(Object.values(shown).flat().map(String))
          return { at, say, vars: { ways: ways.length > 10 ? `${ways.length} tours` : ways.map((w) => w.worth) }, tree: { cells: root, notes, tone: tree }, block: { rows: range(first[v], place[v] + 1).map((x) => range(place[v], last[v] + 1).map((y) => known[v].get(`${x},${y}`) ?? '')), left: range(first[v], place[v] + 1).map((x) => sums[x]), top: range(place[v], last[v] + 1).map((y) => sums[y]), tone: { ...shown, kept: taken.filter((c) => !lit.has(String(c))) } }, heap: { cells: heap.map((h) => h.worth), tone: top } }
        }
        const branch = (v, a, b) => t.on(range(a, b + 1).map((i) => order[i]).filter((u) => u !== v))
        yield draw('line', `Below each village stands the sum from ${value[0]} down to it. Tours over ${value[0]} have one end to the left and one to the right of it, or end in it.`, 0, { now: [0], pair: branch(0, first[0], last[0]) }, {}, {})
        for (let v = 0; v < t.n; v++) offer(v, first[v], place[v], place[v], last[v], 2 * total[v] - value[v])
        const own = heap.find((h) => h.v === 0)
        yield draw(['tops', 'ends'], `The best tour over ${value[0]} takes the largest sum on each side: ${sums[own.x]} + ${sums[own.y]} - ${own.less < 0 ? `(${own.less})` : own.less} = ${own.worth}. In the same way each village as a top gives one tour for the heap.`, 0, { now: [0], pair: t.on([order[own.x], order[own.y]]) }, { pair: [own] }, { pair: range(0, heap.length) })
        while (ways.length < k) {
          const top = draw([], '', heap[0].v, {}, {}, {}).heap.cells, h = pop(heap), { v, a, b, c, d, x, y, less, worth } = h, from = order[x], to = order[y], way = t.between(from, to)
          ways.push(h)
          yield { ...draw('take', `${worth} is the best in the heap: ${from === to ? `a visit to ${value[v]} alone` : `from ${value[from]} to ${value[to]}${v !== from && v !== to ? ` over ${value[v]}` : ''}`}. ${ways.length === 1 ? 'It is the first tour' : `It is tour number ${ways.length}`}.`, v, { good: t.on(way.filter((u) => u !== v)), now: [t.cell[v]] }, { now: [h] }, {}), heap: { cells: top, tone: { now: [0] } } }
          const made = { 'before-x': offer(v, a, x - 1, c, d, less), 'after-x': offer(v, x + 1, b, c, d, less), 'before-y': offer(v, x, x, c, y - 1, less), 'after-y': offer(v, x, x, y + 1, d, less) }, parts = Object.values(made).flat()
          yield draw([...Object.keys(made).filter((key) => made[key].length), ...(parts.length ? ['ends'] : [])], parts.length ? `Without this tour ${parts.length === 1 ? 'one part of its block is' : `${parts.length} parts of its block are`} left. ${parts.length === 1 ? `Its best tour, ${parts[0].worth},` : `Their best tours, ${parts.map((p) => p.worth).join(', ').replace(/, ([^,]*)$/, ' and $1')},`} ${parts.length === 1 ? 'goes' : 'go'} into the heap.` : 'Nothing is left of this block, so nothing new comes into the heap.', v, { now: [t.cell[v]] }, { pair: parts }, { pair: parts.map((p) => heap.indexOf(p)) })
        }
        return ways.map((w) => w.worth)
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush


def best_ways(root, k):
    nodes, left, right, total = [root], [], [], [root.value]
    for v, node in enumerate(nodes):
        for child, side in ((node.left, left), (node.right, right)):
            side.append(len(nodes) if child else -1)
            if child:
                nodes.append(child)
                total.append(total[v] + child.value)
    n = len(nodes)
    size = [1] * n + [0]
    for v in range(n - 1, -1, -1):
        size[v] += size[left[v]] + size[right[v]]
    # first: where the branch of v begins in the row, place: where v itself stands.
    # Each sum carries its place along, so that the largest one tells where it is.
    first, place, row = [0] * (n + 1), [0] * n, [0] * n
    for v in range(n):
        place[v] = first[v] + size[left[v]]
        row[place[v]] = total[v] * n + place[v]                  #@ line
        first[left[v]], first[right[v]] = first[v], place[v] + 1
    table = [row]
    while 2 ** len(table) <= n:
        table.append(list(map(max, table[-1], table[-1][2 ** (len(table) - 1):])))

    def largest(a, b):
        level = (b - a + 1).bit_length() - 1
        return max(table[level][a], table[level][b + 1 - (1 << level)])

    # The best pair with one end in a..b and the other in c..d.
    def best(a, b, c, d, less):
        x, y = largest(a, b), largest(c, d)                      #@ ends
        return less - x // n - y // n, a, b, c, d, x % n, y % n, less   #@ ends

    heap = []
    for v in range(n):
        last, less = first[v] + size[v] - 1, 2 * total[v] - nodes[v].value
        heap.append(best(first[v], place[v], place[v], last, less))   #@ tops
    heapify(heap)
    ways = []
    while len(ways) < k:
        loss, a, b, c, d, x, y, less = heappop(heap)             #@ take
        ways.append(-loss)                                       #@ take
        if a < x:
            heappush(heap, best(a, x - 1, c, d, less))           #@ before-x
        if x < b:
            heappush(heap, best(x + 1, b, c, d, less))           #@ after-x
        if c < y:
            heappush(heap, best(x, x, c, y - 1, less))           #@ before-y
        if y < d:
            heappush(heap, best(x, x, y + 1, d, less))           #@ after-y
    return ways
`,
        js: `
function bestWays(root, k) {
  const nodes = [root], left = [], right = [], total = [root.value];
  const number = (child, v) => {
    if (!child) return -1;
    total.push(total[v] + child.value);
    return nodes.push(child) - 1;
  };
  for (let v = 0; v < nodes.length; v++) {
    left.push(number(nodes[v].left, v));
    right.push(number(nodes[v].right, v));
  }
  const n = nodes.length, size = Array(n).fill(1);
  for (let v = n - 1; v >= 0; v--) {
    for (const child of [left[v], right[v]]) if (child >= 0) size[v] += size[child];
  }
  // first: where the branch of v begins in the row, place: where v itself stands.
  const first = Array(n).fill(0), place = Array(n).fill(0), sums = Array(n).fill(0);
  for (let v = 0; v < n; v++) {
    place[v] = first[v] + (left[v] < 0 ? 0 : size[left[v]]);
    sums[place[v]] = total[v];                                   //@ line
    if (left[v] >= 0) first[left[v]] = first[v];
    if (right[v] >= 0) first[right[v]] = place[v] + 1;
  }
  const largest = prepare(sums), heap = [];
  // The best pair with one end in a..b and the other in c..d.
  const offer = (a, b, c, d, less) => {
    const x = largest(a, b), y = largest(c, d);                  //@ ends
    push(heap, { worth: sums[x] + sums[y] - less, a, b, c, d, x, y, less });   //@ ends
  };
  for (let v = 0; v < n; v++) {
    const last = first[v] + size[v] - 1, less = 2 * total[v] - nodes[v].value;
    offer(first[v], place[v], place[v], last, less);             //@ tops
  }
  const ways = [];
  while (ways.length < k) {
    const { worth, a, b, c, d, x, y, less } = pop(heap);         //@ take
    ways.push(worth);                                            //@ take
    if (a < x) offer(a, x - 1, c, d, less);                      //@ before-x
    if (x < b) offer(x + 1, b, c, d, less);                      //@ after-x
    if (c < y) offer(x, x, c, y - 1, less);                      //@ before-y
    if (y < d) offer(x, x, y + 1, d, less);                      //@ after-y
  }
  return ways;
}

// Returns a function that tells where the largest sum between two places is.
function prepare(sums) {
  const larger = (i, j) => (sums[i] < sums[j] ? j : i);
  const table = [Int32Array.from(sums, (_, i) => i)];
  for (let half = 1; 2 * half <= sums.length; half *= 2) {
    const row = table[table.length - 1];
    table.push(row.subarray(half).map((_, i) => larger(row[i], row[i + half])));
  }
  return (a, b) => {
    const row = table[31 - Math.clz32(b - a + 1)];
    return larger(row[a], row[b + 1 - 2 ** (31 - Math.clz32(b - a + 1))]);
  };
}

function push(heap, entry) {
  let i = heap.push(entry) - 1;
  for (; i > 0 && heap[(i - 1) >> 1].worth < entry.worth; i = (i - 1) >> 1) {
    heap[i] = heap[(i - 1) >> 1];
  }
  heap[i] = entry;
}

function pop(heap) {
  const top = heap[0], entry = heap.pop();
  let i = 0;
  for (let child = 1; child < heap.length; child = 2 * i + 1) {
    if (child + 1 < heap.length && heap[child + 1].worth > heap[child].worth) child++;
    if (heap[child].worth <= entry.worth) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = entry;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] sums;
  static int[][] table;
  static PriorityQueue<long[]> heap;

  static long[] bestWays(TreeNode root, int k) {
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    for (int v = 0; v < nodes.size(); v++) {
      if (nodes.get(v).left != null) nodes.add(nodes.get(v).left);
      if (nodes.get(v).right != null) nodes.add(nodes.get(v).right);
    }
    int n = nodes.size(), count = 1;
    int[] left = new int[n], right = new int[n], size = new int[n];
    long[] total = new long[n];
    for (int v = 0; v < n; v++) {
      left[v] = nodes.get(v).left == null ? -1 : count++;
      right[v] = nodes.get(v).right == null ? -1 : count++;
      total[v] += nodes.get(v).value;
      if (left[v] >= 0) total[left[v]] = total[v];
      if (right[v] >= 0) total[right[v]] = total[v];
    }
    for (int v = n - 1; v >= 0; v--) {
      size[v] = 1 + (left[v] < 0 ? 0 : size[left[v]]) + (right[v] < 0 ? 0 : size[right[v]]);
    }
    // first: where the branch of v begins in the row, place: where v itself stands.
    int[] first = new int[n], place = new int[n];
    sums = new long[n];
    for (int v = 0; v < n; v++) {
      place[v] = first[v] + (left[v] < 0 ? 0 : size[left[v]]);
      sums[place[v]] = total[v];                                 //@ line
      if (left[v] >= 0) first[left[v]] = first[v];
      if (right[v] >= 0) first[right[v]] = place[v] + 1;
    }
    table = new int[32 - Integer.numberOfLeadingZeros(n)][];
    table[0] = new int[n];
    for (int i = 0; i < n; i++) table[0][i] = i;
    for (int s = 1, half = 1; s < table.length; s++, half *= 2) {
      table[s] = new int[n - 2 * half + 1];
      for (int i = 0; i < table[s].length; i++) {
        table[s][i] = larger(table[s - 1][i], table[s - 1][i + half]);
      }
    }

    heap = new PriorityQueue<>((p, q) -> Long.compare(q[0], p[0]));
    for (int v = 0; v < n; v++) {
      long less = 2 * total[v] - nodes.get(v).value;
      offer(first[v], place[v], place[v], first[v] + size[v] - 1, less);   //@ tops
    }
    long[] ways = new long[k];
    for (int i = 0; i < k; i++) {
      long[] e = heap.poll();                                    //@ take
      int a = (int) e[1], b = (int) e[2], c = (int) e[3], d = (int) e[4];
      int x = (int) e[5], y = (int) e[6];
      ways[i] = e[0];                                            //@ take
      if (a < x) offer(a, x - 1, c, d, e[7]);                    //@ before-x
      if (x < b) offer(x + 1, b, c, d, e[7]);                    //@ after-x
      if (c < y) offer(x, x, c, y - 1, e[7]);                    //@ before-y
      if (y < d) offer(x, x, y + 1, d, e[7]);                    //@ after-y
    }
    return ways;
  }

  // The best pair with one end in a..b and the other in c..d.
  static void offer(int a, int b, int c, int d, long less) {
    int x = largest(a, b), y = largest(c, d);                    //@ ends
    heap.add(new long[] {sums[x] + sums[y] - less, a, b, c, d, x, y, less});   //@ ends
  }

  static int largest(int a, int b) {
    int s = 31 - Integer.numberOfLeadingZeros(b - a + 1);
    return larger(table[s][a], table[s][b + 1 - (1 << s)]);
  }

  static int larger(int i, int j) {
    return sums[i] < sums[j] ? j : i;
  }
}
`,
        cpp: `
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

struct Entry {
  long long worth, less;
  int a, b, c, d, x, y;
  bool operator<(const Entry& other) const { return worth < other.worth; }
};

vector<long long> bestWays(TreeNode* root, int k) {
  vector<TreeNode*> nodes = {root};
  vector<int> left, right;
  vector<long long> total = {root->value};
  auto number = [&](TreeNode* child, int v) {
    if (!child) return -1;
    total.push_back(total[v] + child->value);
    nodes.push_back(child);
    return (int)nodes.size() - 1;
  };
  for (int v = 0; v < (int)nodes.size(); v++) {
    left.push_back(number(nodes[v]->left, v));
    right.push_back(number(nodes[v]->right, v));
  }
  int n = nodes.size();
  vector<int> size(n, 1), first(n), place(n);
  for (int v = n - 1; v >= 0; v--) {
    for (int child : {left[v], right[v]}) if (child >= 0) size[v] += size[child];
  }
  // first: where the branch of v begins in the row, place: where v itself stands.
  vector<long long> sums(n);
  for (int v = 0; v < n; v++) {
    place[v] = first[v] + (left[v] < 0 ? 0 : size[left[v]]);
    sums[place[v]] = total[v];                                   //@ line
    if (left[v] >= 0) first[left[v]] = first[v];
    if (right[v] >= 0) first[right[v]] = place[v] + 1;
  }
  auto larger = [&](int i, int j) { return sums[i] < sums[j] ? j : i; };
  vector<vector<int>> table(1, vector<int>(n));
  iota(table[0].begin(), table[0].end(), 0);
  for (int half = 1; 2 * half <= n; half *= 2) {
    vector<int> row(n - 2 * half + 1);
    for (int i = 0; i < (int)row.size(); i++) {
      row[i] = larger(table.back()[i], table.back()[i + half]);
    }
    table.push_back(row);
  }
  auto largest = [&](int a, int b) {
    int s = 31 - __builtin_clz(b - a + 1);
    return larger(table[s][a], table[s][b + 1 - (1 << s)]);
  };

  priority_queue<Entry> heap;
  // The best pair with one end in a..b and the other in c..d.
  auto offer = [&](int a, int b, int c, int d, long long less) {
    int x = largest(a, b), y = largest(c, d);                    //@ ends
    heap.push({sums[x] + sums[y] - less, less, a, b, c, d, x, y});   //@ ends
  };
  for (int v = 0; v < n; v++) {
    long long less = 2 * total[v] - nodes[v]->value;
    offer(first[v], place[v], place[v], first[v] + size[v] - 1, less);   //@ tops
  }
  vector<long long> ways;
  while ((int)ways.size() < k) {
    auto [worth, less, a, b, c, d, x, y] = heap.top();           //@ take
    heap.pop();                                                  //@ take
    ways.push_back(worth);                                       //@ take
    if (a < x) offer(a, x - 1, c, d, less);                      //@ before-x
    if (x < b) offer(x + 1, b, c, d, less);                      //@ after-x
    if (c < y) offer(x, x, c, y - 1, less);                      //@ before-y
    if (y < d) offer(x, x, y + 1, d, less);                      //@ after-y
  }
  return ways;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Throws a taken end away', js: flaw(['    offer(x, x, c, y - 1, less);\n    offer(x, x, y + 1, d, less);\n', '']) },
    { name: 'Counts every tour from both ends', js: flaw(['    ways.push(worth);\n', '    ways.push(worth);\n    if (x !== y && ways.length < k) ways.push(worth);\n']) },
    { name: 'Leaves out tours of one village', js: flaw(['    ways.push(worth);\n', '    if (x !== y) ways.push(worth);\n']) },
    { name: 'Lets both ends lie in one branch', js: flaw(['offer(first[v], place[v], place[v],', 'offer(first[v], first[v] + size[v] - 1, place[v],']) },
    { name: 'Counts the top twice', js: flaw(['2 * total[v] - nodes[v].value', '2 * (total[v] - nodes[v].value)']) },
    { name: 'Lists each worth only once', js: flaw(['    ways.push(worth);\n', '    if (ways.at(-1) !== worth) ways.push(worth);\n']) },
    { name: 'Takes only the best tour of each top', js: flaw([/ {4}offer\(a, x - 1[^}]*/, '  ']) },
    { name: 'Adds in 32 bits', js: flaw(['worth = sums[x] + sums[y] - less', 'worth = (sums[x] + sums[y] - less) | 0']), why: 'The sums only get that large with thousands of villages below one another that are all worth a lot.' },
  ],
  mistakes: [
    { title: 'Giving up an end that has been used', text: 'A good village belongs to many good tours. After the tour from x to y, x still goes with all other ends on the right, and y with all others on the left. So the block loses one pair and not a whole row or column.', wrong: 'Throws a taken end away', shows: { root: [1, 5, 2], k: 3 } },
    { title: 'Taking both ends from the same branch', text: 'If both ends lie in the right branch of a village, the way between them turns further down and never comes up to it. One end has to be at the top or to the left of it, the other at the top or to the right.', wrong: 'Lets both ends lie in one branch', shows: { root: [1, null, 4, 3], k: 2 } },
    { title: 'Taking off the top twice', text: 'The sums of both ends hold the top twice, and a tour needs it once. So take off the sum of the top and the sum of the village above it. Taking off the one above twice leaves the top counted double.', wrong: 'Counts the top twice', shows: { root: [3, 1], k: 2 } },
    { title: 'Forgetting the visit to one village', text: 'A tour may begin and end in the same village. When most values are negative, these are even the best ones. In the blocks they come by themselves, because the top stands in both stretches.', wrong: 'Leaves out tours of one village', shows: { root: [-2, 6, -3], k: 2 } },
  ],
  questions: [
    { q: 'Why does the order from left to right help?', a: 'In this order each branch is one stretch of the row, and its top stands between its two halves. So the ends of all tours over one top are two stretches that share just the top. With the order from top to bottom, the ends would be three pieces: the top, the left and the right branch.' },
    { q: 'What if a village can have any number of roads down?', a: 'Then a tour over a top may use any two of its branches, and there would be a block for each pair of them. Instead, take the branches one by one and let each go only with the top and the branches before it. In a row from top to bottom these are again two stretches.' },
    { q: 'Could I look for the worth of the k-th tour first?', a: 'Yes. Guess a number, count how many tours are worth at least that much, and halve the range of the guess each time. Counting needs the sums of each branch in sorted order, which takes more work than the table. Then you still have to collect the tours.' },
    { q: 'Is the table necessary?', a: 'You need the place of the largest sum in a stretch of the row, several hundred thousand times. A segment tree does it with less memory and a little more time for each question. Looking through the stretch each time is too slow when the stretches are long.' },
    { q: 'How do I get the tours themselves?', a: 'The places x and y of an entry are the two ends. Keep the village for each place of the row, and go up from both ends until the two ways meet. That costs as many steps as the tour has villages.' },
  ],
  related: ['best-path-in-a-tree', 'k-ways-from-the-top-that-collect-the-most', 'the-k-cheapest-menus', 'k-smallest-pair-sums'],
}
