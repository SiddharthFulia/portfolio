const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const even = (n) => n - (n % 2)
const wovenIds = (n) => range(0, n).map((p) => (p % 2 ? (n >> 1) + (p >> 1) : p >> 1))
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth']

export default {
  rank: 1003,
  title: 'Weave two halves together',
  also: ['shuffle the array', 'interleave two halves', 'perfect riffle shuffle', 'zip the halves of a list', 'alternate elements of two halves'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { arrays: 'rearrange-in-place' },
  tags: ['simulation'],
  topics: ['arrays'],
  about: 'Two classes stand one behind the other. For the walk they mix, one child of each class in turn. Write down the new line.',

  task: [
    'Two classes with equally many children go for a walk. They have lined up as one long line: first all of class one, then all of class two. `line` holds the numbers on their vests from front to back. A number can occur more than once.',
    'Now the classes are to mix. In front walks the first child of class one, behind it the first child of class two, then the second child of class one, the second of class two, and so on. Within a class nobody overtakes. Return the numbers in the new order.',
  ],
  call: {
    name: 'mixTheLine',
    takes: { line: { type: 'int[]', label: 'Numbers from front to back', min: 0, max: 1000000000, least: 2, upTo: 200000, most: 10 } },
    gives: 'int[]',
    valid: ({ line }) => (line.length % 2 ? 'Both classes have equally many children, so the line needs an even length.' : undefined),
  },
  examples: [
    { in: { line: [6, 2, 9, 4, 7, 1, 8, 3, 5, 10] }, out: [6, 1, 2, 8, 9, 3, 4, 5, 7, 10], why: 'Class one is 6 2 9 4 7, class two is 1 8 3 5 10. Take one child from each in turn, class one first.' },
    { in: { line: [15, 8] }, out: [15, 8], why: 'One child in each class. They stand in the right order already.' },
    { in: { line: [20, 20, 20, 20, 20, 11, 11, 11, 11, 11] }, out: [20, 11, 20, 11, 20, 11, 20, 11, 20, 11], why: 'All of class one wear the same number, and so do all of class two. So the two numbers take turns.' },
  ],
  limits: [
    { is: '2 to 200,000 children, always an even number', so: 'If every child of class two walks forward past the others, that makes up to 5 billion steps past a neighbour.' },
    { is: 'Numbers between 0 and 1,000,000,000', so: 'They fit into 32 bits.' },
  ],
  hints: [
    'How many children are in each class? Then you know where in `line` class two begins.',
    'Look at the third child of class one. How many children walk in front of it in the end, and from which classes?',
    'The place in the new line follows from the place in the class alone. Write down one rule for class one and one for class two, and a new list to put the numbers into.',
  ],
  asks: {
    views: { line: { type: 'row', index: false, label: 'the line before' }, mixed: { type: 'row', index: false, label: 'the line on the walk' } },
    *steps({ line }) {
      const n = line.length, half = n >> 1, ids = wovenIds(n), one = range(0, half), two = range(half, n)
      const draw = (say, upTo, tone, below = {}) => ({ say, line: { cells: line, tone }, mixed: { cells: ids.map((i, p) => (p < upTo ? line[i] : null)), tone: below } })
      yield draw('Ten children. The first five belong to class one, the last five to class two.', 0, { pair: one, now: two })
      yield draw('In front walks the first child of class one, 6. Behind it comes the first of class two, 1.', 2, { pair: [0], now: [half] }, { pair: [0], now: [1] })
      yield draw('Then the second child of each class: 2 and 8.', 4, { pair: [1], now: [half + 1] }, { pair: [2], now: [3] })
      yield draw('10 stands at the very back of class two. It does not go to the front: within a class nobody overtakes.', 4, { bad: [n - 1] }, { kept: range(0, 4) })
      yield draw('This is the whole new line. The two classes take turns from front to back.', n, { pair: one, now: two }, { pair: range(0, half).map((i) => 2 * i), now: range(0, half).map((i) => 2 * i + 1) })
    },
  },
  hidden: [
    { name: 'One child in each class', in: { line: [4, 9] }, breaks: 'Beginning with class two. The 4 belongs to class one and walks in front.', catches: ['Begins with class two'] },
    { name: 'Two in each class', in: { line: [6, 1, 8, 3] }, breaks: 'Writing into the line that is still being read. The 8 goes to the second place and covers the 1, which had not moved yet.', catches: ['Writes into the line it still reads from'] },
    { name: 'Three in each class', in: { line: [5, 0, 8, 1, 7, 3] }, breaks: 'Letting two children change places. The 0 lands behind the 8 then, although it stood in front of it.', catches: ['Lets two children change places'] },
    { name: 'A mirror', in: { line: [3, 4, 4, 3] }, breaks: 'Walking through class two from the back. That gives 3 3 4 4 here.', catches: ['Takes class two from the back'] },
    { name: 'All wear the same number', in: { line: [7, 7, 7, 7, 7, 7] }, breaks: 'Searching a child by its number. The search always ends at the first 7, so five places in the new line stay empty.', catches: ['Searches each child by its number'] },
    { name: 'The smallest and the largest number', in: { line: [1000000000, 0, 0, 1000000000, 1000000000, 0] }, breaks: 'Searching by the number again. Both numbers occur in both classes.', catches: ['Searches each child by its number', 'Begins with class two'] },
    { name: 'Largest size, rising', size: 200000, make: (r, n) => ({ line: range(0, even(n)) }), want: ({ line }) => wovenIds(line.length), breaks: 'Moving the children forward one by one. All together they walk past a neighbour almost 5 billion times.', catches: ['step-by-step', 'Writes into the line it still reads from', 'Takes class two from the back'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Moving the children forward one by one, and every rule that only looks right on short lines.', catches: ['step-by-step', 'Lets two children change places', 'Begins with class two'] },
  ],
  random: (r, n = 2 * r.int(1, 5)) => ({ line: r.ints(Math.max(2, even(n)), 0, n > 10 ? 1000000000 : 9) }),
  worst: (n) => ({ line: range(0, Math.max(2, even(n))) }),

  approaches: [
    {
      id: 'step-by-step',
      name: 'Let one child after the other walk forward',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first child of class two passes almost the whole of class one, the next one a child less, and so on. With 100,000 in each class that makes about 5 billion steps.',
      idea: [
        'Do it as the children would. The first child of class two walks forward along the line until it stands right behind the first child of class one. Everybody it passes moves back by one place.',
        'Then the next child of class two does the same and stops behind the second child of class one. When the last one has moved, the line is mixed.',
      ],
      right: 'When child i of class two sets off, the front of the line is finished up to child i of class one, and behind it stand the rest of class one and then the rest of class two, both in their old order. The child passes only children of class one that belong further back. So the finished part grows by two, and no child ever overtakes one of its own class.',
      use: 'When there is no room for a second list and the line is short.',
      views: { line: { type: 'row', index: false, label: 'line' } },
      *steps({ line }) {
        const n = line.length, half = n >> 1, row = range(0, n)
        const draw = (tone) => ({ line: { cells: row.map((i) => line[i]), ids: [...row], tone } })
        yield { at: 'begin', say: `${half === 1 ? 'One child' : `${half} children`} in each class. Class two begins with ${line[half]}.`, vars: { half }, ...draw({ now: range(half, n) }) }
        for (let i = 0; i < half; i++) {
          const passed = row.slice(2 * i + 1, half + i).map((q) => line[q])
          row.splice(2 * i + 1, 0, ...row.splice(half + i, 1))
          const many = passed.length, old = range(0, 2 * i)
          yield {
            at: ['step', ...(many ? ['pass'] : [])],
            say: many ? `${line[half + i]} walks past ${words(passed)}. Now it stands behind ${line[i]}, the ${PLACES[i]} child of class one.` : `${line[half + i]} stands right behind ${line[i]} already. It has nobody to pass.`,
            vars: { half, i }, ...draw({ kept: old, good: [2 * i], now: [2 * i + 1], pair: range(2 * i + 2, 2 * i + 2 + many) }),
          }
        }
        yield { at: 'end', say: 'Every child of class two has found its place. The line is mixed.', vars: { half }, ...draw({ good: range(0, n) }) }
        return row.map((i) => line[i])
      },
      code: {
        python: `
def mix_the_line(line):
    half = len(line) // 2                                    #@ begin
    for i in range(half):
        at = half + i                                        #@ step
        while at > 2 * i + 1:                                #@ step
            line[at - 1], line[at] = line[at], line[at - 1]  #@ pass
            at -= 1                                          #@ pass
    return line                                              #@ end
`,
        js: `
function mixTheLine(line) {
  const half = line.length / 2;             //@ begin
  for (let i = 0; i < half; i++) {
    let at = half + i;                      //@ step
    while (at > 2 * i + 1) {                //@ step
      const ahead = line[at - 1];           //@ pass
      line[at - 1] = line[at];              //@ pass
      line[at] = ahead;                     //@ pass
      at--;                                 //@ pass
    }
  }
  return line;                              //@ end
}
`,
        java: `
class Solution {
  static int[] mixTheLine(int[] line) {
    int half = line.length / 2;             //@ begin
    for (int i = 0; i < half; i++) {
      int at = half + i;                    //@ step
      while (at > 2 * i + 1) {              //@ step
        int ahead = line[at - 1];           //@ pass
        line[at - 1] = line[at];            //@ pass
        line[at] = ahead;                   //@ pass
        at--;                               //@ pass
      }
    }
    return line;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> mixTheLine(vector<int> line) {
  int half = line.size() / 2;               //@ begin
  for (int i = 0; i < half; i++) {
    int at = half + i;                      //@ step
    while (at > 2 * i + 1) {                //@ step
      swap(line[at - 1], line[at]);         //@ pass
      at--;                                 //@ pass
    }
  }
  return line;                              //@ end
}
`,
      },
    },
    {
      id: 'every-second-place',
      name: 'Work out the new place of each child',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each child is looked at once and written down once. 200,000 children take 200,000 steps, and the new line needs its own list.',
      idea: [
        'Count the children in front of a child of class one that has `i` others of its class ahead. On the walk these `i` are still in front of it, and exactly as many of class two. So it gets place 2 · i, counted from 0.',
        'The child of class two with `i` classmates ahead walks right behind it, at place 2 · i + 1. So nobody has to walk past anybody. Write each number straight to its place in a new list.',
      ],
      right: 'In the new line the places 0, 2, 4 and so on belong to class one, the places 1, 3, 5 to class two, when you count from 0. Within a class nobody overtakes, so the child with i classmates ahead gets the i-th of these places, again counted from 0. Each place is filled once, because every number is either 2 · i or 2 · i + 1 for exactly one i.',
      use: 'Always, as long as a second list is allowed. The same rule read backwards takes the two classes apart again.',
      views: { line: { type: 'row', index: false, label: 'line' }, mixed: { type: 'row', label: 'mixed, places counted from 0' } },
      *steps({ line }) {
        const n = line.length, half = n >> 1, mixed = Array(n).fill(null)
        const draw = (tone, below) => ({ line: { cells: line, tone }, mixed: { cells: [...mixed], tone: below } })
        yield { at: 'begin', say: `${half === 1 ? 'One child' : `${half} children`} in each class. Class one gets the even places of the new line, class two the odd ones.`, vars: { half }, ...draw({ pair: range(0, half), now: range(half, n) }, {}) }
        for (let i = 0; i < half; i++) {
          mixed[2 * i] = line[i]; mixed[2 * i + 1] = line[half + i]
          yield {
            at: 'pair',
            say: i ? `${line[i]} has ${i} ${i === 1 ? 'child' : 'children'} of each class in front of it: place ${2 * i}. ${line[half + i]} follows at place ${2 * i + 1}.` : `${line[0]} has nobody in front of it: place 0. ${line[half]} of class two comes right behind, at place 1.`,
            vars: { half, i }, ...draw({ pair: [i], now: [half + i] }, { kept: range(0, 2 * i), pair: [2 * i], now: [2 * i + 1] }),
          }
        }
        yield { at: 'end', say: `All ${n} places are filled, and each number was moved only once.`, vars: { half }, ...draw({}, { good: range(0, n) }) }
        return mixed
      },
      code: {
        python: `
def mix_the_line(line):
    half = len(line) // 2                  #@ begin
    mixed = [0] * len(line)                #@ begin
    for i in range(half):
        mixed[2 * i] = line[i]             #@ pair
        mixed[2 * i + 1] = line[half + i]  #@ pair
    return mixed                           #@ end
`,
        js: `
function mixTheLine(line) {
  const half = line.length / 2;            //@ begin
  const mixed = Array(line.length);        //@ begin
  for (let i = 0; i < half; i++) {
    mixed[2 * i] = line[i];                //@ pair
    mixed[2 * i + 1] = line[half + i];     //@ pair
  }
  return mixed;                            //@ end
}
`,
        java: `
class Solution {
  static int[] mixTheLine(int[] line) {
    int half = line.length / 2;            //@ begin
    int[] mixed = new int[line.length];    //@ begin
    for (int i = 0; i < half; i++) {
      mixed[2 * i] = line[i];              //@ pair
      mixed[2 * i + 1] = line[half + i];   //@ pair
    }
    return mixed;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> mixTheLine(const vector<int>& line) {
  int half = line.size() / 2;              //@ begin
  vector<int> mixed(line.size());          //@ begin
  for (int i = 0; i < half; i++) {
    mixed[2 * i] = line[i];                //@ pair
    mixed[2 * i + 1] = line[half + i];     //@ pair
  }
  return mixed;                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Writes into the line it still reads from',
      js: `
function mixTheLine(line) {
  const half = line.length / 2;
  for (let i = 0; i < half; i++) {
    line[2 * i] = line[i];
    line[2 * i + 1] = line[half + i];
  }
  return line;
}
`,
    },
    {
      name: 'Begins with class two',
      js: `
function mixTheLine(line) {
  const half = line.length / 2, mixed = [];
  for (let i = 0; i < half; i++) mixed.push(line[half + i], line[i]);
  return mixed;
}
`,
    },
    {
      name: 'Lets two children change places',
      js: `
function mixTheLine(line) {
  const half = line.length / 2;
  for (let i = 0; i < half; i++) {
    const moved = line[2 * i + 1];
    line[2 * i + 1] = line[half + i];
    line[half + i] = moved;
  }
  return line;
}
`,
    },
    {
      name: 'Takes class two from the back',
      js: `
function mixTheLine(line) {
  const half = line.length / 2, mixed = [];
  for (let i = 0; i < half; i++) mixed.push(line[i], line[line.length - 1 - i]);
  return mixed;
}
`,
    },
    {
      name: 'Searches each child by its number',
      js: `
function mixTheLine(line) {
  const half = line.length / 2, mixed = Array(line.length).fill(0);
  for (const number of line) {
    const i = line.indexOf(number);
    mixed[i < half ? 2 * i : 2 * (i - half) + 1] = number;
  }
  return mixed;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing and reading in the same list', text: 'The rule for the places is right, but the new values land on children that have not moved yet. They are lost, and others appear twice. Write into a new list, or move the children instead of copying over them.', wrong: 'Writes into the line it still reads from', shows: { line: [6, 1, 8, 3] } },
    { title: 'Two children change places', text: 'To bring a child forward by an exchange sends the other one far back, behind classmates it stood in front of. With two children in each class nobody notices.', wrong: 'Lets two children change places', shows: { line: [5, 0, 8, 1, 7, 3] } },
    { title: 'Searching the place by the number', text: '`line.indexOf(number)` and `line.index(number)` return the first child with this number. As soon as two wear the same one, places stay empty. And the search makes the whole thing slow. Count with an index instead.', wrong: 'Searches each child by its number', shows: { line: [7, 7, 7, 7, 7, 7] } },
  ],
  questions: [
    { q: 'How do I get the old line back?', a: 'Read the new line twice. First take the places 0, 2, 4 and so on, counted from 0, that is class one. Then take 1, 3, 5 and so on, that is class two.' },
    { q: 'Can it be done without a second list and still fast?', a: 'Yes, in O(n log n). Exchange the back half of class one with the front half of class two. Then the front half of the line holds the front halves of both classes, and the rest holds the back halves. Both are the same task, half as large.' },
    { q: 'What changes when the classes are not equally large?', a: 'The rule 2 · i only holds while both classes have children left. Walk with one pointer through each class, take one child in turn, and put the rest of the larger class at the end.' },
    { q: 'Is this how cards are shuffled?', a: 'It is a perfect riffle: cut the deck in the middle and let the cards fall in turn from both piles. Repeat it with the same deck and after some rounds the old order is back, with 52 cards after 8.' },
  ],
  related: ['fold-a-linked-list', 'rotate-a-list-by-k', 'merge-two-sorted-lists-in-place', 'next-larger-arrangement'],
}
