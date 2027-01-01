const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (n) => (n === 1 ? 'largest' : `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'} largest`)
function rise(heap, i) {
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function sink(heap, i) {
  for (;;) {
    let least = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] < heap[least]) least = kid
    if (least === i) return i
    ;[heap[i], heap[least]] = [heap[least], heap[i]]
    i = least
  }
}

export default {
  rank: 68,
  title: 'The k-th largest in a stream',
  known: ['top k of a stream', 'online selection'],
  also: ['kth largest element in a stream', 'leaderboard cut'],
  level: 'easy',
  sections: ['design'],
  tags: ['heap', 'sorting'],
  topics: ['heaps'],
  about: 'Results come in one after another. After each one, name the k-th largest of all that have arrived so far.',

  task: [
    'In a contest the best `k` get into the final. The results `nums` come in one after another, and after each one the board shows the mark to beat: the `k`-th largest result so far.',
    'Return these marks in a list. While fewer than `k` results are in, there is no mark yet, so the first entry belongs to the `k`-th result, and the list has `n - k + 1` entries for `n` results. Equal results each take a place of their own.',
  ],
  call: {
    name: 'marksToBeat',
    takes: {
      nums: { type: 'int[]', label: 'Results, in the order they come', min: -1000000, max: 1000000, least: 1, upTo: 50000, most: 10 },
      k: { type: 'int', label: 'Places k', min: 1, max: 10000 },
    },
    gives: 'int[]',
    valid: ({ nums, k }) => (k > nums.length ? `k: with ${nums.length} results there is no place ${k}.` : undefined),
  },
  examples: [
    { in: { nums: [12, 30, 18, 25, 18, 40, 9], k: 3 }, out: [12, 18, 18, 25, 25], why: 'After three results the third largest is 12. With 25 the best three are 30, 25, 18. The second 18 changes nothing, 40 lifts the mark to 25, and 9 is too small.' },
    { in: { nums: [20, 20, 15, 20], k: 2 }, out: [20, 20, 20], why: 'The first two are equal and fill both places. The 15 does not get in.' },
    { in: { nums: [5, 3, 8, 8, 6], k: 1 }, out: [5, 5, 8, 8, 8], why: 'With one place the mark is the largest result so far.' },
  ],
  limits: [
    { is: '1 to 50,000 results', so: 'Sorting everything anew after each result would take more than a billion steps, because every sort looks at all results so far.' },
    { is: 'k between 1 and 10,000, and never more than there are results', so: 'Moving up to 10,000 numbers for each result is half a billion steps in the worst case. A heap needs about 14 for the same.' },
    { is: 'Each result between -1,000,000 and 1,000,000', so: 'Results below 0 count as well, so do not fill free places with a 0.' },
  ],
  hints: [
    'Once `k` larger results are in, can a small one ever get back among the best `k`? Results never leave.',
    'So `k` numbers are enough to remember. Which of them do you need when the next result arrives?',
    'The smallest of them: it is the mark, and it is the one that has to go. Look for a store that always has its smallest number at hand.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'results' }, marks: { type: 'row', label: 'marks to beat', index: false } },
    *steps({ nums, k }) {
      const draw = (say, n, tone, marks) => ({ say, vars: { k }, nums: { cells: nums, tone: { gone: range(n, nums.length), ...tone } }, marks: { cells: marks, tone: { good: marks.length ? [marks.length - 1] : [] } } })
      yield draw('The results come in one by one. k is 3, so three places are free in the final.', 0, {}, [])
      yield draw('After two results there is no third largest yet. Nothing is written down.', 2, { now: [0, 1] }, [])
      yield draw('With 18 there are three. The third largest is 12, this is the first mark.', 3, { good: [0], pair: [1, 2] }, [12])
      yield draw('25 comes in. The best three are 30, 25 and 18, so the mark is 18. It is not 25, although 25 is new.', 4, { good: [2], pair: [1, 3], bad: [0] }, [12, 18])
      yield draw('A second 18 is not larger than the mark. The mark stays, but it is written down again.', 5, { good: [2], pair: [1, 3], bad: [0, 4] }, [12, 18, 18])
      yield draw('40 lifts the mark to 25.', 6, { good: [3], pair: [1, 5], bad: [0, 2, 4] }, [12, 18, 18, 25])
      yield draw('9 does not get in. Seven results with three places give five marks.', 7, { good: [3], pair: [1, 5], bad: [0, 2, 4, 6] }, [12, 18, 18, 25, 25])
    },
  },
  cases: [
    { name: 'One result', in: { nums: [7], k: 1 } },
    { name: 'As many places as results', in: { nums: [9, 2, 6, 4], k: 4 } },
    { name: 'All the same', in: { nums: [5, 5, 5, 5], k: 2 } },
    { name: 'Rising results', in: { nums: [1, 2, 3, 4, 5, 6], k: 2 } },
    { name: 'Falling results', in: { nums: [6, 5, 4, 3, 2, 1], k: 3 } },
    { name: 'Only negative results', in: { nums: [-8, -3, -9, -1, -4], k: 2 } },
    { name: 'Smallest and largest results', in: { nums: [-1000000, 1000000, 0, 1000000], k: 2 } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 10)) {
    const far = Math.min(1000000, Math.max(12, 5 * n))
    return { nums: r.ints(n, r.chance(0.7) ? 0 : -far, far), k: r.int(1, Math.min(n, 10000)) }
  },
  worst: (n) => ({ nums: range(0, n), k: Math.ceil(n / 5) }),

  approaches: [
    {
      id: 'sort-every-time',
      name: 'Sort all results after each one',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'After every result the whole list so far is sorted again, and there are up to n numbers in it.',
      idea: 'Write each new result to the others and sort them all from the largest to the smallest. If there are at least `k`, the number at place `k - 1` is the mark. Do the same again for the next result.',
      right: 'Right after sorting, exactly k − 1 results stand before place `k - 1`, and none of them is smaller. That is what k-th largest means, with equal results counted one by one.',
      use: 'For a few hundred results, or to check a faster solution against it.',
      views: { nums: { type: 'row', label: 'results' }, sorted: { type: 'row', label: 'sorted so far, the largest first' }, marks: { type: 'row', label: 'marks', index: false } },
      *steps({ nums, k }) {
        const seen = [], marks = []
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i]
          seen.push(x)
          seen.sort((a, b) => b - a)
          const ready = seen.length >= k
          if (ready) marks.push(seen[k - 1])
          yield { at: ready ? ['sort', 'mark'] : 'sort', say: ready ? `${x} comes in. Sort all ${seen.length} again: the ${nth(k)} is ${seen[k - 1]}.` : `${x} comes in. That makes ${seen.length}, not enough for place ${k} yet.`, vars: { k, x }, nums: { cells: nums, at: { x: i }, tone: { kept: range(0, i), now: [i] } }, sorted: { cells: seen, tone: ready ? { pair: range(0, k - 1), good: [k - 1], gone: range(k, seen.length) } : { now: [seen.indexOf(x)] } }, marks: { cells: marks, tone: { good: ready ? [marks.length - 1] : [] } } }
        }
        yield { at: 'end', say: `All results are in. That gives ${marks.length} ${marks.length === 1 ? 'mark' : 'marks'}, and the list was sorted ${nums.length} times for them.`, vars: { k }, marks: { cells: marks } }
        return marks
      },
      code: {
        python: `
def marks_to_beat(nums, k):
    seen, marks = [], []
    for x in nums:                    #@ sort
        seen.append(x)                #@ sort
        seen.sort(reverse=True)       #@ sort
        if len(seen) >= k:            #@ mark
            marks.append(seen[k - 1]) #@ mark
    return marks                      #@ end
`,
        js: `
function marksToBeat(nums, k) {
  const seen = [], marks = [];
  for (const x of nums) {                         //@ sort
    seen.push(x);                                 //@ sort
    seen.sort((a, b) => b - a);                   //@ sort
    if (seen.length >= k) marks.push(seen[k - 1]);   //@ mark
  }
  return marks;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] marksToBeat(int[] nums, int k) {
    List<Integer> seen = new ArrayList<>();
    int[] marks = new int[nums.length - k + 1];
    for (int x : nums) {                          //@ sort
      seen.add(x);                                //@ sort
      seen.sort(Collections.reverseOrder());      //@ sort
      if (seen.size() >= k) {                     //@ mark
        marks[seen.size() - k] = seen.get(k - 1); //@ mark
      }
    }
    return marks;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> marksToBeat(const vector<int>& nums, int k) {
  vector<int> seen, marks;
  for (int x : nums) {                            //@ sort
    seen.push_back(x);                            //@ sort
    sort(seen.begin(), seen.end(), greater<int>());       //@ sort
    if ((int)seen.size() >= k) marks.push_back(seen[k - 1]);   //@ mark
  }
  return marks;                                   //@ end
}
`,
      },
    },
    {
      id: 'sorted-best-k',
      name: 'Keep only the best k, in order',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'A result that gets in is pushed into its place, and up to k smaller ones have to move for it.',
      idea: [
        'Results never leave, so whoever has fallen out of the best `k` can never come back. Keep a sorted list of the best `k` and forget all others.',
        'Put a new result into its place in this list. If the list has more than `k` numbers now, the last one drops out. The last number of a full list is the mark.',
      ],
      right: 'Whoever drops out has `k` results in front that are at least as large, and those stay for ever or are replaced by larger ones. So a forgotten result can never be the k-th largest later on, and the list of the best `k` is always complete.',
      use: 'Good for a real board with ten or a hundred places, where you also want to show the names in order.',
      views: { nums: { type: 'row', label: 'results' }, best: { type: 'row', label: 'the best k, the largest first' }, marks: { type: 'row', label: 'marks', index: false } },
      *steps({ nums, k }) {
        const best = [], marks = []
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], draw = (at, say, tone, bestAt) => ({ at, say, vars: { k, x }, nums: { cells: nums, at: { x: i }, tone: { kept: range(0, i), now: [i] } }, best: { cells: best, at: bestAt, tone }, marks: { cells: marks, tone: { good: at === 'mark' ? [marks.length - 1] : [] } } })
          let place = best.length
          while (place > 0 && best[place - 1] < x) place--
          best.splice(place, 0, x)
          yield draw('insert', `${x} comes in and goes to place ${place}${place < best.length - 1 ? `, ahead of ${best[place + 1]}` : ', at the end'}.`, { now: [place] }, { place })
          if (best.length > k) {
            const out = best.pop()
            yield draw('drop', `${best.length + 1} numbers are too many for ${k} ${k === 1 ? 'place' : 'places'}. The last one, ${out}, drops out for good.`, { now: place < k ? [place] : [] }, {})
          }
          if (best.length === k) {
            marks.push(best[k - 1])
            yield draw('mark', `The last of the best ${k === 1 ? 'one' : k} is ${best[k - 1]}. That is the mark now.`, { good: [k - 1] }, {})
          }
        }
        yield { at: 'end', say: `All results are in: ${marks.length} ${marks.length === 1 ? 'mark' : 'marks'}. Never more than ${k + 1} numbers were kept.`, vars: { k }, marks: { cells: marks } }
        return marks
      },
      code: {
        python: `
def marks_to_beat(nums, k):
    best, marks = [], []
    for x in nums:
        place = len(best)                           #@ insert
        while place > 0 and best[place - 1] < x:    #@ insert
            place -= 1                              #@ insert
        best.insert(place, x)                       #@ insert
        if len(best) > k:                           #@ drop
            best.pop()                              #@ drop
        if len(best) == k:                          #@ mark
            marks.append(best[-1])                  #@ mark
    return marks                                    #@ end
`,
        js: `
function marksToBeat(nums, k) {
  const best = [], marks = [];
  for (const x of nums) {
    let place = best.length;                          //@ insert
    while (place > 0 && best[place - 1] < x) place--; //@ insert
    best.splice(place, 0, x);                         //@ insert
    if (best.length > k) best.pop();                  //@ drop
    if (best.length === k) marks.push(best[k - 1]);   //@ mark
  }
  return marks;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] marksToBeat(int[] nums, int k) {
    List<Integer> best = new ArrayList<>();
    int[] marks = new int[nums.length - k + 1];
    int found = 0;
    for (int x : nums) {
      int place = best.size();                            //@ insert
      while (place > 0 && best.get(place - 1) < x) place--;   //@ insert
      best.add(place, x);                                 //@ insert
      if (best.size() > k) best.remove(k);                //@ drop
      if (best.size() == k) marks[found++] = best.get(k - 1);   //@ mark
    }
    return marks;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> marksToBeat(const vector<int>& nums, int k) {
  vector<int> best, marks;
  for (int x : nums) {
    int place = best.size();                              //@ insert
    while (place > 0 && best[place - 1] < x) place--;     //@ insert
    best.insert(best.begin() + place, x);                 //@ insert
    if ((int)best.size() > k) best.pop_back();            //@ drop
    if ((int)best.size() == k) marks.push_back(best[k - 1]);   //@ mark
  }
  return marks;                                           //@ end
}
`,
      },
    },
    {
      id: 'heap-of-the-best',
      name: 'A heap with the weakest finalist on top',
      time: 'O(n log k)', space: 'O(k)',
      cost: 'A result below the mark costs one comparison. One that gets in moves along a single branch of a tree with k numbers.',
      idea: [
        'Of the best `k` only one is ever asked for: the smallest. It is the mark, and it is the one to go when a larger result arrives. The order among the others is of no use to anybody.',
        'So keep the finalists in a heap with the smallest on top. Until it holds `k` numbers, everything goes in. After that a new result is compared with the top: if it is larger, it takes the place of the top one, and the heap brings the next smallest up.',
      ],
      right: 'The heap holds the best `k` so far at every moment. If the new result is not larger than the top, `k` results at least as large are in already, and the mark cannot change. If it is larger, the old top is the only one that no longer belongs to the best `k`. In both cases the smallest finalist is on top afterwards, and that is the mark.',
      use: 'For long streams and whenever only the mark counts: speed traps, slowest requests of a server, best offers. It never needs more room than `k` numbers.',
      views: { nums: { type: 'row', label: 'results' }, heap: { type: 'heap', label: 'finalists, the weakest on top' }, marks: { type: 'row', label: 'marks', index: false } },
      *steps({ nums, k }) {
        const heap = [], marks = []
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], draw = (at, say, tone) => ({ at, say, vars: { k, x, ...(heap.length ? { top: heap[0] } : {}) }, nums: { cells: nums, at: { x: i }, tone: { kept: range(0, i), now: [i] } }, heap: { cells: heap, tone }, marks: { cells: marks, tone: { good: at === 'mark' ? [marks.length - 1] : [] } } })
          if (heap.length < k) {
            heap.push(x)
            rise(heap, heap.length - 1)
            yield draw('fill', `${x} comes in. ${heap.length < k ? `Only ${heap.length} of ${k} places ${heap.length === 1 ? 'is' : 'are'} taken, so it is in without a question.` : `It takes the last free place. The weakest finalist is ${heap[0]}.`}`, { now: [heap.indexOf(x)] })
          } else if (x > heap[0]) {
            const old = heap[0]
            yield draw('compare', `${x} is larger than the mark ${old}. So ${old} is out and ${x} is in.`, { bad: [0] })
            heap[0] = x
            const place = sink(heap, 0)
            yield draw('replace', place ? `${x} starts at the top and sinks below smaller finalists. Now ${heap[0]} is on top.` : `${x} takes the place on top. It is the weakest finalist itself, so it stays there.`, { now: [place] })
          } else {
            yield draw('compare', `${x} is not larger than the mark ${heap[0]}. It does not get in, and the heap stays as it is.`, { kept: [0] })
          }
          if (heap.length === k) {
            marks.push(heap[0])
            yield draw('mark', `Write down the top: ${heap[0]} is the ${nth(k)} of the ${i + 1 === 1 ? 'one result' : `${i + 1} results`} so far.`, { good: [0] })
          }
        }
        yield { at: 'end', say: `All results are in: ${marks.length} ${marks.length === 1 ? 'mark' : 'marks'}, each read off the top.`, vars: { k }, marks: { cells: marks } }
        return marks
      },
      code: {
        python: `
import heapq

def marks_to_beat(nums, k):
    heap, marks = [], []
    for x in nums:
        if len(heap) < k:                     #@ fill
            heapq.heappush(heap, x)           #@ fill
        elif x > heap[0]:                     #@ compare
            heapq.heapreplace(heap, x)        #@ replace
        if len(heap) == k:                    #@ mark
            marks.append(heap[0])             #@ mark
    return marks                              #@ end
`,
        js: `
function marksToBeat(nums, k) {
  const heap = [], marks = [];
  for (const x of nums) {
    if (heap.length < k) {                    //@ fill
      heap.push(x);                           //@ fill
      rise(heap, heap.length - 1);            //@ fill
    } else if (x > heap[0]) {                 //@ compare
      heap[0] = x;                            //@ replace
      sink(heap, 0);                          //@ replace
    }
    if (heap.length === k) marks.push(heap[0]);   //@ mark
  }
  return marks;                               //@ end
}

function rise(heap, i) {
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function sink(heap, i) {
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] marksToBeat(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    int[] marks = new int[nums.length - k + 1];
    int found = 0;
    for (int x : nums) {
      if (heap.size() < k) {                          //@ fill
        heap.add(x);                                  //@ fill
      } else if (x > heap.peek()) {                   //@ compare
        heap.poll();                                  //@ replace
        heap.add(x);                                  //@ replace
      }
      if (heap.size() == k) marks[found++] = heap.peek();   //@ mark
    }
    return marks;                                     //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> marksToBeat(const vector<int>& nums, int k) {
  priority_queue<int, vector<int>, greater<int>> heap;
  vector<int> marks;
  for (int x : nums) {
    if ((int)heap.size() < k) {                       //@ fill
      heap.push(x);                                   //@ fill
    } else if (x > heap.top()) {                      //@ compare
      heap.pop();                                     //@ replace
      heap.push(x);                                   //@ replace
    }
    if ((int)heap.size() == k) marks.push_back(heap.top());   //@ mark
  }
  return marks;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes a new, larger result as the new mark',
      js: `
function marksToBeat(nums, k) {
  let mark = [...nums.slice(0, k)].sort((a, b) => b - a)[k - 1];
  const marks = [mark];
  for (const x of nums.slice(k)) {
    if (x > mark) mark = x;
    marks.push(mark);
  }
  return marks;
}
`,
    },
    {
      name: 'Counts equal results only once',
      js: `
function marksToBeat(nums, k) {
  const marks = [];
  for (let i = k; i <= nums.length; i++) {
    const seen = [...new Set(nums.slice(0, i))].sort((a, b) => b - a);
    marks.push(seen[Math.min(k, seen.length) - 1]);
  }
  return marks;
}
`,
    },
    {
      name: 'Gives the k-th smallest',
      js: `
function marksToBeat(nums, k) {
  const marks = [];
  for (let i = k; i <= nums.length; i++) marks.push(nums.slice(0, i).sort((a, b) => a - b)[k - 1]);
  return marks;
}
`,
    },
    {
      name: 'Looks only at the last k results',
      js: `
function marksToBeat(nums, k) {
  const marks = [];
  for (let i = k; i <= nums.length; i++) marks.push(Math.min(...nums.slice(i - k, i)));
  return marks;
}
`,
    },
  ],
  mistakes: [
    { title: 'Making the new result the mark', text: 'A result above the mark gets in, but the mark moves only to the next weakest finalist. With 30, 18 and 12 in the final, a 25 lifts the mark to 18.', wrong: 'Takes a new, larger result as the new mark', shows: { nums: [30, 18, 12, 25], k: 3 } },
    { title: 'Putting the largest on top of the heap', text: 'k-th largest sounds like a heap with the largest on top. But the one you need at every step is the smallest of the best `k`, and in such a heap it hides somewhere at the bottom.' },
    { title: 'Throwing equal results together', text: 'Two equal results take two places. A set would count them as one, and the mark would come out too low.', wrong: 'Counts equal results only once', shows: { nums: [20, 20, 15], k: 2 } },
    { title: 'Forgetting old results too early', text: 'The final is about all results so far, not about the last `k` ones. An early strong result keeps its place however much time has passed.', wrong: 'Looks only at the last k results', shows: { nums: [9, 1, 2], k: 1 } },
  ],
  questions: [
    { q: 'Why can a result that dropped out be forgotten?', a: 'Because results only ever get added. There are `k` others that are at least as large, and that number can only grow. If results could be withdrawn, you would have to keep the ones outside too, in a second heap.' },
    { q: 'What if I need the best k themselves?', a: 'They are what the heap holds, only not in order. Sort these `k` numbers once at the end, or whenever somebody wants to see the board.' },
    { q: 'Is a heap worth it for small k?', a: 'For ten places a sorted list is just as quick and shorter to write. The heap pays off from some hundred places on, because it moves log k numbers and not k.' },
    { q: 'What about the k-th smallest in a stream?', a: 'Turn it around: keep the k smallest numbers in a heap with the largest on top. A new number gets in if it is smaller than the top.' },
  ],
}
