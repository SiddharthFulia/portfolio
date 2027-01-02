const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const berries = (k) => (k === 1 ? '1 berry' : `${k} berries`)
const names = (field) => ({ top: upTo(field[0].length), left: upTo(field.length) })
const place = ([r, c]) => `row ${r}, column ${c}`
// Every cell once, and every arrow once, of several ways
const once = (list) => [...new Map(list.map((x) => [JSON.stringify(x), x])).values()]
const arrowsOf = (ways) => once(ways.flatMap((w) => w.slice(1).map((q, i) => [w[i], q])))
const FIELD = { type: 'grid', label: 'berries on each bush' }

// The cheapest flow, as in the code, that also tells how each picker was sent
function sendAll(field, pickers) {
  const rows = field.length, cols = field[0].length, count = 2 * rows * cols
  const to = [], room = [], price = [], out = upTo(count).map(() => [])
  const door = (a, b, size, cost) => { out[a].push(to.length); to.push(b); room.push(size); price.push(cost); out[b].push(to.length); to.push(a); room.push(0); price.push(-cost) }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const here = 2 * (r * cols + c)
    door(here, here + 1, 1, -field[r][c])
    door(here, here + 1, pickers, 0)
    if (r + 1 < rows) door(here + 1, here + 2 * cols, pickers, 0)
    if (c + 1 < cols) door(here + 1, here + 2, pickers, 0)
  }
  const cell = (v) => [Math.floor((v >> 1) / cols), (v >> 1) % cols], rounds = []
  for (let k = 0; k < pickers; k++) {
    const far = Array(count).fill(Infinity), came = Array(count).fill(-1)
    far[0] = 0
    for (let again = true; again;) {
      again = false
      for (let v = 0; v < count; v++) for (const e of out[v]) if (room[e] > 0 && far[v] + price[e] < far[to[e]]) { far[to[e]] = far[v] + price[e]; came[to[e]] = e; again = true }
    }
    const nodes = [count - 1], back = []
    for (let v = count - 1; v > 0; v = to[came[v] ^ 1]) { const e = came[v], u = to[e ^ 1]; if (e % 2 && u >> 1 !== v >> 1) back.push([cell(u), cell(v)]); nodes.push(u); room[e]--; room[e ^ 1]++ }
    const walk = nodes.reverse().map(cell).filter((q, i, all) => !i || q.join() !== all[i - 1].join())
    const left = new Map(), ways = []
    to.forEach((t, e) => { if (e % 2 === 0 && to[e ^ 1] >> 1 !== t >> 1) left.set([to[e ^ 1] >> 1, t >> 1].join(), room[e ^ 1]) })
    for (let w = 0; w <= k; w++) {
      const way = [0]
      while (way.at(-1) < rows * cols - 1) { const a = way.at(-1), b = [a + cols, a + 1].find((x) => left.get([a, x].join()) > 0); left.set([a, b].join(), left.get([a, b].join()) - 1); way.push(b) }
      ways.push(way.map((x) => cell(2 * x)))
    }
    rounds.push({ gain: -far[count - 1] || 0, walk, back: back.reverse(), ways })
  }
  return rounds
}

