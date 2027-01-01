const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const sum = (list) => list.reduce((a, b) => a + b, 0)
// The huts seen from hut 0: which one comes before each, in which order a walk meets them, and how many lamps must cross the path above each
function village(paths, lamps) {
  const n = paths.length + 1, links = range(0, n).map(() => []), back = Array(n).fill(-1), met = Array(n).fill(false), order = [0]
  for (const [a, b] of paths) { links[a]?.push(b); links[b]?.push(a) }
  met[0] = true
  for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; back[w] = v; order.push(w) }
  const extra = range(0, n).map((i) => (lamps?.[i] ?? 1) - 1)
  for (const v of order.slice(1).reverse()) extra[back[v]] += extra[v]
  return { n, links, back, order, extra }
}
function drawn(paths, lamps) {
  const t = village(paths, lamps), cells = range(0, t.n), kids = cells.map(() => [])
  for (const v of t.order.slice(1)) kids[t.back[v]].push(v)
  const behind = (v) => [v, ...kids[v].flatMap(behind)]
  return { ...t, kids, behind, tree: (notes, tone = {}) => ({ cells, kids, root: 0, notes: notes.map((x) => `${x}`), tone }) }
}
const sign = (x) => (x > 0 ? `+${x}` : `${x}`)
const LAMPS = { type: 'tree', label: 'below each hut: its lamps' }
// n lamps, thrown one by one into huts that `pick` chooses
const thrown = (n, pick) => { const lamps = Array(n).fill(0); for (let i = 0; i < n; i++) lamps[pick(i)]++; return lamps }

