const M = 10007
const places = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const count = (k) => (k === 1 ? '1 way' : `${k} ways`)
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const nearOf = (n, streets) => { const near = places(n).map(() => []); for (const [a, b, len] of streets) { near[a].push([b, len]); near[b].push([a, len]) } return near }
// The first sample: home on the left, the office on the right, no street crosses another
const spots = (n, streets) => (String(streets) === '0,1,2,0,2,3,1,2,1,1,3,5,2,3,3,2,4,4,3,4,1,3,5,2,4,5,1' ? { pos: [[0, 0.55], [0.8, 0], [0.8, 1.1], [2.1, 0], [2.1, 1.1], [3, 0.55]] } : {})
const map = (n, streets, more = {}) => ({ nodes: places(n), edges: streets, ...spots(n, streets), ...more })
// k blocks in a row, each with `wide` equal ways through it
const blocks = (k, wide) => ({ n: k * (wide + 1) + 1, streets: places(k).flatMap((i) => places(wide).flatMap((j) => [[i * (wide + 1), i * (wide + 1) + 1 + j, 1], [i * (wide + 1) + 1 + j, (i + 1) * (wide + 1), 1]])) })
// Streets like a chessboard, filled up to 2n with slanted ones that are too slow
const chessboard = (n, len) => {
  const side = Math.max(2, Math.floor(Math.sqrt(n))), streets = []
  for (let i = 0; i < n; i++) { if ((i + 1) % side && i + 1 < n) streets.push([i, i + 1, len(i)]); if (i + side < n) streets.push([i, i + side, len(i)]) }
  for (let i = 0; streets.length < 2 * n; i++) if ((i + 1) % side) streets.push([i, i + side + 1, 1000])
  return { n, streets }
}

