const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (k) => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`
// Jars are pairs [grams, place]. The lighter one comes first, of equal ones the one further left.
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
function sink(heap, i) {
  const way = [i]
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return way
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
    way.push(i)
  }
}

export default {
  rank: 11006,
  title: 'Double the smallest k times',
  also: ['multiply the minimum k times', 'final array after k multiplications', 'heap of pairs', 'value and index in a heap'],
  level: 'easy',
  sections: ['numbers'],
  parts: { heaps: 'top-k' },
  tags: ['heap', 'simulation'],
  topics: ['heaps'],
  about: 'Every evening the jar with the least sourdough is fed and doubles. What does the shelf look like after k evenings?',

  task: [
    'Jars of sourdough stand side by side on a shelf, and `grams` tells how much dough is in each of them. Every evening the baker feeds one jar: the one with the **least** dough. If several have equally little, he takes the one furthest to the left. By the next morning the dough in this jar has doubled.',
    'Return how many grams are in each jar after `evenings` evenings. The jars stay where they are, so the answer has the same order as `grams`.',
  ],
  call: {
    name: 'feedJars',
    takes: {
      grams: { type: 'int[]', label: 'Grams in each jar', min: 1, max: 1000, least: 1, upTo: 50000, most: 8 },
      evenings: { type: 'int', label: 'Number of evenings', min: 1, max: 500000, most: 12 },
    },
    gives: 'int[]',
    valid: ({ grams, evenings }) => (evenings > 10 * grams.length ? 'There may be at most 10 evenings for each jar.' : undefined),
  },
  examples: [
    { in: { grams: [6, 4, 7, 4], evenings: 5 }, out: [12, 16, 14, 8], why: 'The left 4 doubles, then the right 4, then 6 and 7. On the fifth evening two jars have the least, 8 grams, and the left one of them is fed again.' },
    { in: { grams: [9, 1], evenings: 3 }, out: [9, 8], why: 'The same jar three times: 1, 2, 4, 8. It still holds less than the other one.' },
    { in: { grams: [3, 3, 3], evenings: 2 }, out: [6, 6, 3], why: 'All are equal, so the baker begins on the left. On the second evening the jar in the middle is the first of the two with 3 grams.' },
  ],
  limits: [
    { is: '1 to 50,000 jars with 1 to 1,000 grams each', so: 'Looking at all jars every evening would be up to 25 billion looks.' },
    { is: '1 to 500,000 evenings, and at most 10 for each jar', so: 'So no jar gets so heavy that 32 bits are too few.', met: ({ grams, evenings }) => grams.length === 50000 && evenings === 500000 },
  ],
  hints: [
    'Each evening you need the jar with the least dough, and then this jar gets a new number. Which structure is made for that?',
    'The answer has to be in the order of the shelf. What do you have to remember together with the grams?',
    'If two jars have equally little, the left one comes first. Can the order inside the structure take care of that too?',
  ],
  asks: {
    views: { jars: { type: 'row', label: 'grams in the jars', bars: true } },
    *steps({ grams, evenings }) {
      const now = [...grams], n = now.length
      yield { say: `${n} jars stand on the shelf. The baker feeds the one with the least dough.`, jars: { cells: [...now] } }
      for (let e = 1; e <= evenings; e++) {
        const low = Math.min(...now), i = now.indexOf(low), same = range(0, n).filter((k) => now[k] === low && k !== i)
        yield { say: `${nth(e)} evening: the least is ${low}. ${same.length ? 'Two jars have that little, so he takes the left one.' : 'Only one jar has so little.'}`, jars: { cells: [...now], tone: { now: [i], pair: same } } }
        now[i] *= 2
      }
      yield { say: `After ${evenings} evenings there are ${now.join(', ')} grams in the jars.`, jars: { cells: [...now], tone: { good: range(0, n) } } }
    },
  },
  hidden: [
    { name: 'One jar', in: { grams: [7], evenings: 10 }, breaks: 'Comparing with a second jar that is not there. 7 grams double ten times.', catches: ['Doubles each of the smallest jars once'] },
    { name: 'Two equal jars', in: { grams: [5, 5], evenings: 1 }, breaks: 'Feeding the jar on the right. With equal grams the left one comes first.', catches: ['Takes the last of equal jars'] },
    { name: 'Made equal by feeding', in: { grams: [8, 4, 9], evenings: 2 }, breaks: 'Feeding again the jar that was fed last. After one evening two jars have 8 grams, and the left one has its turn.', catches: ['Takes the last of equal jars'] },
    { name: 'Fed long ago does not count', in: { grams: [2, 4, 4], evenings: 2 }, breaks: 'Giving the turn to the jar that has waited longer. After one evening all have 4 grams, and the left one is fed again.', catches: ['Lets the jar wait that was fed last'] },
    { name: 'The jar in the middle again', in: { grams: [6, 3, 6, 7], evenings: 3 }, breaks: 'Passing over a jar because it had its turn two evenings ago. Only the grams and the place count.', catches: ['Lets the jar wait that was fed last'] },
    { name: 'All three at the same weight', in: { grams: [4, 8, 2], evenings: 4 }, breaks: 'Feeding the jar that has had nothing so far. After three evenings each one holds 8 grams, and the left one is fed for the second time.', catches: ['Lets the jar wait that was fed last', 'Takes the last of equal jars'] },
    { name: 'One tiny jar', in: { grams: [500, 1, 700, 300], evenings: 8 }, breaks: 'Doubling each jar only once. The 1 needs all eight evenings and still has the least.', catches: ['Doubles each of the smallest jars once'] },
    { name: 'From heavy to light', in: { grams: [9, 7, 5, 3], evenings: 3 }, breaks: 'Returning the jars by weight. The baker never moves them.', catches: ['Returns the jars in sorted order'] },
    { name: 'Twenty evenings for two jars', in: { grams: [1000, 1000], evenings: 20 }, breaks: 'A start value for the least that is too small. Both jars end with 1,024,000 grams.', catches: ['Doubles each of the smallest jars once', 'Forgets to put the new weight into the heap'] },
    { name: 'Largest size, all jars equal', size: 50000, make: 'worst', want: ({ grams }) => grams.map(() => 1024), breaks: 'Searching all jars every evening. 500,000 evenings with 50,000 jars each are 25 billion looks.', catches: ['search-every-evening'] },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => ({ grams: r.ints(n, 1, 1000), evenings: 5 * n + (n >> 1) }), breaks: 'Searching all jars again, or losing track of who stands where. With so many jars there are equal ones all the time.', catches: ['search-every-evening', 'Takes the last of equal jars', 'Returns the jars in sorted order'] },
  ],
  random(r, n = r.int(1, 7)) { return { grams: r.ints(n, 1, n > 8 ? 1000 : r.pick([4, 12, 90])), evenings: r.int(1, n > 8 ? 10 * n : Math.min(10 * n, 12)) } },
  worst: (n) => ({ grams: Array(n).fill(1), evenings: 10 * n }),

  approaches: [
    {
      id: 'search-every-evening',
      name: 'Look at all jars every evening',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each evening all n jars are looked at, and there can be 10n evenings. With 50,000 jars that makes 25 billion looks.',
      idea: [
        'Do what the baker does. Walk along the shelf from the left and remember the jar with the least dough so far.',
        'Only a jar with really less dough takes its place. So among equal ones the first stays, and that is the one furthest to the left. At the end of the shelf double this jar, and begin again the next evening.',
      ],
      right: 'After the walk no jar has less than the remembered one, and every jar to the left of it has more. That is exactly the jar from the task. The other jars are not touched, so after each evening the shelf is as it should be.',
      use: 'For a shelf with a few jars, or to check a faster way.',
      views: { jars: { type: 'row', label: 'grams in the jars', bars: true } },
      *steps({ grams, evenings }) {
        const now = [...grams], n = now.length
        for (let e = 1; e <= evenings; e++) {
          const i = now.indexOf(Math.min(...now)), old = now[i]
          yield { at: 'search', say: `${nth(e)} evening: walk along all ${n === 1 ? 'the jars, there is one' : `${n} jars`}. The least is ${old}${now.lastIndexOf(old) > i ? ', and the first jar with it counts' : ''}.`, vars: { least: i }, jars: { cells: [...now], tone: { now: [i], pair: range(0, n).filter((k) => k !== i) } } }
          now[i] *= 2
          yield { at: 'double', say: `${old} grams become ${now[i]}.`, vars: { least: i }, jars: { cells: [...now], tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'That was the last evening. The jars have not moved, so this is the answer.', vars: {}, jars: { cells: [...now], tone: { good: range(0, n) } } }
        return now
      },
      code: {
        python: `
