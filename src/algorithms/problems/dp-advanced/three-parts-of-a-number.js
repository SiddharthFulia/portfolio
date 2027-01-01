const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
// All ways to split n into three parts, the smallest first
const splits = (n) => range(1, Math.floor(n / 3) + 1).flatMap((a) => range(a, Math.floor((n - a) / 2) + 1).map((b) => [a, b, n - a - b]))
const ordersOf = ([a, b, c]) => [...new Map([[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]].map((o) => [o.join(), o])).values()]
const TABLE = { type: 'grid', label: 'largest pen: smallest down, middle across' }
// A row for each size of the smallest pen, a column for each size of the middle one, in the cell what is left for the largest
const table = (n, done, tone = {}) => {
  const rows = Math.max(1, Math.floor(n / 3)), cols = Math.max(1, Math.floor((n - 1) / 2)), has = new Map(done.map(([a, b, c]) => [`${a},${b}`, c]))
  return { rows: range(1, rows + 1).map((a) => range(1, cols + 1).map((b) => has.get(`${a},${b}`) ?? '')), left: range(1, rows + 1), top: range(1, cols + 1), tone: Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map(([a, b]) => [a - 1, b - 1])])) }
}

export default {
  rank: 21003,
  title: 'Three parts of a number',
  known: ['partitions into three parts'],
  also: ['integer partitions of n into 3 parts', 'partition n into exactly three positive integers', 'sum of three positive integers'],
  level: 'easy',
  sections: ['number-theory', 'numbers'],
  parts: { 'dp-advanced': 'before-the-large-tables', 'number-theory': 'combinatorics' },
  tags: ['counting', 'maths'],
  topics: [],
  about: 'A herd goes into three pens that look alike, and none stays empty. In how many ways can it be split up?',

  task: [
    'A farmer drives `sheep` sheep into three pens for the night. The pens look exactly alike, and so do the sheep. What counts is only how many stand together: 2, 3 and 4 is the same way as 4, 2 and 3.',
    'Return in how many ways the herd can be split up so that no pen stays empty. With fewer than three sheep that is impossible, so the answer is 0.',
  ],
  call: {
    name: 'waysIntoPens',
    takes: { sheep: { type: 'int', label: 'Sheep', min: 1, max: 1000000, most: 16 } },
    gives: 'long',
  },
  examples: [
    { in: { sheep: 9 }, out: 7, why: '1 1 7, 1 2 6, 1 3 5, 1 4 4, 2 2 5, 2 3 4 and 3 3 3.' },
    { in: { sheep: 6 }, out: 3, why: '1 1 4, 1 2 3 and 2 2 2.' },
    { in: { sheep: 2 }, out: 0, why: 'One of the three pens would stay empty.' },
  ],
  limits: [
    { is: '1 to 1,000,000 sheep', so: 'There are up to 83 billion ways. Nobody can go through them one by one, and 32 bits are too few for the count.' },
  ],
  hints: [
    'How do you make sure that 2, 3, 4 and 4, 2, 3 are not both counted? Agree on an order in which you write the three sizes.',
    'Write the smallest pen first and the middle one second. Once you know these two, what is there still to choose?',
    'Fix only the smallest pen. Which is the least number for the middle one, and which is the largest so that the third pen is not smaller? You need not go through what lies between.',
  ],
  asks: {
    views: { pens: { type: 'row', label: 'sheep in the three pens', index: false } },
    *steps({ sheep: n }) {
      const show = (say, cells, tone) => ({ say, pens: { cells, tone: { [tone]: range(0, 3) } } })
      yield show(`${n} sheep go into three pens, for example 2, 3 and 4 of them.`, [2, 3, 4], 'good')
      yield show('4, 2 and 3 is the same way, because the pens look alike. It does not count again.', [4, 2, 3], 'bad')
      yield show('Two pens may hold equally many.', [1, 4, 4], 'good')
      yield show('No pen may stay empty.', [0, 2, 7], 'bad')
      yield show(`In all there are ${splits(n).length} ways. Return ${splits(n).length}.`, [3, 3, 3], 'good')
    },
  },
  hidden: [
    { name: 'Just enough', in: { sheep: 3 }, breaks: 'Dividing the number of orders by six. There is 1 order, and 1 / 6 rounded down is 0.', catches: ['Divides the orders by six', 'Wants three different sizes'] },
    { name: 'One sheep', in: { sheep: 1 }, breaks: 'A count that begins with an empty pen: 0, 0 and 1. Every pen needs a sheep.' },
    { name: 'Five sheep', in: { sheep: 5 }, breaks: 'Counting 1, 1, 3 and 1, 3, 1 and 3, 1, 1 as three ways. They are one.', catches: ['Counts every order of the pens'] },
    { name: 'Eight sheep', in: { sheep: 8 }, breaks: 'Letting the middle pen grow beyond half of what is left. 1, 5, 2 is 1, 2, 5 once more.', catches: ['Lets the middle pen be larger than the last', 'Divides the orders by six'] },
    { name: 'Three equal pens', in: { sheep: 12 }, breaks: 'Stopping before the smallest pen holds a third. Then 4, 4, 4 is missing.', catches: ['Stops just before equal pens', 'Puts a single sheep into the smallest pen'] },
    { name: 'An odd rest', in: { sheep: 14 }, breaks: 'Leaving out ways in which two pens are equal, such as 4, 5, 5 and 2, 6, 6.', catches: ['Wants three different sizes'] },
    { name: '3,001 sheep', size: 3001, make: (r, n) => ({ sheep: n }), breaks: 'Any of the small slips at the ends of the two ranges, added up over a thousand sizes of the smallest pen.', catches: ['Lets the middle pen be larger than the last', 'Counts every order of the pens'] },
    { name: 'Largest size', size: 1000000, make: 'worst', breaks: 'Trying each size of the middle pen. That makes 83 billion steps.', catches: ['pen-by-pen', 'Divides the orders by six'] },
    { name: 'Almost the largest size', size: 999999, make: (r, n) => ({ sheep: n }), breaks: 'Forgetting the three equal pens, here with 333,333 sheep each.', catches: ['pen-by-pen', 'Stops just before equal pens'] },
  ],
  random: (r, n = r.int(1, 16)) => ({ sheep: n }),
  worst: (n) => ({ sheep: n }),

  approaches: [
    {
      id: 'pen-by-pen',
      name: 'Try the smallest and the middle pen',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are about n² / 12 ways, and each one is a step. 3,000 sheep have 750,000, a million have 83 billion.',
      idea: [
        'Agree to write the smallest pen first and the largest last. Then each way has only one form, and 4, 2, 3 never comes up beside 2, 3, 4.',
        'Try every size of the smallest pen, and for it every size of the middle one that is not smaller. What is left goes into the third pen. As long as the third one is not smaller than the middle one, count the way.',
      ],
      right: 'Three sizes can be put in rising order in exactly one way. So every way to split the herd belongs to one pair of smallest and middle size, and the two loops meet each such pair once.',
      use: 'When you want to see the ways themselves, or for up to some thousand sheep.',
      views: { table: TABLE },
      *steps({ sheep: n }) {
        const all = splits(n)
        yield { at: 'begin', say: `Three sizes in rising order, ${n} in all. Each row is a size of the smallest pen, each column one of the middle pen.`, vars: { ways: 0 }, table: table(n, []) }
        for (const [i, [a, b, c]] of all.entries()) yield { at: ['left', 'count'], say: `${a} and ${b}, so ${c} ${c === 1 ? 'is' : 'are'} left for the third pen. ${c === b ? `${b === a ? 'All three are' : 'The last two are'} equal, more is not possible in this row.` : c - b === 1 ? 'With one more in the middle the third would be smaller. The row ends.' : 'It is the largest, so this counts.'}`, vars: { ways: i + 1 }, table: table(n, all.slice(0, i + 1), { now: [[a, b]] }) }
        yield { at: 'end', say: all.length ? `No larger smallest pen fits, for three of them would need more than ${n} sheep. ${many(all.length, 'way')}.` : `${many(n, 'sheep').replace('sheeps', 'sheep')} cannot fill three pens. 0 ways.`, vars: { ways: all.length }, table: table(n, all, { good: all }) }
        return all.length
      },
      code: {
        python: `
def ways_into_pens(sheep):
    ways, smallest = 0, 1                          #@ begin
    while 3 * smallest <= sheep:
        middle = smallest
        while sheep - smallest - middle >= middle: #@ left
            ways += 1                              #@ count
            middle += 1
        smallest += 1
    return ways                                    #@ end
`,
        js: `
function waysIntoPens(sheep) {
  let ways = 0;                                    //@ begin
  for (let smallest = 1; 3 * smallest <= sheep; smallest++) {
    let middle = smallest;
    while (sheep - smallest - middle >= middle) {  //@ left
      ways++;                                      //@ count
      middle++;
    }
  }
  return ways;                                     //@ end
}
`,
        java: `
class Solution {
  static long waysIntoPens(int sheep) {
    long ways = 0;                                 //@ begin
    for (int smallest = 1; 3 * smallest <= sheep; smallest++) {
      int middle = smallest;
      while (sheep - smallest - middle >= middle) {  //@ left
        ways++;                                    //@ count
        middle++;
      }
    }
    return ways;                                   //@ end
  }
}
`,
        cpp: `
long long waysIntoPens(int sheep) {
  long long ways = 0;                              //@ begin
  for (int smallest = 1; 3 * smallest <= sheep; smallest++) {
    int middle = smallest;
    while (sheep - smallest - middle >= middle) {  //@ left
      ways++;                                      //@ count
      middle++;
    }
  }
  return ways;                                     //@ end
}
`,
      },
    },
    {
      id: 'a-whole-row-at-once',
      name: 'Count the middle pen in one go',
      time: 'O(n)', space: 'O(1)',
      cost: 'The smallest pen holds at most a third of the herd, so there are n / 3 rounds with one subtraction each: 333,333 for a million sheep.',
      idea: [
        'Fix only the smallest pen. The middle one then begins at the same size, because it must not be smaller. It ends at half of what is left, because the third one must not be smaller either.',
        'Every size between these two ends gives one way, and no others do. So you need not go through them. Their number is the last one minus the first one plus 1.',
        'Add these numbers up for each smallest pen up to a third of the herd.',
      ],
      right: 'For a fixed smallest pen a middle size fits exactly if it is at least as large as the smallest and at most half of the rest. These are whole numbers without a gap, so counting them by their ends misses none. And a smallest pen with more than a third would make the herd too large.',
      use: 'Whenever the last choice of a loop is a range without gaps. Then the innermost loop can go.',
      views: { table: TABLE },
      *steps({ sheep: n }) {
        const all = splits(n)
        let ways = 0
        yield { at: 'begin', say: 'Only the smallest pen is tried, one row after the other. How far a row goes can be worked out.', vars: { ways }, table: table(n, []) }
        for (const smallest of range(1, Math.floor(n / 3) + 1)) {
          const half = Math.floor((n - smallest) / 2), mine = all.filter(([a]) => a === smallest)
          ways += half - smallest + 1
          yield { at: ['half', 'add'], say: `Smallest pen ${smallest}: ${n - smallest} are left, and half of that is ${half}${(n - smallest) % 2 ? ', rounded down' : ''}. The middle pen goes from ${smallest} to ${half}: ${many(half - smallest + 1, 'way')}, ${ways} so far.`, vars: { smallest, half, ways }, table: table(n, all.filter(([a]) => a <= smallest), { now: mine }) }
        }
        yield { at: 'end', say: n < 3 ? 'Even one sheep for each pen would be too many. 0 ways.' : `${Math.floor(n / 3) + 1} in the smallest pen would be too many. The rows together hold ${many(ways, 'way')}.`, vars: { ways }, table: table(n, all, { good: all }) }
        return ways
      },
      code: {
        python: `
def ways_into_pens(sheep):
    ways = 0                                       #@ begin
    for smallest in range(1, sheep // 3 + 1):
        half = (sheep - smallest) // 2             #@ half
        ways += half - smallest + 1                #@ add
    return ways                                    #@ end
`,
        js: `
function waysIntoPens(sheep) {
  let ways = 0;                                    //@ begin
  for (let smallest = 1; 3 * smallest <= sheep; smallest++) {
    const half = Math.floor((sheep - smallest) / 2);  //@ half
    ways += half - smallest + 1;                   //@ add
  }
  return ways;                                     //@ end
}
`,
        java: `
class Solution {
  static long waysIntoPens(int sheep) {
    long ways = 0;                                 //@ begin
    for (int smallest = 1; 3 * smallest <= sheep; smallest++) {
      int half = (sheep - smallest) / 2;           //@ half
      ways += half - smallest + 1;                 //@ add
    }
    return ways;                                   //@ end
  }
}
`,
        cpp: `
long long waysIntoPens(int sheep) {
  long long ways = 0;                              //@ begin
  for (int smallest = 1; 3 * smallest <= sheep; smallest++) {
    int half = (sheep - smallest) / 2;             //@ half
    ways += half - smallest + 1;                   //@ add
  }
  return ways;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-orders-and-mend',
      name: 'Count the orders, then set them right',
      time: 'O(1)', space: 'O(1)',
      cost: 'A handful of multiplications, whether there are ten sheep or a million.',
      idea: [
        'If the pens had names, the count would be quick: let the sheep stand in a row and put two bars into the n - 1 gaps between them. That makes (n - 1) · (n - 2) / 2 orders.',
        'A way with three different sizes comes up in 6 of these orders. One with two equal sizes comes up only 3 times, and three equal sizes only once.',
        'So give every way what it lacks to 6: each one with two equal pens gets 3 more, and if all three are equal, 2 more on top. Now every way stands there six times, and dividing by 6 is right.',
      ],
      right: 'The size that two pens share can be any number from 1 on, as long as at least one sheep is left for the third. That is (n - 1) / 2 rounded down, and three equal pens are among them. So a way with exactly two equal pens has 3 + 3 = 6, three equal pens have 1 + 3 + 2 = 6, and all others had 6 from the start.',
      use: 'When you need the count for many different herds. For four pens and more the corrections get long, and a table is the better way.',
      views: { row: { type: 'row', label: 'the herd, cut by two bars', index: false }, orders: { type: 'grid', label: 'the same way in other orders' } },
      *steps({ sheep: n }) {
        const all = splits(n), orders = ((n - 1) * (n - 2)) / 2, pairs = Math.floor((n - 1) / 2), same = n % 3 ? 0 : 1
        const pens = ([a, b, c]) => ({ cells: Array(n).fill('o'), span: { first: [0, a - 1], second: [a, a + b - 1], third: [a + b, a + b + c - 1] } })
        const three = all.find((s) => new Set(s).size === 3), two = all.find((s) => new Set(s).size === 2)
        const list = (s) => ({ rows: s ? ordersOf(s) : [['', '', '']], tone: {} })
        yield { at: 'orders', say: n < 3 ? 'Two bars need two gaps. With fewer than three sheep there is no order at all.' : `${n} sheep in a row have ${many(n - 1, 'gap')}. Two bars make three pens with names: ${n - 1} · ${n - 2} / 2 = ${many(orders, 'order')}.`, vars: { orders }, row: n < 3 ? { cells: Array(n).fill('o'), span: {} } : pens(all[Math.min(1, all.length - 1)]), orders: list() }
        if (three) yield { at: [], say: `${three.join(', ')} are three different sizes. This way comes up in 6 orders.`, vars: {}, row: pens(three), orders: list(three) }
        if (two) yield { at: 'pairs', say: `${two.join(', ')} has two equal pens and only 3 orders. There are ${pairs} ways with equal pens${same ? `, ${n / 3}, ${n / 3}, ${n / 3} among them` : ''}. Each gets 3 more: ${orders} + ${3 * pairs} = ${orders + 3 * pairs}.`, vars: { orders, pairs }, row: pens(two), orders: list(two) }
        if (same) yield { at: 'same', say: `${n / 3}, ${n / 3}, ${n / 3} has only 1 order. With the 3 it got it is at 4, so it gets 2 more: ${orders + 3 * pairs + 2}.`, vars: { orders, pairs, same }, row: pens(all.at(-1)), orders: list(all.at(-1)) }
        const ways = (orders + 3 * pairs + 2 * same) / 6
        yield { at: 'end', say: `Now every way is there six times. ${orders + 3 * pairs + 2 * same} / 6 = ${ways}.`, vars: { orders, pairs, same } }
        return ways
      },
      code: {
        python: `
def ways_into_pens(sheep):
    orders = (sheep - 1) * (sheep - 2) // 2        #@ orders
    pairs = (sheep - 1) // 2                       #@ pairs
    same = 1 if sheep % 3 == 0 else 0              #@ same
    return (orders + 3 * pairs + 2 * same) // 6    #@ end
`,
        js: `
function waysIntoPens(sheep) {
  const orders = ((sheep - 1) * (sheep - 2)) / 2;  //@ orders
  const pairs = Math.floor((sheep - 1) / 2);       //@ pairs
  const same = sheep % 3 === 0 ? 1 : 0;            //@ same
  return (orders + 3 * pairs + 2 * same) / 6;      //@ end
}
`,
        java: `
class Solution {
  static long waysIntoPens(int sheep) {
    long orders = (long) (sheep - 1) * (sheep - 2) / 2;  //@ orders
    long pairs = (sheep - 1) / 2;                  //@ pairs
    long same = sheep % 3 == 0 ? 1 : 0;            //@ same
    return (orders + 3 * pairs + 2 * same) / 6;    //@ end
  }
}
`,
        cpp: `
long long waysIntoPens(int sheep) {
  long long orders = (long long)(sheep - 1) * (sheep - 2) / 2;  //@ orders
  long long pairs = (sheep - 1) / 2;               //@ pairs
  long long same = sheep % 3 == 0 ? 1 : 0;         //@ same
  return (orders + 3 * pairs + 2 * same) / 6;      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts every order of the pens',
      js: `
function waysIntoPens(sheep) {
  let ways = 0;
  for (let first = 1; first <= sheep - 2; first++) ways += sheep - first - 1;
  return ways;
}
`,
    },
    {
      name: 'Divides the orders by six',
      js: `
function waysIntoPens(sheep) {
  return Math.floor(((sheep - 1) * (sheep - 2)) / 12);
}
`,
    },
    {
      name: 'Lets the middle pen be larger than the last',
      js: `
function waysIntoPens(sheep) {
  let ways = 0;
  for (let smallest = 1; 3 * smallest <= sheep; smallest++) ways += sheep - 2 * smallest;
  return ways;
}
`,
    },
    {
      name: 'Puts a single sheep into the smallest pen',
      js: `
function waysIntoPens(sheep) {
  return sheep < 3 ? 0 : Math.floor((sheep - 1) / 2);
}
`,
    },
    {
      name: 'Wants three different sizes',
      js: `
function waysIntoPens(sheep) {
  let ways = 0;
  for (let smallest = 1; 3 * smallest + 3 <= sheep; smallest++) ways += Math.floor((sheep - smallest - 1) / 2) - smallest;
  return ways;
}
`,
    },
    {
      name: 'Stops just before equal pens',
      js: `
function waysIntoPens(sheep) {
  let ways = 0;
  for (let smallest = 1; 3 * smallest < sheep; smallest++) ways += Math.floor((sheep - smallest) / 2) - smallest + 1;
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the same way in several orders', text: 'For five sheep 1, 1, 3 and 3, 1, 1 look different on paper, but not in the meadow. Write the sizes from small to large and let every later one be at least as large. Then each way has one form.', wrong: 'Counts every order of the pens', shows: { sheep: 5 } },
    { title: 'Dividing the orders by six', text: 'That would be right if all three sizes were always different. Ways with two equal pens have only three orders, so the quotient is too small. For seven sheep it gives 2 and not 4.', wrong: 'Divides the orders by six', shows: { sheep: 7 } },
    { title: 'A middle pen that grows too far', text: 'The middle pen may hold at most half of what the smallest leaves over. Beyond that the third one is smaller, and the same three sizes have been counted already.', wrong: 'Lets the middle pen be larger than the last', shows: { sheep: 4 } },
  ],
  questions: [
    { q: 'Is there an even shorter formula?', a: 'The answer is always the whole number closest to n² / 12. For nine sheep that is 81 / 12 = 6.75, so 7. It follows from the count by orders, when you put in all six remainders that n can leave by 6.' },
    { q: 'What changes if pens may stay empty?', a: 'Put one more sheep into each pen first. Then no pen is empty, and the herd has three sheep more. So the answer for n with empty pens is the answer for n + 3 without them.' },
    { q: 'How does it go on with more pens?', a: 'Take the smallest pen away or one sheep out of every pen. With k pens that leads to a table: the ways for n and k come from the ways for n - 1 and k - 1, and from those for n - k and k.' },
    { q: 'And if the pens have names?', a: 'Then each order counts, and the two bars in the gaps are the whole answer: (n - 1) · (n - 2) / 2. That is the question of sharing equal things among people.' },
  ],
  related: ['ways-to-split-n-into-parts', 'share-things-among-people', 'ways-to-pay-an-amount'],
}
