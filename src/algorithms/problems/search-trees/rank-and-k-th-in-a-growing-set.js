const lowest = (i) => i & -i
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const names = (a, b) => (a === b ? `${a}` : `${a} to ${b}`)
const list = (numbers) => numbers.join(', ').replace(/, (?=[^,]*$)/, ' and ')
const which = (k) => (k === 1 ? 'smallest' : k === 2 ? 'second smallest' : k === 3 ? 'third smallest' : `${k}th smallest`)
// A bag of numbers for random tests, from which any one can be drawn quickly
const bag = () => {
  const all = [], at = new Map()
  return {
    size: () => all.length,
    has: (x) => at.has(x),
    put: (x) => { at.set(x, all.length); all.push(x) },
    take: (i) => { const x = all[i], last = all.pop(); at.delete(x); if (last !== x) { all[i] = last; at.set(last, i) } return x },
  }
}

export default {
  rank: 281,
  title: 'Rank and k-th value in a growing set',
  known: ['order statistics tree', 'Fenwick tree'],
  also: ['order statistic tree', 'k-th smallest with insert and delete', 'count smaller elements in a changing set'],
  level: 'medium',
  sections: ['range-queries', 'design'],
  tags: ['fenwick tree', 'segment tree', 'design', 'binary search', 'tree'],
  topics: ['fenwick-trees', 'segment-trees', 'bst'],
  about: 'Numbers come and go. At any time you want the k-th smallest of them, or how many of them are smaller than a given one.',

  task: [
    'A swimming pool has lockers with the numbers from 1 to `limit`. Guests take one and give it back later. The desk wants to know at any time which lockers are in use. Build the class `LockersInUse`. At first none is.',
    '`add(number)` marks a locker as taken, `remove(number)` as free again. `kth(k)` returns the k-th smallest number in use, so `kth(1)` is the smallest of all. `smaller(number)` returns how many lockers in use have a smaller number, whether this locker itself is taken or not. Nobody adds a number twice or removes a missing one, and `k` is never larger than the count in use.',
  ],
  call: {
    kind: 'class',
    name: 'LockersInUse',
    takes: {
      limit: { type: 'int', label: 'Largest locker number, limit', min: 1, max: 100000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 100000, least: 1, upTo: 100000, most: 12 },
    },
    does: { add: { takes: { number: 'int' } }, remove: { takes: { number: 'int' } }, kth: { takes: { k: 'int' }, gives: 'int' }, smaller: { takes: { number: 'int' }, gives: 'int' } },
    valid({ limit, calls }) {
      const used = new Set()
      for (const [verb, x] of calls) {
        if (verb === 'kth') { if (x > used.size) return `kth ${x}: only ${used.size} ${used.size === 1 ? 'number is' : 'numbers are'} in use at that time.`; continue }
        if (x > limit) return `${verb} ${x}: the numbers go only up to ${limit}.`
        if (verb === 'add') { if (used.has(x)) return `add ${x}: this number is in use already.`; used.add(x) }
        if (verb === 'remove' && !used.delete(x)) return `remove ${x}: this number is not in use.`
      }
      return undefined
    },
  },
  examples: [
    { in: { limit: 8, calls: [['add', 5], ['add', 2], ['add', 7], ['kth', 2], ['add', 4], ['kth', 2], ['smaller', 6], ['remove', 2], ['kth', 2]] }, out: [null, null, null, 5, null, 4, 3, null, 5], why: 'With 2, 5 and 7 the second smallest is 5. After the 4 has come it is 4, and three numbers are smaller than 6. Without the 2 it is 5 again.' },
    { in: { limit: 6, calls: [['add', 3], ['smaller', 3], ['add', 1], ['smaller', 3], ['smaller', 1]] }, out: [null, 0, null, 1, 0], why: 'The 3 is not smaller than itself. As soon as the 1 is there, one number is.' },
    { in: { limit: 1, calls: [['smaller', 1], ['add', 1], ['kth', 1]] }, out: [0, null, 1], why: 'With a single locker only the 1 can be in use.' },
  ],
  limits: [
    { is: 'Up to 100,000 calls', so: 'A sorted list has to make room for each new number. With 50,000 numbers in it, that can move all of them each time.' },
    { is: 'Numbers from 1 to `limit`, at most 100,000', so: 'One counter for each possible number fits into memory without trouble. That is what makes the last two ways possible.', met: ({ limit }) => limit >= 50000 },
    { is: 'All kinds of calls come mixed', so: 'It does not help if questions are fast but changes are slow, or the other way round.' },
  ],
  hints: [
    'A sorted list answers both questions at once: `kth` is a look at one place, `smaller` a search by halving. What is slow about it?',
    'You need not know the order of all numbers to find the k-th. Suppose you know that 30 numbers between 1 and 50 are in use, and you look for the 40th. Where is it, and the how-manieth is it there?',
    'Keep a count for the whole range, for each half, for each quarter and so on. How many of these counts change when one number comes? And how does a search go from the whole range down to a single number?',
  ],
  asks: {
    views: { used: { type: 'row', label: 'lockers, those in use are marked', index: false } },
    *steps({ limit }) {
      const all = range(1, limit + 1)
      const draw = (say, used, tone = {}, vars = {}) => ({ say, vars, used: { cells: all, tone: { kept: used.map((x) => x - 1), ...Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((x) => x - 1)])) } } })
      yield draw('Eight lockers. The numbers 5, 2 and 7 are taken, in this order.', [5, 2, 7])
      yield draw('kth(2) asks for the second smallest number in use. That is 5. The order in which they were taken does not count.', [5, 2, 7], { good: [5] }, { answer: 5 })
      yield draw('Now somebody takes the 4. The same question gets another answer: the second smallest is 4.', [5, 2, 7, 4], { good: [4] }, { answer: 4 })
      yield draw('smaller(6) asks how many numbers in use are below 6. The 6 itself is free, that does not matter. The answer is 3.', [5, 2, 7, 4], { good: [2, 4, 5], pair: [6] }, { answer: 3 })
      yield draw('The 2 is given back. Everything behind it moves up by one: 4 is the smallest now, 5 the second smallest.', [5, 7, 4], { bad: [2], good: [5] }, { answer: 5 })
    },
  },
  cases: [
    { name: 'All in use, all asked for', in: { limit: 4, calls: [['add', 3], ['add', 1], ['add', 4], ['add', 2], ['kth', 1], ['kth', 2], ['kth', 3], ['kth', 4]] } },
    { name: 'Smallest and largest number', in: { limit: 8, calls: [['add', 8], ['add', 1], ['kth', 1], ['kth', 2], ['smaller', 1], ['smaller', 8]] } },
    { name: 'Taken, given back, taken again', in: { limit: 5, calls: [['add', 3], ['remove', 3], ['smaller', 5], ['add', 3], ['kth', 1], ['smaller', 5]] } },
    { name: 'Asked about a number in use', in: { limit: 7, calls: [['add', 2], ['add', 4], ['add', 6], ['smaller', 4], ['smaller', 6], ['smaller', 2]] } },
    { name: 'Nobody there', in: { limit: 8, calls: [['smaller', 8], ['add', 6], ['remove', 6], ['smaller', 8]] } },
    { name: 'The limit is no power of two', in: { limit: 6, calls: [['add', 6], ['add', 5], ['kth', 2], ['kth', 1], ['remove', 5], ['kth', 1]] } },
    { name: 'Neighbours in the upper half', in: { limit: 7, calls: [['add', 7], ['add', 6], ['add', 5], ['kth', 3], ['kth', 2], ['smaller', 7]] } },
    { name: 'A large limit, few numbers', in: { limit: 100000, calls: [['add', 99999], ['add', 65536], ['add', 65537], ['kth', 2], ['kth', 3], ['smaller', 100000], ['smaller', 65536]] } },
    { name: 'One question and no number', in: { limit: 5, calls: [['smaller', 5]] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(4, 12)) {
    const limit = n > 12 ? n : r.int(3, 8), used = bag(), calls = []
    while (calls.length < n) {
      const what = r.int(0, 9)
      if (what < 4 || !used.size()) {
        const x = r.int(1, limit)
        if (used.has(x)) calls.push(['smaller', x])
        else { used.put(x); calls.push(['add', x]) }
      } else if (what < 6) calls.push(['remove', used.take(r.int(0, used.size() - 1))])
      else calls.push(what < 8 ? ['kth', r.int(1, used.size())] : ['smaller', r.int(1, limit)])
    }
    return { limit, calls }
  },
  // Half of the numbers come in falling order, so that each one goes to the front. Then the front one leaves and comes back again and again.
  worst(n) {
    const half = (n >> 1) + 1, front = 100001 - half
    return { limit: 100000, calls: Array.from({ length: n }, (_, i) => (i < half ? ['add', 100000 - i] : [['remove', front], ['kth', half - 1], ['add', front], ['smaller', 100000]][(i - half) % 4])) }
  },

  approaches: [
    {
      id: 'sorted-list',
      name: 'A sorted list that makes room',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. The place is found by halving, in about log₂ n looks. But then all larger numbers move by one, and that can be up to n of them for each new number.',
      idea: [
        'Keep the numbers in use in a list, always sorted. Then `kth(k)` is a look at place `k - 1`, because places are counted from 0.',
        'For `smaller(number)` find the first place whose number is not smaller. All places before it hold smaller ones, so this place is the answer. In a sorted list it is found by halving.',
        'For `add` find the same place, move everything from there on by one, and put the number in. For `remove` take it out and close the gap.',
      ],
      right: 'The list stays sorted: a new number goes behind all smaller ones and in front of all larger ones, and taking one out changes the order of nobody else. In a sorted list without repeats the k-th place holds the k-th smallest, and before each number stand exactly the smaller ones.',
      use: 'For some thousand numbers, or when they change seldom. Moving neighbours in memory is very fast, so this holds out longer than one might expect.',
      views: { used: { type: 'row', label: 'numbers in use, sorted' } },
      *steps({ calls }) {
        const used = [], out = []
        const place = (x) => { const i = used.findIndex((y) => y >= x); return i < 0 ? used.length : i }
        const draw = (at, say, vars = {}, tone = {}, spot) => ({ at, say, vars, used: { cells: [...used], tone, at: spot === undefined ? {} : { place: spot } } })
        yield draw('begin', 'The k-th smallest number is wanted again and again. In a sorted list it can be read off, so keep one. It is empty at first.')
        for (const [verb, x] of calls) {
          if (verb === 'kth') {
            out.push(used[x - 1])
            yield draw('kth', `kth ${x}: the list is sorted, so the ${which(x)} stands at place ${x - 1}. It is ${used[x - 1]}.`, { answer: used[x - 1] }, { good: [x - 1] }, x - 1)
            continue
          }
          const i = place(x)
          if (verb === 'smaller') {
            out.push(i)
            yield draw(['find', 'smaller'], i === used.length ? `smaller ${x}: all ${i} numbers in the list are smaller. The answer is ${i}.` : `smaller ${x}: the first number that is not smaller is ${used[i]}, at place ${i}. So ${i} ${i === 1 ? 'number stands' : 'numbers stand'} before it, that is the answer.`, { answer: i }, { good: range(0, i), ...(i < used.length ? { now: [i] } : {}) }, i < used.length ? i : undefined)
            continue
          }
          out.push(null)
          const moved = used.slice(verb === 'add' ? i : i + 1)
          if (verb === 'add') used.splice(i, 0, x); else used.splice(i, 1)
          const from = verb === 'add' ? i + 1 : i
          yield draw(['find', verb], verb === 'add'
            ? `add ${x}: ${i ? `it belongs behind ${used[i - 1]}` : used.length > 1 ? 'it is the smallest, so it goes to the front' : 'the list is empty, so it goes to place 0'}. ${moved.length ? `${list(moved)} ${moved.length === 1 ? 'moves' : 'move'} one place on.` : used.length > 1 ? 'Nothing has to move.' : ''}`.trim()
            : `remove ${x}: it stood at place ${i}. ${moved.length ? `${list(moved)} ${moved.length === 1 ? 'moves' : 'move'} one place back to close the gap.` : 'Nothing stands behind it, so nothing moves.'}`, {}, { now: range(from, from + moved.length), ...(verb === 'add' ? { good: [i] } : {}) }, verb === 'add' ? i : undefined)
        }
        return out
      },
      code: {
        python: `
from bisect import bisect_left

class LockersInUse:
    def __init__(self, limit):
        self.used = []                                  #@ begin

    def add(self, number):
        self.used.insert(self.place(number), number)    #@ add

    def remove(self, number):
        self.used.pop(self.place(number))               #@ remove

    def kth(self, k):
        return self.used[k - 1]                         #@ kth

    def smaller(self, number):
        return self.place(number)                       #@ smaller

    def place(self, number):
        return bisect_left(self.used, number)           #@ find
`,
        js: `
class LockersInUse {
  constructor(limit) {
    this.used = [];                                //@ begin
  }
  add(number) {
    this.used.splice(this.place(number), 0, number);   //@ add
  }
  remove(number) {
    this.used.splice(this.place(number), 1);       //@ remove
  }
  kth(k) {
    return this.used[k - 1];                       //@ kth
  }
  smaller(number) {
    return this.place(number);                     //@ smaller
  }
  place(number) {
    let low = 0, high = this.used.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.used[middle] < number) low = middle + 1;   //@ find
      else high = middle;                          //@ find
    }
    return low;
  }
}
`,
        java: `
import java.util.*;

class LockersInUse {
  private final List<Integer> used = new ArrayList<>();   //@ begin

  LockersInUse(int limit) {}

  void add(int number) {
    used.add(place(number), number);               //@ add
  }

  void remove(int number) {
    used.remove(place(number));                    //@ remove
  }

  int kth(int k) {
    return used.get(k - 1);                        //@ kth
  }

  int smaller(int number) {
    return place(number);                          //@ smaller
  }

  private int place(int number) {
    int low = 0, high = used.size();
    while (low < high) {
      int middle = (low + high) / 2;
      if (used.get(middle) < number) low = middle + 1;   //@ find
      else high = middle;                          //@ find
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LockersInUse {
  vector<int> used;                                //@ begin

  int place(int number) {
    return lower_bound(used.begin(), used.end(), number) - used.begin();   //@ find
  }

 public:
  LockersInUse(int limit) {}

  void add(int number) {
    used.insert(used.begin() + place(number), number);   //@ add
  }

  void remove(int number) {
    used.erase(used.begin() + place(number));      //@ remove
  }

  int kth(int k) {
    return used[k - 1];                            //@ kth
  }

  int smaller(int number) {
    return place(number);                          //@ smaller
  }
};
`,
      },
    },
    {
      id: 'count-every-half',
      name: 'A tree that counts every half',
      time: 'O(n log m)', space: 'O(m)',
      growth: false,
      cost: 'For n calls and numbers up to m, the limit. Each call goes through the levels of the tree once, and with 100,000 numbers there are 17 halvings. The tree has fewer than 4 · m counters.',
      idea: [
        'Do not store the numbers in order, count them. One counter says how many of all numbers are in use, two more say it for the lower and the upper half, four for the quarters, and so on down to single numbers. This is a search tree with a fixed shape: smaller ranges hang on the left, larger ones on the right.',
        'When a number comes or goes, only the parts that contain it change, one on each level.',
        'For `kth(k)` go down from the whole range. If the left half holds at least `k`, the wanted number is in there. If not, skip the left half, take its count off `k`, and go right.',
        'For `smaller(number)` go up from the number. Whenever you come from a right half, add the count of the left half beside it.',
      ],
      right: 'All numbers of the left half are smaller than all of the right half. If the left half holds `c` numbers, they are the 1st to the c-th smallest of the part. So the k-th is among them if `k` is at most `c`, and otherwise it is number `k - c` of the right half. For `smaller`: the left halves you pass on the way up hold exactly the numbers below the given one, each of them once.',
      use: 'When the range of the numbers is known. The same tree can also keep sums or the largest value of each part.',
      views: { parts: { type: 'intervals', label: 'numbers, and above how many are in use' } },
      *steps({ limit, calls }) {
        let size = 1
        while (size < limit) size *= 2
        const count = Array(2 * size).fill(0), out = [], level = (p) => Math.floor(Math.log2(p)), top = level(size)
        const span = (p) => { const wide = size >> level(p), from = (p - (1 << level(p))) * wide; return [from + 1, from + wide] }
        const name = (p) => names(...span(p))
        const under = (p) => (p >= size ? [p] : [p, ...under(2 * p), ...under(2 * p + 1)])
        const draw = (at, say, vars = {}, tone = {}) => ({
          at, say, vars,
          parts: { bars: range(1, 2 * size).map((p) => { const [a, b] = span(p); return [a - 1, b, p >= size ? `${a}` : `${count[p]}`] }), row: range(1, 2 * size).map(level), tone: Object.fromEntries(Object.entries({ kept: range(size, 2 * size).filter((p) => count[p]), ...tone }).map(([t, ps]) => [t, ps.map((p) => p - 1)])) },
        })
        yield draw('begin', `The ${which(2)} number can be found by counting alone. Keep a count for the whole range ${names(1, size)}${top ? `, for each half${top > 1 ? ', each half of a half' : ''} and so on` : ''}. All are 0.`)
        for (const [verb, x] of calls) {
          if (verb === 'add' || verb === 'remove') {
            const by = verb === 'add' ? 1 : -1, seen = []
            for (let p = size + x - 1; p > 0; p >>= 1) { count[p] += by; seen.push(p) }
            out.push(null)
            yield draw('change', `${verb} ${x}: ${top ? `it lies in the parts ${list(seen.slice(1).map(name))}. Each of them holds one ${by > 0 ? 'more' : 'fewer'} now, no other part changes.` : `it is ${by > 0 ? 'in use' : 'free'} now.`}`, {}, by > 0 ? { now: seen, good: [seen[0]] } : { now: seen, bad: [seen[0]] })
          } else if (verb === 'kth') {
            let p = 1, k = x
            const gone = []
            yield draw('whole', `kth ${x}: wanted is the ${which(x)} number in use. Begin with the whole range, it holds ${count[1]}.`, { k }, { now: [1] })
            while (p < size) {
              const l = 2 * p, c = count[l]
              if (c < k) {
                gone.push(...under(l))
                const old = k
                k -= c
                p = l + 1
                yield draw('right', `The left half ${name(l)} holds ${c}, fewer than ${old}. So it is not in there: skip it${c ? `, and look for number ${old} − ${c} = ${k} in ${name(p)}` : ` and go to ${name(p)}`}.`, { k }, { gone, now: [p] })
              } else {
                gone.push(...under(l + 1))
                p = l
                yield draw('left', `The left half ${name(l)} holds ${c}, that is enough for ${k}. Go there. ${l + 1 >= size ? `${name(l + 1)} is larger, leave it out` : `All of ${name(l + 1)} are larger, leave them out`}.`, { k }, { gone, now: [p] })
              }
            }
            out.push(p - size + 1)
            yield draw('found', `Only a single number is left, ${p - size + 1}. That is the answer.`, { k, answer: p - size + 1 }, { gone, good: [p] })
          } else {
            let total = 0, p = size + x - 1
            const own = p, good = []
            yield draw('climb', `smaller ${x}: go up from the ${x}. Whenever the way comes from a right half, the left half beside it holds smaller numbers only.`, { total }, { pair: [own] })
            for (; p > 1; p >>= 1) if (p % 2) {
              total += count[p - 1]
              good.push(p - 1)
              yield draw('beside', `${name(p)} is a right half. Beside it lies ${name(p - 1)}, with ${count[p - 1]} in use. All of these are smaller than ${x}: total is ${total}.`, { total }, { pair: [own], good, now: [p] })
            }
            out.push(total)
            yield draw('total', `${good.length ? 'The top is reached' : `The ${x} lies in no right half, so nothing is below it`}. ${total === 1 ? '1 number' : `${total} numbers`} in use ${total === 1 ? 'is' : 'are'} smaller than ${x}.`, { total, answer: total }, { pair: [own], good })
          }
        }
        return out
      },
      code: {
        python: `
class LockersInUse:
    def __init__(self, limit):
        self.size = 1
        while self.size < limit:
            self.size *= 2
        self.count = [0] * (2 * self.size)         #@ begin

    def add(self, number):
        self.change(number, 1)

    def remove(self, number):
        self.change(number, -1)

    def change(self, number, by):
        part = self.size + number - 1
        while part > 0:
            self.count[part] += by                 #@ change
            part //= 2                             #@ change

    def kth(self, k):
        part = 1                                   #@ whole
        while part < self.size:
            part = 2 * part                        #@ left
            if self.count[part] < k:
                k -= self.count[part]              #@ right
                part += 1                          #@ right
        return part - self.size + 1                #@ found

    def smaller(self, number):
        total = 0
        part = self.size + number - 1              #@ climb
        while part > 1:
            if part % 2 == 1:
                total += self.count[part - 1]      #@ beside
            part //= 2
        return total                               #@ total
`,
        js: `
class LockersInUse {
  constructor(limit) {
    this.size = 1;
    while (this.size < limit) this.size *= 2;
    this.count = Array(2 * this.size).fill(0);     //@ begin
  }
  add(number) { this.change(number, 1); }
  remove(number) { this.change(number, -1); }

  change(number, by) {
    let part = this.size + number - 1;
    while (part > 0) {
      this.count[part] += by;                      //@ change
      part = part >> 1;                            //@ change
    }
  }
  kth(k) {
    let part = 1;                                  //@ whole
    while (part < this.size) {
      part = 2 * part;                             //@ left
      if (this.count[part] < k) {
        k -= this.count[part];                     //@ right
        part++;                                    //@ right
      }
    }
    return part - this.size + 1;                   //@ found
  }
  smaller(number) {
    let total = 0;
    let part = this.size + number - 1;             //@ climb
    while (part > 1) {
      if (part % 2 === 1) total += this.count[part - 1];   //@ beside
      part = part >> 1;
    }
    return total;                                  //@ total
  }
}
`,
        java: `
class LockersInUse {
  private final int[] count;
  private int size = 1;

  LockersInUse(int limit) {
    while (size < limit) size *= 2;
    count = new int[2 * size];                     //@ begin
  }

  void add(int number) { change(number, 1); }
  void remove(int number) { change(number, -1); }

  private void change(int number, int by) {
    int part = size + number - 1;
    while (part > 0) {
      count[part] += by;                           //@ change
      part = part / 2;                             //@ change
    }
  }

  int kth(int k) {
    int part = 1;                                  //@ whole
    while (part < size) {
      part = 2 * part;                             //@ left
      if (count[part] < k) {
        k -= count[part];                          //@ right
        part++;                                    //@ right
      }
    }
    return part - size + 1;                        //@ found
  }

  int smaller(int number) {
    int total = 0;
    int part = size + number - 1;                  //@ climb
    while (part > 1) {
      if (part % 2 == 1) total += count[part - 1];   //@ beside
      part = part / 2;
    }
    return total;                                  //@ total
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LockersInUse {
  vector<int> count;
  int size = 1;

  void change(int number, int by) {
    int part = size + number - 1;
    while (part > 0) {
      count[part] += by;                           //@ change
      part = part / 2;                             //@ change
    }
  }

 public:
  LockersInUse(int limit) {
    while (size < limit) size *= 2;
    count.assign(2 * size, 0);                     //@ begin
  }

  void add(int number) { change(number, 1); }
  void remove(int number) { change(number, -1); }

  int kth(int k) {
    int part = 1;                                  //@ whole
    while (part < size) {
      part = 2 * part;                             //@ left
      if (count[part] < k) {
        k -= count[part];                          //@ right
        part++;                                    //@ right
      }
    }
    return part - size + 1;                        //@ found
  }

  int smaller(int number) {
    int total = 0;
    int part = size + number - 1;                  //@ climb
    while (part > 1) {
      if (part % 2 == 1) total += count[part - 1]; //@ beside
      part = part / 2;
    }
    return total;                                  //@ total
  }
};
`,
      },
    },
    {
      id: 'fenwick-tree-of-counts',
      name: 'The same counts in a Fenwick tree',
      time: 'O(n log m)', space: 'O(m)',
      growth: false,
      cost: 'For n calls and numbers up to m, the limit. Each call visits at most one cell for each digit of a number in base two, 17 digits for 100,000. One array with m + 1 places is enough, between a quarter and half of the tree before.',
      idea: [
        'In the tree of halves only the left halves were asked for their count, by `kth` and by `smaller`. So the right halves need not be stored. What is left is a Fenwick tree.',
        'Cell `i` counts the numbers in use among the last few up to `i`. How many these are is the value of the lowest 1 of `i` in base two: 6 is 110, so cell 6 covers two numbers, 5 and 6.',
        'A new number is counted in its own cell, then add the lowest 1 again and again for the next ones. For `smaller` go the other way: begin at `number - 1` and take the lowest 1 away until 0 is reached.',
        'For `kth` stand at `place` 0 and try jumps from large to small, each a power of two: 8, 4, 2, 1. A jump beyond the limit is left out. Jump over a cell if it holds fewer than `k`, and take its count off `k`. The answer is the number after the last place.',
      ],
      right: 'At `place`, with the jump `jump` to try, the cell `place + jump` covers exactly the numbers between the two. If it holds fewer than `k` numbers, the k-th one lies behind it, so all of them can be skipped. If it holds `k` or more, the wanted number is inside, and a smaller jump has to do. After the jump by 1 all numbers up to `place` are skipped, and the next one is the k-th.',
      use: 'When the range of the numbers is known and only counts or sums are asked for. Less memory and less code than the full tree.',
      views: { parts: { type: 'intervals', label: 'numbers, and above the count of each cell' } },
      *steps({ limit, calls }) {
        const cells = Array(limit + 1).fill(0), used = new Set(), out = []
        let big = 1
        while (big * 2 <= limit) big *= 2
        const top = Math.log2(big), cover = (i) => names(i - lowest(i) + 1, i), bar = (i) => limit + i - 1
        const draw = (at, say, vars = {}, tone = {}, marks = {}) => ({
          at, say, vars,
          parts: { bars: [...range(1, limit + 1).map((x) => [x - 1, x, `${x}`]), ...range(1, limit + 1).map((i) => [i - lowest(i), i, `${cells[i]}`])], row: [...range(0, limit).map(() => top + 1), ...range(1, limit + 1).map((i) => top - Math.log2(lowest(i)))], tone: { kept: [...used].map((x) => x - 1), ...Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.map(bar)])) }, at: marks },
        })
        yield draw('begin', `For the ${which(2)} number only counts are needed. Cell i ends at the number i, and its lowest 1 in base two says how many numbers it covers.`)
        for (const [verb, x] of calls) {
          if (verb === 'add' || verb === 'remove') {
            const by = verb === 'add' ? 1 : -1, seen = []
            for (let i = x; i <= limit; i += lowest(i)) { cells[i] += by; seen.push(i) }
            if (by > 0) used.add(x); else used.delete(x)
            out.push(null)
            const way = seen.slice(1).reduce((s, i, n) => `${s} + ${lowest(seen[n])} = ${i}${n < seen.length - 2 ? `, ${i}` : ''}`, `${x}`)
            yield draw('change', `${verb} ${x}: begin at cell ${x} and add the lowest 1 each time${seen.length > 1 ? `, ${way}` : ', the next cell would be beyond the limit'}. ${seen.length === 1 ? 'It counts' : 'These cells count'} one ${by > 0 ? 'more' : 'fewer'}.`, {}, { now: seen })
          } else if (verb === 'smaller') {
            let total = 0
            const good = []
            if (x === 1) yield draw('sum', 'smaller 1: begin at number 0. There is no cell 0, so nothing is added.', { total })
            for (let i = x - 1; i > 0; i -= lowest(i)) {
              total += cells[i]
              const rest = i - lowest(i)
              yield draw(['sum', 'cell'], `${i === x - 1 ? `smaller ${x}: all numbers up to ${i} are wanted. ` : ''}Cell ${i} covers ${cover(i)} and holds ${cells[i]}: total is ${total}. ${i} − ${lowest(i)} = ${rest}, ${rest ? `so ${names(1, rest)} ${rest === 1 ? 'is' : 'are'} still missing` : 'nothing is missing'}.`, { i, total }, { good, now: [i] })
              good.push(i)
            }
            out.push(total)
            yield draw('total', `${total === 1 ? '1 number' : `${total} numbers`} in use ${total === 1 ? 'is' : 'are'} smaller than ${x}.`, { total, answer: total }, { good })
          } else {
            let place = 0, k = x
            const gone = []
            const where = () => (place ? { place } : {})
            yield draw('start', `kth ${x}: wanted is the ${which(x)} number in use. Skip smaller ones in jumps, as long as fewer than ${x} are skipped. place is 0: none is skipped yet.`, { place, k }, {}, where())
            for (let jump = big; jump > 0; jump >>= 1) {
              const next = place + jump
              if (next > limit) yield draw('look', `A jump of ${jump} would end at ${next}, beyond the limit. Try a smaller one.`, { place, jump, k }, { gone }, where())
              else if (cells[next] < k) {
                const c = cells[next], old = k
                k -= c
                place = next
                gone.push(next)
                yield draw(['look', 'jump'], `Jump ${jump}: cell ${next} covers ${cover(next)} and holds ${c}, fewer than ${old}. It is not among these, skip them.${c ? ` ${old} − ${c} = ${k} still to go.` : ''}`, { place, jump, k }, { gone }, where())
              } else yield draw('look', `Jump ${jump}: cell ${next} covers ${cover(next)} and holds ${cells[next]}. That is enough for ${k}, so the number is in there. Do not jump.`, { place, jump, k }, { gone, now: [next] }, where())
            }
            out.push(place + 1)
            yield draw('found', `${place ? `All up to ${place} are skipped` : 'Nothing could be skipped'}, and one more would be too many. So the answer is the next number, ${place + 1}.`, { place, k, answer: place + 1 }, { gone }, where())
          }
        }
        return out
      },
      code: {
        python: `
class LockersInUse:
    def __init__(self, limit):
        self.cells = [0] * (limit + 1)             #@ begin

    def add(self, number):
        self.change(number, 1)

    def remove(self, number):
        self.change(number, -1)

    def change(self, number, by):
        i = number
        while i < len(self.cells):
            self.cells[i] += by                    #@ change
            i += i & -i                            #@ change

    def smaller(self, number):
        total = 0
        i = number - 1
        while i > 0:                               #@ sum
            total += self.cells[i]                 #@ cell
            i -= i & -i                            #@ cell
        return total                               #@ total

    def kth(self, k):
        place = 0                                  #@ start
        jump = 1 << 17                             # above every limit
        while jump > 0:
            next = place + jump
            if next < len(self.cells) and self.cells[next] < k:   #@ look
                k -= self.cells[next]              #@ jump
                place = next                       #@ jump
            jump //= 2
        return place + 1                           #@ found
`,
        js: `
class LockersInUse {
  constructor(limit) {
    this.cells = Array(limit + 1).fill(0);         //@ begin
  }
  add(number) { this.change(number, 1); }
  remove(number) { this.change(number, -1); }

  change(number, by) {
    let i = number;
    while (i < this.cells.length) {
      this.cells[i] += by;                         //@ change
      i += i & -i;                                 //@ change
    }
  }
  smaller(number) {
    let total = 0, i = number - 1;
    while (i > 0) {                                //@ sum
      total += this.cells[i];                      //@ cell
      i -= i & -i;                                 //@ cell
    }
    return total;                                  //@ total
  }
  kth(k) {
    let place = 0;                                 //@ start
    // 2 to the power of 17 is above every limit
    for (let jump = 1 << 17; jump > 0; jump >>= 1) {
      const next = place + jump;
      if (next < this.cells.length && this.cells[next] < k) {   //@ look
        k -= this.cells[next];                     //@ jump
        place = next;                              //@ jump
      }
    }
    return place + 1;                              //@ found
  }
}
`,
        java: `
class LockersInUse {
  private final int[] cells;

  LockersInUse(int limit) {
    cells = new int[limit + 1];                    //@ begin
  }

  void add(int number) { change(number, 1); }
  void remove(int number) { change(number, -1); }

  private void change(int number, int by) {
    int i = number;
    while (i < cells.length) {
      cells[i] += by;                              //@ change
      i += i & -i;                                 //@ change
    }
  }

  int smaller(int number) {
    int total = 0, i = number - 1;
    while (i > 0) {                                //@ sum
      total += cells[i];                           //@ cell
      i -= i & -i;                                 //@ cell
    }
    return total;                                  //@ total
  }

  int kth(int k) {
    int place = 0;                                 //@ start
    // 2 to the power of 17 is above every limit
    for (int jump = 1 << 17; jump > 0; jump /= 2) {
      int next = place + jump;
      if (next < cells.length && cells[next] < k) {   //@ look
        k -= cells[next];                          //@ jump
        place = next;                              //@ jump
      }
    }
    return place + 1;                              //@ found
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LockersInUse {
  vector<int> cells;

  void change(int number, int by) {
    int i = number;
    while (i < (int)cells.size()) {
      cells[i] += by;                              //@ change
      i += i & -i;                                 //@ change
    }
  }

 public:
  LockersInUse(int limit) : cells(limit + 1) {}    //@ begin

  void add(int number) { change(number, 1); }
  void remove(int number) { change(number, -1); }

  int smaller(int number) {
    int total = 0, i = number - 1;
    while (i > 0) {                                //@ sum
      total += cells[i];                           //@ cell
      i -= i & -i;                                 //@ cell
    }
    return total;                                  //@ total
  }

  int kth(int k) {
    int place = 0;                                 //@ start
    // 2 to the power of 17 is above every limit
    for (int jump = 1 << 17; jump > 0; jump /= 2) {
      int next = place + jump;
      if (next < (int)cells.size() && cells[next] < k) {   //@ look
        k -= cells[next];                          //@ jump
        place = next;                              //@ jump
      }
    }
    return place + 1;                              //@ found
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts k from 0 and returns the next larger number',
      js: `
class LockersInUse {
  constructor() { this.used = []; }
  add(number) { this.used.push(number); this.used.sort((a, b) => a - b); }
  remove(number) { this.used.splice(this.used.indexOf(number), 1); }
  kth(k) { return this.used[k] ?? -1; }
  smaller(number) { return this.used.filter((x) => x < number).length; }
}
`,
    },
    {
      name: 'Counts the number itself among the smaller ones',
      js: `
class LockersInUse {
  constructor() { this.used = []; }
  add(number) { this.used.push(number); this.used.sort((a, b) => a - b); }
  remove(number) { this.used.splice(this.used.indexOf(number), 1); }
  kth(k) { return this.used[k - 1]; }
  smaller(number) { return this.used.filter((x) => x <= number).length; }
}
`,
    },
    {
      name: 'Goes into the right half but still looks for the old k there',
      js: `
class LockersInUse {
  constructor(limit) {
    this.size = 1;
    while (this.size < limit) this.size *= 2;
    this.count = Array(2 * this.size).fill(0);
  }
  add(number) { for (let p = this.size + number - 1; p > 0; p >>= 1) this.count[p]++; }
  remove(number) { for (let p = this.size + number - 1; p > 0; p >>= 1) this.count[p]--; }
  kth(k) {
    let part = 1;
    while (part < this.size) { part *= 2; if (this.count[part] < k) part++; }
    return part - this.size + 1;
  }
  smaller(number) {
    let total = 0;
    for (let p = this.size + number - 1; p > 1; p >>= 1) if (p % 2) total += this.count[p - 1];
    return total;
  }
}
`,
    },
    {
      name: 'Jumps over a cell that holds exactly k numbers',
      js: `
class LockersInUse {
  constructor(limit) { this.cells = Array(limit + 1).fill(0); }
  add(number) { for (let i = number; i < this.cells.length; i += i & -i) this.cells[i]++; }
  remove(number) { for (let i = number; i < this.cells.length; i += i & -i) this.cells[i]--; }
  kth(k) {
    let place = 0;
    for (let jump = 1 << 17; jump > 0; jump >>= 1) {
      const next = place + jump;
      if (next < this.cells.length && this.cells[next] <= k) { k -= this.cells[next]; place = next; }
    }
    return place + 1;
  }
  smaller(number) { let total = 0; for (let i = number - 1; i > 0; i -= i & -i) total += this.cells[i]; return total; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up two ways of counting', text: '`k` begins at 1, the places of a list begin at 0. So the k-th smallest stands at place `k - 1`.', wrong: 'Counts k from 0 and returns the next larger number', shows: { limit: 3, calls: [['add', 1], ['add', 3], ['kth', 1]] } },
    { title: 'Counting the number itself', text: 'Smaller means smaller, not equal. In the Fenwick tree the sum therefore ends at `number - 1`.', wrong: 'Counts the number itself among the smaller ones', shows: { limit: 3, calls: [['add', 2], ['smaller', 2]] } },
    { title: 'Forgetting what was skipped', text: 'Whoever skips a half with 3 numbers and looked for the 5th before, has to look for the 2nd in the rest. The count must come off k.', wrong: 'Goes into the right half but still looks for the old k there', shows: { limit: 4, calls: [['add', 1], ['add', 3], ['add', 4], ['kth', 2]] } },
    { title: 'Jumping too far', text: 'If a cell holds exactly k numbers, the k-th one is the last of them. So it must not be skipped, and the comparison is “fewer than”.', wrong: 'Jumps over a cell that holds exactly k numbers', shows: { limit: 2, calls: [['add', 1], ['add', 2], ['kth', 1]] } },
    { title: 'Making the array one place too short', text: 'The cells are counted from 1, so for the numbers up to `limit` an array with `limit + 1` places is needed. Cell 0 stays empty.' },
  ],
  questions: [
    { q: 'What if the numbers are large or no whole numbers?', a: 'If all calls are known beforehand, collect the values, sort them and use their places 1, 2, 3 and so on instead. If not, take a balanced search tree in which each node also knows how many nodes hang below it.' },
    { q: 'How does such a search tree answer kth?', a: 'In the same way: the left child knows its count `c`. If `k` is at most `c`, go left. If it is `c + 1`, the node itself is the answer. Otherwise go right with `k - c - 1`. After each change, and each time the tree is rebuilt to stay flat, the counts on the way are worked out anew.' },
    { q: 'Do the usual sets of a language know this?', a: 'No. The sorted sets of Java and C++ find a value and its neighbours quickly, but not the k-th one, because their nodes do not count. Python has no sorted set in its standard library at all.' },
    { q: 'May a number be there more than once?', a: 'Yes, without any change. Then a single number has a count too, and `add` raises it by one. `kth` returns the same number several times in a row.' },
    { q: 'How do I get the median at any time?', a: 'Ask for the k-th value with `k` as half of the count, rounded up. Two heaps can do that as well and are quicker to write, but they cannot remove any number you like, and they know no other rank.' },
  ],
  related: ['k-th-smallest-in-a-search-tree', 'cells-of-a-fenwick-tree-for-a-sum', 'range-sums-while-values-change', 'parts-of-a-segment-tree-for-a-range'],
}
