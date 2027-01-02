const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const trailsSay = (k) => (k === 1 ? '1 trail' : `${k} trails`)
const FIRST = [[1, 2], [3, 0], [0, 1], [2, 0], [4, 5], [3, 2], [5, 4], [6, 6]]
const spots = (trails) => (String(trails) === String(FIRST) ? { pos: [[0, 0], [1.6, 0], [1.6, 1.7], [0, 1.7], [2.9, 0], [4.2, 0], [3.6, 1.6]] } : {})
// The groups of shelters that are joined by these trails
function groupsOf(n, trails) {
  const group = range(0, n)
  for (const [a, b] of trails) { const old = group[a], now = group[b]; if (old !== now) for (let v = 0; v < n; v++) if (group[v] === old) group[v] = now }
  return [...new Set(group)].map((g) => range(0, n).filter((v) => group[v] === g))
}
// The shelters on a way from a to b over some trails, or null
function wayOver(n, trails, a, b) {
  const before = Array(n).fill(-1), ring = [a]
  before[a] = a
  for (const v of ring) for (const [x, y] of trails) for (const [p, q] of [[x, y], [y, x]]) if (p === v && before[q] < 0) { before[q] = v; ring.push(q) }
  if (before[b] < 0) return null
  const way = [b]
  while (way[0] !== a) way.unshift(before[way[0]])
  return way
}
const pairs = (way) => way.slice(1).map((v, i) => [way[i], v])
// Counting groups, with some lines changed, for the wrong answers
const changed = ({ count = 'groups++', skip = '', result = 'trails.length - (n - groups)' }) => `
function trailsToClose(n, trails) {
  const near = Array.from({ length: n }, () => []), seen = Array(n).fill(false);
  for (const [a, b] of trails) { near[a].push(b); near[b].push(a); }
  let groups = 0;
  for (let first = 0; first < n; first++) {
    if (seen[first]) continue;
    ${skip}
    ${count};
    seen[first] = true;
    const ring = [first];
    for (const v of ring) for (const w of near[v]) if (!seen[w]) { seen[w] = true; ring.push(w); }
  }
  return ${result};
}
`

