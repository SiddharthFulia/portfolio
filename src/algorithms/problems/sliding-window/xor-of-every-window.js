const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const readingsOf = (n) => `${n} ${n === 1 ? 'reading' : 'readings'}`
const windowsOf = (n) => `${n} ${n === 1 ? 'window' : 'windows'}`
// The same numbers in bits, one below the other, all with as many places as the largest needs
function inBits(readings, lines, tone = {}) {
  const places = Math.max(3, Math.max(...readings).toString(2).length)
  return { rows: lines.map(([, x]) => (x === null ? Array(places).fill('') : [...x.toString(2).padStart(places, '0')].map(Number))), left: lines.map(([name]) => name), top: range(0, places).map((i) => 2 ** (places - 1 - i)), tone }
}

export default {
  rank: 4011,
  title: 'XOR of every window',
  also: ['xor of all subarrays of size k', 'sliding window xor', 'rolling xor', 'parity of k neighbours'],
  level: 'easy',
  sections: ['bits'],
  parts: { 'sliding-window': 'fixed-size', bits: 'xor' },
  tags: ['sliding window', 'bit tricks'],
  topics: ['arrays'],
  about: 'Combine every k neighbours of a list with XOR, and do it without going through each window again.',

  task: [
    'A buoy far out at sea sends its `readings` by radio, one number after the other. So that a lost one can be worked out again, it also sends a check number for every `k` readings in a row: their XOR.',
    'The **XOR** of some numbers goes through their bits, place by place. It has a 1 where an odd number of them have a 1, and a 0 everywhere else. So 5 and 3, in bits 101 and 011, give 110, which is 6. The XOR of a single number is the number itself.',
    'Return all check numbers in a list, from the one for the first `k` readings to the one for the last `k`.',
  ],
  call: {
    name: 'checkNumbers',
    takes: {
      readings: { type: 'int[]', label: 'Readings', min: 0, max: 65535, least: 1, upTo: 300000, most: 9 },
      k: { type: 'int', label: 'Readings for one check number k', min: 1, max: 300000, most: 9 },
    },
    gives: 'int[]',
    valid: ({ readings, k }) => (k > readings.length ? `Readings for one check number k: the list has only ${readingsOf(readings.length)}, so k can be ${readings.length} at most.` : undefined),
  },
  examples: [
    { in: { readings: [9, 4, 14, 3, 10, 6], k: 3 }, out: [3, 9, 7, 15], why: 'In bits the first three are 1001, 0100 and 1110. The place for 8 has two ones, the place for 4 too, the places for 2 and 1 have one each. That makes 0011, which is 3.' },
    { in: { readings: [7, 7, 12], k: 2 }, out: [0, 11], why: 'Two equal numbers cancel out. 0111 and 1100 share only the place for 4, and 1011 is left.' },
    { in: { readings: [5, 8], k: 1 }, out: [5, 8], why: 'With k = 1 each check number is the reading itself.' },
  ],
  limits: [
    { is: '1 to 300,000 readings, k from 1 to their number', so: 'Half of them in each window means 150,001 windows, and 22.5 billion steps for whoever reads each one from its start.', met: ({ readings, k }) => readings.length === 300000 && k === 150000 },
    { is: 'Each reading from 0 to 65,535', so: 'That is 16 bits. XOR never makes a number longer, so every check number has at most 16 bits too.' },
  ],
  hints: [
    'Write 9, 4 and 9 below each other in bits and take the XOR. What has become of the 9?',
    'The next window has one new reading, and one old reading is gone. How do you get rid of a number that is already inside an XOR, if nothing can be subtracted?',
  ],
  asks: {
    views: { readings: { type: 'row', label: 'readings' }, bits: { type: 'grid', look: 'table', label: 'three of them in bits' } },
    *steps({ readings }) {
      const none = [['', null], ['', null], ['', null], ['XOR', null]]
      const draw = (say, first, upTo = 0, tone = {}) => ({ say, readings: { cells: readings, span: first === undefined ? {} : { window: [first, first + 2] } }, bits: inBits(readings, first === undefined ? none : [0, 1, 2].map((i) => [`${readings[first + i]}`, readings[first + i]]).concat([['XOR', upTo ? readings[first] ^ readings[first + 1] ^ readings[first + 2] : null]]), tone) })
      yield draw('Six readings. Every three neighbours get a check number.')
      yield draw('The first three, 9, 4 and 14, in bits. Look at each column by itself.', 0)
      yield draw('In the columns for 8 and for 4 there are two ones. Two is even, so both get a 0.', 0, 1, { bad: [[0, 0], [2, 0], [1, 1], [2, 1]], now: [[3, 0], [3, 1]] })
      yield draw('The columns for 2 and for 1 have a single one. Both get a 1. The check number is 2 + 1 = 3.', 0, 1, { good: [[2, 2], [0, 3], [3, 2], [3, 3]] })
      yield draw('The next window begins one reading later: 4, 14 and 3 give 8 + 1 = 9.', 1, 1, { good: [[3, 0], [3, 3]] })
      yield draw('There are four windows, so return four numbers. The last one, from 3, 10 and 6, is 15.', 3, 1, { good: [[3, 0], [3, 1], [3, 2], [3, 3]] })
    },
  },
  hidden: [
    { name: 'One reading', in: { readings: [6], k: 1 }, breaks: 'A loop that waits for a second window. There is one reading, one window and one check number.' },
    { name: 'Exactly one window', in: { readings: [3, 5, 9, 6], k: 4 }, breaks: 'Writing a number after each reading. Only the fourth one makes the window full, and there is no other window.', catches: ['Writes before the window is full'] },
    { name: 'Two numbers that share a bit', in: { readings: [3, 5, 6], k: 2 }, breaks: 'Subtracting the 3 that leaves. It shares a bit with the others, and the result even falls below 0.', catches: ['Subtracts the number that leaves'] },
    { name: 'The same reading again and again', in: { readings: [6, 6, 6, 6, 6], k: 4 }, breaks: 'Setting all bits of the leaving 6 to 0. Three others with the same bits stay, an odd number, so these bits have to be 1 at that moment.', catches: ['Clears the bits of the number that leaves'] },
    { name: 'Windows of one', in: { readings: [4, 9, 2, 9], k: 1 }, breaks: 'Taking out the wrong neighbour. With k = 1 the reading before has to go, not the one that has just come in.', catches: ['Forgets to take the old one out', 'Takes out the first one that stays'] },
    { name: 'Two windows', in: { readings: [8, 1, 4, 2], k: 3 }, breaks: 'Ending the loop one reading too early. The second window gets its last reading at the very end of the list.', catches: ['Stops one reading too early'] },
    { name: 'Largest and smallest numbers', in: { readings: [65535, 0, 65535, 65535, 0], k: 2 }, breaks: 'Treating a reading of 0 as no reading. It changes no bit, but it fills a place in the window.', catches: ['Forgets to take the old one out'] },
    { name: 'Rising readings', in: { readings: [1, 2, 3, 4, 5, 6, 7], k: 4 }, breaks: 'Adding up in place of the XOR. 1, 2, 3 and 4 have the sum 10, but their XOR is 4.', catches: ['Adds and subtracts as in a sum'] },
    { name: 'Largest size, windows of one', size: 300000, make: (r, n) => ({ readings: r.ints(n, 0, 65535), k: 1 }), want: ({ readings }) => readings, breaks: 'Putting each answer at the front of the list. With 300,000 answers that moves all the others each time.', catches: ['Forgets to take the old one out'] },
    { name: 'Largest size, windows of twenty', size: 300000, make: (r, n) => ({ readings: r.ints(n, 0, 65535), k: Math.min(20, n) }), breaks: 'Small slips at the edge of the window, on 299,981 windows with all sorts of bits.', catches: ['Takes out the first one that stays', 'Clears the bits of the number that leaves'] },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Going through 150,000 readings again for each of the 150,001 windows.', catches: ['each-window-anew'] },
    { name: 'Largest size, all bits set', size: 300000, make: (r, n) => ({ readings: Array(n).fill(65535), k: n >> 1 }), want: ({ readings, k }) => Array(readings.length - k + 1).fill(k % 2 ? 65535 : 0), breaks: 'Going through each window anew, although all of them have the same check number.', catches: ['each-window-anew', 'Adds and subtracts as in a sum'] },
    { name: 'Largest size, one window', size: 300000, make: (r, n) => ({ readings: r.ints(n, 0, 65535), k: n }), breaks: 'A window that never moves. Here exactly one check number is asked for, from all 300,000 readings.', catches: ['Writes before the window is full'] },
  ],
  random: (r, n = r.int(1, 9)) => (n > 10 ? { readings: r.ints(n, 0, 65535), k: n >> 1 } : { readings: r.ints(n, 0, r.pick([3, 7, 15])), k: r.int(1, n) }),
  worst: (n) => ({ readings: Array.from({ length: n }, (_, i) => (i * 7919) % 65536), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'each-window-anew',
      name: 'Go through every window',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'There are n − k + 1 windows with k readings each. Six readings and k = 3 make 12 steps, 300,000 readings and k = 150,000 make 22.5 billion.',
      idea: [
        'Begin a window at the first reading, then at the second, as long as `k` of them fit. For each window start with 0 and bring in its readings one after the other.',
        'The order plays no part, because in each bit only even or odd counts. And 0 is a good start: it has no ones and changes nothing.',
      ],
      right: 'A window is known by its first reading, and every possible first reading is used once, in rising order. The inner loop does exactly what the task says for one window.',
      use: 'For small windows, and as a check for the quicker way. It needs nothing but the definition.',
      views: { readings: { type: 'row', label: 'readings' }, checks: { type: 'row', label: 'check numbers' } },
      *steps({ readings, k }) {
        const checks = [], count = readings.length - k + 1, all = () => range(0, count).map((i) => checks[i] ?? null)
        yield { at: 'begin', say: `${readingsOf(readings.length)} and k = ${k}: there ${count === 1 ? 'is' : 'are'} ${windowsOf(count)}.`, vars: { k }, readings: { cells: readings }, checks: { cells: all() } }
        for (let first = 0; first < count; first++) {
          const inside = readings.slice(first, first + k)
          checks.push(inside.reduce((a, b) => a ^ b, 0))
          yield { at: ['read', 'write'], say: `${k === 1 ? `${inside[0]} stands alone, so the check number is ${checks.at(-1)}` : `${inside.length > 6 ? 'The XOR of all readings in the window is' : `${inside.join(' XOR ')} is`} ${checks.at(-1)}`}.${first === 1 && k > 2 ? ` All but the ${inside.at(-1)} were read for the window before already.` : ''}`, vars: { k, first }, readings: { cells: readings, span: { window: [first, first + k - 1] }, tone: { now: range(first, first + k) } }, checks: { cells: all(), tone: { good: [first] } } }
        }
        yield { at: 'end', say: `${count === 1 ? 'The only window is' : `All ${windowsOf(count)} are`} done, after ${count * k} ${count * k === 1 ? 'step' : 'steps'}.`, vars: { k }, readings: { cells: readings }, checks: { cells: all() } }
        return checks
      },
      code: {
        python: `
def check_numbers(readings, k):
    checks = []                                  #@ begin
    for first in range(len(readings) - k + 1):
        check = 0                                #@ read
        for i in range(first, first + k):        #@ read
            check ^= readings[i]                 #@ read
        checks.append(check)                     #@ write
    return checks                                #@ end
`,
        js: `
function checkNumbers(readings, k) {
  const checks = [];                                 //@ begin
  for (let first = 0; first + k <= readings.length; first++) {
    let check = 0;                                   //@ read
    for (let i = first; i < first + k; i++) {        //@ read
      check ^= readings[i];                          //@ read
    }
    checks.push(check);                              //@ write
  }
  return checks;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] checkNumbers(int[] readings, int k) {
    int[] checks = new int[readings.length - k + 1]; //@ begin
    for (int first = 0; first < checks.length; first++) {
      int check = 0;                                 //@ read
      for (int i = first; i < first + k; i++) {      //@ read
        check ^= readings[i];                        //@ read
      }
      checks[first] = check;                         //@ write
    }
    return checks;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> checkNumbers(const vector<int>& readings, int k) {
  vector<int> checks;                                //@ begin
  int n = readings.size();                           //@ begin
  for (int first = 0; first + k <= n; first++) {
    int check = 0;                                   //@ read
    for (int i = first; i < first + k; i++) {        //@ read
      check ^= readings[i];                          //@ read
    }
    checks.push_back(check);                         //@ write
  }
  return checks;                                     //@ end
}
`,
      },
    },
    {
      id: 'in-and-in-again',
      name: 'Put the oldest in a second time',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each reading is used twice at most, once when it comes in and once when it goes out. That is at most 600,000 steps for the longest list, whatever k is.',
      idea: [
        'XOR undoes itself. A number that is brought in twice adds two ones, or none, to each bit, and two ones count like none. So bringing it in a second time takes it out.',
        'Keep the check number of the current window. To move on, bring in the new reading, and bring in the oldest one **again**. Everything in between stays as it is.',
      ],
      right: 'After both steps the check number holds the oldest reading twice and every reading of the new window once. In each bit the two copies change an even count into an even count and an odd one into an odd one, so they leave no trace. What remains is the XOR of the new window.',
      use: 'Whenever a window has a fixed length and its value can be undone: XOR with XOR, a sum with a subtraction, a count with a count.',
      views: { readings: { type: 'row', label: 'readings' }, bits: { type: 'grid', look: 'table', label: 'what happens in bits' }, checks: { type: 'row', label: 'check numbers' } },
      *steps({ readings, k }) {
        const checks = [], n = readings.length, count = n - k + 1, all = () => range(0, count).map((i) => checks[i] ?? null)
        const empty = [['so far', null], ['in', null], ['out', null], ['now', null]]
        let check = 0
        yield { at: 'begin', say: 'Begin with 0, which has no ones at all.', vars: { k, check }, readings: { cells: readings }, bits: inBits(readings, empty), checks: { cells: all() } }
        for (let i = 0; i < n; i++) {
          const before = check, old = i >= k ? readings[i - k] : null, full = i >= k - 1
          check ^= readings[i]
          if (old !== null) check ^= old
          if (full) checks.push(check)
          const places = Math.max(3, Math.max(...readings).toString(2).length), ones = (row, x) => (x === null ? [] : range(0, places).filter((c) => (x >> (places - 1 - c)) & 1).map((c) => [row, c]))
          const note = full ? ` The window is full: write ${check}.` : ''
          yield { at: ['come', ...(old !== null ? ['go'] : []), ...(full ? ['write'] : [])], say: old !== null ? `${readings[i]} comes in. ${old} goes in once more, and with that it is out: the check number is ${check}.` : `${readings[i]} comes in. ${before} XOR ${readings[i]} is ${check}.${note}`, vars: { k, check }, readings: { cells: readings, span: { window: [Math.max(0, i - k + 1), i] }, tone: { now: [i], ...(old !== null ? { bad: [i - k], gone: range(0, i - k) } : {}) } }, bits: inBits(readings, [['so far', before], ['in', readings[i]], ['out', old], ['now', check]], { now: ones(1, readings[i]), bad: ones(2, old), good: ones(3, check) }), checks: { cells: all(), tone: full ? { good: [checks.length - 1] } : {} } }
        }
        yield { at: 'end', say: count === 1 ? 'The list ends, and there was only one window.' : `The list ends. ${count} check numbers, and no window was read twice.`, vars: { k }, readings: { cells: readings }, bits: inBits(readings, empty), checks: { cells: all() } }
        return checks
      },
      code: {
        python: `
def check_numbers(readings, k):
    checks, check = [], 0                        #@ begin
    for i, reading in enumerate(readings):
        check ^= reading                         #@ come
        if i >= k:
            check ^= readings[i - k]             #@ go
        if i >= k - 1:
            checks.append(check)                 #@ write
    return checks                                #@ end
`,
        js: `
function checkNumbers(readings, k) {
  const checks = [];                                 //@ begin
  let check = 0;                                     //@ begin
  for (let i = 0; i < readings.length; i++) {
    check ^= readings[i];                            //@ come
    if (i >= k) check ^= readings[i - k];            //@ go
    if (i >= k - 1) checks.push(check);              //@ write
  }
  return checks;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] checkNumbers(int[] readings, int k) {
    int[] checks = new int[readings.length - k + 1]; //@ begin
    int check = 0;                                   //@ begin
    for (int i = 0; i < readings.length; i++) {
      check ^= readings[i];                          //@ come
      if (i >= k) check ^= readings[i - k];          //@ go
      if (i >= k - 1) checks[i - k + 1] = check;     //@ write
    }
    return checks;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> checkNumbers(const vector<int>& readings, int k) {
  vector<int> checks;                                //@ begin
  int check = 0, n = readings.size();                //@ begin
  for (int i = 0; i < n; i++) {
    check ^= readings[i];                            //@ come
    if (i >= k) check ^= readings[i - k];            //@ go
    if (i >= k - 1) checks.push_back(check);         //@ write
  }
  return checks;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Subtracts the number that leaves',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < readings.length; i++) {
    check ^= readings[i];
    if (i >= k) check -= readings[i - k];
    if (i >= k - 1) checks.push(check);
  }
  return checks;
}
`,
    },
    {
      name: 'Forgets to take the old one out',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < readings.length; i++) {
    check ^= readings[i];
    if (i >= k - 1) checks.push(check);
  }
  return checks;
}
`,
    },
    {
      name: 'Stops one reading too early',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < k; i++) check ^= readings[i];
  checks.push(check);
  for (let i = k; i < readings.length - 1; i++) {
    check ^= readings[i] ^ readings[i - k];
    checks.push(check);
  }
  return checks;
}
`,
    },
    {
      name: 'Writes before the window is full',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < readings.length; i++) {
    check ^= readings[i];
    if (i >= k) check ^= readings[i - k];
    checks.push(check);
  }
  return checks;
}
`,
    },
    {
      name: 'Clears the bits of the number that leaves',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < readings.length; i++) {
    if (i >= k) check &= ~readings[i - k];
    check ^= readings[i];
    if (i >= k - 1) checks.push(check);
  }
  return checks;
}
`,
    },
    {
      name: 'Takes out the first one that stays',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < readings.length; i++) {
    check ^= readings[i];
    if (i >= k) check ^= readings[i - k + 1];
    if (i >= k - 1) checks.push(check);
  }
  return checks;
}
`,
    },
    {
      name: 'Adds and subtracts as in a sum',
      js: `
