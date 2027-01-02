const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[3, 5, 8], [0, 1, 1], [2, 4, 5], [1, 2, 3], [2, 3, 2], [4, 5, 5], [2, 0, 3], [3, 4, 5]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 0], [0, 1.7], [1.2, 0.7], [2.2, 1.8], [2.7, 0.2], [3.8, 1.2]] } : {})
const picture = (n, roads) => ({ nodes: range(0, n), edges: roads, ...spots(roads) })
const ends = (roads, list) => list.map((t) => roads[t].slice(0, 2))
const COLOURS = 'green must, blue may, red never'
// Which places can be reached from a over the roads that fit
function reach(n, roads, a, fits) {
  const seen = Array(n).fill(false), todo = [a]
  seen[a] = true
  for (const v of todo) roads.forEach(([x, y, cost], i) => { if ((x === v || y === v) && fits(cost, i)) { const w = x + y - v; if (!seen[w]) { seen[w] = true; todo.push(w) } } })
  return seen
}
function island(r, n, m, { row = false, price, shuffled = true }) {
  const name = shuffled ? r.shuffle(range(0, n)) : range(0, n), roads = range(1, n).map((v) => [name[row ? v - 1 : r.int(0, v - 1)], name[v], price(v)])
  while (roads.length < m) { const a = r.int(0, n - 1); roads.push([a, (a + r.int(1, n - 1)) % n, price(roads.length)]) }
  return { n, roads: r.shuffle(roads) }
}
const half = (m) => Math.max(3, m >> 1)
// The simple solution with one of its two questions changed, for the wrong answers
const changed = ({ never = 'x < cost', may = 'joined(a, b, (x, i) => x <= cost && i !== t)' }) => `
function labelRoads(n, roads) {
  const joined = (a, b, fits) => {
    const seen = Array(n).fill(false), todo = [a];
    seen[a] = true;
    for (const v of todo) roads.forEach(([x, y, cost], i) => {
      if ((x !== v && y !== v) || !fits(cost, i)) return;
      const w = x + y - v;
      if (!seen[w]) { seen[w] = true; todo.push(w); }
    });
    return seen[b];
  };
  return roads.map(([a, b, cost], t) => {
    if (joined(a, b, (x, i) => ${never})) return 'never';
    return ${may} ? 'may' : 'must';
  });
}
`

