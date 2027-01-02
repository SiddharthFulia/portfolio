const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const say = (x) => x.toLocaleString('en-US')
const two = (m) => m * (m - 1) / 2
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const divisors = (n) => { const low = [], high = []; for (let d = 1; d * d <= n; d++) if (n % d === 0) { low.push(d); if (d * d !== n) high.unshift(n / d) } return [...low, ...high] }
const primesUpTo = (n) => { const out = new Uint8Array(n + 1), list = []; for (let i = 2; i <= n; i++) if (!out[i]) { list.push(i); for (let j = i * i; j <= n; j += i) out[j] = 1 } return list }
const LARGEST = 1000000
const cell = (x) => (x > 9999 ? `${Math.round(x / 1000)}k` : x)

// Every pair once, each row against all boxes before it
const table = (boxes, upTo, best) => ({
  rows: boxes.map((a, i) => boxes.map((b, j) => (j < i && i <= upTo ? cell(common(a, b)) : ''))), top: boxes.map(cell), left: boxes.map(cell),
  tone: { [best.end ? 'good' : 'kept']: boxes.flatMap((a, i) => (i <= upTo ? range(0, i).filter((j) => common(a, boxes[j]) === best.best).map((j) => [i, j]) : [])), ...(best.end ? {} : { now: range(0, upTo > 0 ? upTo : 0).filter((j) => common(boxes[upTo], boxes[j]) !== best.best).map((j) => [upTo, j]) }) },
})

// The counting way as JavaScript, with the places open where people go wrong
const counting = ({ fill = 'count[x]++', tries = '', enough = 'n > 1', pairs = 'n * (n - 1) / 2' } = {}) => `
function mostBags(boxes) {
  const top = boxes.reduce((a, b) => Math.max(a, b)), count = new Array(top + 1).fill(0);
  for (const x of boxes) ${fill};
  for (let d = top; d >= 1; d--) {
    ${tries}
    let n = 0;
    for (let m = d; m <= top; m += d) n += count[m];
    if (${enough}) return [d, ${pairs}];
  }
  return [1, 0];
}
`

