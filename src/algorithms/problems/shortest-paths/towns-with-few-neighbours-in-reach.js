const villages = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const others = (k) => (k === 0 ? 'no other village' : k === 1 ? '1 other village' : `${k} other villages`)
const word = (x) => (x === Infinity ? '' : x)
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const nearOf = (n, paths) => { const near = villages(n).map(() => []); for (const [a, b, km] of paths) { near[a].push([b, km]); near[b].push([a, km]) } return near }
// The first sample: a ring of six villages with two paths across
const spots = (n, paths) => (String(paths) === '0,1,9,0,2,3,1,2,2,1,3,8,2,4,3,3,4,8,3,5,1,4,5,4' ? { pos: [[0, 0.6], [0.95, 0], [0.95, 1.2], [2.05, 0], [2.05, 1.2], [3, 0.6]] } : {})
const map = (n, paths, more = {}) => ({ nodes: villages(n), edges: paths, ...spots(n, paths), ...more })
// Kilometres from one village to all others, the nearest one first
const walk = (n, paths, start) => {
  const near = nearOf(n, paths), far = Array(n).fill(Infinity), from = Array(n).fill(null), order = [], left = new Set(villages(n))
  far[start] = 0
  while (left.size) {
    let x = -1
    for (const i of left) if (x < 0 || far[i] < far[x]) x = i
    if (far[x] === Infinity) break
    left.delete(x)
    order.push(x)
    for (const [y, km] of near[x]) if (far[x] + km < far[y]) { far[y] = far[x] + km; from[y] = x }
  }
  return { far, from, order }
}

