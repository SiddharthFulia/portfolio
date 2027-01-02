const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const big = (n) => n.toLocaleString('en-US')
const countOf = (n) => { let before = 1, now = 1; for (let i = 2; i <= n; i++) [before, now] = [now, 1 + now + before]; return now }
// All calls in the order in which they are made, each with the two that it makes itself
function callsOf(n) {
  const cells = [], kids = []
  const go = (k) => { const at = cells.length; cells.push(k); kids.push([]); if (k > 1) kids[at] = [go(k - 1), go(k - 2)]; return at }
  go(n)
  return { cells, kids }
}
const TREE = { type: 'tree', label: 'the calls, each with the n it gets' }
const COUNTS = { type: 'row', label: 'calls for each n, from 0' }

export default {
  rank: 18009,
  title: 'Count the calls of a forgetful function',
  known: ['Fibonacci numbers', 'memoization'],
  also: ['count recursive calls of fibonacci', 'size of the recursion tree', 'cost of naive recursion'],
  level: 'easy',
  sections: ['dp-sequences'],
  parts: { backtracking: 'recursion', 'dp-sequences': 'climbing-stairs' },
  tags: ['recursion', 'memoization', 'counting'],
  topics: [],
  about: 'A short function calls itself twice, and for 50 it works through the whole lunch break. Count its calls without making them.',

  task: [
    'A pupil has written a function for the row 0, 1, 1, 2, 3, 5, 8, …, in which each number is the sum of the two before it. For n = 0 and n = 1 the function returns n at once. For each larger n it calls itself two times, with n − 1 and with n − 2, and returns the sum of both results. It keeps no result for later.',
    'The results are right, but for n = 50 the computer was busy during the whole lunch break. Now the pupil wants to know why.',
    'Return how many calls are made in all when the function is called with `n`. The first call counts as well, and so does each one that returns at once.',
  ],
  call: {
    name: 'countCalls',
    takes: { n: { type: 'int', label: 'n of the first call', min: 0, max: 75, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 4 }, out: 9, why: 'The call for 4 makes one for 3 and one for 2. The one for 3 leads to 5 calls in all, the one for 2 to 3 calls. With the first call that is 1 + 5 + 3 = 9.' },
    { in: { n: 6 }, out: 25, why: '1 for the first call, 15 that begin with n = 5, and 9 that begin with n = 4.' },
    { in: { n: 7 }, out: 41, why: '13 of the calls get a 1 and 8 get a 0. These 21 return at once, the other 20 call the function two times each.' },
  ],
  limits: [
    { is: 'n from 0 to 75', so: 'For n = 75 there are 6,832,909,245,813,413 calls. Nobody can wait for them, and the count does not fit into 32 bits: it is too large for that from n = 44 on.' },
  ],
  hints: [
    'Draw the calls for n = 3 on paper, each one above the two that it makes. Now draw those for n = 4. Which parts of the second picture do you know already?',
    'Suppose you know how many calls n − 1 and n − 2 lead to. What has to be added for n itself?',
    'To get the count for 75 you need those for 74 and 73. How often do you have to work out each of them?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ n }) {
      const { cells, kids } = callsOf(n), all = upTo(cells.length)
      const draw = (say, seen, tone) => ({ say, tree: { cells, kids, tone: { gone: all.filter((i) => !seen.includes(i)), ...tone } } })
      yield draw('The function is called with 4. That is the first call.', [0], { now: [0] })
      yield draw('4 is larger than 1, so the function calls itself with 3 and with 2.', [0, 1, 6], { now: [1, 6], kept: [0] })
      yield draw('These two do the same again, until only 1 and 0 are left. Those return at once.', all, { now: all.filter((i) => cells[i] < 2) })
      yield draw('The call for 2 is made twice, with everything below it. Nobody has kept its result.', all, { bad: [2, 3, 4, 6, 7, 8] })
      yield draw('Count all circles: 9 calls. Return 9.', all, { good: all })
    },
  },
  hidden: [
    { name: 'Nothing to add', in: { n: 0 }, breaks: 'Returning 0. The result of the function is 0, but it had to be called for that, so there is one call.', catches: ['Counts no call for 0'] },
    { name: 'The other small one', in: { n: 1 }, breaks: 'Counting only the calls that the function makes itself. For n = 1 it makes none, but it was called once.' },
    { name: 'The first one that calls itself', in: { n: 2 }, breaks: 'Forgetting a call that returns 0. Three calls are made: for 2, for 1 and for 0.', catches: ['Counts no call for 0', 'Counts only the calls that end at once'] },
    { name: 'Three', in: { n: 3 }, breaks: 'Believing that the calls double with each n. There are 5 and not 7, because one of the two calls is a step shorter.', catches: ['Doubles with each n'] },
    { name: 'Twelve', in: { n: 12 }, breaks: 'Counting each n only once. That would be 23 calls, but the small ones are made again and again: 1 alone is asked 144 times.', catches: ['Counts as if the results were kept', 'Doubles with each n'] },
    { name: 'Twenty-five', in: { n: 25 }, breaks: 'Keeping a list of all calls. 242,785 would still fit, a few steps further they would not.', catches: ['Counts only the calls that end at once'] },
    { name: 'Fifty', make: () => ({ n: 50 }), want: () => 40730022147, breaks: 'Making the calls in order to count them. 41 billion take far too long in every language, and 32 bits are too few for the count.', catches: ['make-the-calls', 'Keeps the count in 32 bits'] },
    { name: 'Sixty', make: () => ({ n: 60 }), want: () => 5009461563921, breaks: 'A count in 32 bits. It starts again below zero, and nobody is told.', catches: ['make-the-calls', 'Keeps the count in 32 bits'] },
    { name: 'Seventy-two', make: () => ({ n: 72 }), want: () => 1613031066098785, breaks: 'A formula with the root of 5. Its digits are no longer exact here, and the last one of the result is wrong.', catches: ['make-the-calls', 'Cuts off the formula with the root'] },
    { name: 'Seventy-four', make: () => ({ n: 74 }), want: () => 4222970155956099, breaks: 'Rounding at the end. What was lost in the steps before does not come back.', catches: ['make-the-calls', 'Cuts off the formula with the root'] },
    { name: 'The largest n', make: () => ({ n: 75 }), want: () => 6832909245813413, breaks: 'Everything that is not exact to the last of 16 digits.', catches: ['make-the-calls', 'Keeps the count in 32 bits', 'Cuts off the formula with the root'] },
  ],
  random: (r) => ({ n: r.int(0, 7) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'make-the-calls',
      name: 'Make the calls and count them',
      time: 'O(1.62ⁿ)', space: 'O(n)',
      cost: 'With each step of n there are about 1.62 times as many calls: 2.7 million for n = 30, 41 billion for n = 50. For n = 75 a billion calls per second would take more than two months.',
      idea: [
        'Write the function of the pupil once more, and let it add 1 to a counter as the very first thing. When the first call is back, the counter holds the answer.',
        'The result of the function itself is not needed, but leaving it in shows that nothing was changed.',
      ],
      right: 'Each call passes the line with the counter exactly once, whether it returns at once or calls itself. So the counter is the number of calls by definition.',
      use: 'To check a count for small numbers, and for functions whose calls follow no rule that you can see.',
      views: { tree: TREE },
      *steps({ n }) {
        const { cells, kids } = callsOf(n), all = upTo(cells.length), seen = new Map()
        for (const [i, k] of cells.entries()) {
          const again = k > 1 && seen.get(k)
          seen.set(k, (seen.get(k) ?? 0) + 1)
          yield {
            at: ['call', k < 2 ? 'ready' : 'add'],
            say: k < 2 ? `Call ${i + 1}, with n = ${k}: it returns ${k} at once.` : `Call ${i + 1}, with n = ${k}: it needs the results for ${k - 1} and ${k - 2}, so it calls itself two times.${again ? ' All of this was done before.' : ''}`,
            vars: { made: i + 1 },
            tree: { cells, kids, tone: { now: [i], gone: all.slice(i + 1) } },
          }
        }
        const often = Math.max(...seen.values()), which = [...seen].find(([, x]) => x === often)[0]
        yield { at: 'end', say: n < 2 ? 'The first call is back already. Return 1.' : `The first call is back, and the counter says ${cells.length}.${often > 1 ? ` The one for ${which} was made ${often} times.` : ''}`, vars: { made: cells.length }, tree: { cells, kids, tone: { good: all } } }
        return cells.length
      },
      code: {
        python: `
def count_calls(n):
    made = 0

    def number(n):
        nonlocal made
        made += 1                                         #@ call
        if n < 2:
            return n                                      #@ ready
        return number(n - 1) + number(n - 2)              #@ add

    number(n)
    return made                                           #@ end
`,
        js: `
function countCalls(n) {
  let made = 0;

  function number(n) {
    made++;                                               //@ call
    if (n < 2) return n;                                  //@ ready
    return number(n - 1) + number(n - 2);                 //@ add
  }

  number(n);
  return made;                                            //@ end
}
`,
        java: `
class Solution {
  static long made;

  static long number(int n) {
    made++;                                               //@ call
    if (n < 2) return n;                                  //@ ready
    return number(n - 1) + number(n - 2);                 //@ add
  }

  static long countCalls(int n) {
    made = 0;
    number(n);
    return made;                                          //@ end
  }
}
`,
        cpp: `
long long made;

long long number(int n) {
  made++;                                                 //@ call
  if (n < 2) return n;                                    //@ ready
  return number(n - 1) + number(n - 2);                   //@ add
}

long long countCalls(int n) {
  made = 0;
  number(n);
  return made;                                            //@ end
}
`,
      },
    },
    {
      id: 'ask-and-keep',
      name: 'Ask for the smaller counts and keep them',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each n is worked out once. Together with the questions that find a kept count, 2n − 1 calls are made: 149 for n = 75.',
      idea: [
        'The calls for n are the first one, all that belong to n − 1, and all that belong to n − 2. So the count is 1 + the count for n − 1 + the count for n − 2. For 0 and 1 it is 1.',
        'Written down like this the function has the same fault as the one of the pupil. So keep each count in a list as soon as it is known, and look there before you work it out again.',
      ],
      right: 'The two calls inside a call have nothing to do with each other, and each leads to the same calls as if it had been the first. So their counts can be added. A count never changes, so a kept one is as good as a new one.',
      use: 'When a function that calls itself asks the same again and again. Two lines are added, and nothing else has to be changed.',
      views: { kept: COUNTS },
      *steps({ n }) {
        const kept = upTo(n + 1).map((k) => (k < 2 ? 1 : ''))
        const draw = (at, say, tone) => ({ at, say, vars: {}, kept: { cells: [...kept], tone } })
        for (let k = n; k > 1; k--) yield draw('ask', `The count for ${k} is not known. Ask for ${k - 1} first, then for ${k - 2}.`, { now: [k], pair: [k - 1, k - 2] })
        if (n > 1) yield draw('one', 'For 1 and for 0 the count is 1: the call itself and no other.', { good: [0, 1] })
        for (let k = 2; k <= n; k++) {
          kept[k] = 1 + kept[k - 1] + kept[k - 2]
          yield draw('keep', `Count for ${k}: 1 + ${kept[k - 1]} + ${kept[k - 2]} = ${kept[k]}. Keep it.${k < n ? ` The one for ${k + 1} needs it, ${k + 1 < n ? `and the one for ${k + 2} finds it in the list` : 'and it was waiting'}.` : ''}`, { now: [k], pair: [k - 1, k - 2] })
        }
        yield draw('end', n < 2 ? `For ${n} there is one call only. Return 1.` : `Return the count for ${n}: ${kept[n]}.`, { good: [n] })
        return kept[n]
      },
      code: {
        python: `
def count_calls(n):
    kept = [0] * (n + 1)

    def calls(n):
        if n < 2:
            return 1                                      #@ one
        if kept[n] == 0:
            both = calls(n - 1) + calls(n - 2)            #@ ask
            kept[n] = 1 + both                            #@ keep
        return kept[n]

    return calls(n)                                       #@ end
`,
        js: `
function countCalls(n) {
  const kept = new Array(n + 1).fill(0);

  function calls(n) {
    if (n < 2) return 1;                                  //@ one
    if (kept[n] === 0) {
      const both = calls(n - 1) + calls(n - 2);           //@ ask
      kept[n] = 1 + both;                                 //@ keep
    }
    return kept[n];
  }

  return calls(n);                                        //@ end
}
`,
        java: `
class Solution {
  static long[] kept;

  static long calls(int n) {
    if (n < 2) return 1;                                  //@ one
    if (kept[n] == 0) {
      long both = calls(n - 1) + calls(n - 2);            //@ ask
      kept[n] = 1 + both;                                 //@ keep
    }
    return kept[n];
  }

  static long countCalls(int n) {
    kept = new long[n + 1];
    return calls(n);                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> kept;

long long calls(int n) {
  if (n < 2) return 1;                                    //@ one
  if (kept[n] == 0) {
    long long both = calls(n - 1) + calls(n - 2);         //@ ask
    kept[n] = 1 + both;                                   //@ keep
  }
  return kept[n];
}

long long countCalls(int n) {
  kept.assign(n + 1, 0);
  return calls(n);                                        //@ end
}
`,
      },
    },
    {
      id: 'from-below',
      name: 'Begin at the bottom with two numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition of three numbers for each n from 2 on, and never more than two counts in memory.',
      idea: [
        'It is known beforehand which counts will be needed: all of them, from small to large. So nobody has to ask from above. Begin with the counts for 0 and 1, which are both 1, and work upwards.',
        'For the next count only the last two matter. So two variables are enough: `before` and `now`. In each step the new count is 1 + now + before, and then both move on by one.',
      ],
      right: 'Before each step `before` and `now` are the counts for i − 2 and i − 1. That is true at the start, and the step keeps it true for the next i. After the last one `now` is the count for n. For n = 0 and n = 1 no step is made, and `now` is 1, as it should be.',
      use: 'Whenever a count depends on a few smaller ones only. It is the usual end of the way from calls over a list to a loop.',
      views: { counts: COUNTS },
      *steps({ n }) {
        const counts = upTo(n + 1).map((k) => (k < 2 ? 1 : ''))
        const draw = (at, say, vars, tone) => ({ at, say, vars, counts: { cells: [...counts], tone } })
        yield draw('begin', `${n ? 'The counts for 0 and 1 are' : 'The count for 0 is'} 1. Only the last two are ever kept, the row shows all of them.`, { before: 1, now: 1 }, { pair: n ? [0, 1] : [0] })
        for (let i = 2; i <= n; i++) {
          counts[i] = 1 + counts[i - 1] + counts[i - 2]
          yield draw('step', `n = ${i}: the call itself, ${counts[i - 1]} for n = ${i - 1} and ${counts[i - 2]} for n = ${i - 2}. That makes ${big(counts[i])}.`, { before: counts[i - 1], now: counts[i] }, { now: [i], pair: [i - 1, i - 2], gone: upTo(i - 2) })
        }
        yield draw('end', `${n < 2 ? 'No step is needed' : `${n} is reached`}. Return ${counts[n]}.`, { now: counts[n] }, { good: [n], gone: upTo(Math.max(0, n - 1)) })
        return counts[n]
      },
      code: {
        python: `
def count_calls(n):
    before, now = 1, 1                                    #@ begin
    for _ in range(2, n + 1):
        before, now = now, 1 + now + before               #@ step
    return now                                            #@ end
`,
        js: `
function countCalls(n) {
  let before = 1, now = 1;                                //@ begin
  for (let i = 2; i <= n; i++) {
    [before, now] = [now, 1 + now + before];              //@ step
  }
  return now;                                             //@ end
}
`,
        java: `
class Solution {
  static long countCalls(int n) {
    long before = 1, now = 1;                             //@ begin
    for (int i = 2; i <= n; i++) {
      long next = 1 + now + before;                       //@ step
      before = now;                                       //@ step
      now = next;                                         //@ step
    }
    return now;                                           //@ end
  }
}
`,
        cpp: `
long long countCalls(int n) {
  long long before = 1, now = 1;                          //@ begin
  for (int i = 2; i <= n; i++) {
    long long next = 1 + now + before;                    //@ step
    before = now;                                         //@ step
    now = next;                                           //@ step
  }
  return now;                                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Counts only the calls that end at once', '1, now = 1', 'now + before'],
      ['Counts no call for 0', '0, now = 1', '1 + now + before', 'if (n === 0) return 0;'],
      ['Doubles with each n', '1, now = 1', '1 + 2 * now'],
      ['Keeps the count in 32 bits', '1, now = 1', '(1 + now + before) | 0'],
    ].map(([name, start, next, first = '']) => ({
      name,
      js: `
function countCalls(n) {
  ${first ? `${first}\n  ` : ''}let before = ${start};
  for (let i = 2; i <= n; i++) {
    [before, now] = [now, ${next}];
  }
  return now;
}
`,
    })),
    {
      name: 'Counts as if the results were kept',
      js: `
function countCalls(n) {
  return n < 2 ? 1 : 2 * n - 1;
}
`,
    },
    {
      name: 'Cuts off the formula with the root',
      js: `
function countCalls(n) {
  const root = Math.sqrt(5);
  return 2 * Math.floor(((1 + root) / 2) ** (n + 1) / root) - 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the call itself', text: 'The counts for n − 1 and n − 2 are added, and the call that has made these two is left out. It is missing at each n, not only at the first one, so the error grows with the count.', wrong: 'Counts only the calls that end at once', shows: { n: 7 } },
    { title: 'Two calls are not twice as many', text: 'Each call makes two others, so 2 to the power of n sounds right. But the second one has n − 2 and ends sooner. The real factor is about 1.62. For n = 50 that is 41 billion calls instead of a million billion.', wrong: 'Doubles with each n', shows: { n: 5 } },
    { title: 'A call that returns 0 is a call', text: 'For n = 0 nothing is added to the result, and it is easy to overlook that the function was called at all. Here calls are counted, not what they return.', wrong: 'Counts no call for 0', shows: { n: 4 } },
    { title: 'A count that outgrows its type', text: 'From n = 44 on the count is larger than 2,147,483,647. An `int` in Java or C++ then goes on below zero without a word. Take `long` or `long long` before the first addition, not only for the result.' },
  ],
  questions: [
    { q: 'How is the count related to the numbers themselves?', a: 'It is twice the number for n + 1, minus 1. For n = 4 the number for 5 is 5, and 2 · 5 − 1 = 9. So the function needs about as many calls as the size of its own result.' },
    { q: 'How many calls are left if the function keeps its results?', a: '2n − 1 for n from 1 on. Each n above 1 is worked out once and makes two calls, one that works and one that finds a kept result. For n = 75 that is 149 instead of nearly 7 million billion.' },
    { q: 'Where does the factor 1.62 come from?', a: 'If the counts grow by a factor x in each step, then x · x must be x + 1, because a count is about the sum of the two before. That gives (1 + √5) / 2, about 1.618, the golden ratio.' },
    { q: 'Is calling itself always that expensive?', a: 'No. It is expensive when the same is asked many times. A search through a sorted list calls itself once per step, and sorting by halves makes two calls for different halves. Nothing is done twice there.' },
    { q: 'Which call is made most often?', a: 'The one for 1. It is made as many times as the number for n says, 12,586,269,025 times for n = 50. The one for 0 comes about 0.6 times as often.' },
  ],
  related: ['ways-to-climb-the-stairs', 'each-number-is-the-sum-of-the-three-before', 'move-a-tower-of-disks'],
}
