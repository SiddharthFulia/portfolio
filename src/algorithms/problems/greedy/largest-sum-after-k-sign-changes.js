const range = (n) => Array.from({ length: n }, (_, i) => i)
const total = (list) => list.reduce((s, x) => s + x, 0)
const times = (n) => `${n} ${n === 1 ? 'turn' : 'turns'}`
const plus = (list) => list.map((x, i) => (!i ? `${x}` : x < 0 ? `- ${-x}` : `+ ${x}`)).join(' ')

export default {
  rank: 541,
  title: 'Turn over k cards for the largest sum',
  also: ['largest sum after k sign changes', 'k negations', 'maximise the sum by flipping signs'],
  level: 'easy',
  sections: ['heaps'],
  tags: ['greedy', 'sorting', 'heap'],
  topics: ['greedy-knapsack', 'heaps'],
  about: 'Every card has a number on the front and the same number with the other sign on the back. Which ones do you turn over?',

  task: [
    'Cards lie in a row, each with a whole number on top. On the other side there is the same number with the other sign: under a 5 there is a -5, and under a -3 there is a 3. The list `cards` holds the numbers that lie on top now.',
    'You have to turn a card over exactly `k` times. The same card may be turned more than once. Return the largest sum that can lie on top afterwards.',
  ],
  call: {
    name: 'largestSum',
    takes: {
      cards: { type: 'int[]', label: 'Numbers on top', min: -10000, max: 10000, least: 1, upTo: 20000, most: 8 },
      k: { type: 'int', label: 'How many turns, k', min: 0, max: 100000, most: 12 },
    },
    gives: 'int',
  },
  examples: [
    { in: { cards: [4, -5, 2, -1, -3], k: 4 }, out: 13, why: 'Turn over -5, -3 and -1. One turn is left, and it does the least harm on the 1. That makes 4 + 5 + 2 - 1 + 3.' },
    { in: { cards: [-3, -7, 2, -5], k: 2 }, out: 11, why: 'Two turns are not enough for all three negative numbers. Turn over -7 and -5.' },
    { in: { cards: [5, -2, 3], k: 3 }, out: 10, why: 'Turn over -2. The two turns that are left can both go to the same card, which then lies as before.' },
  ],
  limits: [
    { is: '1 to 20,000 cards', so: 'Looking through all of them for every single turn can take 2 billion steps.' },
    { is: '0 to 100,000 turns', so: 'There may be far more turns than cards, so some of them have to be got rid of.' },
    { is: 'Numbers from -10,000 to 10,000', so: 'The sum stays within 200 million either way and fits into an ordinary whole number.' },
  ],
  hints: [
    'What does turning over an 8 do to the sum? And turning over a -8? Which card would you turn first if you had only one turn?',
    'Suppose no number is negative any more, but there are still turns to make. What happens if you turn the same card twice?',
    'So of the turns left over only one can matter, and only if their number is odd. On which card does it cost the least?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards, what lies on top' } },
    *steps() {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, cards: { cells, tone } })
      yield draw('Five cards lie on the table. What lies on top adds up to 4 - 5 + 2 - 1 - 3 = -3.', [4, -5, 2, -1, -3], {}, { sum: -3 })
      yield draw('Turn over the -5, and there is a 5. The sum goes up by 10: the 5 is no longer taken away, and it is added as well.', [4, 5, 2, -1, -3], { good: [1] }, { sum: 7 })
      yield draw('With a positive number it is the other way round. Turning over the 4 makes the sum smaller by 8.', [-4, 5, 2, -1, -3], { bad: [0], kept: [1] }, { sum: -1 })
      yield draw('Turning the same card a second time puts everything back. Both turns count, but nothing has changed.', [4, 5, 2, -1, -3], { pair: [0], kept: [1] }, { sum: 7 })
      yield draw('Looked for is the largest sum after exactly 4 turns, no more and no fewer.', [4, -5, 2, -1, -3], {}, { sum: -3 })
    },
  },
  cases: [
    { name: 'No turns', in: { cards: [-4, 3], k: 0 } },
    { name: 'One card, turned often', in: { cards: [7], k: 100000 } },
    { name: 'One card, an odd number of turns', in: { cards: [7], k: 5 } },
    { name: 'A zero takes what is left', in: { cards: [-4, 0, 6, 2], k: 4 } },
    { name: 'Nothing negative, one turn', in: { cards: [6, 3, 8], k: 1 } },
    { name: 'The smallest one was negative', in: { cards: [-1, 3, -8, 5], k: 5 } },
    { name: 'A turn for each negative number', in: { cards: [-2, 4, -6, -3, 1], k: 3 } },
    { name: 'Two turns for four negative numbers', in: { cards: [-1, 4, -6, -2, -8], k: 2 } },
    { name: 'All negative, one turn too few', in: { cards: [-2, -9, -4, -1, -6], k: 4 } },
    { name: 'The largest numbers', in: { cards: [-10000, 10000, -10000, 9999], k: 3 } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(2, 8)) {
    const high = n > 8 ? 10000 : 9
    return { cards: r.ints(n, -high, high), k: r.int(1, n > 8 ? n : n + 3) }
  },
  worst: (n) => ({ cards: range(n).map((i) => ((i * 7919) % 20001) - 10000), k: n }),

  approaches: [
    {
      id: 'smallest-each-time',
      name: 'Turn over the smallest number, k times',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'For each of the k turns all n cards are read once to find the smallest number.',
      idea: [
        'Turning over a -5 makes the sum larger by 10, twice its size. Turning over a 5 makes it smaller by 10. So among negative numbers the smallest one brings in most, and among positive ones the smallest one costs least.',
        'So the rule is the same every time: turn over the smallest number that lies on top now. When nothing is negative any more, it is the same card that goes back and forth.',
      ],
      right: [
        'In the end only one thing counts: which cards were turned an odd number of times. Suppose a plan leaves -7 lying and turns over -5 instead. Swap the two, and the sum gets larger by 4. So with few turns the smallest numbers go first.',
        'If there are enough turns for all negative numbers, those are turned and the rest of the turns should do nothing. Two on one card cancel out. If one is left, it costs twice the size of its card, so take the card with the smallest size. That is just what the rule does.',
      ],
      use: 'By hand, or when k is small. It is also the shortest to explain.',
      views: { cards: { type: 'row', label: 'cards, what lies on top' } },
      *steps({ cards, k }) {
        const a = [...cards], turned = new Set()
        const draw = (at, say, left, tone = {}, i = null) => ({ at, say, vars: { left, sum: total(a) }, cards: { cells: [...a], tone: { kept: [...turned].filter((j) => a[j] > 0 && j !== i), ...tone }, at: { smallest: i } } })
        yield draw('start', `Looked for is the largest sum after exactly ${times(k)}. Now the cards add up to ${total(a)}.`, k)
        for (let left = k; left > 0; left--) {
          let i = 0
          for (let j = 1; j < a.length; j++) if (a[j] < a[i]) i = j
          const x = a[i]
          a[i] = -x || 0
          if (a[i]) turned.add(i)
          yield draw(['find', 'turn'], x < 0 ? `The smallest number is ${x}. Turn it over: the sum goes up by ${-2 * x}. ${left > 1 ? `Then ${times(left - 1)} left.` : 'That was the last turn.'}` : x ? `Nothing is negative now, but ${left === 1 ? 'one turn is' : `${left} turns are`} still to be made. The smallest number is ${x}, there it costs least: ${2 * x}.` : `The smallest number is 0. Turning it over changes nothing. ${left > 1 ? `Then ${times(left - 1)} left.` : 'That was the last turn.'}`, left - 1, x < 0 ? { good: [i] } : x ? { bad: [i] } : { pair: [i] }, i)
        }
        yield draw('end', `${k ? 'All turns are made' : 'There are no turns to make'}. ${plus(a)} = ${total(a)}, and that is the answer.`, 0, { good: range(a.length) })
        return total(a)
      },
      code: {
        python: `
def largest_sum(cards, k):
    cards = cards[:]                                         #@ start
    for _ in range(k):
        i = 0
        for j in range(1, len(cards)):                       #@ find
            if cards[j] < cards[i]:                          #@ find
                i = j
        cards[i] = -cards[i]                                 #@ turn
    return sum(cards)                                        #@ end
`,
        js: `
function largestSum(cards, k) {
  cards = [...cards];                                        //@ start
  for (let turn = 0; turn < k; turn++) {
    let i = 0;
    for (let j = 1; j < cards.length; j++) {                 //@ find
      if (cards[j] < cards[i]) i = j;                        //@ find
    }
    cards[i] = -cards[i];                                    //@ turn
  }
  return cards.reduce((sum, x) => sum + x, 0);               //@ end
}
`,
        java: `
class Solution {
  static int largestSum(int[] cards, int k) {
    cards = cards.clone();                                   //@ start
    for (int turn = 0; turn < k; turn++) {
      int i = 0;
      for (int j = 1; j < cards.length; j++) {               //@ find
        if (cards[j] < cards[i]) i = j;                      //@ find
      }
      cards[i] = -cards[i];                                  //@ turn
    }
    int sum = 0;
    for (int x : cards) sum += x;
    return sum;                                              //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int largestSum(vector<int> cards, int k) {
  int n = cards.size();                                      //@ start
  for (int turn = 0; turn < k; turn++) {
    int i = 0;
    for (int j = 1; j < n; j++) {                            //@ find
      if (cards[j] < cards[i]) i = j;                        //@ find
    }
    cards[i] = -cards[i];                                    //@ turn
  }
  return accumulate(cards.begin(), cards.end(), 0);          //@ end
}
`,
      },
    },
    {
      id: 'smallest-on-top',
      name: 'Keep the smallest number on top of a heap',
      time: 'O((n + k) log n)', space: 'O(n)', growth: false,
      cost: 'Building the heap takes about n steps. After each turn the card on top sinks to its place, along one path down the tree. Two programs take longer: Java puts the cards in one by one, and C++ empties the heap for the sum. Each of these can take n log n steps.',
      idea: 'The rule stays the same, only the search gets faster. A **heap** is a tree in which no number is larger than the two below it, so the smallest is always on top. Turn over the one on top. If it is too large for its place now, swap it with the smaller of the two below, until it fits.',
      right: 'After each swap down the tree is in order again above the card, and in the end below it too. So the card on top is always one with the smallest number, as in the first solution. The same numbers are turned over, and the sum is the same.',
      use: 'When turns come in one at a time and you need to know the best sum after each of them.',
      views: { heap: { type: 'heap', label: 'the cards as a heap, the smallest on top' } },
      *steps({ cards, k }) {
        const a = [...cards], n = a.length
        const sink = (i) => { for (;;) { let c = 2 * i + 1; if (c + 1 < n && a[c + 1] < a[c]) c++; if (c >= n || a[c] >= a[i]) return i; [a[i], a[c]] = [a[c], a[i]]; i = c } }
        for (let i = n >> 1; i >= 0; i--) sink(i)
        const draw = (at, say, left, tone = {}) => ({ at, say, vars: { left, sum: total(a) }, heap: { cells: [...a], tone } })
        yield draw('build', `Looked for is the largest sum after exactly ${times(k)}. Put the cards into a heap. The smallest number, ${a[0]}, is on top.`, k, { now: [0] })
        for (let left = k; left > 0; left--) {
          const x = a[0]
          a[0] = -x || 0
          const to = sink(0), change = x < 0 ? `the sum goes up by ${-2 * x}` : x ? `the sum goes down by ${2 * x}` : 'the sum stays the same'
          yield draw(['turn', 'sink'], `On top was ${x}. Turned over, ${change}. ${to ? `The ${-x || 0} sinks to its place. Now ${a[0]} is on top.` : `${-x || 0} is still the smallest and stays on top.`}`, left - 1, x < 0 ? { good: [to] } : x ? { bad: [to] } : { pair: [to] })
        }
        yield draw('end', `${k ? 'All turns are made' : 'There are no turns to make'}. The numbers in the heap add up to ${total(a)}, and that is the answer.`, 0, { good: range(n) })
        return total(a)
      },
      code: {
        python: `
from heapq import heapify, heapreplace

def largest_sum(cards, k):
    heap = cards[:]
    heapify(heap)                                            #@ build
    for _ in range(k):
        heapreplace(heap, -heap[0])                          #@ turn sink
    return sum(heap)                                         #@ end
`,
        js: `
function largestSum(cards, k) {
  const heap = [...cards];
  for (let i = heap.length >> 1; i >= 0; i--) sink(heap, i); //@ build
  for (let turn = 0; turn < k; turn++) {
    heap[0] = -heap[0];                                      //@ turn
    sink(heap, 0);                                           //@ sink
  }
  return heap.reduce((sum, x) => sum + x, 0);                //@ end
}

function sink(heap, i) {
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestSum(int[] cards, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    for (int x : cards) heap.add(x);                         //@ build
    for (int turn = 0; turn < k; turn++) {
      int x = heap.poll();                                   //@ turn
      heap.add(-x);                                          //@ sink
    }
    int sum = 0;
    for (int x : heap) sum += x;
    return sum;                                              //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int largestSum(const vector<int>& cards, int k) {
  priority_queue<int, vector<int>, greater<int>> heap(cards.begin(), cards.end());   //@ build
  for (int turn = 0; turn < k; turn++) {
    int x = heap.top();                                      //@ turn
    heap.pop();
    heap.push(-x);                                           //@ sink
  }
  int sum = 0;
  while (!heap.empty()) {
    sum += heap.top();
    heap.pop();
  }
  return sum;                                                //@ end
}
`,
      },
    },
    {
      id: 'largest-size-first',
      name: 'Walk through the cards, the largest size first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The cards are sorted once and walked through once. How many turns there are does not matter any more.',
      idea: [
        'Sort by **size**, that is without looking at the sign, the largest first. Walk through and turn over each negative number as long as there are turns. The ones that bring in most come first by themselves.',
        'At the end of the walk you are standing at the card with the smallest size. If the number of turns left is even, they cancel out there. If it is odd, turn this card once.',
      ],
      right: [
        'If the turns run out on the way, they went to the negative numbers of the largest size, and each of those brings in twice its size. No other choice brings in more.',
        'If some are left, no number is negative any more, which is the largest sum there can be at all. An even rest keeps it. After an odd rest at least one card has to lie on its negative side, and the last one costs least.',
      ],
      use: 'The usual way. It takes the same time for ten turns and for a billion.',
      views: { cards: { type: 'row', label: 'cards, the largest size first' } },
      *steps({ cards, k }) {
        const a = [...cards].sort((x, y) => Math.abs(y) - Math.abs(x)), n = a.length, turned = []
        let left = k
        const draw = (at, say, tone = {}, i = null) => ({ at, say, vars: { left, sum: total(a) }, cards: { cells: [...a], tone: { kept: turned.filter((j) => j !== i), ...tone }, at: { i } } })
        yield draw('sort', `Looked for is the largest sum after exactly ${times(k)}. Sort the cards by size, without looking at the sign.`)
        for (let i = 0; i < n; i++) {
          const x = a[i]
          if (x >= 0) { yield draw('look', `${x} is not negative. Turning it over would only cost something, so leave it.`, { now: [i] }, i); continue }
          if (!left) { yield draw('look', `${x} is negative, but there are no turns left. It stays as it is.`, { bad: [i] }, i); continue }
          a[i] = -x; left--; turned.push(i)
          yield draw(['look', 'turn'], `${x} is negative. Turn it over, that brings in ${-2 * x}. No card after it could bring in more.`, { good: [i] }, i)
        }
        if (left) {
          const x = a[n - 1], odd = left % 2, had = left
          if (odd) a[n - 1] = -x || 0
          left = 0
          yield draw(odd ? ['rest', 'flip'] : 'rest', odd ? `${had === 1 ? 'One turn is' : `${had} turns are`} left, an odd number. ${had > 1 ? 'All but one cancel out. ' : ''}Turn over the last card, it has the smallest size. That costs ${2 * x}.` : `${had} turns are left, an even number. Make them all on the last card, then it lies as before.`, odd ? { bad: [n - 1] } : { pair: [n - 1] }, n - 1)
        }
        yield draw('end', `${plus(a)} = ${total(a)}, and that is the answer.`, { good: range(n), kept: [] })
        return total(a)
      },
      code: {
        python: `
def largest_sum(cards, k):
    by_size = sorted(cards, key=abs, reverse=True)           #@ sort
    for i, x in enumerate(by_size):
        if x < 0 and k > 0:                                  #@ look
            by_size[i] = -x                                  #@ turn
            k -= 1                                           #@ turn
    if k % 2 == 1:                                           #@ rest
        by_size[-1] = -by_size[-1]                           #@ flip
    return sum(by_size)                                      #@ end
`,
        js: `
function largestSum(cards, k) {
  const bySize = [...cards].sort((a, b) => Math.abs(b) - Math.abs(a));   //@ sort
  for (let i = 0; i < bySize.length; i++) {
    if (bySize[i] < 0 && k > 0) {                            //@ look
      bySize[i] = -bySize[i];                                //@ turn
      k--;                                                   //@ turn
    }
  }
  const last = bySize.length - 1;
  if (k % 2 === 1) bySize[last] = -bySize[last];             //@ rest flip
  return bySize.reduce((sum, x) => sum + x, 0);              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestSum(int[] cards, int k) {
    int n = cards.length;
    Integer[] bySize = new Integer[n];
    for (int i = 0; i < n; i++) bySize[i] = cards[i];
    Arrays.sort(bySize, (a, b) -> Math.abs(b) - Math.abs(a));            //@ sort
    int sum = 0;
    for (int i = 0; i < n; i++) {
      if (bySize[i] < 0 && k > 0) {                          //@ look
        bySize[i] = -bySize[i];                              //@ turn
        k--;                                                 //@ turn
      }
      sum += bySize[i];
    }
    if (k % 2 == 1) sum -= 2 * bySize[n - 1];                //@ rest flip
    return sum;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

int largestSum(vector<int> cards, int k) {
  sort(cards.begin(), cards.end(),
       [](int a, int b) { return abs(a) > abs(b); });        //@ sort
  for (int& x : cards) {
    if (x < 0 && k > 0) {                                    //@ look
      x = -x;                                                //@ turn
      k--;                                                   //@ turn
    }
  }
  if (k % 2 == 1) cards.back() = -cards.back();              //@ rest flip
  return accumulate(cards.begin(), cards.end(), 0);          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns over the k smallest numbers, each once',
      js: `
function largestSum(cards, k) {
  const sorted = [...cards].sort((a, b) => a - b);
  return sorted.reduce((sum, x, i) => sum + (i < k ? -x : x), 0);
}
`,
    },
    {
      name: 'Stops when nothing is negative any more',
      js: `
function largestSum(cards, k) {
  const sorted = [...cards].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length && sorted[i] < 0 && k > 0; i++, k--) sorted[i] = -sorted[i];
  return sorted.reduce((sum, x) => sum + x, 0);
}
`,
    },
    {
      name: 'Turns over negative numbers as they come',
      js: `
function largestSum(cards, k) {
  const now = cards.map((x) => (x < 0 && k > 0 ? (k--, -x) : x));
  const sum = now.reduce((s, x) => s + x, 0);
  return k % 2 ? sum - 2 * Math.min(...now) : sum;
}
`,
    },
    {
      name: 'Makes the rest of the turns even when they cancel out',
      js: `
function largestSum(cards, k) {
  const sorted = [...cards].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length && sorted[i] < 0 && k > 0; i++, k--) sorted[i] = -sorted[i];
  const sum = sorted.reduce((s, x) => s + x, 0);
  return k > 0 ? sum - 2 * Math.min(...sorted) : sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning each card only once', text: 'With more turns than negative numbers, going on with the next larger card is tempting. But a card may be turned again. Here the fourth turn goes to the 1, which was a -1 before, and not to the 2.', wrong: 'Turns over the k smallest numbers, each once', shows: { cards: [4, -5, 2, -1, -3], k: 4 } },
    { title: 'Leaving out turns', text: 'It would be nice to stop as soon as nothing is negative. But the task says exactly k turns. If an odd number is left, one card has to go to its negative side.', wrong: 'Stops when nothing is negative any more', shows: { cards: [4, -5, 2, -1, -3], k: 4 } },
    { title: 'Taking the negative numbers from left to right', text: 'If the turns do not last for all of them, the order matters. A turned -7 brings in 14, a turned -3 only 6. So the largest size goes first.', wrong: 'Turns over negative numbers as they come', shows: { cards: [-3, -7, 2, -5], k: 2 } },
    { title: 'Forgetting that two turns cancel out', text: 'Only an odd rest costs something. With `k % 2` you see at once whether one turn is left that really changes a card.', wrong: 'Makes the rest of the turns even when they cancel out', shows: { cards: [5, -2, 3], k: 3 } },
  ],
  questions: [
    { q: 'Why does the order of the turns not matter?', a: 'Because the sum depends only on what lies on top in the end, and for each card that depends on whether it was turned an odd or an even number of times. So you can plan the turns as a set and make them in any order.' },
    { q: 'Do I have to sort at all?', a: 'Not always. If there are at least as many turns as negative numbers, one walk is enough: add up all sizes, remember the smallest one and count the negatives. Only if the turns run short do you need the largest sizes, and those can be found without full sorting too.' },
    { q: 'What does a zero do?', a: 'It takes any number of turns without changing the sum. With a zero among the cards you never lose anything, whatever is left over. The code needs no extra line for that, because the zero has the smallest size and is last.' },
    { q: 'What if I may make up to k turns?', a: 'Then stop when nothing is negative any more. The step for the odd rest falls away.' },
    { q: 'What if the largest product is looked for?', a: 'Then the number of minus signs matters and no longer the sum. The size of the product is always the same, only its sign can change. So look whether the number of negative cards can be made even.' },
  ],
  related: ['k-th-largest-number', 'join-numbers-to-the-largest-one', 'change-with-friendly-coins', 'shortest-total-waiting-time'],
}
