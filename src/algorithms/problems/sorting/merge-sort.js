const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const far = Math.abs
function merge(list, from, middle, to) {
  const merged = []
  let i = from, j = middle
  while (i < middle || j < to) merged.push(j === to || (i < middle && far(list[i]) <= far(list[j])) ? list[i++] : list[j++])
  merged.forEach((x, m) => { list[from + m] = x })
}

export default {
  rank: 37,
  title: 'Sort by halving and merging',
  known: ['merge sort', 'stable sort'],
  also: ['mergesort', 'bottom-up merge sort'],
  level: 'medium',
  tags: ['sorting', 'divide and conquer', 'recursion', 'two pointers'],
  topics: ['sorting', 'divide-conquer'],
  about: 'Merge sort, step by step: sort numbers by their distance from zero and keep the order of equally distant ones.',

  task: [
    'You get a list of whole numbers `nums`. Return them sorted by their distance from zero, the nearest first. The sign does not count for that: -4 and 4 are equally far away.',
    'Numbers that are equally far from zero have to stay in the order in which they stand in the list. Such a sort is called stable.',
  ],
  call: {
    name: 'sortByDistance',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 9 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [4, -2, 5, 2, -4, 1, -3] }, out: [1, -2, 2, -3, 4, -4, 5], why: '1 is nearest to zero, 5 is farthest away. -2 stands before 2 in the list, so it comes first again, and 4 comes before -4.' },
    { in: { nums: [3, -3, 3] }, out: [3, -3, 3], why: 'All three are equally far from zero. Nothing may move.' },
    { in: { nums: [10, 0, -1] }, out: [0, -1, 10], why: 'The distances are 10, 0 and 1.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Moving every number past every other one would be 5 billion steps. Halving gets by with fewer than 2 million.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'Far too many different distances to look for each one separately.' },
  ],
  hints: [
    'Suppose somebody gave you two halves that are sorted already. How would you make one sorted list out of them?',
    'The next number is always at the front of one of the two halves. Which half may go first when both fronts are equally far from zero?',
    'The halves are not sorted yet, but each of them is a shorter list with the same task. When is a list so short that there is nothing left to do?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, cells = nums) => ({ say, nums: { cells, tone } })
      yield draw('Seven numbers. Sort them by their distance from zero, the nearest first.')
      yield draw('-4 is the smallest number, but it does not come first. Its distance from zero is 4, and only that counts.', { bad: [4] })
      yield draw('-2 and 2 are equally far from zero. -2 stands first in the list, so it has to come first in the result too.', { pair: [1, 3] })
      yield draw('In the same way 4 stays before -4.', { pair: [0, 4] })
      yield draw('This is the result: 1, -2, 2, -3, 4, -4, 5. The whole list is returned, no number may get lost.', { good: range(0, 7) }, [1, -2, 2, -3, 4, -4, 5])
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One number', in: { nums: [-6] } },
    { name: 'Two in the wrong order', in: { nums: [8, 3] } },
    { name: 'A number and its opposite', in: { nums: [-5, 5, 5, -5, 5] } },
    { name: 'Farthest first', in: { nums: [9, 8, -7, 6, -5, 4, 3, 2] } },
    { name: 'Sorted already', in: { nums: [0, 1, -1, 2, -3, 3, 8] } },
    { name: 'Smallest and largest values', in: { nums: [1000000, 7, -1000000, 1000000, 0] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 9)) { const most = Math.min(1000000, Math.max(7, n)); return { nums: r.ints(n, -most, most) } },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 2 ? i - n : n - i)) }),

  approaches: [
    {
      id: 'insert-behind',
      name: 'Insert one after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A number may have to go past all those before it. For 100,000 numbers in the worst order that is 5 billion comparisons.',
      idea: ['Build up a second list that is sorted at any time. Take the numbers one by one, start at the end of the sorted list and go left past everything that is farther from zero. Put the number in there.'],
      right: 'Before each number the second list is sorted, and the new one goes behind the last number that is not farther away. So it is sorted again afterwards. The search stops at a number with the same distance, which came earlier in the list, so the new one lands behind it and their order stays.',
      use: 'For short lists, and for lists that are nearly sorted: then hardly any number has to go far.',
      views: { nums: { type: 'row', label: 'nums' }, sorted: { type: 'row', label: 'sorted: nearest to zero first' } },
      *steps({ nums }) {
        const sorted = []
        yield { at: 'begin', say: nums.length ? `The second list is empty. ${nums.length === 1 ? 'One number is' : `${nums.length} numbers are`} waiting.` : 'There is nothing to sort, so the result is empty.', vars: {}, nums: { cells: nums }, sorted: { cells: sorted } }
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i]
          let place = i
          while (place > 0 && far(sorted[place - 1]) > far(x)) place--
          const past = sorted.slice(place), before = sorted[place - 1]
          if (i) yield { at: past.length ? ['search', 'past'] : 'search', say: `${x}: ${past.length ? `go past ${words(past)}, ${past.length === 1 ? 'which is' : past.length === 2 ? 'both' : 'all'} farther from zero.` : `${before} at the end is not farther from zero.`} ${past.length ? (place ? `${before} is not, so stop behind it.` : 'Nothing is left, so it goes to the front.') : 'No need to move.'}`, vars: { x, place }, nums: { cells: nums, at: { x: i }, tone: { now: [i], gone: range(0, i) } }, sorted: { cells: sorted, at: { place }, tone: { pair: range(place, i) } } }
          sorted.splice(place, 0, x)
          yield { at: 'insert', say: i ? `Put ${x} at place ${place}. ${place && far(before) === far(x) ? `It is as far away as ${before}, and came later, so it stands behind it.` : `The first ${i + 1} numbers are sorted.`}` : `${x} is the first one. A list of one number is sorted.`, vars: { x, place }, nums: { cells: nums, at: { x: i }, tone: { gone: range(0, i + 1) } }, sorted: { cells: sorted, at: { place }, tone: { good: [place] } } }
        }
        if (nums.length) yield { at: 'end', say: 'All numbers have found their place.', vars: {}, nums: { cells: nums, tone: { gone: range(0, nums.length) } }, sorted: { cells: sorted, tone: { good: range(0, nums.length) } } }
        return sorted
      },
      code: {
        python: `
def sort_by_distance(nums):
    ordered = []                                                  #@ begin
    for x in nums:
        place = len(ordered)                                      #@ search
        while place > 0 and abs(ordered[place - 1]) > abs(x):     #@ search
            place -= 1                                            #@ past
        ordered.insert(place, x)                                  #@ insert
    return ordered                                                #@ end
`,
        js: `
function sortByDistance(nums) {
  const sorted = [];                                              //@ begin
  for (const x of nums) {
    let place = sorted.length;                                    //@ search
    while (place > 0 && Math.abs(sorted[place - 1]) > Math.abs(x)) {   //@ search
      place--;                                                    //@ past
    }
    sorted.splice(place, 0, x);                                   //@ insert
  }
  return sorted;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortByDistance(int[] nums) {
    List<Integer> sorted = new ArrayList<>();                     //@ begin
    for (int x : nums) {
      int place = sorted.size();                                  //@ search
      while (place > 0 && Math.abs(sorted.get(place - 1)) > Math.abs(x)) {   //@ search
        place--;                                                  //@ past
      }
      sorted.add(place, x);                                       //@ insert
    }
    return sorted.stream().mapToInt(x -> x).toArray();            //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> sortByDistance(const vector<int>& nums) {
  vector<int> sorted;                                             //@ begin
  for (int x : nums) {
    int place = sorted.size();                                    //@ search
    while (place > 0 && abs(sorted[place - 1]) > abs(x)) {        //@ search
      place--;                                                    //@ past
    }
    sorted.insert(sorted.begin() + place, x);                     //@ insert
  }
  return sorted;                                                  //@ end
}
`,
      },
    },
    {
      id: 'halve-and-merge',
      name: 'Sort both halves, then merge them',
      time: 'O(n log n)', space: 'O(n)',
      cost: '100,000 numbers can be halved 17 times until single ones are left. On each of these levels every number is moved once, about 1.7 million moves in all. Merging needs a second list.',
      idea: [
        'Cut the list in the middle and sort each half in the same way, by cutting it again. A piece with a single number needs no sorting.',
        'On the way back, merge two sorted pieces into one: compare the two numbers at their fronts, take the one nearer to zero, and go on with the next. When one piece is used up, the rest of the other follows as it is.',
      ],
      right: 'Both pieces are sorted, so the nearest number of all that are left is at the front of one of them. The merge always takes that one, so the merged piece is sorted too. When both fronts are equally far away it takes the left one, and everything in the left piece stood before everything in the right piece. That is why the order of equal numbers stays.',
      use: 'When equal entries have to keep their order, or when no input may ever make the sort slow. It always takes the same n log n steps.',
      views: { list: { type: 'row', label: 'list' }, merged: { type: 'row', label: 'merged: the piece being put together' } },
      *steps({ nums }) {
        const list = [...nums], n = nums.length
        const draw = (at, say, more, vars = {}, merged = [], tone = {}) => ({ at, say, vars, list: { cells: list, ...more }, merged: { cells: merged, tone } })
        if (n < 2) yield draw('single', n ? `${nums[0]} is alone. A list with one number is sorted.` : 'An empty list is sorted already.', {}, { from: 0, to: n })
        function* sort(from, to) {
          if (to - from < 2) return
          const middle = (from + to) >> 1, span = { left: [from, middle - 1], right: [middle, to - 1] }, alone = to - from === 2
          yield draw(to - from < 4 ? ['split', 'single'] : 'split', `${from || to < n ? `Cut the piece ${words(list.slice(from, to))} in two.` : 'Two sorted halves can be merged in one walk, so cut the list in two.'} ${alone ? 'Each half is a single number, so both are sorted.' : to - from === 3 ? `${list[from]} is alone and counts as sorted. The right half comes next.` : 'Sort the left half first, then the right one.'}`, { span }, { from, middle, to })
          yield* sort(from, middle)
          yield* sort(middle, to)
          const merged = []
          let i = from, j = middle
          while (i < middle && j < to) {
            const a = list[i], b = list[j], left = far(a) <= far(b), at = { i, j }, tone = { now: [i], pair: [j], gone: [...range(from, i), ...range(middle, j)] }
            merged.push(left ? a : b)
            yield draw(['take', left ? 'take-left' : 'take-right'], far(a) === far(b) ? `${a} and ${b} are equally far from zero. Take ${a}, because the left piece stood first in the list.` : `Fronts ${a} and ${b}: ${left ? a : b} is nearer to zero, so it comes next.`, { span, at, tone }, { from, middle, to, i, j }, merged, { good: [merged.length - 1] })
            if (left) i++; else j++
          }
          const rest = i < middle ? list.slice(i, middle) : list.slice(j, to), side = i < middle ? 'right' : 'left', old = merged.length
          const moved = i < middle ? range(i, middle) : range(j, to)
          merged.push(...rest)
          yield draw(['take', i < middle ? 'take-left' : 'take-right'], `The ${side} piece is used up. ${words(rest)} ${rest.length === 1 ? 'follows' : 'follow'} as ${rest.length === 1 ? 'it is' : 'they are'}.`, { span, tone: { now: moved, gone: range(from, to).filter((q) => !moved.includes(q)) } }, { from, middle, to }, merged, { good: range(old, merged.length) })
          merged.forEach((x, m) => { list[from + m] = x })
          yield draw('back', `Write ${words(merged)} back into the list. These ${merged.length} places are sorted now.`, { tone: { good: range(from, to) } }, { from, to }, merged)
        }
        yield* sort(0, n)
        yield draw('end', n > 1 ? 'The last merge covered the whole list, so all of it is sorted.' : 'Return it as it is.', { tone: { good: range(0, n) } })
        return list
      },
      code: {
        python: `
def sort_by_distance(nums):
    result = list(nums)
    sort_part(result, 0, len(result))
    return result                                       #@ end

def sort_part(nums, start, end):
    if end - start < 2:                                 #@ single
        return                                          #@ single
    middle = (start + end) // 2                         #@ split
    sort_part(nums, start, middle)                      #@ split
    sort_part(nums, middle, end)                        #@ split
    merge(nums, start, middle, end)

def merge(nums, start, middle, end):
    merged = []
    i, j = start, middle
    while i < middle or j < end:
        if j == end or (i < middle and abs(nums[i]) <= abs(nums[j])):   #@ take
            merged.append(nums[i])                      #@ take-left
            i += 1                                      #@ take-left
        else:
            merged.append(nums[j])                      #@ take-right
            j += 1                                      #@ take-right
    nums[start:end] = merged                            #@ back
`,
        js: `
function sortByDistance(nums) {
  const list = [...nums];
  sortPart(list, 0, list.length);
  return list;                                          //@ end
}

function sortPart(list, from, to) {
  if (to - from < 2) return;                            //@ single
  const middle = (from + to) >> 1;                      //@ split
  sortPart(list, from, middle);                         //@ split
  sortPart(list, middle, to);                           //@ split
  merge(list, from, middle, to);
}

function merge(list, from, middle, to) {
  const merged = [];
  let i = from, j = middle;
  while (i < middle || j < to) {
    if (j === to || (i < middle && Math.abs(list[i]) <= Math.abs(list[j]))) {   //@ take
      merged.push(list[i++]);                           //@ take-left
    } else {
      merged.push(list[j++]);                           //@ take-right
    }
  }
  for (const x of merged) list[from++] = x;             //@ back
}
`,
        java: `
class Solution {
  static int[] sortByDistance(int[] nums) {
    int[] list = nums.clone();
    sortPart(list, 0, list.length);
    return list;                                        //@ end
  }

  static void sortPart(int[] list, int from, int to) {
    if (to - from < 2) return;                          //@ single
    int middle = (from + to) / 2;                       //@ split
    sortPart(list, from, middle);                       //@ split
    sortPart(list, middle, to);                         //@ split
    merge(list, from, middle, to);
  }

  static void merge(int[] list, int from, int middle, int to) {
    int[] merged = new int[to - from];
    int i = from, j = middle;
    for (int m = 0; m < merged.length; m++) {
      if (j == to || (i < middle && Math.abs(list[i]) <= Math.abs(list[j]))) {   //@ take
        merged[m] = list[i++];                          //@ take-left
      } else {
        merged[m] = list[j++];                          //@ take-right
      }
    }
    for (int x : merged) list[from++] = x;              //@ back
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

void merge(vector<int>& list, int from, int middle, int to) {
  vector<int> merged;
  int i = from, j = middle;
  while (i < middle || j < to) {
    if (j == to || (i < middle && abs(list[i]) <= abs(list[j]))) {   //@ take
      merged.push_back(list[i++]);                      //@ take-left
    } else {
      merged.push_back(list[j++]);                      //@ take-right
    }
  }
  for (int x : merged) list[from++] = x;                //@ back
}

void sortPart(vector<int>& list, int from, int to) {
  if (to - from < 2) return;                            //@ single
  int middle = (from + to) / 2;                         //@ split
  sortPart(list, from, middle);                         //@ split
  sortPart(list, middle, to);                           //@ split
  merge(list, from, middle, to);
}

vector<int> sortByDistance(vector<int> nums) {
  sortPart(nums, 0, nums.size());
  return nums;                                          //@ end
}
`,
      },
    },
    {
      id: 'from-pairs-upwards',
      name: 'Merge pieces of 1, 2, 4, 8 without recursion',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each round doubles the length of the sorted pieces, so 17 rounds are enough for 100,000 numbers. A round moves every number at most once.',
      idea: [
        'The way down only cuts the list into single numbers, and those are there from the start. So begin at the bottom: merge neighbours into sorted pairs, pairs into fours, fours into eights.',
        'Two loops do this. The outer one doubles the length of the pieces, the inner one walks from pair to pair of pieces. At the end of the list a piece may be shorter or have no partner, then it waits for the next round.',
      ],
      right: 'At the start of a round every piece of the current length is sorted. For length 1 that is always true, and merging two sorted neighbours gives a sorted piece of twice the length. When the length reaches n, one sorted piece is left. Only neighbours are merged, the left one goes first on a tie, so equal numbers never change their order.',
      use: 'When recursion is not wanted, and for data that is read from start to end, such as long files: each round is one pass.',
      views: { list: { type: 'row', label: 'list' }, rounds: { type: 'grid', label: 'the list after each round' } },
      *steps({ nums }) {
        const list = [...nums], n = nums.length, rows = [[...nums]], left = ['1']
        const draw = (at, say, vars, more = {}, tone = {}) => ({ at, say, vars, list: { cells: list, ...more }, rounds: { rows, left, tone } })
        const whole = (r) => rows[r].map((_, c) => [r, c])
        yield draw('begin', n > 1 ? `${n} single numbers. Each of them is a sorted piece of length 1.` : 'With fewer than two numbers no round is needed.', { width: 1 })
        for (let width = 1; width < n; width *= 2) {
          for (let from = 0; from + width < n; from += 2 * width) {
            const middle = from + width, to = Math.min(from + 2 * width, n), a = words(list.slice(from, middle)), b = words(list.slice(middle, to))
            merge(list, from, middle, to)
            yield draw('merge', `Merge ${a} with ${b}. That gives ${words(list.slice(from, to))}.`, { width, from, middle, to }, { span: { piece: [from, to - 1, 'good'] }, tone: { good: range(from, to) } })
          }
          const rest = n % (2 * width), alone = rest && rest <= width ? list.slice(n - rest) : []
          rows.push([...list]); left.push(String(2 * width))
          yield draw('double', `${alone.length ? `${words(alone)} ${alone.length === 1 ? 'has' : 'have'} no partner and ${alone.length === 1 ? 'waits' : 'wait'}. ` : ''}${2 * width < n ? `All pieces of length ${2 * width} are sorted. Double the length.` : `Length ${2 * width} covers all ${n} numbers.`}`, { width: 2 * width }, {}, { [2 * width < n ? 'kept' : 'good']: whole(rows.length - 1) })
        }
        yield draw('end', n > 1 ? 'One piece is left, and it is sorted.' : 'Return the list as it is.', { width: 2 ** (rows.length - 1) }, { tone: { good: range(0, n) } }, { good: whole(rows.length - 1) })
        return list
      },
      code: {
        python: `
def sort_by_distance(nums):
    result = list(nums)
    width = 1                                           #@ begin
    while width < len(result):
        for start in range(0, len(result) - width, 2 * width):
            end = min(start + 2 * width, len(result))   #@ merge
            merge(result, start, start + width, end)    #@ merge
        width *= 2                                      #@ double
    return result                                       #@ end

def merge(nums, start, middle, end):
    merged = []
    i, j = start, middle
    while i < middle or j < end:
        if j == end or (i < middle and abs(nums[i]) <= abs(nums[j])):
            merged.append(nums[i])
            i += 1
        else:
            merged.append(nums[j])
            j += 1
    nums[start:end] = merged
`,
        js: `
function sortByDistance(nums) {
  const list = [...nums];
  let width = 1;                                        //@ begin
  while (width < list.length) {
    for (let from = 0; from + width < list.length; from += 2 * width) {
      const to = Math.min(from + 2 * width, list.length);   //@ merge
      merge(list, from, from + width, to);              //@ merge
    }
    width *= 2;                                         //@ double
  }
  return list;                                          //@ end
}

function merge(list, from, middle, to) {
  const merged = [];
  let i = from, j = middle;
  while (i < middle || j < to) {
    if (j === to || (i < middle && Math.abs(list[i]) <= Math.abs(list[j]))) {
      merged.push(list[i++]);
    } else {
      merged.push(list[j++]);
    }
  }
  for (const x of merged) list[from++] = x;
}
`,
        java: `
class Solution {
  static int[] sortByDistance(int[] nums) {
    int[] list = nums.clone();
    int width = 1;                                      //@ begin
    while (width < list.length) {
      for (int from = 0; from + width < list.length; from += 2 * width) {
        int to = Math.min(from + 2 * width, list.length);   //@ merge
        merge(list, from, from + width, to);            //@ merge
      }
      width *= 2;                                       //@ double
    }
    return list;                                        //@ end
  }

  static void merge(int[] list, int from, int middle, int to) {
    int[] merged = new int[to - from];
    int i = from, j = middle;
    for (int m = 0; m < merged.length; m++) {
      if (j == to || (i < middle && Math.abs(list[i]) <= Math.abs(list[j]))) {
        merged[m] = list[i++];
      } else {
        merged[m] = list[j++];
      }
    }
    for (int x : merged) list[from++] = x;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

void merge(vector<int>& list, int from, int middle, int to) {
  vector<int> merged;
  int i = from, j = middle;
  while (i < middle || j < to) {
    if (j == to || (i < middle && abs(list[i]) <= abs(list[j]))) {
      merged.push_back(list[i++]);
    } else {
      merged.push_back(list[j++]);
    }
  }
  for (int x : merged) list[from++] = x;
}

vector<int> sortByDistance(vector<int> nums) {
  int n = nums.size();
  int width = 1;                                        //@ begin
  while (width < n) {
    for (int from = 0; from + width < n; from += 2 * width) {
      int to = min(from + 2 * width, n);                //@ merge
      merge(nums, from, from + width, to);              //@ merge
    }
    width *= 2;                                         //@ double
  }
  return nums;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the right one when both are equally far',
      js: `
function sortByDistance(nums) {
  if (nums.length < 2) return nums;
  const half = nums.length >> 1, a = sortByDistance(nums.slice(0, half)), b = sortByDistance(nums.slice(half));
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) out.push(Math.abs(a[i]) < Math.abs(b[j]) ? a[i++] : b[j++]);
  return [...out, ...a.slice(i), ...b.slice(j)];
}
`,
    },
    {
      name: 'Sorts by the number itself, sign included',
      js: `
function sortByDistance(nums) {
  return [...nums].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Puts the negative one first when both are equally far',
      js: `
function sortByDistance(nums) {
  return [...nums].sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
}
`,
    },
    {
      name: 'Drops the rest when one half is used up',
      js: `
function sortByDistance(nums) {
  if (nums.length < 2) return nums;
  const half = nums.length >> 1, a = sortByDistance(nums.slice(0, half)), b = sortByDistance(nums.slice(half));
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) out.push(Math.abs(a[i]) <= Math.abs(b[j]) ? a[i++] : b[j++]);
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing < instead of <= in the merge', text: 'With `<` the right piece wins a tie, and a number from further back overtakes an equal one. One sign decides whether the sort is stable.', wrong: 'Takes the right one when both are equally far', shows: { nums: [6, -6] } },
    { title: 'Forgetting the rest of a piece', text: 'The comparison ends when one piece is empty. What is left in the other one still has to be copied, or numbers disappear.', wrong: 'Drops the rest when one half is used up', shows: { nums: [2, 1] } },
    { title: 'Adding a second rule for ties', text: 'Sorting by distance and then by value looks tidy, but nobody asked for it. For a tie only the order in the list counts.', wrong: 'Puts the negative one first when both are equally far', shows: { nums: [7, 1, -7] } },
    { title: 'Taking numbers off the front of a list', text: '`shift()` in JavaScript or `pop(0)` in Python move all the other entries each time. The merge then costs n² steps again. Move an index instead.' },
  ],
  questions: [
    { q: 'What does stable mean for a sort?', a: 'Entries that count as equal keep the order they had before. That matters as soon as an entry has more to it than the key: sort letters by date, then by sender, and each sender’s letters are still in order of date.' },
    { q: 'How do I sort by the plain value instead?', a: 'Leave out the absolute value in the comparison: `list[i] <= list[j]`. Nothing else changes. Any other key works the same way.' },
    { q: 'Why does merge sort need extra memory?', a: 'While two pieces are merged, a place in the list may only be overwritten when its number has been taken. A second list avoids that question. On linked lists merge sort needs no second list, because only links change.' },
    { q: 'Is merge sort faster than quicksort?', a: 'In memory quicksort is often a little quicker, since it moves less. Merge sort is stable and never falls back to n² steps. Many libraries use a relative of it, Timsort, for sorting objects.' },
    { q: 'Can the halves have different lengths?', a: 'Yes, with an odd number of entries they always do. The merge only needs both pieces to be sorted, not equally long.' },
  ],
}
