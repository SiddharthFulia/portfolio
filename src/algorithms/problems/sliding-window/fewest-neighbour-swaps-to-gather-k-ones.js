const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const swapsOf = (n) => `${n} ${n === 1 ? 'swap' : 'swaps'}`
const emptyOf = (n) => `${n} empty ${n === 1 ? 'glass' : 'glasses'}`
const placesOf = (glasses) => glasses.flatMap((g, i) => (g ? [i] : []))
const beforeOf = (glasses) => placesOf(glasses).map((place, rank) => place - rank)
// The shelf after the full glasses first … first + k − 1 have met: each gets the same number of empty ones in front of it
function gathered(glasses, first, k, meet) {
  const places = placesOf(glasses), cells = Array(glasses.length).fill(0), together = range(first, first + k).map((rank) => meet + rank)
  for (const [rank, place] of places.entries()) cells[rank >= first && rank < first + k ? meet + rank : place] = 1
  return { cells, tone: { good: together } }
}
const listed = (list) => (list.length > 8 ? `${list.slice(0, 7).join(', ')} …` : list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 4029,
  title: 'Fewest neighbour swaps to gather k ones',
  also: ['minimum adjacent swaps for k consecutive ones', 'gather k ones with adjacent swaps', 'group ones together, adjacent swaps only'],
  level: 'hard',
  sections: ['greedy', 'sorting'],
  parts: { 'sliding-window': 'window-with-a-table', greedy: 'neighbours', sorting: 'swaps-and-flips' },
  tags: ['sliding window', 'prefix sums', 'greedy', 'maths'],
  topics: ['arrays'],
  about: 'Only neighbours may change places. Find the fewest swaps after which k ones of a row stand side by side.',

  task: [
    'On a long shelf behind a bar stand glasses, one beside the other. In `glasses` a 1 is a full one and a 0 is an empty one.',
    'A waiter wants to slide his tray under exactly `k` full glasses at once, so they have to stand side by side, without an empty one between them. In one swap he lets two glasses that stand next to each other change places.',
    'Return the fewest swaps that are enough. It does not matter where on the shelf the `k` full glasses meet, nor which ones they are. There are always at least `k` full glasses.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: {
      glasses: { type: 'int[]', label: 'Glasses, 1 is full', min: 0, max: 1, least: 1, upTo: 200000, most: 10 },
      k: { type: 'int', label: 'Full glasses for the tray k', min: 1, max: 200000, most: 10 },
    },
    gives: 'long',
    valid: ({ glasses, k }) => { const full = sumOf(glasses); return k > full ? `Full glasses for the tray k: only ${full} on the shelf ${full === 1 ? 'is' : 'are'} full, so k can be ${full} at most.` : undefined },
  },
  examples: [
    { in: { glasses: [1, 0, 1, 0, 0, 1, 1, 0, 0, 1], k: 4 }, out: 4, why: 'The last four full ones meet in the middle: the left one moves two places to the right, the last one two places to the left. The first four stand closer together, but they need five swaps.' },
    { in: { glasses: [1, 0, 0, 1, 0], k: 2 }, out: 2, why: 'Two empty glasses stand between them, and each swap gets rid of one.' },
    { in: { glasses: [0, 1, 1, 1, 0, 1], k: 3 }, out: 0, why: 'Three full ones stand side by side already.' },
  ],
  limits: [
    { is: '1 to 200,000 glasses', so: 'If half of 160,000 full glasses go on the tray, there are 80,001 groups of 80,000. Going through each of them is too slow.' },
    { is: 'k from 1 to the number of full glasses', so: 'The answer can be 5,000,000,000, which is more than 32 bits hold.' },
  ],
  hints: [
    'It never pays to jump over a full glass: swapping two full ones changes nothing. So which full glasses can end up side by side in the cheapest plan?',
    'Forget the places. Count for each full glass how many empty ones stand to the left of it. What do two full glasses side by side have in common, and what does one swap do to these counts?',
    'Now `k` neighbours in a rising list of numbers have to become equal, and each step changes one of them by 1. Pair the smallest with the largest: how many steps do these two need at least?',
  ],
  asks: {
    views: { glasses: { type: 'row', label: 'glasses, 1 is full' } },
    *steps({ glasses }) {
      const draw = (say, cells = glasses, tone = {}) => ({ say, glasses: { cells, tone } })
      yield draw('Ten glasses, five of them full. The tray needs four full ones side by side.')
      yield draw('Only neighbours may change places. This full glass and the empty one behind it do.', glasses, { now: [2, 3] })
      yield draw('That was one swap. The full one has moved on by one place.', [1, 0, 0, 1, 0, 1, 1, 0, 0, 1], { now: [2, 3] })
      yield draw('Swapping it with the glass at the end of the shelf is not allowed. They are no neighbours.', [1, 0, 0, 1, 0, 1, 1, 0, 0, 1], { bad: [3, 9] })
      yield draw('One more swap, and three full ones stand side by side.', [1, 0, 0, 0, 1, 1, 1, 0, 0, 1], { pair: [4, 5, 6] })
      yield draw('Two swaps bring the last one over. Four in a row after 4 swaps, and fewer are not enough.', [1, 0, 0, 0, 1, 1, 1, 1, 0, 0], { good: [4, 5, 6, 7] })
    },
  },
  hidden: [
    { name: 'One full glass', in: { glasses: [1], k: 1 }, breaks: 'Looking for a partner. A single full glass is ready for the tray, with 0 swaps.' },
    { name: 'Two pairs and a wide gap', in: { glasses: [1, 1, 0, 0, 0, 1, 1], k: 4 }, breaks: 'Counting the empty glasses in between once. Each of them has to get past two full ones, whichever way it goes.', catches: ['Counts each empty glass once', 'Counts swaps of any two places'] },
    { name: 'One stands far away', in: { glasses: [1, 0, 0, 0, 0, 0, 1, 1, 1], k: 4 }, breaks: 'Meeting at the average. The three that stand together should stay where they are, and only the lonely one moves.', catches: ['Meets at the average', 'Brings all to the first one'] },
    { name: 'Two against one', in: { glasses: [0, 1, 1, 0, 0, 0, 1], k: 3 }, breaks: 'Letting the two that stand together walk a part of the way. Each step of theirs costs two swaps and saves one.', catches: ['Meets at the average'] },
    { name: 'Every second one is full', in: { glasses: [1, 0, 1, 0, 1], k: 3 }, breaks: 'Counting the way to the middle glass itself. Its place is taken, so each neighbour can stop one place earlier.', catches: ['Forgets that each glass needs its own place'] },
    { name: 'The wider group is cheaper', in: { glasses: [1, 1, 0, 0, 1, 1, 0, 1], k: 4 }, breaks: 'Choosing the group that covers the shortest stretch. The first four do, with 4 swaps, but the last four need only 3.', catches: ['Takes the tightest group'] },
    { name: 'The last group is the best', in: { glasses: [1, 0, 0, 1, 0, 0, 1, 1], k: 2 }, breaks: 'A loop that ends one group too early. The last two full glasses are side by side already.', catches: ['Leaves out the last group'] },
    { name: 'Together at the very end', in: { glasses: [1, 0, 1, 0, 1, 1, 1], k: 3 }, breaks: 'Comparing before the last full glass has joined. Only the last group of three costs nothing.', catches: ['Leaves out the last group'] },
    { name: 'Largest size, small trays', size: 200000, make: (r, n) => { const glasses = r.list(n, () => (r.chance(0.02) ? 1 : 0)); glasses[0] = 1; return { glasses, k: Math.min(6, sumOf(glasses)) } }, breaks: 'Small slips at the edge of the window, on a shelf where only every fiftieth glass is full.', catches: ['Takes the tightest group', 'Forgets that each glass needs its own place', 'Meets at the average'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through 80,000 glasses again for each of the 80,000 groups.', catches: ['each-empty-glass'] },
    { name: 'Largest size, all but ten', size: 200000, make: (r, n) => { const glasses = r.list(n, () => r.int(0, 1)); glasses[0] = 1; return { glasses, k: Math.max(1, sumOf(glasses) - 10) } }, breaks: 'Counting the swaps in 32 bits. About 100,000 full glasses move 25,000 places each.', catches: ['Counts the swaps in 32 bits'] },
    { name: 'Largest size, full and empty in turn', size: 200000, make: (r, n) => { const glasses = range(0, n).map((i) => (i % 2 ? 0 : 1)); return { glasses, k: sumOf(glasses) } }, want: ({ k }) => Math.floor((k * k) / 4), breaks: 'Bringing all to one end, which doubles the work. And 2,500,000,000 swaps do not fit into 32 bits.', catches: ['Brings all to the first one', 'Counts the swaps in 32 bits'] },
    { name: 'Largest size, two crowds', size: 200000, make: (r, n) => { const side = n >> 2; return { glasses: range(0, n).map((i) => (i < side || i >= n - side ? 1 : 0)), k: 2 * side } }, want: ({ glasses, k }) => (glasses.length - k) * (k / 2), breaks: 'The most swaps there can be, 5,000,000,000: half of the full glasses have to cross 100,000 empty ones.', catches: ['Counts the swaps in 32 bits', 'Counts each empty glass once'] },
    { name: 'Largest size, no empty glass', size: 200000, make: (r, n) => ({ glasses: Array(n).fill(1), k: n >> 1 }), want: () => 0, breaks: 'Working out all 100,001 groups although nothing has to move at all.', catches: ['each-empty-glass'] },
    { name: 'Largest size, one tray for all', size: 200000, make: (r, n) => ({ glasses: Array(n).fill(1), k: n }), want: () => 0, breaks: 'Adding up the distances between places. 200,000 full glasses stand far apart, and yet nothing has to be swapped.', catches: ['Forgets that each glass needs its own place'] },
  ],
  random: (r, n = r.int(1, 10)) => {
    const often = n > 12 ? 0.8 : r.pick([0.3, 0.5, 0.7]), glasses = r.list(n, () => (r.chance(often) ? 1 : 0))
    if (!glasses.includes(1)) glasses[r.int(0, n - 1)] = 1
    const full = sumOf(glasses)
    return { glasses, k: n > 12 ? Math.max(1, full >> 1) : r.int(1, full) }
  },
  worst: (n) => { const glasses = Array.from({ length: n }, (_, i) => (i % 5 ? 1 : 0)); glasses[0] = 1; return { glasses, k: Math.max(1, sumOf(glasses) >> 1) } },

  approaches: [
    {
      id: 'each-empty-glass',
      name: 'Send every empty glass out of the group',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'For each group of k full glasses, all k − 1 gaps between them are read. With 160,000 full glasses and k = 80,000 that is 6.4 billion gaps.',
      idea: [
        'The `k` glasses for the tray should be neighbours among the full ones, with no other full glass between them. So there are only as many groups to try as there are full glasses to begin with.',
        'Now look at the empty glasses inside such a group. Each of them has to leave it, to the left or to the right, and on its way it changes places with every full glass on that side. It takes the side with fewer of them.',
      ],
      right: 'When the group stands together, every empty glass has all full ones of the group on one side. So it must have passed either those on its left or those on its right, one swap for each. That is the least, and it can be reached: empty glasses never get in the way of each other, because two of them need no swap.',
      use: 'To understand where the swaps come from, and for short shelves.',
      views: { glasses: { type: 'row', label: 'glasses, 1 is full' } },
      *steps({ glasses, k }) {
        const places = placesOf(glasses), count = places.length - k + 1
        let best = Infinity
        const shown = () => (best === Infinity ? null : best)
        yield { at: 'begin', say: `The full glasses stand at ${listed(places)}, counted from 0. That makes ${count} ${count === 1 ? 'group' : 'groups'} of ${k}.`, vars: { k }, glasses: { cells: glasses, tone: { now: places } } }
        for (let first = 0; first < count; first++) {
          let price = 0
          const group = places.slice(first, first + k), span = { group: [group[0], group.at(-1)] }
          for (let j = 1; j < k; j++) {
            const gap = group[j] - group[j - 1] - 1, side = Math.min(j, k - j), leftSide = j <= k - j
            price += gap * side
            if (gap) yield { at: 'gap', say: `${emptyOf(gap)} here, with ${j} full on the left and ${k - j} on the right. ${side === j && side === k - j ? 'Either side costs' : `The ${leftSide ? 'left' : 'right'} side costs`} ${gap} · ${side} = ${swapsOf(gap * side)}.`, vars: { k, price, best: shown() }, glasses: { cells: glasses, span, tone: { bad: range(group[j - 1] + 1, group[j]), now: leftSide ? group.slice(0, j) : group.slice(j), pair: leftSide ? group.slice(j) : group.slice(0, j) } } }
          }
          const better = price < best
          if (better) best = price
          yield { at: ['price', ...(better ? ['better'] : [])], say: `The group from ${group[0]} to ${group.at(-1)} needs ${swapsOf(price)}${better ? (first ? ', fewer than before.' : '.') : ', no fewer than before.'}`, vars: { k, price, best }, glasses: { cells: glasses, span, tone: { [better ? 'good' : 'kept']: group } } }
        }
        yield { at: 'end', say: `All groups are priced. ${swapsOf(best)} ${best === 1 ? 'is' : 'are'} enough.`, vars: { k, best }, glasses: { cells: glasses } }
        return best
      },
      code: {
        python: `
def fewest_swaps(glasses, k):
    places = [i for i, glass in enumerate(glasses) if glass]  #@ begin
    best = None                                  #@ begin
    for first in range(len(places) - k + 1):
        price = 0
        for j in range(1, k):
            gap = places[first + j] - places[first + j - 1] - 1  #@ gap
            price += gap * min(j, k - j)         #@ gap
        if best is None or price < best:         #@ price
            best = price                         #@ better
    return best                                  #@ end
`,
        js: `
function fewestSwaps(glasses, k) {
  const places = [];                                 //@ begin
  for (let i = 0; i < glasses.length; i++) {         //@ begin
    if (glasses[i]) places.push(i);                  //@ begin
  }
  let best = Infinity;                               //@ begin
  for (let first = 0; first + k <= places.length; first++) {
    let price = 0;
    for (let j = 1; j < k; j++) {
      const gap = places[first + j] - places[first + j - 1] - 1;  //@ gap
      price += gap * (j < k - j ? j : k - j);        //@ gap
    }
    if (price < best) best = price;                  //@ price better
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long fewestSwaps(int[] glasses, int k) {
    int full = 0;                                    //@ begin
    int[] places = new int[glasses.length];          //@ begin
    for (int i = 0; i < glasses.length; i++) {       //@ begin
      if (glasses[i] == 1) places[full++] = i;       //@ begin
    }
    long best = Long.MAX_VALUE;                      //@ begin
    for (int first = 0; first + k <= full; first++) {
      long price = 0;
      for (int j = 1; j < k; j++) {
        long gap = places[first + j] - places[first + j - 1] - 1;  //@ gap
        price += gap * Math.min(j, k - j);           //@ gap
      }
      if (price < best) best = price;                //@ price better
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long fewestSwaps(const vector<int>& glasses, int k) {
  vector<int> places;                                //@ begin
  for (int i = 0; i < (int)glasses.size(); i++) {    //@ begin
    if (glasses[i]) places.push_back(i);             //@ begin
  }
  long long best = LLONG_MAX;                        //@ begin
  for (int first = 0; first + k <= (int)places.size(); first++) {
    long long price = 0;
    for (int j = 1; j < k; j++) {
      long long gap = places[first + j] - places[first + j - 1] - 1;  //@ gap
      price += gap * min(j, k - j);                  //@ gap
    }
    if (price < best) best = price;                  //@ price better
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'meet-at-the-middle-one',
      name: 'Meet at the middle one, with prefix sums',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk counts the empty glasses, one adds the counts up, and each group then needs four looks into the list of sums. Two lists with one number per full glass are kept.',
      idea: [
        'Write down for each full glass how many empty ones stand to the left of it. Two full glasses are side by side exactly when nothing empty is between them, so when their two numbers are **equal**. And a useful swap changes one of these numbers by 1.',
        'So the places do not matter any more: `k` numbers have to become equal. Numbers on a line meet at the cheapest in the one in the middle.',
        'The numbers never fall from left to right. That is why the middle one is known at once, and prefix sums give the total distance to it, for the smaller ones and for the larger ones.',
      ],
      right: 'Move the meeting point a little to the right of the middle one. At least half of the numbers get farther away by that much, and at most half get closer, so nothing is won. The same holds to the left. And as the numbers are sorted, `k` neighbours in the list lie closer together than any other `k` of them.',
      use: 'When many values of `k` are asked for the same shelf. The two lists are made once.',
      views: { glasses: { type: 'row', label: 'glasses, 1 is full' }, before: { type: 'row', label: 'empty ones left of each full glass' }, after: { type: 'row', label: 'after the swaps' } },
      *steps({ glasses, k }) {
        const places = placesOf(glasses), before = beforeOf(glasses), half = k >> 1
        let best = Infinity
        yield { at: 'count', say: `Left of the full glasses stand ${listed(before)} empty ones.`, vars: { k }, glasses: { cells: glasses, tone: { now: places } }, before: { cells: before }, after: { cells: glasses.map(() => null) } }
        for (let first = 0; first + k <= before.length; first++) {
          const group = before.slice(first, first + k), meet = group[half], low = sumOf(group.slice(0, half).map((x) => meet - x)), high = sumOf(group.slice(half).map((x) => x - meet)), price = low + high, better = price < best
          if (better) best = price
          yield { at: ['sums', 'price', ...(better ? ['better'] : [])], say: k === 1 ? 'One glass alone needs no swap.' : `${listed(group)} meet at ${meet}. The smaller ones need ${swapsOf(low)}, the larger ones ${high}. Together ${price}${better ? '.' : ', no better.'}`, vars: { k, meet, best }, glasses: { cells: glasses, span: { group: [places[first], places[first + k - 1]] }, tone: { kept: places.slice(first, first + k) } }, before: { cells: before, tone: { pair: range(first, first + k).filter((i) => i !== first + half), now: [first + half] } }, after: gathered(glasses, first, k, meet) }
        }
        yield { at: 'end', say: `The cheapest meeting takes ${swapsOf(best)}.`, vars: { k, best }, glasses: { cells: glasses }, before: { cells: before } }
        return best
      },
      code: {
        python: `
def fewest_swaps(glasses, k):
    before, empty = [], 0                        #@ count
    for glass in glasses:                        #@ count
        if glass:                                #@ count
            before.append(empty)                 #@ count
        else:                                    #@ count
            empty += 1                           #@ count
    sums = [0]                                   #@ sums
    for x in before:                             #@ sums
        sums.append(sums[-1] + x)                #@ sums
    half, best = k // 2, None
    for first in range(len(before) - k + 1):
        mid = first + half                       #@ price
        low = half * before[mid] - (sums[mid] - sums[first])              #@ price
        high = sums[first + k] - sums[mid] - (k - half) * before[mid]     #@ price
        if best is None or low + high < best:    #@ price
            best = low + high                    #@ better
    return best                                  #@ end
`,
        js: `
function fewestSwaps(glasses, k) {
  const before = [], sums = [0], half = k >> 1;      //@ count
  let empty = 0, best = Infinity;                    //@ count
  for (const glass of glasses) {                     //@ count
    if (glass) before.push(empty);                   //@ count
    else empty++;                                    //@ count
  }
  for (let i = 0; i < before.length; i++) sums.push(sums[i] + before[i]);  //@ sums
  for (let first = 0; first + k <= before.length; first++) {
    const mid = first + half;                        //@ price
    const low = half * before[mid] - (sums[mid] - sums[first]);  //@ price
    const high = sums[first + k] - sums[mid] - (k - half) * before[mid];  //@ price
    if (low + high < best) best = low + high;        //@ price better
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long fewestSwaps(int[] glasses, int k) {
    int full = 0, empty = 0, half = k / 2;           //@ count
    long[] before = new long[glasses.length];        //@ count
    for (int glass : glasses) {                      //@ count
      if (glass == 1) before[full++] = empty;        //@ count
      else empty++;                                  //@ count
    }
    long[] sums = new long[full + 1];                //@ sums
    for (int i = 0; i < full; i++) sums[i + 1] = sums[i] + before[i];  //@ sums
    long best = Long.MAX_VALUE;
    for (int first = 0; first + k <= full; first++) {
      int mid = first + half;                        //@ price
      long low = half * before[mid] - (sums[mid] - sums[first]);  //@ price
      long high = sums[first + k] - sums[mid] - (k - half) * before[mid];  //@ price
      best = Math.min(best, low + high);             //@ price better
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long fewestSwaps(const vector<int>& glasses, int k) {
  vector<long long> before, sums = {0};              //@ count
  int empty = 0, half = k / 2;                       //@ count
  for (int glass : glasses) {                        //@ count
    if (glass) before.push_back(empty);              //@ count
    else empty++;                                    //@ count
  }
  for (long long x : before) sums.push_back(sums.back() + x);  //@ sums
  long long best = LLONG_MAX;
  for (int first = 0; first + k <= (int)before.size(); first++) {
    int mid = first + half;                          //@ price
    long long low = half * before[mid] - (sums[mid] - sums[first]);  //@ price
    long long high = sums[first + k] - sums[mid] - (k - half) * before[mid];  //@ price
    best = min(best, low + high);                    //@ price better
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'two-halves-slide',
      name: 'Pair the ends and slide the two halves',
      time: 'O(n)', space: 'O(n)',
      cost: 'After the count, each group costs four additions, no matter how large k is. 200,000 glasses are fewer than a million steps.',
      idea: [
        'Again count the empty glasses left of each full one: `k` neighbours in this list have to become equal. But do not ask where. Pair the smallest number with the largest, the second smallest with the second largest, and so on.',
        'Wherever two numbers meet, together they walk at least as far as they are apart. All pairs manage with just that when they meet between the two in the middle. So the price is the sum of the larger half without the sum of the smaller half.',
        'Move the group on by one glass: each half gives up its first number and gets a new last one. Four numbers change the price, and everything else stays in it.',
      ],
      right: 'The differences of the pairs are a lower bound for every meeting point, and the middle of the group reaches it for all pairs at once. With an odd `k` the one in the middle has no partner and stays where it is. As the list is sorted, the halves of a group are two windows of fixed length, so moving both by one place gives exactly the halves of the next group.',
      use: 'The way to keep: whenever a window of sorted numbers has to meet, two half windows are all you need.',
      views: { glasses: { type: 'row', label: 'glasses, 1 is full' }, before: { type: 'row', label: 'empty ones left of each full glass' }, after: { type: 'row', label: 'after the swaps' } },
      *steps({ glasses, k }) {
        const places = placesOf(glasses), before = beforeOf(glasses), half = k >> 1, blank = glasses.map(() => null)
        const halves = (first) => (half ? { smaller: [first, first + half - 1], larger: [first + k - half, first + k - 1] } : { group: [first, first] })
        yield { at: 'count', say: 'For each full glass, count the empty ones to the left of it.', vars: { k }, glasses: { cells: glasses, tone: { now: places } }, before: { cells: before, tone: { now: range(0, before.length) } }, after: { cells: blank } }
        const same = range(1, before.length).find((i) => before[i] === before[i - 1])
        if (same !== undefined) yield { at: 'count', say: `The ones at ${places[same - 1]} and ${places[same]} both have ${before[same]}. Equal numbers stand side by side, so ${k === 1 ? 'that is what “together” means' : `${k} numbers have to become equal`}.`, vars: { k }, glasses: { cells: glasses, tone: { good: [places[same - 1], places[same]] } }, before: { cells: before, tone: { good: [same - 1, same] } }, after: { cells: blank } }
        let price = sumOf(before.slice(k - half, k)) - sumOf(before.slice(0, half)), best = price
        const draw = (first, tone) => ({ glasses: { cells: glasses, span: { group: [places[first], places[first + k - 1]] }, tone: { kept: places.slice(first, first + k) } }, before: { cells: before, span: halves(first), tone }, after: gathered(glasses, first, k, before[first + half]) })
        const sides = (first) => `${listed(before.slice(first + k - half, first + k)).replace(' and ', ' + ').replaceAll(', ', ' + ')} without ${listed(before.slice(first, first + half)).replace(' and ', ' + ').replaceAll(', ', ' + ')}`
        yield { at: 'pair', say: half ? `The first ${k}: ${sides(0)} makes ${swapsOf(price)}.` : 'With k = 1 both halves are empty, and nothing has to move.', vars: { k, price, best }, ...draw(0, { pair: range(0, half), now: range(k - half, k) }) }
        for (let first = 1; first + k <= before.length; first++) {
          const old = price
          price += before[first - 1] - before[first - 1 + half] + before[first + k - 1] - before[first + k - 1 - half]
          const better = price < best
          if (better) best = price
          yield { at: ['slide', ...(better ? ['better'] : [])], say: half ? `Both halves move on. Smaller: ${before[first - 1]} goes, ${before[first - 1 + half]} comes. Larger: ${before[first + k - 1 - half]} goes, ${before[first + k - 1]} comes. ${old} becomes ${price}.` : 'The next glass needs no swap either.', vars: { k, price, best }, ...draw(first, { pair: range(first, first + half), now: range(first + k - half, first + k), gone: range(0, first) }) }
        }
        yield { at: 'end', say: `No group is left. The cheapest needs ${swapsOf(best)}.`, vars: { k, best }, glasses: { cells: glasses }, before: { cells: before } }
        return best
      },
      code: {
        python: `
def fewest_swaps(glasses, k):
    before, empty = [], 0                        #@ count
    for glass in glasses:                        #@ count
        if glass:                                #@ count
            before.append(empty)                 #@ count
        else:                                    #@ count
            empty += 1                           #@ count
    half = k // 2                                #@ pair
    price = sum(before[k - half:k]) - sum(before[:half])  #@ pair
    best = price                                 #@ pair
    for first in range(1, len(before) - k + 1):
        last = first + k - 1                     #@ slide
        price += before[first - 1] - before[first - 1 + half]  #@ slide
        price += before[last] - before[last - half]  #@ slide
        if price < best:
            best = price                         #@ better
    return best                                  #@ end
`,
        js: `
function fewestSwaps(glasses, k) {
  const before = [];                                 //@ count
  let empty = 0;                                     //@ count
  for (const glass of glasses) {                     //@ count
    if (glass) before.push(empty);                   //@ count
    else empty++;                                    //@ count
  }
  const half = k >> 1;                               //@ pair
  let price = 0;                                     //@ pair
  for (let i = 0; i < half; i++) price += before[k - 1 - i] - before[i];  //@ pair
  let best = price;                                  //@ pair
  for (let first = 1; first + k <= before.length; first++) {
    const last = first + k - 1;                      //@ slide
    price += before[first - 1] - before[first - 1 + half];  //@ slide
    price += before[last] - before[last - half];     //@ slide
    if (price < best) best = price;                  //@ better
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long fewestSwaps(int[] glasses, int k) {
    int full = 0, empty = 0;                         //@ count
    int[] before = new int[glasses.length];          //@ count
    for (int glass : glasses) {                      //@ count
      if (glass == 1) before[full++] = empty;        //@ count
      else empty++;                                  //@ count
    }
    int half = k / 2;                                //@ pair
    long price = 0;                                  //@ pair
    for (int i = 0; i < half; i++) price += before[k - 1 - i] - before[i];  //@ pair
    long best = price;                               //@ pair
    for (int first = 1; first + k <= full; first++) {
      int last = first + k - 1;                      //@ slide
      price += before[first - 1] - before[first - 1 + half];  //@ slide
      price += before[last] - before[last - half];   //@ slide
      if (price < best) best = price;                //@ better
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fewestSwaps(const vector<int>& glasses, int k) {
  vector<int> before;                                //@ count
  int empty = 0;                                     //@ count
  for (int glass : glasses) {                        //@ count
    if (glass) before.push_back(empty);              //@ count
    else empty++;                                    //@ count
  }
  int half = k / 2;                                  //@ pair
  long long price = 0;                               //@ pair
  for (int i = 0; i < half; i++) price += before[k - 1 - i] - before[i];  //@ pair
  long long best = price;                            //@ pair
  for (int first = 1; first + k <= (int)before.size(); first++) {
    int last = first + k - 1;                        //@ slide
    price += before[first - 1] - before[first - 1 + half];  //@ slide
    price += before[last] - before[last - half];     //@ slide
    if (price < best) best = price;                  //@ better
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the tightest group',
      js: `
function fewestSwaps(glasses, k) {
  const places = glasses.flatMap((glass, i) => (glass ? [i] : []));
  let start = 0;
  for (let i = 1; i + k <= places.length; i++) {
    if (places[i + k - 1] - places[i] < places[start + k - 1] - places[start]) start = i;
  }
  let price = 0;
  for (let j = 1; j < k; j++) {
    const gap = places[start + j] - places[start + j - 1] - 1;
    price += gap * Math.min(j, k - j);
  }
  return price;
}
`,
    },
    {
      name: 'Counts each empty glass once',
      js: `
function fewestSwaps(glasses, k) {
  const places = glasses.flatMap((glass, i) => (glass ? [i] : []));
  let best = Infinity;
  for (let i = 0; i + k <= places.length; i++) {
    best = Math.min(best, places[i + k - 1] - places[i] - (k - 1));
  }
  return best;
}
`,
    },
    {
      name: 'Brings all to the first one',
      js: `
function fewestSwaps(glasses, k) {
  const places = glasses.flatMap((glass, i) => (glass ? [i] : []));
  let sum = 0, best = Infinity;
  for (let i = 0; i < places.length; i++) {
    sum += places[i];
    if (i >= k) sum -= places[i - k];
    const first = places[i - k + 1];
    if (i >= k - 1) best = Math.min(best, sum - k * first - (k * (k - 1)) / 2);
  }
  return best;
}
`,
    },
    {
      name: 'Meets at the average',
      js: `
function fewestSwaps(glasses, k) {
  const before = [];
  let empty = 0, sum = 0, best = Infinity;
  for (const glass of glasses) {
    if (glass) before.push(empty);
    else empty++;
  }
  for (let i = 0; i < before.length; i++) {
    sum += before[i];
    if (i >= k) sum -= before[i - k];
    if (i < k - 1) continue;
    const meet = Math.round(sum / k);
    let price = 0;
    for (let j = i - k + 1; j <= i && price < best; j++) price += Math.abs(before[j] - meet);
    best = Math.min(best, price);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets that each glass needs its own place',
      js: `
function fewestSwaps(glasses, k) {
  const places = glasses.flatMap((glass, i) => (glass ? [i] : []));
  const half = k >> 1;
  let price = 0;
  for (let i = 0; i < half; i++) price += places[k - 1 - i] - places[i];
  let best = price;
  for (let first = 1; first + k <= places.length; first++) {
    const last = first + k - 1;
    price += places[first - 1] - places[first - 1 + half];
    price += places[last] - places[last - half];
    best = Math.min(best, price);
  }
  return best;
}
`,
    },
    {
      name: 'Counts swaps of any two places',
      js: `
function fewestSwaps(glasses, k) {
  let full = 0, most = 0;
  for (let i = 0; i < glasses.length; i++) {
    full += glasses[i];
    if (i >= k) full -= glasses[i - k];
    if (i >= k - 1) most = Math.max(most, full);
  }
  return k - most;
}
`,
    },
    {
      name: 'Leaves out the last group',
      js: `
function fewestSwaps(glasses, k) {
  const before = [];
  let empty = 0;
  for (const glass of glasses) {
    if (glass) before.push(empty);
    else empty++;
  }
  const half = k >> 1;
  let price = 0;
  for (let i = 0; i < half; i++) price += before[k - 1 - i] - before[i];
  let best = price;
  for (let first = 1; first + k < before.length; first++) {
    const last = first + k - 1;
    price += before[first - 1] - before[first - 1 + half];
    price += before[last] - before[last - half];
    best = Math.min(best, price);
  }
  return best;
}
`,
    },
    {
      name: 'Counts the swaps in 32 bits',
      js: `
function fewestSwaps(glasses, k) {
  const before = [];
  let empty = 0;
  for (const glass of glasses) {
    if (glass) before.push(empty);
    else empty++;
  }
  const half = k >> 1;
  let price = 0;
  for (let i = 0; i < half; i++) price = (price + before[k - 1 - i] - before[i]) | 0;
  let best = price;
  for (let first = 1; first + k <= before.length; first++) {
    const last = first + k - 1;
    price = (price + before[first - 1] - before[first - 1 + half]) | 0;
    price = (price + before[last] - before[last - half]) | 0;
    best = Math.min(best, price);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the group that looks closest', text: 'Few empty glasses in between are a good sign, but what counts is where they are. An empty glass near the edge of the group passes one full glass, one in the middle has to pass half of them.', wrong: 'Takes the tightest group', shows: { glasses: [1, 1, 0, 0, 1, 1, 0, 1], k: 4 } },
    { title: 'One swap for each empty glass', text: 'That holds for two full glasses. With two on each side of the gap, every empty glass must let two of them pass before the four are together.', wrong: 'Counts each empty glass once', shows: { glasses: [1, 1, 0, 0, 0, 1, 1], k: 4 } },
    { title: 'Measuring the way to the middle glass', text: 'Two glasses cannot stand on the same place. Whoever adds up the distances to the middle one counts a swap too many for its neighbours, two too many for the next ones, and so on. Counting empty glasses in place of places avoids that.', wrong: 'Forgets that each glass needs its own place', shows: { glasses: [1, 0, 1, 0, 1], k: 3 } },
    { title: 'Meeting at the average', text: 'One glass far away pulls the average towards itself, and all the others have to move for its sake. The middle one of the sorted numbers does not care how far away the last one is.', wrong: 'Meets at the average', shows: { glasses: [1, 0, 0, 0, 0, 0, 1, 1, 1], k: 4 } },
  ],
  questions: [
    { q: 'Why may I ignore swaps of two full glasses?', a: 'Nobody can tell two full ones apart, so the shelf looks the same after such a swap. It costs one and changes nothing. The same is true for two empty ones.' },
    { q: 'Is the price really reached, or is it only a lower bound?', a: 'It is reached. Begin with the glass closest to the meeting point on each side and move it up, then the next one. On its way each one passes empty glasses only, and with every swap its count changes by 1 in the right direction.' },
    { q: 'What changes if any two glasses may be swapped?', a: 'Then the distance no longer matters. You look for the stretch of k places with the most full glasses, and every empty one in it costs a single swap.' },
    { q: 'How do I find out where the group stands at the end?', a: 'Remember the best `first`. The middle one of that group keeps its place, and the others line up on both sides of it.' },
    { q: 'What if the row is a ring?', a: 'Write the row down twice, one copy behind the other, and look at groups of `k` full glasses that begin in the first copy. The counts go on rising in the second copy, so nothing else changes.' },
  ],
  related: ['bring-all-ones-together-in-a-ring', 'cheapest-meeting-point-on-a-line', 'cost-to-even-out-every-window', 'fewest-swaps-to-sort'],
}
