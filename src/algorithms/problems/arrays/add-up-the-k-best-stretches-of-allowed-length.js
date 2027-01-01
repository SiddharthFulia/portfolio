const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const t = (x) => `${x}`.replace('-', '−')
const some = (n, one) => `${t(n)} ${one}${n === 1 ? '' : 's'}`
const huts = (a, b) => (a === b ? `hut ${a}` : `huts ${a} to ${b}`)
const sumsOf = (legs) => legs.reduce((sums, leg) => [...sums, sums[sums.length - 1] + leg], [0])
const bestOf = (sums, start, low, high) => {
  const end = range(low, high + 1).reduce((a, b) => (sums[b] > sums[a] ? b : a), low)
  return { points: sums[end] - sums[start], start, low, end, high }
}
// The quick way with one line changed: for the wrong answers
const changed = ({ last = 'n - shortest', stop = '', add = 'total += top.points;', front = 'if (top.low < top.end) push(offer(top.start, top.low, top.end - 1));', back = 'if (top.end < top.high) push(offer(top.start, top.end + 1, top.high));' }) => `
function pointsInCatalogue(legs, shortest, longest, tours) {
  const n = legs.length, sums = [0], table = [], heap = [];
  for (const leg of legs) sums.push(sums[sums.length - 1] + leg);
  table.push(sums.map((_, i) => i));
  for (let half = 1; 2 * half <= n + 1; half *= 2) {
    const row = table[table.length - 1], next = [];
    for (let i = 0; i + 2 * half <= n + 1; i++) next.push(sums[row[i]] >= sums[row[i + half]] ? row[i] : row[i + half]);
    table.push(next);
  }
  const offer = (start, low, high) => {
    const level = 31 - Math.clz32(high - low + 1), a = table[level][low], b = table[level][high - 2 ** level + 1];
    const end = sums[a] >= sums[b] ? a : b;
    return { points: sums[end] - sums[start], start, low, end, high };
  };
  const push = (entry) => {
    let at = heap.length;
    for (let up; at > 0 && heap[(up = (at - 1) >> 1)].points < entry.points; at = up) heap[at] = heap[up];
    heap[at] = entry;
  };
  const pop = () => {
    const top = heap[0], entry = heap.pop();
    if (!heap.length) return top;
    let at = 0;
    for (let kid = 1; kid < heap.length; kid = 2 * at + 1) {
      if (kid + 1 < heap.length && heap[kid + 1].points > heap[kid].points) kid++;
      if (heap[kid].points <= entry.points) break;
      heap[at] = heap[kid];
      at = kid;
    }
    heap[at] = entry;
    return top;
  };
  for (let start = 0; start <= ${last}; start++) push(offer(start, start + shortest, Math.min(start + longest, n)));
  let total = 0;
  for (; heap.length && tours > 0; tours--) {
    const top = pop();
    ${[stop, add, front, back].filter(Boolean).join('\n    ')}
  }
  return total;
}
`

