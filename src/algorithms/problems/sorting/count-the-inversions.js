const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const pairs = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

export default {
  rank: 120,
  title: 'Count the pairs in the wrong order',
  known: ['inversions of a list', 'Kendall tau distance'],
  also: ['count inversions', 'inversion count', 'number of inversions'],
  level: 'medium',
  sections: ['offline-methods'],
  tags: ['divide and conquer', 'sorting', 'fenwick tree', 'coordinate compression'],
  topics: ['divide-conquer', 'fenwick-trees', 'sorting'],
  about: 'How unsorted is a list? Count the pairs of places in which the larger number stands before the smaller one.',

  task: [
    'You get a list `nums`. Two places are in the wrong order when the number at the earlier place is larger than the number at the later one. The two do not have to stand side by side.',
    'Return how many such pairs of places there are. A sorted list has none. Two equal numbers are never in the wrong order.',
  ],
  call: {
    name: 'countWrongPairs',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { nums: [4, 6, 1, 4, 2, 3] }, out: 9, why: 'The first 4 stands before 1, 2 and 3, the 6 before 1, 4, 2 and 3, the second 4 before 2 and 3. That makes 3 + 4 + 2 = 9.' },
    { in: { nums: [1, 2, 2, 5] }, out: 0, why: 'The list is sorted. The two 2 are equal, so they are not in the wrong order.' },
    { in: { nums: [9, 5, 1] }, out: 3, why: 'Every pair is in the wrong order, and three numbers make three pairs.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'There can be 4,999,950,000 wrong pairs. That is more than 32 bits hold, and counting them one by one is too slow.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'Too wide a range to keep a counter for each possible value.' },
  ],
  hints: [
    'Counting each pair on its own takes as many steps as there are pairs. When can you add several pairs at once?',
    'Cut the list into two halves that are sorted. If a number of the right half is smaller than the one at the front of the left half, what about the rest of the left half?',
    'Merge sort makes exactly these comparisons anyway. Pairs inside a half are counted while that half is being sorted.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, nums: { cells: nums, tone } })
      yield draw('Six numbers. How many pairs stand in the wrong order, the larger number before the smaller one?')
      yield draw('4 and 6 are in the right order. This pair does not count.', { bad: [0, 1] })
      yield draw('6 and 3 count, although other numbers stand between them.', { pair: [1, 5] })
      yield draw('4 and 4 are equal. Neither is larger, so they do not count.', { bad: [0, 3] })
      yield draw('The first 4 has three smaller numbers behind it, 6 has four, the second 4 has two.', { now: [0, 1, 3] })
      yield draw('Asked for is only the number of pairs: 3 + 4 + 2 = 9.', { good: [0, 1, 3] }, { answer: 9 })
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One number', in: { nums: [5] } },
    { name: 'All the same', in: { nums: [2, 2, 2, 2, 2] } },
    { name: 'Falling all the way', in: { nums: [8, 7, 5, 4, 2, 1, 0] } },
    { name: 'Only the first is out of place', in: { nums: [9, 1, 2, 3, 4, 5] } },
    { name: 'Two sorted halves', in: { nums: [2, 5, 7, 1, 5, 6] } },
    { name: 'Smallest and largest values', in: { nums: [1000000000, -1000000000, 0, -1000000000] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 8)) { const most = n > 8 ? 1000000000 : r.pick([4, 9, 30]); return { nums: r.ints(n, r.chance(0.6) ? 0 : -most, most) } },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => n - i) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Look at every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n − 1) / 2 comparisons, however sorted the list is. For 100,000 numbers that is about 5 billion.',
      idea: ['Take each number in turn and compare it with all numbers behind it. Add one for every number that is smaller.'],
      right: 'Each pair of places is compared once, when the earlier of the two is held. So every wrong pair adds exactly one, and no other pair adds anything.',
      use: 'For lists of a few thousand numbers, and to check a faster solution against.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        const n = nums.length
        let count = 0
        yield { at: 'begin', say: n > 1 ? `Nothing is counted yet. ${n} numbers make ${pairs((n * (n - 1)) / 2)}.` : 'With fewer than two numbers there is no pair.', vars: { count }, nums: { cells: nums } }
        for (let i = 0; i < n - 1; i++) {
          const less = range(i + 1, n).filter((j) => nums[j] < nums[i])
          count += less.length
          yield { at: less.length ? ['compare', 'add'] : 'compare', say: less.length ? `Behind the ${nums[i]} at place ${i}, smaller ${less.length === 1 ? 'is' : 'are'} ${words(less.map((j) => nums[j]))}. That makes ${pairs(less.length)}, ${count} in all.` : `Behind the ${nums[i]} at place ${i} nothing is smaller. Still ${n - 1 - i === 1 ? 'one comparison was' : `${n - 1 - i} comparisons were`} needed to know that.`, vars: { count, i }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), now: [i], pair: less } } }
        }
        yield { at: 'end', say: `Every pair was looked at. ${count === 1 ? '1 is' : `${count} are`} in the wrong order.`, vars: { count }, nums: { cells: nums } }
        return count
      },
      code: {
        python: `
def count_wrong_pairs(nums):
    count = 0                                    #@ begin
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] > nums[j]:                #@ compare
                count += 1                       #@ add
    return count                                 #@ end
`,
        js: `
function countWrongPairs(nums) {
  let count = 0;                                 //@ begin
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] > nums[j]) count++;            //@ compare add
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long countWrongPairs(int[] nums) {
    long count = 0;                              //@ begin
    for (int i = 0; i < nums.length; i++) {
      for (int j = i + 1; j < nums.length; j++) {
        if (nums[i] > nums[j]) {                 //@ compare
          count++;                               //@ add
        }
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWrongPairs(const vector<int>& nums) {
  long long count = 0;                           //@ begin
  int n = nums.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (nums[i] > nums[j]) {                   //@ compare
        count++;                                 //@ add
      }
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'count-while-merging',
      name: 'Count while merging sorted halves',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The same work as merge sort: about 17 levels for 100,000 numbers, and each level moves every number once. Counting adds one sum per number.',
      idea: [
        'Sort the list with merge sort. A wrong pair lies either inside the left half, inside the right half, or has one number in each. The first two kinds are counted while the halves are being sorted.',
        'The third kind shows up in the merge. When the front of the right half is smaller than the front of the left half, it is smaller than everything left there, since that half is sorted. So all of these pairs are added at once.',
      ],
      right: 'Sorting a half only moves numbers within it, so which numbers stand in the left and which in the right half stays true. When a number of the right half is taken, the left half still holds exactly those numbers that are larger than it: equal and smaller ones went first. So their count is the number of wrong pairs it belongs to across the middle, no more and no fewer.',
      use: 'When a list has to be compared or sorted anyway. It needs no knowledge of the values, only a comparison.',
      views: { list: { type: 'row', label: 'list' }, merged: { type: 'row', label: 'merged' } },
      *steps({ nums }) {
        const list = [...nums], n = nums.length
        let count = 0
        yield { at: 'single', say: n > 1 ? 'Cut the list in halves until single numbers are left. A single number has no wrong pair.' : 'With fewer than two numbers there is no pair to count.', vars: { found: count }, list: { cells: list }, merged: { cells: [] } }
        function* sort(from, to) {
          if (to - from < 2) return
          const middle = (from + to) >> 1, span = { left: [from, middle - 1], right: [middle, to - 1] }, merged = []
          yield* sort(from, middle)
          yield* sort(middle, to)
          let i = from, j = middle
          const draw = (at, say, now, moved) => ({ at, say, vars: { found: count, from, middle, to }, list: { cells: list, span, at: { i: i < middle ? i : null, j: j < to ? j : null }, tone: { gone: [...range(from, i), ...range(middle, j)], ...now } }, merged: { cells: merged, tone: { good: range(merged.length - moved, merged.length) } } })
          while (i < middle && j < to) {
            const a = list[i], b = list[j]
            if (a <= b) {
              merged.push(a)
              yield draw('left', `${a} on the left is ${a === b ? 'equal to' : 'smaller than'} ${b}, so it goes first. That is the right order, nothing to count.`, { now: [i], pair: [j] }, 1)
              i++
            } else {
              const rest = list.slice(i, middle)
              count += rest.length
              merged.push(b)
              yield draw('right', `${b} from the right is smaller than ${rest.length === 1 ? `${a}, the only one left on the other side` : `${words(rest)}`}. Add ${pairs(rest.length)}, that makes ${count}.`, { pair: range(i, middle), now: [j] }, 1)
              j++
            }
          }
          const rest = i < middle ? list.slice(i, middle) : list.slice(j, to), moved = i < middle ? range(i, middle) : range(j, to)
          merged.push(...rest)
          merged.forEach((x, m) => { list[from + m] = x })
          yield { at: ['left', 'back'], say: `${words(rest)} ${rest.length === 1 ? 'is' : 'are'} left over and ${rest.length === 1 ? 'follows' : 'follow'} without a new pair. Write ${words(merged)} back.`, vars: { found: count, from, middle, to }, list: { cells: list, tone: { good: range(from, to) } }, merged: { cells: merged, tone: { good: range(merged.length - moved.length, merged.length) } } }
        }
        yield* sort(0, n)
        yield { at: 'end', say: n > 1 ? `The list is sorted, and on the way ${pairs(count)} ${count === 1 ? 'was' : 'were'} counted.` : 'The answer is 0.', vars: { found: count }, list: { cells: list } }
        return count
      },
      code: {
        python: `
def count_wrong_pairs(nums):
    return sort_and_count(list(nums), 0, len(nums))      #@ end

def sort_and_count(nums, start, end):
    if end - start < 2:                                  #@ single
        return 0                                         #@ single
    middle = (start + end) // 2
    count = sort_and_count(nums, start, middle)
    count += sort_and_count(nums, middle, end)
    merged = []
    i, j = start, middle
    while i < middle or j < end:
        if j == end or (i < middle and nums[i] <= nums[j]):   #@ left
            merged.append(nums[i])                       #@ left
            i += 1                                       #@ left
        else:
            count += middle - i                          #@ right
            merged.append(nums[j])                       #@ right
            j += 1                                       #@ right
    nums[start:end] = merged                             #@ back
    return count
`,
        js: `
function countWrongPairs(nums) {
  return sortAndCount([...nums], 0, nums.length);        //@ end
}

function sortAndCount(list, from, to) {
  if (to - from < 2) return 0;                           //@ single
  const middle = (from + to) >> 1;
  let count = sortAndCount(list, from, middle) + sortAndCount(list, middle, to);
  const merged = [];
  let i = from, j = middle;
  while (i < middle || j < to) {
    if (j === to || (i < middle && list[i] <= list[j])) {   //@ left
      merged.push(list[i++]);                            //@ left
    } else {
      count += middle - i;                               //@ right
      merged.push(list[j++]);                            //@ right
    }
  }
  for (const x of merged) list[from++] = x;              //@ back
  return count;
}
`,
        java: `
class Solution {
  static long countWrongPairs(int[] nums) {
    return sortAndCount(nums.clone(), 0, nums.length);   //@ end
  }

  static long sortAndCount(int[] list, int from, int to) {
    if (to - from < 2) return 0;                         //@ single
    int middle = (from + to) / 2;
    long count = sortAndCount(list, from, middle) + sortAndCount(list, middle, to);
    int[] merged = new int[to - from];
    int i = from, j = middle;
    for (int m = 0; m < merged.length; m++) {
      if (j == to || (i < middle && list[i] <= list[j])) {   //@ left
        merged[m] = list[i++];                           //@ left
      } else {
        count += middle - i;                             //@ right
        merged[m] = list[j++];                           //@ right
      }
    }
    for (int x : merged) list[from++] = x;               //@ back
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long sortAndCount(vector<int>& list, int from, int to) {
  if (to - from < 2) return 0;                           //@ single
  int middle = (from + to) / 2;
  long long count = sortAndCount(list, from, middle) + sortAndCount(list, middle, to);
  vector<int> merged;
  int i = from, j = middle;
  while (i < middle || j < to) {
    if (j == to || (i < middle && list[i] <= list[j])) { //@ left
      merged.push_back(list[i++]);                       //@ left
    } else {
      count += middle - i;                               //@ right
      merged.push_back(list[j++]);                       //@ right
    }
  }
  for (int x : merged) list[from++] = x;                 //@ back
  return count;
}

long long countWrongPairs(vector<int> nums) {
  return sortAndCount(nums, 0, nums.size());             //@ end
}
`,
      },
    },
    {
      id: 'fenwick-over-ranks',
      name: 'Ask a Fenwick tree what came before',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the different values once, then for each number at most 17 blocks to read and 17 to raise.',
      idea: [
        'Walk from left to right. For each number the question is: how many of the numbers seen so far are larger? If we know how many are at most as large, a subtraction gives the rest.',
        'Replace each value by its rank among the different values, so that small places are enough. A Fenwick tree counts what was seen in blocks of ranks: block 4 covers the ranks 1 to 4, block 6 the ranks 5 and 6, block 3 only rank 3. So “how many up to rank r” is the sum of a few blocks.',
        'Block r covers `r & -r` ranks. Take that off r to get to the next block to read, or add it to get to the next larger block that contains the rank as well.',
      ],
      right: 'Each wrong pair is counted once, at its later place: there the larger number has been seen already. Of the i numbers before place i, those with a rank up to the current one are smaller or equal, which is no wrong order. All others are larger, and each of them makes one wrong pair. Ranks keep the order of the values, so nothing changes by using them.',
      use: 'When the answer is wanted for every single number, or while numbers are still arriving in a known range.',
      views: { nums: { type: 'row', label: 'nums' }, tree: { type: 'grid', label: 'ranks, what was seen, sums over blocks' } },
      *steps({ nums }) {
        const order = [...new Set(nums)].sort((a, b) => a - b), m = order.length, tree = Array(m + 1).fill(0), seen = Array(m).fill(0)
        const table = (tone = {}) => ({ rows: [m ? order : [''], m ? seen : [''], m ? tree.slice(1) : ['']], top: range(1, Math.max(1, m) + 1), left: ['value', 'seen', 'block'], tone })
        let count = 0
        yield { at: 'ranks', say: m ? `Rank the ${m === 1 ? 'only value' : `${m} different values`} from 1 to ${m}. Nothing has been seen yet, so all blocks are 0.` : 'There are no numbers, so there is nothing to rank.', vars: { count }, nums: { cells: nums }, tree: table() }
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], rank = order.indexOf(x) + 1, read = [], raise = []
          let upTo = 0
          for (let r = rank; r > 0; r -= r & -r) { upTo += tree[r]; read.push(r) }
          count += i - upTo
          yield { at: 'ask', say: i ? `${x} has rank ${rank}. ${read.length === 1 ? `Block ${read[0]} says` : `Blocks ${words(read)} together say`} that ${upTo} seen so far ${upTo === 1 ? 'is' : 'are'} at most ${x}. So ${i} − ${upTo} = ${i - upTo} ${i - upTo === 1 ? 'is' : 'are'} larger.` : `${x} is the first number, with rank ${rank}. Nothing stands before it.`, vars: { count, i, upTo }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i).filter((j) => nums[j] <= x), pair: range(0, i).filter((j) => nums[j] > x), now: [i] } }, tree: table({ now: [[0, rank - 1]], pair: read.map((r) => [2, r - 1]) }) }
          for (let r = rank; r <= m; r += r & -r) { tree[r]++; raise.push(r) }
          seen[rank - 1]++
          yield { at: 'add', say: `Now ${x} is seen too. Raise ${raise.length === 1 ? `block ${raise[0]}, the only block` : `blocks ${words(raise)}, all`} that ${raise.length === 1 ? 'contains' : 'contain'} rank ${rank}.`, vars: { count, i }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i + 1) } }, tree: table({ now: [[1, rank - 1]], good: raise.map((r) => [2, r - 1]) }) }
        }
        yield { at: 'end', say: `Every number has asked once. Together that makes ${pairs(count)}.`, vars: { count }, nums: { cells: nums }, tree: table() }
        return count
      },
      code: {
        python: `
def count_wrong_pairs(nums):
    ranks = {x: r for r, x in enumerate(sorted(set(nums)), 1)}   #@ ranks
    tree = [0] * (len(ranks) + 1)                #@ ranks
    count = 0
    for i, x in enumerate(nums):
        r, up_to = ranks[x], 0                   #@ ask
        while r > 0:                             #@ ask
            up_to += tree[r]                     #@ ask
            r -= r & -r                          #@ ask
        count += i - up_to                       #@ ask
        r = ranks[x]                             #@ add
        while r < len(tree):                     #@ add
            tree[r] += 1                         #@ add
            r += r & -r                          #@ add
    return count                                 #@ end
`,
        js: `
function countWrongPairs(nums) {
  const order = [...new Set(nums)].sort((a, b) => a - b);   //@ ranks
  const ranks = new Map(order.map((x, i) => [x, i + 1]));   //@ ranks
  const tree = Array(order.length + 1).fill(0);  //@ ranks
  let count = 0;
  nums.forEach((x, i) => {
    let upTo = 0;                                //@ ask
    for (let r = ranks.get(x); r > 0; r -= r & -r) {   //@ ask
      upTo += tree[r];                           //@ ask
    }
    count += i - upTo;                           //@ ask
    for (let r = ranks.get(x); r < tree.length; r += r & -r) {   //@ add
      tree[r]++;                                 //@ add
    }
  });
  return count;                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long countWrongPairs(int[] nums) {
    int[] order = Arrays.stream(nums).sorted().distinct().toArray();   //@ ranks
    int[] tree = new int[order.length + 1];      //@ ranks
    long count = 0;
    for (int i = 0; i < nums.length; i++) {
      int rank = Arrays.binarySearch(order, nums[i]) + 1;   //@ ask
      int upTo = 0;                              //@ ask
      for (int r = rank; r > 0; r -= r & -r) {   //@ ask
        upTo += tree[r];                         //@ ask
      }
      count += i - upTo;                         //@ ask
      for (int r = rank; r < tree.length; r += r & -r) {   //@ add
        tree[r]++;                               //@ add
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countWrongPairs(const vector<int>& nums) {
  vector<int> order = nums;                      //@ ranks
  sort(order.begin(), order.end());              //@ ranks
  order.erase(unique(order.begin(), order.end()), order.end());   //@ ranks
  int m = order.size();                          //@ ranks
  vector<int> tree(m + 1);                       //@ ranks
  long long count = 0;
  for (int i = 0; i < (int)nums.size(); i++) {
    auto found = lower_bound(order.begin(), order.end(), nums[i]);   //@ ask
    int rank = found - order.begin() + 1;        //@ ask
    int upTo = 0;                                //@ ask
    for (int r = rank; r > 0; r -= r & -r) upTo += tree[r];   //@ ask
    count += i - upTo;                           //@ ask
    for (int r = rank; r <= m; r += r & -r) tree[r]++;   //@ add
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only numbers that stand side by side',
      js: `
function countWrongPairs(nums) {
  let count = 0;
  for (let i = 0; i + 1 < nums.length; i++) if (nums[i] > nums[i + 1]) count++;
  return count;
}
`,
    },
    {
      name: 'Counts equal numbers as well',
      js: `
function countWrongPairs(nums) {
  let count = 0;
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) if (nums[i] >= nums[j]) count++;
  return count;
}
`,
    },
    {
      name: 'Adds one instead of all that are left in the half',
      js: `
function countWrongPairs(nums) {
  let count = 0;
  const sort = (list) => {
    if (list.length < 2) return list;
    const a = sort(list.slice(0, list.length >> 1)), b = sort(list.slice(list.length >> 1)), out = [];
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] <= b[j]) out.push(a[i++]);
      else { count++; out.push(b[j++]); }
    }
    return [...out, ...a.slice(i), ...b.slice(j)];
  };
  sort(nums);
  return count;
}
`,
    },
    {
      name: 'Keeps the sum in a 32-bit number',
      why: 'Only a list of more than 65,536 numbers can have so many wrong pairs, and just the two largest tests are that long.',
      js: `
function countWrongPairs(nums) {
  let count = 0;
  const sort = (list) => {
    if (list.length < 2) return list;
    const a = sort(list.slice(0, list.length >> 1)), b = sort(list.slice(list.length >> 1)), out = [];
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] <= b[j]) out.push(a[i++]);
      else { count = (count + a.length - i) | 0; out.push(b[j++]); }
    }
    return [...out, ...a.slice(i), ...b.slice(j)];
  };
  sort(nums);
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing neighbours only', text: 'A list can have few wrong neighbours and many wrong pairs. In 5, 6, 1, 2 only one step goes down, but four pairs are in the wrong order.', wrong: 'Compares only numbers that stand side by side', shows: { nums: [5, 6, 1, 2] } },
    { title: 'Adding one per number in the merge', text: 'When the right front is smaller, it is smaller than everything that is left in the left half. Add `middle - i`, not 1.', wrong: 'Adds one instead of all that are left in the half', shows: { nums: [2, 3, 1, 4] } },
    { title: 'Counting equal numbers', text: 'With `<` instead of `<=` in the merge, an equal number from the right overtakes the left one and is counted as a wrong pair.', wrong: 'Counts equal numbers as well', shows: { nums: [3, 3] } },
    { title: 'Using a 32-bit number for the sum', text: 'From 65,537 falling numbers on, the count passes 2,147,483,647 and turns negative in Java and C++. Use `long` or `long long`.' },
  ],
  questions: [
    { q: 'What does the number of wrong pairs tell me?', a: 'How far a list is from being sorted. It is 0 for a sorted list and n · (n − 1) / 2 for one that falls all the way. It is also exactly the number of swaps that bubble sort makes.' },
    { q: 'How can I compare two rankings with it?', a: 'Write down the places that the second ranking gives to the entries, in the order of the first ranking. The wrong pairs in that list are the pairs of entries on which the two rankings disagree.' },
    { q: 'Merge sort or Fenwick tree, which one is better?', a: 'Merge sort is shorter if you know it, and needs no ranks. The Fenwick tree tells for each single number how many larger ones stand before it, without extra work.' },
    { q: 'Do I have to change the list to count?', a: 'No. The merging solution works on a copy, and the other two only read the numbers.' },
    { q: 'Can a wrong pair be repaired without making others?', a: 'Yes, if you swap two neighbours that are in the wrong order. That removes exactly this one pair and leaves all others as they are.' },
  ],
}
