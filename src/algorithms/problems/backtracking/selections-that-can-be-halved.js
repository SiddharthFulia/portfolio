const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUV'
const nameOf = (chosen, shift = 0) => [...LETTERS].filter((_, i) => i >= shift && (chosen >> (i - shift)) & 1).join('') || '-'
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// All ways to load a part: where each crate goes (1 left, -1 right, 0 pier), the tilt and the selection
function loadings(part) {
  let rows = [{ sides: [], tilt: 0, chosen: 0 }]
  part.forEach((w, i) => {
    const next = (side) => rows.map((row) => ({ sides: [...row.sides, side], tilt: row.tilt + side * w, chosen: side ? row.chosen | (1 << i) : row.chosen }))
    rows = [...next(0), ...next(1), ...next(-1)]
  })
  return rows
}
const CRATES = { type: 'map', label: 'crates (colour: left or right side)' }
const crates = (weights, sides, tone = {}) => ({ pairs: weights.map((w, i) => [LETTERS[i], w]), tone: { now: [...LETTERS].filter((_, i) => sides[i] === 1), pair: [...LETTERS].filter((_, i) => sides[i] === -1), ...tone } })
const sideText = (sides, shift = 0) => {
  const on = (side) => sides.flatMap((s, i) => (s === side ? [LETTERS[i + shift]] : []))
  return [on(1).length && `${list(on(1))} left`, on(-1).length && `${list(on(-1))} right`].filter(Boolean).join(', ') || 'nothing loaded'
}
const HEAD = 30
// A solution for the wrong answers below, with one thing changed in each
const SOLVER = `
function countLevelLoads(weights) {
  const found = new Set();
  function load(i, tilt, chosen, crates) {
    if (i === weights.length) {
      if (tilt === 0) found.add(chosen);
      return;
    }
    load(i + 1, tilt, chosen, crates);
    load(i + 1, tilt + weights[i], chosen | 1 << i, crates + 1);
    load(i + 1, tilt - weights[i], chosen | 1 << i, crates - 1);
  }
  load(0, 0, 0, 0);
  return found.size - 1;
}
`