export default {
  rank: 16016,
  title: 'Roads that must, may or never belong to it',
  known: ["Kruskal's algorithm", 'cut property', 'cycle property'],
  also: ['edges in all minimum spanning trees', 'edges in some minimum spanning tree', 'useless edges of a minimum spanning tree'],
  level: 'hard',
  sections: ['advanced-graphs'],
  parts: { 'shortest-paths': 'minimum-spanning-tree' },
  tags: ['spanning tree', 'union-find', 'sorting', 'tree'],
  topics: ['mst', 'dsu'],
  about: 'Several networks can be the cheapest. Say of each road whether all of them need it, only some, or none at all.',

  task: [
    'An island has nothing but sandy tracks. Some are to be paved, so that every village can be reached from every other one on paved roads, for as little money as possible. The villages are numbered from 0 to `n - 1`, and paving the road `[a, b, cost]` of `roads` costs `cost`. All roads together do connect all villages.',
    'Often several choices are equally cheap, and the island has not decided yet. But the work shall begin. So say of each road, in the order of the list, whether it is paved in **every** cheapest choice (`"must"`), in some but not in all (`"may"`) or in none (`"never"`).',
    'Two villages may have several roads between them. Each of them is a road of its own.',
  ],
  call: {
    name: 'labelRoads',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 100000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (two villages, cost)', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 9 },
    },
    gives: 'string[]',
    valid({ n, roads }) {
      const group = range(0, n), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v }
      let groups = n
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two villages and a cost, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no village ${Math.max(road[0], road[1])}. With ${n} villages the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from village ${road[0]} to itself.`
        if (road[2] < 1) return 'Paving a road costs at least 1.'
        const a = find(road[0]), b = find(road[1])
        if (a !== b) { group[a] = b; groups-- }
      }
      if (groups > 1) return 'The roads have to connect all villages.'
    },
  },
  examples: [
    { in: { n: 6, roads: FIRST }, out: ['never', 'must', 'may', 'may', 'must', 'must', 'may', 'may'], why: 'The cheapest choice costs 1 + 2 + 3 + 5 + 5 = 16. To get to village 2 either 1-2 or 2-0 will do, both for 3. In the same way 2-4 and 3-4 can replace each other. 4-5 also costs 5, but nothing as cheap leads to village 5.' },
    { in: { n: 4, roads: [[1, 2, 4], [0, 1, 4], [0, 2, 4], [3, 1, 4]] }, out: ['may', 'may', 'may', 'must'], why: 'Any two of the first three roads connect 0, 1 and 2, so each of them is left out in one choice. Village 3 has a single road, and all choices need it. The same cost alone decides nothing.' },
    { in: { n: 4, roads: [[0, 1, 9], [1, 2, 9], [1, 3, 9]] }, out: ['must', 'must', 'must'], why: 'There is only one choice, all three. That they cost the same does not matter.' },
  ],
  limits: [
    { is: '1 to 100,000 villages' },
    { is: '0 to 100,000 roads', so: 'A search of its own for each road would look at billions of roads.' },
    { is: 'Each road costs 1 to 1,000,000,000', met: ({ roads }) => roads.some((x) => x[2] === 1) && roads.some((x) => x[2] === 1000000000), so: 'Nothing has to be added up, the costs are only compared. 32 bits are enough.' },
  ],
  hints: [
    'Take one road and imagine all cheaper ones are paved already. If they join its two villages, what does that say about it?',
    'Build any one of the cheapest choices. Every other road closes a ring in it, and nothing on this ring is dearer than the road. When can the two be exchanged without paying more?',
    'Each ring could be long, and many rings share the same roads. Go through the costs from low to high: what has been passed once need not be walked again.',
  ],
  asks: {
    views: { roads: { type: 'graph', label: `costs: ${COLOURS}` } },
    *steps({ n, roads }) {
      const draw = (say, paths = {}, tone = {}) => ({ say, roads: { ...picture(n, roads), paths, tone } })
      yield draw('Six villages and eight roads that could be paved. Five roads are enough.')
      yield draw('One of the cheapest choices, for 16.', { kept: ends(roads, [1, 4, 3, 2, 5]) })
      yield draw('This one costs 16 as well: 2-0 instead of 1-2, and 3-4 instead of 2-4.', { kept: ends(roads, [1, 4, 6, 7, 5]) })
      yield draw('The roads 0-1, 2-3 and 4-5 are in both, and in every other cheapest choice: must.', { good: ends(roads, [1, 4, 5]) })
      yield draw('These four are in some choices only: may.', { good: ends(roads, [1, 4, 5]), pair: ends(roads, [2, 3, 6, 7]) })
      yield draw('And 3-5 for 8 is in none. Village 5 can be had for 5: never.', { good: ends(roads, [1, 4, 5]), pair: ends(roads, [2, 3, 6, 7]), bad: ends(roads, [0]) })
    },
  },
  hidden: [
    { name: 'One village', in: { n: 1, roads: [] }, breaks: 'Going wrong without any road. The answer is an empty list.' },
    { name: 'Two roads between the same villages', in: { n: 3, roads: [[0, 1, 7], [1, 2, 3], [1, 0, 7]] }, breaks: 'Calling both roads a must because nothing else leads to village 0. Each of them has a twin.', catches: ['Skips every road between the same two groups', 'Takes one cheapest choice for the only one'] },
    { name: 'Groups, not villages', in: { n: 4, roads: [[0, 1, 2], [2, 3, 2], [0, 2, 6], [1, 3, 6]] }, breaks: 'Looking for a ring among roads of the same cost only. 0-2 and 1-3 share no village, but both join the same two groups.', catches: ['Forgets that cheaper roads join villages', 'Skips every road between the same two groups'] },
    { name: 'The same cost, far apart', in: { n: 5, roads: [[0, 1, 4], [3, 4, 4], [1, 2, 2], [2, 3, 2]] }, breaks: 'Saying may because another road costs the same. 0-1 and 3-4 cannot stand in for each other.', catches: ['Says may when another road costs the same'] },
    { name: 'A dearer way round', in: { n: 3, roads: [[0, 1, 2], [1, 2, 3], [2, 0, 9]] }, breaks: 'Saying may because there is another way round. It would cost 9, and no cheapest choice pays that.', catches: ['Says may when there is any way round'] },
    { name: 'Three that are equal', in: { n: 4, roads: [[2, 0, 5], [0, 1, 1], [1, 2, 5], [3, 2, 8], [0, 2, 5]] }, breaks: 'Going through equal roads one by one. The third finds its villages joined by the first, and still it may be taken.', catches: ['Goes through equal roads one by one'] },
    { name: 'Two rings share a road', in: { n: 4, roads: [[0, 1, 3], [1, 2, 3], [0, 2, 3], [2, 3, 3], [1, 3, 3]] }, breaks: 'Losing a ring whose roads were passed before. All five roads can be replaced.', catches: ['Goes through equal roads one by one'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Two searches for each of 100,000 roads. With 100 different costs the cheaper ones soon join most of the villages.', catches: ['two-searches'] },
    { name: 'Largest size, one ring', size: 100000, make: (r, m) => { const name = r.shuffle(range(0, m)); return { n: m, roads: r.shuffle(range(0, m).map((v) => [name[v], name[(v + 1) % m], 6])) } }, want: ({ roads }) => roads.map(() => 'may'), breaks: 'Walking all the way round for each road. The ring has 100,000 villages, and every road on it can be left out.', catches: ['two-searches'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, m) => { const n = Math.max(5, m); return { n, roads: [...range(1, n).map((v) => [v - 1, v, v === 1 ? 1 : 1000000]), [n - 1, 0, 1000000000]].slice(0, Math.max(m, n)) } }, want: ({ roads }) => roads.map((x) => (x[2] === 1000000000 ? 'never' : 'must')), breaks: 'A function that calls itself from village to village. The row is 100,000 long, too deep for most languages.', catches: ['two-searches'] },
    { name: 'Largest size, all rings on one road', size: 100000, make: (r, m) => { const n = half(m); return { n, roads: [...range(1, n).map((v) => [v - 1, v, 5]), ...range(0, m - n + 1).map((i) => [i % 2 ? 0 : 1, n - 1, 5])] } }, want: ({ n, roads }) => roads.map(() => 'may'), breaks: 'Walking each ring anew. 50,000 rings lead along the same long row, and after the first one all is known.', catches: ['two-searches'] },
  ],
  random(r, n) {
    if (n) return island(r, half(n), Math.max(n, half(n) - 1), { price: () => r.int(1, 100) })
    const size = r.int(2, 6), most = r.pick([2, 3, 5]), alike = ([a, b], [x, y]) => a + b === x + y && a * b === x * y
    const { roads } = island(r, size, r.int(size - 1, 9), { price: () => r.int(1, most) })
    return { n: size, roads: roads.filter((x, i) => roads.slice(0, i).filter((y) => alike(x, y)).length < 2) }
  },
  worst: (m) => ({ n: m, roads: range(0, m).map((v) => [v, (v + 1) % m, 6]) }),

  approaches: [
    {
      id: 'two-searches',
      name: 'Ask two questions for each road',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'For each of the m roads up to two searches over all villages and roads. With 100,000 roads on a ring that is about 20 billion steps.',
      idea: [
        'Take a road between `a` and `b`. First question: can you get from `a` to `b` over roads that are all **cheaper**? If so, paving it would be a waste in any case: never.',
        'Second question: can you get there over the **other** roads that cost at most as much? If so, one of them can take its place for the same money: may. If not, every choice needs it: must.',
      ],
      right: [
        'If cheaper roads lead from `a` to `b`, a choice with this road has a ring as soon as they are added. One of them joins the two sides that the road joins, and it is cheaper. So a choice with this road is never the cheapest.',
        'Otherwise look at all villages that cheaper roads reach from `a`. The road is among the cheapest that lead out of this group, so at least one cheapest choice has it. If others that cost the same lead round, a choice without it exists too. If none does, leaving it out means paying more somewhere.',
      ],
      use: 'When you need the answer for one or two roads. It needs no network at all, only two searches.',
      views: { roads: { type: 'graph', label: `costs: ${COLOURS}` } },
      *steps({ n, roads }) {
        const answer = []
        const shown = (t) => ({ good: ends(roads, range(0, t).filter((i) => answer[i] === 'must')), pair: ends(roads, range(0, t).filter((i) => answer[i] === 'may')), bad: ends(roads, range(0, t).filter((i) => answer[i] === 'never')) })
        yield { at: [], say: roads.length ? `Each of the ${roads.length} roads gets two questions, in the order of the list.` : 'There is no road, so the list stays empty.', roads: picture(n, roads) }
        for (const [t, [a, b, cost]] of roads.entries()) {
          const cheap = reach(n, roads, a, (x) => x < cost), other = reach(n, roads, a, (x, i) => x <= cost && i !== t)
          answer.push(cheap[b] ? 'never' : other[b] ? 'may' : 'must')
          const say = cheap[b] ? `cheaper roads lead from ${a} to ${b}. Never.` : other[b] ? `cheaper roads alone do not join ${a} and ${b}, but with others for ${cost} there is a way. May.` : `without it nothing for ${cost} or less joins ${a} and ${b}. Must.`
          yield { at: cheap[b] ? ['cheaper', 'never'] : ['cheaper', 'equal', other[b] ? 'may' : 'must'], say: `${a}-${b} for ${cost}: ${say}`, vars: { a, b, cost }, roads: { ...picture(n, roads), tone: { now: [a, b], kept: range(0, n).filter((v) => (cheap[b] ? cheap : other)[v] && v !== a && v !== b) }, paths: { ...shown(t), now: [[a, b]] } } }
        }
        if (roads.length) yield { at: 'end', say: 'Every road has its word.', vars: {}, roads: { ...picture(n, roads), paths: shown(roads.length) } }
        return answer
      },
      code: {
        python: `
def label_roads(n, roads):
    near = [[] for _ in range(n)]
    for i, (a, b, cost) in enumerate(roads):
        near[a].append((b, cost, i))
        near[b].append((a, cost, i))

    def joined(a, b, most, skip):  # over roads that cost at most so much
        seen, todo = [False] * n, [a]
        seen[a] = True
        for v in todo:
            if v == b:
                return True
            for w, cost, i in near[v]:
                if cost <= most and i != skip and not seen[w]:
                    seen[w] = True
                    todo.append(w)
        return False

    answer = []
    for t, (a, b, cost) in enumerate(roads):
        if joined(a, b, cost - 1, t):                #@ cheaper
            answer.append("never")                   #@ never
        elif joined(a, b, cost, t):                  #@ equal
            answer.append("may")                     #@ may
        else:
            answer.append("must")                    #@ must
    return answer                                    #@ end
`,
        js: `
function labelRoads(n, roads) {
  const near = Array.from({ length: n }, () => []);
  roads.forEach(([a, b, cost], i) => {
    near[a].push([b, cost, i]);
    near[b].push([a, cost, i]);
  });

  // Is there a way over roads that cost at most so much?
  const joined = (a, b, most, skip) => {
    const seen = Array(n).fill(false), todo = [a];
    seen[a] = true;
    for (const v of todo) {
      if (v === b) return true;
      for (const [w, cost, i] of near[v]) {
        if (cost > most || i === skip || seen[w]) continue;
        seen[w] = true;
        todo.push(w);
      }
    }
    return false;
  };

  const answer = [];
  roads.forEach(([a, b, cost], t) => {
    if (joined(a, b, cost - 1, t)) {                 //@ cheaper
      answer.push('never');                          //@ never
    } else if (joined(a, b, cost, t)) {              //@ equal
      answer.push('may');                            //@ may
    } else {
      answer.push('must');                           //@ must
    }
  });
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;

  // Is there a way over roads that cost at most so much?
  static boolean joined(int a, int b, int most, int skip) {
    boolean[] seen = new boolean[near.size()];
    int[] todo = new int[near.size()];
    int size = 1;
    todo[0] = a;
    seen[a] = true;
    for (int k = 0; k < size; k++) {
      if (todo[k] == b) return true;
      for (int[] road : near.get(todo[k])) {
        if (road[1] > most || road[2] == skip || seen[road[0]]) continue;
        seen[road[0]] = true;
        todo[size++] = road[0];
      }
    }
    return false;
  }

  static String[] labelRoads(int n, int[][] roads) {
    near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      near.get(roads[i][0]).add(new int[] {roads[i][1], roads[i][2], i});
      near.get(roads[i][1]).add(new int[] {roads[i][0], roads[i][2], i});
    }

    String[] answer = new String[roads.length];
    for (int t = 0; t < roads.length; t++) {
      int a = roads[t][0], b = roads[t][1], cost = roads[t][2];
      if (joined(a, b, cost - 1, t)) {               //@ cheaper
        answer[t] = "never";                         //@ never
      } else if (joined(a, b, cost, t)) {            //@ equal
        answer[t] = "may";                           //@ may
      } else {
        answer[t] = "must";                          //@ must
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Road { int to, cost, id; };

// Is there a way over roads that cost at most so much?
bool joined(const vector<vector<Road>>& near, int a, int b, int most, int skip) {
  vector<char> seen(near.size(), 0);
  vector<int> todo = {a};
  seen[a] = 1;
  for (size_t k = 0; k < todo.size(); k++) {
    if (todo[k] == b) return true;
    for (const Road& road : near[todo[k]]) {
      if (road.cost > most || road.id == skip || seen[road.to]) continue;
      seen[road.to] = 1;
      todo.push_back(road.to);
    }
  }
  return false;
}

vector<string> labelRoads(int n, const vector<vector<int>>& roads) {
  vector<vector<Road>> near(n);
  for (int i = 0; i < (int)roads.size(); i++) {
    near[roads[i][0]].push_back({roads[i][1], roads[i][2], i});
    near[roads[i][1]].push_back({roads[i][0], roads[i][2], i});
  }

  vector<string> answer;
  for (int t = 0; t < (int)roads.size(); t++) {
    int a = roads[t][0], b = roads[t][1], cost = roads[t][2];
    if (joined(near, a, b, cost - 1, t)) {           //@ cheaper
      answer.push_back("never");                     //@ never
    } else if (joined(near, a, b, cost, t)) {        //@ equal
      answer.push_back("may");                       //@ may
    } else {
      answer.push_back("must");                      //@ must
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'rings',
      name: 'One cheapest choice and the rings in it',
      time: 'O(m log m)', space: 'O(n + m)',
      cost: 'Sorting 100,000 roads costs most. After that each road of the chosen network is passed once, because its two ends melt together then, and finding the top of a piece takes only a few steps.',
      idea: [
        'Build one cheapest choice, from cheap to dear. Its roads are a must for the time being, all others are left over. Each road left over closes a ring in it. If some road on this ring costs the same, the two can be exchanged, so both are a may.',
        'Hang the network from village 0 and go through the costs from low to high. Roads that are **cheaper** than the current cost are of no interest any more, so melt their two ends into one piece. A road whose villages lie in the same piece closes a ring of cheaper roads only: never.',
        'For the others climb from both ends, always from the deeper piece, until they meet. Every road on this climb has the current cost and becomes a may. Melt it at once, and no later ring walks over it again. At the end of each cost melt the rest of its roads.',
      ],
      right: [
        'On the ring of a road that was left over nothing is dearer than this road, or it would have been chosen. So an exchange is free exactly for the roads with the same cost. Two cheapest choices can always be turned into each other by such free exchanges, and so a chosen road that no ring offers to exchange is in all of them.',
        'Melting loses nothing. Cheaper roads can no longer be exchanged for free, and a road of the current cost that was passed has its word already. One thing matters: ask all roads of one cost whether their ends lie apart **before** the first of them melts anything.',
      ],
      use: 'When all roads are asked for at once. The same melting helps whenever many ways in a tree overlap and each line needs to be marked only once.',
      views: { roads: { type: 'graph', label: `costs: ${COLOURS}` }, top: { type: 'row', label: 'top of the piece each village is in' } },
      *steps({ n, roads }) {
        const order = range(0, roads.length).sort((x, y) => roads[x][2] - roads[y][2]), find = (link, v) => { while (link[v] !== v) v = link[v]; return v }
        const group = range(0, n), answer = roads.map(() => 'never'), top = range(0, n), up = Array(n).fill(0), by = Array(n).fill(-1), depth = Array(n).fill(0), known = new Set()
        const draw = (at, say, vars, now = [], cells = [], tone = []) => { const of = (word) => ends(roads, range(0, roads.length).filter((t) => known.has(t) && answer[t] === word && !now.includes(t))); return { at, say, vars, roads: { ...picture(n, roads), tone: { now: tone }, paths: { good: of('must'), pair: of('may'), bad: of('never'), kept: ends(roads, range(0, roads.length).filter((t) => !known.has(t) && answer[t] === 'must' && !now.includes(t))), now: ends(roads, now) } }, top: { cells: range(0, n).map((v) => find(top, v)), tone: { now: cells } } } }
        for (const t of order) { const a = find(group, roads[t][0]), b = find(group, roads[t][1]); if (a !== b) { group[a] = b; answer[t] = 'must' } }
        const todo = [0], lower = roads.map(() => -1)
        for (const v of todo) roads.forEach(([a, b], t) => { if (answer[t] !== 'must' || t === by[v] || (a !== v && b !== v)) return; const w = a + b - v; up[w] = v; by[w] = t; depth[w] = depth[v] + 1; lower[t] = w; todo.push(w) })
        yield draw(['build', 'hang'], roads.length ? `One cheapest choice, hanging from village 0. ${roads.length - n + 1 || 'No'} ${roads.length - n + 1 === 1 ? 'road is' : 'roads are'} left over. Each village is a piece of its own.` : 'There is no road, so the list stays empty.', {})
        for (let i = 0; i < order.length;) {
          const price = roads[order[i]][2], same = []
          while (i < order.length && roads[order[i]][2] === price) same.push(order[i++])
          const spare = same.filter((t) => answer[t] === 'never'), apart = spare.filter((t) => find(top, roads[t][0]) !== find(top, roads[t][1])), inside = spare.filter((t) => !apart.includes(t))
          for (const t of inside) known.add(t)
          if (inside.length) yield draw('look', `${inside.map((t) => `${roads[t][0]}-${roads[t][1]}`).join(', ')} for ${price}: both ends lie in one piece. The ring has only cheaper roads, so ${inside.length === 1 ? 'it is' : 'they are'} never needed.`, { price }, inside, [], inside.length === 1 ? roads[inside[0]].slice(0, 2) : [])
          for (const t of apart) {
            let a = find(top, roads[t][0]), b = find(top, roads[t][1])
            const passed = []
            while (a !== b) { if (depth[a] < depth[b]) [a, b] = [b, a]; passed.push(by[a]); top[a] = up[a]; a = find(top, a) }
            for (const x of passed) { answer[x] = 'may'; known.add(x) }
            answer[t] = 'may'; known.add(t)
            const names = passed.map((x) => `${roads[x][0]}-${roads[x][1]}`).join(', ')
            yield draw(['look', 'may', ...(passed.length ? ['climb'] : [])], passed.length ? `${roads[t][0]}-${roads[t][1]} for ${price} closes a ring. There ${names} ${passed.length === 1 ? 'costs' : 'cost'} ${price} as well, so ${passed.length === 1 ? 'the two can be exchanged: may' : 'each of them can be exchanged: may'}.` : `${roads[t][0]}-${roads[t][1]} for ${price}: its ends lay apart before this cost began. The roads of its ring are marked already: may.`, { price }, [], [], roads[t].slice(0, 2))
          }
          const rest = same.filter((t) => answer[t] === 'must'), down = rest.map((t) => lower[t])
          for (const t of rest) { top[lower[t]] = up[lower[t]]; known.add(t) }
          if (rest.length) yield draw('melt', `Cost ${price} is done. Nobody can replace ${rest.map((t) => `${roads[t][0]}-${roads[t][1]}`).join(', ')}: must. ${rest.length === 1 ? 'Its ends melt' : 'The ends melt'} into one piece.`, { price }, [], down, [])
        }
        if (roads.length) yield draw('end', 'All roads have their word, and all villages have melted into one piece.', {})
        return answer
      },
      code: {
        python: `
def label_roads(n, roads):
    def find(link, v):
        while link[v] != v:
            link[v] = link[link[v]]
            v = link[v]
        return v

    order = sorted(range(len(roads)), key=lambda t: roads[t][2])
    answer, group = ["never"] * len(roads), list(range(n))
    near = [[] for _ in range(n)]
    for t in order:                                  #@ build
        a, b = roads[t][0], roads[t][1]              #@ build
        if find(group, a) != find(group, b):         #@ build
            group[find(group, a)] = find(group, b)
            answer[t] = "must"
            near[a].append((b, t))
            near[b].append((a, t))

    up, by, depth, lower = [0] * n, [-1] * n, [0] * n, [-1] * len(roads)
    todo = [0]                                       #@ hang
    for v in todo:                                   #@ hang
        for w, t in near[v]:
            if t != by[v]:
                up[w], by[w], depth[w], lower[t] = v, t, depth[v] + 1, w
                todo.append(w)

    top, i = list(range(n)), 0
    while i < len(order):
        price, same = roads[order[i]][2], []
        while i < len(order) and roads[order[i]][2] == price:
            same.append(order[i])
            i += 1
        rings = []
        for t in same:
            a, b = find(top, roads[t][0]), find(top, roads[t][1])
            if lower[t] < 0 and a != b:              #@ look
                rings.append((t, a, b))
        for t, a, b in rings:
            answer[t] = "may"                        #@ may
            a, b = find(top, a), find(top, b)        #@ may
            while a != b:
                if depth[a] < depth[b]:
                    a, b = b, a
                answer[by[a]] = "may"                #@ climb
                top[a] = up[a]                       #@ climb
                a = find(top, a)                     #@ climb
        for t in same:
            if lower[t] >= 0:
                top[lower[t]] = up[lower[t]]         #@ melt
    return answer                                    #@ end
`,
        js: `
function find(link, v) {
  while (link[v] !== v) v = link[v] = link[link[v]];
  return v;
}

function labelRoads(n, roads) {
  const order = roads.map((_, t) => t).sort((x, y) => roads[x][2] - roads[y][2]);
  const answer = roads.map(() => 'never');
  const group = Array.from({ length: n }, (_, v) => v), top = [...group];
  const near = group.map(() => []);
  for (const t of order) {                           //@ build
    const a = roads[t][0], b = roads[t][1];          //@ build
    if (find(group, a) === find(group, b)) continue; //@ build
    group[find(group, a)] = find(group, b);
    answer[t] = 'must';
    near[a].push([b, t]);
    near[b].push([a, t]);
  }

  const up = Array(n).fill(0), by = Array(n).fill(-1), depth = Array(n).fill(0);
  const lower = roads.map(() => -1), todo = [0];     //@ hang
  for (const v of todo) {                            //@ hang
    for (const [w, t] of near[v]) {
      if (t === by[v]) continue;
      up[w] = v;
      by[w] = t;
      depth[w] = depth[v] + 1;
      lower[t] = w;
      todo.push(w);
    }
  }

  for (let i = 0; i < order.length;) {
    const price = roads[order[i]][2], same = [], rings = [];
    while (i < order.length && roads[order[i]][2] === price) same.push(order[i++]);
    for (const t of same) {
      const a = find(top, roads[t][0]), b = find(top, roads[t][1]);
      if (lower[t] < 0 && a !== b) rings.push(t);    //@ look
    }
    for (const t of rings) {
      answer[t] = 'may';                             //@ may
      let a = find(top, roads[t][0]), b = find(top, roads[t][1]);      //@ may
      while (a !== b) {
        if (depth[a] < depth[b]) [a, b] = [b, a];
        answer[by[a]] = 'may';                       //@ climb
        top[a] = up[a];                              //@ climb
        a = find(top, a);                            //@ climb
      }
    }
    for (const t of same) {
      if (lower[t] >= 0) top[lower[t]] = up[lower[t]];         //@ melt
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] link, int v) {
    while (link[v] != v) v = link[v] = link[link[v]];
    return v;
  }

  static String[] labelRoads(int n, int[][] roads) {
    int m = roads.length;
    Integer[] order = new Integer[m];
    for (int t = 0; t < m; t++) order[t] = t;
    Arrays.sort(order, (x, y) -> Integer.compare(roads[x][2], roads[y][2]));
    String[] answer = new String[m];
    Arrays.fill(answer, "never");
    int[] group = new int[n], top = new int[n];
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) { group[v] = top[v] = v; near.add(new ArrayList<>()); }
    for (int t : order) {                            //@ build
      int a = roads[t][0], b = roads[t][1];          //@ build
      if (find(group, a) == find(group, b)) continue;          //@ build
      group[find(group, a)] = find(group, b);
      answer[t] = "must";
      near.get(a).add(new int[] {b, t});
      near.get(b).add(new int[] {a, t});
    }

    int[] up = new int[n], by = new int[n], depth = new int[n], todo = new int[n];
    int[] lower = new int[m];
    Arrays.fill(lower, -1);
    by[0] = -1;                                      //@ hang
    for (int k = 0, size = 1; k < size; k++) {       //@ hang
      int v = todo[k];
      for (int[] road : near.get(v)) {
        int w = road[0], t = road[1];
        if (t == by[v]) continue;
        up[w] = v;
        by[w] = t;
        depth[w] = depth[v] + 1;
        lower[t] = w;
        todo[size++] = w;
      }
    }

    for (int i = 0, j = 0; i < m; i = j) {
      while (j < m && roads[order[j]][2] == roads[order[i]][2]) j++;
      List<Integer> rings = new ArrayList<>();
      for (int t : Arrays.asList(order).subList(i, j)) {
        int a = find(top, roads[t][0]), b = find(top, roads[t][1]);
        if (lower[t] < 0 && a != b) rings.add(t);    //@ look
      }
      for (int t : rings) {
        answer[t] = "may";                           //@ may
        int a = find(top, roads[t][0]), b = find(top, roads[t][1]);    //@ may
        while (a != b) {
          if (depth[a] < depth[b]) { int c = a; a = b; b = c; }
          answer[by[a]] = "may";                     //@ climb
          top[a] = up[a];                            //@ climb
          a = find(top, a);                          //@ climb
        }
      }
      for (int t : Arrays.asList(order).subList(i, j)) {
        if (lower[t] >= 0) top[lower[t]] = up[lower[t]];       //@ melt
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int find(vector<int>& link, int v) {
  while (link[v] != v) v = link[v] = link[link[v]];
  return v;
}

vector<string> labelRoads(int n, const vector<vector<int>>& roads) {
  int m = roads.size();
  vector<int> order(m), group(n);
  iota(order.begin(), order.end(), 0);
  iota(group.begin(), group.end(), 0);
  stable_sort(order.begin(), order.end(),
              [&](int x, int y) { return roads[x][2] < roads[y][2]; });
  vector<string> answer(m, "never");
  vector<int> top = group;
  vector<vector<pair<int, int>>> near(n);
  for (int t : order) {                              //@ build
    int a = roads[t][0], b = roads[t][1];            //@ build
    if (find(group, a) == find(group, b)) continue;  //@ build
    group[find(group, a)] = find(group, b);
    answer[t] = "must";
    near[a].push_back({b, t});
    near[b].push_back({a, t});
  }

  vector<int> up(n, 0), by(n, -1), depth(n, 0), lower(m, -1);
  vector<int> todo = {0};                            //@ hang
  for (int k = 0; k < (int)todo.size(); k++) {       //@ hang
    int v = todo[k];
    for (auto [w, t] : near[v]) {
      if (t == by[v]) continue;
      up[w] = v;
      by[w] = t;
      depth[w] = depth[v] + 1;
      lower[t] = w;
      todo.push_back(w);
    }
  }

  for (int i = 0, j = 0; i < m; i = j) {
    while (j < m && roads[order[j]][2] == roads[order[i]][2]) j++;
    vector<int> rings;
    for (int k = i; k < j; k++) {
      int t = order[k], a = find(top, roads[t][0]), b = find(top, roads[t][1]);
      if (lower[t] < 0 && a != b) rings.push_back(t);          //@ look
    }
    for (int t : rings) {
      answer[t] = "may";                             //@ may
      int a = find(top, roads[t][0]), b = find(top, roads[t][1]);      //@ may
      while (a != b) {
        if (depth[a] < depth[b]) swap(a, b);
        answer[by[a]] = "may";                       //@ climb
        top[a] = up[a];                              //@ climb
        a = find(top, a);                            //@ climb
      }
    }
    for (int k = i; k < j; k++) {
      int v = lower[order[k]];
      if (v >= 0) top[v] = up[v];                    //@ melt
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes one cheapest choice for the only one', js: changed({ never: 'x < cost || (x === cost && i < t)', may: 'false' }) },
    { name: 'Goes through equal roads one by one', js: changed({ never: 'x < cost || (x === cost && i < t)' }) },
    { name: 'Skips every road between the same two groups', js: changed({ may: '((low) => joined(a, b, (x, i) => { const [c, d] = roads[i]; return x <= cost && !(x === cost && ((joined(a, c, low) && joined(b, d, low)) || (joined(a, d, low) && joined(b, c, low)))); }))((x) => x < cost)' }) },
    { name: 'Forgets that cheaper roads join villages', js: changed({ may: 'joined(a, b, (x, i) => x === cost && i !== t)' }) },
    { name: 'Says may when another road costs the same', js: changed({ may: 'roads.some((x, i) => i !== t && x[2] === cost)' }) },
    { name: 'Says may when there is any way round', js: changed({ may: 'joined(a, b, (x, i) => i !== t)' }) },
  ],
  mistakes: [
    { title: 'Trusting the one network you built', text: 'Which of two equal roads is chosen depends on their order in the list. The other one is not useless, and the chosen one is not needed. Always ask whether an exchange is free.', wrong: 'Takes one cheapest choice for the only one', shows: { n: 3, roads: [[0, 1, 2], [1, 2, 6], [0, 2, 6]] } },
    { title: 'Joining while the same cost is still asked', text: 'If the first of three equal roads joins the villages at once, the others look useless. First ask all roads of one cost, and only then join what they connect.', wrong: 'Goes through equal roads one by one', shows: { n: 2, roads: [[0, 1, 3], [0, 1, 3]] } },
    { title: 'Leaving the parent out by its number', text: 'If you search for links that hold a network together, you must not go back over the road you came on. But another road to the same place is fine. So remember the road, not the place.', wrong: 'Skips every road between the same two groups', shows: { n: 3, roads: [[1, 2, 1], [0, 1, 4], [0, 2, 4]] } },
    { title: 'Comparing the costs only', text: 'Two roads with the same cost can lie at opposite ends of the island. They replace each other only if one lies on the ring that the other one closes.', wrong: 'Says may when another road costs the same', shows: { n: 3, roads: [[0, 1, 5], [1, 2, 5]] } },
  ],
  questions: [
    { q: 'How do I see whether there is only one cheapest choice?', a: 'Then no road gets the word may. This happens, for example, whenever all costs are different. With equal costs it can still be the case, as in the third example.' },
    { q: 'Do all cheapest choices use the same costs?', a: 'Yes. Sorted by cost their lists are equal, because each exchange swaps two roads with the same cost. Only the roads differ.' },
    { q: 'Can I find the musts by looking for links that hold a network together?', a: 'Yes. For each cost make a small network whose places are the groups joined by cheaper roads, with the roads of this cost between them. The roads that hold it together are the musts, and the other ones that join two groups are the mays.' },
    { q: 'Why does the order of the costs matter for the melting?', a: 'A cheaper road on a ring cannot be exchanged for free, and for all dearer roads that come later this stays so. Going upwards it may be skipped for good. In any other order you would have to walk over it again.' },
  ],
  related: ['links-that-hold-the-network-together', 'cheapest-network-that-connects-all', 'second-cheapest-network', 'cheapest-network-with-some-links-built'],
}