export default {
  rank: 313,
  title: 'Town with the fewest others in reach',
  known: ['Floyd-Warshall algorithm', 'all-pairs shortest path', "Dijkstra's algorithm"],
  also: ['fewest reachable cities within a distance', 'smallest number of neighbours at a threshold distance'],
  level: 'medium',
  tags: ['shortest path', 'matrix', 'dynamic programming', 'graph', 'heap'],
  topics: ['floyd-warshall', 'dijkstra-bellman', 'graphs'],
  about: 'A hermit wants peace and quiet. In which village do the fewest other villages lie within a day’s walk?',

  task: [
    'A hermit is looking for a new home. There are `n` villages, numbered from 0 to `n - 1`. A path `[a, b, km]` joins two villages, is `km` kilometres long and can be walked in both directions. In one day people walk at most `day` kilometres, also through other villages.',
    'Count for each village how many other villages lie within a day’s walk of it, that is at most `day` kilometres away on the shortest way. Return the village with the smallest count. If several villages share it, return the one with the largest number, as it is the newest.',
  ],
  call: {
    name: 'quietestVillage',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 100, most: 7 },
      paths: { type: 'int[][]', label: 'Paths (from, to, km)', min: 0, max: 100, least: 0, upTo: 1000, most: 10 },
      day: { type: 'int', label: 'Kilometres in a day', min: 1, max: 1000 },
    },
    gives: 'int',
    valid({ n, paths }) {
      const known = new Set()
      for (const path of paths) {
        if (path.length !== 3) return 'Each path needs two villages and its kilometres, such as [0, 3, 7].'
        const [a, b, km] = path, key = a < b ? `${a} ${b}` : `${b} ${a}`
        if (a >= n || b >= n) return `There is no village ${Math.max(a, b)}. With ${n} villages the last one is ${n - 1}.`
        if (a === b) return `A path leads from village ${a} to itself.`
        if (km < 1) return 'Each path is at least 1 km long.'
        if (known.has(key)) return `There are two paths between ${a} and ${b}. One is allowed.`
        known.add(key)
      }
    },
  },
  examples: [
    { in: { n: 6, paths: [[0, 1, 9], [0, 2, 3], [1, 2, 2], [1, 3, 8], [2, 4, 3], [3, 4, 8], [3, 5, 1], [4, 5, 4]], day: 5 }, out: 5, why: 'From 0, 3 and 5 two other villages can be reached in a day, from all others more. Of these three, 5 has the largest number.' },
    { in: { n: 4, paths: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 0, 7]], day: 4 }, out: 3, why: 'From 0 and 3 there are two others within 4 km, from 1 and 2 all three. The path of 7 km between 3 and 0 is too long.' },
    { in: { n: 3, paths: [[1, 2, 1]], day: 9 }, out: 0, why: 'No path leads to 0, so nobody can come to visit.' },
  ],
  limits: [
    { is: '1 to 100 villages', so: 'There are at most 9,900 pairs. A table of the distances between all of them is quickly filled.' },
    { is: '0 to 1,000 paths of 1 to 100 km, at most one between the same two', met: ({ paths }) => paths.length === 1000 || paths.length === 0 || paths.some((p) => p[2] === 100 || p[2] === 1), so: 'Many villages have no path to each other but are close all the same, over others.' },
    { is: '1 to 1,000 km in a day', met: ({ day }) => day === 1 || day === 1000, so: 'With 1,000 km the whole land may be within reach. Then all counts are equal, and the largest number wins.' },
  ],
  hints: [
    'Forget the hermit for a moment. What would you have to know about every two villages to answer this?',
    'You know how to find the distances from one village to all others. How often do you need that?',
    'Or fill a table for all pairs in one go: which ways are possible if you may pass through village 0 only, then through 0 and 1, and so on?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'villages, and the km of each path' }, count: { type: 'row', label: 'others within 5 km of each village' } },
    *steps({ n, paths, day }) {
      const counts = [2, 3, 3, 2, 4, 2]
      const draw = (say, way, look, known, tone = {}) => ({ say, vars: { day }, map: map(n, paths, { tone: { [look]: way, ...tone }, paths: { [look]: pairs(way) } }), count: { cells: counts.map((x, i) => (known.includes(i) ? x : '')), tone: { now: known.length === 1 ? known : [], good: known.length === n ? [5] : [] } } })
      yield draw('Six villages. A day’s walk is 5 km. Wanted is the village with the fewest other villages within a day’s walk.', [], 'pair', [])
      yield draw('From 0 to 2 it is 3 km, that is within a day.', [0, 2], 'good', [])
      yield draw('The path from 0 to 1 is 9 km long. But over 2 it is only 3 + 2 = 5 km. Exactly 5 is still a day’s walk, so 1 counts too.', [0, 2, 1], 'good', [])
      yield draw('To 4 it is 3 + 3 = 6 km, too far for one day. All others are even farther. So 0 has 2 others in reach.', [0, 2, 4], 'bad', [0])
      yield draw('The counts for all villages. The smallest is 2, and 0, 3 and 5 have it.', [], 'pair', villages(n), { pair: [0, 3, 5] })
      yield draw('Of several villages with the smallest count, take the one with the largest number. The answer is 5.', [], 'pair', villages(n), { good: [5] })
    },
  },
  cases: [
    { name: 'One village', in: { n: 1, paths: [], day: 1 } },
    { name: 'No paths', in: { n: 4, paths: [], day: 10 } },
    { name: 'Exactly a day’s walk', in: { n: 4, paths: [[3, 0, 5], [0, 1, 5], [1, 2, 6]], day: 5 } },
    { name: 'The detour is shorter', in: { n: 5, paths: [[4, 0, 10], [4, 3, 2], [3, 2, 2], [2, 0, 2], [0, 1, 3], [1, 3, 9]], day: 6 } },
    { name: 'Everything is within reach', in: { n: 4, paths: [[0, 1, 100], [1, 2, 100], [2, 3, 100]], day: 1000 } },
    { name: 'A long way over many villages', in: { n: 6, paths: [[0, 3, 3], [5, 1, 1], [5, 4, 1], [0, 1, 3], [1, 2, 5]], day: 6 } },
    { name: 'Several ways to the same village', in: { n: 7, paths: [[1, 3, 2], [4, 5, 3], [6, 5, 1], [6, 2, 1], [2, 0, 3], [4, 6, 6], [4, 0, 5], [5, 0, 8], [6, 1, 1], [3, 6, 4]], day: 11 } },
    { name: 'Long paths that nobody needs', in: { n: 4, paths: [[3, 2, 3], [0, 3, 1], [2, 1, 1], [2, 0, 6], [3, 1, 8]], day: 5 } },
    { name: 'A village in the middle', in: { n: 6, paths: [[5, 0, 2], [5, 1, 2], [5, 2, 2], [5, 3, 3], [5, 4, 3]], day: 4 } },
    { name: 'Two separate groups', in: { n: 6, paths: [[0, 1, 1], [1, 2, 1], [3, 4, 2], [4, 5, 2], [3, 5, 3]], day: 2 } },
  ],
  large: [30, 100],
  random(r, n = r.int(2, 6)) {
    const paths = [], known = new Set(), big = n > 7, m = big ? 10 * n : r.int(1, 9)
    for (let t = 0; t < (big ? 40 * n : 20) && paths.length < m; t++) {
      const a = r.int(0, n - 1), b = r.int(0, n - 1), key = Math.min(a, b) * 1000 + Math.max(a, b)
      if (a === b || known.has(key)) continue
      known.add(key)
      paths.push([a, b, r.int(1, big ? 100 : 9)])
    }
    return { n, paths, day: r.int(3, big ? 60 : 9) }
  },
  // A long chain of short paths listed from its end, and long ones across. The day grows with the chain
  worst(n) {
    const paths = []
    for (let i = n - 1; i > 0; i--) paths.push([i - 1, i, 1])
    for (let jump = 2; paths.length < 3 * n && jump < n; jump++) for (let a = 0; a + jump < n && paths.length < 3 * n; a++) paths.push([a, a + jump, 100])
    return { n, paths, day: Math.min(1000, Math.ceil(n / 4)) }
  },

  approaches: [
    {
      id: 'rounds-for-each',
      name: 'From each village, go over all paths',
      time: 'O(n² · m)', space: 'O(n)',
      cost: 'For each of the n villages, up to n - 1 rounds go over all m paths.',
      idea: [
        'Take one village as the start and write 0 there. Go through all paths: if one end of a path has a number, the other end can be reached with that number plus the kilometres. Keep the smaller number. Repeat until a round changes nothing.',
        'Now count how many other villages have a number of at most `day`. Do all of this again for the next village, and remember the best one.',
      ],
      right: 'The rounds find the shortest way to every village, because a shortest way has fewer than n paths and each round gets at least one path further along it. As the villages come in the order of their numbers, taking an equal count as well leaves the largest number at the end.',
      use: 'Short, without any special structure. For a hundred villages that is enough, for thousands it is not.',
      views: { map: { type: 'graph', label: 'number at a village: km from the start' }, count: { type: 'row', label: 'others in reach of each village' } },
      *steps({ n, paths, day }) {
        const counts = Array(n).fill(null)
        let best = null
        const draw = (at, say, vars, notes, tone, ways = {}, cells = {}) => ({ at, say, vars: { day, ...vars }, map: map(n, paths, { notes: notes.map(word), tone, paths: ways }), count: { cells: counts.map((x) => x ?? ''), tone: cells } })
        yield draw('begin', `Wanted is the village with the fewest others within ${day} km. Take each village as the start and measure the way to all others.`, {}, Array(n).fill(Infinity), {})
        for (let start = 0; start < n; start++) {
          const far = Array(n).fill(Infinity)
          far[start] = 0
          if (!start) {
            yield draw('start', `Begin with village ${start}: 0 km from itself. The numbers are the shortest ways found so far.`, { start }, far, { now: [start] })
            for (let changed = true, round = 1, shown = 0; changed; round++) {
              changed = false
              for (const [p, q, km] of paths) for (const [a, b] of [[p, q], [q, p]]) if (far[a] + km < far[b]) {
                const before = far[b]
                far[b] = far[a] + km
                changed = true
                if (++shown <= 24) yield draw('better', `Round ${round}: ${a} is ${far[a]} km away, the path to ${b} has ${km}. So ${b} is ${far[b]} km away${before < Infinity ? `, not ${before}` : ''}.`, { start }, far, { kept: [start], pair: [a].filter((x) => x !== start), now: [b] }, { now: [[a, b]] })
              }
            }
          } else walk(n, paths, start).far.forEach((x, i) => { far[i] = x })
          const reach = villages(n).filter((x) => x !== start && far[x] <= day)
          counts[start] = reach.length
          const wins = best === null || counts[start] <= counts[best], tie = best !== null && counts[start] === counts[best]
          if (start < 30) yield draw(wins ? ['count', 'best'] : 'count', `${start ? `The same from ${start}. ` : ''}Within ${day} km of ${start}: ${reach.length ? `${list(reach)}, so ${reach.length}` : 'none'}. ${best === null ? 'The best one so far.' : tie ? `As few as ${best}, but the larger number wins.` : wins ? `Fewer than ${best} has.` : `More than ${best} has.`}`, { start }, far, { now: [start], pair: reach }, {}, { now: [start] })
          if (wins) best = start
        }
        yield draw('end', `Every village had its turn. The smallest count is ${counts[best]}, and ${best} is the last one with it. The answer is ${best}.`, {}, Array(n).fill(Infinity), { good: [best] }, {}, { good: [best] })
        return best
      },
      code: {
        python: `
def quietest_village(n, paths, day):
    best, fewest = 0, n                            #@ begin
    for start in range(n):                         #@ start
        far = [float("inf")] * n                   #@ start
        far[start] = 0                             #@ start
        changed = True
        while changed:
            changed = False
            for a, b, km in paths:
                if far[a] + km < far[b]:           #@ better
                    far[b] = far[a] + km           #@ better
                    changed = True
                if far[b] + km < far[a]:           #@ better
                    far[a] = far[b] + km           #@ better
                    changed = True
        count = sum(1 for km in far if km <= day) - 1   #@ count
        if count <= fewest:                        #@ best
            best, fewest = start, count            #@ best
    return best                                    #@ end
`,
        js: `
function quietestVillage(n, paths, day) {
  let best = 0, fewest = n;                          //@ begin
  for (let start = 0; start < n; start++) {          //@ start
    const far = Array(n).fill(Infinity);             //@ start
    far[start] = 0;                                  //@ start
    let changed = true;
    while (changed) {
      changed = false;
      for (const [a, b, km] of paths) {
        if (far[a] + km < far[b]) {                  //@ better
          far[b] = far[a] + km;                      //@ better
          changed = true;
        }
        if (far[b] + km < far[a]) {                  //@ better
          far[a] = far[b] + km;                      //@ better
          changed = true;
        }
      }
    }
    const count = far.filter((km) => km <= day).length - 1;   //@ count
    if (count <= fewest) {                           //@ best
      best = start;                                  //@ best
      fewest = count;                                //@ best
    }
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int quietestVillage(int n, int[][] paths, int day) {
    final int FAR = 1_000_000;                       // longer than any way
    int best = 0, fewest = n;                        //@ begin
    for (int start = 0; start < n; start++) {        //@ start
      int[] far = new int[n];
      Arrays.fill(far, FAR);                         //@ start
      far[start] = 0;                                //@ start
      boolean changed = true;
      while (changed) {
        changed = false;
        for (int[] path : paths) {
          int a = path[0], b = path[1], km = path[2];
          if (far[a] + km < far[b]) {                //@ better
            far[b] = far[a] + km;                    //@ better
            changed = true;
          }
          if (far[b] + km < far[a]) {                //@ better
            far[a] = far[b] + km;                    //@ better
            changed = true;
          }
        }
      }
      int count = -1;                                //@ count
      for (int km : far) if (km <= day) count++;     //@ count
      if (count <= fewest) {                         //@ best
        best = start;                                //@ best
        fewest = count;                              //@ best
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int quietestVillage(int n, const vector<vector<int>>& paths, int day) {
  const int FAR = 1'000'000;                         // longer than any way
  int best = 0, fewest = n;                          //@ begin
  for (int start = 0; start < n; start++) {          //@ start
    vector<int> far(n, FAR);                         //@ start
    far[start] = 0;                                  //@ start
    bool changed = true;
    while (changed) {
      changed = false;
      for (const auto& path : paths) {
        int a = path[0], b = path[1], km = path[2];
        if (far[a] + km < far[b]) {                  //@ better
          far[b] = far[a] + km;                      //@ better
          changed = true;
        }
        if (far[b] + km < far[a]) {                  //@ better
          far[a] = far[b] + km;                      //@ better
          changed = true;
        }
      }
    }
    int count = -1;                                  //@ count
    for (int km : far) if (km <= day) count++;       //@ count
    if (count <= fewest) {                           //@ best
      best = start;                                  //@ best
      fewest = count;                                //@ best
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'walk-one-day',
      name: 'From each village, walk one day',
      time: 'O(n · (n + m) log n)', space: 'O(n + m)',
      cost: 'One search from each of the n villages. A search puts at most 2 · m entries into its heap, and stops where the day is over.',
      idea: [
        'Walk from the start in all directions at the same time and count the villages in the order in which you get there. A heap tells which one comes next: it holds the villages that can be entered, with their kilometres, and gives out the nearest first.',
        'Enter only what is at most `day` kilometres away. So the heap runs empty as soon as the day is over, and the rest of the land is not looked at. How many villages came out, without the start, is the count.',
      ],
      right: 'The nearest village in the heap is final: any other way to it leads over a village that is still waiting, and that one is not nearer. So each village comes out with its shortest way, and is counted once. What is farther than a day is never put in, and no way through it can lead back to something nearer.',
      use: 'The best choice for many villages with few paths each, above all if a day is short compared with the land.',
      views: { map: { type: 'graph', label: 'green: within a day of the start' }, count: { type: 'row', label: 'others in reach of each village' } },
      *steps({ n, paths, day }) {
        const counts = Array(n).fill(null), near = nearOf(n, paths)
        let best = null
        const draw = (at, say, vars, notes, tone, ways = {}, cells = {}) => ({ at, say, vars: { day, ...vars }, map: map(n, paths, { notes: notes.map(word), tone, paths: ways }), count: { cells: counts.map((x) => x ?? ''), tone: cells } })
        yield draw('begin', `Wanted is the village with the fewest others within ${day} km. From each village, walk in all directions until the day is over.`, {}, Array(n).fill(Infinity), {})
        for (let start = 0; start < n; start++) {
          const { far, from, order } = walk(n, paths, start), inside = order.filter((x) => far[x] <= day), known = Array(n).fill(Infinity), done = []
          known[start] = 0
          if (!start) for (const x of inside) {
            const fresh = [], late = []
            for (const [y, km] of near[x]) if (far[x] + km < known[y]) { if (far[x] + km <= day) { known[y] = far[x] + km; fresh.push(y) } else if (!done.includes(y)) late.push(y) }
            const onward = `${fresh.length ? `From there: ${list(fresh.map((y) => `${y} at ${known[y]} km`))}.` : ''}${late.length ? `${fresh.length ? ' ' : ''}${late.length === near[x].length ? 'All of its paths are' : `The way to ${list(late)} is`} too long for today.` : fresh.length ? '' : 'Nothing new from there.'}`
            // Why it is final is said once in full, if there is room for it
            const why = `${x} is the nearest one waiting, ${known[x]} km. Any other way to it leads over one that is no nearer, so this is final. ${onward}`
            yield draw('take', x === start ? `Start in ${x}. ${onward}` : done.length === 1 && why.length <= 170 ? why : `The nearest one waiting is ${x}, ${known[x]} km: final. ${onward}`, { start }, known, { good: [...done], now: [x], pair: fresh }, { good: done.filter((y) => from[y] !== null).map((y) => [from[y], y]), pair: fresh.map((y) => [x, y]) })
            done.push(x)
          }
          const reach = inside.filter((x) => x !== start)
          counts[start] = reach.length
          const wins = best === null || counts[start] <= counts[best], tie = best !== null && counts[start] === counts[best]
          if (start < 30) yield draw(wins ? ['count', 'best'] : 'count', `${start ? `Start in ${start}. ` : ''}In a day you get from ${start} to ${reach.length ? list(reach) : 'nowhere'}: ${others(reach.length)}. ${best === null ? 'The best one so far.' : tie ? `As few as ${best}, and the larger number counts.` : wins ? `Quieter than ${best}.` : `${best} is quieter.`}`, { start }, far.map((x) => (x <= day ? x : Infinity)), { now: [start], good: reach }, { good: reach.map((y) => [from[y], y]) }, { now: [start] })
          if (wins) best = start
        }
        yield draw('end', `All villages are tried. The quietest is ${best} with ${others(counts[best])} in reach.`, {}, Array(n).fill(Infinity), { good: [best] }, {}, { good: [best] })
        return best
      },
      code: {
        python: `
import heapq

def quietest_village(n, paths, day):
    near = [[] for _ in range(n)]
    for a, b, km in paths:
        near[a].append((b, km))
        near[b].append((a, km))

    best, fewest = 0, n                            #@ begin
    for start in range(n):
        far = [day + 1] * n                        # more than a day does not count
        far[start] = 0
        waiting = [(0, start)]
        count = -1                                 # the start itself does not count
        while waiting:
            d, village = heapq.heappop(waiting)    #@ take
            if d > far[village]:
                continue
            count += 1                             #@ take
            for other, km in near[village]:        #@ take
                if d + km < far[other]:            #@ take
                    far[other] = d + km            #@ take
                    heapq.heappush(waiting, (d + km, other))   #@ take
        if count <= fewest:                        #@ count best
            best, fewest = start, count            #@ best
    return best                                    #@ end
`,
        js: `
function quietestVillage(n, paths, day) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, km] of paths) {
    near[a].push([b, km]);
    near[b].push([a, km]);
  }

  let best = 0, fewest = n;                          //@ begin
  for (let start = 0; start < n; start++) {
    const far = Array(n).fill(day + 1);              // more than a day does not count
    far[start] = 0;
    const waiting = [[0, start]];
    let count = -1;                                  // the start itself does not count
    while (waiting.length > 0) {
      const [d, village] = takeSmallest(waiting);    //@ take
      if (d > far[village]) continue;
      count++;                                       //@ take
      for (const [other, km] of near[village]) {     //@ take
        if (d + km < far[other]) {                   //@ take
          far[other] = d + km;                       //@ take
          add(waiting, [d + km, other]);             //@ take
        }
      }
    }
    if (count <= fewest) {                           //@ count best
      best = start;                                  //@ best
      fewest = count;                                //@ best
    }
  }
  return best;                                       //@ end
}

