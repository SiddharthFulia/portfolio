const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LIMIT = 1000000000000
const half = (x) => Math.floor(x / 2)

// Backwards from the goal as JavaScript, with the places open where people go wrong
const backwards = ({ steps = '(x - start) * up', walk = 'x > start ? STEPS : (start - x) * down', best = 'walk(x)', odd = 'Math.min(price(half) + up, price(half + 1) + down)' } = {}) => `
function cheapestKeys(start, goal, twice, up, down) {
  const known = new Map(), walk = (x) => (${walk.replace('STEPS', steps)});
  const price = (x) => {
    if (x < 2 || x <= start) return walk(x);
    if (!known.has(x)) {
      const half = Math.floor(x / 2);
      let best = ${best};
      best = Math.min(best, twice + (x % 2 === 0 ? price(half) : ${odd}));
      known.set(x, best);
    }
    return known.get(x);
  };
  return price(goal);
}
`

export default {
  rank: 25008,
  title: 'Cheapest steps from one number to another',
  also: ['double, plus one and minus one with prices', 'minimum cost to reach a number with doubling', 'halve backwards from the goal', 'reach n from m with double and add'],
  level: 'hard',
  sections: ['greedy', 'graph-search'],
  parts: { numbers: 'powers-and-sequences' },
  tags: ['greedy', 'maths', 'shortest path', 'memoization'],
  topics: ['graphs'],
  about: 'Three keys double a number, add one or take one away, each for its own price. What is the cheapest way to the goal?',

  task: [
    'An old machine in a museum shows the number `start`. It has three keys. The first one doubles the number and costs `twice` coins. The second adds 1 and costs `up` coins. The third takes 1 away and costs `down` coins.',
    'You may press the keys as often as you like and in any order, but the number never goes below 0. Return the smallest number of coins that brings the display from `start` to `goal`.',
    'If the display shows `goal` already, the answer is 0. The goal may also be smaller than the start.',
  ],
  call: {
    name: 'cheapestKeys',
    takes: {
      start: { type: 'long', label: 'Number at the start', min: 0, max: LIMIT, most: 30 },
      goal: { type: 'long', label: 'Goal', min: 0, max: LIMIT, most: 30 },
      twice: { type: 'int', label: 'Price for doubling', min: 1, max: 1000, most: 50 },
      up: { type: 'int', label: 'Price for plus 1', min: 1, max: 1000, most: 50 },
      down: { type: 'int', label: 'Price for minus 1', min: 1, max: 1000, most: 50 },
    },
    gives: 'long',
  },
  examples: [
    { in: { start: 5, goal: 17, twice: 2, up: 3, down: 1 }, out: 6, why: 'The display shows 5, 10, 9, 18, 17. Doubling twice costs 4, and taking 1 away twice costs 2.' },
    { in: { start: 6, goal: 13, twice: 8, up: 1, down: 4 }, out: 7, why: 'Here plus 1 is so cheap that seven times plus 1 costs less than a single doubling.' },
    { in: { start: 12, goal: 8, twice: 1, up: 2, down: 5 }, out: 20, why: 'Only the third key makes the number smaller, so it has to be pressed four times.' },
  ],
  limits: [
    { is: 'start and goal go from 0 to 1,000,000,000,000', so: 'Nobody can keep a price for every number up to there. And the numbers do not fit into 32 bits.' },
    { is: 'Each key costs 1 to 1,000 coins', so: 'The answer is at most 10¹⁵, and nothing on the way gets larger than twice that. So 64 bits are enough, and JavaScript stays exact.' },
  ],
  hints: [
    'Forwards it is hard to say when to double. Go backwards from the goal. What was on the display just before the last doubling?',
    'An odd goal cannot come straight out of a doubling. So there was a plus 1 or a minus 1 after it. Could it make sense to press plus 1 twice after the last doubling?',
    'So before the last doubling the display showed half the goal, and for an odd goal one of the two numbers beside its half. How many different numbers can come up if you go on like this?',
  ],
  asks: {
    views: { shown: { type: 'row', index: false, label: 'what the display shows' }, paid: { type: 'row', index: false, label: 'coins for each key' } },
    *steps() {
      const cells = (shown, paid, tone = {}) => ({ shown: { cells: shown, tone }, paid: { cells: paid.length ? paid : ['–'] } })
      yield { say: 'The display shows 5 and shall show 17. Doubling costs 2 coins, plus 1 costs 3, minus 1 costs 1.', vars: { paid: 0 }, ...cells([5, '…', 17], []) }
      yield { say: 'Double as long as it fits, then add: 5, 10, and then seven times plus 1. That costs 2 + 21 = 23.', vars: { paid: 23 }, ...cells([5, 10, '…', 17], [2, 21], { bad: [2] }) }
      yield { say: 'Double twice and go back three: 5, 10, 20, 19, 18, 17. That is 2 + 2 + 1 + 1 + 1 = 7.', vars: { paid: 7 }, ...cells([5, 10, 20, 19, 18, 17], [2, 2, 1, 1, 1], { now: [2] }) }
      yield { say: 'Go back one before the second doubling: 5, 10, 9, 18, 17. Nothing is cheaper than these 6 coins.', vars: { paid: 6 }, ...cells([5, 10, 9, 18, 17], [2, 1, 2, 1], { good: [0, 1, 2, 3, 4] }) }
    },
  },
  hidden: [
    { name: 'Nothing to do', in: { start: 9, goal: 9, twice: 1, up: 1, down: 1 }, breaks: 'Going back from the goal without asking whether it is reached already. The answer is 0.' },
    { name: 'Down to zero', in: { start: 7, goal: 0, twice: 1, up: 1, down: 6 }, breaks: 'Taking the price of plus 1 for the way down. Seven times minus 1 costs 42.', catches: ['Pays for plus on the way down'] },
    { name: 'Begin at zero', in: { start: 0, goal: 6, twice: 3, up: 4, down: 1 }, breaks: 'Doubling the 0, which leads nowhere. First comes a plus 1, and 0, 1, 2, 3, 6 or 0, 1, 2, 4, 3, 6 is left to compare.', catches: ['Doubles as long as it fits'] },
    { name: 'Doubling is too expensive', in: { start: 11, goal: 24, twice: 50, up: 2, down: 2 }, breaks: 'Halving every even number without asking what the single steps would cost. 13 times plus 1 costs 26.', catches: ['Halves every even number'] },
    { name: 'Walk a little, then double', in: { start: 10, goal: 24, twice: 5, up: 2, down: 2 }, breaks: 'Comparing with single steps only at the goal. From 10 to 12 two steps are right, and then one doubling.', catches: ['Compares only at the goal', 'Halves every even number'] },
    { name: 'One step over the goal', in: { start: 4, goal: 15, twice: 1, up: 5, down: 1 }, breaks: 'Never going above the goal. 4, 8, 16 and back to 15 costs 3.', catches: ['Never steps back after doubling', 'Doubles as long as it fits'] },
    { name: 'The cheaper key is the wrong one', in: { start: 1, goal: 9, twice: 2, up: 3, down: 1 }, breaks: 'Choosing minus 1 at every odd number because it is cheaper. 1, 2, 4, 8, 9 costs 9, the ways through 10 cost more.', catches: ['Takes the cheaper key at odd numbers'] },
    { name: 'Start and goal side by side', in: { start: 15, goal: 16, twice: 1, up: 30, down: 2 }, breaks: 'Stopping as soon as the numbers fall below the start. Seven times down to 8 and one doubling costs 15.', catches: ['Doubles as long as it fits'] },
    { name: 'Largest goal, from zero', size: LIMIT, make: 'worst', breaks: 'A search that keeps a price for every number it has seen. There are far too many on the way.', catches: ['press-every-key', 'Doubles as long as it fits'] },
    { name: 'Largest numbers, all the way down', size: LIMIT, make: (r, n) => ({ start: n, goal: 0, twice: 1, up: 1, down: 1000 }), want: ({ start }) => start * 1000, breaks: 'Pressing minus 1 once for each number. The price is known without a single step: 10¹⁵ coins.', catches: ['press-every-key', 'Pays for plus on the way down'] },
    { name: 'Largest numbers, only walking', size: LIMIT, make: (r, n) => ({ start: Math.max(0, n - 999999), goal: n, twice: 1000, up: 1, down: 1000 }), want: ({ start, goal }) => goal - start, breaks: 'Halving the goal anyway. The start lies just below it, and 999,999 times plus 1 is the cheapest.', catches: ['Halves every even number'] },
    { name: 'Every second digit is a one', size: LIMIT, make: (r, n) => { let goal = 1; while (goal * 4 + 1 <= n) goal = goal * 4 + 1; return { start: 1, goal, twice: 7, up: 1000, down: 999 } }, breaks: 'Trying both neighbours of every odd number without remembering prices. Many of the ways meet again.', catches: ['press-every-key', 'Takes the cheaper key at odd numbers'] },
    { name: 'Large numbers, by chance', size: LIMIT, make: 'random', breaks: 'Every way whose work grows with the numbers and not with the number of their digits.', catches: ['press-every-key'] },
  ],
  random: (r, size) => {
    const most = size ? 1000 : r.pick([3, 9]), price = () => r.int(1, most), top = size ?? r.pick([8, 30])
    return { start: size ? r.int(0, Math.max(1, Math.floor(size / 1000))) : r.int(0, r.pick([3, top])), goal: size ? r.int(Math.floor(size / 2), size) : r.int(0, top), twice: price(), up: price(), down: price() }
  },
  worst: (n) => ({ start: 0, goal: n, twice: 1000, up: 1, down: 1 }),

  approaches: [
    {
      id: 'press-every-key',
      name: 'Press every key, cheapest number first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'In the worst case every number up to the goal is taken once out of a heap. For a goal of a trillion neither the time nor the memory is there.',
      idea: [
        'Think of the numbers as towns and of the keys as roads with a price. From each number three roads lead on. What is asked for is the cheapest way from one town to another.',
        'So always go on from the number that can be reached for the **fewest coins** so far. Press all three keys there, and note the new prices if they are lower than the ones before.',
        'Numbers above `goal + 1` are never needed, as long as the start is not larger itself. From up there only minus 1 leads back, one step at a time.',
      ],
      right: 'When a number comes out of the heap, its price is final: every other way to it would lead through a number that is still in the heap and costs at least as much already. So as soon as the goal comes out, the lowest price is found. And a doubling that lands two or more above the goal is no loss to leave out, since one minus 1 before it does the work of two behind it.',
      use: 'For small numbers, and for machines with other keys: whatever a key does, this search finds the cheapest way.',
      views: { prices: { type: 'grid', label: 'lowest price so far for each number' } },
      *steps({ start, goal, twice, up, down }) {
        const most = Math.max(start, goal + 1), best = new Map([[start, 0]]), done = new Set(), open = [[0, start]], rows = range(0, Math.ceil((most + 1) / 7))
        const draw = (tone) => ({ rows: rows.map((r) => range(0, 7).map((c) => (7 * r + c > most ? '' : best.get(7 * r + c) ?? '·'))), top: range(0, 7).map((c) => `+${c}`), left: rows.map((r) => 7 * r), tone: Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map((x) => [half(x / 3.5), x % 7])])) })
        yield { at: 'begin', say: `The display shows ${start}, and that has cost nothing. A point means that there is no way to a number yet.`, vars: { start, goal }, prices: draw({ now: [start] }) }
        for (;;) {
          open.sort((a, b) => a[0] - b[0] || a[1] - b[1])
          const [price, x] = open.shift()
          if (x === goal) { yield { at: ['take', 'end'], say: `${goal} is the cheapest open number, so its price is final. The answer is ${price}.`, vars: { price, x }, prices: draw({ good: [x] }) }; return price }
          if (price > best.get(x)) continue
          done.add(x)
          const found = []
          for (const [y, key] of [[2 * x, twice], [x + 1, up], [x - 1, down]]) if (y >= 0 && y <= most && price + key < (best.get(y) ?? Infinity)) { best.set(y, price + key); open.push([price + key, y]); found.push(y) }
          yield { at: ['take', ...(found.length ? ['press'] : [])], say: `${x} is the cheapest open number, for ${price}. ${found.length ? `From here ${found.length > 2 ? `${found[0]}, ${found[1]} and ${found[2]}` : found.join(' and ')} ${found.length > 1 ? 'get' : 'gets'} a lower price than before.` : 'Its keys lead to nothing new or cheaper.'}`, vars: { price, x }, prices: draw({ now: [x], pair: found, kept: [...done].filter((v) => v !== x) }) }
        }
      },
      code: {
        python: `
from heapq import heappop, heappush

def cheapest_keys(start, goal, twice, up, down):
    best, heap = {start: 0}, [(0, start)]   #@ begin
    most = max(start, goal + 1)
    while heap:
        price, x = heappop(heap)         #@ take
        if x == goal:
            return price                 #@ end
        if price > best[x]:
            continue
        for y, key in ((2 * x, twice), (x + 1, up), (x - 1, down)):
            if 0 <= y <= most and price + key < best.get(y, float("inf")):
                best[y] = price + key    #@ press
                heappush(heap, (price + key, y))   #@ press
`,
        js: `
function push(heap, item) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1][0] > item[0]) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = item;
}

function pop(heap) {
  const top = heap[0], item = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  for (let child = 1; child < n; child = 2 * i + 1) {
    if (child + 1 < n && heap[child + 1][0] < heap[child][0]) child++;
    if (heap[child][0] >= item[0]) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = item;
  return top;
}

function cheapestKeys(start, goal, twice, up, down) {
  const best = new Map([[start, 0]]), heap = [[0, start]];   //@ begin
  const most = Math.max(start, goal + 1);
  while (heap.length) {
    const [price, x] = pop(heap);        //@ take
    if (x === goal) return price;        //@ end
    if (price > best.get(x)) continue;
    for (const [y, key] of [[2 * x, twice], [x + 1, up], [x - 1, down]]) {
      if (y >= 0 && y <= most && price + key < (best.get(y) ?? Infinity)) {
        best.set(y, price + key);        //@ press
        push(heap, [price + key, y]);    //@ press
      }
    }
  }
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;
import java.util.PriorityQueue;

class Solution {
  static long cheapestKeys(long start, long goal, int twice, int up, int down) {
    Map<Long, Long> best = new HashMap<>();
    PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    best.put(start, 0L);                 //@ begin
    heap.add(new long[] {0, start});     //@ begin
    long most = Math.max(start, goal + 1);
    while (!heap.isEmpty()) {
      long[] top = heap.poll();          //@ take
      long price = top[0], x = top[1];   //@ take
      if (x == goal) return price;       //@ end
      if (price > best.get(x)) continue;
      long[][] roads = {{2 * x, twice}, {x + 1, up}, {x - 1, down}};
      for (long[] road : roads) {
        long y = road[0], sum = price + road[1];
        if (y >= 0 && y <= most && sum < best.getOrDefault(y, Long.MAX_VALUE)) {
          best.put(y, sum);              //@ press
          heap.add(new long[] {sum, y}); //@ press
        }
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

long long cheapestKeys(long long start, long long goal, int twice, int up, int down) {
  using Item = pair<long long, long long>;
  unordered_map<long long, long long> best;
  priority_queue<Item, vector<Item>, greater<Item>> heap;
  best[start] = 0;                       //@ begin
  heap.push({0, start});                 //@ begin
  long long most = max(start, goal + 1);
  while (!heap.empty()) {
    auto [price, x] = heap.top();        //@ take
    heap.pop();                          //@ take
    if (x == goal) return price;         //@ end
    if (price > best[x]) continue;
    vector<Item> roads = {{2 * x, twice}, {x + 1, up}, {x - 1, down}};
    for (auto [y, key] : roads) {
      if (y < 0 || y > most) continue;
      auto old = best.find(y);
      if (old == best.end() || price + key < old->second) {
        best[y] = price + key;           //@ press
        heap.push({price + key, y});     //@ press
      }
    }
  }
  return -1;
}
`,
      },
    },
    {
      id: 'backwards-and-remember',
      name: 'Ask backwards and remember',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'Each question halves the number, and for each size only two different numbers can come up. For a trillion these are about 80 questions.',
      idea: [
        'Ask for the last doubling before the goal. After it, plus 1 or minus 1 is pressed **at most once**: two presses behind a doubling do the same as one press before it, and one costs less.',
        'So an even number comes straight from its half. An odd one comes from one of the two numbers beside its half, with a minus 1 or a plus 1 behind the doubling. Or there was no doubling at all, and the whole way was walked in single steps.',
        'Each of these answers needs the price of a number half as large, so ask the same question there. The same number can be asked for twice. Write down its price the first time.',
        'Up to the start only minus 1 helps, and the price is known at once.',
      ],
      right: [
        'Take a cheapest way to `x` and look at its last doubling, from `m` to `2m`. If two or more plus 1 came after it, one plus 1 before the doubling would replace two of them and save a press. The same holds for minus 1. So `2m` is `x` or right beside it, and all such `m` are tried. Without a doubling the way consists of single steps, and that price is compared as well.',
        'Below the start a doubling never pays: to get to a smaller `m` first, you have already passed `x` on the way down.',
      ],
      use: 'When you want to write the solution straight from the idea. It also tells which keys to press, if you write down the choice together with the price.',
      views: { known: { type: 'map', label: 'number and its price, once it is known' }, asked: { type: 'row', index: false, label: 'waiting for an answer' } },
      *steps({ start, goal, twice, up, down }) {
        const known = new Map(), asked = [], walk = (x) => (x > start ? (x - start) * up : (start - x) * down)
        const ask = function* (x) {
          if (x < 2 || x <= start) {
            const price = walk(x)
            yield { at: 'walk', say: x === start ? `${x} is the start. It costs nothing.` : x < start ? `${x} lies below the start ${start}. ${start - x === 1 ? 'One minus 1 costs' : `${start - x} times minus 1 cost`} ${price}.` : 'From 0 to 1 only plus 1 helps.', vars: { x }, known: { pairs: new Map(known) }, asked: { cells: [...asked, x], tone: { now: [asked.length] } } }
            return price
          }
          if (known.has(x)) { yield { at: 'known', say: `The price of ${x} has been worked out before: ${known.get(x)}. No need to ask again.`, vars: { x }, known: { pairs: new Map(known), tone: { now: [x] } }, asked: { cells: [...asked, x], tone: { now: [asked.length] } } }; return known.get(x) }
          const h = half(x), odd = x % 2 === 1
          asked.push(x)
          yield { at: 'single', say: `${x} in single steps costs ${x - start} · ${up} = ${walk(x)}. ${odd ? `And through a doubling? ${x} is odd, so ask for ${h} and ${h + 1}.` : `And through a doubling? Ask for the half, ${h}.`}`, vars: { x }, known: { pairs: new Map(known) }, asked: { cells: [...asked], tone: { now: [asked.length - 1] } } }
          const a = yield* ask(h), b = odd ? yield* ask(h + 1) : 0
          const best = Math.min(walk(x), twice + (odd ? Math.min(a + up, b + down) : a))
          known.set(x, best)
          yield { at: [odd ? 'odd' : 'even', 'note'], say: odd ? `${x} through ${h}: ${a} + ${twice} + ${up} = ${a + twice + up}. Through ${h + 1}: ${b} + ${twice} + ${down} = ${b + twice + down}. Single steps: ${walk(x)}. The best is ${best}.` : `${x} through ${h}: ${a} + ${twice} = ${a + twice}. Single steps: ${walk(x)}. The best is ${best}.`, vars: { x, best }, known: { pairs: new Map(known), tone: { now: [x] } }, asked: { cells: [...asked], tone: { kept: [asked.length - 1] } } }
          asked.pop()
          return best
        }
        const answer = yield* ask(goal)
        yield { at: 'end', say: `The price of the goal ${goal} is known: ${answer}.`, vars: { goal }, known: { pairs: new Map(known), tone: known.has(goal) ? { good: [goal] } : {} }, asked: { cells: [goal], tone: { good: [0] } } }
        return answer
      },
      code: {
        python: `
def cheapest_keys(start, goal, twice, up, down):
    known = {}
    def walk(x):
        return (x - start) * up if x > start else (start - x) * down
    def price(x):
        if x < 2 or x <= start:
            return walk(x)               #@ walk
        if x in known:
            return known[x]              #@ known
        best, half = walk(x), x // 2     #@ single
        if x % 2 == 0:
            best = min(best, twice + price(half))   #@ even
        else:
            over = min(price(half) + up, price(half + 1) + down)
            best = min(best, twice + over)   #@ odd
        known[x] = best                  #@ note
        return best
    return price(goal)                   #@ end
`,
        js: `
function cheapestKeys(start, goal, twice, up, down) {
  const known = new Map();
  const walk = (x) => (x > start ? (x - start) * up : (start - x) * down);
  const price = (x) => {
    if (x < 2 || x <= start) return walk(x);   //@ walk
    if (known.has(x)) return known.get(x);     //@ known
    let best = walk(x);                  //@ single
    const half = Math.floor(x / 2);      //@ single
    if (x % 2 === 0) {
      best = Math.min(best, twice + price(half));   //@ even
    } else {
      const over = Math.min(price(half) + up, price(half + 1) + down);
      best = Math.min(best, twice + over);   //@ odd
    }
    known.set(x, best);                  //@ note
    return best;
  };
  return price(goal);                    //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static Map<Long, Long> known;
  static long start, twice, up, down;

  static long walk(long x) {
    return x > start ? (x - start) * up : (start - x) * down;
  }

  static long price(long x) {
    if (x < 2 || x <= start) return walk(x);   //@ walk
    if (known.containsKey(x)) return known.get(x);   //@ known
    long best = walk(x), half = x / 2;   //@ single
    if (x % 2 == 0) {
      best = Math.min(best, twice + price(half));   //@ even
    } else {
      long over = Math.min(price(half) + up, price(half + 1) + down);
      best = Math.min(best, twice + over);   //@ odd
    }
    known.put(x, best);                  //@ note
    return best;
  }

  static long cheapestKeys(long from, long goal, int toTwice, int toUp, int toDown) {
    known = new HashMap<>();
    start = from;
    twice = toTwice;
    up = toUp;
    down = toDown;
    return price(goal);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <unordered_map>
using namespace std;

long long cheapestKeys(long long start, long long goal, int twice, int up, int down) {
  unordered_map<long long, long long> known;
  auto walk = [&](long long x) {
    return x > start ? (x - start) * up : (start - x) * down;
  };
  function<long long(long long)> price = [&](long long x) -> long long {
    if (x < 2 || x <= start) return walk(x);   //@ walk
    if (known.count(x)) return known[x]; //@ known
    long long best = walk(x), half = x / 2;   //@ single
    if (x % 2 == 0) {
      best = min(best, twice + price(half));   //@ even
    } else {
      long long over = min(price(half) + up, price(half + 1) + down);
      best = min(best, twice + over);    //@ odd
    }
    known[x] = best;                     //@ note
    return best;
  };
  return price(goal);                    //@ end
}
`,
      },
    },
    {
      id: 'two-numbers-for-each-size',
      name: 'Carry two neighbours along',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each halving, with a few sums in it. A goal of a trillion is down to 0 after 40 rounds.',
      idea: [
        'Halve the goal again and again and look at all numbers that can come up. In each round these are only two, and they are neighbours: the half rounded down, called `low`, and `low + 1`.',
        'So carry just two prices along: what it costs from `low` to the goal, and what it costs from `low + 1` to the goal. At the beginning these are 0 and one minus 1.',
        'For the next round both numbers are halved. The **even one of the two** comes straight from its half. The odd one can come from both new numbers, with a plus 1 or a minus 1 behind the doubling.',
        'In each round ask what it costs to walk from the start to one of the two in single steps. The cheapest sum of walking and going on to the goal is the answer.',
      ],
      right: 'Two neighbours `low` and `low + 1` have only two numbers beside their halves, and these are neighbours again. So nothing outside of them can ever be needed, and the two prices hold the cheapest way on from each. A cheapest way from start to goal begins with single steps up to its first doubling, which starts at one of the two numbers of some round, or it never doubles. All rounds are compared, so this way is among them. And every sum that is compared belongs to a way that exists, so none is too low.',
      use: 'The shortest way to write it, without recursion and without a table.',
      views: { rounds: { type: 'grid', label: 'two neighbours, each with its price to the goal' } },
      *steps({ start, goal, twice, up, down }) {
        const walk = (x) => (x > start ? (x - start) * up : (start - x) * down), rows = []
        const draw = (tone = {}) => ({ rows: rows.map((r) => [...r]), top: ['low', 'on', 'low+1', 'on', 'all'], tone })
        let low = goal, a = 0, b = down, best = walk(goal)
        rows.push([goal, 0, goal + 1, down, best])
        yield { at: 'begin', say: `From ${goal} there is nothing to do, from ${goal + 1} one minus 1. Walking from ${start} to ${goal} costs ${best}, the best so far.`, vars: { low, to_low: a, to_high: b, best }, rounds: draw({ now: [[0, 4]] }) }
        while (low > 0) {
          const even = low % 2 === 0, was = low;
          [a, b] = even ? [twice + Math.min(a, up + b), twice + down + b] : [twice + up + a, twice + Math.min(down + a, b)]
          low = half(low)
          const all = Math.min(walk(low) + a, walk(low + 1) + b), at = rows.length
          rows.push([low, a, low + 1, b, all])
          const better = all < best
          best = Math.min(best, all)
          yield {
            at: [even ? 'even' : 'odd', 'half', 'compare'],
            say: `${even ? was : was + 1} is even and comes straight from ${even ? low : low + 1}. With the walk from ${start}: ${walk(low)} + ${a} through ${low}, ${walk(low + 1)} + ${b} through ${low + 1}. ${better ? `${all} is the new best.` : `${best} stays the best.`}`,
            vars: { low, to_low: a, to_high: b, best }, rounds: draw({ now: [[at, 0], [at, 1], [at, 2], [at, 3]], pair: [[at - 1, even ? 0 : 2]], ...(better ? { good: [[at, 4]] } : {}) }),
          }
        }
        yield { at: 'end', say: `Nothing is left to halve. The cheapest of all rounds is ${best}.`, vars: { best }, rounds: draw({ good: rows.flatMap((r, i) => (r[4] === best ? [[i, 4]] : [])) }) }
        return best
      },
      code: {
        python: `
def cheapest_keys(start, goal, twice, up, down):
    def walk(x):
        return (x - start) * up if x > start else (start - x) * down
    low, to_low, to_high = goal, 0, down  #@ begin
    best = walk(goal)                    #@ begin
    while low > 0:
        if low % 2 == 0:
            to_low = twice + min(to_low, up + to_high)   #@ even
            to_high = twice + down + to_high   #@ even
        else:
            to_high = twice + min(down + to_low, to_high)   #@ odd
            to_low = twice + up + to_low   #@ odd
        low //= 2                        #@ half
        best = min(best, walk(low) + to_low, walk(low + 1) + to_high)   #@ compare
    return best                          #@ end
`,
        js: `
function cheapestKeys(start, goal, twice, up, down) {
  const walk = (x) => (x > start ? (x - start) * up : (start - x) * down);
  let low = goal, toLow = 0, toHigh = down;   //@ begin
  let best = walk(goal);                 //@ begin
  while (low > 0) {
    if (low % 2 === 0) {
      toLow = twice + Math.min(toLow, up + toHigh);   //@ even
      toHigh = twice + down + toHigh;    //@ even
    } else {
      toHigh = twice + Math.min(down + toLow, toHigh);   //@ odd
      toLow = twice + up + toLow;        //@ odd
    }
    low = Math.floor(low / 2);           //@ half
    best = Math.min(best, walk(low) + toLow, walk(low + 1) + toHigh);   //@ compare
  }
  return best;                           //@ end
}
`,
        java: `
class Solution {
  static long walk(long start, long x, int up, int down) {
    return x > start ? (x - start) * up : (start - x) * down;
  }

  static long cheapestKeys(long start, long goal, int twice, int up, int down) {
    long low = goal, toLow = 0, toHigh = down;   //@ begin
    long best = walk(start, goal, up, down);     //@ begin
    while (low > 0) {
      if (low % 2 == 0) {
        toLow = twice + Math.min(toLow, up + toHigh);   //@ even
        toHigh = twice + down + toHigh;  //@ even
      } else {
        toHigh = twice + Math.min(down + toLow, toHigh);   //@ odd
        toLow = twice + up + toLow;      //@ odd
      }
      low /= 2;                          //@ half
      best = Math.min(best, walk(start, low, up, down) + toLow);   //@ compare
      best = Math.min(best, walk(start, low + 1, up, down) + toHigh);   //@ compare
    }
    return best;                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long cheapestKeys(long long start, long long goal, int twice, int up, int down) {
  auto walk = [&](long long x) {
    return x > start ? (x - start) * up : (start - x) * down;
  };
  long long low = goal, toLow = 0, toHigh = down;   //@ begin
  long long best = walk(goal);           //@ begin
  while (low > 0) {
    if (low % 2 == 0) {
      toLow = twice + min(toLow, up + toHigh);   //@ even
      toHigh = twice + down + toHigh;    //@ even
    } else {
      toHigh = twice + min(down + toLow, toHigh);   //@ odd
      toLow = twice + up + toLow;        //@ odd
    }
    low /= 2;                            //@ half
    best = min({best, walk(low) + toLow, walk(low + 1) + toHigh});   //@ compare
  }
  return best;                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Doubles as long as it fits', js: `
function cheapestKeys(start, goal, twice, up, down) {
  let paid = 0;
  while (start > 0 && 2 * start <= goal) {
    start *= 2;
    paid += twice;
  }
  return paid + (goal > start ? (goal - start) * up : (start - goal) * down);
}
` },
    { name: 'Halves every even number', js: backwards({ best: 'Infinity' }) },
    { name: 'Never steps back after doubling', js: backwards({ odd: 'price(half) + up' }) },
    { name: 'Compares only at the goal', js: backwards({ best: 'x === goal ? walk(x) : Infinity' }) },
    { name: 'Takes the cheaper key at odd numbers', js: backwards({ odd: '(down < up ? price(half + 1) + down : price(half) + up)' }) },
    { name: 'Pays for plus on the way down', js: backwards({ walk: 'Math.abs(x - start) * up' }) },
  ],
  mistakes: [
    { title: 'Doubling as soon as it is possible', text: 'Forwards nobody can see whether a step back before the doubling would pay. Backwards it is clear: an even number comes from its half, an odd one from a number beside its half.', wrong: 'Doubles as long as it fits', shows: { start: 7, goal: 12, twice: 1, up: 2, down: 1 } },
    { title: 'Believing that doubling is always cheaper', text: 'Each key has its own price. If doubling is expensive, or the start lies close to the goal, single steps win. Compare them at every number, not only where halving ends.', wrong: 'Halves every even number', shows: { start: 9, goal: 10, twice: 4, up: 3, down: 2 } },
    { title: 'Always coming from below', text: 'An odd number can also be reached from above: double one more and take 1 away. With three ones in a row at the end in base two, this often saves several steps.', wrong: 'Never steps back after doubling', shows: { start: 2, goal: 7, twice: 1, up: 3, down: 1 } },
    { title: 'One choice for all odd numbers', text: 'The cheaper of the two single keys can lead to a number that is expensive itself. Both neighbours have to be asked.', wrong: 'Takes the cheaper key at odd numbers', shows: { start: 1, goal: 5, twice: 2, up: 3, down: 2 } },
    { title: 'Forgetting that the goal can be smaller', text: 'Then only minus 1 helps, and it has its own price. The same holds for every number below the start that comes up while halving.', wrong: 'Pays for plus on the way down', shows: { start: 8, goal: 5, twice: 1, up: 4, down: 1 } },
  ],
  questions: [
    { q: 'Why is one single step after a doubling enough?', a: 'Plus 1 before a doubling becomes plus 2 behind it. So whoever presses plus 1 twice after a doubling can press it once before, and pays for one press instead of two. The same is true for minus 1.' },
    { q: 'How do I get the keys and not only the price?', a: 'Write down for each number which choice was the cheapest: single steps, or which of the two numbers before the doubling. Then follow these notes from the goal to the start and read them backwards.' },
    { q: 'What changes if a key may cost nothing?', a: 'With a free plus 1 two presses are as cheap as one, but never cheaper, so the same numbers are enough. The answer stays right.' },
    { q: 'And if there is a key that multiplies by three?', a: 'Then ask backwards for a third as well, and for the remainder 1 or 2 with the single steps that belong to it. Remembering prices still works, only more numbers come up.' },
  ],
  related: ['fewest-steps-down-to-one', 'power-by-halving', 'shortest-path-in-a-weighted-graph'],
}
