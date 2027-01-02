const TOP = 1000000000
const LAST = TOP - 1
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

// The set for the drawings: only the numbers at which “in the set” changes, in rising order
const withBorder = (list, x) => (list.includes(x) ? list.filter((b) => b !== x) : [...list, x].sort((a, b) => a - b))
const turned = (list, first, last) => withBorder(withBorder(list, first), last + 1)
const upTo = (list, y) => list.filter((b) => b <= y).length
const afterIn = (list, y) => (upTo(list, y) % 2 ? y : list[upTo(list, y)] ?? -1)
/** The stretches that are in the set, as bars. The one that is turned just now lies above them. */
const stretches = (list, { y, turn } = {}) => {
  const bars = range(0, list.length >> 1).map((i) => [list[2 * i], list[2 * i + 1]]), all = turn ? [...bars, turn] : bars
  return { bars: all, row: all.map((_, i) => (i < bars.length ? 1 : 0)), ...(y === undefined ? {} : { at: { y } }), tone: turn ? { now: [bars.length] } : {} }
}

// One thing wrong in the good way. The words are kept in maps here, so that a slip meets no end of a list.
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
const ones = (v) => { let n = 0; for (; v; v &= v - 1) n++; return n; };
class NumberSet {
  constructor() { this.some = Array.from({ length: 6 }, () => new Map()); this.odd = Array.from({ length: 6 }, () => new Map()); }
  turn(first, last) { this.border(first); this.border(last + 1); }
  border(x) {
    let here = true;
    for (let level = 0; level < 6; level++) {
      const bit = 1 << (x & 31), some = this.some[level], odd = this.odd[level];
      x >>= 5;
      odd.set(x, (odd.get(x) ?? 0) ^ bit);
      here = level ? (here ? (some.get(x) ?? 0) | bit : (some.get(x) ?? 0) & ~bit) : odd.get(x);
      some.set(x, here);
    }
  }
  after(number) {
    const y = number + 1;
    let word = y, count = 0;
    for (let level = 0; level < 6; level++) {
      const place = word & 31;
      word >>= 5;
      count += ones((this.odd[level].get(word) ?? 0) & (level ? (1 << place) - 1 : (2 << place) - 1));
    }
    if (count & 1) return y;
    return this.next(y);
  }
  next(y) {
    let word = y;
    for (let level = 0; level < 6; level++) {
      const place = word & 31;
      word >>= 5;
      let rest = (this.some[level].get(word) ?? 0) & (-2 << place);
      if (rest === 0) continue;
      for (;; level--) {
        word = (word << 5) | (31 - Math.clz32(rest & -rest));
        if (level === 0) return word;
        rest = this.some[level - 1].get(word) ?? 0;
      }
    }
    return -1;
  }
}
`)

export default {
  rank: 31023,
  title: 'Ordered set of numbers below a billion',
  known: ['Van Emde Boas tree'],
  also: ['bitset hierarchy', 'next set bit after toggling ranges', 'flip a range and find the next one', 'word-level tree'],
  level: 'very hard',
  sections: ['bits', 'search-trees'],
  parts: { design: 'ordered-sets', bits: 'bitmasks', 'search-trees': 'sorted-order' },
  tags: ['design', 'bit tricks', 'tree', 'difference array'],
  topics: ['balanced-trees'],
  about: 'Turn whole stretches of a set around, in and out, up to a billion numbers at once, and ask for the next number in it.',

  task: [
    'You keep a set of whole numbers from 0 to 999,999,999. At first it is empty. Build the class `NumberSet` with two methods.',
    '`turn(first, last)` changes every number from `first` to `last`, both included: what is in the set goes out, and what is not in it comes in. If `first` and `last` are equal, that puts a single number in or takes it out. There is no answer.',
    '`after(number)` returns the smallest number in the set that is larger than `number`, or `-1` if there is none. It makes no difference whether `number` itself is in the set.',
  ],
  call: {
    kind: 'class',
    name: 'NumberSet',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: LAST, least: 1, upTo: 200000, most: 9 } },
    does: { turn: { takes: { first: 'int', last: 'int' } }, after: { takes: { number: 'int' }, gives: 'int' } },
    valid: ({ calls }) => (calls.some(([verb, first, last]) => verb === 'turn' && first > last) ? '`first` is never larger than `last`.' : undefined),
  },
  examples: [
    { in: { calls: [['turn', 20, 49], ['after', 0], ['turn', 40, 129], ['after', 35], ['after', 39], ['turn', 20, 39], ['after', 0], ['turn', 50, 129], ['after', 7]] }, out: [null, 20, null, 36, 50, null, 50, null, -1], why: 'After the second `turn` the numbers 40 to 49 are out again, because they were in before. What is left is 20 to 39 and 50 to 129. So 36 follows 35, but 39 is followed by 50. The last two calls of `turn` take out both stretches.' },
    { in: { calls: [['turn', 6, 6], ['turn', 7, 9], ['after', 6], ['turn', 6, 9], ['after', 0], ['turn', 2500, 2500], ['after', 9]] }, out: [null, null, 7, null, -1, null, 2500], why: 'Two stretches that lie side by side go out together. Then a single number is put in, far away from there.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'Each `turn` makes up to two places at which the set begins or ends, so there can be 400,000 of them.' },
    { is: 'Numbers from 0 to 999,999,999', so: 'One `turn` may change a billion numbers. They cannot be touched one by one, not even once for each call.' },
  ],
  hints: [
    'Turn 20 to 49, then 40 to 129. At how many places of the number line does something change between two neighbours? What does a further `turn` do to these places?',
    'A number is in the set if an odd number of such borders lie at it or before it. So you need two things about borders that come and go: how many there are up to a place, and which one is next.',
    'Put 32 places into one word. Above it, a word with one bit for each of 32 words. One bit can say “there is a border down there”, another one “their number is odd”. How many such levels reach a billion?',
  ],
  asks: {
    views: { numbers: { type: 'intervals', label: 'numbers in the set' } },
    *steps() {
      const a = [20, 50], b = [20, 40, 50, 130], c = [50, 130]
      yield { say: '`turn(20, 49)`: none of these numbers is in the set, so all of them come in.', numbers: { bars: [[20, 50]], tone: { good: [0] } } }
      yield { say: '`after(0)` asks for the next number in the set. It is 20.', numbers: { ...stretches(a, { y: 1 }), tone: {} } }
      yield { say: '`turn(40, 129)`: 40 to 49 are in the set, so they go out. 50 to 129 come in.', numbers: { bars: [[20, 40], [40, 50], [50, 130]], row: [0, 1, 0], tone: { bad: [1], good: [2] } } }
      yield { say: '`after(35)` is 36, because the first stretch reaches up to 39.', numbers: { ...stretches(b, { y: 36 }), tone: { pair: [0] } } }
      yield { say: '`after(39)` is not 40. The next number that is still there is 50.', numbers: { ...stretches(b, { y: 40 }), tone: { pair: [1] } } }
      yield { say: '`turn(20, 39)` takes the first stretch out. Now `after(0)` is 50.', numbers: { ...stretches(c, { y: 1 }), tone: { pair: [0] } } }
      yield { say: 'The second stretch goes out as well. Nothing is left, so the answer is -1.', numbers: { bars: [[50, 130]], tone: { gone: [0] } } }
    },
  },
  hidden: [
    { name: 'One number goes in and out', in: { calls: [['turn', 8, 8], ['after', 7], ['after', 8], ['turn', 8, 8], ['after', 0]] }, breaks: 'Returning the number itself. `after(8)` has to look beyond 8, and there is nothing.', catches: ['Puts the border on the last number', 'Takes the next border without asking first'] },
    { name: 'Nothing there yet', in: { calls: [['after', 999999999]] }, breaks: 'Reading behind the end. The set is empty, and there is no number 1,000,000,000, so the answer is -1.' },
    { name: 'One after nothing', in: { calls: [['after', 0], ['turn', 1, 1], ['after', 0], ['after', 1]] }, breaks: 'Putting the second border on the last number. The stretch has only one number, so both borders would meet there and vanish.', catches: ['Puts the border on the last number', 'Takes the next border without asking first'] },
    { name: 'The two ends of the line', in: { calls: [['turn', 0, 0], ['turn', LAST, LAST], ['after', 0], ['after', LAST - 1], ['after', LAST]] }, breaks: 'A search that stops in its own word. From 1 to the next number in the set it is nearly a billion, over all levels.', catches: ['Looks only among the next 32 places', 'Takes the next border without asking first'] },
    { name: 'Side by side', in: { calls: [['turn', 300, 340], ['turn', 341, 400], ['after', 340], ['after', 399], ['after', 400]] }, breaks: 'A stretch that ends one number too early. 340 is followed by 341, and 400 is the last one in the set.', catches: ['Puts the border on the last number'] },
    { name: 'The last place of a word', in: { calls: [['turn', 10, 40], ['after', 30], ['after', 31], ['turn', 63, 63], ['after', 62], ['after', 50]] }, breaks: 'Shifting a word by 32, which does nothing in most languages. Place 31 is the last one of its word, and so is 63.', catches: ['Shifts by 32 at the last place'] },
    { name: 'A word that becomes empty', in: { calls: [['turn', 70, 80], ['turn', 200, 220], ['turn', 70, 80], ['after', 3], ['turn', 1500, 1600], ['turn', 200, 220], ['after', 100]] }, breaks: 'Not telling the words above that a word is empty now. The search goes down to 70, and nothing is there.', catches: ['Does not tell the words above'] },
    { name: 'Turned back in pieces', in: { calls: [['turn', 1000, 2000], ['turn', 1000, 1400], ['after', 0], ['turn', 1600, 2000], ['after', 1599], ['turn', 1401, 1599], ['after', 0]] }, breaks: 'Believing that `turn` only puts numbers in. Three pieces take the whole stretch out again.', catches: ['Takes stretches only in'] },
    { name: 'Inside a long stretch', in: { calls: [['turn', 5, 90000], ['after', 31], ['after', 1023], ['after', 32767], ['turn', 1024, 1024], ['after', 1023], ['after', 1024]] }, breaks: 'Going to the next border at once. Everything between 5 and 90,000 is in the set, so the very next number is the answer.', catches: ['Takes the next border without asking first'] },
    { name: 'The whole billion, again and again', size: 40, make: (r, n) => ({ calls: range(0, n).map((i) => (i % 2 ? ['after', r.int(0, LAST)] : ['turn', i % 4 ? r.int(0, 9) : 0, LAST - (i >> 1)])) }), breaks: 'Touching every number of a stretch. Each `turn` changes nearly a billion numbers, and no memory holds them.', catches: ['one-by-one'] },
    { name: 'Largest size, wide over many small', size: 200000, make: (r, n) => { const small = Math.floor(n / 3), wide = Math.floor(TOP / (small + 2)); return { calls: range(0, n).map((i) => (i < small ? ['turn', wide * (i + 1), wide * (i + 1) + r.int(1, wide - 2)] : i % 2 ? ['turn', r.int(0, 9), LAST - r.int(0, 9)] : ['after', r.int(0, LAST)])) } }, breaks: 'Going through all stretches inside the one that is turned. 66,666 small ones lie there, and all change 66,667 times.', catches: ['one-by-one'], near: ['sorted-borders'] },
    { name: 'Largest size, from the top down', size: 200000, make: 'worst', breaks: 'Keeping the borders in one sorted list. Every new one belongs to the very front, so up to 400,000 others move aside.', catches: ['one-by-one', 'sorted-borders'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Keeping the numbers themselves. A `turn` changes 300 million of them here, so not one call gets through.', catches: ['one-by-one', 'Takes the next border without asking first'], near: ['sorted-borders'] },
  ],
  random(r, n = r.int(3, 9)) {
    const small = n <= 9, end = small ? r.pick([12, 70, 70, 200, 1300]) : TOP, edges = [30, 31, 32, 33, 63, 64]
    const number = () => (small && end > 64 && r.chance(0.35) ? r.pick(edges) : r.int(0, end - 1))
    return { calls: r.list(n, () => { if (r.chance(0.45)) return ['after', number()]; const a = number(), b = small && r.chance(0.3) ? a : number(); return ['turn', Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ calls: range(0, n).map((i) => { const at = TOP - 4999 * (i + 1); return i === n - 1 ? ['after', 0] : ['turn', at, at + 4000] }) }),

  approaches: [
    {
      id: 'one-by-one',
      name: 'Put in and take out every number',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'For n calls and stretches of up to m numbers. One `turn` touches m numbers, and one `after` looks at everything in the set. With a billion numbers the very first call takes too long.',
      idea: [
        'Keep the numbers that are in the set in a hash set.',
        '`turn` goes from `first` to `last`. A number that is there is taken out, any other is put in.',
        '`after` looks at all numbers of the set and keeps the smallest one that is larger than `number`.',
      ],
      right: 'The hash set holds just the numbers that the task says are in the set, and after each `turn` this is still so, because every number of the stretch was handled by itself. Looking at all of them cannot miss the smallest.',
      use: 'For short stretches, and to check a quicker way with small inputs.',
      views: { numbers: { type: 'intervals', label: 'numbers in the set' } },
      *steps({ calls }) {
        let list = []
        const out = []
        yield { at: 'begin', say: 'The set is empty.', vars: {}, numbers: stretches(list) }
        for (const [verb, a, b] of calls) {
          if (verb === 'turn') {
            const was = list, size = b - a + 1, inside = range(a, Math.min(b + 1, a + 5000)).filter((x) => upTo(was, x) % 2).length
            list = turned(list, a, b)
            out.push(null)
            yield { at: [...(inside ? ['out'] : []), ...(inside < size ? ['in'] : [])], say: `\`turn(${a}, ${b})\` touches ${many(size, 'number')}: ${inside === size ? `${size === 1 ? 'it was' : 'all of them were'} in the set, so ${size === 1 ? 'it goes' : 'they go'} out` : `${inside ? `${inside} ${inside === 1 ? 'goes' : 'go'} out` : 'none was in the set'}, ${size - inside} come${size - inside === 1 ? 's' : ''} in`}.`, vars: {}, numbers: stretches(list, { turn: [a, b + 1] }) }
            continue
          }
          const found = afterIn(list, a + 1), inAll = range(0, list.length >> 1).reduce((n, i) => n + list[2 * i + 1] - list[2 * i], 0)
          out.push(found)
          yield { at: [...(inAll ? ['look'] : []), 'answer'], say: `\`after(${a})\`: ${inAll ? `look at ${inAll === 1 ? 'the only number' : `all ${inAll} numbers`} of the set. ${found < 0 ? `None is larger than ${a}, so -1.` : `The smallest one above ${a} is ${found}.`}` : 'the set is empty, so -1.'}`, vars: {}, numbers: stretches(list, { y: a + 1 }) }
        }
        return out
      },
      code: {
        python: `
class NumberSet:
    def __init__(self):
        self.inside = set()                      #@ begin

    def turn(self, first, last):
        for x in range(first, last + 1):
            if x in self.inside:
                self.inside.remove(x)            #@ out
            else:
                self.inside.add(x)               #@ in

    def after(self, number):
        best = -1
        for x in self.inside:
            if x > number and (best < 0 or x < best):   #@ look
                best = x
        return best                              #@ answer
`,
        js: `
class NumberSet {
  constructor() {
    this.inside = new Set();                     //@ begin
  }
  turn(first, last) {
    for (let x = first; x <= last; x++) {
      if (this.inside.has(x)) this.inside.delete(x);   //@ out
      else this.inside.add(x);                   //@ in
    }
  }
  after(number) {
    let best = -1;
    for (const x of this.inside) {
      if (x > number && (best < 0 || x < best)) best = x;   //@ look
    }
    return best;                                 //@ answer
  }
}
`,
        java: `
import java.util.*;

class NumberSet {
  private final Set<Integer> inside = new HashSet<>();   //@ begin

  void turn(int first, int last) {
    for (int x = first; x <= last; x++) {
      if (inside.contains(x)) inside.remove(x);   //@ out
      else inside.add(x);                        //@ in
    }
  }

  int after(int number) {
    int best = -1;
    for (int x : inside) {
      if (x > number && (best < 0 || x < best)) best = x;   //@ look
    }
    return best;                                 //@ answer
  }
}
`,
        cpp: `
#include <unordered_set>
using namespace std;

class NumberSet {
  unordered_set<int> inside;                     //@ begin

 public:
  void turn(int first, int last) {
    for (int x = first; x <= last; x++) {
      if (inside.count(x)) inside.erase(x);      //@ out
      else inside.insert(x);                     //@ in
    }
  }

  int after(int number) {
    int best = -1;
    for (int x : inside) {
      if (x > number && (best < 0 || x < best)) best = x;   //@ look
    }
    return best;                                 //@ answer
  }
};
`,
      },
    },
    {
      id: 'sorted-borders',
      name: 'Keep only the borders, in a sorted list',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. Finding a place takes about 18 looks, but a new border pushes all larger ones aside. With up to 400,000 borders and two new ones in each call these are billions of moves.',
      idea: [
        'Mark each place where the set begins or ends: a border at x says that x and the number before it differ. A stretch from 20 to 49 has two borders, at 20 and at 50.',
        'Now look at what `turn(first, last)` does. Inside the stretch, two neighbours that were alike are both turned and still alike. Only at `first` and at `last + 1` does something change: a border appears there, or one that was there goes away.',
        'Keep the borders in a sorted list. A binary search finds how many lie at or before a number. If that count is odd, the number is in the set. If not, the next border is where the next stretch begins.',
      ],
      right: 'Walk along the line from the left. You start outside, because the set has no numbers below 0, and each border takes you in or out. So after an odd number of borders you are inside. Outside, nothing is in the set before the next border, and that border leads in.',
      use: 'For some ten thousand calls. A list with a binary search is short, and moving a block of memory is quick.',
      views: { numbers: { type: 'intervals', label: 'numbers in the set' }, borders: { type: 'row', label: 'borders' } },
      *steps({ calls }) {
        let list = []
        const out = []
        yield { at: 'begin', say: 'No number is in the set, so there is no border.', vars: {}, numbers: stretches(list), borders: { cells: list } }
        for (const [verb, a, b] of calls) {
          if (verb === 'turn') {
            const was = list, two = [a, b + 1], gone = two.filter((x) => was.includes(x)), fresh = two.filter((x) => !was.includes(x))
            list = turned(list, a, b)
            out.push(null)
            yield { at: ['find', ...(gone.length ? ['away'] : []), ...(fresh.length ? ['new'] : [])], say: `\`turn(${a}, ${b})\`: ${fresh.length === 2 ? `two new borders, at ${a} and at ${b + 1}` : gone.length === 2 ? `there are borders at ${a} and at ${b + 1} already. Both go away` : `the border at ${gone[0]} goes away, and a new one comes at ${fresh[0]}`}.`, vars: {}, numbers: stretches(list, { turn: [a, b + 1] }), borders: { cells: list, tone: { good: fresh.map((x) => list.indexOf(x)) } } }
            continue
          }
          const y = a + 1, i = upTo(list, y), found = afterIn(list, y)
          out.push(found)
          const before = { pair: range(0, i) }
          yield i % 2
            ? { at: ['find', 'count', 'inside'], say: `\`after(${a})\`: ${many(i, 'border')} up to ${y}. That is odd, so ${y} is in the set and is the answer.`, vars: {}, numbers: stretches(list, { y }), borders: { cells: list, tone: before } }
            : { at: [...(list.length ? ['find'] : []), 'count', 'next'], say: `\`after(${a})\`: ${i ? `${many(i, 'border')}` : 'no border'} up to ${y}, so ${y} is not in the set. ${found < 0 ? 'No border follows: -1.' : `The next border is ${found}.`}`, vars: {}, numbers: stretches(list, { y }), borders: { cells: list, tone: { ...before, ...(found < 0 ? {} : { good: [i] }) } } }
        }
        return out
      },
      code: {
        python: `
from bisect import bisect_left


class NumberSet:
    def __init__(self):
        self.borders = []                        #@ begin

    def turn(self, first, last):
        self.border(first)
        self.border(last + 1)

    def border(self, x):
        i = bisect_left(self.borders, x)         #@ find
        if i < len(self.borders) and self.borders[i] == x:
            self.borders.pop(i)                  #@ away
        else:
            self.borders.insert(i, x)            #@ new

    def after(self, number):
        y = number + 1
        i = bisect_left(self.borders, y + 1)     #@ count
        if i % 2 == 1:
            return y                             #@ inside
        return self.borders[i] if i < len(self.borders) else -1   #@ next
`,
        js: `
class NumberSet {
  constructor() {
    this.borders = [];                           //@ begin
  }
  turn(first, last) {
    this.border(first);
    this.border(last + 1);
  }
  border(x) {
    const i = this.before(x);
    if (this.borders[i] === x) this.borders.splice(i, 1);   //@ away
    else this.borders.splice(i, 0, x);           //@ new
  }
  before(x) {
    let low = 0, high = this.borders.length;
    while (low < high) {
      const mid = (low + high) >> 1;             //@ find
      if (this.borders[mid] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  after(number) {
    const y = number + 1, i = this.before(y + 1);   //@ count
    if (i % 2 === 1) return y;                   //@ inside
    return i < this.borders.length ? this.borders[i] : -1;   //@ next
  }
}
`,
        java: `
import java.util.*;

class NumberSet {
  private final List<Integer> borders = new ArrayList<>();   //@ begin

  void turn(int first, int last) {
    border(first);
    border(last + 1);
  }

  private void border(int x) {
    int i = before(x);
    if (i < borders.size() && borders.get(i) == x) borders.remove(i);   //@ away
    else borders.add(i, x);                      //@ new
  }

  private int before(int x) {
    int low = 0, high = borders.size();
    while (low < high) {
      int mid = (low + high) >>> 1;              //@ find
      if (borders.get(mid) < x) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  int after(int number) {
    int y = number + 1, i = before(y + 1);       //@ count
    if (i % 2 == 1) return y;                    //@ inside
    return i < borders.size() ? borders.get(i) : -1;   //@ next
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class NumberSet {
  vector<int> borders;                           //@ begin

  int before(int x) {
    return lower_bound(borders.begin(), borders.end(), x) - borders.begin();   //@ find
  }

  void border(int x) {
    int i = before(x);
    if (i < (int)borders.size() && borders[i] == x) borders.erase(borders.begin() + i);   //@ away
    else borders.insert(borders.begin() + i, x);   //@ new
  }

 public:
  void turn(int first, int last) {
    border(first);
    border(last + 1);
  }

  int after(int number) {
    int y = number + 1, i = before(y + 1);       //@ count
    if (i % 2 == 1) return y;                    //@ inside
    return i < (int)borders.size() ? borders[i] : -1;   //@ next
  }
};
`,
      },
    },
    {
      id: 'tower-of-words',
      name: 'Borders in a tower of 32-bit words',
      time: 'O(n · log m)', space: 'O(n)',
      cost: 'For n calls and numbers below m. Six levels are enough, because 32 multiplied by itself six times is more than a billion. So a call touches about ten to thirty words. The levels above the lowest have a fixed size, about 9 MB.',
      idea: [
        'A word has 32 bits, one for each place. The lowest words hold the borders of 32 places each, and only those with a border are stored.',
        'Above them, one bit stands for a whole word below. In fact there are two: `some` says that at least one border lies there, `odd` says that their number is odd. Five such levels lead up to a single word at the top.',
        'Is y in the set? In its own word count the borders up to y. On each level above, count the bits of `odd` to the left of the way. You only need to know whether the sum is odd.',
        'Which border is next? Look right of y in its own word, then climb until `some` has a bit to the right, and from there always go down to the first one.',
      ],
      right: 'All borders up to y lie in the own word or in whole words left of the way, and each of those counts on exactly one level. Two words with an odd number of borders make an even one together, so single bits are enough. The climb stops at the smallest block that holds a later border, and its first one is the next of all.',
      use: 'When numbers are bounded and there are many steps. Without `odd`, the same tower gives the next larger number of any set in a few steps.',
      views: { numbers: { type: 'intervals', label: 'numbers in the set' }, words: { type: 'grid', look: 'table', label: 'words of 32 places, with two bits for each' } },
      *steps({ calls }) {
        let list = []
        const out = [], spots = calls.flatMap(([verb, a, b]) => (verb === 'turn' ? [a, b + 1] : [a + 1])), high = Math.max(...spots) >> 5
        const rows = high < 6 ? range(0, high + 1) : [...new Set(spots.map((x) => x >> 5))].sort((a, b) => a - b)
        let wide = 1, now = []
        for (const [verb, a, b] of calls) if (verb === 'turn') { now = turned(now, a, b); for (const w of rows) wide = Math.max(wide, now.filter((x) => x >> 5 === w).length) }
        const inWord = (w) => list.filter((x) => x >> 5 === w), SOME = wide, ODD = wide + 1
        const draw = (at, say, { turn, y, tone = {} } = {}) => ({
          at, say, vars: {}, numbers: stretches(list, { turn, y }),
          words: { rows: rows.map((w) => { const own = inWord(w); return [...range(0, wide).map((i) => own[i] ?? ''), own.length ? 1 : 0, own.length % 2] }), top: [...range(0, wide).map((i) => (i ? '' : 'borders')), 'some', 'odd'], left: rows.map((w) => `${32 * w}`), tone },
        })
        const cell = (x) => [rows.indexOf(x >> 5), inWord(x >> 5).indexOf(x)]
        yield draw('begin', 'Each row is a word with 32 places, named by its first one. All words are empty.')
        for (const [verb, a, b] of calls) {
          if (verb === 'turn') {
            const two = [a, b + 1], gone = two.filter((x) => list.includes(x)), fresh = two.filter((x) => !list.includes(x))
            list = turned(list, a, b)
            out.push(null)
            const words = [...new Set(two.map((x) => x >> 5))], tone = { good: fresh.map(cell), now: words.flatMap((w) => [[rows.indexOf(w), SOME], [rows.indexOf(w), ODD]]) }
            const empty = words.filter((w) => !inWord(w).length)
            yield draw(['low', 'odd', 'some'], `\`turn(${a}, ${b})\`: ${fresh.length === 2 ? `borders at ${a} and ${b + 1}` : gone.length === 2 ? `the borders ${a} and ${b + 1} go` : `border ${gone[0]} goes, ${fresh[0]} comes`}. ${words.length === 1 ? 'Both are in one word' : 'The bits above change too'}${empty.length ? `, and ${words.length === 1 ? 'it' : empty.length === 2 ? 'both words' : `word ${32 * empty[0]}`} ${empty.length === 2 ? 'are' : 'is'} empty now` : ''}.`, { turn: [a, b + 1], tone })
            continue
          }
          const y = a + 1, w = y >> 5, r = rows.indexOf(w), own = inWord(w), left = own.filter((x) => x <= y), oddRows = range(0, r).filter((i) => inWord(rows[i]).length % 2), i = upTo(list, y), found = afterIn(list, y)
          out.push(found)
          const counted = [...left.map(cell), ...oddRows.map((k) => [k, ODD])]
          yield draw(['count', ...(i % 2 ? ['inside'] : [])], `\`after(${a})\`: up to ${y} there ${left.length === 1 ? 'is 1 border' : `are ${left.length} borders`} in its own word and ${many(oddRows.length, 'bit')} of \`odd\` before it. ${i % 2 ? `Odd, so ${y} is in the set: the answer.` : `Even, so ${y} is not in the set.`}`, { y, tone: { pair: counted } })
          if (i % 2) continue
          if (found < 0) { yield draw(['own', 'climb', 'none'], `Look for the next border: ${own.length > left.length ? '' : 'none is left in its own word, and '}\`some\` has no bit further on, up to the top. The answer is -1.`, { y, tone: { bad: range(r + 1, rows.length).map((k) => [k, SOME]), now: [[r, SOME]] } }); continue }
          if (found >> 5 === w) { yield draw(['own', 'down'], `The next border lies in its own word: ${found}. There a stretch begins, so that is the answer.`, { y, tone: { good: [cell(found)] } }); continue }
          const k = rows.indexOf(found >> 5)
          yield draw(['own', 'climb', 'down', 'fall'], `Its own word has no border after ${y}. One level up, the next bit of \`some\` stands at word ${32 * (found >> 5)}. Go down there: ${found}.`, { y, tone: { gone: range(r + 1, k).map((q) => [q, SOME]), now: [[k, SOME]], good: [cell(found)] } })
        }
        return out
      },
      code: {
        python: `
class NumberSet:
    def __init__(self):
        self.low = {}                            #@ begin
        self.some = [[0] * 32 ** k for k in range(4, -1, -1)]   #@ begin
        self.odd = [[0] * 32 ** k for k in range(4, -1, -1)]   #@ begin

    def turn(self, first, last):
        self.border(first)
        self.border(last + 1)

    def border(self, x):
        word = x >> 5
        here = self.low[word] = self.low.get(word, 0) ^ 1 << (x & 31)   #@ low
        for some, odd in zip(self.some, self.odd):
            bit, word = 1 << (word & 31), word >> 5
            odd[word] ^= bit                     #@ odd
            some[word] = some[word] | bit if here else some[word] & ~bit   #@ some
            here = some[word]                    #@ some

    def after(self, number):
        y = number + 1
        return y if self.is_inside(y) else self.next_border(y)   #@ inside

    def is_inside(self, y):
        word, place = y >> 5, y & 31
        count = bin(self.low.get(word, 0) & (2 << place) - 1).count("1")   #@ count
        for odd in self.odd:
            word, place = word >> 5, word & 31
            count += bin(odd[word] & (1 << place) - 1).count("1")   #@ count
        return count % 2 == 1

    def next_border(self, y):
        word, level = y >> 5, -1
        rest = self.low.get(word, 0) & -2 << (y & 31)   #@ own
        while rest == 0:
            level += 1
            if level == 5:
                return -1                        #@ none
            word, place = word >> 5, word & 31   #@ climb
            rest = self.some[level][word] & -2 << place   #@ climb
        while True:
            word = word << 5 | (rest & -rest).bit_length() - 1   #@ down
            if level < 0:
                return word                      #@ down
            level -= 1                           #@ fall
            rest = self.low[word] if level < 0 else self.some[level][word]   #@ fall
`,
        js: `
class NumberSet {
  constructor() {
    const words = () => [4, 3, 2, 1, 0].map((k) => new Int32Array(32 ** k));
    this.low = new Map();                        //@ begin
    this.some = words();                         //@ begin
    this.odd = words();                          //@ begin
  }
  turn(first, last) {
    this.border(first);
    this.border(last + 1);
  }
  border(x) {
    let word = x >> 5;
    let here = (this.low.get(word) ?? 0) ^ (1 << (x & 31));   //@ low
    this.low.set(word, here);                    //@ low
    for (let level = 0; level < 5; level++) {
      const bit = 1 << (word & 31), some = this.some[level];
      word >>= 5;
      this.odd[level][word] ^= bit;              //@ odd
      if (here) some[word] |= bit;               //@ some
      else some[word] &= ~bit;                   //@ some
      here = some[word];                         //@ some
    }
  }
  after(number) {
    const y = number + 1;
    return this.isInside(y) ? y : this.nextBorder(y);   //@ inside
  }
  isInside(y) {
    let word = y >> 5;
    let all = (this.low.get(word) ?? 0) & ((2 << (y & 31)) - 1);   //@ count
    for (const odd of this.odd) {
      const place = word & 31;
      word >>= 5;
      all ^= odd[word] & ((1 << place) - 1);     //@ count
    }
    for (let half = 16; half > 0; half >>= 1) all ^= all >>> half;   //@ count
    return (all & 1) === 1;
  }
  nextBorder(y) {
    let word = y >> 5, level = -1;
    let rest = (this.low.get(word) ?? 0) & (-2 << (y & 31));   //@ own
    while (rest === 0) {
      if (++level === 5) return -1;              //@ none
      const place = word & 31;                   //@ climb
      word >>= 5;                                //@ climb
      rest = this.some[level][word] & (-2 << place);   //@ climb
    }
    for (;;) {
      word = (word << 5) | (31 - Math.clz32(rest & -rest));   //@ down
      if (level < 0) return word;                //@ down
      level--;                                   //@ fall
      rest = level < 0 ? this.low.get(word) : this.some[level][word];   //@ fall
    }
  }
}
`,
        java: `
import java.util.*;

class NumberSet {
  private final Map<Integer, Integer> low = new HashMap<>();   //@ begin
  private final int[][] some = new int[5][], odd = new int[5][];   //@ begin

  NumberSet() {
    for (int level = 0, size = 1 << 20; level < 5; level++, size >>= 5) {
      some[level] = new int[size];               //@ begin
      odd[level] = new int[size];                //@ begin
    }
  }

  void turn(int first, int last) {
    border(first);
    border(last + 1);
  }

  private void border(int x) {
    int word = x >> 5;
    int here = low.getOrDefault(word, 0) ^ 1 << (x & 31);   //@ low
    low.put(word, here);                         //@ low
    for (int level = 0; level < 5; level++) {
      int bit = 1 << (word & 31);
      word >>= 5;
      odd[level][word] ^= bit;                   //@ odd
      if (here != 0) some[level][word] |= bit;   //@ some
      else some[level][word] &= ~bit;            //@ some
      here = some[level][word];                  //@ some
    }
  }

  int after(int number) {
    int y = number + 1;
    return isInside(y) ? y : nextBorder(y);      //@ inside
  }

  private boolean isInside(int y) {
    int word = y >> 5;
    int count = Integer.bitCount(low.getOrDefault(word, 0) & (2 << (y & 31)) - 1);   //@ count
    for (int level = 0; level < 5; level++) {
      int place = word & 31;
      word >>= 5;
      count += Integer.bitCount(odd[level][word] & (1 << place) - 1);   //@ count
    }
    return count % 2 == 1;
  }

  private int nextBorder(int y) {
    int word = y >> 5, level = -1;
    int rest = low.getOrDefault(word, 0) & -2 << (y & 31);   //@ own
    while (rest == 0) {
      if (++level == 5) return -1;               //@ none
      int place = word & 31;                     //@ climb
      word >>= 5;                                //@ climb
      rest = some[level][word] & -2 << place;    //@ climb
    }
    while (true) {
      word = word << 5 | Integer.numberOfTrailingZeros(rest);   //@ down
      if (level < 0) return word;                //@ down
      level--;                                   //@ fall
      rest = level < 0 ? low.get(word) : some[level][word];   //@ fall
    }
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class NumberSet {
  unordered_map<int, unsigned> low;              //@ begin
  vector<vector<unsigned>> some, odd;            //@ begin

  void border(int x) {
    int word = x >> 5;
    unsigned here = low[word] ^= 1u << (x & 31);   //@ low
    for (int level = 0; level < 5; level++) {
      unsigned bit = 1u << (word & 31);
      word >>= 5;
      odd[level][word] ^= bit;                   //@ odd
      if (here) some[level][word] |= bit;        //@ some
      else some[level][word] &= ~bit;            //@ some
      here = some[level][word];                  //@ some
    }
  }

  unsigned lowest(int word) {
    auto it = low.find(word);
    return it == low.end() ? 0 : it->second;
  }

  bool isInside(int y) {
    int word = y >> 5;
    int count = __builtin_popcount(lowest(word) & ((2u << (y & 31)) - 1));   //@ count
    for (int level = 0; level < 5; level++) {
      int place = word & 31;
      word >>= 5;
      count += __builtin_popcount(odd[level][word] & ((1u << place) - 1));   //@ count
    }
    return count % 2 == 1;
  }

  int nextBorder(int y) {
    int word = y >> 5, level = -1;
    unsigned rest = lowest(word) & (~1u << (y & 31));   //@ own
    while (rest == 0) {
      if (++level == 5) return -1;               //@ none
      int place = word & 31;                     //@ climb
      word >>= 5;                                //@ climb
      rest = some[level][word] & (~1u << place);   //@ climb
    }
    while (true) {
      word = word << 5 | __builtin_ctz(rest);    //@ down
      if (level < 0) return word;                //@ down
      level--;                                   //@ fall
      rest = level < 0 ? low[word] : some[level][word];   //@ fall
    }
  }

 public:
  NumberSet() {
    for (int size = 1 << 20; size > 0; size >>= 5) some.push_back(vector<unsigned>(size));
    odd = some;                                  //@ begin
  }

  void turn(int first, int last) {
    border(first);
    border(last + 1);
  }

  int after(int number) {
    int y = number + 1;
    return isInside(y) ? y : nextBorder(y);      //@ inside
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the next border without asking first', js: flaw(['if (count & 1) return y;', '']) },
    { name: 'Puts the border on the last number', js: flaw(['this.border(last + 1)', 'this.border(last)']) },
    { name: 'Takes stretches only in', js: `
class NumberSet {
  constructor() { this.list = []; }
  turn(first, last) {
    const apart = this.list.filter(([a, b]) => b < first - 1 || a > last + 1), met = this.list.filter(([a, b]) => b >= first - 1 && a <= last + 1);
    for (const [a, b] of met) { first = Math.min(first, a); last = Math.max(last, b); }
    this.list = [...apart, [first, last]].sort((x, y) => x[0] - y[0]);
  }
  after(number) {
    for (const [a, b] of this.list) if (b > number) return Math.max(a, number + 1);
    return -1;
  }
}
` },
    { name: 'Looks only among the next 32 places', js: flaw(['let word = y;\n    for (let level = 0; level < 6', 'let word = y;\n    for (let level = 0; level < 1']) },
    { name: 'Does not tell the words above', js: flaw([': (some.get(x) ?? 0) & ~bit)', ': some.get(x))']) },
    { name: 'Shifts by 32 at the last place', js: flaw(['(2 << place) - 1', '(1 << (place + 1)) - 1']) },
  ],
  mistakes: [
    { title: 'The next border is not always the answer', text: 'A border can also be the place where a stretch ends. If `number + 1` is in the set, it is the answer itself. So first ask whether it is inside, and only then look for the next border.', wrong: 'Takes the next border without asking first', shows: { calls: [['turn', 3, 11], ['after', 5]] } },
    { title: 'A border on the last number', text: 'The set changes between `last` and the number behind it, so the border belongs to `last + 1`. On `last` itself the stretch loses a number, and a single number has no stretch at all.', wrong: 'Puts the border on the last number', shows: { calls: [['turn', 4, 6], ['after', 5]] } },
    { title: 'Forgetting to clear a bit above', text: 'When the last border of a word goes away, its bit in the word above has to go too, and so on upwards. Otherwise the search goes down into a word in which there is nothing to find.', wrong: 'Does not tell the words above', shows: { calls: [['turn', 50, 60], ['turn', 50, 60], ['turn', 300, 310], ['after', 2]] } },
    { title: 'Shifting by 32', text: 'In C++, Java and JavaScript `1 << 32` is not 0. The language takes 32 as 0, or promises nothing at all. Build the mask as `(2 << place) - 1`, where the shift is never larger than 31.', wrong: 'Shifts by 32 at the last place', shows: { calls: [['turn', 12, 45], ['after', 30]] } },
  ],
  questions: [
    { q: 'How do I only put a number in, without taking it out by accident?', a: 'Ask first whether it is there, with the same count of borders. If the number is not inside, call `turn(x, x)`, in the other case do nothing. For whole stretches that only go in, a map of stretches that are joined is the better choice.' },
    { q: 'Why is a map of stretches too slow here?', a: 'If each stretch is stored with its beginning and its end, `turn` has to change every stretch it covers, and all gaps between them become stretches. With borders nothing in the middle changes, however much lies there.' },
    { q: 'Could a balanced search tree hold the borders?', a: 'Yes, if each node also knows how many borders lie below it, or only whether their number is odd. The sets that come with C++ and Java do not tell you that count, so you would write the tree yourself. It needs about 18 steps downwards where the tower needs six.' },
    { q: 'Why 32 places in a word, and not two or a thousand?', a: 'Because a computer counts or searches 32 bits in one step. With two you would have a plain tree with 30 levels. With 64-bit words five levels are enough, but JavaScript has no quick numbers of that size.' },
    { q: 'What does the Van Emde Boas tree do differently?', a: 'It cuts the number into two halves, again and again: 30 bits, 15, 8, 4, 2. So about five steps find the next number. On real computers a tower of words is usually quicker, because its steps are so small.' },
  ],
  related: ['set-of-number-ranges', 'flip-lamps-and-count-them', 'rank-and-k-th-in-a-growing-set', 'lowest-one-of-a-number'],
}