// JavaScript has no heap of its own, so here is a small one.
function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int quietestVillage(int n, int[][] paths, int day) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] path : paths) {
      near.get(path[0]).add(new int[] {path[1], path[2]});
      near.get(path[1]).add(new int[] {path[0], path[2]});
    }

    int best = 0, fewest = n;                        //@ begin
    for (int start = 0; start < n; start++) {
      int[] far = new int[n];
      Arrays.fill(far, day + 1);                     // more than a day does not count
      far[start] = 0;
      PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
      waiting.add(new int[] {0, start});
      int count = -1;                                // the start itself does not count
      while (!waiting.isEmpty()) {
        int[] next = waiting.poll();                 //@ take
        int d = next[0], village = next[1];          //@ take
        if (d > far[village]) continue;
        count++;                                     //@ take
        for (int[] path : near.get(village)) {       //@ take
          int other = path[0], km = path[1];
          if (d + km < far[other]) {                 //@ take
            far[other] = d + km;                     //@ take
            waiting.add(new int[] {d + km, other});  //@ take
          }
        }
      }
      if (count <= fewest) {                         //@ count best
        best = start;                                //@ best
        fewest = count;                              //@ best
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int quietestVillage(int n, const vector<vector<int>>& paths, int day) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& path : paths) {
    near[path[0]].push_back({path[1], path[2]});
    near[path[1]].push_back({path[0], path[2]});
  }

  int best = 0, fewest = n;                          //@ begin
  for (int start = 0; start < n; start++) {
    vector<int> far(n, day + 1);                     // more than a day does not count
    far[start] = 0;
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
    waiting.push({0, start});
    int count = -1;                                  // the start itself does not count
    while (!waiting.empty()) {
      auto [d, village] = waiting.top();             //@ take
      waiting.pop();                                 //@ take
      if (d > far[village]) continue;
      count++;                                       //@ take
      for (auto [other, km] : near[village]) {       //@ take
        if (d + km < far[other]) {                   //@ take
          far[other] = d + km;                       //@ take
          waiting.push({d + km, other});             //@ take
        }
      }
    }
    if (count <= fewest) {                           //@ count best
      best = start;                                  //@ best
      fewest = count;                                //@ best
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-table',
      name: 'One table for all pairs',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Three loops, each over all n villages. For 100 villages that is a million short steps, no matter how many paths there are.',
      idea: [
        'Make a table with the kilometres from every village to every other. At first it holds only the direct paths.',
        'Now open the villages as rest stops, one after the other. When village `k` is opened, ask for every two villages: is it shorter to go to `k` first and from there to the goal? Both parts are in the table already. If so, write down the sum.',
        'When all are open, count in each row the numbers of at most `day`.',
      ],
      right: 'After `k` is opened, each entry is the shortest way whose stops are all open. Such a way either does not use `k`, then the entry was right before. Or it uses `k` once, then it consists of two parts with older stops only, and both were in the table. In the end all stops are open, so all entries are the true distances.',
      use: 'Shortest to write, and the natural choice when a question is about all pairs of a small network, and when there are many paths.',
      views: { map: { type: 'graph', label: 'orange: the stop that is opened now' }, table: { type: 'grid', label: 'km from the row to the column so far' } },
      *steps({ n, paths, day }) {
        const far = villages(n).map((i) => villages(n).map((j) => (i === j ? 0 : Infinity)))
        for (const [a, b, km] of paths) { far[a][b] = km; far[b][a] = km }
        const draw = (at, say, vars, tone, cells, ways = {}) => ({ at, say, vars: { day, ...vars }, map: map(n, paths, { tone, paths: ways }), table: { rows: far.map((row) => row.map(word)), top: villages(n), left: villages(n), tone: cells } })
        yield draw('begin', `Wanted is the village with the fewest others within ${day} km. The table holds the direct paths. A gap means: no way known yet.`, {}, {}, {})
        for (let k = 0; k < n; k++) {
          const better = []
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (far[i][k] + far[k][j] < far[i][j]) { far[i][j] = far[i][k] + far[k][j]; better.push([i, j]) }
          const one = better.find(([i, j]) => i < j)
          yield draw(one ? ['open', 'shorter'] : 'open', one ? `Open ${k} as a stop. ${better.length} entries get shorter, such as ${one[0]} to ${one[1]}: ${far[one[0]][k]} + ${far[k][one[1]]} = ${far[one[0]][one[1]]} over ${k}.` : `Open ${k} as a stop. No way gets shorter over it.`, { k }, { now: [k], ...(one ? { pair: one } : {}) }, { now: villages(n).filter((i) => i !== k).flatMap((i) => [[k, i], [i, k]]).filter(([i, j]) => !better.some(([p, q]) => p === i && q === j)), pair: better })
        }
        const counts = far.map((row, i) => row.filter((x, j) => j !== i && x <= day).length)
        const inReach = villages(n).flatMap((i) => villages(n).filter((j) => j !== i && far[i][j] <= day).map((j) => [i, j]))
        yield draw('count', `All stops are open, so these are the shortest ways. Blue is within ${day} km. Count in each row: ${counts.slice(0, 12).join(', ')}${n > 12 ? ' and so on' : ''}.`, {}, {}, { pair: inReach })
        const fewest = Math.min(...counts), best = counts.lastIndexOf(fewest)
        yield draw('end', `The smallest count is ${fewest}. ${counts.filter((x) => x === fewest).length > 1 ? `Of the villages with it, ${best} has the largest number.` : `Only ${best} has it.`} The answer is ${best}.`, {}, { good: [best], pair: villages(n).filter((x) => x !== best && far[best][x] <= day) }, { good: villages(n).filter((j) => j !== best && far[best][j] <= day).map((j) => [best, j]) })
        return best
      },
      code: {
        python: `
def quietest_village(n, paths, day):
    far = [[float("inf")] * n for _ in range(n)]
    for i in range(n):
        far[i][i] = 0                              #@ begin
    for a, b, km in paths:
        far[a][b] = far[b][a] = km                 #@ begin

    for k in range(n):                             #@ open
        for i in range(n):                         #@ open
            for j in range(n):                     #@ open
                if far[i][k] + far[k][j] < far[i][j]:       #@ open
                    far[i][j] = far[i][k] + far[k][j]       #@ shorter

    best, fewest = 0, n
    for i in range(n):
        count = sum(1 for km in far[i] if km <= day) - 1    #@ count
        if count <= fewest:                        #@ end
            best, fewest = i, count                #@ end
    return best                                    #@ end
`,
        js: `
function quietestVillage(n, paths, day) {
  const far = Array.from({ length: n }, () => Array(n).fill(Infinity));
  for (let i = 0; i < n; i++) far[i][i] = 0;         //@ begin
  for (const [a, b, km] of paths) {
    far[a][b] = km;                                  //@ begin
    far[b][a] = km;                                  //@ begin
  }

  for (let k = 0; k < n; k++) {                      //@ open
    for (let i = 0; i < n; i++) {                    //@ open
      for (let j = 0; j < n; j++) {                  //@ open
        far[i][j] = Math.min(far[i][j], far[i][k] + far[k][j]);   //@ open shorter
      }
    }
  }

  let best = 0, fewest = n;
  for (let i = 0; i < n; i++) {
    const count = far[i].filter((km) => km <= day).length - 1;    //@ count
    if (count <= fewest) {                           //@ end
      best = i;                                      //@ end
      fewest = count;                                //@ end
    }
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int quietestVillage(int n, int[][] paths, int day) {
    final int FAR = 1_000_000;                       // longer than any way
    int[][] far = new int[n][n];
    for (int i = 0; i < n; i++) {
      Arrays.fill(far[i], FAR);
      far[i][i] = 0;                                 //@ begin
    }
    for (int[] path : paths) {
      far[path[0]][path[1]] = path[2];               //@ begin
      far[path[1]][path[0]] = path[2];               //@ begin
    }

    for (int k = 0; k < n; k++) {                    //@ open
      for (int i = 0; i < n; i++) {                  //@ open
        for (int j = 0; j < n; j++) {                //@ open
          far[i][j] = Math.min(far[i][j], far[i][k] + far[k][j]);   //@ open shorter
        }
      }
    }

    int best = 0, fewest = n;
    for (int i = 0; i < n; i++) {
      int count = -1;                                //@ count
      for (int km : far[i]) if (km <= day) count++;  //@ count
      if (count <= fewest) {                         //@ end
        best = i;                                    //@ end
        fewest = count;                              //@ end
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int quietestVillage(int n, const vector<vector<int>>& paths, int day) {
  const int FAR = 1'000'000;                         // longer than any way
  vector<vector<int>> far(n, vector<int>(n, FAR));
  for (int i = 0; i < n; i++) far[i][i] = 0;         //@ begin
  for (const auto& path : paths) {
    far[path[0]][path[1]] = path[2];                 //@ begin
    far[path[1]][path[0]] = path[2];                 //@ begin
  }

  for (int k = 0; k < n; k++) {                      //@ open
    for (int i = 0; i < n; i++) {                    //@ open
      for (int j = 0; j < n; j++) {                  //@ open
        far[i][j] = min(far[i][j], far[i][k] + far[k][j]);   //@ open shorter
      }
    }
  }

  int best = 0, fewest = n;
  for (int i = 0; i < n; i++) {
    int count = -1;                                  //@ count
    for (int km : far[i]) if (km <= day) count++;    //@ count
    if (count <= fewest) {                           //@ end
      best = i;                                      //@ end
      fewest = count;                                //@ end
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first of several villages',
      js: `
function quietestVillage(n, paths, day) {
  const far = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, km] of paths) { far[a][b] = km; far[b][a] = km; }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) far[i][j] = Math.min(far[i][j], far[i][k] + far[k][j]);
  const counts = far.map((row) => row.filter((km) => km <= day).length);
  return counts.indexOf(Math.min(...counts));
}
`,
    },
    {
      name: 'Counts only the direct paths',
      js: `
function quietestVillage(n, paths, day) {
  const counts = Array(n).fill(0);
  for (const [a, b, km] of paths) if (km <= day) { counts[a]++; counts[b]++; }
  return counts.lastIndexOf(Math.min(...counts));
}
`,
    },
    {
      name: 'Leaves out what is exactly a day away',
      js: `
function quietestVillage(n, paths, day) {
  const far = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, km] of paths) { far[a][b] = km; far[b][a] = km; }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) far[i][j] = Math.min(far[i][j], far[i][k] + far[k][j]);
  const counts = far.map((row) => row.filter((km) => km < day).length);
  return counts.lastIndexOf(Math.min(...counts));
}
`,
    },
    {
      name: 'Has the loop for the stop on the inside',
      js: `
