const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const cable = ([a, b]) => `${a}–${b}`
// The villages of the first sample: a triangle, a square, and one village at the end of a line
const SPOTS = { '[[0,2],[4,1],[2,4],[1,5],[7,6],[3,2],[5,6],[0,4],[7,1]]': [[0, 0], [2.3, 1], [0, 2], [1.4, 2.4], [1.1, 1], [3.3, 0], [4.3, 1], [3.3, 2]] }
const spotsOf = (cables) => SPOTS[JSON.stringify(cables)]
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const nearOf = (n, cables) => { const near = upTo(n).map(() => []); for (const [a, b] of cables) { near[a].push(b); near[b].push(a) } return near }
const joins = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c)
// The way from one village to another one, or everybody who can be reached
function wayBetween(n, cables, from, to) {
  const near = nearOf(n, cables), came = new Map([[from, -1]])
  for (const [x] of came) for (const y of near[x]) if (!came.has(y)) came.set(y, x)
  const way = []
  if (came.has(to)) for (let x = to; x >= 0; x = came.get(x)) way.unshift(x)
  return { way, seen: [...came.keys()] }
}

export default {
  rank: 317,
  title: 'Links that hold the network together',
  known: ['bridges of a graph', 'Tarjan’s bridge-finding algorithm'],
  also: ['cut edges', 'critical connections in a network'],
  level: 'hard',
  sections: ['tree-techniques', 'graph-search'],
  tags: ['graph', 'depth-first search', 'union-find', 'tree'],
  topics: ['graph-traversal', 'graphs', 'dsu'],
  about: 'Villages are joined by power cables. For which cables is there no detour, so that somebody is cut off as soon as one of them breaks?',

  task: [
    'There are `n` villages, numbered from 0 to `n - 1`, and power cables between them. Current can run through a cable `[a, b]` in both directions, and it finds every detour over other villages.',
    'If a cable breaks, that is often no trouble, because there is another way. But some cables are **critical**: without them, two villages that are connected now would be cut off from each other.',
    'Return all critical cables, each as a pair of its two villages. The order does not matter, neither of the cables nor of the two villages. Between two villages there is one cable at most.',
  ],
  call: {
    name: 'criticalCables',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 50000, most: 9 },
      cables: { type: 'int[][]', label: 'Cables (between, and)', min: 0, max: 49999, least: 0, upTo: 100000, most: 12 },
    },
    gives: 'int[][]',
    valid({ n, cables }) {
      if (cables.some((c) => c.length !== 2)) return 'Each cable needs two villages, such as [0, 3].'
      if (cables.some(([a, b]) => a === b)) return 'A cable has to join two different villages.'
      const far = cables.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no village ${far}. With ${n} ${n === 1 ? 'village' : 'villages'} the last one is ${n - 1}.`
      if (new Set(cables.map(([a, b]) => Math.min(a, b) * 65536 + Math.max(a, b))).size < cables.length) return 'Between two villages there may be only one cable.'
    },
  },
  same: 'any order inside too',
  examples: [
    { in: { n: 8, cables: [[0, 2], [4, 1], [2, 4], [1, 5], [7, 6], [3, 2], [5, 6], [0, 4], [7, 1]] }, out: [[4, 1], [3, 2]], why: 'Without 4–1 the left half is cut off from the right one. Without 3–2 village 3 is alone. For all others there is a detour.' },
    { in: { n: 5, cables: [[3, 0], [0, 1], [1, 4], [4, 3], [1, 3]] }, out: [], why: 'Every cable lies on a circle, so none is critical. Village 2 has no cable at all, but nobody is cut off there who was connected before.' },
    { in: { n: 4, cables: [[2, 0], [1, 2], [2, 3]] }, out: [[2, 0], [1, 2], [2, 3]], why: 'There are no circles, so there are no detours either. Every cable is critical.' },
  ],
  limits: [
    { is: '1 to 50,000 villages, 0 to 100,000 cables', so: 'One search for each cable would take up to 100,000 times 150,000 steps. One or two walks have to be enough.' },
    { is: 'The network need not be connected', met: ({ n, cables }) => n > 1 && cables.length < n - 1 },
  ],
  hints: [
    'When is there a detour for a cable? What does the drawing look like around this cable?',
    'Take only as many cables as you need to reach every village, without a circle. Which of the cables can be critical at all, those you took or those you left out?',
    'Walk through the network and number the villages as you enter them. When you go on over a cable, ask: does anybody behind it have another cable back to here, or to somewhere earlier?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'villages and power cables' }, answer: { type: 'row', label: 'critical cables', index: false } },
    *steps({ n, cables }) {
      const nodes = upTo(n), pos = spotsOf(cables)
      const draw = (say, tone = {}, paths = {}, found = [], broken) => ({ say, net: { nodes, edges: broken ? cables.filter((c) => !joins(c, broken)) : cables, pos, tone, paths }, answer: { cells: found, tone: { good: found.map((_, i) => i) } } })
      const left = [[0, 2], [2, 4], [0, 4]], right = [[1, 5], [5, 6], [7, 6], [7, 1]]
      yield draw('Eight villages and the power cables between them. Current can run through each cable in both directions.')
      yield draw('Wanted are the critical cables: if one of them breaks, somebody is cut off who is connected now.')
      yield draw('Suppose 0–2 breaks. The current still gets from 0 to 2, over 4. So this cable is not critical.', { now: [0, 2], pair: [4] }, { pair: [[0, 4], [2, 4]] }, [], [0, 2])
      yield draw('0, 2 and 4 lie on a circle. If one cable of a circle breaks, the rest of the circle is the detour.', { pair: [0, 2, 4] }, { pair: left })
      yield draw('1, 5, 6 and 7 lie on a circle too, so none of these four cables is critical.', { pair: [1, 5, 6, 7] }, { pair: right })
      yield draw('Suppose 4–1 breaks. There is no other way from the left to the right. So 4–1 is critical.', { now: [4, 1], bad: [0, 2, 3], kept: [5, 6, 7] }, {}, ['4–1'], [4, 1])
      yield draw('If 3–2 breaks, village 3 is left without current. It is critical as well.', { bad: [3] }, {}, ['4–1', '3–2'], [3, 2])
      yield draw('All others lie on a circle. The answer is 4–1 and 3–2.', {}, { good: [[4, 1], [3, 2]] }, ['4–1', '3–2'])
    },
  },
  hidden: [
    { name: 'One village', in: { n: 1, cables: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A single cable', in: { n: 2, cables: [[1, 0]] }, breaks: 'Code that counts the cable it came over as a shortcut back.', catches: ['Counts the cable it came over as a shortcut back'] },
    { name: 'One circle through all', in: { n: 6, cables: [[2, 5], [5, 0], [0, 3], [3, 1], [1, 4], [4, 2]] }, breaks: 'Code that takes every cable of the tree.', catches: ['Takes every cable of the tree', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'Two circles that touch in one village', in: { n: 5, cables: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] }, breaks: 'Code that calls a cable critical if the way back ends right before it.', catches: ['Takes every cable of the tree', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'A long line between two circles', in: { n: 8, cables: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 5]] }, breaks: 'Code that looks only for villages with a single cable.', catches: ['Looks only for villages with a single cable', 'Takes every cable of the tree', 'Counts the cable it came over as a shortcut back', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'Two networks side by side', in: { n: 7, cables: [[0, 4], [4, 6], [6, 0], [1, 3], [3, 5]] }, breaks: 'Code that counts the cable it came over as a shortcut back, or that takes every cable of the tree.', catches: ['Takes every cable of the tree', 'Counts the cable it came over as a shortcut back', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'A circle inside a larger circle', in: { n: 6, cables: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 3], [5, 2]] }, breaks: 'Code that calls a cable critical if the way back ends right before it, or that counts the cable it came over as a shortcut back.', catches: ['Takes every cable of the tree', 'Counts the cable it came over as a shortcut back', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'The circle begins behind a line', in: { n: 6, cables: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]] }, breaks: 'Code that looks only for villages with a single cable, or that takes every cable of the tree.', catches: ['Looks only for villages with a single cable', 'Takes every cable of the tree', 'Counts the cable it came over as a shortcut back', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Take out each cable and look for a detour” runs out of time here.', catches: ['take-out-each-cable', 'Looks only for villages with a single cable', 'Takes every cable of the tree', 'Counts the cable it came over as a shortcut back', 'Calls a cable critical if the way back ends right before it'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Take out each cable and look for a detour” runs out of time here.', catches: ['take-out-each-cable', 'Looks only for villages with a single cable', 'Takes every cable of the tree', 'Counts the cable it came over as a shortcut back', 'Calls a cable critical if the way back ends right before it'] },
  ],
  random(r, n) {
    if (n) {
      // Circles of all sizes in a row, joined by single cables, and shortcuts inside the circles
      const mix = r.shuffle(upTo(n)), cables = new Map(), add = (i, j) => { if (i !== j) cables.set(Math.min(i, j) * n + Math.max(i, j), [mix[i], mix[j]]) }
      const parts = []
      for (let i = 0; i < n;) { const k = Math.min(n - i, r.int(1, 60)); for (let j = 0; k > 2 && j < k; j++) add(i + j, i + ((j + 1) % k)); if (k === 2) add(i, i + 1); parts.push([i, k]); if (i && r.chance(0.9)) { const [f, w] = r.pick(parts.slice(0, -1)); add(i + r.int(0, k - 1), f + r.int(0, w - 1)) } i += k }
      while (cables.size < 2 * n) { const [i, k] = r.pick(parts); if (k > 9) add(i + r.int(0, k - 1), i + r.int(0, k - 1)); else { const p = r.int(0, n - 1); add(p, Math.min(n - 1, p + r.int(1, 3))) } }
      return { n, cables: r.shuffle([...cables.values()]) }
    }
    const size = r.int(2, 9), pairs = []
    for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) pairs.push(r.chance(0.5) ? [a, b] : [b, a])
    return { n: size, cables: r.shuffle(pairs).slice(0, r.int(1, Math.min(12, size + 2))) }
  },
  // One long line, whose last quarter is closed to a circle
  worst(n) {
    const cables = upTo(n - 1).map((i) => [i, i + 1]), from = n - Math.ceil(n / 4)
    if (n - 1 - from > 1) cables.push([n - 1, from])
    return { n, cables }
  },

  approaches: [
    {
      id: 'take-out-each-cable',
      name: 'Take out each cable and look for a detour',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'One search for each of the m cables, and a search can touch all n villages and all m cables.',
      idea: [
        'Do what the question says. Take one cable out, start at one of its ends, and see how far you get without it. If you come to the other end, there is a detour. If not, the cable is critical.',
        'Then put the cable back and try the next one.',
      ],
      right: 'Only the two ends of the cable have to be checked. If they are still connected, then every other way that used the cable can take the detour instead, and nobody is cut off.',
      use: 'For small networks, and to test a faster solution against it. It also works when you want to know the answer for one single cable.',
      views: { net: { type: 'graph', label: 'the network without the cable in question' }, answer: { type: 'row', label: 'critical', index: false } },
      *steps({ n, cables }) {
        const nodes = upTo(n), pos = spotsOf(cables), found = []
        const draw = (at, say, tone = {}, way = [], out, good = []) => ({ at, say, net: { nodes, edges: out ? cables.filter((c) => c !== out) : cables, pos, tone, paths: { pair: way.slice(1).map((b, i) => [way[i], b]), good } }, answer: { cells: found.map(cable), tone: { good: found.map((_, i) => i) } } })
        yield draw('begin', 'Wanted are the cables without a detour. Take them out one after the other, and look from one end for the other one.')
        for (const c of cables) {
          const [a, b] = c, { way, seen } = wayBetween(n, cables.filter((x) => x !== c), a, b)
          if (way.length) yield draw('search', `Take out ${cable(c)}. From ${a} you still get to ${b}: ${way.join(', ')}. There is a detour, so the cable is not critical.`, { pair: way.slice(1, -1), now: [a, b] }, way, c)
          else {
            found.push(c)
            yield draw(['search', 'found'], `Take out ${cable(c)}. From ${a} you get ${seen.length > 1 ? `only to ${list(seen.filter((x) => x !== a))}` : 'nowhere'}, not to ${b}. The cable is critical.`, { bad: seen.filter((x) => x !== a), now: [a, b] }, [], c)
          }
        }
        yield draw('end', found.length ? `Every cable was tried. Critical ${found.length === 1 ? 'is' : 'are'} ${list(found.map(cable))}.` : 'Every cable was tried. None is critical, so the list is empty.', {}, [], undefined, found)
        return found
      },
      code: {
        python: `
def critical_cables(n, cables):
    near = [[] for _ in range(n)]
    for a, b in cables:
        near[a].append(b)
        near[b].append(a)

    def has_detour(a, b):
        seen = {a}
        line = [a]
        for village in line:                   #@ search
            for other in near[village]:
                if village == a and other == b:
                    continue       # this is the cable we took out
                if other not in seen:
                    seen.add(other)
                    line.append(other)
        return b in seen                       #@ search

    critical = []                              #@ begin
    for a, b in cables:                        #@ begin
        if not has_detour(a, b):               #@ found
            critical.append([a, b])            #@ found
    return critical                            #@ end
`,
        js: `
function criticalCables(n, cables) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of cables) {
    near[a].push(b);
    near[b].push(a);
  }

  function hasDetour(a, b) {
    const seen = new Set([a]);
    for (const village of seen) {              //@ search
      for (const other of near[village]) {
        if (village === a && other === b) continue;   // this is the cable we took out
        seen.add(other);
      }
    }
    return seen.has(b);                        //@ search
  }

  const critical = [];                         //@ begin
  for (const [a, b] of cables) {               //@ begin
    if (!hasDetour(a, b)) critical.push([a, b]);   //@ found
  }
  return critical;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasDetour(List<List<Integer>> near, int a, int b) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> line = new ArrayDeque<>();
    seen[a] = true;
    line.add(a);
    while (!line.isEmpty()) {                  //@ search
      int village = line.poll();
      for (int other : near.get(village)) {
        if (village == a && other == b) continue;   // this is the cable we took out
        if (!seen[other]) {
          seen[other] = true;
          line.add(other);
        }
      }
    }
    return seen[b];                            //@ search
  }

  static int[][] criticalCables(int n, int[][] cables) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] cable : cables) {
      near.get(cable[0]).add(cable[1]);
      near.get(cable[1]).add(cable[0]);
    }

    List<int[]> critical = new ArrayList<>();  //@ begin
    for (int[] cable : cables) {               //@ begin
      if (!hasDetour(near, cable[0], cable[1])) critical.add(cable);   //@ found
    }
    return critical.toArray(new int[0][]);     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasDetour(const vector<vector<int>>& near, int a, int b) {
  vector<bool> seen(near.size(), false);
  vector<int> line{a};
  seen[a] = true;
  for (size_t i = 0; i < line.size(); i++) {   //@ search
    int village = line[i];
    for (int other : near[village]) {
      if (village == a && other == b) continue;   // this is the cable we took out
      if (!seen[other]) {
        seen[other] = true;
        line.push_back(other);
      }
    }
  }
  return seen[b];                              //@ search
}

