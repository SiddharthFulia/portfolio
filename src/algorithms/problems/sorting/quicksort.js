const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const swap = (nums, i, j) => { [nums[i], nums[j]] = [nums[j], nums[i]] }
const part = (nums, lo, hi) => (lo === 0 && hi === nums.length - 1 ? 'the whole list' : `places ${lo} to ${hi}`)

export default {
  rank: 38,
  title: 'Sort by splitting around a value',
  known: ['quicksort', 'Dutch national flag'],
  also: ['quick sort', 'partition', 'three-way partition'],
  level: 'medium',
  tags: ['sorting', 'divide and conquer', 'recursion', 'randomness', 'two pointers'],
  topics: ['sorting', 'divide-conquer'],
  about: 'Quicksort, step by step: move smaller numbers to one side and larger ones to the other, even when many are equal.',

  task: [
    'You get a list of whole numbers `nums` in which the same number may occur many times. Sort it from small to large and return it.',
    'Do it by splitting: choose a number, bring the smaller ones to its left and the larger ones to its right, and treat both sides in the same way. You may rearrange the list you were given.',
  ],
  call: {
    name: 'quickSort',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 9 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [6, 3, 8, 1, 6, 9, 2, 6] }, out: [1, 2, 3, 6, 6, 6, 8, 9], why: 'All eight numbers are still there, and the three 6 stand side by side.' },
    { in: { nums: [20, -7, 5, 11] }, out: [-7, 5, 11, 20], why: 'Negative numbers come before the others.' },
    { in: { nums: [4, 4, 4] }, out: [4, 4, 4], why: 'There is nothing smaller and nothing larger than 4.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Even splits need about 17 levels. If each split only takes off one number, there are 100,000 levels.' },
    { is: 'Each number between -1,000,000 and 1,000,000, any number of them equal', so: 'A split that handles equal numbers badly takes n² steps.', met: ({ nums }) => nums.includes(1000000) && nums.includes(-1000000) },
  ],
  hints: [
    'Take one number of the list. If all smaller ones stood to its left and all larger ones to its right, what would you know about its place?',
    'It never has to move again. So two shorter lists are left, and each of them is the same task.',
    'Splitting works inside the list with a few swaps: let one border grow from the left for the smaller numbers, and one from the right for the larger ones.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, cells, more) => ({ say, nums: { cells, ...more } })
      yield draw('Eight numbers, and 6 occurs three times. They have to be sorted from small to large.', nums, { tone: { pair: [0, 4, 7] } })
      yield draw('Splitting around a 6 means: smaller ones to the left, larger ones to the right. Inside a group any order will do for now.', [3, 1, 2, 6, 6, 6, 8, 9], { span: { smaller: [0, 2], larger: [6, 7] }, tone: { now: [3, 4, 5] } })
      yield draw('That is not the answer yet: 3 stands before 1. Both sides still have to be sorted.', [3, 1, 2, 6, 6, 6, 8, 9], { span: { smaller: [0, 2], larger: [6, 7] }, tone: { bad: [0, 1] } })
      yield draw('Returned is the whole sorted list. All three 6 have to be in it.', [1, 2, 3, 6, 6, 6, 8, 9], { tone: { good: range(0, 8) } })
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One number', in: { nums: [3] } },
    { name: 'Two in the wrong order', in: { nums: [2, 1] } },
    { name: 'Sorted already', in: { nums: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'From large to small', in: { nums: [9, 7, 6, 4, 3, 2, 0] } },
    { name: 'Only two different values', in: { nums: [1, 0, 1, 1, 0, 0, 1, 0] } },
    { name: 'Smallest and largest values', in: { nums: [1000000, -1000000, 0, 1000000, -1000000] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 9)) { const most = n > 9 ? Math.min(1000000, 3 * n) : r.pick([3, 9, 40]); return { nums: r.ints(n, r.chance(0.5) ? 0 : -most, most) } },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => 5 - (i % 3)) }),

  approaches: [
    {
      id: 'new-lists',
      name: 'Collect three new lists',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'On average the splits are even enough for about log n levels, and each level looks at every number a few times. The new lists need as much room as the input, and the input stays as it was.',
      idea: [
        'Pick a number at random, the pivot. Collect the smaller numbers in one list, the equal ones in a second and the larger ones in a third.',
        'Sort the first and the third list in the same way and join all three. A list with fewer than two numbers is sorted, there the splitting ends.',
      ],
      right: 'Every number lands in exactly one of the three lists, so none is lost and none is doubled. All of the first list belong before the pivot and all of the third behind it, whatever their order. The pivot is in neither of them, so the lists get shorter with each split and the process has to end.',
      use: 'To understand and to remember the method. It fits into a few lines, and that is worth more than speed in many programs.',
      views: { all: { type: 'row', label: 'all lists, side by side' } },
      *steps({ nums }) {
        const all = [...nums], fixed = new Set()
        const draw = (at, say, vars, span = {}, tone = {}) => ({ at, say, vars, all: { cells: all, span, tone: { good: [...fixed], ...tone } } })
        function* sort(lo, hi) {
          const list = all.slice(lo, hi + 1), n = list.length
          if (n < 2) {
            if (!n) return
            fixed.add(lo)
            yield draw('small', `${list[0]} is alone. One number needs no sorting, and it stands where it belongs.`, { nums: list })
            return
          }
          const place = lo + (n >> 1), pivot = all[place]
          yield draw('pick', `Sort ${words(list)}. Pick one of them at random, this time ${pivot}.`, { nums: list, pivot }, { list: [lo, hi] }, { now: [place] })
          const smaller = list.filter((x) => x < pivot), equal = list.filter((x) => x === pivot), larger = list.filter((x) => x > pivot)
          ;[...smaller, ...equal, ...larger].forEach((x, i) => { all[lo + i] = x })
          const a = lo + smaller.length, b = a + equal.length
          range(a, b).forEach((i) => fixed.add(i))
          yield draw('split', `Smaller than ${pivot}: ${smaller.length ? words(smaller) : 'none'}. Larger: ${larger.length ? words(larger) : 'none'}. ${equal.length > 1 ? `All ${equal.length} of the ${pivot} are` : `${pivot} is`} in the final place now.`, { pivot, smaller, larger }, { smaller: [lo, a - 1], equal: [a, b - 1, 'good'], larger: [b, hi] })
          yield* sort(lo, a - 1)
          yield* sort(b, hi)
        }
        yield* sort(0, all.length - 1)
        yield draw('join', all.length ? 'Every list is sorted, and joined they are the answer.' : 'There is nothing to sort. The answer is an empty list.', { n: all.length })
        return all
      },
      code: {
        python: `
import random

def quick_sort(nums):
    if len(nums) < 2:                                       #@ small
        return nums                                         #@ small
    pivot = random.choice(nums)                             #@ pick
    smaller = [x for x in nums if x < pivot]                #@ split
    equal = [x for x in nums if x == pivot]                 #@ split
    larger = [x for x in nums if x > pivot]                 #@ split
    return quick_sort(smaller) + equal + quick_sort(larger) #@ join
`,
        js: `
function quickSort(nums) {
  if (nums.length < 2) return nums;                              //@ small
  const pivot = nums[Math.floor(Math.random() * nums.length)];   //@ pick
  const smaller = nums.filter((x) => x < pivot);                 //@ split
  const equal = nums.filter((x) => x === pivot);                 //@ split
  const larger = nums.filter((x) => x > pivot);                  //@ split
  return [...quickSort(smaller), ...equal, ...quickSort(larger)];   //@ join
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] quickSort(int[] nums) {
    if (nums.length < 2) return nums;                            //@ small
    int pivot = nums[new Random().nextInt(nums.length)];         //@ pick
    int[] smaller = Arrays.stream(nums).filter(x -> x < pivot).toArray();   //@ split
    int[] larger = Arrays.stream(nums).filter(x -> x > pivot).toArray();    //@ split
    int[] result = new int[nums.length];
    Arrays.fill(result, pivot);                                  //@ split
    int[] left = quickSort(smaller), right = quickSort(larger);
    System.arraycopy(left, 0, result, 0, left.length);           //@ join
    System.arraycopy(right, 0, result, result.length - right.length, right.length);   //@ join
    return result;                                               //@ join
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> quickSort(vector<int> nums) {
  if (nums.size() < 2) return nums;                              //@ small
  int pivot = nums[rand() % nums.size()];                        //@ pick
  vector<int> smaller, equal, larger;                            //@ split
  for (int x : nums) {                                           //@ split
    (x < pivot ? smaller : x > pivot ? larger : equal).push_back(x);   //@ split
  }
  vector<int> result = quickSort(smaller);                       //@ join
  larger = quickSort(larger);                                    //@ join
  result.insert(result.end(), equal.begin(), equal.end());       //@ join
  result.insert(result.end(), larger.begin(), larger.end());     //@ join
  return result;                                                 //@ join
}
`,
      },
    },
    {
      id: 'one-border',
      name: 'Swap inside the list, with one border',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With different numbers about n log n steps on average. But equal numbers all go to the right side. If all are equal, each split takes off a single one: n² steps, and calls that lie n deep.',
      idea: [
        'Work in the list itself. Put the pivot at the right end, out of the way. Then walk over the part from left to right with a border: to the left of `border` stand the smaller numbers found so far.',
        'When a smaller number turns up, swap it to the border and move the border on by one. At the end swap the pivot to the border. There it is final, and both sides follow in the same way.',
      ],
      right: 'After each step everything before `border` is smaller than the pivot, and everything from there up to `i` is not. When the walk is done, this holds for the whole part, so the border is exactly the place where the pivot belongs. Only swaps are used, so no number can get lost.',
      use: 'For lists with mostly different numbers. It is the easiest version that needs no second list, and shows best what a split does.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        const fixed = new Set()
        const draw = (at, say, vars, more = {}, tone = {}) => ({ at, say, vars, nums: { cells: nums, ...more, tone: { good: [...fixed], ...tone } } })
        function* sort(lo, hi) {
          if (lo >= hi) {
            if (lo > hi) return
            fixed.add(lo)
            yield draw('small', `${nums[lo]} at place ${lo} is alone. A part with one number is sorted.`, { lo, hi })
            return
          }
          const place = (lo + hi + 1) >> 1, pivot = nums[place]
          swap(nums, place, hi)
          yield draw('pick', `Split ${part(nums, lo, hi)}. The random choice is ${pivot}. Swap it to the right end, out of the way.`, { lo, hi, pivot }, { span: { part: [lo, hi] } }, { now: [hi] })
          let border = lo
          for (let i = lo; i < hi; i++) {
            const x = nums[i], at = { border, i }, less = x < pivot
            const same = i === border
            if (less) swap(nums, i, border++)
            yield draw('look', less ? `${x} is smaller than ${pivot}. ${same ? 'It stands at the border already' : 'Swap it to the border'}, and the border moves on to ${border}.` : `${x} is ${x === pivot ? 'equal to' : 'larger than'} ${pivot}, not smaller. It stays to the right of the border.`, { lo, hi, pivot, border, i }, { span: { smaller: [lo, border - 1] }, at }, { now: [hi], [less ? 'pair' : 'kept']: [less ? border - 1 : i] })
          }
          swap(nums, border, hi)
          fixed.add(border)
          yield draw('place', `${border < hi ? `Swap ${pivot} to the border, place ${border}. ${border > lo ? 'The smaller numbers stand to its left, the others to its right' : 'Nothing is smaller, so all others stand to its right'}` : `The border has come to place ${hi}, where ${pivot} stands already. All others are smaller and stand to its left`}. It is final.`, { lo, hi, pivot, border }, { span: { left: [lo, border - 1], right: [border + 1, hi, 'kept'] } })
          yield* sort(lo, border - 1)
          yield* sort(border + 1, hi)
        }
        yield* sort(0, nums.length - 1)
        yield draw('end', nums.length ? 'Every number has been a pivot or was alone, so all of them are final.' : 'The list is empty, so there is nothing to split.', { n: nums.length })
        return nums
      },
      code: {
        python: `
import random

def quick_sort(nums):
    sort_part(nums, 0, len(nums) - 1)
    return nums                                         #@ end

def sort_part(nums, lo, hi):
    if lo >= hi:                                        #@ small
        return                                          #@ small
    pick = random.randint(lo, hi)                       #@ pick
    nums[pick], nums[hi] = nums[hi], nums[pick]         #@ pick
    pivot, border = nums[hi], lo
    for i in range(lo, hi):                             #@ look
        if nums[i] < pivot:                             #@ look
            nums[i], nums[border] = nums[border], nums[i]   #@ look
            border += 1                                 #@ look
    nums[border], nums[hi] = nums[hi], nums[border]     #@ place
    sort_part(nums, lo, border - 1)
    sort_part(nums, border + 1, hi)
`,
        js: `
function quickSort(nums) {
  sortPart(nums, 0, nums.length - 1);
  return nums;                                          //@ end
}

function sortPart(nums, lo, hi) {
  if (lo >= hi) return;                                 //@ small
  const pick = lo + Math.floor(Math.random() * (hi - lo + 1));   //@ pick
  swap(nums, pick, hi);                                 //@ pick
  const pivot = nums[hi];
  let border = lo;
  for (let i = lo; i < hi; i++) {                       //@ look
    if (nums[i] < pivot) swap(nums, i, border++);       //@ look
  }
  swap(nums, border, hi);                               //@ place
  sortPart(nums, lo, border - 1);
  sortPart(nums, border + 1, hi);
}

function swap(nums, i, j) {
  const old = nums[i];
  nums[i] = nums[j];
  nums[j] = old;
}
`,
        java: `
import java.util.Random;

class Solution {
  static final Random random = new Random();

  static int[] quickSort(int[] nums) {
    sortPart(nums, 0, nums.length - 1);
    return nums;                                        //@ end
  }

  static void sortPart(int[] nums, int lo, int hi) {
    if (lo >= hi) return;                               //@ small
    int pick = lo + random.nextInt(hi - lo + 1);        //@ pick
    swap(nums, pick, hi);                               //@ pick
    int pivot = nums[hi], border = lo;
    for (int i = lo; i < hi; i++) {                     //@ look
      if (nums[i] < pivot) swap(nums, i, border++);     //@ look
    }
    swap(nums, border, hi);                             //@ place
    sortPart(nums, lo, border - 1);
    sortPart(nums, border + 1, hi);
  }

  static void swap(int[] nums, int i, int j) {
    int old = nums[i];
    nums[i] = nums[j];
    nums[j] = old;
  }
}
`,
        cpp: `
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

void sortPart(vector<int>& nums, int lo, int hi) {
  if (lo >= hi) return;                                 //@ small
  int pick = lo + rand() % (hi - lo + 1);               //@ pick
  swap(nums[pick], nums[hi]);                           //@ pick
  int pivot = nums[hi], border = lo;
  for (int i = lo; i < hi; i++) {                       //@ look
    if (nums[i] < pivot) swap(nums[i], nums[border++]); //@ look
  }
  swap(nums[border], nums[hi]);                         //@ place
  sortPart(nums, lo, border - 1);
  sortPart(nums, border + 1, hi);
}

vector<int> quickSort(vector<int> nums) {
  sortPart(nums, 0, (int)nums.size() - 1);
  return nums;                                          //@ end
}
`,
      },
    },
    {
      id: 'two-borders',
      name: 'Swap inside the list, with two borders',
      time: 'O(n log n)', space: 'O(log n)',
      cost: 'On average n log n steps, and fewer when many numbers are equal: all copies of the pivot are finished in one go. No second list, only the open calls take room, about log n of them.',
      idea: [
        'Give the equal numbers a group of their own. `small` is the border of the smaller ones, growing from the left. `large` is the border of the larger ones, growing from the right. Between them walks `i`.',
        'A smaller number is swapped to the left border, a larger one to the right border, and an equal one stays. When `i` has passed `large`, the equal numbers fill the middle and are final. Only the two outer groups have to be sorted.',
      ],
      right: 'All numbers before `small` are smaller than the pivot, those from `small` up to `i` are equal to it, those after `large` are larger. Only the stretch from `i` to `large` is unknown, and each step makes it one shorter. A number that comes back from the right border has not been looked at yet, so `i` waits for it. When the stretch is empty, the three groups are complete.',
      use: 'The best of the three when numbers may repeat, because it needs neither a second list nor luck with equal values.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        const fixed = new Set()
        const draw = (at, say, vars, more = {}, tone = {}) => ({ at, say, vars, nums: { cells: nums, ...more, tone: { good: [...fixed], ...tone } } })
        function* sort(lo, hi) {
          if (lo >= hi) {
            if (lo > hi) return
            fixed.add(lo)
            yield draw('small', `${nums[lo]} at place ${lo} has no neighbours left to compare with. It is final.`, { lo, hi })
            return
          }
          const place = (lo + hi + 1) >> 1, pivot = nums[place]
          let small = lo, i = lo, large = hi
          yield draw('pick', `Split ${part(nums, lo, hi)}. The random choice is ${pivot}. Both borders start at the ends.`, { lo, hi, pivot }, { span: { part: [lo, hi] }, at: { small, i, large } }, { now: [place] })
          while (i <= large) {
            const x = nums[i], from = { small, i, large }
            let at = 'equal', say = `${x} is equal to the pivot. It stays in the middle, and i goes on.`, tone
            if (x < pivot) { at = 'less'; say = `${x} is smaller than ${pivot}. ${small === i ? 'It stands at the left border already' : `Swap it with the ${nums[small]} at the left border`}. The border and i go on.`; swap(nums, small, i); tone = { pair: [small] }; small++; i++ } else if (x > pivot) {
              const back = nums[large]
              at = 'more'; say = i === large ? `${x} is larger than ${pivot} and stands at the right border already. The border moves left.` : `${x} is larger than ${pivot}. Swap it to the right border. The ${back} from there is new, so i stays to look at it.`
              swap(nums, i, large); tone = { kept: [large] }; large--
            } else { tone = { now: [i] }; i++ }
            yield draw(at, say, { lo, hi, pivot, small, i, large }, { span: { smaller: [lo, small - 1, 'pair'], equal: [small, i - 1, 'now'], larger: [large + 1, hi, 'kept'] }, at: from }, tone)
          }
          range(small, large + 1).forEach((q) => fixed.add(q))
          yield draw('done', `i has passed the right border, so nothing is unknown any more. ${large > small ? `All ${large - small + 1} copies of ${pivot} are` : `${pivot} is`} final. ${small > lo || large < hi ? 'Go on with the outer groups.' : 'There are no outer groups.'}`, { lo, hi, pivot, small, large }, { span: { smaller: [lo, small - 1, 'pair'], larger: [large + 1, hi, 'kept'] } })
          yield* sort(lo, small - 1)
          yield* sort(large + 1, hi)
        }
        yield* sort(0, nums.length - 1)
        yield draw('end', nums.length ? 'All groups are done. The list is sorted in its own places.' : 'The list is empty, so nothing has to be done.', { n: nums.length })
        return nums
      },
      code: {
        python: `
import random

def quick_sort(nums):
    sort_part(nums, 0, len(nums) - 1)
    return nums                                             #@ end

def sort_part(nums, lo, hi):
    if lo >= hi:                                            #@ small
        return                                              #@ small
    pivot = nums[random.randint(lo, hi)]                    #@ pick
    small, i, large = lo, lo, hi                            #@ pick
    while i <= large:
        if nums[i] < pivot:                                 #@ less
            nums[small], nums[i] = nums[i], nums[small]     #@ less
            small += 1                                      #@ less
            i += 1                                          #@ less
        elif nums[i] > pivot:                               #@ more
            nums[i], nums[large] = nums[large], nums[i]     #@ more
            large -= 1                                      #@ more
        else:
            i += 1                                          #@ equal
    sort_part(nums, lo, small - 1)                          #@ done
    sort_part(nums, large + 1, hi)                          #@ done
`,
        js: `
function quickSort(nums) {
  sortPart(nums, 0, nums.length - 1);
  return nums;                                              //@ end
}

function sortPart(nums, lo, hi) {
  if (lo >= hi) return;                                     //@ small
  const pivot = nums[lo + Math.floor(Math.random() * (hi - lo + 1))];   //@ pick
  let small = lo, i = lo, large = hi;                       //@ pick
  while (i <= large) {
    if (nums[i] < pivot) {                                  //@ less
      swap(nums, small++, i++);                             //@ less
    } else if (nums[i] > pivot) {                           //@ more
      swap(nums, i, large--);                               //@ more
    } else {
      i++;                                                  //@ equal
    }
  }
  sortPart(nums, lo, small - 1);                            //@ done
  sortPart(nums, large + 1, hi);                            //@ done
}

function swap(nums, i, j) {
  const old = nums[i];
  nums[i] = nums[j];
  nums[j] = old;
}
`,
        java: `
import java.util.Random;

class Solution {
  static final Random random = new Random();

  static int[] quickSort(int[] nums) {
    sortPart(nums, 0, nums.length - 1);
    return nums;                                            //@ end
  }

  static void sortPart(int[] nums, int lo, int hi) {
    if (lo >= hi) return;                                   //@ small
    int pivot = nums[lo + random.nextInt(hi - lo + 1)];     //@ pick
    int small = lo, i = lo, large = hi;                     //@ pick
    while (i <= large) {
      if (nums[i] < pivot) {                                //@ less
        swap(nums, small++, i++);                           //@ less
      } else if (nums[i] > pivot) {                         //@ more
        swap(nums, i, large--);                             //@ more
      } else {
        i++;                                                //@ equal
      }
    }
    sortPart(nums, lo, small - 1);                          //@ done
    sortPart(nums, large + 1, hi);                          //@ done
  }

  static void swap(int[] nums, int i, int j) {
    int old = nums[i];
    nums[i] = nums[j];
    nums[j] = old;
  }
}
`,
        cpp: `
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

void sortPart(vector<int>& nums, int lo, int hi) {
  if (lo >= hi) return;                                     //@ small
  int pivot = nums[lo + rand() % (hi - lo + 1)];            //@ pick
  int small = lo, i = lo, large = hi;                       //@ pick
  while (i <= large) {
    if (nums[i] < pivot) {                                  //@ less
      swap(nums[small++], nums[i++]);                       //@ less
    } else if (nums[i] > pivot) {                           //@ more
      swap(nums[i], nums[large--]);                         //@ more
    } else {
      i++;                                                  //@ equal
    }
  }
  sortPart(nums, lo, small - 1);                            //@ done
  sortPart(nums, large + 1, hi);                            //@ done
}

vector<int> quickSort(vector<int> nums) {
  sortPart(nums, 0, (int)nums.size() - 1);
  return nums;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Loses the numbers that are equal to the chosen one',
      js: `
function quickSort(nums) {
  if (!nums.length) return [];
  const pivot = nums[0];
  return [...quickSort(nums.filter((x) => x < pivot)), pivot, ...quickSort(nums.filter((x) => x > pivot))];
}
`,
    },
    {
      name: 'Splits once and leaves both sides as they are',
      js: `
function quickSort(nums) {
  const pivot = nums[nums.length >> 1];
  return [...nums.filter((x) => x < pivot), ...nums.filter((x) => x === pivot), ...nums.filter((x) => x > pivot)];
}
`,
    },
    {
      name: 'Walks past the number that came back from the right',
      js: `
function quickSort(nums) {
  const sort = (lo, hi) => {
    if (lo >= hi) return;
    const pivot = nums[(lo + hi) >> 1];
    let small = lo, i = lo, large = hi;
    while (i <= large) {
      const x = nums[i];
      if (x < pivot) { [nums[small], nums[i]] = [x, nums[small]]; small++; } else if (x > pivot) { [nums[i], nums[large]] = [nums[large], x]; large--; }
      i++;
    }
    sort(lo, small - 1);
    sort(large + 1, hi);
  };
  sort(0, nums.length - 1);
  return nums;
}
`,
    },
    {
      name: 'Forgets to swap the chosen number to the border',
      js: `
function quickSort(nums) {
  const sort = (lo, hi) => {
    if (lo >= hi) return;
    let border = lo;
    for (let i = lo; i < hi; i++) if (nums[i] < nums[hi]) { [nums[i], nums[border]] = [nums[border], nums[i]]; border++; }
    sort(lo, border - 1);
    sort(border + 1, hi);
  };
  sort(0, nums.length - 1);
  return nums;
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing equal numbers', text: 'Smaller ones to the left, larger ones to the right, one pivot in the middle: then the second 6 has no place to go. Equal numbers need a group of their own, or one of the two sides must take them in.', wrong: 'Loses the numbers that are equal to the chosen one', shows: { nums: [2, 1, 2] } },
    { title: 'Moving on after a swap with the right end', text: 'What comes back from the right end is a number nobody has looked at. If `i` moves on, it may stay on the wrong side.', wrong: 'Walks past the number that came back from the right', shows: { nums: [3, 1, 2] } },
    { title: 'Always choosing the first or the last number', text: 'On a list that is sorted already, every split then takes off one number only. 100,000 numbers mean 5 billion steps, and the calls pile up until the program stops. A random choice avoids both.' },
    { title: 'Leaving the pivot at the end', text: 'With one border the pivot waits at the right end during the walk. It has to be swapped to the border afterwards, or a larger number is taken for final.', wrong: 'Forgets to swap the chosen number to the border', shows: { nums: [3, 1, 2] } },
  ],
  questions: [
    { q: 'How likely is the slow case of n² steps?', a: 'With a random pivot and three groups it takes bad luck in nearly every split. For 100,000 numbers that does not happen in practice. With a fixed rule such as “always the first”, an ordinary sorted list is enough to cause it.' },
    { q: 'What is the pivot?', a: 'The number around which the list is split. Any number of the list will do for a right answer. The closer it is to the middle value, the more even the two sides become and the fewer levels are needed.' },
    { q: 'Is quicksort stable?', a: 'Not when it swaps inside the list: a swap can carry a number past an equal one. If equal entries must keep their order, use merge sort.' },
    { q: 'Why is it called quick when merge sort has the same O(n log n)?', a: 'It works in the list itself and walks through memory in order, so each step costs little. The two grow alike, but the factor in front is smaller.' },
    { q: 'What is the Dutch national flag problem?', a: 'Sorting things of three colours into three stripes in one walk. The split with two borders is exactly that, with smaller, equal and larger as the colours.' },
  ],
}
