const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const cars = (k) => (k === 1 ? '1 car' : `${k} cars`)
const stewards = (k) => (k === 1 ? '1 steward' : `${k} stewards`)
const nameOf = ([a, b]) => `${a}–${b}`
const sum = (roads) => roads.reduce((s, r) => s + r[2], 0)
// "4 + 2 = 6 stewards", or only the sum when there is nothing to add or too much
const bill = (roads) => (roads.length > 1 && roads.length < 5 ? `${roads.map((r) => r[2]).join(' + ')} = ${stewards(sum(roads))}` : stewards(sum(roads)))
const named = (roads) => (roads.length > 4 ? `${roads.length} roads` : list(roads.map(nameOf)))
// The first sample: the exit on the left, the market on the right, two ways above and below
const SPOTS = { '[[4,0,3],[4,3,4],[2,0,5],[3,2,3],[5,3,2],[2,1,4],[5,1,6]]': [[1.1, 0], [3.6, 1], [2.5, 0], [1.1, 2], [0, 1], [2.5, 2]] }
// Line 2 · i leads from a to b over road i, line 2 · i + 1 the other way
function netOf(n, roads) {
  const to = [], room = [], out = upTo(n).map(() => [])
  for (const [a, b, price] of roads) { out[a].push(to.length); to.push(b); out[b].push(to.length); to.push(a); room.push(price, price) }
  return { to, room, out }
}
function painter(n, roads, net) {
  const nodes = upTo(n), pos = SPOTS[JSON.stringify(roads)]
  return (tone = {}, paths = {}) => ({ nodes, pos, tone, paths: Object.fromEntries(Object.entries(paths).map(([k, rs]) => [k, rs.map(([a, b]) => [a, b])])), edges: roads.map(([a, b, price], i) => [a, b, net ? `${Math.abs(price - net.room[2 * i])}/${price}` : price]) })
}
const ends = (net, e) => [net.to[e ^ 1], net.to[e]]
const isCut = (n, roads, start, goal, closed) => {
  const shut = new Set(closed.flatMap(([a, b]) => [`${a},${b}`, `${b},${a}`])), near = upTo(n).map(() => [])
  for (const [a, b] of roads) if (!shut.has(`${a},${b}`)) { near[a].push(b); near[b].push(a) }
  const seen = new Set([start])
  for (const x of seen) for (const y of near[x]) seen.add(y)
  return !seen.has(goal)
}
function rightOne(got, want, { n, roads, start, goal }) {
  const price = new Map(roads.flatMap(([a, b, p]) => [[`${a},${b}`, p], [`${b},${a}`, p]])), all = (xs) => xs.reduce((s, r) => s + (price.get(`${r[0]},${r[1]}`) ?? Infinity), 0)
  if (!Array.isArray(got) || got.some((r) => !Array.isArray(r) || r.length !== 2) || new Set(got.map(([a, b]) => (a < b ? `${a},${b}` : `${b},${a}`))).size < got.length) return false
  return all(got) === all(want) && isCut(n, roads, start, goal, got)
}
// The end of the two methods with cars: who is reached, and which roads lead out
function* ending(draw, roads, seen, total, goal) {
  const near = [...seen], cut = roads.filter(([a, b]) => seen.has(a) !== seen.has(b))
  if (!cut.length) { yield draw('end', `From here you cannot get to ${goal}, whatever you do. No road has to be closed.`, { good: near, kept: [goal] }); return cut.map(([a, b]) => [a, b]) }
  yield draw('border', `No car gets through any more. With room left you still reach ${near.length > 5 ? `${near.length} junctions` : list(near)}. All roads that lead out of this part are full: ${named(cut)}.`, { good: near, kept: [goal] }, { now: cut })
  yield draw('end', `Close them: ${bill(cut)}. Fewer cannot be enough, because ${cars(total)} are under way, and each of them would have to be stopped somewhere.`, { good: near, kept: [goal] }, { bad: cut })
  return cut.map(([a, b]) => [a, b])
}

