const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The largest seat that is ever given out, so that the drawing keeps its width.
function highest(calls) {
  const taken = new Set()
  let most = 0
  for (const [verb, seat] of calls) {
    if (verb === 'leave') { taken.delete(seat); continue }
    let s = 1
    while (taken.has(s)) s++
    taken.add(s)
    most = Math.max(most, s)
  }
  return most
}

export default {
  rank: 645,
  title: 'The smallest free seat number',
  known: ['heap of returned numbers', 'high-water mark'],
  also: ['seat reservation manager', 'smallest number in infinite set', 'smallest available id'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['design', 'heap', 'hash set', 'greedy'],
  topics: ['heaps', 'hash-tables'],
  about: 'Everyone who comes into the reading room gets the free seat with the smallest number, while others get up and go.',

  task: [
    'The seats in a reading room have the numbers 1, 2, 3 and so on, and there is always room for one more. Build a class `ReadingRoom`, in which all seats are free at first. `take()` gives the free seat with the smallest number to somebody and returns the number.',
    '`leave(seat)` says that the person on this seat goes home. The seat is free again from then on. If nobody sits there, `leave` does nothing.',
  ],
  call: {
    kind: 'class',
    name: 'ReadingRoom',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 1000000000, least: 1, upTo: 20000, most: 12 } },
    does: { take: { gives: 'int' }, leave: { takes: { seat: 'int' } } },
  },
  examples: [
    { in: { calls: [['take'], ['take'], ['take'], ['leave', 3], ['leave', 1], ['take'], ['leave', 2], ['leave', 2], ['take'], ['take'], ['take']] }, out: [1, 2, 3, null, null, 1, null, null, 2, 3, 4], why: 'Seats 3 and 1 are left, and the 1 is given out first. The second leave for seat 2 finds nobody there, so the 2 is given out only once.' },
    { in: { calls: [['leave', 5], ['take'], ['take'], ['leave', 1], ['take'], ['take']] }, out: [null, 1, 2, null, 1, 3], why: 'Nobody has ever been on seat 5, so nothing happens. After the 1 is taken again, 3 is the smallest.' },
    { in: { calls: [['take'], ['take'], ['take'], ['take'], ['leave', 4], ['leave', 2], ['leave', 3], ['take'], ['take']] }, out: [1, 2, 3, 4, null, null, null, 2, 3], why: 'It does not matter who left first. What counts is the smallest number.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls', so: 'With thousands of people in the room you cannot begin at seat 1 each time somebody comes.' },
    { is: 'Any number from 1 to 1,000,000,000 can be named', so: 'Somebody may name a seat that was never given out. Do not make a list with a place for every number.', met: ({ calls }) => calls.some(([, x]) => x === 1000000000) },
    { is: 'There is always room for one more', so: 'You cannot write down all free seats, because there is no end to them.' },
  ],
  hints: [
    'After ten people have come and nobody has left, which seats are free? How much do you have to write down to know them all?',
    'Free seats are of two kinds: those that somebody has left, and those where nobody has ever been. How do the numbers of the two kinds compare?',
    'Of the seats that were left you only ever need the smallest. Which structure keeps it at hand while others come in?',
  ],
  asks: {
    views: { seats: { type: 'row', label: 'seats, the plain ones are free', index: false } },
    *steps() {
      const draw = (say, taken, tone = {}, vars = {}) => ({ say, vars, seats: { cells: [1, 2, 3, 4, 5], tone: { kept: taken.map((s) => s - 1).filter((i) => !Object.values(tone).flat().includes(i)), ...tone } } })
      yield draw('Three people come. They get the seats 1, 2 and 3.', [1, 2, 3], { good: [0, 1, 2] })
      yield draw('The people on seats 3 and 1 go home.', [2], { bad: [0, 2] })
      yield draw('The next one gets seat 1. It is the smallest number that is free, although 3 was left earlier.', [1, 2], { good: [0] }, { answer: 1 })
      yield draw('Seat 2 is left. Then leave 2 comes once more, but nobody is there any more, so nothing happens.', [1], { bad: [1] })
      yield draw('Now 2 and 3 are free among the seats that were in use. They go to the next two people.', [1, 2, 3], { good: [1, 2] }, { answer: 3 })
      yield draw('All three are taken again. Now seat 4 is needed, where nobody has been before.', [1, 2, 3, 4], { good: [3] }, { answer: 4 })
    },
  },
  hidden: [
    { name: 'Nobody leaves', in: { calls: [['take'], ['take'], ['take'], ['take']] }, breaks: 'Code that only hands out numbers that somebody gave back. Here nobody gives one back.' },
    { name: 'One seat again and again', in: { calls: [['take'], ['leave', 1], ['take'], ['leave', 1], ['take'], ['take']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'All leave, in any order', in: { calls: [['take'], ['take'], ['take'], ['take'], ['leave', 4], ['leave', 1], ['leave', 3], ['leave', 2], ['take'], ['take'], ['take']] }, breaks: 'Code that gives out the seat that was left last.', catches: ['Gives out the seat that was left last'] },
    { name: 'All leave, from the back', in: { calls: [['take'], ['take'], ['take'], ['leave', 3], ['leave', 2], ['leave', 1], ['take'], ['take'], ['take'], ['take']] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Left twice', in: { calls: [['take'], ['leave', 1], ['leave', 1], ['take'], ['take'], ['take']] }, breaks: 'Code that puts a seat into the heap twice.', catches: ['Puts a seat into the heap twice'] },
    { name: 'A seat that comes later', in: { calls: [['take'], ['leave', 2], ['take'], ['take'], ['take']] }, breaks: 'Code that believes a seat that was never given out.', catches: ['Believes a seat that was never given out'] },
    { name: 'A number far away', in: { calls: [['leave', 1000000000], ['take'], ['leave', 1000000000], ['take']] }, breaks: 'Code that believes a seat that was never given out.', catches: ['Believes a seat that was never given out'] },
    { name: 'Left, taken and left again', in: { calls: [['take'], ['take'], ['leave', 1], ['take'], ['leave', 1], ['leave', 2], ['take'], ['take'], ['take']] }, breaks: 'Code that takes the number of people plus one.', catches: ['Gives out the seat that was left last', 'Takes the number of people plus one'] },
    { name: 'Only one guest', in: { calls: [['take']] }, breaks: 'Code that counts the seats from 0.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that puts a seat into the heap twice, or that gives out the seat that was left last.', catches: ['Puts a seat into the heap twice', 'Gives out the seat that was left last', 'Takes the number of people plus one'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that takes the number of people plus one.', catches: ['Takes the number of people plus one'], near: ['try-from-one: js, python'] },
  ],
  random(r, n = r.int(5, 12)) {
    const big = n > 12
    let most = 0, free = []
    return { calls: r.list(n, () => {
      if (r.chance(0.6)) { if (free.length) free.pop(); else most++; return ['take'] }
      const seat = r.int(1, big ? Math.max(1, most) : most + 1)
      if (seat <= most) free.push(seat)
      return ['leave', seat]
    }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['take'] : i % 2 ? ['take'] : ['leave', Math.max(1, (n >> 1) - (i % 14))])) }),

  approaches: [
    {
      id: 'try-from-one',
      name: 'Try 1, 2, 3 until a seat is free',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. `leave` is quick. The slow call is `take`: with a thousand people in the room it finds a thousand seats taken before it comes to a free one, and it begins at 1 every time.',
      idea: 'Keep the taken numbers in a set. For `take` begin at 1 and ask the set about one number after the other. The first one that is not in there is given out and goes into the set. `leave` takes the number out of the set, and if it is not in there, nothing changes.',
      right: 'All numbers before the one that is found were in the set, so they are taken. So the found one is the smallest that is free. It is found in any case, because only finitely many seats are taken.',
      use: 'If there are never more than a few dozen people. There is nothing in it that can get out of step.',
      views: { seats: { type: 'row', label: 'seats, the plain ones are free', index: false } },
      *steps({ calls }) {
        const taken = new Set(), out = [], wide = highest(calls)
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, seats: { cells: range(1, wide + 1), tone: { kept: [...taken].map((s) => s - 1).filter((i) => !Object.values(tone).flat().includes(i)), ...tone } } })
        yield draw('begin', 'The set of taken seats is empty.')
        for (const [verb, seat] of calls) {
          if (verb === 'leave') {
            const there = taken.delete(seat)
            out.push(null)
            yield draw('leave', there ? `leave ${seat}: take the ${seat} out of the set.` : `leave ${seat}: the ${seat} is not in the set. Nothing changes.`, there ? { bad: [seat - 1] } : {})
            continue
          }
          let s = 1
          while (taken.has(s)) s++
          taken.add(s)
          out.push(s)
          yield draw(['try', 'take'], `take: ${s === 1 ? 'is 1 taken? No' : `${s === 2 ? '1 is' : s === 3 ? '1 and 2 are' : `1 to ${s - 1} are`} taken, ${s} is not`}. So give out seat ${s}.`, { pair: range(0, s - 1), good: [s - 1] }, { tried: s, answer: s })
        }
        return out
      },
      code: {
        python: `
class ReadingRoom:
    def __init__(self):
        self.taken = set()                          #@ begin

    def take(self):
        seat = 1
        while seat in self.taken:                   #@ try
            seat += 1
        self.taken.add(seat)                        #@ take
        return seat

    def leave(self, seat):
        self.taken.discard(seat)                    #@ leave
`,
        js: `
class ReadingRoom {
  constructor() {
    this.taken = new Set();                         //@ begin
  }
  take() {
    let seat = 1;
    while (this.taken.has(seat)) seat++;            //@ try
    this.taken.add(seat);                           //@ take
    return seat;
  }
  leave(seat) {
    this.taken.delete(seat);                        //@ leave
  }
}
`,
        java: `
import java.util.*;

class ReadingRoom {
  private final Set<Integer> taken = new HashSet<>();   //@ begin

  int take() {
    int seat = 1;
    while (taken.contains(seat)) seat++;            //@ try
    taken.add(seat);                                //@ take
    return seat;
  }

  void leave(int seat) {
    taken.remove(seat);                             //@ leave
  }
}
`,
        cpp: `
#include <unordered_set>
using namespace std;

class ReadingRoom {
  unordered_set<int> taken;                         //@ begin

 public:
  int take() {
    int seat = 1;
    while (taken.count(seat)) seat++;               //@ try
    taken.insert(seat);                             //@ take
    return seat;
  }

  void leave(int seat) {
    taken.erase(seat);                              //@ leave
  }
};
`,
      },
    },
    {
      id: 'left-seats-and-a-new-one',
      name: 'The seats that were left, and the first new one',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls in total. One seat goes into the heap or comes out of it, with about log n steps. If nobody has left, `take` needs one step only.',
      idea: [
        'As long as nobody leaves, a single number is enough: `fresh`, the first seat where nobody has ever been. Everything from there on is free, everything before it is taken.',
        'When somebody leaves, there is a hole before `fresh`. Put the number into a heap that has the smallest one on top. `take` looks there first. Only if the heap is empty, it gives out `fresh` and moves it on by one.',
        'A set of the taken seats stays useful. If `leave` names a seat that is not in it, nothing may happen. Otherwise the same number would be in the heap twice.',
      ],
      right: 'Every seat before `fresh` is either taken or in the heap, once. Every seat from `fresh` on is free. So all numbers in the heap are smaller than all those that were never used. If the heap holds something, its top is the smallest free seat, and if not, it is `fresh`.',
      use: 'Whenever numbers are given out and come back: seats, lockers, places in a file. They stay as small as they can.',
      views: { seats: { type: 'row', label: 'seats, the plain ones are free', index: false }, heap: { type: 'heap', label: 'heap of the seats that were left' } },
      *steps({ calls }) {
        const taken = new Set(), heap = [], out = [], wide = highest(calls)
        let fresh = 1
        const draw = (at, say, tone = {}, vars = {}, top = null) => ({ at, say, vars: { fresh, ...vars }, seats: { cells: range(1, wide + 2), tone: { kept: [...taken].map((s) => s - 1).filter((i) => !Object.values(tone).flat().includes(i)), ...tone }, at: { fresh: fresh - 1 } }, heap: { cells: heap, tone: top === null ? {} : { [top[0]]: [top[1]] } } })
        yield draw('begin', 'No seat was ever used. fresh is 1, and the heap is empty.')
        for (const [verb, seat] of calls) {
          if (verb === 'leave') {
            out.push(null)
            if (!taken.delete(seat)) { yield draw('nobody', `leave ${seat}: nobody sits there. ${heap.includes(seat) ? `The ${seat} is in the heap already and must not go in twice.` : 'Nothing changes.'}`); continue }
            let i = heap.push(seat) - 1
            while (i && heap[(i - 1) >> 1] > heap[i]) { const up = (i - 1) >> 1;[heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
            yield draw('leave', `leave ${seat}: the ${seat} goes into the heap. ${heap.length === 1 ? 'It is the only one in there.' : heap[0] === seat ? 'It is the smallest in there, so it comes to the top.' : `The ${heap[0]} on top is smaller.`}`, { bad: [seat - 1] }, {}, ['now', i])
            continue
          }
          if (!heap.length) {
            taken.add(fresh)
            out.push(fresh)
            fresh++
            yield draw('fresh', `take: the heap is empty, there is no hole before fresh. Give out ${fresh - 1}, and fresh moves on to ${fresh}.`, { good: [fresh - 2] }, { answer: fresh - 1 })
            continue
          }
          const s = heap[0]
          taken.add(s)
          out.push(s)
          yield draw('again', `take: ${s} is on top of the heap. It is smaller than fresh, as every number in there. Give it out again.`, { good: [s - 1] }, { answer: s }, ['good', 0])
          const last = heap.pop()
          if (heap.length) {
            let i = 0
            heap[0] = last
            for (let k = 1; k < heap.length; k = 2 * i + 1) {
              if (k + 1 < heap.length && heap[k + 1] < heap[k]) k++
              if (heap[k] >= heap[i]) break
              ;[heap[i], heap[k]] = [heap[k], heap[i]]
              i = k
            }
          }
        }
        return out
      },
      code: {
        python: `
import heapq

class ReadingRoom:
    def __init__(self):
        self.taken = set()                          #@ begin
        self.left = []                              #@ begin
        self.fresh = 1                              #@ begin

    def take(self):
        if self.left:
            seat = heapq.heappop(self.left)         #@ again
        else:
            seat = self.fresh                       #@ fresh
            self.fresh += 1                         #@ fresh
        self.taken.add(seat)
        return seat

    def leave(self, seat):
        if seat not in self.taken:                  #@ nobody
            return                                  #@ nobody
        self.taken.remove(seat)                     #@ leave
        heapq.heappush(self.left, seat)             #@ leave
`,
        js: `
class ReadingRoom {
  constructor() {
    this.taken = new Set();                         //@ begin
    this.left = [];                                 //@ begin
    this.fresh = 1;                                 //@ begin
  }
  take() {
    let seat;
    if (this.left.length) seat = this.pop();        //@ again
    else seat = this.fresh++;                       //@ fresh
    this.taken.add(seat);
    return seat;
  }
  leave(seat) {
    if (!this.taken.has(seat)) return;              //@ nobody
    this.taken.delete(seat);                        //@ leave
    this.push(seat);                                //@ leave
  }
  push(seat) {
    const heap = this.left;
    let i = heap.push(seat) - 1;
    while (i > 0 && heap[(i - 1) >> 1] > seat) {
      heap[i] = heap[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    heap[i] = seat;
  }
  pop() {
    const heap = this.left, top = heap[0], last = heap.pop();
    if (!heap.length) return top;
    let i = 0;
    for (let k = 1; k < heap.length; k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1] < heap[k]) k++;
      if (heap[k] >= last) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = last;
    return top;
  }
}
`,
        java: `
import java.util.*;

class ReadingRoom {
  private final Set<Integer> taken = new HashSet<>();   //@ begin
  private final PriorityQueue<Integer> left = new PriorityQueue<>();   //@ begin
  private int fresh = 1;                            //@ begin

  int take() {
    int seat;
    if (!left.isEmpty()) seat = left.poll();        //@ again
    else seat = fresh++;                            //@ fresh
    taken.add(seat);
    return seat;
  }

  void leave(int seat) {
    if (!taken.contains(seat)) return;              //@ nobody
    taken.remove(seat);                             //@ leave
    left.add(seat);                                 //@ leave
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <unordered_set>
#include <vector>
using namespace std;

class ReadingRoom {
  unordered_set<int> taken;                         //@ begin
  priority_queue<int, vector<int>, greater<int>> left;   //@ begin
  int fresh = 1;                                    //@ begin

 public:
  int take() {
    int seat;
    if (!left.empty()) {
      seat = left.top();                            //@ again
      left.pop();                                   //@ again
    } else {
      seat = fresh++;                               //@ fresh
    }
    taken.insert(seat);
    return seat;
  }

  void leave(int seat) {
    if (!taken.count(seat)) return;                 //@ nobody
    taken.erase(seat);                              //@ leave
    left.push(seat);                                //@ leave
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts a seat into the heap twice',
      js: `
class ReadingRoom {
  constructor() { this.left = []; this.fresh = 1; }
  take() {
    if (!this.left.length) return this.fresh++;
    this.left.sort((a, b) => a - b);
    return this.left.shift();
  }
  leave(seat) { if (seat < this.fresh) this.left.push(seat); }
}
`,
    },
    {
      name: 'Gives out the seat that was left last',
      js: `
class ReadingRoom {
  constructor() { this.taken = new Set(); this.left = []; this.fresh = 1; }
  take() {
    const seat = this.left.length ? this.left.pop() : this.fresh++;
    this.taken.add(seat);
    return seat;
  }
  leave(seat) { if (this.taken.delete(seat)) this.left.push(seat); }
}
`,
    },
    {
      name: 'Takes the number of people plus one',
      js: `
class ReadingRoom {
  constructor() { this.taken = new Set(); }
  take() { const seat = this.taken.size + 1; this.taken.add(seat); return seat; }
  leave(seat) { this.taken.delete(seat); }
}
`,
    },
    {
      name: 'Believes a seat that was never given out',
      js: `
class ReadingRoom {
  constructor() { this.left = new Set(); this.fresh = 1; }
  take() {
    if (!this.left.size) return this.fresh++;
    const seat = [...this.left].reduce((a, b) => Math.min(a, b));
    this.left.delete(seat);
    return seat;
  }
  leave(seat) { this.left.add(seat); }
}
`,
    },
  ],
  mistakes: [
    { title: 'The same seat twice', text: 'If `leave` comes twice for one seat and both go into the heap, two people get the same number later. Look into the set of taken seats first.', wrong: 'Puts a seat into the heap twice', shows: { calls: [['take'], ['leave', 1], ['leave', 1], ['take'], ['take']] } },
    { title: 'A stack instead of a heap', text: 'The seat that was left last is at hand most quickly, but it need not be the smallest. The order in which people go says nothing about their numbers.', wrong: 'Gives out the seat that was left last', shows: { calls: [['take'], ['take'], ['leave', 1], ['leave', 2], ['take']] } },
    { title: 'Counting the people', text: 'With 2 people in the room the next number would be 3. That is right only if they sit on 1 and 2. After somebody has left, there are holes, and a number is given out that is taken.', wrong: 'Takes the number of people plus one', shows: { calls: [['take'], ['take'], ['leave', 1], ['take']] } },
    { title: 'Believing any number', text: 'If somebody names a seat that was never given out, it must not go into the heap. It would come up there and again later, when `fresh` gets to it.', wrong: 'Believes a seat that was never given out', shows: { calls: [['leave', 2], ['take']] } },
  ],
  questions: [
    { q: 'Why not put all numbers into a heap at the beginning?', a: 'That works if you know how many seats there are, and then it costs one step for each of them before anybody comes. Here there is no largest seat. The number `fresh` stands for all seats that nobody has used yet.' },
    { q: 'Is it enough to remember the smallest free seat?', a: 'Only for one call. When this seat is given out, you need the next smallest, and to find it you have to search. If seat 1 is left and taken in turn while a thousand others sit there, the search passes all of them each time.' },
    { q: 'Does `fresh` ever go back?', a: 'It does not have to. If the last seat is left, it goes into the heap like the others. It comes out only after all smaller ones, so the order is right.' },
    { q: 'How large can the numbers get?', a: 'Never larger than the most people who were in the room at the same time. A new seat is given out only when all before it are taken.' },
    { q: 'Would a sorted set do instead of the heap?', a: 'Yes, and in Java a `TreeSet` even refuses to take a number twice. It needs about log n steps too. But a seat that was never given out must still be sorted out, so compare with `fresh`.' },
  ],
  related: ['which-server-takes-the-task', 'queue-with-changing-priorities', 'smallest-missing-positive-number', 'set-that-can-pick-by-number'],
}
