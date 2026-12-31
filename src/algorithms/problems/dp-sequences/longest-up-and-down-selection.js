const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const nights = (n) => (n === 1 ? '1 night' : `${n} nights`)

export default {
  rank: 504,
  title: 'Longest selection that rises and then falls',
  known: ['bitonic subsequence'],
  also: ['longest bitonic subsequence', 'longest mountain subsequence', 'up and down selection'],
  level: 'medium',
  tags: ['dynamic programming', 'binary search', 'recursion'],
  topics: ['dp-lis'],
  about: 'Choose huts along a trail so that you sleep higher every night, then lower every night, and spend as many nights as possible.',

  task: [
    'A trail goes past many huts. `heights` says how high each one lies, in the order in which you come past them. You walk the trail once, never back, and choose the huts to sleep in.',
    'At first each night has to be higher than the one before, and after the highest night each has to be lower. A tour that only goes up is fine, and so is one that only goes down. Two nights in a row at the same height are not allowed. Return the largest number of nights.',
  ],
  call: {
    name: 'mostNights',
    takes: { heights: { type: 'int[]', label: 'Heights of the huts', min: 0, max: 1000000, least: 1, upTo: 20000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { heights: [3, 9, 4, 5, 8, 6, 1, 2] }, out: 6, why: '3, 4, 5, 8 on the way up, then 6 and 1. With the highest hut, the 9, no tour has more than 5 nights.' },
    { in: { heights: [7, 5, 5, 2] }, out: 3, why: '7, 5, 2 only goes down, and that is allowed. The second 5 is no lower than the first.' },
    { in: { heights: [6, 2, 7, 3] }, out: 3, why: '2, 7, 3 or 6, 7, 3. All four huts would go down, up and down again.' },
  ],
  limits: [
    { is: '1 to 20,000 huts', so: 'Comparing each hut with all others takes 400 million steps. That is still possible, but noticeably slow.' },
    { is: 'Heights from 0 to 1,000,000', so: 'Only higher and lower matter, the size of a difference never does.' },
  ],
  hints: [
    'Every tour has a highest night. Suppose somebody tells you which hut that is. What is left to find out?',
    'The way up to that hut and the way down from it have nothing to do with each other. Each can be made as long as possible on its own.',
    'A way down, read from its end, is a way up. So one method is enough, used once from the left and once from the right.',
  ],
  asks: {
    views: { heights: { type: 'row', label: 'heights of the huts along the trail', bars: true } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, heights: { cells: heights, tone } })
      yield draw('Eight huts stand along a trail that leads from left to right. The bars show how high they lie.')
      yield draw('4, 5, 8, 6 is a tour with 4 nights: higher each night up to the 8, and lower after it.', { good: [2, 3, 4, 5] })
      yield draw('3, 9, 4, 8 is none. Once it has gone down to 4, it must not go up again.', { pair: [0, 1, 2], bad: [4] })
      yield draw('You may walk past huts, but never back. So 8 first and then the 5 on its left is not possible.', { pair: [4], bad: [3] })
      yield draw('3, 4, 5, 8, 6, 1 has 6 nights, and no tour has more. Return 6.', { good: [0, 2, 3, 4, 5, 6] })
    },
  },
  cases: [
    { name: 'One hut', in: { heights: [4] } },
    { name: 'All at the same height', in: { heights: [5, 5, 5, 5] } },
    { name: 'Only up', in: { heights: [1, 3, 4, 8, 9] } },
    { name: 'Only down', in: { heights: [9, 6, 5, 1] } },
    { name: 'A valley', in: { heights: [8, 5, 2, 4, 7, 9] } },
    { name: 'Two tops of the same height', in: { heights: [2, 7, 7, 3] } },
    { name: 'The same height twice on both sides', in: { heights: [2, 4, 4, 6, 3, 3, 1] } },
    { name: 'The highest hut comes first', in: { heights: [9, 2, 4, 6, 3] } },
    { name: 'The long fall comes before the long rise', in: { heights: [9, 7, 5, 3, 1, 2, 4, 6] } },
    { name: 'Lowest and highest', in: { heights: [0, 1000000, 0, 1000000] } },
  ],
  large: [1000, 20000],
  random: (r, n = null) => (n ? { heights: r.ints(n, 0, 1000000) } : { heights: r.ints(r.int(1, 8), 0, r.pick([4, 9, 20])) }),
  worst: (n) => ({ heights: range(0, n).map((i) => (2 * i < n ? 2 * i : 2 * (n - i) - 1)) }),

  approaches: [
    {
      id: 'walk-every-tour',
      name: 'Walk every tour',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If the huts lie higher and higher, every choice of huts is a tour, over a million of them for 20 huts. The space is for the tour in hand.',
      idea: [
        'Begin in any hut. From where you are, try each later hut as the next one. A higher one is allowed only as long as the tour has not gone down yet, a lower one always.',
        'So besides the hut you are in, you have to remember one more thing: whether the way down has begun. The longest tour met on the way is the answer.',
      ],
      right: 'Each tour has a first night, a second night and so on, and at each of them all huts that may follow are tried. So no tour is left out. A hut that breaks the rule is never stepped into, so nothing wrong is counted either.',
      use: 'To check a faster way with up to 20 huts.',
      views: { heights: { type: 'row', label: 'heights', bars: true } },
      *steps({ heights }) {
        const n = heights.length, asked = range(0, n).map(() => 0)
        let best = []
        const draw = (at, say, vars, tone) => ({ at, say, vars: { ...vars, 'best so far': best.length }, heights: { cells: heights, tone } })
        let count = 0, own = 0, all = 0
        function* walk(tour, falling) {
          const i = tour.at(-1)
          count++
          asked[i]++
          own = Math.max(own, tour.length)
          if (tour.length > best.length) {
            best = tour
            const go = tour.length === 1 ? `Begin in the hut at ${heights[i]}. That is 1 night.` : `Go ${falling ? 'down' : 'up'} to ${heights[i]}. ${spoken(tour.map((k) => heights[k]))} are ${tour.length} nights, more than before.`
            yield draw(tour.length === 1 ? 'start' : falling ? 'down' : 'up', go, { falling }, { good: tour })
          }
          for (const j of range(i + 1, n)) {
            if (heights[j] < heights[i]) yield* walk([...tour, j], true)
            else if (heights[j] > heights[i] && !falling) yield* walk([...tour, j], false)
          }
        }
        for (const first of range(0, n)) {
          count = own = 0
          yield* walk([first], false)
          all += count
          yield draw('start', `${count === 1 ? 'One tour begins' : `${count} tours begin`} at ${heights[first]}, the longest has ${nights(own)}. The best so far is ${best.length}.`, { first }, { now: [first], gone: range(0, first) })
        }
        const most = asked.indexOf(Math.max(...asked.slice(0, -1)))
        yield draw('end', `The longest tour has ${nights(best.length)}.${asked[most] > 2 ? ` ${all} tours were walked. ${asked[most]} of them came to the hut at ${heights[most]}, and each time all that may follow was tried anew.` : ''}`, {}, { good: best })
        return best.length
      },
      code: {
        python: `
def most_nights(heights):
    def nights_from(i, falling):
        best = 0
        for j in range(i + 1, len(heights)):
            if heights[j] < heights[i]:
                best = max(best, nights_from(j, True))    #@ down
            elif heights[j] > heights[i] and not falling:
                best = max(best, nights_from(j, False))   #@ up
        return best + 1

    longest = 0
    for first in range(len(heights)):
        longest = max(longest, nights_from(first, False)) #@ start
    return longest                                        #@ end
`,
        js: `
function mostNights(heights) {
  function nightsFrom(i, falling) {
    let best = 0;
    for (let j = i + 1; j < heights.length; j++) {
      if (heights[j] < heights[i]) {
        best = Math.max(best, nightsFrom(j, true));       //@ down
      } else if (heights[j] > heights[i] && !falling) {
        best = Math.max(best, nightsFrom(j, false));      //@ up
      }
    }
    return best + 1;
  }

  let longest = 0;
  for (let first = 0; first < heights.length; first++) {
    longest = Math.max(longest, nightsFrom(first, false));   //@ start
  }
  return longest;                                         //@ end
}
`,
        java: `
class Solution {
  static int mostNights(int[] heights) {
    int longest = 0;
    for (int first = 0; first < heights.length; first++) {
      longest = Math.max(longest, nightsFrom(heights, first, false));   //@ start
    }
    return longest;                                       //@ end
  }

  static int nightsFrom(int[] heights, int i, boolean falling) {
    int best = 0;
    for (int j = i + 1; j < heights.length; j++) {
      if (heights[j] < heights[i]) {
        best = Math.max(best, nightsFrom(heights, j, true));    //@ down
      } else if (heights[j] > heights[i] && !falling) {
        best = Math.max(best, nightsFrom(heights, j, false));   //@ up
      }
    }
    return best + 1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int nightsFrom(const vector<int>& heights, int i, bool falling) {
  int best = 0;
  for (int j = i + 1; j < (int)heights.size(); j++) {
    if (heights[j] < heights[i]) {
      best = max(best, nightsFrom(heights, j, true));     //@ down
    } else if (heights[j] > heights[i] && !falling) {
      best = max(best, nightsFrom(heights, j, false));    //@ up
    }
  }
  return best + 1;
}

int mostNights(const vector<int>& heights) {
  int longest = 0;
  for (int first = 0; first < (int)heights.size(); first++) {
    longest = max(longest, nightsFrom(heights, first, false));   //@ start
  }
  return longest;                                         //@ end
}
`,
      },
    },
    {
      id: 'split-at-the-top',
      name: 'Split every tour at its top',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each hut all huts on its left are looked at, and later all on its right. That is n · (n - 1) looks in all.',
      idea: [
        'Every tour has one highest hut, its top. On the left of the top the tour only rises, on the right it only falls. So ask two smaller questions for each hut: how many nights has the longest way up that ends here, and how many the longest way down that begins here?',
        '`up[i]` leans on the lower huts before hut i: take the largest `up` among them and add 1. `down[i]` leans in the same way on the lower huts after it. With hut i as the top the tour has `up[i] + down[i] - 1` nights.',
      ],
      right: 'What you do before the top does not limit what you may do after it, because only the top itself touches both parts. So the best tour with hut i as its top is the longest way up to it joined to the longest way down from it. The top is counted in both numbers, so 1 is taken off. Some hut is the top of the best tour, and all of them are tried.',
      use: 'Up to a few thousand huts, and whenever a choice has to do one thing first and the opposite afterwards.',
      views: { heights: { type: 'row', label: 'heights', bars: true }, up: { type: 'row', label: 'up: longest way up that ends here', index: false }, down: { type: 'row', label: 'down: longest way down that begins here', index: false } },
      *steps({ heights }) {
        const n = heights.length, up = Array(n).fill(''), down = Array(n).fill(''), before = Array(n).fill(-1), after = Array(n).fill(-1)
        const chain = (i, link) => { const way = [i]; while (link[way.at(-1)] >= 0) way.push(link[way.at(-1)]); return way }
        const draw = (at, say, vars, tone = {}, ups = {}, downs = {}, span = {}) => ({ at, say, vars, heights: { cells: heights, tone, span }, up: { cells: up, tone: ups }, down: { cells: down, tone: downs } })
        yield draw('up', 'Think of one hut as the top. The way up to it and the way down from it are two separate questions. First the ways up, from left to right.', {})
        for (let i = 0; i < n; i++) {
          const low = range(0, i).filter((j) => heights[j] < heights[i])
          before[i] = low.reduce((a, j) => (a < 0 || up[j] > up[a] ? j : a), -1)
          const b = before[i]
          up[i] = b < 0 ? 1 : up[b] + 1
          yield draw(b < 0 ? 'up' : ['up', 'up-on'], b < 0 ? `${heights[i]}: no hut before it lies lower, so a way up can only begin here. up is 1.` : `${heights[i]}: ${low.length > 1 ? `of the lower huts before it, ${heights[b]} has the longest way up, ${up[b]}` : `the only lower hut before it is ${heights[b]}, its way up has ${up[b]}`}. One night more makes ${up[i]}.`, { i, 'up[i]': up[i] }, { pair: low, now: [i] }, { pair: low, good: [i], ...(b >= 0 && { kept: [b] }) })
        }
        for (let i = n - 1; i >= 0; i--) {
          const low = range(i + 1, n).filter((j) => heights[j] < heights[i])
          after[i] = low.reduce((a, j) => (a < 0 || down[j] > down[a] ? j : a), -1)
          const a = after[i]
          down[i] = a < 0 ? 1 : down[a] + 1
          const say = a < 0 ? `${heights[i]}: no hut after it lies lower. down is 1.` : `${heights[i]}: ${low.length > 1 ? `of the lower huts after it, ${heights[a]} has the longest way down, ${down[a]}` : `the only lower hut after it is ${heights[a]}, its way down has ${down[a]}`}. So ${down[a]} + 1 = ${down[i]}.`
          yield draw(a < 0 ? 'down' : ['down', 'down-on'], i === n - 1 ? `Now the ways down, from right to left. ${say}` : say, { i, 'down[i]': down[i] }, { pair: low, now: [i] }, {}, { pair: low, good: [i], ...(a >= 0 && { kept: [a] }) })
        }
        let longest = 0, top = 0
        for (let i = 0; i < n; i++) {
          const sum = up[i] + down[i] - 1
          if (sum <= longest) continue
          longest = sum
          top = i
          const left = chain(i, before), right = chain(i, after)
          yield draw('join', `${heights[i]} as the top: ${up[i]} up and ${down[i]} down share this one night, so ${up[i]} + ${down[i]} - 1 = ${sum}. ${i ? 'More than before.' : ''}`.trim(), { i, longest }, { pair: left, kept: right, now: [i] }, { now: [i] }, { now: [i] })
        }
        const way = [...chain(top, before).reverse(), ...chain(top, after).slice(1)]
        yield draw('end', `No other top gives more. The longest tour has ${nights(longest)}: ${way.map((k) => heights[k]).join(', ')}.`, { longest }, { good: way })
        return longest
      },
      code: {
        python: `
def most_nights(heights):
    n = len(heights)
    up, down = [1] * n, [1] * n
    for i in range(n):
        for j in range(i):
            if heights[j] < heights[i] and up[j] + 1 > up[i]:   #@ up
                up[i] = up[j] + 1                 #@ up-on
    for i in range(n - 1, -1, -1):
        for j in range(i + 1, n):
            if heights[j] < heights[i] and down[j] + 1 > down[i]:   #@ down
                down[i] = down[j] + 1             #@ down-on
    longest = 0
    for i in range(n):
        longest = max(longest, up[i] + down[i] - 1)   #@ join
    return longest                                #@ end
`,
        js: `
function mostNights(heights) {
  const n = heights.length;
  const up = new Array(n).fill(1), down = new Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (heights[j] < heights[i] && up[j] + 1 > up[i]) {   //@ up
        up[i] = up[j] + 1;                        //@ up-on
      }
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) {
      if (heights[j] < heights[i] && down[j] + 1 > down[i]) {   //@ down
        down[i] = down[j] + 1;                    //@ down-on
      }
    }
  }
  let longest = 0;
  for (let i = 0; i < n; i++) {
    longest = Math.max(longest, up[i] + down[i] - 1);   //@ join
  }
  return longest;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostNights(int[] heights) {
    int n = heights.length;
    int[] up = new int[n], down = new int[n];
    Arrays.fill(up, 1);
    Arrays.fill(down, 1);
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < i; j++) {
        if (heights[j] < heights[i]) {
          up[i] = Math.max(up[i], up[j] + 1);     //@ up up-on
        }
      }
    }
    for (int i = n - 1; i >= 0; i--) {
      for (int j = i + 1; j < n; j++) {
        if (heights[j] < heights[i]) {
          down[i] = Math.max(down[i], down[j] + 1);   //@ down down-on
        }
      }
    }
    int longest = 0;
    for (int i = 0; i < n; i++) {
      longest = Math.max(longest, up[i] + down[i] - 1);   //@ join
    }
    return longest;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostNights(const vector<int>& heights) {
  int n = heights.size();
  vector<int> up(n, 1), down(n, 1);
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      if (heights[j] < heights[i]) {
        up[i] = max(up[i], up[j] + 1);            //@ up up-on
      }
    }
  }
  for (int i = n - 1; i >= 0; i--) {
    for (int j = i + 1; j < n; j++) {
      if (heights[j] < heights[i]) {
        down[i] = max(down[i], down[j] + 1);      //@ down down-on
      }
    }
  }
  int longest = 0;
  for (int i = 0; i < n; i++) {
    longest = max(longest, up[i] + down[i] - 1);  //@ join
  }
  return longest;                                 //@ end
}
`,
      },
    },
    {
      id: 'lowest-ends-from-both-sides',
      name: 'The same walk from both sides',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two walks with one binary search for each hut. For 20,000 huts that is about 600,000 steps instead of 400 million.',
      idea: [
        'Fill `up` without looking back at every hut. Keep a list `ends`: for ways up of 1, 2, 3 … nights the lowest hut such a way can end in. These heights rise. A new hut can go behind every way that ends lower, and a binary search finds the longest of those.',
        'For `down` no second method is needed. A way down, walked backwards, is a way up. So send the same walk over the trail from right to left, and what it writes down is `down`.',
      ],
      right: 'Of all ways up with the same number of nights, one that ends lowest can be continued by every hut that could continue another one. So it is enough to know the lowest end for each number of nights. If `ends` has p entries below the new hut, a way of p nights can go on to it and none of p + 1 can, so its number is p + 1. Seen from the right a fall is a rise, so the same holds for `down`.',
      use: 'For long lists. Turning the list around instead of writing the same thing twice also saves half of the places for a mistake.',
      views: { table: { type: 'grid', label: 'for each hut' }, ends: { type: 'row', label: 'ends: lowest end of a way with 1, 2, 3 … nights' } },
      *steps({ heights }) {
        const n = heights.length, up = Array(n).fill(''), down = Array(n).fill('')
        let ends = []
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, table: { rows: [heights, up, down], left: ['hut', 'up', 'down'], top: range(0, n), tone }, ends: { cells: ends, tone: look } })
        yield draw('up', 'First from left to right. `ends` is empty, because no way up is known yet.', {})
        for (const [side, order, line, r] of [['up', range(0, n), up, 1], ['down', range(0, n).reverse(), down, 2]]) {
          if (r === 2) { ends = []; yield draw('down', 'The ways up are done. Now the same from right to left, with a new list: what falls to the right, rises to the left.', {}, { kept: range(0, n).map((c) => [1, c]) }) }
          for (const i of order) {
            const h = heights[i], found = ends.findIndex((e) => e >= h), p = found < 0 ? ends.length : found, old = ends[p]
            ends[p] = h
            line[i] = p + 1
            const lower = p ? `${p === 1 ? 'One end is' : `${p} ends are`} lower, so a way of ${nights(p)} can go on to it` : ends.length > 1 || old !== undefined ? 'No end is lower, so a way can only begin here' : 'It is the first hut'
            const then = old === undefined ? `${h} goes behind ${p === 1 ? 'it' : 'them'}` : old === h ? `the end ${h} is known` : `${h} is a lower end than ${old} and takes its place`
            yield draw(['find', 'put', old === undefined ? 'new' : 'over', 'write'], `${h}: ${lower}. ${side} is ${p + 1}, and ${p || old !== undefined ? then : 'it is the first end'}.`, { h, p }, { now: [[0, i]], good: [[r, i]], ...(r === 2 && { kept: range(0, n).map((c) => [1, c]) }) }, { pair: range(0, p), good: [p] })
          }
        }
        const sums = range(0, n).map((i) => up[i] + down[i] - 1), longest = Math.max(...sums), top = sums.indexOf(longest)
        yield draw('end', `Add both numbers of each hut and take off 1 for the shared night. The largest sum is at ${heights[top]}: ${up[top]} + ${down[top]} - 1 = ${longest}.`, { longest }, { now: [[0, top]], good: [[1, top], [2, top]] })
        return longest
      },
      code: {
        python: `
from bisect import bisect_left

def rises(heights):
    ends, nights = [], []
    for h in heights:
        p = bisect_left(ends, h)             #@ find
        if p == len(ends):                   #@ put
            ends.append(h)                   #@ new
        else:
            ends[p] = h                      #@ over
        nights.append(p + 1)                 #@ write
    return nights

def most_nights(heights):
    up = rises(heights)                      #@ up
    down = rises(heights[::-1])[::-1]        #@ down
    return max(u + d - 1 for u, d in zip(up, down))   #@ end
`,
        js: `
function rises(heights) {
  const ends = [], nights = [];
  for (const h of heights) {
    let p = 0, end = ends.length;
    while (p < end) {
      const middle = (p + end) >> 1;
      if (ends[middle] < h) p = middle + 1;  //@ find
      else end = middle;
    }
    ends[p] = h;                             //@ put new over
    nights.push(p + 1);                      //@ write
  }
  return nights;
}

function mostNights(heights) {
  const up = rises(heights);                 //@ up
  const down = rises([...heights].reverse()).reverse();   //@ down
  return up.reduce((best, u, i) => Math.max(best, u + down[i] - 1), 0);   //@ end
}
`,
        java: `
class Solution {
  static int mostNights(int[] heights) {
    int n = heights.length, longest = 0;
    int[] back = new int[n];
    for (int i = 0; i < n; i++) back[i] = heights[n - 1 - i];
    int[] up = rises(heights);               //@ up
    int[] down = rises(back);                //@ down
    for (int i = 0; i < n; i++) {
      longest = Math.max(longest, up[i] + down[n - 1 - i] - 1);   //@ end
    }
    return longest;                          //@ end
  }

  static int[] rises(int[] heights) {
    int[] ends = new int[heights.length], nights = new int[heights.length];
    int count = 0;
    for (int i = 0; i < heights.length; i++) {
      int p = 0, end = count;
      while (p < end) {
        int middle = (p + end) / 2;
        if (ends[middle] < heights[i]) p = middle + 1;   //@ find
        else end = middle;
      }
      ends[p] = heights[i];                  //@ put new over
      if (p == count) count++;               //@ new
      nights[i] = p + 1;                     //@ write
    }
    return nights;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> rises(const vector<int>& heights) {
  vector<int> ends, nights;
  for (int h : heights) {
    int p = lower_bound(ends.begin(), ends.end(), h) - ends.begin();   //@ find
    if (p == (int)ends.size()) ends.push_back(h);   //@ put new
    else ends[p] = h;                        //@ over
    nights.push_back(p + 1);                 //@ write
  }
  return nights;
}

int mostNights(const vector<int>& heights) {
  int n = heights.size(), longest = 0;
  vector<int> up = rises(heights);           //@ up
  vector<int> down = rises(vector<int>(heights.rbegin(), heights.rend()));   //@ down
  for (int i = 0; i < n; i++) {
    longest = max(longest, up[i] + down[n - 1 - i] - 1);   //@ end
  }
  return longest;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the highest hut as the top',
      js: `
function mostNights(heights) {
  const n = heights.length, up = Array(n).fill(1), down = Array(n).fill(1);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (heights[j] < heights[i]) up[i] = Math.max(up[i], up[j] + 1);
  for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j < n; j++) if (heights[j] < heights[i]) down[i] = Math.max(down[i], down[j] + 1);
  let top = 0;
  for (let i = 1; i < n; i++) if (heights[i] > heights[top]) top = i;
  return up[top] + down[top] - 1;
}
`,
    },
    {
      name: 'Adds the best rise and the best fall, wherever they are',
      js: `
