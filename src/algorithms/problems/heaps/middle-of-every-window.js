const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (list) => [...list].sort((a, b) => a - b)
const middleOf = (sorted) => { const n = sorted.length; return n % 2 ? sorted[n >> 1] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2 }
const middlePlaces = (n) => (n % 2 ? [n >> 1] : [n / 2 - 1, n / 2])
// Heaps of [value, place]. `before` says who stands nearer to the top.
const larger = (a, b) => a[0] > b[0], smaller = (a, b) => a[0] < b[0]
function put(heap, entry, before) {
  let i = heap.push(entry) - 1
  while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function take(heap, before) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 557,
  title: 'Middle value of every window',
  known: ['moving median', 'median filter', 'lazy deletion'],
  also: ['sliding window median', 'rolling median', 'median of each subarray of size k'],
  level: 'hard',
  sections: ['sliding-window'],
  tags: ['two heaps', 'heap', 'sliding window', 'sorting'],
  topics: ['heaps', 'sorting'],
  about: 'A window of k places moves over a list of numbers. At every stop, name the value in the middle of those inside.',

  task: [
    'A band on the wrist writes one pulse value per second into `nums`. When it slips, a single value is nonsense. So the display does not show the newest value but the **middle one** of the last `k` values: the one that stands in the middle when these k are sorted.',
    'With an even `k` two values stand in the middle, then the display shows their mean, which may end in .5. The display stays dark until k values are there. Return all it has shown: one number for each window, from the first full one to the last.',
  ],
  call: {
    name: 'middleOfWindows',
    takes: {
      nums: { type: 'int[]', label: 'Values', min: -100000, max: 100000, least: 1, upTo: 50000, most: 10 },
      k: { type: 'int', label: 'Window k', min: 1, max: 50000, most: 10 },
    },
    gives: 'double[]',
    valid: ({ nums, k }) => (k > nums.length ? `Window k: the list has only ${nums.length} ${nums.length === 1 ? 'value' : 'values'}, so k can be ${nums.length} at most.` : undefined),
  },
  examples: [
    { in: { nums: [74, 70, 187, 75, 78, 76, 68, 71], k: 3 }, out: [74, 75, 78, 76, 76, 71], why: 'The band slips at 187. In the order 70, 74, 187 the middle is 74, so the slip is never shown. The average of the three would be about 110.' },
    { in: { nums: [8, 2, 9, 4, 3], k: 4 }, out: [6, 3.5], why: 'Sorted, the first window is 2, 4, 8, 9, and halfway between 4 and 8 lies 6. The second one is 2, 3, 4, 9.' },
    { in: { nums: [5, -5, 5], k: 1 }, out: [5, -5, 5], why: 'A window of one place has only one value, and that is the middle.' },
  ],
  limits: [
    { is: '1 to 50,000 values, k from 1 to their number', so: 'With k at half of the list, two neighbouring windows share 24,999 of their 25,000 values.', met: ({ nums, k }) => nums.length === 50000 && k === 25000 },
    { is: 'Each value between -100,000 and 100,000', so: 'The mean of two values can end in .5 below zero as well, so dividing whole numbers is not enough.' },
  ],
  hints: [
    'Two windows next to each other differ in two values only: one comes in, one goes out. What of the work for the last window can you keep?',
    'Cut the window at its middle into a lower and an upper half. Which single value of each half do you need to name the middle?',
    'Two heaps give you these two values. But a heap cannot find a value that lies somewhere inside it. Does it do any harm if one that has left stays there for a while?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'values, one per second' }, sorted: { type: 'row', label: 'the window, sorted', index: false }, middles: { type: 'row', label: 'what the display shows', index: false } },
    *steps({ nums, k }) {
      const middles = range(0, nums.length - k + 1).map((i) => middleOf(rising(nums.slice(i, i + k))))
      const draw = (say, start, tone = {}, inside = {}, shown = start + 1) => ({ say, nums: { cells: nums, tone: { gone: range(0, start), ...tone }, span: { window: [start, start + k - 1] } }, sorted: { cells: rising(nums.slice(start, start + k)), tone: inside }, middles: { cells: middles.slice(0, shown), tone: { good: shown ? [shown - 1] : [] } } })
      yield draw('Eight values, and the window covers three of them. 187 is no pulse: the band has slipped.', 0, { bad: [2] }, {}, 0)
      yield draw('Sort the three: 70, 74, 187. The middle one is 74, and that is what the display shows.', 0, { good: [0] }, { good: [1] })
      yield draw('In the list, 70 stands in the middle of the window. This does not count, only the sorted order does.', 0, { bad: [1] }, { good: [1], bad: [0] })
      yield draw('One second later 74 goes out and 75 comes in. Sorted: 70, 75, 187, so the display shows 75.', 1, { now: [3] }, { good: [1] })
      yield draw('In the third window 187 is still inside, and still it is not shown. The middle of 75, 78, 187 is 78.', 2, { now: [4], bad: [2] }, { good: [1], bad: [2] })
      yield draw('And so on to the end. Eight values and a window of three make six numbers.', 5, { now: [7] }, { good: [1] }, 6)
    },
  },
  cases: [
    { name: 'One value', in: { nums: [42], k: 1 } },
    { name: 'The window covers all', in: { nums: [6, 1, 9, 3], k: 4 } },
    { name: 'Falling values', in: { nums: [9, 8, 6, 5, 3, 1], k: 3 } },
    { name: 'An old value waits in the upper half', in: { nums: [9, 1, 4, 12], k: 2 } },
    { name: 'All the same', in: { nums: [4, 4, 4, 4, 4], k: 3 } },
    { name: 'A mean below zero', in: { nums: [-3, -2, -7, 0, -4], k: 2 } },
    { name: 'Old values pile up in one half', in: { nums: [1, 2, 3, 9, 8, 7, 1, 2, 3], k: 3 } },
    { name: 'Small values far below the top', in: { nums: [5, 1, 2, 8, 9, 7, 6, 3], k: 4 } },
    { name: 'Equal values come and go', in: { nums: [2, 5, 2, 5, 5, 2, 2, 5], k: 4 } },
    { name: 'Smallest and largest values', in: { nums: [100000, -100000, 100000, 100000, -100000, -100000], k: 2 } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 10)) {
    return { nums: r.ints(n, n > 10 ? -999 : r.pick([-9, 0]), n > 10 ? 999 : r.pick([5, 30])), k: n > 10 ? Math.max(1, n >> 3) : r.int(1, Math.min(n, 5)) }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => (i % 2 ? i : -i)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'sort-each-window',
      name: 'Sort every window from scratch',
      time: 'O(n · k log k)', space: 'O(k)', growth: false,
      cost: 'There are n − k + 1 windows, and sorting k values takes about k log k comparisons. Nothing is kept from one window to the next.',
      idea: [
        'Copy the values under the window, sort the copy and read off the middle: with an odd `k` it is place `k / 2`, rounded down, with an even `k` the mean of this one and the one before it. Then move the window one place on and begin again.',
      ],
      right: 'Every window is sorted completely, and the middle of a sorted list is just what the task asks for. The list `nums` itself stays as it is, because only the copy is sorted.',
      use: 'When k is small, such as 3, 5 or 7, which is what most filters for slips use.',
      views: { nums: { type: 'row', label: 'values' }, sorted: { type: 'row', label: 'copy of the window, sorted', index: false }, middles: { type: 'row', label: 'middle values', index: false } },
      *steps({ nums, k }) {
        const middles = []
        for (let start = 0; start + k <= nums.length; start++) {
          const sorted = rising(nums.slice(start, start + k)), many = k > 4
          const place = { cells: nums, span: { window: [start, start + k - 1] }, tone: { gone: range(0, start), pair: range(start, start + k) } }
          yield { at: 'sort', say: `${start ? 'One place on' : 'The first window'}: ${many ? `copy the ${k} values from place ${start} on` : `copy ${nums.slice(start, start + k).join(', ')}`} and sort ${k === 1 ? 'the copy, with one value that is no work' : 'the copy'}.`, vars: { start }, nums: place, sorted: { cells: sorted }, middles: { cells: middles } }
          middles.push(middleOf(sorted))
          yield k % 2
            ? { at: 'odd', say: `${k === 1 ? 'The only value is' : 'In the middle stands'} ${sorted[k >> 1]}. Write it down.`, vars: { start, middle: middles.at(-1) }, sorted: { cells: sorted, tone: { good: middlePlaces(k) } }, middles: { cells: middles, tone: { good: [middles.length - 1] } } }
            : { at: 'even', say: `${sorted[k / 2 - 1]} and ${sorted[k / 2]} stand in the middle. Write down their mean, ${middles.at(-1)}.`, vars: { start, middle: middles.at(-1) }, sorted: { cells: sorted, tone: { good: middlePlaces(k) } }, middles: { cells: middles, tone: { good: [middles.length - 1] } } }
        }
        yield { at: 'end', say: middles.length === 1 ? 'There is only this one window, so one number is the whole answer.' : `${middles.length} windows were sorted, though each shares all but one value with the one before.`, vars: {}, nums: { cells: nums }, middles: { cells: middles, tone: { good: range(0, middles.length) } } }
        return middles
      },
      code: {
        python: `
def middle_of_windows(nums, k):
    middles = []
    for start in range(len(nums) - k + 1):
        ordered = sorted(nums[start:start + k])                          #@ sort
        if k % 2 == 1:
            middles.append(ordered[k // 2])                              #@ odd
        else:
            middles.append((ordered[k // 2 - 1] + ordered[k // 2]) / 2)  #@ even
    return middles                                                       #@ end
`,
        js: `
function middleOfWindows(nums, k) {
  const middles = [];
  for (let start = 0; start + k <= nums.length; start++) {
    const sorted = nums.slice(start, start + k).sort((a, b) => a - b);   //@ sort
    if (k % 2 === 1) {
      middles.push(sorted[(k - 1) / 2]);                                 //@ odd
    } else {
      middles.push((sorted[k / 2 - 1] + sorted[k / 2]) / 2);             //@ even
    }
  }
  return middles;                                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] middleOfWindows(int[] nums, int k) {
    double[] middles = new double[nums.length - k + 1];
    for (int start = 0; start + k <= nums.length; start++) {
      int[] sorted = Arrays.copyOfRange(nums, start, start + k);         //@ sort
      Arrays.sort(sorted);                                               //@ sort
      if (k % 2 == 1) {
        middles[start] = sorted[k / 2];                                  //@ odd
      } else {
        middles[start] = (sorted[k / 2 - 1] + sorted[k / 2]) / 2.0;      //@ even
      }
    }
    return middles;                                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<double> middleOfWindows(const vector<int>& nums, int k) {
  vector<double> middles;
  for (int start = 0; start + k <= (int)nums.size(); start++) {
    vector<int> sorted(nums.begin() + start, nums.begin() + start + k);  //@ sort
    sort(sorted.begin(), sorted.end());                                  //@ sort
    if (k % 2 == 1) {
      middles.push_back(sorted[k / 2]);                                  //@ odd
    } else {
      middles.push_back((sorted[k / 2 - 1] + sorted[k / 2]) / 2.0);      //@ even
    }
  }
  return middles;                                                        //@ end
}
`,
      },
    },
    {
      id: 'keep-it-sorted',
      name: 'Keep one sorted window, swap one value',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: 'The two places are found by halving, about log k steps. But taking a value out and pushing one in moves up to k values each.',
      idea: [
        'Sort the first window once. When it moves on, take the value that leaves out of the sorted list and put the new one in where it belongs. Everything else is in order already.',
        'Both places are found by **halving**: look at the middle of the list, and go on in the half in which the value has to be.',
      ],
      right: 'The sorted list always holds exactly the values under the window: one is taken out, one is put in, just as the window does it. Taking a value out leaves the others in order, and the new one goes between those that are smaller and those that are not. So the places in the middle hold the middle values.',
      use: 'Up to a k of a few thousand this is the quickest in practice, because moving a block of memory is cheap. The sorted window also gives you the smallest and the largest value for free.',
      views: { nums: { type: 'row', label: 'values' }, sorted: { type: 'row', label: 'the window, always sorted', index: false }, middles: { type: 'row', label: 'middle values', index: false } },
      *steps({ nums, k }) {
        const sorted = rising(nums.slice(0, k)), middles = []
        const placeOf = (x) => { let low = 0, high = sorted.length; while (low < high) { const mid = (low + high) >> 1; if (sorted[mid] < x) low = mid + 1; else high = mid } return low }
        const under = (start, tone) => ({ cells: nums, span: { window: [start, start + k - 1] }, tone: { gone: range(0, start), ...tone } })
        middles.push(middleOf(sorted))
        yield { at: 'first', say: `Sort the first ${k === 1 ? 'value, which is no work' : `${k} values, once`}. The middle is ${middles[0]}.`, vars: { middle: middles[0] }, nums: under(0, { pair: range(0, k) }), sorted: { cells: sorted, tone: { good: middlePlaces(k) } }, middles: { cells: middles, tone: { good: [0] } } }
        for (let i = k; i < nums.length; i++) {
          const old = nums[i - k], x = nums[i], from = placeOf(old)
          yield { at: 'remove', say: `${old} goes out of the window. Find it in the sorted list by halving, it is at place ${from}, and take it out.`, vars: { old, x }, nums: under(i - k + 1, { bad: [i - k], now: [i] }), sorted: { cells: sorted, tone: { bad: [from] } } }
          sorted.splice(from, 1)
          const to = placeOf(x)
          sorted.splice(to, 0, x)
          middles.push(middleOf(sorted))
          yield { at: ['insert', 'middle'], say: `${x} belongs at place ${to}${to < k - 1 ? `, so ${k - 1 - to} larger or equal ${k - 1 - to === 1 ? 'value moves' : 'values move'} up` : k > 1 ? ', at the end' : ''}. The middle is ${middles.at(-1)} now.`, vars: { old, x, middle: middles.at(-1) }, sorted: { cells: sorted, tone: { good: middlePlaces(k), now: [to].filter((p) => !middlePlaces(k).includes(p)) } }, middles: { cells: middles, tone: { good: [middles.length - 1] } } }
        }
        yield { at: 'end', say: `Only the first window was sorted. ${nums.length > k ? 'After that, one value went out and one came in each time.' : 'There is no second one.'}`, vars: {}, nums: { cells: nums }, middles: { cells: middles, tone: { good: range(0, middles.length) } } }
        return middles
      },
      code: {
        python: `
from bisect import bisect_left

def middle_of_windows(nums, k):
    ordered = sorted(nums[:k])                               #@ first

    def middle():
        return (ordered[(k - 1) // 2] + ordered[k // 2]) / 2     #@ middle

    middles = [middle()]                                     #@ first
    for i in range(k, len(nums)):
        old, x = nums[i - k], nums[i]
        ordered.pop(bisect_left(ordered, old))               #@ remove
        ordered.insert(bisect_left(ordered, x), x)           #@ insert
        middles.append(middle())
    return middles                                           #@ end
`,
        js: `
function middleOfWindows(nums, k) {
  const sorted = nums.slice(0, k).sort((a, b) => a - b);     //@ first
  const middle = () => (sorted[(k - 1) >> 1] + sorted[k >> 1]) / 2;  //@ middle
  const middles = [middle()];                                //@ first
  for (let i = k; i < nums.length; i++) {
    const old = nums[i - k], x = nums[i];
    sorted.splice(placeOf(sorted, old), 1);                  //@ remove
    sorted.splice(placeOf(sorted, x), 0, x);                 //@ insert
    middles.push(middle());
  }
  return middles;                                            //@ end
}

// The first place whose value is not smaller than x
function placeOf(sorted, x) {
  let low = 0, high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] < x) low = mid + 1;
    else high = mid;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] middleOfWindows(int[] nums, int k) {
    int[] sorted = Arrays.copyOf(nums, k);                   //@ first
    Arrays.sort(sorted);                                     //@ first
    double[] middles = new double[nums.length - k + 1];
    middles[0] = middle(sorted, k);
    for (int i = k; i < nums.length; i++) {
      int old = placeOf(sorted, k, nums[i - k]);             //@ remove
      System.arraycopy(sorted, old + 1, sorted, old, k - 1 - old);     //@ remove
      int place = placeOf(sorted, k - 1, nums[i]);           //@ insert
      System.arraycopy(sorted, place, sorted, place + 1, k - 1 - place);
      sorted[place] = nums[i];                               //@ insert
      middles[i - k + 1] = middle(sorted, k);
    }
    return middles;                                          //@ end
  }

  static double middle(int[] sorted, int k) {
    return (sorted[(k - 1) / 2] + sorted[k / 2]) / 2.0;      //@ middle
  }

  // The first of the first n places whose value is not smaller than x
  static int placeOf(int[] sorted, int n, int x) {
    int low = 0, high = n;
    while (low < high) {
      int mid = (low + high) / 2;
      if (sorted[mid] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<double> middleOfWindows(const vector<int>& nums, int k) {
  vector<int> sorted(nums.begin(), nums.begin() + k);        //@ first
  sort(sorted.begin(), sorted.end());                        //@ first
  auto middle = [&]() { return (sorted[(k - 1) / 2] + sorted[k / 2]) / 2.0; };   //@ middle
  vector<double> middles = {middle()};
  for (int i = k; i < (int)nums.size(); i++) {
    int old = nums[i - k], x = nums[i];
    sorted.erase(lower_bound(sorted.begin(), sorted.end(), old));      //@ remove
    sorted.insert(lower_bound(sorted.begin(), sorted.end(), x), x);    //@ insert
    middles.push_back(middle());
  }
  return middles;                                            //@ end
}
`,
      },
    },
    {
      id: 'two-heaps-drop-later',
      name: 'Two heaps that throw old values away late',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each value enters a heap once, changes sides at most once per step and is thrown away once. Each of these costs about log n.',
      idea: [
        'Split the window into a lower and an upper half. The lower half lies in a heap, a store that keeps its **largest** value on top, the upper half in one with its smallest on top. The two tops are all you need to name the middle.',
        'When a value leaves the window, a heap cannot find it, unless it is on top. So let it lie. Only note that it no longer counts: `more` says how many more **valid** values the lower half has than the upper one, and it has to be 0 or 1.',
        'An old value does harm only on top, because only the top is ever read. So before you read a top, throw away what is old there. Each entry carries its place, and that tells whether it is still in the window.',
      ],
      right: 'Of the valid values, none in the lower half is larger than one in the upper half: a new one is compared with the border, and only tops change sides. `more` counts valid values only, so the halves are equally large, or the lower one has one more. Both tops are valid whenever they are read. So they are the values next to the middle, and what lies deeper cannot change the answer.',
      use: 'For large windows, and wherever a heap has to forget something in its inside. The same trick helps with ways through a network and with timers that are cancelled.',
      views: { nums: { type: 'row', label: 'values' }, low: { type: 'heap', label: 'lower half, the largest on top' }, high: { type: 'heap', label: 'upper half, the smallest on top' } },
      *steps({ nums, k }) {
        const low = [], high = [], inLow = [], middles = []
        let more = 0, i = 0
        const side = (heap, tone) => ({ cells: heap.map(([v]) => v), tone: { gone: range(0, heap.length).filter((j) => heap[j][1] <= i - k), ...tone } })
        const find = (heap, place) => { const j = heap.findIndex(([, p]) => p === place); return j < 0 ? [] : [j] }
        const draw = (at, say, vars, lowTone = {}, highTone = {}, row = {}) => ({ at, say, vars: { ...vars, more }, nums: { cells: nums, span: { window: [Math.max(0, i - k + 1), i] }, tone: { gone: range(0, i - k + 1), ...row } }, low: side(low, lowTone), high: side(high, highTone) })
        const clean = (heap, before) => { const out = []; while (heap.length && heap[0][1] <= i - k) out.push(take(heap, before)[0]); return out }
        for (; i < nums.length; i++) {
          const x = nums[i], top = low[0]?.[0]
          inLow[i] = !low.length || x <= top
          if (inLow[i]) { put(low, [x, i], larger); more++ } else { put(high, [x, i], smaller); more-- }
          yield draw('add', top === undefined ? `${x} comes in and finds both heaps empty. It goes into the lower half.` : `${x} is ${inLow[i] ? 'not larger' : 'larger'} than ${top}, the top of the lower half. So it goes into the ${inLow[i] ? 'lower' : 'upper'} half.`, { x }, { now: inLow[i] ? find(low, i) : [] }, { now: inLow[i] ? [] : find(high, i) }, { now: [i] })
          if (i >= k) {
            const old = nums[i - k], half = inLow[i - k] ? 'lower' : 'upper', heap = inLow[i - k] ? low : high
            more += inLow[i - k] ? -1 : 1
            const deep = heap[0][1] !== i - k, seen = find(heap, i - k)
            if (deep) yield draw('leave', `${old} has left the window, but it lies deep in the ${half} half. Nobody reads it there, so it stays and only stops counting.`, { x }, inLow[i - k] ? { bad: seen, gone: range(0, low.length).filter((j) => low[j][1] < i - k) } : {}, inLow[i - k] ? {} : { bad: seen, gone: range(0, high.length).filter((j) => high[j][1] < i - k) }, { bad: [i - k] })
            const out = [...clean(low, larger), ...clean(high, smaller)]
            if (!deep) yield draw('leave', `${old} has left the window and is on top of the ${half} half, where it would be read. So throw it away${out.length > 1 ? `, and with it ${out.slice(1).join(', ')}, which left earlier` : ''}.`, { x }, {}, {}, { bad: [i - k] })
          }
          if (more > 1 || more < 0) {
            const down = more > 1, [v, place] = down ? take(low, larger) : take(high, smaller)
            put(down ? high : low, [v, place], down ? smaller : larger)
            inLow[place] = !down
            more += down ? -2 : 2
            yield draw(down ? 'down' : 'up', `${down ? 'The lower half counts too many now' : 'The upper half has more than the lower one now'}. Its top, ${v}, moves over.`, { x }, { pair: down ? [] : find(low, place) }, { pair: down ? find(high, place) : [] })
            const late = clean(down ? low : high, down ? larger : smaller)
            if (late.length) yield draw(down ? 'down' : 'up', `That brought ${late.join(' and ')} to the top, which left the window long ago. Only now it matters, so throw it away.`, { x })
          }
          if (i >= k - 1) {
            middles.push(k % 2 ? low[0][0] : (low[0][0] + high[0][0]) / 2)
            yield k % 2
              ? draw('odd', `${k === 1 ? 'The only value is' : 'The lower half has one more, so its top is the middle of the window:'} ${low[0][0]}.`, { x, middle: middles.at(-1) }, { good: [0] })
              : draw('even', `The middle lies between the two tops ${low[0][0]} and ${high[0][0]}: ${middles.at(-1)}.`, { x, middle: middles.at(-1) }, { good: [0] }, { good: [0] })
          }
        }
        i = nums.length - 1
        yield draw('end', `Done: ${middles.length > 8 ? `${middles.length} middle values` : middles.join(', ')}. No value was ever searched for inside a heap.`, {})
        return middles
      },
      code: {
        python: `
import heapq

def middle_of_windows(nums, k):
    low, high = [], []    # low holds negative numbers, so its largest is on top
    in_low = [False] * len(nums)
    more = 0              # valid values in low minus those in high
    middles = []

    def clean(heap, start):
        while heap and heap[0][1] < start:
            heapq.heappop(heap)

    for i, x in enumerate(nums):
        in_low[i] = not low or x <= -low[0][0]                #@ add
        heapq.heappush(low if in_low[i] else high, (-x if in_low[i] else x, i))    #@ add
        more += 1 if in_low[i] else -1                        #@ add
        start = i - k + 1
        if start > 0:
            more -= 1 if in_low[start - 1] else -1            #@ leave
        clean(low, start)                                     #@ leave
        clean(high, start)                                    #@ leave
        if more > 1:                                          #@ down
            value, place = heapq.heappop(low)
            heapq.heappush(high, (-value, place))             #@ down
            in_low[place] = False
            more -= 2                                         #@ down
            clean(low, start)                                 #@ down
        elif more < 0:                                        #@ up
            value, place = heapq.heappop(high)
            heapq.heappush(low, (-value, place))              #@ up
            in_low[place] = True
            more += 2                                         #@ up
            clean(high, start)                                #@ up
        if start >= 0 and k % 2 == 1:
            middles.append(-low[0][0])                        #@ odd
        elif start >= 0:
            middles.append((high[0][0] - low[0][0]) / 2)      #@ even
    return middles                                            #@ end
`,
        js: `
function middleOfWindows(nums, k) {
  const low = [], high = [];   // low holds negative numbers, so its largest is on top
  const inLow = [], middles = [];
  let more = 0;                // valid values in low minus those in high
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i], start = i - k + 1;
    inLow[i] = low.length === 0 || x <= -low[0][0];           //@ add
    add(inLow[i] ? low : high, [inLow[i] ? -x : x, i]);       //@ add
    more += inLow[i] ? 1 : -1;                                //@ add
    if (start > 0) more -= inLow[start - 1] ? 1 : -1;         //@ leave
    clean(low, start);                                        //@ leave
    clean(high, start);                                       //@ leave
    if (more > 1) {                                           //@ down
      const [value, place] = takeTop(low);
      add(high, [-value, place]);                             //@ down
      inLow[place] = false;
      more -= 2;                                              //@ down
      clean(low, start);                                      //@ down
    } else if (more < 0) {                                    //@ up
      const [value, place] = takeTop(high);
      add(low, [-value, place]);                              //@ up
      inLow[place] = true;
      more += 2;                                              //@ up
      clean(high, start);                                     //@ up
    }
    if (start >= 0 && k % 2 === 1) {
      middles.push(-low[0][0]);                               //@ odd
    } else if (start >= 0) {
      middles.push((high[0][0] - low[0][0]) / 2);             //@ even
    }
  }
  return middles;                                             //@ end
}

function clean(heap, start) {
  while (heap.length > 0 && heap[0][1] < start) takeTop(heap);
}

function add(heap, entry) {
  let i = heap.push(entry) - 1;
  while (i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] middleOfWindows(int[] nums, int k) {
    // Both heaps hold places, ordered by the value at that place.
    PriorityQueue<Integer> low = new PriorityQueue<>((a, b) -> nums[b] - nums[a]);
    PriorityQueue<Integer> high = new PriorityQueue<>((a, b) -> nums[a] - nums[b]);
    boolean[] inLow = new boolean[nums.length];
    double[] middles = new double[nums.length - k + 1];
    int more = 0;   // valid values in low minus those in high
    for (int i = 0; i < nums.length; i++) {
      int start = i - k + 1;
      inLow[i] = low.isEmpty() || nums[i] <= nums[low.peek()];     //@ add
      (inLow[i] ? low : high).add(i);                              //@ add
      more += inLow[i] ? 1 : -1;                                   //@ add
      if (start > 0) more -= inLow[start - 1] ? 1 : -1;            //@ leave
      clean(low, start);                                           //@ leave
      clean(high, start);                                          //@ leave
      if (more > 1) {                                              //@ down
        inLow[low.peek()] = false;
        high.add(low.poll());                                      //@ down
        more -= 2;                                                 //@ down
        clean(low, start);                                         //@ down
      } else if (more < 0) {                                       //@ up
        inLow[high.peek()] = true;
        low.add(high.poll());                                      //@ up
        more += 2;                                                 //@ up
        clean(high, start);                                        //@ up
      }
      if (start >= 0 && k % 2 == 1) {
        middles[start] = nums[low.peek()];                         //@ odd
      } else if (start >= 0) {
        middles[start] = (nums[low.peek()] + nums[high.peek()]) / 2.0;   //@ even
      }
    }
    return middles;                                                //@ end
  }

  static void clean(PriorityQueue<Integer> heap, int start) {
    while (!heap.isEmpty() && heap.peek() < start) heap.poll();
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Entry = pair<int, int>;   // value and place

// low holds negative numbers, so that both heaps have the smallest entry on top
using Heap = priority_queue<Entry, vector<Entry>, greater<Entry>>;

void clean(Heap& heap, int start) {
  while (!heap.empty() && heap.top().second < start) heap.pop();
}

int moveTop(Heap& a, Heap& b) {
  auto [value, place] = a.top();
  a.pop();
  b.push({-value, place});
  return place;
}

vector<double> middleOfWindows(const vector<int>& nums, int k) {
  Heap low, high;
  vector<bool> inLow(nums.size());
  vector<double> middles;
  int more = 0;   // valid values in low minus those in high
  for (int i = 0; i < (int)nums.size(); i++) {
    int x = nums[i], start = i - k + 1;
    inLow[i] = low.empty() || x <= -low.top().first;               //@ add
    if (inLow[i]) low.push({-x, i}); else high.push({x, i});       //@ add
    more += inLow[i] ? 1 : -1;                                     //@ add
    if (start > 0) more -= inLow[start - 1] ? 1 : -1;              //@ leave
    clean(low, start);                                             //@ leave
    clean(high, start);                                            //@ leave
    if (more > 1) {                                                //@ down
      inLow[moveTop(low, high)] = false;                           //@ down
      more -= 2;                                                   //@ down
      clean(low, start);                                           //@ down
    } else if (more < 0) {                                         //@ up
      inLow[moveTop(high, low)] = true;                            //@ up
      more += 2;                                                   //@ up
      clean(high, start);                                          //@ up
    }
    if (start >= 0 && k % 2 == 1) {
      middles.push_back(-low.top().first);                         //@ odd
    } else if (start >= 0) {
      middles.push_back((high.top().first - low.top().first) / 2.0);     //@ even
    }
  }
  return middles;                                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the value at the middle place without sorting',
      js: `
function middleOfWindows(nums, k) {
  const out = [];
  for (let i = 0; i + k <= nums.length; i++) out.push(k % 2 ? nums[i + (k >> 1)] : (nums[i + k / 2 - 1] + nums[i + k / 2]) / 2);
  return out;
}
`,
    },
    {
      name: 'Takes only the upper of the two in the middle',
      js: `
function middleOfWindows(nums, k) {
  const out = [];
  for (let i = 0; i + k <= nums.length; i++) out.push(nums.slice(i, i + k).sort((a, b) => a - b)[k >> 1]);
  return out;
}
`,
    },
    {
      name: 'Lets values that have left go on counting for the size of a half',
      js: `
function middleOfWindows(nums, k) {
  let low = [], high = [];
  const out = [], sort = () => { low.sort((a, b) => b[0] - a[0]); high.sort((a, b) => a[0] - b[0]); };
  nums.forEach((x, i) => {
    if (!low.length || x <= low[0][0]) low.push([x, i]); else high.push([x, i]);
    sort();
    const clean = () => { while (low.length && low[0][1] <= i - k) low.shift(); while (high.length && high[0][1] <= i - k) high.shift(); };
    clean();
    while (low.length > high.length + 1) { high.push(low.shift()); sort(); clean(); }
    while (high.length > low.length) { low.push(high.shift()); sort(); clean(); }
    if (i >= k - 1) out.push(k % 2 || !high.length ? low[0][0] : (low[0][0] + high[0][0]) / 2);
  });
  return out;
}
`,
    },
    {
      name: 'Reads a top that has left the window long ago',
      js: `
function middleOfWindows(nums, k) {
  const low = [], high = [], inLow = [], out = [];
  let more = 0;
  const put = (heap, e) => { heap.push(e); heap.sort((a, b) => a[0] - b[0]); };
  nums.forEach((x, i) => {
    inLow[i] = !low.length || x <= -low[0][0];
    put(inLow[i] ? low : high, [inLow[i] ? -x : x, i]);
    more += inLow[i] ? 1 : -1;
    if (i >= k) {
      more -= inLow[i - k] ? 1 : -1;
      for (const heap of [low, high]) while (heap.length && heap[0][1] <= i - k) heap.shift();
    }
    if (more > 1) { const [v, p] = low.shift(); put(high, [-v, p]); inLow[p] = false; more -= 2; }
    else if (more < 0) { const [v, p] = high.shift(); put(low, [-v, p]); inLow[p] = true; more += 2; }
    if (i >= k - 1) out.push(k % 2 ? -low[0][0] : (high[0][0] - low[0][0]) / 2);
  });
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the middle place instead of the middle value', text: 'The value in the middle of the window came in the middle second, that is all. In 74, 70, 187 the middle place holds 70, but 74 is the one with a smaller and a larger value beside it.', wrong: 'Takes the value at the middle place without sorting', shows: { nums: [74, 70, 187], k: 3 } },
    { title: 'Using the size of the heap', text: 'A heap also holds values that have left. If you balance by the length of the heaps, old values take the places of valid ones and the border moves away from the middle. Count the valid ones on your own.', wrong: 'Lets values that have left go on counting for the size of a half', shows: { nums: [4, 1, 2], k: 2 } },
    { title: 'Cleaning the top only once', text: 'When a top moves to the other half, the next one comes up, and it may be old as well. So look again after every value that you take from a heap, not only when one leaves the window.', wrong: 'Reads a top that has left the window long ago', shows: { nums: [9, 1, 4, 12], k: 2 } },
    { title: 'Forgetting the second value of an even window', text: 'With four values there is no single one in the middle. For 2, 4, 8, 9 the answer is 6, halfway between 4 and 8, although 6 is not in the list.', wrong: 'Takes only the upper of the two in the middle', shows: { nums: [8, 2, 9, 4], k: 4 } },
    { title: 'Letting the old value go before the new one is in', text: 'With a window of two, the lower half holds a single value. If it leaves first, there is no border left to compare the new value with. Put the new one in first, then let the old one go.' },
  ],
  questions: [
    { q: 'What is a moving median good for?', a: 'It takes single wrong values out of a series, such as clicks in a sound, white dots in a picture or slips of a sensor. The moving average only spreads such a value over its neighbours.' },
    { q: 'Why not delete the old value from the heap at once?', a: 'A heap knows where its top is and nothing else, so finding another value means looking at all of them. You can keep a list of the place of every entry, which works but takes far more code. Waiting until the value comes to the top costs nothing extra.' },
    { q: 'Do the heaps not grow without end?', a: 'They can hold up to n entries, for example when the values rise all the time and the old small ones never come to the top. If memory is short, build both heaps anew from the window whenever more than half of the entries are old.' },
    { q: 'Is there a way with O(n log k)?', a: 'Yes, with a search tree that finds, adds and removes values in log k steps each, such as `multiset` in C++, and with a pointer that stays at the middle. The heaps come close to it and exist in nearly every language.' },
    { q: 'What changes if I want another share, such as the value above nine tenths?', a: 'Only the sizes of the two halves. Let the lower heap hold nine tenths of the valid values and the upper one the rest, and read the border between them.' },
  ],
  related: ['middle-value-of-a-stream', 'largest-value-in-every-window'],
}
