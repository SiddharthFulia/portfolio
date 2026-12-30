const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const numbers = (n) => (n === 1 ? 'one number' : `${n} numbers`)

export default {
  rank: 93,
  title: 'Range sums while values change',
  known: ['Fenwick tree', 'binary indexed tree', 'segment tree'],
  also: ['range sum query mutable', 'point update range sum', 'BIT'],
  level: 'medium',
  tags: ['fenwick tree', 'segment tree', 'square root blocks', 'prefix sums', 'design'],
  topics: ['segment-trees', 'fenwick-trees'],
  about: 'Answer questions for the sum between two places of a list, while single numbers keep being corrected.',

  task: [
    'A museum counts its visitors, one number per day. Now and then a number turns out to be wrong and is corrected. In between, people ask how many visitors came from one day to another.',
    'Build the class `RangeSums`. It gets the list `nums`. `set(i, value)` replaces the number at place `i`. `sum(first, last)` returns the sum of all numbers from place `first` to place `last`, both included. Places are counted from 0.',
  ],
  call: {
    kind: 'class',
    name: 'RangeSums',
    takes: {
      nums: { type: 'int[]', label: 'Visitors per day', min: 0, max: 999, least: 1, upTo: 100000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 99999, least: 1, upTo: 100000, most: 8 },
    },
    does: { set: { takes: { i: 'int', value: 'int' } }, sum: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ nums, calls }) {
      for (const [verb, a, b] of calls) {
        if (verb === 'set' && a >= nums.length) return `Calls: there is no place ${a}. The last one is ${nums.length - 1}.`
        if (verb === 'set' && b > 999) return 'Calls: a new number goes up to 999.'
        if (verb === 'sum' && a > b) return `Calls: sum ${a} ${b} ends before it begins.`
        if (verb === 'sum' && b >= nums.length) return `Calls: there is no place ${b}. The last one is ${nums.length - 1}.`
      }
      return undefined
    },
  },
  examples: [
    { in: { nums: [3, 5, 2, 7, 1, 4, 6, 2], calls: [['sum', 2, 5], ['set', 3, 1], ['sum', 2, 5], ['sum', 0, 6]] }, out: [14, null, 8, 22], why: 'First 2 + 7 + 1 + 4 = 14. Then the 7 becomes a 1, so the same question gives 8. Places 0 to 6 make 22.' },
    { in: { nums: [10, 20, 30], calls: [['sum', 1, 1], ['set', 1, 0], ['sum', 0, 2], ['set', 1, 25], ['sum', 0, 1]] }, out: [20, null, 40, null, 35], why: 'A range may be a single place. Each `set` replaces the number, nothing is added to it.' },
    { in: { nums: [9], calls: [['set', 0, 4], ['sum', 0, 0]] }, out: [null, 4], why: 'One day, and its number was corrected before the question.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers' },
    { is: '1 to 100,000 calls', so: 'Adding up at each question can take 10 billion additions. New running totals after each correction cost just as much.' },
    { is: 'Each number between 0 and 999', so: 'No sum is larger than 99,900,000, so 32 bits are enough.' },
  ],
  hints: [
    'Adding up makes `set` quick and `sum` slow. Running totals make `sum` quick and `set` slow. Can you find something in between?',
    'Prepare the sums of whole pieces of the list. How large should the pieces be, and how many of them does one correction touch?',
    'Take pieces of different sizes: single numbers, pairs, fours, eights. How few of them do you need to put a range together?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const after = nums.map((x, i) => (i === 3 ? 1 : x))
      const draw = (say, cells, tone, span, vars = {}) => ({ say, vars, nums: { cells, tone, span: span ? { range: span } : {} } })
      yield draw('You get a list with one number per day, and then calls of two kinds.', nums, {})
      yield draw('sum 2 5 asks for places 2 to 5, both included: 2 + 7 + 1 + 4 = 14.', nums, { good: [2, 3, 4, 5] }, [2, 5], { answer: 14 })
      yield draw('set 3 1 puts a 1 at place 3. The 7 is gone. It gives nothing back.', after, { now: [3] })
      yield draw('The same question again. Now it is 2 + 1 + 1 + 4 = 8. The old 14 would be wrong.', after, { good: [2, 3, 4, 5] }, [2, 5], { answer: 8 })
      yield draw('sum 0 6 covers seven places and gives 22.', after, { good: range(0, 7) }, [0, 6], { answer: 22 })
      yield draw('Calls come in any order, up to 100,000 of them. Both kinds should be quick.', after, {})
    },
  },
  cases: [
    { name: 'First and last place', in: { nums: [4, 0, 0, 8], calls: [['sum', 0, 0], ['sum', 3, 3], ['sum', 0, 3]] } },
    { name: 'The same place corrected twice', in: { nums: [1, 2, 3, 4, 5], calls: [['set', 2, 10], ['sum', 0, 4], ['set', 2, 6], ['sum', 0, 4], ['sum', 2, 2]] } },
    { name: 'Corrected to the same number', in: { nums: [7, 7, 7], calls: [['set', 1, 7], ['sum', 0, 2], ['sum', 1, 2]] } },
    { name: 'Correction outside of the range', in: { nums: [5, 6, 7, 8], calls: [['set', 0, 50], ['set', 3, 80], ['sum', 1, 2], ['sum', 1, 3]] } },
    { name: 'All ranges of five numbers', in: { nums: [1, 20, 300, 4, 50], calls: range(0, 5).flatMap((a) => range(a, 5).map((b) => ['sum', a, b])) } },
    { name: 'Every number becomes 0', in: { nums: [3, 1, 2], calls: [['set', 0, 0], ['set', 1, 0], ['set', 2, 0], ['sum', 0, 2]] } },
    { name: 'Largest numbers', in: { nums: [999, 999, 999, 0], calls: [['sum', 0, 3], ['set', 3, 999], ['sum', 0, 3]] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const big = n > 8, top = big ? 999 : 20
    return {
      nums: r.ints(n, 0, top),
      calls: r.list(big ? n : r.int(1, 7), () => { if (r.chance(0.4)) return ['set', r.int(0, n - 1), r.int(0, top)]; const a = r.int(0, n - 1); return ['sum', a, r.int(a, n - 1)] }),
    }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => i % 1000), calls: range(0, n).map((i) => (i % 2 ? ['set', i % 3, i % 1000] : ['sum', Math.min(1, n - 1), Math.max(n - 2, Math.min(1, n - 1))])) }),

  approaches: [
    {
      id: 'add-at-each-question',
      name: 'Add up at each question',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'For q calls. A correction is one step, but a question may walk through all n numbers. Only the list itself is stored.',
      idea: 'Keep a copy of the list. `set` writes the new number into it. `sum` starts at 0 and adds every number from the first place to the last one.',
      right: 'The list always holds the numbers as they are now, so the walk adds the right ones. Nothing is prepared, so nothing can be out of date.',
      use: 'For short lists, or when corrections are frequent and questions are rare.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums: given, calls }) {
        const nums = [...given], out = []
        yield { at: 'begin', say: `Keep a copy of the ${numbers(nums.length)}. Nothing else is prepared.`, vars: {}, nums: { cells: nums } }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = nums[a]
            nums[a] = b
            out.push(null)
            yield { at: 'set', say: `set ${a} ${b}: the ${old} at place ${a} becomes ${b}. That is all there is to do.`, vars: {}, nums: { cells: nums, tone: { good: [a] }, span: {}, at: {} } }
            continue
          }
          let total = 0
          for (let i = a; i <= b; i++) {
            total += nums[i]
            yield { at: 'add', say: i === a ? `sum ${a} ${b}: begin at place ${a} with ${nums[i]}.` : `Add ${nums[i]} from place ${i}. That makes ${total}.`, vars: { first: a, last: b, total }, nums: { cells: nums, at: { i }, span: { range: [a, b] }, tone: { pair: range(a, i), now: [i] } } }
          }
          out.push(total)
          yield { at: 'answer', say: `Place ${b} was the last one. The answer is ${total}, after ${b - a + 1 === 1 ? 'one look' : `${b - a + 1} looks`} at the list.`, vars: { first: a, last: b, total }, nums: { cells: nums, at: {}, span: { range: [a, b] }, tone: { good: range(a, b + 1) } } }
        }
        return out
      },
      code: {
        python: `
class RangeSums:
    def __init__(self, nums):
        self.nums = list(nums)                          #@ begin

    def set(self, i, value):
        self.nums[i] = value                            #@ set

    def sum(self, first, last):
        total = 0
        for i in range(first, last + 1):
            total += self.nums[i]                       #@ add
        return total                                    #@ answer
`,
        js: `
class RangeSums {
  constructor(nums) {
    this.nums = [...nums];                              //@ begin
  }
  set(i, value) {
    this.nums[i] = value;                               //@ set
  }
  sum(first, last) {
    let total = 0;
    for (let i = first; i <= last; i++) {
      total += this.nums[i];                            //@ add
    }
    return total;                                       //@ answer
  }
}
`,
        java: `
class RangeSums {
  private final int[] nums;

  RangeSums(int[] nums) {
    this.nums = nums.clone();                               //@ begin
  }

  void set(int i, int value) {
    nums[i] = value;                                        //@ set
  }

  int sum(int first, int last) {
    int total = 0;
    for (int i = first; i <= last; i++) {
      total += nums[i];                                     //@ add
    }
    return total;                                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RangeSums {
  vector<int> nums;

 public:
  RangeSums(const vector<int>& nums) : nums(nums) {}        //@ begin

  void set(int i, int value) {
    nums[i] = value;                                        //@ set
  }

  int sum(int first, int last) {
    int total = 0;
    for (int i = first; i <= last; i++) {
      total += nums[i];                                     //@ add
    }
    return total;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'blocks',
      name: 'Prepare the sums of equal blocks',
      time: 'O(n + q√n)', space: 'O(n)',
      cost: 'With blocks of √n numbers there are about √n blocks. A question takes at most all of them, and fewer than two blocks of single numbers at the ends. For 100,000 numbers that is below 1,000 steps.',
      idea: [
        'Cut the list into blocks of about √n numbers and note the sum of each block.',
        'For a question walk from the first place to the last. Where a whole block lies in the range, take its sum and jump over it. Elsewhere take the single number. A correction changes the number and the sum of its one block, by the difference between new and old.',
      ],
      right: 'Every place of the range is covered once, either by itself or by the block that is jumped over. Blocks that stick out of the range are never taken. And the noted sums stay true, because each correction moves the sum of its block by just as much as the number changed.',
      use: 'Short to write and quick enough for a few hundred thousand steps. Blocks also help where no tree fits, because a block may hold anything you can prepare.',
      views: { parts: { type: 'intervals', label: 'numbers below, sums of the blocks above' } },
      *steps({ nums: given, calls }) {
        const nums = [...given], n = nums.length, out = [], width = Math.ceil(Math.sqrt(n)), blocks = []
        const lastOf = (b) => Math.min(n, (b + 1) * width)
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars: { width, ...vars }, parts: { bars: [...nums.map((x, i) => [i, i + 1, `${x}`]), ...blocks.map((x, b) => [b * width, lastOf(b), `${x}`])], row: [...nums.map(() => 1), ...blocks.map(() => 0)], tone, at: marks } })
        nums.forEach((x, i) => { const b = Math.floor(i / width); blocks[b] = (blocks[b] ?? 0) + x })
        yield draw('begin', `${n === 1 ? 'One number' : `${n} numbers`}, so blocks of ${width}. Above each block stands its sum${n % width ? ', the last block is shorter' : ''}.`, {}, { kept: blocks.map((_, b) => n + b) })
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const block = Math.floor(a / width), change = b - nums[a], old = nums[a]
            nums[a] = b
            blocks[block] += change
            out.push(null)
            yield draw('set', `set ${a} ${b}: ${old} becomes ${b}, a change of ${change}. The sum of its block changes by as much, to ${blocks[block]}.`, { change }, { good: [a], now: [n + block] })
            continue
          }
          let total = 0, i = a
          const used = []
          while (i <= b) {
            const block = Math.floor(i / width), whole = i % width === 0 && i + width - 1 <= b, was = i
            total += whole ? blocks[block] : nums[i]
            const bar = whole ? n + block : i
            i += whole ? width : 1
            yield draw(whole ? 'block' : 'single', `${was === a ? `sum ${a} ${b}: ` : ''}${whole ? `the block from place ${was} to ${i - 1} lies in the range as a whole. Take its ${blocks[block]} at once.` : `${was % width ? `place ${was} lies inside of a block` : 'the block that begins here goes too far'}. Take the single ${nums[was]}.`}`.replace(/^./, (c) => (was === a ? c : c.toUpperCase())), { i, total }, { good: used, now: [bar] }, { begins: a, ends: b + 1 })
            used.push(bar)
          }
          out.push(total)
          yield draw('answer', `${used.length === 1 ? 'One part covers' : `${used.length} parts cover`} the ${b === a ? 'range' : `${b - a + 1} places`}. The answer is ${total}.`, { total }, { good: used }, { begins: a, ends: b + 1 })
        }
        return out
      },
      code: {
        python: `
from math import ceil, sqrt


class RangeSums:
    def __init__(self, nums):
        self.nums = list(nums)                          #@ begin
        self.width = ceil(sqrt(len(nums)))              #@ begin
        self.blocks = [0] * self.width                  #@ begin
        for i, x in enumerate(nums):                    #@ begin
            self.blocks[i // self.width] += x           #@ begin

    def set(self, i, value):
        self.blocks[i // self.width] += value - self.nums[i]   #@ set
        self.nums[i] = value                            #@ set

    def sum(self, first, last):
        total, i = 0, first
        while i <= last:
            if i % self.width == 0 and i + self.width - 1 <= last:
                total += self.blocks[i // self.width]   #@ block
                i += self.width                         #@ block
            else:
                total += self.nums[i]                   #@ single
                i += 1                                  #@ single
        return total                                    #@ answer
`,
        js: `
class RangeSums {
  constructor(nums) {
    this.nums = [...nums];                              //@ begin
    this.width = Math.ceil(Math.sqrt(nums.length));     //@ begin
    this.blocks = Array(this.width).fill(0);            //@ begin
    nums.forEach((x, i) => {
      this.blocks[Math.floor(i / this.width)] += x;     //@ begin
    });
  }
  set(i, value) {
    this.blocks[Math.floor(i / this.width)] += value - this.nums[i];   //@ set
    this.nums[i] = value;                               //@ set
  }
  sum(first, last) {
    const { nums, blocks, width } = this;
    let total = 0, i = first;
    while (i <= last) {
      if (i % width === 0 && i + width - 1 <= last) {
        total += blocks[i / width];                     //@ block
        i += width;                                     //@ block
      } else {
        total += nums[i];                               //@ single
        i++;                                            //@ single
      }
    }
    return total;                                       //@ answer
  }
}
`,
        java: `
class RangeSums {
  private final int[] nums, blocks;
  private final int width;

  RangeSums(int[] nums) {
    this.nums = nums.clone();                               //@ begin
    width = (int) Math.ceil(Math.sqrt(nums.length));        //@ begin
    blocks = new int[width];                                //@ begin
    for (int i = 0; i < nums.length; i++) {                 //@ begin
      blocks[i / width] += nums[i];                         //@ begin
    }
  }

  void set(int i, int value) {
    blocks[i / width] += value - nums[i];                   //@ set
    nums[i] = value;                                        //@ set
  }

  int sum(int first, int last) {
    int total = 0, i = first;
    while (i <= last) {
      if (i % width == 0 && i + width - 1 <= last) {
        total += blocks[i / width];                         //@ block
        i += width;                                         //@ block
      } else {
        total += nums[i];                                   //@ single
        i++;                                                //@ single
      }
    }
    return total;                                           //@ answer
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

class RangeSums {
  vector<int> nums, blocks;
  int width;

 public:
  RangeSums(const vector<int>& nums) : nums(nums) {
    width = ceil(sqrt(nums.size()));                        //@ begin
    blocks.resize(width);                                   //@ begin
    for (int i = 0; i < (int)nums.size(); i++) {            //@ begin
      blocks[i / width] += nums[i];                         //@ begin
    }
  }

  void set(int i, int value) {
    blocks[i / width] += value - nums[i];                   //@ set
    nums[i] = value;                                        //@ set
  }

  int sum(int first, int last) {
    int total = 0, i = first;
    while (i <= last) {
      if (i % width == 0 && i + width - 1 <= last) {
        total += blocks[i / width];                         //@ block
        i += width;                                         //@ block
      } else {
        total += nums[i];                                   //@ single
        i++;                                                //@ single
      }
    }
    return total;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'segment-tree',
      name: 'Halves, quarters and so on in a tree',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'The tree has at most 18 levels for 100,000 numbers. A correction touches one part per level, a question takes at most two.',
      idea: [
        'Put the numbers side by side as the lowest level, filled up with zeros to 2, 4, 8, 16 … places. Above each two neighbours stands their sum, above these again, up to a single sum of everything. In one array the children of part `i` are `2 * i` and `2 * i + 1`.',
        'A correction writes the number and then goes up, adding the two children anew at each level.',
        'A question starts with the parts `lo` and `hi` at both ends of the range. If `lo` is a right child, its parent reaches too far to the left, so take `lo` alone and move on by one. The same at the other end, if `hi` is a left child. Then go up one level.',
      ],
      right: 'Between `lo` and `hi` always lies what is still missing in the answer. A part is taken alone only when its parent would stick out of the range. After that both ends fit the next level, so going up loses nothing and counts nothing twice. If both ends stand on the same part, only one of the two rules can take it, because a part is either a left or a right child.',
      use: 'When the sum is only one of many things you may be asked for. The same tree works for the smallest, the largest or the greatest common divisor of a range.',
      views: { parts: { type: 'intervals', label: 'numbers at the bottom, sums of two above' } },
      *steps({ nums, calls }) {
        let size = 1, levels = 0
        while (size < nums.length) { size *= 2; levels++ }
        const cells = Array(2 * size).fill(0), out = [], levelOf = (i) => 31 - Math.clz32(i)
        const from = (i) => (i - 2 ** levelOf(i)) * (size / 2 ** levelOf(i)), to = (i) => from(i) + size / 2 ** levelOf(i)
        const place = (i) => (to(i) - from(i) === 1 ? `place ${from(i)}` : `places ${from(i)} to ${to(i) - 1}`)
        let built = levels
        const spare = range(size + nums.length, 2 * size)
        const draw = (at, say, vars, tone = {}, marks = {}) => {
          const shown = range(1, 2 * size).filter((i) => levelOf(i) >= built), spot = (list) => list.map((i) => shown.indexOf(i)).filter((i) => i >= 0)
          return { at, say, vars, parts: { bars: shown.map((i) => [from(i), to(i), `${cells[i]}`]), row: shown.map(levelOf), tone: { gone: spot(spare), ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, spot(list)])) }, at: marks } }
        }
        nums.forEach((x, i) => { cells[size + i] = x })
        yield draw('leaves', `The ${numbers(nums.length)} form the lowest level.${size > nums.length ? ` Zeros fill it up to ${size}.` : ''}`, {})
        for (let i = size - 1; i > 0; i--) {
          cells[i] = cells[2 * i] + cells[2 * i + 1]
          if (i !== 2 ** levelOf(i)) continue
          built = levelOf(i)
          yield draw('build', i === 1 ? 'The last two sums make the sum of the whole list. It is the top of the tree.' : `Above each two neighbours stands their sum. These parts cover ${size / 2 ** levelOf(i)} places each.`, {}, { good: range(i, 2 * i) })
        }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = a + size
            const old = cells[i], seen = [i]
            cells[i] = b
            yield draw('set', `set ${a} ${b}: at place ${a} the ${old} becomes ${b}.`, { i }, { now: [i] })
            while (i > 1) {
              i = i >> 1
              cells[i] = cells[2 * i] + cells[2 * i + 1]
              yield draw('up', `Go up. This part covers ${place(i)}. Its children give ${cells[2 * i]} + ${cells[2 * i + 1]} = ${cells[i]}.`, { i }, { kept: seen, pair: [2 * i, 2 * i + 1], now: [i] })
              seen.push(i)
            }
            out.push(null)
            continue
          }
          let lo = a + size, hi = b + size, total = 0
          const used = [], marks = { begins: a, ends: b + 1 }
          yield draw('ends', `sum ${a} ${b}: ${a === b ? 'both ends stand at the same number' : 'stand at the numbers at both ends'}.`, { lo, hi, total }, { now: [lo, hi] }, marks)
          while (lo <= hi) {
            let taken = false
            if (lo % 2 === 1) {
              total += cells[lo]; used.push(lo); taken = true
              yield draw('left', lo === 1 ? `Both ends are at the top, which covers the whole list. Take its ${cells[1]}.` : `The left end is a right child, its parent would reach out of the range. Take ${cells[lo]} for ${place(lo)}.`, { lo, hi, total }, { good: used, now: [lo] }, marks)
              lo++
            }
            if (hi % 2 === 0) {
              total += cells[hi]; used.push(hi); taken = true
              yield draw('right', `The right end is a left child, its parent would reach too far. Take ${cells[hi]} for ${place(hi)}.`, { lo, hi, total }, { good: used, now: [hi] }, marks)
              hi--
            }
            lo = lo >> 1; hi = hi >> 1
            if (lo <= hi) yield draw('level', taken ? `Go up one level. What is still missing lies between both ends.` : `Neither end sticks out, the parents cover the same places. Go up one level.`, { lo, hi, total }, { good: used, now: [lo, hi] }, marks)
          }
          out.push(total)
          yield draw('answer', `The ends have passed each other, nothing is missing. ${used.length === 1 ? 'One part makes' : `${used.length} parts make`} the answer ${total}.`, { total }, { good: used }, marks)
        }
        return out
      },
      code: {
        python: `
class RangeSums:
    def __init__(self, nums):
        self.size = 1
        while self.size < len(nums):
            self.size *= 2
        self.cells = [0] * (2 * self.size)
        self.cells[self.size:self.size + len(nums)] = nums   #@ leaves
        for i in range(self.size - 1, 0, -1):
            self.cells[i] = self.cells[2 * i] + self.cells[2 * i + 1]   #@ build

    def set(self, i, value):
        i += self.size
        self.cells[i] = value                           #@ set
        while i > 1:
            i //= 2                                     #@ up
            self.cells[i] = self.cells[2 * i] + self.cells[2 * i + 1]   #@ up

    def sum(self, first, last):
        lo, hi, total = first + self.size, last + self.size, 0   #@ ends
        while lo <= hi:
            if lo % 2 == 1:
                total += self.cells[lo]                 #@ left
                lo += 1                                 #@ left
            if hi % 2 == 0:
                total += self.cells[hi]                 #@ right
                hi -= 1                                 #@ right
            lo, hi = lo // 2, hi // 2                   #@ level
        return total                                    #@ answer
`,
        js: `
class RangeSums {
  constructor(nums) {
    this.size = 1;
    while (this.size < nums.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(0);
    nums.forEach((x, i) => { this.cells[this.size + i] = x; });   //@ leaves
    for (let i = this.size - 1; i > 0; i--) {
      this.cells[i] = this.cells[2 * i] + this.cells[2 * i + 1];   //@ build
    }
  }
  set(i, value) {
    i += this.size;
    this.cells[i] = value;                              //@ set
    while (i > 1) {
      i = i >> 1;                                       //@ up
      this.cells[i] = this.cells[2 * i] + this.cells[2 * i + 1];   //@ up
    }
  }
  sum(first, last) {
    let lo = first + this.size, hi = last + this.size, total = 0;   //@ ends
    while (lo <= hi) {
      if (lo % 2 === 1) total += this.cells[lo++];      //@ left
      if (hi % 2 === 0) total += this.cells[hi--];      //@ right
      lo = lo >> 1;                                     //@ level
      hi = hi >> 1;                                     //@ level
    }
    return total;                                       //@ answer
  }
}
`,
        java: `
class RangeSums {
  private final int size;
  private final int[] cells;

  RangeSums(int[] nums) {
    int width = 1;
    while (width < nums.length) width *= 2;
    size = width;
    cells = new int[2 * size];
    System.arraycopy(nums, 0, cells, size, nums.length);    //@ leaves
    for (int i = size - 1; i > 0; i--) {
      cells[i] = cells[2 * i] + cells[2 * i + 1];           //@ build
    }
  }

  void set(int i, int value) {
    i += size;
    cells[i] = value;                                       //@ set
    while (i > 1) {
      i /= 2;                                               //@ up
      cells[i] = cells[2 * i] + cells[2 * i + 1];           //@ up
    }
  }

  int sum(int first, int last) {
    int lo = first + size, hi = last + size, total = 0;     //@ ends
    while (lo <= hi) {
      if (lo % 2 == 1) total += cells[lo++];                //@ left
      if (hi % 2 == 0) total += cells[hi--];                //@ right
      lo /= 2;                                              //@ level
      hi /= 2;                                              //@ level
    }
    return total;                                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RangeSums {
  int size = 1;
  vector<int> cells;

 public:
  RangeSums(const vector<int>& nums) {
    while (size < (int)nums.size()) size *= 2;
    cells.resize(2 * size);
    for (int i = 0; i < (int)nums.size(); i++) cells[size + i] = nums[i];   //@ leaves
    for (int i = size - 1; i > 0; i--) {
      cells[i] = cells[2 * i] + cells[2 * i + 1];           //@ build
    }
  }

  void set(int i, int value) {
    i += size;
    cells[i] = value;                                       //@ set
    while (i > 1) {
      i /= 2;                                               //@ up
      cells[i] = cells[2 * i] + cells[2 * i + 1];           //@ up
    }
  }

  int sum(int first, int last) {
    int lo = first + size, hi = last + size, total = 0;     //@ ends
    while (lo <= hi) {
      if (lo % 2 == 1) total += cells[lo++];                //@ left
      if (hi % 2 == 0) total += cells[hi--];                //@ right
      lo /= 2;                                              //@ level
      hi /= 2;                                              //@ level
    }
    return total;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'fenwick-tree',
      name: 'Cells that cover 1, 2, 4, 8 numbers',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'The walks go over the ones of a number in base two, and a number up to 100,000 has at most 17 digits there. One array with n + 1 places is all it needs.',
      idea: [
        'Count the numbers from 1. Cell `i` holds the sum of the last few numbers up to the i-th, and how many that is stands in `i` itself: the value of its lowest one in base two. 6 is 110, its lowest one is worth 2, so cell 6 covers two numbers, the 5th and the 6th.',
        'The sum of the first 6 numbers: take cell 6, take away its lowest one, take cell 4, take away its lowest one, and you are at 0. A range is the sum up to its end minus the sum up to its beginning.',
        'After a correction every cell that covers the place changes by the difference. You find them by adding the lowest one again and again.',
      ],
      right: 'Cell `i` covers what lies between `i` without its lowest one and `i`. So the walk down goes from the end of one cell to where the next one ends, without a gap and without overlap, until 0. On the way up, each step goes to the next larger cell that covers the place, and the cells jumped over begin after it.',
      use: 'When sums are asked for and memory or typing counts. It needs a subtraction for the lower end, so it does not work for the smallest number of a range.',
      views: { parts: { type: 'intervals', label: 'numbers at the bottom, cells above them' } },
      *steps({ nums: given, calls }) {
        const nums = [...given], n = nums.length, cells = [0, ...nums], out = []
        const top = Math.floor(Math.log2(n)), rowOf = (i) => top - Math.log2(lowest(i)), bar = (i) => n + i - 1
        const cover = (i) => (lowest(i) === 1 ? `number ${i}` : `numbers ${i - lowest(i) + 1} to ${i}`)
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, parts: { bars: [...nums.map((x, i) => [i, i + 1, `${x}`]), ...range(1, n + 1).map((i) => [i - lowest(i), i, `${cells[i]}`])], row: [...nums.map(() => top + 1), ...range(1, n + 1).map(rowOf)], tone, at: marks } })
        for (let i = 1; i <= n; i++) {
          const above = i + lowest(i)
          if (above <= n) cells[above] += cells[i]
          yield draw('build', `${i} is ${i.toString(2)} in base two, its lowest one is worth ${lowest(i)}. So cell ${i} covers ${cover(i)}, together ${cells[i]}.${above <= n ? ` Pass this on to cell ${above}.` : ''}`, { i }, { kept: range(1, i).map(bar), good: [bar(i)], ...(above <= n ? { now: [bar(above)] } : {}) })
        }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const change = b - nums[a], old = nums[a], seen = []
            nums[a] = b
            yield draw('change', `set ${a} ${b}: ${old} becomes ${b}, a change of ${change}. It is number ${a + 1}, so begin at cell ${a + 1}.`, { change }, { now: [a] })
            for (let i = a + 1; i <= n; i += lowest(i)) {
              cells[i] += change
              const next = i + lowest(i)
              yield draw('up', `Cell ${i} covers ${cover(i)}. It changes by ${change} to ${cells[i]}. ${next <= n ? `${i} + ${lowest(i)} is ${next}, the next cell.` : `${i} + ${lowest(i)} is beyond the last cell, so stop.`}`, { change, i }, { kept: seen, pair: [a], now: [bar(i)] })
              seen.push(bar(i))
            }
            out.push(null)
            continue
          }
          const plus = [], minus = [], marks = { begins: a, ends: b + 1 }
          const walk = function* (count, used, minusSign) {
            let total = 0
            for (let i = count; i > 0; i -= lowest(i)) {
              total += cells[i]
              const rest = i - lowest(i)
              yield draw('down', `${i === count ? `${minusSign ? 'Before the range:' : `sum ${a} ${b}:`} the first ${count === 1 ? 'number' : `${count} numbers`}. ` : ''}Cell ${i} gives ${cells[i]} for ${cover(i)}. ${i} − ${lowest(i)} is ${rest}${rest ? '' : ', done'}.`, { count: i, total }, { good: plus, bad: minus, now: [bar(i)] }, marks)
              used.push(bar(i))
            }
            return total
          }
          const upTo = yield* walk(b + 1, plus, false), before = yield* walk(a, minus, true)
          out.push(upTo - before)
          yield draw('answer', a ? `Take away what comes before place ${a}: ${upTo} − ${before} = ${upTo - before}. That is the answer.` : `Nothing comes before place 0, so nothing is taken away. The answer is ${upTo}.`, { total: upTo - before }, { good: plus, bad: minus }, marks)
        }
        return out
      },
      code: {
        python: `
class RangeSums:
    def __init__(self, nums):
        self.nums = list(nums)
        self.cells = [0] + self.nums
        for i in range(1, len(self.cells)):             #@ build
            above = i + (i & -i)                        #@ build
            if above < len(self.cells):                 #@ build
                self.cells[above] += self.cells[i]      #@ build

    def set(self, i, value):
        change = value - self.nums[i]                   #@ change
        self.nums[i] = value                            #@ change
        i += 1
        while i < len(self.cells):
            self.cells[i] += change                     #@ up
            i += i & -i                                 #@ up

    def sum(self, first, last):
        return self.start(last + 1) - self.start(first)   #@ answer

    def start(self, count):
        total = 0
        while count > 0:
            total += self.cells[count]                  #@ down
            count -= count & -count                     #@ down
        return total
`,
        js: `
class RangeSums {
  constructor(nums) {
    this.nums = [...nums];
    this.cells = [0, ...nums];
    for (let i = 1; i < this.cells.length; i++) {       //@ build
      const above = i + (i & -i);                       //@ build
      if (above < this.cells.length) this.cells[above] += this.cells[i];   //@ build
    }
  }
  set(i, value) {
    const change = value - this.nums[i];                //@ change
    this.nums[i] = value;                               //@ change
    for (let c = i + 1; c < this.cells.length; c += c & -c) {   //@ up
      this.cells[c] += change;                          //@ up
    }
  }
  sum(first, last) {
    return this.start(last + 1) - this.start(first);    //@ answer
  }
  start(count) {
    let total = 0;
    while (count > 0) {
      total += this.cells[count];                       //@ down
      count -= count & -count;                          //@ down
    }
    return total;
  }
}
`,
        java: `
class RangeSums {
  private final int[] nums, cells;

  RangeSums(int[] nums) {
    this.nums = nums.clone();
    cells = new int[nums.length + 1];
    for (int i = 1; i < cells.length; i++) {                //@ build
      cells[i] += nums[i - 1];                              //@ build
      int above = i + (i & -i);                             //@ build
      if (above < cells.length) cells[above] += cells[i];   //@ build
    }
  }

  void set(int i, int value) {
    int change = value - nums[i];                           //@ change
    nums[i] = value;                                        //@ change
    for (int c = i + 1; c < cells.length; c += c & -c) {    //@ up
      cells[c] += change;                                   //@ up
    }
  }

  int sum(int first, int last) {
    return start(last + 1) - start(first);                  //@ answer
  }

  private int start(int count) {
    int total = 0;
    while (count > 0) {
      total += cells[count];                                //@ down
      count -= count & -count;                              //@ down
    }
    return total;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RangeSums {
  vector<int> nums, cells;

  int start(int count) {
    int total = 0;
    while (count > 0) {
      total += cells[count];                                //@ down
      count -= count & -count;                              //@ down
    }
    return total;
  }

 public:
  RangeSums(const vector<int>& nums) : nums(nums), cells(nums.size() + 1) {
    for (int i = 1; i < (int)cells.size(); i++) {           //@ build
      cells[i] += nums[i - 1];                              //@ build
      int above = i + (i & -i);                             //@ build
      if (above < (int)cells.size()) cells[above] += cells[i];   //@ build
    }
  }

  void set(int i, int value) {
    int change = value - nums[i];                           //@ change
    nums[i] = value;                                        //@ change
    for (int c = i + 1; c < (int)cells.size(); c += c & -c) {   //@ up
      cells[c] += change;                                   //@ up
    }
  }

  int sum(int first, int last) {
    return start(last + 1) - start(first);                  //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the last place of the range',
      js: `
class RangeSums {
  constructor(nums) { this.nums = [...nums]; }
  set(i, value) { this.nums[i] = value; }
  sum(first, last) { return this.nums.slice(first, last).reduce((a, b) => a + b, 0); }
}
`,
    },
    {
      name: 'Prepares running totals once and forgets to correct them',
      js: `
class RangeSums {
  constructor(nums) {
    this.nums = [...nums];
    this.totals = [0];
    for (const x of nums) this.totals.push(this.totals.at(-1) + x);
  }
  set(i, value) { this.nums[i] = value; }
  sum(first, last) { return this.totals[last + 1] - this.totals[first]; }
}
`,
    },
    {
      name: 'Adds the new number on top of the old one',
      js: `
class RangeSums {
  constructor(nums) {
    this.cells = Array(nums.length + 1).fill(0);
    nums.forEach((x, i) => this.set(i, x));
  }
  set(i, value) { for (let c = i + 1; c < this.cells.length; c += c & -c) this.cells[c] += value; }
  start(count) { let total = 0; for (; count > 0; count -= count & -count) total += this.cells[count]; return total; }
  sum(first, last) { return this.start(last + 1) - this.start(first); }
}
`,
    },
    {
      name: 'Takes away the first number of the range as well',
      js: `
class RangeSums {
  constructor(nums) { this.nums = [...nums]; }
  set(i, value) { this.nums[i] = value; }
  sum(first, last) {
    const start = (count) => this.nums.slice(0, count).reduce((a, b) => a + b, 0);
    return start(last + 1) - start(first + 1);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the new number instead of the difference', text: 'The cells already contain the old number. What has to be added is new minus old. This also means that you have to remember the old one.', wrong: 'Adds the new number on top of the old one', shows: { nums: [5, 5], calls: [['set', 0, 8], ['sum', 0, 1]] } },
    { title: 'Stopping before the last place', text: 'Both ends belong to the range. In terms of beginnings that is the first `last + 1` numbers, because places are counted from 0.', wrong: 'Leaves out the last place of the range', shows: { nums: [1, 2, 3], calls: [['sum', 0, 2]] } },
    { title: 'Taking away too much at the lower end', text: 'Only what comes before the range may go. Those are the first `first` numbers, not `first + 1`.', wrong: 'Takes away the first number of the range as well', shows: { nums: [1, 2, 3], calls: [['sum', 1, 2]] } },
    { title: 'Using totals that are out of date', text: 'One correction changes all running totals behind it. If they are not all renewed, later answers still contain the old number.', wrong: 'Prepares running totals once and forgets to correct them', shows: { nums: [4, 4], calls: [['set', 0, 1], ['sum', 0, 1]] } },
    { title: 'Starting a Fenwick tree at cell 0', text: '0 has no lowest one, so adding it changes nothing and the loop never ends. Count the numbers from 1.' },
  ],
  questions: [
    { q: 'Fenwick tree or segment tree?', a: 'For sums the Fenwick tree: half the memory and a few lines. As soon as you cannot subtract, as with the smallest number of a range, or want to change whole ranges in more complicated ways, take the segment tree.' },
    { q: 'What does `i & -i` do?', a: 'It keeps only the lowest one of a number in base two. In the usual way of storing negative numbers, −i has the same digits as i up to and including the lowest one, and the opposite digits before it. The “and” leaves just that one.' },
    { q: 'How is a Fenwick tree related to a segment tree?', a: 'It is a segment tree without the right halves. The sum of a right half is the sum of the parent minus the left half, so it need not be stored.' },
    { q: 'Why not use running totals?', a: 'They are the best choice as long as nothing changes. But a new number at the beginning changes every total behind it, and with many corrections that takes as long as adding up each time.' },
    { q: 'Can the tree be built faster than by n insertions?', a: 'Yes. n insertions cost n log n. Going through the cells once and passing each sum on to the next larger cell takes only n steps, as in the code above.' },
  ],
}
