const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[1, 3, 15], [0, 2, 18], [2, 4, 6], [0, 1, 16], [3, 2, 14], [3, 4, 9], [1, 2, 12]]
const spots = (bridges) => (String(bridges) === String(FIRST) ? { pos: [[0, 0.8], [1.3, 0], [1.3, 1.6], [2.7, 0], [3.7, 1.4]] } : {})
const picture = (n, bridges) => ({ nodes: range(0, n), edges: bridges, ...spots(bridges) })
const ends = (list) => list.map(([a, b]) => [a, b])
const sorted = (bridges) => [...bridges].sort((x, y) => x[2] - y[2])
// Bridges from short to long, each one that joins two groups, until all are one group
function grow(n, list) {
  const group = range(0, n), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v }, chosen = []
  for (const bridge of list) {
    if (chosen.length === n - 1) break
    const a = find(bridge[0]), b = find(bridge[1])
    if (a !== b) { group[a] = b; chosen.push(bridge) }
  }
  return chosen
}
// m bridges between any two of n platforms. With `far`, the last platform has only the longest one
function park(r, n, m, length, far = false) {
  const inner = far ? n - 1 : n, bridges = range(0, m).map((i) => { const a = r.int(0, inner - 1); return [a, (a + r.int(1, inner - 1)) % inner, length(i)] })
  if (far) bridges[m - 1] = [0, n - 1, 1000000000]
  return { n, bridges: r.shuffle(bridges) }
}
// The slow solution with some lines changed, for the wrong answers
const changed = ({ firsts = 'm', order = 'x[2] - y[2]', until = 'm', gap = 'list[i][2] - list[first][2]' }) => `
function smallestDifference(n, bridges) {
  if (n === 1) return 0;
  const list = [...bridges].sort((x, y) => ${order}), m = list.length;
  let best = Infinity;
  for (let first = 0; first < ${firsts}; first++) {
    const group = Array.from({ length: n }, (_, v) => v), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v; };
    let pieces = n;
    for (let i = first; i < ${until} && pieces > 1; i++) {
      const a = find(list[i][0]), b = find(list[i][1]);
      if (a === b) continue;
      group[a] = b;
      if (--pieces === 1) best = Math.min(best, ${gap});
    }
    if (pieces > 1 && ${until} === m) break;
  }
  return best < Infinity ? best : -1;
}
`

