const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[4, 1, 3], [0, 4, 8], [1, 2, 6], [1, 0, 4], [2, 0, 1], [0, 3, 6], [3, 5, 1]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[1.5, 0], [0.75, 1.5], [2.2, 1.5], [2.9, 0], [0, 0], [3.7, 1.2]] } : {})
const picture = (roads, known) => ({ nodes: range(0, known.length), edges: roads, notes: Object.fromEntries(known.map((x, v) => [v, x < 0 ? '?' : x])), ...spots(roads) })
const ticksOf = (ticked) => range(0, ticked.length).filter((v) => ticked[v])
const sheet = (known, ticked, tone = {}) => ({ rows: [known.map((x) => (x < 0 ? '?' : x)), ticked.map((x) => (x ? '✓' : ''))], top: range(0, known.length), left: ['length', 'tick'], tone })
// The circle as a line: everything up to the last tick is settled
const circle = (known, ticked, reach, tone = {}) => {
  const points = [...new Set(known.filter((x) => x >= 0))].sort((a, b) => a - b)
  return { from: 0, to: Math.max(1, ...points), points, span: reach >= 0 ? { settled: [0, reach] } : {}, tone: { good: [...new Set(known.filter((x, v) => x >= 0 && ticked[v]))].filter((x) => !(tone.now ?? []).includes(x)), ...tone } }
}
const lastTick = (known, ticked) => Math.max(-1, ...known.filter((_, v) => ticked[v]))
// The best solution with some lines changed, for the wrong answers
const changed = ({ may = 'known[v] >= 0 && !ticked[v]', less = 'known[v] < known[near]', keep = 'if (ticked[other]) continue;', better = 'known[other] < 0 || sum < known[other]', sum = 'known[near] + length', ends = 'a === near ? b : b === near ? a : -1' }) => `
function nextStep(known, ticked, roads) {
  const after = known.slice();
  let near = -1;
  for (let v = 0; v < known.length; v++) if (${may} && (near < 0 || ${less})) near = v;
  if (near < 0) return after;
  for (const [a, b, length] of roads) {
    const other = ${ends};
    if (other < 0) continue;
    ${keep}
    const sum = ${sum};
    if (${better.replaceAll('known[other]', 'after[other]')}) after[other] = sum;
  }
  return after;
}
`
const state = (r, n, most) => { const known = r.list(n, () => (r.chance(0.3) ? -1 : r.int(0, most))); return { known, ticked: known.map((x) => x >= 0 && r.chance(0.4)) } }

