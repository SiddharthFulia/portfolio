const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nightsIn = (a, b) => (a === b ? `night ${a}` : `nights ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const PRICES = { type: 'row', label: 'price of each night' }

export default {
  rank: 612,
  title: 'Fill a range with one value',
  known: ['lazy propagation', 'segment tree', 'range assignment'],
  also: ['range assign range sum', 'range update range query set', 'lazy assignment', 'Chtholly tree'],
  level: 'medium',
  tags: ['segment tree', 'intervals', 'binary search', 'design'],
  topics: ['segment-trees', 'balanced-trees'],
  about: 'Overwrite whole stretches of a list with one value and ask for sums. Orders wait, and a newer order wipes out the older ones.',

  task: [
    'A small hotel keeps one price for each night of the season. `prices[i]` is the price of night `i`. The owner never changes a single night, but always a whole stretch: from here to there each night costs the same now, whatever it cost before.',
    'Write a class `PriceCalendar` that starts with the list `prices`. `fill(first, last, price)` gives every night from `first` to `last` this price. `sum(first, last)` returns what a stay over these nights costs in all. Both ends are included, the first night is number 0, and a price of 0 is allowed: some nights are a present.',
  ],
  call: {
    kind: 'class',
    name: 'PriceCalendar',
    takes: {
      prices: { type: 'int[]', label: 'Price of each night', min: 0, max: 1000, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 49999, least: 1, upTo: 50000, most: 8 },
    },
    does: { fill: { takes: { first: 'int', last: 'int', price: 'int' } }, sum: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ prices, calls }) {
      for (const [verb, a, b, v] of calls) {
        if (a >= prices.length || b >= prices.length) return `Calls: the nights go from 0 to ${prices.length - 1}.`
        if (a > b) return `Calls: ${verb} ${a} ${b} ends before it begins.`
        if (verb === 'fill' && v > 1000) return 'Calls: a price goes from 0 to 1000.'
      }
      return undefined
    },
  },
  examples: [
    { in: { prices: [3, 8, 2, 6, 5, 4, 9, 7], calls: [['fill', 0, 3, 5], ['fill', 2, 3, 1], ['fill', 0, 3, 4], ['sum', 1, 2], ['sum', 3, 7]] }, out: [null, null, null, 8, 29], why: 'The third order covers the first two completely, so nights 0 to 3 cost 4 each. Nights 1 and 2 make 8. Nights 3 to 7 make 4 + 5 + 4 + 9 + 7 = 29.' },
    { in: { prices: [6, 4, 7, 9], calls: [['fill', 0, 3, 0], ['sum', 2, 3], ['fill', 1, 1, 5], ['sum', 0, 2]] }, out: [null, 0, null, 5], why: 'All nights are a present, so nights 2 and 3 cost 0. Then night 1 gets a price of 5 again.' },
    { in: { prices: [1, 2, 3, 4, 5, 6], calls: [['fill', 1, 4, 9], ['fill', 3, 5, 2], ['sum', 0, 3], ['sum', 4, 4]] }, out: [null, null, 21, 2], why: 'The two orders share nights 3 and 4, and there the later one counts: 1, 9, 9, 2, 2, 2.' },
  ],
  limits: [
    { is: '1 to 50,000 nights' },
    { is: '1 to 50,000 calls', so: 'Writing or adding night by night can take 2.5 billion steps.' },
    { is: 'Each price between 0 and 1,000', so: 'A whole season costs at most 50 million, that fits into 32 bits. But 0 cannot stand for “no order”.' },
  ],
  hints: [
    'After fill 0 3 5 you know the sum of nights 0 to 3 without touching one of them. When do you need the price of night 2 at all?',
    'Note the order at the part of the tree that it covers as a whole, and write nothing below. What do you have to do before you use something below this part?',
    'If two orders meet at the same part, which one counts? And why can an order that waits above never be older than one that waits below it?',
  ],
  asks: {
    views: { prices: PRICES },
    *steps({ prices }) {
      const now = [...prices], put = (a, b, v) => { for (let i = a; i <= b; i++) now[i] = v }
      const draw = (say, tone = {}, span, vars = {}) => ({ say, vars, prices: { cells: now, tone, span: span ? { range: span } : {} } })
      yield draw('Eight nights with their prices.')
      put(0, 3, 5)
      yield draw('fill 0 3 5: nights 0 to 3 all cost 5 now. The old prices 3, 8, 2 and 6 are forgotten, nothing is added to them.', { now: range(0, 4) }, [0, 3])
      put(2, 3, 1)
      yield draw('fill 2 3 1: these two nights had just been set to 5. Now they cost 1, the last order counts.', { now: [2, 3] }, [2, 3])
      put(0, 3, 4)
      yield draw('fill 0 3 4 covers both older orders. Nothing is left of the 5 and the 1.', { now: range(0, 4) }, [0, 3])
      yield draw('sum 1 2 asks what nights 1 and 2 cost together: 4 + 4 = 8.', { good: [1, 2] }, [1, 2], { answer: 8 })
      yield draw('sum 3 7 is 4 + 5 + 4 + 9 + 7 = 29. Only the questions give something back.', { good: range(3, 8) }, [3, 7], { answer: 29 })
    },
  },
  cases: [
    { name: 'One night', in: { prices: [12], calls: [['sum', 0, 0], ['fill', 0, 0, 7], ['sum', 0, 0], ['fill', 0, 0, 0], ['sum', 0, 0]] } },
    { name: 'A small order, then a large one over it', in: { prices: [1, 1, 1, 1, 1, 1, 1, 1], calls: [['fill', 2, 2, 9], ['fill', 0, 7, 3], ['sum', 2, 2], ['sum', 0, 3], ['sum', 2, 5]] } },
    { name: 'A large order, then a small one inside', in: { prices: [1, 1, 1, 1, 1, 1, 1, 1], calls: [['fill', 0, 7, 3], ['fill', 5, 5, 9], ['sum', 4, 7], ['sum', 4, 4], ['sum', 0, 7]] } },
    { name: 'Two orders wait below, a third above', in: { prices: [9, 9, 9, 9, 9, 9, 9, 9], calls: [['fill', 0, 1, 2], ['fill', 2, 3, 6], ['fill', 0, 7, 1], ['sum', 1, 2], ['sum', 0, 0], ['sum', 3, 4]] } },
    { name: 'Free nights over an older order', in: { prices: [5, 6, 7, 8], calls: [['fill', 0, 3, 9], ['fill', 0, 3, 0], ['sum', 1, 2], ['fill', 0, 0, 2], ['sum', 0, 1]] } },
    { name: 'The whole season twice', in: { prices: [4, 8, 1, 3, 7], calls: [['fill', 0, 4, 10], ['fill', 0, 4, 6], ['sum', 0, 4], ['sum', 3, 4]] } },
    { name: 'All ranges after three orders', in: { prices: [3, 1, 4, 1, 5], calls: [['fill', 1, 3, 10], ['fill', 0, 1, 7], ['fill', 3, 4, 2], ...range(0, 5).flatMap((a) => range(a, 5).map((b) => ['sum', a, b]))] } },
    { name: 'The highest price everywhere', in: { prices: range(0, 60).map(() => 1000), calls: [['sum', 0, 59], ['fill', 7, 48, 999], ['sum', 0, 59], ['fill', 0, 59, 1000], ['sum', 1, 58]] } },
    { name: 'One question and nothing filled', in: { prices: [6], calls: [['sum', 0, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const large = n > 8, price = () => (r.chance(0.15) ? 0 : r.int(1, large ? 1000 : 9))
    return {
      prices: r.list(n, price),
      calls: r.list(large ? n : r.int(2, 7), () => { const a = r.int(0, n - 1), b = r.int(a, n - 1); return r.chance(0.55) ? ['fill', a, b, price()] : ['sum', a, b] }),
    }
  },
  worst: (n) => ({ prices: range(0, n).map((i) => 1 + (i % 900)), calls: range(0, n).map((i) => (i % 2 ? ['fill', (i * 7) % n, (i * 7) % n, i % 1000] : ['sum', 0, n - 1])) }),

  approaches: [
    {
      id: 'night-by-night',
      name: 'Write the price into each night',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: each order writes all nights of its range, and each question adds them all up. That can be the whole season every time.',
      idea: [
        'An order is carried out at once: every night of its range gets the new price, and the old one is overwritten.',
        'So the list is always up to date, and a question only has to add up its nights.',
      ],
      right: 'Orders are carried out one after the other, and each one replaces what it finds. So every night always holds the price of the last order that named it, or its first price if none did. A question only adds up what is there.',
      use: 'For a short calendar, or if the ranges are short. Many nights are written several times before anybody asks for them.',
      views: { prices: PRICES },
      *steps({ prices: given, calls }) {
        const prices = [...given], out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, prices: { cells: prices, tone, span: span ? { range: span } : {}, at: i === undefined ? {} : { i } } })
        yield draw('begin', 'Keep the price of each night in a list.', {})
        for (const [verb, a, b, v] of calls) {
          let total = 0
          for (let i = a; i <= b; i++) {
            const head = i === a ? `${verb} ${a} ${b}${verb === 'fill' ? ` ${v}` : ''}: ` : '', night = `${head ? 'night' : 'Night'} ${i}`
            if (verb === 'fill') {
              const old = prices[i]
              prices[i] = v
              yield draw('write', `${head}${night} cost ${old}. ${old === v ? `It is ${v} again, but we wrote it all the same.` : `Write ${v} over it.`}`, { price: v }, { good: range(a, i), now: [i] }, [a, b], i)
            } else {
              total += prices[i]
              yield draw('add', `${head}${night} costs ${prices[i]}. Together ${total}.`, { total }, { good: range(a, i), now: [i] }, [a, b], i)
            }
          }
          out.push(verb === 'fill' ? null : total)
          if (verb === 'sum') yield draw('answer', `Night ${b} was the last one. The stay costs ${total}.`, { total }, { good: range(a, b + 1) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class PriceCalendar:
    def __init__(self, prices):
        self.prices = list(prices)            #@ begin

    def fill(self, first, last, price):
        for i in range(first, last + 1):
            self.prices[i] = price            #@ write

    def sum(self, first, last):
        total = 0
        for i in range(first, last + 1):
            total += self.prices[i]           #@ add
        return total                          #@ answer
`,
        js: `
class PriceCalendar {
  constructor(prices) {
    this.prices = [...prices];                //@ begin
  }
  fill(first, last, price) {
    for (let i = first; i <= last; i++) this.prices[i] = price;   //@ write
  }
  sum(first, last) {
    let total = 0;
    for (let i = first; i <= last; i++) total += this.prices[i];  //@ add
    return total;                             //@ answer
  }
}
`,
        java: `
class PriceCalendar {
  private final int[] prices;

  PriceCalendar(int[] prices) {
    this.prices = prices.clone();             //@ begin
  }

  void fill(int first, int last, int price) {
    for (int i = first; i <= last; i++) prices[i] = price;    //@ write
  }

  int sum(int first, int last) {
    int total = 0;
    for (int i = first; i <= last; i++) total += prices[i];   //@ add
    return total;                             //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PriceCalendar {
  vector<int> prices;

 public:
  PriceCalendar(const vector<int>& prices) : prices(prices) {}   //@ begin

  void fill(int first, int last, int price) {
    for (int i = first; i <= last; i++) prices[i] = price;    //@ write
  }

  int sum(int first, int last) {
    int total = 0;
    for (int i = first; i <= last; i++) total += prices[i];   //@ add
    return total;                             //@ answer
  }
};
`,
      },
    },
    {
      id: 'runs-of-equal-prices',
      name: 'Keep runs of equal prices',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: an order makes at most two runs more than before and erases all runs inside. A question goes through the runs of its range, and in the beginning there can be n of them.',
      idea: [
        'After an order a whole stretch has one price. So do not store nights, but runs: where one begins and what a night in it costs. It ends where the next one begins.',
        'For an order cut the runs at both ends of the range, so that none sticks out. Then erase all runs in between and put a single new one in their place.',
        'A question takes the runs that touch the range. Each one adds its price times the number of its nights that lie inside.',
      ],
      right: 'Cutting a run in two does not change any price. After the two cuts every run lies either inside of the range or outside. Those inside are older than the order and lose all their nights to it, so none of them is needed any more. Those outside keep their price.',
      use: 'When there are many more orders than questions. Every run is erased only once, so an order has little to erase on average. Long orders also keep the list short. With short ones it stays long, and then long questions are slow.',
      views: { runs: { type: 'intervals', label: 'runs of nights with one price' } },
      *steps({ prices: given, calls }) {
        const n = given.length, out = []
        let runs = given.map((p, i) => [i, p])
        const endOf = (k) => runs[k + 1]?.[0] ?? n, draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, runs: { bars: runs.map(([s, p], k) => [s, endOf(k), `${p}`]), row: runs.map(() => 0), tone, at: marks } })
        const cut = (night) => { if (night < n && !runs.some(([s]) => s === night)) { const k = runs.findIndex((_, j) => endOf(j) > night); runs = [...runs.slice(0, k + 1), [night, runs[k][1]], ...runs.slice(k + 1)]; return true } return false }
        yield draw('begin', `At first each night is a run of its own${n > 1 ? `, that makes ${n}` : ''}.`, { runs: n })
        for (const [verb, a, b, v] of calls) {
          const marks = { begins: a, ends: b + 1 }
          if (verb === 'fill') {
            const made = [cut(a) && a, cut(b + 1) && b + 1].filter((x) => x !== false), inside = runs.map(([s], k) => (s >= a && s <= b ? k : -1)).filter((k) => k >= 0)
            yield draw('cut', `fill ${a} ${b} ${v}: ${made.length ? `cut at ${made.join(' and ')}, so that no run sticks out. Then ` : 'no run sticks out of the range. '}${inside.length === 1 ? `one run lies inside, and its price ${runs[inside[0]][1]} is` : `${inside.length} runs lie inside, and their prices are`} out of date.`, { runs: runs.length }, { bad: inside }, marks)
            runs = [...runs.filter(([s]) => s < a), [a, v], ...runs.filter(([s]) => s > b)]
            yield draw('erase', `${inside.length === 1 ? 'Erase it and put' : `Erase all ${inside.length} and put`} one run with the price ${v} there. ${runs.length === 1 ? 'One run is' : `${runs.length} runs are`} left in all.`, { runs: runs.length }, { now: [runs.findIndex(([s]) => s === a)] }, marks)
            out.push(null)
            continue
          }
          let total = 0
          const used = []
          runs.forEach(([s, p], k) => { if (s <= b && endOf(k) > a) used.push([k, p, Math.max(s, a), Math.min(endOf(k), b + 1)]) })
          for (const [j, [k, p, lo, hi]] of used.entries()) {
            total += p * (hi - lo)
            yield draw('add', `${j ? '' : `sum ${a} ${b}: `}${j ? big(nightsIn(lo, hi - 1)) : nightsIn(lo, hi - 1)} of this run ${hi - lo === 1 ? 'is' : 'are'} in the range. ${hi - lo} times ${p} is ${p * (hi - lo)}${j ? `, together ${total}` : ''}.`, { total }, { good: used.slice(0, j).map((x) => x[0]), now: [k] }, marks)
          }
          out.push(total)
          yield draw('answer', `${used.length === 1 ? 'One run was' : `${used.length} runs were`} enough. The stay costs ${total}.`, { total }, { good: used.map((x) => x[0]) }, marks)
        }
        return out
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right


