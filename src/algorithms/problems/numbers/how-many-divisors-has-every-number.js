const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// The numbers 1 to n on top, one count below each
const table = (counts, tone) => ({ rows: [counts.map((c) => (c === null ? '' : c))], top: counts.map((_, i) => String(i + 1)), tone })

export default {
  rank: 382,
  title: 'How many divisors has every number',
  known: ['divisor function'],
  also: ['count divisors up to n', 'number of divisors sieve', 'divisor counts for a range'],
  level: 'medium',
  tags: ['maths', 'counting', 'primes'],
  topics: ['sieve'],
  about: 'Say for each number from 1 to n by how many numbers it can be divided, all of them in one go.',

  task: [
    'A farm packs eggs into boxes. All boxes of an order have the same size, and each one has to be full. An order of 6 eggs can go into boxes of 1, 2, 3 or 6, so there are 4 sizes that work.',
    'You get a number `n`. Work this out for all orders from 1 to `n` eggs, and return the list of the `n` counts: the first entry is for 1 egg, the last one for `n` eggs. In other words, how many divisors has each number?',
  ],
  call: {
    name: 'boxSizes',
    takes: { n: { type: 'int', label: 'Largest order', min: 1, max: 100000, most: 14 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 10 }, out: [1, 2, 2, 3, 2, 4, 2, 4, 3, 4], why: '4 eggs go into boxes of 1, 2 and 4: three sizes. 8 eggs go into 1, 2, 4 and 8, that is one more.' },
    { in: { n: 4 }, out: [1, 2, 2, 3], why: 'For 2 and 3 only one large box or single eggs work. With 4 there is also the box of 2, and it counts once.' },
    { in: { n: 1 }, out: [1], why: 'One egg, one box of size 1.' },
  ],
  limits: [
    { is: 'n from 1 to 100,000', so: 'Trying every size for every order is 5 billion divisions. All counts together are only 1,166,750.' },
  ],
  hints: [
    'For a single order there is a short way: sizes come in pairs, so you can stop at the root. What does that cost for all orders together?',
    'Turn the question around. Do not ask an order for its sizes, but a size for the orders it fits. Which orders does the box of 3 fit?',
    'The box of 3 fits every third order, and you can jump from one to the next without a single division.',
  ],
  asks: {
    views: { counts: { type: 'grid', label: 'order of so many eggs, and sizes that work' }, sizes: { type: 'set', label: 'boxes for the order in question' } },
    *steps({ n }) {
      const count = (k) => range(1, k + 1).filter((d) => k % d === 0), all = range(1, n + 1)
      const draw = (say, known, tone, cells = [], chips = {}) => ({ say, vars: { n }, counts: table(all.map((k) => (known.includes(k) ? count(k).length : null)), tone), sizes: { cells, tone: chips } })
      yield draw('n is 10, so there are ten orders: 1 egg, 2 eggs, and so on up to 10.', [], {})
      yield draw('6 eggs fill boxes of 1, 2, 3 or 6. Four sizes work, so 4 belongs under the 6.', [6], { now: [[0, 5]] }, count(6), { good: count(6) })
      yield draw('Boxes of 4 do not work for 6 eggs: one would be full and the second one half empty.', [6], { now: [[0, 5]] }, [1, 2, 3, 4, 6], { good: count(6), bad: [4] })
      yield draw('4 eggs can go into two boxes of 2. The size 2 counts once, so there are three sizes: 1, 2 and 4.', [4, 6], { now: [[0, 3]] }, count(4), { good: count(4) })
      yield draw('Return the counts for all ten orders as a list, beginning with the one for a single egg.', all, { good: all.map((_, i) => [0, i]) })
    },
  },
  cases: [
    { name: 'Two orders', in: { n: 2 } },
    { name: 'Up to the first square', in: { n: 5 } },
    { name: 'Up to 9, the square of 3', in: { n: 9 } },
    { name: 'Up to 12, with six divisors', in: { n: 12 } },
    { name: 'Up to 36', in: { n: 36 } },
    { name: 'Up to 200', in: { n: 200 } },
  ],
  large: [2000, 100000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 14) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'each-order-in-pairs',
      name: 'Search in pairs, order by order',
      time: 'O(n√n)', space: 'O(1)',
      cost: 'For an order of k eggs √k sizes are tried. For all orders up to 100,000 that adds up to about 21 million divisions.',
      idea: [
        'Take the orders one by one. If a size fits, the number of boxes is a size that fits as well: 12 eggs in boxes of 3 are 4 boxes, so boxes of 4 work too. Each find counts for two.',
        'The smaller one of the two is at most the root. So stop there. If both are equal, as with 3 boxes of 3, count only one.',
      ],
      right: 'Two sizes that belong together multiply to the number of eggs, so they cannot both be above the root. Every pair is therefore found by its smaller size, exactly once. A size that is its own partner is counted as one.',
      use: 'For a handful of numbers, or when they are far apart. For all numbers up to `n` there are faster ways.',
      views: { counts: { type: 'grid', label: 'eggs, and sizes that work' }, pairs: { type: 'grid', label: 'the pairs of the current order' } },
      *steps({ n }) {
        const counts = Array(n).fill(null)
        const draw = (at, say, tone, vars, pairs) => ({ at, say, vars, counts: table(counts, tone), pairs: { rows: [pairs.map((q) => q[0]), pairs.map((q) => q[1])], left: ['size', 'boxes'], tone: pairs.length ? { now: pairs.map((_, i) => [0, i]), pair: pairs.flatMap(([a, b], i) => (a === b ? [] : [[1, i]])), gone: pairs.flatMap(([a, b], i) => (a === b ? [[1, i]] : [])) } : {} } })
        for (let k = 1; k <= n; k++) {
          const pairs = range(1, k + 1).filter((d) => d * d <= k && k % d === 0).map((d) => [d, k / d]), square = pairs.some(([a, b]) => a === b)
          counts[k - 1] = 2 * pairs.length - (square ? 1 : 0)
          const root = Math.floor(Math.sqrt(k))
          yield draw(['size', ...(k > 1 ? ['two'] : []), ...(square ? ['root'] : [])], `${k}: ${root > 1 ? `try the sizes 1 to ${root}` : 'only the size 1 has to be tried'}. ${pairs.map(([a, b]) => `${a} · ${b}`).join(' and ')} fit${pairs.length === 1 ? 's' : ''}${square ? `, and ${root} is its own partner` : ''}. That makes ${counts[k - 1]}.`, { now: [[0, k - 1]] }, { k, count: counts[k - 1] }, pairs)
        }
        yield draw('end', `All ${n === 1 ? 'orders are' : `${n} orders are`} worked out, each one from the beginning again.`, { good: counts.map((_, i) => [0, i]) }, {}, [])
        return counts
      },
      code: {
        python: `
def box_sizes(n):
    counts = []
    for k in range(1, n + 1):
        count, size = 0, 1
        while size * size <= k:              #@ size
            if k % size == 0:
                if size * size == k:
                    count += 1               #@ root
                else:
                    count += 2               #@ two
            size += 1
        counts.append(count)
    return counts                            #@ end
`,
        js: `
function boxSizes(n) {
  const counts = [];
  for (let k = 1; k <= n; k++) {
    let count = 0;
    for (let size = 1; size * size <= k; size++) {   //@ size
      if (k % size !== 0) continue;
      if (size * size === k) count += 1;     //@ root
      else count += 2;                       //@ two
    }
    counts.push(count);
  }
  return counts;                             //@ end
}
`,
        java: `
class Solution {
  static int[] boxSizes(int n) {
    int[] counts = new int[n];
    for (int k = 1; k <= n; k++) {
      int count = 0;
      for (int size = 1; size * size <= k; size++) {   //@ size
        if (k % size != 0) continue;
        if (size * size == k) count += 1;    //@ root
        else count += 2;                     //@ two
      }
      counts[k - 1] = count;
    }
    return counts;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> boxSizes(int n) {
  vector<int> counts;
  for (int k = 1; k <= n; k++) {
    int found = 0;
    for (int size = 1; size * size <= k; size++) {   //@ size
      if (k % size != 0) continue;
      if (size * size == k) found += 1;      //@ root
      else found += 2;                       //@ two
    }
    counts.push_back(found);
  }
  return counts;                             //@ end
}
`,
      },
    },
    {
      id: 'sizes-visit-their-orders',
      name: 'Let every size visit its orders',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Size 1 makes n visits, size 2 half as many, size 3 a third. Together that is about n times the natural logarithm of n: 1,166,750 for 100,000.',
      idea: [
        'Most divisions of the first way end with a rest, and all that work is for nothing. Turn the loops around: take a size and go to all orders it fits. The box of 3 fits 3, 6, 9, 12 and so on, always 3 further.',
        'At each stop add 1 to the count. When every size has made its tour, each order has one mark from each size that fits.',
      ],
      right: 'A size fits an order exactly when the order is a multiple of the size, and the tour stops at every multiple once. So an order gets one mark for each of its divisors and none from any other size. The root needs no special care, because pairs play no part here.',
      use: 'The usual way when you need the counts of all numbers up to `n`. With a small change it adds up the divisors or lists them.',
      views: { counts: { type: 'grid', label: 'eggs, and sizes that have come by' } },
      *steps({ n }) {
        const counts = Array(n).fill(0)
        yield { at: 'begin', say: 'No size has come by yet, so every order begins with 0.', vars: { n }, counts: table(counts, {}) }
        for (let size = 1; size <= n; size++) {
          if (2 * size > n && size < n && size > 1) {
            for (let s = size; s <= n; s++) counts[s - 1]++
            yield { at: 'visit', say: `From ${size} on twice the size is already above ${n}. So the sizes ${size} to ${n} visit only their own order: 1 more for each.`, vars: { size: n }, counts: table(counts, { now: range(size - 1, n).map((i) => [0, i]) }) }
            break
          }
          const stops = range(1, Math.floor(n / size) + 1).map((i) => i * size)
          for (const k of stops) counts[k - 1]++
          yield { at: 'visit', say: `Boxes of ${size} fit ${size === 1 ? 'every order' : `the order${stops.length > 1 ? 's' : ''} ${listed(stops)}`}. ${stops.length > 1 ? 'Each of them gets' : 'It gets'} 1 more.`, vars: { size }, counts: table(counts, { now: stops.map((k) => [0, k - 1]) }) }
        }
        yield { at: 'end', say: `Every size has made its tour. The counts are final, and nothing was ever divided.`, vars: {}, counts: table(counts, { good: counts.map((_, i) => [0, i]) }) }
        return counts
      },
      code: {
        python: `
def box_sizes(n):
    counts = [0] * (n + 1)                   #@ begin
    for size in range(1, n + 1):
        for k in range(size, n + 1, size):
            counts[k] += 1                   #@ visit
    return counts[1:]                        #@ end
`,
        js: `
function boxSizes(n) {
  const counts = Array(n + 1).fill(0);       //@ begin
  for (let size = 1; size <= n; size++) {
    for (let k = size; k <= n; k += size) {
      counts[k]++;                           //@ visit
    }
  }
  return counts.slice(1);                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] boxSizes(int n) {
    int[] counts = new int[n + 1];           //@ begin
    for (int size = 1; size <= n; size++) {
      for (int k = size; k <= n; k += size) {
        counts[k]++;                         //@ visit
      }
    }
    return Arrays.copyOfRange(counts, 1, n + 1);   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> boxSizes(int n) {
  vector<int> counts(n + 1, 0);              //@ begin
  for (int size = 1; size <= n; size++) {
    for (int k = size; k <= n; k += size) {
      counts[k]++;                           //@ visit
    }
  }
  return vector<int>(counts.begin() + 1, counts.end());   //@ end
}
`,
      },
    },
    {
      id: 'from-a-smaller-number',
      name: 'Take the count from a smaller number',
      time: 'O(n log log n)', space: 'O(n)',
      cost: 'Marking the smallest primes takes n log log n steps, that is about 3n here. After that each number needs one division for each time its smallest prime is in it.',
      idea: [
        'Mark each number with its smallest prime first: 2 marks all even numbers, 3 marks what is left of its multiples, and so on.',
        'Now go up from 2. Take the smallest prime out of the number as often as it is in there. The rest is a smaller number, and its count is known already. 12 is 2 · 2 · 3: the rest is 3 with the divisors 1 and 3. Each of them can take none, one or two of the twos, so 12 has 2 · 3 divisors.',
      ],
      right: [
        'A divisor of `k` is made of two parts that do not influence each other: some of the copies of the prime `p`, and a divisor of the rest. If `p` is in `k` three times, there are four choices for the first part: none, one, two or three.',
        'The rest is not divisible by `p`, so no divisor is made in two ways. The count is the product of both numbers of choices. The rest is smaller than `k`, so its count is ready when it is needed.',
      ],
      use: 'When `n` goes into the millions, or when you need the smallest primes for other questions as well.',
      views: { primes: { type: 'grid', label: 'number, and its smallest prime' }, counts: { type: 'grid', label: 'number, and its divisors' } },
      *steps({ n }) {
        const prime = Array(n).fill(null), counts = Array(n).fill(null)
        counts[0] = 1
        const draw = (at, say, vars, one = {}, two = {}) => ({ at, say, vars, primes: table(prime, one), counts: table(counts, two) })
        yield draw('one', 'Wanted is one prime factor of each number. With it the count follows from a smaller number. Only the 1 has none: it has one divisor.', {}, {}, { now: [[0, 0]] })
        for (let p = 2; p <= n; p++) {
          if (prime[p - 1]) continue
          const fresh = range(1, Math.floor(n / p) + 1).map((i) => i * p).filter((k) => !prime[k - 1])
          for (const k of fresh) prime[k - 1] = p
          yield draw('mark', `${p} has no mark, so it is prime. Mark ${listed(fresh)} with ${p}${fresh.length > 1 ? '' : ', its other multiples are too large or marked already'}.`, { p }, { now: fresh.map((k) => [0, k - 1]) })
        }
        for (let k = 2; k <= n; k++) {
          const p = prime[k - 1]
          let rest = k, choices = 1
          while (rest % p === 0) { rest /= p; choices++ }
          counts[k - 1] = counts[rest - 1] * choices
          yield draw('count', `The ${p} is in ${k} ${['', 'once', 'twice', 'three times'][choices - 1] ?? `${choices - 1} times`}, so there are ${choices} choices. The rest is ${rest} with ${counts[rest - 1]} divisor${counts[rest - 1] === 1 ? '' : 's'}: ${counts[rest - 1]} · ${choices} is ${counts[k - 1]}.`, { k, p, rest }, { now: [[0, k - 1]] }, { pair: [[0, rest - 1]], now: [[0, k - 1]] })
        }
        yield draw('end', `The counts up to ${n} are complete, and no number was searched for its divisors.`, {}, {}, { good: counts.map((_, i) => [0, i]) })
        return counts
      },
      code: {
        python: `
def box_sizes(n):
    prime = [0] * (n + 1)
    for p in range(2, n + 1):
        if prime[p] == 0:
            for k in range(p, n + 1, p):
                if prime[k] == 0:
                    prime[k] = p             #@ mark
    counts = [0, 1] + [0] * (n - 1)          #@ one
    for k in range(2, n + 1):
        rest, choices = k, 1
        while rest % prime[k] == 0:
            rest //= prime[k]
            choices += 1
        counts[k] = counts[rest] * choices   #@ count
    return counts[1:]                        #@ end
`,
        js: `
function boxSizes(n) {
  const prime = Array(n + 1).fill(0);
  for (let p = 2; p <= n; p++) {
    if (prime[p] !== 0) continue;
    for (let k = p; k <= n; k += p) {
      if (prime[k] === 0) prime[k] = p;      //@ mark
    }
  }
  const counts = Array(n + 1).fill(0);
  counts[1] = 1;                             //@ one
  for (let k = 2; k <= n; k++) {
    let rest = k, choices = 1;
    while (rest % prime[k] === 0) {
      rest /= prime[k];
      choices++;
    }
    counts[k] = counts[rest] * choices;      //@ count
  }
  return counts.slice(1);                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] boxSizes(int n) {
    int[] prime = new int[n + 1];
    for (int p = 2; p <= n; p++) {
      if (prime[p] != 0) continue;
      for (int k = p; k <= n; k += p) {
        if (prime[k] == 0) prime[k] = p;     //@ mark
      }
    }
    int[] counts = new int[n + 1];
    counts[1] = 1;                           //@ one
    for (int k = 2; k <= n; k++) {
      int rest = k, choices = 1;
      while (rest % prime[k] == 0) {
        rest /= prime[k];
        choices++;
      }
      counts[k] = counts[rest] * choices;    //@ count
    }
    return Arrays.copyOfRange(counts, 1, n + 1);   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> boxSizes(int n) {
  vector<int> prime(n + 1, 0);
  for (int p = 2; p <= n; p++) {
    if (prime[p] != 0) continue;
    for (int k = p; k <= n; k += p) {
      if (prime[k] == 0) prime[k] = p;       //@ mark
    }
  }
  vector<int> counts(n + 1, 0);
  counts[1] = 1;                             //@ one
  for (int k = 2; k <= n; k++) {
    int rest = k, choices = 1;
    while (rest % prime[k] == 0) {
      rest /= prime[k];
      choices++;
    }
    counts[k] = counts[rest] * choices;      //@ count
  }
  return vector<int>(counts.begin() + 1, counts.end());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the root of a square number twice',
      js: `
function boxSizes(n) {
  const counts = [1];
  for (let k = 2; k <= n; k++) {
    let count = 2;
    for (let size = 2; size * size <= k; size++) if (k % size === 0) count += 2;
    counts.push(count);
  }
  return counts;
}
`,
    },
    {
      name: 'Sends out only the sizes up to the root of n',
      js: `
function boxSizes(n) {
  const counts = Array(n + 1).fill(0);
  for (let size = 1; size * size <= n; size++) {
    for (let k = size; k <= n; k += size) counts[k]++;
  }
  return counts.slice(1);
}
`,
    },
    {
      name: 'Doubles the count for every prime, also when it comes again',
      js: `
function boxSizes(n) {
  const counts = [];
  for (let k = 1; k <= n; k++) {
    let count = 1, rest = k;
    for (let p = 2; rest > 1; p++) while (rest % p === 0) { rest /= p; count *= 2; }
    counts.push(count);
  }
  return counts;
}
`,
    },
    {
      name: 'Overlooks that a prime can be in a number several times',
      js: `
function boxSizes(n) {
  const counts = [];
  for (let k = 1; k <= n; k++) {
    let count = 1, rest = k;
    for (let p = 2; rest > 1; p++) {
      if (rest % p === 0) count *= 2;
      while (rest % p === 0) rest /= p;
    }
    counts.push(count);
  }
  return counts;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the root twice', text: '9 is 3 · 3, but the size 3 is only one size. If every hit up to the root adds 2, all square numbers get one too many.', wrong: 'Counts the root of a square number twice', shows: { n: 4 } },
    { title: 'Stopping the tours at the root of n', text: 'Stopping at the root is right as long as each hit counts for two. On a tour each visit counts for one, so the large sizes have to go out themselves.', wrong: 'Sends out only the sizes up to the root of n', shows: { n: 10 } },
    { title: 'Doubling for a prime that is there already', text: 'The first 2 doubles the divisors, but the second one only adds some: 2 has 2 divisors, 4 has 3 and 8 has 4. A prime that is in the number three times multiplies by 4, not by 8.', wrong: 'Doubles the count for every prime, also when it comes again', shows: { n: 4 } },
    { title: 'Giving back an entry for 0', text: 'It is handy to let place `k` stand for the number `k`. But then the list has an entry for 0 in front, and it has to be cut off before you return it.' },
  ],
  questions: [
    { q: 'Why is n + n/2 + n/3 + … only about n log n?', a: 'Take the parts in groups: 1/3 and 1/4 are together less than 1, the four from 1/5 to 1/8 as well, and so are the next eight. Each group is twice as long as the one before, so there are only about log n groups.' },
    { q: 'How do I get the sum of the divisors instead of their number?', a: 'On each visit add `size` instead of 1. That gives the sum of all divisors for every number up to `n` in the same time.' },
    { q: 'Is this the same as the sieve for primes?', a: 'It is its big sister. The sieve sends out only the primes and crosses numbers out. Here every number goes on tour and the visits are counted. Numbers with exactly two visits are the primes.' },
    { q: 'Which number up to 100,000 has the most divisors?', a: '83,160 and 98,280 have 128 each. Both are products of many small primes: 83,160 is 2³ · 3³ · 5 · 7 · 11.' },
  ],
  related: ['all-divisors-of-a-number', 'smallest-prime-factor-of-every-number', 'all-primes-up-to-n'],
}
