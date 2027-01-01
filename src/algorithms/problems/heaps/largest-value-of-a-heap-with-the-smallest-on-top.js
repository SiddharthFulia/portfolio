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
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
// The places that can hold the largest number, with the largest one among them
const ends = (heap) => { const places = range(heap.length >> 1, heap.length); return places.filter((i) => heap[i] === Math.max(...places.map((k) => heap[k]))) }

export default {
  rank: 11003,
  title: 'Largest value of a heap with the smallest on top',
  also: ['maximum of a min heap', 'find the max in a min heap', 'leaves of a heap', 'number of leaves in a binary heap'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { heaps: 'build-a-heap' },
  tags: ['heap', 'tree'],
  topics: ['heaps'],
  about: 'A phone keeps its alarms in a heap with the next one on top. Find out when the last one rings, and where in the list it can be.',

  task: [
    'A phone keeps its alarms in a list `heap`. Each number says in how many minutes an alarm rings. The list is read as a tree with places counted from 0: below place `i` hang the places `2i + 1` and `2i + 2`, as far as the list goes. No alarm rings before the one directly above it, so the next one is always on top.',
    'You want to know when the **last** alarm rings. Return two numbers: the largest number of the list, and how many of its places can hold the last alarm. For the second number only the length of the list counts. Take it that all alarms ring at different times, and count the places at which the last one could then stand.',
  ],
  call: {
    name: 'lastAlarm',
    takes: { heap: { type: 'int[]', label: 'Alarms, a heap', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 12 } },
    gives: 'int[]',
    valid({ heap }) { const i = wrongPlace(heap); return i < 0 ? undefined : `This is no heap: ${heap[i]} at place ${i} is smaller than the ${heap[above(i)]} above it.` },
  },
  examples: [
    { in: { heap: [5, 20, 10, 25, 40, 60, 15, 30, 45] }, out: [60, 5], why: 'The last alarm rings in 60 minutes. With nine places it can stand at the places 4 to 8, counted from 0. Below each of the others hangs an alarm that rings later.' },
    { in: { heap: [3, 8, 5, 9] }, out: [9, 2], why: 'The last alarm could be at place 3, as here, or at place 2, both counted from 0.' },
    { in: { heap: [7, 7, 7] }, out: [7, 2], why: 'All three ring together. The second number only depends on the length: with different times the last one would hang on the left or on the right, never on top.' },
  ],
  limits: [
    { is: '1 to 100,000 alarms', so: 'One walk through the list is fast. Taking off the top 99,999 times would cost about 30 times as much.' },
    { is: 'Each alarm in 0 to 1,000,000,000 minutes', so: 'The smallest number is on top. All the heap says about the largest one is where it cannot be.' },
  ],
  hints: [
    'Take any place that has another one below it. Can the last alarm be there, if all alarms ring at different times?',
    'So you look for the places with nothing below them. Draw a tree with nine places and mark them. Do they all lie on the same level?',
    'The very last place of the list hangs below the last parent. What is the number of this parent, and what do all the places behind it have in common?',
  ],
  asks: {
    views: { tree: { type: 'heap', label: 'the alarms, read as a tree' }, list: { type: 'row', label: 'as a list' } },
    *steps({ heap }) {
      const draw = (say, tone = {}) => ({ say, tree: { cells: heap, tone }, list: { cells: heap, tone } })
      yield draw('Nine alarms. The next one, in 5 minutes, is on top.', { good: [0] })
      yield draw('The rule: no alarm rings before the one directly above it. 25 and 40 hang below 20.', { now: [1], pair: [3, 4] })
      yield draw('The last place of the list holds 45. That is not the last alarm.', { bad: [8] })
      yield draw('The last one rings in 60 minutes. It stands in the middle of the list.', { good: [5] })
      yield draw('In a list of nine places it can stand at five of them. So the answer is 60 and 5.', { good: [5] })
    },
  },
  hidden: [
    { name: 'One alarm', in: { heap: [12] }, breaks: 'Leaving out the top without a second thought. With one alarm the top is also the end.', catches: ['Begins one place too late'] },
    { name: 'Two alarms', in: { heap: [4, 4] }, breaks: 'Counting how often the largest number occurs. 4 stands there twice, but with two different times only the lower place can hold the last one.', catches: ['Counts how often the largest number occurs'] },
    { name: 'The first place without a child', in: { heap: [1, 2, 3, 50, 4, 5, 6] }, breaks: 'Beginning the search one place too late. With seven places it has to begin at the fourth.', catches: ['Begins one place too late', 'Takes the last place'] },
    { name: 'One level above the lowest', in: { heap: [2, 9, 4, 10, 11, 80, 70, 12] }, breaks: 'Searching the lowest level only. It holds nothing but 12. The 80 stands one level higher and has no children either.', catches: ['Looks only at the lowest level'] },
    { name: 'Hidden below a small number', in: { heap: [1, 30, 2, 31, 32, 3, 99] }, breaks: 'Going down to the larger child each time. The way leads over 30, but 99 hangs below the small 2.', catches: ['Follows the larger child down'] },
    { name: 'All at once', in: { heap: [0, 0, 0, 0, 0, 0] }, breaks: 'A start value above 0, or counting equal numbers in place of places.', catches: ['Counts how often the largest number occurs', 'Counts every place'] },
    { name: 'The largest number there can be', in: { heap: [0, 1000000000, 7, 1000000000] }, breaks: 'Searching for the largest number with a start value that is too large or too small for the limits.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Following one branch. In so large a tree the largest number nearly never lies at the end of the way.', catches: ['Follows the larger child down', 'Takes the last place'] },
    { name: 'Largest size, the last alarm far ahead', size: 99999, make: (r, n) => ({ heap: range(0, n).map((i) => (i === n >> 1 ? 1000000000 : i)) }), want: ({ heap }) => [1000000000, heap.length - (heap.length >> 1)], breaks: 'Beginning one place too late. The last alarm stands exactly at the first place without a child.', catches: ['Begins one place too late', 'Takes the last place'] },
  ],
  random(r, n = r.int(1, 12)) { return { heap: makeHeap(r.ints(n, 0, n > 12 ? 1000000000 : r.pick([3, 20, 60]))) } },
  worst: (n) => ({ heap: range(0, n) }),

  approaches: [
    {
      id: 'every-place',
      name: 'Look at every place',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each place is looked at once, with one comparison for the number and one for the question whether something hangs below.',
      idea: [
        'Walk through the whole list and keep the largest number, as in any other list.',
        'On the way ask at each place whether another one hangs below it. Below place `i` the first one is `2i + 1`. If the list does not go that far, nothing hangs there, and the last alarm can stand at this place. Count it.',
      ],
      right: 'All numbers are looked at, so the largest is among them. Where something hangs below, a later alarm follows if all times are different, and the last one cannot be there. Where nothing hangs below, it can: make this number as large as you like, and the list is still a heap, because only the pair with the place above is concerned.',
      use: 'If you do not know that the list is a heap, or for a quick check.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, list: { type: 'row', label: 'as a list' } },
      *steps({ heap }) {
        const n = heap.length, leaves = [], draw = (at, say, vars, tone) => ({ at, say, vars, tree: { cells: heap, tone }, list: { cells: heap, tone } })
        let largest = heap[0], places = 0
        yield draw('begin', `Begin with ${largest}, the number on top, as the largest so far. No place is counted yet.`, { largest, places }, { now: [0] })
        for (let i = 0; i < n; i++) {
          const more = heap[i] > largest, leaf = 2 * i + 1 >= n
          if (more) largest = heap[i]
          if (leaf) { places++; leaves.push(i) }
          yield draw(['look', ...(more ? ['larger'] : []), ...(leaf ? ['count'] : [])], `${more ? `${heap[i]} is the largest so far.` : i ? `${heap[i]} is not larger than ${largest}.` : `${heap[i]} is on top.`} ${leaf ? `Nothing hangs below ${i ? 'it' : 'this place'}, so this place counts.` : `${heap[2 * i + 1]} hangs below it, so the last one cannot be here.`}`, { largest, places }, { now: [i], good: leaves.filter((x) => x !== i), gone: range(0, i).filter((x) => 2 * x + 1 < n), ...(leaf ? {} : { pair: [2 * i + 1] }) })
        }
        yield draw('end', `The largest number is ${largest}, and ${many(places, 'place')} can hold the last alarm.`, { largest, places }, { good: leaves, gone: range(0, n >> 1) })
        return [largest, places]
      },
      code: {
        python: `
def last_alarm(heap):
    largest, places = heap[0], 0                         #@ begin
    for i in range(len(heap)):                           #@ look
        if heap[i] > largest:                            #@ look
            largest = heap[i]                            #@ larger
        if 2 * i + 1 >= len(heap):                       #@ look
            places += 1                                  #@ count
    return [largest, places]                             #@ end
`,
        js: `
function lastAlarm(heap) {
  let largest = heap[0], places = 0;                     //@ begin
  for (let i = 0; i < heap.length; i++) {                //@ look
    if (heap[i] > largest) {                             //@ look
      largest = heap[i];                                 //@ larger
    }
    if (2 * i + 1 >= heap.length) {                      //@ look
      places++;                                          //@ count
    }
  }
  return [largest, places];                              //@ end
}
`,
        java: `
class Solution {
  static int[] lastAlarm(int[] heap) {
    int largest = heap[0], places = 0;                   //@ begin
    for (int i = 0; i < heap.length; i++) {              //@ look
      if (heap[i] > largest) {                           //@ look
        largest = heap[i];                               //@ larger
      }
      if (2 * i + 1 >= heap.length) {                    //@ look
        places++;                                        //@ count
      }
    }
    return new int[] {largest, places};                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lastAlarm(const vector<int>& heap) {
  int n = heap.size(), largest = heap[0], places = 0;    //@ begin
  for (int i = 0; i < n; i++) {                          //@ look
    if (heap[i] > largest) {                             //@ look
      largest = heap[i];                                 //@ larger
    }
    if (2 * i + 1 >= n) {                                //@ look
      places++;                                          //@ count
    }
  }
  return {largest, places};                              //@ end
}
`,
      },
    },
    {
      id: 'only-the-second-half',
      name: 'Look at the second half only',
      time: 'O(n)', space: 'O(1)',
      cost: 'Half of the list, 50,000 places of 100,000. More is not possible: each of these places could hide the last alarm, so each has to be looked at.',
      idea: [
        'A place with something below it cannot hold the last alarm. Which places are that? The last place of the list hangs below the last parent, and behind this parent nobody has children any more.',
        'With `n` places, counted from 0, the last one is `n - 1`, and its parent is `n / 2 - 1`, rounded down. So the places without children begin at `n / 2`, rounded down, and go on to the end.',
        'Search for the largest number there. How many places there are is the second answer.',
      ],
      right: 'Place `i` has something below it exactly if `2i + 1` is smaller than `n`, and that is so for the places before `n / 2`, rounded down. Below each of them hangs a number that is not smaller, and below that one perhaps another. Following them always ends at a place without children. So one of these holds the largest number, and no other place needs a look.',
      use: 'Always, when you have a heap with the smallest on top and still ask for the largest. If you need that often, keep a second heap with the largest on top.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, list: { type: 'row', label: 'as a list' } },
      *steps({ heap }) {
        const n = heap.length, first = n >> 1, gone = range(0, first), draw = (at, say, vars, tone) => ({ at, say, vars, tree: { cells: heap, tone }, list: { cells: heap, tone } })
        if (n > 1) {
          yield draw([], `Any number with something below it is out: ${heap[1]} hangs below ${heap[0]}, so ${heap[0]} is not the last alarm.`, {}, { bad: [0], pair: n > 2 ? [1, 2] : [1] })
          yield draw([], `The last place, ${n - 1} counted from 0, hangs below place ${above(n - 1)}. This is the last parent.`, {}, { now: [n - 1], pair: [above(n - 1)] })
        } else yield draw([], 'There is one place, and nothing hangs below it.', {}, { now: [0] })
        let largest = heap[first]
        yield draw('first', `${first ? `${first === 1 ? 'Place 0 is' : `The places 0 to ${first - 1} are`} out. ` : ''}Begin at place ${first}, with ${largest} as the largest so far.`, { first, largest }, { gone, now: [first] })
        for (let i = first + 1; i < n; i++) {
          const more = heap[i] > largest, old = largest
          if (more) largest = heap[i]
          yield draw(['look', ...(more ? ['larger'] : [])], more ? `${heap[i]} is larger than ${old}. Keep it.` : `${heap[i]} is not larger than ${largest}.`, { first, largest }, { gone, now: [i], good: range(first, n).filter((k) => k < i && heap[k] === largest) })
        }
        yield draw('end', `The last alarm rings in ${many(largest, 'minute')}, and it was ${n - first === 1 ? 'the one place' : `one of ${n - first} places`} without anything below.`, { first, largest }, { gone, good: ends(heap) })
        return [largest, n - first]
      },
      code: {
        python: `
def last_alarm(heap):
    first = len(heap) // 2                               #@ first
    largest = heap[first]                                #@ first
    for i in range(first + 1, len(heap)):                #@ look
        if heap[i] > largest:                            #@ look
            largest = heap[i]                            #@ larger
    return [largest, len(heap) - first]                  #@ end
`,
        js: `
function lastAlarm(heap) {
  const first = heap.length >> 1;                        //@ first
  let largest = heap[first];                             //@ first
  for (let i = first + 1; i < heap.length; i++) {        //@ look
    if (heap[i] > largest) {                             //@ look
      largest = heap[i];                                 //@ larger
    }
  }
  return [largest, heap.length - first];                 //@ end
}
`,
        java: `
class Solution {
  static int[] lastAlarm(int[] heap) {
    int first = heap.length / 2;                         //@ first
    int largest = heap[first];                           //@ first
    for (int i = first + 1; i < heap.length; i++) {      //@ look
      if (heap[i] > largest) {                           //@ look
        largest = heap[i];                               //@ larger
      }
    }
    return new int[] {largest, heap.length - first};     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lastAlarm(const vector<int>& heap) {
  int n = heap.size(), first = n / 2;                    //@ first
  int largest = heap[first];                             //@ first
  for (int i = first + 1; i < n; i++) {                  //@ look
    if (heap[i] > largest) {                             //@ look
      largest = heap[i];                                 //@ larger
    }
  }
  return {largest, n - first};                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the last place',
      js: `
function lastAlarm(heap) {
  const n = heap.length;
  return [heap[n - 1], n - (n >> 1)];
}
`,
    },
    {
      name: 'Follows the larger child down',
      js: `
function lastAlarm(heap) {
  const n = heap.length;
  let i = 0;
  while (2 * i + 1 < n) {
    const left = 2 * i + 1, right = left + 1;
    i = right < n && heap[right] > heap[left] ? right : left;
  }
  return [heap[i], n - (n >> 1)];
}
`,
    },
    {
      name: 'Looks only at the lowest level',
      js: `
function lastAlarm(heap) {
  let start = 0;
  while (2 * start + 1 < heap.length) start = 2 * start + 1;
  let largest = heap[start];
  for (let i = start; i < heap.length; i++) largest = Math.max(largest, heap[i]);
  return [largest, heap.length - start];
}
`,
    },
    {
      name: 'Begins one place too late',
      js: `
function lastAlarm(heap) {
  const first = Math.ceil(heap.length / 2);
  let largest = heap[0];
  for (let i = first; i < heap.length; i++) largest = Math.max(largest, heap[i]);
  return [largest, heap.length - first];
}
`,
    },
    {
      name: 'Counts every place',
      js: `
function lastAlarm(heap) {
  let largest = heap[0];
  for (const x of heap) largest = Math.max(largest, x);
  return [largest, heap.length];
}
`,
    },
    {
      name: 'Counts how often the largest number occurs',
      js: `
function lastAlarm(heap) {
  let largest = heap[0], places = 0;
  for (const x of heap) largest = Math.max(largest, x);
  for (const x of heap) if (x === largest) places++;
  return [largest, places];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a heap for a sorted list', text: 'In a sorted list the largest number stands at the end. In a heap only the way from the top down to each place is in order. Brothers and cousins stand in any order, and so does the last level.', wrong: 'Takes the last place', shows: { heap: [5, 20, 10, 25, 40, 60, 15, 30, 45] } },
    { title: 'Going down to the larger child', text: 'The larger of two children says nothing about what hangs below its brother. Under a small number there can be the largest of all.', wrong: 'Follows the larger child down', shows: { heap: [1, 30, 2, 31, 32, 3, 99] } },
    { title: 'Searching the lowest level only', text: 'If the lowest level is not full, some places one level higher have no children either. They come first in the second half of the list.', wrong: 'Looks only at the lowest level', shows: { heap: [3, 8, 5, 9] } },
    { title: 'Rounding up instead of down', text: 'With an odd number of places the one in the middle has no children any more. Who begins behind it misses it, and with one alarm nothing at all is left to look at.', wrong: 'Begins one place too late', shows: { heap: [1, 2, 3, 50, 4, 5, 6] } },
  ],
  questions: [
    { q: 'Can this be faster than one walk through half of the list?', a: 'No. Leave out one place without children, and its number could be the largest without anything else in the list showing it. So each of them has to be looked at, and that is half of all.' },
    { q: 'Then what is a heap good for?', a: 'For one end only. It gives the smallest number at once and repairs itself quickly after a change. For the largest, or for a number somewhere in between, it is hardly better than a list without order.' },
    { q: 'How do I get the smallest and the largest at any time?', a: 'Keep two heaps, one for each end, and mark what has been taken out of the other one. A balanced search tree does it as well, with one structure for both ends.' },
    { q: 'Where can the second smallest number be?', a: 'Directly below the top, on the left or on the right. In general the k-th smallest lies on one of the first k levels, because every number above it comes earlier in the order.' },
  ],
  related: ['parents-and-children-in-a-list', 'is-this-list-a-heap', 'take-the-smallest-off-a-heap', 'k-th-largest-in-a-stream', 'k-th-largest-number'],
}
