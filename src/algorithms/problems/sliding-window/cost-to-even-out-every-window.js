const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (list) => [...list].sort((a, b) => a - b)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const turnsOf = (n) => `${n} ${n === 1 ? 'turn' : 'turns'}`
const platformsOf = (n) => `${n} ${n === 1 ? 'platform' : 'platforms'}`
const shown = (list) => (list.length > 9 ? `${list.slice(0, 8).join(', ')}, …` : list.join(', '))
// Heaps of [height, place]. `before` says who stands nearer to the top.
const larger = (a, b) => a[0] > b[0], smaller = (a, b) => a[0] < b[0]
function put(heap, entry, before) {
  let i = heap.push(entry) - 1
  while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function take(heap, before) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 4021,
  title: 'Cost to even out every window',
  also: ['minimum cost to make every window equal', 'sliding window cost', 'moves to make all elements of each subarray of size k equal'],
  level: 'hard',
  sections: ['heaps', 'sorting'],
  parts: { 'sliding-window': 'counts-in-a-window', heaps: 'median', sorting: 'k-th-largest' },
  tags: ['sliding window', 'two heaps', 'heap', 'fenwick tree', 'sorting'],
  topics: ['heaps', 'sorting', 'fenwick-trees'],
  about: 'For each stretch of k neighbours, find the least total of steps up and down that makes all its values equal.',

  task: [
    'The floor of a stage is a row of platforms. Each has a crank, and one turn moves its platform up or down by 1. The list `heights` says how high they stand now.',
    'For a dance, `k` platforms side by side have to be level, at any height. Nobody knows yet where the dance will take place. So return for every group of `k` neighbours the fewest turns that bring them all to one height. The first number belongs to the first `k` platforms, and each next one to the group that begins one platform further right.',
    'These are only plans. Every group is counted from the heights in the list, no platform has been moved before.',
  ],
  call: {
    name: 'levelCosts',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the platforms', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Platforms for the dance k', min: 1, max: 100000, most: 10 },
    },
    gives: 'long[]',
    valid: ({ heights, k }) => (k > heights.length ? `Platforms for the dance k: the row has only ${platformsOf(heights.length)}, so k can be ${heights.length} at most.` : undefined),
  },
  examples: [
    { in: { heights: [4, 9, 5, 5, 12, 1, 6], k: 3 }, out: [5, 4, 7, 11, 11], why: 'For 4, 9, 5 the best height is 5: one turn for the 4, four turns for the 9. Their average is 6, and that would take 2 + 3 + 1 = 6 turns.' },
    { in: { heights: [3, 8, 1, 10], k: 4 }, out: [14], why: 'Any height from 3 to 8 is equally good. At 5, for example, the turns are 2 + 3 + 4 + 5 = 14.' },
    { in: { heights: [7, 2], k: 1 }, out: [0, 0], why: 'A single platform is always level.' },
  ],
  limits: [
    { is: '1 to 100,000 platforms, k from 1 to their number', so: 'Two neighbouring groups of 50,000 share all but one platform. Sorting each group anew throws that away.', met: ({ heights, k }) => heights.length === 100000 && k === 50000 },
    { is: 'Each height from 0 to 1,000,000,000', so: 'A group can need 50,000,000,000,000 turns. That does not fit into 32 bits.' },
  ],
  hints: [
    'Sort one group and put its lowest platform together with its highest. Whatever the common height will be, how many turns do these two need at least?',
    'With a height in the middle every such pair gets away with its least. So the cost is the sum of the upper half without the sum of the lower half. What changes in the two halves when the group moves on by one?',
    'Two heaps hold the border between the halves, two numbers hold the sums. A platform that leaves may lie deep inside a heap. What can be settled at once, and what can wait?',
  ],
  asks: {
    views: { heights: { type: 'row', label: 'heights now' }, costs: { type: 'row', label: 'fewest turns for each group', index: false } },
    *steps({ heights, k }) {
      const all = [5, 4, 7, 11, 11, 7]
      const draw = (say, tone = {}, start, done = 0, cells = heights) => ({ say, heights: { cells, tone, span: start === undefined ? {} : { dance: [start, start + k - 1] } }, costs: { cells: range(0, 5).map((i) => (i < done ? all[i] : null)), tone: { good: done ? [done - 1] : [] } } })
      yield draw('Seven platforms. A dance needs three neighbours at the same height.')
      yield draw('The first group stands at 4, 9 and 5. Let us try some heights.', { now: [0, 1, 2] }, 0)
      yield draw('All at 6, their average: 2 turns, 3 turns and 1 turn. That makes 6.', { bad: [0, 1, 2] }, 0, 0, [6, 6, 6, ...heights.slice(3)])
      yield draw('All at 5: 1 turn, 4 turns and none. That makes 5, and no height needs fewer.', { good: [0, 1, 2] }, 0, 1, [5, 5, 5, ...heights.slice(3)])
      yield draw('For the next group the 9 stands at 9 again, nothing was really moved. Here the fewest is 4.', { now: [1, 2, 3] }, 1, 2)
      yield draw('There are five groups, so return five numbers.', { now: [4, 5, 6] }, 4, 5)
    },
  },
  hidden: [
    { name: 'One platform', in: { heights: [5], k: 1 }, breaks: 'Reading the top of a half that is empty. With one platform there is no upper half.' },
    { name: 'An even group', in: { heights: [1, 2, 9, 10], k: 4 }, breaks: 'Leaving out one middle height although there are two. Both belong to a half here.', catches: ['Leaves a middle one out of an even group'] },
    { name: 'One stands far above the others', in: { heights: [1, 1, 1, 1, 100], k: 5 }, breaks: 'Going to the average, or halfway to the highest. Four platforms would have to move because of one.', catches: ['Goes to the average', 'Goes halfway between lowest and highest'] },
    { name: 'Level already', in: { heights: [6, 6, 6, 6], k: 2 }, breaks: 'Equal heights that are mixed up when one of them leaves. Nothing has to be turned at all.' },
    { name: 'The lowest one leaves', in: { heights: [1, 5, 6, 7, 8], k: 4 }, breaks: 'Sums that still hold a height that has left. The 1 lies deep in its heap when it goes.', catches: ['Settles the sums only at the top of a heap'] },
    { name: 'Falling heights', in: { heights: [9, 7, 4, 2, 1], k: 3 }, breaks: 'Using the heights of the last plan for the next one. Each group starts from the list.', catches: ['Really moves the platforms'] },
    { name: 'Middle place, not the middle height', in: { heights: [2, 9, 3, 8, 1], k: 3 }, breaks: 'Going to the height of the platform in the middle of the group, without sorting.', catches: ['Goes to the platform in the middle'] },
    { name: 'Highest and lowest', in: { heights: [0, 1000000000, 0, 1000000000, 0, 1000000000], k: 6 }, breaks: 'A total in 32 bits. Three pairs need 3,000,000,000 turns.', catches: ['Keeps the total in 32 bits'] },
    { name: 'Largest size, groups of three', size: 100000, make: (r, n) => ({ heights: r.ints(n, 0, 1000000000), k: 3 }), breaks: 'Small slips that need many groups: the border between the halves moves at almost every step.', catches: ['Settles the sums only at the top of a heap', 'Goes to the platform in the middle'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sorting 50,000 heights again for each of the 50,001 groups.', catches: ['sort-each-group', 'Keeps the total in 32 bits'] },
    { name: 'Largest size, rising', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => i * 10000), k: (n >> 1) - 1 }), want: ({ heights, k }) => { const half = (k - 1) / 2; return Array(heights.length - k + 1).fill(half * (half + 1) * 10000) }, breaks: 'Sorting anew, and heaps full of old entries: what leaves is always the lowest one, farthest from the top.', catches: ['sort-each-group', 'Keeps the total in 32 bits'] },
    { name: 'Largest size, one group', size: 100000, make: (r, n) => ({ heights: r.shuffle(range(0, n).map((i) => (i % 2 ? 1000000000 : 0))), k: n }), want: ({ k }) => [(k / 2) * 1000000000], breaks: 'A total in 32 bits. This is the largest there can be: 50,000 pairs of lowest and highest.', catches: ['Keeps the total in 32 bits'] },
  ],
  random: (r, n = r.int(1, 9)) => (n > 10 ? { heights: r.ints(n, 0, 1000000000), k: n >> 1 } : { heights: r.ints(n, 0, r.pick([3, 12, 20])), k: r.int(1, n) }),
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => ((i * 7919) % 1000003) * 997), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'sort-each-group',
      name: 'Sort every group and pair its ends',
      time: 'O(n · k log k)', space: 'O(k)', growth: false,
      cost: 'There are n − k + 1 groups, and sorting one takes about k log k comparisons. Nothing of the last group is used for the next.',
      idea: [
        'Sort the heights of a group. Pair the lowest with the highest, the second lowest with the second highest, and so on to the middle. With an odd `k` one platform is left over.',
        'Add up the differences of the pairs. That is the fewest turns, and the common height never has to be worked out.',
      ],
      right: [
        'Two platforms that meet at one height need at least as many turns as they are apart, wherever they meet. So no plan is cheaper than the sum of all pair differences.',
        'That sum can be reached: take the height in the middle of the sorted group. It lies between the two platforms of every pair, so each pair needs just its difference, and the one left over stands right already.',
      ],
      use: 'For a few groups or small ones. The rule with the pairs is what the two quick ways build on.',
      views: { heights: { type: 'row', label: 'heights' }, group: { type: 'row', label: 'the group, sorted', index: false }, costs: { type: 'row', label: 'fewest turns', index: false } },
      *steps({ heights, k }) {
        const costs = []
        yield { at: 'begin', say: `${heights.length - k + 1 === 1 ? 'There is one group' : `There are ${heights.length - k + 1} groups`} of ${platformsOf(k)}. Take one after the other.`, vars: { k }, heights: { cells: heights }, group: { cells: [] }, costs: { cells: [] } }
        for (let start = 0; start + k <= heights.length; start++) {
          const group = rising(heights.slice(start, start + k)), half = k >> 1, pairs = range(0, half).map((i) => [group[i], group[k - 1 - i]])
          const cost = sumOf(pairs.map(([a, b]) => b - a))
          costs.push(cost)
          const list = pairs.slice(0, 3).map(([a, b]) => `${b} − ${a}`).join(' + ') + (half > 3 ? ' + …' : '')
          yield { at: ['sort', ...(half ? ['pairs'] : []), 'note'], say: half ? `Sorted: ${shown(group)}. ${half === 1 ? 'The pair' : 'The pairs'}: ${list} = ${cost}.${k % 2 ? ` The ${group[half]} in the middle stays.` : ''}` : `${group[0]} stands alone and needs no turn.`, vars: { k, start }, heights: { cells: heights, span: { group: [start, start + k - 1] }, tone: { now: range(start, start + k) } }, group: { cells: group, tone: { pair: range(0, half), good: range(k - half, k), kept: k % 2 ? [half] : [] } }, costs: { cells: [...costs], tone: { good: [costs.length - 1] } } }
        }
        yield { at: 'end', say: `Every group is counted: ${shown(costs)}.`, vars: { k }, heights: { cells: heights }, group: { cells: [] }, costs: { cells: costs } }
        return costs
      },
      code: {
        python: `
def level_costs(heights, k):
    costs = []                                   #@ begin
    for start in range(len(heights) - k + 1):
        group = sorted(heights[start:start + k]) #@ sort
        cost = 0
        for i in range(k // 2):
            cost += group[k - 1 - i] - group[i]  #@ pairs
        costs.append(cost)                       #@ note
    return costs                                 #@ end
`,
        js: `
function levelCosts(heights, k) {
  const costs = [];                                  //@ begin
  for (let start = 0; start + k <= heights.length; start++) {
    const group = heights.slice(start, start + k);   //@ sort
    group.sort((a, b) => a - b);                     //@ sort
    let cost = 0;
    for (let i = 0, j = k - 1; i < j; i++, j--) {
      cost += group[j] - group[i];                   //@ pairs
    }
    costs.push(cost);                                //@ note
  }
  return costs;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] levelCosts(int[] heights, int k) {
    long[] costs = new long[heights.length - k + 1]; //@ begin
    for (int start = 0; start + k <= heights.length; start++) {
      int[] group = Arrays.copyOfRange(heights, start, start + k);  //@ sort
      Arrays.sort(group);                            //@ sort
      long cost = 0;
      for (int i = 0, j = k - 1; i < j; i++, j--) {
        cost += group[j] - group[i];                 //@ pairs
      }
      costs[start] = cost;                           //@ note
    }
    return costs;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> levelCosts(const vector<int>& heights, int k) {
  vector<long long> costs;                           //@ begin
  int n = heights.size();
  for (int start = 0; start + k <= n; start++) {
    vector<int> group(heights.begin() + start, heights.begin() + start + k);  //@ sort
    sort(group.begin(), group.end());                //@ sort
    long long cost = 0;
    for (int i = 0, j = k - 1; i < j; i++, j--) {
      cost += group[j] - group[i];                   //@ pairs
    }
    costs.push_back(cost);                           //@ note
  }
  return costs;                                      //@ end
}
`,
      },
    },
    {
      id: 'halves-with-sums',
      name: 'Two heaps, and a sum for each half',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each platform that comes in causes at most two moves between the heaps, and each entry is thrown away once. Every one of these takes about log n steps.',
      idea: [
        'The cost is the sum of the upper half without the sum of the lower half. So keep both sums, and two heaps that show the border between the halves: the lower half with its highest on top, the upper half with its lowest on top.',
        'A platform that leaves can lie deep in its heap. Take it out of the **sum** at once, for that it is enough to know on which side it is. The entry itself may stay and is thrown away when it comes to the top.',
        'A new platform goes into the lower half, and the highest of the lower half moves up. If the lower half is too small then, the lowest of the upper half comes down.',
      ],
      right: [
        'After each round no valid height in the lower half is above one in the upper half: only the highest goes up and only the lowest comes down. The lower half holds half of the group, rounded up, so the halves are those of the sorted group.',
        'The sums hold valid platforms only, because a leaving one is taken off in the same round. With an odd `k` the top of the lower half is the middle platform. It is in the lower sum, but costs nothing, so it is added back.',
      ],
      use: 'When the heights arrive one by one and the next ones are not known yet. Only the last group and some old entries have to be kept.',
      views: { heights: { type: 'row', label: 'heights' }, low: { type: 'heap', label: 'lower half, highest on top' }, high: { type: 'heap', label: 'upper half, lowest on top' }, costs: { type: 'row', label: 'fewest turns', index: false } },
      *steps({ heights, k }) {
        const low = [], high = [], inLow = [], costs = []
        let lowSum = 0, highSum = 0, lowMany = 0
        const draw = (i) => {
          const side = (heap) => ({ cells: heap.map(([h]) => h), tone: { gone: range(0, heap.length).filter((j) => heap[j][1] <= i - k), now: range(0, heap.length).filter((j) => heap[j][1] === i) } })
          const inside = range(Math.max(0, i - k + 1), i + 1)
          return { vars: { k, lowSum, highSum }, heights: { cells: heights, span: i < 0 ? {} : { group: [Math.max(0, i - k + 1), i] }, tone: { pair: inside.filter((j) => inLow[j]), good: inside.filter((j) => !inLow[j]), gone: range(0, i - k + 1) } }, low: side(low), high: side(high) }
        }
        const clean = (heap, before, old) => { while (heap.length && heap[0][1] <= old) take(heap, before) }
        yield { at: 'begin', say: `Both halves are empty. The lower one will hold ${(k + 1) >> 1} of ${platformsOf(k)}.`, ...draw(-1), costs: { cells: [] } }
        for (let i = 0; i < heights.length; i++) {
          const h = heights[i], says = [], at = []
          if (i >= k) {
            const old = heights[i - k]
            if (inLow[i - k]) { lowSum -= old; lowMany-- } else highSum -= old
            at.push('leave', inLow[i - k] ? 'below' : 'above'); says.push(`${old} leaves the ${inLow[i - k] ? 'lower' : 'upper'} sum.`)
          }
          clean(low, larger, i - k)
          put(low, [h, i], larger)
          const [up, place] = take(low, larger)
          inLow[i] = true; inLow[place] = false
          lowSum += h - up; highSum += up
          put(high, [up, place], smaller)
          at.push('enter')
          says.push(place === i ? `${h} goes up at once.` : `${h} goes into the lower half, its highest, ${up}, goes up.`)
          if (lowMany < (Math.min(i + 1, k) + 1) >> 1) {
            clean(high, smaller, i - k)
            const [down, from] = take(high, smaller)
            inLow[from] = true; lowSum += down; highSum -= down; lowMany++
            put(low, [down, from], larger)
            at.push('fill')
            says.push(from === i ? 'But the lower half is one short, so it comes down.' : `The lower half is one short: ${down} comes down.`)
          }
          if (i < k - 1) { yield { at, say: `${says.join(' ')} The group is not full yet.`, ...draw(i) }; continue }
          clean(low, larger, i - k)
          const middle = k % 2 ? low[0][0] : 0, cost = highSum - lowSum + middle
          costs.push(cost)
          yield { at, say: says.join(' '), ...draw(i) }
          yield { at: 'cost', say: `Cost: ${highSum} above without ${lowSum} below${k % 2 ? `, and the middle one, ${middle}, back in` : ''}: ${turnsOf(cost)}.`, ...draw(i), costs: { cells: [...costs], tone: { good: [costs.length - 1] } } }
        }
        yield { at: 'end', say: `The group has reached the end: ${shown(costs)}.`, ...draw(heights.length - 1), costs: { cells: [...costs] } }
        return costs
      },
      code: {
        python: `
from heapq import heappop, heappush, heappushpop

def level_costs(heights, k):
    low, high, costs = [], [], []                    #@ begin
    in_low = [False] * len(heights)                  #@ begin
    low_sum = high_sum = low_many = 0                #@ begin
    for i, h in enumerate(heights):
        if i >= k:                                   #@ leave
            if in_low[i - k]:                        #@ leave
                low_sum -= heights[i - k]            #@ below
                low_many -= 1                        #@ below
            else:                                    #@ above
                high_sum -= heights[i - k]           #@ above
        clean(low, i - k)                            #@ enter
        minus, place = heappushpop(low, (-h, i))     #@ enter
        in_low[i] = True                             #@ enter
        in_low[place] = False                        #@ enter
        low_sum += h + minus                         #@ enter
        high_sum -= minus                            #@ enter
        heappush(high, (-minus, place))              #@ enter
        if low_many < (min(i + 1, k) + 1) // 2:
            clean(high, i - k)                       #@ fill
            down, place = heappop(high)              #@ fill
            heappush(low, (-down, place))            #@ fill
            in_low[place] = True                     #@ fill
            low_sum += down                          #@ fill
            high_sum -= down                         #@ fill
            low_many += 1                            #@ fill
        if i >= k - 1:
            clean(low, i - k)                        #@ cost
            middle = -low[0][0] if k % 2 else 0      #@ cost
            costs.append(high_sum - low_sum + middle)  #@ cost
    return costs                                     #@ end

def clean(heap, old):
    while heap and heap[0][1] <= old:
        heappop(heap)
`,
        js: `
// An entry is one number, height · n + place. The lower half stores it with a minus.
function levelCosts(heights, k) {
  const n = heights.length, low = [], high = [], costs = [];   //@ begin
  const inLow = new Array(n).fill(false);                      //@ begin
  let lowSum = 0, highSum = 0, lowMany = 0;                    //@ begin
  const clean = (heap, old) => {
    while (heap.length && Math.abs(heap[0]) % n <= old) take(heap);
  };
  for (let i = 0; i < n; i++) {
    const h = heights[i];
    if (i >= k) {                                              //@ leave
      if (inLow[i - k]) { lowSum -= heights[i - k]; lowMany--; }  //@ leave below
      else highSum -= heights[i - k];                          //@ above
    }
    clean(low, i - k);                                         //@ enter
    put(low, -(h * n + i));                                    //@ enter
    const up = -take(low), place = up % n, height = (up - place) / n;  //@ enter
    inLow[i] = true;                                           //@ enter
    inLow[place] = false;                                      //@ enter
    lowSum += h - height;                                      //@ enter
    highSum += height;                                         //@ enter
    put(high, up);                                             //@ enter
    if (lowMany < (Math.min(i + 1, k) + 1) >> 1) {
      clean(high, i - k);                                      //@ fill
      const down = take(high), at = down % n, x = (down - at) / n;  //@ fill
      put(low, -down);                                         //@ fill
      inLow[at] = true;                                        //@ fill
      lowSum += x;                                             //@ fill
      highSum -= x;                                            //@ fill
      lowMany++;                                               //@ fill
    }
    if (i < k - 1) continue;
    clean(low, i - k);                                         //@ cost
    const middle = k % 2 ? Math.floor(-low[0] / n) : 0;        //@ cost
    costs.push(highSum - lowSum + middle);                     //@ cost
  }
  return costs;                                                //@ end
}

function put(heap, x) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] > x) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function take(heap) {
  const top = heap[0], x = heap.pop(), size = heap.length;
  if (size === 0) return top;
  let i = 0;
  for (let kid = 1; kid < size; kid = 2 * i + 1) {
    if (kid + 1 < size && heap[kid + 1] < heap[kid]) kid++;
    if (heap[kid] >= x) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = x;
  return top;
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static long[] levelCosts(int[] heights, int k) {
    int n = heights.length, lowMany = 0;                           //@ begin
    // Both heaps hold places, the heights are looked up
    PriorityQueue<Integer> low = new PriorityQueue<>((a, b) -> heights[b] - heights[a]);   //@ begin
    PriorityQueue<Integer> high = new PriorityQueue<>((a, b) -> heights[a] - heights[b]);  //@ begin
    boolean[] inLow = new boolean[n];                              //@ begin
    long[] costs = new long[n - k + 1];                            //@ begin
    long lowSum = 0, highSum = 0;                                  //@ begin
    for (int i = 0; i < n; i++) {
      if (i >= k) {                                                //@ leave
        if (inLow[i - k]) { lowSum -= heights[i - k]; lowMany--; } //@ leave below
        else highSum -= heights[i - k];                            //@ above
      }
      clean(low, i - k);                                           //@ enter
      low.add(i);                                                  //@ enter
      int up = low.poll();                                         //@ enter
      inLow[i] = true;                                             //@ enter
      inLow[up] = false;                                           //@ enter
      lowSum += heights[i] - heights[up];                          //@ enter
      highSum += heights[up];                                      //@ enter
      high.add(up);                                                //@ enter
      if (lowMany < (Math.min(i + 1, k) + 1) / 2) {
        clean(high, i - k);                                        //@ fill
        int down = high.poll();                                    //@ fill
        low.add(down);                                             //@ fill
        inLow[down] = true;                                        //@ fill
        lowSum += heights[down];                                   //@ fill
        highSum -= heights[down];                                  //@ fill
        lowMany++;                                                 //@ fill
      }
      if (i < k - 1) continue;
      clean(low, i - k);                                           //@ cost
      int middle = k % 2 == 1 ? heights[low.peek()] : 0;           //@ cost
      costs[i - k + 1] = highSum - lowSum + middle;                //@ cost
    }
    return costs;                                                  //@ end
  }

  static void clean(PriorityQueue<Integer> heap, int old) {
    while (!heap.isEmpty() && heap.peek() <= old) heap.poll();
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Heap = priority_queue<pair<int, int>>;

void clean(Heap& heap, int old) {
  while (!heap.empty() && heap.top().second <= old) heap.pop();
}

vector<long long> levelCosts(const vector<int>& heights, int k) {
  int n = heights.size(), lowMany = 0;                         //@ begin
  Heap low, high;  // high holds negative heights              //@ begin
  vector<bool> inLow(n, false);                                //@ begin
  vector<long long> costs;                                     //@ begin
  long long lowSum = 0, highSum = 0;                           //@ begin
  for (int i = 0; i < n; i++) {
    if (i >= k) {                                              //@ leave
      if (inLow[i - k]) { lowSum -= heights[i - k]; lowMany--; }  //@ leave below
      else highSum -= heights[i - k];                          //@ above
    }
    clean(low, i - k);                                         //@ enter
    low.push({heights[i], i});                                 //@ enter
    auto [up, place] = low.top();                              //@ enter
    low.pop();                                                 //@ enter
    inLow[i] = true;                                           //@ enter
    inLow[place] = false;                                      //@ enter
    lowSum += heights[i] - up;                                 //@ enter
    highSum += up;                                             //@ enter
    high.push({-up, place});                                   //@ enter
    if (lowMany < (min(i + 1, k) + 1) / 2) {
      clean(high, i - k);                                      //@ fill
      auto [minus, at] = high.top();                           //@ fill
      high.pop();                                              //@ fill
      low.push({-minus, at});                                  //@ fill
      inLow[at] = true;                                        //@ fill
      lowSum -= minus;                                         //@ fill
      highSum += minus;                                        //@ fill
      lowMany++;                                               //@ fill
    }
    if (i < k - 1) continue;
    clean(low, i - k);                                         //@ cost
    int middle = k % 2 ? low.top().first : 0;                  //@ cost
    costs.push_back(highSum - lowSum + middle);                //@ cost
  }
  return costs;                                                //@ end
}
`,
      },
    },
    {
      id: 'tree-over-ranks',
      name: 'Sort once, then walk down a tree of ranks',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For 100,000 platforms the tree has 17 levels. Coming in, going out and the walk down take at most 17 steps each.',
      idea: [
        'All heights are known, so sort all platforms once. Each gets a rank, and two of the same height get different ones. Over the ranks lies a Fenwick tree that knows for its parts how many platforms of the group are in them and how high they are together.',
        'Ask the tree for the sum of the `k / 2` lowest platforms of the group, rounded down. It walks in large jumps first: a part that holds no more than are still missing is taken as a whole, otherwise the jump is halved.',
        'The walk ends right in front of the middle. So the cost is the sum of the group, without the middle platform if `k` is odd, and without the lower half twice.',
      ],
      right: [
        'In the order of the ranks the lower half is a beginning of the list, and the walk finds the longest beginning with exactly `k / 2` platforms of the group. The next rank that is in the group is the middle one.',
        'Group = lower half + middle + upper half. Take away the middle and the lower half twice, and what remains is the upper half without the lower one: the sum of all pair differences.',
      ],
      use: 'When all heights are known beforehand. Nothing old lies around, and other shares of the group, such as its lowest tenth, are found by the same walk.',
      views: { heights: { type: 'row', label: 'heights' }, order: { type: 'row', label: 'all platforms, sorted once', index: false }, costs: { type: 'row', label: 'fewest turns', index: false } },
      *steps({ heights, k }) {
        const n = heights.length, order = range(0, n).sort((a, b) => heights[a] - heights[b] || a - b), sorted = order.map((i) => heights[i]), costs = [], half = k >> 1
        let total = 0
        yield { at: 'ranks', say: `Sort all ${platformsOf(n)} once. From now on only the ranks inside the group are lit.`, vars: { k, total }, heights: { cells: heights }, order: { cells: sorted, tone: { gone: range(0, n) } }, costs: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const first = Math.max(0, i - k + 1), lit = range(0, n).filter((r) => order[r] >= first && order[r] <= i), dark = range(0, n).filter((r) => !lit.includes(r))
          total += heights[i] - (i >= k ? heights[i - k] : 0)
          const top = { vars: { k, total }, heights: { cells: heights, span: { group: [first, i] }, tone: { now: [i], gone: range(0, first) } } }
          if (i < k - 1) { yield { at: 'enter', say: `${heights[i]} comes in, its rank is lit. The sum is ${total}, and the group is not full yet.`, ...top, order: { cells: sorted, tone: { now: lit.filter((r) => order[r] === i), kept: lit.filter((r) => order[r] !== i), gone: dark } } }; continue }
          const low = sumOf(lit.slice(0, half).map((r) => sorted[r])), middle = k % 2 ? sorted[lit[half]] : 0, cost = total - middle - 2 * low
          const end = k % 2 ? lit[half] : lit[half] ?? n
          costs.push(cost)
          yield { at: ['enter', ...(i >= k ? ['leave'] : []), 'walk', 'cost'], say: `${i >= k ? `${heights[i]} in, ${heights[i - k]} out` : `${heights[i]} comes in, full`}: sum ${total}. ${half ? `The ${half === 1 ? 'lowest one is' : `${half} lowest make`} ${low}. ` : ''}${k % 2 ? `Middle ${middle}. ` : ''}${total}${k % 2 ? ` − ${middle}` : ''} − 2 · ${low} = ${cost}.`, ...top, order: { cells: sorted, span: end ? { walk: [0, end - 1] } : {}, tone: { pair: lit.slice(0, half), now: k % 2 ? [lit[half]] : [], good: lit.slice(k - half), gone: dark } }, costs: { cells: [...costs], tone: { good: [costs.length - 1] } } }
        }
        yield { at: 'end', say: `All groups are counted: ${shown(costs)}.`, vars: { k }, heights: { cells: heights }, order: { cells: sorted }, costs: { cells: [...costs] } }
        return costs
      },
      code: {
        python: `
def level_costs(heights, k):
    n = len(heights)
    order = sorted(range(n), key=heights.__getitem__)    #@ ranks
    rank = [0] * n                                       #@ ranks
    for r, i in enumerate(order):                        #@ ranks
        rank[i] = r + 1                                  #@ ranks
    many, sums = [0] * (n + 1), [0] * (n + 1)            #@ ranks
    top = 1 << (n.bit_length() - 1)
    total, costs = 0, []
    for i, h in enumerate(heights):
        total += h                                       #@ enter
        r = rank[i]                                      #@ enter
        while r <= n:                                    #@ enter
            many[r] += 1                                 #@ enter
            sums[r] += h                                 #@ enter
            r += r & -r                                  #@ enter
        if i >= k:
            old, r = heights[i - k], rank[i - k]         #@ leave
            total -= old                                 #@ leave
            while r <= n:                                #@ leave
                many[r] -= 1                             #@ leave
                sums[r] -= old                           #@ leave
                r += r & -r                              #@ leave
        if i >= k - 1:
            place, low, need, jump = 0, 0, k // 2, top   #@ walk
            while jump:                                  #@ walk
                to = place + jump                        #@ walk
                if to <= n and many[to] <= need:         #@ walk
                    place = to                           #@ walk
                    need -= many[to]                     #@ walk
                    low += sums[to]                      #@ walk
                jump >>= 1                               #@ walk
            middle = heights[order[place]] if k % 2 else 0   #@ cost
            costs.append(total - middle - 2 * low)       #@ cost
    return costs                                         #@ end
`,
        js: `
function levelCosts(heights, k) {
  const n = heights.length, costs = [];
  const order = heights.map((_, i) => i).sort((a, b) => heights[a] - heights[b]);  //@ ranks
  const rank = new Array(n);                               //@ ranks
  for (let r = 0; r < n; r++) rank[order[r]] = r + 1;      //@ ranks
  const many = new Array(n + 1).fill(0), sums = new Array(n + 1).fill(0);  //@ ranks
  const change = (i, by) => {
    for (let r = rank[i]; r <= n; r += r & -r) {
      many[r] += by;
      sums[r] += by * heights[i];
    }
  };
  let total = 0, top = 1;
  while (top * 2 <= n) top *= 2;
  for (let i = 0; i < n; i++) {
    total += heights[i];                                   //@ enter
    change(i, 1);                                          //@ enter
    if (i >= k) {
      total -= heights[i - k];                             //@ leave
      change(i - k, -1);                                   //@ leave
    }
    if (i < k - 1) continue;
    let place = 0, low = 0, need = k >> 1;                 //@ walk
    for (let jump = top; jump > 0; jump >>= 1) {           //@ walk
      const to = place + jump;                             //@ walk
      if (to <= n && many[to] <= need) {                   //@ walk
        place = to;                                        //@ walk
        need -= many[to];                                  //@ walk
        low += sums[to];                                   //@ walk
      }
    }
    const middle = k % 2 ? heights[order[place]] : 0;      //@ cost
    costs.push(total - middle - 2 * low);                  //@ cost
  }
  return costs;                                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] levelCosts(int[] heights, int k) {
    int n = heights.length, top = Integer.highestOneBit(n);
    Integer[] order = new Integer[n];                      //@ ranks
    for (int i = 0; i < n; i++) order[i] = i;              //@ ranks
    Arrays.sort(order, (a, b) -> heights[a] - heights[b]); //@ ranks
    int[] rank = new int[n], many = new int[n + 1];        //@ ranks
    long[] sums = new long[n + 1];                         //@ ranks
    for (int r = 0; r < n; r++) rank[order[r]] = r + 1;    //@ ranks
    long[] costs = new long[n - k + 1];
    long total = 0;
    for (int i = 0; i < n; i++) {
      total += heights[i];                                 //@ enter
      for (int r = rank[i]; r <= n; r += r & -r) {         //@ enter
        many[r]++;                                         //@ enter
        sums[r] += heights[i];                             //@ enter
      }
      if (i >= k) {
        total -= heights[i - k];                           //@ leave
        for (int r = rank[i - k]; r <= n; r += r & -r) {   //@ leave
          many[r]--;                                       //@ leave
          sums[r] -= heights[i - k];                       //@ leave
        }
      }
      if (i < k - 1) continue;
      int place = 0, need = k / 2;                         //@ walk
      long low = 0;                                        //@ walk
      for (int jump = top; jump > 0; jump /= 2) {          //@ walk
        int to = place + jump;                             //@ walk
        if (to <= n && many[to] <= need) {                 //@ walk
          place = to;                                      //@ walk
          need -= many[to];                                //@ walk
          low += sums[to];                                 //@ walk
        }
      }
      int middle = k % 2 == 1 ? heights[order[place]] : 0; //@ cost
      costs[i - k + 1] = total - middle - 2 * low;         //@ cost
    }
    return costs;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> levelCosts(const vector<int>& heights, int k) {
  int n = heights.size(), top = 1;
  vector<int> order(n), rank(n), many(n + 1, 0);           //@ ranks
  vector<long long> sums(n + 1, 0), costs;                 //@ ranks
  iota(order.begin(), order.end(), 0);                     //@ ranks
  sort(order.begin(), order.end(),                         //@ ranks
       [&](int a, int b) { return heights[a] < heights[b]; });  //@ ranks
  for (int r = 0; r < n; r++) rank[order[r]] = r + 1;      //@ ranks
  while (top * 2 <= n) top *= 2;
  auto change = [&](int i, int by) {
    for (int r = rank[i]; r <= n; r += r & -r) {
      many[r] += by;
      sums[r] += by * heights[i];
    }
  };
  long long total = 0;
  for (int i = 0; i < n; i++) {
    total += heights[i];                                   //@ enter
    change(i, 1);                                          //@ enter
    if (i >= k) {
      total -= heights[i - k];                             //@ leave
      change(i - k, -1);                                   //@ leave
    }
    if (i < k - 1) continue;
    int place = 0, need = k / 2;                           //@ walk
    long long low = 0;                                     //@ walk
    for (int jump = top; jump > 0; jump /= 2) {            //@ walk
      int to = place + jump;                               //@ walk
      if (to <= n && many[to] <= need) {                   //@ walk
        place = to;                                        //@ walk
        need -= many[to];                                  //@ walk
        low += sums[to];                                   //@ walk
      }
    }
    int middle = k % 2 ? heights[order[place]] : 0;        //@ cost
    costs.push_back(total - middle - 2 * low);             //@ cost
  }
  return costs;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes to the average',
      js: `
function levelCosts(heights, k) {
  const costs = [];
  let sum = 0;
  for (let i = 0; i < heights.length; i++) {
    sum += heights[i];
    if (i >= k) sum -= heights[i - k];
    if (i < k - 1) continue;
    const goal = Math.round(sum / k);
    let cost = 0;
    for (let j = i - k + 1; j <= i; j++) cost += Math.abs(heights[j] - goal);
    costs.push(cost);
  }
  return costs;
}
`,
    },
    {
      name: 'Goes to the platform in the middle',
      js: `
function levelCosts(heights, k) {
  const costs = [];
  for (let start = 0; start + k <= heights.length; start++) {
    const goal = heights[start + (k >> 1)];
    let cost = 0;
    for (let j = start; j < start + k; j++) cost += Math.abs(heights[j] - goal);
    costs.push(cost);
  }
  return costs;
}
`,
    },
    {
      name: 'Settles the sums only at the top of a heap',
      js: `
// Two sorted lists play the heaps here, their tops are at the end.
function levelCosts(heights, k) {
  const low = [], high = [], costs = [];
  let lowSum = 0, highSum = 0;
  const put = (list, entry, sign) => {
    let at = list.length;
    while (at > 0 && (list[at - 1][0] - entry[0]) * sign > 0) at--;
    list.splice(at, 0, entry);
  };
  const clean = (old) => {
    while (low.length && low[low.length - 1][1] <= old) lowSum -= low.pop()[0];
    while (high.length && high[high.length - 1][1] <= old) highSum -= high.pop()[0];
  };
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i];
    clean(i - k);
    if (!low.length || h <= low[low.length - 1][0]) { put(low, [h, i], 1); lowSum += h; }
    else { put(high, [h, i], -1); highSum += h; }
    while (low.length > high.length + 1) {
      const entry = low.pop();
      lowSum -= entry[0]; highSum += entry[0]; put(high, entry, -1);
    }
    while (low.length < high.length) {
      const entry = high.pop();
      highSum -= entry[0]; lowSum += entry[0]; put(low, entry, 1);
    }
    clean(i - k);
    if (i < k - 1) continue;
    const middle = k % 2 && low.length ? low[low.length - 1][0] : 0;
    costs.push(highSum - lowSum + middle);
  }
  return costs;
}
`,
    },
    {
      name: 'Leaves a middle one out of an even group',
      js: `
