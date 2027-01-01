const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
// An animal is a pair [urgency, number]. The more urgent one comes first, of equal ones the one that has waited longer.
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
// The heap moves on by one value, and tells at which place the value has ended
function add(heap, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && before(heap[i], heap[(i - 1) >> 1]); i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
  return i
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
const dayRow = { type: 'row', label: 'the day: 1 to 5 arrives, 0 calls', index: false }

export default {
  rank: 11007,
  title: 'Waiting room with urgent cases',
  also: ['priority queue with ties', 'hospital triage', 'stable priority queue', 'bucket queue', 'first come first served within a priority'],
  level: 'easy',
  sections: ['design', 'stacks-and-queues'],
  parts: { heaps: 'scheduling-and-sweep-line' },
  tags: ['heap', 'queue', 'simulation'],
  topics: ['heaps'],
  about: 'At the vet the most urgent animal goes first, and among equally urgent ones the one that has waited longest. Who is called when?',

  task: [
    'The list `steps` tells what happens in the waiting room of a vet, one thing after the other. A number from 1 to 5 means that an animal arrives, and how urgent its case is: 1 is the **most** urgent, 5 the least. A 0 means that the vet is free and calls the next animal in.',
    'The animals get the numbers 1, 2, 3 and so on in the order in which they arrive. The vet always calls the most urgent animal that is waiting. If several are equally urgent, it is the turn of the one that has waited longest.',
    'Return for each call the number of the animal that goes in, or 0 if nobody is waiting at that moment.',
  ],
  call: {
    name: 'callAnimals',
    takes: { steps: { type: 'int[]', label: 'Steps of the day', min: 0, max: 5, least: 1, upTo: 400000, most: 14 } },
    gives: 'int[]',
  },
  examples: [
    { in: { steps: [3, 1, 3, 0, 2, 0, 0, 0] }, out: [2, 4, 1, 3], why: 'Animal 2 is the most urgent of the first three. Then animal 4 arrives and is called before the two that are still waiting. Those are equally urgent, so 1 goes before 3.' },
    { in: { steps: [0, 5, 0, 4] }, out: [0, 1], why: 'At the first call nobody is there. Animal 2 arrives after the last call, so it does not appear in the answer.' },
    { in: { steps: [2, 5, 2, 5, 0, 0, 0] }, out: [1, 3, 2], why: 'Both animals with urgency 2 go in first, in the order in which they came.' },
  ],
  limits: [
    { is: '1 to 400,000 steps', so: 'With 200,000 animals in the room, looking at all of them for every call is too slow.' },
    { is: 'Urgency from 1 to 5', so: 'There are only five kinds of cases. That can be used.' },
  ],
  hints: [
    'For each call you need one animal out of all that are waiting. By which two things are two animals compared, and in which order?',
    'A heap gives you the smallest quickly. What do you have to put into it so that equally urgent animals come out in the right order?',
    'Two animals with the same urgency are always called in the order in which they came. What kind of line do they stand in? And how many of these lines are there?',
  ],
  asks: {
    views: { day: dayRow, room: { type: 'row', label: 'waiting: number·urgency', index: false }, calls: { type: 'row', label: 'called', index: false } },
    *steps({ steps }) {
      const room = [], calls = []
      let came = 0, i = 0
      const draw = (say, tone = {}, day = {}) => ({ say, day: { cells: steps, tone: day }, room: { cells: room.map(([u, k]) => `${k}·${u}`), tone }, calls: { cells: [...calls] } })
      for (; steps[i]; i++) room.push([steps[i], ++came])
      yield draw(`${came} animals arrive. Each gets a number, and behind it stands how urgent it is.`, {}, { now: range(0, i) })
      const call = function* (say) {
        const best = room.reduce((a, b) => (before(b, a) ? b : a), room[0] ?? [0, 0]), at = room.indexOf(best)
        yield draw(say(best[1]), at < 0 ? {} : { now: [at] }, { now: [i] })
        if (at >= 0) room.splice(at, 1)
        calls.push(best[1])
        i++
      }
      yield* call((k) => `The vet calls. Animal ${k} is the most urgent, so it goes in first.`)
      room.push([steps[i++], ++came])
      yield draw(`Animal ${came} arrives. It is more urgent than the others.`, { now: [room.length - 1] }, { now: [i - 1] })
      yield* call((k) => `So animal ${k} is called, though it came last.`)
      yield* call((k) => `Both are equally urgent now. Animal ${k} has waited longer, so it has its turn.`)
      yield* call((k) => `Then animal ${k} goes in.`)
      yield draw(`The answer has one number for each call: ${calls.join(', ')}.`)
    },
  },
  hidden: [
    { name: 'A call in an empty room', in: { steps: [0] }, breaks: 'Taking an animal out of an empty room. The answer is a 0, and not an empty list.', catches: ['Leaves out a call when nobody waits'] },
    { name: 'Nobody is called', in: { steps: [4, 1, 5] }, breaks: 'Returning the animals that are still waiting at the end. Without a call the answer is empty.' },
    { name: 'Most urgent is 1', in: { steps: [5, 1, 0] }, breaks: 'Taking the largest number for the most urgent case.', catches: ['Takes 5 for the most urgent', 'Calls them in the order of arrival'] },
    { name: 'Four equal cases', in: { steps: [4, 4, 4, 4, 0, 0, 0, 0] }, breaks: 'Comparing the urgency only. Then a heap gives equal cases back in some order of its own.', catches: ['Leaves equal cases to the heap'] },
    { name: 'One more comes in between', in: { steps: [3, 3, 0, 3, 0, 0] }, breaks: 'Putting a new animal in front of an equal one that was there before.', catches: ['Calls the one that came last'] },
    { name: 'The urgent one comes too late', in: { steps: [5, 0, 1, 0] }, breaks: 'Sorting all animals of the day at the start. The vet cannot call one that has not arrived.', catches: ['Sorts the whole day at once'] },
    { name: 'Two empty calls, then two animals', in: { steps: [0, 0, 2, 2, 0, 0] }, breaks: 'Taking the place in the list for the number of the animal. Calls do not get a number.', catches: ['Counts the steps and not the animals', 'Leaves out a call when nobody waits'] },
    { name: 'All five kinds, twice', in: { steps: [5, 4, 3, 2, 1, 5, 4, 3, 2, 1, 0, 0, 0, 0] }, breaks: 'Forgetting one of the five kinds, or calling a later animal of the same kind first.', catches: ['Calls the one that came last'] },
    { name: 'Largest size, a full room', size: 400000, make: (r, n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? r.int(1, 5) : 0)) }), breaks: 'Looking at everybody in the room for each call. That makes 20 billion looks.', catches: ['look-at-everybody', 'Calls them in the order of arrival'] },
    { name: 'Largest size, all equally urgent', size: 400000, make: (r, n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? 5 : 0)) }), want: ({ steps }) => range(1, steps.length - (steps.length >> 1) + 1).map((k) => (k <= steps.length >> 1 ? k : 0)), breaks: 'Mixing up equal cases, or moving up a line of 200,000 animals with every call.', catches: ['look-at-everybody', 'Calls the one that came last'] },
    { name: 'Largest size, a busy day', size: 400000, make: 'random', breaks: 'A heap or a line that gets damaged when arrivals and calls take turns.', catches: ['look-at-everybody', 'Takes 5 for the most urgent', 'Sorts the whole day at once', 'Counts the steps and not the animals'] },
  ],
  random(r, n = r.int(2, 14)) { const arrive = r.pick([5, 6, 7]); return { steps: range(0, n).map(() => (r.int(1, 10) <= arrive ? r.int(1, 5) : 0)) } },
  worst: (n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? 1 + ((i * 7) % 5) : 0)) }),

  approaches: [
    {
      id: 'look-at-everybody',
      name: 'Look at everybody who is waiting',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each call looks at all animals in the room. With 200,000 of them and 200,000 calls that makes 20 billion looks.',
      idea: [
        'Keep a list of the animals in the room. Whoever arrives goes to its end.',
        'For a call walk through the list from the front and remember the most urgent animal so far. Only one that is really more urgent takes its place. So among equal cases the one further in front stays, and that is the one that has waited longest. Take it out of the list, and keep the order of the others.',
      ],
      right: 'The list is always in the order of arrival, because new animals go to the end and taking one out does not change the order of the rest. The walk finds the smallest urgency, and with it the first animal in the list. That is the rule of the vet, word for word.',
      use: 'For a real waiting room with ten animals in it nothing else is needed.',
      views: { day: dayRow, room: { type: 'row', label: 'waiting: number·urgency', index: false }, calls: { type: 'row', label: 'called', index: false } },
      *steps({ steps }) {
        const room = [], calls = [], cells = () => room.map(([u, k]) => `${k}·${u}`)
        let came = 0
        for (const [i, step] of steps.entries()) {
          const day = { cells: steps, tone: { now: [i], gone: range(0, i) } }
          if (step) {
            room.push([step, ++came])
            yield { at: ['step', 'arrive'], say: `Animal ${came} arrives with urgency ${step}. It goes to the end of the list.`, vars: { came }, day, room: { cells: cells(), tone: { now: [room.length - 1] } }, calls: { cells: [...calls] } }
          } else if (!room.length) {
            calls.push(0)
            yield { at: ['step', 'empty'], say: 'The vet calls, and the room is empty. Write down a 0.', vars: { came }, day, room: { cells: [] }, calls: { cells: [...calls], tone: { now: [calls.length - 1] } } }
          } else {
            const best = room.reduce((a, b) => (before(b, a) ? b : a)), at = room.indexOf(best), equal = room.filter(([u]) => u === best[0]).length
            yield { at: ['step', 'search'], say: `The vet calls. Look at ${room.length === 1 ? 'the one animal' : room.length === 2 ? 'both animals' : `all ${room.length}`}: the smallest urgency is ${best[0]}${equal > 1 ? `, and the first one with it is animal ${best[1]}` : `, animal ${best[1]}`}.`, vars: { came }, day, room: { cells: cells(), tone: { now: [at], pair: range(0, room.length).filter((k) => k !== at) } }, calls: { cells: [...calls] } }
            room.splice(at, 1)
            calls.push(best[1])
            yield { at: 'call', say: `Animal ${best[1]} goes in. ${room.length ? 'The others keep their order.' : 'Now the room is empty.'}`, vars: { came }, day, room: { cells: cells() }, calls: { cells: [...calls], tone: { now: [calls.length - 1] } } }
          }
        }
        yield { at: 'end', say: `The day is over. There ${calls.length === 1 ? 'was 1 call' : `were ${calls.length} calls`}.`, vars: { came }, day: { cells: steps }, room: { cells: cells() }, calls: { cells: [...calls], tone: { good: range(0, calls.length) } } }
        return calls
      },
      code: {
        python: `
def call_animals(steps):
    room, calls, came = [], [], 0
    for urgency in steps:                                #@ step
        if urgency > 0:                                  #@ step
            came += 1                                    #@ arrive
            room.append((urgency, came))                 #@ arrive
        elif not room:                                   #@ empty search
            calls.append(0)                              #@ empty
        else:
            best = 0                                     #@ search
            for i in range(len(room)):                   #@ search
                if room[i][0] < room[best][0]:           #@ search
                    best = i
            calls.append(room.pop(best)[1])              #@ call
    return calls                                         #@ end
`,
        js: `
function callAnimals(steps) {
  const room = [], calls = [];
  let came = 0;
  for (const urgency of steps) {                         //@ step
    if (urgency > 0) {                                   //@ step
      came++;                                            //@ arrive
      room.push([urgency, came]);                        //@ arrive
    } else if (room.length === 0) {                      //@ empty search
      calls.push(0);                                     //@ empty
    } else {
      let best = 0;                                      //@ search
      for (let i = 1; i < room.length; i++) {            //@ search
        if (room[i][0] < room[best][0]) best = i;        //@ search
      }
      calls.push(room[best][1]);                         //@ call
      room.splice(best, 1);                              //@ call
    }
  }
  return calls;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] callAnimals(int[] steps) {
    List<int[]> room = new ArrayList<>();
    int[] calls = new int[steps.length];
    int came = 0, count = 0;
    for (int urgency : steps) {                          //@ step
      if (urgency > 0) {                                 //@ step
        came++;                                          //@ arrive
        room.add(new int[] {urgency, came});             //@ arrive
      } else if (room.isEmpty()) {                       //@ empty search
        calls[count++] = 0;                              //@ empty
      } else {
        int best = 0;                                    //@ search
        for (int i = 1; i < room.size(); i++) {          //@ search
          if (room.get(i)[0] < room.get(best)[0]) best = i;   //@ search
        }
        calls[count++] = room.remove(best)[1];           //@ call
      }
    }
    return Arrays.copyOf(calls, count);                  //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> callAnimals(const vector<int>& steps) {
  vector<pair<int, int>> room;
  vector<int> calls;
  int came = 0;
  for (int urgency : steps) {                            //@ step
    if (urgency > 0) {                                   //@ step
      came++;                                            //@ arrive
      room.push_back({urgency, came});                   //@ arrive
    } else if (room.empty()) {                           //@ empty search
      calls.push_back(0);                                //@ empty
    } else {
      int best = 0;                                      //@ search
      for (int i = 1; i < (int)room.size(); i++) {       //@ search
        if (room[i].first < room[best].first) best = i;  //@ search
      }
      calls.push_back(room[best].second);                //@ call
      room.erase(room.begin() + best);                   //@ call
    }
  }
  return calls;                                          //@ end
}
`,
      },
    },
    {
      id: 'heap-with-two-keys',
      name: 'A heap of urgency and number',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'An arrival and a call each go through at most one branch of the heap. With 200,000 animals in it that is about 18 levels.',
      idea: [
        'The vet always wants the first one in a certain order, while new ones keep coming in. That is what a heap is for.',
        'Urgency alone is not enough: a heap does not remember who came first. So put a pair into it, the urgency and the number of the animal. Compare the urgency first, and with a tie the number. The smaller number came earlier.',
        'If the heap is empty at a call, write down a 0.',
      ],
      right: 'No two animals have the same number, so for any two of them it is clear which one goes first, and it is the rule of the vet. The top of the heap goes before all others in the room. So each call takes the right one, in whatever way the heap has arranged the rest.',
      use: 'The general way. It also works if the urgency is a number up to a billion, or a time, or has a third rule behind it.',
      views: { day: dayRow, heap: { type: 'heap', label: 'heap: urgency·number' }, calls: { type: 'row', label: 'called', index: false } },
      *steps({ steps }) {
        const heap = [], calls = [], cells = () => heap.map(([u, k]) => `${u}·${k}`)
        let came = 0
        for (const [i, step] of steps.entries()) {
          const day = { cells: steps, tone: { now: [i], gone: range(0, i) } }
          if (step) {
            const place = add(heap, [step, ++came]), same = heap.some(([u, k]) => u === step && k !== came)
            yield { at: ['step', 'arrive'], say: `Animal ${came} arrives with urgency ${step}, so ${step}·${came} goes into the heap${place === 0 && came > 1 && heap.length > 1 ? ' and rises to the top' : ''}.${same ? ' It comes after the equal ones, as its number is larger.' : ''}`, vars: { came }, day, heap: { cells: cells(), tone: { now: [place] } }, calls: { cells: [...calls] } }
          } else if (!heap.length) {
            calls.push(0)
            yield { at: ['step', 'empty'], say: 'The vet calls, and the heap is empty. Write down a 0.', vars: { came }, day, heap: { cells: [] }, calls: { cells: [...calls], tone: { now: [calls.length - 1] } } }
          } else {
            const [u, k] = heap[0], equal = heap.filter(([v]) => v === u).length > 1
            yield { at: 'step', say: `The vet calls. On top is ${u}·${k}${equal ? ', the smallest number of those with the same urgency' : heap.length > 1 ? ', the most urgent case' : ', the only one'}.`, vars: { came }, day, heap: { cells: cells(), tone: { now: [0] } }, calls: { cells: [...calls] } }
            takeTop(heap)
            calls.push(k)
            yield { at: 'call', say: `Animal ${k} goes in. ${heap.length ? `The heap puts itself in order, and ${heap[0][0]}·${heap[0][1]} is on top.` : 'Now the heap is empty.'}`, vars: { came }, day, heap: { cells: cells(), tone: heap.length ? { pair: [0] } : {} }, calls: { cells: [...calls], tone: { now: [calls.length - 1] } } }
          }
        }
        yield { at: 'end', say: `The day is over. There ${calls.length === 1 ? 'was 1 call' : `were ${calls.length} calls`}, and each took the top of the heap.`, vars: { came }, day: { cells: steps }, heap: { cells: cells() }, calls: { cells: [...calls], tone: { good: range(0, calls.length) } } }
        return calls
      },
      code: {
        python: `
from heapq import heappop, heappush

def call_animals(steps):
    heap, calls, came = [], [], 0
    for urgency in steps:                                #@ step
        if urgency > 0:                                  #@ step
            came += 1                                    #@ arrive
            heappush(heap, (urgency, came))              #@ arrive
        elif not heap:                                   #@ empty call
            calls.append(0)                              #@ empty
        else:
            calls.append(heappop(heap)[1])               #@ call
    return calls                                         #@ end
`,
        js: `
function callAnimals(steps) {
  const heap = [], calls = [];
  let came = 0;
  for (const urgency of steps) {                         //@ step
    if (urgency > 0) {                                   //@ step
      came++;                                            //@ arrive
      add(heap, [urgency, came]);                        //@ arrive
    } else if (heap.length === 0) {                      //@ empty call
      calls.push(0);                                     //@ empty
    } else {
      calls.push(takeTop(heap)[1]);                      //@ call
    }
  }
  return calls;                                          //@ end
}

const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

function add(heap, animal) {
  let i = heap.length;
  while (i > 0 && before(animal, heap[(i - 1) >> 1])) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = animal;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (before(last, heap[child])) break;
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
  static int[] callAnimals(int[] steps) {
    PriorityQueue<int[]> heap = new PriorityQueue<>(
        (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    int[] calls = new int[steps.length];
    int came = 0, count = 0;
    for (int urgency : steps) {                          //@ step
      if (urgency > 0) {                                 //@ step
        came++;                                          //@ arrive
        heap.add(new int[] {urgency, came});             //@ arrive
      } else if (heap.isEmpty()) {                       //@ empty call
        calls[count++] = 0;                              //@ empty
      } else {
        calls[count++] = heap.poll()[1];                 //@ call
      }
    }
    return Arrays.copyOf(calls, count);                  //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> callAnimals(const vector<int>& steps) {
  using Animal = pair<int, int>;
  priority_queue<Animal, vector<Animal>, greater<Animal>> heap;
  vector<int> calls;
  int came = 0;
  for (int urgency : steps) {                            //@ step
    if (urgency > 0) {                                   //@ step
      came++;                                            //@ arrive
      heap.push({urgency, came});                        //@ arrive
    } else if (heap.empty()) {                           //@ empty call
      calls.push_back(0);                                //@ empty
    } else {
      calls.push_back(heap.top().second);                //@ call
      heap.pop();                                        //@ call
    }
  }
  return calls;                                          //@ end
}
`,
      },
    },
    {
      id: 'one-line-for-each-urgency',
      name: 'Five lines, one for each urgency',
      time: 'O(n)', space: 'O(n)',
      cost: 'An arrival is one step, and a call looks at five lines at most. That makes no more than 5 looks for each of the 400,000 steps.',
      idea: [
        'Animals with the same urgency are called in the order in which they came. So they stand in an ordinary line: join at the end, leave at the front.',
        'There are only five kinds of cases, so five lines are enough. At a call look at the lines from 1 to 5, and take the first animal of the first line that is not empty. If all are empty, it is a 0.',
      ],
      right: 'The first line that is not empty holds the most urgent cases in the room, as all lines before it are empty. At its front stands the one that came first, because nobody ever joins a line in the middle. No comparison of two animals is needed.',
      use: 'When there are few levels that are known from the start, as here. With very many levels most looks would go to empty lines, and the heap is better.',
      views: { day: dayRow, lines: { type: 'grid', label: 'one line for each urgency, front on the left' }, calls: { type: 'row', label: 'called', index: false } },
      *steps({ steps }) {
        const lines = [[], [], [], [], []], calls = [], wide = Math.max(1, ...[1, 2, 3, 4, 5].map((u) => steps.filter((s) => s === u).length))
        const grid = (tone) => ({ rows: lines.map((line) => range(0, wide).map((k) => line[k] ?? '')), left: ['1', '2', '3', '4', '5'], tone })
        let came = 0
        for (const [i, step] of steps.entries()) {
          const day = { cells: steps, tone: { now: [i], gone: range(0, i) } }
          if (step) {
            lines[step - 1].push(++came)
            yield { at: ['step', 'arrive'], say: `Animal ${came} arrives and ${lines[step - 1].length > 1 ? 'joins the end of' : 'is the first in'} line ${step}.`, vars: { came }, day, lines: grid({ now: [[step - 1, lines[step - 1].length - 1]] }), calls: { cells: [...calls] } }
            continue
          }
          const u = lines.findIndex((line) => line.length)
          if (u < 0) {
            calls.push(0)
            yield { at: ['step', 'search', 'empty'], say: 'The vet calls. All five lines are empty, so write down a 0.', vars: { came }, day, lines: grid({}), calls: { cells: [...calls], tone: { now: [calls.length - 1] } } }
            continue
          }
          const k = lines[u][0]
          yield { at: ['step', 'search'], say: `The vet calls. ${u === 0 ? 'Line 1 is not empty' : `${u === 1 ? 'Line 1 is' : `The lines 1 ${u === 2 ? 'and' : 'to'} ${u} are`} empty, line ${u + 1} is not`}. At its front stands animal ${k}.`, vars: { came }, day, lines: grid({ now: [[u, 0]], pair: range(1, lines[u].length).map((c) => [u, c]) }), calls: { cells: [...calls] } }
          lines[u].shift()
          calls.push(k)
          yield { at: 'call', say: `Animal ${k} goes in${lines[u].length ? `, and ${lines[u][0]} moves up to the front` : ''}.`, vars: { came }, day, lines: grid(lines[u].length ? { pair: [[u, 0]] } : {}), calls: { cells: [...calls], tone: { now: [calls.length - 1] } } }
        }
        yield { at: 'end', say: `The day is over. There ${calls.length === 1 ? 'was 1 call' : `were ${calls.length} calls`}, and nobody was compared with anybody.`, vars: { came }, day: { cells: steps }, lines: grid({}), calls: { cells: [...calls], tone: { good: range(0, calls.length) } } }
        return calls
      },
      code: {
        python: `
from collections import deque

def call_animals(steps):
    lines = [deque() for _ in range(6)]
    calls, came = [], 0
    for urgency in steps:                                #@ step
        if urgency > 0:                                  #@ step
            came += 1                                    #@ arrive
            lines[urgency].append(came)                  #@ arrive
            continue                                     #@ arrive
        for line in lines:                               #@ search
            if line:                                     #@ search
                calls.append(line.popleft())             #@ call
                break                                    #@ call
        else:
            calls.append(0)                              #@ empty
    return calls                                         #@ end
`,
        js: `
function callAnimals(steps) {
  const lines = [[], [], [], [], [], []], front = [0, 0, 0, 0, 0, 0], calls = [];
  let came = 0;
  for (const urgency of steps) {                         //@ step
    if (urgency > 0) {                                   //@ step
      came++;                                            //@ arrive
      lines[urgency].push(came);                         //@ arrive
      continue;                                          //@ arrive
    }
    let u = 1;                                           //@ search
    while (u <= 5 && front[u] === lines[u].length) u++;  //@ search
    if (u > 5) calls.push(0);                            //@ empty call
    else calls.push(lines[u][front[u]++]);               //@ call
  }
  return calls;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] callAnimals(int[] steps) {
    List<Queue<Integer>> lines = new ArrayList<>();
    for (int u = 0; u <= 5; u++) lines.add(new ArrayDeque<>());
    int[] calls = new int[steps.length];
    int came = 0, count = 0;
    for (int urgency : steps) {                          //@ step
      if (urgency > 0) {                                 //@ step
        came++;                                          //@ arrive
        lines.get(urgency).add(came);                    //@ arrive
        continue;                                        //@ arrive
      }
      int u = 1;                                         //@ search
      while (u <= 5 && lines.get(u).isEmpty()) u++;      //@ search
      if (u > 5) calls[count++] = 0;                     //@ empty call
      else calls[count++] = lines.get(u).remove();       //@ call
    }
    return Arrays.copyOf(calls, count);                  //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> callAnimals(const vector<int>& steps) {
  vector<queue<int>> lines(6);
  vector<int> calls;
  int came = 0;
  for (int urgency : steps) {                            //@ step
    if (urgency > 0) {                                   //@ step
      came++;                                            //@ arrive
      lines[urgency].push(came);                         //@ arrive
      continue;                                          //@ arrive
    }
    int u = 1;                                           //@ search
    while (u <= 5 && lines[u].empty()) u++;              //@ search
    if (u > 5) {                                         //@ empty call
      calls.push_back(0);                                //@ empty
    } else {
      calls.push_back(lines[u].front());                 //@ call
      lines[u].pop();                                    //@ call
    }
  }
  return calls;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves equal cases to the heap',
      js: `
function callAnimals(steps) {
  const heap = [], calls = [];
  const swap = (i, j) => { const x = heap[i]; heap[i] = heap[j]; heap[j] = x; };
  let came = 0;
  for (const urgency of steps) {
    if (urgency > 0) {
      heap.push([urgency, ++came]);
      for (let i = heap.length - 1; i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]; i = (i - 1) >> 1) swap(i, (i - 1) >> 1);
    } else if (heap.length === 0) {
      calls.push(0);
    } else {
      calls.push(heap[0][1]);
      const last = heap.pop();
      if (heap.length > 0) heap[0] = last;
      for (let i = 0, next = 0; ; i = next) {
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < heap.length && heap[child][0] < heap[next][0]) next = child;
        if (next === i) break;
        swap(i, next);
      }
    }
  }
  return calls;
}
`,
    },
    {
      name: 'Takes 5 for the most urgent',
      js: `
function callAnimals(steps) {
  const lines = [[], [], [], [], [], []], front = [0, 0, 0, 0, 0, 0], calls = [];
  let came = 0;
  for (const urgency of steps) {
    if (urgency > 0) { lines[urgency].push(++came); continue; }
    let u = 5;
    while (u > 0 && front[u] === lines[u].length) u--;
    calls.push(u === 0 ? 0 : lines[u][front[u]++]);
  }
  return calls;
}
`,
    },
    {
      name: 'Calls them in the order of arrival',
      js: `
function callAnimals(steps) {
  const calls = [];
  let came = 0, called = 0;
  for (const urgency of steps) {
    if (urgency > 0) came++;
    else calls.push(called < came ? ++called : 0);
  }
  return calls;
}
`,
    },
    {
      name: 'Calls the one that came last',
      js: `
function callAnimals(steps) {
  const lines = [[], [], [], [], [], []], calls = [];
  let came = 0;
  for (const urgency of steps) {
    if (urgency > 0) { lines[urgency].push(++came); continue; }
    const line = lines.find((waiting) => waiting.length > 0);
    calls.push(line ? line.pop() : 0);
  }
  return calls;
}
`,
    },
    {
      name: 'Leaves out a call when nobody waits',
      js: `
function callAnimals(steps) {
  const lines = [[], [], [], [], [], []], front = [0, 0, 0, 0, 0, 0], calls = [];
  let came = 0;
  for (const urgency of steps) {
    if (urgency > 0) { lines[urgency].push(++came); continue; }
    const u = lines.findIndex((line, i) => front[i] < line.length);
    if (u > 0) calls.push(lines[u][front[u]++]);
  }
  return calls;
}
`,
    },
    {
      name: 'Sorts the whole day at once',
      js: `
function callAnimals(steps) {
  const animals = steps.filter((u) => u > 0).map((u, i) => [u, i + 1]);
  animals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const calls = steps.length - animals.length;
  return Array.from({ length: calls }, (_, i) => (i < animals.length ? animals[i][1] : 0));
}
`,
    },
    {
      name: 'Counts the steps and not the animals',
      js: `
function callAnimals(steps) {
  const lines = [[], [], [], [], [], []], front = [0, 0, 0, 0, 0, 0], calls = [];
  steps.forEach((urgency, step) => {
    if (urgency > 0) { lines[urgency].push(step + 1); return; }
    const u = lines.findIndex((line, i) => front[i] < line.length);
    calls.push(u > 0 ? lines[u][front[u]++] : 0);
  });
  return calls;
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving the heap the urgency only', text: 'A heap knows which value is the smallest, but not who came first. After a few calls equal cases come out in any order. The number of the animal has to be part of the comparison.', wrong: 'Leaves equal cases to the heap', shows: { steps: [4, 4, 4, 4, 0, 0, 0, 0] } },
    { title: 'Sorting everybody at the start', text: 'Sorting works if all animals are there before the first call. Here new ones arrive between the calls, and the vet does not know about them before.', wrong: 'Sorts the whole day at once', shows: { steps: [5, 0, 1, 0] } },
    { title: 'Skipping a call in an empty room', text: 'Every 0 in the list needs its number in the answer, even if nobody goes in. Otherwise all later numbers stand one place too far to the front.', wrong: 'Leaves out a call when nobody waits', shows: { steps: [0, 5, 0, 4] } },
    { title: 'Numbering the steps', text: 'Only animals get a number, calls do not. So count the arrivals by themselves and do not take the place in the list.', wrong: 'Counts the steps and not the animals', shows: { steps: [3, 1, 3, 0, 2, 0] } },
  ],
  questions: [
    { q: 'Somebody with urgency 5 could wait for ever. What can be done?', a: 'Let the waiting count. One way: every animal gets a fixed time at which its turn is due, for example arrival plus 20 minutes for each level. The heap is ordered by this time. It does not change any more, so nothing in the heap has to be moved.' },
    { q: 'What if a case gets more urgent while the animal waits?', a: 'Put a second pair with the new urgency into the heap. When an animal comes to the top that has already gone in, throw this pair away. With the five lines the old entry is skipped in the same way.' },
    { q: 'Can I do it with one number in place of a pair?', a: 'Yes: urgency times 1,000,000 plus the number of the animal. The urgency decides, and with a tie the rest does. It is a little faster, as long as the number of animals stays below the factor.' },
    { q: 'Is the heap in the library of my language stable?', a: 'No. In Python, Java and C++ equal entries come out in any order. Some sorting functions keep the order of equal values, but a heap does not promise that anywhere.' },
  ],
  related: ['which-server-takes-the-task', 'shortest-task-first', 'queue-with-changing-priorities', 'take-the-smallest-off-a-heap', 'put-a-value-into-a-heap'],
}
