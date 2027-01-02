const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const num = (x) => `${x}`.replace('-', '−')
const between = (a, b) => (a === b ? `${a}` : `${a} to ${b}`)
const copyBefore = (points, r) => points.slice(0, r).lastIndexOf(points[r])
const POINTS = { type: 'row', label: 'points of the cheese at each stall' }

// What a walk from stall a collects up to each stall, until `last`
function walk(points, a, last) {
  const known = new Set(), sums = []
  let sum = 0
  for (let b = a; b <= last; b++) {
    if (!known.has(points[b])) sum += points[b]
    known.add(points[b])
    sums.push(sum)
  }
  return sums
}
const longVisits = (n, count) => range(0, count).map((i) => [i % (n >> 1), n - 1 - ((i * 7) % (n >> 1))])
const widest = (n, count) => range(0, count).map((i) => [i % Math.min(50, n >> 1), n - 1 - ((i * 7) % Math.min(50, n >> 1))])

export default {
  rank: 28022,
  title: 'Best stretch where equal values count once',
  known: ['segment tree with historic maximum', 'lazy propagation'],
  also: ['maximum subsegment sum of distinct values', 'maximum sum subarray without counting duplicates queries', 'historical maximum segment tree'],
  level: 'very hard',
  sections: ['sliding-window', 'arrays'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['segment tree', 'offline queries', 'hash map'],
  topics: ['segment-trees', 'hash-tables'],
  about: 'Every cheese counts only once on a walk past the stalls. Find the walk with the most points for many visitors with little time.',

  task: [
    'At a fair the cheese makers stand in a long row. `points[i]` says how much you like the cheese at stall `i`, and a bad one has negative points. No two kinds of cheese have the same number of points, so equal numbers mean the same cheese. The stalls count from 0.',
    'On a walk you begin at one stall, pass one or more stalls without leaving any out, and taste at each of them. A cheese you have tasted before on this walk counts nothing, neither for good nor for bad.',
    'Each entry `[first, last]` of `visits` is a visitor who can only walk inside the stalls `first` to `last`, both included. Return for each visitor the largest sum of points one walk can have.',
  ],
  call: {
    name: 'bestWalks',
    takes: {
      points: { type: 'int[]', label: 'Points at each stall', min: -100000, max: 100000, least: 1, upTo: 100000, most: 7 },
      visits: { type: 'int[][]', label: 'Visits (first, last stall)', min: 0, max: 99999, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'long[]',
    valid({ points, visits }) {
      for (const visit of visits) {
        if (visit.length !== 2) return 'A visit has two numbers, its first and its last stall.'
        if (visit[0] > visit[1]) return 'The last stall of a visit comes before the first one.'
        if (visit[1] >= points.length) return `The stalls go from 0 to ${points.length - 1}.`
      }
      return undefined
    },
  },
  time: 2500,
  examples: [
    { in: { points: [4, -2, 5, 4, -6, 5, 3], visits: [[0, 6], [3, 6], [0, 2], [4, 4]] }, out: [9, 8, 7, -6], why: 'The first visitor takes stalls 2 and 3 for 5 + 4. If he began at stall 0, the second 4 would count nothing, and 4 − 2 + 5 is only 7. The last one has a single stall and must taste there.' },
    { in: { points: [4, 5, 5, 6], visits: [[0, 3], [0, 1]] }, out: [15, 9], why: 'All four stalls give 4 + 5 + 6. The second 5 adds nothing, but it stands in the way, and nobody has to stop there.' },
    { in: { points: [7, 2, 7], visits: [[1, 2], [0, 2]] }, out: [9, 9], why: 'The first visitor never was at stall 0, so the 7 at stall 2 is new for him.' },
  ],
  limits: [
    { is: '1 to 100,000 stalls and 1 to 100,000 visits', so: 'Keeping a sum for each beginning and going through all of them costs 5 billion steps for the stalls alone, and up to 10 billion for the visits.' },
    { is: 'Points from -100,000 to 100,000', so: 'With 100,000 different kinds a sum can reach 5,000,050,000, which does not fit into 32 bits.' },
  ],
  hints: [
    'Let the walks end at stall r and look at all their beginnings. Now stall r + 1 comes. Which beginnings win its points, and which have tasted this cheese already?',
    'If the same cheese last stood at stall p, exactly the beginnings p + 1 to r + 1 win. And a visitor asks: what was the largest sum that any beginning from `first` on ever had, up to now?',
    'Adding to a range, in a segment tree with notes for later. But if a part gets +6 and then −9, the parts below must learn that they were 6 higher in between. What has to stand in the note?',
  ],
  asks: {
    views: { points: POINTS },
    *steps({ points }) {
      const draw = (say, tone, span, vars = {}) => ({ say, vars, points: { cells: points, tone, span } })
      yield draw('Seven stalls. The cheese with 4 points stands at two of them, the one with 5 as well.', { pair: [0, 3], kept: [2, 5] }, {})
      yield draw('A walk from stall 0 to stall 3: 4 − 2 + 5 = 7. The second 4 counts nothing, this cheese is known.', { good: [0, 1, 2], gone: [3] }, { walk: [0, 3] }, { sum: 7 })
      yield draw('Two stalls are better: 5 + 4 = 9. That is the most for a visitor who may go everywhere.', { good: [2, 3] }, { walk: [2, 3] }, { sum: 9 })
      yield draw('Leaving out a stall is not allowed. 5, 4, 5 and 3 without the −6 are no walk.', { bad: [4], pair: [2, 3, 5, 6] }, {})
      yield draw('The second visitor only has stalls 3 to 6. For him the best walk is 5 + 3 = 8.', { good: [5, 6], gone: [0, 1, 2] }, { visit: [3, 6] }, { sum: 8 })
      yield draw('Return one sum for each visitor. Here they are 9, 8, 7 and −6.', {}, {})
    },
  },
  hidden: [
    { name: 'One bad stall', in: { points: [-3], visits: [[0, 0]] }, breaks: 'A best value that starts at 0. Each visitor tastes at least once, so the answer is −3.', catches: ['Lets a visitor taste nothing'] },
    { name: 'The same cheese three times', in: { points: [5, 5, 5, 1], visits: [[0, 2], [1, 3]] }, breaks: 'Remembering where a cheese stood first. For the third one it matters where it stood last.', catches: ['Remembers the first copy, not the last', 'Counts a cheese every time'] },
    { name: 'A bad one twice', in: { points: [6, -4, -4, 9], visits: [[0, 3], [1, 2]] }, breaks: 'Taking away the points of a bad cheese a second time. The whole row gives 6 − 4 + 9 = 11.', catches: ['Counts a cheese every time', 'Ends a walk at a known cheese'] },
    { name: 'Two known ones in between', in: { points: [8, 3, 3, 1, 1, 7], visits: [[0, 5]] }, breaks: 'A window without repeats. The best walk passes two of them and collects 8 + 3 + 1 + 7.', catches: ['Ends a walk at a known cheese'] },
    { name: 'The best end is not the last stall', in: { points: [3, 8, -20, 2], visits: [[0, 3], [2, 3], [1, 3]] }, breaks: 'Asking what the walks have now. At stall 3 all of them have passed the −20, but before that one had 11.', catches: ['Walks on to the last stall of the visit', 'Keeps only the sum of its notes'] },
    { name: 'Old copies before the visit', in: { points: [9, 2, 9, 2, 1], visits: [[2, 4], [1, 2], [3, 3]] }, breaks: 'Striking out repeats once for everybody. What is a repeat depends on where the walk begins.', catches: ['Strikes out all repeats beforehand'] },
    { name: 'Only bad cheese', in: { points: [-5, -2, -9], visits: [[0, 2], [0, 0], [2, 2]] }, breaks: 'Looking for a sum above 0. The best is the least bad stall.', catches: ['Lets a visitor taste nothing'] },
    { name: 'Two hundred stalls, few kinds', size: 200, make: (r, n) => ({ points: r.ints(n, -12, 12), visits: range(0, 20).map(() => [r.int(0, n >> 1), r.int(n >> 1, n - 1)]) }), breaks: 'Repeats of repeats: each of the 25 kinds stands at about eight stalls.', catches: ['Remembers the first copy, not the last', 'Ends a walk at a known cheese', 'Keeps only the sum of its notes'] },
    { name: 'Three hundred stalls, up and down', size: 300, make: (r, n) => ({ points: r.ints(n, -40, 40), visits: range(0, 12).map((i) => [i, n - 1 - i]) }), breaks: 'Long visits that all end at about the same place, while the best walks ended long before.', catches: ['Walks on to the last stall of the visit', 'Counts a cheese every time', 'Keeps only the sum of its notes'] },
    { name: 'Largest size, no cheese twice', size: 100000, make: (r, n) => ({ points: r.shuffle(range(1, n + 1)), visits: widest(n, n) }), want: ({ points, visits }) => { const plain = [0]; points.forEach((v, i) => plain.push(plain[i] + v)); return visits.map(([a, b]) => plain[b + 1] - plain[a]) }, breaks: 'Changing the sum of every beginning at every stall. Here nothing repeats, so all of them win each time. The sums pass 32 bits.', catches: ['every-walk', 'sum-for-each-beginning'] },
    { name: 'Largest size, one cheese everywhere', size: 100000, make: (r, n) => ({ points: Array(n).fill(-100000), visits: longVisits(n, n) }), want: ({ visits }) => visits.map(() => -100000), breaks: 'Going through all beginnings for each visitor, although only one sum changes at each stall.', catches: ['every-walk'], near: ['sum-for-each-beginning'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Notes that are handed down at every stall, in all corners of the tree.', catches: ['every-walk'], near: ['sum-for-each-beginning'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 7), top = n ? 1000 : r.pick([3, 6, 9])
    return { points: r.ints(size, -top, top), visits: r.list(n || r.int(1, 4), () => [r.int(0, size - 1), r.int(0, size - 1)].sort((a, b) => a - b)) }
  },
  worst: (n) => ({ points: range(0, n).map((i) => (i % 2 ? -1 : 1) * ((i % 100000) + 1)), visits: range(0, n).map(() => [0, n - 1]) }),

  approaches: [
    {
      id: 'every-walk',
      name: 'Try every walk of each visitor',
      time: 'O(n² · q)', space: 'O(n)',
      growth: false,
      cost: 'For q visitors. One of them with n stalls has n · (n + 1) / 2 walks. Each walk grows by one stall at a time, with one look into a set of known kinds.',
      idea: [
        'Begin at each stall of the visit and walk on to the last one. A set holds the kinds that were tasted on this walk.',
        'A new kind adds its points, a known one changes nothing. After each stall compare the sum with the best one, because every walk may end there.',
      ],
      right: 'Every walk inside the visit has one beginning and one end, and both loops together meet each pair once. The set is empty at each beginning, so it only knows what was tasted on this walk.',
      use: 'For a few hundred stalls, and to check the other two.',
      views: { points: POINTS, sums: { type: 'row', label: 'sum of the walk that ends here' } },
      *steps({ points, visits }) {
        const answer = [], n = points.length
        for (const [first, last] of visits) {
          let best = -Infinity
          for (let a = first; a <= last; a++) {
            const sums = walk(points, a, last), top = Math.max(...sums), better = top > best
            best = Math.max(best, top)
            yield {
              at: ['from', 'taste', 'best'], say: `Visit ${first} to ${last}, from stall ${a} on: ${sums.map(num).join(', ')}. ${better ? `The best is ${num(best)} now.` : `Nothing better than ${num(best)}.`}`, vars: { a, best: num(best) },
              points: { cells: points, span: { visit: [first, last] }, tone: { now: [a], gone: range(a + 1, last + 1).filter((b) => points.slice(a, b).includes(points[b])) } },
              sums: { cells: [...Array(a).fill(null), ...sums.map(num), ...Array(n - 1 - last).fill(null)], tone: { good: better ? [a + sums.indexOf(top)] : [] } },
            }
          }
          answer.push(best)
        }
        yield { at: 'end', say: `One sum for each visitor: ${answer.map(num).join(', ')}.`, vars: {}, points: { cells: points }, sums: { cells: Array(n).fill(null) } }
        return answer
      },
      code: {
        python: `
def best_walks(points, visits):
    answer = []
    for first, last in visits:
        best = points[first]
        for a in range(first, last + 1):
            known, total = set(), 0             #@ from
            for b in range(a, last + 1):
                if points[b] not in known:      #@ taste
                    known.add(points[b])        #@ taste
                    total += points[b]          #@ taste
                best = max(best, total)         #@ best
        answer.append(best)
    return answer                               #@ end
`,
        js: `
function bestWalks(points, visits) {
  return visits.map(([first, last]) => {
    let best = points[first];
    for (let a = first; a <= last; a++) {
      const known = new Set();                  //@ from
      let sum = 0;                              //@ from
      for (let b = a; b <= last; b++) {
        if (!known.has(points[b])) {            //@ taste
          known.add(points[b]);                 //@ taste
          sum += points[b];                     //@ taste
        }
        best = Math.max(best, sum);             //@ best
      }
    }
    return best;                                //@ end
  });
}
`,
        java: `
import java.util.HashSet;
import java.util.Set;

class Solution {
  static long[] bestWalks(int[] points, int[][] visits) {
    long[] answer = new long[visits.length];
    for (int k = 0; k < visits.length; k++) {
      int first = visits[k][0], last = visits[k][1];
      long best = points[first];
      for (int a = first; a <= last; a++) {
        Set<Integer> known = new HashSet<>();   //@ from
        long sum = 0;                           //@ from
        for (int b = a; b <= last; b++) {
          if (known.add(points[b])) {           //@ taste
            sum += points[b];                   //@ taste
          }
          best = Math.max(best, sum);           //@ best
        }
      }
      answer[k] = best;
    }
    return answer;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<long long> bestWalks(const vector<int>& points, const vector<vector<int>>& visits) {
  vector<long long> answer;
  for (const vector<int>& visit : visits) {
    int first = visit[0], last = visit[1];
    long long best = points[first];
    for (int a = first; a <= last; a++) {
      unordered_set<int> known;                 //@ from
      long long sum = 0;                        //@ from
      for (int b = a; b <= last; b++) {
        if (known.insert(points[b]).second) {   //@ taste
          sum += points[b];                     //@ taste
        }
        best = max(best, sum);                  //@ best
      }
    }
    answer.push_back(best);
  }
  return answer;                                //@ end
}
`,
      },
    },
    {
      id: 'sum-for-each-beginning',
      name: 'A sum for each beginning, all at once',
      time: 'O(n · (n + q))', space: 'O(n + q)',
      growth: false,
      cost: 'For q visitors. Each stall changes up to n sums, and each visitor looks through up to n best values. With 100,000 of both that is 5 and 10 billion steps.',
      idea: [
        'Visitors repeat each other’s walks. So go past the stalls once for all of them and keep two numbers for each beginning a: `now[a]`, the sum of the walk from a to the current stall, and `best[a]`, the largest value `now[a]` ever had.',
        'Stall r wins points for a walk only if the same cheese was not on it. If it last stood at stall p, these are the walks that begin at p + 1 or later. All others have tasted it.',
        'A visitor is answered when his last stall has been passed: the largest `best[a]` from `first` on.',
      ],
      right: '`best[a]` has seen the sums of all walks from a to any stall up to now. So at stall `last` the largest of them from `first` on covers exactly the walks that lie in the visit. Beginnings behind `last` do not exist yet.',
      use: 'Up to a few thousand stalls. It is short, and the step to the tree is small from here.',
      views: { points: POINTS, sums: { type: 'grid', look: 'table', label: 'for each beginning: sum now, best ever' } },
      *steps({ points, visits }) {
        const n = points.length, now = Array(n).fill(null), best = Array(n).fill(null), answer = Array(visits.length).fill(0)
        const draw = (at, say, vars, cells, tone = {}, span = {}) => ({ at, say, vars, points: { cells: points, tone: cells, span }, sums: { rows: [now, best].map((list) => list.map((x) => (x === null ? null : num(x)))), top: range(0, n).map(String), left: ['now', 'best'], tone } })
        for (let r = 0; r < n; r++) {
          const p = copyBefore(points, r), v = points[r], risen = []
          for (let a = p + 1; a <= r; a++) {
            now[a] = (now[a] ?? 0) + v
            if (best[a] === null || now[a] > best[a]) { best[a] = now[a]; risen.push(a) }
          }
          yield draw(['copy', 'win'], `Stall ${r} has ${num(v)}. ${p < 0 ? (r === 0 ? 'The first walk begins here.' : `This cheese is new, so all walks up to here get it.`) : `The same cheese stood at stall ${p}. ${p + 1 === r ? `Only the walk that begins at ${r} gets it.` : `Only walks that begin at ${p + 1} to ${r} get it.`}`}${risen.length ? '' : ' No best value rises.'}`, { r }, { now: [r], ...(p >= 0 ? { kept: [p] } : {}) }, { now: range(p + 1, r + 1).map((a) => [0, a]), good: risen.map((a) => [1, a]) })
          for (const [k, [first, last]] of visits.entries()) {
            if (last !== r) continue
            answer[k] = Math.max(...best.slice(first, r + 1))
            yield draw('ask', `The visit ${first} to ${last} ends here. The largest best value from beginning ${first} on is ${num(answer[k])}.`, { r, first }, {}, { pair: range(first, r + 1).filter((a) => best[a] !== answer[k]).map((a) => [1, a]), good: range(first, r + 1).filter((a) => best[a] === answer[k]).map((a) => [1, a]) }, { visit: [first, last] })
          }
        }
        yield draw('end', `One walk past the stalls for all visitors: ${answer.map(num).join(', ')}.`, {}, {})
        return answer
      },
      code: {
        python: `
def best_walks(points, visits):
    n = len(points)
    asked = [[] for _ in points]
    for k, (first, last) in enumerate(visits):
        asked[last].append(k)
    now, best = [0] * n, [float('-inf')] * n
    answer, seen = [0] * len(visits), {}
    for r, v in enumerate(points):
        start = seen.get(v, -1) + 1                 #@ copy
        seen[v] = r                                 #@ copy
        for a in range(start, r + 1):               #@ win
            now[a] += v                             #@ win
            best[a] = max(best[a], now[a])          #@ win
        for k in asked[r]:
            answer[k] = max(best[visits[k][0]:r + 1])   #@ ask
    return answer                                   #@ end
`,
        js: `
function bestWalks(points, visits) {
  const n = points.length, asked = points.map(() => []);
  visits.forEach(([, last], k) => asked[last].push(k));
  const now = new Array(n).fill(0), best = new Array(n).fill(-Infinity);
  const answer = new Array(visits.length), seen = new Map();
  points.forEach((v, r) => {
    const start = (seen.get(v) ?? -1) + 1;          //@ copy
    seen.set(v, r);                                 //@ copy
    for (let a = start; a <= r; a++) {              //@ win
      now[a] += v;                                  //@ win
      if (now[a] > best[a]) best[a] = now[a];       //@ win
    }
    for (const k of asked[r]) {
      let top = -Infinity;                          //@ ask
      for (let a = visits[k][0]; a <= r; a++) {     //@ ask
        if (best[a] > top) top = best[a];           //@ ask
      }
      answer[k] = top;                              //@ ask
    }
  });
  return answer;                                    //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static long[] bestWalks(int[] points, int[][] visits) {
    int n = points.length;
    List<List<Integer>> asked = new ArrayList<>();
    for (int r = 0; r < n; r++) asked.add(new ArrayList<>());
    for (int k = 0; k < visits.length; k++) asked.get(visits[k][1]).add(k);
    long[] now = new long[n], best = new long[n], answer = new long[visits.length];
    Arrays.fill(best, Long.MIN_VALUE);
    Map<Integer, Integer> seen = new HashMap<>();
    for (int r = 0; r < n; r++) {
      Integer copy = seen.put(points[r], r);              //@ copy
      for (int a = copy == null ? 0 : copy + 1; a <= r; a++) {  //@ win
        now[a] += points[r];                              //@ win
        best[a] = Math.max(best[a], now[a]);              //@ win
      }
      for (int k : asked.get(r)) {
        long top = Long.MIN_VALUE;                        //@ ask
        for (int a = visits[k][0]; a <= r; a++) {         //@ ask
          top = Math.max(top, best[a]);                   //@ ask
        }
        answer[k] = top;                                  //@ ask
      }
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> bestWalks(const vector<int>& points, const vector<vector<int>>& visits) {
  const int n = points.size();
  vector<vector<int>> asked(n);
  for (int k = 0; k < (int)visits.size(); k++) asked[visits[k][1]].push_back(k);
  vector<long long> now(n), best(n, LLONG_MIN), answer(visits.size());
  unordered_map<int, int> next;
  for (int r = 0; r < n; r++) {
    int start = next[points[r]];                          //@ copy
    next[points[r]] = r + 1;                              //@ copy
    for (int a = start; a <= r; a++) {                    //@ win
      now[a] += points[r];                                //@ win
      best[a] = max(best[a], now[a]);                     //@ win
    }
    for (int k : asked[r]) {
      long long top = LLONG_MIN;                          //@ ask
      for (int a = visits[k][0]; a <= r; a++) {           //@ ask
        top = max(top, best[a]);                          //@ ask
      }
      answer[k] = top;                                    //@ ask
    }
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'notes-with-a-high-mark',
      name: 'A tree whose notes keep a high mark',
      time: 'O((n + q) log n)', space: 'O(n + q)',
      growth: false,
      cost: 'For q visitors. A stall hands down at most 17 notes and climbs 17 levels for 100,000 stalls. A visitor only climbs.',
      idea: [
        'The table changes in one way only: a range of beginnings wins v. And every visitor wants the same of it: the largest `best` of a range. So build a segment tree over the beginnings. Each part keeps `now`, its largest sum at the moment, and `best`, the largest it ever had.',
        'If a change covers a whole part, write a note there for the parts below, and hand it down only when one of them is needed. One number is not enough for it. After +6 and −9 the parts below have to learn that they stood 6 higher in between. So a note has two: `add`, everything that came together, and `high`, the highest level on the way.',
        'Each range ends at the newest beginning. So only parts that are full already are used, and one climb from the first beginning of the range meets all of them.',
      ],
      right: 'A part that gets a note at the level `now` stood at `now + high` at its best moment since then, so `best` becomes the larger of both. For two notes one after the other, the second begins at the level `add` of the first, which gives `add + high` for its highest point. Nothing else about the past is ever asked. Before a part inside is changed, all notes above it are handed down, so older changes never arrive after newer ones.',
      use: 'Whenever a question reaches back in time: the best value ever, over a range that keeps changing.',
      views: { points: POINTS, parts: { type: 'intervals', label: 'best ever of the beginnings, * has a note' }, facts: { type: 'grid', label: 'parts of this step' } },
      *steps({ points, visits }) {
        const n = points.length, low = -Infinity, answer = Array(visits.length).fill(0)
        let size = 1, height = 0
        while (size <= n) { size *= 2; height++ }
        const now = Array(2 * size).fill(0), best = Array(2 * size).fill(low), add = Array(2 * size).fill(0), high = Array(2 * size).fill(low)
        const levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i), end = (i) => start(i) + wide(i) - 1, all = range(1, 2 * size)
        const change = (i, more, top) => { best[i] = Math.max(best[i], now[i] + top); now[i] += more; high[i] = Math.max(high[i], add[i] + top); add[i] += more }
        const join = (i) => { now[i] = Math.max(now[2 * i], now[2 * i + 1]); best[i] = Math.max(best[2 * i], best[2 * i + 1]) }
        const text = (x) => (x === low ? '' : num(x)), noted = (i) => i < size && high[i] > low, name = (i) => between(start(i), end(i))
        let newest = -1
        const draw = (at, say, vars, cells, tone, rows, span = {}) => ({
          at, say, vars, points: { cells: points, tone: cells, span },
          parts: { bars: all.map((i) => [start(i), end(i) + 1, end(i) <= newest ? `${text(best[i])}${noted(i) ? '*' : ''}` : '']), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: all.filter((i) => start(i) >= n) }).map(([t, list]) => [t, list.map((i) => i - 1)])) },
          facts: { rows: rows.map((i) => [num(now[i]), text(best[i]), noted(i) ? num(add[i]) : '', noted(i) ? num(high[i]) : '']), left: rows.map(name), top: ['now', 'best', 'add', 'high'] },
        })
        for (let r = 0; r < n; r++) {
          newest = r
          const v = points[r], p = copyBefore(points, r), leaf = size + p + 1, cells = { now: [r], ...(p >= 0 ? { kept: [p] } : {}) }, grown = []
          for (let i = size + r; i % 2; ) { i >>= 1; join(i); grown.push(i) }
          if (grown.length) yield draw('full', `Beginning ${r} is new. With it ${grown.length === 1 ? 'the part' : 'the parts'} ${grown.map(name).join(' and ')} ${grown.length === 1 ? 'is' : 'are'} full and can be used from now on.`, { r }, { now: [r] }, { now: grown }, grown)
          const given = range(1, height + 1).map((s) => leaf >> (height + 1 - s)).filter((i) => i && high[i] > low), old = given.map((i) => `${num(add[i])} in all, ${num(high[i])} at the highest`)
          for (let s = height; s > 0; s--) {
            const i = leaf >> s
            if (high[i] === low) continue
            change(2 * i, add[i], high[i])
            change(2 * i + 1, add[i], high[i])
            add[i] = 0
            high[i] = low
          }
          if (given.length) yield draw('down', `Stall ${r} will change beginning ${p + 1}, and part ${name(given[0])} above it has a note: ${old[0]}. Hand it down to both halves${given.length > 1 ? ', and so on' : ''}.`, { r }, cells, { pair: given, now: given.flatMap((i) => [2 * i, 2 * i + 1]) }, [...new Set([...given, ...given.flatMap((i) => [2 * i, 2 * i + 1])])].slice(0, 5))
          const taken = [leaf], climbed = []
          change(leaf, v, v)
          for (let i = leaf, stop = size + r + 1; i >> 1 < stop >> 1; ) {
            if (i % 2 === 0) { change(i + 1, v, v); taken.push(i + 1) }
            if (stop % 2) { change(stop - 1, v, v); taken.push(stop - 1) }
            i >>= 1
            stop >>= 1
            join(i)
            climbed.push(i)
          }
          yield draw(['copy', 'change', 'climb'], `Stall ${r} has ${num(v)}. ${p < 0 ? (r ? `The cheese is new: beginnings 0 to ${r} win it.` : 'The first beginning wins it.') : `This cheese stood at stall ${p}, so ${p + 1 === r ? `only beginning ${r} wins it` : `only beginnings ${p + 1} to ${r} win it`}.`} ${taken.length === 1 ? 'One part is' : `${taken.length} parts are`} changed${climbed.length ? `, then ${climbed.map(name).join(' and ')} joined again` : ''}.`, { r, v: num(v) }, cells, { now: taken, pair: climbed }, [...taken, ...climbed])
          for (const [k, [first, last]] of visits.entries()) {
            if (last !== r) continue
            let i = size + first, stop = size + r + 1, top = best[i], most = now[i]
            const notes = []
            const used = [i]
            while (i >> 1 < stop >> 1) {
              if (i % 2 === 0) { top = Math.max(top, best[i + 1]); most = Math.max(most, now[i + 1]); used.push(i + 1) }
              if (stop % 2) { top = Math.max(top, best[stop - 1]); used.push(stop - 1) }
              i >>= 1
              stop >>= 1
              if (high[i] > low) notes.push(i)
              top = Math.max(top, most + high[i])
              most += add[i]
            }
            answer[k] = top
            yield draw(['ask', 'reach'], `The visit ${first} to ${last} ends here. ${used.length === 1 ? `Part ${name(used[0])} holds its beginnings` : `The parts ${used.map(name).join(', ')} hold its beginnings`}.${notes.length ? ` The note of part ${notes.map(name).join(' and ')} counts too, without being handed down.` : ''} The best ever is ${num(top)}.`, { first, last, top: num(top) }, {}, { good: used, pair: notes }, [...used, ...notes], { visit: [first, last] })
          }
        }
        yield draw('end', `In the order of the visits: ${answer.map(num).join(', ')}.`, {}, {}, {}, [])
        return answer
      },
      code: {
        python: `
def best_walks(points, visits):
    low, size, height = -10**18, 1, 0
    while size <= len(points):
        size, height = 2 * size, height + 1
    now, best = [0] * (2 * size), [low] * (2 * size)
    add, high = [0] * (2 * size), [low] * (2 * size)

    def change(i, more, top):
        best[i] = max(best[i], now[i] + top)
        now[i] += more
        high[i] = max(high[i], add[i] + top)
        add[i] += more

    def join(i):
        now[i] = max(now[2 * i], now[2 * i + 1])
        best[i] = max(best[2 * i], best[2 * i + 1])

    asked = [[] for _ in points]
    for k, (first, last) in enumerate(visits):
        asked[last].append(k)
    answer, seen = [0] * len(visits), {}
    for r, v in enumerate(points):
        i = size + r                               #@ full
        while i % 2:                               #@ full
            i //= 2                                #@ full
            join(i)                                #@ full
        leaf = size + seen.get(v, -1) + 1          #@ copy
        seen[v] = r                                #@ copy
        for s in range(height, 0, -1):             #@ down
            i = leaf >> s                          #@ down
            if high[i] > low:                      #@ down
                change(2 * i, add[i], high[i])     #@ down
                change(2 * i + 1, add[i], high[i])  #@ down
                add[i], high[i] = 0, low           #@ down
        i, end = leaf, size + r + 1                #@ change
        change(i, v, v)                            #@ change
        while i // 2 < end // 2:                   #@ climb
            if i % 2 == 0:                         #@ climb
                change(i + 1, v, v)                #@ climb
            if end % 2:                            #@ climb
                change(end - 1, v, v)              #@ climb
            i, end = i // 2, end // 2              #@ climb
            join(i)                                #@ climb
        for k in asked[r]:
            i, end = size + visits[k][0], size + r + 1   #@ ask
            top, most = best[i], now[i]            #@ ask
            while i // 2 < end // 2:               #@ reach
                if i % 2 == 0:                     #@ reach
                    top, most = max(top, best[i + 1]), max(most, now[i + 1])   #@ reach
                if end % 2:                        #@ reach
                    top = max(top, best[end - 1])  #@ reach
                i, end = i // 2, end // 2          #@ reach
                top = max(top, most + high[i])     #@ reach
                most += add[i]                     #@ reach
            answer[k] = top                        #@ reach
    return answer                                  #@ end
`,
        js: `
function bestWalks(points, visits) {
  let size = 1, height = 0;
  for (; size <= points.length; size *= 2) height++;
  const list = (x) => new Array(2 * size).fill(x);
  const now = list(0), best = list(-Infinity), add = list(0), high = list(-Infinity);
  const change = (i, more, top) => {
    best[i] = Math.max(best[i], now[i] + top);
    now[i] += more;
    high[i] = Math.max(high[i], add[i] + top);
    add[i] += more;
  };
  const join = (i) => {
    now[i] = Math.max(now[2 * i], now[2 * i + 1]);
    best[i] = Math.max(best[2 * i], best[2 * i + 1]);
  };

  const asked = points.map(() => []), seen = new Map();
  visits.forEach(([, last], k) => asked[last].push(k));
  const answer = new Array(visits.length);
  points.forEach((v, r) => {
    for (let i = size + r; i & 1; ) join((i >>= 1));       //@ full
    const leaf = size + (seen.get(v) ?? -1) + 1;           //@ copy
    seen.set(v, r);                                        //@ copy
    for (let s = height; s > 0; s--) {                     //@ down
      const i = leaf >> s;                                 //@ down
      if (high[i] === -Infinity) continue;                 //@ down
      change(2 * i, add[i], high[i]);                      //@ down
      change(2 * i + 1, add[i], high[i]);                  //@ down
      add[i] = 0;                                          //@ down
      high[i] = -Infinity;                                 //@ down
    }
    let i = leaf, end = size + r + 1;                      //@ change
    change(i, v, v);                                       //@ change
    while (i >> 1 < end >> 1) {                            //@ climb
      if (!(i & 1)) change(i + 1, v, v);                   //@ climb
      if (end & 1) change(end - 1, v, v);                  //@ climb
      i >>= 1;                                             //@ climb
      end >>= 1;                                           //@ climb
      join(i);                                             //@ climb
    }
    for (const k of asked[r]) {
      i = size + visits[k][0];                             //@ ask
      end = size + r + 1;                                  //@ ask
      let top = best[i], most = now[i];                    //@ ask
      while (i >> 1 < end >> 1) {                          //@ reach
        if (!(i & 1)) {                                    //@ reach
          top = Math.max(top, best[i + 1]);                //@ reach
          most = Math.max(most, now[i + 1]);               //@ reach
        }
        if (end & 1) top = Math.max(top, best[end - 1]);   //@ reach
        i >>= 1;                                           //@ reach
        end >>= 1;                                         //@ reach
        top = Math.max(top, most + high[i]);               //@ reach
        most += add[i];                                    //@ reach
      }
      answer[k] = top;                                     //@ reach
    }
  });
  return answer;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long LOW = Long.MIN_VALUE / 4;
  static long[] now, best, add, high;

  static void change(int i, long more, long top) {
    best[i] = Math.max(best[i], now[i] + top);
    now[i] += more;
    high[i] = Math.max(high[i], add[i] + top);
    add[i] += more;
  }

  static void join(int i) {
    now[i] = Math.max(now[2 * i], now[2 * i + 1]);
    best[i] = Math.max(best[2 * i], best[2 * i + 1]);
  }

  static long[] bestWalks(int[] points, int[][] visits) {
    int n = points.length, size = 1, height = 0;
    for (; size <= n; size *= 2) height++;
    now = new long[2 * size];
    add = new long[2 * size];
    best = new long[2 * size];
    high = new long[2 * size];
    Arrays.fill(best, LOW);
    Arrays.fill(high, LOW);
    int[] newest = new int[n], older = new int[visits.length];
    Arrays.fill(newest, -1);
    for (int k = 0; k < visits.length; k++) {
      older[k] = newest[visits[k][1]];
      newest[visits[k][1]] = k;
    }
    long[] answer = new long[visits.length];
    Map<Integer, Integer> seen = new HashMap<>();
    for (int r = 0; r < n; r++) {
      for (int i = size + r; i % 2 == 1; ) join(i /= 2);     //@ full
      Integer copy = seen.put(points[r], r);                 //@ copy
      int leaf = size + (copy == null ? 0 : copy + 1);       //@ copy
      for (int s = height; s > 0; s--) {                     //@ down
        int i = leaf >> s;                                   //@ down
        if (high[i] == LOW) continue;                        //@ down
        change(2 * i, add[i], high[i]);                      //@ down
        change(2 * i + 1, add[i], high[i]);                  //@ down
        add[i] = 0;                                          //@ down
        high[i] = LOW;                                       //@ down
      }
      change(leaf, points[r], points[r]);                    //@ change
      for (int i = leaf, end = size + r + 1; i / 2 < end / 2; ) {  //@ climb
        if (i % 2 == 0) change(i + 1, points[r], points[r]);  //@ climb
        if (end % 2 == 1) change(end - 1, points[r], points[r]);  //@ climb
        end /= 2;                                            //@ climb
        join(i /= 2);                                        //@ climb
      }
      for (int k = newest[r]; k >= 0; k = older[k]) {
        int i = size + visits[k][0], end = size + r + 1;     //@ ask
        long top = best[i], most = now[i];                   //@ ask
        while (i / 2 < end / 2) {                            //@ reach
          if (i % 2 == 0) {                                  //@ reach
            top = Math.max(top, best[i + 1]);                //@ reach
            most = Math.max(most, now[i + 1]);               //@ reach
          }
          if (end % 2 == 1) top = Math.max(top, best[end - 1]);  //@ reach
          i /= 2;                                            //@ reach
          end /= 2;                                          //@ reach
          top = Math.max(top, most + high[i]);               //@ reach
          most += add[i];                                    //@ reach
        }
        answer[k] = top;                                     //@ reach
      }
    }
    return answer;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <unordered_map>
#include <vector>
using namespace std;

const long long LOW = LLONG_MIN / 4;
struct Part {
  long long now = 0, best = LOW, add = 0, high = LOW;
  void change(long long more, long long top) {
    best = max(best, now + top);
    now += more;
    high = max(high, add + top);
    add += more;
  }
};

vector<long long> bestWalks(const vector<int>& points, const vector<vector<int>>& visits) {
  int n = points.size(), size = 1, height = 0;
  for (; size <= n; size *= 2) height++;
  vector<Part> tree(2 * size);
  auto join = [&](int i) {
    tree[i].now = max(tree[2 * i].now, tree[2 * i + 1].now);
    tree[i].best = max(tree[2 * i].best, tree[2 * i + 1].best);
  };
  vector<vector<int>> asked(n);
  for (int k = 0; k < (int)visits.size(); k++) asked[visits[k][1]].push_back(k);
  vector<long long> answer(visits.size());
  unordered_map<int, int> next;
  for (int r = 0; r < n; r++) {
    for (int i = size + r; i % 2; ) join(i /= 2);            //@ full
    int v = points[r], leaf = size + next[v];                //@ copy
    next[v] = r + 1;                                         //@ copy
    for (int s = height; s > 0; s--) {                       //@ down
      Part& up = tree[leaf >> s];                            //@ down
      if (up.high == LOW) continue;                          //@ down
      tree[2 * (leaf >> s)].change(up.add, up.high);         //@ down
      tree[2 * (leaf >> s) + 1].change(up.add, up.high);     //@ down
      up.add = 0;                                            //@ down
      up.high = LOW;                                         //@ down
    }
    tree[leaf].change(v, v);                                 //@ change
    for (int i = leaf, end = size + r + 1; i / 2 < end / 2; ) {  //@ climb
      if (i % 2 == 0) tree[i + 1].change(v, v);              //@ climb
      if (end % 2) tree[end - 1].change(v, v);               //@ climb
      end /= 2;                                              //@ climb
      join(i /= 2);                                          //@ climb
    }
    for (int k : asked[r]) {
      int i = size + visits[k][0], end = size + r + 1;       //@ ask
      long long top = tree[i].best, most = tree[i].now;      //@ ask
      while (i / 2 < end / 2) {                              //@ reach
        if (i % 2 == 0) {                                    //@ reach
          top = max(top, tree[i + 1].best);                  //@ reach
          most = max(most, tree[i + 1].now);                 //@ reach
        }
        if (end % 2) top = max(top, tree[end - 1].best);     //@ reach
        i /= 2;                                              //@ reach
        end /= 2;                                            //@ reach
        top = max(top, most + tree[i].high);                 //@ reach
        most += tree[i].add;                                 //@ reach
      }
      answer[k] = top;                                       //@ reach
    }
  }
  return answer;                                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts a cheese every time',
      js: `
function bestWalks(points, visits) {
  return visits.map(([first, last]) => {
    let here = points[first], best = here;
    for (let b = first + 1; b <= last; b++) {
      here = Math.max(here, 0) + points[b];
      best = Math.max(best, here);
    }
    return best;
  });
}
`,
    },
    {
      name: 'Ends a walk at a known cheese',
      js: `
function bestWalks(points, visits) {
  return visits.map(([first, last]) => {
    let best = -Infinity;
    for (let a = first; a <= last; a++) {
      const known = new Set();
      let sum = 0;
      for (let b = a; b <= last && !known.has(points[b]); b++) {
        known.add(points[b]);
        sum += points[b];
        best = Math.max(best, sum);
      }
    }
    return best;
  });
}
`,
    },
    {
      name: 'Lets a visitor taste nothing',
      js: `
function bestWalks(points, visits) {
  return visits.map(([first, last]) => {
    let best = 0;
    for (let a = first; a <= last; a++) {
      const known = new Set();
      let sum = 0;
      for (let b = a; b <= last; b++) {
        if (!known.has(points[b])) sum += points[b];
        known.add(points[b]);
        best = Math.max(best, sum);
      }
    }
    return best;
  });
}
`,
    },
    {
      name: 'Walks on to the last stall of the visit',
      js: `
function bestWalks(points, visits) {
  return visits.map(([first, last]) => {
    const known = new Set();
    let sum = 0, best = -Infinity;
    for (let a = last; a >= first; a--) {
      if (!known.has(points[a])) sum += points[a];
      known.add(points[a]);
      best = Math.max(best, sum);
    }
    return best;
  });
}
`,
    },
    {
      name: 'Remembers the first copy, not the last',
      js: `
function bestWalks(points, visits) {
  const now = points.map(() => 0), best = points.map(() => -Infinity);
  const answer = [], seen = new Map();
  points.forEach((v, r) => {
    for (let a = (seen.get(v) ?? -1) + 1; a <= r; a++) {
      now[a] += v;
      best[a] = Math.max(best[a], now[a]);
    }
    if (!seen.has(v)) seen.set(v, r);
    visits.forEach(([first, last], k) => {
      if (last === r) answer[k] = Math.max(...best.slice(first, r + 1));
    });
  });
  return answer;
}
`,
    },
    {
      name: 'Strikes out all repeats beforehand',
      js: `
function bestWalks(points, visits) {
  const fresh = points.map((v, i) => (points.indexOf(v) === i ? v : 0));
  return visits.map(([first, last]) => {
    let here = fresh[first], best = here;
    for (let b = first + 1; b <= last; b++) {
      here = Math.max(here, 0) + fresh[b];
      best = Math.max(best, here);
    }
    return best;
  });
}
`,
    },
    {
      name: 'Keeps only the sum of its notes',
      js: `
function bestWalks(points, visits) {
  const now = points.map(() => 0), best = points.map(() => -Infinity);
  const answer = [], seen = new Map();
  points.forEach((v, r) => {
    for (let a = (seen.get(v) ?? -1) + 1; a <= r; a++) now[a] += v;
    seen.set(v, r);
    if (!visits.some(([, last]) => last === r)) return;
    for (let a = 0; a <= r; a++) best[a] = Math.max(best[a], now[a]);
    visits.forEach(([first, last], k) => {
      if (last === r) answer[k] = Math.max(...best.slice(first, r + 1));
    });
  });
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'A note that forgets its high mark', text: 'If a part gets +6 and then −9, a note that only says −3 hides the best moment. Everything below it will look as if it never stood higher. Keep the highest level on the way beside the sum.', wrong: 'Keeps only the sum of its notes', shows: { points: [6, -9], visits: [[0, 1]] } },
    { title: 'Asking for the sums of this moment', text: 'The sums now belong to walks that end at the newest stall. A visitor may stop earlier, so the largest value ever counts.', wrong: 'Walks on to the last stall of the visit', shows: { points: [2, -1], visits: [[0, 1]] } },
    { title: 'Stopping at a known cheese', text: 'In a window without repeats the walk would end there. Here it goes on, the stall just gives nothing.', wrong: 'Ends a walk at a known cheese', shows: { points: [1, 2, 2, 3], visits: [[0, 3]] } },
    { title: 'Deciding once for all what a repeat is', text: 'The second copy of a cheese is new for everybody who began behind the first one. Therefore a stall changes the sums of a whole range of beginnings.', wrong: 'Strikes out all repeats beforehand', shows: { points: [3, 3], visits: [[1, 1]] } },
  ],
  questions: [
    { q: 'Why not join the best stretches of two halves, as without repeats?', a: 'There a part needs its sum, its best front, its best back and its best stretch. With repeats the sum of two parts is not the sum of both, because they can share kinds. Which ones they share does not fit into a few numbers.' },
    { q: 'Why are the visitors sorted by their last stall?', a: 'After stall r the tree knows all walks that end at r or before. That is just what a visitor with `last = r` may use. One stall later it would know too much.' },
    { q: 'What is the order of two notes?', a: 'The older one comes first. If a part has a note (`add`, `high`) and a new one (`more`, `top`) arrives, the new one starts at the level `add`. So the highest point is the larger of `high` and `add + top`. Swapping them gives a wrong peak.' },
    { q: 'Why does a visitor not have to hand notes down?', a: 'Reading changes nothing. On the climb the code carries the largest `now` of the parts it has used and adds the notes above to it. That gives the same numbers as handing down, with half the work.' },
  ],
  related: ['best-stretch-inside-a-range', 'different-values-in-a-range', 'add-to-a-range-ask-for-a-range', 'longest-stretch-without-repeats'],
}
