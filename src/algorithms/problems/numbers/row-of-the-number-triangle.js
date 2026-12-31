const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const ways = (row, slot) => (slot === 0 || slot === row ? 1 : ways(row - 1, slot - 1) + ways(row - 1, slot))

// The board: place `slot` of row `row` is one node, with a line to each of the two places below it
const node = (row, slot) => (row * (row + 1)) / 2 + slot
const board = (n) => {
  const places = range(0, n + 1).flatMap((row) => range(0, row + 1).map((slot) => [row, slot]))
  return {
    places,
    edges: places.filter(([row]) => row < n).flatMap(([row, slot]) => [[node(row, slot), node(row + 1, slot)], [node(row, slot), node(row + 1, slot + 1)]]),
    pos: places.map(([row, slot]) => [slot - row / 2, row * 0.8]),
  }
}

export default {
  rank: 388,
  title: 'One row of the number triangle',
  known: ["Pascal's triangle", 'binomial coefficients'],
  also: ['pascal triangle row', 'pascals triangle ii', 'n choose k', 'galton board'],
  level: 'medium',
  tags: ['maths', 'combinations', 'dynamic programming', 'recursion'],
  topics: [],
  about: 'A ball falls through n rows of pegs. In how many ways can it get into each of the slots at the bottom?',

  task: [
    'A ball falls through a board with `n` rows of pegs. At each peg it bounces a bit to the left or a bit to the right, and so it comes to the next row. After the last row it lands in one of `n + 1` slots, which are numbered from 0 on the left.',
    'Return for every slot in how many different ways the ball can get there, from the left slot to the right one. With no pegs at all there is one slot and one way. Written below each other, these rows form a triangle of numbers in which every number is the sum of the two above it.',
  ],
  call: {
    name: 'waysIntoSlots',
    takes: { n: { type: 'int', label: 'Rows of pegs', min: 0, max: 50, most: 5 } },
    gives: 'long[]',
  },
  examples: [
    { in: { n: 4 }, out: [1, 4, 6, 4, 1], why: 'Into the middle slot lead 6 ways: two bounces to the left and two to the right, in any order.' },
    { in: { n: 1 }, out: [1, 1], why: 'One peg, two slots. The ball goes left or right.' },
    { in: { n: 5 }, out: [1, 5, 10, 10, 5, 1], why: 'The 10 is 4 + 6, the two numbers above it. The row reads the same from both sides.' },
  ],
  limits: [
    { is: 'n from 0 to 50', so: 'The middle number of the last row is 126,410,606,437,752. That does not fit into 32 bits, and nobody can try the ways one by one.' },
  ],
  hints: [
    'Think of the last bounce only. From which two places can the ball fall into slot 2?',
    'If you know a whole row, you can get the next one with one addition for each place. Do you need the older rows then?',
    'A way into slot 2 has two bounces to the right. How do you make it out of a way into slot 1, and how often does the same one come out?',
  ],
  asks: {
    views: { pegs: { type: 'graph', label: 'pegs, and the slots at the bottom' } },
    *steps({ n }) {
      const { places, edges, pos } = board(n), names = places.map(([row, slot]) => (row === n ? String(slot) : ''))
      const way = (turns) => { let slot = 0; return [0, ...turns.map((t, i) => { slot += t; return node(i + 1, slot) })] }
      const draw = (say, tone, turns, as = 'now') => { const w = turns ? way(turns) : []; return { say, pegs: { nodes: names, edges, pos, tone: { ...tone, ...(turns && { [as]: w }) }, paths: { [as]: w.slice(1).map((q, i) => [w[i], q]) } } } }
      yield draw('The ball starts at the top. Below 4 rows of pegs lie 5 slots, with the numbers 0 to 4.', { now: [0], pair: range(0, 5).map((k) => node(4, k)) })
      yield draw('One way into slot 2: left, right, right, left.', {}, [0, 1, 1, 0])
      yield draw('Another way into the same slot: right, right, left, left. The slot counts the bounces to the right.', {}, [1, 1, 0, 0])
      yield draw('Into slot 0 leads only one way, always to the left.', {}, [0, 0, 0, 0], 'good')
      yield { say: 'Count the ways for each slot. For slot 2 there are 6. Return the whole row at the bottom.', pegs: { nodes: places.map(([row, slot]) => (row === n ? String(ways(n, slot)) : '')), edges, pos, tone: { good: range(0, 5).map((k) => node(4, k)) } } }
    },
  },
  cases: [
    { name: 'No pegs at all', in: { n: 0 } },
    { name: 'Two rows', in: { n: 2 } },
    { name: 'Three rows', in: { n: 3 } },
    { name: 'Six rows', in: { n: 6 } },
    { name: 'Seven rows', in: { n: 7 } },
    { name: 'Ten rows', in: { n: 10 } },
    { name: 'Fifteen rows', in: { n: 15 } },
    { name: 'Eighteen rows', in: { n: 18 } },
  ],
  large: [22, 50],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(0, 5) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'ask-the-two-above',
      name: 'Ask the two places above',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every question leads to two more in the row above. For the whole last row that is about 2 · 2ⁿ questions, and for 50 rows over a thousand million million.',
      idea: [
        'A ball in slot 2 of a row came from slot 1 of the row above, by a bounce to the right, or from slot 2, by a bounce to the left. So the number of ways is the sum of these two numbers.',
        'Write that down as a function that asks itself. It stops at the edge: to the outermost places on both sides leads only one way.',
      ],
      right: 'Each way ends with exactly one last bounce, so it is counted in exactly one of the two numbers above. The questions go up one row each time and reach the edge at the latest in row 1.',
      use: 'To understand the rule. As a program it is far too slow, because it works out the same places again and again.',
      views: { asked: { type: 'graph', label: 'how often each place is asked for' }, row: { type: 'row', label: 'ways into each slot' } },
      *steps({ n }) {
        const { places, edges, pos } = board(n), row = Array(n + 1).fill('')
        let all = 0
        yield { at: 'begin', say: `Wanted are the ways into ${n ? `each of the ${n + 1} slots` : 'the only slot'} at the bottom. Ask for one slot after the other.`, vars: {}, asked: { nodes: places.map(() => ''), edges, pos, tone: { pair: range(0, n + 1).map((k) => node(n, k)) } }, row: { cells: [...row], tone: {} } }
        for (let slot = 0; slot <= n; slot++) {
          const asked = places.map(() => 0)
          const ask = (r, k) => { asked[node(r, k)]++; all++; return k === 0 || k === r ? 1 : ask(r - 1, k - 1) + ask(r - 1, k) }
          row[slot] = ask(n, slot)
          const edge = slot === 0 || slot === n, most = Math.max(...asked), twice = asked.filter((x) => x > 1), questions = asked.reduce((a, b) => a + b, 0)
          const say = edge
            ? n ? `Slot ${slot} lies at the edge. Only one way leads there, always to the ${slot ? 'right' : 'left'}.` : 'The ball falls straight into slot 0. That is one way.'
            : `Slot ${slot} is reached from the two places above: ${row[slot - 1] === undefined ? '' : `${ways(n - 1, slot - 1)} + ${ways(n - 1, slot)} is ${row[slot]}`}. That took ${questions} questions${twice.length > 1 ? `, and ${twice.length} places came up more than once` : twice.length ? `, and one place came up ${most === 2 ? 'twice' : `${most} times`}` : ''}.`
          yield {
            at: edge ? 'edge' : 'add', say, vars: { slot, ways: row[slot] },
            asked: { nodes: asked.map((x) => (x ? String(x) : '')), edges, pos, tone: { now: [node(n, slot)], kept: places.map((_, i) => i).filter((i) => asked[i] === 1 && i !== node(n, slot)), bad: places.map((_, i) => i).filter((i) => asked[i] > 1) }, paths: { kept: edges.filter(([a, b]) => { const [r, k] = places[b]; return asked[a] && asked[b] && k > 0 && k < r }) } },
            row: { cells: [...row], tone: { now: [slot] } },
          }
        }
        yield { at: 'end', say: `The row is full. It took ${many(all, 'question')}, and with each further row of pegs it is about twice as many.`, vars: { questions: all }, asked: { nodes: places.map(() => ''), edges, pos, tone: {} }, row: { cells: [...row], tone: { good: range(0, n + 1) } } }
        return row
      },
      code: {
        python: `
def ways(row, slot):
    if slot == 0 or slot == row:
        return 1                             #@ edge
    return ways(row - 1, slot - 1) + ways(row - 1, slot)   #@ add

def ways_into_slots(n):
    slots = []                               #@ begin
    for slot in range(n + 1):
        slots.append(ways(n, slot))
    return slots                             #@ end
`,
        js: `
function ways(row, slot) {
  if (slot === 0 || slot === row) return 1;  //@ edge
  return ways(row - 1, slot - 1) + ways(row - 1, slot);   //@ add
}

function waysIntoSlots(n) {
  const slots = [];                          //@ begin
  for (let slot = 0; slot <= n; slot++) slots.push(ways(n, slot));
  return slots;                              //@ end
}
`,
        java: `
class Solution {
  static long ways(int row, int slot) {
    if (slot == 0 || slot == row) return 1;  //@ edge
    return ways(row - 1, slot - 1) + ways(row - 1, slot);   //@ add
  }

  static long[] waysIntoSlots(int n) {
    long[] slots = new long[n + 1];          //@ begin
    for (int slot = 0; slot <= n; slot++) slots[slot] = ways(n, slot);
    return slots;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long ways(int row, int slot) {
  if (slot == 0 || slot == row) return 1;    //@ edge
  return ways(row - 1, slot - 1) + ways(row - 1, slot);   //@ add
}

vector<long long> waysIntoSlots(int n) {
  vector<long long> slots;                   //@ begin
  for (int slot = 0; slot <= n; slot++) slots.push_back(ways(n, slot));
  return slots;                              //@ end
}
`,
      },
    },
    {
      id: 'row-after-row',
      name: 'Turn each row into the next one',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One addition for each place of the triangle, for 50 rows that is 1,225. Only one row is stored, the answer itself.',
      idea: [
        'Begin at the top instead of the bottom. If a row is finished, every number of the next one is a single addition. No place is worked out twice.',
        'One list is enough. Put a 1 at its end for the new slot, and then add to each place between the two ends its left neighbour. Do this from right to left: then the left neighbour is still the old number, the one from the row above.',
      ],
      right: 'Going from right to left, the new number at a place is written after it was used for its right neighbour. So every sum is made of two numbers of the old row, just as the rule says. The first place is always 1 and is never touched.',
      use: 'As the usual way. It needs only additions, so it also works when just the rest of a division is wanted.',
      views: { pegs: { type: 'graph', label: 'the triangle, row by row' }, row: { type: 'row', label: 'the one list that is stored' } },
      *steps({ n }) {
        const { places, edges, pos } = board(n), row = [1], known = places.map(() => '')
        known[0] = '1'
        const draw = (at, say, vars, tone, paths, marks) => ({ at, say, vars, pegs: { nodes: [...known], edges, pos, tone, paths }, row: { cells: [...row], tone: marks } })
        yield draw('begin', 'At the top there is one way to be. The list begins with a single 1.', {}, { now: [0] }, {}, { now: [0] })
        for (let r = 1; r <= n; r++) {
          row.push(1)
          known[node(r, 0)] = known[node(r, r)] = '1'
          yield draw('grow', `Row ${r} has one place more. Put a 1 at the end${r > 1 ? '. The rest of the list is still the old row' : ', the first 1 stays'}.`, { row: r }, { now: [node(r, r)], kept: [node(r, 0)] }, {}, { now: [r] })
          for (let k = r - 1; k > 0; k--) {
            const old = row[k], left = row[k - 1]
            row[k] += left
            known[node(r, k)] = String(row[k])
            yield draw('add', `Place ${k}: ${old} from the right above and ${left} from the left above make ${row[k]}.${k > 1 ? ` The ${left} to the left is still old, it is needed once more.` : ''}`, { row: r, k }, { now: [node(r, k)], pair: [node(r - 1, k - 1), node(r - 1, k)] }, { now: [[node(r - 1, k - 1), node(r, k)], [node(r - 1, k), node(r, k)]] }, { now: [k], pair: [k - 1], kept: range(k + 1, r + 1) })
          }
        }
        yield draw('end', `Row ${n} is finished: ${row.length > 1 ? listed(row) : 'a single 1'}. These are the ways into the slots.`, {}, { good: range(0, n + 1).map((k) => node(n, k)) }, {}, { good: range(0, n + 1) })
        return row
      },
      code: {
        python: `
def ways_into_slots(n):
    row = [1]                                #@ begin
    for size in range(1, n + 1):
        row.append(1)                        #@ grow
        for k in range(size - 1, 0, -1):
            row[k] += row[k - 1]             #@ add
    return row                               #@ end
`,
        js: `
function waysIntoSlots(n) {
  const row = [1];                           //@ begin
  for (let size = 1; size <= n; size++) {
    row.push(1);                             //@ grow
    for (let k = size - 1; k > 0; k--) {
      row[k] += row[k - 1];                  //@ add
    }
  }
  return row;                                //@ end
}
`,
        java: `
class Solution {
  static long[] waysIntoSlots(int n) {
    long[] row = new long[n + 1];
    row[0] = 1;                              //@ begin
    for (int size = 1; size <= n; size++) {
      row[size] = 1;                         //@ grow
      for (int k = size - 1; k > 0; k--) {
        row[k] += row[k - 1];                //@ add
      }
    }
    return row;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> waysIntoSlots(int n) {
  vector<long long> row = {1};               //@ begin
  for (int size = 1; size <= n; size++) {
    row.push_back(1);                        //@ grow
    for (int k = size - 1; k > 0; k--) {
      row[k] += row[k - 1];                  //@ add
    }
  }
  return row;                                //@ end
}
`,
      },
    },
    {
      id: 'from-the-left-neighbour',
      name: 'Get each number from its left neighbour',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication and one division for each slot. No other row is looked at, and besides the answer only one number is kept.',
      idea: [
        'The number of a slot tells how many bounces go to the right. So a way into slot 1 has one right and otherwise lefts. Turn one of its lefts round, and you have a way into slot 2. With `n` = 4 there are 3 lefts to choose from, so 4 ways become 4 · 3 = 12.',
        'But each way into slot 2 comes out twice, because either of its two rights can be the one that was turned. So there are 12 / 2 = 6. In general: multiply by `n - k`, the number of lefts, and divide by `k + 1`, the number of rights afterwards.',
      ],
      right: [
        'Think of all pairs: a way into slot `k` and one of its lefts. There are `ways · (n - k)` of them. Every pair gives a way into slot `k + 1` with one marked right, the turned one.',
        'Seen from the other side, each way into slot `k + 1` has `k + 1` rights, and each of them can be the marked one. So the number of pairs is also the new number of ways times `k + 1`. That is why the division always comes out even.',
      ],
      use: 'When you need one row, or one number of it. For a single slot stop there, and use the mirror image if it lies in the right half.',
      views: { turn: { type: 'grid', label: 'single ways, bounce by bounce' }, row: { type: 'row', label: 'ways into each slot' } },
      *steps({ n }) {
        const row = [1]
        const draw = (at, say, vars, k, shown, marks) => {
          const way = (right) => range(0, n).map((i) => (right(i) ? 'R' : 'L'))
          let turn = { rows: [n ? way(() => false) : ['none']], ...(n && { left: ['slot 0'] }), tone: {} }
          // Out of one way come n - k others: each L in turn becomes an R
          if (shown === 'out') turn = { rows: [way((i) => i < k), ...range(k, n).map((j) => way((i) => i < k || i === j))], left: [`slot ${k}`, ...range(k, n).map((j) => (j === k ? `slot ${k + 1}` : ''))], tone: { pair: range(k, n).map((i) => [0, i]), now: range(k, n).map((j) => [j - k + 1, j]) } }
          // One way can come from k + 1 others: each of its R can be the new one
          if (shown === 'in') turn = { rows: [...range(0, k + 1).map((j) => way((i) => i <= k && i !== j)), way((i) => i <= k)], left: [...range(0, k + 1).map((j) => (j ? '' : `slot ${k}`)), `slot ${k + 1}`], tone: { pair: range(0, k + 1).map((j) => [j, j]), now: range(0, k + 1).map((j) => [k + 1, j]) } }
          return { at, say, vars, turn, row: { cells: range(0, n + 1).map((i) => row[i] ?? ''), tone: marks } }
        }
        yield draw('begin', n ? `L is a bounce to the left, R one to the right. Into slot 0 leads only one way, ${n === 1 ? 'the one L' : 'all L'}.` : 'There is no peg, so one way leads into the only slot.', {}, null, '', { now: [0] })
        for (let k = 0; k < n; k++) {
          const before = row[k], pairs = before * (n - k)
          yield draw('turn', `${before === 1 ? 'The one way' : `Each of the ${before} ways`} into slot ${k} has ${n - k} L. Turn one L into R, and it leads to slot ${k + 1}. That gives ${before} · ${n - k} = ${pairs}.`, { k, ways: before }, k, 'out', { now: [k] })
          row.push(pairs / (k + 1))
          yield draw('share', k ? `But a way into slot ${k + 1} has ${k + 1} R, and any of them can be the new one. So each came out ${k + 1 === 2 ? 'twice' : `${k + 1} times`}: ${pairs} / ${k + 1} is ${row[k + 1]}.` : `A way into slot 1 has just one R, so each came out only once. It stays ${pairs}.`, { k, ways: row[k + 1] }, k, 'in', { kept: [k], now: [k + 1] })
        }
        yield draw('end', `All ${many(n + 1, 'slot')} are done${n > 1 ? ', and no other row was needed' : ''}.`, {}, n ? n - 1 : null, n ? 'in' : '', { good: range(0, n + 1) })
        return row
      },
      code: {
        python: `
def ways_into_slots(n):
    row = [1]                                #@ begin
    for k in range(n):
        turned = row[k] * (n - k)            #@ turn
        row.append(turned // (k + 1))        #@ share
    return row                               #@ end
`,
        js: `
function waysIntoSlots(n) {
  const row = [1];                           //@ begin
  for (let k = 0; k < n; k++) {
    const turned = row[k] * (n - k);         //@ turn
    row.push(turned / (k + 1));              //@ share
  }
  return row;                                //@ end
}
`,
        java: `
class Solution {
  static long[] waysIntoSlots(int n) {
    long[] row = new long[n + 1];
    row[0] = 1;                              //@ begin
    for (int k = 0; k < n; k++) {
      long turned = row[k] * (n - k);        //@ turn
      row[k + 1] = turned / (k + 1);         //@ share
    }
    return row;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> waysIntoSlots(int n) {
  vector<long long> row = {1};               //@ begin
  for (int k = 0; k < n; k++) {
    long long turned = row[k] * (n - k);     //@ turn
    row.push_back(turned / (k + 1));         //@ share
  }
  return row;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes from left to right in the same list',
      js: `
function waysIntoSlots(n) {
  const row = [1];
  for (let size = 1; size <= n; size++) {
    row.push(1);
    for (let k = 1; k < size; k++) row[k] += row[k - 1];
  }
  return row;
}
`,
    },
    {
      name: 'Divides first and then multiplies',
      js: `
function waysIntoSlots(n) {
  const row = [1];
  for (let k = 0; k < n; k++) row.push(Math.floor(row[k] / (k + 1)) * (n - k));
  return row;
}
`,
    },
    {
      name: 'Doubles up to the middle and halves after it',
      js: `
function waysIntoSlots(n) {
  const row = [1];
  for (let k = 1; k <= n; k++) row.push(k <= n / 2 ? row[k - 1] * (k === 1 ? n : 2) : row[n - k]);
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going from left to right', text: 'Then the left neighbour has been changed already and belongs to the new row. For three rows this gives 1, 3, 4, 1 and not 1, 3, 3, 1. Go from right to left, or keep the old row in a second list.', wrong: 'Goes from left to right in the same list', shows: { n: 4 } },
    { title: 'Dividing before multiplying', text: 'For five rows the step from slot 1 to slot 2 is 5 · 4 / 2. Dividing first gives 5 / 2, and the half is lost. The product can always be divided, a single factor often cannot.', wrong: 'Divides first and then multiplies', shows: { n: 5 } },
    { title: 'Guessing the pattern from a small row', text: 'The row 1, 2, 1 looks as if the numbers doubled towards the middle. The row 1, 4, 6, 4, 1 shows that they do not: 6 is not twice 4. Trust the rule with the two above, not the look.', wrong: 'Doubles up to the middle and halves after it', shows: { n: 4 } },
    { title: 'One number too few', text: 'After `n` rows of pegs there are `n + 1` slots. A list of length `n` loses the last 1. Check it with `n` = 0: the answer is one number, not an empty list.' },
    { title: 'Numbers with 32 bits', text: 'From 34 rows on the middle number is above two billion. In the last approach the product runs over even earlier, because it is multiplied before it is divided. In Java and C++ use 64 bits.' },
  ],
  questions: [
    { q: 'What is the sum of all numbers in a row?', a: 'It is 2 multiplied `n` times by itself. Each ball has two choices at every row of pegs, and each way ends in exactly one slot. For four rows: 1 + 4 + 6 + 4 + 1 = 16.' },
    { q: 'Why does the row read the same from both sides?', a: 'Swap left and right in every way, as in a mirror. A way into slot `k` becomes one into slot `n - k`, and none is lost. So it is enough to work out one half.' },
    { q: 'What else do these numbers count?', a: 'The number at slot `k` says in how many ways you can choose `k` things out of `n`. Here you choose the rows in which the ball goes right. That is why it is read as “n choose k”.' },
    { q: 'What if only the rest of a division is wanted?', a: 'Then take the way row after row and take the rest after every addition. The quick way divides, and dividing rests needs an extra trick, the inverse for this divisor.' },
  ],
  related: ['ways-through-a-grid', 'ways-to-climb-the-stairs', 'count-numbers-without-common-factor'],
}