function mostNights(heights) {
  const n = heights.length, up = Array(n).fill(1), down = Array(n).fill(1);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
    if (heights[j] < heights[i]) up[i] = Math.max(up[i], up[j] + 1);
    if (heights[j] > heights[i]) down[i] = Math.max(down[i], down[j] + 1);
  }
  let rise = 1, fall = 1;
  for (let i = 0; i < n; i++) { rise = Math.max(rise, up[i]); fall = Math.max(fall, down[i]); }
  return rise + fall - 1;
}
`,
    },
    {
      name: 'Insists on a way up and a way down',
      js: `
function mostNights(heights) {
  const n = heights.length, up = Array(n).fill(1), down = Array(n).fill(1);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (heights[j] < heights[i]) up[i] = Math.max(up[i], up[j] + 1);
  for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j < n; j++) if (heights[j] < heights[i]) down[i] = Math.max(down[i], down[j] + 1);
  let best = 0;
  for (let i = 0; i < n; i++) if (up[i] > 1 && down[i] > 1) best = Math.max(best, up[i] + down[i] - 1);
  return best;
}
`,
    },
    {
      name: 'Lets a hut of the same height follow',
      js: `
function mostNights(heights) {
  const n = heights.length, up = Array(n).fill(1), down = Array(n).fill(1);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (heights[j] <= heights[i]) up[i] = Math.max(up[i], up[j] + 1);
  for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j < n; j++) if (heights[j] <= heights[i]) down[i] = Math.max(down[i], down[j] + 1);
  return Math.max(...up.map((u, i) => u + down[i] - 1));
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the highest hut as the top', text: 'The highest hut can stand so early or so late that hardly anything fits on one side of it. Every hut has to be tried as the top.', wrong: 'Takes the highest hut as the top', shows: { heights: [9, 1, 2, 3] } },
    { title: 'Joining a rise and a fall that do not meet', text: 'The longest rise and the longest fall of the whole list may lie anywhere. They can only be joined in a hut in which one ends and the other begins, so the two numbers have to be kept for each hut.', wrong: 'Adds the best rise and the best fall, wherever they are', shows: { heights: [5, 3, 1, 2, 4] } },
    { title: 'Counting the top twice', text: 'Both numbers of a hut include the hut itself. Without the `- 1` a single hut would already give 2 nights.' },
    { title: 'Leaving out tours in one direction', text: 'A tour that only rises has its top at the end, one that only falls has it at the beginning. Then `down` or `up` is 1, and the same sum is right without a special case.', wrong: 'Insists on a way up and a way down', shows: { heights: [2, 5, 6] } },
    { title: 'Allowing equal heights', text: 'Every night has to be higher or lower than the one before. For the binary search this means: only ends that are truly lower count, so look for the first end that is not lower.', wrong: 'Lets a hut of the same height follow', shows: { heights: [4, 4] } },
  ],
  questions: [
    { q: 'What is a bitonic subsequence?', a: 'A choice of numbers, in the order of the list, that first rises and then falls. One of the two parts may be empty. The word means that it goes in two directions.' },
    { q: 'How do I get the huts themselves?', a: 'Remember for each hut from which one its best `up` came, and in the same way for `down`. Begin at the best top and follow both trails outwards. The part on the left has to be turned around at the end.' },
    { q: 'What if the tour may have several tops?', a: 'If it may change direction as often as it likes, but every night has to be higher or lower than the last, there is no top to split at. If the direction has to change each night, see the longest selection in zigzag.' },
    { q: 'Can I take the fewest huts away until only a mountain is left?', a: 'Yes, it is the same question. The fewest huts to remove are all huts minus the longest tour. If the mountain needs a real slope on both sides, skip the tops with an `up` or a `down` of 1.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-rising-stretch', 'find-a-peak'],
}
