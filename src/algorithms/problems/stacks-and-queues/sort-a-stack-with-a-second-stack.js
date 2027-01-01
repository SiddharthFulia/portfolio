const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 735,
  title: 'Sort a stack with a second stack',
  known: ['insertion sort'],
  also: ['sort a stack using another stack', 'sort stack with a temporary stack'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['stack', 'sorting'],
  topics: ['stacks', 'sorting'],
  about: 'Heavy crates should lie below and light ones on top. There is only one free place for a second stack.',

  task: [
    'In a narrow cellar crates stand on top of each other. The list `crates` gives their weights in kilograms from the bottom to the top, so the last number is the crate on top. You want them in order: the heaviest at the bottom, and each one at most as heavy as the one below it.',
    'You can only take the crate on top of a stack, and next to the stack there is one free place for a second one. A crate or two may stay in your hands, but there is no third place and no list to sort. Return the weights of the finished stack from the bottom to the top. It may stand in either of the two places.',
  ],
  call: {
    name: 'sortStack',
    takes: { crates: { type: 'int[]', label: 'Crates, the top one last', min: 1, max: 1000, least: 0, upTo: 1000, most: 6 } },
    gives: 'int[]',
  },
  examples: [
    { in: { crates: [4, 9, 2, 7, 5] }, out: [9, 7, 5, 4, 2], why: 'The heaviest crate, 9, lies at the bottom, and the lightest, 2, is on top.' },
    { in: { crates: [3, 8, 8, 1] }, out: [8, 8, 3, 1], why: 'Equal crates may lie on each other. Both 8 stay.' },
    { in: { crates: [20, 100, 9] }, out: [100, 20, 9], why: 'Weights are numbers. Compared as words, 9 would count as more than 20 and 100 and lie at the bottom.' },
    { in: { crates: [6, 5, 2] }, out: [6, 5, 2], why: 'This stack is in order already, so nothing changes. And yet the second way below needs the most moves for such a stack.' },
  ],
  limits: [
    { is: '0 to 1,000 crates', so: 'Both ways need up to about a million moves. The last question on this page says why it cannot be done with much fewer.' },
    { is: 'Weights from 1 to 1,000 kilograms', so: 'Small whole numbers, and several crates can weigh the same.' },
    { is: 'Two stacks and nothing else', so: 'The tests only see the finished stack. Whether you kept to two stacks, you have to check yourself.', met: ({ crates }) => crates.length > 1 },
  ],
  hints: [
    'Suppose the second stack is in order already, heavy below and light on top. You hold the next crate. When may you put it straight on top?',
    'If the crate in your hands is too heavy for that, some light ones are in the way. Where can they go for a moment?',
    'There is only one place for them: back onto the first stack. When their turn comes again, do they cause any trouble?',
  ],
  asks: {
    views: { pile: { type: 'stack', label: 'the crates now, bottom on the left' }, goal: { type: 'stack', label: 'how they should lie' } },
    *steps({ crates }) {
      const goal = [9, 7, 5, 4, 2], draw = (say, tone = {}, look = {}) => ({ say, pile: { cells: crates, tone }, goal: { cells: goal, tone: look } })
      yield draw('Five crates with their weights in kilograms. The 4 stands on the floor, the 5 is on top.')
      yield draw('Heavy ones should lie below and light ones on top. The 9 is the heaviest, so it has to go to the bottom.', { now: [1] }, { good: [0] })
      yield draw('But you cannot pull the 9 out. Only the crate on top can be taken, and that is the 5.', { bad: [1], now: [4] })
      yield draw('Next to the stack there is room for one more stack. Crates can go there and come back, always one from the top.', { now: [4] })
      yield draw('Return the finished stack from the bottom to the top: 9, 7, 5, 4, 2. In which place it stands does not count.', {}, { good: [0, 1, 2, 3, 4] })
    },
  },
  cases: [
    { name: 'No crate', in: { crates: [] } },
    { name: 'One crate', in: { crates: [7] } },
    { name: 'Heaviest on top', in: { crates: [1, 2, 3, 4, 5] } },
    { name: 'In order already', in: { crates: [9, 7, 5, 3, 1] } },
    { name: 'All of the same weight', in: { crates: [4, 4, 4, 4] } },
    { name: 'The heaviest stands at the bottom', in: { crates: [9, 1, 5, 3] } },
    { name: 'Several must make room for one', in: { crates: [8, 1, 2, 3] } },
    { name: 'One, two and three digits', in: { crates: [1000, 9, 10, 100, 99, 1] } },
  ],
  large: [200, 1000],
  random: (r, n = r.int(0, 6)) => ({ crates: r.ints(n, 1, n > 6 ? 1000 : r.pick([5, 12, 120])) }),
  worst: (n) => ({ crates: Array.from({ length: n }, (_, i) => Math.max(1, 1000 - i)) }),

  approaches: [
    {
      id: 'heaviest-first',
      name: 'Find the heaviest, round by round',
      time: 'O(n²)', space: 'O(n)',
      cost: 'In each round all crates that are not finished go over and come back. That is n, then n − 1, then n − 2 and so on, twice each, even if the stack was in order from the beginning.',
      idea: [
        'The heaviest crate has to go to the bottom. To find it, carry all crates over to the second place, one by one, and always keep the heaviest so far in your hands.',
        'Now the first place is free. Put the heaviest one down there and bring the others back on top of it. It will not be touched again.',
        'Do the same with the crates above it, then with those above the second one, until none is left. Count how many are finished, so that you know where to stop.',
      ],
      right: 'After a round the heaviest crate that was left lies right on the finished ones. All finished ones are at least as heavy, because they were chosen before it. So the finished part is in order after each round, and it grows by one crate each time.',
      use: 'When you want to see at once why it works. It never needs fewer moves, however good the stack was.',
      views: { first: { type: 'stack', label: 'first place' }, second: { type: 'stack', label: 'second place' }, hands: { type: 'set', label: 'in your hands' } },
      *steps({ crates }) {
        const first = [...crates], second = [], n = first.length
        const draw = (at, say, finished, hands = [], more = {}) => ({ at, say, vars: { finished }, first: { cells: first, tone: { kept: first.map((_, i) => i).filter((i) => i < finished), ...more } }, second: { cells: second }, hands: { cells: hands, tone: { now: hands } } })
        yield draw('begin', n ? 'No crate is finished yet. We look for the heaviest one, because it belongs at the bottom.' : 'There is no crate, so there is nothing to do.', 0)
        for (let finished = 0; finished < n; finished++) {
          let heaviest = first.pop()
          while (first.length > finished) {
            let next = first.pop()
            if (next > heaviest) [next, heaviest] = [heaviest, next]
            second.push(next)
          }
          const many = second.length
          yield draw('over', many ? `${many === 1 ? 'One crate goes' : `${many} crates go`} over. The heaviest of all that were left, ${heaviest}, stays in your hands.` : `Only ${heaviest} is left. Take it into your hands.`, finished, [heaviest])
          first.push(heaviest)
          while (second.length) first.push(second.pop())
          yield draw(many ? ['down', 'back'] : 'down', `${finished ? `${heaviest} goes onto the finished ones` : `${heaviest} goes to the bottom`} and is never touched again.${many ? ` ${many === 1 ? 'The other one comes' : 'The others come'} back on top.` : ''}`, finished + 1, [], { good: [finished] })
        }
        yield { ...draw('end', n ? `Every crate is finished. From the bottom to the top: ${n > 8 ? `${first.slice(0, 6).join(', ')} and so on` : listed(first)}.` : 'The finished stack is empty.', n), first: { cells: first, tone: { good: first.map((_, i) => i) } } }
        return first
      },
      code: {
        python: `
def sort_stack(crates):
    first, second = list(crates), []           #@ begin
    for finished in range(len(crates)):
        heaviest = first.pop()                 #@ over
        while len(first) > finished:           #@ over
            crate = first.pop()                #@ over
            if crate > heaviest:
                crate, heaviest = heaviest, crate
            second.append(crate)
        first.append(heaviest)                 #@ down
        while second:
            first.append(second.pop())         #@ back
    return first                               #@ end
`,
        js: `
function sortStack(crates) {
  const first = [...crates], second = [];      //@ begin
  for (let finished = 0; finished < crates.length; finished++) {
    let heaviest = first.pop();                //@ over
    while (first.length > finished) {          //@ over
      const crate = first.pop();               //@ over
      if (crate > heaviest) {
        second.push(heaviest);
        heaviest = crate;
      } else {
        second.push(crate);
      }
    }
    first.push(heaviest);                      //@ down
    while (second.length > 0) {
      first.push(second.pop());                //@ back
    }
  }
  return first;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortStack(int[] crates) {
    Deque<Integer> first = new ArrayDeque<>(), second = new ArrayDeque<>();   //@ begin
    for (int crate : crates) first.push(crate);
    int n = crates.length;
    for (int finished = 0; finished < n; finished++) {
      int heaviest = first.pop();              //@ over
      while (first.size() > finished) {        //@ over
        int crate = first.pop();               //@ over
        second.push(Math.min(crate, heaviest));
        heaviest = Math.max(crate, heaviest);
      }
      first.push(heaviest);                    //@ down
      while (!second.isEmpty()) {
        first.push(second.pop());              //@ back
      }
    }
    int[] result = new int[n];
    for (int i = n - 1; i >= 0; i--) result[i] = first.pop();
    return result;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> sortStack(vector<int> crates) {
  vector<int> first = crates, second;          //@ begin
  int n = crates.size();
  for (int finished = 0; finished < n; finished++) {
    int heaviest = first.back();               //@ over
    first.pop_back();
    while ((int)first.size() > finished) {     //@ over
      int crate = first.back();                //@ over
      first.pop_back();
      second.push_back(min(crate, heaviest));
      heaviest = max(crate, heaviest);
    }
    first.push_back(heaviest);                 //@ down
    while (!second.empty()) {
      first.push_back(second.back());          //@ back
      second.pop_back();
    }
  }
  return first;                                //@ end
}
`,
      },
    },
    {
      id: 'second-stack-in-order',
      name: 'Keep the second stack in order',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A crate that comes in may send all lighter ones back, so n²/2 crates can go back in the worst case. If the stack stands exactly the wrong way round, none ever goes back, and n moves are enough.',
      idea: [
        'The second stack is in order at any time: heavy below, light on top. At the beginning it is empty.',
        'Take the next crate into your hands. If the one on top of the second stack is lighter, it would be in the way, so it goes back onto the first stack for a moment. Do this until the top is heavy enough or the place is empty. Then put your crate down.',
        'The crates that went back need no plan of their own. They are the next to be taken, and each of them finds its place again.',
      ],
      right: 'A crate is only put onto one that is at least as heavy, or onto the floor, so the second stack is always in order. It also comes to an end: the crate in your hands goes below all that went back, and those go back on top of it at once, because the last one to leave is the heaviest and the first to return. So each crate of the old stack sends others back only once.',
      use: 'The usual way. It is insertion sort with stacks: quick when the stack stands almost the wrong way round, with the heavy crates on top, and you need not know how many crates there are.',
      views: { first: { type: 'stack', label: 'first stack' }, second: { type: 'stack', label: 'second stack, always in order' }, hands: { type: 'set', label: 'in your hands' } },
      *steps({ crates }) {
        const first = [...crates], second = []
        const draw = (at, say, hands = [], tone = {}, old = {}) => ({ at, say, vars: {}, first: { cells: first, tone: old }, second: { cells: second, tone }, hands: { cells: hands, tone: { now: hands } } })
        yield draw('begin', first.length ? 'The second place is empty. Whatever stands there will always be in order: heavy below, light on top.' : 'There is no crate, so the second place stays empty.')
        while (first.length) {
          const crate = first.pop()
          let sent = 0
          while (second.length && second.at(-1) < crate) {
            const light = second.at(-1)
            first.push(second.pop())
            yield draw(sent ? 'back' : ['take', 'back'], sent ? `The ${light} is lighter than ${crate} too. It goes back as well.` : `Take the ${crate}. The ${light} on top of the second stack is lighter and may not lie below it. So the ${light} goes back for a moment.`, [crate], {}, { pair: [first.length - 1] })
            sent++
          }
          const below = second.at(-1)
          second.push(crate)
          const why = below === undefined ? (sent ? `Nothing is left there. The ${crate} goes to the bottom.` : `Take the ${crate}. The second place is empty, so it can go there.`) : `${sent ? `The ${below} is ${below === crate ? 'just as heavy' : 'heavier'}.` : `Take the ${crate}. The ${below} on top is ${below === crate ? 'just as heavy' : 'heavier'}.`} So the ${crate} may lie on it.`
          yield draw(sent ? 'put' : ['take', 'put'], why, [], { good: [second.length - 1] })
        }
        yield draw('end', second.length ? `The first place is empty and the second stack is in order: ${second.length > 8 ? `${second.slice(0, 6).join(', ')} and so on` : listed(second)}.` : 'The finished stack is empty.', [], { good: second.map((_, i) => i) })
        return second
      },
      code: {
        python: `
def sort_stack(crates):
    first, second = list(crates), []           #@ begin
    while first:
        crate = first.pop()                    #@ take
        while second and second[-1] < crate:   #@ back
            first.append(second.pop())         #@ back
        second.append(crate)                   #@ put
    return second                              #@ end
`,
        js: `
function sortStack(crates) {
  const first = [...crates], second = [];      //@ begin
  while (first.length > 0) {
    const crate = first.pop();                 //@ take
    while (second.length > 0 && second.at(-1) < crate) {   //@ back
      first.push(second.pop());                //@ back
    }
    second.push(crate);                        //@ put
  }
  return second;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortStack(int[] crates) {
    Deque<Integer> first = new ArrayDeque<>(), second = new ArrayDeque<>();   //@ begin
    for (int crate : crates) first.push(crate);
    while (!first.isEmpty()) {
      int crate = first.pop();                 //@ take
      while (!second.isEmpty() && second.peek() < crate) {   //@ back
        first.push(second.pop());              //@ back
      }
      second.push(crate);                      //@ put
    }
    int[] result = new int[crates.length];
    for (int i = crates.length - 1; i >= 0; i--) result[i] = second.pop();
    return result;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortStack(vector<int> crates) {
  vector<int> first = crates, second;          //@ begin
  while (!first.empty()) {
    int crate = first.back();                  //@ take
    first.pop_back();
    while (!second.empty() && second.back() < crate) {   //@ back
      first.push_back(second.back());          //@ back
      second.pop_back();
    }
    second.push_back(crate);                   //@ put
  }
  return second;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the lightest crate at the bottom',
      js: `
function sortStack(crates) {
  return [...crates].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Sends only one crate back, not all that are lighter',
      js: `
function sortStack(crates) {
  const first = [...crates], second = [];
  while (first.length > 0) {
    const crate = first.pop();
    if (second.length > 0 && second.at(-1) < crate) first.push(second.pop());
    second.push(crate);
  }
  return second;
}
`,
    },
    {
      name: 'Compares the weights as words',
      js: `
function sortStack(crates) {
  return [...crates].sort().reverse();
}
`,
    },
    {
      name: 'Turns the stack over once and stops',
      js: `
function sortStack(crates) {
  const first = [...crates], second = [];
  while (first.length > 0) second.push(first.pop());
  return second;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sending back one crate only', text: 'Below a light crate there can be another one that is too light as well. Use `while`, not `if`: look again after each crate that goes back.', wrong: 'Sends only one crate back, not all that are lighter', shows: { crates: [3, 1, 2] } },
    { title: 'Mixing up top and bottom', text: 'The last number of the list is the crate on top. Whoever turns the comparison round ends with the lightest one at the bottom.', wrong: 'Puts the lightest crate at the bottom', shows: { crates: [2, 1] } },
    { title: 'Sorting numbers as words', text: '`sort()` without a rule compares letters in JavaScript. Then 9 counts as more than 10, because the letter 9 comes after the letter 1. With the heaviest first, the 9 lands at the bottom.', wrong: 'Compares the weights as words', shows: { crates: [10, 9] } },
    { title: 'Being content with one move over', text: 'Moving all crates over once turns the stack upside down. That is a finished stack only if the crates stood exactly the wrong way round.', wrong: 'Turns the stack over once and stops', shows: { crates: [1, 3, 2] } },
  ],
  questions: [
    { q: 'Which stack takes the most moves?', a: 'The one that is in order already. There the lightest crate is on top and goes over first, and each one after it is heavier and has to go below all others. The easiest is the stack that stands exactly the wrong way round: every crate goes over once, and that is all.' },
    { q: 'Why does no crate go back again and again without end?', a: 'What goes back was in order, and it comes over again right after the heavier crate, heaviest first. None of these sends another one back. So after each crate of the old stack the second stack has grown by exactly one.' },
    { q: 'Can it be done without a second stack?', a: 'With recursion it looks like that. Take the top off, sort the rest by a call to itself, and put the crate into its place. But the crates that are held by the open calls lie on a stack as well, the one of the program.' },
    { q: 'Is there a faster way with two stacks?', a: 'Not much. Think of both stacks as one long row with your hands at the gap between them. A crate changes its order with another one only when you hold it and the other is carried past. So each move mends at most two wrong pairs. Which pairs are wrong depends on the place you finish in, but in some stacks there are about n²/4 of them for either place.' },
  ],
  related: ['three-simple-ways-to-sort', 'queue-from-two-stacks', 'can-this-be-the-order-of-leaving'],
}