vector<vector<int>> criticalCables(int n, const vector<vector<int>>& cables) {
  vector<vector<int>> near(n);
  for (const auto& cable : cables) {
    near[cable[0]].push_back(cable[1]);
    near[cable[1]].push_back(cable[0]);
  }

  vector<vector<int>> critical;                //@ begin
  for (const auto& cable : cables) {           //@ begin
    if (!hasDetour(near, cable[0], cable[1])) critical.push_back(cable);   //@ found
  }
  return critical;                             //@ end
}
`,
      },
    },
    {
      id: 'mark-every-circle',
      name: 'Build a tree and mark every circle',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Building the tree takes n + m steps. Then each tree cable is marked only once, and jumping over marked ones takes log n steps on average at most, mostly one or two.',
      idea: [
        'A cable is critical exactly when it lies on no circle. So find all cables that lie on circles, and the rest is the answer.',
        'First walk through the network and keep only the cables over which a village was found for the first time. They form a tree: every village has one `parent`, and there is no circle. Every cable left over closes a circle: from one of its ends up the tree, and down again to the other.',
        'So for each cable left over, climb from both ends until they meet, and mark the tree cables on the way as safe. `top` says how far up you can jump over cables that are safe already, so nobody climbs the same way twice.',
      ],
      right: 'Cables that are not in the tree lie on a circle, so they are never critical. If a tree cable stays without a mark, no left over cable joins the village below it, or anybody further down, to the rest. Then this tree cable is the only connection, and it is critical.',
      use: 'When you prefer two plain ideas to one tricky walk. It needs only the depth of each village and no function that calls itself, and it works when the cables arrive one after the other and the tree is known.',
      views: { net: { type: 'graph', label: 'the tree, marked cables, the cable in question' }, top: { type: 'row', label: 'top: jump up to here over safe cables' } },
      *steps({ n, cables }) {
        const nodes = upTo(n), pos = spotsOf(cables), near = nearOf(n, cables), parent = Array(n).fill(-1), depth = Array(n).fill(-1), top = [...nodes], roots = []
        for (const start of nodes) {
          if (depth[start] >= 0) continue
          depth[start] = 0
          roots.push(start)
          const line = [start]
          for (const x of line) for (const y of near[x]) if (depth[y] < 0) { depth[y] = depth[x] + 1; parent[y] = x; line.push(y) }
        }
        const up = (x) => { while (top[x] !== x) { top[x] = top[top[x]]; x = top[x] } return x }
        const inTree = ([a, b]) => parent[a] === b || parent[b] === a
        const safe = (v) => parent[v] >= 0 && top[v] !== v
        const draw = (at, say, tone = {}, now = [], cells = top) => {
          const tree = nodes.filter((v) => parent[v] >= 0)
          return { at, say, net: { nodes, edges: cables, pos, tone, paths: { good: tree.filter((v) => safe(v)).map((v) => [parent[v], v]), pair: tree.filter((v) => !safe(v)).map((v) => [parent[v], v]), now } }, top: { cells, tone } }
        }
        const rest = cables.filter((c) => !inTree(c))
        yield draw('tree', `Wanted are the cables that lie on no circle. First a tree: walk from ${roots.length > 3 ? 'every part of the network' : list(roots)} and keep each cable over which a village is found for the first time.`, { now: roots })
        for (const c of rest) {
          let [a, b] = c
          const marked = []
          yield draw('close', `${cable(c)} was left over. Together with the tree it closes a circle. Climb from both ends until they meet, the deeper one first.`, { now: [a, b] }, [c])
          a = up(a)
          b = up(b)
          while (a !== b) {
            if (depth[a] < depth[b]) [a, b] = [b, a]
            const from = a
            marked.push([parent[a], a])
            top[a] = parent[a]
            a = up(a)
            yield draw(['climb', 'safe'], `${from} is ${depth[from] > depth[b] ? 'deeper than' : 'as deep as'} ${b}. Climb to ${parent[from]} and mark ${cable([parent[from], from])} as safe${a !== parent[from] ? `, then jump on to ${a}` : ''}.${a === b ? ` Both are at ${a} now, so the circle is complete.` : ''}`, { now: [a, b] }, [c])
          }
          if (!marked.length) yield draw('climb', `Both ends jump to ${a} right away, over cables that are safe already. Nothing new has to be marked.`, { now: [a] }, [c])
        }
        const found = nodes.filter((v) => parent[v] >= 0 && !safe(v)).map((v) => [parent[v], v])
        yield draw('end', `${rest.length ? 'All circles are marked.' : 'No cable was left over, so there is no circle.'} ${found.length ? `Tree cables without a mark have no detour: ${list(found.map(cable))}.` : 'No tree cable is without a mark, so none is critical.'}`, {}, found)
        return found
      },
      code: {
        python: `
