const steps = (n) => (n === 1 ? '1 step' : `${n} steps`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
// All calls as a tree: what is left to climb at each node, and its two smaller questions.
// A question that is asked again only gets a branch of its own without a memory.
const callsFor = (stairs, remember) => {
  const left = [], kids = [], seen = new Set()
  const add = (n) => {
    const id = left.push(n) - 1
    kids[id] = []
    if (n < 2 || (remember && seen.has(n))) return id
    seen.add(n)
    kids[id] = [add(n - 1), add(n - 2)]
    return id
  }
  add(stairs)
  return { left, kids }
}

export default {
  rank: 15,
  title: 'Ways to climb the stairs',
  known: ['Fibonacci numbers'],
  also: ['climbing stairs', 'count the ways up a staircase'],
  level: 'easy',
  sections: ['backtracking', 'dp-grids'],
  tags: ['dynamic programming', 'memoization', 'recursion', 'counting'],
  topics: [],
  about: 'A cat takes one or two steps with each leap. Count in how many ways it can get up a staircase.',

  task: [
    'A cat runs up a staircase that has `stairs` steps. With each leap it gets one step higher, or two. It never goes back, and at the end it stands exactly on the top step.',
    'Return in how many different ways it can do that. Two ways are different if some leap differs: first one step and then two is not the same as first two and then one.',
  ],
  call: {
    name: 'waysUp',
    takes: { stairs: { type: 'int', label: 'Steps of the staircase', min: 1, max: 75, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { stairs: 5 }, out: 8, why: 'With leaps of one only there is 1 way. With one leap of two there are 4, and with two such leaps there are 3. That makes 8.' },
    { in: { stairs: 2 }, out: 2, why: 'Two small leaps or one large one.' },
    { in: { stairs: 7 }, out: 21, why: 'If the first leap takes one step, 6 are left with 13 ways. If it takes two, 5 are left with 8 ways.' },
  ],
  limits: [
    { is: '1 to 75 steps', so: 'Trying every way for 75 steps takes nearly 7 million billion calls. At a billion a second that is 79 days.' },
    { is: 'The answer has up to 16 digits', so: 'That is too large for 32 bits. Java and C++ need a `long`.', met: ({ stairs }) => stairs === 75 },
  ],
  hints: [
    'Look only at the first leap. How many steps are left after it, in each of the two cases?',
    'So the answer for 5 steps is made of the answers for 4 and for 3. What is the answer for 1 step, and what for none?',
    'Write down how often 3 steps are asked for when you begin with 5. What could you do so that it is worked out only once?',
  ],
  asks: {
    views: { way: { type: 'row', label: 'height after each leap', index: false } },
    *steps({ stairs }) {
      const draw = (say, cells, tone = 'now') => ({ say, way: { cells, tone: { [tone]: cells.map((_, i) => i) } } })
      yield draw(`A staircase has ${steps(stairs)}. The cat starts at the bottom, at height 0.`, [0])
      yield draw('One way: it takes a single step five times.', [0, 1, 2, 3, 4, 5], 'good')
      yield draw('Another way: a leap of two, one of one, and again one of two.', [0, 2, 3, 5], 'good')
      yield draw('The same leaps in another order are a different way.', [0, 1, 3, 5], 'good')
      yield draw('Three leaps of two would lead past the top. That does not count.', [0, 2, 4, 6], 'bad')
      yield draw('Stopping at step 4 does not count either. The way has to end on step 5.', [0, 2, 4], 'bad')
      yield draw('There are 8 ways in all. Only this number is asked for, not the ways themselves.', [0], 'kept')
    },
  },
  cases: [
    { name: 'One step', in: { stairs: 1 } },
    { name: 'Three steps', in: { stairs: 3 } },
    { name: 'Four steps', in: { stairs: 4 } },
    { name: 'Six steps', in: { stairs: 6 } },
    { name: 'Ten steps', in: { stairs: 10 } },
    { name: 'Thirty steps', in: { stairs: 30 } },
  ],
  large: [50, 75],
  random: (r, n) => ({ stairs: n ? n - r.int(1, 5) : r.int(1, 7) }),
  worst: (n) => ({ stairs: n }),

  approaches: [
    {
      id: 'try-both-leaps',
      name: 'Try both leaps every time',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each question asks two more. For n steps that makes about 1.6 times as many calls as for n − 1. For 5 steps there are 15, for 30 more than 2 million.',
      idea: [
        'Before the first leap there are `stairs` steps to go. The leap takes one or two of them, and then the same question comes again with a smaller number.',
        'So let a function ask itself: the ways for `left` steps are the ways for `left - 1` plus the ways for `left - 2`. With one step left there is one way, and with none left the cat has arrived, which is one finished way.',
      ],
      right: 'Every way begins either with a leap of one or with a leap of two, never with both. So the two groups have no way in common and leave none out, and their sizes may be added. What follows after the first leap is any way for the steps that are left.',
      use: 'To understand the question, and for up to about 30 steps. The other ways use the same sum, only without the repeats.',
      views: { calls: { type: 'tree', label: 'steps left in each call, with its answer below' } },
      *steps({ stairs }) {
        const { left, kids } = callsFor(stairs), cells = left.map(() => ''), notes = {}, asked = new Map(), waiting = [], done = []
        let calls = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { calls }, calls: { cells, kids, notes, tone: { kept: done, pair: waiting, ...tone } } })
        function* ask(id) {
          const n = left[id], times = asked.get(n) ?? 0
          cells[id] = n
          calls++
          asked.set(n, times + 1)
          if (n < 2) {
            notes[id] = 1
            yield draw('ground', n ? '1 step is left. Only a small leap fits, so this is 1 way.' : 'No step is left, the cat is at the top. That is 1 finished way.', { good: [id] })
            done.push(id)
            return 1
          }
          yield draw('ask', times ? `${n} steps are left. That was worked out before, but nobody wrote it down. So it is all done again.` : `${n} steps are left. A leap of 1 leaves ${n - 1}, a leap of 2 leaves ${n - 2}. Ask for both.`, { [times ? 'bad' : 'now']: [id] })
          waiting.push(id)
          const one = yield* ask(kids[id][0]), two = yield* ask(kids[id][1])
          waiting.pop()
          notes[id] = one + two
          yield draw('add', `${ways(one)} begin${one === 1 ? 's' : ''} with a leap of 1 and ${two} with a leap of 2. So there are ${one + two} ways for ${n} steps.`, { good: [id], now: kids[id] })
          done.push(id)
          return one + two
        }
        const total = yield* ask(0)
        const most = [...asked].filter(([n, k]) => k > 1 && n > 1).sort((a, b) => b[1] - a[1])[0]
        yield draw('end', `The answer is ${total}. It took ${calls} ${calls === 1 ? 'call' : 'calls'}${most ? `, and ${most[0]} steps were asked for ${most[1]} times` : ''}.`, { good: [0] })
        return total
      },
      code: {
        python: `
def ways_up(stairs):
    def ways(left):
        if left <= 1:
            return 1                             #@ ground
        one = ways(left - 1)                     #@ ask
        two = ways(left - 2)                     #@ ask
        return one + two                         #@ add

    return ways(stairs)                          #@ end
`,
        js: `
function waysUp(stairs) {
  function ways(left) {
    if (left <= 1) return 1;                     //@ ground
    const one = ways(left - 1);                  //@ ask
    const two = ways(left - 2);                  //@ ask
    return one + two;                            //@ add
  }
  return ways(stairs);                           //@ end
}
`,
        java: `
class Solution {
  static long waysUp(int stairs) {
    return ways(stairs);                         //@ end
  }

  static long ways(int left) {
    if (left <= 1) return 1;                     //@ ground
    long one = ways(left - 1);                   //@ ask
    long two = ways(left - 2);                   //@ ask
    return one + two;                            //@ add
  }
}
`,
        cpp: `
long long ways(int left) {
  if (left <= 1) return 1;                       //@ ground
  long long one = ways(left - 1);                //@ ask
  long long two = ways(left - 2);                //@ ask
  return one + two;                              //@ add
}

long long waysUp(int stairs) {
  return ways(stairs);                           //@ end
}
`,
      },
    },
    {
      id: 'remember-each-answer',
      name: 'Remember each answer',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number of steps is worked out once, and every later question about it is one look into the list. The list has n + 1 entries, and up to n calls wait for each other.',
      idea: [
        'The first way asks the same few questions over and over. There are only `stairs + 1` different ones, one for each number of steps that can be left.',
        'So keep a list `known`. Before working out an answer, look whether it is there. After working it out, write it down.',
      ],
      right: 'The number of ways for the steps that are left does not depend on how the cat got there. So an answer that was right the first time is right every time, and reading it from the list changes nothing but the time.',
      use: 'When the recursion is already written and only too slow: two more lines are enough. It also works out no question that is never asked.',
      views: { calls: { type: 'tree', label: 'steps left in each call, with its answer below' }, known: { type: 'row', label: 'known: ways for each number of steps' } },
      *steps({ stairs }) {
        const { left, kids } = callsFor(stairs, true), cells = left.map(() => ''), notes = {}, waiting = [], done = [], known = Array(stairs + 1).fill('')
        let calls = 0
        const draw = (at, say, tone = {}, inList = {}) => ({ at, say, vars: { calls }, calls: { cells, kids, notes, tone: { kept: done, pair: waiting, ...tone } }, known: { cells: known, tone: inList } })
        function* ask(id) {
          const n = left[id]
          cells[id] = n
          calls++
          if (n < 2) {
            notes[id] = 1
            yield draw('ground', n ? '1 step is left, that is 1 way. This one needs no list.' : 'No step is left: 1 finished way.', { good: [id] })
            done.push(id)
            return 1
          }
          if (known[n] !== '') {
            notes[id] = known[n]
            yield draw(['look', 'read'], `${n} steps are left. The list knows the answer: ${known[n]}. No further call is needed.`, { good: [id] }, { good: [n] })
            done.push(id)
            return known[n]
          }
          yield draw('look', `${n} steps are left. The list has nothing for ${n} yet, so ask for ${n - 1} and for ${n - 2}.`, { now: [id] }, { now: [n] })
          waiting.push(id)
          const one = yield* ask(kids[id][0]), two = yield* ask(kids[id][1])
          waiting.pop()
          notes[id] = known[n] = one + two
          yield draw('write', `${one} + ${two} = ${one + two} ways for ${n} steps. Write it down.`, { good: [id], now: kids[id] }, { good: [n] })
          done.push(id)
          return one + two
        }
        const total = yield* ask(0), plain = callsFor(stairs).left.length
        yield draw('end', `The answer is ${total}, after ${calls} ${calls === 1 ? 'call' : 'calls'}${plain > calls ? `. Without the list there were ${plain}` : ''}.`, { good: [0] })
        return total
      },
      code: {
        python: `
def ways_up(stairs):
    known = [0] * (stairs + 1)

    def ways(left):
        if left <= 1:
            return 1                                      #@ ground
        if known[left] == 0:                              #@ look
            known[left] = ways(left - 1) + ways(left - 2)   #@ write
        return known[left]                                #@ read

    return ways(stairs)                                   #@ end
`,
        js: `
function waysUp(stairs) {
  const known = new Array(stairs + 1).fill(0);

  function ways(left) {
    if (left <= 1) return 1;                              //@ ground
    if (known[left] === 0) {                              //@ look
      known[left] = ways(left - 1) + ways(left - 2);      //@ write
    }
    return known[left];                                   //@ read
  }

  return ways(stairs);                                    //@ end
}
`,
        java: `
class Solution {
  static long waysUp(int stairs) {
    return ways(stairs, new long[stairs + 1]);            //@ end
  }

  static long ways(int left, long[] known) {
    if (left <= 1) return 1;                              //@ ground
    if (known[left] == 0) {                               //@ look
      known[left] = ways(left - 1, known) + ways(left - 2, known);   //@ write
    }
    return known[left];                                   //@ read
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long ways(int left, vector<long long>& known) {
  if (left <= 1) return 1;                                //@ ground
  if (known[left] == 0) {                                 //@ look
    known[left] = ways(left - 1, known) + ways(left - 2, known);   //@ write
  }
  return known[left];                                     //@ read
}

long long waysUp(int stairs) {
  vector<long long> known(stairs + 1, 0);
  return ways(stairs, known);                             //@ end
}
`,
      },
    },
    {
      id: 'only-the-last-two',
      name: 'From the bottom up, keep two numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition for each step of the staircase. Two numbers are kept, however long the staircase is.',
      idea: [
        'Turn the question around: in how many ways can the cat arrive at step 1, at step 2, at step 3? It arrives at a step from the one below it or from the one below that. So each number is the sum of the two before it.',
        'You could write all of them into a list. But only the last two are ever used again, so it is enough to carry these two along.',
      ],
      right: 'The last leap onto a step comes from one step below or from two, and the ways of the two kinds are different. All numbers further down have already gone into these two sums. So nothing is lost when they are thrown away.',
      use: 'The usual answer. No recursion that could get too deep, and no list.',
      views: { count: { type: 'row', label: 'ways to arrive at each step' } },
      *steps({ stairs }) {
        const list = [1, 1]
        const old = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
        yield { at: 'begin', say: 'At the bottom, step 0, the cat already stands: 1 way. Step 1 is reached with one small leap: 1 way.', vars: { before: 1, here: 1 }, count: { cells: list, at: { before: 0, here: 1 }, tone: { pair: [0, 1] } } }
        for (let step = 2; step <= stairs; step++) {
          const a = list[step - 2], b = list[step - 1]
          list.push(a + b)
          yield { at: 'add', say: `Step ${step}: ${ways(b)} come${b === 1 ? 's' : ''} from step ${step - 1}, ${ways(a)} from step ${step - 2}. Together ${a + b}.${step > 2 ? ` Step ${step - 3} is not needed any more.` : ''}`, vars: { step, before: b, here: a + b }, count: { cells: list, at: { before: step - 1, here: step }, tone: { gone: old(step - 2), pair: [step - 2, step - 1], good: [step] } } }
        }
        yield { at: 'end', say: `Step ${stairs} is the top. There are ${ways(list[stairs])} to get there.`, vars: { here: list[stairs] }, count: { cells: list, tone: { gone: old(stairs - 1), good: [stairs] } } }
        return list[stairs]
      },
      code: {
        python: `
def ways_up(stairs):
    before, here = 1, 1                          #@ begin
    for step in range(2, stairs + 1):
        before, here = here, before + here       #@ add
    return here                                  #@ end
`,
        js: `
function waysUp(stairs) {
  let before = 1, here = 1;                      //@ begin
  for (let step = 2; step <= stairs; step++) {
    const next = before + here;                  //@ add
    before = here;                               //@ add
    here = next;                                 //@ add
  }
  return here;                                   //@ end
}
`,
        java: `
class Solution {
  static long waysUp(int stairs) {
    long before = 1, here = 1;                   //@ begin
    for (int step = 2; step <= stairs; step++) {
      long next = before + here;                 //@ add
      before = here;                             //@ add
      here = next;                               //@ add
    }
    return here;                                 //@ end
  }
}
`,
        cpp: `
long long waysUp(int stairs) {
  long long before = 1, here = 1;                //@ begin
  for (int step = 2; step <= stairs; step++) {
    long long next = before + here;              //@ add
    before = here;                               //@ add
    here = next;                                 //@ add
  }
  return here;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins the row with 0 and 1 and ends one number early',
      js: `
function waysUp(stairs) {
  let before = 0, here = 1;
  for (let step = 2; step <= stairs; step++) [before, here] = [here, before + here];
  return here;
}
`,
    },
    {
      name: 'Counts how many leaps of two there are, not where they come',
      js: `
function waysUp(stairs) {
  return Math.floor(stairs / 2) + 1;
}
`,
    },
    {
      name: 'Takes the number of steps itself, as it fits for 1, 2 and 3',
      js: `
function waysUp(stairs) {
  return stairs;
}
`,
    },
    {
      name: 'Doubles the count with every step',
      js: `
function waysUp(stairs) {
  return 2 ** (stairs - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning the row with 0 and 1', text: 'The Fibonacci numbers are often written 0, 1, 1, 2, 3. Here the row begins with 1 and 1: with no step to climb there is one way, namely to stay. With 0 at the front every answer moves by one place.', wrong: 'Begins the row with 0 and 1 and ends one number early', shows: { stairs: 2 } },
    { title: 'Forgetting that the order counts', text: 'With 3 steps there can be no leap of two or one. That looks like 2 ways, but the large leap can come first or last. So there are 3.', wrong: 'Counts how many leaps of two there are, not where they come', shows: { stairs: 3 } },
    { title: 'Guessing the rule from small numbers', text: 'The answers for 1, 2 and 3 steps are 1, 2 and 3. The next one is 5. Work out one more value by hand before you trust a pattern.', wrong: 'Takes the number of steps itself, as it fits for 1, 2 and 3', shows: { stairs: 4 } },
    { title: 'Running out of 32 bits', text: 'From 46 steps on the answer is larger than 2,147,483,647. An `int` in Java or C++ then turns negative without a warning. Python has no such limit.' },
  ],
  questions: [
    { q: 'What is dynamic programming?', a: 'Splitting a question into smaller ones of the same kind, and working out each of them only once. This staircase is the smallest example: the answer for n is made of those for n − 1 and n − 2. You can remember answers on the way down, or build them from the bottom up.' },
    { q: 'What does this have to do with Fibonacci?', a: 'In the Fibonacci row each number is the sum of the two before it, which is exactly the rule here. Only the place differs: n steps give the Fibonacci number with the index n + 1, if the row is counted 1, 1, 2, 3 from index 1.' },
    { q: 'What if the cat can take three steps at once?', a: 'Then begin with 1, 1 and 2 for the steps 0, 1 and 2. From step 3 on a step is reached from three others, so add the last three numbers and carry three along. With any list of allowed leaps, keep all numbers and begin with a single 1 for step 0. For each step add up the entries that lie one leap below, as far as there are any.' },
    { q: 'Is there a way without a loop over all steps?', a: 'Yes. Write the rule as a small 2 by 2 table and square it again and again. That gives the tables for 1, 2, 4, 8 and so on steps. Those that add up to n, multiplied together, give the n-th number in about log n rounds. There is also a formula with the square root of five, but it needs decimals and goes wrong for large n.' },
    { q: 'Is it better to remember or to build from the bottom?', a: 'Both need n additions here. Remembering keeps the recursion as it was written and skips questions nobody asks. Building up needs no waiting calls, so it cannot get too deep, and it shows which old answers can be thrown away.' },
  ],
  related: ['longest-increasing-subsequence'],
}
