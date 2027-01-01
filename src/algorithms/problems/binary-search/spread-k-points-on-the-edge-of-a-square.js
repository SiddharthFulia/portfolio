const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const LETTER = 'ABCDEFGHIJKL'
const streets = ([x, y], [u, v]) => Math.abs(x - u) + Math.abs(y - v)
// how far a place is on the walk round the town, and back again
const walkTo = (side, [x, y]) => (y === 0 ? x : x === side ? side + y : y === side ? 3 * side - x : 4 * side - y)
const placeAt = (side, far) => { const s = Math.floor(far / side), r = far - s * side; return s === 0 ? [r, 0] : s === 1 ? [side, r] : s === 2 ? [side - r, side] : [0, side - r] }
// n different places by chance
function some(r, side, n) {
  if (4 * side < 3 * n) return r.shuffle(range(0, 4 * side)).slice(0, n).map((far) => placeAt(side, far))
  const seen = new Set()
  while (seen.size < n) seen.add(r.int(0, 3) * side + r.int(0, side - 1))
  return [...seen].map((far) => placeAt(side, far))
}

// the town from above, north on top. `names`: [place, text]
function town(side, names, tone = {}) {
  if (side > 8) return { rows: [['']], left: [''], top: [''], tone: {} }
  const rows = range(0, side + 1).map(() => Array(side + 1).fill('')), cell = ([x, y]) => [side - y, x]
  for (const [p, text] of names) { const [r, c] = cell(p); rows[r][c] = text }
  const inside = range(1, side).flatMap((r) => range(1, side).map((c) => [r, c]))
  return { rows, left: range(0, side + 1).map((y) => side - y), top: range(0, side + 1), tone: { gone: inside, ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, [...(t === 'gone' ? inside : []), ...list.map(cell)]])) } }
}
// the edge as a line: a tick for every place, and under it the room that the chosen ones need
function edge(side, ring, { picks = [], guess = 0, first = null, ok = true, thin = null } = {}) {
  const around = 4 * side, ticks = [...ring, ...ring.map((p) => p + around).filter((p) => p <= 5 * side)], tone = { now: [], gone: ticks.flatMap((p, i) => (p >= around ? [i] : [])), pair: thin ? ticks.flatMap((p, i) => (p < around && thin.includes(p) ? [i] : [])) : [], good: [], bad: [] }
  const bars = ticks.map((p) => [p, p, '']), row = ticks.map(() => 0)
  picks.forEach((p, i) => { tone[i === picks.length - 1 && !ok ? 'bad' : 'good'].push(bars.length); bars.push([p, p + guess, `${p}`]); row.push(1) })
  return { bars: [...bars, [5 * side, 5 * side, '']], row: [...row, 0], tone: { ...tone, gone: [...tone.gone, bars.length] }, at: first === null ? {} : { [first ? 'start again' : 'once around']: first + around } }
}
const jumps = (ring, around, guess) => { const n = ring.length, twice = [...ring, ...ring.map((p) => p + around)]; return [...twice.map((p) => { const j = twice.findIndex((q) => q >= p + guess); return j < 0 ? 2 * n : j }), 2 * n] }
function walk(ring, around, k, guess, first) {
  const jump = jumps(ring, around, guess), n = ring.length, picks = []
  let at = first
  for (let t = 0; t < k; t++) { if (at < first + n) picks.push(ring[at % n] + (at >= n ? around : 0)); at = jump[at] }
  return { picks, ok: at <= first + n, full: picks.length === k }
}