def critical_cables(n, cables):
    near = [[] for _ in range(n)]
    for a, b in cables:
        near[a].append(b)
        near[b].append(a)

    parent, depth = [-1] * n, [-1] * n
    for start in range(n):
        line = [start] if depth[start] < 0 else []
        for village in line:
            depth[village] = max(depth[village], 0)
            for other in near[village]:
                if other != start and depth[other] < 0:   #@ tree
                    parent[other] = village    #@ tree
                    depth[other] = depth[village] + 1
                    line.append(other)

    top = list(range(n))
    def up(village):
        while top[village] != village:
            top[village] = top[top[village]]
            village = top[village]
        return village

    for a, b in cables:
        if parent[a] == b or parent[b] == a:   #@ close
            continue
        a, b = up(a), up(b)                    #@ close
        while a != b:                          #@ climb
            if depth[a] < depth[b]:
                a, b = b, a
            top[a] = parent[a]                 #@ safe
            a = up(a)                          #@ safe
    return [[parent[v], v] for v in range(n) if parent[v] >= 0 and top[v] == v]   #@ end
`,
        js: `
function criticalCables(n, cables) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of cables) {
    near[a].push(b);
    near[b].push(a);
  }

  const parent = Array(n).fill(-1), depth = Array(n).fill(-1);
  for (let start = 0; start < n; start++) {
    if (depth[start] >= 0) continue;
    depth[start] = 0;
    const line = [start];
    for (const village of line) {
      for (const other of near[village]) {
        if (depth[other] >= 0) continue;       //@ tree
        parent[other] = village;               //@ tree
        depth[other] = depth[village] + 1;
        line.push(other);
      }
    }
  }

  const top = Array.from({ length: n }, (_, i) => i);
  function up(village) {
    while (top[village] !== village) {
      top[village] = top[top[village]];
      village = top[village];
    }
    return village;
  }

  for (let [a, b] of cables) {
    if (parent[a] === b || parent[b] === a) continue;   //@ close
    a = up(a);                                 //@ close
    b = up(b);                                 //@ close
    while (a !== b) {                          //@ climb
      if (depth[a] < depth[b]) [a, b] = [b, a];
      top[a] = parent[a];                      //@ safe
      a = up(a);                               //@ safe
    }
  }

  const critical = [];
  for (let v = 0; v < n; v++) {
    if (parent[v] >= 0 && top[v] === v) critical.push([parent[v], v]);   //@ end
  }
  return critical;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] top;

  static int up(int village) {
    while (top[village] != village) {
      top[village] = top[top[village]];
      village = top[village];
    }
    return village;
  }

  static int[][] criticalCables(int n, int[][] cables) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] cable : cables) {
      near.get(cable[0]).add(cable[1]);
      near.get(cable[1]).add(cable[0]);
    }

    int[] parent = new int[n], depth = new int[n];
    Arrays.fill(parent, -1);
    Arrays.fill(depth, -1);
    for (int start = 0; start < n; start++) {
      if (depth[start] >= 0) continue;
      depth[start] = 0;
      Deque<Integer> line = new ArrayDeque<>(List.of(start));
      while (!line.isEmpty()) {
        int village = line.poll();
        for (int other : near.get(village)) {
          if (depth[other] >= 0) continue;     //@ tree
          parent[other] = village;             //@ tree
          depth[other] = depth[village] + 1;
          line.add(other);
        }
      }
    }

    top = new int[n];
    for (int i = 0; i < n; i++) top[i] = i;
    for (int[] cable : cables) {
      if (parent[cable[0]] == cable[1] || parent[cable[1]] == cable[0]) continue;   //@ close
      int a = up(cable[0]), b = up(cable[1]);  //@ close
      while (a != b) {                         //@ climb
        if (depth[a] < depth[b]) { int t = a; a = b; b = t; }
        top[a] = parent[a];                    //@ safe
        a = up(a);                             //@ safe
      }
    }

    List<int[]> critical = new ArrayList<>();
    for (int v = 0; v < n; v++) {
      if (parent[v] >= 0 && top[v] == v) critical.add(new int[] {parent[v], v});   //@ end
    }
    return critical.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int up(vector<int>& top, int village) {
  while (top[village] != village) {
    top[village] = top[top[village]];
    village = top[village];
  }
  return village;
}

