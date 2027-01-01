const M = 1000000007
const times = (a, b) => Number((BigInt(a) * BigInt(b)) % 1000000007n)
const power = (base, e) => { let out = 1; for (let b = base; e > 0; e = Math.floor(e / 2), b = times(b, b)) if (e % 2) out = times(out, b); return out }
const factorial = (n) => { let out = 1; for (let i = 2; i <= n; i++) out = times(out, i); return out }
const choose = (n, k) => times(factorial(n), power(times(factorial(k), factorial(n - k)), M - 2))
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
// Different numbers up to most, in any order
const different = (r, n, most) => {
  const all = new Set()
  while (all.size < n) all.add(r.int(1, most))
  return r.shuffle([...all])
}
// The frame that grows from the numbers: the two below each one, and the one above
const hung = (lanterns) => {
  const kids = lanterns.map(() => [null, null]), above = lanterns.map(() => null)
  for (let i = 1; i < lanterns.length; i++) {
    let at = 0
    for (;;) {
      const side = lanterns[i] < lanterns[at] ? 0 : 1
      if (kids[at][side] === null) { kids[at][side] = i; above[i] = at; break }
      at = kids[at][side]
    }
  }
  return { kids, above }
}
// 1 to n, hung level by level, so that the frame stays as flat as it can be
const evenly = (n) => {
  const out = [], waiting = [[1, n]]
  for (const [lo, hi] of waiting) if (lo <= hi) {
    const middle = (lo + hi) >> 1
    out.push(middle)
    waiting.push([lo, middle - 1], [middle + 1, hi])
  }
  return out
}
// A top lantern in the middle, then one down on the left and one up on the right by turns
const twoBranches = (n) => {
  const top = (n >> 1) + 1, out = [top]
  for (let i = 1; out.length < n; i++) {
    if (top - i >= 1) out.push(top - i)
    if (top + i <= n) out.push(top + i)
  }
  return out
}

