const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const mapsOf = (maps) => maps.map(([from, to], i) => ({ from, to, name: NAMES[i] ?? `${i}` }))
const barsOf = (list) => list.map(({ from, to, name }) => [from, to, `${name}: ${from} – ${to}`])
const all = (list) => list.map((_, i) => i)
/** Whether the others together leave no gap in map i. */
const coveredByAll = (list, i) => {
  let at = list[i].from
  for (const m of list.filter((_, j) => j !== i).sort((a, b) => a.from - b.from)) if (m.from <= at) at = Math.max(at, m.to)
  return at >= list[i].to
}

export default {
  rank: 536,
  title: 'Remove ranges that lie inside others',
  also: ['remove covered intervals', 'nested intervals', 'dominated ranges'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'sorting'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'Some ranges lie completely inside another one and tell nothing new. Count how many are left without them.',

  task: [
    'A boat house has collected `maps` of a river. Each map is a pair `[from, to]` with `from < to` and shows the river from kilometre `from` to kilometre `to`. No two maps are the same.',
    'A map can go if **one single** other map shows everything that is on it. Then it lies inside the other one, and they may begin or end at the same kilometre. Return how many maps are left when all that can go are gone.',
  ],
  call: {
    name: 'mapsToKeep',
    takes: { maps: { type: 'int[][]', label: 'Maps', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 } },
    gives: 'int',
    valid({ maps }) {
      const odd = maps.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no map. Write two numbers, the smaller one first.`
      if (new Set(maps.map(String)).size < maps.length) return 'Two maps are the same. Each may be there only once.'
    },
  },
  examples: [
    { in: { maps: [[4, 10], [2, 4], [6, 11], [1, 8], [3, 8], [6, 12]] }, out: 3, why: '2 to 4 and 3 to 8 lie inside 1 to 8, and 6 to 11 lies inside 6 to 12. Left are 1 to 8, 4 to 10 and 6 to 12.' },
    { in: { maps: [[1, 5], [4, 9], [2, 7]] }, out: 3, why: 'The other two together show all of 2 to 7, but neither of them does so alone. All three stay.' },
    { in: { maps: [[0, 3], [0, 8], [5, 8]] }, out: 1, why: 'Both short maps lie inside 0 to 8. One begins at the same place, the other ends at the same place.' },
  ],
  limits: [
    { is: '0 to 20,000 maps, all different', so: 'Holding each map against each other one can mean 400 million comparisons. Sorting takes about 300,000.' },
    { is: 'Kilometres from 0 to 1,000,000', so: 'Whole numbers that are only compared. Nothing is added up.' },
  ],
  hints: [
    'Which maps can contain a map that begins at kilometre 6 at all? Say it with their beginnings only.',
    'Sort by the beginnings. Then a map that contains yours stands before it. What do you have to know about all those before it to decide with one comparison?',
    'Only how far they reach at most. Two maps that begin at the same place need a rule as well: which of them has to come first?',
  ],
  asks: {
    views: { maps: { type: 'intervals', label: 'maps, kilometres of the river' } },
    *steps({ maps }) {
      const draw = (say, tone = {}) => ({ say, maps: { bars: barsOf(mapsOf(maps)), tone } })
      yield draw('Six maps of one river. Each shows the stretch from one kilometre to another.')
      yield draw('Everything on B, 2 to 4, is on D as well. So B lies inside D and can go.', { bad: [1], good: [3] })
      yield draw('E lies inside D too. Both end at 8, and that does not matter: nothing is on E that is missing on D.', { bad: [4], good: [3] })
      yield draw('A stays. D and F together show all of it, but no single map does. Overlapping is not enough either.', { good: [0], pair: [3, 5] })
      yield draw('C goes, because F begins at the same place and reaches further.', { bad: [2], good: [5] })
      yield draw('Asked for is how many are left. Here these are A, D and F, so the answer is 3.', { good: [0, 3, 5], gone: [1, 2, 4] })
    },
  },
  cases: [
    { name: 'No maps', in: { maps: [] } },
    { name: 'One map', in: { maps: [[3, 7]] } },
    { name: 'One inside the other inside the next', in: { maps: [[4, 5], [3, 6], [2, 7], [1, 8]] } },
    { name: 'Like stairs, none inside another', in: { maps: [[1, 4], [2, 5], [3, 6], [4, 7]] } },
    { name: 'All begin at the same place', in: { maps: [[2, 3], [2, 9], [2, 6]] } },
    { name: 'All end at the same place', in: { maps: [[5, 9], [1, 9], [7, 9]] } },
    { name: 'Two far apart', in: { maps: [[8, 12], [0, 3]] } },
    { name: 'A long one and two short ones in a row', in: { maps: [[0, 10], [1, 3], [5, 7]] } },
    { name: 'The largest kilometres', in: { maps: [[0, 1000000], [999999, 1000000], [0, 1]] } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    const size = n ?? r.int(1, 8), river = n ? 40 * n : 12, seen = new Set(), maps = []
    while (maps.length < size) {
      const from = r.int(0, river), map = [from, from + r.int(1, n ? 4000 : 8)]
      if (!seen.has(String(map))) { seen.add(String(map)); maps.push(map) }
    }
    return { maps }
  },
  worst: (n) => ({ maps: Array.from({ length: n }, (_, i) => { const k = (i * 7919) % n; return [k, n + k] }) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Hold each map against all others',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n maps may have to be compared with all the others. A map that stays always costs the full round.',
      idea: [
        'Take one map and look for another one that begins no later **and** ends no earlier. If there is one, the map can go. If you have been through all others without finding any, it stays and is counted.',
      ],
      right: 'The two comparisons say exactly what lying inside means: nothing sticks out on the left, and nothing on the right. As no two maps are the same, two maps can never both lie inside each other. So a chain of maps, each inside the next, always ends at one that stays.',
      use: 'For a few dozen maps, or when you also want to know which one contains it.',
      views: { maps: { type: 'intervals', label: 'maps in the order given' } },
      *steps({ maps }) {
        const list = mapsOf(maps), n = list.length, out = []
        let left = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left }, maps: { bars: barsOf(list), tone: { gone: out.filter((i) => !Object.values(tone).flat().includes(i)), ...tone } } })
        yield draw('start', 'Looked for are the maps that lie inside no other one. Test each of them against all others.')
        for (let i = 0; i < n; i++) {
          const { from, to, name } = list[i], j = list.findIndex((m, k) => k !== i && m.from <= from && m.to >= to)
          if (j >= 0) {
            out.push(i)
            yield draw('inside', `${name}, ${from} to ${to}: ${list[j].name} begins ${list[j].from === from ? 'at the same place' : 'earlier'} and ends ${list[j].to === to ? 'at the same place' : 'later'}. So ${name} lies inside ${list[j].name} and can go.`, { bad: [i], pair: [j] })
          } else {
            left++
            const near = coveredByAll(list, i) ? all(list).filter((k) => k !== i && list[k].from < to && list[k].to > from) : [], part = all(list).some((k) => k !== i && list[k].from < to && list[k].to > from)
            yield draw('stays', `${name}, ${from} to ${to}: ${!part ? 'no other map shows any part of it' : near.length ? `others show it together, but no single one begins by ${from} and reaches ${to}` : `no other map begins by ${from} and reaches ${to}`}. It stays.`, { good: [i], pair: near })
          }
        }
        yield draw('end', `${left} of ${n} maps ${left === 1 ? 'is' : 'are'} left.`, { good: all(list).filter((i) => !out.includes(i)) })
        return left
      },
      code: {
        python: `
def maps_to_keep(maps):
    left = 0                                                 #@ start
    for i, (a, b) in enumerate(maps):
        inside = False
        for j, (c, d) in enumerate(maps):                    #@ start
            if i != j and c <= a and d >= b:                 #@ inside
                inside = True                                #@ inside
                break
        if not inside:                                       #@ stays
            left += 1                                        #@ stays
    return left                                              #@ end
`,
        js: `
function mapsToKeep(maps) {
  let left = 0;                                              //@ start
  for (let i = 0; i < maps.length; i++) {
    const [from, to] = maps[i];
    let inside = false;
    for (let j = 0; j < maps.length && !inside; j++) {       //@ start
      inside = i !== j && maps[j][0] <= from && maps[j][1] >= to;   //@ inside
    }
    if (!inside) left++;                                     //@ stays
  }
  return left;                                               //@ end
}
`,
        java: `
class Solution {
  static int mapsToKeep(int[][] maps) {
    int left = 0;                                            //@ start
    for (int i = 0; i < maps.length; i++) {
      int from = maps[i][0], to = maps[i][1];
      boolean inside = false;
      for (int j = 0; j < maps.length && !inside; j++) {     //@ start
        inside = i != j && maps[j][0] <= from && maps[j][1] >= to;   //@ inside
      }
      if (!inside) left++;                                   //@ stays
    }
    return left;                                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mapsToKeep(const vector<vector<int>>& maps) {
  int left = 0;                                              //@ start
  for (size_t i = 0; i < maps.size(); i++) {
    int from = maps[i][0], to = maps[i][1];
    bool inside = false;
    for (size_t j = 0; j < maps.size() && !inside; j++) {    //@ start
      inside = i != j && maps[j][0] <= from && maps[j][1] >= to;   //@ inside
    }
    if (!inside) left++;                                     //@ stays
  }
  return left;                                               //@ end
}
`,
      },
    },
    {
      id: 'one-end-to-beat',
      name: 'Sort, then only one end is left to beat',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sorting costs n log n. Each map is then compared with a single number, `reach`.',
      idea: [
        'Lying inside takes two things: begin no earlier and end no later. Sorting settles the first one. Order the maps by their beginnings, and where two begin at the same place put the **longer one first**. Now every map that can contain yours stands before it.',
        'The second is settled by one number. `reach` is how far the maps up to now go at most. If the next map ends by `reach`, it lies inside the one that goes that far. If it ends later, it stays, and its end is the new `reach`.',
      ],
      right: [
        'If some earlier map goes far enough to contain the next one, then the one that goes farthest does as well, and it too begins no later. So it cannot happen that the farthest fails and another would have done. One comparison answers for all of them.',
        'If the next map ends after `reach`, it sticks out of every map before it on the right. Those behind it begin later, or at the same place and are shorter, so they do not contain it either.',
      ],
      use: 'The usual way. The same trick helps wherever one thing beats another in two respects: sort by the first, keep the best of the second.',
      views: { maps: { type: 'intervals', label: 'maps by beginning, the longer one first' } },
      *steps({ maps }) {
        const list = mapsOf(maps).sort((x, y) => x.from - y.from || y.to - x.to), n = list.length, out = [], kept = []
        let left = 0, reach = -1, far = null
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left, ...(far !== null && { reach }) }, maps: { bars: barsOf(list), tone: { gone: out.filter((i) => !Object.values(tone).flat().includes(i)), kept: kept.filter((i) => !Object.values(tone).flat().includes(i)), ...tone }, at: { reach: far === null ? null : reach } } })
        yield draw('sort', 'Looked for are the maps that lie inside no other one. Sort them by their beginnings. Whatever can contain a map now stands above it.')
        for (let i = 0; i < n; i++) {
          const { from, to, name } = list[i]
          if (to > reach) {
            const old = reach, twin = list[i + 1]?.from === from
            const why = far === null ? `${name} stands first, so nothing can contain it.` : from >= old ? `${name} begins at ${from}, where all maps above it have ended.` : `${name} goes on to ${to}, but all maps above it end by ${old}. It sticks out of each of them.`
            reach = to; far = i; left++; kept.push(i)
            yield draw('stays', `${why} It stays, and \`reach\` is now ${to}.${twin ? ` ${list[i + 1].name} begins at ${from} too, but is shorter and comes after it.` : ''}`, { good: [i] })
          } else {
            out.push(i)
            yield draw('inside', `${name} ends at ${to}, no later than \`reach\`. ${list[far].name} goes that far and began no later. So ${name} lies inside ${list[far].name} and can go.`, { bad: [i], pair: [far] })
          }
        }
        yield draw('end', n ? `One comparison for each map was enough. ${words(kept.map((i) => list[i].name))} ${left === 1 ? 'is' : 'are'} left, so the answer is ${left}.` : 'There are no maps, so the answer is 0.', { good: [...kept] })
        return left
      },
      code: {
        python: `
def maps_to_keep(maps):
    ordered = sorted(maps, key=lambda m: (m[0], -m[1]))      #@ sort
    left = 0
    reach = -1
    for _, end in ordered:                                   #@ inside
        if end > reach:                                      #@ inside stays
            reach = end                                      #@ stays
            left += 1                                        #@ stays
    return left                                              #@ end
`,
        js: `
function mapsToKeep(maps) {
  const sorted = [...maps].sort((a, b) => a[0] - b[0] || b[1] - a[1]);   //@ sort
  let left = 0, reach = -1;
  for (const [, to] of sorted) {                             //@ inside
    if (to > reach) {                                        //@ inside stays
      reach = to;                                            //@ stays
      left++;                                                //@ stays
    }
  }
  return left;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mapsToKeep(int[][] maps) {
    int[][] sorted = maps.clone();
    Arrays.sort(sorted, (a, b) -> a[0] != b[0] ? a[0] - b[0] : b[1] - a[1]);   //@ sort
    int left = 0, reach = -1;
    for (int[] map : sorted) {                               //@ inside
      if (map[1] > reach) {                                  //@ inside stays
        reach = map[1];                                      //@ stays
        left++;                                              //@ stays
      }
    }
    return left;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mapsToKeep(vector<vector<int>> maps) {
  sort(maps.begin(), maps.end(), [](const auto& a, const auto& b) {   //@ sort
    return a[0] != b[0] ? a[0] < b[0] : a[1] > b[1];         //@ sort
  });
  int left = 0, reach = -1;
  for (const auto& map : maps) {                             //@ inside
    if (map[1] > reach) {                                    //@ inside stays
      reach = map[1];                                        //@ stays
      left++;                                                //@ stays
    }
  }
  return left;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only with the map right before',
      js: `
function mapsToKeep(maps) {
  const sorted = [...maps].sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let left = 0;
  for (let i = 0; i < sorted.length; i++) if (i === 0 || sorted[i][1] > sorted[i - 1][1]) left++;
  return left;
}
`,
    },
    {
      name: 'Forgets that two maps can begin at the same place',
      js: `
function mapsToKeep(maps) {
  const sorted = [...maps].sort((a, b) => a[0] - b[0]);
  let left = 0, reach = -1;
  for (const [, to] of sorted) if (to > reach) { reach = to; left++; }
  return left;
}
`,
    },
    {
      name: 'Joins what overlaps and counts the blocks',
      js: `
function mapsToKeep(maps) {
  const sorted = [...maps].sort((a, b) => a[0] - b[0]);
  let blocks = 0, end = -1;
  for (const [from, to] of sorted) {
    if (from > end) blocks++;
    end = Math.max(end, to);
  }
  return blocks;
}
`,
    },
    {
      name: 'Keeps a map that ends where the larger one ends',
      js: `
function mapsToKeep(maps) {
  const sorted = [...maps].sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let left = 0, reach = -1;
  for (const [, to] of sorted) if (to >= reach) { reach = to; left++; }
  return left;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the neighbour', text: 'After sorting, the map that contains yours can stand far above. In 0 to 10, 1 to 3, 5 to 7 the third lies inside the first, not inside its neighbour. That is why `reach` has to remember the farthest end of all.', wrong: 'Compares only with the map right before', shows: { maps: [[0, 10], [1, 3], [5, 7]] } },
    { title: 'Not saying who comes first when two begin together', text: 'If the shorter of two maps with the same beginning comes first, it is counted, because the longer one has not been seen yet. So sort by the beginning, and with equal beginnings from the later end to the earlier one.', wrong: 'Forgets that two maps can begin at the same place', shows: { maps: [[2, 3], [2, 9]] } },
    { title: 'Mixing it up with joining', text: 'Maps that only overlap each have a part of their own, so both stay. Joining them to one long stretch answers another question: which part of the river is shown at all.', wrong: 'Joins what overlaps and counts the blocks', shows: { maps: [[1, 5], [3, 8]] } },
    { title: 'Leaving out equal ends', text: 'A map from 3 to 8 lies inside one from 1 to 8. So a map stays only if it ends **after** `reach`, not at the same place.', wrong: 'Keeps a map that ends where the larger one ends', shows: { maps: [[1, 8], [3, 8]] } },
  ],
  questions: [
    { q: 'Why is one number enough, although there are many maps before?', a: 'Because all of them pass the first test already: they begin no later. In the second test only the end counts, and there the farthest one is at least as good as every other. If it fails, all fail.' },
    { q: 'What if two maps are the same?', a: 'Then each lies inside the other, and the pair test would throw both away. Take out doubles first. The sorted walk keeps one of them by itself, because the second one does not end after `reach`.' },
    { q: 'Could I sort by the ends instead?', a: 'Yes, as a mirror image. Go from the latest end to the earliest and remember the earliest beginning so far. A map stays if it begins before that. With equal ends the longer one again has to come first.' },
    { q: 'Where does this question come up outside of ranges?', a: 'Wherever things are compared in two ways. Of hotels that are both dearer and farther away than another one, nobody needs to see the page. Sort by price and keep the shortest distance so far, and those hotels drop out.' },
    { q: 'How do I find the maps that can go because several others cover them together?', a: 'That is a different and harder question, because taking one away can make another one necessary. If you want as few maps as possible that still show the whole river, look at covering a line with few pieces.' },
  ],
  related: ['cover-a-line-with-few-pieces', 'merge-overlapping-intervals', 'longest-row-of-nested-cards', 'most-ranges-without-overlap'],
}
