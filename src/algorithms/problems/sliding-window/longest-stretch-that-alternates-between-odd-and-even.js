const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kind = (x) => (x % 2 ? 'odd' : 'even')
const floorsOf = (n) => `${n} ${n === 1 ? 'floor' : 'floors'}`

export default {
  rank: 4005,
  title: 'Longest stretch of odd and even in turn',
  also: ['longest alternating even odd subarray', 'alternating parity run', 'longest odd even subarray'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'sliding-window': 'longest-window', arrays: 'first-steps' },
  tags: ['sliding window', 'two pointers', 'remainders'],
  topics: ['arrays'],
  about: 'Find the length of the longest run of neighbours in a list in which odd and even numbers take turns.',

  task: [
    'A tall house has two lifts. One stops only at the odd floors, the other only at the even ones, and the cellars have negative numbers. A delivery robot has a list of `floors` and visits them in this order.',
    'Find the longest stretch of neighbours in the list in which odd and even floors take turns, so that the robot needs the other lift for every next floor. Return how many floors it has. A single floor is a stretch of length 1. Floor 0 is even.',
  ],
  call: {
    name: 'longestTurns',
    takes: { floors: { type: 'int[]', label: 'Floors in order', min: -10000, max: 10000, least: 1, upTo: 200000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { floors: [3, 8, 5, 5, -2, 7, 4, -1, 6] }, out: 6, why: 'From the second 5 to the end, 5, -2, 7, 4, -1, 6, each floor is of the other kind than the one before. The two 5s side by side cut off what is in front.' },
    { in: { floors: [2, 4, 6] }, out: 1, why: 'All floors are even, so no two neighbours take turns. One floor alone counts as 1.' },
    { in: { floors: [1, 0, 9, 9, 4] }, out: 3, why: '1, 0, 9 has three floors. Behind the second 9 only the 4 fits, that makes two.' },
  ],
  limits: [
    { is: '1 to 200,000 floors', so: 'If all of them take turns, starting anew at every floor looks at 20 billion numbers.' },
    { is: 'Each floor from -10,000 to 10,000', so: 'In many languages -3 % 2 is -1 and not 1. Test for “not 0” instead of “equal to 1”.' },
  ],
  hints: [
    'Where does a stretch end? At the first two neighbours of the same kind. Can a longer stretch reach across that place?',
    'No stretch can hold both of these neighbours. So one counter is enough, and at such a place it begins again. With which number?',
  ],
  asks: {
    views: { floors: { type: 'row', label: 'floors in order' } },
    *steps({ floors }) {
      const draw = (say, tone = {}, stretch) => ({ say, floors: { cells: floors, tone, span: stretch ? { stretch } : {} } })
      yield draw('Nine floors in the order of the visits. Negative floors are cellars.')
      yield draw('These are the odd ones, and −1 is odd as well.', { pair: [0, 2, 3, 5, 7] })
      yield draw('3, 8, 5 take turns: odd, even, odd. That is a stretch of three.', { good: [0, 1, 2] }, [0, 2])
      yield draw('It ends there. The next 5 is odd too, so the robot stays in the same lift.', { bad: [2, 3] })
      yield draw('From there on all floors take turns up to the end. Six floors, so the answer is 6.', { good: [3, 4, 5, 6, 7, 8] }, [3, 8])
    },
  },
  hidden: [
    { name: 'A single floor', in: { floors: [7] }, breaks: 'Counting changes instead of floors. There is no change, but the stretch has one floor.', catches: ['Notes a stretch only when it breaks'] },
    { name: 'All odd', in: { floors: [5, 1, 9, 3] }, breaks: 'Going on from the floor in front of a break. Each floor here is a stretch of its own.', catches: ['Keeps the floor before the break'] },
    { name: 'Cellars', in: { floors: [-3, 2, -5, 4] }, breaks: 'Testing for odd with “the rest is 1”. For -3 the rest is -1 in many languages.', catches: ['Takes only a rest of 1 for odd'] },
    { name: 'Zero is a floor too', in: { floors: [0, 1, 0, -1, 0] }, breaks: 'Treating 0 as neither odd nor even, or as a sign that nothing is there.', catches: ['Takes only a rest of 1 for odd', 'Waits for an odd floor to begin'] },
    { name: 'The longest stretch begins even', in: { floors: [3, 3, 6, 1, 8, 8, 5] }, breaks: 'Asking how long it goes on, and losing what comes before the break: 3, 6, 1, 8 are four floors.', catches: ['Begins at 0 behind a break', 'Leaves out floors that do not fit'] },
    { name: 'An even start', in: { floors: [2, 7, 4, 4] }, breaks: 'Waiting for an odd floor before counting. 2, 7, 4 begins with an even one.', catches: ['Waits for an odd floor to begin'] },
    { name: 'Two pairs in the way', in: { floors: [1, 2, 2, 3, 3, 4] }, breaks: 'Skipping floors that do not fit. The robot has to keep the order, so 1, 2, 3, 4 is no stretch.', catches: ['Leaves out floors that do not fit'] },
    { name: 'Highest floor and deepest cellar', in: { floors: [10000, -9999, -10000, 9999, 9999] }, breaks: 'Looking at the sign as well. 10000 and -9999 take turns, and so do the next two.', catches: ['Takes only a rest of 1 for odd'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Small slips at the breaks. There are about 100,000 of them.', catches: ['Begins at 0 behind a break', 'Leaves out floors that do not fit'] },
    { name: 'Largest size, no break at all', size: 200000, make: 'worst', want: ({ floors }) => floors.length, breaks: 'Starting again at every floor, and noting a stretch only when it breaks. This one never does.', catches: ['from-every-floor', 'Notes a stretch only when it breaks'] },
    { name: 'Largest size, nothing but breaks', size: 200000, make: (r, n) => ({ floors: Array.from({ length: n }, () => 2 * r.int(-5000, 5000)) }), want: () => 1, breaks: 'Counting floors of the wrong kind together. All are even, so the longest stretch is 1.', catches: ['Keeps the floor before the break'] },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n > 10) return { floors: r.ints(n, -10000, 10000) }
    const floors = [r.int(-9, 9)]
    while (floors.length < n) floors.push(r.chance(0.7) ? 2 * r.int(-4, 3) + (floors.at(-1) % 2 ? 0 : 1) : r.int(-9, 9))
    return { floors }
  },
  worst: (n) => ({ floors: Array.from({ length: n }, (_, i) => (i % 2 ? -(i % 9973) - (i % 9973 % 2 ? 0 : 1) : (i % 5000) * 2)) }),

  approaches: [
    {
      id: 'from-every-floor',
      name: 'Start at every floor',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A start runs on until the first break. Without any break that is n floors, then n − 1, then n − 2, about n² / 2 in all.',
      idea: 'Take each floor as the beginning of a stretch. Go on to the right as long as the next floor is of the other kind, and write down how far you came.',
      right: 'For a given start, the stretch cannot go beyond the first two equal kinds, and up to there everything takes turns. So each start gets its longest stretch, and the longest of all starts is the answer.',
      use: 'To check the other ways, or for short lists.',
      views: { floors: { type: 'row', label: 'floors in order' } },
      *steps({ floors }) {
        const n = floors.length
        let best = 0
        yield { at: 'begin', say: `Try each of the ${floorsOf(n)} as the beginning.`, vars: { best }, floors: { cells: floors } }
        for (let start = 0; start < n; start++) {
          let end = start
          while (end + 1 < n && kind(floors[end]) !== kind(floors[end + 1])) end++
          const size = end - start + 1, better = size > best
          best = Math.max(best, size)
          yield { at: ['run', ...(size > 1 ? ['on'] : []), ...(better ? ['best'] : [])], say: `From ${floors[start]}: ${floorsOf(size)}${better ? ', a new best' : ''}. ${end + 1 < n ? `Then ${floors[end]} and ${floors[end + 1]} are both ${kind(floors[end])}.` : 'The list ends here.'}`, vars: { start, best }, floors: { cells: floors, span: { stretch: [start, end] }, tone: { good: range(start, end + 1), bad: end + 1 < n ? [end + 1] : [], gone: range(0, start) } } }
        }
        yield { at: 'end', say: `All starts are tried. The longest stretch has ${floorsOf(best)}.`, vars: { best }, floors: { cells: floors } }
        return best
      },
      code: {
        python: `
def longest_turns(floors):
    n, best = len(floors), 0                     #@ begin
    for start in range(n):
        end = start                              #@ run
        while end + 1 < n and (floors[end] - floors[end + 1]) % 2 != 0:  #@ run
            end += 1                             #@ on
        if end - start + 1 > best:
            best = end - start + 1               #@ best
    return best                                  #@ end
`,
        js: `
function longestTurns(floors) {
  const n = floors.length;                           //@ begin
  let best = 0;                                      //@ begin
  for (let start = 0; start < n; start++) {
    let end = start;                                 //@ run
    while (end + 1 < n && (floors[end] - floors[end + 1]) % 2 !== 0) end++;  //@ run on
    if (end - start + 1 > best) best = end - start + 1;  //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestTurns(int[] floors) {
    int n = floors.length, best = 0;                 //@ begin
    for (int start = 0; start < n; start++) {
      int end = start;                               //@ run
      while (end + 1 < n && (floors[end] - floors[end + 1]) % 2 != 0) end++;  //@ run on
      if (end - start + 1 > best) best = end - start + 1;  //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestTurns(const vector<int>& floors) {
  int n = floors.size(), best = 0;                   //@ begin
  for (int start = 0; start < n; start++) {
    int end = start;                                 //@ run
    while (end + 1 < n && (floors[end] - floors[end + 1]) % 2 != 0) end++;  //@ run on
    if (end - start + 1 > best) best = end - start + 1;  //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'turn-every-second',
      name: 'Turn every second floor round',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each floor one addition, one remainder and one comparison.',
      idea: [
        'Places in a list take turns too: 0 is even, 1 is odd, 2 is even. Add to each floor the number of its place and look only at whether the sum is odd or even.',
        'Where floors take turns, place and floor change their kind together, so the kind of the sum stays the same. The question becomes: what is the longest run of equal values?',
      ],
      right: 'From one place to the next the place always changes its kind. The sum keeps its kind exactly when the floor changes too. So a stretch of floors that take turns is the same as a run of equal marks, place for place and with the same length.',
      use: 'Worth knowing as a trick: a pattern of two in turn becomes a run of equal values, and for those there are many ready answers, also with changes allowed.',
      views: { floors: { type: 'row', label: 'floors in order' }, marks: { type: 'row', label: 'floor + place: 1 for odd, 0 for even', index: false } },
      *steps({ floors }) {
        const marks = floors.map((x, i) => (Math.abs(x) + i) % 2), seen = Array(floors.length).fill(null)
        let run = 0, best = 0, before = -1
        yield { at: 'begin', say: 'Floors and places both take turns. Add each floor to its place, without the minus, and note whether the sum is odd.', vars: { run, best }, floors: { cells: floors }, marks: { cells: [...seen] } }
        for (let i = 0; i < floors.length; i++) {
          const same = marks[i] === before, size = Math.abs(floors[i])
          seen[i] = marks[i]
          run = same ? run + 1 : 1
          best = Math.max(best, run)
          before = marks[i]
          yield { at: ['mark', 'run'], say: `${size} + ${i} = ${size + i}, ${kind(size + i)}, so the mark is ${marks[i]}. ${!i ? 'A first run begins.' : same ? `The same as before: a run of ${run}.` : 'Another mark than before, a new run begins.'}`, vars: { run, best }, floors: { cells: floors, tone: { now: [i] } }, marks: { cells: [...seen], span: { run: [i - run + 1, i] }, tone: { good: range(i - run + 1, i + 1) } } }
        }
        yield { at: 'end', say: `The longest run of equal marks has length ${best}, and so has the longest stretch.`, vars: { best }, floors: { cells: floors }, marks: { cells: [...seen] } }
        return best
      },
      code: {
        python: `
def longest_turns(floors):
    run = best = 0                               #@ begin
    before = -1                                  #@ begin
    for i, floor in enumerate(floors):
        mark = (abs(floor) + i) % 2              #@ mark
        run = run + 1 if mark == before else 1   #@ run
        best = max(best, run)                    #@ run
        before = mark                            #@ run
    return best                                  #@ end
`,
        js: `
function longestTurns(floors) {
  let run = 0, best = 0, before = -1;                //@ begin
  for (let i = 0; i < floors.length; i++) {
    const mark = (Math.abs(floors[i]) + i) % 2;      //@ mark
    run = mark === before ? run + 1 : 1;             //@ run
    if (run > best) best = run;                      //@ run
    before = mark;                                   //@ run
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestTurns(int[] floors) {
    int run = 0, best = 0, before = -1;              //@ begin
    for (int i = 0; i < floors.length; i++) {
      int mark = (Math.abs(floors[i]) + i) % 2;      //@ mark
      run = mark == before ? run + 1 : 1;            //@ run
      if (run > best) best = run;                    //@ run
      before = mark;                                 //@ run
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int longestTurns(const vector<int>& floors) {
  int run = 0, best = 0, before = -1, n = floors.size();  //@ begin
  for (int i = 0; i < n; i++) {
    int mark = (abs(floors[i]) + i) % 2;             //@ mark
    run = mark == before ? run + 1 : 1;              //@ run
    if (run > best) best = run;                      //@ run
    before = mark;                                   //@ run
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'begin-at-the-break',
      name: 'Begin again only at a break',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each floor is compared with the one before it, once. The left end jumps, it never walks.',
      idea: [
        'Keep a window in which the floors take turns, and let it grow on the right. If the new floor is of the other kind than the last one, it fits.',
        'If both are of the same kind, no stretch can hold the two of them. So the window does not shrink step by step, it begins again with the new floor alone.',
      ],
      right: 'Two neighbours of the same kind are a wall: a stretch lies fully on one side of it. Between two walls everything takes turns, so the window grows to the whole piece between them. The longest of these pieces is the answer, and every one is measured while it grows.',
      use: 'For every rule that only looks at neighbours: rising values, equal values, steps of at most 1.',
      views: { floors: { type: 'row', label: 'floors in order' } },
      *steps({ floors }) {
        let left = 0, best = 1
        yield { at: 'begin', say: `The window begins with the first floor, ${floors[0]}. One floor is a stretch of 1.`, vars: { left, best }, floors: { cells: floors, span: { window: [0, 0] }, tone: { now: [0] } } }
        for (let i = 1; i < floors.length; i++) {
          const wall = kind(floors[i]) === kind(floors[i - 1])
          if (wall) left = i
          const size = i - left + 1, better = size > best
          best = Math.max(best, size)
          yield { at: ['look', ...(wall ? ['wall'] : []), ...(better ? ['best'] : [])], say: wall ? `${floors[i - 1]} and ${floors[i]} are both ${kind(floors[i])}. No stretch holds both, so begin again at place ${i}.` : `${floors[i]} is ${kind(floors[i])}, ${floors[i - 1]} was ${kind(floors[i - 1])}. ${floorsOf(size)} in turn${better ? ', the most so far' : ''}.`, vars: { left, best }, floors: { cells: floors, span: { window: [left, i] }, tone: wall ? { bad: [i - 1, i], gone: range(0, i - 1) } : { good: range(left, i), now: [i], gone: range(0, left) } } }
        }
        yield { at: 'end', say: `The list is at its end. The longest stretch had ${floorsOf(best)}.`, vars: { best }, floors: { cells: floors } }
        return best
      },
      code: {
        python: `
def longest_turns(floors):
    left, best = 0, 1                            #@ begin
    for i in range(1, len(floors)):
        if (floors[i] - floors[i - 1]) % 2 == 0: #@ look
            left = i                             #@ wall
        if i - left + 1 > best:
            best = i - left + 1                  #@ best
    return best                                  #@ end
`,
        js: `
function longestTurns(floors) {
  let left = 0, best = 1;                            //@ begin
  for (let i = 1; i < floors.length; i++) {
    const same = (floors[i] - floors[i - 1]) % 2 === 0;  //@ look
    if (same) left = i;                              //@ wall
    if (i - left + 1 > best) best = i - left + 1;    //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestTurns(int[] floors) {
    int left = 0, best = 1;                          //@ begin
    for (int i = 1; i < floors.length; i++) {
      boolean same = (floors[i] - floors[i - 1]) % 2 == 0;  //@ look
      if (same) left = i;                            //@ wall
      if (i - left + 1 > best) best = i - left + 1;  //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestTurns(const vector<int>& floors) {
  int left = 0, best = 1, n = floors.size();         //@ begin
  for (int i = 1; i < n; i++) {
    bool same = (floors[i] - floors[i - 1]) % 2 == 0;  //@ look
    if (same) left = i;                              //@ wall
    if (i - left + 1 > best) best = i - left + 1;    //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Notes a stretch only when it breaks',
      js: `
function longestTurns(floors) {
  let run = 1, best = 0;
  for (let i = 1; i < floors.length; i++) {
    if ((floors[i] - floors[i - 1]) % 2 !== 0) {
      run++;
    } else {
      best = Math.max(best, run);
      run = 1;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Takes only a rest of 1 for odd',
      js: `
function longestTurns(floors) {
  let run = 1, best = 1;
  for (let i = 1; i < floors.length; i++) {
    const turns = (floors[i] % 2 === 1) !== (floors[i - 1] % 2 === 1);
    run = turns ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the floor before the break',
      js: `
function longestTurns(floors) {
  let left = 0, best = 1;
  for (let i = 1; i < floors.length; i++) {
    if ((floors[i] - floors[i - 1]) % 2 === 0) left = i - 1;
    best = Math.max(best, i - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Begins at 0 behind a break',
      js: `
function longestTurns(floors) {
  let run = 1, best = 1;
  for (let i = 1; i < floors.length; i++) {
    run = (floors[i] - floors[i - 1]) % 2 !== 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Leaves out floors that do not fit',
      js: `
function longestTurns(floors) {
  let size = 1, last = floors[0];
  for (const floor of floors) {
    if ((floor - last) % 2 !== 0) {
      size++;
      last = floor;
    }
  }
  return size;
}
`,
    },
    {
      name: 'Waits for an odd floor to begin',
      js: `
function longestTurns(floors) {
  let run = 0, best = 1;
  for (const floor of floors) {
    const odd = floor % 2 !== 0;
    if (odd === (run % 2 === 0)) run++;
    else run = odd ? 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The last stretch is never noted', text: 'If the best length is updated only when a break comes, a stretch that runs to the end of the list is lost. Compare after every floor, or once more behind the loop.', wrong: 'Notes a stretch only when it breaks', shows: { floors: [3, 8, 5, 5, -2, 7, 4, -1, 6] } },
    { title: 'Testing for odd with “the rest is 1”', text: 'In Java, C++ and JavaScript -3 % 2 is -1. The test `x % 2 == 1` calls -3 even, and a stretch with a cellar breaks. Ask whether the rest is not 0.', wrong: 'Takes only a rest of 1 for odd', shows: { floors: [-3, 2, -5, 4] } },
    { title: 'Starting behind a break with 0', text: 'The floor at which the window begins again belongs to the new stretch already. So the counter starts at 1, not at 0, or every later stretch comes out one too short.', wrong: 'Begins at 0 behind a break', shows: { floors: [3, 3, 6, 1, 8, 8, 5] } },
    { title: 'Skipping what does not fit', text: 'Leaving floors out gives the longest choice, not the longest stretch. In 1, 2, 2, 3, 3, 4 one can choose four floors in turn, but no three of them stand side by side.', wrong: 'Leaves out floors that do not fit', shows: { floors: [1, 2, 2, 3, 3, 4] } },
  ],
  questions: [
    { q: 'Why does the difference of two neighbours tell whether they take turns?', a: 'The difference of two whole numbers is odd exactly when one of them is odd and the other even. So one remainder is enough, and the sign does not matter when it is compared with 0.' },
    { q: 'Why does the window never have to shrink step by step?', a: 'The rule is about neighbours only. What breaks it is the pair at the right end, and that pair stays inside until everything up to its first floor is gone. So the left end can jump there at once.' },
    { q: 'How do I find the stretch itself?', a: 'Keep `left` whenever the best length grows. The stretch begins there and has the best length.' },
    { q: 'What if one floor may be changed to make the stretch longer?', a: 'Turn every second floor round, as in the second way. Then the question is the longest run of equal marks with one change, and for that a window that may hold one wrong mark is enough.' },
  ],
  related: ['longest-run-of-equal-values', 'longest-run-of-ones-with-k-flips', 'longest-stretch-without-repeats'],
}
