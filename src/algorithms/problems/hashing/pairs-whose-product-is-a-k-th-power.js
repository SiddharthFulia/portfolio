const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const pairWord = (count) => (count === 1 ? '1 pair' : `${count} pairs`)
const times = (count) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`)
const sup = (e) => (e === 1 ? '' : [...`${e}`].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''))
// 108 → [[2, 2], [3, 3]], each prime with its exponent
function primesOf(x) {
  const out = []
  for (let p = 2; p * p <= x; p++) { let e = 0; while (x % p === 0) { e++; x /= p } if (e) out.push([p, e]) }
  return x > 1 ? [...out, [x, 1]] : out
}
const written = (x) => (x === 1 ? '1 has no primes' : primesOf(x).length === 1 && primesOf(x)[0][1] === 1 ? `${x} is a prime` : `${x} = ${primesOf(x).map(([p, e]) => `${p}${sup(e)}`).join(' · ')}`)
// What is left of a number without its full groups of k, and the smallest number that fills it up.
// Like the code it stops as soon as the partner is above the largest card
function reduced(card, k, top) {
  let left = 1, partner = 1
  for (const [p, all] of primesOf(card)) {
    const e = all % k
    if (!e) continue
    left *= p ** e
    for (let i = e; i < k && partner <= top; i++) partner *= p
  }
  return { left, partner }
}
// All k-th powers up to `most`
function powersUpTo(most, k) {
  const out = []
  for (let root = 1; ; root++) {
    let power = 1
    for (let i = 0; i < k && power <= most; i++) power *= root
    if (power > most) return out
    out.push(power)
    if (most === 1) return out
  }
}
// The same answer on another way, for the large tests. A sieve finds the numbers s without a full group of k. The
// cards s, s · 2^k, s · 3^k … are counted together, and the partner of s is rad(s)^k / s, with rad the product of its primes
function bySieve({ cards, k }) {
  const top = Math.max(...range(0, Math.ceil(cards.length / 5000)).map((i) => Math.max(...cards.slice(5000 * i, 5000 * i + 5000)))), often = new Float64Array(top + 1), rad = new Float64Array(top + 1).fill(1), group = new Float64Array(top + 1)
  for (const card of cards) often[card]++
  for (let p = 2; p <= top; p++) if (rad[p] === 1) for (let m = p; m <= top; m += p) rad[m] *= p
  const steps = powersUpTo(top, k), covered = new Uint8Array(top + 1)
  for (const step of steps.slice(1)) for (let m = step; m <= top; m += step) covered[m] = 1
  for (let s = 1; s <= top; s++) if (!covered[s]) for (const step of steps) { if (s * step > top) break; group[s] += often[s * step] }
  let pairs = 0
  for (let s = 1; s <= top; s++) {
    if (!group[s]) continue
    let partner = 1 / s
    for (let i = 0; i < k && partner <= top + 1; i++) partner *= rad[s]
    partner = Math.round(partner)
    if (partner === s) pairs += (group[s] * (group[s] - 1)) / 2
    else if (partner > s && partner <= top) pairs += group[s] * group[partner]
  }
  return pairs
}
const LONG = 100000, TOP = 100000

export default {
  rank: 2014,
  title: 'Pairs whose product is a k-th power',
  also: ['count pairs with a perfect square product', 'pairs with a perfect cube product', 'perfect k-th power pairs'],
  level: 'hard',
  sections: ['numbers', 'number-theory'],
  parts: { hashing: 'two-sum', numbers: 'prime-factors', 'number-theory': 'counting-what-looks-alike' },
  tags: ['primes', 'hash map', 'counting'],
  topics: ['hash-tables', 'sieve'],
  about: 'Two cards win together when their product is a square, a cube or another k-th power. Count the winning pairs among 100,000 cards.',

  task: [
    'At a fair every visitor draws a card with a number. Two visitors win together when the product of their numbers is a k-th power: one whole number multiplied with itself so that it stands there `k` times. For `k = 3` such numbers are 1, 8 = 2 · 2 · 2, 27 = 3 · 3 · 3 and so on.',
    'You get the numbers on all `cards` and the number `k`. Return how many pairs of visitors win. Visitors with equal numbers are still different people, so each pair of places in the list counts for itself. Nobody makes a pair with themselves.',
  ],
  call: {
    name: 'winningPairs',
    takes: {
      cards: { type: 'int[]', label: 'Numbers on the cards', min: 1, max: TOP, least: 2, upTo: LONG, most: 8 },
      k: { type: 'int', label: 'How many equal factors', min: 2, max: 100 },
    },
    gives: 'long',
  },
  examples: [
    { in: { cards: [4, 2, 16, 27, 5, 108, 1], k: 3 }, out: 5, why: '4 · 2 = 8, 4 · 16 = 64, 27 · 1 = 27, 2 · 108 = 216 and 16 · 108 = 1,728. These are the cubes of 2, 4, 3, 6 and 12. Nothing here turns 5 into a cube.' },
    { in: { cards: [6, 24, 6, 5], k: 2 }, out: 3, why: '6 · 24 = 144 is a square, and it counts for both cards with a 6. The two sixes together make 36.' },
    { in: { cards: [25, 125, 25, 5], k: 4 }, out: 2, why: '25 · 25 and 125 · 5 are both 625, which is 5 · 5 · 5 · 5.' },
  ],
  limits: [
    { is: '2 to 100,000 cards', so: 'There are up to 5 billion pairs, and all of them can win. That is too many to look at each one, and too many for a count in 32 bits.' },
    { is: 'Numbers from 1 to 100,000, and k from 2 to 100', so: 'A product needs up to 34 bits. But the number that is missing to a 100th power can have hundreds of digits.' },
  ],
  hints: [
    'Take a k-th power apart into its primes. How often does each prime come? For a cube, for example, is there a prime that comes four times?',
    'So groups of k equal primes in a card are complete and do no harm. Take them out. What is left says exactly which primes the other card has to bring.',
    'If a prime is left e times, the other card has to have it left k − e times, and no other prime may be left there. That is one single number. How many earlier cards had it left over?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, cards: { cells: cards, tone } })
      yield draw('Seven cards, and k = 3. Two cards win when their product is a cube.')
      yield draw('4 · 2 = 8, and that is 2 · 2 · 2. This pair wins.', { good: [0, 1] })
      yield draw('4 · 27 = 108 is no cube: 4 · 4 · 4 is too small, and 5 · 5 · 5 is too large.', { bad: [0, 3] })
      yield draw('The 1 may take part as well: 27 · 1 = 27 = 3 · 3 · 3.', { good: [3, 6] })
      yield draw('The others are 4 · 16 = 64, 2 · 108 = 216 and 16 · 108 = 1,728 = 12 · 12 · 12. Together 5 pairs.', { good: [0, 1, 2, 5] })
    },
  },
  hidden: [
    { name: 'Two ones', in: { cards: [1, 1], k: 2 }, breaks: 'Counting a card with itself. One pair wins here, 1 · 1, and not three.', catches: ['Counts a card with itself'] },
    { name: 'Nobody wins', in: { cards: [2, 5, 6, 7], k: 2 }, breaks: 'Counting a card with itself. 2 · 2 would be a square, but there is only one card with a 2.', catches: ['Counts a card with itself'] },
    { name: 'Complete cubes', in: { cards: [8, 27, 64, 3, 125], k: 3 }, breaks: 'Asking for three more of a prime that is complete already. 8 · 27 needs nothing else, as nothing is left over.', catches: ['Fills up primes that are complete', 'Trusts a root with decimals'] },
    { name: 'The same left over', in: { cards: [2, 2, 16, 54], k: 3 }, breaks: 'Pairing cards that have the same left over. That is right for squares, but 2 · 2 is no cube.', catches: ['Pairs cards with equal leftovers'] },
    { name: 'Three times the same card', in: { cards: [7, 7, 28, 7], k: 2 }, breaks: 'Keeping the numbers in a set. Three visitors have a 7, and all six pairs win.', catches: ['Counts equal numbers only once'] },
    { name: 'Half is missing', in: { cards: [9, 36, 9, 4, 12], k: 4 }, breaks: 'Mixing up a partner and the card itself. What 9 needs is a 9, and 36 needs another 36, which is not there.', catches: ['Counts a card with itself'] },
    { name: 'Products of a thousand', in: { cards: [10, 20, 100, 50, 25, 40], k: 3 }, breaks: 'Asking whether the cube root has decimals. For 1,000 a computer gets 9.999999999999998.', catches: ['Trusts a root with decimals'] },
    { name: 'A partner far too large', in: { cards: [83883, 3251], k: 4 }, breaks: 'Working out the partner in 32 bits. 3,251 needs 3,251 · 3,251 · 3,251, and without the upper bits that becomes 83,883.', catches: ['Lets the partner run over'] },
    { name: 'Partners with many digits', in: { cards: [59729, 27067, 59729], k: 13 }, breaks: 'Working out the partner in 32 bits. The twelfth power of 27,067 has 54 digits, and its last 32 bits are 59,729.', catches: ['Lets the partner run over'] },
    { name: 'A hundred factors', in: { cards: [1, 71095, 1, 2, 31015, 1, 65536], k: 100 }, breaks: 'Filling up 31,015 to a 100th power in 32 bits. Its partner has more than 400 digits, and 71,095 is left of them. Only the ones win.', catches: ['Lets the partner run over'] },
    { name: 'The largest numbers', in: { cards: [100000, 10, 99991, 100000, 99991, 90000], k: 2 }, breaks: 'A table that ends one number too early. 100,000 times 100,000 is a square, and so is 100,000 · 10.', catches: ['Counts equal numbers only once'] },
    { name: 'Largest size, by chance', size: LONG, make: 'random', want: bySieve, breaks: 'Looking at all pairs, or trying all squares up to 10 billion for each card.', catches: ['all-pairs', 'every-power'] },
    { name: 'Largest size, only ones', size: LONG, make: (r, n) => ({ cards: Array(n).fill(1), k: 2 }), want: ({ cards }) => (cards.length * (cards.length - 1)) / 2, breaks: 'Counting in 32 bits. All 4,999,950,000 pairs win.', catches: ['all-pairs', 'Counts in 32 bits'] },
    { name: 'Largest size, large cards', size: LONG, make: (r, n) => ({ cards: r.list(n, () => (r.chance(0.8) ? r.int(1, 316) ** 2 : r.pick([30030, 39270, 43890, 46410, 51870, 53130, 62790, 67830, 99990, 99991]))), k: 2 }), want: bySieve, breaks: 'Going through every root for each card. Up to 100,000 squares are tried here, and only few of them fit.', catches: ['all-pairs', 'every-power', 'Counts in 32 bits'] },
    { name: 'Largest size, seventh powers', size: LONG, make: (r, n) => ({ cards: r.list(n, () => { const two = r.int(0, 16), three = r.int(0, Math.floor(Math.log(TOP / 2 ** two) / Math.log(3) + 1e-9)); return 2 ** two * 3 ** three }), k: 7 }), want: bySieve, breaks: 'Looking at all pairs. Only 2 and 3 are in the cards, so very many of them fit together.', catches: ['all-pairs', 'Pairs cards with equal leftovers'] },
  ],
  random: (r, n = 0) => {
    if (n) return { cards: r.list(n, () => (r.chance(0.7) ? r.int(1, TOP) : r.int(1, 300))), k: 2 }
    const k = r.pick([2, 2, 3, 3, 3, 4, 5]), some = { 2: [1, 2, 3, 6, 8, 9, 12, 18, 24, 50], 3: [1, 2, 3, 4, 8, 9, 12, 16, 18, 27, 36, 54], 4: [1, 2, 4, 8, 9, 16, 27, 32, 48], 5: [1, 2, 4, 8, 16, 32, 64, 3, 81] }[k]
    return { cards: r.list(r.int(2, 8), () => (r.chance(0.1) ? r.int(1, 1000) : r.pick(some))), k }
  },
  worst: (n) => ({ cards: range(0, n).map((i) => 1 + ((7 * i) % n)), k: 2 }),

  approaches: [
    {
      id: 'all-pairs',
      name: 'Multiply each pair and look it up',
      time: 'O(n²)', space: 'O(V)',
      cost: 'n cards make n · (n − 1) / 2 pairs, with one product and one look-up each. For 1,000 cards that are half a million, for 100,000 cards 5 billion. V is the largest card, and up to V · V there are V squares or fewer higher powers.',
      idea: [
        'Write down all k-th powers once, from 1 up to the largest product there can be. They go into a set.',
        'Then multiply each card with every later one and ask whether the product is in the set.',
      ],
      right: 'The set holds every k-th power that a product can reach, as no product is larger than the largest card times itself. Each pair of places is looked at once, with the earlier card first. No root is ever taken, so nothing is rounded.',
      use: 'For a few thousand cards, and to check the quick way.',
      views: { cards: { type: 'row', label: 'cards' }, powers: { type: 'set', label: 'powers that came out so far' } },
      *steps({ cards, k }) {
        const n = cards.length, top = Math.max(...cards), powers = new Set(powersUpTo(top * top, k)), met = new Set()
        let count = 0
        yield { at: 'begin', say: `Put all powers with k = ${k} from 1 to ${top} · ${top} into a set. ${powers.size === 1 ? 'There is only the 1' : `There are ${powers.size} of them`}. The places count from 0.`, vars: { count }, cards: { cells: cards }, powers: { cells: [] } }
        for (const i of range(0, n)) {
          const fits = range(i + 1, n).filter((j) => powers.has(cards[i] * cards[j])), products = [...new Set(fits.map((j) => cards[i] * cards[j]))]
          for (const p of products) met.add(p)
          count += fits.length
          yield {
            at: ['multiply', ...(fits.length ? ['found'] : [])], vars: { i, count }, cards: { cells: cards, at: { i }, tone: { now: [i], good: fits, kept: range(0, i) } }, powers: { cells: [...met].sort((a, b) => a - b), tone: { good: products } },
            say: i === n - 1 ? 'Behind the last card there is none to multiply with.' : fits.length ? `${cards[i]} with the cards behind it: ${products.length > 1 ? `the products ${join(products)} are` : `the product ${products[0]} is`} in the set. ${pairWord(fits.length)} more.` : `${cards[i]} with the cards behind it: no product is in the set.`,
          }
        }
        yield { at: 'end', say: `All pairs were multiplied. ${pairWord(count)} ${count === 1 ? 'wins' : 'win'}.`, vars: { count }, cards: { cells: cards }, powers: { cells: [...met].sort((a, b) => a - b) } }
        return count
      },
      code: {
        python: `
