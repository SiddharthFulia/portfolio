const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// The numbers from a to b in words: 4, 4 and 5, 4 to 7
const span = (a, b) => (a === b ? `${a}` : b === a + 1 ? `${a} and ${b}` : `${a} to ${b}`)
// Base two in as many places as the largest number needs
const placesOf = (n) => Math.max(1, n.toString(2).length)
const bitsOf = (x, places) => range(0, places).map((c) => Math.floor(x / 2 ** (places - 1 - c)) % 2)
const worth = (places) => range(0, places).map((c) => 2 ** (places - 1 - c))
const onesAt = (x, places, r = 0) => bitsOf(x, places).flatMap((b, c) => (b ? [[r, c]] : []))

export default {
  rank: 395,
  title: 'Ones for all numbers up to n',
  also: ['counting bits', 'popcount of every number from 0 to n'],
  level: 'easy',
  sections: ['dp-sequences', 'dp-advanced'],
  tags: ['bit tricks', 'dynamic programming', 'counting'],
  topics: [],
  about: 'How many ones does each number from 0 to n have in base two? Answers that are known already give the next ones.',

  task: [
    'The counter at a turnstile shows the number of visitors with a row of lamps. The lamps are worth 1, 2, 4, 8 and so on, and those that burn add up to the number. In the morning it shows 0, and in the evening it shows `n`.',
    'How many lamps burn at each number on the way? Return a list with n + 1 entries: the entry at place i says how many lamps burn when the counter shows i. In other words, how many ones i has in base two.',
  ],
  call: {
    name: 'lampsFor',
    takes: { n: { type: 'int', label: 'Visitors in the evening', min: 0, max: 100000, most: 15 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 9 }, out: [0, 1, 1, 2, 1, 2, 2, 3, 1, 2], why: 'At 7 the lamps 4, 2 and 1 burn, that is three. At 8 a single new lamp comes on and these three go out.' },
    { in: { n: 2 }, out: [0, 1, 1], why: '1 and 2 each have a lamp of their own.' },
    { in: { n: 0 }, out: [0], why: 'Nobody came. The list still has an entry for the 0, and no lamp burns.' },
  ],
  limits: [
    { is: 'n from 0 to 100,000', so: 'Counting each number by itself takes about 17 steps for each. One step for each is possible.' },
    { is: 'The list has n + 1 entries', so: 'It begins with the number 0, so the entry for i really stands at place i.', met: ({ n }) => n > 0 },
  ],
  hints: [
    'Write down the numbers from 0 to 7 in base two, one below the other. Compare the last four with the first four.',
    'When you come to a number, all smaller ones are in the list already. Which smaller number has nearly the same lamps on?',
    'Turn off a single lamp. The number that is left is smaller, so its answer is known, and only one lamp is missing.',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'numbers in base two' }, counts: { type: 'row', label: 'lamps for each number' } },
    *steps({ n }) {
      const all = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2], known = (k) => all.map((x, i) => (i <= k ? x : ''))
      const draw = (say, rows, tone, counts, more = {}) => ({ say, vars: { n }, bits: { rows: rows.map((x) => bitsOf(x, 4)), top: worth(4), left: rows, tone }, counts: { cells: counts, ...more } })
      yield draw('Nine people pass the turnstile. The counter shows 0, then 1, 2, 3 and so on up to 9.', [0, 1, 2, 3], {}, known(-1))
      yield draw('At 3 the lamps worth 2 and 1 burn, because 2 + 1 = 3. So the entry at place 3 is 2.', [3], { good: onesAt(3, 4) }, known(3), { tone: { good: [3] } })
      yield draw('A larger number need not have more lamps on: 7 has three, and 8 has only one.', [7, 8], { now: onesAt(7, 4), good: onesAt(8, 4, 1) }, known(8), { tone: { now: [7], good: [8] } })
      yield draw('Lamps that are off do not count. At 9 there are two of them between two that burn.', [9], { good: onesAt(9, 4), bad: [[0, 1], [0, 2]] }, known(9), { tone: { good: [9] } })
      yield draw('Return the whole list, from the 0 to the 9. These are ten entries.', [9], {}, all, { tone: { good: range(0, 10) } })
    },
  },
  hidden: [
    { name: 'One visitor', in: { n: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Three visitors', in: { n: 3 }, breaks: 'Code that leaves out the brackets around the last digit.', catches: ['Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'All three lamps on at the end', in: { n: 7 }, breaks: 'Code that adds one each time and starts over at a power of two.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'A new lamp comes on at the end', in: { n: 8 }, breaks: 'Code that adds one for every halving, whatever was cut off.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'Stops in the middle of a block', in: { n: 13 }, breaks: 'Code that counts the ones in base ten.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'All four lamps on at the end', in: { n: 15 }, breaks: 'Code that adds one each time and starts over at a power of two, or that leaves out the brackets around the last digit.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'More than sixteen numbers', in: { n: 40 }, breaks: 'Code that adds one for every halving, whatever was cut off.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that counts the ones in base ten, or that adds one each time and starts over at a power of two.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that leaves out the brackets around the last digit.', catches: ['Adds one each time and starts over at a power of two', 'Leaves out the brackets around the last digit', 'Adds one for every halving, whatever was cut off', 'Counts the ones in base ten'] },
  ],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n / 2), n) : r.int(0, 15) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'each-by-itself',
      name: 'Count the ones of each number',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'A number up to n has at most log n + 1 places in base two, and each of them is looked at. The list that is returned is not counted as memory.',
      idea: ['Take the numbers from 0 to n one after the other. Cut off the last place of the number again and again, and count how often it was a 1. Write the result into the list.'],
      right: 'Each number is taken apart place by place until nothing is left of it, so every 1 in it is counted exactly once. No number is left out, and none depends on the result for another.',
      use: 'When only a few numbers are needed and not all from 0 on. If your language has a ready command for counting ones, this way is short and quick enough.',
      views: { bits: { type: 'grid', label: 'the number in base two' }, counts: { type: 'row', label: 'counts' } },
      *steps({ n }) {
        const places = placesOf(n), counts = []
        const draw = (at, say, x, tone, look) => ({ at, say, vars: { n, i: x }, bits: { rows: [bitsOf(x, places)], top: worth(places), left: [x], tone }, counts: { cells: [...counts, ...Array(n + 1 - counts.length).fill('')], tone: look } })
        for (let i = 0; i <= n; i++) {
          const ones = bitsOf(i, places).filter(Boolean).length
          counts.push(ones)
          yield draw(i ? ['read', 'write'] : 'write', i ? `Read ${i} place by place: ${i.toString(2)}. ${ones === 1 ? 'There is 1 one' : `There are ${ones} ones`}, so write ${ones} at place ${i}.` : 'At 0 no lamp burns, so write 0 at place 0.', i, { now: onesAt(i, places) }, { now: [i] })
        }
        yield draw('done', `The list is complete, with ${n + 1} ${n ? 'entries' : 'entry'}. Each number was read from scratch.`, n, {}, { good: range(0, n + 1) })
        return counts
      },
      code: {
        python: `
def lamps_for(n):
    counts = []
    for i in range(n + 1):
        ones, rest = 0, i
        while rest > 0:
            ones += rest & 1                  #@ read
            rest >>= 1                        #@ read
        counts.append(ones)                   #@ write
    return counts                             #@ done
`,
        js: `
function lampsFor(n) {
  const counts = [];
  for (let i = 0; i <= n; i++) {
    let ones = 0;
    for (let rest = i; rest > 0; rest >>= 1) {
      ones += rest & 1;                       //@ read
    }
    counts.push(ones);                        //@ write
  }
  return counts;                              //@ done
}
`,
        java: `
class Solution {
  static int[] lampsFor(int n) {
    int[] counts = new int[n + 1];
    for (int i = 0; i <= n; i++) {
      int ones = 0;
      for (int rest = i; rest > 0; rest >>= 1) {
        ones += rest & 1;                     //@ read
      }
      counts[i] = ones;                       //@ write
    }
    return counts;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lampsFor(int n) {
  vector<int> counts;
  for (int i = 0; i <= n; i++) {
    int ones = 0;
    for (int rest = i; rest > 0; rest >>= 1) {
      ones += rest & 1;                       //@ read
    }
    counts.push_back(ones);                   //@ write
  }
  return counts;                              //@ done
}
`,
      },
    },
    {
      id: 'copy-and-add-one',
      name: 'Copy the list and add one to each entry',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every entry is written once, as an earlier entry plus one. The list doubles in each round, so there are about log n rounds.',
      idea: [
        'Suppose the list is ready for the numbers 0 to 3. The numbers 4 to 7 show the same lamps as 0 to 3, and in addition the one worth 4 burns.',
        'So copy what is there, add one to each entry and put it at the end. After that the list goes up to 7. The next copy goes up to 15, and so on. Stop when n is reached.',
      ],
      right: 'The list always covers all numbers below some power of two, say below 8. Adding 8 to such a number turns on exactly one lamp that was off, and no other lamp changes. So the entry for 8 + i is the entry for i plus one, and it is right if the earlier one was.',
      use: 'When you want to see the pattern, or build the list by hand. The same doubling lists all subsets of a set: first those without the new element, then the same ones with it.',
      views: { bits: { type: 'grid', label: 'the same lamps again, with a new one on' }, counts: { type: 'row', label: 'counts' } },
      *steps({ n }) {
        const places = placesOf(n), counts = [0]
        const draw = (at, say, vars, rows, tone, look) => ({ at, say, vars: { n, ...vars }, bits: { rows: rows.map((x) => bitsOf(x, places)), top: worth(places), left: rows, tone }, counts: { cells: [...counts, ...Array(n + 1 - counts.length).fill('')], tone: look } })
        yield draw('begin', `Count the lamps for every number from 0 to ${n}. Begin with a list for the number 0 alone: no lamp burns there.`, { size: 1 }, [0], {}, { now: [0] })
        while (counts.length <= n) {
          const size = counts.length, from = counts.slice(0, n + 1 - size)
          counts.push(...from.map((x) => x + 1))
          // Up to four numbers of the block, and below them the same ones with the new lamp
          const last = size + from.length - 1, some = range(0, Math.min(from.length, 4)), lamp = places - 1 - Math.log2(size)
          yield draw('copy', `${span(size, last)} ${from.length === 1 ? 'is' : 'are'} ${span(0, from.length - 1)} with the lamp worth ${size} on as well. So copy ${listed(from.slice(0, 8))}, and add one ${from.length === 1 ? 'to it' : 'to each'}.`, { size }, [...some, ...some.map((x) => size + x)], { pair: some.flatMap((x) => onesAt(x, places, x)), good: some.flatMap((x) => onesAt(x, places, some.length + x)), now: some.map((x) => [some.length + x, lamp]) }, { pair: range(0, from.length), good: range(size, last + 1) })
        }
        yield draw('done', `The list has reached ${n}. That makes ${n + 1} ${n ? 'entries' : 'entry'}.`, { entries: counts.length }, [n], {}, { good: range(0, n + 1) })
        return counts
      },
      code: {
        python: `
def lamps_for(n):
    counts = [0]                              #@ begin
    while len(counts) <= n:
        size = len(counts)
        for i in range(min(size, n + 1 - size)):
            counts.append(counts[i] + 1)      #@ copy
    return counts                             #@ done
`,
        js: `
function lampsFor(n) {
  const counts = [0];                         //@ begin
  while (counts.length <= n) {
    const size = counts.length;
    for (let i = 0; i < size && size + i <= n; i++) {
      counts.push(counts[i] + 1);             //@ copy
    }
  }
  return counts;                              //@ done
}
`,
        java: `
class Solution {
  static int[] lampsFor(int n) {
    int[] counts = new int[n + 1];            //@ begin
    int size = 1;
    while (size <= n) {
      for (int i = 0; i < size && size + i <= n; i++) {
        counts[size + i] = counts[i] + 1;     //@ copy
      }
      size *= 2;
    }
    return counts;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lampsFor(int n) {
  vector<int> counts(n + 1);                  //@ begin
  int size = 1;
  while (size <= n) {
    for (int i = 0; i < size && size + i <= n; i++) {
      counts[size + i] = counts[i] + 1;       //@ copy
    }
    size *= 2;
  }
  return counts;                              //@ done
}
`,
      },
    },
    {
      id: 'without-the-lowest-one',
      name: 'Look up the number without its lowest one',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look into the list and one addition for each number, however many places it has.',
      idea: [
        'Turn off the lowest lamp that burns. In code that is `i & (i - 1)`: taking 1 away changes the lowest one and what is behind it, and `&` keeps only what stands in front of it.',
        'The number that is left is smaller than i, so its entry is in the list. i itself has exactly one lamp more.',
      ],
      right: 'Every number except 0 has a lowest one, and without it the number is smaller. The list is filled from the left, so that entry is already there. It lacks exactly the one lamp that was turned off. So each entry is right as long as those before it are, and the first one, for 0, is.',
      use: 'As the usual way to build such a table. Whoever has to count the ones of many large numbers looks up pieces of 16 places in it.',
      views: { bits: { type: 'grid', label: 'i, and i without its lowest one' }, counts: { type: 'row', label: 'counts' } },
      *steps({ n }) {
        const places = placesOf(n), counts = [0]
        const draw = (at, say, vars, rows, tone, look) => ({ at, say, vars: { n, ...vars }, bits: { rows: [...rows, ...Array(2 - rows.length).fill(null)].map((x) => (x === null ? Array(places).fill('') : bitsOf(x, places))), top: worth(places), left: [...rows, ...Array(2 - rows.length).fill('')], tone }, counts: { cells: [...counts, ...Array(n + 1 - counts.length).fill('')], tone: look } })
        yield draw('begin', `Count the lamps for every number from 0 to ${n}. At 0 none burns. Each later number has just one lamp more than some earlier one.`, {}, [0], {}, { now: [0] })
        for (let i = 1; i <= n; i++) {
          const less = i & (i - 1), off = i - less
          counts.push(counts[less] + 1)
          yield draw('look', `Turn off the lamp worth ${off}: ${i} becomes ${less}. ${counts[less] ? `The entry for ${less} is ${counts[less]}` : 'No lamp burns at 0'}, so ${i} has one more, ${counts[i]}.`, { i, less }, [i, less], { bad: [[0, places - 1 - Math.log2(off)]], pair: [...onesAt(less, places), ...onesAt(less, places, 1)] }, { pair: [less], now: [i] })
        }
        yield draw('done', `The list has ${n + 1} ${n ? 'entries' : 'entry'}. Each took a single look at an earlier one.`, {}, [n], {}, { good: range(0, n + 1) })
        return counts
      },
      code: {
        python: `
def lamps_for(n):
    counts = [0] * (n + 1)                    #@ begin
    for i in range(1, n + 1):
        counts[i] = counts[i & (i - 1)] + 1   #@ look
    return counts                             #@ done
`,
        js: `
function lampsFor(n) {
  const counts = [0];                         //@ begin
  for (let i = 1; i <= n; i++) {
    counts.push(counts[i & (i - 1)] + 1);     //@ look
  }
  return counts;                              //@ done
}
`,
        java: `
class Solution {
  static int[] lampsFor(int n) {
    int[] counts = new int[n + 1];            //@ begin
    for (int i = 1; i <= n; i++) {
      counts[i] = counts[i & (i - 1)] + 1;    //@ look
    }
    return counts;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lampsFor(int n) {
  vector<int> counts(n + 1);                  //@ begin
  for (int i = 1; i <= n; i++) {
    counts[i] = counts[i & (i - 1)] + 1;      //@ look
  }
  return counts;                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds one each time and starts over at a power of two',
      js: `
function lampsFor(n) {
  const counts = [0];
  for (let i = 1; i <= n; i++) counts.push((i & (i - 1)) === 0 ? 1 : counts[i - 1] + 1);
  return counts;
}
`,
    },
    {
      name: 'Leaves out the brackets around the last digit',
      js: `
function lampsFor(n) {
  const counts = [0];
  for (let i = 1; i <= n; i++) counts.push(counts[i >> 1] + i & 1);
  return counts;
}
`,
    },
    {
      name: 'Adds one for every halving, whatever was cut off',
      js: `
function lampsFor(n) {
  const counts = [0];
  for (let i = 1; i <= n; i++) counts.push(counts[i >> 1] + 1);
  return counts;
}
`,
    },
    {
      name: 'Counts the ones in base ten',
      js: `
function lampsFor(n) {
  const counts = [];
  for (let i = 0; i <= n; i++) counts.push(String(i).split("1").length - 1);
  return counts;
}
`,
    },
  ],
  mistakes: [
    { title: 'Expecting one lamp more at each step', text: 'From 5 to 6 one lamp goes out and another comes on, so the count stays at 2. Compare a number with the one that lacks a single lamp, not with the one before it.', wrong: 'Adds one each time and starts over at a power of two', shows: { n: 6 } },
    { title: 'Leaving out the brackets', text: 'In all four languages `+` binds more tightly than `&`. So `counts[i >> 1] + i & 1` first adds and then keeps only the last digit of the sum. Write `counts[i >> 1] + (i & 1)`.', wrong: 'Leaves out the brackets around the last digit', shows: { n: 3 } },
    { title: 'Counting the places instead of the ones', text: 'Halving a number cuts off one place. It is worth one lamp only if that place was a 1, so for even numbers nothing is added.', wrong: 'Adds one for every halving, whatever was cut off', shows: { n: 2 } },
    { title: 'Making the list one entry too short', text: 'From 0 to n there are n + 1 numbers. A list of length n, or a loop with `i < n`, leaves out the last one, the number in the evening.' },
  ],
  questions: [
    { q: 'Can I halve the number instead of turning off a lamp?', a: 'Yes. `i >> 1` is the number without its last place, and it is smaller too. Then `counts[i] = counts[i >> 1] + (i & 1)`. It takes just as long. Which of the two you prefer is a matter of taste.' },
    { q: 'Is this dynamic programming?', a: 'In its smallest form, yes: each answer is built from the answer to a smaller question that was written down before. There is only one way to get to each number, so nothing has to be compared.' },
    { q: 'How many ones do all numbers from 0 to n have together?', a: 'Add up the list. Without a list, take each place by itself: the place worth 4 is off for four numbers, on for the next four, and so on. That takes one step per place.' },
    { q: 'What if I need only one number?', a: 'Then the table is a waste. Remove the lowest one from the number until it is 0, and count the rounds.' },
    { q: 'Why does no lamp stay on from 7 to 8?', a: '7 has all three lower lamps on, so there is no room left. The next number needs a new lamp, worth 8, and all the others start again from off, like the wheels of an odometer from 999 to 1000.' },
  ],
  related: ['how-many-ones-in-base-two', 'lowest-one-of-a-number'],
}
