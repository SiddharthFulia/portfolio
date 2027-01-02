const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
// The prime factors of n, the smallest first, found by trying
function primesOf(n) { const out = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { out.push(p); n /= p } if (n > 1) out.push(n); return out }
const smaller = (n) => upTo(n >> 1).map((i) => i + 1).filter((d) => n % d === 0)
const times = (list) => list.reduce((a, b) => a * b, 1)
function byTrying({ pencils }) {
  const all = pencils.map(primesOf), x = all.reduce((a, p) => a ^ p.length, 0), i = x ? all.findIndex((p) => (p.length ^ x) < p.length) : -1
  return x ? [i, times(all[i].slice(0, all[i].length ^ x))] : []
}
const TABLE = { type: 'grid', label: 'the bundles, counted from 0', look: 'table' }
const NEAR = { type: 'map', label: 'bundle → worth' }

export default {
  rank: 23052,
  title: 'Divide until only ones are left',
  known: ['Sprague–Grundy theorem', 'Sieve of Eratosthenes'],
  also: ['divisor game with piles', 'grundy number of divisors', 'number of prime factors with multiplicity', 'smallest prime factor sieve', 'big omega'],
  level: 'hard',
  sections: ['numbers', 'bits'],
  parts: { games: 'several-games-at-once', numbers: 'prime-factors' },
  tags: ['game theory', 'primes', 'bit tricks', 'maths'],
  topics: [],
  about: 'Bundles of pencils are split into equal parts, and only one part goes back on the table. Find the first move that wins, for bundles of up to ten million.',

  task: [
    'On the table lie bundles of pencils, `pencils[i]` in bundle i, counted from 0. You and your niece take turns, and you begin.',
    'In a turn you take one bundle and split it into **two or more equal parts**. One part goes back on the table as the new bundle, and the other parts go into the drawer. So 12 pencils can become 6, 4, 3, 2 or 1. A single pencil cannot be split. Whoever finds only single pencils loses. Both of you play as well as you can.',
    'Return `[bundle, rest]` for a move that wins: the number of the bundle and how many pencils you put back. If several moves win, take the bundle with the smallest number, and there the **smallest** rest. If your niece wins whatever you do, return an empty list.',
  ],
  call: {
    name: 'firstSplit',
    takes: { pencils: { type: 'int[]', label: 'Pencils in each bundle', least: 1, upTo: 100000, min: 1, max: 10000000, most: 6 } },
    gives: 'int[]',
  },
  examples: [
    { in: { pencils: [21, 50] }, out: [1, 10], why: 'Split the 50 into five tens. Now each bundle can be split twice at most, as 21 is 3 · 7 and 10 is 2 · 5. What your niece does on one side you do on the other. 25 would win as well, but 10 is less.' },
    { in: { pencils: [35, 45, 13] }, out: [], why: 'The bundles are made of 2, 3 and 1 prime numbers. Whatever you do, your niece has an answer that wins.' },
    { in: { pencils: [36, 28, 5] }, out: [0, 4], why: 'They are made of 4, 3 and 1 primes. If you put back 4 of the 36, it is 2, 3 and 1, and your niece has lost.' },
  ],
  limits: [
    { is: 'Up to 100,000 bundles', so: 'For each bundle there is time for a few steps, not for a walk through all smaller numbers.' },
    { is: 'Up to 10,000,000 pencils in a bundle', so: 'A list with an entry for each number up to there fits into memory, and 23 divisions by 2 bring any of them down to 1.' },
  ],
  hints: [
    'Judge one bundle alone by a number: the smallest one that none of its possible rests has, with 0 for a single pencil. What do you get for 2, 3, 4, 6, 8, 12?',
    'A prime number is worth 1, a product of two primes 2. How is a rest made from the primes of a bundle? Then look at all bundles together as if they were piles.',
    'To find the primes of 100,000 numbers, do not try divisors for each. Write down once, for all numbers up to the largest, which prime divides it first. Then only walk down.',
  ],
  asks: {
    views: { bundles: { type: 'row', label: 'pencils in the bundles' }, parts: { type: 'row', label: 'the parts of the split bundle' } },
    *steps() {
      yield { say: 'Two bundles, with 21 and 50 pencils.', bundles: { cells: [21, 50] }, parts: { cells: [] } }
      yield { say: 'You split the 50 into five equal parts of 10.', bundles: { cells: [21, 50], tone: { now: [1] } }, parts: { cells: [10, 10, 10, 10, 10], tone: { now: [0] } } }
      yield { say: 'One part goes back on the table, the other four into the drawer.', bundles: { cells: [21, 10], tone: { now: [1] } }, parts: { cells: [10, 10, 10, 10, 10], tone: { now: [0], gone: [1, 2, 3, 4] } } }
      yield { say: 'Say your niece splits the 21 into three parts of 7.', bundles: { cells: [7, 10], tone: { pair: [0] } }, parts: { cells: [7, 7, 7], tone: { pair: [0], gone: [1, 2] } } }
      yield { say: 'You do the same on your side and make five parts of 2. Now 7 and 2 can each be split once more.', bundles: { cells: [7, 2], tone: { now: [1] } }, parts: { cells: [2, 2, 2, 2, 2], tone: { now: [0], gone: [1, 2, 3, 4] } } }
      yield { say: 'She splits one of them into single pencils and you split the other. Then she finds only ones and loses. Return [1, 10].', bundles: { cells: [1, 1], tone: { good: [0, 1] } }, parts: { cells: [] } }
    },
  },
  hidden: [
    { name: 'Only single pencils', in: { pencils: [1, 1, 1] }, breaks: 'Taking for granted that there is a move. Nothing can be split here, so you have lost at once.' },
    { name: 'A large prime number', in: { pencils: [23] }, breaks: 'Stopping when no small divisor is left. 23 itself is a prime, and you win by putting back one pencil.', catches: ['Forgets a prime that is left over'] },
    { name: 'The same prime three times', in: { pencils: [8, 10] }, breaks: 'Counting each prime only once. 8 is 2 · 2 · 2 and can be split three times, 10 only twice.', catches: ['Counts different primes only'] },
    { name: 'Many pencils, few primes', in: { pencils: [32, 57] }, breaks: 'Taking the number of pencils for the pile. 57 is only 3 · 19, and 32 is made of five primes.', catches: ['Plays with the numbers of pencils'] },
    { name: 'The smallest of several rests', in: { pencils: [60, 42] }, breaks: 'Putting back any rest that wins. Three primes of 2, 2, 3 and 5 give 12, 20 or 30, and 12 is the smallest.', catches: ['Puts back the largest bundle that wins'] },
    { name: 'One, two and three primes', in: { pencils: [11, 26, 27] }, breaks: 'Looking only for equal pairs. 1, 2 and 3 cancel out as well, and you have lost.', catches: ['Counts different primes only'] },
    { name: 'The first bundle is no help', in: { pencils: [9, 16, 5] }, breaks: 'Playing in the first bundle in any case. It would have to be worth 5, and it has only two primes.', catches: ['Asks only whether all primes together are even'] },
    { name: 'All three bundles win', in: { pencils: [15, 12, 45] }, breaks: 'Going to the largest bundle first, or to the last one. Each of the three has a move that wins, and bundle 0 is the smallest number.' },
    { name: 'An even number of primes, and still won', in: { pencils: [6, 24] }, breaks: 'Asking only whether the number of all primes is even. 2 and 4 do not cancel out.', catches: ['Asks only whether all primes together are even'] },
    { name: 'A prime times itself', in: { pencils: [9840769, 7] }, breaks: 'Ending the search for primes a little too early. 9,840,769 is 3137 · 3137. Whoever takes it for a prime sees two bundles that are worth the same.' },
    { name: 'The largest numbers, all different', size: 100000, make: (r, n) => ({ pencils: r.shuffle(upTo(n).map((i) => 10000000 - i)) }), want: byTrying, breaks: 'Walking through all smaller numbers for each bundle. That makes five million divisions, a hundred thousand times.', catches: ['worth-by-the-rule'] },
    { name: 'Everything twice, largest size', size: 100000, make: (r, n) => { const half = upTo(n >> 1).map(() => r.int(5000000, 10000000)); return { pencils: r.shuffle([...half, ...half, ...(n % 2 ? [1] : [])]) } }, want: () => [], breaks: 'Looking up the worth of each bundle by the rule. All of them cancel out, so every single one has to be known.', catches: ['worth-by-the-rule'] },
    { name: 'Large primes and a power of two', size: 100000, make: (r, n) => { const large = [9999991, 9999973, 9999971, 9999943, 9999937]; return { pencils: [...upTo(n - 1).map((i) => (i % 2 ? r.pick(large) : 9999990 - i)), 8388608] } }, want: byTrying, breaks: 'Trying divisors one by one. For a prime of ten million none fits until the end.', catches: ['worth-by-the-rule'] },
  ],
  random: (r, n) => ({ pencils: n ? upTo(n).map(() => r.int(1, 10000000)) : upTo(r.int(1, 4)).map(() => r.int(1, 60)) }),
  worst: (n) => ({ pencils: upTo(n).map((i) => 10000000 - (i >> 1) * 2) }),

  approaches: [
    {
      id: 'worth-by-the-rule',
      name: 'Work out the worth of each bundle by the rule',
      time: 'O(n · V)', space: 'O(number of different bundles)', growth: false,
      cost: 'n is the number of bundles, V the largest number of pencils. For each bundle all numbers up to its half are tried as divisors. For ten million pencils that is five million divisions, for one bundle.',
      idea: [
        'Several bundles are several games at once. Each one gets a number, its **worth**: the smallest number from 0 on that none of its possible rests has. A single pencil has no rest, so it is worth 0.',
        'The possible rests of n pencils are the divisors of n below n. Keep each worth, as the same numbers come up again and again.',
        'Join all worths with **XOR**. If the result x is 0, you lose. Otherwise look for the first bundle that has a rest worth `worth ^ x`, and take the smallest such rest.',
      ],
      right: 'A bundle that is worth w can be changed into every worth below w, just like a pile of w stones. It may also have rests that are worth more, but the other player can bring those back to w at once. So the bundles behave like piles, and for piles the XOR decides: with 0 every move spoils it, and otherwise some move restores it.',
      use: 'For small numbers, and for finding the pattern. Print the worths of 1 to 30 and look at the primes.',
      views: { bundles: TABLE, near: NEAR },
      *steps({ pencils }) {
        const worth = (n) => primesOf(n).length, done = [], table = (tone = {}) => ({ rows: pencils.map((n, i) => [n, done[i] ?? '']), top: ['pencils', 'worth'], left: pencils.map((_, i) => String(i)), tone })
        let x = 0
        for (const [i, n] of pencils.entries()) {
          const rests = smaller(n), w = worth(n)
          yield { at: n === 1 ? [] : ['rule', 'keep'], say: n === 1 ? `Bundle ${i} is a single pencil, so it is worth 0.` : `${n} pencils can become ${rests.join(', ')}. The first worth that none of them has is ${w}.`, vars: {}, bundles: table({ now: [[i, 0]] }), near: { pairs: new Map(rests.map((d) => [d, worth(d)])) } }
          done.push(w)
          x ^= w
        }
        yield { at: 'join', say: `All worths joined with XOR give ${x}. ${x ? 'So there is a move that wins.' : ''}`.trim(), vars: { x }, bundles: table(), near: { pairs: new Map() } }
        for (let i = 0; x && i < pencils.length; i++) {
          const wish = done[i] ^ x, rests = smaller(pencils[i]), d = rests.find((k) => worth(k) === wish), near = (tone) => ({ pairs: new Map(rests.map((k) => [k, worth(k)])), tone })
          if (!d) { yield { at: 'wish', say: `Bundle ${i} would have to be worth ${wish}. None of its rests is.`, vars: { x, wish }, bundles: table({ bad: [[i, 1]] }), near: near({}) }; continue }
          yield { at: ['wish', 'move'], say: `Bundle ${i} has to be worth ${wish}. The smallest rest that is worth ${wish} is ${d}. Return [${i}, ${d}].`, vars: { x, wish }, bundles: table({ good: [[i, 1]] }), near: near({ good: [d] }) }
          return [i, d]
        }
        yield { at: 'lost', say: 'Every move would make another number of the 0. You have lost, so the list stays empty.', vars: { x }, bundles: table(), near: { pairs: new Map() } }
        return []
      },
      code: {
        python: `
def first_split(pencils):
    known = {1: 0}

    def worth(n):
        if n not in known:
            near = set()                              # what the smaller bundles are worth
            for d in range(1, n // 2 + 1):
                if n % d == 0:
                    near.add(worth(d))                #@ rule
            missing = 0
            while missing in near:
                missing += 1
            known[n] = missing                        #@ keep
        return known[n]

    x = 0
    for n in pencils:
        x ^= worth(n)                                 #@ join
    if x:
        for i, n in enumerate(pencils):
            wish = worth(n) ^ x                       #@ wish
            for d in range(1, n // 2 + 1):
                if n % d == 0 and worth(d) == wish:
                    return [i, d]                     #@ move
    return []                                         #@ lost
`,
        js: `
function firstSplit(pencils) {
  const known = new Map([[1, 0]]);
  function worth(n) {
    if (known.has(n)) return known.get(n);
    const near = new Set();                           // what the smaller bundles are worth
    for (let d = 1; 2 * d <= n; d++) {
      if (n % d === 0) near.add(worth(d));            //@ rule
    }
    let missing = 0;
    while (near.has(missing)) missing++;
    known.set(n, missing);                            //@ keep
    return missing;
  }
  let x = 0;
  for (const n of pencils) x ^= worth(n);             //@ join
  for (let i = 0; x !== 0 && i < pencils.length; i++) {
    const n = pencils[i], wish = worth(n) ^ x;        //@ wish
    for (let d = 1; 2 * d <= n; d++) {
      if (n % d === 0 && worth(d) === wish) return [i, d];   //@ move
    }
  }
  return [];                                          //@ lost
}
`,
        java: `
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

class Solution {
  static Map<Integer, Integer> known;

  static int worth(int n) {
    Integer old = known.get(n);
    if (old != null) return old;
    Set<Integer> near = new HashSet<>();              // what the smaller bundles are worth
    for (int d = 1; 2 * d <= n; d++) {
      if (n % d == 0) near.add(worth(d));             //@ rule
    }
    int missing = 0;
    while (near.contains(missing)) missing++;
    known.put(n, missing);                            //@ keep
    return missing;
  }
  static int[] firstSplit(int[] pencils) {
    known = new HashMap<>();
    known.put(1, 0);
    int x = 0;
    for (int n : pencils) x ^= worth(n);              //@ join
    for (int i = 0; x != 0 && i < pencils.length; i++) {
      int n = pencils[i], wish = worth(n) ^ x;        //@ wish
      for (int d = 1; 2 * d <= n; d++) {
        if (n % d == 0 && worth(d) == wish) return new int[]{i, d};   //@ move
      }
    }
    return new int[0];                                //@ lost
  }
}
`,
        cpp: `
#include <set>
#include <unordered_map>
#include <vector>
using namespace std;

struct Table {
  unordered_map<int, int> known = {{1, 0}};

  int worth(int n) {
    auto old = known.find(n);
    if (old != known.end()) return old->second;
    set<int> near;                                    // what the smaller bundles are worth
    for (int d = 1; 2 * d <= n; d++) {
      if (n % d == 0) near.insert(worth(d));          //@ rule
    }
    int missing = 0;
    while (near.count(missing)) missing++;
    return known[n] = missing;                        //@ keep
  }
};

vector<int> firstSplit(vector<int>& pencils) {
  Table table;
  int x = 0;
  for (int n : pencils) x ^= table.worth(n);          //@ join
  for (int i = 0; x != 0 && i < (int)pencils.size(); i++) {
    int n = pencils[i], wish = table.worth(n) ^ x;    //@ wish
    for (int d = 1; 2 * d <= n; d++) {
      if (n % d == 0 && table.worth(d) == wish) return {i, d};   //@ move
    }
  }
  return {};                                          //@ lost
}
`,
      },
    },
    {
      id: 'count-the-primes',
      name: 'Count the primes with a list of smallest factors',
      time: 'O(V · log log V + n · log V)', space: 'O(V + n)', growth: false,
      cost: 'The list is written once. Each prime p up to the root of V writes to every p-th place, and all of them together write some 25 million times for ten million numbers. After that a bundle takes one step for each of its primes, 23 at most.',
      idea: [
        'The worth of a bundle is **the number of primes it is made of**, equal ones counted each time. A split takes one prime away or more, and it can leave any smaller number of them.',
        'To get at the primes quickly, write into a list for every number the smallest prime that divides it. Go through the primes from the largest down to 2. Then the smallest one writes last and stays. A 0 is left where the number is a prime itself.',
        'Dividing by this entry again and again gives all primes in growing order. In the bundle where you move, `wish` of them have to stay. The **smallest** ones, multiplied, are the smallest rest.',
      ],
      right: 'A rest of a bundle with w primes is a product of some of them, but not of all. So its number of primes can be 0, 1, 2 and so on up to w − 1, and never w. The smallest number that is missing is w. That holds for single pencils, and from there for all larger bundles. In base two some worth has a one in the largest digit of x, and `worth ^ x` is smaller there, so a winning move is always found.',
      use: 'Whenever many numbers have to be taken apart into primes. For a few numbers it is enough to try divisors up to their root.',
      views: { bundles: TABLE, small: { type: 'map', label: 'number → its smallest prime' } },
      *steps({ pencils }) {
        const all = pencils.map(primesOf), worth = [], chains = new Map(), table = (tone = {}, rows) => ({ rows: rows ?? pencils.map((n, i) => [n, worth.length > i ? all[i].join('·') || '–' : '', worth[i] ?? '']), top: ['pencils', 'primes', 'worth'], left: pencils.map((_, i) => String(i)), tone })
        for (const p of all) for (let k = 0; k < p.length; k++) chains.set(times(p.slice(k)), p[k])
        const top = Math.max(...pencils), pairs = new Map([...chains].sort((a, b) => a[0] - b[0])), view = (keys = []) => ({ pairs, tone: { now: keys } })
        yield { at: top > 3 ? 'sieve' : [], say: `Write down the smallest prime of every number up to ${top}.${pairs.size ? ' Shown are those that will be needed.' : ''}`, vars: {}, bundles: table(), small: view() }
        let x = 0
        for (const [i, p] of all.entries()) {
          worth.push(p.length)
          yield { at: p.length ? 'count' : [], say: p.length ? `Walk down from ${pencils[i]}: ${p.map((_, k) => times(p.slice(k))).concat(1).join(', ')}. That is ${p.length} ${p.length === 1 ? 'prime' : 'primes'}.` : 'A single pencil has no prime, so it is worth 0.', vars: {}, bundles: table({ now: [[i, 2]] }), small: view(p.map((_, k) => times(p.slice(k)))) }
          x ^= p.length
        }
        yield { at: 'join', say: `${worth.length > 1 ? `${worth.join(' XOR ')} is ${x}.` : `There is only one bundle, so the XOR is ${x}.`}${x ? ' So there is a move that wins.' : ''}`, vars: { x }, bundles: table(), small: view() }
        for (let i = 0; x && i < pencils.length; i++) {
          const wish = worth[i] ^ x
          if (wish > worth[i]) { yield { at: 'wish', say: `Bundle ${i} would need ${wish} primes, and it has only ${worth[i]}.`, vars: { x, wish }, bundles: table({ bad: [[i, 2]] }), small: view() }; continue }
          const keep = all[i].slice(0, wish), back = times(keep)
          yield { at: wish ? ['wish', 'back', 'move'] : ['wish', 'move'], say: `Bundle ${i} keeps ${wish} of its ${worth[i]} primes. ${wish ? `The smallest ones are ${keep.join(' and ')}, so ${back} ${back === 1 ? 'pencil goes' : 'pencils go'} back.` : 'So one pencil goes back.'} Return [${i}, ${back}].`, vars: { x, wish, back }, bundles: table({ good: [[i, 1]] }, pencils.map((n, k) => (k === i ? [back, keep.join('·') || '–', wish] : [n, all[k].join('·') || '–', worth[k]]))), small: view(keep.map((_, k) => times(all[i].slice(k)))) }
          return [i, back]
        }
        yield { at: 'lost', say: 'They cancel out already. You have lost, so the list stays empty.', vars: { x }, bundles: table(), small: view() }
        return []
      },
      code: {
        python: `
from array import array
from math import isqrt

def first_split(pencils):
    top = max(pencils)
    small = array('H', [0]) * (top + 1)               # smallest prime factor, 0 for a prime
    for p in range(isqrt(top), 1, -1):
        if all(p % d for d in range(2, isqrt(p) + 1)):
            often = len(range(p * p, top + 1, p))
            small[p * p::p] = array('H', [p]) * often   #@ sieve
    worth, x = [], 0
    for n in pencils:
        primes = 0
        while n > 1:
            n //= small[n] or n
            primes += 1                               #@ count
        worth.append(primes)
        x ^= primes                                   #@ join
    for i, w in enumerate(worth):
        wish = w ^ x                                  #@ wish
        if wish < w:
            n, back = pencils[i], 1
            for _ in range(wish):
                p = small[n] or n
                back *= p                             #@ back
                n //= p
            return [i, back]                          #@ move
    return []                                         #@ lost
`,
        js: `
function firstSplit(pencils) {
  let top = 1;
  for (const n of pencils) top = Math.max(top, n);
  const small = new Uint16Array(top + 1);             // smallest prime factor, 0 for a prime
  for (let p = Math.floor(Math.sqrt(top)); p > 1; p--) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) prime = false;
    for (let m = p * p; prime && m <= top; m += p) small[m] = p;   //@ sieve
  }
  const worth = pencils.map((n) => {
    let primes = 0;
    for (; n > 1; n /= small[n] || n) primes++;       //@ count
    return primes;
  });
  let x = 0;
  for (const w of worth) x ^= w;                      //@ join
  for (let i = 0; x !== 0 && i < worth.length; i++) {
    const wish = worth[i] ^ x;                        //@ wish
    if (wish > worth[i]) continue;
    let n = pencils[i], back = 1;
    for (let k = 0; k < wish; k++) {
      const p = small[n] || n;
      back *= p;                                      //@ back
      n /= p;
    }
    return [i, back];                                 //@ move
  }
  return [];                                          //@ lost
}
`,
        java: `
class Solution {
  static int[] firstSplit(int[] pencils) {
    int top = 1;
    for (int n : pencils) top = Math.max(top, n);
    int[] small = new int[top + 1];                   // smallest prime factor, 0 for a prime
    for (int p = (int) Math.sqrt(top); p > 1; p--) {
      boolean prime = true;
      for (int d = 2; d * d <= p; d++) if (p % d == 0) prime = false;
      for (int m = p * p; prime && m <= top; m += p) small[m] = p;   //@ sieve
    }
    int[] worth = new int[pencils.length];
    int x = 0;
    for (int i = 0; i < pencils.length; i++) {
      for (int n = pencils[i]; n > 1; n /= small[n] > 0 ? small[n] : n) {
        worth[i]++;                                   //@ count
      }
      x ^= worth[i];                                  //@ join
    }
    for (int i = 0; x != 0 && i < pencils.length; i++) {
      int wish = worth[i] ^ x, n = pencils[i], back = 1;   //@ wish
      if (wish > worth[i]) continue;
      for (int k = 0; k < wish; k++) {
        int p = small[n] > 0 ? small[n] : n;
        back *= p;                                    //@ back
        n /= p;
      }
      return new int[]{i, back};                      //@ move
    }
    return new int[0];                                //@ lost
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<int> firstSplit(vector<int>& pencils) {
  int top = *max_element(pencils.begin(), pencils.end()), x = 0;
  vector<unsigned short> small(top + 1);              // smallest prime factor, 0 for a prime
  for (int p = sqrt(top); p > 1; p--) {
    bool prime = true;
    for (int d = 2; d * d <= p; d++) if (p % d == 0) prime = false;
    for (int m = p * p; prime && m <= top; m += p) small[m] = p;   //@ sieve
  }
  vector<int> worth;
  for (int n : pencils) {
    int primes = 0;
    for (; n > 1; n /= small[n] ? small[n] : n) primes++;   //@ count
    worth.push_back(primes);
    x ^= primes;                                      //@ join
  }
  for (int i = 0; x != 0 && i < (int)worth.size(); i++) {
    int wish = worth[i] ^ x, n = pencils[i], back = 1;   //@ wish
    if (wish > worth[i]) continue;
    for (int k = 0; k < wish; k++) {
      int p = small[n] ? small[n] : n;
      back *= p;                                      //@ back
      n /= p;
    }
    return {i, back};                                 //@ move
  }
  return {};                                          //@ lost
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts different primes only', js: `
function firstSplit(pencils) {
  let top = 1;
  for (const n of pencils) top = Math.max(top, n);
  const small = new Uint16Array(top + 1);
  for (let p = Math.floor(Math.sqrt(top)); p > 1; p--) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) prime = false;
    for (let m = p * p; prime && m <= top; m += p) small[m] = p;
  }
  const worth = pencils.map((n) => {
    let primes = 0;
    for (let last = 0; n > 1;) {
      const p = small[n] || n;
      if (p !== last) primes++;
      last = p;
      n /= p;
    }
    return primes;
  });
  let x = 0;
  for (const w of worth) x ^= w;
  for (let i = 0; x !== 0 && i < worth.length; i++) {
    const wish = worth[i] ^ x;
    if (wish > worth[i]) continue;
    let n = pencils[i], back = 1;
    for (let k = 0; k < wish; k++) {
      const p = small[n] || n;
      back *= p;
      n /= p;
    }
    return [i, back];
  }
  return [];
}
` },
    { name: 'Plays with the numbers of pencils', js: `
function firstSplit(pencils) {
  let x = 0;
  for (const n of pencils) x ^= n - 1;
  for (let i = 0; x !== 0 && i < pencils.length; i++) {
    const wish = ((pencils[i] - 1) ^ x) + 1;
    if (wish < pencils[i] && pencils[i] % wish === 0) return [i, wish];
  }
  return [];
}
` },
    { name: 'Puts back the largest bundle that wins', js: `
function firstSplit(pencils) {
  let top = 1;
  for (const n of pencils) top = Math.max(top, n);
  const small = new Uint16Array(top + 1);
  for (let p = Math.floor(Math.sqrt(top)); p > 1; p--) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) prime = false;
    for (let m = p * p; prime && m <= top; m += p) small[m] = p;
  }
  const worth = pencils.map((n) => {
    let primes = 0;
    for (; n > 1; n /= small[n] || n) primes++;
    return primes;
  });
  let x = 0;
  for (const w of worth) x ^= w;
  for (let i = 0; x !== 0 && i < worth.length; i++) {
    const wish = worth[i] ^ x;
    if (wish > worth[i]) continue;
    let n = pencils[i], back = 1;
    for (let k = 0; k < worth[i]; k++) {
      const p = small[n] || n;
      if (k >= worth[i] - wish) back *= p;
      n /= p;
    }
    return [i, back];
  }
  return [];
}
` },
    { name: 'Forgets a prime that is left over', js: `