export default {
  rank: 1024,
  title: 'Add up the k best stretches of allowed length',
  also: ['k largest subarray sums with length between l and r', 'sum of the top k subarray sums', 'k best subarray sums of bounded length'],
  level: 'very hard',
  sections: ['heaps', 'range-queries'],
  parts: { arrays: 'best-subarray', heaps: 'top-k', 'range-queries': 'sum-minimum-gcd' },
  tags: ['heap', 'prefix sums', 'sparse table'],
  topics: ['arrays', 'heaps', 'segment-trees'],
  about: 'A catalogue is to hold the best tours from hut to hut, none too short and none too long. How many points do they have together?',

  task: [
    'A path leads from hut to hut, and hikers have given points to each leg of it. `legs` lists them in order. A dull leg along a road has points below 0.',
    'A tour goes along at least `shortest` and at most `longest` legs without a gap. Its points are the sum of its legs. Two tours are different when they begin or end at another hut, even if they share most of their legs.',
    'A catalogue is to hold the `tours` different tours with the most points. Return how many points all tours in it have together. If there are not so many tours, the catalogue holds all of them.',
  ],
  call: {
    name: 'pointsInCatalogue',
    takes: {
      legs: { type: 'int[]', label: 'Points of each leg', min: -100000, max: 100000, least: 1, upTo: 100000, most: 8 },
      shortest: { type: 'int', label: 'Legs of a tour at least', min: 1, max: 100000 },
      longest: { type: 'int', label: 'Legs of a tour at most', min: 1, max: 100000 },
      tours: { type: 'int', label: 'Tours in the catalogue', min: 1, max: 100000, most: 12 },
    },
    gives: 'long',
    valid: ({ legs, shortest, longest }) => (shortest > longest ? 'The smallest number of legs must not be above the largest.' : longest > legs.length ? `The path has only ${legs.length} legs, so a tour cannot have more.` : undefined),
  },
  examples: [
    { in: { legs: [7, -1, 6, -3, -4, 3, 4], shortest: 2, longest: 4, tours: 5 }, out: 39, why: 'The five best tours have 12, 9, 7, 6 and 5 points. Three of them begin at the first hut: 7 − 1 + 6, then 7 − 1 + 6 − 3, and 7 − 1.' },
    { in: { legs: [-2, 3, -4], shortest: 1, longest: 2, tours: 9 }, out: -3, why: 'There are only five tours, with −2, 3, −4, 1 and −1 points. All of them are in the catalogue, also the dull ones.' },
    { in: { legs: [5, 1, 5, 2], shortest: 1, longest: 1, tours: 3 }, out: 12, why: 'Only single legs are allowed. The first and the third have the same points and are two different tours: 5 + 5 + 2.' },
  ],
  limits: [
    { is: '1 to 100,000 legs, and every length allowed', so: 'There can be 5 billion tours. You cannot even look at all of them once.' },
    { is: '1 to 100,000 tours in the catalogue', so: 'You may spend a few dozen steps on each tour that you take, not more.' },
    { is: 'Each leg between −100,000 and 100,000', so: 'One tour can have 10 billion points. That is too much for 32 bits.' },
  ],
  hints: [
    'With sums from the beginning of the path, a tour from hut i to hut j has sums[j] − sums[i] points. Fix i. Which j is the best, and among which huts may you choose?',
    'Each beginning has one best tour, and the best of these is the best of all. Take it. Which tours with the same beginning are left, and how do you describe them in the same way as before?',
    'An entry is a beginning and a range of ends, and its value is the best tour in it. Taking this tour leaves two smaller ranges. Which structure always hands out the best entry, and which one finds the highest sum in any range?',
  ],
  asks: {
    views: { legs: { type: 'row', index: false, label: 'points of each leg' } },
    *steps({ legs }) {
      const draw = (say, a, b) => ({ say, legs: { cells: legs, tone: { good: range(a, b) }, span: { tour: [a, b - 1, 'good'] } } })
      yield { say: 'Seven legs. Tours of 2 to 4 legs are allowed, and the best five go into the catalogue.', legs: { cells: legs } }
      yield draw('The best of all goes along the first three legs: 7 − 1 + 6 = 12 points.', 0, 3)
      yield draw('With the fourth leg it is another tour. It has 9 points and comes second.', 0, 4)
      yield draw('Then the last two legs with 3 + 4 = 7.', 5, 7)
      yield draw('The first two legs alone make 6 points.', 0, 2)
      yield draw('And the fifth goes along the second and the third leg: −1 + 6 = 5.', 1, 3)
      yield { say: 'Together 12 + 9 + 7 + 6 + 5 = 39.', legs: { cells: legs, tone: {}, span: {} } }
    },
  },
  hidden: [
    { name: 'A single dull leg', in: { legs: [-4], shortest: 1, longest: 1, tours: 3 }, breaks: 'Leaving out tours with points below 0. There is one tour, and the catalogue holds it, so the answer is −4.', catches: ['Leaves out tours with points below 0'] },
    { name: 'Only the best one', in: { legs: [4, -1, 5, -2, 6], shortest: 2, longest: 3, tours: 1 }, breaks: 'Forgetting that a tour can be too long. The whole path has 12 points, but of three legs at most the best have 9.' },
    { name: 'The best all begin at the same hut', in: { legs: [9, -2, 1, -3, -9], shortest: 1, longest: 4, tours: 4 }, breaks: 'Taking only the best tour of each beginning. Here all four begin at the first hut, with 9, 8, 7 and 5 points.', catches: ['Takes one tour for each beginning', 'Offers the taken tour again'] },
    { name: 'The next best ends earlier', in: { legs: [5, 1, 4, -8, 1], shortest: 1, longest: 3, tours: 3 }, breaks: 'Going on only with the ends behind the one that was taken. After 5 + 1 + 4 come 5 + 1 and 5, which end in front of it.', catches: ['Goes on only behind the taken end', 'Takes one tour for each beginning'] },
    { name: 'The best legs are the last ones', in: { legs: [-6, -5, -7, 2, 8], shortest: 1, longest: 4, tours: 3 }, breaks: 'Letting only those beginnings take part from which the longest tour fits. Near the end of the path shorter ones are still allowed.', catches: ['Leaves out beginnings near the end'] },
    { name: 'All legs alike', in: { legs: [3, 3, 3, 3, 3], shortest: 2, longest: 3, tours: 6 }, breaks: 'Taking tours with equal points for the same one, or offering one of them twice. Three have 9 points and four have 6.', catches: ['Offers the taken tour again'] },
    { name: 'Only dull legs', in: { legs: [-3, -1, -4, -2], shortest: 2, longest: 3, tours: 3 }, breaks: 'Stopping as soon as the best tour has points below 0. Three tours are wanted, and they have −4, −5 and −6.', catches: ['Leaves out tours with points below 0'] },
    { name: 'More than 32 bits hold', size: 400, make: (r, n) => ({ legs: Array(n).fill(100000), shortest: 1, longest: n, tours: n }), breaks: 'Keeping the points in 32 bits. A tour has up to 40,000,000 here, and 400 of them are more than 2,147,483,647.', catches: ['Keeps the points in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all tours. Billions are allowed here, and only 100,000 are wanted.', catches: ['every-tour'] },
    { name: 'Largest size, all legs at their best', size: 100000, make: (r, n) => ({ legs: Array(n).fill(100000), shortest: 1, longest: n, tours: n }), breaks: 'Going through all tours. And a single tour reaches 10 billion points, the whole catalogue almost 10^15.', catches: ['every-tour', 'Keeps the points in 32 bits'] },
    { name: 'Largest size, tours of middle length', size: 100000, make: (r, n) => ({ legs: r.ints(n, -100000, 100000), shortest: Math.max(1, Math.floor(n * 0.3)), longest: Math.max(1, Math.floor(n * 0.6)), tours: n }), breaks: 'Looking at 30,000 ends for each beginning to find the best one, or even for each tour that is taken.', catches: ['every-tour'] },
    { name: 'Largest size, short tours', size: 100000, make: (r, n) => ({ legs: r.ints(n, -100000, 100000), shortest: 1, longest: 2, tours: n }), breaks: 'Sorting the kept tours again for each beginning. Half of all tours are wanted here, so the list is always long.', catches: ['every-tour'] },
    { name: 'Largest size, nothing but zeros', size: 100000, make: (r, n) => ({ legs: Array(n).fill(0), shortest: 1, longest: n, tours: n }), want: () => 0, breaks: 'Going through all tours. All have the same points, so no tour can be left out as too bad.', catches: ['every-tour'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    const shortest = n > 8 ? 1 : r.int(1, n)
    return { legs: r.ints(n, n > 8 ? -100000 : -7, n > 8 ? 100000 : 8), shortest, longest: n > 8 ? n : r.int(shortest, n), tours: n > 8 ? n : r.int(1, 12) }
  },
  worst: (n) => ({ legs: Array(n).fill(100000), shortest: 1, longest: n, tours: n }),

  approaches: [
    {
      id: 'every-tour',
      name: 'Go along every tour',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'If all lengths are allowed, 100,000 legs have 5 billion tours. Each is added up in one step, but they also have to be sorted into the best ones so far.',
      idea: [
        'Begin at each hut and walk on, leg by leg. As soon as the tour is long enough, note its points, and stop when it would get too long.',
        'After each beginning, sort the notes from the most points to the fewest and cut the list after the number of tours that you need. What is cut off can never come back into the catalogue.',
      ],
      right: 'Each allowed tour has one beginning and one length, so it is noted once. A tour is only thrown away when enough others with at least as many points are in the list, and the list only gets better after that. So at the end it holds the best ones of all.',
      use: 'When only a few lengths are allowed and the catalogue is small, or to check the quick way.',
      views: { legs: { type: 'row', index: false, label: 'legs' }, best: { type: 'row', index: false, label: 'best tours so far' } },
      *steps({ legs, shortest, longest, tours }) {
        const n = legs.length, sums = sumsOf(legs)
        let best = []
        yield { at: 'begin', say: `A tour has ${shortest === longest ? shortest : `${shortest} to ${longest}`} legs. Keep the best ${tours === 1 ? 'one' : tours}.`, vars: { tours }, legs: { cells: legs }, best: { cells: [] } }
        for (let start = 0; start + shortest <= n; start++) {
          const last = Math.min(start + longest, n), found = range(start + shortest, last + 1).map((end) => sums[end] - sums[start])
          best = [...best, ...found].sort((a, b) => b - a).slice(0, tours)
          yield {
            at: ['start', 'walk', 'keep'], say: `Begin with leg ${start + 1}: ${found.length > 1 ? 'tours' : 'one tour'} with ${words(found.map(t))} ${found.length === 1 && found[0] === 1 ? 'point' : 'points'}. Sort them in, keep the best.`, vars: { tours },
            legs: { cells: legs, tone: { now: [start], pair: range(start + 1, last), gone: range(0, start) } }, best: { cells: [...best] },
          }
        }
        const total = best.reduce((a, b) => a + b, 0)
        yield { at: 'end', say: `These tours have ${t(total)} points together.`, vars: { tours }, legs: { cells: legs, tone: {} }, best: { cells: best, tone: { good: range(0, best.length) } } }
        return total
      },
      code: {
        python: `
def points_in_catalogue(legs, shortest, longest, tours):
    n, best = len(legs), []                             #@ begin
    for start in range(n - shortest + 1):
        points = sum(legs[start:start + shortest - 1])  #@ start
        for end in range(start + shortest, min(start + longest, n) + 1):  #@ walk
            points += legs[end - 1]                     #@ walk
            best.append(points)                         #@ walk
        best.sort(reverse=True)                         #@ keep
        del best[tours:]                                #@ keep
    return sum(best)                                    #@ end
`,
        js: `
function pointsInCatalogue(legs, shortest, longest, tours) {
  const n = legs.length, best = [];                     //@ begin
  for (let start = 0; start + shortest <= n; start++) {
    let points = 0;                                     //@ start
    for (let end = start + 1; end <= Math.min(start + longest, n); end++) {  //@ walk
      points += legs[end - 1];                          //@ walk
      if (end - start >= shortest) best.push(points);   //@ walk
    }
    best.sort((a, b) => b - a);                         //@ keep
    if (best.length > tours) best.length = tours;       //@ keep
  }
  return best.reduce((total, points) => total + points, 0);  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long pointsInCatalogue(int[] legs, int shortest, int longest, int tours) {
    int n = legs.length;                                //@ begin
    List<Long> best = new ArrayList<>();                //@ begin
    for (int start = 0; start + shortest <= n; start++) {
      long points = 0;                                  //@ start
      for (int end = start + 1; end <= Math.min(start + longest, n); end++) {  //@ walk
        points += legs[end - 1];                        //@ walk
        if (end - start >= shortest) best.add(points);  //@ walk
      }
      best.sort(Comparator.reverseOrder());             //@ keep
      if (best.size() > tours) best.subList(tours, best.size()).clear();  //@ keep
    }
    long total = 0;                                     //@ end
    for (long points : best) total += points;           //@ end
    return total;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

long long pointsInCatalogue(const vector<int>& legs, int shortest, int longest, int tours) {
  int n = legs.size();                                  //@ begin
  vector<long long> best;                               //@ begin
  for (int start = 0; start + shortest <= n; start++) {
    long long points = 0;                               //@ start
    for (int end = start + 1; end <= min(start + longest, n); end++) {  //@ walk
      points += legs[end - 1];                          //@ walk
      if (end - start >= shortest) best.push_back(points);  //@ walk
    }
    sort(best.begin(), best.end(), greater<long long>());  //@ keep
    if ((int)best.size() > tours) best.resize(tours);   //@ keep
  }
  return accumulate(best.begin(), best.end(), 0LL);     //@ end
}
`,
      },
    },
    {
      id: 'split-the-ends',
      name: 'Take the best and split its range of ends',
      time: 'O((n + k) log n)', space: 'O(n log n + k)', growth: false,
      cost: 'The table of highest sums has 17 rows for 100,000 legs, one comparison for each entry. Then each tour that is taken costs one step out of the heap, at most two into it, and two looks into the table for each of these.',
      idea: [
        'Write down the sum of all points from the first hut up to each hut. For a fixed beginning the best tour ends at the highest sum among the allowed ends, and these are a range of neighbouring huts.',
        'A table with the highest place of every 1, 2, 4, 8 and so on neighbours finds it in one step: two blocks of the same size cover any range, and they may overlap.',
        'Put the best tour of each beginning into a heap, together with its range of ends. Take out the best of all. Its end is used up now, but the ends in front of it and behind it are still free. These are two smaller ranges with the same beginning, and each goes back into the heap with its own best tour.',
        'Go on until the catalogue is full or the heap is empty.',
      ],
      right: 'Every tour that has not been taken belongs to exactly one entry of the heap: to the one with its beginning whose range holds its end. Each entry shows the best tour of its range, so the top of the heap is the best of all that are left. Taking it removes one single end, and the two new ranges hold all the others. So no tour is lost, and none comes twice.',
      use: 'Whenever the k best of very many combinations are wanted and the best one of a group can be found quickly. The group only has to fall into smaller groups of the same kind.',
      views: { sums: { type: 'row', bars: true, label: 'points from hut 0 up to each hut' }, heap: { type: 'heap', label: 'best tour of each range' } },
      *steps({ legs, shortest, longest, tours }) {
        const n = legs.length, sums = sumsOf(legs), heap = []
        let total = 0, left = tours
        const show = (fresh = []) => { heap.sort((a, b) => b.points - a.points); return { heap: { cells: heap.map((x) => x.points), tone: { good: fresh.map((x) => heap.indexOf(x)) } } } }
        yield { at: 'sums', say: `Add up the points from hut to hut. Hut 0 is where the path begins, and its sum is 0.`, sums: { cells: sums }, heap: { cells: [] } }
        for (let start = 0; start + shortest <= n; start++) {
          const x = bestOf(sums, start, start + shortest, Math.min(start + longest, n))
          heap.push(x)
          yield {
            at: ['fill', 'offer'], say: `From hut ${start} a tour can end at ${huts(x.low, x.high)}. ${x.low < x.high ? `Hut ${x.end} is the highest` : 'That is one tour'}: ${t(sums[x.end])} − ${sums[start] < 0 ? `(${t(sums[start])})` : sums[start]} = ${t(x.points)}.`,
            sums: { cells: sums, tone: { now: [start], good: [x.end], pair: range(x.low, x.high + 1).filter((i) => i !== x.end) }, span: { ends: [x.low, x.high] } }, ...show([x]),
          }
        }
        while (heap.length && left > 0) {
          show()
          const top = heap.shift(), fresh = []
          total += top.points; left--
          if (top.low < top.end) fresh.push(bestOf(sums, top.start, top.low, top.end - 1))
          if (top.end < top.high) fresh.push(bestOf(sums, top.start, top.end + 1, top.high))
          heap.push(...fresh)
          yield {
            at: ['take', ...(top.low < top.end ? ['front', 'offer'] : []), ...(top.end < top.high ? ['back', 'offer'] : [])],
            say: `Take the best: hut ${top.start} to hut ${top.end}, ${some(top.points, 'point')}. ${fresh.length ? `Still free from hut ${top.start}: ${fresh.map((x) => `${huts(x.low, x.high)} with ${t(x.points)}`).join(', ')}.` : `Hut ${top.start} has no other end in this range.`}`,
            vars: { total, tours: left },
            sums: { cells: sums, tone: { now: [top.start], kept: [top.end], pair: fresh.flatMap((x) => range(x.low, x.high + 1)) }, span: Object.fromEntries(fresh.map((x) => [x.low < top.end ? 'front' : 'back', [x.low, x.high]])) }, ...show(fresh),
          }
        }
        yield { at: 'end', say: `${left ? 'No tour is left' : 'The catalogue is full'}. Its tours have ${t(total)} points together.`, vars: { total, tours: left }, sums: { cells: sums, tone: {}, span: {} }, ...show() }
        return total
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def points_in_catalogue(legs, shortest, longest, tours):
    n, sums = len(legs), [0]                              #@ sums
    for leg in legs:                                      #@ sums
        sums.append(sums[-1] + leg)                       #@ sums
    table, half = [list(range(n + 1))], 1                 #@ sums
    while 2 * half <= n + 1:                              #@ sums
        row = table[-1]                                   #@ sums
        table.append([a if sums[a] >= sums[b] else b for a, b in zip(row, row[half:])])  #@ sums
        half *= 2                                         #@ sums

    def offer(start, low, high):                          # the smallest comes first, so turn the sign
        level = (high - low + 1).bit_length() - 1         #@ offer
        a, b = table[level][low], table[level][high - (1 << level) + 1]  #@ offer
        end = a if sums[a] >= sums[b] else b              #@ offer
        return sums[start] - sums[end], start, low, end, high  #@ offer

    heap = [offer(i, i + shortest, min(i + longest, n)) for i in range(n - shortest + 1)]  #@ fill
    heapify(heap)
    total = 0
    while heap and tours > 0:
        minus, start, low, end, high = heappop(heap)      #@ take
        total -= minus                                    #@ take
        tours -= 1                                        #@ take
        if low < end:
            heappush(heap, offer(start, low, end - 1))    #@ front
        if end < high:
            heappush(heap, offer(start, end + 1, high))   #@ back
    return total                                          #@ end
`,
        js: `
function push(heap, entry) {
  let at = heap.length;
  while (at > 0) {
    const up = (at - 1) >> 1;
    if (heap[up].points >= entry.points) break;
    heap[at] = heap[up];
    at = up;
  }
  heap[at] = entry;
}

function pop(heap) {
  const top = heap[0], entry = heap.pop();
  if (!heap.length) return top;
  let at = 0;
  for (let kid = 1; kid < heap.length; kid = 2 * at + 1) {
    if (kid + 1 < heap.length && heap[kid + 1].points > heap[kid].points) kid++;
    if (heap[kid].points <= entry.points) break;
    heap[at] = heap[kid];
    at = kid;
  }
  heap[at] = entry;
  return top;
}

function pointsInCatalogue(legs, shortest, longest, tours) {
  const n = legs.length, sums = [0];                      //@ sums
  for (const leg of legs) sums.push(sums[sums.length - 1] + leg);  //@ sums
  const table = [Int32Array.from(sums, (_, i) => i)];     //@ sums
  for (let half = 1; 2 * half <= n + 1; half *= 2) {      //@ sums
    const row = table[table.length - 1], next = new Int32Array(n + 2 - 2 * half);  //@ sums
    for (let i = 0; i < next.length; i++) {               //@ sums
      next[i] = sums[row[i]] >= sums[row[i + half]] ? row[i] : row[i + half];  //@ sums
    }
    table.push(next);                                     //@ sums
  }

  function offer(start, low, high) {
    const level = 31 - Math.clz32(high - low + 1);        //@ offer
    const a = table[level][low], b = table[level][high - (1 << level) + 1];  //@ offer
    const end = sums[a] >= sums[b] ? a : b;               //@ offer
    return { points: sums[end] - sums[start], start, low, end, high };  //@ offer
  }

  const heap = [];
  for (let i = 0; i + shortest <= n; i++) {               //@ fill
    push(heap, offer(i, i + shortest, Math.min(i + longest, n)));  //@ fill
  }
  let total = 0;
  while (heap.length && tours > 0) {
    const { points, start, low, end, high } = pop(heap);  //@ take
    total += points;                                      //@ take
    tours--;                                              //@ take
    if (low < end) {
      push(heap, offer(start, low, end - 1));             //@ front
    }
    if (end < high) {
      push(heap, offer(start, end + 1, high));            //@ back
    }
  }
  return total;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] sums;
  static int[][] table;

  static long[] offer(int start, int low, int high) {
    int level = 31 - Integer.numberOfLeadingZeros(high - low + 1);  //@ offer
    int a = table[level][low], b = table[level][high - (1 << level) + 1];  //@ offer
    int end = sums[a] >= sums[b] ? a : b;                 //@ offer
    return new long[] {sums[end] - sums[start], start, low, end, high};  //@ offer
  }

  static long pointsInCatalogue(int[] legs, int shortest, int longest, int tours) {
    int n = legs.length;                                  //@ sums
    sums = new long[n + 1];                               //@ sums
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + legs[i];  //@ sums
    table = new int[32 - Integer.numberOfLeadingZeros(n + 1)][];  //@ sums
    table[0] = new int[n + 1];                            //@ sums
    for (int i = 0; i <= n; i++) table[0][i] = i;         //@ sums
    for (int level = 1; level < table.length; level++) {  //@ sums
      int half = 1 << (level - 1);                        //@ sums
      int[] row = table[level - 1], next = new int[n + 2 - 2 * half];  //@ sums
      for (int i = 0; i < next.length; i++) {             //@ sums
        next[i] = sums[row[i]] >= sums[row[i + half]] ? row[i] : row[i + half];  //@ sums
      }
      table[level] = next;                                //@ sums
    }
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(y[0], x[0]));
    for (int i = 0; i + shortest <= n; i++) {             //@ fill
      heap.add(offer(i, i + shortest, Math.min(i + longest, n)));  //@ fill
    }
    long total = 0;
    while (!heap.isEmpty() && tours > 0) {
      long[] top = heap.poll();                           //@ take
      int start = (int) top[1], low = (int) top[2], end = (int) top[3], high = (int) top[4];  //@ take
      total += top[0];                                    //@ take
      tours--;                                            //@ take
      if (low < end) {
        heap.add(offer(start, low, end - 1));             //@ front
      }
      if (end < high) {
        heap.add(offer(start, end + 1, high));            //@ back
      }
    }
    return total;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

struct Entry {
  long long points;
  int start, low, end, high;
  bool operator<(const Entry& other) const { return points < other.points; }
};

long long pointsInCatalogue(const vector<int>& legs, int shortest, int longest, int tours) {
  int n = legs.size();                                    //@ sums
  vector<long long> sums(n + 1);                          //@ sums
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + legs[i];  //@ sums
  vector<vector<int>> table(1, vector<int>(n + 1));       //@ sums
  iota(table[0].begin(), table[0].end(), 0);              //@ sums
  for (int half = 1; 2 * half <= n + 1; half *= 2) {      //@ sums
    const vector<int>& row = table.back();                //@ sums
    vector<int> next(n + 2 - 2 * half);                   //@ sums
    for (int i = 0; i < (int)next.size(); i++) {          //@ sums
      next[i] = sums[row[i]] >= sums[row[i + half]] ? row[i] : row[i + half];  //@ sums
    }
    table.push_back(next);                                //@ sums
  }

  auto offer = [&](int start, int low, int high) {
    int level = 31 - __builtin_clz(high - low + 1);       //@ offer
    int a = table[level][low], b = table[level][high - (1 << level) + 1];  //@ offer
    int end = sums[a] >= sums[b] ? a : b;                 //@ offer
    return Entry{sums[end] - sums[start], start, low, end, high};  //@ offer
  };

  priority_queue<Entry> heap;
  for (int i = 0; i + shortest <= n; i++) {               //@ fill
    heap.push(offer(i, i + shortest, min(i + longest, n)));  //@ fill
  }
  long long total = 0;
  while (!heap.empty() && tours > 0) {
    Entry top = heap.top();                               //@ take
    heap.pop();                                           //@ take
    total += top.points;                                  //@ take
    tours--;                                              //@ take
    if (top.low < top.end) {
      heap.push(offer(top.start, top.low, top.end - 1));  //@ front
    }
    if (top.end < top.high) {
      heap.push(offer(top.start, top.end + 1, top.high));  //@ back
    }
  }
  return total;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes one tour for each beginning', js: changed({ front: '', back: '' }) },
    { name: 'Goes on only behind the taken end', js: changed({ front: '' }) },
    { name: 'Offers the taken tour again', js: changed({ front: 'push(offer(top.start, top.low, top.end));' }) },
    { name: 'Leaves out beginnings near the end', js: changed({ last: 'n - longest' }) },
    { name: 'Leaves out tours with points below 0', js: changed({ stop: 'if (top.points < 0) break;' }) },
    { name: 'Keeps the points in 32 bits', js: changed({ add: 'total = (total + top.points) | 0;' }) },
  ],
  mistakes: [
    { title: 'One tour for each beginning', text: 'The best tours often differ by a single leg at their end. After the best tour of a beginning its second best can still be better than everything from the other huts.', wrong: 'Takes one tour for each beginning', shows: { legs: [9, -2, 1, -3, -9], shortest: 1, longest: 4, tours: 4 } },
    { title: 'Looking only behind the end', text: 'The tour that was taken ends at the highest sum of its range. The ends in front of it are as good candidates as those behind it, so both parts go back into the heap.', wrong: 'Goes on only behind the taken end', shows: { legs: [5, 1, 4, -8, 1], shortest: 1, longest: 3, tours: 3 } },
    { title: 'Leaving the taken end in the range', text: 'If one of the two new ranges still contains the end that was taken, the same tour comes out of the heap again, and once more after that.', wrong: 'Offers the taken tour again', shows: { legs: [3, 3, 3, 3, 3], shortest: 2, longest: 3, tours: 6 } },
    { title: 'Beginnings near the end of the path', text: 'From the last huts the longest tour does not fit any more, but shorter ones do. Cut the range of ends at the last hut and leave the beginning in.', wrong: 'Leaves out beginnings near the end', shows: { legs: [-6, -5, -7, 2, 8], shortest: 1, longest: 4, tours: 3 } },
  ],
  questions: [
    { q: 'Why not take the k best tours of each beginning and sort them?', a: 'That would be right, but for 100,000 beginnings and as many tours it makes up to 5 billion entries. The heap asks for the second best tour of a beginning only after the best one was taken.' },
    { q: 'Does it matter which end is taken when two sums are equal?', a: 'No. The other one stays in one of the two new ranges and comes out later with the same points. The total is the same either way.' },
    { q: 'Can I use a segment tree and no table?', a: 'Yes. Then each range costs about 17 steps and the structure needs only O(n) space. The table pays off because the sums never change, and a question to it takes two looks.' },
    { q: 'Is there a way without a heap?', a: 'You can search for the points of the worst tour in the catalogue by halving: count, for a guess, how many tours have at least so many. Each count needs an ordered structure for the window of ends, and there are about 35 of them, so it is slower.' },
    { q: 'How do I get the tours themselves?', a: 'They come out of the heap in order, from the best to the worst. Write down beginning and end of each entry that you take.' },
  ],
  related: ['k-smallest-pair-sums', 'largest-sum-of-k-neighbours', 'smallest-value-in-a-fixed-range', 'largest-sum-of-a-stretch', 'the-best-k-separate-stretches'],
}
