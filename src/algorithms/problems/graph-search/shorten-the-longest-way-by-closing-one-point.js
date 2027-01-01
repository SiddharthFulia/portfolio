const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const FIRST = [[5, 1], [3, 5], [1, 6], [0, 4], [3, 0], [2, 4], [0, 1], [1, 2], [6, 4]]
const PLACES = [[1.1, 1.9], [2.2, 0.7], [3.3, 1.1], [0, 1], [4.4, 1.9], [1.1, 0.1], [3.3, 0.1]]
const spots = (n, slopes) => (n === 7 && String(slopes) === String(FIRST) ? { pos: PLACES } : {})
// An order in which every slope leads on. Shorter than n if the slopes make a circle.
function inOrder(n, slopes) {
  const near = range(0, n).map(() => []), into = range(0, n).map(() => [])
  for (const [a, b] of slopes) { near[a].push(b); into[b].push(a) }
  const missing = into.map((xs) => xs.length), order = range(0, n).filter((x) => !missing[x])
  for (const x of order) for (const y of near[x]) if (--missing[y] === 0) order.push(y)
  return { near, into, order }
}
function study(n, slopes) {
  const { near, into, order } = inOrder(n, slopes), before = Array(n).fill(0), after = Array(n).fill(0), place = Array(n).fill(0)
  order.forEach((x, k) => { place[x] = k; for (const y of near[x]) before[y] = Math.max(before[y], before[x] + 1) })
  for (const x of [...order].reverse()) for (const y of near[x]) after[x] = Math.max(after[x], after[y] + 1)
  return { near, into, order, before, after, place }
}
// A longest run without the hut `closed`, as a list of huts
function runWithout(n, slopes, closed) {
  const { near, after } = study(n, slopes.filter(([a, b]) => a !== closed && b !== closed)), huts = range(0, n).filter((x) => x !== closed)
  if (!huts.length) return []
  const run = [huts.reduce((a, x) => (after[x] > after[a] ? x : a), huts[0])]
  while (after[run.at(-1)] > 0) run.push(near[run.at(-1)].find((y) => after[y] === after[run.at(-1)] - 1))
  return run
}
// Gives the huts other numbers and mixes the slopes, so that no order can be read off
const mixed = (r, n, slopes) => { const name = r.shuffle(range(0, n)); return { n, slopes: r.shuffle(slopes).map(([a, b]) => [name[a], name[b]]) } }
// A line with a slope past every hut but one. The huts are numbered from the valley up.
const narrow = (n) => Math.max(1, Math.min(n - 2, Math.floor(n * 0.6)))

const STUDY = `
function closeOneHut(n, slopes) {
  const near = Array.from({ length: n }, () => []), into = Array.from({ length: n }, () => []), missing = new Int32Array(n), order = [];
  for (const [a, b] of slopes) { near[a].push(b); into[b].push(a); missing[b]++; }
  for (let x = 0; x < n; x++) if (missing[x] === 0) order.push(x);
  for (const x of order) for (const y of near[x]) if (--missing[y] === 0) order.push(y);
  const before = new Int32Array(n), after = new Int32Array(n), many = new Int32Array(n + 1);
  for (const x of order) for (const y of near[x]) before[y] = Math.max(before[y], before[x] + 1);
  for (let k = n - 1; k >= 0; k--) for (const y of near[order[k]]) after[order[k]] = Math.max(after[order[k]], after[y] + 1);
  let top = 0, best = n + 1, hut = -1;
  const put = (v) => { PUT; if (v > top) top = v; }, out = (v) => { OUT; };
  let on = order[0];
  for (const x of order) if (after[x] > after[on]) on = x;
  const run = new Set([on]);
  while (after[on] > 0) { on = near[on].find((y) => after[y] === after[on] - 1); run.add(on); }
  const middle = [...run][run.size >> 1];
  if (BEHIND) for (const v of after) put(v);
  for (const x of order) {
    if (BEHIND) out(after[x]);
    for (const y of into[x]) out(before[y] + 1 + after[x]);
    while (top > 0 && many[top] <= 0) top--;
    if (ONLY && (top < best || (TIE && top === best && x < hut))) { best = top; hut = x; }
    if (FRONT) put(before[x]);
    for (const y of near[x]) put(before[x] + 1 + after[y]);
  }
  return [hut, best];
}
`
// The best way with one line changed, for the wrong answers
const changed = ({ put = 'many[v]++', out = 'many[v]--', behind = 'true', front = 'true', tie = 'true', only = 'true' }) => STUDY.replace('PUT', put).replace('OUT', out).replaceAll('BEHIND', behind).replace('FRONT', front).replace('TIE', tie).replace('ONLY', only)

