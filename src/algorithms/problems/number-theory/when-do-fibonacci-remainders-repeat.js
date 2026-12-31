const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
// How many stripes until the colours 0 and 1 stand side by side again
function turn(m) {
  let left = 0, right = 1 % m, n = 0
  do { [left, right] = [right, (left + right) % m]; n++ } while (left !== 0 || right !== 1 % m)
  return n
}
// The first n stripes
const paper = (m, n) => { const c = [0, 1 % m]; while (c.length < n) c.push((c.at(-1) + c.at(-2)) % m); return c.slice(0, n) }
const isPrime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1 }
// The powers of primes that m is made of: 12 is 4 and 3
function partsOf(m) {
  const parts = []
  for (let p = 2; m > 1; p++) {
    let part = 1
    while (m % p === 0) { m /= p; part *= p }
    if (part > 1) parts.push(part)
  }
  return parts
}
const LINE = 8
// Stripes in lines of eight. Long papers keep the first line and the last four.
function sheet(cells, tones = {}) {
  const all = range(0, Math.ceil(cells.length / LINE)), lines = all.length > 5 ? [0, ...all.slice(-4)] : all
  const at = (i) => [lines.indexOf(Math.floor(i / LINE)), i % LINE]
  return { rows: lines.map((r) => cells.slice(r * LINE, (r + 1) * LINE)), left: lines.map((r) => r * LINE), tone: Object.fromEntries(Object.entries(tones).map(([look, list]) => [look, list.map(at).filter(([r]) => r >= 0)])) }
}
const added = (a, b, m) => `${a} + ${b} = ${a + b}${a + b >= m ? `, less ${m} is ${a + b - m}` : ''}`
// The pairs as circles in a ring. With more than eight, the second line of them is left out.
const RING = [[0, 0.5], [0.14, 0.1], [0.42, 0], [0.7, 0.04], [0.97, 0.3], [0.97, 0.7], [0.66, 1], [0.24, 0.96]]
function ring(pairs, { closed, extra, tone = {}, last = 'now' } = {}) {
  const shown = pairs.length > 8 ? [...pairs.slice(0, 2), '…', ...pairs.slice(-5)] : pairs, end = shown.length - 1
  const edges = range(0, end).map((i) => [i, i + 1])
  if (closed) edges.push([end, 0])
  if (extra !== undefined) edges.push([end, extra])
  return { nodes: shown, edges, pos: RING.slice(0, shown.length), tone: { [last]: [end], ...tone }, paths: { ...(closed && { good: [[end, 0]] }), ...(extra !== undefined && { bad: [[end, extra]] }) } }
}

