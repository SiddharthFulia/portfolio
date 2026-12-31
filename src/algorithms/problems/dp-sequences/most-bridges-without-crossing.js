const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n) => (n === 1 ? '1 bridge' : `${n} bridges`)
const named = ([n, s]) => `N${n}-S${s}`
const crosses = ([a, b], [n, s]) => (a - n) * (b - s) < 0
const towns = (plans, side) => [...new Set(plans.map((p) => p[side]))].sort((a, b) => a - b)
const inOrder = (plans) => [...plans].sort((p, q) => p[0] - q[0] || p[1] - q[1])
// The two banks with every town that has a plan. `paths` and `tone` name plans and towns, not places in a list
const river = (plans, paths = {}, tone = {}) => {
  const north = towns(plans, 0), south = towns(plans, 1), wide = Math.max(north.length, south.length)
  const spread = (list, y) => list.map((_, i) => [list.length < 2 ? (wide - 1) / 2 : (i * (wide - 1)) / (list.length - 1), y])
  const edge = ([n, s]) => [north.indexOf(n), north.length + south.indexOf(s)], nodes = [...north.map((n) => `N${n}`), ...south.map((s) => `S${s}`)]
  const each = (groups, to) => Object.fromEntries(Object.entries(groups).map(([t, list]) => [t, list.map(to)]))
  return { nodes, pos: [...spread(north, 0), ...spread(south, 1.9)], edges: plans.map(edge), paths: each(paths, edge), tone: each(tone, (name) => nodes.indexOf(name)) }
}
const RIVER = { type: 'graph', label: 'north bank above, south bank below' }

