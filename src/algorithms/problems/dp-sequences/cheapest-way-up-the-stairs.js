const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// The stairs of a cheapest way, read from the table by walking back from the top
const wayIn = (cheapest) => { const way = []; for (let i = cheapest.length; i > 1 || !way.length;) { i = cheapest[i - 1] <= cheapest[i - 2] ? i - 1 : i - 2; way.unshift(i) } return way }
// All calls as a tree. The top asks for the last two stairs, each stair for the two below it.
const callsFor = (n) => {
  const cells = [], kids = []
  const add = (i) => {
    const id = cells.push(i === n ? 'top' : i) - 1
    kids[id] = []
    if (i > 1) kids[id] = [add(i - 1), add(i - 2)]
    return id
  }
  add(n)
  return { cells, kids }
}

export default {
  rank: 334,
  title: 'Cheapest way up the stairs',
  also: ['min cost climbing stairs', 'minimum cost to reach the top'],
  level: 'easy',
  tags: ['dynamic programming', 'recursion', 'memoization'],
  topics: [],
  about: 'A ghost sits on every stair of an old tower and wants money from whoever steps on it. Get to the top for as little as possible.',

  task: [
    'On each stair of a tower sits a ghost. Whoever steps on stair `i` has to give it `price[i]` coins. From the ground, and from each stair, you can go up to the next stair or step over one, never more.',
    'The top of the tower lies one step above the last stair, and nobody sits there. Return the smallest number of coins with which you can get to the top. So you may begin with stair 0 or with stair 1, and the last step may start from one of the last two stairs.',
  ],
  call: {
    name: 'cheapestClimb',
    takes: { price: { type: 'int[]', label: 'Price of each stair', min: 0, max: 1000, least: 2, upTo: 100000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { price: [3, 4, 9, 2, 6] }, out: 6, why: 'Stair 1 for 4 and stair 3 for 2, then over stair 4 to the top. Beginning with the cheaper stair 0 costs at least 9.' },
    { in: { price: [5, 1, 1, 9, 1] }, out: 3, why: 'The stairs 1, 2 and 4 cost 1 each. Here two stairs in a row are worth it, to get past the 9.' },
    { in: { price: [6, 4] }, out: 4, why: 'Step over stair 0, pay 4, and the next step is the top.' },
  ],
  limits: [
    { is: '2 to 100,000 stairs', so: 'With 40 stairs there are already more than 200 million ways to the top. Trying them all is out of the question.' },
    { is: 'A price from 0 to 1,000 coins', so: 'The answer is never above 50 million, so 32 bits are enough.' },
  ],
  hints: [
    'Which stairs can you have stood on just before the top? And just before stair 7?',
    'Suppose somebody tells you the cheapest way to each of the two stairs below. How do you get the cheapest way to your own stair?',
    'Work from the bottom to the top and write one number on each stair: the least you must have paid when you stand there. The first two are clear at once.',
  ],
  asks: {
    views: { price: { type: 'row', label: 'price: coins for each stair, from the bottom up' } },
    *steps({ price }) {
      const draw = (say, tone = {}) => ({ say, price: { cells: price, tone } })
      yield draw('Five stairs, stair 0 is the lowest. The number is what the ghost there wants.')
      yield draw('Each step goes to the next stair or over one. From the ground you can step on stair 0 or on stair 1.', { pair: [0, 1] })
      yield draw('From stair 0 straight to stair 3 is not possible. That would be a step over two stairs.', { now: [0], bad: [3] })
      yield draw('The stairs 0, 2 and 4 lead to the top. That costs 3 + 9 + 6 = 18.', { pair: [0, 2, 4] })
      yield draw('The stairs 1 and 3 lead there too, because the last step may go over stair 4. That costs 4 + 2 = 6.', { good: [1, 3] })
      yield draw('No way is cheaper. Return the 6 coins, not the stairs.', { good: [1, 3] })
    },
  },
  cases: [
    { name: 'Two stairs with the same price', in: { price: [7, 7] } },
    { name: 'Nobody wants anything', in: { price: [0, 0, 0, 0] } },
    { name: 'All prices equal', in: { price: [2, 2, 2, 2, 2] } },
    { name: 'The last stair is free', in: { price: [4, 3, 8, 0] } },
    { name: 'A very dear stair in the middle', in: { price: [2, 3, 1000, 4, 1] } },
    { name: 'Dear stairs, two apart', in: { price: [8, 1, 1, 8, 1, 1, 8] } },
    { name: 'The cheap beginning is a trap', in: { price: [1, 2, 9, 1] } },
    { name: 'Prices that rise', in: { price: [1, 2, 3, 4, 5, 6] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(2, 7)) => ({ price: r.ints(n, 0, n > 7 ? 1000 : r.pick([4, 9, 20])) }),
  worst: (n) => ({ price: range(0, n).map((i) => (i * 7919) % 1001) }),

  approaches: [
    {
      id: 'ask-the-stairs-below',
      name: 'Ask the two stairs below, every time',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each question asks two more, and most of them have been asked before. Each further stair makes about 1.6 times as many calls. The space is for the calls that wait.',
      idea: [
        'Turn the question round and begin at the top. You come from one of the last two stairs. So the answer is the smaller one of two numbers: the cheapest way to the last stair and the cheapest way to the one before.',
        'For a stair the same question comes again: its own price, plus the cheaper one of the two stairs below. The stairs 0 and 1 can be reached from the ground, so there only the own price counts.',
      ],
      right: 'Every way to a stair comes from one of the two stairs below it, and it has to pay the price of the stair itself in any case. What was paid before should be as little as possible, and just that is what the two calls bring back. The smaller one of the two is the best that can be had.',
      use: 'To find the rule. The tree shows why it should not stay like this: the same stair is worked out many times.',
      views: { price: { type: 'row', label: 'price' }, calls: { type: 'tree', label: 'stair asked about, and what it costs to be there' } },
      *steps({ price }) {
        const n = price.length, { cells, kids } = callsFor(n), shown = cells.map(() => ''), notes = {}, waiting = [], done = [], asked = new Map()
        const draw = (at, say, i, tone = {}, look = {}) => ({ at, say, vars: { stair: i === n ? 'top' : i }, price: { cells: price, tone: look }, calls: { cells: shown, kids, notes, tone: { kept: done, pair: waiting, ...tone } } })
        function* cheapest(id) {
          const i = cells[id], again = asked.has(i)
          shown[id] = i
          asked.set(i, (asked.get(i) ?? 0) + 1)
          if (i < 2) {
            notes[id] = price[i]
            yield draw('ground', `Stair ${i} can be reached from the ground. So only its own price counts: ${price[i]}.`, i, { good: [id] }, { good: [i] })
            done.push(id)
            return price[i]
          }
          yield draw('ask', `${again ? `Stair ${i} once more. It was worked out before, but nobody wrote the result on it.` : `What is the least you have paid when you stand on stair ${i}? You came from ${i - 1} or from ${i - 2}. Ask for both.`}`, i, { [again ? 'bad' : 'now']: [id] }, { now: [i], pair: [i - 1, i - 2] })
          waiting.push(id)
          const one = yield* cheapest(kids[id][0]), two = yield* cheapest(kids[id][1])
          waiting.pop()
          notes[id] = price[i] + Math.min(one, two)
          yield draw('choose', `Stair ${i - 1} costs ${one}, stair ${i - 2} costs ${two}. Take the ${one === two ? 'same' : 'smaller'} ${Math.min(one, two)} and pay ${price[i]} here: ${notes[id]}.`, i, { good: [id], now: kids[id] }, { good: [i], pair: [one <= two ? i - 1 : i - 2] })
          done.push(id)
          return notes[id]
        }
        shown[0] = 'top'
        yield draw('top', `What is the cheapest way to the top? The last step comes from stair ${n - 1} or from stair ${n - 2}. Ask what it costs to stand on each of them.`, n, { now: [0] }, { pair: [n - 1, n - 2] })
        waiting.push(0)
        const one = yield* cheapest(kids[0][0]), two = yield* cheapest(kids[0][1]), answer = Math.min(one, two)
        waiting.pop()
        notes[0] = answer
        const most = [...asked].filter(([i, k]) => k > 1 && i > 1).sort((a, b) => b[1] - a[1])[0]
        yield draw('top', `Over stair ${n - 1} it costs ${one}, over stair ${n - 2} it costs ${two}. The answer is ${answer}.${most ? ` Stair ${most[0]} was worked out ${most[1] === 2 ? 'twice' : `${most[1]} times`} for this.` : ''}`, n, { good: [0], now: kids[0] })
        return answer
      },
      code: {
        python: `
def cheapest_climb(price):
    def cheapest(i):
        if i < 2:
            return price[i]                          #@ ground
        one, two = cheapest(i - 1), cheapest(i - 2)  #@ ask
        return price[i] + min(one, two)              #@ choose

    n = len(price)
    return min(cheapest(n - 1), cheapest(n - 2))     #@ top
`,
        js: `
function cheapestClimb(price) {
  function cheapest(i) {
    if (i < 2) return price[i];                      //@ ground
    const one = cheapest(i - 1), two = cheapest(i - 2);   //@ ask
    return price[i] + Math.min(one, two);            //@ choose
  }
  const n = price.length;
  return Math.min(cheapest(n - 1), cheapest(n - 2)); //@ top
}
`,
        java: `
class Solution {
  static int cheapestClimb(int[] price) {
    int n = price.length;
    return Math.min(cheapest(price, n - 1), cheapest(price, n - 2));   //@ top
  }

  static int cheapest(int[] price, int i) {
    if (i < 2) return price[i];                      //@ ground
    int one = cheapest(price, i - 1), two = cheapest(price, i - 2);   //@ ask
    return price[i] + Math.min(one, two);            //@ choose
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapest(const vector<int>& price, int i) {
  if (i < 2) return price[i];                        //@ ground
  int one = cheapest(price, i - 1), two = cheapest(price, i - 2);   //@ ask
  return price[i] + min(one, two);                   //@ choose
}

int cheapestClimb(const vector<int>& price) {
  int n = price.size();
  return min(cheapest(price, n - 1), cheapest(price, n - 2));   //@ top
}
`,
      },
    },
    {
      id: 'a-number-on-each-stair',
      name: 'Write a number on each stair',
      time: 'O(n)', space: 'O(n)',
      cost: 'One comparison and one addition for each stair. The list holds one number for each.',
      idea: [
        'Go up from the bottom and write on each stair the least you must have paid when you stand there: `cheapest[i]`. The price of the stair itself is part of it.',
        'For stair 0 and stair 1 this is their own price. Any other stair takes the smaller number of the two stairs below and adds its own price. In the end the top looks at the last two numbers.',
      ],
      right: 'When you come to a stair, both numbers below it are final, since no way goes down. A cheapest way to this stair must have been a cheapest one up to the stair before as well, otherwise that part could be exchanged for a cheaper one. So comparing the two numbers is enough, and the ways themselves can be forgotten.',
      use: 'When you also want to know which stairs to take: walk down from the top and always go to the smaller number.',
      views: { price: { type: 'row', label: 'price' }, cheapest: { type: 'row', label: 'cheapest: least paid when you stand here' } },
      *steps({ price }) {
        const n = price.length, cheapest = []
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, price: { cells: price, tone }, cheapest: { cells: cheapest, tone: look } })
        cheapest.push(price[0], price[1])
        yield draw('ground', `Write on each stair the least you have paid when you stand on it. The stairs 0 and 1 are one step from the ground, so there it is only their own price: ${price[0]} and ${price[1]}.`, {}, { now: [0, 1] }, { good: [0, 1] })
        for (let i = 2; i < n; i++) {
          const one = cheapest[i - 1], two = cheapest[i - 2], from = one <= two ? i - 1 : i - 2
          cheapest.push(price[i] + Math.min(one, two))
          yield draw('write', `Stair ${i}: you come from stair ${i - 1} with ${one} paid, or from stair ${i - 2} with ${two}. ${one === two ? 'Both are the same' : `${Math.min(one, two)} is less`}, and the ghost here wants ${price[i]}: ${cheapest[i]}.`, { i, 'cheapest[i]': cheapest[i] }, { now: [i] }, { pair: [i - 1, i - 2], kept: [from], good: [i] })
        }
        const one = cheapest[n - 1], two = cheapest[n - 2], way = wayIn(cheapest)
        yield draw('top', `The top costs nothing. The last step comes from stair ${n - 1} with ${one} or from stair ${n - 2} with ${two}. So the answer is ${Math.min(one, two)}.`, { answer: Math.min(one, two) }, {}, { pair: [n - 1, n - 2], good: [one <= two ? n - 1 : n - 2] })
        yield draw('top', `Which stairs were that? Walk down from the top, each time to the smaller of the two numbers: ${[...way].reverse().map((i) => `stair ${i}`).join(', then ')}.`, { answer: Math.min(one, two) }, { good: way }, { good: way })
        return Math.min(one, two)
      },
      code: {
        python: `
def cheapest_climb(price):
    cheapest = [price[0], price[1]]                  #@ ground
    for i in range(2, len(price)):
        cheapest.append(price[i] + min(cheapest[i - 1], cheapest[i - 2]))   #@ write
    return min(cheapest[-1], cheapest[-2])           #@ top
`,
        js: `
function cheapestClimb(price) {
  const n = price.length;
  const cheapest = [price[0], price[1]];             //@ ground
  for (let i = 2; i < n; i++) {
    cheapest.push(price[i] + Math.min(cheapest[i - 1], cheapest[i - 2]));   //@ write
  }
  return Math.min(cheapest[n - 1], cheapest[n - 2]); //@ top
}
`,
        java: `
class Solution {
  static int cheapestClimb(int[] price) {
    int n = price.length;
    int[] cheapest = new int[n];
    cheapest[0] = price[0];                          //@ ground
    cheapest[1] = price[1];                          //@ ground
    for (int i = 2; i < n; i++) {
      cheapest[i] = price[i] + Math.min(cheapest[i - 1], cheapest[i - 2]);   //@ write
    }
    return Math.min(cheapest[n - 1], cheapest[n - 2]);   //@ top
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestClimb(const vector<int>& price) {
  int n = price.size();
  vector<int> cheapest = {price[0], price[1]};       //@ ground
  for (int i = 2; i < n; i++) {
    cheapest.push_back(price[i] + min(cheapest[i - 1], cheapest[i - 2]));   //@ write
  }
  return min(cheapest[n - 1], cheapest[n - 2]);      //@ top
}
`,
      },
    },
    {
      id: 'only-two-numbers',
      name: 'Carry only two numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'The same sums as with the list, but the numbers of all lower stairs are thrown away.',
      idea: [
        'A stair only looks at the two numbers right below it. So nobody needs the whole list: `one` is the number of the stair just below, `two` the number of the stair below that.',
        'After each stair both move up by one: the new number becomes `one`, and what was `one` becomes `two`.',
      ],
      right: 'No step goes over more than one stair, so a number that lies three stairs back can never be the start of the next step. Everything it could contribute is already in the two numbers above it. The result is therefore the same as with the list.',
      use: 'When only the sum is asked for. To find the stairs themselves you need the list.',
      views: { price: { type: 'row', label: 'price' }, numbers: { type: 'row', label: 'least paid on each stair, only two are kept' } },
      *steps({ price }) {
        const n = price.length, list = [price[0], price[1]]
        const draw = (at, say, i, tone = {}, look = {}) => ({ at, say, vars: { two: list.at(-2), one: list.at(-1) }, price: { cells: price, tone }, numbers: { cells: list, at: { two: i - 1, one: i }, tone: { gone: range(0, i - 1), ...look } } })
        yield draw('ground', `What is the least you have paid on the last two stairs? At first these are stair 0 with ${price[0]} and stair 1 with ${price[1]}.`, 1, { now: [0, 1] }, { good: [0, 1] })
        for (let i = 2; i < n; i++) {
          const two = list[i - 2], one = list[i - 1]
          list.push(price[i] + Math.min(one, two))
          yield draw(['next', 'move'], `Stair ${i} wants ${price[i]}. With the ${one === two ? 'number' : 'smaller number'} below, ${Math.min(one, two)}, that is ${list[i]}. Both names move up by one stair, and the ${two} of stair ${i - 2} can go.`, i, { now: [i] }, { [one <= two ? 'pair' : 'kept']: [i - 1], ...(two < one && { pair: [i - 2] }), good: [i] })
        }
        const answer = Math.min(list[n - 1], list[n - 2])
        yield draw('top', `The top can be reached from both. ${list[n - 1] === list[n - 2] ? `Both cost ${answer}` : `The smaller one of ${list[n - 2]} and ${list[n - 1]} is ${answer}`}, and that is the answer.`, n - 1, {}, { good: [list[n - 1] <= list[n - 2] ? n - 1 : n - 2] })
        return answer
      },
      code: {
        python: `
def cheapest_climb(price):
    two, one = price[0], price[1]                #@ ground
    for i in range(2, len(price)):
        here = price[i] + min(one, two)          #@ next
        two, one = one, here                     #@ move
    return min(one, two)                         #@ top
`,
        js: `
function cheapestClimb(price) {
  let two = price[0], one = price[1];            //@ ground
  for (let i = 2; i < price.length; i++) {
    const here = price[i] + Math.min(one, two);  //@ next
    two = one;                                   //@ move
    one = here;                                  //@ move
  }
  return Math.min(one, two);                     //@ top
}
`,
        java: `
class Solution {
  static int cheapestClimb(int[] price) {
    int two = price[0], one = price[1];          //@ ground
    for (int i = 2; i < price.length; i++) {
      int here = price[i] + Math.min(one, two);  //@ next
      two = one;                                 //@ move
      one = here;                                //@ move
    }
    return Math.min(one, two);                   //@ top
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestClimb(const vector<int>& price) {
  int two = price[0], one = price[1];            //@ ground
  for (size_t i = 2; i < price.size(); i++) {
    int here = price[i] + min(one, two);         //@ next
    two = one;                                   //@ move
    one = here;                                  //@ move
  }
  return min(one, two);                          //@ top
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always steps on the cheaper one of the next two stairs',
      js: `
function cheapestClimb(price) {
  let i = -1, paid = 0;
  while (i < price.length - 1) {
    const one = price[i + 1], two = i + 2 < price.length ? price[i + 2] : i + 2 === price.length && i >= 0 ? 0 : Infinity;
    if (two <= one) { i += 2; paid += two; } else { i += 1; paid += one; }
  }
  return paid;
}
`,
    },
    {
      name: 'Takes every other stair, from the first or from the second',
      js: `
function cheapestClimb(price) {
  const sum = [0, 0];
  price.forEach((p, i) => { sum[i % 2] += p; });
  return Math.min(...sum);
}
`,
    },
    {
      name: 'Always pays for the last stair',
      js: `
function cheapestClimb(price) {
  const cheapest = [price[0], price[1]];
  for (let i = 2; i < price.length; i++) cheapest.push(price[i] + Math.min(cheapest[i - 1], cheapest[i - 2]));
  return cheapest[price.length - 1];
}
`,
    },
    {
      name: 'Always begins on stair 0',
      js: `
function cheapestClimb(price) {
  const cheapest = [price[0], price[0] + price[1]];
  for (let i = 2; i < price.length; i++) cheapest.push(price[i] + Math.min(cheapest[i - 1], cheapest[i - 2]));
  return Math.min(cheapest[price.length - 1], cheapest[price.length - 2]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the next two prices', text: 'A cheap stair can lead to a place where only dear ones follow. What counts is the sum up to the top, and one look at two prices does not show it.', wrong: 'Always steps on the cheaper one of the next two stairs', shows: { price: [1, 2, 9, 1] } },
    { title: 'Stepping over as often as possible', text: 'Fewer stairs do not mean fewer coins. Sometimes a step to the very next stair is what it takes to get past a dear one.', wrong: 'Takes every other stair, from the first or from the second', shows: { price: [5, 1, 1, 9, 1] } },
    { title: 'Paying for the last stair in any case', text: 'The top lies behind the last stair, and you may step over that one. So the answer is the smaller one of the last two numbers.', wrong: 'Always pays for the last stair', shows: { price: [1, 9] } },
    { title: 'Forgetting that stair 1 is a beginning too', text: 'From the ground one step can go over stair 0. So stair 1 costs its own price only, not the price of both.', wrong: 'Always begins on stair 0', shows: { price: [6, 4] } },
  ],
  questions: [
    { q: 'How do I know that this needs dynamic programming?', a: 'Two signs: the best answer for a stair is made of the best answers for lower stairs, and the same lower stairs are asked for again and again. Then it pays to work out each of them once and to write the result down.' },
    { q: 'Why does it not work to go for the cheapest stairs first?', a: 'The stairs have to fit together, at most one may be left out between two steps. A single cheap stair says nothing about its neighbours. The table takes this in, because each number stands for a whole way up to there.' },
    { q: 'Could I also begin at the top and work down?', a: 'Yes. Then a number says what is still to be paid from this stair to the top. The sums are the same, only in the other direction, and the answer is the smaller one of the numbers on stair 0 and stair 1.' },
    { q: 'What if I can go up to k stairs at once?', a: 'Then begin the list with a 0 for the ground. Each stair adds its price to the smallest of the k numbers below it, or of as many as there are. The top takes the smallest of the last k. That takes n · k steps. With a queue that always keeps the smallest of the last k numbers in front, it is n steps again.' },
  ],
  related: ['ways-to-climb-the-stairs', 'largest-sum-without-neighbours'],
}
