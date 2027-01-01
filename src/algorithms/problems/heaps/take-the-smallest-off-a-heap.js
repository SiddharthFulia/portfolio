const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const above = (i) => (i - 1) >> 1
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
const kidsOf = (i, n) => [2 * i + 1, 2 * i + 2].filter((kid) => kid < n)
const smaller = (heap, i) => kidsOf(i, heap.length).reduce((a, b) => (heap[b] < heap[a] ? b : a))

export default {
  rank: 11002,
  title: 'Take the smallest off a heap',
  known: ['sift down', 'bubble down'],
  also: ['heap pop', 'extract min', 'delete the root of a heap', 'heapify down'],
  level: 'easy',
  parts: { heaps: 'build-a-heap' },
  tags: ['heap', 'tree'],
  topics: ['heaps'],
  about: 'The tub that spoils first is on top of the heap, and the cook takes it. Close the gap so that the list is a heap again.',

  task: [
    'A canteen keeps a list `heap` of the tubs in its fridge. Each number says for how many more days a tub is good. The list is read as a tree, with places counted from 0: place 0 is the top, and below place `i` hang the places `2i + 1` and `2i + 2`, as far as the list goes. **No number is smaller than the one directly above it**, so the tub that spoils first is on top.',
    'Now the cook takes that tub. Return the list without its number: one place shorter, without a gap, and with the same rule. Often there are several right lists, and each of them counts. You may change the list you were given.',
  ],
  call: {
    name: 'takeSmallest',
    takes: { heap: { type: 'int[]', label: 'A heap', min: 1, max: 1000000, least: 1, upTo: 100000, most: 12 } },
    gives: 'int[]',
    valid({ heap }) { const i = wrongPlace(heap); return i < 0 ? undefined : `This is no heap: ${heap[i]} at place ${i} is smaller than the ${heap[above(i)]} above it.` },
  },
  same(got, want, { heap }) {
    if (!Array.isArray(got) || got.length !== heap.length - 1 || wrongPlace(got) >= 0) return false
    const a = [...got].sort((p, q) => p - q), b = [...heap].sort((p, q) => p - q).slice(1)
    return a.every((v, i) => v === b[i])
  },
  examples: [
    { in: { heap: [3, 5, 4, 9, 6, 7, 8, 12] }, out: [4, 5, 7, 9, 6, 12, 8], why: 'The 3 is gone. Of the numbers that are left, 4 is the smallest, so it has to be on top. 7 stands above 12 and 8, and 5 above 9 and 6.' },
    { in: { heap: [2, 6, 3] }, out: [3, 6], why: 'Two tubs are left. The smaller number goes on top, the other one hangs below it.' },
    { in: { heap: [1, 1, 8, 2, 9] }, out: [1, 2, 8, 9], why: 'Two tubs are good for one more day. Only one of them is taken, and the other moves up to the top.' },
  ],
  limits: [
    { is: '1 to 100,000 tubs', so: 'A tree of so many numbers has 17 levels. One way from the top to the bottom is all that has to change.' },
    { is: 'Each number between 1 and 1,000,000', so: 'Equal numbers may stand above each other.' },
  ],
  hints: [
    'The list gets one place shorter, and it may not have a gap. So which place has to go, and which number has to find a new home?',
    'Put that number on top for a moment. Everywhere else the rule still holds. Which two numbers do you have to compare it with?',
    'If the number on top is too large, one of its two children goes up. Which one may stand above the other? After that the same question comes up one level lower.',
  ],
  asks: {
    views: { tree: { type: 'heap', label: 'the list, read as a tree' }, list: { type: 'row', label: 'as a list' } },
    *steps({ heap }) {
      const draw = (say, cells, tone = {}) => ({ say, tree: { cells, tone }, list: { cells, tone } })
      yield draw('Eight tubs. The one that spoils first, in 3 days, is on top.', heap, { good: [0] })
      yield draw('The rule: no number is smaller than the one directly above it. Below 4 hang 7 and 8.', heap, { now: [2], pair: [5, 6] })
      yield draw('The cook takes the top one. The tree needs a new top, and the list gets one place shorter.', heap, { gone: [0] })
      yield draw('If all numbers move up by one place, 4 hangs below 5. That breaks the rule.', heap.slice(1), { bad: [0, 1] })
      yield draw('This list is right: the seven other numbers, no gap, and nowhere a smaller one below a larger one.', [4, 5, 7, 9, 6, 12, 8], { good: range(0, 7) })
    },
  },
  hidden: [
    { name: 'A heap of one tub', in: { heap: [5] }, breaks: 'Putting the last number on top again after it was taken. The only tub is the first and the last one, and an empty list is left.' },
    { name: 'Two tubs', in: { heap: [4, 9] }, breaks: 'Looking for children that are no longer there. One number is left, and nothing hangs below it.' },
    { name: 'Three tubs', in: { heap: [1, 2, 3] }, breaks: 'Comparing only where there are two children. 3 comes to the top, and the only number below it is smaller.', catches: ['Stops where only one child is left'] },
    { name: 'The smaller child hangs on the right', in: { heap: [1, 4, 2, 8, 9, 5] }, breaks: 'Swapping with the first child that is smaller. 4 is smaller than 5, but then it stands above the 2.', catches: ['Sinks to the first child that is smaller', 'Sinks to the larger child'] },
    { name: 'A lone child far down', in: { heap: [1, 2, 8, 4, 9, 9, 9, 5, 9] }, breaks: 'Stopping one level too early. The last parent has a left child only, and 9 has to sink below this 5 as well.', catches: ['Stops where only one child is left', 'Sinks only one step'] },
    { name: 'The last number belongs far up', in: { heap: [1, 2, 3, 20, 30, 4, 5, 40, 50, 60, 70, 6] }, breaks: 'Putting the last number into a gap at the bottom and leaving it there. 6 would hang below 40.', catches: ['Fills the gap at the bottom and never looks up'] },
    { name: 'All equal', in: { heap: [6, 6, 6, 6, 6, 6] }, breaks: 'Taking away every tub with the smallest number. Only one of the six is taken.' },
    { name: 'Smallest and largest numbers', in: { heap: [1, 1, 1000000, 1, 1000000, 1000000, 1000000, 1000000] }, breaks: 'Stopping after one step. The last number has to sink as deep as it can.', catches: ['Sinks only one step'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Mistakes that only show far down in the tree, at the last level or where a place has one child.', catches: ['Moves everything one place up'] },
    { name: 'Largest size, sorted', size: 100000, make: 'worst', breaks: 'Stopping too early: the last number is the largest of all and has to sink through all levels.', catches: ['Sinks only one step'] },
  ],
  random(r, n = r.int(1, 11)) { return { heap: makeHeap(r.ints(n, 1, n > 11 ? 1000000 : r.pick([6, 20, 40]))) } },
  worst: (n) => ({ heap: range(1, n + 1) }),

  approaches: [
    {
      id: 'sort-the-rest',
      name: 'Sort what is left',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 100,000 numbers takes about 1.7 million comparisons, although 99,999 of them were in good order already.',
      idea: [
        'Leave out the number on top and write down all others. In that order the rule can be broken, because everybody has moved to another place.',
        'But a sorted list is always a heap. So sort the numbers that are left.',
      ],
      right: 'The place above place `i` has a smaller number than `i`, so in a sorted list it holds a number that is not larger. That is the rule, at every place. Nothing was lost either, because sorting only moves the numbers.',
      use: 'When you need the numbers in order anyway. For a single tub it is far too much work.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, list: { type: 'row', label: 'as a list' } },
      *steps({ heap }) {
        const draw = (at, say, cells, tone = {}) => ({ at, say, vars: {}, tree: { cells, tone }, list: { cells, tone } })
        yield draw([], `${heap[0]} is on top, so it is the smallest. The cook takes it.`, heap, { gone: [0] })
        const rest = heap.slice(1), wrong = wrongPlace(rest), sorted = [...rest].sort((a, b) => a - b), n = rest.length
        if (!n) { yield draw(['rest', 'end'], 'Nothing is left. The answer is an empty list.', rest); return rest }
        yield draw('rest', `Write down the others as they stand. ${wrong < 0 ? 'Here the rule even holds by luck.' : `Now ${rest[wrong]} hangs below ${rest[above(wrong)]}, and that is wrong.`}`, rest, wrong < 0 ? {} : { bad: [above(wrong), wrong] })
        yield draw('sort', 'Sort them. Each number now stands behind all that are smaller.', sorted, { now: range(0, n) })
        yield draw('end', n > 1 ? 'The number above a place always stands further to the left, so it is not larger. The list is a heap.' : 'One number alone is a heap.', sorted, { good: range(0, n) })
        return sorted
      },
      code: {
        python: `
def take_smallest(heap):
    rest = heap[1:]                                      #@ rest
    rest.sort()                                          #@ sort
    return rest                                          #@ end
`,
        js: `
function takeSmallest(heap) {
  const rest = heap.slice(1);                            //@ rest
  rest.sort((a, b) => a - b);                            //@ sort
  return rest;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takeSmallest(int[] heap) {
    int[] rest = Arrays.copyOfRange(heap, 1, heap.length);   //@ rest
    Arrays.sort(rest);                                   //@ sort
    return rest;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> takeSmallest(const vector<int>& heap) {
  vector<int> rest(heap.begin() + 1, heap.end());        //@ rest
  sort(rest.begin(), rest.end());                        //@ sort
  return rest;                                           //@ end
}
`,
      },
    },
    {
      id: 'move-the-gap-down',
      name: 'Move the gap down, then fill it',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The gap sinks through at most 16 levels with one comparison for each. The last number then rises, mostly by no step at all. A Java array cannot get shorter, so there the rest is copied once.',
      idea: [
        'After the 3 is gone there is a gap on top. The smaller of the two numbers below may fill it, because it is not larger than the other one. Then the gap is one level lower.',
        'Go on like this until nothing hangs below the gap. But a gap in the middle of the list is not allowed. So put the last number of the list into it, and the list ends one place earlier.',
        'This number comes from another branch. It can be smaller than the one above it, and then it has to rise like a new number.',
      ],
      right: 'Each number that moves up stands above its brother, which is not smaller, and above what hung below it before. So while the gap sinks, the rule holds everywhere else. When the last number lands in the gap, nothing hangs below it, and only the pair with the number above can be wrong. Rising repairs exactly that.',
      use: 'When comparing is expensive. The heap of Python works this way, because the last number nearly always belongs far down.',
      views: { tree: { type: 'heap', label: 'read as a tree, • is the gap' }, list: { type: 'row', label: 'as a list' } },
      *steps({ heap }) {
        const draw = (at, say, vars, tone = {}, gap = -1, cells = heap.map((v, i) => (i === gap ? '•' : v))) => ({ at, say, vars, tree: { cells, tone }, list: { cells, tone } })
        const top = heap[0], full = [...heap], last = heap.pop()
        yield { ...draw('last', heap.length ? `${top} is taken. The list ends one place earlier, so keep its last number ${last} in your hand.` : `${top} is taken, and nothing is left.`, {}, { gone: [0], ...(heap.length ? { now: [heap.length] } : {}) }, -1, full) }
        if (!heap.length) { yield draw('empty', 'The answer is an empty list.', {}); return heap }
        let i = 0
        for (let first = true; 2 * i + 1 < heap.length; first = false) {
          const kids = kidsOf(i, heap.length), child = smaller(heap, i), up = heap[child], [a, b] = kids.map((kid) => heap[kid])
          const told = b === undefined ? `Only ${up} hangs below the gap. It moves up.` : a === b ? `Both numbers below the gap are ${up}. The left one moves up.` : `${up} is the smaller one of ${a} and ${b}. It may stand above both, so it moves up.`
          heap[i] = up
          yield draw([...(first ? ['gap'] : []), 'look', 'pull'], told, { i: child }, { now: [child], pair: [i] }, child)
          i = child
        }
        const landed = i, lonely = heap.length === 1
        heap[i] = last
        yield draw([...(lonely ? ['gap'] : []), 'fill'], `Nothing hangs below the gap. Put the ${last} from your hand into it.`, { i }, { now: [i] })
        while (i > 0 && heap[i] < heap[above(i)]) {
          const up = above(i)
          ;[heap[i], heap[up]] = [heap[up], heap[i]]
          yield draw('rise', `${last} is smaller than the ${heap[i]} above it. Swap the two.`, { i: up }, { now: [up], pair: [i] })
          i = up
        }
        yield draw('end', `${i === 0 ? `${last} is on top` : `${last} is not smaller than the ${heap[above(i)]} above it`}${landed === i && i ? ', so it stays' : ''}. The list is a heap again.`, { i }, { good: range(0, heap.length) })
        return heap
      },
      code: {
        python: `
def take_smallest(heap):
    last = heap.pop()                                    #@ last
    if not heap:
        return heap                                      #@ empty
    i = 0                                                #@ gap
    while 2 * i + 1 < len(heap):                         #@ look
        child = 2 * i + 1                                #@ look
        if child + 1 < len(heap) and heap[child + 1] < heap[child]:   #@ look
            child += 1
        heap[i] = heap[child]                            #@ pull
        i = child                                        #@ pull
    heap[i] = last                                       #@ fill
    while i > 0 and heap[i] < heap[(i - 1) // 2]:
        up = (i - 1) // 2                                #@ rise
        heap[i], heap[up] = heap[up], heap[i]            #@ rise
        i = up                                           #@ rise
    return heap                                          #@ end
`,
        js: `
function takeSmallest(heap) {
  const last = heap.pop();                               //@ last
  if (heap.length === 0) return heap;                    //@ empty
  let i = 0;                                             //@ gap
  while (2 * i + 1 < heap.length) {                      //@ look
    let child = 2 * i + 1;                               //@ look
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;   //@ look
    heap[i] = heap[child];                               //@ pull
    i = child;                                           //@ pull
  }
  heap[i] = last;                                        //@ fill
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;                             //@ rise
    [heap[i], heap[up]] = [heap[up], heap[i]];           //@ rise
    i = up;                                              //@ rise
  }
  return heap;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takeSmallest(int[] heap) {
    int n = heap.length - 1, last = heap[n];             //@ last
    int[] rest = Arrays.copyOf(heap, n);                 //@ last
    if (n == 0) return rest;                             //@ empty
    int i = 0;                                           //@ gap
    while (2 * i + 1 < n) {                              //@ look
      int child = 2 * i + 1;                             //@ look
      if (child + 1 < n && rest[child + 1] < rest[child]) child++;   //@ look
      rest[i] = rest[child];                             //@ pull
      i = child;                                         //@ pull
    }
    rest[i] = last;                                      //@ fill
    while (i > 0 && rest[i] < rest[(i - 1) / 2]) {
      int up = (i - 1) / 2;                              //@ rise
      rest[i] = rest[up];                                //@ rise
      rest[up] = last;                                   //@ rise
      i = up;                                            //@ rise
    }
    return rest;                                         //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> takeSmallest(vector<int> heap) {
  int last = heap.back();                                //@ last
  heap.pop_back();                                       //@ last
  int n = heap.size(), i = 0;
  if (n == 0) return heap;                               //@ empty
  while (2 * i + 1 < n) {                                //@ gap look
    int child = 2 * i + 1;                               //@ look
    if (child + 1 < n && heap[child + 1] < heap[child]) child++;   //@ look
    heap[i] = heap[child];                               //@ pull
    i = child;                                           //@ pull
  }
  heap[i] = last;                                        //@ fill
  while (i > 0 && heap[i] < heap[(i - 1) / 2]) {
    int up = (i - 1) / 2;                                //@ rise
    swap(heap[i], heap[up]);                             //@ rise
    i = up;                                              //@ rise
  }
  return heap;                                           //@ end
}
`,
      },
    },
    {
      id: 'sink-the-last',
      name: 'Put the last number on top and let it sink',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Two comparisons for each level, and 99,999 numbers have 17 levels. That makes at most 32 comparisons. In Java the shorter list is copied once, because an array keeps its length.',
      idea: [
        'The list ends one place earlier, so the last number loses its place. At the top a number is missing. Put the one where the other was.',
        'Now only the top can break the rule. If one of its children is smaller, the **smaller of the two** goes up, because it may stand above its brother. The large number comes down one level, and there the same question waits.',
        'Stop when no child is smaller, or when nothing hangs below any more.',
      ],
      right: 'At every moment there is one number only that can be larger than something below it. After a swap the smaller child stands above its brother and above the large number, so that place is in order for good. All other branches have not been touched. At the latest on the lowest level there is nothing left to compare, and then no pair is wrong.',
      use: 'The usual way. Every step of a priority queue that takes something out is made like this.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, list: { type: 'row', label: 'as a list' } },
      *steps({ heap }) {
        const draw = (at, say, vars, tone = {}, cells = [...heap]) => ({ at, say, vars, tree: { cells, tone }, list: { cells, tone } })
        const top = heap[0], full = [...heap], last = heap.pop(), n = heap.length
        yield draw('last', n ? `${top} is taken. The list ends one place earlier, so its last number ${last} needs a new place.` : `${top} is taken, and nothing is left.`, {}, { gone: [0], ...(n ? { now: [n] } : {}) }, full)
        if (!n) { yield draw('empty', 'The answer is an empty list.', {}); return heap }
        heap[0] = last
        yield draw('top', `${last} goes to the top, where a number is missing. ${n > 1 ? 'Only there can the rule be broken now.' : ''}`.trim(), { i: 0 }, { now: [0] })
        let i = 0
        const done = []
        while (2 * i + 1 < n) {
          const kids = kidsOf(i, n), child = smaller(heap, i), up = heap[child]
          if (up >= last) {
            yield draw(['look', 'stay'], `Below ${last} ${kids.length > 1 ? `hang ${heap[kids[0]]} and ${heap[kids[1]]}. Neither is smaller` : `hangs only ${up}. It is not smaller`}, so ${last} stays.`, { i }, { now: [i], pair: kids })
            break
          }
          yield draw('look', `Below ${last} ${kids.length > 1 ? `hang ${heap[kids[0]]} and ${heap[kids[1]]}. ${up} may stand above both of the others` : `hangs only ${up}, and it is smaller`}.`, { i }, { bad: [i], now: [child], pair: kids.filter((kid) => kid !== child) })
          ;[heap[i], heap[child]] = [heap[child], heap[i]]
          done.push(i)
          yield draw('sink', `${up} goes up, ${last} comes down. ${i ? `Place ${i}, counted from 0,` : 'The top'} is in order for good.`, { i: child }, { now: [child], kept: [...done] })
          i = child
        }
        yield draw('end', `${2 * i + 1 < n ? '' : `Nothing hangs below ${last}. `}No number is smaller than the one above it: the list is a heap again.`, { i }, { good: range(0, n) })
        return heap
      },
      code: {
        python: `
def take_smallest(heap):
    last = heap.pop()                                    #@ last
    if not heap:
        return heap                                      #@ empty
    heap[0] = last                                       #@ top
    i = 0                                                #@ top
    while 2 * i + 1 < len(heap):                         #@ look
        child = 2 * i + 1                                #@ look
        if child + 1 < len(heap) and heap[child + 1] < heap[child]:   #@ look
            child += 1
        if heap[child] >= heap[i]:                       #@ look
            break                                        #@ stay
        heap[i], heap[child] = heap[child], heap[i]      #@ sink
        i = child                                        #@ sink
    return heap                                          #@ end
`,
        js: `
function takeSmallest(heap) {
  const last = heap.pop();                               //@ last
  if (heap.length === 0) return heap;                    //@ empty
  heap[0] = last;                                        //@ top
  let i = 0;                                             //@ top
  while (2 * i + 1 < heap.length) {                      //@ look
    let child = 2 * i + 1;                               //@ look
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;   //@ look
    if (heap[child] >= heap[i]) break;                   //@ look stay
    [heap[i], heap[child]] = [heap[child], heap[i]];     //@ sink
    i = child;                                           //@ sink
  }
  return heap;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takeSmallest(int[] heap) {
    int n = heap.length - 1, last = heap[n];             //@ last
    int[] rest = Arrays.copyOf(heap, n);                 //@ last
    if (n == 0) return rest;                             //@ empty
    rest[0] = last;                                      //@ top
    int i = 0;                                           //@ top
    while (2 * i + 1 < n) {                              //@ look
      int child = 2 * i + 1;                             //@ look
      if (child + 1 < n && rest[child + 1] < rest[child]) child++;   //@ look
      if (rest[child] >= rest[i]) break;                 //@ look stay
      rest[i] = rest[child];                             //@ sink
      rest[child] = last;                                //@ sink
      i = child;                                         //@ sink
    }
    return rest;                                         //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> takeSmallest(vector<int> heap) {
  int last = heap.back(), i = 0;                         //@ last
  heap.pop_back();                                       //@ last
  int n = heap.size();
  if (n == 0) return heap;                               //@ empty
  heap[0] = last;                                        //@ top
  while (2 * i + 1 < n) {                                //@ look
    int child = 2 * i + 1;                               //@ look
    if (child + 1 < n && heap[child + 1] < heap[child]) child++;   //@ look
    if (heap[child] >= heap[i]) break;                   //@ look stay
    swap(heap[i], heap[child]);                          //@ sink
    i = child;                                           //@ sink
  }
  return heap;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves everything one place up',
      js: `
function takeSmallest(heap) {
  return heap.slice(1);
}
`,
    },
    {
      name: 'Sinks to the first child that is smaller',
      js: `
function takeSmallest(heap) {
  const last = heap.pop();
  if (heap.length === 0) return heap;
  heap[0] = last;
  let i = 0;
  while (true) {
    const left = 2 * i + 1, right = 2 * i + 2;
    let child;
    if (left < heap.length && heap[left] < heap[i]) child = left;
    else if (right < heap.length && heap[right] < heap[i]) child = right;
    else return heap;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
    },
    {
      name: 'Sinks to the larger child',
      js: `
function takeSmallest(heap) {
  const last = heap.pop();
  if (heap.length === 0) return heap;
  heap[0] = last;
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] >= heap[i]) break;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
  return heap;
}
`,
    },
    {
      name: 'Sinks only one step',
      js: `
function takeSmallest(heap) {
  const last = heap.pop();
  if (heap.length === 0) return heap;
  heap[0] = last;
  let child = 1;
  if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
  if (child < heap.length && heap[child] < heap[0]) {
    [heap[0], heap[child]] = [heap[child], heap[0]];
  }
  return heap;
}
`,
    },
    {
      name: 'Stops where only one child is left',
      js: `
function takeSmallest(heap) {
  const last = heap.pop();
  if (heap.length === 0) return heap;
  heap[0] = last;
  let i = 0;
  while (2 * i + 2 < heap.length) {
    const left = 2 * i + 1, right = left + 1;
    const child = heap[right] < heap[left] ? right : left;
    if (heap[child] >= heap[i]) break;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
  return heap;
}
`,
    },
    {
      name: 'Fills the gap at the bottom and never looks up',
      js: `
function takeSmallest(heap) {
  const last = heap.pop();
  if (heap.length === 0) return heap;
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = last;
  return heap;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting all numbers move up by one', text: 'The list stays without a gap, but every number gets another place in the tree, with other neighbours above and below. From [2, 6, 3] that makes [6, 3], and the smaller number hangs below.', wrong: 'Moves everything one place up', shows: { heap: [2, 6, 3] } },
    { title: 'Taking the first child that is smaller', text: 'Both children can be smaller than the number that sinks. Only the smaller of them may go up, because it stands above the other one afterwards.', wrong: 'Sinks to the first child that is smaller', shows: { heap: [3, 5, 4, 9, 6, 7, 8, 12] } },
    { title: 'Forgetting a place with one child', text: 'If the list has an even number of places, the last parent has a left child and no right one. A loop that asks for both children stops one step too early there.', wrong: 'Stops where only one child is left', shows: { heap: [1, 2, 9] } },
    { title: 'Filling the gap without looking up', text: 'The last number comes from another branch. It can be smaller than the numbers that have just moved up on this one, and then it has to rise.', wrong: 'Fills the gap at the bottom and never looks up', shows: { heap: [1, 2, 3, 8, 9, 4] } },
  ],
  questions: [
    { q: 'Why the last number and not one of the children?', a: 'If a child goes up, the gap is only one level lower, and somewhere in the list it stays. The last place is the only one that can disappear without leaving a gap. So its number has to move in any case.' },
    { q: 'Can the last number go up again after it has sunk?', a: 'No. Every number that passed it on the way was smaller, so nothing above it is larger. Only when you move the gap down first does the number have to look upwards.' },
    { q: 'How do I take the k smallest numbers?', a: 'Do the same k times. That costs k times a way through the tree, so about k · log n steps. For all n numbers it is a way to sort.' },
    { q: 'What changes for a heap with the largest number on top?', a: 'Only the comparisons turn round: the larger child goes up, and the number sinks as long as a child is larger than it.' },
  ],
  related: ['put-a-value-into-a-heap', 'build-a-min-heap', 'sort-with-a-heap', 'turn-a-list-into-a-heap', 'is-this-list-a-heap'],
}
