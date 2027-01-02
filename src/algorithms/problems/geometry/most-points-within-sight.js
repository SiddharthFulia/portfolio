const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const some = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const half = (x, y) => (y < 0 || (y === 0 && x < 0) ? 1 : 0)
// Is the way q within the view if its right edge runs along the way p?
function seen(p, q, [a, b]) {
  const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0], sides = half(x, y) - half(a, b)
  return sides !== 0 ? sides < 0 : x * b - y * a >= 0
}
const waysOf = (mast, animals) => animals.map(([x, y]) => [x - mast[0], y - mast[1]])
const atMast = ([x, y]) => x === 0 && y === 0
// Point 0 is the mast, animal i is point i + 1
const map = (mast, animals, { rays = [], tone = {} } = {}) => ({ points: [mast, ...animals], lines: rays.map(([i, look]) => [0, i + 1, look]), tone: { kept: [0], ...Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map((i) => i + 1)])) } })
const FIELD = { field: { type: 'plane', label: 'the mast and the animals' } }
// The animal on the right edge is now, the others in view get another colour
function look(mast, animals, first, view, good = 'pair') {
  const ways = waysOf(mast, animals), here = range(0, ways.length).filter((i) => atMast(ways[i])), others = range(0, ways.length).filter((i) => i !== first && !atMast(ways[i]) && seen(ways[first], ways[i], view))
  return { all: [first, ...others, ...here], picture: map(mast, animals, { rays: [...others.map((i) => [i, good]), [first, good === 'good' ? 'good' : 'now']], tone: good === 'good' ? { good: [first, ...others, ...here] } : { now: [first], pair: [...others, ...here] } }) }
}

