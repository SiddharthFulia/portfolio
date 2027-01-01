const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const pairs = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

export default {
  rank: 712,
  title: 'Pairs more than twice as large',
  also: ['reverse pairs', 'count important inversions', 'significant inversions', 'pairs with nums[i] > 2 * nums[j]'],
  level: 'hard',
  sections: ['two-pointers'],
  tags: ['divide and conquer', 'sorting', 'two pointers', 'binary search'],
  topics: ['divide-conquer', 'sorting', 'searching'],
  about: 'Count the pairs of places in which the earlier number is more than twice the later one, without comparing every pair.',

  task: [
    'The keeper of a reservoir writes down every week how much water is left. `water` holds these numbers, the first week in front. For a report on dry years he counts the pairs of weeks in which more than half of the water was lost.',
    'So a pair of places counts when the earlier number is more than twice the later one. Exactly twice is not enough. The two weeks may lie far apart, and in between the water may have risen again. Return how many such pairs there are.',
  ],
  call: {
    name: 'countHalved',
    takes: { water: { type: 'int[]', label: 'Water', min: 0, max: 2000000000, least: 0, upTo: 50000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { water: [60, 25, 90, 40, 20, 35, 10, 45] }, out: 10, why: '60 is more than twice 25, 20 and 10. 25 and 40 each count with 10. 90 counts with 40, 20, 35 and 10, and 35 with 10. That is 3 + 1 + 4 + 1 + 1 = 10.' },
    { in: { water: [5, 2, 1] }, out: 2, why: '5 is more than twice 2 and more than twice 1. 2 is exactly twice 1, so that pair does not count.' },
    { in: { water: [10, 30, 50, 70] }, out: 0, why: 'The water only rises. The larger number would have to stand in front.' },
  ],
  limits: [
    { is: '0 to 50,000 weeks', so: 'There can be 1,249,975,000 pairs. Looking at each of them takes seconds, not moments.' },
    { is: 'Each number between 0 and 2,000,000,000', so: 'An ordinary 32-bit number ends at about 2.1 billion, so twice such a number does not fit. Work out the double in a wider type.' },
  ],
  hints: [
    'Suppose the earlier numbers were sorted. How would you find out how many of them are more than twice the number in your hand?',
    'Cut the list in two and sort both halves. A pair with one number in each half still has the left one first. Now go through the left half from small to large. What happens to the numbers on the right that count?',
    'The next number on the left is larger, so all that counted for the last one count again. A pointer on the right never has to go back. Do this before the two halves are merged.',
  ],
  asks: {
    views: { water: { type: 'row', label: 'water, week by week' } },
    *steps({ water }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, water: { cells: water, tone } })
      yield draw('Eight weeks, eight numbers. In which pairs of weeks was more than half of the water lost?')
      yield draw('60 in the first week, 25 in the second. Twice 25 is 50, and 60 is more. This pair counts.', { good: [0, 1] })
      yield draw('60 and 10 count too. The two need not follow each other, and 90 in between does not matter.', { good: [0, 6] })
      yield draw('40 and 20 do not count: exactly half is left, not less.', { bad: [3, 4] })
      yield draw('60 and 35 do not count either. The water got less, but 60 is not more than 70.', { bad: [0, 5] })
      yield draw('20 and 45 are in the wrong order: the larger number has to come first.', { bad: [4, 7] })
      yield draw('Asked for is the number of pairs that count, here 10.', {}, { answer: 10 })
    },
  },
  cases: [
    { name: 'No weeks', in: { water: [] } },
    { name: 'One week', in: { water: [8] } },
    { name: 'All the same', in: { water: [7, 7, 7, 7] } },
    { name: 'Nothing left', in: { water: [0, 3, 0, 1, 0, 0] } },
    { name: 'Exactly half each time', in: { water: [80, 40, 20, 10, 5] } },
    { name: 'Just above and just below twice', in: { water: [21, 19, 20, 10, 9, 11] } },
    { name: 'Falling fast', in: { water: [99, 40, 15, 6, 2, 0] } },
    { name: 'Doubles beyond 32 bits', in: { water: [2000000000, 1100000000, 1999999999, 999999999, 1500000000, 1] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 8)) { return { water: r.ints(n, 0, n > 8 ? 2000000000 : r.pick([9, 30, 99])) } },
  worst: (n) => ({ water: range(0, n).map((i) => (n - i) * 40000) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Look at every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each number is compared with all that follow, n · (n − 1) / 2 comparisons in all.',
      idea: ['Take each week and go through all later ones. Double the later number. If the earlier one is still larger, count the pair.'],
      right: 'Every pair of places is looked at exactly once, with the earlier number on the left side of the comparison. So each pair that counts adds one, and no other pair adds anything.',
      use: 'For a few thousand numbers, and to test the quicker ways.',
      views: { water: { type: 'row', label: 'water' } },
      *steps({ water }) {
        const n = water.length
        let count = 0
        yield { at: 'begin', say: n > 1 ? `Nothing is counted yet. ${n} weeks make ${pairs((n * (n - 1)) / 2)}.` : 'With fewer than two weeks there is no pair.', vars: { count }, water: { cells: water } }
        for (let i = 0; i < n - 1; i++) {
          const hit = range(i + 1, n).filter((j) => water[i] > 2 * water[j])
          count += hit.length
          yield { at: hit.length ? ['compare', 'add'] : 'compare', say: hit.length ? `${water[i]} is more than twice ${words(hit.map((j) => water[j]))} behind it. Add ${pairs(hit.length)}, that makes ${count}.` : `${water[i]} is not more than twice any number behind it. Still ${count}.`, vars: { count, i }, water: { cells: water, at: { i }, tone: { gone: range(0, i), now: [i], good: hit } } }
        }
        yield { at: 'end', say: `Every pair was looked at. ${count === 1 ? '1 counts' : `${count} count`}.`, vars: { count }, water: { cells: water } }
        return count
      },
      code: {
        python: `
def count_halved(water):
    count = 0                                    #@ begin
    for i in range(len(water)):
        for j in range(i + 1, len(water)):
            if water[i] > 2 * water[j]:          #@ compare
                count += 1                       #@ add
    return count                                 #@ end
`,
        js: `
function countHalved(water) {
  let count = 0;                                 //@ begin
  for (let i = 0; i < water.length; i++) {
    for (let j = i + 1; j < water.length; j++) {
      if (water[i] > 2 * water[j]) {             //@ compare
        count++;                                 //@ add
      }
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long countHalved(int[] water) {
    long count = 0;                              //@ begin
    for (int i = 0; i < water.length; i++) {
      for (int j = i + 1; j < water.length; j++) {
        if (water[i] > 2L * water[j]) {          //@ compare
          count++;                               //@ add
        }
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countHalved(const vector<int>& water) {
  long long count = 0;                           //@ begin
  int n = water.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (water[i] > 2LL * water[j]) {           //@ compare
        count++;                                 //@ add
      }
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'sorted-past',
      name: 'Keep the earlier weeks sorted and cut once',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Finding the cut takes at most 16 looks. Putting the number into the sorted list is what costs: up to n others have to move up by one. A computer moves blocks of memory quickly, so this is already far faster than all pairs.',
      idea: [
        'Go through the weeks and keep the numbers of all earlier ones in a sorted list. For the week in your hand, double its number. In the sorted list there is one cut: up to here at most the double, from here on more than it.',
        'Everything behind the cut counts, all at once. The cut is found by halving. Then the number itself goes into the list, for the weeks to come.',
      ],
      right: 'When a week is on its turn, the list holds exactly the earlier weeks. Being sorted by amount changes nothing about that: they are all earlier. A pair counts when the earlier number is above the double, and in a sorted list these numbers stand together at the end. So every pair is counted once, at its later week.',
      use: 'For up to some ten thousand numbers, or when they arrive one by one and the count is wanted after each.',
      views: { water: { type: 'row', label: 'water' }, earlier: { type: 'row', label: 'earlier weeks, sorted' } },
      *steps({ water }) {
        const earlier = [], n = water.length
        let count = 0
        yield { at: 'begin', say: n ? 'No week has passed yet, so the sorted list is empty.' : 'There are no weeks, so there is no pair.', vars: { count }, water: { cells: water }, earlier: { cells: earlier } }
        for (const [i, x] of water.entries()) {
          const found = earlier.findIndex((y) => y > 2 * x), cut = found < 0 ? earlier.length : found, hit = earlier.length - cut
          count += hit
          if (i) yield { at: ['cut', 'add'], say: hit ? `Twice ${x} is ${2 * x}. From place ${cut} on all are larger: ${words(earlier.slice(cut))}. Add ${pairs(hit)}, that makes ${count}.` : `Twice ${x} is ${2 * x}, and no earlier number is larger than that. Nothing to add.`, vars: { count, twice: 2 * x }, water: { cells: water, at: { i }, tone: { gone: range(0, i), now: [i] } }, earlier: { cells: earlier, at: { cut }, tone: { good: range(cut, earlier.length) } } }
          const spot = earlier.filter((y) => y <= x).length
          earlier.splice(spot, 0, x)
          yield { at: 'insert', say: i ? `Put ${x} into the sorted list, for the weeks to come.` : `${x} is the first number. Put it into the list.`, vars: { count }, water: { cells: water, at: { i }, tone: { gone: range(0, i), now: [i] } }, earlier: { cells: earlier, tone: { now: [spot] } } }
        }
        yield { at: 'end', say: `All weeks are through. Together that makes ${pairs(count)}.`, vars: { count }, water: { cells: water }, earlier: { cells: earlier } }
        return count
      },
      code: {
        python: `
from bisect import bisect_right, insort

def count_halved(water):
    earlier, count = [], 0                       #@ begin
    for x in water:
        cut = bisect_right(earlier, 2 * x)       #@ cut
        count += len(earlier) - cut              #@ add
        insort(earlier, x)                       #@ insert
    return count                                 #@ end
`,
        js: `
function countHalved(water) {
  const earlier = [];                            //@ begin
  const firstAbove = (limit) => {
    let low = 0, high = earlier.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (earlier[middle] > limit) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  let count = 0;
  for (const x of water) {
    const cut = firstAbove(2 * x);               //@ cut
    count += earlier.length - cut;               //@ add
    earlier.splice(firstAbove(x), 0, x);         //@ insert
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long countHalved(int[] water) {
    int[] earlier = new int[water.length];       //@ begin
    long count = 0;
    for (int i = 0; i < water.length; i++) {
      int cut = firstAbove(earlier, i, 2L * water[i]);   //@ cut
      count += i - cut;                          //@ add
      int spot = firstAbove(earlier, i, water[i]);
      System.arraycopy(earlier, spot, earlier, spot + 1, i - spot);
      earlier[spot] = water[i];                  //@ insert
    }
    return count;                                //@ end
  }

  static int firstAbove(int[] list, int size, long limit) {
    int low = 0, high = size;
    while (low < high) {
      int middle = (low + high) / 2;
      if (list[middle] > limit) high = middle;
      else low = middle + 1;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countHalved(const vector<int>& water) {
  vector<long long> earlier;                     //@ begin
  long long count = 0;
  for (long long x : water) {
    auto cut = upper_bound(earlier.begin(), earlier.end(), 2 * x);   //@ cut
    count += earlier.end() - cut;                //@ add
    earlier.insert(upper_bound(earlier.begin(), earlier.end(), x), x);   //@ insert
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'count-before-the-merge',
      name: 'Two sorted halves, count first, then merge',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'As many rounds as merge sort, 16 for 50,000 numbers. In each round every number is passed twice: once by the pointer that counts, once by the merge.',
      idea: [
        'Merge sort leaves two sorted halves at every level. All numbers of the left half are earlier than those of the right half, so only the amounts are still to be compared. Go through the left half from small to large and push a pointer `j` through the right half: as far as twice that number is still smaller. All numbers passed by `j` count.',
        'For wrong pairs, with the larger number first, the merge itself does the counting, because both ask the same question. Here they ask different ones: merging asks “is it smaller”, counting asks “is twice of it smaller”. So walk through the halves twice, first to count, then to merge.',
      ],
      right: 'A pair lies in the left half, in the right half, or across the middle. The first two kinds are counted while the halves are sorted. For the third kind the order inside a half no longer matters, only on which side a number stands. A larger number on the left counts with all that the smaller one before it counted with, and perhaps some more. So `j` never misses anything by not going back, and for each left number it stands right behind the last one that counts.',
      use: 'The answer for long lists. The same pattern works for every rule that lets a pointer run only forward.',
      views: { list: { type: 'row', label: 'list, halves sorted' }, twice: { type: 'row', label: 'twice the right half', index: false } },
      *steps({ water }) {
        const list = [...water], n = list.length, none = range(0, n).map(() => '')
        let count = 0
        yield { at: 'single', say: n > 1 ? 'Cut the list in halves until single numbers are left. One number alone has no pair.' : 'With fewer than two weeks there is no pair to count.', vars: { found: count }, list: { cells: list }, twice: { cells: none } }
        function* work(from, to) {
          if (to - from < 2) return
          const middle = (from + to) >> 1
          yield* work(from, middle)
          yield* work(middle, to)
          const span = { left: [from, middle - 1], right: [middle, to - 1] }, double = list.map((x, p) => (p >= middle && p < to ? 2 * x : ''))
          let j = middle
          for (let i = from; i < middle; i++) {
            const a = list[i], began = j
            while (j < to && a > 2 * list[j]) j++
            count += j - middle
            const stop = j < to ? `${a} is not more than ${2 * list[j]}` : 'the right half is through', passed = list.slice(middle, j)
            const say = j > began ? `${a} is more than ${words(double.slice(began, j))}, so j moves on${j < to ? `. ${2 * list[j]} stops it` : ' to the end'}. ${passed.length === 1 ? `Only ${passed[0]} counts` : `${words(passed)} count`} with ${a}: ${count} in all.` : passed.length ? `${j < to ? `${stop[0].toUpperCase()}${stop.slice(1)}, so j stays` : 'j is at the end already'}. What it has passed counts for ${a} too: ${words(passed)}. ${count} in all.` : `${a} is not more than ${2 * list[j]}, so j stays at the front and nothing counts. Still ${count}.`
            yield { at: j > began ? ['walk', 'on', 'add'] : ['walk', 'add'], say, vars: { found: count }, list: { cells: list, span, at: { i, j }, tone: { gone: range(from, i), now: [i], good: range(middle, j) } }, twice: { cells: double, tone: { good: range(middle, j) } } }
          }
          const merged = list.slice(from, to).sort((a, b) => a - b)
          merged.forEach((x, m) => { list[from + m] = x })
          yield { at: 'merge', say: `Counting is done for this part. Now merge the halves: ${words(merged)}.`, vars: { found: count }, list: { cells: list, tone: { kept: range(from, to) } }, twice: { cells: none } }
        }
        yield* work(0, n)
        yield { at: 'end', say: n > 1 ? `The whole list is sorted, and on the way ${pairs(count)} ${count === 1 ? 'was' : 'were'} counted.` : 'The answer is 0.', vars: { found: count }, list: { cells: list }, twice: { cells: none } }
        return count
      },
      code: {
        python: `
def count_halved(water):
    return sort_and_count(list(water), 0, len(water))   #@ end

def sort_and_count(nums, start, end):
    if end - start < 2:                          #@ single
        return 0                                 #@ single
    middle = (start + end) // 2
    count = sort_and_count(nums, start, middle)
    count += sort_and_count(nums, middle, end)
    j = middle
    for i in range(start, middle):
        while j < end and nums[i] > 2 * nums[j]:   #@ walk
            j += 1                               #@ on
        count += j - middle                      #@ add
    # sorted() sees two sorted runs and only merges them
    nums[start:end] = sorted(nums[start:end])    #@ merge
    return count
`,
        js: `
function countHalved(water) {
  return sortAndCount([...water], 0, water.length);   //@ end
}

function sortAndCount(list, from, to) {
  if (to - from < 2) return 0;                   //@ single
  const middle = (from + to) >> 1;
  let count = sortAndCount(list, from, middle) + sortAndCount(list, middle, to);
  for (let i = from, j = middle; i < middle; i++) {
    while (j < to && list[i] > 2 * list[j]) j++; //@ walk on
    count += j - middle;                         //@ add
  }
  const merged = [];
  for (let i = from, j = middle; i < middle || j < to;) {
    const left = j === to || (i < middle && list[i] <= list[j]);
    merged.push(left ? list[i++] : list[j++]);   //@ merge
  }
  for (const x of merged) list[from++] = x;      //@ merge
  return count;
}
`,
        java: `
class Solution {
  static long countHalved(int[] water) {
    return sortAndCount(water.clone(), 0, water.length);   //@ end
  }

  static long sortAndCount(int[] list, int from, int to) {
    if (to - from < 2) return 0;                 //@ single
    int middle = (from + to) / 2;
    long count = sortAndCount(list, from, middle) + sortAndCount(list, middle, to);
    for (int i = from, j = middle; i < middle; i++) {
      while (j < to && list[i] > 2L * list[j]) j++;   //@ walk on
      count += j - middle;                       //@ add
    }
    int[] merged = new int[to - from];
    int i = from, j = middle;
    for (int m = 0; m < merged.length; m++) {
      boolean left = j == to || (i < middle && list[i] <= list[j]);
      merged[m] = left ? list[i++] : list[j++];  //@ merge
    }
    System.arraycopy(merged, 0, list, from, merged.length);   //@ merge
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long sortAndCount(vector<int>& list, int from, int to) {
  if (to - from < 2) return 0;                   //@ single
  int middle = (from + to) / 2;
  long long count = sortAndCount(list, from, middle) + sortAndCount(list, middle, to);
  for (int i = from, j = middle; i < middle; i++) {
    while (j < to && list[i] > 2LL * list[j]) j++;   //@ walk on
    count += j - middle;                         //@ add
  }
  auto start = list.begin();
  inplace_merge(start + from, start + middle, start + to);   //@ merge
  return count;
}

long long countHalved(vector<int> water) {
  return sortAndCount(water, 0, water.size());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts inside the merge, as for wrong pairs',
      js: `
function countHalved(water) {
  let count = 0;
  const sort = (list) => {
    if (list.length < 2) return list;
    const a = sort(list.slice(0, list.length >> 1)), b = sort(list.slice(list.length >> 1)), out = [];
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] <= b[j]) { out.push(a[i++]); continue; }
      if (a[i] > 2 * b[j]) count += a.length - i;
      out.push(b[j++]);
    }
    return [...out, ...a.slice(i), ...b.slice(j)];
  };
  sort(water);
  return count;
}
`,
    },
    {
      name: 'Counts exactly twice as well',
      js: `
function countHalved(water) {
  let count = 0;
  for (let i = 0; i < water.length; i++)
    for (let j = i + 1; j < water.length; j++) if (water[i] >= 2 * water[j] && water[i] > 0) count++;
  return count;
}
`,
    },
    {
      name: 'Halves the earlier number and drops the rest',
      js: `
function countHalved(water) {
  let count = 0;
  for (let i = 0; i < water.length; i++)
    for (let j = i + 1; j < water.length; j++) if (Math.floor(water[i] / 2) > water[j]) count++;
  return count;
}
`,
    },
    {
      name: 'Doubles in a 32-bit number',
      js: `
function countHalved(water) {
  let count = 0;
  const sort = (list) => {
    if (list.length < 2) return list;
    const a = sort(list.slice(0, list.length >> 1)), b = sort(list.slice(list.length >> 1));
    let j = 0;
    for (const x of a) { while (j < b.length && x > ((2 * b[j]) | 0)) j++; count += j; }
    return [...a, ...b].sort((x, y) => x - y);
  };
  sort(water);
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting inside the merge', text: 'The merge takes a number from the right as soon as it is smaller than the left front. Whether twice of it is smaller is not known then: the front may be too small and the numbers behind it large enough. These pairs get lost. Count in a walk of its own.', wrong: 'Counts inside the merge, as for wrong pairs', shows: { water: [30, 90, 20, 80] } },
    { title: 'Counting exactly half', text: 'From 40 to 20 exactly half is lost, not more than half. Compare with `>`, not with `>=`.', wrong: 'Counts exactly twice as well', shows: { water: [40, 20] } },
    { title: 'Dividing instead of doubling', text: '5 is more than twice 2. But 5 / 2 without the rest is 2, and 2 is not more than 2. Double the smaller number instead of halving the larger one.', wrong: 'Halves the earlier number and drops the rest', shows: { water: [5, 2] } },
    { title: 'Doubling in 32 bits', text: 'Twice 1,500,000,000 is 3,000,000,000. In an `int` that turns into a negative number, and every number is larger than that. Write `2L *` in Java and `2LL *` in C++.' },
  ],
  questions: [
    { q: 'How does this differ from counting pairs in the wrong order?', a: 'There a pair counts as soon as the earlier number is larger. That is the very question the merge asks, so counting is one line in it. Here the counting question is stricter than the merging question, so the two walks have to be separate.' },
    { q: 'Why does the pointer never go back?', a: 'The left half is sorted. If 40 is more than twice 10, then 60, which comes later, is so as well. What counted for one number counts for all that follow, so the pointer only has to look for more.' },
    { q: 'Does sorting not destroy the order of the weeks?', a: 'Only inside a half. Pairs inside it were counted before it was sorted. For pairs across the middle it is enough to know that the left number is the earlier one, and that stays true.' },
    { q: 'What if the numbers can be negative?', a: 'The code stays the same. Only the pairs look odd: −3 is more than twice −2, because twice −2 is −4. So even a smaller number in front can count. That is one more reason to keep counting and merging apart.' },
    { q: 'Can I use a Fenwick tree instead?', a: 'Yes. Sort all values, go through the weeks and ask how many earlier ones stand above the double. The double is mostly not among the values, so its place has to be searched by halving.' },
  ],
  related: ['count-the-inversions', 'smaller-numbers-to-the-right', 'merge-sort'],
}
