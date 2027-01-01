const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const houses = (list) => (list.length === 1 ? `house ${list[0]}` : `houses ${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// Which houses each one feeds, and a walk that comes to every house after the one that feeds it
function pipes(waterFrom) {
  const feeds = waterFrom.map(() => []), spring = waterFrom.indexOf(-1), order = spring < 0 ? [] : [spring]
  waterFrom.forEach((p, i) => feeds[p]?.push(i))
  for (let i = 0; i < order.length; i++) order.push(...feeds[order[i]])
  const behind = (v) => [v, ...feeds[v].flatMap(behind)]
  return { feeds, spring, order, behind, tree: (tone = {}, notes) => ({ cells: range(0, waterFrom.length), kids: feeds, root: spring, tone, ...(notes ? { notes } : {}) }) }
}
const wayBack = (waterFrom, v) => { const out = []; for (; v >= 0; v = waterFrom[v]) out.push(v); return out }

export default {
  rank: 291,
  title: 'Size of every subtree',
  also: ['subtree sizes', 'count descendants of every node', 'number of nodes below each node'],
  level: 'easy',
  sections: ['binary-trees'],
  tags: ['tree', 'depth-first search', 'counting', 'topological order'],
  topics: ['trees', 'graph-traversal'],
  about: 'Every node of a tree knows only its parent. Say for each one how many nodes hang below it, itself included.',

  task: [
    'A village gets its water from one spring. It rises in the garden of one house, and from there pipes lead from house to house. `waterFrom[i]` is the house from which house `i` gets its water. The house with the spring has -1.',
    'In each house there is a valve. When it is closed, this house has no water, and neither has any house that gets its water through it, directly or over others. Return a list that says for each house: how many houses are without water when its valve is closed?',
  ],
  call: {
    name: 'housesCutOff',
    takes: { waterFrom: { type: 'int[]', label: 'Water comes from house', min: -1, max: 49999, least: 1, upTo: 50000, most: 9 } },
    gives: 'int[]',
    valid({ waterFrom }) {
      if (waterFrom.filter((p) => p === -1).length !== 1) return 'Exactly one house has the spring. Write -1 there.'
      if (waterFrom.some((p) => p >= waterFrom.length)) return `The houses have the numbers 0 to ${waterFrom.length - 1}.`
      if (pipes(waterFrom).order.length < waterFrom.length) return 'Some houses pass the water round in a circle. Every house has to get it from the spring.'
      return undefined
    },
  },
  examples: [
    { in: { waterFrom: [6, 3, 4, -1, 6, 1, 3, 1, 4] }, out: [1, 3, 1, 9, 3, 1, 5, 1, 1], why: 'Through house 6 flows the water for 0, 4, 2 and 8. With itself that makes 5. The spring is in house 3, so its valve cuts off all 9.' },
    { in: { waterFrom: [1, 2, -1] }, out: [1, 2, 3], why: 'One pipe after the other, from 2 to 1 to 0. The nearer to the spring, the more houses depend on the valve.' },
    { in: { waterFrom: [-1, 0, 1, 1] }, out: [4, 3, 1, 1], why: 'House 1 passes the water on to 2 and 3. All of it comes from house 0.' },
  ],
  limits: [
    { is: '1 to 50,000 houses', so: 'Pipes may form one long row. Going back to the spring from every house then takes 1.25 billion steps.' },
    { is: 'The numbers say nothing about the order', so: 'House 0 may be at the far end and get its water from house 40,000. So counting from the last number down is not enough.', met: ({ waterFrom }) => waterFrom.some((p, i) => p > i) && waterFrom.some((p, i) => p >= 0 && p < i) },
  ],
  hints: [
    'Take one house at the end of a pipe. Which valves could cut it off? What would you add to them?',
    'Now take a house that feeds two others, and say you know the numbers of those two. How do you get the number of this one?',
    'So each house needs the finished numbers of the houses it feeds. Which houses can begin? Who can be next?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the spring on top, pipes lead downwards' } },
    *steps({ waterFrom }) {
      const { tree, behind } = pipes(waterFrom), draw = (say, tone, notes) => ({ say, tree: tree(tone, notes) })
      yield draw('Nine houses. The spring is in house 3, and the water flows downwards along the lines.', { now: [3] })
      yield draw('Close the valve in 4. Then 4 itself has no water, and neither have 2 and 8 behind it. That makes 3 houses.', { now: [4], bad: [2, 8] }, { 4: 3 })
      yield draw('Close the valve in 6. Now 0 and 4 are dry, and with 4 also 2 and 8. That makes 5 houses.', { now: [6], bad: behind(6).slice(1) }, { 4: 3, 6: 5 })
      yield draw('A house at the end of a pipe cuts off only itself, so its number is 1.', { now: [0, 2, 5, 7, 8] }, { 4: 3, 6: 5, 0: 1, 2: 1, 5: 1, 7: 1, 8: 1 })
      yield draw('Return the number for every house, in the order of the house numbers.', {}, [1, 3, 1, 9, 3, 1, 5, 1, 1])
    },
  },
  cases: [
    { name: 'A single house', in: { waterFrom: [-1] } },
    { name: 'Two houses', in: { waterFrom: [1, -1] } },
    { name: 'All get it from the spring', in: { waterFrom: [4, 4, 4, 4, -1, 4] } },
    { name: 'One long row upwards', in: { waterFrom: [-1, 0, 1, 2, 3, 4, 5] } },
    { name: 'One long row downwards', in: { waterFrom: [1, 2, 3, 4, 5, 6, -1] } },
    { name: 'Two branches of different length', in: { waterFrom: [-1, 0, 0, 1, 3, 4] } },
    { name: 'Row with a branch at the end', in: { waterFrom: [3, 3, 0, -1, 2, 2, 2] } },
    { name: 'Everybody feeds two', in: { waterFrom: range(0, 31).map((i) => (i ? (i - 1) >> 1 : -1)) } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 9) : n, near = r.chance(0.5), names = r.shuffle(range(0, count)), waterFrom = Array(count).fill(-1)
    for (let i = 1; i < count; i++) waterFrom[names[i]] = names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)]
    return { waterFrom }
  },
  worst: (n) => ({ waterFrom: range(0, n).map((i) => (i + 1 < n ? i + 1 : -1)) }),

  approaches: [
    {
      id: 'go-back-to-the-spring',
      name: 'Go back to the spring from every house',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each house costs as many steps as there are houses on its way to the spring. In one long row that is n / 2 on average, for n houses.',
      idea: [
        'Turn the question around. Which valves can cut off a certain house? Its own and each one on the way back to the spring, nobody else.',
        'So go this way for every house and add 1 to all houses on it.',
      ],
      right: 'House `x` depends on the valve in `v` exactly when `v` lies on the way from `x` to the spring, or is `x` itself. For every `x` we add 1 to all such `v`. In the end each house was counted once for every house that depends on it.',
      use: 'When the ways are short, for instance in a tree that branches a lot. Beside the answer it needs no memory at all.',
      views: { tree: { type: 'tree', label: 'in blue the way back to the spring' }, size: { type: 'row', label: 'houses cut off by each valve' } },
      *steps({ waterFrom }) {
        const { tree } = pipes(waterFrom), size = waterFrom.map(() => 0), n = size.length
        yield { at: 'begin', say: 'For each valve we count the houses that depend on it. All counts are 0 at first.', vars: {}, tree: tree(), size: { cells: size } }
        for (let v = 0; v < n; v++) {
          const way = wayBack(waterFrom, v)
          for (const w of way) size[w]++
          yield { at: ['house', 'count', 'back'], say: way.length === 1 ? `House ${v} has the spring. Only its own valve can cut it off. Add 1 there.` : `House ${v} gets its water ${way.length === 2 ? `straight from ${way[1]}` : `over ${way.slice(1).join(', ')}`}. Each of these ${way.length} valves can cut it off, so add 1 to each.`, vars: { house: v }, tree: tree({ now: [v], pair: way.slice(1) }), size: { cells: size, tone: { now: [v], pair: way.slice(1) } } }
        }
        yield { at: 'end', say: 'Every house has been counted at all valves it depends on. Pipes near the spring were walked again and again.', vars: {}, tree: tree(), size: { cells: size, tone: { good: range(0, n) } } }
        return size
      },
      code: {
        python: `
def houses_cut_off(water_from):
    size = [0] * len(water_from)          #@ begin
    for house in range(len(water_from)):  #@ house
        v = house
        while v >= 0:
            size[v] += 1                  #@ count
            v = water_from[v]             #@ back
    return size                           #@ end
`,
        js: `
function housesCutOff(waterFrom) {
  const size = waterFrom.map(() => 0);              //@ begin
  for (let house = 0; house < waterFrom.length; house++) {   //@ house
    let v = house;
    while (v >= 0) {
      size[v]++;                                    //@ count
      v = waterFrom[v];                             //@ back
    }
  }
  return size;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] housesCutOff(int[] waterFrom) {
    int[] size = new int[waterFrom.length];         //@ begin
    for (int house = 0; house < waterFrom.length; house++) {   //@ house
      int v = house;
      while (v >= 0) {
        size[v]++;                                  //@ count
        v = waterFrom[v];                           //@ back
      }
    }
    return size;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> housesCutOff(const vector<int>& waterFrom) {
  int n = waterFrom.size();
  vector<int> size(n);                              //@ begin
  for (int house = 0; house < n; house++) {         //@ house
    int v = house;
    while (v >= 0) {
      size[v]++;                                    //@ count
      v = waterFrom[v];                             //@ back
    }
  }
  return size;                                      //@ end
}
`,
      },
    },
    {
      id: 'walk-once-and-add-backwards',
      name: 'Walk down once, add up on the way back',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each house is written down once, visited once on the way back and handed on once.',
      idea: [
        'The number of a house is 1 for itself plus the numbers of all houses it feeds directly. So those have to be finished before.',
        'Walk from the spring along the pipes and write down the houses in the order you come to them. Each house then stands behind the one that feeds it.',
        'Go through this list from the back. Every house adds its number to the house it gets its water from.',
      ],
      right: 'In the list a house stands before all houses it feeds. Read from the back, these come first. So when it is the turn of a house, everything behind it has been added already, and it hands on its final number. Each house reaches the numbers above it exactly once, as part of the house in between.',
      use: 'When you need the lists of the houses below anyway, or several sums for every house. The order can be used again for each of them.',
      views: { tree: { type: 'tree', label: 'the spring on top' }, order: { type: 'row', label: 'order of the walk' }, size: { type: 'row', label: 'size of each house so far' } },
      *steps({ waterFrom }) {
        const { tree, order, feeds, behind } = pipes(waterFrom), n = order.length, size = waterFrom.map(() => 1), done = []
        const draw = (at, say, tone, row, marks, vars = {}) => ({ at, say, vars, tree: tree(tone), order: { cells: order, tone: row }, size: { cells: size, tone: marks } })
        yield draw('walk', `Wanted is a sequence in which each house stands behind the one that feeds it. Walk from the spring: ${order.join(', ')}.`, { now: [order[0]] }, { now: [0] }, {})
        yield draw('begin', 'size says how many houses a valve cuts off. Each house counts itself, so begin with 1. Now go through the list from the back.', {}, {}, { pair: range(0, n) })
        for (let i = n - 1; i > 0; i--) {
          const v = order[i], p = waterFrom[v], own = size[v]
          size[p] += own
          yield draw('add', `${feeds[v].length ? `All that house ${v} feeds was further back in the list, so its ${own} is final` : `House ${v} feeds nobody, so it keeps the 1`}. Add it to house ${p}, which has ${size[p]} now.`, { pair: behind(v), now: [p], kept: done.filter((x) => !behind(v).includes(x)) }, { pair: [i], kept: range(i + 1, n) }, { pair: [v], now: [p] }, { v, p })
          done.push(v)
        }
        yield draw('end', `Only the spring is left. Its ${size[order[0]]} ${n === 1 ? 'is the single house' : 'are all houses'}. The numbers are complete.`, { good: range(0, n) }, {}, { good: range(0, n) })
        return size
      },
      code: {
        python: `
def houses_cut_off(water_from):
    n = len(water_from)
    feeds = [[] for _ in range(n)]
    for i, p in enumerate(water_from):
        if p >= 0:
            feeds[p].append(i)
    order = [water_from.index(-1)]
    for v in order:
        order.extend(feeds[v])            #@ walk

    size = [1] * n                        #@ begin
    for v in reversed(order[1:]):
        size[water_from[v]] += size[v]    #@ add
    return size                           #@ end
`,
        js: `
function housesCutOff(waterFrom) {
  const n = waterFrom.length, feeds = waterFrom.map(() => []);
  waterFrom.forEach((p, i) => { if (p >= 0) feeds[p].push(i); });
  const order = [waterFrom.indexOf(-1)];
  for (let i = 0; i < order.length; i++) {
    for (const w of feeds[order[i]]) order.push(w);   //@ walk
  }

  const size = Array(n).fill(1);                    //@ begin
  for (let i = n - 1; i > 0; i--) {
    size[waterFrom[order[i]]] += size[order[i]];    //@ add
  }
  return size;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] housesCutOff(int[] waterFrom) {
    int n = waterFrom.length, end = 0;
    List<List<Integer>> feeds = new ArrayList<>();
    for (int i = 0; i < n; i++) feeds.add(new ArrayList<>());
    int[] order = new int[n];
    for (int i = 0; i < n; i++) {
      if (waterFrom[i] < 0) order[end++] = i;
      else feeds.get(waterFrom[i]).add(i);
    }
    for (int i = 0; i < end; i++) {
      for (int w : feeds.get(order[i])) order[end++] = w;   //@ walk
    }

    int[] size = new int[n];
    Arrays.fill(size, 1);                           //@ begin
    for (int i = n - 1; i > 0; i--) {
      size[waterFrom[order[i]]] += size[order[i]];  //@ add
    }
    return size;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> housesCutOff(const vector<int>& waterFrom) {
  int n = waterFrom.size();
  vector<vector<int>> feeds(n);
  vector<int> order;
  for (int i = 0; i < n; i++) {
    if (waterFrom[i] < 0) order.push_back(i);
    else feeds[waterFrom[i]].push_back(i);
  }
  for (int i = 0; i < n; i++) {
    for (int w : feeds[order[i]]) order.push_back(w);   //@ walk
  }

  vector<int> size(n, 1);                           //@ begin
  for (int i = n - 1; i > 0; i--) {
    size[waterFrom[order[i]]] += size[order[i]];    //@ add
  }
  return size;                                      //@ end
}
`,
      },
    },
    {
      id: 'report-when-all-have-reported',
      name: 'Report as soon as all others have reported',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every house reports once, and each report is one addition and one subtraction. No lists of the houses below are needed.',
      idea: [
        'Count for each house how many it feeds directly. That is `missing`: so many reports still have to come in.',
        'Houses with 0 missing are at the end of a pipe. They can report at once and wait in a list.',
        'Whoever reports adds the own number to the house the water comes from, and there one report less is missing. When none is missing any more, that house goes to the end of the list and reports later itself.',
      ],
      right: 'A house gets into the list only when all it feeds have reported, so its number is complete. And everybody gets there: as long as some house has not reported, go down the pipes from it to one that has nobody below without a report. That one has 0 missing and is in the list.',
      use: 'When only the parents are given and you want to save the lists of children. The same procedure sorts tasks that depend on each other, and finds circles.',
      views: { tree: { type: 'tree', label: 'in blue who reports, in orange to whom' }, missing: { type: 'row', label: 'missing: reports still to come' }, size: { type: 'row', label: 'size of each house so far' } },
      *steps({ waterFrom }) {
        const { tree, feeds } = pipes(waterFrom), n = waterFrom.length, size = waterFrom.map(() => 1), missing = feeds.map((f) => f.length), waiting = range(0, n).filter((v) => !missing[v]), done = []
        const draw = (at, say, tone, left, marks, vars = {}) => ({ at, say, vars, tree: tree(tone), missing: { cells: missing, tone: left }, size: { cells: size, tone: marks } })
        yield draw('begin', 'A house can say its number once all houses it feeds have said theirs. missing counts how many of these reports are still to come.', {}, {}, {})
        yield draw('ready', `${houses(waiting).replace('h', 'H')} feed${waiting.length === 1 ? 's' : ''} nobody, so nothing is missing there. Begin with ${waiting.length === 1 ? 'it' : 'them'}.`, { good: waiting }, { good: waiting }, {})
        for (const v of waiting) {
          const p = waterFrom[v]
          if (p < 0) break
          size[p] += size[v]; missing[p]--
          const full = missing[p] === 0
          yield draw(full ? ['report', 'less', 'next'] : ['report', 'less'], `House ${v} reports its ${size[v]} to house ${p}, which has ${size[p]} now. ${full ? `No other report was missing. So house ${p} is complete and can report too.` : `${missing[p]} more missing there, so house ${p} has to wait.`}`, { kept: [...done], pair: [v], [full ? 'good' : 'now']: [p] }, { [full ? 'good' : 'now']: [p] }, { pair: [v], [full ? 'good' : 'now']: [p] }, { v, p })
          if (full) waiting.push(p)
          done.push(v)
        }
        yield draw('end', `The house with the spring is the last one. It reports to nobody, its number is ${size[waterFrom.indexOf(-1)]}. All are complete.`, { good: range(0, n) }, {}, { good: range(0, n) })
        return size
      },
      code: {
        python: `
def houses_cut_off(water_from):
    n = len(water_from)
    size, missing = [1] * n, [0] * n      #@ begin
    for p in water_from:
        if p >= 0:
            missing[p] += 1               #@ begin

    waiting = [v for v in range(n) if missing[v] == 0]   #@ ready
    for v in waiting:
        p = water_from[v]
        if p < 0:
            break
        size[p] += size[v]                #@ report
        missing[p] -= 1                   #@ less
        if missing[p] == 0:
            waiting.append(p)             #@ next
    return size                           #@ end
`,
        js: `
function housesCutOff(waterFrom) {
  const n = waterFrom.length;
  const size = Array(n).fill(1), missing = Array(n).fill(0);   //@ begin
  for (const p of waterFrom) if (p >= 0) missing[p]++;         //@ begin

  const waiting = [];
  for (let v = 0; v < n; v++) if (missing[v] === 0) waiting.push(v);   //@ ready
  for (let i = 0; i < waiting.length; i++) {
    const v = waiting[i], p = waterFrom[v];
    if (p < 0) break;
    size[p] += size[v];                             //@ report
    missing[p]--;                                   //@ less
    if (missing[p] === 0) waiting.push(p);          //@ next
  }
  return size;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] housesCutOff(int[] waterFrom) {
    int n = waterFrom.length, end = 0;
    int[] size = new int[n], missing = new int[n], waiting = new int[n];
    Arrays.fill(size, 1);                           //@ begin
    for (int p : waterFrom) if (p >= 0) missing[p]++;   //@ begin

    for (int v = 0; v < n; v++) if (missing[v] == 0) waiting[end++] = v;   //@ ready
    for (int i = 0; i < end; i++) {
      int v = waiting[i], p = waterFrom[v];
      if (p < 0) break;
      size[p] += size[v];                           //@ report
      missing[p]--;                                 //@ less
      if (missing[p] == 0) waiting[end++] = p;      //@ next
    }
    return size;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> housesCutOff(const vector<int>& waterFrom) {
  int n = waterFrom.size();
  vector<int> size(n, 1), missing(n), waiting;      //@ begin
  for (int p : waterFrom) if (p >= 0) missing[p]++; //@ begin

  for (int v = 0; v < n; v++) if (missing[v] == 0) waiting.push_back(v);   //@ ready
  for (size_t i = 0; i < waiting.size(); i++) {
    int v = waiting[i], p = waterFrom[v];
    if (p < 0) break;
    size[p] += size[v];                             //@ report
    missing[p]--;                                   //@ less
    if (missing[p] == 0) waiting.push_back(p);      //@ next
  }
  return size;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only the houses fed directly',
      js: `
function housesCutOff(waterFrom) {
  const size = waterFrom.map(() => 1);
  for (const p of waterFrom) if (p >= 0) size[p]++;
  return size;
}
`,
    },
    {
      name: 'Adds up from the last number to the first',
      js: `
function housesCutOff(waterFrom) {
  const size = waterFrom.map(() => 1);
  for (let v = waterFrom.length - 1; v >= 0; v--) {
    if (waterFrom[v] >= 0) size[waterFrom[v]] += size[v];
  }
  return size;
}
`,
    },
    {
      name: 'Hands on before all reports are in',
      js: `
function housesCutOff(waterFrom) {
  const n = waterFrom.length, size = Array(n).fill(1), fed = Array(n).fill(false), seen = Array(n).fill(false);
  for (const p of waterFrom) if (p >= 0) fed[p] = true;
  const waiting = [];
  for (let v = 0; v < n; v++) if (!fed[v]) waiting.push(v);
  for (const v of waiting) {
    const p = waterFrom[v];
    if (p < 0) continue;
    size[p] += size[v];
    if (!seen[p]) { seen[p] = true; waiting.push(p); }
  }
  return size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the direct neighbours', text: 'A closed valve also cuts off houses that are fed over others. Add the whole number of each house fed directly, not just 1 for it.', wrong: 'Counts only the houses fed directly', shows: { waterFrom: [-1, 0, 1] } },
    { title: 'Trusting the numbers of the houses', text: 'Going from the last number to the first works only if every house has a larger number than the one that feeds it. Nobody promises that here. Take the order from a walk, or wait until all reports are in.', wrong: 'Adds up from the last number to the first', shows: { waterFrom: [1, 2, -1] } },
    { title: 'Reporting after the first report', text: 'If a house feeds two others and hands on its number after the first one has reported, the second one gets lost further up. Count how many reports are missing.', wrong: 'Hands on before all reports are in', shows: { waterFrom: [-1, 0, 1, 1, 3] } },
    { title: 'Forgetting the house itself', text: 'Begin with 1 for each house, not with 0. If all begin with 0, every sum stays 0, because nobody has anything to hand on.' },
  ],
  questions: [
    { q: 'What is a subtree?', a: 'A node of a tree together with everything that hangs below it. Its size is the number of these nodes. The subtree of the root is the whole tree, that of a leaf is only the leaf.' },
    { q: 'What are the sizes good for?', a: 'For many things on trees. They tell on which side of a line more nodes lie, they help to find the middle of a tree, and with them you can say for a sorted tree which value stands at a certain place.' },
    { q: 'Why not use a function that calls itself?', a: 'It is shorter: 1 plus the results for all houses fed directly. But with 50,000 houses in one row it calls itself 50,000 times in a row. Python stops after about 1,000 calls, other languages may run out of memory.' },
    { q: 'Can the same walk add up other things?', a: 'Yes. Begin with the number of people in each house instead of 1, and you get the people behind each valve. For the longest way down begin with 1 again. Each house then hands on its number plus 1, and the house above keeps the larger one of that and its own. This counts the houses on the way.' },
    { q: 'What happens if the pipes form a circle?', a: 'Then every house in the circle waits for another one, and none of them ever gets into the list. If fewer houses get into the list than there are, there is a circle. The first way would even walk round forever.' },
  ],
  related: ['sum-of-distances-to-all-nodes', 'k-th-node-above', 'depth-of-a-binary-tree', 'largest-sum-without-neighbours-in-a-tree'],
}