export default {
  rank: 13008,
  title: 'Orders that build the same search tree',
  also: ['ways to reorder an array to get the same BST', 'insertion orders of a binary search tree', 'heap orders of a tree'],
  level: 'hard',
  sections: ['binary-trees', 'number-theory'],
  parts: { 'search-trees': 'build-a-search-tree', 'binary-trees': 'shapes-of-trees', 'number-theory': 'combinatorics' },
  tags: ['tree', 'combinations', 'recursion', 'remainders', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Numbered lanterns find their place on a frame one after another. In how many orders does each one end up at the same place?',

  task: [
    'A frame of lanterns grows downwards. Each lantern has a number and two hooks below it. The first one hangs at the very top. Every later one starts at the top lantern: a smaller number goes to the left hook, a larger one to the right. If that hook is taken, the same is done at the lantern that hangs there, until a hook is free.',
    'You get `lanterns`, all numbers in the order in which they were hung. No number occurs twice. In how many orders can the same lanterns be hung so that each one ends up in exactly the same place? The given order counts as well.',
    'This can be a huge number. Return the remainder when it is divided by 1,000,000,007.',
  ],
  call: {
    name: 'sameFrame',
    takes: { lanterns: { type: 'int[]', label: 'Numbers in the order of hanging', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 13 } },
    gives: 'int',
    valid({ lanterns }) {
      const seen = new Set()
      for (const x of lanterns) {
        if (seen.has(x)) return `Lantern ${x} is there twice. Each number may occur only once.`
        seen.add(x)
      }
    },
  },
  examples: [
    { in: { lanterns: [40, 15, 60, 25, 5, 75] }, out: 20, why: '40 has to come first. 15 must come before 5 and 25, and 60 before 75. There are 20 orders that keep to this.' },
    { in: { lanterns: [80, 10, 65, 30] }, out: 1, why: 'Every lantern hangs below the one before, so no two of them can change places.' },
    { in: { lanterns: [9, 4, 12, 2] }, out: 3, why: '9 is first and 4 comes before 2. The 12 can come right after the 9, between 4 and 2, or last.' },
  ],
  limits: [
    { is: '1 to 200,000 lanterns', so: 'They can all hang below each other. Then walking down for each one takes 20 billion steps.' },
    { is: 'Numbers from 1 to 1,000,000,000', so: 'Only their order counts, not how far they are apart.' },
    { is: 'Divided by 1,000,000,007', met: ({ lanterns }) => lanterns.length > 19, so: 'Products of two remainders need 64 bits. In JavaScript they are too large for a plain number.' },
  ],
  hints: [
    'Which lantern has to be the first one in every order? And what do the lanterns on its left have to do with those on its right?',
    'Left and right never get in each other\'s way, so both rows can be mixed like two packs of cards. In how many ways can 3 cards and 2 cards be mixed without changing the order inside each pack?',
    'Only the number of lanterns in each branch counts. Write all numbers in a row by size: which stretch of it hangs below a lantern, itself included, and what ends this stretch?',
  ],
  asks: {
    views: { order: { type: 'row', label: 'order of hanging', index: false }, tree: { type: 'tree', label: 'the frame' } },
    *steps({ lanterns }) {
      const wanted = hung(lanterns), draw = (say, order, n, tone, same = true) => {
        const now = hung(order.slice(0, n))
        return { say, order: { cells: order, tone: { kept: range(0, n), ...tone } }, tree: { cells: order.slice(0, n), kids: now.kids, tone: same ? tone : { bad: tone.bad.filter((i) => i < n) } } }
      }
      yield draw('40 is hung first. 15 is smaller and goes to the left, 60 is larger and goes to the right.', lanterns, 3, { now: [1, 2] })
      yield draw('25 is smaller than 40, so it goes left. There it meets 15, is larger and takes the right hook of 15.', lanterns, 4, { now: [3] })
      yield { say: 'With 5 and 75 the frame is complete.', order: { cells: lanterns, tone: { now: [4, 5] } }, tree: { cells: lanterns, kids: wanted.kids, tone: { now: [4, 5] } } }
      yield draw('In another order, 40, 60, 75, 15, 5, 25, all end up in the same places. So this order counts too.', [40, 60, 75, 15, 5, 25], 6, { good: range(0, 6) })
      yield draw('If 25 comes before 15, it takes the hook below 40, and 15 hangs below 25. That is another frame.', [40, 25, 15, 60, 5, 75], 6, { bad: [1, 2] })
      yield { say: '20 orders give the frame we want, the given one included.', order: { cells: lanterns, tone: { good: range(0, 6) } }, tree: { cells: lanterns, kids: wanted.kids, tone: { good: range(0, 6) } } }
    },
  },
  hidden: [
    { name: 'A single lantern', in: { lanterns: [1000000000] }, breaks: 'Counting an empty hook as 0 orders. One lantern can be hung in exactly one order.' },
    { name: 'Left and right by turns', in: { lanterns: [12, 31, 18, 25, 20] }, breaks: 'Mixing lanterns that hang below each other. The frame is one long branch that bends three times, and only one order builds it.' },
    { name: 'A long branch beside a short one', in: { lanterns: [50, 30, 80, 20, 10] }, breaks: 'Hanging level by level, or one side completely before the other. 80 can come at any of four places: before, between or after 30, 20 and 10.', catches: ['Goes level by level', 'Hangs one side completely before the other', 'Counts all later lanterns, not those of its part'] },
    { name: 'Two branches of two', in: { lanterns: [6, 3, 11, 1, 9] }, breaks: 'Taking only the two orders that finish one side first. There are six, because the sides can take turns.', catches: ['Hangs one side completely before the other', 'Goes level by level'] },
    { name: 'The part lies on the left', in: { lanterns: [90, 70, 20, 80, 10, 30] }, breaks: 'Measuring the part of 90 only to the right. Nothing is larger than 90, and still all six belong to its part.', catches: ['Measures each part only to the right'] },
    { name: 'More orders than the divisor', in: { lanterns: [32, 16, 48, 8, 24, 40, 56, 4, 12, 20, 28, 36, 44, 52, 60, 2, 10, 18, 26, 34] }, breaks: 'Dividing two remainders as if they were whole numbers. These 20 lanterns can be hung in far more than 1,000,000,007 orders.', catches: ['Divides after taking the remainder'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Dividing the remainders. The number of orders has hundreds of thousands of digits here.', catches: ['Divides after taking the remainder', 'Measures each part only to the right'] },
    { name: 'Largest size, evenly spread', size: 200000, make: (r, n) => ({ lanterns: evenly(n) }), breaks: 'Going level by level. The frame has only 18 levels, and nearly half of all lanterns have two below them.', catches: ['Goes level by level', 'Divides after taking the remainder'] },
    { name: 'Largest size, one long branch', size: 200000, make: 'worst', want: () => 1, breaks: 'Walking down for each lantern, or splitting the list again and again. Each one hangs below all that came before.', catches: ['split-by-the-first', 'hang-them-for-real'] },
    { name: 'Largest size, two long branches', size: 200000, make: (r, n) => ({ lanterns: twoBranches(n) }), want: ({ lanterns }) => choose(lanterns.length - 1, lanterns.filter((x) => x < lanterns[0]).length), breaks: 'Walking down for each lantern. Two branches of 100,000 can be mixed in any way that keeps the order in each.', catches: ['split-by-the-first', 'hang-them-for-real', 'Hangs one side completely before the other', 'Divides after taking the remainder'] },
  ],
  random: (r, n = r.chance(0.15) ? 13 : r.int(1, 9)) => ({ lanterns: different(r, n, n > 30 ? 1000000000 : 5 * n) }),
  worst: (n) => ({ lanterns: range(1, n + 1) }),

  approaches: [
    {
      id: 'split-by-the-first',
      name: 'Split by the first one and mix both sides',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each lantern goes through all later ones of its part. In a long branch that is n - 1, then n - 2 and so on, 20 billion for 200,000 lanterns. On average it is only about n log n.',
      idea: [
        'The first lantern of the list hangs on top, so it is the first one in every order that counts. All smaller ones go to its left, all larger ones to its right.',
        'Lanterns on the left never meet those on the right. So take any good order for the left side and any good one for the right, and mix them like two packs of cards: with l and r cards you choose which l of the l + r turns belong to the left. Then do the same with both sides.',
        'Collect everything that is multiplied in `above` and everything that is divided in `below`. Divide once at the end, by multiplying with the inverse of `below`.',
      ],
      right: 'An order builds this frame exactly if the top one comes first and the smaller ones, read on their own, build the left part and the larger ones the right part. Each pair of such orders can be mixed in "l + r choose l" ways, and every good order of the whole comes from exactly one pair and one way to mix. So the numbers are multiplied.',
      use: 'When you want to explain where the number comes from, and the lists are short or well mixed.',
      views: { part: { type: 'row', label: 'the part that is split now', index: false }, tree: { type: 'tree', label: 'the frame, with the ways to mix' } },
      *steps({ lanterns }) {
        const n = lanterns.length, frame = hung(lanterns), at = new Map(lanterns.map((x, i) => [x, i])), notes = {}, done = [], waiting = [lanterns]
        let above = 1, below = 1
        yield { at: 'fact', say: n === 1 ? 'There is only one lantern.' : `First note in how many orders 0 to ${n - 1} lanterns can come: ${listed(range(0, n).map(factorial))}. These are the factorials.`, vars: { above, below }, part: { cells: lanterns }, tree: { cells: lanterns, kids: frame.kids } }
        while (waiting.length) {
          const part = waiting.pop()
          if (!part.length) continue
          const [first] = part, small = part.filter((x) => x < first), large = part.filter((x) => x > first), ways = choose(part.length - 1, small.length)
          const draw = { part: { cells: part, tone: { now: [0], pair: part.map((x, i) => i).filter((i) => part[i] < first), kept: part.map((x, i) => i).filter((i) => part[i] > first) } } }
          if (part.length > 1) notes[at.get(first)] = ways
          const tree = { cells: lanterns, kids: frame.kids, notes: { ...notes }, tone: { gone: [...done], now: [at.get(first)], pair: small.map((x) => at.get(x)), kept: large.map((x) => at.get(x)) } }
          if (part.length > 1) {
            above = times(above, factorial(part.length - 1))
            below = times(below, times(factorial(small.length), factorial(large.length)))
            waiting.push(small, large)
          }
          const say = part.length === 1 ? `${first} is alone in its part, so there is nothing to mix.` : !small.length || !large.length ? `${first} comes before ${part.length === 2 ? `${part[1]}, the only other one` : `the other ${part.length - 1}`} of its part. ${part.length === 2 ? 'So' : `All are ${small.length ? 'smaller' : 'larger'}, so`} there is nothing to mix: 1 way.` : `${first} comes first in its part. ${small.length} smaller and ${large.length} larger can be mixed in ${ways} ways.`
          yield { at: part.length > 1 ? ['first', 'mix'] : 'alone', say, vars: { above, below }, ...draw, tree }
          done.push(at.get(first))
        }
        const orders = times(above, power(below, M - 2))
        yield { at: 'done', say: n > 12 ? `Divide the remainder above by the one below, with the inverse. ${orders} remains.` : `Divide ${above} by ${below}. That makes ${orders}, the product of all the ways to mix.`, vars: { above, below }, part: { cells: [] }, tree: { cells: lanterns, kids: frame.kids, notes, tone: { good: range(0, n) } } }
        return orders
      },
      code: {
        python: `
def same_frame(lanterns):
    M = 1_000_000_007
    fact = [1]
    for i in range(1, len(lanterns)):
        fact.append(fact[-1] * i % M)              #@ fact
    above = below = 1
    waiting = [lanterns]
    while waiting:
        part = waiting.pop()
        if len(part) < 2:
            continue                               #@ alone
        small = [x for x in part if x < part[0]]   #@ first
        large = [x for x in part if x > part[0]]   #@ first
        above = above * fact[len(part) - 1] % M    #@ mix
        below = below * fact[len(small)] % M * fact[len(large)] % M   #@ mix
        waiting += [small, large]
    return above * pow(below, M - 2, M) % M        #@ done
`,
        js: `
const M = 1000000007;

function times(a, b) {
  return (((a * (b >>> 16)) % M) * 65536 + a * (b & 65535)) % M;
}

function power(a, e) {
  let out = 1;
  for (; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) out = times(out, a);
    a = times(a, a);
  }
  return out;
}

function sameFrame(lanterns) {
  const fact = [1];
  for (let i = 1; i < lanterns.length; i++) {
    fact.push(times(fact[i - 1], i));              //@ fact
  }
  let above = 1, below = 1;
  const waiting = [lanterns];
  while (waiting.length > 0) {
    const part = waiting.pop();
    if (part.length < 2) continue;                 //@ alone
    const small = part.filter(x => x < part[0]);   //@ first
    const large = part.filter(x => x > part[0]);   //@ first
    above = times(above, fact[part.length - 1]);   //@ mix
    below = times(below, times(fact[small.length], fact[large.length]));   //@ mix
    waiting.push(small, large);
  }
  return times(above, power(below, M - 2));        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final long M = 1_000_000_007;

  static int sameFrame(int[] lanterns) {
    long[] fact = new long[lanterns.length];
    fact[0] = 1;
    for (int i = 1; i < fact.length; i++) fact[i] = fact[i - 1] * i % M;   //@ fact
    long above = 1, below = 1;
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.push(lanterns);
    while (!waiting.isEmpty()) {
      int[] part = waiting.pop();
      if (part.length < 2) continue;               //@ alone
      int count = 0, s = 0, l = 0;
      for (int x : part) if (x < part[0]) count++;   //@ first
      int[] small = new int[count], large = new int[part.length - 1 - count];   //@ first
      for (int x : part) {
        if (x < part[0]) small[s++] = x;           //@ first
        if (x > part[0]) large[l++] = x;           //@ first
      }
      above = above * fact[part.length - 1] % M;   //@ mix
      below = below * fact[small.length] % M * fact[large.length] % M;   //@ mix
      waiting.push(small);
      waiting.push(large);
    }
    return (int) (above * power(below, M - 2) % M);   //@ done
  }

  static long power(long a, long e) {
    long out = 1;
    for (; e > 0; e /= 2, a = a * a % M) if (e % 2 == 1) out = out * a % M;
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long M = 1000000007;

long long power(long long a, long long e) {
  long long out = 1;
  for (; e > 0; e /= 2, a = a * a % M) if (e % 2) out = out * a % M;
  return out;
}

int sameFrame(vector<int>& lanterns) {
  vector<long long> fact(lanterns.size(), 1);
  for (size_t i = 1; i < fact.size(); i++) fact[i] = fact[i - 1] * i % M;   //@ fact
  long long above = 1, below = 1;
  vector<vector<int>> waiting = {lanterns};
  while (!waiting.empty()) {
    vector<int> part = move(waiting.back()), small, large;
    waiting.pop_back();
    if (part.size() < 2) continue;                 //@ alone
    for (int x : part) {
      if (x < part[0]) small.push_back(x);         //@ first
      if (x > part[0]) large.push_back(x);         //@ first
    }
    above = above * fact[part.size() - 1] % M;     //@ mix
    below = below * fact[small.size()] % M * fact[large.size()] % M;   //@ mix
    waiting.push_back(move(small));
    waiting.push_back(move(large));
  }
  return above * power(below, M - 2) % M;          //@ done
}
`,
      },
    },
    {
      id: 'hang-them-for-real',
      name: 'Hang them all and count what is below each',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A lantern passes everything that hangs above its place. In a frame that is well spread these are about 20, in one long branch up to 199,999. Counting afterwards takes n steps.',
      idea: [
        'Forget the mixing for a moment and take all orders of the n lanterns, 1 · 2 · … · n of them. Which of them build this frame? Those in which every lantern comes before everything that hangs below it.',
        'If a part of the frame has s lanterns, its top one is the first of them in one out of s orders. So each part divides the number of all orders by its own size, and what remains at the end is the answer.',
        'Hang the lanterns as told and remember above each one which it hangs on. Then go from the last one back to the first and add its size to the one above.',
      ],
      right: 'Take all orders in equal measure. That the top of a part comes first there says nothing about the order among the others of this part. So for two parts, one inside the other or side by side, the two conditions do not influence each other, and the shares 1 / s may be multiplied. Going backwards is right, because what hangs below a lantern was hung later and has its full size already.',
      use: 'When the frame is there already, or has to be built anyway. Then the count is a single walk.',
      views: { tree: { type: 'tree', label: 'the frame, later with the size of each part' }, order: { type: 'row', label: 'order of hanging', index: false } },
      *steps({ lanterns }) {
        const n = lanterns.length, { above } = hung(lanterns), size = lanterns.map(() => 1), notes = {}
        let orders = 1, parts = 1
        for (let i = 1; i < n; i++) {
          const way = []
          for (let at = above[i]; at !== null; at = above[at]) way.unshift(at)
          const last = way.at(-1)
          yield { at: 'hang', say: `${lanterns[i]} passes ${listed(way.map((k) => lanterns[k]))} and hangs to the ${lanterns[i] < lanterns[last] ? 'left' : 'right'} below ${lanterns[last]}.`, vars: {}, tree: { cells: lanterns.slice(0, i + 1), kids: hung(lanterns.slice(0, i + 1)).kids, tone: { now: [i], pair: way } }, order: { cells: lanterns, tone: { kept: range(0, i), now: [i] } } }
        }
        const kids = hung(lanterns).kids
        for (let i = n - 1; i >= 0; i--) {
          orders = times(orders, i + 1)
          parts = times(parts, size[i])
          notes[i] = size[i]
          if (i) size[above[i]] += size[i]
          yield { at: ['size', ...(i ? ['add'] : [])], say: `The part of ${lanterns[i]} has ${size[i] === 1 ? '1 lantern' : `${size[i]} lanterns`}. ${i ? `Add ${size[i] === 1 ? 'it' : 'them'} to ${lanterns[above[i]]}.` : 'That is the whole frame.'}`, vars: { orders, parts }, tree: { cells: lanterns, kids, notes: { ...notes }, tone: { kept: range(i + 1, n), now: [i], pair: i ? [above[i]] : [] } }, order: { cells: lanterns, tone: { kept: range(i + 1, n), now: [i] } } }
        }
        const out = times(orders, power(parts, M - 2))
        yield { at: 'done', say: n > 12 ? `Divide the remainder of all orders by that of all sizes, with the inverse. ${out} remains.` : `${n === 1 ? 'One lantern has' : `${n} lanterns have`} ${orders} order${orders > 1 ? 's' : ''} in all. Divided by all sizes, ${parts}, that makes ${out}.`, vars: { orders, parts }, tree: { cells: lanterns, kids, notes, tone: { good: range(0, n) } }, order: { cells: lanterns, tone: { good: range(0, n) } } }
        return out
      },
      code: {
        python: `
def same_frame(lanterns):
    M, n = 1_000_000_007, len(lanterns)
    left, right, above, size = [-1] * n, [-1] * n, [-1] * n, [1] * n
    for i in range(1, n):
        at = 0
        while True:
            side = left if lanterns[i] < lanterns[at] else right
            if side[at] < 0:
                break
            at = side[at]
        side[at], above[i] = i, at                 #@ hang
    orders = parts = 1
    for i in range(n - 1, -1, -1):
        orders = orders * (i + 1) % M              #@ size
        parts = parts * size[i] % M                #@ size
        if i > 0:
            size[above[i]] += size[i]              #@ add
    return orders * pow(parts, M - 2, M) % M       #@ done
`,
        js: `
const M = 1000000007;

function times(a, b) {
  return (((a * (b >>> 16)) % M) * 65536 + a * (b & 65535)) % M;
}

function power(a, e) {
  let out = 1;
  for (; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) out = times(out, a);
    a = times(a, a);
  }
  return out;
}

function sameFrame(lanterns) {
  const n = lanterns.length;
  const left = Array(n).fill(-1), right = Array(n).fill(-1);
  const above = Array(n).fill(-1), size = Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    let at = 0, side;
    while (true) {
      side = lanterns[i] < lanterns[at] ? left : right;
      if (side[at] < 0) break;
      at = side[at];
    }
    side[at] = i;                                  //@ hang
    above[i] = at;                                 //@ hang
  }
  let orders = 1, parts = 1;
  for (let i = n - 1; i >= 0; i--) {
    orders = times(orders, i + 1);                 //@ size
    parts = times(parts, size[i]);                 //@ size
    if (i > 0) size[above[i]] += size[i];          //@ add
  }
  return times(orders, power(parts, M - 2));       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final long M = 1_000_000_007;

  static int sameFrame(int[] lanterns) {
    int n = lanterns.length;
    int[] left = new int[n], right = new int[n], above = new int[n], size = new int[n];
    Arrays.fill(size, 1);
    for (int i = 1; i < n; i++) {
      int at = 0;
      while (true) {
        int[] side = lanterns[i] < lanterns[at] ? left : right;
        if (side[at] == 0) {
          side[at] = i;                            //@ hang
          break;
        }
        at = side[at];
      }
      above[i] = at;                               //@ hang
    }
    long orders = 1, parts = 1;
    for (int i = n - 1; i >= 0; i--) {
      orders = orders * (i + 1) % M;               //@ size
      parts = parts * size[i] % M;                 //@ size
      if (i > 0) size[above[i]] += size[i];        //@ add
    }
    return (int) (orders * power(parts, M - 2) % M);   //@ done
  }

  static long power(long a, long e) {
    long out = 1;
    for (; e > 0; e /= 2, a = a * a % M) if (e % 2 == 1) out = out * a % M;
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long M = 1000000007;

long long power(long long a, long long e) {
  long long out = 1;
  for (; e > 0; e /= 2, a = a * a % M) if (e % 2) out = out * a % M;
  return out;
}

int sameFrame(vector<int>& lanterns) {
  int n = lanterns.size();
  vector<int> left(n, -1), right(n, -1), above(n, -1), size(n, 1);
  for (int i = 1; i < n; i++) {
    int at = 0;
    while (true) {
      vector<int>& side = lanterns[i] < lanterns[at] ? left : right;
      if (side[at] < 0) {
        side[at] = i;                              //@ hang
        break;
      }
      at = side[at];
    }
    above[i] = at;                                 //@ hang
  }
  long long orders = 1, parts = 1;
  for (int i = n - 1; i >= 0; i--) {
    orders = orders * (i + 1) % M;                 //@ size
    parts = parts * size[i] % M;                   //@ size
    if (i > 0) size[above[i]] += size[i];          //@ add
  }
  return orders * power(parts, M - 2) % M;         //@ done
}
`,
      },
    },
    {
      id: 'stretches-by-size',
      name: 'Measure each part in the row by size',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. After that each lantern is put on the pile once and taken off once, whatever the frame looks like.',
      idea: [
        'The answer is still the number of all orders, divided by the size of each part. But these sizes can be read without a frame.',
        'Write the lanterns in a row by their numbers. What hangs below a lantern, itself included, is a stretch of this row. It reaches to both sides until a lantern comes that was hung earlier, because such a one sends the smaller and the larger ones different ways.',
        'Go through the row once and keep the lanterns whose stretch is still open on a pile, with the place where it begins. If a lantern was hung earlier than the one on top, that stretch ends here, and its beginning goes over to the new one.',
      ],
      right: 'A lantern x hangs below y exactly if, among all lanterns with numbers from x to y, y was hung first. Otherwise an earlier one in between would have sent them to different sides. So the part of y is the longest stretch around y in which y is the earliest. The pile holds lanterns that were hung later and later, so a new one closes exactly those that are later than itself.',
      use: 'The one to take. It does not care how deep the frame is, and it needs no recursion.',
      views: { tree: { type: 'tree', label: 'the frame, only to compare' }, row: { type: 'row', label: 'numbers by size', index: false }, times: { type: 'row', label: 'hung as number', index: false } },
      *steps({ lanterns }) {
        const n = lanterns.length, { kids } = hung(lanterns), order = range(0, n).sort((a, b) => lanterns[a] - lanterns[b]), row = order.map((i) => lanterns[i]), hungAs = order.map((i) => i + 1), waiting = [], notes = {}, closed = []
        let orders = 1, parts = 1
        const draw = (now, span) => {
          const tone = { kept: [...closed], pair: waiting.map(([, , k]) => k).filter((k) => k !== now), now: now < n ? [now] : [] }
          return { tree: { cells: lanterns, kids, notes: { ...notes }, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((k) => order[k])])) }, row: { cells: row, tone, ...(span ? { span: { part: span } } : { span: {} }) }, times: { cells: hungAs, tone } }
        }
        yield { at: 'sort', say: n === 1 ? 'One lantern, so the row has one place.' : 'Write the numbers in a row by size, and below each one as which lantern it was hung.', vars: { orders, parts }, ...draw(n) }
        for (let k = 0; k <= n; k++) {
          const time = k < n ? order[k] : -1, gone = []
          let begin = k
          if (k < n) orders = times(orders, k + 1)
          while (waiting.length && waiting.at(-1)[0] > time) {
            const [, from, place] = waiting.pop()
            begin = from
            parts = times(parts, k - begin)
            notes[order[place]] = k - begin
            gone.push([row[place], k - begin])
            closed.push(place)
          }
          const sizes = listed(gone.map(([x, s]) => `${x} has ${s}`)), before = waiting.at(-1)
          if (k < n) waiting.push([time, begin, k])
          const say = k === n ? `Behind the last number all stretches end: ${sizes}.` : gone.length ? `${row[k]} was hung ${nth(time + 1)}, earlier than ${listed(gone.map(([x]) => x))}. ${gone.length > 1 ? 'Their stretches end' : 'So this stretch ends'} here: ${sizes}.` : before ? `${row[k]} was hung ${nth(time + 1)}, later than ${row[before[2]]}. So it hangs below it, and both stretches stay open.` : `${row[k]} was hung ${nth(time + 1)}. Its stretch is open, so put it on the pile.`
          yield { at: [...(k < n ? ['next'] : []), ...(gone.length ? ['close'] : []), ...(k < n ? ['open'] : [])], say, vars: { orders, parts }, ...draw(k, k < n ? [begin, k] : undefined) }
        }
        const out = times(orders, power(parts, M - 2))
        const all = range(0, n)
        yield { at: 'done', say: n > 12 ? `Divide the remainder of all orders by that of all sizes, with the inverse. ${out} remains.` : `There are ${orders} orders in all, and all sizes multiplied make ${parts}. ${out === 1 ? 'Only 1 is' : `So ${out} are`} left.`, vars: { orders, parts }, tree: { cells: lanterns, kids, notes, tone: { good: all } }, row: { cells: row, tone: { good: all }, span: {} }, times: { cells: hungAs, tone: { good: all } } }
        return out
      },
      code: {
        python: `
def same_frame(lanterns):
    M, n = 1_000_000_007, len(lanterns)
    order = sorted(range(n), key=lanterns.__getitem__)   #@ sort
    orders = parts = 1
    waiting = []
    for k in range(n + 1):
        time = order[k] if k < n else -1
        begin = k
        while waiting and waiting[-1][0] > time:
            begin = waiting.pop()[1]               #@ close
            parts = parts * (k - begin) % M        #@ close
        if k < n:
            orders = orders * (k + 1) % M          #@ next
            waiting.append((time, begin))          #@ open
    return orders * pow(parts, M - 2, M) % M       #@ done
`,
        js: `
const M = 1000000007;

function times(a, b) {
  return (((a * (b >>> 16)) % M) * 65536 + a * (b & 65535)) % M;
}

function power(a, e) {
  let out = 1;
  for (; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) out = times(out, a);
    a = times(a, a);
  }
  return out;
}

function sameFrame(lanterns) {
  const n = lanterns.length;
  const order = lanterns.map((x, i) => i);
  order.sort((a, b) => lanterns[a] - lanterns[b]);   //@ sort
  let orders = 1, parts = 1;
  const waiting = [];
  for (let k = 0; k <= n; k++) {
    const time = k < n ? order[k] : -1;
    let begin = k;
    while (waiting.length > 0 && waiting[waiting.length - 1][0] > time) {
      begin = waiting.pop()[1];                    //@ close
      parts = times(parts, k - begin);             //@ close
    }
    if (k < n) {
      orders = times(orders, k + 1);               //@ next
      waiting.push([time, begin]);                 //@ open
    }
  }
  return times(orders, power(parts, M - 2));       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final long M = 1_000_000_007;

  static int sameFrame(int[] lanterns) {
    int n = lanterns.length;
    long[] order = new long[n];
    for (int i = 0; i < n; i++) order[i] = ((long) lanterns[i] << 20) + i;
    Arrays.sort(order);                            //@ sort
    long orders = 1, parts = 1;
    Deque<int[]> waiting = new ArrayDeque<>();
    for (int k = 0; k <= n; k++) {
      int time = k < n ? (int) (order[k] & ((1 << 20) - 1)) : -1, begin = k;
      while (!waiting.isEmpty() && waiting.peek()[0] > time) {
        begin = waiting.pop()[1];                  //@ close
        parts = parts * (k - begin) % M;           //@ close
      }
      if (k < n) {
        orders = orders * (k + 1) % M;             //@ next
        waiting.push(new int[] {time, begin});     //@ open
      }
    }
    return (int) (orders * power(parts, M - 2) % M);   //@ done
  }

  static long power(long a, long e) {
    long out = 1;
    for (; e > 0; e /= 2, a = a * a % M) if (e % 2 == 1) out = out * a % M;
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const long long M = 1000000007;

long long power(long long a, long long e) {
  long long out = 1;
  for (; e > 0; e /= 2, a = a * a % M) if (e % 2) out = out * a % M;
  return out;
}

int sameFrame(vector<int>& lanterns) {
  int n = lanterns.size();
  vector<int> order(n);
  for (int i = 0; i < n; i++) order[i] = i;
  sort(order.begin(), order.end(),                 //@ sort
       [&](int a, int b) { return lanterns[a] < lanterns[b]; });
  long long orders = 1, parts = 1;
  vector<pair<int, int>> waiting;
  for (int k = 0; k <= n; k++) {
    int time = k < n ? order[k] : -1, begin = k;
    while (!waiting.empty() && waiting.back().first > time) {
      begin = waiting.back().second;               //@ close
      waiting.pop_back();                          //@ close
      parts = parts * (k - begin) % M;             //@ close
    }
    if (k < n) {
      orders = orders * (k + 1) % M;               //@ next
      waiting.push_back({time, begin});            //@ open
    }
  }
  return orders * power(parts, M - 2) % M;         //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes level by level',
      js: `
function sameFrame(lanterns) {
  const M = 1000000007, n = lanterns.length, left = Array(n).fill(-1), right = Array(n).fill(-1), level = Array(n).fill(0), many = [1];
  for (let i = 1; i < n; i++) {
    let at = 0, side;
    while (true) {
      side = lanterns[i] < lanterns[at] ? left : right;
      if (side[at] < 0) break;
      at = side[at];
    }
    side[at] = i;
    level[i] = level[at] + 1;
    many[level[i]] = (many[level[i]] || 0) + 1;
  }
  let out = 1;
  for (const count of many) for (let k = 2; k <= count; k++) out = (out * k) % M;
  return out;
}
`,
    },
    {
      name: 'Hangs one side completely before the other',
      js: `
function sameFrame(lanterns) {
  const n = lanterns.length, order = lanterns.map((x, i) => i).sort((a, b) => lanterns[a] - lanterns[b]);
  const waiting = [];
  let out = 1;
  for (let k = 0; k <= n; k++) {
    const time = k < n ? order[k] : -1;
    let begin = k;
    while (waiting.length && waiting[waiting.length - 1][0] > time) {
      const [, first, place] = waiting.pop();
      begin = first;
      if (place > begin && place < k - 1) out = (out * 2) % 1000000007;
    }
    waiting.push([time, begin, k]);
  }
  return out;
}
`,
    },
    {
      name: 'Divides after taking the remainder',
      js: `
function sameFrame(lanterns) {
  const M = 1000000007, n = lanterns.length, order = lanterns.map((x, i) => i).sort((a, b) => lanterns[a] - lanterns[b]);
  const waiting = [];
  let orders = 1, parts = 1;
  for (let k = 0; k <= n; k++) {
    const time = k < n ? order[k] : -1;
    let begin = k;
    while (waiting.length && waiting[waiting.length - 1][0] > time) {
      begin = waiting.pop()[1];
      parts = (parts * (k - begin)) % M;
    }
    if (k < n) orders = (orders * (k + 1)) % M;
    waiting.push([time, begin]);
  }
  return Math.floor(orders / parts);
}
`,
    },
    {
      name: 'Counts all later lanterns, not those of its part',
      js: `
function sameFrame(lanterns) {
  const M = 1000000007n, n = lanterns.length, fact = [1n];
  for (let i = 1; i <= n; i++) fact.push((fact[i - 1] * BigInt(i)) % M);
  let above = 1n, below = 1n;
  for (let i = 0; i < n; i++) {
    let small = 0;
    for (let j = i + 1; j < n; j++) if (lanterns[j] < lanterns[i]) small++;
    above = (above * fact[n - 1 - i]) % M;
    below = (((below * fact[small]) % M) * fact[n - 1 - i - small]) % M;
  }
  let out = above;
  for (let e = M - 2n, a = below; e > 0n; e /= 2n, a = (a * a) % M) if (e % 2n) out = (out * a) % M;
  return Number(out);
}
`,
    },
    {
      name: 'Measures each part only to the right',
      js: `
function sameFrame(lanterns) {
  const M = 1000000007n, n = lanterns.length, order = lanterns.map((x, i) => i).sort((a, b) => lanterns[a] - lanterns[b]);
  const waiting = [];
  let orders = 1n, parts = 1n;
  for (let k = 0; k <= n; k++) {
    const time = k < n ? order[k] : -1;
    while (waiting.length && waiting[waiting.length - 1][0] > time) parts = (parts * BigInt(k - waiting.pop()[1])) % M;
    if (k < n) orders = (orders * BigInt(k + 1)) % M;
    waiting.push([time, k]);
  }
  let out = orders;
  for (let e = M - 2n, a = parts; e > 0n; e /= 2n, a = (a * a) % M) if (e % 2n) out = (out * a) % M;
  return Number(out);
}
`,
    },
  ],
  mistakes: [
    { title: 'Hanging level by level', text: 'A lantern only has to wait for those above it, not for its whole level. In the frame of 9, 4, 12 and 2 the 2 may come before the 12, although it hangs deeper.', wrong: 'Goes level by level', shows: { lanterns: [9, 4, 12, 2] } },
    { title: 'Doing one side first, then the other', text: 'That gives two orders for each lantern with two branches. But the sides can take turns as they like, and with l and r lanterns that makes "l + r choose l" ways.', wrong: 'Hangs one side completely before the other', shows: { lanterns: [6, 3, 11, 1, 9] } },
    { title: 'Dividing two remainders', text: 'After the division by 1,000,000,007 the quotient of two remainders says nothing. Multiply with the inverse instead. Since the divisor is prime, that is the number to the power of 1,000,000,005.', wrong: 'Divides after taking the remainder', shows: { lanterns: [32, 16, 48, 8, 24, 40, 56, 4, 12, 20, 28, 52, 60] } },
    { title: 'Counting lanterns outside the branch', text: 'For a lantern further down only those below it count. Others that are hung later may be smaller or larger too, but they went another way higher up.', wrong: 'Counts all later lanterns, not those of its part', shows: { lanterns: [50, 30, 80, 20, 10] } },
    { title: 'Multiplying with plain numbers in JavaScript', text: 'Two remainders multiplied can have 19 digits, and a plain number is exact only up to about 16. Split one factor into an upper and a lower half, or use `BigInt`, which is slower.' },
  ],
  questions: [
    { q: 'Why does only the size of each part count?', a: 'In one out of s orders the top of a part with s lanterns comes before all others of it. These shares can be multiplied, so the number of all orders is divided by every size once. What the numbers are plays no part any more.' },
    { q: 'Is that the same as multiplying the ways to mix?', a: 'Yes. The ways to mix are a factorial divided by two smaller ones. Multiplied over the whole frame nearly all of them cancel out, and of each part only its size remains below the line.' },
    { q: 'What is the inverse of a number here?', a: 'The number that gives the remainder 1 when both are multiplied. For a prime divisor p it is the number to the power of p - 2, and with squaring that takes about 30 rounds.' },
    { q: 'Does it work for trees with more than two branches?', a: 'The count does: all orders divided by the sizes of all parts holds for every tree in which a node has to come before everything below it. Only the trick with the sorted row needs a search tree.' },
    { q: 'Can I do it without a recursion?', a: 'All three ways here do. The first keeps the open parts in a list, the second walks backwards through the order of hanging, and the third uses a pile.' },
  ],
  related: ['how-many-search-trees-from-n-values', 'can-this-be-a-root-first-walk'],
}
