const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const four = (x) => String(Math.round(x * 10000) / 10000)
const right = ({ children, hooks }) => { let chance = 1; for (let i = 0; i < children; i++) chance *= (hooks - i) / hooks; return Math.max(0, chance) }
// Every drawing of so many children, as lists of hooks counted from 1
const drawings = (children, hooks) => (children ? drawings(children - 1, hooks).flatMap((d) => range(1, hooks + 1).map((h) => [...d, h])) : [[]])
const HOOKS = { type: 'row', label: 'hooks', index: false }
const PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export default {
  rank: 21010,
  title: 'Chance that all are different',
  known: ['birthday problem'],
  also: ['birthday paradox', 'probability of no collision', 'random draws with putting back'],
  level: 'easy',
  sections: ['number-theory'],
  parts: { 'dp-advanced': 'chance', 'number-theory': 'combinatorics' },
  tags: ['probability', 'maths'],
  topics: [],
  about: 'Each child draws the number of a coat hook and puts the slip back into the bag. How likely is it that no two share a hook?',

  task: [
    'A kindergarten has `hooks` coat hooks. In a bag there is one slip for each of them. Every one of the `children` children draws a slip, reads the number, hangs the coat on this hook and puts the slip back. So each child gets any of the hooks with the same chance, whatever the others have drawn.',
    'How likely is it that all coats hang on different hooks? Return the chance as a number from 0 to 1. A deviation of a millionth is accepted.',
  ],
  call: {
    name: 'chanceAllDifferent',
    takes: {
      children: { type: 'int', label: 'Children', min: 1, max: 1000000, most: 4 },
      hooks: { type: 'int', label: 'Hooks', min: 1, max: 1000000, most: 6 },
    },
    gives: 'double',
  },
  examples: [
    { in: { children: 3, hooks: 6 }, out: 20 / 36, why: 'The second child finds 5 of 6 hooks free, the third one 4 of 6. That makes 5/6 · 4/6 = 20/36, which is about 0.5556.' },
    { in: { children: 2, hooks: 4 }, out: 0.75, why: 'Wherever the first coat hangs, 3 of the 4 hooks are left for the second one.' },
    { in: { children: 4, hooks: 3 }, out: 0, why: 'There are more children than hooks, so at least two have to share.' },
    { in: { children: 1, hooks: 1 }, out: 1, why: 'A single coat is always alone.' },
  ],
  limits: [
    { is: '1 to 1,000,000 children', so: 'One multiplication for each child is fast enough.' },
    { is: '1 to 1,000,000 hooks', so: 'A product of so many whole numbers fits into no variable. Multiply chances instead, they stay between 0 and 1.' },
  ],
  hints: [
    'Let the children draw one after the other. The first one can take any hook. How many hooks are still good for the second?',
    'Everything has to go well, for the second child and for the third and for all others. Chances of things that all have to happen one after the other are multiplied.',
  ],
  asks: {
    views: { hooks: HOOKS },
    *steps({ children, hooks }) {
      const cells = range(1, hooks + 1)
      yield { say: `${children} children, and a bag with the slips 1 to ${hooks}, one for each hook.`, hooks: { cells } }
      yield { say: 'The first child draws the 4, hangs up the coat and puts the slip back.', hooks: { cells, tone: { now: [3] } } }
      yield { say: 'The second one draws the 2. The third one draws the 4 again: two coats on one hook. That is what should not happen.', hooks: { cells, tone: { kept: [1], bad: [3] } } }
      yield { say: 'If the third one had drawn the 5, all would be different.', hooks: { cells, tone: { good: [1, 3, 4] } } }
      yield { say: '3 children can draw in 6 · 6 · 6 = 216 ways. In 120 of them all are different. Return 120 / 216, about 0.5556.', hooks: { cells } }
    },
  },
  hidden: [
    { name: 'As many children as hooks', in: { children: 4, hooks: 4 }, breaks: 'Believing that it works out if there is a hook for everybody. It does in only 24 of 256 cases.', catches: ['Counts the first child as a danger', 'Subtracts a share for each pair'] },
    { name: 'One child more than hooks', in: { children: 5, hooks: 4 }, breaks: 'Going on behind 0. The fifth child finds no free hook, and the chance has to stay 0.', catches: ['Multiplies over all pairs', 'Compares each child only with the one before'] },
    { name: 'One hook for two', in: { children: 2, hooks: 1 }, breaks: 'A chance of 1 because all slips are equal. Both coats have to hang on the same hook.' },
    { name: 'One child, many hooks', in: { children: 1, hooks: 900 }, breaks: 'Taking away something for the first child. Nobody has hung up a coat before.', catches: ['Counts the first child as a danger', 'Divides factorials'] },
    { name: 'Two children, 200 hooks', in: { children: 2, hooks: 200 }, breaks: 'The product of all numbers up to 200. It is too large even for a number with a decimal point, and nothing sensible comes out of the division.', catches: ['Divides factorials', 'Counts the first child as a danger'] },
    { name: 'Two children, 171 hooks', in: { children: 2, hooks: 171 }, breaks: 'The same, one step behind the last product that still fits.', catches: ['Divides factorials'] },
    { name: 'Thirty children, 200 hooks', size: 30, make: (r, n) => ({ children: Math.min(30, n), hooks: 200 }), breaks: 'Trying all drawings. And it shows how wrong one can guess: with 200 hooks for 30 children the chance is only about 1 in 10.', catches: ['list-all-drawings', 'Multiplies over all pairs', 'Subtracts a share for each pair', 'Compares each child only with the one before', 'Divides factorials'] },
    { name: 'A thousand children, a million hooks', size: 1000, make: (r, n) => ({ children: n, hooks: n * 1000 }), breaks: 'Rounding too early. Each child lowers the chance by less than a thousandth, and together that is a lot.', catches: ['list-all-drawings', 'Compares each child only with the one before', 'Subtracts a share for each pair'] },
    { name: 'Roundings that add up', size: 779, make: (r, n) => ({ children: Math.min(779, n), hooks: 838833 }), breaks: 'Decimals with only 32 bits, such as `float`. One rounding does not show, but here 779 of them lean to the same side, and the result is off by 7 millionths.', catches: ['list-all-drawings'] },
    { name: 'Roundings once more', size: 983, make: (r, n) => ({ children: Math.min(983, n), hooks: 882815 }), breaks: 'The same with 32 bits, if the program multiplies by the free hooks first and divides afterwards.', catches: ['list-all-drawings'] },
    { name: 'A million of both', size: 1000000, make: (r, n) => ({ children: n, hooks: n }), want: () => 0, breaks: 'Anything that looks at pairs of children. There are 500 billion.', catches: ['list-all-drawings'] },
    { name: 'A million hooks, two children', size: 1000000, make: (r, n) => ({ children: 2, hooks: n }), want: ({ hooks }) => 1 - 1 / hooks, breaks: 'Trying all hooks for both children. That is a million times a million.', catches: ['list-all-drawings', 'Divides factorials'] },
  ],
  random: (r, n) => (n ? { children: r.int(1, Math.max(2, Math.round(Math.sqrt(n) * 1.5))), hooks: n } : { children: r.int(1, 4), hooks: r.int(1, 6) }),
  worst: (n) => ({ children: Math.min(1000000, n), hooks: 1000000 }),

  approaches: [
    {
      id: 'list-all-drawings',
      name: 'Count the drawings without a double',
      time: 'O(hᶜ)', space: 'O(h + c)',
      growth: false,
      cost: 'c is the number of children and h that of the hooks. Each child has up to h slips to try. 4 children and 6 hooks are 1,296 drawings at most, 30 children and 200 hooks already a number with 70 digits.',
      idea: [
        'All drawings are equally likely. So the chance is the number of good drawings, divided by the number of all drawings.',
        'Each of the children can draw each hook, so there are hooks · hooks · hooks … drawings, one factor for each child. To count the good ones, let child after child try every hook that is still free.',
      ],
      right: 'Each drawing is a list of hooks, one for each child, and no list is more likely than another. The function goes through each list without a double exactly once.',
      use: 'For small numbers, to check a formula. It shows what the chance means.',
      views: { rest: { type: 'grid', label: 'the two who draw last: one down, one across' }, count: { type: 'row', label: 'good drawings so far', index: false } },
      *steps({ children, hooks }) {
        const all = hooks ** children, hook = range(1, hooks + 1).map(String)
        if (children === 1) {
          yield { at: ['try', 'good'], say: `A single child can draw ${hooks === 1 ? 'only one slip' : `${hooks} slips`}, and no double is possible.`, vars: {}, rest: { rows: [hook.map(() => 'ok')], left: [''], top: hook, tone: { good: hook.map((_, c) => [0, c]) } }, count: { cells: [hooks] } }
          yield { at: 'end', say: `${hooks} good ${hooks === 1 ? 'drawing' : 'drawings'} of ${hooks}. Return 1.`, vars: { all }, count: { cells: [hooks], tone: { good: [0] } } }
          return 1
        }
        let good = 0
        for (const before of drawings(children - 2, hooks)) {
          const double = new Set(before).size < before.length
          if (double) continue
          const fine = hook.flatMap((_, b) => hook.flatMap((__, c) => (b !== c && !before.includes(b + 1) && !before.includes(c + 1) ? [[b, c]] : [])))
          good += fine.length
          yield {
            at: ['try', ...(fine.length ? ['good'] : [])],
            say: good > fine.length && before.length ? `${before.length > 1 ? `The others have drawn ${before.join(' and ')}` : `The first child has drawn ${before[0]}`}: ${fine.length || 'no'} more without a double, ${good} so far.` : `${before.length ? `${before.map((h, i) => `The ${PLACE[i]} child has drawn ${h}`).join('. ')}. ` : ''}Of the ${hooks * hooks} ways for the ${before.length ? 'last two' : 'two'}, ${fine.length || 'none'} ${fine.length === 1 ? 'has' : 'have'} no double.`,
            vars: {}, rest: { rows: hook.map((_, b) => hook.map((__, c) => (fine.some(([x, y]) => x === b && y === c) ? 'ok' : ''))), left: hook, top: hook, tone: { good: fine } }, count: { cells: [good], tone: { now: [0] } },
          }
        }
        yield { at: 'end', say: `${good} good drawings. In all there are ${Array(children).fill(hooks).join(' · ')} = ${all}. Return ${good} / ${all}${good ? `, about ${four(good / all)}` : ' = 0'}.`, vars: { all }, count: { cells: [good], tone: { good: [0] } } }
        return good / all
      },
      code: {
        python: `
def chance_all_different(children, hooks):
    taken = [False] * hooks

    def good(child):
        if child == children:
            return 1                           #@ good
        count = 0
        for hook in range(hooks):
            if not taken[hook]:
                taken[hook] = True
                count += good(child + 1)       #@ try
                taken[hook] = False
        return count

    return good(0) / hooks ** children         #@ end
`,
        js: `
function chanceAllDifferent(children, hooks) {
  const taken = new Array(hooks).fill(false);
  function good(child) {
    if (child === children) return 1;          //@ good
    let count = 0;
    for (let hook = 0; hook < hooks; hook++) {
      if (taken[hook]) continue;
      taken[hook] = true;
      count += good(child + 1);                //@ try
      taken[hook] = false;
    }
    return count;
  }
  return good(0) / hooks ** children;          //@ end
}
`,
        java: `
class Solution {
  static double chanceAllDifferent(int children, int hooks) {
    double all = Math.pow(hooks, children);
    return good(0, children, new boolean[hooks]) / all;   //@ end
  }

  static long good(int child, int children, boolean[] taken) {
    if (child == children) return 1;           //@ good
    long count = 0;
    for (int hook = 0; hook < taken.length; hook++) {
      if (taken[hook]) continue;
      taken[hook] = true;
      count += good(child + 1, children, taken);   //@ try
      taken[hook] = false;
    }
    return count;
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

long long good(int child, int children, vector<char>& taken) {
  if (child == children) return 1;             //@ good
  long long count = 0;
  for (size_t hook = 0; hook < taken.size(); hook++) {
    if (taken[hook]) continue;
    taken[hook] = 1;
    count += good(child + 1, children, taken);   //@ try
    taken[hook] = 0;
  }
  return count;
}

double chanceAllDifferent(int children, int hooks) {
  vector<char> taken(hooks, 0);
  return good(0, children, taken) / pow(hooks, children);   //@ end
}
`,
      },
    },
    {
      id: 'child-after-child',
      name: 'Multiply the chances child by child',
      time: 'O(c)', space: 'O(1)',
      growth: false,
      cost: 'c is the number of children. One division and one multiplication for each of them, and no memory but for two numbers.',
      idea: [
        'Let the children draw one after the other. As long as all went well, each child before has taken a hook of its own. So the number of taken hooks is the number of children before.',
        'The next child does well with the chance free hooks / all hooks. Multiply this to the chance that it went well until then.',
        'If there are more children than hooks, one of them finds 0 free hooks. The chance becomes 0, and it stays 0.',
      ],
      right: 'All are different exactly when each child misses the hooks of those before. Which hooks these are does not matter, only how many. So the chance of each step is known beforehand, and the chance of all steps is their product.',
      use: 'The first step of many questions about chance: how soon two random numbers, two codes or two shortened links are the same. About the square root of the number of hooks is enough for a fair chance of a double.',
      views: { hooks: { ...HOOKS, label: 'hooks, violet: taken' }, chance: { type: 'grid', label: 'chance after each child' } },
      *steps({ children, hooks }) {
        const cells = range(1, hooks + 1), after = []
        let chance = 1
        yield { at: 'start', say: 'Nobody has drawn yet, and nothing has gone wrong. The chance begins with 1.', vars: { chance: 1 }, hooks: { cells }, chance: { rows: [['']] } }
        for (let before = 0; before < children; before++) {
          const was = chance, free = Math.max(0, hooks - before)
          chance *= free / hooks
          after.push(four(chance))
          const taken = range(0, Math.min(before, hooks))
          yield {
            at: 'child', say: before ? `${before} ${before === 1 ? 'hook is' : 'hooks are'} taken, ${free} of ${hooks} ${free === 1 ? 'is' : 'are'} free. ${four(was)} · ${free}/${hooks} = ${four(chance)}.` : `The first child: all ${hooks} ${hooks === 1 ? 'hook is' : 'hooks are'} free. 1 · ${hooks}/${hooks} = 1.`,
            vars: { free, chance: Number(four(chance)) }, hooks: { cells, tone: { kept: taken, now: range(before, hooks) } }, chance: { rows: [[...after]], tone: { now: [[0, before]] } },
          }
        }
        yield { at: 'end', say: `All have drawn. Return ${chance === 0 || chance === 1 ? chance : `about ${four(chance)}`}.`, vars: { chance: Number(four(chance)) }, chance: { rows: [after], tone: { good: [[0, children - 1]] } } }
        return chance
      },
      code: {
        python: `
def chance_all_different(children, hooks):
    chance = 1.0                               #@ start
    for before in range(children):
        free = max(0, hooks - before)
        chance *= free / hooks                 #@ child
    return chance                              #@ end
`,
        js: `
function chanceAllDifferent(children, hooks) {
  let chance = 1;                              //@ start
  for (let before = 0; before < children; before++) {
    const free = Math.max(0, hooks - before);
    chance *= free / hooks;                    //@ child
  }
  return chance;                               //@ end
}
`,
        java: `
class Solution {
  static double chanceAllDifferent(int children, int hooks) {
    double chance = 1;                         //@ start
    for (int before = 0; before < children; before++) {
      int free = Math.max(0, hooks - before);
      chance *= (double) free / hooks;         //@ child
    }
    return chance;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

double chanceAllDifferent(int children, int hooks) {
  double chance = 1;                           //@ start
  for (int before = 0; before < children; before++) {
    int free = max(0, hooks - before);
    chance *= (double)free / hooks;            //@ child
  }
  return chance;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares each child only with the one before',
      js: `
function chanceAllDifferent(children, hooks) {
  return ((hooks - 1) / hooks) ** (children - 1);
}
`,
    },
    {
      name: 'Multiplies over all pairs',
      js: `
function chanceAllDifferent(children, hooks) {
  return ((hooks - 1) / hooks) ** ((children * (children - 1)) / 2);
}
`,
    },
    {
      name: 'Subtracts a share for each pair',
      js: `
function chanceAllDifferent(children, hooks) {
  return Math.max(0, 1 - (children * (children - 1)) / 2 / hooks);
}
`,
    },
    {
      name: 'Counts the first child as a danger',
      js: `
function chanceAllDifferent(children, hooks) {
  let chance = 1;
  for (let i = 1; i <= children; i++) chance *= Math.max(0, hooks - i) / hooks;
  return chance;
}
`,
    },
    {
      name: 'Divides factorials',
      js: `
function chanceAllDifferent(children, hooks) {
  if (children > hooks) return 0;
  const factorial = (n) => { let all = 1; for (let i = 2; i <= n; i++) all *= i; return all; };
  return factorial(hooks) / factorial(hooks - children) / hooks ** children;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at one neighbour only', text: 'The third child has to miss two hooks, not one. Whoever asks only for the child before overlooks that the first and the third can have the same.', wrong: 'Compares each child only with the one before', shows: { children: 3, hooks: 3 } },
    { title: 'Pairs are not independent', text: 'Three children make three pairs, and each pair differs with the same chance. But if the first two pairs differ, that changes the chance of the third pair, so these numbers may not be multiplied. It comes close with many hooks, and it is wrong with few.', wrong: 'Multiplies over all pairs', shows: { children: 3, hooks: 2 } },
    { title: 'Starting with the second factor', text: 'The first child meets nobody, so its factor is all hooks / all hooks, which is 1. If the product begins with one hook less, every child is counted as one too many.', wrong: 'Counts the first child as a danger', shows: { children: 1, hooks: 5 } },
    { title: 'Large products first, division last', text: 'The product of the numbers up to 171 is larger than any number a `double` can hold. Divide at each step, and the value never leaves the range from 0 to 1.' },
  ],
  questions: [
    { q: 'When does a double become more likely than none?', a: 'After about 1.18 times the square root of the number of hooks. With 100 hooks that is 13 children, with a million hooks only about 1,200. Most people guess far more, because they think of themselves and not of all pairs.' },
    { q: 'Could the answer be given as a fraction?', a: 'For small numbers, yes: 20/36 is 5/9. With a thousand children the fraction has thousands of digits, and nobody wants to read that. So decimals are asked for here.' },
    { q: 'How likely is it that at least two share a hook?', a: 'That is the opposite, so 1 minus the answer. Going this way round is much easier than adding up two who share, three who share, two pairs who share and so on.' },
    { q: 'What if the chance gets smaller than a computer can write down?', a: 'Then it becomes 0. That is no harm here, because a deviation of a millionth is allowed. If you needed the tiny value, you would add up the logarithms of the factors instead.' },
  ],
  related: ['chances-of-the-sum-of-two-dice', 'numbers-with-all-digits-different', 'chance-to-stop-within-a-range', 'different-hats-for-everyone'],
}
