const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const many = (x) => (x === 1 ? '1 village' : `${x} villages`)
const linksOf = (roads) => { const links = range(0, roads.length + 1).map(() => []); for (const [a, b] of roads) { links[a]?.push(b); links[b]?.push(a) } return links }
// All villages in the order of a search from `start`, and over which one the way leads to each
function search(links, start) {
  const up = links.map(() => -1), order = [start], seen = new Set([start])
  for (const v of order) for (const w of links[v]) if (!seen.has(w)) { seen.add(w); up[w] = v; order.push(w) }
  return { up, order }
}
// The valley as a tree that hangs from village 0
function valley(roads) {
  const links = linksOf(roads), { up, order } = search(links, 0), kids = links.map(() => []), cells = range(0, links.length)
  for (const v of order.slice(1)) kids[up[v]].push(v)
  // The villages behind the road from v to w
  const behind = (w, v) => [w, ...links[w].filter((x) => x !== v).flatMap((x) => behind(x, w))]
  return { links, up, order, kids, behind, tree: (tone = {}, notes) => ({ cells, kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}

export default {
  rank: 497,
  title: 'Balance point of a tree',
  known: ['centroid of a tree'],
  also: ['tree centroid', 'find the centroid node', 'node that splits a tree into halves', 'centre of gravity of a tree'],
  level: 'medium',
  tags: ['tree', 'centroids', 'counting', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Find the node of a tree that leaves no large part behind: without it, no piece has more than half of all nodes.',

  task: [
    'The villages of a valley are numbered from 0 and joined by roads. `roads` lists them as pairs `[a, b]`. Between any two villages there is exactly one way, so n roads join n + 1 villages.',
    'One village gets the post office. For each road that leaves it there is one postman, who serves all villages behind this road. Nobody shall serve more than half of all the villages in the valley. Return the number of a village where this works. There is always one. If two of them fit, return the smaller number.',
  ],
  call: {
    name: 'postOffice',
    takes: { roads: { type: 'int[][]', label: 'Roads between villages', min: 0, max: 49999, least: 0, upTo: 49999, most: 9 } },
    gives: 'int',
    valid({ roads }) {
      const n = roads.length + 1
      if (roads.some((r) => r.length !== 2)) return 'Each road joins two villages.'
      if (roads.some((r) => r.some((v) => v >= n))) return `With ${n - 1} roads there are only the villages 0 to ${n - 1}.`
      if (search(linksOf(roads), 0).order.length < n) return 'Some village cannot be reached, or the roads make a round. There has to be exactly one way between any two villages.'
      return undefined
    },
  },
  examples: [
    { in: { roads: [[0, 6], [3, 0], [4, 6], [8, 3], [2, 4], [9, 4], [1, 2], [2, 5], [7, 2]] }, out: 4, why: 'Three roads leave village 4. Behind them lie 2, 1, 5 and 7, then 6, 0, 3 and 8, then only 9. That is 4, 4 and 1 out of 10. Village 2 has more roads, but behind one of them lie 6 villages.' },
    { in: { roads: [[0, 3], [3, 1], [1, 2]] }, out: 1, why: 'Four villages in a row: 0, 3, 1, 2. From 3 the postmen serve 1 and 2 villages, from 1 as well. Two is exactly half, so both fit, and 1 is the smaller number.' },
    { in: { roads: [[4, 0], [1, 4], [4, 2], [3, 4]] }, out: 4, why: 'All roads meet in village 4. Each postman serves a single village.' },
  ],
  limits: [
    { is: '0 to 49,999 roads', so: 'Measuring the parts anew for each of 50,000 villages takes up to 2.5 billion steps.' },
    { is: 'Exactly one way between two villages', so: 'So a road splits the valley into two sides. If one side has k villages, the other one has all but k.', met: () => true },
  ],
  hints: [
    'Take some village and count what lies behind each of its roads. If one side has more than half, on which side of that road must the post office be?',
    'Let the tree hang from village 0 and count for each village how many are in it and behind it. How do you get the part on the other side, the one towards village 0?',
    'Go from the ends of the tree inwards and stop at the first village that has at least half of all in it and behind it. What do you know about the parts behind it, and what about the rest?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'villages, a line is a road' } },
    *steps({ roads }) {
      const { tree, behind } = valley(roads), draw = (say, tone, notes) => ({ say, tree: tree(tone, notes) })
      yield draw('Ten villages and nine roads. One of the villages gets the post office. Nobody shall serve more than half of the ten, that is 5.')
      yield draw('Try village 6. Two roads leave it. Behind the one to 0 lie three villages.', { now: [6], pair: behind(0, 6) }, { 0: 3 })
      yield draw('But behind the road to 4 lie six, and one postman has to serve them all. That is more than 5, so 6 does not fit.', { now: [6], bad: behind(4, 6), pair: behind(0, 6) }, { 0: 3, 4: 6 })
      yield draw('Village 2 has the most roads, four of them. Still six villages lie behind the one to 4. The number of roads says nothing.', { now: [2], bad: behind(4, 2), pair: [1, 5, 7] }, { 4: 6, 1: 1, 5: 1, 7: 1 })
      yield draw('Village 4: behind its roads lie 4, 4 and 1 villages. Nobody serves more than 5, so the answer is 4.', { good: [4], pair: behind(2, 4), kept: [...behind(6, 4), 9] }, { 2: 4, 6: 4, 9: 1 })
    },
  },
  cases: [
    { name: 'A single village', in: { roads: [] } },
    { name: 'Two villages', in: { roads: [[1, 0]] } },
    { name: 'Seven in a row, mixed numbers', in: { roads: [[0, 5], [5, 2], [2, 6], [6, 1], [1, 4], [4, 3]] } },
    { name: 'Eight in a row, two fit', in: { roads: [[0, 6], [6, 3], [3, 5], [5, 2], [2, 7], [7, 1], [1, 4]] } },
    { name: 'Two stars joined by a road', in: { roads: [[0, 5], [5, 1], [5, 2], [5, 4], [4, 3], [4, 6], [4, 7]] } },
    { name: 'A star at the end of a long road', in: { roads: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 9], [9, 5], [9, 6], [9, 7], [9, 8], [9, 10]] } },
    { name: 'A star with one long ray', in: { roads: [[3, 0], [3, 1], [3, 2], [4, 3], [5, 3], [3, 6], [6, 7], [7, 8], [8, 9]] } },
    { name: 'Six short roads near one end of a row', in: { roads: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 7], [1, 8], [1, 9], [1, 10], [1, 11]] } },
    { name: 'Village 0 is the one', in: { roads: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [3, 6]] } },
    { name: 'One heavy branch at village 0', in: { roads: [[0, 1], [0, 2], [2, 3], [2, 4], [4, 5], [4, 6]] } },
    { name: 'Exactly half behind one road', in: { roads: [[0, 3], [3, 4], [3, 5], [4, 1], [4, 2]] } },
  ],
  large: [1000, 49999],
  random(r, n) {
    const count = n === undefined ? r.int(0, 9) : n, near = r.chance(0.6), names = r.shuffle(range(0, count + 1))
    return { roads: r.shuffle(r.list(count, (i) => { const pair = [names[r.int(near ? Math.max(0, i - 2) : 0, i)], names[i + 1]]; return r.chance(0.5) ? pair : pair.reverse() })) }
  },
  worst: (n) => ({ roads: range(0, n).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'measure-every-village',
      name: 'Try each village and count behind its roads',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Counting behind all roads of one village means a walk through the whole valley. That is done for one village after the other until one fits.',
      idea: [
        'Take village 0 as the post office. For each of its roads walk through everything behind it and count the villages. If one of the counts is more than half, this village is out.',
        'Go on with village 1, 2 and so on. The first one that passes is the answer, because the numbers come in rising order.',
      ],
      right: 'The rule of the task is checked for each village just as it is written: every road, every village behind it. The first one that fits has the smallest number of all that fit.',
      use: 'For small trees, or to check a quicker solution. Every count is thrown away again, although the next village is only one road further.',
      views: { tree: { type: 'tree', label: 'below: how many lie behind the road to it' } },
      *steps({ roads }) {
        const { tree, links, behind } = valley(roads), n = links.length
        const draw = (at, say, tone, vars = {}, notes) => ({ at, say, vars, tree: tree(tone, notes) })
        yield draw('begin', `${n === 1 ? 'There is only one village' : `There are ${n} villages`}. Nobody may serve more than half of that, ${n / 2}. Try the villages in the order of their numbers.`, {}, {}, {})
        for (let v = 0; v < n; v++) {
          const parts = links[v].map((w) => behind(w, v)), most = Math.max(0, ...parts.map((p) => p.length)), notes = Object.fromEntries(links[v].map((w, i) => [w, parts[i].length]))
          const large = parts.filter((p) => 2 * p.length > n).flat(), fine = parts.filter((p) => 2 * p.length <= n).flat()
          if (large.length) { yield draw(['count', 'next'], `Post office in ${v}: behind the road to ${links[v][parts.findIndex((p) => 2 * p.length > n)]} lie ${most} of ${n} villages. That is more than half, so ${v} is out.`, { now: [v], pair: fine, bad: large }, { place: v, most }, notes); continue }
          yield draw(['count', 'found'], parts.length ? `Post office in ${v}: behind its road${parts.length > 1 ? 's' : ''} lie ${said(parts.map((p) => p.length))}. None is more than half of ${n}. The answer is ${v}.` : 'No road leads away, so no postman is needed. The answer is 0.', { good: [v], pair: fine }, { place: v, most }, notes)
          return v
        }
        return 0
      },
      code: {
        python: `
def post_office(roads):
    n = len(roads) + 1
    links = [[] for _ in range(n)]
    for a, b in roads:
        links[a].append(b)
        links[b].append(a)

    def behind(w, v):
        count, waiting = 0, [(w, v)]
        while waiting:
            x, before = waiting.pop()
            count += 1                        #@ count
            waiting.extend((y, x) for y in links[x] if y != before)
        return count

    for place in range(n):                    #@ begin
        most = max((behind(w, place) for w in links[place]), default=0)
        if 2 * most <= n:                     #@ next
            return place                      #@ found
`,
        js: `
function postOffice(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    links[a].push(b);
    links[b].push(a);
  }

  function behind(w, v) {
    const line = [w], before = [v];
    for (let i = 0; i < line.length; i++) {   //@ count
      for (const y of links[line[i]]) {
        if (y === before[i]) continue;
        line.push(y);
        before.push(line[i]);
      }
    }
    return line.length;
  }

  for (let place = 0; place < n; place++) {   //@ begin
    let most = 0;
    for (const w of links[place]) most = Math.max(most, behind(w, place));
    if (2 * most > n) continue;               //@ next
    return place;                             //@ found
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int postOffice(int[][] roads) {
    int n = roads.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] road : roads) {
      links.get(road[0]).add(road[1]);
      links.get(road[1]).add(road[0]);
    }
    for (int place = 0; place < n; place++) {       //@ begin
      int most = 0;
      for (int w : links.get(place)) most = Math.max(most, behind(links, w, place));
      if (2 * most > n) continue;                   //@ next
      return place;                                 //@ found
    }
    return 0;
  }

  static int behind(List<List<Integer>> links, int w, int v) {
    int[] line = new int[links.size()], before = new int[links.size()];
    line[0] = w;
    before[0] = v;
    int count = 1;
    for (int i = 0; i < count; i++) {               //@ count
      for (int y : links.get(line[i])) {
        if (y == before[i]) continue;
        before[count] = line[i];
        line[count++] = y;
      }
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int behind(const vector<vector<int>>& links, int w, int v) {
  vector<pair<int, int>> line = {{w, v}};
  for (size_t i = 0; i < line.size(); i++) {        //@ count
    auto [x, before] = line[i];
    for (int y : links[x]) if (y != before) line.push_back({y, x});
  }
  return line.size();
}

int postOffice(const vector<vector<int>>& roads) {
  int n = roads.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& road : roads) {
    links[road[0]].push_back(road[1]);
    links[road[1]].push_back(road[0]);
  }
  for (int place = 0; place < n; place++) {         //@ begin
    int most = 0;
    for (int w : links[place]) most = max(most, behind(links, w, place));
    if (2 * most > n) continue;                     //@ next
    return place;                                   //@ found
  }
  return 0;
}
`,
      },
    },
    {
      id: 'walk-to-the-heavy-side',
      name: 'Walk towards the side with more than half',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the order, one back through it to count. After that the post office moves only away from village 0, so it looks at each road at most three times.',
      idea: [
        'Let the tree hang from village 0. Count for every village how many are in it and behind it, from the ends inwards.',
        'Begin with the post office in village 0. If more than half of all villages lie behind one road, no place on this side of the road can be right. So move over this road.',
        'Do that until no part is too large. If a part has exactly half, the village at its beginning fits as well. Then the smaller number wins.',
      ],
      right: 'There can only be one part with more than half, so there is never a choice where to go. After a move the part behind you has less than half, so you never have to go back. The part in front gets smaller with every step, and at some village it is no longer too large. That also shows that there always is such a village.',
      use: 'When the counts are there already. It explains best why the place exists: the scale tips over somewhere on the way.',
      views: { tree: { type: 'tree', label: 'below: villages in it and behind it' } },
      *steps({ roads }) {
        const { tree, order, up, kids, behind } = valley(roads), n = order.length, size = Array(n).fill(1)
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: tree(tone, [...size]) })
        yield draw('begin', 'First count for each village how many are in it and behind it, seen from village 0. To begin with, each counts only itself.')
        for (const v of order.slice(1).reverse()) {
          size[up[v]] += size[v]
          yield draw('size', `${v} is complete with ${many(size[v])}. They all lie behind ${up[v]} too, so ${up[v]} counts ${size[up[v]]} now.`, { now: [v], pair: [up[v]] }, { v })
        }
        let place = 0
        yield draw('start', n === 1 ? 'There is no road. The only village is the answer.' : `Put the post office into 0 for now. Half of all villages is ${n / 2}. Is more than that behind one of its roads?`, { now: [0] }, { place })
        for (;;) {
          const heavy = kids[place].find((w) => 2 * size[w] > n)
          if (heavy === undefined) break
          yield draw('move', `Behind the road to ${heavy} lie ${size[heavy]} of ${n}. That is more than half, so the place has to be on that side. Move to ${heavy}. Only ${n - size[heavy]} ${n - size[heavy] === 1 ? 'lies' : 'lie'} behind you.`, { now: [heavy], bad: behind(heavy, place).slice(1), kept: range(0, n).filter((x) => !behind(heavy, place).includes(x)) }, { place: heavy })
          place = heavy
        }
        const twin = kids[place].find((w) => 2 * size[w] === n), parts = [...kids[place].map((w) => size[w]), ...(place ? [n - size[place]] : [])]
        if (twin !== undefined) yield draw('twin', `At ${place} no part is too large. But exactly half lies behind the road to ${twin}, so ${twin} fits too. The smaller number is ${Math.min(place, twin)}.`, { pair: [place, twin], good: [Math.min(place, twin)] }, { place: Math.min(place, twin) })
        else yield draw('stay', parts.length ? `At ${place} the ${parts.length > 1 ? 'parts have' : 'only part has'} ${said(parts)}. None is more than ${n / 2}, so the post office stays in ${place}.` : 'No postman is needed. The answer is 0.', { good: [place], pair: kids[place].flatMap((w) => behind(w, place)), kept: place ? behind(up[place], place) : [] }, { place })
        return twin === undefined ? place : Math.min(place, twin)
      },
      code: {
        python: `
def post_office(roads):
    n = len(roads) + 1
    links = [[] for _ in range(n)]
    for a, b in roads:
        links[a].append(b)
        links[b].append(a)
    order, up = [0], [-1] * n
    for v in order:
        for w in links[v]:
            if w != up[v]:
                up[w] = v
                order.append(w)

    size = [1] * n                            #@ begin
    for v in reversed(order[1:]):
        size[up[v]] += size[v]                #@ size

    place, moved = 0, True                    #@ start
    while moved:
        moved = False
        for w in links[place]:
            if w != up[place] and 2 * size[w] > n:
                place, moved = w, True        #@ move
                break
    for w in links[place]:
        if w != up[place] and 2 * size[w] == n:
            return min(place, w)              #@ twin
    return place                              #@ stay
`,
        js: `
function postOffice(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    links[a].push(b);
    links[b].push(a);
  }
  const order = [0], up = Array(n).fill(-1);
  for (let i = 0; i < order.length; i++) {
    for (const w of links[order[i]]) {
      if (w === up[order[i]]) continue;
      up[w] = order[i];
      order.push(w);
    }
  }

  const size = Array(n).fill(1);              //@ begin
  for (let i = n - 1; i > 0; i--) size[up[order[i]]] += size[order[i]];   //@ size

  let place = 0, heavy = 0;                   //@ start
  while (heavy !== undefined) {
    place = heavy;                            //@ move
    heavy = links[place].find((w) => w !== up[place] && 2 * size[w] > n);
  }
  const twin = links[place].find((w) => w !== up[place] && 2 * size[w] === n);
  if (twin !== undefined) return Math.min(place, twin);   //@ twin
  return place;                               //@ stay
}
`,
        java: `
import java.util.*;

class Solution {
  static int postOffice(int[][] roads) {
    int n = roads.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] road : roads) {
      links.get(road[0]).add(road[1]);
      links.get(road[1]).add(road[0]);
    }
    int[] order = new int[n], up = new int[n], size = new int[n];
    up[0] = -1;
    for (int i = 0, end = 1; i < end; i++) {
      for (int w : links.get(order[i])) {
        if (w == up[order[i]]) continue;
        up[w] = order[i];
        order[end++] = w;
      }
    }

    Arrays.fill(size, 1);                           //@ begin
    for (int i = n - 1; i > 0; i--) size[up[order[i]]] += size[order[i]];   //@ size

    int place = 0;                                  //@ start
    boolean moved = true;
    while (moved) {
      moved = false;
      for (int w : links.get(place)) {
        if (w == up[place] || 2 * size[w] <= n) continue;
        place = w;                                  //@ move
        moved = true;
        break;
      }
    }
    for (int w : links.get(place)) {
      if (w != up[place] && 2 * size[w] == n) return Math.min(place, w);   //@ twin
    }
    return place;                                   //@ stay
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int postOffice(const vector<vector<int>>& roads) {
  int n = roads.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& road : roads) {
    links[road[0]].push_back(road[1]);
    links[road[1]].push_back(road[0]);
  }
  vector<int> order = {0}, up(n, -1);
  for (int i = 0; i < n; i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == up[v]) continue;
      up[w] = v;
      order.push_back(w);
    }
  }

  vector<int> size(n, 1);                           //@ begin
  for (int i = n - 1; i > 0; i--) size[up[order[i]]] += size[order[i]];   //@ size

  int place = 0;                                    //@ start
  bool moved = true;
  while (moved) {
    moved = false;
    for (int w : links[place]) {
      if (w == up[place] || 2 * size[w] <= n) continue;
      place = w;                                    //@ move
      moved = true;
      break;
    }
  }
  for (int w : links[place]) {
    if (w != up[place] && 2 * size[w] == n) return min(place, w);   //@ twin
  }
  return place;                                     //@ stay
}
`,
      },
    },
    {
      id: 'stop-at-the-first-half',
      name: 'Count from the ends, stop at the first half',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the order of the villages and a part of the way back. It stops as soon as one village has half of all in it and behind it.',
      idea: [
        'Search the valley from village 0 and note the order in which the villages are found. Go through this order backwards. Then every village comes after all that lie behind it.',
        'Each village hands its count to the one before it, on the way to 0. The first one that comes to at least half of all villages is the place.',
        'If it has exactly half, the other half lies behind the road towards 0. Then the village at the other end of this road fits too, and the smaller number is returned.',
      ],
      right: 'Every part behind the village we stop at has fewer than half: its first village was counted earlier, and we would have stopped there. And in the direction of village 0 lies only what is not in the count, so at most half. No road of this village has more behind it, which is all that is asked for.',
      use: 'The one to write. Cutting a tree at its balance point again and again needs just this step, many times over.',
      views: { tree: { type: 'tree', label: 'below: villages in it and behind it' } },
      *steps({ roads }) {
        const { tree, order, up, links, behind } = valley(roads), n = order.length, size = Array(n).fill(1), done = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: tree(tone, [...size]) })
        yield draw('begin', `${n === 1 ? 'There is 1 village' : `There are ${n} villages`}, half of that is ${n / 2}. Go from the ends towards 0 and look for the first village that has so many in it and behind it.`)
        for (const v of [...order].reverse()) {
          if (2 * size[v] >= n) {
            const rest = n - size[v], front = behind(v, up[v]).slice(1), kids = links[v].filter((w) => w !== up[v])
            yield draw('found', `${v} has ${size[v]}, the first with at least half.${kids.length ? ` ${kids.length > 1 ? 'The parts' : 'The part'} behind it ${kids.length > 1 ? 'have' : 'has'} fewer, or we would have stopped there.` : ''} Towards 0 lie only the other ${rest}.`, { good: [v], pair: front, kept: range(0, n).filter((x) => x !== v && !front.includes(x)) }, { v, half: n / 2 })
            if (2 * size[v] === n) { yield draw('twin', `Exactly half lies on each side of the road from ${v} to ${up[v]}. So both villages fit, and the answer is the smaller number, ${Math.min(v, up[v])}.`, { pair: [v, up[v]], good: [Math.min(v, up[v])] }, { v }); return Math.min(v, up[v]) }
            yield draw('answer', n === 1 ? 'The answer is 0.' : `No road of ${v} has more than ${n / 2} villages behind it. The post office belongs into ${v}, and the rest need not be counted.`, { good: [v] }, { v })
            return v
          }
          size[up[v]] += size[v]
          yield draw('size', `${v} has ${size[v]}, that is less than half. Go on, and add ${size[v] === 1 ? 'it' : `these ${size[v]}`} to ${up[v]}, which has ${size[up[v]]} now.`, { kept: [...done], now: [v], pair: [up[v]] }, { v, half: n / 2 })
          done.push(v)
        }
        return 0
      },
      code: {
        python: `
def post_office(roads):
    n = len(roads) + 1
    links = [[] for _ in range(n)]
    for a, b in roads:
        links[a].append(b)
        links[b].append(a)
    order, up = [0], [-1] * n
    for v in order:
        for w in links[v]:
            if w != up[v]:
                up[w] = v
                order.append(w)

    size = [1] * n                            #@ begin
    for v in reversed(order):
        if 2 * size[v] == n:
            return min(v, up[v])              #@ twin
        if 2 * size[v] > n:                   #@ found
            return v                          #@ answer
        size[up[v]] += size[v]                #@ size
`,
        js: `
function postOffice(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    links[a].push(b);
    links[b].push(a);
  }
  const order = [0], up = Array(n).fill(-1);
  for (let i = 0; i < order.length; i++) {
    for (const w of links[order[i]]) {
      if (w === up[order[i]]) continue;
      up[w] = order[i];
      order.push(w);
    }
  }

  const size = Array(n).fill(1);              //@ begin
  for (let i = n - 1; i >= 0; i--) {
    const v = order[i];
    if (2 * size[v] === n) return Math.min(v, up[v]);   //@ twin
    if (2 * size[v] > n) {                    //@ found
      return v;                               //@ answer
    }
    size[up[v]] += size[v];                   //@ size
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int postOffice(int[][] roads) {
    int n = roads.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] road : roads) {
      links.get(road[0]).add(road[1]);
      links.get(road[1]).add(road[0]);
    }
    int[] order = new int[n], up = new int[n], size = new int[n];
    up[0] = -1;
    for (int i = 0, end = 1; i < end; i++) {
      for (int w : links.get(order[i])) {
        if (w == up[order[i]]) continue;
        up[w] = order[i];
        order[end++] = w;
      }
    }

    Arrays.fill(size, 1);                           //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];
      if (2 * size[v] == n) return Math.min(v, up[v]);   //@ twin
      if (2 * size[v] > n) return v;                //@ found
      size[up[v]] += size[v];                       //@ size
    }
    return 0;                                       //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int postOffice(const vector<vector<int>>& roads) {
  int n = roads.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& road : roads) {
    links[road[0]].push_back(road[1]);
    links[road[1]].push_back(road[0]);
  }
  vector<int> order = {0}, up(n, -1);
  for (int i = 0; i < n; i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == up[v]) continue;
      up[w] = v;
      order.push_back(w);
    }
  }

  vector<int> size(n, 1);                           //@ begin
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];
    if (2 * size[v] == n) return min(v, up[v]);     //@ twin
    if (2 * size[v] > n) return v;                  //@ found
    size[up[v]] += size[v];                         //@ size
  }
  return 0;                                         //@ answer
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the village with the most roads',
      js: `
function postOffice(roads) {
  const count = Array(roads.length + 1).fill(0);
  for (const [a, b] of roads) { count[a]++; count[b]++; }
  return count.indexOf(Math.max(...count));
}
`,
    },
    {
      name: 'Takes the middle of the longest way',
      js: `
function postOffice(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  const far = links.map((_, s) => {
    const line = [[s, -1, 0]];
    for (const [v, from, d] of line) for (const w of links[v]) if (w !== from) line.push([w, v, d + 1]);
    return line[line.length - 1][2];
  });
  return far.indexOf(Math.min(...far));
}
`,
    },
    {
      name: 'Forgets the part in the direction of village 0',
      js: `
function postOffice(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []), size = Array(n).fill(1), most = Array(n).fill(0);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  const order = [0], up = Array(n).fill(-1);
  for (const v of order) for (const w of links[v]) if (w !== up[v]) { up[w] = v; order.push(w); }
  for (const v of order.slice(1).reverse()) { size[up[v]] += size[v]; most[up[v]] = Math.max(most[up[v]], size[v]); }
  return most.findIndex((x) => 2 * x <= n);
}
`,
    },
    {
      name: 'Does not notice that a second village fits too',
      js: `
