const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const sum = (list) => list.reduce((a, b) => a + b, 0)
// The island as seen from the hotel: how far each place is, over which one you get there, and in which order you come by
function island(trails) {
  const n = trails.length + 1, links = range(0, n).map(() => []), far = Array(n).fill(-1), back = Array(n).fill(-1), last = Array(n).fill(0), order = [0]
  for (const [a, b, m] of trails) { links[a]?.push([b, m]); links[b]?.push([a, m]) }
  far[0] = 0
  for (const v of order) for (const [w, m] of links[v]) if (far[w] < 0) { far[w] = far[v] + m; back[w] = v; last[w] = m; order.push(w) }
  return { n, links, far, back, last, order }
}
// As a map: the hotel on the left, every trail leads one place further right
function chart(trails) {
  const t = island(trails), kids = t.links.map(() => []), pos = []
  for (const v of t.order.slice(1)) kids[t.back[v]].push(v)
  let line = 0, deep = 0
  const walk = (v, x) => { deep = Math.max(deep, x); kids[v].forEach((k) => walk(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  walk(0, 0)
  if (deep > 3) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const nodes = range(0, t.n), way = (v) => { const out = []; for (; t.back[v] >= 0; v = t.back[v]) out.push([t.back[v], v]); return out }
  return { ...t, kids, way, all: trails.map(([a, b]) => [a, b]), map: (state = {}) => ({ nodes, edges: trails, pos, ...state }) }
}
const MAP = { type: 'graph', label: 'the hotel is place 0, trails in metres' }
const joined = (n, names, on, length) => range(1, n).map((i) => [names[on(i)], names[i], length(i)])

export default {
  rank: 14003,
  title: 'See everything and end anywhere',
  also: ['shortest walk that visits all nodes of a tree', 'traverse a tree without returning to the root', 'farthest node from the root'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'tree-techniques': 'distances-and-centroids' },
  tags: ['tree', 'depth-first search', 'breadth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'From the hotel you want to see every place of an island, and a boat fetches you wherever you stop. How short can the walk be?',

  task: [
    'On an island hiking trails lead from one viewpoint to the next. Each entry `[a, b, metres]` in `trails` is a trail between place `a` and place `b`. All places can be reached, and the trails form no circle, so there is always one place more than there are trails. The places are numbered from 0.',
    'You start at the hotel, which is place 0, and want to see every place at least once. You may walk a trail as often as you like. When you have seen everything, a boat fetches you, wherever you are then. Nobody has to walk back to the hotel.',
    'Return how many metres you have to walk at least.',
  ],
  call: {
    name: 'shortestTour',
    takes: { trails: { type: 'int[][]', label: 'Trails: place, place, metres', min: 0, max: 100000, least: 0, upTo: 99999, most: 7 } },
    gives: 'long',
    valid({ trails }) {
      const n = trails.length + 1
      if (trails.some((t) => t.length !== 3)) return 'Each trail needs three numbers: two places and its length.'
      if (trails.some(([a, b]) => a >= n || b >= n)) return `With ${n - 1} ${n === 2 ? 'trail' : 'trails'} there are only the places 0 to ${n - 1}.`
      if (island(trails).order.length < n) return 'The trails form a circle somewhere, or a place cannot be reached from the hotel.'
      return undefined
    },
  },
  examples: [
    { in: { trails: [[3, 1, 20], [0, 3, 40], [5, 3, 70], [0, 2, 30], [6, 2, 50], [4, 6, 10], [7, 0, 60]] }, out: 450, why: 'All trails together have 280 m. Whoever walks each one there and back needs 560. If you visit place 5 last, you save the way from there to the hotel, and that is 40 + 70 = 110.' },
    { in: { trails: [[1, 0, 250], [0, 2, 400]] }, out: 900, why: 'First to place 1 and back, 500 m, then on to place 2. The other way round it would be 800 + 250 = 1,050.' },
    { in: { trails: [[0, 1, 50], [1, 2, 60], [2, 3, 70]] }, out: 180, why: 'One trail after the other, and you never have to turn round.' },
  ],
  limits: [
    { is: '0 to 99,999 trails', so: 'With 100,000 places there is no time to follow the way back from each of them. Without a trail you see everything from the hotel.' },
    { is: 'Each trail 0 to 100,000 metres long', so: 'Twice all trails can be 19,999,800,000 metres. That is too much for 32 bits.' },
  ],
  hints: [
    'First suppose you do have to come back to the hotel. How often do you walk each trail then, and can it be less?',
    'Now you may stay where you are in the end. Which trails do you then walk only once?',
    'You save the way from the last place back to the hotel. At which place should the walk end?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ trails }) {
      const { map, way, all } = chart(trails), draw = (say, tone = {}, paths = {}) => ({ say, map: map({ tone, paths }) })
      yield draw('Eight places. You start at the hotel, place 0, and want to see all of them.', { now: [0] })
      yield draw('To see place 7 you go there and back: 60 + 60 metres. Another way back does not exist.', { now: [7], pair: [0] }, { pair: way(7) })
      yield draw('Back at the hotel at the end, all trails would be walked twice: 2 · 280 = 560 metres.', {}, { pair: all })
      yield draw('But a boat fetches you anywhere. If you see place 7 last, you save 60 and need 500.', { good: [7] }, { good: way(7), pair: all.filter(([a, b]) => a !== 7 && b !== 7) })
      yield draw('It can be done with even less. Return the metres of the shortest walk, here 450.')
    },
  },
  hidden: [
    { name: 'Only the hotel', in: { trails: [] }, breaks: 'Code that looks for a last trail. There is none, and you have seen everything without a step.' },
    { name: 'A single trail', in: { trails: [[1, 0, 100000]] }, breaks: 'Walking home again. After 100,000 m you have seen both places and may stay.', catches: ['Walks home again'] },
    { name: 'Two trails are shorter than one', in: { trails: [[0, 1, 10], [1, 2, 10], [0, 3, 90]] }, breaks: 'Ending where the most trails lie behind you. Place 2 is two trails away but only 20 m, and place 3 is 90 m away.', catches: ['Ends where the most trails lead to'] },
    { name: 'The hotel in the middle', in: { trails: [[1, 0, 5], [0, 2, 7], [2, 3, 1]] }, breaks: 'Saving the longest way of the whole island, 13 m from 1 to 3. But you start at the hotel, so only 8 can be saved.', catches: ['Saves the longest way of the island'] },
    { name: 'The longest trail leads nowhere', in: { trails: [[0, 1, 9], [0, 2, 6], [2, 3, 6]] }, breaks: 'Saving only the longest trail, 9 m. The way to place 3 is 12 m long in two pieces.', catches: ['Saves only the longest trail'] },
    { name: 'The nearest place is a trap', in: { trails: [[0, 1, 3], [1, 2, 3], [0, 3, 4]] }, breaks: 'Always going to the nearest place not seen yet. That is 1, then 2, and then 10 m back to 3. To 3 first is shorter.', catches: ['Always goes to the nearest place'] },
    { name: 'Trails without length', in: { trails: [[0, 1, 0], [1, 2, 0], [0, 3, 2]] }, breaks: 'Taking a distance of 0 for a place that was not seen yet. Then places 1 and 2 are visited for ever, or left out.' },
    { name: 'Largest size, all around the hotel', size: 100000, make: (r, n) => ({ trails: range(1, n).map((i) => [0, i, 1 + ((i * 7919) % 100000)]) }), want: ({ trails }) => 2 * sum(trails.map((t) => t[2])) - trails.reduce((m, t) => Math.max(m, t[2]), 0), breaks: 'Sums in 32 bits. Twice all trails make about 10 billion metres.', catches: ['Walks home again', 'Saves the longest way of the island'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ trails: r.shuffle(joined(n, [0, ...r.shuffle(range(1, n))], (i) => r.int(0, i - 1), () => r.int(0, 100000)).map(([a, b, m]) => (r.chance(0.5) ? [a, b, m] : [b, a, m]))) }), breaks: 'Saving only the longest trail. The farthest place lies behind many of them, and here they stand in a mixed list.', catches: ['Saves only the longest trail'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ trails: joined(n, range(0, n), (i) => i - 1, () => 100000) }), want: ({ trails }) => trails.length * 100000, breaks: 'Following the way back from every place, 5 billion steps. A recursion would go 100,000 places deep.', catches: ['go-back-from-every-place'] },
    { name: 'Largest size, the hotel inside a row', size: 100000, make: (r, n) => ({ trails: joined(n, [0, ...range(1, n)], (i) => Math.max(0, i - 2), (i) => 1 + (i % 100)) }), breaks: 'The long way back again, now on two sides. One arm has to be walked twice.', catches: ['go-back-from-every-place'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), most = n <= 8 ? 9 : 100000, names = [0, ...r.shuffle(range(1, n))]
    return { trails: r.shuffle(joined(n, names, (i) => r.int(near ? Math.max(0, i - 3) : 0, i - 1), () => r.int(r.chance(0.1) ? 0 : 1, most))).map(([a, b, m]) => (r.chance(0.5) ? [a, b, m] : [b, a, m])) }
  },
  worst: (n) => ({ trails: range(1, n).map((i) => [i - 1, i, i % 9]) }),

  approaches: [
    {
      id: 'go-back-from-every-place',
      name: 'Go back from every place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n places follows its way back to the hotel. In a row of 100,000 places that is 50,000 trails on average.',
      idea: [
        'A walk that ends at the hotel again uses every trail twice, once there and once back. If the walk ends somewhere else, just the way from that place back to the hotel is saved.',
        'So try every place as the last one. Follow the way back to the hotel and add up its metres. The largest sum is the most you can save.',
      ],
      right: 'To see what lies beyond a trail you have to go over it, and if you do not stop there, you have to come back over it as well. So only trails between the hotel and the last place can be walked once, all others need two times. And it can be done: visit all side branches first, each there and back, and turn into the way to the last place at the end.',
      use: 'For a small island, or as a check. The idea is right already, only the adding up is done too often.',
      views: { map: MAP, saved: { type: 'row', label: 'metres saved if it ends there' } },
      *steps({ trails }) {
        const { n, far, map, way, all } = chart(trails), saved = Array(n).fill('')
        const twice = 2 * sum(trails.map((t) => t[2]))
        yield { at: 'twice', say: `There and back on every trail makes 2 · ${twice / 2} = ${twice} metres. What can be saved at the end?`, vars: { twice }, map: map({ paths: { pair: all } }), saved: { cells: [...saved] } }
        let most = 0
        for (let v = 0; v < n; v++) {
          saved[v] = far[v]
          const more = far[v] > most, over = way(v)
          most = Math.max(most, far[v])
          yield { at: v ? ['back', 'most'] : 'most', say: v ? `End at place ${v}: the way back to the hotel ${over.length > 1 ? `leads over ${said(over.slice(0, -1).map(([a]) => a))} and ` : ''}has ${far[v]} m. ${more ? 'That is the most so far.' : `${most} m stays the most.`}` : 'End at the hotel: then nothing is saved.', vars: { end: v, most }, map: map({ tone: { now: [v] }, paths: { now: over } }), saved: { cells: [...saved], tone: { now: [v] } } }
        }
        const best = far.indexOf(most)
        yield { at: 'end', say: `End at place ${best} and save ${most} m: ${twice} − ${most} = ${twice - most}.`, vars: { twice, most }, map: map({ tone: { good: [best] }, paths: { pair: all, good: way(best) } }), saved: { cells: [...saved], tone: { good: [best] } } }
        return twice - most
      },
      code: {
        python: `
def shortest_tour(trails):
    links = [[] for _ in range(len(trails) + 1)]
    for a, b, metres in trails:
        links[a].append((b, metres))
        links[b].append((a, metres))
    back = [(-1, 0)] * len(links)
    places = [0]
    for v in places:
        for w, metres in links[v]:
            if w != back[v][0]:
                back[w] = (v, metres)
                places.append(w)
    twice = 2 * sum(metres for _, _, metres in trails)        #@ twice
    most = 0
    for end in range(len(links)):
        saved, v = 0, end
        while v != 0:
            saved += back[v][1]                   #@ back
            v = back[v][0]                        #@ back
        most = max(most, saved)                   #@ most
    return twice - most                           #@ end
`,
        js: `
function shortestTour(trails) {
  const links = Array.from({ length: trails.length + 1 }, () => []);
  let twice = 0;
  for (const [a, b, metres] of trails) {
    links[a].push([b, metres]);
    links[b].push([a, metres]);
    twice += 2 * metres;                          //@ twice
  }
  const back = links.map(() => -1), metresBack = links.map(() => 0), places = [0];
  for (const v of places) {
    for (const [w, metres] of links[v]) {
      if (w === back[v]) continue;
      back[w] = v;
      metresBack[w] = metres;
      places.push(w);
    }
  }
  let most = 0;
  for (let end = 0; end < links.length; end++) {
    let saved = 0, v = end;
    while (v !== 0) {
      saved += metresBack[v];                     //@ back
      v = back[v];                                //@ back
    }
    most = Math.max(most, saved);                 //@ most
  }
  return twice - most;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long shortestTour(int[][] trails) {
    int n = trails.length + 1, size = 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    long twice = 0, most = 0;
    for (int[] t : trails) {
      links.get(t[0]).add(new int[] {t[1], t[2]});
      links.get(t[1]).add(new int[] {t[0], t[2]});
      twice += 2L * t[2];                         //@ twice
    }
    int[] back = new int[n], metresBack = new int[n], places = new int[n];
    back[0] = -1;
    for (int i = 0; i < size; i++) {
      int v = places[i];
      for (int[] next : links.get(v)) {
        if (next[0] == back[v]) continue;
        back[next[0]] = v;
        metresBack[next[0]] = next[1];
        places[size++] = next[0];
      }
    }
    for (int end = 0; end < n; end++) {
      long saved = 0;
      for (int v = end; v != 0; v = back[v]) {    //@ back
        saved += metresBack[v];                   //@ back
      }
      most = Math.max(most, saved);               //@ most
    }
    return twice - most;                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

long long shortestTour(const vector<vector<int>>& trails) {
  int n = trails.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  long long twice = 0, most = 0;
  for (const vector<int>& t : trails) {
    links[t[0]].push_back({t[1], t[2]});
    links[t[1]].push_back({t[0], t[2]});
    twice += 2LL * t[2];                          //@ twice
  }
  vector<int> back(n, -1), metresBack(n), places = {0};
  for (size_t i = 0; i < places.size(); i++) {
    int v = places[i];
    for (auto [w, metres] : links[v]) {
      if (w == back[v]) continue;
      back[w] = v;
      metresBack[w] = metres;
      places.push_back(w);
    }
  }
  for (int end = 0; end < n; end++) {
    long long saved = 0;
    for (int v = end; v != 0; v = back[v]) {      //@ back
      saved += metresBack[v];                     //@ back
    }
    most = max(most, saved);                      //@ most
  }
  return twice - most;                            //@ end
}
`,
      },
    },
    {
      id: 'home-or-away',
      name: 'Two numbers for each place: home or away',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each place hands its two numbers on once. For 100,000 places that is 99,999 small sums with one comparison.',
      idea: [
        'Forget the trick with the saving, and let every place work out its own answer. `home[v]` are the metres to see everything beyond `v` and come back to `v`. `away[v]` is the same, if you may stay out there in the end.',
        'Begin far out, where both are 0. Then put each place `w` onto the one before it, `v`, with the trail between them. For `home` you go over the trail, do everything there and come back. For `away` there are two ways: you come back from `w` and stay out in another branch, or you leave `w` for the end and stay out there.',
      ],
      right: 'Every walk that ends somewhere beyond `v` ends in exactly one of its branches, or at `v` itself. All other branches have to be finished and left again, and their order makes no difference. Both choices are compared with each new branch, and the numbers of the branch are finished before, because the places are taken from the outside inwards.',
      use: 'When the trick does not work any more, for instance if walking back costs another price than walking out.',
      views: { map: MAP, table: { type: 'grid', label: 'beyond it: home above, away below' } },
      *steps({ trails }) {
        const { n, map, way, back, last, order, kids } = chart(trails), home = Array(n).fill(0), away = Array(n).fill(0)
        const table = (tone = {}) => ({ rows: [[...home], [...away]], top: range(0, n), tone })
        yield { at: 'begin', say: 'Nothing is known yet, so `home` and `away` are 0 everywhere. At the outer places they stay 0, because nothing lies beyond.', vars: {}, map: map({ tone: { kept: range(0, n).filter((v) => !kids[v].length) } }), table: table() }
        for (const w of order.slice(1).reverse()) {
          const v = back[w], m = last[w], stay = home[v] + m + away[w], other = away[v] + 2 * m + home[w], before = home[v]
          home[v] += 2 * m + home[w]
          away[v] = Math.min(stay, other)
          yield { at: ['away', 'home'], say: `From ${v} to ${w}, ${m} m. ${before ? `Stay out behind ${w}: ${stay}. Come back from it and stay out elsewhere: ${other}. ${stay < other ? `So it is better to do ${w} last.` : stay === other ? 'Both cost the same.' : `So ${w} should not be last.`}` : `Home again costs ${home[v]}, staying out there ${away[v]}.`}`, vars: { v, w, metres: m }, map: map({ tone: { now: [v], pair: [w] }, paths: { now: [[v, w]] } }), table: table({ now: [[0, v], [1, v]], pair: [[0, w], [1, w]] }) }
        }
        yield { at: 'end', say: `From the hotel, staying out at the end: ${away[0]} metres.`, vars: {}, map: map({ tone: { good: [0] } }), table: table({ good: [[1, 0]] }) }
        return away[0]
      },
      code: {
        python: `
def shortest_tour(trails):
    links = [[] for _ in range(len(trails) + 1)]
    for a, b, metres in trails:
        links[a].append((b, metres))
        links[b].append((a, metres))
    steps = []
    waiting = [(0, -1)]
    for v, back in waiting:
        for w, metres in links[v]:
            if w != back:
                steps.append((v, w, metres))
                waiting.append((w, v))
    home = [0] * len(links)                       #@ begin
    away = [0] * len(links)                       #@ begin
    for v, w, metres in reversed(steps):
        stay = home[v] + metres + away[w]         #@ away
        other = away[v] + 2 * metres + home[w]    #@ away
        away[v] = min(stay, other)                #@ away
        home[v] += 2 * metres + home[w]           #@ home
    return away[0]                                #@ end
`,
        js: `
function shortestTour(trails) {
  const links = Array.from({ length: trails.length + 1 }, () => []);
  for (const [a, b, metres] of trails) {
    links[a].push([b, metres]);
    links[b].push([a, metres]);
  }
  const steps = [], waiting = [[0, -1]];
  for (const [v, back] of waiting) {
    for (const [w, metres] of links[v]) {
      if (w === back) continue;
      steps.push([v, w, metres]);
      waiting.push([w, v]);
    }
  }
  const home = links.map(() => 0);                //@ begin
  const away = links.map(() => 0);                //@ begin
  while (steps.length > 0) {
    const [v, w, metres] = steps.pop();
    const stay = home[v] + metres + away[w];      //@ away
    const other = away[v] + 2 * metres + home[w]; //@ away
    away[v] = Math.min(stay, other);              //@ away
    home[v] += 2 * metres + home[w];              //@ home
  }
  return away[0];                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long shortestTour(int[][] trails) {
    int n = trails.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] t : trails) {
      links.get(t[0]).add(new int[] {t[1], t[2]});
      links.get(t[1]).add(new int[] {t[0], t[2]});
    }
    List<int[]> steps = new ArrayList<>();
    steps.add(new int[] {-1, 0, 0});
    for (int i = 0; i < steps.size(); i++) {
      int back = steps.get(i)[0], v = steps.get(i)[1];
      for (int[] next : links.get(v)) {
        if (next[0] != back) steps.add(new int[] {v, next[0], next[1]});
      }
    }
    long[] home = new long[n];                    //@ begin
    long[] away = new long[n];                    //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = steps.get(i)[0], w = steps.get(i)[1], metres = steps.get(i)[2];
      long stay = home[v] + metres + away[w];     //@ away
      long other = away[v] + 2L * metres + home[w];          //@ away
      away[v] = Math.min(stay, other);            //@ away
      home[v] += 2L * metres + home[w];           //@ home
    }
    return away[0];                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <utility>
#include <vector>
using namespace std;

long long shortestTour(const vector<vector<int>>& trails) {
  int n = trails.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& t : trails) {
    links[t[0]].push_back({t[1], t[2]});
    links[t[1]].push_back({t[0], t[2]});
  }
  vector<array<int, 3>> steps = {{-1, 0, 0}};
  for (size_t i = 0; i < steps.size(); i++) {
    int back = steps[i][0], v = steps[i][1];
    for (auto [w, metres] : links[v]) {
      if (w != back) steps.push_back({v, w, metres});
    }
  }
  vector<long long> home(n);                      //@ begin
  vector<long long> away(n);                      //@ begin
  for (int i = n - 1; i > 0; i--) {
    auto [v, w, metres] = steps[i];
    long long stay = home[v] + metres + away[w];  //@ away
    long long other = away[v] + 2LL * metres + home[w];      //@ away
    away[v] = min(stay, other);                   //@ away
    home[v] += 2LL * metres + home[w];            //@ home
  }
  return away[0];                                 //@ end
}
`,
      },
    },
    {
      id: 'twice-less-the-farthest',
      name: 'Twice everything, less the farthest place',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk from the hotel outwards looks at each trail from both ends and gives every place its distance. For 100,000 places that is about 200,000 looks.',
      idea: [
        'Every trail twice, and the way back from the last place is saved. So the walk should end where this way is longest, at the place farthest from the hotel.',
        'How far a place is need not be added up anew each time: it is as far as the place before it, plus one trail. Walk outwards once, hand the distance on, and keep the largest.',
      ],
      right: 'Each trail that does not lie on the way to the last place is needed twice, and each one on this way once. So the walk costs twice the sum of all trails, less the distance of the last place, whichever that is. The sum is always the same, so only the distance matters, and the largest one saves the most.',
      use: 'For this question always. The same thought helps with snow ploughs, cables and everything that has to touch all lines of a tree.',
      views: { map: { type: 'graph', label: 'below each place: metres from the hotel' } },
      *steps({ trails }) {
        const { n, far, links, map, way, all, order } = chart(trails), notes = Array(n).fill(''), met = new Set([0])
        notes[0] = 0
        yield { at: 'begin', say: 'Walk outwards from the hotel. Add up all trails on the way, and note for each place how far it is.', vars: { total: 0, farthest: 0 }, map: map({ tone: { now: [0] }, notes: [...notes] }) }
        let total = 0, farthest = 0
        for (const v of order) {
          const next = links[v].filter(([w]) => !met.has(w))
          if (!next.length) continue
          for (const [w, m] of next) { met.add(w); notes[w] = far[w]; total += m; farthest = Math.max(farthest, far[w]) }
          yield { at: ['total', 'far', 'most'], say: `From ${v} on to ${said(next.map(([w]) => w))}: ${next.slice(0, 3).map(([w, m]) => `${far[v]} + ${m} = ${far[w]}`).join(', ')}${next.length > 3 ? ' and so on' : ''}. The farthest place so far is ${farthest} m away.`, vars: { total, farthest }, map: map({ tone: { now: next.map(([w]) => w), pair: [v] }, paths: { now: next.map(([w]) => [v, w]) }, notes: [...notes] }) }
        }
        const best = far.indexOf(farthest)
        if (n > 1) yield { at: [], say: `Place ${best} is farthest. Visit all side branches first, there and back, and go there last. These trails are walked once.`, vars: { total, farthest }, map: map({ tone: { good: [best] }, paths: { pair: all, good: way(best) }, notes: [...notes] }) }
        yield { at: 'end', say: `2 · ${total} − ${farthest} = ${2 * total - farthest} metres.`, vars: { total, farthest }, map: map({ tone: { good: [best] }, paths: { pair: all, good: way(best) }, notes: [...notes] }) }
        return 2 * total - farthest
      },
      code: {
        python: `
def shortest_tour(trails):
    links = [[] for _ in range(len(trails) + 1)]
    for a, b, metres in trails:
        links[a].append((b, metres))
        links[b].append((a, metres))
    total = farthest = 0                          #@ begin
    waiting = [(0, -1, 0)]                        #@ begin
    for v, back, far in waiting:
        farthest = max(farthest, far)             #@ most
        for w, metres in links[v]:
            if w != back:
                total += metres                   #@ total
                waiting.append((w, v, far + metres))         #@ far
    return 2 * total - farthest                   #@ end
`,
        js: `
function shortestTour(trails) {
  const links = Array.from({ length: trails.length + 1 }, () => []);
  for (const [a, b, metres] of trails) {
    links[a].push([b, metres]);
    links[b].push([a, metres]);
  }
  let total = 0, farthest = 0;                    //@ begin
  const waiting = [[0, -1, 0]];                   //@ begin
  for (const [v, back, far] of waiting) {
    farthest = Math.max(farthest, far);           //@ most
    for (const [w, metres] of links[v]) {
      if (w === back) continue;
      total += metres;                            //@ total
      waiting.push([w, v, far + metres]);         //@ far
    }
  }
  return 2 * total - farthest;                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long shortestTour(int[][] trails) {
    int n = trails.length + 1, size = 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] t : trails) {
      links.get(t[0]).add(new int[] {t[1], t[2]});
      links.get(t[1]).add(new int[] {t[0], t[2]});
    }
    long total = 0, farthest = 0;                 //@ begin
    int[] places = new int[n], back = new int[n];
    long[] far = new long[n];                     //@ begin
    back[0] = -1;
    for (int i = 0; i < size; i++) {
      int v = places[i];
      farthest = Math.max(farthest, far[v]);      //@ most
      for (int[] next : links.get(v)) {
        int w = next[0];
        if (w == back[v]) continue;
        total += next[1];                         //@ total
        far[w] = far[v] + next[1];                //@ far
        back[w] = v;
        places[size++] = w;
      }
    }
    return 2 * total - farthest;                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

long long shortestTour(const vector<vector<int>>& trails) {
  vector<vector<pair<int, int>>> links(trails.size() + 1);
  for (const vector<int>& t : trails) {
    links[t[0]].push_back({t[1], t[2]});
    links[t[1]].push_back({t[0], t[2]});
  }
  long long total = 0, farthest = 0;              //@ begin
  vector<tuple<int, int, long long>> waiting = {{0, -1, 0}};           //@ begin
  for (size_t i = 0; i < waiting.size(); i++) {
    auto [v, back, far] = waiting[i];
    farthest = max(farthest, far);                //@ most
    for (auto [w, metres] : links[v]) {
      if (w == back) continue;
      total += metres;                            //@ total
      waiting.push_back({w, v, far + metres});    //@ far
    }
  }
  return 2 * total - farthest;                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Walks home again',
      js: `
function shortestTour(trails) {
  return 2 * trails.reduce((s, t) => s + t[2], 0);
}
`,
    },
    {
      name: 'Ends where the most trails lead to',
      js: `
function shortestTour(trails) {
  const links = Array.from({ length: trails.length + 1 }, () => []);
  let total = 0;
  for (const [a, b, m] of trails) { links[a].push([b, m]); links[b].push([a, m]); total += m; }
  const waiting = [[0, -1, 0, 0]];
  let deep = 0, saved = 0;
  for (const [v, back, far, level] of waiting) {
    if (level > deep || (level === deep && far > saved)) { deep = level; saved = far; }
    for (const [w, m] of links[v]) if (w !== back) waiting.push([w, v, far + m, level + 1]);
  }
  return 2 * total - saved;
}
`,
    },
    {
      name: 'Saves the longest way of the island',
      js: `
function shortestTour(trails) {
  const links = Array.from({ length: trails.length + 1 }, () => []);
  let total = 0;
  for (const [a, b, m] of trails) { links[a].push([b, m]); links[b].push([a, m]); total += m; }
  const farthest = (start) => {
    const waiting = [[start, -1, 0]];
    let best = [start, 0];
    for (const [v, back, far] of waiting) {
      if (far > best[1]) best = [v, far];
      for (const [w, m] of links[v]) if (w !== back) waiting.push([w, v, far + m]);
    }
    return best;
  };
  return 2 * total - farthest(farthest(0)[0])[1];
}
`,
    },
    {
      name: 'Saves only the longest trail',
      js: `
function shortestTour(trails) {
  let total = 0, longest = 0;
  for (const [, , m] of trails) { total += m; longest = Math.max(longest, m); }
  return 2 * total - longest;
}
`,
    },
    {
      name: 'Always goes to the nearest place',
      js: `
function shortestTour(trails) {
  const n = trails.length + 1, links = Array.from({ length: n }, () => []), seen = new Set([0]);
  for (const [a, b, m] of trails) { links[a].push([b, m]); links[b].push([a, m]); }
  let here = 0, walked = 0;
  while (seen.size < n) {
    const waiting = [[here, -1, 0]];
    let best = [-1, Infinity];
    for (const [v, back, far] of waiting) {
      if (!seen.has(v) && far < best[1]) best = [v, far];
      for (const [w, m] of links[v]) if (w !== back) waiting.push([w, v, far + m]);
    }
    here = best[0]; walked += best[1]; seen.add(here);
  }
  return walked;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting trails instead of metres', text: 'The farthest place is the one with the most metres to the hotel. It can lie behind a single long trail, while another one lies behind three short ones.', wrong: 'Ends where the most trails lead to', shows: { trails: [[0, 1, 10], [1, 2, 10], [0, 3, 90]] } },
    { title: 'The longest way of the whole island', text: 'The two places that are farthest from each other would be the ends of the walk if you could start anywhere. Here it starts at the hotel, so only a way that begins there can be saved.', wrong: 'Saves the longest way of the island', shows: { trails: [[1, 0, 250], [0, 2, 400]] } },
    { title: 'Always to the nearest place', text: 'It sounds clever to take what is near first. But then you may stand far out at the end of one branch while another near place still waits, and you have to walk all the way back for it.', wrong: 'Always goes to the nearest place', shows: { trails: [[0, 1, 3], [1, 2, 3], [0, 3, 4]] } },
  ],
  questions: [
    { q: 'What if I may also choose where to start?', a: 'Then both ends are free, and the longest way in the whole tree can be walked once instead of twice. The answer is twice the sum of all trails less that longest way.' },
    { q: 'And if only some of the places have to be seen?', a: 'Then count only the trails that have such a place beyond them, seen from the hotel. Each of them is needed twice, all others not at all. Save the way to the farthest of the chosen places.' },
    { q: 'Why is this so much harder on a map with circles?', a: 'In a tree there is only one way to each place, so nobody has to decide which trails to take. With circles there are very many orders and ways, and no fast method is known that is right for every large map.' },
    { q: 'Does the order of the side branches matter?', a: 'No. Each one is walked there and back in full, whether you begin with the short or the long ones. It only matters that the branch with the last place comes last, and so on inside it.' },
  ],
  related: ['longest-way-in-a-tree-with-lengths', 'size-of-every-subtree', 'height-for-every-root'],
}
