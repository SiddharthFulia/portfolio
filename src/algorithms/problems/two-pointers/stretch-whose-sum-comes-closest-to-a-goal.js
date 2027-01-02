const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const running = (changes) => changes.reduce((s, x) => (s.push(s.at(-1) + x), s), [0])
const between = (a, b) => (a < b ? [a, b - 1] : [b, a - 1])
const daysOf = ([a, b]) => (a === b ? `day ${a}` : `days ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const offBy = (change, goal) => (change === goal ? 'exactly the goal' : change > goal ? `${change - goal} too much` : `${goal - change} too little`)
const DAYS = { type: 'row', label: 'change on each day' }
const SORTED = { days: DAYS, sums: { type: 'row', label: 'money in the box', index: false }, after: { type: 'row', label: 'after so many days', index: false } }
// How far a stretch of days is away from the goal
const gapOf = ([a, b], { changes, goal }) => Math.abs(Math.abs(changes.slice(a, b + 1).reduce((s, x) => s + x, 0)) - goal)

// The usual mistakes differ in one line each. This is what they share
const walk = ({ start = '[0]', ends = 'a < b ? [a, b - 1] : [b, a - 1]', off = 'Math.abs(change - goal)', again = 'if (low === high) high++;' }) => `
function daysThatFit(changes, goal) {
  const sums = ${start};
  for (const x of ${start === '[0]' ? 'changes' : 'changes.slice(1)'}) sums.push(sums[sums.length - 1] + x);
  const order = sums.map((_, i) => i).sort((a, b) => sums[a] - sums[b]);
  let low = 0, high = ${again ? 1 : 0}, best = Infinity, days = [0, 0];
  while (high < sums.length) {
    const a = order[low]${start === '[0]' ? '' : ' + 1'}, b = order[high]${start === '[0]' ? '' : ' + 1'};
    const change = sums[order[high]] - sums[order[low]], off = ${off};
    if (off < best) {
      best = off;
      days = ${ends};
    }
    if (change < goal) high++;
    else low++;
    ${again}
  }
  return days;
}
`

export default {
  rank: 3011,
  title: 'Stretch whose sum comes closest to a goal',
  also: ['subarray with absolute sum closest to target', 'sub-sequence sum nearest to t', 'bound found', 'consecutive numbers closest to a sum'],
  level: 'hard',
  sections: ['arrays', 'sorting'],
  parts: { 'two-pointers': 'ends-of-a-stretch', arrays: 'best-subarray', sorting: 'sorted-neighbours' },
  tags: ['prefix sums', 'sorting', 'two pointers', 'binary search'],
  topics: ['arrays', 'sorting', 'searching'],
  about: 'Numbers go up and down. Find the days in a row whose sum, with or without a minus, is nearest to a given amount.',

  task: [
    '`changes` says by how much the money in a cash box changed on each day, from the first day to the last. Some days brought money in, on others money was taken out.',
    'Somebody remembers that over some days in a row the box changed by about `goal`. But nobody knows which days these were, or whether there was more money afterwards or less.',
    'Find the days that fit best: a stretch of at least one day whose sum, without its sign, comes as close to `goal` as possible. Return its first and its last day, counted from 0. If several stretches are equally close, return any of them.',
  ],
  call: {
    name: 'daysThatFit',
    takes: {
      changes: { type: 'int[]', label: 'Change on each day', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 },
      goal: { type: 'int', label: 'Remembered change', min: 0, max: 2000000000 },
    },
    gives: 'int[]',
  },
  same: (got, want, input) => Array.isArray(got) && got.length === 2 && got.every(Number.isInteger) && got[0] >= 0 && got[0] <= got[1] && got[1] < input.changes.length && gapOf(got, input) === gapOf(want, input),
  examples: [
    { in: { changes: [-8, 6, -7, -7, 2, -8], goal: 11 }, out: [2, 4], why: 'Days 2 to 4 make -7 - 7 + 2 = -12. Without the minus that is 12, only 1 away from 11. The best stretch with a plus is day 1 alone with 6.' },
    { in: { changes: [3, 5, 2], goal: 9 }, out: [0, 1], why: '3 + 5 = 8 is 1 away from 9. All three days make 10, which is just as close. So [0, 2] is right as well.' },
    { in: { changes: [6, -2, 5, -3, 4], goal: 0 }, out: [1, 3], why: '-2 + 5 - 3 = 0. After these three days there is exactly as much money in the box as before.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'There are about 20 billion stretches, too many to add up even if each one takes a single step.' },
    { is: 'Each change from -10,000 to 10,000, a goal from 0 to 2,000,000,000', so: 'All days together can make 2,000,000,000 or -2,000,000,000. A sum plus the goal does not fit into 32 bits.' },
  ],
  hints: [
    'How much money is in the box after each day, if it was empty at the beginning? Write these sums down. How do you get the change over some days from two of them?',
    'The sign of the change plays no part. So it does not matter either which of the two sums comes earlier. What may you do with the list of sums, then?',
    'In a sorted list take a smaller and a larger sum. If they lie too close to each other, which pointer has to move, and which one if they lie too far apart?',
  ],
  asks: {
    views: { days: DAYS },
    *steps({ changes, goal }) {
      const draw = (say, a, b, tone) => ({ say, vars: { goal }, days: { cells: changes, tone: a === undefined ? {} : { [tone]: range(a, b + 1) }, span: a === undefined ? {} : { stretch: [a, b, tone] } } })
      yield draw('Six days, counted from 0, and the change of the money on each of them. We look for a change of about 11.')
      yield draw('Days 0 and 1 make -8 + 6 = -2. Without the sign that is 2, far away from 11.', 0, 1, 'now')
      yield draw('Days 0 to 2 make -9. That is 2 away.', 0, 2, 'now')
      yield { say: 'The days 0, 1 and 5 would make -10, but they do not follow each other. That is not allowed.', days: { cells: changes, tone: { bad: [0, 1, 5] }, span: {} } }
      yield draw('Days 2 to 4 make -12. The minus does not matter, and 12 is only 1 away from 11.', 2, 4, 'good')
      yield draw('No other stretch comes as close. Return its first and its last day, [2, 4].', 2, 4, 'good')
    },
  },
  hidden: [
    { name: 'A single day', in: { changes: [-5], goal: 2 }, breaks: 'Taking no day at all. An empty stretch would be 2 away and the only day is 3 away, but at least one day is asked for.', catches: ['Takes no day at all', 'Gives the day after the last one'] },
    { name: 'All days together', in: { changes: [2, 3, 4, 1], goal: 10 }, breaks: 'Leaving out the sum before the first day, which is 0. Without it no stretch can begin on day 0.', catches: ['Forgets the 0 before the first day'] },
    { name: 'The first day alone', in: { changes: [8, 1, 1, 2], goal: 8 }, breaks: 'Leaving out the 0 in front once more. Only day 0 makes exactly 8, and all days behind it make 4.', catches: ['Forgets the 0 before the first day', 'Gives the day after the last one'] },
    { name: 'Money was only taken out', in: { changes: [-3, -4, -2], goal: 7 }, breaks: 'Looking for a sum of 7 only. Here -7 is what fits, and the smaller sum belongs to the later day.', catches: ['Looks only for a plus', 'Takes the ends in the order of the sums'] },
    { name: 'Back to where it was', in: { changes: [9, 5, -5, 8], goal: 0 }, breaks: 'Comparing a sum with itself. That gives 0 as well, but without a single day. Days 1 and 2 cancel each other out.', catches: ['Takes no day at all'] },
    { name: 'Just a little too much', in: { changes: [1, 12, 30], goal: 11 }, breaks: 'Keeping only sums up to the goal. 12 is 1 too much, and the best one below the goal is 1, which is 10 away.', catches: ['Never goes above the goal'] },
    { name: 'A loss before the right day', in: { changes: [8, -6, 7, -4], goal: 7 }, breaks: 'A window that lets go of days only while its sum is too large. It keeps the -6 and never looks at day 2 alone, which makes 7.', catches: ['Moves a window over the days'] },
    { name: 'A goal far out of reach', in: { changes: [10000, -10000, 10000], goal: 2000000000 }, breaks: 'Starting with a best distance that is too small, or answering only when the goal is met. No stretch makes more than 10,000.' },
    { name: 'Nothing ever changed', in: { changes: [0, 0, 0], goal: 5 }, breaks: 'Moving both pointers to the same place when all sums are equal. Every stretch is right here, but it has to have a day.' },
    { name: 'Largest size, more every day', size: 200000, make: (r, n) => ({ changes: Array(n).fill(10000), goal: 10000 * (n >> 1) }), want: ({ changes }) => [0, (changes.length >> 1) - 1], breaks: 'Adding up every stretch. There are 20 billion, and half of all days in a row make exactly 1,000,000,000.', catches: ['every-stretch'] },
    { name: 'Largest size, less every day', size: 200000, make: (r, n) => ({ changes: Array(n).fill(-10000), goal: 10000 * n }), want: ({ changes }) => [0, changes.length - 1], breaks: 'Sorting the sums and then taking the smaller one as the earlier one. Here it is the last, and only all days together fit.', catches: ['every-stretch', 'Looks only for a plus', 'Takes the ends in the order of the sums', 'Forgets the 0 before the first day'] },
    { name: 'Largest size, only two different sums', size: 200000, make: (r, n) => ({ changes: range(0, n).map((i) => (i % 2 ? -1 : 1)), goal: 5 }), want: () => [0, 0], breaks: 'A pointer that waits for the next different sum. The box holds 0 or 1 all the time, each of them 100,000 times.', catches: ['every-stretch'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing each pair of sums. With sorted sums one walk over them is enough.', catches: ['every-stretch'] },
  ],
  random: (r, n = r.int(1, 8)) => (n > 8 ? { changes: r.ints(n, -10000, 10000), goal: r.int(0, 3000000) } : { changes: r.ints(n, -9, 9), goal: r.int(0, 20) }),
  worst: (n) => ({ changes: range(0, n).map((i) => ((i * 7919) % 2001) - 1000), goal: 1500 }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Add up every stretch of days',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each first day the last day goes through all days from there on. The sum is carried along, so each of the n · (n + 1) / 2 stretches takes one addition.',
      idea: [
        'Choose the first day. Then add one day after the other and look at the sum each time: how far is it from the goal when you leave out its sign?',
        'If it is closer than the best stretch so far, keep the two days.',
      ],
      right: 'A stretch is given by its first and its last day. All pairs of these come up once, and for each the true sum is compared. So the closest one cannot be missed.',
      use: 'For some thousand days. It needs no extra memory and no thought about the signs.',
      views: { days: DAYS, sums: { type: 'row', label: 'sum when the stretch ends here', index: false } },
      *steps({ changes, goal }) {
        const n = changes.length
        let best = Infinity, days = [0, 0]
        yield { at: 'begin', say: 'Choose the first day, then add the days behind it one by one.', vars: { goal, best: '–' }, days: { cells: changes }, sums: { cells: changes.map(() => '') } }
        for (let first = 0; first < n; first++) {
          const sums = running(changes.slice(first)).slice(1), offs = sums.map((s) => Math.abs(Math.abs(s) - goal)), off = Math.min(...offs), k = offs.indexOf(off), better = off < best
          if (better) { best = off; days = [first, first + k] }
          yield { at: ['add', ...(better ? ['keep'] : [])], say: `From day ${first} on: ${list(sums)}. ${sums.length > 1 ? `The nearest is ${sums[k]}, ` : 'That is '}${off ? `${off} away from the goal` : 'exactly the goal'}${better ? ', the best so far.' : '.'}`, vars: { goal, best }, days: { cells: changes, tone: { [better ? 'good' : 'now']: range(first, first + k + 1), gone: range(0, first) } }, sums: { cells: [...range(0, first).map(() => ''), ...sums], tone: { [better ? 'good' : 'now']: [first + k] } } }
        }
        yield { at: 'end', say: `Every stretch was looked at. The closest one is ${daysOf(days)}.`, vars: { goal, best }, days: { cells: changes, tone: { good: range(days[0], days[1] + 1) } }, sums: { cells: changes.map(() => '') } }
        return days
      },
      code: {
        python: `
def days_that_fit(changes, goal):
    best, days = float("inf"), [0, 0]                     #@ begin
    for first in range(len(changes)):
        total = 0
        for last in range(first, len(changes)):
            total += changes[last]                        #@ add
            off = abs(abs(total) - goal)                  #@ add
            if off < best:
                best, days = off, [first, last]           #@ keep
    return days                                           #@ end
`,
        js: `
function daysThatFit(changes, goal) {
  let best = Infinity, days = [0, 0];                     //@ begin
  for (let first = 0; first < changes.length; first++) {
    let total = 0;
    for (let last = first; last < changes.length; last++) {
      total += changes[last];                             //@ add
      const off = Math.abs(Math.abs(total) - goal);       //@ add
      if (off < best) {
        best = off;                                       //@ keep
        days = [first, last];                             //@ keep
      }
    }
  }
  return days;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] daysThatFit(int[] changes, int goal) {
    int best = Integer.MAX_VALUE;                         //@ begin
    int[] days = {0, 0};                                  //@ begin
    for (int first = 0; first < changes.length; first++) {
      int total = 0;
      for (int last = first; last < changes.length; last++) {
        total += changes[last];                           //@ add
        int off = Math.abs(Math.abs(total) - goal);       //@ add
        if (off < best) {
          best = off;                                     //@ keep
          days = new int[] {first, last};                 //@ keep
        }
      }
    }
    return days;                                          //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> daysThatFit(const vector<int>& changes, int goal) {
  const int n = changes.size();
  int best = INT_MAX;                                     //@ begin
  vector<int> days = {0, 0};                              //@ begin
  for (int first = 0; first < n; first++) {
    int total = 0;
    for (int last = first; last < n; last++) {
      total += changes[last];                             //@ add
      int off = abs(abs(total) - goal);                   //@ add
      if (off < best) {
        best = off;                                       //@ keep
        days = {first, last};                             //@ keep
      }
    }
  }
  return days;                                            //@ end
}
`,
      },
    },
    {
      id: 'search-the-other-sum',
      name: 'Sort the sums, search a partner for each',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting n + 1 sums takes n log n steps, and so do the searches: one for each sum, with about 18 looks for 200,000 days.',
      idea: [
        'Write down how much money is in the box before the first day, that is 0, and after each day. The change over some days is the difference of two of these sums.',
        'Without its sign the difference is the same whichever sum comes first. So the order of the days is not needed while you search, and the sums can be sorted. Each keeps a note after how many days it was reached.',
        'Now each sum `s` looks for a larger one as close to `s + goal` as possible. Binary search finds the first that is not smaller. The best partner is this one or its neighbour just before.',
      ],
      right: 'Any stretch gives two different places in the list of sums, and any two places give a stretch of at least one day. So nothing is lost by looking at pairs of places. The smaller sum of the best pair has its turn, and in a sorted list the nearest value to a number lies right before or right behind the place where the number would stand.',
      use: 'When several goals are asked for with the same days. The sorted sums stay, and each goal needs only the searches.',
      views: SORTED,
      *steps({ changes, goal }) {
        const sums = running(changes), order = sums.map((_, i) => i).sort((a, b) => sums[a] - sums[b]), s = order.map((p) => sums[p]), n = changes.length
        let best = Infinity, days = [0, 0]
        yield { at: 'sums', say: 'Begin with an empty box and write down how much is in it after each day.', vars: { goal, best: '–' }, days: { cells: changes }, sums: { cells: sums }, after: { cells: range(0, n + 1) } }
        yield { at: 'sort', say: 'The change over some days is the difference of two sums. Its sign does not matter, so sort them.', vars: { goal, best: '–' }, days: { cells: changes }, sums: { cells: s }, after: { cells: order } }
        for (let low = 0; low < n; low++) {
          const target = s[low] + goal, at = s.findIndex((x, i) => i > low && x >= target), high = at < 0 ? n + 1 : at
          const near = [high - 1, high].filter((k) => k > low && k <= n), offs = near.map((k) => Math.abs(s[k] - s[low] - goal)), off = Math.min(...offs), k = near[offs.indexOf(off)], better = off < best, pair = between(order[low], order[k])
          if (better) { best = off; days = pair }
          yield { at: ['search', 'measure', ...(better ? ['keep'] : [])], say: `${s[low]} looks for ${target}. ${near.length === 2 ? `Next to that place lie ${s[near[0]]} and ${s[near[1]]}. ` : ''}${s[k]} is ${off ? `${off} away` : 'exactly that'}${better ? `: ${daysOf(pair)}, the best so far.` : `, no better than ${best}.`}`, vars: { goal, best }, days: { cells: changes, tone: { [better ? 'good' : 'pair']: range(pair[0], pair[1] + 1) } }, sums: { cells: s, at: { low }, tone: { now: [low], pair: near.filter((x) => x !== k), [better ? 'good' : 'kept']: [k] } }, after: { cells: order, tone: { now: [low], [better ? 'good' : 'kept']: [k] } } }
        }
        yield { at: 'end', say: `Every sum had its turn. The closest change belongs to ${daysOf(days)}.`, vars: { goal, best }, days: { cells: changes, tone: { good: range(days[0], days[1] + 1) } }, sums: { cells: s }, after: { cells: order } }
        return days
      },
      code: {
        python: `
from bisect import bisect_left
from itertools import accumulate


def days_that_fit(changes, goal):
    sums = [0, *accumulate(changes)]                      #@ sums
    order = sorted(range(len(sums)), key=lambda i: sums[i])  #@ sort
    ranked = [sums[i] for i in order]                     #@ sort
    best, days = float("inf"), [0, 0]
    for low in range(len(sums) - 1):
        high = bisect_left(ranked, ranked[low] + goal, low + 1)  #@ search
        for k in (high - 1, high):
            if low < k < len(sums):
                off = abs(ranked[k] - ranked[low] - goal) #@ measure
                if off < best:
                    a, b = sorted((order[low], order[k])) #@ keep
                    best, days = off, [a, b - 1]          #@ keep
    return days                                           #@ end
`,
        js: `
function daysThatFit(changes, goal) {
  const n = changes.length, sums = [0];                   //@ sums
  for (let i = 0; i < n; i++) sums.push(sums[i] + changes[i]);  //@ sums
  const order = sums.map((_, i) => i).sort((a, b) => sums[a] - sums[b]);  //@ sort
  const ranked = order.map((i) => sums[i]);               //@ sort
  let best = Infinity, days = [0, 0];
  for (let low = 0; low < n; low++) {
    const high = firstAtLeast(ranked, ranked[low] + goal, low + 1);  //@ search
    for (let k = high - 1; k <= high; k++) {
      if (k <= low || k > n) continue;
      const off = Math.abs(ranked[k] - ranked[low] - goal);  //@ measure
      if (off < best) {
        const a = order[low], b = order[k];               //@ keep
        best = off;                                       //@ keep
        days = a < b ? [a, b - 1] : [b, a - 1];           //@ keep
      }
    }
  }
  return days;                                            //@ end
}

function firstAtLeast(ranked, value, place) {
  let left = place, right = ranked.length;
  while (left < right) {
    const middle = (left + right) >> 1;
    if (ranked[middle] >= value) right = middle;
    else left = middle + 1;
  }
  return left;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] daysThatFit(int[] changes, int goal) {
    int n = changes.length;                               //@ sums
    int[] sums = new int[n + 1];                          //@ sums
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];  //@ sums
    Integer[] order = new Integer[n + 1];                 //@ sort
    for (int i = 0; i <= n; i++) order[i] = i;            //@ sort
    Arrays.sort(order, Comparator.comparingInt(i -> sums[i]));  //@ sort
    long best = Long.MAX_VALUE;
    int[] days = {0, 0};
    for (int low = 0; low < n; low++) {
      long smaller = sums[order[low]];
      int high = firstAtLeast(sums, order, smaller + goal, low + 1);  //@ search
      for (int k = high - 1; k <= high; k++) {
        if (k <= low || k > n) continue;
        long off = Math.abs(sums[order[k]] - smaller - goal);  //@ measure
        if (off < best) {
          int a = order[low], b = order[k];               //@ keep
          best = off;                                     //@ keep
          days = a < b ? new int[] {a, b - 1} : new int[] {b, a - 1};  //@ keep
        }
      }
    }
    return days;                                          //@ end
  }

  static int firstAtLeast(int[] sums, Integer[] order, long value, int place) {
    int left = place, right = order.length;
    while (left < right) {
      int middle = (left + right) / 2;
      if (sums[order[middle]] >= value) right = middle;
      else left = middle + 1;
    }
    return left;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

vector<int> daysThatFit(const vector<int>& changes, int goal) {
  const int n = changes.size();                           //@ sums
  vector<long long> sums(n + 1);                          //@ sums
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];  //@ sums
  vector<int> order(n + 1);                               //@ sort
  iota(order.begin(), order.end(), 0);                    //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return sums[a] < sums[b]; });  //@ sort
  long long best = LLONG_MAX;
  vector<int> days = {0, 0};
  for (int low = 0; low < n; low++) {
    long long target = sums[order[low]] + goal;           //@ search
    auto place = lower_bound(order.begin() + low + 1, order.end(), target,  //@ search
                             [&](int i, long long value) { return sums[i] < value; });  //@ search
    int high = place - order.begin();                     //@ search
    for (int k = high - 1; k <= high; k++) {
      if (k <= low || k > n) continue;
      long long off = llabs(sums[order[k]] - target);     //@ measure
      if (off < best) {
        int a = min(order[low], order[k]), b = max(order[low], order[k]);  //@ keep
        best = off;                                       //@ keep
        days = {a, b - 1};                                //@ keep
      }
    }
  }
  return days;                                            //@ end
}
`,
      },
    },
    {
      id: 'walk-over-sorted-sums',
      name: 'Walk over the sorted sums with two pointers',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each step moves one of the two pointers to the right, and neither ever goes back. That is at most 2 · n steps. What takes time is sorting the sums.',
      idea: [
        'Again write down how much is in the box before the first day and after each day, and sort these sums. Two of them differ by the change over the days in between.',
        'Let `low` point at a smaller sum and `high` at a larger one. If their difference is below the goal, only a larger `high` can help. If it is not, a larger `high` makes it worse, so `low` moves on.',
        'The two must never point at the same place, because between a sum and itself there is no day.',
      ],
      right: 'Say the difference is still below the goal when `low` and `high` meet the sums x and y. Then x with any sum before y would be even smaller, so no pair that is skipped is closer. If the difference has reached the goal, x with any sum behind y only gets further away, so x is done. In both cases one sum can be left behind, and the best pair is looked at on the way.',
      use: 'The usual choice for stretches with negative numbers when only the size of the sum counts.',
      views: SORTED,
      *steps({ changes, goal }) {
        const sums = running(changes), order = sums.map((_, i) => i).sort((a, b) => sums[a] - sums[b]), s = order.map((p) => sums[p]), n = changes.length
        let best = Infinity, days = [0, 0], low = 0, high = 1
        yield { at: 'sums', say: 'Begin with an empty box and write down how much is in it after each day.', vars: { goal, best: '–' }, days: { cells: changes }, sums: { cells: sums }, after: { cells: range(0, n + 1) } }
        yield { at: ['sort', 'begin'], say: 'Two sums differ by the change over the days between them. Which one is earlier does not matter, so sort them.', vars: { goal, best: '–' }, days: { cells: changes }, sums: { cells: s, at: { low, high } }, after: { cells: order } }
        while (high <= n) {
          const change = s[high] - s[low], off = Math.abs(change - goal), better = off < best, pair = between(order[low], order[high]), less = change < goal, meet = !less && low + 1 === high
          if (better) { best = off; days = pair }
          const tone = better ? 'good' : 'now', next = less ? (high < n ? 'Move high on.' : 'No larger sum is left.') : meet ? 'Move low on, and high too, so that they stay apart.' : 'Move low on.'
          yield { at: ['measure', ...(better ? ['keep'] : []), less ? 'more' : 'less', ...(meet ? ['apart'] : [])], say: `From ${s[low]} to ${s[high]} it is ${change}, ${offBy(change, goal)}${better ? '. That is the best so far' : ''}. ${next}`, vars: { goal, best }, days: { cells: changes, tone: { [tone]: range(pair[0], pair[1] + 1) } }, sums: { cells: s, at: { low, high }, tone: { [tone]: [low, high], gone: range(0, low) } }, after: { cells: order, tone: { [tone]: [low, high], gone: range(0, low) } } }
          if (less) high++
          else low++
          if (low === high) high++
        }
        const [a, b] = [days[0], days[1] + 1].map((p) => order.indexOf(p))
        yield { at: 'end', say: `The walk is over. The closest change belongs to ${daysOf(days)}, so return [${days.join(', ')}].`, vars: { goal, best }, days: { cells: changes, tone: { good: range(days[0], days[1] + 1) } }, sums: { cells: s, tone: { good: [a, b] } }, after: { cells: order, tone: { good: [a, b] } } }
        return days
      },
      code: {
        python: `
