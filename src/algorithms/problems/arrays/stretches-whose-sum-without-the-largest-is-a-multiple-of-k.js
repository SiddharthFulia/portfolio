const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const choices = (n) => (n === 1 ? '1 choice' : `${n} choices`)
const times = (n) => (n === 1 ? 'once' : `${n} times`)
const restsOf = (prices, note) => prices.reduce((list, x) => [...list, (list.at(-1) + x) % note], [0])
// For each place the part of the row in which its price is the largest: no equal one before it, no larger one behind it
const areasOf = (prices) => prices.map((x, m) => {
  let a = m, b = m
  while (a > 0 && prices[a - 1] < x) a--
  while (b < prices.length - 1 && prices[b + 1] <= x) b++
  return [a, b]
})
const payable = (prices, note) => { let n = 0; for (let i = 0; i < prices.length; i++) for (let j = i, sum = 0, top = 0; j < prices.length; j++) { sum += prices[j]; top = Math.max(top, prices[j]); if ((sum - top) % note === 0) n++ } return n }
// 1 2 1 3 1 2 1 4 …: every largest price has equally long parts on both sides
const ruler = (n) => range(1, n + 1).map((i) => { let k = 1; while (i % 2 === 0) { i /= 2; k++ } return k })

export default {
  rank: 1016,
  title: 'Sum without the largest, a multiple of k',
  known: ['small to large', 'Cartesian tree'],
  also: ['count subarrays where sum minus maximum is divisible by k', 'interesting subarrays without the maximum', 'contribution of each maximum'],
  level: 'very hard',
  sections: ['hashing', 'stacks-and-queues'],
  parts: { arrays: 'all-stretches' },
  tags: ['divide and conquer', 'prefix sums', 'monotonic stack', 'remainders', 'binary search'],
  topics: ['arrays', 'divide-conquer'],
  about: 'Take things that stand side by side, and the dearest one is free. How often can the rest be paid with one kind of note?',

  task: [
    'At a flea market things stand in a row, and `prices` says what each of them costs. You may take one or more things that stand side by side. The dearest of them is free. When several are equally dear, only one of them is free.',
    'You have as many banknotes as you like, but all of them are worth `note`, and the seller gives no change. For how many choices can you pay the exact price? When there is nothing to pay, you can.',
    'Count by places, not by prices: if the same prices stand side by side somewhere else in the row, that is another choice.',
  ],
  call: {
    name: 'payExactly',
    takes: {
      prices: { type: 'int[]', label: 'Price of each thing', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      note: { type: 'int', label: 'Worth of a banknote', min: 1, max: 1000000000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { prices: [7, 5, 2, 2, 7, 3], note: 4 }, out: 10, why: 'Each single thing is free, that makes 6. Of 5, 2, 2 you pay 4, and of 2, 2, 7 as well. Of 5, 2, 2, 7, 3 you pay 12. And of the first five only one 7 is free: 5 + 2 + 2 + 7 = 16.' },
    { in: { prices: [6, 6, 6], note: 6 }, out: 6, why: 'One 6 is always free, and the others cost 0, 6 or 12. So every choice works.' },
    { in: { prices: [1, 2, 4], note: 10 }, out: 3, why: 'Only the three single things. For two or more you would have to pay 1, 2 or 3.' },
  ],
  limits: [
    { is: '1 to 100,000 things', so: 'There are 5 billion choices, and the number you return can be just as large. It needs 64 bits.' },
    { is: 'Prices and note from 1 to 1,000,000,000', so: 'Three dear things already cost more than a signed number of 32 bits can hold. Work with remainders, or with 64-bit numbers.' },
  ],
  time: 1500,
  hints: [
    'Without the free thing it would be a question about running sums: two of them with the same remainder make a choice that can be paid. What does the free thing change, if you know which one it is?',
    'Sort the choices by the thing that is free. For one thing, where may such a choice begin, and where may it end?',
    'Every beginning on the left goes with every end on the right, and that is too many pairs. But if you fix a beginning, the remainder at the end is known. So you can look it up, and you may choose which side to walk and which side to look up.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'what the things cost' } },
    *steps({ prices, note }) {
      const draw = (say, span, tone = {}) => ({ say, vars: { note }, prices: { cells: prices, span: span ? { taken: span } : {}, tone } })
      yield draw('Six things stand in a row, and you have only banknotes worth 4.')
      yield draw('Take the second to the fourth thing. The 5 is the dearest and free. You pay 2 + 2 = 4, one note.', [1, 3], { good: [1], pair: [2, 3] })
      yield draw('Take the first two. Now the 7 is free and you pay 5. One note is too little, and two are too much.', [0, 1], { bad: [1], good: [0] })
      yield draw('In the first five two things cost 7. Only one of them is free, and you pay 5 + 2 + 2 + 7 = 16, four notes.', [0, 4], { good: [0], pair: [1, 2, 3, 4] })
      yield draw('A single thing is always free. You pay nothing, and that counts as well.', [5, 5], { good: [5] })
      yield draw('There are 10 such choices. Return their number.')
    },
  },
  hidden: [
    { name: 'One thing', in: { prices: [7], note: 2 }, breaks: 'Asking for at least one banknote. The only thing is free, and nothing is left to pay.' },
    { name: 'Three equally dear things', in: { prices: [4, 4, 4], note: 8 }, breaks: 'Giving a choice to each of its dearest things, which counts it several times. Or letting all of them go for free.', catches: ['Counts ties for the largest several times', 'Takes away all of the largest ones'] },
    { name: 'A note worth 1', in: { prices: [5, 9, 2], note: 1 }, breaks: 'Counting only choices whose dearest thing stands in the left half. With notes worth 1 everything can be paid.', catches: ['Forgets a dearer one on the right'] },
    { name: 'The dearest one at the end', in: { prices: [1, 2, 1, 6], note: 3 }, breaks: 'Taking the free price away from a remainder and landing below 0. Then the lookup does not find what is there.', catches: ['Lets a remainder fall below 0', 'Forgets a dearer one on the right'] },
    { name: 'The note is larger than everything', in: { prices: [1, 2, 3, 4], note: 1000000000 }, breaks: 'Paying for the dearest thing as well. Here only single things work, because only they cost nothing.', catches: ['Pays for the largest as well'] },
    { name: 'Another dearest thing in each part', in: { prices: [2, 4, 9, 3, 3], note: 2 }, breaks: 'Giving away the dearest thing of the whole row. In the first two the 4 is free, and in the last two a 3.', catches: ['Takes the largest of the whole row'] },
    { name: 'Dear things', in: { prices: [1000000000, 1000000000, 1000000000], note: 1000000000 }, breaks: 'A sum in a signed number of 32 bits. Three of these things cost 3 billion before the free one is taken off.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, dearer and dearer', size: 100000, make: (r, n) => ({ prices: range(1, n + 1), note: 1000 }), breaks: 'Walking all beginnings of each thing. The free one is always the last, so there are as many beginnings as things before it, and just one end.', catches: ['every-choice', 'Forgets a dearer one on the right'] },
    { name: 'Largest size, cheaper and cheaper', size: 100000, make: (r, n) => ({ prices: range(1, n + 1).reverse(), note: 1000 }), breaks: 'The same the other way round: now each thing has one beginning and very many ends.', catches: ['every-choice'] },
    { name: 'Largest size, all equally dear', size: 100000, make: (r, n) => ({ prices: Array(n).fill(1000000000), note: 1000000000 }), want: ({ prices: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Every choice works, 5 billion of them. A count in 32 bits is too small, and ties are everywhere.', catches: ['every-choice', 'Adds up in 32 bits'] },
    { name: 'Largest size, halves within halves', size: 100000, make: (r, n) => ({ prices: ruler(n), note: 97 }), breaks: 'Hoping that one side is always short. Each dearest thing stands in the middle of its part here, which is the worst case for walking one side.', catches: ['every-choice', 'Takes the largest of the whole row'] },
    { name: 'Largest size, by chance, a small note', size: 100000, make: (r, n) => ({ prices: r.ints(n, 1, 1000000000), note: 7 }), breaks: 'Every mistake with remainders. About one choice in seven can be paid.', catches: ['every-choice', 'Lets a remainder fall below 0', 'Pays for the largest as well'] },
    { name: 'Largest size, by chance, a large note', size: 100000, make: (r, n) => ({ prices: r.ints(n, 1, 1000000000), note: 999999937 }), breaks: 'A box for each possible remainder, set up anew for each part. There are nearly a billion remainders, and hardly one comes twice.', catches: ['every-choice', 'Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ prices: r.ints(n, 1, n > 8 ? 1000000000 : r.pick([3, 6, 9])), note: n > 8 ? r.int(1, 1000) : r.int(1, 7) }),
  worst: (n) => ({ prices: ruler(n), note: 97 }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Work out every choice',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n · (n + 1) / 2 choices. Each one takes an addition, a comparison and a division with remainder, so 100,000 things need 5 billion rounds.',
      idea: [
        'Take each place as the beginning and add one thing after the other. Carry two numbers along, the sum and the largest price so far.',
        'What you have to pay is the sum without the largest price. When it leaves no remainder after division by `note`, the choice counts.',
      ],
      right: 'Each choice has one beginning and one end, and the two loops pass through each such pair once. Sum and largest price are brought up to date with each new thing, so at every end they belong to exactly the things between. Taking the largest price away once is what the seller does, also when several are equally dear.',
      use: 'For rows of a few thousand things, and to check the two other ways.',
      views: { prices: { type: 'row', label: 'prices, places counted from 0' }, pay: { type: 'row', label: 'to pay, when the choice ends here', index: false } },
      *steps({ prices, note }) {
        const n = prices.length
        let found = 0
        yield { at: 'begin', say: `Every choice gets its turn. You can pay it when the price is a multiple of ${note}.`, vars: { found }, prices: { cells: prices }, pay: { cells: prices.map(() => null) } }
        for (let first = 0; first < n; first++) {
          const pay = []
          for (let last = first, sum = 0, top = 0; last < n; last++) { sum += prices[last]; top = Math.max(top, prices[last]); pay.push(sum - top) }
          const good = range(0, pay.length).filter((k) => pay[k] % note === 0)
          found += good.length
          yield {
            at: ['add', 'count'],
            say: pay.length === 1 ? 'The last thing alone is free, so that one counts too.' : `From place ${first} on you pay ${pay.join(', ')}, depending on the end. ${good.length} of these ${good.length === 1 ? 'is a multiple' : 'are multiples'} of ${note}.`,
            vars: { first, found }, prices: { cells: prices, at: { first }, tone: { gone: range(0, first) } }, pay: { cells: [...range(0, first).map(() => null), ...pay], tone: { good: good.map((k) => k + first) } },
          }
        }
        yield { at: 'end', say: `All beginnings are done. ${choices(found)} can be paid.`, vars: { found }, prices: { cells: prices }, pay: { cells: prices.map(() => null) } }
        return found
      },
      code: {
        python: `
def pay_exactly(prices, note):
    found = 0                                       #@ begin
    for first in range(len(prices)):
        total = top = 0
        for last in range(first, len(prices)):
            total += prices[last]                   #@ add
            top = max(top, prices[last])            #@ add
            if (total - top) % note == 0:
                found += 1                          #@ count
    return found                                    #@ end
`,
        js: `
function payExactly(prices, note) {
  const n = prices.length;
  let found = 0;                                    //@ begin
  for (let first = 0; first < n; first++) {
    let total = 0, top = 0;
    for (let last = first; last < n; last++) {
      total += prices[last];                        //@ add
      if (prices[last] > top) top = prices[last];   //@ add
      if ((total - top) % note === 0) found++;      //@ count
    }
  }
  return found;                                     //@ end
}
`,
        java: `
class Solution {
  static long payExactly(int[] prices, int note) {
    int n = prices.length;
    long found = 0;                                 //@ begin
    for (int first = 0; first < n; first++) {
      long total = 0, top = 0;
      for (int last = first; last < n; last++) {
        total += prices[last];                      //@ add
        top = Math.max(top, prices[last]);          //@ add
        if ((total - top) % note == 0) found++;     //@ count
      }
    }
    return found;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long payExactly(const vector<int>& prices, int note) {
  int n = prices.size();
  long long found = 0;                              //@ begin
  for (int first = 0; first < n; first++) {
    long long total = 0, top = 0;
    for (int last = first; last < n; last++) {
      total += prices[last];                        //@ add
      if (prices[last] > top) top = prices[last];   //@ add
      if ((total - top) % note == 0) found++;       //@ count
    }
  }
  return found;                                     //@ end
}
`,
      },
    },
    {
      id: 'walk-the-shorter-side',
      name: 'For each free thing, walk the shorter side',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'A place is walked only when its side is the shorter one, and then the part it lies in is at least twice as long as this side. That can happen to one place about 17 times at most. So there are at most n · log n walks, and each makes two binary searches.',
      idea: [
        'Every choice belongs to the thing that is free, and with ties to the first of them. This thing has a part of the row in which it is the dearest: back to the last price that is at least as high, on to the next one that is higher. A stack finds all these parts in one walk.',
        'A choice of this thing begins somewhere in its left side and ends somewhere in its right side. Write down the remainders of the running sums. Then beginning and end fit when the remainder at the end is the one at the beginning plus the free price.',
        'So walk one side and look up in the other how often the wanted remainder occurs there. Always walk the shorter one. For the lookup, sort all places by remainder: then the same remainders stand together, in order of place, and two binary searches count those within a side.',
      ],
      right: 'Each choice has exactly one first dearest thing, and it begins and ends within the part of this thing. So it is counted there and nowhere else. What is paid is the running sum at the end minus the one at the beginning minus the free price, and that is a multiple of `note` exactly when the remainders fit as described.',
      use: 'When one dearest thing matters for other questions too, since the parts show which choices belong to it. On rows in random order most of the shorter sides are tiny.',
      views: { prices: { type: 'row', label: 'prices, places from 0, part of the free one', bars: true }, rest: { type: 'row', label: 'remainder before place 0, 1, 2 … and at the end' } },
      *steps({ prices, note }) {
        const n = prices.length, rest = restsOf(prices, note), areas = areasOf(prices)
        let found = 0
        yield { at: ['rest', 'sort'], say: `Write down the running sums, and of each only the remainder after division by ${note}. They begin with 0.`, vars: { found }, prices: { cells: prices }, rest: { cells: rest } }
        yield { at: 'area', say: 'A stack finds for each price how far it is the dearest. Now go through the prices: each one is the free one once.', vars: { found }, prices: { cells: prices }, rest: { cells: rest } }
        for (let m = 0; m < n; m++) {
          const [a, b] = areas[m], left = range(a, m + 1), right = range(m + 1, b + 2), begins = left.length < right.length, walk = begins ? left : right, other = begins ? right : left
          for (const [k, i] of walk.entries()) {
            const need = begins ? (rest[i] + prices[m]) % note : (((rest[i] - prices[m]) % note) + note) % note, fits = other.filter((j) => rest[j] === need)
            found += fits.length
            const intro = k ? '' : left.length + right.length === 2 ? `The ${prices[m]} at place ${m} is the dearest only for itself. ` : `The ${prices[m]} at place ${m} is free: ${left.length} beginning${left.length === 1 ? '' : 's'}, ${right.length} end${right.length === 1 ? '' : 's'}. `
            yield {
              at: begins ? 'begins' : 'ends',
              say: `${intro}${begins ? `Begin at ${i}, remainder ${rest[i]}: the end needs the remainder of ${rest[i]} + ${prices[m]}, that is ${need}.` : `End with remainder ${rest[i]}: the beginning needs the one of ${rest[i]} − ${prices[m]}, that is ${need}.`} ${fits.length ? `It is there ${times(fits.length)}.` : 'None has it.'}`,
              vars: { free: prices[m], need, found }, prices: { cells: prices, tone: { now: [m] }, span: { part: [a, b, 'kept'] } },
              rest: { cells: rest, tone: { now: [i], good: fits, pair: other.filter((j) => !fits.includes(j)) } },
            }
          }
        }
        yield { at: 'end', say: `Every thing was the free one. ${choices(found)} can be paid with notes of ${note}.`, vars: { found }, prices: { cells: prices }, rest: { cells: rest } }
        return found
      },
      code: {
        python: `
from bisect import bisect_left

def pay_exactly(prices, note):
    n = len(prices)
    size = n + 1
    rest = [0]
    for price in prices:
        rest.append((rest[-1] + price) % note)               #@ rest
    keys = sorted(r * size + i for i, r in enumerate(rest))  #@ sort

    def places(r, a, b):
        return bisect_left(keys, r * size + b) - bisect_left(keys, r * size + a)

    start, stop, stack = [0] * n, [n] * n, []
    for i in range(n):
        while stack and prices[stack[-1]] < prices[i]:       #@ area
            stop[stack.pop()] = i                            #@ area
        start[i] = stack[-1] + 1 if stack else 0             #@ area
        stack.append(i)                                      #@ area

    found = 0
    for m in range(n):
        a, b = start[m], stop[m]
        if m + 1 - a < b - m:
            for i in range(a, m + 1):                        #@ begins
                need = (rest[i] + prices[m]) % note          #@ begins
                found += places(need, m + 1, b + 1)          #@ begins
        else:
            for i in range(m + 1, b + 1):                    #@ ends
                need = (rest[i] - prices[m]) % note          #@ ends
                found += places(need, a, m + 1)              #@ ends
    return found                                             #@ end
`,
        js: `
function payExactly(prices, note) {
  const n = prices.length, size = n + 1;
  const rest = [0];
  for (let i = 0; i < n; i++) rest.push((rest[i] + prices[i]) % note);  //@ rest
  const keys = Float64Array.from(rest, (r, i) => r * size + i).sort();  //@ sort

  function below(key) {
    let a = 0, b = size;
    while (a < b) {
      const mid = (a + b) >> 1;
      if (keys[mid] < key) a = mid + 1;
      else b = mid;
    }
    return a;
  }
  const places = (r, a, b) => below(r * size + b) - below(r * size + a);

  const start = new Array(n).fill(0), stop = new Array(n).fill(n), stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length && prices[stack[stack.length - 1]] < prices[i]) {  //@ area
      stop[stack.pop()] = i;                                            //@ area
    }
    start[i] = stack.length ? stack[stack.length - 1] + 1 : 0;          //@ area
    stack.push(i);                                                      //@ area
  }

  let found = 0;
  for (let m = 0; m < n; m++) {
    const a = start[m], b = stop[m];
    if (m + 1 - a < b - m) {
      for (let i = a; i <= m; i++) {                                    //@ begins
        const need = (rest[i] + prices[m]) % note;                      //@ begins
        found += places(need, m + 1, b + 1);                            //@ begins
      }
    } else {
      for (let i = m + 1; i <= b; i++) {                                //@ ends
        const need = ((rest[i] - prices[m]) % note + note) % note;      //@ ends
        found += places(need, a, m + 1);                                //@ ends
      }
    }
  }
  return found;                                                         //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] keys;
  static long size;

  static int below(long key) {
    int a = 0, b = keys.length;
    while (a < b) {
      int mid = (a + b) / 2;
      if (keys[mid] < key) a = mid + 1;
      else b = mid;
    }
    return a;
  }

  static int places(long r, int a, int b) {
    return below(r * size + b) - below(r * size + a);
  }

  static long payExactly(int[] prices, int note) {
    int n = prices.length;
    size = n + 1;
    long[] rest = new long[n + 1];
    for (int i = 0; i < n; i++) rest[i + 1] = (rest[i] + prices[i]) % note;  //@ rest
    keys = new long[n + 1];
    for (int i = 0; i <= n; i++) keys[i] = rest[i] * size + i;           //@ sort
    Arrays.sort(keys);                                                   //@ sort

    int[] start = new int[n], stop = new int[n], stack = new int[n];
    Arrays.fill(stop, n);
    for (int i = 0, top = 0; i < n; i++) {
      while (top > 0 && prices[stack[top - 1]] < prices[i]) stop[stack[--top]] = i;  //@ area
      start[i] = top > 0 ? stack[top - 1] + 1 : 0;                       //@ area
      stack[top++] = i;                                                  //@ area
    }

    long found = 0;
    for (int m = 0; m < n; m++) {
      int a = start[m], b = stop[m];
      if (m + 1 - a < b - m) {
        for (int i = a; i <= m; i++) {                                   //@ begins
          long need = (rest[i] + prices[m]) % note;                      //@ begins
          found += places(need, m + 1, b + 1);                           //@ begins
        }
      } else {
        for (int i = m + 1; i <= b; i++) {                               //@ ends
          long need = ((rest[i] - prices[m]) % note + note) % note;      //@ ends
          found += places(need, a, m + 1);                               //@ ends
        }
      }
    }
    return found;                                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long payExactly(const vector<int>& prices, int note) {
  int n = prices.size();
  long long size = n + 1;
  vector<long long> rest(n + 1), keys(n + 1);
  for (int i = 0; i < n; i++) rest[i + 1] = (rest[i] + prices[i]) % note;  //@ rest
  for (int i = 0; i <= n; i++) keys[i] = rest[i] * size + i;             //@ sort
  sort(keys.begin(), keys.end());                                        //@ sort
  auto below = [&](long long key) {
    return lower_bound(keys.begin(), keys.end(), key) - keys.begin();
  };
  auto places = [&](long long r, int a, int b) {
    return below(r * size + b) - below(r * size + a);
  };

  vector<int> start(n), stop(n, n), stack;
  for (int i = 0; i < n; i++) {
    while (!stack.empty() && prices[stack.back()] < prices[i]) {         //@ area
      stop[stack.back()] = i;                                            //@ area
      stack.pop_back();                                                  //@ area
    }
    start[i] = stack.empty() ? 0 : stack.back() + 1;                     //@ area
    stack.push_back(i);                                                  //@ area
  }

  long long found = 0;
  for (int m = 0; m < n; m++) {
    int a = start[m], b = stop[m];
    if (m + 1 - a < b - m) {
      for (int i = a; i <= m; i++) {                                     //@ begins
        long long need = (rest[i] + prices[m]) % note;                   //@ begins
        found += places(need, m + 1, b + 1);                             //@ begins
      }
    } else {
      for (int i = m + 1; i <= b; i++) {                                 //@ ends
        long long need = ((rest[i] - prices[m]) % note + note) % note;   //@ ends
        found += places(need, a, m + 1);                                 //@ ends
      }
    }
  }
  return found;                                                          //@ end
}
`,
      },
    },
    {
      id: 'cut-in-the-middle',
      name: 'Cut in the middle, count across the cut',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The row is halved about 17 times. On each level every place is entered into a map once and asked for once, so there are about 2 · n · log n map steps.',
      idea: [
        'Cut the row in the middle. Choices that lie in one half are two smaller questions of the same kind. New are only those that cross the cut.',
        'For a beginning on the left, let `top` be the dearest thing from there to the cut. As long as the right half shows nothing dearer, this is the free one. So let a pointer run to the right while the prices are at most `top`, and enter the remainder at each end into a map. Then the wanted remainder, the one at the beginning plus `top`, is looked up in the map.',
        'When the beginning goes further left, `top` only grows. So the pointer never turns back, and the map only gets fuller. The choices whose dearest thing stands on the right are counted in the same way from the other side.',
      ],
      right: 'A choice across the cut has its dearest thing on the left, or a strictly dearer one on the right. The first walk takes all with a tie or the left ahead, the second walk only those with the right strictly ahead, so each is counted once. In the map are exactly the ends up to which `top` is the dearest. And a choice within one half is counted in the smaller question, down to single things, which are always free.',
      use: 'The better bound, and the pattern to remember: with a cut in the middle, the largest value depends on one side only. It works as well for the smallest value, or for both together.',
      views: { prices: { type: 'row', label: 'prices, places from 0, cut in the middle', bars: true }, rest: { type: 'row', label: 'remainder before place 0, 1, 2 … and at the end' } },
      *steps({ prices, note }) {
        const n = prices.length, rest = restsOf(prices, note)
        if (n === 1) { yield { at: ['rest', 'one', 'end'], say: 'One thing alone is free. That is the only choice, and it counts.', vars: { found: 1 }, prices: { cells: prices, tone: { good: [0] } }, rest: { cells: rest } }; return 1 }
        const mid = n >> 1, halves = { left: [0, mid - 1, 'kept'], right: [mid, n - 1, 'pair'] }, one = payable(prices.slice(0, mid), note), two = payable(prices.slice(mid), note)
        let found = one + two
        yield { at: 'rest', say: `Write down the remainders of the running sums after division by ${note}. Then cut the row in the middle.`, vars: {}, prices: { cells: prices, span: halves }, rest: { cells: rest } }
        yield { at: 'halves', say: `The halves are cut again in the same way, down to single things. The left one has ${choices(one)}, the right one ${two}.`, vars: { found }, prices: { cells: prices, span: halves, tone: { good: range(0, n) } }, rest: { cells: rest } }
        for (let i = mid - 1, j = mid, top = 0; i >= 0; i--) {
          const was = j
          top = Math.max(top, prices[i])
          while (j < n && prices[j] <= top) j++
          const need = (rest[i] + top) % note, seen = range(mid + 1, j + 1), fits = seen.filter((k) => rest[k] === need)
          found += fits.length
          yield {
            at: ['left', ...(j > was ? ['enterl'] : [])],
            say: `Begin at ${i}: ${top} is the dearest on the left. ${seen.length ? `It stays so up to place ${j - 1}. The end needs the remainder of ${rest[i]} + ${top}, that is ${need}. ${fits.length ? `It is there ${times(fits.length)}.` : 'None has it.'}` : `The ${prices[mid]} behind the cut is dearer, so this is for later.`}`,
            vars: { top, need, found }, prices: { cells: prices, span: halves, at: { i, ...(j > mid ? { j: j - 1 } : {}) }, tone: { now: range(i, mid).filter((k) => prices[k] === top).slice(0, 1), kept: range(mid, j) } }, rest: { cells: rest, tone: { now: [i], good: fits, pair: seen.filter((k) => !fits.includes(k)) } },
          }
        }
        for (let j = mid, i = mid, top = 0; j < n; j++) {
          const was = i
          top = Math.max(top, prices[j])
          while (i > 0 && prices[i - 1] < top) i--
          const need = (((rest[j + 1] - top) % note) + note) % note, seen = range(i, mid), fits = seen.filter((k) => rest[k] === need)
          found += fits.length
          yield {
            at: ['right', ...(i < was ? ['enterr'] : [])],
            say: `End at ${j}: ${top} is the dearest on the right. ${seen.length ? `Nothing from place ${i} on reaches it. The beginning needs the remainder of ${rest[j + 1]} − ${top}, that is ${need}. ${fits.length ? `It is there ${times(fits.length)}.` : 'None has it.'}` : `The ${prices[mid - 1]} in front of the cut is at least as dear, so that was counted before.`}`,
            vars: { top, need, found }, prices: { cells: prices, span: halves, at: { j, ...(i < mid ? { i } : {}) }, tone: { now: range(mid, j + 1).filter((k) => prices[k] === top).slice(0, 1), kept: range(i, mid) } }, rest: { cells: rest, tone: { now: [j + 1], good: fits, pair: seen.filter((k) => !fits.includes(k)) } },
          }
        }
        yield { at: 'end', say: `Both halves and everything across the cut: ${choices(found)}.`, vars: { found }, prices: { cells: prices }, rest: { cells: rest } }
        return found
      },
      code: {
        python: `
def pay_exactly(prices, note):
    rest = [0]
    for price in prices:
        rest.append((rest[-1] + price) % note)               #@ rest

    def count(a, b):
        if b - a == 1:
            return 1                                         #@ one
        mid = (a + b) // 2
        found = count(a, mid) + count(mid, b)                #@ halves
        seen, j, top = {}, mid, 0
        for i in range(mid - 1, a - 1, -1):
            top = max(top, prices[i])                        #@ left
            while j < b and prices[j] <= top:                #@ left
                j += 1                                       #@ enterl
                seen[rest[j]] = seen.get(rest[j], 0) + 1     #@ enterl
            found += seen.get((rest[i] + top) % note, 0)     #@ left
        seen, i, top = {}, mid, 0
        for j in range(mid, b):
            top = max(top, prices[j])                        #@ right
            while i > a and prices[i - 1] < top:             #@ right
                i -= 1                                       #@ enterr
                seen[rest[i]] = seen.get(rest[i], 0) + 1     #@ enterr
            found += seen.get((rest[j + 1] - top) % note, 0) #@ right
        return found

    return count(0, len(prices))                             #@ end
`,
        js: `
function payExactly(prices, note) {
  const rest = [0];
  for (let i = 0; i < prices.length; i++) rest.push((rest[i] + prices[i]) % note);  //@ rest

  function count(a, b) {
    if (b - a === 1) return 1;                               //@ one
    const mid = (a + b) >> 1;
    let found = count(a, mid) + count(mid, b);               //@ halves
    let seen = new Map();
    for (let i = mid - 1, j = mid, top = 0; i >= a; i--) {
      if (prices[i] > top) top = prices[i];                  //@ left
      while (j < b && prices[j] <= top) {                    //@ left
        j++;                                                 //@ enterl
        seen.set(rest[j], (seen.get(rest[j]) || 0) + 1);     //@ enterl
      }
      found += seen.get((rest[i] + top) % note) || 0;        //@ left
    }
    seen = new Map();
    for (let j = mid, i = mid, top = 0; j < b; j++) {
      if (prices[j] > top) top = prices[j];                  //@ right
      while (i > a && prices[i - 1] < top) {                 //@ right
        i--;                                                 //@ enterr
        seen.set(rest[i], (seen.get(rest[i]) || 0) + 1);     //@ enterr
      }
      found += seen.get(((rest[j + 1] - top) % note + note) % note) || 0;  //@ right
    }
    return found;
  }

  return count(0, prices.length);                            //@ end
}
`,
        java: `
import java.util.HashMap;

class Solution {
  static int[] prices, rest;
  static int note;

  static long payExactly(int[] prices, int note) {
    Solution.prices = prices;
    Solution.note = note;
    int n = prices.length;
    rest = new int[n + 1];
    for (int i = 0; i < n; i++) rest[i + 1] = (rest[i] + prices[i]) % note;  //@ rest
    return count(0, n);                                      //@ end
  }

  static long count(int a, int b) {
    if (b - a == 1) return 1;                                //@ one
    int mid = (a + b) / 2;
    long found = count(a, mid) + count(mid, b);              //@ halves
    HashMap<Integer, Integer> seen = new HashMap<>();
    for (int i = mid - 1, j = mid, top = 0; i >= a; i--) {
      top = Math.max(top, prices[i]);                        //@ left
      while (j < b && prices[j] <= top) {                    //@ left
        j++;                                                 //@ enterl
        seen.merge(rest[j], 1, Integer::sum);                //@ enterl
      }
      found += seen.getOrDefault((rest[i] + top) % note, 0); //@ left
    }
    seen = new HashMap<>();
    for (int j = mid, i = mid, top = 0; j < b; j++) {
      top = Math.max(top, prices[j]);                        //@ right
      while (i > a && prices[i - 1] < top) {                 //@ right
        i--;                                                 //@ enterr
        seen.merge(rest[i], 1, Integer::sum);                //@ enterr
      }
      found += seen.getOrDefault(((rest[j + 1] - top) % note + note) % note, 0);  //@ right
    }
    return found;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

static vector<int> cost, rest;
static int worth;

long long countIn(int a, int b) {
  if (b - a == 1) return 1;                                  //@ one
  int mid = (a + b) / 2;
  long long found = countIn(a, mid) + countIn(mid, b);       //@ halves
  unordered_map<int, int> seen;
  for (int i = mid - 1, j = mid, top = 0; i >= a; i--) {
    top = max(top, cost[i]);                                 //@ left
    while (j < b && cost[j] <= top) {                        //@ left
      j++;                                                   //@ enterl
      seen[rest[j]]++;                                       //@ enterl
    }
    auto it = seen.find((rest[i] + top) % worth);            //@ left
    if (it != seen.end()) found += it->second;               //@ left
  }
  seen.clear();
  for (int j = mid, i = mid, top = 0; j < b; j++) {
    top = max(top, cost[j]);                                 //@ right
    while (i > a && cost[i - 1] < top) {                     //@ right
      i--;                                                   //@ enterr
      seen[rest[i]]++;                                       //@ enterr
    }
    auto it = seen.find(((rest[j + 1] - top) % worth + worth) % worth);  //@ right
    if (it != seen.end()) found += it->second;               //@ right
  }
  return found;
}

long long payExactly(const vector<int>& prices, int note) {
  cost = prices;
  worth = note;
  rest.assign(1, 0);
  for (int price : prices) rest.push_back((rest.back() + price) % note);  //@ rest
  return countIn(0, prices.size());                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Pays for the largest as well',
      js: `
function payExactly(prices, note) {
  const seen = new Map([[0, 1]]);
  let rest = 0, found = 0;
  for (const price of prices) {
    rest = (rest + price) % note;
    found += seen.get(rest) || 0;
    seen.set(rest, (seen.get(rest) || 0) + 1);
  }
  return found;
}
`,
    },
    {
      name: 'Counts ties for the largest several times',
      js: `
function payExactly(prices, note) {
  const n = prices.length, size = n + 1, rest = [0];
  for (let i = 0; i < n; i++) rest.push((rest[i] + prices[i]) % note);
  const keys = Float64Array.from(rest, (r, i) => r * size + i).sort();
  const below = (key) => { let a = 0, b = size; while (a < b) { const mid = (a + b) >> 1; if (keys[mid] < key) a = mid + 1; else b = mid; } return a; };
  const places = (r, a, b) => below(r * size + b) - below(r * size + a);
  const start = [], stop = [];
  for (let i = 0, stack = []; i < n; i++) {
    while (stack.length && prices[stack[stack.length - 1]] <= prices[i]) stack.pop();
    start[i] = stack.length ? stack[stack.length - 1] + 1 : 0;
    stack.push(i);
  }
  for (let i = n - 1, stack = []; i >= 0; i--) {
    while (stack.length && prices[stack[stack.length - 1]] <= prices[i]) stack.pop();
    stop[i] = stack.length ? stack[stack.length - 1] : n;
    stack.push(i);
  }
  let found = 0;
  for (let m = 0; m < n; m++) {
    if (m + 1 - start[m] < stop[m] - m) for (let i = start[m]; i <= m; i++) found += places((rest[i] + prices[m]) % note, m + 1, stop[m] + 1);
    else for (let i = m + 1; i <= stop[m]; i++) found += places(((rest[i] - prices[m]) % note + note) % note, start[m], m + 1);
  }
  return found;
}
`,
    },
    {
      name: 'Takes away all of the largest ones',
      js: `
function payExactly(prices, note) {
  let found = 0;
  for (let first = 0; first < prices.length; first++) {
    let total = 0, top = 0, equal = 0;
    for (let last = first; last < prices.length; last++) {
      total += prices[last];
      if (prices[last] > top) { top = prices[last]; equal = 1; } else if (prices[last] === top) equal++;
      if ((total - top * equal) % note === 0) found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Forgets a dearer one on the right',
      js: `
function payExactly(prices, note) {
  const rest = [0];
  for (let i = 0; i < prices.length; i++) rest.push((rest[i] + prices[i]) % note);
  const count = (a, b) => {
    if (b - a === 1) return 1;
    const mid = (a + b) >> 1;
    let found = count(a, mid) + count(mid, b);
    const seen = new Map();
    for (let i = mid - 1, j = mid, top = 0; i >= a; i--) {
      top = Math.max(top, prices[i]);
      for (; j < b && prices[j] <= top; j++) seen.set(rest[j + 1], (seen.get(rest[j + 1]) || 0) + 1);
      found += seen.get((rest[i] + top) % note) || 0;
    }
    return found;
  };
  return count(0, prices.length);
}
`,
    },
    {
      name: 'Lets a remainder fall below 0',
      js: `
function payExactly(prices, note) {
  const rest = [0];
  for (let i = 0; i < prices.length; i++) rest.push((rest[i] + prices[i]) % note);
  const count = (a, b) => {
    if (b - a === 1) return 1;
    const mid = (a + b) >> 1;
    let found = count(a, mid) + count(mid, b), seen = new Map();
    for (let i = mid - 1, j = mid, top = 0; i >= a; i--) {
      top = Math.max(top, prices[i]);
      for (; j < b && prices[j] <= top; j++) seen.set(rest[j + 1], (seen.get(rest[j + 1]) || 0) + 1);
      found += seen.get((rest[i] + top) % note) || 0;
    }
    seen = new Map();
    for (let j = mid, i = mid, top = 0; j < b; j++) {
      top = Math.max(top, prices[j]);
      for (; i > a && prices[i - 1] < top; i--) seen.set(rest[i - 1], (seen.get(rest[i - 1]) || 0) + 1);
      found += seen.get((rest[j + 1] - top) % note) || 0;
    }
    return found;
  };
  return count(0, prices.length);
}
`,
    },
    {
      name: 'Takes the largest of the whole row',
      js: `
function payExactly(prices, note) {
  const top = prices.reduce((a, b) => (a > b ? a : b)) % note;
  const seen = new Map();
  let rest = 0, found = 0;
  for (const price of prices) {
    seen.set(rest, (seen.get(rest) || 0) + 1);
    rest = (rest + price) % note;
    found += seen.get((rest - top + note) % note) || 0;
  }
  return found;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function payExactly(prices, note) {
  const sums = new Int32Array(prices.length + 1);
  for (let i = 0; i < prices.length; i++) sums[i + 1] = sums[i] + prices[i];
  const rem = (x) => ((x % note) + note) % note;
  const count = (a, b) => {
    if (b - a === 1) return 1;
    const mid = (a + b) >> 1;
    let found = (count(a, mid) + count(mid, b)) | 0, seen = new Map();
    for (let i = mid - 1, j = mid, top = 0; i >= a; i--) {
      top = Math.max(top, prices[i]);
      for (; j < b && prices[j] <= top; j++) seen.set(rem(sums[j + 1]), (seen.get(rem(sums[j + 1])) || 0) + 1);
      found = (found + (seen.get(rem(sums[i] + top)) || 0)) | 0;
    }
    seen = new Map();
    for (let j = mid, i = mid, top = 0; j < b; j++) {
      top = Math.max(top, prices[j]);
      for (; i > a && prices[i - 1] < top; i--) seen.set(rem(sums[i - 1]), (seen.get(rem(sums[i - 1])) || 0) + 1);
      found = (found + (seen.get(rem(sums[j + 1] - top)) || 0)) | 0;
    }
    return found;
  };
  return count(0, prices.length);
}
`,
    },
  ],
  mistakes: [
    { title: 'Ties for the dearest', text: 'If each of two equally dear things claims the choice, it is counted twice. Decide on one of them, for example the first. Then one border of the part stops at an equal price and the other one only at a higher price.', wrong: 'Counts ties for the largest several times', shows: { prices: [4, 4, 4], note: 8 } },
    { title: 'Giving all the dearest away', text: 'Only one thing is free. When two cost the same, the other one has to be paid.', wrong: 'Takes away all of the largest ones', shows: { prices: [6, 6, 6], note: 12 } },
    { title: 'A remainder below 0', text: 'In JavaScript, Java and C++ the remainder of a negative number is negative. After taking the free price away add `note` once more before you look it up, or the partner is not found.', wrong: 'Lets a remainder fall below 0', shows: { prices: [1, 2, 1, 6], note: 3 } },
    { title: 'Forgetting that 0 can be paid', text: 'A single thing costs nothing, and 0 is a multiple of every number. These n choices always count.' },
    { title: 'Walking the wrong side', text: 'Finding the parts is not enough. When the prices rise all the time, the last thing of each part has thousands of beginnings and one end. Who walks the beginnings then has the quadratic time back.' },
  ],
  questions: [
    { q: 'Why is walking the shorter side so cheap?', a: 'Look at one place. Each time it is walked, it lies in the shorter side, so the part around it is at least twice as long as this side. The next part in which it is walked again has to contain this whole part. So the length doubles each time, and that can happen only log n times.' },
    { q: 'What if the cheapest thing were free?', a: 'Turn the comparisons round. The parts are then bounded by lower prices, and nothing else changes. With a cut in the middle it is the same.' },
    { q: 'Can the lookup be done without binary search?', a: 'Yes. Collect all lookups first and sort them by the place up to which they count. Then one walk over the remainders with a map answers them all. That takes one factor of log n away, but needs room for more than a million lookups.' },
    { q: 'Why does a plain map over the running sums not do it?', a: 'For a map you have to know at the end of the choice what to look for. Here that depends on the free thing, and it can be another one for each beginning. Only when the free thing is fixed does the lookup become one single number.' },
  ],
  related: ['count-stretches-divisible-by-k', 'sum-of-all-stretch-minimums', 'count-stretches-with-given-sum', 'count-stretches-whose-sum-lies-between-two-bounds'],
}
