const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const gcdOf = (list) => list.reduce(gcd, 0)
const storesOf = (n) => `${n} ${n === 1 ? 'store' : 'stores'}`
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// Left and right of the seam in two colours, and the window around both
const twoSides = (stock, first, seam, end, tone = {}) => ({ cells: stock, span: end >= first ? { window: [first, end] } : {}, tone: { kept: range(first, seam + 1), pair: range(Math.max(first, seam + 1), end + 1), gone: range(0, first), ...tone } })

export default {
  rank: 4026,
  title: 'Shortest stretch without a common factor',
  also: ['shortest subarray with gcd 1', 'smallest coprime subarray', 'two stacks sliding window gcd'],
  level: 'hard',
  sections: ['stacks-and-queues', 'numbers'],
  parts: { 'sliding-window': 'shortest-window', 'stacks-and-queues': 'simulate', numbers: 'divisors-and-gcd' },
  tags: ['sliding window', 'stack', 'maths', 'two pointers'],
  topics: ['arrays', 'stacks'],
  about: 'Find the fewest neighbours whose greatest common divisor is 1, in a window that cannot take a number out of a divisor again.',

  task: [
    'Along a road stand stores, and `stock` says how many bottles each of them holds. A haulier packs bottles into boxes of one size. He takes neighbouring stores together only if he can fill boxes without a rest in every one of them: with 12 and 18 bottles, boxes for 6 work, and so do smaller ones for 3, 2 or 1.',
    'He hates boxes for a single bottle. Return the smallest number of neighbouring stores for which no other box works, that is, for which 1 is the only number that divides all their stocks. One store alone counts as well. If there is no such stretch, return -1.',
  ],
  call: {
    name: 'fewestStores',
    takes: { stock: { type: 'long[]', label: 'Bottles in each store', min: 1, max: 1000000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { stock: [24, 36, 18, 10, 30, 45, 21, 14] }, out: 3, why: 'Any two neighbours can share larger boxes: 45 and 21 those for 3, 21 and 14 those for 7. But 45, 21 and 14 together have only 1 in common.' },
    { in: { stock: [14, 1, 6] }, out: 1, why: 'A store with a single bottle needs the smallest box on its own.' },
    { in: { stock: [6, 10, 4, 22] }, out: -1, why: 'Every stock is even, so boxes for 2 always work.' },
  ],
  limits: [
    { is: '1 to 100,000 stores', so: 'There are about 5 billion stretches. Looking at each of them takes too long, even if it costs a single division.' },
    { is: 'Stocks up to 1,000,000,000,000', so: 'They do not fit into 32 bits. Taking them apart into prime factors would need up to a million divisions for each store.' },
  ],
  hints: [
    'If a stretch has only 1 in common, what about every longer stretch around it? So a window can grow on the right and shrink on the left.',
    'The common divisor of a window is found again with one step when a number comes in: `gcd(old, new)`. But when one goes out, there is no way back: from 6 you cannot see what it was without the 18.',
    'A stack has no such trouble. Write the common divisor of all below beside each entry, and taking the top away brings the old value back. How do you build a window, in at one end and out at the other, from two stacks?',
  ],
  asks: {
    views: { stock: { type: 'row', label: 'bottles in each store', index: false } },
    *steps({ stock }) {
      const draw = (say, a, b, look) => ({ say, stock: { cells: stock, span: a === undefined ? {} : { [`${gcdOf(stock.slice(a, b + 1))}`]: [a, b] }, tone: a === undefined ? {} : { [look]: range(a, b + 1) } } })
      yield draw('Eight stores along a road.')
      yield draw('The first three can share boxes for 6. All of them divide without a rest.', 0, 2, 'pair')
      yield draw('From the third to the sixth store nothing but 1 divides all four stocks.', 2, 5, 'kept')
      yield draw('Without the 18, boxes for 5 work again. Leaving one store out can make the divisor larger.', 3, 5, 'pair')
      yield draw('These three have only 1 in common: 45 is made of 3 · 3 · 5, and neither 3 nor 5 divides 14.', 5, 7, 'good')
      yield draw('Two neighbours always share more than 1 here, so return 3.', 5, 7, 'good')
    },
  },
  hidden: [
    { name: 'One store, one bottle', in: { stock: [1] }, breaks: 'Asking for two stores. A single 1 is a stretch already.', catches: ['Forgets a single 1'] },
    { name: 'One large store', in: { stock: [1000000000000] }, breaks: 'Taking a store alone for a stretch without a common factor. Its own number divides it.' },
    { name: 'A single bottle at the end', in: { stock: [9, 12, 8, 1] }, breaks: 'Stopping at 9, 12, 8 or at the pair 8, 1. The last store alone is enough.', catches: ['Forgets a single 1', 'Takes the first stretch it finds'] },
    { name: 'Each pair shares something', in: { stock: [14, 21, 6] }, breaks: 'Looking at neighbours two by two. 14 and 21 share 7, 21 and 6 share 3, all three share nothing.', catches: ['Looks at pairs only'] },
    { name: 'A shorter one comes later', in: { stock: [30, 12, 20, 45, 9, 8] }, breaks: 'Keeping the first stretch. 12, 20 and 45 are three stores, 9 and 8 only two.', catches: ['Takes the first stretch it finds'] },
    { name: 'The stretch begins inside the last one', in: { stock: [4, 6, 10, 15, 3, 9] }, breaks: 'Beginning again behind a stretch that was found. 6, 10 and 15 lie inside 4, 6, 10 and 15.', catches: ['Begins again after each find'] },
    { name: 'The seam moves', in: { stock: [6, 4, 9, 27, 18, 3] }, breaks: 'Not clearing the new side when all of it moves over. The divisor of stores that went out long ago would still be in it.', catches: ['Does not clear the new side'] },
    { name: 'No stretch at all', in: { stock: [35, 14, 49, 7, 21] }, breaks: 'Returning 0 or the number of stores. All stocks are multiples of 7.', catches: ['Returns 0 if there is none'] },
    { name: 'More than 32 bits', in: { stock: [6442450941, 2147483647, 4294967294] }, breaks: 'Stocks in 32 bits. All three are multiples of 2,147,483,647.', catches: ['Cuts the stocks to 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Small slips: with numbers by chance the window turns over very often.', catches: ['Does not clear the new side'] },
    { name: 'Largest size, one large factor', size: 100000, make: (r, n) => ({ stock: r.list(n, () => 999983 * r.int(1, 1000000)) }), want: () => -1, breaks: 'Stocks in 32 bits. All of them are multiples of 999,983, which 32 bits do not keep, and no walk from a store ends early.', catches: ['from-every-store', 'Cuts the stocks to 32 bits'] },
    { name: 'Largest size, all even', size: 100000, make: (r, n) => ({ stock: r.list(n, () => 2 * r.int(1, 500000000000)) }), want: () => -1, breaks: 'Going on from every store. The divisor soon falls to 2, but never to 1, so no walk ends early.', catches: ['from-every-store', 'Returns 0 if there is none'] },
    { name: 'Largest size, two ends far apart', size: 100000, make: (r, n, q = n >> 2) => ({ stock: Array.from({ length: n }, (_, i) => (i === q ? 2 : i === n - 1 - q ? 3 : 6 * r.int(1, 150000000000))) }), want: ({ stock: { length: n } }) => n - 2 * (n >> 2), breaks: 'Going on from every store. Only a stretch with both the 2 and the 3 will do, and they lie 50,000 stores apart.', catches: ['from-every-store', 'Looks at pairs only'] },
    { name: 'Largest size, a long chain', size: 100000, make: (r, n) => ({ stock: Array.from({ length: n }, (_, i) => 2 ** Math.min(39, i + 1)) }), want: () => -1, breaks: 'Keeping one entry for each first store. Here 39 different divisors stay for every end, and no more.', catches: ['from-every-store'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    if (n > 10) return { stock: r.list(n, () => r.int(2, 1000000000000)) }
    const parts = r.pick([[2, 3, 5], [2, 3, 5, 7], [2, 2, 3]])
    return { stock: r.list(n, () => r.list(r.int(r.chance(0.1) ? 0 : 1, 3), () => r.pick(parts)).reduce((a, p) => a * p, 1)) }
  },
  worst: (n) => ({ stock: Array.from({ length: n }, (_, i) => 6 * (1 + ((i * 7919) % 100003)) + 6 * (i % 7)) }),

  approaches: [
    {
      id: 'from-every-store',
      name: 'Walk on from every store',
      time: 'O(n² + n · log V)', space: 'O(1)',
      cost: 'From each store up to n − 1 others are visited, 5 billion steps for 100,000 stores. V is the largest stock: the divisor can only shrink about 40 times in a walk.',
      idea: [
        'Let a stretch begin at each store once. Walk on and keep the greatest common divisor of all stores so far: one number is enough, because `gcd(a, b, c)` is `gcd(gcd(a, b), c)`.',
        'As soon as the divisor is 1, note the length and begin with the next store.',
      ],
      right: 'The common divisors of a stretch and one more store are exactly the common divisors of the old greatest one and the new number. So one number keeps all that matters. After the first 1 the stretch only gets longer.',
      use: 'If a 1 comes up soon everywhere, as with numbers by chance, this is quick enough. A shared factor in all stores makes it slow.',
      views: { stock: { type: 'row', label: 'bottles in each store' }, sizes: { type: 'row', label: 'greatest common divisor up to here', index: false } },
      *steps({ stock }) {
        const n = stock.length
        let best = Infinity
        yield { at: 'begin', say: `Each of the ${storesOf(n)} begins a stretch once.`, vars: {}, stock: { cells: stock }, sizes: { cells: Array(n).fill(null) } }
        for (let first = 0; first < n; first++) {
          const sizes = Array(n).fill(null)
          let g = 0, end = first
          for (; end < n; end++) { g = gcd(g, stock[end]); sizes[end] = g; if (g === 1) break }
          const found = g === 1, size = end - first + 1, better = found && size < best
          if (found) best = Math.min(best, size)
          yield { at: ['walk', ...(found ? ['found'] : [])], say: found ? `From the ${stock[first]} on, the divisor is 1 after ${storesOf(size)}.${better ? ' No stretch was shorter.' : ''}` : `From the ${stock[first]} on, ${g} divides all that is left.`, vars: best < Infinity ? { best } : {}, stock: { cells: stock, span: { walk: [first, Math.min(end, n - 1)] }, tone: { [better ? 'good' : found ? 'kept' : 'bad']: range(first, Math.min(end, n - 1) + 1) } }, sizes: { cells: sizes, tone: { [found ? 'good' : 'bad']: [Math.min(end, n - 1)] } } }
        }
        yield { at: 'end', say: best < Infinity ? `All beginnings are tried. The shortest stretch has ${storesOf(best)}.` : 'No walk came to 1, so return -1.', vars: best < Infinity ? { best } : {}, stock: { cells: stock }, sizes: { cells: Array(n).fill(null) } }
        return best < Infinity ? best : -1
      },
      code: {
        python: `
from math import gcd

def fewest_stores(stock):
    n = len(stock)                                   #@ begin
    best = n + 1                                     #@ begin
    for first in range(n):
        divisor = 0                                  #@ walk
        for end in range(first, n):                  #@ walk
            divisor = gcd(divisor, stock[end])       #@ walk
            if divisor == 1:                         #@ walk
                best = min(best, end - first + 1)    #@ found
                break                                #@ found
    return best if best <= n else -1                 #@ end
`,
        js: `
function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function fewestStores(stock) {
  const n = stock.length;                            //@ begin
  let best = n + 1;                                  //@ begin
  for (let first = 0; first < n; first++) {
    let divisor = 0;                                 //@ walk
    for (let end = first; end < n; end++) {          //@ walk
      divisor = gcd(stock[end], divisor);            //@ walk
      if (divisor === 1) {                           //@ walk
        best = Math.min(best, end - first + 1);      //@ found
        break;                                       //@ found
      }
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    while (b != 0) {
      long rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static int fewestStores(long[] stock) {
    int n = stock.length, best = n + 1;              //@ begin
    for (int first = 0; first < n; first++) {
      long divisor = 0;                              //@ walk
      for (int end = first; end < n; end++) {        //@ walk
        divisor = gcd(stock[end], divisor);          //@ walk
        if (divisor == 1) {                          //@ walk
          best = Math.min(best, end - first + 1);    //@ found
          break;                                     //@ found
        }
      }
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int fewestStores(const vector<long long>& stock) {
  int n = stock.size(), best = n + 1;                //@ begin
  for (int first = 0; first < n; first++) {
    long long divisor = 0;                           //@ walk
    for (int end = first; end < n; end++) {          //@ walk
      divisor = gcd(stock[end], divisor);            //@ walk
      if (divisor == 1) {                            //@ walk
        best = min(best, end - first + 1);           //@ found
        break;                                       //@ found
      }
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
    {
      id: 'divisors-that-end-here',
      name: 'All divisors that end here',
      time: 'O(n · log V)', space: 'O(log V)',
      cost: 'For each end at most 40 different divisors exist, because each one is at least twice the next. Every new store takes one division for each of them, sometimes a few more when the divisor shrinks.',
      idea: [
        'Look at all stretches that end at one store. The further back they begin, the smaller their divisor, and each divisor divides the next larger one. So among thousands of beginnings there are only a few **different** divisors.',
        'For each of them keep the latest beginning, since it gives the shortest stretch. When a store comes in, join it to every divisor of the list. Divisors that have become equal fall together into one entry.',
        'If the first entry is 1, its beginning gives the shortest stretch that ends here.',
      ],
      right: 'Every stretch that ends at the new store is one that ended at the store before, plus this one, or the store alone. So no divisor is missed. Of two beginnings with the same divisor the earlier one never wins, now or later, because every store that follows changes both in the same way.',
      use: 'It also answers other questions about divisors: how many stretches have the divisor d, or what the largest divisor times length is. The same list works for AND and OR of bits.',
      views: { stock: { type: 'row', label: 'bottles in each store' }, list: { type: 'map', label: 'divisor, latest first store, counted from 0' } },
      *steps({ stock }) {
        const n = stock.length
        let list = [], best = Infinity
        yield { at: 'begin', say: 'No store yet, so the list is empty.', vars: {}, stock: { cells: stock }, list: { pairs: [] } }
        for (let end = 0; end < n; end++) {
          const fresh = [], old = list.map(([d]) => d)
          for (const [d, first] of [...list, [0, end]]) { const g = gcd(stock[end], d); if (fresh.length && fresh.at(-1)[0] === g) fresh.at(-1)[1] = first; else fresh.push([g, first]) }
          list = fresh
          const one = list[0][0] === 1, size = end - list[0][1] + 1, better = one && size < best, a = one ? list[0][1] : 0
          if (one) best = Math.min(best, size)
          yield { at: ['join', ...(one ? ['found'] : [])], say: `The ${stock[end]} comes in${old.length ? ` and is joined to ${and(old)}` : ''}. ${list.length === 1 ? `One divisor is` : `${list.length} divisors are`} left: ${and(list.map(([d]) => d))}.${one ? ` The 1 needs ${storesOf(size)}${better ? ', the fewest so far' : ''}.` : ''}`, vars: best < Infinity ? { best } : {}, stock: { cells: stock, ...(one ? { span: { shortest: [a, end] } } : {}), tone: { now: [end], ...(one ? { [better ? 'good' : 'kept']: range(a, end) } : {}) } }, list: { pairs: list.map(([d, f]) => [d, f]), tone: one ? { good: [1] } : {} } }
        }
        yield { at: 'end', say: best < Infinity ? `The shortest stretch has ${storesOf(best)}.` : 'No divisor ever fell to 1, so return -1.', vars: best < Infinity ? { best } : {}, stock: { cells: stock }, list: { pairs: list } }
        return best < Infinity ? best : -1
      },
      code: {
        python: `
from math import gcd

def fewest_stores(stock):
    n = len(stock)                                   #@ begin
    best, entries = n + 1, []                        #@ begin
    for end, bottles in enumerate(stock):
        entries.append((0, end))                     #@ join
        fresh, last = [], 0                          #@ join
        for divisor, first in entries:               #@ join
            divisor = gcd(divisor, bottles)          #@ join
            if divisor == last:                      #@ join
                fresh[-1] = (divisor, first)
            else:
                fresh.append((divisor, first))       #@ join
                last = divisor                       #@ join
        entries = fresh                              #@ join
        if entries[0][0] == 1:                       #@ join
            best = min(best, end - entries[0][1] + 1)   #@ found
    return best if best <= n else -1                 #@ end
`,
        js: `
function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function fewestStores(stock) {
  const n = stock.length, divisors = [], firsts = [];  //@ begin
  let best = n + 1;                                  //@ begin
  for (let end = 0; end < n; end++) {
    divisors.push(0);                                //@ join
    firsts.push(end);                                //@ join
    let size = 0;                                    //@ join
    for (let i = 0; i < divisors.length; i++) {      //@ join
      const divisor = gcd(stock[end], divisors[i]);  //@ join
      if (size === 0 || divisors[size - 1] !== divisor) size++;  //@ join
      divisors[size - 1] = divisor;                  //@ join
      firsts[size - 1] = firsts[i];                  //@ join
    }
    divisors.length = firsts.length = size;          //@ join
    if (divisors[0] === 1) best = Math.min(best, end - firsts[0] + 1);  //@ join found
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    while (b != 0) {
      long rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static int fewestStores(long[] stock) {
    int n = stock.length, best = n + 1, size = 0;    //@ begin
    long[] divisors = new long[64];                  //@ begin
    int[] firsts = new int[64];                      //@ begin
    for (int end = 0; end < n; end++) {
      divisors[size] = 0;                            //@ join
      firsts[size] = end;                            //@ join
      int old = size + 1;                            //@ join
      size = 0;                                      //@ join
      for (int i = 0; i < old; i++) {                //@ join
        long divisor = gcd(stock[end], divisors[i]); //@ join
        if (size == 0 || divisors[size - 1] != divisor) size++;  //@ join
        divisors[size - 1] = divisor;                //@ join
        firsts[size - 1] = firsts[i];                //@ join
      }
      if (divisors[0] == 1) best = Math.min(best, end - firsts[0] + 1);  //@ join found
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int fewestStores(const vector<long long>& stock) {
  int n = stock.size(), best = n + 1;                //@ begin
  vector<pair<long long, int>> entries;              //@ begin
  for (int end = 0; end < n; end++) {
    entries.push_back({0, end});                     //@ join
    size_t size = 0;                                 //@ join
    for (size_t i = 0; i < entries.size(); i++) {    //@ join
      long long divisor = gcd(stock[end], entries[i].first);  //@ join
      if (size == 0 || entries[size - 1].first != divisor) size++;  //@ join
      entries[size - 1] = {divisor, entries[i].second};  //@ join
    }
    entries.resize(size);                            //@ join
    if (entries[0].first == 1) best = min(best, end - entries[0].second + 1);  //@ join found
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
    {
      id: 'two-stacks',
      name: 'A window made of two stacks',
      time: 'O(n · log V)', space: 'O(n)',
      cost: 'Each store is put on the old side once and taken from it once, so there are about 3n joins. One join of two numbers up to V takes some 30 divisions, often far fewer.',
      idea: [
        'Cut the window at a seam. Right of it lie the new stores, and for them one divisor is enough, since nothing leaves there. Left of it lies the old side as a stack: each entry holds the divisor from its store up to the seam, and the first store of the window is on top.',
        'The divisor of the whole window is the top joined with the divisor of the new side. If it is 1, note the length and take the top away. The divisor without this store lies just below.',
        'When the old side is empty, all new stores move over: from the last one back to the first, each with the divisor so far. The seam is now at the right end, and the new side begins again with nothing.',
      ],
      right: [
        'A stretch around one without a common factor has none either. So when the end moves on, the latest first store that works never moves back, and the window finds the shortest stretch for each end that has one.',
        'The top of the stack is the divisor of all stores left of the seam, and the other number that of all stores right of it. Together they are the divisor of the window at any moment. Nothing ever has to be taken out of a divisor.',
      ],
      use: 'The way to keep for everything that can be **joined** but not undone: divisors, smallest and largest values, AND and OR, products modulo m, even small tables. Only the join has to change.',
      views: { stock: { type: 'row', label: 'bottles, violet: old side, blue: new side' }, old: { type: 'stack', label: 'old side: divisor from each store to the seam' } },
      *steps({ stock }) {
        const n = stock.length, stack = []
        let first = 0, seam = -1, fresh = 0, best = Infinity
        const vars = () => ({ fresh, ...(best < Infinity ? { best } : {}) })
        yield { at: 'begin', say: 'Both sides are empty. A 0 stands for “no store yet”, because every number divides 0.', vars: { fresh }, stock: { cells: stock }, old: { cells: [] } }
        for (let end = 0; end < n; end++) {
          fresh = gcd(stock[end], fresh)
          const all = stack.length ? gcd(stack.at(-1), fresh) : fresh, alone = seam + 1 === end
          yield { at: 'come', say: `The ${stock[end]} comes in on the new side${alone ? '' : `, which now shares ${fresh}`}.${stack.length ? ` With ${stack.at(-1)} from the top, the window shares ${all}.` : ' The old side is empty.'}`, vars: vars(), stock: twoSides(stock, first, seam, end, { now: [end], pair: range(seam + 1, end) }), old: { cells: [...stack], tone: { now: stack.length ? [stack.length - 1] : [] } } }
          while (first <= end) {
            if (!stack.length) {
              let g = 0
              for (let i = end; i >= first; i--) { g = gcd(stock[i], g); stack.push(g) }
              seam = end
              fresh = 0
              yield { at: 'turn', say: `The old side is empty, so ${end === first ? `the ${stock[end]} moves` : `${end === first + 1 ? 'both' : `all ${end - first + 1}`} new stores move`} over${end === first ? '' : ', the last one first'}. The top says: the window shares ${g}.`, vars: vars(), stock: twoSides(stock, first, seam, end), old: { cells: [...stack], tone: { now: [stack.length - 1] } } }
            }
            const before = first
            while (stack.length && gcd(stack.at(-1), fresh) === 1) { best = Math.min(best, end - first + 1); stack.pop(); first++ }
            if (first > before) {
              const gone = first - before, size = end - first + 2
              yield { at: 'found', say: `Only 1 is shared. ${gone === 1 ? `Note ${storesOf(size)} and take the ${stock[before]} out` : `Take out ${and(stock.slice(before, first))}, one after the other. The last time there were ${storesOf(size)}`}.${stack.length ? ` Now the window shares ${gcd(stack.at(-1), fresh)}.` : ''}`, vars: vars(), stock: twoSides(stock, first, seam, end, { bad: range(before, first), gone: range(0, before) }), old: { cells: [...stack], tone: { now: stack.length ? [stack.length - 1] : [] } } }
            }
            if (stack.length) break
          }
        }
        yield { at: 'end', say: best < Infinity ? `The road is at its end. The shortest stretch had ${storesOf(best)}.` : 'The window never shared only 1, so return -1.', vars: best < Infinity ? { best } : {}, stock: { cells: stock }, old: { cells: [] } }
        return best < Infinity ? best : -1
      },
      code: {
        python: `
from math import gcd

def fewest_stores(stock):
    n, stack = len(stock), []                        #@ begin
    best, first, fresh = n + 1, 0, 0                 #@ begin
    for end, bottles in enumerate(stock):
        fresh = gcd(fresh, bottles)                  #@ come
        while first <= end:
            if not stack:
                divisor = 0                          #@ turn
                for i in range(end, first - 1, -1):  #@ turn
                    divisor = gcd(divisor, stock[i]) #@ turn
                    stack.append(divisor)            #@ turn
                fresh = 0                            #@ turn
            if gcd(stack[-1], fresh) != 1:
                break
            best = min(best, end - first + 1)        #@ found
            stack.pop()                              #@ found
            first += 1                               #@ found
    return best if best <= n else -1                 #@ end
`,
        js: `
function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function fewestStores(stock) {
  const n = stock.length, stack = [];                //@ begin
  let best = n + 1, first = 0, fresh = 0;            //@ begin
  for (let end = 0; end < n; end++) {
    fresh = gcd(stock[end], fresh);                  //@ come
    while (first <= end) {
      if (stack.length === 0) {
        let divisor = 0;                             //@ turn
        for (let i = end; i >= first; i--) {         //@ turn
          divisor = gcd(stock[i], divisor);          //@ turn
          stack.push(divisor);                       //@ turn
        }
        fresh = 0;                                   //@ turn
      }
      if (gcd(stack[stack.length - 1], fresh) !== 1) break;
      best = Math.min(best, end - first + 1);        //@ found
      stack.pop();                                   //@ found
      first++;                                       //@ found
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    while (b != 0) {
      long rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static int fewestStores(long[] stock) {
    int n = stock.length, size = 0;                  //@ begin
    long[] stack = new long[n];                      //@ begin
    int best = n + 1, first = 0;                     //@ begin
    long fresh = 0;                                  //@ begin
    for (int end = 0; end < n; end++) {
      fresh = gcd(stock[end], fresh);                //@ come
      while (first <= end) {
        if (size == 0) {
          long divisor = 0;                          //@ turn
          for (int i = end; i >= first; i--) {       //@ turn
            divisor = gcd(stock[i], divisor);        //@ turn
            stack[size++] = divisor;                 //@ turn
          }
          fresh = 0;                                 //@ turn
        }
        if (gcd(stack[size - 1], fresh) != 1) break;
        best = Math.min(best, end - first + 1);      //@ found
        size--;                                      //@ found
        first++;                                     //@ found
      }
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int fewestStores(const vector<long long>& stock) {
  int n = stock.size(), best = n + 1, first = 0;     //@ begin
  vector<long long> old;                             //@ begin
  long long fresh = 0;                               //@ begin
  for (int end = 0; end < n; end++) {
    fresh = gcd(stock[end], fresh);                  //@ come
    while (first <= end) {
      if (old.empty()) {
        long long divisor = 0;                       //@ turn
        for (int i = end; i >= first; i--) {         //@ turn
          divisor = gcd(stock[i], divisor);          //@ turn
          old.push_back(divisor);                    //@ turn
        }
        fresh = 0;                                   //@ turn
      }
      if (gcd(old.back(), fresh) != 1) break;
      best = min(best, end - first + 1);             //@ found
      old.pop_back();                                //@ found
      first++;                                       //@ found
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets a single 1',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const n = stock.length;
  let best = n + 1, entries = [];
  for (let end = 0; end < n; end++) {
    const fresh = [];
    for (const [d, first] of entries) {
      const g = gcd(stock[end], d);
      if (fresh.length && fresh[fresh.length - 1][0] === g) fresh[fresh.length - 1][1] = first;
      else fresh.push([g, first]);
    }
    if (fresh.length && fresh[0][0] === 1) best = Math.min(best, end - fresh[0][1] + 1);
    if (fresh.length && fresh[fresh.length - 1][0] === stock[end]) fresh.pop();
    fresh.push([stock[end], end]);
    entries = fresh;
  }
  return best <= n ? best : -1;
}
`,
    },
    {
      name: 'Looks at pairs only',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  if (stock.includes(1)) return 1;
  for (let i = 1; i < stock.length; i++) {
    if (gcd(stock[i - 1], stock[i]) === 1) return 2;
  }
  return -1;
}
`,
    },
    {
      name: 'Takes the first stretch it finds',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  let divisor = 0;
  for (let end = 0; end < stock.length; end++) {
    divisor = gcd(stock[end], divisor);
    if (divisor === 1) {
      let first = end, back = stock[end];
      while (back !== 1) back = gcd(stock[--first], back);
      return end - first + 1;
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Begins again after each find',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  let best = Infinity, first = 0, divisor = 0;
  for (let end = 0; end < stock.length; end++) {
    divisor = gcd(stock[end], divisor);
    if (divisor === 1) {
      best = Math.min(best, end - first + 1);
      first = end;
      divisor = stock[end];
      if (divisor === 1) best = 1;
    }
  }
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Does not clear the new side',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const n = stock.length, stack = [];
  let best = n + 1, first = 0, fresh = 0;
  for (let end = 0; end < n; end++) {
    fresh = gcd(stock[end], fresh);
    while (first <= end) {
      if (stack.length === 0) {
        let divisor = 0;
        for (let i = end; i >= first; i--) {
          divisor = gcd(stock[i], divisor);
          stack.push(divisor);
        }
      }
      if (gcd(stack[stack.length - 1], fresh) !== 1) break;
      best = Math.min(best, end - first + 1);
      stack.pop();
      first++;
    }
  }
  return best <= n ? best : -1;
}
`,
    },
    {
      name: 'Returns 0 if there is none',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const n = stock.length, stack = [];
  let best = 0, first = 0, fresh = 0;
  for (let end = 0; end < n; end++) {
    fresh = gcd(stock[end], fresh);
    while (first <= end) {
      if (stack.length === 0) {
        let divisor = 0;
        for (let i = end; i >= first; i--) {
          divisor = gcd(stock[i], divisor);
          stack.push(divisor);
        }
        fresh = 0;
      }
      if (gcd(stack[stack.length - 1], fresh) !== 1) break;
      if (best === 0 || end - first + 1 < best) best = end - first + 1;
      stack.pop();
      first++;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Cuts the stocks to 32 bits',
      js: `
function fewestStores(stock) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
  const n = stock.length, stack = [], cut = stock.map((x) => x | 0);
  let best = n + 1, first = 0, fresh = 0;
  for (let end = 0; end < n; end++) {
    fresh = gcd(cut[end], fresh);
    while (first <= end) {
      if (stack.length === 0) {
        let divisor = 0;
        for (let i = end; i >= first; i--) {
          divisor = gcd(cut[i], divisor);
          stack.push(divisor);
        }
        fresh = 0;
      }
      if (gcd(stack[stack.length - 1], fresh) !== 1) break;
      best = Math.min(best, end - first + 1);
      stack.pop();
      first++;
    }
  }
  return best <= n ? best : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a number out of a divisor', text: 'The divisor of 6, 4 and 9 is 1. Without the 6 it is still 1, without the 9 it would be 2: the 1 alone cannot tell you which. Dividing by the number that leaves means nothing here. The values from before have to be kept somewhere.', wrong: 'Begins again after each find', shows: { stock: [4, 6, 10, 15, 3, 9] } },
    { title: 'Not clearing the new side', text: 'When all new stores move to the old side, the divisor of the new side has to go back to 0. Otherwise it goes on counting stores that have moved, and later ones that have left.', wrong: 'Does not clear the new side', shows: { stock: [6, 4, 9, 27, 18, 3] } },
    { title: 'Looking at neighbours two by two', text: 'Each pair can share a factor although all three together share none. 14 and 21 share 7, 21 and 6 share 3.', wrong: 'Looks at pairs only', shows: { stock: [14, 21, 6] } },
    { title: 'Asking for two stores', text: 'The window may shrink to one store. A single 1 is the shortest stretch there is.', wrong: 'Forgets a single 1', shows: { stock: [9, 12, 8, 1] } },
  ],
  questions: [
    { q: 'Why may a 0 stand for “no store yet”?', a: 'Every number divides 0, so gcd(0, x) is x. The 0 joins with anything without changing it, as a 0 does when you add.' },
    { q: 'Could I keep prime factors and count them in the window?', a: 'In principle yes. But a number up to 1,000,000,000,000 takes up to a million divisions to take apart, and that for each of 100,000 stores. Joining two divisors takes about 30.' },
    { q: 'And a tree or a table over all ranges?', a: 'A table of ranges with lengths 2, 4, 8 and so on works, with a search for the shortest length from each store. It needs 17 rows with 100,000 entries. The two stacks need one.' },
    { q: 'How long can the list of divisors get?', a: 'Each divisor is a proper multiple of the one before it, so it is at least twice as large. Up to 1,000,000,000,000 there is room for 40 at most.' },
  ],
  related: ['queue-from-two-stacks', 'common-divisor-of-a-range', 'queue-that-knows-its-maximum', 'shortest-stretch-with-enough-sum', 'largest-value-in-every-window'],
}
