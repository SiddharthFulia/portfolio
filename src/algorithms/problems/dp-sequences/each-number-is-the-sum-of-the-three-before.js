const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const viewers = (upTo) => range(0, upTo + 1).reduce((list, i) => [...list, i < 3 ? Math.min(i, 1) : list[i - 1] + list[i - 2] + list[i - 3]], [])
const people = (n) => (n === 1 ? '1 viewer' : `${n} viewers`)
// All calls as a tree: the day each one asks for, and its three smaller questions.
const callsFor = (day) => {
  const days = [], kids = []
  const add = (n) => {
    const id = days.push(n) - 1
    kids[id] = []
    if (n > 2) kids[id] = [add(n - 1), add(n - 2), add(n - 3)]
    return id
  }
  add(day)
  return { days, kids }
}

export default {
  rank: 19001,
  title: 'Each number is the sum of the three before',
  known: ['Tribonacci numbers'],
  also: ['tribonacci sequence', 'n-th tribonacci number'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'memoization', 'recursion'],
  topics: [],
  about: 'A channel gains as many viewers each day as on the three days before together. Work out day n without doing everything twice.',

  task: [
    'A new video channel counts its new viewers. On day 0 nobody comes, on day 1 one person, and on day 2 one person again. From day 3 on, each day brings as many new viewers as the three days before it together.',
    'You get the number of a day. Return how many new viewers come on this day.',
  ],
  call: {
    name: 'viewersOn',
    takes: { day: { type: 'int', label: 'Day', min: 0, max: 60, most: 6 } },
    gives: 'long',
  },
  examples: [
    { in: { day: 5 }, out: 7, why: 'The days 0 to 5 bring 0, 1, 1, 2, 4 and 7 viewers. The 7 is 1 + 2 + 4.' },
    { in: { day: 2 }, out: 1, why: 'Days 0, 1 and 2 are given. There is nothing to add up yet.' },
    { in: { day: 6 }, out: 13, why: 'One day later the 1 is no longer among the last three, and the 7 has come in: 2 + 4 + 7 = 13.' },
  ],
  limits: [
    { is: 'Days 0 to 60', so: 'Asking again for every smaller day takes almost 5 million billion calls for day 60.' },
    { is: 'The answer has up to 16 digits', so: 'From day 38 on it is too large for 32 bits. Java and C++ need a `long`.', met: ({ day }) => day === 60 },
  ],
  hints: [
    'Work out days 3 to 6 by hand. Which numbers did you look at each time?',
    'If a function asks itself for the three days before, how often is day 3 worked out on the way to day 6? What could you do so that once is enough?',
    'For the next day you need only the last three numbers. What may be thrown away after each step?',
  ],
  asks: {
    views: { days: { type: 'row', label: 'new viewers on each day' } },
    *steps({ day }) {
      const all = viewers(day), draw = (say, known, tone = {}) => ({ say, days: { cells: all.map((v, i) => (i < known ? v : '')), tone } })
      yield draw('Three days are given: nobody on day 0, one viewer on day 1 and one on day 2.', 3, { now: [0, 1, 2] })
      yield draw('Day 3 brings as many as these three together: 0 + 1 + 1 = 2.', 4, { pair: [0, 1, 2], now: [3] })
      yield draw('Only the three days right before count. For day 4 the 0 of day 0 is out: 1 + 1 + 2 = 4.', 5, { gone: [0], pair: [1, 2, 3], now: [4] })
      yield draw('You are asked for day 5. 1 + 2 + 4 = 7, so return 7.', 6, { pair: [2, 3, 4], good: [5] })
    },
  },
  hidden: [
    { name: 'Day 0', in: { day: 0 }, breaks: 'Code that answers 1 for all three days at the start. Day 0 brings nobody.', catches: ['Answers 1 for each day at the start'] },
    { name: 'Day 1', in: { day: 1 }, breaks: 'Counting the days from 1. The list begins with day 0, so day 1 is its second number, a 1.', catches: ['Counts the days from 1'] },
    { name: 'The first sum', in: { day: 3 }, breaks: 'Moving a number on before it is added up. Then 1 + 1 + 1 comes out instead of 0 + 1 + 1.', catches: ['Moves the numbers on too early'] },
    { name: 'The second sum', in: { day: 4 }, breaks: 'Adding only two numbers. For day 3 that gives the right 2, because day 0 adds nothing. Here 3 comes out and not 4.', catches: ['Adds only the two days before'] },
    { name: 'Day 20', in: { day: 20 }, breaks: 'Small slips that grow: whoever adds only two days each time gets 6,765 here and not 66,012.', catches: ['Adds only the two days before', 'Moves the numbers on too early', 'Counts the days from 1'] },
    { name: 'Day 37', make: () => ({ day: 37 }), want: () => 2082876103, breaks: 'Asking for the three days before again and again. Day 37 takes more than 4 billion calls that way.', catches: ['ask-again'] },
    { name: 'Day 38', make: () => ({ day: 38 }), want: () => 3831006429, breaks: 'Adding up in 32 bits. Day 37 still fits, this is the first day that does not.', catches: ['ask-again', 'Adds up in 32 bits'] },
    { name: 'The last day', make: () => ({ day: 60 }), want: () => 2544489349890656, breaks: 'Asking again for every smaller day: almost 5 million billion calls. And all 16 digits have to be right.', catches: ['ask-again', 'Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(0, 6)) => ({ day: Math.min(n, 60) }),
  worst: (n) => ({ day: n }),

  approaches: [
    {
      id: 'ask-again',
      name: 'Ask for the three days before',
      time: 'O(1.84ⁿ)', space: 'O(n)',
      cost: 'Each day makes three new calls, and they make three calls each. With every further day the number of calls grows by 1.84 times: 57 million for day 30, almost 5 million billion for day 60.',
      idea: [
        'The rule itself can be written as a function. For days 0, 1 and 2 it knows the answer. For any other day it calls itself for the three days before and adds up what comes back.',
      ],
      right: 'Each call passes its work on to smaller days, so after a few calls it always ends at days 0, 1 or 2, which are given. And what it adds up is what the rule says for this day.',
      use: 'To understand the rule, and for up to about day 25. The next way does the same sums, each one only once.',
      views: { calls: { type: 'tree', label: 'day in each call, with its answer below' } },
      *steps({ day }) {
        const { days, kids } = callsFor(day), value = viewers(Math.max(day, 2)), cells = days.map(() => ''), notes = {}, asked = new Map(), waiting = [], done = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, calls: { cells, kids, notes, tone: { kept: done, pair: waiting, ...tone } } })
        const give = (id) => { cells[id] = days[id]; notes[id] = value[days[id]]; done.push(id) }
        function* ask(id) {
          const n = days[id], times = asked.get(n) ?? 0, [a, b, c] = kids[id]
          cells[id] = n
          asked.set(n, times + 1)
          const said = times ? `Day ${n} was worked out before, but nobody wrote it down. So once more` : `Day ${n} asks for days ${n - 1}, ${n - 2} and ${n - 3}`
          if (n > 3) {
            yield draw('ask', `${said}${times ? `: ask for days ${n - 1}, ${n - 2} and ${n - 3}.` : '.'}`, { day: n }, { [times ? 'bad' : 'now']: [id] })
            waiting.push(id)
            for (const kid of kids[id]) if (days[kid] > 2) yield* ask(kid)
            waiting.pop()
          }
          for (const kid of kids[id]) if (days[kid] < 3) give(kid)
          notes[id] = value[n]
          yield draw(['given', 'ask'], `${n > 3 ? `Day ${n} has all three answers: ` : `${said}${times ? ': ' : ', and all three are given: '}`}${[a, b, c].map((k) => value[days[k]]).join(' + ')} = ${value[n]}.`, { day: n }, { [times && n === 3 ? 'bad' : 'good']: [id], now: kids[id] })
          done.push(id)
        }
        if (day < 3) {
          give(0)
          yield draw('given', `Day ${day} is given, it brings ${people(value[day])}.`, { day }, { good: [0] })
          return value[day]
        }
        yield* ask(0)
        const again = [...asked].filter(([n, k]) => k > 1 && n > 2).sort((a, b) => b[1] - a[1])[0]
        yield draw([], `${people(value[day])} on day ${day}, after ${days.length} calls.${again ? ` Day ${again[0]} alone was worked out ${again[1] === 2 ? 'twice' : `${again[1]} times`}, and each further day makes it worse.` : ''}`, { day }, { good: [0] })
        return value[day]
      },
      code: {
        python: `
def viewers_on(day):
    if day < 3:
        return min(day, 1)                       #@ given
    return viewers_on(day - 1) + viewers_on(day - 2) + viewers_on(day - 3)  #@ ask
`,
        js: `
function viewersOn(day) {
  if (day < 3) return Math.min(day, 1);          //@ given
  return viewersOn(day - 1) + viewersOn(day - 2) + viewersOn(day - 3);  //@ ask
}
`,
        java: `
class Solution {
  static long viewersOn(int day) {
    if (day < 3) return Math.min(day, 1);        //@ given
    return viewersOn(day - 1) + viewersOn(day - 2) + viewersOn(day - 3);  //@ ask
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long viewersOn(int day) {
  if (day < 3) return min(day, 1);               //@ given
  return viewersOn(day - 1) + viewersOn(day - 2) + viewersOn(day - 3);  //@ ask
}
`,
      },
    },
    {
      id: 'write-them-down',
      name: 'Write every day into a list',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two additions for each day from 3 on, so 116 for day 60. The list keeps one number for each day.',
      idea: [
        'Turn the direction round. Instead of asking downwards from the day you want, begin with the three days that are given and go up.',
        'Each new day is the sum of the last three numbers in the list. Append it, and it is there for the days after it.',
      ],
      right: 'When a day is worked out, the three days before it stand in the list already, because they were filled in earlier. So every sum uses finished numbers, and each is worked out once.',
      use: 'When you need several days, or all of them up to a certain one.',
      views: { list: { type: 'row', label: 'new viewers on each day' } },
      *steps({ day }) {
        const all = viewers(Math.max(day, 2)), n = all.length, draw = (at, say, known, tone, span) => ({ at, say, vars: { day }, list: { cells: all.map((v, i) => (i < known ? v : '')), tone, span: span ? { 'add up': span } : {} } })
        yield draw('begin', 'Days 0, 1 and 2 are given: 0, 1 and 1.', 3, { kept: [0, 1, 2] })
        for (let i = 3; i <= day; i++) yield draw('add', `Day ${i}: ${all[i - 3]} + ${all[i - 2]} + ${all[i - 1]} = ${all[i]}. ${i < day ? 'Append it.' : 'That is the day we want.'}`, i + 1, { now: [i], kept: range(0, i) }, [i - 3, i - 1])
        yield draw('end', `Day ${day} brings ${people(all[day])}. Nothing was worked out twice.`, n, { good: [day], kept: range(0, n).filter((i) => i !== day) })
        return all[day]
      },
      code: {
        python: `
def viewers_on(day):
    viewers = [0, 1, 1]                          #@ begin
    for i in range(3, day + 1):
        viewers.append(viewers[i - 1] + viewers[i - 2] + viewers[i - 3])  #@ add
    return viewers[day]                          #@ end
`,
        js: `
function viewersOn(day) {
  const viewers = [0, 1, 1];                     //@ begin
  for (let i = 3; i <= day; i++) {
    viewers.push(viewers[i - 1] + viewers[i - 2] + viewers[i - 3]);  //@ add
  }
  return viewers[day];                           //@ end
}
`,
        java: `
class Solution {
  static long viewersOn(int day) {
    long[] viewers = new long[Math.max(3, day + 1)];
    viewers[1] = viewers[2] = 1;                 //@ begin
    for (int i = 3; i <= day; i++) {
      viewers[i] = viewers[i - 1] + viewers[i - 2] + viewers[i - 3];  //@ add
    }
    return viewers[day];                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long viewersOn(int day) {
  vector<long long> viewers = {0, 1, 1};         //@ begin
  for (int i = 3; i <= day; i++) {
    viewers.push_back(viewers[i - 1] + viewers[i - 2] + viewers[i - 3]);  //@ add
  }
  return viewers[day];                           //@ end
}
`,
      },
    },
    {
      id: 'three-numbers',
      name: 'Keep only the last three',
      time: 'O(n)', space: 'O(1)',
      cost: 'One round for each day, with two additions and three assignments. Three numbers are all it remembers.',
      idea: [
        'A number in the list is read three times, for the three days after it, and then never again. So there is no need for a list. Three numbers are enough.',
        'Let `a`, `b` and `c` stand on three days in a row, first on days 0, 1 and 2. In each round work out the day after them, then move all three on by one day.',
        'After as many rounds as the day you want, `a` stands on it.',
      ],
      right: 'Before every round `a`, `b` and `c` hold three days in a row, and their sum is the day after. Moving them on keeps that true. `a` begins on day 0 and goes one day further per round, so after `day` rounds it holds the day asked for. That covers days 0, 1 and 2 as well, without a special case.',
      use: 'The usual choice when a value depends on a fixed number of values before it.',
      views: { days: { type: 'row', label: 'days, with the three that are kept' } },
      *steps({ day }) {
        const all = viewers(day + 2), draw = (at, say, i, tone = {}) => ({ at, say, vars: { round: i, a: all[i], b: all[i + 1], c: all[i + 2] }, days: { cells: all.map((v, k) => (k <= i + 2 ? v : '')), at: { a: i, b: i + 1, c: i + 2 }, tone: { gone: range(0, i), pair: [i, i + 1, i + 2], ...tone } } })
        yield draw('begin', 'a, b and c stand on days 0, 1 and 2.', 0)
        for (let i = 0; i < day; i++) yield draw(['sum', 'move'], `${all[i]} + ${all[i + 1]} + ${all[i + 2]} = ${all[i + 3]} is day ${i + 3}. Move on by one day. The ${all[i]} of day ${i} is not needed any more.`, i + 1, { pair: [i + 1, i + 2], now: [i + 3] })
        yield draw('end', `After ${day === 1 ? '1 round' : `${day} rounds`} a stands on day ${day}: ${people(all[day])}.`, day, { pair: [], good: [day] })
        return all[day]
      },
      code: {
        python: `
def viewers_on(day):
    a, b, c = 0, 1, 1                            #@ begin
    for _ in range(day):
        a, b, c = b, c, a + b + c                #@ sum move
    return a                                     #@ end
`,
        js: `
function viewersOn(day) {
  let a = 0, b = 1, c = 1;                       //@ begin
  for (let i = 0; i < day; i++) {
    const next = a + b + c;                      //@ sum
    a = b;                                       //@ move
    b = c;                                       //@ move
    c = next;                                    //@ move
  }
  return a;                                      //@ end
}
`,
        java: `
class Solution {
  static long viewersOn(int day) {
    long a = 0, b = 1, c = 1;                    //@ begin
    for (int i = 0; i < day; i++) {
      long next = a + b + c;                     //@ sum
      a = b;                                     //@ move
      b = c;                                     //@ move
      c = next;                                  //@ move
    }
    return a;                                    //@ end
  }
}
`,
        cpp: `
long long viewersOn(int day) {
  long long a = 0, b = 1, c = 1;                 //@ begin
  for (int i = 0; i < day; i++) {
    long long next = a + b + c;                  //@ sum
    a = b;                                       //@ move
    b = c;                                       //@ move
    c = next;                                    //@ move
  }
  return a;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds only the two days before',
      js: `
function viewersOn(day) {
  let a = 0, b = 1;
  for (let i = 0; i < day; i++) [a, b] = [b, a + b];
  return a;
}
`,
    },
    {
      name: 'Moves the numbers on too early',
      js: `
function viewersOn(day) {
  let a = 0, b = 1, c = 1;
  for (let i = 0; i < day; i++) {
    a = b;
    b = c;
    c = a + b + c;
  }
  return a;
}
`,
    },
    {
      name: 'Counts the days from 1',
      js: `
function viewersOn(day) {
  let a = 0, b = 1, c = 1;
  for (let i = 1; i < day; i++) [a, b, c] = [b, c, a + b + c];
  return a;
}
`,
    },
    {
      name: 'Answers 1 for each day at the start',
      js: `
function viewersOn(day) {
  let a = 0, b = 1, c = 1;
  for (let i = 3; i <= day; i++) [a, b, c] = [b, c, a + b + c];
  return c;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'The sums fit into 32 bits up to day 37, so only later days can show it.',
      js: `
function viewersOn(day) {
  let a = 0, b = 1, c = 1;
  for (let i = 0; i < day; i++) [a, b, c] = [b, c, (a + b + c) | 0];
  return a;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding two numbers instead of three', text: 'With two numbers you get the Fibonacci numbers. Both rows begin with 0, 1, 1, 2, so the mistake shows only from day 4 on.', wrong: 'Adds only the two days before', shows: { day: 5 } },
    { title: 'Moving on before adding up', text: 'After `a = b` the old `a` is lost, and the sum counts `b` twice. Work out the new number first and keep it in `next`, or change all three in one line as Python can.', wrong: 'Moves the numbers on too early', shows: { day: 3 } },
    { title: 'Forgetting day 0', text: 'A loop that begins at day 3 and returns the last number answers 1 for day 0, although nobody came. Either ask for it at the start, or count so that no special case is left.', wrong: 'Answers 1 for each day at the start', shows: { day: 0 } },
    { title: 'Using a type with 32 bits', text: 'Day 38 brings 3,831,006,429 viewers, more than an `int` can hold in Java and C++. The sum then turns negative without any warning.' },
  ],
  questions: [
    { q: 'Why is the plain recursion so slow?', a: 'Because it forgets. On the way to day 6, day 5 works out day 4, and then day 6 asks for day 4 again. Each repeat brings its own repeats with it, and so the calls grow by 1.84 times per day.' },
    { q: 'Can I keep the recursion and still be fast?', a: 'Yes. Store each answer in a list or a map when it is ready, and look there first. Then each day is worked out once. That is called memoization, and it does the same sums as the list, only from the top down.' },
    { q: 'Do two additions per day have to be?', a: 'One doubling and one subtraction do as well. The next number is twice the last one minus the one that stands four places before the new one, because the sum of three only gains one number and loses one.' },
    { q: 'What if the day is a billion?', a: 'Then the number has hundreds of millions of digits, and usually only its remainder is asked for. With a matrix of 3 by 3 numbers, multiplied by itself again and again, about 30 doublings reach that day.' },
  ],
  related: ['ways-to-climb-the-stairs', 'fibonacci-number-with-a-huge-index', 'cheapest-way-up-the-stairs'],
}
