const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The garden as seen from the shed: who is next on the way back, and how far that is
function garden(paths) {
  const n = paths.length + 1, links = range(0, n).map(() => []), back = Array(n).fill(-1), far = Array(n).fill(0), order = [0], met = Array(n).fill(false)
  for (const [a, b, m] of paths) { links[a]?.push([b, m]); links[b]?.push([a, m]) }
  met[0] = true
  for (const v of order) for (const [w, m] of links[v]) if (!met[w]) { met[w] = true; back[w] = v; far[w] = m; order.push(w) }
  return { n, back, far, order }
}
function drawn(paths) {
  const g = garden(paths), kids = range(0, g.n).map(() => [])
  for (const v of g.order.slice(1)) kids[g.back[v]].push(v)
  return { ...g, kids, tree: (tone = {}, at) => ({ cells: range(0, g.n), kids, root: 0, tone, notes: g.far.map((m, v) => (v ? `${m}` : 'shed')), ...(at ? { at } : {}) }) }
}
// A garden from the place before each one, with new names for all but the shed and the two ends of a path in any order
function laid(r, before, lies) {
  const n = before.length, names = [0, ...r.shuffle(range(1, n))], most = n > 9 ? 1000 : 9
  return {
    paths: r.shuffle(range(1, n).map((i) => (r.chance(0.5) ? [names[i], names[before[i]], r.int(1, most)] : [names[before[i]], names[i], r.int(1, most)]))),
    tools: r.shuffle(range(0, n).filter(lies).map((i) => names[i])),
  }
}
const GARDEN = { type: 'tree', label: 'the garden, below: metres back towards the shed' }

