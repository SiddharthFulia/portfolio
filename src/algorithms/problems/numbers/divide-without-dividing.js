const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 2147483647
const signed = (a, b, count) => Math.min(a < 0 !== b < 0 && count ? -count : count, MOST)
const times = (k, one = 'piece', many = 'pieces') => `${k} ${k === 1 ? one : many}`

// The tape in the first line, the pieces cut from it in the second one. `cuts` holds [length, name]
function tape(whole, cuts, tone = {}) {
  let from = 0
  const bars = cuts.map(([length, name]) => { const bar = [from, from + length, name ?? String(length)]; from += length; return bar })
  return { bars: [[0, whole, `tape: ${whole}`], ...bars], row: [0, ...bars.map(() => 1)], tone }
}
// The doubled pieces side by side, at most five of them
function doubled(lengths, counts, i, tone = {}) {
  const from = Math.max(0, Math.min(i - 2, lengths.length - 5)), show = range(from, Math.min(lengths.length, from + 5))
  return { rows: [show.map((k) => lengths[k]), show.map((k) => counts[k])], left: ['length', 'pieces'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter((k) => show.includes(k)).flatMap((k) => [[0, show.indexOf(k)], [1, show.indexOf(k)]])])) }
}
// The sentence about the signs, for the last step
const ending = (a, b, count) => {
  const out = signed(a, b, count)
  if (out !== count && out > 0) return `The result ${count} is one too large for 32 bits, so return ${MOST}.`
  return a < 0 !== b < 0 && count ? `The signs were different, so ${a} divided by ${b} is ${out}.` : `So ${a} divided by ${b} is ${out}.`
}

