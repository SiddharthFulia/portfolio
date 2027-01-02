const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const partsOf = (x) => range(0, 21).map((i) => 2 ** i).filter((bit) => Math.floor(x / bit) % 2).reverse()

export default {
  rank: 43,
  title: 'The number without a partner',
  also: ['single number', 'find the element that appears once', 'lonely integer'],
  level: 'easy',
  sections: ['hashing'],
  tags: ['bit tricks', 'hash set'],
  topics: ['hash-tables'],
  about: 'Every value stands in a list twice, only one stands there once. Which one is it?',

  task: [
    'In a bowling hall, both shoes of a pair carry the same number, and no two pairs share one. In the evening all shoes lie in one heap, but a guest went home with one of them on.',
    'You get the numbers of the heap as the list `shoes`, in any order. Every number stands in it exactly twice, except for one that stands there once. Return this number.',
  ],
  call: {
    name: 'withoutPartner',
    takes: { shoes: { type: 'int[]', label: 'Numbers on the shoes', min: 0, max: 1000000, least: 1, upTo: 99999, most: 11 } },
    gives: 'int',
    valid({ shoes }) {
      const seen = new Map()
      for (const x of shoes) seen.set(x, (seen.get(x) ?? 0) + 1)
      const often = [...seen].find(([, n]) => n > 2)
      if (often) return `Numbers on the shoes: ${often[0]} stands there ${often[1]} times. Every number may stand there twice, and one of them once.`
      const single = [...seen].filter(([, n]) => n === 1).length
      if (single !== 1) return `Numbers on the shoes: exactly one number has to stand there once, here it is ${single ? `${single} numbers` : 'none'}.`
    },
  },
  examples: [
    { in: { shoes: [9, 12, 4, 7, 4, 9, 7] }, out: 12, why: '4, 7 and 9 are there twice. Only the 12 has no partner.' },
    { in: { shoes: [3, 8, 8, 5, 3] }, out: 5, why: 'The two shoes of a pair need not lie side by side: the 3 stands at the front and at the end.' },
    { in: { shoes: [6] }, out: 6, why: 'A heap of a single shoe. Its partner is the missing one.' },
  ],
  limits: [
    { is: '1 to 99,999 numbers', so: 'Searching the partner of each number by going through the list can take 5 billion comparisons. Aim for one pass.' },
    { is: 'Numbers from 0 to 1,000,000', so: '0 is a number like any other. It can be the one without a partner.' },
  ],
  hints: [
    'What would you do with a real heap? Perhaps you would put shoes aside until their partner turns up.',
    'What is left in the end on the pile of those that are still waiting?',
    'There is an operation that takes itself back when it is done twice with the same number: `x ^ y ^ y` is x again.',
  ],
  asks: {
    views: { shoes: { type: 'row', label: 'numbers on the shoes' } },
    *steps({ shoes }) {
      const draw = (say, tone) => ({ say, shoes: { cells: shoes, tone } })
      yield draw('Seven shoes lie in the heap. You get their numbers as a list.', { now: range(0, 7) })
      yield draw('The 9 is there twice, at places 0 and 5. These two belong together.', { pair: [0, 5] })
      yield draw('The 4 and the 7 have partners as well. They are not what you are looking for.', { pair: [2, 4], kept: [3, 6] })
      yield draw('The 12 is there only once. Return the number 12, not its place 1.', { good: [1] })
    },
  },
  hidden: [
    { name: 'The number 0 is alone', in: { shoes: [5, 0, 5] }, breaks: 'Code that takes the number 0 for an empty result.', catches: ['Looks for the partner only next door', 'Adds and subtracts in turn', 'Takes the number 0 for an empty result'] },
    { name: 'A heap with only the number 0', in: { shoes: [0] }, breaks: 'Code that takes the number 0 for an empty result.', catches: ['Takes the number 0 for an empty result'] },
    { name: 'The last one is alone', in: { shoes: [2, 1, 1, 2, 10] }, breaks: 'Code that looks for the partner only next door.', catches: ['Looks for the partner only next door'] },
    { name: 'The first one is alone', in: { shoes: [100, 7, 20, 20, 7] }, breaks: 'Code that takes the last number that was new.', catches: ['Takes the last number that was new'] },
    { name: 'All pairs side by side', in: { shoes: [1, 1, 2, 2, 3, 4, 4, 5, 5] }, breaks: 'Code that takes the last number that was new.', catches: ['Takes the last number that was new'] },
    { name: 'The largest numbers', in: { shoes: [1000000, 999999, 1000000] }, breaks: 'Code that adds and subtracts in turn.', catches: ['Looks for the partner only next door', 'Adds and subtracts in turn'] },
    { name: 'Random, size 99,999', size: 99999, make: 'random', breaks: 'Ways that are right but too slow. “Search the partner of each number” runs out of time here in some languages.', catches: ['search-each-partner: js, python, cpp', 'Looks for the partner only next door', 'Adds and subtracts in turn', 'Takes the last number that was new'], near: ['search-each-partner: java'] },
    { name: 'Hardest, size 99,999', size: 99999, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Search the partner of each number” runs out of time here.', catches: ['search-each-partner', 'Looks for the partner only next door'] },
  ],
  random(r, n) {
    if (!n) {
      const values = r.shuffle(range(0, 16)).slice(0, r.int(1, 6))
      return { shoes: r.shuffle([...values, ...values.slice(1)]) }
    }
    const values = new Set()
    while (values.size < (n + 1) / 2) values.add(r.int(0, 1000000))
    return { shoes: r.shuffle([...values, ...[...values].slice(1)]) }
  },
  // First every number once, then all but the last once more
  worst: (n) => { const half = Math.ceil(n / 2); return { shoes: [...range(0, half - 1), ...range(0, half - 1), half] } },

  approaches: [
    {
      id: 'search-each-partner',
      name: 'Search the partner of each number',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n numbers you go through the list until its partner turns up, up to n steps each. With 99,999 numbers that can be billions of steps.',
      idea: [
        'Take the first number and look for it at all other places. If it turns up again, go on with the next number.',
        'As soon as a number is found nowhere else, it is the answer.',
      ],
      right: 'Each number is compared with every other place, except its own. So a partner cannot be overlooked. Exactly one number has none, and the search stops there.',
      use: 'For short lists, or to test a faster way.',
      views: { shoes: { type: 'row', label: 'numbers on the shoes' } },
      *steps({ shoes }) {
        const draw = (at, say, i, tone) => ({ at, say, vars: { i, number: shoes[i] }, shoes: { cells: shoes, at: { i }, tone } })
        for (let i = 0; i < shoes.length; i++) {
          yield draw('take', `Take the ${shoes[i]} at place ${i}, and look for the same number at all other places.`, i, { now: [i], gone: range(0, i) })
          const j = shoes.findIndex((x, k) => k !== i && x === shoes[i])
          if (j < 0) { yield draw('alone', `No other place holds ${shoes[i]}. It has no partner, so it is the answer.`, i, { good: [i], gone: range(0, i) }); return shoes[i] }
          yield draw('found', `Place ${j} holds ${shoes[i]} too. So this number has a partner. Go on.`, i, { pair: [i, j] })
        }
      },
      code: {
        python: `
def without_partner(shoes):
    for i, number in enumerate(shoes):               #@ take
        has_partner = False
        for j, other in enumerate(shoes):
            if j != i and other == number:
                has_partner = True                   #@ found
                break
        if not has_partner:
            return number                            #@ alone
`,
        js: `
function withoutPartner(shoes) {
  for (let i = 0; i < shoes.length; i++) {           //@ take
    let hasPartner = false;
    for (let j = 0; j < shoes.length; j++) {
      if (j !== i && shoes[j] === shoes[i]) {
        hasPartner = true;                           //@ found
        break;
      }
    }
    if (!hasPartner) return shoes[i];                //@ alone
  }
}
`,
        java: `
class Solution {
  static int withoutPartner(int[] shoes) {
    for (int i = 0; i < shoes.length; i++) {         //@ take
      boolean hasPartner = false;
      for (int j = 0; j < shoes.length; j++) {
        if (j != i && shoes[j] == shoes[i]) {
          hasPartner = true;                         //@ found
          break;
        }
      }
      if (!hasPartner) return shoes[i];              //@ alone
    }
    return -1;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int withoutPartner(const vector<int>& shoes) {
  int n = shoes.size();
  for (int i = 0; i < n; i++) {                      //@ take
    bool hasPartner = false;
    for (int j = 0; j < n; j++) {
      if (j != i && shoes[j] == shoes[i]) {
        hasPartner = true;                           //@ found
        break;
      }
    }
    if (!hasPartner) return shoes[i];                //@ alone
  }
  return -1;
}
`,
      },
    },
    {
      id: 'set-of-the-waiting',
      name: 'Keep a set of those still waiting',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass, and asking a set takes about the same time however large it is. If all first shoes come before all second ones, half of the numbers wait in the set at once.',
      idea: [
        'Go through the list once. If a number is not in the set, put it in: it waits for its partner. If it is there already, its partner has just turned up. Take it out.',
        'In the end one number is still waiting.',
      ],
      right: 'After each step the set holds exactly the numbers that were read an odd number of times. All numbers but one are read twice, so they are put in and taken out again. The one without a partner is put in and stays.',
      use: 'When you want to see which numbers are still open, or when several of them can be left over.',
      views: { shoes: { type: 'row', label: 'numbers on the shoes' }, waiting: { type: 'set', label: 'waiting for a partner' } },
      *steps({ shoes }) {
        const waiting = new Set()
        const draw = (at, say, i, tone, chips = {}) => ({ at, say, vars: i === null ? {} : { number: shoes[i] }, shoes: { cells: shoes, at: i === null ? {} : { i }, tone: { gone: range(0, i ?? shoes.length), ...tone } }, waiting: { cells: [...waiting], tone: chips } })
        for (const [i, x] of shoes.entries()) {
          if (waiting.has(x)) {
            waiting.delete(x)
            yield draw('leave', `${x} is in the set, so this is its partner. Take the ${x} out.`, i, { pair: [i, shoes.indexOf(x)] })
          } else {
            waiting.add(x)
            yield draw('wait', `${x} is not in the set, so its partner has not come yet. Put it in to wait.`, i, { now: [i] }, { now: [x] })
          }
        }
        const [left] = waiting
        yield draw('end', `The list is at its end, and only ${left} is still waiting. That is the answer.`, null, { good: [shoes.indexOf(left)] }, { good: [left] })
        return left
      },
      code: {
        python: `
def without_partner(shoes):
    waiting = set()
    for number in shoes:
        if number in waiting:
            waiting.remove(number)                   #@ leave
        else:
            waiting.add(number)                      #@ wait
    return waiting.pop()                             #@ end
`,
        js: `
function withoutPartner(shoes) {
  const waiting = new Set();
  for (const number of shoes) {
    if (waiting.has(number)) waiting.delete(number);   //@ leave
    else waiting.add(number);                        //@ wait
  }
  return [...waiting][0];                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int withoutPartner(int[] shoes) {
    Set<Integer> waiting = new HashSet<>();
    for (int number : shoes) {
      if (waiting.contains(number)) waiting.remove(number);   //@ leave
      else waiting.add(number);                      //@ wait
    }
    return waiting.iterator().next();                //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int withoutPartner(const vector<int>& shoes) {
  unordered_set<int> waiting;
  for (int number : shoes) {
    if (waiting.count(number)) waiting.erase(number);   //@ leave
    else waiting.insert(number);                     //@ wait
  }
  return *waiting.begin();                           //@ end
}
`,
      },
    },
    {
      id: 'flip-switches',
      name: 'Flip switches with XOR',
      time: 'O(n)', space: 'O(1)',
      cost: 'One pass with a single step for each number. Only one number is kept in memory, no matter how long the list is.',
      idea: [
        'Think of a row of light switches worth 1, 2, 4, 8 and so on, all of them off. Every number is a sum of some of these values. Reading a number means: flip exactly its switches.',
        'That is what `^` does, the XOR of two numbers. If the same number comes a second time, it flips the same switches back. What is on in the end belongs to the number that came only once.',
      ],
      right: 'For a single switch only one thing counts: how often it is flipped. The order plays no part. Each pair flips it twice or not at all, and that changes nothing. So in the end the switches stand as if only the number without a partner had been read.',
      use: 'When memory is short or the list comes in piece by piece. It works only if all the others come an even number of times.',
      views: { shoes: { type: 'row', label: 'numbers on the shoes' }, bits: { type: 'grid', label: 'the switches and what they are worth' } },
      *steps({ shoes }) {
        const width = Math.max(1, Math.max(...shoes).toString(2).length), worth = range(0, width).map((c) => 2 ** (width - 1 - c))
        const bits = (x) => worth.map((w) => Math.floor(x / w) % 2), ones = (r, x, only = bits(x)) => only.flatMap((b, c) => (b ? [[r, c]] : []))
        let left = 0
        const draw = (at, say, i, rows, tone) => ({ at, say, vars: { ...(i === null ? {} : { number: shoes[i] }), left }, shoes: { cells: shoes, at: i === null ? {} : { i }, tone: i === null ? { good: tone.good ? [shoes.indexOf(left)] : [] } : { gone: range(0, i), now: [i] } }, bits: { rows, top: worth.map(String), left: ['before', 'number', 'after'], tone } })
        const none = Array(width).fill('')
        yield draw('begin', 'Nothing has been read yet, so all switches are off. That is the number 0.', null, [none, none, bits(0)], {})
        for (const [i, x] of shoes.entries()) {
          const before = left
          left ^= x
          const parts = partsOf(x), on = partsOf(left)
          yield draw('flip', `${parts.length ? `${x} ${parts.length > 1 ? `is ${parts.join(' + ')}, so flip these ${parts.length} switches` : 'is worth a single switch, so flip that one'}.` : '0 has no switch, so nothing is flipped.'} ${on.length ? `Now ${listed(on)} ${on.length > 1 ? 'are' : 'is'} on: ${left}.` : 'Now all are off again.'}`, i, [bits(before), bits(x), bits(left)], { now: ones(1, x), pair: ones(2, x, bits(x)) })
        }
        yield draw('end', shoes.length > 1 ? `Every pair has flipped its switches there and back. What is left is ${left}, the number without a partner.` : `Only one number was read. What is left is ${left}, the number without a partner.`, null, [none, none, bits(left)], { good: ones(2, left).length ? ones(2, left) : worth.map((_, c) => [2, c]) })
        return left
      },
      code: {
        python: `
def without_partner(shoes):
    left = 0                                         #@ begin
    for number in shoes:
        left ^= number                               #@ flip
    return left                                      #@ end
`,
        js: `
function withoutPartner(shoes) {
  let left = 0;                                      //@ begin
  for (const number of shoes) {
    left ^= number;                                  //@ flip
  }
  return left;                                       //@ end
}
`,
        java: `
class Solution {
  static int withoutPartner(int[] shoes) {
    int left = 0;                                    //@ begin
    for (int number : shoes) {
      left ^= number;                                //@ flip
    }
    return left;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int withoutPartner(const vector<int>& shoes) {
  int left = 0;                                      //@ begin
  for (int number : shoes) {
    left ^= number;                                  //@ flip
  }
  return left;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for the partner only next door',
      js: `
function withoutPartner(shoes) {
  for (let i = 0; i < shoes.length; i++) {
    if (shoes[i] !== shoes[i - 1] && shoes[i] !== shoes[i + 1]) return shoes[i];
  }
}
`,
    },
    {
      name: 'Adds and subtracts in turn',
      js: `
function withoutPartner(shoes) {
  let left = 0;
  shoes.forEach((number, i) => { left += i % 2 ? -number : number; });
  return left;
}
`,
    },
    {
      name: 'Takes the last number that was new',
      js: `
function withoutPartner(shoes) {
  const seen = new Set();
  let last;
  for (const number of shoes) {
    if (!seen.has(number)) last = number;
    seen.add(number);
  }
  return last;
}
`,
    },
    {
      name: 'Takes the number 0 for an empty result',
      why: 'It is right whenever another number is alone. Only the 0 shows the mistake.',
      js: `
function withoutPartner(shoes) {
  let left = 0;
  for (const number of shoes) left ^= number;
  return left || -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Expecting partners side by side', text: 'The list is in any order. Comparing with the neighbours works only after sorting, and sorting takes O(n log n) steps where one pass is enough.', wrong: 'Looks for the partner only next door', shows: { shoes: [3, 8, 8, 5, 3] } },
    { title: 'Letting numbers cancel by adding and subtracting', text: 'Plus and minus in turn cancels a pair only if one of its numbers stands at an even place and the other at an odd one. XOR needs no sign, and so the places do not matter.', wrong: 'Adds and subtracts in turn', shows: { shoes: [3, 8, 8, 5, 3] } },
    { title: 'Being new is not being alone', text: 'The last number that turns up for the first time may still get its partner later. Only at the end of the list do you know who is left.', wrong: 'Takes the last number that was new', shows: { shoes: [9, 12, 4, 7, 4, 9, 7] } },
    { title: 'Taking 0 for nothing', text: 'In some languages 0 counts as false. A test like `if (left)` then says that nobody is left over, although the 0 is the answer.', wrong: 'Takes the number 0 for an empty result', shows: { shoes: [5, 0, 5] } },
  ],
  questions: [
    { q: 'Why does the order not matter with XOR?', a: 'Each switch only counts how often it is flipped, and an even number of times is the same as never. In formulas: `a ^ b ^ a` is `b`, wherever the two a stand.' },
    { q: 'What if two numbers have no partner?', a: 'Then the XOR of all gives the XOR of these two. They differ in every switch that is on there. Pick one such switch and split the list by it: each half holds only one number without a partner, and you are back at this problem.' },
    { q: 'And if all others come three times?', a: 'Then XOR alone does not help, since three is odd. Count for each switch how many numbers have it on. What remains after dividing by three belongs to the single one.' },
    { q: 'Could I also work with sums?', a: 'Yes. Add up every different number once and double it, then subtract the sum of the whole list. What remains is the single number. You need a set for the different ones, though, and the sum may become too large for 32 bits.' },
  ],
}
