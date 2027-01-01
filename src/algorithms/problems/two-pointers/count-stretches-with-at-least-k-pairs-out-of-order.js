const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const pairsSaid = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const SHELF = { type: 'row', label: 'shelf' }
// The shortest stretch of a shelf that falls all the way and holds k pairs
const lengthFor = (k) => { let w = 1; while ((w * (w - 1)) / 2 < k) w++; return w }

// The walk with both ends. With a tree the numbers inside are drawn as well, sorted and counted
function* walkBoth({ shelf, k }, tree) {
  const values = [...new Set(shelf)].sort((a, b) => a - b), n = shelf.length
  let left = 0, pairs = 0, count = 0
  const counted = (from, to, tone) => (tree ? { inside: { rows: [values.map((v) => shelf.slice(from, to).filter((x) => x === v).length)], top: values, tone: Object.fromEntries(Object.entries(tone).map(([name, vs]) => [name, vs.map((v) => [0, values.indexOf(v)])])) } } : {})
  const draw = (from, to, tone) => ({ cells: shelf, at: { left: from, right: to }, span: { stretch: [from, to] }, tone: { good: range(0, from).filter((i) => !tone.now?.includes(i)), ...tone } })
  const starts = () => (left ? ` ${left === 1 ? 'The one start' : `All ${left} starts`} left of the stretch ${left === 1 ? 'is' : 'are'} enough, so count is ${count}.` : ' No start is enough yet.')
  yield { at: 'begin', say: tree ? `Sort the numbers that occur: ${list(values)}. The tree will count how many of each are inside the stretch.` : 'Both ends of the stretch begin on the left. So far nothing is inside.', vars: { k, pairs, count }, shelf: { cells: shelf }, ...counted(0, 0, {}) }
  for (let right = 0; right < n; right++) {
    const larger = range(left, right).filter((i) => shelf[i] > shelf[right])
    pairs += larger.length
    const enough = pairs >= k
    if (!enough) count += left
    yield { at: ['enter', ...(enough ? [] : ['count'])], say: `${shelf[right]} comes in, ${larger.length ? `and ${larger.length === 1 ? '1 larger one is' : `${larger.length} larger ones are`} inside` : 'and no larger one is inside'}. That makes ${pairsSaid(pairs)}${enough ? ', which is enough.' : `.${starts()}`}`, vars: { k, pairs, count }, shelf: draw(left, right, { now: [right], pair: larger }), ...counted(left, right + 1, { now: [shelf[right]], pair: values.filter((v) => larger.some((i) => shelf[i] === v)) }) }
    while (left <= right && pairs >= k) {
      const out = left, smaller = range(left + 1, right + 1).filter((i) => shelf[i] < shelf[out])
      left++
      pairs -= smaller.length
      const done = left > right || pairs < k
      if (done) count += left
      yield { at: ['leave', ...(done ? ['count'] : [])], say: `${shelf[out]} goes out on the left. It stood in front of ${smaller.length ? `${smaller.length} smaller ${smaller.length === 1 ? 'one' : 'ones'}` : 'no smaller one'}, so ${pairsSaid(pairs)} ${pairs === 1 ? 'is' : 'are'} left.${done ? starts() : ' Still enough.'}`, vars: { k, pairs, count }, shelf: draw(left, right, { now: [out], pair: smaller }), ...counted(left, right + 1, { pair: values.filter((v) => smaller.some((i) => shelf[i] === v)) }) }
    }
  }
  yield { at: 'end', say: `Every book was the right end once. Return ${count}.`, vars: { k, pairs, count }, shelf: { cells: shelf }, ...counted(left, n, {}) }
  return count
}

// The usual mistakes differ in one line each. This is what they share
const wrongWalk = ({ gain = 'right - left - upTo(ranks[right])', loss = 'upTo(ranks[left] - 1)', again = 'while (left <= right && pairs >= k)', keep = 'count += left;' }) => `
function messyStretches(shelf, k) {
  const sorted = [...new Set(shelf)].sort((a, b) => a - b), rankOf = new Map(sorted.map((x, i) => [x, i + 1]));
  const ranks = shelf.map((x) => rankOf.get(x)), tree = Array(sorted.length + 1).fill(0);
  const add = (rank, change) => { for (; rank < tree.length; rank += rank & -rank) tree[rank] += change; };
  const upTo = (rank) => { let sum = 0; for (; rank > 0; rank -= rank & -rank) sum += tree[rank]; return sum; };
  let left = 0, pairs = 0, count = 0;
  for (let right = 0; right < shelf.length; right++) {
    pairs += ${gain};
    add(ranks[right], 1);
    ${again} {
      add(ranks[left], -1);
      pairs -= ${loss};
      left++;
    }
    ${keep}
  }
  return count;
}
`

