const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const gap = (parts) => Math.max(...parts) - Math.min(...parts)
const linksOf = (bridges) => { const links = range(0, bridges.length + 1).map(() => []); for (const [a, b] of bridges) { links[a]?.push(b); links[b]?.push(a) } return links }
// The walk of both solutions: all that hangs on an island comes right after it
function walk(links) {
  const back = links.map(() => -1), met = links.map(() => false), order = [], waiting = [0]
  met[0] = true
  while (waiting.length) { const v = waiting.pop(); order.push(v); for (const w of links[v]) if (!met[w]) { met[w] = true; back[w] = v; waiting.push(w) } }
  const size = links.map(() => 1)
  for (const v of order.slice(1).reverse()) size[back[v]] += size[v]
  return { back, order, size }
}
function sea(bridges) {
  const links = linksOf(bridges), { back, order, size } = walk(links), n = links.length, kids = links.map(() => []), pos = [], behind = (v) => [v, ...kids[v].flatMap(behind)]
  for (const v of order.slice(1)) kids[back[v]].push(v)
  let line = 0, deep = 0
  const lay = (v, x) => { deep = Math.max(deep, x); kids[v].forEach((k) => lay(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  lay(0, 0)
  if (deep > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const inside = (v, w) => behind(v).includes(w)
  const parts = (v, w) => (inside(v, w) ? [size[w], size[v] - size[w], n - size[v]] : inside(w, v) ? [size[v], size[w] - size[v], n - size[w]] : [size[v], size[w], n - size[v] - size[w]])
  // Three parts in three tones, and the two closed bridges
  const split = (v, w) => {
    const [low, high] = inside(v, w) ? [w, v] : [v, w], one = behind(low), two = behind(high).filter((u) => !one.includes(u)), three = range(0, n).filter((u) => !one.includes(u) && !two.includes(u))
    const within = (part) => bridges.filter((b) => b.every((u) => part.includes(u)))
    return { tone: { now: one, pair: two, good: three }, paths: { now: within(one), pair: within(two), good: within(three), bad: [[v, back[v]], [w, back[w]]] } }
  }
  return { back, order, size, kids, behind, parts, split, map: (state = {}) => ({ nodes: range(0, n), edges: bridges.map((b) => [...b]), pos, ...state }) }
}
const MAP = { type: 'graph', label: 'islands and bridges' }
const joined = (n, names, on) => range(1, n).map((i) => (i % 2 ? [names[on(i)], names[i]] : [names[i], names[on(i)]]))

export default {
  rank: 14025,
  title: 'Cut a tree into three parts as equal as possible',
  also: ['split a tree into three connected parts', 'remove two edges and minimise max minus min', 'two cuts with the smallest difference'],
  level: 'very hard',
  sections: ['binary-search', 'arrays'],
  parts: { 'tree-techniques': 'ways-and-weights' },
  tags: ['tree', 'depth-first search', 'binary search', 'sorting'],
  topics: ['trees', 'graph-traversal'],
  about: 'Three rangers share a group of islands by closing two bridges. Which two make their areas as equal as possible?',

  task: [
    'Islands lie in a lake and are joined by bridges. `bridges` lists them as pairs `[a, b]`, and the islands are numbered from 0. From each island there is exactly one way to every other one, so there is always one island more than there are bridges.',
    'Three rangers look after them. Two bridges are closed, and the islands fall into three areas, one for each ranger. Inside an area one can still go from every island to every other one.',
    'Count the islands of the largest and of the smallest area. Return the smallest difference you can reach between these two numbers.',
  ],
  call: {
    name: 'fairestSplit',
    takes: { bridges: { type: 'int[][]', label: 'Bridges between islands', min: 0, max: 99999, least: 2, upTo: 99999, most: 8 } },
    gives: 'int',
    valid({ bridges }) {
      const n = bridges.length + 1
      if (bridges.some((b) => b.length !== 2)) return 'Each bridge joins two islands.'
      if (bridges.some((b) => b.some((v) => v >= n))) return `With ${many(n - 1, 'bridge')} there are only the islands 0 to ${n - 1}.`
      if (walk(linksOf(bridges)).order.length < n) return 'The bridges form a circle somewhere, or an island is not joined to the others.'
      return undefined
    },
  },
  examples: [
    { in: { bridges: [[0, 7], [0, 2], [4, 2], [0, 1], [2, 8], [3, 2], [6, 8], [5, 1]] }, out: 2, why: 'Close the bridges between 0 and 2 and between 2 and 8. The areas are 0, 1, 5, 7 and 2, 3, 4 and 6, 8. They have 4, 3 and 2 islands. No other pair does better.' },
    { in: { bridges: [[2, 3], [0, 2], [1, 2], [5, 0], [5, 7], [6, 5], [4, 6]] }, out: 1, why: 'Close the bridges between 0 and 2 and between 5 and 6. The areas have 3, 2 and 3 islands.' },
    { in: { bridges: [[3, 0], [1, 3], [3, 2], [4, 3]] }, out: 2, why: 'Each closed bridge cuts off a single island. So two areas have 1 island and the third one always has 3.' },
  ],
  limits: [
    { is: '2 to 99,999 bridges', so: 'There can be 5 billion pairs of bridges. You cannot try them all.' },
    { is: 'The islands may lie in one long row', so: 'Then the walk goes 100,000 islands deep, too deep for a recursion.', met: ({ bridges }) => { const touched = {}; for (const v of bridges.flat()) touched[v] = (touched[v] ?? 0) + 1; return bridges.length === 99999 && Object.values(touched).every((c) => c < 3) } },
  ],
  hints: [
    'Hang the tree up at island 0. Then each bridge cuts off a branch, and you know its size. How large are the three areas if the two branches lie side by side? And if one lies inside the other?',
    'Keep one of the bridges fixed. Its area has s islands, the other two share the rest. Which second cut would be the best one if you could have any size?',
    'So for each bridge you only look for the size that is nearest to half of the rest. If you walk through the tree, which cuts lie above you, and which are finished beside you? In what form do you keep the sizes so that both kinds can be searched the same way?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ bridges }) {
      const { map, split } = sea(bridges)
      yield { say: 'Nine islands and eight bridges. Three areas of three islands each would be best.', map: map() }
      yield { say: 'Close the bridges above 2 and above 1, seen from island 0. The areas have 5, 2 and 2 islands. The difference is 3.', map: map(split(2, 1)) }
      yield { say: 'Close the ones above 2 and above 8 instead. Now the areas have 4, 3 and 2 islands. The difference is 2.', map: map(split(2, 8)) }
      yield { say: 'No pair of bridges comes below that. Return 2.', map: map(split(2, 8)) }
    },
  },
  hidden: [
    { name: 'Three islands', in: { bridges: [[2, 0], [1, 2]] }, breaks: 'A solution that needs more than one pair of bridges to compare. Both are closed, and each area has one island: 0.' },
    { name: 'One branch inside the other', in: { bridges: [[4, 1], [0, 1], [4, 7], [5, 1], [6, 7], [2, 1], [1, 3]] }, breaks: 'Counting the islands of the inner branch twice. Nearly everything hangs on island 1, and what is cut off further down is missing there.', catches: ['Takes all branches as lying side by side'] },
    { name: 'Two branches side by side', in: { bridges: [[0, 3], [6, 3], [7, 0], [2, 0], [1, 0], [2, 4], [5, 7]] }, breaks: 'Looking only along one way down. The best two cuts lie in different branches of island 0.', catches: ['Closes only bridges one above the other'] },
    { name: 'A finished branch just above the half', in: { bridges: [[1, 2], [2, 6], [2, 0], [0, 3], [0, 5], [3, 4], [3, 7]] }, breaks: 'Taking only the largest finished size up to the half. The branches of 2 and 3 have three islands each, and half of the rest is 2.5.', catches: ['Closes only bridges one above the other'] },
    { name: 'A third is not the best beginning', in: { bridges: [[6, 4], [2, 4], [2, 7], [3, 2], [0, 2], [3, 1], [9, 0], [5, 9], [5, 8]] }, breaks: 'Cutting off 3 of the 10 islands first. Then 5 and 2 are the best that is left, but 4, 4 and 2 is possible.', catches: ['Cuts off a third first, then halves the rest', 'Closes only bridges that lie side by side'] },
    { name: 'Two of seven leave four and one', in: { bridges: [[0, 1], [0, 4], [1, 6], [4, 5], [1, 2], [1, 3]] }, breaks: 'Fixing the branch of 4 because its two islands are nearest to a third. With 3, 1 and 3 the difference is smaller.', catches: ['Cuts off a third first, then halves the rest'] },
    { name: 'Just above the half', in: { bridges: [[5, 0], [0, 6], [0, 4], [0, 1], [1, 2], [1, 7], [3, 1]] }, breaks: 'Looking only for sizes up to half of the rest. Here the first size above it is nearer.', catches: ['Looks only at the sizes up to the half'] },
    { name: 'A half that is no whole number', in: { bridges: [[3, 0], [1, 0], [0, 4], [4, 5], [4, 2]] }, breaks: 'Rounding half of 5 down to 2 and looking only from there downwards. The branch of 4 has three islands.', catches: ['Looks only at the sizes up to the half'] },
    { name: 'The smallest area counts too', in: { bridges: [[0, 4], [2, 0], [7, 2], [4, 1], [4, 6], [5, 6], [0, 3]] }, breaks: 'Making only the largest area small. It has 4 islands with 4, 3 and 1 as well as with 4, 2 and 2.', catches: ['Makes only the largest area small'] },
    { name: 'Three hundred by chance', size: 300, make: 'random', breaks: 'Every rule of thumb for the choice of the two bridges.', catches: ['Closes only bridges one above the other'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { bridges: r.shuffle(joined(n, names, (i) => i - 1)) } }, want: ({ bridges: { length: m } }) => ((m + 1) % 3 ? 1 : 0), breaks: 'Trying all pairs of bridges. A recursion would go tens of thousands of islands deep.', catches: ['try-every-pair'] },
    { name: 'Largest size, all around one island', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { bridges: joined(n, names, () => 0) } }, want: ({ bridges: { length: m } }) => m - 2, breaks: 'Trying all pairs, although every bridge cuts off a single island here.', catches: ['try-every-pair'] },
    { name: 'Largest size, a brush and a long arm', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)), q = Math.floor(n / 4); return { bridges: joined(n, names, (i) => (i <= q ? i - 1 : i === q + 1 ? 0 : i <= 2 * q ? i - 1 : 2 * q)) } }, breaks: 'Keeping the sizes in a list that is sorted anew each time. First many large sizes come in, and then many small ones in front of them.', catches: ['try-every-pair'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { bridges: joined(n, names, (i) => r.int(Math.max(0, i - 200), i - 1)) } }, breaks: 'Many branches of different sizes, side by side and inside each other.', catches: ['try-every-pair'] },
  ],
  random(r, n = r.int(3, 9)) {
    const near = r.chance(0.5), names = r.shuffle(range(0, n))
    return { bridges: r.shuffle(joined(n, names, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1))) }
  },
  worst: (n) => ({ bridges: joined(n, range(0, n), (i) => Math.max(0, i - 1 - (i % 3))) }),

  approaches: [
    {
      id: 'try-every-pair',
      name: 'Try every pair of bridges',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With 100,000 islands there are 5 billion pairs. Each one is done at once, but all together take far too long.',
      idea: [
        'Hang the tree up at island 0 and count for each island how many hang on it, itself included. If the bridge above an island is closed, exactly these are cut off.',
        'Now take every pair. If the two branches lie side by side, the areas are both branches and what is left. If one lies inside the other, the outer one loses the islands of the inner one.',
        'To see which case it is, number the islands in the order of the walk. All islands of a branch come right after the one it hangs on, so the branch is a stretch without a gap.',
      ],
      right: 'Each choice of two bridges is one of the pairs, and the sizes of its three areas are exact in both cases. The smallest difference over all pairs is what is asked for.',
      use: 'For up to a few thousand nodes. It also serves to check the fast solution.',
      views: { map: { type: 'graph', label: 'below each: islands that hang on it' }, list: { type: 'grid', label: 'size of each branch, in walking order' } },
      *steps({ bridges }) {
        const { map, order, size, parts, split } = sea(bridges), n = order.length, sizes = order.map((v) => size[v]), notes = size.map(String)
        const list = (tone = {}) => ({ rows: [sizes], top: order, tone })
        let best = n
        yield { at: 'start', say: 'The walk begins at island 0. Each branch stands in the list without a gap.', vars: { best }, map: map({ tone: { now: [0] }, notes }), list: list() }
        for (let i = 1; i < n - 1; i++) {
          const all = range(i + 1, n).map((j) => [gap(parts(order[i], order[j])), j]), [least, j] = all.reduce((a, b) => (b[0] < a[0] ? b : a)), better = least < best
          best = Math.min(best, least)
          yield { at: ['parts', 'best'], say: `Close the bridge above ${order[i]}, with each later one. The best is the one above ${order[j]}: areas of ${said(parts(order[i], order[j]))}, difference ${least}.${better ? ' The smallest so far.' : ''}`, vars: { best }, map: map({ ...split(order[i], order[j]), notes }), list: list({ now: [[0, i]], pair: [[0, j]] }) }
        }
        yield { at: 'end', say: `No pair has a smaller difference than ${best}.`, vars: { best }, map: map({ notes }), list: list() }
        return best
      },
      code: {
        python: `
def fairest_split(bridges):
    n = len(bridges) + 1
    links = [[] for _ in range(n)]
    for a, b in bridges:
        links[a].append(b)
        links[b].append(a)
    back, order, waiting = [-1] * n, [], [0]
    while waiting:
        v = waiting.pop()
        order.append(v)
        for w in links[v]:
            if w != back[v]:
                back[w] = v
                waiting.append(w)
    size = [1] * n
    for v in reversed(order[1:]):
        size[back[v]] += size[v]
    best = n                                                 #@ start
    for i in range(1, n):
        a = size[order[i]]
        for j in range(i + 1, n):
            b = size[order[j]]
            inside = j < i + a
            parts = (b, a - b, n - a) if inside else (a, b, n - a - b)    #@ parts
            best = min(best, max(parts) - min(parts))        #@ best
    return best                                              #@ end
`,
        js: `
function fairestSplit(bridges) {
  const n = bridges.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of bridges) { links[a].push(b); links[b].push(a); }
  const back = Array(n).fill(-1), order = [], waiting = [0];
  while (waiting.length > 0) {
    const v = waiting.pop();
    order.push(v);
    for (const w of links[v]) if (w !== back[v]) { back[w] = v; waiting.push(w); }
  }
  const size = Array(n).fill(1);
  for (let i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];
  let best = n;                                              //@ start
  for (let i = 1; i < n; i++) {
    const a = size[order[i]];
    for (let j = i + 1; j < n; j++) {
      const b = size[order[j]], inside = j < i + a;
      const middle = inside ? a - b : a;
      const rest = inside ? n - a : n - a - b;               //@ parts
      const gap = Math.max(b, middle, rest) - Math.min(b, middle, rest);
      best = Math.min(best, gap);                            //@ best
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fairestSplit(int[][] bridges) {
    int n = bridges.length + 1, count = 0;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : bridges) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int[] back = new int[n], order = new int[n], size = new int[n];
    back[0] = -1;
    Deque<Integer> waiting = new ArrayDeque<>(List.of(0));
    while (!waiting.isEmpty()) {
      int v = waiting.pop();
      order[count++] = v;
      for (int w : links.get(v)) if (w != back[v]) { back[w] = v; waiting.push(w); }
    }
    for (int i = n - 1; i >= 0; i--) {
      size[order[i]]++;
      if (i > 0) size[back[order[i]]] += size[order[i]];
    }
    int best = n;                                            //@ start
    for (int i = 1; i < n; i++) {
      int a = size[order[i]];
      for (int j = i + 1; j < n; j++) {
        int b = size[order[j]];
        boolean inside = j < i + a;
        int middle = inside ? a - b : a;
        int rest = inside ? n - a : n - a - b;               //@ parts
        int most = Math.max(b, Math.max(middle, rest));
        int least = Math.min(b, Math.min(middle, rest));
        best = Math.min(best, most - least);                 //@ best
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fairestSplit(const vector<vector<int>>& bridges) {
  int n = bridges.size() + 1;
  vector<vector<int>> links(n);
  for (auto& p : bridges) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  vector<int> back(n, -1), size(n, 1), order, waiting = {0};
  while (!waiting.empty()) {
    int v = waiting.back();
    waiting.pop_back();
    order.push_back(v);
    for (int w : links[v]) if (w != back[v]) { back[w] = v; waiting.push_back(w); }
  }
  for (int i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];
  int best = n;                                              //@ start
  for (int i = 1; i < n; i++) {
    int a = size[order[i]];
    for (int j = i + 1; j < n; j++) {
      int b = size[order[j]];
      bool inside = j < i + a;
      int middle = inside ? a - b : a;
      int rest = inside ? n - a : n - a - b;                 //@ parts
      best = min(best, max({b, middle, rest}) - min({b, middle, rest}));    //@ best
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'nearest-to-half-of-the-rest',
      name: 'Look for the cut nearest to half the rest',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each island two searches in sorted sizes: for 100,000 islands some 4 million steps. In Python a sorted list holds the finished sizes, and putting one in is a fast copy. In JavaScript a Fenwick tree counts them instead.',
      idea: [
        'Fix the bridge above island `v`. Its branch has s islands, and the other two areas share the rest, n - s. The nearer they come to half of it each, the smaller the difference. So only two sizes matter: the last one below the half and the first one from the half on.',
        'The second cut is of one of two kinds. Either it lies above `v`. Then it cuts off everything outside of a larger branch, which is n less the size of that branch. Or it lies beside `v`. Then it cuts off a whole branch.',
        'Walk through the tree and keep both kinds in order of size: `outer` for the cuts on the way from island 0 to you, `done` for the branches you have left behind. When you leave a branch, its cut moves from the first list to the second.',
      ],
      right: 'In both kinds the second cut takes x islands from the rest, and n - s - x remain. The difference depends only on how far x is from the half, and it never gets smaller farther away. So the two nearest sizes of each list are enough. Every pair side by side is seen from the one that the walk reaches later, every pair inside each other from the inner one.',
      use: 'When you look for two cuts in a tree and the best partner can be named as a number: fix one, keep the others sorted by what they give.',
      views: { map: { type: 'graph', label: 'below each: islands that hang on it' }, outer: { type: 'row', label: 'outer: islands outside the cuts above' }, done: { type: 'row', label: 'done: sizes of finished branches' } },
      *steps({ bridges }) {
        const { map, back, order, size, kids, behind, split } = sea(bridges), n = order.length, notes = size.map(String), path = [], left = []
        const outer = [], done = []
        let best = n
        const rows = (tone = {}) => ({ outer: { cells: outer.map(([x]) => x), tone: tone.outer ?? {} }, done: { cells: done.map(([x]) => x), tone: tone.done ?? {} } })
        const lines = (list) => list.map((u) => [u, back[u]])
        yield { at: 'start', say: 'Begin at island 0. No cut lies above it, and nothing is finished.', vars: { best }, map: map({ tone: { now: [0] }, notes }), ...rows() }
        for (const v of order.slice(1)) {
          const gone = []
          while (path.length && path.at(-1) !== back[v]) {
            const u = path.pop()
            outer.pop(); gone.push(u); left.push(u)
            if (!done.some(([x]) => x === size[u])) { done.push([size[u], u]); done.sort((a, b) => a[0] - b[0]) }
          }
          if (gone.length) yield { at: 'leave', say: `Leave ${gone.length === 1 ? 'the branch' : 'the branches'} of ${said(gone)}. ${gone.length === 1 ? 'Its size' : 'Their sizes'} ${said(gone.map((u) => size[u]))} now ${gone.length === 1 ? 'belongs' : 'belong'} to the finished ones.`, vars: { best }, map: map({ tone: { now: gone, pair: path, kept: left.flatMap(behind).filter((u) => !gone.includes(u)) }, paths: { pair: lines(path) }, notes }), ...rows({ done: { now: done.flatMap(([x], i) => (gone.some((u) => size[u] === x) ? [i] : [])) } }) }
          const s = size[v], rest = n - s, half = Math.floor(rest / 2), seen = {}
          let found
          for (const [name, cuts] of [['outer', outer], ['done', done]]) {
            const i = cuts.filter(([x]) => 2 * x < rest).length, near = [i - 1, i].filter((k) => k >= 0 && k < cuts.length)
            seen[name] = { good: near }
            for (const k of near) { const g = gap([s, cuts[k][0], rest - cuts[k][0]]); if (!found || g < found[0]) found = [g, cuts[k][0], cuts[k][1]] }
          }
          const better = found && found[0] < best
          if (better) best = found[0]
          yield { at: found ? ['rest', 'near', 'best', 'push'] : ['rest', 'push'], say: `The branch of ${v} has ${s}, the rest is ${rest}. ${found ? `Nearest to half of it is ${found[1]}: areas of ${s}, ${found[1]} and ${rest - found[1]}, difference ${found[0]}.${better ? ' The smallest so far.' : ''}` : 'There is no second cut yet.'}`, vars: { s, rest, best }, map: map(found ? { ...split(v, found[2]), notes } : { tone: { now: [v] }, notes }), ...rows(seen) }
          path.push(v); outer.push([rest, v])
        }
        yield { at: 'end', say: `All islands are done. The smallest difference is ${best}.`, vars: { best }, map: map({ notes }), ...rows() }
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def fairest_split(bridges):
    n = len(bridges) + 1
    links = [[] for _ in range(n)]
    for a, b in bridges:
        links[a].append(b)
        links[b].append(a)
    back, order, waiting = [-1] * n, [], [0]
    while waiting:
        v = waiting.pop()
        order.append(v)
        for w in links[v]:
            if w != back[v]:
                back[w] = v
                waiting.append(w)
    size = [1] * n
    for v in reversed(order[1:]):
        size[back[v]] += size[v]

    path, outer, done, best = [], [], [], n                  #@ start
    for v in order[1:]:
        while path and path[-1] != back[v]:
            s = size[path.pop()]
            outer.pop()
            i = bisect_left(done, s)
            if i == len(done) or done[i] != s:
                done.insert(i, s)                            #@ leave
        s = size[v]
        rest = n - s                                         #@ rest
        for cuts in (outer, done):
            i = bisect_left(cuts, rest / 2)
            for x in cuts[max(0, i - 1):i + 1]:              #@ near
                gap = max(s, x, rest - x) - min(s, x, rest - x)
                best = min(best, gap)                        #@ best
        path.append(v)
        outer.append(rest)                                   #@ push
    return best                                              #@ end
`,
        js: `
function fairestSplit(bridges) {
  const n = bridges.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of bridges) { links[a].push(b); links[b].push(a); }
  const back = Array(n).fill(-1), order = [], waiting = [0];
  while (waiting.length > 0) {
    const v = waiting.pop();
    order.push(v);
    for (const w of links[v]) if (w !== back[v]) { back[w] = v; waiting.push(w); }
  }
  const size = Array(n).fill(1);
  for (let i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];

  const firstFrom = (list, x) => {
    let low = 0, high = list.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (list[mid] < x) low = mid + 1; else high = mid;
    }
    return low;
  };
  // A Fenwick tree counts the finished branches of each size.
  const done = Array(n + 1).fill(0), path = [], outer = [];
  const upTo = (x) => { let c = 0; for (; x > 0; x -= x & -x) c += done[x]; return c; };
  const kth = (k) => {
    let x = 0;
    for (let step = 1 << 17; step > 0; step >>= 1) {
      if (x + step <= n && done[x + step] < k) { x += step; k -= done[x]; }
    }
    return x + 1;
  };
  let best = n, finished = 0;                                //@ start
  for (const v of order.slice(1)) {
    while (path.length > 0 && path.at(-1) !== back[v]) {
      outer.pop();
      finished++;
      for (let x = size[path.pop()]; x <= n; x += x & -x) done[x]++;    //@ leave
    }
    const s = size[v], rest = n - s;                         //@ rest
    const i = firstFrom(outer, rest / 2), c = upTo(rest >> 1);
    const near = i < outer.length ? [outer[i]] : [];
    if (i > 0) near.push(outer[i - 1]);
    if (c > 0) near.push(kth(c));
    if (c < finished) near.push(kth(c + 1));
    for (const x of near) {                                  //@ near
      const gap = Math.max(s, x, rest - x) - Math.min(s, x, rest - x);
      best = Math.min(best, gap);                            //@ best
    }
    path.push(v);
    outer.push(rest);                                        //@ push
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fairestSplit(int[][] bridges) {
    int n = bridges.length + 1, count = 0;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : bridges) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int[] back = new int[n], order = new int[n], size = new int[n];
    back[0] = -1;
    Deque<Integer> waiting = new ArrayDeque<>(List.of(0)), path = new ArrayDeque<>();
    while (!waiting.isEmpty()) {
      int v = waiting.pop();
      order[count++] = v;
      for (int w : links.get(v)) if (w != back[v]) { back[w] = v; waiting.push(w); }
    }
    for (int i = n - 1; i >= 0; i--) {
      size[order[i]]++;
      if (i > 0) size[back[order[i]]] += size[order[i]];
    }
    TreeSet<Integer> outer = new TreeSet<>(), done = new TreeSet<>();
    int best = n;                                            //@ start
    for (int k = 1; k < n; k++) {
      int v = order[k];
      while (!path.isEmpty() && path.peek() != back[v]) {
        int left = size[path.pop()];
        outer.remove(n - left);
        done.add(left);                                      //@ leave
      }
      int s = size[v], rest = n - s;                         //@ rest
      for (TreeSet<Integer> cuts : List.of(outer, done)) {
        Integer below = cuts.floor(rest / 2), from = cuts.ceiling(rest - rest / 2);
        for (Integer x : Arrays.asList(below, from)) {       //@ near
          if (x == null) continue;
          int most = Math.max(s, Math.max(x, rest - x));
          int least = Math.min(s, Math.min(x, rest - x));
          best = Math.min(best, most - least);               //@ best
        }
      }
      path.push(v);
      outer.add(rest);                                       //@ push
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

int fairestSplit(const vector<vector<int>>& bridges) {
  int n = bridges.size() + 1;
  vector<vector<int>> links(n);
  for (auto& p : bridges) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  vector<int> back(n, -1), size(n, 1), order, path, waiting = {0};
  while (!waiting.empty()) {
    int v = waiting.back();
    waiting.pop_back();
    order.push_back(v);
    for (int w : links[v]) if (w != back[v]) { back[w] = v; waiting.push_back(w); }
  }
  for (int i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];

  set<int> outer, done;
  int best = n;                                              //@ start
  for (int k = 1; k < n; k++) {
    int v = order[k];
    while (!path.empty() && path.back() != back[v]) {
      int left = size[path.back()];
      path.pop_back();
      outer.erase(n - left);
      done.insert(left);                                     //@ leave
    }
    int s = size[v], rest = n - s;                           //@ rest
    for (auto cuts : {&outer, &done}) {
      auto at = cuts->lower_bound((rest + 1) / 2);
      for (int turn = 0; turn < 2; turn++) {
        if (at != cuts->end()) {
          int x = *at;                                       //@ near
          best = min(best, max({s, x, rest - x}) - min({s, x, rest - x}));    //@ best
        }
        if (at == cuts->begin()) break;
        at--;
      }
    }
    path.push_back(v);
    outer.insert(rest);                                      //@ push
  }
  return best;                                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Takes all branches as lying side by side', '[a, b, n - a - b]', 'true'],
      ['Closes only bridges that lie side by side', '[a, b, n - a - b]', '!inside'],
      ['Closes only bridges one above the other', '[b, a - b, n - a]', 'inside'],
      ['Cuts off a third first, then halves the rest', 'inside ? [b, a - b, n - a] : [a, b, n - a - b]', 'i === third || j === third'],
    ].map(([name, parts, when]) => ({
      name,
      js: `
function fairestSplit(bridges) {
  const n = bridges.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of bridges) { links[a].push(b); links[b].push(a); }
  const back = Array(n).fill(-1), order = [], waiting = [0], size = Array(n).fill(1);
  while (waiting.length > 0) {
    const v = waiting.pop();
    order.push(v);
    for (const w of links[v]) if (w !== back[v]) { back[w] = v; waiting.push(w); }
  }
  for (let i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];
  const off = (i) => Math.abs(3 * Math.min(size[order[i]], n - size[order[i]]) - n);
  let best = n, third = 1;
  for (let i = 2; i < n; i++) if (off(i) < off(third)) third = i;
  for (let i = 1; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = size[order[i]], b = size[order[j]], inside = j < i + a;
      if (!(${when})) continue;
      const parts = ${parts};
      best = Math.min(best, Math.max(...parts) - Math.min(...parts));
    }
  }
  return best;
}
`,
    })),
    {
      name: 'Looks only at the sizes up to the half',
      js: `
function fairestSplit(bridges) {
  const n = bridges.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of bridges) { links[a].push(b); links[b].push(a); }
  const back = Array(n).fill(-1), order = [], waiting = [0], size = Array(n).fill(1);
  while (waiting.length > 0) {
    const v = waiting.pop();
    order.push(v);
    for (const w of links[v]) if (w !== back[v]) { back[w] = v; waiting.push(w); }
  }
  for (let i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];
  let best = n;
  for (let j = 2; j < n; j++) {
    const s = size[order[j]], rest = n - s, near = [0, 0];
    for (let i = 1; i < j; i++) {
      const a = size[order[i]], kind = j < i + a ? 0 : 1, x = kind ? a : n - a;
      if (2 * x <= rest) near[kind] = Math.max(near[kind], x);
    }
    for (const x of near) if (x) best = Math.min(best, Math.max(s, x, rest - x) - Math.min(s, x, rest - x));
  }
  return best;
}
`,
    },
    {
      name: 'Makes only the largest area small',
      js: `
