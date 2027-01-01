const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
const split = (x) => { const parts = []; for (let p = 2; p * p <= x; p++) while (x % p === 0) { parts.push(p); x /= p } if (x > 1) parts.push(x); return parts }
const primesOf = (x) => [...new Set(split(x))]
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const top = (up, x) => { while (up[x] !== x) x = up[x]; return x }
const groups = (up) => range(0, up.length).filter((x) => up[x] === x).map((x) => range(0, up.length).filter((y) => top(up, y) === x)).sort((a, b) => b.length - a.length)
const FIRST = [9, 35, 26, 12, 49, 13, 1], PLACES = [[0, 0], [3, 0], [2, 1.2], [1, 0.4], [4, 0.6], [0.4, 1.3], [3.4, 1.4]]
const spots = (cards) => (String(cards) === String(FIRST) ? { pos: PLACES } : {})
// The cards in the upper row, all primes that divide one of them in the lower row
function board(cards) {
  const primes = inOrder(new Set(cards.flatMap(primesOf))), wide = Math.max(cards.length, primes.length, 2) - 1, row = (k, y) => range(0, k).map((i) => [k > 1 ? (i * wide) / (k - 1) : wide / 2, y])
  return { primes, nodes: [...cards, ...primes], pos: [...row(cards.length, 0), ...row(primes.length, 1.5)] }
}
// k different numbers from a to b
const different = (r, k, a, b) => { const seen = new Set(); while (seen.size < k) seen.add(r.int(a, b)); return [...seen] }
const primesBelow = (limit, k) => { const found = []; for (let x = limit; found.length < k && x > 1; x--) { let prime = true; for (let p = 2; p * p <= x; p++) if (x % p === 0) { prime = false; break } if (prime) found.push(x) } return found }

const HEAD = `
  const parent = cards.map((_, i) => i);
  const head = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const sizes = () => { const size = new Map(); cards.forEach((_, i) => size.set(head(i), (size.get(head(i)) ?? 0) + 1)); return [...size.values()].sort((a, b) => b - a); };
`
// The best way with one line changed, for the wrong answers
const changed = ({ each = '', rest = 'if (rest > 1) join(i, rest);' }) => `
function groupSizes(cards) {
  ${HEAD}
  const first = new Map(), join = (i, p) => { if (first.has(p)) parent[head(i)] = head(first.get(p)); else first.set(p, i); };
  cards.forEach((card, i) => {
    let rest = card;
    for (let p = 2; p * p <= rest; p++) {
      if (rest % p > 0) continue;
      join(i, p);
      ${each}
      while (rest % p === 0) rest /= p;
    }
    ${rest}
  });
  return sizes();
}
`

