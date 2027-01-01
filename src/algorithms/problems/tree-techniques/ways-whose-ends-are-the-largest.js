const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const L = (i) => (i < 26 ? String.fromCharCode(65 + i) : `X${i}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pairsIn = (x) => (x === 1 ? '1 pair' : `${x} pairs`)
const link = ([a, b]) => `${L(Math.min(a, b))}–${L(Math.max(a, b))}`
const nearOf = (n, trails) => { const near = upTo(n).map(() => []); for (const [a, b] of trails) { near[a].push(b); near[b].push(a) } return near }
const reach = (near, start, open = () => true) => { const seen = new Set([start]); for (const a of seen) for (const b of near[a]) if (open(b)) seen.add(b); return [...seen] }
const SAMPLE = [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7]]
// The valley as a profile: a spot stands as high in the picture as it lies. Undefined when that would be a tangle
const known = new Map()
function profile(heights, trails) {
  const key = JSON.stringify([heights, trails])
  if (!known.has(key)) known.set(key, place(heights, trails))
  return known.get(key)
}
function place(heights, trails) {
  const n = heights.length, near = nearOf(n, trails), levels = [...new Set(heights)].sort((a, b) => b - a)
  if (n < 3 || levels.length < 2) return undefined
  const tries = JSON.stringify(trails) === JSON.stringify(SAMPLE) ? [[0, 0.7, 1.4, 2.2, 3, 3.8, 4.6, 5.4]] : upTo(n).flatMap((start) => {
    const x = Array(n).fill(0)
    let next = 0
    const go = (a, from) => { x[a] = next++; for (const b of near[a]) if (b !== from) go(b, a) }
    go(start, -1)
    // The same once more, with every spot above or below the middle of those that hang on it
    const y = Array(n).fill(0)
    let column = 0
    const hang = (a, from) => { const kids = near[a].filter((b) => b !== from); kids.forEach((b) => hang(b, a)); y[a] = kids.length ? (y[kids[0]] + y[kids.at(-1)]) / 2 : column++ }
    hang(start, -1)
    return [x, y]
  })
  let best = null, most = 0
  for (const x of tries) {
    const kx = 218 / (Math.max(...x) || 1), ky = 148 / (levels.length - 1), k = Math.min(kx, ky), at = x.map((v, i) => [v * Math.min(kx, 1.35 * k), levels.indexOf(heights[i]) * Math.min(ky, 1.35 * k)])
    let room = Infinity
    at.forEach((p, i) => at.forEach((q, j) => { if (j > i) room = Math.min(room, Math.hypot(p[0] - q[0], p[1] - q[1]) / 56) }))
    for (const [a, b] of trails) at.forEach((q, i) => {
      if (i === a || i === b) return
      const dx = at[b][0] - at[a][0], dy = at[b][1] - at[a][1], t = Math.max(0, Math.min(1, ((q[0] - at[a][0]) * dx + (q[1] - at[a][1]) * dy) / (dx * dx + dy * dy || 1)))
      room = Math.min(room, Math.hypot(q[0] - at[a][0] - t * dx, q[1] - at[a][1] - t * dy) / 26)
    })
    if (room > most) { most = room; best = x.map((v, i) => [v, levels.indexOf(heights[i])]) }
  }
  return most >= 1 ? best : undefined
}
const painter = (heights, trails) => { const pos = profile(heights, trails); return (tone = {}, paths = {}) => ({ nodes: heights.map((_, i) => L(i)), edges: trails, ...(pos ? { pos } : {}), notes: [...heights], tone, paths }) }
const inside = (trails, spots) => trails.filter(([a, b]) => spots.includes(a) && spots.includes(b))

export default {
  rank: 795,
  title: 'Ways whose ends are the largest',
  known: ['offline union-find on a tree', 'number of good paths'],
  also: ['paths whose maximum is at both ends', 'add nodes by value', 'union-find with maximum and count', 'reconstruction order'],
  level: 'very hard',
  tags: ['tree', 'union-find', 'sorting', 'counting', 'divide and conquer'],
  topics: ['dsu', 'trees', 'sorting'],
  about: 'Shepherds sit in a valley at different heights. Count the pairs that sit equally high with nobody higher on the trail between them.',

  task: [
    'In a mountain valley a shepherd sits at every resting spot. Trails join the spots, and between any two of them there is **exactly one way**. Two shepherds visit each other only if both sit equally high and the way between them never goes higher. Nobody wants to climb above his own height for a visit.',
    '`heights[i]` is the height of spot `i`, where a larger number lies higher. A trail `[a, b]` in `trails` joins the spots `a` and `b` without a rise in between. With n spots there are n − 1 trails.',
    'Return how many pairs of shepherds visit each other. The way may go down and pass other spots of the same height. A pair counts once, and nobody visits himself.',
    'The drawings call spot 0 A, spot 1 B and so on. So nobody mixes them up with the heights.',
  ],
  call: {
    name: 'visitingPairs',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the spots', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 },
      trails: { type: 'int[][]', label: 'Trails (between, and)', min: 0, max: 99999, least: 0, upTo: 99999, most: 7 },
    },
    gives: 'long',
    valid({ heights, trails }) {
      const n = heights.length
      if (trails.some((x) => x.length !== 2)) return 'Each trail needs two spots, such as [0, 3].'
      if (trails.some(([a, b]) => a === b)) return 'A trail has to join two different spots.'
      const far = trails.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no spot ${far}. With ${n} heights the last spot is ${n - 1}.`
      if (trails.length !== n - 1) return `${n} spots need ${n - 1} trails, so that there is exactly one way between any two of them.`
      if (reach(nearOf(n, trails), 0).length < n) return 'From every spot there has to be a way to every other one.'
    },
  },
  examples: [
    { in: { heights: [3, 1, 3, 2, 3, 4, 2, 4], trails: SAMPLE }, out: 4, why: 'A, C and E sit at height 3 with only lower spots between them: 3 pairs. F and H at height 4 are the fourth. D and G both sit at 2, but the way between them climbs over E and F.' },
    { in: { heights: [5, 5, 5, 5], trails: [[0, 2], [2, 1], [2, 3]] }, out: 6, why: 'All four sit equally high, and passing somebody of the same height is allowed. So each one visits every other one.' },
    { in: { heights: [2, 6, 2], trails: [[0, 1], [2, 1]] }, out: 0, why: 'A and C sit equally high, but B lies between them and is higher.' },
  ],
  limits: [
    { is: '1 to 100,000 spots', so: 'There are up to 4,999,950,000 pairs. That is too many to walk each way, and too large for a number with 32 bits.' },
    { is: 'Heights from 1 to 100,000' },
  ],
  hints: [
    'Take a look at the highest spots of the whole valley. Who of them visits whom? And do they matter for anybody who sits lower?',
    'Now think the other way round. Let water rise slowly until it reaches the height 3. Which shepherds at height 3 visit each other? Look at the lakes.',
    'When a trail goes under water, two lakes become one. What do you have to know about each of the two lakes to tell how many new pairs there are?',
  ],
  asks: {
    views: { valley: { type: 'graph', label: 'the valley, beside a spot: its height' } },
    *steps({ heights, trails }) {
      const paint = painter(heights, trails)
      yield { say: 'Eight shepherds in a valley, A to H. The higher a spot is drawn, the higher it lies. The number beside it is its height.', valley: paint() }
      yield { say: 'A and C both sit at height 3. The way between them goes down to B and up again, never above 3. They visit each other.', valley: paint({ good: [0, 2] }, { good: [[0, 1], [1, 2]] }) }
      yield { say: 'E sits at height 3 too. Its ways to A and to C stay low as well: two more pairs.', valley: paint({ good: [0, 2, 4] }, { good: [[0, 1], [1, 2], [1, 3], [3, 4]] }) }
      yield { say: 'D and G both sit at height 2. But the way between them climbs over E and F, so this pair does not count.', valley: paint({ now: [3, 6], bad: [4, 5] }, { bad: [[3, 4], [4, 5], [5, 6]] }) }
      yield { say: 'F and H at height 4 are the last pair. That makes 3 + 1 = 4 pairs, so return 4.', valley: paint({ good: [5, 7] }, { good: [[5, 6], [6, 7]] }) }
    },
  },
  cases: [
    { name: 'A single shepherd', in: { heights: [7], trails: [] } },
    { name: 'Two neighbours at the same height', in: { heights: [100000, 100000], trails: [[1, 0]] } },
    { name: 'Always uphill', in: { heights: [1, 2, 3, 4, 5], trails: [[0, 1], [1, 2], [2, 3], [3, 4]] } },
    { name: 'A low one after a high one', in: { heights: [2, 4, 2, 1, 2], trails: [[0, 1], [0, 2], [2, 3], [3, 4]] } },
    { name: 'Five in a row at the same height', in: { heights: [6, 6, 6, 6, 6], trails: [[3, 1], [1, 4], [4, 0], [0, 2]] } },
    { name: 'Low middle, high ends', in: { heights: [1, 9, 9, 9, 9], trails: [[0, 1], [0, 2], [0, 3], [0, 4]] } },
    { name: 'High middle, low ends', in: { heights: [9, 1, 1, 1, 1], trails: [[0, 1], [0, 2], [0, 3], [0, 4]] } },
    { name: 'Up and down', in: { heights: [3, 1, 2, 1, 3, 1, 2, 1, 3], trails: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const size = n ?? r.int(3, 8), high = n ? 40 : r.int(2, 4), back = n ? 30 : 3
    return { heights: upTo(size).map(() => r.int(1, high)), trails: r.shuffle(upTo(size - 1).map((i) => (r.chance(0.5) ? [i + 1, r.int(Math.max(0, i + 1 - back), i)] : [r.int(Math.max(0, i + 1 - back), i), i + 1]))) }
  },
  // Everybody at the same height: every pair counts
  worst: (n) => ({ heights: Array(n).fill(500), trails: upTo(n - 1).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'walk-from-each',
      name: 'Walk from every spot, but never higher',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n walks can lead through the whole valley. If all spots are equally high, that happens every time.',
      idea: [
        'Start at a spot and walk to all sides as far as you can without going higher than the `start`. Every spot of the same height that you come to is a partner.',
        'Each pair would be found from both ends. So count only partners with a larger number than the start. `near` lists the neighbours of each spot. `open` (`open_spots` in Python) holds the spots that still have to be looked at, each together with the spot from which you `came`.',
      ],
      right: 'There is only one way between two spots. If it goes higher somewhere, the walk stops there and cannot get round it. If it does not, the walk follows it to the end. So exactly the right partners are found.',
      use: 'For a few thousand spots, or when you need the partners of a single shepherd.',
      views: { valley: { type: 'graph', label: 'beside a spot: its height' } },
      *steps({ heights, trails }) {
        const paint = painter(heights, trails), n = heights.length, near = nearOf(n, trails)
        let pairs = 0
        yield { at: 'start', say: `Take the ${n === 1 ? 'only spot' : `${n} spots one after the other as a start`}. Walk to all sides, but never above the height of the start.`, vars: { pairs }, valley: paint() }
        for (const start of upTo(n)) {
          const h = heights[start], spots = reach(near, start, (b) => heights[b] <= h), rest = spots.filter((x) => x !== start).sort((a, b) => a - b), same = rest.filter((x) => heights[x] === h), fresh = same.filter((x) => x > start), old = same.filter((x) => x < start)
          const walls = upTo(n).filter((x) => heights[x] > h && near[x].some((y) => spots.includes(y)))
          pairs += fresh.length
          const where = rest.length ? `the walk comes to ${list(rest.map(L))}` : n === 1 ? 'there is nowhere to go' : `${list(walls.map(L))} ${walls.length === 1 ? 'is' : 'are'} higher, so nobody can be reached`
          const found = !rest.length ? '' : !same.length ? ' Nobody there is as high.' : ` ${fresh.length ? `Just as high and new: ${list(fresh.map(L))}.` : 'No new partner.'}${old.length ? ` With ${list(old.map(L))} the ${old.length === 1 ? 'pair is' : 'pairs are'} counted already.` : ''}`
          yield { at: fresh.length ? ['walk', 'count'] : rest.length ? 'walk' : n > 1 ? 'start' : [], say: `Start at ${L(start)}, height ${h}: ${where}.${found}`, vars: { pairs }, valley: paint({ now: [start], good: same, kept: rest.filter((x) => heights[x] < h), bad: walls }, { now: inside(trails, spots) }) }
        }
        yield { at: 'end', say: `Every spot was a start once. ${pairs ? `${pairsIn(pairs)} of shepherds visit${pairs === 1 ? 's' : ''} each other.` : 'Nobody visits anybody.'}`, vars: { pairs }, valley: paint() }
        return pairs
      },
      code: {
        python: `
def visiting_pairs(heights, trails):
    near = [[] for _ in heights]
    for a, b in trails:
        near[a].append(b)
        near[b].append(a)
    pairs = 0
    for start in range(len(heights)):          #@ start
        open_spots = [(start, -1)]
        while open_spots:
            a, came = open_spots.pop()
            if heights[a] == heights[start] and a > start:
                pairs += 1                     #@ count
            for b in near[a]:
                if b != came and heights[b] <= heights[start]:
                    open_spots.append((b, a))  #@ walk
    return pairs                               #@ end
`,
        js: `
function visitingPairs(heights, trails) {
  const near = heights.map(() => []);
  for (const [a, b] of trails) {
    near[a].push(b);
    near[b].push(a);
  }
  let pairs = 0;
  for (let start = 0; start < heights.length; start++) {   //@ start
    const open = [[start, -1]];
    while (open.length) {
      const [a, came] = open.pop();
      if (heights[a] === heights[start] && a > start) pairs++;   //@ count
      for (const b of near[a]) {
        if (b !== came && heights[b] <= heights[start]) open.push([b, a]);   //@ walk
      }
    }
  }
  return pairs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long visitingPairs(int[] heights, int[][] trails) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < heights.length; i++) near.add(new ArrayList<>());
    for (int[] trail : trails) {
      near.get(trail[0]).add(trail[1]);
      near.get(trail[1]).add(trail[0]);
    }
    long pairs = 0;
    for (int start = 0; start < heights.length; start++) {   //@ start
      Deque<int[]> open = new ArrayDeque<>();
      open.push(new int[] {start, -1});
      while (!open.isEmpty()) {
        int[] spot = open.pop();
        int a = spot[0], came = spot[1];
        if (heights[a] == heights[start] && a > start) pairs++;   //@ count
        for (int b : near.get(a)) {
          if (b != came && heights[b] <= heights[start]) {
            open.push(new int[] {b, a});       //@ walk
          }
        }
      }
    }
    return pairs;                              //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

long long visitingPairs(const vector<int>& heights, const vector<vector<int>>& trails) {
  int n = heights.size();
  vector<vector<int>> near(n);
  for (auto& trail : trails) {
    near[trail[0]].push_back(trail[1]);
    near[trail[1]].push_back(trail[0]);
  }
  long long pairs = 0;
  for (int start = 0; start < n; start++) {    //@ start
    vector<pair<int, int>> open = {{start, -1}};
    while (!open.empty()) {
      auto [a, came] = open.back();
      open.pop_back();
      if (heights[a] == heights[start] && a > start) pairs++;   //@ count
      for (int b : near[a]) {
        if (b != came && heights[b] <= heights[start]) open.push_back({b, a});   //@ walk
      }
    }
  }
  return pairs;                                //@ end
}
`,
      },
    },
    {
      id: 'take-out-the-highest',
      name: 'Take out the highest spots, then the rest',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'k is the number of different heights. Each look at a part takes out its greatest height, so a spot is looked at k times at most. If the valley rises spot by spot, k is n, and that makes n² steps.',
      idea: [
        'Look at the highest spots of the whole valley. No way can go above them, so **all of them visit each other**. With m of them these are m · (m − 1) / 2 pairs: each one has m − 1 partners, and that counts every pair twice.',
        'For all others they are only obstacles. Take them out: they are `gone`. The valley falls into parts, and no visit leads from one part into another. Do the same in each part.',
        'The list `parts` holds one spot of each part. It may name a part twice, here G, which lies beside F and beside H. A spot that is `gone` by then is skipped, any other one still stands for what is left around it. `part` is the part that is looked at, `high` its greatest height, and `tops` are the spots there.',
      ],
      right: 'Take two shepherds who visit each other. As long as neither they nor the way between them are touched, they are in the same part. A spot on this way is only taken out when it is one of the highest of its part, and then the two are as high and are taken out in the same round. There they are counted, once.',
      use: 'A good way to see why the heights decide the order. When there are only a few different heights, it is fast as well.',
      views: { valley: { type: 'graph', label: 'beside a spot: its height' } },
      *steps({ heights, trails }) {
        const paint = painter(heights, trails), n = heights.length, near = nearOf(n, trails), gone = new Set(), parts = [0]
        let pairs = 0, told = false, first = true
        for (const start of parts) {
          if (gone.has(start)) continue
          const part = reach(near, start, (b) => !gone.has(b)).sort((a, b) => a - b), high = Math.max(...part.map((a) => heights[a])), tops = part.filter((a) => heights[a] === high), m = tops.length, more = (m * (m - 1)) / 2
          pairs += more
          const before = [...gone], where = first ? 'The whole valley' : `The part with ${list(part.map(L))}`
          for (const a of tops) gone.add(a)
          for (const a of tops) for (const b of near[a]) if (!gone.has(b)) parts.push(b)
          const count = m === 1 ? 'With nobody at the same height there is no pair.' : m === 2 ? `They visit each other: 1 pair${first ? ', for nobody sits higher' : ''}.` : `${told ? '' : `Each has ${m - 1} partners, and that counts every pair twice: `}${m} · ${m - 1} / 2 = ${more} pairs.`
          if (m > 2) told = true
          yield { at: [...(part.length > 1 ? ['look'] : []), 'count', ...(first && n > m ? [] : ['out'])], say: part.length === 1 ? `${n === 1 ? `Only ${L(part[0])} is there` : `${L(part[0])} is alone in its part`}, so there is no pair.` : `${where}: ${list(tops.map(L))} ${m === 1 ? 'is' : 'are'} highest, at ${high}. ${count}`, vars: { pairs }, valley: paint({ gone: before, now: part.filter((a) => !tops.includes(a)), good: tops }, { now: inside(trails, part) }) }
          if (first && n > m) {
            const left = upTo(n).filter((a) => !gone.has(a)), seen = new Set(), groups = []
            for (const a of left) if (!seen.has(a)) { const g = reach(near, a, (b) => !gone.has(b)).sort((x, y) => x - y); g.forEach((x) => seen.add(x)); groups.push(g) }
            yield { at: 'out', say: `Take ${m === 1 ? 'it' : 'them'} out. ${groups.length === 1 ? `One part is left, with ${list(groups[0].map(L))}.` : `${groups.length} parts are left: ${groups.map((g, i) => `${i && i === groups.length - 1 ? 'and ' : ''}${g.length > 1 ? g.map(L).join(' ') : `${L(g[0])} alone`}`).join(', ')}. Each way between two parts leads over a higher spot: no visits.`}`, vars: { pairs }, valley: paint({ gone: [...gone], now: left }, { now: inside(trails, left) }) }
          }
          first = false
        }
        yield { at: 'end', say: `All spots are taken out. ${pairs ? `That makes ${pairsIn(pairs)} in all.` : 'There was no pair at all.'}`, vars: { pairs }, valley: paint({ gone: [...gone] }) }
        return pairs
      },
      code: {
        python: `
def visiting_pairs(heights, trails):
    near = [[] for _ in heights]
    for a, b in trails:
        near[a].append(b)
        near[b].append(a)
    gone = [False] * len(heights)
    pairs = 0
    parts = [0]
    for start in parts:
        if gone[start]:
            continue
        part = [(start, -1)]
        for a, came in part:
            for b in near[a]:
                if b != came and not gone[b]:
                    part.append((b, a))        #@ look
        high = max(heights[a] for a, _ in part)
        tops = [a for a, _ in part if heights[a] == high]
        pairs += len(tops) * (len(tops) - 1) // 2   #@ count
        for a in tops:
            gone[a] = True                     #@ out
        for a in tops:
            parts.extend(b for b in near[a] if not gone[b])
    return pairs                               #@ end
`,
        js: `
function visitingPairs(heights, trails) {
  const near = heights.map(() => []);
  for (const [a, b] of trails) {
    near[a].push(b);
    near[b].push(a);
  }
  const gone = heights.map(() => false);
  let pairs = 0;
  const parts = [0];
  for (const start of parts) {
    if (gone[start]) continue;
    const part = [[start, -1]];
    for (const [a, came] of part) {
      for (const b of near[a]) {
        if (b !== came && !gone[b]) part.push([b, a]);   //@ look
      }
    }
    let high = 0;
    for (const [a] of part) high = Math.max(high, heights[a]);
    const tops = part.map(([a]) => a).filter((a) => heights[a] === high);
    pairs += tops.length * (tops.length - 1) / 2;        //@ count
    for (const a of tops) gone[a] = true;                //@ out
    for (const a of tops) {
      for (const b of near[a]) if (!gone[b]) parts.push(b);
    }
  }
  return pairs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long visitingPairs(int[] heights, int[][] trails) {
    int n = heights.length;
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] trail : trails) {
      near.get(trail[0]).add(trail[1]);
      near.get(trail[1]).add(trail[0]);
    }
    boolean[] gone = new boolean[n];
    long pairs = 0;
    List<Integer> parts = new ArrayList<>(List.of(0));
    for (int i = 0; i < parts.size(); i++) {
      if (gone[parts.get(i)]) continue;
      List<int[]> part = new ArrayList<>();
      part.add(new int[] {parts.get(i), -1});
      int high = 0;
      for (int j = 0; j < part.size(); j++) {
        int a = part.get(j)[0], came = part.get(j)[1];
        high = Math.max(high, heights[a]);
        for (int b : near.get(a)) {
          if (b != came && !gone[b]) part.add(new int[] {b, a});   //@ look
        }
      }
      List<Integer> tops = new ArrayList<>();
      for (int[] spot : part) if (heights[spot[0]] == high) tops.add(spot[0]);
      pairs += (long) tops.size() * (tops.size() - 1) / 2;         //@ count
      for (int a : tops) gone[a] = true;       //@ out
      for (int a : tops) {
        for (int b : near.get(a)) if (!gone[b]) parts.add(b);
      }
    }
    return pairs;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

long long visitingPairs(const vector<int>& heights, const vector<vector<int>>& trails) {
  int n = heights.size();
  vector<vector<int>> near(n);
  for (auto& trail : trails) {
    near[trail[0]].push_back(trail[1]);
    near[trail[1]].push_back(trail[0]);
  }
  vector<bool> gone(n, false);
  long long pairs = 0;
  vector<int> parts = {0};
  for (size_t i = 0; i < parts.size(); i++) {
    if (gone[parts[i]]) continue;
    vector<pair<int, int>> part = {{parts[i], -1}};
    int high = 0;
    for (size_t j = 0; j < part.size(); j++) {
      auto [a, came] = part[j];
      high = max(high, heights[a]);
      for (int b : near[a]) {
        if (b != came && !gone[b]) part.push_back({b, a});   //@ look
      }
    }
    vector<int> tops;
    for (auto& spot : part) if (heights[spot.first] == high) tops.push_back(spot.first);
    pairs += (long long)tops.size() * (tops.size() - 1) / 2; //@ count
    for (int a : tops) gone[a] = true;         //@ out
    for (int a : tops) {
      for (int b : near[a]) if (!gone[b]) parts.push_back(b);
    }
  }
  return pairs;                                //@ end
}
`,
      },
    },
    {
      id: 'rising-water',
      name: 'Let the water rise and join the lakes',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the trails takes n log n steps. After that each trail joins two lakes. Finding the lake of a spot takes only a few steps on average, because `lake` shortens the chain while it walks along it.',
      idea: [
        'Do the taking out backwards and begin at the bottom: water rises in the valley. A trail is under water when both ends are, so it waits for its **higher end**. Sort the trails by that. Spots joined under water form a lake.',
        'When the water stands at height 3, two shepherds at height 3 visit each other exactly if they are on the same lake. Lower ones are finished, as each trail still to come goes up to 3 or higher. So only two numbers of a lake matter: `top`, the height of its highest spot, and `many`, how many spots lie that high.',
        'Each trail joins two lakes. If their tops are equal, everybody up there on one side gets everybody on the other side as a new partner: **multiply** the two numbers. If not, the higher lake keeps its numbers.',
        '`lake` finds the lake of a spot: `parent` leads from spot to spot, and the last one stands for the lake. `higherEnd` gives the height of a trail’s higher end.',
      ],
      right: 'Two shepherds who visit each other get onto the same lake at the moment when the water reaches their height, because no trail between them is higher. The trail that joins their two lakes counts them, and that happens once. The higher end of the trail is as high as the water and lies in one of the two lakes. So two equal tops are both as high as the water, and no pair is counted that has a higher spot in between.',
      use: 'Whenever the largest value on a way decides: sort by it and let the parts grow together. It works for networks with rings too, if you skip trails within one lake.',
      views: { valley: { type: 'graph', label: 'beside a spot: its height' }, lakes: { type: 'grid', label: 'two lakes, and the one they become' } },
      *steps({ heights, trails }) {
        const paint = painter(heights, trails), n = heights.length, sorted = [...trails].sort((x, y) => Math.max(heights[x[0]], heights[x[1]]) - Math.max(heights[y[0]], heights[y[1]])), group = upTo(n), top = [...heights], many = Array(n).fill(1), wet = []
        const spots = (g) => upTo(n).filter((x) => group[x] === g), name = (xs) => xs.map(L).join('')
        const table = (rows, tone = {}) => ({ rows: upTo(3).map((i) => rows[i]?.[1] ?? ['', '']), top: ['top', 'many'], left: upTo(3).map((i) => rows[i]?.[0] ?? ''), tone })
        let pairs = 0, level = 0, told = false, lowTold = false
        const single = upTo(Math.min(3, n)).map((i) => [L(i), [heights[i], 1]])
        yield { at: 'sort', say: n === 1 ? 'There is one spot and no trail, so there is nothing to join.' : `Water rises in the valley. A trail is under water when its higher end is. So this is the order: ${sorted.map(link).join(', ')}.`, vars: { pairs }, valley: paint(), lakes: table(single) }
        if (n > 1) yield { at: 'begin', say: `At first each spot is a lake of its own: the top is its own height, and 1 shepherd sits there. ${L(0)}, for example, has top ${heights[0]}.${n > 3 ? ' The table shows the first 3 spots.' : ''}`, vars: { pairs }, valley: paint({ now: [0] }), lakes: table(single, { now: [[0, 0], [0, 1]] }) }
        for (const trail of sorted) {
          const h = Math.max(heights[trail[0]], heights[trail[1]]), low = Math.min(...trail), up = Math.max(...trail)
          let a = group[low], b = group[up]
          const one = [name(spots(a)), [top[a], many[a]]], two = [name(spots(b)), [top[b], many[b]]], left = spots(a), right = spots(b), equal = top[a] === top[b], more = equal ? many[a] * many[b] : 0
          const rise = h !== level ? `The water comes to height ${h}. ` : ''
          level = h
          if (top[a] < top[b]) [a, b] = [b, a]
          const atTop = (xs) => list(xs.filter((x) => heights[x] === h).map(L))
          const tooLow = !equal && told && !lowTold && many[b] > 1
          if (tooLow) lowTold = true
          const text = equal ? `both lakes have top ${h}. ${atTop(left)} ${many[group[low]] === 1 ? 'meets' : 'meet'} ${atTop(right)}: ${one[1][1]} · ${two[1][1]} = ${more} new ${more === 1 ? 'pair' : 'pairs'}${pairs ? `, ${pairs + more} in all` : ''}.` : `the tops are ${one[1][0]} and ${two[1][0]}. ${told ? 'No new pair' : `Only one lake has somebody at height ${h}, so there is no new pair`}. Together: top ${top[a]}, with ${many[a]} there.${tooLow ? ` Any new way from the ${many[b]} at ${top[b] < 1000 ? 'height ' : ''}${top[b]} is too high.` : ''}`
          if (!equal) told = true
          pairs += more
          if (equal) many[a] += many[b]
          for (const x of upTo(n)) if (group[x] === b) group[x] = a
          wet.push(trail)
          const now = [name(spots(a)), [top[a], many[a]]], at = (xs) => (equal ? xs.filter((x) => heights[x] === top[a]) : []), fresh = [...at(left), ...at(right)]
          yield { at: equal ? ['trail', 'multiply', 'join'] : ['trail', 'join'], say: `${rise}Trail ${link(trail)}: ${text}`, vars: { pairs }, valley: paint({ good: fresh, pair: left.filter((x) => !fresh.includes(x)), now: right.filter((x) => !fresh.includes(x)) }, { kept: wet.slice(0, -1), [equal ? 'good' : 'now']: [trail] }), lakes: table([one, two, now], equal ? { good: [[0, 1], [1, 1]], now: [[2, 1]] } : { now: [[2, 0], [2, 1]] }) }
        }
        const last = group[0]
        yield { at: 'end', say: `${n === 1 ? 'One shepherd alone visits nobody' : 'The whole valley is one lake now'}. ${pairs ? `Return ${pairs}.` : 'There was no pair, return 0.'}`, vars: { pairs }, valley: paint({}, { kept: wet }), lakes: table([[name(spots(last)), [top[last], many[last]]]]) }
        return pairs
      },
      code: {
        python: `
def visiting_pairs(heights, trails):
    parent = list(range(len(heights)))
    top = list(heights)
    many = [1] * len(heights)                  #@ begin

    def lake(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def higher_end(trail):
        return max(heights[trail[0]], heights[trail[1]])

    pairs = 0
    for a, b in sorted(trails, key=higher_end):   #@ sort
        a, b = lake(a), lake(b)                #@ trail
        if top[a] < top[b]:
            a, b = b, a
        if top[a] == top[b]:
            pairs += many[a] * many[b]         #@ multiply
            many[a] += many[b]
        parent[b] = a                          #@ join
    return pairs                               #@ end
`,
        js: `
function visitingPairs(heights, trails) {
  const parent = heights.map((_, i) => i);
  const top = [...heights];
  const many = heights.map(() => 1);           //@ begin

  function lake(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  const higherEnd = ([a, b]) => Math.max(heights[a], heights[b]);
  const sorted = [...trails].sort((x, y) => higherEnd(x) - higherEnd(y));   //@ sort
  let pairs = 0;
  for (const trail of sorted) {
    let a = lake(trail[0]), b = lake(trail[1]);   //@ trail
    if (top[a] < top[b]) [a, b] = [b, a];
    if (top[a] === top[b]) {
      pairs += many[a] * many[b];              //@ multiply
      many[a] += many[b];
    }
    parent[b] = a;                             //@ join
  }
  return pairs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int lake(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static long visitingPairs(int[] heights, int[][] trails) {
    int n = heights.length;
    parent = new int[n];
    int[] top = heights.clone();
    long[] many = new long[n];
    Arrays.fill(many, 1);                      //@ begin
    for (int i = 0; i < n; i++) parent[i] = i;

    int[][] sorted = trails.clone();
    Arrays.sort(sorted, Comparator.comparingInt(
        t -> Math.max(heights[t[0]], heights[t[1]])));   //@ sort
    long pairs = 0;
    for (int[] trail : sorted) {
      int a = lake(trail[0]), b = lake(trail[1]);        //@ trail
      if (top[a] < top[b]) {
        int other = a;
        a = b;
        b = other;
      }
      if (top[a] == top[b]) {
        pairs += many[a] * many[b];            //@ multiply
        many[a] += many[b];
      }
      parent[b] = a;                           //@ join
    }
    return pairs;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long visitingPairs(const vector<int>& heights, vector<vector<int>> trails) {
  int n = heights.size();
  vector<int> parent(n), top = heights;
  iota(parent.begin(), parent.end(), 0);
  vector<long long> many(n, 1);                //@ begin

  auto lake = [&](int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  auto higherEnd = [&](const vector<int>& t) { return max(heights[t[0]], heights[t[1]]); };

  sort(trails.begin(), trails.end(),
       [&](auto& x, auto& y) { return higherEnd(x) < higherEnd(y); });   //@ sort
  long long pairs = 0;
  for (auto& trail : trails) {
    int a = lake(trail[0]), b = lake(trail[1]);   //@ trail
    if (top[a] < top[b]) swap(a, b);
    if (top[a] == top[b]) {
      pairs += many[a] * many[b];              //@ multiply
      many[a] += many[b];
    }
    parent[b] = a;                             //@ join
  }
  return pairs;                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts all pairs of equal height and forgets the way',
      js: `function visitingPairs(heights, trails) {
  const count = new Map(); let pairs = 0;
  for (const h of heights) { const x = count.get(h) ?? 0; pairs += x; count.set(h, x + 1); }
  return pairs;
}`,
    },
    {
      name: 'Joins the lakes, but does not add up who sits at the top',
      js: `function visitingPairs(heights, trails) {
  const parent = heights.map((_, i) => i), top = [...heights], many = heights.map(() => 1); let pairs = 0;
  const lake = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const end = ([a, b]) => Math.max(heights[a], heights[b]);
  for (const t of [...trails].sort((x, y) => end(x) - end(y))) { let a = lake(t[0]), b = lake(t[1]); if (top[a] < top[b]) [a, b] = [b, a]; if (top[a] === top[b]) pairs += many[a] * many[b]; parent[b] = a; }
  return pairs;
}`,
    },
    {
      name: 'Joins the lakes in the order in which the trails are given',
      js: `function visitingPairs(heights, trails) {
  const parent = heights.map((_, i) => i), top = [...heights], many = heights.map(() => 1); let pairs = 0;
  const lake = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  for (const t of trails) { let a = lake(t[0]), b = lake(t[1]); if (top[a] < top[b]) [a, b] = [b, a]; if (top[a] === top[b]) { pairs += many[a] * many[b]; many[a] += many[b]; } parent[b] = a; }
  return pairs;
}`,
    },
    {
      name: 'Stops walking at the first shepherd of the same height',
      js: `function visitingPairs(heights, trails) {
  const near = heights.map(() => []); for (const [a, b] of trails) { near[a].push(b); near[b].push(a); }
  let pairs = 0;
  for (let start = 0; start < heights.length; start++) {
    const open = [[start, -1]];
    while (open.length) { const [a, came] = open.pop(); if (a !== start && heights[a] === heights[start]) { if (a > start) pairs++; continue; } for (const b of near[a]) if (b !== came && heights[b] <= heights[start]) open.push([b, a]); }
  }
  return pairs;
}`,
    },
  ],
  mistakes: [
    {
      title: 'Looking only at the heights',
      text: 'Two shepherds at the same height need not visit each other. One higher spot on the way between them is enough to stop it, and there is no second way round.',
      wrong: 'Counts all pairs of equal height and forgets the way',
      shows: { heights: [2, 6, 2], trails: [[0, 1], [2, 1]] },
    },
    {
      title: 'Not sorting the trails',
      text: 'If a high trail is joined too early, the lake gets a high top and forgets its lower shepherds. Here A sits at 2 and is joined with B at 4 first. When C at height 2 comes, A is no longer there to be counted.',
      wrong: 'Joins the lakes in the order in which the trails are given',
      shows: { heights: [2, 4, 2, 1, 2], trails: [[0, 1], [0, 2], [2, 3], [3, 4]] },
    },
    {
      title: 'Stopping at somebody of the same height',
      text: 'The way may pass others who sit equally high. With three neighbours at the same height the first one visits the third one too, so there are three pairs and not two.',
      wrong: 'Stops walking at the first shepherd of the same height',
      shows: { heights: [5, 5, 5], trails: [[0, 1], [1, 2]] },
    },
    {
      title: 'Counting with 32 bits',
      text: 'If 100,000 shepherds sit equally high, there are 4,999,950,000 pairs. In Java and C++ this needs a `long` or a `long long`, and the product of two counts has to be worked out in that type as well.',
    },
  ],
  questions: [
    { q: 'Does the order of trails with equal higher ends matter?', a: 'No. At one height the same spots grow together in the end, whatever comes first. Three lakes with 1, 1 and 1 shepherds at the top give 1 + 2 pairs, in every order.' },
    { q: 'Why look at the higher end of a trail and not at both?', a: 'Whoever walks a trail has to be allowed at both ends. So the higher one decides from which height on the trail can be used. The lower end was under water before.' },
    { q: 'What if all spots lie in one row?', a: 'Then a stack is enough. It holds heights, each with the number of shepherds there. Go from left to right and take off everything lower than the new one. If his own height is on top then, its number is his number of new pairs, and it grows by 1. If not, put him on top with the number 1. The lakes give the same answer, only with a little more effort.' },
    { q: 'How do taking out and rising water belong together?', a: 'They are the same steps in two directions. Taking out the highest spots tears a part into pieces, and finding the pieces costs a walk each time. Backwards the pieces grow together, and joining two sets is cheap.' },
    { q: 'What if the way between two spots is not the only one?', a: 'Then ask whether there is some way that never goes higher. Water finds it by itself: two spots are on one lake as soon as any such way exists. Trails between two spots of the same lake are skipped.' },
  ],
  related: ['count-pairs-at-distance-k', 'when-is-everybody-connected', 'connected-below-a-limit', 'largest-line-between-two-nodes'],
}