class PriceCalendar:
    def __init__(self, prices):
        self.nights = len(prices)
        self.starts = list(range(len(prices)))   #@ begin
        self.prices = list(prices)            #@ begin

    def cut(self, night):
        k = bisect_left(self.starts, night)
        if night < self.nights and (k == len(self.starts) or self.starts[k] != night):
            self.starts.insert(k, night)
            self.prices.insert(k, self.prices[k - 1])
        return k

    def fill(self, first, last, price):
        a, b = self.cut(first), self.cut(last + 1)   #@ cut
        self.starts[a:b] = [first]            #@ erase
        self.prices[a:b] = [price]            #@ erase

    def sum(self, first, last):
        total, k = 0, bisect_right(self.starts, first) - 1
        while k < len(self.starts) and self.starts[k] <= last:
            end = self.starts[k + 1] if k + 1 < len(self.starts) else self.nights
            nights = min(end, last + 1) - max(self.starts[k], first)
            total += nights * self.prices[k]  #@ add
            k += 1
        return total                          #@ answer
`,
        js: `
class PriceCalendar {
  constructor(prices) {
    this.nights = prices.length;
    this.starts = prices.map((_, i) => i);    //@ begin
    this.prices = [...prices];                //@ begin
  }
  // The first run that begins at this night or later
  runFrom(night) {
    let lo = 0, hi = this.starts.length;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (this.starts[middle] < night) lo = middle + 1;
      else hi = middle;
    }
    return lo;
  }
  cut(night) {
    const k = this.runFrom(night);
    if (night < this.nights && this.starts[k] !== night) {
      this.starts.splice(k, 0, night);
      this.prices.splice(k, 0, this.prices[k - 1]);
    }
    return k;
  }
  fill(first, last, price) {
    const a = this.cut(first), b = this.cut(last + 1);   //@ cut
    this.starts.splice(a, b - a, first);      //@ erase
    this.prices.splice(a, b - a, price);      //@ erase
  }
  sum(first, last) {
    const { starts, prices, nights } = this;
    let total = 0;
    for (let k = this.runFrom(first + 1) - 1; k < starts.length && starts[k] <= last; k++) {
      const end = k + 1 < starts.length ? starts[k + 1] : nights;
      const a = starts[k] > first ? starts[k] : first, b = end <= last ? end : last + 1;
      total += (b - a) * prices[k];           //@ add
    }
    return total;                             //@ answer
  }
}
`,
        java: `
