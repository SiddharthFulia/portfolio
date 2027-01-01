const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const mm = (k) => (k === 1 ? '1 millimetre' : `${k} millimetres`)
// The wire without its level pieces, and where each corner lies, in millimetres up and down along it
const corners = (heights) => heights.filter((x, i) => i === 0 || x !== heights[i - 1])
const along = (h) => h.reduce((xs, x, i) => [...xs, i ? xs[i - 1] + Math.abs(x - h[i - 1]) : 0], [])
const wire = (h, left = [], right = [], look = ['now', 'pair']) => {
  const xs = along(h), points = [...h.map((x, i) => [xs[i], x]), ...left, ...right], n = h.length
  return { points, lines: range(1, n).map((i) => [i - 1, i]), tone: look[0] === look[1] ? { [look[0]]: range(n, points.length) } : { [look[0]]: range(n, n + left.length), [look[1]]: range(n + left.length, points.length) } }
}
const WIRE = { type: 'plane', label: 'the wire: millimetres up and down, height' }

// Most work: big teeth on the left, each of them has to wait for all the small teeth on the right
const teeth = (n) => {
  const m = Math.floor(n / 4) - 1, k = Math.floor((n - 2 - 2 * m) / 2), left = range(0, k).flatMap((i) => [10000 - 2 * (k - i), 2 * (i + 1)]), right = range(0, m).flatMap((i) => [5030 + 30 * i, 2000 + 30 * i])
  return [0, ...left.slice(0, -1), 10000, ...right.reverse(), ...Array(n - 2 * k - 2 * m - 1).fill(0)]
}

// The usual mistakes differ in one line each. This is what they share
const walk = ({ level = false, next = '[i - 1, i + 1]', slope = '[i, i + 1]', fits = '(h[c] > now) === (h[d] > now)', meet = 'a === b', take = 'shift' }) => `
function travelToMeet(heights) {
  const h = ${level ? 'heights' : 'heights.filter((x, i) => i === 0 || x !== heights[i - 1])'};
  const ends = (p, way) => {
    const i = p >> 1;
    return (p % 2 ? ${slope} : ${next}).filter((c) => c >= 0 && c < h.length);
  };
  const place = (p, c, goal) => (h[c] === goal ? 2 * c : p % 2 ? p : (p >> 1) + c);
  const width = 2 * h.length, seen = new Set(), waiting = [[0, 0, width - 2]];
  while (waiting.length > 0) {
    const [travel, a, b] = waiting.${take}();
    if (${meet}) return travel;
    if (seen.has(a * width + b)) continue;
    seen.add(a * width + b);
    const now = a % 2 ? h[b / 2] : h[a / 2];
    for (const c of ends(a, 1)) {
      for (const d of ends(b, -1)) {
        if (!(${fits})) continue;
        const move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now));
        const goal = h[c] > now ? now + move : now - move;
        waiting.push([travel + move, place(a, c, goal), place(b, d, goal)]);
      }
    }
  }
  return -1;
}
`