export default {
  rank: 309,
  title: 'Count the shortest ways',
  known: ['counting shortest paths', "Dijkstra's algorithm"],
  also: ['number of shortest paths', 'number of ways to arrive in the shortest time'],
  level: 'medium',
  tags: ['shortest path', 'dynamic programming', 'heap', 'graph'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'Every morning a different way to work, but never a longer one. For how many days does that go well?',

  task: [
    'A town has `n` crossings, numbered from 0 to `n - 1`. A street `[a, b, minutes]` joins two crossings and can be walked in both directions. Mira lives at crossing 0 and works at crossing `n - 1`.',
    'She wants to walk another way every morning, but only ways that take the least time possible. Two ways are different if they do not use exactly the same streets. Return how many such ways there are. This number can get very large, so return its remainder when divided by 10,007. If no way leads to work, return 0.',
  ],
  call: {
    name: 'shortestWays',
    takes: {
      n: { type: 'int', label: 'Crossings', min: 2, max: 2000, most: 8 },
      streets: { type: 'int[][]', label: 'Streets (from, to, minutes)', min: 0, max: 1999, least: 0, upTo: 4000, most: 11 },
    },
    gives: 'int',
    valid({ n, streets }) {
      const known = new Set()
      for (const street of streets) {
        if (street.length !== 3) return 'Each street needs two crossings and the minutes, such as [0, 3, 7].'
        const [a, b, minutes] = street, key = a < b ? `${a} ${b}` : `${b} ${a}`
        if (a >= n || b >= n) return `There is no crossing ${Math.max(a, b)}. With ${n} crossings the last one is ${n - 1}.`
        if (a === b) return `A street leads from crossing ${a} to itself.`
        if (minutes < 1 || minutes > 1000) return 'Each street takes 1 to 1,000 minutes.'
        if (known.has(key)) return `There are two streets between ${a} and ${b}. One is allowed.`
        known.add(key)
      }
    },
  },
  examples: [
    { in: { n: 6, streets: [[0, 1, 2], [0, 2, 3], [1, 2, 1], [1, 3, 5], [2, 3, 3], [2, 4, 4], [3, 4, 1], [3, 5, 2], [4, 5, 1]] }, out: 6, why: 'The least time is 8 minutes. There are 2 ways of 3 minutes to crossing 2, and 3 ways of 5 minutes from there to work.' },
    { in: { n: 4, streets: [[0, 3, 10], [0, 1, 3], [1, 3, 7], [0, 2, 5], [2, 3, 4]] }, out: 1, why: 'Only the way over 2 takes 9 minutes. The other two take 10.' },
    { in: { n: 4, streets: [[0, 1, 1], [2, 3, 1]] }, out: 0, why: 'No street leads out of the part of the town where 0 and 1 are.' },
  ],
  limits: [
    { is: '2 to 2,000 crossings', so: 'With 14 forks in a row there are already 16,384 shortest ways. Counting them one by one takes too long soon.' },
    { is: '0 to 4,000 streets, at most one between two crossings' },
    { is: 'Each street takes 1 to 1,000 minutes', so: 'No street takes 0 minutes. So every step of a shortest way leads farther from home, never sideways.', met: ({ streets }) => streets.some((x) => x[2] === 1) || streets.some((x) => x[2] === 1000) },
  ],
  hints: [
    'If a shortest way to work comes over crossing 4, is its first part a shortest way to 4?',
    'Then the numbers can be added: the shortest ways to a crossing come over those neighbours from which it is reached in the least time.',
    'What has to happen to the number of ways when you find a quicker way to a crossing? And what if you find one that takes just as long?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'crossings, and the minutes for each street' } },
    *steps({ n, streets }) {
      const draw = (say, way = [], look = 'good', vars = {}, path = pairs(way)) => ({ say, vars, map: map(n, streets, { tone: { kept: [0, n - 1].filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: path } }) })
      yield draw('Mira lives at 0 and works at 5. Wanted is the number of ways that take the least time.')
      yield draw('Over 1 and 3 it takes 2 + 5 + 2 = 9 minutes. That is not the least, so this way does not count.', [0, 1, 3, 5], 'bad', { minutes: 9 })
      yield draw('Over 2 and 4 it takes 3 + 4 + 1 = 8 minutes. No way is quicker, so this one counts.', [0, 2, 4, 5], 'good', { minutes: 8 })
      yield draw('Over 1, 2, 3 and 4 it takes 2 + 1 + 3 + 1 + 1 = 8 minutes as well. More streets, but the same time: it counts too.', [0, 1, 2, 3, 4, 5], 'good', { minutes: 8 })
      yield draw('There are 6 ways of 8 minutes in all. The answer is this number, neither the minutes nor the ways themselves.', places(n), 'good', { ways: 6 }, streets.filter((x) => x[2] !== 5).map(([a, b]) => [a, b]))
    },
  },
  cases: [
    { name: 'One street', in: { n: 2, streets: [[1, 0, 1000]] } },
    { name: 'No streets', in: { n: 3, streets: [] } },
    { name: 'A quicker way is found later', in: { n: 5, streets: [[0, 1, 1], [0, 2, 1], [1, 3, 5], [2, 3, 5], [0, 3, 6], [1, 2, 1], [2, 4, 2], [4, 3, 2]] } },
    { name: 'Two forks one after the other', in: { n: 7, streets: [[0, 1, 2], [0, 2, 2], [1, 3, 2], [2, 3, 2], [3, 4, 1], [3, 5, 1], [4, 6, 1], [5, 6, 1]] } },
    { name: 'Few streets take longer', in: { n: 6, streets: [[0, 5, 9], [0, 1, 2], [1, 2, 2], [2, 5, 2], [0, 3, 3], [3, 4, 1], [4, 5, 2], [1, 4, 2]] } },
    { name: 'A dead end next to the way', in: { n: 6, streets: [[0, 1, 1], [1, 5, 4], [1, 2, 1], [2, 3, 1], [1, 4, 2], [4, 5, 2]] } },
    { name: 'Many streets at each crossing', in: { n: 9, streets: [[4, 2, 3], [8, 4, 1], [2, 0, 1], [6, 0, 2], [1, 8, 1], [3, 6, 2], [8, 5, 2], [2, 1, 2], [5, 7, 2], [0, 5, 2], [2, 5, 6], [8, 2, 4], [4, 1, 3], [0, 4, 3], [7, 2, 6]] } },
    { name: 'Fourteen forks: 16,384 ways', in: blocks(14, 2) },
    { name: 'Nine times three: 19,683 ways', in: blocks(9, 3) },
  ],
  large: [100, 2000],
  random(r, n = r.int(2, 7)) {
    if (n > 8) { const short = [1, 1, 1, 2]; return chessboard(n, () => r.pick(short)) }
    const streets = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r.chance(0.6)) streets.push(r.chance(0.5) ? [a, b, (b - a) * 2 + r.int(-1, 1)] : [b, a, r.int(1, 6)])
    return { n, streets: r.shuffle(streets).slice(0, 11) }
  },
  worst: (n) => chessboard(n, () => 1),

  approaches: [
    {
      id: 'every-way',
      name: 'Walk every way and count',
      time: 'O(n!)', space: 'O(n + m)',
      cost: 'From each crossing the walk branches into all streets that lead to unused crossings. A town of 30 crossings can already have millions of ways.',
      idea: [
        'Follow every way from home to work that visits no crossing twice, and add up its minutes. Take the last street back each time to try the next one.',
        'Keep two numbers: the least time so far and how many ways had it. A quicker way starts the count anew at 1. A way with the same time adds 1. A slower one changes nothing.',
      ],
      right: 'No shortest way visits a crossing twice, because leaving out the round in between would save time. So all shortest ways are among those that are walked, each exactly once.',
      use: 'For tiny maps, and to see the rule for the two numbers. This rule stays the same in the quick solutions.',
      views: { map: { type: 'graph', label: 'green: as quick as possible so far' }, line: { type: 'row', label: 'crossings on this way', index: false } },
      *steps({ n, streets }) {
        const near = nearOf(n, streets), way = [0], shown = 40
        let least = Infinity, ways = 0, tried = 0
        const vars = () => ({ least: least === Infinity ? '–' : least, ways })
        yield { at: 'begin', say: `Wanted is the number of shortest ways from 0 to ${n - 1}. Walk all ways there are, and compare their minutes.`, vars: vars(), map: map(n, streets, { tone: { now: [0], kept: [n - 1] } }), line: { cells: [0] } }
        const go = function* (x, minutes) {
          if (x === n - 1) {
            tried++
            const before = least, was = ways
            if (minutes < least) { least = minutes; ways = 1 } else if (minutes === least) ways++
            const at = minutes < before ? 'quicker' : minutes === before ? 'equal' : 'slower', look = at === 'slower' ? 'bad' : 'good'
            const say = at === 'quicker' ? `This way takes ${minutes} minutes, ${was ? `less than ${before}. The ${count(was)} so far ${was > 1 ? 'do' : 'does'} not count any more` : 'the first one that is known'}: begin again with 1.` : at === 'equal' ? `This way takes ${minutes} minutes too, as long as the quickest so far. One more: ${count(ways)}.` : `This way takes ${minutes} minutes, more than ${least}. It does not count.`
            if (tried <= shown) yield { at, say: say.replace('This way', way.length < 9 ? `The way ${way.join(', ')}` : 'This way'), vars: { time: minutes, ...vars() }, map: map(n, streets, { tone: { [look]: way }, paths: { [look]: pairs(way) } }), line: { cells: way, tone: { [look]: places(way.length) } } }
            return
          }
          for (const [y, len] of near[x]) if (!way.includes(y)) { way.push(y); yield* go(y, minutes + len); way.pop() }
        }
        yield* go(0, 0)
        yield { at: 'end', say: ways ? `All ${tried} ways are walked. ${ways === 1 ? 'One of them takes' : `${ways} of them take`} the least time, ${least} minutes.${ways >= M ? ` The remainder is ${ways % M}.` : ''}` : `No way leads to ${n - 1}, so the answer is 0.`, vars: vars(), map: map(n, streets, { tone: { good: ways ? [0, n - 1] : [0], bad: ways ? [] : [n - 1] } }), line: { cells: [] } }
        return ways % M
      },
      code: {
        python: `
def shortest_ways(n, streets):
    near = [[] for _ in range(n)]
    for a, b, minutes in streets:
        near[a].append((b, minutes))
        near[b].append((a, minutes))
    used = [False] * n
    least = float("inf")                           #@ begin
    ways = 0                                       #@ begin

    def walk(crossing, time):
        nonlocal least, ways
        if crossing == n - 1:
            if time < least:                       #@ quicker slower
                least = time                       #@ quicker
                ways = 1                           #@ quicker
            elif time == least:                    #@ equal slower
                ways += 1                          #@ equal
            return
        used[crossing] = True
        for other, minutes in near[crossing]:
            if not used[other]:
                walk(other, time + minutes)
        used[crossing] = False

    walk(0, 0)
    return ways % 10007                            #@ end
`,
        js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of streets) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }
  const used = Array(n).fill(false);
  let least = Infinity, ways = 0;                    //@ begin

  function walk(crossing, time) {
    if (crossing === n - 1) {
      if (time < least) {                            //@ quicker slower
        least = time;                                //@ quicker
        ways = 1;                                    //@ quicker
      } else if (time === least) {                   //@ equal slower
        ways++;                                      //@ equal
      }
      return;
    }
    used[crossing] = true;
    for (const [other, minutes] of near[crossing]) {
      if (!used[other]) walk(other, time + minutes);
    }
    used[crossing] = false;
  }

  walk(0, 0);
  return ways % 10007;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] used;
  static int least, ways;

  static void walk(int crossing, int time) {
    if (crossing == used.length - 1) {
      if (time < least) {                            //@ quicker slower
        least = time;                                //@ quicker
        ways = 1;                                    //@ quicker
      } else if (time == least) {                    //@ equal slower
        ways++;                                      //@ equal
      }
      return;
    }
    used[crossing] = true;
    for (int[] street : near.get(crossing)) {
      if (!used[street[0]]) walk(street[0], time + street[1]);
    }
    used[crossing] = false;
  }

  static int shortestWays(int n, int[][] streets) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] street : streets) {
      near.get(street[0]).add(new int[] {street[1], street[2]});
      near.get(street[1]).add(new int[] {street[0], street[2]});
    }
    used = new boolean[n];
    least = Integer.MAX_VALUE;                       //@ begin
    ways = 0;                                        //@ begin
    walk(0, 0);
    return ways % 10007;                             //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <utility>
