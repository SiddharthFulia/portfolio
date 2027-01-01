const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const some = (k, what = 'container') => (k === 1 ? `1 ${what}` : `${k} ${what}s`)
const sumOf = (xs) => xs.map((x, i) => (i ? (x < 0 ? ` − ${-x}` : ` + ${x}`) : text(x))).join('')
// All ways to put n of the places on the left side, the first place always among them
function splits(n) {
  const out = []
  const go = (i, taken) => { if (taken.length === n) out.push(taken); else if (2 * n - i >= n - taken.length) { go(i + 1, [...taken, i]); go(i + 1, taken) } }
  go(1, [0])
  return out
}
// The sums of one half, one row for each number of containers, as a table with gaps
const width = (lists) => Math.max(...lists.map((l) => l.length))
const tableOf = (lists, rows, wide) => ({ rows: range(0, rows).map((k) => range(0, wide).map((i) => (lists[k]?.[i] === undefined ? '' : lists[k][i]))), left: range(0, rows) })

export default {
  rank: 3013,
  title: 'Two equal groups with the closest sums',
  known: ['meet in the middle'],
  also: ['partition array into two arrays to minimize sum difference', 'balanced partition problem', 'split 2n numbers into two groups of n'],
  level: 'very hard',
  sections: ['offline-methods', 'backtracking'],
  parts: { 'two-pointers': 'two-three-four-sum', 'offline-methods': 'cycles-and-meet-in-the-middle' },
  tags: ['meet in the middle', 'two pointers', 'sorting', 'bitmask'],
  topics: ['sorting', 'searching'],
  about: 'Split 36 numbers into two groups of 18 whose sums are as close as possible, without trying billions of ways.',

  task: [
    'A ferry has room for the same number of containers on its left and on its right side. Every container was planned with the same weight, but in truth each one is a little heavier or lighter. `off` says by how many grams, negative when it is lighter.',
    'All containers have to go on board, one half of them on each side. Return the smallest possible difference in weight between the two sides, in grams.',
    'The planned weight is the same on both sides, so only the numbers in `off` matter. Their count is always even.',
  ],
  call: {
    name: 'smallestTilt',
    takes: { off: { type: 'int[]', label: 'Grams off the plan', min: -10000000, max: 10000000, least: 2, upTo: 36, most: 8 } },
    gives: 'int',
    valid: ({ off }) => (off.length % 2 ? 'Both sides take the same number of containers, so an even number of them is needed.' : undefined),
  },
  examples: [
    { in: { off: [3, 4, -3, 6, 5, 7] }, out: 2, why: '3 + 4 + 5 = 12 on one side and −3 + 6 + 7 = 10 on the other. 4 + 7 against the other four would be 11 and 11, but both sides need three containers.' },
    { in: { off: [4, 5, 3, -2, 6, 6] }, out: 2, why: 'The first three together have 12, the last three have 10. Nothing comes closer.' },
    { in: { off: [0, -4] }, out: 4, why: 'With two containers there is only one way, one on each side.' },
  ],
  limits: [
    { is: '2 to 36 containers', so: 'There are about 9 billion ways to choose 18 out of 36. For 18 containers alone there are only 262,144 selections of any size.' },
    { is: 'Each one is off by -10,000,000 to 10,000,000 grams', so: 'The sums are too many for a table. And because numbers can be negative, a sum that is too large may still come down.' },
  ],
  hints: [
    'With 18 containers you could try every selection, about 260,000. Cut the list into two halves and do that for each of them. How do you put the results together?',
    'If k containers of the first half go to the left side, how many of the second half have to go there as well? So sort the sums of each half by the number of containers in them.',
    'Now there are two lists, and you look for one number from each so that the sum comes closest to half of everything. If both lists are in order, two pointers find it in one walk.',
  ],
  asks: {
    views: { off: { type: 'row', label: 'grams off the plan', index: false }, sides: { type: 'map', label: 'sum of each side' } },
    *steps({ off }) {
      const draw = (say, left, right, look = ['good', 'pair']) => ({ say, off: { cells: off, tone: left ? { [look[0]]: left, [look[1]]: right } : {} }, sides: { pairs: left ? [['left', add(left.map((i) => off[i]))], ['right', add(right.map((i) => off[i]))]] : [['left', ''], ['right', '']] } })
      yield draw('Six containers. 4 means 4 grams too heavy, −3 means 3 grams too light.')
      yield draw('Three go to the left side and three to the right. This way 4 and 18 stand against each other, a difference of 14.', [0, 1, 2], [3, 4, 5])
      yield draw('11 and 11 would be even. But here the sides have two and four containers, so this does not count.', [1, 5], [0, 2, 3, 4], ['bad', 'bad'])
      yield draw('3, 4 and 5 against −3, 6 and 7: that makes 12 and 10.', [0, 1, 4], [2, 3, 5])
      yield draw('No way with three on each side comes closer. Return the difference, 2.', [0, 1, 4], [2, 3, 5])
    },
  },
  hidden: [
    { name: 'The two extremes', in: { off: [-10000000, 10000000] }, breaks: 'Code that adds up distances from 0, where −10,000,000 and 10,000,000 look alike. The sides differ by 20,000,000.' },
    { name: 'One against three would fit', in: { off: [3, 1, 1, 5] }, breaks: 'Forgetting that both sides take the same number. 5 against 3, 1 and 1 would be even, but that is one against three.', catches: ['Forgets that both sides take the same number'] },
    { name: 'The first half stays together', in: { off: [-1, 1, -3, 3] }, breaks: 'Taking the same number from both halves of the list. The only even way puts the first two on one side.', catches: ['Takes the same number from both halves'] },
    { name: 'Heaviest first goes wrong', in: { off: [-1, 9, 0, 1, 8, -3] }, breaks: 'Putting the next heaviest one on the lighter side. At the end one place is left for −3, beside 8 and 1. It would be needed beside 9.', catches: ['Puts the next heaviest on the lighter side'] },
    { name: 'Two neighbours on one side', in: { off: [-1, 1, 3, 0, 3, 8] }, breaks: 'Sorting and taking one of each two neighbours. Here 8 needs −1 and 0 beside it, which are neighbours.', catches: ['Takes one of each two neighbours'] },
    { name: 'All lighter than planned', in: { off: [-5, -1, -9, -4, -2, -7] }, breaks: 'Going back as soon as one side has more than half. With negative numbers every sum begins above the half and comes down later.', catches: ['Gives up when a side is above the half'] },
    { name: 'All the same', in: { off: [6, 6, 6, 6, 6, 6, 6, 6] }, breaks: 'Taking the chosen ones out by their value to find the other side. With eight equal ones all of them go at once.' },
    { name: 'Four of them exactly as planned', in: { off: [0, 0, 0, 0, 7, 7, 7, 7] }, breaks: 'Remembering only one number of containers for each sum. Here the sum 0 comes from 0, 1, 2, 3 or 4 of them, and the answer needs 2.' },
    { name: 'Largest size, by chance', size: 18, make: 'random', breaks: 'Trying all ways to choose 18 of 36 containers. Even with the first one fixed on one side there are 4.5 billion.', catches: ['every-split', 'Puts the next heaviest on the lighter side', 'Takes one of each two neighbours'] },
    { name: 'Largest size, growing weights', size: 18, make: 'worst', breaks: 'Comparing each sum of one half with each fitting sum of the other. That makes 9 billion pairs again.', catches: ['every-split', 'Puts the next heaviest on the lighter side'] },
    { name: 'Largest size, one lighter than all', size: 18, make: (r, n) => ({ off: [...Array(2 * n - 1).fill(10000000), -10000000] }), want: () => 20000000, breaks: 'Trying all ways although nearly all of them are the same. Whoever gets the light one is 20,000,000 behind.', catches: ['every-split', 'Forgets that both sides take the same number'] },
  ],
  random: (r, n = r.int(1, 4)) => ({ off: r.ints(2 * n, n > 4 ? -10000000 : -6, n > 4 ? 10000000 : 9) }),
  worst: (n) => ({ off: range(0, 2 * n).map((i) => Math.round(1.5 ** i) * (i % 3 ? 1 : -1)).map((x) => x % 9999991) }),

  approaches: [
    {
      id: 'every-split',
      name: 'Place one container after the other',
      time: 'O(4ⁿ)', space: 'O(n)',
      cost: 'With n containers on each side there are “2n over n” ways, fewer than 4ⁿ. For n = 18 that is 9 billion, and half of them when the first container stays on the left.',
      growth: false,
      idea: [
        'Go through the containers. Each one goes to the left side or to the right, as long as the left side still has room. When it is full, all others go to the right, and the difference can be read off.',
        'The two sides can change their names without changing the difference. So let the first container always stand on the left, which saves half of the work.',
      ],
      right: 'Every way to choose n containers that include the first one comes up exactly once. A way without the first one is the same way with the sides exchanged. What the right side has is always the total minus the left side, so both sums are known.',
      use: 'Up to about 26 containers, or to check a quicker way.',
      views: { off: { type: 'row', label: 'grams off the plan', index: false }, sides: { type: 'map', label: 'sum of each side' } },
      *steps({ off }) {
        const n = off.length / 2, total = add(off)
        let best = Infinity, kept = null
        yield { at: 'begin', say: `All together are off by ${text(total)}. The first container, ${text(off[0])}, always stands on the left.`, vars: { total, best: '–' }, off: { cells: off, tone: { good: [0] } }, sides: { pairs: [['left', off[0]], ['right', '']] } }
        for (const left of splits(n)) {
          const right = range(0, 2 * n).filter((i) => !left.includes(i)), sum = add(left.map((i) => off[i])), tilt = Math.abs(total - 2 * sum), better = tilt < best
          if (better) { best = tilt; kept = [left, right] }
          yield { at: [...(n > 1 ? ['place'] : []), 'full', ...(better ? ['better'] : [])], say: `${n > 1 ? `${sumOf(left.map((i) => off[i]))} = ${text(sum)}` : text(sum)} on the left leaves ${text(total - sum)} for the right. The difference is ${tilt}${better ? ', the best so far.' : '.'}`, vars: { total, best }, off: { cells: off, tone: { good: left, pair: right } }, sides: { pairs: [['left', sum], ['right', total - sum]], tone: better ? { good: ['left', 'right'] } : {} } }
        }
        yield { at: 'end', say: `All ways are tried. The smallest difference is ${best}.`, vars: { total, best }, off: { cells: off, tone: { good: kept[0], pair: kept[1] } }, sides: { pairs: [['left', add(kept[0].map((i) => off[i]))], ['right', add(kept[1].map((i) => off[i]))]] } }
        return best
      },
      code: {
        python: `
def smallest_tilt(off):
    n, total = len(off) // 2, sum(off)
    best = float("inf")

    def place(i, room, left):
        nonlocal best
        if room == 0:
            tilt = abs(total - 2 * left)         #@ full
            if tilt < best:
                best = tilt                      #@ better
            return
        if len(off) - i < room:
            return
        place(i + 1, room - 1, left + off[i])    #@ place
        place(i + 1, room, left)                 #@ place

    place(1, n - 1, off[0])                      #@ begin
    return best                                  #@ end
`,
        js: `
function smallestTilt(off) {
  const n = off.length / 2, total = off.reduce((a, b) => a + b, 0);
  let best = Infinity;

  function place(i, room, left) {
    if (room === 0) {
      const tilt = Math.abs(total - 2 * left);   //@ full
      if (tilt < best) best = tilt;              //@ better
      return;
    }
    if (off.length - i < room) return;
    place(i + 1, room - 1, left + off[i]);       //@ place
    place(i + 1, room, left);                    //@ place
  }

  place(1, n - 1, off[0]);                       //@ begin
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] off;
  static int total, best;

  static int smallestTilt(int[] numbers) {
    off = numbers;
    total = 0;
    best = Integer.MAX_VALUE;
    for (int x : off) total += x;
    place(1, off.length / 2 - 1, off[0]);          //@ begin
    return best;                                   //@ end
  }

  static void place(int i, int room, int left) {
    if (room == 0) {
      int tilt = Math.abs(total - 2 * left);       //@ full
      if (tilt < best) best = tilt;                //@ better
      return;
    }
    if (off.length - i < room) return;
    place(i + 1, room - 1, left + off[i]);         //@ place
    place(i + 1, room, left);                      //@ place
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

void place(const vector<int>& off, int total, int& best, int i, int room, int left) {
  if (room == 0) {
    int tilt = abs(total - 2 * left);                       //@ full
    if (tilt < best) best = tilt;                           //@ better
    return;
  }
  if ((int)off.size() - i < room) return;
  place(off, total, best, i + 1, room - 1, left + off[i]);  //@ place
  place(off, total, best, i + 1, room, left);               //@ place
}

int smallestTilt(const vector<int>& off) {
  int total = 0, best = INT_MAX, n = off.size() / 2;
  for (int x : off) total += x;
  place(off, total, best, 1, n - 1, off[0]);                //@ begin
  return best;                                              //@ end
}
`,
      },
    },
    {
      id: 'halves-by-count',
      name: 'Two halves, sorted by how many they take',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each half of n containers has 2ⁿ selections. Sorting their sums and searching a partner for each one costs about n steps per sum, some 10 million for n = 18 in place of 4.5 billion.',
      growth: false,
      idea: [
        'Cut the list into two halves. Whatever stands on the left side of the ferry is a selection of the first half together with a selection of the second half.',
        'The rule about the number ties them together: if the first half gives k containers, the second one has to give exactly n − k. So put the sums of each half into lists, one list for every number of containers.',
        'For each sum `a` of k containers look into the list of n − k for a partner that brings both together to half of the total. In a sorted list binary search finds the first one that reaches the half. Only this one and the one before it can be the nearest.',
      ],
      right: 'Every allowed split has some k, and its two parts stand in the lists for k and n − k. Each pair from these lists has n containers, and none is in both, because the halves have none in common. So the pairs are exactly the allowed splits, and for each `a` the nearest partner is looked at.',
      use: 'When you need the nearest partner for single sums, or for many different goals with the same containers.',
      views: { first: { type: 'grid', look: 'table', label: 'first half: sums of 0, 1, 2 … containers' }, second: { type: 'grid', look: 'table', label: 'second half: sums of 0, 1, 2 … containers' } },
      *steps({ off }) {
        const n = off.length / 2, total = add(off)
        const listsOf = (half) => { const lists = range(0, n + 1).map(() => []); for (let m = 0; m < 1 << half.length; m++) { const part = half.filter((_, i) => m >> i & 1); lists[part.length].push(add(part)) } return lists.map((l) => l.sort((a, b) => a - b)) }
        const first = listsOf(off.slice(0, n)), second = listsOf(off.slice(n)), wide = width(first)
        let best = Infinity
        const draw = (a = {}, b = {}) => ({ first: { ...tableOf(first, n + 1, wide), tone: a }, second: { ...tableOf(second, n + 1, wide), tone: b } })
        yield { at: 'lists', say: `The first half is ${off.slice(0, n).map(text).join(', ')}, the second ${off.slice(n).map(text).join(', ')}. Row k holds the sums of k containers, in order.`, vars: { total, best: '–' }, ...draw() }
        yield { at: 'lists', say: `Each side needs ${some(n)}. So row 0 above goes with row ${n} below, row 1 with row ${n - 1}, and so on.`, vars: { total, best: '–' }, ...draw({ pair: [[0, 0]] }, { pair: [[n, 0]] }) }
        for (let k = 0; k <= n; k++) {
          const partners = second[n - k]
          for (let i = 0; i < first[k].length; i++) {
            const a = first[k][i]
            const ran = new Set()
            let at = 0, high = partners.length
            while (at < high) { const mid = (at + high) >> 1; if (2 * (a + partners[mid]) >= total) { high = mid; ran.add('down') } else { at = mid + 1; ran.add('up') } }
            const near = [at - 1, at].filter((j) => j >= 0 && j < partners.length), tilts = near.map((j) => Math.abs(total - 2 * (a + partners[j]))), tilt = Math.min(...tilts), pick = near[tilts.indexOf(tilt)], better = tilt < best
            best = Math.min(best, tilt)
            yield { at: ['search', ...ran, 'weigh'], say: `${text(a)} from ${some(k)} ${total % 2 ? `should get near ${text(total / 2)}` : `needs ${text(total / 2 - a)} to reach ${text(total / 2)}`}. Nearest in row ${n - k} is ${text(partners[pick])}: difference ${tilt}${better ? ', the best so far.' : '.'}`, vars: { k, total, best }, ...draw({ now: [[k, i]] }, { pair: near.filter((j) => j !== pick).map((j) => [n - k, j]), [better ? 'good' : 'now']: [[n - k, pick]] }) }
          }
        }
        yield { at: 'end', say: `Every sum of the first half has met its nearest partner. The smallest difference is ${best}.`, vars: { total, best }, ...draw() }
        return best
      },
      code: {
        python: `
def smallest_tilt(off):
    n, total = len(off) // 2, sum(off)
    first = sums_by_count(off[:n])                     #@ lists
    second = sums_by_count(off[n:])                    #@ lists
    best = float("inf")
    for k in range(n + 1):
        partners = second[n - k]
        for a in first[k]:
            low, high = 0, len(partners)               #@ search
            while low < high:                          #@ search
                mid = (low + high) // 2                #@ search
                if 2 * (a + partners[mid]) >= total:   #@ search
                    high = mid                         #@ down
                else:
                    low = mid + 1                      #@ up
            for b in partners[max(low - 1, 0):low + 1]:
                best = min(best, abs(total - 2 * (a + b)))  #@ weigh
    return best                                        #@ end


def sums_by_count(half):
    lists = [[] for _ in range(len(half) + 1)]

    def choose(i, count, total):
        if i == len(half):
            lists[count].append(total)
            return
        choose(i + 1, count, total)
        choose(i + 1, count + 1, total + half[i])

    choose(0, 0, 0)
    for sums in lists:
        sums.sort()
    return lists
`,
        js: `
function smallestTilt(off) {
  const n = off.length / 2, total = off.reduce((a, b) => a + b, 0);
  const first = sumsByCount(off.slice(0, n));          //@ lists
  const second = sumsByCount(off.slice(n));            //@ lists
  let best = Infinity;
  for (let k = 0; k <= n; k++) {
    const partners = second[n - k];
    for (const a of first[k]) {
      let low = 0, high = partners.length;             //@ search
      while (low < high) {                             //@ search
        const mid = (low + high) >> 1;                 //@ search
        if (2 * (a + partners[mid]) >= total) high = mid;  //@ search down
        else low = mid + 1;                            //@ up
      }
      for (let j = Math.max(low - 1, 0); j <= low && j < partners.length; j++) {
        best = Math.min(best, Math.abs(total - 2 * (a + partners[j])));  //@ weigh
      }
    }
  }
  return best;                                         //@ end
}

function sumsByCount(half) {
  const lists = Array.from({ length: half.length + 1 }, () => []);
  function choose(i, count, sum) {
    if (i === half.length) {
      lists[count].push(sum);
      return;
    }
    choose(i + 1, count, sum);
    choose(i + 1, count + 1, sum + half[i]);
  }
  choose(0, 0, 0);
  return lists.map((sums) => Int32Array.from(sums).sort());
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestTilt(int[] off) {
    int n = off.length / 2, total = 0, best = Integer.MAX_VALUE;
    for (int x : off) total += x;
    int[][] first = sumsByCount(Arrays.copyOfRange(off, 0, n));         //@ lists
    int[][] second = sumsByCount(Arrays.copyOfRange(off, n, 2 * n));    //@ lists
    for (int k = 0; k <= n; k++) {
      int[] partners = second[n - k];
      for (int a : first[k]) {
        int low = 0, high = partners.length;                            //@ search
        while (low < high) {                                            //@ search
          int mid = (low + high) / 2;                                   //@ search
          if (2 * (a + partners[mid]) >= total) high = mid;             //@ search down
          else low = mid + 1;                                           //@ up
        }
        for (int j = Math.max(low - 1, 0); j <= low && j < partners.length; j++) {
          best = Math.min(best, Math.abs(total - 2 * (a + partners[j])));  //@ weigh
        }
      }
    }
    return best;                                                        //@ end
  }

  static int[][] sumsByCount(int[] half) {
    int n = half.length;
    int[] sum = new int[1 << n], used = new int[n + 1];
    for (int mask = 0; mask < 1 << n; mask++) used[Integer.bitCount(mask)]++;
    int[][] lists = new int[n + 1][];
    for (int k = 0; k <= n; k++) lists[k] = new int[used[k]];
    for (int mask = 0; mask < 1 << n; mask++) {
      int last = Integer.numberOfTrailingZeros(mask);
      if (mask > 0) sum[mask] = sum[mask & (mask - 1)] + half[last];
      int k = Integer.bitCount(mask);
      lists[k][--used[k]] = sum[mask];
    }
    for (int[] sums : lists) Arrays.sort(sums);
    return lists;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

using Lists = vector<vector<int>>;

void choose(const vector<int>& half, size_t i, int count, int sum, Lists& lists) {
  if (i == half.size()) {
    lists[count].push_back(sum);
    return;
  }
  choose(half, i + 1, count, sum, lists);
  choose(half, i + 1, count + 1, sum + half[i], lists);
}

Lists sumsByCount(const vector<int>& half) {
  Lists lists(half.size() + 1);
  choose(half, 0, 0, 0, lists);
  for (auto& sums : lists) sort(sums.begin(), sums.end());
  return lists;
}

int smallestTilt(const vector<int>& off) {
  const int n = off.size() / 2;
  int total = 0, best = INT_MAX;
  for (int x : off) total += x;
  auto first = sumsByCount({off.begin(), off.begin() + n});     //@ lists
  auto second = sumsByCount({off.begin() + n, off.end()});      //@ lists
  for (int k = 0; k <= n; k++) {
    const vector<int>& partners = second[n - k];
    for (int a : first[k]) {
      int low = 0, high = partners.size();                      //@ search
      while (low < high) {                                      //@ search
        int mid = (low + high) / 2;                             //@ search
        if (2 * (a + partners[mid]) >= total) high = mid;       //@ search down
        else low = mid + 1;                                     //@ up
      }
      for (int j = max(low - 1, 0); j <= low && j < (int)partners.size(); j++) {
        best = min(best, abs(total - 2 * (a + partners[j])));   //@ weigh
      }
    }
  }
  return best;                                                  //@ end
}
`,
      },
    },
    {
      id: 'merge-and-walk',
      name: 'Grow the lists in order, then walk them',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'A new container doubles the number of sums, and merging costs one step per sum: 2 + 4 + 8 + … + 2ⁿ, less than 2 · 2ⁿ for each half. The walks at the end read every sum once more.',
      growth: false,
      idea: [
        'The lists need not be sorted afterwards, they can grow in order. When a container comes, the new row k consists of the old row k and of the old row k − 1 with the new weight added. Both are in order already, so they are merged like two sorted piles of cards.',
        'Then join row k of the first half with row n − k of the second. One pointer starts at the smallest sum of the first list, the other one at the largest sum of the second.',
        'If both together are below half of the total, the left one moves up. If they are above, the right one moves down. Every pair that is passed over would have been further away.',
      ],
      right: 'Say `a + b` is below the half, and b is the largest partner that is left. Then a gets nowhere closer with any other partner, so it is done and its pointer moves on. Above the half the same holds for b with the smallest a that is left. So the closest pair is never skipped, and together the rows k and n − k hold every allowed split.',
      use: 'The usual choice for 30 to 40 numbers. If you don’t want to write the merge, sort the rows, that costs only a little more.',
      views: { off: { type: 'row', label: 'grams off the plan', index: false }, first: { type: 'grid', look: 'table', label: 'first half: sums of 0, 1, 2 … containers' }, second: { type: 'grid', look: 'table', label: 'second half: sums of 0, 1, 2 … containers' } },
      *steps({ off }) {
        const n = off.length / 2, total = add(off), first = [[0]], second = [[0]]
        const wide = range(0, n).reduce((c, i) => Math.max(c, Math.round(range(0, i).reduce((p, j) => p * (n - j) / (j + 1), 1))), 1)
        const halves = { 'first half': [0, n - 1, 'kept'], 'second half': [n, 2 * n - 1, 'kept'] }
        const draw = (cells = {}, a = {}, b = {}) => ({ off: { cells: off, span: halves, tone: cells }, first: { ...tableOf(first, n + 1, wide), tone: a }, second: { ...tableOf(second, n + 1, wide), tone: b } })
        let best = Infinity
        yield { at: 'lists', say: `Each side takes ${some(n)}. Cut the list in two. Without any container there is one sum, 0, in row 0.`, vars: { total }, ...draw() }
        for (const [lists, start, name] of [[first, 0, 'first'], [second, n, 'second']]) {
          for (let i = start; i < start + n; i++) {
            const x = off[i], fresh = []
            lists.push([])
            for (let k = lists.length - 1; k > 0; k--) {
              const stay = lists[k], more = lists[k - 1], all = []
              let p = 0, q = 0
              while (p < stay.length || q < more.length) {
                if (q === more.length || (p < stay.length && stay[p] <= more[q] + x)) all.push(stay[p++])
                else { fresh.push([k, all.length]); all.push(more[q++] + x) }
              }
              lists[k] = all
            }
            const say = i === start ? `${text(x)} joins the ${name} half: row 0 with ${text(x)} added becomes row 1.` : `${text(x)} comes: each row goes one down with ${text(x)} added and is merged with the row there. ${some(fresh.length, 'sum')} are new.`
            yield { at: ['grow', 'merge'], say, vars: { total }, ...draw({ now: [i], kept: range(start, i) }, name === 'first' ? { good: fresh } : {}, name === 'second' ? { good: fresh } : {}) }
          }
        }
        for (let k = 0; k <= n; k++) {
          const a = first[k], b = second[n - k]
          let i = 0, j = b.length - 1, fresh = true
          while (i < a.length && j >= 0) {
            const sum = a[i] + b[j], tilt = 2 * sum - total, better = Math.abs(tilt) < best
            best = Math.min(best, Math.abs(tilt))
            const last = tilt < 0 ? i + 1 === a.length : j === 0
            yield { at: [...(fresh ? ['rows'] : []), 'weigh', tilt < 0 ? 'more' : 'less'], say: `${fresh ? `${k} from the first half, ${n - k} from the second. ` : ''}${text(a[i])} and ${text(b[j])} make ${text(sum)} against ${text(total - sum)}: difference ${Math.abs(tilt)}${better ? ', the best so far' : ''}. ${last ? 'These rows are done.' : tilt < 0 ? 'Too little, so a larger one above.' : tilt > 0 ? 'Too much, so a smaller one below.' : 'Nothing can beat that.'}`, vars: { k, total, best }, ...draw({}, { pair: range(i + 1, a.length).map((c) => [k, c]), gone: range(0, i).map((c) => [k, c]), [better ? 'good' : 'now']: [[k, i]] }, { pair: range(0, j).map((c) => [n - k, c]), gone: range(j + 1, b.length).map((c) => [n - k, c]), [better ? 'good' : 'now']: [[n - k, j]] }) }
            fresh = false
            if (tilt < 0) i++
            else j--
          }
        }
        const left = splits(n).find((p) => Math.abs(total - 2 * add(p.map((i) => off[i]))) === best)
        yield { at: 'end', say: `All rows are joined. The smallest difference is ${best}, for example with ${sumOf(left.map((i) => off[i]))} on one side.`, vars: { total, best }, ...draw({ good: left, pair: range(0, 2 * n).filter((i) => !left.includes(i)) }) }
        return best
      },
      code: {
        python: `
def smallest_tilt(off):
    n, total = len(off) // 2, sum(off)
    first = sums_by_count(off[:n])                  #@ lists
    second = sums_by_count(off[n:])                 #@ lists
    best = float("inf")
    for k in range(n + 1):
        a, b = first[k], second[n - k]              #@ rows
        i, j = 0, len(b) - 1                        #@ rows
        while i < len(a) and j >= 0:
            tilt = 2 * (a[i] + b[j]) - total        #@ weigh
            best = min(best, abs(tilt))             #@ weigh
            if tilt < 0:
                i += 1                              #@ more
            else:
                j -= 1                              #@ less
    return best                                     #@ end


def sums_by_count(half):
    lists = [[0]]
    for x in half:
        lists.append([])                            #@ grow
        for k in range(len(lists) - 1, 0, -1):      #@ grow
            lists[k] = merged(lists[k], lists[k - 1], x)  #@ grow
    return lists


def merged(stay, more, x):
    result, p, q = [], 0, 0                         #@ merge
    while p < len(stay) or q < len(more):           #@ merge
        if q == len(more) or (p < len(stay) and stay[p] <= more[q] + x):  #@ merge
            result.append(stay[p])
            p += 1
        else:
            result.append(more[q] + x)              #@ merge
            q += 1                                  #@ merge
    return result                                   #@ merge
`,
        js: `
function smallestTilt(off) {
  const n = off.length / 2, total = off.reduce((a, b) => a + b, 0);
  const first = sumsByCount(off.slice(0, n));         //@ lists
  const second = sumsByCount(off.slice(n));           //@ lists
  let best = Infinity;
  for (let k = 0; k <= n; k++) {
    const a = first[k], b = second[n - k];            //@ rows
    let i = 0, j = b.length - 1;                      //@ rows
    while (i < a.length && j >= 0) {
      const tilt = 2 * (a[i] + b[j]) - total;         //@ weigh
      best = Math.min(best, Math.abs(tilt));          //@ weigh
      if (tilt < 0) i++;                              //@ more
      else j--;                                       //@ less
    }
  }
  return best;                                        //@ end
}

function sumsByCount(half) {
  const lists = [[0]];
  for (const x of half) {
    lists.push([]);                                   //@ grow
    for (let k = lists.length - 1; k > 0; k--) {      //@ grow
      lists[k] = merged(lists[k], lists[k - 1], x);   //@ grow
    }
  }
  return lists;
}

function merged(stay, more, x) {
  const result = [];                                  //@ merge
  let p = 0, q = 0;                                   //@ merge
  while (p < stay.length || q < more.length) {        //@ merge
    if (q === more.length || (p < stay.length && stay[p] <= more[q] + x)) {  //@ merge
      result.push(stay[p++]);
    } else {
      result.push(more[q++] + x);                     //@ merge
    }
  }
  return result;                                      //@ merge
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestTilt(int[] off) {
    int n = off.length / 2, total = 0, best = Integer.MAX_VALUE;
    for (int x : off) total += x;
    List<int[]> first = sumsByCount(off, 0, n);         //@ lists
    List<int[]> second = sumsByCount(off, n, 2 * n);    //@ lists
    for (int k = 0; k <= n; k++) {
      int[] a = first.get(k), b = second.get(n - k);    //@ rows
      int i = 0, j = b.length - 1;                      //@ rows
      while (i < a.length && j >= 0) {
        int tilt = 2 * (a[i] + b[j]) - total;           //@ weigh
        best = Math.min(best, Math.abs(tilt));          //@ weigh
        if (tilt < 0) i++;                              //@ more
        else j--;                                       //@ less
      }
    }
    return best;                                        //@ end
  }

  static List<int[]> sumsByCount(int[] off, int start, int end) {
    List<int[]> lists = new ArrayList<>();
    lists.add(new int[] {0});
    for (int i = start; i < end; i++) {
      lists.add(new int[0]);                            //@ grow
      for (int k = lists.size() - 1; k > 0; k--) {      //@ grow
        lists.set(k, merged(lists.get(k), lists.get(k - 1), off[i]));  //@ grow
      }
    }
    return lists;
  }

  static int[] merged(int[] stay, int[] more, int x) {
    int[] result = new int[stay.length + more.length];  //@ merge
    int p = 0, q = 0;                                   //@ merge
    while (p < stay.length || q < more.length) {        //@ merge
      if (q == more.length || (p < stay.length && stay[p] <= more[q] + x)) {  //@ merge
        result[p + q] = stay[p];
        p++;
      } else {
        result[p + q] = more[q] + x;                    //@ merge
        q++;                                            //@ merge
      }
    }
    return result;                                      //@ merge
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> merged(const vector<int>& stay, const vector<int>& more, int x) {
  vector<int> result;                                 //@ merge
  result.reserve(stay.size() + more.size());          //@ merge
  size_t p = 0, q = 0;                                //@ merge
  while (p < stay.size() || q < more.size()) {        //@ merge
    if (q == more.size() || (p < stay.size() && stay[p] <= more[q] + x)) {  //@ merge
      result.push_back(stay[p++]);
    } else {
      result.push_back(more[q++] + x);                //@ merge
    }
  }
  return result;                                      //@ merge
}

vector<vector<int>> sumsByCount(const vector<int>& off, int start, int end) {
  vector<vector<int>> lists = {{0}};
  for (int i = start; i < end; i++) {
    lists.push_back({});                              //@ grow
    for (int k = (int)lists.size() - 1; k > 0; k--) { //@ grow
      lists[k] = merged(lists[k], lists[k - 1], off[i]);  //@ grow
    }
  }
  return lists;
}

int smallestTilt(const vector<int>& off) {
  const int n = off.size() / 2;
  int total = 0, best = INT_MAX;
  for (int x : off) total += x;
  auto first = sumsByCount(off, 0, n);                //@ lists
  auto second = sumsByCount(off, n, 2 * n);           //@ lists
  for (int k = 0; k <= n; k++) {
    const vector<int>&a = first[k], &b = second[n - k];  //@ rows
    int i = 0, j = (int)b.size() - 1;                 //@ rows
    while (i < (int)a.size() && j >= 0) {
      int tilt = 2 * (a[i] + b[j]) - total;           //@ weigh
      best = min(best, abs(tilt));                    //@ weigh
      if (tilt < 0) i++;                              //@ more
      else j--;                                       //@ less
    }
  }
  return best;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the next heaviest on the lighter side',
      js: `
function smallestTilt(off) {
  const n = off.length / 2;
  let left = 0, right = 0, inLeft = 0, inRight = 0;
  for (const x of [...off].sort((a, b) => b - a)) {
    if (inRight === n || (inLeft < n && left <= right)) {
      left += x;
      inLeft++;
    } else {
      right += x;
      inRight++;
    }
  }
  return Math.abs(left - right);
}
`,
    },
    {
      name: 'Forgets that both sides take the same number',
      js: `
function smallestTilt(off) {
  const n = off.length / 2, total = off.reduce((a, b) => a + b, 0);
  const sums = (half) => half.reduce((all, x) => all.concat(all.map((s) => s + x)), [0]).sort((a, b) => a - b);
  const a = sums(off.slice(0, n)), b = sums(off.slice(n));
  let best = Infinity, i = 0, j = b.length - 1;
  while (i < a.length && j >= 0) {
    const tilt = 2 * (a[i] + b[j]) - total;
    best = Math.min(best, Math.abs(tilt));
    if (tilt < 0) i++;
    else j--;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the same number from both halves',
      js: `
function smallestTilt(off) {
  const n = off.length / 2, k = n >> 1, total = off.reduce((a, b) => a + b, 0);
  const sums = (half, count) => {
    const all = [];
    const go = (i, left, sum) => {
      if (left === 0) all.push(sum);
      else if (half.length - i >= left) {
        go(i + 1, left - 1, sum + half[i]);
        go(i + 1, left, sum);
      }
    };
    go(0, count, 0);
    return all.sort((a, b) => a - b);
  };
  const a = sums(off.slice(0, n), k), b = sums(off.slice(n), n - k);
  let best = Infinity, i = 0, j = b.length - 1;
  while (i < a.length && j >= 0) {
    const tilt = 2 * (a[i] + b[j]) - total;
    best = Math.min(best, Math.abs(tilt));
    if (tilt < 0) i++;
    else j--;
  }
  return best;
}
`,
    },
    {
      name: 'Takes one of each two neighbours',
      js: `
function smallestTilt(off) {
  const sorted = [...off].sort((a, b) => a - b);
  let tilts = new Set([0]);
  for (let i = 0; i < sorted.length; i += 2) {
    const more = sorted[i + 1] - sorted[i], next = new Set();
    for (const t of tilts) {
      next.add(Math.abs(t - more));
      next.add(t + more);
    }
    tilts = next;
  }
  let best = Infinity;
  for (const t of tilts) best = Math.min(best, t);
  return best;
}
`,
    },
    {
      name: 'Gives up when a side is above the half',
      js: `
function smallestTilt(off) {
  const n = off.length / 2, total = off.reduce((a, b) => a + b, 0);
  let best = Math.abs(total);
  const place = (i, room, left) => {
    if (room === 0) {
      best = Math.min(best, Math.abs(total - 2 * left));
      return;
    }
    if (off.length - i < room || 2 * left > total) return;
    place(i + 1, room - 1, left + off[i]);
    place(i + 1, room, left);
  };
  place(0, n, 0);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dealing them out by weight', text: 'The next heaviest one always to the lighter side sounds fair, and it is often close. But the last ones cannot repair what the first ones have spoilt, and a side may be full too early.', wrong: 'Puts the next heaviest on the lighter side', shows: { off: [-1, 9, 0, 1, 8, -3] } },
    { title: 'Losing the number of containers', text: 'With one list of all sums per half you also join selections that do not add up to n containers. Keep one list for each number, and join k only with n − k.', wrong: 'Forgets that both sides take the same number', shows: { off: [3, 1, 1, 5] } },
    { title: 'Half from here, half from there', text: 'The halves of the list are only a trick to save work, they have no meaning for the ferry. All of the first half may stand on one side. Try every k from 0 to n.', wrong: 'Takes the same number from both halves', shows: { off: [-1, 1, -3, 3] } },
    { title: 'Cutting off as if all were positive', text: 'A side that is too heavy now can become lighter again, because numbers may be negative. So nothing can be cut off while the side is not full.', wrong: 'Gives up when a side is above the half', shows: { off: [-5, -1, -9, -4, -2, -7] } },
  ],
  questions: [
    { q: 'Is it enough to try only half of the values for k?', a: 'Yes. If k containers of the first half stand on the left, n − k of them stand on the right. Exchanging the sides turns one case into the other, so k from 0 up to n / 2 covers everything.' },
    { q: 'How do I find out which containers stand where?', a: 'Store a number next to each sum whose bits say which containers are in it. Merge them along with the sums. At the best pair both numbers together give the answer.' },
    { q: 'Why not a table of all reachable sums?', a: 'For small weights that is the better way. Here a side can have any sum between −180 million and 180 million, for each of 19 possible numbers of containers. The lists hold only half a million sums.' },
    { q: 'What if the sides may take different numbers?', a: 'Then the rows are not needed: one sorted list of all sums for each half, and one walk with two pointers. That is the easier problem, and its answer can be smaller.' },
  ],
  related: ['reach-a-sum-with-forty-numbers', 'split-into-two-equal-sums', 'four-numbers-with-given-sum', 'pair-sum-in-a-sorted-list'],
}
