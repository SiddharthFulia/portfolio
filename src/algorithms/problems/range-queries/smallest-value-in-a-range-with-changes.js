const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const show = (x) => (x === Infinity ? '' : `${x}`)

export default {
  rank: 171,
  title: 'Smallest value in a range with changes',
  known: ['range minimum query', 'segment tree'],
  also: ['RMQ with updates', 'dynamic range minimum', 'range min query mutable'],
  level: 'medium',
  tags: ['segment tree', 'square root blocks', 'recursion', 'design'],
  topics: ['segment-trees', 'divide-conquer'],
  about: 'Find the lowest number between two places of a list again and again, while the numbers in it change.',

  task: [
    'Along a mountain road there are stations that measure the temperature. Station `i` reports `nums[i]` degrees. Again and again a station sends a new value, and drivers ask for the coldest spot on their part of the road.',
    'Write a class `RangeMinimum` that starts with the list `nums`. With `set(i, value)` station `i` reports a new value, the old one is forgotten. `min(first, last)` gives the lowest value among the stations `first` to `last`, these two included. The first station is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'RangeMinimum',
    takes: {
      nums: { type: 'int[]', label: 'Degrees at each station', min: -99, max: 99, least: 1, upTo: 100000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -99, max: 99999, least: 1, upTo: 100000, most: 8 },
    },
    does: { set: { takes: { i: 'int', value: 'int' } }, min: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ nums, calls }) {
      for (const [verb, a, b] of calls) {
        if (a < 0 || a >= nums.length || (verb === 'min' && b >= nums.length)) return `Calls: the places go from 0 to ${nums.length - 1}.`
        if (verb === 'set' && b > 99) return 'Calls: a new number goes from -99 to 99.'
        if (verb === 'min' && a > b) return `Calls: min ${a} ${b} ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { nums: [7, 4, 9, 6, 12, 5, 8, 3], calls: [['min', 2, 5], ['set', 5, 11], ['min', 2, 5], ['min', 0, 6]] }, out: [5, null, 6, 4], why: 'Among 9, 6, 12, 5 the smallest is 5. When it rises to 11, the 6 is next. The 3 at the end is never asked for.' },
    { in: { nums: [2, -8, 0, -1], calls: [['min', 2, 3], ['set', 2, -20], ['min', 0, 3], ['min', 0, 0]] }, out: [-1, null, -20, 2], why: 'The −8 lies outside of the first range. Values may be below zero, and a range may be one place.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers' },
    { is: '1 to 100,000 calls', so: 'Searching the range at each question can mean 10 billion looks at a number.' },
    { is: 'Each number between -99 and 99', so: 'Every value can be the smallest, also a positive one. Do not begin the search with 0.' },
  ],
  hints: [
    'With sums a range could be the difference of two beginnings. Try it with minimums on 1, 5, 7. Why does the beginning not help you?',
    'Prepare the smallest number of whole pieces. When the smallest number of a piece rises, what do you have to look at to find the new one?',
    'Let each piece consist of two halves whose smallest numbers you know. Then one comparison is enough to find its own.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const after = nums.map((x, i) => (i === 5 ? 11 : x))
      const draw = (say, cells, tone, span, vars = {}) => ({ say, vars, nums: { cells, tone, span: span ? { range: span } : {} } })
      yield draw('You get one temperature per station, and then calls of two kinds.', nums, {})
      yield draw('min 2 5 asks for the smallest number from place 2 to 5. It is 5.', nums, { pair: [2, 3, 4], good: [5] }, [2, 5], { answer: 5 })
      yield draw('The 3 is smaller, but it lies outside of the range. So does the 4.', nums, { bad: [1, 7] }, [2, 5], { answer: 5 })
      yield draw('set 5 11 replaces the 5. The smallest number may also rise.', after, { now: [5] })
      yield draw('The same question now has the answer 6.', after, { pair: [2, 4, 5], good: [3] }, [2, 5], { answer: 6 })
      yield draw('From place 0 to 6 it is 4. Asked for is the number, not its place.', after, { pair: [0, 2, 3, 4, 5, 6], good: [1] }, [0, 6], { answer: 4 })
    },
  },
  cases: [
    { name: 'One number', in: { nums: [42], calls: [['min', 0, 0], ['set', 0, -7], ['min', 0, 0]] } },
    { name: 'The smallest rises, then falls again', in: { nums: [5, 1, 6, 4], calls: [['set', 1, 9], ['min', 0, 3], ['set', 1, 2], ['min', 0, 3]] } },
    { name: 'The smallest twice, one of them rises', in: { nums: [3, 8, 3, 9], calls: [['set', 0, 10], ['min', 0, 3], ['min', 0, 1]] } },
    { name: 'Smallest at both ends of the range', in: { nums: [9, 2, 7, 7, 1, 9], calls: [['min', 1, 3], ['min', 2, 4], ['min', 1, 4]] } },
    { name: 'All ranges of five numbers', in: { nums: [30, 10, 50, 20, 40], calls: range(0, 5).flatMap((a) => range(a, 5).map((b) => ['min', a, b])) } },
    { name: 'All equal', in: { nums: [6, 6, 6, 6, 6], calls: [['min', 0, 4], ['set', 3, 7], ['min', 3, 3], ['min', 2, 4]] } },
    { name: 'Lowest and highest value', in: { nums: [99, 99, -99], calls: [['min', 0, 1], ['min', 0, 2], ['set', 2, 99], ['min', 0, 2]] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const big = n > 8, low = big ? -99 : -9, high = big ? 99 : 20
    return {
      nums: r.ints(n, low, high),
      calls: r.list(big ? n : r.int(1, 7), () => { if (r.chance(0.4)) return ['set', r.int(0, n - 1), r.int(low, high)]; const a = r.int(0, n - 1); return ['min', a, r.int(a, n - 1)] }),
    }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => 90 - (i % 100)), calls: range(0, n).map((i) => (i % 2 ? ['set', i % 3, i % 90] : ['min', Math.min(1, n - 1), Math.max(n - 2, Math.min(1, n - 1))])) }),

  approaches: [
    {
      id: 'search-the-range',
      name: 'Search the range at each question',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: a new number is written down in one step, but each question may look at the whole list again.',
      idea: 'Keep the list. For a question take the number at the first place as the smallest so far, go on to the last place, and replace it whenever a smaller one comes.',
      right: 'After each step the noted number is the smallest of all places seen so far. At the last place that is the whole range.',
      use: 'If there are few questions, or if the ranges are short anyway.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums: given, calls }) {
        const nums = [...given], out = []
        yield { at: 'begin', say: `Keep the list as it is. ${nums.length === 1 ? 'It has one number' : `It has ${nums.length} numbers`}.`, vars: {}, nums: { cells: nums } }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = nums[a]
            nums[a] = b
            out.push(null)
            yield { at: 'set', say: `set ${a} ${b}: replace the ${old} at place ${a} by ${b}.`, vars: {}, nums: { cells: nums, tone: { now: [a] }, span: {}, at: {} } }
            continue
          }
          let best = a
          yield { at: 'first', say: `min ${a} ${b}: begin with the ${nums[a]} at place ${a}. It is the smallest so far.`, vars: { least: nums[a] }, nums: { cells: nums, at: { i: a }, span: { range: [a, b] }, tone: { good: [a] } } }
          for (let i = a + 1; i <= b; i++) {
            const old = nums[best], less = nums[i] < old
            if (less) best = i
            yield { at: 'look', say: less ? `${nums[i]} is smaller than ${old}. Note it.` : `${nums[i]} is not smaller than ${old}.`, vars: { least: nums[best] }, nums: { cells: nums, at: { i }, span: { range: [a, b] }, tone: { gone: range(a, i).filter((j) => j !== best), now: [i], good: [best] } } }
          }
          out.push(nums[best])
          yield { at: 'answer', say: `The range is at its end. The answer is ${nums[best]}.`, vars: { least: nums[best] }, nums: { cells: nums, at: {}, span: { range: [a, b] }, tone: { good: [best] } } }
        }
        return out
      },
      code: {
        python: `
class RangeMinimum:
    def __init__(self, nums):
        self.nums = list(nums)                          #@ begin

    def set(self, i, value):
        self.nums[i] = value                            #@ set

    def min(self, first, last):
        least = self.nums[first]                        #@ first
        for i in range(first + 1, last + 1):
            if self.nums[i] < least:                    #@ look
                least = self.nums[i]                    #@ look
        return least                                    #@ answer
`,
        js: `
class RangeMinimum {
  constructor(nums) {
    this.nums = [...nums];                              //@ begin
  }
  set(i, value) {
    this.nums[i] = value;                               //@ set
  }
  min(first, last) {
    let least = this.nums[first];                       //@ first
    for (let i = first + 1; i <= last; i++) {
      if (this.nums[i] < least) least = this.nums[i];   //@ look
    }
    return least;                                       //@ answer
  }
}
`,
        java: `
class RangeMinimum {
  private final int[] nums;

  RangeMinimum(int[] nums) {
    this.nums = nums.clone();                               //@ begin
  }

  void set(int i, int value) {
    nums[i] = value;                                        //@ set
  }

  int min(int first, int last) {
    int least = nums[first];                                //@ first
    for (int i = first + 1; i <= last; i++) {
      if (nums[i] < least) least = nums[i];                 //@ look
    }
    return least;                                           //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class RangeMinimum {
  vector<int> nums;

 public:
  RangeMinimum(const vector<int>& nums) : nums(nums) {}     //@ begin

  void set(int i, int value) {
    nums[i] = value;                                        //@ set
  }

  int min(int first, int last) {
    int least = nums[first];                                //@ first
    for (int i = first + 1; i <= last; i++) {
      if (nums[i] < least) least = nums[i];                 //@ look
    }
    return least;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'blocks',
      name: 'Note the smallest number of each block',
      time: 'O(n + q√n)', space: 'O(n)',
      cost: 'There are about √n blocks with √n numbers each. A new number means looking through its block once. A question looks at whole blocks and at single numbers near its two ends.',
      idea: [
        'Cut the list into blocks of about √n numbers. Above each block note its smallest number.',
        'A question takes the notes of all blocks that lie in the range as a whole, and looks at the single numbers left over at both ends.',
        'After a change look through the block again. The old note does not tell you which number comes next when the smallest one has risen.',
      ],
      right: 'The smallest number of a range is the smallest of the smallest numbers of its parts, whichever way you cut it. The parts chosen here cover the range and nothing else. A note only depends on the numbers of its block, so after a change this one note has to be renewed and no other.',
      use: 'When you want something short that is quick enough, or when a block has to hold more than a tree could join.',
      views: { parts: { type: 'intervals', label: 'numbers below, smallest of each block above' } },
      *steps({ nums: given, calls }) {
        const nums = [...given], n = nums.length, out = [], width = Math.ceil(Math.sqrt(n)), count = Math.ceil(n / width)
        const endOf = (b) => Math.min(n, (b + 1) * width), least = (b) => Math.min(...nums.slice(b * width, endOf(b)))
        const notes = range(0, count).map(least)
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, parts: { bars: [...nums.map((x, i) => [i, i + 1, `${x}`]), ...notes.map((x, b) => [b * width, endOf(b), `${x}`])], row: [...nums.map(() => 1), ...notes.map(() => 0)], tone, at: marks } })
        yield draw('begin', `Blocks of ${width}, and above each one its smallest number.`, { width }, { kept: notes.map((_, b) => n + b) })
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const block = Math.floor(a / width), before = notes[block], old = nums[a]
            nums[a] = b
            yield draw('set', `set ${a} ${b}: the ${old} at place ${a} becomes ${b}. The note above its block may be wrong now.`, { width }, { now: [a], bad: [n + block] })
            notes[block] = least(block)
            out.push(null)
            yield draw('renew', `Look through the block again: ${nums.slice(block * width, endOf(block)).join(', ')}. The smallest is ${notes[block]}${notes[block] === before ? ', as before' : ''}.`, { width }, { pair: range(block * width, endOf(block)), good: [n + block] })
            continue
          }
          let best = Infinity, i = a
          const used = [], marks = { begins: a, ends: b + 1 }
          while (i <= b) {
            const block = Math.floor(i / width), whole = i % width === 0 && i + width - 1 <= b, x = whole ? notes[block] : nums[i], was = i, bar = whole ? n + block : i
            const less = x < best, old = best
            if (less) best = x
            i += whole ? width : 1
            yield draw(whole ? 'block' : 'single', `${was === a ? `min ${a} ${b}: ` : ''}${whole ? `places ${was} to ${i - 1} are a whole block, its note says ${x}` : `place ${was} is looked at alone, it holds ${x}`}. ${old === Infinity ? 'That is the smallest so far.' : less ? `Smaller than ${old}.` : `Not smaller than ${old}.`}`.replace(/^./, (c) => (was === a ? c : c.toUpperCase())), { i, least: best }, { good: used, now: [bar] }, marks)
            used.push(bar)
          }
          out.push(best)
          yield draw('answer', `${used.length === 1 ? 'One look was' : `${used.length} looks were`} enough for ${b === a ? 'one place' : `${b - a + 1} places`}. The answer is ${best}.`, { least: best }, { good: used }, marks)
        }
        return out
      },
      code: {
        python: `
from math import ceil, sqrt


class RangeMinimum:
    def __init__(self, nums):
        self.nums = list(nums)                          #@ begin
        self.width = ceil(sqrt(len(nums)))              #@ begin
        self.notes = [min(nums[i:i + self.width])       #@ begin
                      for i in range(0, len(nums), self.width)]   #@ begin

    def set(self, i, value):
        self.nums[i] = value                            #@ set
        block = i // self.width                         #@ renew
        start = block * self.width                      #@ renew
        self.notes[block] = min(self.nums[start:start + self.width])   #@ renew

    def min(self, first, last):
        least, i = float("inf"), first
        while i <= last:
            if i % self.width == 0 and i + self.width - 1 <= last:
                least = min(least, self.notes[i // self.width])   #@ block
                i += self.width                         #@ block
            else:
                least = min(least, self.nums[i])        #@ single
                i += 1                                  #@ single
        return least                                    #@ answer
`,
        js: `
class RangeMinimum {
  constructor(nums) {
    this.nums = [...nums];                              //@ begin
    this.width = Math.ceil(Math.sqrt(nums.length));     //@ begin
    this.notes = [];                                    //@ begin
    for (let i = 0; i < nums.length; i += this.width) this.renew(i / this.width);   //@ begin
  }
  renew(block) {
    const start = block * this.width;                   //@ renew
    this.notes[block] = Math.min(...this.nums.slice(start, start + this.width));   //@ renew
  }
  set(i, value) {
    this.nums[i] = value;                               //@ set
    this.renew(Math.floor(i / this.width));             //@ renew
  }
  min(first, last) {
    const { nums, notes, width } = this;
    let least = Infinity, i = first;
    while (i <= last) {
      if (i % width === 0 && i + width - 1 <= last) {
        if (notes[i / width] < least) least = notes[i / width];   //@ block
        i += width;                                     //@ block
      } else {
        if (nums[i] < least) least = nums[i];           //@ single
        i++;                                            //@ single
      }
    }
    return least;                                       //@ answer
  }
}
`,
        java: `
class RangeMinimum {
  private final int[] nums, notes;
  private final int width;

  RangeMinimum(int[] nums) {
    this.nums = nums.clone();                               //@ begin
    width = (int) Math.ceil(Math.sqrt(nums.length));        //@ begin
    notes = new int[width];                                 //@ begin
    for (int block = 0; block * width < nums.length; block++) renew(block);   //@ begin
  }

  private void renew(int block) {
    int start = block * width, end = Math.min(start + width, nums.length);   //@ renew
    notes[block] = nums[start];                             //@ renew
    for (int i = start; i < end; i++) notes[block] = Math.min(notes[block], nums[i]);   //@ renew
  }

  void set(int i, int value) {
    nums[i] = value;                                        //@ set
    renew(i / width);                                       //@ renew
  }

  int min(int first, int last) {
    int least = Integer.MAX_VALUE, i = first;
    while (i <= last) {
      if (i % width == 0 && i + width - 1 <= last) {
        least = Math.min(least, notes[i / width]);          //@ block
        i += width;                                         //@ block
      } else {
        least = Math.min(least, nums[i]);                   //@ single
        i++;                                                //@ single
      }
    }
    return least;                                           //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cmath>
#include <vector>
using namespace std;

class RangeMinimum {
  vector<int> nums, notes;
  int width;

  void renew(int block) {
    int start = block * width, end = std::min(start + width, (int)nums.size());   //@ renew
    notes[block] = *min_element(nums.begin() + start, nums.begin() + end);        //@ renew
  }

 public:
  RangeMinimum(const vector<int>& nums) : nums(nums) {
    width = ceil(sqrt(nums.size()));                        //@ begin
    notes.resize(width);                                    //@ begin
    for (int block = 0; block * width < (int)nums.size(); block++) renew(block);   //@ begin
  }

  void set(int i, int value) {
    nums[i] = value;                                        //@ set
    renew(i / width);                                       //@ renew
  }

  int min(int first, int last) {
    int least = INT_MAX, i = first;
    while (i <= last) {
      if (i % width == 0 && i + width - 1 <= last) {
        least = std::min(least, notes[i / width]);          //@ block
        i += width;                                         //@ block
      } else {
        least = std::min(least, nums[i]);                   //@ single
        i++;                                                //@ single
      }
    }
    return least;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'segment-tree',
      name: 'Ask the two halves of a tree',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'A new number is compared once per level on the way up. A question opens at most four parts per level, and there are at most 18 levels for 100,000 numbers.',
      idea: [
        'Build a tree over the list. The top stands for all places, its two children for the halves, and so on down to single places. Every part keeps its smallest number, which is the smaller one of its two children.',
        'A question begins at the top. If a part lies outside of the range, it has nothing to say. If it lies inside as a whole, its number is taken as it is. Otherwise both halves are asked, and the smaller answer counts.',
        'A new number goes into its single place. On the way up each part compares its two children again.',
      ],
      right: 'A part that sticks out of the range is cut until each piece lies either inside or outside. The pieces inside cover the range exactly. On each level only the two parts at the ends of the range can stick out, so only those are cut further. After a change nothing is guessed: the children are right, so the comparison makes their parent right.',
      use: 'The standard answer when values change and nothing can be subtracted: smallest, largest, greatest common divisor, the longest run of equal values.',
      views: { parts: { type: 'intervals', label: 'numbers at the bottom, the smaller of two above' } },
      *steps({ nums, calls }) {
        let size = 1
        while (size < nums.length) size *= 2
        const cells = Array(2 * size).fill(Infinity), out = [], levelOf = (i) => 31 - Math.clz32(i)
        const wide = (i) => size / 2 ** levelOf(i), from = (i) => (i - 2 ** levelOf(i)) * wide(i)
        const name = (i) => (wide(i) === 1 ? `Place ${from(i)}` : `Places ${from(i)} to ${from(i) + wide(i) - 1}`)
        let built = levelOf(size)
        const spare = range(1, 2 * size).filter((i) => from(i) >= nums.length)
        const draw = (at, say, vars, tone = {}, marks = {}) => {
          const shown = range(1, 2 * size).filter((i) => levelOf(i) >= built), spot = (list) => list.map((i) => shown.indexOf(i)).filter((i) => i >= 0)
          return { at, say, vars, parts: { bars: shown.map((i) => [from(i), from(i) + wide(i), show(cells[i])]), row: shown.map(levelOf), tone: { ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, spot(list)])), ...(tone.bad ? {} : { gone: spot([...spare, ...(tone.gone ?? [])]) }) }, at: marks } }
        }
        nums.forEach((x, i) => { cells[size + i] = x })
        yield draw('leaves', `The numbers are the lowest level.${size > nums.length ? ` Empty places fill it up to ${size}.` : ''}`, {})
        for (let i = size - 1; i > 0; i--) {
          cells[i] = Math.min(cells[2 * i], cells[2 * i + 1])
          if (i !== 2 ** levelOf(i)) continue
          built = levelOf(i)
          yield draw('build', i === 1 ? `The top compares the two halves: ${cells[1]} is the smallest number of all.` : `One level up, each part keeps the smaller number of its two children.`, {}, { good: range(i, 2 * i) })
        }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = a + size
            const old = cells[i], seen = [i]
            cells[i] = b
            out.push(null)
            yield draw('set', `set ${a} ${b}: the ${old} at place ${a} becomes ${b}.`, { i }, { now: [i] })
            while (i > 1) {
              i = i >> 1
              const before = cells[i], [l, r] = [cells[2 * i], cells[2 * i + 1]]
              cells[i] = Math.min(l, r)
              yield draw('up', `${name(i)}: ${l === Infinity || r === Infinity ? `only one child holds a number, ${cells[i]}` : l === r ? `both children say ${l}` : `the smaller of ${l} and ${r} is ${cells[i]}`}${cells[i] === before ? ', as before' : ''}.`, { i }, { kept: seen, pair: [2 * i, 2 * i + 1], now: [i] })
              seen.push(i)
            }
            continue
          }
          const used = [], none = [], marks = { begins: a, ends: b + 1 }
          function* ask(i) {
            const lo = from(i), hi = lo + wide(i) - 1, start = i === 1 ? `min ${a} ${b}: ` : ''
            if (b < lo || hi < a) {
              none.push(i)
              yield draw('outside', `${name(i)}: outside of the range. Nothing to say.`, { lo, hi }, { gone: none, good: used, now: [i] }, marks)
              return Infinity
            }
            if (a <= lo && hi <= b) {
              yield draw('whole', `${start}${start ? name(i).toLowerCase() : name(i)}: ${lo === hi ? 'inside of the range' : 'the whole part is inside'}. It answers ${cells[i]} without going deeper.`, { lo, hi }, { gone: none, good: used, now: [i] }, marks)
              used.push(i)
              return cells[i]
            }
            yield draw('split', `${start}${start ? name(i).toLowerCase() : name(i)} lie${wide(i) === 1 ? 's' : ''} only partly in the range. The ${cells[i]} may come from outside, so ask both halves.`, { lo, hi }, { gone: none, good: used, pair: [2 * i, 2 * i + 1], now: [i] }, marks)
            const l = yield* ask(2 * i), r = yield* ask(2 * i + 1)
            return Math.min(l, r)
          }
          const best = yield* ask(1)
          out.push(best)
          yield draw('answer', `${used.length === 1 ? 'One part covers' : `${used.length} parts cover`} the range. ${used.length === 1 ? 'Its number' : `The smallest of ${used.map((i) => cells[i]).join(', ')}`} is the answer: ${best}.`, { answer: best }, { good: used }, marks)
        }
        return out
      },
      code: {
        python: `
class RangeMinimum:
    def __init__(self, nums):
        self.size = 1
        while self.size < len(nums):
            self.size *= 2
        self.cells = [float("inf")] * (2 * self.size)
        self.cells[self.size:self.size + len(nums)] = nums   #@ leaves
        for i in range(self.size - 1, 0, -1):
            self.cells[i] = min(self.cells[2 * i], self.cells[2 * i + 1])   #@ build

    def set(self, i, value):
        i += self.size
        self.cells[i] = value                           #@ set
        while i > 1:
            i //= 2                                     #@ up
            self.cells[i] = min(self.cells[2 * i], self.cells[2 * i + 1])   #@ up

    def min(self, first, last):
        def ask(i, lo, hi):
            if last < lo or hi < first:
                return float("inf")                     #@ outside
            if first <= lo and hi <= last:
                return self.cells[i]                    #@ whole
            middle = (lo + hi) // 2                     #@ split
            left = ask(2 * i, lo, middle)               #@ split
            right = ask(2 * i + 1, middle + 1, hi)      #@ split
            return left if left < right else right      #@ split

        return ask(1, 0, self.size - 1)                 #@ answer
`,
        js: `
class RangeMinimum {
  constructor(nums) {
    this.size = 1;
    while (this.size < nums.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(Infinity);
    nums.forEach((x, i) => { this.cells[this.size + i] = x; });   //@ leaves
    for (let i = this.size - 1; i > 0; i--) {
      this.cells[i] = Math.min(this.cells[2 * i], this.cells[2 * i + 1]);   //@ build
    }
  }
  set(i, value) {
    i += this.size;
    this.cells[i] = value;                              //@ set
    while (i > 1) {
      i = i >> 1;                                       //@ up
      this.cells[i] = Math.min(this.cells[2 * i], this.cells[2 * i + 1]);   //@ up
    }
  }
  min(first, last) {
    const ask = (i, lo, hi) => {
      if (last < lo || hi < first) return Infinity;     //@ outside
      if (first <= lo && hi <= last) return this.cells[i];   //@ whole
      const middle = (lo + hi) >> 1;                    //@ split
      const left = ask(2 * i, lo, middle);              //@ split
      const right = ask(2 * i + 1, middle + 1, hi);     //@ split
      return left < right ? left : right;               //@ split
    };
    return ask(1, 0, this.size - 1);                    //@ answer
  }
}
`,
        java: `
import java.util.*;

class RangeMinimum {
  private final int size;
  private final int[] cells;

  RangeMinimum(int[] nums) {
    int width = 1;
    while (width < nums.length) width *= 2;
    size = width;
    cells = new int[2 * size];
    Arrays.fill(cells, Integer.MAX_VALUE);
    System.arraycopy(nums, 0, cells, size, nums.length);    //@ leaves
    for (int i = size - 1; i > 0; i--) {
      cells[i] = Math.min(cells[2 * i], cells[2 * i + 1]);  //@ build
    }
  }

  void set(int i, int value) {
    i += size;
    cells[i] = value;                                       //@ set
    while (i > 1) {
      i /= 2;                                               //@ up
      cells[i] = Math.min(cells[2 * i], cells[2 * i + 1]);  //@ up
    }
  }

  int min(int first, int last) {
    return ask(1, 0, size - 1, first, last);                //@ answer
  }

  private int ask(int i, int lo, int hi, int first, int last) {
    if (last < lo || hi < first) return Integer.MAX_VALUE;  //@ outside
    if (first <= lo && hi <= last) return cells[i];         //@ whole
    int middle = (lo + hi) / 2;                             //@ split
    int left = ask(2 * i, lo, middle, first, last);         //@ split
    int right = ask(2 * i + 1, middle + 1, hi, first, last);   //@ split
    return left < right ? left : right;                     //@ split
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class RangeMinimum {
  int size = 1;
  vector<int> cells;

  int ask(int i, int lo, int hi, int first, int last) {
    if (last < lo || hi < first) return INT_MAX;            //@ outside
    if (first <= lo && hi <= last) return cells[i];         //@ whole
    int middle = (lo + hi) / 2;                             //@ split
    int left = ask(2 * i, lo, middle, first, last);         //@ split
    int right = ask(2 * i + 1, middle + 1, hi, first, last);   //@ split
    return left < right ? left : right;                     //@ split
  }

 public:
  RangeMinimum(const vector<int>& nums) {
    while (size < (int)nums.size()) size *= 2;
    cells.assign(2 * size, INT_MAX);
    for (int i = 0; i < (int)nums.size(); i++) cells[size + i] = nums[i];   //@ leaves
    for (int i = size - 1; i > 0; i--) {
      cells[i] = std::min(cells[2 * i], cells[2 * i + 1]);  //@ build
    }
  }

  void set(int i, int value) {
    i += size;
    cells[i] = value;                                       //@ set
    while (i > 1) {
      i /= 2;                                               //@ up
      cells[i] = std::min(cells[2 * i], cells[2 * i + 1]);  //@ up
    }
  }

  int min(int first, int last) {
    return ask(1, 0, size - 1, first, last);                //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the old smallest number when it rises',
      js: `
class RangeMinimum {
  constructor(nums) {
    this.size = 1;
    while (this.size < nums.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(Infinity);
    nums.forEach((x, i) => this.set(i, x));
  }
  set(i, value) {
    this.cells[i + this.size] = value;
    for (let c = (i + this.size) >> 1; c > 0; c = c >> 1) this.cells[c] = Math.min(this.cells[c], value);
  }
  min(first, last) {
    let least = Infinity;
    for (let lo = first + this.size, hi = last + this.size; lo <= hi; lo = lo >> 1, hi = hi >> 1) {
      if (lo % 2) least = Math.min(least, this.cells[lo++]);
      if (hi % 2 === 0) least = Math.min(least, this.cells[hi--]);
    }
    return least;
  }
}
`,
    },
    {
      name: 'Begins the search with 0 as the smallest number',
      js: `
class RangeMinimum {
  constructor(nums) { this.nums = [...nums]; }
  set(i, value) { this.nums[i] = value; }
  min(first, last) { return Math.min(0, ...this.nums.slice(first, last + 1)); }
}
`,
    },
    {
      name: 'Takes the smallest number from the beginning of the list',
      js: `
class RangeMinimum {
  constructor(nums) { this.nums = [...nums]; }
  set(i, value) { this.nums[i] = value; }
  min(first, last) { return Math.min(...this.nums.slice(0, last + 1)); }
}
`,
    },
    {
      name: 'Forgets the number at the last place',
      js: `
class RangeMinimum {
  constructor(nums) { this.nums = [...nums]; }
  set(i, value) { this.nums[i] = value; }
  min(first, last) { let least = this.nums[first]; for (let i = first; i < last; i++) least = Math.min(least, this.nums[i]); return least; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Only comparing the note with the new number', text: 'That works while numbers fall. When the smallest number of a part rises, its note has to rise too, and only the two children know how far.', wrong: 'Keeps the old smallest number when it rises', shows: { nums: [1, 5], calls: [['set', 0, 9], ['min', 0, 1]] } },
    { title: 'Beginning with 0', text: 'If all numbers of the range are positive, 0 wins although it is not there. Begin with a number of the range or with infinity.', wrong: 'Begins the search with 0 as the smallest number', shows: { nums: [4, 7], calls: [['min', 0, 1]] } },
    { title: 'Copying the trick with beginnings', text: 'With sums you can take away what comes before the range. The smallest number of a beginning cannot be taken away: if it lies before the range, it says nothing about the rest.', wrong: 'Takes the smallest number from the beginning of the list', shows: { nums: [1, 5, 7], calls: [['min', 1, 2]] } },
    { title: 'Leaving out one end', text: 'Both places of a question belong to the range. The smallest number likes to sit just there, and then the answer is wrong.', wrong: 'Forgets the number at the last place', shows: { nums: [6, 2], calls: [['min', 0, 1]] } },
    { title: 'Answering 0 for a part outside of the range', text: 'A part that has nothing to say must not win the comparison. So it answers with infinity, for the largest number with minus infinity, for sums with 0.' },
  ],
  questions: [
    { q: 'Does it work for the largest number too?', a: 'Yes. Put the larger one of the two children into each part and let parts outside of the range answer with minus infinity. Nothing else changes.' },
    { q: 'What if the numbers never change?', a: 'Then a sparse table is quicker. It notes the smallest number for every stretch of length 1, 2, 4, 8 and so on. Two such stretches that may overlap cover any range, so a question takes two looks.' },
    { q: 'Can a Fenwick tree do this?', a: 'Not in the usual form. It works out a range as the difference of two beginnings, and a minimum cannot be subtracted. It is enough when all questions begin at the first place and numbers only fall.' },
    { q: 'How do I find the place of the smallest number as well?', a: 'Let each part keep the place instead of the number, and compare the numbers at these two places when you go up. The answer is then a place, and the list tells you its value.' },
  ],
}
