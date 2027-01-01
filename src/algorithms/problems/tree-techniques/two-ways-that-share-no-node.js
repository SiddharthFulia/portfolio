const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const linksOf = (paths) => { const links = range(0, paths.length + 1).map(() => []); for (const [a, b] of paths) { links[a]?.push(b); links[b]?.push(a) } return links }
// A walk from `start` that never goes to `closed` first: who comes before each clearing, and in which order
function walk(links, start = 0, closed = -1) {
  const back = new Map([[start, closed]]), order = [start]
  for (const v of order) for (const w of links[v]) if (w !== back.get(v) && !back.has(w)) { back.set(w, v); order.push(w) }
  return { back, order }
}
// The longest trail in the part around `top` if the path to `closed` is shut, as its lines
function trail(links, top, closed) {
  const inside = new Set(walk(links, top, closed).order), own = links.map((l, v) => (inside.has(v) ? l.filter((w) => inside.has(w)) : []))
  const end = walk(own, top).order.at(-1), { back, order } = walk(own, end), lines = []
  for (let v = order.at(-1); back.get(v) >= 0; v = back.get(v)) lines.push([v, back.get(v)])
  return lines
}
function park(paths) {
  const links = linksOf(paths), { back, order } = walk(links), n = links.length, kids = links.map(() => []), pos = []
  for (const v of order.slice(1)) kids[back.get(v)].push(v)
  let line = 0, deep = 0
  const lay = (v, x) => { deep = Math.max(deep, x); kids[v].forEach((k) => lay(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  lay(0, 0)
  if (deep > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const ends = (lines) => [...new Set(lines.flat())]
  // Both trails on the map, and the shut path between them
  const two = ([a, b]) => { const one = trail(links, a, b), other = trail(links, b, a); return { one, other, state: { tone: { now: one.length ? ends(one) : [a], pair: other.length ? ends(other) : [b] }, paths: { now: one, pair: other, bad: [[a, b]] } } } }
  return { links, back, order, kids, two, map: (state = {}) => ({ nodes: range(0, n), edges: paths.map((p) => [...p]), pos, ...state }) }
}
const MAP = { type: 'graph', label: 'clearings and paths' }
const joined = (n, names, on) => range(1, n).map((i) => (i % 2 ? [names[on(i)], names[i]] : [names[i], names[on(i)]]))

export default {
  rank: 14021,
  title: 'Two ways that share no node',
  also: ['two disjoint paths with the largest product', 'maximum product of two non-intersecting paths in a tree', 'diameter of both parts for every cut'],
  level: 'hard',
  parts: { 'tree-techniques': 'ways-and-weights' },
  tags: ['tree', 'rerooting', 'dynamic programming', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'A red and a blue trail are marked in a park and may not meet anywhere. How many different tickets can there be at most?',

  task: [
    'In a park clearings are joined by paths. `paths` lists them as pairs `[a, b]`, and the clearings are numbered from 0. From each clearing there is exactly one way to every other one, so there is always one clearing more than there are paths.',
    'A red trail and a blue trail are to be marked. A trail is the way from one clearing to another one. The two may have no clearing in common. A trail can also be a single clearing, but then it has no path.',
    'A picture hangs at each path of a trail. Each ticket shows one picture of the red trail and one of the blue trail. So the number of different tickets is the number of red paths times the number of blue paths. Return the largest number you can reach.',
  ],
  call: {
    name: 'mostTickets',
    takes: { paths: { type: 'int[][]', label: 'Paths between clearings', min: 0, max: 99999, least: 1, upTo: 99999, most: 7 } },
    gives: 'long',
    valid({ paths }) {
      const n = paths.length + 1
      if (paths.some((p) => p.length !== 2)) return 'Each path joins two clearings.'
      if (paths.some((p) => p.some((v) => v >= n))) return `With ${many(n - 1, 'path')} there are only the clearings 0 to ${n - 1}.`
      if (walk(linksOf(paths)).order.length < n) return 'The paths form a circle somewhere, or a clearing is not joined to the others.'
      return undefined
    },
  },
  examples: [
    { in: { paths: [[3, 0], [3, 5], [1, 5], [6, 3], [2, 6], [2, 7], [4, 2]] }, out: 6, why: 'The trail 0, 3, 5, 1 has three paths and the trail 7, 2, 4 has two. That makes 3 · 2 = 6 tickets. The longest trail of all has five paths, but next to it there is no room for a second one.' },
    { in: { paths: [[4, 1], [6, 0], [2, 7], [1, 6], [5, 3], [7, 5], [3, 4]] }, out: 9, why: 'All clearings lie in one row. One path in the middle stays free, and three are left on each side of it.' },
    { in: { paths: [[4, 1], [0, 4], [2, 4], [3, 2]] }, out: 2, why: 'One trail is the path between 2 and 3. The other one goes from 0 through 4 to 1.' },
  ],
  limits: [
    { is: '1 to 99,999 paths', so: 'To look at both sides of each path anew takes 10 billion steps.' },
    { is: 'The park may be one long row', so: 'Then the answer goes up to 2,499,900,001. That is too large for a signed 32-bit number.', met: ({ paths }) => { const touched = {}; for (const v of paths.flat()) touched[v] = (touched[v] ?? 0) + 1; return paths.length === 99999 && Object.values(touched).every((c) => c < 3) } },
  ],
  hints: [
    'Take two trails that do not meet. What lies between them, and what happens if you close one path there?',
    'So you need, for each path, the longest trail on both sides of it. For the side below it is enough to go through the tree once from the outside inwards. What does each clearing have to hand on?',
    'The side above a path consists of what lies further up and of the other branches at the same clearing. How do you get the best of all branches but one without looking at all of them again each time?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ paths }) {
      const { map, two } = park(paths), all = [[1, 5], [5, 3], [3, 6], [6, 2], [2, 7]]
      yield { say: 'Eight clearings and seven paths. We look for two trails that do not touch each other.', map: map() }
      yield { say: 'The longest trail has five paths. But only 0 and 4 are left beside it, and no path leads from one to the other.', map: map({ tone: { now: [1, 5, 3, 6, 2, 7], bad: [0, 4] }, paths: { now: all } }) }
      const { state } = two([3, 6])
      yield { say: 'Leave the path between 3 and 6 free. Now there is room for three paths on one side and two on the other.', map: map(state) }
      yield { say: 'Each of the three red pictures goes with each of the two blue ones: 3 · 2 = 6 tickets. Return 6.', map: map({ tone: state.tone, paths: { now: state.paths.now, pair: state.paths.pair } }) }
    },
  },
  hidden: [
    { name: 'Two clearings', in: { paths: [[1, 0]] }, breaks: 'Using the only path for both trails. One trail has it, and for the other one nothing is left: 0.' },
    { name: 'All around one clearing', in: { paths: [[3, 0], [3, 1], [2, 3], [3, 4], [5, 3]] }, breaks: 'Counting the clearings. Every trail with a path goes through clearing 3, so the answer is 0.', catches: ['Takes the longest trail of all for one side'] },
    { name: 'Both trails make a bend', in: { paths: [[0, 1], [0, 2], [0, 3], [3, 4], [3, 5], [6, 4]] }, breaks: 'Looking only for trails that begin at the free path. Here both pass by it: 1, 0, 2 and 5, 3, 4, 6.', catches: ['Cuts the longest trail in two'] },
    { name: 'Two arms of later branches', in: { paths: [[0, 1], [1, 2], [3, 1], [0, 4], [5, 0], [6, 5]] }, breaks: 'Joining only an arm from before with one from after. If the branch of 1 is left out, both arms at clearing 0 come later: 4, 0, 5, 6.', catches: ['Takes the longest trail first'] },
    { name: 'The longest one takes both places', in: { paths: [[6, 2], [2, 0], [0, 4], [4, 1], [2, 3], [5, 4]] }, breaks: 'Marking the longest trail first. It goes through 2, 0 and 4, and beside it only single clearings are left.', catches: ['Takes the longest trail first', 'Cuts the longest trail in two'] },
    { name: 'The other one lies above', in: { paths: [[1, 0], [1, 2], [3, 2], [4, 3], [5, 4], [5, 6]] }, breaks: 'Looking only at what hangs below. From clearing 0 all is one long row, and one of the trails always lies above the free path.', catches: ['Forgets what lies further up'] },
    { name: 'A short one at the end', in: { paths: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [3, 6]] }, breaks: 'Taking the longest trail of all for one side, whatever the other one uses. Every trail with four paths has the middle in it.', catches: ['Takes the longest trail of all for one side'] },
    { name: 'Three hundred by chance', size: 300, make: 'random', breaks: 'Every rule of thumb, in a tree with many branches.', catches: ['Takes the longest trail of all for one side', 'Cuts the longest trail in two', 'Forgets what lies further up'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { paths: r.shuffle(joined(n, names, (i) => i - 1)) } }, want: ({ paths: { length: m } }) => Math.floor((m - 1) / 2) * Math.ceil((m - 1) / 2), breaks: 'Looking at both sides of each path anew. A recursion would go tens of thousands of clearings deep, and the product needs 64 bits.', catches: ['both-sides-of-every-path'] },
    { name: 'Largest size, all around two', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { paths: joined(n, names, (i) => (i === 1 ? 0 : i % 2)) } }, want: () => 4, breaks: 'Putting the best of all other branches together anew for each branch. One clearing has 50,000 of them.', catches: ['both-sides-of-every-path'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { paths: joined(n, names, (i) => r.int(Math.max(0, i - 200), i - 1)) } }, breaks: 'Long trails with many side branches.', catches: ['both-sides-of-every-path'] },
  ],
  random(r, n = r.int(2, 8)) {
    const near = r.chance(0.6), names = r.shuffle(range(0, n))
    return { paths: r.shuffle(joined(n, names, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1))) }
  },
  worst: (n) => ({ paths: joined(n, range(0, n), (i) => i - 1) }),

  approaches: [
    {
      id: 'both-sides-of-every-path',
      name: 'Look at both sides of every path',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n paths you walk through the whole park once. With 100,000 clearings this makes 10 billion steps.',
      idea: [
        'If two trails do not meet, the way from one to the other has at least one path that neither of them uses. Close it. The park falls into two parts, and each trail lies in a part of its own.',
        'So close each path once and look for the longest trail in both parts. Multiply the two lengths and keep the largest product.',
        'The longest trail of a part is found from the outside inwards: for each clearing note the longest arm that leads away from you. Where two arms meet, they form a trail.',
      ],
      right: 'Any two trails without a common clearing are parted by some path, and in this step of the search both are allowed. In each part the longest trail is the best one, because a product never gets smaller if one of its factors grows. And what is found on two sides of a closed path can never meet.',
      use: 'If only a few paths can be the free one, or for a park with some thousand clearings.',
      views: { map: { type: 'graph', label: 'the longest trail on both sides' }, products: { type: 'row', label: 'tickets, for each closed path' } },
      *steps({ paths }) {
        const { map, two } = park(paths), products = []
        let most = 0
        yield { at: 'start', say: `${many(paths.length, 'path')}. Close them one after the other.`, vars: { most }, map: map(), products: { cells: [] } }
        for (const [a, b] of paths) {
          const { one, other, state } = two([a, b]), product = one.length * other.length, better = product > most
          most = Math.max(most, product)
          products.push(product)
          yield { at: ['close', 'most'], say: `Close the path between ${a} and ${b}. The longest trails have ${one.length} and ${many(other.length, 'path')}, that makes ${many(product, 'ticket')}.${better ? ' That is the most so far.' : ''}`, vars: { most }, map: map(state), products: { cells: [...products], tone: { now: [products.length - 1] } } }
        }
        const at = products.indexOf(most)
        yield { at: 'end', say: most ? `The best is ${many(most, 'ticket')}, with the path between ${said(paths[at])} free.` : 'There is never room for two trails. The answer is 0.', vars: { most }, map: map(most ? two(paths[at]).state : {}), products: { cells: [...products], tone: { good: products.flatMap((x, i) => (x === most ? [i] : [])) } } }
        return most
      },
      code: {
        python: `
def most_tickets(paths):
    n = len(paths) + 1
    links = [[] for _ in range(n)]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)

    def longest_trail(top, closed):
        back, order = {top: closed}, [top]
        for v in order:
            for w in links[v]:
                if w != back[v]:
                    back[w] = v
                    order.append(w)
        arm, longest = {v: 0 for v in order}, 0
        for v in reversed(order[1:]):
            p = back[v]
            longest = max(longest, arm[p] + arm[v] + 1)
            arm[p] = max(arm[p], arm[v] + 1)
        return longest

    most = 0                                                       #@ start
    for a, b in paths:
        product = longest_trail(a, b) * longest_trail(b, a)        #@ close
        most = max(most, product)                                  #@ most
    return most                                                    #@ end
`,
        js: `
function mostTickets(paths) {
  const links = Array.from({ length: paths.length + 1 }, () => []);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }

  function longestTrail(top, closed) {
    const back = new Map([[top, closed]]), order = [top];
    for (const v of order) {
      for (const w of links[v]) {
        if (w !== back.get(v)) { back.set(w, v); order.push(w); }
      }
    }
    const arm = new Map(order.map((v) => [v, 0]));
    let longest = 0;
    for (let i = order.length - 1; i > 0; i--) {
      const v = order[i], p = back.get(v);
      longest = Math.max(longest, arm.get(p) + arm.get(v) + 1);
      arm.set(p, Math.max(arm.get(p), arm.get(v) + 1));
    }
    return longest;
  }

  let most = 0;                                                    //@ start
  for (const [a, b] of paths) {
    const product = longestTrail(a, b) * longestTrail(b, a);       //@ close
    most = Math.max(most, product);                                //@ most
  }
  return most;                                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> links;

  static long mostTickets(int[][] paths) {
    int n = paths.length + 1;
    links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : paths) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    long most = 0;                                                 //@ start
    for (int[] p : paths) {
      long product = longestTrail(p[0], p[1]) * longestTrail(p[1], p[0]);    //@ close
      most = Math.max(most, product);                              //@ most
    }
    return most;                                                   //@ end
  }

  static long longestTrail(int top, int closed) {
    int n = links.size(), size = 1, longest = 0;
    int[] back = new int[n], order = new int[n], arm = new int[n];
    back[top] = closed;
    order[0] = top;
    for (int i = 0; i < size; i++) {
      for (int w : links.get(order[i])) {
        if (w != back[order[i]]) { back[w] = order[i]; order[size++] = w; }
      }
    }
    for (int i = size - 1; i > 0; i--) {
      int v = order[i], p = back[v];
      longest = Math.max(longest, arm[p] + arm[v] + 1);
      arm[p] = Math.max(arm[p], arm[v] + 1);
    }
    return longest;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long longestTrail(const vector<vector<int>>& links, int top, int closed) {
  vector<int> back(links.size()), arm(links.size()), order = {top};
  back[top] = closed;
  for (size_t i = 0; i < order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w != back[v]) { back[w] = v; order.push_back(w); }
    }
  }
  int longest = 0;
  for (size_t i = order.size() - 1; i > 0; i--) {
    int v = order[i], p = back[v];
    longest = max(longest, arm[p] + arm[v] + 1);
    arm[p] = max(arm[p], arm[v] + 1);
  }
  return longest;
}

long long mostTickets(const vector<vector<int>>& paths) {
  vector<vector<int>> links(paths.size() + 1);
  for (auto& p : paths) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  long long most = 0;                                              //@ start
  for (auto& p : paths) {
    int a = p[0], b = p[1];
    long long product = longestTrail(links, a, b) * longestTrail(links, b, a);    //@ close
    most = max(most, product);                                     //@ most
  }
  return most;                                                     //@ end
}
`,
      },
    },
    {
      id: 'once-inwards-once-outwards',
      name: 'Once inwards and once outwards',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each path is looked at once on the way inwards and twice on the way outwards. For 100,000 clearings these are less than a million steps.',
      idea: [
        'Hang the park up at clearing 0. On the way from the outside inwards every clearing gets two numbers: `arm`, the longest way down from it, and `best`, the longest trail in the part below it. So for every path the side below is known.',
        'For the side above go outwards again. At a clearing `p` several branches meet, and for each one you need the best of all others. Go through the branches from the front and carry along the longest arm and the longest trail so far. What you have when you come to a branch is the best of those before it. The arm and the trail from further up are there from the beginning.',
        'Then do the same from the back. An arm from the front and one from the back form a trail too.',
      ],
      right: 'Above the path to `w` lie the part above `p`, the other branches and `p` itself. A trail there lies entirely above `p`, or entirely in one branch, or it goes through `p` with two arms. The first two kinds are carried along as trails. For the last one both arms come from the front, both from the back, or one from each side, and all three are compared.',
      use: 'When you need the best of all but one in every node of a tree, and it cannot be undone as a sum can.',
      views: { map: { type: 'graph', label: 'below each: its longest arm' }, table: { type: 'grid', label: 'longest trail on both sides of the path to it' } },
      *steps({ paths }) {
        const { links, back, order, kids, map, two } = park(paths), n = links.length, arm = Array(n).fill(0), best = Array(n).fill(0), up = Array(n).fill(0), out = Array(n).fill(0), below = Array(n).fill(''), above = Array(n).fill(''), product = Array(n).fill('')
        const table = (tone = {}) => ({ rows: [below.slice(1), above.slice(1), product.slice(1)], top: range(1, n), left: ['below', 'above', 'tickets'], tone })
        let most = 0
        yield { at: 'start', say: 'Hang the park up at clearing 0 and begin with the clearings that lie farthest away.', vars: {}, map: map({ tone: { now: [0] }, notes: arm.map(String) }), table: table() }
        for (const v of order.slice(1).reverse()) {
          const p = back.get(v), joins = arm[p] + arm[v] + 1, longer = joins > Math.max(best[p], best[v])
          below[v] = best[v]
          best[p] = Math.max(best[p], best[v], joins)
          arm[p] = Math.max(arm[p], arm[v] + 1)
          yield { at: ['best', 'arm'], say: `${best[v] ? `Below ${v} the longest trail has ${many(best[v], 'path')}` : arm[v] ? '' : `Clearing ${v} is an end, with no path below it`}. Together with the path to ${p}, the longest trail there is now ${best[p]}${longer && joins > arm[v] + 1 ? ', made of two arms' : ''}.`, vars: { v, p }, map: map({ tone: { now: [v], pair: [p] }, paths: { now: [[v, p]] }, notes: arm.map(String) }), table: table({ now: [[0, v - 1]] }) }
        }
        for (const p of order) {
          if (!kids[p].length) continue
          let a = up[p], b = out[p]
          for (const w of kids[p]) { up[w] = a; out[w] = b; b = Math.max(b, best[w], a + arm[w] + 1); a = Math.max(a, arm[w] + 1) }
          a = 0; b = 0
          for (const w of [...kids[p]].reverse()) {
            out[w] = Math.max(out[w], b, up[w] + a); up[w] = Math.max(up[w], a) + 1
            b = Math.max(b, best[w], a + arm[w] + 1); a = Math.max(a, arm[w] + 1)
            above[w] = out[w]; product[w] = best[w] * out[w]; most = Math.max(most, product[w])
          }
          const list = kids[p].map((w, i) => (i ? `without ${w} it has ${out[w]}` : `the longest trail without the branch of ${w} has ${many(out[w], 'path')}`))
          yield { at: ['front', 'join', 'most'], say: `At clearing ${p} ${list.join(', ')}.`, vars: { p, most }, map: map({ tone: { now: [p], pair: kids[p] }, paths: { pair: kids[p].map((w) => [p, w]) }, notes: arm.map(String) }), table: table({ now: kids[p].flatMap((w) => [[1, w - 1], [2, w - 1]]) }) }
        }
        const at = product.indexOf(most, 1)
        yield { at: 'end', say: most ? `The largest product is ${most}, for the path between ${back.get(at)} and ${at}.` : 'Every product is 0. There is no room for two trails.', vars: { most }, map: map(most ? two([at, back.get(at)]).state : {}), table: table({ good: product.flatMap((x, i) => (i && x === most ? [[2, i - 1]] : [])) }) }
        return most
      },
      code: {
        python: `
def most_tickets(paths):
    n = len(paths) + 1
    links = [[] for _ in range(n)]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    back, order = [-1] * n, [0]                                    #@ start
    for v in order:
        for w in links[v]:
            if w != back[v]:
                back[w] = v
                order.append(w)
    arm, best = [0] * n, [0] * n
    for v in reversed(order[1:]):
        p = back[v]
        best[p] = max(best[p], best[v], arm[p] + arm[v] + 1)       #@ best
        arm[p] = max(arm[p], arm[v] + 1)                           #@ arm
    up, out, most = [0] * n, [0] * n, 0
    for p in order:
        below = [w for w in links[p] if w != back[p]]
        a, b = up[p], out[p]
        for w in below:
            up[w], out[w] = a, b                                   #@ front
            b = max(b, best[w], a + arm[w] + 1)
            a = max(a, arm[w] + 1)
        a, b = 0, 0
        for w in reversed(below):
            out[w] = max(out[w], b, up[w] + a)                     #@ join
            up[w] = max(up[w], a) + 1
            most = max(most, best[w] * out[w])                     #@ most
            b = max(b, best[w], a + arm[w] + 1)
            a = max(a, arm[w] + 1)
    return most                                                    #@ end
`,
        js: `
function mostTickets(paths) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  const list = () => new Array(n).fill(0);
  const back = list().fill(-1), order = [0];                       //@ start
  for (const v of order) {
    for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  }
  const arm = list(), best = list(), up = list(), out = list();
  for (let i = n - 1; i > 0; i--) {
    const v = order[i], p = back[v];
    best[p] = Math.max(best[p], best[v], arm[p] + arm[v] + 1);     //@ best
    arm[p] = Math.max(arm[p], arm[v] + 1);                         //@ arm
  }
  let most = 0;
  for (const p of order) {
    const below = links[p].filter((w) => w !== back[p]);
    let a = up[p], b = out[p];
    for (const w of below) {
      up[w] = a;
      out[w] = b;                                                  //@ front
      b = Math.max(b, best[w], a + arm[w] + 1);
      a = Math.max(a, arm[w] + 1);
    }
    a = b = 0;
    for (const w of below.reverse()) {
      out[w] = Math.max(out[w], b, up[w] + a);                     //@ join
      up[w] = Math.max(up[w], a) + 1;
      most = Math.max(most, best[w] * out[w]);                     //@ most
      b = Math.max(b, best[w], a + arm[w] + 1);
      a = Math.max(a, arm[w] + 1);
    }
  }
  return most;                                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long mostTickets(int[][] paths) {
    int n = paths.length + 1, size = 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : paths) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int[] back = new int[n], order = new int[n];
    back[0] = -1;                                                  //@ start
    for (int i = 0; i < n; i++) {
      for (int w : links.get(order[i])) {
        if (w != back[order[i]]) { back[w] = order[i]; order[size++] = w; }
      }
    }
    int[] arm = new int[n], best = new int[n], up = new int[n], out = new int[n];
    for (int i = n - 1; i > 0; i--) {
      int v = order[i], p = back[v];
      best[p] = Math.max(best[p], Math.max(best[v], arm[p] + arm[v] + 1));    //@ best
      arm[p] = Math.max(arm[p], arm[v] + 1);                       //@ arm
    }
    long most = 0;
    for (int p : order) {
      List<Integer> below = links.get(p);
      below.remove(Integer.valueOf(back[p]));
      int a = up[p], b = out[p];
      for (int w : below) {
        up[w] = a;
        out[w] = b;                                                //@ front
        b = Math.max(b, Math.max(best[w], a + arm[w] + 1));
        a = Math.max(a, arm[w] + 1);
      }
      a = 0;
      b = 0;
      for (int i = below.size() - 1; i >= 0; i--) {
        int w = below.get(i);
        out[w] = Math.max(out[w], Math.max(b, up[w] + a));         //@ join
        up[w] = Math.max(up[w], a) + 1;
        most = Math.max(most, (long) best[w] * out[w]);            //@ most
        b = Math.max(b, Math.max(best[w], a + arm[w] + 1));
        a = Math.max(a, arm[w] + 1);
      }
    }
    return most;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostTickets(const vector<vector<int>>& paths) {
  int n = paths.size() + 1;
  vector<vector<int>> links(n);
  for (auto& p : paths) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  vector<int> back(n, -1), order = {0};                            //@ start
  for (int i = 0; i < n; i++) {
    int v = order[i];
    for (int w : links[v]) if (w != back[v]) { back[w] = v; order.push_back(w); }
  }
  vector<int> arm(n), best(n), up(n), out(n);
  for (int i = n - 1; i > 0; i--) {
    int v = order[i], p = back[v];
    best[p] = max({best[p], best[v], arm[p] + arm[v] + 1});        //@ best
    arm[p] = max(arm[p], arm[v] + 1);                              //@ arm
  }
  long long most = 0;
  for (int p : order) {
    vector<int> below;
    for (int w : links[p]) if (w != back[p]) below.push_back(w);
    int a = up[p], b = out[p];
    for (int w : below) {
      up[w] = a;
      out[w] = b;                                                  //@ front
      b = max({b, best[w], a + arm[w] + 1});
      a = max(a, arm[w] + 1);
    }
    a = b = 0;
    reverse(below.begin(), below.end());
    for (int w : below) {
      out[w] = max({out[w], b, up[w] + a});                        //@ join
      up[w] = max(up[w], a) + 1;
      most = max(most, (long long)best[w] * out[w]);               //@ most
      b = max({b, best[w], a + arm[w] + 1});
      a = max(a, arm[w] + 1);
    }
  }
  return most;                                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the longest trail first',
      js: `
function mostTickets(paths) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  const walk = (start) => {
    const back = Array(n).fill(-1), order = [start];
    for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
    return { back, order };
  };
  const { back, order } = walk(walk(0).order[n - 1]), used = new Set();
  for (let v = order[n - 1]; v >= 0; v = back[v]) used.add(v);
  const arm = Array(n).fill(0);
  let second = 0;
  for (const v of order.reverse()) {
    const p = back[v];
    if (p < 0 || used.has(v) || used.has(p)) continue;
    second = Math.max(second, arm[p] + arm[v] + 1);
    arm[p] = Math.max(arm[p], arm[v] + 1);
  }
  return (used.size - 1) * second;
}
`,
    },
    ...[
      ['Cuts the longest trail in two', 'Math.floor((best[0] - 1) / 2) * Math.ceil((best[0] - 1) / 2)'],
      ['Takes the longest trail of all for one side', 'best[w] * best[0]'],
      ['Forgets what lies further up', 'best[w] * out[w]', '0, b = 0'],
    ].map(([name, rule, begin = 'up[p], b = out[p]']) => ({
      name,
      js: `
function mostTickets(paths) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  const zeros = () => Array(n).fill(0), back = zeros().fill(-1), order = [0], arm = zeros(), best = zeros(), up = zeros(), out = zeros();
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  for (const v of order.slice(1).reverse()) {
    const p = back[v];
    best[p] = Math.max(best[p], best[v], arm[p] + arm[v] + 1);
    arm[p] = Math.max(arm[p], arm[v] + 1);
  }
  let most = 0;
  for (const p of order) {
    const below = links[p].filter((w) => w !== back[p]);
    let a = ${begin};
    for (const w of below) { up[w] = a; out[w] = b; b = Math.max(b, best[w], a + arm[w] + 1); a = Math.max(a, arm[w] + 1); }
    a = b = 0;
    for (const w of below.reverse()) {
      out[w] = Math.max(out[w], b, up[w] + a);
      up[w] = Math.max(up[w], a) + 1;
      most = Math.max(most, ${rule});
      b = Math.max(b, best[w], a + arm[w] + 1);
      a = Math.max(a, arm[w] + 1);
    }
  }
  return most;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Marking the longest trail first', text: 'The longest trail usually goes right through the middle and leaves only crumbs. Two trails of medium length give more. So do not fix one of them, but the path between them.', wrong: 'Takes the longest trail first', shows: { paths: [[6, 2], [2, 0], [0, 4], [4, 1], [2, 3], [5, 4]] } },
    { title: 'Counting clearings', text: 'A trail through four clearings has only three paths, and only there do pictures hang. Two single clearings would otherwise already give a ticket.' },
    { title: 'Only arms instead of trails', text: 'The longest trail of a part need not begin where the free path was. It can lie anywhere in the part, also far away from it. With arms alone you only get the longest trail cut in two. That is why each clearing hands on two numbers.', wrong: 'Cuts the longest trail in two', shows: { paths: [[0, 1], [0, 2], [0, 3], [3, 4], [3, 5], [6, 4]] } },
    { title: 'Asking all other branches again', text: 'If one clearing has 50,000 branches and you go through all others for each of them, this alone costs 2.5 billion steps. From the front and from the back each branch is looked at twice only.' },
  ],
  questions: [
    { q: 'What changes if the trails may share a clearing, but no path?', a: 'Then they can also cross at one clearing. So look at each clearing in addition, take its four longest arms and form two trails from them, the longest arm with the shortest one. The largest product is the better one of both cases.' },
    { q: 'Could I look only at the paths of the longest trail?', a: 'Nearly. If a path outside it is closed, one side still has the longest trail of all, and the other side is a branch that hangs on it. So you need the longest trail in each of these branches as well. It works, but there are more cases to get wrong.' },
    { q: 'Does it matter where I hang the tree up?', a: 'No. Each path has the same two sides, whichever clearing is on top. Only which of them is called above and which below changes.' },
    { q: 'And if each path had a length in metres?', a: 'Use the metres instead of 1 where an arm gets longer. Everything else stays, because the longest way on both sides of a path is still all you need.' },
  ],
  related: ['longest-way-in-a-tree-with-lengths', 'height-for-every-root', 'best-order-for-the-phone-chain'],
}