export default {
  rank: 3015,
  title: 'Two beads that stay at the same height',
  known: ['dijkstra'],
  also: ['mountain climbing problem', 'two climbers at equal altitude', 'mountain climbers theorem'],
  level: 'very hard',
  sections: ['graph-search'],
  parts: { 'two-pointers': 'two-walkers', 'graph-search': 'states-as-points' },
  tags: ['two pointers', 'graph', 'shortest path', 'heap'],
  topics: ['graphs', 'heaps'],
  about: 'Two beads start at both ends of a bent wire and are always equally high. Find the shortest way to a meeting.',

  task: [
    'In a science museum a bent wire runs from the floor up and down and back to the floor. `heights` says how high each corner is, in millimetres, from left to right. Between two corners the wire is straight and goes up, down or level. The first and the last height are 0, and nothing lies lower.',
    'A steel bead sits at each end, and the two shall meet. Two magnets pull them along, and both magnets hang on one level bar. So at every moment the beads are at the same height: when one goes up, the other one goes up just as far. Each of them may turn round anywhere and as often as needed. On a level piece one may slide while the other waits.',
    'Return the smallest number of millimetres each of them goes up and down until both are at the same place. Up and down both count, and the number is the same for both.',
  ],
  call: {
    name: 'travelToMeet',
    takes: { heights: { type: 'int[]', label: 'Heights from left to right', min: 0, max: 10000, least: 2, upTo: 300, most: 9 } },
    gives: 'int',
    valid: ({ heights }) => (heights[0] || heights[heights.length - 1] ? 'The wire begins and ends at height 0.' : undefined),
  },
  examples: [
    { in: { heights: [0, 5, 3, 5, 1, 5, 0, 2, 0] }, out: 17, why: 'Up 2 and down 2, because the right one has to cross the small bump. Then up 5, down 2, up 2, and down 4 into the dip at height 1, where they meet.' },
    { in: { heights: [0, 3, 1, 4, 0] }, out: 8, why: 'Up 3, down 2 and up 3. The left one crosses its dip, the right one slides back and forth on its slope. They meet at the top.' },
    { in: { heights: [0, 2, 2, 0] }, out: 2, why: 'Both go up 2. The top is level, so they can slide towards each other without going up or down.' },
  ],
  limits: [
    { is: '2 to 300 heights', so: 'At one height each bead can be at 300 places at most. So there are at most 300 · 300 = 90,000 pairs in which one of them is at a corner.' },
    { is: 'Each height from 0 to 10,000, the first and the last one are 0', so: 'The wire can go up and down almost 3 million millimetres in all, too much for a search millimetre by millimetre. The answer fits into 32 bits.' },
  ],
  hints: [
    'Where one bead can go depends on the other. So look at both together: what do you have to know to say how it can go on?',
    'While both are on slopes there is nothing to decide. They go up or down together until one of them comes to a corner. Only these moments matter.',
    'Take each pair of places as one point of a network and the millimetres between two moments as the length of a link. Which method finds the shortest way there?',
  ],
  asks: {
    views: { wire: WIRE },
    *steps({ heights }) {
      const h = corners(heights), draw = (say, left, right, look) => ({ say, wire: wire(h, left ? [left] : [], right ? [right] : [], look) })
      yield draw('The wire from the side. Each corner has two numbers: millimetres up and down from the left end, and its height.')
      yield draw('The beads begin at the two ends, both at height 0.', [0, 0], [26, 0])
      yield draw('Both go up 2 millimetres. The right one is now on top of a small bump.', [2, 2], [24, 2])
      yield draw('This is not allowed: one goes on up to height 4 while the other comes down to 0. Their heights have to be equal all the time.', [4, 4], [22, 0], ['bad', 'bad'])
      yield draw('So both go down to 0 again and then up to 5. That makes 2 + 2 + 5 = 9 millimetres so far.', [5, 5], [17, 5])
      yield draw('Down 2 and up 2: the left one crosses the gap, the right one goes back and forth. 13 millimetres.', [9, 5], [17, 5])
      yield draw('After 4 millimetres down both are in the dip at height 1. No way is shorter, so return 17.', [13, 1], [13, 1], ['good', 'good'])
    },
  },
  hidden: [
    { name: 'A wire flat on the floor', in: { heights: [0, 0] }, breaks: 'Waiting for the first way up. There is none here, and on a level wire they meet without a single millimetre up or down.', catches: ['Stops where the wire is level'] },
    { name: 'Two tops of the same height', in: { heights: [0, 6, 2, 6, 0] }, breaks: 'Meeting only on the highest point. After 6 millimetres each is on a top, and the dip between them is 4 millimetres away.', catches: ['Meets only at the highest point', 'The longer way decides'] },
    { name: 'A level shoulder on one side', in: { heights: [0, 2, 2, 5, 0] }, breaks: 'Treating a level piece as an end. The left one slides along it while the right one waits at height 2.', catches: ['Stops where the wire is level'] },
    { name: 'Small bumps on both sides', in: { heights: [0, 2, 0, 6, 0, 3, 0] }, breaks: 'Never going back. At height 2 the left one is on its bump, and the right one has to go back down to the floor with it.', catches: ['Never goes back', 'The longer way decides'] },
    { name: 'More pieces, fewer millimetres', in: { heights: [0, 6, 2, 4, 0, 3, 6, 0] }, breaks: 'Counting the pieces of the way in place of its millimetres. The best way with 6 pieces takes 22 millimetres, one with 7 pieces only 16.', catches: ['Takes the way with the fewest pieces'] },
    { name: 'Dips of different depth', in: { heights: [0, 5, 3, 0, 4, 1, 5, 0] }, breaks: 'Counting pieces again. This time 6 pieces take 21 millimetres, and 7 pieces take 16.', catches: ['Takes the way with the fewest pieces'] },
    { name: 'One plain slope', in: { heights: [0, 3, 1, 5, 2, 7, 0] }, breaks: 'Looking only at pairs of corners. The right one has no corner before the top, it is always somewhere on its slope.', catches: ['Knows only pairs of corners'] },
    { name: 'Corners without a turn', in: { heights: [0, 1, 4, 6, 3, 2, 5, 0] }, breaks: 'Turning at every corner. At heights 1, 4 and 3 the wire goes on in the same direction, and no bead has to turn there.' },
    { name: 'Largest size, teeth on both sides', size: 300, make: 'worst', breaks: 'Going millimetre by millimetre. The shortest way has more than 68 million of them, because the left one needs the whole right side again for each of its teeth.', catches: ['one-millimetre-at-a-time', 'The longer way decides', 'Never goes back'] },
    { name: 'Largest size, the full height each time', size: 300, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 && i < n - 1 ? 10000 : 0)) }), want: ({ heights }) => Math.floor((heights.length - 1) / 2) * 10000, breaks: 'Going millimetre by millimetre between height 0 and 10,000. At every height there are 298 places, and more than a hundred million pairs come before the meeting.', catches: ['one-millimetre-at-a-time'] },
    { name: 'Largest size, eleven different heights', size: 300, make: (r, n) => ({ heights: range(0, n).map((i) => (i === 0 || i === n - 1 ? 0 : 1000 * r.int(0, 10))) }), breaks: 'Going on from the oldest waiting pair. With so many equal heights there are many ways to a meeting, and the one with the fewest pieces is not the shortest here.', catches: ['one-millimetre-at-a-time', 'Takes the way with the fewest pieces', 'Stops where the wire is level'] },
    { name: 'Largest size, low bumps by chance', size: 300, make: 'random', breaks: 'Going only towards each other. With 300 heights by chance one bead has to turn back for the other again and again.', catches: ['Never goes back', 'Knows only pairs of corners'] },
  ],
  random: (r, n = r.int(2, 9)) => ({ heights: [0, ...r.ints(n - 2, 0, n > 9 ? 100 : 6), 0] }),
  worst: (n) => ({ heights: teeth(n) }),

  approaches: [
    {
      id: 'one-millimetre-at-a-time',
      name: 'One millimetre at a time with all pairs',
      time: 'O(n² · h)', space: 'O(n² + n · h)',
      cost: 'h is the greatest height. At each of these heights there can be n places for the left and n for the right bead, so up to n² pairs for every millimetre. With 300 corners and 10,000 millimetres that can be hundreds of millions.',
      growth: false,
      idea: [
        'Write the wire down millimetre by millimetre, so that neighbours differ by exactly 1. Level pieces disappear, because they cost nothing. A moment is then a pair of places with the same height.',
        'In one millimetre each bead goes one place to the left or to the right. A new pair counts if its two heights are equal again.',
        'Begin with the two ends and find all pairs that can be reached after 1 millimetre, after 2 millimetres and so on. No round takes up a pair of the round before. When a pair has the same place twice, they have met.',
      ],
      right: 'All heights are whole numbers, so no bead has to turn between two millimetres. Each round finds exactly the pairs that cannot be reached with fewer millimetres: one more leads to the next round or back to the round before, and those are left out. It never leads to the same round, because the height changes between even and odd. So the first meeting comes after the fewest millimetres.',
      use: 'For a low wire, or to check a quicker way.',
      views: { wire: WIRE, pairs: { type: 'items', label: 'pairs of places after so many millimetres' } },
      *steps({ heights }) {
        const path = [0]
        for (const x of heights) while (path[path.length - 1] !== x) { const last = path[path.length - 1]; path.push(last < x ? last + 1 : last - 1) }
        const h = corners(heights), size = path.length, top = (i) => path[i] > (path[i - 1] ?? -1) && path[i] > (path[i + 1] ?? -1), dip = (i) => !top(i) && path[i] < (path[i - 1] ?? Infinity) && path[i] < (path[i + 1] ?? Infinity)
        let pairs = [[0, size - 1]], before = new Set(), count = 0
        const draw = (good) => ({ wire: wire(h, pairs.filter(([a, b]) => !good || a === b).map(([a]) => [a, path[a]]), pairs.filter(([a, b]) => !good || a === b).map(([, b]) => [b, path[b]]), good ? ['good', 'good'] : undefined), pairs: { cells: pairs.map(([a, b]) => `${a} and ${b}`), tone: good ? { good: pairs.flatMap(([a, b], i) => (a === b ? [i] : [])) } : {} } })
        yield { at: ['path', 'begin'], say: `The wire goes up and down ${mm(size - 1)} in all. The beads are at its ends, at 0 and at ${size - 1}.`, vars: { travel: 0 }, ...draw() }
        while (!pairs.some(([a, b]) => a === b)) {
          const next = [], seen = new Set(before)
          for (const [a, b] of pairs) for (const c of [a - 1, a + 1]) for (const d of [b - 1, b + 1]) if (c >= 0 && d < size && path[c] === path[d] && !seen.has(c * size + d)) { seen.add(c * size + d); next.push([c, d]) }
          before = new Set(pairs.map(([a, b]) => a * size + b))
          pairs = next
          count++
          const turn = pairs.find((p) => p.some((i) => top(i) || dip(i)))
          if (!turn || pairs.some(([a, b]) => a === b)) continue
          const up = turn.some(top)
          yield { at: 'round', say: `${mm(count)}: ${pairs.length === 1 ? 'one pair can be reached' : `${pairs.length} pairs can be reached`}. ${path[turn[0]] === 0 ? `At ${turn.join(' and ')} the height is 0, so both go up` : `At ${turn.join(' and ')} a bead is ${up ? 'on a top, so both go down' : 'in a dip, so both go up'}`} next.`, vars: { travel: count }, ...draw() }
        }
        const [met] = pairs.find(([a, b]) => a === b)
        yield { at: 'end', say: count ? `After ${mm(count)} both are at millimetre ${met} of the wire, at height ${path[met]}. They have met, and no earlier round had such a pair.` : 'All is level. They meet without going up or down, so return 0.', vars: { travel: count }, ...draw(true) }
        return count
      },
      code: {
        python: `
def travel_to_meet(heights):
    path = [0]                                                #@ path
    for height in heights:
        while path[-1] != height:
            path.append(path[-1] + (1 if path[-1] < height else -1))

    size, travel = len(path), 0
    before, pairs = set(), {(0, size - 1)}                    #@ begin
    while all(a != b for a, b in pairs):
        following = set()                                     #@ round
        for a, b in pairs:                                    #@ round
            for c in (a - 1, a + 1):                          #@ round
                for d in (b - 1, b + 1):                      #@ round
                    fits = c >= 0 and d < size and path[c] == path[d]  #@ round
                    if fits and (c, d) not in before:         #@ round
                        following.add((c, d))                 #@ round
        before, pairs = pairs, following                      #@ round
        travel += 1                                           #@ round
    return travel                                             #@ end
`,
        js: `
function travelToMeet(heights) {
  const path = [0];                                       //@ path
  for (const height of heights) {
    while (path[path.length - 1] !== height) {
      const last = path[path.length - 1];
      path.push(last < height ? last + 1 : last - 1);
    }
  }

  const size = path.length;
  const met = (pair) => Math.floor(pair / size) === pair % size;
  let before = new Set(), pairs = new Set([size - 1]), travel = 0;  //@ begin
  while (![...pairs].some(met)) {
    const following = new Set();                          //@ round
    for (const pair of pairs) {                           //@ round
      const a = Math.floor(pair / size), b = pair % size; //@ round
      for (const c of [a - 1, a + 1]) {                   //@ round
        for (const d of [b - 1, b + 1]) {                 //@ round
          const next = c * size + d;                      //@ round
          const fits = c >= 0 && d < size && path[c] === path[d];  //@ round
          if (fits && !before.has(next)) following.add(next);  //@ round
        }
      }
    }
    before = pairs;                                       //@ round
    pairs = following;                                    //@ round
    travel++;                                             //@ round
  }
  return travel;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int travelToMeet(int[] heights) {
    List<Integer> path = new ArrayList<>(List.of(0));       //@ path
    int last = 0;
    for (int height : heights) {
      while (last != height) {
        last += last < height ? 1 : -1;
        path.add(last);
      }
    }

    long size = path.size();
    int travel = 0;
    Set<Long> before = Set.of(), pairs = Set.of(size - 1);  //@ begin
    while (pairs.stream().allMatch(pair -> pair / size != pair % size)) {
      Set<Long> following = new HashSet<>();                //@ round
      for (long pair : pairs) {                             //@ round
        int a = (int) (pair / size), b = (int) (pair % size);  //@ round
        for (int c = a - 1; c <= a + 1; c += 2) {           //@ round
          for (int d = b - 1; d <= b + 1; d += 2) {         //@ round
            if (c < 0 || d >= size) continue;               //@ round
            boolean fits = path.get(c).equals(path.get(d)); //@ round
            long next = c * size + d;                       //@ round
            if (fits && !before.contains(next)) following.add(next);  //@ round
          }
        }
      }
      before = pairs;                                       //@ round
      pairs = following;                                    //@ round
      travel++;                                             //@ round
    }
    return travel;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <utility>
#include <vector>
using namespace std;

int travelToMeet(const vector<int>& heights) {
  vector<int> path = {0};                                 //@ path
  for (int height : heights) {
    while (path.back() != height) {
      path.push_back(path.back() + (path.back() < height ? 1 : -1));
    }
  }

  const int size = path.size();
  int travel = 0;
  set<pair<int, int>> before, pairs = {{0, size - 1}};    //@ begin
  auto apart = [](const pair<int, int>& p) { return p.first != p.second; };
  while (all_of(pairs.begin(), pairs.end(), apart)) {
    set<pair<int, int>> following;                        //@ round
    for (auto [a, b] : pairs) {                           //@ round
      for (int c : {a - 1, a + 1}) {                      //@ round
        for (int d : {b - 1, b + 1}) {                    //@ round
          bool fits = c >= 0 && d < size && path[c] == path[d];  //@ round
          if (fits && !before.count({c, d})) following.insert({c, d});  //@ round
        }
      }
    }
    before = pairs;                                       //@ round
    pairs = following;                                    //@ round
    travel++;                                             //@ round
  }
  return travel;                                          //@ end
}
`,
      },
    },
    {
      id: 'from-corner-to-corner',
      name: 'Shortest way from corner to corner',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'At every moment that counts one bead is at a corner, and the other one at one of at most n places of the same height. So there are at most n² pairs with at most 4 ways on each, and the heap adds the log n.',
      idea: [
        'Leave out level pieces, they cost nothing. Then give every place a number: corner i, counted from 0, gets 2i, and the slope between corners i and i + 1 gets 2i + 1. On a slope the height says exactly where, and the height is known from the bead at a corner.',
        'From a pair both go up or both go down, each to one of the corners next to it. The one with the shorter piece gets to its corner, and the other one stays on its slope. That is one link of the network, and its length is the millimetres they went.',
        'Keep the pairs in a heap and always go on from the one with the fewest millimetres. The first pair taken out that has the same place twice is the meeting.',
      ],
      right: 'Turning round on a slope only repeats millimetres, so a shortest way goes from corner moment to corner moment, and the heap finds it as in any network. It always exists: the start has one way on. Every other pair they can reach has two or four, unless it is a meeting. So a way that uses no link twice can leave every pair again, until there is a meeting.',
      use: 'Whenever two things move and depend on each other. Make one point of both, then look for the shortest way.',
      views: { wire: WIRE, pairs: { type: 'plane', label: 'pairs: place on the left, place on the right' } },
      *steps({ heights }) {
        const h = corners(heights), xs = along(h), width = 2 * h.length, least = new Map([[width - 2, 0]]), from = new Map(), done = new Set(), waiting = [[0, 0, width - 2]]
        const ends = (p) => { const i = p >> 1; return p % 2 ? [i, i + 1] : [i - 1, i + 1].filter((c) => c >= 0 && c < h.length) }
        const place = (p, c, goal) => (h[c] === goal ? 2 * c : p % 2 ? p : (p >> 1) + c)
        const heightOf = (a, b) => (a % 2 ? h[b >> 1] : h[a >> 1]), spot = (p, now) => (p % 2 ? xs[p >> 1] + Math.abs(now - h[p >> 1]) : xs[p >> 1])
        const kind = (p) => { if (p % 2) return ''; const near = ends(p), i = p >> 1; return near.every((c) => h[c] < h[i]) ? 'top' : near.every((c) => h[c] > h[i]) ? 'dip' : 'corner' }
        const pointOf = (key) => { const a = Math.floor(key / width), b = key % width, now = heightOf(a, b); return [spot(a, now), spot(b, now)] }
        const draw = (key, fresh = [], way = []) => {
          const keys = [...least.keys()], a = Math.floor(key / width), b = key % width, now = heightOf(a, b), at = (k) => keys.indexOf(k), met = way.length > 0
          const lines = [...from].map(([k, f]) => [at(f), at(k), ...(way.includes(k) ? ['good'] : [])])
          const open = keys.filter((k) => !done.has(k) && k !== key && !fresh.includes(k))
          return { wire: wire(h, [[spot(a, now), now]], [[spot(b, now), now]], met ? ['good', 'good'] : undefined), pairs: { points: keys.map(pointOf), lines, tone: met ? { good: way.map(at) } : { kept: open.map(at), pair: fresh.map(at), now: [at(key)] } } }
        }
        yield { at: 'begin', say: `${h.length < heights.length ? 'Level pieces cost nothing, so they are left out. ' : ''}${h.length > 1 ? `The beads are at millimetre 0 and millimetre ${xs[h.length - 1]} of the wire. This pair is the first point of the network.` : 'What is left is a single place.'}`, vars: { travel: 0 }, ...draw(width - 2) }
        while (waiting.length) {
          waiting.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
          const [sum, a, b] = waiting.shift(), key = a * width + b
          if (a === b) {
            const way = [key]
            while (from.has(way[0])) way.unshift(from.get(way[0]))
            yield { at: ['take', 'end'], say: sum ? `The pair with the fewest millimetres is a meeting: both are at millimetre ${spot(a, heightOf(a, b))}. It took ${mm(sum)}.` : 'Both are at the same place from the beginning. Return 0.', vars: { travel: sum }, ...draw(key, [], way) }
            return sum
          }
          if (sum > least.get(key)) continue
          const now = heightOf(a, b), fresh = []
          for (const c of ends(a)) for (const d of ends(b)) {
            if ((h[c] > now) !== (h[d] > now)) continue
            const move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now)), goal = h[c] > now ? now + move : now - move, pair = place(a, c, goal) * width + place(b, d, goal)
            if (sum + move >= (least.get(pair) ?? Infinity)) continue
            least.set(pair, sum + move)
            from.set(pair, key)
            waiting.push([sum + move, Math.floor(pair / width), pair % width])
            if (!fresh.includes(pair)) fresh.push(pair)
          }
          done.add(key)
          const kinds = [kind(a), kind(b)], who = (k) => (kinds[0] === k && kinds[1] === k ? 'Both are' : kinds[0] === k ? 'The left one is' : 'The right one is')
          const why = kinds.includes('top') ? `${who('top')} on a top, so both go down.` : now === 0 ? 'Nothing lies below 0, so both go up.' : kinds.includes('dip') ? `${who('dip')} in a dip, so both go up.` : 'From here both can go up or down.'
          const last = new Set(fresh.map((k) => least.get(k)))
          yield { at: ['take', 'look', ...(fresh.length ? ['wait'] : [])], say: `${mm(sum)}, height ${now}. ${why} ${fresh.length === 0 ? 'The pairs next to it are known already, with no more millimetres.' : fresh.length === 1 ? `One new pair, at ${mm([...last][0])}.` : `${fresh.length} new pairs, at ${[...last].join(' and ')} millimetres.`}`, vars: { travel: sum }, ...draw(key, fresh) }
        }
      },
      code: {
        python: `
import heapq


def travel_to_meet(heights):
    h = [x for i, x in enumerate(heights) if i == 0 or x != heights[i - 1]]  #@ begin
    start = (0, 2 * len(h) - 2)                            #@ begin
    least, waiting = {start: 0}, [(0, *start)]             #@ begin
    while True:
        travel, a, b = heapq.heappop(waiting)              #@ take
        if a == b:
            return travel                                  #@ end
        if travel > least[a, b]:
            continue
        now = h[b // 2] if a % 2 else h[a // 2]            #@ look
        for c in ends(h, a):                               #@ look
            for d in ends(h, b):                           #@ look
                if (h[c] > now) != (h[d] > now):           #@ look
                    continue
                move = min(abs(h[c] - now), abs(h[d] - now))    #@ look
                goal = now + move if h[c] > now else now - move  #@ look
                pair = place(h, a, c, goal), place(h, b, d, goal)  #@ look
                if travel + move < least.get(pair, float("inf")):  #@ look
                    least[pair] = travel + move            #@ wait
                    heapq.heappush(waiting, (travel + move, *pair))  #@ wait


def ends(h, p):
    i = p // 2
    if p % 2:
        return [i, i + 1]
    return [c for c in (i - 1, i + 1) if 0 <= c < len(h)]


def place(h, p, c, goal):
    if h[c] == goal:
        return 2 * c
    return p if p % 2 else p // 2 + c
`,
        js: `
function travelToMeet(heights) {
  const h = heights.filter((x, i) => i === 0 || x !== heights[i - 1]);  //@ begin
  const width = 2 * h.length, least = Array(width * width).fill(Infinity);  //@ begin
  const waiting = [[0, 0, width - 2]];                      //@ begin
  least[width - 2] = 0;                                     //@ begin
  while (true) {
    const [travel, a, b] = take(waiting);                   //@ take
    if (a === b) return travel;                             //@ end
    if (travel > least[a * width + b]) continue;
    const now = a % 2 ? h[b / 2] : h[a / 2];                //@ look
    for (const c of ends(h, a)) {                           //@ look
      for (const d of ends(h, b)) {                         //@ look
        if (h[c] > now !== h[d] > now) continue;            //@ look
        const move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now));  //@ look
        const goal = h[c] > now ? now + move : now - move;  //@ look
        const p = place(h, a, c, goal), q = place(h, b, d, goal);  //@ look
        if (travel + move < least[p * width + q]) {         //@ look
          least[p * width + q] = travel + move;             //@ wait
          add(waiting, [travel + move, p, q]);              //@ wait
        }
      }
    }
  }
}

function ends(h, p) {
  const i = p >> 1;
  if (p % 2) return [i, i + 1];
  return [i - 1, i + 1].filter((c) => c >= 0 && c < h.length);
}

function place(h, p, c, goal) {
  if (h[c] === goal) return 2 * c;
  return p % 2 ? p : (p >> 1) + c;
}

function add(heap, item) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1][0] > item[0]) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = item;
}

function take(heap) {
  const first = heap[0], item = heap.pop();
  if (heap.length === 0) return first;
  let i = 0;
  for (let c = 1; c < heap.length; c = 2 * i + 1) {
    if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
    if (heap[c][0] >= item[0]) break;
    heap[i] = heap[c];
    i = c;
  }
  heap[i] = item;
  return first;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] h;

  static int travelToMeet(int[] heights) {
    h = new int[heights.length];                              //@ begin
    int n = 1;                                                //@ begin
    for (int x : heights) if (x != h[n - 1]) h[n++] = x;      //@ begin
    h = Arrays.copyOf(h, n);                                  //@ begin
    int[][] least = new int[2 * n][2 * n];                    //@ begin
    for (int[] row : least) Arrays.fill(row, Integer.MAX_VALUE);  //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);  //@ begin
    waiting.add(new int[] {0, 0, 2 * n - 2});                 //@ begin
    least[0][2 * n - 2] = 0;                                  //@ begin
    while (true) {
      int[] first = waiting.poll();                           //@ take
      int travel = first[0], a = first[1], b = first[2];      //@ take
      if (a == b) return travel;                              //@ end
      if (travel > least[a][b]) continue;
      int now = a % 2 == 1 ? h[b / 2] : h[a / 2];             //@ look
      for (int c : ends(a)) {                                 //@ look
        for (int d : ends(b)) {                               //@ look
          if (h[c] > now != h[d] > now) continue;             //@ look
          int move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now));  //@ look
          int goal = h[c] > now ? now + move : now - move;    //@ look
          int p = place(a, c, goal), q = place(b, d, goal);   //@ look
          if (travel + move < least[p][q]) {                  //@ look
            least[p][q] = travel + move;                      //@ wait
            waiting.add(new int[] {travel + move, p, q});     //@ wait
          }
        }
      }
    }
  }

  static int[] ends(int p) {
    int i = p / 2;
    if (p % 2 == 1) return new int[] {i, i + 1};
    if (i == 0) return new int[] {1};
    if (i == h.length - 1) return new int[] {i - 1};
    return new int[] {i - 1, i + 1};
  }

  static int place(int p, int c, int goal) {
    if (h[c] == goal) return 2 * c;
    return p % 2 == 1 ? p : p / 2 + c;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> ends(const vector<int>& h, int p) {
  int i = p / 2;
  if (p % 2) return {i, i + 1};
  if (i == 0) return {1};
  if (i == (int)h.size() - 1) return {i - 1};
  return {i - 1, i + 1};
}

int place(const vector<int>& h, int p, int c, int goal) {
  if (h[c] == goal) return 2 * c;
  return p % 2 ? p : p / 2 + c;
}

int travelToMeet(const vector<int>& heights) {
  vector<int> h = heights;                                  //@ begin
  h.erase(unique(h.begin(), h.end()), h.end());             //@ begin
  const int width = 2 * h.size();                           //@ begin
  vector<vector<int>> least(width, vector<int>(width, INT_MAX));  //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<>> waiting;  //@ begin
  waiting.push({0, 0, width - 2});                          //@ begin
  least[0][width - 2] = 0;                                  //@ begin
  while (true) {
    auto [travel, a, b] = waiting.top();                    //@ take
    waiting.pop();                                          //@ take
    if (a == b) return travel;                              //@ end
    if (travel > least[a][b]) continue;
    int now = a % 2 ? h[b / 2] : h[a / 2];                  //@ look
    for (int c : ends(h, a)) {                              //@ look
      for (int d : ends(h, b)) {                            //@ look
        if ((h[c] > now) != (h[d] > now)) continue;         //@ look
        int move = min(abs(h[c] - now), abs(h[d] - now));   //@ look
        int goal = h[c] > now ? now + move : now - move;    //@ look
        int p = place(h, a, c, goal), q = place(h, b, d, goal);  //@ look
        if (travel + move < least[p][q]) {                  //@ look
          least[p][q] = travel + move;                      //@ wait
          waiting.push({travel + move, p, q});              //@ wait
        }
      }
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'The longer way decides',
      js: `
function travelToMeet(heights) {
  const top = heights.indexOf(Math.max(...heights));
  let left = 0, right = 0;
  for (let i = 1; i < heights.length; i++) {
    const travel = Math.abs(heights[i] - heights[i - 1]);
    if (i <= top) left += travel;
    else right += travel;
  }
  return Math.max(left, right);
}
`,
    },
    { name: 'Never goes back', js: walk({ next: '[i + way]', slope: 'way > 0 ? [i + 1] : [i]' }) },
    { name: 'Takes the way with the fewest pieces', js: walk({}) },
    { name: 'Meets only at the highest point', js: walk({ meet: 'a === b && h[a / 2] === Math.max(...h)' }).replace('const [travel, a, b] =', 'waiting.sort((x, y) => x[0] - y[0]);\n    const [travel, a, b] =') },
    { name: 'Stops where the wire is level', js: walk({ level: true, fits: '(h[c] > now && h[d] > now) || (h[c] < now && h[d] < now)' }).replace('const [travel, a, b] =', 'waiting.sort((x, y) => x[0] - y[0]);\n    const [travel, a, b] =') },
    { name: 'Knows only pairs of corners', js: walk({ fits: 'h[c] === h[d]' }).replace('const [travel, a, b] =', 'waiting.sort((x, y) => x[0] - y[0]);\n    const [travel, a, b] =') },
  ],
  mistakes: [
    { title: 'Adding up one way to the top', text: 'The longer of the two ways to the top is only right when the other side is one plain slope. If both sides have dips, each bead also has to repeat what the other one needs.', wrong: 'The longer way decides', shows: { heights: [0, 2, 0, 6, 0, 3, 0] } },
    { title: 'Only ever sliding towards each other', text: 'When one has to go down, the other one often has to go back to where it came from. Both directions have to stay open for both of them.', wrong: 'Never goes back', shows: { heights: [0, 3, 1, 4, 0] } },
    { title: 'Counting pieces', text: 'A plain search in rounds finds the way with the fewest links, so with the fewest moments in which a bead reaches a corner. But the links have different lengths. Take the pair with the fewest millimetres next, not the oldest one.', wrong: 'Takes the way with the fewest pieces', shows: { heights: [0, 6, 2, 4, 0, 3, 6, 0] } },
    { title: 'Waiting for each other at the top', text: 'With two highest tops of the same height the beads can be on one each. Then the dip between them may be nearer than the way to one of the tops.', wrong: 'Meets only at the highest point', shows: { heights: [0, 6, 2, 6, 0] } },
  ],
  questions: [
    { q: 'Why can they never get stuck?', a: 'Count the ways on from a pair. A top and a slope: two ways. Two tops: four. A dip works the same way, upwards. Only the start has a single one. So you can leave every other pair by a link you have not used yet, and the links run out at some time. What is left as an end is a meeting.' },
    { q: 'What if the ends are not the lowest places?', a: 'Then there may be no way at all. With the heights 1, 0, 3, 1 the left one can only begin downwards and the right one only upwards, so neither can take a single step.' },
    { q: 'How do I get the way itself?', a: 'Store for each pair the pair it was reached from, every time a smaller number of millimetres is written down. From the meeting you can then go back to the start.' },
    { q: 'Do I have to leave out the level pieces?', a: 'You could also add links of length 0 along them. Leaving them out is shorter, and it changes nothing, because one bead can wait while the other slides there.' },
  ],
  related: ['two-walls-that-hold-the-most-water', 'fewest-links-between-two-points', 'measure-with-two-jugs', 'shortest-path-in-a-weighted-graph'],
}
