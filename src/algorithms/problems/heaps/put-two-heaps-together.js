const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kidsOf = (i, n) => [2 * i + 1, 2 * i + 2].filter((k) => k < n)
const upFrom = (i) => (i - 1) >> 1
const isHeap = (list) => list.every((x, i) => !i || list[upFrom(i)] <= x)
// Lets the value at place i sink, and returns all places it was at
function sink(heap, i) {
  const way = [i]
  for (;;) {
    let first = i
    for (const kid of kidsOf(i, heap.length)) if (heap[kid] < heap[first]) first = kid
    if (first === i) return way
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    way.push(i = first)
  }
}
const heaped = (list) => { const heap = [...list]; for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i); return heap }
const both = (cells, tone = {}) => ({ tree: { cells, tone }, list: { cells, tone } })
const views = { tree: { type: 'heap', label: 'the new list, read as a tree' }, list: { type: 'row', label: 'the new list' } }
// The wrong answers repair in another order, or sink in another way
const repaired = ({ order, pick = 'if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;' }) => `
function joinHeaps(ours, theirs) {
  const heap = [...ours, ...theirs], n = heap.length;
  ${order}
  return heap;

  function sink(i) {
    const x = heap[i];
    while (2 * i + 1 < n) {
      let child = 2 * i + 1;
      ${pick}
      if (heap[child] >= x) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = x;
  }
}
`

