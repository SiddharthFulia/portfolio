const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const linksOf = (roads) => { const links = range(0, roads.length + 1).map(() => []); for (const [a, b] of roads) { links[a]?.push(b); links[b]?.push(a) } return links }
// How far every village is from `start`, and over which one the way leads there
function search(links, start) {
  const far = links.map(() => -1), up = links.map(() => -1), order = [start]
  far[start] = 0
  for (let i = 0; i < order.length; i++) for (const w of links[order[i]]) if (far[w] < 0) { far[w] = far[order[i]] + 1; up[w] = order[i]; order.push(w) }
  return { far, up, order }
}
// The villages as a tree that hangs from village 0
function picture(roads) {
  const links = linksOf(roads), { up, order } = search(links, 0), kids = links.map(() => []), cells = range(0, links.length)
  for (const v of order.slice(1)) kids[up[v]].push(v)
  const behind = (v) => [v, ...kids[v].flatMap(behind)]
  return { links, up, order, kids, behind, tree: (tone = {}, notes) => ({ cells, kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}

export default {
  rank: 289,
  title: 'Sum of the distances to all others',
  known: ['rerooting', 'tree dp with two passes'],
  also: ['sum of distances in tree', 'reroot technique', 'total distance from every node', 'all roots dp'],
  level: 'hard',
  tags: ['tree', 'rerooting', 'dynamic programming', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'For every node of a tree add up how far it is to all other nodes, without searching the tree once per node.',

  task: [
    'A choir comes from several villages, one singer from each. The villages are numbered from 0 and connected by roads of one kilometre. `roads` lists them as pairs `[a, b]`. From every village you can reach every other one, and there is only one way to do it, so there is always one village more than there are roads.',
    'The next rehearsal takes place in one of the villages, and all singers walk there. Return a list that says for each village: how many kilometres do all singers walk together if the rehearsal is here? The way back does not count.',
  ],
  call: {
    name: 'walkedTogether',
    takes: { roads: { type: 'int[][]', label: 'Roads between villages', min: 0, max: 49999, least: 0, upTo: 49999, most: 7 } },
    gives: 'int[]',
    valid({ roads }) {
      const n = roads.length + 1
      if (roads.some((r) => r.length !== 2)) return 'Each road connects two villages.'
      if (roads.some((r) => r.some((v) => v >= n))) return `With ${n - 1} roads there are only the villages 0 to ${n - 1}.`
      if (search(linksOf(roads), 0).order.length < n) return 'Some village cannot be reached, or the roads form a circle. Exactly one way has to lead from each village to each other one.'
      return undefined
    },
  },
  examples: [
    { in: { roads: [[0, 2], [1, 0], [2, 4], [3, 2], [5, 4], [4, 6], [7, 2]] }, out: [14, 20, 10, 16, 12, 18, 18, 16], why: 'In village 2 the singers from 0, 3, 4 and 7 walk 1 kilometre each, those from 1, 5 and 6 walk 2. Together 4 + 6 = 10.' },
    { in: { roads: [[2, 0], [0, 3], [3, 1]] }, out: [4, 6, 6, 4], why: 'Four villages in a row: 2, 0, 3, 1. At an end it is 1 + 2 + 3, in the middle 1 + 1 + 2.' },
    { in: { roads: [[3, 0], [3, 1], [3, 2], [3, 4]] }, out: [7, 7, 7, 4, 7], why: 'Village 3 lies in the middle. From any other one it is 1 kilometre to 3 and 2 to each of the remaining three.' },
  ],
  limits: [
    { is: '0 to 49,999 roads', so: 'A search from each village takes 2.5 billion steps. The answer has as many numbers as there are villages.' },
    { is: 'Every road is one kilometre long', so: 'The largest sum is about 1.25 billion, for a village at the end of one long row. That still fits into 32 bits.', met: ({ roads }) => roads.length === 49999 },
  ],
  hints: [
    'Work out the sum for one village. Now move the rehearsal to the next village, one road further. For whom does the way get shorter, for whom longer?',
    'How many singers live on the other side of a road? Hang the tree from village 0 and count from the outermost villages inwards.',
    'If s of all n singers get one kilometre nearer, then n − s get one further away. So you know the new sum from the old one. In which order do you have to go through the villages?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'villages, every line is one kilometre' } },
    *steps({ roads }) {
      const { tree, links, behind } = picture(roads), far = search(links, 2).far, draw = (say, tone, notes) => ({ say, tree: tree(tone, notes) })
      yield draw('Eight villages and seven roads of one kilometre. In each village lives one singer.')
      yield draw('Say the rehearsal is in village 2. Below each village stands how far its singer has to walk.', { now: [2] }, far)
      yield draw('Together that is 1 + 2 + 1 + 1 + 2 + 2 + 1 = 10 kilometres. So the answer has a 10 at place 2.', { good: [2] }, far)
      yield draw('Everybody counts, also 0 and 1, who are not below village 2 in the drawing. The five below it are not enough.', { good: [2], pair: [0, 1], kept: behind(2).slice(1) }, far)
      yield draw('In village 0 it would be 14, in village 1 at the edge even 20.', { now: [0, 1] }, { 0: 14, 2: 10, 1: 20 })
      yield draw('Return such a sum for every village, in the order of their numbers.', {}, [14, 20, 10, 16, 12, 18, 18, 16])
    },
  },
  cases: [
    { name: 'A single village', in: { roads: [] } },
    { name: 'Two villages', in: { roads: [[1, 0]] } },
    { name: 'Village 0 at the end of a row', in: { roads: [[0, 4], [4, 2], [2, 1], [1, 3]] } },
    { name: 'Village 0 in the middle', in: { roads: [[0, 1], [0, 2], [0, 3], [4, 0], [5, 0]] } },
    { name: 'A star at the end of a row', in: { roads: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [2, 6]] } },
    { name: 'Two equal halves', in: { roads: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]] } },
    { name: 'A row of thirty', in: { roads: range(0, 29).map((i) => [i + 1, i]) } },
  ],
  large: [1000, 49999],
  random(r, n) {
    const small = n === undefined, count = small ? r.int(0, 7) : n, near = r.chance(0.5), names = r.shuffle(range(0, count + 1))
    return { roads: r.shuffle(r.list(count, (i) => { const pair = [names[r.int(near ? Math.max(0, i - 2) : 0, i)], names[i + 1]]; return r.chance(0.5) ? pair : pair.reverse() })) }
  },
  worst: (n) => ({ roads: range(0, n).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'search-from-every-village',
      name: 'Search from every village',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One search reaches all n villages, and it is done n times. Besides the answer it needs the neighbours of each village, the distances and a waiting list.',
      idea: [
        'Take village 0 as the place of the rehearsal. Search level by level: its neighbours are 1 kilometre away, their neighbours 2, and so on. Add up all these distances.',
        'Then do the same for village 1, for village 2 and all others.',
      ],
      right: 'There is only one way between two villages, so the distance found first is the only one. Each singer is reached exactly once in every search and adds the length of the own way. Nothing is carried over from one village to the next, so a mistake cannot spread either.',
      use: 'For a few thousand villages at most. If the roads form circles, only this idea still works, with the number of villages given.',
      views: { tree: { type: 'tree', label: 'below each village: kilometres to walk' }, total: { type: 'row', label: 'sum for each village' } },
      *steps({ roads }) {
        const { tree, links } = picture(roads), n = links.length, total = Array(n).fill(null)
        yield { at: 'begin', say: `Wanted is one sum for each of the ${n === 1 ? 'villages, here only one' : `${n} villages`}. Take them one after the other and measure every time.`, vars: {}, tree: tree(), total: { cells: total } }
        for (let v = 0; v < n; v++) {
          const { far } = search(links, v), high = Math.max(...far)
          total[v] = sum(far)
          const parts = range(1, high + 1).map((d) => `${far.filter((x) => x === d).length} · ${d}`)
          yield { at: ['search', 'sum'], say: n === 1 ? 'The only singer is there already. The sum is 0.' : `Rehearsal in ${v}: singers times kilometres is ${parts.join(' + ')}. Together ${total[v]}.`, vars: { place: v, sum: total[v] }, tree: tree({ now: [v], pair: far.map((d, i) => (d === 1 ? i : -1)).filter((i) => i >= 0) }, far), total: { cells: total, tone: { now: [v] } } }
        }
        yield { at: 'end', say: `Done, after ${n} times ${n} looks. Neighbouring villages were measured almost alike, and nothing of that was used.`, vars: {}, tree: tree(), total: { cells: total, tone: { good: range(0, n) } } }
        return total
      },
      code: {
        python: `
def walked_together(roads):
    n = len(roads) + 1
    links = [[] for _ in range(n)]
    for a, b in roads:
        links[a].append(b)
        links[b].append(a)

    def search(place):
        far = [-1] * n
        far[place] = 0
        waiting = [place]
        for v in waiting:                     #@ search
            for w in links[v]:
                if far[w] < 0:
                    far[w] = far[v] + 1       #@ search
                    waiting.append(w)
        return sum(far)                       #@ sum

    total = []                                #@ begin
    for place in range(n):
        total.append(search(place))
    return total                              #@ end
`,
        js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    links[a].push(b);
    links[b].push(a);
  }

  function search(place) {
    const far = Array(n).fill(-1), waiting = [place];
    let sum = 0;
    far[place] = 0;
    for (let i = 0; i < waiting.length; i++) {  //@ search
      const v = waiting[i];
      sum += far[v];                            //@ sum
      for (const w of links[v]) {
        if (far[w] >= 0) continue;
        far[w] = far[v] + 1;                    //@ search
        waiting.push(w);
      }
    }
    return sum;
  }

  const total = [];                             //@ begin
  for (let place = 0; place < n; place++) total.push(search(place));
  return total;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] walkedTogether(int[][] roads) {
    int n = roads.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] road : roads) {
      links.get(road[0]).add(road[1]);
      links.get(road[1]).add(road[0]);
    }
    int[] total = new int[n];                       //@ begin
    for (int place = 0; place < n; place++) total[place] = search(links, place);
    return total;                                   //@ end
  }

  static int search(List<List<Integer>> links, int place) {
    int[] far = new int[links.size()], waiting = new int[links.size()];
    Arrays.fill(far, -1);
    far[place] = 0;
    waiting[0] = place;
    int sum = 0;
    for (int i = 0, end = 1; i < end; i++) {        //@ search
      int v = waiting[i];
      sum += far[v];                                //@ sum
      for (int w : links.get(v)) {
        if (far[w] >= 0) continue;
        far[w] = far[v] + 1;                        //@ search
        waiting[end++] = w;
      }
    }
    return sum;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int search(const vector<vector<int>>& links, int place) {
  vector<int> far(links.size(), -1), waiting = {place};
  far[place] = 0;
  int sum = 0;
  for (size_t i = 0; i < waiting.size(); i++) {     //@ search
    int v = waiting[i];
    sum += far[v];                                  //@ sum
    for (int w : links[v]) {
      if (far[w] >= 0) continue;
      far[w] = far[v] + 1;                          //@ search
      waiting.push_back(w);
    }
  }
  return sum;
}

vector<int> walkedTogether(const vector<vector<int>>& roads) {
  int n = roads.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& road : roads) {
    links[road[0]].push_back(road[1]);
    links[road[1]].push_back(road[0]);
  }
  vector<int> total;                                //@ begin
  for (int place = 0; place < n; place++) total.push_back(search(links, place));
  return total;                                     //@ end
}
`,
      },
    },
    {
      id: 'from-below-and-from-above',
      name: 'Add up those from below and those from above',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the order, one back through it from the outermost villages, one forward again. Each looks at every road once or twice.',
      idea: [
        'Hang the tree from village 0. The singers who come to a village `v` fall into two groups: those who live below it, and all others, who come from above. Work out a sum for each group.',
        'From below: every village tells the one above it how many singers live below and how many kilometres they have walked to get here. For the road to the next village each of them walks one more.',
        'From above: all who live neither in `v` nor below it first gather in the village above it. That sum is known, take away the share that `v` itself has sent there. Then each of them walks one road more.',
      ],
      right: 'Every singer lives either below `v` or not, so the two sums together count everybody once. Those from below have to come through the villages right under `v`, so their sums are ready when we go from the outside inwards. Those from above have to come through the village above `v`, whose sum is ready when we go from village 0 outwards.',
      use: 'The general form. It also works where nothing can be taken back, such as for the farthest village: then the share of `v` is left out when adding up, not subtracted.',
      views: { tree: { type: 'tree', label: 'villages, hanging from village 0' }, table: { type: 'grid', label: 'one column for each village' } },
      *steps({ roads }) {
        const { tree, up, order, behind } = picture(roads), n = order.length, size = Array(n).fill(1), below = Array(n).fill(0), above = Array(n).fill(null), names = range(0, n)
        const rest = (v) => names.filter((i) => !behind(v).includes(i))
        const table = (tone = {}) => ({ rows: [size, below, above], left: ['size', 'below', 'above'], top: names, tone })
        const draw = (at, say, tone, marks, vars = {}) => ({ at, say, vars, tree: tree(tone), table: table(marks) })
        yield draw('begin', 'Two groups come to each village: those who live below it, and all others, from above. size counts who lives in it or below.', {}, {})
        for (const v of [...order.slice(1)].reverse()) {
          const p = up[v]
          size[p] += size[v]; below[p] += below[v] + size[v]
          yield draw('gather', size[v] === 1 ? `Nobody lives below ${v}. So over this road comes only its own singer, 1 kilometre up to ${p}.` : `${v} sends ${size[v]} singers up to ${p}. They have ${below[v]} behind them, and this road adds 1 for each: ${below[v]} + ${size[v]} = ${below[v] + size[v]} more at ${p}.`, { pair: behind(v), now: [p] }, { pair: [[0, v], [1, v]], now: [[0, p], [1, p]] }, { v, up: p })
        }
        above[0] = 0
        yield draw('top', `Nobody lives above village 0. So its sum is complete: ${below[0]}.`, { good: [0], pair: names.slice(1) }, { good: [[1, 0], [2, 0]] }, { v: 0 })
        for (const v of order.slice(1)) {
          const p = up[v], others = above[p] + below[p] - below[v] - size[v], many = n - size[v]
          above[v] = others + many
          yield draw('hand', `Those neither in ${v} nor below meet in ${p}: ${above[p]} + ${below[p]} without the ${below[v] + size[v]} that came from ${v} is ${others}. The last road adds ${many}, so ${above[v]} from above.`, { pair: rest(v), now: [v] }, { pair: [[1, p], [2, p]], bad: [[0, v], [1, v]], now: [[2, v]] }, { v, up: p })
        }
        const total = names.map((i) => below[i] + above[i])
        yield draw('end', `Add up both groups for every village: ${total.join(', ')}.`, { good: names }, { good: names.flatMap((i) => [[1, i], [2, i]]) })
        return total
      },
      code: {
        python: `
def walked_together(roads):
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

    size, below, above = [1] * n, [0] * n, [0] * n   #@ begin
    for v in reversed(order[1:]):
        size[up[v]] += size[v]                #@ gather
        below[up[v]] += below[v] + size[v]    #@ gather
    for v in order[1:]:                       #@ top
        p = up[v]
        others = above[p] + below[p] - below[v] - size[v]   #@ hand
        above[v] = others + n - size[v]       #@ hand
    return [b + a for b, a in zip(below, above)]   #@ end
`,
        js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    links[a].push(b);
    links[b].push(a);
  }
  const order = [0], up = Array(n).fill(-1);
  for (let i = 0; i < order.length; i++) {
    const v = order[i];
    for (const w of links[v]) {
      if (w === up[v]) continue;
      up[w] = v;
      order.push(w);
    }
  }

  const size = Array(n).fill(1), below = Array(n).fill(0), above = Array(n).fill(0);  //@ begin
  for (let i = n - 1; i > 0; i--) {
    const v = order[i], p = up[v];
    size[p] += size[v];                         //@ gather
    below[p] += below[v] + size[v];             //@ gather
  }
  for (let i = 1; i < n; i++) {                 //@ top
    const v = order[i], p = up[v];
    const others = above[p] + below[p] - below[v] - size[v];   //@ hand
    above[v] = others + n - size[v];            //@ hand
  }
  return below.map((b, v) => b + above[v]);     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] walkedTogether(int[][] roads) {
    int n = roads.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] road : roads) {
      links.get(road[0]).add(road[1]);
      links.get(road[1]).add(road[0]);
    }
    int[] order = new int[n], up = new int[n];
    up[0] = -1;
    for (int i = 0, end = 1; i < end; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == up[v]) continue;
        up[w] = v;
        order[end++] = w;
      }
    }

    int[] size = new int[n], below = new int[n], above = new int[n], total = new int[n];
    Arrays.fill(size, 1);                           //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = order[i], p = up[v];
      size[p] += size[v];                           //@ gather
      below[p] += below[v] + size[v];               //@ gather
    }
    for (int i = 1; i < n; i++) {                   //@ top
      int v = order[i], p = up[v];
      int others = above[p] + below[p] - below[v] - size[v];   //@ hand
      above[v] = others + n - size[v];              //@ hand
    }
    for (int v = 0; v < n; v++) total[v] = below[v] + above[v];   //@ end
    return total;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> walkedTogether(const vector<vector<int>>& roads) {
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

  vector<int> size(n, 1), below(n), above(n), total(n);   //@ begin
  for (int i = n - 1; i > 0; i--) {
    int v = order[i], p = up[v];
    size[p] += size[v];                             //@ gather
    below[p] += below[v] + size[v];                 //@ gather
  }
  for (int i = 1; i < n; i++) {                     //@ top
    int v = order[i], p = up[v];
    int others = above[p] + below[p] - below[v] - size[v];   //@ hand
    above[v] = others + n - size[v];                //@ hand
  }
  for (int v = 0; v < n; v++) total[v] = below[v] + above[v];   //@ end
  return total;                                     //@ end
}
`,
      },
    },
    {
      id: 'move-the-rehearsal',
      name: 'Move the rehearsal one road at a time',
      time: 'O(n)', space: 'O(n)',
      cost: 'The sizes need one walk there and back. After that each village costs one addition and one subtraction.',
      idea: [
        'Hang the tree from village 0 and count for every village how many singers live in it or below it.',
        'The sum for village 0 comes out of these numbers: over each road walk exactly those who live below it, one kilometre each. So add up the sizes of all villages but village 0.',
        'Now move the rehearsal from a village over one road down to `v`. All who live in `v` or below get one kilometre nearer, all others one further away. With n villages and `size[v]` singers in `v` or below, the sum changes by n − 2 · `size[v]`.',
      ],
      right: 'Moving the rehearsal over one road changes the way of every singer by just this road: it is saved or it is added, nothing else moves. Who saves it is known from the count. Since we go from village 0 outwards, the sum of the village before is always ready, and every village is reached over some chain of such moves.',
      use: 'Whenever the answer for a neighbour differs from your own by something you can count. The same idea finds the best place for a warehouse: move as long as the sum gets smaller.',
      views: { tree: { type: 'tree', label: 'green comes nearer, red gets further away' }, table: { type: 'grid', label: 'one column for each village' } },
      *steps({ roads }) {
        const { tree, up, order, behind } = picture(roads), n = order.length, size = Array(n).fill(1), total = Array(n).fill(null), names = range(0, n)
        const table = (tone = {}) => ({ rows: [size, total], left: ['size', 'total'], top: names, tone })
        const draw = (at, say, tone, marks, vars = {}) => ({ at, say, vars, tree: tree(tone), table: table(marks) })
        yield draw('begin', 'If the rehearsal moves by one road, some singers come nearer and the others get further away. So first count who lives behind each road.', {}, {})
        for (const v of [...order.slice(1)].reverse()) {
          const p = up[v]
          size[p] += size[v]
          yield draw('count', size[v] === 1 ? `Nobody lives below ${v}, so behind this road there is only its own singer. Village ${p} counts ${size[p]} now.` : `In ${v} and below it live ${size[v]} singers, all behind this road. With them village ${p} counts ${size[p]}.`, { pair: behind(v), now: [p] }, { pair: [[0, v]], now: [[0, p]] }, { v, up: p })
        }
        total[0] = sum(size) - n
        yield draw('first', n === 1 ? 'There is no road, and nobody has to walk. The sum is 0.' : `Rehearsal in 0: over each road walk all who live below it. Add up the sizes of the others: ${size.slice(1).join(' + ')} = ${total[0]}.`, { now: [0], good: names.slice(1) }, { pair: names.slice(1).map((i) => [0, i]), good: [[1, 0]] })
        for (const v of order.slice(1)) {
          const p = up[v], s = size[v]
          total[v] = total[p] - s + (n - s)
          yield draw('move', `From ${p} to ${v}: ${s === 1 ? 'one comes' : `${s} come`} 1 nearer, the other ${n - s} get 1 further away. ${total[p]} − ${s} + ${n - s} = ${total[v]}.`, { bad: names.filter((i) => !behind(v).includes(i)), good: behind(v) }, { good: [[0, v]], pair: [[1, p]], now: [[1, v]] }, { v, up: p })
        }
        yield draw('end', `Every village has its sum, each worked out from its neighbour. The smallest is ${Math.min(...total)}, in village ${total.indexOf(Math.min(...total))}.`, { good: [total.indexOf(Math.min(...total))] }, { good: names.map((i) => [1, i]) })
        return total
      },
      code: {
        python: `
def walked_together(roads):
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

    size, total = [1] * n, [0] * n            #@ begin
    for v in reversed(order[1:]):
        size[up[v]] += size[v]                #@ count
    total[0] = sum(size[1:])                  #@ first
    for v in order[1:]:
        total[v] = total[up[v]] - size[v] + (n - size[v])   #@ move
    return total                              #@ end
`,
        js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) {
    links[a].push(b);
    links[b].push(a);
  }
  const order = [0], up = Array(n).fill(-1);
  for (let i = 0; i < order.length; i++) {
    const v = order[i];
    for (const w of links[v]) {
      if (w === up[v]) continue;
      up[w] = v;
      order.push(w);
    }
  }

  const size = Array(n).fill(1), total = Array(n).fill(0);   //@ begin
  for (let i = n - 1; i > 0; i--) {
    size[up[order[i]]] += size[order[i]];       //@ count
  }
  for (let v = 1; v < n; v++) total[0] += size[v];   //@ first
  for (let i = 1; i < n; i++) {
    const v = order[i];
    total[v] = total[up[v]] - size[v] + (n - size[v]);   //@ move
  }
  return total;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] walkedTogether(int[][] roads) {
    int n = roads.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] road : roads) {
      links.get(road[0]).add(road[1]);
      links.get(road[1]).add(road[0]);
    }
    int[] order = new int[n], up = new int[n];
    up[0] = -1;
    for (int i = 0, end = 1; i < end; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == up[v]) continue;
        up[w] = v;
        order[end++] = w;
      }
    }

    int[] size = new int[n], total = new int[n];
    Arrays.fill(size, 1);                           //@ begin
    for (int i = n - 1; i > 0; i--) {
      size[up[order[i]]] += size[order[i]];         //@ count
    }
    for (int v = 1; v < n; v++) total[0] += size[v];   //@ first
    for (int i = 1; i < n; i++) {
      int v = order[i];
      total[v] = total[up[v]] - size[v] + (n - size[v]);   //@ move
    }
    return total;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> walkedTogether(const vector<vector<int>>& roads) {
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

  vector<int> size(n, 1), total(n);                 //@ begin
  for (int i = n - 1; i > 0; i--) {
    size[up[order[i]]] += size[order[i]];           //@ count
  }
  for (int v = 1; v < n; v++) total[0] += size[v];  //@ first
  for (int i = 1; i < n; i++) {
    int v = order[i];
    total[v] = total[up[v]] - size[v] + (n - size[v]);   //@ move
  }
  return total;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only the singers from below each village',
      js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []), below = Array(n).fill(0), size = Array(n).fill(1);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  const order = [0], up = Array(n).fill(-1);
  for (const v of order) for (const w of links[v]) if (w !== up[v]) { up[w] = v; order.push(w); }
  for (const v of order.slice(1).reverse()) { size[up[v]] += size[v]; below[up[v]] += below[v] + size[v]; }
  return below;
}
`,
    },
    {
      name: 'Forgets that some come nearer when the place moves',
      js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []), total = Array(n).fill(0), size = Array(n).fill(1);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  const order = [0], up = Array(n).fill(-1);
  for (const v of order) for (const w of links[v]) if (w !== up[v]) { up[w] = v; order.push(w); }
  for (const v of order.slice(1).reverse()) size[up[v]] += size[v];
  for (let v = 1; v < n; v++) total[0] += size[v];
  for (const v of order.slice(1)) total[v] = total[up[v]] + n - size[v];
  return total;
}
`,
    },
    {
      name: 'Goes through the villages by number, not from the root outwards',
      js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []), total = Array(n).fill(0), size = Array(n).fill(1);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  const order = [0], up = Array(n).fill(-1);
  for (const v of order) for (const w of links[v]) if (w !== up[v]) { up[w] = v; order.push(w); }
  for (const v of order.slice(1).reverse()) size[up[v]] += size[v];
  for (let v = 1; v < n; v++) total[0] += size[v];
  for (let v = 1; v < n; v++) total[v] = total[up[v]] + n - 2 * size[v];
  return total;
}
`,
    },
    {
      name: 'Gives the longest single way instead of the sum',
      js: `
