const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const up = (list) => [...list].sort((x, y) => x - y)
const widthOf = (list) => Math.max(3, Math.max(0, ...list).toString(2).length)
const digits = (x, width) => x.toString(2).padStart(width, '0')
// The lamps stand in an oval, and only the cables laid so far are drawn
const oval = (n) => range(0, n).map((i) => [1.6 - 1.6 * Math.cos((2 * Math.PI * i) / n), 0.9 - 0.9 * Math.sin((2 * Math.PI * i) / n)].map((x) => Math.round(x * 100) / 100))
const show = (list, cables) => {
  const places = oval(list.length), order = range(0, list.length).sort((i, j) => list[i] - list[j])
  return { nodes: list, edges: cables.map(([a, b]) => [a, b, list[a] ^ list[b]]), pos: list.map((_, i) => places[order.indexOf(i)]) }
}
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const MOST = 1073741823
// The price for 0, 1, 2 … n - 1: each block that is halved by a digit needs one cable of just this digit
const inARow = (n) => range(0, 30).reduce((sum, bit) => sum + 2 ** bit * Math.floor((n - 1 + 2 ** bit) / 2 ** (bit + 1)), 0)
// The best solution with one part changed, for the wrong answers
const changed = (closest) => `
function cheapestCables(addresses) {
  const a = [...addresses].sort((x, y) => x - y);
  const firstOne = (l, r, bit) => { while (l < r) { const mid = (l + r) >> 1; if ((a[mid] >> bit) & 1) r = mid; else l = mid + 1; } return l; };
  const closest = (l, m, p, r, bit) => {
    if (bit < 0) return a[l] ^ a[p];
    const s = firstOne(l, m, bit), t = firstOne(p, r, bit);
    ${closest}
  };
  const connect = (l, r, bit) => {
    if (r - l < 2 || bit < 0) return 0;
    const m = firstOne(l, r, bit);
    return connect(l, m, bit - 1) + connect(m, r, bit - 1) + (l < m && m < r ? closest(l, m, m, r, bit - 1) : 0);
  };
  return connect(0, a.length, 29);
}
`