export default {
  rank: 25007,
  title: 'Largest common divisor of any two',
  also: ['maximum gcd of any pair', 'maximum gcd pair in an array', 'largest gcd of two numbers in a list', 'count pairs with the maximum gcd', 'max gcd by counting multiples'],
  level: 'hard',
  sections: ['arrays', 'hashing'],
  parts: { numbers: 'divisors-and-gcd' },
  tags: ['maths', 'counting', 'primes'],
  topics: [],
  about: 'Which two boxes of beads give the most bags that are all alike, and how many pairs of boxes give as many?',

  task: [
    'In a workshop stand boxes full of beads. Each box has a colour of its own, and `boxes` tells how many beads are in each. You choose two boxes and make bags until both are empty.',
    'All bags have to be alike: as many beads of the first colour in each, and as many of the second. From 12 red and 18 blue beads you get at most 6 bags, each with 2 red and 3 blue ones.',
    'Return a list with two numbers: the largest number of bags that any two boxes can give, and how many pairs of boxes give that many. Two boxes with equally many beads are a pair like any other.',
  ],
  call: {
    name: 'mostBags',
    takes: { boxes: { type: 'int[]', label: 'Beads in each box', min: 1, max: LARGEST, least: 2, upTo: 500000, most: 8 } },
    gives: 'long[]',
  },
  examples: [
    { in: { boxes: [24, 14, 40, 16, 9] }, out: [8, 3], why: '24 and 40 beads make 8 bags with 3 and 5 beads. 24 and 16 make 8 bags as well, and so do 40 and 16. No other pair gives more than 3.' },
    { in: { boxes: [10, 7, 4, 7] }, out: [7, 1], why: 'The two boxes with 7 beads make 7 bags, each with one bead of both colours. 10 and 4 give only 2.' },
    { in: { boxes: [9, 25, 4] }, out: [1, 3], why: 'No two of them have a common divisor above 1. So each of the three pairs fits only into a single bag.' },
  ],
  limits: [
    { is: '2 to 500,000 boxes', so: 'That can be 124,999,750,000 pairs. To look at each of them takes hours, and their number does not fit into 32 bits.' },
    { is: '1 to 1,000,000 beads in a box', so: 'Small enough for a table with one place for each possible number of beads.' },
  ],
  hints: [
    'With `a` and `b` beads the number of bags has to divide both. So the most bags are the greatest common divisor, and for a few boxes you can find it for every pair.',
    'Turn the question round. Do not ask what two boxes have in common, but for a number `d`: how many boxes does it divide? When is `d` possible as the answer?',
    'The boxes that `d` divides hold `d`, `2d`, `3d` and so on beads. In a table that tells how many boxes hold each number, these places are found at once. In which order do you try the `d`, and when may you stop?',
  ],
  asks: {
    views: { boxes: { type: 'row', index: false, label: 'beads in each box' } },
    *steps() {
      const cells = [24, 14, 40, 16, 9]
      yield { say: 'Five boxes of beads, each in its own colour. Choose two and make bags that are all alike.', vars: {}, boxes: { cells } }
      yield { say: '24 and 14 beads: 2 bags with 12 and 7 beads each. More do not come out even.', vars: { bags: 2 }, boxes: { cells, tone: { now: [0, 1] } } }
      yield { say: '24 bags from 24 and 40? The 40 beads cannot be spread evenly over them, so that does not count.', vars: { bags: 24 }, boxes: { cells, tone: { bad: [0, 2] } } }
      yield { say: '8 bags work: 3 beads from the one box and 5 from the other in each.', vars: { bags: 8 }, boxes: { cells, tone: { pair: [0, 2] } } }
      yield { say: 'The 16 makes 8 bags with the 24, and also with the 40. These are 3 pairs of boxes.', vars: { bags: 8, pairs: 3 }, boxes: { cells, tone: { pair: [0, 2, 3] } } }
      yield { say: 'No pair gives more. Return 8 bags and 3 pairs.', vars: { answer: '8, 3' }, boxes: { cells, tone: { good: [0, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'Only two boxes', in: { boxes: [6, 15] }, breaks: 'Trying a box with itself. 15 and 15 would give 15 bags, but there is only one box with 15 beads.', catches: ['Is content with a single box'] },
    { name: 'Twice the same box', in: { boxes: [21, 10, 21, 14] }, breaks: 'Putting the numbers into a set first. Then only one 21 is left, and 7 bags look like the best.', catches: ['Looks at each size once'] },
    { name: 'Three times the same box', in: { boxes: [8, 5, 8, 8] }, breaks: 'Counting neighbours in the sorted list. Three equal boxes form 3 pairs, and only 2 of them stand side by side.', catches: ['Only neighbours in sorted order', 'Counts one pair only'] },
    { name: 'The largest do not fit', in: { boxes: [50, 12, 49, 18] }, breaks: 'Choosing the two fullest boxes. 50 and 49 share nothing, while 12 and 18 give 6 bags.', catches: ['Only the two largest'] },
    { name: 'Far apart in the row', in: { boxes: [10, 11, 13, 30] }, breaks: 'Sorting and comparing neighbours. 10 and 30 belong together, and two other numbers stand between them.', catches: ['Only neighbours in sorted order'] },
    { name: 'The answer is no box', in: { boxes: [12, 20, 28] }, breaks: 'Trying only numbers that stand in the list. 4 bags are the best here, and no box holds 4 beads.', catches: ['Only tries sizes that occur'] },
    { name: 'Four boxes, one bag', in: { boxes: [1, 8, 27, 25] }, breaks: 'Beginning the search at 2, or a count that is never set when nothing is shared. All 6 pairs give one bag.' },
    { name: 'A thousand boxes', size: 1000, make: 'random', breaks: 'Comparing each box only with the next larger one. The best pair is seldom next to each other.', catches: ['Only neighbours in sorted order'] },
    { name: 'All numbers of the upper half', size: 500000, make: (r, n) => ({ boxes: range(LARGEST + 1 - n, LARGEST + 1) }), want: () => [333333, 1], breaks: 'Going through all pairs. Also the divisors of each box take long here: up to 1,000 tries for each of them.', catches: ['every-pair', 'divisors-of-each: python', 'Only neighbours in sorted order'], near: ['divisors-of-each: js, java, cpp'] },
    { name: 'All primes, and many single beads', size: 500000, make: (r, n) => { const primes = primesUpTo(LARGEST).slice(-Math.ceil(n / 5)); return { boxes: r.shuffle([...primes, ...Array(n - primes.length).fill(1)]) } }, want: ({ boxes }) => [1, two(boxes.length)], breaks: 'Counting the pairs in 32 bits. Every pair gives one bag, and there are almost 125 billion of them.', catches: ['every-pair', 'Counts the pairs in 32 bits'], near: ['divisors-of-each'] },
    { name: 'All boxes are equally full', size: 500000, make: (r, n) => ({ boxes: Array(n).fill(LARGEST) }), want: ({ boxes }) => [LARGEST, two(boxes.length)], breaks: 'A set instead of counts, and a product of 500,000 and 499,999 in an `int`.', catches: ['every-pair', 'divisors-of-each: python', 'Looks at each size once', 'Counts the pairs in 32 bits'], near: ['divisors-of-each: js, java, cpp'] },
    { name: 'One large prime, very often', size: 500000, make: (r, n) => ({ boxes: r.shuffle([...Array(n >> 1).fill(999983), ...range(1, n - (n >> 1) + 1)]) }), breaks: 'Counting one pair for the two sizes that were found. A quarter of a million boxes hold 999,983 beads.', catches: ['every-pair', 'Counts one pair only', 'Counts the pairs in 32 bits'], near: ['divisors-of-each'] },
    { name: 'Very many boxes, by chance', size: 500000, make: 'random', breaks: 'Looking at each pair. Even with a billion pairs in a second that is more than two minutes.', catches: ['every-pair', 'divisors-of-each: python'], near: ['divisors-of-each: js, java, cpp'] },
  ],
  random: (r, size) => {
    if (!size) { const f = r.int(1, 6); return { boxes: r.list(r.int(2, 7), () => (r.chance(0.6) ? f * r.int(1, Math.floor(48 / f)) : r.int(1, 48))) } }
    // No size twice, else the largest of them would end the search at once
    const taken = new Uint8Array(LARGEST + 1), boxes = []
    for (let i = 0; i < size; i++) { let x = r.int(1, LARGEST); while (taken[x]) x = x === LARGEST ? 1 : x + 1; taken[x] = 1; boxes.push(x) }
    return { boxes }
  },
  worst: (n) => ({ boxes: range(LARGEST + 1 - n, LARGEST + 1) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Find the common divisor of every pair',
      time: 'O(n² · log V)', space: 'O(1)', growth: false,
      cost: 'With V for the largest number. n · (n - 1) / 2 pairs, and each needs up to 30 remainders. For 1,000 boxes that is no matter, for 500,000 it takes hours.',
      idea: [
        'The number of bags has to divide both boxes, and every common divisor works. So for two boxes the answer is their greatest common divisor. Euclid finds it: replace the larger number by the remainder until nothing is left.',
        'Do that for every pair. If a pair gives more than all before, begin to count again at one. If it gives as many, count it too.',
      ],
      right: 'Every pair is looked at once: each box against all that stand before it. `best` is the largest value so far, and `pairs` begins again whenever it grows. So at the end it counts exactly the pairs with the largest value.',
      use: 'Up to a few thousand boxes, or when the numbers are too large for a table.',
      views: { table: { type: 'grid', label: 'bags for every pair of boxes' } },
      *steps({ boxes }) {
        let best = 0, pairs = 0
        yield { at: 'begin', say: `${boxes.length} boxes form ${two(boxes.length)} ${boxes.length === 2 ? 'pair' : 'pairs'}. Take each box with all boxes before it.`, vars: { best, pairs }, table: table(boxes, -1, { best }) }
        for (let i = 1; i < boxes.length; i++) {
          const found = boxes.slice(0, i).map((b) => common(boxes[i], b)), before = best
          for (const g of found) { if (g > best) { best = g; pairs = 0 } if (g === best) pairs++ }
          const here = found.filter((g) => g === best).length
          yield { at: ['euclid', ...(best > before ? ['better'] : []), ...(here ? ['same'] : [])], say: `${say(boxes[i])} with ${listed(boxes.slice(0, i).map(say))}: ${listed(found.map(say))} ${i === 1 && found[0] === 1 ? 'bag' : 'bags'}. ${best > before ? `The best is now ${say(best)}${i > 1 ? `, with ${pairs} ${pairs === 1 ? 'pair' : 'pairs'}` : ''}.` : here ? `${say(best)} comes up ${here === 1 ? 'once' : here === 2 ? 'twice' : `${here} times`}, which makes ${pairs} pairs.` : `None reaches ${say(best)}.`}`, vars: { best, pairs }, table: table(boxes, i, { best }) }
        }
        yield { at: 'end', say: `All pairs are done. The most are ${say(best)} ${best === 1 ? 'bag' : 'bags'}, and ${pairs} ${pairs === 1 ? 'pair gives' : 'pairs give'} that many.`, vars: { best, pairs }, table: table(boxes, boxes.length, { best, end: true }) }
        return [best, pairs]
      },
      code: {
        python: `
def most_bags(boxes):
    best = pairs = 0                     #@ begin
    for i in range(1, len(boxes)):
        for j in range(i):
            a, b = boxes[i], boxes[j]    #@ euclid
            while b:                     #@ euclid
                a, b = b, a % b          #@ euclid
            if a > best:
                best, pairs = a, 0       #@ better
            if a == best:
                pairs += 1               #@ same
    return [best, pairs]                 #@ end
`,
        js: `
function mostBags(boxes) {
  let best = 0, pairs = 0;               //@ begin
  for (let i = 1; i < boxes.length; i++) {
    for (let j = 0; j < i; j++) {
      let a = boxes[i], b = boxes[j];    //@ euclid
      while (b) [a, b] = [b, a % b];     //@ euclid
      if (a > best) {
        best = a;                        //@ better
        pairs = 0;                       //@ better
      }
      if (a === best) {
        pairs++;                         //@ same
      }
    }
  }
  return [best, pairs];                  //@ end
}
`,
        java: `
class Solution {
  static long[] mostBags(int[] boxes) {
    long best = 0, pairs = 0;            //@ begin
    for (int i = 1; i < boxes.length; i++) {
      for (int j = 0; j < i; j++) {
        int a = boxes[i], b = boxes[j];  //@ euclid
        while (b > 0) {                  //@ euclid
          int rest = a % b;              //@ euclid
          a = b;
          b = rest;
        }
        if (a > best) {
          best = a;                      //@ better
          pairs = 0;                     //@ better
        }
        if (a == best) {
          pairs++;                       //@ same
        }
      }
    }
    return new long[] {best, pairs};     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> mostBags(vector<int>& boxes) {
  long long best = 0, pairs = 0;         //@ begin
  for (size_t i = 1; i < boxes.size(); i++) {
    for (size_t j = 0; j < i; j++) {
      int a = boxes[i], b = boxes[j];    //@ euclid
      while (b > 0) {                    //@ euclid
        int rest = a % b;                //@ euclid
        a = b;
        b = rest;
      }
      if (a > best) {
        best = a;                        //@ better
        pairs = 0;                       //@ better
      }
      if (a == best) {
        pairs++;                         //@ same
      }
    }
  }
  return {best, pairs};                  //@ end
}
`,
      },
    },
    {
      id: 'divisors-of-each',
      name: 'Write down the divisors of each box',
      time: 'O(n · √V)', space: 'O(V)', growth: false,
      cost: 'For a box with a million beads the divisors take 1,000 tries. With 500,000 boxes these are up to 500 million divisions: about a second in C++, half a minute in Python.',
      idea: [
        'Two boxes can give `d` bags if `d` divides both. So write down all divisors of each box, and count for each number on how many of these lists it stands.',
        'Then look for the largest number that stands on at least two lists. That many bags are possible, and more are not.',
        'If it stands on `c` lists, any two of these boxes will do. These are `c · (c - 1) / 2` pairs.',
      ],
      right: 'Let `d` be the largest number on two lists or more. Two boxes that have `d` on their lists can give `d` bags, but not more, because a larger common divisor would stand on both lists as well. And two boxes that give `d` bags both have it on their lists. So the pairs are exactly those of the `c` boxes, and no pair is counted that could do better.',
      use: 'When there are few boxes with large numbers, and all common divisors are wanted.',
      views: { lists: { type: 'grid', label: 'divisors of each box' }, count: { type: 'grid', label: 'on how many lists, the largest first' } },
      *steps({ boxes }) {
        const all = boxes.map(divisors), draw = (upTo, d, tone = 'kept') => {
          const seen = [...new Set(all.slice(0, upTo + 1).flat())].sort((a, b) => b - a), from = d ? Math.max(0, seen.indexOf(d) - 6) : 0, cols = seen.slice(from, from + 9)
          const many = (x) => all.slice(0, upTo + 1).filter((l) => l.includes(x)).length
          return {
            lists: { rows: all.map((l, i) => (i <= upTo ? l.map(cell) : [''])), left: boxes.map(cell), tone: { ...(upTo >= 0 && !d ? { now: all[upTo].map((_, c) => [upTo, c]) } : {}), ...(d ? { [tone]: all.flatMap((l, i) => (l.includes(d) ? [[i, l.indexOf(d)]] : [])) } : {}) } },
            count: { rows: [cols.length ? cols.map(many) : ['']], top: cols.length ? cols.map(cell) : ['–'], tone: d ? { [tone]: [[0, cols.indexOf(d)]], gone: cols.flatMap((x, c) => (x > d ? [[0, c]] : [])) } : {} },
          }
        }
        yield { at: 'begin', say: 'Begin with empty lists. Each box gets a list of all numbers that divide it.', vars: {}, ...draw(-1) }
        for (const [i, x] of boxes.entries()) yield { at: 'divide', say: `${say(x)} can be divided by ${all[i].length > 9 ? `${all[i].length} numbers, from 1 to ${say(x)}` : listed(all[i].map(say))}.`, vars: { x }, ...draw(i) }
        const seen = [...new Set(all.flat())].sort((a, b) => b - a), d = seen.find((v) => all.filter((l) => l.includes(v)).length > 1), c = all.filter((l) => l.includes(d)).length, above = seen.filter((v) => v > d)
        yield { at: ['top', 'down'], say: `Look from the largest down. ${above.length ? `${above.length > 4 ? `The ${above.length} numbers above ${say(d)} stand` : `${listed(above.map(say))} ${above.length === 1 ? 'stands' : 'stand'}`} on one list only. ` : ''}${say(d)} is the first on two or more.`, vars: { d }, ...draw(boxes.length - 1, d) }
        yield { at: 'end', say: `${say(d)} stands on ${c} lists, and ${c} boxes form ${c} · ${c - 1} / 2 = ${two(c)} ${two(c) === 1 ? 'pair' : 'pairs'}.`, vars: { d, n: c, pairs: two(c) }, ...draw(boxes.length - 1, d, 'good') }
        return [d, two(c)]
      },
      code: {
        python: `
def most_bags(boxes):
    lists = [0] * (max(boxes) + 1)       #@ begin
    for x in boxes:
        d = 1
        while d * d <= x:
            if x % d == 0:               #@ divide
                lists[d] += 1            #@ divide
                if d * d != x:           #@ divide
                    lists[x // d] += 1   #@ divide
            d += 1
    d = max(boxes)                       #@ top
    while lists[d] < 2:                  #@ down
        d -= 1
    n = lists[d]                         #@ end
    return [d, n * (n - 1) // 2]         #@ end
`,
        js: `
function mostBags(boxes) {
  let d = boxes.reduce((a, b) => Math.max(a, b));
  const lists = new Array(d + 1).fill(0);   //@ begin
  for (const x of boxes) {
    for (let f = 1; f * f <= x; f++) {
      if (x % f === 0) {                 //@ divide
        lists[f]++;                      //@ divide
        if (f * f !== x) {               //@ divide
          lists[x / f]++;                //@ divide
        }
      }
    }
  }
  while (lists[d] < 2) {                 //@ top down
    d--;
  }
  const n = lists[d];                    //@ end
  return [d, n * (n - 1) / 2];           //@ end
}
`,
        java: `
class Solution {
  static long[] mostBags(int[] boxes) {
    int d = 1;
    for (int x : boxes) d = Math.max(d, x);
    int[] lists = new int[d + 1];        //@ begin
    for (int x : boxes) {
      for (int f = 1; f * f <= x; f++) {
        if (x % f == 0) {                //@ divide
          lists[f]++;                    //@ divide
          if (f * f != x) {              //@ divide
            lists[x / f]++;              //@ divide
          }
        }
      }
    }
    while (lists[d] < 2) {               //@ top down
      d--;
    }
    long n = lists[d];                   //@ end
    return new long[] {d, n * (n - 1) / 2};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> mostBags(vector<int>& boxes) {
  int d = *max_element(boxes.begin(), boxes.end());
  vector<int> lists(d + 1, 0);           //@ begin
  for (int x : boxes) {
    for (int f = 1; f * f <= x; f++) {
      if (x % f == 0) {                  //@ divide
        lists[f]++;                      //@ divide
        if (f * f != x) {                //@ divide
          lists[x / f]++;                //@ divide
        }
      }
    }
  }
  while (lists[d] < 2) {                 //@ top down
    d--;
  }
  long long n = lists[d];                //@ end
  return {d, n * (n - 1) / 2};           //@ end
}
`,
      },
    },
    {
      id: 'multiples-from-the-top',
      name: 'Try each number of bags, the largest first',
      time: 'O(n + V log V)', space: 'O(V)', growth: false,
      cost: 'For d there are V / d places to look at. For all d from a million down to 1 together that is about 14 million, no matter how many boxes there are.',
      idea: [
        'Nobody has to find a divisor here. First count in a table how many boxes hold each number of beads.',
        'Then ask for each `d`, from the largest number down: how many boxes does it divide? These are the boxes with `d`, `2d`, `3d` beads and so on. So jump through the table in steps of `d` and add up what stands there.',
        'The first `d` that divides two boxes or more is the answer, and the search ends.',
      ],
      right: [
        'All larger `d` were tried before, and none of them divides two boxes. So no pair gives more than `d` bags. The `n` boxes that `d` divides give `d` bags in any pair: `d` is a common divisor, and a larger one does not exist. That makes `n · (n - 1) / 2` pairs, and nothing has to be taken away.',
        'The search always ends, because 1 divides every box, and there are at least two. It is quick because the jumps get long: for the upper half of all `d` there is only one place to look at, for the next part only two.',
      ],
      use: 'For this question, and whenever a long list holds numbers of a limited size and common divisors matter.',
      views: { boxes: { type: 'row', index: false, label: 'beads in each box' }, table: { type: 'grid', label: 'd, 2d, 3d … and how many boxes hold as many' } },
      *steps({ boxes }) {
        const top = Math.max(...boxes), count = new Map()
        for (const x of boxes) count.set(x, (count.get(x) ?? 0) + 1)
        const hits = (d) => { let n = 0; for (let m = d; m <= top; m += d) n += count.get(m) ?? 0; return n }
        const draw = (d, tone = 'now') => {
          const places = Math.floor(top / d), cols = range(1, Math.min(9, places) + 1).map((k) => k * d)
          return { boxes: { cells: boxes, tone: { [tone]: boxes.flatMap((x, i) => (x % d ? [] : [i])) } }, table: { rows: [cols.map((m) => count.get(m) ?? 0)], top: cols.map(cell), tone: { [tone]: cols.flatMap((m, c) => (count.get(m) ? [[0, c]] : [])) } } }
        }
        yield { at: 'count', say: `Count the boxes for each number of beads from 1 to ${say(top)}. Then try the numbers of bags, from ${say(top)} down.`, vars: { d: top }, ...draw(top, 'kept') }
        let d = top, n = hits(d)
        const once = []
        while (n < 2) { if (n) once.push(d); d--; n = hits(d) }
        const half = Math.floor(top / 2), high = once.filter((x) => x > half), low = once.filter((x) => x <= half)
        if (high.length) yield { at: 'jump', say: `${d > half ? `Above ${say(d)}` : `From ${say(top)} to ${say(half + 1)}`} there is only the number itself to look at, as twice as much is beyond the table. No box is there twice.`, vars: { d: d > half ? d + 1 : half + 1, n: count.get(d > half ? d + 1 : half + 1) ?? 0 }, ...draw(d > half ? d + 1 : half + 1) }
        for (const [i, x] of low.entries()) {
          if (low.length > 9 && i > 2 && i < low.length - 3) continue
          const from = i ? low[i - 1] : half + 1, gap = from - x - 1, skip = low.length > 9 && i === low.length - 3
          yield { at: 'jump', say: `${skip ? 'And so on. ' : gap ? `${gap === 1 ? `${say(x + 1)} divides` : gap === 2 ? `${say(x + 2)} and ${say(x + 1)} divide` : `${say(from - 1)} to ${say(x + 1)} divide`} no box. ` : ''}${say(x)}: ${Math.floor(top / x) > 4 ? `look at ${say(x)}, ${say(2 * x)}, ${say(3 * x)} and so on` : `look at ${listed(range(1, Math.floor(top / x) + 1).map((k) => say(k * x)))}`}. Only the box with ${say(boxes.find((b) => b % x === 0))} is there.`, vars: { d: x, n: 1 }, ...draw(x) }
        }
        yield { at: ['jump', 'found'], say: `${say(d)}: ${n} boxes stand at its multiples, those with ${n > 5 ? `${listed(boxes.filter((x) => x % d === 0).slice(0, 4).map(say))} and more` : listed(boxes.filter((x) => x % d === 0).map(say))}. ${d === 1 ? 'Each pair gives one bag.' : `So ${say(d)} bags are possible, and no larger number was.`}`, vars: { d, n }, ...draw(d, 'good') }
        yield { at: 'pairs', say: `${n} boxes form ${n} · ${n - 1} / 2 = ${two(n)} ${two(n) === 1 ? 'pair' : 'pairs'}. Return ${say(d)} and ${two(n)}.`, vars: { d, n, pairs: two(n) } }
        return [d, two(n)]
      },
      code: {
        python: `
def most_bags(boxes):
    top = max(boxes)
    count = [0] * (top + 1)
    for x in boxes:
        count[x] += 1                    #@ count
    for d in range(top, 0, -1):
        n = sum(count[d::d])             #@ jump
        if n > 1:                        #@ found
            return [d, n * (n - 1) // 2]   #@ pairs
`,
        js: `
function mostBags(boxes) {
  const top = boxes.reduce((a, b) => Math.max(a, b));
  const count = new Array(top + 1).fill(0);
  for (const x of boxes) {
    count[x]++;                          //@ count
  }
  for (let d = top; d >= 1; d--) {
    let n = 0;
    for (let m = d; m <= top; m += d) {  //@ jump
      n += count[m];                     //@ jump
    }
    if (n > 1) {                         //@ found
      return [d, n * (n - 1) / 2];       //@ pairs
    }
  }
}
`,
        java: `
class Solution {
  static long[] mostBags(int[] boxes) {
    int top = 1;
    for (int x : boxes) top = Math.max(top, x);
    int[] count = new int[top + 1];
    for (int x : boxes) {
      count[x]++;                        //@ count
    }
    for (int d = top; d >= 1; d--) {
      long n = 0;
      for (int m = d; m <= top; m += d) {   //@ jump
        n += count[m];                   //@ jump
      }
      if (n > 1) {                       //@ found
        return new long[] {d, n * (n - 1) / 2};   //@ pairs
      }
    }
    return new long[] {1, 0};
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> mostBags(vector<int>& boxes) {
  int top = *max_element(boxes.begin(), boxes.end());
  vector<int> count(top + 1, 0);
  for (int x : boxes) {
    count[x]++;                          //@ count
  }
  for (int d = top; d >= 1; d--) {
    long long n = 0;
    for (int m = d; m <= top; m += d) {  //@ jump
      n += count[m];                     //@ jump
    }
    if (n > 1) {                         //@ found
      return {d, n * (n - 1) / 2};       //@ pairs
    }
  }
  return {1, 0};
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Is content with a single box', js: counting({ enough: 'n > 0', pairs: 'Math.max(1, n * (n - 1) / 2)' }) },
    { name: 'Looks at each size once', js: counting({ fill: 'count[x] = 1' }) },
    { name: 'Only the two largest', js: `
function mostBags(boxes) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), [a, b] = [...boxes].sort((x, y) => y - x), best = gcd(a, b);
  const n = boxes.filter((x) => x % best === 0).length;
  return [best, n * (n - 1) / 2];
}
` },
    { name: 'Only neighbours in sorted order', js: `
function mostBags(boxes) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), row = [...boxes].sort((a, b) => a - b);
  let best = 0, pairs = 0;
  for (let i = 1; i < row.length; i++) {
    const g = gcd(row[i], row[i - 1]);
    if (g > best) { best = g; pairs = 0; }
    if (g === best) pairs++;
  }
  return [best, pairs];
}
` },
    { name: 'Only tries sizes that occur', js: counting({ tries: 'if (d > 1 && !count[d]) continue;' }) },
    { name: 'Counts one pair only', js: counting({ pairs: '1' }) },
    { name: 'Counts the pairs in 32 bits', js: counting({ pairs: 'Math.trunc(Math.imul(n, n - 1) / 2)' }) },
  ],
  mistakes: [
    { title: 'A box together with itself', text: 'Every number is its own largest divisor. Who stops at the first `d` with any multiple in the table gets the fullest box. Two boxes have to be found, and if both hold equally many, the count at this place is 2.', wrong: 'Is content with a single box', shows: { boxes: [26, 39] } },
    { title: 'Losing equal boxes', text: 'A set forgets how often a number occurs. But two equal boxes are the best partners there are: with 7 and 7 beads you get 7 bags. So the table has to count.', wrong: 'Looks at each size once', shows: { boxes: [18, 11, 18] } },
    { title: 'Comparing neighbours after sorting', text: 'Numbers that are close to each other often have little in common. Two neighbours that differ by 1 share nothing at all. The common divisor is never larger than the difference, but nothing more follows from it.', wrong: 'Only neighbours in sorted order', shows: { boxes: [15, 16, 17, 45] } },
    { title: 'Expecting the answer in the list', text: 'The best number of bags need not be the size of a box. 12 and 20 give 4. So all numbers up to the largest have to be tried, also those with a 0 in the table.', wrong: 'Only tries sizes that occur', shows: { boxes: [22, 33] } },
    { title: 'A product in 32 bits', text: 'With 500,000 boxes `n · (n - 1)` is about 250 billion. In Java and C++ a product of two `int` runs over before it gets into a `long`. So `n` itself has to be 64 bits wide.' },
  ],
  questions: [
    { q: 'Why is nothing taken away at the end?', a: 'When you count pairs for some fixed d, pairs that share 2d or 3d have to go again. Here d is the largest number that divides two boxes at all. So no such pair exists.' },
    { q: 'Why are all the jumps together so few?', a: 'For d there are V / d places. 1 + 1/2 + 1/3 and so on up to 1/V grows only like a logarithm: for a million it is about 14.4. So it is 14.4 million places, and the boxes are read only once.' },
    { q: 'What changes if three boxes are chosen?', a: 'Stop at the first d with three multiples or more, and choose three of the n boxes: n · (n - 1) · (n - 2) / 6 ways. The rest stays as it is.' },
    { q: 'What if the boxes hold up to a trillion beads?', a: 'Then no table is large enough. For a few thousand boxes take every pair. For more, split the numbers into primes and count the divisors in a map, which is a lot more work.' },
    { q: 'How do I get the two boxes themselves?', a: 'Go through the list once more with the d you found, and take the first two numbers it divides.' },
  ],
  related: ['pairs-for-each-common-divisor', 'greatest-common-divisor', 'two-numbers-from-their-sum-and-their-divisor'],
}
