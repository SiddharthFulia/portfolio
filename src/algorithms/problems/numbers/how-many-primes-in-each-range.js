const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const streets = (n) => (n === 1 ? '1 prime house' : n ? `${n} prime houses` : 'no prime house')
const some = (list) => (list.length > 6 ? `${list.slice(0, 5).join(', ')} and ${list.length - 5} more` : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)

// The questions as a small table, with the answers that are known so far.
const asked = (ranges, out, tone = {}) => ({ rows: ranges.map(([a, b], i) => [a, b, out[i] ?? '']), top: ['first', 'last', 'primes'], tone })
// The street in rows of ten.
function street(top, tones = {}) {
  const all = range(1, top + 1), rows = [], tone = {}
  for (let i = 0; i < top; i += 10) rows.push(all.slice(i, i + 10))
  for (const [name, list] of Object.entries(tones)) tone[name] = list.map((x) => [Math.floor((x - 1) / 10), (x - 1) % 10])
  return { rows, tone }
}

// Two lines that belong together, a name above and a value below, eight to a row. Tones go to the values.
function pairs(all, value, left, tones = {}) {
  const rows = [], tone = { gone: all.map((_, i) => [2 * Math.floor(i / 8), i % 8]) }
  for (let i = 0; i < all.length; i += 8) { const part = all.slice(i, i + 8); rows.push(part, part.map(value)) }
  for (const [name, list] of Object.entries(tones)) tone[name] = [...(tone[name] ?? []), ...list.map((x) => all.indexOf(x)).filter((i) => i >= 0).map((i) => [2 * Math.floor(i / 8) + 1, i % 8])]
  return { rows, left: rows.map((_, i) => left[i % 2]), tone }
}

