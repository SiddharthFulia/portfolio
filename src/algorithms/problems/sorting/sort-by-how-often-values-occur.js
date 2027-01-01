const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const times = (n) => ['', 'once', 'twice', 'three times', 'four times', 'five times'][n] ?? `${n} times`
const countsOf = (nums) => { const counts = new Map(); for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1); return counts }
const placesOf = (nums, x) => nums.flatMap((y, i) => (y === x ? [i] : []))

export default {
  rank: 226,
  title: 'Sort by how often values occur',
  also: ['frequency sort', 'sort array by decreasing frequency', 'sort by count, then by value'],
  level: 'medium',
  sections: ['hashing'],
  tags: ['sorting', 'hash map', 'counting'],
  topics: ['sorting', 'hash-tables'],
  about: 'Rewrite a list so that frequent values stand in front. Where two are equally frequent, the smaller one goes first.',

  task: [
    'An ice cream stand writes down the number of the flavour for each scoop it sells. In the evening the list `nums` is to be written anew: the flavour that sold best comes first, with all its scoops one behind the other, then the second best, and so on.',
    'If two flavours sold equally well, the one with the smaller number goes first. Return the whole list in this order. It is as long as before.',
  ],
  call: {
    name: 'byPopularity',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [4, 7, 4, 9, 2, 7, 4, 2, 5] }, out: [4, 4, 4, 2, 2, 7, 7, 5, 9], why: '4 occurs three times. 2 and 7 occur twice each, so the smaller 2 goes first. 5 and 9 are there once.' },
    { in: { nums: [10, 9, 10, 9, 11] }, out: [9, 9, 10, 10, 11], why: '9 and 10 are equally frequent, and 9 is the smaller number. 11 comes last, because it occurs only once.' },
    { in: { nums: [3, -6, 3, 3] }, out: [3, 3, 3, -6], why: 'How often a value occurs counts first. That -6 is smaller does not help it.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Counting every number with a walk of its own takes 10 billion comparisons. Each value should be counted once only.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'A map from value to count takes any number, also a negative one.' },
  ],
  hints: [
    'Sorting needs an answer to one question: which of two numbers goes first? What do you have to know about both of them to say so?',
    'The counts do not change while you sort. So work them all out before, in one walk through the list.',
    'If the counts differ, they decide. If they are equal, the values decide. Can you say both in one comparison?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, cells = nums) => ({ say, vars: {}, nums: { cells, tone } })
      yield draw('Nine scoops were sold. Each number is a flavour.')
      yield draw('4 was sold three times, more than any other. All three go to the very front.', { good: [0, 2, 6] })
      yield draw('9 is the largest number, but it was sold only once. Being large does not count.', { bad: [3] })
      yield draw('2 and 7 were sold twice each. Then the smaller number goes first: both 2, then both 7.', { now: [4, 7], pair: [1, 5] })
      yield draw('Mixing them is wrong: 2, 7, 2, 7. The scoops of a flavour stay together.', { bad: [3, 4, 5, 6] }, [4, 4, 4, 2, 7, 2, 7, 5, 9])
      yield draw('Asked for is the whole list in its new order. Again it has nine numbers.', { good: range(0, 9) }, [4, 4, 4, 2, 2, 7, 7, 5, 9])
    },
  },
  cases: [
    { name: 'Nothing sold', in: { nums: [] } },
    { name: 'One scoop', in: { nums: [8] } },
    { name: 'Only one flavour', in: { nums: [6, 6, 6, 6] } },
    { name: 'Each value once, falling', in: { nums: [30, 20, 10, 3, 2, 1] } },
    { name: 'The rarest value is the smallest', in: { nums: [5, 1, 5, 8, 8, 5] } },
    { name: 'All equally often, taking turns', in: { nums: [7, 2, 7, 2, 7, 2] } },
    { name: 'Numbers of one, two and three digits', in: { nums: [100, 9, 10, 100, 10, 9] } },
    { name: 'Smallest and largest numbers', in: { nums: [1000000, -1000000, 0, -1000000, 1000000] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n === undefined) { const top = r.pick([3, 5, 12]); return { nums: r.ints(r.int(0, 10), r.chance(0.7) ? 0 : -top, top) } }
    const top = Math.max(3, Math.round(n / 4))
    return { nums: r.ints(n, -top, top) }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => (i * 7919) % 1000003 - 500000) }),

  approaches: [
    {
      id: 'count-each-anew',
      name: 'Count every number with a walk of its own',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n walks through a list of n numbers. For 100,000 numbers that is 10 billion comparisons, while the sorting after it takes about 1.7 million.',
      idea: [
        'Take each number of the list in turn, walk through the whole list and count how often it is there. Note the count next to the number.',
        'Then sort the pairs of number and count: the higher count first, and with equal counts the smaller number first. In the end leave the counts out.',
      ],
      right: 'Each number carries its exact count, so the comparison puts more frequent values first. Copies of a value have the same count and the same value. Every other value is either before all of them or behind all of them, so the copies end up side by side.',
      use: 'For a list of a few hundred numbers, or when you cannot keep a map.',
      views: { nums: { type: 'row', label: 'nums' }, count: { type: 'row', label: 'how often, noted below each number', index: false }, result: { type: 'row', label: 'result' } },
      *steps({ nums }) {
        const n = nums.length, count = nums.map(() => null)
        yield { at: 'begin', say: n ? `Looked for: the numbers in order of how often they occur. So each of the ${n === 1 ? 'numbers' : `${n} numbers`} needs its count first.` : 'The list is empty, there is nothing to count.', vars: {}, nums: { cells: nums }, count: { cells: count }, result: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const x = nums[i], same = placesOf(nums, x), again = same[0] < i
          count[i] = same.length
          yield { at: 'count', say: again ? `${x} again. A new walk starts all the same, looks at all ${n} numbers and finds ${x} ${times(same.length)}, as before.` : `Walk through all ${n} numbers and look for ${x}. It is there ${times(same.length)}, so note ${same.length}.`, vars: { x, count: count[i] }, nums: { cells: nums, tone: { pair: same, now: [i] } }, count: { cells: count, tone: { now: [i] } } }
        }
        const order = range(0, n).sort((a, b) => count[b] - count[a] || nums[a] - nums[b]), result = order.map((i) => nums[i])
        if (n) yield { at: 'sort', say: 'Sort the numbers together with their counts: high counts first, small numbers first where the counts are equal.', vars: {}, nums: { cells: result }, count: { cells: order.map((i) => count[i]), tone: { now: range(0, n) } } }
        yield { at: 'end', say: n ? 'The counts have done their work. The numbers alone are the answer.' : 'The answer is empty too.', vars: {}, nums: { cells: result }, count: { cells: order.map((i) => count[i]) }, result: { cells: result, tone: { good: range(0, n) } } }
        return result
      },
      code: {
        python: `
def by_popularity(nums):
    noted = []                                   #@ begin
    for x in nums:
        count = sum(1 for y in nums if y == x)   #@ count
        noted.append((x, count))                 #@ count
    noted.sort(key=lambda pair: (-pair[1], pair[0]))   #@ sort
    return [x for x, count in noted]             #@ end
`,
        js: `
function byPopularity(nums) {
  const noted = [];                              //@ begin
  for (const x of nums) {
    let count = 0;
    for (const y of nums) {                      //@ count
      if (y === x) count++;                      //@ count
    }
    noted.push([x, count]);                      //@ count
  }
  noted.sort((a, b) => b[1] - a[1] || a[0] - b[0]);   //@ sort
  return noted.map(([x]) => x);                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] byPopularity(int[] nums) {
    List<int[]> noted = new ArrayList<>();       //@ begin
    for (int x : nums) {
      int count = 0;
      for (int y : nums) if (y == x) count++;    //@ count
      noted.add(new int[] {x, count});           //@ count
    }
    noted.sort((a, b) -> a[1] != b[1] ? b[1] - a[1] : a[0] - b[0]);   //@ sort
    return noted.stream().mapToInt(pair -> pair[0]).toArray();        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> byPopularity(const vector<int>& nums) {
  vector<pair<int, int>> noted;                  //@ begin
  for (int x : nums) {
    int count = 0;
    for (int y : nums) if (y == x) count++;      //@ count
    noted.push_back({-count, x});                //@ count
  }
  sort(noted.begin(), noted.end());              //@ sort
  vector<int> result;
  for (const auto& [count, x] : noted) result.push_back(x);   //@ end
  return result;                                 //@ end
}
`,
      },
    },
    {
      id: 'count-once-then-sort',
      name: 'Count once in a map, then sort the list',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One walk fills the map. Then the sort makes about 17 comparisons for each of 100,000 numbers, and each comparison needs two counts. Python looks up the count only once for each number.',
      idea: [
        'Walk through the list once and keep a map from value to count. A number that is new gets 1, a known one gets one more.',
        'Now sort the list itself. To compare two numbers, look up their counts. The higher count goes first. If both counts are the same, the smaller number goes first.',
      ],
      right: 'The map is finished before the sort begins, so a number has the same count in every comparison. That makes the rule a proper order: for two different values it always gives the same winner, no matter when it is asked. Only equal numbers are a tie, and these may swap without a difference.',
      use: 'Short to write and fast enough nearly always. In most languages it is two statements.',
      views: { nums: { type: 'row', label: 'nums' }, counts: { type: 'map', label: 'counts' } },
      *steps({ nums }) {
        const n = nums.length, counts = new Map()
        yield { at: 'begin', say: n ? 'Looked for: how often each value occurs. A map keeps one count for each, so a single walk is enough. It starts empty.' : 'The list is empty, and so is the map.', vars: {}, nums: { cells: nums }, counts: { pairs: [] } }
        for (let i = 0; i < n; i++) {
          const x = nums[i], before = counts.get(x) ?? 0
          counts.set(x, before + 1)
          yield { at: 'count', say: before ? `${x} is known. Its count goes up to ${before + 1}.` : `${x} is new and gets the count 1.`, vars: { x }, nums: { cells: nums, tone: { gone: range(0, i), now: [i] } }, counts: { pairs: counts, tone: { now: [x] } } }
        }
        const values = [...counts.keys()], result = [...nums].sort((a, b) => counts.get(b) - counts.get(a) || a - b)
        const uneven = values.flatMap((a) => values.filter((b) => counts.get(a) > counts.get(b)).map((b) => [a, b])).sort((p, q) => (q[1] > q[0]) - (p[1] > p[0]))[0]
        const even = values.flatMap((a) => values.filter((b) => a < b && counts.get(a) === counts.get(b)).map((b) => [a, b]))[0]
        const both = ([a, b]) => ({ now: placesOf(nums, a), pair: placesOf(nums, b) })
        if (uneven) yield { at: 'compare', say: `Who goes first, ${uneven[0]} or ${uneven[1]}? ${uneven[0]} occurs ${times(counts.get(uneven[0]))}, ${uneven[1]} only ${times(counts.get(uneven[1]))}. So ${uneven[0]} goes first.`, vars: { a: uneven[0], b: uneven[1] }, nums: { cells: nums, tone: both(uneven) }, counts: { pairs: counts, tone: { now: [uneven[0]], pair: [uneven[1]] } } }
        if (even) yield { at: 'compare', say: `And ${even[0]} or ${even[1]}? Both occur ${times(counts.get(even[0]))}. Then the numbers decide, and ${even[0]} is smaller.`, vars: { a: even[0], b: even[1] }, nums: { cells: nums, tone: both(even) }, counts: { pairs: counts, tone: { now: [even[0]], pair: [even[1]] } } }
        yield { at: 'end', say: n > 1 ? 'With this rule any sort brings the list into the right order.' : 'Fewer than two numbers are always in order.', vars: {}, nums: { cells: result, tone: { good: range(0, n) } }, counts: { pairs: counts } }
        return result
      },
      code: {
        python: `
def by_popularity(nums):
    counts = {}                                  #@ begin
    for x in nums:
        counts[x] = counts.get(x, 0) + 1         #@ count
    rule = lambda x: (-counts[x], x)             #@ compare
    return sorted(nums, key=rule)                #@ end
`,
        js: `
function byPopularity(nums) {
  const counts = new Map();                      //@ begin
  for (const x of nums) {
    counts.set(x, (counts.get(x) ?? 0) + 1);     //@ count
  }
  const rule = (a, b) => counts.get(b) - counts.get(a) || a - b;   //@ compare
  return [...nums].sort(rule);                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] byPopularity(int[] nums) {
    Map<Integer, Integer> counts = new HashMap<>();   //@ begin
    for (int x : nums) {
      counts.merge(x, 1, Integer::sum);          //@ count
    }
    Integer[] list = Arrays.stream(nums).boxed().toArray(Integer[]::new);
    Arrays.sort(list, (a, b) -> {
      int more = counts.get(b) - counts.get(a);  //@ compare
      return more != 0 ? more : a - b;           //@ compare
    });
    return Arrays.stream(list).mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> byPopularity(vector<int> nums) {
  unordered_map<int, int> counts;                //@ begin
  for (int x : nums) {
    counts[x]++;                                 //@ count
  }
  sort(nums.begin(), nums.end(), [&](int a, int b) {
    int more = counts[a] - counts[b];            //@ compare
    return more != 0 ? more > 0 : a < b;         //@ compare
  });
  return nums;                                   //@ end
}
`,
      },
    },
    {
      id: 'sort-the-values-only',
      name: 'Sort the different values, then write copies',
      time: 'O(n + k log k)', space: 'O(k)',
      cost: 'k is the number of different values. One walk to count, a sort of only k entries, one walk to write. With 100,000 scoops of 30 flavours only 30 entries are sorted.',
      idea: [
        'Copies of a value end up side by side anyway, so there is no need to sort them one by one. Sort each different value once, by the same rule: count first, then the value.',
        'Then go through the sorted values and write each one as many times as its count says.',
      ],
      right: 'All copies of a value stand together in the answer, so the answer is known completely once the order of the different values and their counts are known. The counts add up to n, so exactly as many numbers are written as were read.',
      use: 'When values repeat a lot: sold things, words of a text, answers to a poll. If nearly all are different, it does the same work as sorting the list.',
      views: { nums: { type: 'row', label: 'nums' }, order: { type: 'map', label: 'different values with their counts' }, result: { type: 'row', label: 'result' } },
      *steps({ nums }) {
        const n = nums.length, counts = countsOf(nums), result = []
        yield { at: 'count', say: n ? `One walk through the ${n === 1 ? 'list' : `${n} numbers`} counts them. There ${counts.size === 1 ? 'is only one value' : `are ${counts.size} different values`}.` : 'There is nothing to count.', vars: { k: counts.size }, nums: { cells: nums }, order: { pairs: counts }, result: { cells: [] } }
        const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])
        if (order.length) yield { at: 'sort', say: order.length === 1 ? 'A single value needs no sorting.' : `Sort these ${order.length} pairs instead of ${n} numbers: ${words(order.map(([x]) => x))}.`, vars: { k: order.length }, order: { pairs: order, tone: { now: order.map(([x]) => x) } } }
        for (const [i, [x, count]] of order.entries()) {
          for (let c = 0; c < count; c++) result.push(x)
          yield { at: 'write', say: `${x} has the count ${count}, so write it ${times(count)}. ${result.length} of ${n} numbers are written.`, vars: { x, count }, nums: { cells: nums, tone: { gone: nums.flatMap((y, j) => (order.slice(0, i).some(([v]) => v === y) ? [j] : [])), now: placesOf(nums, x) } }, order: { pairs: order, tone: { gone: order.slice(0, i).map(([v]) => v), now: [x] } }, result: { cells: result, tone: { good: range(result.length - count, result.length) } } }
        }
        yield { at: 'end', say: n ? `The counts add up to ${n}, so nothing is missing.` : 'The answer is the empty list.', vars: {}, nums: { cells: nums }, order: { pairs: order }, result: { cells: result, tone: { good: range(0, n) } } }
        return result
      },
      code: {
        python: `
def by_popularity(nums):
    counts = {}
    for x in nums:                               #@ count
        counts[x] = counts.get(x, 0) + 1         #@ count
    order = sorted(counts, key=lambda x: (-counts[x], x))   #@ sort
    result = []
    for x in order:                              #@ write
        result += [x] * counts[x]                #@ write
    return result                                #@ end
`,
        js: `
function byPopularity(nums) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);   //@ count
  const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);   //@ sort
  const result = [];
  for (const [x, count] of order) {              //@ write
    for (let i = 0; i < count; i++) result.push(x);   //@ write
  }
  return result;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] byPopularity(int[] nums) {
    Map<Integer, Integer> counts = new HashMap<>();
    for (int x : nums) counts.merge(x, 1, Integer::sum);   //@ count
    List<Integer> order = new ArrayList<>(counts.keySet());
    order.sort((a, b) -> {                       //@ sort
      int more = counts.get(b) - counts.get(a);  //@ sort
      return more != 0 ? more : a - b;           //@ sort
    });
    int[] result = new int[nums.length];
    int place = 0;
    for (int x : order) {                        //@ write
      for (int i = counts.get(x); i > 0; i--) result[place++] = x;   //@ write
    }
    return result;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> byPopularity(const vector<int>& nums) {
  unordered_map<int, int> counts;
  for (int x : nums) counts[x]++;                //@ count
  vector<pair<int, int>> order;
  for (const auto& [x, count] : counts) order.push_back({-count, x});
  sort(order.begin(), order.end());              //@ sort
  vector<int> result;
  for (const auto& [minus, x] : order) {         //@ write
    result.insert(result.end(), -minus, x);      //@ write
  }
  return result;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at the counts, so equal counts get mixed',
      js: `
function byPopularity(nums) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...nums].sort((a, b) => counts.get(b) - counts.get(a));
}
`,
    },
    {
      name: 'Puts the larger number first when the counts are equal',
      js: `
