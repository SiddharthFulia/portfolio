const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => ['', 'once', 'twice'][n] ?? `${n} times`
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const countsOf = (nums) => { const counts = new Map(); for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1); return counts }
// The sizes k for which there is no tie between the last one in and the first one out
const clearCuts = (nums) => { const c = [...countsOf(nums).values()].sort((a, b) => b - a); return c.map((_, i) => i + 1).filter((k) => c[k - 1] !== c[k]) }
const less = (a, b) => a[0] < b[0]
function rise(heap, i) {
  while (i > 0 && less(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function sink(heap, i) {
  for (;;) {
    let least = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && less(heap[kid], heap[least])) least = kid
    if (least === i) return
    ;[heap[i], heap[least]] = [heap[least], heap[i]]
    i = least
  }
}

export default {
  rank: 69,
  title: 'The k most frequent values',
  known: ['bucket sort', 'heavy hitters'],
  also: ['top k frequent elements', 'most common values'],
  level: 'medium',
  tags: ['heap', 'hash map', 'counting'],
  topics: ['heaps', 'hash-tables'],
  about: 'Out of a long list of numbers, give the k values that occur in it most often.',

  task: [
    'A radio station notes the number of every song it plays, one after another in the list `nums`. Which `k` songs were played most?',
    'Return the `k` values that occur most often in `nums`, in any order. The answer is always clear: the last value that belongs to it occurs more often than the first one that does not.',
  ],
  call: {
    name: 'mostFrequent',
    takes: {
      nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 12 },
      k: { type: 'int', label: 'How many, k', min: 1, max: 100000 },
    },
    gives: 'int[]',
    valid({ nums, k }) {
      const different = countsOf(nums).size
      if (k > different) return `k: there are only ${different} different values.`
      if (!clearCuts(nums).includes(k)) return `With k = ${k} there is a tie: the next value occurs just as often. Try another k.`
    },
  },
  same: 'any order',
  examples: [
    { in: { nums: [5, 7, 3, 7, 9, 3, 7, 9], k: 3 }, out: [7, 3, 9], why: '7 occurs three times, 3 and 9 twice each. 5 is there only once, so it is the one left out.' },
    { in: { nums: [12, 40, 12, 8, 40, 12], k: 1 }, out: [12], why: '12 occurs three times. That 40 is the larger number does not matter.' },
    { in: { nums: [-2, 6, -2], k: 2 }, out: [-2, 6], why: 'There are only two different values, so both belong to the answer.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'Counting each value with a walk of its own could take 10 billion steps. One walk with a map takes 100,000.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'A map takes only as much room as there are different values, a plain array would need two million places.' },
    { is: 'k between 1 and the number of different values', so: 'With `k` as large as that, everything is asked for.' },
  ],
  hints: [
    'First you need to know how often each value occurs. Which store gives you the count of a value in one step?',
    'Now you have pairs of value and count, and want the `k` pairs with the highest counts. Do they have to be sorted completely for that?',
    'No value occurs more often than the list is long. So the counts are small whole numbers, and small whole numbers can serve as places in a list.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'numbers' }, counts: { type: 'map', label: 'how often each value occurs' } },
    *steps({ nums, k }) {
      const counts = countsOf(nums), draw = (say, tone, keys) => ({ say, vars: { k }, nums: { cells: nums, tone }, counts: { pairs: counts, tone: keys } }), at = (...v) => nums.map((_, i) => i).filter((i) => v.includes(nums[i]))
      yield { say: 'Eight numbers, and some of them come up again and again.', vars: { k }, nums: { cells: nums }, counts: { pairs: [] } }
      yield draw('7 occurs three times, 3 and 9 twice, 5 only once.', { now: at(7) }, { now: [7] })
      yield draw('k is 3, so the three values with the highest counts are wanted: 7, 3 and 9.', { good: at(7, 3, 9) }, { good: [7, 3, 9] })
      yield draw('5 is larger than 3, but the size of a number does not count. It occurs only once and stays out.', { bad: at(5) }, { bad: [5] })
      yield draw('3 and 9 occur equally often. Both are in, so there is no quarrel. A tie at the border never happens here.', { pair: at(3, 9) }, { pair: [3, 9] })
      yield draw('Asked for are the values, not their counts: 7, 3, 9. The order does not matter.', { good: at(7, 3, 9) }, { good: [7, 3, 9] })
    },
  },
  cases: [
    { name: 'One number', in: { nums: [4], k: 1 } },
    { name: 'All different, all wanted', in: { nums: [3, 1, 2], k: 3 } },
    { name: 'Only one value', in: { nums: [6, 6, 6, 6], k: 1 } },
    { name: 'Equal counts inside the answer', in: { nums: [1, 2, 3, 3, 2, 1, 4], k: 3 } },
    { name: 'The rarest value is the largest', in: { nums: [1, 1, 1, 2, 2, 9], k: 2 } },
    { name: 'Equal values far apart', in: { nums: [8, 5, 5, 8, 2, 8], k: 1 } },
    { name: 'Smallest and largest numbers', in: { nums: [1000000, -1000000, 1000000, 0, -1000000], k: 2 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 12)) {
    const far = n > 12 ? Math.ceil(n / 8) : 5, nums = r.ints(n, r.chance(0.8) ? 0 : -far, far)
    return { nums, k: r.pick(clearCuts(nums)) }
  },
  worst(n) {
    const different = Math.ceil((2 * n) / 3)
    return { nums: range(0, n).map((i) => (i < different ? i : 2 * different - 1 - i)), k: Math.max(1, n - different) }
  },

  approaches: [
    {
      id: 'sort-by-count',
      name: 'Count, then sort by count',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Counting is one walk. The sorting costs the most, when nearly all values are different.',
      idea: [
        'Walk through the list once and keep a map from each value to the number of times it was seen. A value that is not in the map yet starts at 1.',
        'Then sort the different values by their counts, the highest first, and take the first `k`.',
      ],
      right: 'After the walk each count is exact, because every number has raised one count by one. In the sorted order nobody after place `k` has a higher count than somebody before it, and a tie at the border is ruled out by the task.',
      use: 'Short and good enough nearly always. In Python the class `Counter` does all of it.',
      views: { nums: { type: 'row', label: 'numbers' }, counts: { type: 'map', label: 'counts' }, order: { type: 'row', label: 'values, the most frequent first' } },
      *steps({ nums, k }) {
        const counts = new Map()
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], before = counts.get(x)
          counts.set(x, (before ?? 0) + 1)
          yield { at: 'count', say: before ? `${x} again. Its count goes from ${before} to ${before + 1}.` : `${x} is new. It goes into the map with the count 1.`, vars: { x, count: before ? before + 1 : 1 }, nums: { cells: nums, at: { x: i }, tone: { kept: range(0, i), now: [i] } }, counts: { pairs: counts, tone: { now: [x] } } }
        }
        const order = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a))
        yield { at: 'sort', say: `Sort the ${order.length === 1 ? 'one value' : `${order.length} different values`} by count, the highest first: ${order.slice(0, 5).map((x) => `${x} (${counts.get(x)})`).join(', ')}${order.length > 5 ? ' …' : ''}.`, vars: { k }, nums: { cells: nums }, counts: { pairs: counts }, order: { cells: order } }
        const answer = order.slice(0, k)
        yield { at: 'take', say: `The first ${k === 1 ? 'one is' : `${k} are`} the answer: ${words(answer)}.`, vars: { k }, counts: { pairs: counts, tone: { good: answer } }, order: { cells: order, tone: { good: range(0, k), gone: range(k, order.length) } } }
        return answer
      },
      code: {
        python: `
def most_frequent(nums, k):
    counts = {}
    for x in nums:                                          #@ count
        counts[x] = counts.get(x, 0) + 1                    #@ count
    order = sorted(counts, key=counts.get, reverse=True)    #@ sort
    return order[:k]                                        #@ take
`,
        js: `
function mostFrequent(nums, k) {
  const counts = new Map();
  for (const x of nums) {                                   //@ count
    counts.set(x, (counts.get(x) ?? 0) + 1);                //@ count
  }
  const order = [...counts.keys()];
  order.sort((a, b) => counts.get(b) - counts.get(a));      //@ sort
  return order.slice(0, k);                                 //@ take
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mostFrequent(int[] nums, int k) {
    Map<Integer, Integer> counts = new HashMap<>();
    for (int x : nums) {                                    //@ count
      counts.merge(x, 1, Integer::sum);                     //@ count
    }
    List<Integer> order = new ArrayList<>(counts.keySet());
    order.sort((a, b) -> counts.get(b) - counts.get(a));    //@ sort
    int[] answer = new int[k];
    for (int i = 0; i < k; i++) answer[i] = order.get(i);   //@ take
    return answer;                                          //@ take
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> mostFrequent(const vector<int>& nums, int k) {
  unordered_map<int, int> counts;
  for (int x : nums) {                                      //@ count
    counts[x]++;                                            //@ count
  }
  vector<int> order;
  for (const auto& entry : counts) order.push_back(entry.first);
  sort(order.begin(), order.end(),                          //@ sort
       [&](int a, int b) { return counts[a] > counts[b]; });   //@ sort
  order.resize(k);                                          //@ take
  return order;                                             //@ take
}
`,
      },
    },
    {
      id: 'heap-of-k-values',
      name: 'Keep the k best in a heap',
      time: 'O(n log k)', space: 'O(n)',
      cost: 'Counting takes one walk. Then each different value is compared with the top of the heap, and at most log k swaps follow.',
      idea: [
        'Count as before. Then go through the different values and keep the `k` most frequent ones so far in a heap, ordered by count, with the **lowest** count on top.',
        'As long as there is room, a value goes in. When the heap is full, compare with the top: a value that occurs more often replaces it.',
      ],
      right: 'The one on top is always the weakest of the chosen ones. A value that does not beat it is beaten by all `k` in the heap and cannot be in the answer. A value that beats it is better than at least this one, so this one is not among the best `k` any more.',
      use: 'When there are very many different values and only a few are wanted. The heap also fits when the counts arrive one by one from somewhere else.',
      views: { counts: { type: 'map', label: 'counts' }, heap: { type: 'heap', label: 'the best so far, as count: value' } },
      *steps({ nums, k }) {
        const counts = countsOf(nums), heap = [], done = []
        const draw = (at, say, x, tone) => ({ at, say, vars: { k, ...(x === undefined ? {} : { x, count: counts.get(x) }) }, counts: { pairs: counts, tone: { kept: done, now: x === undefined ? [] : [x] } }, heap: { cells: heap.map(([c, v]) => `${c}: ${v}`), tone } })
        yield draw('count', `Walk through all ${nums.length} numbers and count them. There ${counts.size === 1 ? 'is one value' : `are ${counts.size} different values`}.`, undefined, {})
        for (const [x, count] of counts) {
          if (heap.length < k) {
            heap.push([count, x])
            rise(heap, heap.length - 1)
            yield draw('fill', `${x} occurs ${times(count)}. ${heap.length < k ? 'There is still room, so it goes in.' : `It takes the last free place. The weakest is ${heap[0][1]} now.`}`, x, { now: [heap.findIndex((h) => h[1] === x)] })
          } else if (count > heap[0][0]) {
            const [low, old] = heap[0]
            yield draw('compare', `${x} occurs ${times(count)}, more often than ${old} on top, which occurs ${times(low)}.`, x, { bad: [0] })
            heap[0] = [count, x]
            sink(heap, 0)
            yield draw('replace', `${old} leaves for good and ${x} takes its place. The weakest is ${heap[0][1]} now.`, x, { good: [heap.findIndex((h) => h[1] === x)] })
          } else {
            yield draw('compare', `${x} occurs ${times(count)}. ${heap[0][1]} on top occurs ${times(heap[0][0])}, so ${x} stays out.`, x, { kept: [0] })
          }
          done.push(x)
        }
        const answer = heap.map((h) => h[1])
        yield draw('end', `Every value had its turn. In the heap ${k === 1 ? 'is' : 'are'} ${words(answer)}, that is the answer.`, undefined, { good: range(0, k) })
        return answer
      },
      code: {
        python: `
import heapq

def most_frequent(nums, k):
    counts = {}
    for x in nums:                                #@ count
        counts[x] = counts.get(x, 0) + 1          #@ count
    heap = []
    for x, count in counts.items():
        if len(heap) < k:                         #@ fill
            heapq.heappush(heap, (count, x))      #@ fill
        elif count > heap[0][0]:                  #@ compare
            heapq.heapreplace(heap, (count, x))   #@ replace
    return [x for count, x in heap]               #@ end
`,
        js: `
function mostFrequent(nums, k) {
  const counts = new Map();
  for (const x of nums) {                         //@ count
    counts.set(x, (counts.get(x) ?? 0) + 1);      //@ count
  }
  const heap = [];
  for (const [x, count] of counts) {
    if (heap.length < k) {                        //@ fill
      heap.push([count, x]);                      //@ fill
      rise(heap, heap.length - 1);                //@ fill
    } else if (count > heap[0][0]) {              //@ compare
      heap[0] = [count, x];                       //@ replace
      sink(heap, 0);                              //@ replace
    }
  }
  return heap.map(([count, x]) => x);             //@ end
}

function rise(heap, i) {
  while (i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function sink(heap, i) {
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mostFrequent(int[] nums, int k) {
    Map<Integer, Integer> counts = new HashMap<>();
    for (int x : nums) {                                        //@ count
      counts.merge(x, 1, Integer::sum);                         //@ count
    }
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] - b[0]);
    for (Map.Entry<Integer, Integer> entry : counts.entrySet()) {
      int x = entry.getKey(), count = entry.getValue();
      if (heap.size() < k) {                                    //@ fill
        heap.add(new int[] {count, x});                         //@ fill
      } else if (count > heap.peek()[0]) {                      //@ compare
        heap.poll();                                            //@ replace
        heap.add(new int[] {count, x});                         //@ replace
      }
    }
    int[] answer = new int[k];                                  //@ end
    for (int i = 0; i < k; i++) answer[i] = heap.poll()[1];     //@ end
    return answer;                                              //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

vector<int> mostFrequent(const vector<int>& nums, int k) {
  unordered_map<int, int> counts;
  for (int x : nums) {                                          //@ count
    counts[x]++;                                                //@ count
  }
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> heap;
  for (auto [x, count] : counts) {
    if ((int)heap.size() < k) {                                 //@ fill
      heap.push({count, x});                                    //@ fill
    } else if (count > heap.top().first) {                      //@ compare
      heap.pop();                                               //@ replace
      heap.push({count, x});                                    //@ replace
    }
  }
  vector<int> answer;                                           //@ end
  while (!heap.empty()) {                                       //@ end
    answer.push_back(heap.top().second);                        //@ end
    heap.pop();                                                 //@ end
  }
  return answer;                                                //@ end
}
`,
      },
    },
    {
      id: 'bucket-per-count',
      name: 'One bucket for each count',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk over the numbers, one over the different values and one over the buckets. None of them is longer than n + 1.',
      idea: [
        'A value can occur at most n times. So put up buckets with the numbers 0 to n, and throw each value into the bucket that carries its count. Values with the same count lie in the same bucket.',
        'Then walk over the buckets from the back, where the high counts are, and collect values until there are `k`.',
      ],
      right: 'The number of a bucket is the count of everything inside it, so walking from the back meets the values in falling order of their counts. Nothing had to be compared for that. The limit of n log n for sorting holds for comparing, and here the counts are used as addresses.',
      use: 'When the list is long and has many different values. It also works for the k rarest: walk from the front.',
      views: { counts: { type: 'map', label: 'counts' }, buckets: { type: 'grid', label: 'buckets, numbered by count', look: 'table' }, answer: { type: 'set', label: 'answer' } },
      *steps({ nums, k }) {
        const n = nums.length, counts = countsOf(nums), buckets = Array.from({ length: n + 1 }, () => []), answer = []
        const deep = Math.max(...range(0, n + 1).map((c) => [...counts.values()].filter((y) => y === c).length)), cellsOf = (list) => list.flatMap((c) => range(0, deep).map((r) => [r, c]))
        const draw = (at, say, vars, keys, tone) => ({ at, say, vars: { k, ...vars }, counts: { pairs: counts, tone: keys }, buckets: { top: range(0, n + 1), rows: range(0, deep).map((r) => buckets.map((b) => b[r] ?? '')), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, cellsOf(list)])) }, answer: { cells: answer, tone: { good: answer } } })
        yield draw('count', `Count the ${n === 1 ? 'one number' : `${n} numbers`}. No count can be higher than ${n}, so the buckets 0 to ${n} are enough.`, {}, {}, {})
        const done = []
        for (const [x, count] of counts) {
          buckets[count].push(x)
          yield draw('throw', `${x} occurs ${times(count)}, so it goes into bucket ${count}${buckets[count].length > 1 ? `, beside ${words(buckets[count].slice(0, -1))}` : ''}.`, { x, count }, { kept: done, now: [x] }, { now: [count] })
          done.push(x)
        }
        let c = n
        while (answer.length < k) {
          const from = c
          while (!buckets[c].length) c--
          if (c < from) yield draw('empty', `Walk from the back. ${from === c + 1 ? `Bucket ${from} is` : `The buckets ${from} to ${c + 1} are`} empty: nothing occurs that often.`, { count: c }, {}, { gone: range(c + 1, n + 1) })
          answer.push(...buckets[c])
          yield draw('collect', `Bucket ${c} holds ${words(buckets[c])}. ${answer.length < k ? `That makes ${answer.length} of ${k}, go on.` : `That makes ${k}, enough.`}`, { count: c }, { good: answer }, { good: [c], gone: range(c + 1, n + 1) })
          c--
        }
        yield draw('end', `The answer is ${words(answer)}. Nothing had to be sorted.`, {}, { good: answer }, {})
        return answer
      },
      code: {
        python: `
def most_frequent(nums, k):
    counts = {}
    for x in nums:                                     #@ count
        counts[x] = counts.get(x, 0) + 1               #@ count
    buckets = [[] for _ in range(len(nums) + 1)]       #@ count
    for x, count in counts.items():                    #@ throw
        buckets[count].append(x)                       #@ throw
    answer = []
    count = len(nums)
    while len(answer) < k:                             #@ empty
        answer.extend(buckets[count])                  #@ collect
        count -= 1                                     #@ empty
    return answer                                      #@ end
`,
        js: `
function mostFrequent(nums, k) {
  const counts = new Map();
  for (const x of nums) {                              //@ count
    counts.set(x, (counts.get(x) ?? 0) + 1);           //@ count
  }
  const buckets = Array.from({ length: nums.length + 1 }, () => []);   //@ count
  for (const [x, count] of counts) {                   //@ throw
    buckets[count].push(x);                            //@ throw
  }
  const answer = [];
  let count = nums.length;
  while (answer.length < k) {                          //@ empty
    for (const x of buckets[count]) answer.push(x);    //@ collect
    count--;                                           //@ empty
  }
  return answer;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mostFrequent(int[] nums, int k) {
    Map<Integer, Integer> counts = new HashMap<>();
    for (int x : nums) {                                        //@ count
      counts.merge(x, 1, Integer::sum);                         //@ count
    }
    List<List<Integer>> buckets = new ArrayList<>();            //@ count
    for (int i = 0; i <= nums.length; i++) buckets.add(new ArrayList<>());   //@ count
    for (int x : counts.keySet()) {                             //@ throw
      buckets.get(counts.get(x)).add(x);                        //@ throw
    }
    int[] answer = new int[k];
    int found = 0, count = nums.length;
    while (found < k) {                                         //@ empty
      for (int x : buckets.get(count)) answer[found++] = x;     //@ collect
      count--;                                                  //@ empty
    }
    return answer;                                              //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> mostFrequent(const vector<int>& nums, int k) {
  unordered_map<int, int> counts;
  for (int x : nums) {                                          //@ count
    counts[x]++;                                                //@ count
  }
  vector<vector<int>> buckets(nums.size() + 1);                 //@ count
  for (const auto& entry : counts) {                            //@ throw
    buckets[entry.second].push_back(entry.first);               //@ throw
  }
  vector<int> answer;
  int count = nums.size();
  while ((int)answer.size() < k) {                              //@ empty
    for (int x : buckets[count]) answer.push_back(x);           //@ collect
    count--;                                                    //@ empty
  }
  return answer;                                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps only one value for each count',
      js: `
function mostFrequent(nums, k) {
  const counts = new Map(), byCount = [];
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  for (const [x, count] of counts) byCount[count] = x;
  return byCount.filter((x) => x !== undefined).reverse().slice(0, k);
}
`,
    },
    {
      name: 'Takes the largest numbers instead of the most frequent',
      js: `
function mostFrequent(nums, k) {
  return [...new Set(nums)].sort((a, b) => b - a).slice(0, k);
}
`,
    },
    {
      name: 'Throws out the most frequent value when the heap is full',
      js: `
function mostFrequent(nums, k) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts.keys()].sort((a, b) => counts.get(a) - counts.get(b)).slice(0, k);
}
`,
    },
    {
      name: 'Counts only equal neighbours',
      js: `
