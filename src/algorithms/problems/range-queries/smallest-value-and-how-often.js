const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const stationsIn = (a, b) => (a === b ? `station ${a}` : `stations ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const PRICES = { type: 'row', label: 'price at each station' }
// The numbers of the parts in a tree over `size` places
const shape = (size) => {
  const levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i)
  return { levelOf, wide, start, all: range(1, 2 * size), name: (i) => stationsIn(start(i), start(i) + wide(i) - 1) }
}

export default {
  rank: 615,
  title: 'Smallest value in a range and how often',
  known: ['segment tree', 'range minimum query'],
  also: ['minimum and number of minimums', 'range min count query', 'count of minimum on a segment'],
  level: 'medium',
  tags: ['segment tree', 'counting', 'design'],
  topics: ['segment-trees'],
  about: 'Name the lowest number between two places of a list and say how many times it stands there, while numbers change.',

  task: [
    'Petrol stations lie along a motorway. `prices[i]` is the price at station `i` in cents. The stations change their prices all the time. Drivers want to know the lowest price on their part of the way, and at how many stations they can get it, because a single one may be closed.',
    'Write a class `PetrolPrices` that starts with the list `prices`. `set(i, price)` gives station `i` a new price. `cheapest(first, last)` looks at the stations `first` to `last`, both included, and returns two numbers: the lowest price, and how many of these stations have it. The first station is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'PetrolPrices',
    takes: {
      prices: { type: 'int[]', label: 'Price at each station', min: 1, max: 999, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 49999, least: 1, upTo: 20000, most: 8 },
    },
    does: { set: { takes: { i: 'int', price: 'int' } }, cheapest: { takes: { first: 'int', last: 'int' }, gives: 'int[]' } },
    valid({ prices, calls }) {
      for (const [verb, a, b] of calls) {
        if (a >= prices.length || (verb === 'cheapest' && b >= prices.length)) return `Calls: the stations go from 0 to ${prices.length - 1}.`
        if (verb === 'cheapest' && a > b) return `Calls: cheapest ${a} ${b} ends before it begins.`
        if (verb === 'set' && (b < 1 || b > 999)) return 'Calls: a price goes from 1 to 999.'
      }
      return undefined
    },
  },
  examples: [
    { in: { prices: [5, 3, 7, 3, 6, 4, 3, 8], calls: [['cheapest', 1, 6], ['set', 3, 9], ['cheapest', 0, 5], ['set', 5, 6], ['cheapest', 2, 5]] }, out: [[3, 3], null, [3, 1], null, [6, 2]], why: 'Stations 1, 3 and 6 have the 3. Then station 3 gets dearer, and in the first six only station 1 is left. At last the prices 7, 9, 6, 6 are asked for: the lowest is 6, twice.' },
    { in: { prices: [4, 4, 4, 4, 4], calls: [['cheapest', 0, 4], ['cheapest', 1, 3], ['set', 2, 1], ['cheapest', 0, 4]] }, out: [[4, 5], [4, 3], null, [1, 1]], why: 'If all are equal, each of them counts, but each one only once. A single lower price makes all others unimportant.' },
    { in: { prices: [150, 149, 152], calls: [['cheapest', 0, 0], ['cheapest', 1, 2]] }, out: [[150, 1], [149, 1]], why: 'A range can be one station. The 149 is outside of the first one.' },
  ],
  limits: [
    { is: '1 to 50,000 stations' },
    { is: '1 to 20,000 calls', so: 'A look at each station for every question would mean a billion looks.' },
    { is: 'Each price between 1 and 999 cents', so: 'With so few prices for so many stations the lowest one often occurs dozens of times.' },
  ],
  hints: [
    'Two neighbouring pieces of the way, and for each one you know the lowest price and how often it occurs. Which three cases are there when you put them together?',
    'For the lowest price alone it does no harm if two pieces share a station. What goes wrong with the count then?',
    'Store both numbers for halves, quarters and so on. Which of them have to be worked out again when a station changes its price?',
  ],
  asks: {
    views: { prices: PRICES },
    *steps({ prices }) {
      const two = prices.map((x, i) => (i === 3 ? 9 : x)), three = two.map((x, i) => (i === 5 ? 6 : x))
      const draw = (say, cells, tone = {}, span, vars = {}) => ({ say, vars, prices: { cells, tone, span: span ? { range: span } : {} } })
      yield draw('Eight stations with their prices.', prices)
      yield draw('cheapest 1 6: the lowest price of stations 1 to 6 is 3, and three of them have it. The answer is 3 and 3.', prices, { good: [1, 3, 6] }, [1, 6], { answer: [3, 3] })
      yield draw('The first number is the price, the second one says how often it occurs. Where that is does not matter.', prices, { good: [1, 3, 6], pair: [2, 4, 5] }, [1, 6], { answer: [3, 3] })
      yield draw('set 3 9 and then cheapest 0 5: the 3 at station 6 lies outside. In the range only station 1 has it.', two, { good: [1], bad: [6], now: [3] }, [0, 5], { answer: [3, 1] })
      yield draw('set 5 6 and then cheapest 2 5: now the lowest price there is 6, and it occurs twice.', three, { good: [4, 5], bad: [1, 6] }, [2, 5], { answer: [6, 2] })
    },
  },
  cases: [
    { name: 'One station', in: { prices: [7], calls: [['cheapest', 0, 0], ['set', 0, 999], ['cheapest', 0, 0]] } },
    { name: 'The same price in both halves', in: { prices: [2, 5, 5, 2], calls: [['cheapest', 0, 3], ['cheapest', 1, 2], ['cheapest', 0, 2], ['cheapest', 1, 3]] } },
    { name: 'A lower price at the very end', in: { prices: [6, 6, 6, 6, 6, 6, 1], calls: [['cheapest', 0, 6], ['cheapest', 0, 5], ['cheapest', 2, 4]] } },
    { name: 'The lowest price goes, one by one', in: { prices: [1, 8, 1, 8, 1, 8, 8, 1], calls: [['cheapest', 0, 7], ['set', 4, 8], ['cheapest', 0, 7], ['set', 0, 8], ['cheapest', 0, 7], ['cheapest', 3, 6]] } },
    { name: 'A price that joins the lowest one', in: { prices: [3, 4, 5, 6], calls: [['set', 2, 3], ['cheapest', 0, 3], ['set', 3, 3], ['cheapest', 0, 3], ['set', 3, 3], ['cheapest', 1, 3]] } },
    { name: 'All ranges of six stations', in: { prices: [2, 1, 2, 2, 1, 2], calls: range(0, 6).flatMap((a) => range(a, 6).map((b) => ['cheapest', a, b])) } },
    { name: 'Lowest and highest price', in: { prices: [999, 1, 999, 999], calls: [['cheapest', 2, 3], ['cheapest', 0, 3], ['set', 1, 999], ['cheapest', 0, 3]] } },
    { name: 'A single station', in: { prices: [5], calls: [['cheapest', 0, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const large = n > 8, top = large ? 30 : r.int(2, 5)
    return {
      prices: r.ints(n, 1, large ? 999 : top).map((x) => (large && r.chance(0.5) ? 1 + (x % top) : x)),
      calls: r.list(large ? Math.min(n, 20000) : r.int(1, 7), () => { const a = r.int(0, n - 1); return r.chance(0.4) ? ['set', a, r.int(1, top)] : ['cheapest', a, r.int(a, n - 1)] }),
    }
  },
  worst: (n) => ({ prices: range(0, n).map(() => 7), calls: range(0, Math.min(n, 20000)).map((i) => (i % 2 ? ['set', (i * 7) % n, 7] : ['cheapest', Math.min(1, n - 1), n - 1])) }),

  approaches: [
    {
      id: 'compare-and-count',
      name: 'Compare and count along the way',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: a new price is written down in one step, but a question may lead past all n stations.',
      idea: [
        'Go through the range once and carry two numbers along: the lowest price so far and how often it has occurred.',
        'A dearer station changes nothing. One with the same price raises the count by 1. A cheaper one replaces the price, and the count begins again at 1.',
      ],
      right: 'After each station the two numbers are right for all stations seen so far. A higher price cannot be the lowest one. An equal price is one more. And if a lower one appears, all stations before it are dearer, so the old count is worth nothing.',
      use: 'For few questions. The three cases in it are all you need later on, too.',
      views: { prices: PRICES },
      *steps({ prices: given, calls }) {
        const prices = [...given], out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, prices: { cells: prices, tone, span: span ? { range: span } : {}, at: i === undefined ? {} : { i } } })
        yield draw('begin', 'Keep the price of each station.', {})
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = prices[a]
            prices[a] = b
            out.push(null)
            yield draw('set', `set ${a} ${b}: station ${a} asked for ${old}, now it asks for ${b}.`, {}, { now: [a] })
            continue
          }
          let low = Infinity, count = 0, where = []
          for (let i = a; i <= b; i++) {
            const x = prices[i], head = i === a ? `cheapest ${a} ${b}: ` : ''
            if (x < low) {
              const before = where
              where = [i]
              yield draw('lower', head ? `${head}begin with the ${x} at station ${a}. It is the lowest so far, seen once.` : `${x} is lower than ${low}. The ${before.length === 1 ? `old price does` : `${before.length} stations with ${low} do`} not count any more. Begin again at 1.`, { low: x, count: 1 }, { gone: range(a, i), now: [i] }, [a, b], i)
              low = x
              count = 1
            } else if (x === low) {
              count++
              yield draw('equal', `${x} once more. That is number ${count}.`, { low, count }, { gone: range(a, i).filter((j) => !where.includes(j)), good: [...where], now: [i] }, [a, b], i)
              where.push(i)
            } else yield draw('higher', `${x} is higher than ${low}. Nothing changes.`, { low, count }, { gone: range(a, i).filter((j) => !where.includes(j)), good: where, now: [i] }, [a, b], i)
          }
          out.push([low, count])
          yield draw('answer', `The range ends here. The lowest price is ${low}, and it was seen ${times(count)}.`, { low, count }, { good: where, gone: range(a, b + 1).filter((j) => !where.includes(j)) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class PetrolPrices:
    def __init__(self, prices):
        self.prices = list(prices)            #@ begin

    def set(self, i, price):
        self.prices[i] = price                #@ set

    def cheapest(self, first, last):
        low, count = float("inf"), 0
        for i in range(first, last + 1):
            price = self.prices[i]            #@ higher
            if price < low:
                low, count = price, 1         #@ lower
            elif price == low:
                count += 1                    #@ equal
        return [low, count]                   #@ answer
`,
        js: `
class PetrolPrices {
  constructor(prices) {
    this.prices = [...prices];                //@ begin
  }
  set(i, price) {
    this.prices[i] = price;                   //@ set
  }
  cheapest(first, last) {
    let low = Infinity, count = 0;
    for (let i = first; i <= last; i++) {
      const price = this.prices[i];           //@ higher
      if (price < low) {
        low = price;                          //@ lower
        count = 1;                            //@ lower
      } else if (price === low) {
        count++;                              //@ equal
      }
    }
    return [low, count];                      //@ answer
  }
}
`,
        java: `
class PetrolPrices {
  private final int[] prices;

  PetrolPrices(int[] prices) {
    this.prices = prices.clone();             //@ begin
  }

  void set(int i, int price) {
    prices[i] = price;                        //@ set
  }

  int[] cheapest(int first, int last) {
    int low = Integer.MAX_VALUE, count = 0;
    for (int i = first; i <= last; i++) {
      int price = prices[i];                  //@ higher
      if (price < low) {
        low = price;                          //@ lower
        count = 1;                            //@ lower
      } else if (price == low) {
        count++;                              //@ equal
      }
    }
    return new int[] {low, count};            //@ answer
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

class PetrolPrices {
  vector<int> prices;

 public:
  PetrolPrices(const vector<int>& prices) : prices(prices) {}   //@ begin

  void set(int i, int price) {
    prices[i] = price;                        //@ set
  }

  vector<int> cheapest(int first, int last) {
    int low = INT_MAX, count = 0;
    for (int i = first; i <= last; i++) {
      int price = prices[i];                  //@ higher
      if (price < low) {
        low = price;                          //@ lower
        count = 1;                            //@ lower
      } else if (price == low) {
        count++;                              //@ equal
      }
    }
    return {low, count};                      //@ answer
  }
};
`,
      },
    },
    {
      id: 'visit-every-place-that-has-it',
      name: 'Find the price, then visit all who have it',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'The price is found in O(log n). But each of the k stations that have it costs its own way down, and if all prices are equal, k is the whole range.',
      idea: [
        'A tree in which every part stores its lowest price tells quickly what the lowest price of a range is. How often it occurs, it does not know. The tree lies in one list: part 1 is the whole way, and the halves of part i are 2i and 2i + 1.',
        'So go down once more, but only into parts that can hold this price: a part whose lowest price is higher is left out as a whole. Every single station that is reached counts 1.',
      ],
      right: 'A part whose lowest price is higher than the wanted one cannot have a station with it. All other parts that touch the range are opened, so no station is missed. And since the two halves of a part share no station, none is reached twice.',
      use: 'When you want to know where these stations are, not only how many. For the count alone it does too much.',
      views: { parts: { type: 'intervals', label: 'lowest price in each part' } },
      *steps({ prices: given, calls }) {
        const n = given.length, out = []
        let size = 1
        while (size < n) size *= 2
        const { levelOf, wide, start, all, name } = shape(size), cells = Array(2 * size).fill(Infinity), spare = all.filter((i) => start(i) >= n)
        given.forEach((x, i) => { cells[size + i] = x })
        for (let i = size - 1; i > 0; i--) cells[i] = Math.min(cells[2 * i], cells[2 * i + 1])
        const draw = (at, say, vars, tone = {}, span) => {
          const taken = new Set(Object.values(tone).flat())
          return { at, say, vars, parts: { bars: all.map((i) => [start(i), start(i) + wide(i), start(i) < n ? `${cells[i]}` : '']), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: [...spare.filter((i) => !taken.has(i)), ...(tone.gone ?? [])] }).map(([t, l]) => [t, l.map((i) => i - 1)])), at: span ? { begins: span[0], ends: span[1] + 1 } : {} } }
        }
        yield draw('build', `The stations are at the bottom. Every part above stores the lower one of the two prices below it${size > n ? ', empty places have none' : ''}.`, {})
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = size + a
            const old = cells[i], way = [i]
            cells[i] = b
            while (i > 1) { i >>= 1; cells[i] = Math.min(cells[2 * i], cells[2 * i + 1]); way.push(i) }
            out.push(null)
            yield draw('set', `set ${a} ${b}: ${old} becomes ${b}.${way.length > 1 ? ' The parts above this station compare their halves again.' : ''}`, {}, { now: way })
            continue
          }
          const price = Math.min(...cells.slice(size + a, size + b + 1)), hits = [], skipped = []
          const cover = []
          for (let x = a + size, y = b + size + 1; x < y; x >>= 1, y >>= 1) { if (x % 2) cover.push(x++); if (y % 2) cover.push(--y) }
          yield draw('lowest', `cheapest ${a} ${b}: the blue parts make up the range. The lowest price in them is ${price}. But how many stations have it?`, { price, count: 0 }, { pair: cover }, [a, b])
          function* visit(i) {
            const lo = start(i), hi = lo + wide(i) - 1
            if (b < lo || hi < a) { skipped.push(i); return }
            if (cells[i] > price) {
              yield draw('skip', wide(i) === 1 ? `${big(name(i))} asks for ${cells[i]}, not for ${price}. Leave it out.` : `${big(name(i))}: the lowest price is ${cells[i]}, so nobody in there asks for ${price}. Leave them out unseen.`, { price, count: hits.length }, { good: hits, gone: [...skipped], bad: [i] }, [a, b])
              skipped.push(i)
              return
            }
            if (lo === hi) {
              yield draw('hit', `${big(name(i))} asks for ${price}. That is number ${hits.length + 1}.`, { price, count: hits.length + 1 }, { good: hits, gone: [...skipped], now: [i] }, [a, b])
              hits.push(i)
              return
            }
            yield draw('open', `${big(name(i))}: the lowest price is ${cells[i]}${cells[i] < price ? ', from outside of the range' : ''}. Look into both halves.`, { price, count: hits.length }, { good: hits, gone: [...skipped], now: [i] }, [a, b])
            yield* visit(2 * i)
            yield* visit(2 * i + 1)
          }
          yield* visit(1)
          out.push([price, hits.length])
          yield draw('answer', `The lowest price is ${price}, and ${hits.length === 1 ? 'one station has it' : `${hits.length} stations have it. Each of them had to be visited`}.`, { price, count: hits.length }, { good: hits, gone: skipped }, [a, b])
        }
        return out
      },
      code: {
        python: `
class PetrolPrices:
    def __init__(self, prices):
        self.size = 1
        while self.size < len(prices):
            self.size *= 2
        self.cells = [float("inf")] * (2 * self.size)
        self.cells[self.size:self.size + len(prices)] = prices
        for i in range(self.size - 1, 0, -1):
            self.cells[i] = min(self.cells[2 * i], self.cells[2 * i + 1])   #@ build

    def set(self, i, price):
        i += self.size
        self.cells[i] = price                 #@ set
        while i > 1:
            i //= 2
            self.cells[i] = min(self.cells[2 * i], self.cells[2 * i + 1])   #@ set

    def lowest(self, first, last):
        a, b, low = first + self.size, last + self.size + 1, float("inf")
        while a < b:
            if a % 2 == 1:
                low = min(low, self.cells[a])
                a += 1
            if b % 2 == 1:
                b -= 1
                low = min(low, self.cells[b])
            a, b = a // 2, b // 2
        return low

    def cheapest(self, first, last):
        price = self.lowest(first, last)      #@ lowest

        def visit(i, lo, hi):
            if last < lo or hi < first or self.cells[i] > price:   #@ skip
                return 0
            if lo == hi:
                return 1                      #@ hit
            middle = (lo + hi) // 2
            return visit(2 * i, lo, middle) + visit(2 * i + 1, middle + 1, hi)   #@ open

        return [price, visit(1, 0, self.size - 1)]   #@ answer
`,
        js: `
class PetrolPrices {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(Infinity);
    prices.forEach((x, i) => { this.cells[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.join(i);   //@ build
  }
  join(i) {
    this.cells[i] = Math.min(this.cells[2 * i], this.cells[2 * i + 1]);
  }
  set(i, price) {
    i += this.size;
    this.cells[i] = price;                    //@ set
    while (i > 1) {
      i >>= 1;
      this.join(i);                           //@ set
    }
  }
  lowest(first, last) {
    let a = first + this.size, b = last + this.size + 1, low = Infinity;
    while (a < b) {
      if (a % 2 === 1) low = Math.min(low, this.cells[a++]);
      if (b % 2 === 1) low = Math.min(low, this.cells[--b]);
      a >>= 1;
      b >>= 1;
    }
    return low;
  }
  cheapest(first, last) {
    const { cells } = this, price = this.lowest(first, last);   //@ lowest
    const visit = (i, lo, hi) => {
      if (last < lo || hi < first || cells[i] > price) return 0;   //@ skip
      if (lo === hi) return 1;                //@ hit
      const middle = (lo + hi) >> 1;
      return visit(2 * i, lo, middle) + visit(2 * i + 1, middle + 1, hi);   //@ open
    };
    return [price, visit(1, 0, this.size - 1)];   //@ answer
  }
}
`,
        java: `
import java.util.*;

class PetrolPrices {
  private final int size;
  private final int[] cells;

  PetrolPrices(int[] prices) {
    int width = 1;
    while (width < prices.length) width *= 2;
    size = width;
    cells = new int[2 * size];
    Arrays.fill(cells, Integer.MAX_VALUE);
    System.arraycopy(prices, 0, cells, size, prices.length);
    for (int i = size - 1; i > 0; i--) join(i);   //@ build
  }

  private void join(int i) {
    cells[i] = Math.min(cells[2 * i], cells[2 * i + 1]);
  }

  void set(int i, int price) {
    i += size;
    cells[i] = price;                         //@ set
    while (i > 1) {
      i /= 2;
      join(i);                                //@ set
    }
  }

  private int lowest(int first, int last) {
    int a = first + size, b = last + size + 1, low = Integer.MAX_VALUE;
    while (a < b) {
      if (a % 2 == 1) low = Math.min(low, cells[a++]);
      if (b % 2 == 1) low = Math.min(low, cells[--b]);
      a /= 2;
      b /= 2;
    }
    return low;
  }

  private int visit(int i, int lo, int hi, int first, int last, int price) {
    if (last < lo || hi < first || cells[i] > price) return 0;   //@ skip
    if (lo == hi) return 1;                   //@ hit
    int middle = (lo + hi) / 2;
    return visit(2 * i, lo, middle, first, last, price)      //@ open
        + visit(2 * i + 1, middle + 1, hi, first, last, price);
  }

  int[] cheapest(int first, int last) {
    int price = lowest(first, last);          //@ lowest
    return new int[] {price, visit(1, 0, size - 1, first, last, price)};   //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class PetrolPrices {
  int size = 1;
  vector<int> cells;

  void join(int i) { cells[i] = min(cells[2 * i], cells[2 * i + 1]); }

  int lowest(int first, int last) {
    int a = first + size, b = last + size + 1, low = INT_MAX;
    while (a < b) {
      if (a % 2 == 1) low = min(low, cells[a++]);
      if (b % 2 == 1) low = min(low, cells[--b]);
      a /= 2;
      b /= 2;
    }
    return low;
  }

  int visit(int i, int lo, int hi, int first, int last, int price) {
    if (last < lo || hi < first || cells[i] > price) return 0;   //@ skip
    if (lo == hi) return 1;                   //@ hit
    int middle = (lo + hi) / 2;
    return visit(2 * i, lo, middle, first, last, price)      //@ open
        + visit(2 * i + 1, middle + 1, hi, first, last, price);
  }

 public:
  PetrolPrices(const vector<int>& prices) {
    while (size < (int)prices.size()) size *= 2;
    cells.assign(2 * size, INT_MAX);
    copy(prices.begin(), prices.end(), cells.begin() + size);
    for (int i = size - 1; i > 0; i--) join(i);   //@ build
  }

  void set(int i, int price) {
    i += size;
    cells[i] = price;                         //@ set
    while (i > 1) {
      i /= 2;
      join(i);                                //@ set
    }
  }

  vector<int> cheapest(int first, int last) {
    int price = lowest(first, last);          //@ lowest
    return {price, visit(1, 0, size - 1, first, last, price)};   //@ answer
  }
};
`,
      },
    },
    {
      id: 'price-and-count-in-each-part',
      name: 'Store the price and its count in each part',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'Joining two parts is one comparison and at most one addition. A change does it once per level, a question for at most two parts per level, and there are 17 levels.',
      idea: [
        'Let every part of the tree store two numbers: its lowest price and how many of its stations have it.',
        'To put two halves together compare their prices. If one is lower, take it with its count, the other half does not matter. If they are equal, the price stays and **the counts are added**.',
        'A question puts together the few parts that make up the range in the same way. A new price is put together again on its way up.',
      ],
      right: 'The stations with the lowest price of a part lie in its left or its right half, and none lies in both. So adding the counts of equal prices counts each station once. The parts that make up a range share no station either. For the price alone they might overlap, for a count they must not.',
      use: 'Whenever a best value and the number of times it is reached are wanted: smallest, largest, longest. The rule for equal values is always the same.',
      views: { parts: { type: 'intervals', label: 'lowest price × how often, in each part' } },
      *steps({ prices: given, calls }) {
        const n = given.length, out = []
        let size = 1
        while (size < n) size *= 2
        const { levelOf, wide, start, all, name } = shape(size), low = Array(2 * size).fill(Infinity), many = Array(2 * size).fill(0), spare = all.filter((i) => start(i) >= n)
        given.forEach((x, i) => { low[size + i] = x; many[size + i] = 1 })
        const join = (i) => { const l = 2 * i, r = l + 1; low[i] = Math.min(low[l], low[r]); many[i] = (low[l] === low[i] ? many[l] : 0) + (low[r] === low[i] ? many[r] : 0) }
        for (let i = size - 1; i > 0; i--) join(i)
        let bottom = levelOf(size)
        const draw = (at, say, vars, tone = {}, span) => {
          const taken = new Set(Object.values(tone).flat()), shown = all.filter((i) => levelOf(i) >= bottom), place = new Map(shown.map((i, k) => [i, k]))
          return { at, say, vars, parts: { bars: shown.map((i) => [start(i), start(i) + wide(i), start(i) >= n ? '' : wide(i) === 1 ? `${low[i]}` : `${low[i]} ×${many[i]}`]), row: shown.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: [...spare.filter((i) => !taken.has(i)), ...(tone.gone ?? [])] }).map(([t, l]) => [t, l.filter((i) => place.has(i)).map((i) => place.get(i))])), at: span ? { begins: span[0], ends: span[1] + 1 } : {} } }
        }
        const joined = (i) => { const l = 2 * i, r = l + 1; return low[r] === Infinity ? 'the right half is empty, take the left one' : low[l] === low[r] ? `both halves say ${low[l]}, so add the counts: ${many[l]} + ${many[r]} = ${many[i]}` : `${low[i]} is lower than ${Math.max(low[l], low[r])}. Take it with its count ${many[i]}, the ${low[l] < low[r] ? 'right' : 'left'} half does not matter` }
        yield draw('base', 'At the bottom stands one price per station, each seen once.', {})
        for (let level = levelOf(size) - 1; level >= 0; level--) {
          bottom = level
          const here = range(2 ** level, 2 ** (level + 1)).filter((i) => start(i) < n), equal = here.find((i) => low[2 * i] === low[2 * i + 1])
          yield draw('build', equal ? `Put two parts together. ${big(name(equal))}: ${joined(equal)}.` : `Put two parts together. ${big(name(here[0]))}: ${joined(here[0])}.`, {}, { good: here, now: [equal ?? here[0]] })
        }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = size + a
            const old = low[i]
            low[i] = b
            out.push(null)
            yield draw('set', `set ${a} ${b}: station ${a} goes from ${old} to ${b}.${size > 1 ? ' Every part above it has to be put together again.' : ''}`, {}, { now: [i] })
            while (i > 1) {
              i >>= 1
              join(i)
              yield draw('up', `${big(name(i))}: ${joined(i)}.`, {}, { now: [i], pair: [2 * i, 2 * i + 1] })
            }
            continue
          }
          const cover = []
          for (let x = a + size, y = b + size + 1; x < y; x >>= 1, y >>= 1) { if (x % 2) cover.push(x++); if (y % 2) cover.push(--y) }
          cover.sort((x, y) => start(x) - start(y))
          let count = 0
          yield draw('cover', `cheapest ${a} ${b}: ${cover.length === 1 ? 'one part makes up the whole range' : `these ${cover.length} parts make up the range`}. Every station lies in exactly one part, so none is counted twice.`, {}, { pair: cover }, [a, b])
          let now = Infinity
          for (const [k, i] of cover.entries()) {
            const x = low[i], c = many[i], lowest = Math.min(now, x), tone = { pair: cover.slice(k + 1), good: cover.slice(0, k).filter((j) => low[j] === lowest), gone: cover.slice(0, k).filter((j) => low[j] > lowest), now: [i] }
            if (x < now) {
              yield draw('lower', `${big(name(i))}: ${x}, ${times(c)}. ${now === Infinity ? 'Begin with that.' : `That is lower than ${now}, so the old count is gone. Go on with ${c}.`}`, { low: x, count: c }, tone, [a, b])
              now = x
              count = c
            } else if (x === now) {
              count += c
              yield draw('equal', `${big(name(i))}: ${x} again, ${times(c)}. The same price, so add: ${count - c} + ${c} = ${count}.`, { low: now, count }, tone, [a, b])
            } else yield draw('higher', `${big(name(i))}: ${x} is higher than ${now}. Its count does not matter.`, { low: now, count }, tone, [a, b])
          }
          out.push([now, count])
          yield draw('answer', `The lowest price is ${now}, and ${count === 1 ? 'one station has it' : `${count} stations have it`}. Nobody asked which.`, { low: now, count }, { good: cover.filter((i) => low[i] === now), gone: cover.filter((i) => low[i] > now) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class PetrolPrices:
    def __init__(self, prices):
        self.size = 1
        while self.size < len(prices):
            self.size *= 2
        spare = self.size - len(prices)
        self.low = [0] * self.size + list(prices) + [float("inf")] * spare   #@ base
        self.times = [0] * self.size + [1] * len(prices) + [0] * spare   #@ base
        for i in range(self.size - 1, 0, -1):
            self.join(i)                      #@ build

    def join(self, i):
        left, right = self.low[2 * i], self.low[2 * i + 1]
        self.low[i] = left if left < right else right
        self.times[i] = ((self.times[2 * i] if left <= right else 0)          #@ up
                         + (self.times[2 * i + 1] if right <= left else 0))   #@ up

    def set(self, i, price):
        i += self.size
        self.low[i] = price                   #@ set
        while i > 1:
            i //= 2
            self.join(i)

    def cheapest(self, first, last):
        def ask(i, lo, hi):
            nonlocal low, count
            if last < lo or hi < first:
                return
            if first <= lo and hi <= last:    #@ cover
                if self.low[i] < low:
                    low, count = self.low[i], self.times[i]   #@ lower
                elif self.low[i] == low:      #@ higher
                    count += self.times[i]    #@ equal
                return
            middle = (lo + hi) // 2
            ask(2 * i, lo, middle)
            ask(2 * i + 1, middle + 1, hi)

        low, count = float("inf"), 0
        ask(1, 0, self.size - 1)
        return [low, count]                   #@ answer
`,
        js: `
class PetrolPrices {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.low = Array(2 * this.size).fill(Infinity);
    this.times = Array(2 * this.size).fill(0);
    prices.forEach((x, i) => {
      this.low[this.size + i] = x;            //@ base
      this.times[this.size + i] = 1;          //@ base
    });
    for (let i = this.size - 1; i > 0; i--) this.join(i);   //@ build
  }
  join(i) {
    const { low, times } = this, left = low[2 * i], right = low[2 * i + 1];
    low[i] = Math.min(left, right);
    times[i] = (left <= right ? times[2 * i] : 0)       //@ up
      + (right <= left ? times[2 * i + 1] : 0);         //@ up
  }
  set(i, price) {
    i += this.size;
    this.low[i] = price;                      //@ set
    while (i > 1) {
      i >>= 1;
      this.join(i);
    }
  }
  cheapest(first, last) {
    let low = Infinity, count = 0;
    const ask = (i, lo, hi) => {
      if (last < lo || hi < first) return;
      if (first <= lo && hi <= last) {        //@ cover
        if (this.low[i] < low) {
          low = this.low[i];                  //@ lower
          count = this.times[i];              //@ lower
        } else if (this.low[i] === low) {     //@ higher
          count += this.times[i];             //@ equal
        }
        return;
      }
      const middle = (lo + hi) >> 1;
      ask(2 * i, lo, middle);
      ask(2 * i + 1, middle + 1, hi);
    };
    ask(1, 0, this.size - 1);
    return [low, count];                      //@ answer
  }
}
`,
        java: `
import java.util.*;

class PetrolPrices {
  private final int size;
  private final int[] low, times;

  PetrolPrices(int[] prices) {
    int width = 1;
    while (width < prices.length) width *= 2;
    size = width;
    low = new int[2 * size];
    times = new int[2 * size];
    Arrays.fill(low, Integer.MAX_VALUE);
    for (int i = 0; i < prices.length; i++) {
      low[size + i] = prices[i];              //@ base
      times[size + i] = 1;                    //@ base
    }
    for (int i = size - 1; i > 0; i--) join(i);   //@ build
  }

  private void join(int i) {
    int left = low[2 * i], right = low[2 * i + 1];
    low[i] = Math.min(left, right);
    times[i] = (left <= right ? times[2 * i] : 0)       //@ up
        + (right <= left ? times[2 * i + 1] : 0);       //@ up
  }

  void set(int i, int price) {
    i += size;
    low[i] = price;                           //@ set
    while (i > 1) {
      i /= 2;
      join(i);
    }
  }

  int[] cheapest(int first, int last) {
    int[] best = {Integer.MAX_VALUE, 0};
    ask(1, 0, size - 1, first, last, best);
    return best;                              //@ answer
  }

  private void ask(int i, int lo, int hi, int first, int last, int[] best) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) {          //@ cover
      if (low[i] < best[0]) {
        best[0] = low[i];                     //@ lower
        best[1] = times[i];                   //@ lower
      } else if (low[i] == best[0]) {         //@ higher
        best[1] += times[i];                  //@ equal
      }
      return;
    }
    int middle = (lo + hi) / 2;
    ask(2 * i, lo, middle, first, last, best);
    ask(2 * i + 1, middle + 1, hi, first, last, best);
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class PetrolPrices {
  int size = 1;
  vector<int> low, times;

  void join(int i) {
    int left = low[2 * i], right = low[2 * i + 1];
    low[i] = min(left, right);
    times[i] = (left <= right ? times[2 * i] : 0)       //@ up
        + (right <= left ? times[2 * i + 1] : 0);       //@ up
  }

  void ask(int i, int lo, int hi, int first, int last, vector<int>& best) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) {          //@ cover
      if (low[i] < best[0]) {
        best = {low[i], times[i]};            //@ lower
      } else if (low[i] == best[0]) {         //@ higher
        best[1] += times[i];                  //@ equal
      }
      return;
    }
    int middle = (lo + hi) / 2;
    ask(2 * i, lo, middle, first, last, best);
    ask(2 * i + 1, middle + 1, hi, first, last, best);
  }

 public:
  PetrolPrices(const vector<int>& prices) {
    while (size < (int)prices.size()) size *= 2;
    low.assign(2 * size, INT_MAX);
    times.assign(2 * size, 0);
    for (int i = 0; i < (int)prices.size(); i++) {
      low[size + i] = prices[i];              //@ base
      times[size + i] = 1;                    //@ base
    }
    for (int i = size - 1; i > 0; i--) join(i);   //@ build
  }

  void set(int i, int price) {
    i += size;
    low[i] = price;                           //@ set
    while (i > 1) {
      i /= 2;
      join(i);
    }
  }

  vector<int> cheapest(int first, int last) {
    vector<int> best = {INT_MAX, 0};
    ask(1, 0, size - 1, first, last, best);
    return best;                              //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the count of one half when both have the price',
      js: `
class PetrolPrices {
  constructor(prices) {
    this.size = 1;
    while (this.size < prices.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(null).map(() => [Infinity, 0]);
    prices.forEach((x, i) => { this.cells[this.size + i] = [x, 1]; });
    for (let i = this.size - 1; i > 0; i--) this.cells[i] = this.join(this.cells[2 * i], this.cells[2 * i + 1]);
  }
  join(a, b) { return a[0] <= b[0] ? a : b; }
  set(i, price) {
    i += this.size;
    this.cells[i] = [price, 1];
    while (i > 1) { i >>= 1; this.cells[i] = this.join(this.cells[2 * i], this.cells[2 * i + 1]); }
  }
  cheapest(first, last) {
    const ask = (i, lo, hi) => {
      if (last < lo || hi < first) return [Infinity, 0];
      if (first <= lo && hi <= last) return this.cells[i];
      const middle = (lo + hi) >> 1;
      return this.join(ask(2 * i, lo, middle), ask(2 * i + 1, middle + 1, hi));
    };
    return ask(1, 0, this.size - 1);
  }
}
`,
    },
    {
      name: 'Covers the range with two windows that overlap',
      js: `
class PetrolPrices {
  constructor(prices) { this.prices = [...prices]; }
  set(i, price) { this.prices[i] = price; }
  cheapest(first, last) {
    const wide = 2 ** Math.floor(Math.log2(last - first + 1));
    const ask = (a) => { const part = this.prices.slice(a, a + wide), low = Math.min(...part); return [low, part.filter((x) => x === low).length]; };
    if (wide === last - first + 1) return ask(first);
    const [a, m] = ask(first), [b, n] = ask(last - wide + 1);
    return a < b ? [a, m] : b < a ? [b, n] : [a, m + n];
  }
}
`,
    },
    {
      name: 'Does not begin again when a lower price comes',
      js: `
class PetrolPrices {
  constructor(prices) { this.prices = [...prices]; }
  set(i, price) { this.prices[i] = price; }
  cheapest(first, last) {
    let low = this.prices[first], count = 1;
    for (let i = first + 1; i <= last; i++) if (this.prices[i] <= low) { low = this.prices[i]; count++; }
    return [low, count];
  }
}
`,
    },
    {
      name: 'Counts the price in the whole list',
      js: `
class PetrolPrices {
  constructor(prices) { this.prices = [...prices]; }
  set(i, price) { this.prices[i] = price; }
  cheapest(first, last) {
    const low = Math.min(...this.prices.slice(first, last + 1));
    return [low, this.prices.filter((x) => x === low).length];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the case of equal prices', text: 'For the price alone it does not matter which half wins a tie. With a count it does: both halves have stations with this price, and all of them count.', wrong: 'Keeps the count of one half when both have the price', shows: { prices: [3, 3], calls: [['cheapest', 0, 1]] } },
    { title: 'Using parts that overlap', text: 'The lowest price of a fixed list can be read from two long windows that share some stations. The price is right, but a station in both windows is counted twice.', wrong: 'Covers the range with two windows that overlap', shows: { prices: [5, 2, 5], calls: [['cheapest', 0, 2]] } },
    { title: 'Carrying the old count along', text: 'When a lower price turns up, all stations counted so far are too dear. Take the count of the new price, not the sum.', wrong: 'Does not begin again when a lower price comes', shows: { prices: [4, 3], calls: [['cheapest', 0, 1]] } },
    { title: 'Keeping one count for each price', text: 'A map from price to number of stations is quickly kept up to date, but it counts the whole motorway. Asked for is only a part of it.', wrong: 'Counts the price in the whole list', shows: { prices: [3, 9, 3], calls: [['cheapest', 0, 1]] } },
    { title: 'Correcting the count without a comparison', text: 'If a station with the lowest price gets dearer, the count falls by one, but at 0 a new lowest price is needed. The part cannot know it by itself, so ask both halves again.' },
  ],
  questions: [
    { q: 'Why must the parts not overlap here?', a: 'A smallest value does not change if a station is looked at twice, a count does. That is why the quick table for a fixed list, which uses two overlapping windows, cannot count. The parts of a segment tree lie side by side.' },
    { q: 'How do I get the second lowest price as well?', a: 'Store the two lowest different prices of each part, each with its count. When two parts are put together there are up to four prices. Sort them, add the counts of equal ones and keep the lowest two.' },
    { q: 'What is this useful for?', a: 'For counting places with nothing in them. If each place stores by how many things it is covered, and never less than 0, then the lowest value with its count tells how many places are empty. Areas of overlapping rectangles are worked out like this.' },
    { q: 'Can the tree also name the stations?', a: 'It can lead you to them: go down into every part whose lowest price is the wanted one. That costs one way for each station, so it is only worth it if you need them all.' },
    { q: 'Does the order matter in which the parts are put together?', a: 'No. Lowest price and count come out the same from left to right, from right to left or in any other grouping. So a question may collect the parts in the order in which it meets them.' },
  ],
  related: ['smallest-value-in-a-range-with-changes', 'smallest-value-in-a-fixed-range', 'parts-of-a-segment-tree-for-a-range', 'winner-after-one-change'],
}