function byPopularity(nums) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...nums].sort((a, b) => counts.get(b) - counts.get(a) || b - a);
}
`,
    },
    {
      name: 'Writes every value only once',
      js: `
function byPopularity(nums) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a - b);
}
`,
    },
    {
      name: 'Uses text as keys and compares them as text',
      js: `
function byPopularity(nums) {
  const counts = {}, result = [];
  for (const x of nums) counts[x] = (counts[x] ?? 0) + 1;
  const order = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || (a < b ? -1 : 1));
  for (const x of order) for (let i = 0; i < counts[x]; i++) result.push(Number(x));
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the second rule', text: 'With equal counts a comparison that only knows the counts says “no difference”. Then the numbers stay as they came, and two values can even take turns in the result.', wrong: 'Looks only at the counts, so equal counts get mixed', shows: { nums: [6, 1, 6, 1] } },
    { title: 'Turning both rules around', text: 'Counts go down, but values go up. Whoever sorts by both and then reverses the list has turned the values around too. In a key, put a minus in front of the count instead.', wrong: 'Puts the larger number first when the counts are equal', shows: { nums: [1, 2] } },
    { title: 'Returning the different values', text: 'The sorted keys of the map are only half of the answer. Each one has to be written as many times as its count says.', wrong: 'Writes every value only once', shows: { nums: [2, 2] } },
    { title: 'Keys that have become text', text: 'A plain object in JavaScript turns its keys into text, and as text 10 stands before 9. Use a `Map`, or turn the keys back into numbers before comparing.', wrong: 'Uses text as keys and compares them as text', shows: { nums: [10, 9] } },
    { title: 'Counting inside the comparison', text: 'A sort asks its comparison about 1.7 million times for 100,000 numbers. If each question walks through the list to count, that is over 100 billion steps.' },
  ],
  questions: [
    { q: 'How do I sort by two rules at once?', a: 'Compare by the first rule and return its result, unless it is a tie. Only then compare by the second. Where a language sorts by keys, use a pair as the key: the count with a minus, then the value.' },
    { q: 'Can I do it without the second sort rule?', a: 'Yes, with a stable sort. Sort the list by value first, then by count alone. Values with equal counts keep the order of the first sort, which is the rising one.' },
    { q: 'Is it possible without sorting at all?', a: 'For the counts, yes: no count is larger than n, so one box for each count is enough. Within a box the values still have to be put in order, so this only helps when the smaller value need not go first.' },
    { q: 'Why is a minus in front of the count enough?', a: 'Sorting by a key goes from small to large. A high count gets a small key by the minus, so -5 comes before -2. That way both parts of the key can go in the same direction.' },
    { q: 'What if I need only the few most frequent values?', a: 'Then nothing has to be sorted completely. Count first, and keep the best k values in a heap of size k. That saves time when k is much smaller than the number of different values.' },
  ],
}
