const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const days = (n) => (n === 1 ? '1 day' : `${n} days`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sumsOf = (xs) => xs.reduce((sums, x) => [...sums, sums.at(-1) + x], [0])
// The stretches as a row, each day with a frame around it. cuts are the huts where a night is spent, from 0 to the end.
const daysAt = (cuts) => Object.fromEntries(cuts.slice(1).map((cut, d) => [`${d + 1}`, [cuts[d], cut - 1]]))

export default {
  rank: 19025,
  title: 'Most pieces with growing sums',
  also: ['split an array into the most parts with non-decreasing sums', 'cut a list so that sums never fall'],
  level: 'very hard',
  sections: ['arrays', 'binary-search'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'prefix sums', 'queue', 'greedy'],
  topics: ['queues'],
  about: 'A walk from hut to hut, and no day may be shorter than the one before. For how many days can you be on the way?',

  task: [
    'A long trail leads past many huts, and `stretches` holds the distances from each hut to the next. You walk the whole trail from its beginning to its end. You sleep in huts only, so each day you walk one or more whole stretches.',
    'You want to get fitter on the way: no day may be shorter than the day before. Two days of the same length are fine.',
    'Return the greatest number of days the walk can take. At least one always works, because you can walk everything in a single day.',
  ],
  call: {
    name: 'mostDays',
    takes: { stretches: { type: 'int[]', label: 'Distances from hut to hut', min: 1, max: 1000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { stretches: [4, 2, 6, 1, 4, 1, 8] }, out: 4, why: 'Walk 4 + 2, then 6, then 1 + 4 + 1, then 8. Whoever stops after the first 4 has to walk 2 + 6 next, and then only three days are possible.' },
    { in: { stretches: [5, 5, 5] }, out: 3, why: 'Three days of the same length. None is shorter than the one before.' },
    { in: { stretches: [9, 1, 2, 1] }, out: 1, why: 'After a day of 9 only 4 would be left, and that is too short. So everything is walked in one day.' },
  ],
  limits: [
    { is: '1 to 200,000 stretches', so: 'Comparing every hut with every earlier one takes 20 billion steps. Each hut may cause only a few.' },
    { is: 'Each distance is from 1 to 1,000,000', so: 'The whole trail can be 200 billion long. Sums need 64 bits.' },
  ],
  hints: [
    'Suppose you reach a hut in the evening. Which two things about the days so far matter for the days to come?',
    'It looks as if you had to weigh many days against a short last day. Try small examples: can a plan with fewer days ever have a shorter last day than the best plan with the most days?',
    'So for each hut there is one best night before it, the latest one that is allowed. When is it allowed? Write down for each hut from which total distance on you may use it.',
  ],
  asks: {
    views: { trail: { type: 'row', label: 'distances, a frame for each day', index: false } },
    *steps({ stretches }) {
      const draw = (say, cuts, tone = {}) => ({ say, trail: { cells: stretches, span: daysAt(cuts), tone } })
      yield draw('Seven stretches between huts. Walked in one day that makes 26.', [0, 7])
      yield draw('Stop after the 4? Then 2 alone is too short for day 2, and you need 2 + 6 = 8.', [0, 1, 2], { bad: [1] })
      yield draw('After a day of 8 you need at least 8 again: 1 + 4 + 1 + 8 = 14. That makes three days.', [0, 1, 3, 7], { pair: [1, 2] })
      yield draw('Walk 4 + 2 = 6 on the first day instead. Then 6 is enough for day 2.', [0, 2, 3], { good: [0, 1, 2] })
      yield draw('1 + 4 + 1 = 6 and 8 follow. 6, 6, 6, 8 never falls, and five days are not possible. Return 4.', [0, 2, 3, 6, 7], { good: [0, 1, 2, 3, 4, 5, 6] })
    },
  },
  hidden: [
    { name: 'A single stretch', in: { stretches: [7] }, breaks: 'Code that always looks for a night on the way. There is no hut in between.' },
    { name: 'All the same', in: { stretches: [3, 3, 3, 3] }, breaks: 'Asking for a longer day each time. Days of the same length are allowed, so four days are possible.', catches: ['Wants each day to be longer'] },
    { name: 'Shorter and shorter', in: { stretches: [5, 4, 3, 2, 1] }, breaks: 'Leaving the rest over. After 5 and 4 + 3 only 2 + 1 is left, which is too short and has to go somewhere.' },
    { name: 'Stopping too early', in: { stretches: [5, 1, 7, 7] }, breaks: 'Stopping as soon as it is allowed. After 5 the next day is 1 + 7 = 8, and the last 7 no longer suffices. 5 + 1, 7 and 7 takes three days.', catches: ['Stops as early as possible'] },
    { name: 'A short stretch in between', in: { stretches: [4, 1, 4] }, breaks: 'Working from the end and joining what does not fit to the day after it. Then 4 and 1 + 4 end up in one day, but they are two good days.', catches: ['Joins days from the end'] },
    { name: 'Out of order', in: { stretches: [6, 5, 2, 8] }, breaks: 'A binary search over all huts. The third hut may be used from a total of 20 on, the second already had to wait for 22, so the numbers are not sorted.', catches: ['Searches an unsorted list'] },
    { name: 'A long stretch at the front', in: { stretches: [20, 1, 2, 3, 4, 5, 6] }, breaks: 'Starting over with the short stretches. After 20 every later day has to be at least as long, and together the others make 21.', catches: ['Joins days from the end'] },
    { name: 'Two hundred stretches', make: (r) => ({ stretches: r.ints(200, 1, 50) }), breaks: 'Small mistakes that only add up on a longer trail, such as one day too few for each bad night.', catches: ['Stops as early as possible', 'Joins days from the end'] },
    { name: 'Six thousand stretches', make: (r) => ({ stretches: r.ints(6000, 1, 1000000) }), breaks: 'A total in 32 bits. The trail is about 3 billion long, and an `int` ends at 2,147,483,647.', catches: ['every-last-day', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', make: 'random', size: 200000, breaks: 'A table for each pair of huts. It would have 20 billion entries.', catches: ['every-last-day'], near: ['go-back: python'] },
    { name: 'Largest size, one long stretch first', make: 'worst', size: 200000, want: () => 1, breaks: 'Going back hut by hut. None of the 199,999 short stretches ever opens a new day, so the way back always leads to the beginning.', catches: ['every-last-day', 'go-back'] },
    { name: 'Largest size, all ones', make: () => ({ stretches: range(0, 200000).fill(1) }), want: () => 200000, breaks: 'Taking huts out of the queue from the front by copying the rest. Here 200,000 huts go in and out.', catches: ['every-last-day'] },
    { name: 'The longest trail of all', make: () => ({ stretches: range(0, 200000).fill(1000000) }), want: () => 200000, breaks: 'Sums in 32 bits, even without a sign. The trail is 200 billion long.', catches: ['every-last-day'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ stretches: r.ints(n, 1, n > 8 ? 1000000 : r.pick([3, 6, 9])) }),
  worst: (n) => ({ stretches: [Math.min(1000000, 10 * n), ...range(1, n).fill(1)] }),

  approaches: [
    {
      id: 'every-last-day',
      name: 'Try every last day',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Three loops: for each end and each beginning of the last day, all beginnings of the day before. 1,000 stretches already take about 170 million steps.',
      idea: [
        'What may come next depends on two things: the hut you have reached, and how long the last day was. The last day is known if you know in which hut it began.',
        'So fill a table. For each hut and each beginning of the last day it holds the most days up to there. Look through all days before it that were not longer, and take the best one plus one. In the end the largest entry for the last hut counts.',
      ],
      right: 'The table asks about every possible last day at every hut, and for each of them about every possible day before. Two plans with the same last day can be continued in the same ways, so only the better one is needed. Nothing is left out, and nobody has to guess where to stop.',
      use: 'For up to a few hundred stretches. It leans on no special insight, so it is a good check for the other two.',
      views: { table: { type: 'grid', label: 'most days, by first and last stretch of a day' } },
      *steps({ stretches }) {
        const n = stretches.length, total = sumsOf(stretches), best = range(0, n).map(() => Array(n + 1).fill(0)), from = range(0, n).map(() => Array(n + 1).fill(-1))
        const draw = (at, say, upTo, tone = {}, arrows = []) => ({ at, say, vars: {}, table: { rows: range(0, n).map((f) => range(1, n + 1).map((e) => (e > upTo || f >= e ? '' : best[f][e] || '-'))), top: stretches, left: stretches, tone, arrows } })
        for (let end = 1; end <= n; end++) {
          best[0][end] = 1
          for (let first = 1; first < end; first++) {
            for (let before = 0; before < first; before++) {
              if (best[before][first] && total[first] - total[before] <= total[end] - total[first] && best[before][first] + 1 > best[first][end]) { best[first][end] = best[before][first] + 1; from[first][end] = before }
            }
          }
          const most = Math.max(...range(0, end).map((f) => best[f][end])), pick = range(0, end).findLast((f) => best[f][end] === most), fits = range(1, end).some((f) => best[f][end])
          yield draw(['one', ...(fits ? ['fits'] : [])], pick === 0
            ? `Up to the ${stretches[end - 1]}: ${end === 1 ? 'there is only one way, a single day' : 'no last day is long enough to follow another one. So it is all one day'} of ${total[end]}.`
            : `Up to the ${stretches[end - 1]}: a last day of ${total[end] - total[pick]} can follow one of ${total[pick] - total[from[pick][end]]}. That makes ${days(most)}, the most in this column.`, end, { now: range(0, end).map((f) => [f, end - 1]).filter(([f]) => f !== pick), good: [[pick, end - 1]] }, from[pick][end] < 0 ? [] : [[[from[pick][end], pick - 1], [pick, end - 1]]])
        }
        const most = Math.max(...range(0, n).map((f) => best[f][n])), way = []
        for (let f = range(0, n).findLast((x) => best[x][n] === most), e = n; f >= 0;) { way.unshift([f, e]); const b = from[f][e]; e = f; f = b }
        yield draw('end', `The largest entry in the last column is ${most}: ${spoken(way.map(([f, e]) => total[e] - total[f]))}.`, n, { good: way.map(([f, e]) => [f, e - 1]) }, way.slice(1).map(([f, e], i) => [[way[i][0], way[i][1] - 1], [f, e - 1]]))
        return most
      },
      code: {
        python: `
def most_days(stretches):
    n = len(stretches)
    total = [0]
    for stretch in stretches:
        total.append(total[-1] + stretch)
    best = [[0] * (n + 1) for _ in range(n)]
    for end in range(1, n + 1):
        best[0][end] = 1                               #@ one
        for first in range(1, end):
            today = total[end] - total[first]
            for before in range(first):
                days = best[before][first]
                if days > 0 and total[first] - total[before] <= today:
                    best[first][end] = max(best[first][end], days + 1)  #@ fits
    return max(best[first][n] for first in range(n))   #@ end
`,
        js: `
function mostDays(stretches) {
  const n = stretches.length, total = [0];
  for (const stretch of stretches) total.push(total[total.length - 1] + stretch);
  const best = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (let end = 1; end <= n; end++) {
    best[0][end] = 1;                                  //@ one
    for (let first = 1; first < end; first++) {
      const today = total[end] - total[first];
      for (let before = 0; before < first; before++) {
        const days = best[before][first];
        if (days > 0 && total[first] - total[before] <= today) {
          best[first][end] = Math.max(best[first][end], days + 1);  //@ fits
        }
      }
    }
  }
  let most = 0;
  for (let first = 0; first < n; first++) most = Math.max(most, best[first][n]);
  return most;                                         //@ end
}
`,
        java: `
class Solution {
  static int mostDays(int[] stretches) {
    int n = stretches.length;
    long[] total = new long[n + 1];
    for (int i = 0; i < n; i++) total[i + 1] = total[i] + stretches[i];
    int[][] best = new int[n][n + 1];
    for (int end = 1; end <= n; end++) {
      best[0][end] = 1;                                //@ one
      for (int first = 1; first < end; first++) {
        long today = total[end] - total[first];
        for (int before = 0; before < first; before++) {
          int days = best[before][first];
          if (days > 0 && total[first] - total[before] <= today) {
            best[first][end] = Math.max(best[first][end], days + 1);  //@ fits
          }
        }
      }
    }
    int most = 0;
    for (int first = 0; first < n; first++) most = Math.max(most, best[first][n]);
    return most;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostDays(vector<int> stretches) {
  int n = stretches.size();
  vector<long long> total(n + 1, 0);
  for (int i = 0; i < n; i++) total[i + 1] = total[i] + stretches[i];
  vector<vector<int>> best(n, vector<int>(n + 1, 0));
  for (int end = 1; end <= n; end++) {
    best[0][end] = 1;                                  //@ one
    for (int first = 1; first < end; first++) {
      long long today = total[end] - total[first];
      for (int before = 0; before < first; before++) {
        int days = best[before][first];
        if (days > 0 && total[first] - total[before] <= today) {
          best[first][end] = max(best[first][end], days + 1);  //@ fits
        }
      }
    }
  }
  int most = 0;
  for (int first = 0; first < n; first++) most = max(most, best[first][n]);
  return most;                                         //@ end
}
`,
      },
    },
    {
      id: 'go-back',
      name: 'Go back to the latest night that fits',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each hut you go back until a night fits. Usually that is a few huts away, but with one long stretch at the front you go back to the beginning every time.',
      idea: [
        'Two wishes seem to fight each other: many days, and a short last day, so that more can follow. They don’t. The plan with the shortest last day also has the most days.',
        'And the shortest last day begins at the latest hut that is allowed. So each hut needs just one night before it. Go back hut by hut and take the first one that fits.',
        'When does a night fit? If the day before it was `last` long, the new day must be at least as long. So the total distance has to reach the total at that hut plus `last`. Call this number `ready`: from there on you may use the hut.',
      ],
      right: 'Compare the plan that always takes the latest night with any other plan, from the end backwards. Both end at the last hut. Suppose the other plan has slept in the same hut or an earlier one. Its night before that fits for a shorter total, so it fits for our larger total as well, and we chose the latest that fits. So again ours is not earlier. In this way our plan stays level or ahead of the other at every night. When it arrives at the beginning, the other one is there already. So it has at least as many days.',
      use: 'When the distances are mixed. Then it is as quick as the queue, and shorter to write.',
      views: { trail: { type: 'row', label: 'distances, a frame for each day', index: false }, huts: { type: 'grid', label: 'for each hut, the start is hut 0' } },
      *steps({ stretches }) {
        const n = stretches.length, total = sumsOf(stretches), ready = [0], nights = [-1], evenings = [0]
        const cutsTo = (end) => { const c = []; for (let i = end; i >= 0; i = nights[i]) c.unshift(i); return c }
        const draw = (at, say, vars, end, tone, upTo = end) => ({ at, say, vars, trail: { cells: stretches, span: end ? daysAt(cutsTo(end)) : {}, tone: { gone: range(end, n) } }, huts: { rows: [total.map((t, i) => (i <= Math.max(end, upTo) ? t : '')), range(0, n + 1).map((i) => (i <= upTo ? ready[i] : '')), range(0, n + 1).map((i) => (i <= upTo ? evenings[i] : ''))], top: range(0, n + 1), left: ['total', 'ready', 'days'], tone } })
        yield draw('begin', 'At the start no day is behind you. Hut 0 may be used from a total of 0 on.', {}, 0, { now: [[1, 0]] })
        for (let end = 1; end <= n; end++) {
          let cut = end - 1
          const tried = []
          while (ready[cut] > total[end]) tried.push(cut--)
          nights.push(cut); ready.push(2 * total[end] - total[cut]); evenings.push(evenings[cut] + 1)
          const day = total[end] - total[cut]
          yield draw(['look', ...(tried.length ? ['back'] : []), 'write'], `Hut ${end}, total ${total[end]}. ${tried.length ? `${tried.length === 1 ? `Hut ${tried[0]} comes` : `Huts ${tried.at(-1)} ${tried.length === 2 ? 'and' : 'to'} ${tried[0]} come`} too early. ` : ''}Hut ${cut} is ready from ${ready[cut]} on. The day is ${day} long, so hut ${end} is ready from ${total[end]} + ${day} = ${ready[end]} on.`, { end, cut }, end, { now: [[0, end], [1, end], [2, end]], good: [[0, cut], [1, cut], [2, cut]], bad: tried.map((t) => [1, t]) })
        }
        const way = cutsTo(n)
        yield draw('end', `${days(evenings[n])[0].toUpperCase()}${days(evenings[n]).slice(1)} in all: ${spoken(way.slice(1).map((c, d) => total[c] - total[way[d]]))}.`, {}, n, { good: way.map((c) => [2, c]) })
        return evenings[n]
      },
      code: {
        python: `
def most_days(stretches):
    total, ready, days = [0], [0], [0]                 #@ begin
    for end, stretch in enumerate(stretches, 1):
        total.append(total[-1] + stretch)
        cut = end - 1                                  #@ look
        while ready[cut] > total[end]:
            cut -= 1                                   #@ back
        ready.append(total[end] + total[end] - total[cut])  #@ write
        days.append(days[cut] + 1)                     #@ write
    return days[-1]                                    #@ end
`,
        js: `
function mostDays(stretches) {
  const total = [0], ready = [0], days = [0];          //@ begin
  for (let end = 1; end <= stretches.length; end++) {
    total.push(total[end - 1] + stretches[end - 1]);
    let cut = end - 1;                                 //@ look
    while (ready[cut] > total[end]) cut--;             //@ look back
    ready.push(total[end] + total[end] - total[cut]);  //@ write
    days.push(days[cut] + 1);                          //@ write
  }
  return days[stretches.length];                       //@ end
}
`,
        java: `
class Solution {
  static int mostDays(int[] stretches) {
    int n = stretches.length;
    long[] total = new long[n + 1], ready = new long[n + 1];  //@ begin
    int[] days = new int[n + 1];                       //@ begin
    for (int end = 1; end <= n; end++) {
      total[end] = total[end - 1] + stretches[end - 1];
      int cut = end - 1;                               //@ look
      while (ready[cut] > total[end]) cut--;           //@ look back
      ready[end] = total[end] + total[end] - total[cut];  //@ write
      days[end] = days[cut] + 1;                       //@ write
    }
    return days[n];                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostDays(vector<int> stretches) {
  int n = stretches.size();
  vector<long long> total(n + 1, 0), ready(n + 1, 0);  //@ begin
  vector<int> days(n + 1, 0);                          //@ begin
  for (int end = 1; end <= n; end++) {
    total[end] = total[end - 1] + stretches[end - 1];
    int cut = end - 1;                                 //@ look
    while (ready[cut] > total[end]) cut--;             //@ look back
    ready[end] = total[end] + total[end] - total[cut];  //@ write
    days[end] = days[cut] + 1;                         //@ write
  }
  return days[n];                                      //@ end
}
`,
      },
    },
    {
      id: 'queue-of-huts',
      name: 'Let the huts wait in a queue',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each hut goes into the queue once and leaves it at most once, at the front or at the back. So 200,000 huts cause at most 400,000 moves.',
      idea: [
        'You look for the latest hut whose `ready` is not above the total. The total only grows from hut to hut, and that helps twice.',
        'A hut that is ready now stays ready. So as soon as a later hut is ready too, the earlier one is never needed again. Throw it away at the front.',
        'A new hut lies further on than all others. Every hut that becomes ready at the same total or later than the new one can go, at the back. What stays is sorted by `ready`, and the first hut in the queue is always the right one.',
      ],
      right: 'A hut is thrown away only if a later one is there that is ready no later than it. Whenever the thrown one could be used, the later one could be used too, and the latest is what we want. So the right hut is never lost. In the queue both the places and the `ready` numbers rise. So if the second hut is not ready yet, none behind it is, and the first one is the latest that fits. The first one itself is always ready, since a hut moves to the front only when it is.',
      use: 'For long trails of any kind. The same queue helps whenever you look for the latest candidate that is ready and the clock only goes forward.',
      views: { huts: { type: 'grid', label: 'for each hut, the start is hut 0' }, queue: { type: 'grid', label: 'queue: huts that wait, sorted by ready' } },
      *steps({ stretches }) {
        const n = stretches.length, total = sumsOf(stretches), ready = [0], evenings = [0], nights = [-1], waiting = [0], out = []
        const draw = (at, say, vars, end, tone, line = {}) => ({ at, say, vars, huts: { rows: [total.map((t, i) => (i <= end ? t : '')), range(0, n + 1).map((i) => ready[i] ?? ''), range(0, n + 1).map((i) => evenings[i] ?? '')], top: range(0, n + 1), left: ['total', 'ready', 'days'], tone: { gone: out.flatMap((i) => [0, 1, 2].map((r) => [r, i])), ...tone } }, queue: { rows: [[...waiting], waiting.map((i) => ready[i])], left: ['hut', 'ready'], tone: line } })
        const all = (i) => [[0, i], [1, i], [2, i]], both = (i) => [[0, i], [1, i]]
        yield draw('begin', 'Only the start waits in the queue. It may be used from a total of 0 on.', {}, 0, { now: all(0) }, { now: both(0) })
        for (let end = 1; end <= n; end++) {
          const left = []
          while (waiting.length > 1 && ready[waiting[1]] <= total[end]) left.push(waiting.shift())
          out.push(...left)
          const cut = waiting[0], day = total[end] - total[cut]
          yield draw([...(left.length ? ['front'] : []), 'choose'], `Hut ${end}, total ${total[end]}. ${left.length ? `Hut ${cut} is ready now, so ${left.length === 1 ? `hut ${left[0]} leaves` : `huts ${spoken(left)} leave`} at the front.` : waiting.length > 1 ? `Hut ${waiting[1]} has to wait until ${ready[waiting[1]]}, so hut ${cut} stays the first.` : `Only hut ${cut} waits.`} The day is ${total[end]} - ${total[cut]} = ${day} long.`, { end, cut }, end, { now: [[0, end]], good: all(cut) }, { good: both(0) })
          nights.push(cut); ready.push(total[end] + day); evenings.push(evenings[cut] + 1)
          const gone = []
          while (ready[waiting.at(-1)] >= ready[end]) gone.push(waiting.pop())
          out.push(...gone)
          waiting.push(end)
          yield draw(['write', ...(gone.length ? ['back'] : []), 'join'], `Hut ${end} is ready from ${total[end]} + ${day} = ${ready[end]} on. ${gone.length ? `${gone.length === 1 ? `Hut ${gone[0]} lies` : `Huts ${spoken([...gone].reverse())} lie`} before it and would be ready no earlier, so ${gone.length === 1 ? 'it leaves' : 'they leave'} at the back.` : 'It queues up at the back.'}`, { end, cut }, end, { now: all(end) }, { now: both(waiting.length - 1) })
        }
        const way = []
        for (let i = n; i >= 0; i = nights[i]) way.unshift(i)
        yield draw('end', `The last hut is reached after ${days(evenings[n])}: ${spoken(way.slice(1).map((c, d) => total[c] - total[way[d]]))}.`, {}, n, { good: way.flatMap(all), gone: range(0, n + 1).filter((i) => !way.includes(i)).flatMap(all) })
        return evenings[n]
      },
      code: {
        python: `
from collections import deque

def most_days(stretches):
    total, ready, days = [0], [0], [0]
    queue = deque([0])                                 #@ begin
    for end, stretch in enumerate(stretches, 1):
        total.append(total[-1] + stretch)
        while len(queue) > 1 and ready[queue[1]] <= total[end]:
            queue.popleft()                            #@ front
        cut = queue[0]                                 #@ choose
        ready.append(total[end] + total[end] - total[cut])  #@ write
        days.append(days[cut] + 1)                     #@ write
        while ready[queue[-1]] >= ready[end]:
            queue.pop()                                #@ back
        queue.append(end)                              #@ join
    return days[-1]                                    #@ end
`,
        js: `
function mostDays(stretches) {
  const total = [0], ready = [0], days = [0];
  const queue = [0];                                   //@ begin
  let head = 0;
  for (let end = 1; end <= stretches.length; end++) {
    total.push(total[end - 1] + stretches[end - 1]);
    while (head + 1 < queue.length && ready[queue[head + 1]] <= total[end]) {
      head++;                                          //@ front
    }
    const cut = queue[head];                           //@ choose
    ready.push(total[end] + total[end] - total[cut]);  //@ write
    days.push(days[cut] + 1);                          //@ write
    while (ready[queue[queue.length - 1]] >= ready[end]) {
      queue.pop();                                     //@ back
    }
    queue.push(end);                                   //@ join
  }
  return days[stretches.length];                       //@ end
}
`,
        java: `
class Solution {
  static int mostDays(int[] stretches) {
    int n = stretches.length;
    long[] total = new long[n + 1], ready = new long[n + 1];
    int[] days = new int[n + 1];
    int[] queue = new int[n + 1];                      //@ begin
    int head = 0, tail = 0;                            //@ begin
    for (int end = 1; end <= n; end++) {
      total[end] = total[end - 1] + stretches[end - 1];
      while (head < tail && ready[queue[head + 1]] <= total[end]) {
        head++;                                        //@ front
      }
      int cut = queue[head];                           //@ choose
      ready[end] = total[end] + total[end] - total[cut];  //@ write
      days[end] = days[cut] + 1;                       //@ write
      while (ready[queue[tail]] >= ready[end]) {
        tail--;                                        //@ back
      }
      queue[++tail] = end;                             //@ join
    }
    return days[n];                                    //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <vector>
using namespace std;

int mostDays(vector<int> stretches) {
  int n = stretches.size();
  vector<long long> total(n + 1, 0), ready(n + 1, 0);
  vector<int> days(n + 1, 0);
  deque<int> waiting = {0};                            //@ begin
  for (int end = 1; end <= n; end++) {
    total[end] = total[end - 1] + stretches[end - 1];
    while (waiting.size() > 1 && ready[waiting[1]] <= total[end]) {
      waiting.pop_front();                             //@ front
    }
    int cut = waiting.front();                         //@ choose
    ready[end] = total[end] + total[end] - total[cut];  //@ write
    days[end] = days[cut] + 1;                         //@ write
    while (ready[waiting.back()] >= ready[end]) {
      waiting.pop_back();                              //@ back
    }
    waiting.push_back(end);                            //@ join
  }
  return days[n];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops as early as possible',
      js: `
function mostDays(stretches) {
  let last = 0, today = 0, days = 0;
  for (const stretch of stretches) {
    today += stretch;
    if (today >= last) { days++; last = today; today = 0; }
  }
  return days;
}
`,
    },
    {
      name: 'Joins days from the end',
      js: `
function mostDays(stretches) {
  const later = [];
  for (let i = stretches.length - 1; i >= 0; i--) {
    let day = stretches[i];
    while (later.length && day > later[later.length - 1]) day += later.pop();
    later.push(day);
  }
  return later.length;
}
`,
    },
    {
      name: 'Wants each day to be longer',
      js: `
function mostDays(stretches) {
  const total = [0], ready = [0], days = [0];
  for (let end = 1; end <= stretches.length; end++) {
    total.push(total[end - 1] + stretches[end - 1]);
    let cut = end - 1;
    while (cut > 0 && ready[cut] >= total[end]) cut--;
    ready.push(total[end] + total[end] - total[cut]);
    days.push(days[cut] + 1);
  }
  return days[stretches.length];
}
`,
    },
    {
      name: 'Searches an unsorted list',
      js: `
function mostDays(stretches) {
  const total = [0], ready = [0], days = [0];
  for (let end = 1; end <= stretches.length; end++) {
    total.push(total[end - 1] + stretches[end - 1]);
    let low = 0, high = end;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (ready[mid] <= total[end]) low = mid;
      else high = mid;
    }
    ready.push(total[end] + total[end] - total[low]);
    days.push(days[low] + 1);
  }
  return days[stretches.length];
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'Only trails longer than 2 billion show it, and with stretches of equal length the overflow happens to do no harm.',
      js: `
function mostDays(stretches) {
  const total = [0], ready = [0], days = [0];
  for (let end = 1; end <= stretches.length; end++) {
    total.push((total[end - 1] + stretches[end - 1]) | 0);
    let cut = end - 1;
    while (cut > 0 && ready[cut] > total[end]) cut--;
    ready.push((total[end] + total[end] - total[cut]) | 0);
    days.push(days[cut] + 1);
  }
  return days[stretches.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping as soon as it is allowed', text: 'It sounds good to end each day early, because more days seem to follow. But a stretch that is left over makes the next day longer, and from then on all days have to be as long. With 5, 1, 7, 7 it is better to walk 5 + 1 first.', wrong: 'Stops as early as possible', shows: { stretches: [5, 1, 7, 7] } },
    { title: 'Joining days from the end', text: 'Another idea goes backwards: if a day is longer than the one after it, join the two. That always gives a walk that is allowed, but joining can go too far. With 8, 5, 9 first 5 stands before 9, then 8 is longer than 5 and they make 13, which swallows the 9 as well.', wrong: 'Joins days from the end', shows: { stretches: [8, 5, 9] } },
    { title: 'Binary search over all huts', text: 'The `ready` numbers of all huts are not sorted, because a good night can make a later hut ready sooner than an earlier one. Only after the overtaken huts are thrown out does the order hold.', wrong: 'Searches an unsorted list', shows: { stretches: [6, 5, 2, 8] } },
    { title: 'Asking for more instead of at least as much', text: 'Days of the same length are allowed. So a hut may be used as soon as the total reaches its `ready` number, not one step later.', wrong: 'Wants each day to be longer', shows: { stretches: [5, 5, 5] } },
  ],
  questions: [
    { q: 'Why is the shortest last day also the plan with the most days?', a: 'Go backwards from the end. The shortest last day begins at the latest possible hut. From there the plan does the same again, and being further on never hurts, since every night that fits for an earlier hut fits for a later one too. So it passes at least as many nights as any other plan until it is back at the start.' },
    { q: 'Could I use a binary search instead of taking huts from the front?', a: 'Yes. In the queue the `ready` numbers are sorted, so you can search it and only remove huts at the back. That costs O(n log n). Removing at the front works because the total never falls.' },
    { q: 'What if distances could be zero or negative?', a: 'With zero nothing changes. With negative ones the total can fall, a hut that was ready is not ready any more, and the argument with the later night breaks down. Then you need the big table or another idea.' },
    { q: 'How do I get the days themselves?', a: 'Remember for each hut which night came before it, the `cut`. From the last hut you jump back from night to night until you are at the start.' },
    { q: 'What if every day has to be shorter than or equal to the one before?', a: 'Turn the list around. Walking the trail from its end, the days then never get shorter, and that is this question again.' },
  ],
  related: ['longest-increasing-subsequence', 'can-a-text-be-cut-into-words', 'cut-into-the-fewest-palindromes'],
}