export default {
  rank: 15012,
  title: 'Groups of numbers that share a factor',
  known: ['union-find', 'sieve of Eratosthenes'],
  also: ['largest component by common factor', 'connected components by gcd', 'numbers linked by a common divisor'],
  level: 'hard',
  sections: ['numbers'],
  parts: { 'graph-search': 'union-find', numbers: 'prime-factors' },
  tags: ['union-find', 'primes', 'hash map', 'graph'],
  topics: ['dsu', 'sieve', 'graphs'],
  about: 'Number cards fit together if something larger than 1 divides both. Into which heaps do thousands of cards fall, and how large are they?',

  task: [
    'In a card game each card shows a whole number. Two cards **fit** if some number larger than 1 divides both of them. So 12 and 9 fit because of 3, but 9 and 26 do not.',
    'Cards that fit go onto the same heap. Two cards that do not fit can still get onto one heap through others: 9 and 26 both fit 12. Everything that is connected in this way forms one heap.',
    'The list `cards` holds the numbers, all of them different. Return the number of cards in each heap, the largest heap first. A card that fits no other one is a heap by itself, and that is always so for the 1.',
  ],
  call: {
    name: 'groupSizes',
    takes: { cards: { type: 'int[]', label: 'Numbers on the cards', min: 1, max: 1000000, least: 1, upTo: 50000, most: 7 } },
    gives: 'int[]',
    valid: ({ cards }) => (new Set(cards).size < cards.length ? 'Each number may be there only once.' : undefined),
  },
  examples: [
    { in: { cards: FIRST }, out: [4, 2, 1], why: '12 fits 9 and 26, and 26 fits 13 as well. These four are one heap. 35 and 49 share the 7, and 1 stays alone.' },
    { in: { cards: [7, 10, 9] }, out: [1, 1, 1], why: 'No two of these numbers have a factor above 1 in common.' },
    { in: { cards: [15, 77, 33, 10] }, out: [4], why: 'A chain: 77 and 33 share 11, 33 and 15 share 3, 15 and 10 share 5.' },
  ],
  limits: [
    { is: '1 to 50,000 cards', so: 'There are over a billion pairs. Each would need a common divisor of its own.' },
    { is: 'Different numbers from 1 to 1,000,000', met: ({ cards }) => cards.includes(1) && cards.includes(1000000), so: 'Every number has a prime factor up to 1,000, or it is a prime itself. At most one of its prime factors is larger.' },
  ],
  hints: [
    'For 50,000 even numbers you would find a billion fitting pairs, and they all say the same. What do these cards have in common?',
    'If two cards share any factor, then they share a **prime** factor. So look at the primes instead of the pairs. How many different ones can a number up to 1,000,000 have?',
    'Note for each prime the first card on which it occurs. What do you do with every later card that has the same prime, and what if a card has several primes?',
  ],
  asks: {
    views: { cards: { type: 'graph', label: 'a line: these two cards fit' } },
    *steps({ cards }) {
      const draw = (say, edges, tone = {}, lit = {}) => ({ say, cards: { nodes: cards, ...spots(cards), edges, tone, paths: lit } })
      const all = [[0, 3, 3], [2, 3, 2], [2, 5, 13], [1, 4, 7]]
      yield draw('Seven cards. Two of them fit if a number larger than 1 divides both.', [])
      yield draw('12 and 9 fit: 3 divides both. So they go onto one heap.', all.slice(0, 1), { now: [0, 3] }, { now: [[0, 3]] })
      yield draw('12 and 26 fit because of 2. So 9 and 26 get onto one heap too, although they do not fit.', all.slice(0, 2), { now: [2, 3], bad: [0] }, { now: [[2, 3]] })
      yield draw('13 divides 13 and 26. And 35 and 49 share the 7: that is a second heap.', all, { now: [2, 5], pair: [1, 4] }, { now: [[2, 5]], pair: [[1, 4]] })
      yield draw('1 fits nothing, as only 1 divides it. The heaps have 4, 2 and 1 cards, largest first.', all, { good: [0, 2, 3, 5], pair: [1, 4], bad: [6] })
    },
  },
  hidden: [
    { name: 'Only the 1', in: { cards: [1] }, breaks: 'Going by primes alone. The 1 has none, but it is a heap with one card.' },
    { name: 'The 1 among others', in: { cards: [1, 6, 4] }, breaks: 'Believing that 1 fits everything because it divides everything. A factor larger than 1 is needed.', catches: ['Asks whether one number divides the other'] },
    { name: 'Neither divides the other', in: { cards: [6, 10] }, breaks: 'Testing only whether one number divides the other. Neither does, but 2 divides both.', catches: ['Asks whether one number divides the other', 'Counts the primes as cards'] },
    { name: 'Only a large prime in common', in: { cards: [666662, 999993] }, breaks: 'Dividing by small primes and forgetting what is left. These are 2 and 3 times the prime 333,331.', catches: ['Forgets what is left after dividing'] },
    { name: 'The larger factor counts as well', in: { cards: [21, 14, 9] }, breaks: 'Going by the smallest prime factor. 14 has the 2 as its smallest one, but it fits 21 because of the 7.', catches: ['Sorts by the smallest prime factor'] },
    { name: 'The last card joins two heaps', in: { cards: [4, 25, 10] }, breaks: 'Putting 10 onto the first heap that fits and leaving it at that. It fits both, so there is only one heap.', catches: ['Takes the first heap that fits'] },
    { name: 'One card for three heaps', in: { cards: [8, 27, 125, 30, 77] }, breaks: 'Joining only once for each card. 30 has three primes and brings three heaps together.', catches: ['Takes the first heap that fits'] },
    { name: 'Powers of two', in: { cards: [1024, 2, 64, 512, 3] }, breaks: 'Counting a prime for each time it occurs. There are 4 cards with a 2 and 1 without, whatever the power.', catches: ['Counts the primes as cards'] },
    { name: 'More than nine cards in a heap', in: { cards: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 23, 29, 31] }, breaks: 'Sorting the sizes as texts, where 11 comes after 1. There is one heap with 11 cards and three with a single one.' },
    { name: 'The smallest and the largest number', in: { cards: [1000000, 1, 999983, 5] }, breaks: 'A table with 1,000,000 places instead of 1,000,001. The largest number falls out, and it is the one that fits the 5.', catches: ['Forgets what is left after dividing'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Looking at all pairs. That is over a billion common divisors.', catches: ['every-pair', 'Forgets what is left after dividing'] },
    { name: 'Largest size, only even numbers', size: 50000, make: (r, n) => ({ cards: r.shuffle(range(1, n + 1).map((x) => 1000000 - 2 * (x - 1) * Math.max(1, Math.floor(500000 / n) - 1))) }), want: ({ cards }) => [cards.length], breaks: 'Noting every fitting pair. All of them fit here, and the list would have over a billion entries.', catches: ['every-pair'] },
    { name: 'Largest size, only large primes', size: 50000, make: 'worst', want: ({ cards }) => cards.map(() => 1), breaks: 'Dividing by every number up to the root. For primes none divides, so each of 50,000 cards takes the whole way. No two of them fit.', catches: ['every-pair'] },
    { name: 'Largest size, 1 to 50,000', size: 50000, make: (r, n) => ({ cards: range(1, n + 1) }), want: ({ cards }) => { const alone = primesBelow(cards.length, cards.length).filter((p) => 2 * p > cards.length).length; return [cards.length - 1 - alone, ...Array(alone + 1).fill(1)] }, breaks: 'Sorting into heaps by the smallest prime. Here 1 and all primes above the half stay alone, and the rest is one heap.', catches: ['every-pair', 'Sorts by the smallest prime factor'] },
    { name: 'Two large primes in each card', size: 2000, make: (r, n) => { const primes = primesBelow(1000, 70), all = []; for (const p of primes) for (const q of primes) if (p < q) all.push(p * q); return { cards: r.shuffle(all).slice(0, n).concat(1) } }, breaks: 'Forgetting the second prime. All cards are products of two primes above 500, and only one of the two is up to the root.', catches: ['Forgets what is left after dividing', 'Sorts by the smallest prime factor'] },
  ],
  random: (r, n) => (n ? { cards: different(r, n, 1, 1000000) } : { cards: different(r, r.int(1, 7), 1, r.pick([12, 30, 50])) }),
  worst: (n) => ({ cards: primesBelow(1000000, n) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Test every pair of cards',
      time: 'O(n² · log V)', space: 'O(n)',
      growth: false,
      cost: 'There are n² / 2 pairs, and the common divisor of two numbers up to V takes up to log V divisions. For 50,000 cards that is over a billion pairs with several divisions each.',
      idea: [
        'Two cards fit if their **greatest common divisor** is above 1. Work it out for every pair.',
        'When two cards fit, join their heaps. For this each card points to another one of its heap, and whoever points to itself is the head. To join two heaps, let one head point to the other.',
        'In the end count for each head how many cards lead to it, and sort these numbers.',
      ],
      right: 'If any number above 1 divides both, the greatest one is above 1 too, so no fitting pair is missed. Two cards get the same head exactly if a chain of fitting pairs leads from one to the other, and that is how the heaps are defined.',
      use: 'Up to a few thousand cards, and to check a faster way.',
      views: { cards: { type: 'graph', label: 'a line: they fit, by this number' } },
      *steps({ cards }) {
        const up = range(0, cards.length), edges = []
        const draw = (at, say, tone = {}, lit = {}) => ({ at, say, vars: {}, cards: { nodes: cards, ...spots(cards), edges: [...edges], tone, paths: lit } })
        yield draw('begin', `${cards.length > 1 ? `${cards.length} cards, and each` : 'There is one card, and it'} is a heap of its own at first.`)
        for (let i = 0; i < cards.length - 1; i++) {
          const fits = range(i + 1, cards.length).filter((j) => gcd(cards[i], cards[j]) > 1)
          for (const j of fits) { edges.push([i, j, gcd(cards[i], cards[j])]); up[top(up, i)] = top(up, j) }
          yield draw(['look', ...(fits.length ? ['join'] : [])], fits.length ? `${cards[i]} against all later cards: it fits ${list(fits.map((j) => `${cards[j]} because of ${gcd(cards[i], cards[j])}`))}. Join the heaps.` : `${cards[i]} against ${i < cards.length - 2 ? 'all later cards' : `the last card, ${cards[i + 1]}`}: ${cards[i] === 1 ? '1 never fits' : 'there is no common factor'}.`, { now: [i], pair: fits }, { now: fits.map((j) => [i, j]) })
        }
        const sizes = groups(up).map((g) => g.length)
        yield draw('count', `Count the cards under each head: ${list(sizes)}.`, { good: groups(up)[0], kept: groups(up).slice(1).flat() })
        return sizes
      },
      code: {
        python: `
from collections import Counter
from math import gcd

def group_sizes(cards):
    parent = list(range(len(cards)))             #@ begin

    def head(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(len(cards)):
        for j in range(i + 1, len(cards)):
            if gcd(cards[i], cards[j]) > 1:      #@ look
                parent[head(i)] = head(j)        #@ join
    sizes = Counter(head(i) for i in range(len(cards)))
    return sorted(sizes.values(), reverse=True)  #@ count
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function groupSizes(cards) {
  const parent = cards.map((_, i) => i);         //@ begin

  function head(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const shared = gcd(cards[i], cards[j]);    //@ look
      if (shared > 1) parent[head(i)] = head(j); //@ join
    }
  }
  const sizes = new Map();
  for (let i = 0; i < cards.length; i++) sizes.set(head(i), (sizes.get(head(i)) ?? 0) + 1);
  return [...sizes.values()].sort((a, b) => b - a);    //@ count
}
`,
        java: `
import java.util.*;

class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static int head(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int[] groupSizes(int[] cards) {
    int n = cards.length;
    int[] parent = new int[n], size = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;   //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        int shared = gcd(cards[i], cards[j]);    //@ look
        if (shared > 1) parent[head(parent, i)] = head(parent, j);    //@ join
      }
    }
    for (int i = 0; i < n; i++) size[head(parent, i)]++;
    Integer[] sizes = Arrays.stream(size).boxed().filter(s -> s > 0)
        .toArray(Integer[]::new);
    Arrays.sort(sizes, Comparator.reverseOrder());    //@ count
    return Arrays.stream(sizes).mapToInt(s -> s).toArray();    //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int head(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

vector<int> groupSizes(const vector<int>& cards) {
  const int n = cards.size();
  vector<int> parent(n), count(n, 0), sizes;
  iota(parent.begin(), parent.end(), 0);         //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      const int shared = gcd(cards[i], cards[j]);    //@ look
      if (shared > 1) parent[head(parent, i)] = head(parent, j);    //@ join
    }
  }
  for (int i = 0; i < n; i++) count[head(parent, i)]++;
  for (int c : count) if (c > 0) sizes.push_back(c);
  sort(sizes.rbegin(), sizes.rend());            //@ count
  return sizes;
}
`,
      },
    },
    {
      id: 'primes-of-each-card',
      name: 'Split each card and join by its primes',
      time: 'O(n · √V / log V)', space: 'O(n + √V)',
      growth: false,
      cost: 'There are 168 primes up to 1,000, the root of V = 1,000,000. A card is divided by each of them at most, so 50,000 cards take 8.4 million divisions at worst.',
      idea: [
        'If a number above 1 divides both cards, then so does each of its prime factors. So two cards fit exactly if they have a **prime** in common.',
        'Split each card into its primes and keep a note for every prime: the first card on which it was found. If a prime has a note already, join the heap of this card with the heap of the noted one.',
        'Divide by the small primes as long as their square is not above what is left. If more than 1 is left then, it is a prime as well, and a large one may be the only thing two cards have in common.',
      ],
      right: 'All cards with the prime p are joined with the first of them, so they end up on one heap. That is right, as p divides them all. And nothing else is joined. So two cards share a heap exactly if a chain of common primes leads from one to the other. The billion fitting pairs are not needed: for k cards with the same prime, k − 1 joins do the work.',
      use: 'When the cards are few or their numbers are so large that no table of all numbers fits into memory.',
      views: { board: { type: 'graph', label: 'above the cards, below their primes' } },
      *steps({ cards }) {
        const { primes, nodes, pos } = board(cards), n = cards.length, up = range(0, n), first = new Map(), edges = []
        const draw = (at, say, tone = {}, lit = {}) => ({ at, say, vars: {}, board: { nodes, pos, edges: [...edges], tone, paths: lit } }), place = (p) => n + primes.indexOf(p)
        yield draw('small', 'Get the primes up to 1,000 ready. Then go through the cards from left to right.')
        for (let i = 0; i < n; i++) {
          let rest = cards[i]
          const at = new Set(), fresh = [], old = [], mine = primesOf(cards[i])
          const join = (p) => { edges.push([i, place(p)]); if (first.has(p)) { old.push(p); up[top(up, i)] = top(up, first.get(p)); at.add('join') } else { first.set(p, i); fresh.push(p); at.add('note') } }
          for (let p = 2; p * p <= rest; p++) if (rest % p === 0) { at.add('factor'); join(p); while (rest % p === 0) rest /= p }
          if (rest > 1) { at.add('rest'); join(rest) }
          const parts = split(cards[i]), begin = parts.length > 1 ? `${cards[i]} = ${parts.join(' · ')}.` : `${cards[i]} is a prime itself.`
          const say = !mine.length ? '1 has no prime at all, so it stays alone.' : `${begin} ${old.length ? `${list(old.map((p) => `${p} is noted for ${cards[first.get(p)]}`))}: join the heaps.${fresh.length ? ` ${list(fresh)} ${fresh.length > 1 ? 'are' : 'is'} new.` : ''}` : `${fresh.length > 1 ? `${list(fresh)} are` : parts.length > 1 ? `${fresh[0]} is` : 'It is'} new, so note ${cards[i]} for ${fresh.length > 1 ? 'them' : 'it'}.`}`
          yield draw([...(at.size ? at : ['card'])], say, { now: [i], pair: old.map(place), kept: fresh.map(place) }, { now: mine.map((p) => [i, place(p)]), pair: old.map((p) => [first.get(p), place(p)]) })
        }
        const all = groups(up), sizes = all.map((g) => g.length)
        yield draw('count', `Count the cards of each heap, not the primes: ${list(sizes)}.`, { good: all[0], kept: all.slice(1).flat() })
        return sizes
      },
      code: {
        python: `
from collections import Counter

def group_sizes(cards):
    small = [p for p in range(2, 1001)
             if all(p % q for q in range(2, int(p ** 0.5) + 1))]    #@ small
    parent, first = list(range(len(cards))), {}

    def head(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def join(i, p):
        if p in first:
            parent[head(i)] = head(first[p])     #@ join
        else:
            first[p] = i                         #@ note

    for i, rest in enumerate(cards):             #@ card
        for p in small:
            if p * p > rest:
                break
            if rest % p == 0:
                join(i, p)                       #@ factor
                while rest % p == 0:
                    rest //= p
        if rest > 1:
            join(i, rest)                        #@ rest
    sizes = Counter(head(i) for i in range(len(cards)))
    return sorted(sizes.values(), reverse=True)  #@ count
`,
        js: `
function groupSizes(cards) {
  const small = [];
  for (let p = 2; p <= 1000; p++) if (small.every((q) => p % q > 0)) small.push(p);    //@ small
  const parent = cards.map((_, i) => i), first = new Map();

  function head(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  function join(i, p) {
    if (first.has(p)) parent[head(i)] = head(first.get(p));    //@ join
    else first.set(p, i);                        //@ note
  }

  for (let i = 0; i < cards.length; i++) {
    let rest = cards[i];                         //@ card
    for (const p of small) {
      if (p * p > rest) break;
      if (rest % p > 0) continue;
      join(i, p);                                //@ factor
      while (rest % p === 0) rest /= p;
    }
    if (rest > 1) join(i, rest);                 //@ rest
  }
  const sizes = new Map();
  for (let i = 0; i < cards.length; i++) sizes.set(head(i), (sizes.get(head(i)) ?? 0) + 1);
  return [...sizes.values()].sort((a, b) => b - a);    //@ count
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;
  static Map<Integer, Integer> first;

  static int head(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static void join(int i, int p) {
    if (first.containsKey(p)) parent[head(i)] = head(first.get(p));    //@ join
    else first.put(p, i);                        //@ note
  }

  static int[] groupSizes(int[] cards) {
    int n = cards.length;
    List<Integer> small = new ArrayList<>();
    for (int p = 2; p <= 1000; p++) {
      boolean prime = true;
      for (int q : small) prime &= p % q > 0;
      if (prime) small.add(p);                   //@ small
    }
    int[] size = new int[n];
    parent = new int[n];
    first = new HashMap<>();
    for (int i = 0; i < n; i++) parent[i] = i;

    for (int i = 0; i < n; i++) {
      int rest = cards[i];                       //@ card
      for (int p : small) {
        if (p * p > rest) break;
        if (rest % p > 0) continue;
        join(i, p);                              //@ factor
        while (rest % p == 0) rest /= p;
      }
      if (rest > 1) join(i, rest);               //@ rest
    }
    for (int i = 0; i < n; i++) size[head(i)]++;
    Integer[] sizes = Arrays.stream(size).boxed().filter(s -> s > 0)
        .toArray(Integer[]::new);
    Arrays.sort(sizes, Comparator.reverseOrder());    //@ count
    return Arrays.stream(sizes).mapToInt(s -> s).toArray();    //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <unordered_map>
#include <vector>
using namespace std;

struct Heaps {
  vector<int> parent;
  unordered_map<int, int> first;
  Heaps(int n) : parent(n) { iota(parent.begin(), parent.end(), 0); }

  int head(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  void join(int i, int p) {
    if (first.count(p)) parent[head(i)] = head(first[p]);    //@ join
    else first[p] = i;                           //@ note
  }
};

vector<int> groupSizes(const vector<int>& cards) {
  const int n = cards.size();
  vector<int> small, count(n, 0), sizes;
  for (int p = 2; p <= 1000; p++) {
    bool prime = all_of(small.begin(), small.end(), [&](int q) { return p % q > 0; });
    if (prime) small.push_back(p);               //@ small
  }

  Heaps heaps(n);
  for (int i = 0; i < n; i++) {
    int rest = cards[i];                         //@ card
    for (int p : small) {
      if (p * p > rest) break;
      if (rest % p > 0) continue;
      heaps.join(i, p);                          //@ factor
      while (rest % p == 0) rest /= p;
    }
    if (rest > 1) heaps.join(i, rest);           //@ rest
  }
  for (int i = 0; i < n; i++) count[heaps.head(i)]++;
  for (int c : count) if (c > 0) sizes.push_back(c);
  sort(sizes.rbegin(), sizes.rend());            //@ count
  return sizes;
}
`,
      },
    },
    {
      id: 'walk-the-multiples',
      name: 'Walk along the multiples of each prime',
      time: 'O(V · log log V)', space: 'O(V)',
      growth: false,
      cost: 'V is the largest card. The walks over the multiples of all primes up to 1,000,000 have 2.9 million steps together, no matter how many cards there are.',
      idea: [
        'Turn the question round. Do not ask which primes divide a card, but which **cards lie on the walk** p, 2p, 3p and so on.',
        'Lay the cards into a table, each at the place of its number. Then take one prime after the other and walk in steps of p. All cards that you meet have p in common, so join them with the first one on this walk.',
        'You find the primes along the way. Every place that is stepped on gets a cross. A number that has no cross when its turn comes is not a multiple of anything smaller, so it is a prime.',
      ],
      right: 'The walk of the prime p meets exactly the cards that p divides, and it joins all of them. Every pair that fits has a common prime, so it is joined on the walk of this prime. No division is needed, and the large primes need no special care, because their walks are only very short.',
      use: 'When there are many cards and the largest number is a few million at most.',
      views: { board: { type: 'graph', label: 'above the cards, below the primes that walk' } },
      *steps({ cards }) {
        const { primes, nodes, pos } = board(cards), n = cards.length, up = range(0, n), edges = [], last = Math.max(...cards)
        const draw = (at, say, tone = {}, lit = {}) => ({ at, say, vars: {}, board: { nodes, pos, edges: [...edges], tone, paths: lit } })
        yield draw('place', `Lay each card at its place in a table from 0 to ${last}. The walks begin with the prime 2.`)
        for (const [k, p] of primes.entries()) {
          const met = range(0, n).filter((i) => cards[i] % p === 0).sort((a, b) => cards[a] - cards[b]), skipped = range(k ? primes[k - 1] + 1 : 2, p).filter((x) => primesOf(x).length === 1 && split(x).length === 1)
          met.forEach((i) => { edges.push([i, n + k]); up[top(up, i)] = top(up, met[0]) })
          const walk = range(1, 4).map((x) => x * p).filter((x) => x <= last), names = list(met.map((i) => cards[i]))
          yield draw(['walk', 'meet', ...(met.length > 1 ? ['join'] : [])], `${skipped.length === 1 ? `No card on the walk of ${skipped[0]}. ` : skipped.length ? `No card on the walks from ${skipped[0]} to ${skipped.at(-1)}. ` : ''}${walk.length * p < last - p + 1 ? `${walk.join(', ')} …` : list(walk)}: the walk of ${p} meets ${met.length > 1 ? `${names}. They share a heap.` : `only ${names}.`}`, { now: [n + k], pair: met }, { now: met.map((i) => [i, n + k]) })
        }
        const all = groups(up), sizes = all.map((g) => g.length)
        yield draw('count', `All walks are done. ${sizes.length > 1 ? `The heaps, by size: ${list(sizes)}` : `There is one heap, with ${sizes[0] === 1 ? '1 card' : `${sizes[0]} cards`}`}.`, { good: all[0], kept: all.slice(1).flat() })
        return sizes
      },
      code: {
        python: `
from collections import Counter

def group_sizes(cards):
    last = max(cards)
    at, crossed = [-1] * (last + 1), bytearray(last + 1)
    for i, card in enumerate(cards):
        at[card] = i                             #@ place
    parent = list(range(len(cards)))

    def head(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for p in range(2, last + 1):
        if crossed[p]:
            continue
        first = -1
        for m in range(p, last + 1, p):
            crossed[m] = 1                       #@ walk
            if at[m] < 0:
                continue
            if first < 0:
                first = at[m]                    #@ meet
            else:
                parent[head(at[m])] = head(first)    #@ join
    sizes = Counter(head(i) for i in range(len(cards)))
    return sorted(sizes.values(), reverse=True)  #@ count
`,
        js: `
function groupSizes(cards) {
  const last = cards.reduce((a, b) => Math.max(a, b));
  const at = new Int32Array(last + 1).fill(-1), crossed = new Uint8Array(last + 1);
  cards.forEach((card, i) => { at[card] = i; }); //@ place
  const parent = cards.map((_, i) => i);

  function head(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  for (let p = 2; p <= last; p++) {
    if (crossed[p]) continue;
    let first = -1;
    for (let m = p; m <= last; m += p) {
      crossed[m] = 1;                            //@ walk
      if (at[m] < 0) continue;
      if (first < 0) first = at[m];              //@ meet
      else parent[head(at[m])] = head(first);    //@ join
    }
  }
  const sizes = new Map();
  for (let i = 0; i < cards.length; i++) sizes.set(head(i), (sizes.get(head(i)) ?? 0) + 1);
  return [...sizes.values()].sort((a, b) => b - a);    //@ count
}
`,
        java: `
import java.util.*;

class Solution {
  static int head(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int[] groupSizes(int[] cards) {
    int n = cards.length, last = Arrays.stream(cards).max().getAsInt();
    int[] at = new int[last + 1], parent = new int[n], size = new int[n];
    boolean[] crossed = new boolean[last + 1];
    Arrays.fill(at, -1);
    for (int i = 0; i < n; i++) {
      at[cards[i]] = i;                          //@ place
      parent[i] = i;
    }

    for (int p = 2; p <= last; p++) {
      if (crossed[p]) continue;
      int first = -1;
      for (int m = p; m <= last; m += p) {
        crossed[m] = true;                       //@ walk
        if (at[m] < 0) continue;
        if (first < 0) first = at[m];            //@ meet
        else parent[head(parent, at[m])] = head(parent, first);    //@ join
      }
    }
    for (int i = 0; i < n; i++) size[head(parent, i)]++;
    Integer[] sizes = Arrays.stream(size).boxed().filter(s -> s > 0)
        .toArray(Integer[]::new);
    Arrays.sort(sizes, Comparator.reverseOrder());    //@ count
    return Arrays.stream(sizes).mapToInt(s -> s).toArray();    //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int head(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

vector<int> groupSizes(const vector<int>& cards) {
  const int n = cards.size(), last = *max_element(cards.begin(), cards.end());
  vector<int> at(last + 1, -1), parent(n), count(n, 0), sizes;
  vector<bool> crossed(last + 1, false);
  for (int i = 0; i < n; i++) at[cards[i]] = i;  //@ place
  iota(parent.begin(), parent.end(), 0);

  for (int p = 2; p <= last; p++) {
    if (crossed[p]) continue;
    int first = -1;
    for (int m = p; m <= last; m += p) {
      crossed[m] = true;                         //@ walk
      if (at[m] < 0) continue;
      if (first < 0) first = at[m];              //@ meet
      else parent[head(parent, at[m])] = head(parent, first);    //@ join
    }
  }
  for (int i = 0; i < n; i++) count[head(parent, i)]++;
  for (int c : count) if (c > 0) sizes.push_back(c);
  sort(sizes.rbegin(), sizes.rend());            //@ count
  return sizes;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first heap that fits',
      js: `
function groupSizes(cards) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; }, heaps = [];
  for (const card of cards) {
    const heap = heaps.find((h) => h.some((other) => gcd(card, other) > 1));
    if (heap) heap.push(card); else heaps.push([card]);
  }
  return heaps.map((h) => h.length).sort((a, b) => b - a);
}
`,
    },
    { name: 'Forgets what is left after dividing', js: changed({ rest: '' }) },
    { name: 'Sorts by the smallest prime factor', js: changed({ each: 'rest = 1; break;' }) },
    {
      name: 'Counts the primes as cards',
      js: `
function groupSizes(cards) {
  const parent = new Map(cards.map((_, i) => ['card' + i, 'card' + i]));
  const head = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  cards.forEach((card, i) => {
    let rest = card;
    const join = (p) => { if (!parent.has(p)) parent.set(p, 'card' + i); else parent.set(head('card' + i), head(p)); };
    for (let p = 2; p * p <= rest; p++) if (rest % p === 0) { join(p); while (rest % p === 0) rest /= p; }
    if (rest > 1) join(rest);
  });
  const size = new Map();
  for (const x of parent.keys()) size.set(head(x), (size.get(head(x)) ?? 0) + 1);
  return [...size.values()].sort((a, b) => b - a);
}
`,
    },
    {
      name: 'Asks whether one number divides the other',
      js: `
function groupSizes(cards) {
  ${HEAD}
  for (let i = 0; i < cards.length; i++) for (let j = 0; j < cards.length; j++) if (cards[j] % cards[i] === 0) parent[head(i)] = head(j);
  return sizes();
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the last prime', text: 'After dividing by the small primes something may be left. That is one more prime, often a large one, and it can be all that two cards have in common.', wrong: 'Forgets what is left after dividing', shows: { cards: [26, 39] } },
    { title: 'A card that belongs to two heaps', text: 'A new card can fit several heaps. Then these become a single heap. Whoever puts it onto the first one leaves too many heaps behind.', wrong: 'Takes the first heap that fits', shows: { cards: [4, 9, 6] } },
    { title: 'Only the smallest prime', text: '14 and 21 have 2 and 3 as their smallest primes and still share the 7. Every prime of a card has to join.', wrong: 'Sorts by the smallest prime factor', shows: { cards: [14, 21] } },
    { title: 'Primes that are counted', text: 'If the primes are members of the heaps, they take part in the joining but not in the counting. Count only the cards at the end.', wrong: 'Counts the primes as cards', shows: { cards: [6, 35] } },
  ],
  questions: [
    { q: 'How many different primes can a card have?', a: 'Seven at most. 2 · 3 · 5 · 7 · 11 · 13 · 17 is 510,510, and with the next prime it would be far above 1,000,000. So each card takes part in seven joins at most.' },
    { q: 'Why is one of the primes at most above 1,000?', a: 'Two primes above 1,000 would give a product above 1,000,000. So after dividing by all primes up to 1,000 only 1 or a single prime is left.' },
    { q: 'What if the same number may be on two cards?', a: 'Two equal cards fit, except for two cards with a 1. Splitting into primes works without a change. For the walk, keep the number of cards at each place instead of one card.' },
    { q: 'Which way is better for numbers up to a billion?', a: 'Splitting the cards. A table with a billion places is too large, but the primes up to the root, 31,623, are only about 3,400. For 50,000 cards these are 170 million divisions, which the compiled languages do in about a second.' },
    { q: 'Does it matter which head points to which?', a: 'Not for the answer. The ways to the head stay short because they are halved each time somebody walks them.' },
  ],
  related: ['count-connected-groups', 'split-a-number-into-primes', 'join-groups-that-share-a-member', 'smallest-prime-factor-of-every-number', 'pairs-without-a-common-factor'],
}