export default {
  rank: 15026,
  title: 'Shorten the longest way by closing one point',
  known: ['longest path in a DAG', 'topological order with a sweep'],
  also: ['remove one vertex to minimise the longest path', 'DAG longest path after deleting a node'],
  level: 'very hard',
  sections: ['heaps', 'range-queries'],
  parts: { 'graph-search': 'paths-in-a-dag' },
  tags: ['topological order', 'dynamic programming', 'heap', 'graph', 'union-find'],
  topics: ['graph-traversal', 'heaps', 'dsu'],
  about: 'A ski area closes one hut so that the longest run through its slopes gets as short as possible. Which hut should it be?',

  task: [
    'A ski area has `n` huts, numbered from 0 to `n - 1`. Each entry `[a, b]` in `slopes` is a slope that leads down from hut `a` to hut `b`. It always goes downhill, so nobody can come back to a hut by slopes. A **run** goes from hut to hut, begins and ends at any hut, and is as long as the number of its slopes.',
    'For safety the longest run shall become shorter. One hut is closed, together with all slopes that begin or end there. Choose it in such a way that the longest run that is left is as short as possible.',
    'Return `[hut, length]`: the hut to close, and the length of the longest run without it. If several huts are equally good, take the one with the smallest number. A hut without any slope counts as a run of length 0, and if no hut is left, the length is 0 too.',
  ],
  call: {
    name: 'closeOneHut',
    takes: {
      n: { type: 'int', label: 'Huts', min: 1, max: 50000, most: 8 },
      slopes: { type: 'int[][]', label: 'Slopes, from hut, to hut', min: 0, max: 49999, least: 0, upTo: 100000, most: 11 },
    },
    gives: 'int[]',
    valid({ n, slopes }) {
      if (slopes.some((q) => q.length !== 2)) return 'Each slope needs two huts, such as [0, 3].'
      const far = slopes.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no hut ${far}. With ${some(n, 'hut')} the last one is ${n - 1}.`
      if (new Set(slopes.map(([a, b]) => a * n + b)).size < slopes.length) return 'Each slope may be there only once.'
      if (inOrder(n, slopes).order.length < n) return 'These slopes lead round in a circle. That cannot be, as all of them go downhill.'
    },
  },
  examples: [
    { in: { n: 7, slopes: FIRST }, out: [1, 2], why: 'The longest runs have 4 slopes, such as 3, 5, 1, 6, 4, and all of them pass hut 1. Without it 3, 0, 4 is the longest, with 2 slopes.' },
    { in: { n: 6, slopes: [[4, 2], [2, 5], [1, 3], [3, 0]] }, out: [0, 2], why: 'Two runs with 2 slopes each have no hut in common. Whichever hut is closed, one of them stays. So all are equally good, and 0 is the smallest.' },
    { in: { n: 5, slopes: [[2, 4], [4, 1], [1, 3], [3, 0]] }, out: [1, 1], why: 'One run of 4 slopes. If the hut in its middle is closed, 2, 4 and 3, 0 are left, with 1 slope each.' },
  ],
  limits: [
    { is: '1 to 50,000 huts', met: ({ n }) => n === 50000, so: 'Finding the longest run anew for each closed hut would be 50,000 searches through the whole area.' },
    { is: '0 to 100,000 slopes', met: ({ slopes }) => slopes.length > 90000 },
    { is: 'No slope is there twice, and the slopes never lead round in a circle', so: 'So there is always a hut where no slope arrives, and one where none begins.' },
  ],
  hints: [
    'How do you find the longest run when no hut is closed? Put the huts in an order in which every slope leads on, and go through them once.',
    'Note two numbers for each hut: the longest run that ends there, and the longest that begins there. How long is the longest run over one certain slope?',
    'Draw a line between the huts in front of the closed one and those behind it. Each run that is left lies wholly in front, wholly behind, or crosses the line over exactly one slope. What changes when the line moves on by one hut?',
  ],
  asks: {
    views: { area: { type: 'graph', directed: true, label: 'an arrow: a slope that leads down' } },
    *steps({ n, slopes }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, area: { nodes: range(0, n), edges: slopes, pos: PLACES, tone, paths } })
      const shut = (x) => slopes.filter((s) => s.includes(x))
      yield draw('Seven huts and nine slopes. Each slope can be used in one direction only.')
      yield draw('The longest run has 4 slopes. 3, 5, 1, 6, 4 is one of several that are equally long.', { now: [3, 5, 1, 6, 4] }, { now: [[3, 5], [5, 1], [1, 6], [6, 4]] })
      yield draw('Close hut 5? Then 3, 0, 1, 6, 4 is left and has 4 slopes as well. That helps nothing.', { gone: [5], bad: [3, 0, 1, 6, 4] }, { gone: shut(5), bad: [[3, 0], [0, 1], [1, 6], [6, 4]] })
      yield draw('Close hut 3, where they begin? Then there are still 3 slopes from 5 to 4.', { gone: [3], bad: [5, 1, 6, 4] }, { gone: shut(3), bad: [[5, 1], [1, 6], [6, 4]] })
      yield draw('Close hut 1. Now the longest run is 3, 0, 4, with 2 slopes. No hut does better, so the answer is [1, 2].', { gone: [1], good: [3, 0, 4] }, { gone: shut(1), good: [[3, 0], [0, 4]] })
    },
  },
  hidden: [
    { name: 'One hut', in: { n: 1, slopes: [] }, breaks: 'Asking for the longest run when nothing is left. After closing the only hut the length is 0.' },
    { name: 'No slope at all', in: { n: 4, slopes: [] }, breaks: 'Searching for a slope to begin with. Every hut is as good as the others, so it is 0.' },
    { name: 'A single slope', in: { n: 3, slopes: [[2, 1]] }, breaks: 'Choosing among equal huts by their place in the order. 1 and 2 are equally good, and 1 is smaller, although 2 comes first.', catches: ['Takes the first of equal huts in the order'] },
    { name: 'Two lines without a common hut', in: { n: 7, slopes: [[1, 2], [2, 3], [4, 5], [5, 6]] }, breaks: 'Looking only at the huts of a longest run. Nothing helps here, and hut 0, which has no slope, is the smallest.', catches: ['Tries only the huts of one longest run'] },
    { name: 'Three slopes side by side', in: { n: 6, slopes: [[2, 5], [4, 1], [3, 0]] }, breaks: 'Trying only the huts of the longest run that was found first. All three are equally long, and hut 0 lies on another one.', catches: ['Tries only the huts of one longest run', 'Takes the first of equal huts in the order'] },
    { name: 'The long part lies in front', in: { n: 6, slopes: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5]] }, breaks: 'Looking only at slopes that lead past the closed hut. If hut 4 is closed, the run from 0 to 3 lies wholly in front of it.', catches: ['Forgets runs that end in front'] },
    { name: 'The long part lies behind', in: { n: 6, slopes: [[5, 0], [0, 4], [4, 3], [3, 2], [1, 3]] }, breaks: 'Forgetting runs that begin only after the closed hut. Without 5 there are still 3 slopes from 0 to 2.', catches: ['Forgets runs that begin behind'] },
    { name: 'A slope past the middle', in: { n: 6, slopes: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 4], [4, 5]] }, breaks: 'Closing the hut in the middle of a longest run. A slope leads from 2 past hut 3 to 4.', catches: ['Closes the middle of a longest run'] },
    { name: 'Equal runs over two slopes', in: { n: 6, slopes: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [0, 5], [5, 3]] }, breaks: 'Noting each length only once. Three runs have the same length, and when one is taken out, the others have to stay.', catches: ['Keeps equal lengths only once'] },
    { name: 'The numbers are no order', in: { n: 5, slopes: [[4, 0], [0, 3], [3, 1], [1, 2]] }, breaks: 'Going through the huts by their numbers. The slopes lead from 4 over 0 and 3 to 1 and 2.' },
    { name: 'A short way round is left', in: { n: 7, slopes: [[6, 2], [2, 5], [5, 1], [1, 4], [6, 3], [3, 0], [0, 4]] }, breaks: 'Measuring only the pieces of the old longest run. Without 5 these have 1 slope each, but the way round over 3 and 0 still has 3.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Finding the longest run anew for each hut. That is 50,000 times 150,000 steps.', catches: ['every-hut'] },
    { name: 'Largest size, one narrow place', size: 50000, make: (r, n) => { const k = narrow(n), slopes = range(0, n - 1).map((i) => [n - 1 - i, n - 2 - i]); for (let i = 0; i + 2 < n; i++) if (i !== k - 1) slopes.push([n - 1 - i, n - 3 - i]); return { n, slopes: r.shuffle(slopes) } }, want: ({ n }) => { const k = narrow(n); return [n - 1 - k, Math.max(k - 1, n - 2 - k)] }, breaks: 'A function that calls itself for each hut of a run. The longest one goes through all 50,000 huts.', catches: ['every-hut', 'Closes the middle of a longest run'] },
    { name: 'Largest size, many equal lines', size: 50000, make: (r, n) => { const long = Math.max(2, Math.floor(n / 20)); return mixed(r, n, range(0, n - 1).filter((i) => (i + 1) % long).map((i) => [i, i + 1])) }, want: ({ n }) => [0, Math.max(2, Math.floor(n / 20)) - 1], breaks: 'Taking out all runs of a length at once. Twenty lines have the same length, and no single hut shortens them all.', catches: ['every-hut', 'Tries only the huts of one longest run'] },
    { name: 'Largest size, wide layers', size: 50000, make: (r, n) => { const wide = Math.max(2, Math.floor(n / 50)), slopes = [], seen = new Set(); for (let i = 0; i < 9 * n && slopes.length < 2 * n; i++) { const a = r.int(0, n - wide - 1), b = Math.min(n - 1, a - (a % wide) + wide * r.pick([1, 1, 1, 2, 5]) + r.int(0, wide - 1)); if (b > a && !seen.has(a * n + b)) { seen.add(a * n + b); slopes.push([a, b]) } } return mixed(r, n, slopes) }, breaks: 'Searching the whole bag for its longest run each time. It holds well over 50,000 runs here.', catches: ['every-hut'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 7), slopes = [], seen = new Set()
    const add = (a, b) => { if (a < b && b < n && !seen.has(a * n + b)) { seen.add(a * n + b); slopes.push([a, b]) } }
    if (size) for (let i = 0; i < 9 * n && slopes.length < 2 * n; i++) { const a = r.int(0, n - 2); add(a, a + r.int(1, 40)) }
    else { const p = r.pick([0.25, 0.4, 0.5]); for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (slopes.length < 10 && r.chance(b === a + 1 ? 0.65 : p / (b - a))) add(a, b) }
    return mixed(r, n, slopes)
  },
  worst: (n) => ({ n, slopes: range(0, n - 1).flatMap((i) => [[i, i + 1], ...(i + 2 < n ? [[i, i + 2]] : [])]) }),

  approaches: [
    {
      id: 'every-hut',
      name: 'Close each hut once and measure',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'For each of the n huts all n huts and m slopes are gone through once. With 50,000 huts and 100,000 slopes that is 7.5 billion steps.',
      idea: [
        'First put the huts in an order in which every slope leads on: begin with those to which no slope leads, take them away, and go on with those that have become free.',
        'In this order the longest run is found in one go. When you come to a hut, the longest run that ends there is known already, and each slope passes it on, one longer.',
        'Do that once for each hut, and leave this hut out. Note the hut with the shortest result.',
      ],
      right: 'Each closing is tried, and the longest run is measured for it exactly. As the huts are tried by number and only a shorter result replaces the noted one, the smallest number wins among equals.',
      use: 'For areas with up to about a thousand huts, and to check the faster ways.',
      views: { area: { type: 'graph', directed: true, label: 'the longest run that is left' }, left: { type: 'row', label: 'its length without hut 0, 1, 2 …' } },
      *steps({ n, slopes }) {
        const { order } = inOrder(n, slopes), lengths = []
        let best = n, hut = -1
        const draw = (at, say, vars, tone = {}, paths = {}) => ({ at, say, vars, area: { nodes: range(0, n), edges: slopes, ...spots(n, slopes), tone, paths }, left: { cells: range(0, n).map((x) => lengths[x] ?? null), tone: hut >= 0 ? { good: [hut] } : {} } })
        yield draw('order', `An order in which every slope leads on: ${order.join(', ')}.`, {})
        for (let x = 0; x < n; x++) {
          const run = runWithout(n, slopes, x), longest = Math.max(0, run.length - 1), better = longest < best
          lengths.push(longest)
          if (better) { best = longest; hut = x }
          yield draw(['close', ...(better ? ['best'] : [])], `Without ${x}: ${longest ? `${run.join(', ')} has ${some(longest, 'slope')}` : 'no slope is left, so 0'}. ${better ? (x ? 'That is the best so far.' : 'Note this as the first result.') : longest === best ? `Not shorter than without ${hut}.` : 'That is longer.'}`, { closed: x, longest, best, hut }, { gone: [x], now: run }, { gone: slopes.filter((s) => s.includes(x)), now: run.slice(1).map((y, i) => [run[i], y]) })
        }
        yield draw('end', `Closing ${hut} is the best choice, with ${some(best, 'slope')} left. The answer is [${hut}, ${best}].`, { best, hut }, { gone: [hut] })
        return [hut, best]
      },
      code: {
        python: `
def close_one_hut(n, slopes):
    near, missing = [[] for _ in range(n)], [0] * n
    for a, b in slopes:
        near[a].append(b)
        missing[b] += 1
    order = [x for x in range(n) if missing[x] == 0]    #@ order
    for x in order:                              # the list grows while we go
        for y in near[x]:
            missing[y] -= 1
            if missing[y] == 0:
                order.append(y)

    best, hut = n, -1
    for closed in range(n):
        ends, longest = [0] * n, 0               #@ close
        for x in order:
            if x == closed:
                continue
            longest = max(longest, ends[x])
            for y in near[x]:
                ends[y] = max(ends[y], ends[x] + 1)
        if longest < best:
            best, hut = longest, closed          #@ best
    return [hut, best]                           #@ end
`,
        js: `
function closeOneHut(n, slopes) {
  const near = Array.from({ length: n }, () => []), missing = new Int32Array(n);
  for (const [a, b] of slopes) {
    near[a].push(b);
    missing[b]++;
  }
  const order = [];
  for (let x = 0; x < n; x++) {
    if (missing[x] === 0) order.push(x);         //@ order
  }
  for (let i = 0; i < order.length; i++) {
    for (const y of near[order[i]]) {
      if (--missing[y] === 0) order.push(y);
    }
  }

  let best = n, hut = -1;
  for (let closed = 0; closed < n; closed++) {
    const ends = new Int32Array(n);              //@ close
    let longest = 0;                             //@ close
    for (const x of order) {
      if (x === closed) continue;
      if (ends[x] > longest) longest = ends[x];
      for (const y of near[x]) {
        if (ends[x] + 1 > ends[y]) ends[y] = ends[x] + 1;
      }
    }
    if (longest < best) {
      best = longest;                            //@ best
      hut = closed;                              //@ best
    }
  }
  return [hut, best];                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] closeOneHut(int n, int[][] slopes) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < n; x++) near.add(new ArrayList<>());
    int[] missing = new int[n], order = new int[n];
    for (int[] slope : slopes) {
      near.get(slope[0]).add(slope[1]);
      missing[slope[1]]++;
    }
    int count = 0;
    for (int x = 0; x < n; x++) {
      if (missing[x] == 0) order[count++] = x;   //@ order
    }
    for (int i = 0; i < count; i++) {
      for (int y : near.get(order[i])) {
        if (--missing[y] == 0) order[count++] = y;
      }
    }

    int best = n, hut = -1;
    for (int closed = 0; closed < n; closed++) {
      int[] ends = new int[n];                   //@ close
      int longest = 0;                           //@ close
      for (int x : order) {
        if (x == closed) continue;
        longest = Math.max(longest, ends[x]);
        for (int y : near.get(x)) ends[y] = Math.max(ends[y], ends[x] + 1);
      }
      if (longest < best) {
        best = longest;                          //@ best
        hut = closed;                            //@ best
      }
    }
    return new int[]{hut, best};                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> closeOneHut(int n, const vector<vector<int>>& slopes) {
  vector<vector<int>> near(n);
  vector<int> missing(n, 0), order;
  for (const auto& slope : slopes) {
    near[slope[0]].push_back(slope[1]);
    missing[slope[1]]++;
  }
  for (int x = 0; x < n; x++) {
    if (missing[x] == 0) order.push_back(x);     //@ order
  }
  for (int i = 0; i < (int)order.size(); i++) {
    for (int y : near[order[i]]) {
      if (--missing[y] == 0) order.push_back(y);
    }
  }

  int best = n, hut = -1;
  for (int closed = 0; closed < n; closed++) {
    vector<int> ends(n, 0);                      //@ close
    int longest = 0;                             //@ close
    for (int x : order) {
      if (x == closed) continue;
      longest = max(longest, ends[x]);
      for (int y : near[x]) ends[y] = max(ends[y], ends[x] + 1);
    }
    if (longest < best) {
      best = longest;                            //@ best
      hut = closed;                              //@ best
    }
  }
  return {hut, best};                            //@ end
}
`,
      },
    },
    {
      id: 'moving-curtain',
      name: 'A curtain that moves from hut to hut',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Each hut goes into the bag twice, with what begins and with what ends there, and comes out once. Each slope goes in once and out once. That is at most 200,000 lengths in and 150,000 out, and each push or pop in a heap takes up to 18 steps.',
      idea: [
        'Put the huts in a row in which each slope leads to the right. For each hut find the longest run that **ends** there, going from left to right, and the longest that **begins** there, going from right to left. The longest run over a slope from a to b is then what ends at a, plus 1, plus what begins at b.',
        'Hang a curtain at the closed hut. A run that is left lies wholly in front of the curtain, wholly behind it, or it passes the curtain over exactly one slope. Keep one length for each of these in a bag: what ends at each hut in front, what begins at each hut behind, and the longest run over each passing slope.',
        'Let the curtain move on by one hut. Its incoming slopes no longer pass, and nothing begins there any more: take these lengths out. Now the hut is **absent**, and the longest length in the bag is its answer. Then put in what ends at the hut and the runs over its outgoing slopes.',
      ],
      right: 'The numbers in the bag never count the closed hut: what ends in front of it uses only huts further left, what begins behind it only huts further right. And each run without it is covered. It has a last hut in front of the curtain and a first one behind it, or only one of the two, and its length is at most the number noted there.',
      use: 'Whenever one thing at a time is missing and all others stay: let it step out of a bag for a moment instead of beginning anew.',
      views: { row: { type: 'grid', look: 'table', label: 'huts in the order, runs that end and begin' }, bars: { type: 'intervals', label: 'slopes from place to place, with longest run' }, bag: { type: 'row', label: 'in the bag, longest first' } },
      *steps({ n, slopes }) {
        const { near, into, order, before, after, place } = study(n, slopes)
        const ways = slopes.map(([a, b]) => [place[a], place[b], before[a] + 1 + after[b]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), ends = []
        const line = ways.map(([low, high]) => { let k = ends.findIndex((e) => e <= low); if (k < 0) k = ends.length; ends[k] = high; return k })
        let bag = [], known = 0
        const draw = (at, say, vars, k = -1) => {
          const passing = range(0, ways.length).filter((i) => ways[i][0] < k && k < ways[i][1]), top = bag[0]
          return { at, say, vars, row: { top: order, left: ['ends', 'begins'], rows: [order.map((x) => (known ? before[x] : null)), order.map((x) => (known ? after[x] : null))], tone: k < 0 ? {} : { bad: [[0, k], [1, k]], kept: [...range(0, k).map((i) => [0, i]), ...range(k + 1, n).map((i) => [1, i])] } }, bars: { bars: known ? ways.map(([a, b, v]) => [a, b, v]) : ways.map(([a, b]) => [a, b, '']), row: line, tone: k < 0 ? {} : { good: passing.filter((i) => ways[i][2] === top), pair: passing.filter((i) => ways[i][2] !== top), gone: range(0, ways.length).filter((i) => !passing.includes(i)) }, at: k < 0 ? {} : { closed: k } }, bag: { cells: bag.length ? [...bag] : [null], tone: k < 0 || !bag.length ? {} : { good: [0] } } }
        }
        const put = (v) => { bag.push(v); bag.sort((a, b) => b - a) }, out = (v) => bag.splice(bag.indexOf(v), 1)
        yield draw('order', `Put the huts in a row: ${order.join(', ')}. The bars are the slopes, and each leads to the right.`, {})
        known = 1
        yield draw(['begin', ...(slopes.length ? ['ends', 'begins'] : [])], slopes.length ? 'Note for each hut the longest run that ends there and the longest that begins there. Together with the slope between them they give the number on each bar.' : 'There are no slopes, so at each hut only runs of length 0 begin and end.', {})
        for (const v of after) put(v)
        yield draw('fill', `The curtain hangs in front of all huts. So the bag holds what begins at each of them: ${bag.join(', ')}.`, {})
        let best = n, hut = -1, last = -1, kept = []
        for (const [k, x] of order.entries()) {
          if (last >= 0) { put(before[last]); for (const y of near[last]) put(before[last] + 1 + after[y]) }
          const over = into[x].map((y) => before[y] + 1 + after[x])
          out(after[x]); over.forEach(out)
          const longest = bag[0] ?? 0, better = longest < best || (longest === best && x < hut)
          if (better) { best = longest; hut = x; kept = [...bag] }
          yield draw([...(last >= 0 ? ['put', ...(near[last].length ? ['ahead'] : [])] : []), 'out', ...(over.length ? ['over'] : []), 'look', ...(better ? ['best'] : [])], `${last >= 0 ? `${last} is open again. ` : ''}Close ${x}: take out the ${after[x]} that begins there${over.length ? ` and ${list(over)} over the ${over.length > 1 ? 'slopes that lead' : 'slope that leads'} to it` : ''}. ${bag.length ? `The longest left is ${longest}` : 'Nothing is left, so 0'}${better ? ', the best so far' : ''}.`, { x, longest, best, hut }, k)
          last = x
        }
        bag = kept
        yield draw('end', `The curtain has passed all huts. It was best at ${hut}, where the longest run in the bag was ${best}. The answer is [${hut}, ${best}].`, { best, hut }, place[hut])
        return [hut, best]
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def close_one_hut(n, slopes):
    near, into = [[] for _ in range(n)], [[] for _ in range(n)]
    for a, b in slopes:
        near[a].append(b)
        into[b].append(a)
    missing = [len(huts) for huts in into]
    order = [x for x in range(n) if missing[x] == 0]    #@ order
    for x in order:                              # the list grows while we go
        for y in near[x]:
            missing[y] -= 1
            if missing[y] == 0:
                order.append(y)
    ends, begins = [0] * n, [0] * n              #@ begin
    for x in order:
        for y in near[x]:
            ends[y] = max(ends[y], ends[x] + 1)  #@ ends
    for x in reversed(order):
        for y in near[x]:
            begins[x] = max(begins[x], begins[y] + 1)    #@ begins

    bag, gone = [-length for length in begins], []    #@ fill
    heapify(bag)                                 #@ fill
    best, hut = n, -1
    for x in order:
        heappush(gone, -begins[x])               #@ out
        for y in into[x]:
            heappush(gone, -(ends[y] + 1 + begins[x]))    #@ over
        while gone and gone[0] == bag[0]:
            heappop(gone)
            heappop(bag)
        longest = -bag[0] if bag else 0          #@ look
        if longest < best or longest == best and x < hut:
            best, hut = longest, x               #@ best
        heappush(bag, -ends[x])                  #@ put
        for y in near[x]:
            heappush(bag, -(ends[x] + 1 + begins[y]))    #@ ahead
    return [hut, best]                           #@ end
`,
        js: `
class Heap {
  items = [];
  get top() {
    return this.items[0];
  }
  push(value) {
    const a = this.items;
    let i = a.length;
    while (i > 0 && a[(i - 1) >> 1] < value) {
      a[i] = a[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    a[i] = value;
  }
  pop() {
    const a = this.items, value = a.pop();
    if (a.length === 0) return;
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child + 1 < a.length && a[child + 1] > a[child]) child++;
      if (child >= a.length || a[child] <= value) break;
      a[i] = a[child];
      i = child;
    }
    a[i] = value;
  }
}

function closeOneHut(n, slopes) {
  const near = Array.from({ length: n }, () => []);
  const into = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) {
    near[a].push(b);
    into[b].push(a);
  }
  const missing = into.map((huts) => huts.length), order = [];
  for (let x = 0; x < n; x++) {
    if (missing[x] === 0) order.push(x);         //@ order
  }
  for (let i = 0; i < order.length; i++) {
    for (const y of near[order[i]]) {
      if (--missing[y] === 0) order.push(y);
    }
  }
  const ends = new Int32Array(n), begins = new Int32Array(n);    //@ begin
  for (const x of order) {
    for (const y of near[x]) ends[y] = Math.max(ends[y], ends[x] + 1);    //@ ends
  }
  for (let i = n - 1; i >= 0; i--) {
    const x = order[i];
    for (const y of near[x]) begins[x] = Math.max(begins[x], begins[y] + 1);    //@ begins
  }

  const bag = new Heap(), gone = new Heap();
  for (const length of begins) bag.push(length);    //@ fill
  let best = n, hut = -1;
  for (const x of order) {
    gone.push(begins[x]);                        //@ out
    for (const y of into[x]) {
      gone.push(ends[y] + 1 + begins[x]);        //@ over
    }
    while (gone.items.length > 0 && gone.top === bag.top) {
      gone.pop();
      bag.pop();
    }
    const longest = bag.top ?? 0;                //@ look
    if (longest < best || (longest === best && x < hut)) {
      best = longest;                            //@ best
      hut = x;                                   //@ best
    }
    bag.push(ends[x]);                           //@ put
    for (const y of near[x]) {
      bag.push(ends[x] + 1 + begins[y]);         //@ ahead
    }
  }
  return [hut, best];                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] closeOneHut(int n, int[][] slopes) {
    List<List<Integer>> near = new ArrayList<>(), into = new ArrayList<>();
    for (int x = 0; x < n; x++) {
      near.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    for (int[] slope : slopes) {
      near.get(slope[0]).add(slope[1]);
      into.get(slope[1]).add(slope[0]);
    }
    int[] missing = new int[n], order = new int[n];
    int count = 0;
    for (int x = 0; x < n; x++) {
      missing[x] = into.get(x).size();
      if (missing[x] == 0) order[count++] = x;   //@ order
    }
    for (int i = 0; i < count; i++) {
      for (int y : near.get(order[i])) {
        if (--missing[y] == 0) order[count++] = y;
      }
    }
    int[] ends = new int[n], begins = new int[n];    //@ begin
    for (int x : order) {
      for (int y : near.get(x)) ends[y] = Math.max(ends[y], ends[x] + 1);    //@ ends
    }
    for (int i = n - 1; i >= 0; i--) {
      int x = order[i];
      for (int y : near.get(x)) {
        begins[x] = Math.max(begins[x], begins[y] + 1);    //@ begins
      }
    }

    Queue<Integer> bag = new PriorityQueue<>(Collections.reverseOrder());
    Queue<Integer> gone = new PriorityQueue<>(Collections.reverseOrder());
    for (int length : begins) bag.add(length);   //@ fill
    int best = n, hut = -1;
    for (int x : order) {
      gone.add(begins[x]);                       //@ out
      for (int y : into.get(x)) {
        gone.add(ends[y] + 1 + begins[x]);       //@ over
      }
      while (!gone.isEmpty() && gone.peek().equals(bag.peek())) {
        gone.poll();
        bag.poll();
      }
      int longest = bag.isEmpty() ? 0 : bag.peek();    //@ look
      if (longest < best || (longest == best && x < hut)) {
        best = longest;                          //@ best
        hut = x;                                 //@ best
      }
      bag.add(ends[x]);                          //@ put
      for (int y : near.get(x)) {
        bag.add(ends[x] + 1 + begins[y]);        //@ ahead
      }
    }
    return new int[]{hut, best};                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

vector<int> closeOneHut(int n, const vector<vector<int>>& slopes) {
  vector<vector<int>> near(n), into(n);
  for (const auto& slope : slopes) {
    near[slope[0]].push_back(slope[1]);
    into[slope[1]].push_back(slope[0]);
  }
  vector<int> missing(n), order;
  for (int x = 0; x < n; x++) {
    missing[x] = into[x].size();
    if (missing[x] == 0) order.push_back(x);     //@ order
  }
  for (int i = 0; i < (int)order.size(); i++) {
    for (int y : near[order[i]]) {
      if (--missing[y] == 0) order.push_back(y);
    }
  }
  vector<int> ends(n, 0), begins(n, 0);          //@ begin
  for (int x : order) {
    for (int y : near[x]) ends[y] = max(ends[y], ends[x] + 1);    //@ ends
  }
  for (int i = n - 1; i >= 0; i--) {
    const int x = order[i];
    for (int y : near[x]) begins[x] = max(begins[x], begins[y] + 1);    //@ begins
  }

  priority_queue<int> bag(begins.begin(), begins.end()), gone;    //@ fill
  int best = n, hut = -1;
  for (int x : order) {
    gone.push(begins[x]);                        //@ out
    for (int y : into[x]) {
      gone.push(ends[y] + 1 + begins[x]);        //@ over
    }
    while (!gone.empty() && gone.top() == bag.top()) {
      gone.pop();
      bag.pop();
    }
    const int longest = bag.empty() ? 0 : bag.top();    //@ look
    if (longest < best || (longest == best && x < hut)) {
      best = longest;                            //@ best
      hut = x;                                   //@ best
    }
    bag.push(ends[x]);                           //@ put
    for (int y : near[x]) {
      bag.push(ends[x] + 1 + begins[y]);         //@ ahead
    }
  }
  return {hut, best};                            //@ end
}
`,
      },
    },
    {
      id: 'longest-first',
      name: 'Hand out the longest runs first',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'There are 2n + m runs to sort, 200,000 at most. After that each hut gets its number only once, and finding the next hut without one takes a few steps.',
      idea: [
        'Begin as with the curtain: a row of huts in which the slopes lead to the right, and for each hut the longest run that ends and that begins there.',
        'Now ask the other way round: which huts does a run **spare**? The longest run over a slope from a to b spares every hut that stands between a and b in the row. The longest run that ends at a hut spares all huts behind it, and the one that begins at a hut spares all in front of it.',
        'Sort these runs, longest first. Go through them and give each hut that is spared and has no number yet the length of this run. So the first number a hut gets is the longest run that is left when it is closed.',
        'To avoid looking at huts that have a number already, let each of them point to the next place. These arrows are shortened on the way, as with groups that are joined.',
      ],
      right: 'A run that spares a hut is still there when the hut is closed, so its length is reached. And every run without the hut is no longer than one from the list that spares the same hut: take its slope that leads past the hut, or its end or its beginning. As the longest comes first, the first hit is the largest.',
      use: 'When values cover whole stretches of a row and for each place only the largest counts.',
      views: { bars: { type: 'intervals', label: 'slopes from place to place, with longest run' }, left: { type: 'grid', look: 'table', label: 'longest run left when this hut is closed' } },
      *steps({ n, slopes }) {
        const { order, before, after, place } = study(n, slopes)
        const ways = slopes.map(([a, b]) => [place[a], place[b], before[a] + 1 + after[b], a, b]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), ends = []
        const line = ways.map(([low, high]) => { let k = ends.findIndex((e) => e <= low); if (k < 0) k = ends.length; ends[k] = high; return k })
        const got = Array(n).fill(null)
        const draw = (at, say, vars, which = -1, fresh = [], tone = {}) => ({ at, say, vars, bars: { bars: ways.map(([a, b, v]) => [a, b, v]), row: line, tone: which < 0 ? {} : { now: [which] } }, left: { top: order, left: ['left'], rows: [[...got]], tone: { now: fresh.map((k) => [0, k]), ...tone } } })
        yield draw('order', `The huts in a row: ${order.join(', ')}. ${slopes.length ? 'The number on each bar is the longest run over this slope.' : 'There are no slopes.'}`, {})
        const spared = [...ways.map(([a, b, v, x, y], i) => ({ v, low: a + 1, high: b - 1, i, say: `The run of ${v} over the slope ${x}–${y}` })), ...order.map((x, k) => ({ v: before[x], low: k + 1, high: n - 1, i: -1, k, say: before[x] ? `The run of ${before[x]} that ends at ${x}` : `Hut ${x} alone, a run of 0,` })), ...order.map((x, k) => ({ v: after[x], low: 0, high: k - 1, i: -1, k, say: after[x] ? `The run of ${after[x]} that begins at ${x}` : `Hut ${x} alone, a run of 0,` }))].sort((p, q) => q.v - p.v)
        yield draw(['sort', ...(slopes.length ? ['over'] : [])], `Sort all runs, longest first: over each slope, up to each hut and from each hut on. The longest has ${spared[0].v}.`, {})
        for (const { v, low, high, i, k: own, say } of spared) {
          const fresh = range(low, high + 1).filter((k) => got[k] === null)
          if (!fresh.length) continue
          for (const k of fresh) got[k] = v
          yield draw('paint', `${say} spares ${high - low > 0 ? 'the huts' : 'hut'} ${list(range(low, high + 1).map((k) => order[k]))}. ${fresh.length < high - low + 1 ? `Still without a number: ${list(fresh.map((k) => order[k]))}. ` : ''}${fresh.length > 1 ? 'They get' : 'It gets'} ${v}.`, {}, i, fresh, own === undefined ? {} : { pair: [[0, own]] })
        }
        for (const k of range(0, n)) got[k] ??= 0
        const best = Math.min(...got), k = range(0, n).filter((i) => got[i] === best).reduce((a, b) => (order[b] < order[a] ? b : a))
        yield draw('end', `Every hut has its number. The smallest is ${best}, for hut ${order[k]}. The answer is [${order[k]}, ${best}].`, {}, -1, [], { good: [[0, k]] })
        return [order[k], best]
      },
      code: {
        python: `
def close_one_hut(n, slopes):
    near, missing = [[] for _ in range(n)], [0] * n
    for a, b in slopes:
        near[a].append(b)
        missing[b] += 1
    order = [x for x in range(n) if missing[x] == 0]    #@ order
    for x in order:                              # the list grows while we go
        for y in near[x]:
            missing[y] -= 1
            if missing[y] == 0:
                order.append(y)
    ends, begins, place = [0] * n, [0] * n, [0] * n
    for k, x in enumerate(order):
        place[x] = k
        for y in near[x]:
            ends[y] = max(ends[y], ends[x] + 1)
    for x in reversed(order):
        for y in near[x]:
            begins[x] = max(begins[x], begins[y] + 1)

    spared = []
    for a, b in slopes:
        spared.append((ends[a] + 1 + begins[b], place[a] + 1, place[b] - 1))    #@ over
    for x in range(n):
        spared.append((ends[x], place[x] + 1, n - 1))
        spared.append((begins[x], 0, place[x] - 1))
    spared.sort(reverse=True)                    #@ sort

    after = list(range(n + 1))                   # the next place without a number
    left = [0] * n

    def free(k):
        while after[k] != k:
            after[k] = after[after[k]]
            k = after[k]
        return k

    for length, low, high in spared:
        k = free(low)
        while k <= high:
            left[k] = length                     #@ paint
            after[k] = k + 1                     #@ paint
            k = free(k + 1)
    best, hut = min((left[k], order[k]) for k in range(n))    #@ end
    return [hut, best]                           #@ end
`,
        js: `
function closeOneHut(n, slopes) {
  const near = Array.from({ length: n }, () => []), missing = new Int32Array(n);
  for (const [a, b] of slopes) {
    near[a].push(b);
    missing[b]++;
  }
  const order = [];
  for (let x = 0; x < n; x++) {
    if (missing[x] === 0) order.push(x);         //@ order
  }
  for (let i = 0; i < order.length; i++) {
    for (const y of near[order[i]]) {
      if (--missing[y] === 0) order.push(y);
    }
  }
  const ends = new Int32Array(n), begins = new Int32Array(n), place = new Int32Array(n);
  order.forEach((x, k) => {
    place[x] = k;
    for (const y of near[x]) ends[y] = Math.max(ends[y], ends[x] + 1);
  });
  for (let i = n - 1; i >= 0; i--) {
    const x = order[i];
    for (const y of near[x]) begins[x] = Math.max(begins[x], begins[y] + 1);
  }

  const spared = [];
  for (const [a, b] of slopes) {
    spared.push([ends[a] + 1 + begins[b], place[a] + 1, place[b] - 1]);    //@ over
  }
  for (let x = 0; x < n; x++) {
    spared.push([ends[x], place[x] + 1, n - 1], [begins[x], 0, place[x] - 1]);
  }
  spared.sort((p, q) => q[0] - p[0]);            //@ sort

  // for each place the next one without a number
  const after = Int32Array.from({ length: n + 1 }, (_, k) => k);
  const left = new Int32Array(n);
  function free(k) {
    while (after[k] !== k) {
      after[k] = after[after[k]];
      k = after[k];
    }
    return k;
  }
  for (const [length, low, high] of spared) {
    for (let k = free(low); k <= high; k = free(k + 1)) {
      left[k] = length;                          //@ paint
      after[k] = k + 1;                          //@ paint
    }
  }
  let at = 0;                                    //@ end
  for (let k = 1; k < n; k++) {
    if (left[k] < left[at] || (left[k] === left[at] && order[k] < order[at])) at = k;
  }
  return [order[at], left[at]];                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int free(int[] after, int k) {
    while (after[k] != k) {
      after[k] = after[after[k]];
      k = after[k];
    }
    return k;
  }

  static int[] closeOneHut(int n, int[][] slopes) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < n; x++) near.add(new ArrayList<>());
    int[] missing = new int[n], order = new int[n];
    for (int[] slope : slopes) {
      near.get(slope[0]).add(slope[1]);
      missing[slope[1]]++;
    }
    int count = 0;
    for (int x = 0; x < n; x++) {
      if (missing[x] == 0) order[count++] = x;   //@ order
    }
    for (int i = 0; i < count; i++) {
      for (int y : near.get(order[i])) {
        if (--missing[y] == 0) order[count++] = y;
      }
    }
    int[] ends = new int[n], begins = new int[n], place = new int[n];
    for (int k = 0; k < n; k++) {
      int x = order[k];
      place[x] = k;
      for (int y : near.get(x)) ends[y] = Math.max(ends[y], ends[x] + 1);
    }
    for (int k = n - 1; k >= 0; k--) {
      int x = order[k];
      for (int y : near.get(x)) begins[x] = Math.max(begins[x], begins[y] + 1);
    }

    List<int[]> spared = new ArrayList<>();
    for (int[] slope : slopes) {
      int a = slope[0], b = slope[1];
      spared.add(new int[]{ends[a] + 1 + begins[b], place[a] + 1, place[b] - 1});    //@ over
    }
    for (int x = 0; x < n; x++) {
      spared.add(new int[]{ends[x], place[x] + 1, n - 1});
      spared.add(new int[]{begins[x], 0, place[x] - 1});
    }
    spared.sort((p, q) -> q[0] - p[0]);          //@ sort

    int[] after = new int[n + 1], left = new int[n];
    for (int k = 0; k <= n; k++) after[k] = k;   // the next place without a number
    for (int[] run : spared) {
      for (int k = free(after, run[1]); k <= run[2]; k = free(after, k + 1)) {
        left[k] = run[0];                        //@ paint
        after[k] = k + 1;                        //@ paint
      }
    }
    int at = 0;                                  //@ end
    for (int k = 1; k < n; k++) {
      boolean same = left[k] == left[at];
      if (left[k] < left[at] || (same && order[k] < order[at])) at = k;
    }
    return new int[]{order[at], left[at]};       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <numeric>
#include <vector>
using namespace std;

int nextFree(vector<int>& after, int k) {
  while (after[k] != k) {
    after[k] = after[after[k]];
    k = after[k];
  }
  return k;
}

vector<int> closeOneHut(int n, const vector<vector<int>>& slopes) {
  vector<vector<int>> near(n);
  vector<int> missing(n, 0), order;
  for (const auto& slope : slopes) {
    near[slope[0]].push_back(slope[1]);
    missing[slope[1]]++;
  }
  for (int x = 0; x < n; x++) {
    if (missing[x] == 0) order.push_back(x);     //@ order
  }
  for (int i = 0; i < (int)order.size(); i++) {
    for (int y : near[order[i]]) {
      if (--missing[y] == 0) order.push_back(y);
    }
  }
  vector<int> ends(n, 0), begins(n, 0), place(n, 0);
  for (int k = 0; k < n; k++) {
    const int x = order[k];
    place[x] = k;
    for (int y : near[x]) ends[y] = max(ends[y], ends[x] + 1);
  }
  for (int k = n - 1; k >= 0; k--) {
    const int x = order[k];
    for (int y : near[x]) begins[x] = max(begins[x], begins[y] + 1);
  }

  vector<array<int, 3>> spared;
  for (const auto& slope : slopes) {
    const int a = slope[0], b = slope[1];
    spared.push_back({ends[a] + 1 + begins[b], place[a] + 1, place[b] - 1});    //@ over
  }
  for (int x = 0; x < n; x++) {
    spared.push_back({ends[x], place[x] + 1, n - 1});
    spared.push_back({begins[x], 0, place[x] - 1});
  }
  sort(spared.rbegin(), spared.rend());          //@ sort

  vector<int> after(n + 1), left(n, 0);
  iota(after.begin(), after.end(), 0);           // the next place without a number
  for (const auto& [length, low, high] : spared) {
    for (int k = nextFree(after, low); k <= high; k = nextFree(after, k + 1)) {
      left[k] = length;                          //@ paint
      after[k] = k + 1;                          //@ paint
    }
  }
  int at = 0;                                    //@ end
  for (int k = 1; k < n; k++) {
    if (left[k] < left[at] || (left[k] == left[at] && order[k] < order[at])) at = k;
  }
  return {order[at], left[at]};                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets runs that end in front', js: changed({ front: 'false' }) },
    { name: 'Forgets runs that begin behind', js: changed({ behind: 'false' }) },
    { name: 'Keeps equal lengths only once', js: changed({ put: 'many[v] = 1', out: 'many[v] = 0' }) },
    { name: 'Tries only the huts of one longest run', js: changed({ only: 'run.has(x)' }) },
    { name: 'Closes the middle of a longest run', js: changed({ only: 'x === middle' }) },
    { name: 'Takes the first of equal huts in the order', js: changed({ tie: 'false' }) },
  ],
  mistakes: [
    { title: 'Only runs that pass the curtain are counted', text: 'A long run can end before the closed hut or begin after it. Without the lengths that end in front and begin behind, closing the last hut seems to remove everything.', wrong: 'Forgets runs that end in front', shows: { n: 4, slopes: [[0, 1], [1, 2], [2, 3]] } },
    { title: 'The bag is a set', text: 'Many runs have the same length. If one of them is taken out, the others must stay, so the bag has to count how often each length is in it.', wrong: 'Keeps equal lengths only once', shows: { n: 5, slopes: [[0, 1], [1, 2], [0, 3], [3, 4]] } },
    { title: 'The middle of a longest run is closed', text: 'That is best only as long as no slope leads past the middle. Another hut of the run may be the one place that all long runs need.', wrong: 'Closes the middle of a longest run', shows: { n: 6, slopes: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 4], [4, 5]] } },
    { title: 'Looking before the hut has stepped out', text: 'The order of the three moves counts: take out what leads to the hut, then look, then put in what leads away from it. In any other order the bag holds runs over the closed hut.' },
  ],
  questions: [
    { q: 'Is it enough to try the huts of one longest run?', a: 'If some hut shortens the longest run, it lies on all longest runs, so it lies on yours too. If none does, all huts are equally good and the answer is hut 0. But with a run of 50,000 huts that would still be 50,000 searches.' },
    { q: 'How is something taken out of the middle of a heap?', a: 'Not at all. Put it into a second heap. When the largest of both heaps are equal, take both away. So what is gone is removed only when it comes to the top.' },
    { q: 'What if the slopes have lengths of their own?', a: 'Nothing changes but the 1 in the sum over a slope, which becomes the length of this slope. Sorting and heaps do not mind large numbers.' },
    { q: 'What if a slope is closed instead of a hut?', a: 'Then hang the curtain between two huts and take out one slope after the other that passes it. For each slope look once, at a curtain of your choice that it passes, and put it back in.' },
  ],
  related: ['longest-way-through-arrows', 'when-is-the-project-done', 'points-that-hold-the-network-together', 'most-equal-letters-on-a-way-through-arrows', 'longest-way-while-the-tree-grows'],
}