export default {
  rank: 18016,
  title: 'Selections that can be halved',
  also: ['subsets that split into two equal sums', 'balanced subsets', 'three to the n meet in the middle'],
  level: 'very hard',
  sections: ['offline-methods', 'hashing'],
  parts: { backtracking: 'combination-sum', 'offline-methods': 'cycles-and-meet-in-the-middle', hashing: 'two-sum' },
  tags: ['meet in the middle', 'hash map', 'bitmask', 'backtracking'],
  topics: [],
  about: 'Load some of the crates onto a raft, each to the left or to the right, so that it stays level. Count the selections for which this works.',

  task: [
    'Crates stand on a pier, and crate `i` weighs `weights[i]`. Any selection of them may go onto a raft, each crate to the left or to the right side. The raft stays level only when both sides weigh the same.',
    'Return how many selections of crates can be loaded level. All crates of the selection have to be on the raft. A selection counts once, even if there are several ways to load it level. An empty raft does not count.',
    'Two crates of the same weight are still two crates: if one of them is replaced by the other, it is another selection.',
  ],
  call: {
    name: 'countLevelLoads',
    takes: { weights: { type: 'int[]', label: 'Weights of the crates', min: 1, max: 1000000000, least: 1, upTo: 22, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { weights: [6, 3, 3, 6] }, out: 5, why: 'The two crates of 3, the two of 6, either 6 against both 3, and all four. All four can be loaded in more than one way, but they count once.' },
    { in: { weights: [7, 4, 2, 6, 5] }, out: 5, why: '7 against 2 and 5, 6 against 4 and 2, 7 and 4 against 6 and 5, 7 and 2 against 4 and 5, and all five: 7 and 5 against the others.' },
    { in: { weights: [7, 12, 30] }, out: 0, why: 'The heaviest crate weighs more than the two others together, and these two differ. Nothing can be loaded level.' },
  ],
  limits: [
    { is: 'Up to 22 crates', so: 'Each crate goes left, right or nowhere. That makes more than 31 billion ways for 22 crates, but only 177,147 for eleven.' },
    { is: 'Weights up to 1,000,000,000', so: 'One side can weigh more than 2,147,483,647, so the difference of the sides does not fit into 32 bits.' },
  ],
  hints: [
    'Three things can happen to a crate: left, right or not at all. What is the only number you need to know about a loading to see if it is level?',
    'Cut the crates into two halves. When do a loading of the first half and one of the second make a level raft together?',
    'Many pairs of loadings lead to the same selection. Can you tick off a whole row of selections at once instead of one pair after the other?',
  ],
  asks: {
    views: { crates: CRATES },
    *steps({ weights }) {
      yield { say: 'Four crates. Choose some of them and put each on the left or on the right side of the raft.', crates: crates(weights, []) }
      yield { say: 'A on the left, B on the right: 6 against 3. The raft tilts, so this loading is no good.', crates: crates(weights, [1, -1], { bad: [] }) }
      yield { say: 'A on the left, B and C on the right: 6 against 6. The selection A, B, C counts.', crates: crates(weights, [1, -1, -1]) }
      yield { say: 'All four can be loaded level as well, here with A and B against C and D.', crates: crates(weights, [1, 1, -1, -1]) }
      yield { say: 'A and C against B and D is level too, but it is the same selection. It does not count again.', crates: crates(weights, [1, -1, 1, -1]) }
      yield { say: 'With B and C, A and D, and B, C, D there are five selections. Return 5.', crates: crates(weights, []) }
    },
  },
  hidden: [
    { name: 'A single crate', in: { weights: [9] }, breaks: 'Counting the empty raft. One crate alone never stays level, so the answer is 0.' },
    { name: 'Six equal crates', in: { weights: [2, 2, 2, 2, 2, 2] }, breaks: 'Counting loadings, or taking equal crates for the same one. Every selection with 2, 4 or 6 crates works: 15, 15 and 1.', catches: ['Counts loadings instead of selections', 'Takes crates of the same weight for one'] },
    { name: 'One against all others', in: { weights: [10, 1, 2, 3, 4] }, breaks: 'Wanting the same number of crates on both sides. 10 stays level against the four others.', catches: ['Wants as many crates left as right'] },
    { name: 'Two against three', in: { weights: [3, 3, 2, 2, 2] }, breaks: 'Loading the heaviest first, always on the lighter side. Then the two crates of 3 never come to the same side.', catches: ['Puts the heaviest first on the lighter side', 'Takes crates of the same weight for one'] },
    { name: 'Five weights in a row', in: { weights: [4, 5, 6, 7, 8] }, breaks: 'Again the heaviest first: 8 and 7 belong together, against 4, 5 and 6.', catches: ['Puts the heaviest first on the lighter side'] },
    { name: 'Four crates of a billion', in: { weights: [1000000000, 1000000000, 1000000000, 1000000000, 294967296] }, breaks: 'Calculating with 32 bits. All five together weigh 4,294,967,296, and there that looks like 0.', catches: ['Calculates with 32 bits'] },
    { name: 'One kilogram more', in: { weights: [858993459, 858993459, 858993459, 858993459, 858993460] }, breaks: 'The same trap with five crates that weigh nearly the same. The fifth one fits to none of the others.', catches: ['Calculates with 32 bits'] },
    { name: 'Five large against one', in: { weights: [999999999, 999999998, 999999997, 999999996, 999999995, 705032689] }, breaks: 'A difference of 4,294,967,296 again, this time with crates on both sides.', catches: ['Calculates with 32 bits'] },
    { name: 'Twenty-two equal crates', size: 22, make: (r, n) => ({ weights: r.list(n, () => 1000000000) }), want: ({ weights }) => 2 ** (weights.length - 1) - 1, breaks: 'Going through all pairs with the same tilt. There are more than three billion, for only two million selections.', catches: ['every-loading', 'halves-pair-by-pair'] },
    { name: 'Round weights', size: 22, make: (r, n) => ({ weights: r.list(n, () => r.int(1, 10000) * 100000) }), breaks: 'Trying all 31 billion loadings. Equal tilts are rare here, so the two halves alone are enough.', catches: ['every-loading'] },
    { name: 'Every weight twice', size: 22, make: (r, n) => ({ weights: Array.from({ length: n }, (_, i) => 10000 * 3 ** (i % Math.ceil(n / 2))) }), breaks: 'Keeping too much for each tilt. Each weight is three times the one before, so all 177,147 tilts of a half differ.', catches: ['every-loading'] },
  ],
  random: (r) => ({ weights: r.list(r.int(2, 6), () => r.int(1, r.pick([4, 9]))) }),

  approaches: [
    {
      id: 'every-loading',
      name: 'Try every loading',
      time: 'O(3ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each crate has three places to go, so each further crate makes it three times as long. With 22 crates that is 31,381,059,609 loadings.',
      idea: [
        'Go through the crates one after the other. Each stays on the pier, goes to the left or goes to the right. Of the raft you only remember the tilt: what the left side weighs more than the right one.',
        'When all crates are decided and the tilt is 0, note the selection. It is a number with one bit for each crate, and a set keeps it once, however often it comes back.',
        'At the end take away the empty raft, for its tilt is 0 as well.',
      ],
      right: 'Every loading is one row of decisions, and all of them are tried. A selection gets into the set exactly when at least one of its loadings has the tilt 0, which is what the task asks for.',
      use: 'Up to about 13 crates. It is also the best way to check a cleverer solution on small inputs.',
      views: { crates: CRATES, found: { type: 'set', label: 'level selections' } },
      *steps({ weights }) {
        const n = weights.length, found = []
        yield { at: ['first'], say: `${n === 1 ? 'One crate' : `${n} crates`} with three places each: ${(3 ** n).toLocaleString('en')} loadings. Look at those with the tilt 0.`, vars: {}, crates: crates(weights, []), found: { cells: [] } }
        const rows = []
        ;(function load(sides, tilt) {
          if (sides.length === n) { if (!tilt) rows.push([...sides]); return }
          for (const side of [0, 1, -1]) load([...sides, side], tilt + side * weights[sides.length])
        })([], 0)
        for (const [k, sides] of rows.entries()) {
          const name = nameOf(sides.reduce((all, side, i) => (side ? all | (1 << i) : all), 0)), old = found.includes(name)
          if (!old) found.push(name)
          if (k < HEAD) yield { at: ['level', 'keep'], say: k ? `${sideText(sides)}: level. ${old ? `${name} is in the set already.` : `Put ${name} into the set.`}` : 'Nothing on the raft: the tilt is 0. This comes into the set too, for now.', vars: { tilt: 0 }, crates: crates(weights, sides), found: { cells: [...found], tone: { [old ? 'pair' : 'now']: [name] } } }
        }
        if (rows.length > HEAD) yield { at: ['level', 'keep'], say: `${rows.length - HEAD} more loadings are level.`, vars: { tilt: 0 }, crates: crates(weights, []), found: { cells: [...found] } }
        yield { at: ['end'], say: `The set has ${found.length === 1 ? 'one entry' : `${found.length} entries`}, and one is the empty raft. Return ${found.length - 1}.`, vars: {}, crates: crates(weights, []), found: { cells: [...found], tone: { good: found.slice(1), gone: ['-'] } } }
        return found.length - 1
      },
      code: {
        python: `
def count_level_loads(weights):
    found = set()

    def load(i, tilt, chosen):
        if i == len(weights):
            if tilt == 0:                                 #@ level
                found.add(chosen)                         #@ keep
            return
        load(i + 1, tilt, chosen)
        load(i + 1, tilt + weights[i], chosen | 1 << i)
        load(i + 1, tilt - weights[i], chosen | 1 << i)

    load(0, 0, 0)                                         #@ first
    return len(found) - 1                                 #@ end
`,
        js: `
function countLevelLoads(weights) {
  const found = new Set();

  function load(i, tilt, chosen) {
    if (i === weights.length) {
      if (tilt === 0)                                     //@ level
        found.add(chosen);                                //@ keep
      return;
    }
    load(i + 1, tilt, chosen);
    load(i + 1, tilt + weights[i], chosen | 1 << i);
    load(i + 1, tilt - weights[i], chosen | 1 << i);
  }

  load(0, 0, 0);                                          //@ first
  return found.size - 1;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] weights;
  static Set<Integer> found;

  static void load(int i, long tilt, int chosen) {
    if (i == weights.length) {
      if (tilt == 0)                                      //@ level
        found.add(chosen);                                //@ keep
      return;
    }
    load(i + 1, tilt, chosen);
    load(i + 1, tilt + weights[i], chosen | 1 << i);
    load(i + 1, tilt - weights[i], chosen | 1 << i);
  }

  static int countLevelLoads(int[] all) {
    weights = all;
    found = new HashSet<>();
    load(0, 0, 0);                                        //@ first
    return found.size() - 1;                              //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

unordered_set<int> found;

void load(const vector<int>& weights, size_t i, long long tilt, int chosen) {
  if (i == weights.size()) {
    if (tilt == 0)                                        //@ level
      found.insert(chosen);                               //@ keep
    return;
  }
  load(weights, i + 1, tilt, chosen);
  load(weights, i + 1, tilt + weights[i], chosen | 1 << i);
  load(weights, i + 1, tilt - weights[i], chosen | 1 << i);
}

int countLevelLoads(const vector<int>& weights) {
  found.clear();
  load(weights, 0, 0, 0);                                 //@ first
  return found.size() - 1;                                //@ end
}
`,
      },
    },
    {
      id: 'halves-pair-by-pair',
      name: 'Two halves, pair by pair',
      time: 'O(3^(n/2) + p)', space: 'O(3^(n/2) + 2ⁿ)',
      growth: false,
      cost: 'Each half has at most 3^11 = 177,147 loadings. To these come the p pairs with the same tilt. When the weights are all different and large there are few. When all crates weigh the same there are more than three billion.',
      idea: [
        'Cut the crates into two halves and make all loadings of each half. Together they are level when the tilt of one half cancels the tilt of the other.',
        'Turn the second half around, left for right. Its tilt changes the sign, and its selection stays the same. So you can look for the same tilt in both halves.',
        'Write down for each tilt of the second half the selections that reach it. Then take each loading of the first half, look up its tilt, and tick the selection that each pair makes.',
      ],
      right: 'A loading of all crates is a loading of the first half together with one of the second, and its tilt is the sum of both tilts. It is 0 exactly when the second half, turned around, has the tilt of the first. All such pairs are looked at, and ticking a selection twice changes nothing.',
      use: 'When equal tilts are rare. In the other case the number of pairs, not the number of loadings, decides about the time.',
      views: { crates: CRATES, tilts: { type: 'map', label: 'tilt: selections of the second half' }, found: { type: 'set', label: 'level selections' } },
      *steps({ weights }) {
        const half = weights.length >> 1, tilts = new Map(), found = []
        for (const { tilt, chosen } of loadings(weights.slice(half))) tilts.set(tilt, [...(tilts.get(tilt) ?? []), nameOf(chosen << half)])
        const pairs = [...tilts].sort((a, b) => a[0] - b[0]).map(([tilt, names]) => [`${tilt}`, names.join(' ')])
        yield { at: ['second'], say: `Load the second half, ${nameOf(((1 << (weights.length - half)) - 1) << half)}, in all ways. For each tilt, note the selections that reach it.`, vars: {}, crates: crates(weights, []), tilts: { pairs }, found: { cells: [] } }
        const rows = loadings(weights.slice(0, half))
        for (const { sides, tilt, chosen } of rows) {
          const fits = (tilts.get(tilt) ?? []).map((name) => `${nameOf(chosen)}${name}`.replace(/-/g, '') || '-')
          const fresh = [...new Set(fits)].filter((name) => !found.includes(name))
          found.push(...fresh)
          yield { at: fits.length ? ['first', 'pair', 'keep'] : ['first', 'pair'], say: `First half: ${sideText(sides)}, tilt ${tilt}. ${!fits.length ? 'The second half never has this tilt.' : fresh.length ? `New: ${list(fresh.map((name) => (name === '-' ? 'the empty raft' : name)))}.` : 'All pairs are known already.'}`, vars: { tilt }, crates: crates(weights, sides), tilts: { pairs, tone: { now: fits.length ? [`${tilt}`] : [] } }, found: { cells: [...found], tone: { now: fresh } } }
        }
        yield { at: ['end'], say: `${found.length === 1 ? 'One selection is' : `${found.length} selections are`} ticked, one of them the empty raft. Return ${found.length - 1}.`, vars: {}, crates: crates(weights, []), tilts: { pairs }, found: { cells: [...found], tone: { good: found.filter((name) => name !== '-'), gone: ['-'] } } }
        return found.length - 1
      },
      code: {
        python: `
def loadings(part):
    rows = [(0, 0)]                                       # tilt and selection
    for i, w in enumerate(part):
        rows += ([(tilt + w, chosen | 1 << i) for tilt, chosen in rows]
                 + [(tilt - w, chosen | 1 << i) for tilt, chosen in rows])
    return rows


def count_level_loads(weights):
    half = len(weights) // 2
    second = {}
    for tilt, chosen in loadings(weights[half:]):         #@ second
        second.setdefault(tilt, []).append(chosen)        #@ second

    found = set()
    for tilt, chosen in loadings(weights[:half]):         #@ first
        for other in second.get(tilt, []):                #@ pair
            found.add(chosen | other << half)             #@ keep
    return len(found) - 1                                 #@ end
`,
        js: `
function loadings(part) {
  const rows = [[0, 0]];                                  // tilt and selection
  part.forEach((w, i) => {
    for (const side of [w, -w]) {
      const old = 3 ** i;
      for (let k = 0; k < old; k++) rows.push([rows[k][0] + side, rows[k][1] | 1 << i]);
    }
  });
  return rows;
}

function countLevelLoads(weights) {
  const half = weights.length >> 1, second = new Map();
  for (const [tilt, chosen] of loadings(weights.slice(half))) {   //@ second
    if (!second.has(tilt)) second.set(tilt, []);          //@ second
    second.get(tilt).push(chosen);                        //@ second
  }

  const found = new Uint8Array(2 ** weights.length);
  let count = 0;
  for (const [tilt, chosen] of loadings(weights.slice(0, half))) {   //@ first
    for (const other of second.get(tilt) ?? []) {         //@ pair
      const both = chosen | other << half;                //@ keep
      if (found[both] === 0) count++;                     //@ keep
      found[both] = 1;                                    //@ keep
    }
  }
  return count - 1;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  // [0] holds the tilts, [1] the selections
  static long[][] loadings(int[] weights, int start, int end) {
    int size = 1;
    for (int i = start; i < end; i++) size *= 3;
    long[][] rows = new long[2][size];
    for (int i = start, old = 1; i < end; i++, old *= 3) {
      for (int k = 0; k < 2 * old; k++) {
        rows[0][old + k] = rows[0][k % old] + (k < old ? weights[i] : -weights[i]);
        rows[1][old + k] = rows[1][k % old] | 1L << (i - start);
      }
    }
    return rows;
  }

  static int countLevelLoads(int[] weights) {
    int n = weights.length, half = n / 2, count = 0;
    Map<Long, List<Integer>> second = new HashMap<>();
    long[][] rows = loadings(weights, half, n);           //@ second
    for (int k = 0; k < rows[0].length; k++) {            //@ second
      second.computeIfAbsent(rows[0][k], x -> new ArrayList<>()).add((int) rows[1][k]);   //@ second
    }

    boolean[] found = new boolean[1 << n];
    rows = loadings(weights, 0, half);
    for (int k = 0; k < rows[0].length; k++) {            //@ first
      List<Integer> same = second.getOrDefault(rows[0][k], List.of());   //@ first
      for (int other : same) {                            //@ pair
        int both = (int) rows[1][k] | other << half;      //@ keep
        if (!found[both]) count++;                        //@ keep
        found[both] = true;                               //@ keep
      }
    }
    return count - 1;                                     //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

// tilt and selection of every loading
vector<pair<long long, int>> loadings(const vector<int>& weights, int start, int end) {
  vector<pair<long long, int>> rows = {{0, 0}};
  for (int i = start; i < end; i++) {
    size_t old = rows.size();
    for (long long side : {(long long)weights[i], -(long long)weights[i]}) {
      for (size_t k = 0; k < old; k++) {
        rows.push_back({rows[k].first + side, rows[k].second | 1 << (i - start)});
      }
    }
  }
  return rows;
}

int countLevelLoads(const vector<int>& weights) {
  int n = weights.size(), half = n / 2, count = 0;
  unordered_map<long long, vector<int>> second;
  for (auto [tilt, chosen] : loadings(weights, half, n)) {   //@ second
    second[tilt].push_back(chosen);                       //@ second
  }

  vector<char> found(1 << n, 0);
  for (auto [tilt, chosen] : loadings(weights, 0, half)) {   //@ first
    auto same = second.find(tilt);                        //@ first
    if (same == second.end()) continue;
    for (int other : same->second) {                      //@ pair
      int both = chosen | other << half;                  //@ keep
      if (!found[both]) count++;                          //@ keep
      found[both] = 1;                                    //@ keep
    }
  }
  return count - 1;                                       //@ end
}
`,
      },
    },
    {
      id: 'halves-row-by-row',
      name: 'Two halves, a whole row at once',
      time: 'O(6^(n/2) / 64)', space: 'O(6^(n/2) / 64)',
      cost: 'There are 3^(n/2) loadings in each half, and each of them joins one row of 2^(n/2) bits, 64 bits at a time. For 22 crates that is 177,147 rows of 2,048 bits, whatever the crates weigh.',
      idea: [
        'The pairs are many, but the selections are few: with 22 crates only 2,048 in each half. Draw a table with a row for each selection of the first half and a column for each selection of the second. What has to be counted is the number of ticked cells.',
        'For each tilt of the second half, keep a row of bits: bit c is set when selection c can reach this tilt. That is one long number.',
        'Take each loading of the first half, look up the bits for its tilt, and join them to the row of its selection with OR. All the pairs of this loading are ticked in one go. At the end count the bits and take away the empty raft.',
      ],
      right: 'Cell (a, c) of the table is ticked exactly when selection a of the first half has a loading with some tilt, and selection c of the second half has one with the same tilt. Turned around, the second one cancels the first, so a and c together are level. OR leaves a tick that is there already as it is, so no selection counts twice.',
      use: 'Whenever you want to know which pairs exist, not how many ways lead to them. Then rows of bits that are joined with OR replace the walk through all pairs.',
      views: { crates: CRATES, table: { type: 'grid', look: 'table', label: 'first half down, second half across' }, tilts: { type: 'map', label: 'tilt: selections of the second half' } },
      *steps({ weights }) {
        const half = weights.length >> 1, tilts = new Map(), rest = weights.length - half
        const left = Array.from({ length: 1 << half }, (_, a) => nameOf(a)), top = Array.from({ length: 1 << rest }, (_, c) => nameOf(c << half))
        const ticks = left.map(() => top.map(() => ''))
        for (const { tilt, chosen } of loadings(weights.slice(half))) tilts.set(tilt, [...new Set([...(tilts.get(tilt) ?? []), chosen])])
        const pairs = [...tilts].sort((a, b) => a[0] - b[0]).map(([tilt, all]) => [`${tilt}`, all.map((c) => top[c]).join(' ')])
        const table = (tone = {}) => ({ rows: ticks.map((row) => [...row]), left, top, tone })
        yield { at: ['bits'], say: `Load the second half, ${top.at(-1)}, in all ways. For each tilt, mark the selections that reach it.`, vars: {}, crates: crates(weights, []), table: table(), tilts: { pairs } }
        for (const { sides, tilt, chosen } of loadings(weights.slice(0, half))) {
          const columns = tilts.get(tilt) ?? [], fresh = columns.filter((c) => !ticks[chosen][c])
          columns.forEach((c) => { ticks[chosen][c] = 'x' })
          yield { at: ['rows', 'join'], say: `First half: ${sideText(sides)}, tilt ${tilt}. ${!columns.length ? 'The second half never has this tilt.' : `Join the columns ${list(columns.map((c) => top[c]))} to row ${left[chosen]}.${fresh.length ? '' : ' Nothing new.'}`}`.replace('columns', columns.length === 1 ? 'column' : 'columns'), vars: { tilt }, crates: crates(weights, sides), table: table({ now: fresh.map((c) => [chosen, c]), pair: columns.filter((c) => !fresh.includes(c)).map((c) => [chosen, c]) }), tilts: { pairs, tone: { now: columns.length ? [`${tilt}`] : [] } } }
        }
        const cells = ticks.flatMap((row, a) => row.flatMap((x, c) => (x ? [[a, c]] : [])))
        yield { at: ['end'], say: `${cells.length === 1 ? 'One cell is' : `${cells.length} cells are`} ticked. The one at the top left is the empty raft. Return ${cells.length - 1}.`, vars: {}, crates: crates(weights, []), table: table({ good: cells.slice(1), gone: [[0, 0]] }), tilts: { pairs } }
        return cells.length - 1
      },
      code: {
        python: `
def loadings(part):
    rows = [(0, 0)]                                       # tilt and selection
    for i, w in enumerate(part):
        rows += ([(tilt + w, chosen | 1 << i) for tilt, chosen in rows]
                 + [(tilt - w, chosen | 1 << i) for tilt, chosen in rows])
    return rows


def count_level_loads(weights):
    half = len(weights) // 2
    marks = {}
    for tilt, chosen in loadings(weights[half:]):         #@ bits
        marks[tilt] = marks.get(tilt, 0) | 1 << chosen    #@ bits

    table = [0] * (1 << half)
    for tilt, chosen in loadings(weights[:half]):         #@ rows
        table[chosen] |= marks.get(tilt, 0)               #@ join
    return sum(bin(row).count("1") for row in table) - 1  #@ end
`,
        js: `
function loadings(part) {
  const rows = [[0, 0]];                                  // tilt and selection
  part.forEach((w, i) => {
    for (const side of [w, -w]) {
      const old = 3 ** i;
      for (let k = 0; k < old; k++) rows.push([rows[k][0] + side, rows[k][1] | 1 << i]);
    }
  });
  return rows;
}

function countLevelLoads(weights) {
  const half = weights.length >> 1, marks = new Map();
  const words = Math.ceil(2 ** (weights.length - half) / 32);
  for (const [tilt, chosen] of loadings(weights.slice(half))) {   //@ bits
    if (!marks.has(tilt)) marks.set(tilt, new Int32Array(words));   //@ bits
    marks.get(tilt)[chosen >> 5] |= 1 << (chosen & 31);   //@ bits
  }

  const table = Array.from({ length: 2 ** half }, () => new Int32Array(words));
  for (const [tilt, chosen] of loadings(weights.slice(0, half))) {   //@ rows
    const bits = marks.get(tilt), row = table[chosen];    //@ join
    for (let k = 0; bits && k < words; k++) row[k] |= bits[k];   //@ join
  }

  let count = 0;
  for (const row of table) {
    for (let word of row) for (; word !== 0; word &= word - 1) count++;
  }
  return count - 1;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  // [0] holds the tilts, [1] the selections
  static long[][] loadings(int[] weights, int start, int end) {
    int size = 1;
    for (int i = start; i < end; i++) size *= 3;
    long[][] rows = new long[2][size];
    for (int i = start, old = 1; i < end; i++, old *= 3) {
      for (int k = 0; k < 2 * old; k++) {
        rows[0][old + k] = rows[0][k % old] + (k < old ? weights[i] : -weights[i]);
        rows[1][old + k] = rows[1][k % old] | 1L << (i - start);
      }
    }
    return rows;
  }

  static int countLevelLoads(int[] weights) {
    int n = weights.length, half = n / 2, count = 0;
    Map<Long, BitSet> marks = new HashMap<>();
    long[][] rows = loadings(weights, half, n);           //@ bits
    for (int k = 0; k < rows[0].length; k++) {            //@ bits
      marks.computeIfAbsent(rows[0][k], x -> new BitSet()).set((int) rows[1][k]);   //@ bits
    }

    BitSet[] table = new BitSet[1 << half];
    for (int a = 0; a < table.length; a++) table[a] = new BitSet();
    rows = loadings(weights, 0, half);
    for (int k = 0; k < rows[0].length; k++) {            //@ rows
      BitSet bits = marks.get(rows[0][k]);                //@ join
      if (bits != null) table[(int) rows[1][k]].or(bits);   //@ join
    }
    for (BitSet row : table) count += row.cardinality();
    return count - 1;                                     //@ end
  }
}
`,
        cpp: `
#include <bitset>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

// tilt and selection of every loading
vector<pair<long long, int>> loadings(const vector<int>& weights, int start, int end) {
  vector<pair<long long, int>> rows = {{0, 0}};
  for (int i = start; i < end; i++) {
    size_t old = rows.size();
    for (long long side : {(long long)weights[i], -(long long)weights[i]}) {
      for (size_t k = 0; k < old; k++) {
        rows.push_back({rows[k].first + side, rows[k].second | 1 << (i - start)});
      }
    }
  }
  return rows;
}

int countLevelLoads(const vector<int>& weights) {
  int n = weights.size(), half = n / 2, count = 0;
  unordered_map<long long, bitset<2048>> marks;           // eleven crates, 2,048 selections
  for (auto [tilt, chosen] : loadings(weights, half, n)) {   //@ bits
    marks[tilt][chosen] = 1;                              //@ bits
  }

  vector<bitset<2048>> table(1 << half);
  for (auto [tilt, chosen] : loadings(weights, 0, half)) {   //@ rows
    auto bits = marks.find(tilt);                         //@ join
    if (bits != marks.end()) table[chosen] |= bits->second;   //@ join
  }
  for (const auto& row : table) count += row.count();
  return count - 1;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts loadings instead of selections', js: SOLVER.replace('found.add(chosen)', 'found.add(found.size)').replace('return found.size - 1', 'return (found.size - 1) / 2') },
    { name: 'Calculates with 32 bits', js: SOLVER.replace('tilt + weights[i],', '(tilt + weights[i]) | 0,').replace('tilt - weights[i],', '(tilt - weights[i]) | 0,') },
    { name: 'Wants as many crates left as right', js: SOLVER.replace('tilt === 0)', 'tilt === 0 && crates === 0)') },
    { name: 'Takes crates of the same weight for one', js: SOLVER.replace('found.add(chosen)', 'found.add(weights.filter((_, i) => chosen >> i & 1).sort((a, b) => a - b).join())') },
    { name: 'Puts the heaviest first on the lighter side', js: `
function countLevelLoads(weights) {
  let count = 0;
  for (let chosen = 1; chosen < 2 ** weights.length; chosen++) {
    const crates = weights.filter((_, i) => chosen >> i & 1).sort((a, b) => b - a);
    let left = 0, right = 0;
    for (const w of crates) if (left <= right) left += w; else right += w;
    if (left === right) count++;
  }
  return count;
}
` },
  ],
  mistakes: [
    { title: 'Loadings are counted, not selections', text: 'Each level loading has a mirror image, so half of them may look like the answer. But with four crates, two and two alike, there are level loadings that are no mirror images and still use the same crates. Count what is on the raft, not how it lies there.', wrong: 'Counts loadings instead of selections', shows: { weights: [2, 2, 5, 5] } },
    { title: 'The tilt is kept in 32 bits', text: 'Eleven crates of a billion on one side weigh 11,000,000,000. With 32 bits the number starts again from below, and a difference of 4,294,967,296 looks like a level raft.' },
    { title: 'Equal crates are taken for one', text: 'A selection is made of crates, not of weights. With three crates of 8 there are three ways to choose two of them. So remember which crates are chosen, for example with one bit for each.', wrong: 'Takes crates of the same weight for one', shows: { weights: [8, 8, 8] } },
    { title: 'Heaviest first, always on the lighter side', text: 'This looks sensible and often works, but it cannot prove that a selection is impossible. With 3, 3, 2, 2, 2 it parts the two heavy crates at once, and then nothing fits any more.', wrong: 'Puts the heaviest first on the lighter side', shows: { weights: [3, 3, 2, 2, 2] } },
  ],
  questions: [
    { q: 'Why two halves and not three thirds?', a: 'With two halves one look into a table tells what fits. With three parts you would have to try all pairs of loadings of two parts before you can look up the third. That is 3 to the power of two thirds of n, more than before.' },
    { q: 'Do I need the tilts below 0?', a: 'Not really. Each loading has a mirror image with the same crates and the opposite tilt. If you leave out the negative tilts in both halves, you save half of the work. The code keeps them because it stays shorter.' },
    { q: 'Is a table with all selections not too large?', a: 'No. It has 2,048 rows with 2,048 bits each, and that is half a megabyte. A table with one whole number for each selection would be 32 times as large.' },
    { q: 'Could I count with a table of all sums instead?', a: 'Only if the weights were small. Here the sum can reach 22 billion, and for most sums nothing would be written down. The number of crates is small, so the work has to hang on that.' },
    { q: 'What if the number of crates is odd?', a: 'Then one half gets one crate more, such as 10 and 11. The larger half decides about the time, so cut as close to the middle as you can.' },
  ],
  related: ['split-into-k-equal-groups', 'sums-of-all-selections', 'all-selections-of-a-list', 'numbers-that-add-up-to-a-target', 'reach-a-sum-with-forty-numbers', 'split-into-two-equal-sums'],
}