vector<vector<int>> criticalCables(int n, const vector<vector<int>>& cables) {
  vector<vector<int>> near(n), critical;
  for (const auto& cable : cables) {
    near[cable[0]].push_back(cable[1]);
    near[cable[1]].push_back(cable[0]);
  }

  vector<int> parent(n, -1), depth(n, -1);
  for (int start = 0; start < n; start++) {
    if (depth[start] >= 0) continue;
    depth[start] = 0;
    vector<int> line{start};
    for (size_t i = 0; i < line.size(); i++) {
      int village = line[i];
      for (int other : near[village]) {
        if (depth[other] >= 0) continue;       //@ tree
        parent[other] = village;               //@ tree
        depth[other] = depth[village] + 1;
        line.push_back(other);
      }
    }
  }

  vector<int> top(n);
  for (int i = 0; i < n; i++) top[i] = i;
  for (const auto& cable : cables) {
    int a = cable[0], b = cable[1];
    if (parent[a] == b || parent[b] == a) continue;   //@ close
    a = up(top, a);                            //@ close
    b = up(top, b);                            //@ close
    while (a != b) {                           //@ climb
      if (depth[a] < depth[b]) swap(a, b);
      top[a] = parent[a];                      //@ safe
      a = up(top, a);                          //@ safe
    }
  }

  for (int v = 0; v < n; v++) {
    if (parent[v] >= 0 && top[v] == v) critical.push_back({parent[v], v});   //@ end
  }
  return critical;
}
`,
      },
    },
    {
      id: 'how-far-back-can-they-reach',
      name: 'One walk: how far back can they reach?',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'A single walk. Each of the n villages is entered and left once, and each of the m cables is looked at once from each side.',
      idea: [
        'Walk through the network as deep as possible: from each village go on to a new one while there is one, else go back. Number the villages as you enter them, so an earlier village has a smaller `number`.',
        'For each village keep `low`: the smallest number that it, or anybody found behind it, can reach over one cable that the walk did not use. A cable to a village with a smaller number is such a shortcut back. When you leave a village, hand its `low` on to the one before.',
        'When you go back over a cable from `at` to `before`, look at `low` of `at`. If it is larger than the number of `before`, nobody behind the cable has a shortcut to `before` or to anybody earlier. So the cable is critical.',
      ],
      right: 'When a village is left, everything that can be reached behind it was visited already. So the villages behind a cable have only two ways out: this cable, or a shortcut to an earlier village. `low` knows about every shortcut, as it is handed on from the back to the front. The cable you have just come over does not count as a shortcut, or none would ever be critical.',
      use: 'The usual way: a single walk and a few numbers for each village. With another comparison and a rule of its own for the start, it finds the villages that hold the network together.',
      views: { net: { type: 'graph', label: 'below each village: number / low' }, path: { type: 'stack', label: 'the way from the start to here' }, answer: { type: 'row', label: 'critical', index: false } },
      *steps({ n, cables }) {
        const nodes = upTo(n), pos = spotsOf(cables), near = nearOf(n, cables), number = Array(n).fill(0), low = Array(n).fill(0), path = [], found = [], done = []
        let count = 0
        const draw = (at, say, tone = {}, now = [], good = []) => ({ at, say, net: { nodes, edges: cables, pos, notes: nodes.map((i) => (number[i] ? `${number[i]} / ${low[i]}` : '')), tone: { gone: done, pair: path, ...tone }, paths: { pair: path.slice(1).map((b, i) => [path[i], b]), good: found, now, ...(good.length ? { good } : {}) } }, path: { cells: path }, answer: { cells: found.map(cable), tone: { good: found.map((_, i) => i) } } })
        yield draw('begin', 'Wanted are the cables without a detour. Walk once through the network and number the villages in the order in which you enter them.')
        const walk = function* (x) {
          number[x] = low[x] = ++count
          const before = path.at(-1)
          path.push(x)
          yield draw('enter', count === 1 ? `Start at ${x}. It gets the number 1. \`low\`, the smallest number in reach, is 1 as well.` : path.length === 1 ? `Nobody has come to ${x} yet, so start there again. It gets the number ${count}.` : `Go on from ${before} to ${x}. It gets the number ${count}, and \`low\` is ${count} as long as no shortcut back is found.`, { now: [x] })
          for (const y of near[x]) {
            if (!number[y]) yield* walk(y)
            else if (y !== before && number[y] < number[x]) {
              const was = low[x]
              low[x] = Math.min(low[x], number[y])
              yield draw('back', `${x} has a cable to ${y}, which was entered earlier: a shortcut back to number ${number[y]}. ${low[x] < was ? `\`low\` of ${x} becomes ${low[x]}.` : `But \`low\` of ${x} is ${was} already.`}`, { now: [x, y] }, [[x, y]])
            }
          }
          path.pop()
          done.push(x)
          if (before === undefined) return
          low[before] = Math.min(low[before], low[x])
          if (low[x] > number[before]) {
            found.push([before, x])
            yield draw(['hand', 'found'], `Back from ${x} to ${before}. \`low\` of ${x} is ${low[x]}, but ${before} has the smaller number ${number[before]}. Nobody behind this cable gets back without it, so it is critical.`, { now: [before] }, [], found)
          } else yield draw(['hand', 'test'], `Back from ${x} to ${before}. \`low\` of ${x} is ${low[x]}, and ${before} has the number ${number[before]}. ${low[x] < number[before] ? `So there is a detour, even past ${before}. ` : `So there is another way to ${before}. `}${low[before] === low[x] && low[x] < number[before] ? `Hand the ${low[x]} on.` : `The \`low\` of ${before} stays ${low[before]}.`}`, { now: [before] })
        }
        for (const s of nodes) if (!number[s]) yield* walk(s)
        yield draw('end', found.length ? `Every village was entered once. Critical ${found.length === 1 ? 'is' : 'are'} ${list(found.map(cable))}.` : 'Every village was entered once. There was always a shortcut back, so no cable is critical.')
        return found
      },
      code: {
        python: `
