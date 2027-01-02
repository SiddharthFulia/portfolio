const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// Sample 1: a ring of three, a street, a ring of five and one crossing at the edge
const SPOTS = { '6,4;0,7;6,0;5,8;3,8;1,8;6,2;1,7;2,4;0,5': [[2.5, 0.9], [4.4, 0.1], [0, 0.1], [5.3, 2], [0, 1.7], [3.4, 2], [1.2, 0.9], [3.3, 0], [4.4, 1.5]] }
const zone = (crossings, streets) => {
  const pos = SPOTS[streets.map(([a, b]) => `${a},${b}`).join(';')]
  return (tone = {}, paths = {}, notes) => ({ nodes: upTo(crossings), edges: streets.map(([a, b]) => [a, b]), ...(pos ? { pos } : {}), tone, paths, ...(notes ? { notes } : {}) })
}
const ZONE = { type: 'graph', label: 'crossings and streets' }
const COUNTED = { type: 'graph', label: 'small: most with / without this crossing' }

/** One walk in depth through every part: who came from where, and which rings close at which crossing. `ok` is false when a street lies in two rings. */
function survey(crossings, streets) {
  const near = upTo(crossings).map(() => []), parent = Array(crossings).fill(-1), depth = Array(crossings).fill(-1), turn = Array(crossings).fill(0)
  const order = [], ends = upTo(crossings).map(() => []), onRing = Array(crossings).fill(false)
  let ok = true
  for (const [a, b] of streets) { near[a].push(b); near[b].push(a) }
  for (let start = 0; start < crossings; start++) {
    if (depth[start] >= 0) continue
    depth[start] = 0
    order.push(start)
    for (const way = [start]; way.length; ) {
      const x = way.at(-1)
      if (turn[x] === near[x].length) { way.pop(); continue }
      const y = near[x][turn[x]++]
      if (depth[y] < 0) { parent[y] = x; depth[y] = depth[x] + 1; way.push(y); order.push(y) } else if (depth[y] < depth[x] - 1) {
        ends[y].push(x)
        for (let z = x; z !== y; z = parent[z]) { if (onRing[z]) ok = false; onRing[z] = true }
      }
    }
  }
  return { parent, order, ends, onRing, ok }
}
/** A largest choice for small inputs, for the pictures. */
function choice(crossings, streets) {
  let best = []
  for (let code = 0; code < 2 ** crossings; code++) {
    const set = upTo(crossings).filter((x) => (code >> x) & 1)
    if (set.length > best.length && !streets.some(([a, b]) => set.includes(a) && set.includes(b))) best = set
  }
  return best
}
const buskers = (k) => (k === 1 ? '1 busker' : `${k} buskers`)

