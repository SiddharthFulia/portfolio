const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const signed = (x) => (x > 0 ? `+${x}` : text(x))
const leads = (floors) => floors.map((x, i) => x - i)

export default {
  rank: 8002,
  title: 'Place that equals its value',
  known: ['fixed point'],
  also: ['fixed point in a sorted array', 'index equal to value', 'place equal to its number'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'binary-search': 'sorted-list' },
  tags: ['binary search'],
  topics: ['searching', 'arrays'],
  about: 'In a rising list of different numbers, find the first place whose number is the place itself.',

  task: [
    'The lift of a tower in a computer game has a row of buttons without labels. Button `i`, counted from 0, goes to floor `floors[i]`. The floors rise from button to button, none comes twice, and floors under the ground are negative. Some floors have no button.',
    'A player thinks that the number of a button is the floor it goes to. Sometimes that is true. Return the smallest `i` for which `floors[i]` is `i`, or -1 when there is no such button.',
  ],
  call: {
    name: 'honestButton',
    takes: { floors: { type: 'int[]', label: 'Floor of each button', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
    valid: ({ floors }) => (floors.some((x, i) => i && floors[i - 1] >= x) ? 'Floor of each button: the floors have to rise, and none may come twice.' : undefined),
  },
  examples: [
    { in: { floors: [-3, -1, 2, 3, 4, 7, 9, 12] }, out: 2, why: 'Buttons 2, 3 and 4 go to the floors 2, 3 and 4. The smallest of them is asked for.' },
    { in: { floors: [-4, -2, 1, 5, 6] }, out: -1, why: 'Button 2 goes to floor 1 and button 3 to floor 5. The floors pass the numbers of the buttons without meeting one.' },
    { in: { floors: [0, 3, 4, 8] }, out: 0, why: 'The very first button goes to floor 0. That is a hit, not a missing answer.' },
  ],
  limits: [
    { is: '1 to 100,000 buttons', so: 'Trying them one after the other takes up to 100,000 steps, halving 17.' },
    { is: 'Rising floors, none twice, the lowest -1,000,000,000 and the highest 1,000,000,000', so: 'From one button to the next the floor grows by at least 1, and the number of the button by exactly 1. Everything follows from that.' },
  ],
  hints: [
    'Write under each floor how far it is ahead of its button: `floors[i] - i`. Do it for the first sample and look at the row you get.',
    'The button grows by 1 each time, the floor by 1 or more. So can the difference ever become smaller?',
    'The differences never fall, and you look for the first 0 among them. That is a search in a sorted list with equal values.',
  ],
  asks: {
    views: { floors: { type: 'row', label: 'floors: where each button goes' } },
    *steps({ floors }) {
      const draw = (say, tone = {}) => ({ say, floors: { cells: floors, tone } })
      yield draw('Eight buttons, counted from 0. In each cell stands the floor that the button goes to.')
      yield draw('Button 0 goes to −3, far under the ground. Number and floor do not agree.', { bad: [0] })
      yield draw('Button 5 goes to floor 7. That does not agree either.', { bad: [5] })
      yield draw('Button 3 goes to floor 3. It is honest, but not the first one.', { pair: [3] })
      yield draw('Buttons 2, 3 and 4 are honest. The smallest counts: the answer is 2.', { good: [2], pair: [3, 4] })
    },
  },
  hidden: [
    { name: 'One button, floor 0', in: { floors: [0] }, breaks: 'Code that takes the place 0 for “nothing found” and turns it into -1.', catches: ['Takes place 0 for nothing found'] },
    { name: 'One button, another floor', in: { floors: [1] }, breaks: 'Handing back the place where the search ends without comparing it once more. The only button goes to floor 1.', catches: ['Does not check the place it ends at'] },
    { name: 'Always one floor ahead', in: { floors: [1, 2, 3, 4, 5] }, breaks: 'Counting the buttons from 1. Then every single one would seem to be honest.', catches: ['Counts the buttons from 1', 'Does not check the place it ends at'] },
    { name: 'Everything under the ground', in: { floors: [-9, -7, -4] }, breaks: 'A last comparison without looking whether the search has left the list. No floor reaches its button here.' },
    { name: 'All buttons are honest', in: { floors: [0, 1, 2, 3, 4, 5, 6] }, breaks: 'Stopping at the button in the middle, which is honest, although six others are too and three stand before it.', catches: ['Stops at any honest button'] },
    { name: 'Only the last button', in: { floors: [-6, -3, 0, 2, 4] }, breaks: 'A loop that ends while one button has not been looked at. That last button is the honest one.', catches: ['Ends while one button is open'] },
    { name: 'Lowest and highest floor', in: { floors: [-1000000000, 1, 1000000000] }, breaks: 'Guessing the place from the size of the floors. Two floors lie a billion away, the one between them fits.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Jumping ahead by the size of the difference. The floors have gaps in many places, and only some buttons are honest.' },
    { name: 'Largest size, a long honest middle', size: 100000, make: (r, n) => { const half = n >> 1, a = r.int(Math.floor(n / 5), n >> 2), b = r.int(half, Math.max(half, n - 9)); return { floors: range(0, n).map((i) => (i < a ? i - 1 - (a - i) : i < b ? i : 2 * i)) } }, breaks: 'Going step by step to the left from an honest button. Tens of thousands of others are honest as well.', catches: ['Stops at any honest button'] },
    { name: 'Largest size, only the last one', size: 100000, make: 'worst', want: ({ floors }) => floors.length - 1, breaks: 'Leaving out the end of the list. All the others are one floor behind, only the last button is right.', catches: ['Ends while one button is open'] },
  ],
  random(r, n = r.int(1, 8)) {
    const wide = n > 8 ? n : r.pick([1, 3, 5]), lift = n <= 8 && r.chance(0.3) ? r.pick([-2, 2]) : 0
    return { floors: r.ints(n, -wide, wide).sort((a, b) => a - b).map((ahead, i) => i + ahead + lift) }
  },
  worst: (n) => ({ floors: range(0, n).map((i) => (i < n - 1 ? i - 1 : i)) }),

  approaches: [
    {
      id: 'one-by-one',
      name: 'Try one button after the other',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each button before the honest one, and all 100,000 when there is none.',
      idea: [
        'Go through the buttons from 0 on and compare the floor with the number of the button. Stop at the first one where both are the same.',
      ],
      right: 'The buttons are tried in rising order and none is left out. So the first hit is the smallest one, and a walk without a hit has seen that there is none. That the floors rise is not even needed here.',
      use: 'For short lists, and for lists that are not sorted or hold equal numbers.',
      views: { floors: { type: 'row', label: 'floors' } },
      *steps({ floors }) {
        const n = floors.length
        yield { at: 'walk', say: 'Begin at button 0 and compare its number with its floor.', vars: {}, floors: { cells: floors } }
        for (let i = 0; i < n; i++) {
          const x = floors[i], same = x === i
          yield { at: same ? 'hit' : 'walk', say: same ? `Button ${i} goes to floor ${i}. That is the first honest one, so stop.` : `Button ${i} goes to floor ${text(x)}, ${x < i ? 'lower' : 'higher'} than its number.`, vars: { i }, floors: { cells: floors, at: { i }, tone: { gone: range(0, i), [same ? 'good' : 'now']: [i] } } }
          if (same) return i
        }
        yield { at: 'none', say: 'No button goes to the floor of its own number. The answer is −1.', vars: {}, floors: { cells: floors, tone: { gone: range(0, n) } } }
        return -1
      },
      code: {
        python: `
def honest_button(floors):
    for i in range(len(floors)):     #@ walk
        if floors[i] == i:
            return i                 #@ hit
    return -1                        #@ none
`,
        js: `
function honestButton(floors) {
  for (let i = 0; i < floors.length; i++) {   //@ walk
    if (floors[i] === i) {
      return i;                               //@ hit
    }
  }
  return -1;                                  //@ none
}
`,
        java: `
class Solution {
  static int honestButton(int[] floors) {
    for (int i = 0; i < floors.length; i++) {   //@ walk
      if (floors[i] == i) {
        return i;                               //@ hit
      }
    }
    return -1;                                  //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int honestButton(const vector<int>& floors) {
  int n = floors.size();
  for (int i = 0; i < n; i++) {        //@ walk
    if (floors[i] == i) {
      return i;                        //@ hit
    }
  }
  return -1;                           //@ none
}
`,
      },
    },
    {
      id: 'halve-the-differences',
      name: 'Halve on floor minus button',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Every look halves the buttons that are left. For 100,000 of them that makes 17 looks and one last comparison.',
      idea: [
        'Look at the difference `floors[i] - i`, how far the floor is ahead of its button. An honest button has the difference 0.',
        'From one button to the next the floor grows by 1 or more and the button by exactly 1. So the differences never fall: first the negative ones, then the zeros, then the positive ones.',
        'That is a sorted list, and it need not be written down, because each entry is one subtraction. Look for the first difference that is not negative. If it is 0, this is the button. If it is more, there is no 0.',
      ],
      right: 'If a floor is lower than its button, the difference is negative, and so are all before it. None of them can be honest, and they may be dropped. If a floor is not lower, all later ones come after it and cannot be the first. What is left at the end is the first difference that is not negative. All zeros lie from there on, so either it is a zero itself or there is none.',
      use: 'When the numbers rise and are all different. With equal numbers the differences can fall, and then this does not work.',
      views: { floors: { type: 'row', label: 'floors' }, ahead: { type: 'row', label: 'floor minus button: this row is sorted', index: false } },
      *steps({ floors }) {
        const n = floors.length, cells = leads(floors).map(signed)
        let lo = 0, hi = n
        const known = (but) => ({ gone: [...range(0, lo), ...range(hi, n)].filter((i) => i !== but) })
        yield { at: 'begin', say: `How far is each floor ahead of its button? ${n > 1 ? 'These differences never fall, so they are a sorted list. Look for the first 0.' : 'Look for a 0.'}`, vars: { lo, hi }, floors: { cells: floors, at: { lo, hi } }, ahead: { cells, tone: { pair: range(0, n).filter((i) => floors[i] === i) } } }
        while (lo < hi) {
          const middle = (lo + hi) >> 1, x = floors[middle], low = x < middle
          if (low) lo = middle + 1; else hi = middle
          yield { at: low ? 'right' : 'left', say: low ? `Button ${middle} goes to ${text(x)}, which is ${middle - x} too low. All before it are too low as well, so drop them.` : x === middle ? `Button ${middle} is honest. An earlier one may be honest too, so keep it and look further left.` : `Button ${middle} goes to ${text(x)}, which is ${x - middle} too high. Later ones are too high as well.`, vars: { lo, middle, hi }, floors: { cells: floors, at: { lo, middle, hi }, tone: { ...known(middle), now: [middle] } }, ahead: { cells, tone: { ...known(middle), now: [middle] } } }
        }
        const hit = lo < n && floors[lo] === lo
        yield { at: 'done', say: hit ? `Both ends meet at ${lo}, the first difference that is not negative. It is 0, so button ${lo} is the answer.` : lo < n ? `Both ends meet at ${lo}. The first difference that is not negative is ${signed(floors[lo] - lo)}, not 0. So there is no honest button: −1.` : 'The search has left the list: all floors are too low. The answer is −1.', vars: { lo }, floors: { cells: floors, at: { lo }, tone: lo < n ? { [hit ? 'good' : 'bad']: [lo] } : {} }, ahead: { cells, tone: lo < n ? { [hit ? 'good' : 'bad']: [lo] } : {} } }
        return hit ? lo : -1
      },
      code: {
        python: `
def honest_button(floors):
    lo, hi = 0, len(floors)              #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        if floors[middle] < middle:
            lo = middle + 1              #@ right
        else:
            hi = middle                  #@ left
    found = lo < len(floors) and floors[lo] == lo    #@ done
    return lo if found else -1           #@ done
`,
        js: `
function honestButton(floors) {
  const n = floors.length;
  let lo = 0, hi = n;                            //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (floors[middle] < middle) lo = middle + 1;   //@ right
    else hi = middle;                            //@ left
  }
  return lo < n && floors[lo] === lo ? lo : -1;  //@ done
}
`,
        java: `
class Solution {
  static int honestButton(int[] floors) {
    int n = floors.length;
    int lo = 0, hi = n;                            //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (floors[middle] < middle) lo = middle + 1;   //@ right
      else hi = middle;                            //@ left
    }
    return lo < n && floors[lo] == lo ? lo : -1;   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int honestButton(const vector<int>& floors) {
  int n = floors.size();
  int lo = 0, hi = n;                            //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (floors[middle] < middle) lo = middle + 1;   //@ right
    else hi = middle;                            //@ left
  }
  return lo < n && floors[lo] == lo ? lo : -1;   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Stops at any honest button',
      js: `
function honestButton(floors) {
  let lo = 0, hi = floors.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (floors[middle] === middle) return middle;
    if (floors[middle] < middle) lo = middle + 1;
    else hi = middle - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Does not check the place it ends at',
      js: `
function honestButton(floors) {
  let lo = 0, hi = floors.length;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (floors[middle] < middle) lo = middle + 1;
    else hi = middle;
  }
  return lo < floors.length ? lo : -1;
}
`,
    },
    {
      name: 'Ends while one button is open',
      js: `
function honestButton(floors) {
  let lo = 0, hi = floors.length - 1, found = -1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (floors[middle] < middle) lo = middle + 1;
    else {
      if (floors[middle] === middle) found = middle;
      hi = middle;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Takes place 0 for nothing found',
      js: `
function honestButton(floors) {
  let found = 0;
  for (let i = floors.length - 1; i >= 0; i--) if (floors[i] === i) found = i;
  return found || -1;
}
`,
    },
    {
      name: 'Counts the buttons from 1',
      js: `
function honestButton(floors) {
  const i = floors.findIndex((floor, i) => floor === i + 1);
  return i < 0 ? -1 : i + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first hit of the search', text: 'The middle can be honest while others before it are too. Keep it as a possible answer, and go on looking in the left half.', wrong: 'Stops at any honest button', shows: { floors: [-3, -1, 2, 3, 4, 7, 9, 12] } },
    { title: 'Trusting the place where the search ends', text: 'The search finds the first floor that is not lower than its button. It can be higher, when the floors jump over the numbers. So compare once more at the end.', wrong: 'Does not check the place it ends at', shows: { floors: [-4, -2, 1, 5, 6] } },
    { title: 'Leaving one button out', text: 'When the loop runs while `lo < hi` and only the middle is ever tested, the last button that remains has never been compared. Test it after the loop.', wrong: 'Ends while one button is open', shows: { floors: [-6, -3, 0, 2, 4] } },
    { title: 'Reading 0 as “no”', text: 'Place 0 is a right answer. In JavaScript and Python a 0 counts as false, so `found || -1` throws it away. Begin with -1 instead.', wrong: 'Takes place 0 for nothing found', shows: { floors: [0, 3, 4, 8] } },
  ],
  questions: [
    { q: 'Why does floor minus button never fall?', a: 'The floors are whole numbers, they rise, and none comes twice. So the next floor is higher by at least 1. The next button is higher by exactly 1. The difference therefore stays the same or grows.' },
    { q: 'What if the same number may come twice?', a: 'Then the differences can fall: in 1, 1, 1 they are 1, 0 and −1. Halving would not be allowed any more. But you can still jump: if button 2 goes to floor 7, none of the buttons 3 to 6 can be honest, because their floors are 7 or more.' },
    { q: 'How do I find the last such place, or all of them?', a: 'The zeros lie side by side. Search once for the first difference that is not negative and once for the first positive one. All honest buttons lie between the two, and their number is the distance.' },
    { q: 'Does it work if places are counted from 1?', a: 'Yes, compare with `i + 1` instead of `i`. All differences become smaller by 1, and a row that never falls stays one.' },
  ],
  related: ['k-th-missing-number', 'find-a-number-in-a-sorted-list', 'where-would-it-be-inserted'],
}