function firstSplit(pencils) {
  let top = 1;
  for (const n of pencils) top = Math.max(top, n);
  const small = new Uint16Array(top + 1);
  for (let p = Math.floor(Math.sqrt(top)); p > 1; p--) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) prime = false;
    for (let m = p * p; prime && m <= top; m += p) small[m] = p;
  }
  const worth = pencils.map((n) => {
    let primes = 0;
    for (; small[n] > 0; n /= small[n]) primes++;
    return primes;
  });
  let x = 0;
  for (const w of worth) x ^= w;
  for (let i = 0; x !== 0 && i < worth.length; i++) {
    const wish = worth[i] ^ x;
    if (wish > worth[i]) continue;
    let n = pencils[i], back = 1;
    for (let k = 0; k < wish; k++) {
      const p = small[n] || n;
      back *= p;
      n /= p;
    }
    return [i, back];
  }
  return [];
}
` },
    { name: 'Asks only whether all primes together are even', js: `
function firstSplit(pencils) {
  let top = 1;
  for (const n of pencils) top = Math.max(top, n);
  const small = new Uint16Array(top + 1);
  for (let p = Math.floor(Math.sqrt(top)); p > 1; p--) {
    let prime = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) prime = false;
    for (let m = p * p; prime && m <= top; m += p) small[m] = p;
  }
  const worth = pencils.map((n) => {
    let primes = 0;
    for (; n > 1; n /= small[n] || n) primes++;
    return primes;
  });
  let x = 0;
  for (const w of worth) x ^= w & 1;
  for (let i = 0; x !== 0 && i < worth.length; i++) {
    const wish = worth[i] ^ x;
    if (wish > worth[i]) continue;
    let n = pencils[i], back = 1;
    for (let k = 0; k < wish; k++) {
      const p = small[n] || n;
      back *= p;
      n /= p;
    }
    return [i, back];
  }
  return [];
}
` },
  ],
  mistakes: [
    { title: 'Counting equal primes once', text: 'A bundle of 8 can go down to 4, to 2 and to 1, so it is good for three turns. What counts is how many primes it is made of, not how many different ones.', wrong: 'Counts different primes only', shows: { pencils: [9, 14] } },
    { title: 'Joining the numbers themselves', text: 'With plain piles you may leave any smaller number. Here only divisors can be left, so 57 pencils are worth less than 8. The XOR belongs to the worths.', wrong: 'Plays with the numbers of pencils', shows: { pencils: [25, 12] } },
    { title: 'Losing the last prime', text: 'If the walk ends as soon as no smaller prime is in the list, the prime number that is left does not get counted. For a prime the list says 0, and then the number itself is the factor.', wrong: 'Forgets a prime that is left over', shows: { pencils: [17, 4] } },
    { title: 'Only asking for an even number', text: 'Every split could take away just one prime, and then only odd or even would matter. But a split may take away several at once, as from a pile.', wrong: 'Asks only whether all primes together are even', shows: { pencils: [3, 40] } },
  ],
  questions: [
    { q: 'Why does the order of the primes matter when the list is written?', a: 'A number is written to by each of its primes up to the root, and the last one stays. If you go from large to small, that is the smallest. If you want to go upwards, write only where a 0 still stands.' },
    { q: 'Why is it enough to go up to the root of V?', a: 'A number that is no prime has a prime factor up to its root. So all those numbers get an entry, and where a 0 is left the number is a prime.' },
    { q: 'What would change if the number of equal parts had to be a prime number?', a: 'Then each turn takes away exactly one prime. Nobody has a choice that matters, and you win if the number of all primes is odd.' },
    { q: 'Could I do without the large list?', a: 'Yes, by trying the primes up to 3,162 for each bundle, 446 of them. For a hundred thousand bundles that is up to 45 million divisions, which is fine in Java or C++ and slow in Python.' },
    { q: 'What if whoever finds only ones wins?', a: 'Then play the same way as long as some bundle has two primes or more. Only the move that leaves nothing but single pencils and prime numbers is different: leave an odd number of prime numbers.' },
  ],
  related: ['subtract-a-divisor', 'split-a-number-into-primes', 'piles-of-stones', 'many-tokens-on-a-network'],
}