from itertools import accumulate


def days_that_fit(changes, goal):
    sums = [0, *accumulate(changes)]                      #@ sums
    order = sorted(range(len(sums)), key=lambda i: sums[i])  #@ sort
    low, high = 0, 1                                      #@ begin
    best, days = float("inf"), [0, 0]                     #@ begin
    while high < len(order):
        change = sums[order[high]] - sums[order[low]]     #@ measure
        off = abs(change - goal)                          #@ measure
        if off < best:
            a, b = sorted((order[low], order[high]))      #@ keep
            best, days = off, [a, b - 1]                  #@ keep
        if change < goal:
            high += 1                                     #@ more
        else:
            low += 1                                      #@ less
        if low == high:
            high += 1                                     #@ apart
    return days                                           #@ end
`,
        js: `
function daysThatFit(changes, goal) {
  const sums = [0];                                       //@ sums
  for (let i = 0; i < changes.length; i++) sums.push(sums[i] + changes[i]);  //@ sums
  const order = sums.map((_, i) => i).sort((a, b) => sums[a] - sums[b]);  //@ sort
  let low = 0, high = 1;                                  //@ begin
  let best = Infinity, days = [0, 0];                     //@ begin
  while (high < order.length) {
    const change = sums[order[high]] - sums[order[low]];  //@ measure
    const off = Math.abs(change - goal);                  //@ measure
    if (off < best) {
      const a = order[low], b = order[high];              //@ keep
      best = off;                                         //@ keep
      days = a < b ? [a, b - 1] : [b, a - 1];             //@ keep
    }
    if (change < goal) high++;                            //@ more
    else low++;                                           //@ less
    if (low === high) high++;                             //@ apart
  }
  return days;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] daysThatFit(int[] changes, int goal) {
    int n = changes.length;                               //@ sums
    int[] sums = new int[n + 1];                          //@ sums
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];  //@ sums
    Integer[] order = new Integer[n + 1];                 //@ sort
    for (int i = 0; i <= n; i++) order[i] = i;            //@ sort
    Arrays.sort(order, Comparator.comparingInt(i -> sums[i]));  //@ sort
    int low = 0, high = 1;                                //@ begin
    int best = Integer.MAX_VALUE;                         //@ begin
    int[] days = {0, 0};                                  //@ begin
    while (high <= n) {
      int change = sums[order[high]] - sums[order[low]];  //@ measure
      int off = Math.abs(change - goal);                  //@ measure
      if (off < best) {
        int a = order[low], b = order[high];              //@ keep
        best = off;                                       //@ keep
        days = a < b ? new int[] {a, b - 1} : new int[] {b, a - 1};  //@ keep
      }
      if (change < goal) high++;                          //@ more
      else low++;                                         //@ less
      if (low == high) high++;                            //@ apart
    }
    return days;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

