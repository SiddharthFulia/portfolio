const isles = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const sum = (xs) => xs.map((x, i) => (i ? `${x < 0 ? '-' : '+'} ${Math.abs(x)}` : String(x))).join(' ')
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const word = (x) => (x === Infinity ? '' : x)
// The first sample: two triangles, and the portals between them lead to the left only
const spots = (n, portals) => (String(portals) === '0,1,3,1,2,-2,3,1,5,2,0,1,5,3,1,4,5,-4,5,2,3,3,4,2' ? { pos: [[0, 0.6], [0.95, 0], [0.95, 1.2], [2.05, 0], [3, 0.6], [2.05, 1.2]] } : {})
const map = (n, portals, more = {}) => ({ nodes: isles(n), edges: portals, ...spots(n, portals), ...more })
const nextOf = (n, portals) => { const next = isles(n).map(() => []); for (const [a, b, price] of portals) next[a].push([b, price]); return next }

export default {
  rank: 312,
  title: 'Round trip with a negative length',
  known: ['negative cycle detection', 'Bellman-Ford algorithm', 'Floyd-Warshall algorithm'],
  also: ['negative cycle', 'detect a negative weight cycle', 'arbitrage'],
  level: 'hard',
  tags: ['shortest path', 'graph', 'dynamic programming', 'matrix'],
  topics: ['dijkstra-bellman', 'floyd-warshall', 'graphs'],
  about: 'Portals between the islands of a game cost coins, and some pay you. Can a player get rich by going round and round?',

  task: [
    'In a game there are `n` islands, numbered from 0 to `n - 1`. A portal `[a, b, price]` takes you from island `a` to island `b`, only in this direction, and costs `price` coins. Some portals have a negative price: they pay you coins. You may owe coins on the way.',
    'Before the game comes out, somebody has to check it. If a player can start on some island, go through portals back to the same island and have more coins than before, then this can be repeated for ever. Return whether there is such a round trip: one whose prices add up to less than 0.',
  ],
  call: {
    name: 'endlessCoins',
    takes: {
      n: { type: 'int', label: 'Islands', min: 1, max: 200, most: 7 },
      portals: { type: 'int[][]', label: 'Portals (from, to, price)', min: -100, max: 199, least: 0, upTo: 2000, most: 10 },
    },
    gives: 'bool',
    valid({ n, portals }) {
      const known = new Set()
      for (const portal of portals) {
        if (portal.length !== 3) return 'Each portal needs two islands and a price, such as [0, 3, -5].'
        const [a, b, price] = portal, far = [a, b].find((x) => x < 0 || x >= n)
        if (far !== undefined) return `There is no island ${far}. With ${n} islands the last one is ${n - 1}.`
        if (a === b) return 'A portal leads to another island, not to its own.'
        if (price > 100) return 'A portal costs at most 100 coins.'
        if (known.has(`${a} ${b}`)) return `There are two portals from ${a} to ${b}. One is allowed.`
        known.add(`${a} ${b}`)
      }
    },
  },
  examples: [
    { in: { n: 6, portals: [[0, 1, 3], [1, 2, -2], [3, 1, 5], [2, 0, 1], [5, 3, 1], [4, 5, -4], [5, 2, 3], [3, 4, 2]] }, out: true, why: 'The trip 3, 4, 5, 3 costs 2 - 4 + 1 = -1, so each round brings a coin. The trip 0, 1, 2, 0 costs 3 - 2 + 1 = 2.' },
    { in: { n: 3, portals: [[0, 1, 4], [1, 2, -7], [2, 0, 3]] }, out: false, why: 'The round costs 4 - 7 + 3 = 0. You are back with as many coins as before, not with more.' },
    { in: { n: 4, portals: [[0, 1, -9], [1, 2, -9], [0, 3, -9], [3, 2, -9]] }, out: false, why: 'All portals pay, but none leads back. Nobody can use them twice.' },
  ],
  limits: [
    { is: '1 to 200 islands', so: 'The number of round trips through that many islands is beyond all counting. They cannot be tried one by one.' },
    { is: '0 to 2,000 portals, at most one from an island to another one', so: 'Going through all of them 200 times is only 400,000 small steps.' },
    { is: 'Prices from -100 to 100', met: ({ portals }) => portals.some((p) => p[2] === -100) || portals.some((p) => p[2] === 100), so: 'A single negative price proves nothing. What counts is the sum of the whole round.' },
  ],
  hints: [
    'Suppose there is no such round trip. How many portals does the cheapest way between two islands need at most?',
    'Write 0 on every island and let the portals make these numbers smaller, round after round. When does that come to an end, and when never?',
    'What does it tell you if a way with n portals is cheaper than all ways with fewer?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'islands, and the price of each portal', directed: true } },
    *steps({ n, portals }) {
      const draw = (say, way = [], look = 'pair', vars = {}) => ({ say, vars, map: map(n, portals, { tone: { [look]: [...new Set(way)] }, paths: { [look]: pairs(way) } }) })
      yield draw('Six islands. A portal with a price above 0 takes coins, one below 0 pays. Wanted: is there a round trip that ends with more coins than it began?')
      yield draw('Round 0, 1, 2, 0: the prices are 3, -2 and 1. Together 2, so every round costs 2 coins, although one portal pays.', [0, 1, 2, 0], 'bad', { total: 2 })
      yield draw('Round 3, 4, 5, 3: the prices are 2, -4 and 1. Together -1, so every round brings a coin.', [3, 4, 5, 3], 'good', { total: -1 })
      yield { ...draw('From 3 to 1 and from 5 to 2 there is no way back, so these portals are in no round trip.'), map: map(n, portals, { tone: { pair: [3, 1, 5, 2] }, paths: { pair: [[3, 1], [5, 2]] } }) }
      yield draw('One round with a negative sum is enough, wherever it lies. The answer is true.', [3, 4, 5, 3], 'good', { total: -1 })
    },
  },
  cases: [
    { name: 'One island', in: { n: 1, portals: [] } },
    { name: 'There and back with a gain', in: { n: 3, portals: [[1, 2, 5], [2, 1, -6]] } },
    { name: 'There and back for nothing', in: { n: 2, portals: [[0, 1, 5], [1, 0, -5]] } },
    { name: 'A long chain listed from its end', in: { n: 5, portals: [[3, 4, -1], [2, 3, -1], [1, 2, -1], [0, 1, -1]] } },
    { name: 'A round through all islands', in: { n: 7, portals: [[5, 6, 3], [4, 5, -8], [3, 4, 2], [2, 3, 2], [1, 2, -3], [0, 1, 1], [6, 0, 2]] } },
    { name: 'A gain only over the shortcut', in: { n: 5, portals: [[0, 1, 2], [1, 2, 3], [2, 3, 2], [3, 0, -6], [1, 3, 3], [3, 4, -20]] } },
    { name: 'Behind the start, no way back', in: { n: 5, portals: [[0, 1, 4], [2, 3, -3], [3, 4, 1], [4, 2, 1], [2, 0, 9]] } },
    { name: 'Two rounds that share an island', in: { n: 5, portals: [[0, 1, 6], [1, 0, -5], [1, 2, -4], [2, 1, 5], [2, 3, 1], [3, 4, -7], [4, 2, 6]] } },
    { name: 'Two portals that just pay', in: { n: 2, portals: [[0, 1, -100], [1, 0, 99]] } },
  ],
  large: [50, 200],
  random(r, n = r.int(2, 6)) {
    const portals = [], known = new Set(), big = n > 7, height = r.ints(n, 0, big ? 60 : 6)
    // Prices made from heights never have a gainful round. Now and then one portal gets cheaper.
    for (let t = 0; t < (big ? 14 * n : 24) && portals.length < (big ? 10 * n : 9); t++) {
      const a = r.int(0, n - 1), b = r.int(0, n - 1)
      if (a === b || known.has(`${a} ${b}`)) continue
      known.add(`${a} ${b}`)
      portals.push([a, b, height[b] - height[a] + r.int(0, big ? 30 : 3)])
    }
    if (r.chance(0.6)) for (const i of r.ints(big ? 3 : 2, 0, Math.max(0, portals.length - 1))) if (portals[i]) portals[i][2] = Math.max(-100, portals[i][2] - r.int(1, big ? 40 : 4))
    return { n, portals }
  },
  // A chain of paying portals listed from its end, and dear ones back: no gain, but every round changes something
  worst(n) {
    const portals = []
    for (let i = n - 1; i > 0; i--) portals.push([i - 1, i, -1])
    for (let jump = 1; portals.length < 10 * n && jump < Math.min(n, 60); jump++) for (let a = jump; a < n && portals.length < 10 * n; a++) portals.push([a, a - jump, 100])
    return { n, portals }
  },

  approaches: [
    {
      id: 'every-round-trip',
      name: 'Walk every round trip',
      time: 'O(n!)', space: 'O(n + m)',
      cost: 'From each island the walk splits at every portal. With 15 islands that are all joined there are about 250 billion round trips.',
      idea: [
        'Start on an island and go through portals to islands that are not used yet. Add up the prices. Whenever a portal leads back to the start, a round trip is complete: is its sum below 0?',
        'Then take the last portal back and try the next one. To see each round only once, count its smallest island as the start and never go to a smaller one.',
      ],
      right: 'Rounds that pass an island twice need no look. Such a round can be cut there into two smaller ones, and if the sum of both is negative, at least one of them is negative too. All others are walked, each from its smallest island.',
      use: 'For a handful of islands. It has one advantage: it finds the trip itself without any extra work.',
      views: { map: { type: 'graph', label: 'the way so far', directed: true }, way: { type: 'row', label: 'islands on the way', index: false } },
      *steps({ n, portals }) {
        const next = nextOf(n, portals), way = [], prices = [], shown = 60
        let count = 0
        const total = () => prices.reduce((a, b) => a + b, 0)
        const draw = (at, say, look = 'pair', closed) => ({ at, say, vars: way.length ? { start: way[0], sum: total() + (closed ?? 0) } : {}, map: map(n, portals, { tone: look === 'pair' ? { pair: way.slice(0, -1), now: way.slice(-1) } : { [look]: way }, paths: { [look]: pairs(closed === undefined ? way : [...way, way[0]]) } }), way: { cells: closed === undefined ? way : [...way, way[0]], tone: look === 'pair' ? { now: [way.length - 1].filter((i) => i >= 0) } : { [look]: isles(way.length + 1) } } })
        yield draw('begin', 'Wanted is a round trip whose prices add up to less than 0. Take each island in turn as the start, and walk every round from there.')
        const go = function* (x) {
          for (const [y, price] of next[x]) {
            if (y === way[0]) {
              const all = total() + price
              if (++count <= shown || all < 0) yield draw(all < 0 ? 'gain' : 'close', `A portal leads back to ${y}. The round costs ${sum([...prices, price])} = ${all}. ${all < 0 ? 'That is less than 0: found one.' : all ? 'That is more than 0, no gain.' : 'That is exactly 0, no gain.'}`, all < 0 ? 'good' : 'bad', price)
              if (all < 0) return true
            } else if (y > way[0] && !way.includes(y)) {
              way.push(y)
              prices.push(price)
              if (++count <= shown) yield draw('walk', next[y].some(([z]) => z === way[0] || (z > way[0] && !way.includes(z))) ? `From ${x} on to ${y} for ${price}. Together ${total()} so far.` : `From ${x} on to ${y} for ${price}. From there no portal leads on or back to ${way[0]}. Take it back.`)
              if (yield* go(y)) return true
              way.pop()
              prices.pop()
            }
          }
          return false
        }
        for (let start = 0; start < n; start++) {
          way.push(start)
          if (++count <= shown) yield draw('start', `Start on ${start}. ${next[start].some(([y]) => y > start) ? `Only islands above ${start} may follow${start ? ', the smaller ones have had their turn' : ''}.` : 'No portal leads on to a larger island, so no round begins here.'}`)
          if (yield* go(start)) return true
          way.pop()
        }
        yield draw('none', 'Every round trip is walked, and none has a sum below 0. The answer is false.')
        return false
      },
      code: {
        python: `
def endless_coins(n, portals):
    leads_to = [[] for _ in range(n)]
    for a, b, price in portals:
        leads_to[a].append((b, price))
    used = [False] * n

    def gain(start, island, total):
        used[island] = True                        #@ start walk
        for other, price in leads_to[island]:
            if other == start and total + price < 0:   #@ close gain
                return True                        #@ gain
            if other > start and not used[other]:  #@ walk
                if gain(start, other, total + price):   #@ walk
                    return True
        used[island] = False
        return False

    for start in range(n):                         #@ begin
        if gain(start, start, 0):                  #@ start
            return True
    return False                                   #@ none
`,
        js: `
function endlessCoins(n, portals) {
  const leadsTo = Array.from({ length: n }, () => []);
  for (const [a, b, price] of portals) leadsTo[a].push([b, price]);
  const used = Array(n).fill(false);

  function gain(start, island, total) {
    used[island] = true;                             //@ start walk
    for (const [other, price] of leadsTo[island]) {
      if (other === start && total + price < 0) return true;   //@ close gain
      if (other > start && !used[other]) {           //@ walk
        if (gain(start, other, total + price)) return true;    //@ walk
      }
    }
    used[island] = false;
    return false;
  }

  for (let start = 0; start < n; start++) {          //@ begin
    if (gain(start, start, 0)) return true;          //@ start
  }
  return false;                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> leadsTo;
  static boolean[] used;

  static boolean gain(int start, int island, int total) {
    used[island] = true;                             //@ start walk
    for (int[] portal : leadsTo.get(island)) {
      int other = portal[0], price = portal[1];
      if (other == start && total + price < 0) return true;    //@ close gain
      if (other > start && !used[other]) {           //@ walk
        if (gain(start, other, total + price)) return true;    //@ walk
      }
    }
    used[island] = false;
    return false;
  }

  static boolean endlessCoins(int n, int[][] portals) {
    leadsTo = new ArrayList<>();
    for (int i = 0; i < n; i++) leadsTo.add(new ArrayList<>());
    for (int[] portal : portals) {
      leadsTo.get(portal[0]).add(new int[] {portal[1], portal[2]});
    }
    used = new boolean[n];

    for (int start = 0; start < n; start++) {        //@ begin
      if (gain(start, start, 0)) return true;        //@ start
    }
    return false;                                    //@ none
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

struct Player {
  vector<vector<pair<int, int>>> leadsTo;
  vector<bool> used;

  bool gain(int start, int island, int total) {
    used[island] = true;                             //@ start walk
    for (auto [other, price] : leadsTo[island]) {
      if (other == start && total + price < 0) return true;    //@ close gain
      if (other > start && !used[other]) {           //@ walk
        if (gain(start, other, total + price)) return true;    //@ walk
      }
    }
    used[island] = false;
    return false;
  }
};

bool endlessCoins(int n, const vector<vector<int>>& portals) {
  Player player;
  player.leadsTo.resize(n);
  player.used.assign(n, false);
  for (const auto& portal : portals) {
    player.leadsTo[portal[0]].push_back({portal[1], portal[2]});
  }

  for (int start = 0; start < n; start++) {          //@ begin
    if (player.gain(start, start, 0)) return true;   //@ start
  }
  return false;                                      //@ none
}
`,
      },
    },
    {
      id: 'table-of-pairs',
      name: 'Fill a table of all pairs',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'For each of the n islands that is allowed as a stop, all n · n entries of the table are looked at once.',
      idea: [
        'Make a table that says for every two islands how many coins the cheapest way from the row to the column costs. At first only direct portals count. Then allow island 0 as a stop in between, then 1 as well, and so on: is it cheaper to go to the new stop first and on from there?',
        'On the diagonal, from an island to itself, there is a 0 at first, for staying where you are. If a number there sinks below 0, there is a way that leads back to the start with a gain.',
      ],
      right: 'A round trip that gains has a largest island on it. When this one is allowed as a stop, the ways to it and back from it are in the table already, as they need only smaller stops. So the diagonal sinks below 0 then at the latest. And without such a round no entry on the diagonal can ever be less than 0, because each belongs to a real way.',
      use: 'When the network is small and you want the cheapest ways between all pairs anyway. Stop as soon as the diagonal sinks: going on, the numbers would run away and soon be too large.',
      views: { map: { type: 'graph', label: 'orange: the stop that is allowed now', directed: true }, table: { type: 'grid', label: 'cheapest way so far, from row to column' } },
      *steps({ n, portals }) {
        const cost = isles(n).map((i) => isles(n).map((j) => (i === j ? 0 : Infinity)))
        for (const [a, b, price] of portals) cost[a][b] = price
        const draw = (at, say, vars, tone, cells) => ({ at, say, vars, map: map(n, portals, tone), table: { rows: cost.map((row) => row.map(word)), top: isles(n), left: isles(n), tone: cells } })
        const diagonal = isles(n).map((i) => [i, i])
        yield draw('begin', 'Wanted is a round trip that costs less than 0. The table holds the price of each portal, and 0 on the diagonal: staying costs nothing.', {}, {}, { kept: diagonal })
        for (let k = 0; k < n; k++) {
          const better = []
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (cost[i][k] + cost[k][j] < cost[i][j]) { cost[i][j] = cost[i][k] + cost[k][j]; better.push([i, j]) }
          const found = isles(n).find((i) => cost[i][i] < 0)
          if (found !== undefined) {
            yield draw('gain', `With ${k} as a stop, the diagonal sinks: from ${found} back to ${found} for ${cost[found][found]}. So there is a round trip with a gain. Stop here, the answer is true.`, { stop: k }, { tone: { now: [k], good: isles(n).filter((i) => i !== k && cost[i][i] < 0) } }, { pair: better.filter(([i, j]) => i !== j), good: diagonal.filter(([i]) => cost[i][i] < 0) })
            return true
          }
          yield draw('stop', better.length ? `Allow ${k} as a stop. ${better.length <= 3 ? `Cheaper over ${k}: ${list(better.map(([i, j]) => `from ${i} to ${j} for ${cost[i][j]}`))}` : `${better.length} ways get cheaper over ${k}`}. The diagonal is still 0.` : `Allow ${k} as a stop. No way gets cheaper over it, and the diagonal is still 0.`, { stop: k }, { tone: { now: [k] }, paths: { now: portals.filter(([a, b]) => a === k || b === k).map(([a, b]) => [a, b]) } }, { kept: diagonal, pair: better })
        }
        yield draw('none', 'Every island was allowed as a stop, and the diagonal has stayed at 0. No round trip brings a gain, the answer is false.', {}, {}, { kept: diagonal })
        return false
      },
      code: {
        python: `
def endless_coins(n, portals):
    cost = [[float("inf")] * n for _ in range(n)]
    for i in range(n):
        cost[i][i] = 0                             #@ begin
    for a, b, price in portals:
        cost[a][b] = price                         #@ begin

    for stop in range(n):                          #@ stop
        onward = cost[stop]
        for i in range(n):
            first = cost[i][stop]                  #@ stop
            if first == float("inf"):
                continue
            cost[i] = [min(direct, first + rest) for direct, rest in zip(cost[i], onward)]   #@ stop
        if any(cost[i][i] < 0 for i in range(n)):  #@ gain
            return True                            #@ gain
    return False                                   #@ none
`,
        js: `
function endlessCoins(n, portals) {
  const cost = Array.from({ length: n }, () => Array(n).fill(Infinity));
  for (let i = 0; i < n; i++) cost[i][i] = 0;        //@ begin
  for (const [a, b, price] of portals) cost[a][b] = price;   //@ begin

  for (let stop = 0; stop < n; stop++) {             //@ stop
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        cost[i][j] = Math.min(cost[i][j], cost[i][stop] + cost[stop][j]);   //@ stop
      }
    }
    for (let i = 0; i < n; i++) if (cost[i][i] < 0) return true;   //@ gain
  }
  return false;                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean endlessCoins(int n, int[][] portals) {
    final int FAR = 1_000_000;                       // no portal and no way yet
    int[][] cost = new int[n][n];
    for (int i = 0; i < n; i++) {
      Arrays.fill(cost[i], FAR);
      cost[i][i] = 0;                                //@ begin
    }
    for (int[] portal : portals) cost[portal[0]][portal[1]] = portal[2];   //@ begin

    for (int stop = 0; stop < n; stop++) {           //@ stop
      for (int i = 0; i < n; i++) {
        if (cost[i][stop] == FAR) continue;
        for (int j = 0; j < n; j++) {
          if (cost[stop][j] == FAR) continue;
          cost[i][j] = Math.min(cost[i][j], cost[i][stop] + cost[stop][j]);   //@ stop
        }
      }
      for (int i = 0; i < n; i++) if (cost[i][i] < 0) return true;   //@ gain
    }
    return false;                                    //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool endlessCoins(int n, const vector<vector<int>>& portals) {
  const int FAR = 1'000'000;                         // no portal and no way yet
  vector<vector<int>> cost(n, vector<int>(n, FAR));
  for (int i = 0; i < n; i++) cost[i][i] = 0;        //@ begin
  for (const auto& portal : portals) cost[portal[0]][portal[1]] = portal[2];   //@ begin

  for (int stop = 0; stop < n; stop++) {             //@ stop
    for (int i = 0; i < n; i++) {
      if (cost[i][stop] == FAR) continue;
      for (int j = 0; j < n; j++) {
        if (cost[stop][j] == FAR) continue;
        cost[i][j] = min(cost[i][j], cost[i][stop] + cost[stop][j]);   //@ stop
      }
    }
    for (int i = 0; i < n; i++) if (cost[i][i] < 0) return true;       //@ gain
  }
  return false;                                      //@ none
}
`,
      },
    },
    {
      id: 'does-it-ever-stop',
      name: 'n rounds: does it ever come to rest',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'There are at most n rounds, and each goes once through the m portals. If a round changes nothing, it is over sooner.',
      idea: [
        'Put a player with 0 coins spent on every island, on all at the same time. The number `spent` at an island is the least anybody can have spent when arriving there, over ways with few portals at first.',
        'In each round go through all portals. If the number at `a` plus the price is less than the number at `b`, write the smaller one at `b`. If a round changes nothing, all numbers are at rest: no gain is possible anywhere. If even round n still changes something, there is a round trip with a gain.',
      ],
      right: [
        'After k rounds the numbers are at least as good as the best ways with up to k portals. A way that passes no island twice has at most n - 1 portals. So without a gainful round everything has come to rest after n - 1 rounds.',
        'If round n still finds something better, the way behind it passes some island twice. The round in between must have made it cheaper, otherwise you could leave it out. That is the round trip we look for. The other way about: at rest, every portal costs at least the difference of its two numbers. Added up along any round, these differences cancel out, so every round costs at least 0.',
      ],
      use: 'The usual way, short and quick. Because it begins on all islands at once, it finds the round wherever it lies.',
      views: { map: { type: 'graph', label: 'number at an island: least spent so far', directed: true } },
      *steps({ n, portals }) {
        const spent = Array(n).fill(0), from = Array(n).fill(null)
        const draw = (at, say, vars, tone = {}, paths = {}) => ({ at, say, vars, map: map(n, portals, { notes: [...spent], tone, paths }) })
        yield draw('begin', `Wanted is a round trip that costs less than 0. A player stands on every island and has spent 0. If nobody can go on getting cheaper, there is none.`, {}, { kept: isles(n) })
        for (let round = 1; round <= n; round++) {
          const changed = []
          for (const [a, b, price] of portals) {
            if (spent[a] + price >= spent[b]) continue
            const before = spent[b]
            spent[b] = spent[a] + price
            from[b] = a
            if (!changed.includes(b)) changed.push(b)
            if (round === 1) yield draw('better', `Round 1: whoever is on ${a} has spent ${spent[a]}, and the portal to ${b} costs ${price}. That makes ${spent[b]}, less than ${before}.`, { round }, { pair: [a], now: [b] }, { now: [[a, b]] })
          }
          if (!changed.length) {
            yield draw('rest', `Round ${round} changes nothing: everything is at rest, and no round could change it again. No round trip brings a gain. The answer is false.`, { round }, { good: isles(n) })
            return false
          }
          if (round === n) {
            // Go back often enough to stand inside of the round, then walk it once
            let x = changed.at(-1)
            for (let i = 0; i < n; i++) x = from[x]
            const trip = [x]
            do trip.unshift(from[trip[0]]); while (trip[0] !== x)
            yield draw('gain', `Round ${n} still changes ${list(changed)}. A way without repeats has at most ${n - 1} ${n === 2 ? 'portal' : 'portals'}, so this one goes round: ${trip.join(', ')}. The answer is true.`, { round }, { good: trip }, { good: pairs(trip) })
            return true
          }
          yield draw(round === 1 ? 'next' : ['better', 'next'], round === 1 ? `Round 1 is over and has changed ${list(changed)}. These may make others cheaper, so go through all portals again.` : `Round ${round} makes ${list(changed.map((b) => `${b} sink to ${spent[b]}`).slice(0, 4))}${changed.length > 4 ? ' and others too' : ''}. ${n - round === 1 ? 'One round is left.' : `${n - round} rounds are left.`}`, { round }, { now: changed })
        }
      },
      code: {
        python: `
def endless_coins(n, portals):
    spent = [0] * n                                #@ begin
    for _ in range(n):                             #@ next
        changed = False                            #@ next
        for a, b, price in portals:
            if spent[a] + price < spent[b]:        #@ better
                spent[b] = spent[a] + price        #@ better
                changed = True
        if not changed:                            #@ rest
            return False                           #@ rest
    return True                                    #@ gain
`,
        js: `
function endlessCoins(n, portals) {
  const spent = Array(n).fill(0);                    //@ begin
  for (let round = 1; round <= n; round++) {         //@ next
    let changed = false;                             //@ next
    for (const [a, b, price] of portals) {
      if (spent[a] + price < spent[b]) {             //@ better
        spent[b] = spent[a] + price;                 //@ better
        changed = true;
      }
    }
    if (!changed) return false;                      //@ rest
  }
  return true;                                       //@ gain
}
`,
        java: `
class Solution {
  static boolean endlessCoins(int n, int[][] portals) {
    int[] spent = new int[n];                        //@ begin
    for (int round = 1; round <= n; round++) {       //@ next
      boolean changed = false;                       //@ next
      for (int[] portal : portals) {
        int a = portal[0], b = portal[1], price = portal[2];
        if (spent[a] + price < spent[b]) {           //@ better
          spent[b] = spent[a] + price;               //@ better
          changed = true;
        }
      }
      if (!changed) return false;                    //@ rest
    }
    return true;                                     //@ gain
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool endlessCoins(int n, const vector<vector<int>>& portals) {
  vector<int> spent(n, 0);                           //@ begin
  for (int round = 1; round <= n; round++) {         //@ next
    bool changed = false;                            //@ next
    for (const auto& portal : portals) {
      int a = portal[0], b = portal[1], price = portal[2];
      if (spent[a] + price < spent[b]) {             //@ better
        spent[b] = spent[a] + price;                 //@ better
        changed = true;
      }
    }
    if (!changed) return false;                      //@ rest
  }
  return true;                                       //@ gain
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins on island 0 only',
      js: `
function endlessCoins(n, portals) {
  const spent = Array(n).fill(Infinity);
  spent[0] = 0;
  for (let round = 1; round <= n; round++) {
    let changed = false;
    for (const [a, b, price] of portals) {
      if (spent[a] + price < spent[b]) { spent[b] = spent[a] + price; changed = true; }
    }
    if (!changed) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Says yes to any round with a paying portal',
      js: `
function endlessCoins(n, portals) {
  const reach = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [a, b] of portals) reach[a][b] = true;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (reach[i][k]) for (let j = 0; j < n; j++) if (reach[k][j]) reach[i][j] = true;
  return portals.some(([a, b, price]) => price < 0 && reach[b][a]);
}
`,
    },
    {
      name: 'Stops one round too early',
      js: `
function endlessCoins(n, portals) {
  const spent = Array(n).fill(0);
  for (let round = 1; round < n; round++) {
    let changed = false;
    for (const [a, b, price] of portals) {
      if (spent[a] + price < spent[b]) { spent[b] = spent[a] + price; changed = true; }
    }
    if (!changed) return false;
  }
  return n > 1;
}
`,
    },
    {
      name: 'Counts a round that costs exactly 0',
      js: `
function endlessCoins(n, portals) {
  const cost = Array.from({ length: n }, () => Array(n).fill(Infinity));
  for (const [a, b, price] of portals) cost[a][b] = price;
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cost[i][j] = Math.min(cost[i][j], cost[i][k] + cost[k][j]);
    for (let i = 0; i < n; i++) if (cost[i][i] <= 0) return true;
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning on one island', text: 'From island 0 you may never get to the round that gains. Begin on all islands at once, with 0 everywhere. That costs nothing extra.', wrong: 'Begins on island 0 only', shows: { n: 3, portals: [[2, 1, -2], [1, 2, 1], [1, 0, 1]] } },
    { title: 'Being content with a negative price', text: 'A portal that pays 2 does not help if the way back costs 3. Only the sum over the whole round tells whether it gains.', wrong: 'Says yes to any round with a paying portal', shows: { n: 2, portals: [[0, 1, -2], [1, 0, 3]] } },
    { title: 'Counting the rounds wrongly', text: 'A chain of n islands has n - 1 portals. Listed from its end, each round brings a change one island further, so round n - 1 may still change something without any gain. Only round n proves it.', wrong: 'Stops one round too early', shows: { n: 3, portals: [[1, 2, -1], [0, 1, -1]] } },
    { title: 'Taking 0 for a gain', text: 'A round that costs 0 gives back what it took, no more. Compare with “less than”, not with “less than or equal”.', wrong: 'Counts a round that costs exactly 0', shows: { n: 2, portals: [[0, 1, 4], [1, 0, -4]] } },
    { title: 'Letting the numbers run away', text: 'Once a round gains, the numbers in the table of pairs can double with every further stop and soon leave the range of an int. So look at the diagonal after each stop and leave at once.' },
  ],
  questions: [
    { q: 'How do I find the trip itself?', a: 'Write down for each island from which one its number came last. If round n changes an island, follow these notes back n times. Then you are certainly inside the round, and following them once more until the same island comes again shows it.' },
    { q: 'Why may every island begin with 0?', a: 'Imagine one more island with a free portal to each of the others. No portal leads to it, so it adds no round trip. Beginning there and going through its portals gives exactly 0 everywhere.' },
    { q: 'What has this to do with exchanging money?', a: 'There you multiply rates and look for a round whose product is above 1. With logarithms products become sums, and with a minus sign in front the question is the one from here.' },
    { q: 'Why not begin with the cheapest island, as for ordinary shortest ways?', a: 'That rests on the rule that a way never gets cheaper when it goes on. Here it can, so no island may be called final early.' },
    { q: 'Can it be over sooner than after n rounds?', a: 'Often. If there is no gain, most networks come to rest after a few rounds, and the program stops there. A gain can also be noticed earlier by following the notes back from time to time.' },
  ],
  related: ['shortest-path-with-negative-lengths', 'shortest-paths-between-all-pairs', 'is-there-a-circle-of-arrows'],
}
