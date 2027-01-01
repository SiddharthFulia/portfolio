const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[0, 1, 9], [2, 1, 6], [2, 0, 4], [3, 4, 8], [4, 5, 3], [3, 2, 5]]
const spots = (canals) => (String(canals) === String(FIRST) ? { pos: [[0, 0], [0.3, 1.5], [1.3, 0.5], [2.4, 0.5], [3.1, 1.5], [3.7, 0]] } : {})
const picture = (berths, canals, more = {}) => ({ nodes: range(0, berths.length), edges: canals, ...spots(canals), ...more })
const place = (k) => (k === 1 ? 'largest' : `${k}${['th', 'st', 'nd', 'rd'][k] ?? 'th'} largest`)
// The ports a ship can reach, in the order in which it finds them
function reach(canals, port, draft) {
  const found = [port]
  for (const v of found) for (const [a, b, depth] of canals) if (depth >= draft) { if (a === v && !found.includes(b)) found.push(b); if (b === v && !found.includes(a)) found.push(a) }
  return found
}
const anyCanals = (r, n, m, most) => range(0, m).map(() => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, most)] })
const MOST = 1000000
// A walk for every ship with some lines changed, for the wrong answers
const changed = ({ fits = 'depth >= draft', found = 'group(near, port, draft)', pick = 'sizes[k - 1] ?? -1', turn = 'b - a', list = 'seen' }) => `
function kthPorts(berths, canals, ships) {
  const near = berths.map(() => []);
  for (const [a, b, depth] of canals) { near[a].push([b, depth]); near[b].push([a, depth]); }
  const group = (near, port, draft) => {
    const seen = new Set([port]);
    for (const v of seen) for (const [b, depth] of near[v]) if (${fits}) seen.add(b);
    return seen;
  };
  return ships.map(([port, draft, k]) => {
    const seen = ${found}, sizes = [...${list}].map((v) => berths[v]).sort((a, b) => ${turn});
    return ${pick};
  });
}
`