vector<int> daysThatFit(const vector<int>& changes, int goal) {
  const int n = changes.size();                           //@ sums
  vector<int> sums(n + 1);                                //@ sums
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];  //@ sums
  vector<int> order(n + 1);                               //@ sort
  iota(order.begin(), order.end(), 0);                    //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return sums[a] < sums[b]; });  //@ sort
  int low = 0, high = 1;                                  //@ begin
  int best = INT_MAX;                                     //@ begin
  vector<int> days = {0, 0};                              //@ begin
  while (high <= n) {
    int change = sums[order[high]] - sums[order[low]];    //@ measure
    int off = abs(change - goal);                         //@ measure
    if (off < best) {
      int a = min(order[low], order[high]), b = max(order[low], order[high]);  //@ keep
      best = off;                                         //@ keep
      days = {a, b - 1};                                  //@ keep
    }
    if (change < goal) high++;                            //@ more
    else low++;                                           //@ less
    if (low == high) high++;                              //@ apart
  }
  return days;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Moves a window over the days',
      js: `
function daysThatFit(changes, goal) {
  let first = 0, total = 0, best = Infinity, days = [0, 0];
  const look = (last) => {
    const off = Math.abs(Math.abs(total) - goal);
    if (off < best) {
      best = off;
      days = [first, last];
    }
  };
  for (let last = 0; last < changes.length; last++) {
    total += changes[last];
    look(last);
    while (Math.abs(total) > goal && first < last) {
      total -= changes[first++];
      look(last);
    }
  }
  return days;
}
`,
    },
    { name: 'Forgets the 0 before the first day', js: walk({ start: '[changes[0]]' }) },
    { name: 'Looks only for a plus', js: walk({ off: 'a < b ? Math.abs(change - goal) : change + goal' }) },
    { name: 'Takes no day at all', js: walk({ again: '' }) },
    { name: 'Takes the ends in the order of the sums', js: walk({ ends: '[a, b - 1]' }) },
    { name: 'Gives the day after the last one', js: walk({ ends: 'a < b ? [a, b] : [b, a]' }) },
    { name: 'Never goes above the goal', js: walk({ off: 'change > goal ? Infinity : goal - change' }) },
  ],
  mistakes: [
    { title: 'A window for numbers with a minus', text: 'Letting go of the first day when the sum is too large only works if every day makes the sum larger. Here a day can take money out, so a longer stretch may have a smaller sum. The window holds on to a day that it should let go, or lets go too early.', wrong: 'Moves a window over the days', shows: { changes: [9, -2, 5], goal: 5 } },
    { title: 'The 0 before the first day is missing', text: 'The change over some days is the sum after the last of them minus the sum before the first. For a stretch that begins on day 0, this second sum is 0. It has to be in the list.', wrong: 'Forgets the 0 before the first day', shows: { changes: [7, 2], goal: 9 } },
    { title: 'Both pointers at the same sum', text: 'The difference between a sum and itself is 0, and for a small goal that looks like the best answer. But there is no day in between. Keep the pointers at least one place apart.', wrong: 'Takes no day at all', shows: { changes: [5, 6], goal: 1 } },
    { title: 'The smaller sum need not be the earlier one', text: 'After sorting, the smaller sum can belong to a later day. Then the two places have to be swapped before they become the first and the last day.', wrong: 'Takes the ends in the order of the sums', shows: { changes: [3, -8], goal: 8 } },
    { title: 'One day too far', text: 'Sum number `b`, counted from 0, stands for the money after `b` days. The last of these days has the number `b - 1`, because the days are counted from 0 as well.', wrong: 'Gives the day after the last one', shows: { changes: [4, 1, 1], goal: 4 } },
  ],
  questions: [
    { q: 'What if the sign counts, so only a sum near +goal is right?', a: 'Then the earlier sum has to be the one that is subtracted, and sorting all sums at once loses that. Walk through the days, keep the sums so far in a sorted set and look for the one nearest to the current sum minus the goal. That takes O(n log n) as well.' },
    { q: 'Could I use a hash map, as for a stretch with a given sum?', a: 'A hash map answers whether an exact value is there. Here the nearest value is asked for, and for that you need an order. If the goal is always met exactly, the hash map is enough.' },
    { q: 'How do I answer many goals for the same days?', a: 'Sort the sums once and keep the list with its day numbers. Each goal then costs one walk with the two pointers, which is O(n), and no sorting.' },
    { q: 'Is a walk with two pointers still right if many sums are equal?', a: 'Yes. Equal sums lie next to each other, and their difference is 0. Two places with the same sum are still two places, so there is at least one day between them.' },
  ],
  related: ['three-numbers-closest-to-a-target', 'count-stretches-with-given-sum', 'shortest-stretch-with-enough-sum', 'smallest-difference-between-two-lists', 'sum-of-a-range-many-questions'],
}
