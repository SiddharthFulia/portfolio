const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (list) => list.reduce((sum, x) => sum + x, 0)
const bricks = (n) => `${n} ${n === 1 ? 'brick' : 'bricks'}`
const towersOf = (n) => `${n} ${n === 1 ? 'tower' : 'towers'}`
const upwards = (list) => [...list].sort((a, b) => a - b)
// Which tower is which before and after sorting, so that the drawing moves them
const order = (list) => range(0, list.length).sort((a, b) => list[a] - list[b] || a - b)

export default {
  rank: 703,
  title: 'Most copies of one value after k steps',
  also: ['frequency of the most frequent element', 'maximum frequency after k increments', 'most equal numbers with k increments'],
  level: 'medium',
  tags: ['sliding window', 'sorting', 'prefix sums', 'binary search'],
  topics: ['sorting', 'searching'],
  about: 'Each step raises one number of a list by one. Find out how many equal numbers the list can hold after at most k steps.',

  task: [
    'Towers of toy bricks stand on a table, and `towers` gives their heights. In the box there are `k` loose bricks. You may put each of them on top of any tower. Taking bricks off a tower is not allowed.',
    'You want as many towers as possible to have the same height in the end. Return how many that can be. You choose the height, and you need not use up all loose bricks.',
  ],
  call: {
    name: 'mostEqual',
    takes: {
      towers: { type: 'int[]', label: 'Heights', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Loose bricks k', min: 0, max: 1000000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { towers: [6, 3, 9, 4, 1, 9, 4], k: 5 }, out: 4, why: 'Raise the 1 by three and the 3 by one. With the two 4s that makes four towers of height 4, for 4 bricks. For five equal towers, 5 bricks are never enough.' },
    { in: { towers: [2, 8, 5], k: 4 }, out: 2, why: 'Three bricks raise the 2 to 5, or the 5 to 8. All three towers at height 8 would take 6 + 3 = 9.' },
    { in: { towers: [7, 7, 2, 7], k: 0 }, out: 3, why: 'Without a loose brick only the towers count that are equal already.' },
  ],
  limits: [
    { is: '1 to 100,000 towers', so: 'Sorting them is no trouble. Trying every group of towers for every height would take 5 billion steps.' },
    { is: 'Heights from 1 to 1,000,000,000', so: 'What a group of towers needs can be 100 trillion bricks. That sum needs 64 bits.' },
    { is: '0 to 1,000,000,000 loose bricks', so: 'You cannot hand out the bricks one by one.' },
  ],
  hints: [
    'Suppose you know the final height. Which towers do you raise first, the lowest ones or those that are just below this height?',
    'Do you ever have to raise the tallest tower of your group? What does that say about the heights worth trying?',
    'Sort the towers. The group is then a run of neighbours, and its last tower gives the height. If the next, taller tower comes in, by how much does each of the others have to grow?',
  ],
  asks: {
    views: { towers: { type: 'row', bars: true, label: 'heights of the towers' } },
    *steps({ towers, k }) {
      const draw = (say, tone = {}, cells = towers, loose = k) => ({ say, vars: { 'loose bricks': loose }, towers: { cells, tone } })
      const raised = (to, list) => towers.map((x, i) => (list.includes(i) ? to : x))
      yield draw(`Seven towers of bricks stand on a table, and ${k} loose bricks lie in the box.`)
      yield draw('Two towers have the height 4 already, and two have the height 9.', { pair: [3, 6], kept: [2, 5] })
      yield draw('One brick on the 3 and three on the 1: now four towers have the height 4. One brick is left over.', { good: [1, 3, 4, 6] }, raised(4, [1, 4]), k - 4)
      yield draw('At height 6, both 4s need two bricks each. That is 4, and then there is only one for the 3. Three equal towers.', { good: [0, 3, 6], bad: [1] }, raised(6, [3, 6]))
      yield draw('The tower with 9 may not be made lower. Bricks can only be added.', { bad: [2, 5] })
      yield draw('Asked for is the largest number of equal towers. Here it is 4.', { good: [1, 3, 4, 6] }, raised(4, [1, 4]))
    },
  },
  cases: [
    { name: 'One tower', in: { towers: [5], k: 3 } },
    { name: 'All equal already', in: { towers: [6, 6, 6, 6], k: 2 } },
    { name: 'Enough for all', in: { towers: [4, 1, 3, 2], k: 6 } },
    { name: 'One brick short of all', in: { towers: [4, 1, 3, 2], k: 5 } },
    { name: 'No brick, all different', in: { towers: [3, 1, 2], k: 0 } },
    { name: 'The low ones win', in: { towers: [1, 2, 2, 3, 9, 9], k: 3 } },
    { name: 'The tall ones win', in: { towers: [1, 9, 5, 9, 8, 9], k: 5 } },
    { name: 'Many bricks, one far too tall', in: { towers: [1, 1, 1, 1, 1, 1000000000], k: 1000000000 } },
    { name: 'One, two and three digits', in: { towers: [10, 9, 100, 11], k: 3 } },
    { name: 'Just enough for one', in: { towers: [1000000000, 1], k: 999999999 } },
  ],
  large: [1000, 20000, 100000],
  random: (r, n = r.int(1, 9)) => (n > 10 ? { towers: r.ints(n, 1, 1000000000), k: 1000000000 } : { towers: r.ints(n, 1, r.pick([5, 9, 20])), k: r.int(0, 12) }),
  worst: (n) => ({ towers: Array.from({ length: n }, (_, i) => 1 + (i % 10000)), k: 4000 * n }),

  approaches: [
    {
      id: 'spread-down-from-each',
      name: 'Raise the next lower towers to each height',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Sorting is the small part. After that, up to n towers are looked at for each of the n heights, n · n / 2 in all if the bricks last that long.',
      idea: [
        'Only heights that some tower has already are worth trying. If all towers of the group were raised, you could take one brick off each again, and they would still be equal.',
        'Sort the towers. For each one, take its height as the goal. Go down from there, to the next lower tower and on, and pay what each of them needs. Stop when the bricks are not enough for the next one.',
      ],
      right: 'For a fixed height, a tower that is just below it needs fewer bricks than one that is further down. So with a given number of bricks you raise the most towers if you begin right below the goal. All heights worth trying come up, and the best result is kept.',
      use: 'For a few thousand towers. It also shows what the faster ways have to compute.',
      views: { towers: { type: 'row', bars: true, label: 'towers, sorted by height' }, needs: { type: 'row', label: 'bricks each tower of the group needs', index: false } },
      *steps({ towers, k }) {
        const heights = upwards(towers), n = heights.length
        let best = 0
        yield { at: 'sort', say: `Sort the towers by height. Then the ones just below a height stand directly to its left.`, vars: { k, best }, towers: { cells: heights, ids: order(towers).map((i) => `t${i}`) }, needs: { cells: Array(n).fill('') } }
        for (let top = 0; top < n; top++) {
          let left = top, cost = 0
          while (left > 0 && cost + heights[top] - heights[left - 1] <= k) cost += heights[top] - heights[--left]
          const size = top - left + 1, better = size > best
          best = Math.max(best, size)
          const next = left > 0 ? heights[top] - heights[left - 1] : 0
          const paid = left === top ? '' : `${towersOf(size)} for ${bricks(cost)}`
          const say = `Goal ${heights[top]}: ${left === top ? 'one tower without any brick' : paid}. ${left ? `The next lower one needs ${next}, and that is more than the ${k - cost} left.` : 'There is no lower one.'}${better ? ' The most so far.' : ''}`
          yield { at: left === top ? ['next', 'best'] : ['next', 'pay', 'best'], say, vars: { cost, best }, towers: { cells: heights, at: { top }, tone: { good: range(left, top), now: [top], bad: left ? [left - 1] : [] } }, needs: { cells: range(0, n).map((i) => (i >= left - 1 && i <= top ? heights[top] - heights[i] : '')), tone: { good: range(left, top), now: [top], bad: left ? [left - 1] : [] } } }
        }
        yield { at: 'end', say: `Every height has been the goal. At most ${towersOf(best)} can be equal.`, vars: { best }, towers: { cells: heights }, needs: { cells: Array(n).fill('') } }
        return best
      },
      code: {
        python: `
def most_equal(towers, k):
    heights = sorted(towers)                     #@ sort
    best = 0
    for top in range(len(heights)):
        left, bricks = top, k
        while left > 0 and heights[top] - heights[left - 1] <= bricks:   #@ next
            left -= 1
            bricks -= heights[top] - heights[left]   #@ pay
        best = max(best, top - left + 1)         #@ best
    return best                                  #@ end
`,
        js: `
function mostEqual(towers, k) {
  const heights = [...towers].sort((a, b) => a - b);       //@ sort
  let best = 0;
  for (let top = 0; top < heights.length; top++) {
    let left = top, bricks = k;
    while (left > 0 && heights[top] - heights[left - 1] <= bricks) {   //@ next
      left--;
      bricks -= heights[top] - heights[left];              //@ pay
    }
    best = Math.max(best, top - left + 1);                 //@ best
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostEqual(int[] towers, int k) {
    int[] heights = towers.clone();
    Arrays.sort(heights);                                  //@ sort
    int best = 0;
    for (int top = 0; top < heights.length; top++) {
      int left = top, bricks = k;
      while (left > 0 && heights[top] - heights[left - 1] <= bricks) {   //@ next
        left--;
        bricks -= heights[top] - heights[left];            //@ pay
      }
      best = Math.max(best, top - left + 1);               //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEqual(vector<int> towers, int k) {
  vector<int>& heights = towers;
  sort(heights.begin(), heights.end());                    //@ sort
  int best = 0;
  for (int top = 0; top < (int)heights.size(); top++) {
    int left = top, bricks = k;
    while (left > 0 && heights[top] - heights[left - 1] <= bricks) {   //@ next
      left--;
      bricks -= heights[top] - heights[left];              //@ pay
    }
    best = max(best, top - left + 1);                      //@ best
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'halve-with-totals',
      name: 'Find the lowest tower by halving',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. For each of the n heights a search by halving follows, with one subtraction for each try.',
      idea: [
        'For the goal at place `top` you look for the lowest tower that can still be raised along with the others. The further down you begin, the more bricks it costs. So you can search by halving: if the bricks are enough, try further down, otherwise further up.',
        'For that you must know at once what a group costs. If all of its towers had the goal height, that would be height times number of towers. Subtract the bricks that stand there already. With running totals this is a single subtraction.',
      ],
      right: 'Every further tower at the lower end costs 0 or more bricks, never fewer than none. So from some place on the bricks are enough, and before it they are not. Halving finds exactly this border. What stands there plus what is missing always makes a full block, so the cost is right.',
      use: 'When you have to answer for many different k on the same towers. Sorting and running totals are then needed only once.',
      views: { towers: { type: 'row', bars: true, label: 'towers, sorted by height' }, before: { type: 'row', label: 'bricks in all towers before this place', index: false } },
      *steps({ towers, k }) {
        const heights = upwards(towers), n = heights.length, before = [0]
        for (const h of heights) before.push(before.at(-1) + h)
        let best = 0
        yield { at: 'sort', say: `Sort the towers by height. Then write down how many bricks stand in all towers before each place, ${before[n]} in the end.`, vars: { k, best }, towers: { cells: heights, ids: order(towers).map((i) => `t${i}`) }, before: { cells: before } }
        for (let top = 0; top < n; top++) {
          let low = 0, high = top
          while (low < high) {
            const mid = (low + high) >> 1, size = top - mid + 1, stand = before[top + 1] - before[mid], cost = heights[top] * size - stand, fits = cost <= k
            yield { at: ['cost', fits ? 'fits' : 'dear'], say: `Goal ${heights[top]}, ${towersOf(size)}: ${size} · ${heights[top]} = ${size * heights[top]}, of which ${before[top + 1]} − ${before[mid]} = ${stand} stand. ${bricks(cost)} missing, ${!fits ? 'too many. Try fewer towers' : mid > low ? 'that is enough. Try more towers' : mid ? 'that is enough. One tower more was too many' : 'that is enough. There are no more towers'}.`, vars: { cost, best }, towers: { cells: heights, at: { top }, span: {}, tone: { [fits ? 'good' : 'bad']: range(mid, top), now: [top] } }, before: { cells: before, tone: { pair: [mid, top + 1] } } }
            if (fits) high = mid; else low = mid + 1
          }
          const size = top - low + 1, better = size > best
          best = Math.max(best, size)
          yield { at: 'best', say: `Goal ${heights[top]}: ${size === 1 ? 'only this tower has this height' : `${size} towers can be equal`}${better ? `, the most so far.` : `. The best stays ${best}.`}`, vars: { best }, towers: { cells: heights, at: { top }, tone: { good: range(low, top), now: [top] } }, before: { cells: before } }
        }
        yield { at: 'end', say: `Every height has been the goal. At most ${towersOf(best)} can be equal.`, vars: { best }, towers: { cells: heights }, before: { cells: before } }
        return best
      },
      code: {
        python: `
def most_equal(towers, k):
    heights, before = sorted(towers), [0]
    for height in heights:
        before.append(before[-1] + height)       #@ sort
    best = 0
    for top, height in enumerate(heights):
        low, high = 0, top
        while low < high:
            mid = (low + high) // 2
            cost = height * (top - mid + 1) - (before[top + 1] - before[mid])   #@ cost
            if cost <= k:
                high = mid                       #@ fits
            else:
                low = mid + 1                    #@ dear
        best = max(best, top - low + 1)          #@ best
    return best                                  #@ end
`,
        js: `
function mostEqual(towers, k) {
  const heights = [...towers].sort((a, b) => a - b);
  const before = [0];
  for (const height of heights) before.push(before.at(-1) + height);   //@ sort
  let best = 0;
  for (let top = 0; top < heights.length; top++) {
    let low = 0, high = top;
    while (low < high) {
      const mid = (low + high) >> 1;
      const stand = before[top + 1] - before[mid];
      const cost = heights[top] * (top - mid + 1) - stand;   //@ cost
      if (cost <= k) high = mid;                           //@ fits
      else low = mid + 1;                                  //@ dear
    }
    best = Math.max(best, top - low + 1);                  //@ best
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostEqual(int[] towers, int k) {
    int[] heights = towers.clone();
    Arrays.sort(heights);
    int n = heights.length, best = 0;
    long[] before = new long[n + 1];
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + heights[i];   //@ sort
    for (int top = 0; top < n; top++) {
      int low = 0, high = top;
      while (low < high) {
        int mid = (low + high) / 2;
        long stand = before[top + 1] - before[mid];
        long cost = (long) heights[top] * (top - mid + 1) - stand;   //@ cost
        if (cost <= k) high = mid;                         //@ fits
        else low = mid + 1;                                //@ dear
      }
      best = Math.max(best, top - low + 1);                //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEqual(vector<int> towers, int k) {
  vector<int>& heights = towers;
  sort(heights.begin(), heights.end());
  int n = heights.size(), best = 0;
  vector<long long> before(n + 1);
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + heights[i];   //@ sort
  for (int top = 0; top < n; top++) {
    int low = 0, high = top;
    while (low < high) {
      int mid = (low + high) / 2;
      long long stand = before[top + 1] - before[mid];
      long long cost = (long long)heights[top] * (top - mid + 1) - stand;   //@ cost
      if (cost <= k) high = mid;                           //@ fits
      else low = mid + 1;                                  //@ dear
    }
    best = max(best, top - low + 1);                       //@ best
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'window-with-its-price',
      name: 'A window that knows its price',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting is the largest part. The window itself takes at most 2n steps, because every tower comes in once and goes out at most once.',
      idea: [
        'Sort the towers and keep a run of neighbours, the window. Its right end is the tallest tower in it, and all others are to be raised to this height. `cost` says how many bricks that takes.',
        'When the next tower comes in, the goal rises, say by 2. Then each tower that is in the window already needs 2 bricks more. So the price grows by the step in height times the number of these towers. Nothing has to be added up anew.',
        'If the price is above k, the lowest tower goes. It is the one that needs the most, and it takes its bricks out of the price with it. Go on until the price fits.',
      ],
      right: 'The price is always the sum of what the towers in the window lack. If a tower has to go because the bricks are not enough for a goal, they are not enough for a taller goal either, because it would then need still more. So it never has to come back, and for each goal the window is as wide as it can be.',
      use: 'The usual choice. The thought behind it, asking only what one step more changes in the price, helps with many windows.',
      views: { towers: { type: 'row', bars: true, label: 'towers, sorted by height' }, needs: { type: 'row', label: 'bricks each tower in the window needs', index: false } },
      *steps({ towers, k }) {
        const heights = upwards(towers), n = heights.length
        let left = 0, cost = 0, best = 1, bestAt = [0, 0]
        const needs = (right, extra = left) => range(0, n).map((i) => (i >= extra && i <= right ? heights[right] - heights[i] : ''))
        const draw = (at, say, right, tone) => ({ at, say, vars: { cost, best }, towers: { cells: heights, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } }, needs: { cells: needs(right), tone } })
        yield { at: 'sort', say: `Sort the towers by height. The window begins with the lowest one, and that needs no brick.`, vars: { k, cost, best }, towers: { cells: heights, ids: order(towers).map((i) => `t${i}`) }, needs: { cells: Array(n).fill('') } }
        for (let right = 1; right < n; right++) {
          const step = heights[right] - heights[right - 1], inside = right - left, old = cost
          cost += step * inside
          const fits = cost <= k, more = fits && inside + 1 > best
          if (more) { best = inside + 1; bestAt = [left, right] }
          const grows = step ? `${heights[right]} comes in, ${step} higher. ${inside === 1 ? 'The one tower inside needs' : `Each of the ${inside} inside needs`} ${step} more: ${old} + ${inside} · ${step} = ${cost}.` : `Another ${heights[right]} comes in. The goal stays, so nobody needs more: still ${cost}.`
          yield draw(more || fits ? ['grow', 'best'] : 'grow', `${grows} ${fits ? `That is enough for ${towersOf(inside + 1)}${more ? ', the most so far' : ''}.` : `We have only ${k}.`}`, right, { [fits ? 'good' : 'bad']: range(left, right), now: [right] })
          while (cost > k) {
            const out = heights[right] - heights[left], was = cost
            cost -= out
            left++
            const done = cost <= k, size = right - left + 1, up = done && size > best
            if (up) { best = size; bestAt = [left, right] }
            yield draw(done ? ['shrink', 'best'] : 'shrink', `The lowest one, ${heights[left - 1]}, goes out. It alone needs ${out}: ${was} − ${out} = ${cost}. ${done ? `That fits, for ${towersOf(size)}.` : `Still more than ${k}.`}`, right, { [done ? 'good' : 'bad']: range(left, right), now: [right] })
          }
        }
        const [a, b] = bestAt
        yield { at: 'end', say: `The most was ${towersOf(best)}${best > 1 && add(needs(b, a).filter((x) => x !== '')) ? `. Here they are, raised to ${heights[b]}` : ''}.`, vars: { best }, towers: { cells: heights.map((h, i) => (i >= a && i <= b ? heights[b] : h)), tone: { good: range(a, b + 1) } }, needs: { cells: Array(n).fill('') } }
        return best
      },
      code: {
        python: `
def most_equal(towers, k):
    heights = sorted(towers)                     #@ sort
    left, cost, best = 0, 0, 1
    for right in range(1, len(heights)):
        step = heights[right] - heights[right - 1]
        cost += step * (right - left)            #@ grow
        while cost > k:
            cost -= heights[right] - heights[left]   #@ shrink
            left += 1
        best = max(best, right - left + 1)       #@ best
    return best                                  #@ end
`,
        js: `
function mostEqual(towers, k) {
  const heights = [...towers].sort((a, b) => a - b);       //@ sort
  let left = 0, cost = 0, best = 1;
  for (let right = 1; right < heights.length; right++) {
    const step = heights[right] - heights[right - 1];
    cost += step * (right - left);                         //@ grow
    while (cost > k) {
      cost -= heights[right] - heights[left];              //@ shrink
      left++;
    }
    best = Math.max(best, right - left + 1);               //@ best
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostEqual(int[] towers, int k) {
    int[] heights = towers.clone();
    Arrays.sort(heights);                                  //@ sort
    int left = 0, best = 1;
    long cost = 0;
    for (int right = 1; right < heights.length; right++) {
      long step = heights[right] - heights[right - 1];
      cost += step * (right - left);                       //@ grow
      while (cost > k) {
        cost -= heights[right] - heights[left];            //@ shrink
        left++;
      }
      best = Math.max(best, right - left + 1);             //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEqual(vector<int> towers, int k) {
  vector<int>& heights = towers;
  sort(heights.begin(), heights.end());                    //@ sort
  int left = 0, best = 1;
  long long cost = 0;
  for (int right = 1; right < (int)heights.size(); right++) {
    long long step = heights[right] - heights[right - 1];
    cost += step * (right - left);                         //@ grow
    while (cost > k) {
      cost -= heights[right] - heights[left];              //@ shrink
      left++;
    }
    best = max(best, right - left + 1);                    //@ best
  }
  return best;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Pays only for the lowest tower of the group',
      js: `
function mostEqual(towers, k) {
  const heights = [...towers].sort((a, b) => a - b);
  let left = 0, best = 0;
  for (let right = 0; right < heights.length; right++) {
    while (heights[right] - heights[left] > k) left++;
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Slides the window without sorting first',
      js: `
function mostEqual(towers, k) {
  let left = 0, cost = 0, best = 1;
  for (let right = 1; right < towers.length; right++) {
    cost += (towers[right] - towers[right - 1]) * (right - left);
    while (cost > k && left < right) {
      cost -= towers[right] - towers[left];
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Always raises to the tallest tower',
      js: `
function mostEqual(towers, k) {
  const heights = [...towers].sort((a, b) => b - a);
  let count = 0;
  for (const height of heights) {
    if (heights[0] - height > k) break;
    k -= heights[0] - height;
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'Wants every loose brick to be used up',
      js: `
function mostEqual(towers, k) {
  const heights = [...towers].sort((a, b) => a - b);
  let best = 0;
  for (let top = 0; top < heights.length; top++) {
    let cost = 0;
    for (let left = top; left >= 0; left--) {
      cost += heights[top] - heights[left];
      if (cost === k) best = Math.max(best, top - left + 1);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only the lowest with the tallest', text: 'All towers of the group have to be raised, not only the lowest one. In 1, 1, 3 each of the two low towers needs 2 bricks, together 4.', wrong: 'Pays only for the lowest tower of the group', shows: { towers: [1, 1, 3], k: 2 } },
    { title: 'Forgetting to sort', text: 'The rule “step in height times towers in the window” holds only when the newcomer is at least as tall as all the others. In the given order the price can even fall below 0.', wrong: 'Slides the window without sorting first', shows: { towers: [9, 1, 5], k: 0 } },
    { title: 'Aiming at the tallest tower', text: 'The best height is often further down, where many towers stand close together. Every height that occurs has to be tried.', wrong: 'Always raises to the tallest tower', shows: { towers: [1, 1, 9], k: 0 } },
    { title: 'Using up all bricks', text: 'Bricks may be left over. The question is whether the price is at most k, not whether it is exactly k.', wrong: 'Wants every loose brick to be used up', shows: { towers: [2, 3], k: 5 } },
    { title: 'Keeping the price in 32 bits', text: 'Four towers of height 1 beside one of a billion need almost 4 billion bricks. In an `int` this turns into a negative number, which is below k, and the window never shrinks again. Multiply in 64 bits.' },
  ],
  questions: [
    { q: 'Why is the final height always one that is there already?', a: 'Take a group that ended at some height, with every tower raised by at least one. Take one brick off each of them again. They are still equal, and it cost less. Repeat this until one of them stands as it did at the beginning.' },
    { q: 'What if I may also take bricks off?', a: 'Then the group still is a run of neighbours in the sorted list, but the cheapest goal is the middle tower of the run. All ways up and down to it together are as short as possible.' },
    { q: 'Why does the lowest tower go and not another one?', a: 'Because it needs the most bricks. If you give up a tower that is closer to the goal instead, you save less and still have one tower less.' },
    { q: 'Can the window also do without shrinking?', a: 'Yes. If you only want the largest size, let one tower at most go for each one that comes in. The window then never gets smaller, and its size at the end is the answer.' },
    { q: 'What does the sorting cost me?', a: 'About n log n steps, for 100,000 towers around 1.7 million. The walk with the window is much shorter than that. If the heights are small, sorting by counting does it in O(n).' },
  ],
  related: ['longest-run-of-ones-with-k-flips', 'longest-stretch-with-bounded-spread', 'longest-stretch-of-one-letter-after-k-changes'],
}