export default {
  rank: 462,
  title: 'Which roads to close at the lowest cost',
  known: ['minimum cut', 'max-flow min-cut theorem', 'capacity scaling'],
  also: ['min cut', 's-t cut', 'cut off the goal from the start', 'network interdiction'],
  level: 'very hard',
  tags: ['flow', 'graph', 'breadth-first search', 'depth-first search', 'bitmask'],
  topics: ['graphs', 'graph-traversal'],
  about: 'No car may get from the motorway to the market square today. Which roads do you close so that the fewest stewards are needed?',

  task: [
    'A town has `n` junctions, numbered from 0 to `n - 1`. A road `[a, b, stewards]` joins the junctions `a` and `b` and can be driven in both directions. To close it takes this number of stewards.',
    'On market day no car may get from junction `start`, the exit of the motorway, to the junction `goal`, the market square. All other traffic does not matter.',
    'Return the roads to close, each as its two junctions `[a, b]`, so that no way is left from `start` to `goal` and as few stewards as possible are needed in all. The order does not matter. If several choices cost the same, any of them is right. If there is no way anyhow, return an empty list.',
  ],
  call: {
    name: 'roadsToClose',
    takes: {
      n: { type: 'int', label: 'Junctions', min: 2, max: 200, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (a, b, stewards)', min: 0, max: 1000, least: 0, upTo: 1000, most: 9 },
      start: { type: 'int', label: 'Start', min: 0, max: 199, most: 6 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 199, most: 6 },
    },
    gives: 'int[][]',
    valid({ n, roads, start, goal }) {
      if (roads.some((r) => r.length !== 3)) return 'Each road needs two junctions and a number of stewards, such as [0, 3, 5].'
      const far = [...roads.flatMap(([a, b]) => [a, b]), start, goal].find((x) => x >= n)
      if (far !== undefined) return `There is no junction ${far}. With ${n} junctions the last one is ${n - 1}.`
      if (roads.some(([a, b]) => a === b)) return 'A road has to lead to another junction.'
      if (roads.some((r) => r[2] < 1)) return 'Every road takes at least 1 steward.'
      if (start === goal) return 'Start and goal have to be two different junctions.'
      if (new Set(roads.map(([a, b]) => (a < b ? a * n + b : b * n + a))).size < roads.length) return 'There may be only one road between two junctions.'
    },
  },
  same: rightOne,
  examples: [
    { in: { n: 6, roads: [[4, 0, 3], [4, 3, 4], [2, 0, 5], [3, 2, 3], [5, 3, 2], [2, 1, 4], [5, 1, 6]], start: 4, goal: 1 }, out: [[2, 1], [5, 3]], why: '4 stewards at 2–1 and 2 at 5–3 make 6. Closing both roads at the exit would take 3 + 4 = 7, both at the market 4 + 6 = 10.' },
    { in: { n: 4, roads: [[0, 1, 8], [1, 3, 5], [0, 2, 1], [2, 3, 7], [1, 2, 3]], start: 0, goal: 3 }, out: [[0, 1], [0, 2]], why: '8 + 1 = 9 stewards. The roads 1–3, 0–2 and 1–2 take 5 + 1 + 3 = 9 as well, so this is another right answer.' },
    { in: { n: 5, roads: [[0, 1, 4], [2, 3, 6], [4, 3, 1]], start: 0, goal: 3 }, out: [], why: 'From 0 you only get to 1. The market is safe without anybody.' },
  ],
  limits: [
    { is: '2 to 200 junctions, 0 to 1,000 roads', so: 'There are more ways through the town than you could ever list, and more sets of roads too.' },
    { is: '1 to 1,000 stewards for a road', met: ({ roads }) => roads.some((r) => r[2] === 1000), so: 'What a method costs should hardly grow with these numbers, so that roads for 1,000 are only a little slower than roads for 1.' },
  ],
  hints: [
    'After closing, some junctions can still be reached from the start and the others cannot. Which roads have to be closed if you know these two parts?',
    'Imagine that a road for 4 stewards lets through 4 cars a minute. If 6 cars a minute can get from start to goal on ways side by side, what does that say about the number of stewards?',
    'Send as many cars as possible, until every way has a full road on it. Then see how far you still get from the start over roads with room.',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'number at a road: stewards to close it' } },
    *steps({ n, roads, start, goal }) {
      const paint = painter(n, roads), base = { good: [start], kept: [goal] }, draw = (say, tone = base, paths = {}) => ({ say, town: paint(tone, paths) })
      yield draw('A town with six junctions. The motorway ends at 4, the market is at 1. The number at a road says how many stewards it takes to close it.')
      yield draw('Wanted are the roads to close so that no way leads from 4 to 1 any more, with as few stewards as possible.')
      yield draw('Say 2–1 is closed. That is not enough: a way over 3 and 5 is still open.', { ...base, now: [3, 5] }, { bad: [[2, 1]], now: [[4, 3], [5, 3], [5, 1]] })
      yield draw('Both roads at the exit: now nobody gets through, but it takes 3 + 4 = 7 stewards. It can be done with fewer.', base, { bad: [[4, 0], [4, 3]] })
      yield draw('With 2–1 and 5–3 closed, cars still get to 0, 3 and 2, but not to the market. That takes 4 + 2 = 6 stewards.', { good: [4, 0, 3, 2], kept: [1] }, { bad: [[2, 1], [5, 3]] })
      yield draw('Less than 6 is impossible. So the answer is the list of these two roads: [2, 1] and [5, 3].', base, { bad: [[2, 1], [5, 3]] })
    },
  },
  hidden: [
    { name: 'No roads', in: { n: 2, roads: [], start: 1, goal: 0 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A single road', in: { n: 2, roads: [[1, 0, 1000]], start: 0, goal: 1 }, breaks: 'Code that lets cars drive only in the direction in which a road is written.', catches: ['Lets cars drive only in the direction in which a road is written'] },
    { name: 'One narrow place for all', in: { n: 7, roads: [[0, 1, 9], [0, 2, 8], [1, 3, 7], [2, 3, 6], [3, 4, 5], [4, 5, 9], [4, 6, 9], [5, 6, 9]], start: 0, goal: 6 }, breaks: 'Code that closes all roads at the start or all roads at the goal.', catches: ['Closes all roads at the start or all roads at the goal'] },
    { name: 'A road is used against its writing', in: { n: 4, roads: [[1, 0, 4], [2, 1, 3], [3, 2, 5]], start: 0, goal: 3 }, breaks: 'Code that closes all roads at the start or all roads at the goal, or that lets cars drive only in the direction in which a road is written.', catches: ['Closes all roads at the start or all roads at the goal', 'Lets cars drive only in the direction in which a road is written'] },
    { name: 'A dead end costs nothing', in: { n: 5, roads: [[0, 1, 2], [1, 2, 6], [1, 3, 9], [3, 4, 9], [0, 2, 3]], start: 0, goal: 2 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'A cheap road that does not help', in: { n: 5, roads: [[0, 1, 5], [0, 2, 5], [1, 2, 1], [1, 3, 6], [2, 3, 6], [3, 4, 9]], start: 0, goal: 4 }, breaks: 'Code that closes the cheapest road on every way that is still open.', catches: ['Closes the cheapest road on every way that is still open', 'Closes every full road, not only those at the border'] },
    { name: 'Two full roads in a row', in: { n: 5, roads: [[0, 1, 3], [1, 2, 3], [2, 4, 5], [0, 3, 2], [3, 4, 2], [2, 3, 4]], start: 0, goal: 4 }, breaks: 'Code that closes every full road, not only those at the border.', catches: ['Closes the cheapest road on every way that is still open', 'Closes every full road, not only those at the border'] },
    { name: 'Cars have to change their way', in: { n: 6, roads: [[0, 1, 2], [0, 2, 2], [1, 3, 2], [1, 4, 2], [2, 3, 2], [3, 5, 2], [4, 5, 2]], start: 0, goal: 5 }, breaks: 'Code that closes every full road, not only those at the border.', catches: ['Closes every full road, not only those at the border'] },
    { name: 'Cars turn round and more follow', in: { n: 7, roads: [[0, 1, 2], [1, 2, 2], [2, 6, 2], [0, 3, 3], [3, 4, 3], [4, 2, 3], [1, 5, 4], [5, 6, 4]], start: 0, goal: 6 }, breaks: 'Code that closes the cheapest road on every way that is still open, or that lets cars drive only in the direction in which a road is written.', catches: ['Closes the cheapest road on every way that is still open', 'Closes every full road, not only those at the border', 'Lets cars drive only in the direction in which a road is written'] },
    { name: 'Random, size 200', size: 200, make: 'random', breaks: 'Ways that are right but too slow. “Try every border through the town” runs out of time here.', catches: ['try-every-border', 'Closes the cheapest road on every way that is still open', 'Closes every full road, not only those at the border', 'Lets cars drive only in the direction in which a road is written'] },
    { name: 'Hardest, size 200', size: 200, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every border through the town” runs out of time here.', catches: ['try-every-border', 'Closes all roads at the start or all roads at the goal', 'Closes every full road, not only those at the border', 'Lets cars drive only in the direction in which a road is written'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 6), roads = new Map(), mix = r.shuffle(upTo(size)), most = n ? 5 * n : 9
    const add = (a, b, price) => { if (a !== b) roads.set(Math.min(a, b) * size + Math.max(a, b), r.chance(0.5) ? [mix[a], mix[b], price] : [mix[b], mix[a], price]) }
    for (let tries = n ? 5 * n : r.int(size - 1, most); tries > 0; tries--) { const a = r.int(0, size - 1); add(a, Math.min(size - 1, a + r.int(1, n ? 12 : 3)), n ? r.int(1, 1000) : r.int(1, 9)) }
    return { n: size, roads: r.shuffle([...roads.values()]), start: mix[0], goal: mix[size - 1] }
  },
  // Rows of junctions one behind the other, each with roads to several of the next row
  worst(n) {
    const wide = Math.max(1, Math.floor(Math.sqrt(n - 2))), rows = Math.max(1, Math.floor((n - 2) / wide)), roads = [], at = (i, k) => 1 + i * wide + k
    for (let k = 0; k < wide; k++) {
      roads.push([0, at(0, k), 1000], [at(rows - 1, k), n - 1, 1000])
      for (let i = 0; i + 1 < rows; i++) for (let s = 0; s < Math.min(wide, 5); s++) roads.push([at(i, k), at(i + 1, (k + s) % wide), 1 + ((i * 131 + k * 37 + s * 71) % 300)])
    }
    for (let k = 1; roads.length < 5 * n && k < n - 2; k++) if (k % wide) roads.push([k, k + 1, 7 + (k % 5)])
    return { n, roads, start: 0, goal: n - 1 }
  },

  approaches: [
    {
      id: 'try-every-border',
      name: 'Try every border through the town',
      time: 'O(m · 2ⁿ)', space: 'O(n + m)',
      cost: 'Every junction besides start and goal is on this side of the border or beyond it. That makes 2ⁿ⁻² borders, and for each one all m roads are looked at.',
      idea: [
        'Do not choose roads, choose a **border**. On the near side are the start and perhaps other junctions, on the far side the goal and the rest. Then nothing is left to decide: every road that crosses the border has to be closed, and no other one.',
        'Go through all ways to share out the junctions. For each one add up the stewards of the roads that cross, and remember the cheapest border.',
      ],
      right: 'Take the best choice of roads and look who can still be reached from the start. That is a near side, and all roads that lead out of it must be closed. So the best choice is found at this border. The other way round, every border separates start and goal, so no wrong answer can come up.',
      use: 'For up to about twenty junctions. And the picture of the border is worth keeping, because the quick methods find such a border too.',
      views: { town: { type: 'graph', label: 'green: near side, orange: roads that cross' } },
      *steps({ n, roads, start, goal }) {
        const paint = painter(n, roads)
        let best = null, tried = 0
        const vars = () => ({ fewest: best ? sum(best) : '∞' })
        yield { at: 'next', say: `Wanted is the cheapest border between ${start} and ${goal}. Every other junction can be on the near side or on the far side, so go through all possibilities.`, vars: vars(), town: paint({ good: [start], kept: [goal] }) }
        for (let set = 0; set < 2 ** n; set++) {
          if (!((set >> start) & 1) || (set >> goal) & 1) continue
          const near = upTo(n).filter((v) => (set >> v) & 1), across = roads.filter(([a, b]) => near.includes(a) !== near.includes(b)), total = sum(across), better = !best || total < sum(best)
          const first = `Near side: ${list(near)}. ${across.length ? `${across.length > 4 ? `${across.length} roads cross` : `Across ${across.length > 1 ? 'lead' : 'leads'} ${named(across)}`}: ${bill(across)}` : 'No road leads across'}.`, last = !best ? ' The first border, so remember it.' : better ? ` Fewer than ${sum(best)}, so remember it.` : ` Not better than ${sum(best)}.`
          if (better) best = across
          tried++
          yield { at: better ? ['border', 'better'] : 'border', say: first + last, vars: vars(), town: paint({ good: near, kept: [goal] }, { now: across }) }
        }
        yield { at: 'end', say: best.length ? `All ${tried} ${tried === 1 ? 'border has' : 'borders have'} been looked at. Close ${named(best)}, with ${stewards(sum(best))}.` : 'There is a border without any road across. Nothing has to be closed.', vars: vars(), town: paint({ good: [start], kept: [goal] }, { bad: best }) }
        return best.map(([a, b]) => [a, b])
      },
      code: {
        python: `
def roads_to_close(n, roads, start, goal):
    best, fewest = [], float("inf")
    for near in range(2 ** n):                 #@ next
        if not near >> start & 1 or near >> goal & 1:
            continue
        across = [road for road in roads       #@ border
                  if (near >> road[0] & 1) != (near >> road[1] & 1)]
        stewards = sum(road[2] for road in across)   #@ border
        if stewards < fewest:
            fewest, best = stewards, across    #@ better
    return [[a, b] for a, b, _ in best]        #@ end
`,
        js: `
function roadsToClose(n, roads, start, goal) {
  let best = [], fewest = Infinity;
  for (let near = 0; near < 2 ** n; near++) {  //@ next
    const isNear = (v) => (near >> v) & 1;
    if (!isNear(start) || isNear(goal)) continue;
    const across = roads.filter(([a, b]) => isNear(a) !== isNear(b));   //@ border
    const stewards = across.reduce((sum, road) => sum + road[2], 0);   //@ border
    if (stewards < fewest) {
      fewest = stewards;                       //@ better
      best = across;                           //@ better
    }
  }
  return best.map(([a, b]) => [a, b]);         //@ end
}
`,
        java: `
class Solution {
  static int[][] roadsToClose(int n, int[][] roads, int start, int goal) {
    long best = 0;
    int fewest = Integer.MAX_VALUE, count = 0;
    for (long near = 0; near < 1L << Math.min(n, 62); near++) {   //@ next
      if ((near >> start & 1) == 0 || (near >> goal & 1) == 1) continue;
      int stewards = 0, across = 0;
      for (int[] road : roads) {
        if ((near >> road[0] & 1) == (near >> road[1] & 1)) continue;   //@ border
        stewards += road[2];                   //@ border
        across++;
      }
      if (stewards < fewest) {
        fewest = stewards;                     //@ better
        best = near;                           //@ better
        count = across;
      }
    }

    int[][] answer = new int[count][];
    int k = 0;
    for (int[] road : roads) {                 //@ end
      if ((best >> road[0] & 1) == (best >> road[1] & 1)) continue;
      answer[k++] = new int[] {road[0], road[1]};   //@ end
    }
    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> roadsToClose(int n, const vector<vector<int>>& roads,
                                 int start, int goal) {
  long long best = 0;
  int fewest = INT_MAX;
  for (long long near = 0; near < 1LL << min(n, 62); near++) {   //@ next
    if (!(near >> start & 1) || (near >> goal & 1)) continue;
    int stewards = 0;
    for (const auto& road : roads) {
      if ((near >> road[0] & 1) != (near >> road[1] & 1)) stewards += road[2];   //@ border
    }
    if (stewards < fewest) {
      fewest = stewards;                       //@ better
      best = near;                             //@ better
    }
  }

  vector<vector<int>> answer;
  for (const auto& road : roads) {             //@ end
    if ((best >> road[0] & 1) == (best >> road[1] & 1)) continue;
    answer.push_back({road[0], road[1]});      //@ end
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'fill-the-roads-with-cars',
      name: 'Fill the roads with cars until none gets through',
      time: 'O(m · F)', space: 'O(n + m)',
      growth: false,
      cost: 'F is the number of stewards in the answer. Every search looks at m roads at most and sends at least one more car, so there are F searches and one that fails.',
      idea: [
        'Turn the question round. Suppose a road for 4 stewards lets through 4 cars a minute. How many cars a minute can get from start to goal? Each of them has to be stopped by some steward, so there must be **at least** as many stewards as cars.',
        'Send cars along any way on which every road has room, until there is none. Where cars run from a to b, a later way may also go from b to a: the two streams swap their rest of the way. So sending x cars from a to b takes x from the room in this direction and adds x to the room in the other.',
        'The last search does not reach the goal, but it still tells something: all junctions it has seen are the near side. Close the roads that lead out of it.',
      ],
      right: 'A road from the near side to the far side is full, or the search would have gone on over it. And no car comes back over such a road, for then there would be room as well. So all cars cross this border exactly once, and it costs exactly as many stewards as there are cars. Less than that cannot be enough, so the border is the cheapest of all.',
      use: 'When the prices are small, for example when every road takes one steward. With prices of 1,000 an unlucky choice of ways can take thousands of searches.',
      views: { town: { type: 'graph', label: 'at a road: cars now / stewards to close it' } },
      *steps({ n, roads, start, goal }) {
        const net = netOf(n, roads), paint = painter(n, roads, net), base = { good: [start], kept: [goal] }
        let total = 0
        const draw = (at, say, tone = base, paths = {}) => ({ at, say, vars: { total }, town: paint(tone, paths) })
        yield draw('begin', `Imagine a road for 4 stewards lets through 4 cars a minute. If 6 cars get from ${start} to ${goal}, fewer than 6 stewards cannot stop them. So send as many as possible.`)
        for (;;) {
          const seen = new Set()
          const find = (at) => {
            if (at === goal) return []
            seen.add(at)
            for (const e of net.out[at]) if (net.room[e] > 0 && !seen.has(net.to[e])) { const rest = find(net.to[e]); if (rest) return [e, ...rest] }
            return null
          }
          const way = find(start)
          if (!way) return yield* ending(draw, roads, seen, total, goal)
          const amount = Math.min(...way.map((e) => net.room[e])), on = [start, ...way.map((e) => net.to[e])], back = way.find((e) => net.room[e] > roads[e >> 1][2])
          for (const e of way) { net.room[e] -= amount; net.room[e ^ 1] += amount }
          total += amount
          const tight = way.filter((e) => !net.room[e]).map((e) => nameOf(ends(net, e)))
          yield draw(['way', 'send'], back === undefined ? `The way ${on.join(', ')} has room. Its narrowest road takes ${cars(amount)}, so send ${amount}. Now ${list(tight)} ${tight.length > 1 ? 'are' : 'is'} full. ${total} in all.` : `The way ${on.join(', ')} meets cars from ${ends(net, back ^ 1).join(' to ')}. They now go on from ${ends(net, back)[1]} along this way, and new cars take over their old one from ${ends(net, back)[0]}. ${total} in all.`, { ...base, pair: on.slice(1, -1) }, { now: way.map((e) => ends(net, e)) })
        }
      },
      code: {
        python: `
def roads_to_close(n, roads, start, goal):
    out = [[] for _ in range(n)]
    to, room = [], []
    for a, b, stewards in roads:
        out[a].append(len(to))
        to.append(b)
        out[b].append(len(to))
        to.append(a)
        room += [stewards, stewards]           # so many cars fit in each direction

    def push(at, cars):
        if at == goal:
            return cars
        seen.add(at)
        for e in out[at]:
            if room[e] > 0 and to[e] not in seen:   #@ way
                sent = push(to[e], min(cars, room[e]))   #@ way
                if sent > 0:
                    room[e] -= sent            #@ send
                    room[e ^ 1] += sent        #@ send
                    return sent
        return 0

    seen = set()
    while push(start, 10 ** 9) > 0:            #@ begin
        seen = set()
    return [[a, b] for a, b, _ in roads if (a in seen) != (b in seen)]   #@ border end
`,
        js: `
function roadsToClose(n, roads, start, goal) {
  const out = Array.from({ length: n }, () => []);
  const to = [], room = [];
  for (const [a, b, stewards] of roads) {
    out[a].push(to.length);
    to.push(b);
    out[b].push(to.length);
    to.push(a);
    room.push(stewards, stewards);             // so many cars fit in each direction
  }

  let seen = new Set();
  function push(at, cars) {
    if (at === goal) return cars;
    seen.add(at);
    for (const e of out[at]) {
      if (room[e] === 0 || seen.has(to[e])) continue;   //@ way
      const sent = push(to[e], Math.min(cars, room[e]));   //@ way
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }

  while (push(start, Infinity) > 0) seen = new Set();   //@ begin
  return roads.filter(([a, b]) => seen.has(a) !== seen.has(b))   //@ border
    .map(([a, b]) => [a, b]);                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] to, room;
  static boolean[] seen;

  static int push(int at, int goal, int cars) {
    if (at == goal) return cars;
    seen[at] = true;
    for (int e : out.get(at)) {
      if (room[e] == 0 || seen[to[e]]) continue;   //@ way
      int sent = push(to[e], goal, Math.min(cars, room[e]));   //@ way
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }

  static int[][] roadsToClose(int n, int[][] roads, int start, int goal) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    to = new int[2 * roads.length];
    room = new int[2 * roads.length];
    for (int i = 0; i < roads.length; i++) {
      out.get(roads[i][0]).add(2 * i);
      to[2 * i] = roads[i][1];
      out.get(roads[i][1]).add(2 * i + 1);
      to[2 * i + 1] = roads[i][0];
      room[2 * i] = room[2 * i + 1] = roads[i][2];   // so many cars fit in each direction
    }

    seen = new boolean[n];
    while (push(start, goal, Integer.MAX_VALUE) > 0) seen = new boolean[n];   //@ begin
    List<int[]> answer = new ArrayList<>();
    for (int[] road : roads) {
      if (seen[road[0]] != seen[road[1]]) answer.add(new int[] {road[0], road[1]});   //@ border
    }
    return answer.toArray(new int[0][]);       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Town {
  vector<vector<int>> out;
  vector<int> to, room;
  vector<bool> seen;
  int goal;

  int push(int at, int cars) {
    if (at == goal) return cars;
    seen[at] = true;
    for (int e : out[at]) {
      if (room[e] == 0 || seen[to[e]]) continue;   //@ way
      int sent = push(to[e], min(cars, room[e]));   //@ way
      if (sent > 0) {
        room[e] -= sent;                       //@ send
        room[e ^ 1] += sent;                   //@ send
        return sent;
      }
    }
    return 0;
  }
};

vector<vector<int>> roadsToClose(int n, const vector<vector<int>>& roads,
                                 int start, int goal) {
  Town town;
  town.goal = goal;
  town.out.resize(n);
  for (const auto& road : roads) {
    town.out[road[0]].push_back(town.to.size());
    town.to.push_back(road[1]);
    town.out[road[1]].push_back(town.to.size());
    town.to.push_back(road[0]);
    town.room.insert(town.room.end(), 2, road[2]);   // so many cars fit in each direction
  }

  town.seen.assign(n, false);
  while (town.push(start, INT_MAX) > 0) town.seen.assign(n, false);   //@ begin
  vector<vector<int>> answer;
  for (const auto& road : roads) {
    if (town.seen[road[0]] != town.seen[road[1]]) answer.push_back({road[0], road[1]});   //@ border
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'wide-ways-first',
      name: 'Wide ways first, then narrower ones',
      time: 'O(m² · log P)', space: 'O(n + m)',
      growth: false,
      cost: 'P is the highest price. `least` is halved log P times. For each value there are at most 2 · m ways, and finding one looks at every road a few times.',
      idea: [
        'The method before wastes time when it sends one car after the other although a wide way is there. So first look only at roads with room for at least `least` cars, and begin with a large number.',
        'When no way is left, halve `least` and go on. In the last round it is 1, so every road with any room counts, and at the end nothing is overlooked.',
        'The search that fails in the last round has reached exactly the near side. As before, the roads that lead out of it are the answer.',
      ],
      right: 'The last round alone would be the whole method from before, only that most cars are already on their way. So the border is right for the same reason. The rounds before make it quick: when no way with room for `least` is left, each road across the border has less room than that. So fewer than m · `least` cars are missing, and each way of the next round brings at least half of `least`.',
      use: 'For high prices. It is hardly longer than the plain method, and the number of searches grows only with the number of digits of the prices.',
      views: { town: { type: 'graph', label: 'at a road: cars now / stewards to close it' } },
      *steps({ n, roads, start, goal }) {
        const net = netOf(n, roads), paint = painter(n, roads, net), base = { good: [start], kept: [goal] }, highest = Math.max(1, ...roads.map((r) => r[2]))
        let least = 1, total = 0
        while (2 * least <= highest) least *= 2
        const draw = (at, say, tone = base, paths = {}) => ({ at, say, vars: { least, total }, town: paint(tone, paths) })
        yield draw('begin', `Send as many cars as possible from ${start} to ${goal}, wide ways first. The highest price is ${highest}, so begin with roads that have room for at least ${least}.`)
        for (;;) {
          const came = new Map([[start, -1]])
          for (const [at] of came) for (const e of net.out[at]) if (net.room[e] >= least && !came.has(net.to[e])) came.set(net.to[e], e)
          if (!came.has(goal)) {
            if (least === 1) return yield* ending(draw, roads, new Set(came.keys()), total, goal)
            const before = least
            least >>= 1
            yield draw('less', `With room for ${before} in every road you only get to ${came.size > 5 ? `${came.size} junctions` : list([...came.keys()])}. So be content with less: room for ${least}.`, { ...base, pair: [...came.keys()].slice(1) })
            continue
          }
          const way = []
          for (let at = goal; at !== start; at = net.to[came.get(at) ^ 1]) way.unshift(came.get(at))
          const amount = Math.min(...way.map((e) => net.room[e])), on = [start, ...way.map((e) => net.to[e])]
          for (const e of way) { net.room[e] -= amount; net.room[e ^ 1] += amount }
          total += amount
          yield draw(['way', 'send'], `The way ${on.join(', ')} has room for at least ${least} everywhere. Its narrowest road takes ${amount}, so send ${cars(amount)}. That makes ${total}.`, { ...base, pair: on.slice(1, -1) }, { now: way.map((e) => ends(net, e)) })
        }
      },
      code: {
        python: `
def roads_to_close(n, roads, start, goal):
    out = [[] for _ in range(n)]
    to, room = [], []
    for a, b, stewards in roads:
        out[a].append(len(to))
        to.append(b)
        out[b].append(len(to))
        to.append(a)
        room += [stewards, stewards]           # so many cars fit in each direction

    least = 1
    while 2 * least <= max(room, default=1):   #@ begin
        least *= 2                             #@ begin

    while True:
        came = {start: -1}                     # the line by which we got there
        line = [start]
        for at in line:
            for e in out[at]:
                if room[e] >= least and to[e] not in came:   #@ way
                    came[to[e]] = e
                    line.append(to[e])
        if goal in came:
            way, at = [], goal
            while at != start:
                way.append(came[at])           #@ way
                at = to[came[at] ^ 1]
            cars = min(room[e] for e in way)
            for e in way:
                room[e] -= cars                #@ send
                room[e ^ 1] += cars            #@ send
        elif least > 1:
            least //= 2                        #@ less
        else:
            return [[a, b] for a, b, _ in roads if (a in came) != (b in came)]   #@ border end
`,
        js: `
function roadsToClose(n, roads, start, goal) {
  const out = Array.from({ length: n }, () => []);
  const to = [], room = [];
  for (const [a, b, stewards] of roads) {
    out[a].push(to.length);
    to.push(b);
    out[b].push(to.length);
    to.push(a);
    room.push(stewards, stewards);             // so many cars fit in each direction
  }
  const highest = Math.max(1, ...room);
  let least = 1;
  while (2 * least <= highest) least *= 2;     //@ begin

  while (true) {
    const came = new Map([[start, -1]]);       // the line by which we got there
    const line = [start];
    for (const at of line) {
      for (const e of out[at]) {
        if (room[e] < least || came.has(to[e])) continue;   //@ way
        came.set(to[e], e);
        line.push(to[e]);
      }
    }
    if (came.has(goal)) {
      const way = [];
      for (let at = goal; at !== start; at = to[came.get(at) ^ 1]) way.push(came.get(at));   //@ way
      const cars = Math.min(...way.map((e) => room[e]));
      for (const e of way) {
        room[e] -= cars;                       //@ send
        room[e ^ 1] += cars;                   //@ send
      }
    } else if (least > 1) {
      least /= 2;                              //@ less
    } else {
      return roads.filter(([a, b]) => came.has(a) !== came.has(b))   //@ border
        .map(([a, b]) => [a, b]);              //@ end
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] roadsToClose(int n, int[][] roads, int start, int goal) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    int[] to = new int[2 * roads.length], room = new int[2 * roads.length];
    int least = 1, highest = 1;
    for (int i = 0; i < roads.length; i++) {
      out.get(roads[i][0]).add(2 * i);
      to[2 * i] = roads[i][1];
      out.get(roads[i][1]).add(2 * i + 1);
      to[2 * i + 1] = roads[i][0];
      room[2 * i] = room[2 * i + 1] = roads[i][2];   // so many cars fit in each direction
      highest = Math.max(highest, roads[i][2]);
    }
    while (2 * least <= highest) least *= 2;   //@ begin

    while (true) {
      Map<Integer, Integer> came = new HashMap<>();   // the line by which we got there
      came.put(start, -1);
      Deque<Integer> line = new ArrayDeque<>(List.of(start));
      while (!line.isEmpty()) {
        for (int e : out.get(line.poll())) {
          if (room[e] < least || came.containsKey(to[e])) continue;   //@ way
          came.put(to[e], e);
          line.add(to[e]);
        }
      }
      if (came.containsKey(goal)) {
        int cars = Integer.MAX_VALUE;
        for (int at = goal; at != start; at = to[came.get(at) ^ 1]) {   //@ way
          cars = Math.min(cars, room[came.get(at)]);
        }
        for (int at = goal; at != start; at = to[came.get(at) ^ 1]) {
          room[came.get(at)] -= cars;          //@ send
          room[came.get(at) ^ 1] += cars;      //@ send
        }
      } else if (least > 1) {
        least /= 2;                            //@ less
      } else {
        List<int[]> answer = new ArrayList<>();
        for (int[] road : roads) {
          if (came.containsKey(road[0]) == came.containsKey(road[1])) continue;   //@ border
          answer.add(new int[] {road[0], road[1]});
        }
        return answer.toArray(new int[0][]);   //@ end
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> roadsToClose(int n, const vector<vector<int>>& roads,
                                 int start, int goal) {
  vector<vector<int>> out(n);
  vector<int> to, room;
  int least = 1, highest = 1;
  for (const auto& road : roads) {
    out[road[0]].push_back(to.size());
    to.push_back(road[1]);
    out[road[1]].push_back(to.size());
    to.push_back(road[0]);
    room.insert(room.end(), 2, road[2]);       // so many cars fit in each direction
    highest = max(highest, road[2]);
  }
  while (2 * least <= highest) least *= 2;     //@ begin

  while (true) {
    vector<int> came(n, -2);                   // the line by which we got there
    came[start] = -1;
    vector<int> line{start};
    for (size_t k = 0; k < line.size(); k++) {
      for (int e : out[line[k]]) {
        if (room[e] < least || came[to[e]] != -2) continue;   //@ way
        came[to[e]] = e;
        line.push_back(to[e]);
      }
    }
    if (came[goal] != -2) {
      int cars = INT_MAX;
      for (int at = goal; at != start; at = to[came[at] ^ 1]) {   //@ way
        cars = min(cars, room[came[at]]);
      }
      for (int at = goal; at != start; at = to[came[at] ^ 1]) {
        room[came[at]] -= cars;                //@ send
        room[came[at] ^ 1] += cars;            //@ send
      }
    } else if (least > 1) {
      least /= 2;                              //@ less
    } else {
      vector<vector<int>> answer;
      for (const auto& road : roads) {
        if ((came[road[0]] == -2) == (came[road[1]] == -2)) continue;   //@ border
        answer.push_back({road[0], road[1]});
      }
      return answer;                           //@ end
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Closes the cheapest road on every way that is still open',
      js: `
function roadsToClose(n, roads, start, goal) {
  const closed = new Set();
  while (true) {
    const came = new Map([[start, null]]);
    for (const [at] of came) roads.forEach((r, i) => {
      if (closed.has(i) || (r[0] !== at && r[1] !== at)) return;
      const next = r[0] === at ? r[1] : r[0];
      if (!came.has(next)) came.set(next, [at, i]);
    });
    if (!came.has(goal)) return [...closed].map((i) => roads[i].slice(0, 2));
    let best = -1;
    for (let at = goal; at !== start; at = came.get(at)[0]) { const i = came.get(at)[1]; if (best < 0 || roads[i][2] < roads[best][2]) best = i; }
    closed.add(best);
  }
}
`,
    },
    {
      name: 'Closes all roads at the start or all roads at the goal',
      js: `
function roadsToClose(n, roads, start, goal) {
  const seen = new Set([start]);
  for (const x of seen) for (const [a, b] of roads) { if (a === x) seen.add(b); if (b === x) seen.add(a); }
  if (!seen.has(goal)) return [];
  const at = (v) => roads.filter(([a, b]) => a === v || b === v), sum = (rs) => rs.reduce((s, r) => s + r[2], 0);
  const [one, two] = [at(start), at(goal)];
  return (sum(one) <= sum(two) ? one : two).map((r) => r.slice(0, 2));
}
`,
    },
    {
      name: 'Closes every full road, not only those at the border',
      js: `
function roadsToClose(n, roads, start, goal) {
  const room = roads.flatMap((r) => [r[2], r[2]]), end = (e) => roads[e >> 1][1 - (e & 1)];
  while (true) {
    const came = new Map([[start, -1]]);
    for (const [at] of came) for (let e = 0; e < room.length; e++) if (end(e ^ 1) === at && room[e] > 0 && !came.has(end(e))) came.set(end(e), e);
    if (!came.has(goal)) return roads.filter((r, i) => !room[2 * i] || !room[2 * i + 1]).map((r) => r.slice(0, 2));
    let cars = Infinity;
    for (let at = goal; at !== start; at = end(came.get(at) ^ 1)) cars = Math.min(cars, room[came.get(at)]);
    for (let at = goal; at !== start; at = end(came.get(at) ^ 1)) { room[came.get(at)] -= cars; room[came.get(at) ^ 1] += cars; }
  }
}
`,
    },
    {
      name: 'Lets cars drive only in the direction in which a road is written',
      js: `
function roadsToClose(n, roads, start, goal) {
  const room = roads.flatMap((r) => [r[2], 0]), end = (e) => roads[e >> 1][1 - (e & 1)];
  while (true) {
    const came = new Map([[start, -1]]);
    for (const [at] of came) for (let e = 0; e < room.length; e++) if (end(e ^ 1) === at && room[e] > 0 && !came.has(end(e))) came.set(end(e), e);
    if (!came.has(goal)) return roads.filter(([a, b]) => came.has(a) && !came.has(b)).map((r) => r.slice(0, 2));
    let cars = Infinity;
    for (let at = goal; at !== start; at = end(came.get(at) ^ 1)) cars = Math.min(cars, room[came.get(at)]);
    for (let at = goal; at !== start; at = end(came.get(at) ^ 1)) { room[came.get(at)] -= cars; room[came.get(at) ^ 1] += cars; }
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Blocking one way after the other', text: 'The cheapest road of a single way looks like a good choice, but it stops only this way. Two ways that both pay 3 meet later at a road for 4, and closing that one stops both. Only a look at the whole town shows it.', wrong: 'Closes the cheapest road on every way that is still open', shows: { n: 5, roads: [[0, 1, 3], [0, 2, 3], [1, 3, 9], [2, 3, 9], [3, 4, 4]], start: 0, goal: 4 } },
    { title: 'Looking only at the exit and the market', text: 'These are two borders of many. The cheap one often runs somewhere through the middle of the town.', wrong: 'Closes all roads at the start or all roads at the goal', shows: { n: 4, roads: [[0, 1, 9], [1, 2, 2], [2, 3, 9]], start: 0, goal: 3 } },
    { title: 'Closing every road that is full', text: 'A full road need not be part of the border. If two full roads follow each other, one of them is enough. Take only the roads with one end that is still reached and one that is not.', wrong: 'Closes every full road, not only those at the border', shows: { n: 3, roads: [[0, 1, 4], [1, 2, 4]], start: 0, goal: 2 } },
    { title: 'Forgetting that a road has two directions', text: '`[2, 0, 5]` is a road between 2 and 0, not only from 2 to 0. So in the beginning there is room for 5 cars in both directions.', wrong: 'Lets cars drive only in the direction in which a road is written', shows: { n: 3, roads: [[1, 0, 3], [1, 2, 2]], start: 0, goal: 2 } },
  ],
  questions: [
    { q: 'Why are the most cars and the fewest stewards the same number?', a: 'Every car crosses every border, so no border can take fewer stewards than there are cars. And when no car gets through any more, all roads out of the part you still reach are full. At this border there are exactly as many stewards as cars, so neither number can be improved.' },
    { q: 'What if it is junctions that are closed, not roads?', a: 'Make two of each junction, an entrance and an exit, and join them with a one-way road that costs as much as closing the junction. Each real road becomes two one-way roads from an exit to an entrance, with a price so high that nobody would close them.' },
    { q: 'How do I find the choice with the fewest roads among the cheapest?', a: 'Multiply every price by 10,000 and add 1. Then the price still decides, and among equal sums the smaller number of roads wins, because each road costs 1 extra.' },
    { q: 'Is it a different border if I search from the goal?', a: 'It can be. The search from the start gives the border that is nearest to the start, the search from the goal against the cars the one nearest to the goal. If both are the same, there is only one cheapest choice.' },
    { q: 'What is it used for besides roads?', a: 'To find the weak place of a network, to cut a picture into foreground and background, or to choose projects that depend on each other so that the profit is largest. In all of these something is divided into two parts as cheaply as possible.' },
  ],
  related: ['how-much-flows-through', 'links-that-hold-the-network-together'],
}
