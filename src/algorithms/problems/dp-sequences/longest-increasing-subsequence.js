const smaller = (tails, x) => { let a = 0, b = tails.length; while (a < b) { const m = (a + b) >> 1; if (tails[m] < x) a = m + 1; else b = m } return a }
const plural = (n) => (n === 1 ? `${n} number` : `${n} numbers`)

export default {
  rank: 7,
  title: 'Longest increasing subsequence',
  known: ['LIS'],
  also: ['longest rising selection'],
  level: 'medium',
  sections: ['binary-search'],
  tags: ['dynamic programming', 'binary search', 'greedy'],
  topics: ['dp-lis', 'searching'],
  about: 'Cross out as few numbers as possible so that the rest rises from left to right.',

  task: [
    'A row of numbers stands on a blackboard, `nums` from left to right. Cross out any of them, or none, and leave the others where they are. What remains must rise strictly from left to right.',
    'Return how many numbers can remain at most.',
  ],
  call: {
    name: 'longestRise',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 1, upTo: 50000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { nums: [6, 2, 8, 4, 5, 1, 7] }, out: 4, why: '2, 4, 5, 7 rises and has four numbers. No selection of five does.' },
    { in: { nums: [9, 7, 4, 1] }, out: 1, why: 'The numbers only fall. Any single one is the best there is.' },
    { in: { nums: [3, 3, 3] }, out: 1, why: 'Equal numbers do not rise.' },
  ],
  limits: [
    { is: '1 to 50,000 numbers', so: 'Looking back at all earlier numbers for each one is more than a billion steps. That is too slow.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'Too many different values to keep a counter for each.' },
  ],
  hints: [
    'Take one number as the last of your selection. Which number could stand before it?',
    'If you know the best length for each earlier number, the best length for this one follows. That already solves it, slowly.',
    'Of two selections with the same length, which one is easier to continue? Keep only the last number of the better one for each length.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, tone = {}) => ({ say, nums: { cells: nums, tone } })
      yield draw('Seven numbers stand on the blackboard. You may cross out any of them.')
      yield draw('Cross out all but 6, 8 and 7. That does not count: 7 is smaller than 8, so it does not rise.', { gone: [1, 3, 4, 5], pair: [0], bad: [2, 6] })
      yield draw('The order must stay. Sorting the numbers is not allowed.')
      yield draw('Keep 2, 5 and 7. They rise, and it does not matter that they do not stand side by side.', { gone: [0, 2, 3, 5], pair: [1, 4, 6] })
      yield draw('Keep 2, 4, 5 and 7. Four numbers, and no selection of five rises.', { gone: [0, 2, 5], good: [1, 3, 4, 6] })
      yield draw('Asked for is how many can stay: 4.', { gone: [0, 2, 5], good: [1, 3, 4, 6] })
    },
  },
  cases: [
    { name: 'One number', in: { nums: [5] } },
    { name: 'Rising all the way', in: { nums: [1, 2, 3, 4, 5, 6] } },
    { name: 'The best one ends early', in: { nums: [1, 2, 3, 4, 0, 1] } },
    { name: 'Equal numbers between', in: { nums: [2, 2, 3, 3, 4, 4] } },
    { name: 'Smallest and largest', in: { nums: [-1000000, 0, 1000000, -1000000, 1000000] } },
  ],
  large: [1000, 50000],
  random: (r, n = r.int(1, 11)) => ({ nums: r.ints(n, -9, Math.min(1000000, Math.max(30, 5 * n))) }),
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => i) }),

  approaches: [
    {
      id: 'best-ending-here',
      name: 'The best that ends at each place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each number all earlier ones are looked at. For 50,000 numbers that is more than a billion comparisons.',
      idea: [
        'Trying every selection is hopeless: 50 numbers have more than a million billion of them. But they can end at only 50 places, and only the end decides what may follow.',
        'So ask a smaller question for each place: how long is the best selection whose last number stands right here? It is one longer than the best selection that ends at an earlier, smaller number.',
        'Fill in these answers from left to right in a list `best`. The largest of them is the answer to the whole question.',
      ],
      right: 'Take the best selection that ends at place i and remove its last number. What is left ends at an earlier, smaller number, and it must be a best one there, or it could be swapped for a longer one. So trying all smaller numbers before i cannot miss it.',
      use: 'Easy to write and to change, for example when the selection itself or its largest sum is asked for. Fine up to a few thousand numbers.',
      views: { nums: { type: 'row', label: 'nums' }, best: { type: 'row', label: 'best: longest selection ending here' } },
      *steps({ nums }) {
        const best = [], from = []
        const chain = (i) => { const way = []; while (i !== undefined) { way.push(i); i = from[i] } return way }
        for (let i = 0; i < nums.length; i++) {
          const fit = nums.map((_, j) => j).filter((j) => j < i && nums[j] < nums[i])
          const j = fit.reduce((a, b) => (a === undefined || best[b] > best[a] ? b : a), undefined)
          if (fit.length) yield { at: 'look', say: `Which earlier numbers are smaller than ${nums[i]}? ${fit.map((k) => nums[k]).join(', ')}.`, vars: { i }, nums: { cells: nums, at: { i }, tone: { now: [i], pair: fit } }, best: { cells: best, at: { i }, tone: { pair: fit } } }
          from[i] = j
          best[i] = j === undefined ? 1 : best[j] + 1
          yield { at: j === undefined ? ['look', 'write'] : 'write', say: j === undefined ? `${i ? 'No earlier number is' : 'There is no earlier number, so none is'} smaller than ${nums[i]}. It can only stand alone: best is 1.` : `The longest selection before it ends at ${nums[j]} and has length ${best[j]}. With the ${nums[i]} it has length ${best[i]}.`, vars: { i, 'best[i]': best[i] }, nums: { cells: nums, at: { i }, tone: { good: chain(i) } }, best: { cells: best, at: { i }, tone: { good: [i], pair: j === undefined ? [] : [j] } } }
        }
        const top = Math.max(...best), end = best.indexOf(top)
        yield { at: 'end', say: `The largest value is ${top}. One such selection: ${chain(end).reverse().map((k) => nums[k]).join(', ')}.`, vars: { answer: top }, nums: { cells: nums, tone: { good: chain(end) } }, best: { cells: best, tone: { good: [end] } } }
        return top
      },
      code: {
        python: `
def longest_rise(nums):
    best = []
    for i, x in enumerate(nums):
        longest = 0
        for j in range(i):                         #@ look
            if nums[j] < x and best[j] > longest:  #@ look
                longest = best[j]
        best.append(longest + 1)                   #@ write
    return max(best)                               #@ end
`,
        js: `
function longestRise(nums) {
  const best = [];
  for (let i = 0; i < nums.length; i++) {
    let longest = 0;
    for (let j = 0; j < i; j++) {                          //@ look
      if (nums[j] < nums[i] && best[j] > longest) {        //@ look
        longest = best[j];
      }
    }
    best.push(longest + 1);                                //@ write
  }
  return best.reduce((a, b) => Math.max(a, b));            //@ end
}
`,
        java: `
class Solution {
  static int longestRise(int[] nums) {
    int[] best = new int[nums.length];
    int answer = 0;
    for (int i = 0; i < nums.length; i++) {
      int longest = 0;
      for (int j = 0; j < i; j++) {                        //@ look
        if (nums[j] < nums[i] && best[j] > longest) {      //@ look
          longest = best[j];
        }
      }
      best[i] = longest + 1;                               //@ write
      answer = Math.max(answer, best[i]);
    }
    return answer;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRise(const vector<int>& nums) {
  vector<int> best;
  for (int i = 0; i < (int)nums.size(); i++) {
    int longest = 0;
    for (int j = 0; j < i; j++) {                          //@ look
      if (nums[j] < nums[i] && best[j] > longest) {        //@ look
        longest = best[j];
      }
    }
    best.push_back(longest + 1);                           //@ write
  }
  return *max_element(best.begin(), best.end());           //@ end
}
`,
      },
    },
    {
      id: 'smallest-tails',
      name: 'Keep the smallest last numbers',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One binary search per number. For 50,000 numbers that is under a million steps.',
      idea: [
        'Among all selections of the same length, the one with the smallest last number is the most useful: more numbers can still follow it. Keep only this last number for each length, in a list `tails`.',
        'For each new number find the first tail that is not smaller, by binary search, and replace it. If every tail is smaller, append the number: there is now a selection that is one longer.',
      ],
      right: 'The tails always rise, because a selection of length k + 1 contains one of length k with a smaller end. The new number can lengthen exactly the selections whose tail is smaller, and it is a better end for the next length than the tail that stood there. So each tail stays the smallest possible.',
      use: 'For long lists, or when only the length is asked for. Note that `tails` itself is usually not a selection from the list.',
      views: { nums: { type: 'row', label: 'nums' }, tails: { type: 'row', label: 'tails: smallest end for each length' } },
      *steps({ nums }) {
        // For each tail: where it stands in the list, and which number comes before it in its selection
        const tails = [], ends = [], from = []
        const chain = (i) => { const way = []; while (i !== undefined) { way.unshift(i); i = from[i] } return way }
        const names = (way) => way.map((k) => nums[k]).join(', ')
        const draw = (at, say, i, tone = {}, vars = {}, at2, way = []) => ({ at, say, vars, nums: { cells: nums, at: { i: i ?? null }, tone: i === undefined ? { good: way } : { gone: nums.map((_, k) => k).filter((k) => k < i && !way.includes(k)), good: way.filter((k) => k !== i), now: [i] } }, tails: { cells: tails, tone, at: at2 ?? {} } })
        yield draw('begin', `The list of tails is empty. ${plural(nums.length)} to go through.`)
        // Long numbers would make too long a sentence, then a plainer one is told
        const orShort = (say, plain) => (say.length > 170 ? plain : say)
        let swaps = 0, warned = false
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], place = smaller(tails, x), old = tails[place], more = old === undefined, inner = !more && old !== x && place < tails.length - 1
          const search = `The first tail that is not smaller than ${x} is ${old}`, before = place ? chain(ends[place - 1]) : [], beside = ends[place]
          from[i] = place ? ends[place - 1] : undefined
          if (old !== x) ends[place] = i
          const way = chain(ends[place])
          if (!more && old !== x && !swaps++) {
            yield draw('search', `${search}, at place ${place}.`, i, { kept: tails.map((_, k) => k).filter((k) => k < place), pair: [place] }, { x, place }, { place })
            tails[place] = x
            yield draw('replace', `Put ${x} in its place. A selection with ${plural(place + 1)} can end with ${x} now, and more numbers can follow a ${x} than a ${old}.`, i, { good: [place] }, { x, place }, undefined, way)
          } else {
            tails[place] = x
            yield draw(tails.length > 1 || i ? ['search', more ? 'append' : 'replace'] : 'append', more
              ? tails.length > 1
                ? orShort(`All tails are smaller than ${x}. The last one, ${tails[place - 1]}, stands for ${before.length > 1 ? names(before) : `the ${names(before)} alone`}, and ${x} can follow it. So append ${x}: ${names(way)} has ${plural(tails.length)}.`, `All tails are smaller than ${x}, so it can follow the last one. Append ${x}: a selection with ${plural(tails.length)} exists now.`)
                : `Append ${x}: a selection with ${plural(tails.length)} exists now.`
              : old === x ? `${x} is a tail already, at place ${place}. Nothing changes.`
                : !place ? `${search}. Put ${x} there: the ${x} alone ends lower than the ${old} alone.`
                  : orShort(`${search}. The tail before it is ${tails[place - 1]}, and ${x} can follow it. So ${names(way)} ends lower than ${names([...chain(from[beside]), beside])} did. Put ${x} there.`, `${search}. Put ${x} there: it can follow the tail before it, and length ${place + 1} now has the smaller end.`), i, { good: [place], kept: tails.map((_, k) => k).filter((k) => k < place) }, { x, place }, undefined, way)
          }
          if (inner && !warned) {
            warned = true
            yield draw('replace', `Careful: the tails now read ${tails.join(', ')}, and that is no selection: in the list the ${x} stands behind the others. A tail only says how low its length can end.`, i, { bad: [place] }, { x, place })
          }
        }
        yield draw('end', `There ${tails.length === 1 ? 'is 1 tail' : `are ${tails.length} tails`}, so the longest selection has ${plural(tails.length)}.${warned ? ' Take only their number from here, not the tails themselves.' : ''}`, undefined, {}, { longest: tails.length }, undefined, chain(ends[tails.length - 1]))
        return tails.length
      },
      code: {
        python: `
from bisect import bisect_left

def longest_rise(nums):
    tails = []                          #@ begin
    for x in nums:
        place = bisect_left(tails, x)   #@ search
        if place == len(tails):
            tails.append(x)             #@ append
        else:
            tails[place] = x            #@ replace
    return len(tails)                   #@ end
`,
        js: `
function longestRise(nums) {
  const tails = [];                              //@ begin
  for (const x of nums) {
    let place = 0, end = tails.length;           //@ search
    while (place < end) {                        //@ search
      const middle = (place + end) >> 1;         //@ search
      if (tails[middle] < x) place = middle + 1; //@ search
      else end = middle;                         //@ search
    }
    if (place === tails.length) tails.push(x);   //@ append
    else tails[place] = x;                       //@ replace
  }
  return tails.length;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRise(int[] nums) {
    int[] tails = new int[nums.length];          //@ begin
    int length = 0;                              //@ begin
    for (int x : nums) {
      int place = Arrays.binarySearch(tails, 0, length, x);   //@ search
      if (place < 0) place = -place - 1;         //@ search
      if (place == length) tails[length++] = x;  //@ append
      else tails[place] = x;                     //@ replace
    }
    return length;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRise(const vector<int>& nums) {
  vector<int> tails;                             //@ begin
  for (int x : nums) {
    auto place = lower_bound(tails.begin(), tails.end(), x);   //@ search
    if (place == tails.end()) tails.push_back(x);   //@ append
    else *place = x;                             //@ replace
  }
  return tails.size();                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every number that is larger',
      js: `
function longestRise(nums) {
  let count = 1, last = nums[0];
  for (const x of nums) if (x > last) { count++; last = x; }
  return count;
}
`,
    },
    {
      name: 'Measures a stretch without gaps',
      js: `
function longestRise(nums) {
  let run = 1, best = 1;
  for (let i = 1; i < nums.length; i++) {
    run = nums[i] > nums[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Returns the last value of the table',
      js: `
function longestRise(nums) {
  const best = nums.map(() => 1);
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < i; j++) if (nums[j] < nums[i]) best[i] = Math.max(best[i], best[j] + 1);
  return best[nums.length - 1];
}
`,
    },
    {
      name: 'Lets equal numbers count as rising',
      js: `
function longestRise(nums) {
  const best = nums.map(() => 1);
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < i; j++) if (nums[j] <= nums[i]) best[i] = Math.max(best[i], best[j] + 1);
  return Math.max(...best);
}
`,
    },
  ],
  mistakes: [
    { title: 'Returning the last value of best', text: 'The longest selection need not end at the last number. Take the largest value of the whole list.', wrong: 'Returns the last value of the table', shows: { nums: [2, 5, 1] } },
    { title: 'Letting equal numbers count as rising', text: 'Strictly rising means `<`, not `<=`. In the fast version this is why the search looks for the first tail that is not smaller.' },
    { title: 'Reading tails as the answer', text: 'After 6, 2, 8, 1 the tails are 1 and 8, but 1 comes after 8 in the list. Only the length of `tails` can be trusted.' },
    { title: 'Confusing it with a stretch', text: 'The numbers that remain do not have to stand next to each other. If they must, one walk with a counter is enough.', wrong: 'Measures a stretch without gaps', shows: { nums: [1, 9, 2, 3] } },
  ],
  questions: [
    { q: 'What is a subsequence?', a: 'What is left of a list after crossing out some of its elements. The order stays, gaps are allowed. A piece without gaps is called a subarray or substring.' },
    { q: 'How do I get the numbers and not only the length?', a: 'In the slow version remember for each place which earlier one it built on, then walk back from the largest value. In the fast version store the place in the list for each tail and the tail before it.' },
    { q: 'What changes if equal numbers are allowed?', a: 'Use `<=` in the slow version. In the fast one search for the first tail that is larger, which is `bisect_right` in Python and `upper_bound` in C++.' },
    { q: 'Where does this come up?', a: 'Comparing two versions of a text, finding the longest order that two lists have in common, or stacking boxes that must get smaller all end in this question.' },
  ],
  related: ['merge-overlapping-intervals', 'longest-stretch-without-repeats'],
}
