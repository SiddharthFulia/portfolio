const P = 99991
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const choose = (n, k) => { if (k < 0 || k > n) return 0; let out = 1; for (let i = 1; i <= k; i++) out = (out * (n + 1 - i)) / i; return out }
/** The sum behind it: 2 of 6 places are (6 · 5) / (2 · 1) */
const sumFor = (n, k) => `(${range(0, k).map((i) => n - i).join(' · ')}) / (${range(0, k).map((i) => k - i).join(' · ')})`
const spaced = (order) => [...order].join(' ')
const leadsOf = (order) => { let lead = 0; return [...order].map((c) => (lead += c === 'L' ? 1 : -1)) }
const firstTie = (order) => leadsOf(order).indexOf(0) + 1
const swapped = (order, upTo) => [...order].map((c, i) => (i < upTo ? (c === 'L' ? 'Z' : 'L') : c)).join('')
const orders = (n) => `${n} ${n === 1 ? 'order' : 'orders'}`
const slips = (n) => `${n} ${n === 1 ? 'slip' : 'slips'}`
// The lead as a walk: a line for each lead from `high` to `low`, a column for each slip.
// walks: [[order, tone, first slip, last slip], …], a later one lies over an earlier one
function board(walks, high, low, wide) {
  const rows = range(0, high - low + 1).map(() => range(0, wide).map(() => '')), look = new Map(low <= 0 ? range(0, wide).map((c) => [`${high},${c}`, 'kept']) : [])
  for (const [order, tone, a = 0, b = order.length - 1] of walks) leadsOf(order).forEach((lead, c) => { if (c < a || c > b) return; rows[high - lead][c] = order[c]; look.set(`${high - lead},${c}`, typeof tone === 'function' ? tone(order[c], c) : tone) })
  const tone = {}
  for (const [at, t] of look) if (t) (tone[t] ??= []).push(at.split(',').map(Number))
  return { rows, left: range(0, high - low + 1).map((r) => (high - r === 0 ? 'tie' : high - r > 0 ? `+${high - r}` : `${high - r}`)), top: range(1, wide + 1), tone }
}