export default {
  rank: 16018,
  title: 'Most even network that connects all',
  known: ['balanced spanning tree', 'minimum-difference spanning tree'],
  also: ['spanning tree with the smallest range', 'most balanced spanning tree', 'longest minus shortest edge'],
  level: 'hard',
  sections: ['two-pointers', 'tree-techniques'],
  parts: { 'shortest-paths': 'bottleneck-paths' },
  tags: ['spanning tree', 'two pointers', 'tree', 'sorting', 'union-find'],
  topics: ['mst', 'dsu', 'trees'],
  about: 'Connect all platforms of a treetop park with rope bridges, so that the longest and the shortest bridge differ as little as possible.',

  task: [
    'A climbing park high in the trees has `n` platforms, numbered from 0 to `n - 1`. An entry `[a, b, length]` of `bridges` is a rope bridge that could be hung between platforms `a` and `b`. For some pairs there are several drafts.',
    'Choose bridges so that visitors can walk from every platform to every other one. Nobody should have to cross one long bridge after many short ones. So the **difference** between the longest and the shortest chosen bridge has to be as small as possible. The total length does not matter.',
    'Return this difference. With a single chosen bridge, or with none at all, it is 0. Return -1 if the platforms cannot be connected.',
  ],
  call: {
    name: 'smallestDifference',
    takes: {
      n: { type: 'int', label: 'Platforms', min: 1, max: 150, most: 7 },
      bridges: { type: 'int[][]', label: 'Bridges (two platforms, length)', min: 0, max: 1000000000, least: 0, upTo: 40000, most: 9 },
    },
    gives: 'int',
    valid({ n, bridges }) {
      for (const bridge of bridges) {
        if (bridge.length !== 3) return 'Each bridge needs two platforms and a length, such as [0, 2, 15].'
        if (bridge[0] >= n || bridge[1] >= n) return `There is no platform ${Math.max(bridge[0], bridge[1])}. With ${n} platforms the last one is ${n - 1}.`
        if (bridge[0] === bridge[1]) return `A bridge leads from platform ${bridge[0]} to itself.`
        if (bridge[2] < 1) return 'Each bridge is at least 1 long.'
      }
    },
  },
  examples: [
    { in: { n: 5, bridges: FIRST }, out: 7, why: 'The bridges with 9, 12, 14 and 16 connect all platforms, and 16 − 9 = 7. With the four shortest that fit, 6, 9, 12 and 16, the difference would be 10.' },
    { in: { n: 3, bridges: [[0, 1, 5], [1, 2, 20], [1, 0, 17]] }, out: 3, why: 'Platform 2 needs the bridge with 20. Between 0 and 1 the long draft with 17 fits better to it than the short one.' },
    { in: { n: 4, bridges: [[0, 1, 8], [2, 3, 8]] }, out: -1, why: 'Nobody gets from 0 to 2.' },
  ],
  limits: [
    { is: '1 to 150 platforms', so: 'A walk over all platforms is cheap, even if you do it once for every bridge.' },
    { is: '0 to 40,000 bridges', so: 'To begin anew with each bridge as the shortest can take 800 million looks.' },
    { is: 'Each bridge is 1 to 1,000,000,000 long', met: ({ bridges }) => bridges.some((x) => x[2] === 1) && bridges.some((x) => x[2] === 1000000000) },
  ],
  hints: [
    'Suppose you know the shortest bridge of the best choice. Which bridges would you take then, and in which order?',
    'Go through the bridges from short to long. When the next one connects two platforms that are connected already, it closes a ring. One bridge of the ring may go. Which one would you like to get rid of?',
    'Keep what you have from one bridge to the next. If the shortest bridge of each ring goes, the bridges that stay are as long as possible at any time.',
  ],
  asks: {
    views: { park: { type: 'graph', label: 'platforms, and bridges with their lengths' } },
    *steps({ n, bridges }) {
      const draw = (say, paths = {}, vars = {}) => ({ say, vars, park: { ...picture(n, bridges), paths } })
      yield draw('Five platforms and seven bridges that could be hung. Four bridges are enough to connect them all.')
      yield draw('These four are the shortest choice. But 6 and 16 are far apart.', { good: [[2, 4], [3, 4], [1, 2], [0, 1]] }, { difference: 10 })
      yield draw('The bridges with 14, 15, 16 and 18 are close together, but nobody reaches platform 4.', { bad: [[2, 3], [1, 3], [0, 1], [0, 2]] })
      yield draw('With 9, 12, 14 and 16 all platforms are connected. Only the longest and the shortest count: 16 − 9 = 7.', { good: [[3, 4], [1, 2], [2, 3], [0, 1]] }, { difference: 7 })
      yield draw('With 15 in place of 12 it is 7 again. Nothing does better, so the answer is 7.', { good: [[3, 4], [1, 3], [2, 3], [0, 1]] }, { difference: 7 })
    },
  },
  hidden: [
    { name: 'One platform', in: { n: 1, bridges: [] }, breaks: 'Returning -1. One platform is connected with no bridge at all, so the difference is 0.' },
    { name: 'Two platforms, three drafts', in: { n: 2, bridges: [[0, 1, 7], [0, 1, 3], [1, 0, 9]] }, breaks: 'Comparing bridges that are not both needed. One bridge is enough, and its difference to itself is 0.' },
    { name: 'A platform without a bridge', in: { n: 4, bridges: [[0, 1, 5], [1, 2, 5], [2, 0, 5]] }, breaks: 'Counting bridges in place of platforms. There are three, but platform 3 has none of them.', catches: ['Takes the n − 1 lengths that are closest together'] },
    { name: 'The short one is a trap', in: { n: 4, bridges: [[0, 1, 2], [1, 2, 30], [2, 3, 33], [0, 1, 31]] }, breaks: 'Keeping the shortest bridge because it came first. With 30, 31 and 33 the difference is 3, with 2 it is 31.', catches: ['Takes the network with the shortest bridges'] },
    { name: 'The long one is a trap', in: { n: 4, bridges: [[0, 1, 40], [1, 2, 7], [2, 3, 9], [1, 0, 8]] }, breaks: 'Keeping the longest bridges. They end with a difference of 33, and 7, 8 and 9 do with 2.', catches: ['Takes the network with the longest bridges'] },
    { name: 'A ring in the middle', in: { n: 5, bridges: [[0, 1, 10], [1, 2, 11], [2, 3, 12], [3, 1, 13], [3, 4, 14]] }, breaks: 'Asking for four lengths in a row. Platform 0 needs the 10 and platform 4 the 14, and between them one bridge stays out.', catches: ['Takes the n − 1 lengths that are closest together', 'Allows no gap in the sorted lengths'] },
    { name: 'Not the shortest of all', in: { n: 5, bridges: [[0, 1, 3], [1, 2, 6], [2, 3, 7], [3, 1, 8], [3, 4, 9]] }, breaks: 'Throwing out the 3 as soon as a ring closes. It is not on the ring, and platform 0 needs it: 9 − 3 = 6.', catches: ['Throws out the shortest bridge of all'] },
    { name: 'All alike', in: { n: 4, bridges: [[0, 1, 6], [1, 2, 6], [2, 0, 6], [2, 3, 6], [3, 1, 6]] }, breaks: 'Going wrong with equal lengths. Any tree will do, and its difference is 0.' },
    { name: 'Two groups, joined late', in: { n: 6, bridges: [[0, 1, 4], [1, 2, 5], [3, 4, 4], [4, 5, 5], [0, 2, 21], [2, 1, 22], [3, 5, 23], [5, 4, 24], [2, 3, 25]] }, breaks: 'Measuring too early. Inside the groups all lengths are close, but only the 25 joins them, and then the long drafts are better: 25 − 21 = 4.', catches: ['Takes the network with the shortest bridges'] },
    { name: 'Sixty platforms', size: 400, make: (r, m) => park(r, Math.min(60, Math.max(3, m >> 2)), m, () => r.int(1, 5000)), breaks: 'Being right only in small parks. The best shortest bridge lies somewhere in the middle of the list.' },
    { name: 'Largest size, by chance', size: 40000, make: 'random', breaks: 'Sorting again for each start, or copying the whole list.', near: ['every-start'] },
    { name: 'Largest size, one lonely platform', size: 40000, make: (r, m) => park(r, 150, m, (i) => 20 * i + 1, true), breaks: 'Beginning anew with each bridge as the shortest. Platform 149 has only the longest bridge, so each time the whole list is looked through.', catches: ['every-start'] },
    { name: 'Largest size, round and round', size: 40000, make: 'worst', breaks: 'A ring that leads through all platforms, 39,851 times in a row. Calling a function inside itself goes 150 deep here, and the slow way takes long chains.', catches: ['every-start'] },
  ],
  random(r, n) {
    if (n) return park(r, Math.min(150, Math.max(3, n >> 3)), n, () => r.int(1, 1000000000))
    const size = r.int(2, 5), most = r.pick([4, 9, 30]), alike = ([a, b], [x, y]) => a + b === x + y && a * b === x * y
    return { n: size, bridges: r.list(r.int(size - 1, 9), (i) => { const a = i && i < size ? i : r.int(0, size - 1); return [a, (a + r.int(1, size - 1)) % size, r.int(1, most)] }).filter((x, i, all) => all.slice(0, i).filter((y) => alike(x, y)).length < 2) }
  },
  worst(m) {
    const n = Math.min(150, Math.max(4, m >> 2)), inner = n - 1
    return { n, bridges: range(0, m).map((i) => (i < m - 1 ? [(i + 1) % inner, i % inner, i + 1] : [0, inner, 1000000000])).reverse() }
  },

  approaches: [
    {
      id: 'every-start',
      name: 'Each bridge once as the shortest',
      time: 'O(m²)', space: 'O(n + m)',
      cost: 'There are m starts, and each may look through the rest of the list. For 40,000 bridges that is up to 800 million looks. Finding the group of a platform takes only a few steps, so it hardly counts.',
      idea: [
        'Sort the bridges by length. Decide which one is the shortest, and forget all that are shorter. Now the longest one should be as short as possible.',
        'So go on from there, from short to long, and take each bridge that joins two groups. As soon as all platforms are in one group, the bridge just taken is the longest. Note the difference, and begin again with the next bridge as the shortest.',
      ],
      right: 'The best choice has some shortest bridge, and that one gets its turn. For this start no choice can connect all platforms with a smaller longest bridge, because even all bridges up to there together leave two groups apart. So the difference for this start is the smallest there is.',
      use: 'For a few thousand bridges. It needs only sorting and groups, and nothing has to be taken out again.',
      views: { park: { type: 'graph', label: 'platforms, and bridges with their lengths' }, lengths: { type: 'row', label: 'all lengths, sorted' } },
      *steps({ n, bridges }) {
        const list = sorted(bridges), cells = list.map((x) => x[2])
        let best = Infinity
        const draw = (at, say, paths = {}, tone = {}, vars = {}) => ({ at, say, vars: { ...vars, ...(best < Infinity ? { best } : {}) }, park: { ...picture(n, bridges), paths }, lengths: { cells, tone } })
        if (n === 1) { yield draw('one', 'One platform needs no bridge, so the difference is 0.'); return 0 }
        yield draw('sort', list.length ? 'The bridges are sorted by length. Each of them gets a turn as the shortest one.' : 'There is no bridge, and more than one platform.')
        for (let first = 0; first < list.length; first++) {
          const chosen = grow(n, list.slice(first)), places = chosen.map((x) => list.indexOf(x)), whole = chosen.length === n - 1, last = chosen.at(-1), gap = last[2] - list[first][2], better = whole && gap < best
          if (better) best = gap
          yield draw(['first', ...(whole ? ['join', ...(better ? ['best'] : [])] : ['stop'])], whole ? `From ${list[first][2]} on: ${chosen.map((x) => x[2]).join(', ')} connect all. ${last[2]} − ${list[first][2]} = ${gap}${better ? '' : ', which is not better'}.` : `From ${list[first][2]} on, all bridges together leave a platform alone. Later starts have even fewer, so stop.`, whole ? { good: ends(chosen) } : { bad: ends(chosen) }, { [whole ? 'good' : 'bad']: places, gone: range(0, first) }, { first })
          if (!whole) break
        }
        yield draw('end', best < Infinity ? `The smallest difference of all starts is ${best}.` : 'No start connects all platforms, so the answer is -1.')
        return best < Infinity ? best : -1
      },
      code: {
        python: `
def smallest_difference(n, bridges):
    if n == 1:
        return 0                                     #@ one
    bridges = sorted(bridges, key=lambda x: x[2])    #@ sort
    best = float("inf")

    for first in range(len(bridges)):                #@ first
        group = list(range(n))

        def find(v):
            while group[v] != v:
                group[v] = group[group[v]]
                v = group[v]
            return v

        pieces = n
        for i in range(first, len(bridges)):         #@ first
            a, b = find(bridges[i][0]), find(bridges[i][1])
            if a == b:
                continue
            group[a] = b                             #@ join
            pieces -= 1                              #@ join
            if pieces == 1:
                best = min(best, bridges[i][2] - bridges[first][2])    #@ best
                break
        if pieces > 1:
            break                                    #@ stop
    return best if best < float("inf") else -1       #@ end
`,
        js: `
function smallestDifference(n, bridges) {
  if (n === 1) return 0;                             //@ one
  bridges = [...bridges].sort((x, y) => x[2] - y[2]);          //@ sort
  let best = Infinity;

  for (let first = 0; first < bridges.length; first++) {       //@ first
    const group = Array.from({ length: n }, (_, v) => v);
    const find = (v) => {
      while (group[v] !== v) v = group[v] = group[group[v]];
      return v;
    };

    let pieces = n;
    for (let i = first; i < bridges.length; i++) {   //@ first
      const a = find(bridges[i][0]), b = find(bridges[i][1]);
      if (a === b) continue;
      group[a] = b;                                  //@ join
      pieces--;                                      //@ join
      if (pieces === 1) {
        best = Math.min(best, bridges[i][2] - bridges[first][2]);      //@ best
        break;
      }
    }
    if (pieces > 1) break;                           //@ stop
  }
  return best < Infinity ? best : -1;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] group, int v) {
    while (group[v] != v) v = group[v] = group[group[v]];
    return v;
  }

  static int smallestDifference(int n, int[][] bridges) {
    if (n == 1) return 0;                            //@ one
    int[][] list = bridges.clone();
    Arrays.sort(list, (x, y) -> Integer.compare(x[2], y[2]));  //@ sort
    int best = Integer.MAX_VALUE;

    for (int first = 0; first < list.length; first++) {        //@ first
      int[] group = new int[n];
      for (int v = 0; v < n; v++) group[v] = v;

      int pieces = n;
      for (int i = first; i < list.length; i++) {    //@ first
        int a = find(group, list[i][0]), b = find(group, list[i][1]);
        if (a == b) continue;
        group[a] = b;                                //@ join
        pieces--;                                    //@ join
        if (pieces == 1) {
          best = Math.min(best, list[i][2] - list[first][2]);  //@ best
          break;
        }
      }
      if (pieces > 1) break;                         //@ stop
    }
    return best < Integer.MAX_VALUE ? best : -1;     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int find(vector<int>& group, int v) {
  while (group[v] != v) v = group[v] = group[group[v]];
  return v;
}

int smallestDifference(int n, vector<vector<int>> bridges) {
  if (n == 1) return 0;                              //@ one
  sort(bridges.begin(), bridges.end(),               //@ sort
       [](const auto& x, const auto& y) { return x[2] < y[2]; });
  int best = INT_MAX, m = bridges.size();

  for (int first = 0; first < m; first++) {          //@ first
    vector<int> group(n);
    for (int v = 0; v < n; v++) group[v] = v;

    int pieces = n;
    for (int i = first; i < m; i++) {                //@ first
      int a = find(group, bridges[i][0]), b = find(group, bridges[i][1]);
      if (a == b) continue;
      group[a] = b;                                  //@ join
      pieces--;                                      //@ join
      if (pieces == 1) {
        best = min(best, bridges[i][2] - bridges[first][2]);   //@ best
        break;
      }
    }
    if (pieces > 1) break;                           //@ stop
  }
  return best < INT_MAX ? best : -1;                 //@ end
}
`,
      },
    },
    {
      id: 'rings',
      name: 'The shortest of each ring goes',
      time: 'O(m · (n + log m))', space: 'O(n + m)', growth: false,
      cost: 'After sorting, each of the 40,000 bridges walks at most a few times over the 149 bridges that are kept. That makes some 10 million steps.',
      idea: [
        'Do not begin anew. Go once through the bridges from short to long and keep **every** new one. If it connects two platforms that are connected already, it closes a ring, and a ring has one bridge too many. Throw out its shortest one.',
        'Whenever all platforms are connected, the newest bridge is the longest, and the shortest is the first in the sorted list that is still kept. This place only moves forward, like the left end of a window.',
        'To find rings quickly, store for each platform the next one towards a top, and the bridge there. To connect `a` and `b`, turn the chain above `a` round, so that `a` is the top. If the walk up from `b` ends at `a`, it has just passed the whole ring. Cut it at the shortest bridge, make `b` a top as well and hang `b` below `a`.',
      ],
      right: [
        'Think of all bridges up to the newest one. Among them, the kept ones are the longest that connect what can be connected. A bridge goes only when a ring of longer ones leads round it, and then no choice needs it any more: put one of the longer ones in its place, and the difference does not grow.',
        'So no other choice with the same longest bridge has a longer shortest one. The best choice has some longest bridge, and right after that one was added the answer is measured.',
      ],
      use: 'When there are many more roads than places. It also works while roads keep coming in from short to long, and the difference is known at any time.',
      views: { park: { type: 'graph', label: 'platforms, and bridges with their lengths' }, lengths: { type: 'row', label: 'all lengths, sorted' } },
      *steps({ n, bridges }) {
        const list = sorted(bridges), cells = list.map((x) => x[2]), out = range(0, list.length).map(() => false)
        let best = Infinity, low = 0, kept = []
        const draw = (at, say, paths = {}, tone = {}, vars = {}) => ({ at, say, vars: { ...vars, ...(best < Infinity ? { best } : {}) }, park: { ...picture(n, bridges), paths }, lengths: { cells, tone } })
        if (n === 1) { yield draw('one', 'One platform needs no bridge, so the difference is 0.'); return 0 }
        yield draw('sort', list.length ? 'The bridges are sorted by length. Each one is kept at first, whatever it connects.' : 'There is no bridge, and more than one platform.')
        for (const [i, [a, b, length]] of list.entries()) {
          // The way between a and b over kept bridges
          const from = Array(n).fill(null), todo = [b], way = []
          from[b] = -1
          for (const v of todo) for (const k of kept) { const [x, y] = list[k]; if (x === v || y === v) { const w = x + y - v; if (from[w] === null) { from[w] = k; todo.push(w) } } }
          if (from[a] !== null) for (let v = a; v !== b;) { const k = from[v]; way.push(k); v = list[k][0] + list[k][1] - v }
          const gone = way.length ? Math.min(...way) : -1
          if (gone >= 0) { out[gone] = true; kept = kept.filter((k) => k !== gone) }
          const rest = kept.filter((k) => !way.includes(k))
          kept.push(i)
          while (out[low]) low++
          const whole = kept.length === n - 1, gap = length - list[low][2], better = whole && gap < best
          if (better) best = gap
          const first = gone >= 0 ? `${a}-${b} with ${length} closes a ring. Its shortest bridge, ${list[gone][2]}, goes.` : `${a}-${b} with ${length} connects two groups.`
          const then = whole ? ` All are connected: ${length} − ${list[low][2]} = ${gap}${better ? '' : ', not better'}.` : gone >= 0 ? ' Some platforms are still apart.' : ''
          yield draw([gone >= 0 ? 'cut' : 'join', 'keep', 'low', ...(better ? ['best'] : [])], first + then, { now: [[a, b]], bad: gone >= 0 ? ends([list[gone]]) : [], pair: ends(way.filter((k) => k !== gone).map((k) => list[k])), good: ends(rest.map((k) => list[k])) }, { now: [i], good: kept.filter((k) => k !== i && !way.includes(k)), pair: way.filter((k) => k !== gone), bad: gone >= 0 ? [gone] : [], gone: range(0, i).filter((k) => out[k] && k !== gone) }, { low, length })
        }
        yield draw('end', best < Infinity ? `The last bridge is done. The smallest difference on the way was ${best}.` : 'The platforms were never all connected, so the answer is -1.')
        return best < Infinity ? best : -1
      },
      code: {
        python: `
def smallest_difference(n, bridges):
    if n == 1:
        return 0                                     #@ one
    bridges = sorted(bridges, key=lambda x: x[2])    #@ sort
    up, by = [-1] * n, [-1] * n      # the next platform towards the top, and the bridge there

    def make_top(v):
        above, bridge = -1, -1
        while v != -1:
            up[v], by[v], above, bridge, v = above, bridge, v, by[v], up[v]

    kept = [False] * len(bridges)
    pieces, low, best = n, 0, float("inf")
    for i, (a, b, length) in enumerate(bridges):
        make_top(a)
        v = short = b
        while up[v] != -1:
            if by[v] < by[short]:
                short = v
            v = up[v]
        if v == a:
            kept[by[short]] = False                  #@ cut
            up[short] = -1                           #@ cut
        else:
            pieces -= 1                              #@ join
        make_top(b)
        up[b], by[b] = a, i                          #@ keep
        kept[i] = True                               #@ keep

        while not kept[low]:                         #@ low
            low += 1
        if pieces == 1:
            best = min(best, length - bridges[low][2])         #@ best
    return best if best < float("inf") else -1       #@ end
`,
        js: `
function smallestDifference(n, bridges) {
  if (n === 1) return 0;                             //@ one
  bridges = [...bridges].sort((x, y) => x[2] - y[2]);          //@ sort
  // The next platform towards the top, and the bridge there
  const up = Array(n).fill(-1), by = Array(n).fill(-1);

  function makeTop(v) {
    let above = -1, bridge = -1;
    while (v !== -1) {
      const next = up[v], old = by[v];
      up[v] = above;
      by[v] = bridge;
      above = v;
      bridge = old;
      v = next;
    }
  }

  const kept = Array(bridges.length).fill(false);
  let pieces = n, low = 0, best = Infinity;
  for (let i = 0; i < bridges.length; i++) {
    const [a, b, length] = bridges[i];
    makeTop(a);
    let v = b, short = b;
    while (up[v] !== -1) {
      if (by[v] < by[short]) short = v;
      v = up[v];
    }
    if (v === a) {
      kept[by[short]] = false;                       //@ cut
      up[short] = -1;                                //@ cut
    } else {
      pieces--;                                      //@ join
    }
    makeTop(b);
    up[b] = a;                                       //@ keep
    by[b] = i;                                       //@ keep
    kept[i] = true;                                  //@ keep

    while (!kept[low]) low++;                        //@ low
    if (pieces === 1) {
      best = Math.min(best, length - bridges[low][2]);         //@ best
    }
  }
  return best < Infinity ? best : -1;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] up, by;  // the next platform towards the top, and the bridge there

  static void makeTop(int v) {
    int above = -1, bridge = -1;
    while (v != -1) {
      int next = up[v], old = by[v];
      up[v] = above;
      by[v] = bridge;
      above = v;
      bridge = old;
      v = next;
    }
  }

  static int smallestDifference(int n, int[][] bridges) {
    if (n == 1) return 0;                            //@ one
    int[][] list = bridges.clone();
    Arrays.sort(list, (x, y) -> Integer.compare(x[2], y[2]));  //@ sort
    up = new int[n];
    by = new int[n];
    Arrays.fill(up, -1);
    Arrays.fill(by, -1);

    boolean[] kept = new boolean[list.length];
    int pieces = n, low = 0, best = Integer.MAX_VALUE;
    for (int i = 0; i < list.length; i++) {
      int a = list[i][0], b = list[i][1];
      makeTop(a);
      int v = b, shortest = b;
      while (up[v] != -1) {
        if (by[v] < by[shortest]) shortest = v;
        v = up[v];
      }
      if (v == a) {
        kept[by[shortest]] = false;                  //@ cut
        up[shortest] = -1;                           //@ cut
      } else {
        pieces--;                                    //@ join
      }
      makeTop(b);
      up[b] = a;                                     //@ keep
      by[b] = i;                                     //@ keep
      kept[i] = true;                                //@ keep

      while (!kept[low]) low++;                      //@ low
      if (pieces == 1) {
        best = Math.min(best, list[i][2] - list[low][2]);      //@ best
      }
    }
    return best < Integer.MAX_VALUE ? best : -1;     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> up, by;  // the next platform towards the top, and the bridge there

void makeTop(int v) {
  int above = -1, bridge = -1;
  while (v != -1) {
    int next = up[v], old = by[v];
    up[v] = above;
    by[v] = bridge;
    above = v;
    bridge = old;
    v = next;
  }
}

int smallestDifference(int n, vector<vector<int>> bridges) {
  if (n == 1) return 0;                              //@ one
  sort(bridges.begin(), bridges.end(),               //@ sort
       [](const auto& x, const auto& y) { return x[2] < y[2]; });
  up.assign(n, -1);
  by.assign(n, -1);

  vector<bool> kept(bridges.size(), false);
  int pieces = n, low = 0, best = INT_MAX;
  for (int i = 0; i < (int)bridges.size(); i++) {
    int a = bridges[i][0], b = bridges[i][1];
    makeTop(a);
    int v = b, shortest = b;
    while (up[v] != -1) {
      if (by[v] < by[shortest]) shortest = v;
      v = up[v];
    }
    if (v == a) {
      kept[by[shortest]] = false;                    //@ cut
      up[shortest] = -1;                             //@ cut
    } else {
      pieces--;                                      //@ join
    }
    makeTop(b);
    up[b] = a;                                       //@ keep
    by[b] = i;                                       //@ keep
    kept[i] = true;                                  //@ keep

    while (!kept[low]) low++;                        //@ low
    if (pieces == 1) {
      best = min(best, bridges[i][2] - bridges[low][2]);       //@ best
    }
  }
  return best < INT_MAX ? best : -1;                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes the network with the shortest bridges', js: changed({ firsts: 'Math.min(1, m)' }) },
    { name: 'Takes the network with the longest bridges', js: changed({ firsts: 'Math.min(1, m)', order: 'y[2] - x[2]', gap: 'list[first][2] - list[i][2]' }) },
    { name: 'Takes the n − 1 lengths that are closest together', js: `
function smallestDifference(n, bridges) {
  const lengths = bridges.map((x) => x[2]).sort((x, y) => x - y);
  let best = n === 1 ? 0 : Infinity;
  for (let i = 0; n > 1 && i + n - 2 < lengths.length; i++) best = Math.min(best, lengths[i + n - 2] - lengths[i]);
  return best < Infinity ? best : -1;
}
` },
    { name: 'Allows no gap in the sorted lengths', js: changed({ until: 'Math.min(m, first + n - 1)' }) },
    { name: 'Throws out the shortest bridge of all', js: `
function smallestDifference(n, bridges) {
  if (n === 1) return 0;
  let kept = [], best = Infinity;
  for (const bridge of [...bridges].sort((x, y) => x[2] - y[2])) {
    const group = Array.from({ length: n }, (_, v) => v), find = (v) => { while (group[v] !== v) v = group[v]; return v; };
    for (const [a, b] of kept) group[find(a)] = find(b);
    if (find(bridge[0]) === find(bridge[1])) kept.shift();
    kept.push(bridge);
    if (kept.length === n - 1) best = Math.min(best, bridge[2] - kept[0][2]);
  }
  return best < Infinity ? best : -1;
}
` },
  ],
  mistakes: [
    { title: 'Taking the cheapest network', text: 'The network with the smallest sum also has the smallest longest bridge. But its shortest one is often much too short. Here 2 and 30 make a difference of 28, while 29 and 30 make 1.', wrong: 'Takes the network with the shortest bridges', shows: { n: 3, bridges: [[0, 1, 2], [0, 1, 29], [1, 2, 30]] } },
    { title: 'Looking at the lengths alone', text: 'Two lengths that are close together help only if their bridges connect something new. The bridges with 10 and 11 join the same two platforms.', wrong: 'Takes the n − 1 lengths that are closest together', shows: { n: 3, bridges: [[0, 1, 10], [1, 0, 11], [1, 2, 15]] } },
    { title: 'Throwing out a bridge that is not on the ring', text: 'The shortest bridge of all may be the only one that leads to some platform. Only a bridge **on** the ring can go without anybody being cut off.', wrong: 'Throws out the shortest bridge of all', shows: { n: 4, bridges: [[3, 0, 1], [0, 1, 5], [1, 2, 6], [2, 0, 7]] } },
  ],
  questions: [
    { q: 'Could more than n − 1 bridges be better?', a: 'No. Each further bridge can only make the longest longer or the shortest shorter. Take any bridge of a ring away, and the difference stays or gets smaller.' },
    { q: 'Is there a shorter program without turning chains round?', a: 'Yes. Keep the chosen bridges in a list. For each new one go through the list from long to short, build the groups anew and drop the one that joins nothing. That is a few lines, but it does about ten times the work, which Python feels.' },
    { q: 'Why is the bridge number compared, and not the length?', a: 'The bridges are sorted, so a smaller number never means a longer bridge. With equal lengths it does not matter which one goes, because the difference is the same.' },
    { q: 'What if the network had thousands of platforms?', a: 'Then the walk over the ring takes too long. A tree that can be cut and joined in O(log n), a link-cut tree, finds the shortest bridge of a ring without walking along it. The idea stays the same.' },
  ],
  related: ['cheapest-network-that-connects-all', 'second-cheapest-network', 'roads-that-must-may-or-never-belong-to-it', 'k-candles-of-nearly-the-same-length'],
}
