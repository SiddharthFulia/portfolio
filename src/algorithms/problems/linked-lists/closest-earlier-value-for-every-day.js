const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FAR = 5000000000
const shown = (x) => (x === FAR ? '' : x)

export default {
  rank: 9018,
  title: 'Closest earlier value for every day',
  also: ['smallest difference to an earlier element', 'nearest previous value', 'predecessor and successor offline', 'delete from a sorted linked list in reverse'],
  level: 'hard',
  sections: ['sorting', 'search-trees'],
  parts: { 'linked-lists': 'neighbours-that-change' },
  tags: ['sorting', 'linked list', 'offline queries'],
  topics: ['linked-lists', 'sorting'],
  about: 'For each day find out how close its number comes to that of any day before it, without comparing all pairs.',

  task: [
    'A gauge in a lake notes every day at noon how high the water stands: a positive number above the usual mark, a negative one below it. The list `days` holds these numbers, the oldest first.',
    'The warden wants to say how unusual each level was. For every day return the smallest difference between its number and the number of **any earlier** day. Two equal numbers have the difference 0.',
    'The first day has no day before it. Its answer is -1.',
  ],
  call: {
    name: 'closestBefore',
    takes: { days: { type: 'int[]', label: 'Water level of each day', min: -2000000000, max: 2000000000, least: 1, upTo: 150000, most: 8 } },
    gives: 'long[]',
  },
  examples: [
    { in: { days: [31, 12, 25, 40, 14] }, out: [-1, 19, 6, 9, 2], why: 'The 25 is closest to 31, not to the 12 of the day before. The 12 gets 19, because only the 31 is older. That a 14 will come does not help it.' },
    { in: { days: [8, 3, 8, -1] }, out: [-1, 5, 0, 4], why: 'The second 8 was there before, so its difference is 0. The closest to -1 is the 3, and from -1 to 3 it is 4.' },
    { in: { days: [6] }, out: [-1], why: 'A single day, and nothing before it.' },
  ],
  limits: [
    { is: '1 to 150,000 days', so: 'Comparing each day with all before it makes more than 11 billion comparisons.' },
    { is: 'Each number between -2,000,000,000 and 2,000,000,000', so: 'A difference can be 4,000,000,000. That is more than 32 bits hold.' },
  ],
  hints: [
    'Put all numbers into sorted order. Which ones can be the closest to a given number there?',
    'In sorted order only the two neighbours count, but some neighbours belong to later days. For which day is that certainly not so?',
    'Begin with the last day: all others are earlier. Once it has its answer, nobody needs it any more, so it can leave the row.',
  ],
  asks: {
    views: { days: { type: 'row', label: 'water levels' }, closest: { type: 'row', label: 'smallest difference to an earlier day', index: false } },
    *steps({ days }) {
      const draw = (say, tone, done, mark = {}) => ({ say, days: { cells: days, tone }, closest: { cells: [-1, 19, 6, 9, 2].map((x, i) => (i < done ? x : '')), tone: mark } })
      yield draw('Five days, the oldest on the left. For each one we look for the closest number among the days before it.', {}, 0)
      yield draw('Nothing was before the first day, so it gets -1.', { now: [0] }, 1, { good: [0] })
      yield draw('12 can only look back at 31. The difference is 19.', { now: [1], pair: [0] }, 2, { good: [1] })
      yield draw('14 would be much closer to 12, but it comes later. Later days do not count.', { now: [1], bad: [4] }, 2)
      yield draw('25 has two earlier days. 31 is 6 away, 12 is 13 away. The smaller one counts: 6.', { now: [2], good: [0], bad: [1] }, 3, { good: [2] })
      yield draw('40 is 9 away from 31, and 14 is 2 away from 12. Return all five differences.', { now: [3, 4], good: [0, 1] }, 5, { good: [3, 4] })
    },
  },
  hidden: [
    { name: 'The first noon', in: { days: [-4] }, breaks: 'Code that compares with something that is not there. One day has no earlier one, so the list holds only a -1, not a 0.' },
    { name: 'The closest one is still to come', in: { days: [10, 50, 49] }, breaks: 'Sorting all days and comparing with both neighbours. Beside the 50 stands the 49 of the day after, and it does not count yet.', catches: ['Lets later days count as well'] },
    { name: 'An old number comes back', in: { days: [5, 9, 5] }, breaks: 'A store that keeps every number only once and then looks at its neighbours. The second 5 has an equal one before it: 0, not 4.', catches: ['Keeps equal numbers only once'] },
    { name: 'The lake falls every day', in: { days: [9, 7, 4, 0] }, breaks: 'Looking only for the closest smaller number. Here the water stood higher on all earlier days, so the closest one is always the next larger.', catches: ['Looks only at the smaller neighbour'] },
    { name: 'From one end to the other', in: { days: [-2000000000, 2000000000] }, breaks: 'A difference kept in 32 bits, or a search that begins with 2,147,483,647 as its largest value. Here the difference is 4,000,000,000.', catches: ['Begins with the largest 32-bit number'] },
    { name: 'A long way back', in: { days: [20, 90, 60, 75, 21, 89] }, breaks: 'Comparing with the last day or the last few. The 21 belongs to the very first day and the 89 to the second.', catches: ['Compares only with the day before'] },
    { name: 'Below and above zero', in: { days: [-3, 4, -1, 2] }, breaks: 'Code that drops the signs. Then the 2 would be only 1 away from the -3. In truth the 4 is the closest to it, 2 away.', catches: ['Looks only at the smaller neighbour', 'Lets later days count as well'] },
    { name: 'Largest size, every day the same', size: 150000, make: (r, n) => ({ days: Array(n).fill(-7) }), want: ({ days }) => days.map((_, i) => (i ? 0 : -1)), breaks: 'Comparing every day with all before it. And where equal numbers are kept once, there is no neighbour left at all.', catches: ['compare-all', 'Keeps equal numbers only once'] },
    { name: 'Largest size, closing in', size: 150000, make: 'worst', breaks: 'Walking through the sorted row from one end to find a place. Each new day belongs right in the middle, after up to 75,000 steps.', catches: ['compare-all', 'Compares only with the day before', 'Lets later days count as well'] },
    { name: 'Largest size, by chance', size: 150000, make: 'random', breaks: 'Any way that looks at each pair of days: more than 11 billion comparisons.', catches: ['compare-all', 'Compares only with the day before', 'Lets later days count as well', 'Looks only at the smaller neighbour'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ days: n > 8 ? r.ints(n, -2000000000, 2000000000) : r.ints(n, -6, r.pick([6, 20])) }),
  worst: (n) => ({ days: range(0, n).map((i) => (i % 2 ? 1 : -1) * (1000000000 - i * 1000)) }),

  approaches: [
    {
      id: 'compare-all',
      name: 'Compare with every day before',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The last of 150,000 days alone is compared with 149,999 others. All days together need n · (n − 1) / 2 comparisons. The answers themselves are not counted as memory.',
      idea: 'Take each day in turn and go through all days before it. Keep the smallest difference seen so far and write it down at the end.',
      right: 'The inner loop stops just before the day itself. So every earlier day is compared and no later one, and the smallest of all these differences is what the question asks for.',
      use: 'For a few thousand days, and to check the other two ways.',
      views: { days: { type: 'row', label: 'days' }, closest: { type: 'row', label: 'closest', index: false } },
      *steps({ days }) {
        const closest = days.map(() => '')
        closest[0] = -1
        yield { at: 'first', say: 'The first day has nothing to be compared with. It gets -1.', vars: {}, days: { cells: days, tone: { now: [0] } }, closest: { cells: closest, tone: { good: [0] } } }
        for (let day = 1; day < days.length; day++) {
          let at = 0
          for (let e = 1; e < day; e++) if (Math.abs(days[day] - days[e]) < Math.abs(days[day] - days[at])) at = e
          closest[day] = Math.abs(days[day] - days[at])
          yield { at: ['look', 'write'], say: day === 1 ? `${days[1]} has one day to look back at: ${days[0]}. The difference is ${closest[1]}.` : `Compare ${days[day]} with ${day === 2 ? 'both' : `all ${day}`} days before it. The closest is ${days[at]}, ${closest[day]} away.`, vars: { day, best: closest[day] }, days: { cells: days, at: { day }, tone: { kept: range(0, day), now: [day], good: [at] } }, closest: { cells: closest, tone: { good: [day] } } }
        }
        const n = days.length
        yield { at: 'end', say: n === 1 ? 'There is no other day. Return the list.' : `All ${n} days have their answer, after ${n * (n - 1) / 2} ${n === 2 ? 'comparison' : 'comparisons'}.`, vars: {}, days: { cells: days }, closest: { cells: closest, tone: { good: range(0, n) } } }
        return closest
      },
      code: {
        python: `
def closest_before(days):
    closest = [-1] * len(days)              #@ first
    for day in range(1, len(days)):
        best = 5_000_000_000
        for earlier in range(day):          #@ look
            gap = abs(days[day] - days[earlier])   #@ look
            if gap < best:                  #@ look
                best = gap                  #@ look
        closest[day] = best                 #@ write
    return closest                          #@ end
`,
        js: `
function closestBefore(days) {
  const closest = Array(days.length).fill(-1);          //@ first
  for (let day = 1; day < days.length; day++) {
    let best = Infinity;
    for (let earlier = 0; earlier < day; earlier++) {   //@ look
      const gap = Math.abs(days[day] - days[earlier]);  //@ look
      if (gap < best) best = gap;                       //@ look
    }
    closest[day] = best;                                //@ write
  }
  return closest;                                       //@ end
}
`,
        java: `
class Solution {
  static long[] closestBefore(int[] days) {
    long[] closest = new long[days.length];
    closest[0] = -1;                                        //@ first
    for (int day = 1; day < days.length; day++) {
      long best = Long.MAX_VALUE;
      for (int earlier = 0; earlier < day; earlier++) {     //@ look
        long gap = Math.abs((long) days[day] - days[earlier]);   //@ look
        if (gap < best) best = gap;                         //@ look
      }
      closest[day] = best;                                  //@ write
    }
    return closest;                                         //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<long long> closestBefore(vector<int>& days) {
  int n = days.size();
  vector<long long> closest(n, -1);                      //@ first
  for (int day = 1; day < n; day++) {
    long long best = LLONG_MAX;
    for (int earlier = 0; earlier < day; earlier++) {    //@ look
      long long gap = llabs((long long)days[day] - days[earlier]);   //@ look
      if (gap < best) best = gap;                        //@ look
    }
    closest[day] = best;                                 //@ write
  }
  return closest;                                        //@ end
}
`,
      },
    },
    {
      id: 'merge-halves',
      name: 'Merge sorted groups of days',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The groups double in every round, so 150,000 days need 18 rounds. One round touches each day once. The second order needs room for n numbers.',
      idea: [
        'Sort the days by merging, as in merge sort: groups of 1 become groups of 2, then of 4, and so on. Two groups that are merged lie side by side in time, so every day of the left group is earlier than every day of the right group.',
        'When a day of the right group gets its place, the closest two of the left group are known without a search: the one placed last and the one that comes next. Compare with these two.',
      ],
      right: 'Take any two days. At first they are in different groups, at the end in the same one, so there is exactly one merge in which the older lies left and the younger right. All earlier days are therefore met, spread over the rounds. And within one sorted left group no other number can be closer than the two between which the new day falls.',
      use: 'When all days are known from the start and you want plain arrays without arrows. Many questions about pairs “earlier and smaller” can be answered during a merge.',
      views: { order: { type: 'row', label: 'days, sorted inside each group', index: false }, closest: { type: 'row', label: 'closest' } },
      *steps({ days }) {
        const n = days.length
        let order = range(0, n)
        const closest = days.map((_, i) => (i ? FAR : -1))
        const row = (list, span, tone = {}) => ({ cells: list.map((d) => days[d]), ids: list.map((d) => `d${d}`), span, tone })
        yield { at: 'begin', say: n === 1 ? 'One day is one group. It has no earlier day and gets -1.' : 'Every day is a group of its own. The first one has no earlier day and gets -1.', vars: { width: 1 }, order: row(order, {}), closest: { cells: closest.map(shown), tone: { good: [0] } } }
        for (let width = 1; width < n; width *= 2) {
          const merged = []
          for (let start = 0; start < n; start += 2 * width) {
            const left = order.slice(start, start + width), right = order.slice(start + width, start + 2 * width)
            let i = 0
            const span = { left: [start, start + left.length - 1], right: [start + width, start + width + right.length - 1] }
            for (const [j, day] of right.entries()) {
              const first = i
              while (i < left.length && days[left[i]] <= days[day]) merged.push(left[i++])
              const low = i > 0 ? left[i - 1] : -1, high = i < left.length ? left[i] : -1, old = closest[day]
              const byLow = low >= 0 && days[day] - days[low] < closest[day]
              if (byLow) closest[day] = days[day] - days[low]
              const byHigh = high >= 0 && days[high] - days[day] < closest[day]
              if (byHigh) closest[day] = days[high] - days[day]
              merged.push(day)
              const place = low < 0 ? `below ${days[high]}, the smallest on the left` : high < 0 ? `${days[day] > days[low] ? 'above' : 'behind the equal'} ${days[low]}, the largest on the left` : `between ${days[low]} and ${days[high]} of the left group`
              const then = old === FAR ? `Its difference is ${closest[day]}.` : closest[day] < old ? `${old} becomes ${closest[day]}.` : `Its ${old} stays.`
              yield { at: ['place', ...(i > first ? ['pass'] : []), ...(byLow ? ['low'] : []), ...(byHigh ? ['high'] : [])], say: `${days[day]} falls ${place}. ${then}`, vars: { width }, order: row(order, span, { now: [start + width + j], pair: [...(low >= 0 ? [start + i - 1] : []), ...(high >= 0 ? [start + i] : [])] }), closest: { cells: closest.map(shown), at: { day }, tone: { [closest[day] < old ? 'good' : 'kept']: [day] } } }
            }
            while (i < left.length) merged.push(left[i++])
          }
          order = merged
          const size = 2 * width
          yield { at: 'round', say: size < n ? `Each two groups are one sorted group now. In the next round groups of ${size} are merged.` : 'All days lie in one sorted group, so every two days have met once.', vars: { width: size }, order: row(order, {}, { kept: range(0, n) }), closest: { cells: closest.map(shown), at: {} } }
        }
        yield { at: 'end', say: 'Return the differences.', vars: {}, order: row(order, {}), closest: { cells: closest.map(shown), at: {}, tone: { good: range(0, n) } } }
        return closest
      },
      code: {
        python: `
def closest_before(days):
    n, width = len(days), 1                          #@ begin
    order, closest = list(range(n)), [5_000_000_000] * n   #@ begin
    closest[0] = -1                                  #@ begin
    while width < n:
        merged = []
        for start in range(0, n, 2 * width):
            left = order[start:start + width]
            i, size = 0, len(left)
            for day in order[start + width:start + 2 * width]:
                x = days[day]                        #@ place
                while i < size and days[left[i]] <= x:   #@ place
                    merged.append(left[i])           #@ pass
                    i += 1                           #@ pass
                if i > 0 and x - days[left[i - 1]] < closest[day]:
                    closest[day] = x - days[left[i - 1]]   #@ low
                if i < size and days[left[i]] - x < closest[day]:
                    closest[day] = days[left[i]] - x       #@ high
                merged.append(day)                   #@ place
            merged += left[i:]
        order = merged                               #@ round
        width *= 2                                   #@ round
    return closest                                   #@ end
`,
        js: `
function closestBefore(days) {
  const n = days.length;                                       //@ begin
  const closest = Array(n).fill(Infinity);                     //@ begin
  let order = days.map((_, day) => day);                       //@ begin
  closest[0] = -1;                                             //@ begin
  for (let width = 1; width < n; width *= 2) {                 //@ round
    const merged = [];
    for (let start = 0; start < n; start += 2 * width) {
      const middle = Math.min(start + width, n);
      const end = Math.min(start + 2 * width, n);
      let i = start;
      for (let j = middle; j < end; j++) {
        const day = order[j], x = days[day];                   //@ place
        while (i < middle && days[order[i]] <= x) merged.push(order[i++]);   //@ place pass
        if (i > start) closest[day] = Math.min(closest[day], x - days[order[i - 1]]);   //@ low
        if (i < middle) closest[day] = Math.min(closest[day], days[order[i]] - x);      //@ high
        merged.push(day);                                      //@ place
      }
      while (i < middle) merged.push(order[i++]);
    }
    order = merged;                                            //@ round
  }
  return closest;                                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] closestBefore(int[] days) {
    int n = days.length;                                       //@ begin
    int[] order = new int[n];                                  //@ begin
    for (int day = 0; day < n; day++) order[day] = day;        //@ begin
    long[] closest = new long[n];                              //@ begin
    Arrays.fill(closest, Long.MAX_VALUE);                      //@ begin
    closest[0] = -1;                                           //@ begin
    for (int width = 1; width < n; width *= 2) {               //@ round
      int[] merged = new int[n];
      int size = 0;
      for (int start = 0; start < n; start += 2 * width) {
        int middle = Math.min(start + width, n), end = Math.min(start + 2 * width, n);
        int i = start;
        for (int j = middle; j < end; j++) {
          int day = order[j];                                  //@ place
          long x = days[day];                                  //@ place
          while (i < middle && days[order[i]] <= x) merged[size++] = order[i++];   //@ place pass
          if (i > start) closest[day] = Math.min(closest[day], x - days[order[i - 1]]);   //@ low
          if (i < middle) closest[day] = Math.min(closest[day], days[order[i]] - x);      //@ high
          merged[size++] = day;                                //@ place
        }
        while (i < middle) merged[size++] = order[i++];
      }
      order = merged;                                          //@ round
    }
    return closest;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> closestBefore(vector<int>& days) {
  int n = days.size();                                         //@ begin
  vector<int> order(n);                                        //@ begin
  iota(order.begin(), order.end(), 0);                         //@ begin
  vector<long long> closest(n, LLONG_MAX);                     //@ begin
  closest[0] = -1;                                             //@ begin
  for (int width = 1; width < n; width *= 2) {                 //@ round
    vector<int> merged;
    merged.reserve(n);
    for (int start = 0; start < n; start += 2 * width) {
      int middle = min(start + width, n), end = min(start + 2 * width, n);
      int i = start;
      for (int j = middle; j < end; j++) {
        int day = order[j];                                    //@ place
        long long x = days[day];                               //@ place
        while (i < middle && days[order[i]] <= x) merged.push_back(order[i++]);   //@ place pass
        if (i > start) closest[day] = min(closest[day], x - days[order[i - 1]]);  //@ low
        if (i < middle) closest[day] = min(closest[day], days[order[i]] - x);     //@ high
        merged.push_back(day);                                 //@ place
      }
      while (i < middle) merged.push_back(order[i++]);
    }
    order = merged;                                            //@ round
  }
  return closest;                                              //@ end
}
`,
      },
    },
    {
      id: 'leave-the-chain',
      name: 'Let the days leave a sorted chain',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Only the sorting needs more than one pass. After it every day is asked once and takes two arrows to leave, so the chain itself costs O(n). Two arrows for each day are the memory.',
      idea: [
        'In sorted order the closest numbers are always the two neighbours. The trouble is that a neighbour may belong to a later day. So turn the time round and begin with the last day: for it all others are earlier, and both neighbours are allowed.',
        'When it has its answer, no other day may look at it any more, so it has to go. In a list that means moving all the numbers behind it. In a chain in which everyone knows the one before and the one after, its two neighbours join hands, and that is two arrows.',
        'Then it is the turn of the day before, and again everything still in the chain is older.',
      ],
      right: 'When a day is asked, all later days have left, and no earlier one has. So the chain holds exactly the days that count, in sorted order. Whatever lies beyond a neighbour is at least as far away as the neighbour itself. Equal numbers stand side by side, so their difference 0 is found as well.',
      use: 'When all numbers are known in advance and the question is about the next smaller and next larger among those before. Without knowing them in advance you need a balanced tree.',
      views: { chain: { type: 'list', label: 'the days in sorted order' }, table: { type: 'grid', label: 'days and answers' } },
      *steps({ days }) {
        const n = days.length
        const order = range(0, n).sort((a, b) => days[a] - days[b] || a - b), spot = []
        order.forEach((day, i) => { spot[day] = i })
        const next = order.map((_, i) => (i + 1 < n ? i + 1 : null)), prev = order.map((_, i) => i - 1)
        const closest = days.map(() => ''), left = []
        const chain = (tone = {}, at = {}) => ({ cells: order.map((d) => days[d]), next: [...next], at, tone: { gone: [...left], ...tone } })
        const table = (tone = {}) => ({ rows: [days, [...closest]], top: days.map((_, i) => i), left: ['days', 'closest'], tone })
        yield { at: ['sort', 'chain'], say: n === 1 ? 'One day alone makes a chain of one.' : 'Sort the days and chain them up. Each one knows its left and its right neighbour.', vars: {}, chain: chain(), table: table() }
        for (let day = n - 1; day > 0; day--) {
          const i = spot[day], a = prev[i], b = next[i], x = days[day]
          const lower = a >= 0 ? x - days[order[a]] : FAR, upper = b !== null ? days[order[b]] - x : FAR
          closest[day] = Math.min(lower, upper)
          const pair = [...(a >= 0 ? [a] : []), ...(b !== null ? [b] : [])]
          const say = a < 0 ? `Day ${day}, counted from 0, has ${x}: no smaller one is left. ${days[order[b]]} is ${upper} away.` : b === null ? `Day ${day}, counted from 0, has ${x}: no larger one is left. ${days[order[a]]} is ${lower} away.` : `Day ${day}, counted from 0, has ${x}: ${days[order[a]]} is ${lower} away, ${days[order[b]]} is ${upper} away. Write down ${closest[day]}.`
          yield { at: ['look', 'write'], say: day === n - 1 && n > 2 ? `${say} All others are earlier days.` : say, vars: { day, lower: shown(lower), upper: shown(upper) }, chain: chain({ now: [i], pair }, { here: i }), table: table({ now: [[0, day]], good: [[1, day]] }) }
          if (a >= 0) next[a] = b
          if (b !== null) prev[b] = a
          left.push(i)
          yield { at: ['leave', ...(a >= 0 ? ['right'] : []), ...(b !== null ? ['left'] : [])], say: a >= 0 && b !== null ? `${x} leaves: ${days[order[a]]} and ${days[order[b]]} are neighbours now. No older day may see it.` : `${x} leaves, and ${days[order[a >= 0 ? a : b]]} is the ${a >= 0 ? 'last' : 'first'} one in the chain now.`, vars: { day }, chain: chain({ pair }), table: table({ gone: range(day, n).map((d) => [0, d]) }) }
        }
        closest[0] = -1
        yield { at: 'end', say: 'Only the first day is left. It had nothing before it, so its answer is -1.', vars: {}, chain: chain({ now: [spot[0]] }), table: table({ good: range(0, n).map((d) => [1, d]) }) }
        return closest
      },
      code: {
        python: `
def closest_before(days):
    n, far = len(days), 5_000_000_000
    order = sorted(range(n), key=lambda day: days[day])   #@ sort
    before, after = [-1] * n, [-1] * n                    #@ chain
    for left, right in zip(order, order[1:]):             #@ chain
        after[left], before[right] = right, left          #@ chain
    closest = [-1] * n
    for day in range(n - 1, 0, -1):
        left, right = before[day], after[day]             #@ look
        lower = days[day] - days[left] if left >= 0 else far     #@ look
        upper = days[right] - days[day] if right >= 0 else far   #@ look
        closest[day] = min(lower, upper)                  #@ write
        if left >= 0:                                     #@ leave
            after[left] = right                           #@ right
        if right >= 0:                                    #@ leave
            before[right] = left                          #@ left
    return closest                                        #@ end
`,
        js: `
function closestBefore(days) {
  const n = days.length;
  const order = days.map((_, day) => day).sort((a, b) => days[a] - days[b]);   //@ sort
  const before = Array(n).fill(-1), after = Array(n).fill(-1);      //@ chain
  for (let i = 1; i < n; i++) {                                     //@ chain
    after[order[i - 1]] = order[i];                                 //@ chain
    before[order[i]] = order[i - 1];                                //@ chain
  }
  const closest = Array(n).fill(-1);
  for (let day = n - 1; day > 0; day--) {
    const left = before[day], right = after[day];                   //@ look
    const lower = left >= 0 ? days[day] - days[left] : Infinity;    //@ look
    const upper = right >= 0 ? days[right] - days[day] : Infinity;  //@ look
    closest[day] = Math.min(lower, upper);                          //@ write
    if (left >= 0) after[left] = right;                             //@ leave right
    if (right >= 0) before[right] = left;                           //@ leave left
  }
  return closest;                                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] closestBefore(int[] days) {
    int n = days.length;
    Integer[] order = new Integer[n];                                 //@ sort
    for (int day = 0; day < n; day++) order[day] = day;               //@ sort
    Arrays.sort(order, Comparator.comparingInt(day -> days[day]));    //@ sort
    int[] before = new int[n], after = new int[n];                    //@ chain
    for (int i = 0; i < n; i++) {                                     //@ chain
      before[order[i]] = i > 0 ? order[i - 1] : -1;                   //@ chain
      after[order[i]] = i < n - 1 ? order[i + 1] : -1;                //@ chain
    }
    long[] closest = new long[n];
    closest[0] = -1;
    for (int day = n - 1; day > 0; day--) {
      int left = before[day], right = after[day];                     //@ look
      long lower = left >= 0 ? (long) days[day] - days[left] : Long.MAX_VALUE;     //@ look
      long upper = right >= 0 ? (long) days[right] - days[day] : Long.MAX_VALUE;   //@ look
      closest[day] = Math.min(lower, upper);                          //@ write
      if (left >= 0) after[left] = right;                             //@ leave right
      if (right >= 0) before[right] = left;                           //@ leave left
    }
    return closest;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> closestBefore(vector<int>& days) {
  int n = days.size();
  vector<int> order(n), before(n, -1), after(n, -1);
  iota(order.begin(), order.end(), 0);                                //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) { return days[a] < days[b]; });   //@ sort
  for (int i = 1; i < n; i++) {                                       //@ chain
    after[order[i - 1]] = order[i];                                   //@ chain
    before[order[i]] = order[i - 1];                                  //@ chain
  }
  vector<long long> closest(n, -1);
  for (int day = n - 1; day > 0; day--) {
    int left = before[day], right = after[day];                       //@ look
    long long lower = left >= 0 ? (long long)days[day] - days[left] : LLONG_MAX;     //@ look
    long long upper = right >= 0 ? (long long)days[right] - days[day] : LLONG_MAX;   //@ look
    closest[day] = min(lower, upper);                                 //@ write
    if (left >= 0) after[left] = right;                               //@ leave right
    if (right >= 0) before[right] = left;                             //@ leave left
  }
  return closest;                                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares only with the day before',
      js: `
function closestBefore(days) {
  return days.map((x, i) => (i ? Math.abs(x - days[i - 1]) : -1));
}
`,
    },
    {
      name: 'Lets later days count as well',
      js: `
function closestBefore(days) {
  const order = days.map((_, day) => day).sort((a, b) => days[a] - days[b]);
  const closest = Array(days.length).fill(-1);
  order.forEach((day, i) => {
    if (!day) return;
    const lower = i ? days[day] - days[order[i - 1]] : Infinity;
    const upper = i + 1 < order.length ? days[order[i + 1]] - days[day] : Infinity;
    closest[day] = Math.min(lower, upper);
  });
  return closest;
}
`,
    },
    {
      name: 'Looks only at the smaller neighbour',
      js: `
function closestBefore(days) {
  const n = days.length, before = Array(n).fill(-1), after = Array(n).fill(-1), closest = Array(n).fill(-1);
  const order = days.map((_, day) => day).sort((a, b) => days[a] - days[b]);
  for (let i = 1; i < n; i++) { after[order[i - 1]] = order[i]; before[order[i]] = order[i - 1]; }
  for (let day = n - 1; day > 0; day--) {
    const left = before[day], right = after[day];
    if (left >= 0) { closest[day] = days[day] - days[left]; after[left] = right; }
    if (right >= 0) before[right] = left;
  }
  return closest;
}
`,
    },
    {
      name: 'Keeps equal numbers only once',
      js: `
function closestBefore(days) {
  const n = days.length, closest = Array(n).fill(-1);
  const sorted = [...new Set(days)].sort((a, b) => a - b), at = new Map(sorted.map((x, i) => [x, i]));
  const before = sorted.map((_, i) => i - 1), after = sorted.map((_, i) => (i + 1 < sorted.length ? i + 1 : -1));
  const first = new Map();
  days.forEach((x, i) => { if (!first.has(x)) first.set(x, i); });
  for (let day = n - 1; day > 0; day--) {
    const i = at.get(days[day]), left = before[i], right = after[i];
    const best = Math.min(left >= 0 ? days[day] - sorted[left] : Infinity, right >= 0 ? sorted[right] - days[day] : Infinity);
    closest[day] = best === Infinity ? -1 : best;
    if (first.get(days[day]) !== day) continue;
    if (left >= 0) after[left] = right;
    if (right >= 0) before[right] = left;
  }
  return closest;
}
`,
    },
    {
      name: 'Begins with the largest 32-bit number',
      js: `
function closestBefore(days) {
  const n = days.length, before = Array(n).fill(-1), after = Array(n).fill(-1), closest = Array(n).fill(-1);
  const order = days.map((_, day) => day).sort((a, b) => days[a] - days[b]);
  for (let i = 1; i < n; i++) { after[order[i - 1]] = order[i]; before[order[i]] = order[i - 1]; }
  for (let day = n - 1; day > 0; day--) {
    const left = before[day], right = after[day];
    let best = 2147483647;
    if (left >= 0) { best = Math.min(best, days[day] - days[left]); after[left] = right; }
    if (right >= 0) { best = Math.min(best, days[right] - days[day]); before[right] = left; }
    closest[day] = best;
  }
  return closest;
}
`,
      why: 'Only two days that lie more than 2,147,483,647 apart show it, and the day must have no closer one before it.',
    },
  ],
  mistakes: [
    { title: 'Sorting once and using both neighbours', text: 'The sorted row holds the later days too. A neighbour that comes only tomorrow must not count today, so each day has to leave the chain before an older one is asked.', wrong: 'Lets later days count as well', shows: { days: [1, 9, 8] } },
    { title: 'Going through the days from the front', text: 'If the first day leaves first, the chain holds the later days each time, and you find the closest day afterwards. The order has to be from the last day to the second.' },
    { title: 'Merging equal numbers into one', text: 'If every number stands in the chain only once, the second 5 looks for its neighbours and misses the first 5. Chain up the days, not the numbers.', wrong: 'Keeps equal numbers only once', shows: { days: [2, 7, 2] } },
    { title: 'Forgetting one of the two arrows', text: 'If only the arrow to the right is moved, the chain is right when read from the left and wrong when read from the right. Then a day finds a neighbour that left long ago.' },
  ],
  questions: [
    { q: 'What if the days come in one after the other?', a: 'Then you cannot begin with the last one. A balanced search tree holds all earlier numbers in order and finds the next smaller and next larger in log n steps, for example `TreeSet` in Java or `set` in C++.' },
    { q: 'Would a sorted array with binary search be enough?', a: 'Finding the place is quick, but each insertion moves all the numbers behind it. For 150,000 days that is up to 11 billion moves. They are fast ones, so it may pass in some languages, but the chain needs no such luck.' },
    { q: 'Why is taking out so much cheaper than putting in?', a: 'A node that leaves knows its neighbours already, so two arrows do it. A node that comes has to find its place first, and in a chain this means walking. That is why the time is turned round.' },
    { q: 'How do I return the earlier day itself?', a: 'Write down the neighbour instead of the difference. If both are equally far away, decide for one of them, for example the older one. With several equal numbers the chain gives one of them, not always the oldest.' },
  ],
  related: ['pairs-with-the-smallest-difference', 'closest-value-in-a-search-tree'],
}
