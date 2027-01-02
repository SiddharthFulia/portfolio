const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// Everything a crossing sees, itself as well
function views(places, paths) { const near = upTo(places).map((v) => new Set([v])); for (const [a, b] of paths) { near[a].add(b); near[b].add(a) } return near }
function islandsOf(places, paths) {
  const near = views(places, paths), seen = new Set(), out = []
  for (const v of near.keys()) { if (seen.has(v)) continue; const all = [v]; seen.add(v); for (const x of all) for (const w of near[x]) if (!seen.has(w)) { seen.add(w); all.push(w) } out.push(all) }
  return out
}
// Each island on a circle of its own, one beside the other
function lake(places, paths) {
  const pos = []
  let from = 0
  for (const all of islandsOf(places, paths)) {
    const near = views(places, paths), round = [all[0]]
    while (round.length < all.length) round.push([...near[round.at(-1)]].find((w) => !round.includes(w)) ?? all.find((w) => !round.includes(w)))
    const k = all.length, wide = k === 1 ? 0 : k === 2 ? 0.55 : 0.55 / Math.sin(Math.PI / k)
    round.forEach((v, i) => { pos[v] = [from + wide * (1 - Math.cos((2 * Math.PI * (i + 0.5)) / k)), 1 - wide * Math.sin((2 * Math.PI * (i + 0.5)) / k)] })
    from += 2 * wide + 1.1
  }
  return { nodes: upTo(places).map(String), edges: paths.map(([a, b]) => [a, b]), pos }
}
const without = (draw, gone) => ({ ...draw, edges: draw.edges.filter(([a, b]) => !gone.has(a) && !gone.has(b)) })
const foldOnto = (near, v) => [...near[v]].find((u) => u !== v && [...near[v]].every((w) => near[u].has(w)))
const different = (paths) => { const seen = new Set(); return paths.filter(([a, b]) => { const key = a < b ? `${a} ${b}` : `${b} ${a}`; return a !== b && !seen.has(key) && seen.add(key) }) }
const most = (places, paths) => { const many = Array(places).fill(0); for (const [a, b] of paths) { many[a]++; many[b]++ } return many.reduce((x, y) => Math.max(x, y), 0) }
// A long island that is folded from both ends. The numbers grow from the middle outwards
function strip(n, reach) {
  const label = [], mid = n >> 1
  for (let d = 0, i = 0; i < n; d++) { if (mid + d < n) label[mid + d] = i++; if (d && mid - d >= 0) label[mid - d] = i++ }
  return { places: n, paths: upTo(n).flatMap((p) => upTo(reach).filter((j) => p + j + 1 < n).map((j) => [label[p], label[p + j + 1]])) }
}
const LAKE = { type: 'graph', label: 'crossings and paths' }