function postOffice(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []), size = Array(n).fill(1);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  const order = [0], up = Array(n).fill(-1);
  for (const v of order) for (const w of links[v]) if (w !== up[v]) { up[w] = v; order.push(w); }
  for (const v of order.slice(1).reverse()) size[up[v]] += size[v];
  let place = 0, heavy = 0;
  while (heavy !== undefined) { place = heavy; heavy = links[place].find((w) => w !== up[place] && 2 * size[w] > n); }
  return place;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting roads and not villages', text: 'Many roads mean many postmen, but they say nothing about how much lies behind each of them. A village with only two roads can be right, and one with ten can be wrong.', wrong: 'Takes the village with the most roads', shows: { roads: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]] } },
    { title: 'Mixing it up with the middle of the longest way', text: 'The middle keeps the longest distance short. Here distances do not matter, only how many villages are on each side. A star at the end of a long road pulls the balance point towards it, but the middle stays where it is.', wrong: 'Takes the middle of the longest way', shows: { roads: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7]] } },
    { title: 'Seeing only what hangs below', text: 'The tree hangs from village 0 only in the drawing. From every other village a road also leads back up, and behind it lies all that is not below. That part has all villages of the valley minus `size`.', wrong: 'Forgets the part in the direction of village 0', shows: { roads: [[0, 2], [2, 1], [2, 3]] } },
    { title: 'Stopping at the first of two', text: 'If a road has exactly half of the villages on each side, both of its ends fit. The smaller number may be the one at the other end, so look at both.', wrong: 'Does not notice that a second village fits too', shows: { roads: [[0, 3], [3, 1], [1, 2]] } },
  ],
  questions: [
    { q: 'What is the centroid of a tree?', a: 'The node that leaves no part with more than half of all nodes when it is taken out. Every tree has one or two of them. With two, they are neighbours, and the line between them splits the tree into two halves of the same size.' },
    { q: 'Is the centroid the same as the centre of a tree?', a: 'No. The centre is the middle of the longest way, so it makes the largest distance as small as possible. The centroid goes by the number of nodes. In a tree with a long thin arm and a thick bush the two lie apart.' },
    { q: 'What is the balance point good for?', a: 'Cut the tree there and every piece has at most half of the nodes. Do that again in each piece and after about log₂ n rounds only single nodes are left. Questions about pairs of nodes can be answered round by round, that is called centroid decomposition.' },
    { q: 'Is it also the place with the shortest ways for everybody?', a: 'Yes. Moving over a road brings all behind it one step nearer and takes all others one step further away. As long as more than half lie on one side, moving there makes the sum of all ways smaller. So the sum is smallest at the balance point.' },
    { q: 'What if the villages have different numbers of people?', a: 'Begin each count with the people of the village and use half of all people instead of half of all villages. The rest of the method and the reason stay the same.' },
    { q: 'Why can there never be three of them?', a: 'Two that fit must be neighbours with exactly half on each side of their road. A third one would lie on one of the two sides, and from there more than half would lie behind its road towards the other two.' },
  ],
  related: ['sum-of-distances-to-all-nodes', 'roots-for-the-lowest-tree', 'size-of-every-subtree', 'count-pairs-at-distance-k'],
}
