const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 1000000000000
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const primeUpTo = (n) => { for (let p = n % 2 ? n : n - 1; ; p -= 2) { let d = 3; while (d * d <= p && p % d) d += 2; if (d * d > p) return p } }
const row = (top, layers) => range(top, top + layers)
const bars = (top, layers, tone = {}) => ({ cells: row(top, layers), tone })

// The way through all heights as JavaScript, with the places open where people go wrong
const heights = ({ go = 'k * (k + 1) / 2 <= cans', fits = 'rest % k === 0', rest = 'cans - k * (k - 1) / 2', out = '[ways, layers, top]' } = {}) => `
function stacks(cans) {
  let ways = 0, layers = 0, top = 0;
  for (let k = 1; ${go}; k++) {
    const rest = ${rest};
    if (${fits}) {
      ways++;
      layers = k;
      top = rest / k;
    }
  }
  return ${out};
}
`
// The way through the divisors, with other places open
const divisors = ({ odd = 'while (odd % 2 === 0) odd /= 2;', step = 2, both = 'new Set([d, odd / d])', height = 'Math.min(e, 2 * cans / e)' } = {}) => `
function stacks(cans) {
  let odd = cans, ways = 0, layers = 1;
  ${odd}
  for (let d = 1; d * d <= odd; d += ${step}) {
    if (odd % d !== 0) continue;
    for (const e of ${both}) {
      ways++;
      layers = Math.max(layers, ${height});
    }
  }
  return [ways, layers, (cans - layers * (layers - 1) / 2) / layers];
}
`

