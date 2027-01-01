const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[0, 2, 7], [3, 0, 6], [0, 3, 4], [4, 0, 3], [2, 1, 2], [1, 4, 2]]
const spots = (paths) => (String(paths) === String(FIRST) ? { pos: [[1.4, 1.35], [1.4, 0], [0, 0.6], [1.4, 2.8], [2.8, 0.6]] } : {})
const picture = ({ n, paths }) => ({ nodes: range(0, n), edges: paths, ...spots(paths) })
const joins = ([a, b], x, y) => (a === x && b === y) || (a === y && b === x)
// A diary of k entries that only uses paths that exist
const walk = (r, n, paths, k, from) => {
  const near = range(0, n).map(() => [])
  for (const [a, b] of paths) { near[a].push(b); near[b].push(a) }
  const diary = [from ?? paths[0][0]]
  while (diary.length < k && near[diary.at(-1)].length) diary.push(r.pick(near[diary.at(-1)]))
  return diary
}
const many = (r, m) => { const n = Math.min(20000, Math.max(3, m >> 3)); return { n, paths: r.list(m, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, 100000)] }) } }
const stretch = (m) => Math.min(20000, Math.max(2, m >> 2))
// The best solution with some lines changed, for the wrong answers
const changed = ({ keep = 'if (!(key in best) || length < best[key]) best[key] = length;', other = 'put(b, a, length);', gap = 'return -1;', end = 'return total;' }) => `
function lengthOfWay(n, paths, diary) {
  const best = {};
  const put = (a, b, length) => { const key = a * n + b; ${keep} };
  for (const [a, b, length] of paths) { put(a, b, length); ${other} }
  let total = 0;
  for (let i = 1; i < diary.length; i++) {
    const key = diary[i - 1] * n + diary[i];
    if (!(key in best)) ${gap}
    total += best[key];
  }
  ${end}
}
`

