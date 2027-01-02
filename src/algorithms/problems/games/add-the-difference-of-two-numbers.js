// Different numbers from 1 on
const some = (r, n, most) => { const all = new Set(); while (all.size < n) all.add(r.int(1, most)); return [...all] }
const top = (numbers) => numbers.reduce((a, b) => (a > b ? a : b), 0)
const divisor = (a, b) => (b ? divisor(b, a % b) : a)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const moves = (n) => (n === 1 ? '1 move' : `${n} moves`)
const upBy = (step, largest) => Array.from({ length: largest / step }, (_, i) => (i + 1) * step)

export default {
  rank: 23017,
  title: 'Add the difference of two numbers',
  also: ['game of differences', 'numbers on a blackboard', 'write the absolute difference', 'game with a fixed number of moves'],
  level: 'medium',
  sections: ['numbers'],
  parts: { games: 'first-moves', numbers: 'divisors-and-gcd' },
  tags: ['game theory', 'maths'],
  topics: [],
  about: 'Two children take turns writing the difference of two numbers on a blackboard, never one that is there already. Who gets stuck first?',

  task: [
    'A few different numbers stand on a blackboard. Two children take turns. In a turn a child picks two of the numbers that stand there and writes their difference beside them, the larger one minus the smaller one. A number that is on the board already may not be written again, and nothing is ever wiped away.',
    'Whoever has to move and cannot write a new number loses. You get the `numbers` at the start, and both children play as well as they can. Return true if the child who begins wins, otherwise false.',
  ],
  call: {
    name: 'firstWins',
    takes: { numbers: { type: 'int[]', label: 'Numbers on the board', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 } },
    gives: 'bool',
    valid: ({ numbers }) => (new Set(numbers).size === numbers.length ? undefined : 'Every number may stand on the board only once.'),
  },
  examples: [
    { in: { numbers: [4, 10] }, out: true, why: 'The first child has to write 6. Then the second writes 6 − 4 = 2, and with that the first can write 10 − 2 = 8. Now every difference is there, and the second child is stuck.' },
    { in: { numbers: [6, 9, 15] }, out: false, why: 'Only 3 and 12 can ever be added. The first child writes one of them, sooner or later the second child writes the other, and the first one is stuck.' },
    { in: { numbers: [7] }, out: false, why: 'There are no two numbers to pick, so the first child cannot even begin.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'Even at the start there can be 5 billion pairs, too many to look at each difference.' },
    { is: 'Different numbers from 1 to 1,000,000,000', so: 'In the end a billion numbers can stand on the board, so nobody can play the game through.' },
  ],
  hints: [
    'Play sample 1 twice and choose other pairs the second time. What is the same at the end?',
    'The numbers 6, 9 and 15 are all divisible by 3. Can a number that is not divisible by 3 ever get onto that board?',
    'Find out which numbers stand there when nobody can move any more. How many of them are new?',
  ],
  asks: {
    views: { board: { type: 'row', label: 'on the blackboard', index: false } },
    *steps({ numbers }) {
      const draw = (say, more = [], tone = {}) => ({ say, board: { cells: [...numbers, ...more], tone } })
      yield draw('Two numbers stand on the blackboard. Two children take turns.')
      yield draw('The first child can only pick 4 and 10. It writes the difference, 10 − 4 = 6.', [6], { pair: [0, 1], good: [2] })
      yield draw('10 − 6 = 4 is no move, because 4 stands there already.', [6], { bad: [0], pair: [1, 2] })
      yield draw('6 − 4 = 2 is new. The second child writes it.', [6, 2], { pair: [0, 2], good: [3] })
      yield draw('10 − 2 = 8 is new as well. That was the first child again.', [6, 2, 8], { pair: [1, 3], good: [4] })
      yield draw('Every other difference is there already. The second child cannot move and loses. Return true.', [6, 2, 8])
    },
  },
  hidden: [
    { name: 'The smallest board', in: { numbers: [1] }, breaks: 'Counting the numbers that stand there at the end. There is one, but nobody has written it.', catches: ['Forgets that some numbers stand there at the start'] },
    { name: 'Nothing left to write', in: { numbers: [4, 12, 8] }, breaks: 'The same with three numbers: each difference is there from the beginning, so the first child is stuck at once.', catches: ['Forgets that some numbers stand there at the start', 'Thinks that every smaller number appears'] },
    { name: 'The smallest number is no step', in: { numbers: [15, 6] }, breaks: 'Walking in steps of the smallest number. From 15 and 6 one gets down to 3: 15 − 6 = 9, and 9 − 6 = 3.', catches: ['Takes the smallest number as the step'] },
    { name: 'New numbers make new numbers', in: { numbers: [8, 1] }, breaks: 'Counting only the differences of the numbers from the start. Here 7 is one, but 7 brings 6, and 6 brings 5.', catches: ['Counts only the differences of the start'] },
    { name: 'Everything is divisible by 6', in: { numbers: [12, 18] }, breaks: 'Believing that all numbers below the largest one appear in the end. On this board nothing but multiples of 6 can.', catches: ['Thinks that every smaller number appears'] },
    { name: 'The third number changes the step', in: { numbers: [6, 18, 9] }, breaks: 'Taking the common divisor of the first two numbers only. 6 and 18 share the 6, but together with 9 only the 3 is left.' },
    { name: 'A board of medium size', size: 1500, make: (r, n) => ({ numbers: [n, n - 1, ...some(r, n >> 2, n - 2)] }), breaks: 'Counting what stands there at the end, this time with several hundred numbers that nobody had to write.', catches: ['Forgets that some numbers stand there at the start'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const list = some(r, n - 1, 999999998); return { numbers: [...list.filter((x) => x !== 500 && x !== 501), 500, 501].slice(-n) } }, want: ({ numbers }) => (top(numbers) - numbers.length) % 2 === 1, breaks: 'Writing the differences down one by one. Nearly a billion of them would have to go onto the board.', catches: ['write-them-all'] },
    { name: 'Largest size, without a gap', size: 100000, make: (r, n) => ({ numbers: r.shuffle(Array.from({ length: n }, (_, i) => 2 * i + 2)) }), want: () => false, breaks: 'Looking at all 5 billion pairs, only to find that no difference is new.', catches: ['write-them-all'] },
    { name: 'Two numbers far apart', size: 1000000000, make: (r, n) => ({ numbers: [n, 7] }), want: ({ numbers: [a] }) => (a - 2) % 2 === 1, breaks: 'A list with room for each number that will be written. Here it would need a billion places.', catches: ['write-them-all'] },
    { name: 'A long way to the divisor', size: 701408733, make: (r, n) => ({ numbers: n === 701408733 ? [433494437, n] : [n, n - 1] }), want: () => true, breaks: 'Taking the difference of the two numbers for their common divisor. Here only 1 divides both.', catches: ['write-them-all'] },
  ],
  random: (r, n = r.int(1, 6)) => { const step = r.pick([1, 1, 2, 3, 5]); return { numbers: some(r, n, n > 6 ? Math.floor(1e9 / step) : 9).map((x) => x * step) } },
  worst: (n) => ({ numbers: Array.from({ length: n }, (_, i) => i + 1) }),

  approaches: [
    {
      id: 'write-them-all',
      name: 'Write every difference until none is new',
      time: 'O(m²)', space: 'O(m)', growth: false,
      cost: 'With m numbers at the end, every pair of them is looked at once. For m = 5,000 that is 12 million pairs, for a billion nobody can wait.',
      idea: [
        'Play one game and count its moves. Go through the numbers on the board one after the other, and form the difference with each number that stood there before it. What is new goes to the end of the list, so its own turn comes later.',
        'When the list is through, no pair is left that gives a new number. If an odd number of numbers was written, the first child wrote the last one.',
      ],
      right: 'Nothing ever leaves the board. So a difference that can be written now can still be written later, until somebody does it. The game therefore ends only when all of them are there, in whatever order the children write. Every game has the same number of moves, and one game shows who wins.',
      use: 'For small numbers, and to find out by playing that the order has no influence.',
      views: { board: { type: 'row', label: 'on the blackboard', index: false }, line: { type: 'line', label: 'the same numbers on a line' } },
      *steps({ numbers }) {
        const board = [...numbers], to = top(numbers)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, board: { cells: [...board], tone }, line: { from: 0, to, points: [...board], tone: Object.fromEntries(Object.entries(tone).map(([k, ids]) => [k, ids.map((i) => board[i])])) } })
        yield draw('begin', `${board.length === 1 ? `Only ${board[0]} stands` : `${spoken(board)} stand`} on the board. Take the numbers one after the other and compare each with those before it.`, { written: 0 })
        for (let i = 1; i < board.length; i++) {
          const old = []
          for (let j = 0; j < i; j++) {
            const gap = Math.abs(board[i] - board[j])
            if (board.includes(gap)) { old.push(gap); continue }
            board.push(gap)
            yield draw(['look', 'write'], `${Math.max(board[i], board[j])} − ${Math.min(board[i], board[j])} = ${gap} is new. The ${(board.length - numbers.length) % 2 ? 'first' : 'second'} child writes it.`, { written: board.length - numbers.length }, { pair: [i, j], good: [board.length - 1] })
          }
          if (old.length === i) yield draw('look', `${board[i]} with ${i === 1 ? `${board[0]}` : `the ${i} numbers before it`}: ${i === 1 ? `the difference ${old[0]} stands` : `each difference stands`} there already.`, { written: board.length - numbers.length }, { now: [i] })
        }
        const written = board.length - numbers.length
        yield draw('end', `No pair gives anything new. ${written === 1 ? '1 number was' : `${written} numbers were`} written, so the ${written % 2 ? 'second' : 'first'} child is stuck. Return ${written % 2 === 1}.`, { written })
        return written % 2 === 1
      },
      code: {
        python: `
def first_wins(numbers):
    board = list(numbers)                       #@ begin
    there = set(board)                          #@ begin
    i = 1
    while i < len(board):
        for j in range(i):
            gap = abs(board[i] - board[j])      #@ look
            if gap not in there:                #@ look
                there.add(gap)                  #@ write
                board.append(gap)               #@ write
        i += 1
    written = len(board) - len(numbers)         #@ end
    return written % 2 == 1                     #@ end
`,
        js: `
function firstWins(numbers) {
  const board = [...numbers];                       //@ begin
  const there = new Set(board);                     //@ begin
  for (let i = 1; i < board.length; i++) {
    for (let j = 0; j < i; j++) {
      const gap = Math.abs(board[i] - board[j]);    //@ look
      if (!there.has(gap)) {                        //@ look
        there.add(gap);                             //@ write
        board.push(gap);                            //@ write
      }
    }
  }
  const written = board.length - numbers.length;    //@ end
  return written % 2 === 1;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean firstWins(int[] numbers) {
    List<Integer> board = new ArrayList<>();                 //@ begin
    for (int x : numbers) board.add(x);                      //@ begin
    Set<Integer> there = new HashSet<>(board);               //@ begin
    for (int i = 1; i < board.size(); i++) {
      for (int j = 0; j < i; j++) {
        int gap = Math.abs(board.get(i) - board.get(j));     //@ look
        if (there.add(gap)) {                                //@ look
          board.add(gap);                                    //@ write
        }
      }
    }
    int written = board.size() - numbers.length;             //@ end
    return written % 2 == 1;                                 //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <unordered_set>
#include <vector>
using namespace std;

bool firstWins(const vector<int>& numbers) {
  vector<int> board = numbers;                               //@ begin
  unordered_set<int> there(board.begin(), board.end());      //@ begin
  for (size_t i = 1; i < board.size(); i++) {
    for (size_t j = 0; j < i; j++) {
      int gap = abs(board[i] - board[j]);                    //@ look
      if (!there.count(gap)) {                               //@ look
        there.insert(gap);                                   //@ write
        board.push_back(gap);                                //@ write
      }
    }
  }
  int written = board.size() - numbers.size();               //@ end
  return written % 2 == 1;                                   //@ end
}
`,
      },
    },
    {
      id: 'count-the-multiples',
      name: 'Count what the board holds at the end',
      time: 'O(n + log V)', space: 'O(1)',
      cost: 'One walk over the n numbers. The divisions for the common divisor add up to about n + 44 even for numbers up to V, a billion.',
      idea: [
        'If a number divides two others, it divides their difference too. So take `step`, the greatest common divisor of all numbers at the start: whatever gets written is a multiple of it, and never larger than the largest number.',
        'In the end every one of these multiples stands there: `step`, twice `step`, three times `step` and so on up to the largest number. That makes largest / step numbers.',
        'The children write all of them except those that stood there at the start. If that is an odd number of moves, the first child makes the last one.',
      ],
      right: [
        'Nothing but multiples of `step` can appear. To see that all of them do, look at a board on which nobody can move, and at its smallest number d. Take d away from any other number, again and again: each result stands there too, or it could still be written. So this walk only stops at d itself, and every number is a multiple of d.',
        'Then d divides all numbers of the start as well, and as a multiple of `step` it can only be `step`. Going down from the largest number in steps of d one meets every multiple.',
      ],
      use: 'When the order of the moves has no influence, do not search for good moves. Count what is there at the end.',
      views: { numbers: { type: 'row', label: 'numbers at the start', index: false }, line: { type: 'line', label: 'what can stand on the board' } },
      *steps({ numbers }) {
        const to = top(numbers), draw = (at, say, vars, points, tone, cells = {}) => ({ at, say, vars, numbers: { cells: numbers, tone: cells }, line: { from: 0, to, points, tone } })
        let step = 0, largest = 0
        yield draw('begin', 'Two things decide the game: the largest number, and the greatest number that divides all of them.', { step, largest }, numbers, {})
        for (const [i, x] of numbers.entries()) {
          const old = step
          largest = Math.max(largest, x)
          step = divisor(step, x)
          yield draw('look', i ? `${x} comes in. The greatest number that divides both ${old} and ${x} is ${step}.` : `The first number is ${x}. So far it is the largest, and the step is ${x} itself.`, { step, largest }, numbers, { now: [x] }, { now: [i], kept: numbers.slice(0, i).map((_, k) => k) })
        }
        const all = upBy(step, largest), fresh = all.filter((x) => !numbers.includes(x))
        yield draw('count', `Two multiples of ${step} always differ by a multiple of ${step}. In the end all of them up to ${largest} stand there, ${all.length === 1 ? '1 number' : `${all.length} numbers`}.`, { step, largest }, all, { pair: all })
        yield draw('count', `${numbers.length} of them ${numbers.length === 1 ? 'stands' : 'stand'} there from the start. ${fresh.length ? `The children write the other ${fresh.length === 1 ? 'one' : fresh.length}.` : 'Nothing is left to write.'}`, { step, largest, written: fresh.length }, all, { kept: numbers, good: fresh }, { kept: numbers.map((_, k) => k) })
        yield draw('end', `${moves(fresh.length)[0].toUpperCase()}${moves(fresh.length).slice(1)}, however they play. ${fresh.length % 2 ? 'The first child makes the last one and wins.' : 'After that it is the turn of the first child, who is stuck.'}`, { step, largest, written: fresh.length }, all, { kept: numbers, good: fresh })
        return fresh.length % 2 === 1
      },
      code: {
        python: `
def first_wins(numbers):
    step = largest = 0                          #@ begin
    for x in numbers:
        largest = max(largest, x)               #@ look
        while x:                                #@ look
            step, x = x, step % x               #@ look
    written = largest // step - len(numbers)    #@ count
    return written % 2 == 1                     #@ end
`,
        js: `
function firstWins(numbers) {
  let step = 0, largest = 0;                            //@ begin
  for (let x of numbers) {
    largest = Math.max(largest, x);                     //@ look
    while (x) [step, x] = [x, step % x];                //@ look
  }
  const written = largest / step - numbers.length;      //@ count
  return written % 2 === 1;                             //@ end
}
`,
        java: `
class Solution {
  static boolean firstWins(int[] numbers) {
    int step = 0, largest = 0;                          //@ begin
    for (int x : numbers) {
      largest = Math.max(largest, x);                   //@ look
      while (x > 0) {                                   //@ look
        int rest = step % x;                            //@ look
        step = x;                                       //@ look
        x = rest;                                       //@ look
      }
    }
    int written = largest / step - numbers.length;      //@ count
    return written % 2 == 1;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool firstWins(const vector<int>& numbers) {
  int step = 0, largest = 0;                            //@ begin
  for (int x : numbers) {
    largest = max(largest, x);                          //@ look
    while (x > 0) {                                     //@ look
      int rest = step % x;                              //@ look
      step = x;                                         //@ look
      x = rest;                                         //@ look
    }
  }
  int written = largest / step - (int)numbers.size();   //@ count
  return written % 2 == 1;                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the smallest number as the step',
      js: `
function firstWins(numbers) {
  const ordered = [...numbers].sort((a, b) => a - b);
  const all = Math.floor(ordered[ordered.length - 1] / ordered[0]);
  return Math.abs(all - numbers.length) % 2 === 1;
}
`,
    },
    {
      name: 'Thinks that every smaller number appears',
      js: `
function firstWins(numbers) {
  let largest = 0;
  for (const x of numbers) largest = Math.max(largest, x);
  return (largest - numbers.length) % 2 === 1;
}
`,
    },
    {
      name: 'Forgets that some numbers stand there at the start',
      js: `
function firstWins(numbers) {
  let step = 0, largest = 0;
  for (let x of numbers) {
    largest = Math.max(largest, x);
    while (x) [step, x] = [x, step % x];
  }
  return (largest / step) % 2 === 1;
}
`,
    },
    {
      name: 'Counts only the differences of the start',
      js: `
function firstWins(numbers) {
  const there = new Set(numbers);
  for (let i = 0; i < numbers.length; i++) {
    for (let j = 0; j < i; j++) there.add(Math.abs(numbers[i] - numbers[j]));
  }
  return (there.size - numbers.length) % 2 === 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a good move', text: 'It sounds as if one had to think ahead which pair to pick. But no choice takes anything away from the other child: what can be written stays possible. The number of moves is fixed before the game begins.' },
    { title: 'Walking in steps of the smallest number', text: 'From 15 and 6 the children get to 9 and then to 3, so the smallest number of the start does not stay the smallest. The way down only ends at the greatest common divisor of all numbers.', wrong: 'Takes the smallest number as the step', shows: { numbers: [15, 6] } },
    { title: 'Counting numbers instead of moves', text: 'At the end largest / step numbers stand there. The ones from the start were nobody’s move, so take them off before you look at odd or even.', wrong: 'Forgets that some numbers stand there at the start', shows: { numbers: [4, 12, 8] } },
    { title: 'Filling the board with all numbers', text: 'If all numbers of the start are even, an odd one can never appear. So not every number up to the largest gets its turn.', wrong: 'Thinks that every smaller number appears', shows: { numbers: [12, 18] } },
  ],
  questions: [
    { q: 'Why does it not matter how the children play?', a: 'Because a move never spoils another one. Both numbers of a pair stay on the board, so their difference waits there until somebody writes it. All games from the same start end with the same numbers, and so they have the same length.' },
    { q: 'How do I get the greatest common divisor of many numbers?', a: 'Keep the divisor of the numbers so far, and combine it with the next one: divide with remainder again and again until nothing is left over. Starting with 0 works, because every number divides 0.' },
    { q: 'What has this game to do with Euclid?', a: 'Euclid found the common divisor by taking the smaller number away from the larger one, over and over. The children do the same on the board, only in a wild order, and they cannot stop before the divisor stands there.' },
    { q: 'And if the one who gets stuck wins?', a: 'Then turn the answer round. The number of moves stays the same, only the meaning of the last one changes.' },
  ],
  related: ['break-the-bar-of-chocolate', 'subtract-the-smaller-from-the-larger', 'greatest-common-divisor', 'take-one-to-k-stones'],
}
