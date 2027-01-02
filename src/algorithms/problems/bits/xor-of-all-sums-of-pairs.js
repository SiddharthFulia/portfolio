const widthOf = (crates) => Math.max(3, (2 * Math.max(...crates)).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => Array.from({ length: width }, (_, c) => 2 ** (width - 1 - c))
const count = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const HEAVY = 2147483647
// Each crate with what is left of its weight, by what is left
const byRest = (items) => items.map((x, i) => [x, i]).sort((a, b) => a[0].rest - b[0].rest || a[1] - b[1]).map(([x]) => x)

export default {
  rank: 27006,
  title: 'XOR of all sums of pairs',
  also: ['xor of pairwise sums', 'xor of all a[i] + a[j]', 'bitwise xor of the sum of every pair', 'count carries place by place'],
  level: 'hard',
  sections: ['two-pointers', 'sorting'],
  parts: { bits: 'xor', 'two-pointers': 'side-by-side', sorting: 'counting-and-radix-sort' },
  tags: ['bit tricks', 'two pointers', 'sorting', 'counting'],
  topics: ['sorting'],
  about: 'Every two crates go on the scale together once. Find the XOR of all results, although there may be 31 billion of them.',

  task: [
    'At a port, crates are weighed in pairs to check an old scale. Every two crates stand on it together exactly once, and each time it prints the sum of their two weights. `crates` holds the weights in milligrams. Several crates may weigh the same.',
    'At the end of the day the XOR of all printed sums is kept as a check number. Return this number. With a single crate nothing is printed, and the number is 0.',
  ],
  call: {
    name: 'checkNumber',
    takes: { crates: { type: 'int[]', label: 'Weights of the crates', min: 0, max: HEAVY, least: 1, upTo: 250000, most: 6 } },
    gives: 'long',
  },
  examples: [
    { in: { crates: [6, 11, 3, 13] }, out: 13, why: 'The scale prints 17, 9, 19, 14, 24 and 16. Their XOR is 13.' },
    { in: { crates: [4, 4, 1] }, out: 8, why: 'The sums are 8, 5 and 5. The two fives cancel out.' },
    { in: { crates: [9] }, out: 0, why: 'There is no second crate, so nothing is printed.' },
  ],
  limits: [
    { is: '1 to 250,000 crates', so: 'That makes up to 31,249,875,000 pairs. Looking at each of them takes far too long, even if it is a single addition.' },
    { is: 'Each weight between 0 and 2,147,483,647', so: 'One weight fits into 32 bits with a sign, the sum of two does not. Add in 64 bits in Java and C++, and end with `>>> 0` in JavaScript.' },
  ],
  hints: [
    'A place of the answer is 1 if an odd number of sums have a one there. So you can ask for one place after the other, and you only need to know whether a count is odd.',
    'Whether a sum has a one at the place worth 8 depends on three things: the two digits there, and a carry that may come from below. Count the digits and the carries separately.',
    'When does a pair carry out of the place worth 8, if you ignore everything above it? Two ones there always do, two zeros never. With a one and a zero the rests below have to reach 8 together. Sort the rests, and two pointers count these pairs.',
  ],
  asks: {
    views: { crates: { type: 'row', label: 'crates' }, sums: { type: 'grid', label: 'the printed sums in base two' } },
    *steps({ crates }) {
      const pairs = crates.flatMap((a, i) => crates.slice(i + 1).map((b) => [a, b])), width = widthOf(crates), blank = Array(width).fill('')
      const draw = (say, tone, shown, extra, lit = {}) => ({ say, crates: { cells: crates, tone }, sums: { rows: [...pairs.map(([a, b], k) => (k < shown ? bitsOf(a + b, width) : blank)), extra === null ? blank : bitsOf(extra, width)], top: worthOf(width), left: [...pairs.map(([a, b]) => `${a} + ${b}`), 'XOR'], tone: lit } })
      const ones = pairs.flatMap(([a, b], r) => bitsOf(a + b, width).flatMap((x, c) => (x && c === width - 1 ? [[r, c]] : [])))
      yield draw('Four crates. Every two of them stand on the scale once, which makes 6 pairs.', {}, 0, null)
      yield draw('6 and 11 come first. The scale prints 17.', { now: [0, 1] }, 1, null)
      yield draw('Here are all six sums. No crate is weighed with itself, so 6 + 6 is not among them.', {}, 6, null)
      yield draw('Three sums have a one at the last place. Three is odd, so the check number has a one there too.', {}, 6, 13, { now: ones, good: [[6, width - 1]] })
      yield draw('The same at every place gives 01101 in base two. Return 13.', {}, 6, 13, { good: bitsOf(13, width).map((_, c) => [6, c]) })
    },
  },
  hidden: [
    { name: 'Two crates of 1', in: { crates: [1, 1] }, breaks: 'Forgetting the carry. Two ones cancel out at their own place, but one goes up to the next.', catches: ['Leaves out the carries'] },
    { name: 'The carry comes from far below', in: { crates: [5, 3] }, breaks: 'Looking for a carry only one place lower. 5 + 3 is 8, because the last place pushes through all others.', catches: ['Looks for a carry only one place lower'] },
    { name: 'Three of the same', in: { crates: [6, 6, 6] }, breaks: 'Counting different weights only. All three pairs exist, each prints 12, and three times 12 leaves 12.', catches: ['Weighs equal crates only once'] },
    { name: 'Some weigh nothing', in: { crates: [0, 7, 0] }, breaks: 'Putting a crate on the scale twice. With itself the 7 prints 14, and no real pair here does that.', catches: ['Weighs each crate with itself too'] },
    { name: 'The two heaviest', in: { crates: [2147483647, 2147483647] }, breaks: 'Sums in 32 bits. This one is 4,294,967,294, and with a sign it turns into −2.', catches: ['Keeps the sign of a 32-bit number'] },
    { name: 'Just over the edge', in: { crates: [1, 2147483647] }, breaks: 'Dropping the carry out of the highest place. The sum is 2,147,483,648, a single one that no weight has.', catches: ['Keeps the sign of a 32-bit number', 'Leaves out the carries'] },
    { name: 'One pair is too heavy', in: { crates: [300000000, 2000000000, 100000000] }, breaks: 'A minus sign that comes from one sum only. 2,300,000,000 lies above the largest 32-bit number, the other two sums below it.', catches: ['Keeps the sign of a 32-bit number'] },
    { name: 'Two thousand by chance', size: 2000, make: 'random', breaks: 'Any slip in the counting: one carry too many or too few turns a place of the answer over.', catches: ['Leaves out the carries', 'Looks for a carry only one place lower', 'Weighs each crate with itself too'] },
    { name: 'Largest size, by chance', size: 250000, make: 'random', breaks: 'Looking at every pair. These are more than 31 billion additions.', catches: ['every-pair'] },
    { name: 'Largest size, backwards', size: 250000, make: (r, n) => ({ crates: Array.from({ length: n }, (_, i) => (n - i) * 8000) }), breaks: 'Two pointers on a list that has not been sorted. Here the heaviest crate stands at the front.', catches: ['every-pair'] },
    { name: 'Largest size, nearly all equal', size: 250000, make: (r, n) => ({ crates: [0, ...Array(n - 1).fill(HEAVY)] }), want: () => 2147483649, breaks: 'Counting in 32 bits. The 249,999 heavy crates make more than 31 billion pairs, and at every place all of them carry.', catches: ['every-pair', 'Keeps the sign of a 32-bit number', 'Weighs equal crates only once'] },
  ],
  random: (r, n) => ({ crates: r.ints(n || r.int(1, 6), 0, n ? HEAVY : r.pick([3, 7, 15, 31])) }),
  worst: (n) => ({ crates: Array.from({ length: n }, (_, i) => ((i * 48271) % 65521) * 32749) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Add up every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n crates make n · (n − 1) / 2 pairs, and each takes one addition and one XOR. That is half a million for 1,000 crates and 31 billion for 250,000.',
      idea: [
        'Do what the scale does. Take each crate with every crate behind it in the list, so that no pair comes twice and no crate meets itself.',
        'Nothing has to be stored: XOR takes the sums one by one.',
      ],
      right: 'For two different places in the list exactly one of them comes first, and there the pair is added up. So every pair is counted once. The order of the sums does not matter to XOR.',
      use: 'For up to about 10,000 crates, and to check the quick way.',
      views: { crates: { type: 'row', label: 'crates' }, sums: { type: 'grid', label: 'in base two' } },
      *steps({ crates }) {
        const width = widthOf(crates), blank = Array(width).fill(''), n = crates.length
        const draw = (at, say, tone, rows, vars) => ({ at, say, vars, crates: { cells: crates, tone }, sums: { rows: rows.map((x) => (x === null ? blank : bitsOf(x, width))), top: worthOf(width), left: ['before', 'sum', 'total'], tone: {} } })
        let total = 0
        yield draw('begin', 'Nothing has been printed yet, so the total is 0.', {}, [null, null, 0], { total })
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const sum = crates[i] + crates[j], old = total
          total ^= sum
          yield draw('pair', `${crates[i]} + ${crates[j]} = ${sum}. ${old} XOR ${sum} is ${total}.`, { now: [i, j] }, [old, sum, total], { total })
        }
        yield draw('end', `${n === 1 ? 'There is no pair at all' : n === 2 ? 'There is only this pair' : `All ${(n * (n - 1)) / 2} pairs are done`}. The check number is ${total}.`, {}, [null, null, total], { total })
        return total
      },
      code: {
        python: `
def check_number(crates):
    total = 0                                  #@ begin
    for i in range(len(crates)):
        for j in range(i + 1, len(crates)):
            total ^= crates[i] + crates[j]     #@ pair
    return total                               #@ end
`,
        js: `
function checkNumber(crates) {
  let total = 0;                               //@ begin
  for (let i = 0; i < crates.length; i++) {
    for (let j = i + 1; j < crates.length; j++) {
      total ^= crates[i] + crates[j];          //@ pair
    }
  }
  return total >>> 0;                          //@ end
}
`,
        java: `
class Solution {
  static long checkNumber(int[] crates) {
    long total = 0;                            //@ begin
    for (int i = 0; i < crates.length; i++) {
      for (int j = i + 1; j < crates.length; j++) {
        total ^= (long) crates[i] + crates[j];   //@ pair
      }
    }
    return total;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long checkNumber(const vector<int>& crates) {
  const int n = crates.size();
  long long total = 0;                         //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      total ^= (long long)crates[i] + crates[j];   //@ pair
    }
  }
  return total;                                //@ end
}
`,
      },
    },
    {
      id: 'count-the-carries',
      name: 'Place by place, count ones and carries',
      time: 'O(n log V)', space: 'O(n)',
      cost: 'V is the largest weight, so there are 31 places. At each one the sorted list is cut in two, two pointers walk over the halves, and the halves are merged again: a few steps for each crate, about 31 times.',
      idea: [
        'Look at a single place, say the one worth 8, and cut off everything above it. What a crate still has below this place is its rest. The crates fall into two groups: those with a one at this place and those with a zero.',
        'The ones themselves are quickly counted. Each crate meets n − 1 others, so each of its ones goes into n − 1 sums. If the number of ones times n − 1 is odd, this place of the answer turns over.',
        'Then the carries into the place above. Two crates with a one always carry. Two with a zero never do: their rests are at most 7, and 7 + 7 is 14, below the 16 that a carry needs. A one and a zero carry if their rests add up to at least 8.',
        'With the rests of both groups in order, one pointer goes up through the ones and another one comes down through the zeros. Afterwards the two groups are merged by their rests, and the next place begins with a sorted list.',
      ],
      right: 'The digit of a sum is the XOR of the two digits above each other and the carry from below. XOR over all pairs only asks whether the number of ones is odd, and that can be found out for digits and carries separately: two odd counts cancel, just as two ones do. The carry out of a place depends only on the digits from this place down, so nothing that was cut off is missed. And as the rest of a one grows, the smallest partner that is enough can only shrink, so the pointer never has to go back.',
      use: 'When all pairs are asked for but only their XOR, or how often a place is set. Counting pairs above a bound in a sorted list is the part that comes back in many other questions.',
      views: { bits: { type: 'grid', label: 'crates by their rest, places that count' }, zeros: { type: 'row', label: 'rests with a zero here', index: false }, ones: { type: 'row', label: 'rests with a one here', index: false } },
      *steps({ crates }) {
        const width = widthOf(crates), top = worthOf(width), n = crates.length
        let items = byRest(crates.map((weight) => ({ weight, rest: weight }))), answer = 0
        const grid = (place, tone = {}) => ({ rows: [...items.map((x) => bitsOf(x.weight, width)), bitsOf(answer, width)], top, left: [...items.map((x) => `${x.weight}`), 'answer'], tone: { ...tone, gone: items.flatMap((_, r) => top.flatMap((w, c) => (w > 2 ** place ? [[r, c]] : []))) } })
        const high = width - 2
        yield { at: 'begin', say: `Sort the crates. They have ones up to the place worth ${2 ** high} at most, so begin there.`, vars: { answer }, bits: grid(high), zeros: { cells: [] }, ones: { cells: [] } }
        for (let place = high; place >= 0; place--) {
          const worth = 2 ** place, col = width - 1 - place
          const zeros = items.filter((x) => x.rest < worth), ones = items.filter((x) => x.rest >= worth).map((x) => ({ ...x, rest: x.rest - worth })), k = ones.length, own = k * (n - 1)
          if (own % 2) answer ^= worth
          items = [...zeros, ...ones]
          const rows = ones.map((_, r) => [zeros.length + r, col])
          yield {
            at: ['split', ...(own % 2 ? ['own'] : [])],
            say: !k ? `Place ${worth}: no crate has a one here. Nothing is added and nothing can carry.` : `Place ${worth}: ${count(k, 'crate has a one and goes', 'crates have a one and go')} into ${count(n - 1, 'sum', 'sums')}${k > 1 ? ' each' : ''}. ${own} is ${own % 2 ? `odd, so ${worth} turns over in the answer` : 'even, so nothing changes'}.`,
            vars: { worth, answer }, bits: grid(place, { now: rows, ...(own % 2 ? { good: [[n, col]] } : {}) }), zeros: { cells: zeros.map((x) => x.rest) }, ones: { cells: ones.map((x) => x.rest) },
          }
          if (!k) { items = byRest(items); continue }
          const two = (k * (k - 1)) / 2, mixed = ones.reduce((sum, a) => sum + zeros.filter((b) => a.rest + b.rest >= worth).length, 0), carries = two + mixed
          if (carries % 2) answer ^= 2 * worth
          const reach = { zeros: zeros.flatMap((b, i) => (ones.some((a) => a.rest + b.rest >= worth) ? [i] : [])), ones: ones.flatMap((a, i) => (zeros.some((b) => a.rest + b.rest >= worth) ? [i] : [])) }
          yield {
            at: ['carry', 'mixed', ...(carries % 2 ? ['pass'] : [])],
            say: `Carries into ${2 * worth}: ${two ? `${count(two, 'pair', 'pairs')} of two ones` : 'no two ones'}, and ${mixed ? `${mixed} of a one and a zero whose rests reach ${worth}` : `no one and zero whose rests reach ${worth}`}. ${carries} is ${carries % 2 ? `odd: ${2 * worth} turns over` : 'even: no change'}.`,
            vars: { worth, carries, answer }, bits: grid(place, { pair: rows, ...(carries % 2 ? { good: [[n, col - 1]] } : {}) }), zeros: { cells: zeros.map((x) => x.rest), tone: { now: reach.zeros } }, ones: { cells: ones.map((x) => x.rest), tone: { now: reach.ones } },
          }
          items = byRest(items)
          if (place) yield { at: 'merge', say: `Merge both groups by their rests: ${list(items.map((x) => x.rest))}. So the next place begins with a sorted list.`, vars: { worth, answer }, bits: grid(place - 1), zeros: { cells: [] }, ones: { cells: [] } }
        }
        yield { at: 'end', say: `All places are done. The check number is ${answer}.`, vars: { answer }, bits: grid(-1, { good: top.map((_, c) => [n, c]) }), zeros: { cells: [] }, ones: { cells: [] } }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def check_number(crates):
    rests, n, answer = sorted(crates), len(crates), 0  #@ begin
    for place in range(30, -1, -1):
        worth = 1 << place
        m = bisect_left(rests, worth)
        zeros = rests[:m]                      #@ split
        ones = [x - worth for x in rests[m:]]  #@ split
        if len(ones) * (n - 1) % 2 == 1:       #@ split
            answer ^= worth                    #@ own
        carries = len(ones) * (len(ones) - 1) // 2  #@ carry
        j = m
        for rest in ones:
            while j > 0 and zeros[j - 1] + rest >= worth:
                j -= 1
            carries += m - j                   #@ mixed
        if carries % 2 == 1:
            answer ^= 2 * worth                #@ pass
        rests = sorted(zeros + ones)           #@ merge
    return answer                              #@ end
`,
        js: `
function checkNumber(crates) {
  const n = crates.length;
  let rests = [...crates].sort((a, b) => a - b), answer = 0;   //@ begin
  for (let place = 30; place >= 0; place--) {
    const worth = 2 ** place;
    let m = 0;
    while (m < n && rests[m] < worth) m++;
    const zeros = rests.slice(0, m);           //@ split
    const ones = rests.slice(m).map((x) => x - worth);   //@ split
    if ((ones.length * (n - 1)) % 2 === 1) answer ^= worth;   //@ split own
    let carries = (ones.length * (ones.length - 1)) / 2, j = m;   //@ carry
    for (const rest of ones) {
      while (j > 0 && zeros[j - 1] + rest >= worth) j--;
      carries += m - j;                        //@ mixed
    }
    if (carries % 2 === 1) answer ^= 2 * worth;   //@ pass
    rests = merge(zeros, ones);                //@ merge
  }
  return answer >>> 0;                         //@ end
}

function merge(a, b) {
  const all = new Array(a.length + b.length);
  for (let i = 0, j = 0, k = 0; k < all.length; k++) {
    all[k] = j === b.length || (i < a.length && a[i] <= b[j]) ? a[i++] : b[j++];
  }
  return all;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long checkNumber(int[] crates) {
    int n = crates.length;
    int[] rests = crates.clone();
    Arrays.sort(rests);                        //@ begin
    long answer = 0;                           //@ begin
    for (int place = 30; place >= 0; place--) {
      int worth = 1 << place, m = 0;
      while (m < n && rests[m] < worth) m++;
      int[] zeros = Arrays.copyOfRange(rests, 0, m);   //@ split
      int[] ones = Arrays.copyOfRange(rests, m, n);    //@ split
      for (int i = 0; i < ones.length; i++) ones[i] -= worth;   //@ split
      if ((long) ones.length * (n - 1) % 2 == 1) answer ^= worth;   //@ split own
      long carries = (long) ones.length * (ones.length - 1) / 2;    //@ carry
      int j = m;
      for (int rest : ones) {
        while (j > 0 && (long) zeros[j - 1] + rest >= worth) j--;
        carries += m - j;                      //@ mixed
      }
      if (carries % 2 == 1) answer ^= 2L * worth;   //@ pass
      rests = merge(zeros, ones);              //@ merge
    }
    return answer;                             //@ end
  }

  static int[] merge(int[] a, int[] b) {
    int[] all = new int[a.length + b.length];
    for (int i = 0, j = 0, k = 0; k < all.length; k++) {
      all[k] = j == b.length || (i < a.length && a[i] <= b[j]) ? a[i++] : b[j++];
    }
    return all;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long checkNumber(vector<int>& crates) {
  const int n = crates.size();
  vector<int> rests = crates;
  sort(rests.begin(), rests.end());            //@ begin
  long long answer = 0;                        //@ begin
  for (int place = 30; place >= 0; place--) {
    const long long worth = 1LL << place;
    const int m = lower_bound(rests.begin(), rests.end(), worth) - rests.begin();
    vector<int> zeros(rests.begin(), rests.begin() + m);   //@ split
    vector<int> ones(rests.begin() + m, rests.end());      //@ split
    for (int& x : ones) x -= worth;            //@ split
    const long long k = ones.size();
    if (k * (n - 1) % 2 == 1) answer ^= worth;   //@ split own
    long long carries = k * (k - 1) / 2;       //@ carry
    int j = m;
    for (int rest : ones) {
      while (j > 0 && (long long)zeros[j - 1] + rest >= worth) j--;
      carries += m - j;                        //@ mixed
    }
    if (carries % 2 == 1) answer ^= 2 * worth;   //@ pass
    merge(zeros.begin(), zeros.end(), ones.begin(), ones.end(), rests.begin());   //@ merge
  }
  return answer;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves out the carries',
      js: `
function checkNumber(crates) {
  let answer = 0;
  for (let place = 0; place < 32; place++) {
    const ones = crates.filter((x) => Math.floor(x / 2 ** place) % 2 === 1).length;
    if ((ones * (crates.length - ones)) % 2 === 1) answer += 2 ** place;
  }
  return answer;
}
`,
    },
    {
      name: 'Looks for a carry only one place lower',
      js: `
function checkNumber(crates) {
  const n = crates.length;
  let answer = 0, below = 0;
  for (let place = 0; place < 32; place++) {
    const ones = crates.filter((x) => Math.floor(x / 2 ** place) % 2 === 1).length;
    if ((ones * (n - ones) + (below * (below - 1)) / 2) % 2 === 1) answer += 2 ** place;
    below = ones;
  }
  return answer;
}
`,
    },
    {
      name: 'Weighs each crate with itself too',
      js: `
function checkNumber(crates) {
  const n = crates.length;
  if (n > 5000) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) total ^= crates[i] + crates[j];
  return total >>> 0;
}
`,
    },
    {
      name: 'Weighs equal crates only once',
      js: `
function checkNumber(crates) {
  const kinds = [...new Set(crates)];
  if (kinds.length > 5000) return 0;
  let total = 0;
  for (let i = 0; i < kinds.length; i++) {
    for (let j = i + 1; j < kinds.length; j++) total ^= kinds[i] + kinds[j];
  }
  return total >>> 0;
}
`,
    },
    {
      name: 'Keeps the sign of a 32-bit number',
      js: `
function checkNumber(crates) {
  const n = crates.length;
  let rests = [...crates].sort((a, b) => a - b), answer = 0;
  for (let place = 30; place >= 0; place--) {
    const worth = 2 ** place, zeros = rests.filter((x) => x < worth), ones = rests.filter((x) => x >= worth).map((x) => x - worth);
    if ((ones.length * (n - 1)) % 2 === 1) answer ^= worth;
    let carries = (ones.length * (ones.length - 1)) / 2, j = zeros.length;
    for (const rest of ones) {
      while (j > 0 && zeros[j - 1] + rest >= worth) j--;
      carries += zeros.length - j;
    }
    if (carries % 2 === 1) answer ^= 2 * worth;
    rests = [...zeros, ...ones].sort((a, b) => a - b);
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Treating the places as independent', text: 'With XOR of the numbers themselves each place stands for itself. A sum is different: 1 + 1 leaves a 0 and sends a one upwards. Without the carries you get the XOR of all XORs, not of all sums.', wrong: 'Leaves out the carries', shows: { crates: [3, 2, 7] } },
    { title: 'Stopping one place below', text: 'A carry can be born at the last place and run through many others. So it is not enough to look at the neighbouring place. What counts is the whole rest below.', wrong: 'Looks for a carry only one place lower', shows: { crates: [5, 3] } },
    { title: 'Letting a crate meet itself', text: 'When two pointers run over one sorted list, a crate can become its own partner. Here the groups prevent it: a one only meets zeros, and pairs of two ones come from k · (k − 1) / 2.', wrong: 'Weighs each crate with itself too', shows: { crates: [5, 2] } },
    { title: 'Adding in 32 bits', text: 'Two weights of 2,147,483,647 make 4,294,967,294. An `int` in Java turns that into −2. Widen one of the two before you add, as in `(long) a + b`.' },
  ],
  questions: [
    { q: 'Why is it enough to know whether a count is odd?', a: 'XOR turns a place over for every one that comes along. After an even number of ones it is back at 0, after an odd number it is 1. How many there were does not matter.' },
    { q: 'Could I also begin at the lowest place?', a: 'Yes. Then you keep the list sorted by the lower places by moving all numbers with a zero to the front and all with a one behind them, without changing anything else. That is one round of radix sort for each place.' },
    { q: 'Is there a way that looks at the sum directly?', a: 'Yes, with bounds. For the place worth 8, cut off everything above it and sort. A sum of two such rests has a one there if it lies between 8 and 15 or is at least 24. Count the pairs in both bands with three pointers.' },
    { q: 'What if the sums of all stretches are wanted instead?', a: 'The sum of a stretch is the difference of two running totals. So the same counting works with differences: instead of a carry you look for a place that has to borrow from above.' },
  ],
  related: ['bit-differences-over-all-pairs', 'count-pairs-below-a-limit', 'add-without-a-plus-sign', 'xor-over-all-ands-between-two-lists'],
}
