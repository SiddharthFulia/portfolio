const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const hoursIn = (a, b) => (a === b ? `hour ${a}` : `hours ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const verdict = (n, mark) => (n === 0 ? `The river was never above ${mark}.` : `The river was above ${mark} in ${n} hour${n === 1 ? '' : 's'}.`)
const LEVELS = { type: 'row', label: 'water level in each hour' }

export default {
  rank: 618,
  title: 'How many numbers above x in a range',
  known: ['merge sort tree'],
  also: ['count greater than k in a range', 'k-query', 'range count of larger elements'],
  level: 'hard',
  tags: ['segment tree', 'sorting', 'binary search', 'design'],
  topics: ['segment-trees', 'sorting', 'searching'],
  about: 'Count the numbers between two places of a fixed list that are larger than x, with another x in each question.',

  task: [
    'A gauge at a river writes down the water level once an hour. `levels[h]` is the level in hour `h` in millimetres. The list is complete, nothing changes in it any more. Captains, farmers and engineers ask for the time above their own mark: the mark is another one each time.',
    'Write a class `RiverLog` that gets the list `levels`. `above(first, last, mark)` returns in how many of the hours `first` to `last` the level was higher than `mark`. Both ends are included, and a level exactly at the mark does not count. The first hour is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'RiverLog',
    takes: {
      levels: { type: 'int[]', label: 'Level in each hour', min: 0, max: 20000, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Questions, one after the other', min: 0, max: 49999, least: 1, upTo: 20000, most: 8 },
    },
    does: { above: { takes: { first: 'int', last: 'int', mark: 'int' }, gives: 'int' } },
    valid({ levels, calls }) {
      for (const [, a, b, mark] of calls) {
        if (a >= levels.length || b >= levels.length) return `Questions: the hours go from 0 to ${levels.length - 1}.`
        if (a > b) return `Questions: above ${a} ${b} ends before it begins.`
        if (mark > 20000) return 'Questions: a mark goes up to 20,000.'
      }
      return undefined
    },
  },
  examples: [
    { in: { levels: [4, 9, 2, 6, 8, 6, 5, 3], calls: [['above', 1, 6, 5], ['above', 0, 3, 6], ['above', 2, 7, 8], ['above', 4, 4, 7]] }, out: [4, 1, 0, 1], why: 'In hours 1 to 6 the levels 9, 6, 8 and 6 are higher than 5. The 5 itself is not. In hours 0 to 3 only the 9 is higher than 6. The 9 lies outside of the third range.' },
    { in: { levels: [7, 7, 7], calls: [['above', 0, 2, 7], ['above', 0, 2, 6], ['above', 1, 2, 0]] }, out: [0, 3, 2], why: 'Exactly at the mark is not above it. One millimetre lower, and all three hours count.' },
    { in: { levels: [1200, 800, 1500, 900], calls: [['above', 0, 1, 1000], ['above', 2, 3, 1000], ['above', 0, 3, 850]] }, out: [1, 1, 3], why: 'Each question has a range and a mark of its own.' },
  ],
  limits: [
    { is: '1 to 50,000 hours' },
    { is: '1 to 20,000 questions', so: 'Looking at each hour of the range again and again can take a billion comparisons.' },
    { is: '0 to 20,000 millimetres', so: 'Too many possible marks to prepare a table for each of them.' },
  ],
  hints: [
    'If the levels of the range were sorted, how would you find out how many of them are above the mark? How many looks does it take?',
    'Sorting the range anew for every question costs more than counting. Which sorted lists can be prepared before the first question, so that many questions can use the same ones?',
    'Merge sort makes sorted lists of 1, 2, 4, 8 … neighbours and throws them away. Keep them all. How do you put a range together from them?',
  ],
  asks: {
    views: { levels: LEVELS },
    *steps({ levels }) {
      const draw = (say, tone = {}, span, vars = {}) => ({ say, vars, levels: { cells: levels, tone, span: span ? { asked: span } : {} } })
      yield draw('Eight hours with the level of the river. For the drawing the numbers are small.')
      yield draw('above 1 6 5: which levels in hours 1 to 6 are higher than 5? These are 9, 6, 8 and 6. The answer is 4.', { good: [1, 3, 4, 5] }, [1, 6], { mark: 5, answer: 4 })
      yield draw('Hour 6 has exactly 5. That is not higher than 5, so it does not count.', { good: [1, 3, 4, 5], bad: [6] }, [1, 6], { mark: 5, answer: 4 })
      yield draw('above 0 3 6: another range and another mark. Only the 9 is higher than 6.', { good: [1], bad: [3] }, [0, 3], { mark: 6, answer: 1 })
      yield draw('above 2 7 8: nothing in these hours is higher than 8. The answer is 0.', { bad: [4] }, [2, 7], { mark: 8, answer: 0 })
    },
  },
  cases: [
    { name: 'One hour', in: { levels: [5], calls: [['above', 0, 0, 4], ['above', 0, 0, 5], ['above', 0, 0, 6]] } },
    { name: 'All levels equal', in: { levels: [3, 3, 3, 3, 3], calls: [['above', 0, 4, 3], ['above', 1, 3, 2], ['above', 0, 4, 4]] } },
    { name: 'Rising water', in: { levels: [1, 2, 3, 4, 5, 6, 7, 8], calls: [['above', 0, 7, 4], ['above', 0, 3, 4], ['above', 4, 7, 4], ['above', 1, 6, 6], ['above', 3, 5, 0]] } },
    { name: 'Falling water', in: { levels: [9, 7, 5, 3, 1], calls: [['above', 0, 4, 4], ['above', 1, 3, 5], ['above', 3, 4, 0], ['above', 0, 1, 7]] } },
    { name: 'High water outside of the range', in: { levels: [9, 1, 1, 1, 1, 1, 9], calls: [['above', 1, 5, 1], ['above', 1, 5, 0], ['above', 0, 5, 5], ['above', 1, 6, 5]] } },
    { name: 'All ranges of five hours', in: { levels: [2, 6, 4, 6, 1], calls: range(0, 5).flatMap((a) => range(a, 5).map((b) => ['above', a, b, 3])) } },
    { name: 'Dry and flooded', in: { levels: [0, 20000, 0, 20000], calls: [['above', 0, 3, 0], ['above', 0, 3, 19999], ['above', 0, 3, 20000], ['above', 2, 2, 0]] } },
    { name: 'One question, just at the mark', in: { levels: [7], calls: [['above', 0, 0, 7]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const large = n > 8, top = large ? 20000 : 9
    return {
      levels: r.ints(n, 0, top),
      calls: r.list(large ? Math.min(n, 20000) : r.int(1, 6), () => { const a = r.int(0, n - 1); return ['above', a, r.int(a, n - 1), r.int(0, top)] }),
    }
  },
  worst: (n) => ({ levels: range(0, n).map((i) => (i * 7919) % 20001), calls: range(0, Math.min(n, 20000)).map((i) => ['above', Math.min(1, n - 1), Math.max(Math.min(1, n - 1), n - 2), 5000 + (i % 10000)]) }),

  approaches: [
    {
      id: 'look-at-each-hour',
      name: 'Look at each hour of the range',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q questions: each one compares every level of its range with the mark, and a range can have all n hours.',
      idea: [
        'Go through the hours from `first` to `last` and count those with a level above the mark.',
        'Nothing is prepared. The next question begins from nothing, even if it asks for nearly the same hours.',
      ],
      right: 'Each hour of the range is compared once with the mark, and it is counted exactly if its level is higher.',
      use: 'For few questions or short ranges. The numbers lie side by side, so this is quicker than it looks.',
      views: { levels: LEVELS },
      *steps({ levels, calls }) {
        const out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, levels: { cells: levels, tone, span: span ? { asked: span } : {}, at: i === undefined ? {} : { h: i } } })
        yield draw('begin', 'Keep the list as it is.', {})
        for (const [, a, b, mark] of calls) {
          const hits = []
          for (let h = a; h <= b; h++) {
            const yes = levels[h] > mark, head = h === a ? `above ${a} ${b} ${mark}: ` : ''
            yield draw(yes ? 'count' : 'look', `${head}${head ? 'hour' : 'Hour'} ${h} has ${levels[h]}. ${yes ? `That is above ${mark}, number ${hits.length + 1}.` : `That is ${levels[h] === mark ? 'exactly the mark, not above it' : `not above ${mark}`}.`}`, { mark, count: hits.length + (yes ? 1 : 0) }, { good: hits, now: [h], gone: range(a, h).filter((i) => !hits.includes(i)) }, [a, b], h)
            if (yes) hits.push(h)
          }
          out.push(hits.length)
          yield draw('answer', `The range ends here. ${verdict(hits.length, mark)}`, { mark, count: hits.length }, { good: hits }, [a, b])
        }
        return out
      },
      code: {
        python: `
class RiverLog:
    def __init__(self, levels):
        self.levels = levels                  #@ begin

    def above(self, first, last, mark):
        count = 0
        for h in range(first, last + 1):
            if self.levels[h] > mark:         #@ look
                count += 1                    #@ count
        return count                          #@ answer
`,
        js: `
class RiverLog {
  constructor(levels) {
    this.levels = levels;                     //@ begin
  }
  above(first, last, mark) {
    let count = 0;
    for (let h = first; h <= last; h++) {
      if (this.levels[h] > mark) {            //@ look
        count++;                              //@ count
      }
    }
    return count;                             //@ answer
  }
}
`,
        java: `
class RiverLog {
  private final int[] levels;

  RiverLog(int[] levels) {
    this.levels = levels;                     //@ begin
  }

  int above(int first, int last, int mark) {
    int count = 0;
    for (int h = first; h <= last; h++) {
      if (levels[h] > mark) {                 //@ look
        count++;                              //@ count
      }
    }
    return count;                             //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RiverLog {
  vector<int> levels;

 public:
  RiverLog(const vector<int>& levels) : levels(levels) {}   //@ begin

  int above(int first, int last, int mark) {
    int count = 0;
    for (int h = first; h <= last; h++) {
      if (levels[h] > mark) {                 //@ look
        count++;                              //@ count
      }
    }
    return count;                             //@ answer
  }
};
`,
      },
    },
    {
      id: 'a-sorted-list-in-each-part',
      name: 'A sorted list in each part',
      time: 'O(n log n + q log² n)', space: 'O(n log n)',
      cost: 'Each hour stands in one list per level, for 50,000 hours in 17 lists. A question searches at most about 30 lists, with up to 16 looks in each.',
      idea: [
        'In a sorted list all levels above the mark stand together at the end. Find the first of them by halving, and the count is known without looking at the others.',
        'But the range is another one each time. So sort the pieces beforehand: every hour, every pair, every four and so on. **Merge sort** makes these lists anyway. Two sorted halves become one sorted list by always taking the smaller number at the front. Only here nothing is thrown away.',
        'A question takes the few parts that make up its range. In each of them it searches the mark, and it adds the counts.',
      ],
      right: 'The parts lie side by side and have exactly the hours of the range, so each hour is counted in one part only. Inside a part the order of the hours is lost, but it is not needed: the whole part belongs to the range, and only its levels matter.',
      use: 'When the list stays as it is and the questions come one by one, each with its own range and its own mark. It needs more room than the list, about 17 times as much here.',
      views: { parts: { type: 'intervals', label: 'the levels of each part, sorted' }, list: { type: 'row', label: 'sorted list of the part in orange' } },
      *steps({ levels, calls }) {
        const n = levels.length, out = []
        let size = 1
        while (size < n) size *= 2
        const levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i), end = (i) => Math.min(n, start(i) + wide(i)) - 1
        const name = (i) => hoursIn(start(i), end(i)), lists = range(0, 2 * size).map((i) => (i === 0 ? [] : levels.slice(start(i), start(i) + wide(i)).sort((x, y) => x - y)))
        let bottom = levelOf(size)
        const draw = (at, say, vars, focus, tone = {}, marks = {}, span) => {
          const shown = range(1, 2 * size).filter((i) => levelOf(i) >= bottom), place = new Map(shown.map((i, k) => [i, k])), all = { now: [focus], ...tone }, taken = new Set(Object.values(all).flat())
          return {
            at, say, vars,
            parts: { bars: shown.map((i) => [start(i), start(i) + wide(i), lists[i].join(' ')]), row: shown.map(levelOf), tone: Object.fromEntries(Object.entries({ ...all, gone: shown.filter((i) => start(i) >= n && !taken.has(i)) }).map(([t, l]) => [t, l.filter((i) => place.has(i)).map((i) => place.get(i))])), at: span ? { begins: span[0], ends: span[1] + 1 } : {} },
            list: { cells: lists[focus], tone: marks.tone ?? {}, at: marks.at ?? {} },
          }
        }
        yield draw('leaf', 'A single hour is a sorted list already. Now two neighbours are put together again and again.', {}, size)
        for (let level = levelOf(size) - 1; level >= 0; level--) {
          bottom = level
          const i = range(2 ** level, 2 ** (level + 1)).filter((j) => lists[2 * j + 1].length).find((j) => lists[2 * j].at(-1) > lists[2 * j + 1][0]) ?? 2 ** level
          const l = lists[2 * i], r = lists[2 * i + 1]
          yield draw('merge', `${big(name(i))}: ${l.join(' ')} and ${r.join(' ')} become ${lists[i].join(' ')}. ${level === 0 ? 'The last list has everything, but the smaller ones stay too.' : 'Always take the smaller one at the front.'}`, {}, i, { pair: [2 * i, 2 * i + 1] })
        }
        for (const [, a, b, mark] of calls) {
          const cover = []
          for (let x = a + size, y = b + size + 1; x < y; x >>= 1, y >>= 1) { if (x % 2) cover.push(x++); if (y % 2) cover.push(--y) }
          cover.sort((x, y) => start(x) - start(y))
          let count = 0
          for (const [k, i] of cover.entries()) {
            const list = lists[i], cut = list.filter((x) => x <= mark).length, more = list.length - cut
            count += more
            const head = k > 0 ? '' : `above ${a} ${b} ${mark}: ${cover.length === 1 ? 'one part is the whole range.' : `${cover.length} parts make up the range, in any order.`} `
            const found = list.length === 1 ? `has ${list[0]}, ${more ? `that is above ${mark}` : `not above ${mark}`}` : more === 0 ? `have nothing above ${mark}, the last one is ${list.at(-1)}` : cut === 0 ? `have only levels above ${mark}, all ${more}` : `have the first one above ${mark} at place ${cut}, so ${list.length} − ${cut} = ${more}`
            yield draw(['part', 'cut'], `${head}${big(name(i))} ${found}.${k > 0 ? ` Together ${count}.` : ''}`, { mark, count }, i, { good: cover.slice(0, k), pair: cover.slice(k + 1) }, { tone: { gone: range(0, cut), good: range(cut, list.length) }, at: more && list.length > 1 ? { cut } : {} }, [a, b])
          }
          out.push(count)
          yield draw('answer', `All parts of the range are searched. ${verdict(count, mark)}`, { mark, count }, cover.at(-1), { good: cover.slice(0, -1) }, {}, [a, b])
        }
        return out
      },
      code: {
        python: `
from bisect import bisect_right

class RiverLog:
    def __init__(self, levels):
        self.size = 1
        while self.size < len(levels):
            self.size *= 2
        self.lists = [[] for _ in range(2 * self.size)]
        for h, x in enumerate(levels):
            self.lists[self.size + h] = [x]   #@ leaf
        for i in range(self.size - 1, 0, -1):
            # sorted() notices the two sorted halves and only merges them
            self.lists[i] = sorted(self.lists[2 * i] + self.lists[2 * i + 1])   #@ merge

    def higher(self, i, mark):
        return len(self.lists[i]) - bisect_right(self.lists[i], mark)   #@ cut

    def above(self, first, last, mark):
        a, b, count = first + self.size, last + self.size + 1, 0
        while a < b:
            if a % 2 == 1:                    #@ part
                count += self.higher(a, mark)   #@ part
                a += 1
            if b % 2 == 1:                    #@ part
                b -= 1
                count += self.higher(b, mark)   #@ part
            a, b = a // 2, b // 2
        return count                          #@ answer
`,
        js: `
class RiverLog {
  constructor(levels) {
    this.size = 1;
    while (this.size < levels.length) this.size *= 2;
    this.lists = Array(2 * this.size).fill([]);
    levels.forEach((x, h) => { this.lists[this.size + h] = [x]; });   //@ leaf
    for (let i = this.size - 1; i > 0; i--) {
      this.lists[i] = this.merge(this.lists[2 * i], this.lists[2 * i + 1]);
    }
  }
  merge(a, b) {
    const out = [];
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (j === b.length || a[i] <= b[j]) out.push(a[i++]);   //@ merge
      else out.push(b[j++]);                  //@ merge
    }
    return out;
  }
  higher(list, mark) {
    let lo = 0, hi = list.length;
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (list[middle] > mark) hi = middle;   //@ cut
      else lo = middle + 1;                   //@ cut
    }
    return list.length - lo;                  //@ cut
  }
  above(first, last, mark) {
    let a = first + this.size, b = last + this.size + 1, count = 0;
    while (a < b) {
      if (a % 2 === 1) count += this.higher(this.lists[a++], mark);   //@ part
      if (b % 2 === 1) count += this.higher(this.lists[--b], mark);   //@ part
      a >>= 1;
      b >>= 1;
    }
    return count;                             //@ answer
  }
}
`,
        java: `