export default {
  rank: 16002,
  title: 'One step of the widening circle',
  known: ["Dijkstra's algorithm"],
  also: ['one iteration of Dijkstra', 'relax the neighbours of the nearest vertex', 'single step of a shortest path search'],
  level: 'easy',
  sections: ['graph-search', 'greedy'],
  parts: { 'shortest-paths': 'dijkstra' },
  tags: ['shortest path', 'graph', 'greedy'],
  topics: ['dijkstra-bellman', 'graphs'],
  about: 'A colleague goes to lunch in the middle of a table of distances. Take over for him and do exactly the next step.',

  task: [
    'A dairy wants to know how far each village is from it. Your colleague has begun a sheet. For village `v`, `known[v]` is the shortest way found so far, or -1 if none has been found. `ticked[v]` says whether the village is finished. Villages are numbered from 0. A road `[a, b, length]` of `roads` works in both directions.',
    'Now it is your turn, for one step. Among the villages that have a length but no tick, take the one with the smallest length, and of several the one with the smallest number. Look at all its roads: if the way over it is shorter than what stands at the other end, or if nothing stands there yet, write the new length there.',
    'A village with a tick keeps its number, even if your colleague has made a mistake. Return the lengths after this step. If there is no village to take, nothing changes.',
  ],
  call: {
    name: 'nextStep',
    takes: {
      known: { type: 'int[]', label: 'Lengths so far', min: -1, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      ticked: { type: 'bool[]', label: 'Ticks', least: 1, upTo: 100000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (two villages, length)', min: 0, max: 1000000000, least: 0, upTo: 200000, most: 9 },
    },
    gives: 'int[]',
    valid({ known, ticked, roads }) {
      const n = known.length
      if (ticked.length !== n) return 'There has to be one tick, true or false, for each length.'
      const v = ticked.findIndex((x, i) => x && known[i] < 0)
      if (v >= 0) return `Village ${v} has a tick but no length.`
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two villages and a length, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no village ${Math.max(road[0], road[1])}. With ${n} villages the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from village ${road[0]} to itself.`
        if (road[2] < 1) return 'Each road is at least 1 long.'
      }
    },
  },
  examples: [
    { in: { known: [7, 3, 9, -1, 0, -1], ticked: [false, true, false, false, true, false], roads: FIRST }, out: [7, 3, 8, 13, 0, -1], why: 'Village 0 is the nearest without a tick, 7 away. Over it, village 2 is only 7 + 1 = 8 away, and village 3 gets its first length, 7 + 6 = 13.' },
    { in: { known: [0, -1, -1], ticked: [true, false, false], roads: [[1, 2, 4]] }, out: [0, -1, -1], why: 'The only village with a length has its tick already. So there is none to take, and the sheet stays as it is.' },
    { in: { known: [5, 0, 5, 12], ticked: [false, true, false, false], roads: [[0, 3, 9], [2, 3, 1], [1, 0, 5], [1, 2, 5]] }, out: [5, 0, 5, 12], why: 'The villages 0 and 2 are both 5 away, so 0 is taken. The way over it to village 3 is 14 long, and the 12 is better.' },
  ],
  limits: [
    { is: '1 to 100,000 villages', so: 'Comparing each village with each other one would take 10 billion steps. One walk along the sheet takes 100,000.' },
    { is: '0 to 200,000 roads', so: 'Only the roads of one village matter, but a single walk through the list is fine.' },
    { is: 'Each length is at most 1,000,000,000', so: 'The sum of two of them is 2 billion, and that just fits into a 32-bit number.' },
  ],
  hints: [
    'The step has two halves. First find the village, and only then look at roads.',
    'While you look for the smallest length, leave out two kinds of villages: those with a tick and those with -1.',
    'At the other end of a road three things are possible: a tick, a -1, or a length to compare with.',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'villages, roads, lengths so far' }, sheet: { type: 'grid', label: 'the sheet' } },
    *steps({ known, ticked, roads }) {
      const ticks = ticksOf(ticked), after = known.slice(), draw = (say, tone = {}, paths = {}, cells = {}) => ({ say, map: { ...picture(roads, after), tone: { good: ticks, ...tone }, paths }, sheet: sheet(after, ticked, cells) })
      yield draw('The sheet as your colleague left it. A question mark stands for -1, no way found yet.')
      yield draw('The villages 1 and 4 have a tick. Their lengths are final.', {}, {}, { good: [[0, 1], [0, 4], [1, 1], [1, 4]] })
      yield draw('Of the others, village 0 has the smallest length, 7. Take this one.', { now: [0] }, {}, { now: [[0, 0]] })
      after[2] = 8
      yield draw('Over village 0 it is 7 + 1 = 8 to village 2. That is less than 9.', { now: [0, 2] }, { now: [[2, 0]] }, { now: [[0, 2]] })
      after[3] = 13
      yield draw('Village 3 had no length. Now it gets 7 + 6 = 13.', { now: [0, 3] }, { now: [[0, 3]] }, { now: [[0, 3]] })
      yield draw('That was the step. Village 5 has to wait, although 13 + 1 could be worked out now.', { bad: [5] }, { bad: [[3, 5]] }, { bad: [[0, 5]] })
    },
  },
  hidden: [
    { name: 'A single village', in: { known: [0], ticked: [true], roads: [] }, breaks: 'Reading the length of a village that was never found. All have their tick, so nothing is left to take.' },
    { name: 'The rest is out of reach', in: { known: [0, -1, -1, -1], ticked: [true, false, false, false], roads: [[1, 2, 3], [3, 2, 1]] }, breaks: 'Taking -1 for the smallest length. Then village 1 would be finished without a way to it, and 2 would get a length.', catches: ['Takes -1 for a very short way'] },
    { name: 'The smallest length has a tick', in: { known: [0, 4, 6], ticked: [true, false, false], roads: [[0, 1, 4], [0, 2, 6], [1, 2, 1]] }, breaks: 'Taking the smallest number on the sheet. That is village 0, which is done, and the way over village 1 is missed.', catches: ['Takes a village that is finished already'] },
    { name: 'Two are equally near', in: { known: [6, 2, 2, 0], ticked: [false, false, false, true], roads: [[3, 1, 2], [3, 2, 2], [1, 0, 3], [2, 0, 1]] }, breaks: 'Taking the later of two equal villages. Village 1 comes first, and over it village 0 is 5 away, not 3.', catches: ['Takes the last one of several equally near'] },
    { name: 'The colleague made a mistake', in: { known: [0, 9, 2], ticked: [true, true, false], roads: [[2, 1, 3], [0, 2, 2]] }, breaks: 'Changing a village with a tick. The way over village 2 would be 5 long, but the 9 has to stay.', catches: ['Changes villages with a tick'] },
    { name: 'The first length for a village', in: { known: [0, -1], ticked: [false, false], roads: [[1, 0, 1000000000]] }, breaks: 'Asking only whether the new length is less than the old one. No length is less than -1, so village 1 would stay empty.', catches: ['Leaves villages without a length empty', 'Uses each road from its first village only'] },
    { name: 'Two roads to the same village', in: { known: [3, 8], ticked: [false, false], roads: [[0, 1, 2], [0, 1, 4]] }, breaks: 'Comparing with the sheet from before the step. After the road with 2 village 1 has 5, and 7 is no improvement on that.', catches: ['Compares with the old sheet only'] },
    { name: 'The longest lengths', in: { known: [1000000000, -1], ticked: [false, false], roads: [[0, 1, 1000000000]] }, breaks: 'Using 1,000,000,000 as a sign for "no length yet". Here it is a real length, and village 1 is 2,000,000,000 away.', catches: ['Leaves villages without a length empty'] },
    { name: 'Three are equally near', in: { known: [-1, 4, 4, 4], ticked: [false, false, false, false], roads: [[1, 0, 7], [2, 0, 2], [3, 0, 1]] }, breaks: 'Looking for the best of the three. The rule says village 1, so the new length is 11, although village 3 would give 5.', catches: ['Takes the last one of several equally near', 'Goes on from every village without a tick'] },
    { name: 'A short road, then a long one', in: { known: [9, 2, -1], ticked: [false, false, false], roads: [[1, 2, 3], [2, 1, 8], [0, 1, 1]] }, breaks: 'Taking village 2 for empty a second time. The first road has given it a 5, and the 10 of the second must not replace that.', catches: ['Compares with the old sheet only'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going on from every village without a tick. Only the nearest one is allowed to hand on its length in this step.', catches: ['Goes on from every village without a tick'] },
    { name: 'Largest size, all roads at one village', size: 200000, make: (r, m) => { const n = Math.min(100000, Math.max(2, m >> 1)), middle = n >> 1; return { known: range(0, n).map((v) => (v === middle ? 1 : -1)), ticked: Array(n).fill(false), roads: range(0, m).map((i) => { const v = (middle + 1 + (i % (n - 1))) % n, length = r.int(1, 1000000); return i % 2 ? [middle, v, length] : [v, middle, length] }) } }, breaks: 'Forgetting that one village can have all roads. Each of the 99,999 others gets its first length, and two roads lead to each.', catches: ['Leaves villages without a length empty', 'Compares with the old sheet only'] },
    { name: 'Largest size, only the last one is open', size: 100000, make: (r, n) => ({ known: range(0, n).map((v) => (v === n - 1 ? 1000000000 : r.int(0, 1000))), ticked: range(0, n).map((v) => v < n - 1), roads: range(0, n - 1).map((v) => [v, n - 1, 1]) }), want: ({ known }) => known, breaks: 'Taking a small number that is ticked. Only village 99,999 is open, and it makes nothing shorter.', catches: ['Takes a village that is finished already'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(100000, Math.max(2, n >> 1)); return { ...state(r, size, 1000000), roads: r.list(n, () => { const a = r.int(0, size - 1); return [a, (a + r.int(1, size - 1)) % size, r.int(1, 1000)] }) } }
    const few = r.int(3, 6), pairs = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(1, 7))
    return { ...state(r, few, 12), roads: pairs.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 6)] : [b, a, r.int(1, 6)])) }
  },
  worst: (n) => ({ known: range(0, n).map((v) => n - v), ticked: Array(n).fill(false), roads: range(0, n - 1).map((v) => [n - 1, v, 1]) }),

  approaches: [
    {
      id: 'sort-the-open-ones',
      name: 'Sort the open villages by their length',
      time: 'O(n log n + m)', space: 'O(n)',
      cost: 'Sorting up to 100,000 open villages takes about 1.7 million comparisons. The walk through the m roads comes on top.',
      idea: [
        'Collect all villages that have a length and no tick, each as a pair of its length and its number. Sort these pairs. The first one is the nearest, and of equals the one with the smallest number, because pairs are compared by their second entry when the first is equal.',
        'Then go through the roads. Where one ends at this village, compare the way over it with what stands at the other end.',
      ],
      right: 'The list contains just the villages that may be taken, and sorting puts the required one in front. Roads that do not touch it cannot matter in this step. Of several roads to the same village the shortest wins, as each is compared with the newest number.',
      use: 'When you want to see in which order the villages would come next. For a single step it does more than needed.',
      views: { order: { type: 'row', label: 'length: village, nearest first' }, map: { type: 'graph', label: 'villages, roads, lengths so far' } },
      *steps({ known, ticked, roads }) {
        const ticks = ticksOf(ticked), after = known.slice(), open = range(0, known.length).filter((v) => known[v] >= 0 && !ticked[v]), label = (v) => `${known[v]}: ${v}`
        const draw = (at, say, vars, cells, lit = {}, tone = {}, paths = {}) => ({ at, say, vars, order: { cells: cells.map(label), tone: lit }, map: { ...picture(roads, after), tone: { good: ticks, ...tone }, paths } })
        yield draw('collect', open.length ? `Open are the villages with a length but no tick: ${listed(open)}. Each goes into a list, its length first.` : 'No village has a length and no tick.', {}, open)
        if (!open.length) { yield draw('none', 'There is no village to take, so the sheet stays as it is.', {}, open); return after }
        open.sort((a, b) => known[a] - known[b] || a - b)
        const near = open[0]
        yield draw(['sort', 'take'], `Sorted by length. In front stands village ${near} with ${known[near]}, so it is the one to take.`, { near }, open, { now: [0] }, { now: [near] })
        for (const [a, b, length] of roads) {
          if (a !== near && b !== near) continue
          const other = a === near ? b : a, sum = known[near] + length, old = after[other]
          if (ticked[other]) { yield draw('road', `The road to village ${other}: it has a tick, so nothing changes there.`, { near, other }, open, { now: [0] }, { now: [near] }, { bad: [[a, b]] }); continue }
          const better = old < 0 || sum < old
          if (better) after[other] = sum
          yield draw(['road', ...(better ? ['better'] : [])], `To village ${other} it is ${known[near]} + ${length} = ${sum}. ${old < 0 ? 'It had no length yet.' : better ? `That is less than ${old}.` : `The ${old} that stands there is no worse.`}`, { near, other }, open, { now: [0] }, { now: [near, other] }, { now: [[a, b]] })
        }
        yield draw('end', `All roads are read. The new lengths are ${after.join(', ')}.`, {}, open, {}, { now: [near] })
        return after
      },
      code: {
        python: `
def next_step(known, ticked, roads):
    after = known[:]
    waiting = [(d, v) for v, d in enumerate(known) if d >= 0 and not ticked[v]]    #@ collect
    if not waiting:
        return after                                 #@ none
    waiting.sort()                                   #@ sort
    d, near = waiting[0]                             #@ take

    for a, b, length in roads:
        if a != near and b != near:
            continue
        other = b if a == near else a                #@ road
        if ticked[other]:                            #@ road
            continue
        if after[other] < 0 or d + length < after[other]:
            after[other] = d + length                #@ better
    return after                                     #@ end
`,
        js: `
function nextStep(known, ticked, roads) {
  const after = known.slice(), waiting = [];
  known.forEach((d, v) => {                          //@ collect
    if (d >= 0 && !ticked[v]) waiting.push([d, v]);  //@ collect
  });
  if (waiting.length === 0) return after;            //@ none
  waiting.sort((x, y) => x[0] - y[0] || x[1] - y[1]);    //@ sort
  const [d, near] = waiting[0];                      //@ take

  for (const [a, b, length] of roads) {
    if (a !== near && b !== near) continue;
    const other = a === near ? b : a;                //@ road
    if (ticked[other]) continue;                     //@ road
    if (after[other] < 0 || d + length < after[other]) {
      after[other] = d + length;                     //@ better
    }
  }
  return after;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextStep(int[] known, boolean[] ticked, int[][] roads) {
    int[] after = known.clone();
    List<Integer> waiting = new ArrayList<>();
    for (int v = 0; v < known.length; v++) {         //@ collect
      if (known[v] >= 0 && !ticked[v]) waiting.add(v);         //@ collect
    }
    if (waiting.isEmpty()) return after;             //@ none
    waiting.sort((x, y) -> known[x] != known[y] ? known[x] - known[y] : x - y);    //@ sort
    int near = waiting.get(0), d = known[near];      //@ take

    for (int[] road : roads) {
      if (road[0] != near && road[1] != near) continue;
      int other = road[0] == near ? road[1] : road[0];         //@ road
      if (ticked[other]) continue;                   //@ road
      if (after[other] < 0 || d + road[2] < after[other]) {
        after[other] = d + road[2];                  //@ better
      }
    }
    return after;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> nextStep(const vector<int>& known, const vector<bool>& ticked,
                     const vector<vector<int>>& roads) {
  vector<int> after = known;
  vector<pair<int, int>> waiting;
  for (int v = 0; v < (int)known.size(); v++) {      //@ collect
    if (known[v] >= 0 && !ticked[v]) waiting.push_back({known[v], v});    //@ collect
  }
  if (waiting.empty()) return after;                 //@ none
  sort(waiting.begin(), waiting.end());              //@ sort
  auto [d, near] = waiting[0];                       //@ take

  for (const auto& road : roads) {
    if (road[0] != near && road[1] != near) continue;
    int other = road[0] == near ? road[1] : road[0];           //@ road
    if (ticked[other]) continue;                     //@ road
    if (after[other] < 0 || d + road[2] < after[other]) {
      after[other] = d + road[2];                    //@ better
    }
  }
  return after;                                      //@ end
}
`,
      },
    },
    {
      id: 'one-look-for-the-nearest',
      name: 'One look for the nearest, one at the roads',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'One walk along the n villages and one through the m roads. Besides the copy of the sheet only the number of the best village is kept.',
      idea: [
        'To know the nearest village nobody has to sort. Walk along the sheet once and remember the best one so far. Villages with a tick or without a length are passed over. Only a smaller length replaces the best, so of equals the first one stays.',
        'Then walk through the roads and hand on the length of this village to its neighbours.',
        'Think of a circle around the dairy that grows. Inside lie the villages with a tick. The next one the circle touches is the nearest open one, and from there a few new ways come into sight.',
      ],
      right: 'The best village so far is always the right one among those already seen, and after the last one it is the right one of all. In a sheet without mistakes its length is final, too: any other way to it would have to leave the ticked villages over some open one, and that is at least as far away already.',
      use: 'This step again and again, with a tick after each, is Dijkstra\'s algorithm. For a dense network it is used just like this, for a thin one a heap finds the nearest village faster.',
      views: { circle: { type: 'line', label: 'how far from the dairy' }, map: { type: 'graph', label: 'villages, roads, lengths so far' }, sheet: { type: 'grid', label: 'the sheet' } },
      *steps({ known, ticked, roads }) {
        const ticks = ticksOf(ticked), after = known.slice(), edge = lastTick(known, ticked)
        let near = -1
        const draw = (at, say, vars, { tone = {}, paths = {}, cells = {}, reach = edge, points = {} } = {}) => ({ at, say, vars, circle: circle(after, ticked, reach, points), map: { ...picture(roads, after), tone: { good: ticks, ...tone }, paths }, sheet: sheet(after, ticked, cells) })
        yield draw('begin', `${ticks.length ? `The circle has reached ${ticks.length === 1 ? 'one village' : `${ticks.length} villages`} so far, those with a tick.` : 'No village has a tick yet.'} Which one comes next?`, { near })
        const empty = []
        for (const v of range(0, known.length)) {
          if (ticked[v]) continue
          if (known[v] < 0) { empty.push(v); continue }
          const old = near, better = near < 0 || known[v] < known[near]
          if (better) near = v
          yield draw(['look', ...(better ? ['nearer'] : [])], old < 0 ? `Village ${v} is open and has a length, ${known[v]}. It is the best so far.` : better ? `Village ${v} has ${known[v]}, less than ${known[old]}. Now it is the best.` : `Village ${v} has ${known[v]}. That is no less than ${known[near]}, so ${near} stays.`, { near, v }, { tone: { now: [v] }, cells: { now: [[0, v]] }, points: { now: [known[v]] } })
        }
        if (near < 0) { yield draw('none', `${empty.length ? `${empty.length === 1 ? 'The village' : 'The villages'} without a tick ${empty.length === 1 ? 'has' : 'have'} no length either` : 'All villages have a tick'}. Nothing can be taken, the sheet stays.`, { near }); return after }
        const d = known[near]
        yield draw('take', `The circle grows to ${d} and touches village ${near}. No other open village is nearer, so there is no shorter way to it.`, { near, d }, { tone: { now: [near] }, cells: { now: [[0, near]] }, reach: Math.max(edge, d), points: { now: [d] } })
        for (const [a, b, length] of roads) {
          if (a !== near && b !== near) continue
          const other = a === near ? b : a, sum = d + length, old = after[other]
          if (ticked[other]) { yield draw(['road', 'keep'], `Village ${other} lies inside the circle. It has a tick and keeps its ${old}.`, { near, d, other }, { tone: { now: [near] }, paths: { bad: [[a, b]] }, cells: { bad: [[0, other]] }, reach: Math.max(edge, d) }); continue }
          const better = old < 0 || sum < old
          if (better) after[other] = sum
          yield draw(['road', ...(better ? ['better'] : [])], `To village ${other} over ${near}: ${d} + ${length} = ${sum}. ${old < 0 ? 'The first way there is found.' : better ? `It was ${old} before.` : `There is a way of ${old} already, so nothing changes.`}`, { near, d, other }, { tone: { now: [near, other] }, paths: { now: [[a, b]] }, cells: { now: [[0, other]] }, reach: Math.max(edge, d), points: { now: [after[other]] } })
        }
        yield draw('end', `The step is done: ${after.join(', ')}.`, {}, { tone: { now: [near] }, reach: Math.max(edge, d) })
        return after
      },
      code: {
        python: `
def next_step(known, ticked, roads):
    near = -1                                        #@ begin
    for v in range(len(known)):
        if known[v] < 0 or ticked[v]:
            continue
        if near < 0 or known[v] < known[near]:       #@ look
            near = v                                 #@ nearer

    after = known[:]
    if near < 0:
        return after                                 #@ none
    d = known[near]                                  #@ take
    for a, b, length in roads:
        if a != near and b != near:
            continue
        other = b if a == near else a                #@ road
        if ticked[other]:
            continue                                 #@ keep
        if after[other] < 0 or d + length < after[other]:
            after[other] = d + length                #@ better
    return after                                     #@ end
`,
        js: `
function nextStep(known, ticked, roads) {
  let near = -1;                                     //@ begin
  for (let v = 0; v < known.length; v++) {
    if (known[v] < 0 || ticked[v]) continue;
    if (near < 0 || known[v] < known[near]) {        //@ look
      near = v;                                      //@ nearer
    }
  }

  const after = known.slice();
  if (near < 0) return after;                        //@ none
  const d = known[near];                             //@ take
  for (const [a, b, length] of roads) {
    if (a !== near && b !== near) continue;
    const other = a === near ? b : a;                //@ road
    if (ticked[other]) continue;                     //@ keep
    if (after[other] < 0 || d + length < after[other]) {
      after[other] = d + length;                     //@ better
    }
  }
  return after;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] nextStep(int[] known, boolean[] ticked, int[][] roads) {
    int near = -1;                                   //@ begin
    for (int v = 0; v < known.length; v++) {
      if (known[v] < 0 || ticked[v]) continue;
      if (near < 0 || known[v] < known[near]) {      //@ look
        near = v;                                    //@ nearer
      }
    }

    int[] after = known.clone();
    if (near < 0) return after;                      //@ none
    int d = known[near];                             //@ take
    for (int[] road : roads) {
      int a = road[0], b = road[1], length = road[2];
      if (a != near && b != near) continue;
      int other = a == near ? b : a;                 //@ road
      if (ticked[other]) continue;                   //@ keep
      if (after[other] < 0 || d + length < after[other]) {
        after[other] = d + length;                   //@ better
      }
    }
    return after;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextStep(const vector<int>& known, const vector<bool>& ticked,
                     const vector<vector<int>>& roads) {
  int near = -1;                                     //@ begin
  for (int v = 0; v < (int)known.size(); v++) {
    if (known[v] < 0 || ticked[v]) continue;
    if (near < 0 || known[v] < known[near]) {        //@ look
      near = v;                                      //@ nearer
    }
  }

  vector<int> after = known;
  if (near < 0) return after;                        //@ none
  int d = known[near];                               //@ take
  for (const auto& road : roads) {
    int a = road[0], b = road[1], length = road[2];
    if (a != near && b != near) continue;
    int other = a == near ? b : a;                   //@ road
    if (ticked[other]) continue;                     //@ keep
    if (after[other] < 0 || d + length < after[other]) {
      after[other] = d + length;                     //@ better
    }
  }
  return after;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes a village that is finished already', js: changed({ may: 'known[v] >= 0' }) },
    { name: 'Leaves villages without a length empty', js: changed({ better: 'sum < known[other]' }) },
    { name: 'Takes -1 for a very short way', js: changed({ may: '!ticked[v]' }) },
    {
      name: 'Goes on from every village without a tick',
      js: `
function nextStep(known, ticked, roads) {
  const after = known.slice();
  for (const [x, y, length] of roads) for (const [a, b] of [[x, y], [y, x]]) {
    if (known[a] < 0 || ticked[a] || ticked[b]) continue;
    if (after[b] < 0 || known[a] + length < after[b]) after[b] = known[a] + length;
  }
  return after;
}
`,
    },
    { name: 'Changes villages with a tick', js: changed({ keep: '' }) },
    { name: 'Takes the last one of several equally near', js: changed({ less: 'known[v] <= known[near]' }) },
    { name: 'Uses each road from its first village only', js: changed({ ends: 'a === near ? b : -1' }) },
    { name: 'Compares with the old sheet only', js: changed({}).replace('after[other] < 0 || sum < after[other]', 'known[other] < 0 || sum < known[other]') },
  ],
  mistakes: [
    { title: 'Choosing among all villages', text: 'The smallest number on the sheet is nearly always that of the dairy itself. It has had its turn. Only villages without a tick are in question, otherwise the same step is done for ever.', wrong: 'Takes a village that is finished already', shows: { known: [0, 3, 9], ticked: [true, false, false], roads: [[1, 2, 2]] } },
    { title: 'Forgetting that -1 is no length', text: 'A -1 is smaller than every real length. So it wins when you look for the nearest village, and no new length is ever less than it. Ask for it first, in both places.', wrong: 'Leaves villages without a length empty', shows: { known: [4, -1], ticked: [false, false], roads: [[0, 1, 2]] } },
    { title: 'Doing more than one village', text: 'It is tempting to hand on all open lengths at once. But a length that is not the smallest may still shrink, and everything that was built on it would have to be done again.', wrong: 'Goes on from every village without a tick', shows: { known: [1, 5, -1], ticked: [false, false, false], roads: [[1, 2, 2]] } },
    { title: 'Comparing with an old copy', text: 'If two roads lead to the same village, the second one has to beat what the first one has just written, not the number from before the step.', wrong: 'Compares with the old sheet only', shows: { known: [1, 9], ticked: [false, false], roads: [[0, 1, 2], [0, 1, 5]] } },
  ],
  questions: [
    { q: 'Why may the nearest open village be ticked at once?', a: 'Any other way to it has to leave the ticked villages somewhere, and the first village outside is an open one. That one is at least as far away already, and the rest of the way adds something. So no such way is shorter.' },
    { q: 'How often is this step repeated?', a: 'Until no open village has a length. Each step ticks one village, so there are at most as many steps as villages. What has no length then cannot be reached at all.' },
    { q: 'Does it still work if a road has a negative length?', a: 'No. Then a village that is farther away can lead to a shorter way to a nearer one, and a tick would be set too early. For such networks one goes through all roads in rounds.' },
    { q: 'Where does a heap come in?', a: 'It replaces the walk along the sheet. A heap hands out the smallest length in about log n steps, which pays off when there are many villages and only a few roads at each.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'walk-a-graph-in-rings', 'towns-within-a-distance'],
}
