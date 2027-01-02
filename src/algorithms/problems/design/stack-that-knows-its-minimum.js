export default {
  rank: 9,
  title: 'A stack that knows its minimum',
  also: ['min stack'],
  level: 'medium',
  sections: ['stacks-and-queues'],
  tags: ['stack', 'design'],
  topics: ['stacks'],
  about: 'Build a stack that can name its smallest value at any moment without searching.',

  task: [
    'Build a class `MinStack`. `push(x)` puts a number on top, `pop()` takes the top number away and returns it, and `min()` returns the smallest number in the stack without taking it away.',
    'All three should take the same short time, however many numbers the stack holds. `pop` and `min` are never called on an empty stack.',
  ],
  call: {
    kind: 'class',
    name: 'MinStack',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 14 } },
    does: { push: { takes: { x: 'int' } }, pop: { gives: 'int' }, min: { gives: 'int' } },
    valid({ calls }) {
      let size = 0
      for (const [verb] of calls) {
        if (verb !== 'push' && !size) return `There is a ${verb} while the stack is empty.`
        size += verb === 'push' ? 1 : verb === 'pop' ? -1 : 0
      }
    },
  },
  examples: [
    { in: { calls: [['push', 6], ['push', 3], ['push', 8], ['min'], ['pop'], ['pop'], ['min']] }, out: [null, null, null, 3, 8, 3, 6], why: 'With 6, 3, 8 in the stack the smallest is 3. After 8 and 3 are gone only 6 is left. A push returns nothing.' },
    { in: { calls: [['push', 2], ['push', 2], ['pop'], ['min']] }, out: [null, null, 2, 2], why: 'One of the two equal numbers is still there.' },
  ],
  limits: [
    { is: 'Up to 100,000 calls', so: 'If each `min` looks at every number, that can be more than 2 billion steps.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'Do not start with a “very large” number of your own. Start with the first one pushed.' },
  ],
  hints: [
    'One variable for the smallest number is not enough. When does it go wrong?',
    'What was the smallest number just before the top one was put on? If you had written it down then, you would know it now.',
    'Give each number a note with the smallest value from the bottom up to it.',
  ],
  asks: {
    views: { stack: { type: 'stack', label: 'stack' } },
    *steps() {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, stack: { cells, tone } })
      yield draw('push puts a number on top. Here 6, then 3, then 8.', [6, 3, 8], { good: [2] })
      yield draw('min answers 3, the smallest of the three. The 3 stays where it is.', [6, 3, 8], { now: [1] }, { answer: 3 })
      yield draw('pop takes the top number away, here 8. It does not take the smallest.', [6, 3, 8], { bad: [2] }, { answer: 8 })
      yield draw('The next pop takes 3, which was the smallest until now.', [6, 3], { bad: [1] }, { answer: 3 })
      yield draw('Now min has to answer 6.', [6], { now: [0] }, { answer: 6 })
      yield draw('Each of the three calls has to take the same short time, also with thousands of numbers inside.', [6])
    },
  },
  hidden: [
    { name: 'One number', in: { calls: [['push', 5], ['min'], ['pop']] }, breaks: 'Code that takes a number off without giving it back.', catches: ['Takes a number off without giving it back'] },
    { name: 'Falling numbers', in: { calls: [['push', 3], ['push', 2], ['push', 1], ['min'], ['pop'], ['min'], ['pop'], ['min']] }, breaks: 'Code that keeps only one smallest number.', catches: ['Keeps only one smallest number', 'Takes a number off without giving it back'] },
    { name: 'Rising numbers', in: { calls: [['push', 1], ['push', 2], ['push', 3], ['min'], ['pop'], ['pop'], ['min']] }, breaks: 'Code that takes a number off without giving it back.', catches: ['Takes a number off without giving it back'] },
    { name: 'The smallest twice', in: { calls: [['push', 5], ['push', 1], ['push', 1], ['pop'], ['min'], ['pop'], ['min']] }, breaks: 'Code that skips equal numbers.', catches: ['Keeps only one smallest number', 'Skips equal numbers', 'Takes a number off without giving it back'] },
    { name: 'Emptied and filled again', in: { calls: [['push', 1], ['pop'], ['push', 9], ['min']] }, breaks: 'Code that keeps only one smallest number, or that takes a number off without giving it back.', catches: ['Keeps only one smallest number', 'Takes a number off without giving it back'] },
    { name: 'Smallest and largest', in: { calls: [['push', 1000000000], ['min'], ['push', -1000000000], ['min'], ['pop'], ['min']] }, breaks: 'Code that keeps only one smallest number, or that takes a number off without giving it back.', catches: ['Keeps only one smallest number', 'Takes a number off without giving it back'] },
    { name: 'A single 0', in: { calls: [['push', 0]] }, breaks: 'Code that compares a new number with the one below it, although there is none.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that skips equal numbers, or that keeps only one smallest number.', catches: ['Keeps only one smallest number', 'Skips equal numbers'], near: ['search-each-time: python, java'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Search when asked” runs out of time here in some languages.', catches: ['search-each-time: python, java'], near: ['search-each-time: js, cpp'] },
  ],
  random(r, n = r.int(1, 14)) {
    let size = 0
    return { calls: r.list(n, () => { const verb = size ? r.pick(['push', 'push', 'pop', 'min']) : 'push'; size += verb === 'push' ? 1 : verb === 'pop' ? -1 : 0; return verb === 'push' ? [verb, r.int(-4, 8)] : [verb] }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['push', i] : ['min'])) }),

  approaches: [
    {
      id: 'search-each-time',
      name: 'Search when asked',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Putting on and taking off is quick, but each question for the smallest number looks at the whole stack.',
      idea: 'Keep the numbers in a list. `push` appends to it and `pop` removes the last one. When `min` is called, walk through all numbers and return the smallest. With 50,000 numbers in the stack and 50,000 questions that makes 2.5 billion looks. In Python, the `min(...)` inside the method is the function of the language. The method itself would be called with `self.min()`.',
      right: 'The list always holds exactly the numbers in the stack, in the order in which they came. Looking at all of them cannot miss the smallest.',
      use: 'If the smallest number is asked for rarely. Otherwise only good as a check for the faster way.',
      views: { stack: { type: 'stack', label: 'stack' } },
      *steps({ calls }) {
        const stack = [], out = []
        let looks = 0, asked = 0
        for (const [verb, x] of calls) {
          if (verb === 'push') {
            stack.push(x)
            out.push(null)
            yield { at: 'push', say: `push ${x}: it lies on top now.`, vars: { size: stack.length }, stack: { cells: stack, tone: { good: [stack.length - 1] } } }
          } else if (verb === 'pop') {
            yield { at: 'pop', say: `pop: ${stack[stack.length - 1]} leaves.`, vars: { size: stack.length }, stack: { cells: stack, tone: { bad: [stack.length - 1] } } }
            out.push(stack.pop())
          } else {
            const least = Math.min(...stack)
            looks += stack.length
            asked++
            out.push(least)
            yield { at: 'min', say: `min: look at ${stack.length === 1 ? 'the only number' : `all ${stack.length} numbers`}. The smallest is ${least}.`, vars: { size: stack.length, min: least }, stack: { cells: stack, tone: { now: stack.map((_, i) => i), good: [stack.indexOf(least)] } } }
          }
        }
        yield { at: [], say: `All ${calls.length} calls are answered.${asked > 1 && looks > asked ? ` The ${asked} questions for the smallest took ${looks} looks, and each one began again from nothing.` : ''}`, vars: { size: stack.length }, stack: { cells: stack } }
        return out
      },
      code: {
        python: `
class MinStack:
    def __init__(self):
        self.numbers = []

    def push(self, x):
        self.numbers.append(x)        #@ push

    def pop(self):
        return self.numbers.pop()     #@ pop

    def min(self):
        return min(self.numbers)      #@ min
`,
        js: `
class MinStack {
  constructor() {
    this.numbers = [];
  }
  push(x) {
    this.numbers.push(x);             //@ push
  }
  pop() {
    return this.numbers.pop();        //@ pop
  }
  min() {
    let least = this.numbers[0];      //@ min
    for (const x of this.numbers) {   //@ min
      if (x < least) least = x;       //@ min
    }
    return least;                     //@ min
  }
}
`,
        java: `
import java.util.*;

class MinStack {
  private final List<Integer> numbers = new ArrayList<>();

  void push(int x) {
    numbers.add(x);                               //@ push
  }

  int pop() {
    return numbers.remove(numbers.size() - 1);    //@ pop
  }

  int min() {
    return Collections.min(numbers);              //@ min
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class MinStack {
  vector<int> numbers;

 public:
  void push(int x) {
    numbers.push_back(x);                         //@ push
  }

  int pop() {
    int x = numbers.back();                       //@ pop
    numbers.pop_back();                           //@ pop
    return x;                                     //@ pop
  }

  int min() {
    return *min_element(numbers.begin(), numbers.end());   //@ min
  }
};
`,
      },
    },
    {
      id: 'second-stack',
      name: 'A second stack for the minimum',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total: each call touches only the tops of the two stacks. The price is a second number for each one stored.',
      idea: [
        'The smallest number changes only when something is put on or taken off. So write it down at each push: beside every number lies the smallest one from the bottom up to here.',
        'These notes form a second stack. `push` puts the smaller of the new number and the old note on it, `pop` removes the top of both, and `min` reads the top note. In Python, the `min(...)` inside `push` is the function of the language, not the method of this class.',
      ],
      right: 'What lies below a number does not change while the number is there. So the note made at its push stays true until it leaves, and then the note below it is valid again, just as it was before.',
      use: 'Whenever the smallest or largest is asked for often. The same trick works for the greatest common divisor and other things that can be carried upwards.',
      views: { stack: { type: 'stack', label: 'stack' }, least: { type: 'stack', label: 'smallest so far' } },
      *steps({ calls }) {
        const stack = [], least = [], out = []
        let kept = false, back = false
        const draw = (at, say, tone, note = tone) => ({ at, say, vars: { size: stack.length }, stack: { cells: stack, tone: { [tone]: stack.length ? [stack.length - 1] : [] } }, least: { cells: least, tone: { [note]: least.length ? [least.length - 1] : [] } } })
        for (const [verb, x] of calls) {
          if (verb === 'push') {
            const before = least[least.length - 1]
            stack.push(x)
            least.push(before === undefined ? x : Math.min(x, before))
            out.push(null)
            yield draw(['push', before === undefined ? 'first' : 'least'], before === undefined ? `push ${x}: the first number is the smallest.` : x < before ? `push ${x}: smaller than ${before}, so the new note is ${x}.` : kept ? `push ${x}: not smaller than ${before}, so ${before} is noted again.` : `push ${x}: not smaller than ${before}, so ${before} is noted again. Nothing below the ${x} can change while it lies there, so its note stays true.`, 'good')
            if (before !== undefined && x >= before) kept = true
          } else if (verb === 'pop') {
            const top = stack[stack.length - 1], note = least[least.length - 1], below = least[least.length - 2]
            const lost = !back && below !== undefined && below !== note
            yield draw('pop', `pop: ${top} leaves, and its note ${note} with it.${lost ? ` A single variable for the smallest would still say ${note}. Here the note below takes over: ${below}, as before the ${top} came.` : ''}`, 'bad')
            if (lost) back = true
            out.push(stack.pop())
            least.pop()
          } else {
            out.push(least[least.length - 1])
            yield draw('min', `min: the top note says ${least[least.length - 1]}. Nothing has to be searched.`, 'kept', 'now')
          }
        }
        yield draw([], `All ${calls.length} calls are answered, and each one touched only the top of the two stacks.`, 'kept')
        return out
      },
      code: {
        python: `
class MinStack:
    def __init__(self):
        self.numbers = []
        self.least = []

    def push(self, x):
        self.numbers.append(x)                 #@ push
        if self.least:                         #@ push
            self.least.append(min(x, self.least[-1]))   #@ least
        else:
            self.least.append(x)               #@ first

    def pop(self):
        self.least.pop()                       #@ pop
        return self.numbers.pop()              #@ pop

    def min(self):
        return self.least[-1]                  #@ min
`,
        js: `
class MinStack {
  constructor() {
    this.numbers = [];
    this.least = [];
  }
  push(x) {
    const before = this.least[this.least.length - 1] ?? x;   //@ push
    this.numbers.push(x);                                    //@ push
    this.least.push(Math.min(x, before));                    //@ least first
  }
  pop() {
    this.least.pop();                                        //@ pop
    return this.numbers.pop();                               //@ pop
  }
  min() {
    return this.least[this.least.length - 1];                //@ min
  }
}
`,
        java: `
import java.util.*;

class MinStack {
  private final Deque<Integer> numbers = new ArrayDeque<>();
  private final Deque<Integer> least = new ArrayDeque<>();

  void push(int x) {
    numbers.push(x);                                           //@ push
    least.push(least.isEmpty() ? x : Math.min(x, least.peek()));   //@ least first
  }

  int pop() {
    least.pop();                                               //@ pop
    return numbers.pop();                                      //@ pop
  }

  int min() {
    return least.peek();                                       //@ min
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class MinStack {
  vector<int> numbers, least;

 public:
  void push(int x) {
    numbers.push_back(x);                                      //@ push
    least.push_back(least.empty() ? x : std::min(x, least.back()));   //@ least first
  }

  int pop() {
    int x = numbers.back();                                    //@ pop
    numbers.pop_back();                                        //@ pop
    least.pop_back();                                          //@ pop
    return x;                                                  //@ pop
  }

  int min() {
    return least.back();                                       //@ min
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps only one smallest number',
      js: `
class MinStack {
  constructor() { this.values = []; this.least = Infinity; }
  push(x) { this.values.push(x); this.least = Math.min(this.least, x); }
  pop() { return this.values.pop(); }
  min() { return this.least; }
}
`,
    },
    {
      name: 'Skips equal numbers',
      js: `
class MinStack {
  constructor() { this.values = []; this.mins = []; }
  push(x) {
    this.values.push(x);
    if (!this.mins.length || x < this.mins.at(-1)) this.mins.push(x);
  }
  pop() {
    const x = this.values.pop();
    if (x === this.mins.at(-1)) this.mins.pop();
    return x;
  }
  min() { return this.mins.at(-1); }
}
`,
    },
    {
      name: 'Takes a number off without giving it back',
      js: `
class MinStack {
  constructor() { this.values = []; }
  push(x) { this.values.push(x); }
  pop() { this.values.pop(); }
  min() { return Math.min(...this.values); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping only one smallest number', text: 'As soon as it is taken off, nobody knows the next smallest. The old values have to be remembered as well.', wrong: 'Keeps only one smallest number', shows: { calls: [['push', 5], ['push', 2], ['pop'], ['min']] } },
    { title: 'Skipping equal numbers', text: 'If you write a note only for a smaller number, two equal ones share a note, and it is lost with the first `pop`. Compare with `<=`, or write a note every time.', wrong: 'Skips equal numbers', shows: { calls: [['push', 4], ['push', 4], ['pop'], ['min']] } },
    { title: 'Popping only one of the two', text: 'Both stacks must always have the same height. Every way out has to shorten both.' },
  ],
  questions: [
    { q: 'Can it be done with less memory?', a: 'Yes. Write a note only when the new number is smaller or equal, and remove it when that number leaves. In the worst case the size is the same, usually it is much smaller.' },
    { q: 'Does this work for a queue too?', a: 'Not directly, because a queue loses its oldest number. Build it from two such stacks, or keep a list of candidates in rising order.' },
    { q: 'Why not use a heap?', a: 'A heap finds the smallest quickly, but the number that leaves is the top of the stack, which can be anywhere in the heap. Each call would then cost log n or more.' },
  ],
  related: ['level-order-of-a-tree', 'longest-stretch-without-repeats'],
}
