const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const totalsOf = (spent) => spent.reduce((list, x) => [...list, list[list.length - 1] + x], [0])
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
// A line over all bars at this height, no higher than the picture
const line = (name, height, totals) => { const y = Math.min(height, Math.max(...totals)); return y > 0 ? { [name]: [0, totals.length - 1, 'now', [y, y]] } : {} }

export default {
  rank: 1013,
  title: 'Longest stretch within a sum limit, debts allowed',
  also: ['longest subarray with sum at most k', 'longest subarray with sum at most k, negatives allowed', 'longest subarray sum no more than k'],
  level: 'hard',
  sections: ['two-pointers', 'binary-search'],
  parts: { arrays: 'best-subarray', 'two-pointers': 'ends-of-a-stretch' },
  tags: ['prefix sums', 'two pointers', 'binary search'],
  topics: ['arrays'],
  about: 'On some days money goes out, on others it comes in. Over how many days in a row can you go without spending more than a limit?',

  task: [
    'In a household book, `spent` says for each day how much money went out. On some days more came in than went out, because something was sold or paid back. Then the number is negative.',
    'Find the longest run of days in a row on which at most `limit` was spent, all its days added up. In between it may have been more, only the sum at the end of the run counts.',
    'Return how many days this run has, or 0 if not even a single day fits. The limit can be negative as well. Then at least that much more must have come in than went out.',
  ],
  call: {
    name: 'longestWithinLimit',
    takes: {
      spent: { type: 'int[]', label: 'Spent on each day', min: -100000, max: 100000, least: 1, upTo: 200000, most: 8 },
      limit: { type: 'int', label: 'Limit for the whole run', min: -1000000000, max: 1000000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { spent: [9, 2, 5, -1, 4, -6, 3, 7], limit: 8 }, out: 6, why: 'Days 2 to 7 come to 2 + 5 − 1 + 4 − 6 + 3 = 7. After day 5 it was 10 and too much, but on day 6 more money came in than went out.' },
    { in: { spent: [6, -2, 3, -4, 1], limit: -3 }, out: 3, why: 'At least 3 more must have come in than went out. −2 + 3 − 4 = −3 is just enough. With the day before or the day after it is not.' },
    { in: { spent: [7, 12, 5], limit: 4 }, out: 0, why: 'Each single day is above 4, and no day brings money in.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'That makes 20 billion runs. Trying each one takes too long.' },
    { is: 'Between -100,000 and 100,000 a day', so: 'All days together can reach 20 billion. In Java and C++ that needs 64 bits.' },
    { is: 'A limit between -1,000,000,000 and 1,000,000,000', so: 'With a limit below 0 a run only fits when more came in than went out.' },
  ],
  hints: [
    'A run that costs too much can fit again after a day on which money comes in. What does that mean for a window that drops days as soon as it costs too much?',
    'Write down the total since the first day, for each evening. When do the days between two evenings fit?',
    'Work out for each evening the lowest total from there to the end of the book. Now let the start move on day by day. Does the far end ever have to go back?',
  ],
  asks: {
    views: { spent: { type: 'row', index: false, label: 'spent on each day' } },
    *steps({ spent, limit }) {
      const draw = (say, tone = {}, span = {}) => ({ say, vars: { limit }, spent: { cells: spent, tone, span } })
      yield draw('Eight days of a household book. On day 4 and day 6 more money came in than went out.', { now: [3, 5] })
      yield draw('Days 2 to 5 come to 2 + 5 − 1 + 4 = 10. That is more than 8, so this run does not fit.', { bad: range(1, 5) }, { 10: [1, 4, 'bad'] })
      yield draw('Go on all the same. Day 6 brings 6 back, and days 2 to 6 come to 4.', { now: [5], pair: range(1, 5) }, { 4: [1, 5, 'pair'] })
      yield draw('Day 7 fits as well. Days 2 to 7 come to 7.', { good: range(1, 7) }, { 7: [1, 6, 'good'] })
      yield draw('With day 1 it would be 16, with day 8 it would be 14. Both are too much.', { good: range(1, 7), bad: [0, 7] }, { 7: [1, 6, 'good'] })
      yield draw('All eight days come to 23. So no run is longer than 6 days. Return 6.', { good: range(1, 7) })
    },
  },
  hidden: [
    { name: 'One day, exactly the limit', in: { spent: [5], limit: 5 }, breaks: 'Asking for less than the limit. A run that costs exactly the limit fits.', catches: ['Wants less than the limit'] },
    { name: 'One day, too much', in: { spent: [6], limit: 5 }, breaks: 'Believing that a single day always fits. Here no run does, and the answer is 0.', catches: ['Begins with a best of 1'] },
    { name: 'The whole book fits', in: { spent: [3, -1, 2], limit: 4 }, breaks: 'Comparing only the evenings. The total 0 before the first day is missing, and with it every run that begins on day 1.', catches: ['Forgets the total before the first day'] },
    { name: 'Money comes in on the last day', in: { spent: [4, 4, 4, -10], limit: 3 }, breaks: 'Dropping days as soon as the sum is too large. The last day brings the whole book down to 2.', catches: ['Shrinks the window as soon as it costs too much'] },
    { name: 'A limit below 0', in: { spent: [-4, -1, -3], limit: -6 }, breaks: 'Dropping days while too little has come in. The first two days miss the limit, all three together keep it.', catches: ['Shrinks the window as soon as it costs too much'] },
    { name: 'Which end goes first', in: { spent: [2, 9, -1, 3], limit: 3 }, breaks: 'Cutting off the dearer end until the rest fits. The 3 goes first then, but it belongs to the best run, together with the −1.', catches: ['Cuts off the dearer end until it fits'] },
    { name: 'A dear day in the middle', in: { spent: [3, 1, 30, 2, 2], limit: 5 }, breaks: 'Cutting off the dearer end again. It nibbles at both sides until the 30 is an end, and only a single day is left.', catches: ['Cuts off the dearer end until it fits'] },
    { name: 'Never exactly the limit', in: { spent: [2, 4, 2, 4, 2], limit: 7 }, breaks: 'Looking for a run that costs exactly the limit. All sums are even here, but two days for 6 are fine.', catches: ['Looks for exactly the limit'] },
    { name: 'The book balances itself', in: { spent: [3, -3, 0, 5, -5], limit: 0 }, breaks: 'Dropping days at the first sum above 0. Every single day that costs something is above it, and still all five fit together.', catches: ['Shrinks the window as soon as it costs too much'] },
    { name: 'Largest size, 100,000 every day', size: 200000, make: (r, n) => ({ spent: Array(n).fill(100000), limit: 1000000000 }), want: ({ spent }) => Math.min(10000, spent.length), breaks: 'Adding up in 32 bits. From day 21,475 on the total becomes negative there, and far too long runs seem to fit.', catches: ['Adds up in 32 bits', 'every-start'] },
    { name: 'Largest size, every day too much', size: 200000, make: (r, n) => ({ spent: Array(n).fill(100000), limit: 99999 }), want: () => 0, breaks: 'Trying every start to the end of the book although nothing fits. That makes 20 billion additions.', catches: ['Begins with a best of 1', 'every-start', 'Adds up in 32 bits'] },
    { name: 'Largest size, first out, then in', size: 200000, make: (r, n) => ({ spent: range(0, n).map((i) => (i < n >> 1 ? 100000 : -100000)), limit: 0 }), want: ({ spent }) => spent.length, breaks: 'Dropping days on the long way up. Only the very last day brings the sum back to the limit, and then the whole book fits.', catches: ['Shrinks the window as soon as it costs too much', 'every-start'] },
    { name: 'Largest size, money comes in daily', size: 200000, make: (r, n) => ({ spent: Array(n).fill(-100000), limit: -1000000000 }), want: ({ spent }) => (spent.length >= 10000 ? spent.length : 0), breaks: 'Dropping days until 1,000,000,000 has come in, which needs 10,000 days. All of them together keep the limit.', catches: ['Shrinks the window as soon as it costs too much', 'every-start'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every start, and every rule that decides about a run before the whole book has been seen.', catches: ['Shrinks the window as soon as it costs too much', 'every-start'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ spent: r.ints(n, n > 8 ? -100000 : -9, n > 8 ? 100000 : 9), limit: n > 8 ? r.int(-2000000, 2000000) : r.int(-10, 12) }),
  worst: (n) => ({ spent: range(0, n).map((i) => (i < n >> 1 ? 5 : -5)), limit: 0 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk on from every day',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From day 1 the walk takes n additions, from day 2 one less, and so on. For 200,000 days that is 20 billion.',
      idea: [
        'Take each day as the start of a run once. Walk on day by day to the end of the book and carry the sum along.',
        'Whenever the sum is at most the limit, the run fits. Keep the longest. A sum above the limit is no reason to stop, because money may come in later.',
      ],
      right: 'A run is fixed by its first and its last day. The outer loop takes every first day, the inner one every last day for it, with the exact sum. So each run is checked once, and the longest one that fits is kept.',
      use: 'For a few thousand days, and to test the quick ways.',
      views: { spent: { type: 'row', index: false, label: 'spent' }, sums: { type: 'row', index: false, label: 'sum from the start to this day' } },
      *steps({ spent, limit }) {
        const n = spent.length
        let best = 0
        yield { at: 'begin', say: `Walk on from every day, and look for sums of at most ${t(limit)}.`, vars: { limit, best }, spent: { cells: spent }, sums: { cells: spent.map(() => null) } }
        for (let start = 0; start < n; start++) {
          const sums = totalsOf(spent.slice(start)).slice(1), row = [...Array(start).fill(null), ...sums]
          const last = sums.reduce((at, x, i) => (x <= limit ? i : at), -1), longer = last + 1 > best
          if (longer) best = last + 1
          yield {
            at: ['walk', ...(longer ? ['best'] : [])],
            say: last < 0 ? `From day ${start + 1} on no sum is small enough.` : `From day ${start + 1} on, the last sum that fits is ${t(sums[last])} on day ${start + last + 1}. That makes ${days(last + 1)}${longer ? ', the most so far' : ''}.`,
            vars: { limit, best },
            spent: { cells: spent, tone: last < 0 ? { now: [start] } : { [longer ? 'good' : 'pair']: range(start, start + last + 1) } },
            sums: { cells: row, tone: { ...(last < 0 ? {} : { [longer ? 'good' : 'pair']: [start + last] }), bad: sums.flatMap((x, i) => (x > limit ? [start + i] : [])) } },
          }
        }
        yield { at: 'end', say: best ? `Every start has been tried. The longest run that fits has ${days(best)}.` : 'Every start has been tried, and no run fits.', vars: { limit, best }, spent: { cells: spent, tone: {} }, sums: { cells: spent.map(() => null), tone: {} } }
        return best
      },
      code: {
        python: `
def longest_within_limit(spent, limit):
    best = 0                                               #@ begin
    for start in range(len(spent)):
        total = 0                                          #@ walk
        for day in range(start, len(spent)):               #@ walk
            total += spent[day]                            #@ walk
            if total <= limit and day - start + 1 > best:  #@ walk
                best = day - start + 1                     #@ best
    return best                                            #@ end
`,
        js: `
function longestWithinLimit(spent, limit) {
  let best = 0;                                            //@ begin
  for (let start = 0; start < spent.length; start++) {
    let total = 0;                                         //@ walk
    for (let day = start; day < spent.length; day++) {     //@ walk
      total += spent[day];                                 //@ walk
      if (total <= limit && day - start + 1 > best) {      //@ walk
        best = day - start + 1;                            //@ best
      }
    }
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int longestWithinLimit(int[] spent, int limit) {
    int best = 0;                                          //@ begin
    for (int start = 0; start < spent.length; start++) {
      long total = 0;                                      //@ walk
      for (int day = start; day < spent.length; day++) {   //@ walk
        total += spent[day];                               //@ walk
        if (total <= limit && day - start + 1 > best) {    //@ walk
          best = day - start + 1;                          //@ best
        }
      }
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestWithinLimit(const vector<int>& spent, int limit) {
  int n = spent.size(), best = 0;                          //@ begin
  for (int start = 0; start < n; start++) {
    long long total = 0;                                   //@ walk
    for (int day = start; day < n; day++) {                //@ walk
      total += spent[day];                                 //@ walk
      if (total <= limit && day - start + 1 > best) {      //@ walk
        best = day - start + 1;                            //@ best
      }
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'highest-evenings',
      name: 'Search the first evening that is high enough',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each evening asks the list of the highest evenings once. Halving a list of up to 200,000 takes 18 looks at most.',
      idea: [
        'Keep the total since the first day, for every evening, with a 0 before the book begins. The days between two evenings cost the later total minus the earlier one. So they fit when the earlier total is at least the later one minus the limit.',
        'For each evening look for the earliest one before it that is high enough. Only evenings that are higher than all before them can be the earliest: whoever takes a lower one could have taken the higher one, and would have a longer run.',
        'These highest evenings rise from left to right. So the first that is high enough is found by halving.',
      ],
      right: 'Take any evening as the end, and the earliest earlier evening whose total is high enough. If an evening before it were just as high or higher, it would be high enough too, and earlier. So the one we want is higher than all before it and stands in the list. The list rises, so everything in front of the found place is too low and everything behind it begins later.',
      use: 'When the days arrive one by one and you need the answer after each of them. Nothing from later days is used.',
      views: { total: { type: 'row', bars: true, label: 'total on each evening, 0 before day 1' } },
      *steps({ spent, limit }) {
        const n = spent.length, total = totalsOf(spent), tops = [0]
        let best = 0
        const draw = (upTo, tone, span = {}) => ({ total: { cells: total.slice(0, upTo + 1), tone, span } })
        yield { at: 'begin', say: 'Before day 1 the total is 0. This is the first of the highest evenings.', vars: { limit, best }, total: { cells: total.map((x, i) => (i ? null : x)), tone: { kept: [0] } } }
        for (let end = 1; end <= n; end++) {
          const need = total[end] - limit, at = tops.findIndex((i) => total[i] >= need), start = tops[at], longer = at >= 0 && end - start > best
          if (longer) best = end - start
          const older = tops.filter((i) => i !== start), top = total[end] > total[tops[tops.length - 1]]
          yield {
            at: ['look', ...(longer ? ['best'] : []), ...(top ? ['top'] : [])],
            say: `Evening ${end} stands at ${t(total[end])}. ${at < 0 ? `No earlier one is at ${t(need)} or higher.` : `The first one at ${t(need)} or higher is evening ${start}: ${days(end - start)}${longer ? ', the most so far' : ''}.`}${top ? ` ${t(total[end])} is a new highest.` : ''}`,
            vars: { limit, best },
            total: { cells: total.map((x, i) => (i > end ? null : x)), tone: { kept: older, now: [end], ...(at < 0 ? {} : { good: [start] }) }, span: line('needed', need, total) },
          }
          if (top) tops.push(end)
        }
        yield { at: 'end', say: best ? `The book is at its end. The longest run that fits has ${days(best)}.` : 'The book is at its end, and no run fits.', vars: { limit, best }, ...draw(n, { kept: tops }) }
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def longest_within_limit(spent, limit):
    tops, evenings = [0], [0]                           #@ begin
    total = best = 0                                    #@ begin
    for end in range(1, len(spent) + 1):
        total += spent[end - 1]                         #@ look
        at = bisect_left(tops, total - limit)           #@ look
        if at < len(tops) and end - evenings[at] > best:  #@ look
            best = end - evenings[at]                   #@ best
        if total > tops[-1]:                            #@ look
            tops.append(total)                          #@ top
            evenings.append(end)                        #@ top
    return best                                         #@ end
`,
        js: `
function longestWithinLimit(spent, limit) {
  const tops = [0], evenings = [0];                     //@ begin
  let total = 0, best = 0;                              //@ begin
  for (let end = 1; end <= spent.length; end++) {
    total += spent[end - 1];                            //@ look
    let at = 0, high = tops.length;                     //@ look
    while (at < high) {                                 //@ look
      const mid = (at + high) >> 1;                     //@ look
      if (tops[mid] < total - limit) at = mid + 1;      //@ look
      else high = mid;                                  //@ look
    }
    if (at < tops.length && end - evenings[at] > best) {  //@ look
      best = end - evenings[at];                        //@ best
    }
    if (total > tops[tops.length - 1]) {                //@ look
      tops.push(total);                                 //@ top
      evenings.push(end);                               //@ top
    }
  }
  return best;                                          //@ end
}
`,
        java: `
class Solution {
  static int longestWithinLimit(int[] spent, int limit) {
    int n = spent.length, size = 1, best = 0;           //@ begin
    long[] tops = new long[n + 1];                      //@ begin
    int[] evenings = new int[n + 1];                    //@ begin
    long total = 0;                                     //@ begin
    for (int end = 1; end <= n; end++) {
      total += spent[end - 1];                          //@ look
      int at = 0, high = size;                          //@ look
      while (at < high) {                               //@ look
        int mid = (at + high) / 2;                      //@ look
        if (tops[mid] < total - limit) at = mid + 1;    //@ look
        else high = mid;                                //@ look
      }
      if (at < size && end - evenings[at] > best) {     //@ look
        best = end - evenings[at];                      //@ best
      }
      if (total > tops[size - 1]) {                     //@ look
        tops[size] = total;                             //@ top
        evenings[size++] = end;                         //@ top
      }
    }
    return best;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestWithinLimit(const vector<int>& spent, int limit) {
  vector<long long> tops = {0};                         //@ begin
  vector<int> evenings = {0};                           //@ begin
  long long total = 0;                                  //@ begin
  int n = spent.size(), best = 0;                       //@ begin
  for (int end = 1; end <= n; end++) {
    total += spent[end - 1];                            //@ look
    size_t at = lower_bound(tops.begin(), tops.end(), total - limit) - tops.begin();  //@ look
    if (at < tops.size() && end - evenings[at] > best) {  //@ look
      best = end - evenings[at];                        //@ best
    }
    if (total > tops.back()) {                          //@ look
      tops.push_back(total);                            //@ top
      evenings.push_back(end);                          //@ top
    }
  }
  return best;                                          //@ end
}
`,
      },
    },
    {
      id: 'far-end-only-forward',
      name: 'Let the far end only move forward',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the totals, one from the back for the lowest ones. Then both ends of the run move forward only, 2n steps at most: 400,000 for 200,000 days.',
      idea: [
        'Draw the total of every evening as a bar, with a 0 before day 1. A run that starts behind some evening fits when it ends at a bar that is at most `limit` higher. Think of a ceiling over the start: every later bar below it is a possible end, no matter how high the bars in between are.',
        'How far can you get under this ceiling? For that, work out from the back the lowest bar from each evening to the end. As long as this lowest one fits under the ceiling, there is still an end to come, so go on.',
        'And when the start moves to the next day, the far end stays where it is. Going back would only give shorter runs than the one you have.',
      ],
      right: 'The lowest bar that is still to come never gets lower from left to right, because fewer and fewer bars are left. So if the one right behind the far end is above the ceiling, all later bars are, and nothing further away fits. If the far end got here under an earlier, higher ceiling, it may be no end for this start. But then the run from this start is shorter than the one found before, and it can never become the best by mistake.',
      use: 'When the whole list is known from the beginning. The lowest value still to come helps in many places where negative numbers spoil a window.',
      views: { total: { type: 'row', bars: true, label: 'total on each evening, 0 before day 1' }, low: { type: 'row', label: 'low: lowest total from here to the end' } },
      *steps({ spent, limit }) {
        const n = spent.length, total = totalsOf(spent), low = [...total]
        for (let i = n - 1; i >= 0; i--) low[i] = Math.min(low[i], low[i + 1])
        let far = 0, best = 0, said = false
        yield { at: 'total', say: `Each bar is the total on an evening. In the end it is ${t(total[n])}.`, total: { cells: total, tone: { now: [n] } }, low: { cells: total.map(() => null) } }
        yield { at: 'low', say: `From the back: the lowest total that is still to come. ${low[0] === total[0] ? 'From left to right these numbers never fall.' : `Over the whole book it is ${t(low[0])}.`}`, total: { cells: total, tone: {} }, low: { cells: low, tone: { now: range(0, n + 1) } } }
        for (let start = 0; start < n; start++) {
          const ceiling = total[start] + limit, was = far
          while (far < n && low[far + 1] <= ceiling) far++
          const longer = far - start > best
          if (longer) best = far - start
          if (was === n && start && said) continue
          said = was === n
          const room = `Start at ${t(total[start])}, ceiling ${t(ceiling)}.`
          yield {
            at: ['start', ...(far > was ? ['on'] : []), ...(longer ? ['best'] : [])],
            say: far > was ? `${room} Up to evening ${far} something low enough is still to come, so go there.${longer ? ` ${days(far - start)}, the most so far.` : ''}`
              : far === n ? `${room} The far end is at the last evening already. From now on every run is shorter.` : `${room} Behind evening ${far} the total never falls below ${t(low[far + 1])} again. The far end stays.`,
            vars: { limit, far, best },
            total: { cells: total, tone: { now: [start], ...(longer ? { good: [far] } : {}), pair: range(start + 1, n + 1).filter((i) => total[i] <= ceiling && !(longer && i === far)), gone: range(0, start) }, span: line('ceiling', ceiling, total) },
            low: { cells: low, tone: { ...(far > was ? { good: range(was + 1, far + 1) } : {}), ...(far < n ? { bad: [far + 1] } : {}) }, at: { far } },
          }
        }
        yield { at: 'end', say: best ? `No start is left. The longest run that fits has ${days(best)}.` : 'No start is left, and no run fits.', vars: { limit, far, best }, total: { cells: total, tone: {}, span: {} }, low: { cells: low, tone: {}, at: {} } }
        return best
      },
      code: {
        python: `
def longest_within_limit(spent, limit):
    n = len(spent)                                            #@ total
    total = [0] * (n + 1)                                     #@ total
    for day in range(n):                                      #@ total
        total[day + 1] = total[day] + spent[day]              #@ total
    low = total[:]                                            #@ low
    for end in range(n - 1, -1, -1):                          #@ low
        low[end] = min(low[end], low[end + 1])                #@ low
    far = best = 0
    for start in range(n):
        while far < n and low[far + 1] <= total[start] + limit:  #@ start
            far += 1                                          #@ on
        if far - start > best:                                #@ start
            best = far - start                                #@ best
    return best                                               #@ end
`,
        js: `
function longestWithinLimit(spent, limit) {
  const n = spent.length, total = [0];                        //@ total
  for (const amount of spent) total.push(total[total.length - 1] + amount);  //@ total
  const low = [...total];                                     //@ low
  for (let end = n - 1; end >= 0; end--) {                    //@ low
    low[end] = Math.min(low[end], low[end + 1]);              //@ low
  }
  let far = 0, best = 0;
  for (let start = 0; start < n; start++) {
    while (far < n && low[far + 1] <= total[start] + limit) {  //@ start
      far++;                                                  //@ on
    }
    if (far - start > best) {                                 //@ start
      best = far - start;                                     //@ best
    }
  }
  return best;                                                //@ end
}
`,
        java: `
class Solution {
  static int longestWithinLimit(int[] spent, int limit) {
    int n = spent.length;                                     //@ total
    long[] total = new long[n + 1];                           //@ total
    for (int day = 0; day < n; day++) {                       //@ total
      total[day + 1] = total[day] + spent[day];               //@ total
    }
    long[] low = total.clone();                               //@ low
    for (int end = n - 1; end >= 0; end--) {                  //@ low
      low[end] = Math.min(low[end], low[end + 1]);            //@ low
    }
    int far = 0, best = 0;
    for (int start = 0; start < n; start++) {
      while (far < n && low[far + 1] <= total[start] + limit) {  //@ start
        far++;                                                //@ on
      }
      if (far - start > best) {                               //@ start
        best = far - start;                                   //@ best
      }
    }
    return best;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestWithinLimit(const vector<int>& spent, int limit) {
  int n = spent.size();                                       //@ total
  vector<long long> total(n + 1, 0);                          //@ total
  for (int day = 0; day < n; day++) {                         //@ total
    total[day + 1] = total[day] + spent[day];                 //@ total
  }
  vector<long long> low = total;                              //@ low
  for (int end = n - 1; end >= 0; end--) {                    //@ low
    low[end] = min(low[end], low[end + 1]);                   //@ low
  }
  int far = 0, best = 0;
  for (int start = 0; start < n; start++) {
    while (far < n && low[far + 1] <= total[start] + limit) {  //@ start
      far++;                                                  //@ on
    }
    if (far - start > best) {                                 //@ start
      best = far - start;                                     //@ best
    }
  }
  return best;                                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Shrinks the window as soon as it costs too much',
      js: `
function longestWithinLimit(spent, limit) {
  let start = 0, total = 0, best = 0;
  for (let day = 0; day < spent.length; day++) {
    total += spent[day];
    while (start <= day && total > limit) total -= spent[start++];
    best = Math.max(best, day - start + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Cuts off the dearer end until it fits',
      js: `
function longestWithinLimit(spent, limit) {
  let start = 0, end = spent.length - 1, total = spent.reduce((a, b) => a + b, 0);
  while (start <= end && total > limit) {
    if (spent[start] >= spent[end]) total -= spent[start++];
    else total -= spent[end--];
  }
  return end - start + 1;
}
`,
    },
    {
      name: 'Looks for exactly the limit',
      js: `
function longestWithinLimit(spent, limit) {
  const first = new Map([[0, 0]]);
  let total = 0, best = 0;
  for (let end = 1; end <= spent.length; end++) {
    total += spent[end - 1];
    if (first.has(total - limit)) best = Math.max(best, end - first.get(total - limit));
    if (!first.has(total)) first.set(total, end);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the total before the first day',
      js: `
function longestWithinLimit(spent, limit) {
  const n = spent.length, total = [spent[0]];
  for (let day = 1; day < n; day++) total.push(total[day - 1] + spent[day]);
  const low = [...total];
  for (let end = n - 2; end >= 0; end--) low[end] = Math.min(low[end], low[end + 1]);
  let far = 0, best = 0;
  for (let start = 0; start < n; start++) {
    while (far < n - 1 && low[far + 1] <= total[start] + limit) far++;
    best = Math.max(best, far - start);
  }
  return best;
}
`,
    },
    {
      name: 'Begins with a best of 1',
      js: `
function longestWithinLimit(spent, limit) {
  const n = spent.length, total = [0];
  for (const amount of spent) total.push(total[total.length - 1] + amount);
  const low = [...total];
  for (let end = n - 1; end >= 0; end--) low[end] = Math.min(low[end], low[end + 1]);
  let far = 1, best = 1;
  for (let start = 0; start < n; start++) {
    while (far < n && low[far + 1] <= total[start] + limit) far++;
    best = Math.max(best, far - start);
  }
  return best;
}
`,
    },
    {
      name: 'Wants less than the limit',
      js: `
function longestWithinLimit(spent, limit) {
  const n = spent.length, total = [0];
  for (const amount of spent) total.push(total[total.length - 1] + amount);
  const low = [...total];
  for (let end = n - 1; end >= 0; end--) low[end] = Math.min(low[end], low[end + 1]);
  let far = 0, best = 0;
  for (let start = 0; start < n; start++) {
    while (far < n && low[far + 1] < total[start] + limit) far++;
    best = Math.max(best, far - start);
  }
  return best;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function longestWithinLimit(spent, limit) {
  const n = spent.length, total = [0];
  for (const amount of spent) total.push((total[total.length - 1] + amount) | 0);
  const low = [...total];
  for (let end = n - 1; end >= 0; end--) low[end] = Math.min(low[end], low[end + 1]);
  let far = 0, best = 0;
  for (let start = 0; start < n; start++) {
    while (far < n && low[far + 1] <= total[start] + limit) far++;
    best = Math.max(best, far - start);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The window that shrinks', text: 'With positive numbers a window that costs too much can only get dearer, so it may drop days at once. Here a later day can bring money in. The days it has dropped would have belonged to the longest run.', wrong: 'Shrinks the window as soon as it costs too much', shows: { spent: [4, 4, 4, -10], limit: 3 } },
    { title: 'Taking off the dearer end', text: 'To begin with the whole book and cut off the more expensive end each time looks sensible. But behind a cheap day at the other end a very expensive one may be waiting. Here the 3 is cut off because of the 2, and then the 9 has to go as well.', wrong: 'Cuts off the dearer end until it fits', shows: { spent: [2, 9, -1, 3], limit: 3 } },
    { title: 'Mixing it up with a fixed sum', text: 'A map of the totals seen so far finds runs that cost exactly some amount. “At most” is another question: there may be no run with exactly this sum, and many below it.', wrong: 'Looks for exactly the limit', shows: { spent: [2, 4, 2, 4, 2], limit: 7 } },
    { title: 'No total before the first day', text: 'A run that begins on day 1 is the total on its last evening minus 0. This 0 has to stand in the list, in front of all evenings.', wrong: 'Forgets the total before the first day', shows: { spent: [3, -1, 2], limit: 4 } },
  ],
  questions: [
    { q: 'Why does the usual sliding window fail with negative numbers?', a: 'It relies on sums that only grow when the window grows. With a negative number a longer window can have a smaller sum. So a sum above the limit says nothing about what comes later.' },
    { q: 'When is the usual window enough?', a: 'When no number is negative. Then a window above the limit stays above it until days at its beginning are dropped, and it needs no list at all.' },
    { q: 'How do I find the longest stretch with a sum of at least k?', a: 'Turn all signs round, in the list and in the limit. A sum is at least k exactly when the turned sum is at most −k.' },
    { q: 'Can the same way find the shortest stretch?', a: 'No. For the shortest one the far end would have to come back again and again. There a queue of possible starts, lowest in front, does the work.' },
    { q: 'How do I get the days themselves and not only their number?', a: 'Keep `start` together with each new best. The run begins on day start + 1 and has `best` days. At this moment the evening at its end is low enough, otherwise the far end would not have gone there.' },
  ],
  related: ['shortest-stretch-with-negatives-and-enough-sum', 'count-stretches-whose-sum-lies-between-two-bounds', 'count-stretches-with-given-sum', 'largest-sum-of-a-stretch', 'shortest-stretch-with-enough-sum'],
}
