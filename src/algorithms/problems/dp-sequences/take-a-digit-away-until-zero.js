const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const digitsOf = (n) => [...new Set(`${n}`)].map(Number).filter((d) => d > 0).sort((a, b) => b - a)
const roundsUpTo = (n) => range(0, n + 1).reduce((all, k) => [...all, k ? 1 + Math.min(...digitsOf(k).map((d) => all[k - d])) : 0], [])
// The numbers from 0 to n in rows of ten, each with its rounds.
const at = (k) => [Math.floor(k / 10), k % 10]
const tens = (cells) => range(0, Math.ceil(cells.length / 10)).map((r) => cells.slice(10 * r, 10 * r + 10))
const TOP = (n) => range(0, Math.min(10, n + 1)).map(String)

export default {
  rank: 19009,
  title: 'Take a digit away until zero',
  also: ['removing digits', 'subtract a digit until the number is zero', 'minimum steps by subtracting digits'],
  level: 'easy',
  sections: ['numbers', 'greedy'],
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'greedy', 'digit by digit'],
  topics: [],
  about: 'The label on a jar says how many beans are in it. Each round you take as many as one of its digits. How few rounds do you need?',

  task: [
    'A jar holds `beans` beans, and a label on it shows this number. In each round you choose one of the digits on the label and take that many beans out. Then you write a new label with the number that is left.',
    'Return the fewest rounds after which the jar is empty. An empty jar needs no round. In every round only the digits of the present label count, not those of an older one.',
  ],
  call: {
    name: 'fewestRounds',
    takes: { beans: { type: 'int', label: 'Beans in the jar', min: 0, max: 200000, most: 50 } },
    gives: 'int',
  },
  examples: [
    { in: { beans: 32 }, out: 6, why: 'The labels are 32, 29, 20, 18, 10, 9 and 0. After the first round the 3 and the 2 are gone, and the new label offers a 9.' },
    { in: { beans: 20 }, out: 4, why: '20, 18, 10, 9, 0. In the first round only the 2 helps, because the digit 0 takes nothing out.' },
    { in: { beans: 7 }, out: 1, why: 'The label has a single digit, so the whole jar can be emptied at once.' },
  ],
  limits: [
    { is: 'The jar holds 0 to 200,000 beans', so: 'A table with an entry for each smaller number is small. A function that calls itself once per round goes too deep: 200,000 beans take 26,702 rounds.' },
  ],
  hints: [
    'From 32 you can go to 29 or to 30. If you knew the fewest rounds for both, what would be the answer for 32?',
    'So work out the rounds for 0, 1, 2, 3 … beans in this order. Each number looks back at a few smaller ones.',
    'Look at the finished table from left to right. Does a number ever need fewer rounds than a smaller one? What does that say about the best digit?',
  ],
  asks: {
    views: { labels: { type: 'row', label: 'the labels, one after the other', index: false } },
    *steps({ beans }) {
      const draw = (say, cells, tone = {}) => ({ say, labels: { cells: [...cells, ...range(cells.length, 7).map(() => '')], tone } })
      yield draw(`The jar holds ${beans} beans. The label offers two digits, 3 and 2.`, [32], { now: [0] })
      yield draw('Say you take 2 beans. Then 30 are left, and the new label says 30.', [32, 30], { now: [1] })
      yield draw('30 offers a 3 and a 0. The 0 takes nothing out, so that round would be wasted.', [32, 30], { bad: [1] })
      yield draw('Take the 3, and the label says 27. The digits of the older labels no longer count.', [32, 30, 27], { now: [2], gone: [0, 1] })
      yield draw('With the best choice in every round the jar is empty after 6 rounds.', [32, 29, 20, 18, 10, 9, 0], { good: [0, 1, 2, 3, 4, 5, 6] })
      yield draw('Count the rounds, not the labels. Return 6.', [32, 29, 20, 18, 10, 9, 0], { good: [1, 2, 3, 4, 5, 6], kept: [0] })
    },
  },
  hidden: [
    { name: 'An empty jar', in: { beans: 0 }, breaks: 'Taking a round before looking at the label. There is nothing to take out here, so the answer is 0.' },
    { name: 'The digit zero', in: { beans: 10 }, breaks: 'Choosing the 0 as well. It leaves 10 beans as they are, and a function that follows it never ends.' },
    { name: 'Nine or less each round', in: { beans: 11 }, breaks: 'Dividing by 9, as if each label had a 9 on it. 11, 10, 9, 0 takes three rounds.', catches: ['Divides by nine', 'Takes all digits in one round'] },
    { name: 'The old label', in: { beans: 30 }, breaks: 'Going on with the 3 of the first label. That makes ten rounds, but the second label says 27 and offers a 7.', catches: ['Keeps the digits of the first label'] },
    { name: 'The last digit is small', in: { beans: 41 }, breaks: 'Always taking the last digit, so that the number gets round. The 4 is the better choice here, it leads to 37 and then to 30.', catches: ['Takes the last digit'] },
    { name: 'The first digit is small', in: { beans: 109 }, breaks: 'Always taking the first digit. That is a 1, and the 9 behind it takes nine times as much.', catches: ['Takes the first digit'] },
    { name: 'A thousand beans', in: { beans: 1000 }, breaks: 'Small slips that add up over 153 rounds, such as a last digit instead of the largest one.', catches: ['Takes the last digit', 'Divides by nine'] },
    { name: 'All digits equal', in: { beans: 111111 }, breaks: 'Keeping the digits of the first label. Six ones would take one bean per round.', catches: ['Keeps the digits of the first label', 'Takes the first digit'] },
    { name: 'The largest jar', make: () => ({ beans: 200000 }), want: () => 26702, breaks: 'A function that calls itself for each digit. It goes over 26,000 calls deep, and more when it tries small digits first.', catches: ['Takes the last digit', 'Takes the first digit'] },
    { name: 'One bean less than that', make: () => ({ beans: 199999 }), want: () => 26701, breaks: 'Counting on with five nines. Only the first label offers them, the next one is 199,990.', catches: ['Keeps the digits of the first label', 'Takes all digits in one round'] },
  ],
  random: (r, n = r.int(0, 40)) => ({ beans: Math.min(n, 200000) }),
  worst: (n) => ({ beans: n }),

  approaches: [
    {
      id: 'every-number',
      name: 'Work out every number from 0 up',
      time: 'O(n · d)', space: 'O(n)', growth: false,
      cost: 'For each number up to n its d digits are looked at. That is about 1.1 million looks for 200,000 beans, and a list with as many entries as beans.',
      idea: [
        'The first round leads from the label to a smaller one, one for each digit. If the fewest rounds are known for all smaller numbers, take the best of these and add 1.',
        'So fill a list from 0 upwards. 0 beans need 0 rounds, and when a number has its turn, everything it asks for is there.',
      ],
      right: 'Every way to empty the jar begins with one of the digits, and each of them is tried. What comes after this round depends only on the number that is left, and for that the list has the fewest rounds already. The digit 0 is left out, since a round that changes nothing can always be saved.',
      use: 'When you can’t prove that one digit is always best. It also works for other rules, for example if each digit had a price.',
      views: { table: { type: 'grid', look: 'map', label: 'fewest rounds for 0 to 9, 10 to 19, and so on' } },
      *steps({ beans }) {
        const all = roundsUpTo(beans)
        const draw = (at_, say, upTo, tone = {}) => ({ at: at_, say, vars: {}, table: { rows: tens(all.map((v, k) => (k <= upTo ? v : ''))), top: TOP(beans), tone } })
        yield draw('begin', 'The column is the last digit. An empty jar needs 0 rounds, and all other numbers follow from there.', 0, { now: [at(0)] })
        for (let a = 1; a <= beans;) {
          // Numbers that stand side by side and need the same rounds are shown together.
          let b = a
          while (b < beans && all[b + 1] === all[a] && (b + 1) % 10) b++
          const group = range(a, b + 1), back = [...new Set(group.flatMap((k) => digitsOf(k).filter((d) => all[k - d] === all[k] - 1).map((d) => k - d)))].sort((x, y) => x - y)
          const digits = digitsOf(a), told = a < 10
            ? `${a === b ? a : `${a} to ${b}`}: the only digit is the number itself. One round leads to 0.`
            : a === b
              ? `${a}: ${digits.map((d) => `${a} − ${d} = ${a - d} needs ${all[a - d]}`).join(', ')}. ${digits.length > 1 ? `The least is ${all[a] - 1}, plus 1 is` : 'Plus 1 is'} ${all[a]}.`
              : `${a} ${b === a + 1 ? 'and' : 'to'} ${b}: the best digit leads to ${back.length > 1 ? 'a number' : back[0]} with ${many(all[a] - 1, 'round')}, so each of them needs ${all[a]}.`
          yield draw('look', told, b, { now: group.map(at), pair: back.filter((k) => k < a).map(at) })
          a = b + 1
        }
        yield draw('end', `The number ${beans} has its entry now: ${many(all[beans], 'round')}.`, beans, { good: [at(beans)] })
        return all[beans]
      },
      code: {
        python: `
def fewest_rounds(beans):
    rounds = [0] * (beans + 1)                   #@ begin
    for left in range(1, beans + 1):
        fewest = left
        for digit in str(left):
            if digit != "0":                     #@ look
                fewest = min(fewest, rounds[left - int(digit)])  #@ look
        rounds[left] = fewest + 1                #@ look
    return rounds[beans]                         #@ end
`,
        js: `
function fewestRounds(beans) {
  const rounds = new Array(beans + 1).fill(0);   //@ begin
  for (let left = 1; left <= beans; left++) {
    let fewest = left;
    for (let rest = left; rest > 0; rest = Math.floor(rest / 10)) {
      const digit = rest % 10;                   //@ look
      if (digit > 0) fewest = Math.min(fewest, rounds[left - digit]);  //@ look
    }
    rounds[left] = fewest + 1;                   //@ look
  }
  return rounds[beans];                          //@ end
}
`,
        java: `
class Solution {
  static int fewestRounds(int beans) {
    int[] rounds = new int[beans + 1];           //@ begin
    for (int left = 1; left <= beans; left++) {
      int fewest = left;
      for (int rest = left; rest > 0; rest /= 10) {
        int digit = rest % 10;                   //@ look
        if (digit > 0) fewest = Math.min(fewest, rounds[left - digit]);  //@ look
      }
      rounds[left] = fewest + 1;                 //@ look
    }
    return rounds[beans];                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestRounds(int beans) {
  vector<int> rounds(beans + 1, 0);              //@ begin
  for (int left = 1; left <= beans; left++) {
    int fewest = left;
    for (int rest = left; rest > 0; rest /= 10) {
      int digit = rest % 10;                     //@ look
      if (digit > 0) fewest = min(fewest, rounds[left - digit]);  //@ look
    }
    rounds[left] = fewest + 1;                   //@ look
  }
  return rounds[beans];                          //@ end
}
`,
      },
    },
    {
      id: 'largest-digit',
      name: 'Always take the largest digit',
      time: 'O(n · d)', space: 'O(1)', growth: false,
      cost: 'Each round looks at the d digits of one number. 200,000 beans take 26,702 rounds, so most numbers of the table are never looked at.',
      idea: [
        'In the table of all numbers the rounds never go down from left to right. A smaller number never needs more rounds than a larger one.',
        'So the best round is the one that leads to the smallest number, and that is the one with the largest digit. No table is needed: take it out, write the new label, and count.',
      ],
      right: 'Take a number b whose best round leads to c, and a smaller number a. If a is not above c, go on with c instead of b. If a lies between them, one round also brings a to c or below. When a and c lie in the same ten, the last digit of a is enough for that. When they don’t, a lies in the same ten as b, and the digit that was best for b is one of the front digits both share. So a never needs more rounds than b, and the smallest number you can reach is the best one.',
      use: 'Here, and for much larger numbers too, because nothing has to be stored. But such a shortcut needs a proof: with the digits of another rule it may fail.',
      views: { table: { type: 'grid', look: 'map', label: 'rounds of each number: they never go down' }, labels: { type: 'row', label: 'the labels', index: false } },
      *steps({ beans }) {
        const all = roundsUpTo(beans), way = [beans]
        for (let k = beans; k > 0;) way.push(k -= digitsOf(k)[0])
        const row = (i) => ({ cells: range(0, 7).map((j) => way[j + Math.max(0, i - 6)] ?? '').map((v, j) => (j + Math.max(0, i - 6) <= i ? v : '')), tone: { now: [Math.min(i, 6)] } })
        const draw = (at_, say, i, tone = {}, left = way[i]) => ({ at: at_, say, vars: { beans: left, rounds: i }, table: { rows: tens(all), top: TOP(beans), tone: { kept: way.slice(0, i).map(at), now: [at(way[i])], ...tone } }, labels: row(i) })
        yield draw('begin', beans ? `The label says ${beans}. In the table no number needs fewer rounds than a smaller one, so the further back a round leads, the better.` : 'The jar is empty from the start.', 0)
        for (let i = 1; i < way.length; i++) {
          const from = way[i - 1], others = digitsOf(from).slice(1)
          yield draw('take', `${from} offers ${spoken(digitsOf(from))}. ${others.length ? `The ${from - way[i]} leads to ${way[i]}, further back than ${spoken(others.map((d) => from - d))}.` : way[i] ? `That leads to ${way[i]}.` : 'That empties the jar.'}`, i, { pair: others.map((d) => at(from - d)) })
        }
        yield draw('end', `The jar is empty after ${many(way.length - 1, 'round')}.`, way.length - 1, { now: [], good: way.map(at), kept: [] })
        return way.length - 1
      },
      code: {
        python: `
def fewest_rounds(beans):
    rounds = 0                                   #@ begin
    while beans > 0:
        beans -= int(max(str(beans)))            #@ take
        rounds += 1                              #@ take
    return rounds                                #@ end
`,
        js: `
function fewestRounds(beans) {
  let rounds = 0;                                //@ begin
  while (beans > 0) {
    let largest = 0;
    for (let rest = beans; rest > 0; rest = Math.floor(rest / 10)) {
      largest = Math.max(largest, rest % 10);
    }
    beans -= largest;                            //@ take
    rounds++;                                    //@ take
  }
  return rounds;                                 //@ end
}
`,
        java: `
class Solution {
  static int fewestRounds(int beans) {
    int rounds = 0;                              //@ begin
    while (beans > 0) {
      int largest = 0;
      for (int rest = beans; rest > 0; rest /= 10) {
        largest = Math.max(largest, rest % 10);
      }
      beans -= largest;                          //@ take
      rounds++;                                  //@ take
    }
    return rounds;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int fewestRounds(int beans) {
  int rounds = 0;                                //@ begin
  while (beans > 0) {
    int largest = 0;
    for (int rest = beans; rest > 0; rest /= 10) {
      largest = max(largest, rest % 10);
    }
    beans -= largest;                            //@ take
    rounds++;                                    //@ take
  }
  return rounds;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the digits of the first label',
      js: `
function fewestRounds(beans) {
  const digits = [...String(beans)].map(Number).filter((d) => d > 0).sort((a, b) => b - a);
  let rounds = 0;
  for (const digit of digits) {
    rounds += Math.floor(beans / digit);
    beans %= digit;
  }
  return rounds + (beans > 0 ? 1 : 0);
}
`,
    },
    {
      name: 'Takes the last digit',
      js: `
function fewestRounds(beans) {
  let rounds = 0;
  while (beans > 0) {
    beans -= beans % 10 || Number(String(beans)[0]);
    rounds++;
  }
  return rounds;
}
`,
    },
    {
      name: 'Takes the first digit',
      js: `
function fewestRounds(beans) {
  let rounds = 0;
  while (beans > 0) {
    beans -= Number(String(beans)[0]);
    rounds++;
  }
  return rounds;
}
`,
    },
    {
      name: 'Divides by nine',
      js: `
function fewestRounds(beans) {
  return Math.ceil(beans / 9);
}
`,
    },
    {
      name: 'Takes all digits in one round',
      js: `
function fewestRounds(beans) {
  let rounds = 0;
  while (beans > 0) {
    for (const digit of String(beans)) beans -= Number(digit);
    rounds++;
  }
  return rounds;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the digits only once', text: 'The label changes with every round, and so do the digits you may use. Read them again inside the loop. Otherwise you solve the task of paying an amount with a few fixed coins.', wrong: 'Keeps the digits of the first label', shows: { beans: 30 } },
    { title: 'Aiming at round numbers', text: 'Taking the last digit leads to a number with a 0 at the end, which looks tidy. But that label offers fewer beans, and the other digit would have led further down.', wrong: 'Takes the last digit', shows: { beans: 41 } },
    { title: 'Following the digit 0', text: 'A 0 takes nothing out, so the number stays the same. A recursion that tries it calls itself with the same number for ever. Skip it, or begin the search for the largest digit at 1.' },
    { title: 'Counting nines', text: 'No round takes more than 9 beans, so dividing by 9 gives a lower bound. It is reached only for small jars, because most labels have no 9 on them.', wrong: 'Divides by nine', shows: { beans: 11 } },
  ],
  questions: [
    { q: 'Why not use recursion for the table?', a: 'It works for small jars if the answers are remembered. For 200,000 beans the calls stand more than 26,000 deep, and Python stops at 1,000. Filling the list from 0 upwards needs no calls at all.' },
    { q: 'Is the largest step always best in such tasks?', a: 'No. With coins of 1, 3 and 4 the amount 6 takes two coins of 3, but the largest first gives 4, 1, 1. It works here because a smaller number never needs more rounds.' },
    { q: 'Could it be done for a number with 18 digits?', a: 'Not round by round, that would take far too long. But the front digits change rarely. Numbers with the same front and the same last digit behave alike, so whole blocks can be skipped with a table.' },
    { q: 'How do I show all labels?', a: 'With the largest digit just write the number down after each round. With the table, try the digits of a label and go to a number whose entry is one smaller. Repeat that until 0.' },
  ],
  related: ['fewest-steps-down-to-one', 'sum-of-digits-until-one-is-left', 'each-number-is-the-sum-of-the-three-before', 'ways-to-reach-a-sum-with-a-die'],
}
