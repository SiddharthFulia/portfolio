const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const linksOf = (strings) => { const links = range(0, strings.length + 1).map(() => []); for (const [a, b, cm] of strings) { links[a]?.push([b, cm]); links[b]?.push([a, cm]) } return links }
// How deep each bead hangs, and which bead it hangs from, when the net is held by `start`
function hangBy(links, start) {
  const deep = links.map(() => -1), from = links.map(() => -1), order = [start]
  deep[start] = 0
  for (let i = 0; i < order.length; i++) for (const [w, cm] of links[order[i]]) if (deep[w] < 0) { deep[w] = deep[order[i]] + cm; from[w] = order[i]; order.push(w) }
  return { deep, from, order }
}
const wayTo = (from, v) => { const out = []; for (; from[v] >= 0; v = from[v]) out.push([from[v], v]); return out }
const lowest = (deep) => deep.indexOf(Math.max(...deep))
// The net as a drawing: bead 0 on the left, every string leads one place further right
function net(strings) {
  const { from, order } = hangBy(linksOf(strings), 0), kids = from.map(() => []), pos = []
  for (const v of order.slice(1)) kids[from[v]].push(v)
  let line = 0, most = 0
  const walk = (v, x) => { most = Math.max(most, x); kids[v].forEach((k) => walk(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  walk(0, 0)
  if (most > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const nodes = range(0, strings.length + 1)
  return (state = {}) => ({ nodes, edges: strings, pos, ...state })
}
const beads = (list) => [...new Set(list.flat())]

export default {
  rank: 288,
  title: 'Longest way in a tree with lengths',
  known: ['tree diameter', 'weighted diameter'],
  also: ['diameter of a weighted tree', 'farthest pair of nodes in a tree', 'double sweep', 'two BFS diameter'],
  level: 'medium',
  sections: ['dp-advanced'],
  tags: ['tree', 'depth-first search', 'breadth-first search', 'dynamic programming'],
  topics: ['trees', 'graph-traversal', 'graphs'],
  about: 'Every line of a tree has a length. Find the greatest distance that any two of its points have from each other.',

  task: [
    'Beads are tied together with strings to a loose net. Every bead hangs together with every other one, and nowhere do the strings form a closed loop. Each entry `[a, b, cm]` in `strings` is a string of `cm` centimetres between bead `a` and bead `b`. The beads are numbered from 0, so with n strings there are n + 1 of them.',
    'Take one bead into each hand and pull them apart until the strings between them are tight. Return how many centimetres apart two beads can be at most. The beads themselves have no size. With a single bead and no string the answer is 0.',
  ],
  call: {
    name: 'longestWay',
    takes: { strings: { type: 'int[][]', label: 'Strings: bead, bead, length', min: 0, max: 49999, least: 0, upTo: 49999, most: 8 } },
    gives: 'int',
    valid({ strings }) {
      const n = strings.length + 1
      if (strings.some((s) => s.length !== 3)) return 'Each string has three numbers: two beads and a length.'
      if (strings.some(([a, b]) => a >= n || b >= n)) return `With ${n - 1} strings there are only the beads 0 to ${n - 1}.`
      if (strings.some((s) => s[2] > 1000)) return 'A string has at most 1,000 centimetres.'
      if (hangBy(linksOf(strings), 0).order.length < n) return 'The strings form a loop somewhere, or leave out a bead. All beads have to hang together.'
      return undefined
    },
  },
  examples: [
    { in: { strings: [[0, 1, 4], [1, 2, 9], [1, 3, 2], [3, 4, 3], [3, 5, 7], [5, 6, 1], [0, 7, 3]] }, out: 19, why: 'From bead 2 to bead 6 it is 9 + 2 + 7 + 1 = 19. The way from 7 to 6 uses five strings and not four, but has only 17 centimetres.' },
    { in: { strings: [[2, 0, 5], [0, 3, 5], [1, 0, 8]] }, out: 13, why: 'All strings are tied to bead 0. The two longest are 8 and 5.' },
    { in: { strings: [[1, 0, 2], [1, 2, 30], [2, 3, 40]] }, out: 72, why: 'A single row of beads. The ends are 0 and 3, and everything lies between them.' },
  ],
  limits: [
    { is: '0 to 49,999 strings', so: 'There are more than a billion pairs of beads. Trying each of them is out of the question.' },
    { is: 'Each string has 0 to 1,000 centimetres', so: 'No length is below 0. The method with two searches relies on that.', met: ({ strings }) => strings.some((s) => s[2] === 1000) },
  ],
  hints: [
    'Hold the net by any bead and let everything else hang down. What do you know about the bead that hangs lowest?',
    'Take hold of this lowest bead instead and let go of the first one. Which bead hangs lowest now?',
    'Another way: every way through a bead consists of two arms that leave it by different strings. Which two would you take, and how do you learn their lengths from the beads further out?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'beads and strings, lengths in centimetres' } },
    *steps({ strings }) {
      const show = net(strings), draw = (say, tone = {}, paths = {}) => ({ say, net: show({ tone, paths }) })
      yield draw('Eight beads and seven strings. The number on a string is its length.')
      yield draw('Take beads 4 and 6 and pull. The strings of 3, 7 and 1 get tight, so they are 11 apart.', { now: [4, 6], pair: [3, 5] }, { pair: [[3, 4], [3, 5], [5, 6]] })
      yield draw('The way from 7 to 6 has the most strings, five of them. But 3 + 4 + 2 + 7 + 1 is only 17.', { bad: [7, 0, 1, 3, 5, 6] }, { bad: [[0, 7], [0, 1], [1, 3], [3, 5], [5, 6]] })
      yield draw('From 2 to 6 it is 9 + 2 + 7 + 1 = 19. No two beads are further apart, so the answer is 19.', { good: [2, 1, 3, 5, 6] }, { good: [[1, 2], [1, 3], [3, 5], [5, 6]] })
      yield draw('Bead 0 is not on this way at all. Only the length is asked for, not the two beads.', { good: [2, 1, 3, 5, 6], gone: [0] }, { good: [[1, 2], [1, 3], [3, 5], [5, 6]] })
    },
  },
  cases: [
    { name: 'A single bead', in: { strings: [] } },
    { name: 'One string', in: { strings: [[1, 0, 6]] } },
    { name: 'Two short strings, one long', in: { strings: [[0, 1, 1], [1, 2, 1], [1, 3, 50]] } },
    { name: 'Bead 0 at the end of a short string', in: { strings: [[0, 1, 1], [1, 2, 20], [1, 3, 20], [3, 4, 5]] } },
    { name: 'Longest way far away from bead 0', in: { strings: [[0, 1, 9], [1, 2, 9], [2, 3, 30], [2, 4, 31]] } },
    { name: 'Strings of length 0', in: { strings: [[0, 1, 0], [1, 2, 0], [2, 3, 0], [2, 4, 0]] } },
    { name: 'All strings equally long', in: { strings: [[4, 2, 1], [2, 0, 1], [0, 1, 1], [1, 3, 1], [3, 5, 1]] } },
    { name: 'Many short strings against two long', in: { strings: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [2, 6, 7], [2, 7, 8]] } },
    { name: 'Longest strings', in: { strings: range(0, 12).map((i) => [i, i + 1, 1000]) } },
  ],
  large: [1000, 49999],
  random(r, n) {
    const small = n === undefined, count = small ? r.int(0, 8) : n, near = r.chance(0.5), names = r.shuffle(range(0, count + 1))
    return { strings: r.shuffle(r.list(count, (i) => { const other = r.int(near ? Math.max(0, i - 2) : 0, i), cm = r.chance(0.1) ? 0 : r.int(1, small ? 9 : 1000); return r.chance(0.5) ? [names[i + 1], names[other], cm] : [names[other], names[i + 1], cm] })) }
  },
  worst: (n) => ({ strings: range(0, n).map((i) => [Math.max(0, i - 1), i + 1, (i * 37) % 1000]) }),

  approaches: [
    {
      id: 'hold-every-bead-once',
      name: 'Hold every bead once',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n + 1 beads to hold, and each time all others are measured. For 50,000 beads that makes 2.5 billion steps.',
      idea: [
        'Hold the net by bead 0 and note how deep every other bead hangs: as deep as the one above it, plus the string between them. The deepest one is the farthest from bead 0.',
        'Do the same with every other bead and keep the largest depth.',
      ],
      right: 'Between two beads there is only one way, because there are no loops. So the depth of a bead is its distance to the bead you hold. The longest way has two ends, and one of them is held at some point. Then the other end hangs as deep as this way is long, and nothing hangs deeper.',
      use: 'To check the faster ways on small nets. It also gives the greatest distance for each single bead.',
      views: { net: { type: 'graph', label: 'the net, in blue the way to the lowest bead' }, deep: { type: 'row', bars: true, label: 'how deep each bead hangs' } },
      *steps({ strings }) {
        const links = linksOf(strings), show = net(strings), n = links.length
        let best = 0, top = 0
        for (let start = 0; start < n; start++) {
          const { deep, from } = hangBy(links, start), low = lowest(deep), way = wayTo(from, low), better = deep[low] > best
          if (better) { best = deep[low]; top = start }
          yield { at: ['hang', 'best'], say: n === 1 ? 'There is only one bead. Nothing hangs below it.' : start === 0 ? `Hold each bead once, for one of them is an end of the longest way. Below bead 0 the lowest one is bead ${low}, at ${deep[low]}. Remember that.` : `Hold bead ${start}. Bead ${low} hangs lowest, at ${deep[low]}. ${better ? 'That is more than before.' : `Not more than ${best}.`}`, vars: { start, best }, net: show({ tone: { pair: beads(way), now: [start], [better ? 'good' : 'kept']: low === start ? [] : [low] }, paths: { pair: way } }), deep: { cells: deep, tone: { now: [start], [better ? 'good' : 'kept']: [low] } } }
        }
        const { deep, from } = hangBy(links, top), low = lowest(deep), way = wayTo(from, low)
        yield { at: 'end', say: `Every bead was held once. The greatest depth of all was ${best}, below bead ${top}.`, vars: { best }, net: show({ tone: { good: beads(way) }, paths: { good: way } }), deep: { cells: deep, tone: { good: [low] } } }
        return best
      },
      code: {
        python: `
def longest_way(strings):
    n = len(strings) + 1
    links = [[] for _ in range(n)]
    for a, b, cm in strings:
        links[a].append((b, cm))
        links[b].append((a, cm))

    def lowest(start):
        deep = [-1] * n
        deep[start] = 0
        waiting = [start]
        for v in waiting:
            for w, cm in links[v]:
                if deep[w] < 0:
                    deep[w] = deep[v] + cm
                    waiting.append(w)
        return max(deep)

    best = 0
    for start in range(n):                #@ hang
        best = max(best, lowest(start))   #@ best
    return best                           #@ end
`,
        js: `
function longestWay(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b, cm] of strings) {
    links[a].push([b, cm]);
    links[b].push([a, cm]);
  }

  function lowest(start) {
    const deep = Array(n).fill(-1), waiting = [start];
    let most = 0;
    deep[start] = 0;
    for (let i = 0; i < waiting.length; i++) {
      const v = waiting[i];
      if (deep[v] > most) most = deep[v];
      for (const [w, cm] of links[v]) {
        if (deep[w] < 0) {
          deep[w] = deep[v] + cm;
          waiting.push(w);
        }
      }
    }
    return most;
  }

  let best = 0;
  for (let start = 0; start < n; start++) {  //@ hang
    best = Math.max(best, lowest(start));    //@ best
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestWay(int[][] strings) {
    int n = strings.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : strings) {
      links.get(s[0]).add(new int[]{s[1], s[2]});
      links.get(s[1]).add(new int[]{s[0], s[2]});
    }

    int best = 0;
    for (int start = 0; start < n; start++) {        //@ hang
      best = Math.max(best, lowest(links, start));   //@ best
    }
    return best;                                     //@ end
  }

  static int lowest(List<List<int[]>> links, int start) {
    int[] deep = new int[links.size()], waiting = new int[links.size()];
    Arrays.fill(deep, -1);
    deep[start] = 0;
    waiting[0] = start;
    int most = 0;
    for (int i = 0, end = 1; i < end; i++) {
      int v = waiting[i];
      most = Math.max(most, deep[v]);
      for (int[] link : links.get(v)) {
        if (deep[link[0]] >= 0) continue;
        deep[link[0]] = deep[v] + link[1];
        waiting[end++] = link[0];
      }
    }
    return most;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int lowest(const vector<vector<pair<int, int>>>& links, int start) {
  vector<int> deep(links.size(), -1), waiting = {start};
  deep[start] = 0;
  for (size_t i = 0; i < waiting.size(); i++) {
    int v = waiting[i];
    for (auto [w, cm] : links[v]) {
      if (deep[w] >= 0) continue;
      deep[w] = deep[v] + cm;
      waiting.push_back(w);
    }
  }
  return *max_element(deep.begin(), deep.end());
}

int longestWay(const vector<vector<int>>& strings) {
  int n = strings.size() + 1, best = 0;
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& s : strings) {
    links[s[0]].push_back({s[1], s[2]});
    links[s[1]].push_back({s[0], s[2]});
  }
  for (int start = 0; start < n; start++) {          //@ hang
    best = max(best, lowest(links, start));          //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'two-longest-arms',
      name: 'Join the two longest arms at every bead',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk notes the order of the beads and looks at every string twice, once from each end. A second one goes back through this order and uses every string once.',
      idea: [
        'Hold the net by bead 0. Every way has one bead that hangs highest. From there two arms lead down on different strings, or only one.',
        'Go through the beads from below. Each one hands the longest arm below it on to the bead above, made longer by the string between them.',
        'When a new arm arrives at a bead, put it together with the longest arm that arrived there before: that is a way through this bead. Remember the longest way of all, and keep only the longer arm.',
      ],
      right: 'A bead hands its arm on only after everything below it has reported, so each arm is as long as it can be. The longest way has a highest bead. Its two halves are arms that arrive there on different strings. When the later one arrives, the longest one so far is at least as long as the other half, so a way of at least this length is found. And nothing longer than a real way is ever added up.',
      use: 'When lengths may be below 0, or when you need something else about each bead on the way. It looks at each bead by itself, and many questions about trees are solved in the same manner.',
      views: { net: { type: 'graph', label: 'the net, at each bead its longest arm so far' } },
      *steps({ strings }) {
        const links = linksOf(strings), show = net(strings), { from, order } = hangBy(links, 0), n = links.length, arm = Array(n).fill(0), arrived = Array(n).fill(false), tip = range(0, n), done = []
        let best = 0
        const draw = (at, say, tone = {}, paths = {}, vars = {}) => ({ at, say, vars: { ...vars, best }, net: show({ tone, paths, notes: arm }) })
        const down = (v) => { const out = []; for (let t = tip[v]; t !== v; t = from[t]) out.push([from[t], t]); return out }
        yield draw('begin', n === 1 ? 'There is only one bead, so there is no way at all.' : 'Hold bead 0 on the left, everything hangs to the right. Look for the highest bead of each way: there two arms meet.', { now: [0] })
        for (const v of [...order].reverse().slice(0, -1)) {
          const up = from[v], cm = links[v].find((q) => q[0] === up)[1], reach = arm[v] + cm, first = !arrived[up], before = arm[up], way = before + reach
          const own = [...down(v), [up, v]], other = down(up), better = way > best
          best = Math.max(best, way)
          yield draw('join', `Bead ${v} hands up ${arm[v]} + ${cm} = ${reach} to bead ${up}. ${first ? 'It is the first arm there.' : `With the arm of ${before} that is there already it makes a way of ${way}.`} ${better ? `Best so far.` : `Best stays ${best}.`}`, { kept: [...done], pair: beads(own).filter((x) => x !== up), ...(first ? {} : { good: beads(other).filter((x) => x !== up) }), now: [up] }, { pair: own, good: other }, { v, up, reach })
          if (first || reach > before) { arm[up] = reach; tip[up] = tip[v] }
          arrived[up] = true
          done.push(v)
          if (!first) yield draw('keep', `A way that goes on above bead ${up} can take only one of the two arms. Keep the longer one, ${arm[up]}.`, { kept: [...done], now: [up] }, { pair: down(up) }, { v, up, reach })
        }
        yield draw('end', `All arms have arrived. The longest way that was put together has ${best} centimetres.`)
        return best
      },
      code: {
        python: `
def longest_way(strings):
    n = len(strings) + 1
    links = [[] for _ in range(n)]
    for a, b, cm in strings:
        links[a].append((b, cm))
        links[b].append((a, cm))

    above, string = [-1] * n, [0] * n
    order = [0]                            #@ begin
    for v in order:
        for w, cm in links[v]:
            if w != above[v]:
                above[w], string[w] = v, cm
                order.append(w)

    arm, best = [0] * n, 0
    for v in reversed(order[1:]):
        up, reach = above[v], arm[v] + string[v]   #@ join
        best = max(best, arm[up] + reach)  #@ join
        arm[up] = max(arm[up], reach)      #@ keep
    return best                            #@ end
`,
        js: `
function longestWay(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b, cm] of strings) {
    links[a].push([b, cm]);
    links[b].push([a, cm]);
  }

  const above = Array(n).fill(-1), string = Array(n).fill(0);
  const order = [0];                         //@ begin
  for (let i = 0; i < order.length; i++) {
    const v = order[i];
    for (const [w, cm] of links[v]) {
      if (w === above[v]) continue;
      above[w] = v;
      string[w] = cm;
      order.push(w);
    }
  }

  const arm = Array(n).fill(0);
  let best = 0;
  for (let i = n - 1; i > 0; i--) {
    const v = order[i], up = above[v], reach = arm[v] + string[v];   //@ join
    best = Math.max(best, arm[up] + reach);  //@ join
    arm[up] = Math.max(arm[up], reach);      //@ keep
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestWay(int[][] strings) {
    int n = strings.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : strings) {
      links.get(s[0]).add(new int[]{s[1], s[2]});
      links.get(s[1]).add(new int[]{s[0], s[2]});
    }

    int[] above = new int[n], string = new int[n], order = new int[n];
    above[0] = -1;                                   //@ begin
    for (int i = 0, end = 1; i < end; i++) {
      int v = order[i];
      for (int[] link : links.get(v)) {
        int w = link[0];
        if (w == above[v]) continue;
        above[w] = v;
        string[w] = link[1];
        order[end++] = w;
      }
    }

    int[] arm = new int[n];
    int best = 0;
    for (int i = n - 1; i > 0; i--) {
      int v = order[i], up = above[v], reach = arm[v] + string[v];   //@ join
      best = Math.max(best, arm[up] + reach);        //@ join
      arm[up] = Math.max(arm[up], reach);            //@ keep
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int longestWay(const vector<vector<int>>& strings) {
  int n = strings.size() + 1, best = 0;
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& s : strings) {
    links[s[0]].push_back({s[1], s[2]});
    links[s[1]].push_back({s[0], s[2]});
  }

  vector<int> above(n, -1), length(n), order = {0};  //@ begin
  for (int i = 0; i < n; i++) {
    int v = order[i];
    for (auto [w, cm] : links[v]) {
      if (w == above[v]) continue;
      above[w] = v;
      length[w] = cm;
      order.push_back(w);
    }
  }

  vector<int> arm(n);
  for (int i = n - 1; i > 0; i--) {
    int v = order[i], up = above[v], reach = arm[v] + length[v];   //@ join
    best = max(best, arm[up] + reach);               //@ join
    arm[up] = max(arm[up], reach);                   //@ keep
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'hang-it-up-twice',
      name: 'Hang it up twice',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks through the net, each looks at every string twice. Nothing else is needed.',
      idea: [
        'Hold the net by any bead, say bead 0, and look which one hangs lowest.',
        'Let go and hold it by this lowest bead. How deep the lowest one hangs now is the answer.',
      ],
      right: [
        'Hold the net by any bead and let y hang lowest. Take a longest way, from u to v. Its highest bead is m, and from there it goes straight down to both ends.',
        'If y hangs somewhere below m, the way from m to y is at least as long as both halves. So one half can be exchanged for it, and the way does not get shorter. If y does not hang below m, go from u up through m and past it, then down to y. As y hangs at least as low as v, this is not shorter either.',
        'So some longest way ends in y. Holding y finds it, because then its other end hangs lowest.',
      ],
      use: 'The shortest way to write, for trees whose lengths are not below 0. It also tells you both ends of the longest way.',
      views: { net: { type: 'graph', label: 'the net, held by the bead in focus' }, deep: { type: 'row', bars: true, label: 'how deep each bead hangs' } },
      *steps({ strings }) {
        const links = linksOf(strings), show = net(strings), n = links.length
        let start = 0, answer = 0
        for (const round of [1, 2]) {
          const { deep, from, order } = hangBy(links, start), far = Array(n).fill(0), seen = [start], used = []
          const draw = (at, say, tone = {}, paths = {}, bars = {}, vars = {}) => ({ at, say, vars: { start, ...vars }, net: show({ tone, paths }), deep: { cells: far, tone: bars } })
          yield draw('hang', round === 1 ? 'Wanted is an end of a longest way. Hold any bead, here bead 0, and let the others hang down.' : `Now hold bead ${start} and measure anew. All depths start from 0 again.`, { now: [start] }, {}, { now: [start] })
          for (const v of order.slice(1)) {
            const up = from[v], cm = deep[v] - deep[up]
            far[v] = deep[v]; seen.push(v); used.push([up, v])
            yield draw('measure', `Bead ${v} hangs from bead ${up} on a string of ${cm}. So it is at ${deep[up]} + ${cm} = ${deep[v]}.`, { kept: [...seen], now: [v], pair: [up] }, { kept: [...used], pair: [[up, v]] }, { now: [v], pair: [up] }, { v: up, w: v })
          }
          const low = lowest(deep), way = wayTo(from, low)
          if (round === 1) {
            yield draw('lowest', `Bead ${low} hangs lowest, at ${deep[low]}. In a longest way one half could always be exchanged for the way down to ${low}. So one of them ends in bead ${low}.`, { pair: beads(way), now: [start], good: [low] }, { pair: way }, { good: [low] }, { low })
            start = low
          } else {
            answer = deep[low]
            yield draw('answer', n === 1 ? 'There is only one bead. The answer is 0.' : `From bead ${start} the lowest one is bead ${low}, at ${answer}. No two beads are further apart. The answer is ${answer}.`, { good: beads([...way, [start, low]]) }, { good: way }, { good: [low], now: [start] })
          }
        }
        return answer
      },
      code: {
        python: `
def longest_way(strings):
    n = len(strings) + 1
    links = [[] for _ in range(n)]
    for a, b, cm in strings:
        links[a].append((b, cm))
        links[b].append((a, cm))

    def hold(start):
        deep = [-1] * n                       #@ hang
        deep[start] = 0                       #@ hang
        waiting = [start]
        for v in waiting:
            for w, cm in links[v]:
                if deep[w] < 0:
                    deep[w] = deep[v] + cm    #@ measure
                    waiting.append(w)
        return deep

    deep = hold(0)
    low = deep.index(max(deep))               #@ lowest
    return max(hold(low))                     #@ answer
`,
        js: `
function longestWay(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b, cm] of strings) {
    links[a].push([b, cm]);
    links[b].push([a, cm]);
  }

  function hold(start) {
    const deep = Array(n).fill(-1), waiting = [start];   //@ hang
    let low = start;
    deep[start] = 0;                          //@ hang
    for (let i = 0; i < waiting.length; i++) {
      const v = waiting[i];
      if (deep[v] > deep[low]) low = v;
      for (const [w, cm] of links[v]) {
        if (deep[w] >= 0) continue;
        deep[w] = deep[v] + cm;               //@ measure
        waiting.push(w);
      }
    }
    return [low, deep[low]];
  }

  const [low] = hold(0);                      //@ lowest
  return hold(low)[1];                        //@ answer
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestWay(int[][] strings) {
    int n = strings.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : strings) {
      links.get(s[0]).add(new int[]{s[1], s[2]});
      links.get(s[1]).add(new int[]{s[0], s[2]});
    }
    int low = hold(links, 0)[0];                     //@ lowest
    return hold(links, low)[1];                      //@ answer
  }

  static int[] hold(List<List<int[]>> links, int start) {
    int n = links.size(), low = start;
    int[] deep = new int[n], waiting = new int[n];
    Arrays.fill(deep, -1);                           //@ hang
    deep[start] = 0;                                 //@ hang
    waiting[0] = start;
    for (int i = 0, end = 1; i < end; i++) {
      int v = waiting[i];
      if (deep[v] > deep[low]) low = v;
      for (int[] link : links.get(v)) {
        if (deep[link[0]] >= 0) continue;
        deep[link[0]] = deep[v] + link[1];           //@ measure
        waiting[end++] = link[0];
      }
    }
    return new int[]{low, deep[low]};
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

pair<int, int> hold(const vector<vector<pair<int, int>>>& links, int start) {
  vector<int> deep(links.size(), -1), waiting = {start};   //@ hang
  int low = start;
  deep[start] = 0;                                   //@ hang
  for (size_t i = 0; i < waiting.size(); i++) {
    int v = waiting[i];
    if (deep[v] > deep[low]) low = v;
    for (auto [w, cm] : links[v]) {
      if (deep[w] >= 0) continue;
      deep[w] = deep[v] + cm;                        //@ measure
      waiting.push_back(w);
    }
  }
  return {low, deep[low]};
}

int longestWay(const vector<vector<int>>& strings) {
  vector<vector<pair<int, int>>> links(strings.size() + 1);
  for (const vector<int>& s : strings) {
    links[s[0]].push_back({s[1], s[2]});
    links[s[1]].push_back({s[0], s[2]});
  }
  int low = hold(links, 0).first;                    //@ lowest
  return hold(links, low).second;                    //@ answer
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Measures only once, from bead 0',
      js: `
function longestWay(strings) {
  const links = Array.from({ length: strings.length + 1 }, () => []);
  for (const [a, b, cm] of strings) { links[a].push([b, cm]); links[b].push([a, cm]); }
  let best = 0;
  const waiting = [[0, -1, 0]];
  for (const [v, from, deep] of waiting) {
    best = Math.max(best, deep);
    for (const [w, cm] of links[v]) if (w !== from) waiting.push([w, v, deep + cm]);
  }
  return best;
}
`,
    },
    {
      name: 'Joins the two longest arms at bead 0 only',
      js: `
function longestWay(strings) {
  const links = Array.from({ length: strings.length + 1 }, () => []);
  for (const [a, b, cm] of strings) { links[a].push([b, cm]); links[b].push([a, cm]); }
  const arms = links[0].map(([first, cm0]) => {
    let most = 0;
    const waiting = [[first, 0, cm0]];
    for (const [v, from, deep] of waiting) {
      most = Math.max(most, deep);
      for (const [w, cm] of links[v]) if (w !== from) waiting.push([w, v, deep + cm]);
    }
    return most;
  }).sort((x, y) => y - x);
  return (arms[0] || 0) + (arms[1] || 0);
}
`,
    },
    {
      name: 'Takes the way with the most strings',
      js: `
function longestWay(strings) {
  const links = Array.from({ length: strings.length + 1 }, () => []);
  for (const [a, b, cm] of strings) { links[a].push([b, cm]); links[b].push([a, cm]); }
  const search = (start) => {
    const waiting = [[start, -1, 0]];
    for (const [v, from, deep] of waiting) {
      for (const [w, cm] of links[v]) if (w !== from) waiting.push([w, v, deep + cm]);
    }
    return waiting[waiting.length - 1];
  };
  return search(search(0)[0])[2];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the first search', text: 'The lowest bead below bead 0 is only one end of a longest way. Bead 0 itself may lie anywhere, even far away from this way. The second search is what gives the length.', wrong: 'Measures only once, from bead 0', shows: { strings: [[0, 1, 1], [0, 2, 1]] } },
    { title: 'Looking for the way at bead 0', text: 'The bead you hold is chosen freely, and the longest way need not come through it. Each bead can be the highest one of the longest way, so join two arms at every one.', wrong: 'Joins the two longest arms at bead 0 only', shows: { strings: [[0, 1, 1], [1, 2, 5], [1, 3, 6]] } },
    { title: 'Counting strings instead of centimetres', text: 'A search level by level finds the bead with the most strings between. With lengths that is another question: three short strings can be shorter than one long one. Add up the lengths on the way.', wrong: 'Takes the way with the most strings', shows: { strings: [[0, 1, 1], [1, 2, 1], [0, 3, 9], [0, 4, 8]] } },
    { title: 'Using calls for a long row of beads', text: 'If 50,000 beads hang in one row, a function that calls itself for the next bead goes 50,000 calls deep. Python stops after about 1,000. Keep a list of the beads that still wait.' },
  ],
  questions: [
    { q: 'Why do two searches work only without negative lengths?', a: 'With a negative length a bead can hang higher than the one it is tied to, and “going further up and down again” can make a way shorter. Then the lowest bead need not be an end of a longest way. Joining arms at each bead still works, if an arm that would be below 0 is left out.' },
    { q: 'Does it matter which bead is held first?', a: 'No. From every bead the first search ends in some end of a longest way. If there are several longest ways, it may be another one, but the length is the same.' },
    { q: 'Do two searches also work with closed loops?', a: 'No. With loops there are several ways between two points, and the farthest point from the farthest one can be too near. For such graphs one searches from every point, or uses the result only as a lower bound.' },
    { q: 'Why is there no need for a priority queue?', a: 'A queue that hands out the nearest point first is needed when several ways lead to the same point. In a tree there is only one way to each bead, so its length is final at once, in whatever order you look.' },
    { q: 'How do I find the middle of the longest way?', a: 'Note for every bead in the second search which one it hangs from. Go back from the lowest bead until half of the length is behind you. There the greatest distance to all others is as small as possible.' },
  ],
  related: ['longest-way-between-two-nodes', 'widest-spread-and-best-centre', 'distance-between-many-pairs'],
}
