const ports = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const links = (canals) => canals.map(([a, b]) => [a, b])
// The first sample: start on the left, goal on the right
const spots = (n, canals) => (String(canals) === '0,1,9,0,2,4,1,2,7,1,3,8,2,4,6,3,4,5,3,5,3,4,5,6' ? { pos: [[0, 0.55], [0.9, 0], [0.9, 1.1], [2.1, 0], [2.1, 1.1], [3, 0.55]] } : {})
const map = (n, canals, more = {}) => ({ nodes: ports(n), edges: canals, ...spots(n, canals), ...more })
// Harbours a boat of this width gets to, and from where it came
const sail = (n, canals, start, width) => {
  const near = ports(n).map(() => []), from = Array(n).fill(null), seen = [start]
  for (const [a, b, w] of canals) if (w >= width) { near[a].push(b); near[b].push(a) }
  for (const x of seen) for (const y of near[x]) if (!seen.includes(y)) { seen.push(y); from[y] = x }
  return { seen, from }
}
const wayTo = (from, x) => { const way = [x]; while (from[way[0]] !== null) way.unshift(from[way[0]]); return way }

export default {
  rank: 308,
  title: 'Widest way from start to goal',
  known: ['maximum bottleneck path', 'widest path problem', "Dijkstra's algorithm"],
  also: ['maximum capacity path', 'path with the largest minimum edge', 'heaviest load over bridges'],
  level: 'medium',
  tags: ['shortest path', 'heap', 'union-find', 'greedy', 'graph'],
  topics: ['dijkstra-bellman', 'dsu', 'mst', 'heaps'],
  about: 'Canals of different widths join the harbours of a country. How wide may a boat be that still gets from one harbour to another?',

  task: [
    'A country has `n` harbours, numbered from 0 to `n - 1`. A canal `[a, b, width]` joins the harbours `a` and `b` and can be used in both directions. A boat fits into a canal if it is not wider than the canal. There can be several canals between the same two harbours.',
    'A shipyard wants to build a boat that sails from harbour `start` to harbour `goal`, as wide as possible. On each way the narrowest canal decides. Return the width of the widest boat for which there is a way. If no canals lead from `start` to `goal`, return 0.',
  ],
  call: {
    name: 'widestBoat',
    takes: {
      n: { type: 'int', label: 'Harbours', min: 2, max: 20000, most: 8 },
      canals: { type: 'int[][]', label: 'Canals (from, to, width)', min: 0, max: 100000, least: 0, upTo: 40000, most: 11 },
      start: { type: 'int', label: 'Start', min: 0, max: 19999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 19999 },
    },
    gives: 'int',
    valid({ n, canals, start, goal }) {
      for (const canal of canals) {
        if (canal.length !== 3) return 'Each canal needs two harbours and a width, such as [0, 3, 7].'
        if (canal[0] >= n || canal[1] >= n) return `There is no harbour ${Math.max(canal[0], canal[1])}. With ${n} harbours the last one is ${n - 1}.`
        if (canal[0] === canal[1]) return `A canal leads from harbour ${canal[0]} to itself.`
        if (canal[2] < 1) return 'The width of a canal is at least 1.'
      }
      if (start >= n || goal >= n) return `Start and goal have to be harbours from 0 to ${n - 1}.`
      if (start === goal) return 'Start and goal have to be different harbours.'
    },
  },
  examples: [
    { in: { n: 6, canals: [[0, 1, 9], [0, 2, 4], [1, 2, 7], [1, 3, 8], [2, 4, 6], [3, 4, 5], [3, 5, 3], [4, 5, 6]], start: 0, goal: 5 }, out: 6, why: 'Over 0, 1, 2, 4, 5 the narrowest canal is 6 wide. Every other way has a narrower one in it.' },
    { in: { n: 4, canals: [[0, 1, 5], [0, 1, 8], [1, 3, 7], [2, 0, 9]], start: 3, goal: 0 }, out: 7, why: 'Between 0 and 1 there are two canals, and the boat takes the one with 8. So the 7 between 3 and 1 decides.' },
    { in: { n: 4, canals: [[0, 1, 6], [2, 3, 6]], start: 0, goal: 3 }, out: 0, why: 'From 0 only 1 can be reached, however narrow the boat is.' },
  ],
  limits: [
    { is: '2 to 20,000 harbours', so: '`start` and `goal` are two of them, never the same one. There are far too many ways between them to try them all.' },
    { is: '0 to 40,000 canals', so: 'Sorting them or looking at each one a few times is fine. A new search through the whole network for each canal is over a billion steps.' },
    { is: 'Widths from 1 to 100,000', so: 'The answer is always the width of one of the canals, or 0.', met: ({ canals }) => canals.some((x) => x[2] === 1) || canals.some((x) => x[2] === 100000) },
  ],
  hints: [
    'If you know how wide the boat is, which canals can you cross out on the map? What is left to be checked then?',
    'Turn it around: all canals are dry, and you fill them with water one after the other, the widest first. When can you stop?',
    'Or write at each harbour the widest boat that gets there, as far as you know. For which harbour is this number certainly final?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'harbours, and the width of each canal' } },
    *steps({ n, canals, start, goal }) {
      const draw = (say, way = [], look = 'good', vars = {}) => ({ say, vars, map: map(n, canals, { tone: { kept: [start, goal].filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: pairs(way) } }) })
      yield draw('Six harbours, and at each canal its width. Wanted is the widest boat that can get from 0 to 5.')
      yield draw('Over 0, 1, 3, 5 the canals have the widths 9, 8 and 3. The 3 decides: only a boat of at most 3 gets through here.', [0, 1, 3, 5], 'bad', { boat: 3 })
      yield draw('Over 0, 2, 4, 5 they have 4, 6 and 6. Here a boat of 4 gets through.', [0, 2, 4, 5], 'bad', { boat: 4 })
      yield draw('Over 0, 1, 2, 4, 5 they have 9, 7, 6 and 6, so a boat of 6 gets through. How long the way is does not count.', [0, 1, 2, 4, 5], 'good', { boat: 6 })
      yield draw('For a boat of 7 there is no way at all to 5. So the answer is 6, the width of the boat.', [0, 1, 2, 4, 5], 'good', { boat: 6 })
    },
  },
  cases: [
    { name: 'One canal', in: { n: 2, canals: [[1, 0, 100000]], start: 0, goal: 1 } },
    { name: 'No canals', in: { n: 3, canals: [], start: 2, goal: 0 } },
    { name: 'The widest canal leads into a dead end', in: { n: 6, canals: [[0, 1, 5], [0, 2, 9], [2, 3, 9], [1, 4, 5], [4, 5, 6], [3, 2, 2], [2, 5, 1]], start: 0, goal: 5 } },
    { name: 'The direct canal is narrow', in: { n: 5, canals: [[0, 4, 2], [0, 1, 5], [1, 2, 4], [2, 3, 6], [3, 4, 5]], start: 0, goal: 4 } },
    { name: 'One narrow canal on every way', in: { n: 6, canals: [[0, 1, 90], [1, 2, 80], [0, 2, 70], [2, 3, 1], [3, 4, 90], [4, 5, 90], [3, 5, 60]], start: 5, goal: 0 } },
    { name: 'All canals equally wide', in: { n: 5, canals: [[0, 1, 7], [1, 2, 7], [2, 3, 7], [3, 4, 7], [4, 0, 7]], start: 1, goal: 4 } },
    { name: 'A harbour gets better twice', in: { n: 5, canals: [[0, 3, 2], [0, 1, 9], [1, 3, 5], [1, 2, 8], [2, 3, 7], [3, 4, 9]], start: 0, goal: 4 } },
    { name: 'Many harbours waiting', in: { n: 8, canals: [[2, 1, 5], [5, 7, 2], [2, 0, 10], [4, 7, 9], [3, 5, 5], [4, 2, 18], [6, 5, 16], [6, 1, 14], [3, 1, 3], [0, 3, 19], [0, 6, 16], [4, 1, 7], [6, 7, 1]], start: 0, goal: 7 } },
    { name: 'A narrow start, then wide canals', in: { n: 5, canals: [[0, 1, 3], [1, 2, 50], [2, 4, 40], [0, 3, 2], [3, 4, 60]], start: 0, goal: 4 } },
  ],
  large: [500, 20000],
  random(r, n = r.int(2, 8)) {
    const canals = [], m = n > 8 ? 2 * n : r.int(1, 11), top = n > 8 ? 100000 : 12
    if (n > 8) for (let i = 1; i < n; i++) canals.push([i, r.int(Math.max(0, i - 40), i - 1), r.int(1, top)])
    // On a small map at most two canals between the same harbours, more of them cannot be drawn
    for (let t = 0; canals.length < m && t < 4 * m; t++) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b && (n > 8 || canals.filter((x) => [x[0], x[1]].includes(a) && [x[0], x[1]].includes(b)).length < 2)) canals.push([a, b, r.int(1, top)]) }
    const start = r.int(0, n - 1)
    return { n, canals: r.shuffle(canals), start, goal: (start + r.int(1, n - 1)) % n }
  },
  // A long wide way past all harbours, and as many narrow shortcuts, all of different widths
  worst(n) {
    const canals = []
    for (let i = 1; i < n; i++) canals.push([i - 1, i, 50000 + ((i * 7919) % 49999)])
    for (let i = 0; i < n; i++) canals.push([i, (i * 7 + 3) % n === i ? (i + 1) % n : (i * 7 + 3) % n, i + 1])
    return { n, canals, start: 0, goal: n - 1 }
  },

  approaches: [
    {
      id: 'close-narrow-ones',
      name: 'Try wider and wider boats',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'There can be as many different widths as canals, that is m, and for each of them a search walks through all harbours and canals.',
      idea: [
        'Suppose the boat has a certain width. Then cross out every canal that is narrower. If there is still a way from `start` to `goal`, this boat gets there.',
        'Begin with the narrowest canal of all and take its width for the boat. Then go up from one width to the next, until a boat does not get there any more. The one before it is the widest.',
      ],
      right: 'Whatever is crossed out for a boat is crossed out for every wider boat too. So once a boat fails, all wider ones fail as well. Other widths than those of the canals need no trial: a boat can grow until it just fits the narrowest canal of its way.',
      use: 'When only a few different widths appear, or to check another solution. With many widths, halve them instead of trying one after the other.',
      views: { map: { type: 'graph', label: 'dashed: too narrow, violet: the boat gets here' } },
      *steps({ n, canals, start, goal }) {
        const widths = [...new Set(canals.map((x) => x[2]))].sort((a, b) => a - b)
        let best = 0, shown = 0
        yield { at: 'begin', say: `Wanted is the widest boat from ${start} to ${goal}. ${widths.length ? `Try the widths of the canals from small to large: ${widths.slice(0, 10).join(', ')}${widths.length > 10 ? ' and so on' : ''}.` : 'But there are no canals at all.'}`, vars: { best }, map: map(n, canals, { tone: { now: [start], pair: [goal] } }) }
        for (const width of widths) {
          const { seen, from } = sail(n, canals, start, width), closed = canals.filter((x) => x[2] < width), there = seen.includes(goal), fresh = canals.filter((x) => x[2] < width && !(widths[widths.indexOf(width) - 1] > x[2]))
          const wide = canals.filter((x) => x[2] >= width), way = there ? wayTo(from, goal) : []
          // A narrow canal beside a wide one stays a full line, because both are drawn as one
          const shut = links(closed).filter(([a, b]) => !wide.some((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)))
          const text = fresh.length ? `${fresh.length === 1 ? 'the canal' : 'the canals'} of ${fresh[0][2]} ${fresh.length === 1 ? 'is' : 'are'} too narrow now. ` : ''
          shown++
          if (there) best = width
          if (shown <= 40 || !there) yield { at: there ? ['try', 'fits'] : ['try', 'stuck'], say: there ? `A boat of ${width}: ${text || 'it fits into every canal. '}It gets to ${goal} over ${way.join(', ')}, so ${width} is possible.` : `A boat of ${width}: ${text}It gets ${seen.length > 1 ? `only to ${list(seen.slice(0, 8))}` : 'nowhere'}, not to ${goal}. Wider boats need no trial.`, vars: { best, boat: width }, map: map(n, canals, { tone: there ? { kept: seen, good: way } : { kept: seen, bad: [goal] }, paths: { gone: shut, good: pairs(way) } }) }
          if (!there) break
        }
        yield { at: 'end', say: best ? `The widest boat that got to ${goal} has the width ${best}.` : `No boat gets to ${goal}, so the answer is 0.`, vars: { best }, map: map(n, canals, best ? (({ from }) => ({ tone: { good: wayTo(from, goal) }, paths: { good: pairs(wayTo(from, goal)) } }))(sail(n, canals, start, best)) : { tone: { now: [start], bad: [goal] } }) }
        return best
      },
      code: {
        python: `
def widest_boat(n, canals, start, goal):
    near = [[] for _ in range(n)]
    for a, b, width in canals:
        near[a].append((b, width))
        near[b].append((a, width))

    def gets_there(boat):
        seen = [False] * n
        seen[start] = True
        waiting = [start]
        for harbour in waiting:
            for other, width in near[harbour]:
                if width >= boat and not seen[other]:   #@ try
                    seen[other] = True
                    waiting.append(other)
        return seen[goal]

    best = 0                                       #@ begin
    for boat in sorted({canal[2] for canal in canals}):   #@ begin
        if not gets_there(boat):                   #@ stuck
            break                                  #@ stuck
        best = boat                                #@ fits
    return best                                    #@ end
`,
        js: `
function widestBoat(n, canals, start, goal) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, width] of canals) {
    near[a].push([b, width]);
    near[b].push([a, width]);
  }

  function getsThere(boat) {
    const seen = Array(n).fill(false);
    seen[start] = true;
    const waiting = [start];
    for (const harbour of waiting) {
      for (const [other, width] of near[harbour]) {
        if (width < boat || seen[other]) continue;   //@ try
        seen[other] = true;
        waiting.push(other);
      }
    }
    return seen[goal];
  }

  const widths = [...new Set(canals.map((canal) => canal[2]))].sort((a, b) => a - b);   //@ begin
  let best = 0;                                      //@ begin
  for (const boat of widths) {
    if (!getsThere(boat)) break;                     //@ stuck
    best = boat;                                     //@ fits
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean getsThere(List<List<int[]>> near, int start, int goal, int boat) {
    boolean[] seen = new boolean[near.size()];
    seen[start] = true;
    Deque<Integer> waiting = new ArrayDeque<>();
    waiting.add(start);
    while (!waiting.isEmpty()) {
      for (int[] canal : near.get(waiting.poll())) {
        if (canal[1] < boat || seen[canal[0]]) continue;   //@ try
        seen[canal[0]] = true;
        waiting.add(canal[0]);
      }
    }
    return seen[goal];
  }

  static int widestBoat(int n, int[][] canals, int start, int goal) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    TreeSet<Integer> widths = new TreeSet<>();
    for (int[] canal : canals) {
      near.get(canal[0]).add(new int[] {canal[1], canal[2]});
      near.get(canal[1]).add(new int[] {canal[0], canal[2]});
      widths.add(canal[2]);                          //@ begin
    }

    int best = 0;                                    //@ begin
    for (int boat : widths) {
      if (!getsThere(near, start, goal, boat)) break;   //@ stuck
      best = boat;                                   //@ fits
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <set>
#include <utility>
#include <vector>
using namespace std;

bool getsThere(const vector<vector<pair<int, int>>>& near, int start, int goal, int boat) {
  vector<bool> seen(near.size(), false);
  seen[start] = true;
  queue<int> waiting;
  waiting.push(start);
  while (!waiting.empty()) {
    int harbour = waiting.front();
    waiting.pop();
    for (auto [other, width] : near[harbour]) {
      if (width < boat || seen[other]) continue;     //@ try
      seen[other] = true;
      waiting.push(other);
    }
  }
  return seen[goal];
}

int widestBoat(int n, const vector<vector<int>>& canals, int start, int goal) {
  vector<vector<pair<int, int>>> near(n);
  set<int> widths;
  for (const auto& canal : canals) {
    near[canal[0]].push_back({canal[1], canal[2]});
    near[canal[1]].push_back({canal[0], canal[2]});
    widths.insert(canal[2]);                         //@ begin
  }

  int best = 0;                                      //@ begin
  for (int boat : widths) {
    if (!getsThere(near, start, goal, boat)) break;  //@ stuck
    best = boat;                                     //@ fits
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'fill-the-widest',
      name: 'Fill the widest canals first',
      time: 'O(m log m)', space: 'O(n + m)',
      cost: 'Sorting the m canals costs the most. After that each canal takes a few steps to find the groups of its two harbours.',
      idea: [
        'Imagine all canals without water. Fill them one after the other, beginning with the widest. As soon as `start` and `goal` are connected by water, stop: the canal that was filled last is the narrowest one needed.',
        'You need no search to see whether they are connected. Keep the harbours in groups: two are in the same group if water leads from one to the other. A canal joins the groups of its two ends. Each group is held together by arrows that lead from a harbour to its `parent`, and at the end of the arrows stands one harbour, the root, which names the group.',
      ],
      right: 'When `start` and `goal` get into one group, all filled canals are at least as wide as the last one, so a boat of this width gets there. Just before that, all wider canals were filled already and there was no way. So no wider boat gets there.',
      use: 'Short, and there is nothing to walk through. A structure of this kind is called union-find. If the same map is asked many times, the canals that joined two groups are all you have to keep.',
      views: { map: { type: 'graph', label: 'green: filled, violet: the way, dashed: dry' }, groups: { type: 'sets', label: 'groups: each arrow leads to a parent' } },
      *steps({ n, canals, start, goal }) {
        const parent = ports(n), count = Array(n).fill(1), wet = [], sorted = [...canals].sort((a, b) => b[2] - a[2])
        const top = (x) => { while (parent[x] !== x) x = parent[x]; return x }
        const both = ([a, b]) => wet.some((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))
        const draw = (at, say, now, vars = {}, good = []) => ({ at, say, vars, map: map(n, canals, { tone: { kept: [start, goal].filter((x) => !good.includes(x) && !now?.includes(x)), now: now ? now.slice(0, 2) : [], good }, paths: { gone: links(canals).filter((x) => !both(x)), good: links(wet), ...(good.length ? { kept: pairs(good) } : now ? { now: [now.slice(0, 2)] } : {}) } }), groups: { parent: [...parent] } })
        yield draw('begin', `Wanted is the widest boat from ${start} to ${goal}. All canals are dry, so each harbour is a group of its own. Fill the widest ones first.`)
        for (const canal of sorted) {
          const [a, b, width] = canal, p = top(a), q = top(b)
          wet.push(canal)
          if (p === q) { yield draw('same', `Fill the canal of ${width} from ${a} to ${b}. Both are in the group of ${p} already, so nothing changes.`, canal, { width }); continue }
          const [small, large] = count[p] < count[q] ? [p, q] : [q, p]
          parent[small] = large
          count[large] += count[small]
          const joined = top(start) === top(goal)
          if (!joined) yield draw('fill', `The widest dry canal has ${width}, from ${a} to ${b}. Fill it: the group of ${small} joins the group of ${large}. ${start} and ${goal} are still apart.`, canal, { width })
          else {
            const way = wayTo(sail(n, wet, start, 0).from, goal)
            yield draw('joined', `Fill the canal of ${width} from ${a} to ${b}. Now ${start} and ${goal} are in one group. All wider canals were not enough, so ${width} is the answer.`, canal, { width }, way)
            return width
          }
        }
        yield draw('none', `All canals are filled, but ${start} and ${goal} are in different groups. No boat gets there, the answer is 0.`)
        return 0
      },
      code: {
        python: `
def widest_boat(n, canals, start, goal):
    parent = list(range(n))                        #@ begin
    size = [1] * n

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b, width in sorted(canals, key=lambda canal: -canal[2]):   #@ begin
        p, q = top(a), top(b)                      #@ fill
        if p == q:                                 #@ same
            continue                               #@ same
        if size[p] < size[q]:
            p, q = q, p
        parent[q] = p                              #@ fill
        size[p] += size[q]                         #@ fill
        if top(start) == top(goal):                #@ joined
            return width                           #@ joined
    return 0                                       #@ none
`,
        js: `
function widestBoat(n, canals, start, goal) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ begin
  const size = Array(n).fill(1);

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  const sorted = [...canals].sort((x, y) => y[2] - x[2]);  //@ begin
  for (const [a, b, width] of sorted) {
    let p = top(a), q = top(b);                      //@ fill
    if (p === q) continue;                           //@ same
    if (size[p] < size[q]) [p, q] = [q, p];
    parent[q] = p;                                   //@ fill
    size[p] += size[q];                              //@ fill
    if (top(start) === top(goal)) return width;      //@ joined
  }
  return 0;                                          //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int top(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int widestBoat(int n, int[][] canals, int start, int goal) {
    int[] parent = new int[n], size = new int[n];
    for (int i = 0; i < n; i++) {
      parent[i] = i;                                 //@ begin
      size[i] = 1;
    }
    int[][] sorted = canals.clone();
    Arrays.sort(sorted, (x, y) -> y[2] - x[2]);      //@ begin

    for (int[] canal : sorted) {
      int p = top(parent, canal[0]), q = top(parent, canal[1]);        //@ fill
      if (p == q) continue;                          //@ same
      if (size[p] < size[q]) {
        int other = p;
        p = q;
        q = other;
      }
      parent[q] = p;                                 //@ fill
      size[p] += size[q];                            //@ fill
      if (top(parent, start) == top(parent, goal)) return canal[2];    //@ joined
    }
    return 0;                                        //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int widestBoat(int n, const vector<vector<int>>& canals, int start, int goal) {
  vector<int> parent(n), size(n, 1);
  iota(parent.begin(), parent.end(), 0);             //@ begin
  vector<vector<int>> sorted = canals;
  sort(sorted.begin(), sorted.end(),
       [](const auto& x, const auto& y) { return x[2] > y[2]; });      //@ begin

  for (const auto& canal : sorted) {
    int p = top(parent, canal[0]), q = top(parent, canal[1]);          //@ fill
    if (p == q) continue;                            //@ same
    if (size[p] < size[q]) swap(p, q);
    parent[q] = p;                                   //@ fill
    size[p] += size[q];                              //@ fill
    if (top(parent, start) == top(parent, goal)) return canal[2];      //@ joined
  }
  return 0;                                          //@ none
}
`,
      },
    },
    {
      id: 'widest-first',
      name: 'Always go on from the widest harbour',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'A harbour is entered into the heap again whenever a wider way to it turns up, at most once per canal and direction. Adding and removing take about log n steps.',
      idea: [
        'Write a number at each harbour: the widest boat that gets there, as far as is known. At the start there is no canal yet, so any width fits.',
        'Keep the harbours with a number in a heap that gives out the largest one first. Take it out. Each canal that leaves this harbour lets through a boat as wide as the smaller of two numbers: the one of the harbour and the width of the canal. If that is more than what is written at the other end, write it there. The older, smaller entry of that harbour stays in the heap and is skipped if it comes out later.',
        'Go on until `goal` itself is taken out. The boat written there is the one to build.',
      ],
      right: 'The harbour that comes out is final. Any other way to it would first have to pass a harbour that is still waiting. No boat wider than the largest waiting number gets there, and on the rest of the way the boat cannot become wider. So this harbour never has to be looked at again.',
      use: 'When the network is large and the goal is near, because the search stops as soon as the goal comes out. It also gives the widest boats for all harbours it passes.',
      views: { map: { type: 'graph', label: 'number at a harbour: widest boat so far' }, waiting: { type: 'heap', label: 'heap: boat, and the harbour' } },
      *steps({ n, canals, start, goal }) {
        const near = ports(n).map(() => []), best = Array(n).fill(0), from = Array(n).fill(null), heap = [], done = []
        for (const [a, b, width] of canals) { near[a].push([b, width]); near[b].push([a, width]) }
        const less = (x, y) => y[0] - x[0], word = (x) => (x === Infinity ? 'any' : String(x))
        const push = (x) => { heap.push(x); for (let i = heap.length - 1; i && less(heap[i], heap[(i - 1) >> 1]) < 0; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]] }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k + 1 < heap.length && less(heap[k + 1], heap[k]) < 0) k++; if (k >= heap.length || less(heap[k], heap[i]) >= 0) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k } } return top }
        const draw = (at, say, now, fresh = [], way = []) => ({
          at, say, vars: at === 'begin' || now === undefined ? {} : { harbour: now, boat: word(best[now]) },
          map: map(n, canals, { notes: best.map((x) => (x ? word(x) : '')), tone: way.length ? { good: way } : { good: done, now: now === undefined ? [] : [now], pair: fresh, kept: [goal].filter((x) => x !== now && !fresh.includes(x)) }, paths: way.length ? { good: pairs(way) } : { good: done.filter((x) => from[x] !== null).map((x) => [from[x], x]), pair: fresh.map((x) => [now, x]) } }),
          waiting: { cells: heap.map(([w, x]) => `${word(w)}: ${x}`), tone: { pair: heap.map((_, i) => i).filter((i) => fresh.includes(heap[i][1]) && heap[i][0] === best[heap[i][1]]) } },
        })
        best[start] = Infinity
        push([Infinity, start])
        yield draw('begin', `Wanted is the widest boat from ${start} to ${goal}. Write at each harbour the widest boat known to get there. At ${start} any boat fits, it stands there already.`, start)
        while (heap.length) {
          const [boat, x] = pop()
          if (boat < best[x]) { yield draw('old', `Out comes ${x} with ${boat}. That is an old entry: by now ${best[x]} is written at ${x}. Skip it.`, x); continue }
          if (x === goal) {
            done.push(x)
            yield draw('found', `Out comes the goal ${x} with ${boat}. ${heap.length ? `Nothing that is waiting is wider, so no other way can be better` : 'Nothing else is waiting'}. The answer is ${boat}.`, x, [], wayTo(from, x))
            return boat
          }
          const fresh = []
          for (const [y, width] of near[x]) {
            const fits = Math.min(boat, width)
            if (fits <= best[y]) continue
            best[y] = fits
            from[y] = x
            push([fits, y])
            if (!fresh.includes(y)) fresh.push(y)
          }
          yield draw(fresh.length ? ['take', 'better'] : 'take', `Out comes ${x}${x === start ? '. Any boat is here, so only the canals count' : ` with ${boat}, the largest number waiting: final, as no other way here is wider`}. ${fresh.length ? `Smaller of ${word(boat)} and the canal: ${list(fresh.slice(0, 5).map((y) => `${best[y]} at ${y}`))}.`.replace('Smaller of any and the canal', 'Write') : 'It makes no other harbour better.'}`, x, fresh)
          done.push(x)
        }
        yield draw('none', `The heap is empty and ${goal} never came out. No canal leads there, the answer is 0.`)
        return 0
      },
      code: {
        python: `
import heapq

def widest_boat(n, canals, start, goal):
    near = [[] for _ in range(n)]
    for a, b, width in canals:
        near[a].append((b, width))
        near[b].append((a, width))

    best = [0] * n                                 #@ begin
    best[start] = float("inf")                     #@ begin
    waiting = [(-best[start], start)]              #@ begin
    while waiting:
        negative, harbour = heapq.heappop(waiting) #@ take
        boat = -negative                           #@ take
        if harbour == goal:                        #@ found
            return boat                            #@ found
        if boat < best[harbour]:                   #@ old
            continue                               #@ old
        for other, width in near[harbour]:         #@ take
            fits = min(boat, width)                #@ take
            if fits > best[other]:                 #@ take
                best[other] = fits                 #@ better
                heapq.heappush(waiting, (-fits, other))   #@ better
    return 0                                       #@ none
`,
        js: `
function widestBoat(n, canals, start, goal) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, width] of canals) {
    near[a].push([b, width]);
    near[b].push([a, width]);
  }

  const best = Array(n).fill(0);                     //@ begin
  best[start] = Infinity;                            //@ begin
  const waiting = [[Infinity, start]];               //@ begin
  while (waiting.length > 0) {
    const [boat, harbour] = takeLargest(waiting);    //@ take
    if (harbour === goal) return boat;               //@ found
    if (boat < best[harbour]) continue;              //@ old
    for (const [other, width] of near[harbour]) {    //@ take
      const fits = Math.min(boat, width);            //@ take
      if (fits > best[other]) {                      //@ take
        best[other] = fits;                          //@ better
        add(waiting, [fits, other]);                 //@ better
      }
    }
  }
  return 0;                                          //@ none
}

