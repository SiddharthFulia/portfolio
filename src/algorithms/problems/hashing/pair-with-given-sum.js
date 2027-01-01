const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// 8, 11, 18 and 80 begin with a vowel when they are spoken
const a = (x) => `${/^(8|1[18]$|1[18]\d{3}$)/.test(x) ? 'an' : 'a'} ${x}`
const less = (a, b) => `${a} − ${b < 0 ? `(${b})` : b}`
const plus = (a, b) => `${a} + ${b < 0 ? `(${b})` : b}`

export default {
  rank: 1,
  title: 'Pair with a given sum',
  also: ['two sum', '2-sum', 'pair sum'],
  level: 'easy',
  tags: ['hash map', 'two pointers', 'sorting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find two numbers in a list that add up to a target, and say where they stand.',

  task: [
    'You walk past a row of market stalls. Each one has a single thing with its price, and you want to spend a voucher to the last cent on exactly two things. The prices are a list of whole numbers `nums`, the voucher is the number `target`. Find two different places in the list whose numbers add up to exactly `target`. Numbers below 0 can occur too, like a refund at one of the stalls, and they are added in the same way.',
    'Return the two places, counted from 0, in any order. If there are several such pairs, any of them is fine. If there is none, return an empty list.',
  ],
  call: {
    name: 'findPair',
    takes: {
      nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 2, upTo: 100000, most: 10 },
      target: { type: 'int', label: 'Target', min: -1000000, max: 1000000 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [12, 5, 9, 21, 3, 16], target: 25 }, out: [2, 5], why: 'The numbers at places 2 and 5 are 9 and 16, and 9 + 16 = 25.' },
    { in: { nums: [6, 4, 6], target: 12 }, out: [0, 2], why: 'The same number may be used twice when it stands in two places. One 6 alone may not be counted twice.' },
    { in: { nums: [2, 8, 15], target: 11 }, out: [], why: 'The three possible sums are 10, 17 and 23. None of them is 11.' },
  ],
  limits: [
    { is: '2 to 100,000 numbers', so: 'Comparing every pair would be about 5 billion steps. That is too slow.' },
    { is: 'Each number and the target between -1,000,000 and 1,000,000', so: 'The sum of two of them fits into a 32-bit number.' },
  ],
  hints: [
    'Stand on one number. Which other number would you need, exactly?',
    'So the question is not “which pair fits” but “was this one number already there”. What answers that without searching?',
    'Keep a map from each number you have passed to its place. Look before you write the current number down.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums, target }) {
      yield { say: `Six stalls, each with one price. You have a voucher for ${target} and want to use it up with two things.`, vars: { target }, nums: { cells: nums } }
      yield { say: `12 and 21 make 33. That is more than the voucher, so these two do not fit.`, nums: { cells: nums, tone: { bad: [0, 3] } } }
      yield { say: 'The two must stand at different places. There is only one 12, so you cannot buy it twice.', nums: { cells: nums, tone: { bad: [0] } } }
      yield { say: `9 and 16 make ${target}. That is the pair.`, nums: { cells: nums, tone: { good: [2, 5] } } }
      yield { say: 'Asked for are their places, not the numbers: 2 and 5. If no pair fits, the answer is an empty list.', nums: { cells: nums, at: { first: 2, second: 5 }, tone: { good: [2, 5] } } }
    },
  },
  cases: [
    { name: 'Two numbers', in: { nums: [4, 7], target: 11 } },
    { name: 'The same number twice', in: { nums: [7, 3, 7], target: 14 } },
    { name: 'Half of the target, once', in: { nums: [7, 1, 2], target: 14 } },
    { name: 'Negative numbers', in: { nums: [-999999, 3, 5, -1], target: -1000000 } },
    { name: 'Largest values', in: { nums: [1000000, 5, -1000000, 999999], target: 0 } },
    { name: 'Largest target', in: { nums: [1, 999999, 2], target: 1000000 } },
  ],
  large: [1000, 100000],
  same: (got, want, { nums, target }) => (want.length ? got.length === 2 && got[0] !== got[1] && nums[got[0]] + nums[got[1]] === target : got.length === 0),
  random(r, n = r.int(2, 10)) {
    const far = Math.min(1000000, Math.max(30, 4 * n)), nums = r.ints(n, -far, far)
    return { nums, target: r.chance(0.6) ? nums[0] + nums[n - 1] : r.chance(0.5) ? 2 * r.pick(nums) : r.int(-40, 60) }
  },
  worst: (n) => ({ nums: range(0, n), target: -1 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each number meets every number after it, n · (n − 1) / 2 pairs in all. Nothing is stored.',
      idea: ['Take the first number and add each later one to it. Then do the same with the second number, and so on, until a sum fits.'],
      right: 'Every pair of places is looked at exactly once, with the smaller place first. If a pair with the right sum exists, the loops must come to it.',
      use: 'Fine for a few hundred numbers, and as the slow but certain check for a faster version.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length
        let sums = 0
        yield { at: 'first', say: `Hold the ${nums[0]} and add each later number to it.`, vars: { target, i: 0 }, nums: { cells: nums, at: { i: 0 }, tone: { now: [0] } } }
        for (let i = 0; i < n; i++) {
          const later = range(i + 1, n), hit = later.find((j) => nums[i] + nums[j] === target), missed = later.filter((j) => hit === undefined || j < hit)
          // The first two sums one by one, then all others of the same number in one step
          for (const j of i ? [] : missed.slice(0, 2)) yield { at: 'second', say: `${plus(nums[i], nums[j])} = ${nums[i] + nums[j]}, but ${target} is wanted.`, vars: { target, i, j, sum: nums[i] + nums[j] }, nums: { cells: nums, at: { i, j }, tone: { now: [i], pair: [j] } } }
          const rest = i ? missed : missed.slice(2), them = rest.length > 5 ? `the ${rest.length} numbers after it` : spoken(rest.map((j) => nums[j]))
          if (rest.length) yield { at: i ? ['first', 'second'] : 'second', say: `${i ? `The ${nums[i - 1]} has met everybody. Now the ${nums[i]} with` : 'The same with'} ${them}: ${rest.length > 5 ? `no sum is ${target}` : `${rest.length > 1 ? 'the sums are' : 'the sum is'} ${spoken(rest.map((j) => nums[i] + nums[j]))}`}.`, vars: { target, i }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), now: [i], pair: rest } } }
          sums += missed.length
          if (hit === undefined) continue
          sums++
          yield { at: 'second', say: `${plus(nums[i], nums[hit])} = ${target}. That is the pair.`, vars: { target, i, j: hit, sum: target }, nums: { cells: nums, at: { i, j: hit }, tone: { gone: range(0, i), now: [i], pair: [hit] } } }
          yield { at: 'found', say: `The answer is ${i} and ${hit}. It took ${sums === 1 ? '1 sum' : `${sums} sums`} for ${n} numbers. For 100,000 it can be 5 billion, because every number meets every other one.`, vars: { target, i, j: hit, sum: target }, nums: { cells: nums, at: { i, j: hit }, tone: { gone: range(0, i), good: [i, hit] } } }
          return [i, hit]
        }
        yield { at: 'none', say: `${sums === 1 ? 'The only pair does not give' : `All ${sums} pairs are tried and none gives`} ${target}. The answer is an empty list.`, vars: { target }, nums: { cells: nums, tone: { gone: range(0, n) } } }
        return []
      },
      code: {
        python: `
def find_pair(nums, target):
    for i in range(len(nums)):              #@ first
        for j in range(i + 1, len(nums)):   #@ second
            if nums[i] + nums[j] == target: #@ second
                return [i, j]               #@ found
    return []                               #@ none
`,
        js: `
function findPair(nums, target) {
  for (let i = 0; i < nums.length; i++) {          //@ first
    for (let j = i + 1; j < nums.length; j++) {    //@ second
      if (nums[i] + nums[j] === target) {          //@ second
        return [i, j];                             //@ found
      }
    }
  }
  return [];                                       //@ none
}
`,
        java: `
class Solution {
  static int[] findPair(int[] nums, int target) {
    for (int i = 0; i < nums.length; i++) {          //@ first
      for (int j = i + 1; j < nums.length; j++) {    //@ second
        if (nums[i] + nums[j] == target) {           //@ second
          return new int[]{i, j};                    //@ found
        }
      }
    }
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> findPair(const vector<int>& nums, int target) {
  int n = nums.size();
  for (int i = 0; i < n; i++) {             //@ first
    for (int j = i + 1; j < n; j++) {       //@ second
      if (nums[i] + nums[j] == target) {    //@ second
        return {i, j};                      //@ found
      }
    }
  }
  return {};                                //@ none
}
`,
      },
    },
    {
      id: 'remember',
      name: 'Remember what was seen',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk with one lookup per number: 100,000 lookups instead of 5 billion sums. In the worst case every number ends up in the map.',
      idea: [
        'Walk through the list once. For each number you know at once which partner it needs: `target` minus the number. So the only question is whether that partner has already gone by. If it comes later, that is no problem: then it needs this number and finds it.',
        'A hash map from number to place answers this in one step. If the partner is missing, put the number itself into the map and go on.',
      ],
      right: 'Take any pair that fits, and look at the moment the walk reaches the later of its two numbers. The earlier one was put into the map before, so the lookup finds it, or an equal number that does as well. A number is stored only after its own lookup, so it can never be its own partner.',
      use: 'The usual choice when the list is not sorted and there is room for a map.',
      views: { nums: { type: 'row', label: 'nums' }, needs: { type: 'row', label: 'the partner each one needs', index: false }, seen: { type: 'map', label: 'seen: number → place' } },
      *steps({ nums, target }) {
        const seen = new Map(), needs = nums.map(() => '')
        const draw = (at, say, i, here = {}, look = {}, book = {}) => ({ at, say, vars: i === null ? { target } : { target, i, need: target - nums[i] }, nums: { cells: nums, at: i === null ? {} : { i }, tone: here }, needs: { cells: [...needs], tone: look }, seen: { pairs: seen, tone: book } })
        yield draw('start', 'Take a notebook along, still empty. It is a hash map: ask it for a number, and it names the place in one step, however full it is.', null)
        for (const [i, x] of nums.entries()) {
          const need = target - x, place = seen.get(need), past = range(0, i), sum = `${x} needs ${less(target, x)} = ${need}`
          needs[i] = need
          if (place !== undefined) {
            yield draw('need', `${sum}. Did ${a(need)} go by? This time the notebook says yes: at place ${place}.`, i, { now: [i], kept: past }, { now: [i] }, { now: [need] })
            yield draw('found', `Look at place ${place}: the ${need} needs ${a(x)}, and here it is. The answer is ${place} and ${i}. That took ${i + 1} looks into the notebook, one for each number, and no searching.`, i, { good: [place, i] }, { good: [place, i] }, { good: [need] })
            return [place, i]
          }
          if (i === 0 || need === x) {
            yield draw('need', need === x ? `${sum}, so a second ${x}. ${i ? 'None has gone by' : 'The notebook is empty'}. This ${x} is not in it yet, and that is right: it must not be its own partner.` : `${sum}. This one number and no other. So do not add up pairs, ask only: did ${a(need)} go by? The notebook is empty, so no.`, i, { now: [i], kept: past }, { now: [i] })
            seen.set(x, i)
            yield draw('store', `Now write down that ${x} stands at place ${i}. ${need === x ? 'Always look first and write afterwards.' : 'Always look first and write afterwards. Otherwise, with the target 12, a single 6 would find itself.'}`, i, { kept: past.concat(i) }, {}, { kept: [x] })
            continue
          }
          seen.set(x, i)
          yield draw(['need', 'store'], i === 1 ? `${sum}. None went by, so write down the ${x}. Could ${a(need)} still come? Then it needs ${a(x)} and finds this one. So looking back is enough.` : `${sum}. None went by, so write down the ${x}.`, i, { now: [i], kept: past }, { now: [i] }, { kept: [x] })
        }
        yield draw('none', `Everybody was asked, and nobody found a partner in the notebook. So no pair adds up to ${target}, and the answer is an empty list.`, null, { gone: range(0, nums.length) })
        return []
      },
      code: {
        python: `
def find_pair(nums, target):
    seen = {}                        #@ start
    for i, number in enumerate(nums):
        need = target - number       #@ need
        if need in seen:             #@ need
            return [seen[need], i]   #@ found
        seen[number] = i             #@ store
    return []                        #@ none
`,
        js: `
function findPair(nums, target) {
  const seen = new Map();               //@ start
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];      //@ need
    if (seen.has(need)) {               //@ need
      return [seen.get(need), i];       //@ found
    }
    seen.set(nums[i], i);               //@ store
  }
  return [];                            //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] findPair(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();   //@ start
    for (int i = 0; i < nums.length; i++) {
      int need = target - nums[i];                  //@ need
      if (seen.containsKey(need)) {                 //@ need
        return new int[]{seen.get(need), i};        //@ found
      }
      seen.put(nums[i], i);                         //@ store
    }
    return new int[0];                              //@ none
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> findPair(const vector<int>& nums, int target) {
  unordered_map<int, int> seen;                 //@ start
  for (int i = 0; i < (int)nums.size(); i++) {
    int need = target - nums[i];                //@ need
    auto partner = seen.find(need);             //@ need
    if (partner != seen.end()) {                //@ need
      return {partner->second, i};              //@ found
    }
    seen[nums[i]] = i;                          //@ store
  }
  return {};                                    //@ none
}
`,
      },
    },
    {
      id: 'from-both-ends',
      name: 'Sort, then close in from both ends',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes the most time, the walk after it only n steps. The places have to be kept next to the numbers.',
      idea: [
        'Sort the numbers, but keep the old place with each of them. The code sorts only the places: `order` holds them in the order of their numbers. Put one finger, `lo`, on the smallest number and one, `hi`, on the largest. So `nums[order[lo]]` is the number under the left finger.',
        'If the sum is too small, only a larger left number can help, so the left finger moves up. If it is too large, the right finger moves down.',
      ],
      right: 'Suppose the sum is too small. The left number is already paired with the largest one still in play, so with any other partner the sum would be smaller still. This left number can be dropped without losing an answer. The same goes for the right number when the sum is too large.',
      use: 'Good when the list is sorted already: then it needs no extra memory at all.',
      views: { sorted: { type: 'row', label: 'numbers in order' }, places: { type: 'row', label: 'where they stood', index: false } },
      *steps({ nums, target }) {
        const order = nums.map((_, i) => i).sort((a, b) => nums[a] - nums[b])
        const sorted = order.map((i) => nums[i]), places = { cells: order }
        const out = (lo, hi) => order.map((_, i) => i).filter((i) => i < lo || i > hi)
        yield { at: 'sort', say: 'Put the numbers in order and keep the old place of each. Then begin with the smallest and the largest.', vars: { target }, sorted: { cells: sorted }, places }
        let lo = 0, hi = nums.length - 1
        const told = new Set(), once = (key) => !told.has(key) && told.add(key)
        while (lo < hi) {
          const sum = sorted[lo] + sorted[hi], both = plus(sorted[lo], sorted[hi]), vars = { target, lo, hi, sum }
          const look = (tone) => ({ sorted: { cells: sorted, at: { lo, hi }, tone: { gone: out(lo, hi), ...tone } }, places })
          if (sum === target) {
            yield { at: 'found', say: `${both} = ${target}. In the list they stood at ${order[lo]} and ${order[hi]}.`, vars, ...look({ good: [lo, hi] }), places: { cells: order, tone: { good: [lo, hi] } } }
            return [order[lo], order[hi]]
          }
          yield sum < target
            ? { at: 'small', say: `${both} = ${sum} is too small. ${once('small') ? `${sorted[hi]} is the largest partner ${hi === nums.length - 1 ? 'there is' : 'that is left'}, so ${sorted[lo]} cannot reach ${target} with anyone. The left end moves up.` : `So ${sorted[lo]} drops out, and the left end moves up.`}`, vars, ...look({ bad: [lo], now: [hi] }) }
            : { at: 'large', say: `${both} = ${sum} is too large. ${once('large') ? `${sorted[lo]} is the smallest partner ${lo ? 'that is left' : 'there is'}, so ${sorted[hi]} is too much for everyone. The right end moves down.` : `So ${sorted[hi]} drops out, and the right end moves down.`}`, vars, ...look({ now: [lo], bad: [hi] }) }
          if (sum < target) lo++
          else hi--
        }
        yield { at: 'none', say: `The two ends have met. No pair adds up to ${target}.`, vars: { target, lo, hi }, sorted: { cells: sorted, tone: { gone: range(0, nums.length) } }, places }
        return []
      },
      code: {
        python: `
def find_pair(nums, target):
    order = sorted(range(len(nums)), key=lambda i: nums[i])  #@ sort
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        total = nums[order[lo]] + nums[order[hi]]
        if total == target:
            return [order[lo], order[hi]]                    #@ found
        if total < target:
            lo += 1                                          #@ small
        else:
            hi -= 1                                          #@ large
    return []                                                #@ none
`,
        js: `
function findPair(nums, target) {
  const order = nums.map((_, i) => i).sort((a, b) => nums[a] - nums[b]);  //@ sort
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const sum = nums[order[lo]] + nums[order[hi]];
    if (sum === target) return [order[lo], order[hi]];                    //@ found
    if (sum < target) lo++;                                               //@ small
    else hi--;                                                            //@ large
  }
  return [];                                                              //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] findPair(int[] nums, int target) {
    Integer[] order = new Integer[nums.length];
    for (int i = 0; i < nums.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> Integer.compare(nums[a], nums[b]));      //@ sort
    int lo = 0, hi = nums.length - 1;
    while (lo < hi) {
      int sum = nums[order[lo]] + nums[order[hi]];
      if (sum == target) return new int[]{order[lo], order[hi]};          //@ found
      if (sum < target) lo++;                                             //@ small
      else hi--;                                                          //@ large
    }
    return new int[0];                                                    //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> findPair(const vector<int>& nums, int target) {
  vector<int> order(nums.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(),
       [&](int a, int b) { return nums[a] < nums[b]; });    //@ sort
  int lo = 0, hi = (int)nums.size() - 1;
  while (lo < hi) {
    int sum = nums[order[lo]] + nums[order[hi]];
    if (sum == target) return {order[lo], order[hi]};       //@ found
    if (sum < target) lo++;                                 //@ small
    else hi--;                                              //@ large
  }
  return {};                                                //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Pairs a number with itself',
      js: `
function findPair(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    seen.set(nums[i], i);
    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
  }
  return [];
}
`,
    },
    {
      name: 'Takes place 0 for “not there”',
      js: `
function findPair(nums, target) {
  const seen = {};
  for (let i = 0; i < nums.length; i++) {
    if (seen[target - nums[i]]) return [seen[target - nums[i]], i];
    seen[nums[i]] = i;
  }
  return [];
}
`,
    },
    {
      name: 'Returns the places after sorting',
      js: `
function findPair(nums, target) {
  nums.sort((a, b) => a - b);
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) left++; else right--;
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Pairing a number with itself', text: 'With target 12 and a single 6, storing the 6 before looking for its partner finds the 6 itself. Look first, store afterwards.', wrong: 'Pairs a number with itself', shows: { nums: [6, 1, 4], target: 12 } },
    { title: 'Returning the numbers', text: 'The places are asked for. After sorting they have changed, so the old places must be carried along.', wrong: 'Returns the places after sorting', shows: { nums: [9, 1, 4], target: 10 } },
    { title: 'Losing a repeated number', text: 'When a number comes twice, the map keeps only its last place. That does no harm here. If the two equal ones are the pair, they are found before the first place is overwritten. If not, the last place is as good as the first, because any pair may be returned.' },
  ],
  questions: [
    { q: 'Which way is the fastest?', a: 'The hash map, with one walk through the list. For a short list or a sorted one the two ends are just as quick and need no map.' },
    { q: 'What if I need all pairs, not one?', a: 'Keep walking after a hit instead of returning, and store a list of places per number. If the same numbers should not appear twice, sort first, use the two ends, and after each hit step over the equal neighbours on both sides.' },
    { q: 'Does it work with negative numbers?', a: 'Yes, all three ways do. None of them assumes that a sum grows when a number is added.' },
    { q: 'Can the same idea find three numbers?', a: 'Yes. Hold one number and look among the later ones for a pair that adds up to the rest. With sorting and two ends that takes O(n²) in all.' },
  ],
  related: ['longest-stretch-without-repeats', 'merge-overlapping-intervals'],
}