function mostFrequent(nums, k) {
  const longest = new Map();
  let run = 0;
  nums.forEach((x, i) => { run = x === nums[i - 1] ? run + 1 : 1; longest.set(x, Math.max(longest.get(x) ?? 0, run)); });
  return [...longest.keys()].sort((a, b) => longest.get(b) - longest.get(a)).slice(0, k);
}
`,
    },
  ],
  mistakes: [
    { title: 'One place for each count', text: 'Several values can have the same count. A bucket must hold a list. With a single place the later value pushes the earlier one out, and something too rare moves up instead.', wrong: 'Keeps only one value for each count', shows: { nums: [4, 4, 1, 1, 6], k: 2 } },
    { title: 'The most frequent value on top of the heap', text: 'It looks right, because the best ones are wanted. But when the heap is too full, the top is what leaves. With the highest count on top you throw out the winners and keep the rarest values.', wrong: 'Throws out the most frequent value when the heap is full', shows: { nums: [2, 2, 2, 5], k: 1 } },
    { title: 'Counting without a map or sorting', text: 'If you only count while the same value repeats, you measure the longest run. Equal values may stand far apart in the list.', wrong: 'Counts only equal neighbours', shows: { nums: [8, 5, 5, 8, 2, 8], k: 1 } },
    { title: 'Too few buckets', text: 'If the list holds one value n times, its bucket has the number n. So there have to be n + 1 of them, counted from 0.' },
    { title: 'Using a JavaScript object as the map', text: 'Its keys are always text, so the value 7 comes back as "7". A `Map` keeps numbers as numbers.' },
  ],
  questions: [
    { q: 'Which solution should I take?', a: 'Sorting by count is the shortest to write and fast enough for almost every list. Buckets are the fastest in theory. The heap is the one to extend: it still works when counts are not small whole numbers, such as minutes watched.' },
    { q: 'What if there is a tie at the border?', a: 'Then the task has to say which value wins, for example the smaller one. Sorting and the heap can compare by count first and by value second. With buckets you sort the last bucket you open.' },
    { q: 'Why is counting with a map one step per number?', a: 'The map works out from the value itself where its count is kept, so it does not have to search. On average the time does not depend on how many values are inside.' },
    { q: 'What if the numbers never end?', a: 'Then you cannot keep a count for every value. There are methods that keep only a fixed number of counters and give a good guess of the frequent values, for example the one of Misra and Gries.' },
  ],
}