#include <vector>
using namespace std;

struct Walker {
  vector<vector<pair<int, int>>> near;
  vector<bool> used;
  int least = INT_MAX, ways = 0;                     //@ begin

  void walk(int crossing, int time) {
    if (crossing == (int)near.size() - 1) {
      if (time < least) {                            //@ quicker slower
        least = time;                                //@ quicker
        ways = 1;                                    //@ quicker
      } else if (time == least) {                    //@ equal slower
        ways++;                                      //@ equal
      }
      return;
    }
    used[crossing] = true;
    for (auto [other, minutes] : near[crossing]) {
      if (!used[other]) walk(other, time + minutes);
    }
    used[crossing] = false;
  }
};

int shortestWays(int n, const vector<vector<int>>& streets) {
  Walker walker;
  walker.near.resize(n);
  walker.used.assign(n, false);
  for (const auto& street : streets) {
    walker.near[street[0]].push_back({street[1], street[2]});
    walker.near[street[1]].push_back({street[0], street[2]});
  }
  walker.walk(0, 0);
  return walker.ways % 10007;                        //@ end
}
`,
      },
    },
    {
      id: 'measure-then-count',
      name: 'Measure all times, then add up the ways',
      time: 'O(n² + m)', space: 'O(n + m)',
      cost: 'In each of n rounds, looking for the nearest crossing that is not final takes up to n comparisons. Every street is looked at a few times on top.',
      idea: [
        'First find the least time from home to every crossing. In each round take the nearest crossing that is not final yet. Its time is final, because every other way would have to come over a crossing that is at least as far. Then see whether its neighbours can be reached more quickly over it.',
        'Now go through the crossings from near to far. A street from `y` to `x` fits if the time of `y` plus its minutes is exactly the time of `x`. Every shortest way to `x` ends with such a street. So the ways to `x` are the ways to all these `y`, added up. Home itself has 1 way: to stay there.',
      ],
      right: 'The part of a shortest way that leads to `y` is a shortest way to `y`, otherwise the whole would be quicker with a better one. And every shortest way to `y` followed by a fitting street is a shortest way to `x`. No way is counted twice, because ways over different last streets are different. As every street takes at least 1 minute, each `y` is nearer than `x` and was counted before.',
      use: 'Easy to check, as the two parts are separate. If the times are there already, only the second part is needed.',
      views: { map: { type: 'graph', label: 'blue: just before it, dashed: never of use' }, table: { type: 'grid', label: 'least minutes from home, and number of ways' } },
      *steps({ n, streets }) {
        const near = nearOf(n, streets), time = Array(n).fill(Infinity), ways = Array(n).fill(0), order = []
        const draw = (at, say, vars, tone, paths = {}, cells = {}) => ({ at, say, vars, map: map(n, streets, { tone, paths }), table: { rows: [time.map((x) => (x === Infinity ? '' : x)), ways.map((x) => x || '')], top: places(n), left: ['time', 'ways'], tone: cells } })
        time[0] = 0
        yield draw('begin', `Wanted is the number of shortest ways from 0 to ${n - 1}. First measure: the time is the least number of minutes from home known so far. Home has 0.`, {}, { now: [0], kept: [n - 1] }, {}, { now: [[0, 0]] })
        for (;;) {
          let x = -1
          for (let i = 0; i < n; i++) if (!order.includes(i) && time[i] < Infinity && (x < 0 || time[i] < time[x])) x = i
          if (x < 0) break
          const better = near[x].filter(([y, len]) => time[x] + len < time[y])
          for (const [y, len] of better) time[y] = time[x] + len
          const names = better.map(([y]) => y)
          yield draw('measure', `${x} is the nearest one that is not final, so its ${time[x]} ${time[x] === 1 ? 'minute is' : 'minutes are'} final. ${names.length ? `Over it: ${list(names.slice(0, 5).map((y) => `${y} in ${time[y]}`))}.` : 'Nothing gets quicker over it.'}`, { x }, { good: order, now: [x], pair: names }, { pair: names.map((y) => [x, y]) }, { good: order.map((i) => [0, i]), now: [[0, x]], pair: names.map((y) => [0, y]) })
          order.push(x)
        }
        ways[0] = 1
        const fit = (a, b, len) => time[a] < Infinity && Math.abs(time[a] - time[b]) === len
        const dashed = streets.filter(([a, b, len]) => !fit(a, b, len)).map(([a, b]) => [a, b])
        const counted = [0]
        yield draw('start', `All times are final. Now count, from near to far. Dashed streets are never part of a shortest way: their two times do not differ by just their minutes. Home has 1 way.`, {}, { now: [0] }, { gone: dashed }, { now: [[1, 0]] })
        for (const x of order.slice(1)) {
          const over = near[x].filter(([y, len]) => time[y] + len === time[x]).map(([y]) => y)
          const all = over.reduce((s, y) => s + ways[y], 0)
          ways[x] = all % M
          yield draw('add', `${x} is reached in ${time[x]} ${time[x] === 1 ? 'minute' : 'minutes'} over ${list(over)}. ${over.length > 1 ? `Add their ways: ${over.map((y) => ways[y]).join(' + ')} = ${all}` : `So it has just as many ways, ${all}`}${all >= M ? `, remainder ${ways[x]}` : ''}.`, { x }, { good: counted.filter((y) => !over.includes(y)), pair: over, now: [x] }, { gone: dashed, pair: over.map((y) => [y, x]) }, { now: [[1, x]], pair: over.map((y) => [1, y]) })
          counted.push(x)
        }
        yield draw('end', time[n - 1] < Infinity ? `${n - 1} is reached in ${time[n - 1]} ${time[n - 1] === 1 ? 'minute' : 'minutes'}, and the number below is the answer: ${ways[n - 1]}.` : `${n - 1} never got a time, so no way leads there. The answer is 0.`, {}, time[n - 1] < Infinity ? { good: [n - 1] } : { bad: [n - 1] }, { gone: dashed }, time[n - 1] < Infinity ? { good: [[1, n - 1]] } : {})
        return ways[n - 1]
      },
      code: {
        python: `