import java.util.*;

class PriceCalendar {
  private final int nights;
  private final TreeMap<Integer, Integer> runs = new TreeMap<>();

  PriceCalendar(int[] prices) {
    nights = prices.length;
    for (int i = 0; i < nights; i++) runs.put(i, prices[i]);   //@ begin
  }

  private void cut(int night) {
    if (night < nights) runs.putIfAbsent(night, runs.floorEntry(night).getValue());
  }

  void fill(int first, int last, int price) {
    cut(first);                               //@ cut
    cut(last + 1);                            //@ cut
    runs.subMap(first, last + 1).clear();     //@ erase
    runs.put(first, price);                   //@ erase
  }

  int sum(int first, int last) {
    int total = 0;
    Integer start = runs.floorKey(first);
    while (start != null && start <= last) {
      Integer next = runs.higherKey(start);
      int end = Math.min(next == null ? nights : next, last + 1);
      total += (end - Math.max(start, first)) * runs.get(start);   //@ add
      start = next;
    }
    return total;                             //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <map>
#include <vector>
using namespace std;

class PriceCalendar {
  int nights;
  map<int, int> runs;

  void cut(int night) {
    if (night < nights) runs.emplace(night, prev(runs.upper_bound(night))->second);
  }

 public:
  PriceCalendar(const vector<int>& prices) : nights(prices.size()) {
    for (int i = 0; i < nights; i++) runs[i] = prices[i];    //@ begin
  }

  void fill(int first, int last, int price) {
    cut(first);                               //@ cut
    cut(last + 1);                            //@ cut
    runs.erase(runs.find(first), runs.lower_bound(last + 1));   //@ erase
    runs[first] = price;                      //@ erase
  }

  int sum(int first, int last) {
    int total = 0;
    auto run = prev(runs.upper_bound(first));
    while (run != runs.end() && run->first <= last) {
      auto next = std::next(run);
      int end = min(next == runs.end() ? nights : next->first, last + 1);
      total += (end - max(run->first, first)) * run->second;   //@ add
      run = next;
    }
    return total;                             //@ answer
  }
};
`,
      },
    },
    {
      id: 'orders-that-wait',
      name: 'Let orders wait in a tree',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'Each call splits at most two parts per level, and there are 17 levels for 50,000 nights. Handing an order on writes two numbers into each of two parts.',
      idea: [
        'Build a tree of parts: the whole season, its halves, quarters and so on. Each part stores its sum. If an order covers a part as a whole, the sum is known at once: price times nights. Note the order there and write nothing below.',
        'What stands below a waiting order is out of date. That does no harm as long as nobody reads it.',
        'If a call has to go below such a part, hand the order on to both halves first. If an older order waits in one of them, it is replaced. It never reaches a night.',
      ],
      right: 'An order that waits above is always newer than everything below it, because nothing can get below this part without handing the order on first. So replacing is right, never adding and never keeping the older one. Each call hands on whatever waits on its way down. Then nothing waits above the parts it reads, and their sums are up to date.',
      use: 'When stretches are overwritten and sums are asked for in turns. For the smallest or largest value it works in the same way: after an order it is just the price.',
      views: { parts: { type: 'intervals', label: 'stored sums, in brackets an order that waits' }, prices: { type: 'row', label: 'what the nights really cost, not stored' } },
      *steps({ prices: given, calls }) {
        const n = given.length, real = [...given], out = []
        let size = 1
        while (size < n) size *= 2
        const sums = Array(2 * size).fill(0), orders = Array(2 * size).fill(null), levelOf = (i) => 31 - Math.clz32(i)
        const wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i), name = (i) => nightsIn(start(i), start(i) + wide(i) - 1)
        const all = range(1, 2 * size), under = (i) => { for (let j = i >> 1; j > 0; j >>= 1) if (orders[j] !== null) return true; return start(i) >= n }
        let marks = {}, span = [], used = [], head = ''
        const draw = (at, text, vars, tone = {}) => {
          const say = head ? `${head}: ${text}` : big(text), taken = new Set(Object.values(tone).flat())
          head = ''
          const tones = { gone: all.filter((i) => under(i) && !taken.has(i)), kept: all.filter((i) => orders[i] !== null && wide(i) > 1 && !under(i) && !taken.has(i) && !used.includes(i)), good: used.filter((i) => !taken.has(i)), ...tone }
          return { at, say, vars, parts: { bars: all.map((i) => [start(i), start(i) + wide(i), start(i) >= n ? '' : `${sums[i]}${orders[i] !== null && wide(i) > 1 ? ` (${orders[i]})` : ''}`]), row: all.map(levelOf), tone: Object.fromEntries(Object.entries(tones).map(([t, l]) => [t, l.map((i) => i - 1)])), at: marks }, prices: { cells: real, tone: {}, span: { range: span } } }
        }
        given.forEach((x, i) => { sums[size + i] = x })
        for (let i = size - 1; i > 0; i--) sums[i] = sums[2 * i] + sums[2 * i + 1]
        span = [0, -1]
        yield draw('build', `The nights are at the bottom. Every part above stores the sum of its nights${size > n ? ', empty places count 0' : ''}. No order waits yet.`, {})
        const inside = (i, a, b) => a <= start(i) && start(i) + wide(i) - 1 <= b
        const put = (i, price) => { sums[i] = wide(i) * price; orders[i] = price }
        function* open(i, a, b, cut) {
          const middle = start(i) + wide(i) / 2, left = a < middle, right = b >= middle, way = left && right ? 'both halves' : `the ${left ? 'left' : 'right'} half`
          if (orders[i] !== null) {
            const v = orders[i], old = [2 * i, 2 * i + 1].filter((j) => orders[j] !== null && wide(j) > 1).map((j) => orders[j])
            put(2 * i, v); put(2 * i + 1, v)
            orders[i] = null
            yield draw('hand', `we have to look into ${name(i)}, but the order ${v} waits here. Hand it on to both halves. ${old.length ? `The older ${old.length > 1 ? `orders ${old.join(' and ')} waiting there are` : `order ${old[0]} waiting there is`} replaced.` : 'What was stored there is out of date, it is overwritten.'}`, {}, { now: [i], pair: [2 * i, 2 * i + 1] })
          }
          yield draw(cut, `${name(i)} ${cut === 'cut' ? 'are not covered as a whole' : 'do not all belong to the stay'}. Go on in ${way}.`, {}, { now: [i] })
          return [left, right]
        }
        function* fill(i, a, b, v) {
          if (inside(i, a, b)) {
            const old = wide(i) > 1 ? orders[i] : null
            put(i, v)
            yield draw('whole', wide(i) === 1 ? `${name(i)} gets the price ${v}.` : `${name(i)} are covered as a whole: ${wide(i)} times ${v} is ${sums[i]}. The order waits here${old === null ? ', nothing below is written' : `. The ${old} that waited before is replaced, it never reached a night`}.`, { price: v }, { now: [i] })
            return
          }
          const [left, right] = yield* open(i, a, b, 'cut')
          if (left) yield* fill(2 * i, a, b, v)
          if (right) yield* fill(2 * i + 1, a, b, v)
          sums[i] = sums[2 * i] + sums[2 * i + 1]
          yield draw('join', `${name(i)}: the sum is made of the two halves again, ${sums[2 * i]} + ${sums[2 * i + 1]} = ${sums[i]}.`, { price: v }, { now: [i], pair: [2 * i, 2 * i + 1] })
        }
        let total = 0
        function* ask(i, a, b) {
          if (inside(i, a, b)) {
            total += sums[i]
            yield draw('take', `${name(i)} ${wide(i) === 1 ? 'belongs' : 'all belong'} to the stay. Take ${sums[i]}${used.length ? `, that makes ${total}` : ''}.${wide(i) > 1 && orders[i] !== null ? ' The order that waits is counted in it already.' : ''}`, { total }, { now: [i] })
            used.push(i)
            return
          }
          const [left, right] = yield* open(i, a, b, 'cut-ask')
          if (left) yield* ask(2 * i, a, b)
          if (right) yield* ask(2 * i + 1, a, b)
        }
        for (const [verb, a, b, v] of calls) {
          marks = { begins: a, ends: b + 1 }; span = [a, b]; used = []; total = 0
          head = `${verb} ${a} ${b}${verb === 'fill' ? ` ${v}` : ''}`
          if (verb === 'fill') { for (let i = a; i <= b; i++) real[i] = v; yield* fill(1, a, b, v); out.push(null); continue }
          yield* ask(1, a, b)
          out.push(total)
          yield draw('answer', `${used.length === 1 ? 'one part covers' : `${used.length} parts cover`} the stay. It costs ${total}.`, { total })
        }
        return out
      },
      code: {
        python: `
class PriceCalendar:
    def __init__(self, prices):
        self.size = 1
        while self.size < len(prices):
            self.size *= 2
        self.sums = [0] * self.size + list(prices) + [0] * (self.size - len(prices))
        self.orders = [None] * (2 * self.size)
        for i in range(self.size - 1, 0, -1):
            self.sums[i] = self.sums[2 * i] + self.sums[2 * i + 1]   #@ build

    def put(self, i, nights, price):
        self.sums[i] = nights * price                   #@ whole
        self.orders[i] = price                          #@ whole

    def hand_on(self, i, nights):
        if self.orders[i] is not None:
            self.put(2 * i, nights // 2, self.orders[i])       #@ hand
            self.put(2 * i + 1, nights // 2, self.orders[i])   #@ hand
            self.orders[i] = None                       #@ hand

    def fill(self, first, last, price):
        def visit(i, lo, hi):
            if first <= lo and hi <= last:
                self.put(i, hi - lo + 1, price)
                return
            self.hand_on(i, hi - lo + 1)
            middle = (lo + hi) // 2                     #@ cut
            if first <= middle:                         #@ cut
                visit(2 * i, lo, middle)
            if last > middle:                           #@ cut
                visit(2 * i + 1, middle + 1, hi)
            self.sums[i] = self.sums[2 * i] + self.sums[2 * i + 1]   #@ join

        visit(1, 0, self.size - 1)

    def sum(self, first, last):
        def ask(i, lo, hi):
            if first <= lo and hi <= last:
                return self.sums[i]                     #@ take
            self.hand_on(i, hi - lo + 1)
            middle, total = (lo + hi) // 2, 0           #@ cut-ask
            if first <= middle:                         #@ cut-ask
                total += ask(2 * i, lo, middle)
            if last > middle:                           #@ cut-ask
                total += ask(2 * i + 1, middle + 1, hi)
            return total

        return ask(1, 0, self.size - 1)                 #@ answer
`,
        js: `
class PriceCalendar {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);
    this.orders = Array(2 * this.size).fill(null);
    prices.forEach((x, i) => { this.sums[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) {
      this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];   //@ build
    }
  }
  put(i, nights, price) {
    this.sums[i] = nights * price;                      //@ whole
    this.orders[i] = price;                             //@ whole
  }
  handOn(i, nights) {
    if (this.orders[i] === null) return;
    this.put(2 * i, nights / 2, this.orders[i]);        //@ hand
    this.put(2 * i + 1, nights / 2, this.orders[i]);    //@ hand
    this.orders[i] = null;                              //@ hand
  }
  fill(first, last, price) {
    const visit = (i, lo, hi) => {
      if (first <= lo && hi <= last) return this.put(i, hi - lo + 1, price);
      this.handOn(i, hi - lo + 1);
      const middle = (lo + hi) >> 1;                    //@ cut
      if (first <= middle) visit(2 * i, lo, middle);    //@ cut
      if (last > middle) visit(2 * i + 1, middle + 1, hi);      //@ cut
      this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];   //@ join
    };
    visit(1, 0, this.size - 1);
  }
  sum(first, last) {
    const ask = (i, lo, hi) => {
      if (first <= lo && hi <= last) return this.sums[i];       //@ take
      this.handOn(i, hi - lo + 1);
      const middle = (lo + hi) >> 1;                    //@ cut-ask
      return (first <= middle ? ask(2 * i, lo, middle) : 0)     //@ cut-ask
        + (last > middle ? ask(2 * i + 1, middle + 1, hi) : 0); //@ cut-ask
    };
    return ask(1, 0, this.size - 1);                    //@ answer
  }
}
`,
        java: `
import java.util.*;

class PriceCalendar {
  private static final int NONE = -1;
  private final int size;
  private final int[] sums, orders;

  PriceCalendar(int[] prices) {
    int width = 1;
    while (width < prices.length) width *= 2;
    size = width;
    sums = new int[2 * size];
    orders = new int[2 * size];
    Arrays.fill(orders, NONE);
    System.arraycopy(prices, 0, sums, size, prices.length);
    for (int i = size - 1; i > 0; i--) sums[i] = sums[2 * i] + sums[2 * i + 1];   //@ build
  }

  private void put(int i, int nights, int price) {
    sums[i] = nights * price;                           //@ whole
    orders[i] = price;                                  //@ whole
  }

  private void handOn(int i, int nights) {
    if (orders[i] == NONE) return;
    put(2 * i, nights / 2, orders[i]);                  //@ hand
    put(2 * i + 1, nights / 2, orders[i]);              //@ hand
    orders[i] = NONE;                                   //@ hand
  }

  void fill(int first, int last, int price) {
    visit(1, 0, size - 1, first, last, price);
  }

  private void visit(int i, int lo, int hi, int first, int last, int price) {
    if (first <= lo && hi <= last) {
      put(i, hi - lo + 1, price);
      return;
    }
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                         //@ cut
    if (first <= middle) visit(2 * i, lo, middle, first, last, price);   //@ cut
    if (last > middle) visit(2 * i + 1, middle + 1, hi, first, last, price);   //@ cut
    sums[i] = sums[2 * i] + sums[2 * i + 1];            //@ join
  }

  int sum(int first, int last) {
    return ask(1, 0, size - 1, first, last);            //@ answer
  }

  private int ask(int i, int lo, int hi, int first, int last) {
    if (first <= lo && hi <= last) return sums[i];      //@ take
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                         //@ cut-ask
    return (first <= middle ? ask(2 * i, lo, middle, first, last) : 0)      //@ cut-ask
        + (last > middle ? ask(2 * i + 1, middle + 1, hi, first, last) : 0);   //@ cut-ask
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PriceCalendar {
  static constexpr int NONE = -1;
  int size = 1;
  vector<int> sums, orders;

  void put(int i, int nights, int price) {
    sums[i] = nights * price;                           //@ whole
    orders[i] = price;                                  //@ whole
  }

  void handOn(int i, int nights) {
    if (orders[i] == NONE) return;
    put(2 * i, nights / 2, orders[i]);                  //@ hand
    put(2 * i + 1, nights / 2, orders[i]);              //@ hand
    orders[i] = NONE;                                   //@ hand
  }

  void visit(int i, int lo, int hi, int first, int last, int price) {
    if (first <= lo && hi <= last) return put(i, hi - lo + 1, price);
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                         //@ cut
    if (first <= middle) visit(2 * i, lo, middle, first, last, price);   //@ cut
    if (last > middle) visit(2 * i + 1, middle + 1, hi, first, last, price);   //@ cut
    sums[i] = sums[2 * i] + sums[2 * i + 1];            //@ join
  }

  int ask(int i, int lo, int hi, int first, int last) {
    if (first <= lo && hi <= last) return sums[i];      //@ take
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                         //@ cut-ask
    return (first <= middle ? ask(2 * i, lo, middle, first, last) : 0)      //@ cut-ask
        + (last > middle ? ask(2 * i + 1, middle + 1, hi, first, last) : 0);   //@ cut-ask
  }

 public:
  PriceCalendar(const vector<int>& prices) {
    while (size < (int)prices.size()) size *= 2;
    sums.assign(2 * size, 0);
    orders.assign(2 * size, NONE);
    for (int i = 0; i < (int)prices.size(); i++) sums[size + i] = prices[i];
    for (int i = size - 1; i > 0; i--) sums[i] = sums[2 * i] + sums[2 * i + 1];   //@ build
  }

  void fill(int first, int last, int price) {
    visit(1, 0, size - 1, first, last, price);
  }

  int sum(int first, int last) {
    return ask(1, 0, size - 1, first, last);            //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never hands an order on',
      js: `
class PriceCalendar {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);
    prices.forEach((x, i) => { this.sums[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  fill(first, last, price, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) { this.sums[i] = (hi - lo + 1) * price; return; }
    const middle = (lo + hi) >> 1;
    this.fill(first, last, price, 2 * i, lo, middle);
    this.fill(first, last, price, 2 * i + 1, middle + 1, hi);
    this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  sum(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return this.sums[i];
    const middle = (lo + hi) >> 1;
    return this.sum(first, last, 2 * i, lo, middle) + this.sum(first, last, 2 * i + 1, middle + 1, hi);
  }
}
`,
    },
    {
      name: 'Keeps an older order when a newer one comes down',
      js: `
class PriceCalendar {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);
    this.orders = Array(2 * this.size).fill(null);
    prices.forEach((x, i) => { this.sums[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  handOn(i, nights) {
    if (this.orders[i] === null) return;
    for (const j of [2 * i, 2 * i + 1]) if (this.orders[j] === null) { this.sums[j] = this.orders[i] * nights / 2; if (nights > 2) this.orders[j] = this.orders[i]; }
    this.orders[i] = null;
  }
  fill(first, last, price, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) { this.sums[i] = (hi - lo + 1) * price; if (lo < hi) this.orders[i] = price; return; }
    this.handOn(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;
    this.fill(first, last, price, 2 * i, lo, middle);
    this.fill(first, last, price, 2 * i + 1, middle + 1, hi);
    this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  sum(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return this.sums[i];
    this.handOn(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;
    return this.sum(first, last, 2 * i, lo, middle) + this.sum(first, last, 2 * i + 1, middle + 1, hi);
  }
}
`,
    },
    {
      name: 'Takes an order of 0 for no order',
      js: `
class PriceCalendar {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);
    this.orders = Array(2 * this.size).fill(0);
    prices.forEach((x, i) => { this.sums[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  put(i, nights, price) { this.sums[i] = nights * price; this.orders[i] = price; }
  handOn(i, nights) {
    if (!this.orders[i]) return;
    this.put(2 * i, nights / 2, this.orders[i]);
    this.put(2 * i + 1, nights / 2, this.orders[i]);
    this.orders[i] = 0;
  }
  fill(first, last, price, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) { this.put(i, hi - lo + 1, price); return; }
    this.handOn(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;
    this.fill(first, last, price, 2 * i, lo, middle);
    this.fill(first, last, price, 2 * i + 1, middle + 1, hi);
    this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  sum(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return this.sums[i];
    this.handOn(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;
    return this.sum(first, last, 2 * i, lo, middle) + this.sum(first, last, 2 * i + 1, middle + 1, hi);
  }
}
`,
    },
    {
      name: 'Adds the new price to the old one',
      js: `
class PriceCalendar {
  constructor(prices) { this.prices = [...prices]; }
  fill(first, last, price) { for (let i = first; i <= last; i++) this.prices[i] += price; }
  sum(first, last) { let total = 0; for (let i = first; i <= last; i++) total += this.prices[i]; return total; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading below an order that waits', text: 'The part with the order has the right sum, the parts below have not. If a question goes below it, the order has to be handed on first, one level at a time.', wrong: 'Never hands an order on', shows: { prices: [3, 8], calls: [['fill', 0, 1, 5], ['sum', 0, 0]] } },
    { title: 'Protecting the older order', text: 'An order comes down and finds another one waiting. It looks polite to leave that one alone, but it is older. The one from above always wins.', wrong: 'Keeps an older order when a newer one comes down', shows: { prices: [3, 8, 2, 6], calls: [['fill', 0, 1, 5], ['fill', 0, 3, 4], ['sum', 0, 0]] } },
    { title: 'Using 0 for “no order”', text: 'When amounts are added, a waiting 0 means that there is nothing to do. Here 0 is a price like any other and has to be handed on. Take a value that can never be a price.', wrong: 'Takes an order of 0 for no order', shows: { prices: [3, 8], calls: [['fill', 0, 1, 0], ['sum', 1, 1]] } },
    { title: 'Adding instead of replacing', text: 'The tree for “add to a range” looks nearly the same. There two waiting amounts are added up. Here the second order takes the place of the first, in the sum and in the note.', wrong: 'Adds the new price to the old one', shows: { prices: [3], calls: [['fill', 0, 0, 5], ['sum', 0, 0]] } },
    { title: 'Not renewing the sums above', text: 'After an order the halves of a split part have new sums. On the way back the part has to add them up again, otherwise the next large question gets the old total.' },
  ],
  questions: [
    { q: 'What is the difference to adding to a range?', a: 'Additions may be carried out in any order, the result is the same. Overwriting depends on what came last. So orders must be handed on before a new one goes deeper. With additions you could also leave them where they are and collect them on the way down.' },
    { q: 'What if both kinds of calls are wanted, fill and add?', a: 'Keep two notes for each part, a price and an amount that is added on top. An order replaces both notes, the amount is 0 again. An addition only raises the amount. When handing on, first the price goes down, then the amount.' },
    { q: 'Does an order ever get lost?', a: 'Only when it is no longer needed. It is replaced by a newer order for the same whole part, so none of its nights would have kept the price anyway.' },
    { q: 'Is it bad that wrong numbers stand in the tree?', a: 'No, as long as each of them lies below an order that waits. Every way down passes this order and hands it on before it reads the numbers below.' },
    { q: 'When are runs better than the tree?', a: 'With many long orders and few questions. Then the number of runs falls quickly, and the code is short. If the prices are filled at random, soon only a handful of runs is left. But a test with single nights and long questions makes them slow.' },
  ],
  related: ['add-to-a-range-ask-for-a-range', 'parts-of-a-segment-tree-for-a-range', 'range-sums-while-values-change', 'is-the-product-of-a-range-negative'],
}