export default {
  rank: 156,
  title: 'Count the primes in each range',
  known: ['prime counting with prefix sums', 'range queries on primes'],
  also: ['count primes between two numbers', 'sieve and running totals', 'primes in an interval'],
  level: 'easy',
  sections: ['binary-search', 'range-queries'],
  tags: ['primes', 'prefix sums', 'binary search'],
  topics: ['sieve', 'arrays'],
  about: 'Count the primes between two numbers, for thousands of pairs, with one sieve and one subtraction each.',

  task: [
    'In a long street the houses are numbered 1, 2, 3 and so on. For a street party every house whose number is prime gets a lamp. The street is looked after by many helpers, and `ranges` says for each one the first and the last house on their list. Both of these belong to it.',
    'Return a list with the number of lamps each helper needs. The lists of two helpers may overlap or be the same.',
  ],
  call: {
    name: 'countLamps',
    takes: { ranges: { type: 'int[][]', label: 'First and last houses', min: 1, max: 1000000, least: 1, upTo: 50000, wide: 2, most: 5 } },
    gives: 'int[]',
    valid({ ranges }) {
      if (ranges.some((r) => r.length !== 2)) return 'Each helper needs exactly two house numbers, the first and the last.'
      if (ranges.some(([first, last]) => first > last)) return 'The first house of a helper must not have a larger number than the last.'
    },
  },
  examples: [
    { in: { ranges: [[5, 13], [1, 10], [14, 16], [20, 29]] }, out: [4, 4, 0, 2], why: 'From 5 to 13 the primes are 5, 7, 11 and 13. Up to 10 they are 2, 3, 5 and 7. From 14 to 16 there is none, and from 20 to 29 there are 23 and 29.' },
    { in: { ranges: [[7, 7], [8, 8]] }, out: [1, 0], why: 'A list may consist of a single house. 7 is prime, 8 is not.' },
    { in: { ranges: [[1, 1], [2, 3]] }, out: [0, 2], why: '1 is not a prime number. 2 and 3 both are.' },
  ],
  limits: [
    { is: '1 to 50,000 helpers', so: 'Going through the houses of each one can take 50 billion steps. What was counted for one helper has to be of use for the others.' },
    { is: 'House numbers from 1 to 1,000,000', so: 'One sieve over a million numbers is done in a few milliseconds, in Python in a few tenths of a second.' },
  ],
  hints: [
    'Which work is done twice when two lists overlap?',
    'Say you know how many primes there are up to 13, and how many up to 4. What does that tell you about 5 to 13?',
    'Fill a table once that says for every number how many primes there are up to it. How many looks does each helper need then?',
  ],
  asks: {
    views: { street: { type: 'grid', label: 'the street' }, lists: { type: 'grid', label: 'the lists of the helpers' } },
    *steps({ ranges }) {
      const primes = (a, b) => range(a, b + 1).filter(isPrime)
      yield { say: 'Each row below is the list of one helper: first house, last house, and the number we look for.', street: street(30), lists: asked(ranges, []) }
      yield { say: 'The first helper has the houses 5 to 13. Both ends belong to the list.', street: street(30, { pair: range(5, 14) }), lists: asked(ranges, [], { now: [[0, 0], [0, 1]] }) }
      yield { say: 'Prime numbers among them are 5, 7, 11 and 13. So 4 lamps are needed.', street: street(30, { pair: range(5, 14).filter((x) => !isPrime(x)), good: primes(5, 13) }), lists: asked(ranges, [4], { good: [[0, 2]] }) }
      yield { say: 'The second list overlaps with the first. 5 and 7 count here again. The 1 is not prime.', street: street(30, { pair: range(1, 11).filter((x) => !isPrime(x)), good: primes(1, 10) }), lists: asked(ranges, [4, 4], { good: [[1, 2]] }) }
      yield { say: 'From 14 to 16 there is no prime at all, and from 20 to 29 there are two. The answer is 4, 4, 0, 2.', street: street(30, { good: primes(20, 29) }), lists: asked(ranges, [4, 4, 0, 2], { good: [[0, 2], [1, 2], [2, 2], [3, 2]] }) }
    },
  },
  cases: [
    { name: 'Only house number 1', in: { ranges: [[1, 1]] } },
    { name: 'The same list three times', in: { ranges: [[10, 20], [10, 20], [10, 20]] } },
    { name: 'Both ends are prime', in: { ranges: [[11, 29], [3, 5], [2, 2]] } },
    { name: 'No end is prime', in: { ranges: [[12, 28], [4, 6], [24, 28]] } },
    { name: 'Squares of primes', in: { ranges: [[9, 9], [25, 25], [49, 49], [121, 121]] } },
    { name: 'One list inside the other', in: { ranges: [[1, 60], [20, 40]] } },
    { name: 'The end of the street', in: { ranges: [[999983, 1000000], [999984, 1000000]] } },
    { name: 'The whole street', in: { ranges: [[1, 1000000]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const top = n ? 1000000 : 40
    return { ranges: r.list(n || r.int(1, 5), () => { const a = r.int(1, top), b = r.int(1, top); return [Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ ranges: Array.from({ length: n }, (_, i) => [1 + (i % 7), 1000000]) }),

  approaches: [
    {
      id: 'test-every-house',
      name: 'Test every house on every list',
      time: 'O(q · V√V)', space: 'O(1)',
      cost: 'q is the number of lists and V the largest house number. One list over the whole street takes 67 million divisions, and the next list begins from nothing.',
      growth: false,
      idea: ['Go through the houses of each list one by one. Test each number for being prime by trying divisors up to its root, and count those that pass.'],
      right: 'Each house on the list is tested exactly once and no other house is. A number without a divisor up to its root has none beyond it either, so the test is right, and so is the count.',
      use: 'For one or two short lists. It needs no table, so it also works when the numbers are huge but close together.',
      views: { lists: { type: 'grid', label: 'the lists of the helpers' }, houses: { type: 'row', label: 'houses of the current list, up to 10 of them' } },
      *steps({ ranges }) {
        const out = []
        for (const [i, [a, b]] of ranges.entries()) {
          const houses = range(a, b + 1), found = houses.filter(isPrime)
          if (houses.length > 10) {
            out.push(found.length)
            yield { at: found.length ? ['test', 'prime', 'done'] : ['test', 'done'], say: `The houses ${a} to ${b} are ${houses.length}. Testing each of them finds ${streets(found.length)}.`, vars: { first: a, last: b, count: found.length }, lists: asked(ranges, out, { good: [[i, 2]] }), houses: { cells: [] } }
            continue
          }
          const at = (tone) => ({ cells: houses, tone })
          yield { at: 'begin', say: `List ${i + 1} goes from ${a} to ${b}. Test each of its ${houses.length === 1 ? 'houses, here only one' : `${houses.length} houses`}.`, vars: { first: a, last: b, count: 0 }, lists: asked(ranges, out, { now: [[i, 0], [i, 1]] }), houses: at({}) }
          const good = houses.map((_, j) => j).filter((j) => isPrime(houses[j])), bad = houses.map((_, j) => j).filter((j) => !isPrime(houses[j]))
          const no = bad.map((j) => houses[j]).filter((x) => x > 1).map((x) => { let d = 2; while (x % d) d++; return `${x} by ${d}` })
          yield { at: found.length ? ['test', 'prime'] : 'test', say: `${no.length ? `Divisible are ${some(no)}.` : 'No house has a divisor.'}${a === 1 ? ' And 1 is no prime.' : ''} That leaves ${found.length ? some(found) : 'no house'}.`, vars: { first: a, last: b, count: found.length }, lists: asked(ranges, out, { now: [[i, 0], [i, 1]] }), houses: at({ good, gone: bad }) }
          out.push(found.length)
          yield { at: 'done', say: `So list ${i + 1} needs ${found.length} lamp${found.length === 1 ? '' : 's'}.${i + 1 < ranges.length ? ' The next list begins again with nothing known.' : ''}`, vars: { count: found.length }, lists: asked(ranges, out, { good: [[i, 2]] }), houses: at({ good }) }
        }
        return out
      },
      code: {
        python: `
def is_prime(x):
    if x < 2:
        return False
    d = 2
    while d * d <= x:
        if x % d == 0:
            return False
        d += 1
    return True

def count_lamps(ranges):
    lamps = []
    for first, last in ranges:
        count = 0                                #@ begin
        for house in range(first, last + 1):     #@ test
            if is_prime(house):                  #@ test
                count += 1                       #@ prime
        lamps.append(count)                      #@ done
    return lamps
`,
        js: `
function isPrime(x) {
  if (x < 2) return false;
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) return false;
  }
  return true;
}

function countLamps(ranges) {
  const lamps = [];
  for (const [first, last] of ranges) {
    let count = 0;                               //@ begin
    for (let house = first; house <= last; house++) {   //@ test
      if (isPrime(house)) count++;               //@ test prime
    }
    lamps.push(count);                           //@ done
  }
  return lamps;
}
`,
        java: `
class Solution {
  static boolean isPrime(int x) {
    if (x < 2) return false;
    for (int d = 2; d * d <= x; d++) {
      if (x % d == 0) return false;
    }
    return true;
  }

  static int[] countLamps(int[][] ranges) {
    int[] lamps = new int[ranges.length];
    for (int i = 0; i < ranges.length; i++) {
      int count = 0;                             //@ begin
      for (int house = ranges[i][0]; house <= ranges[i][1]; house++) {   //@ test
        if (isPrime(house)) count++;             //@ test prime
      }
      lamps[i] = count;                          //@ done
    }
    return lamps;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isPrime(int x) {
  if (x < 2) return false;
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) return false;
  }
  return true;
}

vector<int> countLamps(const vector<vector<int>>& ranges) {
  vector<int> lamps;
  for (const auto& r : ranges) {
    int count = 0;                               //@ begin
    for (int house = r[0]; house <= r[1]; house++) {   //@ test
      if (isPrime(house)) count++;               //@ test prime
    }
    lamps.push_back(count);                      //@ done
  }
  return lamps;
}
`,
      },
    },
    {
      id: 'search-both-ends',
      name: 'List all primes once, then search both ends',
      time: 'O(V log log V + q log V)', space: 'O(V)',
      cost: 'One sieve for the whole street. After it each list takes two binary searches of 17 steps in a row of 78,498 primes.',
      growth: false,
      idea: [
        'Find all primes up to the largest house once, with a sieve, and put them in a row. They are sorted by themselves.',
        'For a list from `first` to `last` two places in this row are enough: that of the first prime from `first` on, and that of the first prime behind `last`. The primes between them belong to the list, and their number is the difference of the two places.',
      ],
      right: 'In front of the first place stand exactly the primes below `first`, in front of the second exactly those up to `last`. Take one away from the other, and the primes from `first` to `last` are left, both ends included.',
      use: 'When only the primes are kept, not a table for the whole street. With large numbers that needs far less memory, and the primes themselves can be named too.',
      views: { primes: { type: 'grid', label: 'all primes, with their places above' }, lists: { type: 'grid', label: 'the lists of the helpers' } },
      *steps({ ranges }) {
        const top = Math.max(...ranges.map((r) => r[1])), primes = range(1, top + 1).filter(isPrime), out = []
        const place = (x) => { let k = 0; while (k < primes.length && primes[k] < x) k++; return k }
        // In a long street only the primes at the ends of the lists are drawn.
        const all = primes.length <= 32 ? range(0, primes.length) : [...new Set(ranges.flatMap(([a, b]) => [place(a), place(b + 1) - 1, place(b + 1)]))].filter((k) => k >= 0 && k < primes.length).sort((a, b) => a - b)
        const row = (tones) => pairs(all, (k) => primes[k], ['place', 'prime'], tones)
        yield { at: 'sieve', say: primes.length ? `The largest house number is ${top}. A sieve finds ${primes.length === 1 ? 'one prime' : `all ${primes.length} primes`} up to there${primes.length === 1 ? '' : ', already in order'}.${all.length < primes.length ? ' Only some of them are drawn.' : ''}` : 'The only house is number 1, and it is not prime. The list of primes is empty.', vars: { top }, primes: row(), lists: asked(ranges, out) }
        for (const [i, [a, b]] of ranges.entries()) {
          const l = place(a), r = place(b + 1)
          const before = l === 0 ? 'No prime stands in front of it' : l === 1 ? 'One prime in front of it is too small' : `The ${l} in front of it are too small`
          yield { at: 'left', say: l === primes.length ? `No prime from ${a} on is in the row. So l stands behind the last one.` : `The first prime from ${a} on is ${primes[l]}. ${before}, so l is ${l}.`, vars: { first: a, last: b, l }, primes: row({ gone: range(0, l), now: [l] }), lists: asked(ranges, out, { now: [[i, 0]] }) }
          out.push(r - l)
          yield { at: 'right', say: `${r === primes.length ? `No prime past ${b} is in the row, so r stands behind the last one, at ${r}` : `The first prime past ${b} is ${primes[r]}, at place ${r}`}. So the list holds ${r} - ${l} = ${r - l}.`, vars: { first: a, last: b, l, r }, primes: row({ gone: range(0, l), good: range(l, r) }), lists: asked(ranges, out, { now: [[i, 1]], good: [[i, 2]] }) }
        }
        yield { at: 'end', say: 'All lists are answered, and the sieve ran only once.', vars: { top }, primes: row(), lists: asked(ranges, out, { good: out.map((_, i) => [i, 2]) }) }
        return out
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def primes_up_to(top):
    prime = bytearray([1]) * (top + 1)
    prime[0:2] = b"\\0\\0"
    p = 2
    while p * p <= top:
        if prime[p]:
            prime[p * p::p] = bytes(len(range(p * p, top + 1, p)))
        p += 1
    return [x for x in range(2, top + 1) if prime[x]]

def count_lamps(ranges):
    top = max(last for first, last in ranges)
    primes = primes_up_to(top)                   #@ sieve
    lamps = []
    for first, last in ranges:
        l = bisect_left(primes, first)           #@ left
        r = bisect_right(primes, last)           #@ right
        lamps.append(r - l)                      #@ right
    return lamps                                 #@ end
`,
        js: `
function primesUpTo(top) {
  const crossed = new Uint8Array(top + 1), primes = [];
  for (let p = 2; p <= top; p++) {
    if (crossed[p]) continue;
    primes.push(p);
    for (let m = p * p; m <= top; m += p) crossed[m] = 1;
  }
  return primes;
}

// The place of the first prime that is x or more.
function firstFrom(primes, x) {
  let low = 0, high = primes.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (primes[middle] < x) low = middle + 1;
    else high = middle;
  }
  return low;
}

function countLamps(ranges) {
  let top = 0;
  for (const [, last] of ranges) if (last > top) top = last;
  const primes = primesUpTo(top);                //@ sieve
  const lamps = [];
  for (const [first, last] of ranges) {
    const l = firstFrom(primes, first);          //@ left
    const r = firstFrom(primes, last + 1);       //@ right
    lamps.push(r - l);                           //@ right
  }
  return lamps;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] primesUpTo(int top) {
    boolean[] crossed = new boolean[top + 1];
    int[] primes = new int[top + 1];
    int count = 0;
    for (int p = 2; p <= top; p++) {
      if (crossed[p]) continue;
      primes[count++] = p;
      for (long m = (long) p * p; m <= top; m += p) crossed[(int) m] = true;
    }
    return java.util.Arrays.copyOf(primes, count);
  }

  // The place of the first prime that is x or more.
  static int firstFrom(int[] primes, int x) {
    int low = 0, high = primes.length;
    while (low < high) {
      int middle = (low + high) / 2;
      if (primes[middle] < x) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  static int[] countLamps(int[][] ranges) {
    int top = 0;
    for (int[] r : ranges) top = Math.max(top, r[1]);
    int[] primes = primesUpTo(top);              //@ sieve
    int[] lamps = new int[ranges.length];
    for (int i = 0; i < ranges.length; i++) {
      int l = firstFrom(primes, ranges[i][0]);   //@ left
      int r = firstFrom(primes, ranges[i][1] + 1);   //@ right
      lamps[i] = r - l;                          //@ right
    }
    return lamps;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> primesUpTo(int top) {
  vector<bool> crossed(top + 1, false);
  vector<int> primes;
  for (int p = 2; p <= top; p++) {
    if (crossed[p]) continue;
    primes.push_back(p);
    for (long long m = (long long)p * p; m <= top; m += p) crossed[m] = true;
  }
  return primes;
}

vector<int> countLamps(const vector<vector<int>>& ranges) {
  int top = 0;
  for (const auto& r : ranges) top = max(top, r[1]);
  vector<int> primes = primesUpTo(top);          //@ sieve
  vector<int> lamps;
  for (const auto& range : ranges) {
    auto l = lower_bound(primes.begin(), primes.end(), range[0]);   //@ left
    auto r = upper_bound(primes.begin(), primes.end(), range[1]);   //@ right
    lamps.push_back((int)(r - l));               //@ right
  }
  return lamps;                                  //@ end
}
`,
      },
    },
    {
      id: 'running-count',
      name: 'Keep a running count and subtract',
      time: 'O(V log log V + q)', space: 'O(V)',
      cost: 'One sieve and one walk over the street. After that each list costs two looks and one subtraction, however long it is.',
      growth: false,
      idea: [
        'Walk along the street once and write down at every house how many primes there have been so far, this house included. Call this row `count`.',
        'For the houses 5 to 13 take `count[13]`, which is all primes up to 13. Too many are the ones up to 4, and those are `count[4]`. So the answer is `count[last] - count[first - 1]`.',
      ],
      right: 'The primes up to `last` are made of two parts that do not overlap: those before `first`, and those from `first` to `last`. The first part is `count[first - 1]`. Take it away and exactly the second part is left. A `count[0]` of 0 makes this work for house 1 too.',
      use: 'The usual way when many ranges are asked for and the numbers stay the same. It works for sums of any kind.',
      views: { count: { type: 'grid', label: 'primes up to each house' }, lists: { type: 'grid', label: 'the lists of the helpers' } },
      *steps({ ranges }) {
        const top = Math.max(...ranges.map((r) => r[1])), count = [0], out = []
        for (let x = 1; x <= top; x++) count.push(count[x - 1] + (isPrime(x) ? 1 : 0))
        // In a long street only the houses that are looked up are drawn.
        const all = top <= 47 ? range(0, top + 1) : [...new Set([0, ...ranges.flatMap(([a, b]) => [a - 1, b])])].sort((a, b) => a - b)
        const draw = (known, tones) => pairs(all, (x) => (x <= known ? count[x] : ''), ['house', 'count'], tones)
        yield { at: 'begin', say: 'Before the first house there are no primes yet. So the count for 0 is 0.', vars: { top }, count: draw(0, { now: [0] }), lists: asked(ranges, out) }
        const first = Math.min(top, 7)
        if (all.length === top + 1) {
          yield { at: 'walk', say: first < 2 ? 'House 1 is no prime, so the count stays 0.' : `The sieve says which houses are prime. At ${range(1, first + 1).filter(isPrime).join(', ')} the count goes up by 1, at the others it stays.`, vars: { top }, count: draw(first, { now: range(1, first + 1).filter(isPrime) }), lists: asked(ranges, out) }
          if (first < top) yield { at: 'walk', say: `So on to house ${top}. Up to there are ${count[top]} primes in all.`, vars: { top }, count: draw(top, { now: [top] }), lists: asked(ranges, out) }
        } else yield { at: 'walk', say: `Walk to house ${top} and count up at each prime. There are ${count[top]} of them. Only the places needed below are drawn.`, vars: { top }, count: draw(top), lists: asked(ranges, out) }
        for (const [i, [a, b]] of ranges.entries()) {
          out.push(count[b] - count[a - 1])
          yield { at: 'ask', say: `Houses ${a} to ${b}: up to house ${b} the count is ${count[b]}, and up to house ${a - 1} it is ${count[a - 1]}. So ${count[b]} - ${count[a - 1]} = ${out[i]} are on the list.`, vars: { first: a, last: b }, count: draw(top, { good: [b], bad: [a - 1] }), lists: asked(ranges, out, { now: [[i, 0], [i, 1]], good: [[i, 2]] }) }
        }
        yield { at: 'end', say: 'Each list took one subtraction, no matter how many houses it has.', vars: { top }, count: draw(top), lists: asked(ranges, out, { good: out.map((_, i) => [i, 2]) }) }
        return out
      },
      code: {
        python: `
def count_lamps(ranges):
    top = max(last for first, last in ranges)
    prime = bytearray([1]) * (top + 1)
    prime[0:2] = b"\\0\\0"
    p = 2
    while p * p <= top:
        if prime[p]:
            prime[p * p::p] = bytes(len(range(p * p, top + 1, p)))
        p += 1
    count = [0] * (top + 1)                      #@ begin
    for x in range(1, top + 1):
        count[x] = count[x - 1] + prime[x]       #@ walk
    lamps = []
    for first, last in ranges:
        lamps.append(count[last] - count[first - 1])   #@ ask
    return lamps                                 #@ end
`,
        js: `
function countLamps(ranges) {
  let top = 0;
  for (const [, last] of ranges) if (last > top) top = last;
  const prime = new Uint8Array(top + 1).fill(1);
  prime[0] = prime[1] = 0;
  for (let p = 2; p * p <= top; p++) {
    if (!prime[p]) continue;
    for (let m = p * p; m <= top; m += p) prime[m] = 0;
  }
  const count = new Int32Array(top + 1);         //@ begin
  for (let x = 1; x <= top; x++) {
    count[x] = count[x - 1] + prime[x];          //@ walk
  }
  const lamps = [];
  for (const [first, last] of ranges) {
    lamps.push(count[last] - count[first - 1]);  //@ ask
  }
  return lamps;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] countLamps(int[][] ranges) {
    int top = 0;
    for (int[] r : ranges) top = Math.max(top, r[1]);
    boolean[] crossed = new boolean[top + 1];
    crossed[1] = true;
    for (int p = 2; p * p <= top; p++) {
      if (crossed[p]) continue;
      for (int m = p * p; m <= top; m += p) crossed[m] = true;
    }
    int[] count = new int[top + 1];              //@ begin
    for (int x = 1; x <= top; x++) {
      count[x] = count[x - 1] + (crossed[x] ? 0 : 1);   //@ walk
    }
    int[] lamps = new int[ranges.length];
    for (int i = 0; i < ranges.length; i++) {
      lamps[i] = count[ranges[i][1]] - count[ranges[i][0] - 1];   //@ ask
    }
    return lamps;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> countLamps(const vector<vector<int>>& ranges) {
  int top = 0;
  for (const auto& r : ranges) top = max(top, r[1]);
  vector<char> prime(top + 1, 1);
  prime[0] = prime[1] = 0;
  for (int p = 2; p * p <= top; p++) {
    if (!prime[p]) continue;
    for (int m = p * p; m <= top; m += p) prime[m] = 0;
  }
  vector<int> count(top + 1, 0);                 //@ begin
  for (int x = 1; x <= top; x++) {
    count[x] = count[x - 1] + prime[x];          //@ walk
  }
  vector<int> lamps;
  for (const auto& r : ranges) {
    lamps.push_back(count[r[1]] - count[r[0] - 1]);   //@ ask
  }
  return lamps;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the first house',
      js: `
function countLamps(ranges) {
  const top = ranges.reduce((most, r) => Math.max(most, r[1]), 0);
  const prime = new Uint8Array(top + 1).fill(1), count = new Int32Array(top + 1);
  prime[0] = prime[1] = 0;
  for (let p = 2; p * p <= top; p++) if (prime[p]) for (let m = p * p; m <= top; m += p) prime[m] = 0;
  for (let x = 1; x <= top; x++) count[x] = count[x - 1] + prime[x];
  return ranges.map(([first, last]) => count[last] - count[first]);
}
`,
    },
    {
      name: 'Counts house 1 as prime',
      js: `
function countLamps(ranges) {
  const top = ranges.reduce((most, r) => Math.max(most, r[1]), 0);
  const prime = new Uint8Array(top + 1).fill(1), count = new Int32Array(top + 1);
  for (let p = 2; p * p <= top; p++) if (prime[p]) for (let m = p * p; m <= top; m += p) prime[m] = 0;
  for (let x = 1; x <= top; x++) count[x] = count[x - 1] + prime[x];
  return ranges.map(([first, last]) => count[last] - count[first - 1]);
}
`,
    },
    {
      name: 'Leaves out the last house',
      js: `
function countLamps(ranges) {
  const top = ranges.reduce((most, r) => Math.max(most, r[1]), 0);
  const prime = new Uint8Array(top + 1).fill(1), count = new Int32Array(top + 2);
  prime[0] = prime[1] = 0;
  for (let p = 2; p * p <= top; p++) if (prime[p]) for (let m = p * p; m <= top; m += p) prime[m] = 0;
  for (let x = 1; x <= top; x++) count[x + 1] = count[x] + prime[x];
  return ranges.map(([first, last]) => count[last] - count[first]);
}
`,
    },
    {
      name: 'Takes every odd number for a prime',
      js: `
function countLamps(ranges) {
  return ranges.map(([first, last]) => {
    let count = 0;
    for (let x = first; x <= last; x++) if (x === 2 || (x > 1 && x % 2 === 1)) count++;
    return count;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting the count at the first house', text: '`count[first]` includes the first house itself. If that house is prime, it is taken away although it belongs to the list. Subtract the count of the house before it.', wrong: 'Leaves out the first house', shows: { ranges: [[7, 7], [8, 8]] } },
    { title: 'Calling 1 a prime', text: 'The sieve never touches the 1, because it is not a multiple of a larger number. So it has to be crossed out by hand, or every list that begins at house 1 gets one lamp too many.', wrong: 'Counts house 1 as prime', shows: { ranges: [[1, 1], [1, 4]] } },
    { title: 'Moving the table by one and mixing it up', text: 'Some write the count of the houses before x in place x. That works too, but then the answer is `count[last + 1] - count[first]`. Mixing the two ways loses the last house.', wrong: 'Leaves out the last house', shows: { ranges: [[3, 5]] } },
    { title: 'Counting again for each list', text: 'Even with a finished sieve, walking from the first to the last house takes up to a million steps for each helper. With 50,000 of them that is far too slow. The running count makes the walk unnecessary.' },
    { title: 'No room for house 0', text: 'For a list that begins at house 1, `first - 1` is 0. The row needs a place for it with the count 0. Without it the program reads outside the row, or it needs an extra case.' },
  ],
  questions: [
    { q: 'What if the houses change in between?', a: 'Then one change moves all counts behind it, and the row has to be filled again. For that there are trees which hold sums over parts of the row. They answer and change in about 20 steps each.' },
    { q: 'What if the numbers go up to a trillion?', a: 'A table that long does not fit into memory. If each range is short, sieve only the range itself, with the primes up to a million. Cross out the multiples of each prime only from its square on, or you cross out the prime itself as well.' },
    { q: 'Does it matter that some lists are far longer than others?', a: 'Not for the last two ways. A list over a million houses takes the same two looks as one over three houses. Only the largest house number counts, because it decides how long the table is.' },
    { q: 'When would I search in the list of primes instead?', a: 'When memory matters or the primes are wanted themselves. The running count takes 4 MB for a million houses, in Python about 40. The list of primes takes less than a quarter of that in each language.' },
    { q: 'Where else does the trick with the subtraction help?', a: 'Wherever sums over ranges are asked for: the rain from March to May, the kilometres between two stops, the brightness of a part of a picture. Add up once, then subtract.' },
  ],
  related: ['all-primes-up-to-n', 'is-it-a-prime-number'],
}