export default {
  rank: 16023,
  title: 'K-th largest port for a ship of given depth',
  known: ['Kruskal reconstruction tree', 'persistent segment tree'],
  also: ['k-th largest in a threshold component', 'Kruskal tree with a persistent segment tree', 'DSU tree queries'],
  level: 'very hard',
  sections: ['tree-techniques', 'offline-methods'],
  parts: { 'shortest-paths': 'bottleneck-paths' },
  tags: ['spanning tree', 'union-find', 'binary lifting', 'segment tree', 'tree'],
  topics: ['mst', 'dsu', 'segment-trees'],
  about: 'Ports are joined by canals of different depth, and every ship lies at its own depth in the water. How large is the k-th largest port it can get to?',

  task: [
    'A country has ports, numbered from 0. `berths[v]` is the size of port `v`, the number of ships that find room there. An entry `[a, b, depth]` of `canals` joins two ports in both directions. A ship can only use a canal that is **at least as deep** as the ship lies in the water.',
    'For every entry `[port, draft, k]` of `ships` a captain asks: my ship lies in port `port` and reaches `draft` down into the water. Of all ports I can get to, over as many canals as I like, how large is the `k`-th largest? The port where the ship lies counts as well.',
    'Return one number for each ship, in the order of the list. Ports of the same size count one by one. If a ship can get to fewer than `k` ports, its answer is -1.',
  ],
  call: {
    name: 'kthPorts',
    takes: {
      berths: { type: 'int[]', label: 'Size of each port', min: 1, max: MOST, least: 1, upTo: 20000, most: 7 },
      canals: { type: 'int[][]', label: 'Canals (two ports, depth)', min: 0, max: MOST, least: 0, upTo: 40000, most: 8 },
      ships: { type: 'int[][]', label: 'Ships (port, draft, k)', min: 0, max: MOST, least: 1, upTo: 20000, most: 5 },
    },
    gives: 'int[]',
    valid({ berths, canals, ships }) {
      const n = berths.length, wrong = (v) => `There is no port ${v}. With ${n} ports the last one is ${n - 1}.`
      for (const canal of canals) {
        if (canal.length !== 3) return 'Each canal needs two ports and its depth, such as [0, 2, 15].'
        if (canal[0] >= n || canal[1] >= n) return wrong(Math.max(canal[0], canal[1]))
        if (canal[0] === canal[1]) return `A canal leads from port ${canal[0]} to itself.`
        if (canal[2] < 1) return 'A canal is at least 1 deep.'
      }
      for (const ship of ships) {
        if (ship.length !== 3) return 'Each ship needs its port, its draft and k, such as [0, 5, 2].'
        if (ship[0] >= n) return wrong(ship[0])
        if (ship[1] < 1) return 'A ship reaches at least 1 down into the water.'
        if (ship[2] < 1 || ship[2] > n) return `k lies between 1 and the number of ports, ${n}.`
      }
    },
  },
  examples: [
    { in: { berths: [12, 30, 7, 25, 18, 40], canals: FIRST, ships: [[2, 6, 2], [3, 5, 3], [5, 4, 2], [4, 3, 1]] }, out: [12, 18, -1, 40], why: 'With draft 6 the first ship gets from 2 to 1 and 0. The sizes are 30, 12 and 7. With draft 5 the second one gets everywhere but to port 5: 30, 25, 18 and so on. The third one cannot leave port 5, so there is no second port for it. The last one gets everywhere.' },
    { in: { berths: [5, 9, 9, 2], canals: [[0, 1, 4], [1, 2, 4], [0, 2, 1]], ships: [[0, 4, 2], [0, 4, 3], [3, 1, 1]] }, out: [9, 5, 2], why: 'Ports 1 and 2 are equally large, and both count. So the second largest is 9 and the third largest 5. No canal leads to port 3, but its own ship is there.' },
  ],
  limits: [
    { is: '1 to 20,000 ports' },
    { is: '0 to 40,000 canals' },
    { is: '1 to 20,000 ships', so: 'A walk over up to 40,000 canals for every ship would be 800 million steps, and the sizes have to be sorted each time as well.' },
    { is: 'Sizes, depths and drafts from 1 to 1,000,000', met: ({ berths, canals, ships }) => berths.includes(MOST) && canals.some((x) => x[2] === MOST) && ships.some((x) => x[1] === MOST), so: 'You cannot prepare an answer for each draft. Only the depths that occur matter.' },
  ],
  hints: [
    'Dig the canals one after the other, the deepest first. Which ports hang together at a certain moment, and for which ships is this the right picture?',
    'Note each joining of two groups as a new node above them, with the depth of its canal. How do you find the group of a ship in this tree, without going through all nodes?',
    'If the ports are written in a row in the right order, each node stands for one stretch of this row. And for the k-th largest number of a stretch there is a structure.',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'ports and canals with their depth' }, sizes: { type: 'row', label: 'sizes of the ports it can get to' } },
    *steps({ berths, canals, ships }) {
      const draw = (say, ship, cells, tone = {}) => {
        const group = ship ? reach(canals, ship[0], ship[1]) : [], open = ship ? canals.filter((x) => x[2] >= ship[1]) : []
        return { say, map: picture(berths, canals, { notes: berths, tone: ship ? { now: [ship[0]], pair: group.filter((v) => v !== ship[0]) } : {}, paths: ship ? { pair: open.filter((x) => group.includes(x[0])).map((x) => x.slice(0, 2)), bad: canals.filter((x) => x[2] < ship[1]).map((x) => x.slice(0, 2)) } : {} }), sizes: { cells, tone } }
      }
      yield draw('Beside each port stands its size, on each canal its depth.', null, [])
      yield draw('The first ship lies in port 2 and has a draft of 6. It can use the canals of depth 6 and 9, but not those of 5 and 4.', ships[0], [30, 12, 7])
      yield draw('So it gets to the ports 2, 1 and 0. The second largest of them has size 12.', ships[0], [30, 12, 7], { good: [1] })
      yield draw('The second ship has draft 5. Now the canal between 2 and 3 is deep enough, and the third largest port has 18.', ships[1], [30, 25, 18, 12, 7], { good: [2] })
      yield draw('The third ship has draft 4, and its only canal is 3 deep. There is no second port for it: -1.', ships[2], [40], { bad: [0] })
      yield draw('The last ship, with draft 3, gets everywhere. The largest port of all has 40.', ships[3], [40, 30, 25, 18, 12, 7], { good: [0] })
    },
  },
  hidden: [
    { name: 'One port, one ship', in: { berths: [3], canals: [], ships: [[0, 7, 1]] }, breaks: 'Forgetting the port where the ship lies. It is the only one.', catches: ['Leaves out the own port'] },
    { name: 'Just deep enough', in: { berths: [4, 8, 6], canals: [[0, 1, 5], [1, 2, 4]], ships: [[0, 5, 1], [0, 4, 2], [0, 6, 1]] }, breaks: 'Asking for canals that are deeper than the draft. With draft 5 a depth of 5 is enough.', catches: ['Uses deeper canals only'] },
    { name: 'One step further is too shallow', in: { berths: [10, 20, 30, 40], canals: [[0, 1, 9], [1, 2, 7], [2, 3, 5]], ships: [[0, 8, 1], [0, 7, 1], [0, 6, 1], [3, 6, 1]] }, breaks: 'Climbing to the first node that is too shallow instead of stopping below it.', catches: ['Climbs one step too high'] },
    { name: 'Sizes that occur often', in: { berths: [5, 5, 3, 5, 3], canals: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2]], ships: [[4, 2, 3], [4, 2, 4], [0, 1, 2]] }, breaks: 'Counting each size once. The third largest port has 5 berths, like the two before.', catches: ['Counts equal sizes once'] },
    { name: 'The same size in two groups', in: { berths: [7, 7, 2, 2], canals: [[0, 1, 4], [1, 3, 3], [3, 2, 9]], ships: [[1, 4, 2], [1, 3, 3], [2, 3, 2]] }, breaks: 'Dropping ports of the same size. Both ports of 7 count, and both of 2.', catches: ['Counts equal sizes once'] },
    { name: 'From the other end', in: { berths: [1, 2, 3, 4, 5], canals: [[0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 4, 6]], ships: [[0, 6, 1], [0, 6, 2], [4, 1, 5]] }, breaks: 'Sorting the wrong way round. The largest port is number 1, not the smallest.', catches: ['Counts from the smallest'] },
    { name: 'Too few ports', in: { berths: [6, 2, 9, 4], canals: [[0, 1, 3], [2, 3, 3]], ships: [[0, 3, 2], [0, 3, 3], [2, 1, 4]] }, breaks: 'Giving the smallest port if there are fewer than k. The answer is -1 then.', catches: ['Gives the smallest if there are too few'] },
    { name: 'A way round over deep water', in: { berths: [1, 2, 3, 4], canals: [[0, 1, 2], [0, 2, 8], [2, 3, 7], [3, 1, 9]], ships: [[0, 6, 3], [1, 6, 1], [0, 8, 1]] }, breaks: 'Looking at the canals of the own port only. The direct canal to port 1 is too shallow, but there is a way over 2 and 3.', catches: ['Looks at direct canals only'] },
    { name: 'Everything at its largest', in: { berths: [1000000, 999999, 1], canals: [[0, 1, 1000000], [1, 2, 999999]], ships: [[0, 1000000, 2], [2, 1000000, 1], [2, 999999, 3]] }, breaks: 'Too small a number for no limit at all. Here drafts and depths reach 1,000,000.' },
    { name: 'Largest size, by chance', size: 20000, make: 'random', breaks: 'Walking anew for each ship. Most ships get to most of the ports.', catches: ['walk'] },
    { name: 'Largest size, a long chain', size: 20000, make: (r, n) => ({ berths: r.list(n, () => r.int(1, MOST)), canals: [...range(1, n).map((v) => [v - 1, v, MOST - 2 * v]), ...range(1, n).map((v) => [v - 1, v, MOST - 2 * v - 1]), [0, n - 1, 1], [n - 1, 0, 1]], ships: r.list(n, () => [r.int(0, Math.min(n - 1, 9)), MOST - r.int(n, 2 * n), r.int(1, Math.max(1, Math.floor(n / 2)))]) }), breaks: 'Climbing node by node. The ports join one at a time, so the tree of joinings is a chain of 19,999 nodes.', catches: ['walk'] },
    { name: 'Largest size, one depth for all', size: 20000, make: (r, n) => ({ berths: r.list(n, () => r.int(1, MOST)), canals: anyCanals(r, n, 2 * n, 1).map(([a, b]) => [a, b, MOST]), ships: r.list(n, (i) => [r.int(0, n - 1), i % 4 ? MOST : r.int(1, MOST), r.int(1, n)]) }), breaks: 'Stopping at the first of several nodes with the same depth. Here all joinings have the same one.', catches: ['walk'] },
    { name: 'Largest size, small groups', size: 20000, make: (r, n) => ({ berths: r.list(n, () => r.int(1, 50)), canals: range(0, 2 * n).map((i) => { const a = i % n, from = a - (a % 5), to = Math.min(n, from + 5); return to - from < 2 ? [a, a - 1, 1] : [a, from + ((a - from + 1 + (i % (to - from - 1))) % (to - from)), r.int(2, 30)] }), ships: r.list(n, () => [r.int(0, n - 1), r.int(2, 30), r.int(1, 5)]) }), breaks: 'Mixing up groups that never come together. There are thousands of trees, not one.' },
    { name: 'Largest size, hardly any canal', size: 20000, make: (r, n) => ({ berths: range(0, n).map((v) => MOST - v), canals: [[0, n - 1, MOST]], ships: range(0, n).map((v) => [v, 1 + ((v * 50) % MOST), 1 + (v % 2)]) }), want: ({ berths, ships }) => ships.map(([v, , k]) => (v === 0 || v === berths.length - 1 ? berths[k === 1 ? 0 : berths.length - 1] : k === 1 ? berths[v] : -1)), breaks: 'Expecting that all ports are joined in the end. Nearly every port stays alone.' },
  ],
  random(r, n) {
    if (n) return { berths: r.list(n, () => r.int(1, MOST)), canals: anyCanals(r, n, 2 * n, MOST), ships: r.list(n, () => [r.int(0, n - 1), r.int(1, MOST), r.int(1, r.chance(0.5) ? Math.min(n, 50) : n)]) }
    const few = r.int(3, 6), all = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(2, 7))
    return { berths: r.list(few, () => r.int(1, 20)), canals: all.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)])), ships: r.list(r.int(2, 4), () => [r.int(0, few - 1), r.int(1, 9), r.int(1, 3)]) }
  },
  worst: (n) => ({ berths: range(0, n).map((v) => 1 + ((v * 7919) % 10007)), canals: range(1, n).flatMap((v) => [[v - 1, v, 1 + ((v * 31) % 97)], [Math.floor(v / 2), v, 50 + (v % 60)]].filter((x) => x[0] !== x[1])), ships: range(0, n).map((v) => [v, 1 + (v % 40), 1 + Math.floor(v / 2)]) }),

  approaches: [
    {
      id: 'walk',
      name: 'A walk for every ship',
      time: 'O(q · (m + n log n))', space: 'O(n + m)', growth: false,
      cost: 'With q ships the whole map may be walked through q times, and each time up to 20,000 sizes are sorted. That is far more than a billion steps.',
      idea: [
        'Start in the port of the ship and go over all canals that are deep enough, until nothing new turns up.',
        'Sort the sizes of the ports found, the largest first, and take the one at place `k`. If there are fewer, the answer is -1.',
      ],
      right: 'The walk finds exactly the ports that can be reached over canals of sufficient depth, each of them once. After sorting, the number at place k is by definition the k-th largest.',
      use: 'For a few ships, or if the canals change between the questions.',
      views: { map: { type: 'graph', label: 'ports with sizes, canals with depths' }, sizes: { type: 'row', label: 'sizes found, largest first' }, answer: { type: 'row', label: 'answers' } },
      *steps({ berths, canals, ships }) {
        const answer = [], draw = (at, say, vars, tone = {}, paths = {}, sizes = {}) => ({ at, say, vars, map: picture(berths, canals, { notes: berths, tone, paths }), sizes: { cells: [], ...sizes }, answer: { cells: [...answer], tone: answer.length ? { now: [answer.length - 1] } : {} } })
        yield draw('begin', 'Write down for each port which canals lead away from it, and how deep they are.', {})
        for (const [port, draft, k] of ships) {
          const group = reach(canals, port, draft), sizes = group.map((v) => berths[v]).sort((a, b) => b - a)
          answer.push(k <= sizes.length ? sizes[k - 1] : -1)
          yield draw(['ship', ...(group.length > 1 ? ['found'] : []), 'pick'], `From port ${port} with draft ${draft}: ${group.length === 1 ? 'no canal is deep enough, so only this port' : `the ports ${[...group].sort((a, b) => a - b).join(', ')}`}. ${k <= sizes.length ? `The ${place(k)} has ${sizes[k - 1]}.` : `There is no ${place(k)} one: -1.`}`, { port, draft, k }, { now: [port], pair: group.filter((v) => v !== port) }, { pair: canals.filter((x) => x[2] >= draft && group.includes(x[0])).map((x) => x.slice(0, 2)) }, { cells: sizes, tone: k <= sizes.length ? { good: [k - 1] } : {} })
        }
        yield draw('end', `All ${ships.length === 1 ? 'one ship has its answer' : `${ships.length} ships have their answers`}.`, {})
        return answer
      },
      code: {
        python: `
def kth_ports(berths, canals, ships):
    near = [[] for _ in berths]                      #@ begin
    for a, b, depth in canals:                       #@ begin
        near[a].append((b, depth))
        near[b].append((a, depth))

    answer = []
    for port, draft, k in ships:                     #@ ship
        seen, found = {port}, [port]                 #@ ship
        for v in found:                              #@ ship
            for b, depth in near[v]:
                if depth >= draft and b not in seen:
                    seen.add(b)                      #@ found
                    found.append(b)                  #@ found
        sizes = sorted((berths[v] for v in found), reverse=True)         #@ pick
        answer.append(sizes[k - 1] if k <= len(sizes) else -1)           #@ pick
    return answer                                    #@ end
`,
        js: `
function kthPorts(berths, canals, ships) {
  const near = berths.map(() => []);                 //@ begin
  for (const [a, b, depth] of canals) {              //@ begin
    near[a].push([b, depth]);
    near[b].push([a, depth]);
  }

  const answer = [];
  for (const [port, draft, k] of ships) {            //@ ship
    const found = new Set([port]);                   //@ ship
    for (const v of found) {                         //@ ship
      for (const [b, depth] of near[v]) {
        if (depth >= draft) found.add(b);            //@ found
      }
    }
    const sizes = [...found].map((v) => berths[v]).sort((a, b) => b - a);          //@ pick
    answer.push(k <= sizes.length ? sizes[k - 1] : -1);        //@ pick
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] kthPorts(int[] berths, int[][] canals, int[][] ships) {
    int n = berths.length;
    List<List<int[]>> near = new ArrayList<>();      //@ begin
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());   //@ begin
    for (int[] canal : canals) {                     //@ begin
      near.get(canal[0]).add(new int[] {canal[1], canal[2]});
      near.get(canal[1]).add(new int[] {canal[0], canal[2]});
    }

    int[] answer = new int[ships.length];
    for (int i = 0; i < ships.length; i++) {         //@ ship
      int draft = ships[i][1], k = ships[i][2];      //@ ship
      boolean[] seen = new boolean[n];               //@ ship
      List<Integer> found = new ArrayList<>();       //@ ship
      found.add(ships[i][0]);                        //@ ship
      seen[ships[i][0]] = true;                      //@ ship
      for (int at = 0; at < found.size(); at++) {    //@ ship
        for (int[] canal : near.get(found.get(at))) {
          if (canal[1] < draft || seen[canal[0]]) continue;
          seen[canal[0]] = true;                     //@ found
          found.add(canal[0]);                       //@ found
        }
      }
      int[] sizes = new int[found.size()];           //@ pick
      for (int at = 0; at < sizes.length; at++) sizes[at] = berths[found.get(at)];           //@ pick
      Arrays.sort(sizes);                            //@ pick
      answer[i] = k <= sizes.length ? sizes[sizes.length - k] : -1;      //@ pick
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> kthPorts(const vector<int>& berths, const vector<vector<int>>& canals,
                     const vector<vector<int>>& ships) {
  int n = berths.size();
  vector<vector<pair<int, int>>> near(n);            //@ begin
  for (const auto& canal : canals) {                 //@ begin
    near[canal[0]].push_back({canal[1], canal[2]});
    near[canal[1]].push_back({canal[0], canal[2]});
  }

  vector<int> answer;
  for (const auto& ship : ships) {                   //@ ship
    int draft = ship[1], k = ship[2];                //@ ship
    vector<char> seen(n, 0);                         //@ ship
    vector<int> found = {ship[0]}, sizes;            //@ ship
    seen[ship[0]] = 1;                               //@ ship
    for (size_t at = 0; at < found.size(); at++) {   //@ ship
      for (auto [b, depth] : near[found[at]]) {
        if (depth < draft || seen[b]) continue;
        seen[b] = 1;                                 //@ found
        found.push_back(b);                          //@ found
      }
    }
    for (int v : found) sizes.push_back(berths[v]);  //@ pick
    sort(sizes.begin(), sizes.end(), greater<>());   //@ pick
    answer.push_back(k <= (int)sizes.size() ? sizes[k - 1] : -1);        //@ pick
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'tree-of-joinings',
      name: 'A tree of joinings, and a tree that remembers',
      time: 'O((n + m + q) · log n)', space: 'O(n log n + m + q)',
      cost: 'Sorting the canals is the largest part. Each port adds about 16 nodes to the tree of counts. A ship takes at most 16 jumps upwards and 15 halvings.',
      idea: [
        'Dig the canals one by one, the **deepest first**. Whenever a canal joins two groups, put a new node with its depth above both. So the depths fall on the way up, and a ship gets to all leaves below the highest node that is still deep enough. Find it with jumps of 1, 2, 4, 8 and so on steps, the large ones first.',
        'When two groups join, write the ports of one behind those of the other. In the end each node owns one stretch of the row. Number the ports by size, the largest first, and count them in a tree: how many are in the first half, the first quarter and so on. Keep its state after each port of the row. Only one path is new each time.',
        'The state after a stretch minus the state before it counts just this stretch. Are `k` or more of its ports in the half with the larger ones? Then go on there, otherwise in the other half with so many fewer.',
      ],
      right: [
        'After all canals of depth `draft` or more are dug, the groups are exactly what ships with this draft can move in. The canals dug later make new nodes above, and these have smaller depths. So the highest node with enough depth on the way up from a port is its group at that moment.',
        'The counts of two states can be subtracted at each node, because both trees divide the sizes in the same way. Each halving keeps the k-th largest in the part that is left.',
      ],
      use: 'When very many questions ask about what hangs together up to a limit: not only the k-th largest, but also how many, the sum, or how many are larger than x.',
      views: { joined: { type: 'tree', label: 'ports P, above them the joinings' }, line: { type: 'grid', label: 'the row of ports' }, sizes: { type: 'row', label: 'all ports by size, green: in the stretch' }, answer: { type: 'row', label: 'answers' } },
      *steps({ berths, canals, ships }) {
        const n = berths.length, order = range(0, canals.length).sort((a, b) => canals[b][2] - canals[a][2]), boss = range(0, n), up = range(0, n), deep = Array(n).fill(Infinity), kids = Array(n).fill(null).map(() => []), lists = range(0, n).map((v) => [v]), answer = []
        const find = (x) => { while (boss[x] !== x) x = boss[x]; return x }
        const sorted = range(0, n).sort((a, b) => berths[b] - berths[a] || a - b)
        let line = []
        // One tree for the picture: several groups hang from an empty node
        const tree = (tone = {}) => { const tops = range(0, up.length).filter((x) => boss[x] === x), cells = [...range(0, up.length).map((x) => (x < n ? `P${x}` : deep[x]))], below = kids.map((x) => [...x]); let root = tops[0]; if (tops.length > 1) { root = cells.length; cells.push('-'); below.push(tops) } return { cells, kids: below, root, notes: Object.fromEntries(range(0, n).map((v) => [v, `${berths[v]}`])), tone } }
        const row = (from = 0, to = 0) => (line.length ? { rows: [line, line.map((v) => berths[v])], left: ['port', 'size'], top: line.map((_, i) => i), tone: { pair: range(from, to).flatMap((i) => [[0, i], [1, i]]) } } : { rows: [lists.filter((_, x) => boss[x] === x).flat()], left: ['port'], top: range(0, n), tone: {} })
        const draw = (at, say, vars, tone, more = {}) => ({ at, say, vars, joined: tree(tone), line: row(), sizes: { cells: sorted.map((v) => berths[v]), tone: {} }, answer: { cells: [...answer], tone: {} }, ...more })
        yield draw('begin', 'Every port is a group of its own. Its size stands below it.', {}, {})
        for (const i of order) {
          const [from, to, depth] = canals[i], a = find(from), b = find(to)
          if (a === b) { yield draw(['dig', 'skip'], `The canal ${from}-${to}, ${depth} deep: both ports are in one group already. Nothing new.`, { depth }, { gone: [from, to] }); continue }
          const x = up.length
          boss.push(x); up.push(x); deep.push(depth); kids.push([a, b]); lists.push([...lists[a], ...lists[b]])
          boss[a] = boss[b] = up[a] = up[b] = x
          yield draw(['dig', 'join'], `The canal ${from}-${to}, ${depth} deep, joins two groups. A new node with depth ${depth} goes above them.`, { depth }, { now: [x], pair: [a, b] })
        }
        line = lists.filter((_, x) => boss[x] === x).flat()
        const spot = new Map(line.map((v, i) => [v, i]))
        let size = 1
        while (size < n) size *= 2
        yield draw('row', 'The ports stand in the order of the joinings, so each node owns one stretch. The states of the tree of counts are kept after each port.', { size }, {})
        for (const [port, draft, k] of ships) {
          let x = port, left = k, lo = 0, hi = size
          while (up[x] !== x && deep[up[x]] >= draft) x = up[x]
          const from = spot.get(lists[x][0]), to = spot.get(lists[x].at(-1)) + 1, inside = new Set(line.slice(from, to)), marks = () => { const places = range(0, n).filter((i) => inside.has(sorted[i])); return { cells: sorted.map((v) => berths[v]), tone: { good: places.filter((i) => i >= lo && i < hi), gone: range(0, n).filter((i) => i < lo || i >= hi) } } }
          const inTree = { now: [x], ...(x === port ? {} : { pair: [port] }) }
          yield draw('climb', `Port ${port}, draft ${draft}: ${x === port ? 'no node above is deep enough, so the ship stays' : `up to the node with depth ${deep[x]}${up[x] === x ? ', the top' : `, as the next one has only ${deep[up[x]]}`}`}. ${to - from === 1 ? 'One port' : `${to - from} ports`}.`, { port, draft, k }, inTree, { line: row(from, to), sizes: marks() })
          if (to - from < k) { answer.push(-1); yield draw('few', `${k} ports are wanted, but there ${to - from === 1 ? 'is only 1' : `are only ${to - from}`}. The answer is -1.`, { port, draft, k }, inTree, { line: row(from, to), sizes: marks() }); continue }
          while (hi - lo > 1) {
            const mid = (lo + hi) / 2, larger = range(lo, Math.min(n, mid)).filter((i) => inside.has(sorted[i])).length, was = left, first = berths[sorted[lo]], wide = Math.min(n, mid) - lo
            if (left <= larger) hi = mid
            else { left -= larger; lo = mid }
            yield draw(['halve', hi === mid ? 'larger' : 'smaller'], `${wide === 1 ? `The ${first} ${larger ? 'is' : 'is not'} in the stretch` : `Of the ${wide} sizes from ${first} on, ${larger === 1 ? 'one is' : `${larger || 'none'} are`} in the stretch`}, and number ${was} is wanted. ${hi === mid ? `So it is ${wide === 1 ? 'this one' : 'among them'}.` : `Go on with the smaller ones and look for number ${left}.`}`, { k: left }, inTree, { line: row(from, to), sizes: marks() })
          }
          answer.push(berths[sorted[lo]])
          yield draw('found', `One place is left. The ${place(k)} port for this ship has ${berths[sorted[lo]]} berths.`, {}, inTree, { line: row(from, to), sizes: marks(), answer: { cells: [...answer], tone: { now: [answer.length - 1] } } })
        }
        yield draw('end', `All ${ships.length === 1 ? 'one ship has its answer' : `${ships.length} ships have their answers`}, and the tree was built only once.`, {}, {})
        return answer
      },
      code: {
        python: `
def kth_ports(berths, canals, ships):
    n = len(berths)
    boss, up, deep = list(range(2 * n)), list(range(n)), [float("inf")] * n      #@ begin
    head, tail, after = list(range(n)), list(range(n)), [-1] * n         #@ begin

    def find(x):
        while boss[x] != x:
            boss[x] = boss[boss[x]]
            x = boss[x]
        return x

    for a, b, depth in sorted(canals, key=lambda canal: -canal[2]):      #@ dig
        a, b, x = find(a), find(b), len(up)          #@ dig
        if a == b:
            continue                                 #@ skip
        boss[a] = boss[b] = up[a] = up[b] = x        #@ join
        up.append(x)                                 #@ join
        deep.append(depth)                           #@ join
        head.append(head[a])                         #@ join
        tail.append(tail[b])                         #@ join
        after[tail[a]] = head[b]  # the ports of b stand behind those of a       #@ join

    row, spot = [], [0] * n                          #@ row
    for x in range(len(up)):                         #@ row
        v = head[x] if up[x] == x else -1
        while v >= 0:
            spot[v] = len(row)
            row.append(v)
            v = after[v]
    jumps = [up]                                     #@ row
    while 2 ** len(jumps) < len(up):                 #@ row
        jumps.append([jumps[-1][x] for x in jumps[-1]])
    by_size = sorted(range(n), key=lambda v: -berths[v])       #@ row
    rank = [0] * n                                   #@ row
    for i, v in enumerate(by_size):                  #@ row
        rank[v] = i

    size = 1                                         #@ row
    while size < n:                                  #@ row
        size *= 2
    first, second, count, states = [0], [0], [0], [0]          #@ row
    for v in row:  # one more port: a new path, the rest is shared         #@ row
        old, lo, hi = states[-1], 0, size
        states.append(len(count))
        while True:
            first.append(first[old])
            second.append(second[old])
            count.append(count[old] + 1)
            if hi - lo == 1:
                break
            mid = (lo + hi) // 2
            if rank[v] < mid:
                first[-1], old, hi = len(count), first[old], mid
            else:
                second[-1], old, lo = len(count), second[old], mid

    answer = []
    for port, draft, k in ships:
        x = port                                     #@ climb
        for jump in reversed(jumps):                 #@ climb
            if deep[jump[x]] >= draft:               #@ climb
                x = jump[x]
        a, b = states[spot[head[x]]], states[spot[tail[x]] + 1]          #@ climb
        if count[b] - count[a] < k:
            answer.append(-1)                        #@ few
            continue                                 #@ few
        lo, hi = 0, size
        while hi - lo > 1:
            mid = (lo + hi) // 2                     #@ halve
            larger = count[first[b]] - count[first[a]]         #@ halve
            if k <= larger:
                a, b, hi = first[a], first[b], mid   #@ larger
            else:
                a, b, lo, k = second[a], second[b], mid, k - larger      #@ smaller
        answer.append(berths[by_size[lo]])           #@ found
    return answer                                    #@ end
`,
        js: `
function kthPorts(berths, canals, ships) {
  const n = berths.length, range = (m) => Array.from({ length: m }, (_, i) => i);
  const boss = range(2 * n), up = range(n), deep = Array(n).fill(Infinity);        //@ begin
  const head = range(n), tail = range(n), after = Array(n).fill(-1);     //@ begin
  const find = (x) => {
    while (boss[x] !== x) x = boss[x] = boss[boss[x]];
    return x;
  };

  for (const [from, to, depth] of [...canals].sort((x, y) => y[2] - x[2])) {       //@ dig
    const a = find(from), b = find(to), x = up.length;         //@ dig
    if (a === b) continue;                           //@ skip
    boss[a] = boss[b] = up[a] = up[b] = x;           //@ join
    up.push(x);                                      //@ join
    deep.push(depth);                                //@ join
    head.push(head[a]);                              //@ join
    tail.push(tail[b]);                              //@ join
    after[tail[a]] = head[b];                        //@ join
  }

  const row = [], spot = Array(n).fill(0);           //@ row
  up.forEach((above, x) => {                         //@ row
    for (let v = above === x ? head[x] : -1; v >= 0; v = after[v]) {
      spot[v] = row.push(v) - 1;
    }
  });
  const jumps = [up];                                //@ row
  while (2 ** jumps.length < up.length) {            //@ row
    const last = jumps.at(-1);
    jumps.push(last.map((x) => last[x]));
  }
  const bySize = range(n).sort((a, b) => berths[b] - berths[a]), rank = [];        //@ row
  bySize.forEach((v, i) => { rank[v] = i; });        //@ row

  let size = 1;                                      //@ row
  while (size < n) size *= 2;                        //@ row
  const first = [0], second = [0], count = [0], states = [0];  //@ row
  for (const v of row) {                             //@ row
    // One more port: a new path, and the rest is shared
    let old = states.at(-1), lo = 0, hi = size;
    states.push(count.length);
    while (true) {
      const now = count.push(count[old] + 1) - 1;
      first.push(first[old]);
      second.push(second[old]);
      if (hi - lo === 1) break;
      const mid = (lo + hi) / 2;
      if (rank[v] < mid) { first[now] = now + 1; old = first[old]; hi = mid; }
      else { second[now] = now + 1; old = second[old]; lo = mid; }
    }
  }

  return ships.map(([port, draft, k]) => {           //@ end
    let x = port;                                    //@ climb
    for (let j = jumps.length - 1; j >= 0; j--) {    //@ climb
      if (deep[jumps[j][x]] >= draft) x = jumps[j][x];
    }
    let a = states[spot[head[x]]], b = states[spot[tail[x]] + 1];        //@ climb
    if (count[b] - count[a] < k) return -1;          //@ few
    let lo = 0, hi = size;
    while (hi - lo > 1) {
      const mid = (lo + hi) / 2;                     //@ halve
      const larger = count[first[b]] - count[first[a]];        //@ halve
      if (k <= larger) {
        [a, b, hi] = [first[a], first[b], mid];      //@ larger
      } else {
        [a, b, lo, k] = [second[a], second[b], mid, k - larger];         //@ smaller
      }
    }
    return berths[bySize[lo]];                       //@ found
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] boss;

  static int find(int x) {
    while (boss[x] != x) x = boss[x] = boss[boss[x]];
    return x;
  }

  static int[] kthPorts(int[] berths, int[][] canals, int[][] ships) {
    int n = berths.length, nodes = n;
    boss = new int[2 * n];                           //@ begin
    int[] up = new int[2 * n], deep = new int[2 * n];          //@ begin
    int[] head = new int[2 * n], tail = new int[2 * n], after = new int[n];        //@ begin
    for (int x = 0; x < 2 * n; x++) boss[x] = up[x] = head[x] = tail[x] = x;       //@ begin
    Arrays.fill(deep, 0, n, Integer.MAX_VALUE);      //@ begin
    Arrays.fill(after, -1);                          //@ begin
    int[][] sorted = canals.clone();                 //@ begin
    Arrays.sort(sorted, (x, y) -> y[2] - x[2]);      //@ begin
    for (int[] canal : sorted) {                     //@ dig
      int a = find(canal[0]), b = find(canal[1]), x = nodes;   //@ dig
      if (a == b) continue;                          //@ dig skip
      nodes++;                                       //@ join
      boss[a] = boss[b] = up[a] = up[b] = x;         //@ join
      deep[x] = canal[2];                            //@ join
      head[x] = head[a];                             //@ join
      tail[x] = tail[b];                             //@ join
      after[tail[a]] = head[b];                      //@ join
    }

    int[] row = new int[n], spot = new int[n], rank = new int[n];        //@ row
    int filled = 0, levels = 1, size = 1;            //@ row
    for (int x = 0; x < nodes; x++) {                //@ row
      for (int v = up[x] == x ? head[x] : -1; v >= 0; v = after[v]) {
        spot[v] = filled;
        row[filled++] = v;
      }
    }
    while (1 << levels < nodes) levels++;            //@ row
    int[][] jumps = new int[levels][];               //@ row
    jumps[0] = up;                                   //@ row
    for (int j = 1; j < levels; j++) {
      jumps[j] = new int[nodes];
      for (int x = 0; x < nodes; x++) jumps[j][x] = jumps[j - 1][jumps[j - 1][x]];
    }
    Integer[] bySize = new Integer[n];               //@ row
    for (int v = 0; v < n; v++) bySize[v] = v;       //@ row
    Arrays.sort(bySize, (a, b) -> berths[b] - berths[a]);      //@ row
    for (int i = 0; i < n; i++) rank[bySize[i]] = i; //@ row

    while (size < n) size *= 2;                      //@ row
    int most = 1 + n * 17, used = 1;                 //@ row
    int[] first = new int[most], second = new int[most], count = new int[most];    //@ row
    int[] states = new int[n + 1];                   //@ row
    for (int i = 0; i < n; i++) {  // a new path for each port, the rest is shared   //@ row
      int old = states[i], lo = 0, hi = size;
      states[i + 1] = used;
      while (true) {
        int now = used++;
        first[now] = first[old];
        second[now] = second[old];
        count[now] = count[old] + 1;
        if (hi - lo == 1) break;
        int mid = (lo + hi) / 2;
        if (rank[row[i]] < mid) { first[now] = used; old = first[old]; hi = mid; }
        else { second[now] = used; old = second[old]; lo = mid; }
      }
    }

    int[] answer = new int[ships.length];
    for (int i = 0; i < ships.length; i++) {
      int x = ships[i][0], k = ships[i][2], lo = 0, hi = size;           //@ climb
      for (int j = levels - 1; j >= 0; j--) {        //@ climb
        if (deep[jumps[j][x]] >= ships[i][1]) x = jumps[j][x];
      }
      int a = states[spot[head[x]]], b = states[spot[tail[x]] + 1];      //@ climb
      answer[i] = -1;                                //@ climb few
      if (count[b] - count[a] < k) continue;         //@ climb few
      while (hi - lo > 1) {
        int mid = (lo + hi) / 2, larger = count[first[b]] - count[first[a]];       //@ halve
        if (k <= larger) { a = first[a]; b = first[b]; hi = mid; }       //@ larger
        else { a = second[a]; b = second[b]; lo = mid; k -= larger; }    //@ smaller
      }
      answer[i] = berths[bySize[lo]];                //@ found
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

struct Node { int first, second, count; };

vector<int> kthPorts(const vector<int>& berths, vector<vector<int>> canals,
                     const vector<vector<int>>& ships) {
  int n = berths.size();
  vector<int> boss(2 * n), up(n), deep(n, INT_MAX), after(n, -1);        //@ begin
  iota(boss.begin(), boss.end(), 0);                 //@ begin
  iota(up.begin(), up.end(), 0);                     //@ begin
  vector<int> head = up, tail = up, bySize = up;     //@ begin
  auto find = [&](int x) {
    while (boss[x] != x) x = boss[x] = boss[boss[x]];
    return x;
  };

  stable_sort(canals.begin(), canals.end(),          //@ begin
              [](const auto& x, const auto& y) { return x[2] > y[2]; });
  for (const auto& canal : canals) {                 //@ dig
    int a = find(canal[0]), b = find(canal[1]), x = up.size();           //@ dig
    if (a == b) continue;                            //@ dig skip
    boss[a] = boss[b] = up[a] = up[b] = x;           //@ join
    up.push_back(x);                                 //@ join
    deep.push_back(canal[2]);                        //@ join
    head.push_back(head[a]);                         //@ join
    tail.push_back(tail[b]);                         //@ join
    after[tail[a]] = head[b];                        //@ join
  }

  int nodes = up.size(), size = 1;                   //@ row
  vector<int> row, spot(n), rank(n);                 //@ row
  for (int x = 0; x < nodes; x++) {                  //@ row
    for (int v = up[x] == x ? head[x] : -1; v >= 0; v = after[v]) {
      spot[v] = row.size();
      row.push_back(v);
    }
  }
  vector<vector<int>> jumps = {up};                  //@ row
  while (1 << jumps.size() < nodes) {                //@ row
    vector<int> next(nodes);
    for (int x = 0; x < nodes; x++) next[x] = jumps.back()[jumps.back()[x]];
    jumps.push_back(next);
  }
  stable_sort(bySize.begin(), bySize.end(),          //@ row
              [&](int a, int b) { return berths[a] > berths[b]; });
  for (int i = 0; i < n; i++) rank[bySize[i]] = i;   //@ row

  while (size < n) size *= 2;                        //@ row
  vector<Node> node = {{0, 0, 0}};                   //@ row
  vector<int> states = {0};                          //@ row
  for (int v : row) {  // a new path for each port, and the rest is shared         //@ row
    int old = states.back(), lo = 0, hi = size;
    states.push_back(node.size());
    while (true) {
      int now = node.size(), mid = (lo + hi) / 2;
      node.push_back({node[old].first, node[old].second, node[old].count + 1});
      if (hi - lo == 1) break;
      if (rank[v] < mid) { node[now].first = now + 1; old = node[old].first; hi = mid; }
      else { node[now].second = now + 1; old = node[old].second; lo = mid; }
    }
  }

  vector<int> answer;
  for (const auto& ship : ships) {
    int x = ship[0], k = ship[2], lo = 0, hi = size; //@ climb
    for (int j = (int)jumps.size() - 1; j >= 0; j--) {         //@ climb
      if (deep[jumps[j][x]] >= ship[1]) x = jumps[j][x];
    }
    int a = states[spot[head[x]]], b = states[spot[tail[x]] + 1];        //@ climb
    if (node[b].count - node[a].count < k) {
      answer.push_back(-1);                          //@ few
      continue;                                      //@ few
    }
    while (hi - lo > 1) {
      int mid = (lo + hi) / 2;                       //@ halve
      int larger = node[node[b].first].count - node[node[a].first].count;          //@ halve
      if (k <= larger) { a = node[a].first; b = node[b].first; hi = mid; }         //@ larger
      else { a = node[a].second; b = node[b].second; lo = mid; k -= larger; }      //@ smaller
    }
    answer.push_back(berths[bySize[lo]]);            //@ found
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Uses deeper canals only', js: changed({ fits: 'depth > draft' }) },
    { name: 'Leaves out the own port', js: changed({ list: 'seen].filter((v) => v !== port)' }).replace('.filter((v) => v !== port)]', '.filter((v) => v !== port)') },
    { name: 'Counts equal sizes once', js: changed({ pick: '[...new Set(sizes)][k - 1] ?? -1' }) },
    { name: 'Climbs one step too high', js: changed({ found: 'group(near, port, Math.max(0, ...[...group(near, port, draft)].flatMap((v) => near[v].map((x) => x[1]).filter((x) => x < draft))))' }) },
    { name: 'Gives the smallest if there are too few', js: changed({ pick: 'sizes[Math.min(k, sizes.length) - 1]' }) },
    { name: 'Counts from the smallest', js: changed({ turn: 'a - b' }) },
    { name: 'Looks at direct canals only', js: changed({ found: 'new Set([port, ...near[port].filter((x) => x[1] >= draft).map((x) => x[0])])' }) },
  ],
  mistakes: [
    { title: 'Stopping one node too late', text: 'You look for the highest node that is still deep enough. The node above it has joined the group with others over a canal that is too shallow. So take a jump only if it ends at a node with enough depth.', wrong: 'Climbs one step too high', shows: { berths: [3, 8, 11], canals: [[0, 1, 6], [1, 2, 2]], ships: [[0, 4, 1]] } },
    { title: 'Deeper, or at least as deep', text: 'A canal of exactly the depth of the ship is enough. So nodes with a depth equal to the draft still belong to the climb.', wrong: 'Uses deeper canals only', shows: { berths: [2, 14], canals: [[1, 0, 7]], ships: [[0, 7, 1]] } },
    { title: 'Counting sizes instead of ports', text: 'Two ports with the same size are two places in the order. Number the ports, not the sizes, then each port has a rank of its own.', wrong: 'Counts equal sizes once', shows: { berths: [6, 6, 1], canals: [[0, 1, 3], [1, 2, 3]], ships: [[2, 2, 2]] } },
    { title: 'A list of ports in every node', text: 'It would be handy to keep the sorted sizes of the whole group in each node. But if the ports join one at a time, like pearls on a string, these lists have 200 million entries together. One row with stretches needs each port once.' },
  ],
  questions: [
    { q: 'Could I sort the ships instead?', a: 'Yes, if all ships are known beforehand. Take them by falling draft, dig the canals along the way, and keep the sizes of each group in a structure that can be joined. The tree of joinings has the advantage that it answers each ship at once, in any order.' },
    { q: 'Why does the tree have so few nodes?', a: 'A canal that joins two groups makes the number of groups smaller by one. This happens at most n - 1 times, so there are at most n - 1 nodes above the ports. All other canals are skipped.' },
    { q: 'What do the shared trees of counts cost?', a: 'For each port only the nodes on one path from the top down are new, 16 with 20,000 ports. All 20,001 states together have about 320,000 nodes instead of hundreds of millions.' },
    { q: 'What if the largest port alone is asked for?', a: 'Then you don\'t need the second part. Keep the largest size below each node of the tree of joinings, and the climb gives the answer at once.' },
  ],
  related: ['connected-below-a-limit', 'k-th-smallest-in-a-range', 'widest-way'],
}
