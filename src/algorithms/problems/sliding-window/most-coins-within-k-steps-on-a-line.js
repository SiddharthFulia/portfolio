const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const stepsOf = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`
const coinsOf = (n) => `${n} ${n === 1 ? 'coin' : 'coins'}`
const wayOf = (left, right, start) => right - left + Math.min(Math.abs(start - left), Math.abs(right - start))
// The bridge with the figure on it, and the part it walks over
const bridgeOf = (places, start, tone = {}, walk) => ({ from: Math.max(0, Math.min(start, places[0]) - 1), to: Math.max(start, places.at(-1)) + 1, points: places, at: { figure: start }, tone, span: walk ? { walk } : {} })
const heapsOf = (coins, tone = {}) => ({ cells: coins, tone })
// Places of different heaps, in rising order
function spread(r, n, top) {
  const seen = new Set()
  while (seen.size < n) seen.add(r.int(0, top))
  return [...seen].sort((a, b) => a - b)
}

export default {
  rank: 4030,
  title: 'Most coins within k steps on a line',
  also: ['maximum fruits harvested after at most k steps', 'collect along a line with limited steps', 'walk left and right with one turn'],
  level: 'hard',
  sections: ['two-pointers', 'binary-search'],
  parts: { 'sliding-window': 'longest-window', 'two-pointers': 'ends-of-a-stretch', 'binary-search': 'sorted-list' },
  tags: ['sliding window', 'prefix sums', 'two pointers', 'binary search'],
  topics: ['arrays', 'searching'],
  about: 'Heaps of coins lie along a line. With k steps in all, and turning allowed, collect as many coins as possible.',

  task: [
    'In a computer game your figure stands on a long bridge, at the place `start`. Heaps of coins lie on the bridge: `places` says where, in rising order, and `coins` how many each heap has. No two heaps lie at the same place.',
    'The bridge will soon fall. Until then the figure can take `k` steps. Each step takes it one place to the left or one place to the right, and it may turn round whenever you like. When it stands at the place of a heap, it picks up all of its coins. That holds for the place where it stands at the beginning, too.',
    'Return the largest number of coins it can pick up.',
  ],
  call: {
    name: 'mostCoins',
    takes: {
      places: { type: 'int[]', label: 'Places of the heaps', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 8 },
      coins: { type: 'int[]', label: 'Coins in each heap', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 },
      start: { type: 'int', label: 'Place of the figure', min: 0, max: 1000000000 },
      k: { type: 'int', label: 'Steps k', min: 0, max: 2000000000 },
    },
    gives: 'long',
    valid: ({ places, coins }) => (places.length !== coins.length ? 'Each heap needs a place and a number of coins, so both lists have the same length.' : places.some((p, i) => i && p <= places[i - 1]) ? 'The places have to rise from heap to heap, and no two may be equal.' : undefined),
  },
  examples: [
    { in: { places: [1, 3, 6, 8, 11, 12, 16], coins: [4, 2, 5, 3, 7, 1, 9], start: 7, k: 6 }, out: 15, why: 'One step to the left for the 5, then five to the right as far as place 11, past the 3 and the 7. Without a turn either side brings 11 coins.' },
    { in: { places: [5, 9], coins: [2, 8], start: 1, k: 3 }, out: 0, why: 'The nearest heap is four steps away.' },
    { in: { places: [2, 4, 7], coins: [6, 1, 3], start: 4, k: 0 }, out: 1, why: 'The figure cannot move, but it stands on a heap with one coin.' },
  ],
  limits: [
    { is: '1 to 200,000 heaps', so: 'There are 20 billion pairs of a first and a last heap.' },
    { is: 'Places and the start from 0 to 1,000,000,000', so: 'A walk place by place would take a billion steps. Only the places with heaps matter.' },
    { is: '1 to 1,000,000,000 coins in a heap', so: 'All together can be 200,000,000,000,000. Add them up in 64 bits.' },
    { is: 'k from 0 to 2,000,000,000', so: 'That can be enough for the whole bridge. In Java and C++ take care: start + k may be larger than 32 bits allow.' },
  ],
  hints: [
    'How often does it pay to turn round? Compare a walk that turns twice with one that turns once and reaches the same two ends.',
    'So the figure covers one stretch without a gap. Say it reaches from `left` to `right` with the start in between. How many steps does that take, if you go to the nearer end first?',
    'What happens to that number when `right` moves on to the next heap, and what when `left` does? Each of them only ever pushes it one way.',
  ],
  asks: {
    views: { bridge: { type: 'line', label: 'heaps on the bridge' }, heaps: { type: 'row', label: 'coins in each heap' } },
    *steps({ places, coins, start }) {
      const draw = (say, walk, look = 'good') => { const got = walk ? range(0, places.length).filter((i) => places[i] >= walk[0] && places[i] <= walk[1]) : []; return { say, bridge: bridgeOf(places, start, { [look]: got.map((i) => places[i]) }, walk), heaps: heapsOf(coins, { [look]: got }) } }
      yield draw('Seven heaps on a bridge. The figure stands at 7 and can take six steps.')
      yield draw('Six steps to the left reach place 1. That brings 5 + 2 + 4 = 11 coins.', [1, 7], 'pair')
      yield draw('To the right, six steps reach place 13. 3 + 7 + 1 are 11 coins as well.', [7, 13], 'pair')
      yield draw('From 6 to 12 would be 16 coins. But one step left, one back and five right make seven, one too many.', [6, 12], 'bad')
      yield draw('One step left, one back and four to the right make six. That brings 5 + 3 + 7 = 15 coins.', [6, 11])
      yield draw('No other walk brings more. Return 15.', [6, 11])
    },
  },
  hidden: [
    { name: 'The only heap is too far away', in: { places: [4], coins: [9], start: 2, k: 1 }, breaks: 'Taking at least one heap in any case. Here none can be reached, and the answer is 0.' },
    { name: 'First right, then left', in: { places: [2, 7, 8], coins: [5, 1, 4], start: 6, k: 8 }, breaks: 'Going left first each time. Two steps right and six left make 8, the other way round it would be 10.', catches: ['Always goes left first', 'Goes one way only'] },
    { name: 'A heap under the feet', in: { places: [3, 5, 6], coins: [2, 7, 2], start: 5, k: 4 }, breaks: 'Counting the heap at the start for the way left and again for the way right.', catches: ['Counts the heap at the start twice'] },
    { name: 'Poor heaps near by', in: { places: [3, 6, 9, 15], coins: [1, 1, 1, 8], start: 8, k: 7 }, breaks: 'Going to the nearest heap each time. The steps are used up before the heap with 8 coins is reached.', catches: ['Goes to the nearest heap each time'] },
    { name: 'Six places wide, more than six steps', in: { places: [4, 10], coins: [3, 3], start: 6, k: 6 }, breaks: 'Comparing the width of the stretch with k. From 4 to 10 is six places, but the two steps to the left have to be walked back.', catches: ['Forgets the way back'] },
    { name: 'All heaps on one side', in: { places: [2, 3, 9], coins: [4, 6, 1], start: 20, k: 17 }, breaks: 'Expecting a heap on both sides of the start. All of them lie to the left here, and 17 steps reach the second one.', catches: ['Wants a heap on both sides'] },
    { name: 'More coins than 32 bits hold', in: { places: [0, 400000000, 1000000000], coins: [1000000000, 1000000000, 1000000000], start: 300000000, k: 1400000000 }, breaks: 'Adding up in 32 bits. All three heaps can be reached, and they hold 3,000,000,000 coins.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, k reaches a part', size: 200000, make: 'random', breaks: 'Walking on from every first heap. About 80,000 heaps can be reached in one go here.', catches: ['each-stretch', 'Adds up in 32 bits'] },
    { name: 'Largest size, few steps', size: 200000, make: (r, n) => ({ places: range(0, n).map((i) => i * 7 + r.int(0, 6)), coins: r.ints(n, 1, 9), start: 3 * n, k: 300 }), breaks: 'Small slips that decide about a single heap, in a window of some forty heaps.', catches: ['Forgets the way back', 'Goes one way only'] },
    { name: 'Largest size, steps for everything', size: 200000, make: (r, n) => ({ places: range(0, n).map((i) => i * 4999), coins: Array(n).fill(1000000000), start: 500000000, k: 2000000000 }), want: ({ coins }) => coins.length * 1000000000, breaks: 'A sum in 32 bits, and a start + k that no longer fits. Every heap can be picked up.', catches: ['each-stretch', 'Adds up in 32 bits'] },
    { name: 'Largest size, start at the very left', size: 200000, make: (r, n) => ({ places: range(0, n).map((i) => i * 5), coins: r.ints(n, 1, 1000), start: 0, k: 5 * n }), breaks: 'Letting the left end move although that makes the way no shorter. All heaps lie to the right of the start.', catches: ['each-stretch'] },
    { name: 'Largest size, start behind the end', size: 200000, make: (r, n) => ({ places: range(0, n).map((i) => i * 3), coins: r.ints(n, 1, 1000), start: 1000000000, k: 1000000000 }), want: ({ coins }) => sumOf(coins), breaks: 'A window that has to hold the start. Here the figure walks for a long time before it meets the first heap.', catches: ['Wants a heap on both sides', 'each-stretch'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    if (n > 10) return { places: range(0, n).map((i) => i * 4999 + r.int(0, 4998)), coins: r.ints(n, 1, 1000000000), start: 2500 * n, k: 2000 * n }
    const top = n + r.int(2, 9), start = r.int(0, top)
    return { places: spread(r, n, top), coins: r.ints(n, 1, r.pick([3, 9])), start, k: r.int(0, top + 3) }
  },
  worst: (n) => ({ places: range(0, n).map((i) => i * 3), coins: range(0, n).map((i) => 1 + ((i * 7919) % 1000)), start: n, k: 6 * n }),

  approaches: [
    {
      id: 'each-stretch',
      name: 'Try every first and last heap',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From every first heap the last one runs to the right until the steps are used up. If k is large, that is half of n² pairs: 20 billion for 200,000 heaps.',
      idea: [
        'Turning more than once never pays. Whoever goes a little to one side, then to the other, then back again, could have gone all the way on the first side at once. So the figure covers one stretch, and it goes to the nearer end first.',
        'If the start lies between `left` and `right`, the figure crosses the whole stretch once and the shorter part of it a second time. If the start lies outside, it just walks to the far end. Try all stretches from heap to heap, as long as `k` is enough.',
      ],
      right: 'The formula covers all three cases: `right − left`, plus the distance from the start to the nearer end. If the start is left of both, the two parts add up to the way to the far end. Ends without a heap are of no use, so trying heaps is enough. And for a fixed first heap the way only grows, so you may stop when it is too long.',
      use: 'For a few thousand heaps, and to find out whether a quicker way got the length of the walk right.',
      views: { bridge: { type: 'line', label: 'heaps on the bridge' }, heaps: { type: 'row', label: 'coins in each heap' } },
      *steps({ places, coins, start, k }) {
        const n = places.length
        let best = 0
        yield { at: 'begin', say: `The figure stands at ${start} and has ${stepsOf(k)}. Let every heap be the first of the stretch once.`, vars: { k, best }, bridge: bridgeOf(places, start), heaps: heapsOf(coins) }
        for (let left = 0; left < n; left++) {
          let sum = 0, right = left
          while (right < n && wayOf(places[left], places[right], start) <= k) { sum += coins[right]; right++ }
          const last = right - 1, better = sum > best, far = right < n ? wayOf(places[left], places[right], start) : null
          if (better) best = sum
          const reach = last >= left
          yield { at: [...(reach ? ['add'] : []), ...(better ? ['better'] : []), ...(right < n ? ['stop'] : [])], say: reach ? `From ${places[left]} to ${places[last]} takes ${stepsOf(wayOf(places[left], places[last], start))} and brings ${coinsOf(sum)}.${far !== null ? ` ${places[right]} would take ${far}.` : ' There is no heap behind it.'}` : `The heap at ${places[left]} alone is ${stepsOf(far)} away. That is too far.`, vars: { k, best }, bridge: bridgeOf(places, start, reach ? { [better ? 'good' : 'pair']: places.slice(left, right) } : { bad: [places[left]] }, reach ? [Math.min(start, places[left]), Math.max(start, places[last])] : undefined), heaps: heapsOf(coins, reach ? { [better ? 'good' : 'pair']: range(left, right) } : { bad: [left] }) }
        }
        yield { at: 'end', say: `Every first heap had its turn. ${coinsOf(best)} ${best === 1 ? 'is' : 'are'} the most.`, vars: { k, best }, bridge: bridgeOf(places, start), heaps: heapsOf(coins) }
        return best
      },
      code: {
        python: `
