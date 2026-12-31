const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kidsOf = (flows) => { const kids = flows.map(() => []); flows.forEach((p, i) => { if (p >= 0) kids[p].push(i) }); return kids }
// v and all rivers it floats through, down to the sea
const wayFrom = (flows, v) => { const way = [v]; while (flows[v] >= 0) way.push(v = flows[v]); return way }
const meeting = (flows, a, b) => { while (a !== b) { if (a > b) a = flows[a]; else b = flows[b] } return a }
const answerOf = (a, b, m) => (m === a && m === b ? `both corks lie in river ${a} already` : m === a || m === b ? `river ${m} is the one that the other cork floats into` : `river ${m} is where both meet`)

export default {
  rank: 285,
  title: 'Common ancestor for many pairs',
  known: ['lowest common ancestor', 'binary lifting', 'Euler tour'],
  also: ['LCA queries', 'LCA with binary lifting', 'k-th ancestor jump table', 'LCA by range minimum'],
  level: 'medium',
  tags: ['tree', 'lowest common ancestor', 'binary lifting', 'sparse table', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'A large tree stays the same, and many pairs of nodes ask for the first node that lies above both of them.',

  task: [
    'A country has `n` rivers, numbered from 0. River 0 runs into the sea. Every other river `i` flows into the river `flows[i]`, which always has a smaller number. For river 0 the list says -1.',
    'For each pair `[a, b]` in `pairs` somebody drops one cork into river `a` and one into river `b`. Both float towards the sea. Return for every pair the first river that both corks come through. A cork counts as being in the river it was dropped into.',
  ],
  call: {
    name: 'whereTheyMeet',
    takes: {
      flows: { type: 'int[]', label: 'Each river flows into', min: -1, max: 49999, least: 1, upTo: 50000, most: 9 },
      pairs: { type: 'int[][]', label: 'Pairs of rivers', min: 0, max: 49999, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[]',
    valid({ flows, pairs }) {
      if (flows[0] !== -1) return 'River 0 runs into the sea, so its entry is -1.'
      const odd = flows.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `River ${odd} has to flow into a river with a smaller number, from 0 to ${odd - 1}.`
      if (pairs.some((p) => p.length !== 2)) return 'Each pair names two rivers.'
      if (pairs.some((p) => p.some((v) => v >= flows.length))) return `Pairs: the last river is number ${flows.length - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { flows: [-1, 0, 0, 1, 1, 3, 3, 4, 5], pairs: [[8, 7], [6, 8], [5, 3], [8, 2]] }, out: [1, 3, 3, 0], why: 'From 8 the cork floats through 5, 3, 1, 0 and from 7 through 4, 1, 0. River 1 is the first in both rows. River 5 flows into 3, so the pair 5 and 3 meets in 3 itself.' },
    { in: { flows: [-1, 0, 1, 2, 3], pairs: [[4, 1], [2, 2]] }, out: [1, 2], why: 'One long river after the other. Both corks of the second pair fall into the same river, so they are together from the beginning.' },
    { in: { flows: [-1, 0, 1, 1, 2, 3, 4, 5, 0], pairs: [[6, 7], [8, 6], [4, 5]] }, out: [1, 0, 1], why: 'The corks of 6 and 7 are apart for three rivers each and meet in 1. River 8 flows straight into 0, so that pair only meets there.' },
  ],
  limits: [
    { is: '1 to 50,000 rivers', so: 'They may form one long chain. Then a single cork floats through 49,999 others.' },
    { is: '1 to 50,000 pairs', so: 'Following both corks of every pair can take 2.5 billion steps. The rivers never change, so it pays to prepare something.' },
  ],
  hints: [
    'Follow a single pair by hand. Which of the two corks may you always move without floating past the answer?',
    'Prepare for every river where a cork is after 1, 2, 4 and 8 rivers. How do you get the list for 8 from the list for 4?',
    'Bring both corks to the same distance from the sea first. Then try the longest jump: if both land in the same river, what does that tell you, and what if they do not?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the rivers, the sea is at the top' } },
    *steps({ flows }) {
      const cells = range(0, flows.length), kids = kidsOf(flows), draw = (say, tone = {}, at = {}) => ({ say, tree: { cells, kids, root: 0, tone, at } })
      yield draw('Nine rivers. Each flows into the one above it, and river 0 at the top runs into the sea.')
      yield draw('A cork in river 8 floats through 5, 3 and 1 into 0.', { now: [8], pair: [5, 3, 1, 0] }, { a: 8 })
      yield draw('A cork in river 7 floats through 4 and 1 into 0.', { now: [7], pair: [4, 1, 0] }, { b: 7 })
      yield draw('Both come through river 0. But they have been in the same water before that, so 0 is not the answer.', { now: [8, 7], bad: [0] }, { a: 8, b: 7 })
      yield draw('River 1 is the first one that both come through. The answer for 8 and 7 is 1.', { now: [8, 7], pair: [5, 3, 4], good: [1] }, { a: 8, b: 7 })
      yield draw('The pair 5 and 3: river 5 flows into 3, where the other cork lies already. The answer is 3.', { now: [5], good: [3] }, { a: 5, b: 3 })
      yield draw('Every pair gets one number, here 1, 3, 3 and 0. There can be 50,000 pairs for the same rivers.')
    },
  },
  cases: [
    { name: 'A single river', in: { flows: [-1], pairs: [[0, 0]] } },
    { name: 'The same river twice', in: { flows: [-1, 0, 1, 1], pairs: [[3, 3], [2, 2], [0, 0]] } },
    { name: 'One long chain', in: { flows: range(-1, 40), pairs: [[39, 7], [0, 38], [21, 22], [40, 31]] } },
    { name: 'One flows into the other', in: { flows: [-1, 0, 1, 2, 1], pairs: [[3, 1], [1, 3], [0, 4], [2, 3]] } },
    { name: 'Every river flows into river 0', in: { flows: [-1, 0, 0, 0, 0, 0], pairs: [[1, 5], [4, 2], [3, 0]] } },
    { name: 'Two chains that part at the sea', in: { flows: [-1, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8], pairs: [[9, 10], [9, 8], [10, 2]] } },
    { name: 'Same depth, far apart', in: { flows: [-1, 0, 1, 2, 2, 3, 4, 5, 6], pairs: [[7, 8], [5, 6], [5, 8], [7, 4]] } },
    { name: 'All pairs of six rivers', in: { flows: [-1, 0, 1, 1, 0, 4], pairs: range(0, 6).flatMap((a) => range(0, 6).map((b) => [a, b])) } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const small = n === undefined, size = small ? r.int(1, 9) : n, near = r.chance(0.6)
    return {
      flows: r.list(size, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)),
      pairs: r.list(small ? r.int(1, 4) : n, () => [r.int(0, size - 1), r.int(0, size - 1)]),
    }
  },
  worst: (n) => ({ flows: range(0, n).map((i) => (i < 2 ? i - 1 : i - 2 || 0)), pairs: range(0, n).map((i) => [n - 1 - (i % 2), Math.max(0, n - 2 - (i % 3))]) }),

  approaches: [
    {
      id: 'follow-both',
      name: 'Follow the corks, larger number first',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'For q pairs. In a long chain a cork floats through nearly all n rivers, and this is done anew for each pair. Only the two places are kept.',
      idea: [
        'Look at the two rivers `a` and `b`. The one with the larger number moves on into the river it flows into. Then compare again.',
        'As soon as both are the same river, that is the answer. Nothing is prepared.',
      ],
      right: 'A river always flows into a smaller number. So everything that `b` still comes through is `b` or smaller. If `a` is larger than `b`, the second cork can never come through `a`, and leaving it loses nothing. The corks therefore never float past a common river, and the first one they share is where they stop.',
      use: 'For a few pairs, or when the tree is flat. It needs no preparation and no extra memory.',
      views: { tree: { type: 'tree', label: 'the rivers' } },
      *steps({ flows, pairs }) {
        const cells = range(0, flows.length), kids = kidsOf(flows), out = []
        for (let [a, b] of pairs) {
          const [a0, b0] = [a, b], past = new Set()
          const draw = (at, say, tone = {}) => ({ at, say, vars: { a, b }, tree: { cells, kids, root: 0, at: { a, b }, tone: { kept: [...past], now: [a, b], ...tone } } })
          yield draw('pair', `One cork in river ${a}, one in river ${b}. Wanted is the first river that both come through.`)
          for (let n = 0; a !== b; n++) {
            const first = a > b, x = Math.max(a, b), y = Math.min(a, b)
            past.add(x)
            if (first) a = flows[a]; else b = flows[b]
            yield draw(first ? 'float' : 'float-b', n ? `Now ${x} is the larger one. The cork in ${y} never comes to ${x}, so the one in ${x} floats on into ${flows[x]}.` : `${x} is larger than ${y}. The cork in ${y} only comes through smaller numbers, so they cannot meet in ${x}. That one floats on into ${flows[x]}.`)
          }
          out.push(a)
          yield draw('meet', `Both are in river ${a} now. The answer for ${a0} and ${b0} is ${a}.`, { good: [a] })
        }
        return out
      },
      code: {
        python: `
def where_they_meet(flows, pairs):
    out = []
    for a, b in pairs:       #@ pair
        while a != b:
            if a > b:
                a = flows[a]  #@ float
            else:
                b = flows[b] #@ float-b
        out.append(a)        #@ meet
    return out
`,
        js: `
function whereTheyMeet(flows, pairs) {
  const out = [];
  for (let [a, b] of pairs) {   //@ pair
    while (a !== b) {
      if (a > b) a = flows[a];  //@ float
      else b = flows[b];        //@ float-b
    }
    out.push(a);                //@ meet
  }
  return out;
}
`,
        java: `
class Solution {
  static int[] whereTheyMeet(int[] flows, int[][] pairs) {
    int[] out = new int[pairs.length];
    for (int i = 0; i < pairs.length; i++) {
      int a = pairs[i][0], b = pairs[i][1];  //@ pair
      while (a != b) {
        if (a > b) a = flows[a];             //@ float
        else b = flows[b];                   //@ float-b
      }
      out[i] = a;                            //@ meet
    }
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whereTheyMeet(const vector<int>& flows, const vector<vector<int>>& pairs) {
  vector<int> out;
  for (const vector<int>& pair : pairs) {
    int a = pair[0], b = pair[1];  //@ pair
    while (a != b) {
      if (a > b) a = flows[a];     //@ float
      else b = flows[b];           //@ float-b
    }
    out.push_back(a);              //@ meet
  }
  return out;
}
`,
      },
    },
    {
      id: 'jumps-of-doubling-length',
      name: 'Prepare jumps over 1, 2, 4, 8 rivers',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'Each list of jumps has n entries, and 16 lists reach over 50,000 rivers. A pair tries every jump at most twice.',
      idea: [
        'Prepare a table: row 1 says where a cork is after 1 river, row 2 after 2 rivers, row 4 after 4. Each row comes out of the one before, because four rivers are two rivers and then two again.',
        'For a pair, first bring the cork that is further from the sea to the distance of the other one. The difference is put together from jumps, 5 for example from 4 and 1.',
        'Then try the jumps from the longest to the shortest. If both corks would land in the same river, they may have met before it, so do not jump. If they land in different rivers, they have not met yet, so jump.',
      ],
      right: 'Two corks at the same distance from the sea stay together once they have met. So “different” at a landing place means that the meeting place is still ahead, and jumping is safe. “The same” means it lies there or before, and a shorter jump finds out. After the jump over 1 river the corks are in different rivers that both flow straight into the answer.',
      use: 'The usual choice. The same table also answers which river comes k places later, and it can carry the longest line or the smallest value of each jump.',
      views: { tree: { type: 'tree', label: 'the rivers, below each its distance to the sea' }, up: { type: 'grid', label: 'river after a jump over 1, 2, 4 rivers' } },
      *steps({ flows, pairs }) {
        const n = flows.length, cells = range(0, n), kids = kidsOf(flows), depth = Array(n).fill(0), out = []
        for (let i = 1; i < n; i++) depth[i] = depth[flows[i]] + 1
        const high = Math.max(...depth), up = [[0, ...flows.slice(1)]]
        const grid = (tone = {}) => ({ rows: up, left: up.map((_, j) => 2 ** j), top: cells, tone })
        const tree = (tone = {}) => ({ cells, kids, root: 0, notes: depth, tone })
        yield { at: 'depth', say: `Two corks can only be moved together when they are equally far from the sea. So count the rivers on the way to it, ${high} at most.`, tree: tree() }
        yield { at: 'one', say: 'Prepare long jumps, so that nobody has to go river by river. Row 1 says where a cork is after 1 river: the given list. In river 0 it stays.', up: grid({ good: cells.map((i) => [0, i]) }) }
        while (2 ** up.length <= high) {
          const last = up[up.length - 1], half = 2 ** (up.length - 1), v = n - 1
          up.push(last.map((x) => last[x]))
          yield { at: 'twice', say: `Row ${2 * half}: ${half} and then ${half} again. From ${v} a jump over ${half} leads to ${last[v]}, and from there another one to ${last[last[v]]}.`, tree: tree({ now: [v], pair: [last[v]], good: [last[last[v]]] }), up: grid({ now: [[up.length - 2, v]], pair: [[up.length - 2, last[v]]], good: [[up.length - 1, v]] }) }
        }
        for (let [a, b] of pairs) {
          const [a0, b0] = [a, b]
          const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars: { a, b, ...vars }, tree: tree({ now: [a, b], ...tone }), up: grid(marks) })
          yield draw('pair', a === b ? `Both corks are in river ${a}.` : `River ${a} is ${depth[a]} from the sea, river ${b} is ${depth[b]}. ${depth[a] === depth[b] ? 'That is the same distance.' : 'The further one has to catch up first.'}`)
          const turned = depth[a] < depth[b]
          if (turned) [a, b] = [b, a]
          const rest = depth[a] - depth[b]
          let first = true
          for (let j = 0; j < up.length; j++) {
            if (!((rest >> j) & 1)) continue
            const from = a
            a = up[j][a]
            yield draw(first && turned ? ['turn', 'level'] : 'level', `${first ? `${turned ? 'a and b change places, so that a is the further one. ' : ''}They differ` : 'At first they differed'} by ${rest}, so a jump over ${2 ** j} is part of it. The cork in ${from} goes to ${a}.`, { kept: [from] }, { now: [[j, from]] }, { jump: 2 ** j })
            first = false
          }
          if (a !== b) {
            for (let j = up.length - 1; j >= 0; j--) {
              const [x, y] = [up[j][a], up[j][b]], marks = { [x === y ? 'bad' : 'now']: [[j, a], [j, b]] }
              if (x === y) { yield draw('stay', `Jump over ${2 ** j}: both would land in ${x}. So they meet in ${x} or before it, and the jump may be too far. Nobody jumps.`, { bad: [x] }, marks, { jump: 2 ** j }); continue }
              const [p, q] = [a, b]
              ;[a, b] = [x, y]
              yield draw('both', `Jump over ${2 ** j}: from ${p} to ${x}, from ${q} to ${y}. Two different rivers, so the meeting place is still ahead. Both jump.`, { kept: [p, q] }, marks, { jump: 2 ** j })
            }
            const [p, q] = [a, b]
            a = flows[a]
            yield draw('meet', `All jumps are tried, and ${p} and ${q} are still two rivers. One more step is all that is missing: both flow into ${a}, the answer.`, { kept: [p, q], good: [a] }, { good: [[0, p], [0, q]] })
          } else yield draw('same', `Now ${answerOf(a0, b0, a)}. The answer is ${a}.`, { good: [a] })
          out.push(a)
        }
        return out
      },
      code: {
        python: `
def where_they_meet(flows, pairs):
    n = len(flows)
    depth = [0] * n
    for i in range(1, n):
        depth[i] = depth[flows[i]] + 1                #@ depth
    high = max(depth)
    up = [[0] + flows[1:]]                            #@ one
    while 2 ** len(up) <= high:
        last = up[-1]
        up.append([last[x] for x in last])            #@ twice

    out = []
    for a, b in pairs:                                #@ pair
        if depth[a] < depth[b]:                       #@ turn
            a, b = b, a                               #@ turn
        rest = depth[a] - depth[b]
        for j in range(len(up)):
            if rest >> j & 1:                         #@ level
                a = up[j][a]                          #@ level
        if a != b:                                    #@ same
            for j in reversed(range(len(up))):
                if up[j][a] != up[j][b]:              #@ stay
                    a, b = up[j][a], up[j][b]         #@ both
            a = flows[a]                              #@ meet
        out.append(a)
    return out
`,
        js: `
function whereTheyMeet(flows, pairs) {
  const n = flows.length, depth = Array(n).fill(0);
  let high = 0;
  for (let i = 1; i < n; i++) {
    depth[i] = depth[flows[i]] + 1;                   //@ depth
    if (depth[i] > high) high = depth[i];
  }
  const up = [[0, ...flows.slice(1)]];                //@ one
  while (2 ** up.length <= high) {
    const last = up[up.length - 1];
    up.push(last.map((x) => last[x]));                //@ twice
  }

  return pairs.map(([a, b]) => {                      //@ pair
    if (depth[a] < depth[b]) [a, b] = [b, a];         //@ turn
    const rest = depth[a] - depth[b];
    for (let j = 0; j < up.length; j++) {
      if ((rest >> j) & 1) a = up[j][a];              //@ level
    }
    if (a === b) return a;                            //@ same
    for (let j = up.length - 1; j >= 0; j--) {
      if (up[j][a] !== up[j][b]) {                    //@ stay
        a = up[j][a];                                 //@ both
        b = up[j][b];                                 //@ both
      }
    }
    return flows[a];                                  //@ meet
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whereTheyMeet(int[] flows, int[][] pairs) {
    int n = flows.length, high = 0;
    int[] depth = new int[n];
    for (int i = 1; i < n; i++) {
      depth[i] = depth[flows[i]] + 1;                 //@ depth
      high = Math.max(high, depth[i]);
    }
    List<int[]> up = new ArrayList<>();
    int[] first = flows.clone();                      //@ one
    first[0] = 0;                                     //@ one
    up.add(first);
    while (1 << up.size() <= high) {
      int[] last = up.get(up.size() - 1), next = new int[n];
      for (int i = 0; i < n; i++) next[i] = last[last[i]];   //@ twice
      up.add(next);
    }

    int[] out = new int[pairs.length];
    for (int i = 0; i < pairs.length; i++) {
      out[i] = meet(pairs[i][0], pairs[i][1], flows, depth, up);
    }
    return out;
  }

  static int meet(int a, int b, int[] flows, int[] depth, List<int[]> up) {
    if (depth[a] < depth[b]) return meet(b, a, flows, depth, up);   //@ pair turn
    int rest = depth[a] - depth[b];
    for (int j = 0; j < up.size(); j++) {
      if ((rest >> j & 1) == 1) a = up.get(j)[a];     //@ level
    }
    if (a == b) return a;                             //@ same
    for (int j = up.size() - 1; j >= 0; j--) {
      int[] jump = up.get(j);
      if (jump[a] != jump[b]) {                       //@ stay
        a = jump[a];                                  //@ both
        b = jump[b];                                  //@ both
      }
    }
    return flows[a];                                  //@ meet
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> whereTheyMeet(const vector<int>& flows, const vector<vector<int>>& pairs) {
  int n = flows.size(), high = 0;
  vector<int> depth(n);
  for (int i = 1; i < n; i++) {
    depth[i] = depth[flows[i]] + 1;                   //@ depth
    high = max(high, depth[i]);
  }
  vector<vector<int>> up = {flows};                   //@ one
  up[0][0] = 0;                                       //@ one
  while (1 << up.size() <= high) {
    vector<int> last = up.back(), next(n);
    for (int i = 0; i < n; i++) next[i] = last[last[i]];   //@ twice
    up.push_back(next);
  }

  vector<int> out;
  for (const vector<int>& pair : pairs) {
    int a = pair[0], b = pair[1];                     //@ pair
    if (depth[a] < depth[b]) swap(a, b);              //@ turn
    int rest = depth[a] - depth[b];
    for (size_t j = 0; j < up.size(); j++) {
      if (rest >> j & 1) a = up[j][a];                //@ level
    }
    if (a != b) {                                     //@ same
      for (int j = up.size() - 1; j >= 0; j--) {
        if (up[j][a] != up[j][b]) {                   //@ stay
          a = up[j][a];                               //@ both
          b = up[j][b];                               //@ both
        }
      }
      a = flows[a];                                   //@ meet
    }
    out.push_back(a);
  }
  return out;
}
`,
      },
    },
    {
      id: 'smallest-place-between',
      name: 'Lay the tree out as a row, look for a minimum',
      time: 'O(n log n + q)', space: 'O(n log n)',
      cost: 'The walk takes n steps, the lists of minimums take n log n. After that each pair looks at two prepared numbers.',
      idea: [
        'Walk from river 0 through all rivers and finish everything behind one river before you go to the next. Write the rivers down in this order. Below each one note the place of the river it flows into.',
        'For a pair look at the row from behind the first of the two up to the second. The smallest place noted there is the place of the answer.',
        'To have the smallest number of any stretch at once, note it beforehand for stretches of 1, 2, 4, 8 places. Two of them, laid over each other, cover every stretch.',
      ],
      right: [
        'Let `m` be the river where the two meet. The walk comes to `m` and finishes everything behind it before it goes elsewhere. So all rivers in the row behind the first cork up to the second lie behind `m`, and they flow into `m` or into something that came later. No place smaller than that of `m` can be noted.',
        'And `m` itself is noted: on the way to the second cork the walk had to begin a new branch right at `m`.',
      ],
      use: 'When there are far more pairs than nodes. It shows a trick that helps with many trees: a walk turns the tree into a row, and a branch into a stretch of it.',
      views: { tree: { type: 'tree', label: 'the rivers' }, order: { type: 'row', label: 'rivers in the order of the walk' }, into: { type: 'row', label: 'place of the river it flows into', index: false } },
      *steps({ flows, pairs }) {
        const n = flows.length, cells = range(0, n), kids = kidsOf(flows), place = Array(n), order = [], into = [], out = [], waiting = [0]
        const tree = (tone = {}, at = {}) => ({ cells, kids, root: 0, tone, at })
        while (waiting.length) {
          const v = waiting.pop()
          place[v] = order.length
          order.push(v)
          into.push(v ? place[flows[v]] : 0)
          waiting.push(...[...kids[v]].reverse())
          if (!v) yield { at: 'visit', say: 'Turn the tree into a row, so that a pair marks a stretch in it. Walk from river 0 at place 0, and finish each branch before the next one.', tree: tree({ now: [0] }), order: { cells: order, tone: { now: [0] } }, into: { cells: into, tone: { now: [0] } } }
          else yield { at: 'visit', say: `River ${v} gets place ${place[v]}. It flows into river ${flows[v]}, which has place ${place[flows[v]]}. Note the ${place[flows[v]]} below it.`, tree: tree({ kept: order, now: [v] }), order: { cells: order, tone: { now: [order.length - 1] } }, into: { cells: into, tone: { now: [order.length - 1] } } }
        }
        yield { at: 'table', say: 'The lower row says to which place the walk went back before each river. Note the smallest number of every stretch of 1, 2, 4 and more places.', tree: tree(), order: { cells: order }, into: { cells: into } }
        for (const [a, b] of pairs) {
          const lo = Math.min(place[a], place[b]), hi = Math.max(place[a], place[b])
          const show = (tone, low, at = { a, b }) => ({ tree: tree(tone, at), order: { cells: order, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((v) => place[v])])) }, into: { cells: into, tone: low } })
          if (lo === hi) {
            out.push(a)
            yield { at: 'answer', say: `Both corks lie in river ${a}. There is nothing between them, the answer is ${a}.`, vars: { a, b }, ...show({ good: [a] }, {}) }
            continue
          }
          const between = range(lo + 1, hi + 1), half = 2 ** Math.floor(Math.log2(hi - lo)), low = Math.min(...between.map((i) => into[i])), m = order[low]
          yield { at: 'places', say: `River ${order[lo]} has place ${lo}, river ${order[hi]} has place ${hi}. Look at what is noted behind the first up to the second: ${between.length === 1 ? `place ${hi}` : `places ${lo + 1} to ${hi}`}.`, vars: { a, b, lo, hi }, ...show({ now: [a, b] }, { now: between }) }
          yield { at: 'smallest', say: `${half === hi - lo ? `One prepared stretch of ${half} is enough` : `Two prepared stretches of ${half} cover this, they may overlap`}. The smallest is ${low}: from ${order[lo]} to ${order[hi]} the walk went back as far as place ${low}, not further.`, vars: { a, b, lo, hi, low }, ...show({ now: [a, b], pair: between.map((i) => order[i]).filter((v) => v !== a && v !== b) }, { pair: between, good: between.filter((i) => into[i] === low) }) }
          out.push(m)
          yield { at: 'answer', say: `${m === a || m === b ? `River ${m} stands at place ${low}, and the other cork comes through it` : `River ${m} stands at place ${low}. There the two ways part`}. The answer for ${a} and ${b} is ${m}.`, vars: { a, b, low }, ...show({ now: [a, b].filter((v) => v !== m), good: [m] }, {}) }
        }
        return out
      },
      code: {
        python: `
def where_they_meet(flows, pairs):
    n = len(flows)
    kids = [[] for _ in range(n)]
    for i in range(n - 1, 0, -1):
        kids[flows[i]].append(i)

    place, order, into = [0] * n, [], []
    waiting = [0]
    while waiting:
        v = waiting.pop()
        place[v] = len(order)                         #@ visit
        order.append(v)                               #@ visit
        into.append(place[flows[v]] if v else 0)      #@ visit
        waiting += kids[v]

    least = [into]
    while 2 ** len(least) <= n:
        last, half = least[-1], 2 ** (len(least) - 1)
        least.append([min(x, y) for x, y in zip(last, last[half:])])   #@ table

    out = []
    for a, b in pairs:
        lo, hi = sorted((place[a], place[b]))         #@ places
        low = lo
        if lo < hi:
            j = (hi - lo).bit_length() - 1            #@ smallest
            low = min(least[j][lo + 1], least[j][hi - 2 ** j + 1])   #@ smallest
        out.append(order[low])                        #@ answer
    return out
`,
        js: `
function whereTheyMeet(flows, pairs) {
  const n = flows.length, kids = flows.map(() => []);
  for (let i = n - 1; i > 0; i--) kids[flows[i]].push(i);

  const place = Array(n).fill(0), order = [], into = [], waiting = [0];
  while (waiting.length) {
    const v = waiting.pop();
    place[v] = order.length;                          //@ visit
    order.push(v);                                    //@ visit
    into.push(v ? place[flows[v]] : 0);               //@ visit
    for (const kid of kids[v]) waiting.push(kid);
  }

  const least = [into];
  for (let half = 1; 2 * half <= n; half *= 2) {
    const last = least[least.length - 1], next = [];
    for (let i = 0; i + half < last.length; i++) {
      next.push(Math.min(last[i], last[i + half]));   //@ table
    }
    least.push(next);
  }

  return pairs.map(([a, b]) => {
    const lo = Math.min(place[a], place[b]);          //@ places
    const hi = Math.max(place[a], place[b]);          //@ places
    if (lo === hi) return a;
    const j = 31 - Math.clz32(hi - lo);               //@ smallest
    const low = Math.min(least[j][lo + 1], least[j][hi - 2 ** j + 1]);   //@ smallest
    return order[low];                                //@ answer
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whereTheyMeet(int[] flows, int[][] pairs) {
    int n = flows.length;
    List<List<Integer>> kids = new ArrayList<>();
    for (int i = 0; i < n; i++) kids.add(new ArrayList<>());
    for (int i = n - 1; i > 0; i--) kids.get(flows[i]).add(i);

    int[] place = new int[n], order = new int[n], into = new int[n];
    Deque<Integer> waiting = new ArrayDeque<>();
    waiting.push(0);
    for (int next = 0; !waiting.isEmpty(); next++) {
      int v = waiting.pop();
      place[v] = next;                                //@ visit
      order[next] = v;                                //@ visit
      into[next] = v == 0 ? 0 : place[flows[v]];      //@ visit
      for (int kid : kids.get(v)) waiting.push(kid);
    }

    List<int[]> least = new ArrayList<>();
    least.add(into);
    for (int half = 1; 2 * half <= n; half *= 2) {
      int[] last = least.get(least.size() - 1), next = new int[last.length - half];
      for (int i = 0; i < next.length; i++) {
        next[i] = Math.min(last[i], last[i + half]);  //@ table
      }
      least.add(next);
    }

    int[] out = new int[pairs.length];
    for (int i = 0; i < pairs.length; i++) {
      int p = place[pairs[i][0]], q = place[pairs[i][1]];
      int lo = Math.min(p, q), hi = Math.max(p, q), low = lo;   //@ places
      if (lo < hi) {
        int j = 31 - Integer.numberOfLeadingZeros(hi - lo);   //@ smallest
        int[] row = least.get(j);
        low = Math.min(row[lo + 1], row[hi - (1 << j) + 1]);  //@ smallest
      }
      out[i] = order[low];                            //@ answer
    }
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> whereTheyMeet(const vector<int>& flows, const vector<vector<int>>& pairs) {
  int n = flows.size();
  vector<vector<int>> kids(n);
  for (int i = n - 1; i > 0; i--) kids[flows[i]].push_back(i);

  vector<int> place(n), order, into, waiting = {0};
  while (!waiting.empty()) {
    int v = waiting.back();
    waiting.pop_back();
    place[v] = order.size();                          //@ visit
    order.push_back(v);                               //@ visit
    into.push_back(v ? place[flows[v]] : 0);          //@ visit
    for (int kid : kids[v]) waiting.push_back(kid);
  }

  vector<vector<int>> least = {into};
  for (int half = 1; 2 * half <= n; half *= 2) {
    const vector<int> last = least.back();
    vector<int> next(last.size() - half);
    for (size_t i = 0; i < next.size(); i++) {
      next[i] = min(last[i], last[i + half]);         //@ table
    }
    least.push_back(next);
  }

  vector<int> out;
  for (const vector<int>& pair : pairs) {
    int lo = place[pair[0]], hi = place[pair[1]];     //@ places
    if (lo > hi) swap(lo, hi);                        //@ places
    int low = lo;
    if (lo < hi) {
      int j = 31 - __builtin_clz(hi - lo);            //@ smallest
      low = min(least[j][lo + 1], least[j][hi - (1 << j) + 1]);   //@ smallest
    }
    out.push_back(order[low]);                        //@ answer
  }
  return out;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves both corks on at the same time',
      js: `
function whereTheyMeet(flows, pairs) {
  return pairs.map(([a, b]) => {
    while (a !== b) {
      a = Math.max(0, flows[a]);
      b = Math.max(0, flows[b]);
    }
    return a;
  });
}
`,
    },
    {
      name: 'Leaves out that a cork may lie in the answer already',
      js: `
function whereTheyMeet(flows, pairs) {
  return pairs.map(([a, b]) => {
    const seen = new Set();
    for (let v = flows[a]; v >= 0; v = flows[v]) seen.add(v);
    let v = Math.max(0, flows[b]);
    while (v > 0 && !seen.has(v)) v = flows[v];
    return v;
  });
}
`,
    },
    {
      name: 'Takes the first jump at which both land in the same river',
      js: `
function whereTheyMeet(flows, pairs) {
  const depth = flows.map(() => 0);
  for (let i = 1; i < flows.length; i++) depth[i] = depth[flows[i]] + 1;
  const jump = (v, k) => { while (k-- > 0) v = Math.max(0, flows[v]); return v; };
  return pairs.map(([a, b]) => {
    if (depth[a] > depth[b]) a = jump(a, depth[a] - depth[b]);
    if (depth[b] > depth[a]) b = jump(b, depth[b] - depth[a]);
    for (let k = 1; a !== b; k *= 2) {
      const x = jump(a, k), y = jump(b, k);
      if (x === y) return x;
    }
    return a;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving both at the same speed', text: 'If one river is further from the sea than the other, the corks pass the meeting place one after the other and never at the same time. Bring them to the same distance first.', wrong: 'Moves both corks on at the same time', shows: { flows: [-1, 0, 1, 1, 2], pairs: [[4, 3]] } },
    { title: 'Forgetting the river itself', text: 'When one river flows into the other, the answer is that other one, not what comes after it. Begin the comparison with the two rivers themselves.', wrong: 'Leaves out that a cork may lie in the answer already', shows: { flows: [-1, 0, 1, 2], pairs: [[3, 1]] } },
    { title: 'Stopping at a common landing place', text: 'If both land in the same river after a long jump, this river is common, but there may be an earlier one. The jump only shows that the answer is not further away. A shorter one has to be tried from the old places.', wrong: 'Takes the first jump at which both land in the same river', shows: { flows: [-1, 0, 1, 1, 2, 3, 4, 5], pairs: [[6, 7]] } },
    { title: 'Walking the tree with calls', text: 'The rivers may form one chain of 50,000. A function that calls itself once per river stops in Python after about 1,000 calls. Keep the rivers that still wait in a list of your own.' },
  ],
  questions: [
    { q: 'Why are the jumps powers of two?', a: 'Every number is a sum of different powers of two, such as 13 = 8 + 4 + 1. So 16 rows of the table reach over every distance up to 65,535, and each row is needed at most once. The rows are also easy to make, each one is the row before used twice.' },
    { q: 'What if the parents do not have smaller numbers?', a: 'Then you cannot tell from the numbers who is higher up. Walk through the tree once from the top, note the distance of each node to the top, and fill the table in the order of this walk. The rest stays the same.' },
    { q: 'How far apart are the two nodes?', a: 'Add up the distances of both to the top and take away twice the distance of their common ancestor. The part above it was counted for both and belongs to neither.' },
    { q: 'Can it be done with less memory?', a: 'Yes. If all pairs are known beforehand, one walk with union-find answers them with a few lists of n entries. And long branches kept as whole pieces allow about log n jumps per pair without any table.' },
    { q: 'What if the tree changes between the questions?', a: 'New leaves are no problem for the table of jumps: a new node only fills its own column. When whole branches move elsewhere, the table does not help, and one needs structures such as link-cut trees.' },
  ],
  related: ['lowest-common-ancestor', 'neighbour-lists-from-links', 'range-sums-while-values-change'],
}
