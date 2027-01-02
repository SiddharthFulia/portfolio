const text = (x) => `${x}`.replace('-', '−')
// The places two numbers need in base two. With a minus there is one more in front, and it counts below zero.
function placesOf(...numbers) {
  const most = Math.max(...numbers.map((x) => (x < 0 ? -x - 1 : x))), width = Math.max(1, most.toString(2).length) + (numbers.some((x) => x < 0) ? 1 : 0)
  return Array.from({ length: Math.min(32, width) }, (_, k) => Math.min(32, width) - 1 - k)
}
const pairOf = (cells, a, b, places, minus, tone = {}) => ({
  rows: [cells[a], cells[b]].map((x) => places.map((p) => (x >> p) & 1)),
  top: places.map((p, k) => (places.length > 9 ? '' : text(k === 0 && minus ? -(2 ** p) : 2 ** p))),
  left: [`cell ${a}`, `cell ${b}`], tone,
})

export default {
  rank: 27003,
  title: 'Swap places without a third one',
  known: ['XOR swap'],
  also: ['swap two numbers without a temporary variable', 'swap with xor', 'exchange values in place', 'swap without temp'],
  level: 'easy',
  sections: ['arrays'],
  parts: { bits: 'xor', arrays: 'rearrange-in-place' },
  tags: ['bit tricks', 'simulation'],
  topics: ['arrays'],
  about: 'A tiny chip has memory for its row of numbers and for nothing else. Two of them can change places all the same.',

  task: [
    'The chip in a toy has a row of memory cells, numbered from 0. In each cell stands one whole number, and there is no other place where the chip could keep one. These numbers are the list `cells`.',
    'Each entry `[a, b]` of `orders` says: what stands in cell a and what stands in cell b change places. The orders are carried out one after the other. a and b may be the same cell, and then nothing changes.',
    'Return the row after the last order. Try to do it as the chip has to, without a variable that holds a number from the row. Nobody can check that from the answer, so every right row counts.',
  ],
  call: {
    name: 'swapPlaces',
    takes: {
      cells: { type: 'int[]', label: 'Numbers in the cells', min: -2147483648, max: 2147483647, least: 1, upTo: 100000, most: 6 },
      orders: { type: 'int[][]', label: 'Orders [a, b]', min: 0, max: 99999, least: 1, upTo: 100000, most: 4, width: 2 },
    },
    gives: 'int[]',
    valid: ({ cells, orders }) => {
      if (orders.some((order) => order.length !== 2)) return 'An order names two cells.'
      if (orders.some((order) => order.some((cell) => cell >= cells.length))) return `The cells have the numbers 0 to ${cells.length - 1}.`
    },
  },
  examples: [
    { in: { cells: [6, 11, 3, 5], orders: [[0, 1], [2, 2], [3, 1]] }, out: [11, 5, 3, 6], why: 'First the 6 and the 11 change places. The second order names cell 2 twice, so the 3 stays. Then the 5 from cell 3 and the 6, which stands in cell 1 by now, change places.' },
    { in: { cells: [9, 9], orders: [[1, 0]] }, out: [9, 9], why: 'The two numbers are equal, so the row looks as before. The cells are different ones all the same.' },
    { in: { cells: [-4, 7, 0], orders: [[0, 2], [1, 2], [0, 2]] }, out: [7, -4, 0], why: 'The row becomes 0, 7, −4, then 0, −4, 7, and then 7, −4, 0.' },
  ],
  limits: [
    { is: '1 to 100,000 cells', so: 'Copying the whole row for every order would move up to 10 billion numbers. Change only the two cells.' },
    { is: '1 to 100,000 orders', so: 'A handful of steps for each order is plenty of room.' },
    { is: 'Each number between -2,147,483,648 and 2,147,483,647', so: 'That is all a 32-bit number with a sign can hold. XOR never leaves this range. A sum of two numbers does.' },
  ],
  hints: [
    'If you write the 11 into cell 0 at once, the 6 is gone. What could you write there instead, so that both can still be found?',
    'Write 6 and 11 in base two, one below the other, and mark the places where they differ. What happens to the 11 if you turn over exactly these places?',
    'Put the XOR of both into the first cell. One more XOR makes the second cell right, and one more the first. Now think it through for an order that names the same cell twice.',
  ],
  asks: {
    views: { cells: { type: 'row', label: 'cells' } },
    *steps() {
      yield { say: 'Four cells with the numbers 6, 11, 3 and 5. The chip has no fifth one.', cells: { cells: [6, 11, 3, 5] } }
      yield { say: 'Order [0, 1]: what stands in cell 0 and in cell 1 has to change places.', cells: { cells: [6, 11, 3, 5], tone: { now: [0, 1] } } }
      yield { say: 'Just writing the 11 into cell 0 does not work. The 6 is lost then.', cells: { cells: [11, 11, 3, 5], tone: { bad: [0, 1] } } }
      yield { say: 'This is how it should look after the first order.', cells: { cells: [11, 6, 3, 5], tone: { good: [0, 1] } } }
      yield { say: 'Order [2, 2] names one cell twice. The 3 stays where it is.', cells: { cells: [11, 6, 3, 5], tone: { now: [2] } } }
      yield { say: 'Order [3, 1]: the 5 and the 6 change places. Return [11, 5, 3, 6].', cells: { cells: [11, 5, 3, 6], tone: { good: [1, 3] } } }
    },
  },
  hidden: [
    { name: 'One cell, named twice', in: { cells: [5], orders: [[0, 0]] }, breaks: 'Using XOR without a look at the order. 5 XOR 5 is 0, and the number that was there cannot be found again.', catches: ['Forgets that both can be the same cell'] },
    { name: 'The same cell between two swaps', in: { cells: [12, 1, 6], orders: [[0, 1], [1, 1], [1, 2]] }, breaks: 'The same mistake in the middle of the work. The 12 becomes 0 in cell 1, and then this 0 is passed on.', catches: ['Forgets that both can be the same cell'] },
    { name: 'A zero changes places', in: { cells: [8, 0], orders: [[0, 1]] }, breaks: 'Stopping after two of the three steps. 8 XOR 0 is still 8, so the 8 stands in both cells then.', catches: ['Leaves out the third step'] },
    { name: 'Two equal numbers', in: { cells: [7, 7, 2], orders: [[0, 1], [1, 2]] }, breaks: 'Stopping after two steps as well. 7 XOR 7 is 0, and without the third step this 0 stays in the first cell.', catches: ['Leaves out the third step'] },
    { name: 'There and back again', in: { cells: [4, 9], orders: [[0, 1], [1, 0]] }, breaks: 'Reading from the row as it was at the start. The second order has to find what the first one has left.', catches: ['Always reads the row from the start'] },
    { name: 'One number walks to the end', in: { cells: [10, 1, 2, 3], orders: [[0, 1], [1, 2], [2, 3]] }, breaks: 'Copying one number over the other. Each order makes a second copy, and in the end other numbers are missing.', catches: ['Copies one over the other', 'Always reads the row from the start'] },
    { name: 'Below zero', in: { cells: [-6, 2], orders: [[0, 1]] }, breaks: 'Reading the 32 places without a sign, as `>>> 0` does in JavaScript. Then −6 becomes 4,294,967,290.', catches: ['Loses the minus sign'] },
    { name: 'All places are ones', in: { cells: [0, -1, 1], orders: [[1, 0], [0, 2]] }, breaks: 'The sign once more: −1 is written with 32 ones in base two, and without a sign that is the largest number of all.', catches: ['Loses the minus sign'] },
    { name: 'The smallest and the largest', in: { cells: [2147483647, -2147483648, 2147483646], orders: [[0, 2], [0, 1]] }, breaks: 'Adding and subtracting in place of XOR. The first order takes two numbers whose sum needs more than 32 bits, and C++ promises nothing then.', catches: ['Loses the minus sign'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Anything that goes wrong only now and then. Some of the orders name one cell twice, and there are numbers of every size.', catches: ['Loses the minus sign', 'Leaves out the third step', 'Copies one over the other', 'Always reads the row from the start'] },
    { name: 'Largest size, every third names one cell', size: 100000, make: (r, n) => ({ cells: r.ints(n, -2147483648, 2147483647), orders: r.list(n, (i) => { const a = r.int(0, n - 1); return [a, i % 3 ? r.int(0, n - 1) : a] }) }), breaks: 'XOR of a cell with itself. Tens of thousands of numbers turn into 0 one after the other.', catches: ['Forgets that both can be the same cell', 'Copies one over the other'] },
    { name: 'Largest size, one number walks along', size: 100000, make: (r, n) => ({ cells: Array.from({ length: n }, (_, i) => i - 50000), orders: Array.from({ length: n }, (_, i) => [i % n, (i + 1) % n]) }), breaks: 'Any order that is not carried out on the row as it stands. The first number goes through all cells and comes back to the first.', catches: ['Always reads the row from the start', 'Copies one over the other'] },
  ],
  random: (r, n) => {
    const many = n || r.int(1, 5), low = r.chance(0.3) ? -9 : 0
    return { cells: n ? r.ints(many, -2147483648, 2147483647) : r.ints(many, low, 15), orders: r.list(n || r.int(1, 4), () => [r.int(0, many - 1), r.int(0, many - 1)]) }
  },
  worst: (n) => ({ cells: Array.from({ length: n }, (_, i) => i * 7), orders: Array.from({ length: n }, (_, i) => [i, n - 1 - i]) }),

  approaches: [
    {
      id: 'lay-one-aside',
      name: 'Lay one number aside',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number of orders. Each one reads two cells and writes two, however long the row is: 200,000 writes for 100,000 orders. One more number is kept.',
      idea: [
        'To change the contents of two glasses you take a third, empty one. Here the same helps: lay the number of cell a aside, in a variable.',
        'Now cell a may be written over. It gets the number of cell b, and cell b gets the one that was laid aside.',
      ],
      right: 'Writing into a cell destroys what was in it. When cell a is written, its old number is safe in the variable. When cell b is written, its old number stands in cell a already. So nothing is lost at any moment. And if both are the same cell, the number is laid aside and put back.',
      use: 'In every normal program. It is the clearest way, it works for texts and any other things too, and one variable costs nothing.',
      views: { cells: { type: 'row', label: 'cells' }, aside: { type: 'row', label: 'laid aside', index: false } },
      *steps({ cells, orders }) {
        cells = [...cells]
        yield { at: [], say: `${cells.length === 1 ? 'One cell' : `${cells.length} cells`} and one more place, which is empty at first.`, vars: {}, cells: { cells: [...cells] }, aside: { cells: [''] } }
        for (const [a, b] of orders) {
          const kept = cells[a]
          yield { at: 'keep', say: `Order [${a}, ${b}]: lay the ${text(kept)} from cell ${a} aside, so that this cell may be written over.`, vars: { a, b, kept }, cells: { cells: [...cells], tone: { now: [a] } }, aside: { cells: [kept], tone: { now: [0] } } }
          cells[a] = cells[b]
          cells[b] = kept
          yield { at: ['take', 'back'], say: a === b ? `Both are cell ${a}. The ${text(kept)} goes back to where it was.` : `Cell ${a} gets the ${text(cells[a])} from cell ${b}, and cell ${b} gets the ${text(kept)} that was laid aside.`, vars: { a, b, kept }, cells: { cells: [...cells], tone: { good: a === b ? [a] : [a, b] } }, aside: { cells: [kept], tone: { gone: [0] } } }
        }
        yield { at: 'end', say: 'All orders are carried out.', vars: {}, cells: { cells: [...cells] }, aside: { cells: [''] } }
        return cells
      },
      code: {
        python: `
def swap_places(cells, orders):
    for a, b in orders:
        kept = cells[a]        #@ keep
        cells[a] = cells[b]    #@ take
        cells[b] = kept        #@ back
    return cells               #@ end
`,
        js: `
function swapPlaces(cells, orders) {
  for (const [a, b] of orders) {
    const kept = cells[a];     //@ keep
    cells[a] = cells[b];       //@ take
    cells[b] = kept;           //@ back
  }
  return cells;                //@ end
}
`,
        java: `
class Solution {
  static int[] swapPlaces(int[] cells, int[][] orders) {
    for (int[] order : orders) {
      int a = order[0], b = order[1];
      int kept = cells[a];     //@ keep
      cells[a] = cells[b];     //@ take
      cells[b] = kept;         //@ back
    }
    return cells;              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> swapPlaces(vector<int> cells, const vector<vector<int>>& orders) {
  for (const auto& order : orders) {
    int a = order[0], b = order[1];
    int kept = cells[a];       //@ keep
    cells[a] = cells[b];       //@ take
    cells[b] = kept;           //@ back
  }
  return cells;                //@ end
}
`,
      },
    },
    {
      id: 'three-times-xor',
      name: 'Three times XOR, and nothing laid aside',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each order takes one comparison and three XORs, so at most 300,000 of them for 100,000 orders. No number is kept outside the row.',
      idea: [
        'XOR of two numbers has a one at every place where they differ in base two, and a zero where they agree. So it is a note of the difference. If you turn over exactly these places in one of the numbers, you get the other one.',
        'Write this note into cell a. Then XOR cell b with it: the old number of a comes out. At last XOR cell a, the note, with the new cell b: the old number of b comes out.',
        'If both are the same cell, there is no second number that could bring the first one back. Look for that before, and do nothing.',
      ],
      right: 'Call the old numbers x and y. Cell a holds x ^ y after the first step. Cell b becomes y ^ (x ^ y), and because y ^ y is 0, that is x. Cell a becomes (x ^ y) ^ x, which is y in the same way. This needs two different cells, but not two different numbers: for x = y the note is 0, and turning over nothing is right.',
      use: 'When there really is no room, as in very small chips, and to understand what XOR does. In a normal program the variable is easier to read and not slower.',
      views: { cells: { type: 'row', label: 'cells' }, pair: { type: 'grid', label: 'both cells in base two' } },
      *steps({ cells, orders }) {
        cells = [...cells]
        const [p, q] = orders.find(([a, b]) => a !== b) ?? orders[0]
        yield { at: [], say: p === q ? 'The row at the start. The only orders name one cell twice.' : `The row at the start, and below it the cells of the first swap, ${p} and ${q}, in base two.`, vars: {}, cells: { cells: [...cells] }, pair: pairOf(cells, p, q, placesOf(cells[p], cells[q]), cells[p] < 0 || cells[q] < 0) }
        for (const [a, b] of orders) {
          if (a === b) {
            yield { at: 'same', say: `Order [${a}, ${b}] names cell ${a} twice. ${text(cells[a])} XOR ${text(cells[a])} would be 0, so leave it alone.`, vars: { a, b }, cells: { cells: [...cells], tone: { kept: [a] } }, pair: pairOf(cells, a, a, placesOf(cells[a]), cells[a] < 0) }
            continue
          }
          const x = cells[a], y = cells[b], places = placesOf(x, y), minus = x < 0 || y < 0, note = x ^ y
          const differ = places.flatMap((place, k) => ((note >> place) & 1 ? [k] : []))
          const draw = (at, say, row, tone) => ({ at, say, vars: { a, b }, cells: { cells: [...cells], tone: { now: [row ? b : a] } }, pair: pairOf(cells, a, b, places, minus, { [tone]: differ.map((k) => [row, k]) }) })
          cells[a] = note
          yield draw(['same', 'note'], `Cell ${a} gets ${text(x)} XOR ${text(y)} = ${text(note)}. ${differ.length ? 'Its ones mark the places where the two numbers differ.' : 'The two numbers differ nowhere.'}`, 0, 'pair')
          cells[b] = x
          yield draw('second', differ.length ? `Cell ${b}: ${text(y)} XOR ${text(note)}. At the marked places its digits turn over, and it becomes ${text(x)}.` : `Cell ${b}: ${text(y)} XOR 0 turns nothing over. It stays ${text(y)}.`, 1, 'good')
          cells[a] = y
          yield draw('third', `Cell ${a}: ${text(note)} XOR ${text(x)} = ${text(y)}. ${differ.length ? 'Both have changed places.' : 'The number is back.'}`, 0, 'good')
        }
        yield { at: 'end', say: 'All orders are carried out, and no number ever stood outside the row.', vars: {}, cells: { cells: [...cells] } }
        return cells
      },
      code: {
        python: `
def swap_places(cells, orders):
    for a, b in orders:
        if a != b:                 #@ same
            cells[a] ^= cells[b]   #@ note
            cells[b] ^= cells[a]   #@ second
            cells[a] ^= cells[b]   #@ third
    return cells                   #@ end
`,
        js: `
function swapPlaces(cells, orders) {
  for (const [a, b] of orders) {
    if (a !== b) {                 //@ same
      cells[a] ^= cells[b];        //@ note
      cells[b] ^= cells[a];        //@ second
      cells[a] ^= cells[b];        //@ third
    }
  }
  return cells;                    //@ end
}
`,
        java: `
class Solution {
  static int[] swapPlaces(int[] cells, int[][] orders) {
    for (int[] order : orders) {
      int a = order[0], b = order[1];
      if (a != b) {                //@ same
        cells[a] ^= cells[b];      //@ note
        cells[b] ^= cells[a];      //@ second
        cells[a] ^= cells[b];      //@ third
      }
    }
    return cells;                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> swapPlaces(vector<int> cells, const vector<vector<int>>& orders) {
  for (const auto& order : orders) {
    int a = order[0], b = order[1];
    if (a != b) {                  //@ same
      cells[a] ^= cells[b];        //@ note
      cells[b] ^= cells[a];        //@ second
      cells[a] ^= cells[b];        //@ third
    }
  }
  return cells;                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets that both can be the same cell',
      js: `
function swapPlaces(cells, orders) {
  const row = [...cells];
  for (const [a, b] of orders) {
    row[a] ^= row[b];
    row[b] ^= row[a];
    row[a] ^= row[b];
  }
  return row;
}
`,
    },
    {
      name: 'Copies one over the other',
      js: `
function swapPlaces(cells, orders) {
  const row = [...cells];
  for (const [a, b] of orders) {
    row[a] = row[b];
    row[b] = row[a];
  }
  return row;
}
`,
    },
    {
      name: 'Leaves out the third step',
      js: `
function swapPlaces(cells, orders) {
  const row = [...cells];
  for (const [a, b] of orders) {
    if (a === b) continue;
    row[a] ^= row[b];
    row[b] ^= row[a];
  }
  return row;
}
`,
    },
    {
      name: 'Always reads the row from the start',
      js: `
function swapPlaces(cells, orders) {
  const row = [...cells];
  for (const [a, b] of orders) {
    row[a] = cells[b];
    row[b] = cells[a];
  }
  return row;
}
`,
    },
    {
      name: 'Loses the minus sign',
      js: `
function swapPlaces(cells, orders) {
  const row = [...cells];
  for (const [a, b] of orders) {
    if (a === b) continue;
    row[a] = (row[a] ^ row[b]) >>> 0;
    row[b] = (row[b] ^ row[a]) >>> 0;
    row[a] = (row[a] ^ row[b]) >>> 0;
  }
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'One cell with two names', text: 'If a and b are the same cell, the first XOR sets it to 0, and from 0 nothing leads back. Compare the two places, not the two numbers: equal numbers in different cells do no harm.', wrong: 'Forgets that both can be the same cell', shows: { cells: [6, 3], orders: [[1, 1]] } },
    { title: 'Writing over a number that is still needed', text: 'After `cells[a] = cells[b]` both cells hold the same number, and the next line can only copy it back. Either one number is laid aside first, or the first step writes something that still contains both.', wrong: 'Copies one over the other', shows: { cells: [2, 13], orders: [[0, 1]] } },
    { title: 'Stopping when one cell is right', text: 'After two steps cell b is finished, but cell a still holds the note of the difference. Only the third XOR turns it into a number of the row again.', wrong: 'Leaves out the third step', shows: { cells: [5, 12], orders: [[0, 1]] } },
    { title: 'Working on two rows at once', text: 'If you read from the row as it came in and write into a copy, the second order does not see the first. Read and write the same row.', wrong: 'Always reads the row from the start', shows: { cells: [1, 2, 3], orders: [[0, 1], [1, 2]] } },
  ],
  questions: [
    { q: 'Can I add and subtract instead of using XOR?', a: 'Yes, with x + y in the first cell as the note. But the sum can be too large for 32 bits. Java then goes round in a circle and comes back right, in C++ the result is not defined. And one cell with two names becomes 0 here too.' },
    { q: 'Is the swap with XOR faster than the one with a variable?', a: 'No. The three steps have to wait for each other, while the processor keeps the variable in a register that costs nothing. XOR saves room, not time.' },
    { q: 'How do I swap two values in Python or JavaScript?', a: 'Python has `x, y = y, x`, and JavaScript `[x, y] = [y, x]`. Both lay the values aside without showing it. C++ has `std::swap`.' },
    { q: 'What does XOR do with negative numbers?', a: 'It works on the 32 places as they are stored, and the place of the sign is one of them. So the same three steps are right. In the picture the first place counts below zero when a negative number takes part.' },
  ],
  related: ['switch-one-lamp-of-a-number', 'number-without-a-partner', 'two-numbers-without-a-partner', 'turn-the-bits-of-a-number', 'fewest-swaps-to-sort'],
}