export default {
  rank: 17029,
  title: 'Many pickers in a blueberry field',
  known: ['minimum cost flow', 'successive shortest paths with potentials'],
  also: ['k paths with the largest sum in a grid', 'cherry pickup with k walkers'],
  level: 'very hard',
  sections: ['dp-grids', 'matrices'],
  parts: { 'advanced-graphs': 'flow-and-cut', 'dp-grids': 'two-at-once', matrices: 'paths-and-distances' },
  tags: ['flow', 'shortest path', 'matrix', 'graph', 'dynamic programming'],
  topics: ['graphs', 'heaps'],
  about: 'Up to ten people walk through a field of berries, from one corner to the other. Each bush can be picked once. How much can they bring home?',

  task: [
    'Blueberry bushes stand in rows and columns. On the bush in row `r` and column `c` there are `field[r][c]` ripe berries. Now `pickers` people walk through the field. All come in at the upper left bush and leave at the lower right one, and from each bush they only go on **to the right or down**.',
    'Whoever comes to a bush first picks all its berries, also on the first and on the last bush. Later ones may pass there too, but they find nothing more.',
    'Return the most berries that all of them together can bring home.',
  ],
  call: {
    name: 'mostBerries',
    takes: {
      field: { type: 'int[][]', label: 'Berries on each bush', min: 0, max: 1000, least: 1, upTo: 50, most: 4 },
      pickers: { type: 'int', label: 'Pickers', min: 1, max: 10, most: 4 },
    },
    gives: 'int',
    valid({ field }) {
      if (!field[0].length || field.some((row) => row.length !== field[0].length)) return 'All rows of the field need the same number of bushes, at least one.'
      if (field[0].length > 50) return 'At most 50 bushes in a row, please.'
    },
  },
  examples: [
    { in: { field: [[9, 1, 0, 1], [6, 6, 9, 0], [5, 7, 0, 0], [4, 0, 0, 0]], pickers: 3 }, out: 47, why: 'One finds 9 + 1 + 6 + 9 = 25, one 6 + 5 + 7 = 18 and one the 4. If the first one took the best way of all, with 9 + 6 + 6 + 9 = 30, only 16 would be left for the others.' },
    { in: { field: [[2, 5, 1]], pickers: 3 }, out: 8, why: 'There is only one way. The first one picks all 2 + 5 + 1 berries, and the other two find nothing.' },
    { in: { field: [[3, 1], [7, 0], [2, 4]], pickers: 4 }, out: 17, why: 'Four pickers are more than enough for this small field. All berries come home.' },
  ],
  limits: [
    { is: '1 to 50 rows, 1 to 50 bushes in each', so: 'That is at most 2,500 bushes. A single picker already has more than 10 to the power of 28 ways to choose from.' },
    { is: '1 to 10 pickers', so: 'Two at once still fit into a table. On the long diagonals ten can stand in more than 60 billion ways.' },
    { is: '0 to 1,000 berries on a bush', so: 'The sum is at most 2.5 million and fits into 32 bits.' },
  ],
  hints: [
    'If each picker takes the best way that is left, the first one may cut the field in two for the others. What would you have to be able to change later?',
    'Think of each bush as two doors side by side. Only one person fits through the first, and behind it are the berries. Any number fit through the second, and nothing is there.',
    'Send the pickers one by one on the way that brings the most **more**. Such a way may go backwards along a way in use: then the earlier picker turns off there, and the berries behind that door are given back.',
  ],
  asks: {
    views: { field: FIELD },
    *steps({ field }) {
      const draw = (say, ways = [], tone = {}) => ({ say, field: { rows: field, ...names(field), tone, arrows: arrowsOf(ways) } })
      const one = [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3]], other = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [3, 3]]
      yield draw('Three pickers come in at the upper left and leave at the lower right. The numbers are the berries on the bushes.', [], { now: [[0, 0], [3, 3]] })
      yield draw('This is one way. It brings 9 + 6 + 6 + 9 = 30 berries, and no single way brings more.', [one], { good: one })
      yield draw('Only to the right and down. Nobody goes back up or to the left.', [[[1, 1], [0, 1]], [[1, 1], [1, 0]]], { bad: [[0, 1], [1, 0]], now: [[1, 1]] })
      yield draw('A second picker may pass the 9 and the 6 as well, but both bushes are empty by then. He finds 5 + 7 = 12.', [one, other], { good: one, pair: other.filter((q) => !one.some((w) => w.join() === q.join())), gone: [[0, 0], [1, 0]] })
      yield draw('With a third one for the 4 that makes 46. But there is a better plan with 47 berries, and this number is asked for.', [[[0, 0], [1, 0], [2, 0], [3, 0]]], { now: [[3, 0]] })
    },
  },
  hidden: [
    { name: 'A single bush', in: { field: [[6]], pickers: 10 }, breaks: 'Counting for each picker alone. All ten come to the same bush, and its 6 berries are there once.', catches: ['Lets everybody pick the same bushes', 'Leaves out the first bush'] },
    { name: 'One picker alone', in: { field: [[1, 0, 3], [2, 9, 1], [0, 4, 0], [7, 0, 2]], pickers: 1 }, breaks: 'Taking the best bush of each diagonal. From the 9 you can go on to the 4, but not to the 7.', catches: ['Takes the best bushes of each diagonal'] },
    { name: 'The second door is the only one', in: { field: [[0, 2], [6, 6]], pickers: 1 }, breaks: 'Finishing off the bush with the shortest way so far. With lengths below 0 a longer way may become the shorter one later.', catches: ['Dijkstra straight on the negative lengths'] },
    { name: 'The first one spoils it', in: { field: [[0, 3, 2], [1, 7, 3]], pickers: 2 }, breaks: 'Sending the first one on his best way for good. He takes 3, 7 and 3, and then nobody gets both the 1 and the 2.', catches: ['Sends one after the other and changes nothing'] },
    { name: 'Three through one bush', in: { field: [[0, 1, 2], [1, 6, 0], [3, 0, 0]], pickers: 3 }, breaks: 'Allowing only one person per bush. Here a third one is needed, and there are only two bushes beside the first.', catches: ['Nobody may pass where somebody was'] },
    { name: 'The whole square', in: { field: [[0, 0, 5], [9, 7, 0], [8, 7, 3]], pickers: 3 }, breaks: 'Allowing only one person per bush. With passing, three pickers empty the whole field.', catches: ['Nobody may pass where somebody was'] },
    { name: 'Nothing to pick', in: { field: [[0, 0, 0], [0, 0, 0]], pickers: 2 }, breaks: 'Code that takes 0 for "never been here". All ways bring nothing, and the answer is 0.' },
    { name: 'Two good halves', in: { field: [[6, 0, 3, 1], [9, 0, 9, 0], [0, 0, 6, 0], [0, 4, 0, 0]], pickers: 2 }, breaks: 'Taking the best of each diagonal, and sending the first one for good. Two people get 37, neither 36 nor 38.', catches: ['Sends one after the other and changes nothing', 'Takes the best bushes of each diagonal'] },
    { name: 'Middle size, three pickers', size: 20, make: (r, n) => ({ field: r.list(n, () => r.ints(n, 0, 99)), pickers: 3 }), breaks: 'Sending one after the other. On a field of this size some bush is nearly always better left to somebody else.', catches: ['Sends one after the other and changes nothing'] },
    { name: 'Largest field, four pickers', size: 50, make: (r, n) => ({ field: r.list(n, () => r.ints(n, 0, 1000)), pickers: 4 }), breaks: 'Keeping a table of all ways to stand. On the long diagonals there are 292,825 of them, and 16 ways on from each.', catches: ['all-at-once'] },
    { name: 'Largest size, by chance', size: 50, make: (r, n) => ({ field: r.list(n, () => r.ints(n, 0, 1000)), pickers: 10 }), breaks: 'Keeping a table of all ways to stand, which is hopeless with ten people. And sending one after the other.', catches: ['all-at-once', 'Sends one after the other and changes nothing'] },
    { name: 'Largest size, full bushes', size: 50, make: (r, n) => ({ field: r.list(n, () => Array(n).fill(1000)), pickers: 10 }), want: ({ field }) => 1000 * upTo(2 * field.length - 1).reduce((s, d) => s + Math.min(10, d + 1, 2 * field.length - 1 - d), 0), breaks: 'Counting a bush twice. Ten people side by side pick at most ten full bushes with each step, and fewer near the corners.', catches: ['all-at-once', 'Lets everybody pick the same bushes'] },
    { name: 'Ten rows, ten pickers', size: 50, make: (r, n) => ({ field: r.list(Math.min(10, n), () => r.ints(n, 0, 1000)), pickers: 10 }), want: ({ field }) => field.flat().reduce((a, b) => a + b, 0), breaks: 'Forbidding to pass. Each one goes along his own row, and the whole field is empty afterwards. But all have to share the first column.', catches: ['all-at-once', 'Nobody may pass where somebody was'] },
  ],
  random(r, n) {
    if (n) { const side = Math.max(2, Math.floor(Math.sqrt(n))); return { field: r.list(side, () => r.ints(side, 0, 1000)), pickers: r.int(2, 3) } }
    const rows = r.int(1, 4), cols = r.int(1, 4)
    return { field: r.list(rows, () => r.list(cols, () => (r.chance(0.35) ? 0 : r.int(1, 9)))), pickers: r.int(1, 3) }
  },
  worst: (n) => ({ field: upTo(10).map((i) => upTo(Math.max(1, Math.floor(n / 10))).map((j) => (i * 389 + j * 617 + i * j * 53) % 1001)), pickers: 4 }),

  approaches: [
    {
      id: 'all-at-once',
      name: 'Move all pickers at once, step by step',
      time: 'O(nᵏ · 2ᵏ)', space: 'O(nᵏ)',
      growth: false,
      cost: 'n is the length of a side and k the number of pickers. On a diagonal of 50 bushes three pickers can stand in 22,100 ways, four in 292,825 and ten in more than 60 billion. From each one there are 2ᵏ ways to go on.',
      idea: [
        'Let all go at the same pace. After the same number of steps everybody is on the same diagonal, so it is enough to know the rows in which they stand. Keep the most berries for each set of rows.',
        'For the next step everybody goes right or down. Count each bush on the new diagonal once, no matter how many stand there. If a set of rows is reached in several ways, keep the best.',
      ],
      right: 'Nobody can come back to an earlier diagonal, so what was picked before does not matter for what comes: only the places count. As the best number is kept for all places that can be reached, the best plan is among them. And bushes are only shared on the same diagonal, at the same time.',
      use: 'For two or three pickers, where it is short and quick.',
      views: { field: { type: 'grid', label: 'berries, green: where the best stand now' }, table: { type: 'grid', label: 'each step: bushes, ways to stand, most so far' } },
      *steps({ field, pickers }) {
        const rows = field.length, cols = field[0].length, lines = []
        let best = new Map([[Array(pickers).fill(0).join(), field[0][0]]])
        const draw = (step) => {
          const [top, most] = [...best].reduce((a, b) => (b[1] > a[1] ? b : a)), stand = once(top.split(',').map((r) => [+r, step - r]))
          const line = upTo(rows).filter((r) => step - r >= 0 && step - r < cols).map((r) => [r, step - r])
          lines.push([line.length, best.size, most])
          return { most, stand, show: { field: { rows: field, ...names(field), tone: { good: stand, now: line.filter((q) => !stand.some((p) => p.join() === q.join())) } }, table: { rows: lines.map((x) => [...x]), top: ['bushes', 'ways', 'most'], left: upTo(lines.length) } } }
        }
        const first = draw(0)
        yield { at: 'start', say: `${pickers === 1 ? 'The only picker stands' : pickers === 2 ? 'Both stand' : `All ${pickers} stand`} on the first bush, which has ${berries(field[0][0])}.`, vars: {}, ...first.show }
        for (let step = 1; step < rows + cols - 1; step++) {
          const then = new Map()
          for (const [key, sum] of best) for (let moves = 0; moves < 1 << pickers; moves++) {
            const next = key.split(',').map((r, i) => +r + ((moves >> i) & 1)).sort((a, b) => a - b)
            if (next.some((r) => r >= rows || step - r >= cols)) continue
            const got = sum + [...new Set(next)].reduce((s, r) => s + field[r][step - r], 0), name = next.join()
            if (got > (then.get(name) ?? -1)) then.set(name, got)
          }
          best = then
          const { most, stand, show } = draw(step)
          yield { at: ['move', 'keep'], say: `Step ${step}: ${best.size === 1 ? 'there is only one way to stand' : `there are ${best.size} ways to stand`} on this diagonal. The best has ${berries(most)} so far, with somebody in row ${list(stand.map((p) => p[0]))}.`, vars: { step }, ...show }
        }
        const total = [...best.values()][0]
        yield { at: 'end', say: `Everybody is at the last bush. The most is ${berries(total)}.`, vars: {}, field: { rows: field, ...names(field), tone: { good: [[rows - 1, cols - 1]] } }, table: { rows: lines, top: ['bushes', 'ways', 'most'], left: upTo(lines.length) } }
        return total
      },
      code: {
        python: `
from itertools import product

def most_berries(field, pickers):
    rows, cols = len(field), len(field[0])
    best = {(0,) * pickers: field[0][0]}          #@ start
    for step in range(1, rows + cols - 1):
        then = {}
        for stand, so_far in best.items():
            for moves in product((0, 1), repeat=pickers):   #@ move
                place = tuple(sorted(r + m for r, m in zip(stand, moves)))
                if any(r >= rows or step - r >= cols for r in place):
                    continue
                got = so_far + sum(field[r][step - r] for r in set(place))
                if got > then.get(place, -1):     #@ keep
                    then[place] = got             #@ keep
        best = then
    return best[(rows - 1,) * pickers]            #@ end
`,
        js: `
function mostBerries(field, pickers) {
  const rows = field.length, cols = field[0].length;
  let best = new Map([[Array(pickers).fill(0).join(), field[0][0]]]);   //@ start
  for (let step = 1; step < rows + cols - 1; step++) {
    const then = new Map();
    for (const [key, soFar] of best) {
      const stand = key.split(',').map(Number);
      for (let moves = 0; moves < 1 << pickers; moves++) {   //@ move
        const place = stand.map((r, i) => r + ((moves >> i) & 1)).sort((a, b) => a - b);
        if (place.some((r) => r >= rows || step - r >= cols)) continue;
        let got = soFar;
        place.forEach((r, i) => { if (r !== place[i - 1]) got += field[r][step - r]; });
        const name = place.join();
        if (got > (then.get(name) ?? -1)) then.set(name, got);   //@ keep
      }
    }
    best = then;
  }
  return best.get(Array(pickers).fill(rows - 1).join());   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostBerries(int[][] field, int pickers) {
    int rows = field.length, cols = field[0].length;
    Map<List<Integer>, Integer> best = new HashMap<>();
    best.put(Collections.nCopies(pickers, 0), field[0][0]);   //@ start
    for (int step = 1; step < rows + cols - 1; step++) {
      Map<List<Integer>, Integer> then = new HashMap<>();
      for (var entry : best.entrySet()) {
        for (int moves = 0; moves < 1 << pickers; moves++) {   //@ move
          List<Integer> place = new ArrayList<>(entry.getKey());
          for (int i = 0; i < pickers; i++) place.set(i, place.get(i) + (moves >> i & 1));
          Collections.sort(place);
          int got = entry.getValue(), last = -1;
          boolean inside = true;
          for (int r : place) {
            if (r >= rows || step - r >= cols) { inside = false; break; }
            if (r != last) got += field[r][step - r];
            last = r;
          }
          if (inside) then.merge(place, got, Math::max);   //@ keep
        }
      }
      best = then;
    }
    return best.get(Collections.nCopies(pickers, rows - 1));   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int mostBerries(const vector<vector<int>>& field, int pickers) {
  int rows = field.size(), cols = field[0].size();
  map<vector<int>, int> best;
  best[vector<int>(pickers, 0)] = field[0][0];    //@ start
  for (int step = 1; step < rows + cols - 1; step++) {
    map<vector<int>, int> then;
    for (const auto& [stand, soFar] : best) {
      for (int moves = 0; moves < 1 << pickers; moves++) {   //@ move
        vector<int> place = stand;
        for (int i = 0; i < pickers; i++) place[i] += moves >> i & 1;
        sort(place.begin(), place.end());
        int got = soFar, last = -1;
        bool inside = true;
        for (int r : place) {
          if (r >= rows || step - r >= cols) { inside = false; break; }
          if (r != last) got += field[r][step - r];
          last = r;
        }
        if (!inside) continue;
        int& old = then.try_emplace(place, -1).first->second;
        old = max(old, got);                      //@ keep
      }
    }
    best = then;
  }
  return best[vector<int>(pickers, rows - 1)];    //@ end
}
`,
      },
    },
    {
      id: 'one-after-the-other-with-changes',
      name: 'One by one, and earlier ways may change',
      time: 'O(k · n · log n)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of bushes here, and k the number of pickers. Each picker needs one search for the shortest way with a heap, through two points and about four doors per bush. That makes ten searches through 5,000 points.',
      idea: [
        'Turn each bush into two points, one to come in and one to go out. Between them are two doors. Through the first **one** person fits, and its length is minus the berries. Through the second everybody fits, and its length is 0. From the way out, paths of length 0 lead to the right and down.',
        'Now send the pickers one by one on the shortest way, so the one that brings the most. Whatever is used can be **taken back**: in the opposite direction there is a path of opposite length. In this way a later picker can push an earlier one aside.',
        'Dijkstra’s method does not work with lengths below 0. So first find the distances from the start with one look at the points in order, as there are no circles yet. Then only count how much longer a path is than the distance between its ends says: that is never below 0. After each search, add the new distances.',
      ],
      right: [
        'A set of ways is as good as possible if you cannot improve it along any circle of free paths. In the beginning, with no ways, this is true. And if you send somebody on the shortest way, no circle that gains something can arise, because the distances prove it: no free path is shorter than the distance between its two ends.',
        'So after each picker the ways are the best ones for this number of people, and after the last one too. As the berries lie behind a door for one person, nobody can count them twice.',
      ],
      use: 'When many walk through the same net and each thing counts once, or whenever goods have to be sent as cheaply as possible.',
      views: { field: { type: 'grid', label: 'green: picked, arrows: the ways' } },
      *steps({ field, pickers }) {
        const rounds = sendAll(field, pickers)
        const draw = (tone, arrows = []) => ({ field: { rows: field, ...names(field), tone, arrows } })
        yield { at: ['doors', 'paths'], say: 'Each bush gets a door for one person, with the berries behind it, and a wide door beside it, with nothing. From each bush it goes right or down.', vars: {}, ...draw({}) }
        let total = 0, before = []
        for (const [i, { gain, walk, back, ways }] of rounds.entries()) {
          const old = once(before.flat()), now = once(ways.flat()), given = old.filter((q) => !now.some((p) => p.join() === q.join()))
          total += gain
          const run = back.findIndex(([, b], j) => b.join() !== back[j + 1]?.[0].join())
          const lead = i ? `Picker ${i + 1}` : pickers > 1 ? 'The first picker' : 'The picker'
          yield { at: ['search', 'reach'], say: back.length ? `${lead}: the best way brings ${gain} more. From ${place(back[0][0])} it runs backwards along a way in use.` : i && !gain ? `${lead} cannot bring anything more, whatever the others change.` : `${lead}: the way that brings the most leads to ${berries(gain)}${i ? ' more' : ''}.`, vars: {}, ...draw({ good: old, now: walk.filter((q) => !old.some((p) => p.join() === q.join())), pair: walk.filter((q) => old.some((p) => p.join() === q.join())) }, arrowsOf([walk])) }
          yield { at: ['add', 'send'], say: back.length ? `So the earlier picker turns off at ${place(back[run][1])}, and the new one goes on from ${place(back[0][0])}. ${given.length ? `The ${given.map((q) => field[q[0]][q[1]]).join(' and ')} ${given.length > 1 ? 'are' : 'is'} given back. ` : ''}Together ${berries(total)}.` : i ? `${i + 1} ways, together ${berries(total)}.` : `This way is in use now: ${berries(total)}.`, vars: { total }, ...draw({ good: now }, arrowsOf(ways)) }
          before = ways
        }
        yield { at: 'end', say: `Everybody has been sent. The most is ${berries(total)}.`, vars: { total }, ...draw({ good: once(before.flat()) }, arrowsOf(before)) }
        return total
      },
      code: {
        python: `
from heapq import heappush, heappop

def most_berries(field, pickers):
    rows, cols = len(field), len(field[0])
    count = 2 * rows * cols
    to, room, price, out = [], [], [], [[] for _ in range(count)]

    def path(a, b, size, cost):
        for x, y, free, length in ((a, b, size, cost), (b, a, 0, -cost)):
            out[x].append(len(to))
            to.append(y)
            room.append(free)
            price.append(length)

    for r in range(rows):
        for c in range(cols):
            here = 2 * (r * cols + c)
            path(here, here + 1, 1, -field[r][c])   #@ doors
            path(here, here + 1, pickers, 0)        #@ doors
            if r + 1 < rows:
                path(here + 1, here + 2 * cols, pickers, 0)   #@ paths
            if c + 1 < cols:
                path(here + 1, here + 2, pickers, 0)          #@ paths

    endless = float('inf')
    far = [0] + [endless] * (count - 1)
    for x in range(count):
        for e in out[x]:
            if room[e] and far[x] + price[e] < far[to[e]]:
                far[to[e]] = far[x] + price[e]

    total = 0
    for _ in range(pickers):
        more, came = [0] + [endless] * (count - 1), [-1] * count
        heap = [(0, 0)]
        while heap:                                 #@ search
            d, x = heappop(heap)
            if d > more[x]:
                continue
            for e in out[x]:
                y = to[e]
                if room[e] and d + price[e] + far[x] - far[y] < more[y]:
                    more[y] = d + price[e] + far[x] - far[y]   #@ reach
                    came[y] = e                     #@ reach
                    heappush(heap, (more[y], y))
        for x in range(count):
            far[x] += more[x]
        total -= far[-1]                            #@ add
        x = count - 1
        while x:                                    #@ send
            room[came[x]] -= 1                      #@ send
            room[came[x] ^ 1] += 1                  #@ send
            x = to[came[x] ^ 1]
    return total                                    #@ end
`,
        js: `
function mostBerries(field, pickers) {
  const rows = field.length, cols = field[0].length, count = 2 * rows * cols;
  const to = [], room = [], price = [], out = Array.from({ length: count }, () => []);

  function path(a, b, size, cost) {
    out[a].push(to.length);
    to.push(b); room.push(size); price.push(cost);
    out[b].push(to.length);
    to.push(a); room.push(0); price.push(-cost);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const here = 2 * (r * cols + c);
      path(here, here + 1, 1, -field[r][c]);      //@ doors
      path(here, here + 1, pickers, 0);           //@ doors
      if (r + 1 < rows) path(here + 1, here + 2 * cols, pickers, 0);   //@ paths
      if (c + 1 < cols) path(here + 1, here + 2, pickers, 0);          //@ paths
    }
  }

  const far = Array(count).fill(Infinity);
  far[0] = 0;
  for (let x = 0; x < count; x++) {
    for (const e of out[x]) {
      if (room[e] && far[x] + price[e] < far[to[e]]) far[to[e]] = far[x] + price[e];
    }
  }

  let total = 0;
  for (let k = 0; k < pickers; k++) {
    const more = Array(count).fill(Infinity), came = Array(count).fill(-1), heap = [];
    more[0] = 0;
    push(heap, 0);
    while (heap.length) {                         //@ search
      const top = pop(heap), x = top % count, d = (top - x) / count;
      if (d > more[x]) continue;
      for (const e of out[x]) {
        const y = to[e], length = d + price[e] + far[x] - far[y];
        if (!room[e] || length >= more[y]) continue;
        more[y] = length;                         //@ reach
        came[y] = e;                              //@ reach
        push(heap, length * count + y);
      }
    }
    for (let x = 0; x < count; x++) far[x] += more[x];
    total -= far[count - 1];                      //@ add
    for (let x = count - 1; x > 0; x = to[came[x] ^ 1]) {   //@ send
      room[came[x]]--;                            //@ send
      room[came[x] ^ 1]++;                        //@ send
    }
  }
  return total;                                   //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[(i - 1) >> 1] > x) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function pop(heap) {
  const top = heap[0], x = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let k = 1; k < size; k = 2 * i + 1) {
    if (k + 1 < size && heap[k + 1] < heap[k]) k++;
    if (heap[k] >= x) break;
    heap[i] = heap[k];
    i = k;
  }
  heap[i] = x;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] to, room, price;
  static int size;

  static void path(int a, int b, int free, int cost) {
    out.get(a).add(size);
    to[size] = b; room[size] = free; price[size++] = cost;
    out.get(b).add(size);
    to[size] = a; room[size] = 0; price[size++] = -cost;
  }

  static int mostBerries(int[][] field, int pickers) {
    int rows = field.length, cols = field[0].length, count = 2 * rows * cols;
    out = new ArrayList<>();
    for (int x = 0; x < count; x++) out.add(new ArrayList<>());
    to = new int[4 * count]; room = new int[4 * count]; price = new int[4 * count];
    size = 0;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int here = 2 * (r * cols + c);
        path(here, here + 1, 1, -field[r][c]);    //@ doors
        path(here, here + 1, pickers, 0);         //@ doors
        if (r + 1 < rows) path(here + 1, here + 2 * cols, pickers, 0);   //@ paths
        if (c + 1 < cols) path(here + 1, here + 2, pickers, 0);          //@ paths
      }
    }

    int endless = 1_000_000_000;
    int[] far = new int[count], more = new int[count], came = new int[count];
    Arrays.fill(far, endless);
    far[0] = 0;
    for (int x = 0; x < count; x++) {
      for (int e : out.get(x)) {
        if (room[e] > 0) far[to[e]] = Math.min(far[to[e]], far[x] + price[e]);
      }
    }

    int total = 0;
    for (int k = 0; k < pickers; k++) {
      Arrays.fill(more, endless);
      more[0] = 0;
      PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] - b[0]);
      heap.add(new int[] {0, 0});
      while (!heap.isEmpty()) {                   //@ search
        int[] top = heap.poll();
        int d = top[0], x = top[1];
        if (d > more[x]) continue;
        for (int e : out.get(x)) {
          int y = to[e], length = d + price[e] + far[x] - far[y];
          if (room[e] == 0 || length >= more[y]) continue;
          more[y] = length;                       //@ reach
          came[y] = e;                            //@ reach
          heap.add(new int[] {length, y});
        }
      }
      for (int x = 0; x < count; x++) far[x] += more[x];
      total -= far[count - 1];                    //@ add
      for (int x = count - 1; x > 0; x = to[came[x] ^ 1]) {   //@ send
        room[came[x]]--;                          //@ send
        room[came[x] ^ 1]++;                      //@ send
      }
    }
    return total;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> out;
vector<int> to, room, price;

void path(int a, int b, int size, int cost) {
  out[a].push_back(to.size());
  to.push_back(b); room.push_back(size); price.push_back(cost);
  out[b].push_back(to.size());
  to.push_back(a); room.push_back(0); price.push_back(-cost);
}

int mostBerries(const vector<vector<int>>& field, int pickers) {
  int rows = field.size(), cols = field[0].size(), count = 2 * rows * cols;
  out.assign(count, {});
  to.clear(); room.clear(); price.clear();
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int here = 2 * (r * cols + c);
      path(here, here + 1, 1, -field[r][c]);      //@ doors
      path(here, here + 1, pickers, 0);           //@ doors
      if (r + 1 < rows) path(here + 1, here + 2 * cols, pickers, 0);   //@ paths
      if (c + 1 < cols) path(here + 1, here + 2, pickers, 0);          //@ paths
    }
  }

  const int endless = 1000000000;
  vector<int> far(count, endless), came(count);
  far[0] = 0;
  for (int x = 0; x < count; x++) {
    for (int e : out[x]) if (room[e]) far[to[e]] = min(far[to[e]], far[x] + price[e]);
  }

  int total = 0;
  for (int k = 0; k < pickers; k++) {
    vector<int> more(count, endless);
    more[0] = 0;
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
    heap.push({0, 0});
    while (!heap.empty()) {                       //@ search
      auto [d, x] = heap.top();
      heap.pop();
      if (d > more[x]) continue;
      for (int e : out[x]) {
        int y = to[e], length = d + price[e] + far[x] - far[y];
        if (!room[e] || length >= more[y]) continue;
        more[y] = length;                         //@ reach
        came[y] = e;                              //@ reach
        heap.push({length, y});
      }
    }
    for (int x = 0; x < count; x++) far[x] += more[x];
    total -= far[count - 1];                      //@ add
    for (int x = count - 1; x > 0; x = to[came[x] ^ 1]) {   //@ send
      room[came[x]]--;                            //@ send
      room[came[x] ^ 1]++;                        //@ send
    }
  }
  return total;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Sends one after the other and changes nothing', js: `
function mostBerries(field, pickers) {
  const left = field.map((row) => [...row]), rows = field.length, cols = field[0].length;
  let total = 0;
  for (let k = 0; k < pickers; k++) {
    const best = left.map((row) => row.map(() => 0));
    const from = (r, c) => Math.max(r ? best[r - 1][c] : 0, c ? best[r][c - 1] : 0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) best[r][c] = from(r, c) + left[r][c];
    total += best[rows - 1][cols - 1];
    for (let r = rows - 1, c = cols - 1; r >= 0 && c >= 0;) {
      left[r][c] = 0;
      if (r && (!c || best[r - 1][c] >= best[r][c - 1])) r--;
      else c--;
    }
  }
  return total;
}
` },
    { name: 'Lets everybody pick the same bushes', js: `
function mostBerries(field, pickers) {
  const best = field.map((row) => row.map(() => 0));
  field.forEach((row, r) => row.forEach((x, c) => {
    best[r][c] = x + Math.max(r ? best[r - 1][c] : 0, c ? best[r][c - 1] : 0);
  }));
  return pickers * best.at(-1).at(-1);
}
` },
    { name: 'Takes the best bushes of each diagonal', js: `
function mostBerries(field, pickers) {
  const lines = [];
  field.forEach((row, r) => row.forEach((x, c) => (lines[r + c] ??= []).push(x)));
  let total = 0;
  for (const line of lines) for (const x of line.sort((a, b) => b - a).slice(0, pickers)) total += x;
  return total;
}
` },
    { name: 'Nobody may pass where somebody was', js: flowWith({ wide: 'if (here === 0 || here === count - 2) path(here, here + 1, pickers, 0);', lost: 'if (far[count - 1] === Infinity) break;' }) },
    { name: 'Dijkstra straight on the negative lengths', js: flowWith({ closed: true }) },
    { name: 'Leaves out the first bush', js: flowWith({ end: 'total - field[0][0]' }) },
  ],
  mistakes: [
    { title: 'Sending each one on the best way that is left', text: 'The best way for one may run right through the middle and take something from everybody. What is left lies on both sides, and no single way gets it all. So what was chosen has to stay open to change.', wrong: 'Sends one after the other and changes nothing', shows: { field: [[0, 6, 1], [2, 5, 4]], pickers: 2 } },
    { title: 'Forgetting the wide door', text: 'If a bush lets only one person through, no more than two can leave the first bush at all. Later ones have to be able to pass, only without berries. That is why there are two doors, and not one.', wrong: 'Nobody may pass where somebody was', shows: { field: [[0, 2, 6], [1, 9, 6], [6, 2, 6]], pickers: 3 } },
    { title: 'Dijkstra with lengths below 0', text: 'The method relies on ways never getting shorter when they go on. Berries count as negative lengths, so here they do. First move all lengths by the distances, as described above, and keep these distances up to date after each picker.', wrong: 'Dijkstra straight on the negative lengths', shows: { field: [[0, 4], [9, 2]], pickers: 1 } },
    { title: 'Adding up the best of each diagonal', text: 'That gives a limit which nobody can beat, but not always a plan. The best bushes of two diagonals may be too far apart to go from one to the next.', wrong: 'Takes the best bushes of each diagonal', shows: { field: [[0, 7], [6, 0], [1, 2]], pickers: 1 } },
  ],
  questions: [
    { q: 'Could a later picker ever bring less than nothing?', a: 'No. Through the wide doors he can always walk along without picking anything, and that costs nothing. What each one adds never grows from one picker to the next, so you may stop as soon as somebody adds 0.' },
    { q: 'How do you find out who walks where?', a: 'Look at how much of each path is in use. Start at the first bush, always follow a path that is still in use, and use it up by one. That gives the way of one picker. Do it once for each of them.' },
    { q: 'What if each bush may be picked twice, with fewer berries the second time?', a: 'Add another door for one person with the smaller number behind it. As the first door is the better one, it is used first without any extra rule. If the second number were larger, this would no longer work.' },
    { q: 'Is there a way without Dijkstra?', a: 'Yes. Look at all paths again and again until no distance changes any more. That also works with lengths below 0, and the code is shorter. On this field it needs more steps, mostly when ways run backwards for long stretches.' },
    { q: 'Why not a table, as for two walkers?', a: 'For two it is the better choice. But each further person makes the table about as many times larger as the field is wide, while here he only costs one more search.' },
  ],
  related: ['two-walkers-collect-in-one-grid', 'how-much-flows-through', 'ways-that-share-no-road', 'shortest-path-in-a-weighted-graph'],
}

// The best way with one thing changed, for the answers that are wrong. Short and slow: it looks for the lengths in rounds
function flowWith({ wide = 'path(here, here + 1, pickers, 0);', lost = '', closed = false, end = 'total' }) {
  const search = closed ? `
    const done = Array(count).fill(false);
    while (true) {
      let x = -1;
      for (let i = 0; i < count; i++) if (!done[i] && far[i] < Infinity && (x < 0 || far[i] < far[x])) x = i;
      if (x < 0) break;
      done[x] = true;
      for (const e of out[x]) {
        if (room[e] && !done[to[e]] && far[x] + price[e] < far[to[e]]) { far[to[e]] = far[x] + price[e]; came[to[e]] = e; }
      }
    }` : `
    for (let again = true; again;) {
      again = false;
      for (let x = 0; x < count; x++) for (const e of out[x]) {
        if (room[e] && far[x] + price[e] < far[to[e]]) { far[to[e]] = far[x] + price[e]; came[to[e]] = e; again = true; }
      }
    }`
  return `
function mostBerries(field, pickers) {
  const rows = field.length, cols = field[0].length, count = 2 * rows * cols;
  const to = [], room = [], price = [], out = Array.from({ length: count }, () => []);
  const path = (a, b, size, cost) => {
    out[a].push(to.length); to.push(b); room.push(size); price.push(cost);
    out[b].push(to.length); to.push(a); room.push(0); price.push(-cost);
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const here = 2 * (r * cols + c);
    path(here, here + 1, 1, -field[r][c]);
    ${wide}
    if (r + 1 < rows) path(here + 1, here + 2 * cols, pickers, 0);
    if (c + 1 < cols) path(here + 1, here + 2, pickers, 0);
  }
  let total = 0;
  for (let k = 0; k < pickers; k++) {
    const far = Array(count).fill(Infinity), came = Array(count).fill(-1);
    far[0] = 0;${search}
    ${lost}
    total -= far[count - 1];
    for (let x = count - 1; x > 0; x = to[came[x] ^ 1]) { room[came[x]]--; room[came[x] ^ 1]++; }
  }
  return ${end};
}
`
}