export default {
  rank: 756,
  title: 'When do the Fibonacci remainders repeat',
  known: ['Pisano period', 'Fibonacci numbers'],
  also: ['pisano period of m', 'period of the fibonacci sequence modulo m', 'last digits of fibonacci numbers'],
  level: 'medium',
  tags: ['cycle finding', 'remainders', 'maths'],
  topics: [],
  about: 'Fibonacci numbers divided by m leave a row of remainders that begins again. After how many steps?',

  task: [
    'A factory prints striped wallpaper in `m` colours, numbered from 0 to `m - 1`. Stripe 0 has colour 0 and stripe 1 has colour 1. For each further stripe add the colours of the two stripes before it, and if the sum is `m` or more, take `m` away. With 6 colours the paper begins with 0, 1, 1, 2, 3, 5, 2, 1.',
    'A roller prints the paper. It carries some stripes, and each turn prints the same ones again. How many stripes does it need at least, so that an endless paper comes out right? In numbers: these are the Fibonacci numbers 0, 1, 1, 2, 3, 5, 8, 13 and so on, divided by `m`. After how many steps does the row of their remainders begin again? With `m` = 1 every stripe has colour 0, so the answer is 1.',
  ],
  call: {
    name: 'stripesOnRoller',
    takes: { m: { type: 'int', label: 'Colours, m', min: 1, max: 500000, most: 30 } },
    gives: 'int',
  },
  examples: [
    { in: { m: 6 }, out: 24, why: 'Stripe 12 is a 0 again, but a 5 comes after it and not a 1. Only from stripe 24 on does it go 0, 1, 1, 2 as at the beginning.' },
    { in: { m: 4 }, out: 6, why: 'The paper goes 0, 1, 1, 2, 3, 1 and then 0, 1, 1, 2, 3, 1 again.' },
    { in: { m: 12 }, out: 24, why: 'With 3 colours the paper begins again every 8 stripes, with 4 colours every 6. For 12 colours both have to happen at once, and that is after 24.' },
    { in: { m: 1 }, out: 1, why: 'There is only one colour, so a roller with a single stripe prints everything.' },
  ],
  limits: [
    { is: 'm from 1 to 500,000', so: 'The roller may need 1,875,000 stripes. Comparing each with all before it would take over a trillion looks.', met: ({ m }) => m === 500000 },
    { is: 'The answer is at most 6 · m', so: 'It fits into any number type. With 10 colours, the last digits of the Fibonacci numbers, it is exactly 60.', met: ({ m }) => m === 31250 },
  ],
  hints: [
    'You see two neighbouring stripes, a 2 and then a 3, somewhere on the paper. What do you know about the stripe to their right?',
    'With 6 colours you see a 5 and then a 2. Which colour does the stripe to their left have? Is there a choice?',
    'If two places of the paper look alike, go to the left from both of them, stripe by stripe. Where does that end?',
  ],
  asks: {
    views: { stripes: { type: 'grid', label: 'the stripes, eight in a line' } },
    *steps({ m }) {
      const all = paper(m, 32), draw = (n, tones) => ({ vars: { m }, stripes: sheet([...all.slice(0, n), ...Array(32 - n).fill('')], tones) })
      yield { say: 'There are 6 colours with the numbers 0 to 5. The first two stripes are always 0 and 1.', ...draw(2, { now: [0, 1] }) }
      yield { say: 'Each new stripe is the sum of the two before it: 0 + 1 = 1, then 1 + 1 = 2, 1 + 2 = 3 and 2 + 3 = 5.', ...draw(6, { now: [2, 3, 4, 5] }) }
      yield { say: '3 + 5 is 8, and there is no colour 8. Take 6 away, and stripe 6 gets the colour 2.', ...draw(7, { pair: [4, 5], now: [6] }) }
      yield { say: 'Stripe 12 is a 0 like the very first one. But a 5 comes after it and not a 1, so the paper does not begin again here.', ...draw(14, { kept: [0, 1], bad: [12, 13] }) }
      yield { say: 'From stripe 24 on everything is as at the beginning. A roller with the 24 stripes from 0 to 23 prints the whole paper: 24 is the answer.', ...draw(32, { good: range(0, 24), pair: range(24, 32) }) }
    },
  },
  cases: [
    { name: 'Two colours', in: { m: 2 } },
    { name: 'The first 0 is far too early', in: { m: 5 } },
    { name: 'Seven colours', in: { m: 7 } },
    { name: 'The last digits', in: { m: 10 } },
    { name: 'Three times three times three', in: { m: 27 } },
    { name: 'A prime with a short roller', in: { m: 29 } },
    { name: 'Three prime factors', in: { m: 30 } },
    { name: 'The last two digits', in: { m: 100 } },
    { name: 'A power of two', in: { m: 256 } },
    { name: 'The last three digits', in: { m: 1000 } },
  ],
  large: [31250, 468750, 500000],
  random(r, n) {
    let m = n ? r.int(Math.floor(n / 2), n) : r.int(1, 30)
    while (n && !isPrime(m)) m--
    return { m }
  },
  // Large numbers as they are. For the count of the work a prime with a long roller, so that it grows evenly.
  worst(n) {
    let m = n
    while (n <= 10000 && m > 3 && !(isPrime(m) && turn(m) === 2 * m + 2)) m--
    return { m }
  },

  approaches: [
    {
      id: 'compare-with-every-pair-before',
      name: 'Compare the last two with all before them',
      time: 'O(m²)', space: 'O(m)',
      cost: 'With L stripes there are about L · L / 2 comparisons, and L can be 6 · m. For 468,750 colours that is over a trillion.',
      idea: [
        'Write the paper down stripe by stripe. The next stripe depends on the last two and on nothing else. So a single colour that comes again says nothing, but two neighbours do: from there on everything comes again.',
        'So after each new stripe take the last two and look for the same two, side by side, in everything that is already written down. The distance between the two places is the number of stripes on the roller.',
      ],
      right: 'From two equal pairs on, the same additions follow, so the paper repeats with this distance. A shorter roller is not possible: with it, an equal pair would have come up earlier, and every pair was compared as soon as it was there.',
      use: 'For a few hundred colours, and to see with your own eyes where the equal pairs stand.',
      views: { stripes: { type: 'grid', label: 'the stripes so far, eight in a line' } },
      *steps({ m }) {
        const c = [0, 1 % m]
        let from = 2
        yield { at: 'start', say: m > 1 ? 'The first two stripes are 0 and 1. A new pair is looked for after each further stripe.' : 'With one colour both stripes are 0.', vars: { m, written: 2 }, stripes: sheet(c, { now: [0, 1] }) }
        for (;;) {
          const n = c.length, [a, b] = c.slice(-2)
          c.push((a + b) % m)
          let i = 0
          while (c[i] !== b || c[i + 1] !== c[n]) i++
          if (i < n - 1) {
            yield { at: ['next', 'look'], say: `${added(a, b, m)}. The last two are ${b} ${c[n]}, and these two stand at stripes ${i} and ${i + 1} already. From ${i} to ${n - 1} it is ${n - 1 - i} ${n - 1 - i === 1 ? 'stripe' : 'stripes'}.`, vars: { m, written: n + 1 }, stripes: sheet(c, { pair: [i, i + 1].filter((x) => x < n - 1), good: [n - 1, n] }) }
            yield { at: 'found', say: `So the roller needs ${n - 1 - i} ${n - 1 - i === 1 ? 'stripe' : 'stripes'}. Look where the pair was found: it is the very first one of the paper. That is no accident.`, vars: { m, written: n + 1 }, stripes: sheet(c, { good: range(i, n - 1) }) }
            return n - 1 - i
          }
          // The first ones singly, then a line at a time. A 0 and what follows it get a step of their own.
          if (n >= LINE && (n + 1) % LINE && ![b, c[n], (b + c[n]) % m].includes(0)) continue
          const some = c.slice(from), say = some.length > 1 ? `Stripes ${from} ${some.length > 2 ? 'to' : 'and'} ${n} are ${some.join(', ')}. Each time the last two were compared with all before them, and no pair was there already.`
            : c[n] === 0 ? `Stripe ${n}: ${added(a, b, m)}. There was a 0 before, but one colour is not enough. The last two are ${b} 0, and this pair is new.`
              : b === 0 ? `Stripe ${n}: ${added(a, b, m)}. Next to the 0 stands ${c[n]}. At the beginning it was a 1, so this is another place.`
                : `Stripe ${n}: ${added(a, b, m)}. The last two are ${b} ${c[n]}, and no two neighbours before them look like that.`
          yield { at: ['next', 'look'], say, vars: { m, written: n + 1 }, stripes: sheet(c, { kept: range(0, some.length > 1 ? from : n - 1), now: range(some.length > 1 ? from : n - 1, n + 1) }) }
          from = n + 1
        }
      },
      code: {
        python: `
def stripes_on_roller(m):
    paper = [0, 1 % m]                 #@ start
    while True:
        a, b = paper[-2], paper[-1]
        c = (a + b) % m                #@ next
        for i in range(len(paper) - 1):
            if paper[i] == b and paper[i + 1] == c:   #@ look
                return len(paper) - 1 - i             #@ found
        paper.append(c)
`,
        js: `
function stripesOnRoller(m) {
  const paper = [0, 1 % m];            //@ start
  for (;;) {
    const last = paper.length - 1, b = paper[last];
    const c = (paper[last - 1] + b) % m;               //@ next
    for (let i = 0; i < last; i++) {
      if (paper[i] === b && paper[i + 1] === c) {      //@ look
        return last - i;               //@ found
      }
    }
    paper.push(c);
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int stripesOnRoller(int m) {
    List<Integer> paper = new ArrayList<>(List.of(0, 1 % m));   //@ start
    while (true) {
      int last = paper.size() - 1, b = paper.get(last);
      int c = (paper.get(last - 1) + b) % m;           //@ next
      for (int i = 0; i < last; i++) {
        if (paper.get(i) == b && paper.get(i + 1) == c) {   //@ look
          return last - i;             //@ found
        }
      }
      paper.add(c);
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int stripesOnRoller(int m) {
  vector<int> paper = {0, 1 % m};      //@ start
  while (true) {
    int last = paper.size() - 1, b = paper[last];
    int c = (paper[last - 1] + b) % m;                 //@ next
    for (int i = 0; i < last; i++) {
      if (paper[i] == b && paper[i + 1] == c) {        //@ look
        return last - i;               //@ found
      }
    }
    paper.push_back(c);
  }
}
`,
      },
    },
    {
      id: 'wait-for-the-first-pair',
      name: 'Wait only for 0 and 1',
      time: 'O(m)', space: 'O(1)',
      cost: 'One addition for each stripe on the roller, and that is never more than 6 · m. Only two numbers are kept.',
      idea: [
        'Two neighbours fix the stripe after them. But they also fix the stripe before them: if you see a 1 and then a 3, the stripe on the left must be the 2 that is missing between them. There is no choice in either direction.',
        'So imagine each pair as a circle with an arrow to the next pair. Exactly one arrow leaves a circle, and exactly one can come in. A chain of such circles cannot run into its own middle, because the arrow into each circle there is taken. It can only close at its beginning.',
        'The beginning is 0 1. So nothing has to be written down and nothing has to be compared with everything: go on until the pair 0 1 is back, and count the stripes.',
      ],
      right: [
        'There are only `m · m` different pairs, so at some point a pair comes for the second time. Go one stripe to the left from both places. The stripe there is the difference of the two colours, so it is the same in both. Go on to the left until the first place has reached the start of the paper.',
        'There stands 0 1, so 0 1 stands at the second place too. That means: whatever pair comes again, 0 1 came again before it or at the same time. Whoever waits for 0 1 misses nothing.',
      ],
      use: 'The usual way. Ten lines, two numbers in memory, and quick enough for some millions of colours.',
      views: { chain: { type: 'graph', label: 'each circle is a pair of neighbours', directed: true } },
      *steps({ m }) {
        const length = turn(m), pairs = [`0 ${1 % m}`]
        let left = 0, right = 1 % m, n = 0, fresh = []
        const vars = () => ({ left, right, stripes: n })
        yield { at: 'start', say: `The paper begins with the pair 0 ${1 % m}. That is the first circle of the chain.`, vars: vars(), chain: ring(pairs) }
        for (;;) {
          const [a, b] = [left, right]
          ;[left, right] = [right, (left + right) % m]
          n++
          if (left === 0 && right === 1 % m) {
            yield { at: ['next', 'look'], say: `${added(a, b, m)}. The pair ${left} ${right} is back, after ${n} ${n === 1 ? 'stripe' : 'stripes'}. The chain is closed.`, vars: vars(), chain: n === 1 ? { nodes: pairs, edges: [[0, 0]], pos: RING.slice(0, 1), tone: { good: [0] }, paths: { good: [[0, 0]] } } : ring(pairs, { closed: true, last: 'pair', tone: { good: [0] } }) }
            yield { at: 'end', say: `${n === 1 ? 'One stripe is' : `${n} stripes are`} enough for the roller, and with fewer it would not close.`, vars: vars() }
            return n
          }
          pairs.push(`${left} ${right}`)
          fresh.push(`${left} ${right}`)
          // After the first ones four arrows at a time, but a 0 gets a step of its own.
          if (n > 4 && fresh.length < 4 && left && right && n < length - 1) continue
          const zero = left === 0 ? `A 0 comes first here, but ${right} and not 1 after it. So go on.` : 'That is not 0 1, so go on.'
          yield { at: ['next', 'look'], say: fresh.length > 1 ? `The next pairs are ${fresh.join(', ')}. ${left === 0 ? zero : 'None of them is 0 1, so go on.'}` : `${added(a, b, m)}. So the arrow leads from ${a} ${b} to ${left} ${right}. ${zero}`, vars: vars(), chain: ring(pairs) }
          fresh = []
          if (n === Math.min(3, length - 1) && n > 1) {
            yield { at: [], say: 'Could the chain bend back into its middle, for instance to 1 1? Then two arrows would lead to 1 1.', vars: vars(), chain: ring(pairs, { extra: 1, tone: { bad: [1] } }) }
            yield { at: [], say: 'But only one pair fits before 1 1: it ends with the first 1, and it begins with 1 - 1 = 0. That is 0 1, and its arrow is there already.', vars: vars(), chain: ring(pairs, { tone: { pair: [0, 1] } }) }
            yield { at: [], say: 'It is the same for every circle: one way in. Only 0 1 has no arrow coming in yet, so the chain can close there and nowhere else.', vars: vars(), chain: ring(pairs, { tone: { good: [0], kept: range(1, pairs.length - 1) } }) }
          }
        }
      },
      code: {
        python: `
def stripes_on_roller(m):
    left, right = 0, 1 % m             #@ start
    stripes = 0                        #@ start
    while True:
        left, right = right, (left + right) % m   #@ next
        stripes += 1                              #@ next
        if left == 0 and right == 1 % m:          #@ look
            return stripes             #@ end
`,
        js: `
function stripesOnRoller(m) {
  let left = 0, right = 1 % m;         //@ start
  let stripes = 0;                     //@ start
  for (;;) {
    [left, right] = [right, (left + right) % m];   //@ next
    stripes++;                                     //@ next
    if (left === 0 && right === 1 % m) {           //@ look
      return stripes;                  //@ end
    }
  }
}
`,
        java: `
class Solution {
  static int stripesOnRoller(int m) {
    int left = 0, right = 1 % m;       //@ start
    int stripes = 0;                   //@ start
    while (true) {
      int next = (left + right) % m;   //@ next
      left = right;
      right = next;
      stripes++;                       //@ next
      if (left == 0 && right == 1 % m) {   //@ look
        return stripes;                //@ end
      }
    }
  }
}
`,
        cpp: `
int stripesOnRoller(int m) {
  int left = 0, right = 1 % m;         //@ start
  int stripes = 0;                     //@ start
  while (true) {
    int next = (left + right) % m;     //@ next
    left = right;
    right = next;
    stripes++;                         //@ next
    if (left == 0 && right == 1 % m) { //@ look
      return stripes;                  //@ end
    }
  }
}
`,
      },
    },
    {
      id: 'small-rollers-side-by-side',
      name: 'Build it from smaller rollers',
      time: 'O(m)', space: 'O(1)',
      cost: 'The work is the length of the small rollers. For 500,000 = 32 · 15,625 these are 48 and 62,500 stripes instead of 750,000. If m is prime, nothing is saved.',
      idea: [
        'Print the paper for 6 colours and look at it through two pairs of glasses. One shows only the rest of each colour by 2, the other the rest by 3. Through the first you see the paper for 2 colours, through the second the one for 3 colours. For adding first and then taking the rest gives the same as the other way round, and the 6 that is taken away has the rest 0 by both.',
        'So the roller for 6 colours is two small rollers that turn side by side, one with 3 stripes and one with 8. Both stand at their beginning again after a number of stripes that 3 and 8 divide, and the first such number is their least common multiple, 24.',
        'Split `m` into its prime factors for this, but keep equal ones together: 12 becomes 4 and 3. For each part count the stripes as before.',
      ],
      right: 'The parts have no common factor. So no two of the numbers 0 to `m - 1` leave the same rests by all parts: with 2 and 3 the colours 0 to 5 have six different pairs of rests. The rests together say which colour it is. The large paper is at its beginning exactly when all small ones are, and that happens at the common multiples of their lengths. The roller is the smallest of these.',
      use: 'When `m` is large and has several factors. A million colours then need a few ten thousand steps instead of one and a half million.',
      views: { rests: { type: 'grid', label: 'the first eight stripes and their rests' }, turns: { type: 'grid', label: 'where each small roller starts again' } },
      *steps({ m }) {
        const parts = partsOf(m), cells = paper(m, LINE), lengths = parts.map(turn)
        const glasses = (shown, tone = {}) => ({ rows: [cells, ...parts.map((q, i) => (i < shown ? cells.map((c) => c % q) : Array(LINE).fill('')))], left: [`by ${m}`, ...parts.map((q) => `by ${q}`)], tone })
        const line = (i) => range(0, LINE).map((c) => [i, c])
        // The multiples of a length up to `most`
        const starts = (length, most) => { const n = most / length; return n <= LINE ? range(1, n + 1).map((k) => k * length) : [length, 2 * length, 3 * length, '…', most - 2 * length, most - length, most] }
        const turns = (n, most, look = 'now') => { const rows = parts.map((_, i) => (i < n ? starts(lengths[i], most) : [''])); return { rows, left: parts.map((q) => `by ${q}`), tone: { [look]: rows.flatMap((r, i) => (i < n ? [[i, r.length - 1]] : [])) } } }
        if (m === 1) {
          yield { at: 'begin', say: 'With one colour there is nothing to split, and one stripe is enough.', vars: { joined: 1 }, rests: { rows: [cells], left: ['by 1'] } }
          return 1
        }
        yield { at: 'begin', say: parts.length > 1 ? `${m} is ${parts.join(' · ')}, and ${parts.length > 2 ? 'no two of these' : 'these two'} have a common factor. Above are the first eight stripes for ${m} colours.`.replace('these two have a common', 'these two have no common') : `${m} is ${isPrime(m) ? 'a prime number' : 'made of one prime number only'}, so it cannot be split. There is just one roller.`, vars: { joined: 1 }, rests: glasses(0, { now: line(0) }), ...(parts.length > 1 && { turns: turns(0, 1) }) }
        let all = 1
        for (const [i, q] of parts.entries()) {
          if (parts.length > 1) yield { at: 'split', say: `Of each colour keep only the rest by ${q}. ${i ? `So this line is the paper for ${q} colours.` : `Here, too, each stripe is the sum of the two before it, so this line is the paper for ${q} colours.`}`, vars: { part: q, joined: all }, rests: glasses(i + 1, { pair: line(0), now: line(i + 1) }) }
          const old = all
          all = (all / gcd(all, lengths[i])) * lengths[i]
          yield { at: 'join', say: i ? `The roller for ${q} colours has ${lengths[i]} stripes. ${i === 1 ? 'Both' : 'All'} are at their beginning together after ${all}, the smallest number that ${old} and ${lengths[i]} divide.` : `Go on with ${q} colours until 0 1 is back, as in the way before. That takes ${lengths[i]} stripes.`, vars: { part: q, joined: all }, ...(parts.length > 1 ? { turns: turns(i + 1, all) } : { rests: glasses(1, { now: line(1) }) }) }
        }
        yield { at: 'end', say: parts.length > 1 ? `The ${m} colours all have different rests, so the rests tell the colour. The large paper is at its beginning exactly when ${parts.length > 2 ? 'all' : 'both'} small ones are: after ${all} stripes.` : `Nothing has to be joined, so the answer is ${all}.`, vars: { joined: all }, ...(parts.length > 1 && { turns: turns(parts.length, all, 'good') }) }
        return all
      },
      code: {
        python: `
from math import gcd

def turn(m):
    left, right, stripes = 1 % m, 1 % m, 1
    while left != 0 or right != 1 % m:
        left, right = right, (left + right) % m
        stripes += 1
    return stripes

def stripes_on_roller(m):
    joined, p = 1, 2                      #@ begin
    while m > 1:
        if p * p > m:
            p = m
        part = 1
        while m % p == 0:
            m //= p                    #@ split
            part *= p                  #@ split
        if part > 1:
            length = turn(part)        #@ join
            joined = joined // gcd(joined, length) * length   #@ join
        p += 1
    return joined                         #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function turn(m) {
  let left = 1 % m, right = 1 % m, stripes = 1;
  while (left !== 0 || right !== 1 % m) {
    [left, right] = [right, (left + right) % m];
    stripes++;
  }
  return stripes;
}

function stripesOnRoller(m) {
  let joined = 1;                         //@ begin
  for (let p = 2; m > 1; p++) {
    if (p * p > m) p = m;
    let part = 1;
    while (m % p === 0) {
      m /= p;                          //@ split
      part *= p;                       //@ split
    }
    if (part > 1) {
      const length = turn(part);       //@ join
      joined = joined / gcd(joined, length) * length;   //@ join
    }
  }
  return joined;                          //@ end
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static int turn(int m) {
    int left = 1 % m, right = 1 % m, stripes = 1;
    while (left != 0 || right != 1 % m) {
      int next = (left + right) % m;
      left = right;
      right = next;
      stripes++;
    }
    return stripes;
  }

  static int stripesOnRoller(int m) {
    int joined = 1;                       //@ begin
    for (int p = 2; m > 1; p++) {
      if ((long) p * p > m) p = m;
      int part = 1;
      while (m % p == 0) {
        m /= p;                        //@ split
        part *= p;                     //@ split
      }
      if (part > 1) {
        int length = turn(part);       //@ join
        joined = joined / gcd(joined, length) * length;   //@ join
      }
    }
    return joined;                        //@ end
  }
}
`,
        cpp: `
#include <numeric>
using namespace std;

int turn(int m) {
  int left = 1 % m, right = 1 % m, stripes = 1;
  while (left != 0 || right != 1 % m) {
    int next = (left + right) % m;
    left = right;
    right = next;
    stripes++;
  }
  return stripes;
}

int stripesOnRoller(int m) {
  int joined = 1;                         //@ begin
  for (int p = 2; m > 1; p++) {
    if ((long long) p * p > m) p = m;
    int part = 1;
    while (m % p == 0) {
      m /= p;                          //@ split
      part *= p;                       //@ split
    }
    if (part > 1) {
      int length = turn(part);         //@ join
      joined = joined / gcd(joined, length) * length;   //@ join
    }
  }
  return joined;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the first stripe with colour 0',
      js: `
function stripesOnRoller(m) {
  let left = 0, right = 1 % m, stripes = 0;
  do {
    [left, right] = [right, (left + right) % m];
    stripes++;
  } while (left !== 0);
  return stripes;
}
`,
    },
    {
      name: 'Waits for colour 1 although there is only colour 0',
      why: 'Only one input shows it, a single colour. With two colours and more the answer is right.',
      js: `
function stripesOnRoller(m) {
  let left = 0, right = 1, stripes = 0;
  do {
    [left, right] = [right, (left + right) % m];
    stripes++;
  } while (left !== 0 || right !== 1);
  return stripes;
}
`,
    },
    {
      name: 'Multiplies the lengths of the small rollers',
      js: `
function stripesOnRoller(m) {
  const turn = (q) => {
    let left = 0, right = 1, n = 0;
    do { [left, right] = [right, (left + right) % q]; n++; } while (left !== 0 || right !== 1);
    return n;
  };
  let all = 1;
  for (let p = 2; m > 1; p++) {
    let part = 1;
    while (m % p === 0) { m /= p; part *= p; }
    if (part > 1) all *= turn(part);
  }
  return all;
}
`,
    },
    {
      name: 'Splits 4 into 2 and 2',
      js: `
function stripesOnRoller(m) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const turn = (q) => {
    let left = 0, right = 1, n = 0;
    do { [left, right] = [right, (left + right) % q]; n++; } while (left !== 0 || right !== 1);
    return n;
  };
  let all = 1;
  for (let p = 2; m > 1; p++) {
    while (m % p === 0) {
      m /= p;
      all = all / gcd(all, turn(p)) * turn(p);
    }
  }
  return all;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the first 0 for the beginning', text: 'With 5 colours stripe 5 is a 0. But the stripe before it is a 3, so a 3 follows and not a 1. The paper goes on differently, and only after 20 stripes is it the same again. One colour is not enough, two neighbours are.', wrong: 'Stops at the first stripe with colour 0', shows: { m: 5 } },
    { title: 'Waiting for a colour that does not exist', text: 'With a single colour there is no 1, every stripe is 0. Whoever waits for 0 and 1 waits for ever. `1 % m` is 1 for all larger `m` and 0 for this one, so it puts the matter right.', wrong: 'Waits for colour 1 although there is only colour 0', shows: { m: 1 } },
    { title: 'Multiplying where a common multiple is meant', text: 'For 12 colours the small rollers have 6 and 8 stripes. After 48 stripes both are at their beginning, but they were so after 24 already. Divide by the greatest common divisor before you multiply.', wrong: 'Multiplies the lengths of the small rollers', shows: { m: 12 } },
    { title: 'Splitting a power of a prime', text: 'The rests by 2 and by 2 say the same thing twice, so they cannot tell 1 from 3. The paper for 4 colours needs 6 stripes, the one for 2 colours only 3. Equal prime factors have to stay together.', wrong: 'Splits 4 into 2 and 2', shows: { m: 4 } },
    { title: 'Adding the full Fibonacci numbers', text: 'Fibonacci number 47 no longer fits into 32 bits, and number 93 not into 64. The rest of an overflown number is wrong. Take `m` away after each addition, then no sum is larger than `2 · m`.' },
  ],
  questions: [
    { q: 'Does the row have to repeat at all?', a: 'Yes. With `m` colours there are `m · m` pairs of neighbours. After that many stripes and a few more, some pair must have come twice, and from there on everything repeats. In fact it goes much faster, 6 · m stripes are always enough.' },
    { q: 'Why does the round never start later?', a: 'Because the rule can be run backwards. The stripe on the left is the right one minus the middle one, so equal places have equal neighbours on both sides. Where the rule cannot be reversed there can be a lead-in: multiply by 2 again and again, and the last digits are 1, 2, 4, 8, 6, 2. The 1 never comes back.' },
    { q: 'What do the last digits of the Fibonacci numbers do?', a: 'The last digit repeats every 60 numbers, the last two digits every 300 and the last three every 1,500. From there on it is ten times as many for each further digit.' },
    { q: 'What is this good for?', a: 'For Fibonacci numbers with a huge index. If the row repeats after 60 steps, number 1,000,000,007 ends with the same digit as number 47, because 60 fits into the difference.' },
    { q: 'Is there a formula for the length?', a: 'Not for primes. It is known that the length for a prime ending with 1 or 9 divides `p - 1`, and for one ending with 3 or 7 it divides `2 · (p + 1)`. For every prime tried so far, `p · p` colours need a roller `p` times as long as `p` colours do. Nobody has proved that it has to be so.' },
  ],
  related: ['fibonacci-number-with-a-huge-index', 'last-digit-of-a-power', 'state-after-a-billion-steps'],
}
