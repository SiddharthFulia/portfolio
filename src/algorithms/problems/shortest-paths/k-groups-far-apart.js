const apart = ([a, b], [c, d]) => (a - c) ** 2 + (b - d) ** 2
const name = ([x, y]) => `(${x}, ${y})`
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`
const pairsOf = (tents) => tents.flatMap((p, a) => tents.slice(a + 1).map((q, i) => [a, a + 1 + i, apart(p, q)])).sort((x, y) => x[2] - y[2])
// The shortest lines that hold the tents of each choir together, for the drawing
const inside = (tents, choir) => {
  const part = tents.map((_, i) => i), top = (x) => (part[x] === x ? x : top(part[x])), out = []
  for (const [a, b] of pairsOf(tents)) if (choir[a] === choir[b] && top(a) !== top(b)) { part[top(a)] = top(b); out.push([a, b, 'kept']) }
  return out
}
const closest = (tents, choir) => pairsOf(tents).find(([a, b]) => choir[a] !== choir[b])

export default {
  rank: 449,
  title: 'Groups as far apart as possible',
  known: ['single-linkage clustering', "Kruskal's algorithm", "Prim's algorithm"],
  also: ['maximum spacing clustering', 'k clusters with the largest spacing', 'k groups as far apart as possible'],
  level: 'medium',
  sections: ['geometry'],
  tags: ['spanning tree', 'greedy', 'union-find', 'geometry', 'sorting'],
  topics: ['mst', 'dsu', 'sorting'],
  about: 'Several choirs rehearse in the tents of one meadow at the same time. Share out the tents so that nobody hears the wrong song.',

  task: [
    'Some tents stand on a meadow, and `tents[i]` is the place `[x, y]` of tent `i`. Each tent is given to one of `k` choirs. Every choir gets at least one tent, and how many it gets does not matter.',
    'In the evening all choirs sing at the same time. So the two closest tents that belong to different choirs should be as far apart as possible. Share out the tents in the best way and return the distance of these two tents, squared.',
    'The squared distance is `dx · dx + dy · dy`, a whole number. You never need the root, because the larger distance also has the larger square. No two tents stand at the same place.',
  ],
  call: {
    name: 'widestGap',
    takes: {
      tents: { type: 'int[][]', label: 'Tents (x, y)', min: 0, max: 10000, least: 2, upTo: 1000, most: 8 },
      k: { type: 'int', label: 'Choirs', min: 2, max: 1000, most: 5 },
    },
    gives: 'int',
    valid({ tents, k }) {
      if (tents.some((t) => t.length !== 2)) return 'Each tent needs two numbers, such as [3, 7].'
      if (new Set(tents.map(String)).size < tents.length) return 'Two tents stand at the same place.'
      if (k > tents.length) return `There are only ${tents.length} tents, so at most ${tents.length} choirs.`
    },
  },
  examples: [
    { in: { tents: [[2, 0], [1, 6], [0, 1], [9, 6], [4, 0], [3, 7], [6, 2]], k: 3 }, out: 25, why: 'The four tents at the bottom sing together, the two at the top left as well, and (9, 6) alone. The closest strangers are (6, 2) and (9, 6): 9 + 16 = 25.' },
    { in: { tents: [[0, 0], [3, 0], [5, 0], [9, 0]], k: 2 }, out: 16, why: 'Cut at the widest place of the row, between 5 and 9. A cut in the middle, between 3 and 5, would only give 4.' },
    { in: { tents: [[1, 1], [2, 5], [6, 3]], k: 3 }, out: 17, why: 'Each choir gets a single tent. The closest two are (1, 1) and (2, 5): 1 + 16 = 17.' },
  ],
  limits: [
    { is: '2 to 1,000 tents', so: 'They form about 500,000 pairs. You can look at each pair, but the ways to share out the tents can never all be tried.' },
    { is: 'Places from 0 to 10,000', so: 'The largest squared distance is 200,000,000 and fits into a 32-bit number.' },
    { is: 'At least 2 choirs, at most as many as there are tents', met: ({ tents, k }) => k === tents.length },
  ],
  hints: [
    'Think of the two tents that stand closest together. What does it cost you if they go to different choirs?',
    'Start with a choir for each tent. That is far too many, so choirs have to be joined until `k` are left. Which two do you join first?',
    'Now join tents with lines, the shortest first, and leave out each line whose ends hang together already. Which line would be the next one when `k` choirs are left?',
  ],
  asks: {
    views: { meadow: { type: 'plane', label: 'tents, violet lines join a choir' } },
    *steps({ tents, k }) {
      const at = (x, y) => tents.findIndex((t) => t[0] === x && t[1] === y)
      const share = (...groups) => { const choir = tents.map(() => 0); groups.forEach((g, i) => g.forEach(([x, y]) => { choir[at(x, y)] = i })); return choir }
      const draw = (say, choir, look, vars = {}) => { const near = choir && look && closest(tents, choir); return { say, vars, meadow: { points: tents, lines: choir ? [...inside(tents, choir), ...(near ? [[near[0], near[1], look]] : [])] : [], tone: near ? { [look]: near.slice(0, 2) } : {} } } }
      const first = share([[0, 1], [2, 0]], [[4, 0], [6, 2], [9, 6]], [[1, 6], [3, 7]]), best = share([[0, 1], [2, 0], [4, 0], [6, 2]], [[9, 6]], [[1, 6], [3, 7]])
      yield draw(`${tents.length} tents on a meadow. Give each of them to one of ${k} choirs.`)
      yield draw('This would be one way to do it. Tents of the same choir are joined by lines.', first)
      yield draw('But (2, 0) and (4, 0) sing different songs and stand side by side. Squared, their distance is only 4.', first, 'bad', { gap: 4 })
      yield draw('Here the closest tents of different choirs are (6, 2) and (9, 6). That is 3 · 3 + 4 · 4 = 25.', best, 'good', { gap: 25 })
      yield draw('One choir has a single tent and another has four. That does not count, only the gap between the choirs does.', best, 'good', { gap: 25 })
      yield draw('No other way to share out the tents has a wider gap. Return the 25, not the choirs.', best, 'good', { gap: 25 })
    },
  },
  cases: [
    { name: 'Two tents', in: { tents: [[0, 0], [10000, 10000]], k: 2 } },
    { name: 'As many choirs as tents', in: { tents: [[4, 1], [0, 0], [7, 7], [3, 5], [9, 0]], k: 5 } },
    { name: 'A long row and one tent beside it', in: { tents: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [4, 3]], k: 2 } },
    { name: 'Tents in a square', in: { tents: [[0, 0], [0, 4], [4, 0], [4, 4], [2, 2]], k: 3 } },
    { name: 'All gaps equal', in: { tents: [[0, 0], [2, 0], [4, 0], [6, 0]], k: 3 } },
    { name: 'One choir around another', in: { tents: [[4, 4], [0, 4], [2, 7], [6, 7], [8, 4], [6, 1], [2, 1]], k: 2 } },
    { name: 'Two clumps, three choirs', in: { tents: [[0, 0], [1, 1], [0, 2], [9, 0], [10, 2], [9, 3]], k: 3 } },
    { name: 'Three tents close together', in: { tents: [[0, 0], [1, 0], [0, 1], [5, 5], [8, 7]], k: 2 } },
    { name: 'A thin row beside a clump', in: { tents: [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [10, 0], [0, 4], [1, 5]], k: 2 } },
  ],
  large: [200, 1000],
  random(r, n = r.int(2, 8)) {
    const tents = [], seen = new Set()
    while (tents.length < n) { const t = n > 8 ? [r.int(0, 10000), r.int(0, 10000)] : [r.int(0, 10), r.int(0, 7)]; if (!seen.has(String(t))) { seen.add(String(t)); tents.push(t) } }
    return { tents, k: r.int(2, n > 8 ? Math.ceil(n / 4) : Math.min(5, n)) }
  },
  worst: (n) => ({ tents: Array.from({ length: n }, (_, i) => [(i % 40) * 97 + (i % 7), Math.floor(i / 40) * 101 + (i % 11)]), k: 2 }),

  approaches: [
    {
      id: 'all-divisions',
      name: 'Try every way to share out the tents',
      time: 'O(n² · kⁿ)', space: 'O(n)',
      cost: 'Each of the n tents can go to up to k choirs, and for each finished division all pairs of tents are looked at.',
      idea: [
        'Go from tent to tent. Each one joins a choir that has tents already, or it opens a new one while there are fewer than `k`.',
        'When all tents are shared out, look at all pairs from different choirs. The closest pair is the gap of this division. Remember the widest gap of all divisions.',
      ],
      right: 'Every division turns up: whatever it looks like, you get it by choosing the matching choir for each tent. A new choir is only opened as the next one, so the same division does not come again with other names for the choirs.',
      use: 'For up to about ten tents, or to check a faster solution on small inputs.',
      views: { meadow: { type: 'plane', label: 'violet: one choir, green: the widest gap so far' } },
      *steps({ tents, k }) {
        const n = tents.length, choir = Array(n).fill(0)
        let best = 0, tried = 0, shown = 0, bestChoir = null
        const draw = (at, say, look, now = choir) => { const near = look && closest(tents, now); return { at, say, vars: { best, tried }, meadow: { points: tents, lines: look ? [...inside(tents, now), [near[0], near[1], look]] : [], tone: look ? { [look]: near.slice(0, 2) } : {} } } }
        yield draw('begin', `${n} tents, ${k} choirs. Go through all divisions and remember the widest gap.`)
        function* divide(i, used) {
          if (i === n) {
            if (used < k) return
            const [a, b, d] = closest(tents, choir)
            tried++
            if (d > best) { best = d; bestChoir = [...choir]; yield draw(['count', 'better'], `Division ${tried}: the closest tents of two choirs are ${name(tents[a])} and ${name(tents[b])}, squared ${d} apart. That is the best so far.`, 'good') } else if (shown++ < 2) yield draw('count', `Division ${tried}: ${name(tents[a])} and ${name(tents[b])} sing different songs, only ${d} apart. The best stays ${best}.`, 'bad')
            return
          }
          for (let c = 0; c <= Math.min(used, k - 1); c++) { choir[i] = c; yield* divide(i + 1, Math.max(used, c + 1)) }
        }
        yield* divide(0, 0)
        yield draw('end', `${tried === 1 ? 'There is only one division' : `All ${tried} divisions are looked at`}. The widest gap is ${best}.`, 'good', bestChoir)
        return best
      },
      code: {
        python: `