def most_coins(places, coins, start, k):
    best = 0                                     #@ begin
    for left in range(len(places)):
        total = 0
        for right in range(left, len(places)):
            a, b = places[left], places[right]
            if b - a + min(abs(start - a), abs(b - start)) > k:
                break                            #@ stop
            total += coins[right]                #@ add
            if total > best:
                best = total                     #@ better
    return best                                  #@ end
`,
        js: `
function mostCoins(places, coins, start, k) {
  const n = places.length;                           //@ begin
  let best = 0;                                      //@ begin
  for (let left = 0; left < n; left++) {
    let sum = 0;
    for (let right = left; right < n; right++) {
      const a = places[left], b = places[right];
      const way = b - a + Math.min(Math.abs(start - a), Math.abs(b - start));
      if (way > k) break;                            //@ stop
      sum += coins[right];                           //@ add
      if (sum > best) best = sum;                    //@ better
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long mostCoins(int[] places, int[] coins, int start, int k) {
    int n = places.length;                           //@ begin
    long best = 0;                                   //@ begin
    for (int left = 0; left < n; left++) {
      long sum = 0;
      for (int right = left; right < n; right++) {
        int a = places[left], b = places[right];
        long way = (long) b - a + Math.min(Math.abs(start - a), Math.abs(b - start));
        if (way > k) break;                          //@ stop
        sum += coins[right];                         //@ add
        if (sum > best) best = sum;                  //@ better
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long mostCoins(const vector<int>& places, const vector<int>& coins, int start, int k) {
  int n = places.size();                             //@ begin
  long long best = 0;                                //@ begin
  for (int left = 0; left < n; left++) {
    long long sum = 0;
    for (int right = left; right < n; right++) {
      int a = places[left], b = places[right];
      long long way = (long long)b - a + min(abs(start - a), abs(b - start));
      if (way > k) break;                            //@ stop
      sum += coins[right];                           //@ add
      if (sum > best) best = sum;                    //@ better
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'turn-at-each-heap',
      name: 'Turn at each heap and search the other end',
      time: 'O(n · log n)', space: 'O(n)',
      cost: 'Each heap is the turning point once, and two binary searches of about 18 looks find out what the rest of the steps brings. The prefix sums take one more walk.',
      idea: [
        'There is one turn at most, and it happens at a heap. So choose the heap where the figure turns. Say it is `away` steps from the start. Walking there and back costs `2 · away`, and what is left of `k` goes to the other side.',
        'Then the stretch is known: from the turning point to a place on the other side of the start. Prefix sums tell how many coins lie before a heap, and binary search finds the first and the last heap of the stretch.',
        'If the steps are not enough for the way back to the start, the walk ends on this side, and the stretch goes from the heap to the start.',
      ],
      right: 'In the best walk let the heap at the end that is reached first be the turning point. Going farther on the other side is never worse, because every heap has at least one coin and none takes any away. A walk to one side only is covered by its last heap, with nothing left for the way back.',
      use: 'When there are many questions with other starts and other `k` but few heaps to turn at. The prefix sums stay the same.',
      views: { bridge: { type: 'line', label: 'heaps on the bridge' }, heaps: { type: 'row', label: 'coins in each heap' }, sums: { type: 'row', label: 'coins in the first 0, 1, 2 … heaps' } },
      *steps({ places, coins, start, k }) {
        const n = places.length, sums = [0]
        for (const c of coins) sums.push(sums.at(-1) + c)
        let best = 0
        yield { at: 'sums', say: 'Add up the coins once from the left. Then each stretch is one subtraction.', vars: { k, best }, bridge: bridgeOf(places, start), heaps: heapsOf(coins), sums: { cells: sums } }
        for (let i = 0; i < n; i++) {
          const place = places[i], away = Math.abs(start - place)
          if (away > k) { yield { at: 'far', say: `The heap at ${place} is ${stepsOf(away)} away, too far for ${k}.`, vars: { k, best }, bridge: bridgeOf(places, start, { bad: [place] }), heaps: heapsOf(coins, { bad: [i] }), sums: { cells: sums } }; continue }
          const rest = Math.max(0, k - 2 * away), walk = place <= start ? [place, start + rest] : [start - rest, place]
          const from = places.findIndex((p) => p >= walk[0]), behind = places.filter((p) => p <= walk[1]).length, got = sums[behind] - sums[from], better = got > best
          if (better) best = got
          const edge = [Math.max(walk[0], Math.max(0, Math.min(start, places[0]) - 1)), Math.min(walk[1], Math.max(start, places.at(-1)) + 1)]
          yield { at: ['turn', ...(better ? ['better'] : [])], say: `${away ? `Turn at ${place}: there and back takes ${2 * away}${2 * away > k ? `, more than ${k}, so stay on this side` : `, and ${rest} ${rest === 1 ? 'is' : 'are'} left for the other side`}` : `Turn at ${place}, where the figure stands: all ${stepsOf(k)} go to the right`}. ${sums[behind]} − ${sums[from]} = ${got}${better ? '.' : ', no more than before.'}`, vars: { k, best }, bridge: bridgeOf(places, start, { now: [place], [better ? 'good' : 'pair']: places.slice(from, behind).filter((p) => p !== place) }, edge), heaps: heapsOf(coins, { [better ? 'good' : 'pair']: range(from, behind) }), sums: { cells: sums, tone: { now: [from, behind] } } }
        }
        yield { at: 'end', say: `No turning point is left. The most is ${coinsOf(best)}.`, vars: { k, best }, bridge: bridgeOf(places, start), heaps: heapsOf(coins), sums: { cells: sums } }
        return best
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def most_coins(places, coins, start, k):
    sums = [0]                                   #@ sums
    for heap in coins:                           #@ sums
        sums.append(sums[-1] + heap)             #@ sums
    best = 0                                     #@ sums
    for place in places:
        away = abs(start - place)
        if away > k:
            continue                             #@ far
        rest = max(0, k - 2 * away)              #@ turn
        low = place if place <= start else start - rest    #@ turn
        high = start + rest if place <= start else place   #@ turn
        got = sums[bisect_right(places, high)] - sums[bisect_left(places, low)]  #@ turn
        if got > best:                           #@ turn
            best = got                           #@ better
    return best                                  #@ end
`,
        js: `
// How many heaps lie to the left of this place
function countBefore(places, place) {
  let low = 0, high = places.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (places[mid] < place) low = mid + 1;
    else high = mid;
  }
  return low;
}

function mostCoins(places, coins, start, k) {
  const sums = [0];                                  //@ sums
  for (const heap of coins) sums.push(sums[sums.length - 1] + heap);  //@ sums
  let best = 0;                                      //@ sums
  for (const place of places) {
    const away = Math.abs(start - place);
    if (away > k) continue;                          //@ far
    const rest = Math.max(0, k - 2 * away);          //@ turn
    const low = place <= start ? place : start - rest;   //@ turn
    const high = place <= start ? start + rest : place;  //@ turn
    const got = sums[countBefore(places, high + 1)] - sums[countBefore(places, low)];  //@ turn
    if (got > best) best = got;                      //@ better
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  // How many heaps lie to the left of this place
  static int countBefore(int[] places, long place) {
    int low = 0, high = places.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (places[mid] < place) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static long mostCoins(int[] places, int[] coins, int start, int k) {
    int n = places.length;                           //@ sums
    long[] sums = new long[n + 1];                   //@ sums
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + coins[i];  //@ sums
    long best = 0;                                   //@ sums
    for (int place : places) {
      long away = Math.abs(start - place);
      if (away > k) continue;                        //@ far
      long rest = Math.max(0, k - 2 * away);         //@ turn
      long low = place <= start ? place : start - rest;   //@ turn
      long high = place <= start ? start + rest : place;  //@ turn
      long got = sums[countBefore(places, high + 1)] - sums[countBefore(places, low)];  //@ turn
      if (got > best) best = got;                    //@ better
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long mostCoins(const vector<int>& places, const vector<int>& coins, int start, int k) {
  vector<long long> sums = {0};                      //@ sums
  for (int heap : coins) sums.push_back(sums.back() + heap);  //@ sums
  long long best = 0;                                //@ sums
  auto countBefore = [&](long long place) {
    return lower_bound(places.begin(), places.end(), place) - places.begin();
  };
  for (int place : places) {
    long long away = abs(start - place);
    if (away > k) continue;                          //@ far
    long long rest = max(0LL, k - 2 * away);         //@ turn
    long long low = place <= start ? place : start - rest;   //@ turn
    long long high = place <= start ? start + rest : place;  //@ turn
    long long got = sums[countBefore(high + 1)] - sums[countBefore(low)];  //@ turn
    if (got > best) best = got;                      //@ better
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'window-with-an-odd-length',
      name: 'A window measured in steps',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each heap comes into the window once and leaves it once at most. That is at most 400,000 moves, and only the two ends and one sum are kept.',
      idea: [
        'The figure covers a stretch, so let a window slide over the heaps. What is unusual is only its length: not the number of heaps, and not the distance from end to end, but the **steps** of the walk. That is the width plus the way from the start to the nearer end.',
        'Bring in the next heap on the right and its coins. As long as the walk takes more than `k` steps, drop the heap on the left. Then compare the sum with the best.',
      ],
      right: [
        'Moving the right end out never makes the walk shorter, and moving the left end in never makes it longer. So a left end that is too far out for one right end is too far out for all later ones, and it may go for good.',
        'For each right end the window thus stops at the leftmost heap that still works. More heaps mean more coins, so this is the best stretch with that right end, and every right end comes up once.',
        'If all heaps of the window lie to the right of the start and the last one is too far away, dropping does not help. The window runs empty, which is the right answer for this right end.',
      ],
      use: 'Whenever the cost of a stretch can only grow when it gets longer, however strange the formula is.',
      views: { bridge: { type: 'line', label: 'heaps on the bridge' }, heaps: { type: 'row', label: 'coins in each heap' } },
      *steps({ places, coins, start, k }) {
        const n = places.length
        let left = 0, sum = 0, best = 0
        yield { at: 'begin', say: 'The window is empty. Heaps come in on the right, one after the other.', vars: { k, sum, best }, bridge: bridgeOf(places, start), heaps: heapsOf(coins) }
        for (let right = 0; right < n; right++) {
          const first = left, place = places[right], way = wayOf(places[left], place, start)
          sum += coins[right]
          while (left <= right && wayOf(places[left], place, start) > k) sum -= coins[left++]
          const better = sum > best, dropped = left - first, now = left <= right ? wayOf(places[left], place, start) : 0
          if (better) best = sum
          const gone = places.slice(first, left)
          const middle = !dropped ? `From ${places[left]} that takes ${stepsOf(way)}.` : left > right ? `Even alone it is ${stepsOf(Math.abs(place - start))} away, so the window runs empty.` : `From ${places[first]} that would take ${way}, so ${gone.join(' and ')} ${dropped === 1 ? 'goes' : 'go'}. Now it takes ${now}.`
          yield { at: ['join', ...(dropped ? ['drop'] : []), ...(better ? ['better'] : [])], say: `The heap at ${place} comes in. ${middle} ${left > right ? '' : `${coinsOf(sum)}${better ? ', the best so far.' : '.'}`}`.trim(), vars: { k, sum, best }, bridge: bridgeOf(places, start, { bad: gone, [better ? 'good' : 'pair']: places.slice(left, right + 1) }, left <= right ? [Math.min(start, places[left]), Math.max(start, place)] : undefined), heaps: { cells: coins, tone: { bad: range(first, left), gone: range(0, first), [better ? 'good' : 'pair']: range(left, right + 1) }, span: left <= right ? { window: [left, right] } : {} } }
        }
        yield { at: 'end', say: `The last heap had its turn. At most ${coinsOf(best)} can be picked up.`, vars: { k, best }, bridge: bridgeOf(places, start), heaps: { cells: coins } }
        return best
      },
      code: {
        python: `
def most_coins(places, coins, start, k):
    def steps(a, b):
        return b - a + min(abs(start - a), abs(b - start))

    left = total = best = 0                      #@ begin
    for right, place in enumerate(places):
        total += coins[right]                    #@ join
        while left <= right and steps(places[left], place) > k:
            total -= coins[left]                 #@ drop
            left += 1                            #@ drop
        if total > best:
            best = total                         #@ better
    return best                                  #@ end
`,
        js: `
function mostCoins(places, coins, start, k) {
  const steps = (a, b) => b - a + Math.min(Math.abs(start - a), Math.abs(b - start));
  let left = 0, sum = 0, best = 0;                   //@ begin
  for (let right = 0; right < places.length; right++) {
    sum += coins[right];                             //@ join
    while (left <= right && steps(places[left], places[right]) > k) {
      sum -= coins[left];                            //@ drop
      left++;                                        //@ drop
    }
    if (sum > best) best = sum;                      //@ better
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long steps(long a, long b, long start) {
    return b - a + Math.min(Math.abs(start - a), Math.abs(b - start));
  }

  static long mostCoins(int[] places, int[] coins, int start, int k) {
    int left = 0;                                    //@ begin
    long sum = 0, best = 0;                          //@ begin
    for (int right = 0; right < places.length; right++) {
      sum += coins[right];                           //@ join
      while (left <= right && steps(places[left], places[right], start) > k) {
        sum -= coins[left];                          //@ drop
        left++;                                      //@ drop
      }
      if (sum > best) best = sum;                    //@ better
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long mostCoins(const vector<int>& places, const vector<int>& coins, int start, int k) {
  auto steps = [&](long long a, long long b) {
    return b - a + min(llabs(start - a), llabs(b - start));
  };
  int left = 0, n = places.size();                   //@ begin
  long long sum = 0, best = 0;                       //@ begin
  for (int right = 0; right < n; right++) {
    sum += coins[right];                             //@ join
    while (left <= right && steps(places[left], places[right]) > k) {
      sum -= coins[left];                            //@ drop
      left++;                                        //@ drop
    }
    if (sum > best) best = sum;                      //@ better
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes one way only',
      js: `
function mostCoins(places, coins, start, k) {
  let toLeft = 0, toRight = 0;
  for (let i = 0; i < places.length; i++) {
    if (places[i] <= start && start - places[i] <= k) toLeft += coins[i];
    if (places[i] >= start && places[i] - start <= k) toRight += coins[i];
  }
  return Math.max(toLeft, toRight);
}
`,
    },
    {
      name: 'Forgets the way back',
      js: `
function mostCoins(places, coins, start, k) {
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < places.length; right++) {
    sum += coins[right];
    while (left <= right && Math.max(places[right], start) - Math.min(places[left], start) > k) {
      sum -= coins[left++];
    }
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Always goes left first',
      js: `
function mostCoins(places, coins, start, k) {
  const steps = (a, b) => (a >= start ? b - start : b <= start ? start - a : 2 * (start - a) + b - start);
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < places.length; right++) {
    sum += coins[right];
    while (left <= right && steps(places[left], places[right]) > k) sum -= coins[left++];
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Goes to the nearest heap each time',
      js: `
function mostCoins(places, coins, start, k) {
  let right = places.findIndex((place) => place >= start);
  if (right < 0) right = places.length;
  let left = right - 1, at = start, rest = k, sum = 0;
  while (left >= 0 || right < places.length) {
    const toLeft = left >= 0 ? at - places[left] : Infinity;
    const toRight = right < places.length ? places[right] - at : Infinity;
    if (Math.min(toLeft, toRight) > rest) break;
    const next = toLeft <= toRight ? left-- : right++;
    rest -= Math.abs(places[next] - at);
    at = places[next];
    sum += coins[next];
  }
  return sum;
}
`,
    },
    {
      name: 'Counts the heap at the start twice',
      js: `
function mostCoins(places, coins, start, k) {
  const between = (a, b) => places.reduce((sum, place, i) => (place >= a && place <= b ? sum + coins[i] : sum), 0);
  if (places.length > 2000) return between(start - k, start + k);
  let best = 0;
  for (const place of places) {
    const away = Math.abs(start - place), rest = Math.max(0, k - 2 * away);
    if (away > k) continue;
    const got = place <= start ? between(place, start) + between(start, start + rest) : between(start, place) + between(start - rest, start);
    best = Math.max(best, rest > 0 && place !== start ? got : between(Math.min(place, start), Math.max(place, start)));
  }
  return best;
}
`,
    },
    {
      name: 'Wants a heap on both sides',
      js: `
function mostCoins(places, coins, start, k) {
  const steps = (a, b) => b - a + Math.min(Math.abs(start - a), Math.abs(b - start));
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < places.length; right++) {
    sum += coins[right];
    while (left <= right && steps(places[left], places[right]) > k) sum -= coins[left++];
    if (left <= right && places[left] <= start && start <= places[right]) best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function mostCoins(places, coins, start, k) {
  const steps = (a, b) => b - a + Math.min(Math.abs(start - a), Math.abs(b - start));
  let left = 0, sum = 0, best = 0;
  for (let right = 0; right < places.length; right++) {
    sum = (sum + coins[right]) | 0;
    while (left <= right && steps(places[left], places[right]) > k) sum = (sum - coins[left++]) | 0;
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the width for the way', text: 'A stretch that reaches 2 to the left and 4 to the right of the start is 6 wide, but it takes 8 steps: the shorter side is walked there and back.', wrong: 'Forgets the way back', shows: { places: [4, 10], coins: [3, 3], start: 6, k: 6 } },
    { title: 'Going to the nearest heap', text: 'The next heap is cheap now, but it can lead away from where the coins are. The choice has to be made for the whole walk at once.', wrong: 'Goes to the nearest heap each time', shows: { places: [3, 6, 9, 15], coins: [1, 1, 1, 8], start: 8, k: 7 } },
    { title: 'Always the same side first', text: 'The side that is walked twice should be the shorter one, and that can be either. Taking the smaller of the two distances settles it.', wrong: 'Always goes left first', shows: { places: [2, 7, 8], coins: [5, 1, 4], start: 6, k: 8 } },
    { title: 'The heap at the start', text: 'If you add up the coins to the left and to the right of the start on their own, a heap right at the start belongs to both sums. Take it off once, or work with one stretch from end to end.', wrong: 'Counts the heap at the start twice', shows: { places: [3, 5, 6], coins: [2, 7, 2], start: 5, k: 4 } },
  ],
  questions: [
    { q: 'Why is one turn always enough?', a: 'The coins you get depend only on how far you get on either side. Both ends are reached with a single turn: go to the nearer end, turn, go to the farther one. Every further turn walks over places that are empty by then.' },
    { q: 'What if the figure has to come back to the start?', a: 'Then both sides are walked twice and the way is `2 · (right − left)`, with the start counted as part of the stretch. The window works just the same with that formula.' },
    { q: 'Does the window still work if some heaps cost coins?', a: 'No. Then more heaps are not always better, and the widest window for a right end need not be the best. You would keep prefix sums and ask for the smallest one among all left ends that are allowed, with a queue kept in order.' },
    { q: 'Why does the window have to be allowed to run empty?', a: 'A heap may be too far away even by itself. If the loop kept at least one heap in the window, such a heap would be counted although nobody can get there.' },
  ],
  related: ['shortest-stretch-with-enough-sum', 'longest-stretch-with-at-most-k-kinds', 'longest-stretch-when-d-neighbours-are-free', 'take-from-both-ends-until-the-sum-is-x'],
}