def shortest_ways(n, streets):
    near = [[] for _ in range(n)]
    for a, b, minutes in streets:
        near[a].append((b, minutes))
        near[b].append((a, minutes))

    far = float("inf")
    time = [far] * n                               #@ begin
    time[0] = 0                                    #@ begin
    order = []
    left = set(range(n))
    while left:
        x = min(left, key=time.__getitem__)        #@ measure
        if time[x] == far:
            break
        left.remove(x)
        order.append(x)
        for y, minutes in near[x]:                 #@ measure
            time[y] = min(time[y], time[x] + minutes)   #@ measure

    ways = [0] * n
    ways[0] = 1                                    #@ start
    for x in order[1:]:                            #@ add
        for y, minutes in near[x]:                 #@ add
            if time[y] + minutes == time[x]:       #@ add
                ways[x] = (ways[x] + ways[y]) % 10007   #@ add
    return ways[n - 1]                             #@ end
`,
        js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of streets) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }

  const time = Array(n).fill(Infinity);              //@ begin
  time[0] = 0;                                       //@ begin
  const final = Array(n).fill(false), order = [];
  while (true) {
    let x = -1;
    for (let i = 0; i < n; i++) {                    //@ measure
      if (!final[i] && time[i] < Infinity && (x < 0 || time[i] < time[x])) x = i;   //@ measure
    }
    if (x < 0) break;
    final[x] = true;
    order.push(x);
    for (const [y, minutes] of near[x]) {            //@ measure
      time[y] = Math.min(time[y], time[x] + minutes);   //@ measure
    }
  }

  const ways = Array(n).fill(0);
  ways[0] = 1;                                       //@ start
  for (const x of order.slice(1)) {                  //@ add
    for (const [y, minutes] of near[x]) {            //@ add
      if (time[y] + minutes === time[x]) ways[x] = (ways[x] + ways[y]) % 10007;   //@ add
    }
  }
  return ways[n - 1];                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestWays(int n, int[][] streets) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] street : streets) {
      near.get(street[0]).add(new int[] {street[1], street[2]});
      near.get(street[1]).add(new int[] {street[0], street[2]});
    }

    final int FAR = Integer.MAX_VALUE;
    int[] time = new int[n];
    Arrays.fill(time, FAR);                          //@ begin
    time[0] = 0;                                     //@ begin
    boolean[] done = new boolean[n];
    List<Integer> order = new ArrayList<>();
    while (true) {
      int x = -1;
      for (int i = 0; i < n; i++) {                  //@ measure
        if (!done[i] && time[i] < FAR && (x < 0 || time[i] < time[x])) x = i;   //@ measure
      }
      if (x < 0) break;
      done[x] = true;
      order.add(x);
      for (int[] street : near.get(x)) {             //@ measure
        time[street[0]] = Math.min(time[street[0]], time[x] + street[1]);       //@ measure
      }
    }

    int[] ways = new int[n];
    ways[0] = 1;                                     //@ start
    for (int x : order) {                            //@ add
      for (int[] street : near.get(x)) {             //@ add
        int y = street[0];
        if (time[y] + street[1] == time[x]) ways[x] = (ways[x] + ways[y]) % 10007;   //@ add
      }
    }
    return ways[n - 1];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

int shortestWays(int n, const vector<vector<int>>& streets) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& street : streets) {
    near[street[0]].push_back({street[1], street[2]});
    near[street[1]].push_back({street[0], street[2]});
  }

  vector<int> time(n, INT_MAX), order;               //@ begin
  time[0] = 0;                                       //@ begin
  vector<bool> done(n, false);
  while (true) {
    int x = -1;
    for (int i = 0; i < n; i++) {                    //@ measure
      if (!done[i] && time[i] < INT_MAX && (x < 0 || time[i] < time[x])) x = i;   //@ measure
    }
    if (x < 0) break;
    done[x] = true;
    order.push_back(x);
    for (auto [y, minutes] : near[x]) {              //@ measure
      time[y] = min(time[y], time[x] + minutes);     //@ measure
    }
  }

  vector<int> ways(n, 0);
  ways[0] = 1;                                       //@ start
  for (int x : order) {                              //@ add
    for (auto [y, minutes] : near[x]) {              //@ add
      if (time[y] + minutes == time[x]) ways[x] = (ways[x] + ways[y]) % 10007;    //@ add
    }
  }
  return ways[n - 1];                                //@ end
}
`,
      },
    },
    {
      id: 'count-on-the-way',
      name: 'Count while you measure',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'A crossing is entered into the heap each time its minutes get fewer, so at most 2 · m times. Each entry costs about log n steps.',
      idea: [
        'Keep both numbers at each crossing from the beginning: the least minutes known so far, and the number of ways that take exactly this long. Always take the nearest crossing that is still waiting out of a heap.',
        'For each street that leads on from it there are three cases. The neighbour is reached more quickly than before: write down the new time, and its number of ways becomes that of this crossing, because all old ones are too slow now. It is reached in the same time: add the number of this crossing. It takes longer: leave it.',
      ],
      right: 'When a crossing comes out of the heap, all crossings that are nearer have come out before. Every shortest way to it comes over one of these, and each of them has added its ways already. A later one is at least as far away, and its street takes at least 1 minute more. So time and number are both final, and the crossing never has to be looked at again.',
      use: 'The usual one. It needs only a few lines more than the search for the shortest way alone.',
      views: { map: { type: 'graph', label: 'green: time and number of ways are final' }, table: { type: 'grid', label: 'least minutes so far, and number of ways' }, waiting: { type: 'heap', label: 'heap: minutes, and the crossing' } },
      *steps({ n, streets }) {
        const near = nearOf(n, streets), time = Array(n).fill(Infinity), ways = Array(n).fill(0), heap = [], done = []
        const less = (x, y) => x[0] - y[0]
        const push = (x) => { heap.push(x); for (let i = heap.length - 1; i && less(heap[i], heap[(i - 1) >> 1]) < 0; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]] }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k + 1 < heap.length && less(heap[k + 1], heap[k]) < 0) k++; if (k >= heap.length || less(heap[k], heap[i]) >= 0) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k } } return top }
        const draw = (at, say, x, y, look = 'pair') => ({
          at, say, vars: x === undefined ? {} : { x, ...(y === undefined ? {} : { y }) },
          map: map(n, streets, { tone: { good: done, now: x === undefined ? [] : [x], [look]: y === undefined ? (look === 'good' ? done : []) : [y] }, paths: y === undefined ? {} : { [look]: [[x, y]] } }),
          table: { rows: [time.map((t) => (t === Infinity ? '' : t)), ways.map((w) => w || '')], top: places(n), left: ['time', 'ways'], tone: { good: done.flatMap((i) => [[0, i], [1, i]]), now: x === undefined ? [] : [[0, x], [1, x]], ...(y === undefined ? {} : { [look]: [[0, y], [1, y]] }) } },
          waiting: { cells: heap.map(([t, i]) => `${t}: ${i}`) },
        })
        time[0] = 0
        ways[0] = 1
        push([0, 0])
        yield draw('begin', `Wanted is the number of shortest ways from 0 to ${n - 1}. At each crossing: the least minutes known so far, and the ways that take so long. Home has 0 minutes and 1 way.`, 0)
        while (heap.length) {
          const [t, x] = pop()
          if (t > time[x]) { yield draw('old', `Out comes ${x} with ${t} ${t === 1 ? 'minute' : 'minutes'}. That is an old entry, by now ${x} is reached in ${time[x]}. Skip it.`, x); continue }
          if (x === n - 1) {
            yield draw('end', `Out comes ${x}, the office, with ${t} minutes. All nearer crossings have added their ways, so the number is final: ${ways[x]}.`, x)
            return ways[x]
          }
          yield draw('take', `${x} is the nearest one waiting, with ${t} ${t === 1 ? 'minute' : 'minutes'}. What still waits is as far or farther, so it cannot add a way to ${x}: ${count(ways[x])}, final.`, x)
          for (const [y, len] of near[x]) {
            const now = t + len, old = time[y]
            if (now < old) {
              time[y] = now
              const had = ways[y]
              ways[y] = ways[x]
              push([now, y])
              yield draw('quicker', `${x} to ${y}: ${t} + ${len} = ${now} minutes, ${old === Infinity ? `the first way to ${y}` : `less than ${old}. The old ${count(had)} to ${y} ${had === 1 ? 'is' : 'are'} too slow now`}. ${y} takes over the ${count(ways[x])} of ${x}.`, x, y)
            } else if (now === old) {
              const had = ways[y], all = had + ways[x]
              ways[y] = all % M
              yield draw('equal', `${x} to ${y}: ${t} + ${len} = ${now} minutes, just as long as before. So these ways count too: ${had} + ${ways[x]} = ${all}${all >= M ? `, remainder ${ways[y]}` : ''}.`, x, y, 'kept')
            } else if (!done.includes(y)) yield draw('slower', `${x} to ${y}: ${t} + ${len} = ${now} minutes, but ${y} is reached in ${old} already. These ways do not count.`, x, y, 'bad')
          }
          done.push(x)
        }
        yield draw('none', `The heap is empty and ${n - 1} never came out. No way leads there, the answer is 0.`)
        return 0
      },
      code: {
        python: `
import heapq

def shortest_ways(n, streets):
    near = [[] for _ in range(n)]
    for a, b, minutes in streets:
        near[a].append((b, minutes))
        near[b].append((a, minutes))

    time = [float("inf")] * n                      #@ begin
    ways = [0] * n                                 #@ begin
    time[0], ways[0] = 0, 1                        #@ begin
    waiting = [(0, 0)]                             #@ begin
    while waiting:
        t, x = heapq.heappop(waiting)              #@ take
        if t > time[x]:                            #@ old
            continue                               #@ old
        if x == n - 1:                             #@ end
            return ways[x]                         #@ end
        for y, minutes in near[x]:
            if t + minutes < time[y]:              #@ quicker slower
                time[y] = t + minutes              #@ quicker
                ways[y] = ways[x]                  #@ quicker
                heapq.heappush(waiting, (time[y], y))   #@ quicker
            elif t + minutes == time[y]:           #@ equal slower
                ways[y] = (ways[y] + ways[x]) % 10007   #@ equal
    return 0                                       #@ none
`,
        js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of streets) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }

  const time = Array(n).fill(Infinity), ways = Array(n).fill(0);   //@ begin
  time[0] = 0;                                       //@ begin
  ways[0] = 1;                                       //@ begin
  const waiting = [[0, 0]];                          //@ begin
  while (waiting.length > 0) {
    const [t, x] = takeSmallest(waiting);            //@ take
    if (t > time[x]) continue;                       //@ old
    if (x === n - 1) return ways[x];                 //@ end
    for (const [y, minutes] of near[x]) {
      if (t + minutes < time[y]) {                   //@ quicker slower
        time[y] = t + minutes;                       //@ quicker
        ways[y] = ways[x];                           //@ quicker
        add(waiting, [time[y], y]);                  //@ quicker
      } else if (t + minutes === time[y]) {          //@ equal slower
        ways[y] = (ways[y] + ways[x]) % 10007;       //@ equal
      }
    }
  }
  return 0;                                          //@ none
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
  static int shortestWays(int n, int[][] streets) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] street : streets) {
      near.get(street[0]).add(new int[] {street[1], street[2]});
      near.get(street[1]).add(new int[] {street[0], street[2]});
    }

    int[] time = new int[n], ways = new int[n];                  //@ begin
    Arrays.fill(time, Integer.MAX_VALUE);                        //@ begin
    time[0] = 0;                                                 //@ begin
    ways[0] = 1;                                                 //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((p, q) -> p[0] - q[0]);
    waiting.add(new int[] {0, 0});                               //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();                               //@ take
      int t = next[0], x = next[1];                              //@ take
      if (t > time[x]) continue;                                 //@ old
      if (x == n - 1) return ways[x];                            //@ end
      for (int[] street : near.get(x)) {
        int y = street[0], minutes = street[1];
        if (t + minutes < time[y]) {                             //@ quicker slower
          time[y] = t + minutes;                                 //@ quicker
          ways[y] = ways[x];                                     //@ quicker
          waiting.add(new int[] {time[y], y});                   //@ quicker
        } else if (t + minutes == time[y]) {                     //@ equal slower
          ways[y] = (ways[y] + ways[x]) % 10007;                 //@ equal
        }
      }
    }
    return 0;                                                    //@ none
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int shortestWays(int n, const vector<vector<int>>& streets) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& street : streets) {
    near[street[0]].push_back({street[1], street[2]});
    near[street[1]].push_back({street[0], street[2]});
  }

  vector<int> time(n, INT_MAX), ways(n, 0);                      //@ begin
  time[0] = 0;                                                   //@ begin
  ways[0] = 1;                                                   //@ begin
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  waiting.push({0, 0});                                          //@ begin
  while (!waiting.empty()) {
    auto [t, x] = waiting.top();                                 //@ take
    waiting.pop();                                               //@ take
    if (t > time[x]) continue;                                   //@ old
    if (x == n - 1) return ways[x];                              //@ end
    for (auto [y, minutes] : near[x]) {
      if (t + minutes < time[y]) {                               //@ quicker slower
        time[y] = t + minutes;                                   //@ quicker
        ways[y] = ways[x];                                       //@ quicker
        waiting.push({time[y], y});                              //@ quicker
      } else if (t + minutes == time[y]) {                       //@ equal slower
        ways[y] = (ways[y] + ways[x]) % 10007;                   //@ equal
      }
    }
  }
  return 0;                                                      //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds 1 for each street that is as quick',
      js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []), time = Array(n).fill(Infinity), ways = Array(n).fill(0);
  for (const [a, b, m] of streets) { near[a].push([b, m]); near[b].push([a, m]); }
  time[0] = 0; ways[0] = 1;
  const left = new Set(time.keys());
  while (left.size) {
    let x = -1;
    for (const i of left) if (x < 0 || time[i] < time[x]) x = i;
    left.delete(x);
    if (time[x] === Infinity) break;
    for (const [y, m] of near[x]) {
      if (time[x] + m < time[y]) { time[y] = time[x] + m; ways[y] = ways[x]; }
      else if (time[x] + m === time[y]) ways[y]++;
    }
  }
  return ways[n - 1] % 10007;
}
`,
    },
    {
      name: 'Keeps the old ways when a quicker one is found',
      js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []), time = Array(n).fill(Infinity), ways = Array(n).fill(0);
  for (const [a, b, m] of streets) { near[a].push([b, m]); near[b].push([a, m]); }
  time[0] = 0; ways[0] = 1;
  const left = new Set(time.keys());
  while (left.size) {
    let x = -1;
    for (const i of left) if (x < 0 || time[i] < time[x]) x = i;
    left.delete(x);
    if (time[x] === Infinity) break;
    for (const [y, m] of near[x]) {
      if (time[x] + m > time[y]) continue;
      time[y] = time[x] + m;
      ways[y] = (ways[y] + ways[x]) % 10007;
    }
  }
  return ways[n - 1];
}
`,
    },
    {
      name: 'Counts the ways with the fewest streets',
      js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []), ring = Array(n).fill(-1), ways = Array(n).fill(0);
  for (const [a, b] of streets) { near[a].push(b); near[b].push(a); }
  ring[0] = 0; ways[0] = 1;
  const waiting = [0];
  for (const x of waiting) for (const y of near[x]) {
    if (ring[y] < 0) { ring[y] = ring[x] + 1; waiting.push(y); }
    if (ring[y] === ring[x] + 1) ways[y] = (ways[y] + ways[x]) % 10007;
  }
  return ways[n - 1];
}
`,
    },
    {
      name: 'Forgets the remainder',
      js: `
