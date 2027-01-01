const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lamps = (n) => (n === 1 ? '1 lamp' : `${n} lamps`)

export default {
  rank: 9001,
  title: 'Number from a list of bits',
  known: ["Horner's method"],
  also: ['convert binary number in a linked list to integer', 'binary linked list to decimal', 'linked list base two'],
  level: 'easy',
  sections: ['bits'],
  parts: { 'linked-lists': 'two-lists', bits: 'bit-basics' },
  tags: ['linked list', 'bit tricks'],
  topics: ['linked-lists'],
  about: 'The nodes of a linked list hold a number in base two, the highest digit first. Work out the number in one walk.',

  task: [
    'A car park shows the number of free places with a row of lamps. The lamp on the far right is worth 1, and every other lamp is worth twice as much as its right neighbour. The number is the worth of all lamps that are on, added up.',
    'The row is a linked list. `head` is the lamp on the far left, and each node holds 1 for a lamp that is on or 0 for one that is off. You can only go from left to right, and nobody tells you how many lamps there are.',
    'Return the number. The first lamps may be off, and if all are off, it is 0.',
  ],
  call: {
    name: 'lampNumber',
    takes: { head: { type: 'list', label: 'Lamps, 1 for on', min: 0, max: 1, least: 1, upTo: 50, most: 10 } },
    gives: 'long',
  },
  examples: [
    { in: { head: [1, 0, 1, 1, 0] }, out: 22, why: 'From right to left the lamps are worth 1, 2, 4, 8 and 16. Those worth 16, 4 and 2 are on, and that makes 22.' },
    { in: { head: [0, 0, 1, 1] }, out: 3, why: 'The two lamps on the left are off and add nothing. The others are worth 2 and 1.' },
    { in: { head: [0, 0, 0] }, out: 0, why: 'All three lamps are off, so there is nothing to add.' },
  ],
  limits: [
    { is: '1 to 50 lamps', so: 'With 50 lamps the number can be 1,125,899,906,842,623. That does not fit into 32 bits, so take a 64-bit type.' },
  ],
  hints: [
    'The worth of a lamp depends on how many lamps come after it. Which two ways are there to deal with that?',
    'Say you have read 1, 1, 0 and know that this is 6. What is each of these lamps worth once another lamp stands to their right?',
  ],
  asks: {
    views: { row: { type: 'grid', look: 'table', label: 'the lamps and what they are worth' } },
    *steps({ head }) {
      const worth = head.map((_, i) => 2 ** (head.length - 1 - i)), blank = head.map(() => '')
      const draw = (say, low, tone = {}) => ({ say, row: { rows: [head, low], left: ['lamp', 'worth'], tone } })
      yield draw('Five lamps show a number: 1 is on, 0 is off.', blank)
      yield draw('The lamp on the far right is worth 1.', blank.map((_, i) => (i === 4 ? 1 : '')), { now: [[1, 4]] })
      yield draw('Each one is worth twice as much as its right neighbour.', worth, { now: from(0, 5).map((c) => [1, c]) })
      yield draw('Lamps that are off do not count, whatever they are worth.', worth, { bad: [[0, 1], [0, 4]], gone: [[1, 1], [1, 4]] })
      yield draw('The lamps that are on are worth 16, 4 and 2. The answer is 22.', worth, { good: [0, 2, 3].flatMap((c) => [[0, c], [1, c]]), gone: [[1, 1], [1, 4]] })
    },
  },
  hidden: [
    { name: 'One lamp that is on', in: { head: [1] }, breaks: 'Doubling once more after the last lamp. A lamp with nobody to its right is worth 1, not 2.', catches: ['Doubles once more after the last lamp'] },
    { name: 'All lamps off', in: { head: [0, 0, 0, 0] }, breaks: 'Code that waits for the first lamp that is on, and never gets to one.' },
    { name: 'Off at the front', in: { head: [0, 0, 1, 0, 1, 1] }, breaks: 'Reading from the wrong end. Then the last lamp counts 32 and the two at the front count 1 and 2.', catches: ['Takes the first lamp for the one worth 1'] },
    { name: 'One on, seven off', in: { head: [1, 0, 0, 0, 0, 0, 0, 0] }, breaks: 'Doubling only at lamps that are on. Each lamp moves the ones before it up, also when it is off.', catches: ['Passes over lamps that are off', 'Takes the first lamp for the one worth 1'] },
    { name: 'The same from both sides', in: { head: [1, 1, 0, 1, 1] }, breaks: 'Reading the row as a number of our everyday system: this is 27, not 11,011.', catches: ['Reads the lamps as a decimal number'] },
    { name: '32 lamps, all on', in: { head: Array(32).fill(1) }, breaks: 'A signed number of 32 bits. All of its bits are set here, and that reads as −1.', catches: ['Counts in 32 bits'] },
    { name: '33 lamps, only the first on', in: { head: [1, ...Array(32).fill(0)] }, breaks: 'Any number of 32 bits, with or without a sign. The only bit falls out on the left and 0 is left.', catches: ['Counts in 32 bits'] },
    { name: 'Largest size, lamps by chance', size: 50, make: 'random', breaks: 'Keeping the running number in 32 bits although the result is given back in 64.', catches: ['Counts in 32 bits'] },
    { name: 'Largest size, all on', size: 50, make: (r, n) => ({ head: Array(n).fill(1) }), want: ({ head }) => 2 ** head.length - 1, breaks: 'Powers worked out with numbers that have a point and only 7 good digits. This result has 16 digits.', catches: ['Counts in 32 bits'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ head: r.ints(n, 0, 1) }),
  worst: (n) => ({ head: from(0, n).map((i) => (i + 1) % 2) }),

  approaches: [
    {
      id: 'worth-of-each-lamp',
      name: 'Find the worth of the first lamp',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks: one doubles a 1 for every lamp behind the first, the other adds and halves. With 50 lamps that is about 100 steps.',
      idea: [
        'The worth of a lamp is given from the right, but the walk begins on the left. So go through the row once only to find out what the first lamp is worth: start with 1 and double it for every lamp that follows.',
        'Then walk again. Add the worth of each lamp that is on, and halve the worth before going on to the next one.',
      ],
      right: 'A row of n lamps has n − 1 lamps behind the first one, so after the first walk `worth` is 1 doubled n − 1 times, which is what that lamp is worth. Halving at each step gives the next lamp its own worth, down to 1 for the last. So every lamp is added with exactly the worth the rule gives it.',
      use: 'When you also want to know what single lamps are worth. It follows the rule of the task word for word and is good for checking.',
      views: { row: { type: 'list', label: 'the lamps' }, sums: { type: 'row', label: 'what each lamp adds', index: false } },
      *steps({ head }) {
        const n = head.length, adds = head.map(() => '')
        let worth = 2 ** (n - 1), sum = 0
        yield { at: n === 1 ? [] : 'first', say: `${n === 1 ? 'No lamp follows' : `${lamps(n - 1)} ${n === 2 ? 'follows' : 'follow'}`} behind the first one. So 1 is doubled ${n === 2 ? 'once' : `${n - 1} times`}, and the first lamp is worth ${worth}.`, vars: { worth }, row: { cells: head, at: { node: 0 }, tone: { pair: from(1, n) } }, sums: { cells: adds } }
        for (let i = 0; i < n; i++) {
          if (head[i]) sum += worth
          adds[i] = head[i] ? worth : 0
          yield { at: head[i] ? ['add', 'on'] : 'add', say: head[i] ? `This lamp is worth ${worth} and it is on. The total is ${sum}.` : `This lamp would be worth ${worth}, but it is off. The total stays ${sum}.`, vars: { worth, total: sum }, row: { cells: head, at: { node: i }, tone: { kept: from(0, i), now: [i] } }, sums: { cells: adds, tone: { [head[i] ? 'good' : 'gone']: [i] } } }
          worth /= 2
        }
        yield { at: 'end', say: `The row is over. The number is ${sum}.`, vars: { total: sum }, row: { cells: head, tone: { kept: from(0, n) } }, sums: { cells: adds, tone: { good: from(0, n).filter((i) => head[i]) } } }
        return sum
      },
      code: {
        python: `
def lamp_number(head):
    worth, node = 1, head.next
    while node:
        worth *= 2              #@ first
        node = node.next        #@ first
    total, node = 0, head
    while node:
        if node.value:          #@ add
            total += worth      #@ on
        worth //= 2             #@ add
        node = node.next        #@ add
    return total                #@ end
`,
        js: `
function lampNumber(head) {
  let worth = 1, total = 0;
  for (let node = head.next; node; node = node.next) worth *= 2;  //@ first
  for (let node = head; node; node = node.next) {                 //@ add
    if (node.value) total += worth;                               //@ add on
    worth /= 2;                                                   //@ add
  }
  return total;                                                   //@ end
}
`,
        java: `
class Solution {
  static long lampNumber(ListNode head) {
    long worth = 1, total = 0;
    for (ListNode node = head.next; node != null; node = node.next) worth *= 2;  //@ first
    for (ListNode node = head; node != null; node = node.next) {                 //@ add
      if (node.value == 1) total += worth;                                       //@ add on
      worth /= 2;                                                                //@ add
    }
    return total;                                                                //@ end
  }
}
`,
        cpp: `
long long lampNumber(ListNode* head) {
  long long worth = 1, total = 0;
  for (ListNode* node = head->next; node; node = node->next) worth *= 2;  //@ first
  for (ListNode* node = head; node; node = node->next) {                  //@ add
    if (node->value) total += worth;                                      //@ add on
    worth /= 2;                                                           //@ add
  }
  return total;                                                           //@ end
}
`,
      },
    },
    {
      id: 'double-and-add',
      name: 'Double what you have, then add the lamp',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with one doubling and one addition for each lamp. Nothing is stored but the number itself.',
      idea: [
        'Pretend after every lamp that it was the last one. Then you always know the number that the row shows up to here.',
        'When another lamp appears on the right, every lamp before it has one more neighbour, so each of them is worth twice as much as before. The whole number doubles, and the new lamp adds its own 1 or 0.',
      ],
      right: 'After each lamp `number` is the right answer for the row read so far. For the first lamp this is its own value. A further lamp doubles the worth of all earlier ones, so it doubles their sum, and is worth 1 itself. So twice the old number plus the new lamp is right again, and after the last lamp it is the answer for the whole row.',
      use: 'Always here. It is also how a program reads a number typed in digit by digit: times ten there, times two here.',
      views: { row: { type: 'grid', look: 'table', label: 'lamps read so far and what they are worth' } },
      *steps({ head }) {
        const n = head.length, draw = (at, say, i, number, tone = {}) => ({ at, say, vars: { number }, row: { rows: [head.map((v, j) => (j <= i ? v : '?')), head.map((_, j) => (j <= i ? 2 ** (i - j) : ''))], left: ['lamp', 'worth'], tone } })
        const lit = (i) => from(0, i + 1).filter((j) => head[j]).flatMap((j) => [[0, j], [1, j]])
        yield draw('begin', 'No lamp is read yet, so the number is 0.', -1, 0)
        let number = 0
        for (let i = 0; i < n; i++) {
          const old = number
          number = 2 * number + head[i]
          const say = i === 0 ? `The first lamp is ${head[0] ? 'on' : 'off'}. If it were the only one, the number would be ${number}.` : `One more lamp: all before it are worth twice as much now. ${old} doubled is ${2 * old}, plus ${head[i]} makes ${number}.`
          yield draw('add', say, i, number, { good: lit(i).filter(([, j]) => j < i), now: [[0, i], [1, i]] })
        }
        yield draw('end', `No lamp follows. The ${n === 1 ? 'lamp shows' : `${n} lamps show`} ${number}.`, n - 1, number, { good: lit(n - 1) })
        return number
      },
      code: {
        python: `
def lamp_number(head):
    number = 0                            #@ begin
    while head:
        number = 2 * number + head.value  #@ add
        head = head.next                  #@ add
    return number                         #@ end
`,
        js: `
function lampNumber(head) {
  let number = 0;                                    //@ begin
  for (let node = head; node; node = node.next) {
    number = 2 * number + node.value;                //@ add
  }
  return number;                                     //@ end
}
`,
        java: `
class Solution {
  static long lampNumber(ListNode head) {
    long number = 0;                                 //@ begin
    for (ListNode node = head; node != null; node = node.next) {
      number = 2 * number + node.value;              //@ add
    }
    return number;                                   //@ end
  }
}
`,
        cpp: `
long long lampNumber(ListNode* head) {
  long long number = 0;                              //@ begin
  for (ListNode* node = head; node; node = node->next) {
    number = 2 * number + node->value;               //@ add
  }
  return number;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first lamp for the one worth 1',
      js: `
function lampNumber(head) {
  let worth = 1, total = 0;
  for (let node = head; node; node = node.next) {
    if (node.value) total += worth;
    worth *= 2;
  }
  return total;
}
`,
    },
    {
      name: 'Doubles once more after the last lamp',
      js: `
function lampNumber(head) {
  let number = 0;
  for (let node = head; node; node = node.next) number = (number + node.value) * 2;
  return number;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function lampNumber(head) {
  let number = 0;
  for (let node = head; node; node = node.next) number = (number << 1) | node.value;
  return number;
}
`,
    },
    {
      name: 'Passes over lamps that are off',
      js: `
function lampNumber(head) {
  let number = 0;
  for (let node = head; node; node = node.next) {
    if (node.value) number = 2 * number + 1;
  }
  return number;
}
`,
    },
    {
      name: 'Reads the lamps as a decimal number',
      js: `
function lampNumber(head) {
  let number = 0;
  for (let node = head; node; node = node.next) number = 10 * number + node.value;
  return number;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting with 1 on the left', text: 'It is tempting to give the first node the worth 1 and to double from there. But the walk starts with the lamp that is worth most. That way the row is read backwards.', wrong: 'Takes the first lamp for the one worth 1', shows: { head: [1, 0, 0] } },
    { title: 'A number type that is too small', text: 'In Java and C++ an `int` has 32 bits, and so have `<<` and `|` in JavaScript, also when the variable itself could hold more. From 32 lamps on the answer comes out negative or loses its highest lamps. Python does not have this limit.' },
    { title: 'Adding before doubling', text: 'With `(number + lamp) * 2` the last lamp is doubled as well, although nothing stands to its right. The result is exactly twice too large.', wrong: 'Doubles once more after the last lamp', shows: { head: [1, 1] } },
    { title: 'Doing nothing for a 0', text: 'A lamp that is off adds nothing, but it still takes a place. Everything before it has to be doubled all the same.', wrong: 'Passes over lamps that are off', shows: { head: [1, 0] } },
  ],
  questions: [
    { q: 'Do I need to know the length of the list?', a: 'Only when you work with the worth of each lamp. With double and add you never ask how many are still to come, so one walk is enough. That also works when the digits arrive one by one.' },
    { q: 'Why does a shift by one do the same as doubling?', a: 'In base two every place is worth twice the one to its right. Moving all bits one place to the left therefore doubles the number, and the free place on the right takes the new bit.' },
    { q: 'How would it work with decimal digits?', a: 'The same way with ten instead of two: `number = 10 * number + digit`. In base b the number is multiplied by b before the next digit is added.' },
    { q: 'What if the lowest digit came first?', a: 'Then the first node really is worth 1. Keep the worth of the current node in a variable and double it at each step, which also takes only one walk.' },
  ],
  related: ['add-numbers-written-as-lists', 'write-a-number-in-another-base'],
}
