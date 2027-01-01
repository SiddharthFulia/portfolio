const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const root = (x) => Math.floor(Math.sqrt(x))
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
// A heap with the largest number on top. Gives the places the number at i has passed.
function sink(heap, i) {
  const way = [i]
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] > heap[first]) first = kid
    if (first === i) return way
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
    way.push(i)
  }
}
const makeHeap = (nums) => { for (let i = (nums.length >> 1) - 1; i >= 0; i--) sink(nums, i); return nums }

export default {
  rank: 11005,
  title: 'Take the root of the largest pile',
  also: ['square root of the largest pile k times', 'shrink the maximum k times', 'simulation with a max heap'],
  level: 'easy',
  sections: ['numbers'],
  parts: { heaps: 'top-k' },
  tags: ['heap', 'simulation'],
  topics: ['heaps'],
  about: 'A conjurer covers the largest pile of coins, and only its square root is left. How many coins lie on the table after all tricks?',

  task: [
    'A conjurer has several piles of coins on his table, and `piles` tells how many coins lie in each of them. For every trick he covers the largest pile with a cloth. When he lifts it, only the square root of the coins is left, rounded down: 90 coins become 9. If several piles are equally large, he takes any one of them.',
    'Return how many coins lie on the table after `tricks` tricks, all piles together. A pile with a single coin can be covered too, and nothing happens to it.',
  ],
  call: {
    name: 'coinsLeft',
    takes: {
      piles: { type: 'int[]', label: 'Coins in each pile', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      tricks: { type: 'int', label: 'Number of tricks', min: 1, max: 1000000000, most: 9999 },
    },
    gives: 'long',
  },
  examples: [
    { in: { piles: [90, 3, 30, 6], tricks: 4 }, out: 13, why: '90 becomes 9 and 30 becomes 5. Now 9 is the largest pile and becomes 3, then 6 becomes 2. On the table lie 3 + 3 + 5 + 2 coins.' },
    { in: { piles: [2, 1, 3], tricks: 6 }, out: 3, why: 'After two tricks there is one coin in each pile. The other four tricks change nothing.' },
    { in: { piles: [1000], tricks: 2 }, out: 5, why: 'The same pile twice: 1000 becomes 31, and 31 becomes 5.' },
  ],
  limits: [
    { is: '1 to 100,000 piles', so: 'Searching all piles for the largest one before every trick would take up to 50 billion steps.' },
    { is: '1 to 1,000,000,000 coins in a pile', so: 'All together that can be 100 trillion coins, far more than 32 bits can hold.' },
    { is: '1 to 1,000,000,000 tricks', so: 'So many steps are too many, even if each is a small one. Most of these tricks change nothing.' },
  ],
  hints: [
    'Before each trick you need the largest pile, and afterwards one pile has changed. Which structure gives you the largest at any time and takes a new number quickly?',
    'The pile that has just shrunk can be the largest again. So where does it have to go after the trick?',
    'How often can 1,000,000,000 be replaced by its root until only 1 is left? Think about what that means for a billion tricks.',
  ],
  asks: {
    views: { piles: { type: 'row', label: 'coins in each pile' } },
    *steps({ piles }) {
      const now = [...piles], draw = (say, tone = {}) => ({ say, piles: { cells: [...now], tone } })
      yield draw('Four piles of coins lie on the table. The conjurer covers the largest one.', { now: [0] })
      now[0] = 9
      yield draw('The root of 90 is 9.49, so 9 coins are left. That was the first trick.', { good: [0] })
      now[2] = 5
      yield draw('Now 30 is the largest pile, and 5 coins are left of it.', { good: [2] })
      now[0] = 3
      yield draw('For the third trick 9 is the largest pile, though it has been covered before. 3 coins are left.', { good: [0] })
      now[3] = 2
      yield draw('The fourth trick makes 2 out of 6.', { good: [3] })
      yield draw('Four tricks are done. 3 + 3 + 5 + 2 = 13 coins are on the table.', { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'The largest pile stands last', in: { piles: [5, 6, 90], tricks: 1 }, breaks: 'Beginning with the first pile, or taking 9 coins away from the 90 in place of leaving 9.', catches: ['Takes the root away from the pile'] },
    { name: 'Single coins only', in: { piles: [1, 1, 1, 1, 1], tricks: 1000000000 }, breaks: 'A loop that really makes a billion tricks. No pile can get smaller any more, so it may stop at once.', catches: ['Counts the coins that are gone'] },
    { name: 'The same pile three times', in: { piles: [70000, 3, 5], tricks: 3 }, breaks: 'Covering each pile only once. 70000, 264 and 16 are the largest pile each time.', catches: ['Covers every pile only once'] },
    { name: 'Two giants', in: { piles: [5000, 4900, 2], tricks: 2 }, breaks: 'Staying with the pile that was the largest at first. After one trick the other one is larger.', catches: ['Stays with the first largest pile'] },
    { name: 'Just below ten', in: { piles: [99, 8], tricks: 1 }, breaks: 'Rounding the root to the nearest number. The root of 99 is 9.95, and 9 coins are left.', catches: ['Rounds to the nearest number'] },
    { name: 'One coin short of a square', in: { piles: [999950883, 1000000000], tricks: 2 }, breaks: 'A root with too few digits. 999,950,884 is the square of 31,622, and with one coin less only 31,621 are left.' },
    { name: 'More than 32 bits', in: { piles: [1000000000, 1000000000, 1000000000, 1000000000], tricks: 1 }, breaks: 'Adding up in 32 bits. Three billion coins are left, and the sum turns negative.', catches: ['Adds up in 32 bits'] },
    { name: 'Five large piles', in: { piles: [600000000, 1000000000, 700000000, 900000000, 800000000], tricks: 1 }, breaks: 'Again a sum in 32 bits. Without the largest pile there are still 3 billion coins.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, all tricks there are', size: 100000, make: 'worst', want: ({ piles }) => piles.length, breaks: 'Searching for the largest pile before every trick. 500,000 tricks change something here, and each search looks at 100,000 piles.', catches: ['search-before-every-trick'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ piles: r.ints(n, 1, 1000000000), tricks: n + (n >> 1) }), breaks: 'Covering each pile once, or searching all piles again. There are 150,000 tricks, so half of the piles are covered twice.', catches: ['search-before-every-trick', 'Covers every pile only once'] },
    { name: 'Largest size, one trick', size: 100000, make: (r, n) => ({ piles: Array(n).fill(1000000000), tricks: 1 }), want: ({ piles }) => (piles.length - 1) * 1000000000 + 31622, breaks: 'A sum in 32 bits. Nearly 100 trillion coins are still on the table.', catches: ['Adds up in 32 bits'] },
  ],
  random(r, n = r.int(1, 5)) { return { piles: r.ints(n, 1, n > 8 ? 1000000000 : r.pick([6, 40, 400])), tricks: r.int(1, n > 8 ? 2 * n : 8) } },
  worst: (n) => ({ piles: Array.from({ length: n }, (_, i) => 1000000000 - i), tricks: 1000000000 }),

  approaches: [
    {
      id: 'search-before-every-trick',
      name: 'Search for the largest before every trick',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A pile has one coin after 5 tricks at most, so up to 5n tricks change something. Each of them needs a search through all n piles.',
      idea: [
        'Do what the conjurer does: look at all piles, remember where the largest one is, and replace it by its root.',
        'If the largest pile has only one coin, every pile has one. Then no trick can change anything, and the loop may stop.',
      ],
      right: 'Each round does exactly one trick as it is described. Stopping early is allowed, because the root of 1 is 1. If it does not matter which of several equal piles is taken, the order in the list does not matter either.',
      use: 'For a few hundred piles, or to check a faster way.',
      views: { piles: { type: 'row', label: 'coins in each pile' } },
      *steps({ piles, tricks }) {
        const now = [...piles], n = piles.length
        for (let done = 1; ; done++) {
          const best = now.indexOf(Math.max(...now))
          if (now[best] === 1) { yield { at: ['search', 'stop'], say: `The largest pile has one coin. The ${tricks === 1 ? 'last trick changes' : `${many(tricks, 'trick')} that ${tricks === 1 ? 'is' : 'are'} left change`} nothing.`, vars: { tricks }, piles: { cells: [...now], tone: { bad: [best] } } }; break }
          yield { at: 'search', say: `Trick ${done}: look at all ${many(n, 'pile')}. The largest one has ${now[best]} coins.`, vars: { tricks, best }, piles: { cells: [...now], tone: { now: [best], pair: range(0, n).filter((i) => i !== best) } } }
          const old = now[best]
          now[best] = root(old)
          tricks--
          yield { at: 'root', say: `${now[best] ** 2 === old ? `${now[best]} times ${now[best]} is ${old}, so ${now[best]} are left.` : `The root of ${old} lies between ${now[best]} and ${now[best] + 1}, so ${now[best]} ${now[best] === 1 ? 'is' : 'are'} left.`}`, vars: { tricks, best }, piles: { cells: [...now], tone: { good: [best] } } }
          if (!tricks) break
        }
        const sum = total(now)
        yield { at: 'end', say: `${n === 1 ? 'One pile is left, with' : 'All piles together have'} ${many(sum, 'coin')}.`, vars: {}, piles: { cells: [...now], tone: { good: range(0, n) } } }
        return sum
      },
      code: {
        python: `
from math import isqrt

def coins_left(piles, tricks):
    while tricks > 0:
        best = 0                                         #@ search
        for i in range(len(piles)):                      #@ search
            if piles[i] > piles[best]:                   #@ search
                best = i
        if piles[best] == 1:                             #@ search
            break                                        #@ stop
        piles[best] = isqrt(piles[best])                 #@ root
        tricks -= 1                                      #@ root
    return sum(piles)                                    #@ end
`,
        js: `
function coinsLeft(piles, tricks) {
  while (tricks > 0) {
    let best = 0;                                        //@ search
    for (let i = 1; i < piles.length; i++) {             //@ search
      if (piles[i] > piles[best]) best = i;              //@ search
    }
    if (piles[best] === 1) break;                        //@ search stop
    piles[best] = Math.floor(Math.sqrt(piles[best]));    //@ root
    tricks--;                                            //@ root
  }
  return piles.reduce((sum, coins) => sum + coins, 0);   //@ end
}
`,
        java: `
class Solution {
  static long coinsLeft(int[] piles, int tricks) {
    while (tricks > 0) {
      int best = 0;                                      //@ search
      for (int i = 1; i < piles.length; i++) {           //@ search
        if (piles[i] > piles[best]) best = i;            //@ search
      }
      if (piles[best] == 1) break;                       //@ search stop
      piles[best] = (int) Math.sqrt(piles[best]);        //@ root
      tricks--;                                          //@ root
    }
    long sum = 0;
    for (int coins : piles) sum += coins;                //@ end
    return sum;                                          //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

long long coinsLeft(vector<int> piles, int tricks) {
  while (tricks > 0) {
    int best = 0;                                        //@ search
    for (int i = 1; i < (int)piles.size(); i++) {        //@ search
      if (piles[i] > piles[best]) best = i;              //@ search
    }
    if (piles[best] == 1) break;                         //@ search stop
    piles[best] = (int)sqrt((double)piles[best]);        //@ root
    tricks--;                                            //@ root
  }
  long long sum = 0;
  for (int coins : piles) sum += coins;                  //@ end
  return sum;                                            //@ end
}
`,
      },
    },
    {
      id: 'sort-all-sizes',
      name: 'Write down every size and sort',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each pile has at most 5 sizes above 1, so the list has up to 500,000 numbers. They are sorted once, and then it is one walk.',
      idea: [
        'Every pile goes through a fixed row of sizes, whoever covers it and when: 90, 9, 3, 1. One trick moves one pile on by one size.',
        'Write down the sizes above 1 of all piles together, and sort them from large to small. The conjurer always covers the largest pile there is. So he meets exactly these sizes, from the front of the list.',
        'Take as many of them as there are tricks. Each one takes away the difference between the size and its root.',
      ],
      right: 'In its row a pile only gets smaller, so a size comes up for a trick only after the larger ones of the same pile. The largest size in the list that has not been used is therefore always lying on the table, and it is the one that gets covered. Equal sizes make equal differences, so their order does not matter.',
      use: 'Without a heap, and when the same piles are asked about with many different numbers of tricks.',
      views: { piles: { type: 'row', label: 'piles' }, sizes: { type: 'row', label: 'all sizes above 1', index: false } },
      *steps({ piles, tricks }) {
        const sizes = []
        let coins = total(piles)
        yield { at: 'begin', say: `At first ${many(coins, 'coin')} ${coins === 1 ? 'is' : 'are'} on the table.`, vars: { coins }, piles: { cells: piles }, sizes: { cells: [] } }
        for (const [i, pile] of piles.entries()) {
          const from = sizes.length, row = [pile]
          for (let size = pile; size > 1; size = root(size)) { sizes.push(size); row.push(root(size)) }
          yield { at: ['write', ...(pile > 1 ? ['size'] : [])], say: pile === 1 ? 'A pile of 1 never changes, so nothing is written down.' : `This pile can go through the sizes ${row.join(', ')}. Write down those above 1.`, vars: { coins, pile }, piles: { cells: piles, tone: { now: [i] } }, sizes: { cells: [...sizes], tone: { now: range(from, sizes.length) } } }
        }
        sizes.sort((a, b) => b - a)
        yield { at: 'sort', say: sizes.length ? 'Sort all sizes, the largest in front. In this order they get covered.' : 'There is nothing to sort.', vars: { coins }, piles: { cells: piles }, sizes: { cells: [...sizes] } }
        const used = Math.min(tricks, sizes.length)
        for (let i = 0; i < used; i++) {
          const size = sizes[i]
          coins -= size - root(size)
          yield { at: 'take', say: `Trick ${i + 1}: ${size} becomes ${root(size)}, so ${many(size - root(size), 'coin')} ${size - root(size) === 1 ? 'goes' : 'go'}. ${coins} ${coins === 1 ? 'is' : 'are'} left.`, vars: { coins, size }, piles: { cells: piles }, sizes: { cells: [...sizes], tone: { now: [i], gone: range(0, i) } } }
        }
        yield { at: 'end', say: `${used === tricks ? 'All tricks are done.' : 'No size is left, so the other tricks change nothing.'} ${many(coins, 'coin')} ${coins === 1 ? 'lies' : 'lie'} on the table.`, vars: { coins }, piles: { cells: piles }, sizes: { cells: [...sizes], tone: { gone: range(0, used) } } }
        return coins
      },
      code: {
        python: `
from math import isqrt

def coins_left(piles, tricks):
    coins, sizes = sum(piles), []                        #@ begin
    for pile in piles:                                   #@ write
        while pile > 1:                                  #@ write
            sizes.append(pile)                           #@ size
            pile = isqrt(pile)                           #@ size
    sizes.sort(reverse=True)                             #@ sort
    for size in sizes[:tricks]:                          #@ take
        coins -= size - isqrt(size)                      #@ take
    return coins                                         #@ end
`,
        js: `
function coinsLeft(piles, tricks) {
  const root = (x) => Math.floor(Math.sqrt(x)), sizes = [];
  let coins = piles.reduce((sum, pile) => sum + pile, 0);   //@ begin
  for (let pile of piles) {                              //@ write
    while (pile > 1) {                                   //@ write
      sizes.push(pile);                                  //@ size
      pile = root(pile);                                 //@ size
    }
  }
  sizes.sort((a, b) => b - a);                           //@ sort
  for (let i = 0; i < tricks && i < sizes.length; i++) { //@ take
    coins -= sizes[i] - root(sizes[i]);                  //@ take
  }
  return coins;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long coinsLeft(int[] piles, int tricks) {
    int[] sizes = new int[5 * piles.length];
    int count = 0;
    long coins = 0;                                      //@ begin
    for (int pile : piles) {                             //@ write
      coins += pile;                                     //@ begin
      while (pile > 1) {                                 //@ write
        sizes[count++] = pile;                           //@ size
        pile = (int) Math.sqrt(pile);                    //@ size
      }
    }
    Arrays.sort(sizes, 0, count);                        //@ sort
    for (int i = count - 1; i >= 0 && tricks > 0; i--, tricks--) {   //@ take
      coins -= sizes[i] - (int) Math.sqrt(sizes[i]);     //@ take
    }
    return coins;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <functional>
#include <vector>
using namespace std;

long long coinsLeft(vector<int> piles, int tricks) {
  vector<int> sizes;
  long long coins = 0;                                   //@ begin
  for (int pile : piles) {                               //@ write
    coins += pile;                                       //@ begin
    while (pile > 1) {                                   //@ write
      sizes.push_back(pile);                             //@ size
      pile = (int)sqrt((double)pile);                    //@ size
    }
  }
  sort(sizes.begin(), sizes.end(), greater<int>());      //@ sort
  for (int i = 0; i < tricks && i < (int)sizes.size(); i++) {   //@ take
    coins -= sizes[i] - (int)sqrt((double)sizes[i]);     //@ take
  }
  return coins;                                          //@ end
}
`,
      },
    },
    {
      id: 'largest-on-top',
      name: 'Keep the largest pile on top of a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Building the heap takes about n steps. After that up to 5n tricks change something, and after each the smaller pile sinks through up to 16 levels.',
      idea: [
        'The conjurer only asks for the largest pile. A heap with the largest number on top answers that at once.',
        'A trick makes the top smaller. Let it sink to where it belongs, and the next largest pile comes up by itself. It can also stay on top, if the others are smaller still.',
        'When the top has a single coin, all piles have one, and the rest of the tricks can be left out.',
      ],
      right: 'The top of the heap is never smaller than any other pile, so each trick covers a right one. After it only the top has changed, and sinking brings the heap back into order. The loop ends when all tricks are done or when none can change anything any more.',
      use: 'Whenever the same thing happens again and again to the largest or the smallest, and it goes back among the others afterwards.',
      views: { heap: { type: 'heap', label: 'piles, the largest on top' } },
      *steps({ piles, tricks }) {
        const heap = makeHeap([...piles]), n = heap.length
        yield { at: 'build', say: `Put the piles into a heap with the largest on top. That is ${heap[0]}.`, vars: { tricks }, heap: { cells: [...heap], tone: { now: [0] } } }
        for (let done = 1; tricks > 0; done++) {
          const old = heap[0]
          if (old === 1) { yield { at: [], say: 'The top has one coin, so all piles have one. The other tricks change nothing.', vars: { tricks }, heap: { cells: [...heap], tone: { now: [0] } } }; break }
          heap[0] = root(old)
          const small = heap[0], shown = [...heap]
          yield { at: ['look', 'root'], say: `Trick ${done}: cover the top. Of ${old} coins ${small} ${small === 1 ? 'is' : 'are'} left.`, vars: { tricks }, heap: { cells: shown, tone: { now: [0] } } }
          const way = sink(heap, 0)
          tricks--
          yield { at: 'sink', say: way.length > 1 ? `${small} is too small for the top. It sinks, and ${heap[0]} comes up.` : `${small} is still the largest, so it stays on top.`, vars: { tricks }, heap: { cells: [...heap], tone: { now: [way.at(-1)], good: way.slice(0, -1) } } }
        }
        const sum = total(heap)
        yield { at: 'end', say: `${tricks ? '' : 'All tricks are done. '}Add up what is in the heap: ${many(sum, 'coin')}.`, vars: { tricks }, heap: { cells: [...heap], tone: { good: range(0, n) } } }
        return sum
      },
      code: {
        python: `
from heapq import heapify, heapreplace
from math import isqrt

def coins_left(piles, tricks):
    heap = [-pile for pile in piles]                     #@ build
    heapify(heap)                                        #@ build
    while tricks > 0 and heap[0] < -1:                   #@ look
        left = isqrt(-heap[0])                           #@ root
        heapreplace(heap, -left)                         #@ sink
        tricks -= 1                                      #@ sink
    return -sum(heap)                                    #@ end
`,
        js: `
function coinsLeft(piles, tricks) {
  const heap = [...piles];                               //@ build
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i);   //@ build
  while (tricks > 0 && heap[0] > 1) {                    //@ look
    heap[0] = Math.floor(Math.sqrt(heap[0]));            //@ root
    sink(heap, 0);                                       //@ sink
    tricks--;                                            //@ sink
  }
  return heap.reduce((sum, pile) => sum + pile, 0);      //@ end
}

function sink(heap, i) {
  const pile = heap[i];
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= pile) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = pile;
}
`,
        java: `
import java.util.*;

class Solution {
  static long coinsLeft(int[] piles, int tricks) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());   //@ build
    for (int pile : piles) heap.add(pile);               //@ build
    while (tricks > 0 && heap.peek() > 1) {              //@ look
      int left = (int) Math.sqrt(heap.poll());           //@ root
      heap.add(left);                                    //@ sink
      tricks--;                                          //@ sink
    }
    long sum = 0;
    for (int pile : heap) sum += pile;                   //@ end
    return sum;                                          //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <queue>
#include <vector>
using namespace std;

long long coinsLeft(const vector<int>& piles, int tricks) {
  priority_queue<int> heap(piles.begin(), piles.end());  //@ build
  long long sum = 0;
  for (int pile : piles) sum += pile;
  while (tricks > 0 && heap.top() > 1) {                 //@ look
    int pile = heap.top(), left = (int)sqrt((double)pile);   //@ root
    heap.pop();                                          //@ sink
    heap.push(left);                                     //@ sink
    sum -= pile - left;
    tricks--;                                            //@ sink
  }
  return sum;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Covers every pile only once',
      js: `
function coinsLeft(piles, tricks) {
  piles.sort((a, b) => b - a);
  let sum = 0;
  piles.forEach((pile, i) => { sum += i < tricks ? Math.floor(Math.sqrt(pile)) : pile; });
  return sum;
}
`,
    },
    {
      name: 'Rounds to the nearest number',
      js: `
function coinsLeft(piles, tricks) {
  for (; tricks > 0; tricks--) {
    const top = Math.max(...piles), left = Math.round(Math.sqrt(top));
    if (left === top) break;
    piles[piles.indexOf(top)] = left;
  }
  return piles.reduce((sum, pile) => sum + pile, 0);
}
`,
    },
    {
      name: 'Stays with the first largest pile',
      js: `
function coinsLeft(piles, tricks) {
  const best = piles.indexOf(piles.reduce((a, b) => Math.max(a, b)));
  for (; tricks > 0 && piles[best] > 1; tricks--) piles[best] = Math.floor(Math.sqrt(piles[best]));
  return piles.reduce((sum, pile) => sum + pile, 0);
}
`,
    },
    {
      name: 'Takes the root away from the pile',
      js: `
function coinsLeft(piles, tricks) {
  for (; tricks > 0; tricks--) {
    const top = Math.max(...piles);
    if (top === 1) break;
    piles[piles.indexOf(top)] = top - Math.floor(Math.sqrt(top));
  }
  return piles.reduce((sum, pile) => sum + pile, 0);
}
`,
    },
    {
      name: 'Counts the coins that are gone',
      js: `
function coinsLeft(piles, tricks) {
  let gone = 0;
  for (; tricks > 0; tricks--) {
    const top = Math.max(...piles), left = Math.floor(Math.sqrt(top));
    if (top === 1) break;
    piles[piles.indexOf(top)] = left;
    gone += top - left;
  }
  return gone;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function coinsLeft(piles, tricks) {
  const sizes = [];
  let coins = 0;
  for (let pile of piles) {
    coins = (coins + pile) | 0;
    for (; pile > 1; pile = Math.floor(Math.sqrt(pile))) sizes.push(pile);
  }
  sizes.sort((a, b) => b - a);
  for (const size of sizes.slice(0, tricks)) coins = (coins - size + Math.floor(Math.sqrt(size))) | 0;
  return coins;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting once and covering the first k piles', text: 'After a trick the pile is smaller, but it can still be the largest. Someone who sorts once and goes down the list never comes back to it.', wrong: 'Covers every pile only once', shows: { piles: [700, 3, 5], tricks: 3 } },
    { title: 'Rounding in the wrong direction', text: 'The root of 99 is 9.95. The task rounds down, so 9 coins are left and not 10. Cut off what stands behind the point.', wrong: 'Rounds to the nearest number', shows: { piles: [99, 8], tricks: 1 } },
    { title: 'Making a billion tricks one by one', text: 'After 5 tricks even a pile of a billion coins is down to 1. From then on every trick is lost work. Stop as soon as the largest pile has one coin.' },
    { title: 'A sum that is too small for the coins', text: 'Every single pile fits into 32 bits, but three of them with a billion coins each do not. In Java and C++ the sum needs the type with 64 bits.' },
  ],
  questions: [
    { q: 'How many tricks does one pile last?', a: 'A billion becomes 31,622, then 177, then 13, then 3, then 1. That makes 5 tricks. Taking the root halves the number of digits each time, so it goes very fast, even for much larger piles.' },
    { q: 'Is the root of a computer exact enough?', a: 'For numbers up to a billion yes, if you calculate with 64 bits. With 32-bit decimals it is not: 999,950,883 then becomes 31,622 in place of 31,621. Python has `isqrt`, which works with whole numbers only.' },
    { q: 'Python has no heap with the largest on top. What now?', a: 'Put the numbers in with a minus in front. Then the largest pile is the smallest number and comes to the top. Turn the sign round again when you take it out.' },
    { q: 'Does it matter which of two equal piles is covered?', a: 'No. Both have the same size, so both shrink to the same number. The sizes on the table are the same afterwards, only in another order.' },
  ],
  related: ['double-the-smallest-k-times', 'smash-the-two-heaviest', 'join-ropes-at-the-lowest-cost', 'take-the-smallest-off-a-heap', 'k-th-largest-in-a-stream'],
}
