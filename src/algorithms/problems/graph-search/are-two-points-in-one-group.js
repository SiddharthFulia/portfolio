const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)

export default {
  rank: 86,
  title: 'Are two points in one group by now',
  known: ['union-find', 'disjoint set union'],
  also: ['dynamic connectivity', 'quick find and quick union', 'path compression', 'union by size'],
  level: 'easy',
  sections: ['advanced-graphs'],
  tags: ['union-find', 'graph', 'design'],
  topics: ['dsu', 'graphs'],
  about: 'Telephone lines are laid one after the other. In between comes the question whether two farms can already talk to each other.',

  task: [
    'In a valley there are `n` farms, numbered from 0 to `n - 1`. At first none of them has a telephone line. Build a class `PhoneNet(n)` with two operations.',
    '`addLine(a, b)` lays a line between two farms. `canCall(a, b)` returns whether farm `a` can call farm `b` at this moment. A call works in both directions and may pass through any number of other farms.',
    'Lines are only added and never taken away. Both operations are called with two different farms.',
  ],
  call: {
    kind: 'class',
    name: 'PhoneNet',
    takes: {
      n: { type: 'int', label: 'Farms', min: 2, max: 25000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 24999, least: 1, upTo: 50000, most: 14 },
    },
    does: { addLine: { takes: { a: 'int', b: 'int' } }, canCall: { takes: { a: 'int', b: 'int' }, gives: 'bool' } },
    valid({ n, calls }) {
      for (const [verb, a, b] of calls) {
        if (Math.max(a, b) >= n) return `There is no farm ${Math.max(a, b)}. With ${n} farms the last one is ${n - 1}.`
        if (a === b) return `${verb} ${a} ${b}: take two different farms.`
      }
    },
  },
  examples: [
    { in: { n: 5, calls: [['addLine', 0, 1], ['addLine', 2, 3], ['canCall', 0, 3], ['addLine', 1, 2], ['canCall', 0, 3], ['addLine', 0, 2], ['canCall', 4, 1], ['addLine', 3, 4], ['canCall', 4, 0]] }, out: [null, null, false, null, true, null, false, null, true], why: 'There are 5 farms. 0 reaches 3 only after the line between 1 and 2 is there, and then without a line of its own. Farm 4 gets its first line at the very end.' },
    { in: { n: 3, calls: [['addLine', 0, 1], ['addLine', 2, 1], ['canCall', 0, 2]] }, out: [null, null, true], why: 'There are 3 farms. Both 0 and 2 have a line to 1, so 0 can call 2.' },
  ],
  limits: [
    { is: '2 to 25,000 farms', so: 'Going through all farms at each new line can add up to more than 600 million steps.' },
    { is: 'Up to 50,000 calls', so: 'Each of them should take a few steps only, however many lines there are.' },
    { is: 'A second line between the same farms is possible', met: ({ calls }) => { const lines = calls.filter(([verb]) => verb === 'addLine').map(([, a, b]) => `${Math.min(a, b)} ${Math.max(a, b)}`); return new Set(lines).size < lines.length } },
  ],
  hints: [
    'You are never asked which way a call takes, only whether there is one. What is the least you have to know about each farm to answer that?',
    'If every farm knows the name of its group, a question is a single comparison. What has to happen when a line connects two groups?',
    'It is enough that each farm knows one other farm of its group, as long as following these hints always ends at the same farm. How do you then join two groups with a single change?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'farms and lines' } },
    *steps({ n, calls }) {
      const nodes = Array.from({ length: n }, (_, i) => i), lines = (k) => calls.slice(0, k).filter(([verb]) => verb === 'addLine').map(([, a, b]) => [a, b])
      const draw = (say, k, tone = {}, paths = {}, vars = {}) => ({ say, vars, graph: { nodes, edges: lines(k), tone, paths } })
      yield draw('There are 5 farms. A class is needed that knows at every moment who can call whom.', 0)
      yield draw('addLine(0, 1) and addLine(2, 3) lay two lines.', 2, { now: [0, 1, 2, 3] }, { now: [[0, 1], [2, 3]] })
      yield draw('canCall(0, 3): no line leads from the group of 0 to the group of 3. The answer is false.', 2, { good: [0, 1], bad: [3] }, {}, { answer: false })
      yield draw('Now addLine(1, 2) connects the two groups.', 4, { now: [1, 2] }, { now: [[1, 2]] })
      yield draw('canCall(0, 3) again. There is still no direct line, but the call can pass through 1 and 2. The answer is true.', 4, { good: [0, 1, 2, 3] }, { good: [[0, 1], [1, 2], [2, 3]] }, { answer: true })
      yield draw('A line inside a group, such as addLine(0, 2), changes no answer.', 6, { good: [0, 1, 2, 3] }, { gone: [[0, 2]] })
      yield draw('Lines and questions come mixed. Every question is about the lines laid until then, not about later ones.', 9)
    },
  },
  cases: [
    { name: 'Only a question', in: { n: 2, calls: [['canCall', 0, 1]] } },
    { name: 'One line', in: { n: 2, calls: [['addLine', 1, 0], ['canCall', 0, 1], ['canCall', 1, 0]] } },
    { name: 'The same line twice', in: { n: 3, calls: [['addLine', 0, 2], ['addLine', 2, 0], ['canCall', 2, 1], ['canCall', 0, 2]] } },
    { name: 'A chain from both ends', in: { n: 6, calls: [['addLine', 0, 1], ['addLine', 5, 4], ['addLine', 1, 2], ['addLine', 4, 3], ['canCall', 0, 5], ['addLine', 3, 2], ['canCall', 0, 5], ['canCall', 5, 1]] } },
    { name: 'All lines lead to one farm', in: { n: 7, calls: [['addLine', 0, 6], ['addLine', 1, 6], ['addLine', 2, 6], ['addLine', 3, 6], ['canCall', 0, 3], ['canCall', 1, 4], ['addLine', 6, 4], ['canCall', 4, 1]] } },
    { name: 'Two large groups meet', in: { n: 8, calls: [['addLine', 0, 1], ['addLine', 2, 1], ['addLine', 2, 3], ['addLine', 4, 5], ['addLine', 6, 5], ['addLine', 6, 7], ['canCall', 3, 7], ['addLine', 7, 0], ['canCall', 3, 4], ['canCall', 6, 2]] } },
    { name: 'A ring', in: { n: 4, calls: [['addLine', 0, 1], ['addLine', 1, 2], ['addLine', 2, 3], ['addLine', 3, 0], ['canCall', 1, 3]] } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ? size >> 1 : r.int(3, 8), pair = () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }
    return { n, calls: r.list(size ?? r.int(4, 14), () => [r.chance(0.55) ? 'addLine' : 'canCall', ...pair()]) }
  },
  worst: (size) => { const n = Math.floor(size / 2); return { n, calls: Array.from({ length: size }, (_, i) => (i < n - 1 ? ['addLine', i, i + 1] : ['canCall', 0, n - 1])) } },

  approaches: [
    {
      id: 'search-for-each-question',
      name: 'Search a way for each question',
      time: 'O(q · (n + q))', space: 'O(n + q)',
      cost: 'With q calls there are at most q lines. A new line costs one step, but each question may have to walk over all farms and all lines.',
      idea: [
        'Keep only the lines, as a list of neighbours for each farm. `addLine` writes each of the two farms into the list of the other.',
        '`canCall` starts at `a` and visits everything that hangs together with it: first the neighbours, then their neighbours, and so on. If `b` turns up, the answer is true. If nothing new is left, it is false.',
      ],
      right: 'The search follows every line laid so far and marks each farm it comes to. So at its end exactly those farms carry a mark that `a` can call at this moment. If `b` is not among them, there is no way to it.',
      use: 'When there are few questions, or when lines can also be taken away: then the two faster ways here do not work.',
      views: { graph: { type: 'graph', label: 'farms and lines' }, waiting: { type: 'stack', label: 'found, still to ask for neighbours' } },
      *steps({ n, calls }) {
        const near = Array.from({ length: n }, () => []), nodes = near.map((_, i) => i), edges = [], out = []
        const draw = (at, say, tone = {}, paths = {}, waiting = [], vars = {}) => ({ at, say, vars, graph: { nodes, edges, tone, paths }, waiting: { cells: waiting, tone: { pair: places(waiting) } } })
        yield draw('begin', `${n} farms, and each of them has an empty list of neighbours.`)
        for (const [verb, a, b] of calls) {
          if (verb === 'addLine') {
            near[a].push(b)
            near[b].push(a)
            edges.push([a, b])
            out.push(null)
            yield draw('add', `addLine(${a}, ${b}): write ${b} into the list of ${a}, and ${a} into the list of ${b}.`, { now: [a, b] }, { now: [[a, b]] })
            continue
          }
          const found = new Set([a]), waiting = [a]
          let answer = false
          yield draw('ask', `canCall(${a}, ${b}): start a search at ${a}.`, { now: [a] }, {}, waiting)
          while (waiting.length) {
            const farm = waiting.pop()
            if (farm === b) { answer = true; break }
            const fresh = near[farm].filter((x, i) => !found.has(x) && near[farm].indexOf(x) === i)
            for (const other of fresh) { found.add(other); waiting.push(other) }
            yield draw(fresh.length ? ['visit', 'new'] : 'visit', fresh.length ? `${farm} is not ${b}. Its lines lead to something new: ${list(fresh)}.` : near[farm].length ? `${farm} is not ${b}, and its lines lead to nothing new.` : `${farm} is not ${b}, and it has no lines.`, { good: [...found], pair: waiting, now: [farm] }, { now: fresh.map((x) => [farm, x]) }, waiting)
          }
          out.push(answer)
          yield draw(answer ? 'yes' : 'no', answer ? `${b} turns up. So ${a} can call ${b}: true.` : `Nothing is left to visit, and ${b} never turned up: false.`, answer ? { good: [...found] } : { good: [...found], bad: [b] }, {}, waiting, { answer })
        }
        return out
      },
      code: {
        python: `
class PhoneNet:
    def __init__(self, n):
        self.near = [[] for _ in range(n)]     #@ begin

    def add_line(self, a, b):
        self.near[a].append(b)                 #@ add
        self.near[b].append(a)                 #@ add

    def can_call(self, a, b):
        found = {a}                            #@ ask
        waiting = [a]                          #@ ask
        while waiting:
            farm = waiting.pop()               #@ visit
            if farm == b:                      #@ yes
                return True                    #@ yes
            for other in self.near[farm]:      #@ visit
                if other not in found:         #@ visit
                    found.add(other)           #@ new
                    waiting.append(other)      #@ new
        return False                           #@ no
`,
        js: `
class PhoneNet {
  constructor(n) {
    this.near = Array.from({ length: n }, () => []);   //@ begin
  }

  addLine(a, b) {
    this.near[a].push(b);                      //@ add
    this.near[b].push(a);                      //@ add
  }

  canCall(a, b) {
    const found = new Set([a]);                //@ ask
    const waiting = [a];                       //@ ask
    while (waiting.length > 0) {
      const farm = waiting.pop();              //@ visit
      if (farm === b) return true;             //@ yes
      for (const other of this.near[farm]) {   //@ visit
        if (!found.has(other)) {               //@ visit
          found.add(other);                    //@ new
          waiting.push(other);                 //@ new
        }
      }
    }
    return false;                              //@ no
  }
}
`,
        java: `
import java.util.*;

class PhoneNet {
  private final List<List<Integer>> near = new ArrayList<>();   //@ begin

  PhoneNet(int n) {
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());   //@ begin
  }

  void addLine(int a, int b) {
    near.get(a).add(b);                        //@ add
    near.get(b).add(a);                        //@ add
  }

  boolean canCall(int a, int b) {
    boolean[] found = new boolean[near.size()];   //@ ask
    found[a] = true;                           //@ ask
    Deque<Integer> waiting = new ArrayDeque<>();   //@ ask
    waiting.push(a);                           //@ ask
    while (!waiting.isEmpty()) {
      int farm = waiting.pop();                //@ visit
      if (farm == b) return true;              //@ yes
      for (int other : near.get(farm)) {       //@ visit
        if (!found[other]) {                   //@ visit
          found[other] = true;                 //@ new
          waiting.push(other);                 //@ new
        }
      }
    }
    return false;                              //@ no
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PhoneNet {
  vector<vector<int>> near;                    //@ begin

 public:
  PhoneNet(int n) : near(n) {}                 //@ begin

  void addLine(int a, int b) {
    near[a].push_back(b);                      //@ add
    near[b].push_back(a);                      //@ add
  }

  bool canCall(int a, int b) {
    vector<bool> found(near.size(), false);    //@ ask
    found[a] = true;                           //@ ask
    vector<int> waiting{a};                    //@ ask
    while (!waiting.empty()) {
      int farm = waiting.back();               //@ visit
      waiting.pop_back();                      //@ visit
      if (farm == b) return true;              //@ yes
      for (int other : near[farm]) {           //@ visit
        if (!found[other]) {                   //@ visit
          found[other] = true;                 //@ new
          waiting.push_back(other);            //@ new
        }
      }
    }
    return false;                              //@ no
  }
};
`,
      },
    },
    {
      id: 'number-for-each-group',
      name: 'Give every farm the number of its group',
      time: 'O(n² + q)', space: 'O(n)',
      cost: 'A question compares two numbers. A line that joins two groups goes through all n farms, and that can happen n - 1 times, because each time there is one group less.',
      idea: [
        'The lines themselves are not needed at all. For each farm keep the number of its group. In the beginning every farm is its own group, with its own number.',
        'When a line connects two groups, one of the two numbers has to go: go through all farms and give each farm of the second group the number of the first. A question then only asks whether two numbers are equal.',
      ],
      right: 'Two farms have the same number exactly when a chain of lines connects them. This is true at the start, and each new line keeps it true: it connects everybody in one group with everybody in the other, and all of them get the same number in the same moment.',
      use: 'When questions are very frequent and new lines are rare. It also tells you directly which farms belong to a group.',
      views: { graph: { type: 'graph', label: 'farms and lines' }, group: { type: 'row', label: 'for each farm: the number of its group' } },
      *steps({ n, calls }) {
        const group = Array.from({ length: n }, (_, i) => i), nodes = [...group], edges = [], out = []
        const draw = (at, say, tone = {}, paths = {}, vars = {}) => ({ at, say, vars, graph: { nodes, edges, tone, paths }, group: { cells: group, tone } })
        yield draw('begin', `Every farm is a group of its own: farm 0 has number 0, farm 1 has number 1, and so on.`)
        for (const [verb, a, b] of calls) {
          const from = group[b], to = group[a]
          if (verb === 'canCall') {
            out.push(from === to)
            yield draw('ask', `canCall(${a}, ${b}): ${from === to ? `both have the number ${to}. The answer is true.` : `${a} has the number ${to}, but ${b} has ${from}. The answer is false.`}`, from === to ? { good: [a, b] } : { bad: [a, b] }, {}, { answer: from === to })
            continue
          }
          edges.push([a, b])
          out.push(null)
          yield draw(from === to ? ['add', 'same'] : 'add', from === to ? `addLine(${a}, ${b}): both have the number ${to} already, so there is nothing to do.` : `addLine(${a}, ${b}): group ${from} has to become part of group ${to}.`, from === to ? { kept: [a, b] } : { now: [a, b] }, { now: [[a, b]] })
          if (from === to) continue
          const moved = nodes.filter((i) => group[i] === from)
          for (const i of moved) group[i] = to
          yield draw('write', `Go through all ${n} farms. ${list(moved)} had the number ${from} and ${moved.length === 1 ? 'gets' : 'get'} ${to}.`, { pair: nodes.filter((i) => group[i] === to), now: moved })
        }
        return out
      },
      code: {
        python: `
class PhoneNet:
    def __init__(self, n):
        self.group = list(range(n))            #@ begin

    def add_line(self, a, b):
        to, gone = self.group[a], self.group[b]   #@ add
        if to == gone:                         #@ add
            return                             #@ same
        for farm in range(len(self.group)):    #@ write
            if self.group[farm] == gone:       #@ write
                self.group[farm] = to          #@ write

    def can_call(self, a, b):
        return self.group[a] == self.group[b]  #@ ask
`,
        js: `
class PhoneNet {
  constructor(n) {
    this.group = Array.from({ length: n }, (_, farm) => farm);   //@ begin
  }

  addLine(a, b) {
    const group = this.group, to = group[a], gone = group[b];   //@ add
    if (to === gone) return;                   //@ add same
    for (let farm = 0; farm < group.length; farm++) {   //@ write
      if (group[farm] === gone) group[farm] = to;   //@ write
    }
  }

  canCall(a, b) {
    return this.group[a] === this.group[b];    //@ ask
  }
}
`,
        java: `
class PhoneNet {
  private final int[] group;                   //@ begin

  PhoneNet(int n) {
    group = new int[n];                        //@ begin
    for (int farm = 0; farm < n; farm++) group[farm] = farm;   //@ begin
  }

  void addLine(int a, int b) {
    int to = group[a], gone = group[b];        //@ add
    if (to == gone) return;                    //@ add same
    for (int farm = 0; farm < group.length; farm++) {   //@ write
      if (group[farm] == gone) group[farm] = to;   //@ write
    }
  }

  boolean canCall(int a, int b) {
    return group[a] == group[b];               //@ ask
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

class PhoneNet {
  vector<int> group;                           //@ begin

 public:
  PhoneNet(int n) : group(n) {                 //@ begin
    iota(group.begin(), group.end(), 0);       //@ begin
  }

  void addLine(int a, int b) {
    int to = group[a], gone = group[b];        //@ add
    if (to == gone) return;                    //@ add same
    for (int& number : group) {                //@ write
      if (number == gone) number = to;         //@ write
    }
  }

  bool canCall(int a, int b) {
    return group[a] == group[b];               //@ ask
  }
};
`,
      },
    },
    {
      id: 'trees-with-short-ways',
      name: 'Hang the groups together as trees',
      time: 'O((n + q) · α(n))', space: 'O(n)',
      cost: 'Setting up takes n steps. After that a call takes α(n) steps on average, and α(n) stays below 5 for every number of farms there could ever be.',
      idea: [
        'Each farm remembers just one other farm, its `parent`. Follow the parents and you come to the top of the group, a farm that is its own parent. Two farms are in the same group if they have the same top.',
        'To join two groups, only one entry changes: one top gets the other as its parent. Take the top of the smaller group for that, so that the ways up stay short.',
        'While climbing, hang every farm you pass directly below its grandparent. This costs next to nothing and shortens the way for all later calls.',
      ],
      right: 'Hanging one top below the other gives all farms of both groups the same top, and no farm outside them is touched. Hanging a farm below its grandparent does not change its top at all. So equal tops always mean that the lines laid until now connect the two farms.',
      use: 'The usual choice when things only grow together: networks, areas of a picture, or the links of a cheapest network. It cannot take a line away again.',
      views: { graph: { type: 'graph', label: 'farms and lines' }, trees: { type: 'sets', label: 'an arrow leads to the parent' } },
      *steps({ n, calls }) {
        const parent = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1), nodes = [...parent], edges = [], out = []
        const draw = (at, say, tone = {}, paths = {}, vars = {}) => ({
          at, say, vars, graph: { nodes, edges, tone, paths },
          trees: { parent, tone, notes: Object.fromEntries(nodes.filter((i) => parent[i] === i).map((i) => [i, `size ${size[i]}`])) },
        })
        const climb = (x) => {
          const moved = []
          while (parent[x] !== x) {
            if (parent[parent[x]] !== parent[x]) { parent[x] = parent[parent[x]]; moved.push([x, parent[x]]) }
            x = parent[x]
          }
          return [x, moved]
        }
        yield draw('begin', 'Every farm is its own parent, so it is the top of a group of size 1.')
        for (const [verb, a, b] of calls) {
          const [[ta, ma], [tb, mb]] = [climb(a), climb(b)], moved = [...ma, ...mb], way = a === ta && b === tb ? ['climb'] : ['climb', 'up']
          const up = `${a === ta ? `${a} is a top itself` : `The top of ${a} is ${ta}`}, ${b === tb ? `${b} ${a === ta ? 'too' : 'is a top itself'}` : `the top of ${b} is ${tb}`}.${moved.length ? ` On the way ${moved[0][0]} moves up and now hangs below ${moved[0][1]}.` : ''}`
          if (verb === 'canCall') {
            yield draw([...way, 'ask'], `canCall(${a}, ${b}): climb from both. ${up}`, { now: [a, b], pair: [ta, tb].filter((x) => x !== a && x !== b) })
            out.push(ta === tb)
            yield draw('ask', ta === tb ? `Both ways end at ${ta}, so the two are in one group: true.` : `The ways end at different tops, ${ta} and ${tb}: false.`, ta === tb ? { good: [a, b, ta] } : { bad: [ta, tb] }, {}, { answer: ta === tb })
            continue
          }
          edges.push([a, b])
          out.push(null)
          yield draw([...way, 'add'], `addLine(${a}, ${b}): climb from both. ${up}`, { now: [a, b], pair: [ta, tb].filter((x) => x !== a && x !== b) }, { now: [[a, b]] })
          if (ta === tb) { yield draw(['add', 'same'], `Both have the top ${ta}. They are in one group already, so nothing changes.`, { kept: [ta] }, { now: [[a, b]] }); continue }
          const [large, small] = size[ta] < size[tb] ? [tb, ta] : [ta, tb]
          const say = size[ta] === size[tb] ? `Both groups have size ${size[ta]}, so either top may go below the other. Hang ${small} below ${large}.` : `The group of ${small} is smaller, ${size[small]} against ${size[large]}. Hang ${small} below ${large}.`
          parent[small] = large
          size[large] += size[small]
          yield draw(large === tb ? ['join', 'swap'] : 'join', say, { good: [large, small] }, { now: [[a, b]] })
        }
        yield draw('ask', `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class PhoneNet:
    def __init__(self, n):
        self.parent = list(range(n))           #@ begin
        self.size = [1] * n                    #@ begin

    def top(self, farm):
        parent = self.parent
        while parent[farm] != farm:            #@ climb
            parent[farm] = parent[parent[farm]]   #@ up
            farm = parent[farm]                #@ up
        return farm                            #@ climb

    def add_line(self, a, b):
        a, b = self.top(a), self.top(b)        #@ add
        if a == b:                             #@ add
            return                             #@ same
        if self.size[a] < self.size[b]:        #@ join
            a, b = b, a                        #@ swap
        self.parent[b] = a                     #@ join
        self.size[a] += self.size[b]           #@ join

    def can_call(self, a, b):
        return self.top(a) == self.top(b)      #@ ask
`,
        js: `
class PhoneNet {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, farm) => farm);   //@ begin
    this.size = Array(n).fill(1);              //@ begin
  }

  top(farm) {
    const parent = this.parent;
    while (parent[farm] !== farm) {            //@ climb
      parent[farm] = parent[parent[farm]];     //@ up
      farm = parent[farm];                     //@ up
    }
    return farm;                               //@ climb
  }

  addLine(p, q) {
    let a = this.top(p), b = this.top(q);      //@ add
    if (a === b) return;                       //@ add same
    if (this.size[a] < this.size[b]) [a, b] = [b, a];   //@ join swap
    this.parent[b] = a;                        //@ join
    this.size[a] += this.size[b];              //@ join
  }

  canCall(a, b) {
    return this.top(a) === this.top(b);        //@ ask
  }
}
`,
        java: `
import java.util.*;

class PhoneNet {
  private final int[] parent, size;            //@ begin

  PhoneNet(int n) {
    parent = new int[n];                       //@ begin
    size = new int[n];                         //@ begin
    for (int farm = 0; farm < n; farm++) parent[farm] = farm;   //@ begin
    Arrays.fill(size, 1);                      //@ begin
  }

  private int top(int farm) {
    while (parent[farm] != farm) {             //@ climb
      parent[farm] = parent[parent[farm]];     //@ up
      farm = parent[farm];                     //@ up
    }
    return farm;                               //@ climb
  }

  void addLine(int p, int q) {
    int a = top(p), b = top(q);                //@ add
    if (a == b) return;                        //@ add same
    if (size[a] < size[b]) {                   //@ join
      int t = a; a = b; b = t;                 //@ swap
    }
    parent[b] = a;                             //@ join
    size[a] += size[b];                        //@ join
  }

  boolean canCall(int a, int b) {
    return top(a) == top(b);                   //@ ask
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

class PhoneNet {
  vector<int> parent, size;                    //@ begin

  int top(int farm) {
    while (parent[farm] != farm) {             //@ climb
      parent[farm] = parent[parent[farm]];     //@ up
      farm = parent[farm];                     //@ up
    }
    return farm;                               //@ climb
  }

 public:
  PhoneNet(int n) : parent(n), size(n, 1) {    //@ begin
    iota(parent.begin(), parent.end(), 0);     //@ begin
  }

  void addLine(int p, int q) {
    int a = top(p), b = top(q);                //@ add
    if (a == b) return;                        //@ add same
    if (size[a] < size[b]) swap(a, b);         //@ join swap
    parent[b] = a;                             //@ join
    size[a] += size[b];                        //@ join
  }

  bool canCall(int a, int b) {
    return top(a) == top(b);                   //@ ask
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Knows only the direct lines',
      js: `
class PhoneNet {
  constructor() { this.lines = new Set(); }
  addLine(a, b) { this.lines.add(a + ' ' + b); this.lines.add(b + ' ' + a); }
  canCall(a, b) { return this.lines.has(a + ' ' + b); }
}
`,
    },
    {
      name: 'Hangs up the farms of the line instead of their tops',
      js: `
class PhoneNet {
  constructor(n) { this.parent = Array.from({ length: n }, (_, i) => i); }
  top(x) { while (this.parent[x] !== x) x = this.parent[x]; return x; }
  addLine(a, b) { if (this.top(a) !== this.top(b)) this.parent[b] = a; }
  canCall(a, b) { return this.top(a) === this.top(b); }
}
`,
    },
    {
      name: 'Gives the new number only to the one farm',
      js: `
class PhoneNet {
  constructor(n) { this.group = Array.from({ length: n }, (_, i) => i); }
  addLine(a, b) { this.group[b] = this.group[a]; }
  canCall(a, b) { return this.group[a] === this.group[b]; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking only for a direct line', text: 'A call can pass through other farms. Whoever keeps only the pairs with a line of their own misses all the longer ways.', wrong: 'Knows only the direct lines', shows: { n: 3, calls: [['addLine', 0, 1], ['addLine', 1, 2], ['canCall', 0, 2]] } },
    { title: 'Joining the farms instead of their tops', text: 'If `b` has a parent already, a new entry in `parent[b]` tears it away from its old group. Climb to both tops first and change the entry of a top.', wrong: 'Hangs up the farms of the line instead of their tops', shows: { n: 3, calls: [['addLine', 0, 1], ['addLine', 2, 1], ['canCall', 0, 1]] } },
    { title: 'Renaming only one farm', text: 'With group numbers, the whole group of `b` has to get the new number. If only `b` gets it, the others of its group are left behind.', wrong: 'Gives the new number only to the one farm', shows: { n: 4, calls: [['addLine', 0, 1], ['addLine', 2, 3], ['addLine', 1, 2], ['canCall', 0, 3]] } },
    { title: 'Letting the trees grow into chains', text: 'If you always hang the first top below the second, without looking at the sizes and without shortening the ways, a group can become one long chain. Then every climb is as slow as a search.' },
  ],
  questions: [
    { q: 'What do “quick find” and “quick union” mean?', a: 'They are names for the two ideas here. With a number for each farm, finding the group is one step and joining is slow. With parents, joining is one change and finding means climbing. Short trees make both quick.' },
    { q: 'Do I need both tricks, the size and the shorter ways?', a: 'Each alone already gives O(log n) per call, the shorter ways on average over all calls. Together they come to α(n), which is practically constant. Both take only a line or two.' },
    { q: 'What is α(n)?', a: 'The inverse of the Ackermann function, which grows faster than anything you can write with ordinary powers. So α grows incredibly slowly: for all numbers of points that fit into a computer it is at most 4.' },
    { q: 'What if lines can be cut again?', a: 'The trees do not remember which line joined them, so they cannot be taken apart. If all calls are known beforehand and no line is laid after the first cut, read the calls from that cut on backwards. Begin with the lines that are left at the end, and each cut becomes a new line. Otherwise you search anew, or use a much more complicated structure.' },
    { q: 'How do I count the groups at the same time?', a: 'Begin with `n` and take away 1 whenever two different tops are joined. The number is then ready at any moment.' },
  ],
  related: ['count-connected-groups', 'is-there-a-circle-of-links', 'is-there-a-way-between-two-points', 'can-the-points-be-split-into-two-camps'],
}
