const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (x) => (x < 0 ? `(${x})` : String(x))
const share = (sum, n) => `${sum} / ${n}`

export default {
  rank: 430,
  title: 'Average of the last k numbers',
  known: ['moving average', 'running sum'],
  also: ['moving average from data stream', 'rolling mean', 'sliding window average'],
  level: 'easy',
  sections: ['sliding-window', 'stacks-and-queues'],
  tags: ['design', 'queue', 'sliding window'],
  topics: ['queues', 'arrays'],
  about: 'A thermometer reports a number every hour. After each one, give the average of the last k of them without adding all up again.',

  task: [
    'A thermometer sends one number after the other, and nobody knows how many will come. Build a class `LastValues` that is made with a number `k`. `add(x)` takes in the next number and answers for the last `k` numbers, the new one included.',
    'So that nothing has to be rounded, `add` returns two whole numbers, `[sum, count]`: the sum of these numbers and how many they are. The average is the first divided by the second. As long as fewer than `k` numbers have come, all of them count.',
  ],
  call: {
    kind: 'class',
    name: 'LastValues',
    takes: {
      k: { type: 'int', label: 'How many count (k)', min: 1, max: 25000, most: 6 },
      calls: { type: 'calls', label: 'Numbers, one after the other', min: -1000, max: 1000, least: 1, upTo: 50000, most: 10 },
    },
    does: { add: { takes: { x: 'int' }, gives: 'int[]' } },
  },
  examples: [
    { in: { k: 3, calls: [['add', 5], ['add', 8], ['add', 2], ['add', -4], ['add', 6], ['add', 1]] }, out: [[5, 1], [13, 2], [15, 3], [6, 3], [4, 3], [3, 3]], why: 'The third number makes three. With the -4 the 5 falls out, so 8 + 2 − 4 = 6. The averages are 5, 6.5, 5, 2, about 1.33 and 1.' },
    { in: { k: 1, calls: [['add', 7], ['add', 3], ['add', 3]] }, out: [[7, 1], [3, 1], [3, 1]], why: 'With k = 1 only the newest number counts.' },
    { in: { k: 5, calls: [['add', 10], ['add', 20], ['add', 0]] }, out: [[10, 1], [30, 2], [30, 3]], why: 'Only three numbers have come, so all of them count. A 0 adds nothing to the sum, but it does count.' },
  ],
  limits: [
    { is: 'Up to 50,000 numbers', so: 'Each number should cost the same few steps, no matter how large k is.' },
    { is: 'k from 1 to 25,000', so: 'Adding up the last k numbers each time can mean more than 600 million additions.' },
    { is: 'Each number between -1,000 and 1,000', so: 'The sum stays between -25 million and 25 million, so `int` is enough.' },
  ],
  hints: [
    'Write down the numbers that count before and after a new one arrives. In how many places do the two lists differ?',
    'One number comes in at the end, and one falls out in front. What does that do to the sum?',
    'You have to know which number falls out. It is the one that has been there longest. Which structure hands out the oldest first?',
  ],
  asks: {
    views: { all: { type: 'row', label: 'numbers so far' } },
    *steps({ calls }) {
      const xs = calls.map(([, x]) => x)
      const draw = (say, n, tone = {}, vars = {}, k = 3) => ({ say, vars: { k: 3, ...vars }, all: { cells: xs.slice(0, n), tone, span: n ? { 'they count': [Math.max(0, n - k), n - 1] } : {} } })
      yield draw('The first number is 5. Only this one is there, so the answer is 5 and 1.', 1, { now: [0] }, { answer: [5, 1] })
      yield draw('8 comes. Two numbers count now: 13 and 2. The average would be 6.5.', 2, { now: [1] }, { answer: [13, 2] })
      yield draw('With the 2 there are three numbers, as many as k says: 15 and 3.', 3, { now: [2] }, { answer: [15, 3] })
      yield draw('-4 comes, and the 5 does not count any more. 8 + 2 − 4 = 6.', 4, { now: [3], bad: [0] }, { answer: [6, 3] })
      yield draw('It does not begin anew after three numbers. The three that count move on by one place each time.', 5, { now: [4], gone: [0, 1] }, { answer: [4, 3] })
      yield draw('So there is one answer for each number that comes, always about the last three.', 6, { now: [5], gone: [0, 1, 2] }, { answer: [3, 3] })
    },
  },
  hidden: [
    { name: 'A single number', in: { k: 4, calls: [['add', -7]] }, breaks: 'Code that always says k, also while fewer have come.', catches: ['Always says k, also while fewer have come'] },
    { name: 'Exactly k numbers', in: { k: 3, calls: [['add', 1], ['add', 2], ['add', 4]] }, breaks: 'Code that always says k, also while fewer have come.', catches: ['Always says k, also while fewer have come'] },
    { name: 'One more than k', in: { k: 3, calls: [['add', 1], ['add', 2], ['add', 4], ['add', 8]] }, breaks: 'Code that never lets the oldest number go.', catches: ['Never lets the oldest number go', 'Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'] },
    { name: 'All the same', in: { k: 2, calls: [['add', 6], ['add', 6], ['add', 6], ['add', 6]] }, breaks: 'Code that begins anew after every k numbers.', catches: ['Never lets the oldest number go', 'Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'] },
    { name: 'The sum comes back to 0', in: { k: 2, calls: [['add', 5], ['add', -5], ['add', 5], ['add', -5], ['add', 0]] }, breaks: 'Code that lets one number too many count.', catches: ['Never lets the oldest number go', 'Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'] },
    { name: 'Zeros in front', in: { k: 3, calls: [['add', 0], ['add', 0], ['add', 9], ['add', 1], ['add', 1]] }, breaks: 'Code that begins anew after every k numbers, or that lets one number too many count.', catches: ['Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'] },
    { name: 'The window passes twice over its length', in: { k: 2, calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4], ['add', 5], ['add', 6]] }, breaks: 'Code that never lets the oldest number go, or that begins anew after every k numbers.', catches: ['Never lets the oldest number go', 'Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'] },
    { name: 'Smallest and largest values', in: { k: 2, calls: [['add', 1000], ['add', 1000], ['add', -1000], ['add', -1000]] }, breaks: 'Code that never lets the oldest number go, or that lets one number too many count.', catches: ['Never lets the oldest number go', 'Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that always says k, also while fewer have come.', catches: ['Never lets the oldest number go', 'Always says k, also while fewer have come', 'Begins anew after every k numbers', 'Lets one number too many count'], near: ['add-up-each-time: python'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Add up the last k each time” runs out of time here in Python.', catches: ['add-up-each-time: python', 'Never lets the oldest number go', 'Begins anew after every k numbers'], near: ['add-up-each-time: js, java'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ k: n > 10 ? r.int(1, n >> 1) : r.int(1, 4), calls: r.list(n, () => ['add', n > 10 ? r.int(-1000, 1000) : r.int(-5, 12)]) }),
  worst: (n) => ({ k: Math.max(1, n >> 1), calls: Array.from({ length: n }, (_, i) => ['add', ((i * 37) % 2001) - 1000]) }),

  approaches: [
    {
      id: 'add-up-each-time',
      name: 'Add up the last k each time',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'For n numbers in total. Each new one adds up k numbers, although k − 1 of them were added up just before.',
      idea: 'Append each number to a list. For the answer walk through the last k entries of the list, or through all if there are fewer, and add them up.',
      right: 'The list holds all numbers in the order in which they came, so its last k entries are exactly those that count. They are added up anew for each answer, therefore an old mistake cannot live on.',
      use: 'If k is small, say 3 or 7. It also has an advantage with decimal numbers, because rounding errors do not pile up.',
      views: { all: { type: 'row', label: 'numbers so far' } },
      *steps({ k, calls }) {
        const all = [], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { k, ...vars }, all: { cells: all, tone, span: vars.first === undefined ? {} : { 'added up': [vars.first, all.length - 1] } } })
        yield draw('begin', `After each number we want the sum of the last ${k === 1 ? 'one' : k}. This way adds them up anew each time.`)
        for (const [, x] of calls) {
          all.push(x)
          yield draw('add', `${x} arrives and goes to the end of the list.`, { now: [all.length - 1] })
          const first = Math.max(0, all.length - k), part = all.slice(first), sum = part.reduce((a, b) => a + b, 0)
          out.push([sum, part.length])
          yield draw('sum', part.length > 1 ? `Add up the last ${part.length}: ${part.length < 7 ? `${part.map((y, i) => (i ? signed(y) : y)).join(' + ')} = ${sum}` : `the sum is ${sum}`}. The average is ${share(sum, part.length)}.` : `Only this one counts. The sum is ${sum}.`, { gone: range(0, first), now: range(first, all.length) }, { first, sum, count: part.length })
        }
        yield draw([], `All ${calls.length} numbers are answered.`)
        return out
      },
      code: {
        python: `
class LastValues:
    def __init__(self, k):
        self.k = k                               #@ begin
        self.numbers = []                        #@ begin

    def add(self, x):
        self.numbers.append(x)                   #@ add
        first = max(0, len(self.numbers) - self.k)   #@ sum
        total = 0                                #@ sum
        for i in range(first, len(self.numbers)):    #@ sum
            total += self.numbers[i]             #@ sum
        return [total, len(self.numbers) - first]
`,
        js: `
class LastValues {
  constructor(k) {
    this.k = k;                                  //@ begin
    this.numbers = [];                           //@ begin
  }
  add(x) {
    this.numbers.push(x);                        //@ add
    const n = this.numbers.length, first = Math.max(0, n - this.k);   //@ sum
    let sum = 0;                                 //@ sum
    for (let i = first; i < n; i++) sum += this.numbers[i];   //@ sum
    return [sum, n - first];
  }
}
`,
        java: `
import java.util.*;

class LastValues {
  private final int k;                           //@ begin
  private final List<Integer> numbers = new ArrayList<>();   //@ begin

  LastValues(int k) {
    this.k = k;                                  //@ begin
  }

  int[] add(int x) {
    numbers.add(x);                              //@ add
    int n = numbers.size(), first = Math.max(0, n - k);   //@ sum
    int sum = 0;                                 //@ sum
    for (int i = first; i < n; i++) sum += numbers.get(i);   //@ sum
    return new int[]{sum, n - first};
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LastValues {
  int k;                                         //@ begin
  vector<int> numbers;                           //@ begin

 public:
  LastValues(int k) : k(k) {}                    //@ begin

  vector<int> add(int x) {
    numbers.push_back(x);                        //@ add
    int n = numbers.size(), first = max(0, n - k);   //@ sum
    int sum = 0;                                 //@ sum
    for (int i = first; i < n; i++) sum += numbers[i];   //@ sum
    return {sum, n - first};
  }
};
`,
      },
    },
    {
      id: 'queue-and-running-sum',
      name: 'A queue and a running sum',
      time: 'O(n)', space: 'O(k)',
      cost: 'For n numbers in total. Each one is added once, taken away once, and passes through the queue once. The queue never holds more than k + 1. The JavaScript version only moves a mark past the front, so its list grows to n numbers.',
      idea: [
        'Two answers in a row differ in two numbers only: the new one comes in, the oldest falls out. So keep the sum, add the new number and take the oldest away.',
        'To know the oldest you need the last k numbers in the order in which they came. A queue does that: new ones go to the back, the oldest leaves at the front. It leaves as soon as the queue holds more than k.',
      ],
      right: 'After each call the queue holds exactly the numbers that count, because one comes in and at most one too many leaves. The sum is changed by the same two numbers. If it was right before, it is right afterwards, and at the start, with nothing in the queue, 0 is right.',
      use: 'As a rule for a sum, a count or an average of the last k things of a stream: keep the result and correct it by what comes and what goes.',
      views: { all: { type: 'row', label: 'numbers so far' }, queue: { type: 'queue', label: 'those that count' } },
      *steps({ k, calls }) {
        const all = [], queue = [], out = []
        let sum = 0
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { k, sum, ...vars }, all: { cells: all, tone: { gone: range(0, all.length - queue.length) } }, queue: { cells: queue, tone } })
        yield draw('begin', 'From one answer to the next only two numbers change: one comes, one goes. So keep the sum, and a queue that knows who goes next.')
        for (const [, x] of calls) {
          const before = sum
          all.push(x)
          queue.push(x)
          sum += x
          yield draw('add', `${x} joins at the back. The sum goes from ${before} to ${sum}.`, { good: [queue.length - 1] })
          if (queue.length > k) {
            const old = queue[0]
            yield draw('drop', `Now there are ${queue.length}, one too many. The oldest, ${old}, leaves in front, and the sum becomes ${sum} − ${signed(old)} = ${sum - old}.`, { bad: [0] }, { sum: sum - old })
            queue.shift()
            sum -= old
          }
          out.push([sum, queue.length])
          yield draw('answer', `The answer is ${sum} and ${queue.length}. ${queue.length < k ? `Fewer than ${k} have come, so nobody has to leave yet.` : `The average is ${share(sum, queue.length)}.`}`, { kept: range(0, queue.length) }, { count: queue.length })
        }
        yield draw([], `All ${calls.length} numbers are answered.`)
        return out
      },
      code: {
        python: `
from collections import deque

class LastValues:
    def __init__(self, k):
        self.k = k                               #@ begin
        self.queue = deque()                     #@ begin
        self.sum = 0                             #@ begin

    def add(self, x):
        self.queue.append(x)                     #@ add
        self.sum += x                            #@ add
        if len(self.queue) > self.k:             #@ drop
            self.sum -= self.queue.popleft()     #@ drop
        return [self.sum, len(self.queue)]       #@ answer
`,
        js: `
class LastValues {
  constructor(k) {
    this.k = k;                                  //@ begin
    // the queue begins at place first
    this.numbers = [];
    this.first = 0;                              //@ begin
    this.sum = 0;                                //@ begin
  }
  add(x) {
    this.numbers.push(x);                        //@ add
    this.sum += x;                               //@ add
    if (this.numbers.length - this.first > this.k) {   //@ drop
      this.sum -= this.numbers[this.first++];    //@ drop
    }
    return [this.sum, this.numbers.length - this.first];   //@ answer
  }
}
`,
        java: `
import java.util.*;

class LastValues {
  private final int k;                           //@ begin
  private final Deque<Integer> queue = new ArrayDeque<>();   //@ begin
  private int sum = 0;                           //@ begin

  LastValues(int k) {
    this.k = k;                                  //@ begin
  }

  int[] add(int x) {
    queue.addLast(x);                            //@ add
    sum += x;                                    //@ add
    if (queue.size() > k) {                      //@ drop
      sum -= queue.removeFirst();                //@ drop
    }
    return new int[]{sum, queue.size()};         //@ answer
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

class LastValues {
  int k;                                         //@ begin
  queue<int> numbers;                            //@ begin
  int sum = 0;                                   //@ begin

 public:
  LastValues(int k) : k(k) {}                    //@ begin

  vector<int> add(int x) {
    numbers.push(x);                             //@ add
    sum += x;                                    //@ add
    if ((int)numbers.size() > k) {               //@ drop
      sum -= numbers.front();                    //@ drop
      numbers.pop();                             //@ drop
    }
    return {sum, (int)numbers.size()};           //@ answer
  }
};
`,
      },
    },
    {
      id: 'write-over-the-oldest',
      name: 'Write each number over the oldest',
      time: 'O(n)', space: 'O(k)',
      cost: 'For n numbers in total: one subtraction, one addition and one write for each. The list has k places from the beginning and never grows.',
      idea: [
        'Take a list with exactly k places, all 0. The numbers are written into it from left to right, and after the last place it goes on at the first one, like the hand of a clock.',
        'Then the new number always lands where the oldest stands. So take the value of this place off the sum, write the new one there, and add it.',
        'The first k numbers land on zeros. Taking off a 0 changes nothing, so the beginning needs no special case. Only the count has to stop at k.',
      ],
      right: 'The place for number n is n modulo k, the rest that is left when you divide n by k. The number that was written there last came exactly k numbers earlier, and this is the one that does not count any more. All other places hold the k − 1 numbers in between. So the list always holds just the numbers that count, plus zeros for those that have not come yet.',
      use: 'In small devices and wherever memory has to be fixed from the start. No structure is needed, only a list and a counter.',
      views: { all: { type: 'row', label: 'numbers so far' }, ring: { type: 'row', label: 'list with k places' } },
      *steps({ k, calls }) {
        const all = [], ring = Array(k).fill(0), out = []
        let sum = 0
        const draw = (at, say, tone = {}, pointers = {}, vars = {}) => ({ at, say, vars: { k, sum, ...vars }, all: { cells: all, tone: { gone: range(0, Math.max(0, all.length - k)) } }, ring: { cells: ring, at: pointers, tone } })
        yield draw('begin', `Only ${k === 1 ? 'one number counts, so one place is' : `${k} numbers count, so ${k} places are`} enough. Each new number is written over the oldest one.`)
        for (const [n, [, x]] of calls.entries()) {
          const place = n % k, old = ring[place], before = sum
          all.push(x)
          yield draw('place', `${x} is number ${n}, counted from 0. ${n} modulo ${k} is ${place}, so it belongs into place ${place}. ${n < k ? 'That place is still free.' : `There stands the oldest, ${old}.`}`, { [n < k ? 'now' : 'bad']: [place] }, { place })
          sum += x - old
          ring[place] = x
          const count = Math.min(n + 1, k)
          out.push([sum, count])
          yield draw(['write', 'answer'], `Take ${old} off the sum, add ${x}, and write it down: ${before} − ${signed(old)} + ${signed(x)} = ${sum}. ${count === 1 ? 'One number counts' : `${count} numbers count`}.`, { good: [place] }, { place }, { count })
        }
        yield draw([], `All ${calls.length} numbers are answered. The list never had more than ${k === 1 ? 'one place' : `${k} places`}.`)
        return out
      },
      code: {
        python: `
class LastValues:
    def __init__(self, k):
        self.ring = [0] * k                      #@ begin
        self.n = 0                               #@ begin
        self.sum = 0                             #@ begin

    def add(self, x):
        k = len(self.ring)
        place = self.n % k                       #@ place
        self.sum += x - self.ring[place]         #@ write
        self.ring[place] = x                     #@ write
        self.n += 1
        return [self.sum, min(self.n, k)]        #@ answer
`,
        js: `
class LastValues {
  constructor(k) {
    this.ring = Array(k).fill(0);                //@ begin
    this.n = 0;                                  //@ begin
    this.sum = 0;                                //@ begin
  }
  add(x) {
    const k = this.ring.length;
    const place = this.n % k;                    //@ place
    this.sum += x - this.ring[place];            //@ write
    this.ring[place] = x;                        //@ write
    this.n++;
    return [this.sum, Math.min(this.n, k)];      //@ answer
  }
}
`,
        java: `
class LastValues {
  private final int[] ring;                      //@ begin
  private int n = 0, sum = 0;                    //@ begin

  LastValues(int k) {
    ring = new int[k];                           //@ begin
  }

  int[] add(int x) {
    int place = n % ring.length;                 //@ place
    sum += x - ring[place];                      //@ write
    ring[place] = x;                             //@ write
    n++;
    return new int[]{sum, Math.min(n, ring.length)};   //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LastValues {
  vector<int> ring;                              //@ begin
  int n = 0, sum = 0;                            //@ begin

 public:
  LastValues(int k) : ring(k) {}                 //@ begin

  vector<int> add(int x) {
    int k = ring.size();
    int place = n % k;                           //@ place
    sum += x - ring[place];                      //@ write
    ring[place] = x;                             //@ write
    n++;
    return {sum, min(n, k)};                     //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never lets the oldest number go',
      js: `
class LastValues {
  constructor(k) { this.sum = 0; this.count = 0; this.k = k; }
  add(x) {
    this.sum += x;
    this.count++;
    return [this.sum, Math.min(this.count, this.k)];
  }
}
`,
    },
    {
      name: 'Always says k, also while fewer have come',
      js: `
class LastValues {
  constructor(k) { this.k = k; this.list = []; }
  add(x) {
    this.list.push(x);
    return [this.list.slice(-this.k).reduce((a, b) => a + b, 0), this.k];
  }
}
`,
    },
    {
      name: 'Begins anew after every k numbers',
      js: `
class LastValues {
  constructor(k) { this.k = k; this.sum = 0; this.count = 0; }
  add(x) {
    if (this.count === this.k) this.sum = this.count = 0;
    this.sum += x;
    this.count++;
    return [this.sum, this.count];
  }
}
`,
    },
    {
      name: 'Lets one number too many count',
      js: `
class LastValues {
  constructor(k) { this.k = k; this.list = []; this.sum = 0; }
  add(x) {
    if (this.list.length > this.k) this.sum -= this.list.shift();
    this.list.push(x);
    this.sum += x;
    return [this.sum, this.list.length];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding without taking away', text: 'A sum of all numbers so far is easy to keep, but it is another question. From the number after the k-th on, one has to leave for each that comes.', wrong: 'Never lets the oldest number go', shows: { k: 2, calls: [['add', 1], ['add', 2], ['add', 3]] } },
    { title: 'Dividing by k from the start', text: 'As long as fewer than k numbers are there, the average has to be taken over those that have come. With k = 4 and a single 8 it is 8, not 2.', wrong: 'Always says k, also while fewer have come', shows: { k: 4, calls: [['add', 8]] } },
    { title: 'Cutting the stream into blocks', text: 'The last three numbers after the fourth are the second to the fourth. They are not a new block that begins with the fourth. The window moves on by one place, it does not jump.', wrong: 'Begins anew after every k numbers', shows: { k: 3, calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4]] } },
    { title: 'Checking the length at the wrong moment', text: 'If you look whether somebody has to leave before the new number is in, compare with `>=`. If you look afterwards, compare with `>`. Looking before with `>` lets one too many count, looking afterwards with `>=` one too few.', wrong: 'Lets one number too many count', shows: { k: 2, calls: [['add', 1], ['add', 1], ['add', 1]] } },
  ],
  questions: [
    { q: 'Why does add return the sum and not the average?', a: 'Because 4 / 3 has no exact form as a decimal number, and languages print it in different ways. Sum and count are whole numbers, so they can be compared exactly. You divide only when you show the result.' },
    { q: 'What goes wrong with decimal numbers?', a: 'Each addition and each subtraction rounds a little. In a running sum these errors stay and add up over millions of values. A common cure is to add up the last k anew from time to time.' },
    { q: 'How do I get the largest of the last k numbers instead?', a: 'Not in this way, because a maximum cannot be corrected when the largest number leaves. You need a second queue that holds the candidates in falling order.' },
    { q: 'What is an exponential moving average?', a: 'A different average, in which every old number still counts, but less and less. The new value is a part of the new number plus the rest of the old average. It needs one single number and no list at all.' },
    { q: 'What if the last hour should count and not the last k numbers?', a: 'Then store the time with each number and let the front of the queue leave as long as it is too old. More than one can leave at a time, so the `if` becomes a `while`. Each number still leaves only once.' },
  ],
}