export default {
  rank: 11010,
  title: 'Put two heaps together',
  known: ['heapify'],
  also: ['merge two binary heaps', 'merge two min heaps', 'union of two heaps', 'combine priority queues'],
  level: 'easy',
  parts: { heaps: 'build-a-heap' },
  tags: ['heap', 'sorting', 'tree'],
  topics: ['heaps'],
  about: 'Two neighbours each keep a heap of plants, the thirstiest on top. One of them goes away. Make one heap out of both lists.',

  task: [
    'Two neighbours keep lists of their plants. A number says in how many hours a plant needs water. Each list is a heap. Read as a tree, with places counted from 0, the places `2i + 1` and `2i + 2` hang below place `i`, as far as the list goes, and **no number is smaller than the one directly above it**. So the thirstiest plant is always on top.',
    'Now one of them goes on holiday, and the other takes care of all plants. Return one list with all numbers of `ours` and `theirs` that is such a heap again. There is usually more than one right answer, and every one counts. Either list may be empty.',
  ],
  call: {
    name: 'joinHeaps',
    takes: {
      ours: { type: 'int[]', label: 'Our heap', min: 0, max: 1000000, least: 0, upTo: 100000, most: 6 },
      theirs: { type: 'int[]', label: 'Their heap', min: 0, max: 1000000, least: 0, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid: ({ ours, theirs }) => (isHeap(ours) && isHeap(theirs) ? undefined : 'Each list has to be a heap: no number may be smaller than the one directly above it.'),
  },
  same(got, want, { ours, theirs }) {
    if (!Array.isArray(got) || got.length !== ours.length + theirs.length || !got.every(Number.isInteger) || !isHeap(got)) return false
    const a = [...got].sort((x, y) => x - y), b = [...ours, ...theirs].sort((x, y) => x - y)
    return a.every((x, i) => x === b[i])
  },
  examples: [
    { in: { ours: [3, 8, 5, 12], theirs: [1, 6, 4] }, out: [1, 3, 4, 12, 8, 6, 5], why: 'The 1 is on top, and below it stand 3 and 4. Below the 3 hang 12 and 8, below the 4 hang 6 and 5. The sorted list would be right as well.' },
    { in: { ours: [], theirs: [7, 9, 7] }, out: [7, 9, 7], why: 'We have no plants, so their heap is the answer as it is.' },
    { in: { ours: [2, 6], theirs: [2] }, out: [2, 6, 2], why: 'Equal numbers may stand above each other. Both 2s have to be there.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers in each heap', so: 'Sorting all of them takes some 3 million comparisons. It can be done with fewer than 400,000.' },
    { is: 'Each number from 0 to 1,000,000', so: 'They are only compared, so nothing can overflow.' },
  ],
  hints: [
    'Write one list behind the other and read it as a tree. Which places break the rule now?',
    'Half of all places have nothing below them, so nothing can be wrong there. Which is the last place that has something below it?',
    'When both parts below a place are heaps already, a single number may be wrong: the one on top of them. Let it sink. In which order do you have to go through the places for this?',
  ],
  asks: {
    views: { ours: { type: 'heap', label: 'our heap' }, theirs: { type: 'heap', label: 'their heap' }, one: { type: 'heap', label: 'one list for both' } },
    *steps({ ours, theirs }) {
      const behind = [...ours, ...theirs], right = [1, 3, 4, 12, 8, 6, 5]
      yield { say: 'Two heaps. In each of them no number is smaller than the one above it, and the smallest is on top.', ours: { cells: ours, tone: { now: [0] } }, theirs: { cells: theirs, tone: { now: [0] } }, one: { cells: [] } }
      yield { say: 'Written one behind the other, the list has all numbers, but 1 hangs below 8, and 4 below 5. That is no heap.', ours: { cells: ours }, theirs: { cells: theirs }, one: { cells: behind, tone: { bad: [1, 4, 2, 6] } } }
      yield { say: 'This list has the same seven numbers, and the rule holds everywhere. It is a right answer.', ours: { cells: ours }, theirs: { cells: theirs }, one: { cells: right, tone: { good: range(0, 7) } } }
      yield { say: '12 stands before 8, and 6 before 5. That is fine, because neighbours are not compared.', ours: { cells: ours }, theirs: { cells: theirs }, one: { cells: right, tone: { pair: [3, 4, 5, 6] } } }
    },
  },
  hidden: [
    { name: 'Two empty lists', in: { ours: [], theirs: [] }, breaks: 'Looking at the top of a heap that has none. The answer is an empty list.' },
    { name: 'One plant each', in: { ours: [5], theirs: [2] }, breaks: 'Leaving our plant on top because it came first. The 2 needs water sooner.', catches: ['Only writes one behind the other', 'Leaves out the last parent'] },
    { name: 'Nothing from them', in: { ours: [0, 4, 1], theirs: [] }, breaks: 'Reading the first number of an empty list. Our heap stays as it is.' },
    { name: 'The thirstiest comes last', in: { ours: [2, 3, 4], theirs: [1] }, breaks: 'Repairing from the top down. The 1 gets one level higher only and never reaches the top.', catches: ['Repairs from the top to the bottom', 'Repairs only the top', 'Only writes one behind the other'] },
    { name: 'The smaller one is on the right', in: { ours: [5, 6, 12], theirs: [1, 2, 9, 3] }, breaks: 'Letting the 12 change places with the 9 because that one is looked at first. Then 9 stands above 3.', catches: ['Swaps with the left one without looking at the right'] },
    { name: 'Not in order from side to side', in: { ours: [1, 9, 2], theirs: [3, 4] }, breaks: 'Merging like two sorted lists. A heap is not sorted, behind the 9 there is a 2.', catches: ['Merges them like two sorted lists'] },
    { name: 'The last parent is wrong', in: { ours: [2, 7], theirs: [1, 3] }, breaks: 'Beginning the repair one place too early. Place 1 holds the 7, and the 3 hangs below it.', catches: ['Leaves out the last parent', 'Repairs only the top'] },
    { name: 'Equal numbers', in: { ours: [4, 4], theirs: [4, 4, 4] }, breaks: 'Keeping each number once. Five plants need water in 4 hours, and all five have to be in the list.', catches: ['Keeps each number once'] },
    { name: 'All of theirs are smaller', in: { ours: [70, 80], theirs: [10, 40, 20, 60, 50, 30] }, breaks: 'Letting a large number sink by one level only. The 70 has to go down two.', catches: ['Repairs only the top', 'Repairs only the places of ours'] },
    { name: 'One plant before a whole heap', in: { ours: [2], theirs: [2, 11, 7, 11, 14, 9] }, breaks: 'Believing that theirs is still a heap. It begins one place later now, and the 9 hangs below an 11.', catches: ['Repairs only the places of ours', 'Only writes one behind the other'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Small mistakes in the order of the repair. With 200,000 numbers every one of them shows.', catches: ['Repairs from the top to the bottom', 'Swaps with the left one without looking at the right', 'Merges them like two sorted lists', 'Keeps each number once'] },
    { name: 'Largest size, theirs all smaller', size: 100000, make: 'worst', breaks: 'Numbers that do not rise far enough. Each of theirs belongs above nearly all of ours.', catches: ['Only writes one behind the other', 'Repairs from the top to the bottom'] },
    { name: 'Largest size, three plants before theirs', size: 100000, make: (r, n) => ({ ours: heaped(r.ints(3, 0, 1000000)), theirs: heaped(r.ints(n, 0, 1000000)) }), breaks: 'Repairing only three places. All numbers of theirs have moved, and thousands of them hang below a larger one.', catches: ['Repairs only the places of ours', 'Repairs only the top', 'Only writes one behind the other'] },
    { name: 'Largest size, one extra plant', size: 100000, make: (r, n) => ({ ours: range(0, n).map((i) => 1 + Math.floor((i * 999999) / n)), theirs: [0] }), breaks: 'A repair that stops too early. The 0 stands at the very end and has to rise through all levels.', catches: ['Repairs from the top to the bottom', 'Repairs only the top', 'Leaves out the last parent'] },
    { name: 'Largest size, all equal', size: 100000, make: (r, n) => ({ ours: Array(n).fill(1000000), theirs: Array(n).fill(1000000) }), want: ({ ours, theirs }) => [...ours, ...theirs], breaks: 'Losing equal numbers. All 200,000 plants need water at the same time.', catches: ['Keeps each number once'] },
  ],
  random(r, n) {
    if (n) return { ours: heaped(r.ints(n, 0, 1000000)), theirs: heaped(r.ints(n, 0, 1000000)) }
    const high = r.pick([6, 20, 99])
    return { ours: heaped(r.ints(r.int(0, 6), 0, high)), theirs: heaped(r.ints(r.int(0, 6), 0, high)) }
  },
  worst: (n) => ({ ours: range(0, n).map((i) => 500001 + Math.floor((i * 499999) / n)), theirs: range(0, n).map((i) => Math.floor((i * 500000) / n)) }),

  approaches: [
    {
      id: 'sort-both',
      name: 'Sort everything',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'With 200,000 numbers in all, sorting takes about 3 million comparisons. That the lists were heaps does not help it.',
      idea: [
        'A list in rising order is always a heap: whatever hangs below a place stands further back, and there the numbers are at least as large.',
        'So write both lists into one and sort it. The smallest number comes to the top, and the rule holds everywhere.',
      ],
      right: 'The places `2i + 1` and `2i + 2` lie behind place `i`. After sorting no number is smaller than one that stands before it, so it is not smaller than the one above it in the tree. And sorting loses no number.',
      use: 'For short lists, or if the plants are wanted in order anyway.',
      views,
      *steps({ ours, theirs }) {
        const heap = [...ours, ...theirs], n = heap.length, sorted = [...heap].sort((a, b) => a - b)
        yield { at: 'join', say: n ? `Both lists one behind the other, ${ours.length} + ${theirs.length} numbers. The coloured ones come from the neighbour.` : 'Both lists are empty, so the new one is too.', vars: {}, ...both(heap, { pair: range(ours.length, n) }) }
        yield { at: 'sort', say: 'Sort the list from small to large.', vars: {}, ...both(sorted) }
        const i = Math.min(1, Math.max(0, (n >> 1) - 1)), kids = kidsOf(i, n)
        yield { at: 'end', say: kids.length ? `Below the ${sorted[i]} ${kids.length > 1 ? `hang ${sorted[kids[0]]} and ${sorted[kids[1]]}. They stand` : `hangs ${sorted[kids[0]]}. It stands`} further back in the list, so ${kids.length > 1 ? 'neither is' : 'it is not'} smaller.` : 'Nothing hangs below another number, so nothing can be wrong.', vars: {}, ...both(sorted, { now: n ? [i] : [], good: kids }) }
        yield { at: 'end', say: 'It is like this at every place. The list is more than a heap, it is in full order.', vars: {}, ...both(sorted, { good: range(0, n) }) }
        return sorted
      },
      code: {
        python: `
def join_heaps(ours, theirs):
    heap = ours + theirs                                 #@ join
    heap.sort()                                          #@ sort
    return heap                                          #@ end
`,
        js: `
function joinHeaps(ours, theirs) {
  const heap = [...ours, ...theirs];                     //@ join
  heap.sort((a, b) => a - b);                            //@ sort
  return heap;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] joinHeaps(int[] ours, int[] theirs) {
    int[] heap = Arrays.copyOf(ours, ours.length + theirs.length);   //@ join
    System.arraycopy(theirs, 0, heap, ours.length, theirs.length);   //@ join
    Arrays.sort(heap);                                   //@ sort
    return heap;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> joinHeaps(vector<int> ours, const vector<int>& theirs) {
  ours.insert(ours.end(), theirs.begin(), theirs.end());   //@ join
  sort(ours.begin(), ours.end());                        //@ sort
  return ours;                                           //@ end
}
`,
      },
    },
    {
      id: 'pour-one-into-the-other',
      name: 'Pour the smaller one into the larger one',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each number that is poured may rise to the very top, up to 17 levels. If one heap has only a few numbers, that is next to nothing.',
      idea: [
        'The larger heap is in order and can stay. Take the numbers of the smaller heap one by one and put each at the end of the larger one.',
        'There it rises: as long as the number above it is larger, the two change places. After that the list is a heap again, and the next number can come.',
      ],
      right: 'Only the way from the new number up to the top can break the rule, and rising mends just this way. Each time the place above gets a smaller number than before, so the other branch below it stays right as well. So the list is a heap again before the next number comes.',
      use: 'When one heap is much smaller than the other, or when more numbers come in later. It needs only what every heap can do.',
      views,
      *steps({ ours, theirs }) {
        const large = ours.length >= theirs.length, heap = [...(large ? ours : theirs)], small = [...(large ? theirs : ours)]
        yield { at: 'choose', say: `${ours.length === theirs.length ? 'Both heaps have the same size, so ours stays' : `${large ? 'Our' : 'Their'} heap is the larger one, so it stays`}. ${small.length ? `To be poured in: ${small.join(', ')}.` : 'There is nothing to pour in.'}`, vars: {}, ...both([...heap]) }
        while (small.length) {
          let i = heap.push(small.pop()) - 1
          const way = [i], x = heap[i], above = i ? heap[upFrom(i)] : undefined
          for (; i > 0 && heap[upFrom(i)] > x; i = upFrom(i)) { [heap[i], heap[upFrom(i)]] = [heap[upFrom(i)], heap[i]]; way.push(upFrom(i)) }
          yield { at: ['end', ...(way.length > 1 ? ['rise'] : []), 'put'], say: way.length > 1 ? `${x} comes to the end and is smaller than the ${above} above it. It rises ${way.length === 2 ? 'one level' : `${way.length - 1} levels`}${i ? '' : ', up to the top'}.` : above === undefined ? `${x} is the first number in the heap.` : `${x} comes to the end. Above it stands ${above}, so it can stay there.`, vars: {}, ...both([...heap], { now: [i], good: way.slice(0, -1) }) }
        }
        yield { at: 'done', say: 'Everything is poured in, and the list is a heap.', vars: {}, ...both([...heap], { good: range(0, heap.length) }) }
        return heap
      },
      code: {
        python: `
def join_heaps(ours, theirs):
    if len(ours) < len(theirs):                          #@ choose
        ours, theirs = theirs, ours
    while theirs:
        x = theirs.pop()                                 #@ end
        ours.append(x)                                   #@ end
        i = len(ours) - 1                                #@ end
        while i > 0 and ours[(i - 1) // 2] > x:          #@ end
            ours[i] = ours[(i - 1) // 2]                 #@ rise
            i = (i - 1) // 2                             #@ rise
        ours[i] = x                                      #@ put
    return ours                                          #@ done
`,
        js: `
function joinHeaps(ours, theirs) {
  if (ours.length < theirs.length) [ours, theirs] = [theirs, ours];   //@ choose
  while (theirs.length > 0) {
    const x = theirs.pop();                              //@ end
    let i = ours.push(x) - 1;                            //@ end
    while (i > 0 && ours[(i - 1) >> 1] > x) {            //@ end
      ours[i] = ours[(i - 1) >> 1];                      //@ rise
      i = (i - 1) >> 1;                                  //@ rise
    }
    ours[i] = x;                                         //@ put
  }
  return ours;                                           //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] joinHeaps(int[] ours, int[] theirs) {
    if (ours.length < theirs.length) return joinHeaps(theirs, ours);   //@ choose
    int size = ours.length;
    int[] heap = Arrays.copyOf(ours, size + theirs.length);
    for (int j = theirs.length - 1; j >= 0; j--) {
      int x = theirs[j];                                 //@ end
      int i = size++;                                    //@ end
      while (i > 0 && heap[(i - 1) / 2] > x) {           //@ end
        heap[i] = heap[(i - 1) / 2];                     //@ rise
        i = (i - 1) / 2;                                 //@ rise
      }
      heap[i] = x;                                       //@ put
    }
    return heap;                                         //@ done
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> joinHeaps(vector<int> ours, vector<int> theirs) {
  if (ours.size() < theirs.size()) swap(ours, theirs);   //@ choose
  while (!theirs.empty()) {
    int x = theirs.back(), i = ours.size();              //@ end
    theirs.pop_back();                                   //@ end
    ours.push_back(x);                                   //@ end
    while (i > 0 && ours[(i - 1) / 2] > x) {             //@ end
      ours[i] = ours[(i - 1) / 2];                       //@ rise
      i = (i - 1) / 2;                                   //@ rise
    }
    ours[i] = x;                                         //@ put
  }
  return ours;                                           //@ done
}
`,
      },
    },
    {
      id: 'repair-from-the-last-parent',
      name: 'Behind each other, then repair from below',
      time: 'O(n)', space: 'O(n)',
      cost: 'Half of the numbers hang at the bottom and never move. A quarter can sink one level, an eighth two levels. Added up, that stays below n steps.',
      idea: [
        'Write their list behind ours. All numbers are there, only the rule is broken at some places.',
        'Begin at the last place that has something below it, at `n / 2 - 1` counted from 0, and go back to the top place by place. At each place let the number sink: if the smaller one of the two below it is smaller than it, they change places, and so on further down.',
      ],
      right: 'When a place has its turn, both parts below it have been repaired, because their tops stand further back in the list. So they are heaps, and only the number on top of them may be wrong. Sinking brings the smaller one of the two up, which is then not larger than the other. After the turn of place 0 the whole list is a heap.',
      use: 'Whenever a heap has to be made out of numbers that are all there already. How they are arranged at the start does not matter.',
      views,
      *steps({ ours, theirs }) {
        const heap = [...ours, ...theirs], n = heap.length, last = (n >> 1) - 1
        yield { at: 'join', say: n ? 'Their numbers go behind ours. Some of them hang below other numbers than before, so the rule may be broken.' : 'There are no numbers at all.', vars: {}, ...both([...heap], { pair: range(ours.length, n) }) }
        if (last >= 0) yield { at: 'from', say: `The faded ${n - last - 1 === 1 ? 'one has' : `${n - last - 1} have`} nothing below ${n - last - 1 === 1 ? 'it' : 'them'}, so nothing can be wrong there. Begin at the ${heap[last]}.`, vars: { i: last }, ...both([...heap], { now: [last], gone: range(last + 1, n) }) }
        for (let i = last; i >= 0; i--) {
          const x = heap[i], kids = kidsOf(i, n).map((k) => heap[k]), way = sink(heap, i), deep = way.length - 1
          yield { at: ['sink', ...(deep ? ['swap'] : [])], say: `Place ${i}, counted from 0: below the ${x} ${kids.length > 1 ? `hang ${kids[0]} and ${kids[1]}` : `hangs ${kids[0]}`}. ${deep ? `The ${Math.min(...kids)} comes up, and the ${x} sinks ${deep === 1 ? 'one level' : `${deep} levels`}.` : 'Nothing is smaller, so it stays.'}`, vars: { i }, ...both([...heap], { now: [way.at(-1)], good: way.slice(0, -1) }) }
        }
        yield { at: 'end', say: n ? 'The top has had its turn, so the whole list is a heap.' : 'An empty list is a heap as well.', vars: {}, ...both([...heap], { good: range(0, n) }) }
        return heap
      },
      code: {
        python: `
def join_heaps(ours, theirs):
    heap = ours + theirs                                 #@ join
    for i in range(len(heap) // 2 - 1, -1, -1):          #@ from
        sink(heap, i)
    return heap                                          #@ end

def sink(heap, i):
    x, n = heap[i], len(heap)                            #@ sink
    while 2 * i + 1 < n:                                 #@ sink
        child = 2 * i + 1                                #@ sink
        if child + 1 < n and heap[child + 1] < heap[child]:   #@ sink
            child += 1
        if heap[child] >= x:                             #@ sink
            break
        heap[i] = heap[child]                            #@ swap
        i = child                                        #@ swap
    heap[i] = x                                          #@ sink
`,
        js: `
function joinHeaps(ours, theirs) {
  const heap = [...ours, ...theirs];                     //@ join
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) {    //@ from
    sink(heap, i);
  }
  return heap;                                           //@ end
}

function sink(heap, i) {
  const x = heap[i], n = heap.length;                    //@ sink
  while (2 * i + 1 < n) {                                //@ sink
    let child = 2 * i + 1;                               //@ sink
    if (child + 1 < n && heap[child + 1] < heap[child]) child++;   //@ sink
    if (heap[child] >= x) break;                         //@ sink
    heap[i] = heap[child];                               //@ swap
    i = child;                                           //@ swap
  }
  heap[i] = x;                                           //@ sink
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] joinHeaps(int[] ours, int[] theirs) {
    int[] heap = Arrays.copyOf(ours, ours.length + theirs.length);   //@ join
    System.arraycopy(theirs, 0, heap, ours.length, theirs.length);   //@ join
    for (int i = heap.length / 2 - 1; i >= 0; i--) {     //@ from
      sink(heap, i);
    }
    return heap;                                         //@ end
  }

  static void sink(int[] heap, int i) {
    int x = heap[i], n = heap.length;                    //@ sink
    while (2 * i + 1 < n) {                              //@ sink
      int child = 2 * i + 1;                             //@ sink
      if (child + 1 < n && heap[child + 1] < heap[child]) child++;   //@ sink
      if (heap[child] >= x) break;                       //@ sink
      heap[i] = heap[child];                             //@ swap
      i = child;                                         //@ swap
    }
    heap[i] = x;                                         //@ sink
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

static void sink(vector<int>& heap, int i) {
  int x = heap[i], n = heap.size();                      //@ sink
  while (2 * i + 1 < n) {                                //@ sink
    int child = 2 * i + 1;                               //@ sink
    if (child + 1 < n && heap[child + 1] < heap[child]) child++;   //@ sink
    if (heap[child] >= x) break;                         //@ sink
    heap[i] = heap[child];                               //@ swap
    i = child;                                           //@ swap
  }
  heap[i] = x;                                           //@ sink
}

vector<int> joinHeaps(vector<int> ours, const vector<int>& theirs) {
  ours.insert(ours.end(), theirs.begin(), theirs.end());   //@ join
  for (int i = (int)ours.size() / 2 - 1; i >= 0; i--) {  //@ from
    sink(ours, i);
  }
  return ours;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only writes one behind the other',
      js: `
function joinHeaps(ours, theirs) {
  return [...ours, ...theirs];
}
`,
    },
    { name: 'Repairs from the top to the bottom', js: repaired({ order: 'for (let i = 0; 2 * i + 1 < n; i++) sink(i);' }) },
    { name: 'Repairs only the top', js: repaired({ order: 'if (n > 0) sink(0);' }) },
    { name: 'Leaves out the last parent', js: repaired({ order: 'for (let i = (n >> 1) - 2; i >= 0; i--) sink(i);' }) },
    { name: 'Repairs only the places of ours', js: repaired({ order: 'for (let i = ours.length - 1; i >= 0; i--) sink(i);' }) },
    { name: 'Swaps with the left one without looking at the right', js: repaired({ order: 'for (let i = (n >> 1) - 1; i >= 0; i--) sink(i);', pick: 'if (child + 1 < n && heap[child] >= x) child++;' }) },
    {
      name: 'Merges them like two sorted lists',
      js: `
function joinHeaps(ours, theirs) {
  const heap = [];
  let i = 0, j = 0;
  while (i < ours.length || j < theirs.length) {
    if (j === theirs.length || (i < ours.length && ours[i] <= theirs[j])) heap.push(ours[i++]);
    else heap.push(theirs[j++]);
  }
  return heap;
}
`,
    },
    {
      name: 'Keeps each number once',
      js: `
function joinHeaps(ours, theirs) {
  return [...new Set([...ours, ...theirs])].sort((a, b) => a - b);
}
`,
    },
  ],
  mistakes: [
    { title: 'Believing that two heaps in a row are a heap', text: 'The second list gets new places, and with them other numbers above it. What was on top of their heap now hangs below one of our numbers.', wrong: 'Only writes one behind the other', shows: { ours: [5], theirs: [2] } },
    { title: 'Repairing from the top', text: 'A small number that comes up from below at the end stops one level too low, because the places above it have had their turn. Go from the last parent to the top.', wrong: 'Repairs from the top to the bottom', shows: { ours: [2, 3, 4], theirs: [1] } },
    { title: 'Trusting that theirs is still a heap', text: 'It was one as long as it began at place 0. Behind another list each of its numbers has a new place, and so other numbers below it. All places that have something below them need their turn, not only ours.', wrong: 'Repairs only the places of ours', shows: { ours: [2], theirs: [2, 11, 7, 11, 14, 9] } },
    { title: 'Merging with two fingers', text: 'Two fingers need sorted lists. In a heap a smaller number can stand behind a larger one, and then it comes out too late.', wrong: 'Merges them like two sorted lists', shows: { ours: [1, 9, 2], theirs: [3, 4] } },
    { title: 'Changing places with any smaller one', text: 'Of the two numbers below, the **smaller** one has to come up. Otherwise it hangs below its larger neighbour afterwards.', wrong: 'Swaps with the left one without looking at the right', shows: { ours: [5, 6, 12], theirs: [1, 2, 9, 3] } },
  ],
  questions: [
    { q: 'Is it of any use that both lists are heaps already?', a: 'For the order of the repair, no. Any two lists would do. But fewer numbers have to move, and when one list is short, pouring it into the other one uses that the long one is in order.' },
    { q: 'Why is the repair from below cheaper than letting every number rise?', a: 'Because of where the many numbers are. Half of them hang at the bottom. When they rise, they have the longest way, when they may only sink, they have none at all.' },
    { q: 'Can two heaps be joined without touching all numbers?', a: 'Not in a list, since the numbers have to be copied. With trees that point to their children it takes only about log n steps. Such heaps are called leftist heaps, and there is a harder task about them here.' },
    { q: 'How do I check my answer if there are several right ones?', a: 'Sort a copy and compare it with the sorted input: no number may be missing. Then go through all places from 1 on and compare each with the one above it, at `(i - 1) / 2` rounded down.' },
  ],
  related: ['turn-a-list-into-a-heap', 'crates-of-batteries-that-are-joined', 'is-this-list-a-heap', 'put-a-value-into-a-heap', 'first-k-values-of-two-sorted-lists'],
}
