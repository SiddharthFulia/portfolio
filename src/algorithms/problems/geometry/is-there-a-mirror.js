const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`
const same = (p, q) => p[0] === q[0] && p[1] === q[1]
const placeOf = (drops, x, y) => drops.findIndex((p) => p[0] === x && p[1] === y)
// The sheet with the fold as an upright line, drawn between two points that stand behind the drops in the list
function sheet(drops, total, { look = 'pair', lines = [], tone = {}, missing = [] } = {}) {
  const ys = drops.map((p) => p[1]), n = drops.length
  const fold = total === undefined ? [] : [[total / 2, Math.max(...ys) + 1], [total / 2, Math.min(...ys) - 1]]
  const points = [...drops, ...fold, ...missing]
  // A drop that lies on another one takes the same colour
  const all = (list) => range(0, n).filter((i) => list.some((k) => same(drops[k], drops[i])))
  tone = Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, all(list)]))
  return { points, lines: [...(fold.length ? [[n, n + 1, look]] : []), ...lines], tone: { ...tone, gone: [...(tone.gone ?? []), ...fold.map((_, i) => n + i)], bad: missing.map((_, i) => n + fold.length + i) } }
}

export default {
  rank: 30009,
  title: 'Is there a mirror',
  also: ['line reflection', 'points symmetric to a vertical line', 'axis of symmetry of a set of points'],
  level: 'medium',
  sections: ['hashing'],
  parts: { geometry: 'points-and-lines', hashing: 'two-sum' },
  tags: ['geometry', 'hash set', 'sorting'],
  topics: ['hash-tables', 'sorting'],
  about: 'Find out whether a cloud of points mirrors itself in some upright line, without trying all lines.',

  task: [
    'Ink has dripped onto a sheet of paper, and `drops` holds the place `[x, y]` of each drop. You want to fold the sheet once, along a line that runs straight up and down.',
    'Return whether there is such a line for which every drop lands on a drop. The line may lie anywhere, also between two whole numbers, and a drop on the line lands on itself. Several drops at one place count as one.',
  ],
  call: {
    name: 'hasFold',
    takes: { drops: { type: 'int[][]', label: 'Places of the drops', min: -10000000, max: 10000000, least: 1, upTo: 100000, wide: 2, most: 8 } },
    gives: 'bool',
    valid: ({ drops }) => (drops.some((p) => p.length !== 2) ? 'Every drop needs exactly two numbers, x and y.' : undefined),
  },
  examples: [
    { in: { drops: [[3, 3], [1, 3], [7, 1], [8, 3], [6, 3], [7, 1], [2, 1]] }, out: true, why: 'Fold at x = 4.5. Then (1, 3) lands on (8, 3), (3, 3) on (6, 3) and (2, 1) on (7, 1). Two drops lie at (7, 1), which changes nothing.' },
    { in: { drops: [[3, 2], [6, 0], [0, 0], [3, 5]] }, out: true, why: 'The fold at x = 3 runs through two of the drops. They stay where they are.' },
    { in: { drops: [[1, 2], [5, 4], [3, 1]] }, out: false, why: 'The outermost drops have the same way to x = 3, but one lies at height 2 and the other at height 4.' },
    { in: { drops: [[2, 0], [9, 0], [4, 0], [8, 0]] }, out: false, why: 'The ends fit if the fold lies at x = 5.5. But then (4, 0) would need a drop at (7, 0).' },
  ],
  limits: [
    { is: '1 to 100,000 drops', so: 'If all lie at one height, 100,000 folds are possible. Checking each one with all drops can take 5 billion looks.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'The sheet has far too many places for a table with one cell each.' },
  ],
  hints: [
    'Suppose somebody has found the fold. On which drop does the one farthest to the left land?',
    'The leftmost drop can only land on a rightmost one. So how many folds are possible at all, and where do they lie?',
    'With the fold known, a drop at x has to find a partner at `left + right − x`, at the same height. In what do you keep the drops to answer that at once?',
  ],
  asks: {
    views: { paper: { type: 'plane', label: 'the sheet with the drops' } },
    *steps({ drops }) {
      yield { say: 'Seven drops lie on a sheet, two of them at the same place (7, 1).', paper: sheet(drops) }
      yield { say: 'Fold the sheet at x = 5. Then (3, 3) lands at (7, 3), where no drop is. This fold is no good.', paper: sheet(drops, 10, { look: 'bad', missing: [[7, 3]], lines: [[0, 9, 'bad']], tone: { now: [0] } }) }
      yield { say: 'Fold it at x = 4.5 instead. The drop (1, 3) lands exactly on (8, 3).', paper: sheet(drops, 9, { lines: [[1, 3, 'now']], tone: { now: [1, 3] } }) }
      yield { say: 'The others find a partner too. Every drop lands on a drop, so the answer is true.', paper: sheet(drops, 9, { look: 'good', lines: [[1, 3, 'good'], [0, 4, 'good'], [6, 2, 'good']], tone: { good: range(0, 7) } }) }
    },
  },
  hidden: [
    { name: 'A single drop', in: { drops: [[3, -7]] }, breaks: 'Asking for a second drop as partner. The fold may run right through this one, and then it lands on itself.', catches: ['Wants another drop as partner'] },
    { name: 'Two neighbours', in: { drops: [[2, 5], [3, 5]] }, breaks: 'Rounding the middle to a whole number. The only fold is at 2.5, half way between the two.', catches: ['Rounds the middle to a whole number'] },
    { name: 'Everything left of zero', in: { drops: [[-9, 1], [-4, 1], [-6, 3], [-7, 3]] }, breaks: 'Starting the largest x at 0. All drops lie below 0, so the search for the rightmost one never finds it.', catches: ['Starts the largest x at 0'] },
    { name: 'A column left of zero', in: { drops: [[-5, 1], [-5, 4], [-5, 2]] }, breaks: 'Starting the largest x at 0 once more, and asking for partners. All three lie on the fold at -5.', catches: ['Starts the largest x at 0', 'Wants another drop as partner'] },
    { name: 'One place, three times', in: { drops: [[1, 2], [1, 2], [7, 2], [1, 2]] }, breaks: 'Taking the average of all x for the fold. Three drops at one place pull it to the left, although they count as one.', catches: ['Takes the average of all x'] },
    { name: 'Right places, other heights', in: { drops: [[0, 1], [8, 2]] }, breaks: 'Comparing only how far the drops lie to the side. Folded at 4, each one lands beside the other, not on it.', catches: ['Looks only at x and not at the height'] },
    { name: 'Turned by half a circle', in: { drops: [[0, 0], [2, 3], [4, 3], [6, 6]] }, breaks: 'Code that is content with an equal number of drops on both sides. This cloud can be turned onto itself, but not folded.', catches: ['Looks only at x and not at the height'] },
    { name: 'One in the middle is missing', in: { drops: [[0, 4], [9, 4], [3, 4], [5, 4]] }, breaks: 'Checking only the two outermost drops of a height. They fit, but the partner of 3 would be 6.', catches: ['Checks only the outermost drops'] },
    { name: 'A gap in the second row', in: { drops: [[0, 1], [6, 1], [1, 3], [2, 3], [5, 3]] }, breaks: 'Comparing the heights by their first and last drop. Both sums are 6, but the partner of (2, 3) would be (4, 3).', catches: ['Checks only the outermost drops'] },
    { name: 'Numbers that read alike', in: { drops: [[3, 7], [1, 17], [13, 17]] }, breaks: 'Gluing x and y together as a text without a sign between them. Then (11, 7), where (3, 7) should land, reads 117 like (1, 17).', catches: ['Glues x and y together without a gap'] },
    { name: 'And alike once more', in: { drops: [[4, 2], [1, 12], [14, 12], [7, 3], [8, 3]] }, breaks: 'The same gluing. (4, 2) lands at (11, 2), where nothing is, but the text 112 is known from (1, 12).', catches: ['Glues x and y together without a gap'] },
    { name: 'Two places with one key', in: { drops: [[-10000000, 0], [10000000, 0], [2, 10000000], [-1, -10000000], [1, -10000000], [-1, 0], [1, 0], [-1, 9999969], [1, 9999969], [-216, -4967082], [216, -4967082]] }, breaks: 'A key made of x and y that is too tight. (2, 10000000) has no partner, but with a factor of 10,000,000 or 20,000,000, or in 32 bits, another place has the partner’s key.', catches: ['Multiplies x by the largest y for its key'] },
    { name: 'Largest size, all at one height', size: 100000, make: (r, n) => ({ drops: range(0, n).map((i) => [i, 7]) }), want: () => true, breaks: 'Trying a fold for each partner of the first drop. Only the last of the 100,000 folds fits, and each wrong one is checked for a long time.', catches: ['every-fold'] },
    { name: 'Largest size, one drop too many', size: 100000, make: (r, n) => ({ drops: r.shuffle(range(0, n - 2).map((i) => [(i % 2 ? -1 : 1) * 4 * (1 + (i >> 1)), (i >> 1) % 25]).concat([[0, 3], [521, 2]])) }), want: () => false, breaks: 'Stopping after some drops have found their partner. Only (521, 2) has none, but glued together (-521, 2) reads like (-52, 12).', catches: ['Glues x and y together without a gap'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching the whole list for the partner of each drop. That would be 10 billion looks.' },
  ],
  random(r, n) {
    const m = n ?? r.int(1, 8), wide = n ? 4000000 : 12, high = n ? 10000000 : 3, total = r.int(n ? 0 : 5, wide), shift = !n && r.chance(0.3) ? -20 : 0
    const drops = []
    while (drops.length < m) {
      const x = r.int(n ? -wide : 0, wide), y = r.int(n ? -high : 1, high)
      if (drops.length + 1 < m && r.chance(n ? 1 : 0.85)) drops.push([x, y], [total - x, y])
      else drops.push(n || r.chance(0.5) ? [total - drops[0]?.[0] || x, drops[0]?.[1] ?? y] : [x, y])
    }
    if (!n && m > 2 && r.chance(0.2)) drops[m - 1] = drops[0]
    if (!n && r.chance(0.15)) drops[0] = [drops[0][0], r.int(1, 4)]
    return { drops: r.shuffle(drops).map(([x, y]) => [x + shift, y]) }
  },
  worst: (n) => ({ drops: range(0, n).map((i) => [i, 7]) }),

  approaches: [
    {
      id: 'every-fold',
      name: 'Try each partner for the first drop',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The first drop has up to n possible partners. Each one gives a fold, and each fold is checked with up to n drops. With 100,000 drops at one height that is 5 billion checks.',
      idea: [
        'Whatever the fold is, the first drop has to land on a drop of its own height, or on itself. So there are not endlessly many folds to try, only one for each drop of that height.',
        'If a drop at `a` lands at `b`, the fold lies half way between them. Then any other drop at `x` lands at `a + b − x`. Put all drops into a set first, so that “is there a drop?” takes one step. Then go through all drops for each fold and stop at the first one that lands on empty paper.',
      ],
      right: 'A fold that works sends the first drop onto some drop of the same height. All of them are tried, itself included, so the right fold is among those tried. And a fold is accepted only when every single drop has found its partner.',
      use: 'When few drops share a height. Then hardly any folds are left to try.',
      views: { paper: { type: 'plane', label: 'the sheet with one fold' } },
      *steps({ drops }) {
        const n = drops.length, [a, b] = drops[0]
        yield { at: 'first', say: `The drop ${name(drops[0])} can only land on a drop at height ${b}, or on itself. So only these folds are worth a try.`, vars: { firstX: a, firstY: b }, paper: sheet(drops, undefined, { tone: { now: [0], pair: range(1, n).filter((i) => drops[i][1] === b) } }) }
        for (let i = 0; i < n; i++) {
          if (drops[i][1] !== b) continue
          const total = a + drops[i][0], lost = drops.findIndex(([x, y]) => placeOf(drops, total - x, y) < 0), good = lost < 0
          const how = same(drops[i], drops[0]) ? 'Let it land on itself' : `Let it land on ${name(drops[i])}`
          if (good) {
            yield { at: ['fold', 'fits'], say: `${how}: the fold lies at x = ${total / 2}. Every drop lands on a drop, so this one works.`, vars: { total }, paper: sheet(drops, total, { look: 'good', lines: drops.flatMap(([x, y], k) => { const j = placeOf(drops, total - x, y); return j > k && placeOf(drops, x, y) === k ? [[k, j, 'good']] : [] }), tone: { good: range(0, n) } }) }
            return true
          }
          yield { at: 'fold', say: `${how}: the fold lies at x = ${total / 2}. But ${name(drops[lost])} then lands at ${name([total - drops[lost][0], drops[lost][1]])}, and nothing is there.`, vars: { total }, paper: sheet(drops, total, { look: 'bad', missing: [[total - drops[lost][0], drops[lost][1]]], tone: { pair: [0, i].filter((k) => k !== lost), now: [lost] } }) }
        }
        yield { at: 'none', say: 'No partner for the first drop is left. There is no fold that works.', vars: {}, paper: sheet(drops, undefined, { tone: { gone: range(0, n) } }) }
        return false
      },
      code: {
        python: `