function shortestWays(n, streets) {
  const near = Array.from({ length: n }, () => []), time = Array(n).fill(Infinity), ways = Array(n).fill(0);
  for (const [a, b, m] of streets) { near[a].push([b, m]); near[b].push([a, m]); }
  time[0] = 0; ways[0] = 1;
  const left = new Set(time.keys());
  while (left.size) {
    let x = -1;
    for (const i of left) if (x < 0 || time[i] < time[x]) x = i;
    left.delete(x);
    if (time[x] === Infinity) break;
    for (const [y, m] of near[x]) {
      if (time[x] + m < time[y]) { time[y] = time[x] + m; ways[y] = ways[x]; }
      else if (time[x] + m === time[y]) ways[y] += ways[x];
    }
  }
  return ways[n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding 1 instead of the number of ways', text: 'If 2 ways lead to a crossing and a fitting street leads on, then 2 ways lead over this street, not 1. Always add the number of the crossing you come from.', wrong: 'Adds 1 for each street that is as quick', shows: { n: 6, streets: [[0, 1, 2], [1, 5, 1], [0, 2, 1], [0, 3, 1], [2, 4, 1], [3, 4, 1], [4, 5, 1]] } },
    { title: 'Keeping the ways that have become too slow', text: 'As soon as a quicker way to a crossing is found, all ways counted there before are too slow. Set the number anew, do not add to it.', wrong: 'Keeps the old ways when a quicker one is found', shows: { n: 3, streets: [[0, 2, 5], [0, 1, 1], [1, 2, 1]] } },
    { title: 'Counting streets instead of minutes', text: 'A way with few streets can take longer than one with many. Only the sum of the minutes says which ways count.', wrong: 'Counts the ways with the fewest streets', shows: { n: 4, streets: [[0, 3, 4], [0, 1, 1], [1, 3, 1], [0, 2, 1], [2, 3, 1]] } },
    { title: 'Taking the remainder too late', text: 'The number of ways doubles with every fork. Take the remainder after each sum, otherwise the numbers get too large for an ordinary whole number long before the end.' },
  ],
  questions: [
    { q: 'What if a street could take 0 minutes?', a: 'Then two crossings could have the same time and each lead to the other in no time. A crossing could come out of the heap before all its ways are counted. You would have to join such crossings first, and with a circle of 0 there would be endlessly many ways.' },
    { q: 'Why may I add remainders?', a: 'The remainder of a sum depends only on the remainders of its parts. So it makes no difference whether you take it after each sum or once at the end, but the numbers stay small.' },
    { q: 'Can I get the ways themselves?', a: 'Yes. Keep only the streets that fit, each in the direction away from home. What is left has no circle, and every way from home to work in it is a shortest one. But writing them all down takes as long as there are ways.' },
    { q: 'How likely is it that a random shortest way passes a certain crossing?', a: 'Count the shortest ways from home to this crossing and from there to work. Their product, divided by the number of all shortest ways, is the share. It only works if the two times add up to the least time.' },
    { q: 'And if all streets take the same time?', a: 'Then no heap is needed. Walk through the town ring by ring, and add the numbers from one ring to the next.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'ways-through-a-grid', 'all-ways-through-arrows-without-circles'],
}