function quietestVillage(n, paths, day) {
  const far = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, km] of paths) { far[a][b] = km; far[b][a] = km; }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) far[i][j] = Math.min(far[i][j], far[i][k] + far[k][j]);
  const counts = far.map((row) => row.filter((km) => km <= day).length);
  return counts.lastIndexOf(Math.min(...counts));
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the wrong one of several', text: 'If you go through the villages from 0 on, compare with “less than or equal”. With “less than” the first of them stays, but the last one is asked for.', wrong: 'Takes the first of several villages', shows: { n: 2, paths: [[0, 1, 3]], day: 5 } },
    { title: 'Counting direct paths only', text: 'A village may have no path to another one, or a long one, and still be close to it over a third. Work out the shortest ways first, then count.', wrong: 'Counts only the direct paths', shows: { n: 5, paths: [[0, 1, 1], [2, 3, 1], [3, 4, 1]], day: 2 } },
    { title: 'Forgetting the last kilometre', text: 'A village that is exactly `day` kilometres away can still be reached on that day. So compare with “less than or equal” here too.', wrong: 'Leaves out what is exactly a day away', shows: { n: 3, paths: [[1, 2, 4]], day: 4 } },
    { title: 'Counting a village twice', text: 'In the search with the heap, a village can wait there several times, first with a longer way and later with a shorter one. It counts only when it comes out with its best number. Older entries have to be passed over.' },
    { title: 'Putting the loops in the wrong order', text: 'In the table the loop for the stop `k` has to be the outermost one. On the inside, an entry is worked out once from parts that are not finished yet, and it is never looked at again.', wrong: 'Has the loop for the stop on the inside', shows: { n: 4, paths: [[3, 2, 1], [1, 3, 1], [1, 0, 2]], day: 6 } },
  ],
  questions: [
    { q: 'Which solution is the quickest?', a: 'With few paths, the search from each village, because it looks only at what is near. With paths between nearly all villages the table wins: it has no heap, only three plain loops.' },
    { q: 'What if the numbers of kilometres could be negative?', a: 'The table still works as long as no round trip has a total below 0. The search with the heap does not, as a village that has come out could still get nearer.' },
    { q: 'And if I ask for many different day lengths?', a: 'Keep the table. The distances do not depend on `day`, so for each question only the counting is left. Sorting each row makes even that quick.' },
    { q: 'Do I have to fill both halves of the table?', a: 'With paths in both directions the table is the same on both sides of the diagonal, so half of it would do. The program gets longer that way, and most people leave it as it is.' },
    { q: 'What if paths lead one way only?', a: 'Then “within reach of a village” and “from where the village can be reached” are different questions. For the first you count in rows, for the second in columns.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'towns-within-a-distance', 'widest-spread-and-best-centre'],
}