// JavaScript has no heap of its own, so here is a small one.
function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] >= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeLargest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] > heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] >= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int widestBoat(int n, int[][] canals, int start, int goal) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] canal : canals) {
      near.get(canal[0]).add(new int[] {canal[1], canal[2]});
      near.get(canal[1]).add(new int[] {canal[0], canal[2]});
    }

    int[] best = new int[n];                                     //@ begin
    best[start] = Integer.MAX_VALUE;                             //@ begin
    PriorityQueue<int[]> waiting =
        new PriorityQueue<>((x, y) -> Integer.compare(y[0], x[0]));
    waiting.add(new int[] {best[start], start});                 //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();                               //@ take
      int boat = next[0], harbour = next[1];                     //@ take
      if (harbour == goal) return boat;                          //@ found
      if (boat < best[harbour]) continue;                        //@ old
      for (int[] canal : near.get(harbour)) {                    //@ take
        int other = canal[0], fits = Math.min(boat, canal[1]);   //@ take
        if (fits > best[other]) {                                //@ take
          best[other] = fits;                                    //@ better
          waiting.add(new int[] {fits, other});                  //@ better
        }
      }
    }
    return 0;                                                    //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int widestBoat(int n, const vector<vector<int>>& canals, int start, int goal) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& canal : canals) {
    near[canal[0]].push_back({canal[1], canal[2]});
    near[canal[1]].push_back({canal[0], canal[2]});
  }

  vector<int> best(n, 0);                                        //@ begin
  best[start] = INT_MAX;                                         //@ begin
  priority_queue<pair<int, int>> waiting;                        // largest first
  waiting.push({best[start], start});                            //@ begin
  while (!waiting.empty()) {
    auto [boat, harbour] = waiting.top();                        //@ take
    waiting.pop();                                               //@ take
    if (harbour == goal) return boat;                            //@ found
    if (boat < best[harbour]) continue;                          //@ old
    for (auto [other, width] : near[harbour]) {                  //@ take
      int fits = min(boat, width);                               //@ take
      if (fits > best[other]) {                                  //@ take
        best[other] = fits;                                      //@ better
        waiting.push({fits, other});                             //@ better
      }
    }
  }
  return 0;                                                      //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always sails into the widest canal next to it',
      js: `
function widestBoat(n, canals, start, goal) {
  const near = Array.from({ length: n }, () => []), seen = new Set([start]);
  for (const [a, b, width] of canals) { near[a].push([b, width]); near[b].push([a, width]); }
  let at = start, boat = Infinity;
  while (at !== goal) {
    const open = near[at].filter(([other]) => !seen.has(other)).sort((x, y) => y[1] - x[1]);
    if (open.length === 0) return 0;
    boat = Math.min(boat, open[0][1]);
    at = open[0][0];
    seen.add(at);
  }
  return boat;
}
`,
    },
    {
      name: 'Takes the way with the fewest canals',
      js: `
function widestBoat(n, canals, start, goal) {
  const near = Array.from({ length: n }, () => []), best = Array(n).fill(0);
  for (const [a, b, width] of canals) { near[a].push([b, width]); near[b].push([a, width]); }
  best[start] = Infinity;
  const waiting = [start];
  for (const x of waiting) for (const [y, width] of near[x]) {
    if (best[y]) continue;
    best[y] = Math.min(best[x], width);
    waiting.push(y);
  }
  return best[goal];
}
`,
    },
    {
      name: 'Uses the canals in one direction only',
      js: `
function widestBoat(n, canals, start, goal) {
  const best = Array(n).fill(0);
  best[start] = Infinity;
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b, width] of canals) {
      const fits = Math.min(best[a], width);
      if (fits > best[b]) { best[b] = fits; changed = true; }
    }
  }
  return best[goal];
}
`,
    },
    {
      name: 'Writes down the last canal, not the narrowest',
      js: `
function widestBoat(n, canals, start, goal) {
  const best = Array(n).fill(0);
  best[start] = Infinity;
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b, width] of canals) for (const [x, y] of [[a, b], [b, a]]) {
      if (best[x] && width > best[y]) { best[y] = width; changed = true; }
    }
  }
  return best[goal];
}
`,
    },
  ],
  mistakes: [
    { title: 'Following the widest canal', text: 'The widest canal at a harbour may lead to a place from which only narrow ones go on. Whoever only follows the widest canal never goes back to try another way, a search does.', wrong: 'Always sails into the widest canal next to it', shows: { n: 4, canals: [[0, 1, 9], [1, 3, 1], [0, 2, 5], [2, 3, 5]], start: 0, goal: 3 } },
    { title: 'Looking for a short way', text: 'A walk in rings finds the way with the fewest canals. How many there are does not matter here. A detour over ten wide canals is better than a single narrow one.', wrong: 'Takes the way with the fewest canals', shows: { n: 3, canals: [[0, 2, 1], [0, 1, 6], [1, 2, 6]], start: 0, goal: 2 } },
    { title: 'Forgetting the smaller of the two', text: 'What gets through a canal depends on the canal and on what could get to it. A wide canal after a narrow one does not make the boat wider.', wrong: 'Writes down the last canal, not the narrowest', shows: { n: 3, canals: [[0, 1, 2], [1, 2, 9]], start: 0, goal: 2 } },
    { title: 'Sailing one way only', text: 'A canal is listed once, but can be used in both directions. Enter it at both of its harbours.', wrong: 'Uses the canals in one direction only', shows: { n: 2, canals: [[1, 0, 4]], start: 0, goal: 1 } },
    { title: 'Leaving the heap as it is', text: 'Most ready made heaps give out the smallest number first. Here the largest has to come first. Turn the comparison around, or store the numbers with a minus sign as the Python code does.' },
  ],
  questions: [
    { q: 'How is this related to the shortest way?', a: 'It is the same search with two changes. Along a way the smaller number counts, where lengths would be added, and the harbour with the largest number comes first. The reason why it is final is the same: going on never improves a number.' },
    { q: 'What if the same map is asked for many pairs of harbours?', a: 'Fill the widest canals first and keep only those that joined two groups. They form a tree, and between any two harbours the way in this tree is a widest one. So each question is answered by walking through the tree.' },
    { q: 'Can I halve the widths, too?', a: 'Yes. A boat gets there or not, and once it is too wide it stays too wide. Sort the widths and try the one in the middle. That takes about 17 searches for 100,000 widths.' },
    { q: 'Why does a boat of any width fit at the start?', a: 'Because the boat lies there before it has used a canal. Beginning with 0 would make all later numbers 0, since the smaller one always counts. A number larger than every width does the job.' },
    { q: 'Does the union-find solution show the way itself?', a: 'Only that there is one. To get it, walk from the start to the goal over the canals that were filled. The heap solution can write down where each number came from.' },
  ],
  related: ['way-with-the-lowest-highest-step', 'shortest-path-in-a-weighted-graph', 'most-expensive-spanning-tree', 'are-two-points-in-one-group'],
}