export default {
  rank: 8027,
  title: 'Spread k points on the edge of a square',
  known: ['Manhattan distance', 'binary search on the answer'],
  also: ['maximise the minimum distance on a square', 'k points on a ring as far apart as possible', 'circular dispersion', 'taxicab distance on a perimeter'],
  level: 'very hard',
  sections: ['geometry', 'two-pointers'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'two pointers', 'geometry', 'greedy'],
  topics: ['searching', 'sorting'],
  about: 'Ice cream carts stand on the edge of a square town with straight streets. Choose k places so that the closest two are as far apart as possible.',

  task: [
    'An old town is a square with sides of length `side`. All streets run parallel to the sides and lie close together, so the way from (1, 0) to (5, 6) is 4 steps across and 6 steps up, 10 in all.',
    'On the edge of the town are places where an ice cream cart may stand. `places` lists them as `[x, y]`, in no particular order and all different. One of the two numbers is always 0 or `side`.',
    'Today `k` carts come, at least four of them. Choose a place for each so that the two carts closest to each other are as far apart as possible, measured along the streets. Return this distance.',
  ],
  call: {
    name: 'widestChoice',
    takes: {
      side: { type: 'int', label: 'Length of a side', min: 1, max: 1000000000, most: 8 },
      places: { type: 'int[][]', label: 'Places on the edge, x and y', min: 0, max: 1000000000, least: 4, upTo: 40000, most: 8 },
      k: { type: 'int', label: 'Number of carts', min: 4, max: 40000, most: 8 },
    },
    gives: 'int',
    valid({ side, places, k }) {
      if (places.some((p) => p.length !== 2)) return 'Places: each one needs two numbers, x and y.'
      if (places.some(([x, y]) => x > side || y > side || (x !== 0 && x !== side && y !== 0 && y !== side))) return `Places: each one has to lie on the edge, so x or y is 0 or ${side}, and none is larger than ${side}.`
      if (new Set(places.map((p) => p.join())).size < places.length) return 'Places: no two of them may be the same.'
      return k > places.length ? 'There are more carts than places.' : undefined
    },
  },
  examples: [
    { in: { side: 6, places: [[6, 1], [0, 0], [5, 6], [1, 0], [0, 4], [6, 0], [1, 6]], k: 4 }, out: 5, why: 'Take (1, 0), (6, 0), (5, 6) and (0, 4). The closest are (1, 0) and (6, 0), and (0, 4) and (1, 0), with 5 steps each. With the corner (0, 0) instead of (1, 0) the cart at (0, 4) would be only 4 steps away.' },
    { in: { side: 8, places: [[8, 8], [2, 0], [0, 5], [8, 3], [7, 0]], k: 5 }, out: 4, why: 'Every place is needed. From (7, 0) to (8, 3) it is 1 step across and 3 up.' },
    { in: { side: 8, places: [[5, 0], [0, 0], [8, 0], [2, 0], [6, 0]], k: 4 }, out: 2, why: 'All places lie on one side of the town. (0, 0), (2, 0), (5, 0) and (8, 0) are at least 2 steps apart. Four carts on 8 steps can’t all keep 3.' },
  ],
  limits: [
    { is: '4 to 40,000 places', so: 'Comparing all pairs once is possible, but there are far too many ways to choose some of the places.' },
    { is: 'k from 4 to 40,000', so: 'With thousands of carts even one walk around from every place costs hundreds of millions of steps, for a single guess.' },
    { is: 'A side of 1 to 1,000,000,000', so: 'Once around the town is up to 4 billion steps. That does not fit into 32 bits.' },
  ],
  hints: [
    'Four carts share four sides. Can the smallest distance then be larger than one side? And what is the way along the streets between two places on neighbouring sides, compared with the way along the edge?',
    'So the town can be rolled out into a line that is closed to a ring. Guess a distance, and from a first cart on always take the next place that is far enough away.',
    'You do not know the first place. Trying all of them is too much work. But if you jump around once from anywhere, every good choice must have a cart between two of your jumps. Which two do you take?',
  ],
  asks: {
    views: { map: { type: 'grid', label: 'the town from above', look: 'map' } },
    *steps({ side, places }) {
      const names = places.map((p, i) => [p, LETTER[i]])
      yield { say: 'A town with sides of 6 steps. Seven places on its edge, A to G, and four carts.', map: town(side, names) }
      yield { say: 'The carts walk along the streets. From D to C it is 4 across and 6 up, so 10 steps.', map: town(side, names, { now: [[1, 0], [5, 6]], pair: [[2, 0], [3, 0], [4, 0], [5, 0], ...range(1, 6).map((y) => [5, y])] }) }
      yield { say: 'Say the carts stand at B, F, C and E. The closest two are E and B, with 4 steps.', map: town(side, names, { good: [[6, 0], [5, 6]], bad: [[0, 0], [0, 4]] }) }
      yield { say: 'The distance counts for every two carts, not only for those one after the other in the list.', map: town(side, names, { now: [[0, 0], [6, 0], [5, 6], [0, 4]] }) }
      yield { say: 'With D instead of B the closest two are 5 steps apart. No choice gives more, so the answer is 5.', map: town(side, names, { good: [[1, 0], [6, 0], [5, 6], [0, 4]] }) }
    },
  },
  hidden: [
    { name: 'One place on each side', in: { side: 7, places: [[0, 4], [3, 0], [4, 7], [7, 3]], k: 4 }, breaks: 'Noting the places of the upper side in the wrong order. Once around it goes from right to left there.', catches: ['Goes along the third and fourth side backwards'] },
    { name: 'The first place is a trap', in: { side: 6, places: [[0, 0], [3, 0], [6, 5], [2, 6], [0, 6], [0, 3], [0, 2]], k: 4 }, breaks: 'Always taking the first place. Beginning at (0, 0) gives 3, without it there are 5 steps between any two.', catches: ['Always takes the first place', 'Always adds the place farthest away'] },
    { name: 'The ring closes', in: { side: 6, places: [[1, 0], [6, 4], [0, 0], [6, 6], [0, 2], [6, 5], [5, 6], [3, 6]], k: 4 }, breaks: 'Forgetting the way from the last cart to the first. The edge has no end at (0, 0).', catches: ['Forgets the way from the last to the first', 'Shares the edge evenly'] },
    { name: 'Five carts, six places', in: { side: 7, places: [[7, 7], [2, 0], [0, 2], [3, 0], [1, 7], [7, 2]], k: 5 }, breaks: 'Keeping both places that stand side by side. One has to go, and it matters which one.', catches: ['Always takes the first place', 'Goes along the third and fourth side backwards'] },
    { name: 'The smallest town', in: { side: 1, places: [[1, 1], [0, 0], [0, 1], [1, 0]], k: 4 }, breaks: 'A search that begins with 0 or ends below 1. All four corners are taken, one step apart.' },
    { name: 'Far from even', in: { side: 5, places: [[1, 5], [1, 0], [0, 2], [2, 0], [5, 5], [0, 5], [2, 5]], k: 4 }, breaks: 'Dividing the way around by the number of carts. 20 divided by 4 is 5, but no four places are that far apart.', catches: ['Shares the edge evenly', 'Always takes the first place'] },
    { name: 'A very large town', in: { side: 1000000000, places: [[500000000, 0], [400000000, 1000000000], [0, 300000000], [1000000000, 400000000], [100000000, 0], [0, 900000000]], k: 4 }, breaks: 'Noting the way around in 32 bits. The fourth side begins at 3 billion, and there the numbers become negative.', catches: ['Notes the way around in 32 bits', 'Forgets the way from the last to the first', 'Shares the edge evenly'] },
    { name: 'A large town, all corners and one more', in: { side: 900000000, places: [[0, 900000000], [900000000, 900000000], [0, 0], [900000000, 0], [450000000, 900000000]], k: 5 }, breaks: 'Noting the way around in 32 bits. The upper left corner is 2.7 billion steps away from the start.', catches: ['Notes the way around in 32 bits'] },
    { name: 'Largest size, four carts', size: 40000, make: (r, n) => ({ side: 1000000000, places: some(r, 1000000000, n), k: 4 }), breaks: 'Trying all choices of four places. There are more than a hundred quadrillion of them.', catches: ['try-all-choices', 'Notes the way around in 32 bits'] },
    { name: 'Largest size, ten thousand carts', size: 40000, make: 'worst', breaks: 'Walking around from every place. For one guess that is 40,000 walks with up to 10,000 jumps each.', catches: ['try-all-choices', 'walk-from-every-place', 'Shares the edge evenly'] },
    { name: 'Largest size, only few starts are good', size: 40000, make(r, n) { const k = n >= 8000 ? 8000 : Math.max(4, n >> 2), each = 100000, side = (k * each) / 4, off = r.int(1, each - 1), kept = range(0, k).map((i) => i * each + off), seen = new Set(kept); while (seen.size < n) seen.add(r.int(0, 4 * side - 1)); return { side, places: r.shuffle([...seen]).map((far) => placeAt(side, far)), k } }, want: () => 100000, breaks: 'Trying one start or a few. Only 8,000 of the 40,000 places belong to the best choice, in which all distances are equal.', catches: ['try-all-choices', 'walk-from-every-place', 'Always takes the first place'] },
    { name: 'Largest size, every place is taken', size: 40000, make: (r, n) => ({ side: 1000000000, places: some(r, 1000000000, n), k: n }), want({ side, places }) { const ring = places.map((p) => walkTo(side, p)).sort((a, b) => a - b); return ring.reduce((m, p, i) => Math.min(m, i ? p - ring[i - 1] : p + 4 * side - ring.at(-1)), side) }, breaks: 'Walking around from every place with 40,000 jumps each time, although nothing can be chosen.', catches: ['try-all-choices', 'walk-from-every-place'] },
    { name: 'Places without gaps', size: 40000, make(r, n) { const side = Math.max(1, n >> 2); return { side, places: r.shuffle(range(0, 4 * side)).map((far) => placeAt(side, far)), k: Math.min(7, 4 * side) } }, want: ({ side, k }) => Math.floor((4 * side) / k), breaks: 'Losing one step at a corner. All 40,000 steps of the edge are places, and seven carts share them as evenly as whole numbers allow.', catches: ['try-all-choices'] },
  ],
  random(r, n) {
    if (n > 8) return { side: 1000000000, places: some(r, 1000000000, n), k: r.int(4, Math.max(4, n >> 2)) }
    const side = r.int(2, 8), count = Math.max(4, n ?? r.int(4, 8))
    return { side, places: some(r, side, count), k: r.int(4, Math.min(count, 6)) }
  },
  worst(n) { const size = Math.max(4, n), side = 1000000000; return { side, places: range(0, size).map((i) => placeAt(side, Math.floor((4 * side * i) / size) + ((i * 7919) % 50000))), k: Math.max(4, size >> 2) } },

  approaches: [
    {
      id: 'try-all-choices',
      name: 'Try every choice of k places',
      time: 'O(C(n, k) · k)', space: 'O(k)',
      growth: false,
      cost: 'C(n, k) is the number of ways to choose k out of n. For 4 out of 40 places it is 91,390, for 10 out of 40 already 848 million.',
      idea: [
        'Put down one cart after the other and keep in mind how close the closest two are. A new cart is measured against all that stand already.',
        'When all carts stand, compare with the best choice so far. Then take the last cart away and try the next place for it.',
        'As soon as two carts are no further apart than in the best choice, more carts can’t make up for it. So this beginning can be dropped.',
      ],
      right: 'Every choice is built up once, with its places in the order of the list. Only beginnings are dropped whose closest pair is not better than the best, and adding carts never moves two others apart. So no better choice gets lost.',
      use: 'For about 20 places, and to check other ways. It measures the street distance itself and needs no thoughts about the edge.',
      views: { map: { type: 'grid', label: 'the town from above', look: 'map' } },
      *steps({ side, places, k }) {
        const names = places.map((p, i) => [p, LETTER[i]]), picked = [], found = []
        let best = 0, full = 0, dropped = 0
        const close = (list) => { let m = Infinity, two = []; list.forEach((a, i) => list.slice(i + 1).forEach((b) => { const d = streets(places[a], places[b]); if (d < m) { m = d; two = [a, b] } })); return two }
        const choose = (start, closest) => {
          if (closest <= best) { dropped++; return }
          if (picked.length === k) { full++; best = closest; found.push({ list: [...picked], best, two: close(picked), dropped }); return }
          for (let i = start; i < places.length; i++) {
            const near = picked.reduce((m, j) => Math.min(m, streets(places[i], places[j])), closest)
            picked.push(i)
            choose(i + 1, near)
            picked.pop()
          }
        }
        yield { at: 'begin', say: `${places.length} places, and ${k} carts to put down. Try the places in the order of the list.`, vars: { k, best }, map: town(side, names) }
        choose(0, 2 * side + 1)
        for (const [i, f] of found.entries()) yield { at: ['measure', 'pick', 'better'], say: `${i ? 'Better' : 'The first choice'}: ${and(f.list.map((j) => LETTER[j]))}. The closest two are ${LETTER[f.two[0]]} and ${LETTER[f.two[1]]}, ${f.best === 1 ? '1 step' : `${f.best} steps`} apart.`, vars: { k, best: f.best }, map: town(side, names, { good: f.list.filter((j) => !f.two.includes(j)).map((j) => places[j]), now: f.two.map((j) => places[j]) }) }
        const last = found.at(-1)
        yield { at: 'stop', say: `All other beginnings have two carts that are no more than ${best} apart. They are dropped, ${dropped === 1 ? 'one' : dropped} in all.`, vars: { k, best }, map: town(side, names) }
        yield { at: 'done', say: `So ${best} is the best that can be reached.`, vars: { k, best }, map: town(side, names, { good: last.list.map((j) => places[j]) }) }
        return best
      },
      code: {
        python: `
def widest_choice(side, places, k):
    best, picked = 0, []                          #@ begin

    def choose(start, closest):
        nonlocal best
        if closest <= best:
            return                                #@ stop
        if len(picked) == k:
            best = closest                        #@ better
            return
        for i in range(start, len(places)):
            x, y = places[i]
            near = closest
            for u, v in picked:
                near = min(near, abs(x - u) + abs(y - v))   #@ measure
            picked.append(places[i])              #@ pick
            choose(i + 1, near)
            picked.pop()

    choose(0, 2 * side + 1)
    return best                                   #@ done
`,
        js: `
function widestChoice(side, places, k) {
  let best = 0;                                   //@ begin
  const picked = [];                              //@ begin

  function choose(start, closest) {
    if (closest <= best) return;                  //@ stop
    if (picked.length === k) {
      best = closest;                             //@ better
      return;
    }
    for (let i = start; i < places.length; i++) {
      const [x, y] = places[i];
      let near = closest;
      for (const [u, v] of picked) near = Math.min(near, Math.abs(x - u) + Math.abs(y - v));   //@ measure
      picked.push(places[i]);                     //@ pick
      choose(i + 1, near);
      picked.pop();
    }
  }

  choose(0, 2 * side + 1);
  return best;                                    //@ done
}
`,
        java: `
class Solution {
  static int[][] places;
  static int[] picked;
  static long best;

  static int widestChoice(int side, int[][] places, int k) {
    best = 0;                                     //@ begin
    picked = new int[k];                          //@ begin
    Solution.places = places;
    choose(0, 0, 2L * side + 1);
    return (int) best;                            //@ done
  }

  static void choose(int start, int count, long closest) {
    if (closest <= best) return;                  //@ stop
    if (count == picked.length) {
      best = closest;                             //@ better
      return;
    }
    for (int i = start; i < places.length; i++) {
      int x = places[i][0], y = places[i][1];
      long near = closest;
      for (int j = 0; j < count; j++) {
        int[] p = places[picked[j]];
        near = Math.min(near, (long) Math.abs(x - p[0]) + Math.abs(y - p[1]));   //@ measure
      }
      picked[count] = i;                          //@ pick
      choose(i + 1, count + 1, near);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

void choose(const vector<vector<int>>& places, int k, int start, vector<int>& picked,
            long long closest, long long& best) {
  if (closest <= best) return;                    //@ stop
  if ((int)picked.size() == k) {
    best = closest;                               //@ better
    return;
  }
  for (int i = start; i < (int)places.size(); i++) {
    int x = places[i][0], y = places[i][1];
    long long near = closest;
    for (int j : picked) {
      near = min(near, (long long)abs(x - places[j][0]) + abs(y - places[j][1]));   //@ measure
    }
    picked.push_back(i);                          //@ pick
    choose(places, k, i + 1, picked, near, best);
    picked.pop_back();
  }
}

int widestChoice(int side, const vector<vector<int>>& places, int k) {
  long long best = 0;                             //@ begin
  vector<int> picked;                             //@ begin
  choose(places, k, 0, picked, 2LL * side + 1, best);
  return best;                                    //@ done
}
`,
      },
    },
    {
      id: 'walk-from-every-place',
      name: 'Roll out the edge and walk from every place',
      time: 'O(n · k · log s)', space: 'O(n)',
      growth: false,
      cost: 's is the length of a side. For each of about 30 guesses k jumps are made from every one of the n places. With 10,000 carts and 40,000 places that is 400 million jumps for one guess.',
      idea: [
        'Four carts or more share the four sides, so the closest two can never be further apart than one side. Distances above that need not be told apart.',
        'Up to there the way along the streets and the way along the edge are the same: on one side anyway, and round a corner as well, because both ways go as far across as they go up. Two places on opposite sides are at least one side apart in both ways.',
        'So note for every place how far it is on a walk around the town. Now they lie on a line that is closed to a ring, and only carts next to each other on the ring have to be compared.',
        'Guess a distance and halve. To check a guess, begin at a place and always go on to the next one that is far enough away. After `k` of these jumps you must not have passed the place you began with, one round later. Try that from every place.',
      ],
      right: 'If all neighbours on the ring are at least the guess apart, so are all others, because the way to them leads past a neighbour. For a given first cart, taking the next place that is far enough leaves the most room for the rest, so these jumps end no later than those of any other choice. And every choice has some first cart, which is tried. If a distance can be kept, every smaller one can be as well, so halving finds the largest.',
      use: 'When k is small, say up to 100. Then a few jumps from each place cost next to nothing.',
      views: { map: { type: 'grid', label: 'each place with its way from the lower left', look: 'map' }, ring: { type: 'intervals', label: 'the edge as a line, and the room they need' } },
      *steps({ side, places, k }) {
        const around = 4 * side, ring = places.map((p) => walkTo(side, p)).sort((a, b) => a - b), n = ring.length
        const names = ring.map((far) => [placeAt(side, far), far]), spot = (far) => placeAt(side, far % around)
        const far = ring.find((p) => p > 2 * side && p < 3 * side) ?? ring.find((p) => p > side && p < 2 * side), [x, y] = far === undefined ? [0, 0] : placeAt(side, far)
        yield { at: 'unroll', say: `Walk around the town once from the lower left corner and note the way to each place.${far === undefined ? '' : far > 2 * side ? ` (${x}, ${y}) comes after ${side} + ${side} + ${side - x} = ${far} steps.` : ` (${x}, ${y}) comes after ${side} + ${y} = ${far} steps.`}`, vars: { k }, map: town(side, names, far === undefined ? {} : { now: [[x, y]] }), ring: edge(side, ring) }
        let lo = 1, hi = Math.floor(around / k), round = 0
        yield { at: 'begin', say: `Once around is ${around} steps. ${k} carts share them, so the closest two can’t be more than ${hi} apart.`, vars: { k, lo, hi }, map: town(side, names), ring: edge(side, ring) }
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), runs = ring.map((_, i) => walk(ring, around, k, guess, i)), won = runs.findIndex((r) => r.ok), shownRuns = won < 0 ? 2 : Math.min(won + 1, 3)
          round++
          for (const i of range(0, shownRuns)) {
            const first = won > 2 && i === 2 ? won : i, { picks, ok, full } = runs[first], end = picks.at(-1) + guess
            yield { at: [...(i ? [] : ['guess', 'jump']), 'start', 'step', ...(ok ? ['round'] : [])], say: `${i ? '' : `Try ${guess}. `}From ${ring[first]}${picks.length > 1 ? ` jump to ${and(picks.slice(1).map((p) => (p >= around ? `${p - around} in the next round` : p)))}` : ''}. ${!full ? `Only ${picks.length} fit before the start comes again.` : ok ? `After ${picks.at(-1)} there are ${ring[first] + around - picks.at(-1)} steps left to the start, enough.` : `From ${picks.at(-1)} to the start again it is only ${ring[first] + around - picks.at(-1)}, not ${guess}.`}`, vars: { k, lo, hi, guess }, map: town(side, names, { [ok ? 'good' : 'now']: picks.slice(0, ok ? undefined : -1).map(spot), ...(ok ? {} : { bad: [spot(picks.at(-1))] }) }), ring: edge(side, ring, { picks, guess, first: ring[first], ok: ok && end <= ring[first] + around }) }
          }
          if (won >= 0) lo = guess; else hi = guess - 1
          yield { at: won >= 0 ? 'yes' : 'no', say: won >= 0 ? `So ${guess} is possible. Perhaps more is, too: lo goes up to ${guess}.` : `It is the same from the other ${n - 2} places. ${guess} is too much, and hi comes down to ${hi}.`, vars: { k, lo, hi, guess } }
        }
        const good = ring.map((_, i) => walk(ring, around, k, lo, i)).find((r) => r.ok)
        yield { at: 'done', say: `lo and hi have met. The closest two carts can be ${lo} ${lo === 1 ? 'step' : 'steps'} apart.`, vars: { k, lo, hi }, map: town(side, names, { good: good.picks.map(spot) }), ring: edge(side, ring, { picks: good.picks, guess: lo, first: good.picks[0] }) }
        return lo
      },
      code: {
        python: `
def widest_choice(side, places, k):
    around = 4 * side
    ring = sorted(way_to(side, x, y) for x, y in places)     #@ unroll
    lo, hi = 1, around // k                       #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                #@ guess
        if fits(ring, around, k, guess):
            lo = guess                            #@ yes
        else:
            hi = guess - 1                        #@ no
    return lo                                     #@ done

def way_to(side, x, y):
    if y == 0:
        return x
    if x == side:
        return side + y
    return 3 * side - x if y == side else 4 * side - y

def fits(ring, around, k, guess):
    n, jump = len(ring), next_far_enough(ring, around, guess)   #@ jump
    for first in range(n):
        at = first                                #@ start
        for _ in range(k):
            at = jump[at]                         #@ step
        if at <= first + n:
            return True                           #@ round
    return False

def next_far_enough(ring, around, guess):
    twice = ring + [p + around for p in ring]
    jump, to = [], 0
    for p in twice:
        while to < len(twice) and twice[to] < p + guess:
            to += 1
        jump.append(to)
    jump.append(len(twice))
    return jump
`,
        js: `
function widestChoice(side, places, k) {
  const around = 4 * side;
  const ring = places.map(([x, y]) => wayTo(side, x, y)).sort((a, b) => a - b);   //@ unroll
  let lo = 1, hi = Math.floor(around / k);        //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);  //@ guess
    if (fits(ring, around, k, guess)) lo = guess; //@ yes
    else hi = guess - 1;                          //@ no
  }
  return lo;                                      //@ done
}

function wayTo(side, x, y) {
  if (y === 0) return x;
  if (x === side) return side + y;
  return y === side ? 3 * side - x : 4 * side - y;
}

function fits(ring, around, k, guess) {
  const n = ring.length, jump = nextFarEnough(ring, around, guess);   //@ jump
  for (let first = 0; first < n; first++) {
    let at = first;                               //@ start
    for (let i = 0; i < k; i++) at = jump[at];    //@ step
    if (at <= first + n) return true;             //@ round
  }
  return false;
}

function nextFarEnough(ring, around, guess) {
  const n = ring.length, jump = new Int32Array(2 * n + 1);
  const twice = new Float64Array(2 * n);
  for (let i = 0; i < 2 * n; i++) twice[i] = i < n ? ring[i] : ring[i - n] + around;
  let to = 0;
  for (let i = 0; i < 2 * n; i++) {
    while (to < 2 * n && twice[to] < twice[i] + guess) to++;
    jump[i] = to;
  }
  jump[2 * n] = 2 * n;
  return jump;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int widestChoice(int side, int[][] places, int k) {
    long around = 4L * side;
    long[] ring = new long[places.length];
    for (int i = 0; i < ring.length; i++) ring[i] = wayTo(side, places[i][0], places[i][1]);
    Arrays.sort(ring);                            //@ unroll
    int lo = 1, hi = (int) (around / k);          //@ begin
    while (lo < hi) {
      int guess = lo + (hi - lo + 1) / 2;         //@ guess
      if (fits(ring, around, k, guess)) lo = guess;   //@ yes
      else hi = guess - 1;                        //@ no
    }
    return lo;                                    //@ done
  }

  static long wayTo(long side, int x, int y) {
    if (y == 0) return x;
    if (x == side) return side + y;
    return y == side ? 3 * side - x : 4 * side - y;
  }

  static boolean fits(long[] ring, long around, int k, int guess) {
    int n = ring.length;
    int[] jump = nextFarEnough(ring, around, guess);   //@ jump
    for (int first = 0; first < n; first++) {
      int at = first;                             //@ start
      for (int i = 0; i < k; i++) at = jump[at];  //@ step
      if (at <= first + n) return true;           //@ round
    }
    return false;
  }

  static int[] nextFarEnough(long[] ring, long around, int guess) {
    int n = ring.length, to = 0;
    int[] jump = new int[2 * n + 1];
    long[] twice = new long[2 * n];
    for (int i = 0; i < 2 * n; i++) twice[i] = i < n ? ring[i] : ring[i - n] + around;
    for (int i = 0; i < 2 * n; i++) {
      while (to < 2 * n && twice[to] < twice[i] + guess) to++;
      jump[i] = to;
    }
    jump[2 * n] = 2 * n;
    return jump;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long wayTo(long long side, int x, int y) {
  if (y == 0) return x;
  if (x == side) return side + y;
  return y == side ? 3 * side - x : 4 * side - y;
}

vector<int> nextFarEnough(const vector<long long>& ring, long long around, int guess) {
  int n = ring.size(), to = 0;
  vector<int> jump(2 * n + 1, 2 * n);
  vector<long long> twice = ring;
  for (long long p : ring) twice.push_back(p + around);
  for (int i = 0; i < 2 * n; i++) {
    while (to < 2 * n && twice[to] < twice[i] + guess) to++;
    jump[i] = to;
  }
  return jump;
}

bool fits(const vector<long long>& ring, long long around, int k, int guess) {
  int n = ring.size();
  vector<int> jump = nextFarEnough(ring, around, guess);   //@ jump
  for (int first = 0; first < n; first++) {
    int at = first;                               //@ start
    for (int i = 0; i < k; i++) at = jump[at];    //@ step
    if (at <= first + n) return true;             //@ round
  }
  return false;
}

int widestChoice(int side, const vector<vector<int>>& places, int k) {
  long long around = 4LL * side;
  vector<long long> ring;
  for (auto& p : places) ring.push_back(wayTo(side, p[0], p[1]));
  sort(ring.begin(), ring.end());                 //@ unroll
  int lo = 1, hi = around / k;                    //@ begin
  while (lo < hi) {
    int guess = lo + (hi - lo + 1) / 2;           //@ guess
    if (fits(ring, around, k, guess)) lo = guess; //@ yes
    else hi = guess - 1;                          //@ no
  }
  return lo;                                      //@ done
}
`,
      },
    },
    {
      id: 'start-in-the-thinnest-stretch',
      name: 'Begin only where the fewest places are',
      time: 'O(n · log n + n · log s)', space: 'O(n)',
      growth: false,
      cost: 's is the length of a side. The thinnest of k − 1 stretches has at most n / (k − 1) places, and from each k jumps are made. That is never more than 1.4 · n jumps for one guess, however large k is.',
      idea: [
        'Everything stays as before: the edge as a ring, a guess, and jumps to the next place that is far enough. Only the starts change, because most of them are not needed.',
        'Jump around once from the first place. If not even `k` places come out of that before the start comes again, the guess is too large. Otherwise the jumps cut the ring into stretches, each from one chosen place up to the one before the next.',
        'Every good choice has a cart in each of these stretches, or can be changed so that it has. So it is enough to try the places of a single stretch as the first cart. Take the one with the fewest places.',
      ],
      right: 'Take a stretch that begins at place p, and a good choice without a cart in it. Move the last cart before p forward to p. It gets further away from the cart behind it. The next cart ahead stands beyond the stretch, and everything beyond it is at least the guess away from p. So the choice is still good, and now it has a cart in the stretch. Jumping from this very place then works as well. That is why no other start has to be tried.',
      use: 'For rings of every kind, when a walk is easy once the start is known. Look for a small set of starts that no solution can avoid.',
      views: { map: { type: 'grid', label: 'each place with its way from the lower left', look: 'map' }, ring: { type: 'intervals', label: 'the edge as a line, and the room they need' } },
      *steps({ side, places, k }) {
        const around = 4 * side, ring = places.map((p) => walkTo(side, p)).sort((a, b) => a - b), n = ring.length
        const names = ring.map((far) => [placeAt(side, far), far]), spot = (far) => placeAt(side, far % around)
        let lo = 1, hi = Math.floor(around / k)
        yield { at: 'unroll', say: 'As before, note for each place how far it is on a walk around the town.', vars: { k }, map: town(side, names), ring: edge(side, ring) }
        yield { at: 'begin', say: `${around} steps for ${k} carts: the closest two are ${hi} apart at most.`, vars: { k, lo, hi } }
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), jump = jumps(ring, around, guess)
          const cuts = [0]
          for (const _ of range(0, k - 1)) cuts.push(jump[cuts.at(-1)])
          const enough = cuts[k - 1] < n, inside = cuts.filter((c) => c < n).map((c) => ring[c])
          yield { at: ['guess', 'jump', 'cut'], say: `Try ${guess}. Jump once around from ${ring[0]}: ${and(inside)}.${enough ? ` These are ${k} places, so it may work.` : ` That is only ${inside.length}.`}`, vars: { k, lo, hi, guess }, map: town(side, names, { now: inside.map(spot) }), ring: edge(side, ring, { picks: inside, guess, first: ring[0], ok: true }) }
          let ok = false
          if (enough) {
            const sizes = range(1, k).map((t) => cuts[t] - cuts[t - 1]), size = Math.min(...sizes), t = sizes.indexOf(size), thin = ring.slice(cuts[t], cuts[t + 1])
            yield { at: 'thin', say: `The stretches between them have ${and(sizes)} places. ${size === 1 ? `The one with only ${thin[0]} is the thinnest. Every good choice may begin there.` : `A thinnest one has ${and(thin)}. Every good choice may begin with one of these.`}`, vars: { k, guess }, map: town(side, names, { pair: thin.map(spot) }), ring: edge(side, ring, { thin }) }
            for (const first of range(cuts[t], cuts[t + 1])) {
              const run = walk(ring, around, k, guess, first)
              ok = run.ok
              const last = run.picks.at(-1), rest = ring[first] + around - last
              yield { at: ['start', 'step', ...(ok ? ['round'] : [])], say: `From ${ring[first]}: ${and(run.picks.map((p) => (p >= around ? `${p - around} in the next round` : p)))}. ${!run.full ? `The start comes before all ${k} stand.` : ok ? `To the start again it is ${rest}, and that is enough.` : `To the start again it is ${rest}, and that is too little.`}`, vars: { k, guess }, map: town(side, names, { [ok ? 'good' : 'now']: run.picks.slice(0, ok ? undefined : -1).map(spot), ...(ok ? {} : { bad: [spot(last)] }) }), ring: edge(side, ring, { picks: run.picks, guess, first: ring[first], ok, thin }) }
              if (ok) break
            }
          }
          if (ok) lo = guess; else hi = guess - 1
          yield { at: ok ? 'yes' : enough ? ['none', 'no'] : ['short', 'no'], say: ok ? `${guess} is possible, so lo goes up to it.` : `${enough ? `No start in the stretch works, so no other one does either` : `Fewer than ${k} places fit, whatever the start`}. hi comes down to ${hi}.`, vars: { k, lo, hi, guess } }
        }
        const good = ring.map((_, i) => walk(ring, around, k, lo, i)).find((r) => r.ok)
        yield { at: 'done', say: `lo and hi have met at ${lo}. That is the largest distance that all carts can keep.`, vars: { k, lo, hi }, map: town(side, names, { good: good.picks.map(spot) }), ring: edge(side, ring, { picks: good.picks, guess: lo, first: good.picks[0] }) }
        return lo
      },
      code: {
        python: `
def widest_choice(side, places, k):
    around = 4 * side
    ring = sorted(way_to(side, x, y) for x, y in places)     #@ unroll
    lo, hi = 1, around // k                       #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                #@ guess
        if fits(ring, around, k, guess):
            lo = guess                            #@ yes
        else:
            hi = guess - 1                        #@ no
    return lo                                     #@ done

def way_to(side, x, y):
    if y == 0:
        return x
    if x == side:
        return side + y
    return 3 * side - x if y == side else 4 * side - y

def fits(ring, around, k, guess):
    n, jump = len(ring), next_far_enough(ring, around, guess)   #@ jump
    cut, thinnest, size = 0, 0, n
    for _ in range(k - 1):
        if jump[cut] - cut < size:
            thinnest, size = cut, jump[cut] - cut #@ thin
        cut = jump[cut]                           #@ cut
    if cut >= n:
        return False                              #@ short
    for first in range(thinnest, thinnest + size):
        at = first                                #@ start
        for _ in range(k):
            at = jump[at]                         #@ step
        if at <= first + n:
            return True                           #@ round
    return False                                  #@ none

def next_far_enough(ring, around, guess):
    twice = ring + [p + around for p in ring]
    jump, to = [], 0
    for p in twice:
        while to < len(twice) and twice[to] < p + guess:
            to += 1
        jump.append(to)
    jump.append(len(twice))
    return jump
`,
        js: `
function widestChoice(side, places, k) {
  const around = 4 * side;
  const ring = places.map(([x, y]) => wayTo(side, x, y)).sort((a, b) => a - b);   //@ unroll
  let lo = 1, hi = Math.floor(around / k);        //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);  //@ guess
    if (fits(ring, around, k, guess)) lo = guess; //@ yes
    else hi = guess - 1;                          //@ no
  }
  return lo;                                      //@ done
}

function wayTo(side, x, y) {
  if (y === 0) return x;
  if (x === side) return side + y;
  return y === side ? 3 * side - x : 4 * side - y;
}

function fits(ring, around, k, guess) {
  const n = ring.length, jump = nextFarEnough(ring, around, guess);   //@ jump
  let cut = 0, thinnest = 0, size = n;
  for (let i = 1; i < k; i++) {
    if (jump[cut] - cut < size) {
      thinnest = cut;                             //@ thin
      size = jump[cut] - cut;                     //@ thin
    }
    cut = jump[cut];                              //@ cut
  }
  if (cut >= n) return false;                     //@ short
  for (let first = thinnest; first < thinnest + size; first++) {
    let at = first;                               //@ start
    for (let i = 0; i < k; i++) at = jump[at];    //@ step
    if (at <= first + n) return true;             //@ round
  }
  return false;                                   //@ none
}

function nextFarEnough(ring, around, guess) {
  const n = ring.length, jump = new Int32Array(2 * n + 1);
  const twice = new Float64Array(2 * n);
  for (let i = 0; i < 2 * n; i++) twice[i] = i < n ? ring[i] : ring[i - n] + around;
  let to = 0;
  for (let i = 0; i < 2 * n; i++) {
    while (to < 2 * n && twice[to] < twice[i] + guess) to++;
    jump[i] = to;
  }
  jump[2 * n] = 2 * n;
  return jump;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int widestChoice(int side, int[][] places, int k) {
    long around = 4L * side;
    long[] ring = new long[places.length];
    for (int i = 0; i < ring.length; i++) ring[i] = wayTo(side, places[i][0], places[i][1]);
    Arrays.sort(ring);                            //@ unroll
    int lo = 1, hi = (int) (around / k);          //@ begin
    while (lo < hi) {
      int guess = lo + (hi - lo + 1) / 2;         //@ guess
      if (fits(ring, around, k, guess)) lo = guess;   //@ yes
      else hi = guess - 1;                        //@ no
    }
    return lo;                                    //@ done
  }

  static long wayTo(long side, int x, int y) {
    if (y == 0) return x;
    if (x == side) return side + y;
    return y == side ? 3 * side - x : 4 * side - y;
  }

  static boolean fits(long[] ring, long around, int k, int guess) {
    int n = ring.length, cut = 0, thinnest = 0, size = n;
    int[] jump = nextFarEnough(ring, around, guess);   //@ jump
    for (int i = 1; i < k; i++) {
      if (jump[cut] - cut < size) {
        thinnest = cut;                           //@ thin
        size = jump[cut] - cut;                   //@ thin
      }
      cut = jump[cut];                            //@ cut
    }
    if (cut >= n) return false;                   //@ short
    for (int first = thinnest; first < thinnest + size; first++) {
      int at = first;                             //@ start
      for (int i = 0; i < k; i++) at = jump[at];  //@ step
      if (at <= first + n) return true;           //@ round
    }
    return false;                                 //@ none
  }

  static int[] nextFarEnough(long[] ring, long around, int guess) {
    int n = ring.length, to = 0;
    int[] jump = new int[2 * n + 1];
    long[] twice = new long[2 * n];
    for (int i = 0; i < 2 * n; i++) twice[i] = i < n ? ring[i] : ring[i - n] + around;
    for (int i = 0; i < 2 * n; i++) {
      while (to < 2 * n && twice[to] < twice[i] + guess) to++;
      jump[i] = to;
    }
    jump[2 * n] = 2 * n;
    return jump;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long wayTo(long long side, int x, int y) {
  if (y == 0) return x;
  if (x == side) return side + y;
  return y == side ? 3 * side - x : 4 * side - y;
}

vector<int> nextFarEnough(const vector<long long>& ring, long long around, int guess) {
  int n = ring.size(), to = 0;
  vector<int> jump(2 * n + 1, 2 * n);
  vector<long long> twice = ring;
  for (long long p : ring) twice.push_back(p + around);
  for (int i = 0; i < 2 * n; i++) {
    while (to < 2 * n && twice[to] < twice[i] + guess) to++;
    jump[i] = to;
  }
  return jump;
}

bool fits(const vector<long long>& ring, long long around, int k, int guess) {
  int n = ring.size(), cut = 0, thinnest = 0, size = n;
  vector<int> jump = nextFarEnough(ring, around, guess);   //@ jump
  for (int i = 1; i < k; i++) {
    if (jump[cut] - cut < size) {
      thinnest = cut;                             //@ thin
      size = jump[cut] - cut;                     //@ thin
    }
    cut = jump[cut];                              //@ cut
  }
  if (cut >= n) return false;                     //@ short
  for (int first = thinnest; first < thinnest + size; first++) {
    int at = first;                               //@ start
    for (int i = 0; i < k; i++) at = jump[at];    //@ step
    if (at <= first + n) return true;             //@ round
  }
  return false;                                   //@ none
}

int widestChoice(int side, const vector<vector<int>>& places, int k) {
  long long around = 4LL * side;
  vector<long long> ring;
  for (auto& p : places) ring.push_back(wayTo(side, p[0], p[1]));
  sort(ring.begin(), ring.end());                 //@ unroll
  int lo = 1, hi = around / k;                    //@ begin
  while (lo < hi) {
    int guess = lo + (hi - lo + 1) / 2;           //@ guess
    if (fits(ring, around, k, guess)) lo = guess; //@ yes
    else hi = guess - 1;                          //@ no
  }
  return lo;                                      //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always takes the first place',
      js: `
function widestChoice(side, places, k) {
  const ring = places.map(([x, y]) => (y === 0 ? x : x === side ? side + y : y === side ? 3 * side - x : 4 * side - y)).sort((a, b) => a - b);
  const fits = (guess) => {
    let count = 1, last = ring[0];
    for (const p of ring) if (p - last >= guess && ring[0] + 4 * side - p >= guess) { count++; last = p; }
    return count >= k;
  };
  let lo = 1, hi = Math.floor(4 * side / k);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (fits(guess)) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Forgets the way from the last to the first',
      js: `
function widestChoice(side, places, k) {
  const ring = places.map(([x, y]) => (y === 0 ? x : x === side ? side + y : y === side ? 3 * side - x : 4 * side - y)).sort((a, b) => a - b);
  const fits = (guess) => {
    let count = 1, last = ring[0];
    for (const p of ring) if (p - last >= guess) { count++; last = p; }
    return count >= k;
  };
  let lo = 1, hi = 2 * side;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (fits(guess)) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Goes along the third and fourth side backwards',
      js: `
function widestChoice(side, places, k) {
  const around = 4 * side, n = places.length;
  const ring = places.map(([x, y]) => (y === 0 ? x : x === side ? side + y : y === side ? 2 * side + x : 3 * side + y)).sort((a, b) => a - b);
  const fits = (guess) => {
    const jump = new Int32Array(2 * n + 1).fill(2 * n), at = (i) => (i < n ? ring[i] : ring[i - n] + around);
    for (let i = 0, to = 0; i < 2 * n; i++) {
      while (to < 2 * n && at(to) < at(i) + guess) to++;
      jump[i] = to;
    }
    for (let first = 0; first < jump[0]; first++) {
      let end = first;
      for (let i = 0; i < k; i++) end = jump[end];
      if (end <= first + n) return true;
    }
    return false;
  };
  let lo = 1, hi = Math.floor(around / k);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (fits(guess)) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Shares the edge evenly',
      js: `
function widestChoice(side, places, k) {
  return Math.floor(4 * side / k);
}
`,
    },
    {
      name: 'Always adds the place farthest away',
      js: `
function widestChoice(side, places, k) {
  const near = places.map(() => Infinity);
  let now = 0, smallest = Infinity;
  for (let count = 1; count < k; count++) {
    let far = 0;
    for (let i = 0; i < places.length; i++) {
      const d = Math.abs(places[i][0] - places[now][0]) + Math.abs(places[i][1] - places[now][1]);
      if (d < near[i]) near[i] = d;
      if (near[i] > near[far]) far = i;
    }
    now = far;
    smallest = Math.min(smallest, near[now]);
  }
  return smallest;
}
`,
    },
    {
      name: 'Notes the way around in 32 bits',
      js: `
function widestChoice(side, places, k) {
  const around = (4 * side) | 0, n = places.length;
  const ring = places.map(([x, y]) => (y === 0 ? x : x === side ? side + y : y === side ? 3 * side - x : 4 * side - y) | 0).sort((a, b) => a - b);
  const fits = (guess) => {
    const jump = new Int32Array(2 * n + 1).fill(2 * n), at = (i) => (i < n ? ring[i] : ring[i - n] + around);
    for (let i = 0, to = 0; i < 2 * n; i++) {
      while (to < 2 * n && at(to) < at(i) + guess) to++;
      jump[i] = to;
    }
    for (let first = 0; first < jump[0]; first++) {
      let end = first;
      for (let i = 0; i < k; i++) end = jump[end];
      if (end <= first + n) return true;
    }
    return false;
  };
  let lo = 1, hi = Math.max(1, Math.floor(around / k));
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (fits(guess)) lo = guess;
    else hi = guess - 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Fixing the first cart', text: 'On a line the first place is always a good choice, as nothing lies before it. On a ring there is no first place. Whichever you fix may be the one that has to stay empty.', wrong: 'Always takes the first place', shows: { side: 6, places: [[0, 0], [2, 0], [6, 1], [6, 2], [6, 6], [2, 6], [0, 4]], k: 4 } },
    { title: 'Leaving the ring open', text: 'After the last cart comes the first one again. If this way is not checked, both may stand close to the same corner, and the answer gets too large.', wrong: 'Forgets the way from the last to the first', shows: { side: 6, places: [[1, 0], [4, 0], [6, 1], [5, 6], [1, 6], [0, 2], [0, 1]], k: 4 } },
    { title: 'Mixing up the direction', text: 'On a walk around the town x falls on the upper side and y falls on the left side. So it is 3 · side − x and 4 · side − y. With a plus the order is turned around there, and wrong places become neighbours.', wrong: 'Goes along the third and fourth side backwards', shows: { side: 7, places: [[7, 5], [4, 0], [0, 5], [6, 7]], k: 4 } },
    { title: 'Taking the farthest place each time', text: 'It feels safe to put each new cart where it is farthest from all others. But the first two already decide where the rest can go, and that may leave only bad places.', wrong: 'Always adds the place farthest away', shows: { side: 6, places: [[6, 1], [0, 0], [5, 6], [1, 0], [0, 4], [6, 0], [1, 6]], k: 4 } },
    { title: 'Trying k = 3 in the same way', text: 'With three carts the best distance can be larger than a side. Then opposite sides matter, where the way through the town is shorter than the one along the edge, and the ring gives wrong answers. That is why the question begins at four.' },
  ],
  questions: [
    { q: 'Why is the street distance the same as the way along the edge?', a: 'Only up to one side, but that is enough here. Round a corner you go a steps on one side and b on the next, and across the town it is also a steps in one direction and b in the other. On opposite sides both ways are at least one side long.' },
    { q: 'Would it work with straight-line distances?', a: 'No. Round a corner the straight line is shorter than the way along the edge, so the ring would no longer show the true distances. The guess still helps, but the check gets harder.' },
    { q: 'Why may the thinnest stretch be used and not just any?', a: 'Any of them would be right, as each one must hold a cart. The thinnest has the fewest starts to try. Together all stretches have at most n places, so one of the k − 1 has at most its equal share.' },
    { q: 'Could I jump over 2, 4, 8 carts at once instead?', a: 'Yes. Put two jumps together to one over two carts, then over four, and so on. That tries all starts in n · log k steps for each guess. It is the better tool if you need to know which starts work, not only whether one does.' },
    { q: 'Why is a place skipped that is too close, and not the one before it?', a: 'Because the carts are put down in one direction. The earlier cart already stands as early as it can. Keeping it and waiting for the next place that is far enough leaves the most room behind it.' },
  ],
  related: ['cut-a-necklace-into-k-even-arcs', 'largest-distance-between-k-places', 'largest-distance-walking-along-streets', 'helpers-on-a-corridor'],
}
