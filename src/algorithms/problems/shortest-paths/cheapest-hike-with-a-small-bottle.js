const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sips = (k) => (k === 1 ? '1 sip' : `${k} sips`)
const FIRST = [[0, 2, 2], [1, 0, 1], [1, 2, 2], [2, 4, 4], [1, 3, 3], [4, 3, 2]]
const spots = (paths) => (String(paths) === String(FIRST) ? { pos: [[0, 0.55], [0.95, 1.4], [1.6, 0], [2.3, 1.4], [3.4, 0.6]] } : {})
const picture = (prices, paths) => ({ nodes: range(0, prices.length), edges: paths, notes: prices.map((p) => `price ${p}`), ...spots(paths) })
// A row of huts whose paths are listed from the far end, each several times
const row = (n, m, price, length) => ({ prices: range(0, n).map(price), paths: range(0, m).map((i) => { const a = n - 2 - Math.floor((i * (n - 1)) / m); return [a, a + 1, length(i)] }) })
function anyMap(r, n, m, longest) {
  const paths = range(1, n).map((v) => [r.int(0, v - 1), v, r.int(1, longest)])
  while (paths.length < m) { const a = r.int(0, n - 1); paths.push([a, (a + r.int(1, n - 1)) % n, r.int(1, longest)]) }
  return r.shuffle(paths)
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ first = 'start * full', room = 'water < bottle', amount = '1', other = 'near[b].push([a, length]);', fits = 'length <= water', left = 'water - length', size = 'bottle', taken = '' }) => `
function cheapestHike(prices, paths, bottle, start, goal) {
  const full = ${size} + 1, best = Array(prices.length * full).fill(Infinity), near = prices.map(() => []), heap = [];
  for (const [a, b, length] of paths) { near[a].push([b, length]); ${other} }
  const add = (paid, state) => {
    if (paid >= best[state]) return;
    best[state] = paid;
    let i = heap.push([paid, state]) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > heap[i][0]; i = up) [heap[i], heap[up]] = [heap[up], heap[i]];
  };
  const take = () => {
    const top = heap[0], last = heap.pop();
    if (!heap.length) return top;
    heap[0] = last;
    for (let i = 0, kid; (kid = 2 * i + 1) < heap.length; i = kid) {
      if (kid + 1 < heap.length && heap[kid + 1][0] < heap[kid][0]) kid++;
      if (heap[i][0] <= heap[kid][0]) break;
      [heap[i], heap[kid]] = [heap[kid], heap[i]];
    }
    return top;
  };
  add(0, ${first});
  while (heap.length) {
    const [paid, state] = take(), hut = Math.floor(state / full), water = state % full;
    if (paid > best[state]) continue;
    if (hut === goal) return paid;
    ${taken}
    if (${room}) { const more = ${amount}; add(paid + more * prices[hut], state + more); }
    for (const [next, length] of near[hut]) if (${fits}) add(paid, next * full + ${left});
  }
  return -1;
}
`