export default {
  rank: 3018,
  title: 'Count stretches with at least k pairs out of order',
  known: ['inversions of a list'],
  also: ['subarrays with at least k inversions', 'count subarrays by inversion count', 'sliding window inversions', 'two pointers with a BIT'],
  level: 'hard',
  sections: ['sliding-window', 'range-queries'],
  parts: { 'two-pointers': 'ends-of-a-stretch', 'sliding-window': 'count-subarrays', 'range-queries': 'count-and-rank' },
  tags: ['two pointers', 'sliding window', 'fenwick tree', 'coordinate compression'],
  topics: ['fenwick-trees', 'arrays'],
  about: 'The books on a shelf are mixed up. Count the stretches of the shelf in which k pairs or more stand the wrong way round.',

  task: [
    'Each book of a long series has its number on the back. `shelf` holds these numbers from left to right, as the books stand now. Some numbers occur more than once.',
    'Two books are a pair out of order if the one further left has the larger number. They need not stand side by side. Two books with the same number are no such pair.',
    'A stretch is one or more books that stand next to each other on the shelf. Return how many stretches have at least `k` pairs out of order among their books.',
  ],
  call: {
    name: 'messyStretches',
    takes: {
      shelf: { type: 'int[]', label: 'Book numbers', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Pairs that are needed', min: 0, max: 1000000000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { shelf: [7, 2, 5, 4, 4, 1], k: 3 }, out: 5, why: 'The first four, the first five and all six books have enough pairs. So do 2 5 4 4 1 and 5 4 4 1. In 4 4 1 there are only 2.' },
    { in: { shelf: [3, 3, 3], k: 1 }, out: 0, why: 'Equal numbers are never out of order, so no stretch has a pair.' },
    { in: { shelf: [1, 9, 4], k: 0 }, out: 6, why: 'No pair is needed. So every stretch counts: three single books, two with two books and one with all three.' },
  ],
  limits: [
    { is: '1 to 100,000 books', so: 'There are up to 5,000,050,000 stretches. That does not fit into 32 bits, and looking at each of them takes too long.' },
    { is: 'Book numbers from 1 to 1,000,000,000', so: 'A table with one place for each possible number would be far too large. Only the numbers that occur matter.' },
    { is: 'k from 0 to 1,000,000,000', so: 'For k = 0 each stretch counts, also a single book.' },
  ],
  hints: [
    'Suppose a stretch has enough pairs. What do you know about every longer stretch that contains it?',
    'Fix the right end. From some start on to the left all stretches are enough. How does this start move when the right end goes one book further?',
    'A book that comes in on the right makes a pair with each larger one inside. One that goes out on the left takes a pair with each smaller one. You need something that counts these quickly.',
  ],
  asks: {
    views: { shelf: SHELF },
    *steps({ shelf }) {
      const draw = (say, a, b, tone, more = {}) => ({ say, vars: { k: 3 }, shelf: { cells: shelf, span: a === undefined ? {} : { stretch: [a, b, tone] }, tone: more } })
      yield draw('Six books. We look for stretches with at least 3 pairs out of order.')
      yield draw('7 stands left of 4, so the two are out of order. That there are books between them does not matter.', undefined, 0, '', { pair: [0, 3] })
      yield draw('The two 4 have the same number. They are no such pair.', undefined, 0, '', { bad: [3, 4] })
      yield draw('In 7 2 5 4 there are four pairs: 7 and 2, 7 and 5, 7 and 4, 5 and 4. That is enough.', 0, 3, 'good')
      yield draw('In 4 4 1 there are only two: each 4 with the 1. This stretch does not count.', 3, 5, 'bad')
      yield draw('Five stretches have 3 pairs or more: three that begin with the 7, one with the 2 and one with the 5.', undefined, 0, '', { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'A single book', in: { shelf: [5], k: 0 }, breaks: 'Asking for two books at least. With k = 0 a single book is a stretch that counts.', catches: ['Forgets the single books when k is 0'] },
    { name: 'Nothing is needed', in: { shelf: [2, 1, 3, 3], k: 0 }, breaks: 'A left end that always leaves one book inside. With k = 0 the stretch may run empty, and all 10 stretches count.', catches: ['Forgets the single books when k is 0', 'Counts each right end once'] },
    { name: 'The partner stands far away', in: { shelf: [6, 8, 2], k: 2 }, breaks: 'Comparing neighbours only. The 2 makes a pair with the 8 beside it and with the 6 further left.', catches: ['Compares neighbours only'] },
    { name: 'Twins in front of a small one', in: { shelf: [8, 8, 3], k: 3 }, breaks: 'Taking two equal numbers for a pair. Without them there are only 2 pairs, and no stretch is enough.', catches: ['Counts equal numbers as a pair'] },
    { name: 'Two messy books on the right', in: { shelf: [5, 6, 2, 1], k: 1 }, breaks: 'Counting only the shortest stretch for each right end. All stretches that begin further left have enough pairs too.', catches: ['Counts each right end once'] },
    { name: 'A small book goes out first', in: { shelf: [1, 4, 3, 2], k: 3 }, breaks: 'Taking off the larger books when the left one goes out. Nothing is smaller than the 1, so no pair is lost with it.', catches: ['Takes off the larger ones on the left'] },
    { name: 'One small book behind three large ones', in: { shelf: [3, 5, 4, 7, 1], k: 2 }, breaks: 'Moving the left end by one book for each right end. The 1 brings so many pairs that two books can go at once.', catches: ['Moves the left end once at most'] },
    { name: 'The largest and the smallest number', in: { shelf: [1000000000, 1, 500000000, 1], k: 3 }, breaks: 'A table with a place for every possible number. Only three different ones occur, and the tree needs no more places than that.' },
    { name: 'More pairs than there are', in: { shelf: [6, 5, 4, 3, 2, 1], k: 1000000000 }, breaks: 'Counting the stretch that is open at the end. The whole shelf has 15 pairs, so the answer is 0.' },
    { name: 'Largest size, nothing is needed', size: 100000, make: (r, n) => ({ shelf: range(0, n).map((i) => i + 1), k: 0 }), want: ({ shelf }) => (shelf.length * (shelf.length + 1)) / 2, breaks: 'An answer in 32 bits. There are 5,000,050,000 stretches, and all of them count.', catches: ['every-stretch', 'The answer runs over at 32 bits', 'Forgets the single books when k is 0'] },
    { name: 'Largest size, few pairs are needed', size: 100000, make: (r, n) => ({ shelf: r.ints(n, 1, 1000000000), k: Math.min(20, n) }), breaks: 'Looking at every stretch. A dozen books are enough nearly everywhere, so almost all of the 5 billion stretches count.', catches: ['every-stretch', 'The answer runs over at 32 bits', 'Takes off the larger ones on the left'] },
    { name: 'Largest size, only three numbers', size: 100000, make: (r, n) => ({ shelf: r.ints(n, 1, 3), k: Math.min(20, n) }), breaks: 'Taking equal numbers for a pair. Every third pair of books has the same number here, so that mistake shows at once.', catches: ['every-stretch', 'Counts equal numbers as a pair', 'The answer runs over at 32 bits'] },
    { name: 'Largest size, from large to small', size: 100000, make: (r, n) => ({ shelf: range(0, n).map((i) => 1000000000 - i), k: Math.min(1000000000, Math.floor((n * n) / 10)) }), want: ({ shelf, k }) => { const over = Math.max(0, shelf.length - lengthFor(k) + 1); return (over * (over + 1)) / 2 }, breaks: 'Looking through the whole stretch for each book that comes or goes. Here it always holds about 44,700 books.', catches: ['every-stretch', 'look-through-the-stretch'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ shelf: r.ints(n, 1, 1000000000), k: Math.min(1000000000, Math.floor((n * n) / 10)) }), breaks: 'Looking through the whole stretch once more. About 63,000 books are needed until a billion pairs are out of order.', catches: ['every-stretch', 'look-through-the-stretch', 'Compares neighbours only'] },
  ],
  random: (r, n) => (n === undefined ? { shelf: r.ints(r.int(1, 7), 1, 6), k: r.int(0, 5) } : { shelf: r.ints(n, 1, 1000000000), k: r.int(0, Math.min(1000000000, n * 20)) }),
  worst: (n) => ({ shelf: range(0, n).map((i) => n - i), k: Math.floor((n * n) / 8) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Count the pairs of every stretch',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are about n² / 2 stretches, and each time the right end moves the new book is compared with all books of the stretch. For 1,000 books that is over 100 million comparisons already.',
      idea: [
        'Choose a start and let the stretch grow to the right, one book at a time.',
        'The new book is out of order with each larger one that is already inside. Add these, and you have the pairs of the longer stretch. If there are `k` or more, count it.',
      ],
      right: 'Every stretch has one start and one right end, so it comes up exactly once. Each of its pairs is added when the right book of the pair comes in, neither earlier nor twice. So the number that is compared with `k` is the true one.',
      use: 'For a few hundred books, and to check a faster solution.',
      views: { shelf: SHELF, pairs: { type: 'row', label: 'pairs when the stretch ends here', index: false } },
      *steps({ shelf, k }) {
        const n = shelf.length
        let count = 0
        yield { at: 'begin', say: 'Choose a start and let the stretch grow to the right.', vars: { k, count }, shelf: { cells: shelf }, pairs: { cells: shelf.map(() => '') } }
        for (let left = 0; left < n; left++) {
          const sums = []
          for (let right = left; right < n; right++) sums.push((sums.at(-1) ?? 0) + range(left, right).filter((i) => shelf[i] > shelf[right]).length)
          const fit = sums.filter((x) => x >= k).length
          count += fit
          yield { at: [...(left < n - 1 ? ['look'] : []), ...(fit ? ['count'] : [])], say: `${sums.length === 1 ? `${shelf[left]} is the last book. Alone it has 0 pairs.` : `From ${shelf[left]} on the stretches have ${list(sums)} pairs.`} ${fit ? `${sums.length === 1 ? 'That is' : fit === 1 ? '1 of them has' : `${fit} of them have`} at least ${k}, so count is ${count}.` : sums.length === 1 ? 'That is not enough.' : `That is never ${k} or more.`}`, vars: { k, count }, shelf: { cells: shelf, at: { left }, tone: { gone: range(0, left), now: range(left, n) } }, pairs: { cells: [...range(0, left).map(() => ''), ...sums], tone: { good: sums.flatMap((x, i) => (x >= k ? [left + i] : [])) } } }
        }
        yield { at: 'end', say: `Every stretch had its turn. Return ${count}.`, vars: { k, count }, shelf: { cells: shelf }, pairs: { cells: shelf.map(() => '') } }
        return count
      },
      code: {
        python: `
def messy_stretches(shelf, k):
    count = 0                                             #@ begin
    for left in range(len(shelf)):
        pairs = 0
        for right in range(left, len(shelf)):
            for i in range(left, right):
                if shelf[i] > shelf[right]:               #@ look
                    pairs += 1
            if pairs >= k:
                count += 1                                #@ count
    return count                                          #@ end
`,
        js: `
function messyStretches(shelf, k) {
  let count = 0;                                          //@ begin
  for (let left = 0; left < shelf.length; left++) {
    let pairs = 0;
    for (let right = left; right < shelf.length; right++) {
      for (let i = left; i < right; i++) {
        if (shelf[i] > shelf[right]) pairs++;             //@ look
      }
      if (pairs >= k) count++;                            //@ count
    }
  }
  return count;                                           //@ end
}
`,
        java: `
class Solution {
  static long messyStretches(int[] shelf, int k) {
    long count = 0;                                       //@ begin
    for (int left = 0; left < shelf.length; left++) {
      long pairs = 0;
      for (int right = left; right < shelf.length; right++) {
        for (int i = left; i < right; i++) {
          if (shelf[i] > shelf[right]) pairs++;           //@ look
        }
        if (pairs >= k) count++;                          //@ count
      }
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long messyStretches(const vector<int>& shelf, int k) {
  const int n = shelf.size();
  long long count = 0;                                    //@ begin
  for (int left = 0; left < n; left++) {
    long long pairs = 0;
    for (int right = left; right < n; right++) {
      for (int i = left; i < right; i++) {
        if (shelf[i] > shelf[right]) pairs++;             //@ look
      }
      if (pairs >= k) count++;                            //@ count
    }
  }
  return count;                                           //@ end
}
`,
      },
    },
    {
      id: 'look-through-the-stretch',
      name: 'Move both ends, look through the stretch',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each book comes in once and goes out once. Both times the whole stretch is looked through, and it can hold up to n books. If few pairs are needed it stays short, and this is quick.',
      idea: [
        'A stretch with enough pairs stays enough when it gets longer, because no pair ever goes away by that. So for each right end there is a border: all starts up to it are enough, all behind it are not.',
        'When the right end goes one book further, the border can only move to the right. So both ends walk over the shelf once.',
        'Let a book in on the right and add the larger ones inside. While there are enough pairs, take the left book out and subtract the smaller ones behind it. Then all `left` starts that were passed are enough.',
      ],
      right: 'After the inner loop the stretch from `left` on has fewer than `k` pairs, and so has every shorter one with the same right end. The one that begins a book earlier had enough when `left` moved on, and a right end further to the right only adds pairs. So exactly the starts before `left` count, and there are `left` of them.',
      use: 'When k is small, so that the stretch never gets long. It needs no extra memory.',
      views: { shelf: SHELF },
      steps: (input) => walkBoth(input, false),
      code: {
        python: `
def messy_stretches(shelf, k):
    left, pairs, count = 0, 0, 0                          #@ begin
    for right in range(len(shelf)):
        pairs += sum(shelf[i] > shelf[right] for i in range(left, right))  #@ enter
        while left <= right and pairs >= k:
            pairs -= sum(shelf[i] < shelf[left] for i in range(left, right + 1))  #@ leave
            left += 1                                     #@ leave
        count += left                                     #@ count
    return count                                          #@ end
`,
        js: `
function messyStretches(shelf, k) {
  let left = 0, pairs = 0, count = 0;                     //@ begin
  for (let right = 0; right < shelf.length; right++) {
    for (let i = left; i < right; i++) {
      if (shelf[i] > shelf[right]) pairs++;               //@ enter
    }
    while (left <= right && pairs >= k) {
      for (let i = left; i <= right; i++) {
        if (shelf[i] < shelf[left]) pairs--;              //@ leave
      }
      left++;                                             //@ leave
    }
    count += left;                                        //@ count
  }
  return count;                                           //@ end
}
`,
        java: `
class Solution {
  static long messyStretches(int[] shelf, int k) {
    int left = 0, pairs = 0;                              //@ begin
    long count = 0;                                       //@ begin
    for (int right = 0; right < shelf.length; right++) {
      for (int i = left; i < right; i++) {
        if (shelf[i] > shelf[right]) pairs++;             //@ enter
      }
      while (left <= right && pairs >= k) {
        for (int i = left; i <= right; i++) {
          if (shelf[i] < shelf[left]) pairs--;            //@ leave
        }
        left++;                                           //@ leave
      }
      count += left;                                      //@ count
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long messyStretches(const vector<int>& shelf, int k) {
  const int n = shelf.size();
  int left = 0, pairs = 0;                                //@ begin
  long long count = 0;                                    //@ begin
  for (int right = 0; right < n; right++) {
    for (int i = left; i < right; i++) {
      if (shelf[i] > shelf[right]) pairs++;               //@ enter
    }
    while (left <= right && pairs >= k) {
      for (int i = left; i <= right; i++) {
        if (shelf[i] < shelf[left]) pairs--;              //@ leave
      }
      left++;                                             //@ leave
    }
    count += left;                                        //@ count
  }
  return count;                                           //@ end
}
`,
      },
    },
    {
      id: 'ask-a-fenwick-tree',
      name: 'Move both ends, ask a Fenwick tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each book comes in once and goes out once. Both times the tree is changed and asked, with at most 17 steps each. For 100,000 books that is less than 7 million steps, plus the sorting at the start.',
      idea: [
        'Both ends move as before: while the stretch has enough pairs, the left book goes out, and then every start that was passed is enough.',
        'But nobody looks through the stretch any more. Sort the numbers that occur and give each its rank, 1 for the smallest. A Fenwick tree keeps for each rank how many such books are inside, and it adds up all counts to a given rank in a few steps.',
        'A book that comes in on the right makes a pair with all that are inside, except those up to its own rank. A book that goes out on the left takes one pair with each book of a lower rank.',
      ],
      right: 'The left book stands in front of all others, so it can only be out of order with smaller ones. The right book stands behind all others, so only with larger ones. These are just the two numbers that the tree gives. So `pairs` is true after every move, and the border it finds is the right one: more books never mean fewer pairs, so it never has to go back.',
      use: 'For any k. The same tree helps whenever both ends of a stretch move and you have to know how many inside are smaller or larger.',
      views: { shelf: SHELF, inside: { type: 'grid', label: 'how many of each number are inside' } },
      steps: (input) => walkBoth(input, true),
      code: {
        python: `
def messy_stretches(shelf, k):
    rank = {x: i + 1 for i, x in enumerate(sorted(set(shelf)))}  #@ begin
    ranks = [rank[x] for x in shelf]                      #@ begin
    tree = [0] * (len(rank) + 1)                          #@ begin
    left, pairs, count = 0, 0, 0                          #@ begin
    for right in range(len(shelf)):
        pairs += right - left - up_to(tree, ranks[right])  #@ enter
        add(tree, ranks[right], 1)                        #@ enter
        while left <= right and pairs >= k:
            add(tree, ranks[left], -1)                    #@ leave
            pairs -= up_to(tree, ranks[left] - 1)         #@ leave
            left += 1                                     #@ leave
        count += left                                     #@ count
    return count                                          #@ end


def add(tree, rank, change):
    while rank < len(tree):
        tree[rank] += change
        rank += rank & -rank


def up_to(tree, rank):
    total = 0
    while rank > 0:
        total += tree[rank]
        rank -= rank & -rank
    return total
`,
        js: `
function messyStretches(shelf, k) {
  const sorted = [...new Set(shelf)].sort((a, b) => a - b);  //@ begin
  const rank = new Map(sorted.map((x, i) => [x, i + 1]));  //@ begin
  const ranks = shelf.map((x) => rank.get(x));            //@ begin
  const tree = Array(sorted.length + 1).fill(0);          //@ begin
  let left = 0, pairs = 0, count = 0;                     //@ begin
  for (let right = 0; right < shelf.length; right++) {
    pairs += right - left - upTo(tree, ranks[right]);     //@ enter
    add(tree, ranks[right], 1);                           //@ enter
    while (left <= right && pairs >= k) {
      add(tree, ranks[left], -1);                         //@ leave
      pairs -= upTo(tree, ranks[left] - 1);               //@ leave
      left++;                                             //@ leave
    }
    count += left;                                        //@ count
  }
  return count;                                           //@ end
}

function add(tree, rank, change) {
  for (; rank < tree.length; rank += rank & -rank) tree[rank] += change;
}

function upTo(tree, rank) {
  let total = 0;
  for (; rank > 0; rank -= rank & -rank) total += tree[rank];
  return total;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long messyStretches(int[] shelf, int k) {
    int n = shelf.length;
    int[] sorted = Arrays.stream(shelf).sorted().distinct().toArray();  //@ begin
    int[] ranks = new int[n];                             //@ begin
    for (int i = 0; i < n; i++) ranks[i] = Arrays.binarySearch(sorted, shelf[i]) + 1;  //@ begin
    int[] tree = new int[sorted.length + 1];              //@ begin
    int left = 0, pairs = 0;                              //@ begin
    long count = 0;                                       //@ begin
    for (int right = 0; right < n; right++) {
      pairs += right - left - upTo(tree, ranks[right]);   //@ enter
      add(tree, ranks[right], 1);                         //@ enter
      while (left <= right && pairs >= k) {
        add(tree, ranks[left], -1);                       //@ leave
        pairs -= upTo(tree, ranks[left] - 1);             //@ leave
        left++;                                           //@ leave
      }
      count += left;                                      //@ count
    }
    return count;                                         //@ end
  }

  static void add(int[] tree, int rank, int change) {
    for (; rank < tree.length; rank += rank & -rank) tree[rank] += change;
  }

  static int upTo(int[] tree, int rank) {
    int total = 0;
    for (; rank > 0; rank -= rank & -rank) total += tree[rank];
    return total;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void add(vector<int>& tree, int rank, int change) {
  for (; rank < (int)tree.size(); rank += rank & -rank) tree[rank] += change;
}

int upTo(const vector<int>& tree, int rank) {
  int total = 0;
  for (; rank > 0; rank -= rank & -rank) total += tree[rank];
  return total;
}

long long messyStretches(const vector<int>& shelf, int k) {
  const int n = shelf.size();
  vector<int> sorted = shelf, ranks;                      //@ begin
  sort(sorted.begin(), sorted.end());                     //@ begin
  sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());  //@ begin
  for (int x : shelf) {
    ranks.push_back(lower_bound(sorted.begin(), sorted.end(), x) - sorted.begin() + 1);  //@ begin
  }
  vector<int> tree(sorted.size() + 1);                    //@ begin
  int left = 0, pairs = 0;                                //@ begin
  long long count = 0;                                    //@ begin
  for (int right = 0; right < n; right++) {
    pairs += right - left - upTo(tree, ranks[right]);     //@ enter
    add(tree, ranks[right], 1);                           //@ enter
    while (left <= right && pairs >= k) {
      add(tree, ranks[left], -1);                         //@ leave
      pairs -= upTo(tree, ranks[left] - 1);               //@ leave
      left++;                                             //@ leave
    }
    count += left;                                        //@ count
  }
  return count;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Compares neighbours only', js: wrongWalk({ gain: 'right > left && shelf[right - 1] > shelf[right] ? 1 : 0', loss: 'left < right && shelf[left] > shelf[left + 1] ? 1 : 0' }) },
    { name: 'Counts equal numbers as a pair', js: wrongWalk({ gain: 'right - left - upTo(ranks[right] - 1)', loss: 'upTo(ranks[left])' }) },
    { name: 'Counts each right end once', js: wrongWalk({ keep: 'if (left > 0) count++;' }) },
    { name: 'Takes off the larger ones on the left', js: wrongWalk({ loss: 'right - left - upTo(ranks[left])' }) },
    { name: 'Moves the left end once at most', js: wrongWalk({ again: 'if (left <= right && pairs >= k)' }) },
    { name: 'Forgets the single books when k is 0', js: wrongWalk({ again: 'while (left < right && pairs >= k)' }) },
    { name: 'The answer runs over at 32 bits', js: wrongWalk({ keep: 'count = (count + left) | 0;' }) },
  ],
  mistakes: [
    { title: 'A pair need not stand side by side', text: 'It is easy to compare each book with the next one only. But a large number on the left is out of order with every smaller one behind it, however far away that is.', wrong: 'Compares neighbours only', shows: { shelf: [2, 3, 1], k: 2 } },
    { title: 'One stretch for each right end', text: 'When the stretch has enough pairs, it is not only this one that counts. Every start further left gives a longer stretch, and that has at least as many pairs. Add all starts at once.', wrong: 'Counts each right end once', shows: { shelf: [1, 3, 2], k: 1 } },
    { title: 'The wrong side goes off', text: 'Coming in and going out are not the same. On the right a book meets larger ones in front of it. On the left it has smaller ones behind it, and these pairs go away.', wrong: 'Takes off the larger ones on the left', shows: { shelf: [1, 3, 2], k: 1 } },
    { title: 'Equal numbers slip in', text: 'The tree is asked up to the own rank when a book comes in, and up to the rank below when one goes out. One rank more or less, and two books with the same number count as a pair.', wrong: 'Counts equal numbers as a pair', shows: { shelf: [6, 6], k: 1 } },
    { title: 'The left end stops too early', text: 'One small book on the right can bring many pairs at once. Then several books have to go out before the stretch has too few. The left end moves in a loop, not with a single test.', wrong: 'Moves the left end once at most', shows: { shelf: [3, 4, 5, 1], k: 1 } },
  ],
  questions: [
    { q: 'How do I count the stretches with exactly k pairs?', a: 'Take the number for at least k and subtract the number for at least k + 1. That is two walks. Looking for exactly k with one pair of pointers does not work, because many starts can have the same number of pairs.' },
    { q: 'And those with fewer than k pairs?', a: 'There are n · (n + 1) / 2 stretches in all. Subtract the answer, or add `right - left + 1` in each round in place of `left`.' },
    { q: 'Why not keep the numbers of the stretch in a sorted list?', a: 'Binary search would find the place quickly. But to put a number in, all behind it move one place, up to 100,000 each time. In the worst case that is O(n²) again, only with small steps.' },
    { q: 'Can merge sort count the pairs here as well?', a: 'It counts the pairs of one fixed list in O(n log n). Here both ends move 200,000 times together, and merge sort would have to begin anew each time.' },
    { q: 'Can the number of pairs inside run over at 32 bits?', a: 'Not in this walk. Before a book comes in, there are fewer than k pairs, and it adds fewer than 100,000. So the sum stays below 1,000,100,000. All pairs of the whole shelf together could be nearly 5 billion.' },
  ],
  related: ['count-the-inversions', 'count-stretches-with-k-odd-numbers', 'stretches-with-all-three-letters', 'numbers-above-x-in-a-range', 'order-from-counts-of-larger-ones', 'smaller-numbers-to-the-right'],
}
