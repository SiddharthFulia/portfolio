const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const L = (i) => (i < 26 ? String.fromCharCode(65 + i) : `X${i}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const hours = (x) => (x === 1 ? '1 hour' : `${x} hours`)
const VALLEY = [[0, 1, 4], [2, 3, 4], [0, 2, 8], [1, 3, 9], [0, 4, 2], [1, 4, 3], [4, 6, 1], [6, 5, 2], [5, 2, 2], [5, 3, 3]]
const SPOTS = [[0, 0], [0, 1.2], [4, 0], [4, 1.2], [1, 0.6], [3, 0.6], [2, 0.6]]
// The fewest hours between any two places, and the first place on the way from one to the other
function waysBetween(n, roads) {
  const dist = upTo(n).map((a) => upTo(n).map((b) => (a === b ? 0 : Infinity))), first = upTo(n).map(() => upTo(n))
  for (const [a, b, h] of roads) dist[a][b] = dist[b][a] = h
  for (const mid of upTo(n)) for (const a of upTo(n)) for (const b of upTo(n)) if (dist[a][mid] + dist[mid][b] < dist[a][b]) { dist[a][b] = dist[a][mid] + dist[mid][b]; first[a][b] = first[a][mid] }
  const way = (a, b) => { const out = [a]; while (a !== b) out.push(a = first[a][b]); return out }
  return { dist, way, pairs: (a, b) => { const w = way(a, b); return w.slice(1).map((x, i) => [w[i], x]) } }
}
// The cheapest network over some places, from links [a, b, hours]. It says null when they do not hang together
function cheapest(places, links) {
  const part = new Map(places.map((x) => [x, x])), top = (x) => (part.get(x) === x ? x : top(part.get(x))), out = []
  for (const [a, b, h] of [...links].sort((x, y) => x[2] - y[2])) if (part.has(a) && part.has(b) && top(a) !== top(b)) { part.set(top(a), top(b)); out.push([a, b, h]) }
  return out.length === places.length - 1 ? out : null
}
const sumOf = (links) => links.reduce((sum, x) => sum + x[2], 0)
const inWords = (links) => list(links.map(([a, b, h]) => `${L(Math.min(a, b))}–${L(Math.max(a, b))} ${h}`))
const painter = (n, roads, important) => (tone = {}, paths = {}) => ({ nodes: upTo(n).map(L), edges: roads, ...(JSON.stringify(roads) === JSON.stringify(VALLEY) ? { pos: SPOTS } : {}), paths, tone: { ...tone, pair: important.filter((x) => !Object.entries(tone).some(([key, xs]) => key !== 'pair' && xs.includes(x))) } })
const connected = (n, roads) => { const seen = new Set([0]); for (const x of seen) for (const [a, b] of roads) { if (a === x) seen.add(b); if (b === x) seen.add(a) } return seen.size === n }
// A connected valley: a tree and some more roads
function valley(n, count, int, many) {
  const roads = [], used = new Set(), put = (a, b) => { const k = Math.min(a, b) * n + Math.max(a, b); if (a !== b && !used.has(k)) { used.add(k); roads.push([a, b, int(1, 20)]) } }
  for (let i = 1; i < n; i++) put(i, int(Math.max(0, i - 6), i - 1))
  while (roads.length < Math.min(many, n * (n - 1) / 2)) put(int(0, n - 1), int(0, n - 1))
  const important = []
  while (important.length < count) { const x = int(0, n - 1); if (!important.includes(x)) important.push(x) }
  return { n, roads, important }
}
// The beginning that the wrong answers share: the fewest hours between any two places
const START = `
  const dist = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, h] of roads) dist[a][b] = dist[b][a] = h;
  for (let mid = 0; mid < n; mid++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);`

export default {
  rank: 793,
  title: 'Connect a few important points',
  known: ['Steiner tree', 'Dreyfus–Wagner algorithm'],
  also: ['minimum Steiner tree in a graph', 'connect the terminals', 'Steiner points', 'cheapest tree through given nodes'],
  level: 'very hard',
  sections: ['shortest-paths', 'dp-advanced'],
  tags: ['graph', 'bitmask', 'dynamic programming', 'shortest path', 'spanning tree'],
  topics: ['mst', 'floyd-warshall', 'graphs'],
  about: 'A storm has blocked all roads of a valley. Which ones do you clear, so that a few important places can reach each other in the fewest hours of work?',

  task: [
    'A storm has blown trees across every road of a valley. There is one crew to clear them, and for each road it is known how many hours that takes.',
    'The valley has `n` places, numbered from 0. An entry `[a, b, hours]` in `roads` is a road between the places `a` and `b` and the hours of work on it. For the first night only the places in `important` count, such as the hospital and the fire station: over cleared roads you must be able to get **from each of them to every other one**.',
    'Return the fewest hours of work in total. The cleared roads may lead through any other place. Before the storm you could get from every place to every other one.',
    'The drawings call place 0 A, place 1 B and so on. So nobody mixes them up with the hours.',
  ],
  call: {
    name: 'fewestHours',
    takes: {
      n: { type: 'int', label: 'Places', min: 2, max: 50, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (a, b, hours)', min: 0, max: 49, least: 1, upTo: 150, most: 11 },
      important: { type: 'int[]', label: 'Important places', min: 0, max: 49, least: 2, upTo: 5, most: 4 },
    },
    gives: 'int',
    valid({ n, roads, important }) {
      if (roads.some((s) => s.length !== 3)) return 'Each road needs two places and its hours, such as [0, 3, 4].'
      if (roads.some(([a, b]) => a === b)) return 'A road has to join two different places.'
      const far = [...roads.flatMap(([a, b]) => [a, b]), ...important].find((x) => x >= n)
      if (far !== undefined) return `There is no place ${far}. With ${n} places the last one is ${n - 1}.`
      if (roads.some((s) => s[2] < 1 || s[2] > 20)) return 'A road takes 1 to 20 hours of work.'
      if (new Set(roads.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < roads.length) return 'Between two places there may be only one road.'
      if (new Set(important).size < important.length) return 'Name each important place only once.'
      if (!connected(n, roads)) return 'From every place there has to be a way to every other one.'
    },
  },
  examples: [
    { in: { n: 7, roads: VALLEY, important: [0, 1, 2, 3] }, out: 13, why: 'A and B meet at E, C and D meet at F, and between them the crew clears E–G and G–F: 2 + 3 + 1 + 2 + 2 + 3 hours. The places E, F and G are not important, but it pays to go there.' },
    { in: { n: 5, roads: [[0, 1, 6], [1, 2, 7], [0, 2, 5], [0, 3, 3], [1, 3, 4], [2, 3, 3], [3, 4, 1]], important: [2, 0, 1] }, out: 10, why: 'All three roads to D take 3 + 4 + 3 hours. Two of the direct roads would take at least 5 + 6. The road to E stays blocked, because nobody has to go there.' },
    { in: { n: 4, roads: [[0, 1, 9], [0, 2, 2], [2, 3, 2], [3, 1, 3]], important: [1, 0] }, out: 7, why: 'With two important places it is the shortest way between them: B, D, C, A with 3 + 2 + 2 hours.' },
  ],
  limits: [
    { is: '2 to 50 places, up to 150 roads, at most one between the same two', so: 'Each of the other 45 places is used or not. That makes 35 million million selections.' },
    { is: '2 to 5 important places', so: 'So the work may triple with each important place. With each other place it must not even double.' },
    { is: 'A road takes 1 to 20 hours', met: ({ roads }) => roads.some((s) => s[2] === 1) && roads.some((s) => s[2] === 20) },
  ],
  hints: [
    'With two important places it is a shortest way. Now a third one joins in. Where does its way meet the way of the other two? Does that have to be an important place?',
    'Suppose somebody tells you all places where the cleared roads fork. How do you find the rest? And how many forks can there be with four important places?',
    'For a group of important places and any place p, ask for the fewest hours that connect the whole group with p. How does the answer for A, B and C follow from the answers for smaller groups?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'the valley, numbers: hours of work' } },
    *steps({ n, roads, important }) {
      const paint = painter(n, roads, important)
      yield { say: 'Seven places and ten blocked roads. The number at a road says how many hours it takes to clear it. A, B, C and D are important.', map: paint() }
      yield { say: 'The two roads A–B and C–D take 4 hours each. But from A nobody gets to C yet, so this does not count.', map: paint({}, { bad: [[0, 1], [2, 3]] }) }
      yield { say: 'With the road A–C it works: 4 + 4 + 8 = 16 hours. But there is something better.', map: paint({}, { now: [[0, 1], [2, 3], [0, 2]] }) }
      yield { say: 'The crew may also clear roads to E, F and G. They are not important themselves, but the four ways can meet there.', map: paint({ now: [4, 5, 6] }, { good: [[0, 4], [1, 4], [4, 6], [6, 5], [5, 2], [5, 3]] }) }
      yield { say: 'These six roads take 2 + 3 + 1 + 2 + 2 + 3 = 13 hours. Nothing cheaper connects A, B, C and D, so return 13.', map: paint({}, { good: [[0, 4], [1, 4], [4, 6], [6, 5], [5, 2], [5, 3]] }) }
    },
  },
  hidden: [
    { name: 'A single road', in: { n: 2, roads: [[1, 0, 20]], important: [0, 1] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All places are important', in: { n: 4, roads: [[0, 1, 3], [1, 2, 8], [2, 3, 1], [3, 0, 6], [0, 2, 4]], important: [3, 1, 0, 2] }, breaks: 'Code that lets all ways meet at one single place.', catches: ['Lets all ways meet at one single place'] },
    { name: 'A star, the middle is not important', in: { n: 5, roads: [[4, 0, 5], [4, 1, 6], [4, 2, 7], [4, 3, 8]], important: [0, 1, 2, 3] }, breaks: 'Code that connects the important places by shortest ways only.', catches: ['Connects the important places by shortest ways only'] },
    { name: 'An important place on the way', in: { n: 5, roads: [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]], important: [0, 2, 4] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'A hub that costs too much', in: { n: 5, roads: [[0, 1, 5], [1, 2, 5], [2, 3, 5], [4, 0, 4], [4, 1, 4], [4, 2, 4], [4, 3, 4]], important: [0, 1, 2] }, breaks: 'Code that takes the cheapest network of all places and then cuts off what is not needed.', catches: ['Cheapest network of all places, then cuts off what is not needed'] },
    { name: 'One hour at a hub', in: { n: 4, roads: [[0, 1, 5], [1, 2, 5], [0, 2, 5], [3, 0, 3], [3, 1, 3], [3, 2, 3]], important: [0, 1, 2] }, breaks: 'Code that always joins the nearest important place to what is cleared so far.', catches: ['Connects the important places by shortest ways only', 'Always joins the nearest important place to what is cleared so far'] },
    { name: 'Five important places', in: { n: 8, roads: [[0, 5, 2], [1, 5, 2], [5, 6, 2], [2, 6, 3], [6, 7, 2], [3, 7, 2], [4, 7, 2], [0, 1, 3], [3, 4, 3], [1, 2, 6], [2, 3, 6]], important: [0, 1, 2, 3, 4] }, breaks: 'Code that always joins the nearest important place to what is cleared so far, or that lets all ways meet at one single place.', catches: ['Connects the important places by shortest ways only', 'Always joins the nearest important place to what is cleared so far', 'Lets all ways meet at one single place'] },
    { name: 'Random, size 50', size: 50, make: 'random', breaks: 'Ways that are right but too slow. “Try which other places to use” runs out of time here.', catches: ['try-the-other-places', 'Connects the important places by shortest ways only', 'Always joins the nearest important place to what is cleared so far', 'Lets all ways meet at one single place', 'Cheapest network of all places, then cuts off what is not needed'] },
    { name: 'Hardest, size 50', size: 50, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try which other places to use” runs out of time here.', catches: ['try-the-other-places', 'Connects the important places by shortest ways only', 'Always joins the nearest important place to what is cleared so far', 'Lets all ways meet at one single place', 'Cheapest network of all places, then cuts off what is not needed'] },
  ],
  random(r, n) {
    if (n === undefined) { const size = r.int(4, 7); return valley(size, r.int(2, Math.min(4, size - 1)), (a, b) => r.int(a, b), size - 1 + r.int(1, 4)) }
    return valley(Math.max(6, n), 5, (a, b) => r.int(a, b), 2 * n)
  },
  worst(n) {
    let seed = 11
    const int = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (Math.floor(seed / 65536) % (b - a + 1)) }
    return valley(Math.max(6, n), 5, int, 3 * n)
  },

  approaches: [
    {
      id: 'try-the-other-places',
      name: 'Try which other places to use',
      time: 'O((m + n²) · 2ⁿ)', space: 'O(n)',
      growth: false,
      cost: 'm is the number of roads. Each place that is not important is used or left out. That doubles the selections with every place, and for each one all roads are looked at. Joining two parts goes through the whole list `part`, n² more for each selection.',
      idea: [
        'If you knew which places are used, the rest would be a known question: the **cheapest network** that connects certain places. Go through the roads from the cheapest to the dearest, and take each one that joins two parts which are still apart.',
        'So try every selection. The bits of the number `chosen` say which places are used. The important ones, `needed`, always have to be in it. `part` tells for each place to which part it belongs, and `links` counts the roads that were taken. They all hang together when there is one road fewer than places.',
      ],
      right: 'The best solution uses some set of places, and this set is tried. For it the cheapest network is found, so the result is never dearer than the best solution. It is never too cheap either: each network that counts really connects all important places.',
      use: 'For a dozen places, and to check the other ways.',
      views: { map: { type: 'graph', label: 'blue: important, green: the best so far' } },
      *steps({ n, roads, important }) {
        const paint = painter(n, roads, important), others = upTo(n).filter((x) => !important.includes(x)), all = 2 ** others.length
        let best = Infinity, net = null, tried = 0, broken = 0
        yield { at: 'begin', say: others.length ? `${list(important.map(L))} have to be in. ${list(others.map(L))} may be used or not: that makes ${all} selections.` : 'All places are important, so there is only one selection.', vars: { best: '–' }, map: paint() }
        for (const set of upTo(all)) {
          const extra = others.filter((_, i) => set >> i & 1), found = cheapest([...important, ...extra], roads), sum = found ? sumOf(found) : Infinity, better = sum < best
          tried++
          if (!found) broken++
          if (!better && all > 8) continue
          if (better) { best = sum; net = found }
          const who = extra.length ? `With ${list(extra.map(L))}` : 'Only the important places'
          yield { at: better ? ['count', 'better'] : found ? 'count' : 'apart', say: found ? `${who}: ${found.length > 6 ? `${found.length} roads` : inWords(found)} ${found.length > 1 ? 'make' : 'makes'} ${hours(sum)}. ${best === Infinity ? '' : better ? 'The best so far.' : `Not better than ${best}.`}` : `${who}: these places do not all hang together, so there is no network.`, vars: { best: best === Infinity ? '–' : best }, map: paint({ now: extra }, { [better ? 'good' : 'bad']: (found ?? []).map(([a, b]) => [a, b]) }) }
        }
        yield { at: 'end', say: `${all === 1 ? 'There was only this selection' : `All ${all} selections are tried`}${broken && all > 8 ? `, ${broken} of them did not hang together` : ''}. The crew needs ${hours(best)}.`, vars: { best }, map: paint({}, { good: net.map(([a, b]) => [a, b]) }) }
        return best
      },
      code: {
        python: `
