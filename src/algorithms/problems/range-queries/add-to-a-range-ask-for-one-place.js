const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const plus = (v) => (v < 0 ? `−${-v}` : `+${v}`)
const minus = (v) => (v < 0 ? `−${-v}` : `${v}`)
const metres = (a, b) => (a === b ? `metre ${a}` : `metres ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const stepsOf = (heights) => heights.map((h, i) => (i ? h - heights[i - 1] : h))
const spoken = ([verb, a, b, cm]) => (verb === 'fill' ? `fill ${a} ${b} ${cm}` : `height ${a}`)

export default {
  rank: 406,
  title: 'Add to a range, ask for one place',
  known: ['range update point query', 'Fenwick tree over differences'],
  also: ['difference array with queries', 'range add point query', 'binary indexed tree range update'],
  level: 'medium',
  tags: ['fenwick tree', 'difference array', 'segment tree', 'prefix sums', 'design'],
  topics: ['fenwick-trees', 'segment-trees'],
  about: 'Raise all numbers between two places by the same amount and ask for single numbers in between, both in a few steps.',

  task: [
    'A road is being built. `heights[i]` says how many centimetres metre `i` lies above the ground now. Trucks bring gravel, and each load lifts a whole stretch by the same amount. Sometimes a machine takes a layer off again.',
    'Write a class `Road` that starts with the list `heights`. `fill(first, last, cm)` lifts every metre from `first` to `last` by `cm`, both ends included. A negative `cm` lowers them. `height(place)` returns how high metre `place` lies now. The first metre is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'Road',
    takes: {
      heights: { type: 'int[]', label: 'Height of each metre at first', min: 0, max: 99, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -99, max: 49999, least: 1, upTo: 50000, most: 7 },
    },
    does: { fill: { takes: { first: 'int', last: 'int', cm: 'int' } }, height: { takes: { place: 'int' }, gives: 'int' } },
    valid({ heights, calls }) {
      for (const [verb, a, b, cm] of calls) {
        if (a < 0 || a >= heights.length || (verb === 'fill' && (b < 0 || b >= heights.length))) return `Calls: the road has the metres 0 to ${heights.length - 1}.`
        if (verb === 'fill' && a > b) return `Calls: fill ${a} ${b} ends before it begins.`
        if (verb === 'fill' && cm > 99) return 'Calls: one layer has -99 to 99 centimetres.'
      }
      return undefined
    },
  },
  examples: [
    { in: { heights: [4, 4, 6, 6, 5, 3, 3, 2], calls: [['fill', 1, 4, 3], ['height', 3], ['fill', 3, 7, -1], ['height', 4]] }, out: [null, 9, null, 7], why: 'Metre 3 rises from 6 to 9. Metre 4 rises from 5 to 8 and then loses 1.' },
    { in: { heights: [0, 0, 0, 0, 0], calls: [['fill', 0, 1, 5], ['fill', 1, 3, 2], ['height', 1], ['height', 2], ['height', 4]] }, out: [null, null, 7, 2, 0], why: 'Metre 1 got both layers, metre 2 only the second one. Metre 4 got nothing.' },
    { in: { heights: [10], calls: [['height', 0], ['fill', 0, 0, -4], ['height', 0]] }, out: [10, null, 6], why: 'A road of one metre. A stretch may be a single metre.' },
  ],
  limits: [
    { is: '1 to 50,000 metres' },
    { is: '1 to 50,000 calls', so: 'One load may cover the whole road. Lifting each metre by itself can take 2.5 billion steps.' },
    { is: 'Each layer between -99 and 99 centimetres', so: 'No metre gets higher than about 5 million, so 32 bits are enough. Below 0 is possible.' },
  ],
  hints: [
    'Think of the kerbs, the steps between neighbouring metres. Which of them change when a whole stretch is lifted?',
    'If only the steps are stored, a load changes two numbers. How do you get the height of a metre back from the steps?',
    'So you have to change single steps and add up the first ones quickly. For just that there is a tree, which keeps ready sums of 1, 2, 4, 8 steps.',
  ],
  asks: {
    views: { road: { type: 'row', bars: true, label: 'height of each metre' } },
    *steps({ heights }) {
      const one = heights.map((x, i) => (i >= 1 && i <= 4 ? x + 3 : x)), two = one.map((x, i) => (i >= 3 ? x - 1 : x))
      const draw = (say, cells, tone, vars = {}) => ({ say, vars, road: { cells, tone } })
      yield draw('Eight metres of road. The bars show how high each one lies.', heights, {})
      yield draw('fill 1 4 3 lifts each metre from 1 to 4 by 3 centimetres.', one, { now: [1, 2, 3, 4] })
      yield draw('height 3 asks for one metre only. It lies at 9 now.', one, { good: [3] }, { answer: 9 })
      yield draw('fill 3 7 -1 takes 1 centimetre off, from metre 3 to 7. Stretches may overlap.', two, { now: [3, 4, 5, 6, 7] })
      yield draw('height 4 is 5 + 3 − 1 = 7. Both layers count.', two, { good: [4] }, { answer: 7 })
      yield draw('Look at metres 1 and 2 at the end: 7 and 9. They were 4 and 6. Lifted together, they keep their difference.', two, { pair: [1, 2] })
    },
  },
  cases: [
    { name: 'First and last metre of a stretch', in: { heights: [1, 2, 3, 4, 5], calls: [['fill', 1, 3, 10], ['height', 0], ['height', 1], ['height', 3], ['height', 4]] } },
    { name: 'The whole road', in: { heights: [3, 0, 7, 7], calls: [['fill', 0, 3, 20], ['height', 0], ['height', 3], ['fill', 0, 3, -20], ['height', 3]] } },
    { name: 'Asked before anything was filled', in: { heights: [8, 6, 4], calls: [['height', 2], ['height', 0], ['height', 1]] } },
    { name: 'Lower than the ground', in: { heights: [0, 1, 2, 3], calls: [['fill', 0, 2, -5], ['height', 0], ['height', 2], ['height', 3]] } },
    { name: 'Single metres', in: { heights: [5, 5, 5, 5, 5, 5], calls: [['fill', 2, 2, 1], ['fill', 5, 5, 2], ['height', 1], ['height', 2], ['height', 3], ['height', 5]] } },
    { name: 'Layers in each other', in: { heights: [0, 0, 0, 0, 0, 0, 0], calls: [['fill', 0, 6, 1], ['fill', 1, 5, 1], ['fill', 2, 4, 1], ['fill', 3, 3, 1], ['height', 3], ['height', 1], ['height', 6]] } },
    { name: 'Every metre after three layers', in: { heights: range(1, 14), calls: [['fill', 0, 7, 30], ['fill', 5, 12, 40], ['fill', 8, 8, -9], ...range(0, 13).map((i) => ['height', i])] } },
    { name: 'One question and nothing filled', in: { heights: [7], calls: [['height', 0]] } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const small = size === undefined, n = small ? r.int(1, 8) : size, top = small ? 9 : 99
    return {
      heights: r.ints(n, 0, top),
      calls: r.list(small ? r.int(2, 7) : n, () => { const a = r.int(0, n - 1), b = r.int(a, n - 1); return r.chance(0.5) ? ['fill', a, b, r.int(-top, top)] : ['height', r.int(0, n - 1)] }),
    }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => i % 100), calls: range(0, n).map((i) => (i % 2 ? ['height', n - 1 - (i % 3 < n ? i % 3 : 0)] : ['fill', i % 3 < n ? i % 3 : 0, n - 1, 99 - (i % 7)])) }),

  approaches: [
    {
      id: 'lift-every-metre',
      name: 'Lift every metre by itself',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: a question takes one look, but a load goes through all metres of its stretch, and that can be the whole road.',
      idea: ['Keep the height of every metre. For a load go from `first` to `last` and add `cm` to each one. For a question read the number at that place.'],
      right: 'Every load is carried out at once for each metre it concerns. So the list always holds the true heights, and a question only has to look.',
      use: 'When there are few loads and many questions, or the stretches are short.',
      views: { road: { type: 'row', bars: true, label: 'height of each metre' } },
      *steps({ heights: given, calls }) {
        const heights = [...given], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, road: { cells: heights, tone } })
        yield draw('begin', 'Keep the height of each metre in a list.')
        for (const [i, [verb, a, b, cm]] of calls.entries()) {
          if (verb === 'height') {
            out.push(heights[a])
            yield draw('read', `${spoken(calls[i])}: the number is there already. Metre ${a} lies at ${minus(heights[a])}.`, { good: [a] }, { answer: heights[a] })
            continue
          }
          for (let k = a; k <= b; k++) {
            heights[k] += cm
            yield draw('lift', `${k === a ? `${spoken(calls[i])}: metre` : 'Metre'} ${k} goes from ${minus(heights[k] - cm)} to ${minus(heights[k])}.${k === b && b > a ? ` That took ${b - a + 1} steps for one load.` : ''}`, { kept: range(a, k), now: [k] }, { cm, i: k })
          }
          out.push(null)
        }
        return out
      },
      code: {
        python: `
class Road:
    def __init__(self, heights):
        self.heights = list(heights)        #@ begin

    def fill(self, first, last, cm):
        for i in range(first, last + 1):
            self.heights[i] += cm           #@ lift

    def height(self, place):
        return self.heights[place]          #@ read
`,
        js: `
class Road {
  constructor(heights) {
    this.heights = [...heights];            //@ begin
  }
  fill(first, last, cm) {
    for (let i = first; i <= last; i++) this.heights[i] += cm;   //@ lift
  }
  height(place) {
    return this.heights[place];             //@ read
  }
}
`,
        java: `
class Road {
  private final int[] heights;

  Road(int[] heights) {
    this.heights = heights.clone();         //@ begin
  }
  void fill(int first, int last, int cm) {
    for (int i = first; i <= last; i++) heights[i] += cm;   //@ lift
  }
  int height(int place) {
    return heights[place];                  //@ read
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Road {
  vector<int> heights;
 public:
  Road(const vector<int>& start) : heights(start) {}   //@ begin
  void fill(int first, int last, int cm) {
    for (int i = first; i <= last; i++) heights[i] += cm;   //@ lift
  }
  int height(int place) {
    return heights[place];                  //@ read
  }
};
`,
      },
    },
    {
      id: 'store-only-the-steps',
      name: 'Store only the steps between metres',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'A load changes two numbers at most, however long it is. But a question adds up all steps from the beginning, up to n of them.',
      idea: [
        'Do not store the heights but the steps: `step[i]` says how much metre `i` lies higher than the one before it. For metre 0 it is the height itself.',
        'Lift a stretch, and all steps inside it stay as they are, because both sides rise together. Only two change: the one at `first` grows by `cm`, the one just behind `last` shrinks by `cm`.',
        'The height of a metre is the sum of all steps up to it.',
      ],
      right: 'Go along the road from metre 0: each step says how far it goes up or down, so after adding the steps up to a place you are at its height. A load adds `cm` to this sum for every place from `first` on, and takes it back from `last` + 1 on. In between it counts, everywhere else it does not.',
      use: 'When all loads come first and the heights are asked for at the end. Then one single walk along the steps gives all heights.',
      views: { road: { type: 'row', bars: true, label: 'the road, not stored' }, step: { type: 'row', label: 'step before each metre' } },
      *steps({ heights: given, calls }) {
        const step = stepsOf(given), n = step.length, out = []
        const road = () => { let h = 0; return step.map((s) => (h += s)) }
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars, road: { cells: road(), tone }, step: { cells: step, tone: marks } })
        yield draw('begin', `When a stretch is lifted, what changes is only how its two ends meet the rest. So store the steps: how much each metre is higher than the one before.`)
        for (const call of calls) {
          const [verb, a, b, cm] = call
          if (verb === 'fill') {
            step[a] += cm
            yield draw('first', `${spoken(call)}: at metre ${a} the road now goes ${Math.abs(cm)} ${cm < 0 ? 'lower' : 'higher'}. The step there is ${minus(step[a])}. For the moment everything behind it moves too.`, { now: range(a, n) }, { now: [a] }, { cm })
            if (b + 1 < n) step[b + 1] -= cm
            yield draw(b + 1 < n ? ['behind', 'back'] : 'behind', b + 1 < n ? `Behind metre ${b} it has to end. The step at ${b + 1} takes the ${Math.abs(cm)} back and is ${minus(step[b + 1])}. ${b > a ? 'All steps in between stayed the same.' : ''}`.trim() : `Metre ${b} is the last one, no step comes after it. So nothing has to be taken back.`, { now: range(a, b + 1) }, { now: [a, ...(b + 1 < n ? [b + 1] : [])], kept: range(a + 1, b + 1) }, { cm })
            out.push(null)
            continue
          }
          let total = 0
          for (let i = 0; i <= a; i++) {
            total += step[i]
            yield draw('add', `${i === 0 ? `${spoken(call)}: go along the road and add up the steps. ` : ''}Up to metre ${i} that is ${minus(total)}.`, { pair: range(0, i), now: [i] }, { pair: range(0, i), now: [i] }, { total })
          }
          out.push(total)
          yield draw('answer', `Metre ${a} is reached. It lies at ${minus(total)}, after adding ${a === 0 ? 'one step' : `${a + 1} steps`}.`, { good: [a] }, { pair: range(0, a + 1) }, { total })
        }
        return out
      },
      code: {
        python: `
class Road:
    def __init__(self, heights):
        self.step = list(heights)           #@ begin
        for i in range(len(heights) - 1, 0, -1):
            self.step[i] -= heights[i - 1]  #@ begin

    def fill(self, first, last, cm):
        self.step[first] += cm              #@ first
        if last + 1 < len(self.step):       #@ behind
            self.step[last + 1] -= cm       #@ back

    def height(self, place):
        total = 0
        for i in range(place + 1):
            total += self.step[i]           #@ add
        return total                        #@ answer
`,
        js: `
class Road {
  constructor(heights) {
    this.step = heights.map((h, i) => (i ? h - heights[i - 1] : h));   //@ begin
  }
  fill(first, last, cm) {
    this.step[first] += cm;                 //@ first
    if (last + 1 < this.step.length) this.step[last + 1] -= cm;   //@ behind back
  }
  height(place) {
    let total = 0;
    for (let i = 0; i <= place; i++) total += this.step[i];   //@ add
    return total;                           //@ answer
  }
}
`,
        java: `
class Road {
  private final int[] step;

  Road(int[] heights) {
    step = heights.clone();                 //@ begin
    for (int i = step.length - 1; i > 0; i--) step[i] -= step[i - 1];   //@ begin
  }
  void fill(int first, int last, int cm) {
    step[first] += cm;                      //@ first
    if (last + 1 < step.length) step[last + 1] -= cm;   //@ behind back
  }
  int height(int place) {
    int total = 0;
    for (int i = 0; i <= place; i++) total += step[i];   //@ add
    return total;                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Road {
  vector<int> step;
 public:
  Road(const vector<int>& heights) : step(heights) {   //@ begin
    for (int i = (int) step.size() - 1; i > 0; i--) step[i] -= step[i - 1];   //@ begin
  }
  void fill(int first, int last, int cm) {
    step[first] += cm;                      //@ first
    if (last + 1 < (int) step.size()) step[last + 1] -= cm;   //@ behind back
  }
  int height(int place) {
    int total = 0;
    for (int i = 0; i <= place; i++) total += step[i];   //@ add
    return total;                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'notes-on-parts-of-the-road',
      name: 'Pin notes to whole parts of the road',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'A load is noted at no more than two parts of each length, and a question passes one part of each length. With 50,000 metres there are 17 lengths.',
      idea: [
        'Divide the road into halves, quarters and so on, down to single metres. Each part has one note: so many centimetres are added to every metre in it. The single metres begin with their heights.',
        'Put a load together from as few parts as possible and add `cm` to their notes. Nobody passes the note on.',
        'For a question begin at the metre and go up through all parts that contain it. The sum of their notes is the height.',
      ],
      right: 'A load is split into parts that do not overlap and together make up exactly the stretch. So a metre of the stretch lies in one of these parts and finds the amount once on its way up, any other metre finds nothing of it. Because amounts are only added, it does not matter in which order they came.',
      use: 'Also for things that are not taken back by subtracting, such as “at least this high”. And it is the first half of the method for asking about ranges as well.',
      views: { parts: { type: 'intervals', label: 'a note counts for every metre below it' }, road: { type: 'row', label: 'heights, not stored' } },
      *steps({ heights: given, calls }) {
        const n = given.length, size = 2 ** Math.ceil(Math.log2(n)), note = Array(2 * size).fill(0), true_ = [...given], out = []
        given.forEach((h, i) => { note[size + i] = h })
        const of = (p) => { const level = Math.floor(Math.log2(p)), wide = size / 2 ** level; return { level, a: (p - 2 ** level) * wide, b: (p - 2 ** level + 1) * wide - 1 } }
        const name = (p) => { const { a, b } = of(p); return metres(a, Math.min(b, n - 1)) }
        const seen = range(1, 2 * size).filter((p) => of(p).a < n)
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars, parts: { bars: seen.map((p) => [of(p).a, of(p).b + 1, note[p] || p >= size ? minus(note[p]) : '']), row: seen.map((p) => of(p).level), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((p) => seen.indexOf(p)).filter((x) => x >= 0)])) }, road: { cells: true_, tone: marks } })
        yield draw('begin', 'Each bar is a part of the road. The number in it says how much every metre below it gets. Single metres begin with their heights.')
        for (const call of calls) {
          const [verb, first, last, cm] = call
          if (verb === 'fill') {
            const taken = []
            for (let i = first; i <= last; i++) true_[i] += cm
            let l = first + size, r = last + size + 1
            while (l < r) {
              const start = taken.length ? '' : `${spoken(call)}, in as few parts as possible. `
              if (l % 2) {
                note[l] += cm; taken.push(l)
                yield draw('left', `${start}${l === 1 ? `The whole road is one part. Note ${plus(cm)} there, once for all.` : `${big(name(l))}: the next longer part begins too early, it sticks out at the left. So note ${plus(cm)} here.`}`, { good: taken.slice(0, -1), now: [l] }, { pair: range(first, last + 1) }, { cm })
                l++
              }
              if (r % 2 && l < r) {
                r--; note[r] += cm; taken.push(r)
                yield draw('right', `${taken.length > 1 ? '' : start}${big(name(r))}: the next longer part goes on too far, it sticks out at the right. So note ${plus(cm)} here.`, { good: taken.slice(0, -1), now: [r] }, { pair: range(first, last + 1) }, { cm })
              } else if (r % 2) r--
              l /= 2; r /= 2
            }
            out.push(null)
            continue
          }
          let total = 0
          const way = []
          for (let p = first + size; p >= 1; p = Math.floor(p / 2)) {
            total += note[p]
            yield draw('up', `${way.length ? '' : `${spoken(call)}: only bars above metre ${first} count. `}${big(name(p))}: ${note[p] || !way.length ? `${way.length ? 'note ' : ''}${minus(note[p])}` : 'no note'}. Together ${minus(total)}.`, { pair: [...way], now: [p] }, { now: [first] }, { total })
            way.push(p)
          }
          out.push(total)
          yield draw('answer', `The top is reached, metre ${first} lies at ${minus(total)}. No other bar has metre ${first} below it, so none of them was asked.`, { good: way }, { good: [first] }, { total })
        }
        return out
      },
      code: {
        python: `
class Road:
    def __init__(self, heights):
        self.size = 1
        while self.size < len(heights):
            self.size *= 2
        self.note = [0] * self.size + list(heights)    #@ begin
        self.note += [0] * (2 * self.size - len(self.note))

    def fill(self, first, last, cm):
        left, right = first + self.size, last + self.size + 1
        while left < right:
            if left % 2:
                self.note[left] += cm       #@ left
                left += 1
            if right % 2:
                right -= 1
                self.note[right] += cm      #@ right
            left //= 2
            right //= 2

    def height(self, place):
        total, part = 0, place + self.size
        while part >= 1:
            total += self.note[part]        #@ up
            part //= 2
        return total                        #@ answer
`,
        js: `
class Road {
  constructor(heights) {
    this.size = 1;
    while (this.size < heights.length) this.size *= 2;
    this.note = Array(2 * this.size).fill(0);
    heights.forEach((h, i) => { this.note[this.size + i] = h; });   //@ begin
  }
  fill(first, last, cm) {
    let left = first + this.size, right = last + this.size + 1;
    while (left < right) {
      if (left % 2) this.note[left++] += cm;      //@ left
      if (right % 2) this.note[--right] += cm;    //@ right
      left = Math.floor(left / 2);
      right = Math.floor(right / 2);
    }
  }
  height(place) {
    let total = 0;
    for (let part = place + this.size; part >= 1; part = Math.floor(part / 2)) {
      total += this.note[part];             //@ up
    }
    return total;                           //@ answer
  }
}
`,
        java: `
class Road {
  private final int[] note;
  private int size = 1;

  Road(int[] heights) {
    while (size < heights.length) size *= 2;
    note = new int[2 * size];
    for (int i = 0; i < heights.length; i++) note[size + i] = heights[i];   //@ begin
  }
  void fill(int first, int last, int cm) {
    int left = first + size, right = last + size + 1;
    while (left < right) {
      if (left % 2 == 1) note[left++] += cm;      //@ left
      if (right % 2 == 1) note[--right] += cm;    //@ right
      left /= 2;
      right /= 2;
    }
  }
  int height(int place) {
    int total = 0;
    for (int part = place + size; part >= 1; part /= 2) {
      total += note[part];                  //@ up
    }
    return total;                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Road {
  int size = 1;
  vector<int> note;
 public:
  Road(const vector<int>& heights) {
    int n = heights.size();
    while (size < n) size *= 2;
    note.assign(2 * size, 0);
    for (int i = 0; i < n; i++) note[size + i] = heights[i];   //@ begin
  }
  void fill(int first, int last, int cm) {
    int left = first + size, right = last + size + 1;
    while (left < right) {
      if (left % 2) note[left++] += cm;     //@ left
      if (right % 2) note[--right] += cm;   //@ right
      left /= 2;
      right /= 2;
    }
  }
  int height(int place) {
    int total = 0;
    for (int part = place + size; part >= 1; part /= 2) {
      total += note[part];                  //@ up
    }
    return total;                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'fenwick-tree-over-the-steps',
      name: 'Fenwick tree over the steps',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'A load changes two steps, each in at most one cell of every length. A question adds up at most one cell of every length, 16 for 50,000 metres.',
      idea: [
        'Store the steps again, for then a load changes only two numbers. What was slow is adding up the first steps. So keep ready sums of them.',
        'The steps count from 0, the cells from 1. Cell `i` holds the sum of some steps, and the last of them is step `i - 1`. How many they are is told by the lowest 1 of `i` in binary: 1 for odd numbers, 2 for 6 = 110, 4 for 4 = 100, 8 for 8 = 1000.',
        'To add up the first `k` steps, take cell `k`, then go on in front of it: subtract the lowest 1 and take the next cell. To change step `i`, correct all cells that contain it: begin with cell `i + 1` and add the lowest 1 each time.',
      ],
      right: 'The cells taken for a question lie side by side and together reach from step `k - 1` back to step 0, so every step counts once. For a change the cells `i`, `i` + its lowest 1 and so on are exactly those whose stretch contains step `i - 1`. And the sum of the steps is the height, as before.',
      use: 'The usual way for this question: one list, two short loops. A question touches only about half as many cells as with the notes on parts, a load about as many.',
      views: { cells: { type: 'intervals', label: 'which steps each cell adds up' }, step: { type: 'row', label: 'steps, not stored' } },
      *steps({ heights: given, calls }) {
        const n = given.length, step = stepsOf(given), cell = [0, ...step], out = [], places = range(1, n + 1)
        for (const i of places) if (i + lowest(i) <= n) cell[i + lowest(i)] += cell[i]
        const top = Math.floor(Math.log2(n))
        const covers = (i) => (lowest(i) === 1 ? `step ${i - 1}` : `steps ${i - lowest(i)} ${lowest(i) === 2 ? 'and' : 'to'} ${i - 1}`)
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars, cells: { bars: places.map((i) => [i - lowest(i), i, minus(cell[i])]), row: places.map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((i) => i - 1)])) }, step: { cells: step, tone: marks } })
        yield draw('begin', 'Each bar is one cell with the sum of the steps below it. Cell 1 ends at step 0, cell 2 at step 1, and so on. So the first steps can be added up in a few pieces.')
        for (const call of calls) {
          const [verb, first, last, cm] = call
          if (verb === 'fill') {
            for (const [place, by] of [[first, cm], [last + 1, -cm]]) {
              if (place >= n) { yield draw('behind', `The stretch goes on to the end of the road. No step comes after it, so nothing is taken back.`, {}, {}, { cm }); continue }
              step[place] += by
              const done = []
              for (let i = place + 1; i <= n; i += lowest(i)) {
                cell[i] += by
                const start = done.length ? '' : place === first ? `${spoken(call)}: step ${place} changes by ${plus(by)}, and so do all cells that contain it. ` : `Behind metre ${last} it ends: step ${place} changes by ${plus(by)}. `
                yield draw(place === first ? ['first', 'change'] : ['behind', 'change'], `${start}Cell ${i} has ${covers(i)}, so it becomes ${minus(cell[i])}.`, { pair: [...done], now: [i] }, { now: [place] }, { i, by })
                done.push(i)
              }
            }
            out.push(null)
            continue
          }
          let total = 0
          const way = []
          for (let i = first + 1; i > 0; i -= lowest(i)) {
            total += cell[i]
            const left = i - lowest(i)
            yield draw('add', `${way.length ? '' : `${spoken(call)}: add up steps 0 to ${first}. `}Cell ${i} has ${covers(i)}: ${minus(cell[i])}. ${way.length ? `Together ${minus(total)}. ` : ''}${left ? `Still missing: the first ${left === 1 ? 'one' : left}.` : 'That was all.'}`, { pair: [...way], now: [i] }, { pair: range(i - lowest(i), first + 1) }, { i, total })
            way.push(i)
          }
          out.push(total)
          yield draw('answer', `Metre ${first} lies at ${minus(total)}. The ${way.length === 1 ? 'green cell has all steps up to it' : `${way.length} green cells have all steps up to it, each once`}. No other cell was needed.`, { good: way }, { good: range(0, first + 1) }, { total })
        }
        return out
      },
      code: {
        python: `
class Road:
    def __init__(self, heights):
        n = len(heights)
        self.cell = [0] * (n + 1)
        for i in range(1, n + 1):
            self.cell[i] += heights[i - 1] - (heights[i - 2] if i > 1 else 0)   #@ begin
            if i + (i & -i) <= n:           #@ begin
                self.cell[i + (i & -i)] += self.cell[i]   #@ begin

    def change(self, i, by):
        while i < len(self.cell):
            self.cell[i] += by              #@ change
            i += i & -i

    def fill(self, first, last, cm):
        self.change(first + 1, cm)          #@ first
        self.change(last + 2, -cm)          #@ behind

    def height(self, place):
        i, total = place + 1, 0
        while i > 0:
            total += self.cell[i]           #@ add
            i -= i & -i
        return total                        #@ answer
`,
        js: `
class Road {
  constructor(heights) {
    const n = heights.length;
    this.cell = Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      this.cell[i] += heights[i - 1] - (i > 1 ? heights[i - 2] : 0);   //@ begin
      if (i + (i & -i) <= n) this.cell[i + (i & -i)] += this.cell[i];  //@ begin
    }
  }
  change(i, by) {
    for (; i < this.cell.length; i += i & -i) this.cell[i] += by;   //@ change
  }
  fill(first, last, cm) {
    this.change(first + 1, cm);             //@ first
    this.change(last + 2, -cm);             //@ behind
  }
  height(place) {
    let total = 0;
    for (let i = place + 1; i > 0; i -= i & -i) total += this.cell[i];   //@ add
    return total;                           //@ answer
  }
}
`,
        java: `
class Road {
  private final int[] cell;

  Road(int[] heights) {
    int n = heights.length;
    cell = new int[n + 1];
    for (int i = 1; i <= n; i++) {
      cell[i] += heights[i - 1] - (i > 1 ? heights[i - 2] : 0);   //@ begin
      if (i + (i & -i) <= n) cell[i + (i & -i)] += cell[i];       //@ begin
    }
  }
  private void change(int i, int by) {
    for (; i < cell.length; i += i & -i) cell[i] += by;   //@ change
  }
  void fill(int first, int last, int cm) {
    change(first + 1, cm);                  //@ first
    change(last + 2, -cm);                  //@ behind
  }
  int height(int place) {
    int total = 0;
    for (int i = place + 1; i > 0; i -= i & -i) total += cell[i];   //@ add
    return total;                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Road {
  vector<int> cell;
  void change(int i, int by) {
    for (; i < (int) cell.size(); i += i & -i) cell[i] += by;   //@ change
  }
 public:
  Road(const vector<int>& heights) : cell(heights.size() + 1) {
    int n = heights.size();
    for (int i = 1; i <= n; i++) {
      cell[i] += heights[i - 1] - (i > 1 ? heights[i - 2] : 0);   //@ begin
      if (i + (i & -i) <= n) cell[i + (i & -i)] += cell[i];       //@ begin
    }
  }
  void fill(int first, int last, int cm) {
    change(first + 1, cm);                  //@ first
    change(last + 2, -cm);                  //@ behind
  }
  int height(int place) {
    int total = 0;
    for (int i = place + 1; i > 0; i -= i & -i) total += cell[i];   //@ add
    return total;                           //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Ends the change at the last metre itself',
      js: `
class Road {
  constructor(heights) { this.step = heights.map((h, i) => (i ? h - heights[i - 1] : h)); }
  fill(first, last, cm) {
    this.step[first] += cm;
    this.step[last] -= cm;
  }
  height(place) {
    let total = 0;
    for (let i = 0; i <= place; i++) total += this.step[i];
    return total;
  }
}
`,
    },
    {
      name: 'Never ends the change',
      js: `
class Road {
  constructor(heights) { this.step = heights.map((h, i) => (i ? h - heights[i - 1] : h)); }
  fill(first, last, cm) { this.step[first] += cm; }
  height(place) {
    let total = 0;
    for (let i = 0; i <= place; i++) total += this.step[i];
    return total;
  }
}
`,
    },
    {
      name: 'Sets the height instead of adding to it',
      js: `
class Road {
  constructor(heights) { this.heights = [...heights]; }
  fill(first, last, cm) { for (let i = first; i <= last; i++) this.heights[i] = cm; }
  height(place) { return this.heights[place]; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Ending one metre too early', text: 'The last metre of the stretch is lifted too. So the step that takes the amount back is the one behind it, at `last` + 1. With steps numbered from 1 it is `last` + 2.', wrong: 'Ends the change at the last metre itself', shows: { heights: [0, 0, 0], calls: [['fill', 0, 1, 5], ['height', 1]] } },
    { title: 'Forgetting to take it back', text: 'A changed step moves everything behind it, up to the end of the road. Without the second change the load never stops.', wrong: 'Never ends the change', shows: { heights: [0, 0, 0], calls: [['fill', 0, 0, 5], ['height', 2]] } },
    { title: 'Writing behind the end', text: 'If the stretch goes up to the last metre, there is no step behind it. Leave the second change out, or keep one place more in the list.' },
    { title: 'Reading a cell as a height', text: 'The tree holds sums of steps, not heights. Only when all cells for the first steps are added up do you have the height of a metre.' },
  ],
  questions: [
    { q: 'What is a difference array?', a: 'A list that holds for each place how much it differs from the one before. Adding the same amount to a whole stretch changes only two entries of it, and adding up from the beginning gives the original numbers back.' },
    { q: 'What does one cell of the Fenwick tree stand for here?', a: 'For the sum of a stretch of neighbouring steps, that is: how much the road rises from the beginning of this stretch to its end. Cells with even numbers have longer stretches, those with odd numbers just one step.' },
    { q: 'And if a whole range is asked for?', a: 'Then one tree is not enough. You keep a second one with each step times its place, or a segment tree that postpones additions. There is a problem of its own for that.' },
    { q: 'Do I need a tree if all loads come first?', a: 'No. Then change two steps for each load and walk along the road once at the end. That is O(n + q) and shorter. The tree is for questions in between.' },
    { q: 'Why does the lowest 1 matter?', a: 'It says how many steps a cell has. Taking it away jumps in front of the cell, adding it jumps to the next longer cell around it. In binary the lowest 1 disappears or moves to the left each time, so there are at most as many moves as digits.' },
  ],
  related: ['add-to-a-range-ask-for-a-range', 'range-sums-while-values-change', 'cells-of-a-fenwick-tree-for-a-sum', 'parts-of-a-segment-tree-for-a-range'],
}
