const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
const sign = (x) => `${x}`.replace('-', '−')
// The total after each day, with the 0 before the first one.
const totalsOf = (hours, k) => hours.reduce((list, sun) => [...list, list.at(-1) + (sun > k ? 1 : -1)], [0])
// The walk of the total as a picture of heights: one column for each moment, the highest line on top.
function walkOf(totals, upTo, tone = {}) {
  const high = Math.max(...totals), low = Math.min(...totals), at = (j) => [high - totals[j], j]
  return {
    rows: range(low, high + 1).reverse().map((h) => totals.map((t, j) => (t === h && j <= upTo ? '•' : ''))),
    left: range(low, high + 1).reverse().map(sign),
    top: totals.map((_, j) => (j ? j - 1 : '')),
    tone: { gone: range(0, high - low + 1).flatMap((r) => totals.flatMap((t, j) => (high - t === r && j <= upTo ? [] : [[r, j]]))), ...Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map(at)])) },
  }
}

export default {
  rank: 2005,
  title: 'Longest stretch with more good days than bad',
  also: ['longest well performing interval', 'longest subarray with positive sum of plus one and minus one', 'more good than bad days'],
  level: 'medium',
  sections: ['stacks-and-queues', 'arrays'],
  parts: { hashing: 'longest-runs', arrays: 'prefix-sums' },
  tags: ['prefix sums', 'hash map', 'monotonic stack'],
  topics: ['hash-tables', 'arrays', 'stacks'],
  about: 'Find the longest run of days that had more sunny days than dull ones, with one walk and a note of where each total came first.',

  task: [
    'A weather station writes down `hours`: for each day, how many hours the sun shone. A day is good when it had more than `k` of them. Every other day is bad, also one with exactly `k`.',
    'Look at stretches of days that follow each other. Return how many days the longest stretch has in which there are more good days than bad ones. If there is none, return 0.',
  ],
  call: {
    name: 'longestGoodStretch',
    takes: {
      hours: { type: 'int[]', label: 'Hours of sun on each day', min: 0, max: 24, least: 1, upTo: 200000, most: 9 },
      k: { type: 'int', label: 'A good day has more hours than', min: 0, max: 24 },
    },
    gives: 'int',
  },
  examples: [
    { in: { hours: [2, 5, 6, 9, 8, 3, 7], k: 6 }, out: 5, why: 'Days 2 to 6 had 6, 9, 8, 3 and 7 hours: three good days and two bad ones. With day 1 as well it would be three against three.' },
    { in: { hours: [9, 3, 8, 7], k: 5 }, out: 4, why: 'Three good days and one bad one: all four days together are already such a stretch.' },
    { in: { hours: [4, 4, 1], k: 4 }, out: 0, why: 'No day had more than 4 hours, so there is no good day at all.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'That makes 20 billion stretches. Nobody can look at each one, so every day may ask only a few questions.' },
    { is: '0 to 24 hours a day, and `k` from 0 to 24', so: 'One comparison turns a day into good or bad. After that the hours are not needed any more.' },
  ],
  hints: [
    'Forget the hours. Write +1 for a good day and −1 for a bad one. What has to be true of the sum of a stretch?',
    'Keep a running total from the first day on. A stretch counts when the total at its end is higher than the total just before it. Which earlier moment do you want for a given end?',
    'The earliest one with a lower total. The total moves by one each day, so it cannot skip a height: the first time it was lower at all, it was lower by exactly one.',
  ],
  asks: {
    views: { hours: { type: 'row', label: 'hours of sun' } },
    *steps({ hours }) {
      const draw = (say, tone = {}, span) => ({ say, hours: { cells: hours, tone, span: span ? { stretch: span } : {} } })
      yield draw('Seven days with their hours of sun. A good day has more than 6 of them.')
      yield draw('Days 3, 4 and 6 are good. Day 2 had exactly 6 hours, and that is not enough.', { good: [3, 4, 6], bad: [0, 1, 2, 5] })
      yield draw('Days 3 to 6: three good days and a bad one. This stretch counts and has 4 days.', { good: range(3, 7) }, [3, 6])
      yield draw('Days 1 to 6: three good and three bad. As many is not more, so this one does not count.', { bad: range(1, 7) }, [1, 6])
      yield draw('Days 2 to 6: three good, two bad. No longer stretch counts, so the answer is 5.', { good: range(2, 7) }, [2, 6])
    },
  },
  hidden: [
    { name: 'One day without sun', in: { hours: [0], k: 0 }, breaks: 'Taking a day with exactly `k` hours for a good one. Here 0 hours are not more than 0.', catches: ['Takes exactly k hours for enough'] },
    { name: 'One long day', in: { hours: [24], k: 23 }, breaks: 'Looking for stretches with as many good days as bad ones. A single good day is a stretch of its own.', catches: ['Looks for as many good days as bad ones'] },
    { name: 'Good days only', in: { hours: [9, 12, 7, 24], k: 6 }, breaks: 'Looking only for a total that is one lower. After day 3 the total is 4, and the start with its 0 is farther away than the first 3.', catches: ['Looks only for a total one lower'] },
    { name: 'The sun never shines enough', in: { hours: [24, 0, 24], k: 24 }, breaks: 'A start value of 1 for the answer, or `>=` in place of `>`. Nothing is more than 24.', catches: ['Takes exactly k hours for enough'] },
    { name: 'Bad days on both sides', in: { hours: [0, 8, 0], k: 4 }, breaks: 'Counting a stretch that is level. Days 0 and 1 hold one good day and one bad day, which is no lead.', catches: ['Looks for as many good days as bad ones'] },
    { name: 'The stretch begins with a bad day', in: { hours: [1, 1, 9, 9], k: 5 }, breaks: 'Letting days go as soon as the bad ones lead. Day 1 is bad, and still it belongs to the best stretch.', catches: ['Lets days go as soon as the bad ones lead'] },
    { name: 'The same total several times', in: { hours: [2, 2, 8, 2, 8, 2, 8], k: 5 }, breaks: 'Writing a total down again each time it comes. The total −2 is there after days 1, 3 and 5, and only day 1 gives 5 days.', catches: ['Keeps the last place of each total'] },
    { name: 'A good start, then only bad days', in: { hours: [9, 9, 9, 0, 0, 0, 0, 0], k: 3 }, breaks: 'Looking at the end of the list only. The best stretch ends at day 4, when the total is 1 for the last time.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Reading on from every day: 20 billion additions.', catches: ['every-start', 'Keeps the last place of each total', 'Lets days go as soon as the bad ones lead'] },
    { name: 'Largest size, first bad, then good', size: 200000, make: 'worst', want: ({ hours }) => hours.length - 1, breaks: 'A window that only moves forward. The total falls for 100,000 days, and nearly all of them belong to the answer.', catches: ['every-start', 'Lets days go as soon as the bad ones lead'] },
    { name: 'Largest size, good and bad in turns', size: 200000, make: (r, n) => ({ hours: Array.from({ length: n }, (_, i) => (i % 2 ? 24 : 0)), k: 12 }), want: ({ hours }) => hours.length - 1 - (hours.length % 2), breaks: 'Comparing each day with all earlier totals: here only the heights 0 and −1 come, each 100,000 times.', catches: ['every-start', 'Keeps the last place of each total'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ hours: r.ints(n, 0, n > 9 ? 24 : 10), k: n > 9 ? 12 : r.int(2, 8) }),
  worst: (n) => ({ hours: Array.from({ length: n }, (_, i) => (i < n / 2 ? 3 : 20)), k: 12 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Read on from every day',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n days is a start once and reads to the last day, n · (n + 1) / 2 days in all. For 1,000 days that is half a million.',
      idea: [
        'Begin at a day and go on to the end. Keep a lead on the way: one up for a good day, one down for a bad one.',
        'Whenever the lead is above 0, the days from the start up to here hold more good ones than bad ones. Remember the longest such stretch over all starts.',
      ],
      right: 'The two loops come to each first day with each last day once. At that moment the lead is the number of good days minus the number of bad days of just this stretch. So no stretch is left out, and none is taken that does not count.',
      use: 'For a year or ten of daily values it is fast enough, and nothing in it can go wrong.',
      views: { hours: { type: 'row', label: 'hours of sun' } },
      *steps({ hours, k }) {
        const n = hours.length, good = range(0, n).filter((i) => hours[i] > k), bad = range(0, n).filter((i) => hours[i] <= k)
        let best = 0, win = []
        yield { at: 'begin', say: `Good days have more than ${k} hours. No stretch is known yet, so the best length is 0.`, vars: { k, best }, hours: { cells: hours, tone: { good, bad } } }
        for (let start = 0; start < n; start++) {
          let lead = 0, last = -1
          for (let end = start; end < n; end++) {
            lead += hours[end] > k ? 1 : -1
            if (lead > 0) last = end
          }
          const length = last - start + 1, more = last >= 0 && length > best
          if (more) { best = length; win = range(start, last + 1) }
          yield {
            at: ['start', 'add', ...(more ? ['longer'] : [])],
            say: last < 0 ? `From day ${start} the good days never lead, up to the last day.` : `From day ${start} the good days lead for the last time after day ${last}: ${days(length)}${more ? ', the most so far.' : `, not more than ${best}.`}`,
            vars: { k, start, best },
            hours: { cells: hours, at: { start }, span: last < 0 ? {} : { stretch: [start, last] }, tone: { gone: range(0, start), ...(last < 0 ? { bad: [start] } : { [more ? 'good' : 'kept']: range(start, last + 1) }) } },
          }
        }
        yield { at: 'end', say: best ? `Every day was a start once. The longest stretch has ${days(best)}.` : 'Every day was a start once, and no stretch has more good days than bad ones.', vars: { k, best }, hours: { cells: hours, tone: { good: win } } }
        return best
      },
      code: {
        python: `
def longest_good_stretch(hours, k):
    best = 0                                       #@ begin
    for start in range(len(hours)):                #@ start
        lead = 0                                   #@ start
        for end in range(start, len(hours)):
            lead += 1 if hours[end] > k else -1    #@ add
            if lead > 0 and end - start + 1 > best:
                best = end - start + 1             #@ longer
    return best                                    #@ end
`,
        js: `
function longestGoodStretch(hours, k) {
  let best = 0;                                          //@ begin
  for (let start = 0; start < hours.length; start++) {   //@ start
    let lead = 0;                                        //@ start
    for (let end = start; end < hours.length; end++) {
      lead += hours[end] > k ? 1 : -1;                   //@ add
      if (lead > 0 && end - start + 1 > best) {
        best = end - start + 1;                          //@ longer
      }
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int longestGoodStretch(int[] hours, int k) {
    int best = 0;                                          //@ begin
    for (int start = 0; start < hours.length; start++) {   //@ start
      int lead = 0;                                        //@ start
      for (int end = start; end < hours.length; end++) {
        lead += hours[end] > k ? 1 : -1;                   //@ add
        if (lead > 0 && end - start + 1 > best) {
          best = end - start + 1;                          //@ longer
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

int longestGoodStretch(const vector<int>& hours, int k) {
  int n = hours.size(), best = 0;                //@ begin
  for (int start = 0; start < n; start++) {      //@ start
    int lead = 0;                                //@ start
    for (int end = start; end < n; end++) {
      lead += hours[end] > k ? 1 : -1;           //@ add
      if (lead > 0 && end - start + 1 > best) {
        best = end - start + 1;                  //@ longer
      }
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'new-lows',
      name: 'Keep the new lows and come back from the end',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk writes n + 1 totals. On the way back each low leaves the stack at most once, so both walks together take about 2n steps.',
      idea: [
        'Write down the running total for every moment, from the 0 before the first day to the one after the last day. A stretch counts when the total behind it is higher than the total in front of it.',
        'Only a moment with a new low is worth beginning at. If an earlier moment was as low or lower, a stretch from there is longer and no worse. The new lows go on a stack, the lowest and latest on top.',
        'Now try the ends from the last moment backwards. As long as the top of the stack is lower than this end, measure the stretch and take the low away: all ends still to come are nearer to it.',
      ],
      right: 'The best stretch begins at a new low, because otherwise an earlier start would give a longer one. When a low is taken away, it has just met the latest end that is higher, since the ends come from the back. So each low is measured with its best end, and the lows below it on the stack are higher and wait for an end that fits them.',
      use: 'It works just as well when days have weights, say −3 or +8, where the total can jump over a height.',
      views: { hours: { type: 'row', label: 'hours of sun' }, totals: { type: 'row', label: 'total at each moment' }, lows: { type: 'stack', label: 'moments with a new low' } },
      *steps({ hours, k }) {
        const totals = totalsOf(hours, k), n = hours.length, lows = [], cells = totals.map(sign)
        let best = 0
        for (let m = 0; m <= n; m++) if (!lows.length || totals[m] < totals[lows.at(-1)]) lows.push(m)
        const all = [...lows]
        yield { at: 'begin', say: 'Before the first day the total is 0. Each good day will lift it by one, each bad day lowers it by one.', vars: { k }, hours: { cells: hours, tone: { good: range(0, n).filter((i) => hours[i] > k), bad: range(0, n).filter((i) => hours[i] <= k) } }, totals: { cells: cells.map((t, m) => (m ? null : t)) }, lows: { cells: [] } }
        yield { at: ['total', 'low'], say: `The totals of all moments. ${all.length === 1 ? 'The total never falls below the 0 at the start, so only moment 0 is' : `It comes to a new low at the moments ${all.join(', ')}. Only these are`} worth beginning at.`, vars: { k }, totals: { cells, tone: { pair: all } }, lows: { cells: [...lows] } }
        for (let end = n; end >= 0 && lows.length; end--) {
          const low = lows.at(-1), below = range(0, end + 1).reverse().findIndex((m) => totals[m] > totals[low])
          if (below) {
            const to = below < 0 ? 0 : end - below + 1
            yield { at: 'back', say: `${to === end ? `The total at moment ${end} is` : `Back from moment ${end} to ${to} the totals are`} not higher than ${sign(totals[low])} on top of the stack, so no stretch ends there.`, vars: { end: to, best }, totals: { cells, at: { end: to }, tone: { pair: [...lows], gone: range(to, end + 1) } }, lows: { cells: [...lows] } }
            end = to
            continue
          }
          while (lows.length && totals[end] > totals[lows.at(-1)]) {
            const top = lows.pop(), length = end - top, more = length > best
            if (length < 0) {
              yield { at: 'take', say: `The low at moment ${top} lies behind moment ${end}. Nothing after it was higher, so it goes without a stretch.`, vars: { end, best }, totals: { cells, at: { end }, tone: { pair: [...lows], bad: [top] } }, lows: { cells: [...lows] } }
              continue
            }
            best = Math.max(best, length)
            yield { at: 'take', say: `From ${sign(totals[top])} at moment ${top} the total rises to ${sign(totals[end])} at moment ${end}: ${days(length)}${more ? ', the most so far' : `, not more than ${best}`}. This low is done.`, vars: { end, low: top, best }, hours: { cells: hours, span: { stretch: [top, end - 1] }, tone: { [more ? 'good' : 'kept']: range(top, end) } }, totals: { cells, at: { low: top, end }, tone: { pair: [...lows], [more ? 'good' : 'kept']: [top, end] } }, lows: { cells: [...lows] } }
          }
        }
        yield { at: 'end', say: best ? `The longest stretch has ${days(best)}.` : 'The total never rose between two moments, so no stretch has more good days than bad ones.', vars: { best }, totals: { cells }, lows: { cells: [...lows] } }
        return best
      },
      code: {
        python: `
def longest_good_stretch(hours, k):
    totals, lows, best = [0], [0], 0                       #@ begin
    for sun in hours:
        totals.append(totals[-1] + (1 if sun > k else -1)) #@ total
        if totals[-1] < totals[lows[-1]]:
            lows.append(len(totals) - 1)                   #@ low
    for end in range(len(hours), -1, -1):                  #@ back
        while lows and totals[end] > totals[lows[-1]]:
            best = max(best, end - lows.pop())             #@ take
    return best                                            #@ end
`,
        js: `
function longestGoodStretch(hours, k) {
  const totals = [0], lows = [0];                          //@ begin
  let best = 0;                                            //@ begin
  for (let i = 1; i <= hours.length; i++) {
    totals.push(totals[i - 1] + (hours[i - 1] > k ? 1 : -1));        //@ total
    if (totals[i] < totals[lows[lows.length - 1]]) lows.push(i);     //@ low
  }
  for (let end = hours.length; end >= 0; end--) {          //@ back
    while (lows.length > 0 && totals[end] > totals[lows[lows.length - 1]]) {
      best = Math.max(best, end - lows.pop());             //@ take
    }
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestGoodStretch(int[] hours, int k) {
    int n = hours.length, best = 0;                        //@ begin
    int[] totals = new int[n + 1];                         //@ begin
    Deque<Integer> lows = new ArrayDeque<>(List.of(0));    //@ begin
    for (int i = 1; i <= n; i++) {
      totals[i] = totals[i - 1] + (hours[i - 1] > k ? 1 : -1);       //@ total
      if (totals[i] < totals[lows.peek()]) lows.push(i);             //@ low
    }
    for (int end = n; end >= 0; end--) {                   //@ back
      while (!lows.isEmpty() && totals[end] > totals[lows.peek()]) {
        best = Math.max(best, end - lows.pop());           //@ take
      }
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestGoodStretch(const vector<int>& hours, int k) {
  int n = hours.size(), best = 0;                          //@ begin
  vector<int> totals(n + 1, 0), lows = {0};                //@ begin
  for (int i = 1; i <= n; i++) {
    totals[i] = totals[i - 1] + (hours[i - 1] > k ? 1 : -1);         //@ total
    if (totals[i] < totals[lows.back()]) lows.push_back(i);          //@ low
  }
  for (int end = n; end >= 0; end--) {                     //@ back
    while (!lows.empty() && totals[end] > totals[lows.back()]) {
      best = max(best, end - lows.back());                 //@ take
      lows.pop_back();                                     //@ take
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'first-place',
      name: 'Note where each total came first',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk. Each day takes one addition, at most one new note and one lookup, and the map never holds more than n totals.',
      idea: [
        'Let the total walk: one up for a good day, one down for a bad one. If it is above 0 after a day, all days from the very first one are already a stretch that counts, and none that ends here can be longer.',
        'If it is 0 or below, the days at the beginning have to go until the total in front is lower than the one now. The earliest such moment gives the longest stretch.',
        'The total cannot jump. On its way down from 0 it passes every height, so the first time it was lower at all is the first time it was lower by one. That moment stands in a map from total to day.',
      ],
      right: 'Say the total is t after this day, and t is at most 0. A longer stretch than the noted one would begin even earlier, at a moment with a total below t. But to get from 0 to below t, the total had to pass t − 1 first, and the note holds the first time it did. So no moment before the note is low enough.',
      use: 'The shortest way when every day counts the same. For days with different weights take the stack.',
      views: { hours: { type: 'row', label: 'hours of sun' }, walk: { type: 'grid', label: 'total after each day' }, first: { type: 'map', label: 'total → first day with it' } },
      *steps({ hours, k }) {
        const totals = totalsOf(hours, k), n = hours.length, first = new Map()
        const notes = () => [...first].map(([t, day]) => [sign(t), day])
        let best = 0, win = []
        yield { at: 'begin', say: `The total stands at 0 before the first day. A day with more than ${k} hours lifts it, any other day lowers it.`, vars: { k, best }, hours: { cells: hours }, walk: walkOf(totals, 0, { now: [0] }), first: { pairs: [] } }
        for (let day = 0; day < n; day++) {
          const total = totals[day + 1], fresh = !first.has(total), way = `Day ${day} is ${hours[day] > k ? 'good' : 'bad'}, the total ${hours[day] > k ? 'rises' : 'falls'} to ${sign(total)}`
          if (fresh) first.set(total, day)
          const note = first.get(total - 1), from = total > 0 ? 0 : note === undefined ? null : note + 1, length = from === null ? 0 : day - from + 1, more = length > best
          if (more) { best = length; win = range(from, day + 1) }
          yield {
            at: ['total', ...(fresh ? ['note'] : []), ...(total > 0 ? ['whole'] : from === null ? [] : ['join'])],
            say: total > 0 ? `${way}. That is above 0, so the good days lead from the very start: ${days(length)}.`
              : from === null ? `${way}${fresh ? ' for the first time' : ''}. It was never lower, so no stretch that counts ends here.`
                : `${way}. It was first at ${sign(total - 1)} after day ${note}. Since then it rose by one: ${days(length)}${more ? ', the best' : ''}.`,
            vars: { day, total, best },
            hours: { cells: hours, at: { day }, span: from === null ? {} : { stretch: [from, day] }, tone: from === null ? { now: [day] } : { [more ? 'good' : 'kept']: range(from, day + 1) } },
            walk: walkOf(totals, day + 1, { kept: range(0, day + 2), ...(from === null ? {} : { good: range(from + 1, day + 2), pair: [from] }), now: [day + 1] }),
            first: { pairs: notes(), tone: { ...(fresh ? { now: [sign(total)] } : {}), ...(total <= 0 && from !== null ? { pair: [sign(total - 1)] } : {}) } },
          }
        }
        yield { at: 'end', say: best ? `The last day is through. The longest stretch has ${days(best)}.` : 'The total only fell. No stretch has more good days than bad ones.', vars: { best }, hours: { cells: hours, tone: { good: win } }, walk: walkOf(totals, n, { kept: range(0, n + 1), ...(win.length ? { good: win.map((d) => d + 1), pair: [win[0]] } : {}) }), first: { pairs: notes() } }
        return best
      },
      code: {
        python: `
def longest_good_stretch(hours, k):
    first = {}                                     #@ begin
    total = best = 0                               #@ begin
    for day, sun in enumerate(hours):
        total += 1 if sun > k else -1              #@ total
        if total not in first:
            first[total] = day                     #@ note
        if total > 0:
            best = day + 1                         #@ whole
        elif total - 1 in first:
            best = max(best, day - first[total - 1])   #@ join
    return best                                    #@ end
`,
        js: `
function longestGoodStretch(hours, k) {
  const first = new Map();                         //@ begin
  let total = 0, best = 0;                         //@ begin
  for (let day = 0; day < hours.length; day++) {
    total += hours[day] > k ? 1 : -1;              //@ total
    if (!first.has(total)) first.set(total, day);  //@ note
    if (total > 0) {
      best = day + 1;                              //@ whole
    } else if (first.has(total - 1)) {
      best = Math.max(best, day - first.get(total - 1));   //@ join
    }
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestGoodStretch(int[] hours, int k) {
    Map<Integer, Integer> first = new HashMap<>();       //@ begin
    int total = 0, best = 0;                             //@ begin
    for (int day = 0; day < hours.length; day++) {
      total += hours[day] > k ? 1 : -1;                  //@ total
      if (!first.containsKey(total)) first.put(total, day);      //@ note
      if (total > 0) {
        best = day + 1;                                  //@ whole
      } else if (first.containsKey(total - 1)) {
        best = Math.max(best, day - first.get(total - 1));       //@ join
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int longestGoodStretch(const vector<int>& hours, int k) {
  unordered_map<int, int> first;                         //@ begin
  int total = 0, best = 0;                               //@ begin
  for (int day = 0; day < (int)hours.size(); day++) {
    total += hours[day] > k ? 1 : -1;                    //@ total
    if (!first.count(total)) first[total] = day;         //@ note
    if (total > 0) {
      best = day + 1;                                    //@ whole
    } else if (first.count(total - 1)) {
      best = max(best, day - first[total - 1]);          //@ join
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets days go as soon as the bad ones lead',
      js: `
function longestGoodStretch(hours, k) {
  let left = 0, lead = 0, best = 0;
  for (let day = 0; day < hours.length; day++) {
    lead += hours[day] > k ? 1 : -1;
    while (left <= day && lead <= 0) {
      lead -= hours[left] > k ? 1 : -1;
      left++;
    }
    best = Math.max(best, day - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the last place of each total',
      js: `
function longestGoodStretch(hours, k) {
  const place = new Map();
  let total = 0, best = 0;
  for (let day = 0; day < hours.length; day++) {
    total += hours[day] > k ? 1 : -1;
    place.set(total, day);
    if (total > 0) best = day + 1;
    else if (place.has(total - 1)) best = Math.max(best, day - place.get(total - 1));
  }
  return best;
}
`,
    },
    {
      name: 'Looks only for a total one lower',
      js: `
function longestGoodStretch(hours, k) {
  const first = new Map([[0, -1]]);
  let total = 0, best = 0;
  for (let day = 0; day < hours.length; day++) {
    total += hours[day] > k ? 1 : -1;
    if (!first.has(total)) first.set(total, day);
    if (first.has(total - 1)) best = Math.max(best, day - first.get(total - 1));
  }
  return best;
}
`,
    },
    {
      name: 'Takes exactly k hours for enough',
      js: `
function longestGoodStretch(hours, k) {
  const first = new Map();
  let total = 0, best = 0;
  for (let day = 0; day < hours.length; day++) {
    total += hours[day] >= k ? 1 : -1;
    if (!first.has(total)) first.set(total, day);
    if (total > 0) best = day + 1;
    else if (first.has(total - 1)) best = Math.max(best, day - first.get(total - 1));
  }
  return best;
}
`,
    },
    {
      name: 'Looks for as many good days as bad ones',
      js: `
function longestGoodStretch(hours, k) {
  const first = new Map([[0, -1]]);
  let total = 0, best = 0;
  for (let day = 0; day < hours.length; day++) {
    total += hours[day] > k ? 1 : -1;
    if (!first.has(total)) first.set(total, day);
    best = Math.max(best, day - first.get(total));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'A window that lets go too early', text: 'A window works when a longer stretch is never better than a shorter one inside it. Here a bad day in front can still pay off, because good days come later. So the left end cannot be decided at the moment the bad days lead.', wrong: 'Lets days go as soon as the bad ones lead', shows: { hours: [1, 1, 9, 9], k: 5 } },
    { title: 'Writing a total down again', text: 'The same total comes many times. For a long stretch the earliest moment is the one that counts, so a note is made once and never changed.', wrong: 'Keeps the last place of each total', shows: { hours: [2, 2, 8, 2, 8], k: 5 } },
    { title: 'Forgetting the stretch from the first day', text: 'When the total is 4, the first 3 is not the best partner. The 0 before the first day is lower too and lies farther back. Above 0 the answer is the whole beginning.', wrong: 'Looks only for a total one lower', shows: { hours: [9, 12], k: 6 } },
    { title: 'Counting a day with exactly k hours', text: 'The task says more than `k`. A day with exactly `k` hours is bad and pulls the total down.', wrong: 'Takes exactly k hours for enough', shows: { hours: [4], k: 4 } },
  ],
  questions: [
    { q: 'Why is it enough to look for a total that is one lower?', a: 'Because the total moves by exactly one each day. To be two lower it must have been one lower before, so the first moment one lower is always earlier. This only holds for totals of 0 and below, since the walk starts at 0.' },
    { q: 'Why does a sliding window fail here?', a: 'A window needs a rule that stays broken once it is broken. A stretch with more bad days than good ones can become fine again a few days later, so throwing its first days away is a guess.' },
    { q: 'What if the days have weights like −3 or +8?', a: 'Then the total can jump over a height, and the map may miss the best moment. The stack with the new lows still works, because it asks for lower totals and not for one certain total.' },
    { q: 'Can it be done without a map?', a: 'Yes. New lows come one after the other: −1, −2, −3 and so on. A list whose place number i holds the day of the first −i does the same work.' },
  ],
  related: ['longest-stretch-with-as-many-zeros-as-ones', 'farthest-pair-that-does-not-fall', 'count-stretches-with-given-sum'],
}