def powers_up_to(most, k):
    powers, root = [1], 2
    while root ** k <= most:
        powers.append(root ** k)
        root += 1
    return powers

def winning_pairs(cards, k):
    powers = set(powers_up_to(max(cards) ** 2, k)) #@ begin
    count = 0                                      #@ begin
    for i in range(len(cards)):
        for j in range(i + 1, len(cards)):         #@ multiply
            if cards[i] * cards[j] in powers:      #@ multiply
                count += 1                         #@ found
    return count                                   #@ end
`,
        js: `
function powersUpTo(most, k) {
  const powers = [1];
  for (let root = 2; root ** k <= most; root++) powers.push(root ** k);
  return powers;
}

function winningPairs(cards, k) {
  const top = cards.reduce((a, b) => Math.max(a, b));              //@ begin
  const powers = new Set(powersUpTo(top * top, k));                //@ begin
  let count = 0;                                   //@ begin
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {   //@ multiply
      if (powers.has(cards[i] * cards[j])) {       //@ multiply
        count++;                                   //@ found
      }
    }
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Long> powersUpTo(long most, int k) {
    List<Long> powers = new ArrayList<>(List.of(1L));
    for (long root = 2; ; root++) {
      long power = 1;
      for (int i = 0; i < k && power <= most; i++) power *= root;
      if (power > most) return powers;
      powers.add(power);
    }
  }

  static long winningPairs(int[] cards, int k) {
    long top = Arrays.stream(cards).max().getAsInt();      //@ begin
    Set<Long> powers = new HashSet<>(powersUpTo(top * top, k));    //@ begin
    long count = 0;                                //@ begin
    for (int i = 0; i < cards.length; i++) {
      for (int j = i + 1; j < cards.length; j++) { //@ multiply
        if (powers.contains((long) cards[i] * cards[j])) { //@ multiply
          count++;                                 //@ found
        }
      }
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<long long> powersUpTo(long long most, int k) {
  vector<long long> powers = {1};
  for (long long root = 2; ; root++) {
    long long power = 1;
    for (int i = 0; i < k && power <= most; i++) power *= root;
    if (power > most) return powers;
    powers.push_back(power);
  }
}

long long winningPairs(const vector<int>& cards, int k) {
  long long top = *max_element(cards.begin(), cards.end());        //@ begin
  vector<long long> list = powersUpTo(top * top, k);       //@ begin
  unordered_set<long long> powers(list.begin(), list.end());       //@ begin
  long long count = 0;                             //@ begin
  for (size_t i = 0; i < cards.size(); i++) {
    for (size_t j = i + 1; j < cards.size(); j++) {        //@ multiply
      if (powers.count((long long)cards[i] * cards[j])) {  //@ multiply
        count++;                                   //@ found
      }
    }
  }
  return count;                                    //@ end
}
`,
      },
    },
    {
      id: 'every-power',
      name: 'Try every power for each card',
      time: 'O(n · r)', space: 'O(n + r)',
      growth: false,
      cost: 'r is the number of k-th powers up to the largest product. For k = 7 there are only 26, and the way is quick. For k = 2 there are up to 100,000, so 100,000 cards try several billion squares.',
      idea: [
        'The partner of a card does not have to be searched among the cards. Take a k-th power that is a multiple of the card: then the partner is this power divided by the card.',
        'Go through the cards once and keep in a map how often each number has come so far. For each card try all powers and add up how often their partners are in the map.',
      ],
      right: 'If card x wins with card y, then x · y is one of the powers, and y comes out when this power is divided by x. Different powers give different partners, so no earlier card is counted twice. The map only holds earlier cards, so each pair counts once, at the later of the two.',
      use: 'When k is large or the numbers are small. It needs no primes, and for k from 5 on it is as quick as the best way.',
      views: { cards: { type: 'row', label: 'cards' }, seen: { type: 'map', label: 'number → how many cards so far' } },
      *steps({ cards, k }) {
        const top = Math.max(...cards), powers = powersUpTo(top * top, k), seen = new Map()
        let count = 0
        yield { at: 'begin', say: `List the powers with k = ${k} from 1 to ${top} · ${top}: ${powers.length > 5 ? `${powers.slice(0, 4).join(', ')} and so on, ${powers.length} numbers` : powers.length > 1 ? join(powers) : 'only the 1'}. The places count from 0.`, vars: { count }, cards: { cells: cards }, seen: { pairs: [] } }
        for (const [i, card] of cards.entries()) {
          const partners = powers.filter((p) => p % card === 0 && p / card <= top).map((p) => p / card), there = partners.filter((y) => seen.has(y)), more = there.reduce((sum, y) => sum + seen.get(y), 0)
          count += more
          seen.set(card, (seen.get(card) ?? 0) + 1)
          yield {
            at: ['try', 'keep'], vars: { card, count }, cards: { cells: cards, tone: { now: [i], good: range(0, i).filter((j) => there.includes(cards[j])) } },
            say: `${card} would win with ${partners.length ? (partners.length > 4 ? `${partners.slice(0, 3).join(', ')} and ${partners.length - 3} larger numbers` : join(partners)) : `no number up to ${top}`}. ${!partners.length ? 'So it only goes into the map' : more ? `In the map ${there.length > 3 ? `${there.length} of them are` : `${there.length > 1 ? 'are' : 'is'} ${join(there)}:`} ${more} more` : 'None of them is in the map'}.`.replace(':', there.length > 3 ? ',' : ':'),
            seen: { pairs: [...seen], tone: { good: there.filter((y) => y !== card), now: [card] } },
          }
        }
        yield { at: 'end', say: `Each card has asked for its partners. ${pairWord(count)} ${count === 1 ? 'wins' : 'win'}.`, vars: { count }, cards: { cells: cards }, seen: { pairs: [...seen] } }
        return count
      },
      code: {
        python: `
def powers_up_to(most, k):
    powers, root = [1], 2
    while root ** k <= most:
        powers.append(root ** k)
        root += 1
    return powers

def winning_pairs(cards, k):
    powers = powers_up_to(max(cards) ** 2, k)      #@ begin
    seen, count = {}, 0                            #@ begin
    for card in cards:
        for power in powers:                       #@ try
            if power % card == 0:                  #@ try
                count += seen.get(power // card, 0)        #@ try
        seen[card] = seen.get(card, 0) + 1         #@ keep
    return count                                   #@ end
`,
        js: `
function powersUpTo(most, k) {
  const powers = [1];
  for (let root = 2; root ** k <= most; root++) powers.push(root ** k);
  return powers;
}

function winningPairs(cards, k) {
  const top = cards.reduce((a, b) => Math.max(a, b));              //@ begin
  const powers = powersUpTo(top * top, k), seen = new Map();       //@ begin
  let count = 0;                                   //@ begin
  for (const card of cards) {
    for (const power of powers) {                  //@ try
      if (power % card === 0) count += seen.get(power / card) ?? 0;        //@ try
    }
    seen.set(card, (seen.get(card) ?? 0) + 1);     //@ keep
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Long> powersUpTo(long most, int k) {
    List<Long> powers = new ArrayList<>(List.of(1L));
    for (long root = 2; ; root++) {
      long power = 1;
      for (int i = 0; i < k && power <= most; i++) power *= root;
      if (power > most) return powers;
      powers.add(power);
    }
  }

  static long winningPairs(int[] cards, int k) {
    long top = Arrays.stream(cards).max().getAsInt();      //@ begin
    List<Long> powers = powersUpTo(top * top, k);  //@ begin
    Map<Long, Integer> seen = new HashMap<>();     //@ begin
    long count = 0;                                //@ begin
    for (long card : cards) {
      for (long power : powers) {                  //@ try
        if (power % card == 0) count += seen.getOrDefault(power / card, 0);        //@ try
      }
      seen.merge(card, 1, Integer::sum);           //@ keep
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> powersUpTo(long long most, int k) {
  vector<long long> powers = {1};
  for (long long root = 2; ; root++) {
    long long power = 1;
    for (int i = 0; i < k && power <= most; i++) power *= root;
    if (power > most) return powers;
    powers.push_back(power);
  }
}

long long winningPairs(const vector<int>& cards, int k) {
  long long top = *max_element(cards.begin(), cards.end());        //@ begin
  vector<long long> powers = powersUpTo(top * top, k);     //@ begin
  unordered_map<long long, int> seen;              //@ begin
  long long count = 0;                             //@ begin
  for (long long card : cards) {
    for (long long power : powers) {               //@ try
      if (power % card != 0) continue;             //@ try
      auto found = seen.find(power / card);
      if (found != seen.end()) count += found->second;
    }
    seen[card]++;                                  //@ keep
  }
  return count;                                    //@ end
}
`,
      },
    },
    {
      id: 'what-is-missing',
      name: 'Take out full groups and look up what is missing',
      time: 'O(n log V + V log log V)', space: 'O(V)',
      growth: false,
      cost: 'V is the largest card. A table with the smallest prime factor of every number up to V takes about V log log V steps. With it each card falls apart in at most 16 divisions, and then one look-up follows.',
      idea: [
        'In a k-th power every prime comes a multiple of k times: k of them for each time it is in the root. So k equal primes inside one card are a full group and can be taken out. They change nothing.',
        'What is left of a card has each prime less than k times. If a prime is left e times, the other card has to have it left exactly k − e times. And where nothing is left, nothing may be left over there. So the partner is one single number.',
        'A map counts how many earlier cards have which number left. One look-up gives all pairs of a card.',
      ],
      right: 'The product is a k-th power exactly when for each prime the two exponents add up to a multiple of k. Full groups do not matter for that. Two exponents below k add up to 0 or to k, or they do not fit. So 0 needs 0, and e needs k − e. Each card asks before it goes into the map, so it never meets itself, and each pair counts at its later card.',
      use: 'The best way here, for every k. The same idea helps whenever only remainders of exponents matter, for example for products that are squares.',
      views: { cards: { type: 'row', label: 'cards' }, primes: { type: 'grid', label: 'how often is each prime in this card?' }, seen: { type: 'map', label: 'number left over → how many cards so far' } },
      *steps({ cards, k }) {
        const top = Math.max(...cards), seen = new Map(), lines = ['inside', 'left', 'missing']
        const table = (card, tone) => {
          const list = primesOf(card)
          return { rows: list.length ? [list.map(([, e]) => e), list.map(([, e]) => e % k), list.map(([, e]) => (k - (e % k)) % k)] : [[0], [0], [0]], top: list.length ? list.map(([p]) => p) : ['none'], left: lines, tone: Object.fromEntries(Object.entries(tone).map(([name, row]) => [name, range(0, list.length || 1).map((c) => [row, c])])) }
        }
        let count = 0
        yield { at: 'begin', say: `For every number up to ${top} write down its smallest prime factor. Then each card falls apart quickly.`, vars: { count }, cards: { cells: cards }, primes: { rows: [[''], [''], ['']], top: [''], left: lines }, seen: { pairs: [] } }
        for (const [i, card] of cards.entries()) {
          const { left, partner } = reduced(card, k, top), more = seen.get(partner) ?? 0
          yield {
            at: 'reduce', vars: { card, left, partner }, cards: { cells: cards, tone: { now: [i] } }, primes: table(card, { now: 1, pair: 2 }), seen: { pairs: [...seen] },
            say: `${written(card)}. Without full groups of ${k} the number ${left} is left. ${partner > top ? `The partner would be larger than ${top}, so nobody has it` : `The partner has to leave ${partner}`}.`,
          }
          const friends = range(0, i).filter((j) => reduced(cards[j], k, top).left === partner)
          count += more
          seen.set(left, (seen.get(left) ?? 0) + 1)
          yield {
            at: ['look', 'keep'], vars: { card, left, partner, count }, cards: { cells: cards, tone: { now: [i], good: friends } }, primes: table(card, { now: 1, pair: 2 }), seen: { pairs: [...seen], tone: { now: [left], ...(more && partner !== left ? { good: [partner] } : {}) } },
            say: `${more ? `${partner} was left ${times(more)} before, so there ${more === 1 ? 'is 1 more pair' : `are ${more} more pairs`}` : partner > top ? 'No new pair' : `${partner} was never left before`}. Then count this card under ${left}.`,
          }
        }
        yield { at: 'end', say: `Each card has asked once. ${pairWord(count)} ${count === 1 ? 'wins' : 'win'}.`, vars: { count }, cards: { cells: cards }, primes: { rows: [[''], [''], ['']], top: [''], left: lines }, seen: { pairs: [...seen] } }
        return count
      },
      code: {
        python: `
def smallest_primes(top):
    smallest = list(range(top + 1))
    for p in range(2, int(top ** 0.5) + 1):
        if smallest[p] == p:
            for multiple in range(p * p, top + 1, p):
                if smallest[multiple] == multiple:
                    smallest[multiple] = p
    return smallest

def winning_pairs(cards, k):
    top = max(cards)                               #@ begin
    smallest = smallest_primes(top)                #@ begin
    seen, count = {}, 0                            #@ begin
    for card in cards:
        rest, left, partner = card, 1, 1           #@ reduce
        while rest > 1:                            #@ reduce
            p, e = smallest[rest], 0
            while rest % p == 0:
                rest //= p
                e += 1
            e %= k
            if e > 0:
                left *= p ** e
                while e < k and partner <= top:    # a larger one is on no card
                    partner *= p
                    e += 1
        count += seen.get(partner, 0)              #@ look
        seen[left] = seen.get(left, 0) + 1         #@ keep
    return count                                   #@ end
`,
        js: `
function smallestPrimes(top) {
  const smallest = Int32Array.from({ length: top + 1 }, (_, x) => x);
  for (let p = 2; p * p <= top; p++) {
    if (smallest[p] !== p) continue;
    for (let multiple = p * p; multiple <= top; multiple += p) {
      if (smallest[multiple] === multiple) smallest[multiple] = p;
    }
  }
  return smallest;
}

function winningPairs(cards, k) {
  const top = cards.reduce((a, b) => Math.max(a, b));              //@ begin
  const smallest = smallestPrimes(top), seen = new Map();          //@ begin
  let count = 0;                                   //@ begin
  for (const card of cards) {
    let rest = card, left = 1, partner = 1;        //@ reduce
    while (rest > 1) {                             //@ reduce
      const p = smallest[rest];
      let e = 0;
      while (rest % p === 0) {
        rest /= p;
        e++;
      }
      e %= k;
      if (e > 0) {
        left *= p ** e;
        for (; e < k && partner <= top; e++) partner *= p;   // a larger one is on no card
      }
    }
    count += seen.get(partner) ?? 0;               //@ look
    seen.set(left, (seen.get(left) ?? 0) + 1);     //@ keep
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] smallestPrimes(int top) {
    int[] smallest = new int[top + 1];
    for (int x = 0; x <= top; x++) smallest[x] = x;
    for (int p = 2; p * p <= top; p++) {
      if (smallest[p] != p) continue;
      for (int multiple = p * p; multiple <= top; multiple += p) {
        if (smallest[multiple] == multiple) smallest[multiple] = p;
      }
    }
    return smallest;
  }

  static long winningPairs(int[] cards, int k) {
    int top = Arrays.stream(cards).max().getAsInt();       //@ begin
    int[] smallest = smallestPrimes(top);          //@ begin
    Map<Long, Integer> seen = new HashMap<>();     //@ begin
    long count = 0;                                //@ begin
    for (int card : cards) {
      int rest = card;                             //@ reduce
      long left = 1, partner = 1;                  //@ reduce
      while (rest > 1) {                           //@ reduce
        int p = smallest[rest], e = 0;
        while (rest % p == 0) {
          rest /= p;
          e++;
        }
        e %= k;
        if (e == 0) continue;
        for (int i = 0; i < e; i++) left *= p;
        for (; e < k && partner <= top; e++) partner *= p;   // a larger one is on no card
      }
      count += seen.getOrDefault(partner, 0);      //@ look
      seen.merge(left, 1, Integer::sum);           //@ keep
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> smallestPrimes(int top) {
  vector<int> smallest(top + 1);
  iota(smallest.begin(), smallest.end(), 0);
  for (int p = 2; p * p <= top; p++) {
    if (smallest[p] != p) continue;
    for (int multiple = p * p; multiple <= top; multiple += p) {
      if (smallest[multiple] == multiple) smallest[multiple] = p;
    }
  }
  return smallest;
}

long long winningPairs(const vector<int>& cards, int k) {
  int top = *max_element(cards.begin(), cards.end());      //@ begin
  vector<int> smallest = smallestPrimes(top);      //@ begin
  unordered_map<long long, int> seen;              //@ begin
  long long count = 0;                             //@ begin
  for (int card : cards) {
    int rest = card;                               //@ reduce
    long long left = 1, partner = 1;               //@ reduce
    while (rest > 1) {                             //@ reduce
      int p = smallest[rest], e = 0;
      while (rest % p == 0) {
        rest /= p;
        e++;
      }
      e %= k;
      if (e == 0) continue;
      for (int i = 0; i < e; i++) left *= p;
      for (; e < k && partner <= top; e++) partner *= p;   // a larger one is on no card
    }
    auto found = seen.find(partner);               //@ look
    if (found != seen.end()) count += found->second;       //@ look
    seen[left]++;                                  //@ keep
  }
  return count;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Pairs cards with equal leftovers',
      js: `
function winningPairs(cards, k) {
  const seen = new Map();
  let count = 0;
  for (const card of cards) {
    let rest = card, left = 1;
    for (let p = 2; p * p <= rest; p++) {
      let e = 0;
      while (rest % p === 0) {
        rest /= p;
        e++;
      }
      left *= p ** (e % k);
    }
    left *= rest;
    count += seen.get(left) ?? 0;
    seen.set(left, (seen.get(left) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Trusts a root with decimals',
      js: `
function winningPairs(cards, k) {
  let count = 0;
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      if (Number.isInteger(Math.pow(cards[i] * cards[j], 1 / k))) count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Fills up primes that are complete',
      js: `
function winningPairs(cards, k) {
  const seen = new Map(), top = cards.reduce((a, b) => Math.max(a, b));
  let count = 0;
  for (const card of cards) {
    let rest = card, left = 1, partner = 1;
    for (let p = 2; rest > 1; p++) {
      if (p * p > rest) p = rest;
      let e = 0;
      while (rest % p === 0) {
        rest /= p;
        e++;
      }
      if (e === 0) continue;
      left *= p ** (e % k);
      for (let i = e % k; i < k && partner <= top; i++) partner *= p;
    }
    count += seen.get(partner) ?? 0;
    seen.set(left, (seen.get(left) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Counts a card with itself',
      js: `
function winningPairs(cards, k) {
  const seen = new Map(), top = cards.reduce((a, b) => Math.max(a, b));
  let count = 0;
  for (const card of cards) {
    let rest = card, left = 1, partner = 1;
    for (let p = 2; rest > 1; p++) {
      if (p * p > rest) p = rest;
      let e = 0;
      while (rest % p === 0) {
        rest /= p;
        e++;
      }
      e %= k;
      if (e === 0) continue;
      left *= p ** e;
      for (; e < k && partner <= top; e++) partner *= p;
    }
    seen.set(left, (seen.get(left) ?? 0) + 1);
    count += seen.get(partner) ?? 0;
  }
  return count;
}
`,
    },
    {
      name: 'Counts equal numbers only once',
      js: `
function winningPairs(cards, k) {
  const seen = new Set(), pairs = new Set();
  const isPower = (x) => { const root = Math.round(Math.pow(x, 1 / k)); return root ** k === x; };
  for (const x of new Set(cards)) {
    for (const y of seen) if (isPower(x * y)) pairs.add(x + ' ' + y);
    if (isPower(x * x) && cards.indexOf(x) !== cards.lastIndexOf(x)) pairs.add(x + ' ' + x);
    seen.add(x);
  }
  return pairs.size;
}
`,
    },
    {
      name: 'Lets the partner run over',
      js: `
function winningPairs(cards, k) {
  const seen = new Map();
  let count = 0;
  for (const card of cards) {
    let rest = card, left = 1, partner = 1;
    for (let p = 2; rest > 1; p++) {
      if (p * p > rest) p = rest;
      let e = 0;
      while (rest % p === 0) {
        rest /= p;
        e++;
      }
      e %= k;
      if (e === 0) continue;
      left *= p ** e;
      for (; e < k; e++) partner = Math.imul(partner, p);
    }
    count += seen.get(partner) ?? 0;
    seen.set(left, (seen.get(left) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function winningPairs(cards, k) {
  const seen = new Map(), top = cards.reduce((a, b) => Math.max(a, b)), known = new Map();
  let count = 0;
  for (const card of cards) {
    if (!known.has(card)) {
      let rest = card, left = 1, partner = 1;
      for (let p = 2; rest > 1; p++) {
        if (p * p > rest) p = rest;
        let e = 0;
        while (rest % p === 0) {
          rest /= p;
          e++;
        }
        e %= k;
        if (e === 0) continue;
        left *= p ** e;
        for (; e < k && partner <= top; e++) partner *= p;
      }
      known.set(card, [left, partner]);
    }
    const [left, partner] = known.get(card);
    count = (count + (seen.get(partner) ?? 0)) | 0;
    seen.set(left, (seen.get(left) ?? 0) + 1);
  }
  return count;
}
`,
      why: 'In 32 bits everything is right up to 2,147,483,647 pairs. So only large lists in which very many pairs win can show it.',
    },
  ],
  mistakes: [
    { title: 'Equal leftovers', text: 'For squares the two cards must have the same left over, because 1 and 1 make 2. For cubes a prime that is left once needs a partner with two of it.', wrong: 'Pairs cards with equal leftovers', shows: { cards: [5, 5, 25], k: 3 } },
    { title: 'k − 0 is not k', text: 'When a prime is complete, nothing is missing, and not k more of it. Take the exponent modulo k, and skip the prime if 0 comes out.', wrong: 'Fills up primes that are complete', shows: { cards: [8, 1, 27], k: 3 } },
    { title: 'A root with decimals', text: 'The cube root of 64 comes out as 3.9999999999999996. Round it and multiply back in whole numbers, or never take a root at all.', wrong: 'Trusts a root with decimals', shows: { cards: [8, 8], k: 3 } },
    { title: 'A partner with hundreds of digits', text: 'For k = 100 the partner of 2 has 30 digits, and in 32 or 64 bits some other number is left of it. Stop as soon as it is larger than every card.', wrong: 'Lets the partner run over', shows: { cards: [129, 4111], k: 57 } },
    { title: 'Asking too late', text: 'If a card goes into the map before it asks, it can find itself. For squares that happens with every single card.', wrong: 'Counts a card with itself', shows: { cards: [3, 5], k: 2 } },
  ],
  questions: [
    { q: 'What changes for k = 2?', a: 'A prime can only be left once or not at all, and 2 − 1 is 1 again. So the partner is the same number as what is left, and it is enough to group the cards by it. For every larger k that is wrong.' },
    { q: 'What happens when k is larger than 33?', a: 'The largest product is 100,000 · 100,000, which is below 2 to the power of 34. So no k-th power except 1 can be reached, and only two cards with a 1 win. The code needs no special case for that, as all other partners become too large.' },
    { q: 'Do I need the table of smallest prime factors?', a: 'No. Dividing by 2, 3, 5 and so on up to the root, at most 316, works too, but takes up to 300 times as many steps for a card that is a prime. The table pays off from some hundred cards on.' },
    { q: 'How do I do it for products of three cards?', a: 'Fix one card, and look for pairs that fill up what is left of it. That takes n look-ups for each of the n cards, so about n · n steps. No way is known that is much quicker in general.' },
    { q: 'Could I use a list instead of the map?', a: 'Yes. What is left of a card is never larger than the card, so a list with 100,001 places is enough. Check first that the partner is not larger.' },
  ],
  related: ['pair-with-given-sum', 'split-a-number-into-primes', 'stretches-whose-product-is-a-square', 'smallest-prime-factor-of-every-number'],
}