def fewest_hours(n, roads, important):
    roads = sorted(roads, key=lambda road: road[2])
    needed = sum(1 << x for x in important)
    best = float("inf")
    for chosen in range(1 << n):               #@ begin
        if chosen & needed != needed:
            continue
        part = list(range(n))
        total = links = 0
        for a, b, hours in roads:
            if chosen >> a & chosen >> b & 1 and part[a] != part[b]:
                old = part[a]
                part = [part[b] if x == old else x for x in part]
                total += hours                 #@ count
                links += 1
        if links == bin(chosen).count("1") - 1:    #@ apart
            best = min(best, total)            #@ better
    return best                                #@ end
`,
        js: `
function fewestHours(n, roads, important) {
  roads = [...roads].sort((x, y) => x[2] - y[2]);
  let needed = 0, best = Infinity;
  for (const x of important) needed += 2 ** x;
  for (let chosen = 0; chosen < 2 ** n; chosen++) {   //@ begin
    if ((chosen & needed) !== needed) continue;
    let part = Array.from({ length: n }, (_, i) => i);
    let total = 0, links = 0, places = 0;
    for (let i = 0; i < n; i++) places += chosen >> i & 1;
    for (const [a, b, hours] of roads) {
      if (chosen >> a & chosen >> b & 1 && part[a] !== part[b]) {
        const old = part[a], other = part[b];
        part = part.map((x) => (x === old ? other : x));
        total += hours;                        //@ count
        links++;
      }
    }
    if (links === places - 1) {                //@ apart
      best = Math.min(best, total);            //@ better
    }
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestHours(int n, int[][] roads, int[] important) {
    int[][] sorted = roads.clone();
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);
    long needed = 0;
    for (int x : important) needed |= 1L << x;
    int best = Integer.MAX_VALUE;
    for (long chosen = 0; chosen < 1L << n; chosen++) {   //@ begin
      if ((chosen & needed) != needed) continue;
      int[] part = new int[n];
      for (int i = 0; i < n; i++) part[i] = i;
      int total = 0, links = 0;
      for (int[] road : sorted) {
        int a = road[0], b = road[1];
        if ((chosen >> a & chosen >> b & 1) == 1 && part[a] != part[b]) {
          int old = part[a], other = part[b];
          for (int i = 0; i < n; i++) if (part[i] == old) part[i] = other;
          total += road[2];                    //@ count
          links++;
        }
      }
      if (links == Long.bitCount(chosen) - 1) {   //@ apart
        best = Math.min(best, total);          //@ better
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int fewestHours(int n, vector<vector<int>> roads, const vector<int>& important) {
  sort(roads.begin(), roads.end(), [](auto& x, auto& y) { return x[2] < y[2]; });
  long long needed = 0;
  for (int x : important) needed |= 1LL << x;
  int best = INT_MAX;
  for (long long chosen = 0; chosen < 1LL << n; chosen++) {   //@ begin
    if ((chosen & needed) != needed) continue;
    vector<int> part(n);
    int total = 0, links = 0, places = 0;
    for (int i = 0; i < n; i++) {
      part[i] = i;
      places += chosen >> i & 1;
    }
    for (auto& road : roads) {
      int a = road[0], b = road[1];
      if ((chosen >> a & chosen >> b & 1) && part[a] != part[b]) {
        replace(part.begin(), part.end(), int(part[a]), int(part[b]));
        total += road[2];                      //@ count
        links++;
      }
    }
    if (links == places - 1) {                 //@ apart
      best = min(best, total);                 //@ better
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'choose-the-forks',
      name: 'Choose the forks, the rest are shortest ways',
      time: 'O(n³ + k² · nᵏ⁻²)', space: 'O(n²)',
      growth: false,
      cost: 'k is the number of important places. The shortest ways take n³ steps. Then at most k − 2 forks are chosen among the other places: with 50 places and 5 important ones that is 15,226 selections.',
      idea: [
        'Look at a finished network. A way from A to C has two ends. If B joins it on the way, there is a **fork** and one end more.',
        'Each end is an important place, or else its last road could stay blocked. So with 4 important places there are at most 4 ends and at most 2 forks. With k important places there are at most k − 2 forks.',
        'Call important places and forks **stops**. From stop to stop there are only shortest ways, so work out `dist`, the fewest hours between any two places. For this allow one place after the other as a stopover, `mid`. Then try every choice of at most k − 2 `forks`. `connect` finds the cheapest network: begin at one stop, and always add the nearest one. `away` says how far each open stop is from those already in.',
      ],
      right: 'Take the best network. Its forks are one of the choices. Between two stops that follow each other its roads form a way, and no way is shorter than `dist`. So the cheapest network over these stops costs no more. If two of its ways should share a road, the road is counted twice, so the number can only be too large, never too small.',
      use: 'Good while the important places are few. It also says what the solution looks like, and that helps with the last way.',
      views: { map: { type: 'graph', label: 'blue: important, orange: forks' } },
      *steps({ n, roads, important }) {
        const paint = painter(n, roads, important), { dist, way, pairs } = waysBetween(n, roads), k = important.length, others = upTo(n).filter((x) => !important.includes(x)), known = JSON.stringify([roads, important]) === JSON.stringify([VALLEY, [0, 1, 2, 3]])
        const vars = (best) => ({ best: best === Infinity ? '–' : best })
        if (known) {
          yield { at: [], say: 'Look at a finished network first. It begins with a way from A to C. A way has two ends.', vars: vars(Infinity), map: paint({}, { good: pairs(0, 2) }) }
          yield { at: [], say: 'Now B joins the way at E. So E is a fork, and there is one end more: A, B and C.', vars: vars(Infinity), map: paint({ now: [4] }, { good: [...pairs(0, 2), [1, 4]] }) }
          yield { at: [], say: 'D joins at F, the second fork, and is the fourth end. Every end is an important place, so with 4 of them there are at most 2 forks.', vars: vars(Infinity), map: paint({ now: [4, 5] }, { good: [...pairs(0, 2), [1, 4], [3, 5]] }) }
        } else yield { at: [], say: `A way has two ends, and every fork adds one more. Each end is important, so with ${k} important places there ${k === 3 ? 'is at most 1 fork' : k === 2 ? 'is no fork' : `are at most ${k - 2} forks`}.`, vars: vars(Infinity), map: paint() }
        const longest = important.flatMap((a, i) => important.slice(i + 1).map((b) => [a, b])).reduce((a, b) => (way(...b).length > way(...a).length ? b : a))
        yield { at: 'dist', say: `From stop to stop only shortest ways are of use. Work them out for all places: ${L(longest[0])} to ${L(longest[1])}, for example, takes ${hours(dist[longest[0]][longest[1]])}${way(...longest).length > 2 ? ` by way of ${list(way(...longest).slice(1, -1).map(L))}` : ''}.`, vars: vars(Infinity), map: paint({}, { now: pairs(...longest) }) }
        const choices = upTo(2 ** others.length).map((set) => others.filter((_, i) => set >> i & 1)).filter((f) => f.length <= k - 2).sort((a, b) => a.length - b.length)
        let best = Infinity, net = null, hidden = 0
        for (const forks of choices) {
          const stops = [...important, ...forks], links = stops.flatMap((a, i) => stops.slice(i + 1).map((b) => [a, b, dist[a][b]])), found = cheapest(stops, links), sum = sumOf(found), better = sum < best
          if (!better && choices.length > 8) { hidden++; continue }
          if (better) { best = sum; net = found }
          yield { at: better ? ['connect', 'better'] : 'connect', say: `${forks.length ? `${forks.length === 1 ? 'Fork' : 'Forks'} ${list(forks.map(L))}` : 'No fork'}: ${found.length > 1 ? 'the ways ' : 'the way '}${inWords(found)} ${found.length > 1 ? 'make' : 'takes'} ${hours(sum)}. ${better ? 'The best so far.' : `Not better than ${best}.`}`, vars: vars(best), map: paint({ now: forks }, { [better ? 'good' : 'bad']: found.flatMap(([a, b]) => pairs(a, b)) }) }
        }
        yield { at: 'end', say: `${choices.length === 1 ? 'There was only this choice.' : `All ${choices.length} choices are tried${hidden ? `, ${hidden} of them were not better` : ''}.`} The crew needs ${hours(best)}.`, vars: vars(best), map: paint({}, { good: net.flatMap(([a, b]) => pairs(a, b)) }) }
        return best
      },
      code: {
        python: `
from itertools import combinations

def fewest_hours(n, roads, important):
    dist = [[0 if a == b else 9999 for b in range(n)] for a in range(n)]
    for a, b, hours in roads:
        dist[a][b] = dist[b][a] = hours
    for mid in range(n):
        for a in range(n):
            for b in range(n):
                dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b])   #@ dist

    def connect(stops):
        away = {x: dist[stops[0]][x] for x in stops[1:]}
        total = 0
        while away:
            stop = min(away, key=away.get)     #@ connect
            total += away.pop(stop)
            for x in away:
                away[x] = min(away[x], dist[stop][x])
        return total

    others = [x for x in range(n) if x not in important]
    best = 9999
    for size in range(len(important) - 1):
        for forks in combinations(others, size):
            best = min(best, connect([*important, *forks]))   #@ better
    return best                                #@ end
`,
        js: `
function fewestHours(n, roads, important) {
  const dist = Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, hours] of roads) dist[a][b] = dist[b][a] = hours;
  for (let mid = 0; mid < n; mid++) {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
      }
    }
  }

  function connect(stops) {
    const away = new Map(stops.slice(1).map((x) => [x, dist[stops[0]][x]]));
    let total = 0;
    while (away.size) {
      let stop = -1;
      for (const [x, h] of away) if (stop < 0 || h < away.get(stop)) stop = x;   //@ connect
      total += away.get(stop);
      away.delete(stop);
      for (const [x, h] of away) away.set(x, Math.min(h, dist[stop][x]));
    }
    return total;
  }

  let best = Infinity;
  function choose(next, forks) {
    best = Math.min(best, connect([...important, ...forks]));   //@ better
    if (forks.length >= important.length - 2) return;
    for (let x = next; x < n; x++) {
      if (!important.includes(x)) choose(x + 1, [...forks, x]);
    }
  }
  choose(0, []);
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] dist;
  static int best;

  static int fewestHours(int n, int[][] roads, int[] important) {
    dist = new int[n][n];
    for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) dist[a][b] = a == b ? 0 : 9999;
    for (int[] r : roads) dist[r[0]][r[1]] = dist[r[1]][r[0]] = r[2];
    for (int mid = 0; mid < n; mid++) {
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
        }
      }
    }
    best = 9999;
    List<Integer> stops = new ArrayList<>();
    for (int x : important) stops.add(x);
    choose(0, stops, important.length - 2);
    return best;                               //@ end
  }

  static void choose(int next, List<Integer> stops, int forks) {
    best = Math.min(best, connect(stops));     //@ better
    if (forks == 0) return;
    for (int x = next; x < dist.length; x++) {
      if (stops.contains(x)) continue;
      stops.add(x);
      choose(x + 1, stops, forks - 1);
      stops.remove(stops.size() - 1);
    }
  }

  static int connect(List<Integer> stops) {
    Map<Integer, Integer> away = new HashMap<>();
    for (int x : stops.subList(1, stops.size())) away.put(x, dist[stops.get(0)][x]);
    int total = 0;
    while (!away.isEmpty()) {
      int stop = Collections.min(away.keySet(), Comparator.comparing(away::get));   //@ connect
      total += away.remove(stop);
      for (int x : away.keySet()) away.put(x, Math.min(away.get(x), dist[stop][x]));
    }
    return total;
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

vector<vector<int>> dist;
int best;

int connect(const vector<int>& stops) {
  map<int, int> away;
  for (int x : stops) if (x != stops[0]) away[x] = dist[stops[0]][x];
  int total = 0;
  while (!away.empty()) {
    int stop = min_element(away.begin(), away.end(),           //@ connect
        [](auto& x, auto& y) { return x.second < y.second; })->first;
    total += away[stop];
    away.erase(stop);
    for (auto& [x, hours] : away) hours = min(hours, dist[stop][x]);
  }
  return total;
}

void choose(int next, vector<int>& stops, int forks) {
  best = min(best, connect(stops));            //@ better
  if (forks == 0) return;
  for (int x = next; x < (int)dist.size(); x++) {
    if (find(stops.begin(), stops.end(), x) != stops.end()) continue;
    stops.push_back(x);
    choose(x + 1, stops, forks - 1);
    stops.pop_back();
  }
}

int fewestHours(int n, const vector<vector<int>>& roads, vector<int> important) {
  dist.assign(n, vector<int>(n, 9999));
  for (int a = 0; a < n; a++) dist[a][a] = 0;
  for (auto& r : roads) dist[r[0]][r[1]] = dist[r[1]][r[0]] = r[2];
  for (int mid = 0; mid < n; mid++) {
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
      }
    }
  }
  best = 9999;
  choose(0, important, (int)important.size() - 2);
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'groups-that-meet',
      name: 'Let groups meet, then go on together',
      time: 'O(n³ + 3ᵏ · n + 2ᵏ · n²)', space: 'O(2ᵏ · n + n²)',
      growth: false,
      cost: 'k is the number of important places. In a split each of them is in the one part, in the other or in none. So there are at most 3ᵏ splits. With 10 important places the code tries 18,660. The choice of 8 forks among 40 other places would be 77 million.',
      idea: [
        'Build the network from the ends. A and B set out, meet somewhere, and **go on together**, so from there each hour of work serves both. Later the group AB meets C, and they go on as ABC. In the end they arrive at D.',
        'So `cost[group][p]` is the number of hours that connect all places of the group with the place p. The bits of the number `group` say who is in it. For a single place it is the shortest way, and that stands in `dist`.',
        'For a larger group there are two moves. **Meet**: split the group into `part` and the rest, and add their numbers at the same place q. `meet[q]` keeps the cheapest split. **Go on**: from q take the shortest way to p. Of all places q the cheapest counts.',
        'The last important place, `last`, is in no group. `ends` are here only the places that set out, all important ones except `last`. When the group of all `ends` stands in the table, its number at `last` is the answer.',
      ],
      right: 'Take the cheapest network for a group and p, and follow it from p until it forks or comes to a place of the group. Call this place q. What was passed is a way from p to q, and at q the network falls into two smaller ones, each for a part of the group. Both moves are tried with all q and all splits, and smaller groups have smaller numbers, so their rows are final.',
      use: 'When few places have to be connected in a large network: cables between a few computers, pipes between a few houses, or wires between a few pins.',
      views: { map: { type: 'graph', label: 'blue: important, orange: where they meet' }, cost: { type: 'grid', label: 'hours that connect a group with a place' } },
      *steps({ n, roads, important }) {
        const paint = painter(n, roads, important), { dist, way, pairs } = waysBetween(n, roads), ends = important.slice(0, -1), last = important.at(-1), full = 2 ** ends.length - 1
        const name = (group) => ends.filter((_, i) => group >> i & 1).map(L).join(''), several = (group) => list(ends.filter((_, i) => group >> i & 1).map(L)), single = (group) => !(group & (group - 1))
        const cost = upTo(full + 1).map(() => Array(n).fill('')), meet = [], from = []
        // All numbers first, so that the steps can look at the places that matter in the end
        for (let g = 1; g <= full; g++) {
          meet[g] = Array(n).fill(Infinity)
          from[g] = Array(n).fill(null)
          if (single(g)) { meet[g] = [...dist[ends[Math.log2(g)]]]; continue }
          for (let part = (g - 1) & g; part; part = (part - 1) & g) for (const q of upTo(n)) { const x = best(part, q) + best(g ^ part, q); if (x < meet[g][q]) { meet[g][q] = x; from[g][q] = part } }
        }
        function place(g, p) { return single(g) ? p : upTo(n).reduce((a, q) => (meet[g][q] + dist[q][p] < meet[g][a] + dist[a][p] ? q : a), p) }
        function best(g, p) { const q = place(g, p); return meet[g][q] + dist[q][p] }
        const uses = new Map()
        const net = (g, p) => { if (single(g)) return pairs(ends[Math.log2(g)], p); const q = place(g, p); return [...net(from[g][q], q), ...net(g ^ from[g][q], q), ...pairs(q, p)] }
        const mark = (g, p) => { if (single(g)) return; const q = place(g, p); uses.set(g, [q, p]); mark(from[g][q], q); mark(g ^ from[g][q], q) }
        mark(full, last)
        // The drawing shows only the rows that a step needs: two parts of a group and the group itself
        const table = (groups, tone = {}) => ({ rows: groups.map((g) => cost[g].map((x) => (x === Infinity ? '' : x))), top: upTo(n).map(L), left: groups.map(name), tone })
        const state = (at, say, map, groups, tone) => ({ at, say, map, cost: table(groups, tone) }), singles = ends.map((_, i) => 1 << i)
        yield state('dist', `${L(last)} is the goal. ${ends.length === 1 ? `Only ${L(ends[0])} has to get there.` : `${list(ends.map(L))} set out, meet on the way and go on together until they are there.`} So we need the shortest ways between all places.`, paint({ now: [last] }), singles)
        const start = upTo(n).filter((x) => x !== ends[0]).reduce((a, b) => (way(ends[0], b).length > way(ends[0], a).length ? b : a))
        cost[1] = [...dist[ends[0]]]
        yield state('single', `The row ${L(ends[0])} says how many hours connect ${L(ends[0])} with each place. ${L(start)}, for example, needs ${dist[ends[0]][start]}${way(ends[0], start).length > 2 ? ` by way of ${list(way(ends[0], start).slice(1, -1).map(L))}` : ''}.`, paint({}, { now: pairs(ends[0], start) }), singles, { now: [[0, start]] })
        if (ends.length > 1) {
          for (const i of upTo(ends.length)) cost[1 << i] = [...dist[ends[i]]]
          yield state('single', `The same for ${list(ends.slice(1).map(L))}. These are all groups with a single place.`, paint(), singles, { good: ends.slice(1).flatMap((_, i) => upTo(n).map((p) => [i + 1, p])) })
        }
        let first = true
        for (let g = 1; g <= full; g++) {
          if (single(g)) continue
          const moved = upTo(n).filter((p) => best(g, p) < meet[g][p]), cheap = upTo(n).reduce((a, b) => (meet[g][b] < meet[g][a] ? b : a))
          const [q, goal] = uses.get(g) ?? (moved.length ? [place(g, moved[0]), moved[0]] : [cheap, cheap])
          const part = Math.min(from[g][q], g ^ from[g][q]), rest = g ^ part, a = best(part, q), b = best(rest, q), rows = [part, rest, g], parts = [[0, q], [1, q]]
          const who = (group, x) => { const one = single(group), called = one ? L(ends[Math.log2(group)]) : `the group ${name(group)}`; return x === 0 ? `${called} is there already` : `${called} takes ${x}` }
          const after = upTo(n).map((p) => best(g, p)), others = moved.filter((p) => p !== q && p !== goal), others2 = others.map((p) => [2, p])
          if (!first && g !== full) {
            cost[g] = after
            yield state(['meet', 'go'], `${several(g)} in the same two moves: at ${L(q)} they meet for ${a} + ${b} = ${a + b}. ${goal === q ? 'Going on makes no other number smaller.' : `From there ${L(goal)} is reached with ${meet[g][q]} + ${dist[q][goal]} = ${best(g, goal)}.`}`, paint({ now: [q] }, { good: net(g, goal) }), rows, { pair: parts, now: [[2, q]], good: goal === q ? [] : [[2, goal], ...others2] })
            continue
          }
          cost[g] = [...meet[g]]
          yield state('meet', `${first ? `Now ${several(g)} together. They` : several(g)} can meet at ${L(q)}: ${who(part, a)}, ${who(rest, b)}, together ${a + b}.${first ? ' Do the same for every place.' : ''}${single(g ^ (g & -g)) ? '' : ' All splits of the group are tried, the cheapest one counts.'}`, paint({ now: [q] }, { good: [...net(part, q), ...net(rest, q)] }), rows, { pair: parts, now: [[2, q]] })
          cost[g] = after
          const text = goal !== q ? `${first ? 'Then they go on together. ' : ''}From ${L(q)} the way to ${L(goal)} takes ${dist[q][goal]}: ${meet[g][q]} + ${dist[q][goal]} = ${best(g, goal)}.${meet[g][goal] === best(g, goal) ? '' : ` That is less than the ${meet[g][goal]} for a meeting at ${L(goal)}.`}` : g === full ? `They met right at ${L(q)}, and that is the goal. Nobody has to go on.` : 'Then they could go on together, but that makes no other number smaller here.'
          yield state('go', text, paint({ now: [q] }, { good: net(g, goal) }), rows, { good: [[2, goal], ...others2] })
          first = false
        }
        const split = single(full) ? [full] : [Math.min(from[full][place(full, last)], full ^ from[full][place(full, last)]), Math.max(from[full][place(full, last)], full ^ from[full][place(full, last)]), full]
        yield state('end', `Read the row ${name(full)} at ${L(last)}: ${hours(best(full, last))} connect ${important.length === 2 ? 'both' : `all ${important.length}`} important places. The marked roads are the ones to clear.`, paint({}, { good: net(full, last) }), split, { good: [[split.length - 1, last]] })
        return best(full, last)
      },
      code: {
        python: `
def fewest_hours(n, roads, important):
    dist = [[0 if a == b else 9999 for b in range(n)] for a in range(n)]
    for a, b, hours in roads:
        dist[a][b] = dist[b][a] = hours
    for mid in range(n):
        for a in range(n):
            for b in range(n):
                dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b])   #@ dist

    *ends, last = important
    cost = [[9999] * n for _ in range(1 << len(ends))]
    for i, x in enumerate(ends):
        cost[1 << i] = dist[x]                 #@ single
    for group in range(1, len(cost)):
        meet = cost[group][:]
        # every smaller group inside: 111 has 110, 101, 100, 011, 010 and 001
        part = (group - 1) & group
        while part:
            for q in range(n):
                both = cost[part][q] + cost[group ^ part][q]
                meet[q] = min(meet[q], both)   #@ meet
            part = (part - 1) & group
        for p in range(n):
            cost[group][p] = min(meet[q] + dist[q][p] for q in range(n))   #@ go
    return cost[-1][last]                      #@ end
`,
        js: `
function fewestHours(n, roads, important) {
  const dist = Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, hours] of roads) dist[a][b] = dist[b][a] = hours;
  for (let mid = 0; mid < n; mid++) {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
      }
    }
  }

  const ends = important.slice(0, -1), last = important[ends.length];
  const cost = Array.from({ length: 1 << ends.length }, () => Array(n).fill(Infinity));
  ends.forEach((x, i) => { cost[1 << i] = [...dist[x]]; });   //@ single
  for (let group = 1; group < cost.length; group++) {
    const meet = [...cost[group]];
    // every smaller group inside: 111 has 110, 101, 100, 011, 010 and 001
    for (let part = (group - 1) & group; part; part = (part - 1) & group) {
      for (let q = 0; q < n; q++) {
        const both = cost[part][q] + cost[group ^ part][q];
        meet[q] = Math.min(meet[q], both);     //@ meet
      }
    }
    for (let p = 0; p < n; p++) {
      for (let q = 0; q < n; q++) {
        cost[group][p] = Math.min(cost[group][p], meet[q] + dist[q][p]);   //@ go
      }
    }
  }
  return cost[cost.length - 1][last];          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestHours(int n, int[][] roads, int[] important) {
    int[][] dist = new int[n][n];
    for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) dist[a][b] = a == b ? 0 : 9999;
    for (int[] r : roads) dist[r[0]][r[1]] = dist[r[1]][r[0]] = r[2];
    for (int mid = 0; mid < n; mid++) {
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
        }
      }
    }

    int ends = important.length - 1, last = important[ends];
    int[][] cost = new int[1 << ends][n];
    for (int[] row : cost) Arrays.fill(row, 9999);
    for (int i = 0; i < ends; i++) cost[1 << i] = dist[important[i]].clone();   //@ single
    for (int group = 1; group < cost.length; group++) {
      int[] meet = cost[group].clone();
      // every smaller group inside: 111 has 110, 101, 100, 011, 010 and 001
      for (int part = (group - 1) & group; part > 0; part = (part - 1) & group) {
        for (int q = 0; q < n; q++) {
          int both = cost[part][q] + cost[group ^ part][q];
          meet[q] = Math.min(meet[q], both);   //@ meet
        }
      }
      for (int p = 0; p < n; p++) {
        for (int q = 0; q < n; q++) {
          cost[group][p] = Math.min(cost[group][p], meet[q] + dist[q][p]);   //@ go
        }
      }
    }
    return cost[cost.length - 1][last];        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestHours(int n, const vector<vector<int>>& roads, const vector<int>& important) {
  vector<vector<int>> dist(n, vector<int>(n, 9999));
  for (int a = 0; a < n; a++) dist[a][a] = 0;
  for (auto& r : roads) dist[r[0]][r[1]] = dist[r[1]][r[0]] = r[2];
  for (int mid = 0; mid < n; mid++) {
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
      }
    }
  }

  int ends = important.size() - 1, last = important.back();
  vector<vector<int>> cost(1 << ends, vector<int>(n, 9999));
  for (int i = 0; i < ends; i++) cost[1 << i] = dist[important[i]];   //@ single
  for (int group = 1; group < 1 << ends; group++) {
    vector<int> meet = cost[group];
    // every smaller group inside: 111 has 110, 101, 100, 011, 010 and 001
    for (int part = (group - 1) & group; part > 0; part = (part - 1) & group) {
      for (int q = 0; q < n; q++) {
        int both = cost[part][q] + cost[group ^ part][q];
        meet[q] = min(meet[q], both);          //@ meet
      }
    }
    for (int p = 0; p < n; p++) {
      for (int q = 0; q < n; q++) {
        cost[group][p] = min(cost[group][p], meet[q] + dist[q][p]);   //@ go
      }
    }
  }
  return cost.back()[last];                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Connects the important places by shortest ways only',
      js: `function fewestHours(n, roads, important) {${START}
  const away = new Map(important.slice(1).map((x) => [x, dist[important[0]][x]])); let sum = 0;
  while (away.size) { const [x, h] = [...away].reduce((a, b) => (b[1] < a[1] ? b : a)); sum += h; away.delete(x); for (const [y, g] of away) away.set(y, Math.min(g, dist[x][y])); }
  return sum;
}`,
    },
    {
      name: 'Always joins the nearest important place to what is cleared so far',
      js: `function fewestHours(n, roads, important) {${START}
  const near = new Map(roads.flatMap(([a, b, h]) => [[a * n + b, h], [b * n + a, h]])), net = new Set([important[0]]), open = new Set(important.slice(1)); let sum = 0;
  while (open.size) {
    let from = -1, to = -1;
    for (const x of net) for (const y of open) if (from < 0 || dist[x][y] < dist[from][to]) { from = x; to = y; }
    sum += dist[from][to]; open.delete(to);
    for (let at = from; at !== to;) { net.add(at); for (let y = 0; y < n; y++) if (near.has(at * n + y) && near.get(at * n + y) + dist[y][to] === dist[at][to]) { at = y; break; } }
    net.add(to); for (const x of net) open.delete(x);
  }
  return sum;
}`,
    },
    {
      name: 'Lets all ways meet at one single place',
      js: `function fewestHours(n, roads, important) {${START}
  return Math.min(...dist.map((row) => important.reduce((sum, x) => sum + row[x], 0)));
}`,
    },
    {
      name: 'Cheapest network of all places, then cuts off what is not needed',
      js: `function fewestHours(n, roads, important) {
  const part = Array.from({ length: n }, (_, i) => i); let net = [];
  for (const [a, b, h] of [...roads].sort((x, y) => x[2] - y[2])) if (part[a] !== part[b]) { const old = part[a], other = part[b]; for (let i = 0; i < n; i++) if (part[i] === old) part[i] = other; net.push([a, b, h]); }
  for (;;) {
    const ends = Array(n).fill(0); for (const [a, b] of net) { ends[a]++; ends[b]++; }
    const less = net.filter(([a, b]) => ![a, b].some((x) => ends[x] === 1 && !important.includes(x)));
    if (less.length === net.length) return net.reduce((sum, x) => sum + x[2], 0);
    net = less;
  }
}`,
    },
  ],
  mistakes: [
    {
      title: 'Looking only at the important places',
      text: 'Joining them by the shortest ways between them forgets that three ways can meet in the middle. If each of three places is 3 hours from a hub and 5 hours from the others, the hub needs 9 hours and two direct roads need 10.',
      wrong: 'Connects the important places by shortest ways only',
      shows: { n: 4, roads: [[0, 1, 5], [1, 2, 5], [0, 2, 5], [3, 0, 3], [3, 1, 3], [3, 2, 3]], important: [0, 1, 2] },
    },
    {
      title: 'Connecting everything first and cutting afterwards',
      text: 'The cheapest network of all places takes many short roads, because it has to go everywhere. Between two important places it may make a long detour. After the cutting this detour is still there.',
      wrong: 'Cheapest network of all places, then cuts off what is not needed',
      shows: { n: 4, roads: [[0, 1, 4], [0, 2, 3], [2, 3, 3], [3, 1, 3]], important: [0, 1] },
    },
    {
      title: 'Letting all of them meet at the same place',
      text: 'With three important places one meeting place is enough. With four or more there can be several. If all have to come to one place, some roads are counted again and again.',
      wrong: 'Lets all ways meet at one single place',
      shows: { n: 6, roads: [[0, 4, 1], [1, 4, 1], [4, 5, 9], [2, 5, 1], [3, 5, 1]], important: [0, 1, 2, 3] },
    },
    {
      title: 'Forgetting to go on after a meeting',
      text: 'The sum of two numbers at a place only says what a meeting right there costs. Often it is cheaper to meet somewhere else and walk the rest together. Without this second move the shared part of the way is paid twice.',
    },
  ],
  questions: [
    { q: 'What is the name of this problem?', a: 'It is the Steiner tree problem, after the Swiss mathematician Jakob Steiner. The way with the groups was published by Stuart Dreyfus and Robert Wagner in 1971.' },
    { q: 'Why is it so much harder than connecting all places?', a: 'If all places are to be connected, taking the cheapest useful road again and again is right. Here nobody tells you which of the other places are worth a visit. For many important places no quick method is known.' },
    { q: 'Why is the last important place in no group?', a: 'It saves half of the table. All others set out and arrive there, so the answer stands in the row of the largest group. Any of the important places can be the last one, the result is the same.' },
    { q: 'How do I get the roads and not only the hours?', a: 'Note for each number how it came about: the place q where the group met and the split that was cheapest there. Then go back from the answer: the way from q to p, and after that the two parts at q in the same manner.' },
    { q: 'And with hundreds of important places?', a: 'Then people take a solution that is not perfect. Joining the important places by shortest ways between them never takes twice the best number of hours. In our valley it is 15 in place of 13.' },
  ],
  related: ['cheapest-network-that-connects-all', 'shortest-tour-over-all-links', 'shortest-round-trip-through-all-towns', 'well-or-pipe'],
}
