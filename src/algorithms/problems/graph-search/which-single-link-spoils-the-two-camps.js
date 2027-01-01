const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pair = ([a, b]) => `${a}–${b}`
const FIRST = [[5, 3], [0, 3], [6, 0], [1, 6], [2, 3], [1, 5], [6, 2], [4, 1], [2, 4]]
const PLACES = [[1.7, 0.8], [1.2, 2], [3.7, 0], [1.2, 0], [3.7, 2], [0, 1], [2.6, 1.2]]
const spots = (n, links) => (n === 7 && String(links) === String(FIRST) ? { pos: PLACES } : {})
// The two camps without the link at place `out`: [camp of each mast, the two that clash or null]
function share(n, links, out) {
  const near = range(0, n).map(() => []), camp = Array(n).fill(-1)
  links.forEach(([a, b], i) => { if (i !== out) { near[a].push(b); near[b].push(a) } })
  for (let root = 0; root < n; root++) {
    if (camp[root] >= 0) continue
    camp[root] = 0
    const pile = [root]
    while (pile.length) {
      const x = pile.pop()
      for (const y of near[x]) { if (camp[y] < 0) { camp[y] = 1 - camp[x]; pile.push(y) } else if (camp[y] === camp[x]) return [camp, [x, y]] }
    }
  }
  return [camp, null]
}
// The masts in the order of the walk, around in a ring. Back links run across it and never through a mast.
function around(n, order) {
  const pos = []
  order.forEach((x, k) => { const turn = ((k + 0.5) / n) * 2 * Math.PI; pos[x] = [-1.25 * Math.sin(turn), -Math.cos(turn)] })
  return pos
}
// A ring through all masts, two more links for each, and `odd` links within a camp. The ring keeps every other link harmless.
function network(r, n, odd) {
  const k = n - (n % 2), name = r.shuffle(range(0, n)), links = [], seen = new Set()
  const add = (a, b) => { const key = Math.min(a, b) * n + Math.max(a, b); if (a === b || seen.has(key)) return false; seen.add(key); links.push([name[a], name[b]]); return true }
  for (let i = 0; i < k; i++) add(i, (i + 1) % k)
  if (n > k) add(0, k)
  for (let i = 0; i < n - 2 - odd; i++) { const a = r.int(0, k - 1); add(a, (a + 1 + 2 * r.int(0, (k >> 1) - 1)) % k) }
  const mixed = r.shuffle(links.splice(0))
  for (let i = 0, a = 0; i < odd && a + 2 < k; a++) if (add(a, a + 2)) i++
  const extra = links.splice(0)
  extra.forEach((link, i) => mixed.splice(Math.floor((mixed.length * (i + 1)) / (extra.length + 1)), 0, link))
  return { n, links: mixed }
}
// A long line with arcs over its middle, each of which closes an odd ring
function arcs(n) {
  const links = range(0, n - 1).map((i) => [i, i + 1]), left = Math.max(1, Math.floor(n * 0.4)), seen = new Set()
  for (let t = 0; t <= n; t++) {
    const i = t % left, j = n - 1 - ((n - 1 + i) % 2) - 2 * ((i + 13 * Math.floor(t / left)) % Math.max(1, Math.floor(n / 6)))
    if (j > i + 1 && !seen.has(i * n + j)) { seen.add(i * n + j); links.push([i, j]) }
  }
  return { n, links }
}

const WALK = `
function spoilingLinks(n, links) {
  const near = Array.from({ length: n }, () => []);
  links.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const depth = Array(n).fill(-1), above = Array(n).fill(-1), up = Array(n).fill(-1), at = Array(n).fill(0), marks = Array(n).fill(0), order = [], closers = [];
  for (let root = 0; root < ROOTS; root++) {
    if (depth[root] >= 0) continue;
    depth[root] = 0; order.push(root);
    const path = [root];
    while (path.length) {
      const x = path[path.length - 1];
      if (at[x] === near[x].length) { path.pop(); continue; }
      const [y, i] = near[x][at[x]++];
      if (depth[y] < 0) { depth[y] = depth[x] + 1; above[y] = x; up[y] = i; order.push(y); path.push(y); }
      else if (depth[y] < depth[x] && i !== up[x]) {
        const mark = (depth[x] - depth[y]) % 2 === 0 ? 1 : EVEN;
        if (mark === 1) closers.push(i);
        marks[x] += mark; marks[y] -= mark;
      }
    }
  }
  const odd = closers.length;
  NONE
  const answer = [];
  for (const x of order.reverse()) if (up[x] >= 0) { if (marks[x] === odd) answer.push(up[x]); marks[above[x]] += marks[x]; }
  LAST
  return answer.sort((a, b) => a - b);
}
`
// The best way with one line changed, for the wrong answers
const changed = ({ roots = 'n', even = '-1', none = 'if (odd === 0) return [];', last = 'if (odd === 1) answer.push(closers[0]);' }) => WALK.replace('ROOTS', roots).replace('EVEN', even).replace('NONE', none).replace('LAST', last)

