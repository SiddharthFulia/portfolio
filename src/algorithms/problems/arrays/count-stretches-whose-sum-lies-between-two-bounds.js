const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const totals = (changes) => changes.reduce((list, x) => [...list, list.at(-1) + x], [0])
const t = (x) => `${x}`.replace('-', '−')
const all = (list) => list.map(t).join(', ')
const periods = (n) => (n === 1 ? '1 period' : `${n} periods`)

export default {
  rank: 1006,
  title: 'Stretches with a sum between two bounds',
  also: ['count of range sum', 'count subarrays with sum in a range', 'number of subarrays with bounded sum'],
  level: 'hard',
  sections: ['sorting', 'range-queries'],
  parts: { arrays: 'prefix-sums', sorting: 'inversions', 'range-queries': 'count-and-rank' },
  tags: ['prefix sums', 'divide and conquer', 'fenwick tree', 'sorting'],
  topics: ['arrays', 'divide-conquer', 'fenwick-trees'],
  about: 'An account goes up and down every day. Count the periods over which it changed by an amount between two bounds.',

  task: [
    'A company notes every evening by how many cents its account went up that day, as a negative number when it went down. You get these numbers as the list `changes`.',
    'Take any period of one or more days in a row. Over such a period the account changed by the sum of its days. Return for how many periods this sum is at least `low` and at most `high`.',
    'Both bounds belong to it, and they may be negative too. `low` is never larger than `high`. Two periods are different when they begin or end on another day.',
  ],
  call: {
    name: 'countPeriods',
    takes: {
      changes: { type: 'int[]', label: 'Change of each day', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 7 },
      low: { type: 'long', label: 'Least sum', min: -200000000000000, max: 200000000000000 },
      high: { type: 'long', label: 'Largest sum', min: -200000000000000, max: 200000000000000 },
    },
    gives: 'long',
    valid: ({ low, high }) => (low <= high ? undefined : 'The least sum must not be larger than the largest one.'),
  },
  examples: [
    { in: { changes: [3, -4, 5, 1, -2], low: 2, high: 4 }, out: 5, why: 'The 3 alone fits. So do 3 − 4 + 5 = 4, −4 + 5 + 1 = 2, 5 + 1 − 2 = 4, and all five days together, which bring 3.' },
    { in: { changes: [-3, -1, -2], low: -4, high: -3 }, out: 3, why: 'The first day alone brings −3, the first two together −4, and the last two −3.' },
    { in: { changes: [6, 0], low: 6, high: 6 }, out: 2, why: 'With equal bounds only one sum is right. The first day has it, and both days together have it too.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'There can be 20 billion periods. Too many to look at each one, and the count itself does not fit into 32 bits.' },
    { is: 'Each change from -1,000,000,000 to 1,000,000,000 cents', so: 'Three large days in a row already leave 32 bits behind.' },
    { is: '`low` and `high` from -200,000,000,000,000 to 200,000,000,000,000', so: 'No sum can lie further out: that is 200,000 days at the limit.' },
  ],
  hints: [
    'Write down how high the account stands after each day, beginning with 0. What is the sum of a period, said with two of these totals?',
    'For a given end you need the number of earlier totals within a band. Looking through all of them takes too long. What would help if they stood in order?',
    'Cut the list of totals in the middle. For a pair with one total on each side it does not matter how the totals inside a half are arranged, so you may sort each half.',
  ],
  asks: {
    views: { changes: { type: 'row', label: 'changes, day by day' } },
    *steps({ changes, low, high }) {
      const draw = (say, span, tone = {}) => ({ say, changes: { cells: changes, span: span ? { period: span } : {}, tone } })
      yield draw(`Five days, and by how much the account changed on each. Wanted are periods with a sum from ${low} to ${high}.`)
      yield draw('The first three days bring 3 − 4 + 5 = 4. The upper bound belongs to it, so this period counts.', [0, 2], { good: [0, 1, 2] })
      yield draw('One day alone is a period too. The 3 counts.', [0, 0], { good: [0] })
      yield draw('The third and the fourth day bring 6. That is too much.', [2, 3], { bad: [2, 3] })
      yield draw('But one day more brings 4 again. A longer period can have a smaller sum.', [2, 4], { good: [2, 3, 4] })
      yield draw('In all there are 5 such periods. Asked for is only their number.')
    },
  },
  hidden: [
    { name: 'One day, on both bounds', in: { changes: [5], low: 5, high: 5 }, breaks: 'Leaving out the total 0 before the first day. Without it no period can begin there.', catches: ['Forgets the total before the first day', 'Leaves out the upper bound'] },
    { name: 'Nothing ever moves', in: { changes: [0, 0, 0], low: 0, high: 0 }, breaks: 'Counting a total together with itself. That is a period without a day, and it has the sum 0.', catches: ['Counts periods without a day'] },
    { name: 'The right amount, the wrong way', in: { changes: [-5, 5, -5], low: 5, high: 5 }, breaks: 'Sorting all totals at once and counting pairs. Then a fall of 5 looks like a rise of 5.', catches: ['Sorts all totals and forgets their order'] },
    { name: 'It only goes down', in: { changes: [-1, -3, -2, -4], low: -6, high: -5 }, breaks: 'A window that lets days go on the left until the sum fits. With negative days that makes the sum larger.', catches: ['Slides a window'] },
    { name: 'Bounds on both sides of zero', in: { changes: [2, -2, 1, -1], low: -1, high: 1 }, breaks: 'The window again, and counting periods without a day: a sum of 0 is allowed here.', catches: ['Counts periods without a day', 'Slides a window'] },
    { name: 'Three large days', in: { changes: [1000000000, 1000000000, 1000000000], low: 3000000000, high: 3000000000 }, breaks: 'Keeping the totals in signed numbers of 32 bits. 3 billion do not fit and come out negative.', catches: ['Keeps the totals in 32 bits'] },
    { name: 'Largest size, up by the most each day', size: 200000, make: (r, n) => ({ changes: Array(n).fill(1000000000), low: n * 1000000000, high: n * 1000000000 }), want: () => 1, breaks: 'Looking at all 20 billion periods. Only the whole time together reaches this sum.', catches: ['every-period', 'Forgets the total before the first day', 'Keeps the totals in 32 bits'] },
    { name: 'Largest size, down by the most each day', size: 200000, make: (r, n) => ({ changes: Array(n).fill(-1000000000), low: -n * 1000000000, high: -n * 1000000000 }), want: () => 1, breaks: 'The same downwards: the totals come in backwards, so halves that are not merged into order give a wrong count.', catches: ['every-period', 'Never merges the halves', 'Slides a window'] },
    { name: 'Largest size, nothing moves', size: 200000, make: (r, n) => ({ changes: Array(n).fill(0), low: -1, high: 1 }), want: ({ changes: { length: n } }) => (n * (n + 1)) / 2, breaks: 'A counter with 32 bits. Each of the 20 billion periods counts, and all totals are equal.', catches: ['every-period', 'Counts periods without a day'] },
    { name: 'Largest size, up one day, down the next', size: 200000, make: (r, n) => ({ changes: range(0, n).map((i) => (i % 2 ? -7 : 7)), low: 0, high: 6 }), want: ({ changes: { length: n } }) => (n / 2) * (n / 2), breaks: 'Code that treats equal totals as one. There are only two different ones, 0 and 7, each about 100,000 times.', catches: ['every-period', 'Sorts all totals and forgets their order'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ changes: r.ints(n, -1000000000, 1000000000), low: -20000000000, high: 50000000000 }), breaks: 'Everything that only goes wrong in a long and restless list, and looking at every period.', catches: ['every-period', 'Slides a window', 'Keeps the totals in 32 bits', 'Never merges the halves'] },
  ],
  random(r, n = r.int(1, 7)) {
    const far = n > 7 ? 1000000000 : 5, a = r.int(-far * 2, far * 2), b = r.int(-far * 2, far * 2)
    return { changes: r.ints(n, -far, far), low: Math.min(a, b), high: Math.max(a, b) }
  },
  worst: (n) => ({ changes: range(0, n).map((i) => (i * 7) % 11 - 5), low: -3, high: 3 }),

  approaches: [
    {
      id: 'every-period',
      name: 'Add up every period',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n days can be the first one, and then the sum grows day by day to the end. That makes n · (n + 1) / 2 sums, 20 billion for 200,000 days.',
      idea: [
        'Take each day as the beginning of a period. Let the end run on from there, add the new day to the sum, and look each time whether the sum lies within the bounds.',
        'Do not stop when the sum has become too large. A day with a minus can bring it back.',
      ],
      right: 'A period is fixed by its first and its last day. The two loops go through every such pair once, and the sum carried along is the sum of exactly the days between them. So each period is judged by its true sum, and none is counted twice.',
      use: 'For lists of a few thousand days, or to test whether another way counts right.',
      views: { changes: { type: 'row', label: 'changes, days counted from 0' }, sum: { type: 'row', label: 'sum from the first day to this one', index: false } },
      *steps({ changes, low, high }) {
        const n = changes.length
        let found = 0
        yield { at: 'begin', say: `Count the sums from ${t(low)} to ${t(high)}. Begin with the periods that start on day 0.`, vars: { found }, changes: { cells: changes }, sum: { cells: changes.map(() => null) } }
        for (let first = 0; first < n; first++) {
          const sums = totals(changes.slice(first)).slice(1), good = range(0, sums.length).filter((k) => sums[k] >= low && sums[k] <= high)
          found += good.length
          yield {
            at: ['add', ...(good.length ? ['count'] : [])],
            say: `From day ${first} on the sums are ${all(sums)}. ${good.length ? `${good.length} of them ${good.length === 1 ? 'lies' : 'lie'} within the bounds.` : sums.length === 1 ? 'It lies outside.' : 'None lies within the bounds.'}`.replace('the sums are', sums.length === 1 ? 'the only sum is' : 'the sums are'),
            vars: { found, first }, changes: { cells: changes, at: { first }, tone: { gone: range(0, first) } }, sum: { cells: [...changes.slice(0, first).map(() => null), ...sums], tone: { good: good.map((k) => k + first) } },
          }
        }
        yield { at: 'end', say: `Every day was the first one once. ${periods(found)} in all.`, vars: { found } }
        return found
      },
      code: {
        python: `
def count_periods(changes, low, high):
    found = 0                                   #@ begin
    for first in range(len(changes)):
        total = 0
        for last in range(first, len(changes)):
            total += changes[last]              #@ add
            if low <= total <= high:
                found += 1                      #@ count
    return found                                #@ end
`,
        js: `
function countPeriods(changes, low, high) {
  let found = 0;                                            //@ begin
  for (let first = 0; first < changes.length; first++) {
    let total = 0;
    for (let last = first; last < changes.length; last++) {
      total += changes[last];                               //@ add
      if (total >= low && total <= high) found++;           //@ count
    }
  }
  return found;                                             //@ end
}
`,
        java: `
class Solution {
  static long countPeriods(int[] changes, long low, long high) {
    long found = 0;                                         //@ begin
    for (int first = 0; first < changes.length; first++) {
      long total = 0;
      for (int last = first; last < changes.length; last++) {
        total += changes[last];                             //@ add
        if (total >= low && total <= high) found++;         //@ count
      }
    }
    return found;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countPeriods(const vector<int>& changes, long long low, long long high) {
  long long found = 0;                                      //@ begin
  int n = changes.size();
  for (int first = 0; first < n; first++) {
    long long total = 0;
    for (int last = first; last < n; last++) {
      total += changes[last];                               //@ add
      if (total >= low && total <= high) found++;           //@ count
    }
  }
  return found;                                             //@ end
}
`,
      },
    },
    {
      id: 'tree-of-totals',
      name: 'Keep the earlier totals in a counting tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the n + 1 totals once, then two questions and one entry for each of them. Each takes about 18 steps at the largest size, so some 10 million steps in all.',
      idea: [
        'Write down the total after each day, with a 0 in front. The sum of a period is the total at its end minus the total before its first day.',
        'So go through the totals in order of time. A period that ends at the total `s` has a sum from `low` to `high` exactly when it began at a total from `s − high` to `s − low`. The question is only how many earlier totals lie in this band.',
        'A Fenwick tree answers that. Its places are all totals in sorted order, and it counts how often each one has come up so far. Two questions, below the upper end of the band and below its lower end, give the number in between.',
      ],
      right: 'Every period has one end, and it is counted at this end. At that moment the tree holds exactly the totals of earlier times, because a total goes in only after its own question. So no period without a day is counted and none that runs backwards, and the band picks those whose sum fits.',
      use: 'When the days come in one after the other and the count is needed after each of them. The possible totals have to be known beforehand, or you take a tree that grows.',
      views: { changes: { type: 'row', label: 'changes, days counted from 0' }, tree: { type: 'grid', look: 'table', label: 'how often each total has come up so far' } },
      *steps({ changes, low, high }) {
        const sums = totals(changes), order = [...new Set(sums)].sort((a, b) => a - b), seen = order.map(() => 0)
        const draw = (tone) => ({ rows: [order, seen], left: ['total', 'seen'], tone })
        let found = 0
        yield { at: 'totals', say: `The totals over time are ${all(sums)}. Put them in order and begin to count at 0.`, vars: { found }, changes: { cells: changes }, tree: draw({}) }
        for (const [day, s] of sums.entries()) {
          const band = range(0, order.length).filter((k) => order[k] >= s - high && order[k] <= s - low), more = band.reduce((sum, k) => sum + seen[k], 0)
          found += more
          const cells = [...band.map((k) => [0, k]), ...band.map((k) => [1, k])], place = order.indexOf(s)
          if (day) yield { at: 'ask', say: `After day ${day - 1} the total is ${t(s)}. A period that ends here began at a total from ${t(s - high)} to ${t(s - low)}. ${more ? `So far there ${more === 1 ? 'is 1' : `are ${more}`}.` : 'There was none yet.'}`, vars: { found, s }, changes: { cells: changes, at: { day: day - 1 }, tone: { now: [day - 1], gone: range(0, day - 1) } }, tree: draw({ [more ? 'good' : 'pair']: cells }) }
          seen[place]++
          yield { at: 'add', say: day ? `Now ${t(s)} itself goes into the tree, for the periods that begin after it.` : 'Before the first day the total is 0. It goes in first, for the periods that begin at once.', vars: { found, s }, tree: draw({ now: [[1, place]] }) }
        }
        yield { at: 'end', say: `All totals had their turn. Together that is ${periods(found)}.`, vars: { found }, changes: { cells: changes }, tree: draw({}) }
        return found
      },
      code: {
        python: `
from bisect import bisect_left

def count_periods(changes, low, high):
    sums = [0]
    for change in changes:
        sums.append(sums[-1] + change)                   #@ totals
    order = sorted(set(sums))                            #@ totals
    seen = [0] * (len(order) + 1)                        #@ totals

    def below(value):
        place, count = bisect_left(order, value), 0
        while place > 0:
            count += seen[place]
            place -= place & -place
        return count

    found = 0
    for s in sums:
        found += below(s - low + 1) - below(s - high)    #@ ask
        place = bisect_left(order, s) + 1                #@ add
        while place < len(seen):                         #@ add
            seen[place] += 1                             #@ add
            place += place & -place                      #@ add
    return found                                         #@ end
`,
        js: `
function countPeriods(changes, low, high) {
  const sums = [0];
  for (let i = 0; i < changes.length; i++) sums.push(sums[i] + changes[i]);  //@ totals
  const order = [...new Set(sums)].sort((a, b) => a - b);                    //@ totals
  const seen = new Array(order.length + 1).fill(0);                          //@ totals

  function firstAtLeast(value) {
    let a = 0, b = order.length;
    while (a < b) {
      const mid = (a + b) >> 1;
      if (order[mid] < value) a = mid + 1;
      else b = mid;
    }
    return a;
  }
  function below(value) {
    let count = 0;
    for (let place = firstAtLeast(value); place > 0; place -= place & -place) {
      count += seen[place];
    }
    return count;
  }

  let found = 0;
  for (const s of sums) {
    found += below(s - low + 1) - below(s - high);                           //@ ask
    for (let place = firstAtLeast(s) + 1; place < seen.length; place += place & -place) {
      seen[place]++;                                                         //@ add
    }
  }
  return found;                                                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] order;
  static int[] seen;

  static long countPeriods(int[] changes, long low, long high) {
    long[] sums = new long[changes.length + 1];
    for (int i = 0; i < changes.length; i++) sums[i + 1] = sums[i] + changes[i];  //@ totals
    order = Arrays.stream(sums).sorted().distinct().toArray();                    //@ totals
    seen = new int[order.length + 1];                                             //@ totals
    long found = 0;
    for (long s : sums) {
      found += below(s - low + 1) - below(s - high);                              //@ ask
      for (int place = firstAtLeast(s) + 1; place < seen.length; place += place & -place) {
        seen[place]++;                                                            //@ add
      }
    }
    return found;                                                                 //@ end
  }

  static int firstAtLeast(long value) {
    int a = 0, b = order.length;
    while (a < b) {
      int mid = (a + b) / 2;
      if (order[mid] < value) a = mid + 1;
      else b = mid;
    }
    return a;
  }

  static long below(long value) {
    long count = 0;
    for (int place = firstAtLeast(value); place > 0; place -= place & -place) {
      count += seen[place];
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countPeriods(const vector<int>& changes, long long low, long long high) {
  vector<long long> sums(1, 0);
  for (int change : changes) sums.push_back(sums.back() + change);           //@ totals
  vector<long long> order = sums;                                            //@ totals
  sort(order.begin(), order.end());                                          //@ totals
  order.erase(unique(order.begin(), order.end()), order.end());              //@ totals
  const int size = order.size() + 1;                                         //@ totals
  vector<int> seen(size);                                                    //@ totals
  auto firstAtLeast = [&](long long value) {
    return int(lower_bound(order.begin(), order.end(), value) - order.begin());
  };
  auto below = [&](long long value) {
    long long count = 0;
    for (int place = firstAtLeast(value); place > 0; place -= place & -place) {
      count += seen[place];
    }
    return count;
  };
  long long found = 0;
  for (long long s : sums) {
    found += below(s - low + 1) - below(s - high);                           //@ ask
    for (int place = firstAtLeast(s) + 1; place < size; place += place & -place) {
      seen[place]++;                                                         //@ add
    }
  }
  return found;                                                              //@ end
}
`,
      },
    },
    {
      id: 'merge-and-count',
      name: 'Count while two sorted halves are merged',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The list of totals is halved about 18 times at the largest size. On each level `a` and `b` walk once through all the right halves, and merging touches every total once.',
      idea: [
        'Again the sum of a period is a later total minus an earlier one. Cut the list of totals in the middle. Pairs inside the left half and pairs inside the right half are smaller questions of the same kind.',
        'What is new are the pairs with the earlier total on the left and the later one on the right. For them it only counts which half a total is in, not where it stands in there. So both halves may be sorted.',
        'Then go through the left half from small to large. The totals on the right that fit are a block from `a` to just before `b`, and because the beginnings grow, both ends of the block only move to the right.',
      ],
      right: 'Every pair of totals is counted exactly once, at the cut that separates its two members. Until then each half holds the same totals as in the beginning, only in another order, and every total on the left still comes from an earlier day than every one on the right. Sorting a half is done after its own pairs are counted, so no order is lost that somebody needs later.',
      use: 'The best choice when all days are known. The same walk counts pairs in the wrong order, or pairs in which one value is more than twice the other.',
      views: { sums: { type: 'row', label: 'sums: totals over time, halves get sorted' }, left: { type: 'row', label: 'left half: where periods begin', index: false }, right: { type: 'row', label: 'right half: where they end', index: false } },
      *steps({ changes, low, high }) {
        const sums = totals(changes)
        yield { at: 'totals', say: `The totals over time are ${all(sums)}. Count pairs in which the later one is ${low === high ? t(low) : `${t(low)} to ${t(high)}`} larger than the earlier one.`, sums: { cells: sums }, left: { cells: [] }, right: { cells: [] } }
        yield { at: [], say: 'Cut the list in the middle and each half again, down to single totals. Then count upwards, the smallest halves first.', sums: { cells: sums, span: { left: [0, (sums.length >> 1) - 1, 'kept'], right: [sums.length >> 1, sums.length - 1, 'pair'] } }, left: { cells: [] }, right: { cells: [] } }
        function* count(from, to) {
          if (to - from < 2) return 0
          const mid = (from + to) >> 1
          const inside = (yield* count(from, mid)) + (yield* count(mid, to))
          let found = inside
          const one = sums.slice(from, mid), two = sums.slice(mid, to), span = { left: [from, mid - 1, 'kept'], right: [mid, to - 1, 'pair'] }
          let a = 0, b = 0
          for (const [i, start] of one.entries()) {
            const was = [a, b]
            while (a < two.length && two[a] - start < low) a++
            while (b < two.length && two[b] - start <= high) b++
            found += b - a
            const fit = two.slice(a, b)
            yield { at: ['pair', ...(a > was[0] ? ['walka'] : []), ...(b > was[1] ? ['walkb'] : [])], say: `Begin at ${t(start)}: the end has to lie ${low === high ? `at ${t(start + low)}` : `from ${t(start + low)} to ${t(start + high)}`}. ${fit.length ? `On the right ${all(fit)} ${fit.length === 1 ? 'does' : 'do'}, so ${fit.length} more.` : 'Nothing on the right does.'}${i ? ' a and b only went forward.' : inside ? ` The halves themselves brought ${inside}.` : ''}`, vars: { found }, sums: { cells: sums, span }, left: { cells: one, at: { i }, tone: { now: [i], gone: range(0, i) } }, right: { cells: two, at: { a, b }, tone: { good: range(a, b) } } }
          }
          const merged = sums.slice(from, to).sort((x, y) => x - y)
          merged.forEach((x, k) => { sums[from + k] = x })
          if (to - from < sums.length) yield { at: 'merge', say: `These two halves are counted, with ${found ? periods(found) : 'no period'} in them. Merge them into one sorted part: ${all(merged)}.`, vars: { found }, sums: { cells: sums, tone: { good: range(from, to) } }, left: { cells: one }, right: { cells: two } }
          return found
        }
        const found = yield* count(0, sums.length)
        yield { at: ['merge', 'end'], say: `The last cut is counted as well. ${periods(found)} in all.`, vars: { found }, sums: { cells: sums }, left: { cells: [] }, right: { cells: [] } }
        return found
      },
      code: {
        python: `
def count_periods(changes, low, high):
    sums = [0]
    for change in changes:
        sums.append(sums[-1] + change)                       #@ totals

    def count(left, right):
        if right - left < 2:
            return 0
        mid = (left + right) // 2
        found = count(left, mid) + count(mid, right)
        a = b = mid
        for i in range(left, mid):
            while a < right and sums[a] - sums[i] < low:     #@ pair
                a += 1                                       #@ walka
            while b < right and sums[b] - sums[i] <= high:   #@ pair
                b += 1                                       #@ walkb
            found += b - a                                   #@ pair
        sums[left:right] = sorted(sums[left:right])          #@ merge
        return found

    return count(0, len(sums))                               #@ end
`,
        js: `
function countPeriods(changes, low, high) {
  const n = changes.length;
  const sums = new Float64Array(n + 1), merged = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];  //@ totals

  function count(left, right) {
    if (right - left < 2) return 0;
    const mid = (left + right) >> 1;
    let found = count(left, mid) + count(mid, right);
    let a = mid, b = mid;
    for (let i = left; i < mid; i++) {
      while (a < right && sums[a] - sums[i] < low) a++;            //@ pair walka
      while (b < right && sums[b] - sums[i] <= high) b++;          //@ pair walkb
      found += b - a;                                              //@ pair
    }
    for (let k = left, i = left, j = mid; k < right; k++) {        //@ merge
      const fromLeft = j === right || (i < mid && sums[i] <= sums[j]);
      merged[k] = fromLeft ? sums[i++] : sums[j++];                //@ merge
    }
    sums.set(merged.subarray(left, right), left);                  //@ merge
    return found;
  }

  return count(0, n + 1);                                          //@ end
}
`,
        java: `
class Solution {
  static long[] sums, merged;

  static long countPeriods(int[] changes, long low, long high) {
    int n = changes.length;
    sums = new long[n + 1];
    merged = new long[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];  //@ totals
    return count(0, n + 1, low, high);                               //@ end
  }

  static long count(int left, int right, long low, long high) {
    if (right - left < 2) return 0;
    int mid = (left + right) / 2;
    long found = count(left, mid, low, high) + count(mid, right, low, high);
    int a = mid, b = mid;
    for (int i = left; i < mid; i++) {
      while (a < right && sums[a] - sums[i] < low) a++;              //@ pair walka
      while (b < right && sums[b] - sums[i] <= high) b++;            //@ pair walkb
      found += b - a;                                                //@ pair
    }
    for (int k = left, i = left, j = mid; k < right; k++) {          //@ merge
      boolean fromLeft = j == right || (i < mid && sums[i] <= sums[j]);
      merged[k] = fromLeft ? sums[i++] : sums[j++];                  //@ merge
    }
    System.arraycopy(merged, left, sums, left, right - left);        //@ merge
    return found;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countIn(vector<long long>& sums, int left, int right, long long low,
                  long long high) {
  if (right - left < 2) return 0;
  int mid = (left + right) / 2;
  long long found = countIn(sums, left, mid, low, high);
  found += countIn(sums, mid, right, low, high);
  int a = mid, b = mid;
  for (int i = left; i < mid; i++) {
    while (a < right && sums[a] - sums[i] < low) a++;                //@ pair walka
    while (b < right && sums[b] - sums[i] <= high) b++;              //@ pair walkb
    found += b - a;                                                  //@ pair
  }
  auto start = sums.begin();
  inplace_merge(start + left, start + mid, start + right);           //@ merge
  return found;
}

long long countPeriods(const vector<int>& changes, long long low, long long high) {
  vector<long long> sums(1, 0);
  for (int change : changes) sums.push_back(sums.back() + change);   //@ totals
  return countIn(sums, 0, sums.size(), low, high);                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Slides a window',
      js: `
function countPeriods(changes, low, high) {
  const atMost = (limit) => {
    let left = 0, sum = 0, count = 0;
    for (let right = 0; right < changes.length; right++) {
      sum += changes[right];
      while (sum > limit && left <= right) sum -= changes[left++];
      count += right - left + 1;
    }
    return count;
  };
  return atMost(high) - atMost(low - 1);
}
`,
    },
    {
      name: 'Sorts all totals and forgets their order',
      js: `
function countPeriods(changes, low, high) {
  const sums = [0];
  for (const change of changes) sums.push(sums[sums.length - 1] + change);
  sums.sort((a, b) => a - b);
  let a = 0, b = 0, found = 0;
  for (let i = 0; i < sums.length; i++) {
    while (a < sums.length && sums[a] - sums[i] < low) a++;
    while (b < sums.length && sums[b] - sums[i] <= high) b++;
    found += b - a - (low <= 0 && high >= 0 ? 1 : 0);
  }
  return found;
}
`,
    },
    {
      name: 'Forgets the total before the first day',
      js: `
function countPeriods(changes, low, high) {
  const sums = [];
  let total = 0;
  for (const change of changes) sums.push((total += change));
  const count = (left, right) => {
    if (right - left < 2) return 0;
    const mid = (left + right) >> 1;
    let found = count(left, mid) + count(mid, right), a = mid, b = mid;
    for (let i = left; i < mid; i++) {
      while (a < right && sums[a] - sums[i] < low) a++;
      while (b < right && sums[b] - sums[i] <= high) b++;
      found += b - a;
    }
    sums.splice(left, right - left, ...sums.slice(left, right).sort((x, y) => x - y));
    return found;
  };
  return count(0, sums.length);
}
`,
    },
    {
      name: 'Leaves out the upper bound',
      js: `
function countPeriods(changes, low, high) {
  const sums = [0];
  for (const change of changes) sums.push(sums[sums.length - 1] + change);
  const count = (left, right) => {
    if (right - left < 2) return 0;
    const mid = (left + right) >> 1;
    let found = count(left, mid) + count(mid, right), a = mid, b = mid;
    for (let i = left; i < mid; i++) {
      while (a < right && sums[a] - sums[i] < low) a++;
      while (b < right && sums[b] - sums[i] < high) b++;
      found += b - a;
    }
    sums.splice(left, right - left, ...sums.slice(left, right).sort((x, y) => x - y));
    return found;
  };
  return count(0, sums.length);
}
`,
    },
    {
      name: 'Counts periods without a day',
      js: `
function countPeriods(changes, low, high) {
  const sums = [0];
  for (const change of changes) sums.push(sums[sums.length - 1] + change);
  const order = [...new Set(sums)].sort((a, b) => a - b);
  const place = new Map(order.map((s, i) => [s, i + 1])), seen = new Array(order.length + 1).fill(0);
  const below = (value) => {
    let a = 0, b = order.length, count = 0;
    while (a < b) { const mid = (a + b) >> 1; if (order[mid] < value) a = mid + 1; else b = mid; }
    for (; a > 0; a -= a & -a) count += seen[a];
    return count;
  };
  let found = 0;
  for (const s of sums) {
    for (let i = place.get(s); i < seen.length; i += i & -i) seen[i]++;
    found += below(s - low + 1) - below(s - high);
  }
  return found;
}
`,
    },
    {
      name: 'Keeps the totals in 32 bits',
      js: `
function countPeriods(changes, low, high) {
  const n = changes.length, sums = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) sums[i + 1] = sums[i] + changes[i];
  const count = (left, right) => {
    if (right - left < 2) return 0;
    const mid = (left + right) >> 1;
    let found = count(left, mid) + count(mid, right), a = mid, b = mid;
    for (let i = left; i < mid; i++) {
      while (a < right && sums[a] - sums[i] < low) a++;
      while (b < right && sums[b] - sums[i] <= high) b++;
      found += b - a;
    }
    sums.subarray(left, right).sort();
    return found;
  };
  return count(0, n + 1);
}
`,
    },
    {
      name: 'Never merges the halves',
      js: `
function countPeriods(changes, low, high) {
  const sums = [0];
  for (const change of changes) sums.push(sums[sums.length - 1] + change);
  const count = (left, right) => {
    if (right - left < 2) return 0;
    const mid = (left + right) >> 1;
    let found = count(left, mid) + count(mid, right), a = mid, b = mid;
    for (let i = left; i < mid; i++) {
      while (a < right && sums[a] - sums[i] < low) a++;
      while (b < right && sums[b] - sums[i] <= high) b++;
      found += b - a;
    }
    return found;
  };
  return count(0, sums.length);
}
`,
    },
  ],
  mistakes: [
    { title: 'Sliding a window', text: 'A window works when every day makes the sum larger. Here a day can take something away, so a period that is too large may fit again one day later. The window has dropped its first day by then.', wrong: 'Slides a window', shows: { changes: [3, -4, 5, 1, -2], low: 2, high: 4 } },
    { title: 'Sorting all totals at once', text: 'Sorted totals make the counting quick, but they no longer say which came first. Then a period that fell by 5 looks the same as one that rose by 5. Sort a part only after the pairs inside it are counted.', wrong: 'Sorts all totals and forgets their order', shows: { changes: [-5, 5, -5], low: 5, high: 5 } },
    { title: 'Leaving out the first total', text: 'A period that begins on the first day is the difference to the total before it, and that is 0. Without the 0 in front of the list these periods are missing.', wrong: 'Forgets the total before the first day', shows: { changes: [6, 0], low: 6, high: 6 } },
    { title: 'Counting a total with itself', text: 'With the tree the order matters: first ask, then enter the total. The other way round it finds itself, which is a period without a day, and that shows as soon as 0 lies within the bounds.', wrong: 'Counts periods without a day', shows: { changes: [0, 0, 0], low: 0, high: 0 } },
    { title: 'Totals that do not fit', text: 'A few days at the limit are more than 32 bits can hold, and the total turns negative without a warning. Take 64-bit numbers for the totals, the bounds and the count.' },
  ],
  questions: [
    { q: 'Why is a hash map not enough here?', a: 'A map answers how often one certain total has come up. That is all you need when the sum has to be exact. For a band you would have to ask for every value in it, and a band can hold billions of them.' },
    { q: 'Can I count the sums up to the upper bound and subtract those below the lower one?', a: 'Yes. The number of sums of at most `high` minus the number of sums of at most `low − 1` is the answer. Each of the two counts still needs the sorted halves or the tree, but the code then has only one pointer.' },
    { q: 'Why do a and b never have to go back?', a: 'The beginnings on the left are sorted. A larger beginning moves both ends of the band up by the same amount, so a total that was too small before is too small now as well.' },
    { q: 'What if all numbers are positive?', a: 'Then the totals rise from day to day and the list is sorted from the start. Two pointers over the totals are enough, and the work is linear.' },
  ],
  related: ['count-stretches-with-given-sum', 'count-the-inversions', 'pairs-more-than-twice-as-large', 'how-many-scored-better'],
}
