const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const gatesOf = (n) => `${n} ${n === 1 ? 'gate' : 'gates'}`
const sheep = (n) => (n === 1 ? '1 sheep' : `${n} sheep`)
// The alp as seen from the barn: who is next on the way home, and how many gates it is
function alp(gates) {
  const n = gates.length + 1, links = range(0, n).map(() => []), home = Array(n).fill(-1), far = Array(n).fill(0), order = [0], met = Array(n).fill(false), kids = range(0, n).map(() => [])
  for (const [a, b] of gates) { links[a]?.push(b); links[b]?.push(a) }
  met[0] = true
  for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; home[w] = v; far[w] = far[v] + 1; kids[v].push(w); order.push(w) }
  return { n, home, far, order, kids, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// Gates from the pasture before each one, with new names for all but the barn and the two sides of a gate in any order
function fenced(r, before) {
  const names = [0, ...r.shuffle(range(1, before.length))]
  return { gates: r.shuffle(range(1, before.length).map((i) => (r.chance(0.5) ? [names[i], names[before[i]]] : [names[before[i]], names[i]]))) }
}
const ALP = { type: 'tree', label: 'the alp, the barn is at pasture 0' }

export default {
  rank: 14010,
  title: 'Sum of the distances to the root',
  also: ['sum of all depths in a tree', 'total path length of a tree', 'internal path length', 'sum of distances from one node to all others'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'tree-techniques': 'distances-and-centroids' },
  tags: ['tree', 'breadth-first search', 'counting'],
  topics: ['trees', 'graph-traversal'],
  about: 'In the evening the sheep go home through many gates, and every gate has a counter. How often do the counters click altogether?',

  task: [
    'An alp is divided into pastures, numbered from 0. The barn stands on pasture 0. Each pair `[a, b]` in `gates` is a gate between two pastures, and sheep can go through it in both directions. From every pasture there is exactly one way to the barn, so there is always one pasture more than there are gates.',
    'One sheep grazes on each pasture. In the evening all of them go home, each on its way without detours. Every gate has a counter that clicks once for each sheep that goes through.',
    'Return how many clicks there are in all. The sheep on pasture 0 is at home already and makes no click.',
  ],
  call: {
    name: 'countClicks',
    takes: { gates: { type: 'int[][]', label: 'Gates between pastures', min: 0, max: 99999, least: 0, upTo: 99999, most: 9 } },
    gives: 'long',
    valid({ gates }) {
      const n = gates.length + 1
      if (gates.some((g) => g.length !== 2)) return 'Each gate joins two pastures.'
      if (gates.some((g) => g.some((v) => v >= n))) return `With ${n - 1} ${n === 2 ? 'gate' : 'gates'} the last pasture is number ${n - 1}.`
      return alp(gates).order.length < n ? 'The gates form a ring somewhere, or a pasture has no way to the barn.' : undefined
    },
  },
  examples: [
    { in: { gates: [[4, 0], [1, 4], [0, 2], [6, 4], [5, 2], [3, 6], [6, 7]] }, out: 14, why: 'Two sheep go through 1 gate, three go through 2 gates, and the two from 3 and 7 go through 3. That makes 2 + 6 + 6 = 14 clicks.' },
    { in: { gates: [[2, 1], [0, 2]] }, out: 3, why: 'From 2 it is one gate, from 1 it is two: first to 2, then to the barn.' },
    { in: { gates: [[0, 2], [2, 3], [1, 2]] }, out: 5, why: 'From 2 it is one gate. The sheep from 1 and 3 both go through it as well, after the gate of their own pasture. That makes 1 + 2 + 2.' },
  ],
  limits: [
    { is: '0 to 99,999 gates', so: 'If all pastures lie in one row, there are almost 5 billion clicks. That does not fit into 32 bits, and following each sheep by itself takes too long.' },
  ],
  hints: [
    'How many clicks does one sheep make? It is the number of gates on its way home.',
    'If you know this number for one pasture, what is it for the pastures right behind it?',
    'So begin at the barn and go outwards. Or look at it from the side of a gate: how many sheep come through it?',
  ],
  asks: {
    views: { tree: ALP },
    *steps({ gates }) {
      const { tree, far } = alp(gates)
      yield { say: 'Eight pastures, seven gates. The barn is at 0, and every line is a gate.', tree: tree() }
      yield { say: 'The sheep from 3 goes through three gates: to 6, to 4 and to the barn. That makes 3 clicks.', tree: tree({ now: [3], good: [6, 4, 0] }) }
      yield { say: 'The sheep from 7 makes 3 clicks as well. It goes through two of the same gates, but each sheep counts.', tree: tree({ now: [7], good: [6, 4, 0] }) }
      yield { say: 'Below each pasture: the clicks of its sheep. 1 + 1 + 2 + 2 + 2 + 3 + 3 = 14.', tree: tree({}, far) }
    },
  },
  hidden: [
    { name: 'No gate at all', in: { gates: [] }, breaks: 'Reading the first gate without looking whether there is one. The only sheep is at home already, so nothing clicks.' },
    { name: 'All in one row', in: { gates: [[0, 1], [1, 2], [2, 3], [3, 4]] }, breaks: 'Counting each gate once. The gate at the barn clicks for all four sheep that come from outside.', catches: ['Counts each gate once'] },
    { name: 'All around the barn', in: { gates: [[0, 1], [0, 2], [3, 0], [0, 4]] }, breaks: 'Adding each distance only once, however many pastures have it. Here four sheep come through one gate each.', catches: ['Counts each distance once'] },
    { name: 'The far end first', in: { gates: [[3, 1], [2, 1], [0, 2]] }, breaks: 'Going through the list once and giving the second pasture 1 more than the first. The list does not begin at the barn.', catches: ['Reads the gates once in their order'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => fenced(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 15), i - 1) : -1))), breaks: 'Every one of these slips once more, with numbers that say nothing about the distance.', catches: ['Counts each gate once', 'Counts each distance once', 'Reads the gates once in their order'] },
    { name: 'Largest size, all in one row', size: 100000, make: (r, n) => fenced(r, range(-1, n - 1)), want: ({ gates }) => (gates.length * (gates.length + 1)) / 2, breaks: 'A sum in 32 bits. It is 4,999,950,000 here, more than twice of what fits.', catches: ['each-sheep-by-itself', 'Keeps the sum in 32 bits'] },
    { name: 'Largest size, many at the far end', size: 100000, make: (r, n) => fenced(r, range(-1, n - 1).map((p) => Math.min(p, n >> 1))), breaks: 'Following each of 50,000 sheep through the same 50,000 gates.', catches: ['each-sheep-by-itself', 'Keeps the sum in 32 bits'] },
    { name: 'Largest size, two long arms', size: 100000, make: (r, n) => fenced(r, range(0, n).map((i) => (i ? Math.max(0, i - 2) : -1))), breaks: 'A function that calls itself from pasture to pasture. Each arm is 50,000 gates long.', catches: ['each-sheep-by-itself', 'Keeps the sum in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => fenced(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 5000), i - 1) : -1))), breaks: 'Searching the whole list of gates again for each pasture. There are 99,999 of them.', catches: ['Counts each gate once'] },
  ],
  random(r, n = r.int(1, 9)) {
    const near = r.chance(0.5)
    return fenced(r, range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)))
  },
  worst: (n) => ({ gates: range(1, n).map((i) => [i - 1, i]) }),

  approaches: [
    {
      id: 'each-sheep-by-itself',
      name: 'Follow each sheep home',
      time: 'O(n²)', space: 'O(n)',
      cost: 'You count every click one by one. With 100,000 pastures in a row that is 5 billion steps.',
      idea: [
        'Walk through the alp once from the barn and note for each pasture which one is next on the way home.',
        'Then take the sheep one after the other. Follow each one along these notes until it is at the barn, and add 1 for every gate.',
      ],
      right: 'There is only one way home from each pasture, and the notes show it step by step. So each sheep goes through exactly its own gates, and every click is counted once.',
      use: 'When nobody is far from home, for example in a flat tree with few steps to the root.',
      views: { tree: ALP },
      *steps({ gates }) {
        const { n, home, tree } = alp(gates)
        let clicks = 0
        yield { at: 'begin', say: 'For each pasture the next one on the way home is known. No sheep has moved yet.', vars: { clicks }, tree: tree() }
        for (let i = 1; i < n; i++) {
          const way = []
          for (let v = i; v > 0; v = home[v]) way.push(home[v])
          clicks += way.length
          yield { at: 'click', say: `The sheep from ${i} comes to ${said(way)}. That makes ${way.length} more, ${clicks} in all.`, vars: { i, clicks }, tree: tree({ now: [i], good: way }) }
        }
        yield { at: 'end', say: `All sheep are at home. The counters have clicked ${clicks} times.`, vars: { clicks }, tree: tree() }
        return clicks
      },
      code: {
        python: `
def count_clicks(gates):
    n = len(gates) + 1
    links = [[] for _ in range(n)]
    for a, b in gates:
        links[a].append(b)
        links[b].append(a)
    home, order = [-1] * n, [0]
    for v in order:
        for w in links[v]:
            if w != home[v]:
                home[w] = v
                order.append(w)
    clicks = 0                                    #@ begin
    for i in range(1, n):
        v = i
        while v > 0:
            v = home[v]
            clicks += 1                           #@ click
    return clicks                                 #@ end
`,
        js: `
function countClicks(gates) {
  const n = gates.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b] of gates) {
    links[a].push(b);
    links[b].push(a);
  }
  const home = Array(n).fill(-1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w !== home[v]) {
        home[w] = v;
        order.push(w);
      }
    }
  }
  let clicks = 0;                                 //@ begin
  for (let i = 1; i < n; i++) {
    for (let v = i; v > 0; v = home[v]) clicks++; //@ click
  }
  return clicks;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countClicks(int[][] gates) {
    int n = gates.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] gate : gates) {
      links.get(gate[0]).add(gate[1]);
      links.get(gate[1]).add(gate[0]);
    }
    int[] home = new int[n], order = new int[n];
    home[0] = -1;
    int met = 1;
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w != home[v]) {
          home[w] = v;
          order[met++] = w;
        }
      }
    }
    long clicks = 0;                              //@ begin
    for (int i = 1; i < n; i++) {
      for (int v = i; v > 0; v = home[v]) clicks++; //@ click
    }
    return clicks;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countClicks(const vector<vector<int>>& gates) {
  int n = gates.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& gate : gates) {
    links[gate[0]].push_back(gate[1]);
    links[gate[1]].push_back(gate[0]);
  }
  vector<int> home(n, -1), order = {0};
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w != home[v]) {
        home[w] = v;
        order.push_back(w);
      }
    }
  }
  long long clicks = 0;                           //@ begin
  for (int i = 1; i < n; i++) {
    for (int v = i; v > 0; v = home[v]) clicks++; //@ click
  }
  return clicks;                                  //@ end
}
`,
      },
    },
    {
      id: 'outwards-from-the-barn',
      name: 'Outwards from the barn',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each pasture is visited once, and each gate is looked at from both sides.',
      idea: [
        'The barn has distance 0. Every pasture right behind a gate is one gate further away than the pasture on this side.',
        'So go outwards from the barn with a line of pastures that wait for their turn. Whenever you find a new one, its distance is the one of the current pasture plus 1. Add it to the sum at once.',
      ],
      right: 'The only way home from a new pasture leads through the one you have come from. So its distance is that one plus 1. There is a way to every pasture, so each is found, and the note where you came from keeps you from going back.',
      use: 'This is the usual way for distances from one point. It gives the distance of each pasture on top of the sum.',
      views: { tree: { type: 'tree', label: 'below each pasture: gates to the barn' } },
      *steps({ gates }) {
        const { n, far, order, kids, tree } = alp(gates), notes = Array(n).fill('')
        let clicks = 0
        notes[0] = 0
        yield { at: 'begin', say: 'Begin at the barn. Its sheep has no gate to go through.', vars: { clicks }, tree: tree({ now: [0] }, [...notes]) }
        for (const v of order) {
          const found = kids[v]
          if (!found.length) continue
          for (const w of found) { notes[w] = far[w]; clicks += far[w] }
          yield { at: 'found', say: `Behind ${v} ${found.length === 1 ? 'is' : 'are'} ${said(found)}, ${gatesOf(far[v] + 1)} from the barn. ${found.length === 1 ? `Add ${far[v] + 1}` : `Add ${found.length} times ${far[v] + 1}`}, that makes ${clicks}.`, vars: { v, clicks }, tree: tree({ now: [v], good: found }, [...notes]) }
        }
        yield { at: 'end', say: `Behind the last ones there is no further gate. ${clicks} clicks.`, vars: { clicks }, tree: tree({}, [...notes]) }
        return clicks
      },
      code: {
        python: `
def count_clicks(gates):
    n = len(gates) + 1
    links = [[] for _ in range(n)]
    for a, b in gates:
        links[a].append(b)
        links[b].append(a)
    home, far, order = [-1] * n, [0] * n, [0]
    clicks = 0                                    #@ begin
    for v in order:
        for w in links[v]:
            if w != home[v]:
                home[w] = v
                far[w] = far[v] + 1
                clicks += far[w]                  #@ found
                order.append(w)
    return clicks                                 #@ end
`,
        js: `
function countClicks(gates) {
  const n = gates.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b] of gates) {
    links[a].push(b);
    links[b].push(a);
  }
  const home = Array(n).fill(-1), far = Array(n).fill(0), order = [0];
  let clicks = 0;                                 //@ begin
  for (const v of order) {
    for (const w of links[v]) {
      if (w !== home[v]) {
        home[w] = v;
        far[w] = far[v] + 1;
        clicks += far[w];                         //@ found
        order.push(w);
      }
    }
  }
  return clicks;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countClicks(int[][] gates) {
    int n = gates.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] gate : gates) {
      links.get(gate[0]).add(gate[1]);
      links.get(gate[1]).add(gate[0]);
    }
    int[] home = new int[n], far = new int[n], order = new int[n];
    home[0] = -1;
    int met = 1;
    long clicks = 0;                              //@ begin
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w != home[v]) {
          home[w] = v;
          far[w] = far[v] + 1;
          clicks += far[w];                       //@ found
          order[met++] = w;
        }
      }
    }
    return clicks;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countClicks(const vector<vector<int>>& gates) {
  int n = gates.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& gate : gates) {
    links[gate[0]].push_back(gate[1]);
    links[gate[1]].push_back(gate[0]);
  }
  vector<int> home(n, -1), far(n, 0), order = {0};
  long long clicks = 0;                           //@ begin
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w != home[v]) {
        home[w] = v;
        far[w] = far[v] + 1;
        clicks += far[w];                         //@ found
        order.push_back(w);
      }
    }
  }
  return clicks;                                  //@ end
}
`,
      },
    },
    {
      id: 'stand-at-each-gate',
      name: 'Stand at each gate and count the sheep',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk outwards, and then each pasture once more on the way back.',
      idea: [
        'Add up the same clicks in another order: not by sheep but by gates. A gate clicks for every sheep that grazes behind it.',
        'So you need the number of sheep behind each gate. Go through the pastures from the farthest to the nearest. Each one has its own sheep and all that have come to it from behind. This group goes through the gate towards the barn, and the gate clicks for each of them.',
      ],
      right: 'A sheep goes through a gate exactly when it grazes behind it. From the farthest pasture to the nearest, a group is complete when its turn comes, because all that lies behind has been handled before. So each gate gets all its clicks at once.',
      use: 'When the gates matter and not the sheep: how often is each line used? With this view you can later move the barn to another pasture and correct the sum in a moment.',
      views: { tree: { type: 'tree', label: 'below each pasture: sheep that are there' } },
      *steps({ gates }) {
        const { n, home, order, tree } = alp(gates), group = Array(n).fill(1)
        let clicks = 0
        yield { at: 'begin', say: 'One sheep on each pasture. Begin with the one that is farthest from the barn.', vars: { clicks }, tree: tree({}, [...group]) }
        for (const v of order.slice(1).reverse()) {
          clicks += group[v]
          group[home[v]] += group[v]
          yield { at: ['click', 'join'], say: `${sheep(group[v])} ${group[v] === 1 ? 'goes' : 'go'} from ${v} to ${home[v]}, and the gate clicks ${group[v] === 1 ? 'once' : `${group[v]} times`}. At ${home[v]} there are ${group[home[v]]} now.`, vars: { v, clicks }, tree: tree({ now: [v], good: [home[v]] }, [...group]) }
        }
        yield { at: 'end', say: `All ${n === 1 ? '' : `${n} `}sheep are in the barn. The gates have clicked ${clicks} times.`, vars: { clicks }, tree: tree({ good: [0] }, [...group]) }
        return clicks
      },
      code: {
        python: `
def count_clicks(gates):
    n = len(gates) + 1
    links = [[] for _ in range(n)]
    for a, b in gates:
        links[a].append(b)
        links[b].append(a)
    home, order = [-1] * n, [0]
    for v in order:
        for w in links[v]:
            if w != home[v]:
                home[w] = v
                order.append(w)
    sheep = [1] * n
    clicks = 0                                    #@ begin
    for v in reversed(order[1:]):
        clicks += sheep[v]                        #@ click
        sheep[home[v]] += sheep[v]                #@ join
    return clicks                                 #@ end
`,
        js: `
function countClicks(gates) {
  const n = gates.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b] of gates) {
    links[a].push(b);
    links[b].push(a);
  }
  const home = Array(n).fill(-1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w !== home[v]) {
        home[w] = v;
        order.push(w);
      }
    }
  }
  const sheep = Array(n).fill(1);
  let clicks = 0;                                 //@ begin
  for (let i = n - 1; i > 0; i--) {
    const v = order[i];
    clicks += sheep[v];                           //@ click
    sheep[home[v]] += sheep[v];                   //@ join
  }
  return clicks;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countClicks(int[][] gates) {
    int n = gates.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] gate : gates) {
      links.get(gate[0]).add(gate[1]);
      links.get(gate[1]).add(gate[0]);
    }
    int[] home = new int[n], order = new int[n], sheep = new int[n];
    home[0] = -1;
    int met = 1;
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w != home[v]) {
          home[w] = v;
          order[met++] = w;
        }
      }
    }
    Arrays.fill(sheep, 1);
    long clicks = 0;                              //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];
      clicks += sheep[v];                         //@ click
      sheep[home[v]] += sheep[v];                 //@ join
    }
    return clicks;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countClicks(const vector<vector<int>>& gates) {
  int n = gates.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& gate : gates) {
    links[gate[0]].push_back(gate[1]);
    links[gate[1]].push_back(gate[0]);
  }
  vector<int> home(n, -1), order = {0}, sheep(n, 1);
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w != home[v]) {
        home[w] = v;
        order.push_back(w);
      }
    }
  }
  long long clicks = 0;                           //@ begin
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];
    clicks += sheep[v];                           //@ click
    sheep[home[v]] += sheep[v];                   //@ join
  }
  return clicks;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts each gate once',
      js: `
function countClicks(gates) {
  return gates.length;
}
`,
    },
    {
      name: 'Reads the gates once in their order',
      js: `
function countClicks(gates) {
  const far = Array(gates.length + 1).fill(0);
  for (const [a, b] of gates) far[b] = far[a] + 1;
  return far.reduce((sum, d) => sum + d, 0);
}
`,
    },
    ...[
      ['Counts each distance once', 'seen.add(far[w]);', '[...seen].reduce((sum, d) => sum + d, 0)'],
      ['Keeps the sum in 32 bits', 'clicks = (clicks + far[w]) | 0;', 'clicks'],
    ].map(([name, add, result]) => ({
      name,
      js: `
function countClicks(gates) {
  const n = gates.length + 1, links = Array.from({ length: n }, () => []), seen = new Set();
  for (const [a, b] of gates) { links[a].push(b); links[b].push(a); }
  const home = Array(n).fill(-1), far = Array(n).fill(0), order = [0];
  let clicks = 0;
  for (const v of order) for (const w of links[v]) if (w !== home[v]) { home[w] = v; far[w] = far[v] + 1; ${add} order.push(w); }
  return ${result};
}
`,
    })),
  ],
  mistakes: [
    { title: 'Counting gates instead of clicks', text: 'A gate near the barn clicks for every sheep that comes from behind it. So it counts as often as sheep go through, not once.', wrong: 'Counts each gate once', shows: { gates: [[0, 1], [1, 2]] } },
    { title: 'Trusting the order of the list', text: 'The gates are listed in no order, and the pasture nearer to the barn can stand on either side of a pair. Write down for each pasture what its neighbours are, and then begin at the barn.', wrong: 'Reads the gates once in their order', shows: { gates: [[1, 2], [0, 1]] } },
    { title: 'A sum that is too large', text: 'No single distance is larger than 99,999. But 100,000 of them together can reach almost 5 billion. In Java and C++ the sum needs 64 bits.' },
    { title: 'Going one pasture deeper with each call', text: 'A function that calls itself for each pasture is short. But in a row of 100,000 pastures it ends with an error, in Python already after about 1,000. A list of pastures that wait for their turn has no such limit.' },
  ],
  questions: [
    { q: 'Why do two so different counts give the same?', a: 'Both count pairs of a sheep and a gate on its way. One adds them up sheep by sheep, the other one gate by gate. The order makes no difference for a sum.' },
    { q: 'What if the barn stood on another pasture?', a: 'Then you can begin anew there. For all pastures at once that would take too long. But if the barn moves through one gate, all sheep behind this gate save one click, and all others make one more. With the number of sheep behind each gate the sum is corrected at once.' },
    { q: 'And if the gates were of different lengths to walk?', a: 'Then add the length instead of 1, when you go outwards. At each gate it would be the number of sheep times the length.' },
  ],
  related: ['sum-of-distances-to-all-nodes', 'size-of-every-subtree', 'fetch-all-marked-things-and-come-home'],
}