export default {
  rank: 654,
  title: 'Divide without dividing',
  known: ['binary long division'],
  also: ['divide two integers', 'integer division without operators', 'shift and subtract', 'restoring division'],
  level: 'medium',
  tags: ['maths', 'bit tricks'],
  topics: [],
  about: 'Divide two whole numbers when only plus, minus and comparing are allowed, with signs and the largest numbers.',

  task: [
    'On your calculator the keys for times, divided by and remainder are broken. Plus, minus and comparing still work. You need `a` divided by `b` all the same.',
    'Return how often `b` goes into `a` as a whole, and leave out what comes after the point: 100 / 7 is 14, and -17 / 5 is -3. If the result is larger than 2,147,483,647, return 2,147,483,647. The number `b` is never 0.',
  ],
  call: {
    name: 'divide',
    takes: {
      a: { type: 'int', label: 'Number to divide', min: -2147483648, max: 2147483647, most: 999 },
      b: { type: 'int', label: 'Divided by', min: -2147483648, max: 2147483647, most: 999 },
    },
    gives: 'int',
    valid: ({ b }) => (b === 0 ? 'Divided by: nothing can be divided by 0.' : undefined),
  },
  examples: [
    { in: { a: 100, b: 7 }, out: 14, why: '14 pieces of 7 make 98. A 15th one would need 105, and 2 are left over.' },
    { in: { a: -17, b: 5 }, out: -3, why: '3 fives go into 17. The signs are different, so the result is negative. The rest is dropped, so it is not -4.' },
    { in: { a: 21, b: 7 }, out: 3, why: 'Nothing is left over: the third piece fits exactly.' },
    { in: { a: 3, b: 8 }, out: 0, why: 'Not even one 8 fits into 3.' },
  ],
  limits: [
    { is: 'a and b from -2,147,483,648 to 2,147,483,647', so: 'These are all numbers with 32 bits. Subtracting one by one can take two billion rounds, so take larger pieces.' },
    { is: 'b is never zero', so: 'You do not have to check for it. But it can be negative, just like `a`.' },
  ],
  hints: [
    'Think of a tape that is 100 long. You cut off pieces of 7 and count them. When do you have to stop?',
    'You may add a number to itself. What do you get when you put two pieces of 7 together, and then two of those?',
    'With the lengths 7, 14, 28 and 56, how do you cut the tape in as few cuts as possible? How many pieces of 7 is each cut worth?',
  ],
  asks: {
    views: { tape: { type: 'intervals', label: 'a tape of 100, and pieces of 7' } },
    *steps() {
      const seven = (k) => range(0, k).map(() => [7])
      yield { say: 'The tape is 100 long. How many pieces of 7 can be cut from it?', tape: tape(100, seven(1), { now: [1] }) }
      yield { say: '14 pieces take up 98.', tape: tape(100, seven(14), { pair: range(1, 15) }) }
      yield { say: 'The last bit is only 2 long. It is no piece of 7, so it does not count.', tape: tape(100, [...seven(14), [2, '']], { bad: [15] }) }
      yield { say: 'So return 14, without anything after the point.', tape: tape(100, seven(14), { good: range(1, 15) }) }
    },
  },
  cases: [
    { name: 'Zero is divided', in: { a: 0, b: -9 } },
    { name: 'Both are negative', in: { a: -60, b: -8 } },
    { name: 'Only b is negative', in: { a: 50, b: -5 } },
    { name: 'Divided by one', in: { a: 45, b: 1 } },
    { name: 'One less than the double', in: { a: 27, b: 14 } },
    { name: 'The smallest divided by a large one', in: { a: -2147483648, b: 1073741824 } },
    { name: 'The largest divided by the smallest', in: { a: 2147483647, b: -2147483648 } },
    { name: 'The smallest divided by itself', in: { a: -2147483648, b: -2147483648 } },
  ],
  large: [1000000, 2147483647],
  random: (r, n) => (n ? { a: r.int(Math.ceil(n * 0.9), n) * r.pick([1, -1]), b: r.int(1, 9) * r.pick([1, -1]) } : { a: r.int(-99, 99), b: r.int(1, 12) * r.pick([1, 1, -1]) }),
  // The largest size is the one input whose result does not fit into 32 bits
  worst: (n) => (n === MOST ? { a: -MOST - 1, b: -1 } : { a: n, b: 1 }),

  approaches: [
    {
      id: 'cut-one-by-one',
      name: 'Cut off one piece after the other',
      time: 'O(q)', space: 'O(1)',
      growth: false,
      cost: 'One subtraction for each piece, so q of them when q is the result. Dividing two billion by 1 takes two billion rounds.',
      idea: ['Dividing asks how often a piece fits. So take `b` away from `a` and count, until less than one piece is left. The signs are put aside for that: calculate without them, and look at the end whether they were different.'],
      right: 'Each round takes away exactly one piece and adds 1 to the count. When it stops, less than one piece is left. So the count says how many whole pieces were in there, and what is left would only change the part after the point.',
      use: 'When you know that the result is small. For 100 / 7 it is quick enough, for two billion it is not.',
      views: { tape: { type: 'intervals', label: 'tape and pieces' } },
      *steps({ a, b }) {
        const whole = Math.abs(a), piece = Math.abs(b), q = Math.floor(whole / piece)
        const cuts = (k) => (q <= 14 ? range(0, k).map(() => [piece]) : k > 1 ? [[piece * (k - 1), times(k - 1)], [piece]] : k ? [[piece]] : [])
        const last = (k) => cuts(k).length
        yield { at: 'begin', say: a < 0 || b < 0 ? `Put the signs aside: the tape is ${whole} long, a piece ${piece}.` : `The tape is ${whole} long, a piece ${piece}. Nothing is cut off yet.`, vars: { rest: whole, count: 0 }, tape: tape(whole, []) }
        const stops = q <= 20 ? range(1, q + 1) : [1, 2, 3, q - 1, q]
        for (const k of stops) {
          const rest = whole - k * piece, far = k > 1 && !stops.includes(k - 1)
          yield { at: 'cut', say: far ? `Go on like this, always one piece of ${piece}. After ${k} of them ${rest} is left.` : `${rest + piece} is at least ${piece}, so cut off a piece. That is number ${k}, and ${rest} is left.`, vars: { rest, count: k }, tape: tape(whole, cuts(k), { now: [last(k)], pair: range(1, last(k)) }) }
        }
        const rest = whole - q * piece
        yield { at: 'end', say: `${rest} is less than ${piece}, so stop. ${ending(a, b, q)}`, vars: { rest, count: q }, tape: tape(whole, cuts(q), { good: range(1, last(q) + 1) }) }
        return signed(a, b, q)
      },
      code: {
        python: `
def divide(a, b):
    rest, piece = abs(a), abs(b)             #@ begin
    count = 0                                #@ begin
    while rest >= piece:
        rest -= piece                        #@ cut
        count += 1                           #@ cut
    if (a < 0) != (b < 0):
        count = -count
    return min(count, 2147483647)            #@ end
`,
        js: `
function divide(a, b) {
  let rest = Math.abs(a), count = 0;         //@ begin
  const piece = Math.abs(b);                 //@ begin
  while (rest >= piece) {
    rest -= piece;                           //@ cut
    count++;                                 //@ cut
  }
  if (a < 0 !== b < 0) count = 0 - count;
  return Math.min(count, 2147483647);        //@ end
}
`,
        java: `
class Solution {
  static int divide(int a, int b) {
    long rest = Math.abs((long) a), count = 0;   //@ begin
    long piece = Math.abs((long) b);         //@ begin
    while (rest >= piece) {
      rest -= piece;                         //@ cut
      count++;                               //@ cut
    }
    if (a < 0 != b < 0) count = -count;
    return (int) Math.min(count, Integer.MAX_VALUE);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
using namespace std;

int divide(int a, int b) {
  long long rest = llabs((long long)a), count = 0;   //@ begin
  long long piece = llabs((long long)b);     //@ begin
  while (rest >= piece) {
    rest -= piece;                           //@ cut
    count++;                                 //@ cut
  }
  if ((a < 0) != (b < 0)) count = -count;
  return (int)min(count, 2147483647LL);      //@ end
}
`,
      },
    },
    {
      id: 'doubled-pieces',
      name: 'Cut off long pieces first, each twice the one before',
      time: 'O(log q)', space: 'O(log q)',
      growth: false,
      cost: 'With q as the result, about log q doublings and as many looks back. For two billion pieces that is 31 of each.',
      idea: [
        'Two pieces of 7 put together are 14 long, two of those 28, and two of those 56. No multiplication is needed for that, only a number plus itself. Write down for each length how many pieces it is worth: 1, 2, 4, 8.',
        'Now cut with the longest one first, then with the next shorter one, down to the single piece. If a length fits, cut it off and count its pieces. If it does not, go on to the next. 100 needs only three cuts: 56, 28 and 14.',
      ],
      right: 'Each length is needed at most once. If it fitted twice, the next longer one would have fitted before, because that is exactly two of them. So after one look at each length the rest is shorter than the smallest, `b` itself. Then all whole pieces are cut off and counted.',
      use: 'When you want to explain or write it from memory: doubling and going back is easy to picture. It works in the same way for multiplying.',
      views: { tape: { type: 'intervals', label: 'tape and cuts' }, table: { type: 'grid', label: 'lengths, and how many pieces each is worth' } },
      *steps({ a, b }) {
        const whole = Math.abs(a), piece = Math.abs(b), lengths = [piece], counts = [1], cuts = []
        yield { at: 'begin', say: `${a < 0 || b < 0 ? 'Put the signs aside. ' : ''}The tape is ${whole} long, a single piece ${piece}.`, vars: { rest: whole, total: 0 }, tape: tape(whole, []), table: doubled(lengths, counts, 0, { now: [0] }) }
        while (lengths.at(-1) + lengths.at(-1) <= whole) {
          const i = lengths.length, l = lengths[i - 1], c = counts[i - 1]
          lengths.push(l + l)
          counts.push(c + c)
          yield { at: 'longer', say: `${l} + ${l} is ${l + l}. This length is worth ${c + c} pieces.`, vars: { rest: whole, total: 0 }, tape: tape(whole, []), table: doubled(lengths, counts, i, { now: [i], pair: [i - 1] }) }
        }
        let rest = whole, total = 0
        const used = []
        for (let i = lengths.length - 1; i >= 0; i--) {
          const fits = lengths[i] <= rest, before = rest
          if (fits) { rest -= lengths[i]; total += counts[i]; cuts.push([lengths[i]]); used.push(i) }
          yield {
            at: fits ? 'take' : 'look',
            say: fits ? `${lengths[i]} fits into ${before}. Cut it off: ${rest} is left, and ${times(counts[i], 'piece more is', 'pieces more are')} counted.` : `${lengths[i]} does not fit into ${before}.${i ? ' Go on to the next shorter one.' : ''}`,
            vars: { rest, total }, tape: tape(whole, cuts, { ...(fits && { now: [cuts.length] }), kept: range(1, cuts.length + (fits ? 0 : 1)) }), table: doubled(lengths, counts, i, { [fits ? 'now' : 'bad']: [i], kept: used.filter((x) => x !== i) }),
          }
        }
        yield { at: 'end', say: `${used.length > 1 ? `${used.map((i) => counts[i]).join(' + ')} is ${total}. `.replace(/^(.{70}).*$/, `Together that is ${total}. `) : ''}${ending(a, b, total)}`, vars: { rest, total }, tape: tape(whole, cuts, { good: range(1, cuts.length + 1) }), table: doubled(lengths, counts, lengths.length - 1, { good: used }) }
        return signed(a, b, total)
      },
      code: {
        python: `
def divide(a, b):
    rest, total = abs(a), 0                  #@ begin
    lengths, counts = [abs(b)], [1]          #@ begin
    while lengths[-1] + lengths[-1] <= rest:
        lengths.append(lengths[-1] + lengths[-1])   #@ longer
        counts.append(counts[-1] + counts[-1])      #@ longer
    while lengths:
        length, count = lengths.pop(), counts.pop()
        if length <= rest:                   #@ look
            rest -= length                   #@ take
            total += count                   #@ take
    if (a < 0) != (b < 0):
        total = -total
    return min(total, 2147483647)            #@ end
`,
        js: `
function divide(a, b) {
  let rest = Math.abs(a), total = 0;         //@ begin
  const lengths = [Math.abs(b)], counts = [1];   //@ begin
  let top = 0;
  while (lengths[top] + lengths[top] <= rest) {
    lengths.push(lengths[top] + lengths[top]);   //@ longer
    counts.push(counts[top] + counts[top]);  //@ longer
    top++;
  }
  for (let i = top; i >= 0; i--) {
    if (lengths[i] <= rest) {                //@ look
      rest -= lengths[i];                    //@ take
      total += counts[i];                    //@ take
    }
  }
  if (a < 0 !== b < 0) total = 0 - total;
  return Math.min(total, 2147483647);        //@ end
}
`,
        java: `
class Solution {
  static int divide(int a, int b) {
    long rest = Math.abs((long) a), total = 0;   //@ begin
    long[] lengths = new long[33], counts = new long[33];
    lengths[0] = Math.abs((long) b);         //@ begin
    counts[0] = 1;                           //@ begin
    int top = 0;
    while (lengths[top] + lengths[top] <= rest) {
      lengths[top + 1] = lengths[top] + lengths[top];   //@ longer
      counts[top + 1] = counts[top] + counts[top];      //@ longer
      top++;
    }
    for (int i = top; i >= 0; i--) {
      if (lengths[i] <= rest) {              //@ look
        rest -= lengths[i];                  //@ take
        total += counts[i];                  //@ take
      }
    }
    if (a < 0 != b < 0) total = -total;
    return (int) Math.min(total, Integer.MAX_VALUE);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int divide(int a, int b) {
  long long rest = llabs((long long)a), total = 0;   //@ begin
  vector<long long> lengths = {llabs((long long)b)}, counts = {1};   //@ begin
  while (lengths.back() + lengths.back() <= rest) {
    lengths.push_back(lengths.back() + lengths.back());   //@ longer
    counts.push_back(counts.back() + counts.back());      //@ longer
  }
  for (int i = (int)lengths.size() - 1; i >= 0; i--) {
    if (lengths[i] <= rest) {                //@ look
      rest -= lengths[i];                    //@ take
      total += counts[i];                    //@ take
    }
  }
  if ((a < 0) != (b < 0)) total = -total;
  return (int)min(total, 2147483647LL);      //@ end
}
`,
      },
    },
    {
      id: 'digit-by-digit',
      name: 'As at school, but in base two',
      time: 'O(1)', space: 'O(1)',
      cost: 'Always 32 rounds, one for each digit in base two, whatever the numbers are. Nothing has to be stored except the rest and the result.',
      idea: [
        'Remember dividing on paper: bring down the next digit, ask how often the 7 fits, write that down, go on with the rest. The hard part is the question how often, because with ten digits it can be anything from 0 to 9.',
        'In base two that question becomes easy. There the rest is always so small that `b` fits once or not at all. So bring down the next digit of `a`, which means: double the rest and add the digit. If the rest is now at least `b`, take `b` away and write a 1, otherwise write a 0.',
        'Writing a digit means: double the result and add the digit. In the code, `size >> place & 1` reads the digit of `a` at this place.',
      ],
      right: 'After each round the rest is smaller than `b`. Doubled and with one more digit it is still below two times `b`, so `b` fits at most once, and the digit 0 or 1 is always right. The digits brought down so far are divided correctly after every round, and after the last round that is the whole number.',
      use: 'When no memory should be used, or to see how a machine does it: small processors divide in just this way, digit by digit in base two.',
      views: { paper: { type: 'grid', label: 'both numbers in base two, digit under digit' } },
      *steps({ a, b }) {
        const whole = Math.abs(a), piece = Math.abs(b), bits = whole.toString(2).split('').map(Number), n = bits.length, out = Array(n).fill('')
        const paper = (i, tone = {}) => { const from = Math.max(0, Math.min(i - 5, n - 7)), show = range(from, Math.min(n, from + 7)); return { rows: [show.map((k) => bits[k]), show.map((k) => out[k])], top: show.map((k) => { const worth = 2 ** (n - 1 - k); return worth < 1000 ? String(worth) : '' }), left: ['a', 'result'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter(([, c]) => show.includes(c)).map(([r, c]) => [r, show.indexOf(c)])])) } }
        yield { at: 'begin', say: `In base two ${whole} is ${n > 12 ? `a number with ${n} digits` : bits.join('')}. In front of it stand only zeros, and they give zeros in the result.`, vars: { rest: 0, total: 0 }, paper: paper(0) }
        let rest = 0, total = 0
        for (let i = 0; i < n; i++) {
          const before = rest
          rest = rest + rest + bits[i]
          const brought = rest, fits = rest >= piece
          total += total
          if (fits) { rest -= piece; total++ }
          out[i] = fits ? 1 : 0
          yield { at: ['down', ...(fits ? ['fits'] : [])], say: `Bring down the ${bits[i]}: ${before} + ${before} + ${bits[i]} is ${brought}. ${fits ? `${piece} fits, so write 1 and keep ${rest}.` : `${piece} does not fit, so write 0.`}`, vars: { rest, total }, paper: paper(i, { now: [[0, i]], [fits ? 'good' : 'gone']: [[1, i]], kept: range(0, i).map((k) => [0, k]) }) }
        }
        yield { at: 'end', say: `The digits below are worth ${total}, and ${rest} is left over. ${ending(a, b, total)}`, vars: { rest, total }, paper: paper(n - 1, { good: range(0, n).filter((k) => out[k]).map((k) => [1, k]) }) }
        return signed(a, b, total)
      },
      code: {
        python: `
def divide(a, b):
    size, piece = abs(a), abs(b)
    rest = total = 0                         #@ begin
    for place in range(31, -1, -1):
        rest = rest + rest + (size >> place & 1)   #@ down
        total += total                       #@ down
        if rest >= piece:
            rest -= piece                    #@ fits
            total += 1                       #@ fits
    if (a < 0) != (b < 0):
        total = -total
    return min(total, 2147483647)            #@ end
`,
        js: `
function divide(a, b) {
  const size = Math.abs(a), piece = Math.abs(b);
  let rest = 0, total = 0;                   //@ begin
  for (let place = 31; place >= 0; place--) {
    rest = rest + rest + ((size >>> place) & 1);   //@ down
    total += total;                          //@ down
    if (rest >= piece) {
      rest -= piece;                         //@ fits
      total++;                               //@ fits
    }
  }
  if (a < 0 !== b < 0) total = 0 - total;
  return Math.min(total, 2147483647);        //@ end
}
`,
        java: `
class Solution {
  static int divide(int a, int b) {
    long size = Math.abs((long) a), piece = Math.abs((long) b);
    long rest = 0, total = 0;                //@ begin
    for (int place = 31; place >= 0; place--) {
      rest = rest + rest + (size >> place & 1);   //@ down
      total += total;                        //@ down
      if (rest >= piece) {
        rest -= piece;                       //@ fits
        total++;                             //@ fits
      }
    }
    if (a < 0 != b < 0) total = -total;
    return (int) Math.min(total, Integer.MAX_VALUE);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
using namespace std;

int divide(int a, int b) {
  long long size = llabs((long long)a), piece = llabs((long long)b);
  long long rest = 0, total = 0;             //@ begin
  for (int place = 31; place >= 0; place--) {
    rest = rest + rest + (size >> place & 1);   //@ down
    total += total;                          //@ down
    if (rest >= piece) {
      rest -= piece;                         //@ fits
      total++;                               //@ fits
    }
  }
  if ((a < 0) != (b < 0)) total = -total;
  return (int)min(total, 2147483647LL);      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the signs',
      js: `
function divide(a, b) {
  return Math.min(Math.floor(Math.abs(a) / Math.abs(b)), 2147483647);
}
`,
    },
    {
      name: 'Rounds down instead of dropping the rest',
      js: `
function divide(a, b) {
  return Math.min(Math.floor(a / b), 2147483647);
}
`,
    },
    {
      name: 'Stops when the rest is exactly one piece long',
      js: `
function divide(a, b) {
  const size = Math.abs(a), piece = Math.abs(b);
  let count = Math.floor(size / piece);
  if (count > 0 && size % piece === 0) count--;
  return Math.min(a < 0 !== b < 0 ? 0 - count : count, 2147483647);
}
`,
    },
    {
      name: 'Forgets that one result is too large',
      js: `
function divide(a, b) {
  return Math.trunc(a / b) + 0;
}
`,
      why: 'Only one input in the whole range gives a result beyond 32 bits, so only one test can show it.',
    },
  ],
  mistakes: [
    { title: 'Forgetting the signs', text: 'Without the signs, -17 / 5 becomes 3. Note at the beginning whether exactly one of the two numbers is negative, and turn the result around at the end.', wrong: 'Forgets the signs', shows: { a: -17, b: 5 } },
    { title: 'Rounding down below zero', text: 'The rest is dropped, so -3.4 becomes -3. Rounding down gives -4. In Python `-17 // 5` does exactly that, while Java and C++ drop the rest.', wrong: 'Rounds down instead of dropping the rest', shows: { a: -17, b: 5 } },
    { title: 'Leaving the last piece on the tape', text: 'With `rest > piece` the loop ends when the rest is exactly as long as a piece. But that one still fits. It only shows when nothing is left over.', wrong: 'Stops when the rest is exactly one piece long', shows: { a: 21, b: 7 } },
    { title: 'The one result that does not fit', text: 'There is one more negative number with 32 bits than there are positive ones. So -2,147,483,648 divided by -1 would be 2,147,483,648, and that is one too large. Even `Math.abs` goes wrong with this number in Java, unless you change to 64 bits before.' },
  ],
  questions: [
    { q: 'What if there are no numbers with 64 bits?', a: 'Then work with negative numbers only, for the result too. Every 32-bit number has a negative partner, but -2,147,483,648 has no positive one. The comparisons go the other way around. Double a length only if it is at least -1,073,741,824, or it no longer fits. Answer -2,147,483,648 / -1 at the very beginning.' },
    { q: 'Can I multiply in the same way?', a: 'Yes. For 13 times 7 double the 7: 7, 14, 28, 56. Since 13 is 8 + 4 + 1, add 56, 28 and 7, which is 91. People in Egypt calculated like this nearly 4000 years ago, and they divided like this too.' },
    { q: 'Why do both fast ways find the same 8 + 4 + 2?', a: 'Because 14 is 1110 in base two. The long cuts are the digits 1 of the result: 56 is 8 pieces, 28 is 4, 14 is 2. The single piece was not needed, so the last digit is 0.' },
    { q: 'Do I ever need this?', a: 'Rarely in your own program, since the computer has a command for it. But small chips without that command do it in just this way, and dividing numbers with hundreds of digits is built on the same idea.' },
  ],
  related: ['write-a-number-in-another-base', 'power-by-halving', 'greatest-common-divisor'],
}
