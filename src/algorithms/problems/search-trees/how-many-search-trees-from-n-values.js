const MOD = 1000000007
const count = (n, one, many = `${one}s`) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
const range = (a, b) => (a > b ? '' : a === b ? `${a}` : `${a}-${b}`)
// A root and what is left for its two sides, as a small tree
const split = (root, n, notes = {}, tone = { now: [0] }) => {
  const cells = [`${root}`], kids = [[null, null]], under = {}
  for (const [side, text] of [[0, range(1, root - 1)], [1, range(root + 1, n)]]) {
    if (!text) continue
    kids[0][side] = cells.length
    if (notes[side] !== undefined) under[cells.length] = notes[side]
    cells.push(text); kids.push([null, null])
  }
  return { cells, kids, notes: under, tone: { ...tone, pair: cells.map((_, i) => i).slice(1) } }
}

export default {
  rank: 280,
  title: 'How many search trees from n values',
  known: ['Catalan numbers'],
  also: ['unique binary search trees', 'number of binary tree shapes', 'count structurally different BSTs'],
  level: 'medium',
  sections: ['binary-trees', 'number-theory'],
  tags: ['dynamic programming', 'combinations', 'tree', 'recursion', 'remainders'],
  topics: ['bst', 'trees'],
  about: 'The numbers 1 to n can hang in a search tree in many shapes. Work out how many there are, without drawing them.',

  task: [
    'You have the numbers from 1 to `n` and want to put all of them into one search tree: at every node the smaller numbers hang on the left, the larger ones on the right.',
    'Return in how many shapes that is possible. For `n` = 0 there is one, the empty tree. The count soon has hundreds of digits, so return only its remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'countShapes',
    takes: { n: { type: 'int', label: 'How many numbers, n', min: 0, max: 1000, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 4 }, out: 14, why: 'With 1 or 4 on top there are 5 shapes each, with 2 or 3 on top 2 shapes each. Together that is 14.' },
    { in: { n: 3 }, out: 5, why: 'Two shapes with 1 on top, two with 3 on top, and one with 2 on top.' },
    { in: { n: 2 }, out: 2, why: 'Either the 1 is on top and the 2 hangs on its right, or the 2 is on top and the 1 hangs on its left.' },
    { in: { n: 0 }, out: 1, why: 'There is one way to put up nothing at all.' },
  ],
  limits: [
    { is: '0 to 1,000 numbers', so: 'Drawing all shapes is hopeless: with 19 numbers there are 1.7 billion of them already.' },
    { is: 'The remainder modulo 1,000,000,007 is wanted', so: 'Take the remainder after every multiplication. Then no number has more than 19 digits on the way.', met: ({ n }) => n >= 19 },
  ],
  hints: [
    'Choose one number as the root. Which numbers have to hang on its left, and which on its right? How many are there on each side?',
    'Does it matter for the number of shapes whether the left side holds 1, 2, 3 or 5, 6, 7?',
    'Suppose the left side has 2 shapes and the right side has 5. Each shape on the left goes with each one on the right. How many trees is that? And what do you do with the results for the different roots?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the numbers 1 to 4 in a search tree' } },
    *steps() {
      yield { say: 'How many different search trees can hold the numbers 1, 2, 3 and 4? This is one of them.', tree: { cells: [2, 1, 3, 4], kids: [[1, 2], [null, null], [null, 3], [null, null]], tone: { good: [0, 1, 2, 3] } } }
      yield { say: 'This is another one. The 4 is on top, everything else is smaller and hangs on its left.', tree: { cells: [2, 1, 3, 4], kids: [[1, 2], [null, null], [null, null], [0, null]], root: 3, tone: { good: [0, 1, 2, 3] } } }
      yield { say: 'A chain counts too, although it is a bad tree for searching.', tree: { cells: [2, 1, 3, 4], kids: [[null, 2], [null, 0], [null, 3], [null, null]], root: 1, tone: { good: [0, 1, 2, 3] } } }
      yield { say: 'This does not count: the 3 hangs on the left of the 2, but it is larger.', tree: { cells: [2, 1, 3, 4], kids: [[2, 3], [null, null], [1, null], [null, null]], tone: { bad: [2], now: [0] } } }
      yield { say: 'Once the shape is chosen, there is only one right place for each number. So only shapes are counted. For n = 4 there are 14.', tree: { cells: [2, 1, 3, 4], kids: [[1, 2], [null, null], [null, 3], [null, null]], tone: { good: [0, 1, 2, 3] } } }
    },
  },
  cases: [
    { name: 'A single number', in: { n: 1 } },
    { name: 'Five numbers', in: { n: 5 } },
    { name: 'Six numbers', in: { n: 6 } },
    { name: 'Nine numbers', in: { n: 9 } },
    { name: 'Eleven numbers', in: { n: 11 } },
  ],
  large: [100, 1000],
  random: (r, n = r.int(0, 5)) => ({ n: n > 5 ? r.int(n >> 1, n) : n }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'every-root',
      name: 'Try every root, count both sides again',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'Each call with k numbers starts two more for each of its k roots. One number more makes the work three times as much: with 20 numbers it is over a billion calls. Up to n of them are open at once.',
      idea: [
        'Some number has to be the root. If it is number `root`, the `root - 1` smaller ones hang on the left and the `n - root` larger ones on the right. There is no other choice.',
        'How many shapes a side has depends only on how many numbers it holds. So ask the same function for both sides.',
        'Each shape of the left side goes with each shape of the right side, so multiply the two counts. Do this for every root and add up the results.',
      ],
      right: 'Two trees with different roots are different, so nothing is counted twice when the roots are added up. For one root a tree is given by its left side and its right side, and these can be chosen freely. That is why the product counts all pairs exactly once. A side with no number or one number has exactly one shape.',
      use: 'To see where the numbers come from, and to check a faster way for small n.',
      views: { tree: { type: 'tree', label: 'the root and what is left for its sides' }, open: { type: 'stack', label: 'open calls, how many numbers each' } },
      *steps({ n }) {
        const open = [], known = new Map([[0, 1], [1, 1]])
        const draw = (at, say, tree, vars = {}) => ({ at, say, vars, open: { cells: open }, ...(tree ? { tree } : {}) })
        if (n < 2) { yield draw('one', n ? 'A single number has one shape: it is the root, and nothing hangs below it.' : 'No number at all: the empty tree is the only shape. Return 1.', { cells: n ? [1] : [], kids: n ? [[null, null]] : [] }); return 1 }
        function* shapes(size, first) {
          open.push(size)
          let total = 0
          yield draw('begin', first ? `How many shapes are there for ${size} numbers? One of them has to be the root. Try each, and add up what the two sides allow.` : `Now the smaller question: how many shapes do ${size} numbers have? Again each of them can be the root.`, split(1, size, {}, { now: [0] }), { total })
          for (let root = 1; root <= size; root++) {
            const left = root - 1, right = size - root
            for (const [name, k] of [['left', left], ['right', right]]) if (k > 1) {
              const from = `Root ${root} of ${size}: ${count(k, 'number')} on the ${name}.`
              if (known.has(k)) yield draw('root', `${from} The function does not remember that it had ${k} before, and works all of it out again: ${known.get(k)}.`, split(root, size), { total })
              else { yield draw('root', `${from} Which ones they are does not matter, only how many. So ask for ${k} numbers first.`, split(root, size), { total }); yield* shapes(k) }
            }
            const a = known.get(left), b = known.get(right)
            total += a * b
            const say = (k, x) => `${k || 'nothing'}${k ? ` (${count(x, 'shape')})` : ' (1 way)'}`
            yield draw('both', `Root ${root}: on the left ${say(left, a)}, on the right ${say(right, b)}. That makes ${a} · ${b} = ${a * b}, together ${total} so far.`, split(root, size, { 0: a, 1: b }, { good: [0] }), { total })
          }
          known.set(size, total)
          yield draw('done', `Every root was tried once. ${size} numbers have ${count(total, 'shape')}.`, undefined, { total })
          open.pop()
        }
        yield* shapes(n, true)
        return known.get(n)
      },
      code: {
        python: `
MOD = 1_000_000_007

def count_shapes(n):
    if n <= 1:
        return 1                              #@ one
    total = 0                                 #@ begin
    for root in range(1, n + 1):
        left = count_shapes(root - 1)         #@ root
        right = count_shapes(n - root)        #@ root
        total += left * right                 #@ both
    return total % MOD                        #@ done
`,
        js: `
const MOD = 1000000007;

function countShapes(n) {
  if (n <= 1) return 1;                       //@ one
  let total = 0;                              //@ begin
  for (let root = 1; root <= n; root++) {
    const left = countShapes(root - 1);       //@ root
    const right = countShapes(n - root);      //@ root
    total += left * right;                    //@ both
  }
  return total % MOD;                         //@ done
}
`,
        java: `
class Solution {
  static final int MOD = 1_000_000_007;

  static int countShapes(int n) {
    if (n <= 1) return 1;                     //@ one
    long total = 0;                           //@ begin
    for (int root = 1; root <= n; root++) {
      long left = countShapes(root - 1);      //@ root
      long right = countShapes(n - root);     //@ root
      total = (total + left * right) % MOD;   //@ both
    }
    return (int) total;                       //@ done
  }
}
`,
        cpp: `
const int MOD = 1000000007;

int countShapes(int n) {
  if (n <= 1) return 1;                       //@ one
  long long total = 0;                        //@ begin
  for (int root = 1; root <= n; root++) {
    long long left = countShapes(root - 1);   //@ root
    long long right = countShapes(n - root);  //@ root
    total = (total + left * right) % MOD;     //@ both
  }
  return total;                               //@ done
}
`,
      },
    },
    {
      id: 'table-of-smaller-answers',
      name: 'Write down the answers for smaller counts',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each count from 1 to n all its roots are tried, that is 1 + 2 + … + n products, half a million for n = 1,000. The list holds n + 1 answers.',
      idea: [
        'The slow way asks for the same few counts again and again. There are only n + 1 different questions: how many shapes do 0, 1, 2, … n numbers have?',
        'So keep a list `shapes`, in which place `k` holds the answer for `k` numbers. Place 0 is 1, the empty tree.',
        'Fill it from small to large. For each count try every root. Both sides hold fewer numbers, so their answers stand in the list already.',
      ],
      right: 'The sum over all roots is the same as before, so each entry is right if the smaller ones are. Both sides of a root hold at most `size - 1` numbers, because the root itself takes one. So an entry only uses places that were filled earlier, and place 0 is certainly right.',
      use: 'The solution to have in mind: it needs no formula, and it still works when the rules change, for example when a tree must not be too deep.',
      views: { tree: { type: 'tree', label: 'the root and what is left for its sides' }, shapes: { type: 'row', label: 'shapes, the place is how many numbers' } },
      *steps({ n }) {
        const shapes = [1], full = () => Array.from({ length: n + 1 }, (_, i) => shapes[i] ?? '')
        const draw = (at, say, tree, tone = {}, vars = {}) => ({ at, say, vars, tree, shapes: { cells: full(), tone } })
        yield draw('begin', `Wanted is the number of shapes for ${count(n, 'number')}. Begin with the smallest question: without any number there is one shape, the empty tree.`, { cells: [], kids: [] }, { good: [0] })
        for (let size = 1; size <= n; size++) {
          let total = 0
          for (let left = 0; left < size; left++) {
            const right = size - 1 - left, root = left + 1, add = shapes[left] * shapes[right]
            total += add
            yield draw('root', `${size === 1 ? '1 number' : `${size} numbers`}, root ${root}: ${left || 'none'} on the left, ${right || 'none'} on the right. Both answers are in the list: ${shapes[left]} · ${shapes[right]} = ${add}.${size > 1 ? ` Together ${total}.` : ''}`, split(root, size, { 0: shapes[left], 1: shapes[right] }), { now: [left, right] }, { size, left, total })
          }
          shapes.push(total)
          yield draw('store', `${size === 1 ? 'The only root was tried' : size === 2 ? 'Both roots were tried' : `All ${size} roots were tried`}. ${count(size, 'number')} ${size === 1 ? 'has' : 'have'} ${count(total, 'shape')}. Write ${total} at place ${size}.`, split(size, size, {}, {}), { good: [size] }, { size, total })
        }
        yield draw('end', `The answer stands at place ${n}: ${shapes[n]}. No question was worked out twice.`, n ? split(n, n, {}, {}) : { cells: [], kids: [] }, { good: [n] })
        return shapes[n]
      },
      code: {
        python: `
MOD = 1_000_000_007

def count_shapes(n):
    shapes = [1]                                             #@ begin
    for size in range(1, n + 1):
        total = 0
        for left in range(size):
            total += shapes[left] * shapes[size - 1 - left]  #@ root
        shapes.append(total % MOD)                           #@ store
    return shapes[n]                                         #@ end
`,
        js: `
const MOD = 1000000007n;

function countShapes(n) {
  const shapes = [1n];                                 //@ begin
  for (let size = 1; size <= n; size++) {
    let total = 0n;
    for (let left = 0; left < size; left++) {
      total += shapes[left] * shapes[size - 1 - left]; //@ root
    }
    shapes.push(total % MOD);                          //@ store
  }
  return Number(shapes[n]);                            //@ end
}
`,
        java: `
class Solution {
  static final int MOD = 1_000_000_007;

  static int countShapes(int n) {
    long[] shapes = new long[n + 1];
    shapes[0] = 1;                                                       //@ begin
    for (int size = 1; size <= n; size++) {
      long total = 0;
      for (int left = 0; left < size; left++) {
        total = (total + shapes[left] * shapes[size - 1 - left]) % MOD;  //@ root
      }
      shapes[size] = total;                                              //@ store
    }
    return (int) shapes[n];                                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countShapes(int n) {
  const long long MOD = 1000000007;
  vector<long long> shapes(n + 1);
  shapes[0] = 1;                                                       //@ begin
  for (int size = 1; size <= n; size++) {
    long long total = 0;
    for (int left = 0; left < size; left++) {
      total = (total + shapes[left] * shapes[size - 1 - left]) % MOD;  //@ root
    }
    shapes[size] = total;                                              //@ store
  }
  return shapes[n];                                                    //@ end
}
`,
      },
    },
    {
      id: 'from-one-size-to-the-next',
      name: 'From one size straight to the next',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two products for each size. The division at the end takes about 30 rounds more, whatever n is. No list is needed.',
      idea: [
        'Draw the empty places too: a tree with `size` nodes has `size + 1` of them. Now put a new node into a smaller tree. Pick any node or empty place, let the new node take its place, and hang what was there below it, on the left or on the right. The other side gets a new empty place.',
        'A tree with `size - 1` nodes has `2 · size - 1` such places, and there are two sides. So each old shape gives `2 · (2 · size - 1)` new trees.',
        'Each new shape comes up `size + 1` times in this way, once for each of its empty places as the new one. So divide by that.',
        'All numbers to multiply go into `top`, all to divide by into `bottom`. At the end divide once.',
      ],
      right: 'The step can be undone: point at an empty place of a new tree and take it away together with the node above it. What is left is exactly one smaller tree, one place in it and one side. So the ways to put in a node and the new shapes with one marked empty place are equally many. With remainders you cannot divide, but you can multiply by the number that undoes `bottom`. For a prime number like 1,000,000,007 that is `bottom` to the power of 1,000,000,005.',
      use: 'When n is large, or when many answers are needed. The other way teaches more for problems in which no formula is known.',
      views: { tree: { type: 'tree', label: 'one of the shapes, - is an empty place' }, table: { type: 'grid', label: 'one line for each size', look: 'table' } },
      *steps({ n }) {
        const rows = [], heads = ['shapes', 'places', 'ways']
        const draw = (at, say, tree, vars, tone = {}) => ({ at, say, vars, tree, table: { rows: rows.length ? rows : [['', '', '']], top: heads, left: rows.length ? rows.map((_, i) => i + 1) : [''], tone } })
        // A chain to the left with its empty places: nodes 0 … k - 1 from the bottom up, then the empty places
        const chain = (k) => {
          const cells = [...Array.from({ length: k }, (_, i) => i + 1), ...Array(k + 1).fill('-')], kids = cells.map(() => [null, null])
          for (let i = 0; i < k; i++) kids[i] = [i ? i - 1 : k, k + 1 + i]
          return { cells, kids, root: k ? k - 1 : 0 }
        }
        let top = 1, bottom = 1, shapes = 1
        yield draw('begin', 'How do the shapes of one size lead to those of the next? Begin with the empty tree: one shape, and one empty place.', { ...chain(0), tone: { kept: [0] } }, { top, bottom })
        for (let size = 1; size <= n; size++) {
          const places = 2 * size - 1, ways = shapes * 2 * places, picture = chain(size), all = picture.cells.map((_, i) => i), fresh = [size - 1, 2 * size]
          top *= 2 * places
          rows.push([shapes, places, ways])
          yield draw('ways', `Put in node number ${size}. ${size === 1 ? 'The empty tree has 1 place' : `${shapes === 1 ? 'The old shape has' : `Each of the ${shapes} old shapes has`} ${places} places`} to do it, and two sides: ${shapes} · ${places} · 2 = ${ways} ways. One is shown.`, { ...picture, tone: { pair: all.filter((i) => !fresh.includes(i)), now: [fresh[0]], good: [fresh[1]] } }, { size, top, bottom }, { now: [[size - 1, 0], [size - 1, 1]], good: [[size - 1, 2]] })
          bottom *= size + 1
          const next = ways / (size + 1)
          yield draw('share', `The new empty place could be any of the ${size + 1}. So each shape came up ${size + 1} times, and there are ${ways} / ${size + 1} = ${count(next, 'shape')} with ${count(size, 'node')}.`, { ...picture, tone: { good: all.slice(size) } }, { size, top, bottom }, { now: [[size - 1, 2]] })
          shapes = next
        }
        yield draw('divide', `In all, multiply by ${top} and divide by ${bottom}. That leaves ${shapes}, the number of shapes for n = ${n}.`, { ...chain(n), tone: { kept: chain(n).cells.map((_, i) => i) } }, { top, bottom })
        return shapes
      },
      code: {
        python: `
MOD = 1_000_000_007

def count_shapes(n):
    top = bottom = 1                              #@ begin
    for size in range(1, n + 1):
        top = top * 2 * (2 * size - 1) % MOD      #@ ways
        bottom = bottom * (size + 1) % MOD        #@ share
    return top * pow(bottom, MOD - 2, MOD) % MOD  #@ divide
`,
        js: `
const MOD = 1000000007n;

function countShapes(n) {
  let top = 1n, bottom = 1n;                      //@ begin
  for (let size = 1n; size <= n; size++) {
    top = top * 2n * (2n * size - 1n) % MOD;      //@ ways
    bottom = bottom * (size + 1n) % MOD;          //@ share
  }
  return Number(top * power(bottom, MOD - 2n) % MOD);   //@ divide
}

function power(base, times) {
  let result = 1n;
  for (; times > 0n; times >>= 1n) {
    if (times & 1n) result = result * base % MOD;
    base = base * base % MOD;
  }
  return result;
}
`,
        java: `
class Solution {
  static final long MOD = 1_000_000_007;

  static int countShapes(int n) {
    long top = 1, bottom = 1;                     //@ begin
    for (int size = 1; size <= n; size++) {
      top = top * 2 * (2 * size - 1) % MOD;       //@ ways
      bottom = bottom * (size + 1) % MOD;         //@ share
    }
    return (int) (top * power(bottom, MOD - 2) % MOD);   //@ divide
  }

  static long power(long base, long times) {
    long result = 1;
    for (; times > 0; times >>= 1) {
      if ((times & 1) == 1) result = result * base % MOD;
      base = base * base % MOD;
    }
    return result;
  }
}
`,
        cpp: `
const long long MOD = 1000000007;

long long power(long long base, long long times) {
  long long result = 1;
  for (; times > 0; times >>= 1) {
    if (times & 1) result = result * base % MOD;
    base = base * base % MOD;
  }
  return result;
}

int countShapes(int n) {
  long long top = 1, bottom = 1;                  //@ begin
  for (int size = 1; size <= n; size++) {
    top = top * 2 * (2 * size - 1) % MOD;         //@ ways
    bottom = bottom * (size + 1) % MOD;           //@ share
  }
  return top * power(bottom, MOD - 2) % MOD;      //@ divide
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the orders in which the numbers can be added',
      js: `
function countShapes(n) {
  let orders = 1n;
  for (let i = 2n; i <= n; i++) orders = orders * i % 1000000007n;
  return Number(orders);
}
`,
    },
    {
      name: 'Adds the shapes of both sides instead of multiplying them',
      js: `
function countShapes(n) {
  const shapes = [1, 1];
  for (let size = 2; size <= n; size++) {
    let total = 0;
    for (let left = 0; left < size; left++) total = (total + shapes[left] + shapes[size - 1 - left]) % 1000000007;
    shapes.push(total);
  }
  return shapes[n];
}
`,
    },
    {
      name: 'Doubles the first half of the roots, also when there is a middle one',
      js: `
function countShapes(n) {
  const shapes = [1n, 1n];
  for (let size = 2; size <= n; size++) {
    let total = 0n;
    for (let left = 0; left < size / 2; left++) total += 2n * shapes[left] * shapes[size - 1 - left];
    shapes.push(total % 1000000007n);
  }
  return Number(shapes[n]);
}
`,
    },
    {
      name: 'Takes the remainder only at the very end',
      js: `
function countShapes(n) {
  const shapes = [1];
  for (let size = 1; size <= n; size++) {
    let total = 0;
    for (let left = 0; left < size; left++) total += shapes[left] * shapes[size - 1 - left];
    shapes.push(total);
  }
  return shapes[n] % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting orders instead of shapes', text: 'Different orders of adding can lead to the same tree: 2, 1, 3 and 2, 3, 1 both give the 2 with a child on each side. There are 6 orders of three numbers, but only 5 shapes.', wrong: 'Counts the orders in which the numbers can be added', shows: { n: 3 } },
    { title: 'Adding where you have to multiply', text: 'The two sides are chosen independently. With 2 shapes on the left and 5 on the right there are 10 pairs, not 7. Only the results of different roots are added.', wrong: 'Adds the shapes of both sides instead of multiplying them', shows: { n: 2 } },
    { title: 'Doubling the middle root', text: 'Root 1 and root n give the same count, so half of the work can be saved. But with an odd n the middle root has no partner and must be counted once only.', wrong: 'Doubles the first half of the roots, also when there is a middle one', shows: { n: 3 } },
    { title: 'Saying that nothing has 0 shapes', text: 'An empty side is one possibility, not none. With 0 at the start every product would be 0, and so would be the answer.' },
    { title: 'Dividing remainders', text: 'After taking a remainder, an ordinary division gives a wrong result or a fraction. Multiply by the inverse instead, or stay with the table, which needs no division.' },
  ],
  questions: [
    { q: 'What are the Catalan numbers?', a: 'Just this row: 1, 1, 2, 5, 14, 42, 132 and so on. They count many things that are built from two smaller things of the same kind, such as rows of correctly nested brackets or the ways to cut a polygon into triangles.' },
    { q: 'Why does it not matter which numbers are on a side?', a: 'Because only their order counts. Three rising numbers can be hung up in the same five shapes, whether they are 1, 2, 3 or 7, 8, 9.' },
    { q: 'How fast does the count grow?', a: 'Each further number makes it nearly four times as large. With 10 numbers there are 16,796 shapes, with 20 there are 6.5 billion.' },
    { q: 'How can I list all shapes instead of counting them?', a: 'Go through the roots in the same way. Build the list of all left sides and the list of all right sides, and make one tree for each pair. The list is as long as the count, so this works only for small n.' },
    { q: 'Why is this number, 1,000,000,007, used so often?', a: 'It is prime, so every number that is not a multiple of it can be undone by multiplying. And it is below 2³¹, so a product of two remainders still fits into 64 bits.' },
  ],
  related: ['search-in-a-search-tree', 'balanced-search-tree-from-a-sorted-list'],
}
