const MOD = 1000003
const mod = (x) => ((x % MOD) + MOD) % MOD
const signed = (x) => (x < 0 ? `(${x})` : `${x}`).replace('-', '−')
const spoken = (x) => `${x}`.replace('-', '−')
// A table times a pair and a table times a table, remainders from 0 up
const pairTimes = (t, p) => [0, 1].map((r) => mod(t[r][0] * p[0] + t[r][1] * p[1]))
const PAIR = { type: 'row', label: 'left and right window', index: false }

export default {
  rank: 21012,
  title: 'One step as a small table',
  known: ['matrix times vector'],
  also: ['2 by 2 matrix', 'linear step applied many times', 'matrix power for beginners'],
  level: 'easy',
  sections: ['matrices', 'number-theory'],
  parts: { 'dp-advanced': 'partitions-and-recurrences', matrices: 'rotate-and-transform', 'number-theory': 'modular-arithmetic' },
  tags: ['matrix', 'maths', 'remainders'],
  topics: [],
  about: 'A toy has two windows with numbers and a crank. A table of four numbers says what one turn does. What stands there after many turns?',

  task: [
    'An old toy has two windows, and in each of them stands a number: `start` gives the left one and the right one. With each turn of the crank both change at the same time. `table` has two rows with two numbers, the first row for the left window and the second one for the right window. A row `[a, b]` means: the new number is `a` times the old left one plus `b` times the old right one.',
    'Return the two numbers after `turns` turns. They can get huge, and below 0 as well. So return for each window the remainder after dividing by 1,000,003, as a number from 0 to 1,000,002.',
  ],
  call: {
    name: 'afterTurns',
    takes: {
      table: { type: 'int[][]', label: 'What one turn does', min: -1000, max: 1000, least: 2, upTo: 2, most: 2 },
      start: { type: 'int[]', label: 'Left and right at the start', min: -1000, max: 1000, least: 2, upTo: 2, most: 2 },
      turns: { type: 'int', label: 'Turns', min: 0, max: 1000, most: 12 },
    },
    gives: 'int[]',
    valid: ({ table }) => (table.every((row) => row.length === 2) ? undefined : 'Each row of the table needs two numbers.'),
  },
  examples: [
    { in: { table: [[2, 1], [1, 3]], start: [1, 4], turns: 3 }, out: [95, 160], why: 'One turn: 2 · 1 + 1 · 4 = 6 on the left and 1 · 1 + 3 · 4 = 13 on the right. The next turns make 25 and 45, and then 95 and 160.' },
    { in: { table: [[0, 1], [1, 1]], start: [0, 1], turns: 6 }, out: [8, 13], why: 'The left window takes over the right number, and the right one shows the sum of both: 1 1, 1 2, 2 3, 3 5, 5 8, 8 13.' },
    { in: { table: [[1, -1], [0, 1]], start: [2, 5], turns: 1 }, out: [1000000, 5], why: '2 − 5 is −3. The remainder from 0 up is 1,000,003 − 3 = 1,000,000.' },
    { in: { table: [[4, 7], [9, 2]], start: [6, -1], turns: 0 }, out: [6, 1000002], why: 'Nobody turns the crank. Only the −1 has to be written as a remainder.' },
  ],
  limits: [
    { is: '0 to 1,000 turns', so: 'Turning the crank one turn at a time is fast enough here. With a billion turns you would need the second way.' },
    { is: 'Numbers from −1,000 to 1,000 in the table and at the start', so: 'The remainders go up to 1,000,002. Times 1,000 that still fits into an int, but the product of two remainders does not.' },
  ],
  hints: [
    'Both new numbers are made of the two old ones. So work out both before you write one of them down.',
    'Take the remainder after every turn. In most languages a number below 0 keeps its minus, then add 1,000,003 once.',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'what one turn does' }, pair: PAIR },
    *steps({ table, start }) {
      const one = pairTimes(table, start), two = pairTimes(table, one), three = pairTimes(table, two), head = { left: ['left', 'right'], top: ['left', 'right'] }
      yield { say: `The windows show ${start.join(' and ')}. The table says how the new numbers are made of the old ones.`, table: { rows: table, ...head }, pair: { cells: start } }
      yield { say: `New left number, from the first row: ${table[0][0]} · ${start[0]} + ${table[0][1]} · ${start[1]} = ${one[0]}.`, table: { rows: table, ...head, tone: { now: [[0, 0], [0, 1]] } }, pair: { cells: start, tone: { now: [0, 1] } } }
      yield { say: `New right number, from the second row and the same old pair: ${table[1][0]} · ${start[0]} + ${table[1][1]} · ${start[1]} = ${one[1]}. That was one turn.`, table: { rows: table, ...head, tone: { now: [[1, 0], [1, 1]] } }, pair: { cells: one } }
      yield { say: `The second turn makes ${two.join(' and ')}, the third one ${three.join(' and ')}. Return these two.`, table: { rows: table, ...head }, pair: { cells: three, tone: { good: [0, 1] } } }
    },
  },
  hidden: [
    { name: 'Left and right change places', in: { table: [[0, 1], [1, 0]], start: [3, 8], turns: 5 }, breaks: 'Writing down the new left number first and using it for the right one. Then one of the two numbers is lost.', catches: ['Uses the new left number for the right one'] },
    { name: 'Only the corner', in: { table: [[1, 5], [0, 1]], start: [0, 1], turns: 4 }, breaks: 'Reading the table by columns. The 5 belongs to the left window, and the right one never changes.', catches: ['Reads columns instead of rows', 'Puts the pair in the wrong order'] },
    { name: 'Two minus signs', in: { table: [[-1, 0], [0, -2]], start: [1, 1], turns: 3 }, breaks: 'A remainder with a minus. −1 and −8 have to come out as 1,000,002 and 999,995.', catches: ['Leaves a minus in front of the remainder', 'Adds the table up instead of multiplying'] },
    { name: 'Everything becomes 0', in: { table: [[0, 0], [0, 0]], start: [7, -7], turns: 2 }, breaks: 'A table of zeros is not one that changes nothing. After the first turn both windows show 0.' },
    { name: 'No turn at all', in: { table: [[3, 1], [4, 1]], start: [-5, 9], turns: 0 }, breaks: 'Turning at least once. And the −5 has to become a remainder although nothing is worked out.', catches: ['Leaves a minus in front of the remainder'] },
    { name: 'A hundred turns with small numbers', in: { table: [[1, 1], [1, 0]], start: [1, 0], turns: 100 }, breaks: 'Taking the remainder only at the end. The number has 21 digits by then, and most variables hold fewer.', catches: ['Takes the remainder only at the end'] },
    { name: 'Most turns, largest numbers', in: { table: [[1000, 999], [998, 1000]], start: [1000, 1000], turns: 1000 }, breaks: 'Products of two remainders in 32 bits, and numbers with thousands of digits.', catches: ['Takes the remainder only at the end', 'Reads columns instead of rows'] },
    { name: 'Most turns, up and down', in: { table: [[-1000, 7], [-3, 1000]], start: [-1000, 999], turns: 999 }, breaks: 'A minus that comes and goes. The remainder has to be brought above 0 at the end at the latest.', catches: ['Takes the remainder only at the end', 'Leaves a minus in front of the remainder'] },
  ],
  random: (r, n) => ({ table: [r.ints(2, n ? -1000 : -4, n ? 1000 : 9), r.ints(2, n ? -1000 : -4, n ? 1000 : 9)], start: r.ints(2, n ? -1000 : -5, n ? 1000 : 9), turns: n ? Math.min(1000, n) : r.int(0, 7) }),
  worst: (n) => ({ table: [[1000, 999], [998, 1000]], start: [1000, 1000], turns: Math.min(1000, n) }),

  approaches: [
    {
      id: 'turn-after-turn',
      name: 'Turn the crank again and again',
      time: 'O(t)', space: 'O(1)',
      growth: false,
      cost: 't is the number of turns. Each one takes four multiplications, two additions and two remainders. With 1,000 turns nobody notices that.',
      idea: [
        'Keep the two numbers of the windows. For each turn work out both new ones from the two old ones, and only then replace them.',
        'Take the remainder after every turn. That changes nothing in the end, because adding and multiplying give the same remainder whether you take it before or after.',
      ],
      right: 'After each turn the two variables hold what stands in the windows, as remainders. It is true at the start, and a turn does exactly what the table says.',
      use: 'For a few thousand turns, or when you want to see every step between.',
      views: { table: { type: 'grid', label: 'what one turn does' }, pair: PAIR },
      *steps({ table, start, turns }) {
        const grid = (tone) => ({ rows: table.map((row) => row.map(spoken)), left: ['left', 'right'], top: ['left', 'right'], tone })
        let [left, right] = start
        yield { at: 'start', say: `The windows show ${spoken(left)} and ${spoken(right)}. ${turns === 0 ? 'The crank is not turned.' : `The crank is turned ${turns === 1 ? 'once' : `${turns} times`}.`}`, vars: { turns }, table: grid({}), pair: { cells: [left, right].map(spoken) } }
        for (let turn = 1; turn <= turns; turn++) {
          const raw = table.map(([a, b]) => a * left + b * right), now = raw.map(mod)
          yield {
            at: 'turn',
            say: `Turn ${turn}. Left: ${signed(table[0][0])} · ${signed(left)} + ${signed(table[0][1])} · ${signed(right)} = ${spoken(raw[0])}. Right: ${signed(table[1][0])} · ${signed(left)} + ${signed(table[1][1])} · ${signed(right)} = ${spoken(raw[1])}.${raw.some((x, i) => x !== now[i]) ? ' The windows show the remainders.' : ''}`,
            vars: { left: now[0], right: now[1] }, table: grid({ now: [[0, 0], [0, 1]], pair: [[1, 0], [1, 1]] }), pair: { cells: now, tone: { now: [0], pair: [1] } },
          };
          [left, right] = now
        }
        const answer = [mod(left), mod(right)]
        yield { at: 'end', say: `Return ${answer.join(' and ')}.`, vars: { left: answer[0], right: answer[1] }, table: grid({}), pair: { cells: answer, tone: { good: [0, 1] } } }
        return answer
      },
      code: {
        python: `
def after_turns(table, start, turns):
    (a, b), (c, d) = table
    left, right = start                        #@ start
    for _ in range(turns):
        left, right = (a * left + b * right) % 1000003, (c * left + d * right) % 1000003   #@ turn
    return [left % 1000003, right % 1000003]   #@ end
`,
        js: `
function afterTurns(table, start, turns) {
  const [[a, b], [c, d]] = table, m = 1000003;
  let [left, right] = start;                   //@ start
  for (let turn = 0; turn < turns; turn++) {
    [left, right] = [(a * left + b * right) % m, (c * left + d * right) % m];   //@ turn
  }
  return [((left % m) + m) % m, ((right % m) + m) % m];   //@ end
}
`,
        java: `
class Solution {
  static int[] afterTurns(int[][] table, int[] start, int turns) {
    long m = 1000003, left = start[0], right = start[1];   //@ start
    for (int turn = 0; turn < turns; turn++) {
      long next = (table[0][0] * left + table[0][1] * right) % m;
      right = (table[1][0] * left + table[1][1] * right) % m;   //@ turn
      left = next;
    }
    return new int[] {(int) ((left % m + m) % m), (int) ((right % m + m) % m)};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> afterTurns(vector<vector<int>>& table, vector<int>& start, int turns) {
  long long m = 1000003, left = start[0], right = start[1];   //@ start
  for (int turn = 0; turn < turns; turn++) {
    long long next = (table[0][0] * left + table[0][1] * right) % m;
    right = (table[1][0] * left + table[1][1] * right) % m;   //@ turn
    left = next;
  }
  return {(int)((left % m + m) % m), (int)((right % m + m) % m)};   //@ end
}
`,
      },
    },
    {
      id: 'table-times-table',
      name: 'Make a table for many turns at once',
      time: 'O(log t)', space: 'O(1)',
      growth: false,
      cost: 't is the number of turns. Each round halves it, so 1,000 turns take 10 rounds and a billion take 30. A round needs twelve multiplications for the two products of tables.',
      idea: [
        'Two turns can be written as one table as well. Its rows say how the numbers after two turns are made of the first ones. You get it by multiplying the table by itself: row times column, four times.',
        'Multiply this one by itself, and you have the table for four turns, then for eight, and so on. Together these tables make any number of turns: 13 turns are 8 + 4 + 1.',
        'So go through the turns in base two. If the last digit is 1, apply the table of this size to the pair. Then double the table and drop the digit.',
      ],
      right: 'Every turn is the same step, so it does not matter in which groups the turns are done. The table of a group gives the same pair as its turns one by one, and the groups together have as many turns as asked for.',
      use: 'This is the first step to rows of numbers that are asked for a billion places further on. Any rule that makes new numbers by multiplying and adding old ones can be written as a table.',
      views: { table: { type: 'grid', label: 'the table for this many turns' }, pair: PAIR },
      *steps({ table, start, turns }) {
        let now = table.map((row) => row.map(mod)), pair = start.map(mod), left = turns, size = 1
        const minus = [...table.flat(), ...start].some((x) => x < 0), grid = (tone) => ({ rows: now, left: ['left', 'right'], top: ['left', 'right'], tone })
        yield { at: 'start', say: `The table for 1 turn. ${turns} ${turns === 1 ? 'turn is' : 'turns are'} still to do.${minus ? ' Numbers below 0 are written as remainders from the beginning.' : ''}`, vars: { turns }, table: grid({}), pair: { cells: pair } }
        while (left) {
          if (left & 1) {
            const old = pair
            pair = pairTimes(now, pair)
            yield { at: ['odd'], say: `${left} is odd, so the table for ${size} ${size === 1 ? 'turn' : 'turns'} is used: ${old.join(' and ')} become ${pair.join(' and ')}.`, vars: { turns: left }, table: grid({ pair: [[0, 0], [0, 1], [1, 0], [1, 1]] }), pair: { cells: pair, tone: { now: [0, 1] } } }
          }
          left >>= 1
          const before = now
          now = now.map((row) => [0, 1].map((c) => Number((BigInt(row[0]) * BigInt(before[0][c]) + BigInt(row[1]) * BigInt(before[1][c])) % BigInt(MOD))))
          size *= 2
          yield { at: 'double', say: `The table times itself does ${size} turns at once. Top left: ${before[0][0]} · ${before[0][0]} + ${before[0][1]} · ${before[1][0]}. ${left ? `${left} such ${left === 1 ? 'step is' : 'steps are'} left.` : 'But nothing is left to do.'}`, vars: { turns: left }, table: grid({ now: [[0, 0], [0, 1], [1, 0], [1, 1]] }), pair: { cells: pair } }
        }
        yield { at: 'end', say: `Return ${pair.join(' and ')}.`, vars: { turns: 0 }, table: grid({}), pair: { cells: pair, tone: { good: [0, 1] } } }
        return pair
      },
      code: {
        python: `
def after_turns(table, start, turns):
    m = 1000003
    (a, b), (c, d) = table
    left, right = start                        #@ start
    while turns:
        if turns % 2 == 1:
            left, right = (a * left + b * right) % m, (c * left + d * right) % m   #@ odd
        a, b, c, d = ((a * a + b * c) % m, (a * b + b * d) % m,
                      (c * a + d * c) % m, (c * b + d * d) % m)   #@ double
        turns //= 2
    return [left % m, right % m]               #@ end
`,
        js: `
function afterTurns(table, start, turns) {
  const m = 1000003, whole = (x) => ((x % m) + m) % m;
  let [a, b, c, d] = table.flat().map(whole);
  let [left, right] = start.map(whole);        //@ start
  while (turns) {
    if (turns % 2 === 1) {
      [left, right] = [(a * left + b * right) % m, (c * left + d * right) % m];   //@ odd
    }
    const [top, low] = [(a * b + b * d) % m, (c * a + d * c) % m];
    [a, b, c, d] = [(a * a + b * c) % m, top, low, (c * b + d * d) % m];   //@ double
    turns = Math.floor(turns / 2);
  }
  return [left, right];                        //@ end
}
`,
        java: `
class Solution {
  static int[] afterTurns(int[][] table, int[] start, int turns) {
    long m = 1000003, left = start[0], right = start[1];   //@ start
    long a = table[0][0], b = table[0][1], c = table[1][0], d = table[1][1];
    while (turns > 0) {
      if (turns % 2 == 1) {
        long next = (a * left + b * right) % m;
        right = (c * left + d * right) % m;    //@ odd
        left = next;
      }
      long top = (a * b + b * d) % m, low = (c * a + d * c) % m, mixed = b * c % m;
      a = (a * a + mixed) % m;                 //@ double
      d = (d * d + mixed) % m;
      b = top;
      c = low;
      turns /= 2;
    }
    return new int[] {(int) ((left % m + m) % m), (int) ((right % m + m) % m)};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> afterTurns(vector<vector<int>>& table, vector<int>& start, int turns) {
  long long m = 1000003, left = start[0], right = start[1];   //@ start
  long long a = table[0][0], b = table[0][1], c = table[1][0], d = table[1][1];
  while (turns > 0) {
    if (turns % 2 == 1) {
      long long next = (a * left + b * right) % m;
      right = (c * left + d * right) % m;      //@ odd
      left = next;
    }
    long long top = (a * b + b * d) % m, low = (c * a + d * c) % m, mixed = b * c % m;
    a = (a * a + mixed) % m;                   //@ double
    d = (d * d + mixed) % m;
    b = top;
    c = low;
    turns /= 2;
  }
  return {(int)((left % m + m) % m), (int)((right % m + m) % m)};   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Uses the new left number for the right one',
      js: `
function afterTurns(table, start, turns) {
  const [[a, b], [c, d]] = table, m = 1000003;
  let [left, right] = start;
  for (let turn = 0; turn < turns; turn++) {
    left = (a * left + b * right) % m;
    right = (c * left + d * right) % m;
  }
  return [((left % m) + m) % m, ((right % m) + m) % m];
}
`,
    },
    {
      name: 'Reads columns instead of rows',
      js: `
function afterTurns(table, start, turns) {
  const [[a, c], [b, d]] = table, m = 1000003;
  let [left, right] = start;
  for (let turn = 0; turn < turns; turn++) {
    [left, right] = [(a * left + b * right) % m, (c * left + d * right) % m];
  }
  return [((left % m) + m) % m, ((right % m) + m) % m];
}
`,
    },
    {
      name: 'Puts the pair in the wrong order',
      js: `
function afterTurns(table, start, turns) {
  const [[a, b], [c, d]] = table, m = 1000003;
  let [right, left] = start;
  for (let turn = 0; turn < turns; turn++) {
    [left, right] = [(a * left + b * right) % m, (c * left + d * right) % m];
  }
  return [((right % m) + m) % m, ((left % m) + m) % m];
}
`,
    },
    {
      name: 'Leaves a minus in front of the remainder',
      js: `
function afterTurns(table, start, turns) {
  const [[a, b], [c, d]] = table, m = 1000003;
  let [left, right] = start;
  for (let turn = 0; turn < turns; turn++) {
    [left, right] = [(a * left + b * right) % m, (c * left + d * right) % m];
  }
  return [left % m, right % m];
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function afterTurns(table, start, turns) {
  const [[a, b], [c, d]] = table, m = 1000003;
  let [left, right] = start;
  for (let turn = 0; turn < turns; turn++) {
    [left, right] = [a * left + b * right, c * left + d * right];
  }
  return [((left % m) + m) % m, ((right % m) + m) % m];
}
`,
    },
    {
      name: 'Adds the table up instead of multiplying',
      js: `
function afterTurns(table, start, turns) {
  const m = 1000003, [[a, b], [c, d]] = table.map((row) => row.map((x) => x * turns));
  const [left, right] = start;
  const pair = turns ? [a * left + b * right, c * left + d * right] : start;
  return pair.map((x) => ((x % m) + m) % m);
}
`,
    },
  ],
  mistakes: [
    { title: 'One after the other', text: 'If you overwrite the left number first, the second row already works with the new one. Both rows have to see the old pair, so keep the new left number aside until both are done.', wrong: 'Uses the new left number for the right one', shows: { table: [[1, 1], [1, 0]], start: [1, 1], turns: 1 } },
    { title: 'Rows and columns', text: 'A row belongs to the window that gets a new number, a column to the window the number comes from. Try it with a table that has a single 1 outside the corner from top left to bottom right, and you see at once which way you read.', wrong: 'Reads columns instead of rows', shows: { table: [[1, 2], [0, 1]], start: [1, 1], turns: 1 } },
    { title: 'Remainders below 0', text: 'In JavaScript, Java and C++ the remainder of −3 keeps its minus. Add 1,000,003 and take the remainder again. In Python it comes out right by itself.', wrong: 'Leaves a minus in front of the remainder', shows: { table: [[0, -1], [1, 0]], start: [1, 1], turns: 1 } },
    { title: 'Three turns are not three times the table', text: 'Two turns mean: do it, and then do it again with what came out. That is the table times itself, not the table plus itself.', wrong: 'Adds the table up instead of multiplying', shows: { table: [[2, 0], [0, 1]], start: [1, 1], turns: 3 } },
  ],
  questions: [
    { q: 'Why write a rule as a table at all?', a: 'Because tables can be multiplied. A rule only tells the next step, but the table of a rule times itself tells the step after next, and so on. That way you get a billion steps ahead in 30 rounds.' },
    { q: 'Does the order matter when tables are multiplied?', a: 'In general, yes. First turning by one table and then by another is not the same as the other way round. Here all turns use the same table, so there is only one order.' },
    { q: 'How do I write “each number is 3 times the last plus 2 times the one before” as a table?', a: 'Keep the last number on the left and the one before on the right. The first row is 3 and 2, because it makes the new number. The second row is 1 and 0, because the last number only moves on to the right.' },
    { q: 'What does the table look like that changes nothing?', a: 'It has 1 from top left to bottom right and 0 elsewhere. This is what you begin with if you want to collect the table of all turns first and apply it to the pair at the very end.' },
  ],
  related: ['a-very-long-staircase', 'a-rule-with-many-terms-a-billion-steps-on', 'numbers-without-two-ones-side-by-side'],
}