export default {
  rank: 512,
  title: 'Most bridges without crossing',
  also: ['building bridges', 'maximum non-crossing bridges', 'longest non-decreasing selection'],
  level: 'medium',
  tags: ['dynamic programming', 'sorting', 'binary search', 'matrix'],
  topics: ['dp-lis'],
  about: 'Towns lie on both banks of a river, and there are plans for bridges. Build as many as possible so that no two of them cross.',

  task: [
    'A river runs from west to east. On the north bank and on the south bank lie towns, numbered from west to east on each side. Every entry of `plans` is one planned bridge: `[n, s]` leads straight from town `n` in the north to town `s` in the south.',
    'Two bridges must not cross over the water. Bridges that share a town only touch there, and that is allowed. Return the largest number of bridges that can be built. The plans come in any order, and none of them is there twice.',
  ],
  call: {
    name: 'mostBridges',
    takes: { plans: { type: 'int[][]', label: 'Plans: north town, south town', min: 1, max: 1000, least: 1, upTo: 100000, most: 7 } },
    gives: 'int',
    valid({ plans }) {
      if (plans.some((p) => p.length !== 2)) return 'Every plan needs two towns, the one in the north and the one in the south.'
      if (new Set(plans.map(([n, s]) => n * 1001 + s)).size < plans.length) return 'Every plan may be there only once.'
      return undefined
    },
  },
  examples: [
    { in: { plans: [[1, 4], [5, 5], [2, 1], [4, 2], [3, 5], [2, 2], [5, 3]] }, out: 5, why: 'Without N1-S4 and N3-S5 nothing crosses any more. The other five touch in the towns N2, N5 and S2, which is fine.' },
    { in: { plans: [[1, 3], [2, 2], [3, 1]] }, out: 1, why: 'Each of the three crosses both others.' },
    { in: { plans: [[2, 1], [2, 4], [2, 3]] }, out: 3, why: 'All of them begin in the same town and spread out like a fan.' },
  ],
  limits: [
    { is: '1 to 100,000 plans', so: 'Comparing each plan with every other one would be 5 billion pairs. Trying all selections is out of the question.' },
    { is: 'Town numbers from 1 to 1,000 on both banks', so: 'There are at most 1,000,000 pairs of towns, so a table with one entry for each pair is possible.' },
  ],
  hints: [
    'Take two bridges that cross. Compare their towns in the north, then their towns in the south. What do you notice?',
    'Put the plans in order of their north towns. What has to be true for the south towns of the bridges you build?',
    'Two bridges may begin in the same north town. In which order do they have to stand so that this rule fits them as well?',
  ],
  asks: {
    views: { river: RIVER },
    *steps({ plans }) {
      const draw = (say, paths, tone) => ({ say, river: river(plans, paths, tone) })
      yield draw('Five towns lie on each bank, numbered from west to east. Seven bridges are planned.')
      yield draw('N1-S4 and N2-S1 cross over the water. Only one of the two can be built.', { bad: [[1, 4], [2, 1]] })
      yield draw('N2-S1 and N2-S2 share a town. They touch there but do not cross, so both can be built.', { good: [[2, 1], [2, 2]] }, { good: ['N2'] })
      yield draw('N1-S4, N3-S5 and N5-S5 go together. These are three bridges, but more are possible.', { pair: [[1, 4], [3, 5], [5, 5]] })
      yield draw('Here are five bridges, and no two of them cross. Six are not possible, so return 5.', { good: [[2, 1], [2, 2], [4, 2], [5, 3], [5, 5]], gone: [[1, 4], [3, 5]] })
    },
  },
  cases: [
    { name: 'One plan', in: { plans: [[7, 7]] } },
    { name: 'All four cross each other', in: { plans: [[1, 4], [2, 3], [3, 2], [4, 1]] } },
    { name: 'All to the same town', in: { plans: [[1, 3], [5, 3], [2, 3], [4, 3]] } },
    { name: 'Side by side, listed backwards', in: { plans: [[4, 4], [3, 3], [2, 2], [1, 1]] } },
    { name: 'One long bridge blocks three', in: { plans: [[1, 9], [2, 3], [4, 5], [6, 7]] } },
    { name: 'To and fro between the banks', in: { plans: [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3]] } },
    { name: 'Two groups that cross', in: { plans: [[1, 5], [2, 6], [3, 7], [5, 1], [6, 2], [7, 3], [8, 4]] } },
    { name: 'First and last towns', in: { plans: [[1000, 1], [1, 1000], [1000, 1000], [1, 1]] } },
    { name: 'The first plan is in the way', in: { plans: [[2, 5], [3, 3], [1, 1], [3, 2], [4, 3]] } },
  ],
  large: [1000, 100000],
  random(r, n = null) {
    const last = n ? 1000 : r.pick([3, 4, 5]), size = n ?? r.int(1, 7), seen = new Set(), plans = []
    while (plans.length < size) {
      const p = [r.int(1, last), r.int(1, last)]
      if (!seen.has(p.join())) { seen.add(p.join()); plans.push(p) }
    }
    return { plans }
  },
  worst: (n) => ({ plans: range(0, n).map((i) => (i * 7919 + 13) % 1000000).map((v) => [1 + Math.floor(v / 1000), 1 + (v % 1000)]) }),

  approaches: [
    {
      id: 'try-every-selection',
      name: 'Try every selection',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'Each plan is built or left out. If no two plans cross, 30 of them give more than a billion selections, and each new bridge is compared with all that stand already.',
      idea: [
        'Go through the plans one after the other. If a bridge crosses none of those already built, there are two ways to go on: with it and without it. If it crosses one, it has to be left out.',
        'Two bridges cross when one of them begins further east in the north and ends further west in the south. In numbers: the difference of the north towns and the difference of the south towns have different signs, so their product is below 0.',
      ],
      right: 'Every selection without a crossing is one series of yes and no, and all of these are walked through. A bridge is refused only if it crosses one that is built, so no allowed selection is missed.',
      use: 'To check a faster way with up to 15 plans.',
      views: { river: RIVER },
      *steps({ plans }) {
        const n = plans.length
        let best = 0, most = [], count = 0
        const draw = (at, say, i, built, paths) => ({ at, say, vars: { i, built: built.length, best }, river: river(plans, paths) })
        function* build(i, built) {
          if (i === n) {
            count++
            if (built.length > best) {
              best = built.length
              most = built
              yield draw('done', count === 1 ? `All plans have been looked at: ${many(best)}. That is the first selection. Now go back and leave out others.` : `Selection ${count} has ${many(best)}, more than any before: ${spoken(built.map(named))}.`, i, built, { good: built, gone: plans.filter((p) => !built.includes(p)) })
            }
            return
          }
          const wall = built.find((b) => crosses(b, plans[i])), rest = plans.slice(i + 1)
          if (!count) yield draw(wall ? ['fits', 'leave'] : ['fits', 'take'], wall ? `${named(plans[i])} crosses ${named(wall)}, which is built already. Leave it out.` : `${named(plans[i])} ${built.length ? 'crosses none of the bridges built so far' : 'is the first one'}. Build it.`, i, built, { good: built.filter((b) => b !== wall), ...(wall ? { bad: [plans[i], wall] } : { now: [plans[i]] }), gone: plans.slice(0, i).filter((p) => !built.includes(p) && !rest.includes(p)) })
          if (!wall) yield* build(i + 1, [...built, plans[i]])
          yield* build(i + 1, built)
        }
        yield* build(0, [])
        yield draw('end', `${count === 1 ? 'There is only one selection' : `There are ${count} selections without a crossing`}. The largest has ${many(best)}.`, n, most, { good: most, gone: plans.filter((p) => !most.includes(p)) })
        return best
      },
      code: {
        python: `
def most_bridges(plans):
    built = []

    def build(i):
        if i == len(plans):
            return len(built)                        #@ done
        n, s = plans[i]
        best = 0
        if all((n - a) * (s - b) >= 0 for a, b in built):   #@ fits
            built.append(plans[i])
            best = build(i + 1)                      #@ take
            built.pop()
        return max(best, build(i + 1))               #@ leave

    return build(0)                                  #@ end
`,
        js: `
function mostBridges(plans) {
  const built = [];

  function build(i) {
    if (i === plans.length) return built.length;     //@ done
    const [n, s] = plans[i];
    let best = 0;
    if (built.every(([a, b]) => (n - a) * (s - b) >= 0)) {   //@ fits
      built.push(plans[i]);
      best = build(i + 1);                           //@ take
      built.pop();
    }
    return Math.max(best, build(i + 1));             //@ leave
  }

  return build(0);                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostBridges(int[][] plans) {
    return build(plans, 0, new ArrayList<>());       //@ end
  }

  static int build(int[][] plans, int i, List<int[]> built) {
    if (i == plans.length) return built.size();      //@ done
    int best = 0;
    boolean fits = true;
    for (int[] b : built) {
      if ((plans[i][0] - b[0]) * (plans[i][1] - b[1]) < 0) fits = false;   //@ fits
    }
    if (fits) {
      built.add(plans[i]);
      best = build(plans, i + 1, built);             //@ take
      built.remove(built.size() - 1);
    }
    return Math.max(best, build(plans, i + 1, built));   //@ leave
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int build(const vector<vector<int>>& plans, size_t i, vector<vector<int>>& built) {
  if (i == plans.size()) return built.size();        //@ done
  int best = 0;
  bool fits = true;
  for (const auto& b : built) {
    if ((plans[i][0] - b[0]) * (plans[i][1] - b[1]) < 0) fits = false;   //@ fits
  }
  if (fits) {
    built.push_back(plans[i]);
    best = build(plans, i + 1, built);               //@ take
    built.pop_back();
  }
  return max(best, build(plans, i + 1, built));      //@ leave
}

int mostBridges(const vector<vector<int>>& plans) {
  vector<vector<int>> built;
  return build(plans, 0, built);                     //@ end
}
`,
      },
    },
    {
      id: 'cut-the-land-into-parts',
      name: 'Let the land grow from west to east',
      time: 'O(a · b)', space: 'O(a · b)', growth: false,
      cost: 'a is the number of towns in the north, b the number in the south. Every pair of towns is looked at once, for 1,000 towns on each side one million pairs.',
      idea: [
        'Look at the western part of the land only: the first n towns in the north and the first s towns in the south. How many bridges can be built between these? Answer that for small parts first and let them grow.',
        'If there is a plan from town n to town s, build it. It connects the two last towns of this part, so everything else lies west of it and nothing can cross it. For the rest of this part take the better of two smaller ones: the part without town n, or the part without town s.',
      ],
      right: 'Can both last towns need further bridges, town n one to the west and town s one to the west? No, these two would cross each other. So apart from the bridge between them, at least one of the two towns has no bridge and can be left out. That gives exactly the two smaller parts, and both are worked out already.',
      use: 'When there are few towns and very many plans. No sorting and no search is needed.',
      views: { river: RIVER, table: { type: 'grid', label: 'bridges between N1 … Nn and S1 … Ss' } },
      *steps({ plans }) {
        const north = towns(plans, 0), south = towns(plans, 1), best = north.map(() => south.map(() => null))
        const at = (i, j) => (i < 0 || j < 0 ? [] : best[i][j])
        const draw = (mark, say, i, j, paths = {}, tone = {}, arrows = [], look = {}) => ({
          at: mark, say, vars: i === null ? {} : { n: north[i], s: south[j] }, river: river(plans, paths, tone),
          table: { rows: best.map((row) => row.map((list) => (list ? list.length : ''))), top: south.map((s) => `S${s}`), left: north.map((n) => `N${n}`), tone: look, arrows },
        })
        const outside = (i, j) => [...north.slice(i + 1).map((n) => `N${n}`), ...south.slice(j + 1).map((s) => `S${s}`)]
        yield draw('begin', 'Each entry of the table stands for a part of the land that begins in the west. Without any town there is no bridge, so everything begins at 0.', null, null)
        for (const [i, n] of north.entries()) {
          let j = 0
          while (j < south.length) {
            const first = j
            while (j < south.length && !plans.some(([a, b]) => a === n && b === south[j])) { best[i][j] = at(i - 1, j).length >= at(i, j - 1).length ? at(i - 1, j) : at(i, j - 1); j++ }
            if (j > first) yield draw('copy', `No plan leads from N${n} to ${spoken(range(first, j).map((k) => `S${south[k]}`))}. Take the larger number from above or from the left: ${range(first, j).map((k) => best[i][k].length).join(', ')}.`, i, j - 1, { pair: best[i][j - 1] }, { now: [`N${n}`], gone: outside(i, j - 1) }, [], { now: range(first, j).map((k) => [i, k]) })
            if (j < south.length) {
              const up = at(i - 1, j), side = at(i, j - 1), fromUp = up.length >= side.length, old = fromUp ? up : side, from = fromUp ? [i - 1, j] : [i, j - 1], there = from.every((k) => k >= 0), plan = [n, south[j]]
              best[i][j] = [...old, plan]
              yield draw(['copy', 'add'], `${named(plan)} is planned, and nothing in this part lies east of it. ${there ? `The larger number ${fromUp ? 'above' : 'on the left'} is ${old.length}` : 'Nothing is there before it'}, so ${old.length} + 1 = ${old.length + 1}.`, i, j, { pair: old, good: [plan] }, { now: [`N${n}`, `S${south[j]}`], gone: outside(i, j) }, there ? [[from, [i, j]]] : [], { good: [[i, j]], pair: there ? [from] : [] })
              j++
            }
          }
        }
        const all = best.at(-1).at(-1)
        yield draw('end', `The last entry is for all towns: ${many(all.length)}.`, null, null, { good: all, gone: plans.filter((p) => !all.includes(p)) }, {}, [], { good: [[north.length - 1, south.length - 1]] })
        return all.length
      },
      code: {
        python: `
def most_bridges(plans):
    planned = {(n, s) for n, s in plans}
    a = max(n for n, s in plans)
    b = max(s for n, s in plans)
    best = [[0] * (b + 1) for _ in range(a + 1)]     #@ begin
    for n in range(1, a + 1):
        for s in range(1, b + 1):
            best[n][s] = max(best[n - 1][s], best[n][s - 1])   #@ copy
            if (n, s) in planned:
                best[n][s] += 1                      #@ add
    return best[a][b]                                #@ end
`,
        js: `
function mostBridges(plans) {
  let a = 0, b = 0;
  for (const [n, s] of plans) {
    a = Math.max(a, n);
    b = Math.max(b, s);
  }
  const table = () => Array.from({ length: a + 1 }, () => new Array(b + 1).fill(0));
  const planned = table(), best = table();           //@ begin
  for (const [n, s] of plans) planned[n][s] = 1;
  for (let n = 1; n <= a; n++) {
    for (let s = 1; s <= b; s++) {
      best[n][s] = Math.max(best[n - 1][s], best[n][s - 1]);   //@ copy
      best[n][s] += planned[n][s];                   //@ add
    }
  }
  return best[a][b];                                 //@ end
}
`,
        java: `
class Solution {
  static int mostBridges(int[][] plans) {
    int a = 0, b = 0;
    for (int[] p : plans) {
      a = Math.max(a, p[0]);
      b = Math.max(b, p[1]);
    }
    int[][] planned = new int[a + 1][b + 1];
    int[][] best = new int[a + 1][b + 1];            //@ begin
    for (int[] p : plans) planned[p[0]][p[1]] = 1;
    for (int n = 1; n <= a; n++) {
      for (int s = 1; s <= b; s++) {
        best[n][s] = Math.max(best[n - 1][s], best[n][s - 1]);   //@ copy
        best[n][s] += planned[n][s];                 //@ add
      }
    }
    return best[a][b];                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostBridges(const vector<vector<int>>& plans) {
  int a = 0, b = 0;
  for (const auto& p : plans) {
    a = max(a, p[0]);
    b = max(b, p[1]);
  }
  vector<vector<int>> planned(a + 1, vector<int>(b + 1, 0));
  vector<vector<int>> best = planned;                //@ begin
  for (const auto& p : plans) planned[p[0]][p[1]] = 1;
  for (int n = 1; n <= a; n++) {
    for (int s = 1; s <= b; s++) {
      best[n][s] = max(best[n - 1][s], best[n][s - 1]);   //@ copy
      best[n][s] += planned[n][s];                   //@ add
    }
  }
  return best[a][b];                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-one-bank-watch-the-other',
      name: 'Sort one bank, watch the other',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes O(n log n), and then there is one binary search for each plan. The numbers of the towns do not matter, only their order.',
      idea: [
        'Two bridges cross exactly when their towns stand in opposite order on the two banks. So sort the plans by their north town. Then a selection is free of crossings exactly when its south towns never fall from left to right. What is left is one row of numbers and the question for its longest selection that never falls.',
        'Plans from the same north town never cross. Sort them by their south town, and they do not fall either, so the rule holds for them too. Then go through the row and keep in `ends` how far west a selection of 1, 2, 3 … bridges can end in the south. A new bridge goes behind the longest one that ends no further east than itself.',
      ],
      right: 'Of two selections with the same number of bridges, the one that ends further west can be continued by every bridge that could continue the other. So the westernmost end is all you have to know. A new bridge replaces the first end that lies further east than its own, because it reaches the same number of bridges and leaves more room.',
      use: 'For any number of towns, also with positions in metres instead of numbers. The same trick helps whenever two orders have to agree.',
      views: { river: RIVER, order: { type: 'grid', label: 'plans, sorted by north town, then south town' }, ends: { type: 'row', label: 'ends: last south town with 1, 2, 3 … bridges', index: false } },
      *steps({ plans }) {
        const sorted = inOrder(plans), ends = [], last = [], chain = []
        const draw = (at, say, i, paths = {}, look = {}, tone = {}) => ({
          at, say, vars: i === null ? {} : { n: sorted[i][0], s: sorted[i][1] }, river: river(plans, paths),
          order: { rows: [sorted.map((p) => p[0]), sorted.map((p) => p[1])], left: ['north', 'south'], tone: look },
          ends: { cells: [...ends], tone },
        })
        yield draw('sort', 'Sort by north town, and plans from the same north town by south town. From now on only the lower row counts: it must never fall.', null, {}, { now: sorted.map((_, i) => [1, i]) })
        for (const [i, plan] of sorted.entries()) {
          const s = plan[1], place = ends.filter((e) => e <= s).length, old = ends[place]
          chain[i] = [...(place ? chain[last[place - 1]] : []), plan]
          ends[place] = s
          last[place] = i
          yield draw(old === undefined ? ['find', 'add'] : ['find', 'better'], `${named(plan)}: ${place ? `it can stand behind a selection that ends in S${chain[i].at(-2)[1]}` : i ? 'every selection so far ends further east, so it begins a new one' : 'the first bridge, nothing stands before it'}. That makes ${many(place + 1)}. ${old === undefined ? 'No selection was that long before.' : `S${s} lies further west than S${old}, so it takes its place.`}`, i, { pair: chain[i].slice(0, -1), now: [plan] }, { now: [[0, i], [1, i]], pair: chain[i].slice(0, -1).map((p) => [1, sorted.indexOf(p)]) }, { good: [place], pair: place ? [place - 1] : [] })
        }
        const all = chain[last.at(-1)]
        yield draw('end', `\`ends\` has ${ends.length === 1 ? '1 entry' : `${ends.length} entries`}, so ${many(ends.length)} can be built.`, null, { good: all, gone: plans.filter((p) => !all.includes(p)) }, { good: all.map((p) => [1, sorted.indexOf(p)]) }, { good: range(0, ends.length) })
        return ends.length
      },
      code: {
        python: `
from bisect import bisect_right

def most_bridges(plans):
    ends = []
    for n, s in sorted(plans):                       #@ sort
        place = bisect_right(ends, s)                #@ find
        if place == len(ends):
            ends.append(s)                           #@ add
        else:
            ends[place] = s                          #@ better
    return len(ends)                                 #@ end
`,
        js: `
function mostBridges(plans) {
  const sorted = [...plans].sort((p, q) => p[0] - q[0] || p[1] - q[1]);   //@ sort
  const ends = [];
  for (const [, s] of sorted) {
    let low = 0, high = ends.length;
    while (low < high) {                             //@ find
      const middle = (low + high) >> 1;
      if (ends[middle] <= s) low = middle + 1;
      else high = middle;
    }
    if (low === ends.length) ends.push(s);           //@ add
    else ends[low] = s;                              //@ better
  }
  return ends.length;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostBridges(int[][] plans) {
    int[][] sorted = plans.clone();
    Arrays.sort(sorted, (p, q) -> p[0] != q[0] ? p[0] - q[0] : p[1] - q[1]);   //@ sort
    int[] ends = new int[plans.length];
    int size = 0;
    for (int[] plan : sorted) {
      int low = 0, high = size;
      while (low < high) {                           //@ find
        int middle = (low + high) / 2;
        if (ends[middle] <= plan[1]) low = middle + 1;
        else high = middle;
      }
      if (low == size) size++;                       //@ add
      ends[low] = plan[1];                           //@ better
    }
    return size;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostBridges(vector<vector<int>> plans) {
  sort(plans.begin(), plans.end());                  //@ sort
  vector<int> ends;
  for (const auto& plan : plans) {
    int s = plan[1];
    auto place = upper_bound(ends.begin(), ends.end(), s);   //@ find
    if (place == ends.end()) ends.push_back(s);      //@ add
    else *place = s;                                 //@ better
  }
  return ends.size();                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Builds every bridge that still fits, in the order of the list',
      js: `
function mostBridges(plans) {
  const built = [];
  for (const [n, s] of plans.slice(0, 2000)) {
    if (built.every(([a, b]) => (n - a) * (s - b) >= 0)) built.push([n, s]);
  }
  return built.length;
}
`,
    },
    {
      name: 'Allows only one bridge for each town',
      js: `
function mostBridges(plans) {
  const sorted = [...plans].sort((p, q) => p[0] - q[0] || q[1] - p[1]), ends = [];
  for (const [, s] of sorted) {
    let low = 0, high = ends.length;
    while (low < high) { const middle = (low + high) >> 1; if (ends[middle] < s) low = middle + 1; else high = middle; }
    ends[low] = s;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Puts plans from the same town in the wrong order',
      js: `
function mostBridges(plans) {
  const sorted = [...plans].sort((p, q) => p[0] - q[0] || q[1] - p[1]), ends = [];
  for (const [, s] of sorted) {
    let low = 0, high = ends.length;
    while (low < high) { const middle = (low + high) >> 1; if (ends[middle] <= s) low = middle + 1; else high = middle; }
    ends[low] = s;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Forgets to sort',
      js: `
function mostBridges(plans) {
  const ends = [];
  for (const [, s] of plans) {
    let low = 0, high = ends.length;
    while (low < high) { const middle = (low + high) >> 1; if (ends[middle] <= s) low = middle + 1; else high = middle; }
    ends[low] = s;
  }
  return ends.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Building whatever fits at the moment', text: 'The first plan of a list can block many others. N1-S3 crosses both N2-S1 and N3-S2, and those two together are better.', wrong: 'Builds every bridge that still fits, in the order of the list', shows: { plans: [[1, 3], [2, 1], [3, 2]] } },
    { title: 'Taking a shared town for a crossing', text: 'Bridges that meet in a town are allowed here, so the south towns may stay the same and only must not fall. With `<` in place of `<=` you would solve a stricter question.', wrong: 'Allows only one bridge for each town', shows: { plans: [[1, 1], [2, 1], [3, 1]] } },
    { title: 'Sorting by the north town only', text: 'Two plans from the same north town can stand in either order then. If the one with the larger south town comes first, the row falls, although the two bridges do not cross.', wrong: 'Puts plans from the same town in the wrong order', shows: { plans: [[1, 1], [1, 2]] } },
    { title: 'Reading the list as it comes', text: 'The order of the plans says nothing about the map. Only after sorting does “further left in the row” mean “further west in the north”.', wrong: 'Forgets to sort', shows: { plans: [[2, 2], [1, 1]] } },
  ],
  questions: [
    { q: 'What if every town may have only one bridge?', a: 'Then the south towns have to rise, equal ones are no longer allowed. Look for the first end that is not smaller instead of the first that is larger. And sort plans from the same north town the other way round, largest south town first, so that no two of them can follow each other.' },
    { q: 'How do I find out which bridges to build?', a: 'Remember for each plan which one stood last in the selection it was put behind. Then start at the plan that made `ends` longest, and follow these notes back to the beginning.' },
    { q: 'What does this have to do with comparing two texts?', a: 'The table over both banks is the one used for the longest common subsequence. The towns are the letters, and a plan is a pair of equal letters. The difference is that a letter can be used only once, while a town here can have several bridges.' },
    { q: 'Which way is better, the table or the sorting?', a: 'With 1,000 towns on each side and 100,000 plans both take about the same time. With few plans and large town numbers the table is mostly empty, and sorting is far better.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-row-of-nested-cards', 'longest-common-subsequence', 'cheapest-way-through-a-grid'],
}
