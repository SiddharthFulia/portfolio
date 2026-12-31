const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const groupsOf = (n) => `${n} ${n === 1 ? 'group' : 'groups'}`
const times = (list) => list.join(' · ')
const lensesAt = (a, b) => (a === b ? `the lens at place ${a}` : `the lenses at the places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)

export default {
  rank: 207,
  title: 'Count stretches with a small product',
  also: ['subarray product less than k', 'count subarrays with product below a limit'],
  level: 'medium',
  tags: ['sliding window', 'counting'],
  topics: ['arrays'],
  about: 'Count the runs of neighbours in a list of positive whole numbers whose product stays below a limit.',

  task: [
    'Lenses stand on a rail, one behind the other. `lenses` says how many times each of them enlarges the picture. If light goes through several lenses, their numbers are multiplied: 3 times and 2 times make 6 times.',
    'Return how many groups of neighbouring lenses enlarge the picture less than `limit` times. A single lens is a group too. A group that comes to exactly `limit` does not count.',
  ],
  call: {
    name: 'countGroups',
    takes: {
      lenses: { type: 'int[]', label: 'Lenses', min: 1, max: 1000, least: 1, upTo: 100000, most: 9 },
      limit: { type: 'int', label: 'Limit', min: 0, max: 1000000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { lenses: [3, 2, 1, 5, 2, 1], limit: 10 }, out: 11, why: 'All six single lenses, 3 · 2, 2 · 1, 1 · 5, the 2 · 1 at the end, and 3 · 2 · 1. The product 5 · 2 is exactly 10 and does not count.' },
    { in: { lenses: [1, 1, 1], limit: 2 }, out: 6, why: 'A lens with a 1 changes nothing. Every group has the product 1: three single ones, two pairs and all three.' },
    { in: { lenses: [1, 4], limit: 1 }, out: 0, why: 'No product is less than 1, not even that of the lens with a 1 alone.' },
  ],
  limits: [
    { is: '1 to 100,000 lenses', so: 'There can be 5,000,050,000 groups that count. So count many at once, and use 64 bits for the total.' },
    { is: 'Each lens enlarges 1 to 1,000 times', so: 'There is no 0 and no fraction, so a product never falls when a lens is added.' },
    { is: 'The limit is 0 to 1,000,000', so: 'A window below the limit times one more lens stays under a billion. The product fits into 32 bits.' },
  ],
  hints: [
    'If a group stays below the limit, what does that say about every group inside it?',
    'Choose a last lens. The longest group that ends there and still counts tells you how many shorter ones count as well.',
    'When the next lens makes the product too large, divide by the lenses on the left until it fits again.',
  ],
  asks: {
    views: { lenses: { type: 'row', label: 'lenses' } },
    *steps({ lenses, limit }) {
      const draw = (say, tone = {}, group, vars = {}) => ({ say, vars: { limit, ...vars }, lenses: { cells: lenses, tone, span: group ? { group } : {} } })
      yield draw('Six lenses in a row. We look for groups that enlarge the picture less than 10 times.')
      yield draw('The first three make 3 · 2 · 1 = 6. That is less than 10, so this group counts.', { good: [0, 1, 2] }, [0, 2], { product: 6 })
      yield draw('Every lens alone counts as well, because none of them reaches 10.', { good: [0, 1, 2, 3, 4, 5] })
      yield draw('5 · 2 = 10 is exactly the limit. It has to be less, so this group does not count.', { bad: [3, 4] }, [3, 4], { product: 10 })
      yield draw('3 · 2 and 5 are no group together, because the lens between them would be left out.', { pair: [0, 1, 3], bad: [2] })
      yield draw('Two groups with the same numbers at different places are two groups: 2 · 1 is there twice.', { good: [1, 2, 4, 5] })
      yield draw('Eleven groups count. Asked for is their number.', {}, undefined, { answer: 11 })
    },
  },
  cases: [
    { name: 'One lens below the limit', in: { lenses: [7], limit: 8 } },
    { name: 'One lens at the limit', in: { lenses: [8], limit: 8 } },
    { name: 'A limit of 0', in: { lenses: [1, 2, 1], limit: 0 } },
    { name: 'Lenses that change nothing, limit 1', in: { lenses: [1, 1, 1, 2, 1], limit: 1 } },
    { name: 'One lens too strong for any group', in: { lenses: [2, 3, 50, 2, 3], limit: 10 } },
    { name: 'All groups count', in: { lenses: [2, 3, 1, 2, 3], limit: 1000000 } },
    { name: 'Two strongest lenses reach the limit', in: { lenses: [1000, 1000, 1, 999], limit: 1000000 } },
    { name: 'A small lens leaves, a large one stays', in: { lenses: [2, 6, 3, 1, 4], limit: 20 } },
    { name: 'Ones between the lenses', in: { lenses: [1, 1, 4, 1, 1, 4, 1], limit: 16 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => (n > 10 ? { lenses: r.list(n, () => (r.chance(0.6) ? 1 : r.int(2, 9))), limit: 1000000 } : { lenses: r.ints(n, 1, r.pick([3, 5, 9])), limit: r.chance(0.15) ? r.int(0, 1) : r.int(2, 40) }),
  worst: (n) => ({ lenses: Array(n).fill(1), limit: 2 }),

  approaches: [
    {
      id: 'every-group',
      name: 'Multiply along from each lens',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each group costs one multiplication, because the product is carried along. With many small lenses nearly all n · (n + 1) / 2 groups are looked at.',
      idea: [
        'Take each lens as the first one of a group. Add the lenses behind it one by one and multiply. As long as the product is below the limit, count one more group.',
        'Once the limit is reached, go on to the next first lens.',
      ],
      right: 'Every lens has a factor of at least 1, so the product never gets smaller when the group grows. Behind the first group that is too strong there is none that counts, and all groups before it were counted one by one.',
      use: 'When there are a few thousand lenses at most, or when they are so strong that every group is short.',
      views: { lenses: { type: 'row', label: 'lenses' }, products: { type: 'row', label: 'product from the first lens up to here', index: false } },
      *steps({ lenses, limit }) {
        const n = lenses.length
        let total = 0
        for (let first = 0; first < n; first++) {
          const products = []
          let product = 1, last = first
          for (; last < n; last++) { product *= lenses[last]; products.push(product); if (product >= limit) break }
          const more = last - first, over = last < n
          total += more
          yield { at: ['multiply', ...(over ? ['stop'] : []), ...(more ? ['count'] : [])], say: `${more ? `From place ${first}: ${products.slice(0, more).join(', ')} ${more === 1 ? 'stays' : 'stay'} below ${limit}. That makes ${more} more, ${total} in all.` : `From place ${first}: ${products[0]} is not below ${limit}, so no group begins here.`}${over && more ? ` ${product} is too much.` : ''}`, vars: { first, limit, total }, lenses: { cells: lenses, at: { first }, tone: { gone: range(0, first), good: range(first, last), bad: over ? [last] : [] } }, products: { cells: products, shift: first, tone: { good: range(0, more), bad: over ? [more] : [] } } }
        }
        yield { at: 'end', say: `Every lens has been the first one. ${groupsOf(total)} ${total === 1 ? 'stays' : 'stay'} below ${limit}.`, vars: { total }, lenses: { cells: lenses }, products: { cells: [] } }
        return total
      },
      code: {
        python: `
def count_groups(lenses, limit):
    total = 0
    for first in range(len(lenses)):
        product = 1
        for last in range(first, len(lenses)):
            product *= lenses[last]              #@ multiply
            if product >= limit:                 #@ multiply
                break                            #@ stop
            total += 1                           #@ count
    return total                                 #@ end
`,
        js: `
function countGroups(lenses, limit) {
  let total = 0;
  for (let first = 0; first < lenses.length; first++) {
    let product = 1;
    for (let last = first; last < lenses.length; last++) {
      product *= lenses[last];                   //@ multiply
      if (product >= limit) break;               //@ multiply stop
      total++;                                   //@ count
    }
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long countGroups(int[] lenses, int limit) {
    long total = 0;
    for (int first = 0; first < lenses.length; first++) {
      int product = 1;
      for (int last = first; last < lenses.length; last++) {
        product *= lenses[last];                 //@ multiply
        if (product >= limit) break;             //@ multiply stop
        total++;                                 //@ count
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countGroups(const vector<int>& lenses, int limit) {
  long long total = 0;
  int n = lenses.size();
  for (int first = 0; first < n; first++) {
    int product = 1;
    for (int last = first; last < n; last++) {
      product *= lenses[last];                   //@ multiply
      if (product >= limit) break;               //@ multiply stop
      total++;                                   //@ count
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'hop-over-ones',
      name: 'Hop from one real lens to the next',
      time: 'O(n log L)', space: 'O(n)',
      cost: 'L is the limit. Every lens that is not a 1 at least doubles the product. After 20 of them it is over 1,000,000, so no first lens needs more than 20 hops.',
      idea: [
        'A product grows quickly. Only the lenses with a 1 can make a group long, and they do not change the product. So do not walk through them, hop over them.',
        'Prepare for each place where the next lens larger than 1 stands. Then take each lens as the first one and hop from one real lens to the next, as long as the product stays below the limit.',
        'The hop that fails shows where the groups end. All places before it are good last lenses, so the count is a subtraction.',
      ],
      right: 'Between two real lenses the product stays the same, so either all groups that end there count or none of them does. It is enough to check at the real lenses. The first one that would reach the limit ends the row, and everything from the first lens up to just before it has been found good.',
      use: 'When a window does not help, for example to count the groups below L whose product is a square number. The hops look at every product that a first lens can reach.',
      views: { lenses: { type: 'row', label: 'lenses' }, next: { type: 'row', label: 'where the next lens larger than 1 stands', index: false } },
      *steps({ lenses, limit }) {
        const n = lenses.length, next = Array(n + 1).fill(n)
        for (let i = n - 1; i >= 0; i--) next[i] = lenses[i] > 1 ? i : next[i + 1]
        const shown = next.slice(0, n)
        let total = 0
        yield { at: 'next', say: `A lens of 1 changes nothing, the others are the real ones. Write down for each place where the next real lens stands, ${n} if none follows.`, vars: { limit, total }, lenses: { cells: lenses, tone: { now: range(0, n).filter((i) => lenses[i] > 1) } }, next: { cells: shown } }
        if (limit <= 1) {
          yield { at: 'none', say: `The limit is ${limit}, and every product is at least 1. So no group counts.`, vars: { limit, total }, lenses: { cells: lenses, tone: { bad: range(0, n) } }, next: { cells: shown } }
          return 0
        }
        for (let first = 0; first < n; first++) {
          let at = next[first], product = 1
          const used = []
          while (at < n && product * lenses[at] < limit) { product *= lenses[at]; used.push(at); at = next[at + 1] }
          total += at - first
          const way = used.length ? `the real ${used.length === 1 ? `lens at place ${used[0]} fits` : `lenses at ${used.slice(0, -1).join(', ')} and ${used.at(-1)} fit`}, product ${product}` : 'no real lens fits, product 1'
          yield { at: ['first', ...(used.length ? ['hop'] : []), 'count'], say: `From place ${first}: ${way}. ${at < n ? `The ${lenses[at]} at place ${at} would make ${product * lenses[at]}.` : 'The rail ends.'} So ${at} − ${first} = ${at - first} more, ${total} in all.`, vars: { first, at, product, total }, lenses: { cells: lenses, at: { first, at }, tone: { gone: range(0, first), good: range(first, at), now: used, bad: at < n ? [at] : [] } }, next: { cells: shown, tone: { now: [first] } } }
        }
        yield { at: 'end', say: `Every first lens is done, with only a few hops each. The total is ${total}.`, vars: { total }, lenses: { cells: lenses }, next: { cells: shown } }
        return total
      },
      code: {
        python: `
def count_groups(lenses, limit):
    n = len(lenses)
    after = [n] * (n + 1)                        #@ next
    for i in range(n - 1, -1, -1):               #@ next
        after[i] = i if lenses[i] > 1 else after[i + 1]   #@ next
    if limit <= 1:                               #@ none
        return 0                                 #@ none
    total = 0
    for first in range(n):
        at, product = after[first], 1            #@ first
        while at < n and product * lenses[at] < limit:   #@ hop
            product *= lenses[at]                #@ hop
            at = after[at + 1]                   #@ hop
        total += at - first                      #@ count
    return total                                 #@ end
`,
        js: `
function countGroups(lenses, limit) {
  const n = lenses.length;
  const next = Array(n + 1).fill(n);             //@ next
  for (let i = n - 1; i >= 0; i--) {             //@ next
    next[i] = lenses[i] > 1 ? i : next[i + 1];   //@ next
  }
  if (limit <= 1) return 0;                      //@ none
  let total = 0;
  for (let first = 0; first < n; first++) {
    let at = next[first], product = 1;           //@ first
    while (at < n && product * lenses[at] < limit) {   //@ hop
      product *= lenses[at];                     //@ hop
      at = next[at + 1];                         //@ hop
    }
    total += at - first;                         //@ count
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long countGroups(int[] lenses, int limit) {
    int n = lenses.length;
    int[] next = new int[n + 1];                 //@ next
    next[n] = n;                                 //@ next
    for (int i = n - 1; i >= 0; i--) {           //@ next
      next[i] = lenses[i] > 1 ? i : next[i + 1]; //@ next
    }
    if (limit <= 1) return 0;                    //@ none
    long total = 0;
    for (int first = 0; first < n; first++) {
      int at = next[first], product = 1;         //@ first
      while (at < n && product * lenses[at] < limit) {   //@ hop
        product *= lenses[at];                   //@ hop
        at = next[at + 1];                       //@ hop
      }
      total += at - first;                       //@ count
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countGroups(const vector<int>& lenses, int limit) {
  int n = lenses.size();
  vector<int> next(n + 1, n);                    //@ next
  for (int i = n - 1; i >= 0; i--) {             //@ next
    next[i] = lenses[i] > 1 ? i : next[i + 1];   //@ next
  }
  if (limit <= 1) return 0;                      //@ none
  long long total = 0;
  for (int first = 0; first < n; first++) {
    int at = next[first], product = 1;           //@ first
    while (at < n && product * lenses[at] < limit) {   //@ hop
      product *= lenses[at];                     //@ hop
      at = next[at + 1];                         //@ hop
    }
    total += at - first;                         //@ count
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'divide-on-the-left',
      name: 'A window that divides on the left',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each lens is multiplied in once and divided out at most once. That is at most 2n steps, however long the groups are.',
      idea: [
        'Keep a window of neighbours and the product of its lenses. Multiply by the next lens on the right. If the product reaches the limit, divide by lenses on the left until it is below it again.',
        'Now the window is the longest group that counts and ends at this lens. Every shorter one with the same end counts too. A window of 4 lenses stands for 4 groups, so add its length.',
        'With a limit of 0 or 1 even an empty window would not be below it. That case is answered at the start.',
      ],
      right: 'If a group counts, each part of it counts, since leaving a lens out never makes the product larger. So the good first lenses for one last lens are exactly the places in the window. Each group is added once, at its last lens. The left end never has to go back: what was too much for an earlier last lens is still too much for a later one.',
      use: 'The usual way for whole numbers of at least 1. With a 0 or with fractions below 1 in the list a product could fall again, and the window would no longer be right.',
      views: { lenses: { type: 'row', label: 'lenses' } },
      *steps({ lenses, limit }) {
        const n = lenses.length
        let left = 0, product = 1, total = 0
        const draw = (at, say, right, tone) => ({ at, say, vars: { limit, left, right, product, total }, lenses: { cells: lenses, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } } })
        if (limit <= 1) {
          yield { at: 'none', say: `The limit is ${limit}. No product is smaller than 1, so the answer is 0 without looking.`, vars: { limit }, lenses: { cells: lenses, tone: { bad: range(0, n) } } }
          return 0
        }
        yield { at: 'begin', say: 'The window is empty. The product of nothing is 1, so that the first lens can be multiplied in.', vars: { limit, left, product, total }, lenses: { cells: lenses } }
        for (let right = 0; right < n; right++) {
          const before = product
          product *= lenses[right]
          const over = product >= limit
          if (over) {
            yield draw('take', `${before} · ${lenses[right]} = ${product} is not below ${limit}. The window has to give up lenses on the left.`, right, { pair: range(left, right), bad: [right] })
            const from = left, start = product
            while (product >= limit) product /= lenses[left++]
            const out = lenses.slice(from, left)
            yield { at: 'drop', say: `Divide by ${out.length < 6 ? out.join(', then by ') : `${out.length} lenses`}: ${start} becomes ${product}. ${left > right ? 'The window is empty now.' : `Now ${lensesAt(left, right)} ${left === right ? 'is' : 'are'} left.`}`, vars: { limit, left, right, product, total }, lenses: { cells: lenses, at: { left: Math.min(left, n - 1), right }, span: { window: [left, right] }, tone: { gone: range(0, from), bad: range(from, left), pair: range(left, right + 1) } } }
          }
          const long = right - left + 1
          total += long
          const names = range(left, right + 1).map((i) => times(lenses.slice(i, right + 1)))
          const who = long === 0 ? 'No group ends here' : long === 1 ? `One group ends here: ${names[0]}` : long < 4 ? `${long} groups end here: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : `${long} groups end here, one for each lens of the window`
          yield { at: over ? 'add' : ['take', 'add'], say: `${over ? '' : `${before} · ${lenses[right]} = ${product} fits. `}${who}. In all ${total}.`, vars: { limit, left, right, product, total }, lenses: { cells: lenses, at: { left: Math.min(left, n - 1), right }, span: { window: [left, right] }, tone: { gone: range(0, left), good: range(left, right + 1) } } }
        }
        yield { at: 'end', say: `Every lens has been the last one once. ${groupsOf(total)} ${total === 1 ? 'counts' : 'count'}.`, vars: { total }, lenses: { cells: lenses } }
        return total
      },
      code: {
        python: `
def count_groups(lenses, limit):
    if limit <= 1:                               #@ none
        return 0                                 #@ none
    left = total = 0                             #@ begin
    product = 1                                  #@ begin
    for right, lens in enumerate(lenses):
        product *= lens                          #@ take
        while product >= limit:                  #@ drop
            product //= lenses[left]             #@ drop
            left += 1                            #@ drop
        total += right - left + 1                #@ add
    return total                                 #@ end
`,
        js: `
function countGroups(lenses, limit) {
  if (limit <= 1) return 0;                      //@ none
  let left = 0, product = 1, total = 0;          //@ begin
  for (let right = 0; right < lenses.length; right++) {
    product *= lenses[right];                    //@ take
    while (product >= limit) {                   //@ drop
      product /= lenses[left];                   //@ drop
      left++;                                    //@ drop
    }
    total += right - left + 1;                   //@ add
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long countGroups(int[] lenses, int limit) {
    if (limit <= 1) return 0;                    //@ none
    int left = 0, product = 1;                   //@ begin
    long total = 0;                              //@ begin
    for (int right = 0; right < lenses.length; right++) {
      product *= lenses[right];                  //@ take
      while (product >= limit) {                 //@ drop
        product /= lenses[left];                 //@ drop
        left++;                                  //@ drop
      }
      total += right - left + 1;                 //@ add
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countGroups(const vector<int>& lenses, int limit) {
  if (limit <= 1) return 0;                      //@ none
  int left = 0, product = 1, n = lenses.size();  //@ begin
  long long total = 0;                           //@ begin
  for (int right = 0; right < n; right++) {
    product *= lenses[right];                    //@ take
    while (product >= limit) {                   //@ drop
      product /= lenses[left];                   //@ drop
      left++;                                    //@ drop
    }
    total += right - left + 1;                   //@ add
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a product through that is exactly the limit',
      js: `
function countGroups(lenses, limit) {
  if (limit < 1) return 0;
  let left = 0, product = 1, total = 0;
  for (let right = 0; right < lenses.length; right++) {
    product *= lenses[right];
    while (product > limit) product /= lenses[left++];
    total += right - left + 1;
  }
  return total;
}
`,
    },
    {
      name: 'Adds only one group for each last lens',
      js: `
function countGroups(lenses, limit) {
  if (limit <= 1) return 0;
  let left = 0, product = 1, total = 0;
  for (let right = 0; right < lenses.length; right++) {
    product *= lenses[right];
    while (product >= limit) product /= lenses[left++];
    if (left <= right) total++;
  }
  return total;
}
`,
    },
    {
      name: 'Begins again with an empty window when the product is too large',
      js: `
function countGroups(lenses, limit) {
  let run = 0, product = 1, total = 0;
  for (const lens of lenses) {
    product *= lens;
    run++;
    if (product >= limit) { product = lens; run = 1; }
    if (product >= limit) { product = 1; run = 0; }
    total += run;
  }
  return total;
}
`,
    },
    {
      name: 'Has no answer for a limit of 0 or 1',
      js: `
function countGroups(lenses, limit) {
  let left = 0, product = 1, total = 0;
  for (let right = 0; right < lenses.length; right++) {
    product *= lenses[right];
    while (left < lenses.length && product >= limit) product /= lenses[left++];
    total += right - left + 1;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting products that reach the limit', text: 'Less than the limit means that the limit itself is out. So the window has to shrink while the product is larger or equal, not only while it is larger.', wrong: 'Lets a product through that is exactly the limit', shows: { lenses: [5, 2], limit: 10 } },
    { title: 'Adding one instead of the length', text: 'A window of three lenses that counts holds three groups with this last lens: all three, the last two, and the last one alone. The groups that end earlier have been added before.', wrong: 'Adds only one group for each last lens', shows: { lenses: [3, 2, 1], limit: 10 } },
    { title: 'Throwing the whole window away', text: 'If the product is too large, it is often enough to divide by the first lens. Those that stay form more groups with the new lens.', wrong: 'Begins again with an empty window when the product is too large', shows: { lenses: [5, 2, 3], limit: 12 } },
    { title: 'Forgetting a limit of 0 or 1', text: 'Then even the empty window with its product 1 is not below the limit. The inner loop runs past `right`, and lengths below 0 are added.', wrong: 'Has no answer for a limit of 0 or 1', shows: { lenses: [1, 4], limit: 1 } },
  ],
  questions: [
    { q: 'Why does the length of the window give the number of groups?', a: 'Fix the last lens. A group is then given by its first lens, and exactly the lenses in the window can be the first one. So there are as many groups as lenses in the window.' },
    { q: 'What if the list may contain a 0?', a: 'A group with a 0 has the product 0 and counts for every limit above 0, however long it is. Cut the list at the zeros, count the parts with the window, and add for each last lens all first lenses up to the zero before it.' },
    { q: 'Could I add logarithms instead of multiplying?', a: 'Yes, a product below the limit is a sum of logarithms below the logarithm of the limit. That helps when products get too large for the number type. But logarithms are rounded, and just at the limit the answer can then be wrong.' },
    { q: 'Is the product always exact when I divide?', a: 'Yes. Only a lens that was multiplied in before is divided out, so the division leaves no remainder. In JavaScript the numbers stay far below the size up to which whole numbers are exact.' },
    { q: 'How do I count the groups with a product of at least the limit?', a: 'Take the number of all groups, n · (n + 1) / 2, and subtract those below the limit.' },
  ],
  related: ['count-stretches-with-exactly-k-kinds', 'shortest-stretch-with-enough-sum', 'product-of-all-other-numbers'],
}