export default {
  rank: 23056,
  title: 'Where does one guard always catch the thief',
  known: ['cops and robbers', 'dismantlable graphs'],
  also: ['cop win graph', 'cop number one', 'pursuit on a graph', 'corner of a graph', 'cat and mouse'],
  level: 'very hard',
  sections: ['advanced-graphs', 'graph-search'],
  parts: { games: 'chase-find-connect' },
  tags: ['game theory', 'graph', 'queue'],
  topics: ['graphs', 'queues'],
  about: 'A guard and a thief walk in turn along the paths of an island, and each sees the other. On which islands can the thief not escape for ever?',

  task: [
    'Some islands in a lake are covered with paths. All crossings are numbered from 0 to `places - 1`, and each entry `[a, b]` in `paths` joins two of them. What is joined by paths, directly or over other crossings, is one island. Nobody can leave his island.',
    'On each island **one guard** is after **one thief**. First the guard chooses a crossing, then the thief chooses his. After that they move in turn, and the guard begins: each walks along one path to the next crossing **or stays** where he is. Both always see each other and make no mistakes. The guard wins as soon as both are at the same crossing. If that never happens, the thief has escaped.',
    'Return the islands on which the guard can always win, in rising order. Name each island by the smallest number among its crossings.',
  ],
  call: {
    name: 'guardedIslands',
    takes: {
      places: { type: 'int', label: 'Number of crossings', min: 1, max: 20000, most: 10 },
      paths: { type: 'int[][]', label: 'Paths', min: 0, max: 19999, least: 0, upTo: 60000, most: 14 },
    },
    gives: 'int[]',
    valid: ({ places, paths }) => (paths.some((p) => p.length !== 2 || p[0] >= places || p[1] >= places || p[0] === p[1]) ? 'Each path joins two different crossings that exist.' : different(paths).length < paths.length ? 'Two crossings are joined by one path at most.' : most(places, paths) > 30 ? 'At most 30 paths meet at a crossing.' : undefined),
  },
  examples: [
    { in: { places: 9, paths: [[1, 2], [2, 4], [4, 6], [6, 1], [1, 4], [6, 8], [0, 3], [3, 5], [5, 7], [7, 0]] }, out: [1], why: 'On the island with 1, 2, 4, 6 and 8 the guard begins at 4, and only 8 is out of his reach. He goes to 6, and the thief is trapped. In the ring 0, 3, 5, 7 the thief always goes to the crossing opposite the guard.' },
    { in: { places: 7, paths: [[0, 4], [4, 6], [6, 0], [2, 5]] }, out: [0, 1, 2, 3], why: 'A ring of three, a single path, and the crossings 1 and 3, each an island of its own. There the thief has to choose the crossing where the guard already stands.' },
    { in: { places: 6, paths: [[0, 1], [1, 3], [3, 4], [4, 5], [5, 0], [2, 0], [2, 1], [2, 3], [2, 4], [2, 5]] }, out: [0], why: 'The outer ring alone would save the thief. But from 2 in the middle the guard reaches every crossing with his first move.' },
  ],
  limits: [
    { is: '1 to 20,000 crossings', so: 'On one large island guard and thief can stand in 400 million ways. They do not fit into the memory, even with one byte for each.' },
    { is: 'Up to 60,000 paths, and no more than thirty meet at one crossing', so: 'To compare what two neighbouring crossings see takes a few steps, and one may do that some hundred thousand times.' },
  ],
  hints: [
    'Think of the last moment before the thief is caught. It is his turn, and wherever he goes or stays, the guard gets there too. What do the two crossings have to do with each other?',
    'Say everything that crossing v sees, v itself as well, is also seen by its neighbour u. Is it ever worth it for the thief to stand on v instead of u? So what changes if v is taken off the map?',
    'Take such crossings away one after the other. The guard wins exactly if one crossing is left in the end. Which crossings have to be looked at again after one is gone?',
  ],
  asks: {
    views: { lake: LAKE },
    *steps({ places, paths }) {
      const draw = lake(places, paths), show = (say, guard, thief, tone = {}, way = []) => ({ say, lake: { ...draw, tone: { ...tone, ...(guard >= 0 ? { now: [guard], bad: [thief] } : {}) }, notes: guard >= 0 ? { [guard]: 'guard', [thief]: 'thief' } : {}, paths: way.length ? { now: way } : {} } })
      yield show('Nine crossings and ten paths make two islands. Each one has its own guard and its own thief.')
      yield show('On this island the guard chooses 4. Everywhere but at 8 he would reach the thief at once, so the thief chooses 8.', 4, 8)
      yield show('The guard goes to 6. The thief may go or stay, but from 8 the only path leads to 6.', 6, 8, {}, [[4, 6]])
      yield show('On the ring the guard may choose what he likes, 0 for example. The thief takes the opposite crossing.', 0, 5)
      yield show('The guard goes to 3, and the thief goes on to 7. That can go on for ever, so this thief escapes.', 3, 7, {}, [[0, 3], [5, 7]])
      yield show('Only the island on the right counts. Its smallest number is 1, so return [1].', -1, -1, { good: [1, 2, 4, 6, 8] })
    },
  },
  hidden: [
    { name: 'A single crossing', in: { places: 1, paths: [] }, breaks: 'Waiting for a path before an island counts. Both have to choose the only crossing, so the thief is caught.', catches: ['Forgets islands without a path'] },
    { name: 'A ring of three', in: { places: 3, paths: [[2, 0], [0, 1], [1, 2]] }, breaks: 'Calling every ring safe for the thief. In a ring of three the guard sees both other crossings.', catches: ['Looks for islands without a ring'] },
    { name: 'A ring of four', in: { places: 4, paths: [[0, 2], [2, 1], [1, 3], [3, 0]] }, breaks: 'Folding 0 onto 1 because both see 2 and 3. They do not see each other, so the thief at 0 may stay there.', catches: ['Folds onto a crossing that is no neighbour'] },
    { name: 'A long chain', in: { places: 7, paths: [[3, 0], [0, 5], [5, 1], [1, 6], [6, 2], [2, 4]] }, breaks: 'Looking for a crossing that sees all others. Here none does, but the thief is driven to an end.', catches: ['Looks for one crossing that sees all', 'Goes over the map only once'] },
    { name: 'A ring around the middle', in: { places: 8, paths: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 1], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7]] }, breaks: 'Taking away only crossings whose neighbours all see each other. Here nobody has that, and still the guard wins from the middle.', catches: ['Folds only where all neighbours see each other'] },
    { name: 'Triangles everywhere', in: { places: 6, paths: [[0, 1], [0, 2], [0, 4], [0, 5], [3, 1], [3, 2], [3, 4], [3, 5], [1, 2], [2, 4], [4, 5], [5, 1]] }, breaks: 'Believing that triangles are enough. Each crossing sees all but one here, and the thief always goes to that one.', catches: ['Folds onto a crossing that is no neighbour'] },
    { name: 'A ring with two tails', in: { places: 9, paths: [[2, 5], [5, 8], [8, 3], [3, 2], [5, 0], [0, 6], [3, 1], [4, 7]] }, breaks: 'Calling an island good because something could be folded. The tails go, but the ring of 2, 5, 8 and 3 stays.', catches: ['Folds onto a crossing that is no neighbour'] },
    { name: 'The last one is not the smallest', in: { places: 5, paths: [[0, 3], [3, 1], [1, 4], [4, 2], [0, 1]] }, breaks: 'Returning the crossing that is left at the end. The island has to be named by its smallest number, and 0 is folded early.', catches: ['Returns the crossing that is left'] },
    {
      name: 'Densest groups', size: 4000,
      make: (r, n) => { const paths = []; let from = 0; for (let g = 0; from + 32 <= n && from < 4000; g++) { const k = g % 2 ? 31 : 32; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (k === 31 || j !== i + 16) paths.push([from + i, from + j]); from += k } return { places: n, paths } },
      breaks: 'Comparing in too many steps where 30 paths meet at each crossing. In every second group each crossing misses just one other, and no thief is caught there.', catches: ['begin-again-after-each-fold: js, python, java', 'Folds onto a crossing that is no neighbour', 'Looks for islands without a ring'], near: ['begin-again-after-each-fold: cpp'],
    },
    { name: 'Many islands, by chance', size: 20000, make: 'random', breaks: 'Beginning the search again at crossing 0 after every fold. The islands that cannot be folded are looked at thousands of times.', catches: ['begin-again-after-each-fold', 'Goes over the map only once'] },
    {
      name: 'A net that nobody can fold', size: 20000,
      make: (r, n) => { const wide = Math.max(1, Math.floor(Math.sqrt(n / 2))), high = Math.floor(n / wide), at = (x, y) => ((y + high) % high) * wide + ((x + wide) % wide); return { places: n, paths: different(upTo(high).flatMap((y) => upTo(wide).flatMap((x) => [[at(x, y), at(x + 1, y)], [at(x, y), at(x, y + 1)], [at(x, y), at(x + 1, y + 1)]]))) } },
      want: () => [], breaks: 'Writing down every position of guard and thief. On one island with 20,000 crossings these are 400 million, and twice that with whose turn it is.', catches: ['every-position-from-the-end'],
    },
    { name: 'One long island', size: 20000, make: 'worst', want: () => [0], breaks: 'Searching from the front after every fold. Only the two ends can be folded, and they have the largest numbers.', catches: ['every-position-from-the-end', 'begin-again-after-each-fold: js, python, java', 'Looks for islands without a ring', 'Looks for one crossing that sees all', 'Goes over the map only once'], near: ['begin-again-after-each-fold: cpp'] },
  ],
  random: (r, n) => {
    const places = n ?? r.int(1, 10), name = r.shuffle(upTo(places)), paths = [], many = Array(places).fill(0)
    const join = (a, b) => { if (many[a] < 30 && many[b] < 30) { paths.push([a, b]); many[a]++; many[b]++ } }
    for (let from = 0; from < places;) {
      const k = Math.min(places - from, r.int(1, n ? 20 : 8)), near = [new Set([0])], wild = r.chance(0.4)
      for (let i = 1; i < k; i++) {
        const u = r.int(Math.max(0, i - 6), i - 1), see = new Set([i, u])
        for (const w of near[u]) if (see.size < 6 && r.chance(0.5)) see.add(w)
        if (wild && r.chance(0.4)) see.add(r.int(Math.max(0, i - 4), i - 1))
        near.push(see)
        for (const w of see) if (w !== i) { near[w].add(i); join(from + w, from + i) }
      }
      from += k
    }
    return { places, paths: r.shuffle(different(paths)).slice(0, n ? 60000 : 14).map(([a, b]) => [name[a], name[b]]) }
  },
  worst: (n) => strip(n, 3),

  approaches: [
    {
      id: 'every-position-from-the-end',
      name: 'Play back from the moment of the catch',
      time: 'O(k · m)', space: 'O(k²)', growth: false,
      cost: 'k is the number of crossings of an island, m its number of paths. Each of the k² pairs of crossings is taken once, with all steps that lead there. 20,000 crossings on one island are 400 million pairs.',
      idea: [
        'A position says where the guard is, where the thief is, and whose turn it is. Begin with what is clear: it is the guard’s turn and the thief is **next to him** or at the same crossing. Then the guard wins.',
        'From there play backwards. Say the guard wins when he stands at g and the thief at t, and it is his turn. Then count that off for every crossing s from which the thief could have come to t. When **all** moves of the thief from s are counted off, he is lost there as well.',
        'Then the guard also wins from every crossing next to g with the thief at s: he goes to g first. The island is his if all pairs are won in the end.',
      ],
      right: 'A pair is called won only for a reason: a move of the guard after which every move of the thief leads to a won pair that was found earlier. So following these moves ends with the catch. If a pair is never called won, the thief has an answer to each move that leads to such a pair again, and he can go on like that for ever. And if the guard wins from one start against every thief, he can walk there from any other.',
      use: 'For islands with some hundred crossings, and as soon as the rules change: two guards, one-way paths, a thief who takes two steps.',
      views: { lake: LAKE, pairs: { type: 'grid', look: 'table', label: 'down: guard, across: thief, in which round' } },
      *steps({ places, paths }) {
        const near = views(places, paths), draw = lake(places, paths), out = []
        for (const all of islandsOf(places, paths)) {
          const island = all.sort((a, b) => a - b), k = island.length, when = upTo(k).map(() => Array(k).fill('')), at = new Map(island.map((v, i) => [v, i]))
          const show = (tone = {}) => ({ rows: when.map((r) => [...r]), top: island.map(String), left: island.map(String), tone }), big = k > 8
          let round = 1, fresh = []
          for (const g of island) for (const t of near[g]) { when[at.get(g)][at.get(t)] = 1; fresh.push([at.get(g), at.get(t)]) }
          const first = { at: 'next', say: `The island with ${sayAll(island.slice(0, 8))}${big ? ' and more' : ''}: if the guard is to move and the thief is next to him or with him, he wins in round 1.`, vars: {}, lake: { ...draw, tone: { now: island } } }
          if (!big) yield { ...first, pairs: show({ now: fresh }) }
          while (fresh.length) {
            round++
            const won = when.map((r) => r.map((x) => x !== '')), lost = []
            for (let g = 0; g < k; g++) for (let s = 0; s < k; s++) if (island[g] !== island[s] && [...near[island[s]]].every((t) => won[g][at.get(t)])) lost.push([g, s])
            fresh = []
            for (const [g, s] of lost) for (const h of near[island[g]]) if (when[at.get(h)][s] === '') { when[at.get(h)][s] = round; fresh.push([at.get(h), s, g]) }
            if (big || !fresh.length) break
            const [h, s, g] = fresh[0]
            yield { at: ['off', 'won'], say: `Round ${round}: thief at ${island[s]}, guard at ${island[h]}. He goes to ${island[g]}, and every move from ${island[s]} ends next to him. ${fresh.length > 1 ? `${fresh.length} pairs like this are new.` : 'No other pair is new.'}`, vars: {}, lake: { ...draw, tone: { now: [island[h]], pair: [island[g]], bad: [island[s]] }, paths: { now: [[island[h], island[g]]] } }, pairs: show({ now: fresh.map(([a, b]) => [a, b]) }) }
          }
          const open = when.flatMap((r, i) => r.flatMap((x, j) => (x === '' ? [[i, j]] : []))), good = !open.length
          if (good) out.push(island[0])
          yield { at: good ? ['all', 'keep'] : 'all', say: good ? `All ${k * k} pairs of this island are won. Keep its smallest number, ${island[0]}.` : `${open.length} pairs stay open, for example guard at ${island[open[0][0]]} and thief at ${island[open[0][1]]}. Here the thief escapes.`, vars: {}, lake: { ...draw, tone: { [good ? 'good' : 'bad']: island } }, pairs: big ? { rows: [['']], top: [''], left: [''] } : show({ bad: open }) }
        }
        yield { at: 'end', say: `Return [${out.join(', ')}].`, vars: {}, lake: { ...draw, tone: { good: islandsOf(places, paths).filter((all) => out.includes(all[0])).flat() } } }
        return out
      },
      code: {
        python: `
def guarded_islands(places, paths):
    near = [[v] for v in range(places)]      # staying is a step too
    for a, b in paths:
        near[a].append(b)
        near[b].append(a)
    seen, number, out = [False] * places, [0] * places, []
    for first in range(places):
        if seen[first]:
            continue
        seen[first], island = True, [first]
        for v in island:                     # the list grows while it is read
            for w in near[v]:
                if not seen[w]:
                    seen[w], number[w] = True, len(island)
                    island.append(w)
        k = len(island)
        won = [[False] * k for _ in range(k)]
        open_moves = [[len(near[t]) for t in island] for _ in range(k)]
        queue = [(number[g], t) for t in range(k) for g in near[island[t]]]   #@ next
        for g, t in queue:
            won[g][t] = True                         #@ next
        for g, t in queue:
            for v in near[island[t]]:
                s = number[v]
                open_moves[g][s] -= 1                #@ off
                if open_moves[g][s] > 0:
                    continue
                for w in near[island[g]]:
                    h = number[w]
                    if not won[h][s]:
                        won[h][s] = True             #@ won
                        queue.append((h, s))
        if len(queue) == k * k:                      #@ all
            out.append(first)                        #@ keep
    return out                                       #@ end
`,
        js: `
function guardedIslands(places, paths) {
  const near = Array.from({ length: places }, (_, v) => [v]);   // staying is a step too
  for (const [a, b] of paths) {
    near[a].push(b);
    near[b].push(a);
  }
  const seen = new Array(places).fill(false), number = new Array(places).fill(0), out = [];
  for (let first = 0; first < places; first++) {
    if (seen[first]) continue;
    const island = [first];
    seen[first] = true;
    for (const v of island) {
      for (const w of near[v]) {
        if (seen[w]) continue;
        seen[w] = true;
        number[w] = island.length;
        island.push(w);
      }
    }
    const k = island.length, queue = [];
    const won = Array.from({ length: k }, () => new Array(k).fill(false));
    const open = Array.from({ length: k }, () => island.map((t) => near[t].length));
    for (let t = 0; t < k; t++) {
      for (const g of near[island[t]]) {
        won[number[g]][t] = true;                    //@ next
        queue.push([number[g], t]);                  //@ next
      }
    }
    for (const [g, t] of queue) {
      for (const v of near[island[t]]) {
        const s = number[v];
        if (--open[g][s] > 0) continue;              //@ off
        for (const w of near[island[g]]) {
          const h = number[w];
          if (won[h][s]) continue;
          won[h][s] = true;                          //@ won
          queue.push([h, s]);
        }
      }
    }
    if (queue.length === k * k) {                    //@ all
      out.push(first);                               //@ keep
    }
  }
  return out;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] guardedIslands(int places, int[][] paths) {
    List<List<Integer>> near = new ArrayList<>();   // staying is a step too
    for (int v = 0; v < places; v++) near.add(new ArrayList<>(List.of(v)));
    for (int[] p : paths) {
      near.get(p[0]).add(p[1]);
      near.get(p[1]).add(p[0]);
    }
    boolean[] seen = new boolean[places];
    int[] number = new int[places];
    List<Integer> out = new ArrayList<>();
    for (int first = 0; first < places; first++) {
      if (seen[first]) continue;
      List<Integer> island = new ArrayList<>(List.of(first));
      seen[first] = true;
      for (int i = 0; i < island.size(); i++) {
        for (int w : near.get(island.get(i))) {
          if (seen[w]) continue;
          seen[w] = true;
          number[w] = island.size();
          island.add(w);
        }
      }
      int k = island.size();
      List<int[]> queue = new ArrayList<>();
      boolean[][] won = new boolean[k][k];
      int[][] open = new int[k][k];
      for (int g = 0; g < k; g++) {
        for (int t = 0; t < k; t++) open[g][t] = near.get(island.get(t)).size();
      }
      for (int t = 0; t < k; t++) {
        for (int g : near.get(island.get(t))) {
          won[number[g]][t] = true;                  //@ next
          queue.add(new int[] {number[g], t});       //@ next
        }
      }
      for (int i = 0; i < queue.size(); i++) {
        int g = queue.get(i)[0], t = queue.get(i)[1];
        for (int v : near.get(island.get(t))) {
          int s = number[v];
          if (--open[g][s] > 0) continue;            //@ off
          for (int w : near.get(island.get(g))) {
            int h = number[w];
            if (won[h][s]) continue;
            won[h][s] = true;                        //@ won
            queue.add(new int[] {h, s});
          }
        }
      }
      if (queue.size() == k * k) {                   //@ all
        out.add(first);                              //@ keep
      }
    }
    return out.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> guardedIslands(int places, const vector<vector<int>>& paths) {
  vector<vector<int>> near(places);   // staying is a step too
  for (int v = 0; v < places; v++) near[v].push_back(v);
  for (const auto& p : paths) {
    near[p[0]].push_back(p[1]);
    near[p[1]].push_back(p[0]);
  }
  vector<bool> seen(places, false);
  vector<int> number(places, 0), out;
  for (int first = 0; first < places; first++) {
    if (seen[first]) continue;
    vector<int> island{first};
    seen[first] = true;
    for (size_t i = 0; i < island.size(); i++) {
      for (int w : near[island[i]]) {
        if (seen[w]) continue;
        seen[w] = true;
        number[w] = (int)island.size();
        island.push_back(w);
      }
    }
    const int k = (int)island.size();
    vector<pair<int, int>> queue;
    vector<vector<char>> won(k, vector<char>(k, false));
    vector<vector<int>> open(k, vector<int>(k));
    for (int g = 0; g < k; g++) {
      for (int t = 0; t < k; t++) open[g][t] = (int)near[island[t]].size();
    }
    for (int t = 0; t < k; t++) {
      for (int g : near[island[t]]) {
        won[number[g]][t] = true;                    //@ next
        queue.push_back({number[g], t});             //@ next
      }
    }
    for (size_t i = 0; i < queue.size(); i++) {
      const auto [g, t] = queue[i];
      for (int v : near[island[t]]) {
        const int s = number[v];
        if (--open[g][s] > 0) continue;              //@ off
        for (int w : near[island[g]]) {
          const int h = number[w];
          if (won[h][s]) continue;
          won[h][s] = true;                          //@ won
          queue.push_back({h, s});
        }
      }
    }
    if ((long long)queue.size() == (long long)k * k) {   //@ all
      out.push_back(first);                          //@ keep
    }
  }
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'begin-again-after-each-fold',
      name: 'Fold one crossing, then begin again at the front',
      time: 'O(n² · d²)', space: 'O(n + m)', growth: false,
      cost: 'n is the number of crossings, m the number of paths, d the most paths at one crossing. Up to n folds, and for each of them up to n crossings are looked at again. With 20,000 that makes 200 million looks.',
      idea: [
        'Say a crossing v has a neighbour u that **sees everything v sees**: v itself and all its neighbours. Then the thief gains nothing at v. Whatever he can do from there, he could do from u as well. So v can be taken off the map. Think of it as folding v onto u.',
        'The smaller map may have new crossings of this kind, because some now see less. So look again from the beginning, fold the next one, and go on until none can be folded.',
        'If a single crossing is left of an island, the guard wins there. If more are left, every crossing sees something that its neighbours do not see, and the thief escapes.',
      ],
      right: [
        'Folding v onto u does not change who wins. If the guard wins without v, he plays there and treats a thief at v as if he stood at u. All steps of this shadow are paths, because u sees all that v sees. Once the guard stands on the shadow, he is next to the real thief, and the next move ends it. If the thief escapes without v, he never uses v and treats a guard at v as a guard at u, who threatens even more.',
        'If nothing can be folded and there are two crossings or more, no guard at u reaches all that the thief at v can choose. So the thief always has a crossing that the guard cannot reach with the next move, at the start as well. The order of the folds does not matter, as none of them changes the winner.',
      ],
      use: 'For some thousand crossings, and to fold a map on paper.',
      views: { lake: LAKE },
      *steps({ places, paths }) {
        const near = views(places, paths), draw = lake(places, paths), gone = new Set(), name = new Map(islandsOf(places, paths).flatMap((all) => all.map((v) => [v, all[0]])))
        yield { at: 'begin', say: 'Look for a crossing with a neighbour that sees everything it sees, the crossing itself included. Begin with the smallest number.', vars: {}, lake: { ...draw } }
        for (;;) {
          const v = upTo(places).find((x) => !gone.has(x) && foldOnto(near, x) !== undefined)
          if (v === undefined) break
          const u = foldOnto(near, v), sees = [...near[v]].filter((w) => w !== v && w !== u).sort((a, b) => a - b), before = without(draw, gone)
          yield { at: 'fold', say: `${sees.length ? `${v} sees ${sayAll([u, ...sees].sort((a, b) => a - b))}, and ${u} sees ${sayAll([v, ...sees])} as well` : `${v} sees only ${u} now, and ${u} sees ${v} too`}. So fold ${v} onto ${u}, and begin again.`, vars: { v }, lake: { ...before, tone: { gone: [...gone], now: [v], good: [u], pair: sees }, paths: { now: [[v, u]] } } }
          gone.add(v)
          for (const w of near[v]) if (w !== v) near[w].delete(v)
        }
        const left = upTo(places).filter((v) => !gone.has(v)), good = left.filter((v) => near[v].size === 1), out = good.map((v) => name.get(v)).sort((a, b) => a - b)
        yield { at: 'end', say: `Nothing can be folded any more. ${good.length ? `${sayAll(good)} ${good.length === 1 ? 'is the last one of its island' : 'are the last ones of their islands'}. ` : ''}${left.length > good.length ? `${sayAll(left.filter((v) => !good.includes(v)))} hold each other. ` : ''}Return [${out.join(', ')}].`, vars: {}, lake: { ...without(draw, gone), tone: { gone: [...gone], good, bad: left.filter((v) => !good.includes(v)) } } }
        return out
      },
      code: {
        python: `
def guarded_islands(places, paths):
    near = [{v} for v in range(places)]      # what a crossing sees, itself too
    for a, b in paths:
        near[a].add(b)
        near[b].add(a)
    island = [-1] * places
    for first in range(places):
        if island[first] < 0:
            island[first], todo = first, [first]
            for v in todo:
                for w in near[v]:
                    if island[w] < 0:
                        island[w] = first
                        todo.append(w)
    gone = [False] * places
    v = 0                                            #@ begin
    while v < places:
        u = -1
        if not gone[v]:
            u = next((u for u in near[v] if u != v and near[v] <= near[u]), -1)
        if u < 0:
            v += 1
            continue
        gone[v] = True                               #@ fold
        near[v].remove(v)
        for w in near[v]:
            near[w].remove(v)
        v = 0                                        #@ fold
    last = [v for v in range(places) if not gone[v] and len(near[v]) == 1]
    return sorted(island[v] for v in last)           #@ end
`,
        js: `
function guardedIslands(places, paths) {
  const near = Array.from({ length: places }, (_, v) => new Set([v]));   // itself too
  for (const [a, b] of paths) {
    near[a].add(b);
    near[b].add(a);
  }
  const island = new Array(places).fill(-1);
  for (let first = 0; first < places; first++) {
    if (island[first] >= 0) continue;
    island[first] = first;
    const todo = [first];
    for (const v of todo) {
      for (const w of near[v]) if (island[w] < 0) { island[w] = first; todo.push(w); }
    }
  }
  const sees = (u, v) => {   // does u see everything that v sees?
    for (const w of near[v]) if (!near[u].has(w)) return false;
    return true;
  };
  const gone = new Array(places).fill(false);
  let v = 0;                                         //@ begin
  while (v < places) {
    let onto = -1;
    if (!gone[v]) for (const u of near[v]) if (u !== v && sees(u, v)) { onto = u; break; }
    if (onto < 0) { v++; continue; }
    gone[v] = true;                                  //@ fold
    for (const w of near[v]) if (w !== v) near[w].delete(v);
    v = 0;                                           //@ fold
  }
  const out = [];
  for (let x = 0; x < places; x++) if (!gone[x] && near[x].size === 1) out.push(island[x]);
  return out.sort((a, b) => a - b);                  //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {
  static int[] guardedIslands(int places, int[][] paths) {
    List<Set<Integer>> near = new ArrayList<>();   // what a crossing sees, itself too
    for (int v = 0; v < places; v++) near.add(new HashSet<>(Set.of(v)));
    for (int[] p : paths) {
      near.get(p[0]).add(p[1]);
      near.get(p[1]).add(p[0]);
    }
    int[] island = new int[places];
    Arrays.fill(island, -1);
    for (int first = 0; first < places; first++) {
      if (island[first] >= 0) continue;
      island[first] = first;
      List<Integer> todo = new ArrayList<>(List.of(first));
      for (int i = 0; i < todo.size(); i++) {
        for (int w : near.get(todo.get(i))) {
          if (island[w] < 0) { island[w] = first; todo.add(w); }
        }
      }
    }
    boolean[] gone = new boolean[places];
    int v = 0;                                       //@ begin
    while (v < places) {
      int onto = -1;
      if (!gone[v]) {
        for (int u : near.get(v)) {
          if (u != v && near.get(u).containsAll(near.get(v))) { onto = u; break; }
        }
      }
      if (onto < 0) { v++; continue; }
      gone[v] = true;                                //@ fold
      for (int w : near.get(v)) if (w != v) near.get(w).remove(v);
      v = 0;                                         //@ fold
    }
    List<Integer> out = new ArrayList<>();
    for (int x = 0; x < places; x++) {
      if (!gone[x] && near.get(x).size() == 1) out.add(island[x]);
    }
    return out.stream().mapToInt(x -> x).sorted().toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> guardedIslands(int places, const vector<vector<int>>& paths) {
  vector<vector<int>> near(places);   // what a crossing sees, itself too
  for (int v = 0; v < places; v++) near[v].push_back(v);
  for (const auto& p : paths) {
    near[p[0]].push_back(p[1]);
    near[p[1]].push_back(p[0]);
  }
  for (auto& all : near) sort(all.begin(), all.end());
  vector<int> island(places, -1);
  for (int first = 0; first < places; first++) {
    if (island[first] >= 0) continue;
    island[first] = first;
    vector<int> todo{first};
    for (size_t i = 0; i < todo.size(); i++) {
      for (int w : near[todo[i]]) {
        if (island[w] < 0) { island[w] = first; todo.push_back(w); }
      }
    }
  }
  const auto sees = [&](int u, int v) {   // does u see everything that v sees?
    return includes(near[u].begin(), near[u].end(), near[v].begin(), near[v].end());
  };
  vector<bool> gone(places, false);
  int v = 0;                                         //@ begin
  while (v < places) {
    int onto = -1;
    if (!gone[v]) for (int u : near[v]) if (u != v && sees(u, v)) { onto = u; break; }
    if (onto < 0) { v++; continue; }
    gone[v] = true;                                  //@ fold
    for (int w : near[v]) {
      if (w != v) near[w].erase(lower_bound(near[w].begin(), near[w].end(), v));
    }
    v = 0;                                           //@ fold
  }
  vector<int> out;
  for (int x = 0; x < places; x++) {
    if (!gone[x] && near[x].size() == 1) out.push_back(island[x]);
  }
  sort(out.begin(), out.end());
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'wake-the-neighbours',
      name: 'Fold, and look again only at the neighbours',
      time: 'O(m · d²)', space: 'O(n + m)', growth: false,
      cost: 'm is the number of paths, d the most paths at one crossing. Each crossing is looked at once, and once more for each neighbour that goes: at most n + 2m looks, here 140,000.',
      idea: [
        'The folding stays the same: a crossing goes if a neighbour sees everything it sees. What costs time is only the search for the next one.',
        'When can a crossing that could not be folded before be folded now? Only when **it sees less** than before, and that happens only if one of its own neighbours has gone. That a neighbour sees less never helps.',
        'So put all crossings into a queue once. Take them out one after the other, and when one is folded, put its neighbours into the queue again. When the queue is empty, nothing can be folded any more.',
      ],
      right: 'At any time a crossing that could be folded stands in the queue: at the start all do, and when it becomes possible later, a neighbour has just gone and has put it there. So an empty queue means that the map is folded as far as it goes. An island stays in one piece, because all neighbours of a folded crossing are joined through u. So a last crossing that sees only itself is alone on its island.',
      use: 'For large maps. The pattern “only what has lost something is looked at again” also serves for peeling off layers and for rules that set each other free.',
      views: { lake: LAKE, queue: { type: 'queue', label: 'next ones to look at' } },
      *steps({ places, paths }) {
        const near = views(places, paths), draw = lake(places, paths), gone = new Set(), name = new Map(islandsOf(places, paths).flatMap((all) => all.map((v) => [v, all[0]])))
        const todo = upTo(places), show = (i) => ({ cells: todo.slice(i, i + 7) })
        let stuck = []
        yield { at: 'all', say: 'Each crossing has to be looked at once. So all of them stand in the queue.', vars: {}, lake: { ...draw }, queue: show(0) }
        const held = (i) => ({ at: 'look', say: `${sayAll(stuck)} cannot be folded now: ${stuck.length === 1 ? 'each of its neighbours misses' : 'the neighbours of each of them miss'} something it sees.`, vars: {}, lake: { ...without(draw, gone), tone: { gone: [...gone], bad: stuck } }, queue: show(i) })
        for (let i = 0; i < todo.length; i++) {
          const v = todo[i]
          if (gone.has(v)) continue
          const u = foldOnto(near, v)
          if (u === undefined) { if (near[v].size > 1 && !stuck.includes(v)) stuck.push(v); continue }
          if (stuck.length) { yield held(i); stuck = [] }
          const before = without(draw, gone), others = [...near[v]].filter((w) => w !== v).sort((a, b) => a - b)
          gone.add(v)
          for (const w of others) { near[w].delete(v); todo.push(w) }
          yield { at: ['look', 'fold', 'wake'], say: `${v} sees ${sayAll(others)}, and ${u} sees all that and ${v} too. Fold ${v} onto ${u}. ${others.length === 1 ? `${u} sees less now and goes` : `${sayAll(others)} see less now and go`} into the queue again.`, vars: {}, lake: { ...before, tone: { gone: [...gone].filter((x) => x !== v), now: [v], good: [u], pair: others.filter((w) => w !== u) }, paths: { now: [[v, u]] } }, queue: show(i + 1) }
        }
        if (stuck.length) yield held(todo.length)
        const left = upTo(places).filter((v) => !gone.has(v)), good = left.filter((v) => near[v].size === 1), out = good.map((v) => name.get(v)).sort((a, b) => a - b)
        yield { at: 'end', say: `The queue is empty. ${good.length ? `${sayAll(good)} ${good.length === 1 ? 'sees only itself, so its island is' : 'see only themselves, so their islands are'} folded to one point. ` : 'No island is folded to one point. '}Return [${out.join(', ')}].`, vars: {}, lake: { ...without(draw, gone), tone: { gone: [...gone], good, bad: left.filter((v) => !good.includes(v)) } }, queue: { cells: [] } }
        return out
      },
      code: {
        python: `
def guarded_islands(places, paths):
    near = [{v} for v in range(places)]      # what a crossing sees, itself too
    for a, b in paths:
        near[a].add(b)
        near[b].add(a)
    island = [-1] * places
    for first in range(places):
        if island[first] < 0:
            island[first], todo = first, [first]
            for v in todo:
                for w in near[v]:
                    if island[w] < 0:
                        island[w] = first
                        todo.append(w)
    gone = [False] * places
    queue = list(range(places))                      #@ all
    for v in queue:                          # the queue grows while it is read
        if gone[v] or not any(u != v and near[v] <= near[u] for u in near[v]):   #@ look
            continue
        gone[v] = True                               #@ fold
        near[v].remove(v)
        for w in near[v]:
            near[w].remove(v)
            queue.append(w)                          #@ wake
    last = [v for v in range(places) if not gone[v] and len(near[v]) == 1]
    return sorted(island[v] for v in last)           #@ end
`,
        js: `
function guardedIslands(places, paths) {
  const near = Array.from({ length: places }, (_, v) => new Set([v]));   // itself too
  for (const [a, b] of paths) {
    near[a].add(b);
    near[b].add(a);
  }
  const island = new Array(places).fill(-1);
  for (let first = 0; first < places; first++) {
    if (island[first] >= 0) continue;
    island[first] = first;
    const todo = [first];
    for (const v of todo) {
      for (const w of near[v]) if (island[w] < 0) { island[w] = first; todo.push(w); }
    }
  }
  const sees = (u, v) => {   // does u see everything that v sees?
    for (const w of near[v]) if (!near[u].has(w)) return false;
    return true;
  };
  const canFold = (v) => {
    for (const u of near[v]) if (u !== v && sees(u, v)) return true;
    return false;
  };
  const gone = new Array(places).fill(false);
  const queue = [...gone.keys()];                    //@ all
  for (const v of queue) {   // the queue grows while it is read
    if (gone[v] || !canFold(v)) continue;            //@ look
    gone[v] = true;                                  //@ fold
    for (const w of near[v]) {
      if (w === v) continue;
      near[w].delete(v);
      queue.push(w);                                 //@ wake
    }
  }
  const out = [];
  for (let v = 0; v < places; v++) if (!gone[v] && near[v].size === 1) out.push(island[v]);
  return out.sort((a, b) => a - b);                  //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {
  static boolean canFold(List<Set<Integer>> near, int v) {
    for (int u : near.get(v)) {
      if (u != v && near.get(u).containsAll(near.get(v))) return true;
    }
    return false;
  }

  static int[] guardedIslands(int places, int[][] paths) {
    List<Set<Integer>> near = new ArrayList<>();   // what a crossing sees, itself too
    for (int v = 0; v < places; v++) near.add(new HashSet<>(Set.of(v)));
    for (int[] p : paths) {
      near.get(p[0]).add(p[1]);
      near.get(p[1]).add(p[0]);
    }
    int[] island = new int[places];
    Arrays.fill(island, -1);
    for (int first = 0; first < places; first++) {
      if (island[first] >= 0) continue;
      island[first] = first;
      List<Integer> todo = new ArrayList<>(List.of(first));
      for (int i = 0; i < todo.size(); i++) {
        for (int w : near.get(todo.get(i))) {
          if (island[w] < 0) { island[w] = first; todo.add(w); }
        }
      }
    }
    boolean[] gone = new boolean[places];
    List<Integer> queue = new ArrayList<>();
    for (int v = 0; v < places; v++) queue.add(v);   //@ all
    for (int i = 0; i < queue.size(); i++) {
      int v = queue.get(i);
      if (gone[v] || !canFold(near, v)) continue;    //@ look
      gone[v] = true;                                //@ fold
      for (int w : near.get(v)) {
        if (w == v) continue;
        near.get(w).remove(v);
        queue.add(w);                                //@ wake
      }
    }
    List<Integer> out = new ArrayList<>();
    for (int v = 0; v < places; v++) {
      if (!gone[v] && near.get(v).size() == 1) out.add(island[v]);
    }
    return out.stream().mapToInt(x -> x).sorted().toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canFold(const vector<vector<int>>& near, int v) {
  const auto& mine = near[v];
  for (int u : mine) {
    const auto& his = near[u];
    if (u != v && includes(his.begin(), his.end(), mine.begin(), mine.end())) return true;
  }
  return false;
}

vector<int> guardedIslands(int places, const vector<vector<int>>& paths) {
  vector<vector<int>> near(places);   // what a crossing sees, itself too
  for (int v = 0; v < places; v++) near[v].push_back(v);
  for (const auto& p : paths) {
    near[p[0]].push_back(p[1]);
    near[p[1]].push_back(p[0]);
  }
  for (auto& all : near) sort(all.begin(), all.end());
  vector<int> island(places, -1);
  for (int first = 0; first < places; first++) {
    if (island[first] >= 0) continue;
    island[first] = first;
    vector<int> todo{first};
    for (size_t i = 0; i < todo.size(); i++) {
      for (int w : near[todo[i]]) {
        if (island[w] < 0) { island[w] = first; todo.push_back(w); }
      }
    }
  }
  vector<bool> gone(places, false);
  vector<int> queue(places);
  for (int v = 0; v < places; v++) queue[v] = v;     //@ all
  for (size_t i = 0; i < queue.size(); i++) {
    const int v = queue[i];
    if (gone[v] || !canFold(near, v)) continue;      //@ look
    gone[v] = true;                                  //@ fold
    for (int w : near[v]) {
      if (w == v) continue;
      near[w].erase(lower_bound(near[w].begin(), near[w].end(), v));
      queue.push_back(w);                            //@ wake
    }
  }
  vector<int> out;
  for (int v = 0; v < places; v++) {
    if (!gone[v] && near[v].size() == 1) out.push_back(island[v]);
  }
  sort(out.begin(), out.end());
  return out;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Looks for islands without a ring', '', 'const good = (all) => all.reduce((s, v) => s + near[v].size - 1, 0) === 2 * (all.length - 1);'],
    ['Looks for one crossing that sees all', '', 'const good = (all) => all.some((v) => near[v].size === all.length);'],
    ['Forgets islands without a path', 'true', 'const good = (all) => all.length > 1 && all.some((v) => !gone[v] && near[v].size === 1);', 'queue.push(w);', '[...near[v]].some((u) => u !== v && [...near[v]].every((w) => near[u].has(w)))'],
    ['Folds onto a crossing that is no neighbour', 'true', 'const good = (all) => all.some((v) => !gone[v] && near[v].size === 1);', 'queue.push(w);', '[...near[v]].some((x) => [...near[x]].some((u) => u !== v && [...near[v]].every((w) => w === v || near[u].has(w))))'],
    ['Folds only where all neighbours see each other', 'true', 'const good = (all) => all.some((v) => !gone[v] && near[v].size === 1);', 'queue.push(w);', 'near[v].size > 1 && [...near[v]].every((u) => [...near[v]].every((w) => near[u].has(w)))'],
    ['Goes over the map only once', 'true', 'const good = (all) => all.some((v) => !gone[v] && near[v].size === 1);', '', '[...near[v]].some((u) => u !== v && [...near[v]].every((w) => near[u].has(w)))'],
    ['Returns the crossing that is left', 'true', 'const good = (all) => all.some((v) => !gone[v] && near[v].size === 1);', 'queue.push(w);', '[...near[v]].some((u) => u !== v && [...near[v]].every((w) => near[u].has(w)))', 'all.find((v) => !gone[v])'],
  ].map(([name, fold, good, wake = '', test = 'false', out = 'all[0]']) => ({
    name,
    js: `
function guardedIslands(places, paths) {
  const near = Array.from({ length: places }, (_, v) => new Set([v]));
  for (const [a, b] of paths) { near[a].add(b); near[b].add(a); }
  const seen = new Set(), islands = [];
  for (let first = 0; first < places; first++) {
    if (seen.has(first)) continue;
    const all = [first];
    seen.add(first);
    for (const v of all) for (const w of near[v]) if (!seen.has(w)) { seen.add(w); all.push(w); }
    islands.push(all);
  }
  const gone = new Array(places).fill(false);${fold ? `
  const queue = [...gone.keys()];
  for (const v of queue) {
    if (gone[v] || !(${test})) continue;
    gone[v] = true;
    for (const w of near[v]) if (w !== v) { near[w].delete(v); ${wake} }
  }` : ''}
  ${good}
  return islands.filter(good).map((all) => ${out}).sort((a, b) => a - b);
}
`,
  })),
  mistakes: [
    { title: 'Thinking that every ring saves the thief', text: 'Only a ring with room does. In a ring of three the guard is next to every crossing, and a longer ring does not help if the guard has shortcuts through the middle.', wrong: 'Looks for islands without a ring', shows: { places: 4, paths: [[0, 1], [1, 3], [3, 0], [3, 2]] } },
    { title: 'Forgetting that the thief may stay', text: 'Two opposite crossings of a ring of four have the same neighbours. But they do not see each other. If the guard stands on one of them, the thief on the other stays where he is, and nothing has been gained.', wrong: 'Folds onto a crossing that is no neighbour', shows: { places: 5, paths: [[0, 1], [1, 4], [4, 3], [3, 0], [3, 2]] } },
    { title: 'Asking too much for a fold', text: 'The neighbours of v need not see each other. One single neighbour has to see them all. In a ring around a middle crossing that is the middle one.', wrong: 'Folds only where all neighbours see each other', shows: { places: 5, paths: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3]] } },
    { title: 'Looking at each crossing only once', text: 'A crossing that cannot be folded now may become free later, when one of its neighbours has gone. Chains are folded from their ends, one crossing after the other.', wrong: 'Goes over the map only once', shows: { places: 4, paths: [[1, 0], [0, 2], [2, 3]] } },
    { title: 'Naming the island by what is left', text: 'Which crossing stays until the end depends on the order of the folds. The task asks for the smallest number of the whole island, so note it before you fold.', wrong: 'Returns the crossing that is left', shows: { places: 2, paths: [[0, 1]] } },
  ],
  questions: [
    { q: 'How does the guard play when he can win?', a: 'He thinks of the folded maps in reverse. On the last map, a single point, he stands on the shadow of the thief. Each time a fold is opened again, the shadow moves by one step at most, and he follows it. So he stays on the shadow, map after map, until the shadow is the thief himself.' },
    { q: 'What if the guard had to move in every turn?', a: 'Then other maps win. On a single path of two crossings both would change places for ever if the thief has to move as well. With the rule that staying is allowed, such cases do not come up.' },
    { q: 'Do two guards always win?', a: 'No. Two guards are enough for every ring, but there are maps that need more. On an island that can be drawn without crossing lines three are always enough. For a fixed number of guards the positions can be played back from the end, only there are many more of them.' },
    { q: 'How many rounds does the guard need?', a: 'After a good start never more than about the number of crossings. On a chain he goes from the middle to one end, which takes half of its length.' },
    { q: 'Does it matter who chooses first?', a: 'Yes. If the thief had to choose first, the guard would take the same crossing. As the guard chooses first, the thief can always begin out of his reach on a map that cannot be folded.' },
  ],
  related: ['game-that-may-go-on-forever', 'token-on-a-network-of-arrows', 'largest-group-of-friends', 'nobody-may-come-back'],
}
