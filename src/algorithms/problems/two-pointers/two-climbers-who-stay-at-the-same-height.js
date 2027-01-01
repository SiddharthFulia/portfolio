const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const metres = (k) => (k === 1 ? '1 metre' : `${k} metres`)
// The outline without its level pieces, and where each corner lies, in metres walked up and down
const corners = (heights) => heights.filter((x, i) => i === 0 || x !== heights[i - 1])
const along = (h) => h.reduce((xs, x, i) => [...xs, i ? xs[i - 1] + Math.abs(x - h[i - 1]) : 0], [])
const ridge = (h, left = [], right = [], look = ['now', 'pair']) => {
  const xs = along(h), points = [...h.map((x, i) => [xs[i], x]), ...left, ...right], n = h.length
  return { points, lines: range(1, n).map((i) => [i - 1, i]), tone: look[0] === look[1] ? { [look[0]]: range(n, points.length) } : { [look[0]]: range(n, n + left.length), [look[1]]: range(n + left.length, points.length) } }
}
const RIDGE = { type: 'plane', label: 'the ridge: metres on the way, height' }

// Most work: big teeth on the left, each of them has to wait for all the small teeth on the right
const teeth = (n) => {
  const m = Math.floor(n / 4) - 1, k = Math.floor((n - 2 - 2 * m) / 2), left = range(0, k).flatMap((i) => [10000 - 2 * (k - i), 2 * (i + 1)]), right = range(0, m).flatMap((i) => [5030 + 30 * i, 2000 + 30 * i])
  return [0, ...left.slice(0, -1), 10000, ...right.reverse(), ...Array(n - 2 * k - 2 * m - 1).fill(0)]
}

// The usual mistakes differ in one line each. This is what they share
const walk = ({ level = false, next = '[i - 1, i + 1]', slope = '[i, i + 1]', fits = '(h[c] > now) === (h[d] > now)', meet = 'a === b', take = 'shift' }) => `
function metresToMeet(heights) {
  const h = ${level ? 'heights' : 'heights.filter((x, i) => i === 0 || x !== heights[i - 1])'};
  const ends = (p, way) => {
    const i = p >> 1;
    return (p % 2 ? ${slope} : ${next}).filter((c) => c >= 0 && c < h.length);
  };
  const place = (p, c, goal) => (h[c] === goal ? 2 * c : p % 2 ? p : (p >> 1) + c);
  const width = 2 * h.length, seen = new Set(), waiting = [[0, 0, width - 2]];
  while (waiting.length > 0) {
    const [metres, a, b] = waiting.${take}();
    if (${meet}) return metres;
    if (seen.has(a * width + b)) continue;
    seen.add(a * width + b);
    const now = a % 2 ? h[b / 2] : h[a / 2];
    for (const c of ends(a, 1)) {
      for (const d of ends(b, -1)) {
        if (!(${fits})) continue;
        const move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now));
        const goal = h[c] > now ? now + move : now - move;
        waiting.push([metres + move, place(a, c, goal), place(b, d, goal)]);
      }
    }
  }
  return -1;
}
`

