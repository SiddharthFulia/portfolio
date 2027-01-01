const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 10003,
  title: 'Take away the next value that is not larger',
  also: ['final prices with a discount', 'next smaller or equal element', 'first lower price to the right'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['stack', 'monotonic stack'],
  topics: ['stacks', 'arrays'],
  about: 'Each board in a row is sawn down to the next one that is not longer. Find out how much falls off each of them.',

  task: [
    'Boards lean against a wall, side by side in one row. For each board a joiner looks along the row to the right, to the first one that is just as long or shorter. That one is the measure: the board will be sawn down to this length. He marks all boards before he begins to saw, so only the lengths at the beginning count.',
    'You get the lengths of the `boards` in the order of the row. Return a list that says for each one how much falls off. A board without a measure is not needed. All of it goes to the firewood, so its whole length counts.',
  ],
  call: {
    name: 'offcuts',
    takes: { boards: { type: 'int[]', label: 'Lengths of the boards', min: 1, max: 1000000000, least: 1, upTo: 2000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { boards: [9, 5, 7, 7, 3, 4] }, out: [4, 2, 0, 4, 3, 4], why: 'The 9 is sawn down to 5 and the 5 to 3. The first 7 meets another 7, so nothing falls off. The second 7 loses 4. Behind the 3 and behind the 4 no board is short enough.' },
    { in: { boards: [4, 7, 9] }, out: [4, 7, 9], why: 'Every board further right is longer, so none of the three has a measure.' },
    { in: { boards: [5, 5, 5] }, out: [0, 0, 5], why: 'A board of the same length is a measure as well. Only the last one has nothing behind it.' },
  ],
  limits: [
    { is: '1 to 2,000 boards', so: 'Looking along the whole row for each board is at most 2 million looks. That is fast enough here. A stack needs about 4,000 moves.' },
    { is: 'Each length between 1 and 1,000,000,000', so: 'What falls off is never below 0, because a measure is never longer than the board.' },
  ],
  hints: [
    'Take one board and walk to the right with your finger. At which length do you stop, and what if you never do?',
    'That already solves it. Now think of a quicker way: a short board can be the measure for several boards on its left at once. For which ones?',
    'Keep the boards that have not found their measure yet. A new board settles all of them that are not shorter. In which order do these lie, when you always add at the same end?',
  ],
  asks: {
    views: { boards: { type: 'row', bars: true, label: 'boards' }, offcut: { type: 'row', label: 'what falls off', index: false } },
    *steps({ boards }) {
      const all = [4, 2, 0, 4, 3, 4], draw = (say, tone = {}, upTo = 0, good = []) => ({ say, boards: { cells: boards, tone }, offcut: { cells: boards.map((_, i) => (i < upTo ? all[i] : null)), tone: { good } } })
      yield draw('Six boards with their lengths. For each one the joiner looks to the right.')
      yield draw('For the 9 he stops at once, because 5 is not longer. So 9 − 5 = 4 falls off.', { now: [0], good: [1] }, 1, [0])
      yield draw('For the 5 he passes both 7, they are longer. The 3 is the first that fits: 5 − 3 = 2.', { now: [1], bad: [2, 3], good: [4] }, 2, [1])
      yield draw('The first 7 stops at the other 7, for the same length counts too. The 3 is shorter, but it comes later.', { now: [2], good: [3], gone: [4] }, 3, [2])
      yield draw('Behind the last 4 nothing follows. It has no measure, so all 4 count.', { now: [5] }, 6, [5])
      yield draw('The answer has one entry for each board.', {}, 6, range(0, 6))
    },
  },
  hidden: [
    { name: 'One board', in: { boards: [7] }, breaks: 'Code that always looks at a neighbour. There is none, so the whole 7 counts.' },
    { name: 'Two of the same length', in: { boards: [4, 4] }, breaks: 'Waiting for a board that is really shorter. The same length is a measure too, so nothing falls off the first one.', catches: ['Waits for a board that is really shorter'] },
    { name: 'Longer and longer', in: { boards: [1, 2, 4, 6, 8] }, breaks: 'Putting 0 or −1 where no measure is found. Here the whole length counts for every board.' },
    { name: 'Shorter and shorter', in: { boards: [9, 7, 4, 2] }, breaks: 'Measuring with a piece that is sawn already. For the 9 the full 7 counts, and not the 3 that falls off it.', catches: ['Measures with what has fallen off', 'Takes the shortest board behind'] },
    { name: 'The measure is far away', in: { boards: [6, 8, 9, 7, 5] }, breaks: 'Comparing each board only with its neighbour. The 6 has to pass three longer ones.', catches: ['Only looks at the direct neighbour'] },
    { name: 'One measure for all', in: { boards: [3, 5, 8, 9, 2] }, breaks: 'Settling only one waiting board when a short one comes. The 2 is the measure for all four.', catches: ['Only looks at the direct neighbour'] },
    { name: 'A shorter one behind the first', in: { boards: [9, 6, 1] }, breaks: 'Looking for the shortest board instead of the first one that fits. The 9 is sawn down to the 6 beside it, not to the 1 at the end.', catches: ['Takes the shortest board behind'] },
    { name: 'The same length further on', in: { boards: [6, 7, 6, 1] }, breaks: 'Passing a board of the same length because it is not shorter. The first 6 meets the other 6 long before the 1.', catches: ['Waits for a board that is really shorter'] },
    { name: 'Smallest and largest length', in: { boards: [1000000000, 1, 1000000000, 1000000000] }, breaks: 'A start value for “nothing found” that is a real length, such as a billion or 1.' },
    { name: 'Largest size, longer and longer', size: 2000, make: 'worst', breaks: 'Copying the rest of the row for each look. There are 2 million looks here, and such extra work for each one makes billions of steps.' },
    { name: 'Largest size, shorter and shorter', size: 2000, make: (r, n) => ({ boards: range(0, n).map((i) => 500000 * (n - i)) }), want: ({ boards }) => boards.map(() => 500000), breaks: 'Taking the shortest board as the measure, or one that is sawn already. Each step down is 500,000, so just that falls off everywhere.', catches: ['Takes the shortest board behind', 'Measures with what has fallen off'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Anything that is right only for neighbours. For some boards the joiner has to look past hundreds of others.', catches: ['Only looks at the direct neighbour', 'Takes the shortest board behind'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ boards: r.ints(n, 1, n > 8 ? 1000000000 : r.pick([3, 9])) }),
  worst: (n) => ({ boards: range(0, n).map((i) => i + 1) }),

  approaches: [
    {
      id: 'look-to-the-right',
      name: 'Look to the right from each board',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each board you may have to look at all others behind it. For 2,000 boards that get longer and longer that makes 2000 · 1999 / 2, about 2 million looks. The answer is not counted as space.',
      idea: [
        'Do what the joiner does. From each board walk to the right until one is not longer, and take its length off.',
        'If the row ends first, nothing is taken off and the whole length stays in the answer.',
      ],
      right: 'The walk passes only boards that are longer, so none of them could be the measure. It stops at the first one that is not, and that is the one the task names.',
      use: 'For rows of a few thousand boards, as here.',
      views: { boards: { type: 'row', bars: true, label: 'boards' }, offcut: { type: 'row', label: 'offcut', index: false } },
      *steps({ boards }) {
        const n = boards.length, offcut = [...boards], done = () => offcut.map((x, k) => (k <= last ? x : null))
        let last = -1
        yield { at: 'begin', say: 'At first the whole length counts for every board. Now look for the measures.', vars: {}, boards: { cells: boards }, offcut: { cells: done() } }
        for (let i = 0; i < n; i++) {
          let j = i + 1
          while (j < n && boards[j] > boards[i]) j++
          const passed = range(i + 1, j), found = j < n
          last = i
          if (found) offcut[i] -= boards[j]
          yield { at: ['look', ...(passed.length ? ['pass'] : []), ...(found ? ['found'] : [])], say: found ? `The ${boards[i]}${passed.length ? ` passes ${passed.length === 1 ? `the longer ${boards[i + 1]}` : `${passed.length} longer boards`} and` : ''} stops at the ${boards[j]}. ${offcut[i] ? `So ${boards[i]} − ${boards[j]} = ${offcut[i]} falls off.` : 'They are equally long, so nothing falls off.'}` : passed.length ? `Behind the ${boards[i]} all boards are longer. It has no measure, so the whole length counts.` : `Nothing stands behind the ${boards[i]}. It has no measure, so the whole length counts.`, vars: { i, j }, boards: { cells: boards, at: { i, j }, tone: { now: [i], gone: passed, good: found ? [j] : [] } }, offcut: { cells: done(), tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'Each board has looked on its own, and many have passed the same ones.', vars: {}, boards: { cells: boards }, offcut: { cells: offcut } }
        return offcut
      },
      code: {
        python: `
def offcuts(boards):
    n, offcut = len(boards), list(boards)          #@ begin
    for i in range(n):
        j = i + 1                                  #@ look
        while j < n and boards[j] > boards[i]:     #@ look
            j += 1                                 #@ pass
        if j < n:
            offcut[i] -= boards[j]                 #@ found
    return offcut                                  #@ end
`,
        js: `
function offcuts(boards) {
  const n = boards.length, offcut = [...boards];   //@ begin
  for (let i = 0; i < n; i++) {
    let j = i + 1;                                 //@ look
    while (j < n && boards[j] > boards[i]) j++;    //@ look pass
    if (j < n) offcut[i] -= boards[j];             //@ found
  }
  return offcut;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] offcuts(int[] boards) {
    int n = boards.length;
    int[] offcut = boards.clone();                 //@ begin
    for (int i = 0; i < n; i++) {
      int j = i + 1;                               //@ look
      while (j < n && boards[j] > boards[i]) j++;  //@ look pass
      if (j < n) offcut[i] -= boards[j];           //@ found
    }
    return offcut;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> offcuts(const vector<int>& boards) {
  int n = boards.size();
  vector<int> offcut = boards;                     //@ begin
  for (int i = 0; i < n; i++) {
    int j = i + 1;                                 //@ look
    while (j < n && boards[j] > boards[i]) j++;    //@ look pass
    if (j < n) offcut[i] -= boards[j];             //@ found
  }
  return offcut;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-of-unsettled',
      name: 'Let the unsettled boards wait on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each board goes on the stack once and leaves it at most once. For 2,000 boards that is at most 4,000 moves instead of 2 million looks.',
      idea: [
        'Turn the question round. Do not ask for each board where its measure is. Ask at each new board: whose measure is this one?',
        'The boards without a measure so far wait on a stack. Every one of them that is not shorter than the new board has found what it was looking for. Take these off and subtract the new length from theirs. Then the new board waits itself.',
        'Boards that still wait at the end have no measure, so their whole length counts.',
      ],
      right: 'When a board is put on the stack, everything that was just as long or longer has been taken off before. So the lengths on the stack rise from bottom to top, and the longest lies on top. If the top is shorter than the new board, all others are shorter too, and looking at the top is enough. A board leaves at the first one that is not longer, because it was held against every board since it came, by itself or through a longer one above it.',
      use: 'For long rows, or when the boards come in one after the other. The same pattern finds the next larger number, the next warmer day and much more.',
      views: { boards: { type: 'row', bars: true, label: 'boards, blue ones still wait' }, waiting: { type: 'stack', label: 'boards that wait for a measure' }, offcut: { type: 'row', label: 'offcut', index: false } },
      *steps({ boards }) {
        const n = boards.length, offcut = [...boards], waiting = [], settled = new Set()
        const view = (i, tone, top, good) => ({ boards: { cells: boards, at: i < n ? { i } : {}, tone: { pair: [...waiting], ...tone } }, waiting: { cells: waiting.map((k) => boards[k]), tone: top && waiting.length ? { [top]: [waiting.length - 1] } : {} }, offcut: { cells: offcut.map((x, k) => (settled.has(k) ? x : null)), tone: good ? { good } : {} } })
        yield { at: 'begin', say: 'No board waits yet. Each one will wait until one comes that is not longer.', vars: {}, ...view(n) }
        for (let i = 0; i < n; i++) {
          while (waiting.length && boards[waiting.at(-1)] >= boards[i]) {
            const k = waiting.pop()
            offcut[k] -= boards[i]
            settled.add(k)
            yield { at: 'settle', say: `The ${boards[k]} on top was waiting for this: ${boards[i]} is ${boards[i] === boards[k] ? 'just as long, so nothing falls off' : `shorter, and ${boards[k]} − ${boards[i]} = ${offcut[k]} falls off`}. It leaves the stack.`, vars: { i }, ...view(i, { now: [i], good: [k] }, undefined, [k]) }
          }
          const under = waiting.length ? boards[waiting.at(-1)] : null
          waiting.push(i)
          yield { at: 'wait', say: !i ? `The ${boards[i]} is the first. It goes on the stack and waits.` : under === null ? `No board is left on the stack. The ${boards[i]} waits for its own measure.` : `The ${under} on the stack is shorter, so ${boards[i]} is no measure for it, nor for any board below. The ${boards[i]} waits on top.`, vars: { i }, ...view(i, { now: [i] }, 'now') }
        }
        const rest = waiting.map((k) => boards[k])
        waiting.forEach((k) => settled.add(k))
        yield { at: 'end', say: `The row is over. ${rest.length === 1 ? `The ${rest[0]} still waits, so its` : `${rest.slice(0, 8).join(', ')} still wait, so their`} whole length counts.`, vars: {}, ...view(n, {}, undefined, [...waiting]) }
        return offcut
      },
      code: {
        python: `
def offcuts(boards):
    offcut, waiting = list(boards), []                     #@ begin
    for i, length in enumerate(boards):
        while waiting and boards[waiting[-1]] >= length:   #@ settle
            offcut[waiting.pop()] -= length                #@ settle
        waiting.append(i)                                  #@ wait
    return offcut                                          #@ end
`,
        js: `
function offcuts(boards) {
  const offcut = [...boards], waiting = [];                //@ begin
  for (let i = 0; i < boards.length; i++) {
    while (waiting.length && boards[waiting.at(-1)] >= boards[i]) {   //@ settle
      offcut[waiting.pop()] -= boards[i];                  //@ settle
    }
    waiting.push(i);                                       //@ wait
  }
  return offcut;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] offcuts(int[] boards) {
    int[] offcut = boards.clone();                         //@ begin
    Deque<Integer> waiting = new ArrayDeque<>();           //@ begin
    for (int i = 0; i < boards.length; i++) {
      while (!waiting.isEmpty() && boards[waiting.peek()] >= boards[i]) {   //@ settle
        offcut[waiting.pop()] -= boards[i];                //@ settle
      }
      waiting.push(i);                                     //@ wait
    }
    return offcut;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> offcuts(const vector<int>& boards) {
  vector<int> offcut = boards, waiting;                    //@ begin
  for (int i = 0; i < (int)boards.size(); i++) {
    while (!waiting.empty() && boards[waiting.back()] >= boards[i]) {   //@ settle
      offcut[waiting.back()] -= boards[i];                 //@ settle
      waiting.pop_back();                                  //@ settle
    }
    waiting.push_back(i);                                  //@ wait
  }
  return offcut;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only looks at the direct neighbour',
      js: `
function offcuts(boards) {
  return boards.map((x, i) => (boards[i + 1] <= x ? x - boards[i + 1] : x));
}
`,
    },
    {
      name: 'Waits for a board that is really shorter',
      js: `
function offcuts(boards) {
  const offcut = [...boards], waiting = [];
  boards.forEach((x, i) => {
    while (waiting.length && boards[waiting.at(-1)] > x) offcut[waiting.pop()] -= x;
    waiting.push(i);
  });
  return offcut;
}
`,
    },
    {
      name: 'Takes the shortest board behind',
      js: `
function offcuts(boards) {
  const offcut = [...boards];
  let shortest = Infinity;
  for (let i = boards.length - 1; i >= 0; i--) {
    if (shortest <= boards[i]) offcut[i] -= shortest;
    shortest = Math.min(shortest, boards[i]);
  }
  return offcut;
}
`,
    },
    {
      name: 'Measures with what has fallen off',
      js: `
function offcuts(boards) {
  const offcut = [...boards];
  for (let i = offcut.length - 2; i >= 0; i--) {
    let j = i + 1;
    while (j < offcut.length && offcut[j] > offcut[i]) j++;
    if (j < offcut.length) offcut[i] -= offcut[j];
  }
  return offcut;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing neighbours only', text: 'The measure is the first board that is short enough, and longer ones may stand in between. They have to be passed, not taken as the end of the search.', wrong: 'Only looks at the direct neighbour', shows: { boards: [4, 7, 3] } },
    { title: 'Writing > where >= belongs', text: 'A board of the same length is a measure too. With `>` the one on the stack goes on waiting, and it gets a later and shorter measure, or none.', wrong: 'Waits for a board that is really shorter', shows: { boards: [6, 6, 2] } },
    { title: 'Looking for the shortest board', text: 'Going from the right and remembering only the shortest length so far is quick, but it forgets where the boards stand. The nearest one that fits counts, not the shortest.', wrong: 'Takes the shortest board behind', shows: { boards: [7, 5, 1] } },
    { title: 'Writing into the list you still read', text: 'If you work from the right and write each offcut into the same list, later boards are compared with offcuts and not with lengths. Keep the old list and write into a second one.', wrong: 'Measures with what has fallen off', shows: { boards: [8, 6, 5] } },
  ],
  questions: [
    { q: 'Why does the stack hold places and not lengths?', a: 'Because the result has to be written at the right spot, and two boards can have the same length. From the place you get the length at once, but not the other way round.' },
    { q: 'Do equal lengths ever lie on the stack together?', a: 'No. A board of the same length settles the one that waits and takes its place. So the lengths on the stack always rise from bottom to top.' },
    { q: 'Is the loop inside a loop really O(n)?', a: 'Yes. Count how often a board is taken off: at most once each, since it was put on only once. All rounds of the inner loop together are never more than the number of boards.' },
    { q: 'How do I change it to find the next longer board?', a: 'Turn the comparison round and settle all waiting boards that are shorter than the new one. Then the lengths on the stack fall from bottom to top.' },
  ],
  related: ['next-larger-value-to-the-right', 'numbers-larger-than-all-to-the-right', 'next-larger-value-in-a-ring', 'largest-rectangle-under-a-skyline'],
}