export default {
  rank: 16010,
  title: 'How many roads can be closed',
  known: ['redundant connections', 'circuit rank'],
  also: ['edges outside a spanning forest', 'cyclomatic number', 'count redundant edges'],
  level: 'easy',
  sections: ['graph-search', 'advanced-graphs'],
  parts: { 'shortest-paths': 'minimum-spanning-tree' },
  tags: ['spanning tree', 'union-find', 'graph', 'counting'],
  topics: ['graph-traversal', 'dsu', 'mst'],
  about: 'The birds need quiet. Close as many trails of a nature reserve as possible, but everybody must still get everywhere.',

  task: [
    'A nature reserve has `n` shelters, numbered from 0 to `n - 1`, and a list of `trails`. A trail `[a, b]` joins the shelters `a` and `b` and can be walked in both directions. The same two shelters may be joined by several trails, and a round trail may lead back to the shelter where it begins.',
    'The birds need quiet, so the rangers want to close as many trails as possible. But wherever you can walk from one shelter to another today, this must still be possible afterwards. A longer way is fine.',
    'Return the largest number of trails that can be closed. Not all shelters have to be connected today. Where there is no way now, none is needed later.',
  ],
  call: {
    name: 'trailsToClose',
    takes: {
      n: { type: 'int', label: 'Shelters', min: 1, max: 100000, most: 8 },
      trails: { type: 'int[][]', label: 'Trails', min: 0, max: 99999, least: 0, upTo: 200000, most: 10, width: 2 },
    },
    gives: 'int',
    valid({ n, trails }) {
      for (const [a, b] of trails) if (a >= n || b >= n) return `There is no shelter ${Math.max(a, b)}. The last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, trails: FIRST }, out: 4, why: 'Shelters 0 to 3 stay connected with three trails, for example 1-2, 3-0 and 0-1, so two can be closed. Between 4 and 5 one of the two trails is enough. And the round trail at shelter 6 is never needed.' },
    { in: { n: 4, trails: [[3, 1], [0, 3]] }, out: 0, why: 'Without 3-1 nobody gets to shelter 1, and without 0-3 nobody gets to shelter 0. Shelter 2 has no trail, and that stays so.' },
  ],
  limits: [
    { is: '1 to 100,000 shelters', so: 'A search that calls itself from shelter to shelter can get 100,000 calls deep. Use a list of waiting shelters.' },
    { is: '0 to 200,000 trails', so: 'A search of its own for each trail would look at billions of shelters.' },
    { is: 'Trails can be double or lead back to their beginning', so: 'Count every entry of the list. Each of them can be closed for itself.', met: ({ trails }) => trails.some(([a, b]) => a === b) || new Set(trails.map(([a, b]) => Math.min(a, b) * 100000 + Math.max(a, b))).size < trails.length },
  ],
  hints: [
    'Turn the question round: how many trails have to stay open?',
    'Take a group of 5 shelters that are connected. With how many trails can you keep them together, at the least?',
    'Each group of `k` shelters needs `k - 1` trails. What is that for all groups together?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'shelters and trails' } },
    *steps({ n, trails }) {
      const draw = (says, { kept = [], closed = [], tone = {}, vars = {} } = {}) => ({ say: says, vars, map: { nodes: range(0, n), edges: trails, ...spots(trails), tone, paths: { good: kept, bad: closed } } })
      yield draw('Seven shelters and eight trails. Two of the trails join 4 and 5, and one leads from 6 back to 6.')
      yield draw('In the group 0, 1, 2 and 3 these three trails are enough. The other two can be closed.', { kept: [[1, 2], [3, 0], [0, 1]], closed: [[2, 0], [3, 2]], vars: { closed: 2 } })
      yield draw('Between 4 and 5 one trail is enough, and nobody needs the round trail at 6. That makes 4 closed trails.', { kept: [[1, 2], [3, 0], [0, 1], [4, 5]], closed: [[2, 0], [3, 2], [5, 4], [6, 6]], vars: { closed: 4 } })
      yield draw('There was no way between the three groups before, so none is needed now.', { tone: { now: [0, 1, 2, 3], pair: [4, 5], kept: [6] }, vars: { closed: 4 } })
    },
  },
  hidden: [
    { name: 'Nothing there', in: { n: 1, trails: [] }, breaks: 'Going wrong with an empty list. There is nothing to close.' },
    { name: 'Three round trails', in: { n: 1, trails: [[0, 0], [0, 0], [0, 0]] }, breaks: 'Leaving out trails that lead back to their beginning. All three can be closed.', catches: ['Leaves out round trails', 'Closes only trails that are there twice'] },
    { name: 'A single ring', in: { n: 5, trails: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }, breaks: 'Counting every trail that could be closed by itself. Each of the five can be spared, but only one of them.', catches: ['Counts every trail that is on a ring'] },
    { name: 'Two rings far apart', in: { n: 6, trails: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] }, breaks: 'Believing that `n - 1` trails have to stay. Two groups need one less, so 2 can be closed.', catches: ['Believes that all shelters are connected'] },
    { name: 'Lonely shelters', in: { n: 7, trails: [[2, 5], [5, 2]] }, breaks: 'Going below 0, or forgetting that a shelter without a trail is a group too. The answer is 1.', catches: ['Believes that all shelters are connected', 'Forgets lonely shelters'] },
    { name: 'Joined at the end', in: { n: 6, trails: [[0, 1], [2, 3], [4, 5], [3, 4], [1, 2], [5, 0]] }, breaks: 'Comparing numbers that were written down before two groups became one. Only the last trail closes the ring.', catches: ['Joins two shelters and not their groups'] },
    { name: 'All trails are needed', in: { n: 6, trails: [[5, 3], [3, 1], [1, 4], [4, 2], [2, 0]] }, breaks: 'Closing something in any case. These five trails are a single long way.' },
    { name: 'Ninety shelters', size: 90, make: (r, n) => ({ n, trails: r.list(n, () => [r.int(0, n - 1), r.int(0, n - 1)]) }), breaks: 'Being right only for one or two groups.', catches: ['Forgets lonely shelters', 'Believes that all shelters are connected'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching anew for each of 200,000 trails.', catches: ['one-by-one'] },
    { name: 'Largest size, one long way', size: 100000, make: 'worst', breaks: 'The same. Each trail of a long way is needed, and the search finds out only after it has seen half of the shelters.', catches: ['one-by-one'] },
    { name: 'Largest size, many small groups', size: 100000, make: (r, n) => ({ n, trails: r.shuffle(range(0, 2 * n).map((i) => { const at = (i % Math.floor(n / 4)) * 4; return [at + r.int(0, 3), at + r.int(0, 3)] })) }), breaks: 'Being slow when there are 25,000 groups, or losing some of them.', catches: ['Believes that all shelters are connected'] },
  ],
  random(r, n) {
    if (n) return { n, trails: r.list(2 * n, () => [r.int(0, n - 1), r.int(0, n - 1)]) }
    const size = r.int(1, 7), count = {}
    return { n: size, trails: r.list(r.int(0, 9), () => [r.int(0, size - 1), r.int(0, size - 1)]).filter(([a, b]) => { const key = Math.min(a, b) * 10 + Math.max(a, b); count[key] = (count[key] ?? 0) + 1; return count[key] <= 2 }) }
  },
  worst: (n) => ({ n, trails: [...range(1, n).map((v) => [v, v - 1]).reverse(), ...range(0, n).map((v) => [v, v])] }),

  approaches: [
    {
      id: 'one-by-one',
      name: 'Close one after the other and look',
      time: 'O(m · (n + m))', space: 'O(n + m)', growth: false,
      cost: 'Each of the m trails gets a search, and it may see all n shelters. If the trails form one long way, half of 100,000 shelters are seen each time, 5 billion in all.',
      idea: [
        'Take the trails in the order of the list. Close one, and look whether there is still a way between its two ends. If there is, it stays closed. If not, open it again.',
        'Only its own ends have to be checked. Whoever used this trail before can take the other way between them.',
      ],
      right: 'At the end no open trail can be spared, so each group is connected without any ring. Such a network has exactly one trail less than shelters, no matter in which order the trails were tried. So no other order closes more.',
      use: 'When there are few trails, or when it is important which ones go first, for example the worst kept ones.',
      views: { map: { type: 'graph', label: 'green: open, red: closed' } },
      *steps({ n, trails }) {
        let open = [...trails]
        const closed = []
        // The open trails on a way, each written as in the list
        const used = (way) => pairs(way).map(([x, y]) => open.find(([a, b]) => (a === x && b === y) || (a === y && b === x)))
        const draw = (at, says, extra = {}, tone = {}) => ({ at, say: says, vars: { closed: closed.length }, map: { nodes: range(0, n), edges: trails, ...spots(trails), tone, paths: { good: open, bad: closed, ...extra } } })
        yield draw('begin', `All ${trailsSay(trails.length)} ${trails.length === 1 ? 'is' : 'are'} open, and none is closed yet.`)
        for (const trail of trails) {
          const [a, b] = trail, rest = open.filter((x) => x !== trail), way = wayOver(n, rest, a, b)
          if (way) { open = rest; closed.push(trail) }
          yield draw(way ? ['try', 'spare'] : ['try', 'needed'], way ? a === b ? `${a}-${b} leads back to ${a}. Nobody needs it, so close it.` : `Without ${a}-${b} there is still ${way.length === 2 ? 'another trail between them' : `the way ${way.join(', ')}`}. Close it.` : `Without ${a}-${b} there is no way from ${a} to ${b}. Open it again.`, way ? { now: used(way) } : { now: [trail] }, { now: a === b ? [a] : [a, b] })
        }
        yield draw('end', `Every trail was tried. ${closed.length} can be closed.`)
        return closed.length
      },
      code: {
        python: `
def trails_to_close(n, trails):
    near = [[] for _ in range(n)]
    for i, (a, b) in enumerate(trails):
        near[a].append((b, i))
        near[b].append((a, i))
    is_open = [True] * len(trails)                   #@ begin
    seen = [-1] * n

    def still_a_way(a, b, search):
        waiting = [a]
        seen[a] = search
        for v in waiting:
            if v == b:
                return True
            for w, i in near[v]:
                if is_open[i] and seen[w] != search:
                    seen[w] = search
                    waiting.append(w)
        return False

    closed = 0                                       #@ begin
    for i, (a, b) in enumerate(trails):
        is_open[i] = False                           #@ try
        if still_a_way(a, b, i):
            closed += 1                              #@ spare
        else:
            is_open[i] = True                        #@ needed
    return closed                                    #@ end
`,
        js: `
function trailsToClose(n, trails) {
  const near = Array.from({ length: n }, () => []);
  trails.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  const isOpen = trails.map(() => true), seen = Array(n).fill(-1);     //@ begin

  function stillAWay(a, b, search) {
    const waiting = [a];
    seen[a] = search;
    for (const v of waiting) {
      if (v === b) return true;
      for (const [w, i] of near[v]) {
        if (!isOpen[i] || seen[w] === search) continue;
        seen[w] = search;
        waiting.push(w);
      }
    }
    return false;
  }

  let closed = 0;                                    //@ begin
  for (let i = 0; i < trails.length; i++) {
    isOpen[i] = false;                               //@ try
    if (stillAWay(trails[i][0], trails[i][1], i)) {
      closed++;                                      //@ spare
    } else {
      isOpen[i] = true;                              //@ needed
    }
  }
  return closed;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] shut;
  static int[] seen, waiting;

  static boolean stillAWay(int a, int b, int search) {
    int size = 0;
    waiting[size++] = a;
    seen[a] = search;
    for (int at = 0; at < size; at++) {
      if (waiting[at] == b) return true;
      for (int[] next : near.get(waiting[at])) {
        if (shut[next[1]] || seen[next[0]] == search) continue;
        seen[next[0]] = search;
        waiting[size++] = next[0];
      }
    }
    return false;
  }

  static int trailsToClose(int n, int[][] trails) {
    near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int i = 0; i < trails.length; i++) {
      near.get(trails[i][0]).add(new int[] {trails[i][1], i});
      near.get(trails[i][1]).add(new int[] {trails[i][0], i});
    }
    shut = new boolean[trails.length];               //@ begin
    waiting = new int[n];
    seen = new int[n];
    Arrays.fill(seen, -1);
    int closed = 0;                                  //@ begin
    for (int i = 0; i < trails.length; i++) {
      shut[i] = true;                                //@ try
      if (stillAWay(trails[i][0], trails[i][1], i)) {
        closed++;                                    //@ spare
      } else {
        shut[i] = false;                             //@ needed
      }
    }
    return closed;                                   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int trailsToClose(int n, const vector<vector<int>>& trails) {
  vector<vector<pair<int, int>>> near(n);
  for (int i = 0; i < (int)trails.size(); i++) {
    near[trails[i][0]].push_back({trails[i][1], i});
    near[trails[i][1]].push_back({trails[i][0], i});
  }
  vector<bool> isOpen(trails.size(), true);          //@ begin
  vector<int> seen(n, -1);
  auto stillAWay = [&](int a, int b, int search) {
    vector<int> waiting = {a};
    seen[a] = search;
    for (size_t at = 0; at < waiting.size(); at++) {
      int v = waiting[at];
      if (v == b) return true;
      for (auto [w, i] : near[v]) {
        if (!isOpen[i] || seen[w] == search) continue;
        seen[w] = search;
        waiting.push_back(w);
      }
    }
    return false;
  };
  int closed = 0;                                    //@ begin
  for (int i = 0; i < (int)trails.size(); i++) {
    isOpen[i] = false;                               //@ try
    if (stillAWay(trails[i][0], trails[i][1], i)) {
      closed++;                                      //@ spare
    } else {
      isOpen[i] = true;                              //@ needed
    }
  }
  return closed;                                     //@ end
}
`,
      },
    },
    {
      id: 'same-group',
      name: 'Put the trails back one at a time',
      time: 'O((n + m) · log n)', space: 'O(n)', growth: false,
      cost: 'For each of the m trails two shelters look for the head of their group. The ways to the heads are shortened on each visit, so they stay short: a few steps for most of the 200,000 trails.',
      idea: [
        'Imagine a reserve without trails, where each shelter is a group of its own. Now put the trails back one at a time.',
        'If a trail joins two different groups, it is needed, and the groups become one. If both ends are in the same group already, there is a way between them without it. So it can be closed, and you count it.',
        'To see whether two shelters are in the same group, give each group a head. Each shelter points to another one of its group, and following the pointers leads to the head. When two groups are joined, the head of one points to the head of the other.',
      ],
      right: 'The trails that join two groups connect everything that the whole list connects, and there are no rings among them. So each of them is needed and all others are not.',
      use: 'When trails come one after another, or when they should be taken in a certain order. Sorted by length, this is how the cheapest network is found.',
      views: { map: { type: 'graph', label: 'green: needed, red: can be closed' }, head: { type: 'row', label: 'each shelter points to' } },
      *steps({ n, trails }) {
        const head = range(0, n), closed = [], kept = [], find = (v) => { while (head[v] !== v) v = head[v] = head[head[v]]; return v }
        const draw = (at, says, tone = {}, cells = {}) => ({ at, say: says, vars: { closed: closed.length }, map: { nodes: range(0, n), edges: trails.slice(0, kept.length + closed.length), ...spots(trails), tone, paths: { good: kept, bad: closed } }, head: { cells: [...head], tone: cells } })
        yield draw('begin', 'No trail is there yet. Each shelter points to itself and is the head of its own group.')
        for (const trail of trails) {
          const [a, b] = trail, x = find(a), y = find(b)
          if (x === y) { closed.push(trail); yield draw(['heads', 'spare'], a === b ? `${a}-${b} begins and ends in the same shelter. It can be closed.` : `${a}-${b}: both have the head ${x}, so there is a way already. This trail can be closed.`, { now: [a, b] }, { now: [x] }) } else { head[x] = y; kept.push(trail); yield draw(['heads', 'join'], `${a}-${b}: the heads are ${x} and ${y}, two groups. The trail stays, and ${x} points to ${y} now.`, { now: [a, b] }, { now: [x, y] }) }
        }
        yield draw('end', `${kept.length} trails are needed, and ${closed.length} can be closed.`)
        return closed.length
      },
      code: {
        python: `
def trails_to_close(n, trails):
    head = list(range(n))                            #@ begin
    closed = 0                                       #@ begin

    def find(v):
        while head[v] != v:
            head[v] = head[head[v]]
            v = head[v]
        return v

    for a, b in trails:
        x, y = find(a), find(b)                      #@ heads
        if x == y:
            closed += 1                              #@ spare
        else:
            head[x] = y                              #@ join
    return closed                                    #@ end
`,
        js: `
function trailsToClose(n, trails) {
  const head = Array.from({ length: n }, (_, v) => v);         //@ begin
  let closed = 0;                                    //@ begin

  function find(v) {
    while (head[v] !== v) {
      head[v] = head[head[v]];
      v = head[v];
    }
    return v;
  }

  for (const [a, b] of trails) {
    const x = find(a), y = find(b);                  //@ heads
    if (x === y) {
      closed++;                                      //@ spare
    } else {
      head[x] = y;                                   //@ join
    }
  }
  return closed;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] head;

  static int find(int v) {
    while (head[v] != v) {
      head[v] = head[head[v]];
      v = head[v];
    }
    return v;
  }

  static int trailsToClose(int n, int[][] trails) {
    head = new int[n];                               //@ begin
    for (int v = 0; v < n; v++) head[v] = v;         //@ begin
    int closed = 0;                                  //@ begin
    for (int[] trail : trails) {
      int x = find(trail[0]), y = find(trail[1]);    //@ heads
      if (x == y) {
        closed++;                                    //@ spare
      } else {
        head[x] = y;                                 //@ join
      }
    }
    return closed;                                   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int trailsToClose(int n, const vector<vector<int>>& trails) {
  vector<int> head(n);                               //@ begin
  iota(head.begin(), head.end(), 0);                 //@ begin
  int closed = 0;                                    //@ begin
  auto find = [&](int v) {
    while (head[v] != v) {
      head[v] = head[head[v]];
      v = head[v];
    }
    return v;
  };
  for (const auto& trail : trails) {
    int x = find(trail[0]), y = find(trail[1]);      //@ heads
    if (x == y) {
      closed++;                                      //@ spare
    } else {
      head[x] = y;                                   //@ join
    }
  }
  return closed;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-groups',
      name: 'Count the groups, then calculate',
      time: 'O(n + m)', space: 'O(n + m)', growth: false,
      cost: 'One search goes over the whole reserve. It sees each of the n shelters once and each of the m trails from both ends, so 500,000 looks for the largest reserve.',
      idea: [
        'Which trails are closed does not matter, only how many. So ask how many have to stay. To connect `k` shelters you need `k - 1` trails: begin with one shelter, and each trail brings in one more.',
        'With several groups each of them saves one. So `n - groups` trails have to stay, and all others can go.',
        'To count the groups, go over the shelters. If one has not been seen yet, a new group begins: count it, and mark everything that can be reached from there.',
      ],
      right: 'Fewer than `k - 1` trails cannot hold `k` shelters together, since every trail joins at most two pieces into one. And `k - 1` are enough: while there is a ring, one of its trails can go without cutting anything off, and without rings exactly `k - 1` are left.',
      use: 'When only the number is asked for. The same sum tells you how many independent rings a network has.',
      views: { map: { type: 'graph', label: 'shelters by group' } },
      *steps({ n, trails }) {
        const groups = groupsOf(n, trails), tones = ['pair', 'kept', 'good'], seen = []
        let need = 0
        const draw = (at, says, count, tone = {}) => ({ at, say: says, vars: { groups: count }, map: { nodes: range(0, n), edges: trails, ...spots(trails), tone } })
        const before = (i) => Object.fromEntries(tones.map((name, t) => [name, groups.slice(0, i).flatMap((list, g) => (g % 3 === t ? list : []))]))
        yield draw('begin', `There are ${n} shelters and ${trailsSay(trails.length)}. No shelter has been seen yet.`, 0)
        for (const [i, list] of groups.entries()) {
          seen.push(...list)
          need += list.length - 1
          yield draw(list.length > 1 ? ['new', 'mark'] : 'new', `Shelter ${list[0]} has not been seen, so group ${i + 1} begins. ${list.length > 1 ? `The search finds ${and(list.slice(1))} from here. ${list.length} shelters need ${trailsSay(list.length - 1)}.` : 'Nothing else can be reached from here, and one shelter needs no trail.'}`, i + 1, { ...before(i), now: list })
        }
        yield draw('end', `${n} shelters in ${groups.length === 1 ? 'one group' : `${groups.length} groups`} need ${n} − ${groups.length} = ${trailsSay(need)}. The other ${trails.length} − ${need} = ${trails.length - need} can be closed.`, groups.length, before(groups.length))
        return trails.length - need
      },
      code: {
        python: `
def trails_to_close(n, trails):
    near = [[] for _ in range(n)]
    for a, b in trails:
        near[a].append(b)
        near[b].append(a)
    seen = [False] * n                               #@ begin
    groups = 0                                       #@ begin
    for first in range(n):
        if seen[first]:
            continue
        groups += 1                                  #@ new
        seen[first] = True                           #@ new
        waiting = [first]
        for v in waiting:
            for w in near[v]:
                if not seen[w]:
                    seen[w] = True                   #@ mark
                    waiting.append(w)                #@ mark
    return len(trails) - (n - groups)                #@ end
`,
        js: `
function trailsToClose(n, trails) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of trails) {
    near[a].push(b);
    near[b].push(a);
  }
  const seen = Array(n).fill(false);                 //@ begin
  let groups = 0;                                    //@ begin
  for (let first = 0; first < n; first++) {
    if (seen[first]) continue;
    groups++;                                        //@ new
    seen[first] = true;                              //@ new
    const waiting = [first];
    for (const v of waiting) {
      for (const w of near[v]) {
        if (seen[w]) continue;
        seen[w] = true;                              //@ mark
        waiting.push(w);                             //@ mark
      }
    }
  }
  return trails.length - (n - groups);               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int trailsToClose(int n, int[][] trails) {
    List<List<Integer>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] trail : trails) {
      near.get(trail[0]).add(trail[1]);
      near.get(trail[1]).add(trail[0]);
    }
    boolean[] seen = new boolean[n];                 //@ begin
    int groups = 0;                                  //@ begin
    Deque<Integer> waiting = new ArrayDeque<>();
    for (int first = 0; first < n; first++) {
      if (seen[first]) continue;
      groups++;                                      //@ new
      seen[first] = true;                            //@ new
      waiting.add(first);
      while (!waiting.isEmpty()) {
        for (int w : near.get(waiting.poll())) {
          if (seen[w]) continue;
          seen[w] = true;                            //@ mark
          waiting.add(w);                            //@ mark
        }
      }
    }
    return trails.length - (n - groups);             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int trailsToClose(int n, const vector<vector<int>>& trails) {
  vector<vector<int>> near(n);
  for (const auto& trail : trails) {
    near[trail[0]].push_back(trail[1]);
    near[trail[1]].push_back(trail[0]);
  }
  vector<bool> seen(n, false);                       //@ begin
  int groups = 0;                                    //@ begin
  for (int first = 0; first < n; first++) {
    if (seen[first]) continue;
    groups++;                                        //@ new
    seen[first] = true;                              //@ new
    vector<int> waiting = {first};
    while (!waiting.empty()) {
      int v = waiting.back();
      waiting.pop_back();
      for (int w : near[v]) {
        if (seen[w]) continue;
        seen[w] = true;                              //@ mark
        waiting.push_back(w);                        //@ mark
      }
    }
  }
  return (int)trails.size() - (n - groups);          //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Believes that all shelters are connected', js: changed({ result: 'trails.length - (n - 1)' }) },
    { name: 'Forgets lonely shelters', js: changed({ skip: 'if (!near[first].length) continue;' }) },
    { name: 'Leaves out round trails', js: changed({ result: 'trails.filter(([a, b]) => a !== b).length - (n - groups)' }) },
    {
      name: 'Closes only trails that are there twice',
      js: `
function trailsToClose(n, trails) {
  const seen = new Set();
  for (const [a, b] of trails) if (a !== b) seen.add(Math.min(a, b) * n + Math.max(a, b));
  return trails.filter(([a, b]) => a !== b).length - seen.size;
}
`,
    },
    {
      name: 'Counts every trail that is on a ring',
      js: `
function trailsToClose(n, trails) {
  const near = Array.from({ length: n }, () => []), time = Array(n).fill(0), low = Array(n).fill(0), at = Array(n).fill(0), by = Array(n).fill(-1);
  trails.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  let clock = 0, needed = 0;
  for (let first = 0; first < n; first++) {
    if (time[first]) continue;
    const path = [first];
    time[first] = low[first] = ++clock;
    while (path.length) {
      const v = path.at(-1);
      if (at[v] < near[v].length) {
        const [w, i] = near[v][at[v]++];
        if (i === by[v]) continue;
        if (time[w]) low[v] = Math.min(low[v], time[w]);
        else { by[w] = i; time[w] = low[w] = ++clock; path.push(w); }
      } else {
        path.pop();
        if (!path.length) continue;
        const u = path.at(-1);
        low[u] = Math.min(low[u], low[v]);
        if (low[v] > time[u]) needed++;
      }
    }
  }
  return trails.length - needed;
}
`,
    },
    {
      name: 'Joins two shelters and not their groups',
      js: `
function trailsToClose(n, trails) {
  const group = Array.from({ length: n }, (_, v) => v);
  let closed = 0;
  for (const [a, b] of trails) {
    if (group[a] === group[b]) closed++;
    else group[b] = group[a];
  }
  return closed;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting with one group only', text: 'The rule `n - 1` holds for a reserve where all shelters are connected. With more groups, fewer trails have to stay, because nobody has to get from one group to another.', wrong: 'Believes that all shelters are connected', shows: { n: 4, trails: [[0, 1], [2, 3], [3, 2]] } },
    { title: 'Closing all trails that can be spared', text: 'Each trail of a ring can be spared, as long as the others stay. After the first one is closed, the ring is open and all others are needed.', wrong: 'Counts every trail that is on a ring', shows: { n: 3, trails: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Forgetting shelters without a trail', text: 'A lonely shelter is a group of one. It needs no trail, but it has to be counted, or the sum `n - groups` gets too large.', wrong: 'Forgets lonely shelters', shows: { n: 3, trails: [[1, 2], [2, 1]] } },
    { title: 'Joining the two ends only', text: 'If a trail joins two groups, all their shelters belong together from then on. Changing the entry of one end leaves the others behind. So let the heads of the groups point to each other.', wrong: 'Joins two shelters and not their groups', shows: { n: 4, trails: [[0, 1], [2, 3], [1, 3], [0, 2]] } },
  ],
  questions: [
    { q: 'How do I find out which trails to close?', a: 'Put the trails back one at a time and note every one whose ends are in the same group already. Those can be closed together. Another order gives another choice, but always the same number.' },
    { q: 'What if the rangers want to keep the shortest trails?', a: 'Sort the trails by length first and put them back in this order. The ones that stay then have the smallest total length of all choices. This is the algorithm of Kruskal.' },
    { q: 'What if two ways should remain between any two shelters?', a: 'That is a much harder question. Keeping a network safe against the loss of one trail with as few trails as possible has no known fast solution in general.' },
  ],
  related: ['links-missing-to-connect-everything', 'cheapest-network-that-connects-all', 'is-it-a-spanning-tree', 'roads-that-must-may-or-never-belong-to-it'],
}
