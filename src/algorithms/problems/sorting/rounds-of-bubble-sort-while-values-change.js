const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const NUMS = { type: 'row', label: 'the list' }
const CHANGES = { type: 'grid', label: 'changes' }
const planOf = (changes, i) => ({ rows: [changes.map((c) => c[0]), changes.map((c) => c[1])], left: ['place', 'new number'], tone: { now: i >= 0 && i < changes.length ? [[0, i], [1, i]] : [], gone: range(0, Math.min(i, changes.length)).flatMap((j) => [[0, j], [1, j]]) } })
/** One round of bubble sort: the list afterwards, which cells they were, and the places where something was swapped. */
function roundOf(list, ids) {
  const cells = [...list], who = [...ids], hit = []
  for (let i = 1; i < cells.length; i++) if (cells[i - 1] > cells[i]) {
    ;[cells[i - 1], cells[i]] = [cells[i], cells[i - 1]]
    ;[who[i - 1], who[i]] = [who[i], who[i - 1]]
    hit.push(i - 1)
  }
  return { cells, who, hit }
}
const orderOf = (nums) => range(0, nums.length).sort((a, b) => nums[a] - nums[b] || a - b)

export default {
  rank: 7007,
  title: 'Rounds of bubble sort while values change',
  known: ['bubble sort'],
  also: ['number of bubble sort passes after each update', 'bubble sort passes with point updates', 'maximum displacement with updates'],
  level: 'very hard',
  sections: ['range-queries', 'offline-methods'],
  parts: { sorting: 'sorting-algorithms', 'range-queries': 'several-facts', 'offline-methods': 'offline-queries' },
  tags: ['segment tree', 'sorting', 'offline queries', 'coordinate compression'],
  topics: ['sorting', 'segment-trees'],
  about: 'Single numbers of a list change again and again. After each change, tell how many rounds bubble sort would take, without sorting.',

  task: [
    'Bubble sort walks through a list from front to end and swaps two neighbours whenever the left one is larger. One such walk is a **round**. It makes round after round until a round swaps nothing, and then it stops. This last round counts as well, so a sorted list takes 1 round.',
    'You get a list `nums` and a list `changes`. Each change is a pair `[place, value]`: the number at `place`, counted from 0, becomes `value`. It stays so for all later changes.',
    'Return for each change how many rounds bubble sort would take if it began with the list as it is then. The list itself is never sorted, only changed.',
  ],
  call: {
    name: 'roundsAfterChanges',
    takes: {
      nums: { type: 'int[]', label: 'Numbers', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 5 },
      changes: { type: 'int[][]', label: 'Changes [place, value]', min: -1000000000, max: 1000000000, least: 1, upTo: 50000, most: 3, width: 2 },
    },
    gives: 'int[]',
    valid: ({ nums, changes }) => (changes.some(([place]) => place < 0 || place >= nums.length) ? 'Each place has to lie in the list, counted from 0.' : undefined),
  },
  examples: [
    { in: { nums: [4, 9, 6, 6, 2], changes: [[4, 7], [0, 8], [1, 5]] }, out: [2, 3, 2], why: 'The list is 4 9 6 6 7 first: one round carries the 9 to the end, and the next one finds nothing to swap. Then it is 8 9 6 6 7, where two rounds swap something, and at last 8 5 6 6 7.' },
    { in: { nums: [3, 1], changes: [[0, 1], [1, 0], [1, 5]] }, out: [1, 2, 1], why: '1 1 is sorted, because equal numbers are never swapped. 1 0 needs a round that swaps and one that looks. 1 5 is sorted again.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'If the smallest one stands at the end, bubble sort takes 100,000 rounds of 100,000 steps.' },
    { is: '1 to 50,000 changes', so: 'Even a good sorting method for each change is too slow: 85 billion steps in all.' },
    { is: 'Numbers from -1,000,000,000 to 1,000,000,000', so: 'Too many to keep a place for each. But only 150,000 different ones can ever occur, and all are known beforehand.' },
  ],
  hints: [
    'Watch a single number that has larger ones in front of it. What happens to it in one round, whatever the others do?',
    'So the rounds can be read off the sorted list: which number has the longest way from its place to the left? Equal numbers keep their order.',
    'Give every pair of number and place that will ever occur its own leaf in a tree, in sorted order. Then the sorted place of a number is how many leaves before it are taken. What does a node have to know so that the longest way to the left comes out at the root?',
  ],
  asks: {
    views: { nums: NUMS, changes: CHANGES },
    *steps({ nums, changes }) {
      const now = [...nums], draw = (say, i, tone = {}, ids = range(0, nums.length), cells = now) => ({ say, nums: { cells: [...cells], tone, ids: [...ids] }, changes: planOf(changes, i) })
      yield draw('Five numbers, and below the changes, one column each.', -1)
      now[changes[0][0]] = changes[0][1]
      yield draw(`The first change: place ${changes[0][0]} holds ${changes[0][1]} now.`, 0, { now: [changes[0][0]] })
      let { cells, who, hit } = roundOf(now, range(0, nums.length))
      yield draw(`Round 1 walks from front to end and swaps ${hit.length} times. That carries the 9 to the last place.`, 0, { now: [nums.length - 1] }, who, cells)
      yield draw('Round 2 looks at all neighbours and swaps nothing. Bubble sort stops here, and the answer is 2.', 0, { good: range(0, nums.length) }, who, cells)
      now[changes[1][0]] = changes[1][1]
      yield draw(`The list was not really sorted. The second change is made to ${nums.slice(0, 4).join(' ')} ${changes[0][1]}: place ${changes[1][0]} gets an ${changes[1][1]}.`, 1, { now: [changes[1][0]] })
      yield draw('From here on it takes 3 rounds, and after the last change 2. Return 2, 3, 2.', 2)
    },
  },
  hidden: [
    { name: 'One number', in: { nums: [7], changes: [[0, -7]] }, breaks: 'Answering 0. Even here bubble sort makes its one round, and that round swaps nothing.' },
    { name: 'All equal at last', in: { nums: [5, 3, 5], changes: [[1, 5]] }, breaks: 'Taking equal numbers for a wrong order. Bubble sort does not swap them, so one round is enough.', catches: ['Counts equal numbers as larger'] },
    { name: 'A large one in front', in: { nums: [1, 2, 3, 4], changes: [[0, 9]] }, breaks: 'Measuring the longest way to the right. The 9 passes three numbers in a single round.', catches: ['Measures the way to the right'] },
    { name: 'A small one at the end', in: { nums: [5, 6, 7, 8], changes: [[3, 1]] }, breaks: 'Thinking that a number can go far in one round. To the left the 1 moves one place each time. That makes three rounds, and a fourth one looks.', catches: ['Leaves out the round that only looks', 'Measures the way to the right'] },
    { name: 'Two changes that only count together', in: { nums: [1, 2, 3, 4], changes: [[0, 6], [1, 5]] }, breaks: 'Putting the old number back. At the second change the 6 still stands in front, and two rounds have to swap something.', catches: ['Puts the old number back after each change'] },
    { name: 'Sorting for good', in: { nums: [1, 3, 9, 4], changes: [[2, 6], [0, 2]] }, breaks: 'Going on with the list that bubble sort has left behind. Then the next change hits another number.', catches: ['Goes on with the sorted list'] },
    { name: 'The same number again', in: { nums: [4, 2], changes: [[0, 4], [1, 2], [0, 2], [0, 4]] }, breaks: 'Losing a number that is changed to itself, or one that comes back later. Each pair of number and place may occur several times.' },
    { name: 'Smallest and largest numbers', in: { nums: [1000000000, -1000000000], changes: [[0, -1000000000], [1, 1000000000], [0, 1000000000], [1, -1000000000]] }, breaks: 'Subtracting numbers to compare them. The difference of these two does not fit into 32 bits.' },
    { name: 'A hundred numbers and more', size: 128, make: 'random', breaks: 'Any slip in a longer life of the list. Many numbers are equal here, and every change builds on the ones before.', catches: ['Counts equal numbers as larger', 'Counts the swaps', 'Puts the old number back after each change'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Playing bubble sort, or sorting anew for every change. Only a small part of the work can change each time.', catches: ['play-it', 'sort-and-measure', 'Leaves out the round that only looks'] },
    { name: 'Largest size, one number jumps', size: 100000, make: (r, n) => ({ nums: range(0, n).map((i) => 10 * i), changes: range(0, n >> 1).flatMap((i) => (i % 2 ? [] : [0, 1].map(() => r.int(0, n - 1)).reduce((to, from) => [[Math.max(to, from), 10 * Math.min(to, from) - 5], [Math.max(to, from), 10 * Math.max(to, from)]]))) }), want: ({ changes }) => changes.map(([place, value]) => (value % 10 ? place - (value + 5) / 10 + 1 : 1)), breaks: 'Sorting a list again that is sorted but for one number. That still means to look at all of them, 50,000 times.', catches: ['play-it', 'sort-and-measure', 'Leaves out the round that only looks'] },
    { name: 'Largest size, backwards', size: 100000, make: (r, n) => ({ nums: range(0, n).map((i) => 3 * (n - i)), changes: r.list(Math.min(n >> 1, 50000), () => [r.int(0, n - 1), r.int(1, 3 * n)]) }), breaks: 'A tree that grows with the numbers and is not kept low. They come in falling order, and nearly every one has a long way to go.', catches: ['play-it', 'sort-and-measure', 'Measures the way to the right'] },
    { name: 'Largest size, only two numbers', size: 100000, make: (r, n) => ({ nums: r.ints(n, 0, 1), changes: r.list(Math.min(n >> 1, 50000), () => [r.int(0, n - 1), r.int(0, 1)]) }), breaks: 'Walking through all places of one number when it changes. Each of the two numbers stands at about 50,000 places.', catches: ['play-it', 'sort-and-measure', 'Counts equal numbers as larger'] },
  ],
  random(r, n = r.int(1, 5)) {
    const few = n <= 5, high = few ? r.pick([3, 6, 20]) : n <= 1000 ? 40 : 1000000000, low = few || n <= 1000 ? 0 : -high
    return { nums: r.ints(n, low, high), changes: r.list(few ? r.int(1, 3) : Math.min(n >> (n > 1000 ? 1 : 0), 50000), () => [r.int(0, n - 1), r.int(low, high)]) }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => 2 * (n - i)), changes: range(0, Math.min(n, 50000)).map((i) => [(i * 7919) % n, 2 * ((i * 104729) % n) + 1]) }),

  approaches: [
    {
      id: 'play-it',
      name: 'Play bubble sort after every change',
      time: 'O(q · n²)', space: 'O(n)', growth: false,
      cost: 'For n numbers and q changes. A round makes n − 1 comparisons, and there are up to n rounds. With 100,000 numbers that is 10 billion comparisons for a single change.',
      idea: [
        'Write the new number into the list. Then take a copy, so that the list itself stays as it is, and really play bubble sort on the copy: walk through it, swap neighbours that stand wrongly, and count the rounds.',
        'If a round has swapped nothing, the count is the answer for this change.',
      ],
      right: 'It is bubble sort itself, so the count is right by definition. It always comes to an end: a round that swaps something makes at least one pair right that was wrong, and no other pair gets wrong by that.',
      use: 'For short lists, and to see with your own eyes what one round does to each number.',
      views: { nums: { type: 'row', label: 'the copy that is sorted' }, changes: CHANGES },
      *steps({ nums, changes }) {
        const now = [...nums], out = [], all = range(0, nums.length)
        yield { at: 'begin', say: `The list before any change. ${some(changes.length, 'change')} will come.`, vars: {}, nums: { cells: [...now], ids: all }, changes: planOf(changes, -1) }
        for (const [i, [place, value]] of changes.entries()) {
          now[place] = value
          let cells = [...now], who = all, rounds = 0, swapped = true
          yield { at: ['change', 'copy'], say: `Place ${place} gets ${value}. Copy the list and sort the copy.`, vars: { rounds }, nums: { cells, ids: who, tone: { now: [place] } }, changes: planOf(changes, i) }
          while (swapped) {
            const next = roundOf(cells, who), moved = next.hit.map((j) => j)
            rounds++
            swapped = next.hit.length > 0
            ;({ cells, who } = next)
            yield { at: ['round', ...(swapped ? ['swap'] : ['save'])], say: swapped ? `Round ${rounds}: ${some(moved.length, 'swap')}. ${moved.length === 1 ? `The ${cells[moved[0]]} has` : `${[...new Set(moved.map((j) => cells[j]))].join(', ')} have`} moved one place to the left.` : `Round ${rounds} swaps nothing, so the answer is ${rounds}.`, vars: { rounds }, nums: { cells, ids: who, tone: swapped ? { pair: moved } : { good: all } }, changes: planOf(changes, i) }
          }
          out.push(rounds)
        }
        yield { at: 'end', say: `All changes are made: ${out.join(', ')}.`, vars: {}, nums: { cells: [...now], ids: all }, changes: planOf(changes, changes.length) }
        return out
      },
      code: {
        python: `
def rounds_after_changes(nums, changes):
    now, answer = list(nums), []                 #@ begin
    for place, value in changes:
        now[place] = value                       #@ change
        copy = list(now)                         #@ copy
        rounds, swapped = 0, True
        while swapped:
            rounds += 1                          #@ round
            swapped = False                      #@ round
            for i in range(1, len(copy)):        #@ round
                if copy[i - 1] > copy[i]:
                    copy[i - 1], copy[i] = copy[i], copy[i - 1]   #@ swap
                    swapped = True               #@ swap
        answer.append(rounds)                    #@ save
    return answer                                #@ end
`,
        js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums], answer = [];            //@ begin
  for (const [place, value] of changes) {
    now[place] = value;                          //@ change
    const copy = [...now];                       //@ copy
    let rounds = 0, swapped = true;
    while (swapped) {
      rounds++;                                  //@ round
      swapped = false;                           //@ round
      for (let i = 1; i < copy.length; i++) {    //@ round
        if (copy[i - 1] > copy[i]) {
          [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];   //@ swap
          swapped = true;                        //@ swap
        }
      }
    }
    answer.push(rounds);                         //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] roundsAfterChanges(int[] nums, int[][] changes) {
    int[] now = nums.clone(), answer = new int[changes.length];   //@ begin
    for (int c = 0; c < changes.length; c++) {
      now[changes[c][0]] = changes[c][1];        //@ change
      int[] copy = now.clone();                  //@ copy
      int rounds = 0;
      boolean swapped = true;
      while (swapped) {
        rounds++;                                //@ round
        swapped = false;                         //@ round
        for (int i = 1; i < copy.length; i++) {  //@ round
          if (copy[i - 1] > copy[i]) {
            int left = copy[i - 1];              //@ swap
            copy[i - 1] = copy[i];               //@ swap
            copy[i] = left;                      //@ swap
            swapped = true;                      //@ swap
          }
        }
      }
      answer[c] = rounds;                        //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> roundsAfterChanges(const vector<int>& nums,
                               const vector<vector<int>>& changes) {
  vector<int> now = nums, answer;                //@ begin
  for (const auto& change : changes) {
    now[change[0]] = change[1];                  //@ change
    vector<int> copy = now;                      //@ copy
    int rounds = 0;
    bool swapped = true;
    while (swapped) {
      rounds++;                                  //@ round
      swapped = false;                           //@ round
      for (size_t i = 1; i < copy.size(); i++) {   //@ round
        if (copy[i - 1] > copy[i]) {
          swap(copy[i - 1], copy[i]);            //@ swap
          swapped = true;                        //@ swap
        }
      }
    }
    answer.push_back(rounds);                    //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-and-measure',
      name: 'Sort once and measure the longest way to the left',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'For n numbers and q changes. One quick sort instead of up to n rounds: for 100,000 numbers about 1.7 million steps. But it comes once for each of 50,000 changes.',
      idea: [
        'In a round the largest number so far is carried along. It passes each smaller one, which moves one place to the left by that. So a number with larger ones in front of it loses **exactly one** of them in every round, and a number without any is not passed.',
        'Sorting by another method shows where every number has to end. Equal numbers keep their order, because bubble sort never swaps them.',
        'The number with the longest way to the left decides: it makes one place in each round, and after that comes the last round, in which nothing is swapped.',
      ],
      right: [
        'After r rounds a number that began with b larger ones in front has b − r of them left, or none. So there are as many rounds with a swap as the largest b says.',
        'The way to the left is never longer than b: a number moves by its larger ones in front, minus the smaller ones behind it. If there is a smaller one behind, that one has even more larger ones in front of itself. So the largest b belongs to a number with no smaller one behind, and there the way is b places long.',
      ],
      use: 'When the question comes once or a few times. A sort that keeps equal numbers in order, and one walk, are all it takes.',
      views: { nums: NUMS, order: { type: 'grid', label: 'in sorted order' } },
      *steps({ nums, changes }) {
        const now = [...nums], out = []
        const table = (order, tone = {}) => ({ rows: [order.map((i) => now[i]), order, order.map((_, k) => k), order.map((i, k) => i - k)], left: ['number', 'its place', 'goes to', 'to the left'], tone })
        yield { at: 'begin', say: 'The list before any change, and how it would stand when sorted.', vars: {}, nums: { cells: [...now] }, order: table(orderOf(now)) }
        for (const [place, value] of changes) {
          now[place] = value
          const order = orderOf(now), ways = order.map((i, k) => i - k), far = Math.max(...ways), at = ways.indexOf(far)
          yield { at: ['change', 'sort'], say: `Place ${place} gets ${value}. Sort the places by their numbers, equal ones from left to right.`, vars: {}, nums: { cells: [...now], tone: { now: [place] } }, order: table(order, { now: [[0, order.indexOf(place)], [1, order.indexOf(place)]] }) }
          out.push(far + 1)
          yield { at: ['measure', 'save'], say: far ? `The longest way to the left has the ${now[order[at]]} at place ${order[at]}: ${order[at]} − ${at} = ${far}. So ${some(far, 'round')} with swaps and one without, ${far + 1} in all.` : 'No number has to go to the left. The one round that looks is all there is.', vars: { far }, nums: { cells: [...now], tone: { good: [order[at]] } }, order: table(order, { good: [[1, at], [2, at], [3, at]] }) }
        }
        yield { at: 'end', say: `All changes are made: ${out.join(', ')}.`, vars: {}, nums: { cells: [...now] }, order: table(orderOf(now)) }
        return out
      },
      code: {
        python: `
def rounds_after_changes(nums, changes):
    now, answer = list(nums), []                 #@ begin
    for place, value in changes:
        now[place] = value                       #@ change
        order = sorted(range(len(now)), key=lambda i: now[i])   #@ sort
        far = max(i - k for k, i in enumerate(order))   #@ measure
        answer.append(far + 1)                   #@ save
    return answer                                #@ end
`,
        js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums], answer = [];            //@ begin
  const order = now.map((_, i) => i);
  for (const [place, value] of changes) {
    now[place] = value;                          //@ change
    order.sort((a, b) => now[a] - now[b] || a - b);   //@ sort
    let far = 0;
    for (let k = 0; k < order.length; k++) {
      if (order[k] - k > far) far = order[k] - k;   //@ measure
    }
    answer.push(far + 1);                        //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] roundsAfterChanges(int[] nums, int[][] changes) {
    int n = nums.length;
    int[] now = nums.clone(), answer = new int[changes.length];   //@ begin
    long[] order = new long[n];
    for (int c = 0; c < changes.length; c++) {
      now[changes[c][0]] = changes[c][1];        //@ change
      // The number in the upper half of each long, its place in the lower one
      for (int i = 0; i < n; i++) order[i] = ((long) now[i] << 32) + i;   //@ sort
      Arrays.sort(order);                        //@ sort
      int far = 0;
      for (int k = 0; k < n; k++) {
        far = Math.max(far, (int) order[k] - k);   //@ measure
      }
      answer[c] = far + 1;                       //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> roundsAfterChanges(const vector<int>& nums,
                               const vector<vector<int>>& changes) {
  int n = nums.size();
  vector<int> now = nums, answer;                //@ begin
  vector<pair<int, int>> order(n);
  for (const auto& change : changes) {
    now[change[0]] = change[1];                  //@ change
    for (int i = 0; i < n; i++) order[i] = {now[i], i};   //@ sort
    sort(order.begin(), order.end());            //@ sort
    int far = 0;
    for (int k = 0; k < n; k++) {
      far = max(far, order[k].second - k);       //@ measure
    }
    answer.push_back(far + 1);                   //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'tree-over-all-pairs',
      name: 'A tree over all pairs that will ever occur',
      time: 'O((n + q) log (n + q))', space: 'O(n + q)', growth: false,
      cost: 'For n numbers and q changes. Sorting up to 150,000 pairs once. Then a change works out two branches of 18 nodes each, 1.8 million nodes for 50,000 changes.',
      idea: [
        'A change moves one number in the sorted order, and with it the sorted places of thousands of others. Nobody can write all these down. But the sorted place of a number is a count: how many numbers stand before it in sorted order?',
        'All changes are known. So sort every pair of number and place that will ever occur, and give each a **leaf** of its own for good. A leaf is taken while its number stands in the list, and empty otherwise.',
        'Each node of the tree above knows two things about its leaves: how many are taken, and the longest way to the left if only these numbers existed. To join two halves, take the way of the left one as it is. In the right one every way gets shorter by the numbers that are taken on the left.',
        'The root has the longest way of all. A change empties one leaf and fills another, and only the nodes above these two are worked out again.',
      ],
      right: 'Within a branch, the way of a number is its place minus the taken leaves before it in this branch. Joining two branches puts all numbers of the left one before those of the right one, so exactly their count is taken off every way on the right, and so off the longest one too. Nothing else changes. At the root all numbers of the list are counted, and that is the longest way of the real list. Equal numbers have neighbouring leaves in the order of their places, just as bubble sort leaves them.',
      use: 'For a largest or smallest value over all ranks while numbers come and go. If the changes are not known beforehand, a search tree that keeps itself low takes the place of the fixed leaves.',
      views: { nums: NUMS, tree: { type: 'tree', label: 'longest way to the left' } },
      *steps({ nums, changes }) {
        const now = [...nums], out = [], n = nums.length
        const pairs = [...new Set([...nums.map((v, i) => [v, i]), ...changes.map(([i, v]) => [v, i])].map((x) => x.join()))].map((x) => x.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1])
        let size = 1
        while (size < pairs.length) size *= 2
        const count = Array(2 * size).fill(0), far = Array(2 * size).fill(-Infinity), leafOf = (v, i) => size + pairs.findIndex((x) => x[0] === v && x[1] === i)
        const join = (i) => { count[i] = count[2 * i] + count[2 * i + 1]; far[i] = Math.max(far[2 * i], far[2 * i + 1] - count[2 * i]) }
        const draw = (tone = {}) => ({
          cells: range(1, 2 * size).map((i) => (far[i] === -Infinity ? '·' : far[i])),
          kids: range(1, 2 * size).map((i) => (i < size ? [2 * i - 1, 2 * i] : [])), root: 0,
          notes: Object.fromEntries(pairs.map(([v], k) => [size + k - 1, v])),
          tone: Object.fromEntries(Object.entries(tone).map(([t, ids]) => [t, ids.map((i) => i - 1)])),
        })
        for (let i = 0; i < n; i++) { const leaf = leafOf(nums[i], i); count[leaf] = 1; far[leaf] = i }
        for (let i = size - 1; i; i--) join(i)
        const above = (i) => { const all = []; while ((i >>= 1)) all.push(i); return all }
        yield { at: ['pairs', 'fill', 'build'], say: `${some(pairs.length, 'pair')} will ever occur, each with a leaf of its own, sorted by the number below it. A taken leaf shows the place of its number.`, vars: {}, nums: { cells: [...now] }, tree: draw({ kept: nums.map((v, i) => leafOf(v, i)) }) }
        const top = far[1], [l, r] = size > 1 ? [far[2], far[3]] : []
        yield { at: 'build', say: size > 1 && Number.isFinite(l) && Number.isFinite(r) ? `The root: ${l} from the left half, and ${r} − ${count[2]} from the right one, where ${count[2]} ${count[2] === 1 ? 'number stands' : 'numbers stand'} before. The larger one is ${top}.` : `The longest way to the left is ${top}.`, vars: {}, nums: { cells: [...now] }, tree: draw(size > 1 ? { good: [1], pair: [2, 3] } : { good: [1] }) }
        for (const [place, value] of changes) {
          const old = now[place]
          for (const [v, on] of [[old, 0], [value, 1]]) {
            const leaf = leafOf(v, place)
            count[leaf] = on
            far[leaf] = on ? place : -Infinity
            above(leaf).forEach(join)
            if (on) now[place] = value
            const way = far[1]
            if (on) out.push(way + 1)
            yield { at: [...(on ? ['on', 'write', 'save'] : ['off']), ...(size > 1 ? ['up'] : [])], say: on ? `Fill the leaf of ${v} at place ${place} and go up again. The root says ${way}, so ${way + 1 === 1 ? 'the one round that looks is enough' : `${some(way + 1, 'round')}`}.` : `Place ${place} changes from ${old} to ${value}. Empty the leaf of ${old} first, and work out ${some(above(leaf).length, 'node')} above it.`, vars: {}, nums: { cells: [...now], tone: { now: [place] } }, tree: draw({ [on ? 'now' : 'bad']: [leaf], pair: above(leaf).filter((i) => i > 1), ...(size > 1 ? { [on ? 'good' : 'pair']: on ? [1] : above(leaf) } : {}) }) }
          }
        }
        yield { at: 'end', say: `All changes are made: ${out.join(', ')}.`, vars: {}, nums: { cells: [...now] }, tree: draw() }
        return out
      },
      code: {
        python: `
from bisect import bisect_left

def rounds_after_changes(nums, changes):
    n, now, none = len(nums), list(nums), -10 ** 9
    pairs = {value * n + place for place, value in enumerate(nums)}   #@ pairs
    pairs |= {value * n + place for place, value in changes}   #@ pairs
    pairs = sorted(pairs)                        #@ pairs
    size = 1
    while size < len(pairs):
        size *= 2
    count, far = [0] * (2 * size), [none] * (2 * size)
    for place, value in enumerate(nums):
        leaf = size + bisect_left(pairs, value * n + place)   #@ fill
        count[leaf], far[leaf] = 1, place        #@ fill

    def up(i):
        while i > 1:
            i //= 2                              #@ up
            left = count[2 * i]                  #@ up
            count[i] = left + count[2 * i + 1]   #@ up
            a, b = far[2 * i], far[2 * i + 1] - left   #@ up
            far[i] = a if a > b else b           #@ up

    for i in range(size - 1, 0, -1):
        count[i] = count[2 * i] + count[2 * i + 1]   #@ build
        far[i] = max(far[2 * i], far[2 * i + 1] - count[2 * i])   #@ build
    answer = []
    for place, value in changes:
        leaf = size + bisect_left(pairs, now[place] * n + place)   #@ off
        count[leaf], far[leaf] = 0, none         #@ off
        up(leaf)                                 #@ off
        now[place] = value                       #@ write
        leaf = size + bisect_left(pairs, value * n + place)   #@ on
        count[leaf], far[leaf] = 1, place        #@ on
        up(leaf)                                 #@ on
        answer.append(far[1] + 1)                #@ save
    return answer                                #@ end
`,
        js: `
function roundsAfterChanges(nums, changes) {
  const n = nums.length, now = [...nums], none = -1e9;
  const all = nums.map((value, place) => value * n + place);   //@ pairs
  for (const [place, value] of changes) all.push(value * n + place);   //@ pairs
  const pairs = Float64Array.from(new Set(all)).sort();   //@ pairs
  let size = 1;
  while (size < pairs.length) size *= 2;
  const count = new Int32Array(2 * size), far = new Int32Array(2 * size).fill(none);
  const leafOf = (value, place) => {
    let low = 0, high = pairs.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (pairs[middle] < value * n + place) low = middle + 1;
      else high = middle;
    }
    return size + low;
  };
  const join = (i) => {
    const left = count[2 * i];                   //@ build up
    count[i] = left + count[2 * i + 1];          //@ build up
    far[i] = Math.max(far[2 * i], far[2 * i + 1] - left);   //@ build up
  };
  const set = (leaf, there, place) => {
    count[leaf] = there;                         //@ fill off on
    far[leaf] = place;                           //@ fill off on
  };
  const up = (leaf) => {
    for (let i = leaf >> 1; i > 0; i >>= 1) join(i);   //@ up
  };
  nums.forEach((value, place) => set(leafOf(value, place), 1, place));   //@ fill
  for (let i = size - 1; i > 0; i--) join(i);    //@ build
  const answer = [];
  for (const [place, value] of changes) {
    const old = leafOf(now[place], place);       //@ off
    set(old, 0, none);                           //@ off
    up(old);                                     //@ off
    now[place] = value;                          //@ write
    const leaf = leafOf(value, place);           //@ on
    set(leaf, 1, place);                         //@ on
    up(leaf);                                    //@ on
    answer.push(far[1] + 1);                     //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  private static int[] count, far;

  private static void join(int i) {
    int left = count[2 * i];                     //@ build up
    count[i] = left + count[2 * i + 1];          //@ build up
    far[i] = Math.max(far[2 * i], far[2 * i + 1] - left);   //@ build up
  }

  private static void set(int leaf, int there, int place) {
    count[leaf] = there;                         //@ fill off on
    far[leaf] = place;                           //@ fill off on
  }

  private static void up(int leaf) {
    for (int i = leaf >> 1; i > 0; i >>= 1) join(i);   //@ up
  }

  static int[] roundsAfterChanges(int[] nums, int[][] changes) {
    int n = nums.length, q = changes.length, size = 1, none = -1000000000;
    int[] now = nums.clone(), answer = new int[q];
    long[] pairs = new long[n + q];
    for (int i = 0; i < n; i++) pairs[i] = (long) nums[i] * n + i;   //@ pairs
    for (int c = 0; c < q; c++) {
      pairs[n + c] = (long) changes[c][1] * n + changes[c][0];   //@ pairs
    }
    pairs = Arrays.stream(pairs).sorted().distinct().toArray();   //@ pairs
    while (size < pairs.length) size *= 2;
    count = new int[2 * size];
    far = new int[2 * size];
    Arrays.fill(far, none);
    for (int i = 0; i < n; i++) {
      set(size + Arrays.binarySearch(pairs, (long) nums[i] * n + i), 1, i);   //@ fill
    }
    for (int i = size - 1; i > 0; i--) join(i);  //@ build
    for (int c = 0; c < q; c++) {
      int place = changes[c][0], value = changes[c][1];
      int old = size + Arrays.binarySearch(pairs, (long) now[place] * n + place);   //@ off
      set(old, 0, none);                         //@ off
      up(old);                                   //@ off
      now[place] = value;                        //@ write
      int leaf = size + Arrays.binarySearch(pairs, (long) value * n + place);   //@ on
      set(leaf, 1, place);                       //@ on
      up(leaf);                                  //@ on
      answer[c] = far[1] + 1;                    //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> roundsAfterChanges(const vector<int>& nums,
                               const vector<vector<int>>& changes) {
  int n = nums.size(), size = 1;
  const int none = -1000000000;
  vector<int> now = nums, answer;
  vector<pair<int, int>> pairs;
  for (int i = 0; i < n; i++) pairs.push_back({nums[i], i});   //@ pairs
  for (const auto& change : changes) pairs.push_back({change[1], change[0]});   //@ pairs
  sort(pairs.begin(), pairs.end());              //@ pairs
  pairs.erase(unique(pairs.begin(), pairs.end()), pairs.end());   //@ pairs
  while (size < (int)pairs.size()) size *= 2;
  vector<int> count(2 * size, 0), far(2 * size, none);

  auto leafOf = [&](int value, int place) {
    pair<int, int> wanted(value, place);
    return size + int(lower_bound(pairs.begin(), pairs.end(), wanted) - pairs.begin());
  };
  auto join = [&](int i) {
    int left = count[2 * i];                     //@ build up
    count[i] = left + count[2 * i + 1];          //@ build up
    far[i] = max(far[2 * i], far[2 * i + 1] - left);   //@ build up
  };
  auto set = [&](int leaf, int there, int place) {
    count[leaf] = there;                         //@ fill off on
    far[leaf] = place;                           //@ fill off on
  };
  auto up = [&](int leaf) {
    for (int i = leaf >> 1; i > 0; i >>= 1) join(i);   //@ up
  };

  for (int i = 0; i < n; i++) set(leafOf(nums[i], i), 1, i);   //@ fill
  for (int i = size - 1; i > 0; i--) join(i);    //@ build
  for (const auto& change : changes) {
    int place = change[0], value = change[1];
    int old = leafOf(now[place], place);         //@ off
    set(old, 0, none);                           //@ off
    up(old);                                     //@ off
    now[place] = value;                          //@ write
    int leaf = leafOf(value, place);             //@ on
    set(leaf, 1, place);                         //@ on
    up(leaf);                                    //@ on
    answer.push_back(far[1] + 1);                //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves out the round that only looks',
      js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums], order = now.map((_, i) => i);
  if (now.length * changes.length > 1e7) throw new Error('takes too long');
  return changes.map(([place, value]) => {
    now[place] = value;
    order.sort((a, b) => now[a] - now[b] || a - b);
    return Math.max(1, ...order.map((i, k) => i - k));
  });
}
`,
    },
    {
      name: 'Measures the way to the right',
      js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums], order = now.map((_, i) => i);
  if (now.length * changes.length > 1e7) throw new Error('takes too long');
  return changes.map(([place, value]) => {
    now[place] = value;
    order.sort((a, b) => now[a] - now[b] || a - b);
    return Math.max(...order.map((i, k) => k - i)) + 1;
  });
}
`,
    },
    {
      name: 'Counts equal numbers as larger',
      js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums];
  if (now.length * now.length * changes.length > 1e8) throw new Error('takes too long');
  return changes.map(([place, value]) => {
    now[place] = value;
    return 1 + Math.max(...now.map((x, i) => { let larger = 0; for (let j = 0; j < i; j++) if (now[j] >= x) larger++; return larger; }));
  });
}
`,
    },
    {
      name: 'Puts the old number back after each change',
      js: `
function roundsAfterChanges(nums, changes) {
  if (nums.length * changes.length > 1e7) throw new Error('takes too long');
  return changes.map(([place, value]) => {
    const now = [...nums], order = now.map((_, i) => i);
    now[place] = value;
    order.sort((a, b) => now[a] - now[b] || a - b);
    return Math.max(...order.map((i, k) => i - k)) + 1;
  });
}
`,
    },
    {
      name: 'Goes on with the sorted list',
      js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums];
  if (now.length * changes.length > 1e7) throw new Error('takes too long');
  return changes.map(([place, value]) => {
    now[place] = value;
    const order = now.map((_, i) => i).sort((a, b) => now[a] - now[b] || a - b);
    now.sort((a, b) => a - b);
    return Math.max(...order.map((i, k) => i - k)) + 1;
  });
}
`,
    },
    {
      name: 'Counts the swaps',
      js: `
function roundsAfterChanges(nums, changes) {
  const now = [...nums];
  if (now.length * now.length * changes.length > 1e8) throw new Error('takes too long');
  return changes.map(([place, value]) => {
    now[place] = value;
    let swaps = 0;
    for (let i = 0; i < now.length; i++) for (let j = 0; j < i; j++) if (now[j] > now[i]) swaps++;
    return swaps + 1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the round that only looks', text: 'The longest way to the left says how many rounds swap something. Bubble sort does not know yet that it is done, so it walks once more. This also holds for a list that was not sorted at the beginning.', wrong: 'Leaves out the round that only looks', shows: { nums: [2, 1, 3], changes: [[2, 4]] } },
    { title: 'Looking at the long ways to the right', text: 'A large number is carried along and may pass the whole list in one round. To the left it is different: a number is passed by one larger one in each round and moves one place. So only the ways to the left count.', wrong: 'Measures the way to the right', shows: { nums: [2, 6, 7, 8], changes: [[0, 9]] } },
    { title: 'Mixing up equal numbers', text: 'Equal numbers keep their order, so their leaves have to stand in the order of their places. Whoever gives all equal numbers one leaf has to keep the last of their places there, and a way to find the next one when it goes.', wrong: 'Counts equal numbers as larger', shows: { nums: [3, 3, 1], changes: [[2, 3]] } },
    { title: 'Giving leaves only to the first numbers', text: 'The tree has fixed leaves, and a number that comes in later needs one between two others. So read all changes first, sort everything that will ever occur, and begin to answer after that.' },
  ],
  questions: [
    { q: 'What if the changes are not known beforehand?', a: 'Then the leaves cannot be fixed at the beginning. Take a search tree over the pairs that keeps itself low, a treap for example. Its nodes store the same two things, the count and the longest way, and every turn works them out again.' },
    { q: 'Is the answer the number of wrong pairs plus one?', a: 'No, that would be the number of swaps, which can be far larger. In one round many pairs are put right at once, one for each number that is passed. The rounds follow the number that has the most larger ones in front of it.' },
    { q: 'Why may the tree subtract the count from the longest way only?', a: 'Because the same count is taken off every way in the right half. The longest one stays the longest. So one number for the whole half is enough, and nobody has to look at the single ones.' },
    { q: 'Does it matter that real programs make each round shorter?', a: 'Not for the number of rounds. After round r the r largest numbers stand at the end, so the walk may stop earlier. That saves comparisons, but the same swaps are made, and the same round finds nothing to do.' },
  ],
  related: ['three-simple-ways-to-sort', 'smaller-numbers-to-the-right', 'count-the-inversions', 'wrong-pairs-after-turning-blocks-round'],
}