def widest_gap(tents, k):
    n = len(tents)
    choir = [0] * n
    best = 0                                      #@ begin

    def gap():
        least = float("inf")
        for a in range(n):
            for b in range(a + 1, n):
                if choir[a] != choir[b]:          #@ count
                    dx = tents[a][0] - tents[b][0]
                    dy = tents[a][1] - tents[b][1]
                    least = min(least, dx * dx + dy * dy)   #@ count
        return least

    def divide(i, used):
        nonlocal best
        if i == n:
            if used == k:
                best = max(best, gap())           #@ better
            return
        for c in range(min(used + 1, k)):
            choir[i] = c
            divide(i + 1, max(used, c + 1))

    divide(0, 0)                                  #@ begin
    return best                                   #@ end
`,
        js: `
function widestGap(tents, k) {
  const n = tents.length;
  const choir = Array(n).fill(0);
  let best = 0;                                   //@ begin

  function gap() {
    let least = Infinity;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        if (choir[a] === choir[b]) continue;      //@ count
        const dx = tents[a][0] - tents[b][0], dy = tents[a][1] - tents[b][1];
        least = Math.min(least, dx * dx + dy * dy);   //@ count
      }
    }
    return least;
  }

  function divide(i, used) {
    if (i === n) {
      if (used === k) best = Math.max(best, gap());   //@ better
      return;
    }
    for (let c = 0; c <= Math.min(used, k - 1); c++) {
      choir[i] = c;
      divide(i + 1, Math.max(used, c + 1));
    }
  }

  divide(0, 0);                                   //@ begin
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int[][] tents;
  static int[] choir;
  static int k, best;

  static int gap() {
    int least = Integer.MAX_VALUE;
    for (int a = 0; a < tents.length; a++) {
      for (int b = a + 1; b < tents.length; b++) {
        if (choir[a] == choir[b]) continue;       //@ count
        int dx = tents[a][0] - tents[b][0], dy = tents[a][1] - tents[b][1];
        least = Math.min(least, dx * dx + dy * dy);   //@ count
      }
    }
    return least;
  }

  static void divide(int i, int used) {
    if (i == tents.length) {
      if (used == k) best = Math.max(best, gap());   //@ better
      return;
    }
    for (int c = 0; c <= Math.min(used, k - 1); c++) {
      choir[i] = c;
      divide(i + 1, Math.max(used, c + 1));
    }
  }

  static int widestGap(int[][] places, int choirs) {
    tents = places;
    k = choirs;
    choir = new int[tents.length];
    best = 0;                                     //@ begin
    divide(0, 0);                                 //@ begin
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int gapOf(const vector<vector<int>>& tents, const vector<int>& choir) {
  int least = INT_MAX, n = tents.size();
  for (int a = 0; a < n; a++) {
    for (int b = a + 1; b < n; b++) {
      if (choir[a] == choir[b]) continue;         //@ count
      int dx = tents[a][0] - tents[b][0], dy = tents[a][1] - tents[b][1];
      least = min(least, dx * dx + dy * dy);      //@ count
    }
  }
  return least;
}

void divide(const vector<vector<int>>& tents, int k, vector<int>& choir, int i, int used,
            int& best) {
  if (i == (int)tents.size()) {
    if (used == k) best = max(best, gapOf(tents, choir));   //@ better
    return;
  }
  for (int c = 0; c <= min(used, k - 1); c++) {
    choir[i] = c;
    divide(tents, k, choir, i + 1, max(used, c + 1), best);
  }
}

int widestGap(const vector<vector<int>>& tents, int k) {
  vector<int> choir(tents.size(), 0);
  int best = 0;                                   //@ begin
  divide(tents, k, choir, 0, 0, best);            //@ begin
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'join-the-closest',
      name: 'Join the closest until k are left',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'There are about n² / 2 pairs of tents, and sorting them costs the most. Looking up the choir of a tent takes a few steps.',
      idea: [
        'Give every tent a choir of its own. That is the most cautious start, and there are n - k choirs too many.',
        'Which two should be joined? The two closest tents decide how good the division is, so get rid of exactly this pair: put both into the same choir. Then look for the next closest pair, and so on. A pair that is in one choir already changes nothing.',
        'In `parent` each tent points to another tent of its choir. Following these pointers leads to one tent that stands for the whole choir, its `top`. Two tents sing together if they have the same `top`.',
        'When only `k` choirs are left, the next closest pair from two different choirs is the gap.',
      ],
      right: 'All pairs that are closer than the answer d ended up inside a choir. Now take any other division into k choirs. It must part two tents that are together here. Between these two there is a chain of joined pairs, and somewhere along the chain the choir changes. The two tents at this place are less than d apart, or just d, so the other division has no wider gap.',
      use: 'The first choice when you also want to see the groups, or want them for several values of `k`: just stop earlier or later.',
      views: { meadow: { type: 'plane', label: 'violet: joined, orange: looked at now' }, joined: { type: 'items', label: 'squared distances of the joined pairs' } },
      *steps({ tents, k }) {
        const n = tents.length, parent = tents.map((_, i) => i), lines = [], joined = []
        const top = (x) => { while (parent[x] !== x) x = parent[x]; return x }
        let choirs = n
        const draw = (at, say, now, look) => ({ at, say, vars: { choirs, k }, meadow: { points: tents, lines: [...lines, ...(now ? [[now[0], now[1], look]] : [])], tone: now ? { [look]: now.slice(0, 2) } : {} }, joined: { cells: joined, tone: { now: look === 'now' && now ? [joined.length - 1] : [] } } })
        yield draw('begin', `Each tent has a choir of its own. That makes ${n}, but there should be ${k}.${n > k ? ' So choirs have to be joined, the closest first.' : ''}`)
        for (const [a, b, d] of pairsOf(tents)) {
          const p = top(a), q = top(b), who = `${name(tents[a])} and ${name(tents[b])}`
          if (p === q) { yield draw('same', `${who} are ${d} apart, but they sing in the same choir already. Go on.`, [a, b], 'gone'); continue }
          if (choirs === k) { yield draw('gap', `${k} choirs are left. The closest tents of different choirs are now ${who}. The gap is ${d}.`, [a, b], 'good'); return d }
          parent[p] = q
          choirs--
          joined.push(d)
          const together = parent.filter((_, i) => top(i) === q).length
          yield draw('join', joined.length === 1 ? `${who} are the closest pair, only ${d} apart. In different choirs they would spoil everything, so join them. ${many(choirs, 'choir is', 'choirs are')} left.` : `${who} are the next closest, ${d} apart. Join their choirs, ${together} tents sing together now. ${many(choirs, 'choir is', 'choirs are')} left.`, [a, b], 'now')
          lines.push([a, b, 'kept'])
        }
        return -1
      },
      code: {
        python: `
def widest_gap(tents, k):
    n = len(tents)
    pairs = []
    for a in range(n):
        for b in range(a + 1, n):
            dx, dy = tents[a][0] - tents[b][0], tents[a][1] - tents[b][1]
            pairs.append((dx * dx + dy * dy, a, b))
    pairs.sort()                                  #@ begin

    parent = list(range(n))                       #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    choirs = n                                    #@ begin
    for d, a, b in pairs:
        p, q = top(a), top(b)
        if p == q:                                #@ same
            continue                              #@ same
        if choirs == k:                           #@ gap
            return d                              #@ gap
        parent[p] = q                             #@ join
        choirs -= 1                               #@ join
`,
        js: `
function widestGap(tents, k) {
  const n = tents.length, pairs = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const dx = tents[a][0] - tents[b][0], dy = tents[a][1] - tents[b][1];
      pairs.push([dx * dx + dy * dy, a, b]);
    }
  }
  pairs.sort((x, y) => x[0] - y[0]);              //@ begin

  const parent = tents.map((_, i) => i);          //@ begin
  const top = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  let choirs = n;                                 //@ begin
  for (const [d, a, b] of pairs) {
    const p = top(a), q = top(b);
    if (p === q) continue;                        //@ same
    if (choirs === k) return d;                   //@ gap
    parent[p] = q;                                //@ join
    choirs--;                                     //@ join
  }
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

  static int widestGap(int[][] tents, int k) {
    int n = tents.length;
    List<int[]> pairs = new ArrayList<>();
    for (int a = 0; a < n; a++) {
      for (int b = a + 1; b < n; b++) {
        int dx = tents[a][0] - tents[b][0], dy = tents[a][1] - tents[b][1];
        pairs.add(new int[] {dx * dx + dy * dy, a, b});
      }
    }
    pairs.sort((x, y) -> Integer.compare(x[0], y[0]));   //@ begin

    int[] parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;    //@ begin
    int choirs = n;                               //@ begin
    for (int[] pair : pairs) {
      int p = top(parent, pair[1]), q = top(parent, pair[2]);
      if (p == q) continue;                       //@ same
      if (choirs == k) return pair[0];            //@ gap
      parent[p] = q;                              //@ join
      choirs--;                                   //@ join
    }
    return -1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int widestGap(const vector<vector<int>>& tents, int k) {
  int n = tents.size();
  vector<array<int, 3>> pairs;
  for (int a = 0; a < n; a++) {
    for (int b = a + 1; b < n; b++) {
      int dx = tents[a][0] - tents[b][0], dy = tents[a][1] - tents[b][1];
      pairs.push_back({dx * dx + dy * dy, a, b});
    }
  }
  sort(pairs.begin(), pairs.end());               //@ begin

  vector<int> parent(n);
  for (int i = 0; i < n; i++) parent[i] = i;      //@ begin
  int choirs = n;                                 //@ begin
  for (const auto& [d, a, b] : pairs) {
    int p = top(parent, a), q = top(parent, b);
    if (p == q) continue;                         //@ same
    if (choirs == k) return d;                    //@ gap
    parent[p] = q;                                //@ join
    choirs--;                                     //@ join
  }
  return -1;
}
`,
      },
    },
    {
      id: 'cut-the-cheapest-tree',
      name: 'Join all tents, then cut the longest lines',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n - 1 rounds, and in each of them one look at every tent. Sorting the n - 1 lines at the end hardly counts.',
      idea: [
        'Turn it around: first tie all tents together with as little rope as possible. Begin at one tent. Again and again take the tent that is nearest to the ones already tied, and add this rope. That gives n - 1 ropes, and no ring.',
        'Then cut the `k` - 1 longest ropes. Each cut makes one piece more, so `k` pieces are left, the choirs. The shortest rope that was cut is the gap.',
        'For each tent outside, one number is remembered: how near the closest tied tent is. When a tent is tied, only this new one has to be compared.',
      ],
      right: 'Take two tents from different pieces. On the way from one to the other along the ropes there is a cut rope, and it is not longer than their direct distance, or that direct one would have been the better rope. So no two choirs are closer than the shortest cut. It cannot be better either: every division into k choirs separates the ends of at least k - 1 ropes, and the shortest of so many is never longer than ours.',
      use: 'When there are many points: it never stores the pairs. The sorted ropes also give the answers for all other values of `k` at once.',
      views: { meadow: { type: 'plane', label: 'violet: rope, red: cut, green: cut, and the gap' }, ropes: { type: 'items', label: 'squared lengths of the ropes' } },
      *steps({ tents, k }) {
        const n = tents.length, near = tents.map((t) => apart(t, tents[0])), from = Array(n).fill(0), tied = [0], ropes = []
        const draw = (at, say, now, look = 'now', cut = 0, vars = {}) => ({
          at, say, vars, meadow: { points: tents, lines: ropes.map(([a, b], i) => [a, b, i < cut ? (i === cut - 1 && look === 'good' ? 'good' : 'bad') : 'kept']).map((l) => (now && l[0] === now[0] && l[1] === now[1] ? [l[0], l[1], look] : l)), tone: { kept: look === 'now' ? tied : [], ...(now ? { [look]: now.slice(0, 2) } : {}) } },
          ropes: { cells: ropes.map((q) => q[2]), tone: { bad: ropes.map((_, i) => i).filter((i) => i < cut), [look]: now ? [ropes.indexOf(now)] : [] } },
        })
        yield draw('begin', `Tie all tents together with as little rope as possible. Begin at ${name(tents[0])}.`)
        while (tied.length < n) {
          let next = -1
          for (let i = 0; i < n; i++) if (!tied.includes(i) && (next < 0 || near[i] < near[next])) next = i
          const rope = [from[next], next, near[next]]
          ropes.push(rope)
          tied.push(next)
          yield draw('tie', `${name(tents[next])} is the nearest tent that is still loose, ${rope[2]} from ${name(tents[rope[0]])}. Tie it on.`, rope)
          for (let i = 0; i < n; i++) if (!tied.includes(i) && apart(tents[i], tents[next]) < near[i]) { near[i] = apart(tents[i], tents[next]); from[i] = next }
        }
        ropes.sort((x, y) => y[2] - x[2])
        yield draw('sort', `All ${n} tents hang together on ${many(n - 1, 'rope', 'ropes')}. For ${k} choirs cut the ${k === 2 ? 'longest one' : `${k - 1} longest`}.`)
        for (let i = 1; i < k; i++) {
          const [a, b, d] = ropes[i - 1], last = i === k - 1
          yield draw('cut', `Cut the rope of ${d} between ${name(tents[a])} and ${name(tents[b])}. That makes ${i + 1} pieces${last ? `, and ${d} is the gap: every other cut was at least as long` : ''}.`, ropes[i - 1], last ? 'good' : 'bad', i, { pieces: i + 1 })
        }
        return ropes[k - 2][2]
      },
      code: {
        python: `
def widest_gap(tents, k):
    n = len(tents)
    near = [float("inf")] * n
    tied = [False] * n
    ropes = []
    tent = 0                                      #@ begin
    for _ in range(n - 1):
        tied[tent] = True
        x, y = tents[tent]
        next_one = -1
        for i in range(n):
            if tied[i]:
                continue
            dx, dy = tents[i][0] - x, tents[i][1] - y
            d = dx * dx + dy * dy
            if d < near[i]:
                near[i] = d
            if next_one < 0 or near[i] < near[next_one]:
                next_one = i                      #@ tie
        ropes.append(near[next_one])              #@ tie
        tent = next_one

    ropes.sort(reverse=True)                      #@ sort
    return ropes[k - 2]                           #@ cut
`,
        js: `
function widestGap(tents, k) {
  const n = tents.length;
  const near = Array(n).fill(Infinity), tied = Array(n).fill(false), ropes = [];
  let tent = 0;                                   //@ begin
  for (let round = 1; round < n; round++) {
    tied[tent] = true;
    let next = -1;
    for (let i = 0; i < n; i++) {
      if (tied[i]) continue;
      const dx = tents[i][0] - tents[tent][0], dy = tents[i][1] - tents[tent][1];
      const d = dx * dx + dy * dy;
      if (d < near[i]) near[i] = d;
      if (next < 0 || near[i] < near[next]) next = i;   //@ tie
    }
    ropes.push(near[next]);                       //@ tie
    tent = next;
  }

  ropes.sort((a, b) => b - a);                    //@ sort
  return ropes[k - 2];                            //@ cut
}
`,
        java: `
import java.util.*;

class Solution {
  static int widestGap(int[][] tents, int k) {
    int n = tents.length;
    int[] near = new int[n], ropes = new int[n - 1];
    boolean[] tied = new boolean[n];
    Arrays.fill(near, Integer.MAX_VALUE);
    int tent = 0;                                 //@ begin
    for (int round = 0; round < n - 1; round++) {
      tied[tent] = true;
      int next = -1;
      for (int i = 0; i < n; i++) {
        if (tied[i]) continue;
        int dx = tents[i][0] - tents[tent][0], dy = tents[i][1] - tents[tent][1];
        int d = dx * dx + dy * dy;
        if (d < near[i]) near[i] = d;
        if (next < 0 || near[i] < near[next]) next = i;   //@ tie
      }
      ropes[round] = near[next];                  //@ tie
      tent = next;
    }

    Arrays.sort(ropes);                           //@ sort
    return ropes[ropes.length - (k - 1)];         //@ cut
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <vector>
using namespace std;

int widestGap(const vector<vector<int>>& tents, int k) {
  int n = tents.size();
  vector<int> near(n, INT_MAX), ropes;
  vector<bool> tied(n, false);
  int tent = 0;                                   //@ begin
  for (int round = 1; round < n; round++) {
    tied[tent] = true;
    int next = -1;
    for (int i = 0; i < n; i++) {
      if (tied[i]) continue;
      int dx = tents[i][0] - tents[tent][0], dy = tents[i][1] - tents[tent][1];
      int d = dx * dx + dy * dy;
      if (d < near[i]) near[i] = d;
      if (next < 0 || near[i] < near[next]) next = i;   //@ tie
    }
    ropes.push_back(near[next]);                  //@ tie
    tent = next;
  }

  sort(ropes.begin(), ropes.end(), greater<int>());   //@ sort
  return ropes[k - 2];                            //@ cut
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the next distance, even inside of one choir',
      js: `
function widestGap(tents, k) {
  const pairs = [], parent = tents.map((_, i) => i);
  tents.forEach((p, a) => tents.forEach((q, b) => { if (a < b) pairs.push([(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, a, b]); }));
  pairs.sort((x, y) => x[0] - y[0]);
  const top = (x) => (parent[x] === x ? x : top(parent[x]));
  let choirs = tents.length;
  for (const [d, a, b] of pairs) {
    if (choirs === k) return d;
    if (top(a) !== top(b)) { parent[top(a)] = top(b); choirs--; }
  }
}
`,
    },
    {
      name: 'Puts the choirs around tents that are far apart',
      js: `
function widestGap(tents, k) {
  const far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, middle = [0];
  while (middle.length < k) {
    let best = -1, at = 0;
    tents.forEach((t, i) => { const d = Math.min(...middle.map((m) => far(t, tents[m]))); if (d > best) { best = d; at = i; } });
    middle.push(at);
  }
  const choir = tents.map((t) => middle.reduce((a, m) => (far(t, tents[m]) < far(t, tents[a]) ? m : a), middle[0]));
  let gap = Infinity;
  tents.forEach((p, a) => tents.forEach((q, b) => { if (choir[a] !== choir[b]) gap = Math.min(gap, far(p, q)); }));
  return gap;
}
`,
    },
    {
      name: 'Joins one time too often',
      js: `
function widestGap(tents, k) {
  const pairs = [], parent = tents.map((_, i) => i);
  tents.forEach((p, a) => tents.forEach((q, b) => { if (a < b) pairs.push([(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, a, b]); }));
  pairs.sort((x, y) => x[0] - y[0]);
  const top = (x) => (parent[x] === x ? x : top(parent[x]));
  let choirs = tents.length, last = 0;
  for (const [d, a, b] of pairs) {
    if (top(a) === top(b)) continue;
    if (choirs < k) return d;
    parent[top(a)] = top(b);
    choirs--;
    last = d;
  }
  return last;
}
`,
    },
    {
      name: 'Counts every short pair as a join',
      js: `
function widestGap(tents, k) {
  const all = [];
  tents.forEach((p, a) => tents.forEach((q, b) => { if (a < b) all.push((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2); }));
  all.sort((x, y) => x - y);
  return all[tents.length - k];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting pairs inside of a choir', text: 'When `k` choirs are left, the next distance in the sorted list may belong to two tents that sing together already. They do not disturb each other, so such a pair has to be passed over.', wrong: 'Takes the next distance, even inside of one choir', shows: { tents: [[0, 0], [2, 0], [4, 0], [9, 0]], k: 2 } },
    { title: 'Choosing a middle for each choir', text: 'If you pick `k` tents far apart and give each other tent to the nearest of them, a long row of tents is cut somewhere in its middle, at a short distance. Choirs may be long and thin here, only the gap counts.', wrong: 'Puts the choirs around tents that are far apart', shows: { tents: [[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [0, 3]], k: 2 } },
    { title: 'Counting pairs instead of joins', text: 'n - k joins are needed, but not each short pair is a join: three tents close together have three short distances and need only two of them. Count the choirs that are left, not the pairs you have seen.', wrong: 'Counts every short pair as a join', shows: { tents: [[0, 0], [1, 0], [0, 1], [5, 5]], k: 2 } },
    { title: 'Being one step off with k', text: 'With `k` pieces there are `k` - 1 cuts, not `k`. In a list of the ropes from long to short, counted from 0, the gap stands at place `k` - 2.', wrong: 'Joins one time too often', shows: { tents: [[0, 0], [1, 0], [5, 0], [7, 0]], k: 3 } },
  ],
  questions: [
    { q: 'What is single-linkage clustering?', a: 'Clustering means finding groups in data without being told what they are. Single linkage always joins the two groups whose nearest members are closest together, which is what the second method does with the choirs.' },
    { q: 'What does this have to do with a spanning tree?', a: 'The pairs that are joined are the lines Kruskal would take for the cheapest network. He would go on until one group is left. Here you stop `k` - 1 lines earlier.' },
    { q: 'When does this way of grouping give odd results?', a: 'When single points form a bridge between two clumps. Then the clumps are joined into one long group, because only the nearest members count. If you want round groups of similar size, use a method that works with middles, such as k-means.' },
    { q: 'How do I find a good number of groups?', a: 'Look at the sorted lengths of the ropes. Where one is much longer than the next shorter one, cut it and all longer ones. Count these cuts and add 1.' },
  ],
  related: ['connect-points-on-a-map', 'cheapest-network-that-connects-all', 'largest-distance-between-k-places'],
}