export default {
  rank: 16001,
  title: 'Length of a given way',
  also: ['length of a path in a weighted graph', 'sum of the edge weights along a walk', 'is this walk valid'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'shortest-paths': 'dijkstra' },
  tags: ['graph', 'hash map'],
  topics: ['graphs', 'hash-tables'],
  about: 'An old diary names the wells that a caravan passed, one after the other. How long was its way, and does it fit the map?',

  task: [
    'On a map of the desert there are `n` wells, numbered from 0 to `n - 1`. An entry `[a, b, length]` of `paths` is a path between two wells. Camels can walk it in both directions, and several paths may join the same two wells.',
    'A merchant wrote down in `diary` which wells his caravan passed, one after the other. It may have come to a well more than once. From each well it went to the next one straight, on a single path, and always on the shortest that joins the two.',
    'Return the length of the whole way. If the diary goes from one well to another although no path joins them, it does not fit the map: then return -1.',
  ],
  call: {
    name: 'lengthOfWay',
    takes: {
      n: { type: 'int', label: 'Wells', min: 1, max: 20000, most: 7 },
      paths: { type: 'int[][]', label: 'Paths (two wells, length)', min: 0, max: 100000, least: 0, upTo: 200000, most: 9 },
      diary: { type: 'int[]', label: 'Diary', min: 0, max: 19999, least: 1, upTo: 20000, most: 7 },
    },
    gives: 'int',
    valid({ n, paths, diary }) {
      for (const path of paths) {
        if (path.length !== 3) return 'Each path needs two wells and a length, such as [0, 2, 15].'
        if (path[0] >= n || path[1] >= n) return `There is no well ${Math.max(path[0], path[1])}. With ${n} wells the last one is ${n - 1}.`
        if (path[0] === path[1]) return `A path leads from well ${path[0]} to itself.`
        if (path[2] < 1) return 'Each path is at least 1 long.'
      }
      for (let i = 0; i < diary.length; i++) {
        if (diary[i] >= n) return `The diary names well ${diary[i]}. With ${n} wells the last one is ${n - 1}.`
        if (i && diary[i] === diary[i - 1]) return `The diary names well ${diary[i]} twice in a row. A way leads from one well to another.`
      }
    },
  },
  examples: [
    { in: { n: 5, paths: FIRST, diary: [2, 0, 3, 0, 4] }, out: 18, why: 'The four parts are 7, 4, 4 and 3 long. Two paths join the wells 0 and 3, and the one with the length 4 is the shorter one.' },
    { in: { n: 4, paths: [[1, 0, 5], [1, 2, 8], [3, 2, 1]], diary: [0, 1, 3] }, out: -1, why: 'From 0 to 1 there is a path, but none joins the wells 1 and 3. The caravan would have had to write down well 2 as well.' },
    { in: { n: 3, paths: [[0, 1, 9]], diary: [2] }, out: 0, why: 'The caravan stayed at one well, so its way has the length 0. It does not matter that no path leads there.' },
  ],
  limits: [
    { is: '1 to 20,000 wells', so: 'A table with a cell for each two wells would have 400 million cells. Most of them would stay empty.' },
    { is: '0 to 200,000 paths', so: 'Looking through all of them for each part of the way can take 4 billion steps.' },
    { is: '1 to 20,000 wells in the diary', met: ({ diary }) => diary.length === 20000 },
    { is: 'Each path is 1 to 100,000 long', so: 'The whole way is at most 1,999,900,000 long, and that still fits into a 32-bit number.', met: ({ paths }) => paths.some((p) => p[2] === 1) && paths.some((p) => p[2] === 100000) },
  ],
  hints: [
    'How many parts does the way have, and what do you need to know about each of them?',
    'The same question comes again and again: how long is the shortest path between these two wells? Can you prepare the answers before you open the diary?',
    'A map from a pair of wells to a length does it. Each path fills it for both directions, or you always write the smaller number first.',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'wells and paths, with lengths' }, diary: { type: 'row', label: 'diary' } },
    *steps(input) {
      const { diary } = input, draw = (say, vars, cells = {}, paths = {}, tone = {}) => ({ say, vars, map: { ...picture(input), tone, paths }, diary: { cells: diary, tone: cells } })
      yield draw('Each line is a path between two wells, and the number is its length.', {})
      yield draw('The diary says: from 2 to 0, to 3, back to 0, and on to 4.', {}, { now: range(0, 5) }, {}, { now: [2], kept: [4] })
      yield draw('The first part, from 2 to 0, is 7 long.', { total: 7 }, { now: [0, 1] }, { now: [[0, 2]] })
      yield draw('Between 0 and 3 there are two paths, 6 and 4 long. The caravan took the one with 4, there and back.', { total: 15 }, { now: [1, 2, 3] }, { now: [[0, 3]] })
      yield draw('The last part, from 0 to 4, has the length 3. The whole way: 7 + 4 + 4 + 3 = 18.', { total: 18 }, { good: range(0, 5) }, { good: [[0, 2], [0, 3], [4, 0]] })
      yield draw('By way of well 1 it would be only 4 from 2 to 4. Nobody asks for that: the way is given.', { total: 18 }, {}, { bad: [[2, 1], [1, 4]] })
    },
  },
  hidden: [
    { name: 'One well and no path', in: { n: 1, paths: [], diary: [0] }, breaks: 'Returning -1 for an empty map. The caravan never leaves the well, so its way is 0 long and nothing is missing.', catches: ['Takes a length of 0 for a missing path'] },
    { name: 'One entry, two paths', in: { n: 3, paths: [[0, 1, 4], [2, 1, 4]], diary: [1] }, breaks: 'Taking a total of 0 for a sign that something is missing. With one entry there is no part to add up.', catches: ['Takes a length of 0 for a missing path'] },
    { name: 'To and fro', in: { n: 2, paths: [[0, 1, 100000]], diary: [0, 1, 0, 1] }, breaks: 'Keeping a path in the direction in which the list names it. The caravan also comes back from 1 to 0.', catches: ['Uses each path in one direction only', 'Returns the shortest way between the two ends'] },
    { name: 'Three paths, the short one in the middle', in: { n: 2, paths: [[0, 1, 8], [0, 1, 2], [1, 0, 5]], diary: [1, 0] }, breaks: 'Keeping the first or the last of several paths. Here both are longer than the second one.', catches: ['Keeps the last of several paths', 'Keeps the first of several paths'] },
    { name: 'Only the last part is missing', in: { n: 5, paths: [[0, 1, 3], [1, 2, 4], [3, 4, 6]], diary: [0, 1, 2, 3] }, breaks: 'Leaving out a part that is not on the map and returning 7. One gap is enough for -1.', catches: ['Leaves out the parts that are not on the map'] },
    { name: 'Only the first part is missing', in: { n: 4, paths: [[2, 3, 1], [1, 2, 1]], diary: [0, 1, 2, 3] }, breaks: 'Returning 2 for the two parts that are there. No path leads from well 0 to well 1.', catches: ['Leaves out the parts that are not on the map'] },
    { name: 'A detour on purpose', in: { n: 3, paths: [[0, 1, 5], [1, 2, 5], [0, 2, 1]], diary: [0, 1, 2] }, breaks: 'Searching for a shorter way. Straight from 0 to 2 it is 1, but the caravan went by well 1.', catches: ['Returns the shortest way between the two ends'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through 200,000 paths for each of 19,999 parts: 4 billion steps.', catches: ['all-paths-each-time', 'Uses each path in one direction only'] },
    { name: 'Largest size, gap at the very end', size: 200000, make: (r, m) => { const map = many(r, m), diary = walk(r, map.n, map.paths, stretch(m)), last = diary.at(-1), next = new Set(map.paths.flatMap(([a, b]) => (a === last ? [b] : b === last ? [a] : []))); return { ...map, diary: [...diary.slice(1), range(0, map.n).find((x) => x !== last && !next.has(x)) ?? (last ? 0 : 1)] } }, breaks: 'Leaving out what is not on the map. 19,998 parts are fine, and only the last step has no path.', catches: ['all-paths-each-time', 'Leaves out the parts that are not on the map'] },
    { name: 'Largest size, one long path to and fro', size: 200000, make: 'worst', want: ({ diary }) => 100000 * (diary.length - 1), breaks: 'Going through all paths for each part, although the caravan walks the same path every time.', catches: ['all-paths-each-time'] },
    { name: 'Largest size, one well in the middle', size: 200000, make: (r, m) => { const n = Math.min(20000, Math.max(3, m >> 1)), paths = range(0, m).map((i) => [0, 1 + (i % (n - 1)), r.int(1, 100000)]); return { n, paths: r.shuffle(paths).map(([a, b, length]) => (r.chance(0.5) ? [a, b, length] : [b, a, length])), diary: range(0, stretch(m)).map((i) => (i % 2 ? 0 : 1 + ((i * 7) % (n - 1)))) } }, breaks: 'Looking through the paths of the well where the caravan stands. All 200,000 paths end at well 0.', catches: ['all-paths-each-time', 'Keeps the last of several paths'] },
  ],
  random(r, n) {
    if (n) { const map = many(r, n); return { ...map, diary: walk(r, map.n, map.paths, stretch(n)) } }
    const few = r.int(3, 6), paths = r.list(r.int(0, 8), () => { const a = r.int(0, few - 1); return [a, (a + r.int(1, few - 1)) % few, r.int(1, 20)] }).filter(([a, b], i, all) => all.slice(0, i).filter((x) => joins(x, a, b)).length < 2)
    if (!paths.length || r.chance(0.25)) { const diary = [r.int(0, few - 1)]; while (r.chance(0.5)) diary.push((diary.at(-1) + r.int(1, few - 1)) % few); return { n: few, paths, diary } }
    return { n: few, paths, diary: walk(r, few, paths, r.int(1, 7)) }
  },
  worst: (m) => { const n = Math.min(20000, m); return { n, paths: range(0, m).map((i) => (i < m - 1 ? [i % (n - 1), (i % (n - 1)) + 1, 100000] : [n - 2, n - 1, 100000])), diary: range(0, Math.min(20000, m)).map((i) => (i % 2 ? n - 1 : n - 2)) } },

  approaches: [
    {
      id: 'all-paths-each-time',
      name: 'Look through all paths for each part',
      time: 'O(k · m)', space: 'O(1)',
      cost: 'With k entries in the diary and m paths, the whole list is read k - 1 times. At the largest size that is 19,999 times 200,000, about 4 billion steps.',
      idea: [
        'Take the diary two neighbours at a time. For each such part, go through all paths and look for those that join the two wells, no matter which one is named first.',
        'If there are several, the shortest counts. If there is none, the diary does not fit the map, and the answer is -1 at once. Otherwise add the length to the total.',
      ],
      right: 'This is the task word for word. For each part all paths are looked at, so the shortest fitting one cannot be missed, and a part without a path is noticed for certain.',
      use: 'For a single short diary. Preparing anything takes longer then than the search itself.',
      views: { map: { type: 'graph', label: 'wells and paths, with lengths' }, diary: { type: 'row', label: 'diary' } },
      *steps(input) {
        const { paths, diary } = input
        let total = 0
        const draw = (at, say, vars, cells = {}, tone = {}, lit = {}) => ({ at, say, vars, map: { ...picture(input), tone, paths: lit }, diary: { cells: diary, tone: cells } })
        yield draw('begin', `The diary has ${diary.length === 1 ? 'one entry' : `${diary.length} entries`}, so the way has ${diary.length === 2 ? '1 part' : `${diary.length - 1} parts`}. Begin with a total of 0.`, { total }, { now: [0] }, { now: [diary[0]] })
        for (let i = 1; i < diary.length; i++) {
          const a = diary[i - 1], b = diary[i], fits = paths.filter((p) => joins(p, a, b))
          if (!fits.length) {
            yield draw(['look', 'gap'], `From ${a} to ${b}: none of the ${paths.length} paths joins these two. The diary does not fit, the answer is -1.`, { a, b, total }, { bad: [i - 1, i] }, { bad: [a, b] })
            return -1
          }
          const best = Math.min(...fits.map((p) => p[2]))
          total += best
          yield draw(['look', 'fits', 'add'], `From ${a} to ${b}: of all ${paths.length} paths ${fits.length === 1 ? `one fits, ${best} long` : `${fits.length} fit, and the shortest is ${best} long`}. That makes ${total}.`, { a, b, best, total }, { now: [i - 1, i] }, { now: [a, b] }, { now: [[a, b]] })
        }
        yield draw('end', `${diary.length === 1 ? 'The caravan never left this well' : 'The diary is at its end'}. The way has the length ${total}.`, { total }, { good: range(0, diary.length) })
        return total
      },
      code: {
        python: `
def length_of_way(n, paths, diary):
    total = 0                                        #@ begin
    for a, b in zip(diary, diary[1:]):
        best = None
        for x, y, length in paths:                   #@ look
            if (x == a and y == b) or (x == b and y == a):    #@ look
                if best is None or length < best:    #@ fits
                    best = length                    #@ fits
        if best is None:
            return -1                                #@ gap
        total += best                                #@ add
    return total                                     #@ end
`,
        js: `
function lengthOfWay(n, paths, diary) {
  let total = 0;                                     //@ begin
  for (let i = 1; i < diary.length; i++) {
    const a = diary[i - 1], b = diary[i];
    let best = Infinity;
    for (const [x, y, length] of paths) {            //@ look
      if ((x === a && y === b) || (x === b && y === a)) {    //@ look
        if (length < best) best = length;            //@ fits
      }
    }
    if (best === Infinity) return -1;                //@ gap
    total += best;                                   //@ add
  }
  return total;                                      //@ end
}
`,
        java: `
class Solution {
  static int lengthOfWay(int n, int[][] paths, int[] diary) {
    int total = 0;                                   //@ begin
    for (int i = 1; i < diary.length; i++) {
      int a = diary[i - 1], b = diary[i], best = Integer.MAX_VALUE;
      for (int[] path : paths) {                     //@ look
        int x = path[0], y = path[1];
        if ((x == a && y == b) || (x == b && y == a)) {    //@ look
          best = Math.min(best, path[2]);            //@ fits
        }
      }
      if (best == Integer.MAX_VALUE) return -1;      //@ gap
      total += best;                                 //@ add
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int lengthOfWay(int n, const vector<vector<int>>& paths, const vector<int>& diary) {
  int total = 0;                                     //@ begin
  for (size_t i = 1; i < diary.size(); i++) {
    int a = diary[i - 1], b = diary[i], best = INT_MAX;
    for (const auto& path : paths) {                 //@ look
      int x = path[0], y = path[1];
      if ((x == a && y == b) || (x == b && y == a)) {    //@ look
        best = min(best, path[2]);                   //@ fits
      }
    }
    if (best == INT_MAX) return -1;                  //@ gap
    total += best;                                   //@ add
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'map-of-pairs',
      name: 'Look up each pair of wells in a map',
      time: 'O(k + m)', space: 'O(m)',
      cost: 'Each of the m paths is entered once, and each of the k - 1 parts of the way is looked up once. That is about 220,000 steps at the largest size.',
      idea: [
        'The diary asks the same kind of question thousands of times: how long is the shortest path between these two wells? So write down the answers first, in a map from a pair of wells to a length.',
        'A path works both ways, so the pair has to look the same from both sides: the smaller number always stands first. If a pair is there already, the shorter length stays.',
        'After that the diary is read once. Each part is a single look into the map. A pair that is not there means -1.',
        'In the code a pair becomes one number, `a * n + b`. Python can use the pair itself.',
      ],
      right: 'After all paths have been entered, the map holds for each pair the smallest length of all paths between them, and no pair that has no path. So every look gives just what a search through the whole list would give.',
      use: 'As soon as there is more than a handful of questions to the same map. It is also the quickest way to check whether two points are joined directly.',
      views: { map: { type: 'graph', label: 'wells and paths, with lengths' }, shortest: { type: 'map', label: 'pair of wells: shortest path' }, diary: { type: 'row', label: 'diary' } },
      *steps(input) {
        const { paths, diary } = input, shortest = new Map(), key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`
        let total = 0
        const draw = (at, say, vars = {}, pair = null, tone = 'now', cells = {}, lit = {}) => ({ at, say, vars, map: { ...picture(input), paths: lit }, shortest: { pairs: [...shortest], tone: pair && shortest.has(pair) ? { [tone]: [pair] } : {} }, diary: { cells: diary, tone: cells } })
        yield draw('begin', 'First the map from pairs of wells to lengths. It is still empty, and the diary has to wait.')
        for (const [x, y, length] of paths) {
          const pair = key(x, y), old = shortest.get(pair)
          if (old === undefined || length < old) shortest.set(pair, length)
          yield draw('enter', `The path ${x}-${y} has the length ${length}. ${old === undefined ? (x > y ? `The smaller number goes first, so the pair is ${pair}.` : `The pair ${pair} is new.`) : length < old ? `${pair} is there with ${old}, and ${length} is shorter.` : `${pair} is there with ${old}, and that stays.`}`, {}, pair, 'now', {}, { now: [[x, y]] })
        }
        yield draw('total', `All paths are in. Now read the diary, beginning at well ${diary[0]}.`, { total }, null, 'now', { now: [0] })
        for (let i = 1; i < diary.length; i++) {
          const a = diary[i - 1], b = diary[i], pair = key(a, b)
          if (!shortest.has(pair)) { yield draw(['look', 'gap'], `From ${a} to ${b}: the pair ${pair} is not in the map. The answer is -1.`, { a, b, total }, null, 'now', { bad: [i - 1, i] }); return -1 }
          total += shortest.get(pair)
          yield draw(['look', 'add'], `From ${a} to ${b}: the pair ${pair} says ${shortest.get(pair)}. One look was enough, the total is ${total}.`, { a, b, total }, pair, 'good', { now: [i - 1, i] }, { good: [[a, b]] })
        }
        yield draw('end', `${diary.length === 1 ? 'There is no second entry' : 'The diary is at its end'}. The way has the length ${total}.`, { total }, null, 'now', { good: range(0, diary.length) })
        return total
      },
      code: {
        python: `
def length_of_way(n, paths, diary):
    shortest = {}                                    #@ begin
    for x, y, length in paths:
        pair = (min(x, y), max(x, y))                #@ enter
        if length < shortest.get(pair, float("inf")):    #@ enter
            shortest[pair] = length

    total = 0                                        #@ total
    for a, b in zip(diary, diary[1:]):
        pair = (min(a, b), max(a, b))                #@ look
        if pair not in shortest:                     #@ look
            return -1                                #@ gap
        total += shortest[pair]                      #@ add
    return total                                     #@ end
`,
        js: `
function lengthOfWay(n, paths, diary) {
  const pairOf = (a, b) => Math.min(a, b) * n + Math.max(a, b);
  const shortest = new Map();                        //@ begin
  for (const [x, y, length] of paths) {
    const pair = pairOf(x, y), old = shortest.get(pair);    //@ enter
    if (old === undefined || length < old) shortest.set(pair, length);    //@ enter
  }

  let total = 0;                                     //@ total
  for (let i = 1; i < diary.length; i++) {
    const length = shortest.get(pairOf(diary[i - 1], diary[i]));    //@ look
    if (length === undefined) return -1;             //@ gap
    total += length;                                 //@ add
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int pairOf(int a, int b, int n) {
    return Math.min(a, b) * n + Math.max(a, b);
  }

  static int lengthOfWay(int n, int[][] paths, int[] diary) {
    Map<Integer, Integer> shortest = new HashMap<>();          //@ begin
    for (int[] path : paths) {
      int pair = pairOf(path[0], path[1], n);        //@ enter
      shortest.merge(pair, path[2], Math::min);      //@ enter
    }

    int total = 0;                                   //@ total
    for (int i = 1; i < diary.length; i++) {
      Integer length = shortest.get(pairOf(diary[i - 1], diary[i], n));    //@ look
      if (length == null) return -1;                 //@ gap
      total += length;                               //@ add
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int pairOf(int a, int b, int n) {
  return min(a, b) * n + max(a, b);
}

int lengthOfWay(int n, const vector<vector<int>>& paths, const vector<int>& diary) {
  unordered_map<int, int> shortest;                  //@ begin
  for (const auto& path : paths) {
    auto [at, fresh] = shortest.insert({pairOf(path[0], path[1], n), path[2]});    //@ enter
    if (!fresh) at->second = min(at->second, path[2]);         //@ enter
  }

  int total = 0;                                     //@ total
  for (size_t i = 1; i < diary.size(); i++) {
    auto at = shortest.find(pairOf(diary[i - 1], diary[i], n));    //@ look
    if (at == shortest.end()) return -1;             //@ gap
    total += at->second;                             //@ add
  }
  return total;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Uses each path in one direction only', js: changed({ other: '' }) },
    { name: 'Keeps the last of several paths', js: changed({ keep: 'best[key] = length;' }) },
    { name: 'Keeps the first of several paths', js: changed({ keep: 'if (!(key in best)) best[key] = length;' }) },
    { name: 'Leaves out the parts that are not on the map', js: changed({ gap: 'continue;' }) },
    { name: 'Takes a length of 0 for a missing path', js: changed({ end: 'return total || -1;' }) },
    {
      name: 'Returns the shortest way between the two ends',
      js: `
function lengthOfWay(n, paths, diary) {
  const far = Array(n).fill(Infinity), goal = diary[diary.length - 1];
  far[diary[0]] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [x, y, length] of paths) for (const [a, b] of [[x, y], [y, x]]) if (far[a] + length < far[b]) { far[b] = far[a] + length; changed = true; }
  }
  return far[goal] < Infinity ? far[goal] : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Entering a path for one direction', text: 'The list names each path once, but camels walk it both ways. Either enter it twice, or bring every pair into one form, with the smaller well first, both when you write and when you look.', wrong: 'Uses each path in one direction only', shows: { n: 3, paths: [[0, 1, 4], [1, 2, 3]], diary: [2, 1] } },
    { title: 'Letting a later path overwrite a shorter one', text: 'Writing into a map replaces what was there. When a pair comes a second time, compare first and keep the smaller length.', wrong: 'Keeps the last of several paths', shows: { n: 2, paths: [[0, 1, 3], [0, 1, 11]], diary: [0, 1] } },
    { title: 'Skipping a gap without a word', text: 'If a pair is missing, the sum of the other parts looks like a good answer. A single missing path makes the whole diary impossible, so stop right there.', wrong: 'Leaves out the parts that are not on the map', shows: { n: 4, paths: [[0, 1, 2], [2, 3, 6]], diary: [0, 1, 2, 3] } },
    { title: 'Treating 0 as not found', text: 'A diary with one entry has a way of length 0, and this is a real answer. Ask whether the pair is in the map, not whether a number is zero.', wrong: 'Takes a length of 0 for a missing path', shows: { n: 2, paths: [[0, 1, 5]], diary: [1] } },
  ],
  questions: [
    { q: 'Why not use a table with a row and a column for each well?', a: 'For up to about 1,000 wells that is fine and even faster. With 20,000 wells the table has 400 million cells, far more than the 256 MB allow, although at most 400,000 of them would ever be filled.' },
    { q: 'Would a list of neighbours for each well do as well?', a: 'Often, yes: from the well where the caravan stands, look through its paths. But if one well has nearly all paths, each look takes as long as reading the whole list. A map does not care how many paths end in one place.' },
    { q: 'How do I make a single number out of two wells?', a: 'Take a * n + b. As b is always smaller than n, two different pairs never get the same number. With 20,000 wells it stays below 400 million, so 32 bits are enough.' },
    { q: 'How is this related to shortest ways?', a: 'Here the way is given and only has to be added up. To find the shortest one you would compare many such sums, and a search like the algorithm of Dijkstra does that without listing them.' },
  ],
  related: ['is-there-a-way-between-two-points', 'neighbour-lists-from-links', 'shortest-path-in-a-weighted-graph'],
}
