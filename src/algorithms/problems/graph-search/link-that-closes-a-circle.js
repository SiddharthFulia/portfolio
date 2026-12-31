const boxes = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The first sample stands as a ladder with three rungs, so that both circles can be seen.
const LADDER = [[0, 0], [0, 1], [1, 1], [1, 0], [2, 1], [2, 0]]
const spots = (n, cables) => (n === 6 && String(cables.slice(0, 5)) === '0,1,2,3,1,2,4,5,0,3' ? { pos: LADDER } : {})
// Only what is plugged in, or just about to be
const drawn = (n, cables, upTo) => ({ nodes: boxes(n), edges: cables.slice(0, upTo).map(([a, b], i) => [a, b, `#${i}`]), ...spots(n, cables) })

export default {
  rank: 294,
  title: 'The link that closes a circle',
  known: ['union-find', 'disjoint set union'],
  also: ['redundant connection', 'edge that closes a cycle', 'first cycle in an undirected graph'],
  level: 'medium',
  tags: ['union-find', 'cycle finding', 'graph', 'breadth-first search'],
  topics: ['dsu', 'graph-traversal', 'graphs'],
  about: 'Network cables are plugged in one after the other. Which one is the first to close a circle, so that messages run round for ever?',

  task: [
    'There are `n` network boxes, numbered from 0 to `n - 1`, and no cables yet. Then the `cables` are plugged in one after the other, in the order of the list. The cable `[a, b]` joins two different boxes, and messages run through it in both directions.',
    'As soon as some cables form a circle, a message can run round and round without end. Return the place in the list of the first cable that closes a circle, counted from 0. If no circle ever closes, return -1. A second cable between the same two boxes closes a circle too.',
  ],
  call: {
    name: 'firstCircle',
    takes: {
      n: { type: 'int', label: 'Boxes', min: 2, max: 100000, most: 8 },
      cables: { type: 'int[][]', label: 'Cables, in their order', min: 0, max: 99999, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'int',
    valid({ n, cables }) {
      if (cables.some((c) => c.length !== 2)) return 'Each cable needs two boxes, such as [0, 3].'
      const far = cables.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no box ${far}. With ${n} boxes the last one is ${n - 1}.`
      if (cables.some(([a, b]) => a === b)) return 'A cable joins two different boxes.'
    },
  },
  examples: [
    { in: { n: 6, cables: [[0, 1], [2, 3], [1, 2], [4, 5], [0, 3], [3, 5], [4, 2]] }, out: 4, why: 'Cable #4 joins 0 and 3. Over 1 and 2 there was a way between them already, so now the circle 0, 1, 2, 3 is closed. Cable #6 closes another circle, but later.' },
    { in: { n: 5, cables: [[3, 1], [1, 4], [0, 2], [4, 0]] }, out: -1, why: 'The last cable joins two groups that had nothing to do with each other. All boxes hang together now, but there is no circle.' },
    { in: { n: 4, cables: [[2, 0], [3, 1], [0, 2]] }, out: 2, why: 'Cable #2 joins 0 and 2 once more. A message can go along one cable and come back along the other.' },
  ],
  limits: [
    { is: '2 to 100,000 boxes', so: 'A new search before each cable would walk through up to 100,000 boxes every time.' },
    { is: '0 to 100,000 cables', so: 'Per cable there is only time for a few steps, not for a walk through the network.' },
  ],
  hints: [
    'Look at the moment just before a cable goes in. What must already be true for its two boxes if this cable is to close a circle?',
    'There has to be a way between them. In other words, both boxes belong to the same group. How could each box know its group?',
    'Let one box stand for the whole group. When two groups become one, it is enough to tell this to a single box.',
  ],
  asks: {
    views: { network: { type: 'graph', label: 'boxes and the cables plugged in so far' } },
    *steps({ n, cables }) {
      const draw = (say, upTo, tone = {}, paths = {}) => ({ say, network: { ...drawn(n, cables, upTo), tone, paths } })
      yield draw(`${n} boxes, no cable yet. ${cables.length} cables will go in, one after the other. Wanted is the first one that closes a circle.`, 0)
      yield draw('#0 joins 0 and 1, #1 joins 2 and 3. These are two separate groups.', 2, { pair: [0, 1], kept: [2, 3] })
      yield draw('Both ends of #2 have a cable already. Still there is no circle: #2 only makes one longer row of the two groups.', 3, { bad: [1, 2] }, { bad: [[1, 2]] })
      yield draw('#3 joins 4 and 5, far away from the others.', 4, { pair: [0, 1, 2, 3], kept: [4, 5] })
      yield draw('#4 joins 0 and 3. Now a message can run 0, 1, 2, 3 and back to 0, again and again. That is a circle.', 5, { good: [0, 1, 2, 3] }, { good: [[0, 1], [1, 2], [2, 3], [0, 3]] })
      yield draw('What comes later does not matter, not even #6, which closes a second circle. The answer is the place of the first one: 4.', 7, { good: [0, 3] }, { good: [[0, 3]], gone: [[3, 5], [4, 2]] })
    },
  },
  cases: [
    { name: 'No cables', in: { n: 3, cables: [] } },
    { name: 'The same cable twice, at once', in: { n: 2, cables: [[0, 1], [1, 0]] } },
    { name: 'A ring that closes with the last cable', in: { n: 7, cables: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] } },
    { name: 'A small ring beside loose boxes', in: { n: 8, cables: [[5, 6], [6, 7], [7, 5]] } },
    { name: 'All cables lead to one box', in: { n: 8, cables: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]] } },
    { name: 'Rows joined at their ends', in: { n: 8, cables: [[0, 1], [2, 3], [4, 5], [6, 7], [1, 3], [5, 7], [0, 2], [4, 6]] } },
    { name: 'Groups made of groups', in: { n: 8, cables: [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [4, 6], [0, 4], [7, 1]] } },
    { name: 'Two groups that meet late', in: { n: 8, cables: [[1, 0], [2, 1], [3, 2], [5, 4], [6, 5], [7, 6], [0, 7], [3, 4]] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(2, 8)) {
    const two = () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }
    return { n, cables: r.list(n > 8 ? n : r.int(0, Math.min(10, n + 2)), two) }
  },
  // One long row, and only the last cable closes it
  worst: (n) => ({ n, cables: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]) }),

  approaches: [
    {
      id: 'look-first',
      name: 'Look for a way before each cable',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'With m cables there are up to m searches, and each may walk through the whole network that is there so far.',
      idea: [
        'A cable closes a circle exactly when its two boxes were connected before it went in. So ask the network itself: can a message get from `a` to `b` without the new cable?',
        'To find out, begin at `a` and go to all its neighbours, to their neighbours and so on. If `b` turns up, this cable is the answer. If not, plug it in and take the next one.',
      ],
      right: 'If there is a way from `a` to `b`, the new cable leads straight back from `b` to `a`, and way and cable together are a circle. The other way round, take a circle and remove the cable that came last: what is left is a way between its two boxes. So the search finds a way exactly when a circle closes.',
      use: 'For small networks, or when there are only a few new cables for a network that exists already.',
      views: { network: { type: 'graph', label: 'boxes and the cables plugged in so far' }, reached: { type: 'set', label: 'reached from the first box of the new cable' } },
      *steps({ n, cables }) {
        const near = Array.from({ length: n }, () => [])
        const draw = (at, say, vars, upTo, tone = {}, paths = {}, reached = []) => ({ at, say, vars, network: { ...drawn(n, cables, upTo), tone, paths }, reached: { cells: reached, tone: { good: tone.good?.filter((x) => reached.includes(x)) ?? [] } } })
        yield draw('begin', 'Wanted is the first cable between two boxes that already have a way to each other. No cable is in yet.', {}, 0)
        for (let i = 0; i < cables.length; i++) {
          const [a, b] = cables[i], reached = [a], from = { [a]: null }
          for (const box of reached) { if (box === b) break; for (const other of near[box]) if (!(other in from)) { from[other] = box; reached.push(other) } }
          if (b in from) {
            const way = []
            for (let x = b; from[x] !== null; x = from[x]) way.push([from[x], x])
            yield draw('look', `Before #${i} goes in, look from ${a}: ${b} can be reached, ${way.length > 1 ? `over ${list(way.slice(0, -1).map(([x]) => x).reverse())}` : 'by the cable that is there'}.`, { i, a, b }, i, { now: [a, b], kept: reached.filter((x) => x !== a && x !== b) }, { now: way }, reached)
            yield draw('found', `So #${i} closes this way to a circle. No cable before it did that, so the answer is ${i}.`, { i, a, b }, i + 1, { good: [a, ...way.map(([, x]) => x)] }, { good: [...way, [a, b]] }, reached)
            return i
          }
          near[a].push(b)
          near[b].push(a)
          const others = reached.slice(1)
          yield draw(['look', 'plug'], `Before #${i} goes in, look from ${a}: ${others.length ? `you only get to ${list(others)}` : 'no cable leads away'}. There is no way to ${b}, so no circle closes. Plug it in.`, { i, a, b }, i + 1, { now: [a, b], kept: others }, { now: [[a, b]] }, reached)
        }
        yield draw('none', 'All cables are in, and none had a way between its boxes before. The answer is -1.', {}, cables.length)
        return -1
      },
      code: {
        python: `
def first_circle(n, cables):
    near = [[] for _ in range(n)]          #@ begin

    def way(a, b):
        reached = {a}
        waiting = [a]
        for box in waiting:                #@ look
            if box == b:                   #@ look
                return True
            for other in near[box]:        #@ look
                if other not in reached:
                    reached.add(other)
                    waiting.append(other)
        return False

    for i, (a, b) in enumerate(cables):
        if way(a, b):
            return i                       #@ found
        near[a].append(b)                  #@ plug
        near[b].append(a)                  #@ plug
    return -1                              #@ none
`,
        js: `
function firstCircle(n, cables) {
  const near = Array.from({ length: n }, () => []);   //@ begin

  function way(a, b) {
    const reached = new Set([a]);
    const waiting = [a];
    for (const box of waiting) {                      //@ look
      if (box === b) return true;                     //@ look
      for (const other of near[box]) {                //@ look
        if (!reached.has(other)) {
          reached.add(other);
          waiting.push(other);
        }
      }
    }
    return false;
  }

  for (let i = 0; i < cables.length; i++) {
    const [a, b] = cables[i];
    if (way(a, b)) return i;                          //@ found
    near[a].push(b);                                  //@ plug
    near[b].push(a);                                  //@ plug
  }
  return -1;                                          //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean way(List<List<Integer>> near, int a, int b) {
    boolean[] reached = new boolean[near.size()];
    Deque<Integer> waiting = new ArrayDeque<>();
    reached[a] = true;
    waiting.add(a);
    while (!waiting.isEmpty()) {
      int box = waiting.poll();                       //@ look
      if (box == b) return true;                      //@ look
      for (int other : near.get(box)) {               //@ look
        if (!reached[other]) {
          reached[other] = true;
          waiting.add(other);
        }
      }
    }
    return false;
  }

  static int firstCircle(int n, int[][] cables) {
    List<List<Integer>> near = new ArrayList<>();     //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int i = 0; i < cables.length; i++) {
      int a = cables[i][0], b = cables[i][1];
      if (way(near, a, b)) return i;                  //@ found
      near.get(a).add(b);                             //@ plug
      near.get(b).add(a);                             //@ plug
    }
    return -1;                                        //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool way(const vector<vector<int>>& near, int a, int b) {
  vector<bool> reached(near.size(), false);
  vector<int> waiting{a};
  reached[a] = true;
  for (size_t next = 0; next < waiting.size(); next++) {
    int box = waiting[next];                          //@ look
    if (box == b) return true;                        //@ look
    for (int other : near[box]) {                     //@ look
      if (!reached[other]) {
        reached[other] = true;
        waiting.push_back(other);
      }
    }
  }
  return false;
}

int firstCircle(int n, const vector<vector<int>>& cables) {
  vector<vector<int>> near(n);                        //@ begin
  for (size_t i = 0; i < cables.size(); i++) {
    int a = cables[i][0], b = cables[i][1];
    if (way(near, a, b)) return i;                    //@ found
    near[a].push_back(b);                             //@ plug
    near[b].push_back(a);                             //@ plug
  }
  return -1;                                          //@ none
}
`,
      },
    },
    {
      id: 'repaint',
      name: 'Paint each group in its own colour',
      time: 'O(m + n log n)', space: 'O(n)',
      cost: 'Comparing two colours is one step. A box that is repainted lands in a group at least twice as large, so this happens to it at most log n times.',
      idea: [
        'A search finds the whole way, but the question is only whether there is one. For this a colour is enough: boxes that hang together have the same colour, all others a different one.',
        'At first every box has a colour of its own. A cable between two colours makes one group of two, so the smaller group is repainted in the colour of the larger one. A cable between two boxes of the same colour closes a circle.',
      ],
      right: 'After every cable, two boxes have the same colour exactly when there is a way between them: the new cable connects everything in one group with everything in the other, and just these two groups get one colour. So comparing the colours of `a` and `b` answers the same question as the search.',
      use: 'When you often ask for the group of a box and new cables are rare: the answer stands there ready.',
      views: { network: { type: 'graph', label: 'boxes and the cables plugged in so far' }, groups: { type: 'sets', label: 'groups: the box above gave the colour' } },
      *steps({ n, cables }) {
        const colour = boxes(n), members = colour.map((x) => [x])
        const draw = (at, say, vars, upTo, tone = {}, paths = {}, below = {}) => ({ at, say, vars, network: { ...drawn(n, cables, upTo), tone, paths }, groups: { parent: colour, tone: below } })
        let equal = 'The groups are equally large, so either could change'
        yield draw('begin', 'Wanted is the first cable between two boxes of one group. Each box is a group of its own, so each has its own colour: its number.', {}, 0)
        for (let i = 0; i < cables.length; i++) {
          const [a, b] = cables[i]
          let x = colour[a], y = colour[b]
          if (x === y) {
            yield draw('found', `#${i} joins ${a} and ${b}, and both have the colour ${x}. There was a way already, and this cable closes a circle: ${i}.`, { i, a, b }, i + 1, { good: members[x] }, { good: [[a, b]] }, { good: [a, b] })
            return i
          }
          yield draw('look', `#${i} joins ${a} and ${b}. They have the colours ${x} and ${y}, so there was no way between them, and no circle closes.`, { i, a, b }, i + 1, { now: [a, b] }, { now: [[a, b]] }, { now: [a, b] })
          if (members[x].length < members[y].length) [x, y] = [y, x]
          const moved = members[y]
          for (const box of moved) { colour[box] = x; members[x].push(box) }
          members[y] = []
          yield draw('paint', `${list(moved)} ${moved.length > 1 ? 'get' : 'gets'} the colour ${x}, because now they are one group. ${moved.length === members[x].length - moved.length ? equal : 'The smaller group changes, that is less to paint'}.`, { i, a, b }, i + 1, { now: moved, pair: members[x].filter((z) => !moved.includes(z)) }, {}, { now: moved })
          if (moved.length * 2 === members[x].length) equal = 'Again it could be either of the two'
        }
        yield draw('none', 'Every cable joined two different colours. No circle was closed, the answer is -1.', {}, cables.length)
        return -1
      },
      code: {
        python: `
def first_circle(n, cables):
    colour = list(range(n))                    #@ begin
    members = [[box] for box in range(n)]      #@ begin
    for i, (a, b) in enumerate(cables):
        x, y = colour[a], colour[b]            #@ look
        if x == y:                             #@ found
            return i                           #@ found
        if len(members[x]) < len(members[y]):
            x, y = y, x
        for box in members[y]:                 #@ paint
            colour[box] = x                    #@ paint
            members[x].append(box)             #@ paint
        members[y] = []
    return -1                                  #@ none
`,
        js: `
function firstCircle(n, cables) {
  const colour = Array.from({ length: n }, (_, box) => box);     //@ begin
  const members = colour.map((box) => [box]);                    //@ begin
  for (let i = 0; i < cables.length; i++) {
    let x = colour[cables[i][0]], y = colour[cables[i][1]];      //@ look
    if (x === y) return i;                                       //@ found
    if (members[x].length < members[y].length) [x, y] = [y, x];
    for (const box of members[y]) {                              //@ paint
      colour[box] = x;                                           //@ paint
      members[x].push(box);                                      //@ paint
    }
    members[y] = [];
  }
  return -1;                                                     //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstCircle(int n, int[][] cables) {
    int[] colour = new int[n];                           //@ begin
    List<List<Integer>> members = new ArrayList<>();     //@ begin
    for (int box = 0; box < n; box++) {
      colour[box] = box;
      members.add(new ArrayList<>(List.of(box)));
    }
    for (int i = 0; i < cables.length; i++) {
      int x = colour[cables[i][0]], y = colour[cables[i][1]];   //@ look
      if (x == y) return i;                              //@ found
      if (members.get(x).size() < members.get(y).size()) {
        int t = x; x = y; y = t;
      }
      for (int box : members.get(y)) {                   //@ paint
        colour[box] = x;                                 //@ paint
        members.get(x).add(box);                         //@ paint
      }
      members.get(y).clear();
    }
    return -1;                                           //@ none
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int firstCircle(int n, const vector<vector<int>>& cables) {
  vector<int> colour(n);                                 //@ begin
  vector<vector<int>> members(n);                        //@ begin
  for (int box = 0; box < n; box++) {
    colour[box] = box;
    members[box] = {box};
  }
  for (size_t i = 0; i < cables.size(); i++) {
    int x = colour[cables[i][0]], y = colour[cables[i][1]];   //@ look
    if (x == y) return i;                                //@ found
    if (members[x].size() < members[y].size()) swap(x, y);
    for (int box : members[y]) {                         //@ paint
      colour[box] = x;                                   //@ paint
      members[x].push_back(box);                         //@ paint
    }
    members[y].clear();
  }
  return -1;                                             //@ none
}
`,
      },
    },
    {
      id: 'union-find',
      name: 'Tell only the top of the group',
      time: 'O(n + m · α(n))', space: 'O(n)',
      cost: 'α(n) stays below 5 for every number of boxes there can be. So a cable costs a handful of steps, no matter how large the groups are.',
      idea: [
        'Repainting tells every box of a group the news. Union-find tells a single one. Each box has a `parent`, a box of its own group, and the box at the top is its own parent. It stands for the whole group.',
        'To compare two boxes, climb from both to the top. Different tops are two groups: hang the top of the smaller one below the top of the larger one, and with this one change all boxes of both groups have the same top. If the tops are the same, the cable closes a circle.',
        'On the way up every second box is hung one place higher, below the parent of its parent. The next climb gets shorter by that.',
      ],
      right: 'Two boxes have the same top exactly when there is a way between them. This holds at the start, and joining two tops brings together just the two groups that the cable connects. Moving a box higher in its own tree changes no top. So the first cable with two equal tops is the first one that closes a circle.',
      use: 'The standard whenever links arrive one by one and only the question “connected already?” counts. The same loop builds the cheapest network that connects everything.',
      views: { network: { type: 'graph', label: 'boxes and the cables plugged in so far' }, trees: { type: 'sets', label: 'parents: each tree is one group' } },
      *steps({ n, cables }) {
        const parent = boxes(n), size = Array(n).fill(1)
        const draw = (at, say, vars, upTo, tone = {}, paths = {}, below = {}) => ({ at, say, vars, network: { ...drawn(n, cables, upTo), tone, paths }, trees: { parent, tone: below } })
        yield draw('begin', 'Wanted is the first cable between two boxes with the same top. No cable is in, so each box is its own parent and its own top.', {}, 0)
        for (let i = 0; i < cables.length; i++) {
          const [a, b] = cables[i], ways = [], higher = []
          for (let x of [a, b]) {
            const way = [x]
            while (parent[x] !== x) { if (parent[parent[x]] !== parent[x]) higher.push(x); parent[x] = parent[parent[x]]; x = parent[x]; way.push(x) }
            ways.push(way)
          }
          let [x, y] = ways.map((w) => w.at(-1))
          const climb = ways.map((w) => (w.length > 1 ? `${w[0]} leads up to ${w.at(-1)}` : `${w[0]} is a top itself`)).join(', ')
          yield draw(['look', 'climb'], `#${i} joins ${a} and ${b}. Climb from both to the top: ${climb}.${higher.length ? ` On the way ${list(higher)} moved up below ${list(higher.map((q) => parent[q]))}, so the next climb is shorter.` : ''}`, { i, a, b }, i + 1, { now: [a, b] }, { now: [[a, b]] }, { now: [a, b], pair: [x, y].filter((t) => t !== a && t !== b) })
          if (x === y) {
            yield draw('found', `Both have the top ${x}. They were connected before, so #${i} closes a circle. The answer is ${i}.`, { i, a, b }, i + 1, { good: [a, b] }, { good: [[a, b]] }, { good: [a, b, x] })
            return i
          }
          if (size[x] < size[y]) [x, y] = [y, x]
          parent[y] = x
          size[x] += size[y]
          yield draw('join', `Two tops, so no circle. Hang ${y} below ${x}: with this single step ${size[y] > 1 ? `all ${size[y]} boxes of its group belong` : `${y} belongs`} to the group of ${x}.`, { i, a, b }, i + 1, { pair: [a, b] }, { pair: [[a, b]] }, { good: [x], now: [y] })
        }
        yield draw('none', 'Every cable joined two groups with different tops. So no circle was closed, and the answer is -1.', {}, cables.length)
        return -1
      },
      code: {
        python: `
def first_circle(n, cables):
    parent = list(range(n))                    #@ begin
    size = [1] * n                             #@ begin

    def top(box):
        while parent[box] != box:              #@ climb
            parent[box] = parent[parent[box]]  #@ climb
            box = parent[box]                  #@ climb
        return box

    for i, (a, b) in enumerate(cables):
        x, y = top(a), top(b)                  #@ look
        if x == y:                             #@ found
            return i                           #@ found
        if size[x] < size[y]:
            x, y = y, x
        parent[y] = x                          #@ join
        size[x] += size[y]                     #@ join
    return -1                                  #@ none
`,
        js: `
function firstCircle(n, cables) {
  const parent = Array.from({ length: n }, (_, box) => box);   //@ begin
  const size = Array(n).fill(1);                               //@ begin

  function top(box) {
    while (parent[box] !== box) {                              //@ climb
      parent[box] = parent[parent[box]];                       //@ climb
      box = parent[box];                                       //@ climb
    }
    return box;
  }

  for (let i = 0; i < cables.length; i++) {
    let x = top(cables[i][0]), y = top(cables[i][1]);          //@ look
    if (x === y) return i;                                     //@ found
    if (size[x] < size[y]) [x, y] = [y, x];
    parent[y] = x;                                             //@ join
    size[x] += size[y];                                        //@ join
  }
  return -1;                                                   //@ none
}
`,
        java: `
class Solution {
  static int top(int[] parent, int box) {
    while (parent[box] != box) {                       //@ climb
      parent[box] = parent[parent[box]];               //@ climb
      box = parent[box];                               //@ climb
    }
    return box;
  }

  static int firstCircle(int n, int[][] cables) {
    int[] parent = new int[n], size = new int[n];      //@ begin
    for (int box = 0; box < n; box++) {
      parent[box] = box;                               //@ begin
      size[box] = 1;                                   //@ begin
    }
    for (int i = 0; i < cables.length; i++) {
      int x = top(parent, cables[i][0]), y = top(parent, cables[i][1]);   //@ look
      if (x == y) return i;                            //@ found
      if (size[x] < size[y]) {
        int t = x; x = y; y = t;
      }
      parent[y] = x;                                   //@ join
      size[x] += size[y];                              //@ join
    }
    return -1;                                         //@ none
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int box) {
  while (parent[box] != box) {                         //@ climb
    parent[box] = parent[parent[box]];                 //@ climb
    box = parent[box];                                 //@ climb
  }
  return box;
}

int firstCircle(int n, const vector<vector<int>>& cables) {
  vector<int> parent(n), size(n, 1);                   //@ begin
  iota(parent.begin(), parent.end(), 0);               //@ begin
  for (size_t i = 0; i < cables.size(); i++) {
    int x = top(parent, cables[i][0]), y = top(parent, cables[i][1]);   //@ look
    if (x == y) return i;                              //@ found
    if (size[x] < size[y]) swap(x, y);
    parent[y] = x;                                     //@ join
    size[x] += size[y];                                //@ join
  }
  return -1;                                           //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first cable whose two boxes both have a cable',
      js: `
function firstCircle(n, cables) {
  const used = Array(n).fill(false);
  for (let i = 0; i < cables.length; i++) {
    const [a, b] = cables[i];
    if (used[a] && used[b]) return i;
    used[a] = used[b] = true;
  }
  return -1;
}
`,
    },
    {
      name: 'Hangs the boxes together, not the tops of their groups',
      js: `
function firstCircle(n, cables) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  for (let i = 0; i < cables.length; i++) {
    const [a, b] = cables[i];
    if (top(a) === top(b)) return i;
    parent[b] = a;
  }
  return -1;
}
`,
    },
    {
      name: 'Waits until there are as many cables as boxes',
      js: `
function firstCircle(n, cables) {
  return cables.length >= n ? n - 1 : -1;
}
`,
    },
    {
      name: 'Gives the last cable that closes a circle, not the first',
      js: `
function firstCircle(n, cables) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let answer = -1;
  for (let i = 0; i < cables.length; i++) {
    const a = top(cables[i][0]), b = top(cables[i][1]);
    if (a === b) answer = i;
    parent[b] = a;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking whether both boxes are in use', text: 'Two boxes can both have cables and still belong to different groups. A cable between them joins the groups and closes nothing. What counts is whether the two were connected to each other.', wrong: 'Takes the first cable whose two boxes both have a cable', shows: { n: 4, cables: [[0, 1], [2, 3], [1, 2]] } },
    { title: 'Hanging the box below the other box', text: 'With `parent[b] = a` only `b` changes sides, and the rest of its group stays behind at the old top. Always join the two tops.', wrong: 'Hangs the boxes together, not the tops of their groups', shows: { n: 3, cables: [[0, 1], [2, 1], [0, 2]] } },
    { title: 'Counting cables', text: 'With `n` cables among `n` boxes there must be a circle somewhere. But a small circle can close long before that, while other boxes have no cable at all.', wrong: 'Waits until there are as many cables as boxes', shows: { n: 6, cables: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Going on after the first circle', text: 'Later cables can close circles as well. Return at once when the first one is found, otherwise a later one takes its place.', wrong: 'Gives the last cable that closes a circle, not the first', shows: { n: 3, cables: [[0, 1], [1, 0], [2, 1], [0, 2]] } },
  ],
  questions: [
    { q: 'Why does a cable inside a group always close a circle?', a: 'Inside a group every box has a way to every other one. The new cable is a second way between its two boxes that shares no cable with the first. There on the one, back on the other: that is a circle.' },
    { q: 'How do I get the boxes of the circle?', a: 'Search the way between the two boxes in the network without the new cable, and remember for each box where you came from. Follow these notes back. The way and the new cable are the circle.' },
    { q: 'What if I may choose which cable to take out again?', a: 'Any cable of the circle will do. Each of them has a way around it, so the rest stays connected. The last one plugged in is only the one that is noticed first.' },
    { q: 'What if cables can be pulled out in between?', a: 'Union-find can join groups but not split them. If all changes are known beforehand, there are ways to order them so that only joins are left. For few changes a search per question is good enough.' },
    { q: 'Why are the groups compared by size?', a: 'Each box of the smaller group moves one place further away from the top. Its group has at least doubled then, so no box can move down more than log n times, and the climbs stay short.' },
  ],
  related: ['is-there-a-circle-of-links', 'count-connected-groups', 'are-two-points-in-one-group', 'cheapest-network-that-connects-all'],
}