export default {
  rank: 3015,
  title: 'Two climbers who stay at the same height',
  known: ['dijkstra'],
  also: ['mountain climbing problem', 'two climbers at equal altitude', 'mountain climbers theorem'],
  level: 'very hard',
  sections: ['graph-search'],
  parts: { 'two-pointers': 'two-walkers', 'graph-search': 'states-as-points' },
  tags: ['two pointers', 'graph', 'shortest path', 'heap'],
  topics: ['graphs', 'heaps'],
  about: 'Two climbers start at both feet of a ridge and are always equally high. Find the shortest way to a meeting.',

  task: [
    '`heights` is the outline of a mountain ridge from left to right. From one height to the next it goes up, down or level in a straight line. The first and the last height are 0, and nothing lies lower.',
    'One climber stands at the left end, one at the right end, and they want to meet. At every moment both have to be at the same height: when one goes up, the other one goes up just as far. Each of them may turn round anywhere and as often as needed. On level ground one may walk while the other waits.',
    'Return the smallest number of metres each of them goes up and down until both stand at the same place. Metres up and metres down both count, and the number is the same for both.',
  ],
  call: {
    name: 'metresToMeet',
    takes: { heights: { type: 'int[]', label: 'Heights from left to right', min: 0, max: 10000, least: 2, upTo: 300, most: 9 } },
    gives: 'int',
    valid: ({ heights }) => (heights[0] || heights[heights.length - 1] ? 'The ridge begins and ends at height 0.' : undefined),
  },
  examples: [
    { in: { heights: [0, 5, 3, 5, 1, 5, 0, 2, 0] }, out: 17, why: 'Up 2 and down 2, because the right one has to cross the small hill. Then up 5, down 2, up 2, and down 4 into the dip at height 1, where they meet.' },
    { in: { heights: [0, 3, 1, 4, 0] }, out: 8, why: 'Up 3, down 2 and up 3. The left one crosses its dip, the right one goes back and forth on its slope. They meet at the top.' },
    { in: { heights: [0, 2, 2, 0] }, out: 2, why: 'Both go up 2. The top is level, so they can walk towards each other without going up or down.' },
  ],
  limits: [
    { is: '2 to 300 heights', so: 'At one height each climber can be at 300 places at most. So there are at most 300 · 300 = 90,000 pairs in which one of them stands at a corner.' },
    { is: 'Each height from 0 to 10,000, the first and the last one are 0', so: 'The outline can be almost 3 million metres long, too much for a walk metre by metre. The answer fits into 32 bits.' },
  ],
  hints: [
    'Where one climber can go depends on the other. So look at both together: what do you have to know to say how it can go on?',
    'While both are on slopes there is nothing to decide. They go up or down together until one of them comes to a corner. Only these moments matter.',
    'Take each pair of places as one point of a network and the metres between two moments as the length of a link. Which method finds the shortest way there?',
  ],
  asks: {
    views: { ridge: RIDGE },
    *steps({ heights }) {
      const h = corners(heights), draw = (say, left, right, look) => ({ say, ridge: ridge(h, left ? [left] : [], right ? [right] : [], look) })
      yield draw('A ridge from the side. Each corner has two numbers: metres up and down from the left end, and its height.')
      yield draw('The climbers begin at the two ends, both at height 0.', [0, 0], [26, 0])
      yield draw('Both go up 2 metres. The right one now stands on a small hill.', [2, 2], [24, 2])
      yield draw('This is not allowed: one goes on up to height 4 while the other comes down to 0. Their heights have to be equal all the time.', [4, 4], [22, 0], ['bad', 'bad'])
      yield draw('So both go down to 0 again and then up to 5. That makes 2 + 2 + 5 = 9 metres so far.', [5, 5], [17, 5])
      yield draw('Down 2 and up 2: the left one crosses the gap, the right one goes back and forth. 13 metres.', [9, 5], [17, 5])
      yield draw('After 4 metres down both stand in the dip at height 1. No way is shorter, so return 17.', [13, 1], [13, 1], ['good', 'good'])
    },
  },
  hidden: [
    { name: 'No ridge at all', in: { heights: [0, 0] }, breaks: 'Waiting for the first way up. There is none here, and on level ground they meet without a single metre up or down.', catches: ['Stops where the ground is level'] },
    { name: 'Two tops of the same height', in: { heights: [0, 6, 2, 6, 0] }, breaks: 'Meeting only on the highest point. After 6 metres each stands on a top, and the dip between them is 4 metres away.', catches: ['Meets only at the highest point', 'The longer way decides'] },
    { name: 'A level shoulder on one side', in: { heights: [0, 2, 2, 5, 0] }, breaks: 'Treating a level piece as an end. The left one walks along it while the right one waits at height 2.', catches: ['Stops where the ground is level'] },
    { name: 'Small hills on both sides', in: { heights: [0, 2, 0, 6, 0, 3, 0] }, breaks: 'Never going back. At height 2 the left one is on its hill and the right one has to return to its foot with it.', catches: ['Never walks back', 'The longer way decides'] },
    { name: 'More pieces, fewer metres', in: { heights: [0, 6, 2, 4, 0, 3, 6, 0] }, breaks: 'Counting the pieces of the way in place of its metres. The best way with 6 pieces takes 22 metres, one with 7 pieces only 16.', catches: ['Takes the way with the fewest pieces'] },
    { name: 'Dips of different depth', in: { heights: [0, 5, 3, 0, 4, 1, 5, 0] }, breaks: 'Counting pieces again. This time 6 pieces take 21 metres, and 7 pieces take 16.', catches: ['Takes the way with the fewest pieces'] },
    { name: 'One plain slope', in: { heights: [0, 3, 1, 5, 2, 7, 0] }, breaks: 'Looking only at pairs of corners. The right one has no corner before the top, it always stands somewhere on its slope.', catches: ['Knows only pairs of corners'] },
    { name: 'Corners without a turn', in: { heights: [0, 1, 4, 6, 3, 2, 5, 0] }, breaks: 'Turning at every corner. At heights 1, 4 and 3 the outline goes on in the same direction, and nobody has to turn there.' },
    { name: 'Largest size, teeth on both sides', size: 300, make: 'worst', breaks: 'Walking metre by metre. The shortest way has more than 68 million metres, because the left one needs the whole right side again for each of its teeth.', catches: ['metre-by-metre', 'The longer way decides', 'Never walks back'] },
    { name: 'Largest size, the full height each time', size: 300, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 && i < n - 1 ? 10000 : 0)) }), want: ({ heights }) => (2 * Math.floor((heights.length - 2) / 4) + 1) * 10000, breaks: 'Walking metre by metre between height 0 and 10,000. At every height there are 298 places, and more than a hundred million pairs come before the meeting.', catches: ['metre-by-metre'] },
    { name: 'Largest size, eleven different heights', size: 300, make: (r, n) => ({ heights: range(0, n).map((i) => (i === 0 || i === n - 1 ? 0 : 1000 * r.int(0, 10))) }), breaks: 'Going on from the oldest waiting pair. With so many equal heights there are many ways to a meeting, and the one with the fewest pieces is not the shortest here.', catches: ['metre-by-metre', 'Takes the way with the fewest pieces', 'Stops where the ground is level'] },
    { name: 'Largest size, low hills by chance', size: 300, make: 'random', breaks: 'Going only towards each other. With 300 heights by chance one climber has to turn back for the other again and again.', catches: ['Never walks back', 'Knows only pairs of corners'] },
  ],
  random: (r, n = r.int(2, 9)) => ({ heights: [0, ...r.ints(n - 2, 0, n > 9 ? 100 : 6), 0] }),
  worst: (n) => ({ heights: teeth(n) }),

  approaches: [
    {
      id: 'metre-by-metre',
      name: 'Walk metre by metre with all pairs',
      time: 'O(n² · h)', space: 'O(n² + n · h)',
      cost: 'h is the greatest height. At each of these heights there can be n places for the left and n for the right climber, so up to n² pairs for every metre. With 300 corners and 10,000 metres that can be hundreds of millions.',
      growth: false,
      idea: [
        'Write the outline down metre by metre, so that neighbours differ by exactly 1. Level pieces disappear, because they cost nothing. A moment is then a pair of places with the same height.',
        'In one metre each climber goes one place to the left or to the right. A new pair counts if its two heights are equal again.',
        'Begin with the two ends and find all pairs that can be reached after 1 metre, after 2 metres and so on. Nobody goes back to a pair of the round before. When a pair has the same place twice, they have met.',
      ],
      right: 'All heights are whole numbers, so nobody has to turn between two metres. Each round finds exactly the pairs that cannot be reached with fewer metres: one more metre leads to the next round or back to the round before, and those are left out. It never leads to the same round, because the height changes between even and odd. So the first meeting comes after the fewest metres.',
      use: 'For low hills, or to check a quicker way.',
      views: { ridge: RIDGE, pairs: { type: 'items', label: 'pairs of places after so many metres' } },
      *steps({ heights }) {
        const path = [0]
        for (const x of heights) while (path[path.length - 1] !== x) { const last = path[path.length - 1]; path.push(last < x ? last + 1 : last - 1) }
        const h = corners(heights), size = path.length, top = (i) => path[i] > (path[i - 1] ?? -1) && path[i] > (path[i + 1] ?? -1), dip = (i) => !top(i) && path[i] < (path[i - 1] ?? Infinity) && path[i] < (path[i + 1] ?? Infinity)
        let pairs = [[0, size - 1]], before = new Set(), count = 0
        const draw = (good) => ({ ridge: ridge(h, pairs.filter(([a, b]) => !good || a === b).map(([a]) => [a, path[a]]), pairs.filter(([a, b]) => !good || a === b).map(([, b]) => [b, path[b]]), good ? ['good', 'good'] : undefined), pairs: { cells: pairs.map(([a, b]) => `${a} and ${b}`), tone: good ? { good: pairs.flatMap(([a, b], i) => (a === b ? [i] : [])) } : {} } })
        yield { at: ['path', 'begin'], say: `The outline is ${metres(size - 1)} long. The climbers stand at its ends, at metre 0 and metre ${size - 1}.`, vars: { metres: 0 }, ...draw() }
        while (!pairs.some(([a, b]) => a === b)) {
          const next = [], seen = new Set(before)
          for (const [a, b] of pairs) for (const c of [a - 1, a + 1]) for (const d of [b - 1, b + 1]) if (c >= 0 && d < size && path[c] === path[d] && !seen.has(c * size + d)) { seen.add(c * size + d); next.push([c, d]) }
          before = new Set(pairs.map(([a, b]) => a * size + b))
          pairs = next
          count++
          const turn = pairs.find((p) => p.some((i) => top(i) || dip(i)))
          if (!turn || pairs.some(([a, b]) => a === b)) continue
          const up = turn.some(top)
          yield { at: 'round', say: `${metres(count)}: ${pairs.length === 1 ? 'one pair can be reached' : `${pairs.length} pairs can be reached`}. ${path[turn[0]] === 0 ? `At ${turn.join(' and ')} the height is 0, so both go up` : `At ${turn.join(' and ')} somebody stands ${up ? 'on a top, so both go down' : 'in a dip, so both go up'}`} next.`, vars: { metres: count }, ...draw() }
        }
        const [met] = pairs.find(([a, b]) => a === b)
        yield { at: 'end', say: count ? `After ${metres(count)} both stand at metre ${met}, at height ${path[met]}. They have met, and no earlier round had such a pair.` : 'All is level. They meet without going up or down, so return 0.', vars: { metres: count }, ...draw(true) }
        return count
      },
      code: {
        python: `
def metres_to_meet(heights):
    path = [0]                                                #@ path
    for height in heights:
        while path[-1] != height:
            path.append(path[-1] + (1 if path[-1] < height else -1))

    size, metres = len(path), 0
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
        metres += 1                                           #@ round
    return metres                                             #@ end
`,
        js: `
function metresToMeet(heights) {
  const path = [0];                                       //@ path
  for (const height of heights) {
    while (path[path.length - 1] !== height) {
      const last = path[path.length - 1];
      path.push(last < height ? last + 1 : last - 1);
    }
  }

  const size = path.length;
  const met = (pair) => Math.floor(pair / size) === pair % size;
  let before = new Set(), pairs = new Set([size - 1]), metres = 0;  //@ begin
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
    metres++;                                             //@ round
  }
  return metres;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int metresToMeet(int[] heights) {
    List<Integer> path = new ArrayList<>(List.of(0));       //@ path
    int last = 0;
    for (int height : heights) {
      while (last != height) {
        last += last < height ? 1 : -1;
        path.add(last);
      }
    }

    long size = path.size();
    int metres = 0;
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
      metres++;                                             //@ round
    }
    return metres;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <utility>
#include <vector>
using namespace std;

int metresToMeet(const vector<int>& heights) {
  vector<int> path = {0};                                 //@ path
  for (int height : heights) {
    while (path.back() != height) {
      path.push_back(path.back() + (path.back() < height ? 1 : -1));
    }
  }

  const int size = path.size();
  int metres = 0;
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
    metres++;                                             //@ round
  }
  return metres;                                          //@ end
}
`,
      },
    },
    {
      id: 'from-corner-to-corner',
      name: 'Shortest way from corner to corner',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'At every moment that counts one climber stands at a corner, and the other one at one of at most n places of the same height. So there are at most n² pairs with at most 4 ways on each, and the heap adds the log n.',
      idea: [
        'Leave out level pieces, they cost nothing. Then give every place a number: corner i is 2i, and the slope between corners i and i + 1 is 2i + 1. On a slope the height says exactly where, and the height is known from the one who stands at a corner.',
        'From a pair both go up or both go down, each to one of the corners next to it. The one with the shorter piece gets to its corner, and the other one stays on its slope. That is one link of the network, and its length is the metres they went.',
        'Keep the pairs in a heap and always go on from the one with the fewest metres. The first pair taken out that has the same place twice is the meeting.',
      ],
      right: 'Turning round on a slope only repeats metres, so a shortest way goes from corner moment to corner moment, and the heap finds it as in any network. It always exists: the start has one way on. Every other pair they can reach has two or four, unless it is a meeting. So whoever uses no link twice can leave every pair again, until there is a meeting.',
      use: 'Whenever two things move and depend on each other. Make one point of both, then look for the shortest way.',
      views: { ridge: RIDGE, pairs: { type: 'plane', label: 'pairs: place on the left, place on the right' } },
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
          return { ridge: ridge(h, [[spot(a, now), now]], [[spot(b, now), now]], met ? ['good', 'good'] : undefined), pairs: { points: keys.map(pointOf), lines, tone: met ? { good: way.map(at) } : { kept: open.map(at), pair: fresh.map(at), now: [at(key)] } } }
        }
        yield { at: 'begin', say: `${h.length < heights.length ? 'Level pieces cost nothing, so they are left out. ' : ''}${h.length > 1 ? `The climbers stand at metre 0 and metre ${xs[h.length - 1]} of the outline. This pair is the first point of the network.` : 'What is left is a single place.'}`, vars: { metres: 0 }, ...draw(width - 2) }
        while (waiting.length) {
          waiting.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
          const [sum, a, b] = waiting.shift(), key = a * width + b
          if (a === b) {
            const way = [key]
            while (from.has(way[0])) way.unshift(from.get(way[0]))
            yield { at: ['take', 'end'], say: sum ? `The pair with the fewest metres is a meeting: both stand at metre ${spot(a, heightOf(a, b))}. It took ${metres(sum)}.` : 'Both are at the same place from the beginning. Return 0.', vars: { metres: sum }, ...draw(key, [], way) }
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
          const kinds = [kind(a), kind(b)], stands = (k) => (kinds[0] === k && kinds[1] === k ? 'Both stand' : kinds[0] === k ? 'The left one stands' : 'The right one stands')
          const why = kinds.includes('top') ? `${stands('top')} on a top, so both go down.` : now === 0 ? 'Nothing lies below 0, so both go up.' : kinds.includes('dip') ? `${stands('dip')} in a dip, so both go up.` : 'From here both can go up or down.'
          const last = new Set(fresh.map((k) => least.get(k)))
          yield { at: ['take', 'look', ...(fresh.length ? ['wait'] : [])], say: `${metres(sum)}, height ${now}. ${why} ${fresh.length === 0 ? 'The pairs next to it are known already, with no more metres.' : fresh.length === 1 ? `One new pair, at ${metres([...last][0])}.` : `${fresh.length} new pairs, at ${[...last].join(' and ')} metres.`}`, vars: { metres: sum }, ...draw(key, fresh) }
        }
      },
      code: {
        python: `
import heapq


def metres_to_meet(heights):
    h = [x for i, x in enumerate(heights) if i == 0 or x != heights[i - 1]]  #@ begin
    start = (0, 2 * len(h) - 2)                            #@ begin
    least, waiting = {start: 0}, [(0, *start)]             #@ begin
    while True:
        metres, a, b = heapq.heappop(waiting)              #@ take
        if a == b:
            return metres                                  #@ end
        if metres > least[a, b]:
            continue
        now = h[b // 2] if a % 2 else h[a // 2]            #@ look
        for c in ends(h, a):                               #@ look
            for d in ends(h, b):                           #@ look
                if (h[c] > now) != (h[d] > now):           #@ look
                    continue
                move = min(abs(h[c] - now), abs(h[d] - now))    #@ look
                goal = now + move if h[c] > now else now - move  #@ look
                pair = place(h, a, c, goal), place(h, b, d, goal)  #@ look
                if metres + move < least.get(pair, float("inf")):  #@ look
                    least[pair] = metres + move            #@ wait
                    heapq.heappush(waiting, (metres + move, *pair))  #@ wait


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
function metresToMeet(heights) {
  const h = heights.filter((x, i) => i === 0 || x !== heights[i - 1]);  //@ begin
  const width = 2 * h.length, least = Array(width * width).fill(Infinity);  //@ begin
  const waiting = [[0, 0, width - 2]];                      //@ begin
  least[width - 2] = 0;                                     //@ begin
  while (true) {
    const [metres, a, b] = take(waiting);                   //@ take
    if (a === b) return metres;                             //@ end
    if (metres > least[a * width + b]) continue;
    const now = a % 2 ? h[b / 2] : h[a / 2];                //@ look
    for (const c of ends(h, a)) {                           //@ look
      for (const d of ends(h, b)) {                         //@ look
        if (h[c] > now !== h[d] > now) continue;            //@ look
        const move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now));  //@ look
        const goal = h[c] > now ? now + move : now - move;  //@ look
        const p = place(h, a, c, goal), q = place(h, b, d, goal);  //@ look
        if (metres + move < least[p * width + q]) {         //@ look
          least[p * width + q] = metres + move;             //@ wait
          add(waiting, [metres + move, p, q]);              //@ wait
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

  static int metresToMeet(int[] heights) {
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
      int metres = first[0], a = first[1], b = first[2];      //@ take
      if (a == b) return metres;                              //@ end
      if (metres > least[a][b]) continue;
      int now = a % 2 == 1 ? h[b / 2] : h[a / 2];             //@ look
      for (int c : ends(a)) {                                 //@ look
        for (int d : ends(b)) {                               //@ look
          if (h[c] > now != h[d] > now) continue;             //@ look
          int move = Math.min(Math.abs(h[c] - now), Math.abs(h[d] - now));  //@ look
          int goal = h[c] > now ? now + move : now - move;    //@ look
          int p = place(a, c, goal), q = place(b, d, goal);   //@ look
          if (metres + move < least[p][q]) {                  //@ look
            least[p][q] = metres + move;                      //@ wait
            waiting.add(new int[] {metres + move, p, q});     //@ wait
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

int metresToMeet(const vector<int>& heights) {
  vector<int> h = heights;                                  //@ begin
  h.erase(unique(h.begin(), h.end()), h.end());             //@ begin
  const int width = 2 * h.size();                           //@ begin
  vector<vector<int>> least(width, vector<int>(width, INT_MAX));  //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<>> waiting;  //@ begin
  waiting.push({0, 0, width - 2});                          //@ begin
  least[0][width - 2] = 0;                                  //@ begin
  while (true) {
    auto [metres, a, b] = waiting.top();                    //@ take
    waiting.pop();                                          //@ take
    if (a == b) return metres;                              //@ end
    if (metres > least[a][b]) continue;
    int now = a % 2 ? h[b / 2] : h[a / 2];                  //@ look
    for (int c : ends(h, a)) {                              //@ look
      for (int d : ends(h, b)) {                            //@ look
        if ((h[c] > now) != (h[d] > now)) continue;         //@ look
        int move = min(abs(h[c] - now), abs(h[d] - now));   //@ look
        int goal = h[c] > now ? now + move : now - move;    //@ look
        int p = place(h, a, c, goal), q = place(h, b, d, goal);  //@ look
        if (metres + move < least[p][q]) {                  //@ look
          least[p][q] = metres + move;                      //@ wait
          waiting.push({metres + move, p, q});              //@ wait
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
function metresToMeet(heights) {
  const top = heights.indexOf(Math.max(...heights));
  let left = 0, right = 0;
  for (let i = 1; i < heights.length; i++) {
    const metres = Math.abs(heights[i] - heights[i - 1]);
    if (i <= top) left += metres;
    else right += metres;
  }
  return Math.max(left, right);
}
`,
    },
    { name: 'Never walks back', js: walk({ next: '[i + way]', slope: 'way > 0 ? [i + 1] : [i]' }) },
    { name: 'Takes the way with the fewest pieces', js: walk({}) },
    { name: 'Meets only at the highest point', js: walk({ meet: 'a === b && h[a / 2] === Math.max(...h)' }).replace('const [metres, a, b] =', 'waiting.sort((x, y) => x[0] - y[0]);\n    const [metres, a, b] =') },
    { name: 'Stops where the ground is level', js: walk({ level: true, fits: '(h[c] > now && h[d] > now) || (h[c] < now && h[d] < now)' }).replace('const [metres, a, b] =', 'waiting.sort((x, y) => x[0] - y[0]);\n    const [metres, a, b] =') },
    { name: 'Knows only pairs of corners', js: walk({ fits: 'h[c] === h[d]' }).replace('const [metres, a, b] =', 'waiting.sort((x, y) => x[0] - y[0]);\n    const [metres, a, b] =') },
  ],
  mistakes: [
    { title: 'Adding up one way to the top', text: 'The longer of the two ways to the top is only right when the other side is one plain slope. If both sides have dips, each climber also has to repeat what the other one needs.', wrong: 'The longer way decides', shows: { heights: [0, 2, 0, 6, 0, 3, 0] } },
    { title: 'Only ever walking towards each other', text: 'When one has to go down, the other one often has to go back to where it came from. Both directions have to stay open for both of them.', wrong: 'Never walks back', shows: { heights: [0, 3, 1, 4, 0] } },
    { title: 'Counting pieces', text: 'A plain search in rounds finds the way with the fewest links, so with the fewest moments in which somebody reaches a corner. But the links have different lengths. Take the pair with the fewest metres next, not the oldest one.', wrong: 'Takes the way with the fewest pieces', shows: { heights: [0, 6, 2, 4, 0, 3, 6, 0] } },
    { title: 'Waiting for each other at the top', text: 'With two highest tops of the same height the climbers can stand on one each. Then the dip between them may be nearer than the way to one of the tops.', wrong: 'Meets only at the highest point', shows: { heights: [0, 6, 2, 6, 0] } },
  ],
  questions: [
    { q: 'Why can they never get stuck?', a: 'Count the ways on from a pair. A top and a slope: two ways. Two tops: four. A dip works the same way, upwards. Only the start has a single one. So you can leave every other pair by a link you have not used yet, and the links run out at some time. What is left as an end is a meeting.' },
    { q: 'What if the ends are not the lowest places?', a: 'Then there may be no way at all. With the heights 1, 0, 3, 1 the left one can only begin downwards and the right one only upwards, so neither can take a single step.' },
    { q: 'How do I get the way itself?', a: 'Store for each pair the pair it was reached from, every time a smaller number of metres is written down. From the meeting you can then go back to the start.' },
    { q: 'Do I have to leave out the level pieces?', a: 'You could also add links of length 0 along them. Leaving them out is shorter, and it changes nothing, because one climber can wait while the other walks there.' },
  ],
  related: ['two-walls-that-hold-the-most-water', 'fewest-links-between-two-points', 'measure-with-two-jugs', 'shortest-path-in-a-weighted-graph'],
}
