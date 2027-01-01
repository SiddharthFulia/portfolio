export default {
  rank: 4,
  title: 'Merge overlapping intervals',
  known: ['union of intervals'],
  also: ['combine time ranges'],
  level: 'medium',
  sections: ['sorting'],
  tags: ['intervals', 'sorting', 'greedy', 'sweep line'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'Turn a pile of overlapping time ranges into the few separate ranges that cover the same time.',

  task: [
    'Many people enter their bookings for one room into a list, in any order, and some of them overlap. When is the room in use?',
    'You get the bookings as a list of `intervals`. Each is a pair `[from, to]` with `from ≤ to`, and both ends belong to it.',
    'Join all intervals that overlap or touch, so that no two of the result have a point in common, and together they cover exactly the same points as before. Return them ordered by where they begin. 2 to 5 and 5 to 8 touch and become one. 1 to 4 and 5 to 8 stay two, because nothing covers the time between 4 and 5.',
  ],
  call: {
    name: 'mergeIntervals',
    takes: { intervals: { type: 'int[][]', label: 'Intervals', min: 0, max: 1000000, least: 1, upTo: 20000, most: 8 } },
    gives: 'int[][]',
    valid({ intervals }) {
      const odd = intervals.find((x) => x.length !== 2 || x[0] > x[1])
      if (odd) return `[${odd.join(', ')}] is no interval. Write two numbers, the smaller one first.`
    },
  },
  examples: [
    { in: { intervals: [[9, 13], [1, 4], [18, 20], [3, 7], [12, 15]] }, out: [[1, 7], [9, 15], [18, 20]], why: '1 to 4 and 3 to 7 share the stretch from 3 to 4. 9 to 13 and 12 to 15 overlap too. 18 to 20 stands alone.' },
    { in: { intervals: [[2, 5], [5, 8]] }, out: [[2, 8]], why: 'Both contain the point 5. Touching is enough.' },
    { in: { intervals: [[1, 12], [3, 5], [6, 8]] }, out: [[1, 12]], why: 'The two short ones lie inside the long one and add nothing.' },
  ],
  limits: [
    { is: '1 to 20,000 intervals', so: 'Comparing each with each is about 200 million steps. Sorting them takes about 300,000.' },
    { is: 'Each end between 0 and 1,000,000', so: 'Whole numbers, and small enough for any type.' },
  ],
  hints: [
    'Draw the intervals on a line. In which order would you look at them if you could choose?',
    'Sorted by where they begin, what do you have to know about everything you have already seen?',
    'Only the end of the last joined interval. If the next one begins behind it, that one is finished for good.',
  ],
  asks: {
    views: { given: { type: 'intervals', label: 'given' }, result: { type: 'intervals', label: 'wanted' } },
    *steps({ intervals }) {
      const wanted = [[1, 7], [9, 15], [18, 20]], draw = (say, tone, n) => ({ say, given: { bars: intervals, tone }, result: { bars: wanted.slice(0, n), row: [0, 0, 0].slice(0, n), tone: { good: n ? [n - 1] : [] } } })
      yield draw('Five bookings of a room, in any order. Each covers everything from its beginning to its end.', {}, 0)
      yield draw('1 to 4 and 3 to 7 overlap: both contain 3 and 4.', { pair: [1, 3] }, 0)
      yield draw('Together they cover 1 to 7. The room is in use all that time, so one interval is enough.', { good: [1, 3] }, 1)
      yield draw('9 to 13 does not join them. Between 7 and 9 there is a gap that nothing covers.', { bad: [0], gone: [1, 3] }, 1)
      yield draw('With 12 to 15 it does overlap. That makes 9 to 15.', { good: [0, 4], gone: [1, 3] }, 2)
      yield { say: 'Careful, in another list: 3 to 5 lies inside 1 to 12. Together they make 1 to 12. The short one must not pull the end back.', given: { bars: [[1, 12], [3, 5]], tone: { pair: [0, 1] } }, result: { bars: [[1, 12]], row: [0], tone: { good: [0] } } }
      yield draw('Back to the five. 18 to 20 meets nobody and stays. Asked for are these three, ordered by their beginnings.', { good: [2], gone: [0, 1, 3, 4] }, 3)
    },
  },
  cases: [
    { name: 'One interval', in: { intervals: [[4, 9]] } },
    { name: 'All the same', in: { intervals: [[2, 6], [2, 6], [2, 6]] } },
    { name: 'Touching in a row', in: { intervals: [[6, 9], [0, 3], [3, 6]] } },
    { name: 'Single points', in: { intervals: [[5, 5], [7, 7], [5, 5]] } },
    { name: 'The first covers all', in: { intervals: [[0, 1000000], [3, 5], [999999, 1000000]] } },
    { name: 'None overlap', in: { intervals: [[30, 31], [20, 21], [10, 11]] } },
  ],
  large: [1000, 20000],
  random: (r, n = r.int(1, 8)) => ({ intervals: r.list(n, () => { const a = r.int(0, n > 8 ? 9 * n : 34); return [a, a + r.int(0, 9)] }) }),
  worst: (n) => ({ intervals: Array.from({ length: n }, (_, i) => [((i * 7919) % n) * 3, ((i * 7919) % n) * 3 + 1]) }),

  approaches: [
    {
      id: 'join-pairs',
      name: 'Join pairs until none is left',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each interval is compared with all kept ones. In the worst case none of them overlap and all pairs are looked at.',
      idea: [
        'Keep a list of separate intervals. For each new interval, look at every kept one. If the two have a point in common, take the kept one out and let the new one grow over it.',
        'When all kept ones are checked, put the grown interval into the list. In the end sort the list by its beginnings.',
        'The more bookings stand apart, the longer the kept list gets, and each new one is compared with all of it. For 20,000 bookings that is up to 200 million comparisons.',
      ],
      right: 'The kept intervals never overlap each other. A new one swallows exactly those that it touches. The grown interval is made only of the new one and the kept ones it swallowed. A kept one that was passed touches none of these: the new one was compared with it, and the kept ones are all separate.',
      use: 'When intervals arrive one by one and there are few of them.',
      views: { all: { type: 'intervals', label: 'given' }, kept: { type: 'intervals', label: 'kept so far' } },
      *steps({ intervals }) {
        const low = Math.min(...intervals.flat()), high = Math.max(...intervals.flat())
        let kept = [], looks = 0
        const each = []
        const draw = (at, say, i, [a, b] = [], tone = {}) => ({
          at, say, vars: a === undefined ? {} : { from: a, to: b },
          all: { bars: intervals, tone: i === undefined ? {} : { now: [i], gone: intervals.map((_, k) => k).filter((k) => k < i) } },
          kept: { bars: kept.length ? kept : [], row: kept.map(() => 0), tone, at: a === undefined ? {} : { from: a, to: b } },
        })
        yield draw('start', `${intervals.length} intervals between ${low} and ${high}. Nothing is kept yet.`)
        for (let i = 0; i < intervals.length; i++) {
          let [a, b] = intervals[i]
          const touch = kept.map((_, k) => k).filter((k) => kept[k][0] <= b && a <= kept[k][1])
          const seen = kept.length
          looks += seen
          if (seen) each.push(seen)
          if (touch.length) yield draw('take', `${a} to ${b} meets ${touch.map((k) => kept[k].join(' to ')).join(' and ')}.`, i, [a, b], { pair: touch })
          for (const k of touch) { a = Math.min(a, kept[k][0]); b = Math.max(b, kept[k][1]) }
          kept = [...kept.filter((_, k) => !touch.includes(k)), [a, b]]
          yield draw(touch.length ? 'keep' : ['take', 'keep'], touch.length ? `Together they reach from ${a} to ${b}. Keep that instead.` : seen ? `${a} to ${b} meets none of the ${seen > 1 ? `${seen} ` : ''}kept ones. Keep it as well.` : `${a} to ${b} is the first one. Keep it as it is.`, i, [a, b], { good: [kept.length - 1] })
        }
        kept.sort((x, y) => x[0] - y[0])
        yield draw('end', `Sorted by their beginnings: ${kept.length} separate ${kept.length === 1 ? 'interval' : 'intervals'}.${looks > 1 ? ` That took ${each.length < 8 ? `${each.join(' + ')} = ` : ''}${looks} comparisons, because a new one may meet any of the kept ones.` : ''}`, undefined, undefined, { good: kept.map((_, k) => k) })
        return kept
      },
      code: {
        python: `
def merge_intervals(intervals):
    kept = []                                  #@ start
    for a, b in intervals:                     #@ take
        apart = []
        for c, d in kept:                      #@ take
            if c <= b and a <= d:              #@ take
                a, b = min(a, c), max(b, d)
            else:
                apart.append([c, d])
        kept = apart + [[a, b]]                #@ keep
    return sorted(kept)                        #@ end
`,
        js: `
function mergeIntervals(intervals) {
  let kept = [];                                     //@ start
  for (let [a, b] of intervals) {                    //@ take
    const apart = [];
    for (const [c, d] of kept) {                     //@ take
      if (c <= b && a <= d) {                        //@ take
        a = Math.min(a, c);
        b = Math.max(b, d);
      } else {
        apart.push([c, d]);
      }
    }
    kept = [...apart, [a, b]];                       //@ keep
  }
  return kept.sort((x, y) => x[0] - y[0]);           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] mergeIntervals(int[][] intervals) {
    List<int[]> kept = new ArrayList<>();            //@ start
    for (int[] next : intervals) {                   //@ take
      int a = next[0], b = next[1];
      List<int[]> apart = new ArrayList<>();
      for (int[] old : kept) {                       //@ take
        if (old[0] <= b && a <= old[1]) {            //@ take
          a = Math.min(a, old[0]);
          b = Math.max(b, old[1]);
        } else {
          apart.add(old);
        }
      }
      apart.add(new int[] {a, b});                   //@ keep
      kept = apart;                                  //@ keep
    }
    kept.sort((x, y) -> x[0] - y[0]);                //@ end
    return kept.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> mergeIntervals(const vector<vector<int>>& intervals) {
  vector<vector<int>> kept;                          //@ start
  for (const auto& next : intervals) {               //@ take
    int a = next[0], b = next[1];
    vector<vector<int>> apart;
    for (const auto& old : kept) {                   //@ take
      if (old[0] <= b && a <= old[1]) {              //@ take
        a = min(a, old[0]);
        b = max(b, old[1]);
      } else {
        apart.push_back(old);
      }
    }
    apart.push_back({a, b});                         //@ keep
    kept = apart;                                    //@ keep
  }
  sort(kept.begin(), kept.end());                    //@ end
  return kept;
}
`,
      },
    },
    {
      id: 'sort-and-sweep',
      name: 'Sort, then sweep once',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting is the expensive part. The walk afterwards looks at each interval once.',
      idea: [
        'Sort the intervals by where they begin. Now anything that can overlap stands close together.',
        'Walk through them and compare each one only with the last interval of the result. If it begins behind the end of that one, it opens a new interval. If not, the two belong together, and the larger of the two ends counts.',
      ],
      right: 'After sorting, no later interval begins before the current one. So once an interval begins behind the end of the last result, all others do as well, and that result is finished. It never has to be looked at again.',
      use: 'The usual choice. The same sweep also counts gaps, finds free time or the busiest moment.',
      views: { all: { type: 'intervals', label: 'sorted by beginning' }, result: { type: 'intervals', label: 'result' } },
      *steps({ intervals }) {
        const list = [...intervals].sort((x, y) => x[0] - y[0]), result = []
        let closed = false
        const draw = (at, say, i, tone, end, later) => ({
          at, say, vars: end === undefined ? {} : { end },
          all: { bars: list, tone: i === undefined ? {} : { gone: list.map((_, k) => k).filter((k) => k < i), now: [i], ...(later ? { pair: list.map((_, k) => k).filter((k) => k > i) } : {}) }, at: { end: end ?? null } },
          result: { bars: result, row: result.map(() => 0), tone },
        })
        yield draw('sort', 'Sort the bookings by where they begin. From now on each one begins at the same time as the one before it, or later.')
        for (let i = 0; i < list.length; i++) {
          const [a, b] = list[i], last = result[result.length - 1]
          if (!last || a > last[1]) {
            const done = last && last.join(' to '), wait = i + 1 < list.length && !closed && last
            result.push([a, b])
            yield draw('open', !last ? `The first one, ${a} to ${b}, opens the result.` : wait ? `${a} lies behind the end ${last[1]}. All that are still to come begin at ${a} or later, so nobody can reach ${done} any more. That one is finished for good. Open ${a} to ${b}.` : `${a} lies behind the end ${last[1]}, so ${done} is finished. Open ${a} to ${b}.`, i, { now: [result.length - 1] }, b, wait)
            if (last) closed = true
          } else if (b > last[1]) {
            const before = last[1]
            last[1] = b
            yield draw('stretch', `${a} is not behind the end ${before}, so they overlap. Stretch the end to ${b}.`, i, { good: [result.length - 1] }, b)
          } else {
            yield draw('stretch', `${a} to ${b} ${b === last[1] ? `ends at ${b} as well` : `ends before ${last[1]}`}. It is covered already, so the end stays at ${last[1]}.`, i, { kept: [result.length - 1] }, last[1])
          }
        }
        yield draw('end', `One walk was enough, because each booking had to be compared with a single number, the last end. The room is in use for ${result.length} separate ${result.length === 1 ? 'interval' : 'intervals'}.`, undefined, { good: result.map((_, k) => k) })
        return result
      },
      code: {
        python: `
def merge_intervals(intervals):
    result = []
    for a, b in sorted(intervals):               #@ sort
        if not result or a > result[-1][1]:      #@ open
            result.append([a, b])                #@ open
        else:
            result[-1][1] = max(result[-1][1], b)    #@ stretch
    return result                                #@ end
`,
        js: `
function mergeIntervals(intervals) {
  const sorted = [...intervals].sort((x, y) => x[0] - y[0]);   //@ sort
  const result = [];
  for (const [a, b] of sorted) {
    const last = result[result.length - 1];
    if (!last || a > last[1]) {                                //@ open
      result.push([a, b]);                                     //@ open
    } else {
      last[1] = Math.max(last[1], b);                          //@ stretch
    }
  }
  return result;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] mergeIntervals(int[][] intervals) {
    int[][] sorted = intervals.clone();
    Arrays.sort(sorted, (x, y) -> x[0] - y[0]);                //@ sort
    List<int[]> result = new ArrayList<>();
    for (int[] next : sorted) {
      int[] last = result.isEmpty() ? null : result.get(result.size() - 1);
      if (last == null || next[0] > last[1]) {                 //@ open
        result.add(next.clone());                              //@ open
      } else {
        last[1] = Math.max(last[1], next[1]);                  //@ stretch
      }
    }
    return result.toArray(new int[0][]);                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>> intervals) {
  sort(intervals.begin(), intervals.end());                    //@ sort
  vector<vector<int>> result;
  for (const auto& next : intervals) {
    if (result.empty() || next[0] > result.back()[1]) {        //@ open
      result.push_back(next);                                  //@ open
    } else {
      result.back()[1] = max(result.back()[1], next[1]);       //@ stretch
    }
  }
  return result;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Replaces the end instead of stretching it',
      js: `
function mergeIntervals(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]), result = [];
  for (const [start, end] of sorted) {
    const last = result.at(-1);
    if (last && start <= last[1]) last[1] = end;
    else result.push([start, end]);
  }
  return result;
}
`,
    },
    {
      name: 'Does not sort first',
      js: `
function mergeIntervals(intervals) {
  const result = [];
  for (const [start, end] of intervals) {
    const last = result.at(-1);
    if (last && start <= last[1] && end >= last[0]) {
      last[0] = Math.min(last[0], start);
      last[1] = Math.max(last[1], end);
    } else result.push([start, end]);
  }
  return result;
}
`,
    },
    {
      name: 'Keeps touching intervals apart',
      js: `
function mergeIntervals(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]), result = [];
  for (const [start, end] of sorted) {
    const last = result.at(-1);
    if (last && start < last[1]) last[1] = Math.max(last[1], end);
    else result.push([start, end]);
  }
  return result;
}
`,
    },
    {
      name: 'Compares neighbours of the input',
      js: `
function mergeIntervals(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]), result = [];
  sorted.forEach(([start, end], i) => {
    if (i && start <= sorted[i - 1][1]) result.at(-1)[1] = Math.max(result.at(-1)[1], end);
    else result.push([start, end]);
  });
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Replacing the end instead of stretching it', text: 'A short interval inside a long one would shorten the result. Take the larger of the two ends.', wrong: 'Replaces the end instead of stretching it', shows: { intervals: [[1, 9], [2, 4]] } },
    { title: 'Comparing with the neighbour in the list', text: 'Compare with the last interval of the result, not with the one before in the input. With 1 to 12, 3 to 5, 6 to 8 the neighbours 3 to 5 and 6 to 8 do not meet, yet all belong together.' },
    { title: 'Touching ends', text: 'Read the task: here 2 to 5 and 5 to 8 become one. If ends do not count as part of the interval, use `>=` for opening a new one.' },
  ],
  questions: [
    { q: 'Why sort by the beginning and not by the end?', a: 'Sorted by the beginning, an interval that starts behind the current end closes it for good. Sorted by the end, a late one could still begin far to the left and join several finished ones.' },
    { q: 'Can it be done faster than n log n?', a: 'Not in general, because the result comes out sorted. If the ends are small whole numbers, mark beginnings and ends in an array and walk over it once.' },
    { q: 'How do I add one interval to a list that is already merged?', a: 'No sorting is needed. Copy everything that ends before it, join everything it touches, then copy the rest. That is a single walk.' },
  ],
  related: ['pair-with-given-sum', 'longest-increasing-subsequence'],
}
