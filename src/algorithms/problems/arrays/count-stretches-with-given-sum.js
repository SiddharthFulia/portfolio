const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 100,
  title: 'Count the stretches with a given sum',
  known: ['prefix sums with a hash map'],
  also: ['subarray sum equals k', 'count subarrays with sum k', 'number of contiguous subarrays with a given sum'],
  level: 'medium',
  tags: ['prefix sums', 'hash map', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'Count how many runs of neighbouring numbers add up to exactly the number you are looking for.',

  task: [
    'You get a list of whole numbers `nums` and a number `target`. A stretch is one or more numbers of the list that stand next to each other.',
    'Return how many stretches have the sum `target`. Two stretches are different when they begin or end at different places, also if they hold the same numbers. They may overlap.',
  ],
  call: {
    name: 'countStretches',
    takes: {
      nums: { type: 'int[]', label: 'Numbers', min: -1000, max: 1000, least: 0, upTo: 100000, most: 8 },
      target: { type: 'int', label: 'Target', min: -1000000, max: 1000000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { nums: [2, -1, 3, 1, -4, 4], target: 4 }, out: 4, why: '2 − 1 + 3, then 3 + 1, then 3 + 1 − 4 + 4, and the 4 alone. The third one contains the second and counts all the same.' },
    { in: { nums: [0, 0, 0], target: 0 }, out: 6, why: 'Three single zeros, two pairs and all three together.' },
    { in: { nums: [1, 2, 3], target: 7 }, out: 0, why: 'The largest sum is 6. No stretch gets to 7.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'There can be 5 billion stretches. If all numbers are 0 and so is the target, they all count, and the answer needs 64 bits.' },
    { is: 'Each number between -1,000 and 1,000', so: 'With negative numbers a longer stretch can have a smaller sum. So a window that shrinks when its sum gets too large does not work.' },
  ],
  hints: [
    'Write down the running total after each number, and a 0 in front of the first. How do you get the sum of a stretch from two of these totals?',
    'The sum of a stretch is the total at its end minus the total before its start. If the end is fixed, which total do you need to have had before?',
    'Walk once and count in a map how often each total has occurred. At every place look up `total - target` first, then add the current total.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums, target }) {
      const draw = (say, tone = {}, span) => ({ say, vars: { target }, nums: { cells: nums, tone, span: span ? { stretch: span } : {} } })
      yield draw(`You get a list and a target, here ${target}. A stretch is a run of numbers side by side.`)
      yield draw('2 − 1 + 3 = 4. That is the first stretch that counts.', { good: [0, 1, 2] }, [0, 2])
      yield draw('3 + 1 = 4 counts too. It may share the 3 with the first one.', { good: [2, 3] }, [2, 3])
      yield draw('3 + 1 − 4 + 4 = 4 is a third one, although it contains the second.', { good: [2, 3, 4, 5] }, [2, 5])
      yield draw('The last 4 alone is the fourth.', { good: [5] }, [5, 5])
      yield draw('−1, 1 and 4 also make 4, but there are gaps between them. That is no stretch, so it does not count.', { bad: [1, 3, 5] })
      yield draw('Asked for is only how many there are: 4.')
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [], target: 0 } },
    { name: 'One number that fits', in: { nums: [5], target: 5 } },
    { name: 'One number that does not', in: { nums: [5], target: 0 } },
    { name: 'Sum 0 without a zero', in: { nums: [3, -3, 3, -3], target: 0 } },
    { name: 'The whole list', in: { nums: [1, 2, 3, 4], target: 10 } },
    { name: 'Target below zero', in: { nums: [-2, -1, 1, -3], target: -3 } },
    { name: 'The same stretch many times', in: { nums: [1, 1, 1, 1, 1], target: 2 } },
    { name: 'Largest numbers', in: { nums: [1000, -1000, 1000], target: 1000 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 8)) => ({ nums: r.ints(n, n > 8 ? -20 : -3, n > 8 ? 20 : 4), target: r.chance(0.35) ? 0 : r.int(-3, 6) }),
  worst: (n) => ({ nums: Array(n).fill(0), target: 0 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Try every start and every end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'All n · (n + 1) / 2 stretches are formed. From one end to the next only one number is added.',
      idea: 'Take each place as a start. Go to the right from there, add up the numbers, and each time the sum equals the target, count one more. Do not stop at a hit: with negative numbers or zeros the sum can come back to the target later.',
      right: 'Each stretch has one start and one end, and this pair comes up exactly once. So every stretch is tested once, none is missed and none is counted twice.',
      use: 'For lists of up to a few thousand numbers. It needs no extra memory.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        let count = 0
        yield { at: 'begin', say: 'No stretch is counted yet.', vars: { target, count }, nums: { cells: nums } }
        for (let start = 0; start < nums.length; start++) {
          let sum = 0
          for (let end = start; end < nums.length; end++) {
            sum += nums[end]
            const hit = sum === target
            if (hit) count++
            const what = end === start ? `Start at place ${start} with ${nums[start]}` : `Add ${nums[end]}, the sum is ${sum}`
            yield { at: end === start ? ['start', 'add', ...(hit ? ['hit'] : [])] : hit ? ['add', 'hit'] : 'add', say: `${what}. ${hit ? `That is the target, stretch number ${count}.` : `Not ${target}.`}`, vars: { target, count, sum }, nums: { cells: nums, at: { start, end }, span: { stretch: [start, end] }, tone: { gone: range(0, start), ...(hit ? { good: range(start, end + 1) } : { now: [end] }) } } }
          }
        }
        yield { at: 'end', say: `Every start is tried with every end. ${count} ${count === 1 ? 'stretch has' : 'stretches have'} the sum ${target}.`, vars: { target, count }, nums: { cells: nums } }
        return count
      },
      code: {
        python: `
def count_stretches(nums, target):
    count = 0                               #@ begin
    for start in range(len(nums)):          #@ start
        total = 0                           #@ start
        for end in range(start, len(nums)):
            total += nums[end]              #@ add
            if total == target:             #@ add
                count += 1                  #@ hit
    return count                            #@ end
`,
        js: `
function countStretches(nums, target) {
  let count = 0;                                       //@ begin
  for (let start = 0; start < nums.length; start++) {  //@ start
    let sum = 0;                                       //@ start
    for (let end = start; end < nums.length; end++) {
      sum += nums[end];                                //@ add
      if (sum === target) {                            //@ add
        count++;                                       //@ hit
      }
    }
  }
  return count;                                        //@ end
}
`,
        java: `
class Solution {
  static long countStretches(int[] nums, int target) {
    long count = 0;                                      //@ begin
    for (int start = 0; start < nums.length; start++) {  //@ start
      int sum = 0;                                       //@ start
      for (int end = start; end < nums.length; end++) {
        sum += nums[end];                                //@ add
        if (sum == target) {                             //@ add
          count++;                                       //@ hit
        }
      }
    }
    return count;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countStretches(const vector<int>& nums, int target) {
  int n = nums.size();
  long long count = 0;                         //@ begin
  for (int start = 0; start < n; start++) {    //@ start
    int sum = 0;                               //@ start
    for (int end = start; end < n; end++) {
      sum += nums[end];                        //@ add
      if (sum == target) {                     //@ add
        count++;                               //@ hit
      }
    }
  }
  return count;                                //@ end
}
`,
      },
    },
    {
      id: 'totals-in-a-map',
      name: 'Count earlier totals in a map',
      time: 'O(n)', space: 'O(n)',
      cost: 'One lookup and one entry per number. If all running totals are different, the map holds n + 1 of them.',
      idea: [
        'Add up the numbers from the left and look at the running total. The sum of a stretch is the total at its end minus the total just before its start.',
        'Now stand at one end with the running total `total`. A stretch that ends here has the sum `target` exactly when the total before its start was `total - target`. So the question is only: how often has this total occurred already?',
        'A map from total to number of times knows that. It starts with the total 0, seen once, for the stretches that begin at the very first number.',
      ],
      right: 'For a fixed end, every earlier place with the total `total - target` is the start of one fitting stretch, and there are no others. The map holds all earlier totals with their counts, so each end adds exactly the number of stretches that end there. Together that is every stretch once.',
      use: 'The usual way, also with negative numbers. If all numbers are positive, a sliding window does it without a map.',
      views: { nums: { type: 'row', label: 'nums' }, totals: { type: 'row', label: 'running total after 0, 1, 2 … numbers' }, seen: { type: 'map', label: 'seen: total → how often' } },
      *steps({ nums, target }) {
        const seen = new Map([[0, 1]]), totals = [0]
        let total = 0, count = 0
        yield { at: 'begin', say: 'Before the first number the total is 0. That counts as seen once.', vars: { target, count, total }, nums: { cells: nums }, totals: { cells: totals, tone: { now: [0] } }, seen: { pairs: seen, tone: { now: [0] } } }
        for (let i = 0; i < nums.length; i++) {
          total += nums[i]
          const need = total - target, hits = seen.get(need) ?? 0, starts = range(0, totals.length).filter((p) => totals[p] === need)
          count += hits
          const where = starts.map((p) => (p === i ? `place ${i} alone` : `places ${p} to ${i}`))
          const list = where.length > 2 ? '' : `: ${where.join(' and ')}`
          totals.push(total)
          yield { at: 'look', say: hits ? `With the ${nums[i]} the total is ${total}. ${total} − ${target} = ${need} was seen ${hits === 1 ? 'once' : `${hits} times`}, so ${hits === 1 ? '1 stretch ends' : `${hits} stretches end`} here${list}.` : `With the ${nums[i]} the total is ${total}. A total of ${total} − ${target} = ${need} was not seen, so no fitting stretch ends here.`, vars: { target, count, total, need }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i), now: [i] }, span: starts.length ? { stretch: [starts.at(-1), i] } : {} }, totals: { cells: totals, tone: { good: starts, now: [i + 1] } }, seen: { pairs: seen, tone: hits ? { good: [need] } : {} } }
          seen.set(total, (seen.get(total) ?? 0) + 1)
          yield { at: 'store', say: seen.get(total) === 1 ? `Remember the total ${total} for the numbers to come.` : `The total ${total} was there before. Now it has been seen ${seen.get(total)} times.`, vars: { target, count, total }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i + 1) } }, totals: { cells: totals, tone: { now: [i + 1] } }, seen: { pairs: seen, tone: { now: [total] } } }
        }
        yield { at: 'end', say: `The list is through. ${count} ${count === 1 ? 'stretch has' : 'stretches have'} the sum ${target}.`, vars: { target, count }, nums: { cells: nums }, totals: { cells: totals }, seen: { pairs: seen } }
        return count
      },
      code: {
        python: `
def count_stretches(nums, target):
    seen = {0: 1}                              #@ begin
    total = count = 0                          #@ begin
    for number in nums:
        total += number                        #@ look
        count += seen.get(total - target, 0)   #@ look
        seen[total] = seen.get(total, 0) + 1   #@ store
    return count                               #@ end
`,
        js: `
function countStretches(nums, target) {
  const seen = new Map([[0, 1]]);               //@ begin
  let total = 0, count = 0;                     //@ begin
  for (const number of nums) {
    total += number;                            //@ look
    count += seen.get(total - target) ?? 0;     //@ look
    seen.set(total, (seen.get(total) ?? 0) + 1);   //@ store
  }
  return count;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countStretches(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();     //@ begin
    seen.put(0, 1);                                   //@ begin
    int total = 0;                                    //@ begin
    long count = 0;                                   //@ begin
    for (int number : nums) {
      total += number;                                //@ look
      count += seen.getOrDefault(total - target, 0);  //@ look
      seen.merge(total, 1, Integer::sum);             //@ store
    }
    return count;                                     //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long countStretches(const vector<int>& nums, int target) {
  unordered_map<int, int> seen{{0, 1}};         //@ begin
  int total = 0;                                //@ begin
  long long count = 0;                          //@ begin
  for (int number : nums) {
    total += number;                            //@ look
    auto before = seen.find(total - target);    //@ look
    if (before != seen.end()) count += before->second;   //@ look
    seen[total]++;                              //@ store
  }
  return count;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Slides a window, as if no number were negative',
      js: `
function countStretches(nums, target) {
  let left = 0, sum = 0, count = 0;
  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];
    while (sum > target && left <= right) sum -= nums[left++];
    if (sum === target && left <= right) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the stretches that begin at the first number',
      js: `
function countStretches(nums, target) {
  const seen = new Map();
  let total = 0, count = 0;
  for (const number of nums) {
    total += number;
    count += seen.get(total - target) ?? 0;
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Notes only that a total was seen, not how often',
      js: `
function countStretches(nums, target) {
  const seen = new Set([0]);
  let total = 0, count = 0;
  for (const number of nums) {
    total += number;
    if (seen.has(total - target)) count++;
    seen.add(total);
  }
  return count;
}
`,
    },
    {
      name: 'Stores the total before looking up',
      js: `
function countStretches(nums, target) {
  const seen = new Map([[0, 1]]);
  let total = 0, count = 0;
  for (const number of nums) {
    total += number;
    seen.set(total, (seen.get(total) ?? 0) + 1);
    count += seen.get(total - target) ?? 0;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reaching for a sliding window', text: 'A window gives up a start as soon as the sum is too large. With a negative number further on, the same start could still have worked.', wrong: 'Slides a window, as if no number were negative', shows: { nums: [5, 1, -2], target: 4 } },
    { title: 'Leaving out the total 0 at the start', text: 'A stretch that begins at the first number has nothing before it. Without the entry 0 → 1 these stretches are never counted.', wrong: 'Forgets the stretches that begin at the first number', shows: { nums: [1, 2], target: 3 } },
    { title: 'Keeping a set instead of counts', text: 'When a total has occurred twice, two stretches end at the same place. A set only knows yes and no and finds one of them.', wrong: 'Notes only that a total was seen, not how often', shows: { nums: [2, -2, 5], target: 5 } },
    { title: 'Storing before looking', text: 'With target 0 the total would find itself, as if there were a stretch without any number. Look first, then store.', wrong: 'Stores the total before looking up', shows: { nums: [4], target: 0 } },
  ],
  questions: [
    { q: 'Why does a sliding window not work here?', a: 'It rests on sums that only grow when the stretch grows. If all numbers are positive, that is true and the window is the better choice. With zeros or negative numbers it misses stretches.' },
    { q: 'How do I find the longest stretch with this sum?', a: 'Keep in the map the first place at which each total occurred, instead of how often. At every place, the stretch from there to here is the longest one that ends here.' },
    { q: 'How do I get the stretches themselves?', a: 'Store a list of places for each total. That can cost a lot of time and room, because there can be about n²/2 stretches that all have to be written out.' },
    { q: 'What changes if the sum has to be divisible by a number?', a: 'Two totals with the same remainder have a difference that is divisible. So count the remainders of the totals and look up the same remainder each time.' },
  ],
  related: ['sum-of-a-range-many-questions', 'pair-with-given-sum', 'largest-sum-of-a-stretch'],
}