export default {
  rank: 753,
  title: 'Always ahead while counting votes',
  known: ['ballot problem', 'reflection principle'],
  also: ["bertrand's ballot theorem", 'lattice paths that stay above the diagonal', 'andre reflection', 'catalan numbers by mirroring'],
  level: 'medium',
  sections: ['dp-advanced'],
  tags: ['combinations', 'counting', 'dynamic programming', 'remainders'],
  topics: [],
  about: 'The winner of a vote is known. In how many orders can the slips be read out so that the winner is ahead all the time?',

  task: [
    'A class votes on its trip: to the lake or to the zoo. `lake` slips are for the lake and `zoo` slips for the zoo, and the lake has more. The slips are taken out of the box and read out one by one.',
    'In how many orders is the lake ahead after every single slip, from the first to the last? A tie is not ahead. Slips with the same vote look alike, so only the order of the votes counts. Return the rest that this number leaves when it is divided by the prime number 99,991.',
  ],
  call: {
    name: 'alwaysAhead',
    takes: {
      lake: { type: 'int', label: 'Votes for the lake', min: 1, max: 30000, most: 5 },
      zoo: { type: 'int', label: 'Votes for the zoo', min: 0, max: 29999, most: 3 },
    },
    gives: 'int',
    valid: ({ lake, zoo }) => (zoo >= lake ? 'The lake has to have more votes than the zoo.' : undefined),
  },
  examples: [
    { in: { lake: 4, zoo: 2 }, out: 5, why: 'With L for the lake and Z for the zoo: LLLLZZ, LLLZLZ, LLLZZL, LLZLLZ and LLZLZL. The other 10 of the 15 orders have a tie somewhere.' },
    { in: { lake: 3, zoo: 1 }, out: 2, why: 'LLLZ and LLZL. In LZLL there is a tie after two slips, and ZLLL begins with the zoo.' },
    { in: { lake: 5, zoo: 3 }, out: 14, why: 'The 3 Z can take 3 of the 8 places in 8 · 7 · 6 / 6 = 56 ways. In a quarter of these orders the lake is never caught.' },
    { in: { lake: 2, zoo: 0 }, out: 1, why: 'There is only one order, LL.' },
  ],
  limits: [
    { is: 'Up to 30,000 votes for the lake, up to 29,999 for the zoo', so: 'A table with a place for each score, such as 17 to 12, would have 450 million places.' },
    { is: 'Rests by the prime number 99,991', so: 'It is larger than the number of all slips. So every divisor that comes up has an inverse.', met: ({ lake, zoo }) => choose(lake + zoo, zoo) > 99991 },
  ],
  hints: [
    'Counting all orders is easy. Which ones have to be taken off? Those that begin with the zoo are clear. What about the others?',
    'A bad order that begins with the lake comes to a tie at some time. How many slips of each kind have been read when that happens for the first time?',
    'Swap lake and zoo in all slips up to the first tie, and leave the rest as it is. With whom does the new order begin? Can you find the way back from it?',
  ],
  asks: {
    views: { count: { type: 'grid', label: 'slips and lead of the lake after each one' } },
    *steps() {
      const draw = (say, order, tone, n = 6) => ({ say, count: { rows: [[...order], leadsOf(order).map((x, i) => (i < n ? x : ''))], left: ['slip', 'lead'], top: range(1, 7), tone } })
      yield draw('Four slips are for the lake (L) and two for the zoo (Z). They are read out one by one, here in the order L L Z L Z L.', 'LLZLZL', { now: range(0, 6).map((c) => [0, c]) }, 0)
      yield draw('The lead of the lake is 1, 2, 1, 2, 1, 2. It is ahead after every slip, so this order counts.', 'LLZLZL', { good: range(0, 6).map((c) => [1, c]) })
      yield draw('Here the score is 2 to 2 after four slips. A tie is not ahead, so this order does not count.', 'LLZZLL', { bad: [[1, 3]] })
      yield draw('Here the first slip is for the zoo, and the lake is behind at once. This one does not count either.', 'ZLLLLZ', { bad: [[1, 0], [1, 1]] })
      yield draw('There are 15 orders, and in 5 of them the lake is ahead all the time. Return 5. Of larger numbers return the rest by 99,991.', 'LLZLZL', { good: range(0, 6).map((c) => [1, c]) })
    },
  },
  cases: [
    { name: 'One slip', in: { lake: 1, zoo: 0 } },
    { name: 'Two to one', in: { lake: 2, zoo: 1 } },
    { name: 'One more than the other', in: { lake: 5, zoo: 4 } },
    { name: 'A single vote against', in: { lake: 9, zoo: 1 } },
    { name: 'All for the lake', in: { lake: 40, zoo: 0 } },
    { name: 'A narrow win', in: { lake: 9, zoo: 8 } },
    { name: 'The number has six digits', in: { lake: 13, zoo: 10 } },
  ],
  large: [14, 1000, 30000],
  random(r, n) {
    const lake = n ? r.int(n - (n >> 2), n) : r.int(1, 5)
    return { lake, zoo: n ? r.int(n >> 1, lake - 1) : r.int(0, Math.min(3, lake - 1)) }
  },
  worst: (n) => ({ lake: n, zoo: n - 1 }),

  approaches: [
    {
      id: 'read-every-order',
      name: 'Read out the slips in every order',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'n is the number of all slips. Each slip can be L or Z, and every good order is read to its end. For 30 to 20 votes these are 9 trillion orders.',
      idea: [
        'Keep the score. The next slip is an L, if one is left, or a Z, if one is left. Try both and add up what they give.',
        'As soon as there is a tie, stop: whatever follows, this order is lost. When all slips are read without a tie, one more order counts.',
      ],
      right: 'Two orders differ at some slip, and there the two tries part. So each order is read at most once. An order is given up only at a tie, and such an order does not count.',
      use: 'For up to about 25 slips, or to see the orders themselves.',
      views: { walk: { type: 'grid', label: 'lead of the lake after each slip' }, found: { type: 'items', label: 'orders that count' } },
      *steps({ lake, zoo }) {
        const n = lake + zoo, found = []
        const draw = (walks, tone = {}) => ({ walk: board(walks, lake, 0, n), found: { cells: found, tone } })
        yield { at: 'start', say: `${lake} times L${zoo ? ` and ${zoo} times Z` : ' and no Z'}. Each L lifts the lead by one, each Z lowers it. The line of the tie must not be touched.`, vars: { found: 0 }, ...draw([]) }
        function* read(order, l, z) {
          if (l + z && l === z) {
            yield { at: 'tie', say: `${spaced(order)}: the score is ${l} to ${z}. A tie, so stop here.`, vars: { found: found.length }, ...draw([[order, 'pair'], [order, 'bad', order.length - 1]]) }
            return
          }
          if (l + z === n) {
            found.push(order)
            yield { at: 'full', say: `${spaced(order)}: all slips are read, and the lake was ahead all the time. ${found.length === 1 ? 'That is the first order that counts.' : `That makes ${orders(found.length)}.`}`, vars: { found: found.length }, ...draw([[order, 'good']], { now: [found.length - 1] }) }
            return
          }
          if (l < lake) yield* read(`${order}L`, l + 1, z)
          if (z < zoo && l + z) yield* read(`${order}Z`, l, z + 1)
        }
        yield* read('', 0, 0)
        yield { at: 'end', say: `${zoo ? 'An order that begins with Z is lost at once. ' : ''}So ${orders(found.length)} ${found.length === 1 ? 'counts' : 'count'}.`, vars: { found: found.length }, ...draw([]) }
        return found.length % P
      },
      code: {
        python: `
def always_ahead(lake, zoo):
    def read(l, z):
        if l == lake and z == zoo:
            return 1                         #@ full
        ways = 0
        if l < lake:
            ways += read(l + 1, z)
        if z < zoo and z + 1 < l:            #@ tie
            ways += read(l, z + 1)
        return ways

    ways = read(1, 0)                        #@ start
    return ways % 99991                      #@ end
`,
        js: `
function alwaysAhead(lake, zoo) {
  function read(l, z) {
    if (l === lake && z === zoo) return 1;   //@ full
    let ways = 0;
    if (l < lake) ways += read(l + 1, z);
    if (z < zoo && z + 1 < l) {              //@ tie
      ways += read(l, z + 1);
    }
    return ways;
  }

  const ways = read(1, 0);                   //@ start
  return ways % 99991;                       //@ end
}
`,
        java: `
class Solution {
  static long read(int l, int z, int lake, int zoo) {
    if (l == lake && z == zoo) return 1;     //@ full
    long ways = 0;
    if (l < lake) ways += read(l + 1, z, lake, zoo);
    if (z < zoo && z + 1 < l) {              //@ tie
      ways += read(l, z + 1, lake, zoo);
    }
    return ways;
  }

  static int alwaysAhead(int lake, int zoo) {
    long ways = read(1, 0, lake, zoo);       //@ start
    return (int) (ways % 99991);             //@ end
  }
}
`,
        cpp: `
long long readOn(int l, int z, int lake, int zoo) {
  if (l == lake && z == zoo) return 1;       //@ full
  long long ways = 0;
  if (l < lake) ways += readOn(l + 1, z, lake, zoo);
  if (z < zoo && z + 1 < l) {                //@ tie
    ways += readOn(l, z + 1, lake, zoo);
  }
  return ways;
}

int alwaysAhead(int lake, int zoo) {
  long long ways = readOn(1, 0, lake, zoo);  //@ start
  return ways % 99991;                       //@ end
}
`,
      },
    },
    {
      id: 'a-number-for-each-score',
      name: 'Write a number on each score',
      time: 'O(a · b)', space: 'O(a)',
      cost: 'a are the votes for the lake, b those for the zoo. One addition for each score in which the lake is ahead. For 30,000 to 29,999 votes these are 450 million.',
      idea: [
        'Many orders come to the same score, and from there on it does not matter how they got there. So write on each score, such as 3 to 1, in how many good orders it is reached.',
        'The last slip before 3 to 1 was either an L, and the score was 2 to 1, or it was a Z, and the score was 3 to 0. Add up the numbers of these two scores. A tie gets a 0, because no good order goes through it.',
      ],
      right: 'The last slip is an L or a Z and never both, so the two numbers together count every order once. A score with a tie or with the zoo ahead has the number 0, and so all orders that go through it drop out by themselves.',
      use: 'When the rule is another one, such as “never more than 5 ahead”: any score can be forbidden in the table by giving it a 0.',
      views: { table: { type: 'grid', label: 'votes for the lake across, for the zoo down' } },
      *steps({ lake, zoo }) {
        const rows = range(0, zoo + 1).map(() => range(0, lake + 1).map(() => '')), top = range(0, lake + 1), left = top.slice(0, zoo + 1).map((z) => `${z} Z`), out = []
        const draw = (tone) => ({ table: { rows, top, left, tone: { bad: out, ...tone } } })
        top.forEach((l) => { rows[0][l] = 1 })
        yield { at: 'first', say: 'As long as no Z was read, there is only one order for each score: L, L L, L L L and so on. So the first line has a 1 everywhere.', vars: { z: 0 }, ...draw({ now: top.map((l) => [0, l]) }) }
        for (let z = 1; z <= zoo; z++) {
          for (let l = 0; l < z; l++) out.push([z, l])
          rows[z][z] = 0
          yield { at: 'tie', say: `${slips(z)} for the zoo. A score of ${z} to ${z} is a tie, so it gets a 0. ${z === 1 ? 'Left of it the zoo would be ahead.' : 'All scores on its left are lost too.'}`, vars: { z }, ...draw({ now: [[z, z]] }) }
          out.push([z, z])
          for (let l = z + 1; l <= lake; l++) {
            rows[z][l] = rows[z - 1][l] + rows[z][l - 1]
            yield { at: 'add', say: `${l} to ${z}: the last slip was a Z (${rows[z - 1][l]}, above) or an L (${rows[z][l - 1]}, on the left). That makes ${rows[z][l]}.`, vars: { z, l }, ...draw({ pair: [[z - 1, l]].concat(l - 1 > z ? [[z, l - 1]] : []), now: [[z, l]] }) }
          }
        }
        yield { at: 'end', say: `The final score is ${lake} to ${zoo}. ${orders(rows[zoo][lake])} ${rows[zoo][lake] === 1 ? 'leads' : 'lead'} there without a tie.`, vars: { z: zoo }, ...draw({ good: [[zoo, lake]] }) }
        return rows[zoo][lake] % P
      },
      code: {
        python: `
P = 99991

def always_ahead(lake, zoo):
    ways = [1] * (lake + 1)                  #@ first
    for z in range(1, zoo + 1):
        ways[z] = 0                          #@ tie
        for l in range(z + 1, lake + 1):
            ways[l] = (ways[l] + ways[l - 1]) % P   #@ add
    return ways[lake]                        #@ end
`,
        js: `
const P = 99991;

function alwaysAhead(lake, zoo) {
  const ways = new Array(lake + 1).fill(1);  //@ first
  for (let z = 1; z <= zoo; z++) {
    ways[z] = 0;                             //@ tie
    for (let l = z + 1; l <= lake; l++) {
      ways[l] = (ways[l] + ways[l - 1]) % P;   //@ add
    }
  }
  return ways[lake];                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int P = 99991;

  static int alwaysAhead(int lake, int zoo) {
    int[] ways = new int[lake + 1];
    Arrays.fill(ways, 1);                    //@ first
    for (int z = 1; z <= zoo; z++) {
      ways[z] = 0;                           //@ tie
      for (int l = z + 1; l <= lake; l++) {
        ways[l] = (ways[l] + ways[l - 1]) % P;   //@ add
      }
    }
    return ways[lake];                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 99991;

int alwaysAhead(int lake, int zoo) {
  vector<int> ways(lake + 1, 1);             //@ first
  for (int z = 1; z <= zoo; z++) {
    ways[z] = 0;                             //@ tie
    for (int l = z + 1; l <= lake; l++) {
      ways[l] = (ways[l] + ways[l - 1]) % P;   //@ add
    }
  }
  return ways[lake];                         //@ end
}
`,
      },
    },
    {
      id: 'mirror-up-to-the-first-tie',
      name: 'Mirror the bad orders up to the first tie',
      time: 'O(a + b + log P)', space: 'O(1)',
      cost: 'Two times a product with one factor for each vote, and two powers with about 17 rounds of squaring each.',
      idea: [
        'Take all orders and subtract the bad ones. Which are bad? All that begin with the zoo, because the lake is behind at once. And those that begin with the lake and come to a tie later. How many of the second kind are there?',
        'Look at such an order up to its first tie. Just as many L as Z have been read until then. Swap them in this part: each L becomes a Z and each Z an L. The numbers of L and Z stay the same, but now the order begins with the zoo.',
        'It works the other way round as well. Whoever begins with the zoo has to come to a tie, because the lake wins in the end. So both kinds have the same number, and it is enough to count the first: put a Z in front and mix the other slips. The answer is all orders minus two times this number.',
      ],
      right: [
        'Swapping does not move the first tie. Before it the lead was above 0 all the time, and afterwards it is below 0 all the time, by the same amounts. So swapping a second time up to the first tie gives the old order back. Each bad order that begins with the lake has its own partner that begins with the zoo, and no partner is left over.',
        'The number of ways to mix 4 L and 2 Z is the number of ways to choose the 2 places of the Z among 6: 6 · 5 one after the other, divided by the 2 · 1 orders of the same two. In the code `up` is the first product and `down` the second. With rests, the division becomes a multiplication by the inverse, the divisor to the power of `P - 2`.',
      ],
      use: 'When a walk goes up and down by one and must not touch a line. Rows of brackets that are closed in the right order are counted in the same way.',
      views: { walk: { type: 'grid', label: 'lead of the lake after each slip' } },
      *steps({ lake, zoo }) {
        const n = lake + zoo, every = choose(n, zoo), zooFirst = zoo ? choose(n - 1, lake) : 0
        const one = zoo > 1 ? `LLZZ${'L'.repeat(lake - 2)}${'Z'.repeat(zoo - 2)}` : `LZ${'L'.repeat(lake - 1)}`, t1 = firstTie(one), oneBack = swapped(one, t1)
        const ahead = `L${'LZ'.repeat(zoo)}${'L'.repeat(lake - 1 - zoo)}`, leads = (zoo ? [one, oneBack, ahead] : [ahead]).flatMap(leadsOf), high = Math.max(...leads), low = Math.min(0, ...leads)
        const draw = (...walks) => ({ walk: board(walks, high, low, n) })
        if (zoo) {
          yield { at: [], say: `A bad order that begins with the lake: ${spaced(one)}. Each L goes one up, each Z one down. After ${t1} slips the walk is on the line of the tie for the first time.`, vars: {}, ...draw([one, 'pair', 0, t1 - 1], [one, '', t1], [one, 'bad', t1 - 1, t1 - 1]) }
          yield { at: [], say: `Up to there ${t1 / 2} L and ${t1 / 2} Z were read. Swap them: each L becomes a Z, each Z an L. That mirrors this part of the walk at the line of the tie.`, vars: {}, ...draw([one, 'pair', 0, t1 - 1], [one, '', t1], [oneBack, 'now', 0, t1 - 1]) }
          yield { at: [], say: `Behind the tie nothing changes. So the new order is made of the same slips: ${spaced(oneBack)}. And it begins with the zoo.`, vars: {}, ...draw([one, 'gone', 0, t1 - 1], [oneBack, 'now']) }
          yield { at: [], say: `Now the way back. The lake is behind at first, but it wins in the end. So every order that begins with the zoo has a first tie, and here it comes after ${t1} slips again.`, vars: {}, ...draw([oneBack, 'pair', 0, t1 - 1], [oneBack, '', t1], [oneBack, 'bad', t1 - 1, t1 - 1]) }
          yield { at: [], say: `Swap up to there once more, and the old order is back: ${spaced(one)}. So the bad orders go in pairs, one of each kind, and both kinds have the same number.`, vars: {}, ...draw([oneBack, 'gone', 0, t1 - 1], [one, 'now']) }
        }
        yield { at: 'every', say: zoo ? `Now count all orders. ${zoo === 1 ? `The Z can take any of the ${n} places, so these are ${every} ways.` : `The ${zoo} Z pick ${zoo} of the ${n} places, and the same ${zoo} can come in ${range(0, zoo).map((i) => zoo - i).join(' · ')} orders: ${sumFor(n, zoo)} = ${every} ways.`}` : 'There is no Z at all, so there is only 1 order.', vars: { every }, ...draw([ahead, (slip) => (slip === 'Z' || !zoo ? 'now' : '')]) }
        yield { at: 'first', say: zoo ? `Orders that begin with Z: the first slip is fixed. ${zoo === 1 ? 'The others are all L, so that is 1 way.' : zoo === 2 ? `The other Z can take any of the ${n - 1} places left, so these are ${zooFirst} ways.` : `The other ${zoo - 1} Z take ${zoo - 1} of the ${n - 1} places left: ${sumFor(n - 1, zoo - 1)} = ${zooFirst} ways.`}` : 'No order can begin with Z: 0.', vars: { every, zooFirst }, ...(zoo ? draw([oneBack, (_, c) => (c ? '' : 'now')]) : draw([ahead, 'now'])) }
        const left = every - 2 * zooFirst
        yield { at: 'end', say: `${every} - ${zooFirst} that begin with Z - ${zooFirst} that begin with L and come to a tie = ${left}. So the lake is always ahead in ${left} of the ${every} orders.`, vars: { every, zooFirst, left }, ...draw([ahead, 'good']) }
        return left % P
      },
      code: {
        python: `
P = 99991

def choose(n, k):
    up = down = 1
    for i in range(1, k + 1):
        up = up * (n + 1 - i) % P
        down = down * i % P
    return up * pow(down, P - 2, P) % P

def always_ahead(lake, zoo):
    every = choose(lake + zoo, zoo)          #@ every
    zoo_first = choose(lake + zoo - 1, lake)   #@ first
    return (every - 2 * zoo_first) % P       #@ end
`,
        js: `
const P = 99991;

function power(base, exponent) {
  let result = 1;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = result * base % P;
    base = base * base % P;
    exponent = Math.floor(exponent / 2);
  }
  return result;
}

function choose(n, k) {
  let up = 1, down = 1;
  for (let i = 1; i <= k; i++) {
    up = up * (n + 1 - i) % P;
    down = down * i % P;
  }
  return up * power(down, P - 2) % P;
}

function alwaysAhead(lake, zoo) {
  const every = choose(lake + zoo, zoo);     //@ every
  const zooFirst = choose(lake + zoo - 1, lake);   //@ first
  return (every + 2 * P - 2 * zooFirst) % P;   //@ end
}
`,
        java: `
class Solution {
  static final long P = 99991;

  static long power(long base, long exponent) {
    long result = 1;
    while (exponent > 0) {
      if (exponent % 2 == 1) result = result * base % P;
      base = base * base % P;
      exponent /= 2;
    }
    return result;
  }

  static long choose(int n, int k) {
    long up = 1, down = 1;
    for (int i = 1; i <= k; i++) {
      up = up * (n + 1 - i) % P;
      down = down * i % P;
    }
    return up * power(down, P - 2) % P;
  }

  static int alwaysAhead(int lake, int zoo) {
    long every = choose(lake + zoo, zoo);    //@ every
    long zooFirst = choose(lake + zoo - 1, lake);   //@ first
    return (int) ((every + 2 * P - 2 * zooFirst) % P);   //@ end
  }
}
`,
        cpp: `
const long long P = 99991;

long long power(long long base, long long exponent) {
  long long result = 1;
  while (exponent > 0) {
    if (exponent % 2 == 1) result = result * base % P;
    base = base * base % P;
    exponent /= 2;
  }
  return result;
}

long long choose(int n, int k) {
  long long up = 1, down = 1;
  for (int i = 1; i <= k; i++) {
    up = up * (n + 1 - i) % P;
    down = down * i % P;
  }
  return up * power(down, P - 2) % P;
}

int alwaysAhead(int lake, int zoo) {
  long long every = choose(lake + zoo, zoo);   //@ every
  long long zooFirst = choose(lake + zoo - 1, lake);   //@ first
  return (every + 2 * P - 2 * zooFirst) % P;   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts all orders, because the lake wins in the end anyway',
      js: `
function alwaysAhead(lake, zoo) {
  let row = [1];
  for (let i = 1; i <= lake + zoo; i++) row = Array.from({ length: Math.min(i, zoo) + 1 }, (_, j) => ((row[j] ?? 0) + (row[j - 1] ?? 0)) % 99991);
  return row[zoo];
}
`,
    },
    {
      name: 'Lets a tie pass as long as the zoo is never ahead',
      js: `
function alwaysAhead(lake, zoo) {
  const ways = new Array(lake + 1).fill(1);
  for (let z = 1; z <= zoo; z++) {
    ways[z - 1] = 0;
    for (let l = z; l <= lake; l++) ways[l] = (ways[l] + ways[l - 1]) % 99991;
  }
  return ways[lake];
}
`,
    },
    {
      name: 'Takes off only the orders that begin with the zoo',
      js: `
function alwaysAhead(lake, zoo) {
  let row = [1];
  for (let i = 1; i < lake + zoo; i++) row = Array.from({ length: Math.min(i, zoo) + 1 }, (_, j) => ((row[j] ?? 0) + (row[j - 1] ?? 0)) % 99991);
  return row[zoo];
}
`,
    },
    {
      name: 'Takes an order off once for every tie in it',
      js: `
function alwaysAhead(lake, zoo) {
  const rows = [[1]], P = 99991;
  for (let i = 1; i <= lake + zoo; i++) rows.push(Array.from({ length: i + 1 }, (_, j) => ((rows[i - 1][j] ?? 0) + (rows[i - 1][j - 1] ?? 0)) % P));
  let ways = rows[lake + zoo][zoo];
  for (let k = 1; k <= zoo; k++) ways = (ways + P - rows[2 * k][k] * rows[lake + zoo - 2 * k][zoo - k] % P) % P;
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the result', text: 'The lake wins 4 to 2 in all 15 orders, but in 10 of them it is behind or level for a while. A single slip for the zoo at the beginning is enough.', wrong: 'Counts all orders, because the lake wins in the end anyway', shows: { lake: 2, zoo: 1 } },
    { title: 'Letting a tie pass', text: 'Ahead means more votes, not as many. For 4 to 2 votes there are 9 orders in which the zoo is never ahead, and only 5 without a tie. That is another question with another answer.', wrong: 'Lets a tie pass as long as the zoo is never ahead', shows: { lake: 3, zoo: 1 } },
    { title: 'Forgetting the bad orders that begin well', text: 'L Z L L begins with the lake and is level after two slips. Orders of this kind are just as many as those that begin with the zoo, so the number has to be taken off twice.', wrong: 'Takes off only the orders that begin with the zoo', shows: { lake: 3, zoo: 1 } },
    { title: 'Counting every tie', text: 'L Z L Z L has two ties. Whoever adds up the orders for each possible tie takes this one off two times. Only the first tie is safe, because an order has just one of these.', wrong: 'Takes an order off once for every tie in it', shows: { lake: 3, zoo: 2 } },
    { title: 'A rest below 0', text: 'For 13 to 10 votes the rest of all orders is 44,165, and two times 97,456 are to be taken off. JavaScript, Java and C++ then give a rest below 0. Add `2 · P` before you take the rest. Python does it right by itself.' },
  ],
  questions: [
    { q: 'What share of all orders is it?', a: 'The lead divided by the number of slips. For 4 to 2 votes it is 2 of 6, a third. For 51 to 49 votes the winner is ahead all the time in only 2 of 100 orders, even though they win for certain.' },
    { q: 'Why swap only up to the first tie and not the whole order?', a: 'Up to the tie there are as many L as Z, so swapping them does not change the numbers. If you swap everything, the zoo has 4 votes and the lake 2, and that is an order of other slips.' },
    { q: 'What if a tie is allowed?', a: 'Give the lake one more vote and put it at the very beginning. A tie then becomes a lead of 1, and a lead of 1 is allowed. So the answer for 4 to 2 with ties is the one for 5 to 2 without ties: 9.' },
    { q: 'What has this to do with rows of brackets?', a: 'An opening bracket is a vote for the lake, a closing one a vote for the zoo. A valid row has as many of both and is never below 0. With one more vote in front this is the question here: 5 to 4 votes give 14, the number of valid rows with four pairs.' },
    { q: 'Can I use this when a slip counts two votes?', a: 'No. The walk could then jump over the line without touching it, and there would be no tie at which to swap. In that case use the table with the scores.' },
  ],
  related: ['all-valid-rows-of-brackets', 'ways-through-a-grid', 'choose-k-of-n-with-a-remainder', 'how-many-search-trees-from-n-values'],
}