def feed_jars(grams, evenings):
    for _ in range(evenings):
        least = 0                                        #@ search
        for i in range(len(grams)):                      #@ search
            if grams[i] < grams[least]:                  #@ search
                least = i                                #@ search
        grams[least] *= 2                                #@ double
    return grams                                         #@ end
`,
        js: `
function feedJars(grams, evenings) {
  for (let evening = 0; evening < evenings; evening++) {
    let least = 0;                                       //@ search
    for (let i = 1; i < grams.length; i++) {             //@ search
      if (grams[i] < grams[least]) least = i;            //@ search
    }
    grams[least] *= 2;                                   //@ double
  }
  return grams;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] feedJars(int[] grams, int evenings) {
    for (int evening = 0; evening < evenings; evening++) {
      int least = 0;                                     //@ search
      for (int i = 1; i < grams.length; i++) {           //@ search
        if (grams[i] < grams[least]) least = i;          //@ search
      }
      grams[least] *= 2;                                 //@ double
    }
    return grams;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> feedJars(vector<int> grams, int evenings) {
  for (int evening = 0; evening < evenings; evening++) {
    int least = 0;                                       //@ search
    for (int i = 1; i < (int)grams.size(); i++) {        //@ search
      if (grams[i] < grams[least]) least = i;            //@ search
    }
    grams[least] *= 2;                                   //@ double
  }
  return grams;                                          //@ end
}
`,
      },
    },
    {
      id: 'jars-in-a-heap',
      name: 'A heap of grams and place',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Building the heap takes about n steps. Then there are up to 10n evenings, and each time one pair sinks through at most 15 levels.',
      idea: [
        'Put each jar into a heap as a pair: its grams, and its place on the shelf. The pair with the fewest grams is on top. If two have equally many, the smaller place counts.',
        'Every evening look at the top. Its place tells which jar to double. The same pair gets the new number and sinks to where it belongs.',
        'The list `grams` is kept up to date on the way. Nothing in it ever moves, so at the end it is the answer.',
      ],
      right: 'The order in the heap is the rule of the task: fewer grams first, then further left. So the top is the jar the baker feeds. After that only this one pair is changed, in the heap and in the list alike, and sinking puts the heap in order again. So both always show the same shelf.',
      use: 'Whenever the smallest is changed again and again and it matters where it came from. The number alone is not enough then, its place has to travel with it.',
      views: { jars: { type: 'row', label: 'grams in the jars' }, heap: { type: 'heap', label: 'heap, each with grams and place' } },
      *steps({ grams, evenings }) {
        const now = [...grams], n = now.length, heap = now.map((g, i) => [g, i])
        for (let i = (n >> 1) - 1; i >= 0; i--) sink(heap, i)
        const cells = () => heap.map(([g, i]) => `${g > 9999 ? `${Math.round(g / 1000)}k` : g}·${i}`)
        yield { at: 'build', say: `Make a pair of each jar, grams first and then the place. ${heap[0][0]}·${heap[0][1]} on top means ${heap[0][0]} ${heap[0][0] === 1 ? 'gram' : 'grams'} at place ${heap[0][1]}, counted from 0.`, vars: {}, jars: { cells: [...now], tone: { now: [heap[0][1]] } }, heap: { cells: cells(), tone: { now: [0] } } }
        for (let e = 1; e <= evenings; e++) {
          const [g, place] = heap[0]
          now[place] *= 2
          heap[0] = [now[place], place]
          const way = sink(heap, 0)
          yield { at: ['top', 'double', 'sink'], say: `${nth(e)} evening: the top is the jar at place ${place}. ${g} ${g === 1 ? 'becomes' : 'become'} ${2 * g}, and its pair ${way.length > 1 ? 'sinks' : 'stays on top'}.`, vars: { place }, jars: { cells: [...now], tone: { now: [place] } }, heap: { cells: cells(), tone: { now: [way.at(-1)], good: way.slice(0, -1) } } }
        }
        yield { at: 'end', say: 'The heap stands in another order, but the list is still the shelf. It is the answer.', vars: {}, jars: { cells: [...now], tone: { good: range(0, n) } }, heap: { cells: cells() } }
        return now
      },
      code: {
        python: `
from heapq import heapify, heapreplace

def feed_jars(grams, evenings):
    heap = [(amount, place) for place, amount in enumerate(grams)]   #@ build
    heapify(heap)                                        #@ build
    for _ in range(evenings):
        place = heap[0][1]                               #@ top
        grams[place] *= 2                                #@ double
        heapreplace(heap, (grams[place], place))         #@ sink
    return grams                                         #@ end
`,
        js: `
function feedJars(grams, evenings) {
  const heap = grams.map((amount, place) => [amount, place]);   //@ build
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i);   //@ build
  for (let evening = 0; evening < evenings; evening++) {
    const place = heap[0][1];                            //@ top
    grams[place] *= 2;                                   //@ double
    heap[0][0] = grams[place];                           //@ sink
    sink(heap, 0);                                       //@ sink
  }
  return grams;                                          //@ end
}