function fairestSplit(bridges) {
  const n = bridges.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of bridges) { links[a].push(b); links[b].push(a); }
  const back = Array(n).fill(-1), order = [], waiting = [0], size = Array(n).fill(1);
  while (waiting.length > 0) {
    const v = waiting.pop();
    order.push(v);
    for (const w of links[v]) if (w !== back[v]) { back[w] = v; waiting.push(w); }
  }
  for (let i = n - 1; i > 0; i--) size[back[order[i]]] += size[order[i]];
  let most = n, answer = n;
  for (let i = 1; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = size[order[i]], b = size[order[j]];
      const parts = j < i + a ? [b, a - b, n - a] : [a, b, n - a - b];
      if (Math.max(...parts) < most) { most = Math.max(...parts); answer = most - Math.min(...parts); }
    }
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that a branch lies in the other', text: 'If the second bridge lies inside the branch of the first one, the outer area does not keep all its islands. Whoever reckons with both full sizes counts the inner ones twice.', wrong: 'Takes all branches as lying side by side', shows: { bridges: [[4, 1], [0, 1], [4, 7], [5, 1], [6, 7], [2, 1], [1, 3]] } },
    { title: 'Cutting off a third first', text: 'It sounds sensible to begin with the branch that is nearest to a third. But whether the rest can be halved depends on its shape. A first area that is a little too small can leave a much better rest.', wrong: 'Cuts off a third first, then halves the rest', shows: { bridges: [[0, 1], [0, 4], [1, 6], [4, 5], [1, 2], [1, 3]] } },
    { title: 'Searching on one side of the half only', text: 'A binary search gives the first size from the half on. The one just before it can be nearer. So look at both, in each of the two lists.', wrong: 'Looks only at the sizes up to the half', shows: { bridges: [[5, 0], [0, 6], [0, 4], [0, 1], [1, 2], [1, 7], [3, 1]] } },
    { title: 'Putting a branch among the finished ones too early', text: 'As long as you are inside a branch, it is not finished. If its size is already in `done`, it gets paired with its own inner branches as if they lay beside it. So its cut moves over only when you leave.' },
  ],
  questions: [
    { q: 'Why is a sorted list fast enough in Python?', a: 'Finding the place takes some 17 steps. Then up to 50,000 numbers have to move, but the computer copies them in one go, in a few millionths of a second. Each size is put in only once, and small sizes are usually there already. In Java and C++ a tree that keeps itself sorted does it without moving anything.' },
    { q: 'What if each island has a number of people, and these should be shared equally?', a: 'Use the sum of the people in a branch instead of its size. Everything else stays, as long as no number is below 0. Two cuts above you can then have the same sum, so a set is not enough for the outer ones. You have to count how often each value is there.' },
    { q: 'Does this work for four areas too?', a: 'Not as it is. You would have to fix two bridges and search for the third one, and there are billions of pairs. For three areas it works because one fixed cut leaves a single question: what comes nearest to the half?' },
    { q: 'Why do I not need the cut above island 0?', a: 'There is no bridge above it. All islands hang on island 0, so its branch would have n islands and nothing would be left for the third area.' },
  ],
  related: ['two-ways-that-share-no-node', 'cut-a-tree-into-even-groups', 'size-of-every-subtree', 'balance-point-of-a-tree'],
}
