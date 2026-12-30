const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const neg = (v) => (v < 0 ? `−${-v}` : `${v}`), plus = (v) => (v < 0 ? neg(v) : `+${v}`)

export default {
  rank: 174,
  title: 'Add to a range, ask for a range',
  known: ['lazy propagation', 'segment tree', 'Fenwick tree'],
  also: ['range update range query', 'range add range sum', 'lazy segment tree'],
  level: 'hard',
  tags: ['segment tree', 'fenwick tree', 'difference array', 'prefix sums', 'design'],
  topics: ['segment-trees', 'fenwick-trees'],
  about: 'Raise whole stretches of a list by an amount and ask for sums in between, without touching each number.',

  task: [
    'A gardener looks after a long row of flower beds. Bed `i` has received `nums[i]` litres of water so far. The hose always reaches a whole stretch of beds, and each of them gets the same amount.',
    'Write a class `WateredBeds` that starts with the list `nums`. `add(first, last, amount)` adds `amount` to every bed from `first` to `last`. A negative amount takes back what was noted by mistake. `sum(first, last)` returns how many litres these beds have received together. Both ends are included, and the first bed is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'WateredBeds',
    takes: {
      nums: { type: 'int[]', label: 'Litres per bed at the start', min: 0, max: 99, least: 1, upTo: 100000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -99, max: 99999, least: 1, upTo: 100000, most: 8 },
    },
    does: { add: { takes: { first: 'int', last: 'int', amount: 'int' } }, sum: { takes: { first: 'int', last: 'int' }, gives: 'long' } },
    valid({ nums, calls }) {
      for (const [verb, a, b, v] of calls) {
        if (a < 0 || b < 0 || a >= nums.length || b >= nums.length) return `Calls: the beds go from 0 to ${nums.length - 1}.`
        if (a > b) return `Calls: ${verb} ${a} ${b} ends before it begins.`
        if (verb === 'add' && v > 99) return 'Calls: an amount goes from -99 to 99.'
      }
      return undefined
    },
  },
  examples: [
    { in: { nums: [2, 0, 1, 3, 0, 2, 1, 0], calls: [['add', 2, 5, 3], ['sum', 1, 3], ['add', 0, 3, -1], ['sum', 3, 6]] }, out: [null, 10, null, 14], why: 'Beds 2 to 5 get 3 litres each, so beds 1 to 3 have 0 + 4 + 6 = 10. Then beds 0 to 3 lose one each. Beds 3 to 6 have 5 + 3 + 5 + 1 = 14.' },
    { in: { nums: [1, 1, 1, 1], calls: [['add', 0, 3, 5], ['add', 0, 3, 2], ['sum', 0, 3], ['sum', 2, 2]] }, out: [null, null, 32, 8], why: 'Two additions to the same beds count both. Each bed has 1 + 5 + 2 = 8.' },
    { in: { nums: [4], calls: [['sum', 0, 0], ['add', 0, 0, -4], ['sum', 0, 0]] }, out: [4, null, 0], why: 'One bed, and all of its water was noted by mistake.' },
  ],
  limits: [
    { is: '1 to 100,000 beds' },
    { is: '1 to 100,000 calls', so: 'One call may concern all beds. Going from bed to bed can take 10 billion steps.' },
    { is: 'Each amount between -99 and 99', so: 'A sum can reach 990 billion. That does not fit into 32 bits, so Java needs long and C++ long long.' },
  ],
  hints: [
    'If a stretch gets 3 litres per bed, how much does its sum grow? You need not know the single beds for that.',
    'In a tree over the beds, a part that is watered as a whole can note “3 for each bed below me” and leave its children as they are. When do you have to tell the children?',
    'Another way: an addition begins at one place and stops behind another. What does an amount that begins at bed 2 add to the first 6 beds?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'litres per bed' } },
    *steps({ nums }) {
      const one = nums.map((x, i) => (i >= 2 && i <= 5 ? x + 3 : x)), two = one.map((x, i) => (i <= 3 ? x - 1 : x))
      const draw = (say, cells, tone, span, vars = {}) => ({ say, vars, nums: { cells, tone, span: span ? { range: span } : {} } })
      yield draw('Eight beds and the litres they have received so far.', nums, {})
      yield draw('add 2 5 3 gives 3 litres to each bed from 2 to 5, not 3 litres for all together.', one, { now: [2, 3, 4, 5] }, [2, 5])
      yield draw('sum 1 3 asks for 0 + 4 + 6 = 10. Two of these beds were watered, one was not.', one, { good: [1, 2, 3] }, [1, 3], { answer: 10 })
      yield draw('add 0 3 -1 takes one litre back from beds 0 to 3. Additions may overlap.', two, { now: [0, 1, 2, 3] }, [0, 3])
      yield draw('sum 3 6 is now 5 + 3 + 5 + 1 = 14.', two, { good: [3, 4, 5, 6] }, [3, 6], { answer: 14 })
    },
  },
  cases: [
    { name: 'One bed', in: { nums: [0], calls: [['add', 0, 0, 7], ['sum', 0, 0]] } },
    { name: 'Water all, ask for each bed', in: { nums: [0, 1, 2, 3], calls: [['add', 0, 3, 10], ['sum', 0, 0], ['sum', 1, 1], ['sum', 2, 2], ['sum', 3, 3]] } },
    { name: 'Beds behind the watered ones', in: { nums: [5, 5, 5, 5, 5], calls: [['add', 0, 1, 4], ['sum', 2, 4], ['sum', 0, 4]] } },
    { name: 'A large stretch, then a small one inside', in: { nums: [0, 0, 0, 0, 0, 0, 0, 0], calls: [['add', 0, 7, 2], ['add', 3, 4, 5], ['sum', 0, 3], ['sum', 4, 7], ['sum', 3, 3]] } },
    { name: 'Overlapping at one bed', in: { nums: [1, 2, 3, 4, 5], calls: [['add', 0, 2, 10], ['add', 2, 4, 20], ['sum', 2, 2], ['sum', 0, 2], ['sum', 2, 4]] } },
    { name: 'Given and taken back', in: { nums: [8, 6, 4], calls: [['add', 1, 2, 9], ['add', 1, 2, -9], ['sum', 0, 2], ['sum', 1, 1]] } },
    { name: 'Below zero', in: { nums: [0, 0, 0], calls: [['add', 0, 2, -99], ['sum', 0, 2], ['add', 1, 1, 99], ['sum', 0, 1]] } },
    { name: 'All ranges after two additions', in: { nums: [3, 1, 4, 1, 5], calls: [['add', 1, 3, 10], ['add', 0, 2, 1], ...range(0, 5).flatMap((a) => range(a, 5).map((b) => ['sum', a, b]))] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const big = n > 8, top = big ? 99 : 9
    return {
      nums: r.ints(n, 0, top),
      calls: r.list(big ? n : r.int(2, 7), () => { const a = r.int(0, n - 1), b = r.int(a, n - 1); return r.chance(0.5) ? ['add', a, b, r.int(-top, top)] : ['sum', a, b] }),
    }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => i % 100), calls: range(0, n).map((i) => (i % 2 ? ['sum', Math.min(1, n - 1), Math.max(n - 2, Math.min(1, n - 1))] : ['add', i % 3 < n ? i % 3 : 0, n - 1, 99 - (i % 5)])) }),

  approaches: [
    {
      id: 'bed-by-bed',
      name: 'Water each bed on its own',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: each addition and each question goes through all places of its range, and that can be the whole list.',
      idea: 'Do what the calls say. For an addition go from `first` to `last` and raise each number. For a question go the same way and add them up.',
      right: 'The list always holds what each bed has received, since every addition was carried out at once for each bed. So a question only has to add up what is there.',
      use: 'For short lists, or if the ranges are short. It is also a good check for the faster ways.',
      views: { nums: { type: 'row', label: 'litres per bed' } },
      *steps({ nums: given, calls }) {
        const nums = [...given], out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, nums: { cells: nums, tone, span: span ? { range: span } : {}, at: i === undefined ? {} : { i } } })
        yield draw('begin', 'Keep the litres of each bed in a list.', {})
        for (const [verb, a, b, v] of calls) {
          let total = 0
          for (let i = a; i <= b; i++) {
            const start = i === a ? `${verb} ${a} ${b}${verb === 'add' ? ` ${v}` : ''}: ` : ''
            if (verb === 'add') {
              nums[i] += v
              yield draw('add', `${start}${start ? 'bed' : 'Bed'} ${i} goes from ${nums[i] - v} to ${nums[i]}.`, { amount: v }, { good: range(a, i), now: [i] }, [a, b], i)
            } else {
              total += nums[i]
              yield draw('count', `${start}${start ? 'bed' : 'Bed'} ${i} has ${nums[i]}. Together ${total}.`, { total }, { good: range(a, i), now: [i] }, [a, b], i)
            }
          }
          out.push(verb === 'add' ? null : total)
          if (verb === 'sum') yield draw('answer', `Bed ${b} was the last one. The answer is ${total}.`, { total }, { good: range(a, b + 1) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class WateredBeds:
    def __init__(self, nums):
        self.nums = list(nums)                          #@ begin

    def add(self, first, last, amount):
        for i in range(first, last + 1):
            self.nums[i] += amount                      #@ add

    def sum(self, first, last):
        total = 0
        for i in range(first, last + 1):
            total += self.nums[i]                       #@ count
        return total                                    #@ answer
`,
        js: `
class WateredBeds {
  constructor(nums) {
    this.nums = [...nums];                              //@ begin
  }
  add(first, last, amount) {
    for (let i = first; i <= last; i++) this.nums[i] += amount;   //@ add
  }
  sum(first, last) {
    let total = 0;
    for (let i = first; i <= last; i++) total += this.nums[i];    //@ count
    return total;                                       //@ answer
  }
}
`,
        java: `
class WateredBeds {
  private final int[] nums;

  WateredBeds(int[] nums) {
    this.nums = nums.clone();                               //@ begin
  }

  void add(int first, int last, int amount) {
    for (int i = first; i <= last; i++) nums[i] += amount;  //@ add
  }

  long sum(int first, int last) {
    long total = 0;
    for (int i = first; i <= last; i++) total += nums[i];   //@ count
    return total;                                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class WateredBeds {
  vector<int> nums;

 public:
  WateredBeds(const vector<int>& nums) : nums(nums) {}      //@ begin

  void add(int first, int last, int amount) {
    for (int i = first; i <= last; i++) nums[i] += amount;  //@ add
  }

  long long sum(int first, int last) {
    long long total = 0;
    for (int i = first; i <= last; i++) total += nums[i];   //@ count
    return total;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'postpone-in-a-tree',
      name: 'Let whole parts wait with their addition',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'Each call cuts at most two parts per level, and there are 18 levels for 100,000 beds. Handing on an amount changes two children and is only done for parts that are cut.',
      idea: [
        'Build a tree over the beds: the top stands for all of them, its children for the two halves, and so on. Every part keeps the sum of its beds.',
        'An addition stops at the largest parts that get water in all their beds. Such a sum grows by the amount times the number of beds. Nothing below is touched, the part only notes which amount still waits for its children.',
        'When a later call has to go below such a part, the waiting amount is handed on to the two children first. Then the children are right, and the work goes on there.',
      ],
      right: 'The sum of a part is always right once nothing waits above it. Every call walks down from the top and hands on what waits before it goes deeper, so nothing waits above the parts it reads or changes. On the way back each cut part adds up its two children again.',
      use: 'When whole ranges change and whole ranges are asked for. It works in the same way for the smallest or largest number, where the next approach does not help.',
      views: { parts: { type: 'intervals', label: 'litres per part, and what still waits' } },
      *steps({ nums, calls }) {
        let size = 1
        while (size < nums.length) size *= 2
        const sums = Array(2 * size).fill(0), late = Array(2 * size).fill(0), out = [], levelOf = (i) => 31 - Math.clz32(i)
        const wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i)
        const name = (i) => (wide(i) === 1 ? `bed ${start(i)}` : `beds ${start(i)} to ${start(i) + wide(i) - 1}`), big = (text) => text.replace(/^./, (c) => c.toUpperCase())
        const all = range(1, 2 * size), spare = all.filter((i) => start(i) >= nums.length)
        let marks = {}, used = [], head = ''
        const draw = (at, text, vars, tone = {}) => {
          const say = head ? `${head}: ${text}` : big(text)
          head = ''
          const taken = new Set(Object.values(tone).flat())
          return { at, say, vars, parts: { bars: all.map((i) => [start(i), start(i) + wide(i), start(i) >= nums.length ? '' : `${sums[i]}${late[i] ? ` (${plus(late[i])})` : ''}`]), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ gone: spare.filter((i) => !taken.has(i)), kept: all.filter((i) => late[i] && !taken.has(i) && !used.includes(i)), good: used.filter((i) => !taken.has(i)), ...tone }).map(([t, list]) => [t, list.map((i) => i - 1)])), at: marks } }
        }
        nums.forEach((x, i) => { sums[size + i] = x })
        for (let i = size - 1; i > 0; i--) sums[i] = sums[2 * i] + sums[2 * i + 1]
        yield draw('build', `The beds are at the bottom. Every part above holds the sum of its beds${size > nums.length ? ', empty places count 0' : ''}.`, {})
        function* open(i, a, b) {
          if (late[i]) {
            const v = late[i]
            for (const child of [2 * i, 2 * i + 1]) { sums[child] += v * wide(child); if (wide(child) > 1) late[child] += v }
            late[i] = 0
            yield draw('hand', `${name(i)} must be cut, but ${plus(v)} per bed still waits here. Hand it on to both halves first.`, {}, { now: [i], pair: [2 * i, 2 * i + 1] })
          }
          const middle = start(i) + wide(i) / 2, left = a < middle, right = b >= middle
          yield draw('cut', `${name(i)} are only partly in the range. Go on in ${left && right ? 'both halves' : `the ${left ? 'left' : 'right'} half`}.`, {}, { now: [i] })
          return [left, right]
        }
        const inside = (i, a, b) => a <= start(i) && start(i) + wide(i) - 1 <= b
        function* add(i, a, b, v) {
          if (inside(i, a, b)) {
            sums[i] += v * wide(i)
            if (wide(i) > 1) late[i] += v
            yield draw('whole', wide(i) === 1 ? `${name(i)} lies in the range. It gets ${plus(v)} and now has ${sums[i]}.` : `${name(i)} lie in the range as a whole. ${wide(i)} beds with ${plus(v)} each: the sum is now ${sums[i]}. Note ${plus(v)} for those below.`, { amount: v }, { now: [i] })
            used.push(i)
            return
          }
          const [left, right] = yield* open(i, a, b)
          if (left) yield* add(2 * i, a, b, v)
          if (right) yield* add(2 * i + 1, a, b, v)
          sums[i] = sums[2 * i] + sums[2 * i + 1]
          yield draw('join', `${name(i)}: add up the two halves again, ${sums[2 * i]} and ${sums[2 * i + 1]}. That makes ${sums[i]}.`, { amount: v }, { pair: [2 * i, 2 * i + 1], now: [i] })
        }
        let total = 0
        function* ask(i, a, b) {
          if (inside(i, a, b)) {
            total += sums[i]
            yield draw('take', `${name(i)} lie${wide(i) === 1 ? 's' : ''} in the range${wide(i) === 1 ? '' : ' as a whole'}. Take ${sums[i]}, that makes ${total}.${late[i] ? ' What waits is counted in it already.' : ''}`, { total }, { now: [i] })
            used.push(i)
            return
          }
          const [left, right] = yield* open(i, a, b)
          if (left) yield* ask(2 * i, a, b)
          if (right) yield* ask(2 * i + 1, a, b)
        }
        for (const [verb, a, b, v] of calls) {
          marks = { begins: a, ends: b + 1 }; used = []; total = 0
          head = `${verb} ${a} ${b}${verb === 'add' ? ` ${v}` : ''}`
          if (verb === 'add') { yield* add(1, a, b, v); out.push(null); continue }
          yield* ask(1, a, b)
          out.push(total)
          yield draw('answer', `${used.length === 1 ? 'one part covers' : `${used.length} parts cover`} the range. The answer is ${total}.`, { total })
        }
        return out
      },
      code: {
        python: `
class WateredBeds:
    def __init__(self, nums):
        self.size = 1
        while self.size < len(nums):
            self.size *= 2
        self.sums = [0] * self.size + list(nums) + [0] * (self.size - len(nums))   #@ build
        self.late = [0] * (2 * self.size)               #@ build
        for i in range(self.size - 1, 0, -1):           #@ build
            self.sums[i] = self.sums[2 * i] + self.sums[2 * i + 1]   #@ build

    def raise_part(self, i, beds, amount):
        self.sums[i] += amount * beds                   #@ whole
        self.late[i] += amount                          #@ whole

    def hand_on(self, i, beds):
        if self.late[i]:
            self.raise_part(2 * i, beds // 2, self.late[i])       #@ hand
            self.raise_part(2 * i + 1, beds // 2, self.late[i])   #@ hand
            self.late[i] = 0                            #@ hand

    def add(self, first, last, amount):
        def visit(i, lo, hi):
            if first <= lo and hi <= last:
                self.raise_part(i, hi - lo + 1, amount)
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
            middle = (lo + hi) // 2                     #@ cut
            total = 0
            if first <= middle:                         #@ cut
                total += ask(2 * i, lo, middle)
            if last > middle:                           #@ cut
                total += ask(2 * i + 1, middle + 1, hi)
            return total

        return ask(1, 0, self.size - 1)                 #@ answer
`,
        js: `
class WateredBeds {
  constructor(nums) {
    this.size = 1;
    while (this.size < nums.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);           //@ build
    this.late = Array(2 * this.size).fill(0);           //@ build
    nums.forEach((x, i) => { this.sums[this.size + i] = x; });   //@ build
    for (let i = this.size - 1; i > 0; i--) this.join(i);        //@ build
  }
  join(i) {
    this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];      //@ join
  }
  raise(i, beds, amount) {
    this.sums[i] += amount * beds;                      //@ whole
    this.late[i] += amount;                             //@ whole
  }
  handOn(i, beds) {
    if (this.late[i] === 0) return;
    this.raise(2 * i, beds / 2, this.late[i]);          //@ hand
    this.raise(2 * i + 1, beds / 2, this.late[i]);      //@ hand
    this.late[i] = 0;                                   //@ hand
  }
  add(first, last, amount, i = 1, lo = 0, hi = this.size - 1) {
    if (first <= lo && hi <= last) {
      this.raise(i, hi - lo + 1, amount);
      return;
    }
    this.handOn(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;                      //@ cut
    if (first <= middle) this.add(first, last, amount, 2 * i, lo, middle);          //@ cut
    if (last > middle) this.add(first, last, amount, 2 * i + 1, middle + 1, hi);    //@ cut
    this.join(i);
  }
  sum(first, last) {
    return this.ask(first, last, 1, 0, this.size - 1);  //@ answer
  }
  ask(first, last, i, lo, hi) {
    if (first <= lo && hi <= last) return this.sums[i]; //@ take
    this.handOn(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;                      //@ cut
    let total = 0;
    if (first <= middle) total += this.ask(first, last, 2 * i, lo, middle);         //@ cut
    if (last > middle) total += this.ask(first, last, 2 * i + 1, middle + 1, hi);   //@ cut
    return total;
  }
}
`,
        java: `
class WateredBeds {
  private final int size;
  private final long[] sums, late;

  WateredBeds(int[] nums) {
    int width = 1;
    while (width < nums.length) width *= 2;
    size = width;
    sums = new long[2 * size];                              //@ build
    late = new long[2 * size];                              //@ build
    for (int i = 0; i < nums.length; i++) sums[size + i] = nums[i];   //@ build
    for (int i = size - 1; i > 0; i--) sums[i] = sums[2 * i] + sums[2 * i + 1];   //@ build
  }

  private void raise(int i, int beds, long amount) {
    sums[i] += amount * beds;                               //@ whole
    late[i] += amount;                                      //@ whole
  }

  private void handOn(int i, int beds) {
    if (late[i] == 0) return;
    raise(2 * i, beds / 2, late[i]);                        //@ hand
    raise(2 * i + 1, beds / 2, late[i]);                    //@ hand
    late[i] = 0;                                            //@ hand
  }

  void add(int first, int last, int amount) {
    add(1, 0, size - 1, first, last, amount);
  }

  private void add(int i, int lo, int hi, int first, int last, int amount) {
    if (first <= lo && hi <= last) {
      raise(i, hi - lo + 1, amount);
      return;
    }
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                             //@ cut
    if (first <= middle) add(2 * i, lo, middle, first, last, amount);          //@ cut
    if (last > middle) add(2 * i + 1, middle + 1, hi, first, last, amount);    //@ cut
    sums[i] = sums[2 * i] + sums[2 * i + 1];                //@ join
  }

  long sum(int first, int last) {
    return ask(1, 0, size - 1, first, last);                //@ answer
  }

  private long ask(int i, int lo, int hi, int first, int last) {
    if (first <= lo && hi <= last) return sums[i];          //@ take
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                             //@ cut
    long total = 0;
    if (first <= middle) total += ask(2 * i, lo, middle, first, last);         //@ cut
    if (last > middle) total += ask(2 * i + 1, middle + 1, hi, first, last);   //@ cut
    return total;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class WateredBeds {
  int size = 1;
  vector<long long> sums, late;

  void raise(int i, int beds, long long amount) {
    sums[i] += amount * beds;                               //@ whole
    late[i] += amount;                                      //@ whole
  }

  void handOn(int i, int beds) {
    if (late[i] == 0) return;
    raise(2 * i, beds / 2, late[i]);                        //@ hand
    raise(2 * i + 1, beds / 2, late[i]);                    //@ hand
    late[i] = 0;                                            //@ hand
  }

  void add(int i, int lo, int hi, int first, int last, int amount) {
    if (first <= lo && hi <= last) return raise(i, hi - lo + 1, amount);
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                             //@ cut
    if (first <= middle) add(2 * i, lo, middle, first, last, amount);          //@ cut
    if (last > middle) add(2 * i + 1, middle + 1, hi, first, last, amount);    //@ cut
    sums[i] = sums[2 * i] + sums[2 * i + 1];                //@ join
  }

  long long ask(int i, int lo, int hi, int first, int last) {
    if (first <= lo && hi <= last) return sums[i];          //@ take
    handOn(i, hi - lo + 1);
    int middle = (lo + hi) / 2;                             //@ cut
    long long total = 0;
    if (first <= middle) total += ask(2 * i, lo, middle, first, last);         //@ cut
    if (last > middle) total += ask(2 * i + 1, middle + 1, hi, first, last);   //@ cut
    return total;
  }

 public:
  WateredBeds(const vector<int>& nums) {
    while (size < (int)nums.size()) size *= 2;
    sums.assign(2 * size, 0);                               //@ build
    late.assign(2 * size, 0);                               //@ build
    for (int i = 0; i < (int)nums.size(); i++) sums[size + i] = nums[i];       //@ build
    for (int i = size - 1; i > 0; i--) sums[i] = sums[2 * i] + sums[2 * i + 1];   //@ build
  }

  void add(int first, int last, int amount) {
    add(1, 0, size - 1, first, last, amount);
  }

  long long sum(int first, int last) {
    return ask(1, 0, size - 1, first, last);                //@ answer
  }
};
`,
      },
    },
    {
      id: 'where-amounts-begin',
      name: 'Note where an amount begins and where it stops',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'An addition changes two entries in each of two Fenwick trees, a question reads two beginnings from both. Each of these walks takes at most 17 steps for 100,000 beds.',
      idea: [
        'An addition is two events. From bed `first` on, every bed gets `amount` more. From the bed behind `last` on, every bed gets `amount` less again.',
        'What does an event at bed `p` give to the first `k` beds, if `p` lies among them? It counts for `k − p` beds, so `amount · k − amount · p`. Add this up for all events: the sum of the amounts times `k`, minus the sum of all `amount · p`.',
        'So keep two rows: the amounts, and the amounts times their place. Both only need changes at single places and sums of a beginning, and a Fenwick tree does both quickly. The water from the start is in plain running totals.',
      ],
      right: 'An event before `k` counts for exactly the beds from `p` to `k − 1`, and an event at `k` or later for none of them. Behind `last` the two events of an addition cancel each other. So the first `k` beds get the right amount from every addition, and a range is the difference of two such beginnings.',
      use: 'When sums are all you need: it is shorter than the tree with waiting parts, takes less memory and is quicker.',
      views: { amounts: { type: 'row', label: 'amounts that begin at this bed' }, times: { type: 'row', label: 'amount times bed number' }, cells: { type: 'intervals', label: 'cells of each Fenwick tree, by number' } },
      *steps({ nums, calls }) {
        const n = nums.length, amounts = Array(n).fill(0), times = Array(n).fill(0), start = [0], out = [], top = Math.floor(Math.log2(n))
        for (const x of nums) start.push(start.at(-1) + x)
        const add = (list) => list.reduce((a, b) => a + b, 0)
        const draw = (at, say, vars, tone = {}, span, cells = {}, marks = {}) => ({
          at, say, vars, amounts: { cells: amounts, tone, span: span ? { first: span } : {} }, times: { cells: times, tone, span: span ? { first: span } : {} },
          cells: { bars: range(1, n + 1).map((i) => [i - lowest(i), i, `${i}`]), row: range(1, n + 1).map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(cells).map(([t, list]) => [t, list.map((i) => i - 1)])), at: marks },
        })
        yield draw('build', `No amount has been added yet. The litres from the start are in running totals: ${start.join(', ')}.`, {})
        for (const [verb, a, b, v] of calls) {
          if (verb === 'add') {
            for (const [p, x] of [[a, v], [b + 1, -v]]) {
              const up = []
              for (let i = p + 1; i <= n; i += lowest(i)) up.push(i)
              if (p < n) { amounts[p] += x; times[p] += x * p }
              yield draw('note', p === a ? `add ${a} ${b} ${v}: from bed ${p} on there is ${plus(x)}. Note ${plus(x)} and ${plus(x)} · ${p} = ${neg(x * p)}. In both trees the cells that cover bed ${p} change.` : p < n ? `Behind bed ${b} it stops. So at bed ${p} note ${plus(x)} and ${plus(x)} · ${p} = ${neg(x * p)}.` : `It goes on to the last bed. There is no place behind it where it has to stop.`, { amount: v }, p < n ? { now: [p] } : {}, undefined, { now: up })
            }
            out.push(null)
            continue
          }
          const found = []
          for (const [k, word] of [[b + 1, `sum ${a} ${b}: ${b ? `the first ${b + 1} beds` : 'the first bed'}`], [a, a === 1 ? 'The first bed' : `The first ${a} beds`]]) {
            const down = []
            for (let i = k; i > 0; i -= lowest(i)) down.push(i)
            const x = add(amounts.slice(0, k)), y = add(times.slice(0, k)), all = start[k] + x * k - y
            found.push(all)
            yield draw('beginning', k ? `${word}. From the start ${start[k]}, and the amounts give ${neg(x)} · ${k} − ${y < 0 ? `(${neg(y)})` : y} = ${neg(x * k - y)}. Together ${neg(all)}.` : 'Nothing lies before the first bed, so there is nothing to take away.', { k, amounts: x, times: y }, { pair: range(0, k) }, k ? [0, k - 1] : undefined, { pair: down }, { k })
          }
          out.push(found[0] - found[1])
          yield draw('answer', `${neg(found[0])} − ${found[1] < 0 ? `(${neg(found[1])})` : found[1]} = ${neg(found[0] - found[1])} for beds ${a} to ${b}.`, { answer: found[0] - found[1] }, { good: range(a, b + 1) }, undefined, {}, { begins: a, ends: b + 1 })
        }
        return out
      },
      code: {
        python: `
from itertools import accumulate


class WateredBeds:
    def __init__(self, nums):
        self.start = [0, *accumulate(nums)]             #@ build
        self.amounts = [0] * (len(nums) + 1)            #@ build
        self.times = [0] * (len(nums) + 1)              #@ build

    def note(self, place, amount):
        product, i = amount * place, place + 1          #@ note
        while i < len(self.amounts):                    #@ note
            self.amounts[i] += amount                   #@ note
            self.times[i] += product                    #@ note
            i += i & -i                                 #@ note

    def add(self, first, last, amount):
        self.note(first, amount)
        self.note(last + 1, -amount)

    def beginning(self, k):
        amounts, times, i = 0, 0, k                     #@ beginning
        while i > 0:                                    #@ beginning
            amounts += self.amounts[i]                  #@ beginning
            times += self.times[i]                      #@ beginning
            i -= i & -i                                 #@ beginning
        return self.start[k] + amounts * k - times      #@ beginning

    def sum(self, first, last):
        return self.beginning(last + 1) - self.beginning(first)   #@ answer
`,
        js: `
class WateredBeds {
  constructor(nums) {
    this.start = [0];                                   //@ build
    nums.forEach((x, i) => this.start.push(this.start[i] + x));   //@ build
    this.amounts = Array(nums.length + 1).fill(0);      //@ build
    this.times = Array(nums.length + 1).fill(0);        //@ build
  }
  note(place, amount) {
    for (let i = place + 1; i < this.amounts.length; i += i & -i) {   //@ note
      this.amounts[i] += amount;                        //@ note
      this.times[i] += amount * place;                  //@ note
    }
  }
  add(first, last, amount) {
    this.note(first, amount);
    this.note(last + 1, -amount);
  }
  beginning(k) {
    let amounts = 0, times = 0;                         //@ beginning
    for (let i = k; i > 0; i -= i & -i) {               //@ beginning
      amounts += this.amounts[i];                       //@ beginning
      times += this.times[i];                           //@ beginning
    }
    return this.start[k] + amounts * k - times;         //@ beginning
  }
  sum(first, last) {
    return this.beginning(last + 1) - this.beginning(first);   //@ answer
  }
}
`,
        java: `
class WateredBeds {
  private final long[] start, amounts, times;

  WateredBeds(int[] nums) {
    int n = nums.length;
    start = new long[n + 1];                                //@ build
    for (int i = 0; i < n; i++) start[i + 1] = start[i] + nums[i];   //@ build
    amounts = new long[n + 1];                              //@ build
    times = new long[n + 1];                                //@ build
  }

  private void note(int place, long amount) {
    for (int i = place + 1; i < amounts.length; i += i & -i) {   //@ note
      amounts[i] += amount;                                 //@ note
      times[i] += amount * place;                           //@ note
    }
  }

  void add(int first, int last, int amount) {
    note(first, amount);
    note(last + 1, -amount);
  }

  private long beginning(int k) {
    long amount = 0, time = 0;                              //@ beginning
    for (int i = k; i > 0; i -= i & -i) {                   //@ beginning
      amount += amounts[i];                                 //@ beginning
      time += times[i];                                     //@ beginning
    }
    return start[k] + amount * k - time;                    //@ beginning
  }

  long sum(int first, int last) {
    return beginning(last + 1) - beginning(first);          //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class WateredBeds {
  vector<long long> start, amounts, times;

  void note(int place, long long amount) {
    for (int i = place + 1; i < (int)amounts.size(); i += i & -i) {   //@ note
      amounts[i] += amount;                                 //@ note
      times[i] += amount * place;                           //@ note
    }
  }

  long long beginning(int k) {
    long long amount = 0, time = 0;                         //@ beginning
    for (int i = k; i > 0; i -= i & -i) {                   //@ beginning
      amount += amounts[i];                                 //@ beginning
      time += times[i];                                     //@ beginning
    }
    return start[k] + amount * k - time;                    //@ beginning
  }

 public:
  WateredBeds(const vector<int>& nums) {
    start.push_back(0);                                     //@ build
    for (int x : nums) start.push_back(start.back() + x);   //@ build
    amounts.assign(nums.size() + 1, 0);                     //@ build
    times.assign(nums.size() + 1, 0);                       //@ build
  }

  void add(int first, int last, int amount) {
    note(first, amount);
    note(last + 1, -amount);
  }

  long long sum(int first, int last) {
    return beginning(last + 1) - beginning(first);          //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never tells the parts below what waits',
      js: `
class WateredBeds {
  constructor(nums) {
    this.size = 1;
    while (this.size < nums.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);
    nums.forEach((x, i) => { this.sums[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  add(first, last, amount) { this.visit(1, 0, this.size - 1, first, last, amount); }
  visit(i, lo, hi, first, last, amount) {
    if (last < lo || hi < first) return;
    this.sums[i] += amount * (Math.min(hi, last) - Math.max(lo, first) + 1);
    if (first <= lo && hi <= last) return;
    const middle = (lo + hi) >> 1;
    this.visit(2 * i, lo, middle, first, last, amount);
    this.visit(2 * i + 1, middle + 1, hi, first, last, amount);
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
      name: 'Replaces an amount that is still waiting',
      js: `
class WateredBeds {
  constructor(nums) {
    this.size = 1;
    while (this.size < nums.length) this.size *= 2;
    this.sums = Array(2 * this.size).fill(0);
    this.late = Array(2 * this.size).fill(0);
    nums.forEach((x, i) => { this.sums[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  raise(i, beds, amount) { this.sums[i] += amount * beds; this.late[i] = amount; }
  open(i, beds) {
    if (this.late[i]) { this.raise(2 * i, beds / 2, this.late[i]); this.raise(2 * i + 1, beds / 2, this.late[i]); }
    this.late[i] = 0;
  }
  add(first, last, amount, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) { this.raise(i, hi - lo + 1, amount); return; }
    this.open(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;
    this.add(first, last, amount, 2 * i, lo, middle);
    this.add(first, last, amount, 2 * i + 1, middle + 1, hi);
    this.sums[i] = this.sums[2 * i] + this.sums[2 * i + 1];
  }
  sum(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return this.sums[i];
    this.open(i, hi - lo + 1);
    const middle = (lo + hi) >> 1;
    return this.sum(first, last, 2 * i, lo, middle) + this.sum(first, last, 2 * i + 1, middle + 1, hi);
  }
}
`,
    },
    {
      name: 'Lets the amount run on behind the last bed',
      js: `
class WateredBeds {
  constructor(nums) { this.nums = [...nums]; }
  add(first, last, amount) { for (let i = first; i < this.nums.length; i++) this.nums[i] += amount; }
  sum(first, last) { let total = 0; for (let i = first; i <= last; i++) total += this.nums[i]; return total; }
}
`,
    },
    {
      name: 'Adds the amount once and not once per bed',
      js: `
class WateredBeds {
  constructor(nums) { this.nums = [...nums]; this.added = []; }
  add(first, last, amount) { this.added.push([first, last, amount]); }
  sum(first, last) {
    let total = 0;
    for (let i = first; i <= last; i++) total += this.nums[i];
    for (const [a, b, x] of this.added) if (a <= last && first <= b) total += x;
    return total;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to hand on before going deeper', text: 'A part that waits is right itself, but the parts below are not. If a question goes below it, it reads old sums unless the amount was handed on first.', wrong: 'Never tells the parts below what waits', shows: { nums: [0, 0], calls: [['add', 0, 1, 5], ['sum', 0, 0]] } },
    { title: 'Overwriting what waits', text: 'Two additions can wait at the same part. The second one is added to the first, it does not take its place. Children may be waiting too when something is handed on to them.', wrong: 'Replaces an amount that is still waiting', shows: { nums: [0, 0], calls: [['add', 0, 1, 5], ['add', 0, 1, 2], ['sum', 0, 0]] } },
    { title: 'Not noting where the addition stops', text: 'An amount that begins at a place counts for everything behind it. Without the second note all later beds get it too.', wrong: 'Lets the amount run on behind the last bed', shows: { nums: [0, 0, 0], calls: [['add', 0, 0, 4], ['sum', 0, 2]] } },
    { title: 'Forgetting how many beds a part has', text: 'The amount is meant for each bed. A part with four beds grows by four times the amount.', wrong: 'Adds the amount once and not once per bed', shows: { nums: [0, 0], calls: [['add', 0, 1, 3], ['sum', 0, 1]] } },
    { title: 'Counting with 32 bits', text: 'Every single bed stays small enough, but sums and products with a place do not. In Java and C++ the result would wrap around and can even become negative.' },
  ],
  questions: [
    { q: 'Do I have to hand the amount on at all?', a: 'No. You can leave it where it is and, on the way down, collect the amounts of all parts above. A question then adds each of them times the number of beds that lie in the range. That works for sums, but not for operations whose order matters, such as setting all beds to a value.' },
    { q: 'What if a range should be set to a value instead of raised?', a: 'Then a waiting “set to 5” replaces everything that waited before, and an addition that comes later is added on top of it. The tree with waiting parts can do that, the way with the two events cannot.' },
    { q: 'Why does one Fenwick tree not do?', a: 'With the amounts alone you get the litres of a single bed: add up all amounts that begin up to it. For a sum over many beds each amount counts as often as there are beds behind its beginning. The second row corrects just that.' },
    { q: 'Can the smallest number of a range be found like this?', a: 'With the waiting parts, yes: if all beds of a part get 3 more, its smallest number is 3 larger too. With the two events not, since a smallest number is no difference of two beginnings.' },
    { q: 'Why is it called lazy?', a: 'Because the work is put off until somebody needs it. Many amounts are never handed on down to the single beds, and several that wait at the same part become one.' },
  ],
}