const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

function sink(heap, i) {
  const jar = heap[i];
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (before(jar, heap[child])) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = jar;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] feedJars(int[] grams, int evenings) {
    PriorityQueue<int[]> heap = new PriorityQueue<>(     //@ build
        (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@ build
    for (int i = 0; i < grams.length; i++) heap.add(new int[] {grams[i], i});   //@ build
    for (int evening = 0; evening < evenings; evening++) {
      int place = heap.poll()[1];                        //@ top
      grams[place] *= 2;                                 //@ double
      heap.add(new int[] {grams[place], place});         //@ sink
    }
    return grams;                                        //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> feedJars(vector<int> grams, int evenings) {
  using Jar = pair<int, int>;
  vector<Jar> jars;                                      //@ build
  for (int i = 0; i < (int)grams.size(); i++) jars.push_back({grams[i], i});   //@ build
  priority_queue<Jar, vector<Jar>, greater<Jar>> heap(jars.begin(), jars.end());   //@ build
  for (int evening = 0; evening < evenings; evening++) {
    int place = heap.top().second;                       //@ top
    grams[place] *= 2;                                   //@ double
    heap.pop();                                          //@ sink
    heap.push({grams[place], place});                    //@ sink
  }
  return grams;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the last of equal jars',
      js: `
function feedJars(grams, evenings) {
  const heap = grams.map((amount, place) => [amount, place]);
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i);
  for (let evening = 0; evening < evenings; evening++) {
    const place = heap[0][1];
    grams[place] *= 2;
    heap[0][0] = grams[place];
    sink(heap, 0);
  }
  return grams;
}

const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]);

function sink(heap, i) {
  const jar = heap[i];
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (before(jar, heap[child])) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = jar;
}
`,
    },
    {
      name: 'Lets the jar wait that was fed last',
      js: `
function feedJars(grams, evenings) {
  const fed = grams.map(() => -1);
  for (let evening = 0; evening < evenings; evening++) {
    let least = 0;
    for (let i = 1; i < grams.length; i++) {
      if (grams[i] < grams[least] || (grams[i] === grams[least] && fed[i] < fed[least])) least = i;
    }
    grams[least] *= 2;
    fed[least] = evening;
  }
  return grams;
}
`,
    },
    {
      name: 'Returns the jars in sorted order',
      js: `
function feedJars(grams, evenings) {
  const rows = new Map();
  for (const g of grams) rows.set(g, (rows.get(g) ?? 0) + 1);
  for (let left = evenings; left > 0;) {
    const low = Math.min(...rows.keys()), many = Math.min(left, rows.get(low));
    rows.set(low, rows.get(low) - many);
    if (rows.get(low) === 0) rows.delete(low);
    rows.set(2 * low, (rows.get(2 * low) ?? 0) + many);
    left -= many;
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).flatMap(([g, many]) => Array(many).fill(g));
}
`,
    },
    {
      name: 'Doubles each of the smallest jars once',
      js: `
function feedJars(grams, evenings) {
  const order = grams.map((g, i) => [g, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [, i] of order.slice(0, evenings)) grams[i] *= 2;
  return grams;
}
`,
    },
    {
      name: 'Forgets to put the new weight into the heap',
      js: `
function feedJars(grams, evenings) {
  const order = grams.map((g, i) => [g, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let evening = 0; evening < evenings; evening++) grams[order[0][1]] *= 2;
  return grams;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking any of the equal jars', text: 'A heap that only knows the grams gives back one of the equal jars, and nobody knows which. The place belongs into the comparison, as the second number.', wrong: 'Takes the last of equal jars', shows: { grams: [8, 4, 9], evenings: 2 } },
    { title: 'Returning the heap', text: 'After the last evening all weights are in the heap, but in the order of the heap. Write each new number into the list as well, at the place of its jar.', wrong: 'Returns the jars in sorted order', shows: { grams: [9, 7, 5, 3], evenings: 3 } },
    { title: 'Each of the smallest jars once', text: 'A doubled jar can still be the one with the least dough. Sorting once and feeding the first k jars misses that.', wrong: 'Doubles each of the smallest jars once', shows: { grams: [9, 1], evenings: 3 } },
    { title: 'Changing the list and not the heap', text: 'The pair in the heap is a copy. If only the list gets the new weight, the same jar stays on top for ever.', wrong: 'Forgets to put the new weight into the heap', shows: { grams: [6, 4, 7, 4], evenings: 2 } },
  ],
  questions: [
    { q: 'What if there were a billion evenings?', a: 'Once the heaviest jar holds less than twice the lightest, the jars are fed in turns, always in the same order. From then on a division tells how many full rounds there are, and only the rest is left to do. The weights get enormous, so such tasks ask for the remainder of a division.' },
    { q: 'Could I take the pair off and add a new one?', a: 'Yes. Java and C++ do it here, because their heaps cannot change the top. It costs two ways through the heap in place of one, so about twice the time, but the growth is the same.' },
    { q: 'Why is at most 10 evenings per jar enough to stay small?', a: 'A jar is only fed while it has the least. To get past 2,048,000 grams it would need more than 1,024,000 before, and then every other jar would hold at least as much. Starting from 1,000 grams at most, that takes more than 10 evenings for each of them.' },
    { q: 'Would a sorted list do as well?', a: 'Finding the least is as quick there. But the doubled jar has to be put in further back, and everything in between moves up. That is up to n steps each evening, where the heap needs 15.' },
  ],
  related: ['take-the-root-of-the-largest-pile', 'smash-the-two-heaviest', 'which-server-takes-the-task', 'take-the-smallest-off-a-heap', 'queue-with-changing-priorities'],
}
