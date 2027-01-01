const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// The desk on the left, the loudspeakers on the right, each cable with its length
function stage(source, metres) {
  const n = source.length, kids = source.map(() => []), depth = [0], pos = []
  for (let i = 1; i < n; i++) { kids[source[i]].push(i); depth[i] = depth[source[i]] + 1 }
  let line = 0
  const lay = (v) => { kids[v].forEach(lay); pos[v] = [depth[v], kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  lay(0)
  if (Math.max(...depth) > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const behind = (v) => [v, ...kids[v].flatMap(behind)]
  const map = (tone = {}, now = []) => ({ nodes: range(0, n), edges: range(1, n).map((i) => [source[i], i, metres[i]]), pos, tone, ...(now.length ? { paths: { now: now.map((i) => [source[i], i]) } } : {}) })
  return { n, kids, behind, map, all: (v) => sum(behind(v).filter((i) => i !== v).map((i) => metres[i])) }
}
// Cost of a branch at each distance, from its bends: each bend adds 1 to the slope, and behind the last one it is `last`
const costAt = (zero, bends, last, x) => zero + (last - bends.length) * x + sum(bends.map((b) => Math.max(0, x - b)))
function valley(zero, bends, last, mark = {}) {
  const cost = (x) => costAt(zero, bends, last, x), to = bends.at(-1) + 1, low = Math.min(...[...bends, to].map(cost))
  const xs = [...new Set([...(cost(bends[0]) === low && bends[0] ? [bends[0] - 1] : []), ...bends, to])], ys = xs.map(cost)
  const look = (a, b) => (ys[a] === low && ys[b] === low ? 'good' : mark.steep && (ys[b] - ys[a]) / (xs[b] - xs[a]) > mark.steep - 1 ? 'bad' : undefined)
  return { points: xs.map((x, i) => [x, ys[i]]), lines: range(1, xs.length).map((i) => [i - 1, i, look(i - 1, i)].filter((q) => q !== undefined)), tone: { good: xs.flatMap((_, i) => (ys[i] === low ? [i] : [])) } }
}
const MAP = { type: 'graph', label: 'the cables and their metres' }
const sound = (r, n, on, most) => ({ source: range(0, n).map((i) => (i ? on(i) : -1)), metres: range(0, n).map((i) => (i ? r.int(0, most) : 0)) })

export default {
  rank: 14029,
  title: 'All leaves equally far from the root',
  known: ['slope trick', 'mergeable heap', 'leftist heap'],
  also: ['equalize root to leaf path lengths', 'slope trick on a tree', 'convex function merging with heaps'],
  level: 'very hard',
  sections: ['heaps', 'dp-advanced'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'heap', 'dynamic programming', 'greedy'],
  topics: ['trees', 'heaps'],
  about: 'At a festival every loudspeaker has to play at the same moment. How many metres of cable must you change so that all ways of the signal are equally long?',

  task: [
    'At a festival the sound comes from the mixing desk, which is point 0. Cables lead from there to boxes, where they split, and at last to the loudspeakers. Point `i` gets the signal from point `source[i]`, which has a smaller number, through a cable of `metres[i]` metres. For the desk the lists say -1 and 0.',
    'A point from which no cable goes on is a loudspeaker. All of them should play at the same moment, so the way of the signal from the desk has to be equally long for each one.',
    'Making a cable one metre longer or one metre shorter costs one coin. A cable can get as short as 0 metres, but no shorter. Return the fewest coins that are needed.',
  ],
  call: {
    name: 'evenCables',
    takes: {
      source: { type: 'int[]', label: 'Signal comes from point', min: -1, max: 49998, least: 1, upTo: 50000, most: 8 },
      metres: { type: 'int[]', label: 'Cable to the point in metres', min: 0, max: 1000, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int',
    valid({ source, metres }) {
      if (metres.length !== source.length) return 'Both lists need the same length, one entry for each point.'
      if (source[0] !== -1 || metres[0] !== 0) return 'Point 0 is the desk. Its entries are -1 and 0.'
      const odd = source.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd > 0 ? `Point ${odd} has to get its signal from a point with a smaller number, 0 to ${odd - 1}.` : undefined
    },
  },
  examples: [
    { in: { source: [-1, 0, 0, 1, 1, 1, 2, 2], metres: [0, 2, 4, 2, 2, 3, 2, 4] }, out: 5, why: 'Make every way 6 metres long. Two more metres in front of box 1 serve all three loudspeakers behind it. Then the cable to 5 loses one metre and the cable to 7 loses two: 2 + 1 + 2 = 5.' },
    { in: { source: [-1, 0, 0, 0, 1, 1, 1], metres: [0, 1, 3, 2, 5, 5, 5] }, out: 6, why: 'The cable in front of box 1 is cut down to 0 metres, so the three behind it have 5. The other two become 5 metres long as well: 1 + 2 + 3 = 6. With one metre less than nothing it would be cheaper, but there is no such cable.' },
    { in: { source: [-1, 0, 1], metres: [0, 4, 7] }, out: 0, why: 'Only point 2 is a loudspeaker. With a single one there is nothing to make even.' },
  ],
  limits: [
    { is: '1 to 50,000 points', so: 'The cables can be one long row with a loudspeaker at every box. So the work for a box must not grow with what lies behind it.' },
    { is: '0 to 1,000 metres for each cable', so: 'A way can be 50 million metres long. A table with one place for each distance gets too large, but the answer fits into 32 bits.' },
  ],
  hints: [
    'Take a single loudspeaker. What does it cost to put it at a distance of 0, 1, 2 … metres? Draw the cost as a line. Now take two loudspeakers at one box and add both lines.',
    'For each branch the cost is a valley: it falls, is flat at the bottom, and rises. Such a line is known completely if you know where its slope changes. How many such bends are there?',
    'What does one more cable in front do to the valley? To get a shorter way you can shorten it down to 0, and for a longer way it is enough to lengthen this one cable. So how steep can the rising side be?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ source, metres }) {
      const { map } = stage(source, metres), even = stage(source, [0, 4, 4, 2, 2, 2, 2, 2])
      yield { say: 'The desk is 0, the boxes are 1 and 2, and behind them are five loudspeakers. Each cable shows its metres.', map: map({ pair: [3, 4, 5, 6, 7] }) }
      yield { say: 'The signal has 2 + 2 = 4 metres to loudspeaker 3, but 4 + 4 = 8 metres to loudspeaker 7. So 7 plays later.', map: map({ bad: [3, 7] }, [1, 3, 2, 7]) }
      yield { say: 'Changing only the last cables costs 6 or more. Three of them would have to grow at the same time.', map: map({}, [3, 4, 5]) }
      yield { say: 'Two more metres in front of box 1 do that for 2 coins. Loudspeaker 5 gets 1 metre less, and 7 gets 2 less.', map: even.map({ now: [1, 5, 7] }, [1, 5, 7]) }
      yield { say: 'Now all ways are 6 metres long. That costs 2 + 1 + 2 = 5 coins, and nothing cheaper is possible.', map: even.map({ good: [3, 4, 5, 6, 7] }) }
    },
  },
  hidden: [
    { name: 'Only the desk', in: { source: [-1], metres: [0] }, breaks: 'Code that expects at least one cable. Nothing has to be changed.' },
    { name: 'Two boxes with two each', in: { source: [-1, 0, 0, 1, 1, 2, 2], metres: [0, 2, 5, 1, 1, 1, 1] }, breaks: 'Changing the last cables only. The cable in front of a box counts for all behind it and costs once.', catches: ['Changes only the last cables'] },
    { name: 'Both boxes too uneven', in: { source: [-1, 0, 1, 1, 2, 2], metres: [0, 1, 6, 3, 4, 3] }, breaks: 'Choosing one length for each box before the rest is known. Box 2 costs 1 at a length of 3 and of 4, and one of them is worse further on.', catches: ['Makes each box even by itself'] },
    { name: 'One long cable', in: { source: [-1, 0, 0, 0], metres: [0, 3, 3, 9] }, breaks: 'Only making cables longer. Here it is cheaper to cut the long one down.', catches: ['Only makes cables longer'] },
    { name: 'No cable below nothing', in: { source: [-1, 0, 0, 0, 1, 1, 1], metres: [0, 1, 2, 1, 4, 3, 3] }, breaks: 'Letting a cable shrink below 0 metres. That would save a coin here.', catches: ['Lets a cable get shorter than nothing'] },
    { name: 'A box behind a box', in: { source: [-1, 0, 1, 1, 0, 1], metres: [0, 3, 1, 4, 1, 5] }, breaks: 'Forgetting that one longer cable in front is enough for a whole branch.', catches: ['Leaves the rising side as steep as it is', 'Moves the whole valley by the cable', 'Takes out one bend too few at the desk'] },
    { name: 'Three hundred by chance', size: 300, make: (r, n) => sound(r, n, (i) => r.int(Math.max(0, i - 20), i - 1), 6), breaks: 'Pouring two heaps together in the wrong way, so that a smaller bend lies on top.' },
    { name: 'Largest size, five thousand boxes', size: 50000, make: (r, n) => sound(r, n, (i) => (i <= Math.ceil(n / 10) ? 0 : 1 + (i % Math.ceil(n / 10))), 1000), breaks: 'Comparing every new distance with every old one. For 5,000 boxes that makes ten billion steps.', catches: ['a-table-with-every-distance'] },
    { name: 'Largest size, a long row', size: 50000, make: (r, n) => sound(r, n, (i) => (i % 2 || i < 2 ? i - 1 : i - 2), 1000), breaks: 'Copying all bends from box to box, or recursion from the desk on. 25,000 boxes lie behind each other.', catches: ['a-table-with-every-distance'] },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => sound(r, n, (i) => r.int(0, i - 1), 1000), breaks: 'A table with one place for each distance.', catches: ['a-table-with-every-distance'] },
  ],
  random(r, n = r.int(2, 8)) {
    const near = r.chance(0.5)
    return sound(r, n, (i) => r.int(near ? Math.max(0, i - 3) : 0, i - 1), r.pick([3, 6, 9]))
  },
  worst: (n) => sound({ int: (a, b) => (a + b) >> 1 }, n, (i) => (i - 1) >> 1, 20),

  approaches: [
    {
      id: 'a-table-with-every-distance',
      name: 'A table with every distance',
      time: 'O(n · D²)', space: 'O(n · D)', growth: false,
      cost: 'D is the longest way to a loudspeaker. For each box every new distance is compared with every old one. With D = 100 that is quick, but here D goes up to 50 million.',
      idea: [
        'For each point make a table: what does it cost if all loudspeakers behind it are exactly x metres away? For a loudspeaker itself only x = 0 is possible, and it costs nothing.',
        'Then add the cable in front. If the branch had y metres, the cable gets x - y metres, and that costs the difference to its old length. Take the best y for each x. At a box the tables of all its cables are added up. At the desk the smallest entry is the answer.',
      ],
      right: 'All loudspeakers behind a box have to end at the same distance from it, so this one number x is all that the rest of the system needs to know. Distances beyond the table are never needed: there it is cheapest to lengthen the cable in front, one coin for each metre.',
      use: 'When the distances are small. It also shows what the valleys of the other way look like.',
      views: { map: MAP, cable: { type: 'grid', label: 'with the cable in front, by distance' }, box: { type: 'grid', label: 'added up where the signal comes from' } },
      *steps({ source, metres }) {
        const { n, map } = stage(source, metres), table = Array(n).fill(null), reach = Array(n).fill(0)
        for (let i = n - 1; i > 0; i--) reach[source[i]] = Math.max(reach[source[i]], reach[i] + metres[i])
        const show = (list, tone) => { if (!list) return { rows: [['']], top: ['0'] }; const low = list.indexOf(Math.min(...list)), from = Math.max(0, Math.min(low - 4, list.length - 9)), part = list.slice(from, from + 9); return { rows: [part], top: part.map((_, i) => from + i), ...(tone ? { tone: { [tone]: [[0, low - from]] } } : {}) } }
        let shown = show(null)
        for (let i = n - 1; i > 0; i--) {
          const old = table[i] ?? [0], w = metres[i], p = source[i]
          const now = range(0, reach[p] + 1).map((x) => Math.min(...range(0, Math.min(x, reach[i]) + 1).map((y) => old[y] + Math.abs(x - y - w)))), low = now.indexOf(Math.min(...now))
          table[p] = (table[p] ?? now.map(() => 0)).map((x, j) => x + now[j])
          shown = show(now)
          yield { at: 'cable', say: `${table[i] ? `In front of box ${i} there ${w === 1 ? 'is' : 'are'} ${many(w, 'metre')} of cable.` : `Point ${i} is a loudspeaker with ${many(w, 'metre')} of cable.`} It is cheapest at a distance of ${low}, with ${many(now[low], 'coin')}. Add the row to the one of ${p ? `box ${p}` : 'the desk'}.`, vars: { i, p }, map: map({ now: [i], pair: [p] }, [i]), cable: show(now, 'now'), box: show(table[p]) }
        }
        const last = table[0] ?? [0], best = Math.min(...last)
        yield { at: 'end', say: `The row of the desk is complete. Its smallest entry is ${best}, at a distance of ${last.indexOf(best)}.`, map: map({ good: [0] }), cable: shown, box: show(last, 'good') }
        return best
      },
      code: {
        python: `
def even_cables(source, metres):
    n = len(source)
    reach, table = [0] * n, [None] * n
    for i in range(n - 1, 0, -1):
        reach[source[i]] = max(reach[source[i]], reach[i] + metres[i])
    for i in range(n - 1, 0, -1):
        p, w, old = source[i], metres[i], table[i] or [0]
        if table[p] is None:
            table[p] = [0] * (reach[p] + 1)
        for x in range(reach[p] + 1):
            table[p][x] += min(old[y] + abs(x - y - w)         #@ cable
                               for y in range(min(x, reach[i]) + 1))
        table[i] = None
    return min(table[0] or [0])                                #@ end
`,
        js: `
function evenCables(source, metres) {
  const n = source.length;
  const reach = Array(n).fill(0), table = Array(n).fill(null);
  for (let i = n - 1; i > 0; i--) {
    reach[source[i]] = Math.max(reach[source[i]], reach[i] + metres[i]);
  }
  for (let i = n - 1; i > 0; i--) {
    const p = source[i], old = table[i] ?? [0];
    table[p] ??= new Int32Array(reach[p] + 1);
    for (let x = 0; x <= reach[p]; x++) {
      let best = Infinity;
      for (let y = 0; y <= Math.min(x, reach[i]); y++) {
        best = Math.min(best, old[y] + Math.abs(x - y - metres[i]));
      }
      table[p][x] += best;                                     //@ cable
    }
    table[i] = null;
  }
  let fewest = Infinity;
  for (const coins of table[0] ?? [0]) fewest = Math.min(fewest, coins);
  return fewest;                                               //@ end
}
`,
        java: `
class Solution {
  static int evenCables(int[] source, int[] metres) {
    int n = source.length;
    int[] reach = new int[n];
    int[][] table = new int[n][];
    for (int i = n - 1; i > 0; i--) {
      reach[source[i]] = Math.max(reach[source[i]], reach[i] + metres[i]);
    }
    for (int i = n - 1; i > 0; i--) {
      int p = source[i];
      int[] old = table[i] == null ? new int[1] : table[i];
      if (table[p] == null) table[p] = new int[reach[p] + 1];
      for (int x = 0; x <= reach[p]; x++) {
        int best = Integer.MAX_VALUE;
        for (int y = 0; y <= Math.min(x, reach[i]); y++) {
          best = Math.min(best, old[y] + Math.abs(x - y - metres[i]));
        }
        table[p][x] += best;                                   //@ cable
      }
      table[i] = null;
    }
    if (table[0] == null) return 0;
    int fewest = Integer.MAX_VALUE;
    for (int coins : table[0]) fewest = Math.min(fewest, coins);
    return fewest;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int evenCables(const vector<int>& source, const vector<int>& metres) {
  int n = source.size();
  vector<int> reach(n);
  vector<vector<int>> table(n);
  for (int i = n - 1; i > 0; i--) {
    reach[source[i]] = max(reach[source[i]], reach[i] + metres[i]);
  }
  for (int i = n - 1; i > 0; i--) {
    int p = source[i];
    vector<int> old = table[i].empty() ? vector<int>{0} : move(table[i]);
    if (table[p].empty()) table[p].resize(reach[p] + 1);
    for (int x = 0; x <= reach[p]; x++) {
      int best = INT_MAX;
      for (int y = 0; y <= min(x, reach[i]); y++) {
        best = min(best, old[y] + abs(x - y - metres[i]));
      }
      table[p][x] += best;                                     //@ cable
    }
    table[i].clear();
  }
  if (table[0].empty()) return 0;
  return *min_element(table[0].begin(), table[0].end());       //@ end
}
`,
      },
    },
    {
      id: 'keep-only-the-bends',
      name: 'Keep only the bends of the valley',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each cable makes two bends and takes at most as many out as were put in. Pouring two heaps together touches only their right edges, and these have at most log n bends.',
      idea: [
        'Draw the cost of a branch over the distance. It is a valley without jumps. Keep only the places where its slope grows by 1, the bends, in a heap with the largest on top. The cost at distance 0 is known anyway: all cables of the branch together.',
        'At a box the costs are added, so the bends of all branches are poured into one heap. Behind the last bend the sum rises by 1 for each branch. One longer cable in front does the same for 1 altogether, so take out all but one of the steep ends.',
        'Now the two largest bends are the ends of the flat bottom. A cable of w metres in front moves these two by w. All others stay, because on that side the cable is shortened to 0. At the desk nothing lies in front, so the whole rising side goes, and the bottom is the answer.',
      ],
      right: 'To the left of the bottom each metre less costs at least one coin further behind, and exactly one in front. So the cable in front shrinks first, down to 0 metres, and after that the old slope counts. To the right one coin for each metre is the least possible, and the cable in front can always grow. So the new valley is the old one with its bottom moved.',
      use: 'When the costs are added up and every step costs the same: a few bends replace a table of any size. The heap that can be poured together also helps when many groups join.',
      views: { map: MAP, valley: { type: 'plane', label: 'distance, coins for this branch' }, bends: { type: 'row', label: 'bends of this branch, sorted' } },
      *steps({ source, metres }) {
        const { n, kids, map, all } = stage(source, metres), heap = source.map(() => []), flat = { points: [[0, 0]], tone: { good: [0] } }
        const order = (list) => list.sort((a, b) => a - b), end = (list, k) => range(list.length - k, list.length)
        for (let i = n - 1; i > 0; i--) {
          const k = kids[i].length, w = metres[i], p = source[i], here = order(heap[i])
          if (k > 1) {
            yield { at: 'cut', say: `Add up the valleys behind box ${i}. At the far right they rise by ${k} for each metre, and a longer cable in front costs only 1. So ${k === 2 ? 'the last bend goes' : `the last ${k - 1} bends go`}.`, vars: { i }, map: map({ now: [i], pair: kids[i] }, kids[i]), valley: valley(all(i), here, k, { steep: 2 }), bends: { cells: [...here], tone: { bad: end(here, k - 1) } } }
            here.length -= k - 1
          }
          const b = (k ? here.pop() : 0) + w, a = (k ? here.pop() : 0) + w
          here.push(a, b)
          yield { at: k ? ['move', 'add'] : 'add', say: `${k ? `The cable in front of box ${i} has ${many(w, 'metre')}. So the bottom moves by ${w}, from ${a - w} and ${b - w} to ${a} and ${b}.` : `Point ${i} is a loudspeaker with ${many(w, 'metre')} of cable. Both bends lie at ${w}.`} Pour them into the heap of ${p ? `box ${p}` : 'the desk'}.`, vars: { i, p }, map: map({ now: [i], pair: [p] }, [i]), valley: valley(all(i) + w, here, 1), bends: { cells: [...here], tone: { now: end(here, 2) } } }
          heap[p].push(...here)
        }
        const k = kids[0].length, rest = order(heap[0]), total = sum(metres)
        if (k) yield { at: 'desk', say: `These are the added valleys of all cables at the desk. Nothing lies in front of it, so the whole rising side goes: the last ${k === 1 ? 'bend' : `${k} bends`}.`, map: map({ now: [0], pair: kids[0] }, kids[0]), valley: valley(total, rest, k, { steep: 1 }), bends: { cells: [...rest], tone: { bad: end(rest, k) } } }
        rest.length -= k
        const coins = total - sum(rest)
        yield { at: 'end', say: k ? `At distance 0 all ${total} metres have to go. Each bend that is left saves as many coins as its distance: ${total} - ${sum(rest)} = ${coins}.` : 'There is no cable, so nothing has to be changed.', vars: { coins }, map: map({ good: [0] }), valley: k ? valley(total, rest, 0) : flat, bends: { cells: [...rest], tone: { good: range(0, rest.length) } } }
        return coins
      },
      code: {
        python: `
def even_cables(source, metres):
    n = len(source)
    key, left, right, rank = [0], [0], [0], [0]

    def single(at):
        key.append(at)
        left.append(0)
        right.append(0)
        rank.append(1)
        return len(key) - 1

    def pour(a, b):
        if a == 0 or b == 0:
            return a + b
        if key[a] < key[b]:
            a, b = b, a
        c, d = left[a], pour(right[a], b)
        if rank[c] < rank[d]:
            c, d = d, c
        left[a], right[a], rank[a] = c, d, rank[d] + 1
        return a

    kids, heap = [0] * n, [0] * n
    for i in range(1, n):
        kids[source[i]] += 1
    for i in range(n - 1, 0, -1):
        bends, start, end = heap[i], metres[i], metres[i]
        for _ in range(kids[i] - 1):
            bends = pour(left[bends], right[bends])            #@ cut
        if kids[i] > 0:
            end += key[bends]
            bends = pour(left[bends], right[bends])
            start += key[bends]                                #@ move
            bends = pour(left[bends], right[bends])
        bends = pour(bends, pour(single(start), single(end)))
        heap[source[i]] = pour(heap[source[i]], bends)         #@ add
    bends, coins = heap[0], sum(metres)
    for _ in range(kids[0]):
        bends = pour(left[bends], right[bends])                #@ desk
    while bends > 0:
        coins -= key[bends]
        bends = pour(left[bends], right[bends])
    return coins                                               #@ end
`,
        js: `
function evenCables(source, metres) {
  const n = source.length, kids = Array(n).fill(0), heap = Array(n).fill(0);
  const key = [0], left = [0], right = [0], rank = [0];
  const single = (at) => {
    left.push(0);
    right.push(0);
    rank.push(1);
    return key.push(at) - 1;
  };
  const pour = (a, b) => {
    if (a === 0 || b === 0) return a + b;
    if (key[a] < key[b]) [a, b] = [b, a];
    right[a] = pour(right[a], b);
    if (rank[left[a]] < rank[right[a]]) [left[a], right[a]] = [right[a], left[a]];
    rank[a] = rank[right[a]] + 1;
    return a;
  };
  const without = (top) => pour(left[top], right[top]);
  for (let i = 1; i < n; i++) kids[source[i]]++;
  for (let i = n - 1; i > 0; i--) {
    let bends = heap[i], start = metres[i], end = metres[i];
    for (let k = 1; k < kids[i]; k++) bends = without(bends);  //@ cut
    if (kids[i] > 0) {
      end += key[bends];
      bends = without(bends);
      start += key[bends];                                     //@ move
      bends = without(bends);
    }
    bends = pour(bends, pour(single(start), single(end)));
    heap[source[i]] = pour(heap[source[i]], bends);            //@ add
  }
  let bends = heap[0], coins = 0;
  for (const w of metres) coins += w;
  for (let k = 0; k < kids[0]; k++) bends = without(bends);    //@ desk
  for (; bends > 0; bends = without(bends)) coins -= key[bends];
  return coins;                                                //@ end
}
`,
        java: `
class Solution {
  static int[] key, left, right, rank;
  static int used;

  static int single(int at) {
    key[++used] = at;
    rank[used] = 1;
    return used;
  }

  static int pour(int a, int b) {
    if (a == 0 || b == 0) return a + b;
    if (key[a] < key[b]) { int t = a; a = b; b = t; }
    right[a] = pour(right[a], b);
    if (rank[left[a]] < rank[right[a]]) {
      int t = left[a];
      left[a] = right[a];
      right[a] = t;
    }
    rank[a] = rank[right[a]] + 1;
    return a;
  }

  static int without(int top) { return pour(left[top], right[top]); }

  static int evenCables(int[] source, int[] metres) {
    int n = source.length, coins = 0;
    int[] kids = new int[n], heap = new int[n];
    key = new int[2 * n + 1]; left = new int[2 * n + 1];
    right = new int[2 * n + 1]; rank = new int[2 * n + 1];
    used = 0;
    for (int i = 1; i < n; i++) kids[source[i]]++;
    for (int i = n - 1; i > 0; i--) {
      int bends = heap[i], start = metres[i], end = metres[i];
      for (int k = 1; k < kids[i]; k++) bends = without(bends);    //@ cut
      if (kids[i] > 0) {
        end += key[bends];
        bends = without(bends);
        start += key[bends];                                   //@ move
        bends = without(bends);
      }
      bends = pour(bends, pour(single(start), single(end)));
      heap[source[i]] = pour(heap[source[i]], bends);          //@ add
    }
    for (int w : metres) coins += w;
    int bends = heap[0];
    for (int k = 0; k < kids[0]; k++) bends = without(bends);  //@ desk
    for (; bends > 0; bends = without(bends)) coins -= key[bends];
    return coins;                                              //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

struct Heaps {
  vector<int> key{0}, left{0}, right{0}, rank{0};

  int single(int at) {
    key.push_back(at);
    left.push_back(0);
    right.push_back(0);
    rank.push_back(1);
    return key.size() - 1;
  }
  int pour(int a, int b) {
    if (a == 0 || b == 0) return a + b;
    if (key[a] < key[b]) swap(a, b);
    right[a] = pour(right[a], b);
    if (rank[left[a]] < rank[right[a]]) swap(left[a], right[a]);
    rank[a] = rank[right[a]] + 1;
    return a;
  }
  int without(int top) { return pour(left[top], right[top]); }
};

int evenCables(const vector<int>& source, const vector<int>& metres) {
  int n = source.size(), coins = 0;
  vector<int> kids(n), heap(n);
  Heaps h;
  for (int i = 1; i < n; i++) kids[source[i]]++;
  for (int i = n - 1; i > 0; i--) {
    int bends = heap[i], start = metres[i], end = metres[i];
    for (int k = 1; k < kids[i]; k++) bends = h.without(bends);    //@ cut
    if (kids[i] > 0) {
      end += h.key[bends];
      bends = h.without(bends);
      start += h.key[bends];                                   //@ move
      bends = h.without(bends);
    }
    bends = h.pour(bends, h.pour(h.single(start), h.single(end)));
    heap[source[i]] = h.pour(heap[source[i]], bends);          //@ add
  }
  for (int w : metres) coins += w;
  int bends = heap[0];
  for (int k = 0; k < kids[0]; k++) bends = h.without(bends);  //@ desk
  for (; bends > 0; bends = h.without(bends)) coins -= h.key[bends];
  return coins;                                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Changes only the last cables',
      js: `
function evenCables(source, metres) {
  const last = source.map(() => true), way = [...metres];
  for (let i = 1; i < source.length; i++) {
    last[source[i]] = false;
    way[i] += way[source[i]];
  }
  const ways = way.filter((_, i) => last[i]).sort((a, b) => a - b), middle = ways[ways.length >> 1];
  return ways.reduce((coins, x) => coins + Math.abs(x - middle), 0);
}
`,
    },
    ...[
      ['Makes each box even by itself', 'list[list.length >> 1]'],
      ['Only makes cables longer', 'list.at(-1)'],
    ].map(([name, level]) => ({
      name,
      js: `
function evenCables(source, metres) {
  const ways = source.map(() => []);
  let coins = 0;
  for (let i = source.length - 1; i >= 0; i--) {
    const list = ways[i].sort((a, b) => a - b), level = list.length ? ${level} : 0;
    for (const x of list) coins += Math.abs(x - level);
    if (i > 0) ways[source[i]].push(level + metres[i]);
  }
  return coins;
}
`,
    })),
    {
      name: 'Lets a cable get shorter than nothing',
      js: `
function evenCables(source, metres) {
  const parts = source.map(() => []);
  let coins = 0;
  for (let i = source.length - 1; i >= 0; i--) {
    const list = parts[i], ends = list.flat().sort((a, b) => a - b);
    const a = ends[list.length - 1] ?? 0, b = ends[list.length] ?? 0;
    for (const [from, to] of list) coins += Math.max(0, from - a, a - to);
    if (i > 0) parts[source[i]].push([a + metres[i], b + metres[i]]);
  }
  return coins;
}
`,
    },
    ...[
      ['Leaves the rising side as steep as it is', '0', 'all.push(a + metres[i], b + metres[i])', 'kids[0]'],
      ['Moves the whole valley by the cable', 'Math.max(0, kids[i] - 1)', 'all = [...all, a, b].map((x) => x + metres[i])', 'kids[0]'],
      ['Takes out one bend too few at the desk', 'Math.max(0, kids[i] - 1)', 'all.push(a + metres[i], b + metres[i])', 'kids[0] - 1'],
    ].map(([name, cut, move, desk]) => ({
      name,
      js: `
function evenCables(source, metres) {
  const n = source.length, kids = Array(n).fill(0), bends = source.map(() => []);
  for (let i = 1; i < n; i++) kids[source[i]]++;
  for (let i = n - 1; i > 0; i--) {
    let all = bends[i].sort((a, b) => a - b);
    all.length -= ${cut};
    const b = all.pop() ?? 0, a = all.pop() ?? 0;
    ${move};
    const to = bends[source[i]];
    for (const x of all) to.push(x);
    bends[i] = null;
  }
  const rest = bends[0].sort((a, b) => a - b);
  rest.length -= Math.max(0, ${desk});
  return rest.reduce((coins, x) => coins - x, metres.reduce((a, b) => a + b, 0));
}
`,
    })),
  ],
  mistakes: [
    { title: 'Fixing the length of each box too early', text: 'For a box several lengths can cost the same, and a slightly worse one can be much better further on. So do not hand on one length, but the cost for every length.', wrong: 'Makes each box even by itself', shows: { source: [-1, 0, 1, 1, 2, 2], metres: [0, 1, 6, 3, 4, 3] } },
    { title: 'Letting cables shrink below 0', text: 'To the left of the bottom the cable in front gets shorter only until it has 0 metres. From there on the cables further behind have to be cut, and that costs more for each metre. If you move all bends or drop the left ones, you lose this.', wrong: 'Lets a cable get shorter than nothing', shows: { source: [-1, 0, 0, 0, 1, 1, 1], metres: [0, 1, 2, 1, 4, 3, 3] } },
    { title: 'Forgetting to cut the steep side', text: 'At a box with five cables behind it the cost would rise by 5 for each metre. But a longer cable in front of the box does the same for 1. Take out bends until only one is left on the rising side, and do it before the bottom is moved.', wrong: 'Leaves the rising side as steep as it is', shows: { source: [-1, 0, 1, 1, 0, 1], metres: [0, 3, 1, 4, 1, 5] } },
    { title: 'Treating the desk like a box', text: 'A box keeps one rising bend, because there is a cable in front that can grow. In front of the desk there is none. So take out one bend for each of its cables there, not one fewer.', wrong: 'Takes out one bend too few at the desk', shows: { source: [-1, 0, 1, 1, 0, 1], metres: [0, 3, 1, 4, 1, 5] } },
    { title: 'Emptying one heap into the other', text: 'In a long row each box would move all bends from behind it once more. Either pour heaps that are made for it, or always empty the smaller one into the larger one.' },
  ],
  questions: [
    { q: 'Why is the cost of a branch a valley at all?', a: 'For one cable it is a straight fall and a straight rise. Adding valleys gives a valley again. And putting a cable in front only makes the bottom wider or moves it. So the slope never gets smaller on the way to the right.' },
    { q: 'How can a heap without the heights be enough?', a: 'The height at distance 0 is the sum of all cables in the branch, because then every one of them is cut down to 0. From there the slope is known: it is 0 at the bottom and changes by 1 at each bend. So the height is known everywhere.' },
    { q: 'What is a leftist heap?', a: 'A heap as a tree in which the way down along the right edge is always the shortest. Pouring two of them together goes down only these right edges. So it takes about log n steps, however large both are.' },
    { q: 'Does an ordinary heap work too?', a: 'Yes, if you always empty the smaller heap into the larger one. A bend then moves at most log n times, and each move costs log n. That makes O(n log² n), which is still quick enough here.' },
    { q: 'How do I find the new lengths as well?', a: 'Keep the two ends of the bottom for each box. At the desk choose a length on the bottom. Then go back to the loudspeakers: if the length that is left for a branch lies left of its bottom, shorten the cable in front as far as it goes, if right of it, lengthen it, and hand on the rest.' },
  ],
  related: ['fewest-nodes-that-touch-every-line', 'k-ways-from-the-top-that-collect-the-most', 'best-choice-when-parents-come-first'],
}