export default {
  rank: 14014,
  title: 'One lamp for every hut',
  also: ['distribute coins in a tree', 'fewest moves to even out a tree', 'flow over every edge of a tree'],
  level: 'medium',
  sections: ['greedy', 'binary-trees'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'greedy', 'depth-first search', 'counting'],
  topics: ['trees', 'graph-traversal'],
  about: 'There are as many lamps as huts, but some huts have several and others none. With how few steps does each hut get its own?',

  task: [
    'In a village huts are joined by paths. `paths` lists them as pairs `[a, b]`, and the huts are numbered from 0. From each hut there is exactly one way to every other one, so there is always one hut more than there are paths.',
    'There are exactly as many lamps as huts, but after the last feast they were put down anywhere. `lamps[i]` lamps are in hut `i`.',
    'It is a step to carry one lamp along one path from a hut to the next. Two lamps along the same path are two steps. Return the smallest number of steps after which there is exactly one lamp in every hut.',
  ],
  call: {
    name: 'fewestSteps',
    takes: {
      paths: { type: 'int[][]', label: 'Paths between huts', min: 0, max: 99999, least: 0, upTo: 99999, most: 8 },
      lamps: { type: 'int[]', label: 'Lamps in each hut', min: 0, max: 100000, least: 1, upTo: 100000, most: 9 },
    },
    gives: 'long',
    valid({ paths, lamps }) {
      const n = paths.length + 1
      if (lamps.length !== n) return `With ${many(n - 1, 'path')} there are ${many(n, 'hut')}, so \`lamps\` needs ${many(n, 'entry').replace('entrys', 'entries')}.`
      if (sum(lamps) !== n) return `There have to be as many lamps as huts: ${n} together, not ${sum(lamps)}.`
      if (paths.some((p) => p.length !== 2)) return 'Each path joins two huts.'
      if (paths.some((p) => p.some((v) => v >= n))) return `There are only the huts 0 to ${n - 1}.`
      if (village(paths).order.length < n) return 'The paths form a circle somewhere, or a hut is not joined to the others.'
      return undefined
    },
  },
  examples: [
    { in: { paths: [[0, 4], [4, 2], [6, 4], [0, 1], [1, 3], [1, 7], [5, 0]], lamps: [0, 3, 0, 0, 1, 0, 4, 0] }, out: 9, why: 'Hut 1 gives a lamp each to 3 and 7, two steps. Hut 6 sends three to hut 4, three steps. One of them goes on to 2, one step, and the other two to hut 0, two steps. One of those goes on to 5, the last step.' },
    { in: { paths: [[1, 0], [1, 3], [2, 3]], lamps: [2, 1, 0, 1] }, out: 3, why: 'The second lamp from hut 0 has to pass through huts 1 and 3 to get to hut 2.' },
    { in: { paths: [[0, 1], [2, 0]], lamps: [1, 1, 1] }, out: 0, why: 'Every hut has its lamp already.' },
  ],
  limits: [
    { is: '1 to 100,000 huts', so: 'To count the huts behind each path anew can take 5 billion steps.' },
    { is: 'As many lamps as huts, all of them perhaps in one hut', so: 'At the end of a long row this makes 4,999,950,000 steps. So the answer needs 64 bits.' },
  ],
  hints: [
    'Look at a single path and at all huts on one side of it. What do you know if they have five lamps together but are only three huts?',
    'Could it ever be useful to carry a lamp over a path in one direction and another one back?',
    'So each path has its own number, and it only depends on the huts and lamps behind it. In which order do you get these numbers without counting anything twice?',
  ],
  asks: {
    views: { tree: LAMPS },
    *steps({ paths, lamps }) {
      const { tree } = drawn(paths, lamps), now = [...lamps], draw = (say, tone) => ({ say, tree: tree(now, tone) })
      yield draw('Eight huts and eight lamps, but five huts have none. Hut 6 has four.', { now: range(0, lamps.length).filter((v) => !lamps[v]) })
      now[1] -= 2; now[3]++; now[7]++
      yield draw('Hut 1 gives one lamp to hut 3 and one to hut 7. That makes 2 steps.', { now: [1], good: [3, 7] })
      now[6] -= 3; now[4] += 3
      yield draw('Hut 6 keeps one lamp and sends three to hut 4. 3 steps, together 5.', { now: [6], good: [4] })
      now[4] -= 3; now[2]++; now[0] += 2
      yield draw('From there one goes on to hut 2 and two go to hut 0. 3 steps, together 8.', { now: [4], good: [2, 0] })
      now[0]--; now[5]++
      yield draw('And one goes on to hut 5. Now each hut has one lamp, after 9 steps. Fewer do not do it.', { now: [0], good: [5] })
    },
  },
  hidden: [
    { name: 'One hut', in: { paths: [], lamps: [1] }, breaks: 'Code that looks for a first path. There is none, and nothing has to be carried.' },
    { name: 'The lack is below', in: { paths: [[0, 1]], lamps: [2, 0] }, breaks: 'Counting only what is too much below a path. Hut 1 lacks a lamp, and one has to come down.', catches: ['Carries only upwards'] },
    { name: 'The lamp is below', in: { paths: [[0, 1]], lamps: [0, 2] }, breaks: 'Counting only what is missing below a path. Here a lamp has to go up.', catches: ['Carries only downwards'] },
    { name: 'One branch helps the other', in: { paths: [[0, 1], [0, 3], [3, 2]], lamps: [1, 2, 0, 1] }, breaks: 'Adding +1 and -1 to 0 before the steps are counted. The lamp still has to be carried over three paths.', catches: ['Evens out the branches first', 'Counts the huts without a lamp'] },
    { name: 'All in the last hut', in: { paths: [[0, 1], [1, 2], [2, 3]], lamps: [0, 0, 0, 4] }, breaks: 'Counting a path once, though three lamps go over the first of them.', catches: ['Counts each path only once', 'Counts the huts without a lamp'] },
    { name: 'The nearest lamp belongs to another', in: { paths: [[1, 2], [2, 0], [0, 3], [3, 4]], lamps: [0, 2, 1, 2, 0] }, breaks: 'Fetching the nearest spare lamp. Hut 0 would take it from hut 3, and then hut 4 has to wait for one from far away.', catches: ['Fetches the nearest spare lamp'] },
    { name: 'A thousand by chance', size: 1000, make: 'random', breaks: 'Wrong turns with signs, and wrong pairs of hut and lamp. In so many huts each of them shows.', catches: ['Fetches the nearest spare lamp', 'Counts each path only once'] },
    { name: 'Largest size, all at the end of a row', size: 100000, make: (r, n) => ({ paths: range(1, n).map((i) => [i, i - 1]), lamps: [n, ...Array(n - 1).fill(0)] }), want: ({ lamps: { length: n } }) => (n * (n - 1)) / 2, breaks: 'Sums in 32 bits: the answer is 4,999,950,000. And walks over one side of each path, or a recursion 100,000 huts deep.', catches: ['count-behind-every-path', 'Counts each path only once'] },
    { name: 'Largest size, all around one hut', size: 100000, make: (r, n) => ({ paths: r.shuffle(range(1, n)).map((i) => [i, 0]), lamps: range(0, n).map((i) => (i === 0 ? 1 + ((n - 1) % 2) : i <= n - 1 - ((n - 1) % 2) ? (i % 2) * 2 : 0)) }), want: ({ lamps: { length: n } }) => n - 1, breaks: 'Evening out the many small branches against each other before counting. Their surplus and lack add up to nothing.', catches: ['count-behind-every-path', 'Evens out the branches first'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { paths: r.shuffle(range(1, n).map((i) => { const p = [names[r.int(Math.max(0, i - 9), i - 1)], names[i]]; return r.chance(0.5) ? p : p.reverse() })), lamps: thrown(n, () => names[r.chance(0.5) ? r.int(0, n - 1) : r.int(0, Math.ceil(n / 50) - 1)]) } }, breaks: 'Long arms, mixed numbers and a heap of lamps in one corner.', catches: ['count-behind-every-path', 'Carries only upwards'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), names = r.shuffle(range(0, n)), few = r.int(1, n)
    return { paths: r.shuffle(range(1, n).map((i) => { const p = [names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)], names[i]]; return r.chance(0.5) ? p : p.reverse() })), lamps: thrown(n, () => names[r.int(0, few - 1)]) }
  },
  worst: (n) => ({ paths: range(1, n).map((i) => [i, i - 1]), lamps: [n, ...Array(n - 1).fill(0)] }),

  approaches: [
    {
      id: 'count-behind-every-path',
      name: 'Count huts and lamps behind every path',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each path needs a walk through all huts on one of its sides. In a row of 100,000 huts that is 50,000 on average, 5 billion in all.',
      idea: [
        'Do not ask which lamp goes where. Ask for each path how many lamps have to go over it. Take all huts on one side and count them and their lamps. If there are two lamps too many, these two must go over the path. If two are missing, two must come.',
        'So the number for the path is the difference between lamps and huts on one side, without its sign. Add up these numbers over all paths.',
      ],
      right: 'Fewer cannot be enough, because a side is joined to the rest by this one path only. And it can be done with exactly so many: every lamp too many goes towards the nearest lack behind a path that wants one, and no path is used in both directions. As long as a hut lacks a lamp, some path next to a spare lamp still waits for it.',
      use: 'For a small village, and to understand why every path can be looked at by itself.',
      views: { tree: LAMPS },
      *steps({ paths, lamps }) {
        const { n, back, behind, tree } = drawn(paths, lamps), all = range(0, n)
        let steps = 0
        yield { at: 'begin', say: 'Take one path after the other. Count huts and lamps on one side of it.', vars: { steps }, tree: tree(lamps) }
        for (const [a, b] of paths) {
          const side = back[b] === a ? behind(b) : all.filter((v) => !behind(a).includes(v)), lit = sum(side.map((v) => lamps[v])), extra = lit - side.length
          steps += Math.abs(extra)
          yield { at: ['count', 'add'], say: `Path ${a} to ${b}, the side of ${b}: ${many(side.length, 'hut')}, ${many(lit, 'lamp')}. ${extra === 0 ? 'That fits, nothing goes over the path.' : extra > 0 ? `${extra} too many, so ${many(extra, 'step')}.` : `${-extra} missing, so ${many(-extra, 'step')}.`}`, vars: { a, b, extra, steps }, tree: tree(lamps, { [extra === 0 ? 'good' : 'now']: side }) }
        }
        yield { at: 'end', say: `Over all paths together these are ${many(steps, 'step')}.`, vars: { steps }, tree: tree(lamps) }
        return steps
      },
      code: {
        python: `
def fewest_steps(paths, lamps):
    links = [[] for _ in lamps]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    steps = 0                                     #@ begin
    for a, b in paths:
        extra, waiting = 0, [(b, a)]
        while waiting:
            v, back = waiting.pop()
            extra += lamps[v] - 1                 #@ count
            for w in links[v]:
                if w != back:
                    waiting.append((w, v))
        steps += abs(extra)                       #@ add
    return steps                                  #@ end
`,
        js: `
function fewestSteps(paths, lamps) {
  const links = lamps.map(() => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  let steps = 0;                                  //@ begin
  for (const [a, b] of paths) {
    const waiting = [[b, a]];
    let extra = 0;
    while (waiting.length > 0) {
      const [v, back] = waiting.pop();
      extra += lamps[v] - 1;                      //@ count
      for (const w of links[v]) {
        if (w !== back) waiting.push([w, v]);
      }
    }
    steps += Math.abs(extra);                     //@ add
  }
  return steps;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestSteps(int[][] paths, int[] lamps) {
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < lamps.length; i++) links.add(new ArrayList<>());
    for (int[] p : paths) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    long steps = 0;                               //@ begin
    for (int[] p : paths) {
      Deque<int[]> waiting = new ArrayDeque<>();
      waiting.push(new int[] {p[1], p[0]});
      int extra = 0;
      while (!waiting.isEmpty()) {
        int[] now = waiting.pop();
        extra += lamps[now[0]] - 1;               //@ count
        for (int w : links.get(now[0])) {
          if (w != now[1]) waiting.push(new int[] {w, now[0]});
        }
      }
      steps += Math.abs(extra);                   //@ add
    }
    return steps;                                 //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

long long fewestSteps(const vector<vector<int>>& paths, const vector<int>& lamps) {
  vector<vector<int>> links(lamps.size());
  for (const vector<int>& p : paths) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  long long steps = 0;                            //@ begin
  for (const vector<int>& p : paths) {
    vector<pair<int, int>> waiting = {{p[1], p[0]}};
    int extra = 0;
    while (!waiting.empty()) {
      auto [v, back] = waiting.back();
      waiting.pop_back();
      extra += lamps[v] - 1;                      //@ count
      for (int w : links[v]) {
        if (w != back) waiting.push_back({w, v});
      }
    }
    steps += abs(extra);                          //@ add
  }
  return steps;                                   //@ end
}
`,
      },
    },
    {
      id: 'hand-the-rest-on',
      name: 'Settle the outer huts first and hand the rest on',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk puts the huts in order, and a second round settles each of them once. For 100,000 huts about 400,000 small steps.',
      idea: [
        'A hut at the very end has only one path. If it has four lamps, it keeps one and sends three over this path. If it has none, one must come over it. Either way the number of steps for this path is fixed.',
        'Then the hut is settled, and the next one towards hut 0 takes over what it was sent, or what it owes. This is one number: lamps too many, or a minus for those missing. So go from the outside to hut 0, add up the numbers without their signs and hand them on with their signs.',
      ],
      right: 'When a hut has its turn, all huts behind it have handed on their numbers. So its own number says how many lamps the whole part behind its path has too many or too few. So many have to cross this path, not one more or less. In hut 0 the number is 0 in the end, because there are as many lamps as huts.',
      use: 'Whenever something has to be evened out along a tree: goods between depots, debts along a chain, water between basins.',
      views: { tree: { type: 'tree', label: 'lamps too many (+) or missing (-)' } },
      *steps({ paths, lamps }) {
        const { n, back, order, kids, tree } = drawn(paths, lamps), extra = lamps.map((x) => x - 1), notes = () => extra.map(sign), done = []
        let steps = 0
        yield { at: 'begin', say: 'Each hut keeps one lamp. Below it stands what it has too many, or a minus for what is missing.', vars: { steps }, tree: tree(notes()) }
        for (const v of order.slice(1).reverse()) {
          const x = extra[v], up = back[v], outer = !kids[v].length
          steps += Math.abs(x)
          extra[up] += x
          done.push(v)
          yield { at: ['add', 'hand'], say: `Hut ${v}${outer ? '' : ', with all behind it,'} ${x === 0 ? `is even. Nothing goes over the path to ${up}.` : x > 0 ? `has ${x} too many. ${x === 1 ? 'It goes' : 'They go'} to hut ${up}: ${many(x, 'step')}.` : `lacks ${-x}. Hut ${up} has to send ${x === -1 ? 'it' : 'them'}: ${many(-x, 'step')}.`}`, vars: { extra: sign(x), steps }, tree: tree(notes(), { now: [v], pair: [up], gone: done.slice(0, -1) }) }
        }
        yield { at: 'end', say: `Hut 0 comes out even, as it has to. Together ${many(steps, 'step')}.`, vars: { steps }, tree: tree(notes(), { good: [0] }) }
        return steps
      },
      code: {
        python: `
def fewest_steps(paths, lamps):
    links = [[] for _ in lamps]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    back = [-1] * len(lamps)
    order = [0]
    for v in order:
        for w in links[v]:
            if w != back[v]:
                back[w] = v
                order.append(w)
    extra = [x - 1 for x in lamps]                #@ begin
    steps = 0
    for v in reversed(order[1:]):
        steps += abs(extra[v])                    #@ add
        extra[back[v]] += extra[v]                #@ hand
    return steps                                  #@ end
`,
        js: `
function fewestSteps(paths, lamps) {
  const links = lamps.map(() => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  const back = lamps.map(() => -1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w === back[v]) continue;
      back[w] = v;
      order.push(w);
    }
  }
  const extra = lamps.map((x) => x - 1);          //@ begin
  let steps = 0;
  for (let i = order.length - 1; i > 0; i--) {
    const v = order[i];
    steps += Math.abs(extra[v]);                  //@ add
    extra[back[v]] += extra[v];                   //@ hand
  }
  return steps;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestSteps(int[][] paths, int[] lamps) {
    int n = lamps.length, end = 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : paths) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int[] back = new int[n], order = new int[n], extra = new int[n];
    back[0] = -1;
    for (int i = 0; i < end; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == back[v]) continue;
        back[w] = v;
        order[end++] = w;
      }
    }
    for (int i = 0; i < n; i++) extra[i] = lamps[i] - 1;     //@ begin
    long steps = 0;
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];
      steps += Math.abs(extra[v]);                //@ add
      extra[back[v]] += extra[v];                 //@ hand
    }
    return steps;                                 //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long fewestSteps(const vector<vector<int>>& paths, const vector<int>& lamps) {
  int n = lamps.size();
  vector<vector<int>> links(n);
  for (const vector<int>& p : paths) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  vector<int> back(n, -1), order = {0}, extra(n);
  for (size_t i = 0; i < order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == back[v]) continue;
      back[w] = v;
      order.push_back(w);
    }
  }
  for (int i = 0; i < n; i++) extra[i] = lamps[i] - 1;       //@ begin
  long long steps = 0;
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];
    steps += abs(extra[v]);                       //@ add
    extra[back[v]] += extra[v];                   //@ hand
  }
  return steps;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fetches the nearest spare lamp',
      js: `
function fewestSteps(paths, lamps) {
  const links = lamps.map(() => []), now = [...lamps];
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  let steps = 0;
  for (let hut = 0; hut < now.length; hut++) {
    if (now[hut] > 0) continue;
    const waiting = [[hut, -1, 0]];
    for (const [v, back, far] of waiting) {
      if (now[v] > 1) { now[v]--; now[hut]++; steps += far; break; }
      for (const w of links[v]) if (w !== back) waiting.push([w, v, far + 1]);
    }
  }
  return steps;
}
`,
    },
    {
      name: 'Counts the huts without a lamp',
      js: `
function fewestSteps(paths, lamps) {
  return lamps.filter((x) => x === 0).length;
}
`,
    },
    ...[
      ['Carries only upwards', 'steps += Math.max(0, extra[v]);'],
      ['Carries only downwards', 'steps += Math.max(0, -extra[v]);'],
      ['Counts each path only once', 'if (extra[v] !== 0) steps++;'],
    ].map(([name, line]) => ({
      name,
      js: `
function fewestSteps(paths, lamps) {
  const links = lamps.map(() => []), back = lamps.map(() => -1), order = [0], extra = lamps.map((x) => x - 1);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  let steps = 0;
  for (const v of order.slice(1).reverse()) {
    ${line}
    extra[back[v]] += extra[v];
  }
  return steps;
}
`,
    })),
    {
      name: 'Evens out the branches first',
      js: `
function fewestSteps(paths, lamps) {
  const links = lamps.map(() => []), back = lamps.map(() => -1), order = [0], below = lamps.map(() => 0);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  let steps = 0;
  for (const v of order.reverse()) {
    steps += Math.abs(below[v]);
    if (v) below[back[v]] += below[v] + lamps[v] - 1;
  }
  return steps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Fetching the nearest lamp', text: 'It looks thrifty, but the nearest spare lamp may be the only one within reach of another hut. Do not pair huts with lamps at all. Count how many lamps have to cross each path.', wrong: 'Fetches the nearest spare lamp', shows: { paths: [[1, 2], [2, 0], [0, 3], [3, 4]], lamps: [0, 2, 1, 2, 0] } },
    { title: 'Forgetting the minus', text: 'A part that lacks two lamps costs two steps just like a part with two too many. Only the direction is another one. So count without the sign.', wrong: 'Carries only upwards', shows: { paths: [[0, 1]], lamps: [2, 0] } },
    { title: 'Adding first and counting later', text: 'One branch has a lamp too many, the other lacks one. Together they are even, but the lamp still has to go up one path and down the other. So count at each path, and only then hand the number on, with its sign.', wrong: 'Evens out the branches first', shows: { paths: [[0, 1], [0, 3], [3, 2]], lamps: [1, 2, 0, 1] } },
    { title: 'Keeping the sum in 32 bits', text: 'If all lamps are at one end of a long row, 99,999 cross the first path, 99,998 the second, and so on. That makes about 5 billion steps. In Java and C++ the sum needs the larger type.' },
  ],
  questions: [
    { q: 'What if a hut has to send lamps that have not arrived yet?', a: 'Then it waits. The number of steps says nothing about their order. Begin with huts that have a spare lamp and a path that wants one, and new such huts appear until all are settled.' },
    { q: 'Does the answer depend on which hut I begin with?', a: 'No. With another beginning a path may see its other side as the part behind it. What one side has too many the other lacks, so the number without its sign stays the same.' },
    { q: 'How would I return the steps themselves?', a: 'Note the sign for each path. Go once from the outside inwards and write down all lamps that move towards hut 0. Then go from hut 0 outwards and write down those that move away. In this order every lamp is there when it is needed.' },
    { q: 'What changes if the paths have lengths?', a: 'Only the last step: multiply the number for each path by its length before you add it up. How many lamps cross a path does not depend on how long it is.' },
  ],
  related: ['how-many-ways-use-each-line', 'size-of-every-subtree', 'cut-a-tree-into-even-groups'],
}