export default {
  rank: 25010,
  title: 'How often is n a sum of numbers in a row',
  known: ['consecutive numbers sum', 'polite number'],
  also: ['sum of consecutive integers', 'politeness of a number', 'count odd divisors', 'ways to write n as consecutive positive integers'],
  level: 'medium',
  sections: ['arrays'],
  parts: { numbers: 'powers-and-sequences' },
  tags: ['maths', 'counting', 'sliding window'],
  topics: [],
  about: 'A stack of cans has one can more in each layer than in the one above. In how many ways can you stack all cans, and how high?',

  task: [
    'You stack tins for a shop window. In each layer stands exactly **one can more** than in the layer above it. The top layer can have any number of cans from 1 up, and all `cans` have to be used.',
    'Return a list with three numbers: in how many ways that is possible, how many layers the **highest** of these stacks has, and how many cans stand in its top layer.',
    'A single layer with all cans counts as a stack too.',
  ],
  call: {
    name: 'stacks',
    takes: { cans: { type: 'long', label: 'Cans', min: 1, max: MOST, most: 99 } },
    gives: 'long[]',
  },
  examples: [
    { in: { cans: 27 }, out: [4, 6, 2], why: '27, 13 + 14, 8 + 9 + 10 and 2 + 3 + 4 + 5 + 6 + 7. The last one has 6 layers, with 2 cans on top.' },
    { in: { cans: 32 }, out: [1, 1, 32], why: 'Only the single layer with all 32 cans works. So that is the highest stack as well.' },
    { in: { cans: 55 }, out: [4, 10, 1], why: '55, 27 + 28, 9 + 10 + 11 + 12 + 13 and all numbers from 1 to 10.' },
  ],
  limits: [
    { is: 'cans goes from 1 to 1,000,000,000,000', so: 'Going through all sizes of the top layer takes far too long. Use 64 bits. In JavaScript everything stays exact, the largest number on the way is twice as large.' },
    { is: 'The highest stack has at most 1,414,213 layers', so: 'Already 1 + 2 + 3 and so on up to there need a trillion cans. So trying every number of layers is possible.', met: ({ cans }) => cans === MOST },
  ],
  hints: [
    'Try it with a fixed number of layers, for example 3. Take one can from the second layer and two from the third. What do all layers look like now?',
    'So for k layers there is at most one stack, and a single division tells whether it exists. How many layers can there be at most?',
    'With an odd number of layers the middle one is the average, and the cans are layers times middle. What does that say about the divisors of the number? And which stack belongs to a divisor that seems too large?',
  ],
  asks: {
    views: { stack: { type: 'row', bars: true, index: false, label: 'cans in each layer, from the top' } },
    *steps() {
      yield { say: '27 cans. 8, 9 and 10 cans in three layers use all of them: this is one way.', vars: { cans: 27 }, stack: bars(8, 3) }
      yield { say: '13 and 14 cans in two layers work as well, and so does a single layer with 27.', vars: { cans: 27 }, stack: bars(13, 2) }
      yield { say: '6, 9 and 12 make 27 too. But here 3 cans come with each layer, so it does not count.', vars: { cans: 27 }, stack: { cells: [6, 9, 12], tone: { bad: [0, 1, 2] } } }
      yield { say: 'The highest stack has 6 layers and 2 cans on top. There are 4 ways, so return [4, 6, 2].', vars: { cans: 27 }, stack: bars(2, 6, { good: range(0, 6) }) }
    },
  },
  hidden: [
    { name: 'A single can', in: { cans: 1 }, breaks: 'Beginning with two layers. One can is a stack of one layer.', catches: ['Puts an empty layer on top'] },
    { name: 'A power of two', in: { cans: 64 }, breaks: 'Counting every divisor. 64 has seven of them, but 1 is the only odd one.', catches: ['Counts even divisors as well'] },
    { name: 'The square of seven', in: { cans: 49 }, breaks: 'Counting a divisor twice that is its own partner. 7 · 7 is one stack, not two.', catches: ['Counts the middle divisor twice'] },
    { name: 'An even number with a square inside', in: { cans: 36 }, breaks: 'The same after the twos are taken out. 3 · 3 is left of 36, and there are 3 ways.', catches: ['Counts the middle divisor twice'] },
    { name: 'One can on top', in: { cans: 66 }, breaks: 'Going one layer too far. 1 to 11 make 66, and with 12 layers nothing would stand on top.', catches: ['Puts an empty layer on top'] },
    { name: 'A higher stack than the root says', in: { cans: 78 }, breaks: 'Ending at the root, which is below 9. The highest stack has 12 layers, from 1 to 12.', catches: ['Stops at the root of n'] },
    { name: 'A prime number', in: { cans: 83 }, breaks: 'Believing that a prime number cannot be split. Here it is 41 + 42, and every odd number has such a stack.', catches: ['Takes the largest odd divisor as height', 'Tells the bottom layer'] },
    { name: 'Largest number of cans', size: MOST, make: (r, n) => ({ cans: n }), breaks: 'Moving a window over all sizes of a layer. There are half a trillion of them.', catches: ['move-a-window', 'Counts even divisors as well'] },
    { name: 'Largest prime number of cans', size: MOST, make: (r, n) => ({ cans: primeUpTo(n) }), want: ({ cans }) => [2, 2, (cans - 1) / 2], breaks: 'Hoping that the number gets smaller soon. With a prime all divisors up to the root are tried for nothing.', catches: ['move-a-window'] },
    { name: 'The square of a large prime', size: MOST, make: (r, n) => ({ cans: primeUpTo(Math.max(3, Math.floor(Math.sqrt(n)))) ** 2 }), breaks: 'Stopping just before the root. The only divisor in the middle is the root itself.', catches: ['Counts the middle divisor twice', 'move-a-window'] },
    { name: 'Highest stack of all', size: MOST, make: (r, n) => { let k = Math.floor(Math.sqrt(2 * n)); while (k * (k + 1) / 2 > n) k--; return { cans: k * (k + 1) / 2 } }, breaks: 'A bound for the layers that is a little too small. 1,414,213 layers with one can on top use all cans.', catches: ['Stops at the root of n', 'move-a-window'] },
    { name: 'Very many odd divisors', size: MOST, make: (r, n) => { let p = 1; for (const q of [3, 5, 7, 3, 11, 13, 5, 17, 3, 19, 23, 3]) if (p * q <= n) p *= q; return { cans: p } }, breaks: 'Counting pairs of divisors only once, or not finding the partner of a small one.', catches: ['move-a-window', 'Stops at the root of n'] },
    { name: 'Large numbers, by chance', size: MOST, make: 'random', breaks: 'Calculating in 32 bits, or trying every top layer.', catches: ['move-a-window'] },
  ],
  random: (r, size) => ({ cans: size ? r.int(Math.max(1, Math.floor(size / 2)), size) : r.pick([r.int(1, 99), r.int(1, 99), r.pick([45, 63, 75, 90, 81, 25, 21, 10])]) }),
  worst: (n) => ({ cans: n % 2 ? n : n - 1 }),

  approaches: [
    {
      id: 'move-a-window',
      name: 'Move a window over the numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'The window moves over all numbers up to half of the cans. With a trillion cans these are 500 billion steps for each end.',
      idea: [
        'Write the numbers 1, 2, 3 and so on in a row. A stack is a **window** of neighbours with the right sum. Its left end is the top layer, its right end the one at the bottom.',
        'Begin with 1 on top and put larger layers below until all cans are used. If the sum is exactly right, that is a way. Then take the top layer away and go on.',
        'The bottom never has to go back. And from half of the cans on even two layers are too much. Then only the single layer is left.',
      ],
      right: 'For each top layer the sum grows with every layer, so there is at most one stack, and it is found when the sum reaches the number of cans for the first time. If the top layer gets larger, the old bottom is never too far: without it the sum was too small even with one more layer on top. And the first stack found has the smallest top, so it is the highest.',
      use: 'For small numbers, and for a list of other positive numbers, where no formula helps.',
      views: { stack: { type: 'row', bars: true, index: false, label: 'layers in the window' }, found: { type: 'row', index: false, label: 'layers of the stacks found' } },
      *steps({ cans }) {
        let ways = 1, layers = 1, top = cans, sum = 0, high = 0
        const found = [1], all = () => ({ cells: [...found], tone: { now: [found.length - 1] } })
        yield { at: 'begin', say: `The single layer with ${plural(cans, 'can')} always works. Now look for stacks with more layers, with 1 on top first.`, vars: { ways, layers, top }, stack: { cells: [cans] }, found: all() }
        let low = 1
        for (; 2 * low + 1 <= cans; low++) {
          const from = high
          while (sum < cans) { high++; sum += high }
          const hit = sum === cans
          if (hit) { ways++; if (layers === 1) { layers = high - low + 1; top = low } found.push(high - low + 1) }
          yield { at: [...(high > from ? ['grow'] : []), ...(hit ? ['found'] : [])], say: hit ? `${low} to ${high} make ${sum}. That is a stack with ${high - low + 1} layers.` : `${low} to ${high} make ${sum}, which is ${sum - cans} too many. So none begins with ${low}.`, vars: { low, high, ways }, stack: bars(low, high - low + 1, hit ? { good: range(0, high - low + 1) } : {}), found: hit ? all() : { cells: [...found] } }
          sum -= low
        }
        yield { at: 'end', say: `With ${low} on top two layers need ${2 * low + 1} cans. So that is all: ${plural(ways, 'way')}, and the highest has ${plural(layers, 'layer')}.`, vars: { ways, layers, top }, stack: bars(top, layers, { good: range(0, layers) }), found: { cells: [...found] } }
        return [ways, layers, top]
      },
      code: {
        python: `
def stacks(cans):
    ways, layers, top = 1, 1, cans       #@ begin
    low, high, total = 1, 0, 0
    while 2 * low + 1 <= cans:
        while total < cans:
            high += 1                    #@ grow
            total += high                #@ grow
        if total == cans:
            ways += 1                    #@ found
            if layers == 1:
                layers, top = high - low + 1, low
        total -= low
        low += 1
    return [ways, layers, top]           #@ end
`,
        js: `
function stacks(cans) {
  let ways = 1, layers = 1, top = cans;  //@ begin
  let high = 0, sum = 0;
  for (let low = 1; 2 * low + 1 <= cans; low++) {
    while (sum < cans) sum += ++high;    //@ grow
    if (sum === cans) {
      ways++;                            //@ found
      if (layers === 1) {
        layers = high - low + 1;
        top = low;
      }
    }
    sum -= low;
  }
  return [ways, layers, top];            //@ end
}
`,
        java: `
class Solution {
  static long[] stacks(long cans) {
    long ways = 1, layers = 1, top = cans;   //@ begin
    long high = 0, sum = 0;
    for (long low = 1; 2 * low + 1 <= cans; low++) {
      while (sum < cans) sum += ++high;  //@ grow
      if (sum == cans) {
        ways++;                          //@ found
        if (layers == 1) {
          layers = high - low + 1;
          top = low;
        }
      }
      sum -= low;
    }
    return new long[] {ways, layers, top};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> stacks(long long cans) {
  long long ways = 1, layers = 1, top = cans;   //@ begin
  long long high = 0, sum = 0;
  for (long long low = 1; 2 * low + 1 <= cans; low++) {
    while (sum < cans) sum += ++high;    //@ grow
    if (sum == cans) {
      ways++;                            //@ found
      if (layers == 1) {
        layers = high - low + 1;
        top = low;
      }
    }
    sum -= low;
  }
  return {ways, layers, top};            //@ end
}
`,
      },
    },
    {
      id: 'try-every-height',
      name: 'Try every number of layers',
      time: 'O(√n)', space: 'O(1)',
      cost: 'One division for each number of layers. With a trillion cans there are 1,414,213 of them.',
      idea: [
        'Don\'t ask for the top layer but for the **number of layers** k. Each layer has as many cans as the top one, and then some more: 1 more in the second layer, 2 in the third, up to k - 1 at the bottom.',
        'Put these extra cans aside. They are k · (k - 1) / 2. What is left must be shared equally by all k layers. If that works out, the share is the top layer, and there is exactly one stack with k layers.',
        'Go on as long as at least one can is left for each layer.',
      ],
      right: 'A stack with k layers and t cans on top has k · t + k · (k - 1) / 2 cans. For a fixed k only t is open, so there is one stack if the rest can be divided by k, and none otherwise. The extra cans grow with the square of k, so the loop ends near the root of 2n. The last hit has the most layers.',
      use: 'In most cases. It is short, and the highest stack comes for free.',
      views: { stack: { type: 'grid', label: 'the same in each layer, and the extra cans' }, found: { type: 'row', index: false, label: 'layers of the stacks found' } },
      *steps({ cans }) {
        let ways = 0, layers = 0, top = 0, k = 1
        const found = []
        for (; k * (k + 1) / 2 <= cans; k++) {
          const extra = k * (k - 1) / 2, rest = cans - extra, hit = rest % k === 0
          if (hit) { ways++; layers = k; top = rest / k; found.push(k) }
          yield { at: ['rest', ...(hit ? ['found'] : [])], say: k === 1 ? `1 layer needs no extra cans. All ${cans} stand in it.` : hit ? `${k} layers: ${cans} - ${extra} = ${rest}, and ${rest} / ${k} = ${top}. So ${top} ${top === 1 ? 'stands' : 'stand'} on top.` : `${k} layers: ${cans} - ${extra} = ${rest}, and that cannot be shared by ${k} layers.`, vars: { k, rest, ways }, stack: { rows: range(0, k).map((i) => [hit ? top : '?', i, hit ? top + i : '?']), top: ['same', 'more', 'cans'], left: range(1, k + 1), tone: hit ? { good: range(0, k).map((i) => [i, 2]) } : { bad: range(0, k).map((i) => [i, 0]) } }, found: { cells: found.length ? [...found] : ['–'], tone: hit ? { now: [found.length - 1] } : {} } }
        }
        yield { at: 'end', say: `${k} layers need at least ${k * (k + 1) / 2} cans, which is too many. So there ${ways === 1 ? 'is 1 way' : `are ${ways} ways`}, and the highest has ${plural(layers, 'layer')}.`, vars: { ways, layers, top }, stack: { rows: range(0, layers).map((i) => [top, i, top + i]), top: ['same', 'more', 'cans'], left: range(1, layers + 1), tone: { good: range(0, layers).map((i) => [i, 2]) } }, found: { cells: [...found] } }
        return [ways, layers, top]
      },
      code: {
        python: `
def stacks(cans):
    ways = layers = top = 0
    k = 1
    while k * (k + 1) // 2 <= cans:
        rest = cans - k * (k - 1) // 2   #@ rest
        if rest % k == 0:
            ways += 1                    #@ found
            layers, top = k, rest // k   #@ found
        k += 1
    return [ways, layers, top]           #@ end
`,
        js: `
function stacks(cans) {
  let ways = 0, layers = 0, top = 0;
  for (let k = 1; k * (k + 1) / 2 <= cans; k++) {
    const rest = cans - k * (k - 1) / 2; //@ rest
    if (rest % k === 0) {
      ways++;                            //@ found
      layers = k;                        //@ found
      top = rest / k;                    //@ found
    }
  }
  return [ways, layers, top];            //@ end
}
`,
        java: `
class Solution {
  static long[] stacks(long cans) {
    long ways = 0, layers = 0, top = 0;
    for (long k = 1; k * (k + 1) / 2 <= cans; k++) {
      long rest = cans - k * (k - 1) / 2;   //@ rest
      if (rest % k == 0) {
        ways++;                          //@ found
        layers = k;                      //@ found
        top = rest / k;                  //@ found
      }
    }
    return new long[] {ways, layers, top};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> stacks(long long cans) {
  long long ways = 0, layers = 0, top = 0;
  for (long long k = 1; k * (k + 1) / 2 <= cans; k++) {
    long long rest = cans - k * (k - 1) / 2;   //@ rest
    if (rest % k == 0) {
      ways++;                            //@ found
      layers = k;                        //@ found
      top = rest / k;                    //@ found
    }
  }
  return {ways, layers, top};            //@ end
}
`,
      },
    },
    {
      id: 'one-stack-for-each-odd-divisor',
      name: 'One stack for each odd divisor',
      time: 'O(√n)', space: 'O(1)',
      cost: 'Only odd numbers up to the root of the cans are tried, at most 500,000. That is about a third of the work before.',
      idea: [
        'Let d be an **odd divisor** of the number of cans. Then put cans / d in the middle layer, and as many layers above it as below it. Each layer above lacks as many cans as its partner below has more, so the sum is right.',
        'If d is large, the upper layers fall to 0 and below. That does no harm: -2, -1, 0, 1 and 2 add up to nothing. Cross them out, and a stack with fewer layers is left. It has **2 · cans / d** layers then.',
        'So each odd divisor gives exactly one stack. Take all twos out of the number, and look for the divisors of what is left, always two at a time.',
      ],
      right: [
        'Every stack comes from one odd divisor only. If its number of layers is odd, this is the divisor, and the middle layer is the other factor. If it is even, top and bottom together are an odd number, because they differ by an odd number. All pairs from outside to inside have this sum, so it is a divisor of twice the cans, and being odd, also of the cans.',
        'In the other direction d gives d layers, or 2 · cans / d if the upper ones are crossed out, whichever is smaller. The first kind is odd, the second is even. So no two divisors lead to the same stack, and there are as many ways as odd divisors.',
      ],
      use: 'When the divisors or prime factors are known already. Then the ways can be counted without any search.',
      views: { stack: { type: 'row', index: false, label: 'layers around the middle' }, found: { type: 'map', label: 'odd divisor → layers' } },
      *steps({ cans }) {
        let odd = cans, ways = 0, layers = 1
        while (odd % 2 === 0) odd /= 2
        const found = new Map(), draw = (e) => { const mid = cans / e, half = (e - 1) / 2, low = mid - half, high = mid + half, clear = low > 0 ? 0 : 1 - 2 * low, rest = row(low > 0 ? low : 1 - low, high - (low > 0 ? low : 1 - low) + 1), front = clear > 3 ? ['…', 0, '…'] : range(low, low + clear), back = rest.length + front.length > 9 ? [...rest.slice(0, 2), '…', ...rest.slice(-2)] : rest; return { cells: [...front, ...back], tone: { gone: range(0, front.length), good: range(front.length, front.length + back.length) } } }
        yield { at: 'begin', say: odd === cans ? `${cans} is odd, so there are no twos to take out. Look for its divisors.` : odd === 1 ? `${cans} is made of twos only. 1 is left, and that is the only odd divisor.` : `Take all twos out of ${cans}. ${odd} is left, and its divisors are the odd ones of ${cans}.`, vars: { odd }, stack: { cells: [cans] }, found: { pairs: [] } }
        let d = 1
        for (; d * d <= odd; d += 2) {
          if (odd % d !== 0) { yield { at: 'divide', say: `${d} does not divide ${odd}, so it gives no stack.`, vars: { d, ways }, stack: { cells: ['–'] }, found: { pairs: [...found] } }; continue }
          for (const e of new Set([d, odd / d])) {
            const high = Math.min(e, 2 * cans / e)
            ways++; if (high > layers) layers = high
            found.set(e, high)
            yield { at: ['divide', e === d ? 'small' : 'large'], say: e === 1 ? `1 layer with ${cans} in the middle: the single layer.` : high === e ? `${e} layers with ${cans} / ${e} = ${cans / e} in the middle. All have at least one can.` : `${e} layers with ${cans / e} in the middle. Those from ${cans / e - (e - 1) / 2} to ${(e - 1) / 2 - cans / e} cancel out, and ${high} are left.`, vars: { d, ways, layers }, stack: draw(e), found: { pairs: [...found], tone: { now: [e] } } }
          }
        }
        const top = (cans - layers * (layers - 1) / 2) / layers, best = [...found].find(([, h]) => h === layers)[0]
        yield { at: 'end', say: `${d} · ${d} is more than ${odd}, so all divisors are found. ${plural(ways, 'way')}, and the highest stack has ${plural(layers, 'layer')} with ${top} on top.`, vars: { ways, layers, top }, stack: draw(best), found: { pairs: [...found], tone: { good: [best] } } }
        return [ways, layers, top]
      },
      code: {
        python: `
def stacks(cans):
    odd = cans
    while odd % 2 == 0:
        odd //= 2
    ways, layers, d = 0, 1, 1            #@ begin
    while d * d <= odd:
        if odd % d == 0:                 #@ divide
            ways += 1                    #@ small
            layers = max(layers, min(d, 2 * cans // d))   #@ small
            other = odd // d
            if other != d:
                ways += 1                #@ large
                layers = max(layers, min(other, 2 * cans // other))   #@ large
        d += 2
    top = (cans - layers * (layers - 1) // 2) // layers
    return [ways, layers, top]           #@ end
`,
        js: `
function stacks(cans) {
  let odd = cans;
  while (odd % 2 === 0) odd /= 2;
  let ways = 0, layers = 1;              //@ begin
  for (let d = 1; d * d <= odd; d += 2) {
    if (odd % d !== 0) continue;         //@ divide
    ways++;                              //@ small
    layers = Math.max(layers, Math.min(d, 2 * cans / d));   //@ small
    const other = odd / d;
    if (other !== d) {
      ways++;                            //@ large
      layers = Math.max(layers, Math.min(other, 2 * cans / other));   //@ large
    }
  }
  const top = (cans - layers * (layers - 1) / 2) / layers;
  return [ways, layers, top];            //@ end
}
`,
        java: `
class Solution {
  static long[] stacks(long cans) {
    long odd = cans;
    while (odd % 2 == 0) odd /= 2;
    long ways = 0, layers = 1;           //@ begin
    for (long d = 1; d * d <= odd; d += 2) {
      if (odd % d != 0) continue;        //@ divide
      ways++;                            //@ small
      layers = Math.max(layers, Math.min(d, 2 * cans / d));   //@ small
      long other = odd / d;
      if (other != d) {
        ways++;                          //@ large
        layers = Math.max(layers, Math.min(other, 2 * cans / other));   //@ large
      }
    }
    long top = (cans - layers * (layers - 1) / 2) / layers;
    return new long[] {ways, layers, top};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> stacks(long long cans) {
  long long odd = cans;
  while (odd % 2 == 0) odd /= 2;
  long long ways = 0, layers = 1;        //@ begin
  for (long long d = 1; d * d <= odd; d += 2) {
    if (odd % d != 0) continue;          //@ divide
    ways++;                              //@ small
    layers = max(layers, min(d, 2 * cans / d));   //@ small
    long long other = odd / d;
    if (other != d) {
      ways++;                            //@ large
      layers = max(layers, min(other, 2 * cans / other));   //@ large
    }
  }
  long long top = (cans - layers * (layers - 1) / 2) / layers;
  return {ways, layers, top};            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Stops at the root of n', js: heights({ go: 'k * k <= cans' }) },
    { name: 'Puts an empty layer on top', js: heights({ go: 'k * (k - 1) / 2 <= cans' }) },
    { name: 'Counts even divisors as well', js: divisors({ odd: '', step: 1, height: 'e % 2 ? Math.min(e, 2 * cans / e) : 1' }) },
    { name: 'Counts the middle divisor twice', js: divisors({ both: '[d, odd / d]' }) },
    { name: 'Takes the largest odd divisor as height', js: divisors({ height: 'e' }) },
    { name: 'Tells the bottom layer', js: heights({ out: '[ways, layers, top + layers - 1]' }) },
  ],
  mistakes: [
    { title: 'Ending at the root of the cans', text: 'k layers need at least k · (k + 1) / 2 cans, and that is only about half of k · k. So there can be 1.4 times as many layers as the root says.', wrong: 'Stops at the root of n', shows: { cans: 10 } },
    { title: 'Counting all divisors', text: 'With an even number of layers there is no layer in the middle. So an even divisor says nothing, and 14 has two ways and not four.', wrong: 'Counts even divisors as well', shows: { cans: 14 } },
    { title: 'Counting a square twice', text: 'Divisors come in pairs, but the root of a square is its own partner. Look whether both are equal before you count the second one.', wrong: 'Counts the middle divisor twice', shows: { cans: 25 } },
    { title: 'Letting the top layer be empty', text: 'If the extra cans use up everything, 0 is left for each layer, and 0 can be divided by anything. But a layer without cans is none.', wrong: 'Puts an empty layer on top', shows: { cans: 21 } },
    { title: 'Forgetting the smallest stack', text: 'The task counts a single layer as well. Many texts about this puzzle don\'t, so read closely. Without it a power of two would have no way at all.' },
  ],
  questions: [
    { q: 'Which numbers have only one way?', a: 'The powers of two, because 1 is their only odd divisor. All others have at least two ways.' },
    { q: 'Can I read the number of ways from the prime factors?', a: 'Yes. Leave out the twos, add 1 to how often each other prime occurs, and multiply. 90 is 2 · 3 · 3 · 5, so there are 3 · 2 = 6 ways.' },
    { q: 'What if layers with negative numbers were allowed?', a: 'Then there are twice as many ways. To each stack belongs a longer one, which begins with the negative numbers and the zero that cancel out.' },
    { q: 'How do I get all stacks as a list?', a: 'In the loop over the heights, write down k and the top layer at each hit. The rest follows, as each layer has one can more.' },
    { q: 'Why does the window need positive numbers?', a: 'It counts on the sum getting larger with every layer. With numbers below zero a window could become right again after it was too large. Then sums from the start and a hash map help.' },
  ],
  related: ['all-divisors-of-a-number', 'count-stretches-with-given-sum', 'numbers-with-exactly-k-divisors', 'whole-square-root'],
}