export default {
  rank: 14015,
  title: 'Fetch all marked things and come home',
  also: ['minimum walk to collect all items in a tree and return', 'collect everything in a tree and return to the root', 'smallest closed walk through marked nodes'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'depth-first search', 'counting'],
  topics: ['trees', 'graph-traversal'],
  about: 'Tools lie about in a garden, and it begins to rain. How far do you walk to bring all of them into the shed?',

  task: [
    'A garden has places, numbered from 0, and the shed is at place 0. Each entry `[a, b, metres]` in `paths` is a path between two places, and you can walk it in both directions. From the shed you can get to every place, and there is only one way to each, because the paths form no ring.',
    'The list `tools` holds the places where a tool lies, each place once. You start at the shed with a cart that is large enough for all of them, pick everything up in any order, and come back to the shed.',
    'Return how many metres you have to walk at least. If nothing lies about, you stay in the shed, and the answer is 0.',
  ],
  call: {
    name: 'fetchTools',
    takes: {
      paths: { type: 'int[][]', label: 'Paths: from, to, metres', min: 0, max: 99999, least: 0, upTo: 99999, most: 8 },
      tools: { type: 'int[]', label: 'Places with a tool', min: 0, max: 99999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ paths, tools }) {
      const n = paths.length + 1
      if (paths.some((p) => p.length !== 3)) return 'Each path needs three numbers: two places and the metres.'
      if (paths.some(([a, b]) => a >= n || b >= n)) return `With ${n - 1} ${n === 2 ? 'path' : 'paths'} the last place is number ${n - 1}.`
      if (paths.some(([, , m]) => m < 1 || m > 1000)) return 'A path is 1 to 1,000 metres long.'
      if (tools.some((v) => v >= n)) return `Tools: the last place is number ${n - 1}.`
      if (new Set(tools).size < tools.length) return 'Each place with a tool is listed once.'
      return garden(paths).order.length < n ? 'The paths form a ring somewhere, or a place cannot be reached.' : undefined
    },
  },
  examples: [
    { in: { paths: [[0, 3, 4], [3, 1, 2], [6, 3, 5], [0, 2, 3], [2, 5, 6], [5, 4, 1], [6, 7, 2]], tools: [6, 1, 5] }, out: 40, why: 'You need the paths of 4, 2 and 5 metres on one side, and those of 3 and 6 metres on the other. Together they are 20 metres, and you walk each of them out and back. Nothing lies at 4 and 7, so you do not go there.' },
    { in: { paths: [[2, 1, 4], [0, 2, 5]], tools: [1] }, out: 18, why: 'The tool lies behind place 2. So it is 9 metres out and 9 metres back.' },
    { in: { paths: [[1, 0, 7], [1, 2, 3]], tools: [0] }, out: 0, why: 'The only tool lies right at the shed. You do not have to walk at all.' },
  ],
  limits: [
    { is: '0 to 99,999 paths', so: 'If 50,000 tools lie at the end of a way with 50,000 paths, going back from each of them to the shed makes 2.5 billion steps.' },
  ],
  hints: [
    'Look at a single path. When do you have to walk it at all?',
    'If you do have to walk it: how often, if you are clever? Remember that you bring everything with you that lies behind it.',
    'So the order in which you pick things up does not matter. Find the paths with a tool behind them, add up their metres, and double the sum.',
  ],
  asks: {
    views: { tree: GARDEN },
    *steps({ paths }) {
      const { tree } = drawn(paths)
      yield { say: 'Eight places. The number below each one is the length of the path back towards the shed.', tree: tree() }
      yield { say: 'Tools lie at 6, 1 and 5.', tree: tree({ good: [6, 1, 5] }) }
      yield { say: 'To fetch those at 1 and 6 you go through 3. The 4 metres to 3 are walked out once and back once: with the cart you take both.', tree: tree({ now: [3], good: [6, 1], pair: [0] }) }
      yield { say: 'The tool at 5 lies behind 2, that is 3 and 6 metres.', tree: tree({ now: [2], good: [5], pair: [0] }) }
      yield { say: 'Nothing lies at 4 and 7. You never walk these two paths.', tree: tree({ good: [6, 1, 5], bad: [4, 7] }) }
      yield { say: 'The paths you need are 4, 2, 5, 3 and 6 metres long. That makes 20, and twice as much out and back: 40.', tree: tree({ good: [3, 1, 6, 2, 5, 0] }) }
    },
  },
  hidden: [
    { name: 'Nothing but the shed', in: { paths: [], tools: [] }, breaks: 'Looking for a path where there is none.' },
    { name: 'Nothing lies about', in: { paths: [[0, 1, 8], [1, 2, 1000]], tools: [] }, breaks: 'Walking through the whole garden in any case. Without tools you stay in the shed.', catches: ['Walks every path'] },
    { name: 'Two tools on one way', in: { paths: [[0, 1, 3], [1, 2, 4]], tools: [2, 1] }, breaks: 'Going home with each tool. You pass the first one anyway.', catches: ['Brings each tool home by itself'] },
    { name: 'A long way through empty places', in: { paths: [[0, 1, 2], [1, 2, 2], [2, 3, 2]], tools: [3] }, breaks: 'Counting only the path right before a tool. The places in between are empty, but you have to go through them.', catches: ['Counts only the path right before a tool'] },
    { name: 'Coming home as well', in: { paths: [[0, 1, 5], [0, 2, 9]], tools: [1, 2] }, breaks: 'Stopping at the last tool. You have to come back to the shed with it.', catches: ['Does not come home from the last tool'] },
    { name: 'The far end first', in: { paths: [[2, 0, 4], [1, 2, 6]], tools: [1] }, breaks: 'Believing that the first place of each pair is the one nearer to the shed.', catches: ['Takes the first of each pair for the nearer one'] },
    { name: 'Short and long paths', in: { paths: [[0, 1, 1], [1, 2, 1000], [0, 3, 2]], tools: [2, 3] }, breaks: 'Counting the paths and not their metres.', catches: ['Counts paths and not metres'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => laid(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 15), i - 1) : -1)), () => r.chance(0.1)), breaks: 'Every one of these slips once more, in a garden where the numbers say nothing about the distance.', catches: ['Walks every path', 'Brings each tool home by itself', 'Counts only the path right before a tool', 'Does not come home from the last tool', 'Counts paths and not metres'] },
    { name: 'Largest size, one long way', size: 100000, make: (r, n) => laid(r, range(-1, n - 1), () => true), breaks: 'Going all the way to the shed from each of 100,000 tools. Or a function that calls itself that often.', catches: ['all-the-way-from-each-tool'] },
    { name: 'Largest size, a bush at the far end', size: 100000, make: (r, n) => laid(r, range(-1, n - 1).map((p) => Math.min(p, n >> 1)), (i) => i > n >> 1), breaks: 'Going the same 50,000 paths again for each of 50,000 tools.', catches: ['all-the-way-from-each-tool'] },
    { name: 'Largest size, all around the shed', size: 100000, make: (r, n) => laid(r, range(-1, n - 1).map((p) => Math.min(p, 0)), () => r.chance(0.5)), breaks: 'Searching through all paths of the shed again for each tool. There are 99,999.' },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => laid(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 400), i - 1) : -1)), () => r.chance(0.3)), breaks: 'A path that is counted twice, or one that is forgotten, somewhere among 99,999.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), many = r.pick([0.2, 0.5])
    return laid(r, range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)), () => r.chance(many))
  },
  worst: (n) => ({ paths: range(1, n).map((i) => [Math.min(i - 1, n >> 1), i, 1]), tools: range(Math.min((n >> 1) + 1, n - 1), n) }),

  approaches: [
    {
      id: 'all-the-way-from-each-tool',
      name: 'From each tool all the way to the shed',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With a few tools this is quick. But 50,000 tools behind 50,000 paths in a row lead to 2.5 billion steps, and nearly all of them find a path that is marked already.',
      idea: [
        'First walk through the garden from the shed and note for each place the next one on the way back and how far that is. So the direction of the pairs plays no part any more.',
        'You need a path exactly when a tool lies behind it. So go from each tool back to the shed and mark every path on the way. At the end add up the metres of all marked paths and double them.',
      ],
      right: 'If a tool lies behind a path, you have to cross it at least twice, once out and once back, because there is no other way. Twice is also enough: finish everything behind a path before you come back over it. A path with nothing behind it is never needed.',
      use: 'When only a few tools lie about, or when you also want to draw the paths you need.',
      views: { tree: GARDEN },
      *steps({ paths, tools }) {
        const { n, back, far, tree } = drawn(paths), marked = Array(n).fill(false), on = () => range(1, n).filter((v) => marked[v])
        yield { at: 'begin', say: 'The way back is known for every place. No path is marked yet.', vars: {}, tree: tree({ pair: tools }) }
        for (const tool of tools) {
          const way = []
          for (let v = tool; v > 0; v = back[v]) { marked[v] = true; way.push(far[v]) }
          yield { at: way.length ? ['tool', 'mark'] : 'tool', say: way.length ? `The tool at ${tool}: go back to the shed and mark the paths of ${said(way)} ${way.length === 1 && way[0] === 1 ? 'metre' : 'metres'}.` : 'This tool lies at the shed. No path is needed for it.', vars: { tool }, tree: tree({ good: on(), now: [tool] }) }
        }
        const sum = on().reduce((s, v) => s + far[v], 0)
        yield { at: 'end', say: `All marked paths together have ${sum} metres. Out and back that makes ${2 * sum}.`, vars: {}, tree: tree({ good: on() }) }
        return 2 * sum
      },
      code: {
        python: `
def fetch_tools(paths, tools):
    n = len(paths) + 1
    links = [[] for _ in range(n)]
    for a, b, metres in paths:
        links[a].append((b, metres))
        links[b].append((a, metres))
    back, far, order = [-1] * n, [0] * n, [0]
    for v in order:
        for w, metres in links[v]:
            if w != back[v]:
                back[w], far[w] = v, metres
                order.append(w)
    marked = [False] * n                          #@ begin
    for tool in tools:
        v = tool                                  #@ tool
        while v > 0:
            marked[v] = True                      #@ mark
            v = back[v]
    return 2 * sum(far[v] for v in range(n) if marked[v])  #@ end
`,
        js: `
function fetchTools(paths, tools) {
  const n = paths.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b, metres] of paths) {
    links[a].push([b, metres]);
    links[b].push([a, metres]);
  }
  const back = Array(n).fill(-1), far = Array(n).fill(0), order = [0];
  for (const v of order) {
    for (const [w, metres] of links[v]) {
      if (w !== back[v]) {
        back[w] = v;
        far[w] = metres;
        order.push(w);
      }
    }
  }
  const marked = Array(n).fill(false);            //@ begin
  for (const tool of tools) {
    let v = tool;                                 //@ tool
    while (v > 0) {
      marked[v] = true;                           //@ mark
      v = back[v];
    }
  }
  let sum = 0;
  for (let v = 0; v < n; v++) if (marked[v]) sum += far[v];
  return 2 * sum;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fetchTools(int[][] paths, int[] tools) {
    int n = paths.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] p : paths) {
      links.get(p[0]).add(new int[] {p[1], p[2]});
      links.get(p[1]).add(new int[] {p[0], p[2]});
    }
    int[] back = new int[n], far = new int[n], order = new int[n];
    back[0] = -1;
    int met = 1;
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int[] link : links.get(v)) {
        if (link[0] != back[v]) {
          back[link[0]] = v;
          far[link[0]] = link[1];
          order[met++] = link[0];
        }
      }
    }
    boolean[] marked = new boolean[n];            //@ begin
    for (int tool : tools) {
      int v = tool;                               //@ tool
      while (v > 0) {
        marked[v] = true;                         //@ mark
        v = back[v];
      }
    }
    int sum = 0;
    for (int v = 0; v < n; v++) if (marked[v]) sum += far[v];
    return 2 * sum;                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int fetchTools(const vector<vector<int>>& paths, const vector<int>& tools) {
  int n = paths.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& p : paths) {
    links[p[0]].push_back({p[1], p[2]});
    links[p[1]].push_back({p[0], p[2]});
  }
  vector<int> back(n, -1), far(n, 0), order = {0};
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (auto [w, metres] : links[v]) {
      if (w != back[v]) {
        back[w] = v;
        far[w] = metres;
        order.push_back(w);
      }
    }
  }
  vector<bool> marked(n, false);                  //@ begin
  for (int tool : tools) {
    int v = tool;                                 //@ tool
    while (v > 0) {
      marked[v] = true;                           //@ mark
      v = back[v];
    }
  }
  int sum = 0;
  for (int v = 0; v < n; v++) if (marked[v]) sum += far[v];
  return 2 * sum;                                 //@ end
}
`,
      },
    },
    {
      id: 'stop-at-a-known-place',
      name: 'Stop where you have been before',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each step back reaches a place for the first time, or it ends the way. So however many tools there are, all ways together have at most as many steps as there are paths.',
      idea: [
        'Go back from each tool again. But if you come to a place where you have been before, stop: from there to the shed everything has been counted.',
        'So every path is counted the first time you walk it, and never again. You can add up its metres right away. At the end double the sum.',
      ],
      right: 'A place is known only when somebody has gone from it all the way back, or up to another known place, and so on to the shed. So behind a known place no path can be missing. And as each place has just one path towards the shed, a path is added exactly when its far end becomes known, which happens once.',
      use: 'Always when many ways run together towards one point. Remember where you were, and the rest of the way is free.',
      views: { tree: GARDEN },
      *steps({ paths, tools }) {
        const { n, back, far, tree } = drawn(paths), known = Array(n).fill(false), on = () => range(0, n).filter((v) => known[v])
        known[0] = true
        let sum = 0
        yield { at: 'begin', say: 'Only the shed is known. Nothing has been walked yet.', vars: { sum }, tree: tree({ good: on(), pair: tools.filter((v) => v) }) }
        for (const tool of tools) {
          let v = tool
          while (!known[v]) {
            known[v] = true
            sum += far[v]
            const from = v
            v = back[v]
            yield { at: 'walk', say: `${from === tool ? `The tool at ${tool}: ` : ''}${from} is new, so add its ${far[from]} ${far[from] === 1 ? 'metre' : 'metres'} and go back to ${v}.`, vars: { tool, sum }, tree: tree({ good: on(), now: [from] }, { v }) }
          }
          yield { at: 'stop', say: v === tool ? (v ? `The tool at ${tool} lies where you have been. Nothing to add.` : 'This tool lies at the shed. Nothing to add.') : v ? `Place ${v} is known. From here on everything has been counted.` : 'Back at the shed.', vars: { tool, sum }, tree: tree({ good: on() }, { v }) }
        }
        yield { at: 'end', say: `The needed paths have ${sum} metres. Out and back that makes ${2 * sum}.`, vars: { sum }, tree: tree({ good: on() }) }
        return 2 * sum
      },
      code: {
        python: `
def fetch_tools(paths, tools):
    n = len(paths) + 1
    links = [[] for _ in range(n)]
    for a, b, metres in paths:
        links[a].append((b, metres))
        links[b].append((a, metres))
    back, far, order = [-1] * n, [0] * n, [0]
    for v in order:
        for w, metres in links[v]:
            if w != back[v]:
                back[w], far[w] = v, metres
                order.append(w)
    known = [False] * n
    known[0] = True
    total = 0                                     #@ begin
    for v in tools:
        while not known[v]:                       #@ stop
            known[v] = True
            total += far[v]                       #@ walk
            v = back[v]                           #@ walk
    return 2 * total                              #@ end
`,
        js: `
function fetchTools(paths, tools) {
  const n = paths.length + 1;
  const links = Array.from({ length: n }, () => []);
  for (const [a, b, metres] of paths) {
    links[a].push([b, metres]);
    links[b].push([a, metres]);
  }
  const back = Array(n).fill(-1), far = Array(n).fill(0), order = [0];
  for (const v of order) {
    for (const [w, metres] of links[v]) {
      if (w !== back[v]) {
        back[w] = v;
        far[w] = metres;
        order.push(w);
      }
    }
  }
  const known = Array(n).fill(false);
  known[0] = true;
  let sum = 0;                                    //@ begin
  for (let v of tools) {
    while (!known[v]) {                           //@ stop
      known[v] = true;
      sum += far[v];                              //@ walk
      v = back[v];                                //@ walk
    }
  }
  return 2 * sum;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fetchTools(int[][] paths, int[] tools) {
    int n = paths.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] p : paths) {
      links.get(p[0]).add(new int[] {p[1], p[2]});
      links.get(p[1]).add(new int[] {p[0], p[2]});
    }
    int[] back = new int[n], far = new int[n], order = new int[n];
    back[0] = -1;
    int met = 1;
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int[] link : links.get(v)) {
        if (link[0] != back[v]) {
          back[link[0]] = v;
          far[link[0]] = link[1];
          order[met++] = link[0];
        }
      }
    }
    boolean[] known = new boolean[n];
    known[0] = true;
    int sum = 0;                                  //@ begin
    for (int tool : tools) {
      int v = tool;
      while (!known[v]) {                         //@ stop
        known[v] = true;
        sum += far[v];                            //@ walk
        v = back[v];                              //@ walk
      }
    }
    return 2 * sum;                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int fetchTools(const vector<vector<int>>& paths, const vector<int>& tools) {
  int n = paths.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& p : paths) {
    links[p[0]].push_back({p[1], p[2]});
    links[p[1]].push_back({p[0], p[2]});
  }
  vector<int> back(n, -1), far(n, 0), order = {0};
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (auto [w, metres] : links[v]) {
      if (w != back[v]) {
        back[w] = v;
        far[w] = metres;
        order.push_back(w);
      }
    }
  }
  vector<bool> known(n, false);
  known[0] = true;
  int sum = 0;                                    //@ begin
  for (int v : tools) {
    while (!known[v]) {                           //@ stop
      known[v] = true;
      sum += far[v];                              //@ walk
      v = back[v];                                //@ walk
    }
  }
  return 2 * sum;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Walks every path',
      js: `
function fetchTools(paths, tools) {
  return 2 * paths.reduce((sum, [, , metres]) => sum + metres, 0);
}
`,
    },
    ...[
      ['Brings each tool home by itself', 'if (w !== back[v])', 'for (const t of tools) for (let v = t; v > 0; v = back[v]) sum += far[v];', '2 * sum', true],
      ['Counts only the path right before a tool', 'if (w !== back[v])', 'for (const t of tools) sum += far[t];', '2 * sum', true],
      ['Counts paths and not metres', 'if (w !== back[v])', 'for (let v of tools) while (v > 0 && !known[v]) { known[v] = true; sum++; v = back[v]; }', '2 * sum', true],
      ['Does not come home from the last tool', 'if (w !== back[v])', 'for (let v of tools) while (v > 0 && !known[v]) { known[v] = true; sum += far[v]; v = back[v]; }', '2 * sum - Math.max(0, ...tools.map((t) => { let d = 0; for (let v = t; v > 0; v = back[v]) d += far[v]; return d; }))', true],
      ['Takes the first of each pair for the nearer one', 'if (w !== back[v])', 'for (let v of tools) while (v > 0 && !known[v]) { known[v] = true; sum += far[v]; v = back[v]; }', '2 * sum', false],
    ].map(([name, check, add, result, both]) => ({
      name,
      js: `
function fetchTools(paths, tools) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b, metres] of paths) { links[a].push([b, metres]); ${both ? 'links[b].push([a, metres]);' : ''} }
  const back = Array(n).fill(-1), far = Array(n).fill(0), known = Array(n).fill(false), order = [0];
  for (const v of order) for (const [w, metres] of links[v]) ${check} { back[w] = v; far[w] = metres; order.push(w); }
  let sum = 0;
  ${add}
  return ${result};
}
`,
    })),
  ],
  mistakes: [
    { title: 'Going home with each tool', text: 'The cart has room for everything. So on one way you take all that lies behind it, and its first paths are walked only once out and once back.', wrong: 'Brings each tool home by itself', shows: { paths: [[0, 1, 2], [1, 2, 3], [1, 3, 1]], tools: [2, 3] } },
    { title: 'Leaving out empty places', text: 'Nothing lies at a place, and still you have to go through it. What counts is not the place itself but everything behind it.', wrong: 'Counts only the path right before a tool', shows: { paths: [[0, 1, 2], [1, 2, 3]], tools: [2] } },
    { title: 'Forgetting to come home', text: 'If you could stay at the last tool, you would save the way from there to the shed. But the tools have to get into the shed, so every path is walked twice.', wrong: 'Does not come home from the last tool', shows: { paths: [[0, 1, 4]], tools: [1] } },
    { title: 'Trusting the order in a pair', text: 'A path `[2, 0, 4]` is the same as `[0, 2, 4]`. Which of the two places is nearer to the shed only shows when you walk through the garden from there.', wrong: 'Takes the first of each pair for the nearer one', shows: { paths: [[1, 0, 3]], tools: [1] } },
  ],
  questions: [
    { q: 'Does it matter in which order I pick up the tools?', a: 'Only a little. Finish everything behind a path before you come back over it. Otherwise you would have to cross it again. Which path you take first does not change the sum.' },
    { q: 'Could I do it without going back from the tools?', a: 'Yes. Go through the places from the farthest to the nearest. Each one tells the next place on the way back whether anything lies at it or behind it. Then add up the paths for which this is true.' },
    { q: 'And if I may stop at the last tool?', a: 'Then you save one way home, and it should be the longest: subtract the largest distance from the shed to a tool.' },
  ],
  related: ['see-everything-and-end-anywhere', 'lines-between-chosen-nodes', 'how-many-leaves-hang-below-each-node'],
}
