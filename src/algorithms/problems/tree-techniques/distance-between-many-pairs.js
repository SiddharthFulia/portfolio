const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const total = (list) => list.reduce((a, b) => a + b, 0)
// v and all chambers on the way out
const wayOut = (back, v) => { const way = [v]; while (back[v] >= 0) way.push(v = back[v]); return way }
const fromEntrance = (back, metres) => { const far = [0]; for (let i = 1; i < back.length; i++) far[i] = far[back[i]] + metres[i]; return far }
const meeting = (back, a, b) => { while (a !== b) { if (a > b) a = back[a]; else b = back[b] } return a }
const linesTo = (back, v, stop) => { const out = []; while (v !== stop && back[v] >= 0) { out.push([back[v], v]); v = back[v] } return out }

// The cave as a drawing: the entrance on the left, every chamber one place further right than the one before it
function cave(back, metres) {
  const n = back.length, kids = back.map(() => []), pos = Array(n)
  back.forEach((p, i) => { if (p >= 0) kids[p].push(i) })
  let line = 0, deep = 0
  const walk = (v, x) => {
    deep = Math.max(deep, x)
    kids[v].forEach((k) => walk(k, x + 1))
    pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++]
  }
  walk(0, 0)
  if (deep > 3) for (const q of pos) q[1] += (q[0] % 2) * 0.8
  const nodes = range(0, n), edges = nodes.slice(1).map((i) => [back[i], i, `${metres[i]} m`])
  return (state = {}) => ({ nodes, edges, pos, ...state })
}
const m = (x) => (x === 1 ? '1 metre' : `${x} metres`)
const inMetres = (list) => list.map((x) => (x === undefined ? undefined : `${x} m`))