function walkedTogether(roads) {
  const n = roads.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of roads) { links[a].push(b); links[b].push(a); }
  return links.map((_, place) => {
    const waiting = [[place, -1, 0]];
    for (const [v, from, far] of waiting) for (const w of links[v]) if (w !== from) waiting.push([w, v, far + 1]);
    return waiting[waiting.length - 1][2];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out those from above', text: 'A single walk from the outside inwards gives the right sum for village 0 only. For all others the singers who live above them in the drawing are missing. A second walk in the other direction brings them in.', wrong: 'Counts only the singers from below each village', shows: { roads: [[0, 1]] } },
    { title: 'Only adding when the place moves', text: 'When the rehearsal moves over a road, those behind that road save a kilometre. The sum can therefore get smaller, as it does here from village 0 to village 1: 5 becomes 3.', wrong: 'Forgets that some come nearer when the place moves', shows: { roads: [[0, 1], [1, 2], [1, 3]] } },
    { title: 'Using a sum that is not ready yet', text: 'The sum of a village needs that of the one above it. Village numbers say nothing about who is above whom. Go in the order of the first walk, which begins at village 0.', wrong: 'Goes through the villages by number, not from the root outwards', shows: { roads: [[0, 2], [2, 1]] } },
    { title: 'Overflow with more villages', text: 'With 50,000 villages in a row the largest sum is about 1.25 billion. With 100,000 it would be 5 billion, too much for 32 bits. Then take `long` in Java and `long long` in C++.' },
  ],
  questions: [
    { q: 'What does rerooting mean?', a: 'A tree is worked out for one root first. Then the root is moved to a neighbour, and only what changes along this one road is corrected. So the answers for all n roots together cost about as much as two walks, not n.' },
    { q: 'Why is the sum for village 0 just the sum of the sizes?', a: 'Look at each road instead of each singer. All who live below a road have to walk over it, and that is one kilometre each. So a road adds the number of singers below it, and all roads together make up the sum.' },
    { q: 'Where is the best place for the rehearsal?', a: 'In the village from which no road leads to more than half of all singers. As long as more than half live behind some road, moving over it makes the sum smaller. This village is called a centroid of the tree.' },
    { q: 'What if the roads have different lengths?', a: 'Then those behind a road save its length and the others add it: the sum changes by length · (n − 2 · size). For village 0 multiply each size by the length of its road.' },
    { q: 'What if some villages have several singers?', a: 'Begin each size with the number of singers in that village and use the number of all singers in place of n. Everything else stays the same.' },
    { q: 'Does it work if the roads form a circle?', a: 'No. Then a road does not split the villages into two sides, since people can walk around the other way. A search from every village still works, but the number of villages has to be given, since it is no longer the number of roads plus one.' },
  ],
  related: ['distance-between-many-pairs', 'longest-way-in-a-tree-with-lengths', 'product-of-all-other-numbers', 'widest-spread-and-best-centre'],
}
