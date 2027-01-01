const top = (stack) => (stack.length ? [stack.length - 1] : [])
const all = (stack) => stack.map((_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))

export default {
  rank: 48,
  title: 'A queue made of two stacks',
  also: ['implement queue using stacks', 'queue with two stacks'],
  level: 'easy',
  sections: ['design'],
  tags: ['queue', 'stack', 'design'],
  topics: ['queues', 'stacks'],
  about: 'Let numbers leave in the order in which they came, with nothing inside but two stacks.',

  task: [
    'Build a class `StackQueue` that works like the line at a counter. `add(x)` puts a number at the end, `take()` removes the number that has waited longest and returns it, and `first()` returns that number without removing it.',
    'Inside you may only use two stacks: put something on top, take the top off, look at the top, ask whether a stack is empty. `take` and `first` are never called when nothing is there.',
  ],
  call: {
    kind: 'class',
    name: 'StackQueue',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: -1000000000, max: 1000000000, least: 1, upTo: 50000, most: 14 } },
    does: { add: { takes: { x: 'int' } }, take: { gives: 'int' }, first: { gives: 'int' } },
    valid({ calls }) {
      let size = 0
      for (const [verb] of calls) {
        if (verb !== 'add' && !size) return `There is a ${verb} while the queue is empty.`
        size += verb === 'add' ? 1 : verb === 'take' ? -1 : 0
      }
    },
  },
  examples: [
    { in: { calls: [['add', 4], ['add', 7], ['add', 1], ['take'], ['add', 9], ['first'], ['take'], ['take'], ['take']] }, out: [null, null, null, 4, null, 7, 7, 1, 9], why: 'The numbers leave in the order 4, 7, 1, 9, just as they came. first names the 7 and leaves it there. An add returns nothing.' },
    { in: { calls: [['add', 5], ['add', 6], ['first'], ['first'], ['take']] }, out: [null, null, 5, 5, 5], why: 'Asking for the first number twice changes nothing.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'If each `add` moves everything that is inside, that can be billions of moves.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'No number is free to mean “nothing is here”. Ask the stack whether it is empty.' },
  ],
  hints: [
    'Take a pile of three plates and put them one by one onto a second pile. What has happened to their order?',
    'A stack hands out the newest first. Turned over onto a second stack, the oldest lies on top.',
    'Do you have to turn the pile back afterwards? What may stay where it is, and until when?',
  ],
  asks: {
    views: { queue: { type: 'queue', label: 'what the queue should do' }, stack: { type: 'stack', label: 'what a stack does' } },
    *steps() {
      const draw = (say, queue, stack, tone = {}, other = {}, vars = {}) => ({ say, vars, queue: { cells: queue, tone }, stack: { cells: stack, tone: other } })
      yield draw('4, 7 and 1 come in, in this order.', [4, 7, 1], [4, 7, 1])
      yield draw('take has to hand out the 4, because it has waited longest.', [4, 7, 1], [4, 7, 1], { good: [0] }, {}, { answer: 4 })
      yield draw('A stack would hand out the 1. That is not what is asked for.', [4, 7, 1], [4, 7, 1], {}, { bad: [2] })
      yield draw('9 comes in later and waits behind the others.', [7, 1, 9], [4, 7, 9], { now: [2] })
      yield draw('first only names the 7. It stays where it is.', [7, 1, 9], [4, 7, 9], { now: [0] }, {}, { answer: 7 })
      yield draw('The next three take calls return 7, 1 and 9. A stack would hand out 9, 7 and 4.', [7, 1, 9], [4, 7, 9], { good: [0, 1, 2] })
      yield draw('Inside, there may be nothing but two stacks, each open only at its top.', [], [])
    },
  },
  cases: [
    { name: 'In and out again', in: { calls: [['add', 3], ['take'], ['add', 8], ['take']] } },
    { name: 'First all in, then all out', in: { calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'New ones come while old ones leave', in: { calls: [['add', 1], ['add', 2], ['take'], ['add', 3], ['take'], ['add', 4], ['take'], ['take']] } },
    { name: 'Only looking', in: { calls: [['add', 2], ['add', 5], ['first'], ['add', 6], ['first']] } },
    { name: 'Emptied, then filled again', in: { calls: [['add', 1], ['add', 2], ['take'], ['take'], ['add', 3], ['add', 4], ['first'], ['take'], ['first']] } },
    { name: 'Equal numbers', in: { calls: [['add', 7], ['add', 7], ['add', 2], ['take'], ['first'], ['take'], ['take']] } },
    { name: 'Smallest and largest values', in: { calls: [['add', 1000000000], ['add', -1000000000], ['add', 0], ['take'], ['take'], ['take']] } },
    { name: 'A single call', in: { calls: [['add', 0]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 14)) {
    let size = 0
    return { calls: r.list(n, () => { const verb = size ? r.pick(['add', 'add', 'take', 'first']) : 'add'; size += verb === 'add' ? 1 : verb === 'take' ? -1 : 0; return verb === 'add' ? [verb, r.int(-9, 20)] : [verb] }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['add', i] : ['take'])) }),

  approaches: [
    {
      id: 'turn-at-each-add',
      name: 'Keep the front on top at all times',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. take and first are quick, but each add moves every number twice: over to the helper and back.',
      idea: [
        'Let one stack hold the line in such a way that the front lies on top. Then `take` and `first` only touch the top.',
        'The price is paid by `add`: the new number belongs at the very bottom. So move everything over to a second stack, put the new number down, and move everything back.',
      ],
      right: 'Moving a pile to the other stack reverses it, moving it back reverses it once more. So the old numbers lie in the same order as before, with the new one below all of them. The oldest is on top again.',
      use: 'If there are many looks at the front and hardly any arrivals, or if every `take` has to be equally quick.',
      views: { line: { type: 'stack', label: 'line, the front is on top' }, helper: { type: 'stack', label: 'helper' } },
      *steps({ calls }) {
        const line = [], helper = [], out = []
        let moves = 0
        const draw = (at, say, tone = {}, other = {}) => ({ at, say, vars: { moves }, line: { cells: line, tone }, helper: { cells: helper, tone: other } })
        yield draw('begin', 'Both stacks are empty.')
        for (const [verb, x] of calls) {
          if (verb === 'add') {
            const old = line.length
            while (line.length) { helper.push(line.pop()); moves++ }
            if (old) yield draw('over', `add ${x}: it belongs below everything else. Move ${old === 1 ? `the ${helper[0]}` : `all ${old} numbers`} to the helper first.`, {}, { now: all(helper) })
            line.push(x)
            out.push(null)
            yield draw('put', old ? `Now the bottom is free, and ${x} goes there.` : `add ${x}: nothing is in the way.`, { good: [0] })
            while (helper.length) { line.push(helper.pop()); moves++ }
            if (old) yield draw('back', `Move ${old === 1 ? 'the other one' : 'the others'} back. ${line.at(-1)} has waited longest and lies on top again.`, { now: all(line).slice(1) })
          } else if (verb === 'take') {
            yield draw('take', `take: ${line.at(-1)} lies on top and leaves.`, { good: top(line) })
            out.push(line.pop())
          } else {
            out.push(line.at(-1))
            yield draw('first', `first: the top is ${line.at(-1)}. It stays.`, { now: top(line) })
          }
        }
        yield draw([], `All ${calls.length} calls are answered. Numbers were moved ${moves} times from stack to stack.`)
        return out
      },
      code: {
        python: `
class StackQueue:
    def __init__(self):
        self.line = []                           #@ begin
        self.helper = []                         #@ begin

    def add(self, x):
        while self.line:                         #@ over
            self.helper.append(self.line.pop())  #@ over
        self.line.append(x)                      #@ put
        while self.helper:                       #@ back
            self.line.append(self.helper.pop())  #@ back

    def take(self):
        return self.line.pop()                   #@ take

    def first(self):
        return self.line[-1]                     #@ first
`,
        js: `
class StackQueue {
  constructor() {
    this.line = [];                              //@ begin
    this.helper = [];                            //@ begin
  }
  add(x) {
    while (this.line.length) {                   //@ over
      this.helper.push(this.line.pop());         //@ over
    }
    this.line.push(x);                           //@ put
    while (this.helper.length) {                 //@ back
      this.line.push(this.helper.pop());         //@ back
    }
  }
  take() {
    return this.line.pop();                      //@ take
  }
  first() {
    return this.line[this.line.length - 1];      //@ first
  }
}
`,
        java: `
import java.util.*;

class StackQueue {
  private final Deque<Integer> line = new ArrayDeque<>();     //@ begin
  private final Deque<Integer> helper = new ArrayDeque<>();   //@ begin

  void add(int x) {
    while (!line.isEmpty()) {                    //@ over
      helper.push(line.pop());                   //@ over
    }
    line.push(x);                                //@ put
    while (!helper.isEmpty()) {                  //@ back
      line.push(helper.pop());                   //@ back
    }
  }

  int take() {
    return line.pop();                           //@ take
  }

  int first() {
    return line.peek();                          //@ first
  }
}
`,
        cpp: `
#include <stack>
using namespace std;

class StackQueue {
  stack<int> line, helper;                       //@ begin

 public:
  void add(int x) {
    while (!line.empty()) {                      //@ over
      helper.push(line.top());                   //@ over
      line.pop();                                //@ over
    }
    line.push(x);                                //@ put
    while (!helper.empty()) {                    //@ back
      line.push(helper.top());                   //@ back
      helper.pop();                              //@ back
    }
  }

  int take() {
    int x = line.top();                          //@ take
    line.pop();                                  //@ take
    return x;                                    //@ take
  }

  int first() {
    return line.top();                           //@ first
  }
};
`,
      },
    },
    {
      id: 'entry-and-exit',
      name: 'One stack to come in, one to go out',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. Each number is put on the entry, moved to the exit once, and taken off there. A single take can be slow, but only after as many quick calls.',
      idea: [
        'New numbers go on the entry stack. Numbers leave from the exit stack.',
        'When the exit is empty and somebody wants to leave, turn the entry over: move its numbers one by one onto the exit. The newest goes first and ends at the bottom, the oldest lies on top.',
        'As long as there is something on the exit, leave the entry alone. Nothing has to be moved back.',
      ],
      right: 'Everything on the exit is older than everything on the entry, because the exit is only filled when it is empty, and then with all that is there. On the exit the oldest lies on top. So the top of the exit is always the number that has waited longest.',
      use: 'The usual answer. The trick also gives a queue that knows its smallest number: take two stacks that know theirs.',
      views: { entry: { type: 'stack', label: 'entry' }, exit: { type: 'stack', label: 'exit' } },
      *steps({ calls }) {
        const entry = [], exit = [], out = []
        let moves = 0
        const draw = (at, say, tone = {}, other = {}) => ({ at, say, vars: { moves }, entry: { cells: entry, tone }, exit: { cells: exit, tone: other } })
        yield draw('begin', 'Both stacks are empty.')
        for (const [verb, x] of calls) {
          if (verb === 'add') {
            entry.push(x)
            out.push(null)
            yield draw('add', `add ${x}: put it on the entry.${exit.length ? ` The exit still holds ${list([...exit].reverse())}, older than ${x}, and is not touched.` : entry.length > 1 ? ' Nothing else moves.' : ''}`, { good: top(entry) }, exit.length ? { kept: all(exit) } : {})
            continue
          }
          if (!exit.length) {
            const n = entry.length
            yield draw('turn', `${verb}: the exit is empty. ${n === 1 ? `Move the ${entry[0]} over from the entry.` : `Turn the entry over, ${entry.at(-1)} first, so that the oldest, ${entry[0]}, ends on top.`}`, { now: all(entry) })
            while (entry.length) { exit.push(entry.pop()); moves++ }
          }
          if (verb === 'take') {
            yield draw('take', `take: ${exit.at(-1)} lies on top of the exit and leaves.`, {}, { good: top(exit) })
            out.push(exit.pop())
          } else {
            out.push(exit.at(-1))
            yield draw('first', `first: the top of the exit is ${exit.at(-1)}. It stays.`, {}, { now: top(exit) })
          }
        }
        yield draw([], `All ${calls.length} calls are answered. ${moves === 1 ? 'Only one number was' : `${moves} times a number was`} moved from stack to stack.`)
        return out
      },
      code: {
        python: `
class StackQueue:
    def __init__(self):
        self.entry = []                          #@ begin
        self.exit = []                           #@ begin

    def add(self, x):
        self.entry.append(x)                     #@ add

    def take(self):
        self.turn_over()
        return self.exit.pop()                   #@ take

    def first(self):
        self.turn_over()
        return self.exit[-1]                     #@ first

    def turn_over(self):
        if not self.exit:                        #@ turn
            while self.entry:                    #@ turn
                self.exit.append(self.entry.pop())   #@ turn
`,
        js: `
class StackQueue {
  constructor() {
    this.entry = [];                             //@ begin
    this.exit = [];                              //@ begin
  }
  add(x) {
    this.entry.push(x);                          //@ add
  }
  take() {
    this.turnOver();
    return this.exit.pop();                      //@ take
  }
  first() {
    this.turnOver();
    return this.exit[this.exit.length - 1];      //@ first
  }
  turnOver() {
    if (this.exit.length) return;                //@ turn
    while (this.entry.length) {                  //@ turn
      this.exit.push(this.entry.pop());          //@ turn
    }
  }
}
`,
        java: `
import java.util.*;

class StackQueue {
  private final Deque<Integer> entry = new ArrayDeque<>();   //@ begin
  private final Deque<Integer> exit = new ArrayDeque<>();    //@ begin

  void add(int x) {
    entry.push(x);                               //@ add
  }

  int take() {
    turnOver();
    return exit.pop();                           //@ take
  }

  int first() {
    turnOver();
    return exit.peek();                          //@ first
  }

  private void turnOver() {
    if (!exit.isEmpty()) return;                 //@ turn
    while (!entry.isEmpty()) {                   //@ turn
      exit.push(entry.pop());                    //@ turn
    }
  }
}
`,
        cpp: `
#include <stack>
using namespace std;

class StackQueue {
  stack<int> entry, exit;                        //@ begin

  void turnOver() {
    if (!exit.empty()) return;                   //@ turn
    while (!entry.empty()) {                     //@ turn
      exit.push(entry.top());                    //@ turn
      entry.pop();                               //@ turn
    }
  }

 public:
  void add(int x) {
    entry.push(x);                               //@ add
  }

  int take() {
    turnOver();
    int x = exit.top();                          //@ take
    exit.pop();                                  //@ take
    return x;                                    //@ take
  }

  int first() {
    turnOver();
    return exit.top();                           //@ first
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hands out the newest number, like a stack',
      js: `
class StackQueue {
  constructor() { this.stack = []; }
  add(x) { this.stack.push(x); }
  take() { return this.stack.pop(); }
  first() { return this.stack.at(-1); }
}
`,
    },
    {
      name: 'Turns the new ones over onto older ones',
      js: `
class StackQueue {
  constructor() { this.entry = []; this.exit = []; }
  add(x) { this.entry.push(x); }
  turn() { while (this.entry.length) this.exit.push(this.entry.pop()); }
  take() { this.turn(); return this.exit.pop(); }
  first() { this.turn(); return this.exit.at(-1); }
}
`,
    },
    {
      name: 'Takes the number away when asked for the first',
      js: `
class StackQueue {
  constructor() { this.entry = []; this.exit = []; }
  add(x) { this.entry.push(x); }
  take() {
    if (!this.exit.length) while (this.entry.length) this.exit.push(this.entry.pop());
    return this.exit.pop();
  }
  first() { return this.take(); }
}
`,
    },
    {
      name: 'Names the newest number when the exit is empty',
      js: `
class StackQueue {
  constructor() { this.entry = []; this.exit = []; }
  add(x) { this.entry.push(x); }
  take() {
    if (!this.exit.length) while (this.entry.length) this.exit.push(this.entry.pop());
    return this.exit.pop();
  }
  first() { return this.exit.length ? this.exit.at(-1) : this.entry.at(-1); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning over although the exit is not empty', text: 'Newer numbers then land on top of older ones and overtake them. Wait until the exit is empty, however long that takes.', wrong: 'Turns the new ones over onto older ones', shows: { calls: [['add', 1], ['add', 2], ['take'], ['add', 3], ['take']] } },
    { title: 'Forgetting to turn over in first', text: '`first` needs the same preparation as `take`. If the exit is empty, the oldest number lies at the bottom of the entry, where nobody can see it.', wrong: 'Names the newest number when the exit is empty', shows: { calls: [['add', 1], ['add', 2], ['first']] } },
    { title: 'Using take inside first', text: 'It gives the right answer once, but the number is gone afterwards. Put the turning over into a method of its own and let both call it.', wrong: 'Takes the number away when asked for the first', shows: { calls: [['add', 6], ['add', 8], ['first'], ['take']] } },
    { title: 'Moving everything back after each take', text: 'The answers stay right, but every call then costs as much as the first way. What lies on the exit is already in the order in which it has to leave.' },
  ],
  questions: [
    { q: 'A single take can move thousands of numbers. Why is that still called fast?', a: 'Because it cannot happen often. To move 1,000 numbers there must have been 1,000 calls of `add` before, and none of these numbers is ever moved again. Spread over all calls that is one move for each number. This way of counting is called amortized.' },
    { q: 'Would one stack be enough?', a: 'Only if you use recursion: take numbers off until the last one is reached and put the others back on the way up. The calls that wait are then the second stack, just not a visible one.' },
    { q: 'Where is such a queue really used?', a: 'In languages whose lists can only be changed at the front, a stack is all there is, and a queue is built like this. It is also the shortest way to a queue that knows its smallest number.' },
    { q: 'Can I build a queue without stacks?', a: 'Yes, and usually you would: as a list of fixed length that is used like a ring, or as a linked list with a pointer to each end.' },
  ],
  related: ['stack-that-knows-its-minimum'],
}