export default {
  rank: 16012,
  title: 'Cheapest hike with a small bottle',
  known: ['state space search', "Dijkstra's algorithm"],
  also: ['shortest path with a limited tank', 'graph with states of place and fuel', 'cheapest refuelling on a map'],
  level: 'hard',
  sections: ['dp-advanced', 'graph-search'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['shortest path', 'heap', 'graph', 'dynamic programming'],
  topics: ['dijkstra-bellman', 'heaps'],
  about: 'Each mountain hut asks another price for a sip of water, and the bottle holds only a few. Find the hike on which you pay least for drinking.',

  task: [
    'In the mountains water is sold only in the huts, and each hut has its own price: a sip in hut `v` costs `prices[v]`. The huts are numbered from 0. An entry `[a, b, length]` of `paths` is a path between two huts that you can walk in both directions, and on it you drink one sip for each kilometre.',
    'Your bottle holds at most `bottle` sips. In any hut you may buy as many as still fit in, or none. Between the huts there is no water, so you can take a path only if the bottle holds enough for all of it.',
    'You begin in the hut `start` with an **empty** bottle and want to get to the hut `goal`. You may come to the same hut several times. Return the least you have to pay, or -1 if the goal cannot be reached.',
  ],
  call: {
    name: 'cheapestHike',
    takes: {
      prices: { type: 'int[]', label: 'Prices', min: 1, max: 10000, least: 1, upTo: 1000, most: 6 },
      paths: { type: 'int[][]', label: 'Paths (two huts, kilometres)', min: 0, max: 999, least: 0, upTo: 30000, most: 8 },
      bottle: { type: 'int', label: 'Bottle', min: 1, max: 100, most: 6 },
      start: { type: 'int', label: 'Start', min: 0, max: 999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 999 },
    },
    gives: 'int',
    valid({ prices, paths, start, goal }) {
      const n = prices.length
      for (const path of paths) {
        if (path.length !== 3) return 'Each path needs two huts and its kilometres, such as [0, 2, 3].'
        if (path[0] >= n || path[1] >= n) return `There is no hut ${Math.max(path[0], path[1])}. With ${n} prices the last one is ${n - 1}.`
        if (path[0] === path[1]) return `A path leads from hut ${path[0]} to itself.`
        if (path[2] < 1 || path[2] > 200) return 'A path is 1 to 200 kilometres long.'
      }
      if (start >= n || goal >= n) return `Start and goal are huts, from 0 to ${n - 1}.`
    },
  },
  examples: [
    { in: { prices: [6, 1, 3, 8, 2], paths: FIRST, bottle: 4, start: 0, goal: 4 }, out: 16, why: 'Buy 1 sip in hut 0 for 6 and walk to hut 1. Fill the bottle there for 4 and walk to hut 2, where 2 sips are left. Buy 2 more for 6 and walk to hut 4. Together that is 6 + 4 + 6.' },
    { in: { prices: [9, 2, 5], paths: [[0, 1, 1], [2, 0, 5]], bottle: 6, start: 0, goal: 2 }, out: 21, why: 'Hut 1 is a dead end, but water is cheap there. Buy 1 sip for 9, then 6 in hut 1 for 12. One is drunk on the way back to 0, and 5 are left for the path to 2. Buying 5 sips at once in hut 0 would cost 45.' },
    { in: { prices: [3, 3, 3], paths: [[0, 1, 2], [1, 2, 5]], bottle: 4, start: 0, goal: 2 }, out: -1, why: 'The path from 1 to 2 needs 5 sips, and the bottle holds only 4.' },
  ],
  limits: [
    { is: '1 to 1,000 huts, 0 to 30,000 paths', so: 'Trying out all hikes is hopeless, even without the question of how much to buy.' },
    { is: 'The bottle holds 1 to 100 sips', so: 'So few that an algorithm may look at each amount of water by itself: 101 amounts in 1,000 huts are 101,000 cases.' },
    { is: 'A sip costs 1 to 10,000' },
    { is: 'Each path is 1 to 200 kilometres long', so: 'Some paths are too long for any bottle. The cost stays below 1,000,000,000 and fits into 32 bits.', met: ({ paths }) => paths.some((p) => p[2] === 1) && paths.some((p) => p[2] === 200) },
  ],
  hints: [
    'Is it enough to know for each hut how little you can have paid when you get there? Think of two hikers in the same hut, one with an empty bottle and one with a full one.',
    'What you can do next depends on two things: the hut, and the water in the bottle. Count each pair of them as a place of its own.',
    'Then buying is a road, too. Which two places does one more sip join, and what does this road cost? And what do you pay for walking a path?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'huts with prices, paths with kilometres' }, bottle: { type: 'row', label: 'sips in the bottle' } },
    *steps({ prices, paths, bottle }) {
      const draw = (say, water, tone = {}, way = {}, vars = {}) => ({ say, vars, map: { ...picture(prices, paths), tone, paths: way }, bottle: { cells: range(0, bottle).map((i) => (i < water ? '●' : '')), tone: { now: range(0, water) } } })
      yield draw('You stand in hut 0 with an empty bottle and want to go to hut 4. The bottle holds 4 sips.', 0, { now: [0], kept: [4] }, {}, { paid: 0 })
      yield draw('The shortest hike is 0, 2, 4. But 2 sips in hut 0 cost 12, and 4 in hut 2 another 12: 24.', 0, { bad: [0, 2, 4] }, { bad: [[0, 2], [2, 4]] }, { paid: 24 })
      yield draw('Better buy only 1 sip for 6 and walk to hut 1. The bottle is empty there.', 0, { now: [1], kept: [4] }, { now: [[1, 0]] }, { paid: 6 })
      yield draw('Water is cheap in hut 1. Fill the bottle for 4, more than the next path needs.', 4, { now: [1], kept: [4] }, {}, { paid: 10 })
      yield draw('In hut 2 two sips are left. Buy 2 more for 6, just enough for the 4 kilometres to the goal.', 4, { now: [2], kept: [4] }, { now: [[1, 2]] }, { paid: 16 })
      yield draw('At the goal the bottle is empty and 16 is paid. No hike is cheaper.', 0, { good: [0, 1, 2, 4] }, { good: [[1, 0], [1, 2], [2, 4]] }, { paid: 16 })
    },
  },
  hidden: [
    { name: 'There already', in: { prices: [4], paths: [], bottle: 3, start: 0, goal: 0 }, breaks: 'Buying before asking whether the goal is reached. The hike is over before it begins and costs nothing.' },
    { name: 'The bottle is empty at first', in: { prices: [8, 1], paths: [[1, 0, 3]], bottle: 5, start: 0, goal: 1 }, breaks: 'Beginning with a full bottle. The 3 sips have to be bought in hut 0, for 24.', catches: ['Begins with a full bottle', 'Walks the paths in one direction only'] },
    { name: 'Fill it up where it is cheap', in: { prices: [1, 9, 1], paths: [[0, 1, 2], [1, 2, 3]], bottle: 5, start: 0, goal: 2 }, breaks: 'Keeping only the cheapest arrival in hut 1. It costs 2, but the bottle is empty. Arriving with 3 sips left costs 5 and is far better.', catches: ['Keeps one price for each hut'] },
    { name: 'Do not fill it up where it is dear', in: { prices: [9, 1, 1], paths: [[0, 1, 2], [1, 2, 3]], bottle: 5, start: 0, goal: 2 }, breaks: 'Always filling the bottle. In hut 0 only the 2 sips to hut 1 are worth their price.', catches: ['Always fills the bottle'] },
    { name: 'A detour for cheap water', in: { prices: [30, 1, 30, 5], paths: [[0, 1, 1], [0, 2, 2], [2, 3, 3]], bottle: 6, start: 0, goal: 3 }, breaks: 'Never going back to a hut. It pays to fetch water in hut 1 and to walk back through hut 0.', catches: ['Never comes back to the first hut'] },
    { name: 'Out and back before the long path', in: { prices: [20, 1, 9], paths: [[0, 1, 2], [0, 2, 3]], bottle: 5, start: 0, goal: 2 }, breaks: 'Never going back to the first hut. Two sips for 40 lead to hut 1, where five cost 5, and the way to the goal leads back through hut 0. Straight on costs 60.', catches: ['Never comes back to the first hut'] },
    { name: 'Too small for the cheap hut', in: { prices: [2, 7, 1], paths: [[0, 1, 3], [1, 2, 3]], bottle: 4, start: 0, goal: 2 }, breaks: 'Forgetting how little the bottle holds. Six sips from hut 0 would do, but only four fit in.', catches: ['Forgets the size of the bottle'] },
    { name: 'A path that nobody can walk', in: { prices: [1, 1, 1], paths: [[0, 2, 6], [0, 1, 5], [1, 2, 5]], bottle: 5, start: 0, goal: 2 }, breaks: 'Taking the straight path. It needs one sip more than the bottle holds, so the hike leads over hut 1.', catches: ['Forgets the size of the bottle'] },
    { name: 'No paths at all', in: { prices: [5, 5], paths: [], bottle: 1, start: 0, goal: 1 }, breaks: 'Returning something else than -1 when the goal is out of reach.' },
    { name: 'Largest size, by chance', size: 30000, make: 'random', breaks: 'Keeping one price for each hut. With 1,000 huts and 30,000 paths a little more water in the bottle is often worth its price.', catches: ['Keeps one price for each hut'], near: ['rounds: js, python'] },
    { name: 'Largest size, the goal is cut off', size: 30000, make: (r, m) => { const n = Math.min(1000, Math.max(3, Math.floor(m / 10))); return { prices: r.list(n, () => r.int(1, 10000)), paths: anyMap(r, n - 1, m, 200), bottle: 100, start: 0, goal: n - 1 } }, want: () => -1, breaks: 'Giving back a large number for ∞. All huts but one are reached with every amount of water, and the goal is not.', catches: ['Gives back what is reached last'], near: ['rounds: python'] },
    { name: 'Largest size, all in a row', size: 30000, make: (r, m) => { const n = Math.min(1000, Math.max(2, Math.floor(m / 10))); return { ...row(n, m, (i) => 1 + ((i * 7) % 50), (i) => 1 + (i % 3)), bottle: 100, start: 0, goal: n - 1 } }, breaks: 'Going over all cases in rounds. The paths are listed from the far end, so a round gets only one hut further.', catches: ['rounds'] },
    { name: 'Largest cost', size: 1000, make: (r, n) => { const { prices, paths } = row(n, n - 1, () => 10000, () => 100); return { prices, paths: paths.reverse(), bottle: 100, start: 0, goal: n - 1 } }, want: ({ prices }) => (prices.length - 1) * 1000000, breaks: 'Taking too small a number for ∞. Each path needs a full bottle for 1,000,000, and the whole hike costs 999,000,000.', near: ['rounds: python'] },
  ],
  random(r, n) {
    if (n) { const huts = Math.min(1000, Math.max(2, Math.floor(n / 10))); return { prices: r.list(huts, () => r.int(1, 1000)), paths: anyMap(r, huts, n, 200), bottle: 100, start: 0, goal: huts - 1 } }
    const few = r.int(3, 5), pairs = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(few - 1, 7)), start = r.int(0, few - 1)
    return { prices: r.list(few, () => r.int(1, 9)), paths: pairs.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 4)] : [b, a, r.int(1, 4)])), bottle: r.int(2, 5), start, goal: (start + r.int(1, few - 1)) % few }
  },
  worst: (n) => ({ ...row(n, n, (i) => 1 + (i % 9), () => 1), bottle: 10, start: 0, goal: n - 1 }),

  approaches: [
    {
      id: 'rounds',
      name: 'Rounds over every hut and amount of water',
      time: 'O(n · m · B²)', space: 'O(n · B)', growth: false,
      cost: 'Here B is the size of the bottle. One round looks at B amounts for each hut and each path, about 6 million steps. With 1,000 huts in a row up to 1,000 rounds are needed, so that is 6 billion.',
      idea: [
        'The hut alone does not say how the hike can go on, the water counts as well. So make a table with a row for each hut and a column for each amount of water from 0 to `bottle`. An entry is the least you can have paid when you stand there with just this much.',
        'In each round try everything: buying one sip leads one column to the right and costs the price of the hut. Walking a path leads to the row of the other hut, as many columns to the left as the path is long, and costs nothing. Repeat until a round changes nothing.',
      ],
      right: 'Every entry belongs to a real hike, because each change is one thing you can do. And the best hike is a chain of such things, so its costs are entered one after the other, at the latest one in each round. Buying several sips is the same as buying one several times.',
      use: 'For a few huts, or to compare the answers of a quicker program.',
      views: { map: { type: 'graph', label: 'huts with prices, paths with kilometres' }, best: { type: 'grid', label: 'least paid: row is the hut, column the water' } },
      *steps({ prices, paths, bottle, start, goal }) {
        const n = prices.length, best = range(0, n).map(() => Array(bottle + 1).fill(Infinity))
        const draw = (at, say, vars, now = [], tone = {}) => ({ at, say, vars, map: { ...picture(prices, paths), tone: { kept: [goal], ...tone } }, best: { rows: best.map((x) => [...x]), top: range(0, bottle + 1), left: range(0, n), tone: { now } } })
        best[start][0] = 0
        yield draw('begin', `You stand in hut ${start} with no water and have paid nothing. All other cases are open.`, {}, [[start, 0]], { now: [start] })
        for (let round = 1, changed = true; changed; round++) {
          const before = best.map((x) => [...x])
          changed = false
          for (let hut = 0; hut < n; hut++) for (let water = 0; water < bottle; water++) if (best[hut][water] + prices[hut] < best[hut][water + 1]) { best[hut][water + 1] = best[hut][water] + prices[hut]; changed = true }
          const buys = range(0, n).flatMap((hut) => range(0, bottle + 1).filter((w) => best[hut][w] < before[hut][w]).map((w) => [hut, w])), mid = best.map((x) => [...x])
          if (buys.length) yield draw(['round', 'buy'], `Round ${round}, buying: ${buys.length} ${buys.length === 1 ? 'entry gets' : 'entries get'} better in hut${new Set(buys.map((b) => b[0])).size > 1 ? 's' : ''} ${[...new Set(buys.map((b) => b[0]))].join(', ')}. One column to the right costs the price of the hut.`, { changed }, buys, { now: [...new Set(buys.map((b) => b[0]))].filter((v) => v !== goal) })
          for (const [a, b, length] of paths) for (let water = length; water <= bottle; water++) {
            if (best[a][water] < best[b][water - length]) { best[b][water - length] = best[a][water]; changed = true }
            if (best[b][water] < best[a][water - length]) { best[a][water - length] = best[b][water]; changed = true }
          }
          const walks = range(0, n).flatMap((hut) => range(0, bottle + 1).filter((w) => best[hut][w] < mid[hut][w]).map((w) => [hut, w])), reached = [...new Set(walks.map((b) => b[0]))]
          yield draw(['round', ...(walks.length ? ['walk'] : changed ? [] : ['still'])], walks.length ? `Round ${round}, walking: ${walks.length === 1 ? '1 entry gets' : `${walks.length} entries get`} better, in hut${reached.length > 1 ? 's' : ''} ${reached.join(', ')}. Water is used, and nothing is paid.` : changed ? `Round ${round}, walking: no path leads to a better entry this time.` : `Round ${round} changes nothing, so the table is finished.`, { changed }, walks, { now: reached.filter((v) => v !== goal) })
        }
        const paid = Math.min(...best[goal])
        yield draw('end', paid === Infinity ? `The row of hut ${goal} is still empty. Nobody gets there, so the answer is -1.` : `The smallest entry in the row of hut ${goal} is ${paid}. That is the answer.`, { paid }, paid === Infinity ? [] : [[goal, best[goal].indexOf(paid)]])
        return paid === Infinity ? -1 : paid
      },
      code: {
        python: `
def cheapest_hike(prices, paths, bottle, start, goal):
    best = [[float("inf")] * (bottle + 1) for _ in prices]     #@ begin
    best[start][0] = 0                               #@ begin
    changed = True
    while changed:
        changed = False                              #@ still
        for hut, price in enumerate(prices):         #@ round
            for water in range(bottle):              #@ round
                if best[hut][water] + price < best[hut][water + 1]:
                    best[hut][water + 1] = best[hut][water] + price    #@ buy
                    changed = True                   #@ buy
        for a, b, length in paths:                   #@ round
            for water in range(length, bottle + 1):
                for one, two in (a, b), (b, a):
                    if best[one][water] < best[two][water - length]:
                        best[two][water - length] = best[one][water]   #@ walk
                        changed = True               #@ walk

    paid = min(best[goal])                           #@ end
    return paid if paid < float("inf") else -1       #@ end
`,
        js: `
function cheapestHike(prices, paths, bottle, start, goal) {
  const best = prices.map(() => Array(bottle + 1).fill(Infinity));     //@ begin
  best[start][0] = 0;                                //@ begin
  let changed = true;
  while (changed) {
    changed = false;                                 //@ still
    for (let hut = 0; hut < prices.length; hut++) {  //@ round
      for (let water = 0; water < bottle; water++) { //@ round
        if (best[hut][water] + prices[hut] < best[hut][water + 1]) {
          best[hut][water + 1] = best[hut][water] + prices[hut];       //@ buy
          changed = true;                            //@ buy
        }
      }
    }
    for (const [a, b, length] of paths) {            //@ round
      for (let water = length; water <= bottle; water++) {
        for (const [one, two] of [[a, b], [b, a]]) {
          if (best[one][water] < best[two][water - length]) {
            best[two][water - length] = best[one][water];    //@ walk
            changed = true;                          //@ walk
          }
        }
      }
    }
  }

  const paid = Math.min(...best[goal]);              //@ end
  return paid < Infinity ? paid : -1;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = 2_000_000_000;
  static int[][] best;

  static boolean improve(int hut, int water, int paid) {
    if (paid >= best[hut][water]) return false;
    best[hut][water] = paid;
    return true;
  }

  static int cheapestHike(int[] prices, int[][] paths, int bottle, int start, int goal) {
    best = new int[prices.length][bottle + 1];
    for (int[] row : best) Arrays.fill(row, FAR);    //@ begin
    best[start][0] = 0;                              //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;                               //@ still
      for (int hut = 0; hut < prices.length; hut++) {          //@ round
        for (int water = 0; water < bottle; water++) {         //@ round
          changed |= improve(hut, water + 1, best[hut][water] + prices[hut]);    //@ buy
        }
      }
      for (int[] path : paths) {                     //@ round
        int a = path[0], b = path[1], length = path[2];
        for (int water = length; water <= bottle; water++) {
          changed |= improve(b, water - length, best[a][water]);       //@ walk
          changed |= improve(a, water - length, best[b][water]);       //@ walk
        }
      }
    }

    int paid = Arrays.stream(best[goal]).min().getAsInt();     //@ end
    return paid < FAR ? paid : -1;                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestHike(const vector<int>& prices, const vector<vector<int>>& paths, int bottle,
                 int start, int goal) {
  const int FAR = 2000000000;
  vector<vector<int>> best(prices.size(), vector<int>(bottle + 1, FAR));         //@ begin
  best[start][0] = 0;                                //@ begin
  bool changed = true;
  auto improve = [&](int hut, int water, int paid) {
    if (paid >= best[hut][water]) return;
    best[hut][water] = paid;
    changed = true;
  };

  while (changed) {
    changed = false;                                 //@ still
    for (int hut = 0; hut < (int)prices.size(); hut++) {       //@ round
      for (int water = 0; water < bottle; water++) {           //@ round
        improve(hut, water + 1, best[hut][water] + prices[hut]);       //@ buy
      }
    }
    for (const auto& path : paths) {                 //@ round
      int a = path[0], b = path[1], length = path[2];
      for (int water = length; water <= bottle; water++) {
        improve(b, water - length, best[a][water]);  //@ walk
        improve(a, water - length, best[b][water]);  //@ walk
      }
    }
  }

  int paid = *min_element(best[goal].begin(), best[goal].end());       //@ end
  return paid < FAR ? paid : -1;                     //@ end
}
`,
      },
    },
    {
      id: 'heap-of-cases',
      name: 'Cheapest case first, hut and water together',
      time: 'O(m · B · log(n · B))', space: 'O(n · B + m)', growth: false,
      cost: 'With B for the size of the bottle there are up to 101,000 cases. Each offers one sip more and the paths of its hut, which makes about 6 million looks. Only entries that are better go into the heap.',
      idea: [
        'Call a pair of hut and water a case. From each case one thing costs money, a sip more in the same hut, and some are free: a path to another hut with less water. That is a map of its own, with cases as places.',
        'On this map the usual search for the cheapest way works. A heap gives the case with the least paid so far. Try one sip more, try every path the bottle is enough for, and put each case that became cheaper into the heap.',
        'When a case of the goal comes out, its cost is the answer, whatever is left in the bottle.',
      ],
      right: [
        'All costs are 0 or more. So the case on top of the heap cannot be reached more cheaply over any other that is still waiting, and its cost is final when it comes out. That is the same reason as on an ordinary map.',
        'Nothing is lost by splitting a purchase into single sips, and nothing by allowing a hut to come up again: with another amount of water it is another case.',
      ],
      use: 'Whenever more than the place decides how things can go on: fuel, charge, keys, time of day. Put it into the state and search on.',
      views: { map: { type: 'graph', label: 'huts with prices, paths with kilometres' }, best: { type: 'grid', label: 'least paid: row is the hut, column the water' } },
      *steps({ prices, paths, bottle, start, goal }) {
        const n = prices.length, best = range(0, n).map(() => Array(bottle + 1).fill(Infinity)), done = [], heap = [], near = prices.map(() => [])
        for (const [a, b, length] of paths) { near[a].push([b, length, [a, b]]); near[b].push([a, length, [a, b]]) }
        const draw = (at, say, vars, tone = {}, way = [], cells = {}) => ({ at, say, vars, map: { ...picture(prices, paths), tone, paths: { now: way } }, best: { rows: best.map((x) => [...x]), top: range(0, bottle + 1), left: range(0, n), tone: { kept: done.filter((c) => !Object.values(cells).flat().some((x) => x[0] === c[0] && x[1] === c[1])), ...cells } } })
        best[start][0] = 0
        heap.push([0, start, 0])
        yield draw('begin', `The first case: hut ${start}, empty bottle, nothing paid. Each field of the table is one case.`, {}, { now: [start], good: start === goal ? [] : [goal] }, [], { now: [[start, 0]] })
        while (heap.length) {
          heap.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
          const [paid, hut, water] = heap.shift(), vars = { paid, hut, water }
          if (paid > best[hut][water]) continue
          if (hut === goal) { yield draw(['take', 'end'], `Cheapest is hut ${hut}, the goal, with ${sips(water)} left and ${paid} paid. That is the answer.`, vars, { good: [goal] }, [], { good: [[hut, water]] }); return paid }
          done.push([hut, water])
          const at = ['take'], news = [], way = [], cells = []
          if (water < bottle && paid + prices[hut] < best[hut][water + 1]) { best[hut][water + 1] = paid + prices[hut]; heap.push([paid + prices[hut], hut, water + 1]); at.push('buy'); news.push(`A sip more makes ${paid + prices[hut]}`); cells.push([hut, water + 1]) }
          const steps = []
          for (const [other, length, path] of near[hut]) if (length <= water && paid < best[other][water - length]) { best[other][water - length] = paid; heap.push([paid, other, water - length]); steps.push(`hut ${other} with ${water - length} left`); way.push(path); cells.push([other, water - length]) }
          if (steps.length) { at.push('walk'); news.push(`${news.length ? 'the ' : 'The '}${steps.length > 1 ? 'paths lead' : 'path leads'} to ${steps.join(', ')}`) }
          yield draw(at, `Hut ${hut}, ${sips(water)}, ${paid} paid. ${news.length ? `${news.join('; ')}.` : 'From here nothing gets cheaper.'}`, vars, { now: [hut], good: hut === goal ? [] : [goal] }, way, { now: [[hut, water]], pair: cells })
        }
        yield draw('none', `The heap is empty and hut ${goal} never came up. The answer is -1.`, {}, { bad: [goal] })
        return -1
      },
      code: {
        python: `
import heapq


def cheapest_hike(prices, paths, bottle, start, goal):
    near = [[] for _ in prices]
    for a, b, length in paths:
        near[a].append((b, length))
        near[b].append((a, length))

    best = [[float("inf")] * (bottle + 1) for _ in prices]     #@ begin
    best[start][0] = 0                               #@ begin
    heap = [(0, start, 0)]                           #@ begin
    while heap:
        paid, hut, water = heapq.heappop(heap)       #@ take
        if paid > best[hut][water]:
            continue
        if hut == goal:
            return paid                              #@ end
        more = paid + prices[hut]
        if water < bottle and more < best[hut][water + 1]:
            best[hut][water + 1] = more              #@ buy
            heapq.heappush(heap, (more, hut, water + 1))       #@ buy
        for other, length in near[hut]:
            if length <= water and paid < best[other][water - length]:
                best[other][water - length] = paid   #@ walk
                heapq.heappush(heap, (paid, other, water - length))    #@ walk
    return -1                                        #@ none
`,
        js: `
// JavaScript has no heap of its own, so here is a small one, ordered by what is paid
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}

function takeCheapest(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function cheapestHike(prices, paths, bottle, start, goal) {
  const near = prices.map(() => []);
  for (const [a, b, length] of paths) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }

  const best = prices.map(() => Array(bottle + 1).fill(Infinity));     //@ begin
  const heap = [[0, start, 0]];                      //@ begin
  best[start][0] = 0;                                //@ begin
  while (heap.length) {
    const [paid, hut, water] = takeCheapest(heap);   //@ take
    if (paid > best[hut][water]) continue;
    if (hut === goal) return paid;                   //@ end
    const more = paid + prices[hut];
    if (water < bottle && more < best[hut][water + 1]) {
      best[hut][water + 1] = more;                   //@ buy
      add(heap, [more, hut, water + 1]);             //@ buy
    }
    for (const [other, length] of near[hut]) {
      if (length <= water && paid < best[other][water - length]) {
        best[other][water - length] = paid;          //@ walk
        add(heap, [paid, other, water - length]);    //@ walk
      }
    }
  }
  return -1;                                         //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int cheapestHike(int[] prices, int[][] paths, int bottle, int start, int goal) {
    int n = prices.length;
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] path : paths) {
      near.get(path[0]).add(new int[] {path[1], path[2]});
      near.get(path[1]).add(new int[] {path[0], path[2]});
    }

    int[][] best = new int[n][bottle + 1];
    for (int[] row : best) Arrays.fill(row, Integer.MAX_VALUE);        //@ begin
    best[start][0] = 0;                              //@ begin
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    heap.add(new int[] {0, start, 0});               //@ begin
    while (!heap.isEmpty()) {
      int[] top = heap.poll();                       //@ take
      int paid = top[0], hut = top[1], water = top[2];         //@ take
      if (paid > best[hut][water]) continue;
      if (hut == goal) return paid;                  //@ end
      int more = paid + prices[hut];
      if (water < bottle && more < best[hut][water + 1]) {
        best[hut][water + 1] = more;                 //@ buy
        heap.add(new int[] {more, hut, water + 1});  //@ buy
      }
      for (int[] path : near.get(hut)) {
        int other = path[0], left = water - path[1];
        if (left >= 0 && paid < best[other][left]) {
          best[other][left] = paid;                  //@ walk
          heap.add(new int[] {paid, other, left});   //@ walk
        }
      }
    }
    return -1;                                       //@ none
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int cheapestHike(const vector<int>& prices, const vector<vector<int>>& paths, int bottle,
                 int start, int goal) {
  vector<vector<pair<int, int>>> near(prices.size());
  for (const auto& path : paths) {
    near[path[0]].push_back({path[1], path[2]});
    near[path[1]].push_back({path[0], path[2]});
  }

  vector<vector<int>> best(prices.size(), vector<int>(bottle + 1, INT_MAX));     //@ begin
  using Case = tuple<int, int, int>;
  priority_queue<Case, vector<Case>, greater<>> heap;
  best[start][0] = 0;                                //@ begin
  heap.push({0, start, 0});                          //@ begin
  while (!heap.empty()) {
    auto [paid, hut, water] = heap.top();            //@ take
    heap.pop();                                      //@ take
    if (paid > best[hut][water]) continue;
    if (hut == goal) return paid;                    //@ end
    int more = paid + prices[hut];
    if (water < bottle && more < best[hut][water + 1]) {
      best[hut][water + 1] = more;                   //@ buy
      heap.push({more, hut, water + 1});             //@ buy
    }
    for (auto [other, length] : near[hut]) {
      if (length <= water && paid < best[other][water - length]) {
        best[other][water - length] = paid;          //@ walk
        heap.push({paid, other, water - length});    //@ walk
      }
    }
  }
  return -1;                                         //@ none
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Always fills the bottle', js: changed({ amount: 'bottle - water' }) },
    { name: 'Never comes back to the first hut', js: changed({ fits: 'length <= water && next !== start' }) },
    { name: 'Forgets the size of the bottle', js: changed({ size: '6 * bottle' }).replaceAll('water < bottle', 'water < 6 * bottle') },
    { name: 'Begins with a full bottle', js: changed({ first: 'start * full + bottle' }) },
    { name: 'Walks the paths in one direction only', js: changed({ other: '' }) },
    { name: 'Keeps one price for each hut', js: changed({ taken: 'came[hut] = true;', fits: 'length <= water && !came[next]' }).replace('heap = [];', 'heap = [], came = [];') },
    { name: 'Gives back what is reached last', js: changed({}).replace('return -1;', 'return Math.max(...best.filter((x) => x < Infinity));') },
  ],
  mistakes: [
    { title: 'Keeping only the cheapest arrival', text: 'Whoever arrives more cheaply may have an empty bottle, and whoever paid more has water for the next path. Neither is better in every case, so both have to be kept. The price alone belongs to a hut only together with the water.', wrong: 'Keeps one price for each hut', shows: { prices: [9, 1, 9], paths: [[0, 1, 1], [0, 2, 4]], bottle: 5, start: 0, goal: 2 } },
    { title: 'Deciding how much to buy by a rule', text: 'Filling the bottle wastes money in a dear hut. Buying just what the next path needs misses the cheap one. Let the search decide: a single sip more is one step, and it can stop after each.', wrong: 'Always fills the bottle', shows: { prices: [8, 2, 1], paths: [[0, 1, 1], [1, 2, 2]], bottle: 4, start: 0, goal: 2 } },
    { title: 'Ruling out the way back', text: 'On an ordinary map nobody visits a place twice. Here it can pay: fetch cheap water in a hut off the way and come back through the same hut with a full bottle. It is a new case, so no special rule is needed.', wrong: 'Never comes back to the first hut', shows: { prices: [20, 1, 20], paths: [[0, 1, 2], [0, 2, 3]], bottle: 5, start: 0, goal: 2 } },
    { title: 'Beginning with water', text: 'The bottle is empty in the first hut, so even the first path has to be paid for.', wrong: 'Begins with a full bottle', shows: { prices: [4, 4], paths: [[0, 1, 2]], bottle: 3, start: 0, goal: 1 } },
  ],
  questions: [
    { q: 'Why buy one sip at a time and not any amount?', a: 'With any amount each case would have up to 100 roads for buying alone. One sip at a time leads to the same cases over the ones in between, with the same cost, and each case has only one such road.' },
    { q: 'What changes if the bottle holds a million sips?', a: 'Then there are too many cases. It helps to know that in each hut only two amounts make sense: fill up if the next hut where you buy is dearer, or buy just enough to get there if it is cheaper. With these jumps the size of the bottle no longer matters.' },
    { q: 'May I stop as soon as the goal goes into the heap?', a: 'No. Another case of the goal with less to pay may still be found. It is final when it comes out of the heap, because everything that waits costs at least as much.' },
    { q: 'Is water left over at the goal?', a: 'Never on a cheapest hike. The last sips were bought somewhere, each costs at least 1, and one could have done without them. The search need not know this, it finds it out.' },
  ],
  related: ['fewest-stops-for-fuel', 'ticket-for-k-free-roads', 'shortest-path-in-a-weighted-graph'],
}