def has_fold(drops):
    there = {(x, y) for x, y in drops}
    first_x, first_y = drops[0]           #@ first
    for x, y in drops:
        if y != first_y:
            continue
        total = first_x + x               #@ fold
        if all((total - a, b) in there for a, b in drops):
            return True                   #@ fits
    return False                          #@ none
`,
        js: `
function hasFold(drops) {
  const key = (x, y) => x * 20000001 + y;
  const there = new Set(drops.map(([x, y]) => key(x, y)));
  const [firstX, firstY] = drops[0];      //@ first
  for (const [x, y] of drops) {
    if (y !== firstY) continue;
    const total = firstX + x;             //@ fold
    if (drops.every(([a, b]) => there.has(key(total - a, b)))) {
      return true;                        //@ fits
    }
  }
  return false;                           //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static long key(long x, long y) {
    return x * 20000001 + y;
  }

  static boolean hasFold(int[][] drops) {
    Set<Long> there = new HashSet<>();
    for (int[] drop : drops) there.add(key(drop[0], drop[1]));
    int firstX = drops[0][0], firstY = drops[0][1];   //@ first
    for (int[] drop : drops) {
      if (drop[1] != firstY) continue;
      int total = firstX + drop[0];                   //@ fold
      boolean fits = true;
      for (int[] other : drops) {
        if (!there.contains(key(total - other[0], other[1]))) {
          fits = false;
          break;
        }
      }
      if (fits) return true;                          //@ fits
    }
    return false;                                     //@ none
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

long long key(long long x, long long y) { return x * 20000001 + y; }

bool hasFold(const vector<vector<int>>& drops) {
  unordered_set<long long> there;
  for (const auto& drop : drops) there.insert(key(drop[0], drop[1]));
  int firstX = drops[0][0], firstY = drops[0][1];     //@ first
  for (const auto& drop : drops) {
    if (drop[1] != firstY) continue;
    int total = firstX + drop[0];                     //@ fold
    bool fits = true;
    for (const auto& other : drops) {
      if (!there.count(key(total - other[0], other[1]))) {
        fits = false;
        break;
      }
    }
    if (fits) return true;                            //@ fits
  }
  return false;                                       //@ none
}
`,
      },
    },
    {
      id: 'rows-from-outside',
      name: 'Compare each height from both ends',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes about n · log₂ n comparisons, 1.7 million for 100,000 drops. After that each drop is looked at once.',
      idea: [
        'Drops of different heights never meet. So sort the drops by height, and within one height from left to right. Throw out those that lie at the same place as the one before.',
        'Folding turns a row around: the first drop of a height has to land on the last one, the second on the last but one, and so on. Each such pair has a sum of its two x. The fold lies at half of it, so all pairs of all heights must have the same sum. A drop in the middle of its row is paired with itself.',
      ],
      right: 'A fold keeps heights and turns left into right. So within a row it can only send the smallest x to the largest, the second smallest to the second largest and so on, any other way would mix up the order. If all those pairs have one sum, the fold at half of it works. If two differ, no single line can serve both.',
      use: 'When you do not want a set, or the numbers are too large to make a key of them.',
      views: { paper: { type: 'plane', label: 'the sheet, height by height' } },
      *steps({ drops }) {
        const order = range(0, drops.length).sort((i, j) => drops[i][1] - drops[j][1] || drops[i][0] - drops[j][0])
        const kept = order.filter((i, k) => !k || !same(drops[i], drops[order[k - 1]])), twice = drops.length - kept.length
        yield { at: ['sort', 'once'], say: `Sort the drops by height, each height from left to right.${twice ? ` ${twice === 1 ? 'One drop lies' : `${twice} drops lie`} where another one is and can go.` : ' All of them lie at different places.'}`, vars: { left: kept.length }, paper: sheet(drops) }
        let total = null, from = 0
        const done = [], lines = []
        while (from < kept.length) {
          let to = from
          while (to + 1 < kept.length && drops[kept[to + 1]][1] === drops[kept[from]][1]) to++
          for (let i = from, j = to; i <= j; i++, j--) {
            const p = drops[kept[i]], q = drops[kept[j]], both = p[0] + q[0], begins = total === null
            if (begins) total = both
            const pair = i === j ? `${name(p)} ${from === to ? 'is alone at its height' : 'stands in the middle of its row'} and pairs with itself` : `At height ${p[1]}, ${name(p)} pairs with ${name(q)}`
            if (both !== total) {
              yield { at: ['pair', 'differs'], say: `${pair}: the sum is ${both}. The pairs before had ${total}, and no fold can do both.`, vars: { total, both }, paper: sheet(drops, total, { look: 'bad', lines: [...lines, ...(i === j ? [] : [[kept[i], kept[j], 'bad']])], tone: { good: done, now: i === j ? [kept[i]] : [kept[i], kept[j]] } }) }
              return false
            }
            yield { at: 'pair', say: `${pair}: the sum is ${both}. ${begins ? `So the fold has to lie at ${both / 2}.` : 'The same again.'}`, vars: { total, both }, paper: sheet(drops, total, { lines: [...lines, ...(i === j ? [] : [[kept[i], kept[j], 'now']])], tone: { good: [...done], now: i === j ? [kept[i]] : [kept[i], kept[j]] } }) }
            done.push(...new Set([kept[i], kept[j]]))
            if (i !== j) lines.push([kept[i], kept[j], 'good'])
          }
          from = to + 1
        }
        yield { at: 'end', say: `All pairs have the sum ${total}. The fold at ${total / 2} works for every height.`, vars: { total }, paper: sheet(drops, total, { look: 'good', lines, tone: { good: done } }) }
        return true
      },
      code: {
        python: `
def has_fold(drops):
    rows = sorted((y, x) for x, y in drops)                   #@ sort
    kept = [p for i, p in enumerate(rows) if i == 0 or p != rows[i - 1]]  #@ once
    total, start = None, 0
    while start < len(kept):
        end = start
        while end + 1 < len(kept) and kept[end + 1][0] == kept[start][0]:
            end += 1
        i, j = start, end
        while i <= j:
            both = kept[i][1] + kept[j][1]                    #@ pair
            if total is None:
                total = both
            if both != total:
                return False                                  #@ differs
            i, j = i + 1, j - 1
        start = end + 1
    return True                                               #@ end
`,
        js: `
function hasFold(drops) {
  const rows = [...drops].sort((p, q) => p[1] - q[1] || p[0] - q[0]);      //@ sort
  const other = (p, q) => p[0] !== q[0] || p[1] !== q[1];
  const kept = rows.filter((p, i) => i === 0 || other(p, rows[i - 1]));    //@ once
  let total = null, start = 0;
  while (start < kept.length) {
    let end = start;
    while (end + 1 < kept.length && kept[end + 1][1] === kept[start][1]) end++;
    for (let i = start, j = end; i <= j; i++, j--) {
      const both = kept[i][0] + kept[j][0];                                //@ pair
      if (total === null) total = both;
      if (both !== total) return false;                                    //@ differs
    }
    start = end + 1;
  }
  return true;                                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasFold(int[][] drops) {
    int[][] rows = drops.clone();
    Arrays.sort(rows, (p, q) -> p[1] != q[1] ? p[1] - q[1] : p[0] - q[0]);  //@ sort
    List<int[]> kept = new ArrayList<>();
    for (int i = 0; i < rows.length; i++) {
      if (i == 0 || !Arrays.equals(rows[i], rows[i - 1])) kept.add(rows[i]);  //@ once
    }
    Integer total = null;
    int start = 0;
    while (start < kept.size()) {
      int end = start;
      while (end + 1 < kept.size() && kept.get(end + 1)[1] == kept.get(start)[1]) end++;
      for (int i = start, j = end; i <= j; i++, j--) {
        int both = kept.get(i)[0] + kept.get(j)[0];                         //@ pair
        if (total == null) total = both;
        if (both != total) return false;                                    //@ differs
      }
      start = end + 1;
    }
    return true;                                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

bool hasFold(const vector<vector<int>>& drops) {
  vector<pair<int, int>> kept;
  for (const auto& drop : drops) kept.push_back({drop[1], drop[0]});
  sort(kept.begin(), kept.end());                                           //@ sort
  kept.erase(unique(kept.begin(), kept.end()), kept.end());                 //@ once
  bool known = false;
  int total = 0, n = kept.size(), start = 0;
  while (start < n) {
    int end = start;
    while (end + 1 < n && kept[end + 1].first == kept[start].first) end++;
    for (int i = start, j = end; i <= j; i++, j--) {
      int both = kept[i].second + kept[j].second;                           //@ pair
      if (!known) total = both;
      known = true;
      if (both != total) return false;                                      //@ differs
    }
    start = end + 1;
  }
  return true;                                                              //@ end
}
`,
      },
    },
    {
      id: 'one-fold',
      name: 'Check the only fold that is possible',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk fills the set and finds the smallest and the largest x. A second walk asks the set once for each drop, which takes one step on average.',
      idea: [
        'Look at the drops that lie farthest to the left. Folding turns left into right, so they have to land on the ones farthest to the right. That leaves a single fold: the one half way between the smallest and the largest x. All others are out without a check.',
        'So find both ends, `left` and `right`, and put all drops into a set. A drop at x lands at `left + right − x`. Ask the set for a drop at that place and the same height. No half numbers turn up, because the fold itself is never needed, only the sum.',
      ],
      right: 'Suppose a fold works. The leftmost drop lands on a drop, and no drop can land further right than this one, or its partner would lie further left than the leftmost. So it lands at the largest x, and the fold lies half way between both ends. If this fold fails for any drop, no other one is left. If it fits for all, it is the fold.',
      use: 'The best choice here. The same thought helps wherever a mirror is looked for: the two ends decide where it has to be.',
      views: { paper: { type: 'plane', label: 'the sheet with the only possible fold' } },
      *steps({ drops }) {
        const n = drops.length, xs = drops.map((p) => p[0]), left = Math.min(...xs), right = Math.max(...xs), total = left + right
        const ends = range(0, n).filter((i) => xs[i] === left || xs[i] === right)
        yield { at: 'begin', say: 'Which fold is possible at all? Folding turns left into right, so look for the two ends of the cloud.', vars: {}, paper: sheet(drops) }
        yield { at: 'note', say: left === right ? `All drops have x = ${left}. They all go into the set.` : `The smallest x is ${left}, the largest ${right}. All drops go into a set on the way.`, vars: { left, right }, paper: sheet(drops, undefined, { tone: { now: ends } }) }
        yield { at: 'fold', say: `The left end has to land on the right end. So the fold lies at ${total / 2}, half of ${left} + ${right < 0 ? `(${right})` : right}, and nowhere else.`, vars: { left, right, total }, paper: sheet(drops, total, { look: 'now', tone: { now: ends } }) }
        const seen = [], lines = []
        for (let i = 0; i < n; i++) {
          const [x, y] = drops[i], to = total - x, j = placeOf(drops, to, y)
          if (j < 0) {
            yield { at: ['look', 'missing'], say: `${name(drops[i])} lands at ${total} − ${x < 0 ? `(${x})` : x} = ${to}. No drop lies at ${name([to, y])}, so there is no fold at all.`, vars: { total, x, y }, paper: sheet(drops, total, { look: 'bad', missing: [[to, y]], lines: [...lines, [i, n + 2, 'bad']], tone: { good: seen, now: [i] } }) }
            return false
          }
          const known = (k) => seen.includes(placeOf(drops, ...drops[k])) || seen.includes(placeOf(drops, total - drops[k][0], drops[k][1]))
          if (known(i)) {
            // Partners of earlier ones that stand side by side in the list: one picture is enough
            let last = i
            while (last + 1 < n && known(last + 1)) last++
            const some = range(i, last + 1)
            yield { at: 'look', say: `${some.length === 1 ? `${name(drops[i])} is asked for as well, and its partner` : `${some.length === 2 ? `${name(drops[i])} and ${name(drops[last])}` : `The next ${some.length} drops`} are asked for as well, and their partners`} ${some.length === 1 ? 'is' : 'are'} known from the other side.`, vars: { total, x: drops[last][0], y: drops[last][1] }, paper: sheet(drops, total, { lines, tone: { good: seen.filter((k) => !some.some((q) => same(drops[k], drops[q]))), now: some } }) }
            i = last
            continue
          }
          yield { at: 'look', say: to === x ? `${name(drops[i])} lies on the fold and lands on itself.` : `${name(drops[i])} lands at ${total} − ${x < 0 ? `(${x})` : x} = ${to}. The set has ${name([to, y])}.`, vars: { total, x, y }, paper: sheet(drops, total, { lines: [...lines, ...(to === x ? [] : [[i, j, 'now']])], tone: { good: seen, now: to === x ? [i] : [i, j] } }) }
          seen.push(...new Set([i, j].filter((k) => !seen.includes(k))))
          if (to !== x) lines.push([i, j, 'good'])
        }
        yield { at: 'end', say: `All ${n === 1 ? 'is well: the' : `${n} drops have found a partner. The`} fold at ${total / 2} works.`, vars: { total }, paper: sheet(drops, total, { look: 'good', lines, tone: { good: range(0, n) } }) }
        return true
      },
      code: {
        python: `
def has_fold(drops):
    there = set()
    left = right = drops[0][0]            #@ begin
    for x, y in drops:
        there.add((x, y))                 #@ note
        left = min(left, x)               #@ note
        right = max(right, x)             #@ note
    total = left + right                  #@ fold
    for x, y in drops:
        if (total - x, y) not in there:   #@ look
            return False                  #@ missing
    return True                           #@ end
`,
        js: `
function hasFold(drops) {
  const there = new Set();
  let left = drops[0][0], right = left;                //@ begin
  for (const [x, y] of drops) {
    there.add(x * 20000001 + y);                       //@ note
    left = Math.min(left, x);                          //@ note
    right = Math.max(right, x);                        //@ note
  }
  const total = left + right;                          //@ fold
  for (const [x, y] of drops) {
    if (!there.has((total - x) * 20000001 + y)) {      //@ look
      return false;                                    //@ missing
    }
  }
  return true;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasFold(int[][] drops) {
    Set<Long> there = new HashSet<>();
    int left = drops[0][0], right = left;                       //@ begin
    for (int[] drop : drops) {
      there.add(drop[0] * 20000001L + drop[1]);                 //@ note
      left = Math.min(left, drop[0]);                           //@ note
      right = Math.max(right, drop[0]);                         //@ note
    }
    int total = left + right;                                   //@ fold
    for (int[] drop : drops) {
      if (!there.contains((total - drop[0]) * 20000001L + drop[1])) {  //@ look
        return false;                                           //@ missing
      }
    }
    return true;                                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

bool hasFold(const vector<vector<int>>& drops) {
  unordered_set<long long> there;
  int left = drops[0][0], right = left;                         //@ begin
  for (const auto& drop : drops) {
    there.insert(drop[0] * 20000001LL + drop[1]);               //@ note
    left = min(left, drop[0]);                                  //@ note
    right = max(right, drop[0]);                                //@ note
  }
  int total = left + right;                                     //@ fold
  for (const auto& drop : drops) {
    if (!there.count((total - drop[0]) * 20000001LL + drop[1])) {  //@ look
      return false;                                             //@ missing
    }
  }
  return true;                                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Rounds the middle to a whole number',
      js: `
function hasFold(drops) {
  const there = new Set(drops.map(String));
  const xs = drops.map((p) => p[0]);
  let left = xs[0], right = xs[0];
  for (const x of xs) { if (x < left) left = x; if (x > right) right = x; }
  const middle = Math.floor((left + right) / 2);
  return drops.every(([x, y]) => there.has(String([2 * middle - x, y])));
}
`,
    },
    {
      name: 'Takes the average of all x',
      js: `
function hasFold(drops) {
  const there = new Set(drops.map(String));
  let sum = 0;
  for (const [x] of drops) sum += x;
  const middle = sum / drops.length;
  return drops.every(([x, y]) => there.has(String([2 * middle - x, y])));
}
`,
    },
    {
      name: 'Looks only at x and not at the height',
      js: `
function hasFold(drops) {
  const there = new Set(drops.map((p) => p[0]));
  let left = drops[0][0], right = left;
  for (const [x] of drops) { if (x < left) left = x; if (x > right) right = x; }
  return drops.every(([x]) => there.has(left + right - x));
}
`,
    },
    {
      name: 'Starts the largest x at 0',
      js: `
function hasFold(drops) {
  const there = new Set(drops.map(String));
  let left = Infinity, right = 0;
  for (const [x] of drops) { if (x < left) left = x; if (x > right) right = x; }
  return drops.every(([x, y]) => there.has(String([left + right - x, y])));
}
`,
    },
    {
      name: 'Wants another drop as partner',
      js: `
function hasFold(drops) {
  const there = new Set(drops.map(String));
  let left = drops[0][0], right = left;
  for (const [x] of drops) { if (x < left) left = x; if (x > right) right = x; }
  return drops.every(([x, y]) => 2 * x !== left + right && there.has(String([left + right - x, y])));
}
`,
    },
    {
      name: 'Checks only the outermost drops',
      js: `
function hasFold(drops) {
  const low = new Map(), high = new Map();
  for (const [x, y] of drops) {
    if (!low.has(y) || x < low.get(y)) low.set(y, x);
    if (!high.has(y) || x > high.get(y)) high.set(y, x);
  }
  const sums = new Set();
  for (const y of low.keys()) sums.add(low.get(y) + high.get(y));
  return sums.size === 1;
}
`,
    },
    {
      name: 'Glues x and y together without a gap',
      js: `
function hasFold(drops) {
  const there = new Set(drops.map(([x, y]) => '' + x + y));
  let left = drops[0][0], right = left;
  for (const [x] of drops) { if (x < left) left = x; if (x > right) right = x; }
  return drops.every(([x, y]) => there.has('' + (left + right - x) + y));
}
`,
    },
    {
      name: 'Multiplies x by the largest y for its key',
      why: 'A shared key only hides a missing partner if a drop lies at exactly one of a few places. Dice do not hit them, so the drops have to be laid by hand.',
      js: `
function hasFold(drops) {
  const key = (x, y) => x * 10000000 + y;
  let left = Infinity, right = -Infinity;
  const there = new Set();
  for (const [x, y] of drops) {
    if (x < left) left = x;
    if (x > right) right = x;
    there.add(key(x, y));
  }
  return drops.every(([x, y]) => there.has(key(left + right - x, y)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Computing the fold as a whole number', text: 'The fold may lie half way between two whole numbers, and a division that drops the half moves it. Work with the sum `left + right` and never divide at all.', wrong: 'Rounds the middle to a whole number', shows: { drops: [[2, 1], [7, 1]] } },
    { title: 'Taking the average for the middle', text: 'Without doubles the average of all x would be right, because partners pull equally on both sides. Three drops at one place pull three times, although they count as one.', wrong: 'Takes the average of all x', shows: { drops: [[1, 3], [1, 3], [6, 3]] } },
    { title: 'Forgetting the height', text: 'A partner lies at the mirrored x and at the same height. A set that only holds the x finds partners that lie somewhere above or below.', wrong: 'Looks only at x and not at the height', shows: { drops: [[1, 2], [5, 4], [3, 1]] } },
    { title: 'Starting the search for the largest at 0', text: 'If all x are below 0, the 0 you started with stays the largest. Start with the x of the first drop instead.', wrong: 'Starts the largest x at 0', shows: { drops: [[-8, 1], [-3, 1]] } },
    { title: 'Making a key that is not unique', text: 'The places (1, 23) and (12, 3) both read 123 when the numbers are glued together. Put a sign between them, or multiply x by more than the range of y.', wrong: 'Glues x and y together without a gap', shows: { drops: [[2, 5], [1, 15], [12, 15]] } },
  ],
  questions: [
    { q: 'Why is there only one possible fold?', a: 'The drops farthest to the left must land on those farthest to the right, because folding swaps the two sides. The fold lies half way between these two numbers. Any other line sends one of the ends to a place where nothing can be.' },
    { q: 'What if the line may be slanted?', a: 'Then the centre of gravity of the different points still has to lie on it, and one point can only land on points that are equally far from that centre. Each of them gives one line to check. An outline of the cloud and a search for palindromes in it makes that fast.' },
    { q: 'Do I need decimal numbers for the middle?', a: 'No. A drop at x lands at `left + right − x`, and that is always a whole number. The middle itself is only of interest if somebody wants to draw it.' },
    { q: 'How do I put a place with two numbers into a set?', a: 'In Python a tuple works as it is. Elsewhere make one number of both, `x · 20000001 + y`, where the factor is larger than the whole range of y. A text with a comma between both numbers works as well, but is slower.' },
  ],
  related: ['sort-points-around-a-centre', 'do-all-points-lie-on-one-line', 'smallest-upright-rectangle-from-points', 'is-a-number-a-palindrome', 'is-a-tree-its-own-mirror'],
}
