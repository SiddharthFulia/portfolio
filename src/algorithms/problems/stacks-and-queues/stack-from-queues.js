const back = (queue) => (queue.length ? [queue.length - 1] : [])
const all = (queue) => queue.map((_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))

const QUEUE = `
class Queue {
  constructor() {
    this.size = 0;
  }
  add(value) {
    const node = { value, next: null };
    if (this.size) this.last.next = node;
    else this.first = node;
    this.last = node;
    this.size++;
  }
  take() {
    const { value } = this.first;
    this.first = this.first.next;
    this.size--;
    return value;
  }
}
`

export default {
  rank: 123,
  title: 'A stack made of queues',
  also: ['implement stack using queues', 'stack with one queue'],
  level: 'easy',
  sections: ['design'],
  tags: ['stack', 'queue', 'design'],
  topics: ['queues', 'stacks'],
  about: 'Hand out the newest number first, although everything inside waits in lines where the oldest leaves first.',

  task: [
    'Build a class `QueueStack`. `push(x)` puts a number on top, `pop()` takes the newest number away and returns it, and `top()` returns the newest number without taking it away.',
    'Inside you may only use queues: put something at the back, take the front away, look at the front, ask how many are waiting. `pop` and `top` are never called when nothing is there.',
  ],
  call: {
    kind: 'class',
    name: 'QueueStack',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: -1000000000, max: 1000000000, least: 1, upTo: 1000, most: 14 } },
    does: { push: { takes: { x: 'int' } }, pop: { gives: 'int' }, top: { gives: 'int' } },
    valid({ calls }) {
      let size = 0
      for (const [verb] of calls) {
        if (verb !== 'push' && !size) return `There is a ${verb} while the stack is empty.`
        size += verb === 'push' ? 1 : verb === 'pop' ? -1 : 0
      }
    },
  },
  examples: [
    { in: { calls: [['push', 3], ['push', 8], ['push', 5], ['pop'], ['top'], ['push', 2], ['pop'], ['pop']] }, out: [null, null, null, 5, 8, null, 2, 8], why: 'The newest leaves first. After the 5 is gone the 8 is the newest, until the 2 comes. The 3 is still there at the end.' },
    { in: { calls: [['push', 6], ['push', 1], ['top'], ['top'], ['pop']] }, out: [null, null, 1, 1, 1], why: 'top only names the 1, so it is still there for the pop.' },
  ],
  limits: [
    { is: 'Up to 1,000 calls', so: 'One of the calls may go through everything that is inside. That makes at most about 500,000 moves, which is no problem.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'Do not mark an empty queue with a special number. Ask for its size.' },
  ],
  hints: [
    'In a queue the newest number stands at the very back. What has to happen before it can leave at the front?',
    'Nothing is lost when a number leaves at the front and joins the back again, or goes to a second queue.',
    'You can do this work when a number is asked for, or already when it arrives.',
  ],
  asks: {
    views: { stack: { type: 'stack', label: 'what the stack should do' }, queue: { type: 'queue', label: 'what a queue does' } },
    *steps() {
      const draw = (say, stack, queue, tone = {}, other = {}, vars = {}) => ({ say, vars, stack: { cells: stack, tone }, queue: { cells: queue, tone: other } })
      yield draw('3, 8 and 5 are pushed, in this order.', [3, 8, 5], [3, 8, 5])
      yield draw('pop has to hand out the 5, the newest of the three.', [3, 8, 5], [3, 8, 5], { good: [2] }, {}, { answer: 5 })
      yield draw('A queue would hand out the 3 at its front. That is not what is asked for.', [3, 8, 5], [3, 8, 5], {}, { bad: [0] })
      yield draw('top names the 8, now the newest, and leaves it there.', [3, 8], [8, 5], { now: [1] }, {}, { answer: 8 })
      yield draw('2 is pushed. The next two pop calls return 2 and 8. A queue would hand out 8 and 5.', [3, 8, 2], [8, 5, 2], { good: [1, 2] })
      yield draw('Inside, there may be nothing but queues. Each gives way only at its front.', [], [])
    },
  },
  cases: [
    { name: 'In and out again', in: { calls: [['push', 4], ['pop'], ['push', 9], ['pop']] } },
    { name: 'First all in, then all out', in: { calls: [['push', 1], ['push', 2], ['push', 3], ['push', 4], ['pop'], ['pop'], ['pop'], ['pop']] } },
    { name: 'The top after each pop', in: { calls: [['push', 1], ['push', 2], ['push', 3], ['top'], ['pop'], ['top'], ['pop'], ['top']] } },
    { name: 'Looking, then pushing', in: { calls: [['push', 1], ['push', 2], ['top'], ['push', 3], ['pop'], ['pop'], ['pop']] } },
    { name: 'Emptied, then filled again', in: { calls: [['push', 5], ['push', 6], ['pop'], ['pop'], ['push', 7], ['push', 8], ['top']] } },
    { name: 'Equal numbers', in: { calls: [['push', 2], ['push', 9], ['push', 9], ['pop'], ['top'], ['pop'], ['top']] } },
    { name: 'Smallest and largest values', in: { calls: [['push', -1000000000], ['push', 1000000000], ['push', 0], ['pop'], ['pop'], ['pop']] } },
    { name: 'A single call', in: { calls: [['push', 0]] } },
  ],
  large: [100, 1000],
  random(r, n = r.int(1, 14)) {
    let size = 0
    return { calls: r.list(n, () => { const verb = size ? r.pick(['push', 'push', 'pop', 'top']) : 'push'; size += verb === 'push' ? 1 : verb === 'pop' ? -1 : 0; return verb === 'push' ? [verb, r.int(-9, 20)] : [verb] }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['push', i] : ['pop'])) }),

  approaches: [
    {
      id: 'carry-over-at-pop',
      name: 'Move the others aside when one leaves',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. A push is one step, but each pop and each top moves everything to the other queue.',
      idea: [
        'Let all numbers wait in one queue, in the order in which they came. A `push` just joins the back.',
        'The newest stands last. To get at it, let all others leave at the front and join a second queue. What is left is the number you want. Afterwards the two queues change their roles.',
        '`top` does the same, only that the last number joins the second queue as well instead of leaving.',
      ],
      right: 'Moving numbers from the front of one queue to the back of another keeps their order. So the second queue holds the same line as before, without the newest or with it at the back again. The last one of a queue is always the one that came last.',
      use: 'If there are many `push` calls and only few of the others.',
      views: { numbers: { type: 'queue', label: 'numbers' }, other: { type: 'queue', label: 'other' } },
      *steps({ calls }) {
        let numbers = [], other = [], moves = 0
        const out = []
        const draw = (at, say, tone = {}, more = {}) => ({ at, say, vars: { moves }, numbers: { cells: numbers, tone }, other: { cells: other, tone: more } })
        yield draw('begin', 'Both queues are empty.')
        for (const [verb, x] of calls) {
          if (verb === 'push') {
            numbers.push(x)
            out.push(null)
            yield draw('push', `push ${x}: ${numbers.length === 1 ? 'it is the only one in the queue.' : 'it joins the back of the queue.'}`, { good: back(numbers) })
            continue
          }
          const newest = numbers.at(-1), rest = numbers.slice(0, -1)
          if (rest.length) {
            other = rest
            numbers = [newest]
            moves += rest.length
            yield draw('carry', `${verb}: the newest, ${newest}, stands at the back. Move ${list(rest)} to the other queue, then ${newest} stands in front.`, { now: [0] }, { pair: all(other) })
          }
          out.push(newest)
          if (verb === 'pop') {
            yield draw('pop', `${rest.length ? `Now ${newest} can leave` : `pop: ${newest} is alone and leaves`}. The two queues change their roles.`, { good: [0] })
          } else {
            other = [...rest, newest]
            numbers = []
            moves++
            yield draw('top', `${rest.length ? 'The answer is' : 'top: the answer is'} ${newest}. It has to stay, so it follows the others. The two queues change their roles.`, {}, { good: back(other) })
          }
          numbers = other
          other = []
        }
        yield draw([], `All ${calls.length} calls are answered. ${moves === 1 ? 'Once a number was' : `${moves} times a number was`} moved from queue to queue.`)
        return out
      },
      code: {
        python: `
from collections import deque

class QueueStack:
    def __init__(self):
        self.numbers = deque()                   #@ begin
        self.other = deque()                     #@ begin

    def push(self, x):
        self.numbers.append(x)                   #@ push

    def pop(self):
        newest = self.carry_over()
        self.numbers, self.other = self.other, self.numbers   #@ pop
        return newest                            #@ pop

    def top(self):
        newest = self.carry_over()
        self.other.append(newest)                #@ top
        self.numbers, self.other = self.other, self.numbers   #@ top
        return newest                            #@ top

    def carry_over(self):
        while len(self.numbers) > 1:             #@ carry
            self.other.append(self.numbers.popleft())   #@ carry
        return self.numbers.popleft()
`,
        js: `
class QueueStack {
  constructor() {
    this.numbers = new Queue();                  //@ begin
    this.other = new Queue();                    //@ begin
  }
  push(x) {
    this.numbers.add(x);                         //@ push
  }
  pop() {
    const newest = this.carryOver();
    [this.numbers, this.other] = [this.other, this.numbers];   //@ pop
    return newest;                               //@ pop
  }
  top() {
    const newest = this.carryOver();
    this.other.add(newest);                      //@ top
    [this.numbers, this.other] = [this.other, this.numbers];   //@ top
    return newest;                               //@ top
  }
  carryOver() {
    while (this.numbers.size > 1) {              //@ carry
      this.other.add(this.numbers.take());       //@ carry
    }
    return this.numbers.take();
  }
}
${QUEUE}`,
        java: `
import java.util.*;

class QueueStack {
  private Queue<Integer> numbers = new ArrayDeque<>();   //@ begin
  private Queue<Integer> other = new ArrayDeque<>();     //@ begin

  void push(int x) {
    numbers.add(x);                              //@ push
  }

  int pop() {
    int newest = carryOver();
    swapQueues();                                //@ pop
    return newest;                               //@ pop
  }

  int top() {
    int newest = carryOver();
    other.add(newest);                           //@ top
    swapQueues();                                //@ top
    return newest;                               //@ top
  }

  private int carryOver() {
    while (numbers.size() > 1) {                 //@ carry
      other.add(numbers.remove());               //@ carry
    }
    return numbers.remove();
  }

  private void swapQueues() {
    Queue<Integer> old = numbers;
    numbers = other;
    other = old;
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
using namespace std;

class QueueStack {
  queue<int> numbers, other;                     //@ begin

  int carryOver() {
    while (numbers.size() > 1) {                 //@ carry
      other.push(numbers.front());               //@ carry
      numbers.pop();                             //@ carry
    }
    int newest = numbers.front();
    numbers.pop();
    return newest;
  }

 public:
  void push(int x) {
    numbers.push(x);                             //@ push
  }

  int pop() {
    int newest = carryOver();
    swap(numbers, other);                        //@ pop
    return newest;                               //@ pop
  }

  int top() {
    int newest = carryOver();
    other.push(newest);                          //@ top
    swap(numbers, other);                        //@ top
    return newest;                               //@ top
  }
};
`,
      },
    },
    {
      id: 'turn-at-push',
      name: 'Turn one queue at each arrival',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Now pop and top take one step, and each push moves everything that was there before.',
      idea: [
        'Keep the numbers in the order in which they have to leave: the newest at the front. Then `pop` and `top` have nothing to do but to look there.',
        'A new number joins at the back, although it belongs at the front. So let all numbers that stand before it leave at the front and join the back again, one after the other. One queue is enough for that.',
      ],
      right: 'Before the push the queue is in the right order, newest first. The new number is behind it. When all the others have gone round once, they stand behind the new number, still in their old order. So the whole queue is in the right order again.',
      use: 'If the top is asked for more often than something is pushed. It is also shorter and needs only one queue.',
      views: { numbers: { type: 'queue', label: 'numbers, the newest in front' } },
      *steps({ calls }) {
        let numbers = [], moves = 0
        const out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { moves }, numbers: { cells: numbers, tone } })
        yield draw('begin', 'The queue is empty.')
        for (const [verb, x] of calls) {
          if (verb === 'push') {
            const old = [...numbers]
            numbers.push(x)
            out.push(null)
            yield draw('push', old.length ? `push ${x}: it joins at the back, but it has to leave before ${list(old)}.` : `push ${x}: the queue is empty, so it stands at the front right away.`, { good: back(numbers) })
            if (old.length) {
              numbers = [x, ...old]
              moves += old.length
              yield draw('turn', `Let ${list(old)} leave at the front and join the back again. Now ${x} stands in front.`, { good: [0], pair: all(numbers).slice(1) })
            }
          } else if (verb === 'pop') {
            yield draw('pop', `pop: the newest, ${numbers[0]}, stands at the front and leaves.`, { good: [0] })
            out.push(numbers[0])
            numbers = numbers.slice(1)
          } else {
            out.push(numbers[0])
            yield draw('top', `top: the front is ${numbers[0]}. It stays.`, { now: [0] })
          }
        }
        yield draw([], `All ${calls.length} calls are answered. ${moves === 1 ? 'Once a number' : `${moves} times a number`} went from the front to the back.`)
        return out
      },
      code: {
        python: `
from collections import deque

class QueueStack:
    def __init__(self):
        self.numbers = deque()                   #@ begin

    def push(self, x):
        self.numbers.append(x)                   #@ push
        for _ in range(len(self.numbers) - 1):   #@ turn
            self.numbers.append(self.numbers.popleft())   #@ turn

    def pop(self):
        return self.numbers.popleft()            #@ pop

    def top(self):
        return self.numbers[0]                   #@ top
`,
        js: `
class QueueStack {
  constructor() {
    this.numbers = new Queue();                  //@ begin
  }
  push(x) {
    this.numbers.add(x);                         //@ push
    for (let i = 1; i < this.numbers.size; i++) {   //@ turn
      this.numbers.add(this.numbers.take());     //@ turn
    }
  }
  pop() {
    return this.numbers.take();                  //@ pop
  }
  top() {
    return this.numbers.first.value;             //@ top
  }
}
${QUEUE}`,
        java: `
import java.util.*;

class QueueStack {
  private final Queue<Integer> numbers = new ArrayDeque<>();   //@ begin

  void push(int x) {
    numbers.add(x);                              //@ push
    for (int i = 1; i < numbers.size(); i++) {   //@ turn
      numbers.add(numbers.remove());             //@ turn
    }
  }

  int pop() {
    return numbers.remove();                     //@ pop
  }

  int top() {
    return numbers.peek();                       //@ top
  }
}
`,
        cpp: `
#include <queue>
using namespace std;

class QueueStack {
  queue<int> numbers;                            //@ begin

 public:
  void push(int x) {
    numbers.push(x);                             //@ push
    for (int i = 1; i < (int)numbers.size(); i++) {   //@ turn
      numbers.push(numbers.front());             //@ turn
      numbers.pop();                             //@ turn
    }
  }

  int pop() {
    int newest = numbers.front();                //@ pop
    numbers.pop();                               //@ pop
    return newest;                               //@ pop
  }

  int top() {
    return numbers.front();                      //@ top
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hands out the oldest number, like a queue',
      js: `
class QueueStack {
  constructor() { this.queue = []; }
  push(x) { this.queue.push(x); }
  pop() { return this.queue.shift(); }
  top() { return this.queue[0]; }
}
`,
    },
    {
      name: 'Notes the newest number and does not renew the note after a pop',
      js: `
class QueueStack {
  constructor() { this.queue = []; }
  push(x) { this.queue.push(x); this.newest = x; }
  pop() {
    for (let i = 1; i < this.queue.length; i++) this.queue.push(this.queue.shift());
    return this.queue.shift();
  }
  top() { return this.newest; }
}
`,
    },
    {
      name: 'Moves only one number to the back at each push',
      js: `
class QueueStack {
  constructor() { this.queue = []; }
  push(x) {
    this.queue.push(x);
    if (this.queue.length > 1) this.queue.push(this.queue.shift());
  }
  pop() { return this.queue.shift(); }
  top() { return this.queue[0]; }
}
`,
    },
    {
      name: 'Loses the number when only the top is asked for',
      js: `
class QueueStack {
  constructor() { this.queue = []; }
  push(x) {
    this.queue.push(x);
    for (let i = 1; i < this.queue.length; i++) this.queue.push(this.queue.shift());
  }
  pop() { return this.queue.shift(); }
  top() { return this.queue.shift(); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning too short', text: 'After a push all numbers that were there before have to go round, not just one. With two numbers a single move happens to be right, with three it is not.', wrong: 'Moves only one number to the back at each push', shows: { calls: [['push', 1], ['push', 2], ['push', 3], ['pop']] } },
    { title: 'Remembering the newest number in a variable', text: 'That makes `top` quick, but after a `pop` another number is the newest. The variable has to be set again, for example with the last number that was moved.', wrong: 'Notes the newest number and does not renew the note after a pop', shows: { calls: [['push', 1], ['push', 2], ['pop'], ['top']] } },
    { title: 'Losing the number in top', text: 'With two queues `top` separates the newest number from the rest. If it does not join the others afterwards, it is gone.', wrong: 'Loses the number when only the top is asked for', shows: { calls: [['push', 1], ['push', 2], ['top'], ['pop']] } },
    { title: 'Asking for the size while it changes', text: 'When a queue is emptied in a loop that counts up to its size, the size falls while the counter rises, and the loop ends halfway. Compare with what is left, or note the size before.' },
  ],
  questions: [
    { q: 'Which of the two ways is better?', a: 'It depends on the calls. The first one is quick at `push`, the second one at `pop` and `top`. If every number is pushed once and taken off once, both move about the same number of times.' },
    { q: 'Why can a queue from stacks be fast, but not a stack from queues?', a: 'Turning a stack over reverses it, and that is exactly what is needed: once reversed, the numbers can leave in peace. Moving numbers from queue to queue never reverses them, so the work begins again each time.' },
    { q: 'Can a queue hold other queues?', a: 'If that is allowed, each `push` can make a new queue with the number in front and the whole old queue behind it. Then every call takes one step. Seen from outside this is a linked list, only built in an unusual way.' },
    { q: 'What is this good for?', a: 'For practice: you see what order each of the two structures keeps and what it costs to work against it. In a real program a list that grows at its end is the stack you want.' },
  ],
  related: ['queue-from-two-stacks', 'stack-that-knows-its-minimum'],
}
