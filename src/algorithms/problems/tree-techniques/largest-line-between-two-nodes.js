const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
// The desert as a map: well 0 on the left, every trail leads one place further right
function desert(back, km) {
  const kids = back.map(() => []), pos = []
  back.forEach((p, i) => { if (p >= 0) kids[p].push(i) })
  let line = 0, most = 0
  const walk = (v, x) => { most = Math.max(most, x); kids[v].forEach((k) => walk(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  walk(0, 0)
  if (most > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const nodes = range(0, back.length), edges = nodes.slice(1).map((i) => [back[i], i, km[i]])
  return (tone = {}, trails = {}) => ({ nodes, edges, pos, tone, paths: Object.fromEntries(Object.entries(trails).map(([name, list]) => [name, list.map((i) => [back[i], i])])) })
}
// The wells of a way, and the trails by their outer well
function wayOf(back, a, b) {
  const trails = []
  while (a !== b) { const v = Math.max(a, b); trails.push(v); if (a > b) a = back[a]; else b = back[b] }
  return { trails, meet: a }
}
const MAP = { type: 'graph', label: 'wells and trails with their km' }

export default {
  rank: 502,
  title: 'Largest line between two nodes',
  known: ['path maximum queries', 'binary lifting', 'union by size'],
  also: ['maximum edge on a tree path', 'bottleneck edge between two nodes', 'longest edge on the path', 'offline union-find with times'],
  level: 'hard',
  tags: ['tree', 'binary lifting', 'union-find', 'lowest common ancestor', 'sorting'],
  topics: ['trees', 'dsu', 'graph-traversal'],
  about: 'Each line of a tree has a length. For many pairs of nodes find the longest single line on the way between the two.',

  task: [
    'In a desert there are wells, numbered from 0, and trails between them. From every other well `i` one trail leads back to the well `back[i]`, which has a smaller number, and it is `km[i]` long. For well 0 the lists say -1 and 0. So there is exactly one way between any two wells.',
    'A caravan fills its bottles at every well on the way. So what counts is not the whole way but the longest single trail between two wells. For each trip `[a, b]` in `trips` return the length of the longest trail on the way from `a` to `b`. If `a` and `b` are the same well, the answer is 0.',
  ],
  call: {
    name: 'longestStages',
    takes: {
      back: { type: 'int[]', label: 'Trail back to well', min: -1, max: 29999, least: 1, upTo: 30000, most: 8 },
      km: { type: 'int[]', label: 'Length of this trail in km', min: 0, max: 10000, least: 1, upTo: 30000, most: 8 },
      trips: { type: 'int[][]', label: 'Trips: from, to', min: 0, max: 29999, least: 1, upTo: 30000, most: 4 },
    },
    gives: 'int[]',
    valid({ back, km, trips }) {
      if (km.length !== back.length) return 'Both lists need one entry for each well.'
      if (back[0] !== -1 || km[0] !== 0) return 'No trail leads back from well 0, so the first entries are -1 and 0.'
      const odd = back.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The trail from well ${odd} has to lead back to a smaller number, 0 to ${odd - 1}.`
      if (km.some((x, i) => i && x < 1)) return 'Each trail is at least 1 km long.'
      if (trips.some((t) => t.length !== 2)) return 'Each trip names two wells.'
      if (trips.some((t) => t.some((v) => v >= back.length))) return `Trips: the last well is number ${back.length - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { back: [-1, 0, 0, 1, 1, 2, 2], km: [0, 30, 45, 20, 15, 10, 25], trips: [[3, 4], [5, 3], [0, 4]] }, out: [20, 45, 30], why: 'From 3 to 4 it goes over well 1, with trails of 20 and 15 km. From 5 to 3 the trails have 10, 45, 30 and 20 km. From 0 to 4 they have 30 and 15 km.' },
    { in: { back: [-1, 0, 1, 2], km: [0, 8, 3, 5], trips: [[3, 1], [2, 2], [0, 3]] }, out: [5, 0, 8], why: 'The trails of the first trip have 5 and 3 km. The second trip stays at its well.' },
    { in: { back: [-1, 0, 0, 0], km: [0, 12, 12, 7], trips: [[1, 2], [3, 1]] }, out: [12, 12], why: 'Two trails of the same length are no problem, the answer is that length.' },
  ],
  limits: [
    { is: '1 to 30,000 wells', so: 'They may lie one behind the other, so a way can have almost 30,000 trails.' },
    { is: '1 to 30,000 trips', so: 'Following every way can take 900 million steps. The trails stay as they are, so something can be prepared.' },
  ],
  hints: [
    'Follow one trip by hand. Which of the two ends may you move back without going past the well where both arms meet?',
    'Note for each well not only where a jump of 1, 2, 4 or 8 trails lands, but also the longest trail in this jump. How do you get that for 8 from the notes for 4?',
    'Or begin with no trails at all and open them one by one, the shortest first. At which moment can you get from a to b for the first time?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ back, km }) {
      const map = desert(back, km), draw = (say, tone, trails) => ({ say, map: map(tone, trails) })
      yield draw('Seven wells and six trails. The number at each trail is its length in km.')
      yield draw('Trip from 5 to 3: the way goes over 2, 0 and 1. Its trails have 10, 45, 30 and 20 km.', { pair: [5, 2, 0, 1, 3] }, { pair: [5, 2, 1, 3] })
      yield draw('The caravan drinks at every well. So the hardest part is the longest single trail, the one with 45 km. That is the answer for this trip.', { pair: [5, 1, 3], good: [2, 0] }, { pair: [5, 1, 3], good: [2] })
      yield draw('The whole way has 105 km, but nobody asks for that.', { bad: [5, 2, 0, 1, 3] }, { bad: [5, 2, 1, 3] })
      yield draw('Trip from 3 to 4: only the trails with 20 and 15 km are on the way. The one with 30 km is longer, but the caravan does not use it. The answer is 20.', { good: [3, 1], pair: [4], bad: [0] }, { good: [3], pair: [4], bad: [1] })
    },
  },
  cases: [
    { name: 'One well', in: { back: [-1], km: [0], trips: [[0, 0]] } },
    { name: 'One long trail', in: { back: [-1, 0], km: [0, 10000], trips: [[0, 1], [1, 1]] } },
    { name: 'Short and long trails in turn', in: { back: [-1, 0, 1, 2, 3, 4, 5, 6], km: [0, 1, 5, 2, 9, 1, 6, 2], trips: [[0, 3], [1, 2], [4, 6], [3, 7]] } },
    { name: 'Two groups that join late', in: { back: [-1, 0, 0, 2, 0, 4, 4, 6], km: [0, 2, 6, 3, 20, 1, 7, 4], trips: [[1, 3], [2, 0], [5, 7], [3, 6]] } },
    { name: 'All trails equally long', in: { back: [-1, 0, 1, 1, 0], km: [0, 4, 4, 4, 4], trips: [[2, 3], [3, 4], [4, 4]] } },
    { name: 'The longest trail is not used', in: { back: [-1, 0, 1, 1, 2, 3], km: [0, 99, 3, 6, 8, 2], trips: [[4, 5], [2, 3], [5, 1]] } },
    { name: 'One end lies on the way of the other', in: { back: [-1, 0, 1, 2, 3], km: [0, 9, 4, 6, 5], trips: [[1, 4], [4, 2], [0, 2]] } },
    { name: 'Pairs, then pairs of pairs', in: { back: [-1, 0, 1, 2, 0, 4, 5, 6], km: [0, 1, 3, 2, 8, 2, 4, 1], trips: [[0, 3], [2, 1], [4, 7], [5, 6]] } },
  ],
  large: [1000, 30000],
  random(r, n) {
    const count = n === undefined ? r.int(2, 8) : n, near = r.chance(0.5), long = n === undefined ? 30 : 10000
    return {
      back: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)),
      km: r.list(count, (i) => (i ? r.int(1, long) : 0)),
      trips: r.list(n === undefined ? r.int(1, 4) : n, () => [r.int(0, count - 1), r.int(0, count - 1)]),
    }
  },
  worst: (n) => ({ back: range(-1, n - 1), km: range(0, n).map((i) => (i ? 1 + ((i * 7919) % 9973) : 0)), trips: range(0, n).map((i) => [Math.min(i % 7, n - 1), Math.max(0, n - 1 - (i % 5))]) }),

  approaches: [
    {
      id: 'follow-each-way',
      name: 'Follow the way of each trip',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'With n wells and q trips, one trip may use almost all trails, and the next one uses them all over again.',
      idea: [
        'Stand at both ends of the trip. The end with the larger number cannot be the well where the two arms meet, because trails lead back to smaller numbers. So move this end back over its trail.',
        'Keep the longest trail that was used so far. When both ends stand at the same well, all trails of the way have been seen.',
      ],
      right: 'Each move goes over one trail of the way, and it stops exactly where the arms meet. So every trail of the way is looked at once, and none beyond it.',
      use: 'For a few trips, or if the wells lie so close together that every way is short.',
      views: { map: MAP },
      *steps({ back, km, trips }) {
        const map = desert(back, km), out = []
        yield { at: 'begin', say: 'Take the trips one after the other and follow both ends until they meet.', vars: {}, map: map() }
        for (const [from, to] of trips) {
          let a = from, b = to, longest = 0
          const used = []
          while (a !== b) {
            const v = Math.max(a, b), more = km[v] > longest
            longest = Math.max(longest, km[v])
            yield { at: 'move', say: `Trip from ${from} to ${to}, ends at ${a} and ${b}. The larger is ${v}. Its trail back to ${back[v]} has ${km[v]} km${more ? ', the longest so far' : `, not more than ${longest}`}.`, vars: { a, b, longest }, map: map({ now: [v], pair: [Math.min(a, b)] }, { kept: [...used], now: [v] }) }
            used.push(v)
            if (a > b) a = back[a]; else b = back[b]
          }
          out.push(longest)
          const top = used.find((v) => km[v] === longest)
          yield { at: 'note', say: used.length ? `Both ends are at ${a}. The longest trail on this way has ${longest} km.` : `The trip stays at well ${a}, so its answer is 0.`, vars: { a, b, longest }, map: map({ good: [a] }, { kept: used.filter((v) => v !== top), good: top === undefined ? [] : [top] }) }
        }
        yield { at: 'end', say: `All trips are done. ${out.length > 1 ? 'The answers are' : 'The answer is'} ${out.join(', ')}.`, vars: {}, map: map() }
        return out
      },
      code: {
        python: `
def longest_stages(back, km, trips):
    answer = []                               #@ begin
    for a, b in trips:
        longest = 0
        while a != b:
            if a < b:
                a, b = b, a
            longest = max(longest, km[a])     #@ move
            a = back[a]
        answer.append(longest)                #@ note
    return answer                             #@ end
`,
        js: `
function longestStages(back, km, trips) {
  const answer = [];                          //@ begin
  for (let [a, b] of trips) {
    let longest = 0;
    while (a !== b) {
      const v = a > b ? a : b;
      if (km[v] > longest) longest = km[v];   //@ move
      if (a > b) a = back[a];
      else b = back[b];
    }
    answer.push(longest);                     //@ note
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static int[] longestStages(int[] back, int[] km, int[][] trips) {
    int[] answer = new int[trips.length];           //@ begin
    for (int i = 0; i < trips.length; i++) {
      int a = trips[i][0], b = trips[i][1], longest = 0;
      while (a != b) {
        longest = Math.max(longest, km[Math.max(a, b)]);   //@ move
        if (a > b) a = back[a];
        else b = back[b];
      }
      answer[i] = longest;                          //@ note
    }
    return answer;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestStages(const vector<int>& back, const vector<int>& km,
                          const vector<vector<int>>& trips) {
  vector<int> answer;                               //@ begin
  for (const vector<int>& trip : trips) {
    int a = trip[0], b = trip[1], longest = 0;
    while (a != b) {
      longest = max(longest, km[max(a, b)]);        //@ move
      if (a > b) a = back[a];
      else b = back[b];
    }
    answer.push_back(longest);                      //@ note
  }
  return answer;                                    //@ end
}
`,
      },
    },
    {
      id: 'jumps-with-their-longest-trail',
      name: 'Jumps of 1, 2, 4, 8 trails',
      time: 'O((n + q) log n)', space: 'O(n log n)', growth: false,
      cost: 'There are about log₂ n lengths of jumps, with two notes for each well. A trip needs at most two jumps of every length.',
      idea: [
        'Note for each well where a jump of 1 trail back lands and how long this trail is. A jump of 2 is two jumps of 1: it lands where the second one lands, and its longest trail is the longer of the two. In the same way 4 comes from 2, and 8 from 4.',
        'For a trip first bring the end that is further out to the same distance from well 0, counted in trails. Then try the jumps from the longest to the shortest: if both ends would land at different wells, jump with both.',
        'After that both ends stand one trail before the meeting well, or they are together already. Keep the longest trail of all jumps that were made.',
      ],
      right: 'Two ends at the same distance from 0 land at the same well exactly when the jump reaches the meeting well or goes past it. Such a jump is left out, so nothing beyond the meeting well gets in. The jumps that are made cover all trails of the way up to the last one on each side, and these two are added.',
      use: 'When the trips come in one by one and new wells may be added at the ends of trails. A new well needs only its own row of notes.',
      views: { map: MAP, most: { type: 'grid', label: 'longest trail in a jump, for each well' } },
      *steps({ back, km, trips }) {
        const map = desert(back, km), n = back.length, depth = Array(n).fill(0), out = []
        for (let v = 1; v < n; v++) depth[v] = depth[back[v]] + 1
        const deepest = Math.max(...depth), up = [back.map((p) => Math.max(p, 0))], most = [[...km]], blank = Array(n).fill('')
        const rows = () => range(0, Math.max(1, Math.floor(Math.log2(Math.max(1, deepest))) + 1))
        const draw = (at, say, tone, trails, vars = {}, marks = {}) => ({ at, say, vars, map: map(tone, trails), most: { rows: rows().map((j) => (most[j] ? most[j].map((x, v) => (depth[v] >= 2 ** j ? x : '')) : blank)), top: range(0, n).map(String), left: rows().map((j) => `by ${2 ** j}`), tone: marks } })
        yield draw('one', 'A jump of 1 trail from a well: its longest trail is that one trail. Well 0 has none.', {}, {})
        while (2 ** up.length <= deepest) {
          const u = up.at(-1), m = most.at(-1), j = up.length, v = depth.indexOf(Math.max(...depth))
          up.push(u.map((w) => u[w])); most.push(m.map((x, i) => Math.max(x, m[u[i]])))
          yield draw('double', `A jump of ${2 ** j} is two jumps of ${2 ** (j - 1)}. From ${v} it goes over ${u[v]} to ${up[j][v]}, with ${m[v]} and ${m[u[v]]} km. The longer is ${most[j][v]}. The same for all wells.`, { now: [v], pair: [u[v]], good: [up[j][v]] }, {}, {}, { now: [[j, v]], pair: [[j - 1, v], [j - 1, u[v]]] })
        }
        for (const [from, to] of trips) {
          let a = from, b = to, longest = 0
          const used = [], go = (v, j) => { for (let i = 0; i < 2 ** j; i++) { used.push(v); v = back[v] } return v }
          if (depth[a] < depth[b]) [a, b] = [b, a]
          let any = false
          for (let j = up.length - 1; j >= 0; j--) {
            if (depth[a] - depth[b] < 2 ** j) continue
            const x = a
            longest = Math.max(longest, most[j][a]); a = go(a, j); any = true
            yield draw('level', `Trip from ${from} to ${to}: ${x} is further out than ${b}. Jump by ${2 ** j} to ${a}. The longest trail in it has ${most[j][x]} km.`, { now: [a], pair: [b] }, { now: [...used] }, { a, b, longest }, { now: [[j, x]] })
          }
          for (let j = up.length - 1; j >= 0; j--) {
            if (up[j][a] === up[j][b]) continue
            const [x, y] = [a, b]
            longest = Math.max(longest, most[j][a], most[j][b]); a = go(a, j); b = go(b, j); any = true
            yield draw('both', `A jump by ${2 ** j} takes ${x} and ${y} to different wells, ${a} and ${b}. So make it with both. Longest so far ${longest}.`, { now: [a, b] }, { now: [...used] }, { a, b, longest }, { now: [[j, x], [j, y]] })
          }
          if (a !== b) {
            const [x, y] = [a, b]
            longest = Math.max(longest, km[a], km[b]); a = go(a, 0); b = go(b, 0)
            yield draw('last', `${any ? '' : `Trip from ${from} to ${to}: `}${x} and ${y} have the same well before them, ${a}. The two last trails have ${km[x]} and ${km[y]} km. The answer is ${longest}.`, { good: [a] }, { now: [...used] }, { a, b, longest }, { now: [[0, x], [0, y]] })
          } else yield draw('note', `${any ? `Both ends are at ${a}.` : `The trip from ${from} to ${to} stays where it is.`} The answer is ${longest}.`, { good: [a] }, { now: [...used] }, { a, b, longest })
          out.push(longest)
        }
        yield draw('end', `All trips are done. ${out.length > 1 ? 'The answers are' : 'The answer is'} ${out.join(', ')}.`, {}, {})
        return out
      },
      code: {
        python: `
def longest_stages(back, km, trips):
    n = len(back)
    depth = [0] * n
    for v in range(1, n):
        depth[v] = depth[back[v]] + 1
    up, most = [[max(p, 0) for p in back]], [km]   #@ one
    while 1 << len(up) <= max(depth):
        u, m = up[-1], most[-1]
        up.append([u[w] for w in u])
        most.append([max(m[v], m[u[v]]) for v in range(n)])   #@ double

    answer = []
    for a, b in trips:
        if depth[a] < depth[b]:
            a, b = b, a
        longest = 0
        for j in range(len(up) - 1, -1, -1):
            if depth[a] - depth[b] >= 1 << j:
                longest = max(longest, most[j][a])   #@ level
                a = up[j][a]
        for j in range(len(up) - 1, -1, -1):
            if up[j][a] != up[j][b]:
                longest = max(longest, most[j][a], most[j][b])   #@ both
                a, b = up[j][a], up[j][b]
        if a != b:
            longest = max(longest, km[a], km[b])   #@ last
        answer.append(longest)                #@ note
    return answer                             #@ end
`,
        js: `
function longestStages(back, km, trips) {
  const n = back.length, depth = Array(n).fill(0);
  let deepest = 0;
  for (let v = 1; v < n; v++) {
    depth[v] = depth[back[v]] + 1;
    deepest = Math.max(deepest, depth[v]);
  }
  const up = [back.map((p) => Math.max(p, 0))], most = [km];   //@ one
  while (2 ** up.length <= deepest) {
    const u = up[up.length - 1], m = most[most.length - 1];
    up.push(u.map((w) => u[w]));
    most.push(m.map((x, v) => Math.max(x, m[u[v]])));   //@ double
  }

  const answer = [];
  for (let [a, b] of trips) {
    if (depth[a] < depth[b]) [a, b] = [b, a];
    let longest = 0;
    for (let j = up.length - 1; j >= 0; j--) {
      if (depth[a] - depth[b] < 2 ** j) continue;
      longest = Math.max(longest, most[j][a]);   //@ level
      a = up[j][a];
    }
    for (let j = up.length - 1; j >= 0; j--) {
      if (up[j][a] === up[j][b]) continue;
      longest = Math.max(longest, most[j][a], most[j][b]);   //@ both
      a = up[j][a];
      b = up[j][b];
    }
    if (a !== b) longest = Math.max(longest, km[a], km[b]);   //@ last
    answer.push(longest);                     //@ note
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static int[] longestStages(int[] back, int[] km, int[][] trips) {
    int n = back.length, deepest = 0, rows = 1;
    int[] depth = new int[n];
    for (int v = 1; v < n; v++) {
      depth[v] = depth[back[v]] + 1;
      deepest = Math.max(deepest, depth[v]);
    }
    while (1 << rows <= deepest) rows++;
    int[][] up = new int[rows][n], most = new int[rows][n];
    for (int v = 1; v < n; v++) {
      up[0][v] = back[v];
      most[0][v] = km[v];                           //@ one
    }
    for (int j = 1; j < rows; j++) {
      for (int v = 0; v < n; v++) {
        int w = up[j - 1][v];
        up[j][v] = up[j - 1][w];
        most[j][v] = Math.max(most[j - 1][v], most[j - 1][w]);   //@ double
      }
    }

    int[] answer = new int[trips.length];
    for (int i = 0; i < trips.length; i++) {
      int a = trips[i][0], b = trips[i][1], longest = 0;
      if (depth[a] < depth[b]) {
        a = trips[i][1];
        b = trips[i][0];
      }
      for (int j = rows - 1; j >= 0; j--) {
        if (depth[a] - depth[b] < 1 << j) continue;
        longest = Math.max(longest, most[j][a]);    //@ level
        a = up[j][a];
      }
      for (int j = rows - 1; j >= 0; j--) {
        if (up[j][a] == up[j][b]) continue;
        longest = Math.max(longest, Math.max(most[j][a], most[j][b]));   //@ both
        a = up[j][a];
        b = up[j][b];
      }
      if (a != b) longest = Math.max(longest, Math.max(km[a], km[b]));   //@ last
      answer[i] = longest;                          //@ note
    }
    return answer;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> longestStages(const vector<int>& back, const vector<int>& km,
                          const vector<vector<int>>& trips) {
  int n = back.size(), deepest = 0;
  vector<int> depth(n);
  for (int v = 1; v < n; v++) {
    depth[v] = depth[back[v]] + 1;
    deepest = max(deepest, depth[v]);
  }
  vector<vector<int>> up = {back}, most = {km};     //@ one
  up[0][0] = 0;
  while (1 << up.size() <= deepest) {
    vector<int> u = up.back(), m = most.back(), lands(n), longer(n);
    for (int v = 0; v < n; v++) {
      lands[v] = u[u[v]];
      longer[v] = max(m[v], m[u[v]]);               //@ double
    }
    up.push_back(lands);
    most.push_back(longer);
  }

  vector<int> answer;
  for (const vector<int>& trip : trips) {
    int a = trip[0], b = trip[1], longest = 0;
    if (depth[a] < depth[b]) swap(a, b);
    for (int j = (int)up.size() - 1; j >= 0; j--) {
      if (depth[a] - depth[b] < 1 << j) continue;
      longest = max(longest, most[j][a]);           //@ level
      a = up[j][a];
    }
    for (int j = (int)up.size() - 1; j >= 0; j--) {
      if (up[j][a] == up[j][b]) continue;
      longest = max({longest, most[j][a], most[j][b]});   //@ both
      a = up[j][a];
      b = up[j][b];
    }
    if (a != b) longest = max({longest, km[a], km[b]});   //@ last
    answer.push_back(longest);                      //@ note
  }
  return answer;                                    //@ end
}
`,
      },
    },
    {
      id: 'open-the-shortest-trail-first',
      name: 'Open the trails, the shortest first',
      time: 'O((n + q) log n)', space: 'O(n)', growth: false,
      cost: 'Sorting takes about n · log₂ n steps. No well is more than log₂ n steps below its leader, because the smaller group always goes under the larger one.',
      idea: [
        'Begin with all trails closed, so each well is a group of its own. Open the trails one by one, the shortest first. Each opening joins two groups.',
        'Every group has a leader. When two groups join, the leader of the smaller one is put under the leader of the larger one. Note at it, in `since`, how long the trail was that has just been opened.',
        'Two wells come into one group when the longest trail of their way is opened. So climb from both wells: always move the one with the smaller `since`, until both are at the same place. The last `since` that was passed is the answer.',
      ],
      right: 'As long as the longest trail of the way is closed, a and b cannot be in one group. Once it is open, all others of the way are open too, since they are not longer. And on the way up to a leader `since` never gets smaller, for a well is put under another only once and later groups join over longer trails. So the last value passed belongs to the moment when the two came together.',
      use: 'When all trails are known at the beginning. It keeps only two numbers for each well, and it works for any network of trails, not only for a tree.',
      views: { map: { type: 'graph', label: 'the wells, violet: open trails' }, groups: { type: 'sets', label: 'groups, the leader on top' }, since: { type: 'row', label: 'since: km when a well was put under another' } },
      *steps({ back, km, trips }) {
        const map = desert(back, km), n = back.length, above = range(0, n), size = Array(n).fill(1), since = Array(n).fill(0), open = [], out = []
        const lead = (v) => { while (above[v] !== v) v = above[v]; return v }
        const draw = (at, say, tone, trails, vars = {}, marks = {}) => ({ at, say, vars, map: map(tone, { ...trails, kept: open.filter((i) => !Object.values(trails).flat().includes(i)) }), groups: { parent: [...above], tone: marks }, since: { cells: range(0, n).map((v) => (above[v] === v ? '' : since[v])), tone: marks.now ? { now: marks.now } : {} } })
        yield draw('begin', `All trails are closed. Each of the ${n === 1 ? 'wells' : `${n} wells`} is a group of its own and its own leader.`, {}, {})
        const order = range(1, n).sort((x, y) => km[x] - km[y])
        for (const i of order) {
          let a = lead(i), b = lead(back[i])
          if (size[a] > size[b]) [a, b] = [b, a]
          above[a] = b; since[a] = km[i]; size[b] += size[a]
          open.push(i)
          yield draw(['open', 'join'], `Open the trail ${back[i]}–${i} with ${km[i]} km. ${size[a] === 1 && size[b] === 2 ? `Wells ${a} and ${b} are a group now` : `The group of ${a} joins the one of ${b}`}. Put ${a} under ${b} and note ${km[i]} at ${a}.`, { now: [a], pair: [b] }, { now: [i] }, {}, { now: [a], pair: [b] })
        }
        for (const [from, to] of trips) {
          let a = from, b = to, longest = 0
          const way = wayOf(back, from, to).trails
          while (a !== b) {
            const left = above[a] === a ? Infinity : since[a], right = above[b] === b ? Infinity : since[b], v = left <= right ? a : b, w = left <= right ? b : a
            longest = since[v]
            yield draw('climb', `Trip from ${from} to ${to}, now at ${a} and ${b}. ${above[w] === w ? `${w} is a leader, so move ${v}.` : `${v} was put under another at ${since[v]} km, ${w} at ${since[w]}. Move ${v}.`} It goes to ${above[v]}, longest is ${longest}.`, { pair: [from, to] }, { pair: way }, { a, b, longest }, { now: [v], pair: [w] })
            if (v === a) a = above[a]; else b = above[b]
          }
          out.push(longest)
          yield draw('note', from === to ? `Trip from ${from} to ${to}: it is the same well, so the answer is 0.` : `Both are at ${a}. So ${from} and ${to} are in one group since the trail with ${longest} km was opened. The answer is ${longest}.`, { pair: [from, to] }, { pair: way.filter((v) => km[v] !== longest), good: way.filter((v) => km[v] === longest) }, { a, b, longest }, { good: [a] })
        }
        yield draw('end', `All trips are done. ${out.length > 1 ? 'The answers are' : 'The answer is'} ${out.join(', ')}.`, {}, {})
        return out
      },
      code: {
        python: `
def longest_stages(back, km, trips):
    n = len(back)
    above, size = list(range(n)), [1] * n     #@ begin
    since = [0] * n

    def leader(v):
        while above[v] != v:
            v = above[v]
        return v

    for i in sorted(range(1, n), key=lambda i: km[i]):   #@ open
        a, b = leader(i), leader(back[i])
        if size[a] > size[b]:
            a, b = b, a
        above[a] = b                          #@ join
        since[a] = km[i]                      #@ join
        size[b] += size[a]
    since[leader(0)] = float("inf")

    answer = []
    for a, b in trips:
        longest = 0
        while a != b:
            if since[a] > since[b]:
                a, b = b, a
            longest = since[a]                #@ climb
            a = above[a]                      #@ climb
        answer.append(longest)                #@ note
    return answer                             #@ end
`,
        js: `
function longestStages(back, km, trips) {
  const n = back.length, size = Array(n).fill(1), since = Array(n).fill(0);
  const above = back.map((_, v) => v);        //@ begin
  const leader = (v) => {
    while (above[v] !== v) v = above[v];
    return v;
  };

  const order = above.slice(1).sort((x, y) => km[x] - km[y]);
  for (const i of order) {                    //@ open
    let a = leader(i), b = leader(back[i]);
    if (size[a] > size[b]) [a, b] = [b, a];
    above[a] = b;                             //@ join
    since[a] = km[i];                         //@ join
    size[b] += size[a];
  }
  since[leader(0)] = Infinity;

  return trips.map(([a, b]) => {
    let longest = 0;
    while (a !== b) {
      if (since[a] > since[b]) [a, b] = [b, a];
      longest = since[a];                     //@ climb
      a = above[a];                           //@ climb
    }
    return longest;                           //@ note
  });                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestStages(int[] back, int[] km, int[][] trips) {
    int n = back.length;
    int[] above = new int[n], size = new int[n], since = new int[n];
    List<Integer> order = new ArrayList<>();
    for (int v = 0; v < n; v++) {
      above[v] = v;                                 //@ begin
      size[v] = 1;
      if (v > 0) order.add(v);
    }
    order.sort((x, y) -> Integer.compare(km[x], km[y]));
    for (int i : order) {                           //@ open
      int a = leader(above, i), b = leader(above, back[i]);
      if (size[a] > size[b]) {
        int other = a;
        a = b;
        b = other;
      }
      above[a] = b;                                 //@ join
      since[a] = km[i];                             //@ join
      size[b] += size[a];
    }
    since[leader(above, 0)] = Integer.MAX_VALUE;

    int[] answer = new int[trips.length];
    for (int i = 0; i < trips.length; i++) {
      int a = trips[i][0], b = trips[i][1], longest = 0;
      while (a != b) {
        if (since[a] <= since[b]) {
          longest = since[a];                       //@ climb
          a = above[a];                             //@ climb
        } else {
          longest = since[b];                       //@ climb
          b = above[b];                             //@ climb
        }
      }
      answer[i] = longest;                          //@ note
    }
    return answer;                                  //@ end
  }

  static int leader(int[] above, int v) {
    while (above[v] != v) v = above[v];
    return v;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

int leader(const vector<int>& above, int v) {
  while (above[v] != v) v = above[v];
  return v;
}

vector<int> longestStages(const vector<int>& back, const vector<int>& km,
                          const vector<vector<int>>& trips) {
  int n = back.size();
  vector<int> above(n), size(n, 1), since(n), order;
  for (int v = 0; v < n; v++) {
    above[v] = v;                                   //@ begin
    if (v > 0) order.push_back(v);
  }
  sort(order.begin(), order.end(), [&](int x, int y) { return km[x] < km[y]; });
  for (int i : order) {                             //@ open
    int a = leader(above, i), b = leader(above, back[i]);
    if (size[a] > size[b]) swap(a, b);
    above[a] = b;                                   //@ join
    since[a] = km[i];                               //@ join
    size[b] += size[a];
  }
  since[leader(above, 0)] = INT_MAX;

  vector<int> answer;
  for (const vector<int>& trip : trips) {
    int a = trip[0], b = trip[1], longest = 0;
    while (a != b) {
      if (since[a] > since[b]) swap(a, b);
      longest = since[a];                           //@ climb
      a = above[a];                                 //@ climb
    }
    answer.push_back(longest);                      //@ note
  }
  return answer;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up all trails of the way',
      js: `
function longestStages(back, km, trips) {
  return trips.map(([a, b]) => {
    let sum = 0;
    while (a !== b) { if (a > b) { sum += km[a]; a = back[a]; } else { sum += km[b]; b = back[b]; } }
    return sum;
  });
}
`,
    },
    {
      name: 'Takes the trail behind the meeting well along',
      js: `
function longestStages(back, km, trips) {
  return trips.map(([a, b]) => {
    if (a === b) return 0;
    let longest = 0;
    while (a !== b) { if (a > b) { longest = Math.max(longest, km[a]); a = back[a]; } else { longest = Math.max(longest, km[b]); b = back[b]; } }
    return Math.max(longest, km[a]);
  });
}
`,
    },
    {
      name: 'Looks only at the arm of the first well',
      js: `
function longestStages(back, km, trips) {
  return trips.map(([a, b]) => {
    let longest = 0;
    while (a !== b) { if (a > b) { longest = Math.max(longest, km[a]); a = back[a]; } else b = back[b]; }
    return longest;
  });
}
`,
    },
    {
      name: 'Shortens the ways to the leader',
      js: `
function longestStages(back, km, trips) {
  const n = back.length, above = back.map((_, v) => v), size = Array(n).fill(1), since = Array(n).fill(0);
  const leader = (v) => { if (above[v] !== v) above[v] = leader(above[v]); return above[v]; };
  for (const i of above.slice(1).sort((x, y) => km[x] - km[y])) {
    let a = leader(i), b = leader(back[i]);
    if (size[a] > size[b]) [a, b] = [b, a];
    above[a] = b; since[a] = km[i]; size[b] += size[a];
  }
  since[leader(0)] = Infinity;
  return trips.map(([a, b]) => {
    let longest = 0;
    while (a !== b) { if (since[a] > since[b]) [a, b] = [b, a]; longest = since[a]; a = above[a]; }
    return longest;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring the whole way', text: 'The bottles are filled at every well. A way of ten short trails is easy, one with a single long trail is hard. So take the longest of the trails and do not add them.', wrong: 'Adds up all trails of the way', shows: { back: [-1, 0, 1], km: [0, 3, 4], trips: [[0, 2]] } },
    { title: 'Going one trail too far', text: 'The trail back from the meeting well is not on the way. With jumps this happens soon: jump only as long as the two ends land at different wells.', wrong: 'Takes the trail behind the meeting well along', shows: { back: [-1, 0, 1, 1], km: [0, 9, 2, 3], trips: [[2, 3]] } },
    { title: 'Forgetting one arm', text: 'A way has two arms, one from each end to the meeting well. The longest trail may lie on either of them.', wrong: 'Looks only at the arm of the first well', shows: { back: [-1, 0, 0], km: [0, 3, 8], trips: [[1, 2]] } },
    { title: 'Shortening the ways to the leader', text: 'Usually one hangs every well right under its leader while searching, to be faster next time. Here that throws away the lengths that stand on the way, and those are the answer. Putting the smaller group under the larger one keeps the ways short enough.', wrong: 'Shortens the ways to the leader', shows: { back: [-1, 0, 1, 2, 3, 4, 5, 6], km: [0, 1, 3, 2, 8, 2, 4, 1], trips: [[0, 3]] } },
  ],
  questions: [
    { q: 'Why does a trip have the longest trail where two groups meet?', a: 'The trails are opened in rising order. So the moment when a and b come into one group is the moment when the last missing trail of their way opens, and the last one is the longest.' },
    { q: 'Does it work if the trails make rounds?', a: 'The last approach does. Skip a trail if both ends are in the same group already. The answer is then the best that can be done: the smallest possible longest trail over all ways from a to b.' },
    { q: 'What if I need the shortest trail on the way?', a: 'In the jumps, keep the smaller of two values and not the larger one. With groups, open the trails in falling order, the longest first.' },
    { q: 'What if the length of a trail changes between the trips?', a: 'Then neither the jumps nor the groups can stay. Cut the tree into chains of wells, lay them in a row and keep a segment tree for the largest value over it. A change costs about log₂ n steps, a trip a little more.' },
    { q: 'How deep can a well lie below its leader?', a: 'At most about log₂ n. Each time a well gets one step deeper, its group was the smaller one and is at least twice as large afterwards. With 30,000 wells that happens at most 14 times.' },
  ],
  related: ['common-ancestor-for-many-pairs', 'add-along-many-ways', 'distance-between-many-pairs', 'widest-way'],
}
