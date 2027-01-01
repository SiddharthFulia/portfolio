const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const span = ([a, b]) => `${a} to ${b}`

export default {
  rank: 97,
  title: 'Insert a range into a tidy list',

  also: ['insert interval', 'add a range and merge'],
  level: 'easy',
  tags: ['intervals', 'greedy', 'sorting'],
  topics: ['greedy-intervals'],
  about: 'The ranges are sorted and keep apart. Add a new one, join whatever it touches, and leave the list just as tidy.',

  task: [
    'A road has closed stretches. The list `closed` names each as `[from, to]` in kilometres. It is tidy: ordered by position, and no two stretches have a point in common.',
    'Now a stretch `added` is closed as well. Return the new list, tidy again. Whatever has a point in common with the new stretch becomes one with it, even if they only touch at one end. A stretch may be a single point, with `from = to`.',
  ],
  call: {
    name: 'insertRange',
    takes: {
      closed: { type: 'int[][]', label: 'Closed so far', min: 0, max: 1000000, least: 0, upTo: 20000, most: 6 },
      added: { type: 'int[]', label: 'New stretch', min: 0, max: 1000000, least: 2, upTo: 2, most: 2 },
    },
    gives: 'int[][]',
    valid({ closed, added }) {
      const odd = [...closed, added].find((x) => x.length !== 2 || x[0] > x[1])
      if (odd) return `[${odd.join(', ')}] is no stretch. Write two numbers, the smaller one first.`
      const at = closed.findIndex((x, i) => i > 0 && x[0] <= closed[i - 1][1])
      if (at > 0) return `The list is not tidy: [${closed[at].join(', ')}] has to begin after ${closed[at - 1][1]}.`
    },
  },
  examples: [
    { in: { closed: [[1, 3], [6, 8], [10, 11], [14, 18]], added: [7, 12] }, out: [[1, 3], [6, 12], [14, 18]], why: '7 to 12 shares points with 6 to 8 and with 10 to 11. The three together reach from 6 to 12.' },
    { in: { closed: [[2, 9], [12, 15]], added: [4, 6] }, out: [[2, 9], [12, 15]], why: 'The new stretch lies inside 2 to 9, which was closed already. Nothing changes.' },
    { in: { closed: [[1, 2], [8, 9]], added: [4, 5] }, out: [[1, 2], [4, 5], [8, 9]], why: 'It touches nobody and goes in between.' },
    { in: { closed: [[0, 4], [7, 9]], added: [4, 7] }, out: [[0, 9]], why: 'It has the point 4 in common with one and the point 7 with the other.' },
  ],
  limits: [
    { is: '0 to 20,000 closed stretches', so: 'Walking over all of them once is quick. Sorting them again can take about 14 times as many steps, for a list that was in order already.' },
    { is: 'Every position between 0 and 1,000,000', so: 'Whole numbers that fit into any type.' },
  ],
  hints: [
    'Compare the new stretch with one of the old ones. There are three cases: the old one lies entirely before it, entirely after it, or they have a point in common.',
    'The list is in order. In which order do these three cases turn up when you walk through it?',
    'First all that end before the new one begins: copy them. Then all that touch it: let the new one grow. What is left can be copied too.',
  ],
  asks: {
    views: { closed: { type: 'intervals', label: 'closed so far, below it the new one' }, result: { type: 'intervals', label: 'wanted' } },
    *steps({ closed, added }) {
      const n = closed.length, bars = [...closed, added], wanted = [[1, 3], [6, 12], [14, 18]]
      const draw = (say, tone, shown = 0) => ({ say, closed: { bars, tone }, result: { bars: wanted.slice(0, shown), row: range(0, shown).map(() => 0), tone: { good: shown === 2 ? [1] : [] } } })
      yield draw('Four stretches are closed, from left to right and with gaps between them. Below them lies the new one, 7 to 12.', { now: [n] })
      yield draw('1 to 3 ends before the new one begins. It stays as it is.', { now: [n], gone: [0] }, 1)
      yield draw('6 to 8 and 10 to 11 have points in common with 7 to 12.', { now: [n], pair: [1, 2] }, 1)
      yield draw('Together the three cover 6 to 12, without a gap. That is one stretch in the new list.', { good: [1, 2, n] }, 2)
      yield draw('It is not enough to put 7 to 12 in between: then 7 and 8 would belong to two stretches.', { bad: [1, n] }, 2)
      yield draw('14 to 18 begins later and stays. The result has three stretches, again in order.', { gone: [0, 1, 2, n], now: [3] }, 3)
    },
  },
  cases: [
    { name: 'Nothing closed so far', in: { closed: [], added: [3, 5] } },
    { name: 'Before all others', in: { closed: [[4, 6], [8, 9]], added: [0, 2] } },
    { name: 'After all others', in: { closed: [[1, 2], [4, 6]], added: [8, 12] } },
    { name: 'It covers everything', in: { closed: [[2, 3], [5, 7], [9, 10]], added: [0, 1000000] } },
    { name: 'Exactly one that is there', in: { closed: [[1, 2], [4, 6], [8, 9]], added: [4, 6] } },
    { name: 'A single point at an end', in: { closed: [[1, 4], [6, 8]], added: [4, 4] } },
    { name: 'One ends where the other begins', in: { closed: [[0, 2], [5, 9], [12, 13]], added: [9, 10] } },
    { name: 'A single point in a gap', in: { closed: [[1, 4], [6, 8]], added: [5, 5] } },
    { name: 'The last one reaches further', in: { closed: [[0, 1], [3, 5], [7, 20]], added: [4, 8] } },
    { name: 'It begins in one and ends in a gap', in: { closed: [[1, 5], [9, 11]], added: [3, 7] } },
    { name: 'Touches on both sides', in: { closed: [[0, 5], [999999, 1000000]], added: [5, 999999] } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(0, 6)) {
    const closed = []
    let at = r.int(0, 3)
    for (let i = 0; i < n; i++) {
      const to = at + r.int(0, 5)
      closed.push([at, to])
      at = to + r.int(1, 4)
    }
    const from = r.int(0, at + 1)
    return { closed, added: [from, from + r.int(0, n > 6 ? 5000 : 9)] }
  },
  worst: (n) => ({ closed: range(0, n).map((i) => [9 * i, 9 * i + 4]), added: [3 * n, 6 * n] }),

  approaches: [
    {
      id: 'append-and-tidy-up',
      name: 'Append it and tidy up from scratch',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Putting n + 1 stretches in order can cost n log n steps, as in C++. The sort of Python, JavaScript and Java notices that nearly all is in order already and needs only about n. The walk over the sorted list that follows costs n.',
      idea: [
        'Forget that the list is tidy. Put the new stretch at its end and sort everything by where it begins.',
        'Then build the result from left to right. If a stretch begins no later than the last one in the result ends, the two have a point in common: pull the end further if need be. Otherwise there is a gap, and the stretch goes in as a new one.',
      ],
      right: 'After sorting, nothing that comes later can begin further left. So once a stretch begins behind the end of the last one in the result, that last one is complete, and no later stretch will ever touch it.',
      use: 'When many new stretches arrive at once: append all of them, then sort and join a single time.',
      views: { all: { type: 'intervals', label: 'sorted by beginning' }, result: { type: 'intervals', label: 'result' } },
      *steps({ closed, added }) {
        const all = [...closed, added].sort((x, y) => x[0] - y[0]), result = []
        const draw = (at, say, i, tone = {}) => ({ at, say, vars: i === undefined ? {} : { from: all[i][0], to: all[i][1] }, all: { bars: all, tone: { kept: range(0, i ?? 0), now: i === undefined ? [] : [i] } }, result: { bars: result, row: result.map(() => 0), tone } })
        yield draw('sort', closed.length ? `Append ${span(added)} and sort by the beginnings. Now ${span(added)} stands at place ${all.indexOf(added)}.` : `Only ${span(added)} is in the list.`)
        for (let i = 0; i < all.length; i++) {
          const [from, to] = all[i], last = result.at(-1)
          if (last && from <= last[1]) {
            const grown = to > last[1], before = last[1]
            last[1] = Math.max(last[1], to)
            yield draw('join', `${span(all[i])} begins no later than ${before}. ${grown ? `Join them: the end moves on to ${to}.` : `It ends inside too, so ${before} stays the end.`}`, i, { good: [result.length - 1] })
          } else {
            const gap = last ? `${span(all[i])} begins after ${last[1]}. There is a gap, so it is a new one.` : `${span(all[i])} is the first one in the result.`
            result.push([from, to])
            yield draw('new', gap, i, { now: [result.length - 1] })
          }
        }
        yield draw('end', `The result has ${result.length} ${result.length === 1 ? 'stretch' : 'stretches'}, in order and with gaps between them.`, undefined, { good: range(0, result.length) })
        return result
      },
      code: {
        python: `
def insert_range(closed, added):
    result = []
    for start, end in sorted(closed + [added]):         #@ sort
        if result and start <= result[-1][1]:           #@ join
            result[-1][1] = max(result[-1][1], end)     #@ join
        else:                                           #@ new
            result.append([start, end])                 #@ new
    return result                                       #@ end
`,
        js: `
function insertRange(closed, added) {
  const all = [...closed, added].sort((x, y) => x[0] - y[0]);   //@ sort
  const result = [];
  for (const [from, to] of all) {
    const last = result[result.length - 1];
    if (last && from <= last[1]) {                      //@ join
      last[1] = Math.max(last[1], to);                  //@ join
    } else {                                            //@ new
      result.push([from, to]);                          //@ new
    }
  }
  return result;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] insertRange(int[][] closed, int[] added) {
    int[][] all = Arrays.copyOf(closed, closed.length + 1);
    all[closed.length] = added;
    Arrays.sort(all, (x, y) -> Integer.compare(x[0], y[0]));    //@ sort
    List<int[]> result = new ArrayList<>();
    for (int[] next : all) {
      int[] last = result.isEmpty() ? null : result.get(result.size() - 1);
      if (last != null && next[0] <= last[1]) {         //@ join
        last[1] = Math.max(last[1], next[1]);           //@ join
      } else {                                          //@ new
        result.add(next.clone());                       //@ new
      }
    }
    return result.toArray(new int[0][]);                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> insertRange(vector<vector<int>> closed, const vector<int>& added) {
  closed.push_back(added);
  sort(closed.begin(), closed.end());                   //@ sort
  vector<vector<int>> result;
  for (const auto& next : closed) {
    if (!result.empty() && next[0] <= result.back()[1]) {       //@ join
      result.back()[1] = max(result.back()[1], next[1]);        //@ join
    } else {                                            //@ new
      result.push_back(next);                           //@ new
    }
  }
  return result;                                        //@ end
}
`,
      },
    },
    {
      id: 'before-touching-after',
      name: 'Before, touching, after: one walk',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each old stretch is either copied or swallowed, once. The space is that of the new list.',
      idea: [
        'Walk through the list from the left. As long as a stretch ends before the new one begins, copy it.',
        'Then come those that touch the new one. They are not copied. The new one takes over their ends instead: the smaller beginning and the larger end. As soon as a stretch begins behind the end of the grown one, put the grown one into the result and copy all that is left.',
      ],
      right: 'Because the list is in order, all stretches before the new one stand together at the front, and all behind it at the back. Only those between them can touch it. Growing brings no new neighbours: the new one grows at most to the end of a stretch it has swallowed, and that stretch had a gap on both sides.',
      use: 'Whenever the list is tidy already. That is its whole advantage: the work of sorting has been done before.',
      views: { closed: { type: 'intervals', label: 'closed so far, below it the new one' }, result: { type: 'intervals', label: 'result' } },
      *steps({ closed, added }) {
        const n = closed.length, result = []
        let [from, to] = added, i = 0
        const draw = (at, say, tone = {}, last = 'now') => ({ at, say, vars: { i: i < n ? i : null, from, to }, closed: { bars: [...closed, [from, to]], tone: { gone: range(0, Math.min(i, n)), ...tone } }, result: { bars: result, row: result.map(() => 0), tone: { [last]: result.length ? [result.length - 1] : [] } } })
        while (i < n && closed[i][1] < from) {
          result.push(closed[i])
          yield draw('before', `${span(closed[i])} ends before ${from}, where the new one begins. Copy it.`, { now: [i] })
          i++
        }
        if (i < n && closed[i][0] > to) yield draw('touch', `${span(closed[i])} begins after ${to}. So nothing touches the new one.`, { bad: [i] })
        while (i < n && closed[i][0] <= to) {
          const [a, b] = closed[i], left = a < from, right = b > to
          from = Math.min(from, a)
          to = Math.max(to, b)
          yield draw(['touch', 'grow'], `${span(closed[i])} has a point in common with the new one. ${left && right ? `That grows on both sides, to ${span([from, to])}.` : left ? `That now begins at ${from}.` : right ? `That now ends at ${to}.` : 'It lies inside, so nothing grows.'}`, { pair: [i, n] })
          i++
        }
        result.push([from, to])
        yield draw('put', i < n ? `The next one begins at ${closed[i][0]}, after ${to}. So ${span([from, to])} is complete and goes into the result.` : `No stretch is left that could touch it. ${span([from, to])} goes into the result.`, { good: [n] }, 'good')
        if (i < n) {
          const rest = closed.slice(i)
          result.push(...rest)
          i = n
          yield draw('after', `Copy what is left: ${rest.length > 4 ? `${rest.length} stretches` : words(rest.map(span))}. ${rest.length === 1 ? 'It lies' : 'They lie'} behind the new one.`, { now: range(n - rest.length, n) })
        }
        yield draw('end', `Done. The result has ${result.length} ${result.length === 1 ? 'stretch' : 'stretches'}.`, {}, 'kept')
        return result
      },
      code: {
        python: `
def insert_range(closed, added):
    result = []
    start, end = added
    i = 0
    while i < len(closed) and closed[i][1] < start:     #@ before
        result.append(closed[i])                        #@ before
        i += 1                                          #@ before
    while i < len(closed) and closed[i][0] <= end:      #@ touch
        start = min(start, closed[i][0])                #@ grow
        end = max(end, closed[i][1])                    #@ grow
        i += 1                                          #@ grow
    result.append([start, end])                         #@ put
    result.extend(closed[i:])                           #@ after
    return result                                       #@ end
`,
        js: `
function insertRange(closed, added) {
  const result = [];
  let [from, to] = added;
  let i = 0;
  while (i < closed.length && closed[i][1] < from) {    //@ before
    result.push(closed[i]);                             //@ before
    i++;                                                //@ before
  }
  while (i < closed.length && closed[i][0] <= to) {     //@ touch
    from = Math.min(from, closed[i][0]);                //@ grow
    to = Math.max(to, closed[i][1]);                    //@ grow
    i++;                                                //@ grow
  }
  result.push([from, to]);                              //@ put
  while (i < closed.length) {                           //@ after
    result.push(closed[i]);                             //@ after
    i++;                                                //@ after
  }
  return result;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] insertRange(int[][] closed, int[] added) {
    List<int[]> result = new ArrayList<>();
    int from = added[0], to = added[1], i = 0;
    while (i < closed.length && closed[i][1] < from) {  //@ before
      result.add(closed[i]);                            //@ before
      i++;                                              //@ before
    }
    while (i < closed.length && closed[i][0] <= to) {   //@ touch
      from = Math.min(from, closed[i][0]);              //@ grow
      to = Math.max(to, closed[i][1]);                  //@ grow
      i++;                                              //@ grow
    }
    result.add(new int[] {from, to});                   //@ put
    while (i < closed.length) {                         //@ after
      result.add(closed[i]);                            //@ after
      i++;                                              //@ after
    }
    return result.toArray(new int[0][]);                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> insertRange(const vector<vector<int>>& closed, vector<int> added) {
  vector<vector<int>> result;
  int from = added[0], to = added[1], n = closed.size(), i = 0;
  while (i < n && closed[i][1] < from) {                //@ before
    result.push_back(closed[i]);                        //@ before
    i++;                                                //@ before
  }
  while (i < n && closed[i][0] <= to) {                 //@ touch
    from = min(from, closed[i][0]);                     //@ grow
    to = max(to, closed[i][1]);                         //@ grow
    i++;                                                //@ grow
  }
  result.push_back({from, to});                         //@ put
  while (i < n) {                                       //@ after
    result.push_back(closed[i]);                        //@ after
    i++;                                                //@ after
  }
  return result;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts it in the right place but joins nothing',
      js: `
function insertRange(closed, added) {
  return [...closed, added].sort((x, y) => x[0] - y[0]);
}
`,
    },
    {
      name: 'Joins only the first one that touches',
      js: `
function insertRange(closed, added) {
  const i = closed.findIndex(([a, b]) => a <= added[1] && added[0] <= b);
  if (i < 0) return [...closed, added].sort((x, y) => x[0] - y[0]);
  const joined = [Math.min(closed[i][0], added[0]), Math.max(closed[i][1], added[1])];
  return [...closed.slice(0, i), joined, ...closed.slice(i + 1)];
}
`,
    },
    {
      name: 'Keeps the end of the new one, whatever it swallows',
      js: `
function insertRange(closed, added) {
  const touch = closed.filter(([a, b]) => a <= added[1] && added[0] <= b);
  const from = touch.length ? Math.min(added[0], touch[0][0]) : added[0];
  return [...closed.filter(([, b]) => b < added[0]), [from, added[1]], ...closed.filter(([a]) => a > added[1])];
}
`,
    },
    {
      name: 'Leaves stretches apart that share one point',
      js: `
function insertRange(closed, added) {
  let [from, to] = added;
  const touch = closed.filter(([a, b]) => (a < to && from < b) || (a === from && b === to));
  for (const [a, b] of touch) { from = Math.min(from, a); to = Math.max(to, b); }
  return [...closed.filter((x) => !touch.includes(x)), [from, to]].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the first contact', text: 'A long new stretch can swallow several old ones. Go on as long as the next one begins no later than the grown stretch ends.', wrong: 'Joins only the first one that touches', shows: { closed: [[1, 3], [5, 7]], added: [2, 6] } },
    { title: 'Taking over only the beginning', text: 'The old stretch may reach further to the right than the new one. Without `max` for the end a piece of the road is suddenly open again.', wrong: 'Keeps the end of the new one, whatever it swallows', shows: { closed: [[2, 9]], added: [4, 6] } },
    { title: 'Overlooking contact at one point', text: 'In this task both ends belong to a stretch. So 0 to 4 and 4 to 7 have the point 4 in common. The comparisons are `<` for "ends before" and `<=` for "touches", not the other way round.', wrong: 'Leaves stretches apart that share one point', shows: { closed: [[0, 4]], added: [4, 7] } },
    { title: 'Forgetting to put it in at all', text: 'If the new stretch lies behind all others, or the list is empty, the loop ends without ever meeting a later one. Code that inserts the new stretch only when it sees a later one then loses it. Here it goes in after the second loop, in any case.' },
  ],
  questions: [
    { q: 'Would binary search be faster?', a: 'It finds the first and the last stretch that touch in about log n steps. But the result is a new list, and copying it costs n steps anyway. It pays off when you change the list in place, or when it is a tree.' },
    { q: 'Why does the walk compare ends first and beginnings later?', a: 'A stretch lies before the new one if its **end** is smaller than the new beginning. It lies behind if its **beginning** is larger than the new end. Whatever is neither has a point in common with it.' },
    { q: 'What do I change if touching ones should stay separate?', a: 'Swap the comparisons: copy while the end is `<=` the new beginning, and join while the beginning is `<` the new end. Then only a real overlap counts.' },
    { q: 'What if a thousand stretches are added one by one?', a: 'Then each of them costs a walk over the whole list. If you know them all beforehand, append them, sort once and join once.' },
    { q: 'Can the result be longer than the list was?', a: 'By one at most, if the new stretch touches nobody. With each one it swallows the list gets shorter by one, so it can also end up with a single stretch.' },
  ],
}
