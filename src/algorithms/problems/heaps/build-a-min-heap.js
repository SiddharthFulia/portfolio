const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const upFrom = (i) => (i - 1) >> 1

export default {
  rank: 67,
  title: 'Build a heap that gives the smallest',
  known: ['priority queue', 'binary heap'],
  also: ['implement a min heap', 'heap push and pop'],
  level: 'medium',
  tags: ['heap', 'design'],
  topics: ['heaps'],
  about: 'Build a store with two calls: one puts a number in, the other takes the smallest number out.',

  task: [
    'Build a class `MinHeap`. `add(x)` puts the number `x` into the store. `take()` removes the smallest number in the store and returns it.',
    'The same number may be added several times, and then it can be taken as many times. `take` is never called while the store is empty. Both calls should be fast, also with tens of thousands of numbers inside. Do not use a ready-made priority queue.',
  ],
  call: {
    kind: 'class',
    name: 'MinHeap',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: -1000000000, max: 1000000000, least: 1, upTo: 50000, most: 14 } },
    does: { add: { takes: { x: 'int' } }, take: { gives: 'int' } },
    valid({ calls }) {
      let size = 0
      for (const [verb] of calls) {
        if (verb === 'take' && !size) return 'There is a take while the store is empty.'
        size += verb === 'add' ? 1 : -1
      }
    },
  },
  examples: [
    {
      in: { calls: [['add', 6], ['add', 9], ['add', 4], ['add', 7], ['add', 2], ['take'], ['take'], ['add', 3], ['take'], ['take']] },
      out: [null, null, null, null, null, 2, 4, null, 3, 6],
      why: 'The first two calls of take give 2 and 4. Then 3 comes in and is the smallest at once. After it, 6 is the smallest of what is left. An add returns nothing.',
    },
    { in: { calls: [['add', 5], ['add', 5], ['take'], ['take']] }, out: [null, null, 5, 5], why: 'Two equal numbers are two numbers. Each can be taken once.' },
    { in: { calls: [['add', 1], ['take'], ['add', 8], ['add', -2], ['take']] }, out: [null, 1, null, null, -2], why: 'The store was empty in between. It starts again with 8, and -2 is smaller than 8.' },
  ],
  limits: [
    { is: '1 to 50,000 calls', so: 'With 25,000 numbers inside, a search at every take comes to more than 300 million steps.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'Any number can be the smallest one, so do not mark an empty place with a number.' },
  ],
  hints: [
    'If the numbers lie in no order, adding is quick and taking is slow. If they are always sorted, it is the other way round. What lies in between?',
    'Only the smallest number has to be known at any time. Arrange the numbers as a tree in which nobody is larger than the two below, and do not care about left and right.',
    'Put a new number at the end and let it change places with the one above it while it is smaller. For a take, fill the hole at the top with the last number. Where does that one have to go?',
  ],
  asks: {
    views: { store: { type: 'set', label: 'in the store' } },
    *steps() {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, store: { cells, tone } })
      yield draw('Five calls of add put the numbers 6, 9, 4, 7 and 2 into the store.', [6, 9, 4, 7, 2])
      yield draw('take has to give the smallest one: 2. It leaves the store.', [6, 9, 4, 7, 2], { good: [2] }, { answer: 2 })
      yield draw('The next take gives 4. How long a number has been inside does not count, 6 came first and stays.', [6, 9, 4, 7], { good: [4], bad: [6] }, { answer: 4 })
      yield draw('Now 3 is added. Numbers may come in at any time, also between two takes.', [6, 9, 7, 3], { now: [3] })
      yield draw('So take gives 3, and the one after it gives 6.', [6, 9, 7, 3], { good: [3, 6] }, { answer: 3 })
      yield draw('9 and 7 are still inside. Wanted is a store in which both calls stay fast however full it is.', [9, 7])
    },
  },
  cases: [
    { name: 'One number', in: { calls: [['add', 5], ['take']] } },
    { name: 'Falling numbers', in: { calls: [['add', 5], ['add', 4], ['add', 3], ['add', 2], ['add', 1], ['take'], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'Rising numbers', in: { calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4], ['add', 5], ['take'], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'The smaller one is on the right', in: { calls: [['add', 1], ['add', 7], ['add', 3], ['add', 9], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'All the same', in: { calls: [['add', 4], ['add', 4], ['add', 4], ['take'], ['take'], ['take']] } },
    { name: 'Emptied and filled again', in: { calls: [['add', 3], ['add', 1], ['take'], ['take'], ['add', 8], ['add', 2], ['take'], ['take']] } },
    { name: 'Smallest and largest numbers', in: { calls: [['add', 1000000000], ['add', -1000000000], ['add', 0], ['take'], ['take'], ['take']] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 14)) {
    let size = 0
    const far = Math.min(1000000000, Math.max(12, 5 * n))
    return { calls: r.list(n, (i) => { const verb = size && (r.chance(0.35) || n - i <= size) ? 'take' : 'add'; size += verb === 'add' ? 1 : -1; return verb === 'add' ? [verb, r.int(-3, far)] : [verb] }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['add', i] : ['take'])) }),

  approaches: [
    {
      id: 'search-the-smallest',
      name: 'Keep no order and search at every take',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls together. An add is one step, but each take looks at every number in the store.',
      idea: 'Put every new number at the end of a list. For a `take`, walk through the whole list and remember where the smallest number is. Then fill its place with the last number of the list and make the list one shorter, so nothing has to move up.',
      right: 'The list holds exactly the numbers that were added and not yet taken. A walk over all of them cannot miss the smallest. That the last number changes its place does no harm, because the order in the list means nothing.',
      use: 'When there are many calls of `add` and only a few of `take`, or never more than a few dozen numbers.',
      views: { numbers: { type: 'row', label: 'numbers, in no order' } },
      *steps({ calls }) {
        const numbers = [], out = []
        for (const [verb, x] of calls) {
          if (verb === 'add') {
            numbers.push(x)
            out.push(null)
            yield { at: 'add', say: `add ${x}: put it at the end. No comparison is needed.`, vars: { x }, numbers: { cells: numbers, tone: { now: [numbers.length - 1] } } }
            continue
          }
          let least = 0
          for (let i = 1; i < numbers.length; i++) if (numbers[i] < numbers[least]) least = i
          const top = numbers[least], n = numbers.length
          yield { at: least ? ['search', 'lower'] : 'search', say: `take: look at ${n === 1 ? 'the only number' : `all ${n} numbers`}. The smallest is ${top}, at place ${least}.`, vars: { least }, numbers: { cells: numbers, at: { least }, tone: { now: range(0, n), good: [least] } } }
          const last = numbers.pop()
          if (least < numbers.length) numbers[least] = last
          out.push(top)
          yield { at: least < numbers.length ? ['close', 'fill'] : 'close', say: least < numbers.length ? `${top} leaves. The last number, ${last}, fills the hole.` : `${top} leaves. It was the last in the list, so there is no hole to fill.`, vars: { answer: top }, numbers: { cells: numbers, tone: { kept: least < numbers.length ? [least] : [] } } }
        }
        yield { at: 'begin', say: `All ${calls.length} calls are answered. ${numbers.length ? `In the store: ${numbers.length}.` : 'The store is empty again.'}`, vars: {}, numbers: { cells: numbers } }
        return out
      },
      code: {
        python: `
class MinHeap:
    def __init__(self):
        self.numbers = []                              #@ begin

    def add(self, x):
        self.numbers.append(x)                         #@ add

    def take(self):
        numbers = self.numbers
        least = 0                                      #@ search
        for i in range(1, len(numbers)):               #@ search
            if numbers[i] < numbers[least]:            #@ search
                least = i                              #@ lower
        top = numbers[least]
        last = numbers.pop()                           #@ close
        if least < len(numbers):                       #@ close
            numbers[least] = last                      #@ fill
        return top                                     #@ close
`,
        js: `
class MinHeap {
  constructor() {
    this.numbers = [];                                 //@ begin
  }
  add(x) {
    this.numbers.push(x);                              //@ add
  }
  take() {
    const numbers = this.numbers;
    let least = 0;                                     //@ search
    for (let i = 1; i < numbers.length; i++) {         //@ search
      if (numbers[i] < numbers[least]) least = i;      //@ search lower
    }
    const top = numbers[least];
    const last = numbers.pop();                        //@ close
    if (least < numbers.length) numbers[least] = last; //@ close fill
    return top;                                        //@ close
  }
}
`,
        java: `
import java.util.*;

class MinHeap {
  private final List<Integer> numbers = new ArrayList<>();       //@ begin

  void add(int x) {
    numbers.add(x);                                              //@ add
  }

  int take() {
    int least = 0;                                               //@ search
    for (int i = 1; i < numbers.size(); i++) {                   //@ search
      if (numbers.get(i) < numbers.get(least)) least = i;        //@ search lower
    }
    int top = numbers.get(least);
    int last = numbers.remove(numbers.size() - 1);               //@ close
    if (least < numbers.size()) numbers.set(least, last);        //@ close fill
    return top;                                                  //@ close
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class MinHeap {
  vector<int> numbers;                                 //@ begin

 public:
  void add(int x) {
    numbers.push_back(x);                              //@ add
  }

  int take() {
    int least = 0;                                     //@ search
    for (int i = 1; i < (int)numbers.size(); i++) {    //@ search
      if (numbers[i] < numbers[least]) least = i;      //@ search lower
    }
    int top = numbers[least];
    numbers[least] = numbers.back();                   //@ close fill
    numbers.pop_back();                                //@ close
    return top;                                        //@ close
  }
};
`,
      },
    },
    {
      id: 'keep-it-sorted',
      name: 'Keep the list sorted all the time',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls together. Finding the place is quick by halving, but everything behind it has to move, up to n numbers per add.',
      idea: [
        'Keep the numbers sorted with the largest in front and the smallest at the end. Then a `take` only removes the last one.',
        'For an `add`, find the place where the new number belongs by halving the list again and again. Then push it in there. All smaller numbers move one place back to make room.',
      ],
      right: 'The list is sorted at the beginning, because it is empty. Putting a number between the larger and the smaller ones keeps it sorted, and removing the last one does as well. So the smallest is at the end before every `take`.',
      use: 'When you also want to walk through the numbers in order. For the smallest alone it does too much: it sorts numbers nobody has asked for yet.',
      views: { numbers: { type: 'row', label: 'numbers, the smallest at the end' } },
      *steps({ calls }) {
        const numbers = [], out = []
        for (const [verb, x] of calls) {
          if (verb === 'add') {
            let low = 0, high = numbers.length
            while (low < high) { const mid = (low + high) >> 1; if (numbers[mid] > x) low = mid + 1; else high = mid }
            const moved = numbers.length - low
            numbers.splice(low, 0, x)
            out.push(null)
            yield { at: 'add', say: `add ${x}: its place is ${low}${low ? `, right behind ${numbers[low - 1]}` : ', at the very front'}. ${moved ? `${moved} smaller or equal ${moved === 1 ? 'number moves' : 'numbers move'} one place back.` : 'Nothing has to move.'}`, vars: { x, place: low }, numbers: { cells: numbers, at: { place: low }, tone: { now: [low], pair: range(low + 1, numbers.length) } } }
            continue
          }
          yield { at: 'take', say: `take: the smallest, ${numbers.at(-1)}, stands at the end. Remove it, the rest stays where it is.`, vars: { answer: numbers.at(-1) }, numbers: { cells: numbers, tone: { good: [numbers.length - 1] } } }
          out.push(numbers.pop())
        }
        yield { at: 'begin', say: `All ${calls.length} calls are answered. ${numbers.length ? `In the store: ${numbers.length}.` : 'The store is empty again.'}`, vars: {}, numbers: { cells: numbers } }
        return out
      },
      code: {
        python: `
class MinHeap:
    def __init__(self):
        self.numbers = []                     #@ begin

    def add(self, x):
        low, high = 0, len(self.numbers)      #@ add
        while low < high:                     #@ add
            mid = (low + high) // 2           #@ add
            if self.numbers[mid] > x:         #@ add
                low = mid + 1                 #@ add
            else:
                high = mid                    #@ add
        self.numbers.insert(low, x)           #@ add

    def take(self):
        return self.numbers.pop()             #@ take
`,
        js: `
class MinHeap {
  constructor() {
    this.numbers = [];                        //@ begin
  }
  add(x) {
    let low = 0, high = this.numbers.length;  //@ add
    while (low < high) {                      //@ add
      const mid = (low + high) >> 1;          //@ add
      if (this.numbers[mid] > x) {            //@ add
        low = mid + 1;                        //@ add
      } else {
        high = mid;                           //@ add
      }
    }
    this.numbers.splice(low, 0, x);           //@ add
  }
  take() {
    return this.numbers.pop();                //@ take
  }
}
`,
        java: `
import java.util.*;

class MinHeap {
  private final List<Integer> numbers = new ArrayList<>();   //@ begin

  void add(int x) {
    int low = 0, high = numbers.size();                      //@ add
    while (low < high) {                                     //@ add
      int mid = (low + high) / 2;                            //@ add
      if (numbers.get(mid) > x) {                            //@ add
        low = mid + 1;                                       //@ add
      } else {
        high = mid;                                          //@ add
      }
    }
    numbers.add(low, x);                                     //@ add
  }

  int take() {
    return numbers.remove(numbers.size() - 1);               //@ take
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class MinHeap {
  vector<int> numbers;                                //@ begin

 public:
  void add(int x) {
    int low = 0, high = numbers.size();               //@ add
    while (low < high) {                              //@ add
      int mid = (low + high) / 2;                     //@ add
      if (numbers[mid] > x) {                         //@ add
        low = mid + 1;                                //@ add
      } else {
        high = mid;                                   //@ add
      }
    }
    numbers.insert(numbers.begin() + low, x);         //@ add
  }

  int take() {
    int x = numbers.back();                           //@ take
    numbers.pop_back();                               //@ take
    return x;                                         //@ take
  }
};
`,
      },
    },
    {
      id: 'rise-and-sink',
      name: 'Let numbers rise and sink in a tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls together. The tree has about log n levels, and a call moves one number along a single branch, up or down.',
      idea: [
        'Read the list as a tree: below place `i` stand the places `2i + 1` and `2i + 2`. Keep one rule: nobody is larger than the two below. Then the smallest is at place 0, and left and right need no order.',
        'For an `add`, put the number at the end of the list and let it **rise**: while it is smaller than the one above it, the two change places. For a `take`, remove the top, put the last number there and let it **sink**: while one of the two below is smaller, it changes places with the smaller of them.',
      ],
      right: [
        'Rising: before the call the rule held everywhere, so only the new number and the one above it can be out of order. A swap mends this pair. The number that comes down was not larger than anything below it, so nothing new breaks there. The only doubt moves one level up, and at the top it ends.',
        'Sinking works the same way downwards. It has to be the smaller of the two below that moves up, because it will stand above the other one.',
      ],
      use: 'The standard answer whenever you need the smallest again and again while new numbers keep coming: planning tasks, shortest ways, merging lists. Python, Java and C++ have it ready in their libraries.',
      views: { tree: { type: 'heap', label: 'numbers, read as a tree' }, numbers: { type: 'row', label: 'the same numbers as a list' } },
      *steps({ calls }) {
        const heap = [], out = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, tree: { cells: heap, tone }, numbers: { cells: heap, tone } })
        const swap = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]] }
        for (const [verb, x] of calls) {
          if (verb === 'add') {
            heap.push(x)
            out.push(null)
            let i = heap.length - 1
            const above = heap[upFrom(i)]
            yield draw('add', i === 0 ? `add ${x}: it is the only number, so it is on top.` : `add ${x}: it goes to the end, place ${i}. Above it stands ${above}${x < above ? ', and that is larger.' : '. That is not larger, so it may stay.'}`, { x, i }, i && x < above ? { now: [i], bad: [upFrom(i)] } : { good: [i] })
            while (i > 0 && heap[i] < heap[upFrom(i)]) {
              const old = heap[upFrom(i)]
              swap(i, upFrom(i))
              i = upFrom(i)
              const next = heap[upFrom(i)]
              yield draw('rise', i === 0 ? `${x} and ${old} change places. ${x} is on top now.` : `${x} and ${old} change places. Above it stands ${next} now${x < next ? ', larger as well.' : ', which is not larger. Here it stays.'}`, { x, i }, i && x < next ? { now: [i], bad: [upFrom(i)] } : { good: [i] })
            }
            continue
          }
          const top = heap[0]
          yield draw(['top', heap.length > 1 ? 'fill' : 'gone'], `take: the smallest is on top, ${top}. ${heap.length > 1 ? `It leaves, and the last number, ${heap.at(-1)}, will fill its place.` : 'It leaves, and the store is empty.'}`, { answer: top }, { good: [0], pair: heap.length > 1 ? [heap.length - 1] : [] })
          const last = heap.pop()
          out.push(top)
          if (!heap.length) continue
          heap[0] = last
          for (let i = 0; ;) {
            const kids = [2 * i + 1, 2 * i + 2].filter((k) => k < heap.length), child = kids.length === 2 && heap[kids[1]] < heap[kids[0]] ? kids[1] : kids[0]
            if (child === undefined) { yield draw('stay', `${last} at place ${i} has nothing below it. The tree is in order again.`, { i }, { good: [i] }); break }
            if (heap[child] >= last) { yield draw('stay', `${last} at place ${i}: ${kids.map((k) => heap[k]).join(' and ')} below it ${kids.length > 1 ? 'are' : 'is'} not smaller. Here it stays.`, { i }, { good: [i], kept: kids }); break }
            yield draw(child === 2 * i + 2 ? ['smaller', 'second'] : 'smaller', `Below ${last} ${kids.length > 1 ? `stand ${kids.map((k) => heap[k]).join(' and ')}. The smaller one is ${heap[child]}, it may` : `stands ${heap[child]}, smaller than ${last}. It may`} stand on top of the others.`, { i, child }, { now: [i], bad: [child], kept: kids.filter((k) => k !== child) })
            swap(i, child)
            yield draw('sink', `${last} and ${heap[i]} change places. ${last} is at place ${child} now.`, { i: child }, { now: [child], good: [i] })
            i = child
          }
        }
        yield draw('begin', `All ${calls.length} calls are answered. ${heap.length ? `In the store: ${heap.length}.` : 'The store is empty again.'}`, {})
        return out
      },
      code: {
        python: `
class MinHeap:
    def __init__(self):
        self.heap = []                                     #@ begin

    def add(self, x):
        heap = self.heap
        heap.append(x)                                     #@ add
        i = len(heap) - 1                                  #@ add
        while i > 0 and heap[i] < heap[(i - 1) // 2]:      #@ rise
            up = (i - 1) // 2                              #@ rise
            heap[i], heap[up] = heap[up], heap[i]          #@ rise
            i = up                                         #@ rise

    def take(self):
        heap = self.heap
        top = heap[0]                                      #@ top
        last = heap.pop()                                  #@ top
        if not heap:                                       #@ top
            return top                                     #@ gone
        heap[0] = last                                     #@ fill
        i = 0
        while True:
            child = 2 * i + 1                              #@ smaller
            if child + 1 < len(heap) and heap[child + 1] < heap[child]:   #@ smaller
                child += 1                                 #@ second
            if child >= len(heap) or heap[child] >= heap[i]:   #@ stay
                return top                                 #@ stay
            heap[i], heap[child] = heap[child], heap[i]    #@ sink
            i = child                                      #@ sink
`,
        js: `
class MinHeap {
  constructor() {
    this.heap = [];                                        //@ begin
  }
  add(x) {
    const heap = this.heap;
    heap.push(x);                                          //@ add
    let i = heap.length - 1;                               //@ add
    while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {        //@ rise
      const up = (i - 1) >> 1;                             //@ rise
      [heap[i], heap[up]] = [heap[up], heap[i]];           //@ rise
      i = up;                                              //@ rise
    }
  }
  take() {
    const heap = this.heap;
    const top = heap[0];                                   //@ top
    const last = heap.pop();                               //@ top
    if (heap.length === 0) return top;                     //@ top gone
    heap[0] = last;                                        //@ fill
    let i = 0;
    while (true) {
      let child = 2 * i + 1;                               //@ smaller
      if (child + 1 < heap.length && heap[child + 1] < heap[child]) {   //@ smaller
        child++;                                           //@ second
      }
      if (child >= heap.length || heap[child] >= heap[i]) return top;   //@ stay
      [heap[i], heap[child]] = [heap[child], heap[i]];     //@ sink
      i = child;                                           //@ sink
    }
  }
}
`,
        java: `
import java.util.*;

class MinHeap {
  private final List<Integer> heap = new ArrayList<>();                  //@ begin

  void add(int x) {
    heap.add(x);                                                         //@ add
    int i = heap.size() - 1;                                             //@ add
    while (i > 0 && heap.get(i) < heap.get((i - 1) / 2)) {               //@ rise
      Collections.swap(heap, i, (i - 1) / 2);                            //@ rise
      i = (i - 1) / 2;                                                   //@ rise
    }
  }

  int take() {
    int top = heap.get(0);                                               //@ top
    int last = heap.remove(heap.size() - 1);                             //@ top
    if (heap.isEmpty()) return top;                                      //@ top gone
    heap.set(0, last);                                                   //@ fill
    int i = 0;
    while (true) {
      int child = 2 * i + 1;                                             //@ smaller
      if (child + 1 < heap.size() && heap.get(child + 1) < heap.get(child)) {   //@ smaller
        child++;                                                         //@ second
      }
      if (child >= heap.size() || heap.get(child) >= heap.get(i)) return top;   //@ stay
      Collections.swap(heap, i, child);                                  //@ sink
      i = child;                                                         //@ sink
    }
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class MinHeap {
  vector<int> heap;                                        //@ begin

 public:
  void add(int x) {
    heap.push_back(x);                                     //@ add
    int i = heap.size() - 1;                               //@ add
    while (i > 0 && heap[i] < heap[(i - 1) / 2]) {         //@ rise
      swap(heap[i], heap[(i - 1) / 2]);                    //@ rise
      i = (i - 1) / 2;                                     //@ rise
    }
  }

  int take() {
    int top = heap[0];                                     //@ top
    heap[0] = heap.back();                                 //@ top fill
    heap.pop_back();                                       //@ top
    int n = heap.size(), i = 0;
    while (true) {
      int child = 2 * i + 1;                               //@ smaller
      if (child + 1 < n && heap[child + 1] < heap[child]) {   //@ smaller
        child++;                                           //@ second
      }
      if (child >= n || heap[child] >= heap[i]) return top;   //@ stay gone
      swap(heap[i], heap[child]);                          //@ sink
      i = child;                                           //@ sink
    }
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always sinks to the left child',
      js: `
class MinHeap {
  constructor() { this.heap = []; }
  add(x) {
    const h = this.heap;
    let i = h.push(x) - 1;
    while (i > 0 && h[i] < h[(i - 1) >> 1]) { const up = (i - 1) >> 1; [h[i], h[up]] = [h[up], h[i]]; i = up; }
  }
  take() {
    const h = this.heap, top = h[0], last = h.pop();
    if (!h.length) return top;
    h[0] = last;
    for (let i = 0; 2 * i + 1 < h.length && h[2 * i + 1] < h[i]; i = 2 * i + 1) [h[i], h[2 * i + 1]] = [h[2 * i + 1], h[i]];
    return top;
  }
}
`,
    },
    {
      name: 'Lets a new number rise only one level',
      js: `
class MinHeap {
  constructor() { this.heap = []; }
  add(x) {
    const h = this.heap, i = h.push(x) - 1, up = (i - 1) >> 1;
    if (i > 0 && h[i] < h[up]) [h[i], h[up]] = [h[up], h[i]];
  }
  take() {
    const h = this.heap, top = h[0], last = h.pop();
    if (!h.length) return top;
    h[0] = last;
    for (let i = 0; ;) {
      let c = 2 * i + 1;
      if (c + 1 < h.length && h[c + 1] < h[c]) c++;
      if (c >= h.length || h[c] >= h[i]) return top;
      [h[i], h[c]] = [h[c], h[i]];
      i = c;
    }
  }
}
`,
    },
    {
      name: 'Puts the last number on top and leaves it there',
      js: `
class MinHeap {
  constructor() { this.heap = []; }
  add(x) {
    const h = this.heap;
    let i = h.push(x) - 1;
    while (i > 0 && h[i] < h[(i - 1) >> 1]) { const up = (i - 1) >> 1; [h[i], h[up]] = [h[up], h[i]]; i = up; }
  }
  take() {
    const h = this.heap, top = h[0], last = h.pop();
    if (h.length) h[0] = last;
    return top;
  }
}
`,
    },
    {
      name: 'Holds equal numbers only once',
      js: `
class MinHeap {
  constructor() { this.held = new Set(); }
  add(x) { this.held.add(x); }
  take() {
    const least = [...this.held].reduce((a, b) => (b < a ? b : a));
    this.held.delete(least);
    return least;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Sinking to the left without looking right', text: 'If both numbers below are smaller, the smaller one has to move up, because it will stand above the other. Otherwise a larger number ends up on top.', wrong: 'Always sinks to the left child', shows: { calls: [['add', 1], ['add', 7], ['add', 3], ['add', 9], ['take'], ['take']] } },
    { title: 'Stopping after one swap', text: 'A new number may be smaller than everybody on its branch. It has to go on rising until the one above is not larger, or until it is on top.', wrong: 'Lets a new number rise only one level', shows: { calls: [['add', 2], ['add', 3], ['add', 4], ['add', 1], ['take']] } },
    { title: 'Closing the hole by pulling numbers up', text: 'It is tempting to move the smaller child into the hole and then its smaller child after it. This leaves a gap in the middle of the list. Take the last number instead: it is the only one whose place may disappear.' },
    { title: 'Filling the top from an empty list', text: 'When the last number is taken, there is nothing left to put on top. In Python and Java writing to place 0 of the empty list is an error, so stop before.' },
    { title: 'Forgetting that numbers can repeat', text: 'Two equal numbers have to come out twice. A set, or a comparison that throws equal numbers away, loses one of them.', wrong: 'Holds equal numbers only once', shows: { calls: [['add', 2], ['add', 2], ['take'], ['take']] } },
  ],
  questions: [
    { q: 'Why does one call take only about log n steps?', a: 'Each level of the tree holds twice as many numbers as the one above it, so 100,000 numbers fit into 17 levels. A number that rises or sinks passes each level at most once.' },
    { q: 'What is the difference between a heap and a sorted list?', a: 'A sorted list knows the order of all numbers, a heap only the smallest one and a little about each branch. This smaller promise is cheaper to keep: a new number passes one branch and not half the list.' },
    { q: 'How do I get the largest number instead?', a: 'Turn both comparisons around, then the largest is on top. In Python, whose `heapq` only knows the smallest, people often add the number with its sign turned.' },
    { q: 'Can I look for some other number in a heap?', a: 'Only by looking at all of them. A heap tells you nothing about where a number is, except that it cannot be below a larger one. If you need both, keep a map from number to place beside it.' },
    { q: 'What do Python, Java and C++ call it?', a: 'Python has the functions `heappush` and `heappop` in the module `heapq`, Java the class `PriorityQueue`, C++ the type `priority_queue`. The one of C++ has the largest on top unless you tell it otherwise. JavaScript has none.' },
  ],
}