export default {
  rank: 30013,
  title: 'Most points within sight',
  known: ['polar angle sort', 'dot product', 'cross product'],
  also: ['maximum number of visible points', 'field of view', 'most points in a wedge', 'rotating camera'],
  level: 'hard',
  sections: ['sliding-window', 'sorting'],
  parts: { geometry: 'turning-and-sweeping', 'sliding-window': 'longest-window', sorting: 'custom-order' },
  tags: ['geometry', 'sorting', 'sliding window', 'two pointers'],
  topics: ['sorting'],
  about: 'A camera turns around one point with a fixed angle of view. How many of 100,000 points fit into it at once at most?',

  task: [
    'A wildlife camera on a `mast` can be turned to any direction. How wide it sees is given by an arrow `view = [a, b]`: if the right edge of the picture points straight to the right, along `[1, 0]`, the left edge points along `[a, b]`. So `[1, 1]` is a view of 45 degrees, `[0, 1]` one of 90 and `[0, -1]` one of 270.',
    '`animals` holds places `[x, y]`, several of them may be equal. An animal on an edge of the view is seen, however far away it is, and no animal hides another one. Those that stand right at the mast are seen from every direction.',
    'Return the largest number of animals the camera can see at once.',
  ],
  call: {
    name: 'mostInSight',
    takes: {
      mast: { type: 'int[]', label: 'Place of the mast', min: -500000, max: 500000, least: 2, upTo: 2, most: 2 },
      view: { type: 'int[]', label: 'Left edge of the view', min: -1000, max: 1000, least: 2, upTo: 2, most: 2 },
      animals: { type: 'int[][]', label: 'Places of the animals', min: -500000, max: 500000, least: 1, upTo: 100000, wide: 2, most: 7 },
    },
    gives: 'int',
    valid({ view, animals }) {
      if (view[0] === 0 && view[1] === 0) return 'The view needs a direction, so [0, 0] is not possible.'
      if (animals.some((p) => p.length !== 2)) return 'Every animal needs exactly two numbers, x and y.'
    },
  },
  examples: [
    { in: { mast: [5, 3], view: [2, 3], animals: [[7, 6], [2, 1], [8, 3], [1, 3], [6, 0], [2, 4]] }, out: 3, why: 'The view is about 56 degrees wide. Turned to the left it holds (2, 4), (1, 3) and (2, 1).' },
    { in: { mast: [2, 2], view: [0, 2], animals: [[2, 2], [5, 2], [2, 6], [4, 4], [0, 1]] }, out: 4, why: 'Between straight right and straight up there are three animals, two of them exactly on the edges. The one at the mast counts as well.' },
    { in: { mast: [5, 4], view: [0, -3], animals: [[8, 4], [6, 7], [1, 7], [1, 1], [6, 1]] }, out: 4, why: 'The view is 270 degrees wide. The five animals stand about 72 degrees apart, so one always falls into the blind quarter.' },
    { in: { mast: [1, 1], view: [4, 0], animals: [[3, 2], [5, 3], [7, 4], [2, 3]] }, out: 3, why: 'A view of 0 degrees is a single ray. Three animals stand on one.' },
  ],
  limits: [
    { is: '1 to 100,000 animals', so: 'Trying each animal on the edge and looking at all others takes 10 billion looks. Sorting once is fine.' },
    { is: 'x and y from -500,000 to 500,000', so: 'Two directions can differ by less than a billionth of a degree. Rounded angles cannot tell whether an animal is just on the edge.' },
    { is: 'a and b from -1,000 to 1,000', so: 'Multiplied with a product of two ways the numbers reach almost 3 quadrillion. That needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'Turn a good view slowly to the left, until an animal is about to leave it. Where is this animal, and have you lost any?',
    'So one animal is on the right edge, and only n views are left to try. Sort the animals by direction. Which ones does a view hold then?',
    'They are neighbours in the sorted circle. When the right edge goes on to the next animal, the left edge can only go on as well. For the last ones it continues at the front of the list.',
  ],
  asks: {
    views: FIELD,
    *steps({ mast, view, animals }) {
      yield { say: 'The camera stands at (5, 3), with six animals around it. The view [2, 3] is about 56 degrees wide.', field: map(mast, animals) }
      yield { say: 'With the right edge at (8, 3) it sees two animals. (7, 6) lies exactly on the left edge and counts.', field: look(mast, animals, 2, view).picture }
      yield { say: 'Turned to (6, 0), straight downwards, there is only this one.', field: look(mast, animals, 4, view).picture }
      yield { say: 'With the right edge at (2, 4) three animals are in the picture. There is no better direction, so the answer is 3.', field: look(mast, animals, 5, view, 'good').picture }
    },
  },
  hidden: [
    { name: 'Everybody at the mast', in: { mast: [-4, 7], view: [5, 2], animals: [[-4, 7], [-4, 7], [-4, 7]] }, breaks: 'A list of directions that is empty. All three animals are seen, whatever the camera does.', catches: ['Forgets the animals at the mast'] },
    { name: 'A single animal', in: { mast: [2, 2], view: [1, 0], animals: [[-3, 5]] }, breaks: 'A window that compares the animal with itself and runs on. One is in sight here, not none and not two.' },
    { name: 'Right beside the mast', in: { mast: [4, 4], view: [1, 1], animals: [[5, 4], [1, 1], [4, 5], [1, 2], [2, 1]] }, breaks: 'Testing x or y alone for “at the mast”. (5, 4) shares its y and (4, 5) its x, but both have a direction. Best are the three at the lower left.' },
    { name: 'Two on the same ray', in: { mast: [0, 0], view: [3, 0], animals: [[2, -1], [-2, 1], [6, -3], [-1, -2]] }, breaks: 'A view of 0 degrees, and animals straight behind the camera. (2, −1) and (6, −3) share a ray, (−2, 1) is on the other side.', catches: ['Looks at lines instead of rays'] },
    { name: 'Straight ahead and straight behind', in: { mast: [1, 4], view: [-1000, 0], animals: [[3, 1], [-1, 7], [3, 6]] }, breaks: 'A view of exactly 180 degrees, where a cross product is 0. (3, 1) and (−1, 7) are on the two edges, with (3, 6) between them.', catches: ['Leaves out animals on the left edge', 'Compares rounded angles as they are'] },
    { name: 'Across the seam', in: { mast: [0, 0], view: [1, 1], animals: [[-5, 1], [-5, -1], [-6, 2], [3, 4], [4, 3]] }, breaks: 'Angles that jump from 180 to −180 degrees. The three animals on the left stand on both sides of this jump.', catches: ['Does not go over the seam'] },
    { name: 'A very wide view', in: { mast: [3, 3], view: [5, -1], animals: [[6, 4], [1, 9], [0, 2], [4, -2], [7, 3]] }, breaks: 'Taking the smaller angle between two arrows. This one is the long way round, almost 349 degrees, and holds everything.', catches: ['Takes the smaller angle of the view'] },
    { name: 'A bit more than half', in: { mast: [0, 0], view: [-3, -2], animals: [[4, 1], [-1, 3], [-3, -1], [1, -4], [-5, 2]] }, breaks: 'The same for a view of 214 degrees. From (4, 1) it reaches over (−1, 3) and (−5, 2) to (−3, −1).', catches: ['Takes the smaller angle of the view'] },
    { name: 'Exactly on the edge', in: { mast: [20, 30], view: [4, 3], animals: [[13, 26], [4, -7], [14, 23], [23, 22], [25, 32]] }, breaks: 'Comparing rounded angles. With the right edge at (13, 26) the left one runs exactly through (4, −7). Decimals may miss that by a hair.', catches: ['Leaves out animals on the left edge', 'Compares rounded angles as they are'] },
    { name: 'A hair’s breadth too wide', in: { mast: [-500000, -500000], view: [961, 939], animals: [[446856, -309607], [-24569, 197112]] }, breaks: 'Any tolerance for angles, even a quadrillionth. The second one stands just outside: the two products of the test differ by 1.', catches: ['Allows a tolerance for angles'] },
    { name: 'Three hundred narrow calls', size: 600, make: (r, n) => ({ mast: [-4, 6], view: [0, 1], animals: r.shuffle(range(0, n).map((i) => { const k = 499000 + (i >> 1); return i % 2 ? [-k - 4, k + 7] : [k - 4, k + 5] })) }), breaks: 'A tolerance again. Every animal on the right has 300 others close to its left edge, and exactly half of the 600 fit into one view.', catches: ['Allows a tolerance for angles'] },
    { name: 'Largest size, two narrow bundles', size: 100000, make: (r, n) => ({ mast: [0, 0], view: [0, 1], animals: r.shuffle(range(0, n).map((i) => { const k = 449000 + (i >> 1); return i % 2 ? [-k, k + 1] : [k, k - 1] })) }), want: ({ animals }) => animals.length / 2, breaks: 'Looking at all others for each animal, 10 billion looks. And a tolerance, once more: about half of the animals fit, not a few more.', catches: ['every-edge', 'Allows a tolerance for angles'] },
    { name: 'Largest size, four rays', size: 100000, make: (r, n) => ({ mast: [500, -700], view: [0, 1000], animals: r.list(n, () => { const k = r.int(1, 60000), [x, y] = r.pick([[-3, -7], [-3, -7], [7, -3], [7, -3], [3, 7], [-7, 3]]); return [500 + k * x, k * y - 700] }) }), want: ({ animals }) => { const c = [0, 0, 0, 0]; for (const [x, y] of animals) c[y < -700 ? (x < 500 ? 0 : 1) : x > 500 ? 2 : 3]++; return Math.max(c[0] + c[1], c[1] + c[2], c[2] + c[3], c[3] + c[0]) }, breaks: 'Thousands of animals in one direction, and those of the next ray exactly on the edge. Decimals miss the best of these edges by a hair.', catches: ['every-edge', 'Leaves out animals on the left edge', 'Compares rounded angles as they are'] },
    { name: 'Largest size, everything in view', size: 100000, make: (r, n) => ({ mast: [500000, -500000], view: [1000, -1], animals: [[-500000, -500000], [500000, 500000], ...r.list(n - 2, () => [r.int(-500000, 500000), r.int(-500000, 500000)])] }), want: ({ animals }) => animals.length, breaks: 'A view that is never full. The left edge goes once round the circle, and must not count anybody twice.', catches: ['every-edge'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Starting to count again at each animal. The views hold thousands of them, so that is far too much work.', catches: ['every-edge'] },
  ],
  random(r, n) {
    if (n) return { mast: [r.int(-1000, 1000), r.int(-1000, 1000)], view: [r.int(-1000, 1000), r.int(1, 1000)], animals: r.list(n, () => [r.int(-500000, 500000), r.int(-500000, 500000)]) }
    const mast = [r.int(2, 6), r.int(2, 6)]
    return { mast, view: r.pick([[1, 1], [0, 1], [0, 2], [-1, 1], [-3, 0], [0, -1], [-1, -1], [2, 1], [1, 3], [5, 0], [1, 2], [2, -1]]), animals: r.list(r.int(3, 7), () => (r.chance(0.08) ? mast : [r.int(0, 8), r.int(0, 8)])) }
  },
  worst: (n) => ({ mast: [0, 0], view: [-1, 1], animals: range(0, n).map((i) => { const w = (2 * Math.PI * ((i * 7919 + 1) % n)) / n; return [Math.round(499999 * Math.cos(w)), Math.round(499999 * Math.sin(w))] }) }),

  approaches: [
    {
      id: 'every-edge',
      name: 'Put every animal on the right edge once',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n animals all n are looked at, with six products of two numbers each time. For 100,000 animals that is 10 billion looks.',
      idea: [
        'Infinitely many directions are possible, but only few are worth a try. Turn a good view to the left until the first animal touches the right edge. Nobody was lost on the way, and on the left somebody may have come in. So there is always a best view with an animal on its right edge.',
        'For such a view ask each animal whether it is inside. Seen along the way p to the edge, the way q lies at the arrow `(p · q, p × q)`, with the dot product and the cross product. This arrow has to come before `[a, b]` when you start at `[1, 0]` and turn left.',
        'Which of two arrows comes first? Those in the upper half come before those in the lower half. Within one half the sign of their cross product tells it. All of this happens in whole numbers.',
      ],
      right: 'The arrow `(p · q, p × q)` is the way q, turned so that p points to the right, and made longer by the length of p. So its angle is exactly the angle from p to q, and comparing it with `[a, b]` is the question of the task. Since a best view with an animal on the right edge exists, the largest of the n counts is the answer.',
      use: 'For up to a few thousand animals, and to test the sorted way.',
      views: FIELD,
      *steps({ mast, view, animals }) {
        const ways = waysOf(mast, animals), here = ways.filter(atMast).length
        let most = here
        yield { at: 'here', say: here ? `${some(here, 'animal stands', 'animals stand')} right at the mast and ${here === 1 ? 'is' : 'are'} always seen.` : 'Nobody stands right at the mast. So the camera begins with 0.', vars: { here, most }, field: map(mast, animals, { tone: { good: range(0, ways.length).filter((i) => atMast(ways[i])) } }) }
        for (let i = 0; i < ways.length; i++) {
          if (atMast(ways[i])) continue
          const { all, picture } = look(mast, animals, i, view), better = all.length > most
          most = Math.max(most, all.length)
          yield { at: ['count', 'most'], say: `Right edge at ${name(animals[i])}: the camera sees ${some(all.length, 'animal')}. ${better ? 'That is the most so far.' : 'That is not better.'}`, vars: { i, count: all.length, most }, field: picture }
        }
        yield { at: 'end', say: `Every animal was on the edge once. The answer is ${most}.`, vars: { most }, field: map(mast, animals) }
        return most
      },
      code: {
        python: `
def lower(x, y):
    return y < 0 or y == 0 and x < 0

def seen(p, q, view):
    x, y = p[0] * q[0] + p[1] * q[1], p[0] * q[1] - p[1] * q[0]
    a, b = view
    if lower(x, y) != lower(a, b):
        return lower(a, b)
    return x * b - y * a >= 0

def most_in_sight(mast, view, animals):
    ways = [(x - mast[0], y - mast[1]) for x, y in animals]
    here = ways.count((0, 0))                              #@ here
    most = here                                            #@ here
    for p in ways:
        if p == (0, 0):
            continue
        count = here
        for q in ways:
            if q != (0, 0) and seen(p, q, view):
                count += 1                                 #@ count
        most = max(most, count)                            #@ most
    return most                                            #@ end
`,
        js: `
const lower = (x, y) => y < 0 || (y === 0 && x < 0);

function seen(p, q, [a, b]) {
  const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
  if (lower(x, y) !== lower(a, b)) return lower(a, b);
  return x * b - y * a >= 0;
}

function mostInSight(mast, view, animals) {
  const ways = animals.map(([x, y]) => [x - mast[0], y - mast[1]]);
  const here = ways.filter(([x, y]) => x === 0 && y === 0).length;  //@ here
  let most = here;                                         //@ here
  for (const p of ways) {
    if (p[0] === 0 && p[1] === 0) continue;
    let count = here;
    for (const q of ways) {
      if ((q[0] !== 0 || q[1] !== 0) && seen(p, q, view)) {
        count++;                                           //@ count
      }
    }
    most = Math.max(most, count);                          //@ most
  }
  return most;                                             //@ end
}
`,
        java: `
class Solution {
  static boolean lower(long x, long y) {
    return y < 0 || (y == 0 && x < 0);
  }

  static boolean seen(long[] p, long[] q, int[] view) {
    long x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
    boolean wide = lower(view[0], view[1]);
    if (lower(x, y) != wide) return wide;
    return x * view[1] - y * view[0] >= 0;
  }

  static int mostInSight(int[] mast, int[] view, int[][] animals) {
    int n = animals.length, here = 0;
    long[][] ways = new long[n][];
    for (int i = 0; i < n; i++) {
      ways[i] = new long[] {animals[i][0] - mast[0], animals[i][1] - mast[1]};
      if (ways[i][0] == 0 && ways[i][1] == 0) here++;      //@ here
    }
    int most = here;                                       //@ here
    for (long[] p : ways) {
      if (p[0] == 0 && p[1] == 0) continue;
      int count = here;
      for (long[] q : ways) {
        if ((q[0] != 0 || q[1] != 0) && seen(p, q, view)) {
          count++;                                         //@ count
        }
      }
      most = Math.max(most, count);                        //@ most
    }
    return most;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Way = pair<long long, long long>;

bool lower(long long x, long long y) { return y < 0 || (y == 0 && x < 0); }

bool seen(const Way& p, const Way& q, const vector<int>& view) {
  long long x = p.first * q.first + p.second * q.second;
  long long y = p.first * q.second - p.second * q.first;
  bool wide = lower(view[0], view[1]);
  if (lower(x, y) != wide) return wide;
  return x * view[1] - y * view[0] >= 0;
}

int mostInSight(const vector<int>& mast, const vector<int>& view,
                const vector<vector<int>>& animals) {
  const Way zero = {0, 0};
  vector<Way> ways;
  for (const auto& a : animals) ways.push_back({a[0] - mast[0], a[1] - mast[1]});
  int here = count(ways.begin(), ways.end(), zero);        //@ here
  int most = here;                                         //@ here
  for (const Way& p : ways) {
    if (p == zero) continue;
    int inside = here;
    for (const Way& q : ways) {
      if (q != zero && seen(p, q, view)) {
        inside++;                                          //@ count
      }
    }
    most = max(most, inside);                              //@ most
  }
  return most;                                             //@ end
}
`,
      },
    },
    {
      id: 'window-on-a-circle',
      name: 'Sort by direction and slide a window round',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes about n · log₂ n comparisons, 1.7 million for 100,000 animals. Then the right edge goes round once and the left edge at most twice.',
      idea: [
        'Sort the animals by direction. A view with its right edge at animal i then holds i and the next ones in the list, up to the first one that is too far to the left. That is a window, and only its two ends matter.',
        'When the right edge goes on to the next animal, nobody drops out on the left, because the left edge turns the same way. So the end of the window never goes back, and all windows together need only some 3n looks.',
        'The list is a circle. So the end may run on behind the last animal, to index `n`, `n + 1` and so on, which stand for the animals at the front. It stops at the latest when the window holds all n.',
      ],
      right: 'The window grows as long as the next animal is within the view, and the animals come in the order of their directions, so it holds exactly those the camera sees. If it was still open to animal e when i was on the right edge, then e is even nearer to the next right edge. Only if the window closes the circle can it run over i itself, but then all animals are in sight, and that is the largest answer there is. The angles are used for sorting only. Different ones are at least half a trillionth apart, far more than their rounding.',
      use: 'For large numbers of points. The same window finds the widest free angle, or the shortest turn that shows k animals.',
      views: { ...FIELD, order: { type: 'row', label: 'directions, turning left', index: false } },
      *steps({ mast, view, animals }) {
        const all = waysOf(mast, animals), here = all.filter(atMast).length, angle = (i) => Math.atan2(all[i][1], all[i][0])
        const sorted = range(0, all.length).filter((i) => !atMast(all[i])).sort((i, j) => angle(i) - angle(j)), n = sorted.length, ways = sorted.map((i) => all[i])
        const row = (tone = {}) => ({ cells: n ? sorted.map((i) => animals[i].join(',')) : ['none'], tone })
        yield { at: 'sort', say: n ? `Sort the ${n} animals ${here ? 'away from the mast ' : ''}by direction, turning left.${here ? ` ${some(here, 'other stands', 'others stand')} right at the mast and ${here === 1 ? 'is' : 'are'} always seen.` : ''}` : 'All animals stand right at the mast, so there is nothing to sort.', vars: { here, n }, field: map(mast, animals, { rays: sorted.map((i) => [i, 'kept']) }), order: row() }
        let most = 0, end = 0
        for (let i = 0; i < n; i++) {
          const before = end, started = i > 0
          while (end < i + n && seen(ways[i], ways[end % n], view)) end++
          most = Math.max(most, end - i)
          const others = range(i + 1, end).map((k) => k % n), next = end < i + n ? sorted[end % n] : -1
          const moved = !started ? `The window grows to ${some(end - i, 'animal')}.` : end > before ? `The end moves on by ${end - before}, the window holds ${end - i}.` : `The end stays, the window holds ${end - i}.`
          yield {
            at: [...(end > before ? ['widen'] : []), 'most'], say: `Right edge at ${name(animals[sorted[i]])}. ${moved} ${next < 0 ? 'That is everybody.' : `${name(animals[next])} does not fit in any more.`}`, vars: { i, end, most },
            field: map(mast, animals, { rays: [...others.map((k) => [sorted[k], 'pair']), [sorted[i], 'now']], tone: { now: [sorted[i]], pair: others.map((k) => sorted[k]) } }), order: row({ now: [i], pair: others }),
          }
        }
        yield { at: 'end', say: `Once round. ${here ? `${most} in the best window and ${here} at the mast make ${here + most}.` : `The largest window had ${some(most, 'animal')}, and that is the answer.`}`, vars: { here, most }, field: map(mast, animals), order: row() }
        return here + most
      },
      code: {
        python: `
from math import atan2

def lower(x, y):
    return y < 0 or y == 0 and x < 0

def seen(p, q, view):
    x, y = p[0] * q[0] + p[1] * q[1], p[0] * q[1] - p[1] * q[0]
    a, b = view
    if lower(x, y) != lower(a, b):
        return lower(a, b)
    return x * b - y * a >= 0

def most_in_sight(mast, view, animals):
    ways = [(x - mast[0], y - mast[1]) for x, y in animals]
    ways = [way for way in ways if way != (0, 0)]
    here, n = len(animals) - len(ways), len(ways)
    ways.sort(key=lambda way: atan2(way[1], way[0]))       #@ sort
    most = end = 0
    for i in range(n):
        while end < i + n and seen(ways[i], ways[end % n], view):
            end += 1                                       #@ widen
        most = max(most, end - i)                          #@ most
    return here + most                                     #@ end
`,
        js: `
const lower = (x, y) => y < 0 || (y === 0 && x < 0);

function seen(p, q, [a, b]) {
  const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
  if (lower(x, y) !== lower(a, b)) return lower(a, b);
  return x * b - y * a >= 0;
}

function mostInSight(mast, view, animals) {
  const ways = [];
  for (const animal of animals) {
    const x = animal[0] - mast[0], y = animal[1] - mast[1];
    if (x !== 0 || y !== 0) ways.push([x, y, Math.atan2(y, x)]);
  }
  const n = ways.length, here = animals.length - n;
  ways.sort((p, q) => p[2] - q[2]);                        //@ sort
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && seen(ways[i], ways[end % n], view)) {
      end++;                                               //@ widen
    }
    most = Math.max(most, end - i);                        //@ most
  }
  return here + most;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean lower(long x, long y) {
    return y < 0 || (y == 0 && x < 0);
  }

  static boolean seen(int[] p, int[] q, int[] view) {
    long x = (long) p[0] * q[0] + (long) p[1] * q[1];
    long y = (long) p[0] * q[1] - (long) p[1] * q[0];
    boolean wide = lower(view[0], view[1]);
    if (lower(x, y) != wide) return wide;
    return x * view[1] - y * view[0] >= 0;
  }

  static int mostInSight(int[] mast, int[] view, int[][] animals) {
    List<int[]> ways = new ArrayList<>();
    for (int[] animal : animals) {
      int x = animal[0] - mast[0], y = animal[1] - mast[1];
      if (x != 0 || y != 0) ways.add(new int[] {x, y});
    }
    int n = ways.size(), here = animals.length - n;
    ways.sort(Comparator.comparingDouble(p -> Math.atan2(p[1], p[0])));  //@ sort
    int most = 0, end = 0;
    for (int i = 0; i < n; i++) {
      while (end < i + n && seen(ways.get(i), ways.get(end % n), view)) {
        end++;                                             //@ widen
      }
      most = Math.max(most, end - i);                      //@ most
    }
    return here + most;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Way {
  double angle;
  long long x, y;
};

bool lower(long long x, long long y) { return y < 0 || (y == 0 && x < 0); }

bool seen(const Way& p, const Way& q, const vector<int>& view) {
  long long x = p.x * q.x + p.y * q.y, y = p.x * q.y - p.y * q.x;
  bool wide = lower(view[0], view[1]);
  if (lower(x, y) != wide) return wide;
  return x * view[1] - y * view[0] >= 0;
}

int mostInSight(const vector<int>& mast, const vector<int>& view,
                const vector<vector<int>>& animals) {
  vector<Way> ways;
  for (const auto& animal : animals) {
    long long x = animal[0] - mast[0], y = animal[1] - mast[1];
    if (x != 0 || y != 0) ways.push_back({atan2(y, x), x, y});
  }
  int n = ways.size(), here = animals.size() - n, most = 0, end = 0;
  sort(ways.begin(), ways.end(),
       [](const Way& p, const Way& q) { return p.angle < q.angle; });  //@ sort
  for (int i = 0; i < n; i++) {
    while (end < i + n && seen(ways[i], ways[end % n], view)) {
      end++;                                               //@ widen
    }
    most = max(most, end - i);                             //@ most
  }
  return here + most;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not go over the seam',
      js: `
const lower = (x, y) => y < 0 || (y === 0 && x < 0);
function seen(p, q, [a, b]) {
  const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
  if (lower(x, y) !== lower(a, b)) return lower(a, b);
  return x * b - y * a >= 0;
}
function mostInSight(mast, view, animals) {
  const ways = animals.map((p) => [p[0] - mast[0], p[1] - mast[1]]).filter((p) => p[0] !== 0 || p[1] !== 0);
  ways.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  let most = 0, end = 0;
  for (let i = 0; i < ways.length; i++) {
    while (end < ways.length && seen(ways[i], ways[end], view)) end++;
    most = Math.max(most, end - i);
  }
  return animals.length - ways.length + most;
}
`,
    },
    {
      name: 'Forgets the animals at the mast',
      js: `
const lower = (x, y) => y < 0 || (y === 0 && x < 0);
function seen(p, q, [a, b]) {
  const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
  if (lower(x, y) !== lower(a, b)) return lower(a, b);
  return x * b - y * a >= 0;
}
function mostInSight(mast, view, animals) {
  const ways = animals.map((p) => [p[0] - mast[0], p[1] - mast[1]]).filter((p) => p[0] !== 0 || p[1] !== 0), n = ways.length;
  ways.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && seen(ways[i], ways[end % n], view)) end++;
    most = Math.max(most, end - i);
  }
  return most;
}
`,
    },
    {
      name: 'Leaves out animals on the left edge',
      js: `
const lower = (x, y) => y < 0 || (y === 0 && x < 0);
function seen(p, q, [a, b]) {
  const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
  if (y === 0 && x > 0) return true;
  if (lower(x, y) !== lower(a, b)) return lower(a, b);
  return x * b - y * a > 0;
}
function mostInSight(mast, view, animals) {
  const ways = animals.map((p) => [p[0] - mast[0], p[1] - mast[1]]).filter((p) => p[0] !== 0 || p[1] !== 0), n = ways.length;
  ways.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && seen(ways[i], ways[end % n], view)) end++;
    most = Math.max(most, end - i);
  }
  return animals.length - n + most;
}
`,
    },
    {
      name: 'Takes the smaller angle of the view',
      js: `
function mostInSight(mast, view, animals) {
  const ways = animals.map((p) => [p[0] - mast[0], p[1] - mast[1]]).filter((p) => p[0] !== 0 || p[1] !== 0), n = ways.length;
  ways.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  const a = view[0], b = Math.abs(view[1]);
  const lower = (x, y) => y < 0 || (y === 0 && x < 0);
  const seen = (p, q) => {
    const x = p[0] * q[0] + p[1] * q[1], y = p[0] * q[1] - p[1] * q[0];
    return lower(x, y) !== lower(a, b) ? lower(a, b) : x * b - y * a >= 0;
  };
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && seen(ways[i], ways[end % n])) end++;
    most = Math.max(most, end - i);
  }
  return animals.length - n + most;
}
`,
    },
    {
      name: 'Looks at lines instead of rays',
      js: `
function mostInSight(mast, view, animals) {
  const T = Math.PI, width = (Math.atan2(view[1], view[0]) + 2 * T) % (2 * T);
  const ways = animals.map((p) => [p[0] - mast[0], p[1] - mast[1]]).filter((p) => p[0] !== 0 || p[1] !== 0), n = ways.length;
  const angles = ways.map((p) => (p[0] === 0 ? T / 2 : Math.atan(p[1] / p[0]))).sort((p, q) => p - q);
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && angles[end % n] + (end >= n ? T : 0) - angles[i] <= width + 1e-13) end++;
    most = Math.max(most, end - i);
  }
  return animals.length - n + most;
}
`,
    },
    {
      name: 'Compares rounded angles as they are',
      js: `
