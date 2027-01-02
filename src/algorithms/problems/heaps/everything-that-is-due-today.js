const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
function add(heap, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && heap[i] < heap[(i - 1) >> 1]; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
  return i
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] < heap[first]) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
// One row for each time the box is opened, with the notes that came out
const table = (steps, taken, tone = {}) => ({ left: steps.filter((x) => x < 0).map(String), rows: steps.filter((x) => x < 0).map((_, i) => taken[i] ?? []), tone })
const rowOf = (taken, i) => range(0, taken[i].length).map((k) => [i, k])
// The wrong answers differ from the best way only in what happens when the box is opened
const withHeap = ({ begin = '', visit }) => `
function takeDueNotes(steps) {
  const heap = [], taken = [];
  ${begin}
  for (const step of steps) {
    if (step > 0) {
      add(heap, step);
      continue;
    }
    ${visit}
  }
  return taken;
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  for (; i > 0 && heap[(i - 1) >> 1] > x; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
  heap[i] = x;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (heap[child] >= last) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length) heap[i] = last;
  return top;
}
`
const views = {
  steps: { type: 'row', label: 'steps, a minus opens the box', index: false },
  taken: { type: 'grid', label: 'taken out, one row each time' },
}

export default {
  rank: 11008,
  title: 'Everything that is due today',
  also: ['reminders by date', 'scheduler with due dates', 'take all up to a limit from a heap', 'tickler file', 'timer queue'],
  level: 'easy',
  sections: ['sorting'],
  parts: { heaps: 'scheduling-and-sweep-line' },
  tags: ['heap', 'simulation'],
  topics: ['heaps'],
  about: 'A caretaker keeps notes in a box, each with the day it is for. What comes out each time he takes everything that is due by then?',

  task: [
    'A caretaker writes down what has to be done in his house, and on each note stands the day it is for. The notes lie in a box. `steps` tells what happens, one thing after the other, and days are numbers from 1 on.',
    'A positive number is a new note for that day, and it goes into the box. A negative number means that he opens the box: with -8 he takes out every note for day 8 **or an earlier day**. Before a holiday he looks further ahead, so the days in `steps` do not have to rise.',
    'Return a list with one entry for each time he opens the box: the days on the notes he takes out, the earliest first. If nothing is due, the entry is an empty list.',
  ],
  call: {
    name: 'takeDueNotes',
    takes: { steps: { type: 'int[]', label: 'New note, or -day to open', min: -36500, max: 36500, least: 1, upTo: 200000, most: 12 } },
    gives: 'int[][]',
    valid: ({ steps }) => (steps.includes(0) ? 'There is no day 0. A step is a day, or a day with a minus in front of it.' : undefined),
  },
  examples: [
    { in: { steps: [9, 4, 12, 4, -8, 7, -9, -10] }, out: [[4, 4], [7, 9], []], why: 'Up to day 8 only the two notes for day 4 are due. The note for day 7 comes in later and still goes before the 9. Up to day 10 nothing is left, because the 12 is not due yet.' },
    { in: { steps: [-3, 5, -5, 6] }, out: [[], [5]], why: 'The first time the box is empty. A note for day 5 is due on day 5 itself. Nobody opens the box after the 6 went in.' },
    { in: { steps: [8, 3, 15, -20, 2, -1, -2] }, out: [[3, 8, 15], [], [2]], why: 'Before a holiday he takes out all notes up to day 20. After that the smaller days 1 and 2 follow, and they count as they stand there.' },
  ],
  limits: [
    { is: '1 to 200,000 steps', so: 'With 100,000 notes in the box, reading all of them 100,000 times means 10 billion looks.' },
    { is: 'Days from 1 to 36,500', so: 'That is a hundred years. Many notes can be for the same day.' },
  ],
  hints: [
    'Most notes in the box are for a day far away. Which single note tells you whether anything is due at all?',
    'After you have taken that note out, you have the same question about the rest. When may you stop?',
    'So you need the smallest number again and again, while new ones keep coming in. Which structure keeps the smallest on top?',
  ],
  asks: {
    views: { steps: views.steps, box: { type: 'row', label: 'in the box', index: false }, taken: views.taken },
    *steps({ steps }) {
      const box = [], taken = []
      let from = 0
      for (const [i, step] of steps.entries()) {
        if (step > 0) { box.push(step); continue }
        const notes = range(from, i), due = box.filter((x) => x <= -step).sort((a, b) => a - b)
        const spots = range(0, box.length).filter((k) => box[k] <= -step), later = range(0, box.length).filter((k) => box[k] > -step)
        if (notes.length) yield { say: notes.length > 1 ? `${many(notes.length, 'note')} go into the box, each with the day it is for.` : `A new note for day ${steps[from]} goes into the box.`, steps: { cells: steps, tone: { now: notes } }, box: { cells: [...box] }, taken: table(steps, taken) }
        yield { say: spots.length ? `He opens the box with ${step}. ${spots.length > 1 ? `${spots.length} notes are` : 'One note is'} for day ${-step} or earlier. ${later.length > 1 ? 'The others stay.' : `The ${box[later[0]]} stays.`}` : `He opens the box with ${step}. The ${box[0]} is for a later day, so nothing is due.`, steps: { cells: steps, tone: { now: [i] } }, box: { cells: [...box], tone: { good: spots, bad: later } } }
        taken.push(due)
        box.splice(0, box.length, ...box.filter((x) => x > -step))
        from = i + 1
      }
      yield { say: `The answer has ${taken.length} entries. Inside each one the earliest day comes first, and the last one is empty.`, steps: { cells: steps }, box: { cells: [...box] }, taken: table(steps, taken, { good: taken.flatMap((_, k) => rowOf(taken, k)) }) }
    },
  },
  hidden: [
    { name: 'An empty box is opened', in: { steps: [-1] }, breaks: 'Looking at the first note of an empty box, or leaving this entry out. The answer is a list with one empty list in it.', catches: ['Writes nothing down when nothing is due'] },
    { name: 'The box stays closed', in: { steps: [7, 2] }, breaks: 'Returning what is left in the box at the end. Without a negative step the answer has no entry.' },
    { name: 'For this very day', in: { steps: [5, -5] }, breaks: 'Comparing with < in place of <=. A note for day 5 is due on day 5.', catches: ['Leaves the notes for that very day in the box'] },
    { name: 'Twice the same day', in: { steps: [3, 3, -4] }, breaks: 'Taking one note and closing the box, or keeping each day only once. Both notes are due.', catches: ['Takes one note and closes the box', 'Takes only the notes for exactly that day'] },
    { name: 'Forgotten for weeks', in: { steps: [2, 6, -30] }, breaks: 'Taking only notes for exactly day 30. What was due long ago is still to be done.', catches: ['Takes only the notes for exactly that day', 'Takes one note and closes the box'] },
    { name: 'The earliest came in last', in: { steps: [10, 8, 3, -9] }, breaks: 'Treating the box like a waiting line. In front lies the 10, which is not due, but behind it are two that are.', catches: ['Stops at the oldest note that is not due', 'Returns them in the order in which they came in'] },
    { name: 'Written after the box was opened', in: { steps: [6, -7, 4, -7] }, breaks: 'Sorting all notes before the first step. The 4 does not exist yet when the box is opened for the first time.', catches: ['Sorts all notes before the first step'] },
    { name: 'Far ahead and back again', in: { steps: [20, -25, 18, -10, -18] }, breaks: 'Going on from the latest day so far. After day 25 comes day 10, and then the 18 is not due.', catches: ['Believes that days can only rise'] },
    { name: 'Emptied and filled again', in: { steps: [4, 9, -9, -9, 5, 1, -9] }, breaks: 'A heap that is damaged when its last note is taken. The box is opened while it is empty, and then used again.', catches: ['Leaves the notes for that very day in the box', 'Writes nothing down when nothing is due'] },
    { name: 'First and last day', in: { steps: [36500, 1, -1, -36499, -36500] }, breaks: 'A note that is taken a day too early or too late. Day 36,500 is not due on day 36,499.', catches: ['Leaves the notes for that very day in the box'] },
    { name: 'Largest size, all at once', size: 200000, make: (r, n) => ({ steps: range(0, n).map((i) => (i < n - 1 ? 36500 - Math.floor((i * 36499) / n) : -36500)) }), breaks: 'Returning the notes as they came in. 199,999 of them went in from the latest day to the earliest, and all come out together.', catches: ['Returns them in the order in which they came in', 'Takes one note and closes the box'] },
    { name: 'Largest size, nothing is ever due', size: 200000, make: (r, n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? 36500 : -1)) }), want: ({ steps }) => steps.filter((x) => x < 0).map(() => []), breaks: 'Reading the whole box each time. 100,000 notes for a far day are read 100,000 times, and none is ever due.', catches: ['read-the-whole-box', 'Writes nothing down when nothing is due'] },
    { name: 'Largest size, day after day', size: 200000, make: (r, n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? r.int(18250, 36500) : -1 - Math.floor(((i - (n >> 1)) * 36499) / n))) }), breaks: 'Reading notes that are not due for a long time. The box holds 100,000 notes, and the days rise slowly.', catches: ['read-the-whole-box'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Mixing up days when notes go in and come out all the time. Days far ahead and close ones take turns here.', catches: ['Takes one note and closes the box', 'Sorts all notes before the first step', 'Believes that days can only rise'] },
  ],
  random(r, n = r.int(2, 12)) {
    const last = n > 12 ? 36500 : r.pick([5, 9, 30]), notes = r.pick([5, 6, 7])
    return { steps: range(0, n).map(() => (r.int(1, 10) <= notes ? r.int(1, last) : -r.int(1, last))) }
  },
  worst: (n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? 36500 - Math.floor((i * 36499) / n) : -18250 - Math.floor(((i - (n >> 1)) * 36499) / n))) }),

  approaches: [
    {
      id: 'read-the-whole-box',
      name: 'Read every note each time',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each time the box is opened, all notes in it are read. With 100,000 notes and 100,000 times that makes 10 billion looks.',
      idea: [
        'Keep the notes in a list, in the order in which they come in.',
        'When the box is opened, go through all of them. Those for the given day or an earlier one come out, the others go back. At the end put the notes that came out in order.',
      ],
      right: 'Every note is compared with the day, so none that is due can be missed and none that is not due gets out. Notes that were taken are gone from the list, so none is counted again the next time.',
      use: 'For a real box with thirty notes in it. It also needs no order among the notes that stay.',
      views: { steps: views.steps, box: { type: 'row', label: 'box', index: false }, taken: views.taken },
      *steps({ steps }) {
        let box = []
        const taken = []
        let from = 0
        for (const [i, step] of steps.entries()) {
          const day = { cells: steps, tone: { now: [i], gone: range(0, i) } }
          if (step > 0) {
            box.push(step)
            if (steps[i + 1] > 0) continue
            const fresh = i + 1 - from
            yield { at: ['step', 'add'], say: fresh > 1 ? `${fresh} new notes go in, one behind the other, as they come.` : `A note for day ${step} goes in, behind all others.`, vars: {}, steps: { cells: steps, tone: { now: range(from, i + 1), gone: range(0, from) } }, box: { cells: [...box], tone: { now: range(box.length - fresh, box.length) } }, taken: table(steps, taken) }
            continue
          }
          from = i + 1
          const spots = range(0, box.length).filter((k) => box[k] <= -step), due = spots.map((k) => box[k]).sort((a, b) => a - b)
          yield { at: ['step', 'read'], say: box.length ? `Up to day ${-step}: read ${box.length > 1 ? `all ${box.length} notes` : 'the one note'}. ${spots.length ? `Due: ${spots.map((k) => box[k]).join(', ')}.` : box.length > 1 ? 'None of them is due.' : 'It is not due.'}` : `Up to day ${-step}: there is no note to read.`, vars: {}, steps: day, box: { cells: [...box], tone: { good: spots, pair: range(0, box.length).filter((k) => box[k] > -step) } }, taken: table(steps, taken) }
          box = box.filter((x) => x > -step)
          taken.push(due)
          yield { at: 'take', say: due.length > 1 ? `Put in order, ${due.join(', ')} come out together.` : due.length ? `The ${due[0]} comes out.` : 'An empty list is written down for this time.', vars: {}, steps: day, box: { cells: [...box] }, taken: table(steps, taken, { now: rowOf(taken, taken.length - 1) }) }
        }
        yield { at: 'end', say: `The box was opened ${taken.length === 1 ? 'once' : `${taken.length} times`}, so the answer has ${taken.length === 1 ? 'one entry' : `${taken.length} entries`}.`, vars: {}, steps: { cells: steps }, box: { cells: [...box] }, taken: table(steps, taken, { good: taken.flatMap((_, k) => rowOf(taken, k)) }) }
        return taken
      },
      code: {
        python: `
def take_due_notes(steps):
    box, taken = [], []
    for step in steps:                                   #@ step
        if step > 0:                                     #@ step
            box.append(step)                             #@ add
        else:
            due = [day for day in box if day <= -step]   #@ read
            box = [day for day in box if day > -step]    #@ read
            taken.append(sorted(due))                    #@ take
    return taken                                         #@ end
`,
        js: `
function takeDueNotes(steps) {
  const taken = [];
  let box = [];
  for (const step of steps) {                            //@ step
    if (step > 0) {                                      //@ step
      box.push(step);                                    //@ add
    } else {
      const due = box.filter((day) => day <= -step);     //@ read
      box = box.filter((day) => day > -step);            //@ read
      taken.push(due.sort((a, b) => a - b));             //@ take
    }
  }
  return taken;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] takeDueNotes(int[] steps) {
    List<Integer> box = new ArrayList<>();
    List<int[]> taken = new ArrayList<>();
    for (int step : steps) {                             //@ step
      if (step > 0) {                                    //@ step
        box.add(step);                                   //@ add
      } else {
        List<Integer> due = new ArrayList<>(), rest = new ArrayList<>();   //@ read
        for (int day : box) (day <= -step ? due : rest).add(day);   //@ read
        box = rest;                                      //@ read
        taken.add(due.stream().mapToInt(day -> day).sorted().toArray());   //@ take
      }
    }
    return taken.toArray(new int[0][]);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> takeDueNotes(const vector<int>& steps) {
  vector<int> box;
  vector<vector<int>> taken;
  for (int step : steps) {                               //@ step
    if (step > 0) {                                      //@ step
      box.push_back(step);                               //@ add
    } else {
      vector<int> due, rest;                             //@ read
      for (int day : box) (day <= -step ? due : rest).push_back(day);   //@ read
      box = rest;                                        //@ read
      sort(due.begin(), due.end());                      //@ take
      taken.push_back(due);                              //@ take
    }
  }
  return taken;                                          //@ end
}
`,
      },
    },
    {
      id: 'earliest-note-on-top',
      name: 'A heap with the earliest day on top',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each note goes into the heap once and comes out at most once, up to 17 levels each way. Opening the box for nothing costs a single look.',
      idea: [
        'Keep the notes in a heap, so that the one for the earliest day is always on top.',
        'When the box is opened, look at the top only. While it is due, take it off and look at the next one. As soon as the top is not due, close the box.',
      ],
      right: 'The note on top is for the earliest day of all. If it is not due, every other one is for the same day or a later one, so nothing else can be due. And since the earliest comes off each time, the notes leave the heap in rising order and need no sorting.',
      use: 'When new entries arrive between the questions and each question is about the smallest ones. Timers in programs work like this.',
      views: { steps: views.steps, heap: { type: 'heap', label: 'heap of days' }, taken: views.taken },
      *steps({ steps }) {
        const heap = [], taken = []
        for (const [i, step] of steps.entries()) {
          const day = { cells: steps, tone: { now: [i], gone: range(0, i) } }
          if (step > 0) {
            const spot = add(heap, step)
            yield { at: ['step', 'add'], say: `A note for day ${step} goes into the heap. ${spot ? `The top is still ${heap[0]}.` : heap.length > 1 ? 'It is the earliest now, so it rises to the top.' : 'It is the only one.'}`, vars: {}, steps: day, heap: { cells: [...heap], tone: { now: [spot] } }, taken: table(steps, taken) }
            continue
          }
          const due = []
          taken.push(due)
          while (heap.length && heap[0] <= -step) {
            due.push(takeTop(heap))
            yield { at: [...(due.length > 1 ? [] : ['step']), 'look', 'take'], say: `Up to day ${-step}: ${due.length > 1 ? `the next top is ${due.at(-1)}, due as well` : `the top is ${due[0]}, so it is due`}. Take it off. ${heap.length ? `Now ${heap[0]} is on top.` : 'The heap is empty.'}`, vars: {}, steps: day, heap: { cells: [...heap], tone: heap.length ? { now: [0] } : {} }, taken: table(steps, taken, { now: rowOf(taken, taken.length - 1) }) }
          }
          yield { at: [...(due.length ? [] : ['step']), 'look', 'write'], say: heap.length ? `Is ${heap[0]} due up to day ${-step}? No. ${heap.length > 1 ? 'All others are for that day or later, so nobody has to read them.' : 'Close the box.'}` : `Up to day ${-step}: nothing is left to look at.`, vars: {}, steps: day, heap: { cells: [...heap], tone: heap.length ? { bad: [0], gone: range(1, heap.length) } : {} }, taken: table(steps, taken, { good: rowOf(taken, taken.length - 1) }) }
        }
        yield { at: 'end', say: `All steps are done. ${heap.length ? `${many(heap.length, 'note')} ${heap.length === 1 ? 'stays' : 'stay'} in the box, and that does not matter.` : 'The box is empty.'}`, vars: {}, steps: { cells: steps }, heap: { cells: [...heap] }, taken: table(steps, taken, { good: taken.flatMap((_, k) => rowOf(taken, k)) }) }
        return taken
      },
      code: {
        python: `
from heapq import heappop, heappush

def take_due_notes(steps):
    heap, taken = [], []
    for step in steps:                                   #@ step
        if step > 0:                                     #@ step
            heappush(heap, step)                         #@ add
        else:
            due = []
            while heap and heap[0] <= -step:             #@ look
                due.append(heappop(heap))                #@ take
            taken.append(due)                            #@ write
    return taken                                         #@ end
`,
        js: `
function takeDueNotes(steps) {
  const heap = [], taken = [];
  for (const step of steps) {                            //@ step
    if (step > 0) {                                      //@ step
      add(heap, step);                                   //@ add
    } else {
      const due = [];
      while (heap.length > 0 && heap[0] <= -step) {      //@ look
        due.push(takeTop(heap));                         //@ take
      }
      taken.push(due);                                   //@ write
    }
  }
  return taken;                                          //@ end
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  for (; i > 0 && heap[(i - 1) >> 1] > x; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
  heap[i] = x;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (heap[child] >= last) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] takeDueNotes(int[] steps) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    List<int[]> taken = new ArrayList<>();
    for (int step : steps) {                             //@ step
      if (step > 0) {                                    //@ step
        heap.add(step);                                  //@ add
      } else {
        List<Integer> due = new ArrayList<>();
        while (!heap.isEmpty() && heap.peek() <= -step) {   //@ look
          due.add(heap.poll());                          //@ take
        }
        taken.add(due.stream().mapToInt(day -> day).toArray());   //@ write
      }
    }
    return taken.toArray(new int[0][]);                  //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> takeDueNotes(const vector<int>& steps) {
  priority_queue<int, vector<int>, greater<int>> heap;
  vector<vector<int>> taken;
  for (int step : steps) {                               //@ step
    if (step > 0) {                                      //@ step
      heap.push(step);                                   //@ add
    } else {
      vector<int> due;
      while (!heap.empty() && heap.top() <= -step) {     //@ look
        due.push_back(heap.top());                       //@ take
        heap.pop();                                      //@ take
      }
      taken.push_back(due);                              //@ write
    }
  }
  return taken;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes one note and closes the box', js: withHeap({ visit: 'taken.push(heap.length > 0 && heap[0] <= -step ? [takeTop(heap)] : []);' }) },
    { name: 'Leaves the notes for that very day in the box', js: withHeap({ visit: 'const due = [];\n    while (heap.length > 0 && heap[0] < -step) due.push(takeTop(heap));\n    taken.push(due);' }) },
    { name: 'Writes nothing down when nothing is due', js: withHeap({ visit: 'const due = [];\n    while (heap.length > 0 && heap[0] <= -step) due.push(takeTop(heap));\n    if (due.length > 0) taken.push(due);' }) },
    {
      name: 'Returns them in the order in which they came in',
      js: `
function takeDueNotes(steps) {
  const taken = [];
  let box = [];
  for (const step of steps) {
    if (step > 0) {
      box.push(step);
    } else {
      taken.push(box.filter((day) => day <= -step));
      box = box.filter((day) => day > -step);
    }
  }
  return taken;
}
`,
    },
    {
      name: 'Stops at the oldest note that is not due',
      js: `
function takeDueNotes(steps) {
  const line = [], taken = [];
  let front = 0;
  for (const step of steps) {
    if (step > 0) {
      line.push(step);
    } else {
      const due = [];
      while (front < line.length && line[front] <= -step) due.push(line[front++]);
      taken.push(due.sort((a, b) => a - b));
    }
  }
  return taken;
}
`,
    },
    {
      name: 'Sorts all notes before the first step',
      js: `
function takeDueNotes(steps) {
  const notes = steps.filter((step) => step > 0).sort((a, b) => a - b), taken = [];
  let front = 0;
  for (const step of steps) {
    if (step > 0) continue;
    const due = [];
    while (front < notes.length && notes[front] <= -step) due.push(notes[front++]);
    taken.push(due);
  }
  return taken;
}
`,
    },
    { name: 'Believes that days can only rise', js: withHeap({ begin: 'let today = 0;', visit: 'today = Math.max(today, -step);\n    const due = [];\n    while (heap.length > 0 && heap[0] <= today) due.push(takeTop(heap));\n    taken.push(due);' }) },
    { name: 'Takes only the notes for exactly that day', js: withHeap({ visit: 'const due = [], others = [];\n    while (heap.length > 0 && heap[0] <= -step) (heap[0] === -step ? due : others).push(takeTop(heap));\n    for (const day of others) add(heap, day);\n    taken.push(due);' }) },
  ],
  mistakes: [
    { title: 'An if in place of a while', text: 'After the top is taken off, the next note can be due as well. Look at the new top again, until one is not due or the heap is empty.', wrong: 'Takes one note and closes the box', shows: { steps: [2, 6, -30] } },
    { title: 'Leaving the day itself out', text: 'With `<` the notes for the given day stay in the box. The task says that day or an earlier one, so it has to be `<=`.', wrong: 'Leaves the notes for that very day in the box', shows: { steps: [5, -5] } },
    { title: 'Sorting everything once at the start', text: 'A sorted list of all notes is quick to read, but it holds notes that are written later. The box may only give out what is in it at that moment.', wrong: 'Sorts all notes before the first step', shows: { steps: [6, -7, 4, -7] } },
    { title: 'Treating the box as a waiting line', text: 'The note that came in first is not the one that is due first. If it is for a far day, it hides all the others behind it.', wrong: 'Stops at the oldest note that is not due', shows: { steps: [10, 8, 3, -9] } },
  ],
  questions: [
    { q: 'Why is there no sorting at the end of the heap way?', a: 'The heap always gives back its smallest number. So the first note out is the earliest, the second is the earliest of the rest, and so on. The order comes for free with the taking.' },
    { q: 'One visit can take out thousands of notes. Is that not slow?', a: 'It is a lot of work for that one time. But each of these notes went in once before and never comes back. Over all steps no more notes come out than went in, so the sum stays small.' },
    { q: 'Could I keep a list for each day?', a: 'Yes, there are only 36,500 days. But then you have to find the next day that has notes, without walking over thousands of empty days each time. A heap of days does just that.' },
    { q: 'What if a note can be crossed out while it is in the box?', a: 'A heap cannot find a note in the middle. The usual way is to remember in a map what has been crossed out, and to throw such a note away when it comes to the top.' },
  ],
  related: ['waiting-room-with-urgent-cases', 'calls-in-the-last-minutes', 'most-events-one-per-day', 'take-the-smallest-off-a-heap', 'values-below-a-limit-in-a-heap'],
}