def critical_cables(n, cables):
    near = [[] for _ in range(n)]
    for a, b in cables:
        near[a].append(b)
        near[b].append(a)

    number, low = [0] * n, [0] * n             #@ begin
    turn = [0] * n             # which cable of a village is next
    count, critical = 0, []
    for start in range(n):
        path = [] if number[start] else [start]
        while path:
            at = path[-1]
            before = path[-2] if len(path) > 1 else -1
            if number[at] == 0:
                count += 1
                number[at] = low[at] = count   #@ enter
            if turn[at] < len(near[at]):
                other = near[at][turn[at]]
                turn[at] += 1
                if number[other] == 0:
                    path.append(other)
                elif other != before:          #@ back
                    low[at] = min(low[at], number[other])   #@ back
                continue

            path.pop()
            if before >= 0:
                low[before] = min(low[before], low[at])   #@ hand
                if low[at] > number[before]:   #@ found test
                    critical.append([before, at])   #@ found
    return critical                            #@ end
`,
        js: `
function criticalCables(n, cables) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of cables) {
    near[a].push(b);
    near[b].push(a);
  }

  const number = Array(n).fill(0), low = Array(n).fill(0);   //@ begin
  const turn = Array(n).fill(0);   // which cable of a village is next
  const critical = [];
  let count = 0;
  for (let start = 0; start < n; start++) {
    const path = number[start] ? [] : [start];
    while (path.length > 0) {
      const at = path.at(-1), before = path.at(-2) ?? -1;
      if (number[at] === 0) number[at] = low[at] = ++count;   //@ enter
      if (turn[at] < near[at].length) {
        const other = near[at][turn[at]++];
        if (number[other] === 0) {
          path.push(other);
        } else if (other !== before) {         //@ back
          low[at] = Math.min(low[at], number[other]);   //@ back
        }
        continue;
      }

      path.pop();
      if (before >= 0) {
        low[before] = Math.min(low[before], low[at]);   //@ hand
        if (low[at] > number[before]) critical.push([before, at]);   //@ found test
      }
    }
  }
  return critical;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] criticalCables(int n, int[][] cables) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] cable : cables) {
      near.get(cable[0]).add(cable[1]);
      near.get(cable[1]).add(cable[0]);
    }

    int[] number = new int[n], low = new int[n];   //@ begin
    int[] turn = new int[n];       // which cable of a village is next
    int[] path = new int[n];
    List<int[]> critical = new ArrayList<>();
    int count = 0;
    for (int start = 0; start < n; start++) {
      if (number[start] > 0) continue;
      int length = 1;
      path[0] = start;
      while (length > 0) {
        int at = path[length - 1], before = length > 1 ? path[length - 2] : -1;
        if (number[at] == 0) number[at] = low[at] = ++count;   //@ enter
        if (turn[at] < near.get(at).size()) {
          int other = near.get(at).get(turn[at]++);
          if (number[other] == 0) {
            path[length++] = other;
          } else if (other != before) {        //@ back
            low[at] = Math.min(low[at], number[other]);   //@ back
          }
          continue;
        }

        length--;
        if (before >= 0) {
          low[before] = Math.min(low[before], low[at]);   //@ hand
          if (low[at] > number[before]) critical.add(new int[] {before, at});   //@ found test
        }
      }
    }
    return critical.toArray(new int[0][]);     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> criticalCables(int n, const vector<vector<int>>& cables) {
  vector<vector<int>> near(n), critical;
  for (const auto& cable : cables) {
    near[cable[0]].push_back(cable[1]);
    near[cable[1]].push_back(cable[0]);
  }

  vector<int> number(n, 0), low(n, 0);         //@ begin
  vector<size_t> turn(n, 0);       // which cable of a village is next
  int count = 0;
  for (int start = 0; start < n; start++) {
    if (number[start]) continue;
    vector<int> path{start};
    while (!path.empty()) {
      int at = path.back(), before = path.size() > 1 ? path[path.size() - 2] : -1;
      if (number[at] == 0) number[at] = low[at] = ++count;   //@ enter
      if (turn[at] < near[at].size()) {
        int other = near[at][turn[at]++];
        if (number[other] == 0) {
          path.push_back(other);
        } else if (other != before) {          //@ back
          low[at] = min(low[at], number[other]);   //@ back
        }
        continue;
      }

      path.pop_back();
      if (before >= 0) {
        low[before] = min(low[before], low[at]);   //@ hand
        if (low[at] > number[before]) critical.push_back({before, at});   //@ found test
      }
    }
  }
  return critical;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only for villages with a single cable',
      js: `
function criticalCables(n, cables) {
  const count = Array(n).fill(0);
  for (const [a, b] of cables) { count[a]++; count[b]++; }
  return cables.filter(([a, b]) => count[a] === 1 || count[b] === 1);
}
`,
    },
    {
      name: 'Takes every cable of the tree',
      js: `
function criticalCables(n, cables) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  return cables.filter(([a, b]) => { const x = top(a), y = top(b); parent[x] = y; return x !== y; });
}
`,
    },
    {
      name: 'Counts the cable it came over as a shortcut back',
      js: `
function criticalCables(n, cables) {
  const near = Array.from({ length: n }, () => []), number = Array(n).fill(0), low = Array(n).fill(0), critical = [];
  for (const [a, b] of cables) { near[a].push(b); near[b].push(a); }
  let count = 0;
  const walk = (at, before) => {
    number[at] = low[at] = ++count;
    for (const other of near[at]) {
      if (!number[other]) walk(other, at);
      low[at] = Math.min(low[at], number[other], low[other]);
    }
    if (before >= 0 && low[at] > number[before]) critical.push([before, at]);
  };
  for (let i = 0; i < n; i++) if (!number[i]) walk(i, -1);
  return critical;
}
`,
    },
    {
      name: 'Calls a cable critical if the way back ends right before it',
      js: `
function criticalCables(n, cables) {
  const near = Array.from({ length: n }, () => []), number = Array(n).fill(0), low = Array(n).fill(0), critical = [];
  for (const [a, b] of cables) { near[a].push(b); near[b].push(a); }
  let count = 0;
  const walk = (at, before) => {
    number[at] = low[at] = ++count;
    for (const other of near[at]) {
      if (other === before) continue;
      if (!number[other]) { walk(other, at); low[at] = Math.min(low[at], low[other]); }
      else low[at] = Math.min(low[at], number[other]);
    }
    if (before >= 0 && low[at] >= number[before]) critical.push([before, at]);
  };
  for (let i = 0; i < n; i++) if (!number[i]) walk(i, -1);
  return critical;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the ends of the network', text: 'A village with a single cable makes this cable critical, that is true. But a cable between two large, well connected halves is just as critical, and there every village has several cables.', wrong: 'Looks only for villages with a single cable', shows: { n: 4, cables: [[0, 1], [1, 2], [2, 3]] } },
    { title: 'Taking the whole tree', text: 'Only cables of the tree can be critical, but not all of them are. Which ones a tree uses on a circle is chance, and there is always a detour for them.', wrong: 'Takes every cable of the tree', shows: { n: 3, cables: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Going straight back over the same cable', text: 'From `at` you see the village you have just come from. If that counts as a shortcut, every village seems to reach further back, and nothing is ever critical.', wrong: 'Counts the cable it came over as a shortcut back', shows: { n: 2, cables: [[0, 1]] } },
    { title: 'Mixing up larger and at least as large', text: 'If somebody behind the cable gets back to `before` itself over another cable, that is a circle, and the cable is safe. So `low` has to be larger than the number, not equal to it. With “at least” you get an answer to another question, about villages instead of cables.', wrong: 'Calls a cable critical if the way back ends right before it', shows: { n: 3, cables: [[0, 1], [1, 2], [2, 0]] } },
  ],
  questions: [
    { q: 'What if two villages are joined by two cables?', a: 'Then neither of the two is critical, because each is the detour for the other. In the walk you must then skip only the one cable you came over, not the village. Give the cables numbers and compare these.' },
    { q: 'How many critical cables can there be?', a: 'At most n - 1, namely all of them if the network has no circle. If it has no critical cable at all, any single cable may break without harm.' },
    { q: 'How do I repair a network with few new cables?', a: 'Pull every part without critical cables together to one point. In a connected network that leaves a tree. Join its ends in pairs, chosen so that every critical cable gets onto a circle: with k ends you need half as many cables, rounded up.' },
    { q: 'What if two cables break at once?', a: 'Then this answer is not enough, since two safe cables of one circle can cut off somebody together. The usual method for such questions is the largest flow: it tells how many ways between two points share no cable.' },
    { q: 'Why does the walk have to go deep first?', a: 'Because then every cable outside of the tree joins a village with one of its ancestors, never two separate branches. So one number for each village is enough to say how far back somebody can reach.' },
  ],
  related: ['is-there-a-circle-of-links', 'strongly-connected-groups', 'is-it-a-spanning-tree'],
}