export default {
  rank: 287,
  title: 'Distance between many pairs in a tree',
  known: ['tree distance queries', 'lowest common ancestor', 'heavy path decomposition'],
  also: ['distance between two nodes of a weighted tree', 'LCA with weights', 'dist(a) + dist(b) - 2 dist(lca)', 'path length queries on a tree'],
  level: 'medium',
  tags: ['tree', 'lowest common ancestor', 'binary lifting', 'heavy paths', 'prefix sums'],
  topics: ['trees', 'graph-traversal'],
  about: 'The lines of a tree have lengths. Say for many pairs of nodes how long the only way between the two is.',

  task: [
    'A cave has chambers that are connected by passages. Chamber 0 is the entrance. The others were numbered in the order in which they were found: chamber `i` is reached from chamber `back[i]`, which has a smaller number, through a passage of `metres[i]` metres. For the entrance `back[0]` is -1 and `metres[0]` is 0.',
    'There are no other passages, so between two chambers there is exactly one way without turning back. Return for each pair `[a, b]` in `pairs` how many metres it is from `a` to `b`.',
  ],
  call: {
    name: 'metresBetween',
    takes: {
      back: { type: 'int[]', label: 'Each chamber is reached from', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 },
      metres: { type: 'int[]', label: 'Metres of that passage', min: 0, max: 1000, least: 1, upTo: 50000, most: 8 },
      pairs: { type: 'int[][]', label: 'Pairs of chambers', min: 0, max: 49999, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[]',
    valid({ back, metres, pairs }) {
      const n = back.length
      if (back[0] !== -1) return 'Chamber 0 is the entrance, so its entry is -1.'
      const odd = back.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `Chamber ${odd} has to be reached from one with a smaller number, from 0 to ${odd - 1}.`
      if (metres.length !== n) return `There are ${n} chambers, so ${n} lengths are needed. The first is 0.`
      if (metres[0] !== 0 || metres.slice(1).some((x) => x < 1)) return 'The entrance has length 0, every passage at least 1 metre.'
      if (pairs.some((p) => p.length !== 2 || p.some((v) => v >= n))) return `Each pair names two chambers from 0 to ${n - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { back: [-1, 0, 1, 1, 2, 2, 3, 0], metres: [0, 4, 3, 5, 6, 2, 1, 8], pairs: [[4, 6], [5, 2], [6, 7]] }, out: [15, 2, 18], why: 'From 4 to 6 the way leads through 2, 1 and 3: 6 + 3 + 5 + 1 = 15 metres. It turns in chamber 1 and never comes to the entrance. Chamber 2 is right beside 5, 2 metres away.' },
    { in: { back: [-1, 0, 1, 2], metres: [0, 10, 20, 30], pairs: [[3, 1], [0, 3], [2, 2]] }, out: [50, 60, 0], why: 'A single long passage. From 3 to 1 it is 30 + 20. A chamber has no distance to itself.' },
    { in: { back: [-1, 0, 0, 0], metres: [0, 7, 7, 1], pairs: [[1, 2], [3, 1]] }, out: [14, 8], why: 'Chambers 1 and 2 are equally far from the entrance. Still it is 14 metres from one to the other.' },
  ],
  limits: [
    { is: '1 to 50,000 chambers', so: 'They may lie one behind the other. Then a way has up to 49,999 passages.' },
    { is: '1 to 50,000 pairs', so: 'Walking the way of each pair can take more than two billion steps.' },
    { is: 'Passages of 1 to 1,000 metres', so: 'No way is longer than 50 million metres, so 32 bits are enough.', met: ({ metres }) => metres.some((x) => x === 1000) },
  ],
  hints: [
    'Work out once how far each chamber is from the entrance. How much of that can you use for the way between two others?',
    'Go from `a` to the entrance and from there to `b`. Which part of this walk was not needed, and how often was it walked?',
    'You need the chamber in which the two ways to the entrance come together. How do you find it without stepping through every chamber?',
  ],
  asks: {
    views: { cave: { type: 'graph', label: 'the cave, the entrance is chamber 0' } },
    *steps({ back, metres }) {
      const show = cave(back, metres), draw = (say, tone = {}, good = [], more = {}) => ({ say, cave: show({ tone, paths: { good }, ...more }) })
      yield draw('Eight chambers. On each passage stands its length in metres. Chamber 0 on the left is the entrance.', { kept: [0] })
      yield draw('How far is it from chamber 4 to chamber 6? There is only one way: through 2, 1 and 3.', { now: [4, 6], pair: [2, 1, 3] }, [[2, 4], [1, 2], [1, 3], [3, 6]])
      yield draw('Add up its passages: 6 + 3 + 5 + 1 = 15 metres. That is the answer for [4, 6].', { good: [4, 2, 1, 3, 6] }, [[2, 4], [1, 2], [1, 3], [3, 6]])
      yield draw('The 4 metres between chamber 1 and the entrance do not belong to it. Nobody has to walk back that far.', { now: [4, 6], pair: [2, 1, 3], bad: [0] }, [], { paths: { good: [[2, 4], [1, 2], [1, 3], [3, 6]], bad: [[0, 1]] } })
      yield draw('From 5 to 2 it is one passage of 2 metres.', { good: [5, 2] }, [[2, 5]])
      yield draw('From 6 to 7 the way does lead through the entrance: 1 + 5 + 4 + 8 = 18. The answers are 15, 2 and 18.', { good: [6, 3, 1, 0, 7] }, [[3, 6], [1, 3], [0, 1], [0, 7]])
    },
  },
  cases: [
    { name: 'Only the entrance', in: { back: [-1], metres: [0], pairs: [[0, 0]] } },
    { name: 'Two chambers, both directions', in: { back: [-1, 0], metres: [0, 9], pairs: [[0, 1], [1, 0], [1, 1]] } },
    { name: 'One lies on the way of the other', in: { back: [-1, 0, 1, 2, 3], metres: [0, 2, 4, 8, 16], pairs: [[4, 1], [1, 3], [2, 4]] } },
    { name: 'All passages begin at the entrance', in: { back: [-1, 0, 0, 0, 0], metres: [0, 1, 2, 3, 4], pairs: [[1, 4], [2, 3], [3, 0]] } },
    { name: 'They meet far from the entrance', in: { back: [-1, 0, 1, 2, 3, 3], metres: [0, 50, 40, 30, 2, 1], pairs: [[4, 5], [5, 4], [4, 3]] } },
    { name: 'All pairs of six chambers', in: { back: [-1, 0, 1, 0, 3, 3], metres: [0, 6, 1, 2, 9, 4], pairs: range(0, 6).flatMap((a) => range(0, 6).map((b) => [a, b])) } },
    { name: 'Longest passages', in: { back: range(-1, 11), metres: [0, ...Array(11).fill(1000)], pairs: [[0, 11], [11, 10], [3, 9]] } },
    { name: 'A main passage with side chambers', in: { back: [-1, 0, 0, 1, 1, 3, 3, 5, 5, 7, 7], metres: [0, 3, 1, 4, 1, 5, 9, 2, 6, 5, 3], pairs: [[10, 2], [6, 9], [8, 4], [10, 9]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const small = n === undefined, size = small ? r.int(1, 8) : n, near = r.chance(0.5)
    return {
      back: r.list(size, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)),
      metres: r.list(size, (i) => (i ? r.int(1, small ? 9 : 1000) : 0)),
      pairs: r.list(small ? r.int(1, 4) : n, () => [r.int(0, size - 1), r.int(0, size - 1)]),
    }
  },
  // One long passage with a side chamber at every place
  worst: (n) => ({ back: range(0, n).map((i) => (i < 2 ? i - 1 : i % 2 ? i - 2 : i - 1)), metres: range(0, n).map((i) => (i ? (i * 7) % 1000 + 1 : 0)), pairs: range(0, n).map((i) => [n - 1 - (i % 2), i % 5 % n]) }),

  approaches: [
    {
      id: 'mark-the-way-of-a',
      name: 'Mark the way of one, meet it from the other',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'For q pairs. Both ways to the entrance can have n chambers, and each pair walks them anew. The marks need one place per chamber.',
      idea: [
        'Go from `a` towards the entrance and write into each chamber how far it is from `a`.',
        'Then go from `b` towards the entrance and count the metres. As soon as you come into a chamber with a mark, you are on the way of `a`. The two numbers together are the distance.',
      ],
      right: 'The way from `a` to `b` goes towards the entrance for a while and then away from it, because each chamber has only one passage that leads out. So it turns in a chamber that lies on both ways to the entrance. The first marked chamber that `b` reaches is the nearest one of these. Every later one would be passed twice for nothing.',
      use: 'For a few pairs. It needs nothing prepared and also gives you the chambers of the way.',
      views: { cave: { type: 'graph', label: 'the cave, marks are metres from a' } },
      *steps({ back, metres, pairs }) {
        const show = cave(back, metres), n = back.length, out = []
        for (const [a, b] of pairs) {
          const marks = Array(n).fill(undefined), seen = []
          let v = a, far = 0, lines = []
          const draw = (at, say, tone, vars = {}, at2 = {}, paths = {}) => ({ at, say, vars: { a, b, ...vars }, cave: show({ tone, notes: inMetres(marks), at: at2, paths }) })
          yield draw('ask', `How far is it from ${a} to ${b}? Go from ${a} towards the entrance and leave marks, then come from ${b}.`, { now: [a, b] })
          for (;;) {
            marks[v] = far; seen.push(v)
            yield draw('mark', v === a ? `Begin in ${v}. It is 0 metres from itself, so the first mark is 0.` : `Chamber ${v} is ${m(far)} from ${a}. Leave this mark.`, { kept: [...seen], now: [v] }, { v, far }, { v }, { kept: lines })
            if (back[v] < 0) break
            lines = [...lines, [back[v], v]]
            far += metres[v]; v = back[v]
          }
          v = b; far = 0
          let own = []
          while (marks[v] === undefined) {
            const from = v
            far += metres[v]; own = [...own, [back[v], v]]; v = back[v]
            yield draw('come', `${from === b ? `Now from ${b}. No` : 'Still no'} mark in ${from}, so go ${m(metres[from])} on to ${v}.${from === b ? '' : ` That makes ${far}.`}`, { kept: [...seen], now: [v], pair: own.map((q) => q[1]) }, { v, far }, { v }, { kept: lines, now: own })
          }
          const mine = linesTo(back, a, v)
          out.push(far + marks[v])
          yield draw('meet', far ? `Chamber ${v} has a mark: ${m(marks[v])} from ${a}. With the ${far} from ${b} the answer is ${far + marks[v]}.${back[v] < 0 ? '' : ' Further out both would only walk together.'}` : `Chamber ${v} has a mark already, ${m(marks[v])} from ${a}. That is the answer, no more steps are needed.`, { good: [...new Set([v, a, b, ...mine.flat(), ...own.flat()])] }, { v, far }, { v }, { good: [...mine, ...own] })
        }
        return out
      },
      code: {
        python: `
def metres_between(back, metres, pairs):
    out = []
    for a, b in pairs:                #@ ask
        marks = {}
        v, far = a, 0
        while v >= 0:
            marks[v] = far            #@ mark
            far += metres[v]
            v = back[v]
        v, far = b, 0
        while v not in marks:
            far += metres[v]          #@ come
            v = back[v]               #@ come
        out.append(far + marks[v])    #@ meet
    return out
`,
        js: `
function metresBetween(back, metres, pairs) {
  const out = [], marks = Array(back.length);
  for (const [a, b] of pairs) {          //@ ask
    marks.fill(-1);
    for (let v = a, far = 0; v >= 0; v = back[v]) {
      marks[v] = far;                    //@ mark
      far += metres[v];
    }
    let v = b, far = 0;
    while (marks[v] < 0) {
      far += metres[v];                  //@ come
      v = back[v];                       //@ come
    }
    out.push(far + marks[v]);            //@ meet
  }
  return out;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] metresBetween(int[] back, int[] metres, int[][] pairs) {
    int[] out = new int[pairs.length], marks = new int[back.length];
    for (int i = 0; i < pairs.length; i++) {
      int v = pairs[i][0], far = 0;             //@ ask
      Arrays.fill(marks, -1);
      while (v >= 0) {
        marks[v] = far;                         //@ mark
        far += metres[v];
        v = back[v];
      }
      v = pairs[i][1];
      far = 0;
      while (marks[v] < 0) {
        far += metres[v];                       //@ come
        v = back[v];                            //@ come
      }
      out[i] = far + marks[v];                  //@ meet
    }
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> metresBetween(const vector<int>& back, const vector<int>& metres,
                          const vector<vector<int>>& pairs) {
  vector<int> out;
  for (const vector<int>& pair : pairs) {       //@ ask
    vector<int> marks(back.size(), -1);
    int far = 0;
    for (int v = pair[0]; v >= 0; v = back[v]) {
      marks[v] = far;                           //@ mark
      far += metres[v];
    }
    int v = pair[1];
    far = 0;
    while (marks[v] < 0) {
      far += metres[v];                         //@ come
      v = back[v];                              //@ come
    }
    out.push_back(far + marks[v]);              //@ meet
  }
  return out;
}
`,
      },
    },
    {
      id: 'take-off-the-shared-part',
      name: 'Measure from the entrance, take off what is shared',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'The distances from the entrance need one pass. The lists of jumps have n entries for each of up to 16 lengths, and a pair tries each length at most twice.',
      idea: [
        'Work out once how far each chamber is from the entrance. For a pair think of a detour: from `a` out to the entrance and from there to `b`. Its length is known at once, it is the sum of two prepared numbers.',
        'The detour walks the part between the entrance and the chamber `m`, where the two ways come together, once out and once back in. Take it off twice, and the real way is left.',
        'To find `m` quickly, prepare for each chamber where 1, 2, 4, 8 steps out lead. Bring both to the same number of steps from the entrance, then let both jump as long as they land in different chambers.',
      ],
      right: 'The ways of `a` and `b` to the entrance run separately up to `m` and together from there. So the sum of both contains the way from `a` to `b` once and the way from `m` to the entrance twice. Two chambers at the same depth that jump to different places have not met yet, so no jump goes past `m`.',
      use: 'The usual way for many pairs. The trick works for everything that can be taken off again: sums, counts, but not a largest value.',
      views: { cave: { type: 'graph', label: 'below each chamber: metres to the entrance' } },
      *steps({ back, metres, pairs }) {
        const show = cave(back, metres), n = back.length, far = fromEntrance(back, metres), depth = range(0, n).map((v) => wayOut(back, v).length - 1), out = [], v = far.indexOf(Math.max(...far))
        const draw = (at, say, tone = {}, vars = {}, paths = {}) => ({ at, say, vars, cave: show({ tone, notes: inMetres(far), paths }) })
        const chain = wayOut(back, v)
        yield draw('far', n === 1 ? 'There is only the entrance, 0 metres from itself.' : `Measure once how far each chamber is from the entrance. Chamber ${v} is ${m(far[v])} away: ${back[v] ? `${far[back[v]]} up to chamber ${back[v]} and ${metres[v]} more` : 'one passage'}.`, { now: [v], pair: chain.slice(1) }, {}, { pair: linesTo(back, v) })
        const high = Math.max(...depth), up = [[0, ...back.slice(1)]]
        while (2 ** up.length <= high) { const last = up.at(-1); up.push(last.map((x) => last[x])) }
        yield draw('jumps', up.length > 1 ? `Also note where ${range(0, up.length).map((j) => 2 ** j).join(', ')} steps towards the entrance lead from each chamber. Two steps are one step taken twice.` : 'Also note where a step towards the entrance leads from each chamber. Longer ways do not exist here.')
        for (let [a, b] of pairs) {
          const [a0, b0] = [a, b]
          yield draw('ask', `From ${a0} to ${b0}. By way of the entrance it is ${far[a0]} + ${far[b0]} = ${m(far[a0] + far[b0])}. That may be a detour. Where do the two ways out come together?`, { now: [a0, b0] }, { a: a0, b: b0 }, { now: [...linesTo(back, a0), ...linesTo(back, b0)] })
          if (depth[a] < depth[b]) [a, b] = [b, a]
          if (depth[a] > depth[b]) {
            const rest = depth[a] - depth[b], from = a
            for (let j = 0; j < up.length; j++) if ((rest >> j) & 1) a = up[j][a]
            yield draw('level', `${from} is ${rest} ${rest === 1 ? 'step' : 'steps'} further in than ${b}, so go that far out first: from ${from} to ${a}.`, { now: [a, b], kept: wayOut(back, from).filter((x) => x > a) }, { a, b })
          }
          if (a !== b) {
            for (let j = up.length - 1; j >= 0; j--) if (up[j][a] !== up[j][b]) {
              const [p, q] = [a, b]
              ;[a, b] = [up[j][a], up[j][b]]
              yield draw('both', `${2 ** j} ${j ? 'steps' : 'step'} out: from ${p} to ${a} and from ${q} to ${b}. Two chambers, so they have not met yet. Both go there.`, { now: [a, b], kept: [p, q] }, { a, b })
            }
            const [p, q] = [a, b]
            a = b = back[a]
            yield draw('next', `Every jump from ${p} and ${q} lands in the same chamber now. So they meet in the next one, chamber ${a}.`, { kept: [p, q], good: [a] }, { m: a })
          }
          const mid = a, way = [...linesTo(back, a0, mid), ...linesTo(back, b0, mid)], shared = linesTo(back, mid)
          out.push(far[a0] + far[b0] - 2 * far[mid])
          yield draw('take-off', far[mid] ? `Between ${mid} and the entrance the detour goes out and back in again, ${far[mid]} metres each time. Take them off twice: ${far[a0]} + ${far[b0]} − 2 · ${far[mid]} = ${out.at(-1)}.` : mid === 0 && a0 && b0 ? `They meet only at the entrance. Nothing is shared, and the detour is the way itself: ${out.at(-1)} metres.` : `One of the two is the entrance itself. Nothing has to be taken off: ${out.at(-1)} metres.`, { good: [...new Set([a0, b0, mid, ...way.flat()])], bad: wayOut(back, mid).slice(1) }, { a: a0, b: b0, m: mid }, { good: way, bad: shared })
        }
        return out
      },
      code: {
        python: `
def metres_between(back, metres, pairs):
    n = len(back)
    far, depth = [0] * n, [0] * n
    for i in range(1, n):
        far[i] = far[back[i]] + metres[i]             #@ far
        depth[i] = depth[back[i]] + 1
    high = max(depth)
    up = [[0] + back[1:]]                             #@ jumps
    while 2 ** len(up) <= high:
        last = up[-1]
        up.append([last[x] for x in last])            #@ jumps

    def meeting(a, b):
        if depth[a] < depth[b]:
            a, b = b, a
        rest = depth[a] - depth[b]
        for j in range(len(up)):
            if rest >> j & 1:
                a = up[j][a]                          #@ level
        if a == b:
            return a
        for row in reversed(up):
            if row[a] != row[b]:                      #@ both
                a, b = row[a], row[b]                 #@ both
        return back[a]                                #@ next

    out = []
    for a, b in pairs:                                #@ ask
        m = meeting(a, b)
        out.append(far[a] + far[b] - 2 * far[m])      #@ take-off
    return out
`,
        js: `
function metresBetween(back, metres, pairs) {
  const n = back.length, far = Array(n).fill(0), depth = Array(n).fill(0);
  let high = 0;
  for (let i = 1; i < n; i++) {
    far[i] = far[back[i]] + metres[i];                //@ far
    depth[i] = depth[back[i]] + 1;
    if (depth[i] > high) high = depth[i];
  }
  const up = [[0, ...back.slice(1)]];                 //@ jumps
  while (2 ** up.length <= high) {
    const last = up[up.length - 1];
    up.push(last.map((x) => last[x]));                //@ jumps
  }

  function meeting(a, b) {
    if (depth[a] < depth[b]) return meeting(b, a);
    const rest = depth[a] - depth[b];
    for (let j = 0; j < up.length; j++) {
      if ((rest >> j) & 1) a = up[j][a];              //@ level
    }
    if (a === b) return a;
    for (let j = up.length - 1; j >= 0; j--) {
      const row = up[j];
      if (row[a] !== row[b]) [a, b] = [row[a], row[b]];   //@ both
    }
    return back[a];                                   //@ next
  }

  return pairs.map(([a, b]) => {                      //@ ask
    const m = meeting(a, b);
    return far[a] + far[b] - 2 * far[m];              //@ take-off
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] metresBetween(int[] back, int[] metres, int[][] pairs) {
    int n = back.length, high = 0;
    int[] far = new int[n], depth = new int[n];
    for (int i = 1; i < n; i++) {
      far[i] = far[back[i]] + metres[i];              //@ far
      depth[i] = depth[back[i]] + 1;
      high = Math.max(high, depth[i]);
    }
    List<int[]> up = new ArrayList<>();
    int[] first = back.clone();                       //@ jumps
    first[0] = 0;
    up.add(first);
    while (1 << up.size() <= high) {
      int[] last = up.get(up.size() - 1), next = new int[n];
      for (int i = 0; i < n; i++) next[i] = last[last[i]];   //@ jumps
      up.add(next);
    }

    int[] out = new int[pairs.length];
    for (int i = 0; i < pairs.length; i++) {
      int a = pairs[i][0], b = pairs[i][1];           //@ ask
      int m = meeting(a, b, back, depth, up);
      out[i] = far[a] + far[b] - 2 * far[m];          //@ take-off
    }
    return out;
  }

  static int meeting(int a, int b, int[] back, int[] depth, List<int[]> up) {
    if (depth[a] < depth[b]) return meeting(b, a, back, depth, up);
    int rest = depth[a] - depth[b];
    for (int j = 0; j < up.size(); j++) {
      if ((rest >> j & 1) == 1) a = up.get(j)[a];     //@ level
    }
    if (a == b) return a;
    for (int j = up.size() - 1; j >= 0; j--) {
      int p = up.get(j)[a], q = up.get(j)[b];         //@ both
      if (p != q) {                                   //@ both
        a = p;
        b = q;
      }
    }
    return back[a];                                   //@ next
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> metresBetween(const vector<int>& back, const vector<int>& metres,
                          const vector<vector<int>>& pairs) {
  int n = back.size(), high = 0;
  vector<int> far(n), depth(n);
  for (int i = 1; i < n; i++) {
    far[i] = far[back[i]] + metres[i];                //@ far
    depth[i] = depth[back[i]] + 1;
    high = max(high, depth[i]);
  }
  vector<vector<int>> up = {back};                    //@ jumps
  up[0][0] = 0;
  while (1 << up.size() <= high) {
    vector<int> last = up.back(), next;
    for (int x : last) next.push_back(last[x]);       //@ jumps
    up.push_back(next);
  }

  auto meeting = [&](int a, int b) {
    if (depth[a] < depth[b]) swap(a, b);
    int rest = depth[a] - depth[b];
    for (size_t j = 0; j < up.size(); j++) {
      if (rest >> j & 1) a = up[j][a];                //@ level
    }
    if (a == b) return a;
    for (int j = up.size() - 1; j >= 0; j--) {
      int p = up[j][a], q = up[j][b];                 //@ both
      if (p != q) {                                   //@ both
        a = p;
        b = q;
      }
    }
    return back[a];                                   //@ next
  };

  vector<int> out;
  for (const vector<int>& pair : pairs) {
    int a = pair[0], b = pair[1];                     //@ ask
    int m = meeting(a, b);
    out.push_back(far[a] + far[b] - 2 * far[m]);      //@ take-off
  }
  return out;
}
`,
      },
    },
    {
      id: 'jump-along-main-passages',
      name: 'Jump along main passages',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'Each jump leaves a side passage, and the part behind the fork has at least twice as many chambers as the one just left. With 50,000 chambers that happens at most 15 times for each of the two, so 30 times for a pair.',
      idea: [
        'Count how many chambers lie behind each passage. At every fork the one with the most chambers behind it carries on as the main passage, all others begin a passage of their own. So the cave falls into long passages without forks.',
        'For each chamber note `head`, the first chamber of its passage. Two chambers with the same `head` lie one behind the other, and the smaller number is nearer to the entrance: there they meet.',
        'If the heads differ, the passage with the larger head cannot be the one where they meet. Jump from it to the fork where it begins. Then take off the shared part as before.',
      ],
      right: 'Along each passage the numbers rise. Suppose they met inside of the passage with the larger head. Then the other passage would branch off behind the meeting place, and its head would be larger still, which it is not. So the jump from the larger head to its fork never goes past the meeting place. Each jump ends in another passage, until both are in the same one.',
      use: 'When memory is short or the tree is very large. With a segment tree over the passages it also answers questions for the largest value on a way.',
      views: { cave: { type: 'graph', label: 'the cave, main passages in green' } },
      *steps({ back, metres, pairs }) {
        const show = cave(back, metres), n = back.length, far = fromEntrance(back, metres), size = Array(n).fill(1), main = Array(n).fill(0), head = Array(n), out = []
        for (let i = n - 1; i > 0; i--) size[back[i]] += size[i]
        for (let i = 1; i < n; i++) if (!main[back[i]] || size[i] > size[main[back[i]]]) main[back[i]] = i
        for (let i = 0; i < n; i++) head[i] = i && main[back[i]] === i ? head[back[i]] : i
        const green = range(1, n).filter((i) => main[back[i]] === i).map((i) => [back[i], i]), of = (h) => range(0, n).filter((i) => head[i] === h)
        const draw = (at, say, tone = {}, vars = {}, notes = inMetres(far), paths = { good: green }) => ({ at, say, vars, cave: show({ tone, notes, paths }) })
        yield draw('far', 'Measure how far each chamber is from the entrance. For a pair it then remains to find where the two ways out come together.', {}, {}, inMetres(far), {})
        const sidesOf = (v) => range(1, n).filter((i) => back[i] === v), second = (v) => sidesOf(v).map((i) => size[i]).sort((x, y) => y - x)[1] ?? 0
        const best = range(0, n).reduce((v, u) => (second(u) > second(v) ? u : v), 0), fork = second(best) ? best : undefined, sides = sidesOf(fork)
        yield draw('size', fork === undefined ? 'Count the chambers behind each passage. Here there is no fork at all.' : `Now count how many chambers lie behind each passage. At chamber ${fork} it is ${sides.map((i) => `${size[i]} towards ${i}`).join(', ')}.`, fork === undefined ? {} : { now: [fork], pair: sides }, {}, [...size], {})
        yield draw('main', fork === undefined ? 'So the whole cave is one main passage. It begins at the entrance.' : `The passage towards ${main[fork]} has the most behind it and goes on as the main one, in green. The others begin passages of their own.`, fork === undefined ? {} : { now: [fork], good: [main[fork]], pair: sides.filter((i) => i !== main[fork]) }, {}, [...size])
        for (let [a, b] of pairs) {
          const [a0, b0] = [a, b]
          yield draw('ask', `From ${a0} to ${b0}: ${head[a] === head[b] ? `both lie on the main passage that begins at ${head[a]}.` : `${a0} lies on the main passage that begins at ${head[a]}, ${b0} on the one that begins at ${head[b]}.`}`, { now: [a, b] }, { a, b })
          while (head[a] !== head[b]) {
            const first = head[a] > head[b], x = first ? a : b, h = head[x], y = back[h], jumped = of(h).filter((i) => i <= x)
            if (first) a = y; else b = y
            yield draw(first ? 'jump' : 'jump-y', `Passage ${h} has the larger head, so passage ${head[first ? b : a]} cannot branch off from it and nobody meets there. Jump over ${jumped.length === 1 ? 'it' : `${jumped.length} chambers at once`} to its fork, chamber ${y}.`, { kept: jumped, now: [a, b] }, { a: a0, b: b0, x: a, y: b })
          }
          const mid = Math.min(a, b), way = [...linesTo(back, a0, mid), ...linesTo(back, b0, mid)]
          yield draw('same', a === b ? `Both are in chamber ${mid} now. That is where the ways come together.` : `${a} and ${b} lie on the same main passage. The smaller number is nearer to the entrance, so they meet in ${mid}.`, { now: [a, b], good: [mid] }, { a: a0, b: b0, x: a, y: b, m: mid })
          out.push(far[a0] + far[b0] - 2 * far[mid])
          yield draw('take-off', far[mid] ? `Both ways to the entrance have the ${far[mid]} metres from ${mid} on in common: ${far[a0]} + ${far[b0]} − 2 · ${far[mid]} = ${out.at(-1)}.` : `Chamber 0 is the entrance, so nothing is shared: ${far[a0]} + ${far[b0]} = ${out.at(-1)}.`, { good: [...new Set([a0, b0, mid, ...way.flat()])], bad: wayOut(back, mid).slice(1) }, { a: a0, b: b0, x: a, y: b, m: mid }, inMetres(far), { good: way, bad: linesTo(back, mid) })
        }
        return out
      },
      code: {
        python: `
def metres_between(back, metres, pairs):
    n = len(back)
    far, size = [0] * n, [1] * n
    for i in range(1, n):
        far[i] = far[back[i]] + metres[i]             #@ far
    for i in range(n - 1, 0, -1):
        size[back[i]] += size[i]                      #@ size
    main = [0] * n
    for i in range(1, n):
        p = back[i]
        if not main[p] or size[i] > size[main[p]]:    #@ main
            main[p] = i                               #@ main
    head = list(range(n))
    for i in range(1, n):
        if main[back[i]] == i:
            head[i] = head[back[i]]                   #@ main

    out = []
    for a, b in pairs:                                #@ ask
        x, y = a, b
        while head[x] != head[y]:
            if head[x] > head[y]:
                x = back[head[x]]                     #@ jump
            else:
                y = back[head[y]]                     #@ jump-y
        m = min(x, y)                                 #@ same
        out.append(far[a] + far[b] - 2 * far[m])      #@ take-off
    return out
`,
        js: `
function metresBetween(back, metres, pairs) {
  const n = back.length, far = Array(n).fill(0), size = Array(n).fill(1);
  for (let i = 1; i < n; i++) far[i] = far[back[i]] + metres[i];   //@ far
  for (let i = n - 1; i > 0; i--) size[back[i]] += size[i];        //@ size
  const main = Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const p = back[i];
    if (!main[p] || size[i] > size[main[p]]) main[p] = i;          //@ main
  }
  const head = Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    head[i] = main[back[i]] === i ? head[back[i]] : i;             //@ main
  }

  return pairs.map(([a, b]) => {                      //@ ask
    let x = a, y = b;
    while (head[x] !== head[y]) {
      if (head[x] > head[y]) x = back[head[x]];       //@ jump
      else y = back[head[y]];                                      //@ jump-y
    }
    const m = Math.min(x, y);                         //@ same
    return far[a] + far[b] - 2 * far[m];              //@ take-off
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] metresBetween(int[] back, int[] metres, int[][] pairs) {
    int n = back.length;
    int[] far = new int[n], size = new int[n], main = new int[n], head = new int[n];
    for (int i = 1; i < n; i++) far[i] = far[back[i]] + metres[i];   //@ far
    Arrays.fill(size, 1);
    for (int i = n - 1; i > 0; i--) size[back[i]] += size[i];        //@ size
    for (int i = 1; i < n; i++) {
      int p = back[i];
      if (main[p] == 0 || size[i] > size[main[p]]) main[p] = i;      //@ main
    }
    for (int i = 1; i < n; i++) {
      head[i] = main[back[i]] == i ? head[back[i]] : i;              //@ main
    }

    int[] out = new int[pairs.length];
    for (int i = 0; i < pairs.length; i++) {
      int a = pairs[i][0], b = pairs[i][1];           //@ ask
      int x = a, y = b;
      while (head[x] != head[y]) {
        if (head[x] > head[y]) x = back[head[x]];     //@ jump
        else y = back[head[y]];                                      //@ jump-y
      }
      int m = Math.min(x, y);                         //@ same
      out[i] = far[a] + far[b] - 2 * far[m];          //@ take-off
    }
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> metresBetween(const vector<int>& back, const vector<int>& metres,
                          const vector<vector<int>>& pairs) {
  int n = back.size();
  vector<int> far(n), size(n, 1), largest(n), head(n);
  for (int i = 1; i < n; i++) far[i] = far[back[i]] + metres[i];   //@ far
  for (int i = n - 1; i > 0; i--) size[back[i]] += size[i];        //@ size
  for (int i = 1; i < n; i++) {
    int p = back[i];
    if (!largest[p] || size[i] > size[largest[p]]) largest[p] = i;   //@ main
  }
  for (int i = 1; i < n; i++) {
    head[i] = largest[back[i]] == i ? head[back[i]] : i;           //@ main
  }

  vector<int> out;
  for (const vector<int>& pair : pairs) {
    int a = pair[0], b = pair[1];                     //@ ask
    int x = a, y = b;
    while (head[x] != head[y]) {
      if (head[x] > head[y]) x = back[head[x]];       //@ jump
      else y = back[head[y]];                         //@ jump-y
    }
    int m = min(x, y);                                //@ same
    out.push_back(far[a] + far[b] - 2 * far[m]);      //@ take-off
  }
  return out;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Subtracts the smaller distance from the larger one',
      js: `
function metresBetween(back, metres, pairs) {
  const far = back.map(() => 0);
  for (let i = 1; i < back.length; i++) far[i] = far[back[i]] + metres[i];
  return pairs.map(([a, b]) => Math.abs(far[a] - far[b]));
}
`,
    },
    {
      name: 'Always goes by way of the entrance',
      js: `
function metresBetween(back, metres, pairs) {
  const far = back.map(() => 0);
  for (let i = 1; i < back.length; i++) far[i] = far[back[i]] + metres[i];
  return pairs.map(([a, b]) => (a === b ? 0 : far[a] + far[b]));
}
`,
    },
    {
      name: 'Takes the shared part off only once',
      js: `
function metresBetween(back, metres, pairs) {
  const far = back.map(() => 0);
  for (let i = 1; i < back.length; i++) far[i] = far[back[i]] + metres[i];
  return pairs.map(([a, b]) => {
    let x = a, y = b;
    while (x !== y) { if (x > y) x = back[x]; else y = back[y]; }
    return far[a] + far[b] - far[x];
  });
}
`,
    },
    {
      name: 'Counts passages instead of metres',
      js: `
function metresBetween(back, metres, pairs) {
  return pairs.map(([a, b]) => {
    let steps = 0;
    for (; a !== b; steps++) { if (a > b) a = back[a]; else b = back[b]; }
    return steps;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only the two distances', text: 'If one chamber is 9 metres from the entrance and the other 7, they need not be 2 metres apart. They can lie in different parts of the cave. The difference is right only when one lies on the way of the other.', wrong: 'Subtracts the smaller distance from the larger one', shows: { back: [-1, 0, 0], metres: [0, 7, 9], pairs: [[1, 2]] } },
    { title: 'Not taking anything off', text: 'The sum of both distances is the way that goes out to the entrance first. Two chambers deep in the cave can be right beside each other.', wrong: 'Always goes by way of the entrance', shows: { back: [-1, 0, 1, 1], metres: [0, 50, 1, 2], pairs: [[2, 3]] } },
    { title: 'Taking the shared part off once', text: 'It is walked twice in the detour, once on the way out and once on the way back in. So it has to go twice.', wrong: 'Takes the shared part off only once', shows: { back: [-1, 0, 1], metres: [0, 5, 3], pairs: [[2, 1]] } },
    { title: 'Mixing up steps and metres', text: 'To find the meeting place you compare how many passages away the chambers are, not how many metres. For the answer it is the other way round. Keep two lists.', wrong: 'Counts passages instead of metres', shows: { back: [-1, 0], metres: [0, 6], pairs: [[0, 1]] } },
  ],
  questions: [
    { q: 'Does it matter which chamber is taken as the entrance?', a: 'Not for the answers. Any node of the tree can be the root. The distances to it change, and so does the meeting place, but the shared part that is taken off changes with them.' },
    { q: 'What if the tree is given as a list of links?', a: 'Choose any node as the root and walk through the tree once. Note for each node where you came from, how far it is, and the order in which you found it. After that everything works as here.' },
    { q: 'What if a passage changes its length?', a: 'Then the distances of all chambers behind it change by the same amount. Lay the tree out as a row by a walk, so that these chambers lie side by side, and use a Fenwick tree that adds to a range.' },
    { q: 'Can I ask for the longest passage on the way in the same manner?', a: 'Not by taking something off, because a maximum cannot be taken back. Keep the longest passage of each jump of 1, 2, 4, 8 steps beside its target, and join them on the way to the meeting place.' },
    { q: 'Why are there at most log n jumps for each of the two chambers?', a: 'You leave a passage only where another one has at least as many chambers behind it. So the part you are in at least doubles with each jump, and after 16 doublings it would have more than 50,000 chambers.' },
  ],
  related: ['common-ancestor-for-many-pairs', 'k-th-node-above', 'widest-spread-and-best-centre', 'sum-of-a-range-many-questions'],
}
