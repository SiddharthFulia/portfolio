const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const named = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const days = (from, to) => (from === to ? `day ${from} alone` : `days ${from} to ${to}`)
const less = (x) => (x < 0 ? `(${x})` : x)

export default {
  rank: 100,
  title: 'Count the stretches with a given sum',
  known: ['prefix sums with a hash map'],
  also: ['subarray sum equals k', 'count subarrays with sum k', 'number of contiguous subarrays with a given sum'],
  level: 'medium',
  sections: ['hashing'],
  tags: ['prefix sums', 'hash map', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'Count how many runs of neighbouring numbers add up to exactly the number you are looking for.',

  task: [
    'A club has an account. `nums[i]` says how many euros it rose on day `i`, or fell if the number is negative. A stretch is one or more days in a row, so numbers of the list that stand next to each other.',
    'Return how many stretches have the sum `target`: the account changed by exactly that many euros in them. Two stretches are different when they begin or end at different places, also if they hold the same numbers. They may overlap.',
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
    { is: 'Each number between -1,000 and 1,000', so: 'With negative numbers a longer stretch can have a smaller sum. So moving the start on when the sum gets too large, a sliding window, does not work.' },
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
      yield draw(`Six days of an account, and a target, here ${target}. A stretch is one or more days in a row.`)
      yield draw('2 − 1 + 3 = 4. That is the first stretch that counts.', { good: [0, 1, 2] }, [0, 2])
      yield draw('3 + 1 = 4 counts too. It may share the 3 with the first one.', { good: [2, 3] }, [2, 3])
      yield draw('3 + 1 − 4 + 4 = 4 is a third one, although it contains the second.', { good: [2, 3, 4, 5] }, [2, 5])
      yield draw('The last 4 alone is the fourth.', { good: [5] }, [5, 5])
      yield draw('−1, 1 and 4 also make 4, but there are gaps between them. That is no stretch, so it does not count.', { bad: [1, 3, 5] })
      yield draw('Asked for is only how many there are: 4.')
    },
  },
  hidden: [
    { name: 'Empty list', in: { nums: [], target: 0 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One number that fits', in: { nums: [5], target: 5 }, breaks: 'Code that forgets the stretches that begin at the first number.', catches: ['Forgets the stretches that begin at the first number'] },
    { name: 'One number that does not', in: { nums: [5], target: 0 }, breaks: 'Code that stores the total before looking up.', catches: ['Stores the total before looking up'] },
    { name: 'Sum 0 without a zero', in: { nums: [3, -3, 3, -3], target: 0 }, breaks: 'Code that notes only that a total was seen, not how often.', catches: ['Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number', 'Notes only that a total was seen, not how often', 'Stores the total before looking up'] },
    { name: 'The whole list', in: { nums: [1, 2, 3, 4], target: 10 }, breaks: 'Code that forgets the stretches that begin at the first number.', catches: ['Forgets the stretches that begin at the first number'] },
    { name: 'Target below zero', in: { nums: [-2, -1, 1, -3], target: -3 }, breaks: 'Code that slides a window, as if no number were negative.', catches: ['Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number', 'Notes only that a total was seen, not how often'] },
    { name: 'The same stretch many times', in: { nums: [1, 1, 1, 1, 1], target: 2 }, breaks: 'Code that forgets the stretches that begin at the first number.', catches: ['Forgets the stretches that begin at the first number'] },
    { name: 'Largest numbers', in: { nums: [1000, -1000, 1000], target: 1000 }, breaks: 'Code that notes only that a total was seen, not how often.', catches: ['Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number', 'Notes only that a total was seen, not how often'] },
    { name: 'The smallest sum there can be', in: { nums: Array(1000).fill(-1000), target: -1000000 }, breaks: 'A search that stops as soon as the sum falls below the goal or below 0. Here only the whole list fits.', catches: ['Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number'] },
    { name: 'The largest sum there can be', in: { nums: [0, ...Array(1000).fill(1000)], target: 1000000 }, breaks: 'Code that ends at the first find. The 0 at the front makes a second stretch.', catches: ['Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number', 'Notes only that a total was seen, not how often'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every start and every end” runs out of time here.', catches: ['every-start', 'Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number', 'Notes only that a total was seen, not how often', 'Stores the total before looking up'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every start and every end” runs out of time here in some languages.', catches: ['every-start: js, python, cpp', 'Slides a window, as if no number were negative', 'Forgets the stretches that begin at the first number', 'Notes only that a total was seen, not how often', 'Stores the total before looking up'], near: ['every-start: java'] },
  ],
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
      views: { nums: { type: 'row', label: 'nums' }, sums: { type: 'row', label: 'sum from the start day up to here', index: false } },
      *steps({ nums, target }) {
        const n = nums.length, none = nums.map(() => '')
        let count = 0
        yield { at: 'begin', say: 'No stretch is counted yet.', vars: { target, count }, nums: { cells: nums }, sums: { cells: none } }
        for (let start = 0; start < n; start++) {
          const sums = [...none]
          let sum = 0
          // The first start goes day by day, a long rest and all later starts take one step each
          const alone = start ? start : n < 5 ? n : 3
          for (let end = start; end < alone; end++) {
            sums[end] = sum += nums[end]
            const hit = sum === target
            if (hit) count++
            const what = end === start ? `Start on day ${start} with ${nums[start]}` : `Add ${nums[end]}, the sum is ${sum}`
            yield { at: end === start ? ['start', 'add', ...(hit ? ['hit'] : [])] : hit ? ['add', 'hit'] : 'add', say: `${what}. ${hit ? `That is the target, stretch number ${count}.` : `Not ${target}.`}`, vars: { target, count, sum }, nums: { cells: nums, at: { start, end }, tone: hit ? { good: range(start, end + 1) } : { now: [end] } }, sums: { cells: [...sums], tone: hit ? { good: [end] } : { now: [end] } } }
          }
          if (alone === n) continue
          for (let end = alone; end < n; end++) sums[end] = sum += nums[end]
          const rest = range(alone, n), hits = rest.filter((end) => sums[end] === target), last = hits.at(-1)
          count += hits.length
          const found = !hits.length ? `No ${target} among them.` : hits.length < 2 ? `There is the ${target}, stretch number ${count}.` : `The ${target} comes up ${hits.length} times, so ${count} stretches by now.`
          yield { at: [...(start ? ['start'] : []), 'add', ...(hits.length ? ['hit'] : [])], say: `${start ? `Start on day ${start}. The sums are` : 'Go on to the last day:'} ${named(rest.map((end) => sums[end]))}. ${found}`.replace('sums are', rest.length > 1 ? 'sums are' : 'only sum is'), vars: { target, count, sum }, nums: { cells: nums, at: { start, end: n - 1 }, tone: { gone: range(0, start), ...(hits.length ? { good: range(start, last + 1) } : { now: rest }) } }, sums: { cells: sums, tone: { now: rest.filter((end) => sums[end] !== target), good: hits } } }
        }
        const many = (n * (n + 1)) / 2
        yield { at: 'end', say: n ? `${count} ${count === 1 ? 'stretch has' : 'stretches have'} the sum ${target}. That took ${many} ${many > 1 ? 'sums' : 'sum'} for ${n} ${n > 1 ? 'days' : 'day'}. For 100,000 days it would be 5 billion.` : 'There is no day, so there is no stretch.', vars: { target, count }, nums: { cells: nums }, sums: { cells: none } }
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
      views: { nums: { type: 'row', label: 'nums' }, totals: { type: 'row', label: 'running total after 0, 1, 2 … days' }, seen: { type: 'map', label: 'seen: total → how often' } },
      *steps({ nums, target }) {
        const seen = new Map([[0, 1]]), totals = [0]
        let total = 0, count = 0, fromFront = false
        const when = (p) => (p ? `after day ${p - 1}` : 'at the very start')
        // Two bands from the first day on: what lies under both of them falls away
        const bands = (from, to) => ({ cells: nums, span: { after: [0, to, 'now'], ...(from && { before: [0, from - 1, 'kept'] }) }, tone: { gone: range(0, from), good: range(from, to + 1) } })
        const after = [0]
        for (const x of nums) after.push(after.at(-1) + x)
        const end = range(0, nums.length).find((i) => after.slice(1, i + 1).includes(after[i + 1] - target))
        if (end !== undefined) {
          const all = after[end + 1], from = after.indexOf(all - target, 1)
          yield { at: [], say: `Take one stretch that counts, ${days(from, end)}. Let the account begin at 0. After day ${end} it is at ${all}, the sum of the first ${end + 1} days.`, vars: { target }, nums: { cells: nums, span: { after: [0, end, 'now'] }, tone: { pair: range(0, end + 1) } }, totals: { cells: [] }, seen: { pairs: [] } }
          yield { at: [], say: `Before day ${from} it was at ${all - target}. ${from > 1 ? `Days 0 ${from > 2 ? 'to' : 'and'} ${from - 1} are` : 'Day 0 is'} in both totals and ${from > 1 ? 'fall' : 'falls'} away. What is left is the stretch: ${all} − ${less(all - target)} = ${target}.`, vars: { target }, nums: bands(from, end) }
          yield { at: [], say: `Now turn it round. Stand on day ${end} with ${all} and ask: how often was the account at ${all} − ${less(target)} = ${all - target} before? Each time gives one stretch.`, vars: { target }, nums: bands(from, end) }
        }
        yield { at: 'begin', say: `${end === undefined ? 'Note' : 'So note'} every total and how often it was there. Before the first day count 0, seen once. What was in the account then does not matter, only differences count.`, vars: { target, count, total }, nums: { cells: nums }, totals: { cells: totals, tone: { now: [0] } }, seen: { pairs: seen, tone: { now: [0] } } }
        for (let i = 0; i < nums.length; i++) {
          total += nums[i]
          const need = total - target, hits = seen.get(need) ?? 0, starts = range(0, totals.length).filter((p) => totals[p] === need)
          count += hits
          totals.push(total)
          const told = `Day ${i}: the account is at ${total}. Was it at ${total} − ${less(target)} = ${need} before?`
          const row = { cells: totals, tone: { good: starts, now: [i + 1] } }
          if (!hits) {
            const old = seen.get(total) ?? 0
            seen.set(total, old + 1)
            yield { at: ['look', 'store'], say: `${told} No, so no stretch ends here. ${old ? `The ${total} is there for the ${['', 'second', 'third'][old] ?? `${old + 1}th`} time.` : `Note the ${total}.`}`, vars: { target, count, total, need }, nums: { cells: nums, tone: { kept: range(0, i), now: [i] } }, totals: row, seen: { pairs: seen, tone: { now: [total] } } }
            continue
          }
          const front = starts[0] === 0 && !fromFront
          if (front) fromFront = true
          const yes = front ? `Yes, ${hits > 1 ? `${hits} times, the first` : ''} at the very start. Only because that 0 was noted, ${days(0, i)} ${i ? 'are' : 'is'} found.`.replace('  ', ' ') : hits > 2 ? `Yes, ${hits} times, so ${hits} stretches end here.` : hits > 1 ? `Yes, twice, ${when(starts[0])} and ${when(starts[1])}. The first time gives ${days(starts[0], i)}.` : `Yes, ${when(starts[0])}. What came later is a stretch: ${days(starts[0], i)}.`
          yield { at: 'look', say: `${told} ${yes}`, vars: { target, count, total, need }, nums: bands(starts[0], i), totals: row, seen: { pairs: seen, tone: { good: [need] } } }
          if (hits === 2) yield { at: 'look', say: `The second time, ${when(starts[1])}, gives ${days(starts[1], i)}. So the map has to say how often, not only whether.`, vars: { target, count, total, need }, nums: bands(starts[1], i) }
          seen.set(total, (seen.get(total) ?? 0) + 1)
          yield { at: 'store', say: seen.get(total) === 1 ? `Note the ${total} for the days to come.` : `The total ${total} was there before. Now it has been seen ${seen.get(total)} times.`, vars: { target, count, total }, nums: { cells: nums, tone: { kept: range(0, i + 1) } }, totals: { cells: totals, tone: { now: [i + 1] } }, seen: { pairs: seen, tone: { now: [total] } } }
        }
        yield { at: 'end', say: `${count} ${count === 1 ? 'stretch has' : 'stretches have'} the sum ${target}.${nums.length ? ' One look into the map per day was enough.' : ''}`, vars: { target, count }, nums: { cells: nums }, totals: { cells: totals }, seen: { pairs: seen } }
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