export default {
  rank: 16026,
  title: 'Cheapest network where a road costs the XOR',
  known: ['XOR minimum spanning tree', "Boruvka's algorithm"],
  also: ['minimum spanning tree of a complete graph with XOR weights', 'xor mst', 'divide and conquer on bits'],
  level: 'very hard',
  sections: ['bits', 'search-trees'],
  parts: { 'shortest-paths': 'minimum-spanning-tree' },
  tags: ['spanning tree', 'divide and conquer', 'bit tricks', 'trie', 'sorting'],
  topics: ['mst', 'tries', 'divide-conquer'],
  about: 'A cable between two lamps costs the XOR of their addresses. Connect 80,000 lamps, although there are 3 billion cables to choose from.',

  task: [
    'A light show has lamps, and each one has an address, a whole number in the list `addresses`. Two or more lamps may have the same address.',
    'A cable can join any two lamps. The box at its end has to turn one address into the other, and the more there is to turn, the dearer it is: a cable between the addresses `x` and `y` costs `x XOR y`. The XOR compares the binary digits of both numbers and has a 1 wherever they differ. So 13 and 29, in binary 01101 and 11101, cost 10000, which is 16. Two equal addresses cost 0.',
    'All lamps have to be connected, directly or over other lamps. Return the lowest total price of the cables.',
  ],
  call: {
    name: 'cheapestCables',
    takes: { addresses: { type: 'int[]', label: 'Addresses', min: 0, max: MOST, least: 1, upTo: 80000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { addresses: [21, 1, 15, 16, 29, 13, 28] }, out: 44, why: 'Six cables connect the seven lamps: 28-29 for 1, 13-15 for 2, 16-21 for 5, 21-29 for 8, 1-13 for 12 and 13-29 for 16.' },
    { in: { addresses: [6, 25, 6, 9] }, out: 31, why: 'The two lamps with 6 are joined for 0. Then 6-9 costs 15 and 9-25 costs 16.' },
    { in: { addresses: [40] }, out: 0, why: 'A single lamp needs no cable.' },
  ],
  limits: [
    { is: '1 to 80,000 lamps', so: 'There are up to 3,199,960,000 possible cables. You cannot even look at each of them once.' },
    { is: 'Each address is between 0 and 1,073,741,823', so: 'That is 30 binary digits. Your steps may depend on the number of digits, but not on the size of the numbers.', met: ({ addresses }) => addresses.includes(0) && addresses.includes(MOST) },
  ],
  hints: [
    'Look at the highest binary digit only. What does a cable cost at least if its two lamps differ there, and at most if they agree?',
    'So the lamps with a 0 there are connected among themselves, and so are those with a 1. How many cables are needed between the two groups?',
    'One cable, the cheapest from one group to the other. To find it, go down the digits in both groups **at the same time**, and stay with equal digits as long as you can.',
  ],
  asks: {
    views: { lamps: { type: 'graph', label: 'lamps with their addresses' }, bits: { type: 'grid', label: 'two addresses, digit by digit' } },
    *steps({ addresses }) {
      const list = up(addresses), at = (x) => list.indexOf(x)
      const two = (x, y) => ({ rows: [[...digits(x, 5)], [...digits(y, 5)], [...digits(x ^ y, 5)]], top: [16, 8, 4, 2, 1], left: [x, y, 'cost'], tone: { now: range(0, 5).filter((c) => ((x ^ y) >> (4 - c)) & 1).map((c) => [2, c]) } })
      const draw = (say, cables, bits, now = [], vars = {}) => ({ say, vars, lamps: { ...show(list, [...cables, ...now]), paths: { good: cables, now } }, bits })
      const way = [[13, 29], [1, 13], [21, 29], [16, 21], [13, 15], [28, 29]].map(([x, y]) => [at(x), at(y)])
      yield draw('Seven lamps. 15 and 16 look like neighbours, but all their digits differ, so the cable costs 31.', [], two(15, 16), [[at(15), at(16)]], { cost: 31 })
      yield draw('13 and 29 differ in one digit only, the first. This cable costs 16.', [], two(13, 29), [[at(13), at(29)]], { cost: 16 })
      yield draw('28 and 29 differ in the last digit, and that costs 1.', [], two(28, 29), [[at(28), at(29)]], { cost: 1 })
      yield draw('These six cables connect all lamps for 16 + 12 + 8 + 5 + 2 + 1 = 44. No other choice is cheaper.', way, two(13, 29), [], { total: 44 })
    },
  },
  hidden: [
    { name: 'Two far apart', in: { addresses: [1073741823, 0] }, breaks: 'Leaving out the highest digit. All 30 digits differ, so the cable costs 1,073,741,823.' },
    { name: 'All the same', in: { addresses: [6, 6, 6, 6, 6] }, breaks: 'Going on for ever where no digit differs. Every cable costs 0.' },
    { name: 'Twins at both ends', in: { addresses: [19, 4, 19, 4, 19] }, breaks: 'Throwing equal lamps away is fine, but joining 4 and 19 more than once is not. The price is 23.' },
    { name: 'Neighbours that differ in everything', in: { addresses: [7, 8, 0, 15] }, breaks: 'Joining the lamps in the order of their addresses. 7 and 8 stand side by side and cost 15, 0 and 8 cost only 8.', catches: ['Joins neighbours in the sorted list'] },
    { name: 'The ones are closer', in: { addresses: [0, 6, 11, 14] }, breaks: 'Following the digit 0 in both groups and never looking at the 1. 0 and 11 cost 11, 6 and 14 cost 8.', catches: ['Goes down only where both have a 0', 'Looks for a partner for the first lamp only'] },
    { name: 'The ones are closer again', in: { addresses: [32, 21, 5, 53, 38] }, breaks: 'Stopping at the first pair of blocks that fits. 5 and 32 agree in the second digit, but 21 and 53 agree in all others.', catches: ['Goes down only where both have a 0', 'Looks for a partner for the first lamp only'] },
    { name: 'No equal digit at all', in: { addresses: [1, 0, 14, 15] }, breaks: 'Finding nothing where one group has only 0 and the other only 1. The search has to go on with both groups as they are.' },
    { name: 'Two pairs', in: { addresses: [3, 2, 24, 25] }, breaks: 'Giving each lamp its cheapest partner. 2-3 and 24-25 cost 1 each, and nothing joins the pairs.', catches: ['Joins each lamp to its cheapest partner only'] },
    { name: 'The order of the list', in: { addresses: [0, 15, 8, 12, 14] }, breaks: 'Hanging each new lamp on one that is there already. 15 pays 15 to get to 0, although 14 would cost only 1 later.', catches: ['Hangs each new lamp on an earlier one'] },
    { name: 'Two hundred lamps', size: 200, make: (r, n) => ({ addresses: r.ints(n, 0, 4095) }), breaks: 'Being right only for a few digits and a few lamps.' },
    { name: 'Largest size, by chance', size: 80000, make: 'random', breaks: 'Letting one lamp after the other join. Each time all others are looked at, 3 billion times in all.', catches: ['next-lamp'] },
    { name: 'Largest size, no gap', size: 80000, make: (r, n) => ({ addresses: r.shuffle(range(0, n)) }), want: ({ addresses }) => inARow(addresses.length), breaks: 'A search for the closest pair that compares all with all. Here every block is full.', catches: ['next-lamp'] },
    { name: 'Largest size, the same twice', size: 80000, make: (r, n) => { const half = [...new Set(r.ints(n >> 1, 0, 536870911))]; return { addresses: r.shuffle([...half, ...half.map((x) => x + 536870912)]) } }, breaks: 'Going down with one lamp at a time. Each lamp has a twin that differs in the highest digit only, so no block drops out early.', catches: ['next-lamp'] },
  ],
  random(r, n) {
    if (n) return { addresses: [0, MOST, ...r.ints(n - 2, 0, MOST)] }
    return { addresses: r.ints(r.int(1, 8), 0, r.pick([7, 31, 31, 63])) }
  },
  worst: (n) => ({ addresses: range(0, n).map((i) => (i * 654435761) % 1073741824) }),

  approaches: [
    {
      id: 'next-lamp',
      name: 'The cheapest lamp joins next',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With 80,000 lamps there are 79,999 rounds. Each one compares the newest lamp with all that are still missing, 3 billion XORs in all.',
      idea: [
        'Begin with one lamp. For each other lamp remember the cheapest cable from it to the lamps that are connected already.',
        'The lamp with the cheapest cable of all joins next, and its price is added. Now it may offer some of the others a better cable, so compare it with each of them once. Repeat until nobody is left.',
      ],
      right: 'Divide the lamps into connected ones and missing ones. Any network needs a cable between the two groups, and the cheapest one is always a good choice: in a network without it, it would close a ring with another cable between the groups, and that one costs at least as much.',
      use: 'For up to a few thousand lamps. It works for any price between two lamps, not only for the XOR.',
      views: { lamps: { type: 'graph', label: 'lamps and the cables so far' }, least: { type: 'grid', label: 'cheapest cable from each lamp so far' } },
      *steps({ addresses }) {
        const n = addresses.length, least = Array(n).fill(Infinity), from = Array(n).fill(0), joined = Array(n).fill(false), cables = []
        let total = 0, v = 0
        const draw = (at, say, vars, now = [], tone = {}) => ({ at, say, vars, lamps: { ...show(addresses, cables), paths: { good: cables.slice(0, cables.length - now.length), now }, tone: { kept: range(0, n).filter((w) => joined[w] && w !== v), now: [v] } }, least: { rows: [least.map((x, w) => (joined[w] || x === Infinity ? '' : x))], top: addresses, left: ['cost'], tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((w) => [0, w])])) } })
        yield draw('begin', `Begin with the first lamp, ${addresses[0]}. Nothing is connected yet.`, { total })
        for (let round = 1; round < n; round++) {
          joined[v] = true
          const better = []
          for (let w = 0; w < n; w++) if (!joined[w] && (addresses[v] ^ addresses[w]) < least[w]) { least[w] = addresses[v] ^ addresses[w]; from[w] = v; better.push(w) }
          const old = v
          let next = -1
          for (let w = 0; w < n; w++) if (!joined[w] && (next < 0 || least[w] < least[next])) next = w
          v = next
          total += least[v]
          cables.push([from[v], v])
          yield draw(['offer', 'next', 'add'], `${addresses[old]} offers ${better.length ? `a cheaper cable to ${and(better.map((w) => addresses[w]))}` : 'nobody a cheaper cable'}. The cheapest of all is ${addresses[from[v]]}-${addresses[v]} for ${least[v]}, so ${addresses[v]} joins.`, { total }, [[from[v], v]], { now: [v], pair: better.filter((w) => w !== v) })
        }
        joined[v] = true
        yield draw('end', `${n === 1 ? 'The only lamp needs no cable' : 'All lamps are connected'}. The price is ${total}.`, { total })
        return total
      },
      code: {
        python: `
def cheapest_cables(addresses):
    n = len(addresses)
    least = [float("inf")] * n                       #@ begin
    joined = [False] * n                             #@ begin
    total, v = 0, 0                                  #@ begin
    for _ in range(n - 1):
        joined[v] = True
        following = -1
        for w in range(n):                           #@ offer
            if joined[w]:
                continue
            least[w] = min(least[w], addresses[v] ^ addresses[w])      #@ offer
            if following < 0 or least[w] < least[following]:
                following = w                        #@ next
        total += least[following]                    #@ add
        v = following                                #@ add
    return total                                     #@ end
`,
        js: `
function cheapestCables(addresses) {
  const n = addresses.length;
  const least = Array(n).fill(Infinity);             //@ begin
  const joined = Array(n).fill(false);               //@ begin
  let total = 0, v = 0;                              //@ begin
  for (let round = 1; round < n; round++) {
    joined[v] = true;
    let following = -1;
    for (let w = 0; w < n; w++) {                    //@ offer
      if (joined[w]) continue;
      least[w] = Math.min(least[w], addresses[v] ^ addresses[w]);      //@ offer
      if (following < 0 || least[w] < least[following]) {
        following = w;                               //@ next
      }
    }
    total += least[following];                       //@ add
    v = following;                                   //@ add
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long cheapestCables(int[] addresses) {
    int n = addresses.length;
    int[] least = new int[n];
    Arrays.fill(least, Integer.MAX_VALUE);           //@ begin
    boolean[] joined = new boolean[n];               //@ begin
    long total = 0;                                  //@ begin
    int v = 0;                                       //@ begin
    for (int round = 1; round < n; round++) {
      joined[v] = true;
      int following = -1;
      for (int w = 0; w < n; w++) {                  //@ offer
        if (joined[w]) continue;
        least[w] = Math.min(least[w], addresses[v] ^ addresses[w]);    //@ offer
        if (following < 0 || least[w] < least[following]) {
          following = w;                             //@ next
        }
      }
      total += least[following];                     //@ add
      v = following;                                 //@ add
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestCables(const vector<int>& addresses) {
  int n = addresses.size();
  vector<int> least(n, INT_MAX);                     //@ begin
  vector<bool> joined(n, false);                     //@ begin
  long long total = 0;                               //@ begin
  int v = 0;                                         //@ begin
  for (int round = 1; round < n; round++) {
    joined[v] = true;
    int following = -1;
    for (int w = 0; w < n; w++) {                    //@ offer
      if (joined[w]) continue;
      least[w] = min(least[w], addresses[v] ^ addresses[w]);   //@ offer
      if (following < 0 || least[w] < least[following]) {
        following = w;                               //@ next
      }
    }
    total += least[following];                       //@ add
    v = following;                                   //@ add
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'both-halves',
      name: 'One digit after the other, both halves at once',
      time: 'O(n log n · log C)', space: 'O(n)', growth: false,
      cost: 'C is the largest address, so log C is 30. At each digit, looking for the closest pair visits at most as many blocks as the smaller half has lamps. A lamp can be in a smaller half only 17 times, so 40 million looks are the most, and usually it is a few million.',
      idea: [
        'Look at the highest digit in which the lamps differ, say the one worth 16. Two lamps that differ there cost at least 16. Two that agree there cost at most 15. So first connect all lamps with a 0 among themselves, and all with a 1. Then **one** cable between the groups is left, and it should be the cheapest. Inside each group the same question comes again, one digit lower.',
        'To find the cheapest cable between two groups, go down both at once. If both have lamps with a 0 at the next digit, a pair of these keeps the digit out of the price. The same goes for two with a 1. Only if neither is possible, the digit has to be paid. So at each digit keep equal digits together and drop the rest.',
        'In the sorted list each group is one stretch without gaps: first the lamps with a 0, then those with a 1. Halving finds the place between them, so no tree has to be built.',
      ],
      right: [
        'Take a network with two cables between the groups. Without one of them it falls into two parts, and at least one of the groups is now torn in two. Every cable inside a group is cheaper than any cable between the groups, so one inside that group mends it for less. So one cable between the groups is best, and nothing prevents it from being the cheapest of all.',
        'In the search for it, a higher digit is worth more than all lower ones together. So a pair that agrees at the next digit beats every pair that differs there, whatever follows. Both kinds of agreement, 0 with 0 and 1 with 1, must be followed, because either may end cheaper.',
      ],
      use: 'When the price between two numbers is decided by their digits. The same walk down two groups at once finds the closest or the farthest pair under XOR.',
      views: { bits: { type: 'grid', label: 'addresses in binary, sorted' }, lamps: { type: 'graph', label: 'lamps and the cables so far' } },
      *steps({ addresses }) {
        const a = up(addresses), n = a.length, width = widthOf(a), cables = []
        let total = 0
        const first = (l, r, bit) => { while (l < r && !((a[l] >> bit) & 1)) l++; return l }
        const draw = (at, say, vars, tone = {}, now = []) => ({ at, say, vars, bits: { rows: a.map((x) => [...digits(x, width)]), top: range(0, width).map((c) => 2 ** (width - 1 - c)), left: a, tone }, lamps: { ...show(a, cables), paths: { good: cables.slice(0, cables.length - now.length), now } } })
        const block = (l, r, bit) => range(l, r).flatMap((i) => range(0, width - bit).map((c) => [i, c]))
        yield draw('sort', `The addresses are sorted. Each column is one binary digit, with its worth above it.`, { total })
        // All pairs at which the walk down two groups ends
        function pairs(l, m, p, r, bit) {
          if (bit < 0 || (m - l === 1 && r - p === 1)) return [[l, p]]
          const s = first(l, m, bit), t = first(p, r, bit), found = []
          if (l < s && p < t) found.push(...pairs(l, s, p, t, bit - 1))
          if (s < m && t < r) found.push(...pairs(s, m, t, r, bit - 1))
          return found.length ? found : pairs(l, m, p, r, bit - 1)
        }
        function* connect(l, r, bit) {
          if (r - l < 2 || bit < 0) return
          const m = first(l, r, bit)
          if (l < m && m < r) {
            const worth = 2 ** bit, ends = pairs(l, m, m, r, bit - 1), [x, y] = ends.reduce((best, e) => ((a[e[0]] ^ a[e[1]]) < (a[best[0]] ^ a[best[1]]) ? e : best)), price = a[x] ^ a[y]
            if (r - l > 2) yield draw('half', `The digit worth ${worth} is 0 in ${and(a.slice(l, m))}, and 1 in ${and(a.slice(m, r))}. One cable between these groups is enough.`, { total, worth }, { pair: block(l, m, bit), kept: block(m, r, bit) })
            total += price
            cables.push([x, y])
            yield draw(['half', 'across', 'pair'], r - l > 2 ? `Going down both groups together ${ends.length === 1 ? 'leads to one pair' : `leads to ${ends.length} pairs: ${ends.slice(0, 4).map(([i, j]) => `${a[i]}-${a[j]} for ${a[i] ^ a[j]}`).join(', ')}`}. ${ends.length === 1 ? `${a[x]}-${a[y]} costs ${price}.` : `Take ${price}.`}` : `${a[x]} and ${a[y]} are parted at the digit worth ${worth}. The cable costs ${price}.`, { total, worth }, { now: [x, y].flatMap((i) => range(0, width).map((c) => [i, c])) }, [[x, y]])
          }
          yield* connect(l, m, bit - 1)
          yield* connect(m, r, bit - 1)
        }
        yield* connect(0, n, 29)
        yield draw('end', `${n === 1 ? 'A single lamp needs no cable.' : 'No group is left to be halved.'} The price is ${total}.`, { total })
        return total
      },
      code: {
        python: `
from bisect import bisect_left


def cheapest_cables(addresses):
    a = sorted(addresses)                            #@ sort

    def first_one(l, r, bit):  # where the lamps with a 1 begin, from l up to r
        return bisect_left(a, (a[l] >> bit | 1) << bit, l, r)

    def closest(l, m, p, r, bit):  # the cheapest cable from a[l:m] to a[p:r]
        if bit < 0 or (m - l == 1 and r - p == 1):
            return a[l] ^ a[p]                       #@ pair
        s, t = first_one(l, m, bit), first_one(p, r, bit)
        best = float("inf")
        if l < s and p < t:
            best = closest(l, s, p, t, bit - 1)
        if s < m and t < r:
            best = min(best, closest(s, m, t, r, bit - 1))
        return best if best < float("inf") else closest(l, m, p, r, bit - 1)

    def connect(l, r, bit):
        if r - l < 2 or bit < 0:
            return 0
        m = first_one(l, r, bit)                     #@ half
        total = 0
        if l < m < r:
            total = closest(l, m, m, r, bit - 1)     #@ across
        return total + connect(l, m, bit - 1) + connect(m, r, bit - 1)

    return connect(0, len(a), 29)                    #@ end
`,
        js: `
function cheapestCables(addresses) {
  const a = [...addresses].sort((x, y) => x - y);    //@ sort

  // Where the lamps with a 1 begin, from l up to r
  function firstOne(l, r, bit) {
    while (l < r) {
      const mid = (l + r) >> 1;
      if ((a[mid] >> bit) & 1) r = mid;
      else l = mid + 1;
    }
    return l;
  }

  // The cheapest cable from the places l to m - 1 to the places p to r - 1
  function closest(l, m, p, r, bit) {
    if (bit < 0 || (m - l === 1 && r - p === 1)) {
      return a[l] ^ a[p];                            //@ pair
    }
    const s = firstOne(l, m, bit), t = firstOne(p, r, bit);
    let best = Infinity;
    if (l < s && p < t) best = closest(l, s, p, t, bit - 1);
    if (s < m && t < r) best = Math.min(best, closest(s, m, t, r, bit - 1));
    return best < Infinity ? best : closest(l, m, p, r, bit - 1);
  }

  function connect(l, r, bit) {
    if (r - l < 2 || bit < 0) return 0;
    const m = firstOne(l, r, bit);                   //@ half
    let total = 0;
    if (l < m && m < r) {
      total = closest(l, m, m, r, bit - 1);          //@ across
    }
    return total + connect(l, m, bit - 1) + connect(m, r, bit - 1);
  }

  return connect(0, a.length, 29);                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] a;

  // Where the lamps with a 1 begin, from l up to r
  static int firstOne(int l, int r, int bit) {
    while (l < r) {
      int mid = (l + r) >> 1;
      if ((a[mid] >> bit & 1) == 1) r = mid;
      else l = mid + 1;
    }
    return l;
  }

  // The cheapest cable from the places l to m - 1 to the places p to r - 1
  static int closest(int l, int m, int p, int r, int bit) {
    if (bit < 0 || (m - l == 1 && r - p == 1)) {
      return a[l] ^ a[p];                            //@ pair
    }
    int s = firstOne(l, m, bit), t = firstOne(p, r, bit);
    int best = Integer.MAX_VALUE;
    if (l < s && p < t) best = closest(l, s, p, t, bit - 1);
    if (s < m && t < r) best = Math.min(best, closest(s, m, t, r, bit - 1));
    return best < Integer.MAX_VALUE ? best : closest(l, m, p, r, bit - 1);
  }

  static long connect(int l, int r, int bit) {
    if (r - l < 2 || bit < 0) return 0;
    int m = firstOne(l, r, bit);                     //@ half
    long total = 0;
    if (l < m && m < r) {
      total = closest(l, m, m, r, bit - 1);          //@ across
    }
    return total + connect(l, m, bit - 1) + connect(m, r, bit - 1);
  }

  static long cheapestCables(int[] addresses) {
    a = addresses.clone();
    Arrays.sort(a);                                  //@ sort
    return connect(0, a.length, 29);                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> a;

// Where the lamps with a 1 begin, from l up to r
int firstOne(int l, int r, int bit) {
  while (l < r) {
    int mid = (l + r) >> 1;
    if (a[mid] >> bit & 1) r = mid;
    else l = mid + 1;
  }
  return l;
}

// The cheapest cable from the places l to m - 1 to the places p to r - 1
int closest(int l, int m, int p, int r, int bit) {
  if (bit < 0 || (m - l == 1 && r - p == 1)) {
    return a[l] ^ a[p];                              //@ pair
  }
  int s = firstOne(l, m, bit), t = firstOne(p, r, bit);
  int best = INT_MAX;
  if (l < s && p < t) best = closest(l, s, p, t, bit - 1);
  if (s < m && t < r) best = min(best, closest(s, m, t, r, bit - 1));
  return best < INT_MAX ? best : closest(l, m, p, r, bit - 1);
}

long long connect(int l, int r, int bit) {
  if (r - l < 2 || bit < 0) return 0;
  int m = firstOne(l, r, bit);                       //@ half
  long long total = 0;
  if (l < m && m < r) {
    total = closest(l, m, m, r, bit - 1);            //@ across
  }
  return total + connect(l, m, bit - 1) + connect(m, r, bit - 1);
}

long long cheapestCables(const vector<int>& addresses) {
  a = addresses;
  sort(a.begin(), a.end());                          //@ sort
  return connect(0, a.size(), 29);                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Joins neighbours in the sorted list', js: `
function cheapestCables(addresses) {
  const a = [...addresses].sort((x, y) => x - y);
  let total = 0;
  for (let i = 1; i < a.length; i++) total += a[i - 1] ^ a[i];
  return total;
}
` },
    { name: 'Joins each lamp to its cheapest partner only', js: `
function cheapestCables(addresses) {
  const a = [...addresses].sort((x, y) => x - y), chosen = new Set();
  a.forEach((x, i) => {
    let best = -1;
    for (let j = Math.max(0, i - 2000); j < Math.min(a.length, i + 2000); j++) if (j !== i && (best < 0 || (x ^ a[j]) < (x ^ a[best]))) best = j;
    if (best >= 0) chosen.add(Math.min(i, best) * a.length + Math.max(i, best));
  });
  let total = 0;
  for (const c of chosen) total += a[c % a.length] ^ a[Math.floor(c / a.length)];
  return total;
}
` },
    { name: 'Hangs each new lamp on an earlier one', js: `
function cheapestCables(addresses) {
  let total = 0;
  for (let i = 1; i < addresses.length; i++) {
    let best = Infinity;
    for (let j = 0; j < i; j++) best = Math.min(best, addresses[i] ^ addresses[j]);
    total += best;
  }
  return total;
}
` },
    { name: 'Goes down only where both have a 0', js: changed('if (l < s && p < t) return closest(l, s, p, t, bit - 1); if (s < m && t < r) return closest(s, m, t, r, bit - 1); return closest(l, m, p, r, bit - 1);') },
    { name: 'Looks for a partner for the first lamp only', js: changed('if (!((a[l] >> bit) & 1)) return p < t ? closest(l, m, p, t, bit - 1) : closest(l, m, p, r, bit - 1); return t < r ? closest(l, m, t, r, bit - 1) : closest(l, m, p, r, bit - 1);') },
  ],
  mistakes: [
    { title: 'Joining neighbours in the sorted list', text: 'Two numbers side by side can differ in all their digits, such as 31 and 32. Sorting puts lamps with the same first digits together, but the cheapest cable between two groups may start anywhere in them.', wrong: 'Joins neighbours in the sorted list', shows: { addresses: [31, 32, 0] } },
    { title: 'Following one digit only', text: 'If both groups have a 0 and both have a 1 at the next digit, there are two candidates. Here 2 and 8 differ by 10, but 5 and 13 only by 8.', wrong: 'Goes down only where both have a 0', shows: { addresses: [2, 5, 8, 13] } },
    { title: 'Thinking that everybody has a partner now', text: 'If each lamp gets its cheapest cable, small groups come out, and nothing joins them. Each group then needs another cable to the others, and so on.', wrong: 'Joins each lamp to its cheapest partner only', shows: { addresses: [9, 50, 8, 51] } },
    { title: 'Hanging each lamp on one that came earlier', text: 'The list has no useful order. A lamp that comes late may be the bridge that an early one needed.', wrong: 'Hangs each new lamp on an earlier one', shows: { addresses: [4, 3, 7] } },
  ],
  questions: [
    { q: 'Where is the tree of digits that books draw for this?', a: 'It is there without being built. Each block of the sorted list is one point of that tree, and the place found by halving parts it into its two children. This saves the memory for up to 2.4 million points.' },
    { q: 'Is a function that calls itself dangerous here?', a: 'No. Each call goes one digit lower, and there are 30 digits. So at most about 60 calls are open at once, no matter how many lamps there are.' },
    { q: 'What does a repeated address change?', a: 'Nothing. Its cables cost 0, and such a block is never halved, because no digit differs. You may remove repeated addresses first or leave them in.' },
    { q: 'Could I find the dearest network in the same way?', a: 'No. For the dearest one the cables between the groups are the good ones, and many of them are wanted, so the two halves are no longer separate questions. That is another problem.' },
    { q: 'Why not compare each lamp of the smaller group alone?', a: 'That is right as well, and it is how most people write it with a tree of digits. It costs up to 30 looks for each lamp at each digit, and in our measurement it took about twice as long.' },
  ],
  related: ['largest-xor-of-two-numbers', 'cheapest-network-that-connects-all', 'count-pairs-with-small-xor', 'second-cheapest-network'],
}