function levelCosts(heights, k) {
  const costs = [];
  for (let start = 0; start + k <= heights.length; start++) {
    const group = heights.slice(start, start + k).sort((a, b) => a - b), m = k >> 1;
    let cost = 0;
    for (let i = 0; i < m; i++) cost -= group[i];
    for (let i = m + 1; i < k; i++) cost += group[i];
    costs.push(cost);
  }
  return costs;
}
`,
    },
    {
      name: 'Goes halfway between lowest and highest',
      js: `
function levelCosts(heights, k) {
  const costs = [];
  for (let start = 0; start + k <= heights.length; start++) {
    let lowest = Infinity, highest = -Infinity, cost = 0;
    for (let j = start; j < start + k; j++) {
      lowest = Math.min(lowest, heights[j]);
      highest = Math.max(highest, heights[j]);
    }
    const goal = (lowest + highest) >> 1;
    for (let j = start; j < start + k; j++) cost += Math.abs(heights[j] - goal);
    costs.push(cost);
  }
  return costs;
}
`,
    },
    {
      name: 'Really moves the platforms',
      js: `
function levelCosts(heights, k) {
  const now = [...heights], costs = [];
  for (let start = 0; start + k <= now.length; start++) {
    const goal = now.slice(start, start + k).sort((a, b) => a - b)[k >> 1];
    let cost = 0;
    for (let j = start; j < start + k; j++) {
      cost += Math.abs(now[j] - goal);
      now[j] = goal;
    }
    costs.push(cost);
  }
  return costs;
}
`,
    },
    {
      name: 'Keeps the total in 32 bits',
      js: `
