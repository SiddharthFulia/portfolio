const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[0, 1, 4], [0, 2, 7], [1, 2, 2], [1, 3, 9], [2, 4, 5], [4, 3, 3], [4, 5, 6]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 0.6], [0.9, 0], [1, 1.3], [2.3, 0], [2.2, 1.3], [3.3, 0.9]] } : {})
const picture = (signs, roads) => ({ nodes: range(0, signs.length), edges: roads, notes: signs.map((x) => (x < 0 ? 'none' : x)), ...spots(roads) })
// The true lengths of a small map
const lengths = (n, roads, ...starts) => {
  const far = Array(n).fill(Infinity)
  for (const v of [0, ...starts]) far[v] = 0
  for (let round = 0; round < n; round++) for (const [a, b, length] of roads) { far[a] = Math.min(far[a], far[b] + length); far[b] = Math.min(far[b], far[a] + length) }
  return far.map((x) => (x === Infinity ? -1 : x))
}
// A large map made from its signs: each crossing hangs on an earlier one, and the other roads are never shorter than the gap
function signposted(r, m, lost = 0) {
  const n = Math.min(50000, Math.max(3, m >> 1)), reached = Math.max(2, n - lost), signs = [0], roads = []
  for (let v = 1; v < reached; v++) { const from = r.int(0, v - 1), length = r.int(1, 400); signs.push(signs[from] + length); roads.push([from, v, length]) }
  while (signs.length < n) signs.push(-1)
  while (roads.length < m) { const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n; if ((signs[a] < 0) === (signs[b] < 0)) roads.push([a, b, r.chance(0.1) ? 10000 : Math.min(10000, Math.max(1, Math.abs(signs[a] - signs[b]) + r.int(0, 300)))]) }
  return { signs, roads: r.shuffle(roads).map(([a, b, length]) => (r.chance(0.5) ? [a, b, length] : [b, a, length])) }
}
// All crossings in a row, and the list of roads begins at the far end
const inARow = (n, m, length) => ({ signs: range(0, n).map((v) => v * length), roads: [...range(1, n).map((v) => [n - v - 1, n - v, length]), ...range(0, m - n + 1).map((i) => [i % (n - 1), (i % (n - 1)) + 1, length]).reverse()] })
// The best solution with some lines changed, for the wrong answers
const changed = ({ start = 'if (signs[0] !== 0) return false;', lost = 'return false;', shorter = 'if (gap > length) return false;', explains = 'if (gap === length) explained[signs[a] > signs[b] ? a : b] = true;', needs = 'signs[v] >= 0 && !explained[v]' }) => `
function signsAreRight(signs, roads) {
  ${start}
  const explained = Array(signs.length).fill(false);
  for (const [a, b, length] of roads) {
    if ((signs[a] < 0) !== (signs[b] < 0)) { ${lost} }
    if (signs[a] < 0) continue;
    const gap = Math.abs(signs[a] - signs[b]);
    ${shorter}
    ${explains}
  }
  for (let v = 1; v < signs.length; v++) if (${needs}) return false;
  return true;
}
`