function checkNumbers(readings, k) {
  const checks = [];
  let check = 0;
  for (let i = 0; i < readings.length; i++) {
    check += readings[i];
    if (i >= k) check -= readings[i - k];
    if (i >= k - 1) checks.push(check);
  }
  return checks;
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting what leaves', text: 'With a moving sum the old value is taken off with a minus. An XOR knows no minus: what undoes it is the same number once more. 3 XOR 5 XOR 6 is 0, and taking off the 3 makes it negative, while 5 XOR 6 is 3.', wrong: 'Subtracts the number that leaves', shows: { readings: [3, 5, 6], k: 2 } },
    { title: 'Setting the old bits to 0', text: 'Each bit counts how many readings have it, even or odd. If others in the window have the same bit, it must turn round and not vanish.', wrong: 'Clears the bits of the number that leaves', shows: { readings: [6, 6, 6, 6, 6], k: 4 } },
    { title: 'Taking out the wrong place', text: 'When the reading at place `i` comes in, the window goes from `i − k + 1` to `i`. So the one to take out stands at `i − k`, just in front of it. With k = 1 a slip here takes out what has just come in.', wrong: 'Takes out the first one that stays', shows: { readings: [4, 9, 2, 9], k: 1 } },
  ],
  questions: [
    { q: 'How does the receiver get a lost reading back?', a: 'It takes the check number and brings in the k − 1 readings that arrived. Each of them cancels its own copy, and what remains is the one that is missing. This works as long as only one of the k is lost.' },
    { q: 'Could I prepare the XOR of every beginning of the list?', a: 'Yes. The XOR of the first `i + k` readings, combined with the XOR of the first `i`, leaves just the window between them. That takes n + 1 extra numbers, but then k may be another one for each question.' },
    { q: 'Does the same trick work with AND or OR?', a: 'No, they cannot be undone. Once a bit of an OR is 1, nobody knows how many numbers set it. There you keep a count for each bit, or two stacks that hold the window.' },
    { q: 'How do I write XOR in code?', a: 'In all four languages here it is the sign `^`, and `a ^= b` brings `b` into `a`. In Python the power of a number is `**`, so take care if you know `^` from a calculator.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'count-stretches-with-given-xor', 'how-many-windows-reach-the-average', 'fewest-changes-until-every-window-has-xor-zero'],
}