export default {
  rank: 17034,
  title: 'Buskers who do not disturb each other',
  known: ['maximum independent set on a cactus', 'dynamic programming on a cactus graph'],
  also: ['largest free choice in a network of rings', 'cactus DP', 'independent set with cycles', 'tree DP with rings'],
  level: 'very hard',
  sections: ['dp-advanced', 'tree-techniques'],
  parts: { 'advanced-graphs': 'bridges', 'dp-advanced': 'before-the-large-tables', 'tree-techniques': 'tree-dp' },
  tags: ['dynamic programming', 'depth-first search', 'graph', 'tree'],
  topics: ['graphs', 'trees', 'graph-traversal'],
  about: 'Street musicians stand at the crossings of an old town, and neighbours would disturb each other. How many can play at the same time?',

  task: [
    'The old town has `crossings` crossings, numbered from 0, and `streets[i] = [a, b]` is a street between two different crossings. No two streets join the same two crossings. Not every crossing can be reached from every other one.',
    'A ring is a round trip that uses no street and no crossing twice. In this town **each street belongs to at most one ring**. Two rings can share a crossing, but never a street.',
    'At each crossing one busker can play. If there is a street between two of them, they disturb each other. Return how many buskers can play at the same time at most without that happening.',
  ],
  call: {
    name: 'mostBuskers',
    takes: {
      crossings: { type: 'int', label: 'Crossings', min: 1, max: 50000, most: 9 },
      streets: { type: 'int[][]', label: 'Streets', min: 0, max: 49999, least: 0, upTo: 74997, most: 12 },
    },
    gives: 'int',
    valid({ crossings, streets }) {
      const seen = new Set()
      for (const s of streets) {
        if (s.length !== 2) return 'Each street needs two crossings, such as [0, 3].'
        const [a, b] = s
        if (a >= crossings || b >= crossings) return `There is no crossing ${Math.max(a, b)}. The last one is ${crossings - 1}.`
        if (a === b) return 'A street has to lead to another crossing.'
        const key = Math.min(a, b) * crossings + Math.max(a, b)
        if (seen.has(key)) return `There are two streets between ${a} and ${b}.`
        seen.add(key)
      }
      if (!survey(crossings, streets).ok) return 'Some street belongs to two rings. Here each one may be in one ring at most.'
    },
  },
  examples: [
    { in: { crossings: 9, streets: [[6, 4], [0, 7], [6, 0], [5, 8], [3, 8], [1, 8], [6, 2], [1, 7], [2, 4], [0, 5]] }, out: 4, why: 'For example 1, 3, 4 and 5. In the ring of three only one can play, in the ring of five only two, and one more plays at 3.' },
    { in: { crossings: 3, streets: [[1, 2], [0, 1], [2, 0]] }, out: 1, why: 'A ring of three: everybody is everybody’s neighbour.' },
    { in: { crossings: 5, streets: [[3, 1], [1, 4]] }, out: 4, why: 'Only crossing 1 stays silent. 0 and 2 have no street at all, so nobody disturbs them.' },
  ],
  limits: [
    { is: '1 to 50,000 crossings', so: 'Trying all choices is hopeless. Each crossing and each street may be looked at a few times.' },
    { is: '0 to 74,997 streets, each in at most one ring', so: 'In any town this question has no known quick answer. Here the rings never overlap, and that is what makes it possible.' },
    { is: 'Lines and rings of up to 50,000 crossings', so: 'A walk in depth that calls itself goes 50,000 calls deep. Python and JavaScript stop long before. Keep the way in a list of your own.' },
  ],
  hints: [
    'Without rings the town would be a tree. There each crossing tells its parent two numbers: the most for everything below it if somebody plays here, and the most if nobody does.',
    'A ring breaks this, because its last crossing is a neighbour of its first one as well. Which single crossing of the ring do you have to decide about so that the rest is only a row?',
    'Take the crossing of the ring that the walk in depth met first. Go round once for the case that it is silent and once for the case that somebody plays there, when both ends of the row must be silent. Only this crossing learns the results.',
  ],
  asks: {
    views: { zone: ZONE },
    *steps({ crossings, streets }) {
      const draw = zone(crossings, streets)
      yield { say: 'Nine crossings and ten streets: a ring of three, a ring of five, a street between them and a dead end at 3.', zone: draw({}, { now: [[6, 4], [6, 2], [2, 4]], good: [[0, 7], [1, 7], [1, 8], [5, 8], [0, 5]] }) }
      yield { say: 'If somebody plays at 8, the crossings 1, 3 and 5 have to stay silent.', zone: draw({ now: [8], bad: [1, 3, 5] }, { bad: [[5, 8], [3, 8], [1, 8]] }) }
      yield { say: 'It is better to leave 8 silent. Then 1, 3 and 5 can play, and one more in the ring of three.', zone: draw({ good: [1, 3, 4, 5] }) }
      yield { say: 'That makes 4, and there is no way to get 5. In the ring of five at most two fit, in the ring of three one, and then there is 3.', zone: draw({ good: [1, 3, 4, 5] }) }
    },
  },
  hidden: [
    { name: 'A single crossing', in: { crossings: 1, streets: [] }, breaks: 'Code that takes it for granted that there is a street. One busker can play.' },
    { name: 'No street at all', in: { crossings: 4, streets: [] }, breaks: 'Looking only at the part that can be reached from crossing 0. Here each crossing is a part of its own.', catches: ['Looks only at the first part'] },
    { name: 'A star', in: { crossings: 5, streets: [[2, 0], [2, 1], [2, 3], [4, 2]] }, breaks: 'Playing in the middle because it comes first. The four at the edge are far better.' },
    { name: 'Four in a row', in: { crossings: 6, streets: [[4, 1], [1, 3], [3, 5], [1, 0], [5, 2]] }, breaks: 'Mixing up the two numbers on the way up. If somebody plays here, only the number without a busker may come from below.' },
    { name: 'A ring of five alone', in: { crossings: 5, streets: [[3, 0], [0, 4], [4, 1], [1, 2], [2, 3]] }, breaks: 'Forgetting the street that closes the ring. Along the row three would fit, but the first and the last are neighbours.', catches: ['Forgets the street that closes a ring', 'Takes every other crossing'] },
    { name: 'Two rings at one crossing', in: { crossings: 6, streets: [[2, 4], [0, 4], [3, 0], [5, 1], [3, 1], [0, 5], [0, 2]] }, breaks: 'Always taking the crossing with the fewest neighbours. Crossing 1 has only two, but it blocks 3 and 5.', catches: ['Takes the fewest neighbours first'] },
    { name: 'A ring with things hanging on it', in: { crossings: 7, streets: [[5, 1], [1, 4], [6, 0], [5, 2], [3, 5], [6, 5], [0, 2], [4, 3]] }, breaks: 'Handing up the crossings of a ring one by one as well. Then they count twice.', catches: ['Hands up the crossings of a ring twice', 'Takes the fewest neighbours first'] },
    { name: 'Two parts, one with a ring', in: { crossings: 8, streets: [[7, 2], [2, 5], [5, 7], [0, 6], [6, 3]] }, breaks: 'Stopping after the first part. A ring, a row and two lonely crossings belong to one town.', catches: ['Looks only at the first part', 'Forgets the street that closes a ring'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Opening every ring and trying both cases for each. With thousands of rings that never ends.', catches: ['open-every-ring', 'Takes the fewest neighbours first', 'Hands up the crossings of a ring twice'] },
    { name: 'Largest size, one long line', size: 50000, make: (r, n) => mixed(r, n, upTo(n - 1).map((i) => [i, i + 1])), want: ({ crossings }) => (crossings + 1) >> 1, breaks: 'A walk in depth that calls itself. Here it goes 50,000 calls deep.' },
    { name: 'Largest size, one ring', size: 50000, make: (r, n) => mixed(r, n, upTo(n).map((i) => [i, (i + 1) % n])), want: ({ crossings }) => crossings >> 1, breaks: 'Looking at all the crossings of a ring again for each of them. This ring has 50,000.', catches: ['Hands up the crossings of a ring twice'] },
    { name: 'Largest size, a chain of triangles', size: 50000, make: (r, n) => mixed(r, n, upTo((n - 1) >> 1).flatMap((i) => [[2 * i, 2 * i + 1], [2 * i + 1, 2 * i + 2], [2 * i, 2 * i + 2]])), want: ({ crossings }) => ((crossings - 1) >> 1) + (crossings % 2 ? 0 : 1), breaks: 'Opening every ring and trying both cases. There are as many rings here as the limits allow.', catches: ['open-every-ring', 'Forgets the street that closes a ring'] },
    { name: 'Largest size, rings far down', size: 50000, make: (r, n) => mixed(r, n, garland(n)), breaks: 'Walking up to the start for each ring. Each ring hangs on the one before, 10,000 times.', catches: ['open-every-ring', 'Goes round each ring only once'] },
  ],
  random(r, n) {
    const size = n || r.int(1, 9)
    // The small ones fit into the picture, the large ones have rings of up to twelve
    return mixed(r, size, cactus(r, size, n ? 12 : 5, n ? 200 : 6))
  },
  worst: (n) => ({ crossings: n, streets: garland(n) }),

  approaches: [
    {
      id: 'open-every-ring',
      name: 'Open every ring and try both cases',
      time: 'O(2ʳ · n)', space: 'O(n)',
      growth: false,
      cost: 'r is the number of rings. Each one doubles the number of cases, and each case walks over all n crossings. With 20 rings that is a million walks, and there can be 25,000 rings.',
      idea: [
        'Put the streets in one after the other. If the two ends of a street hang together already, it closes a ring. Leave these streets out, and what remains is a tree, or several.',
        'Of the two ends of a street that was left out, at least one must be silent. So there are two cases for each ring: this end is silent, or that one. Go through all combinations and solve the tree each time.',
        'In the tree, each crossing gets two numbers: the most below it with a busker here, and the most without. Going from the leaves to the root, the parent adds them up.',
      ],
      right: 'In every allowed choice, each closing street has a silent end. So the choice comes up in at least one combination, and there it is allowed in the tree. And what a combination finds never has buskers at both ends of a closing street, so it is allowed in the town as well. The best of all combinations is the answer.',
      use: 'When the town is almost a tree, with up to about 15 rings. It even works if rings share streets.',
      views: { zone: COUNTED },
      *steps({ crossings, streets }) {
        const draw = zone(crossings, streets), leader = upTo(crossings), near = upTo(crossings).map(() => []), closing = []
        const find = (x) => { while (leader[x] !== x) x = leader[x]; return x }
        yield { at: 'begin', say: 'First build a tree: put in one street after the other, and leave out those that close a ring.', zone: draw() }
        for (const [a, b] of streets) {
          if (find(a) === find(b)) {
            closing.push([a, b])
            yield { at: 'close', say: `${a} and ${b} hang together already, so the street between them closes a ring. Leave it out for now.`, zone: draw({ now: [a, b] }, { bad: closing }) }
          } else { leader[find(a)] = find(b); near[a].push(b); near[b].push(a) }
        }
        const parent = Array(crossings).fill(-2), order = []
        for (let start = 0; start < crossings; start++) {
          if (parent[start] !== -2) continue
          parent[start] = -1
          const line = [start]
          for (const x of line) { order.push(x); for (const y of near[x]) if (parent[y] === -2) { parent[y] = x; line.push(y) } }
        }
        let best = 0
        for (let code = 0; code < 2 ** closing.length; code++) {
          const silent = closing.map((s, i) => s[(code >> i) & 1]), takes = Array(crossings).fill(1), skips = Array(crossings).fill(0)
          let total = 0
          for (const x of silent) takes[x] = -crossings
          for (const x of order.toReversed()) {
            const better = Math.max(takes[x], skips[x])
            if (parent[x] < 0) total += better
            else { takes[parent[x]] += skips[x]; skips[parent[x]] += better }
          }
          const more = total > best
          best = Math.max(best, total)
          yield { at: ['case', 'best'], say: `${silent.length ? `Case ${code + 1}: ${list([...new Set(silent)])} ${new Set(silent).size > 1 ? 'stay' : 'stays'} silent.` : 'No ring, so there is only one case.'} The tree has room for ${buskers(total)}${more ? '' : ', which is not better'}.`, vars: { best }, zone: draw({ bad: silent }, { bad: closing }, Object.fromEntries(upTo(crossings).map((x) => [x, `${takes[x] < 0 ? '–' : takes[x]}/${skips[x]}`]))) }
        }
        yield { at: 'end', say: `All cases have been seen. At most ${buskers(best)} can play, for example at ${list(choice(crossings, streets))}.`, vars: { best }, zone: draw({ good: choice(crossings, streets) }) }
        return best
      },
      code: {
        python: `
def most_buskers(crossings, streets):
    leader = list(range(crossings))

    def find(x):
        while leader[x] != x:
            leader[x] = leader[leader[x]]
            x = leader[x]
        return x

    near, closing = [[] for _ in range(crossings)], []
    for a, b in streets:                       #@ begin
        if find(a) == find(b):
            closing.append((a, b))             #@ close
        else:
            leader[find(a)] = find(b)
            near[a].append(b)
            near[b].append(a)

    parent, order = [-2] * crossings, []
    for start in range(crossings):
        if parent[start] != -2:
            continue
        parent[start] = -1
        line = [start]
        for x in line:
            for y in near[x]:
                if parent[y] == -2:
                    parent[y] = x
                    line.append(y)
        order += line
    order.reverse()

    def solve(silent):
        takes, skips, total = [1] * crossings, [0] * crossings, 0
        for x in silent:
            takes[x] = -crossings
        for x in order:
            better = max(takes[x], skips[x])
            if parent[x] < 0:
                total += better
            else:
                takes[parent[x]] += skips[x]
                skips[parent[x]] += better
        return total

    best = 0
    for code in range(2 ** len(closing)):
        silent = [street[code >> i & 1] for i, street in enumerate(closing)]   #@ case
        best = max(best, solve(silent))        #@ best
    return best                                #@ end
`,
        js: `
function mostBuskers(crossings, streets) {
  const leader = Array.from({ length: crossings }, (_, x) => x);
  const find = (x) => {
    while (leader[x] !== x) x = leader[x] = leader[leader[x]];
    return x;
  };

  const near = leader.map(() => []), closing = [];
  for (const [a, b] of streets) {              //@ begin
    if (find(a) === find(b)) {
      closing.push([a, b]);                    //@ close
    } else {
      leader[find(a)] = find(b);
      near[a].push(b);
      near[b].push(a);
    }
  }

  const parent = Array(crossings).fill(-2), order = [];
  for (let start = 0; start < crossings; start++) {
    if (parent[start] !== -2) continue;
    parent[start] = -1;
    const line = [start];
    for (const x of line) {
      order.push(x);
      for (const y of near[x]) {
        if (parent[y] !== -2) continue;
        parent[y] = x;
        line.push(y);
      }
    }
  }

  function solve(silent) {
    const takes = Array(crossings).fill(1), skips = Array(crossings).fill(0);
    let total = 0;
    for (const x of silent) takes[x] = -crossings;
    for (let i = crossings - 1; i >= 0; i--) {
      const x = order[i], better = Math.max(takes[x], skips[x]);
      if (parent[x] < 0) {
        total += better;
      } else {
        takes[parent[x]] += skips[x];
        skips[parent[x]] += better;
      }
    }
    return total;
  }

  let best = 0;
  for (let code = 0; code < 2 ** closing.length; code++) {
    const silent = closing.map((street, i) => street[(code >> i) & 1]);   //@ case
    best = Math.max(best, solve(silent));      //@ best
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] leader, parent, order;

  static int find(int x) {
    while (leader[x] != x) x = leader[x] = leader[leader[x]];
    return x;
  }

  static int solve(List<int[]> closing, long code) {
    int n = parent.length, total = 0;
    int[] takes = new int[n], skips = new int[n];
    Arrays.fill(takes, 1);
    for (int i = 0; i < closing.size(); i++) {
      takes[closing.get(i)[(int) (code >> i & 1)]] = -n;   //@ case
    }
    for (int i = n - 1; i >= 0; i--) {
      int x = order[i], better = Math.max(takes[x], skips[x]);
      if (parent[x] < 0) {
        total += better;
      } else {
        takes[parent[x]] += skips[x];
        skips[parent[x]] += better;
      }
    }
    return total;
  }

  static int mostBuskers(int crossings, int[][] streets) {
    leader = new int[crossings];
    List<List<Integer>> near = new ArrayList<>();
    List<int[]> closing = new ArrayList<>();
    for (int x = 0; x < crossings; x++) {
      leader[x] = x;
      near.add(new ArrayList<>());
    }
    for (int[] s : streets) {                  //@ begin
      if (find(s[0]) == find(s[1])) {
        closing.add(s);                        //@ close
      } else {
        leader[find(s[0])] = find(s[1]);
        near.get(s[0]).add(s[1]);
        near.get(s[1]).add(s[0]);
      }
    }

    parent = new int[crossings];
    order = new int[crossings];
    Arrays.fill(parent, -2);
    int seen = 0, done = 0;
    for (int start = 0; start < crossings; start++) {
      if (parent[start] != -2) continue;
      parent[start] = -1;
      order[seen++] = start;
      while (done < seen) {
        int x = order[done++];
        for (int y : near.get(x)) {
          if (parent[y] != -2) continue;
          parent[y] = x;
          order[seen++] = y;
        }
      }
    }

    int best = 0;
    for (long code = 0; code < 1L << Math.min(62, closing.size()); code++) {
      best = Math.max(best, solve(closing, code));   //@ best
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

struct Town {
  vector<int> leader, parent, order;
  vector<vector<int>> near, closing;

  int find(int x) {
    while (leader[x] != x) x = leader[x] = leader[leader[x]];
    return x;
  }

  int solve(long long code) {
    int n = parent.size(), total = 0;
    vector<int> takes(n, 1), skips(n, 0);
    for (size_t i = 0; i < closing.size(); i++) {
      takes[closing[i][code >> min<size_t>(i, 62) & 1]] = -n;   //@ case
    }
    for (int i = n - 1; i >= 0; i--) {
      int x = order[i], better = max(takes[x], skips[x]);
      if (parent[x] < 0) {
        total += better;
      } else {
        takes[parent[x]] += skips[x];
        skips[parent[x]] += better;
      }
    }
    return total;
  }
};

int mostBuskers(int crossings, const vector<vector<int>>& streets) {
  Town town;
  town.leader.resize(crossings);
  iota(town.leader.begin(), town.leader.end(), 0);
  town.near.resize(crossings);
  for (const auto& s : streets) {              //@ begin
    if (town.find(s[0]) == town.find(s[1])) {
      town.closing.push_back(s);               //@ close
    } else {
      town.leader[town.find(s[0])] = town.find(s[1]);
      town.near[s[0]].push_back(s[1]);
      town.near[s[1]].push_back(s[0]);
    }
  }

  town.parent.assign(crossings, -2);
  for (int start = 0; start < crossings; start++) {
    if (town.parent[start] != -2) continue;
    town.parent[start] = -1;
    town.order.push_back(start);
    for (size_t done = town.order.size() - 1; done < town.order.size(); done++) {
      int x = town.order[done];
      for (int y : town.near[x]) {
        if (town.parent[y] != -2) continue;
        town.parent[y] = x;
        town.order.push_back(y);
      }
    }
  }

  int best = 0;
  for (long long code = 0; code < 1LL << min<size_t>(62, town.closing.size()); code++) {
    best = max(best, town.solve(code));        //@ best
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'twice-round-each-ring',
      name: 'Go twice round each ring, from its highest crossing',
      time: 'O(n)', space: 'O(n)',
      cost: 'The walk in depth looks at each street twice. Afterwards each ring is gone round three times: once to mark it and twice to count. No street is in two rings, so all rings together are not longer than the town.',
      idea: [
        'Walk through the town in depth and remember for each crossing its parent, the one you came from. If you meet a street to somebody further up the way, it closes a ring. The crossing it leads to is the **top** of this ring.',
        'Now go back from the last crossing to the first. Each one has two numbers, with and without a busker, and both already contain everything that hangs below it. If its street to the parent is in no ring, hand both up as in a tree.',
        'A ring is worked off at its top, when all its other crossings are complete. They form a row whose two ends are neighbours of the top. Go along the row once without any condition: that counts if the top is silent. Go along it again with both ends silent: that counts if somebody plays at the top.',
      ],
      right: 'Everything below a crossing touches the rest of the town only there. So the two numbers of a crossing are all that the others have to know. In a ring the same holds for the top: once it is decided, the row falls into place by itself, because a crossing in the row has no neighbours there besides the one before and the one behind it. Each crossing hands up exactly once, either to its parent or through its ring.',
      use: 'For every question about a network of rings that a tree could answer: the shortest way, the best pairs, colours. Open each ring at its top and go round once for each case of the top.',
      views: { zone: COUNTED },
      *steps({ crossings, streets }) {
        const draw = zone(crossings, streets), { parent, order, ends, onRing } = survey(crossings, streets), takes = Array(crossings).fill(1), skips = Array(crossings).fill(0), done = new Set()
        const notes = () => Object.fromEntries(upTo(crossings).map((x) => [x, done.has(x) ? `${takes[x]}/${skips[x]}` : ''])), ring = (end, top) => { const row = []; for (let x = end; x !== top; x = parent[x]) row.push(x); return row }
        const round = (row, top) => [...row, top].map((x, i, all) => [x, all[(i + 1) % all.length]])
        const found = order.flatMap((top) => ends[top].map((end) => ({ row: ring(end, top), top })))
        yield { at: 'walk', say: `Walk in depth, beginning at ${order[0]}. The crossings are met in the order ${order.join(', ')}.`, vars: {}, zone: draw({ now: [order[0]] }, { good: order.filter((x) => parent[x] >= 0).map((x) => [parent[x], x]) }) }
        for (const { row, top } of found) yield { at: 'ring', say: `The street from ${row[0]} to ${top} leads back up the way, so it closes a ring. Its top is ${top}, and the row ${row.join(', ')} hangs on it.`, vars: {}, zone: draw({ now: [top], pair: row }, { now: round(row, top) }) }
        const along = (row, first) => { let [a, b] = [first, skips[row[0]]]; for (const x of row.slice(1)) [a, b] = [takes[x] + b, skips[x] + Math.max(a, b)]; return [a, b] }
        let total = 0
        for (const x of order.toReversed()) {
          for (const end of ends[x]) {
            const row = ring(end, x), free = Math.max(...along(row, takes[end])), tight = along(row, -Infinity)[1], both = row.length > 1 ? `${row[0]} and ${row.at(-1)}` : row[0]
            yield { at: 'first', say: `${x} is the top of the ring with ${list(row)}. If ${x} is silent, the row has no condition: ${buskers(free)} at most.`, vars: {}, zone: draw({ now: [x], pair: row }, { now: round(row, x) }, notes()) }
            skips[x] += free
            takes[x] += tight
            yield { at: 'second', say: `If somebody plays at ${x}, both ${both} must be silent. Then the row has room for ${tight ? buskers(tight) : 'nobody'}. Now ${x} has ${takes[x]} with and ${skips[x]} without.`, vars: {}, zone: draw({ now: [x], bad: [row[0], row.at(-1)] }, { now: round(row, x) }, { ...notes(), [x]: `${takes[x]}/${skips[x]}` }) }
          }
          done.add(x)
          const p = parent[x]
          if (p < 0) {
            total += Math.max(takes[x], skips[x])
            yield { at: 'root', say: `${x} has no parent. The better of its two numbers counts for the whole part: ${Math.max(takes[x], skips[x])}.`, vars: { total }, zone: draw({ now: [x] }, {}, notes()) }
          } else if (!onRing[x]) {
            takes[p] += skips[x]
            skips[p] += Math.max(takes[x], skips[x])
            yield { at: 'up', say: `${x} has ${takes[x]} with and ${skips[x]} without. If ${p} plays, only the ${skips[x]} counts. If not, the better one: ${Math.max(takes[x], skips[x])}.`, vars: {}, zone: draw({ now: [x], pair: [p] }, { good: [[x, p]] }, notes()) }
          }
        }
        yield { at: 'end', say: `At most ${buskers(total)} can play, for example at ${list(choice(crossings, streets))}.`, vars: { total }, zone: draw({ good: choice(crossings, streets) }, {}, notes()) }
        return total
      },
      code: {
        python: `
def most_buskers(crossings, streets):
    near = [[] for _ in range(crossings)]
    for a, b in streets:
        near[a].append(b)
        near[b].append(a)
    parent, depth, turn = [-1] * crossings, [-1] * crossings, [0] * crossings
    order, ends, on_ring = [], [[] for _ in range(crossings)], [False] * crossings

    for start in range(crossings):
        if depth[start] >= 0:
            continue
        depth[start] = 0
        order.append(start)
        way = [start]
        while way:
            x = way[-1]
            if turn[x] == len(near[x]):
                way.pop()
                continue
            y = near[x][turn[x]]               #@ walk
            turn[x] += 1                       #@ walk
            if depth[y] < 0:
                parent[y], depth[y] = x, depth[x] + 1
                order.append(y)
                way.append(y)
            elif depth[y] < depth[x] - 1:
                ends[y].append(x)              #@ ring
                while x != y:
                    on_ring[x] = True          #@ ring
                    x = parent[x]

    takes, skips = [1] * crossings, [0] * crossings

    def along(end, top, a):
        b, x = skips[end], parent[end]
        while x != top:
            a, b = takes[x] + b, skips[x] + max(a, b)
            x = parent[x]
        return a, b

    total = 0
    for x in reversed(order):
        for end in ends[x]:
            free = max(along(end, x, takes[end]))   #@ first
            _, tight = along(end, x, -crossings)   #@ second
            skips[x] += free                   #@ second
            takes[x] += tight                  #@ second
        if parent[x] < 0:
            total += max(takes[x], skips[x])   #@ root
        elif not on_ring[x]:
            takes[parent[x]] += skips[x]       #@ up
            skips[parent[x]] += max(takes[x], skips[x])   #@ up
    return total                               #@ end
`,
        js: `
function mostBuskers(crossings, streets) {
  const near = Array.from({ length: crossings }, () => []);
  for (const [a, b] of streets) {
    near[a].push(b);
    near[b].push(a);
  }
  const parent = Array(crossings).fill(-1), depth = Array(crossings).fill(-1);
  const turn = Array(crossings).fill(0), onRing = Array(crossings).fill(false);
  const order = [], ends = near.map(() => []);

  for (let start = 0; start < crossings; start++) {
    if (depth[start] >= 0) continue;
    depth[start] = 0;
    order.push(start);
    const way = [start];
    while (way.length > 0) {
      let x = way[way.length - 1];
      if (turn[x] === near[x].length) {
        way.pop();
        continue;
      }
      const y = near[x][turn[x]++];            //@ walk
      if (depth[y] < 0) {
        parent[y] = x;
        depth[y] = depth[x] + 1;
        order.push(y);
        way.push(y);
      } else if (depth[y] < depth[x] - 1) {
        ends[y].push(x);                       //@ ring
        for (; x !== y; x = parent[x]) onRing[x] = true;   //@ ring
      }
    }
  }

  const takes = Array(crossings).fill(1), skips = Array(crossings).fill(0);
  function along(end, top, a) {
    let b = skips[end];
    for (let x = parent[end]; x !== top; x = parent[x]) {
      [a, b] = [takes[x] + b, skips[x] + Math.max(a, b)];
    }
    return [a, b];
  }

  let total = 0;
  for (const x of order.reverse()) {
    for (const end of ends[x]) {
      const free = Math.max(...along(end, x, takes[end]));   //@ first
      const [, tight] = along(end, x, -Infinity);   //@ second
      skips[x] += free;                        //@ second
      takes[x] += tight;                       //@ second
    }
    if (parent[x] < 0) {
      total += Math.max(takes[x], skips[x]);   //@ root
    } else if (!onRing[x]) {
      takes[parent[x]] += skips[x];            //@ up
      skips[parent[x]] += Math.max(takes[x], skips[x]);   //@ up
    }
  }
  return total;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent, takes, skips;

  // The row of a ring from its end up to the top: {last one plays, last one is silent}
  static int[] along(int end, int top, int a) {
    int b = skips[end];
    for (int x = parent[end]; x != top; x = parent[x]) {
      int with = takes[x] + b;
      b = skips[x] + Math.max(a, b);
      a = with;
    }
    return new int[] {a, b};
  }

  static int mostBuskers(int crossings, int[][] streets) {
    List<List<Integer>> near = new ArrayList<>(), ends = new ArrayList<>();
    for (int x = 0; x < crossings; x++) {
      near.add(new ArrayList<>());
      ends.add(new ArrayList<>());
    }
    for (int[] street : streets) {
      near.get(street[0]).add(street[1]);
      near.get(street[1]).add(street[0]);
    }
    parent = new int[crossings];
    int[] depth = new int[crossings], turn = new int[crossings];
    int[] order = new int[crossings], way = new int[crossings];
    boolean[] onRing = new boolean[crossings];
    Arrays.fill(parent, -1);
    Arrays.fill(depth, -1);

    int seen = 0;
    for (int start = 0; start < crossings; start++) {
      if (depth[start] >= 0) continue;
      depth[start] = 0;
      order[seen++] = start;
      way[0] = start;
      for (int deep = 1; deep > 0; ) {
        int x = way[deep - 1];
        if (turn[x] == near.get(x).size()) {
          deep--;
          continue;
        }
        int y = near.get(x).get(turn[x]++);    //@ walk
        if (depth[y] < 0) {
          parent[y] = x;
          depth[y] = depth[x] + 1;
          order[seen++] = y;
          way[deep++] = y;
        } else if (depth[y] < depth[x] - 1) {
          ends.get(y).add(x);                  //@ ring
          for (; x != y; x = parent[x]) onRing[x] = true;   //@ ring
        }
      }
    }

    takes = new int[crossings];
    skips = new int[crossings];
    Arrays.fill(takes, 1);
    int total = 0;
    for (int i = crossings - 1; i >= 0; i--) {
      int x = order[i], p = parent[x];
      for (int end : ends.get(x)) {
        int[] free = along(end, x, takes[end]);   //@ first
        int[] tight = along(end, x, -crossings);   //@ second
        skips[x] += Math.max(free[0], free[1]);   //@ second
        takes[x] += tight[1];                  //@ second
      }
      if (p < 0) {
        total += Math.max(takes[x], skips[x]);   //@ root
      } else if (!onRing[x]) {
        takes[p] += skips[x];                  //@ up
        skips[p] += Math.max(takes[x], skips[x]);   //@ up
      }
    }
    return total;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int mostBuskers(int crossings, const vector<vector<int>>& streets) {
  vector<vector<int>> near(crossings), ends(crossings);
  for (const auto& street : streets) {
    near[street[0]].push_back(street[1]);
    near[street[1]].push_back(street[0]);
  }
  vector<int> parent(crossings, -1), depth(crossings, -1), order;
  vector<size_t> turn(crossings, 0);
  vector<bool> onRing(crossings, false);

  for (int start = 0; start < crossings; start++) {
    if (depth[start] >= 0) continue;
    depth[start] = 0;
    order.push_back(start);
    vector<int> way = {start};
    while (!way.empty()) {
      int x = way.back();
      if (turn[x] == near[x].size()) {
        way.pop_back();
        continue;
      }
      int y = near[x][turn[x]++];              //@ walk
      if (depth[y] < 0) {
        parent[y] = x;
        depth[y] = depth[x] + 1;
        order.push_back(y);
        way.push_back(y);
      } else if (depth[y] < depth[x] - 1) {
        ends[y].push_back(x);                  //@ ring
        for (; x != y; x = parent[x]) onRing[x] = true;   //@ ring
      }
    }
  }

  vector<int> takes(crossings, 1), skips(crossings, 0);
  // The row of a ring from its end up to the top: {last one plays, last one is silent}
  auto along = [&](int end, int top, int a) {
    int b = skips[end];
    for (int x = parent[end]; x != top; x = parent[x]) {
      int with = takes[x] + b;
      b = skips[x] + max(a, b);
      a = with;
    }
    return pair<int, int>(a, b);
  };

  int total = 0;
  for (int i = crossings - 1; i >= 0; i--) {
    int x = order[i], p = parent[x];
    for (int end : ends[x]) {
      auto [a, b] = along(end, x, takes[end]);   //@ first
      int tight = along(end, x, -crossings).second;   //@ second
      skips[x] += max(a, b);                   //@ second
      takes[x] += tight;                       //@ second
    }
    if (p < 0) {
      total += max(takes[x], skips[x]);        //@ root
    } else if (!onRing[x]) {
      takes[p] += skips[x];                    //@ up
      skips[p] += max(takes[x], skips[x]);     //@ up
    }
  }
  return total;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets the street that closes a ring', js: roundsWith({ ends: '[]', hand: 'true' }) },
    { name: 'Hands up the crossings of a ring twice', js: roundsWith({ hand: 'true' }) },
    { name: 'Goes round each ring only once', js: roundsWith({ first: '[tight]' }) },
    { name: 'Looks only at the first part', js: roundsWith({ starts: '1' }) },
    { name: 'Takes every other crossing', js: `
function mostBuskers(crossings, streets) {
  const near = Array.from({ length: crossings }, () => []), camp = Array(crossings).fill(-1);
  for (const [a, b] of streets) { near[a].push(b); near[b].push(a); }
  let total = 0;
  for (let start = 0; start < crossings; start++) {
    if (camp[start] >= 0) continue;
    camp[start] = 0;
    const line = [start], count = [0, 0];
    for (const x of line) {
      count[camp[x]]++;
      for (const y of near[x]) if (camp[y] < 0) { camp[y] = 1 - camp[x]; line.push(y); }
    }
    total += Math.max(...count);
  }
  return total;
}
` },
    { name: 'Takes the fewest neighbours first', js: `
function mostBuskers(crossings, streets) {
  const near = Array.from({ length: crossings }, () => []);
  for (const [a, b] of streets) { near[a].push(b); near[b].push(a); }
  const degree = near.map((n) => n.length), gone = Array(crossings).fill(false), lines = [[]];
  const put = (x) => { (lines[degree[x]] ??= []).push(x); };
  for (let x = crossings - 1; x >= 0; x--) put(x);
  let total = 0;
  for (let d = 0; d < lines.length; ) {
    if (!lines[d]?.length) { d++; continue; }
    const x = lines[d].pop();
    if (gone[x] || degree[x] !== d) continue;
    total++;
    const out = [x, ...near[x].filter((y) => !gone[y])];
    for (const y of out) gone[y] = true;
    for (const y of out) for (const z of near[y]) if (!gone[z]) { degree[z]--; put(z); if (degree[z] < d) d = degree[z]; }
  }
  return total;
}
` },
  ],
  mistakes: [
    { title: 'Treating the town as a tree', text: 'A walk in depth gives a parent to everybody, and the numbers look fine. But the last crossing of a ring has a second neighbour further up, and nobody has told it.', wrong: 'Forgets the street that closes a ring', shows: { crossings: 3, streets: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Handing up twice', text: 'The crossings of a ring reach the top through the ring. If they also hand their numbers to their parents, they are counted twice. Mark them, and let them skip the step of the tree.', wrong: 'Hands up the crossings of a ring twice', shows: { crossings: 4, streets: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
    { title: 'One round for both cases', text: 'Only if somebody plays at the top must both ends of the row be silent. If the top is silent, they are free, and the row may have room for one more. So each ring needs two rounds.', wrong: 'Goes round each ring only once', shows: { crossings: 6, streets: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 5], [5, 0]] } },
    { title: 'Fewest neighbours first', text: 'In a tree a leaf can always be taken. In a ring there are no leaves, and a crossing with two neighbours may block two better ones.', wrong: 'Takes the fewest neighbours first', shows: { crossings: 6, streets: [[2, 4], [0, 4], [3, 0], [5, 1], [3, 1], [0, 5], [0, 2]] } },
    { title: 'A walk that calls itself', text: 'One ring through the whole town makes 50,000 calls inside each other. Keep the way in a list, with a number for each crossing that says which street is next.' },
  ],
  questions: [
    { q: 'What is such a network called?', a: 'A cactus. There are two kinds: here no street is in two rings, in the stricter kind no two rings share even a crossing. The method is the same for both.' },
    { q: 'Why does the walk have to go in depth?', a: 'Because then every street that is left over leads from a crossing to one further up on the same way. So a ring is always one piece of the way plus one street. In a walk by distance the two ends could lie in different branches.' },
    { q: 'What if the buskers bring in different sums?', a: 'Begin with the sum of a crossing in place of 1. Everything else stays as it is.' },
    { q: 'How do I find the crossings themselves?', a: 'Go from the first crossing to the last and decide for each one with its parent already decided. In a ring, decide the top first, then walk along the row and compare the same numbers as before.' },
  ],
  related: ['links-that-hold-the-network-together', 'points-that-hold-the-network-together', 'fewest-points-that-touch-all-links', 'is-nobody-in-two-pairs'],
}

// New numbers for the crossings, and the streets in any order and direction
function mixed(r, crossings, streets) {
  const name = r.shuffle(upTo(crossings))
  return { crossings, streets: r.shuffle(streets).map(([a, b]) => (r.int(0, 1) ? [name[a], name[b]] : [name[b], name[a]])) }
}
// A town that grows: at some crossing a street or a whole ring is added. Now and then a new part begins.
function cactus(r, n, longest, alone) {
  const streets = []
  for (let k = 1; k < n; ) {
    const at = r.int(0, k - 1), more = r.int(1, longest - 1)
    if (more < 2 || k + more > n) { if (r.int(1, alone) > 1) streets.push([at, k]); k++; continue }
    for (let i = 0; i < more; i++) streets.push([i ? k + i - 1 : at, k + i])
    streets.push([k + more - 1, at])
    k += more
  }
  return streets
}
// Rings of six, each hung on the one before by a crossing in its middle
function garland(n) {
  const streets = []
  let at = 0
  for (let k = 1; k < n; k += 5) {
    const row = upTo(Math.min(5, n - k)).map((i) => k + i)
    row.forEach((x, i) => streets.push([i ? x - 1 : at, x]))
    if (row.length > 1) streets.push([row.at(-1), at])
    at = row[row.length >> 1]
  }
  return streets
}
// The good way with one thing changed, for the answers that are wrong
function roundsWith({ ends = 'ends[x]', hand = '!onRing[x]', first = 'along(end, x, takes[end])', starts = 'crossings' }) {
  return `
function mostBuskers(crossings, streets) {
  const near = Array.from({ length: crossings }, () => []);
  for (const [a, b] of streets) { near[a].push(b); near[b].push(a); }
  const parent = Array(crossings).fill(-1), depth = Array(crossings).fill(-1), turn = Array(crossings).fill(0), onRing = Array(crossings).fill(false), order = [], ends = near.map(() => []);
  for (let start = 0; start < ${starts}; start++) {
    if (depth[start] >= 0) continue;
    depth[start] = 0; order.push(start);
    const way = [start];
    while (way.length) {
      let x = way[way.length - 1];
      if (turn[x] === near[x].length) { way.pop(); continue; }
      const y = near[x][turn[x]++];
      if (depth[y] < 0) { parent[y] = x; depth[y] = depth[x] + 1; order.push(y); way.push(y); }
      else if (depth[y] < depth[x] - 1) { ends[y].push(x); for (; x !== y; x = parent[x]) onRing[x] = true; }
    }
  }
  const takes = Array(crossings).fill(1), skips = Array(crossings).fill(0);
  const along = (end, top, a) => { let b = skips[end]; for (let x = parent[end]; x !== top; x = parent[x]) [a, b] = [takes[x] + b, skips[x] + Math.max(a, b)]; return [a, b]; };
  let total = 0;
  for (const x of order.reverse()) {
    for (const end of ${ends}) {
      const tight = along(end, x, -Infinity)[1], free = Math.max(...${first});
      skips[x] += free; takes[x] += tight;
    }
    if (parent[x] < 0) total += Math.max(takes[x], skips[x]);
    else if (${hand}) { takes[parent[x]] += skips[x]; skips[parent[x]] += Math.max(takes[x], skips[x]); }
  }
  return total;
}
`
}