export default {
  rank: 16004,
  title: 'Are these the shortest lengths',
  also: ['verify a shortest path tree', 'check single source shortest distances', 'certify the output of Dijkstra'],
  level: 'easy',
  sections: ['graph-search', 'advanced-graphs'],
  parts: { 'shortest-paths': 'dijkstra' },
  tags: ['shortest path', 'graph'],
  topics: ['dijkstra-bellman', 'graphs'],
  about: 'At each crossing a sign says how far it is to the lighthouse. Find out whether all signs are right, without measuring every way anew.',

  task: [
    'On an island a hiking club has put up signs. There are crossings, numbered from 0, and the lighthouse stands at crossing 0. An entry `[a, b, length]` of `roads` is a road between two crossings that works in both directions.',
    'At crossing `v` the sign says `signs[v]`: so long is the shortest way from there to the lighthouse, or -1 if there is no way at all.',
    'Return `true` if every sign is right, and `false` if at least one is wrong. Too long is as wrong as too short.',
  ],
  call: {
    name: 'signsAreRight',
    takes: {
      signs: { type: 'int[]', label: 'Signs', min: -1, max: 500000000, least: 1, upTo: 50000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (two crossings, length)', min: 0, max: 49999, least: 0, upTo: 100000, most: 9 },
    },
    gives: 'bool',
    valid({ signs, roads }) {
      const n = signs.length
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two crossings and a length, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no crossing ${Math.max(road[0], road[1])}. With ${n} signs the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from crossing ${road[0]} to itself.`
        if (road[2] < 1 || road[2] > 10000) return 'Each road is 1 to 10,000 long.'
      }
    },
  },
  examples: [
    { in: { signs: [0, 4, 6, 13, 11, 17], roads: FIRST }, out: true, why: 'To crossing 2 it is 4 + 2 = 6 by way of 1, not 7. To crossing 3 it is 4 + 9 = 13. The way over crossing 4 takes 14. All other signs are right, too.' },
    { in: { signs: [0, 5, 8, 12], roads: [[1, 0, 5], [1, 2, 3], [2, 3, 4], [3, 0, 10]] }, out: false, why: 'Crossing 3 has a road of length 10 straight to the lighthouse, and its sign says 12. A way of length 12 exists, over 2 and 1, but it is not the shortest.' },
    { in: { signs: [0, 3, -1, -1, 8], roads: [[1, 0, 3], [2, 3, 1], [4, 1, 5]] }, out: true, why: 'The crossings 2 and 3 are only joined to each other. From there no way leads to the lighthouse, so -1 is right.' },
    { in: { signs: [0, 3, -1], roads: [[0, 1, 3], [2, 1, 4]] }, out: false, why: 'The sign at crossing 2 says there is no way. But a road leads to crossing 1, and from there it is 3 more, so 7 would be right.' },
  ],
  limits: [
    { is: '1 to 50,000 crossings', so: 'Measuring by trying all roads again and again can take 50,000 rounds.' },
    { is: '0 to 100,000 roads' },
    { is: 'Each road is 1 to 10,000 long', so: 'No road has the length 0, and this matters for the quick check.', met: ({ roads }) => roads.some((road) => road[2] === 1) && roads.some((road) => road[2] === 10000) },
    { is: 'Each sign between -1 and 500,000,000' },
  ],
  hints: [
    'Nobody asks for the right lengths, only whether these are right. What does a single road tell you about the two signs at its ends?',
    'If one road is 3 long, the signs at its ends can differ by 3 at most. Otherwise one of them has missed a shorter way.',
    'That only shows that no sign is too long. When a sign is right, the shortest way leaves over some road. What do you see at the other end of this road?',
  ],
  asks: {
    views: { island: { type: 'graph', label: 'crossings, roads, and what the signs say' } },
    *steps({ signs, roads }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, island: { ...picture(signs, roads), tone: { kept: [0], ...tone }, paths } })
      yield draw('The lighthouse stands at crossing 0. Below each crossing you see what its sign says.')
      yield draw('Crossing 2 says 6. The way over crossing 1 is 4 + 2 = 6 long, and the straight road is 7.', { now: [2] }, { good: [[0, 1], [1, 2]], bad: [[0, 2]] })
      yield draw('Crossing 3 says 13. Over 1 it is 4 + 9 = 13, and over 4 and 2 it would be 14.', { now: [3] }, { good: [[0, 1], [1, 3]] })
      yield draw('A sign with 14 there would be wrong, as a shorter way exists. One with 12 would be wrong, as no way is so short.', { bad: [3] })
      yield draw('Here all six signs are right, so the answer is true.', { good: range(1, 6) })
    },
  },
  hidden: [
    { name: 'Only the lighthouse', in: { signs: [0], roads: [] }, breaks: 'Asking for a road at every crossing. At the lighthouse itself no road is needed.' },
    { name: 'The lighthouse is away from itself', in: { signs: [2, 5, 9], roads: [[0, 1, 3], [2, 1, 4]] }, breaks: 'Comparing neighbours only. All gaps fit their roads, but each sign says 2 too much, also the one at the lighthouse.', catches: ['Does not read the sign at the lighthouse'] },
    { name: 'Every sign a little too short', in: { signs: [0, 1, 3], roads: [[0, 1, 2], [1, 2, 3]] }, breaks: 'Being satisfied when no road offers a shorter way. None does, but there is no way of length 1 either.', catches: ['Only looks for shorter ways'] },
    { name: 'Each sign has its road', in: { signs: [0, 9, 2], roads: [[0, 1, 9], [0, 2, 2], [2, 1, 3]] }, breaks: 'Being satisfied when a road fits each sign. The 9 fits the straight road, but over crossing 2 it is only 5.', catches: ['Only looks for a road that fits'] },
    { name: 'A way that nobody has found', in: { signs: [0, -1], roads: [[1, 0, 4]] }, breaks: 'Passing over signs with -1. Here a road leads straight to the lighthouse.', catches: ['Passes over signs without a way'] },
    { name: 'A way that does not exist', in: { signs: [0, 0, 3], roads: [[1, 2, 3]] }, breaks: 'Trusting every sign with a 0. Crossing 1 says 0 but is not the lighthouse, and no road leads there.', catches: ['Only looks for shorter ways', 'Believes every sign that says 0'] },
    { name: 'Nobody gets there', in: { signs: [0, -1, -1], roads: [[2, 1, 7]] }, breaks: 'Calling a sign with -1 wrong because no road explains it. There is no way, so nothing has to be explained.', catches: ['Wants a road for signs with -1, too'] },
    { name: 'The list names the far end first', in: { signs: [0, 3, 4], roads: [[1, 0, 3], [2, 1, 1]] }, breaks: 'Using each road from its first crossing to its second only. Both roads are named the other way round.', catches: ['Uses each road in one direction only'] },
    { name: 'A road that nobody needs', in: { signs: [0, 2, 3], roads: [[0, 1, 2], [0, 2, 3], [1, 2, 8]] }, breaks: 'Asking that each road fits exactly. The long road between 1 and 2 is no part of a shortest way, and that is fine.', catches: ['Asks that every road fits exactly'] },
    { name: 'Largest size, all signs right', size: 100000, make: (r, m) => signposted(r, m), want: () => true, breaks: 'Asking that each road fits exactly. Half of the 100,000 roads are longer than the gap between their signs.', catches: ['Asks that every road fits exactly'] },
    { name: 'Largest size, one new road', size: 100000, make: (r, m) => { const map = signposted(r, m - 1), far = map.signs.indexOf(Math.max(...map.signs)); return { signs: map.signs, roads: [...map.roads, [far, 0, 1]] } }, want: () => false, breaks: 'Being satisfied when a road fits each sign. Each still has one, but the newest road makes many ways shorter.', catches: ['Only looks for a road that fits'] },
    { name: 'Largest size, a part out of reach', size: 100000, make: (r, m) => signposted(r, m, m >> 3), want: () => true, breaks: 'Wanting a road for each sign. 12,500 crossings say -1, and they are right.', catches: ['Wants a road for signs with -1, too'] },
    { name: 'Largest size, a second 0', size: 100000, make: (r, m) => { const near = signposted(r, m >> 1), far = signposted(r, m - (m >> 1)), n = near.signs.length; return { signs: [...near.signs, ...far.signs], roads: [...near.roads, ...far.roads.map(([a, b, length]) => [a + n, b + n, length])] } }, want: () => false, breaks: 'Trusting a 0 that is not at the lighthouse. Half of the crossings measure to another one, from which no way leads on.', catches: ['Believes every sign that says 0'] },
    { name: 'Largest size, all in a row', size: 100000, make: (r, m) => inARow(Math.min(50000, Math.max(2, m >> 1)), m, 10000), want: () => true, breaks: 'Working out all lengths anew in rounds over the roads. Each round gets only one crossing further.', catches: ['measure-again'] },
    { name: 'Largest size, all signs 10,000 too long', size: 100000, make: (r, m) => { const map = inARow(Math.min(50000, Math.max(2, m >> 1)), m, 10000); return { ...map, signs: map.signs.map((x) => x + 10000) } }, want: () => false, breaks: 'Comparing neighbours only. Every gap fits, and only the sign at the lighthouse tells that something is wrong.', catches: ['Does not read the sign at the lighthouse', 'measure-again'] },
  ],
  random(r, n) {
    if (n) return signposted(r, n)
    const kind = r.int(0, 9), few = r.int(3, 6), pairs = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(few - 2, few + 2)), roads = pairs.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)]))
    const signs = lengths(few, roads), v = r.int(1, few - 1), lost = signs.indexOf(-1)
    if (lost > 0 && kind < 4) return { signs: lengths(few, roads, lost), roads }
    if (kind < 5) return { signs, roads }
    if (kind === 5) return { signs: signs.map((x, i) => (i === v ? Math.max(0, x + r.pick([-2, -1, 1, 2])) : x)), roads }
    if (kind === 6) return { signs: signs.map((x) => (x < 0 ? x : x + 2)), roads }
    if (kind === 7) return { signs: signs.map((x, i) => (i === v ? -1 : x)), roads }
    const without = roads.map((_, i) => lengths(few, roads.filter((_, j) => j !== i))).find((x) => String(x) !== String(signs) && x.every((y, i) => (y < 0) === (signs[i] < 0)))
    return { signs: without ?? signs, roads }
  },
  worst: (n) => inARow(n, n, 1),

  approaches: [
    {
      id: 'measure-again',
      name: 'Measure everything again and compare',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'Each round looks at all m roads, and up to n rounds can be needed. If 50,000 crossings stand in a row and the roads in a bad order, that is 5 billion steps.',
      idea: [
        'Forget the signs for now and find the right lengths yourself. The lighthouse has 0, all others ∞. Go through the roads, and wherever the way over one end is shorter for the other end, write it down.',
        'Repeat this until a round changes nothing. Then put -1 where ∞ is left and compare with the signs.',
      ],
      right: 'After k rounds each length is at most that of the best way with k roads. A shortest way visits no crossing twice, so the lengths are final at the latest when there have been as many rounds as crossings. Two equal lists mean that all signs are right.',
      use: 'When you need the lengths anyway. With a heap instead of rounds it is much faster, but still more work than a check.',
      views: { island: { type: 'graph', label: 'crossings, roads, and lengths measured so far' }, both: { type: 'grid', label: 'signs and measured lengths' } },
      *steps({ signs, roads }) {
        const n = signs.length, far = Array(n).fill(Infinity), rows = () => ({ rows: [signs.map((x) => (x < 0 ? -1 : x)), [...far]], top: range(0, n), left: ['signs', 'far'] })
        const draw = (at, say, vars, tone = {}, paths = {}, cells = {}) => ({ at, say, vars, island: { ...picture(signs, roads), notes: [...far], tone: { kept: [0], ...tone }, paths }, both: { ...rows(), tone: cells } })
        far[0] = 0
        yield draw('begin', 'Measure anew, beginning at the lighthouse with 0. The signs have to wait.', {})
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          const better = [], over = []
          for (const [a, b, length] of roads) for (const [from, to] of [[a, b], [b, a]]) if (far[from] + length < far[to]) { far[to] = far[from] + length; changed = true; better.push(to); over.push([from, to]) }
          const fresh = [...new Set(better)]
          yield draw(changed ? ['look', 'better'] : ['look', 'still'], changed ? `Round ${round} over all ${roads.length === 1 ? 'roads, there is one' : `${roads.length} roads`}. Shorter now: ${fresh.map((v) => `${v} with ${far[v]}`).join(', ')}.` : `Round ${round} changes nothing any more. These are the shortest lengths.`, { changed }, { now: fresh }, { now: over }, { now: fresh.map((v) => [1, v]) })
        }
        const wrong = range(0, n).filter((v) => signs[v] !== (far[v] === Infinity ? -1 : far[v])), answer = !wrong.length
        yield draw(answer ? ['compare', 'same'] : ['compare', 'differs'], answer ? `Now compare with the signs, with -1 for ∞. All ${n} are the same: true.` : `Now compare with the signs. At crossing ${wrong[0]} the sign says ${signs[wrong[0]]}, and measured is ${far[wrong[0]] === Infinity ? 'no way at all' : far[wrong[0]]}: false.`, {}, answer ? { good: range(1, n) } : { bad: [wrong[0]] }, {}, answer ? { good: range(0, n).map((v) => [1, v]) } : { bad: [[0, wrong[0]], [1, wrong[0]]] })
        return answer
      },
      code: {
        python: `
def signs_are_right(signs, roads):
    far = [float("inf")] * len(signs)                #@ begin
    far[0] = 0                                       #@ begin
    changed = True
    while changed:
        changed = False                              #@ still
        for a, b, length in roads:                   #@ look
            if far[a] + length < far[b]:             #@ look
                far[b] = far[a] + length             #@ better
                changed = True                       #@ better
            if far[b] + length < far[a]:             #@ look
                far[a] = far[b] + length             #@ better
                changed = True                       #@ better

    for v in range(len(signs)):
        if signs[v] != (far[v] if far[v] < float("inf") else -1):    #@ compare
            return False                             #@ differs
    return True                                      #@ same
`,
        js: `
function signsAreRight(signs, roads) {
  const far = Array(signs.length).fill(Infinity);    //@ begin
  far[0] = 0;                                        //@ begin
  let changed = true;
  while (changed) {
    changed = false;                                 //@ still
    for (const [a, b, length] of roads) {            //@ look
      if (far[a] + length < far[b]) {                //@ look
        far[b] = far[a] + length;                    //@ better
        changed = true;                              //@ better
      }
      if (far[b] + length < far[a]) {                //@ look
        far[a] = far[b] + length;                    //@ better
        changed = true;                              //@ better
      }
    }
  }

  for (let v = 0; v < signs.length; v++) {
    if (signs[v] !== (far[v] < Infinity ? far[v] : -1)) {    //@ compare
      return false;                                  //@ differs
    }
  }
  return true;                                       //@ same
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean signsAreRight(int[] signs, int[][] roads) {
    final int FAR = 1_000_000_000;
    int[] far = new int[signs.length];
    Arrays.fill(far, FAR);                           //@ begin
    far[0] = 0;                                      //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;                               //@ still
      for (int[] road : roads) {                     //@ look
        int a = road[0], b = road[1], length = road[2];        //@ look
        if (far[a] + length < far[b]) {              //@ look
          far[b] = far[a] + length;                  //@ better
          changed = true;                            //@ better
        }
        if (far[b] + length < far[a]) {              //@ look
          far[a] = far[b] + length;                  //@ better
          changed = true;                            //@ better
        }
      }
    }

    for (int v = 0; v < signs.length; v++) {
      if (signs[v] != (far[v] < FAR ? far[v] : -1)) {          //@ compare
        return false;                                //@ differs
      }
    }
    return true;                                     //@ same
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool signsAreRight(const vector<int>& signs, const vector<vector<int>>& roads) {
  const int FAR = 1000000000;
  vector<int> far(signs.size(), FAR);                //@ begin
  far[0] = 0;                                        //@ begin
  bool changed = true;
  while (changed) {
    changed = false;                                 //@ still
    for (const auto& road : roads) {                 //@ look
      int a = road[0], b = road[1], length = road[2];          //@ look
      if (far[a] + length < far[b]) {                //@ look
        far[b] = far[a] + length;                    //@ better
        changed = true;                              //@ better
      }
      if (far[b] + length < far[a]) {                //@ look
        far[a] = far[b] + length;                    //@ better
        changed = true;                              //@ better
      }
    }
  }

  for (size_t v = 0; v < signs.size(); v++) {
    if (signs[v] != (far[v] < FAR ? far[v] : -1)) {  //@ compare
      return false;                                  //@ differs
    }
  }
  return true;                                       //@ same
}
`,
      },
    },
    {
      id: 'two-rules',
      name: 'Two rules for the signs, one look at each road',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each of the m roads is looked at once and each of the n crossings once: about 150,000 steps at the largest size, whatever the map looks like.',
      idea: [
        'Checking is less work than finding. Look at one road and the signs at its two ends. If they differ by **more** than the length of the road, the larger sign is too long: over this road there is a shorter way.',
        'If they differ by **exactly** the length, the road explains the larger sign. It says where the shortest way goes on. Put a mark there.',
        'All signs are right if the lighthouse says 0, no road finds a shorter way, and every other crossing with a length got a mark. Crossings with -1 need no mark, but no road may join them to one with a length.',
      ],
      right: 'If no road offers a shorter way, no sign is too long: walk the shortest way from the lighthouse, and at each step the sign grows by at most the road. If every sign has its mark, none is too short: follow the marked roads, and the signs fall by just the lengths you walk. As no road has length 0, they fall until the lighthouse is reached, and that is a real way of this length.',
      use: 'To check the answer of any program for shortest ways, even one you did not write. It is also how to test your own.',
      views: { island: { type: 'graph', label: 'roads in green explain a sign' }, explained: { type: 'set', label: 'crossings with a mark' } },
      *steps({ signs, roads }) {
        const n = signs.length, explained = [], green = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}, fresh = []) => ({ at, say, vars, island: { ...picture(signs, roads), tone: { kept: [0], good: explained.filter((v) => !Object.values(tone).flat().includes(v)), ...tone }, paths: { good: green.filter((p) => !Object.values(paths).flat().some((q) => q[0] === p[0] && q[1] === p[1])), ...paths } }, explained: { cells: [...explained], tone: { now: fresh } } })
        if (signs[0] !== 0) { yield draw('start', `The sign at the lighthouse says ${signs[0]}. It has to be 0, so the answer is false.`, {}, { bad: [0] }); return false }
        yield draw('begin', 'The sign at the lighthouse says 0, as it must. Now look at each road and the two signs at its ends.')
        for (const [a, b, length] of roads) {
          if ((signs[a] < 0) !== (signs[b] < 0)) { yield draw('lost', `Road ${a}-${b}: one sign says "no way", the other knows one. With this road that cannot be, so the answer is false.`, { a, b }, { bad: [a, b] }, { bad: [[a, b]] }); return false }
          if (signs[a] < 0) { yield draw('nowhere', `Road ${a}-${b}: both signs say there is no way. That fits together.`, { a, b }, { now: [a, b] }, { now: [[a, b]] }); continue }
          const gap = Math.abs(signs[a] - signs[b]), more = signs[a] > signs[b] ? a : b, less = more === a ? b : a
          if (gap > length) { yield draw(['look', 'shorter'], `Road ${a}-${b}: the signs differ by ${gap}, but the road is only ${length} long. Crossing ${more} has missed a shorter way: false.`, { a, b, gap }, { bad: [more] }, { bad: [[a, b]] }); return false }
          if (gap < length) { yield draw('look', `Road ${a}-${b}: the signs differ by ${gap}, and the road is ${length} long. It offers no shorter way, but it explains nothing either.`, { a, b, gap }, { now: [a, b] }, { now: [[a, b]] }); continue }
          const first = !explained.includes(more)
          if (first) explained.push(more)
          green.push([a, b])
          yield draw(['look', 'explains'], `Road ${a}-${b}: the signs differ by ${gap}, just its length. From ${more} the way goes on to ${less}${first ? `, so ${more} gets a mark` : `. ${more} has its mark already`}.`, { a, b, gap }, { now: [more] }, { now: [[a, b]] }, [more])
        }
        const open = range(1, n).find((v) => signs[v] >= 0 && !explained.includes(v))
        if (open !== undefined) { yield draw('missing', `Crossing ${open} has no mark. No road explains its ${signs[open]}, so there is no way of this length: false.`, {}, { bad: [open] }); return false }
        yield draw('end', explained.length ? 'Every crossing with a length has a mark. The green roads show the shortest ways, and all signs are right.' : 'No other crossing claims to have a way, and none has one. All signs are right.')
        return true
      },
      code: {
        python: `
def signs_are_right(signs, roads):
    if signs[0] != 0:
        return False                                 #@ start
    explained = [False] * len(signs)                 #@ begin
    for a, b, length in roads:
        if (signs[a] < 0) != (signs[b] < 0):
            return False                             #@ lost
        if signs[a] < 0:
            continue                                 #@ nowhere
        gap = abs(signs[a] - signs[b])               #@ look
        if gap > length:                             #@ look
            return False                             #@ shorter
        if gap == length:
            explained[a if signs[a] > signs[b] else b] = True    #@ explains

    for v in range(1, len(signs)):
        if signs[v] >= 0 and not explained[v]:
            return False                             #@ missing
    return True                                      #@ end
`,
        js: `
function signsAreRight(signs, roads) {
  if (signs[0] !== 0) return false;                  //@ start
  const explained = Array(signs.length).fill(false);           //@ begin
  for (const [a, b, length] of roads) {
    if ((signs[a] < 0) !== (signs[b] < 0)) return false;       //@ lost
    if (signs[a] < 0) continue;                      //@ nowhere
    const gap = Math.abs(signs[a] - signs[b]);       //@ look
    if (gap > length) {                              //@ look
      return false;                                  //@ shorter
    }
    if (gap === length) {
      explained[signs[a] > signs[b] ? a : b] = true;           //@ explains
    }
  }

  for (let v = 1; v < signs.length; v++) {
    if (signs[v] >= 0 && !explained[v]) {
      return false;                                  //@ missing
    }
  }
  return true;                                       //@ end
}
`,
        java: `
class Solution {
  static boolean signsAreRight(int[] signs, int[][] roads) {
    if (signs[0] != 0) return false;                 //@ start
    boolean[] explained = new boolean[signs.length];           //@ begin
    for (int[] road : roads) {
      int a = road[0], b = road[1], length = road[2];
      if ((signs[a] < 0) != (signs[b] < 0)) return false;      //@ lost
      if (signs[a] < 0) continue;                    //@ nowhere
      int gap = Math.abs(signs[a] - signs[b]);       //@ look
      if (gap > length) {                            //@ look
        return false;                                //@ shorter
      }
      if (gap == length) {
        explained[signs[a] > signs[b] ? a : b] = true;         //@ explains
      }
    }

    for (int v = 1; v < signs.length; v++) {
      if (signs[v] >= 0 && !explained[v]) {
        return false;                                //@ missing
      }
    }
    return true;                                     //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool signsAreRight(const vector<int>& signs, const vector<vector<int>>& roads) {
  if (signs[0] != 0) return false;                   //@ start
  vector<bool> explained(signs.size(), false);       //@ begin
  for (const auto& road : roads) {
    int a = road[0], b = road[1], length = road[2];
    if ((signs[a] < 0) != (signs[b] < 0)) return false;        //@ lost
    if (signs[a] < 0) continue;                      //@ nowhere
    int gap = abs(signs[a] - signs[b]);              //@ look
    if (gap > length) {                              //@ look
      return false;                                  //@ shorter
    }
    if (gap == length) {
      explained[signs[a] > signs[b] ? a : b] = true;           //@ explains
    }
  }

  for (size_t v = 1; v < signs.size(); v++) {
    if (signs[v] >= 0 && !explained[v]) {
      return false;                                  //@ missing
    }
  }
  return true;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Only looks for a road that fits', js: changed({ shorter: '' }) },
    { name: 'Only looks for shorter ways', js: changed({ needs: 'false' }) },
    { name: 'Does not read the sign at the lighthouse', js: changed({ start: '' }) },
    { name: 'Passes over signs without a way', js: changed({ lost: 'continue;' }) },
    { name: 'Uses each road in one direction only', js: changed({ explains: 'if (signs[b] - signs[a] === length) explained[b] = true;' }) },
    { name: 'Asks that every road fits exactly', js: changed({ shorter: 'if (gap !== length) return false;' }) },
    { name: 'Wants a road for signs with -1, too', js: changed({ needs: '!explained[v]' }) },
    { name: 'Believes every sign that says 0', js: changed({ needs: 'signs[v] > 0 && !explained[v]' }) },
  ],
  mistakes: [
    { title: 'Stopping after the first rule', text: 'If no road offers a shorter way, no sign is too long. But all of them could be too short, for example 0 everywhere. Only a road that fits exactly shows that a way of this length exists.', wrong: 'Only looks for shorter ways', shows: { signs: [0, 0, 0], roads: [[0, 1, 4], [1, 2, 4]] } },
    { title: 'Stopping after the second rule', text: 'A sign can fit its road and still be wrong, because another road would be better. Both rules are needed, each for one side.', wrong: 'Only looks for a road that fits', shows: { signs: [0, 6, 1], roads: [[0, 1, 6], [0, 2, 1], [2, 1, 2]] } },
    { title: 'Leaving out the lighthouse', text: 'All roads compare two signs with each other. If every sign says 10 too much, no gap shows it. So one sign has to be checked on its own, and this is the 0 at the lighthouse.', wrong: 'Does not read the sign at the lighthouse', shows: { signs: [10, 13], roads: [[0, 1, 3]] } },
    { title: 'Ignoring signs with -1', text: 'Such a sign says something, too: no way leads from here. A road to a crossing that has a way proves it wrong.', wrong: 'Passes over signs without a way', shows: { signs: [0, 2, -1], roads: [[0, 1, 2], [1, 2, 5]] } },
  ],
  questions: [
    { q: 'Why does it matter that no road has length 0?', a: 'With a road of length 0, two crossings with the same sign could explain each other although neither has a way to the lighthouse. As every road is at least 1 long, the signs really fall along the marks, and a circle is impossible.' },
    { q: 'Would Dijkstra\'s algorithm be fast enough here?', a: 'Yes, about 100,000 roads are no problem for it. But it needs a heap and lists of neighbours, and it does not show why the signs are right. The two rules need one loop over the roads.' },
    { q: 'Does this also check a table for all pairs of crossings?', a: 'You can use it for each row on its own, with another crossing as the lighthouse. If only the table is given and no roads, one has to compare over every third place instead.' },
    { q: 'Can I find out which signs are wrong?', a: 'The rules show that something is wrong and where it was noticed, but the mistake can lie elsewhere: a wrong sign also makes those of its neighbours look odd. To be certain which ones are wrong, measure again.' },
  ],
  related: ['does-the-table-of-distances-hold', 'is-it-a-spanning-tree', 'shortest-path-in-a-weighted-graph'],
}