function levelCosts(heights, k) {
  const n = heights.length, costs = [];
  const order = heights.map((_, i) => i).sort((a, b) => heights[a] - heights[b]);
  const rank = new Array(n), many = new Array(n + 1).fill(0), sums = new Array(n + 1).fill(0);
  for (let r = 0; r < n; r++) rank[order[r]] = r + 1;
  const change = (i, by) => {
    for (let r = rank[i]; r <= n; r += r & -r) {
      many[r] += by;
      sums[r] = (sums[r] + by * heights[i]) | 0;
    }
  };
  let total = 0, top = 1;
  while (top * 2 <= n) top *= 2;
  for (let i = 0; i < n; i++) {
    total = (total + heights[i]) | 0;
    change(i, 1);
    if (i >= k) {
      total = (total - heights[i - k]) | 0;
      change(i - k, -1);
    }
    if (i < k - 1) continue;
    let place = 0, low = 0, need = k >> 1;
    for (let jump = top; jump > 0; jump >>= 1) {
      const to = place + jump;
      if (to <= n && many[to] <= need) {
        place = to;
        need -= many[to];
        low = (low + sums[to]) | 0;
      }
    }
    const middle = k % 2 ? heights[order[place]] : 0;
    costs.push((total - middle - 2 * low) | 0);
  }
  return costs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going to the average', text: 'The average makes the sum of the squares small, not the sum of the turns. One platform that stands at 100 pulls it far up, and then all the others have to move as well.', wrong: 'Goes to the average', shows: { heights: [1, 1, 1, 1, 100], k: 5 } },
    { title: 'Old heights in the sums', text: 'In a heap an old entry may wait until it reaches the top, because only the top is read there. A sum has no such patience: every number in it counts at once. So take the height off in the very round in which the platform leaves.', wrong: 'Settles the sums only at the top of a heap', shows: { heights: [1, 5, 6, 7, 8], k: 4 } },
    { title: 'A middle platform that does not exist', text: 'With an odd `k` the middle platform belongs to no pair and counts in neither sum. With an even `k` there is none to leave out, both middle ones belong to a half.', wrong: 'Leaves a middle one out of an even group', shows: { heights: [1, 2, 9, 10], k: 4 } },
    { title: 'Taking the middle place', text: 'The middle **height** is meant, and for that the group has to be in order. What stands in the middle of the row says nothing about it.', wrong: 'Goes to the platform in the middle', shows: { heights: [2, 9, 3, 8, 1], k: 3 } },
  ],
  questions: [
    { q: 'Why is every height between the two middle ones equally good?', a: 'Move the common height up by 1 in that gap. Each platform of the lower half needs one turn more and each of the upper half one turn less. Both halves are equally large, so nothing changes.' },
    { q: 'May old entries pile up in the heaps?', a: 'Yes, at most as many as there are platforms. Each is pushed a few times and thrown away once. If memory is short, build a heap anew from its valid entries when more than half of it is old.' },
    { q: 'What if a turn costs a different amount for each platform?', a: 'Then the best height is the one where the costs on both sides balance. In the tree you would add up these amounts instead of counting platforms, and the walk stops at half of their sum.' },
    { q: 'And if platforms could only be raised?', a: 'Then all have to go to the highest one. The cost is `k` times the largest height without the sum of the group, and a queue for the largest value in the window is enough.' },
  ],
  related: ['middle-of-every-window', 'cheapest-meeting-point-on-a-line', 'middle-value-of-a-stream', 'largest-value-in-every-window', 'smallest-missing-number-in-every-window'],
}