class RiverLog {
  private final int size;
  private final int[][] lists;

  RiverLog(int[] levels) {
    int width = 1;
    while (width < levels.length) width *= 2;
    size = width;
    lists = new int[2 * size][0];
    for (int h = 0; h < levels.length; h++) lists[size + h] = new int[] {levels[h]};   //@ leaf
    for (int i = size - 1; i > 0; i--) lists[i] = merge(lists[2 * i], lists[2 * i + 1]);
  }

  private int[] merge(int[] a, int[] b) {
    int[] out = new int[a.length + b.length];
    int i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (j == b.length || (i < a.length && a[i] <= b[j])) {
        out[i + j] = a[i];                    //@ merge
        i++;
      } else {
        out[i + j] = b[j];                    //@ merge
        j++;
      }
    }
    return out;
  }

  private int higher(int[] list, int mark) {
    int lo = 0, hi = list.length;
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (list[middle] > mark) hi = middle;   //@ cut
      else lo = middle + 1;                   //@ cut
    }
    return list.length - lo;                  //@ cut
  }

  int above(int first, int last, int mark) {
    int a = first + size, b = last + size + 1, count = 0;
    while (a < b) {
      if (a % 2 == 1) count += higher(lists[a++], mark);   //@ part
      if (b % 2 == 1) count += higher(lists[--b], mark);   //@ part
      a /= 2;
      b /= 2;
    }
    return count;                             //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <vector>
using namespace std;

class RiverLog {
  int size = 1;
  vector<vector<int>> lists;

  int higher(const vector<int>& list, int mark) {
    return list.end() - upper_bound(list.begin(), list.end(), mark);   //@ cut
  }

 public:
  RiverLog(const vector<int>& levels) {
    while (size < (int)levels.size()) size *= 2;
    lists.resize(2 * size);
    for (int h = 0; h < (int)levels.size(); h++) lists[size + h] = {levels[h]};   //@ leaf
    for (int i = size - 1; i > 0; i--) {
      const auto &a = lists[2 * i], &b = lists[2 * i + 1];
      merge(a.begin(), a.end(), b.begin(), b.end(), back_inserter(lists[i]));   //@ merge
    }
  }

  int above(int first, int last, int mark) {
    int a = first + size, b = last + size + 1, count = 0;
    while (a < b) {
      if (a % 2 == 1) count += higher(lists[a++], mark);   //@ part
      if (b % 2 == 1) count += higher(lists[--b], mark);   //@ part
      a /= 2;
      b /= 2;
    }
    return count;                             //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a level exactly at the mark',
      js: `
class RiverLog {
  constructor(levels) { this.levels = levels; }
  above(first, last, mark) { return this.levels.slice(first, last + 1).filter((x) => x >= mark).length; }
}
`,
    },
    {
      name: 'Sorts the whole list and cuts the range out of it',
      js: `
class RiverLog {
  constructor(levels) { this.levels = [...levels].sort((a, b) => a - b); }
  above(first, last, mark) { return this.levels.slice(first, last + 1).filter((x) => x > mark).length; }
}
`,
    },
    {
      name: 'Counts every part that touches the range',
      js: `
class RiverLog {
  constructor(levels) { this.levels = levels; }
  above(first, last, mark) {
    let size = 1;
    while (size < last - first + 1) size *= 2;
    const from = Math.floor(first / size) * size, to = Math.floor(last / size) * size + size;
    return this.levels.slice(from, to).filter((x) => x > mark).length;
  }
}
`,
    },
    {
      name: 'Merges the lists without comparing',
      js: `
class RiverLog {
  constructor(levels) {
    this.size = 1;
    while (this.size < levels.length) this.size *= 2;
    this.lists = Array(2 * this.size).fill([]);
    levels.forEach((x, h) => { this.lists[this.size + h] = [x]; });
    for (let i = this.size - 1; i > 0; i--) this.lists[i] = [...this.lists[2 * i], ...this.lists[2 * i + 1]];
  }
  higher(list, mark) {
    let lo = 0, hi = list.length;
    while (lo < hi) { const middle = (lo + hi) >> 1; if (list[middle] > mark) hi = middle; else lo = middle + 1; }
    return list.length - lo;
  }
  above(first, last, mark) {
    let count = 0;
    for (let a = first + this.size, b = last + this.size + 1; a < b; a >>= 1, b >>= 1) {
      if (a % 2 === 1) count += this.higher(this.lists[a++], mark);
      if (b % 2 === 1) count += this.higher(this.lists[--b], mark);
    }
    return count;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the mark itself', text: 'Asked is for levels higher than the mark. So the search looks for the first number that is larger, and not for the first one that is at least as large. With equal numbers in the list these are different places.', wrong: 'Counts a level exactly at the mark', shows: { levels: [4], calls: [['above', 0, 0, 4]] } },
    { title: 'Sorting only once', text: 'After sorting the whole list, place 3 is no longer hour 3. A range of hours cannot be found in it any more. That is why each part gets a sorted list of its own.', wrong: 'Sorts the whole list and cuts the range out of it', shows: { levels: [9, 1], calls: [['above', 0, 0, 5]] } },
    { title: 'Using a part that sticks out of the range', text: 'A sorted list cannot tell which of its levels belong to which hour. So a part may only be used as a whole. If only some of its hours lie in the range, go on to its halves.', wrong: 'Counts every part that touches the range', shows: { levels: [9, 1, 1, 1], calls: [['above', 1, 2, 5]] } },
    { title: 'Only hanging the lists together', text: 'Halving needs a sorted list. Two sorted lists one behind the other are not sorted, they have to be merged number by number.', wrong: 'Merges the lists without comparing', shows: { levels: [9, 1], calls: [['above', 0, 1, 5]] } },
    { title: 'Sorting the range for each question', text: 'That gives the right answers, but sorting a range takes longer than counting in it once. A sorted list pays only if many questions use it.' },
  ],
  questions: [
    { q: 'How do I count the levels between two marks?', a: 'Ask twice: the number above the lower mark minus the number above the higher one. Take care with levels exactly at a mark.' },
    { q: 'What if all questions are known before the first answer?', a: 'Then it works with less room. Sort the questions by their mark, from high to low, and enter the hours into a Fenwick tree from the highest level down. When a question comes up, exactly the hours above its mark are in the tree.' },
    { q: 'What if a level is corrected later?', a: 'The old number has to leave 17 lists and the new one has to enter them. In a plain list this moves many entries. For many corrections cut the list into blocks of a few hundred hours and keep each block sorted.' },
    { q: 'Can the second logarithm go away?', a: 'Yes. Store for each place of a sorted list how many of the numbers before it went to the left half. Then you search only once, at the top, and on each level below the place is known at once.' },
    { q: 'How do I find the k-th highest level of a range?', a: 'Try a mark, count what is above it, and go higher or lower. That takes about 15 questions for levels up to 20,000.' },
  ],
  related: ['merge-sort', 'how-many-scored-better', 'parts-of-a-segment-tree-for-a-range', 'smaller-numbers-to-the-right'],
}