export default {
  rank: 15022,
  title: 'Which single link spoils the two camps',
  known: ['odd cycles', 'bipartite graph'],
  also: ['remove one edge to make the graph bipartite', 'edge on every odd cycle', 'difference on a tree'],
  level: 'very hard',
  sections: ['tree-techniques', 'advanced-graphs'],
  parts: { 'graph-search': 'cycles', 'tree-techniques': 'paths-between-nodes', 'advanced-graphs': 'bridges' },
  tags: ['depth-first search', 'graph', 'tree', 'difference array'],
  topics: ['graph-traversal', 'graphs', 'trees'],
  about: 'Two channels for many radio masts, and it does not work out. Which links are to blame, if taking away a single one is enough?',

  task: [
    'Radio masts, numbered from 0 to `n - 1`, are shared out into two camps: one sends on channel 1, the other on channel 2. The list `links` holds the pairs that hear each other, such as `[2, 5]`. On the same channel they would disturb each other, so the two need different camps.',
    'A link **spoils** the camps if the masts cannot be shared out as things stand, but could be if only this link were gone, for instance because of a hill between the two.',
    'Return the places of all links that spoil the camps, counted from 0 and in ascending order. If sharing out works already, or if taking away one link is never enough, return an empty list. No pair is there twice, and no mast is linked with itself.',
  ],
  call: {
    name: 'spoilingLinks',
    takes: {
      n: { type: 'int', label: 'Masts', min: 1, max: 50000, most: 8 },
      links: { type: 'int[][]', label: 'Pairs that hear each other', min: 0, max: 49999, least: 0, upTo: 100000, most: 11 },
    },
    gives: 'int[]',
    valid({ n, links }) {
      if (links.some((q) => q.length !== 2)) return 'Each link needs two masts, such as [0, 3].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no mast ${far}. With ${n} masts the last one is ${n - 1}.`
      const same = links.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: no mast is linked with itself.`
      if (new Set(links.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < links.length) return 'Each pair may be there only once, [0, 3] and [3, 0] are the same.'
    },
  },
  examples: [
    { in: { n: 7, links: FIRST }, out: [0, 5], why: 'The ring 0, 3, 5, 1, 6 has five masts, so the camps cannot alternate in it. Without 5–3 or without 1–5 they can, and both are on every ring of this kind.' },
    { in: { n: 6, links: [[3, 4], [4, 5], [5, 3], [0, 1], [1, 2], [0, 2]] }, out: [], why: 'Two rings of three masts that do not touch. Whichever link is taken away, one of them is left.' },
    { in: { n: 5, links: [[2, 0], [0, 4], [1, 2], [3, 1], [4, 3], [1, 0]] }, out: [0, 2], why: '0, 1 and 2 make a ring of three. Without 2–0 or without 1–2 only a ring of four is left. Without 1–0 a ring of all five masts is left, so place 5 is missing in the answer.' },
  ],
  limits: [
    { is: '1 to 50,000 masts', so: 'The masts can stand in one long line. A walk in depth goes down 50,000 steps then, too far for functions that call themselves.' },
    { is: '0 to 100,000 links', met: ({ links }) => links.length > 90000, so: 'Taking away each link and trying anew would be 100,000 walks through the whole network.' },
    { is: 'The network may have several parts', met: ({ n, links }) => n > 2 && links.length < n - 1 },
  ],
  hints: [
    'When can the masts not be shared out? Go around a ring and let the camps alternate. For which rings does that fail?',
    'So the link has to lie on every ring with an odd number of links. Is that enough? Take it away from an odd ring and an even ring that share it. What is left of the two, and how many links does it have?',
    'There may be a huge number of rings. Walk through the network in depth: each link outside the tree closes one ring with the tree lines between its ends. It is enough to look at these. How do you count for all tree lines at once on how many of them they lie?',
  ],
  asks: {
    views: { masts: { type: 'graph', label: 'a line: these two hear each other' } },
    *steps({ n, links }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, masts: { nodes: range(0, n), edges: links, pos: PLACES, tone, paths } })
      yield draw('Seven masts. The two ends of each line need different camps, channel 1 and channel 2.')
      yield draw('Go around 0, 3, 5, 1, 6 and let the camps alternate. It is a ring of five, so 6 and 0 clash.', { pair: [0, 5, 6], kept: [3, 1] }, { bad: [[6, 0]] })
      yield draw('Take away 6–0? Then 3, 5, 1, 6 and 2 still make a ring of five. 6–0 does not spoil the camps alone.', { bad: [3, 5, 1, 6, 2] }, { gone: [[6, 0]], bad: [[5, 3], [1, 5], [1, 6], [6, 2], [2, 3]] })
      yield draw('Take away 5–3: now each line has two different ends. So the link at place 0 belongs to the answer.', { pair: [0, 2, 1], kept: [3, 6, 4, 5] }, { gone: [[5, 3]] })
      yield draw('Without 1–5 it works as well, that is place 5. No other link will do. The answer is [0, 5].', { pair: [0, 2, 1, 5], kept: [3, 6, 4] }, { gone: [[1, 5]] })
    },
  },
  hidden: [
    { name: 'One mast', in: { n: 1, links: [] }, breaks: 'Expecting at least one link. Nothing is wrong here, so the list is empty.' },
    { name: 'It works already', in: { n: 5, links: [[3, 1], [0, 3], [4, 2]] }, breaks: 'Naming links although nothing is wrong. With zero odd rings every line lies on “all” of them.', catches: ['Names links although it works'] },
    { name: 'Three in a ring', in: { n: 3, links: [[2, 1], [0, 2], [1, 0]] }, breaks: 'Forgetting the link that closes the ring. Each of the three will do.', catches: ['Forgets the link that closes the ring'] },
    { name: 'A ring of three with a tail', in: { n: 5, links: [[1, 0], [1, 4], [4, 3], [3, 1], [2, 4]] }, breaks: 'Naming links outside the ring. 1–0 and 2–4 lie on no ring at all.' },
    { name: 'Two rings share one link', in: { n: 4, links: [[0, 1], [1, 3], [2, 0], [3, 2], [1, 2]] }, breaks: 'Believing that two odd rings cannot be mended with one link. 1–2 lies on both of them.', catches: ['Takes a whole odd ring'] },
    { name: 'An even ring uses the link too', in: { n: 6, links: [[4, 0], [4, 3], [2, 3], [0, 1], [1, 2], [3, 5], [5, 0]] }, breaks: 'Looking only at the odd rings. 4–0 and 4–3 lie on a ring of five, but on a ring of four as well.', catches: ['Ignores the even rings'] },
    { name: 'Only the link across is left', in: { n: 6, links: [[0, 3], [3, 1], [1, 5], [5, 2], [2, 4], [4, 0], [1, 0]] }, breaks: 'Searching only among the lines of the tree. In a walk 0, 3, 1, 5, 2, 4 the one answer, 1–0, is not among them.', catches: ['Forgets the link that closes the ring', 'Ignores the even rings'] },
    { name: 'The ring is far from mast 0', in: { n: 7, links: [[0, 1], [5, 4], [3, 6], [6, 5], [4, 2], [2, 3]] }, breaks: 'Walking only from mast 0. The part with the odd ring has no link to it.', catches: ['Walks only from mast 0'] },
    { name: 'One odd ring in each part', in: { n: 7, links: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [5, 6]] }, breaks: 'Treating each part by itself. Each could be mended with one link, but both together cannot.', catches: ['Walks only from mast 0', 'Takes a whole odd ring'] },
    { name: 'Two odd rings that touch in one mast', in: { n: 5, links: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] }, breaks: 'Mixing up a shared mast with a shared link. Two rings meet in 2, but have no link in common.', catches: ['Takes a whole odd ring'] },
    { name: 'Largest size, one long odd ring', size: 50000, make: (r, n) => { const k = n % 2 ? n : n - 1, name = r.shuffle(range(0, n)); return { n, links: r.shuffle(range(0, k)).map((i) => [name[i], name[(i + 1) % k]]) } }, want: ({ links }) => range(0, links.length), breaks: 'Taking away each link and trying anew, or a walk that calls itself: the line is 49,999 masts long.', catches: ['every-link', 'Forgets the link that closes the ring'] },
    { name: 'Largest size, one link too many', size: 50000, make: (r, n) => network(r, n, 1), want: ({ links }) => [links.length >> 1], breaks: 'Trying each link. Only one of 100,000 is to blame here, and it stands in the middle of the list.', catches: ['every-link', 'Ignores the even rings'] },
    { name: 'Largest size, two links too many', size: 50000, make: (r, n) => network(r, n, 2), want: () => [], breaks: 'Naming every link that closes an odd ring. With two of them it is not enough to take away one.', catches: ['every-link', 'Names each link that closes an odd ring'] },
    { name: 'Largest size, arcs over the middle', size: 50000, make: (r, n) => arcs(n), want: ({ n, links }) => { let low = 0, high = n; for (let i = n - 1; i < links.length; i++) { low = Math.max(low, links[i][0]); high = Math.min(high, links[i][1]) } return range(low, high) }, breaks: 'Adding 1 to every line below an arc. 50,000 arcs with 30,000 lines each would be over a billion additions.', catches: ['every-link'] },
  ],
  random(r, size) {
    const n = size ?? r.int(3, 7), links = [], seen = new Set(), name = r.shuffle(range(0, n)), camp = r.list(n, () => r.chance(0.5))
    const add = (a, b) => { const key = Math.min(a, b) * n + Math.max(a, b); if (a === b || seen.has(key)) return; seen.add(key); links.push(r.chance(0.5) ? [name[a], name[b]] : [name[b], name[a]]) }
    for (let i = 1; i < n; i++) if (r.chance(0.9)) add(i, r.chance(0.6) ? i - 1 : r.int(0, i - 1))
    for (let i = 0, more = size ? n >> 2 : r.int(0, 4); i < more; i++) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (!size || camp[a] !== camp[b]) add(a, b) }
    return { n, links: r.shuffle(links) }
  },
  worst: (n) => { const k = Math.max(3, n % 2 ? n : n - 1); return { n: Math.max(3, n), links: range(0, k).map((i) => [i, (i + 1) % k]) } },

  approaches: [
    {
      id: 'every-link',
      name: 'Take away each link and try again',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'With m links there are m trials, and each walks over all n masts and m links. 100,000 trials with 250,000 steps each would be 25 billion steps.',
      idea: [
        'Whether the masts can be shared out is quickly tested: put one into the first camp, all that hear it into the second, those that hear these into the first again, and so on. If two in the same camp hear each other, it fails.',
        'Test once with all links. If it works, no link spoils anything and the list is empty.',
        'Else leave out one link after the other and test again. Each link without which it works goes into the answer.',
      ],
      right: 'The camp of the first mast can be chosen freely in every part of the network, and after that each link decides the next camp. Nothing is guessed, so a clash means that no way to share out exists. Each link is tried by itself, which is the question word for word.',
      use: 'For networks with up to about a thousand links, and to check the faster way.',
      views: { masts: { type: 'graph', label: 'blue and violet: the two camps' } },
      *steps({ n, links }) {
        const answer = []
        const colour = ([camp, clash], out) => ({ tone: { bad: clash ?? [], pair: range(0, n).filter((x) => camp[x] === 0 && !clash?.includes(x)), kept: range(0, n).filter((x) => camp[x] === 1 && !clash?.includes(x)) }, paths: { bad: clash ? [clash] : [], gone: out < 0 ? [] : [links[out]] } })
        const draw = (at, say, vars, marks) => ({ at, say, vars, masts: { nodes: range(0, n), ...spots(n, links), edges: links, ...marks } })
        const whole = share(n, links, -1)
        if (!whole[1]) { yield draw(['first', 'none'], 'With all links the masts can be shared out. Nothing spoils the camps, so the list is empty.', {}, colour(whole, -1)); return [] }
        yield draw(['first', 'clash'], `With all links it fails: ${list(whole[1])} hear each other and get the same camp.`, {}, colour(whole, -1))
        let failed = []
        for (let i = 0; i < links.length; i++) {
          const now = share(n, links, i)
          if (now[1]) {
            failed.push(i)
            if (i + 1 < links.length && share(n, links, i + 1)[1]) continue
            yield draw(['try', 'clash'], failed.length > 1 ? `Without ${list(failed.map((k) => pair(links[k])))}, one at a time, it still fails. In the last trial ${list(now[1])} clash.` : `Without ${pair(links[i])} it fails: ${list(now[1])} clash.`, { i }, colour(now, i))
            failed = []
            continue
          }
          answer.push(i)
          yield draw(['try', 'add'], `Without ${pair(links[i])} every line has two different ends. Note its place ${i}, counted from 0.`, { i, answer: [...answer] }, colour(now, i))
        }
        yield draw('end', answer.length ? `All links have been tried. The answer is [${answer.join(', ')}].` : 'All links have been tried, and none is enough. The list is empty.', { answer: [...answer] }, { paths: { good: answer.map((i) => links[i]) } })
        return answer
      },
      code: {
        python: `
def spoiling_links(n, links):
    near = [[] for _ in range(n)]
    for i, (a, b) in enumerate(links):
        near[a].append((b, i))
        near[b].append((a, i))

    def works(without):
        camp = [-1] * n
        for root in range(n):
            if camp[root] >= 0:
                continue
            camp[root], pile = 0, [root]
            while pile:
                mast = pile.pop()
                for other, i in near[mast]:
                    if i == without:
                        continue
                    if camp[other] < 0:
                        camp[other] = 1 - camp[mast]
                        pile.append(other)
                    elif camp[other] == camp[mast]:
                        return False             #@ clash
        return True

    if works(-1):                                #@ first
        return []                                #@ none
    answer = []
    for i in range(len(links)):
        if works(i):                             #@ try
            answer.append(i)                     #@ add
    return answer                                #@ end
`,
        js: `
function spoilingLinks(n, links) {
  const near = Array.from({ length: n }, () => []);
  links.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });

  function works(without) {
    const camp = new Int8Array(n).fill(-1);
    for (let root = 0; root < n; root++) {
      if (camp[root] >= 0) continue;
      camp[root] = 0;
      const pile = [root];
      while (pile.length > 0) {
        const mast = pile.pop();
        for (const [other, i] of near[mast]) {
          if (i === without) continue;
          if (camp[other] < 0) {
            camp[other] = 1 - camp[mast];
            pile.push(other);
          } else if (camp[other] === camp[mast]) {
            return false;                        //@ clash
          }
        }
      }
    }
    return true;
  }

  if (works(-1)) {                               //@ first
    return [];                                   //@ none
  }
  const answer = [];
  for (let i = 0; i < links.length; i++) {
    if (works(i)) {                              //@ try
      answer.push(i);                            //@ add
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;

  static boolean works(int n, int without) {
    int[] camp = new int[n], pile = new int[n];
    Arrays.fill(camp, -1);
    for (int root = 0; root < n; root++) {
      if (camp[root] >= 0) continue;
      int size = 0;
      camp[root] = 0;
      pile[size++] = root;
      while (size > 0) {
        int mast = pile[--size];
        for (int[] link : near.get(mast)) {
          int other = link[0];
          if (link[1] == without) continue;
          if (camp[other] < 0) {
            camp[other] = 1 - camp[mast];
            pile[size++] = other;
          } else if (camp[other] == camp[mast]) {
            return false;                        //@ clash
          }
        }
      }
    }
    return true;
  }

  static int[] spoilingLinks(int n, int[][] links) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int i = 0; i < links.length; i++) {
      near.get(links[i][0]).add(new int[]{links[i][1], i});
      near.get(links[i][1]).add(new int[]{links[i][0], i});
    }
    if (works(n, -1)) {                          //@ first
      return new int[0];                         //@ none
    }
    List<Integer> answer = new ArrayList<>();
    for (int i = 0; i < links.length; i++) {
      if (works(n, i)) {                         //@ try
        answer.add(i);                           //@ add
      }
    }
    return answer.stream().mapToInt(i -> i).toArray();    //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

bool works(const vector<vector<pair<int, int>>>& near, int without) {
  const int n = near.size();
  vector<int> camp(n, -1), pile;
  for (int root = 0; root < n; root++) {
    if (camp[root] >= 0) continue;
    camp[root] = 0;
    pile.push_back(root);
    while (!pile.empty()) {
      const int mast = pile.back();
      pile.pop_back();
      for (const auto& [other, i] : near[mast]) {
        if (i == without) continue;
        if (camp[other] < 0) {
          camp[other] = 1 - camp[mast];
          pile.push_back(other);
        } else if (camp[other] == camp[mast]) {
          return false;                          //@ clash
        }
      }
    }
  }
  return true;
}

vector<int> spoilingLinks(int n, const vector<vector<int>>& links) {
  vector<vector<pair<int, int>>> near(n);
  for (int i = 0; i < (int)links.size(); i++) {
    near[links[i][0]].push_back({links[i][1], i});
    near[links[i][1]].push_back({links[i][0], i});
  }
  if (works(near, -1)) {                         //@ first
    return {};                                   //@ none
  }
  vector<int> answer;
  for (int i = 0; i < (int)links.size(); i++) {
    if (works(near, i)) {                        //@ try
      answer.push_back(i);                       //@ add
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'marks-on-the-tree',
      name: 'Count rings with marks on a tree',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The walk in depth looks at each link from both ends. Each back link sets two marks, and the marks are added up once over the n masts. Sorting the places at the end is small beside that.',
      idea: [
        'The camps fail exactly when a ring has an odd number of links. Walk through the network **in depth**. The links by which you come to a new mast make a tree. Every other link leads from a mast back up to one on the way to it, and closes a ring with the tree lines between the two.',
        'A tree line is an answer if it lies on all odd rings of this kind and on no even one. So let an odd ring count +1 and an even ring −1. Only a line with all the odd and none of the even rings gets as high as the number of odd rings.',
        'To count for all lines at once, write the mark at the lower end of the back link and the opposite one at the upper end. Then add up from the bottom: the sum below a line is its count.',
        'A back link lies on its own ring only. So it is an answer itself if its ring is the single odd one.',
      ],
      right: 'Take a tree line away. Rings without it stay, so none of them may be odd. Two rings that share the line melt into one without it, whose length is the sum of both less twice the shared part: even if both are odd, odd if only one is. So with an even ring on the line, the odd ones would leave an odd ring behind. With odd rings only, all that is left is even.',
      use: 'Whenever a question asks on how many rings or ways each line of a network lies.',
      views: { masts: { type: 'graph', label: 'in the order of the walk · red: odd · blue: even' }, sums: { type: 'grid', look: 'table', label: 'masts in the order of the walk' } },
      *steps({ n, links }) {
        const near = range(0, n).map(() => []), fill = (v) => Array(n).fill(v)
        links.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) })
        const depth = fill(-1), above = fill(-1), up = fill(-1), marks = fill(0), order = [], events = []
        const go = (x) => { order.push(x); events.push(['new', x]); for (const [y, i] of near[x]) if (depth[y] < 0) { depth[y] = depth[x] + 1; above[y] = x; up[y] = i; go(y) } else if (depth[y] < depth[x] && i !== up[x]) events.push(['back', x, y, i]) }
        for (let root = 0; root < n; root++) if (depth[root] < 0) { depth[root] = 0; go(root) }
        const pos = around(n, order), walked = new Set(), closed = { bad: [], pair: [] }, summed = new Set()
        const draw = (at, say, vars, tone = {}, paths = {}) => {
          const tree = order.filter((x) => walked.has(x) && up[x] >= 0), mine = order.map((x, k) => [x, k]).filter(([x]) => walked.has(x))
          return { at, say, vars, masts: { nodes: range(0, n), pos, edges: [...tree.map((x) => (summed.has(x) ? [above[x], x, marks[x]] : [above[x], x])), ...closed.bad, ...closed.pair], tone: { gone: range(0, n).filter((x) => !walked.has(x)), ...tone }, paths: { ...closed, ...paths } }, sums: { top: order.map((x) => x), left: ['depth', 'marks'], rows: [order.map((x) => (walked.has(x) ? depth[x] : null)), order.map((x) => (walked.has(x) ? marks[x] : null))], tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, mine.filter(([x]) => xs.includes(x)).map(([, k]) => [1, k])])) } }
        }
        let odd = 0, last = -1, fresh = []
        const walk = () => (!fresh.length ? '' : walked.size === fresh.length && n > 1 ? `Walk in depth: ${fresh.join(', ')}. ` : `Walk on to ${fresh.join(', ')}. `)
        for (const [what, x, y, i] of events) {
          if (what === 'new') { walked.add(x); fresh.push(x); continue }
          const even = (depth[x] - depth[y]) % 2, size = depth[x] - depth[y] + 1, sign = even ? -1 : 1, from = fresh
          marks[x] += sign; marks[y] -= sign; closed[even ? 'pair' : 'bad'].push([x, y])
          if (!even) { odd++; last = i }
          const intro = walk(); fresh = []
          yield draw([...(from.length ? ['walk'] : []), even ? 'even' : 'odd'], `${intro}${x} hears ${y}, which is on the way to it: a ring of ${size}, ${even ? 'even' : 'odd'}. So ${even ? '−1' : '+1'} at ${x} and ${even ? '+1' : '−1'} at ${y}.`, { odd }, { [even ? 'pair' : 'bad']: [x, y] }, { now: from.filter((z) => up[z] >= 0).map((z) => [above[z], z]) })
        }
        if (fresh.length) yield draw('walk', `${walk()}No link leads back from here.`, { odd }, { now: fresh })
        if (!odd) { yield draw('none', 'No ring is odd, so the masts can be shared out as they are. The list is empty.', { odd }); return [] }
        const answer = []
        for (const x of [...order].reverse()) {
          if (up[x] < 0) continue
          const hit = marks[x] === odd
          summed.add(x)
          if (hit) answer.push(up[x])
          marks[above[x]] += marks[x]
          yield draw(['sum', ...(hit ? ['take'] : [])], `The line ${pair([above[x], x])} has ${String(marks[x]).replace('-', '−')}. ${hit ? 'It lies on all odd rings and on no even one.' : summed.size === 1 ? `An answer needs ${odd}, the number of odd rings.` : `That is not ${odd}.`} ${hit ? `Note place ${up[x]} and add` : 'Add'} the number to ${above[x]}.`, { odd }, { [hit ? 'good' : 'now']: [x], pair: [above[x]] }, { [hit ? 'good' : 'now']: [[above[x], x]] })
        }
        if (odd === 1) { answer.push(last); yield draw('own', `There is one odd ring only. So the link that closes it, ${pair(links[last])}, is an answer too: place ${last}.`, { odd }, { good: links[last] }, { bad: [], good: [links[last]] }) }
        answer.sort((a, b) => a - b)
        yield draw('end', answer.length ? `In ascending order the places are [${answer.join(', ')}].` : `No line lies on all ${odd} odd rings and on no even one. The list is empty.`, { odd }, {}, { good: answer.map((i) => links[i]) })
        return answer
      },
      code: {
        python: `
def spoiling_links(n, links):
    near = [[] for _ in range(n)]
    for i, (a, b) in enumerate(links):
        near[a].append((b, i))
        near[b].append((a, i))
    depth, above, up = [-1] * n, [-1] * n, [-1] * n
    marks, at, order = [0] * n, [0] * n, []
    odd, last = 0, -1
    for root in range(n):
        if depth[root] >= 0:
            continue
        depth[root], path = 0, [root]
        order.append(root)
        while path:
            x = path[-1]
            if at[x] == len(near[x]):
                path.pop()
                continue
            y, i = near[x][at[x]]
            at[x] += 1
            if depth[y] < 0:
                depth[y], above[y], up[y] = depth[x] + 1, x, i
                order.append(y)                  #@ walk
                path.append(y)                   #@ walk
            elif depth[y] < depth[x] and i != up[x]:
                if (depth[x] - depth[y]) % 2 == 0:
                    marks[x] += 1                #@ odd
                    marks[y] -= 1                #@ odd
                    odd, last = odd + 1, i       #@ odd
                else:
                    marks[x] -= 1                #@ even
                    marks[y] += 1                #@ even
    if odd == 0:
        return []                                #@ none
    answer = []
    for x in reversed(order):
        if up[x] >= 0:
            if marks[x] == odd:
                answer.append(up[x])             #@ take
            marks[above[x]] += marks[x]          #@ sum
    if odd == 1:
        answer.append(last)                      #@ own
    return sorted(answer)                        #@ end
`,
        js: `
function spoilingLinks(n, links) {
  const near = Array.from({ length: n }, () => []);
  links.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  const depth = new Int32Array(n).fill(-1), above = new Int32Array(n).fill(-1);
  const up = new Int32Array(n).fill(-1), at = new Int32Array(n);
  const marks = new Int32Array(n), order = [];
  let odd = 0, last = -1;
  for (let root = 0; root < n; root++) {
    if (depth[root] >= 0) continue;
    depth[root] = 0;
    order.push(root);
    const path = [root];
    while (path.length > 0) {
      const x = path[path.length - 1];
      if (at[x] === near[x].length) {
        path.pop();
        continue;
      }
      const [y, i] = near[x][at[x]++];
      if (depth[y] < 0) {
        depth[y] = depth[x] + 1;
        above[y] = x;
        up[y] = i;
        order.push(y);                           //@ walk
        path.push(y);                            //@ walk
      } else if (depth[y] < depth[x] && i !== up[x]) {
        if ((depth[x] - depth[y]) % 2 === 0) {
          marks[x]++;                            //@ odd
          marks[y]--;                            //@ odd
          odd++;                                 //@ odd
          last = i;                              //@ odd
        } else {
          marks[x]--;                            //@ even
          marks[y]++;                            //@ even
        }
      }
    }
  }
  if (odd === 0) {
    return [];                                   //@ none
  }
  const answer = [];
  for (let k = n - 1; k >= 0; k--) {
    const x = order[k];
    if (up[x] < 0) continue;
    if (marks[x] === odd) {
      answer.push(up[x]);                        //@ take
    }
    marks[above[x]] += marks[x];                 //@ sum
  }
  if (odd === 1) {
    answer.push(last);                           //@ own
  }
  return answer.sort((a, b) => a - b);           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] spoilingLinks(int n, int[][] links) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int i = 0; i < links.length; i++) {
      near.get(links[i][0]).add(new int[]{links[i][1], i});
      near.get(links[i][1]).add(new int[]{links[i][0], i});
    }
    int[] depth = new int[n], above = new int[n], up = new int[n];
    int[] marks = new int[n], at = new int[n], order = new int[n], path = new int[n];
    Arrays.fill(depth, -1);
    Arrays.fill(up, -1);
    int count = 0, odd = 0, last = -1;
    for (int root = 0; root < n; root++) {
      if (depth[root] >= 0) continue;
      int size = 0;
      depth[root] = 0;
      order[count++] = root;
      path[size++] = root;
      while (size > 0) {
        int x = path[size - 1];
        if (at[x] == near.get(x).size()) {
          size--;
          continue;
        }
        int[] link = near.get(x).get(at[x]++);
        int y = link[0], i = link[1];
        if (depth[y] < 0) {
          depth[y] = depth[x] + 1;
          above[y] = x;
          up[y] = i;
          order[count++] = y;                    //@ walk
          path[size++] = y;                      //@ walk
        } else if (depth[y] < depth[x] && i != up[x]) {
          if ((depth[x] - depth[y]) % 2 == 0) {
            marks[x]++;                          //@ odd
            marks[y]--;                          //@ odd
            odd++;                               //@ odd
            last = i;                            //@ odd
          } else {
            marks[x]--;                          //@ even
            marks[y]++;                          //@ even
          }
        }
      }
    }
    if (odd == 0) {
      return new int[0];                         //@ none
    }
    List<Integer> answer = new ArrayList<>();
    for (int k = n - 1; k >= 0; k--) {
      int x = order[k];
      if (up[x] < 0) continue;
      if (marks[x] == odd) {
        answer.add(up[x]);                       //@ take
      }
      marks[above[x]] += marks[x];               //@ sum
    }
    if (odd == 1) {
      answer.add(last);                          //@ own
    }
    return answer.stream().mapToInt(i -> i).sorted().toArray();    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> spoilingLinks(int n, const vector<vector<int>>& links) {
  vector<vector<pair<int, int>>> near(n);
  for (int i = 0; i < (int)links.size(); i++) {
    near[links[i][0]].push_back({links[i][1], i});
    near[links[i][1]].push_back({links[i][0], i});
  }
  vector<int> depth(n, -1), above(n, -1), up(n, -1), marks(n, 0), at(n, 0), order;
  int odd = 0, last = -1;
  for (int root = 0; root < n; root++) {
    if (depth[root] >= 0) continue;
    depth[root] = 0;
    order.push_back(root);
    vector<int> path = {root};
    while (!path.empty()) {
      const int x = path.back();
      if (at[x] == (int)near[x].size()) {
        path.pop_back();
        continue;
      }
      const auto [y, i] = near[x][at[x]++];
      if (depth[y] < 0) {
        depth[y] = depth[x] + 1;
        above[y] = x;
        up[y] = i;
        order.push_back(y);                      //@ walk
        path.push_back(y);                       //@ walk
      } else if (depth[y] < depth[x] && i != up[x]) {
        if ((depth[x] - depth[y]) % 2 == 0) {
          marks[x]++;                            //@ odd
          marks[y]--;                            //@ odd
          odd++;                                 //@ odd
          last = i;                              //@ odd
        } else {
          marks[x]--;                            //@ even
          marks[y]++;                            //@ even
        }
      }
    }
  }
  if (odd == 0) {
    return {};                                   //@ none
  }
  vector<int> answer;
  for (int k = n - 1; k >= 0; k--) {
    const int x = order[k];
    if (up[x] < 0) continue;
    if (marks[x] == odd) {
      answer.push_back(up[x]);                   //@ take
    }
    marks[above[x]] += marks[x];                 //@ sum
  }
  if (odd == 1) {
    answer.push_back(last);                      //@ own
  }
  sort(answer.begin(), answer.end());            //@ end
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Ignores the even rings', js: changed({ even: '0' }) },
    { name: 'Forgets the link that closes the ring', js: changed({ last: '' }) },
    { name: 'Names each link that closes an odd ring', js: changed({ last: 'answer.push(...closers);' }) },
    { name: 'Names links although it works', js: changed({ none: '' }) },
    { name: 'Walks only from mast 0', js: changed({ roots: '1' }) },
    { name: 'Takes a whole odd ring', js: changed({ last: 'if (odd === 0) return []; answer.length = 0; let low = links[closers[0]][0], high = links[closers[0]][1]; if (depth[low] < depth[high]) [low, high] = [high, low]; answer.push(closers[0]); while (low !== high) { answer.push(up[low]); low = above[low]; }' }) },
  ],
  mistakes: [
    { title: 'Only the odd rings are counted', text: 'A link on all odd rings can still be the wrong one. If an even ring uses it too, the rest of the two rings makes a new odd one.', wrong: 'Ignores the even rings', shows: { n: 6, links: [[2, 0], [0, 5], [5, 1], [1, 3], [3, 4], [4, 2], [5, 2]] } },
    { title: 'The closing link is left out', text: 'The sums over the tree say nothing about links outside the tree. With a single odd ring, the link that closes it is an answer as well.', wrong: 'Forgets the link that closes the ring', shows: { n: 3, links: [[2, 1], [0, 2], [1, 0]] } },
    { title: 'The network has more than one part', text: 'Begin a new walk at every mast that is still new. But count the odd rings of all parts together, as one link has to settle them all.', wrong: 'Walks only from mast 0', shows: { n: 4, links: [[1, 2], [2, 3], [3, 1]] } },
    { title: 'A walk in rings instead of in depth', text: 'In a walk in rings the links outside the tree also run across, between two branches. Then their ring is not one straight way up, and two marks are not enough. You would need the lowest common mast of both ends as well.' },
  ],
  questions: [
    { q: 'There are many more rings. Why is one for each back link enough?', a: 'Every ring can be put together from these, where a link that is used twice drops out. Dropping out takes away two links at a time, so odd and even add up as with numbers. If all of these rings are even, every ring is.' },
    { q: 'Could I do it with groups that are joined, without a walk?', a: 'Yes, with halves. To test the first half of the links, join all of the second half first, and the other way round, down to one link, and undo the joins on the way back. That takes about m log m joins. Parts that clash already are not split any further.' },
    { q: 'What if I may take away two links?', a: 'Then it gets much harder. Taking away as few links as possible so that two camps work is a question for which nobody knows a quick way in general.' },
    { q: 'How do I find the single masts that spoil the camps?', a: 'A mast takes all its links with it. The marks can be made for masts too, but a mast where the walk branches splits the tree into several parts, and each of them needs its own check.' },
  ],
  related: ['can-the-points-be-split-into-two-camps', 'links-that-hold-the-network-together', 'add-along-many-ways', 'do-the-equations-fit-together', 'shortest-circle-in-a-network'],
}