function mostInSight(mast, view, animals) {
  const T = 2 * Math.PI, width = (Math.atan2(view[1], view[0]) + T) % T;
  const angles = animals.filter((p) => p[0] !== mast[0] || p[1] !== mast[1]).map((p) => Math.atan2(p[1] - mast[1], p[0] - mast[0])).sort((p, q) => p - q), n = angles.length;
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && angles[end % n] + (end >= n ? T : 0) - angles[i] <= width) end++;
    most = Math.max(most, end - i);
  }
  return animals.length - n + most;
}
`,
    },
    {
      name: 'Allows a tolerance for angles',
      js: `
function mostInSight(mast, view, animals) {
  const T = 2 * Math.PI, width = (Math.atan2(view[1], view[0]) + T) % T + 1e-7;
  const angles = animals.filter((p) => p[0] !== mast[0] || p[1] !== mast[1]).map((p) => Math.atan2(p[1] - mast[1], p[0] - mast[0])).sort((p, q) => p - q), n = angles.length;
  let most = 0, end = 0;
  for (let i = 0; i < n; i++) {
    while (end < i + n && angles[end % n] + (end >= n ? T : 0) - angles[i] <= width) end++;
    most = Math.max(most, end - i);
  }
  return animals.length - n + most;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the end of the list', text: 'Directions form a circle, and the sorted list cuts it open at 180 degrees. A view to the left looks across this cut. So the window has to go on at the front of the list.', wrong: 'Does not go over the seam', shows: { mast: [6, 4], view: [1, 1], animals: [[1, 5], [2, 3], [7, 8], [1, 4]] } },
    { title: 'Comparing rounded angles', text: 'The angles of two animals and of the view are rounded each on its own. Whether the difference of two of them equals the third one is then a matter of luck, and here an animal exactly on the edge has to count.', wrong: 'Compares rounded angles as they are', shows: { mast: [6, 7], view: [1, 1], animals: [[4, 4], [7, 2]] } },
    { title: 'Helping out with a tolerance', text: 'A small tolerance brings the animals on the edge back, but it also lets in those that stand just outside. With places up to 500,000 the difference can be less than a quadrillionth. Whole numbers need no tolerance.', wrong: 'Allows a tolerance for angles' , shows: { mast: [0, 0], view: [0, 1], animals: [[9998, 9997], [-9998, 9999]] } },
    { title: 'The short way round', text: 'The dot product alone, or the formula with the arc cosine, gives the smaller angle between two arrows. A view of 270 degrees turns into one of 90 that way. The sign of the cross product tells them apart.', wrong: 'Takes the smaller angle of the view', shows: { mast: [3, 3], view: [-1, -1], animals: [[6, 3], [3, 7], [1, 3], [5, 1]] } },
  ],
  questions: [
    { q: 'Why is the width given by an arrow and not in degrees?', a: 'So that the answer is exact. The edge of a view of 40 degrees runs through hardly any place with whole numbers, and a program could only say whether an animal is close to it. With an arrow the edge is a matter of whole numbers.' },
    { q: 'Why can I be content with views that begin at an animal?', a: 'Take any best view and turn it to the left until the first animal touches the right edge. Up to that moment nobody has left the picture. So this view is at least as good, and it begins at an animal.' },
    { q: 'How do I compare two directions without angles?', a: 'First by half: directions from 0 up to just below 180 degrees have y above 0, or y = 0 and x above 0. Within one half the cross product `x1 · y2 − y1 · x2` is above 0 exactly if the second one comes later.' },
    { q: 'What if the camera sees only up to a certain distance?', a: 'Then leave out all animals that are further away before you sort, by the squares of their distances. The rest stays the same, because the distance does not depend on the direction.' },
  ],
  related: ['sort-points-around-a-centre', 'triangles-around-the-centre', 'longest-stretch-without-repeats', 'outermost-point-in-a-direction'],
}
