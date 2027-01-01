const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const wagonsOf = (n) => `${n} ${n === 1 ? 'wagon' : 'wagons'}`

export default {
  rank: 4017,
  title: 'Take from both ends until the sum is x',
  also: ['minimum operations to reduce x to zero', 'remove from left or right to reach a sum', 'longest subarray with sum total minus x'],
  level: 'medium',
  sections: ['hashing', 'two-pointers'],
  parts: { 'sliding-window': 'longest-window', hashing: 'two-sum', 'two-pointers': 'ends-of-a-stretch' },
  tags: ['sliding window', 'prefix sums', 'hash map', 'two pointers'],
  topics: ['arrays', 'hash-tables'],
  about: 'A train can lose wagons only at its two ends. Find the fewest wagons that together weigh exactly x.',

  task: [
    'A goods train stands in front of a harbour. The list `wagons` holds the weight of each wagon from front to back. A ship needs a load of exactly `x`.',
    'The engine can only uncouple the first or the last wagon of what is left of the train. It may do that as often as you like, and each time you choose the end.',
    'Return the fewest wagons whose weights add up to exactly `x`. If that cannot be done, return -1.',
  ],
  call: {
    name: 'fewestWagons',
    takes: {
      wagons: { type: 'int[]', label: 'Weight of each wagon', min: 1, max: 100000, least: 1, upTo: 200000, most: 8 },
      x: { type: 'long', label: 'Load x', min: 1, max: 20000000000, most: 999 },
    },
    gives: 'int',
  },
  examples: [
    { in: { wagons: [7, 4, 6, 3, 7, 1, 2], x: 13 }, out: 3, why: 'The wagons 7 and 4 in front and the 2 at the back weigh 13. Four from the back, 2 + 1 + 7 + 3, weigh 13 too, but that is one wagon more.' },
    { in: { wagons: [4, 2, 9, 5], x: 2 }, out: -1, why: 'The wagon with weight 2 stands in the middle. Whoever wants it has to take the 4 first, and that is too much already.' },
    { in: { wagons: [3, 1, 3], x: 7 }, out: 3, why: 'The whole train weighs 7, so all three wagons go.' },
  ],
  limits: [
    { is: '1 to 200,000 wagons', so: 'There are 20 billion ways to take some in front and some at the back.' },
    { is: 'Each weighs 1 to 100,000, and x goes up to 20,000,000,000', so: 'A sum can go beyond 32 bits. Take `long` in Java and `long long` in C++.' },
  ],
  hints: [
    'Taking always the heavier of the two ends does not work. The order in which you take does not matter, only how many come from each end.',
    'The wagons you take stand in two places. What about the wagons that stay on the track?',
    'What stays is one stretch without a gap, and it weighs the whole train minus `x`. You want to take few, so which of these stretches do you look for?',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'weight of each wagon' } },
    *steps({ wagons }) {
      const draw = (say, tone = {}) => ({ say, wagons: { cells: wagons, tone } })
      yield draw('A train of seven wagons. The ship needs a load of exactly 13.')
      yield draw('Only the first or the last wagon can be uncoupled, here the 7 or the 2.', { now: [0, 6] })
      yield draw('6 and 7 would make 13, but they stand inside the train. That is not allowed.', { bad: [2, 4] })
      yield draw('3, 7, 1 and 2 at the back weigh 13. That works with four wagons.', { pair: [3, 4, 5, 6] })
      yield draw('7 and 4 in front and the 2 at the back weigh 13 as well, with three wagons.', { good: [0, 1, 6] })
      yield draw('Two wagons are never enough here. The answer is 3.', { good: [0, 1, 6] })
    },
  },
  hidden: [
    { name: 'One wagon with the right weight', in: { wagons: [1], x: 1 }, breaks: 'Treating “nothing stays on the track” as “not found”. The empty rest is a good one.', catches: ['Forgets that nothing may stay'] },
    { name: 'One wagon that is too heavy', in: { wagons: [8], x: 5 }, breaks: 'Returning 1 as soon as the load is reached or passed. It has to be exact.', catches: ['Is content with more than x'] },
    { name: 'The right wagon in the middle', in: { wagons: [5, 6, 2, 9, 7], x: 8 }, breaks: 'Looking for any stretch that weighs x. The 6 and the 2 do, but nobody can reach them from an end.', catches: ['Takes any stretch that weighs x'] },
    { name: 'Everything from the back', in: { wagons: [9, 8, 1, 1, 3], x: 5 }, breaks: 'Going for the heavier end each time. The 9 in front is too much from the start.', catches: ['Always takes the heavier end', 'Takes from the front only'] },
    { name: 'More than the whole train', in: { wagons: [3, 5], x: 11 }, breaks: 'Counting a wagon from both sides. 3 from the front and 3 + 5 from the back would make 11.', catches: ['Counts a wagon from both sides'] },
    { name: 'Twice the only wagon', in: { wagons: [6], x: 12 }, breaks: 'The same with one wagon: uncoupled in front and at the back it would count double.', catches: ['Counts a wagon from both sides'] },
    { name: 'All wagons alike', in: { wagons: [2, 2, 2, 2], x: 10 }, breaks: 'Two sums that overlap. Four wagons weigh 8, and a load of 10 needs one that is not there.', catches: ['Counts a wagon from both sides'] },
    { name: 'The whole train and no less', in: { wagons: [2, 6, 2, 6], x: 16 }, breaks: 'A window that must hold at least one wagon. Here all four have to go.', catches: ['Forgets that nothing may stay'] },
    { name: 'Many ways, one is short', in: { wagons: [1, 1, 1, 1, 1, 5], x: 5 }, breaks: 'Keeping the shortest stretch that fits. The 5 alone may stay, then five wagons go, but taking the 5 is one wagon.', catches: ['Keeps the shortest rest'] },
    { name: 'Largest size, a small load', size: 200000, make: (r, n) => { const wagons = r.ints(n, 50000, 100000); return { wagons, x: wagons[0] + wagons[1] + wagons[n - 1] } }, breaks: 'Adding up the train in 32 bits. It weighs about 15 billion, and the rest is counted from there.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying each number of wagons in front with each number at the back.', catches: ['front-and-back', 'Adds up in 32 bits', 'Always takes the heavier end'] },
    { name: 'Largest size, nothing may stay', size: 200000, make: (r, n) => ({ wagons: Array(n).fill(100000), x: 100000 * n }), want: ({ wagons }) => wagons.length, breaks: 'The largest sum there is, 20 billion, in a number with 32 bits.', catches: ['front-and-back', 'Adds up in 32 bits', 'Forgets that nothing may stay'] },
    { name: 'Largest size, one too few', size: 200000, make: 'worst', want: () => -1, breaks: 'Trying all pairs of ends, although no one fits. All sums are even and x is odd.', catches: ['front-and-back'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    const big = n > 8, wagons = r.ints(n, 1, big ? 100000 : r.pick([3, 6, 9])), stay = big ? Math.floor(n / 10) : r.int(0, n - 1), first = r.int(0, n - stay)
    const x = sum(wagons) - sum(wagons.slice(first, first + stay))
    return { wagons, x: !big && r.chance(0.25) ? r.int(1, sum(wagons) + 4) : x }
  },
  worst: (n) => ({ wagons: Array(n).fill(2), x: 2 * n - 1 }),

  approaches: [
    {
      id: 'front-and-back',
      name: 'Try every number of wagons in front',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n + 1 numbers of wagons to take in front, and for each of them the walk from the back can go over all that are left.',
      idea: 'Take 0 wagons in front, then 1, then 2 and so on, until the front alone is too heavy. For each of these, fill up from the back until the load is reached. If it is exactly `x`, count the wagons and keep the smallest number.',
      right: 'Every way to take wagons is some number in front and some number at the back. For a fixed number in front, each further wagon from the back adds weight, so at most one number at the back gives exactly `x`, and the walk does not miss it.',
      use: 'For trains of a few thousand wagons, or to check the other ways with.',
      views: { wagons: { type: 'row', label: 'weight of each wagon' } },
      *steps({ wagons, x }) {
        const n = wagons.length
        let best = n + 1, front = 0
        yield { at: 'begin', say: `Nothing is taken yet. A load of ${x} is needed.`, vars: { x }, wagons: { cells: wagons } }
        for (let i = 0; i <= n; i++) {
          if (front > x) { yield { at: 'stop', say: `${i} in front ${i === 1 ? 'weighs' : 'weigh'} ${front}, more than ${x} without any from the back. More in front is only heavier, so stop.`, vars: { best: best > n ? null : best, x }, wagons: { cells: wagons, tone: { bad: range(0, i) } } }; break }
          let load = front, j = 0
          while (load < x && i + j < n) { j++; load += wagons[n - j] }
          const hit = load === x, better = hit && i + j < best
          if (better) best = i + j
          yield { at: ['fill', ...(better ? ['hit'] : [])], say: `${i ? `${i} in front ${i === 1 ? 'weighs' : 'weigh'} ${front}` : 'None in front'}. ${j ? `With ${j} from the back it is ${load}` : i ? 'None from the back' : 'The load is 0'}${hit ? `. That is the load, with ${wagonsOf(i + j)}.${better ? '' : ' No improvement.'}` : load > x ? ', too much.' : ', still too little.'}`, vars: { best: best > n ? null : best, x }, wagons: { cells: wagons, tone: hit ? { good: [...range(0, i), ...range(n - j, n)] } : { pair: range(0, i), bad: range(n - j, n) } } }
          if (i < n) front += wagons[i]
        }
        yield { at: 'end', say: best > n ? `No way gives exactly ${x}. Return -1.` : `Every number in front that can work was tried. ${best} is the fewest.`, vars: { best: best > n ? null : best }, wagons: { cells: wagons } }
        return best > n ? -1 : best
      },
      code: {
        python: `
def fewest_wagons(wagons, x):
    n = len(wagons)                          #@ begin
    best, front = n + 1, 0                   #@ begin
    for i in range(n + 1):
        if front > x:                        #@ stop
            break                            #@ stop
        load, j = front, 0                   #@ fill
        while load < x and i + j < n:        #@ fill
            j += 1                           #@ fill
            load += wagons[n - j]            #@ fill
        if load == x and i + j < best:
            best = i + j                     #@ hit
        if i < n:
            front += wagons[i]
    return best if best <= n else -1         #@ end
`,
        js: `
function fewestWagons(wagons, x) {
  const n = wagons.length;                           //@ begin
  let best = n + 1, front = 0;                       //@ begin
  for (let i = 0; i <= n; i++) {
    if (front > x) break;                            //@ stop
    let load = front, j = 0;                         //@ fill
    while (load < x && i + j < n) {                  //@ fill
      j++;                                           //@ fill
      load += wagons[n - j];                         //@ fill
    }
    if (load === x && i + j < best) best = i + j;    //@ hit
    if (i < n) front += wagons[i];
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
class Solution {
  static int fewestWagons(int[] wagons, long x) {
    int n = wagons.length, best = n + 1;             //@ begin
    long front = 0;                                  //@ begin
    for (int i = 0; i <= n; i++) {
      if (front > x) break;                          //@ stop
      long load = front;                             //@ fill
      int j = 0;                                     //@ fill
      while (load < x && i + j < n) {                //@ fill
        j++;                                         //@ fill
        load += wagons[n - j];                       //@ fill
      }
      if (load == x && i + j < best) best = i + j;   //@ hit
      if (i < n) front += wagons[i];
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestWagons(const vector<int>& wagons, long long x) {
  int n = wagons.size(), best = n + 1;               //@ begin
  long long front = 0;                               //@ begin
  for (int i = 0; i <= n; i++) {
    if (front > x) break;                            //@ stop
    long long load = front;                          //@ fill
    int j = 0;                                       //@ fill
    while (load < x && i + j < n) {                  //@ fill
      j++;                                           //@ fill
      load += wagons[n - j];                         //@ fill
    }
    if (load == x && i + j < best) best = i + j;     //@ hit
    if (i < n) front += wagons[i];
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
    {
      id: 'look-up-the-rest',
      name: 'Look up what is missing at the back',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk from the back fills a map with n + 1 sums, one walk from the front asks it n + 1 times.',
      idea: [
        'For a given number of wagons in front it is clear what the back has to weigh: `x` minus the weight in front. There is no need to fill up wagon by wagon, if all sums from the back are known.',
        'So add up from the back once and write each sum into a map, together with the number of wagons. Then walk from the front and look up what is missing each time.',
      ],
      right: 'The map holds every possible weight at the back. All weights are positive, so no sum comes twice and nothing in it is written over. The test that front and back together have at most n wagons keeps one wagon from being counted twice.',
      use: 'When you need the answer for many values of `x`, because the map stays the same.',
      views: { wagons: { type: 'row', label: 'weight of each wagon' }, behind: { type: 'map', label: 'weight at the back → wagons' } },
      *steps({ wagons, x }) {
        const n = wagons.length, behind = new Map([[0, 0]])
        let back = 0, best = n + 1, front = 0
        yield { at: 'begin', say: 'No wagon at the back weighs 0. That is the first entry of the map.', vars: { x }, wagons: { cells: wagons }, behind: { pairs: behind, tone: { now: [0] } } }
        for (let j = 1; j <= n; j++) { back += wagons[n - j]; behind.set(back, j) }
        yield { at: 'fill', say: `Add up from the back: ${listed([...behind.keys()].slice(1))}. Each sum is stored with its number of wagons.`, vars: { x }, wagons: { cells: wagons, tone: { pair: range(0, n) } }, behind: { pairs: behind } }
        for (let i = 0; i <= n; i++) {
          if (front > x) { yield { at: 'stop', say: `${i} in front ${i === 1 ? 'weighs' : 'weigh'} ${front}, too much already. Nothing at the back can make that less, so stop.`, vars: { best: best > n ? null : best, x }, wagons: { cells: wagons, tone: { bad: range(0, i) } }, behind: { pairs: behind } }; break }
          const need = x - front, j = behind.get(need), twice = j !== undefined && i + j > n, better = j !== undefined && i + j < best && !twice
          if (better) best = i + j
          yield { at: ['ask', ...(better ? ['hit'] : [])], say: `${i ? `${i} in front ${i === 1 ? 'weighs' : 'weigh'} ${front}` : 'None in front'}, so the back needs ${need}. ${j === undefined ? 'The map has no such sum.' : twice ? `The map says ${j}, but that would take a wagon twice.` : `The map says ${j}: ${wagonsOf(i + j)} in all${better ? '' : ', no improvement'}.`}`, vars: { need, best: best > n ? null : best, x }, wagons: { cells: wagons, tone: j !== undefined && !twice ? { good: [...range(0, i), ...range(n - j, n)] } : { pair: range(0, i) } }, behind: { pairs: behind, tone: j === undefined ? {} : { [twice ? 'bad' : 'good']: [need] } } }
          if (i < n) front += wagons[i]
        }
        yield { at: 'end', say: best > n ? `The map never had the missing weight. Return -1.` : `Nothing is left to ask. ${wagonsOf(best)} ${best === 1 ? 'is' : 'are'} enough.`, vars: { best: best > n ? null : best }, wagons: { cells: wagons }, behind: { pairs: behind } }
        return best > n ? -1 : best
      },
      code: {
        python: `
def fewest_wagons(wagons, x):
    n = len(wagons)
    behind, back = {0: 0}, 0                 #@ begin
    for j in range(1, n + 1):                #@ fill
        back += wagons[n - j]                #@ fill
        behind[back] = j                     #@ fill
    best, front = n + 1, 0
    for i in range(n + 1):
        if front > x:                        #@ stop
            break                            #@ stop
        j = behind.get(x - front, n + 1)     #@ ask
        if i + j < best:
            best = i + j                     #@ hit
        if i < n:
            front += wagons[i]
    return best if best <= n else -1         #@ end
`,
        js: `
function fewestWagons(wagons, x) {
  const n = wagons.length, behind = new Map([[0, 0]]);   //@ begin
  let back = 0, front = 0, best = n + 1;                 //@ begin
  for (let j = 1; j <= n; j++) {                         //@ fill
    back += wagons[n - j];                               //@ fill
    behind.set(back, j);                                 //@ fill
  }
  for (let i = 0; i <= n; i++) {
    if (front > x) break;                                //@ stop
    const j = behind.get(x - front) ?? n + 1;            //@ ask
    if (i + j < best) best = i + j;                      //@ hit
    if (i < n) front += wagons[i];
  }
  return best <= n ? best : -1;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWagons(int[] wagons, long x) {
    int n = wagons.length, best = n + 1;                 //@ begin
    Map<Long, Integer> behind = new HashMap<>();         //@ begin
    behind.put(0L, 0);                                   //@ begin
    long back = 0, front = 0;                            //@ begin
    for (int j = 1; j <= n; j++) {                       //@ fill
      back += wagons[n - j];                             //@ fill
      behind.put(back, j);                               //@ fill
    }
    for (int i = 0; i <= n; i++) {
      if (front > x) break;                              //@ stop
      int j = behind.getOrDefault(x - front, n + 1);     //@ ask
      if (i + j < best) best = i + j;                    //@ hit
      if (i < n) front += wagons[i];
    }
    return best <= n ? best : -1;                        //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int fewestWagons(const vector<int>& wagons, long long x) {
  int n = wagons.size(), best = n + 1;                   //@ begin
  unordered_map<long long, int> behind{{0, 0}};          //@ begin
  long long back = 0, front = 0;                         //@ begin
  for (int j = 1; j <= n; j++) {                         //@ fill
    back += wagons[n - j];                               //@ fill
    behind[back] = j;                                    //@ fill
  }
  for (int i = 0; i <= n; i++) {
    if (front > x) break;                                //@ stop
    auto found = behind.find(x - front);                 //@ ask
    int j = found == behind.end() ? n + 1 : found->second;  //@ ask
    if (i + j < best) best = i + j;                      //@ hit
    if (i < n) front += wagons[i];
  }
  return best <= n ? best : -1;                          //@ end
}
`,
      },
    },
    {
      id: 'longest-rest',
      name: 'Find the longest stretch that may stay',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each wagon enters the window once and leaves it at most once, so there are at most 2n moves. Only a few numbers are kept.',
      idea: [
        'Turn the question round. What is taken lies at two ends, but what stays on the track is one stretch without a gap. It has to weigh `rest`, the whole train minus `x`. And the fewest wagons are taken when the most of them stay.',
        'So look for the longest stretch that weighs exactly `rest`. Slide a window over the train: a wagon joins on the right, and while the window is too heavy, wagons leave on the left.',
      ],
      right: 'The taken wagons weigh `x` exactly when the others weigh `rest`, and each stretch that stays belongs to one way of taking. All weights are positive: a stretch that is too heavy stays too heavy when it grows, so its left end is of no use for any later right end either. That is why the window never has to go back, and it passes every stretch that fits.',
      use: 'The best choice when all numbers are positive. With zeros or negative numbers take the map.',
      views: { wagons: { type: 'row', label: 'weight of each wagon' }, weight: { type: 'grid', look: 'table', label: 'weight in front, in the window, behind' } },
      *steps({ wagons, x }) {
        const n = wagons.length, total = sum(wagons), rest = total - x
        const scales = (a, b, tone = {}) => ({ rows: [[sum(wagons.slice(0, a)), sum(wagons.slice(a, b)), sum(wagons.slice(b))]], top: ['front', 'stays', 'back'], tone })
        yield { at: ['begin', ...(rest < 0 ? ['short'] : [])], say: rest < 0 ? `The whole train weighs ${total}, less than ${x}. Return -1.` : `The train weighs ${total}. If ${x} are taken, ${rest} stay, and what stays is one stretch. Find the longest one that weighs ${rest}.`, vars: { x, rest }, wagons: { cells: wagons }, weight: scales(0, n) }
        if (rest < 0) return -1
        let left = 0, inside = 0, best = -1
        for (let right = 0; right < n; right++) {
          inside += wagons[right]
          const heavy = inside, first = left
          while (inside > rest) { inside -= wagons[left]; left++ }
          const long = right - left + 1, hit = inside === rest, better = hit && long > best
          if (better) best = long
          const out = wagons.slice(first, left)
          yield { at: ['join', ...(out.length ? ['leave'] : []), ...(better ? ['hit'] : [])], say: `${wagons[right]} joins${out.length ? `: ${heavy} is too heavy, so ${listed(out)} ${out.length === 1 ? 'leaves' : 'leave'} on the left` : ''}. ${hit ? `Exactly ${rest} stay, and the ${n - long} outside weigh ${x}.${better ? '' : ` ${best} could stay before, no improvement.`}` : `${inside} is less than ${rest}.`}`, vars: { rest, best: best < 0 ? null : best }, wagons: { cells: wagons, span: { stays: [left, right] }, tone: hit ? { kept: range(left, right + 1), good: [...range(0, left), ...range(right + 1, n)] } : { now: [right], bad: range(first, left), gone: range(0, first) } }, weight: scales(left, right + 1, { [hit ? 'good' : 'now']: hit ? [[0, 0], [0, 2]] : [[0, 1]] }) }
        }
        yield { at: 'end', say: best < 0 ? `No stretch weighs exactly ${rest}, so nothing outside can weigh ${x}. Return -1.` : `At most ${best} of the ${n} can stay, so ${n - best} ${n - best === 1 ? 'goes' : 'go'} to the ship.`, vars: { rest, best: best < 0 ? null : best }, wagons: { cells: wagons }, weight: scales(0, n) }
        return best < 0 ? -1 : n - best
      },
      code: {
        python: `
def fewest_wagons(wagons, x):
    rest = sum(wagons) - x                   #@ begin
    if rest < 0:
        return -1                            #@ short
    left = inside = 0
    best = -1
    for right, weight in enumerate(wagons):
        inside += weight                     #@ join
        while inside > rest:
            inside -= wagons[left]           #@ leave
            left += 1                        #@ leave
        if inside == rest and right - left + 1 > best:
            best = right - left + 1          #@ hit
    return len(wagons) - best if best >= 0 else -1  #@ end
`,
        js: `
function fewestWagons(wagons, x) {
  let rest = -x, left = 0, inside = 0, best = -1;    //@ begin
  for (const weight of wagons) rest += weight;       //@ begin
  if (rest < 0) return -1;                           //@ short
  for (let right = 0; right < wagons.length; right++) {
    inside += wagons[right];                         //@ join
    while (inside > rest) {
      inside -= wagons[left];                        //@ leave
      left++;                                        //@ leave
    }
    const long = right - left + 1;
    if (inside === rest && long > best) best = long; //@ hit
  }
  return best >= 0 ? wagons.length - best : -1;      //@ end
}
`,
        java: `
class Solution {
  static int fewestWagons(int[] wagons, long x) {
    long rest = -x, inside = 0;                      //@ begin
    for (int weight : wagons) rest += weight;        //@ begin
    if (rest < 0) return -1;                         //@ short
    int left = 0, best = -1;
    for (int right = 0; right < wagons.length; right++) {
      inside += wagons[right];                       //@ join
      while (inside > rest) {
        inside -= wagons[left];                      //@ leave
        left++;                                      //@ leave
      }
      int size = right - left + 1;
      if (inside == rest && size > best) best = size;  //@ hit
    }
    return best >= 0 ? wagons.length - best : -1;    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestWagons(const vector<int>& wagons, long long x) {
  long long rest = -x, inside = 0;                   //@ begin
  for (int weight : wagons) rest += weight;          //@ begin
  if (rest < 0) return -1;                           //@ short
  int left = 0, best = -1, n = wagons.size();
  for (int right = 0; right < n; right++) {
    inside += wagons[right];                         //@ join
    while (inside > rest) {
      inside -= wagons[left];                        //@ leave
      left++;                                        //@ leave
    }
    int size = right - left + 1;
    if (inside == rest && size > best) best = size;  //@ hit
  }
  return best >= 0 ? n - best : -1;                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always takes the heavier end',
      js: `
function fewestWagons(wagons, x) {
  let left = 0, right = wagons.length - 1, load = 0, taken = 0;
  while (load < x && left <= right) {
    load += wagons[left] >= wagons[right] ? wagons[left++] : wagons[right--];
    taken++;
  }
  return load === x ? taken : -1;
}
`,
    },
    {
      name: 'Takes any stretch that weighs x',
      js: `
function fewestWagons(wagons, x) {
  let left = 0, load = 0, best = Infinity;
  for (let right = 0; right < wagons.length; right++) {
    load += wagons[right];
    while (load > x) load -= wagons[left++];
    if (load === x) best = Math.min(best, right - left + 1);
  }
  return best === Infinity ? -1 : best;
}
`,
    },
    {
      name: 'Forgets that nothing may stay',
      js: `
function fewestWagons(wagons, x) {
  const rest = wagons.reduce((a, b) => a + b, 0) - x;
  let left = 0, inside = 0, best = 0;
  for (let right = 0; right < wagons.length && rest >= 0; right++) {
    inside += wagons[right];
    while (inside > rest) inside -= wagons[left++];
    if (inside === rest) best = Math.max(best, right - left + 1);
  }
  return best ? wagons.length - best : -1;
}
`,
    },
    {
      name: 'Takes from the front only',
      js: `
function fewestWagons(wagons, x) {
  let load = 0;
  for (let i = 0; i < wagons.length; i++) {
    load += wagons[i];
    if (load === x) return i + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Keeps the shortest rest',
      js: `
function fewestWagons(wagons, x) {
  const rest = wagons.reduce((a, b) => a + b, 0) - x;
  if (rest < 0) return -1;
  let left = 0, inside = 0, best = Infinity;
  for (let right = 0; right < wagons.length; right++) {
    inside += wagons[right];
    while (inside > rest) inside -= wagons[left++];
    if (inside === rest) best = Math.min(best, right - left + 1);
  }
  return best === Infinity ? -1 : wagons.length - best;
}
`,
    },
    {
      name: 'Counts a wagon from both sides',
      js: `
function fewestWagons(wagons, x) {
  const n = wagons.length, behind = new Map([[0, 0]]);
  let back = 0, front = 0, best = Infinity;
  for (let j = 1; j <= n; j++) behind.set(back += wagons[n - j], j);
  for (let i = 0; i <= n; i++) {
    if (behind.has(x - front)) best = Math.min(best, i + behind.get(x - front));
    front += wagons[i];
  }
  return best === Infinity ? -1 : best;
}
`,
    },
    {
      name: 'Is content with more than x',
      js: `
function fewestWagons(wagons, x) {
  const n = wagons.length;
  let rest = -x, left = 0, inside = 0, best = -1;
  for (const weight of wagons) rest += weight;
  for (let right = 0; right < n && rest >= 0; right++) {
    inside += wagons[right];
    while (inside > rest) inside -= wagons[left++];
    best = Math.max(best, right - left + 1);
  }
  return best < 0 ? -1 : n - best;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function fewestWagons(wagons, x) {
  let total = 0, left = 0, inside = 0, best = -1;
  for (const weight of wagons) total = (total + weight) | 0;
  const rest = total - x;
  for (let right = 0; right < wagons.length && rest >= 0; right++) {
    inside += wagons[right];
    while (inside > rest) inside -= wagons[left++];
    if (inside === rest) best = Math.max(best, right - left + 1);
  }
  return best < 0 ? -1 : wagons.length - best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the heavier end each time', text: 'A heavy wagon fills the ship quickly, but the last bit has to fit exactly. In 9, 8, 1, 1, 3 with `x` = 5 the 9 is too much at once, while the three at the back weigh 5.', wrong: 'Always takes the heavier end', shows: { wagons: [9, 8, 1, 1, 3], x: 5 } },
    { title: 'Looking for a stretch that weighs x', text: 'The window must weigh what stays, not what is taken. A stretch of weight `x` inside the train cannot be uncoupled without the wagons before or behind it.', wrong: 'Takes any stretch that weighs x', shows: { wagons: [5, 6, 2, 9, 7], x: 8 } },
    { title: 'No room for an empty window', text: 'When `x` is the weight of the whole train, nothing stays. Begin `best` at −1, so that a window of length 0 can be told from no window at all.', wrong: 'Forgets that nothing may stay', shows: { wagons: [2, 6, 2, 6], x: 16 } },
    { title: 'Using a wagon twice', text: 'With sums from both sides, front and back may overlap when `x` is larger than the train. Check that together they have no more than n wagons.', wrong: 'Counts a wagon from both sides', shows: { wagons: [3, 5], x: 11 } },
  ],
  questions: [
    { q: 'Why look at what stays and not at what is taken?', a: 'What is taken falls into two parts whose sizes depend on each other. What stays is one stretch, and for a single stretch with a given sum a window is enough.' },
    { q: 'Does it work with negative numbers?', a: 'The window does not, because a window that is too heavy could become lighter by growing. The map still works, if it keeps the smallest number of wagons for each sum and checks that front and back do not overlap.' },
    { q: 'How do I get the order in which the wagons are uncoupled?', a: 'Keep the two ends of the best window. First take everything in front of it, one by one, then everything behind it from the last wagon on. Any other order gives the same load.' },
    { q: 'Could I try all orders with a table of the two ends?', a: 'A table with one cell for each pair of ends has about 20 billion cells at 200,000 wagons. The order does not change the sum, so these cells say nothing that the two counts do not say already.' },
  ],
  related: ['best-k-cards-from-both-ends', 'longest-run-of-ones-with-k-flips', 'shortest-stretch-with-enough-sum', 'pair-with-given-sum'],
}
