const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const above = (i) => (i - 1) >> 1
// The places from the top down to place i
const wayTo = (i) => { const way = [i]; while (way[0] > 0) way.unshift(above(way[0])); return way }
const wrongPlace = (heap) => heap.findIndex((v, i) => i && v < heap[above(i)])
function makeHeap(nums) {
  for (let start = above(nums.length - 1); start >= 0; start--) for (let i = start; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < nums.length && nums[kid] < nums[first]) first = kid
    if (first === i) break
    ;[nums[i], nums[first]] = [nums[first], nums[i]]
    i = first
  }
  return nums
}

export default {
  rank: 561,
  title: 'Put a value into a heap',
  known: ['sift up', 'bubble up'],
  also: ['heap push', 'heap insertion', 'insert into a min heap'],
  level: 'easy',
  tags: ['heap', 'tree'],
  topics: ['heaps'],
  about: 'A list is a valid heap, with the smallest value on top. Add one more value so that it stays a heap.',

  task: [
    'An emergency desk keeps its open calls in a list `heap`, and a smaller number is more urgent. The list is read as a tree: place 0 is the top, and below place `i` hang the places `2i + 1` and `2i + 2`. One rule holds: **no value is smaller than the one directly above it**. So the most urgent call is always on top. Such a list is called a heap.',
    'Now a call with the number `x` comes in. Return the list with `x` in it, one place longer, and still a heap. There may be several right answers, each of them counts. You may change the list you were given.',
  ],
  call: {
    name: 'addToHeap',
    takes: {
      heap: { type: 'int[]', label: 'A heap', min: 1, max: 1000000, least: 0, upTo: 50000, most: 12 },
      x: { type: 'int', label: 'New value x', min: 1, max: 1000000, most: 9999 },
    },
    gives: 'int[]',
    valid({ heap }) { const i = wrongPlace(heap); return i < 0 ? undefined : `This is no heap: ${heap[i]} at place ${i} is smaller than the ${heap[above(i)]} above it.` },
  },
  same(got, want, { heap, x }) {
    if (!Array.isArray(got) || got.length !== heap.length + 1 || wrongPlace(got) >= 0) return false
    const a = [...got].sort((p, q) => p - q), b = [...heap, x].sort((p, q) => p - q)
    return a.every((v, i) => v === b[i])
  },
  examples: [
    { in: { heap: [2, 5, 3, 9, 7, 8, 6, 12, 10], x: 4 }, out: [2, 4, 3, 9, 5, 8, 6, 12, 10, 7], why: '4 is smaller than 7 and 5, so it may stand above both. 2 is smaller still and stays on top.' },
    { in: { heap: [1, 4, 2], x: 9 }, out: [1, 4, 2, 9], why: 'Below 4 there is room, and 9 is larger. Nothing else has to move.' },
    { in: { heap: [3, 5, 8, 6], x: 1 }, out: [1, 3, 8, 6, 5], why: 'The new value is the smallest of all. So it has to be on top in every right answer.' },
  ],
  limits: [
    { is: '0 to 50,000 values in the heap', so: 'So many values form a tree of only 16 levels. A look at each of them would be 50,000 steps.' },
    { is: 'Values from 1 to 1,000,000', so: 'Equal values may stand above each other, only smaller ones may not hang below larger ones.' },
  ],
  hints: [
    'The tree may not get a gap, or the places `2i + 1` and `2i + 2` are no longer right. So which is the only place that is free for one more value?',
    'Put `x` there. Before it came, everything was in order. Between which two values can the rule be broken now?',
    'If x is smaller than the value above it, let the two change places. Which pair do you have to look at next, and why no other?',
  ],
  asks: {
    views: { tree: { type: 'heap', label: 'the list, read as a tree' }, list: { type: 'row', label: 'as a list' } },
    *steps({ heap, x }) {
      const draw = (say, cells, tone = {}) => ({ say, vars: { x }, tree: { cells, tone }, list: { cells, tone } })
      const more = [...heap, x]
      yield draw('Nine open calls. A smaller number is more urgent, and the most urgent call, 2, is on top.', heap, { good: [0] })
      yield draw('The rule: nobody is smaller than the one directly above. Below 5 hang 9 and 7, both larger.', heap, { now: [1], pair: [3, 4] })
      yield draw('Side by side there is no order: 5 stands before 3, and that is allowed.', heap, { pair: [1, 2] })
      yield draw('Now 4 comes in. Written at the end it hangs below 7, but 4 is smaller than 7. That breaks the rule.', more, { bad: [4, 9] })
      yield draw('Wanted is a list with all ten values that follows the rule again, such as this one.', [2, 4, 3, 9, 5, 8, 6, 12, 10, 7], { good: range(0, 10) })
      yield draw('4 stands above 9 and 5 now, and 2 above 4. The list is not sorted, and it does not have to be.', [2, 4, 3, 9, 5, 8, 6, 12, 10, 7], { now: [1], pair: [3, 4], good: [0] })
    },
  },
  cases: [
    { name: 'The heap is empty', in: { heap: [], x: 5 } },
    { name: 'One value, the new one is smaller', in: { heap: [7], x: 3 } },
    { name: 'One value, the new one is larger', in: { heap: [3], x: 7 } },
    { name: 'All the way to the top', in: { heap: [2, 3, 4, 5, 6, 7, 8], x: 1 } },
    { name: 'The new place is on the right', in: { heap: [4, 9, 6, 12, 11, 10], x: 5 } },
    { name: 'As large as the one above', in: { heap: [1, 6, 2], x: 6 } },
    { name: 'All the same', in: { heap: [5, 5, 5, 5, 5], x: 5 } },
    { name: 'Two steps up', in: { heap: [10, 20, 15, 30, 40, 50, 60, 35, 45], x: 18 } },
    { name: 'The largest value of all', in: { heap: [1, 2, 3, 1000000], x: 1000000 } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 11)) { const high = n > 11 ? 9999 : r.pick([6, 20, 40]); return { heap: makeHeap(r.ints(n, 1, high)), x: r.int(1, r.chance(0.5) ? Math.max(2, high >> 2) : high) } },
  worst: (n) => ({ heap: range(0, n).map((i) => 2 + (i >> 3)), x: 1 }),

  approaches: [
    {
      id: 'check-the-whole-tree',
      name: 'Check the whole tree after every swap',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Each walk over the tree looks at n pairs. After a swap the wrong pair is one level higher, so there are up to about log n walks.',
      idea: [
        'Write `x` at the end of the list. That is the only free place that leaves no gap in the tree.',
        'Then walk through all places and look for a value that is smaller than the one above it. If you find one, let the two change places and begin a new walk. If there is none, the list is a heap again.',
      ],
      right: 'It stops only when no pair breaks the rule, and that is what a heap is. It does stop, because each swap brings a smaller value one level up, and it cannot rise above the top. The values are only moved, so none is lost.',
      use: 'Not for daily work, but good for finding out what really happens. Watch where the wrong pair is after each swap.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, list: { type: 'row', label: 'as a list' } },
      *steps({ heap, x }) {
        const draw = (at, say, tone = {}) => ({ at, say, vars: { x }, tree: { cells: heap, tone }, list: { cells: heap, tone } })
        heap.push(x)
        const n = heap.length
        yield draw('append', `Write ${x} at the end, at place ${n - 1}. Every other place is taken, and a gap is not allowed.`, { now: [n - 1] })
        for (let walk = 1; ; walk++) {
          const i = wrongPlace(heap)
          if (i < 0) {
            yield draw('end', `${n === 1 ? 'There is no pair' : `Walk ${walk}: look at all ${n - 1} pairs, and no value is smaller than the one above it`}. So the list is a heap.`, { good: range(0, n) })
            return heap
          }
          const up = above(i)
          yield draw('look', `Walk ${walk}: look at the pairs from the top on. ${heap[i]} at place ${i} is smaller than ${heap[up]} above it, that is wrong.`, { bad: [i, up] })
          ;[heap[i], heap[up]] = [heap[up], heap[i]]
          yield draw('swap', `Swap the two. ${heap[up]} is at place ${up} now. Begin a new walk, to see what is wrong now.`, { now: [up], pair: [i] })
        }
      },
      code: {
        python: `
def add_to_heap(heap, x):
    heap.append(x)                                        #@ append
    i = wrong_place(heap)
    while i > 0:                                          #@ look
        up = (i - 1) // 2
        heap[i], heap[up] = heap[up], heap[i]             #@ swap
        i = wrong_place(heap)
    return heap                                           #@ end

def wrong_place(heap):
    for i in range(1, len(heap)):                         #@ look
        if heap[i] < heap[(i - 1) // 2]:                  #@ look
            return i
    return -1
`,
        js: `
function addToHeap(heap, x) {
  heap.push(x);                                           //@ append
  for (let i = wrongPlace(heap); i > 0; i = wrongPlace(heap)) {    //@ look
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];            //@ swap
  }
  return heap;                                            //@ end
}

function wrongPlace(heap) {
  for (let i = 1; i < heap.length; i++) {                 //@ look
    if (heap[i] < heap[(i - 1) >> 1]) return i;           //@ look
  }
  return -1;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] addToHeap(int[] heap, int x) {
    int[] more = Arrays.copyOf(heap, heap.length + 1);
    more[heap.length] = x;                                //@ append
    for (int i = wrongPlace(more); i > 0; i = wrongPlace(more)) {  //@ look
      int up = (i - 1) / 2, old = more[up];
      more[up] = more[i];                                 //@ swap
      more[i] = old;                                      //@ swap
    }
    return more;                                          //@ end
  }

  static int wrongPlace(int[] heap) {
    for (int i = 1; i < heap.length; i++) {               //@ look
      if (heap[i] < heap[(i - 1) / 2]) return i;          //@ look
    }
    return -1;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int wrongPlace(const vector<int>& heap) {
  for (int i = 1; i < (int)heap.size(); i++) {            //@ look
    if (heap[i] < heap[(i - 1) / 2]) return i;            //@ look
  }
  return -1;
}

vector<int> addToHeap(vector<int>& heap, int x) {
  heap.push_back(x);                                      //@ append
  for (int i = wrongPlace(heap); i > 0; i = wrongPlace(heap)) {    //@ look
    swap(heap[i], heap[(i - 1) / 2]);                     //@ swap
  }
  return heap;                                            //@ end
}
`,
      },
    },
    {
      id: 'swap-up-one-way',
      name: 'Follow the one way up, swap while smaller',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One comparison per level, and a tree of n values has about log n levels: 16 for 50,000 values, 20 for a million. In Java the list has to be copied once more, because an array cannot grow. The C++ version copies it too, when it returns it.',
      idea: [
        'Write `x` at the end. All pairs in the tree were in order before, so only the new one can be wrong: x and the value directly above it.',
        'If x is smaller, the two change places. Now x hangs one level higher, and again only the pair with the value above it can be wrong. Go on until the value above is not larger, or x is on top. From place `i` the way up leads to place `(i − 1) / 2`, rounded down.',
      ],
      right: 'Why can no other pair break? Say x changes places with p above it. The values below p were at least as large as p, so they are larger than x, which stands above them now. And p goes down to a place whose values below were all below p before. So only the pair of x and the next one up is open. When that pair is in order too, all are.',
      use: 'This is what `push` does in a priority queue, a store that always gives you the smallest value first. In C++ `priority_queue` gives the largest first, unless you ask for `greater`.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, way: { type: 'row', label: 'the way from the top to the new place', index: false } },
      *steps({ heap, x }) {
        heap.push(x)
        const last = heap.length - 1, way = wayTo(last)
        let i = last
        const draw = (at, say, tone = {}) => { const only = Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((p) => way.indexOf(p)).filter((q) => q >= 0)])); return { at, say, vars: { x, i }, tree: { cells: heap, tone }, way: { cells: way.map((p) => heap[p]), tone: only } } }
        yield draw('append', `Write ${x} at the end, at place ${last}. ${last ? 'Everything was in order before, so only this new pair can be wrong.' : 'It is alone and on top.'}`, { now: [i] })
        while (i > 0) {
          const up = above(i), p = heap[up]
          if (p <= x) { yield draw('stop', `Above it, at place ${up}, stands ${p}. ${p === x ? 'It is as large' : `It is not larger than ${x}`}, so this pair is in order. Stop.`, { now: [i], good: [up] }); break }
          yield draw('look', `From place ${i} the way up leads to place ${up}. There stands ${p}, and ${x} is smaller. So ${p} may not stay above it.`, { now: [i], bad: [up] })
          ;[heap[i], heap[up]] = [heap[up], heap[i]]
          const kids = [2 * up + 1, 2 * up + 2].filter((q) => q !== i && q < heap.length)
          const from = i
          i = up
          yield draw('swap', `They change places. ${kids.length ? `${heap[kids[0]]} on the other side was not smaller than ${p}, so it is not smaller than ${x} either.` : `Nothing else hangs below ${x}.`} Only the next pair up is open.`, { now: [i], pair: [from], kept: kids })
        }
        if (!i) yield draw('top', `${x} is on top, there is nobody above it any more.`, { now: [0] })
        yield draw('end', last ? `Done. The way from the top to place ${last} is in order again, and no other value was touched.` : 'A single value is always a heap.', { good: way })
        return heap
      },
      code: {
        python: `
def add_to_heap(heap, x):
    heap.append(x)                                        #@ append
    i = len(heap) - 1
    while i > 0:                                          #@ top
        up = (i - 1) // 2                                 #@ look
        if heap[up] <= x:                                 #@ look stop
            break                                         #@ stop
        heap[i], heap[up] = heap[up], heap[i]             #@ swap
        i = up                                            #@ swap
    return heap                                           #@ end
`,
        js: `
function addToHeap(heap, x) {
  heap.push(x);                                           //@ append
  let i = heap.length - 1;
  while (i > 0) {                                         //@ top
    const up = (i - 1) >> 1;                              //@ look
    if (heap[up] <= x) break;                             //@ look stop
    [heap[i], heap[up]] = [heap[up], heap[i]];            //@ swap
    i = up;                                               //@ swap
  }
  return heap;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] addToHeap(int[] heap, int x) {
    int i = heap.length;
    int[] more = Arrays.copyOf(heap, i + 1);
    more[i] = x;                                          //@ append
    while (i > 0) {                                       //@ top
      int up = (i - 1) / 2;                               //@ look
      if (more[up] <= x) break;                           //@ look stop
      more[i] = more[up];                                 //@ swap
      more[up] = x;                                       //@ swap
      i = up;                                             //@ swap
    }
    return more;                                          //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> addToHeap(vector<int>& heap, int x) {
  heap.push_back(x);                                      //@ append
  int i = heap.size() - 1;
  while (i > 0) {                                         //@ top
    int up = (i - 1) / 2;                                 //@ look
    if (heap[up] <= x) break;                             //@ look stop
    swap(heap[i], heap[up]);                              //@ swap
    i = up;                                               //@ swap
  }
  return heap;                                            //@ end
}
`,
      },
    },
    {
      id: 'move-the-hole-up',
      name: 'Move a hole up, write the value once',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The same way with the same comparisons. But each level writes one value instead of two, and x itself is written only once, at the end.',
      idea: [
        'Look at the values on the way from the top down to the new place. Each is at least as large as the one above it, so this way is a **sorted list**. Putting x into the heap means nothing else than putting it into this short sorted list.',
        'So do it like that: leave the new place empty and keep x in your hand. While the value above the hole is larger than x, it moves down into the hole, and the hole is one level higher. As soon as the value above is not larger, or the hole is on top, write x into it.',
      ],
      right: 'The values that moved down were all larger than x, and they kept their order. So on this way, all above x are not larger and all below are larger. For the branches to the side the value above them has only become smaller, or stayed, because everybody on the way moved down. So they are in order as well.',
      use: 'The form you find in most libraries. It saves about half of the writing, which counts when a heap is used millions of times.',
      views: { tree: { type: 'heap', label: 'read as a tree, with a hole' }, way: { type: 'row', label: 'the way from the top to the new place', index: false } },
      *steps({ heap, x }) {
        heap.push(null)
        const last = heap.length - 1, way = wayTo(last)
        let i = last
        const draw = (at, say, tone = {}) => { const only = Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((p) => way.indexOf(p)).filter((q) => q >= 0)])); return { at, say, vars: { x, i }, tree: { cells: heap, tone }, way: { cells: way.map((p) => heap[p]), tone: only } } }
        yield draw('grow', last ? `Make room at place ${last}. See it as a hole, whatever the code puts there, and keep ${x} in your hand. The way from the top to it is sorted: ${way.slice(0, -1).map((p) => heap[p]).join(', ')}.` : `The heap is empty. Make room for ${x} at the top.`, { now: [i], pair: way.slice(0, -1) })
        while (i > 0 && heap[above(i)] > x) {
          const up = above(i), p = heap[up]
          heap[i] = p; heap[up] = null
          const from = i
          i = up
          yield draw(['look', 'down'], `${p} above the hole is larger than ${x}, so it belongs further down. It moves into the hole, and the hole is at place ${up} now.`, { now: [i], pair: [from] })
        }
        const over = i ? heap[above(i)] : null
        heap[i] = x
        yield draw('write', over === null ? `The hole is on top, there is nothing above it. Write ${x} there.` : `${over} above the hole is not larger than ${x}. So this is the place: write ${x} into the hole.`, { good: [i], kept: i ? [above(i)] : [] })
        yield draw('end', last ? `The way is sorted again: ${way.map((p) => heap[p]).join(', ')}. All others stayed where they were.` : 'A single value is always a heap.', { good: way })
        return heap
      },
      code: {
        python: `
def add_to_heap(heap, x):
    heap.append(x)                                        #@ grow
    i = len(heap) - 1
    while i > 0 and heap[(i - 1) // 2] > x:               #@ look
        heap[i] = heap[(i - 1) // 2]                      #@ down
        i = (i - 1) // 2                                  #@ down
    heap[i] = x                                           #@ write
    return heap                                           #@ end
`,
        js: `
function addToHeap(heap, x) {
  let i = heap.push(x) - 1;                               //@ grow
  while (i > 0 && heap[(i - 1) >> 1] > x) {               //@ look
    heap[i] = heap[(i - 1) >> 1];                         //@ down
    i = (i - 1) >> 1;                                     //@ down
  }
  heap[i] = x;                                            //@ write
  return heap;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] addToHeap(int[] heap, int x) {
    int i = heap.length;
    int[] more = Arrays.copyOf(heap, i + 1);              //@ grow
    while (i > 0 && more[(i - 1) / 2] > x) {              //@ look
      more[i] = more[(i - 1) / 2];                        //@ down
      i = (i - 1) / 2;                                    //@ down
    }
    more[i] = x;                                          //@ write
    return more;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> addToHeap(vector<int>& heap, int x) {
  int i = heap.size();
  heap.push_back(x);                                      //@ grow
  while (i > 0 && heap[(i - 1) / 2] > x) {                //@ look
    heap[i] = heap[(i - 1) / 2];                          //@ down
    i = (i - 1) / 2;                                      //@ down
  }
  heap[i] = x;                                            //@ write
  return heap;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes the value at the end and leaves it there',
      js: `
function addToHeap(heap, x) {
  heap.push(x);
  return heap;
}
`,
    },
    {
      name: 'Compares with the neighbour in the list instead of the one above',
      js: `
function addToHeap(heap, x) {
  heap.push(x);
  for (let i = heap.length - 1; i > 0 && heap[i - 1] > heap[i]; i--) [heap[i - 1], heap[i]] = [heap[i], heap[i - 1]];
  return heap;
}
`,
    },
    {
      name: 'Goes up by one level only',
      js: `
function addToHeap(heap, x) {
  const i = heap.push(x) - 1, up = (i - 1) >> 1;
  if (i > 0 && heap[up] > x) [heap[i], heap[up]] = [heap[up], heap[i]];
  return heap;
}
`,
    },
    {
      name: 'Halves the place to go up, as if places began at 1',
      js: `
function addToHeap(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i >> 1] > x) { heap[i] = heap[i >> 1]; heap[i >> 1] = x; i >>= 1; }
  return heap;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the neighbour in the list', text: 'In the list, 10 stands before the new 4. In the tree they have nothing to do with each other. The value above place `i` is at place `(i − 1) / 2`, not at `i − 1`.', wrong: 'Compares with the neighbour in the list instead of the one above', shows: { heap: [2, 5, 3, 9, 7, 8, 6, 12, 10], x: 4 } },
    { title: 'Stopping after one swap', text: 'After a swap the new value has another one above it, and that may be larger too. Go on until the pair is in order or the top is reached.', wrong: 'Goes up by one level only', shows: { heap: [3, 5, 8, 6], x: 1 } },
    { title: 'Mixing up two ways of counting', text: 'If the first place is 1, the way up is `i / 2`. If it is 0, as in most languages, it is `(i − 1) / 2`. For odd places both give the same, so the mistake does not show every time.', wrong: 'Halves the place to go up, as if places began at 1', shows: { heap: [1, 5, 2, 8], x: 3 } },
    { title: 'Leaving the new value at the end', text: 'That is right only when it is not smaller than the one above it. With a small value the heap is broken, and the next one who takes the top gets the wrong call.', wrong: 'Writes the value at the end and leaves it there', shows: { heap: [4], x: 2 } },
    { title: 'Writing the new value on top', text: 'Then all others would have to make room, and the tree has two branches to choose from at every level. From the end there is only one way, because each place has exactly one above it.' },
  ],
  questions: [
    { q: 'Why does the new value begin at the end?', a: 'Because the places below `i` are found by calculation, the list may not have a gap. The end is the only place where one more value fits without moving any other.' },
    { q: 'Is it bad that the list is not sorted afterwards?', a: 'No, that is why it is so quick. A heap promises only one thing, that the smallest value is on top. For that it is enough when each way from the top down is in order.' },
    { q: 'How is a value taken out again?', a: 'The other way round. The top leaves, the last value of the list takes its place, and then it goes down, always changing with the smaller of the two below, until neither of them is smaller. That takes up to two comparisons per level, because there are two ways to choose from.' },
    { q: 'What does it cost on average?', a: 'Much less than log n when values come in at random. Half of the values are on the lowest level and a quarter just above. So most new ones find their place after one or two steps.' },
    { q: 'What changes for a heap with the largest value on top?', a: 'Only the comparison: go up while the value above is smaller. If your language has only a heap for the smallest, you can also put in all numbers with a turned sign.' },
    { q: 'Could I search the way up by halving?', a: 'Yes, because it is sorted. With 16 levels that would be 4 or 5 comparisons instead of up to 15. But the values still have to move down one by one, so it pays off only when comparing is expensive.' },
  ],
  related: ['is-this-list-a-heap', 'turn-a-list-into-a-heap', 'build-a-min-heap'],
}
